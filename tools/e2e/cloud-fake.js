// A stand-in for the game's server that lives in this browser, for the walk-through
// (tools/e2e/serve.mjs puts it in). It runs the real server code (server/play.js) against a database
// kept in localStorage, and keeps the same promises about accounts: a guest is a real player, adding
// an email keeps the game, and signing out starts a new guest. "Sending a link" works at once.
import { play } from '../../server/play.js';
import { memoryDb } from '../../server/memory-db.js';
import { now } from '../../js/ui/platform.js';

const KEY = 'dreamgravity.fakecloud';

export function fakeBackend() {
    const read = () => ({ user: null, accounts: {}, guests: 0, db: null, ...JSON.parse(localStorage.getItem(KEY) || '{}') });
    const write = (state) => localStorage.setItem(KEY, JSON.stringify(state));
    const db = memoryDb({ get: () => read().db, set: (value) => write({ ...read(), db: value }) });
    const listeners = new Set();
    const user = () => { const u = read().user; return u ? { id: u.id, email: u.email, guest: !u.email } : null; };
    const tell = () => { for (const f of listeners) f(user()); };
    const guest = (state) => ({ ...state, guests: state.guests + 1, user: { id: `guest-${state.guests + 1}`, email: null } });
    let seeds = 7000;
    return {
        async start() { if (!read().user) write(guest(read())); },
        user,
        onChange(f) { listeners.add(f); },
        async play(ops) {
            if (window.__dgOffline) throw new Error('The server could not be reached.');
            const out = await play({ user: user().id, ops: JSON.parse(JSON.stringify(ops)), db, now: now(), seed: () => seeds++ });
            if (out.status !== 200) throw new Error(out.body.error);
            return JSON.parse(JSON.stringify(out.body));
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
    };
}
