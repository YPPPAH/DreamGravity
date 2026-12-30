// The deep floors' items (their numbers: js/data/tuning/mining.js kit, after the supplies; the menus: the tool shed,
// js/ui/screens/mountains.js; in the mine: js/ui/mine.js). Made at the tool shed as the supplies are, each of a find of
// a floor below and one thing from outside the mine; held as counts (save.mining.kit) and used up from the mine's bar:
// - thrown on rock beside the floor, as dynamite (js/game/ops.js mineHit, `tool`; the rock: server/play.js mineDig):
//   the Blasting Charge (a round blast, wider than dynamite's) and the Drill (a straight tunnel the way it faces). What
//   they break gives way at once, its finds the thrower's, as dynamite's (the Charge's rock up to its `hard`, which is
//   harder than dynamite's: js/game/minework.js blastHard; the Drill's whatever its hardness);
// - used where the player is (js/game/ops.js mineUse):
//   the Flare: today's way down on the floor shown to everybody on it. Kept by the server in the floor's own rock, on
//     a cell past its grid (FLARE_CELL: the database takes cells up to it, and nobody digs there), so no new table;
//   the Rope Ladder: down to the deepest floor the player climbed down to today, at once;
//   the Warp Stone: back to the floor's rope at once (the page's: nothing of it is the server's but the stone);
//   the Miner's Tonic: swings count twice for a while (js/game/pickaxes.js swingHits: the server counts them so);
//   the Echo Bell: for a while, the floor's chests, geodes and fossils show through the rock (the page's);
//   the Lucky Brew: for a while, more rocks give their cards twice (fortuneAt: one roll with the Heart of the
//     Mountain's Fortune and the Prospector's Pan's).
//   The tonic, the bell and the brew keep their time in the save (`tonic`, `brew`: until when; `bell`: { day, floor,
//   until }): used again while one runs, it runs longer, up to the item's `most`.
import { T } from '../data/tuning.js';
import { treasurePct } from './event.js';
import { mineLayout, isRock, broken } from './mine.js';

const K = () => T.mining.kit;

/** The supplies (put down in the mine), the items thrown on rock, the items used where the player is. */
export const PUT_KINDS = ['support', 'lantern', 'rail'];
export const BLAST_KINDS = ['dynamite', 'charge', 'drill'];
export const USE_KINDS = ['flare', 'ladder', 'warp', 'tonic', 'bell', 'brew'];
/** The deep floors' items, in the tool shed's order. */
export const DEEP_ITEMS = ['flare', 'ladder', 'drill', 'tonic', 'bell', 'brew', 'warp', 'charge'];
/** The Drill's ways. */
export const DIRS = ['up', 'down', 'left', 'right'];
/** The cell of a floor's rock the Flare's light is kept on (past every floor's grid). */
export const FLARE_CELL = 65535;

/** Whether a save's Miner's Tonic (or Lucky Brew: `kind`) runs at `now`. */
export const runs = (save, kind, now) => (save?.mining?.[kind] || 0) > now;
/** How many times a save's swing counts at `now` for the Miner's Tonic (1: none runs). */
export const tonicTimes = (save, now) => (runs(save, 'tonic', now) ? K().tonic.times : 1);
/** Whether a save's Echo Bell rings on a floor of a day at `now`. */
export const bellOn = (save, day, floor, now) => { const b = save?.mining?.bell; return !!b && b.day === day && b.floor === floor && b.until > now; };
/** In how many of a hundred rocks a save breaks at `now` the cards come twice: the treasures' and relics' Fortune (the
 *  Heart of the Mountain, the Prospector's Pan) and the Lucky Brew's, one roll (js/game/minetreasure.js withFortune). */
export const fortuneAt = (save, now) => treasurePct(save, 'fortunePct', now) + (runs(save, 'brew', now) ? K().brew.pct : 0);

/** Why a Flare cannot be lit on a floor of a day ('' : it can, if nobody lit one there yet). */
export const flareWhy = (day, floor) => (mineLayout(day, floor).gate === null ? 'There is no way down from this floor.' : '');
export const FLARE_LIT = 'A flare burns on this floor already today.';
/** A Flare on a floor whose way down is broken already (kept: bug hunt 5; the page and server/play.js mineUseDo say it). */
export const FLARE_OPEN = 'The way down is open already.';
/** A Warp Stone at the rope (kept: the page says it before sending). */
export const WARP_HERE = 'You are at the rope already.';

/**
 * An item of USE_KINDS used on a floor (`s` the save, changed): what the move answers besides { kind, floor } (the Rope
 * Ladder: { to }, the floor it goes down to; the tonic, the bell, the brew: { until }), or an error thrown (nothing used).
 * The Flare: lit only once the server put its light on the floor (`op.lit`: server/play.js mineUseDo).
 */
export function useItem(s, kind, floor, op, ctx) {
    const k = K()[kind], now = ctx.now, day = ctx.dateKey;
    if (kind === 'flare') {
        const why = flareWhy(day, floor);
        if (why) throw new Error(why);
        if (!op.lit) throw new Error(FLARE_LIT);
        return {};
    }
    if (kind === 'ladder') {
        const to = s.mining.down?.[day] || 1;
        if (to <= floor) throw new Error(to > 1 ? 'You are as deep as you went today.' : 'Climb down a floor first: the ladder goes to the deepest you reached today.');
        return { to };
    }
    if (kind === 'warp') return {};
    if (kind === 'bell') {
        const from = bellOn(s, day, floor, now) ? s.mining.bell.until : now;
        if (from + k.ms > now + k.most) throw new Error('The bell is still ringing.');
        s.mining.bell = { day, floor, until: from + k.ms };
        return { until: s.mining.bell.until };
    }
    const from = Math.max(now, s.mining[kind] || 0);                // (the tonic, the brew)
    if (from + k.ms > now + k.most) throw new Error(kind === 'tonic' ? 'You have had enough tonic for now.' : 'You have had enough brew for now.');
    s.mining[kind] = from + k.ms;
    return { until: s.mining[kind] };
}

/** The cells a Drill on rock `cell` breaks, the way `dir`: the rock of the K().drill.length cells from it on that line not
 *  given way, up to the border (never into it; past the way down, a ladder, as past floor). */
export function drillCells(lay, hits, cell, dir) {
    const { g } = lay;
    const [dx, dy] = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[dir] || [0, 0];
    if (!dx && !dy) return [];
    const out = [];
    let x = cell % g.cols, y = Math.floor(cell / g.cols);
    for (let n = 0; n < K().drill.length; n++, x += dx, y += dy) {
        if (x < 1 || y < 1 || x >= g.cols - 1 || y >= g.rows - 1) break;
        const i = y * g.cols + x;
        if (lay.kinds[i] === 'wall') break;
        if (isRock(lay.kinds[i]) && i !== lay.gate && !broken(lay, hits, i)) out.push(i);
    }
    return out;
}
