// Cloud saves: sign in with an email link, and the save follows the player between devices.
//
// The game still saves in the browser first. The cloud holds a copy with a revision number; a write
// only goes through if the cloud still has the revision this device last saw, so two devices can
// never silently overwrite each other. When they have drifted apart, the player picks which to keep.
//
// A backend is { user(), onChange(f), sendLink(email), signOut(), pull(), push(data, rev), takeSerials(ids) }:
//   takeSerials(ids)  -> the next number of the shared count for each card design, in order; works
//                        for guests too, so their cards are numbered like everyone's
//   pull()            -> { data, rev } or null when the player has no cloud save yet
//   push(data, rev)   -> { rev } with the new revision, or { conflict: true } when the cloud moved on.
//                        rev null means "create my first cloud save".
import { CLOUD } from '../data/cloud.js';

function loadScript(src) {
    return new Promise((ok, fail) => {
        const el = document.createElement('script');
        el.src = src;
        el.onload = ok;
        el.onerror = () => fail(new Error('The cloud library could not be loaded.'));
        document.head.append(el);
    });
}

async function supabaseBackend({ url, anonKey }) {
    if (!window.supabase) await loadScript('assets/vendor/supabase.js');
    const client = window.supabase.createClient(url, anonKey, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: 'implicit' } });
    let user = null;
    const listeners = new Set();
    const set = (session) => {
        const next = session?.user ? { id: session.user.id, email: session.user.email } : null;
        const changed = (next?.id || null) !== (user?.id || null);
        user = next;
        if (changed) for (const f of listeners) f(user);
    };
    set((await client.auth.getSession()).data.session);
    client.auth.onAuthStateChange((_event, session) => set(session));
    const check = (error) => { if (error) throw new Error(error.message || 'The cloud did not answer.'); };
    return {
        user: () => user,
        onChange(f) { listeners.add(f); },
        async sendLink(email) {
            // the link comes back to this very page, wherever the game is hosted
            const { error } = await client.auth.signInWithOtp({ email, options: { emailRedirectTo: location.origin + location.pathname } });
            check(error);
        },
        async signOut() { check((await client.auth.signOut()).error); },
        async takeSerials(ids) {
            const { data, error } = await client.rpc('take_serials', { ids });
            check(error);
            return data.map(Number);
        },
        async pull() {
            const { data, error } = await client.from('saves').select('data, rev').eq('user_id', user.id).maybeSingle();
            check(error);
            return data ? { data: data.data, rev: Number(data.rev) } : null;
        },
        async push(data, rev) {
            if (rev == null) {
                const { error } = await client.from('saves').insert({ user_id: user.id, data, rev: 1 });
                if (error?.code === '23505') return { conflict: true };       // a save appeared in the meantime
                check(error);
                return { rev: 1 };
            }
            const { data: rows, error } = await client.from('saves').update({ data, rev: rev + 1 }).eq('user_id', user.id).eq('rev', rev).select('rev');
            check(error);
            return rows.length ? { rev: rev + 1 } : { conflict: true };
        },
    };
}

/** @returns the cloud backend, or null when cloud saves are not set up for this copy of the game */
export async function connectCloud() {
    // ?debug plays on its own, away from the real database, so tests and experiments use up no card numbers
    const params = new URLSearchParams(location.search);
    if (params.has('debug')) return params.has('fakecloud') ? (await import('./cloud-fake.js')).fakeBackend() : null;
    if (!CLOUD.url || !CLOUD.anonKey) return null;
    return supabaseBackend(CLOUD);
}
