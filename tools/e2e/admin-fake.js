// The stats page's server, inside the browser: the real answer (server/admin.js) from the stand-in database the local
// game keeps in this browser (tools/e2e/cloud-fake.js), whose player here is the owner. In the address:
//   ?sample     a made-up month of 14 players instead (tools/stats-sample.js); &fresh: counted only since yesterday
//   ?stranger   somebody who is not the owner        ?signedout   nobody signed in
import { adminLook, adminPolls, adminFeedback, adminSwitches, adminTown } from '../../server/admin.js';
import { memoryDb } from '../../server/memory-db.js';
import { world } from '../stats-sample.js';

export function fakeAdmin() {
    const q = new URLSearchParams(location.search);
    const local = () => JSON.parse(localStorage.getItem('dreamgravity.fakecloud') || '{}');
    const sample = q.has('sample') ? world(Date.now(), q.has('fresh') ? { spanDays: 1 } : {}) : null;
    return {
        async ask(asked) {
            const { refusal } = await import('../../admin/link.js');
            const kept = local();
            if (q.has('signedout') || (!sample && !kept.user)) throw refusal('signin', 'Sign in to the game with your email in this browser, then come back to this page.');
            const user = sample ? sample.owners[0] : kept.user.id;
            const value = sample || { ...kept.db, owners: [user] };
            // (the page writes nothing but polls, answers, switches, town buildings and the project on the town's lot, with
            // the gifts a building taken down clears: those go into the local game's database)
            const mine = (v) => ({ polls: v.polls, feedback: v.feedback, switches: v.switches, townBuilt: v.townBuilt, townPick: v.townPick, town: v.town });
            const set = (v) => { if (sample) Object.assign(sample, mine(v)); else localStorage.setItem('dreamgravity.fakecloud', JSON.stringify({ ...local(), db: { ...local().db, ...mine(v) } })); };
            const db = memoryDb({ get: () => value, set });
            const who = { user: q.has('stranger') ? 'nobody' : user, verified: true, now: Date.now(), db };
            const out = asked?.switch ? await adminSwitches({ ...who, sw: asked.switch }) : asked?.town ? await adminTown({ ...who, town: asked.town }) : asked?.poll ? await adminPolls({ ...who, poll: asked.poll }) : asked?.feedback ? await adminFeedback({ ...who, feedback: asked.feedback }) : await adminLook({ ...who, days: asked });
            if (out.status !== 200) throw refusal(out.status === 403 ? 'owner' : '', out.body.error);
            return JSON.parse(JSON.stringify(out.body));
        },
    };
}
