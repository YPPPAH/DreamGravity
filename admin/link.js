// The stats page's link to the server: the sign-in the game left in this browser, and the questions asked with it.
// The page makes no account and signs nobody in: that is done in the game.
import { CLOUD } from '../js/data/cloud.js';
import { openClient } from '../js/ui/cloud.js';

/** An error the page shows as it is. `why`: 'signin' (nobody signed in here, or a guest), 'owner' (not the owner). */
export const refusal = (why, message) => Object.assign(new Error(message), { why });
const SIGN_IN = 'Sign in to the game with your email in this browser, then come back to this page.';

/** @returns {Promise<(q: number | object) => Promise<object>>} asks for the numbers of so many days, or { poll } (server/admin.js adminPolls) */
export async function openLink() {
    if (globalThis.__dgTest) return globalThis.__dgTest.ask;
    const client = await openClient(CLOUD.url, CLOUD.anonKey);
    return async (q) => {
        const asked = typeof q === 'number' ? { days: q } : q;
        const { data } = await client.auth.getSession();
        if (!data?.session || data.session.user?.is_anonymous) throw refusal('signin', SIGN_IN);
        for (let again = false; ; again = true) {
            const { data: body, error } = await client.functions.invoke('admin', { body: asked });
            if (!error) return body;
            const status = error.context?.status;
            if (status === 401 && !again) { await client.auth.refreshSession().catch(() => {}); continue; }
            if (status === 401) throw refusal('signin', SIGN_IN);
            let said = '';
            try { said = (await error.context.json()).error; } catch { /* no body */ }
            if (status === 403) throw refusal('owner', said);
            if (status === 404) throw refusal('', 'The server has no "admin" function yet: it still has to be deployed.');
            throw refusal('', said || 'The server could not be reached.');
        }
    };
}
