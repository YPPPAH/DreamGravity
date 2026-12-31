// A stand-in for the game's server that lives in this browser, for the walk-through
// (tools/e2e/serve.mjs puts it in). It runs the real server code (server/play.js) against a database
// kept in localStorage, and keeps the same promises about accounts: a guest is a real player, adding
// an email keeps the game, and signing out starts a new guest. "Sending a link" works at once.
//
// The outpost's live channel is stood in for by a relay on the test server (tools/e2e/serve.mjs), so
// that two browsers can meet. It keeps to the ways of the real one (Supabase Realtime): a message goes
// to everybody but its sender, presence is one record per player, and it counts what the real one
// would punish, so the walk-through can fail on it.
import { play } from '../../server/play.js';
import { memoryDb } from '../../server/memory-db.js';
import { now } from '../../js/ui/platform.js';
import { SAVE_VERSION } from '../../js/game/save.js';

const KEY = 'dreamgravity.fakecloud';

export function fakeBackend() {
    const read = () => ({ user: null, accounts: {}, guests: 0, db: null, ...JSON.parse(localStorage.getItem(KEY) || '{}') });
    const write = (state) => localStorage.setItem(KEY, JSON.stringify(state));
    const db = memoryDb({ get: () => read().db, set: (value) => write({ ...read(), db: value }) });
    const listeners = new Set();
    // (tools/play-local.mjs sets DG_LOCAL_VERIFIED: there a guest counts as having a confirmed email, to try what needs one)
    const verifiedNow = (u) => !!u.email || !!globalThis.DG_LOCAL_VERIFIED;
    const user = () => { const u = read().user; return u ? { id: u.id, email: u.email, guest: !u.email, verified: verifiedNow(u) } : null; };
    const tell = () => { for (const f of listeners) f(user()); };
    // (each browser's guests have ids of their own, as real accounts do: two players of the walk-through are two accounts,
    // not two openings of one, which the lobby tells apart, js/ui/lobby.js `o`)
    const guest = (state) => ({ ...state, guests: state.guests + 1, user: { id: `guest-${state.guests + 1}-${Math.random().toString(36).slice(2, 8)}`, email: null } });
    let seeds = 7000;
    return {
        async start() { if (!read().user) write(guest(read())); },
        user,
        onChange(f) { listeners.add(f); },
        async play(ops, base = null, seat = null, ver = undefined, social = null) {
            if (window.__dgOffline) throw new Error('The server could not be reached.');
            if (window.__dgSlow) await new Promise((r) => setTimeout(r, window.__dgSlow));      // (a slow connection, in ms)
            // (a server on another version of the game plays nothing, and says only its versions: server/play.js otherVersion)
            if (window.__dgOtherVersion) return { v: SAVE_VERSION, ver: window.__dgOtherVersion, results: [], now: now() };
            const out = await play({ user: user().id, verified: user().verified, ops: JSON.parse(JSON.stringify(ops)), base, seat, db, now: now(), seed: () => seeds++, ver, social: social && JSON.parse(JSON.stringify(social)) });
            if (out.status === 423) throw Object.assign(new Error(out.body.error), { elsewhere: true });
            if (out.status !== 200) throw new Error(out.body.error);
            const body = JSON.parse(JSON.stringify(out.body));
            // the page and the server on different versions of the save: a server that was not deployed
            // again yet, and a server that was while this page stayed open
            const was = body.save || body;            // (an answer to looks only tells its version without a save)
            if (window.__dgOldServer) was.v -= 1;
            if (window.__dgNewServer) was.v += 1;
            return body;
        },
        async addEmail(email) {
            const state = read();
            if (state.accounts[email]) return { taken: true };
            state.accounts[email] = state.user.id;
            state.user.email = email;
            write(state);
            tell();
            return {};
        },
        async signIn(email) {
            const state = read();
            if (!state.accounts[email]) throw new Error('There is no account with that email.');
            state.user = { id: state.accounts[email], email };
            write(state);
            tell();
        },
        async signOut() { write(guest(read())); tell(); },
        async found() {
            if (window.__dgOffline) throw new Error('The server could not be reached.');
            return { ...(read().db?.serials || {}) };
        },
        lobby({ key, onStatus, onPresence, onMessage }) {
            const id = `${key}-${Math.random().toString(36).slice(2, 10)}`;
            const source = new EventSource(`/__lobby/listen?id=${id}&key=${key}`);
            let closed = false;
            let line = Promise.resolve();                     // one thing at a time, so things arrive in the order they were said
            const post = (body) => { line = line.then(() => fetch('/__lobby/say', { method: 'POST', body: JSON.stringify({ id, ...body }) })).then((r) => r.text()).catch(() => {}); };
            source.addEventListener('ready', () => { if (!closed) onStatus('on'); });
            source.addEventListener('presence', (e) => { if (!closed) onPresence(JSON.parse(e.data)); });
            source.addEventListener('said', (e) => { if (!closed) { const m = JSON.parse(e.data); onMessage(m.event, m.payload); } });
            source.onerror = () => { if (!closed) onStatus('off', 'The connection to the other players broke.'); };
            return {
                track(record) { if (!closed) post({ track: record }); },
                send(event, payload) { if (!closed) post({ event, payload }); },
                close() { closed = true; source.close(); },
            };
        },
    };
}
