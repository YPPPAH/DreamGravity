// The game's link to its server (Supabase): who the player is, and sending moves.
//
// Everyone has an account from the first moment. A new player is a guest: a real account with no
// email. Adding an email later keeps that same account and game, so a guest's cards go with them.
//
// A backend is:
//   start()            makes sure there is a player (a guest if nobody is signed in)
//   user()             { id, email, guest }
//   onChange(f)        f(user) when the player changes (signed in from an email link, signed out)
//   play(ops)          sends moves to server/play.js -> { save, results, now }; throws when it cannot be reached
//   addEmail(email)    a guest claims an email: a link is sent, the game stays. -> { taken: true } if the
//                      email already has an account
//   signIn(email)      sends a sign-in link for an account that exists
//   signOut()          leaves the account; a new guest starts
import { CLOUD } from '../data/cloud.js';
import { SAVE_VERSION } from '../game/save.js';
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

async function supabaseBackend({ url, anonKey }) {
    if (!window.supabase) await loadScript('assets/vendor/supabase.js');
    const client = window.supabase.createClient(url, anonKey, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: 'implicit' } });
    let user = null;
    const listeners = new Set();
    const set = (session) => {
        const u = session?.user;
        const next = u ? { id: u.id, email: u.email || null, guest: !!u.is_anonymous } : null;
        const changed = (next?.id || null) !== (user?.id || null) || (next?.email || null) !== (user?.email || null);
        user = next;
        if (changed) for (const f of listeners) f(user);
    };
    const check = (error) => { if (error) throw new Error(error.message || 'The server did not answer.'); };
    const back = () => location.origin + location.pathname;      // links come back to this very page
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
        async play(ops) {
            for (let attempt = 0; ; attempt++) {
                const { data, error } = await client.functions.invoke('play', { body: { ops } });
                if (!error) return data;
                const status = error.context?.status;
                if (status === 409 && attempt < 4) { await wait(300 * (attempt + 1)); continue; }     // our own earlier request is still running
                if (status === 401 && attempt === 0) {
                    // the server no longer knows this player (the account was removed): start as a new guest
                    await client.auth.signOut({ scope: 'local' }).catch(() => {});
                    const made = await client.auth.signInAnonymously();
                    check(made.error);
                    set(made.data.session);
                    continue;
                }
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
            check((await client.auth.signOut()).error);
            const made = await client.auth.signInAnonymously();
            check(made.error);
            set(made.data.session);
        },
    };
}

/** @returns the backend, started: there is a player from here on */
export async function connectCloud() {
    const backend = TEST ? TEST.cloud : await supabaseBackend(CLOUD);
    await backend.start();
    // The page and the server are updated separately. If the server still plays by other rules, say
    // so plainly instead of showing a game the page cannot read.
    const play = backend.play;
    backend.play = async (ops) => {
        const body = await play(ops);
        if (body.save?.v !== SAVE_VERSION) throw new Error('The game is being updated: this page and the server are on different versions. Try again in a few minutes.');
        return body;
    };
    return backend;
}
