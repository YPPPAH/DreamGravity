// The fair test: what each creature is worth in a fight when everything else is even. Six of one tier, drawn at
// random, three against three, at the same level, with middling stats and nothing attached; the game plays both sides.
// Run in the owner's browser, in workers (admin/fair-worker.js), with the game's own cards and rules.
import { CARDS } from '../js/data/cards.js';
import { RARITY } from '../js/data/tuning.js';
import { wildUnit } from '../js/game/cards.js';
import { playOut } from '../js/game/battle.js';
import { autoAction, carefulAction } from '../js/game/ai.js';
import { makeRng } from '../js/game/rng.js';
import { fightTally } from '../js/game/fightstats.js';

const byTier = {};
for (const c of Object.values(CARDS)) if (c.kind === 'creature') (byTier[c.rarity] ||= []).push(c.id);
/** The tiers with enough creatures for two sides, and who is in them. */
const order = (id) => RARITY[id].order;
export const FAIR_TIERS = Object.fromEntries(Object.entries(byTier).sort((a, b) => order(a[0]) - order(b[0])).filter(([, ids]) => ids.length >= 6));
/** Fights for each creature: played simply (as the Farm plays), and carefully (every move tried first: slower). */
export const FAIR_PER = { simple: 1500, careful: 800 };
const CHUNK = { simple: 400, careful: 25 };

/** The whole test in small jobs: [{ tier, play, n, seed }], the simple ones first. */
export function fairJobs(per = FAIR_PER) {
    const jobs = [];
    for (const play of ['simple', 'careful']) for (const [tier, ids] of Object.entries(FAIR_TIERS)) {
        for (let left = Math.ceil((per[play] * ids.length) / 6); left > 0; left -= CHUNK[play]) jobs.push({ tier, play, n: Math.min(left, CHUNK[play]), seed: jobs.length + 1 });
    }
    return jobs;
}
/** One job: { [creature]: { n, w, d (damage), t (its side's damage) } }. */
export function fairRun({ tier, play, n, seed }) {
    const ids = FAIR_TIERS[tier];
    const act = play === 'careful' ? carefulAction : autoAction;
    const rng = makeRng(seed * 7919);
    const out = {};
    for (let k = 0; k < n; k++) {
        const six = rng.shuffle([...ids]).slice(0, 6).map((id) => wildUnit(id));
        const fight = playOut({ seed: rng.int(0x7fffffff), sides: [six.slice(0, 3), six.slice(3)], first: k % 2, policies: [act, act] });
        const did = fightTally(fight);
        const team = [0, 0];
        for (const u of fight.state.units) team[u.side] += did[u.id].dmg;
        for (const u of fight.state.units) {
            const c = (out[u.cardId] ||= { n: 0, w: 0, d: 0, t: 0 });
            c.n++; c.w += fight.state.winner === u.side ? 1 : 0; c.d += did[u.id].dmg; c.t += team[u.side];
        }
    }
    return out;
}
/** Adds a job's numbers to the whole's ({ simple, careful }). */
export function fairAdd(total, play, part) {
    const to = (total[play] ||= {});
    for (const [id, c] of Object.entries(part)) { const s = (to[id] ||= { n: 0, w: 0, d: 0, t: 0 }); for (const k of Object.keys(c)) s[k] += c[k]; }
    return total;
}
/** The test read: [{ id, name, rarity, simple, careful (% won), share (% of its side's damage), off }]. off: 60% or more, or 40% or less, in both. */
export function fairRead(total) {
    const won = (c) => (c?.n ? (c.w / c.n) * 100 : null);
    return Object.values(FAIR_TIERS).flat().filter((id) => total.simple?.[id]).map((id) => {
        const s = total.simple[id], simple = won(s), careful = won(total.careful?.[id]);
        return { id, name: CARDS[id].name, rarity: CARDS[id].rarity, simple, careful, share: s.t ? (s.d / s.t) * 100 : null,
            off: careful != null && ((simple >= 60 && careful >= 60) || (simple <= 40 && careful <= 40)) };
    });
}
