// The Supabase Edge Function around server/play.js: who is asking, the real database, the real clock.
// tools/build-server.mjs bundles this into supabase/functions/play/index.ts, which is what is deployed.
import { createClient } from 'npm:@supabase/supabase-js@2';
import { play, LOCK_MS } from './play.js';

const CORS = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const json = (status, body) => new Response(JSON.stringify(body), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });
const must = ({ data, error }) => { if (error) throw new Error(`database: ${error.message}`); return data; };

function database(admin) {
    return {
        async lock(user, now, fresh) {
            const until = new Date(now + LOCK_MS).toISOString();
            const free = `lock_until.is.null,lock_until.lt."${new Date(now).toISOString()}"`;
            const rows = must(await admin.from('saves').update({ lock_until: until }).eq('user_id', user).or(free).select('data, rev'));
            if (rows.length) return { data: rows[0].data, rev: Number(rows[0].rev) };
            // no free row: either the player has no save yet, or another request holds it
            const made = await admin.from('saves').insert({ user_id: user, data: fresh(), rev: 1, lock_until: until }).select('data, rev');
            if (made.error) {
                if (made.error.code === '23505') return null;
                throw new Error(`database: ${made.error.message}`);
            }
            return { data: made.data[0].data, rev: 1 };
        },
        async mint(user, designs) {
            return must(await admin.rpc('mint_cards', { owner: user, ids: designs })).map(Number);
        },
        async write(user, data, rev) {
            must(await admin.from('saves').update({ data, rev: rev + 1, lock_until: null }).eq('user_id', user).select('rev'));
        },
        async unlock(user) {
            await admin.from('saves').update({ lock_until: null }).eq('user_id', user);
        },
    };
}

Deno.serve(async (req) => {
    if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
    if (req.method !== 'POST') return json(405, { error: 'POST only.' });
    try {
        const admin = createClient(Deno.env.get('SUPABASE_URL'), Deno.env.get('SUPABASE_SERVICE_ROLE_KEY'), { auth: { persistSession: false, autoRefreshToken: false } });
        const token = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '');
        const { data: who } = await admin.auth.getUser(token);
        if (!who?.user) return json(401, { error: 'Sign in first.' });
        let body;
        try { body = await req.json(); } catch { return json(400, { error: 'Not a move list.' }); }
        const out = await play({
            user: who.user.id, ops: body?.ops ?? [], db: database(admin), now: Date.now(),
            seed: () => crypto.getRandomValues(new Uint32Array(1))[0],
        });
        return json(out.status, out.body);
    } catch (e) {
        console.error(e);
        return json(500, { error: 'The server had a problem. Try again.' });
    }
});
