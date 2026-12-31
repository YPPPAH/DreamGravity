// The game's link to its server (Supabase): who the player is, and sending moves.
//
// Everyone has an account from the first moment. A new player is a guest: a real account with no
// email. Adding an email later keeps that same account and game, so a guest's cards go with them.
//
// A backend is:
//   start()            makes sure there is a player (a guest if nobody is signed in)
//   user()             { id, email, guest, verified }   (verified: has an email, so may buy, sell and be on leaderboards)
//   onChange(f)        f(user) when the player changes (signed in from an email link, signed out)
//   play(ops, base)    sends moves to server/play.js -> { save, rev, results, now }, or with `base` (the rev of the save
//                      the page holds) { save without cards, cards: { put, drop }, ... }; throws when it cannot be reached.
//                      `social` (third): what the player did with the others, counted (js/ui/social.js), or null
//   addEmail(email)    a guest claims an email: a link is sent, the game stays. -> { taken: true } if the
//                      email already has an account
//   signIn(email)      sends a sign-in link for an account that exists
//   signOut()          leaves the account; a new guest starts
//   found()            how many cards of each count exist in the whole game, { count: number } (the crystal
//                      ball shows it; a count is a design, or its golden or rainbow cards)
//   lobby(handlers)    opens the outpost's live channel, where players see each other (optional: a
//                      backend without it is a game with nobody else in it). See outpostLink below.
import { CLOUD } from '../data/cloud.js';
import { SAVE_VERSION } from '../game/save.js';
import { VERSION } from '../data/version.js';
import { TEST } from './platform.js';

function loadScript(src) {
    return new Promise((ok, fail) => {
        const el = document.createElement('script');
        el.src = src;
        el.onload = ok;
        el.onerror = () => fail(new Error('The game could not load its connection code.'));
        document.head.append(el);
    });
}

const wait = (ms) => new Promise((done) => setTimeout(done, ms));

const LOBBY_EVENTS = ['hi', 'all', 'go', 'did', 'fight', 'boss', 'gift', 'shake', 'snow', 'dig', 'chat', 'pa', 'pr', 'tr'];      // ('tr': a live trade's, js/ui/livetrade.js)
const LOBBY_TRIES = 5;                  // broken this often in a row, the link gives up (the game asks again later)
const LOBBY_WAKE_MS = [5000, 15000, 30000, 60000];     // cut off while out of sight: the connection is asked for after this long, then this, ...
let lobbyLeft = Promise.resolve();      // the last channel being left: the next one waits for it, since both have the same name

/**
 * The outpost's live channel on Supabase Realtime: one channel that every player joins. What is said
 * on it, and how little of it is believed, is in js/ui/lobby.js.
 *
 * The channel is private: only signed-in players (guests are signed in too) can join, and only when
 * the policies in tools/supabase/schema.sql allow it. Walking and the pictures over heads go as
 * broadcast messages; who is here is the channel's presence, one small record per player.
 *
 * A player whose game is open but out of sight (another tab, a window behind others) stays in the
 * outpost, so the channel has to live on in a hidden page. Two things in a browser work against that,
 * and both are seen to here: the timers of a hidden page are slowed (openClient below), and the client
 * does not mend a broken connection while its page is hidden (`revive`).
 *
 * @param client   the Supabase client
 * @param handlers { key, onStatus, onPresence, onMessage }: `key` is what the player is known by here.
 *        onStatus('on') each time the channel is joined (also after a break), ('off', why) while it is
 *        not, ('gone', why) once, when it has been closed for good.
 * @returns {{ track(record), send(event, payload) (whether it went: false while the link is down), close() }}
 */
export function outpostLink(client, { key, onStatus, onPresence, onMessage }, { topic = 'outpost', isPrivate = true } = {}) {
    let channel = null;
    let closed = false;
    let joined = false;
    let failures = 0;
    let wake = 0;                           // a timer, while the channel is broken: see `revive`
    let wakes = 0;
    const rest = () => { clearTimeout(wake); wake = 0; wakes = 0; };
    const snooze = () => { wake = setTimeout(revive, LOBBY_WAKE_MS[Math.min(wakes++, LOBBY_WAKE_MS.length - 1)]); };
    // The client mends a broken connection by itself, except while its page is out of sight: then it
    // waits until the page is looked at again. For a hidden page this link asks for the connection
    // itself, a little later each time. Once it is back the client joins the channel again, as after
    // any break. (While the page is on screen this only waits: two menders would undo each other.)
    function revive() {
        wake = 0;
        if (closed || joined) return;
        if (document.hidden && !client.realtime.isConnected()) {
            try { client.realtime.connect(); } catch { /* no connection to be had now: asked again below */ }
        }
        snooze();
    }
    const drop = () => {
        closed = true;
        joined = false;
        rest();
        if (!channel) return;
        const gone = channel;
        lobbyLeft = lobbyLeft.then(() => client.removeChannel(gone)).catch(() => {});
    };
    const giveUp = (why) => {
        if (closed) return;
        drop();
        onStatus('gone', why);
    };
    const safely = (f) => { try { f(); } catch (e) { console.warn('The outpost channel sent something the game could not read.', e); } };
    (async () => {
        await lobbyLeft;
        // a private channel asks who is joining: the player's token has to be with the socket first
        try { await client.realtime.setAuth(); } catch { /* joins as nobody, and is told no */ }
        if (closed) return;
        channel = client.channel(topic, { config: { private: isPrivate, broadcast: { self: false, ack: false }, presence: { key } } });
        channel.on('presence', { event: 'sync' }, () => { if (!closed) safely(() => onPresence(channel.presenceState())); });
        for (const event of LOBBY_EVENTS) channel.on('broadcast', { event }, (message) => { if (!closed) safely(() => onMessage(event, message?.payload)); });
        channel.subscribe((status, error) => {
            if (closed) return;
            if (status === 'SUBSCRIBED') {
                failures = 0;
                joined = true;
                rest();
                onStatus('on');
                return;
            }
            joined = false;
            const why = error?.message || { CHANNEL_ERROR: 'The connection to the other players broke.', TIMED_OUT: 'The server took too long to answer.', CLOSED: 'The server closed the channel.' }[status] || String(status);
            // The client tries again by itself after an error, a little later each time, and never
            // stops. So this link ends itself: at once when the server says no in so many words (the
            // rules in tools/supabase/schema.sql are missing: asking again changes nothing), after a
            // few tries when the connection keeps breaking, and when the channel was closed, which
            // is not tried again at all. The game opens a new link later (js/ui/main.js).
            if (status === 'CLOSED' || /unauthori[sz]ed|permission/i.test(why) || ++failures >= LOBBY_TRIES) giveUp(why);
            else {
                if (!wake) snooze();
                onStatus('off', why);
            }
        });
    })();
    return {
        track(record) { if (joined) channel.track(record).catch(() => {}); },
        send(event, payload) { if (!joined || !client.realtime.isConnected()) return false; channel.send({ type: 'broadcast', event, payload }).catch(() => {}); return true; },
        close() { if (!closed) drop(); },
    };
}

/** Whether this browser runs a small worker made on the spot (asked once, before the client is made). */
function workerRuns() {
    return new Promise((done) => {
        let worker = null;
        let src = '';
        const end = (ok) => {
            clearTimeout(timer);
            try { worker?.terminate(); } catch { /* it never started */ }
            if (src) URL.revokeObjectURL(src);
            done(ok);
        };
        const timer = setTimeout(() => end(false), 1500);
        try {
            src = URL.createObjectURL(new Blob(['postMessage(1)'], { type: 'application/javascript' }));
            worker = new Worker(src);
            worker.onmessage = () => end(true);
            worker.onerror = () => end(false);
        } catch { end(false); }
    });
}

/**
 * The Supabase client. The server keeps a live connection open only while it hears from the client
 * every half minute or so, and a browser slows the timers of a page that is out of sight until that
 * word comes too late. So the client sends it from a worker (`worker`), which is not slowed: this is
 * what keeps a player whose game is open in the background in the outpost. Where a worker cannot run,
 * the client uses the page's own timers, as it did before.
 * @param {object} [realtime]   more settings for the live connection (the checks use a faster heartbeat)
 */
export async function openClient(url, anonKey, realtime = {}) {
    if (!window.supabase) await loadScript('assets/vendor/supabase.js');
    return window.supabase.createClient(url, anonKey, {
        global: { fetch: patientFetch((...a) => fetch(...a)) },
        auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: 'implicit' },
        realtime: { worker: await workerRuns(), ...realtime },
    });
}

/**
 * The sign-in service answering "too many at once" (429) or "over the plan's use" (402) says nothing about the
 * sign-in itself, but the Supabase client takes every answer it does not know as temporary (only 5xx) as the
 * sign-in being gone: it forgets it, and a guest, whose game is held by nothing else, would start anew. So those
 * two are passed on to it as "busy" (503): it keeps the sign-in and tries again later.
 */
export const BUSY_STATUS = new Set([402, 429]);
export function patientFetch(base) {
    return async (input, init) => {
        const res = await base(input, init);
        const href = typeof input === 'string' ? input : input?.url || String(input);
        if (!BUSY_STATUS.has(res.status) || !href.includes('/auth/v1/')) return res;
        return new Response(await res.text(), { status: 503, statusText: 'Busy', headers: res.headers });
    };
}

/** Where the page keeps, for its next start, that an account's sign-in was lost (its email): it then says so. */
export const SIGNED_OUT_KEY = 'dreamgravity.signedOut';
const remember = (key, value) => { try { localStorage.setItem(key, value); } catch { /* private mode */ } };

async function supabaseBackend({ url, anonKey }) {
    const client = await openClient(url, anonKey);
    let user = null;
    const listeners = new Set();
    const set = (session) => {
        const u = session?.user;
        const next = u ? { id: u.id, email: u.email || null, guest: !!u.is_anonymous, verified: !!u.email } : null;
        const changed = (next?.id || null) !== (user?.id || null) || (next?.email || null) !== (user?.email || null);
        user = next;
        if (changed) for (const f of listeners) f(user);
    };
    const check = (error) => { if (error) throw new Error(error.message || 'The server did not answer.'); };
    const back = () => location.origin + location.pathname;      // links come back to this very page
    let renewing = null;                  // (the renewal going on)
    /** The server did not take the sign-in: renews it, or makes a new guest when it holds no more. Throws when there is no answer. */
    async function renew() {
        // Most often the sign-in's short-lived token ran out (the device slept, the tab was
        // frozen): a fresh one from the long-lived one, and the move again. The player stays who they are.
        let fresh;
        try { fresh = await client.auth.refreshSession(); } catch (e) { fresh = { error: e }; }
        if (fresh?.data?.session) { set(fresh.data.session); return; }
        // no answer (offline, the server busy): nothing is known to be wrong with the account
        const status = fresh?.error?.status;
        if (!(status >= 400 && status < 500) || BUSY_STATUS.has(status) || status === 408) throw new Error('The server could not be reached.');
        // the sign-in holds no more (the account was removed, or signed out everywhere): a new guest.
        // An account with an email is only left with a word: it is kept, and can be signed in to again.
        if (user && !user.guest) remember(SIGNED_OUT_KEY, user.email || 'your account');
        await client.auth.signOut({ scope: 'local' }).catch(() => {});
        const made = await client.auth.signInAnonymously();
        check(made.error);
        set(made.data.session);
    }
    return {
        async start() {
            const { data, error } = await client.auth.getSession();
            check(error);
            if (data.session) set(data.session);
            else {
                const made = await client.auth.signInAnonymously();
                check(made.error);
                set(made.data.session);
            }
            client.auth.onAuthStateChange((_event, session) => { if (session) set(session); });
        },
        user: () => user,
        onChange(f) { listeners.add(f); },
        async play(ops, base = null, seat = null, ver = VERSION, social = null) {
            for (let attempt = 0; ; attempt++) {
                const { data, error } = await client.functions.invoke('play', { body: { ops, ...(base === null ? {} : { base }), ...(seat ? { seat } : {}), ver, ...(social ? { social } : {}) } });
                if (!error) return data;
                const status = error.context?.status;
                if (status === 423) throw Object.assign(new Error('Your game goes on on another device.'), { elsewhere: true });
                if (status === 409 && attempt < 4) { await wait(300 * (attempt + 1)); continue; }     // our own earlier request is still running
                if (status === 401 && attempt === 0) {
                    // (a move and a look can be on their way at once: one renewal does for both)
                    renewing = renewing || renew().finally(() => { renewing = null; });
                    await renewing;
                    continue;
                }
                if (status === 401) throw new Error('The server did not accept the sign-in. Try again in a moment.');
                let message = 'The server could not be reached.';
                try { message = (await error.context.json()).error || message; } catch { /* no body */ }
                throw new Error(message);
            }
        },
        async addEmail(email) {
            const { error } = await client.auth.updateUser({ email }, { emailRedirectTo: back() });
            if (error && /already|exists|registered/i.test(`${error.code} ${error.message}`)) return { taken: true };
            check(error);
            return {};
        },
        async signIn(email) {
            check((await client.auth.signInWithOtp({ email, options: { shouldCreateUser: false, emailRedirectTo: back() } })).error);
        },
        async signOut() {
            // (this device only: the player's other devices stay signed in and go on with the game)
            check((await client.auth.signOut({ scope: 'local' })).error);
            const made = await client.auth.signInAnonymously();
            check(made.error);
            set(made.data.session);
        },
        // (everybody may read the counts: see the policy on `serials` in tools/supabase/schema.sql)
        async found() {
            const { data, error } = await client.from('serials').select('card_id, n');
            check(error);
            return Object.fromEntries((data || []).map((row) => [row.card_id, Number(row.n)]));
        },
        lobby: (handlers) => outpostLink(client, handlers),
    };
}

/** Whether version `a` ('0.48.53') is after `b` (a missing one is before every other). */
export function newerVersion(a, b) {
    if (typeof a !== 'string') return false;
    if (typeof b !== 'string') return true;
    const x = a.split('.').map(Number), y = b.split('.').map(Number);
    for (let i = 0; i < Math.max(x.length, y.length); i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0);
    return false;
}

/** This page's own id, new each time the game is loaded: the server lets the newest page play (server/play.js `seat`),
 *  so the game cannot go on on two devices at once. */
export const SEAT = Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => (b % 36).toString(36)).join('');

/** @returns the backend, started: there is a player from here on */
export async function connectCloud() {
    const backend = TEST ? TEST.cloud : await supabaseBackend(CLOUD);
    await backend.start();
    // The page and the server are updated separately, one after the other. While the two are on
    // different versions of the save, say so plainly instead of showing a game the page cannot read.
    // `stale` when it is this page that is behind: it will not pass until the page is loaded again.
    // The game's version too (js/data/version.js): a page on another one than the server's plays nothing (the owner,
    // 2026-12-30: "make sure a player in a version newer of older cant play"; server/play.js otherVersion). A server
    // before 0.48.53 says none: an older one.
    const play = backend.play;
    backend.play = async (ops, base = null, social = null) => {
        const body = await play(ops, base, SEAT, VERSION, social);
        const v = body.save ? body.save.v : body.v;          // (an answer to looks only carries no save: its version alone)
        if (v !== SAVE_VERSION || body.ver !== VERSION) {
            const stale = v !== SAVE_VERSION ? v > SAVE_VERSION : newerVersion(body.ver, VERSION);
            // (`played`: whether it played the moves it was sent. One on another version of the game plays none; one that
            // says no version, from before that lock, played them by its own rules: js/ui/store.js)
            const played = typeof body.ver !== 'string' || body.ver === VERSION;
            throw Object.assign(new Error(stale
                ? 'The game was updated. Reload this page to play on.'
                : 'The game is being updated: this page and the server are on different versions. Try again in a few minutes.'), { updating: true, stale, played });
        }
        return body;
    };
    return backend;
}
