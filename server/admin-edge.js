// The Supabase Edge Function "admin": the owner's stats page asks it (server/admin.js). tools/build-server.mjs
// bundles this into supabase/functions/admin/index.ts. It reads the numbers, and writes nothing but the owner's polls, answers, switches, town buildings and the town lot's project.
import { createClient } from 'npm:@supabase/supabase-js@2';
import { adminLook, adminPolls, adminFeedback, adminSwitches, adminTown } from './admin.js';
import { tokenChecker } from './auth.js';

const checkToken = tokenChecker({ url: Deno.env.get('SUPABASE_URL') });
const CORS = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const json = (status, body) => new Response(JSON.stringify(body), { status, headers: { ...CORS, 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });

Deno.serve(async (req) => {
    if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
    if (req.method !== 'POST') return json(405, { error: 'POST only.' });
    try {
        const admin = createClient(Deno.env.get('SUPABASE_URL'), Deno.env.get('SUPABASE_SERVICE_ROLE_KEY'), { auth: { persistSession: false, autoRefreshToken: false } });
        const token = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '');
        const local = await checkToken(token).catch(() => null);
        if (local?.bad) return json(401, { error: 'Sign in first.' });
        let user = local?.user;
        let verified = !!user && !user.is_anonymous && !!user.email;
        if (!user) {
            const { data } = await admin.auth.getUser(token);
            if (!data?.user) return json(401, { error: 'Sign in first.' });
            user = data.user;
            verified = !user.is_anonymous && !!user.email && !!user.email_confirmed_at;
        }
        let body;
        try { body = await req.json(); } catch { return json(400, { error: 'Not a question.' }); }
        const rpc = async (name, args) => {
            const { data, error } = await admin.rpc(name, args);
            if (error) throw new Error(`database: ${error.message}`);
            return data;
        };
        const db = {
            statsRead: (id, days, now, skip) => rpc('stats_read', { p_user: id, p_days: days, p_now: new Date(now).toISOString(), p_skip: skip }),
            pollAdmin: (id, what, poll, now) => rpc('poll_admin', { p_user: id, p_do: what, p_poll: poll, p_now: new Date(now).toISOString() }),
            feedbackAdmin: (id, what, arg, now) => rpc('feedback_admin', { p_user: id, p_do: what, p_arg: arg, p_now: new Date(now).toISOString() }),
            switchAdmin: async (id, sid, off, now) => {
                const rows = await rpc('switch_admin', { p_user: id, p_id: sid, p_off: off, p_now: new Date(now).toISOString() });
                return rows && rows.map((r) => ({ id: r.id, off: r.off, at: Date.parse(r.at) }));
            },
            townBuiltAdmin: async (id, bid, built, now) => {
                const rows = await rpc('town_built_admin', { p_user: id, p_id: bid, p_built: built, p_now: new Date(now).toISOString() });
                return rows && rows.map((r) => ({ id: r.id, week: r.week, at: Date.parse(r.at) }));
            },
            townPickAdmin: (id, pid, now) => rpc('town_pick_admin', { p_user: id, p_id: pid, p_now: new Date(now).toISOString() }),
        };
        const who = { user: user.id, verified, now: Date.now(), db };
        const out = body?.switch ? await adminSwitches({ ...who, sw: body.switch }) : body?.town ? await adminTown({ ...who, town: body.town }) : body?.poll ? await adminPolls({ ...who, poll: body.poll }) : body?.feedback ? await adminFeedback({ ...who, feedback: body.feedback }) : await adminLook({ ...who, days: body?.days });
        return json(out.status, out.body);
    } catch {
        return json(500, { error: 'The server had a problem. Try again.' });
    }
});
