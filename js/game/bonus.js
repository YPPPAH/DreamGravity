// A gift for a job well done, besides its coins and XP: a townsperson's request or quest (js/game/folk.js), an order of
// the Mountains' board (js/game/minework.js). One of a few kinds, drawn among those that help the player now (the owner,
// 2026-12-30: "give more varied rewards not so fixed things ... giving for example some copper needed to progress early
// on"): some of what their next pickaxe takes, ores of their Mining level, a geode, Stardust, or a pack. The kinds, how
// likely each is and how much: T.bonus (my numbers).
//
// A gift is { packs?: { id: n }, cards?: { id: n }, dust?: n }: one kind each. Drawn from its own `rng` (the caller's:
// a job's or an order's seed), so it is the same on every page and the server, and the other draws stay as they were.
import { T } from '../data/tuning.js';
import { CARDS } from '../data/cards.js';
import { isOpen, playerLevel } from './player.js';
import { miningInfo } from './mine.js';
import { PICK_IDS, pickOf, pickPrice } from './pickaxes.js';
import { heldOf, putStack } from './cards.js';

const B = () => T.bonus;
/** Of a list of [from level, card, least, most]: the rows open at `level`, the newest `B().recent` of them. */
const rowsAt = (rows, level) => rows.filter(([from, id]) => from <= level && CARDS[id]).slice(-B().recent);

/** The pickaxe after the player's (null: they have the last, or the Mountains are not open to them). */
function nextPick(save) {
    if (!isOpen(save, 'mountains')) return null;
    const next = PICK_IDS[PICK_IDS.indexOf(pickOf(save).id) + 1];
    return next && pickPrice(next) ? next : null;
}

/** The kinds of gift open to a player, each [kind, weight] (`pack`: the pack this job gives as its pack). */
export function bonusKinds(save, { mining = miningInfo(save?.mining?.xp).level } = {}) {
    const w = B().weights, out = [['pack', w.pack]];
    if (isOpen(save, 'mountains')) {
        if (nextPick(save)) out.push(['pick', w.pick]);
        if (rowsAt(B().ores, mining).length) out.push(['ore', w.ore]);
        if (rowsAt(B().geodes, mining).length) out.push(['geode', w.geode]);
    }
    if (isOpen(save, 'magic')) out.push(['dust', w.dust]);
    return out;
}

/**
 * A gift drawn for a player: `pack` the pack it gives when it is a pack, `mining` the Mining level its ores are of (a
 * board's: kept for the day). Some of the next pickaxe's things: one it takes, a third of it (rounded up: one copper
 * ingot of the copper pickaxe's three), one the player is short of first.
 */
export function drawBonus(save, rng, { pack, mining = miningInfo(save?.mining?.xp).level }) {
    const kinds = bonusKinds(save, { mining });
    let r = rng.next() * kinds.reduce((a, [, w]) => a + w, 0), kind = kinds[0][0];
    for (const [k, w] of kinds) { if (r < w) { kind = k; break; } r -= w; }
    const between = ([, id, lo, hi]) => ({ cards: { [id]: lo + rng.int(hi - lo + 1) } });
    if (kind === 'pick') {
        const needs = Object.entries(pickPrice(nextPick(save)).needs);
        const short = needs.filter(([id, n]) => heldOf(save, id) < n);
        const [id, n] = (short.length ? short : needs)[rng.int((short.length ? short : needs).length)];
        return { cards: { [id]: Math.max(1, Math.ceil(n / B().pickShare)) } };
    }
    if (kind === 'ore') { const rows = rowsAt(B().ores, mining); return between(rows[rng.int(rows.length)]); }
    if (kind === 'geode') { const rows = rowsAt(B().geodes, mining); return between(rows[rng.int(rows.length)]); }
    if (kind === 'dust') return { dust: B().dust[0] + Math.round(B().dust[1] * playerLevel(save)) };
    return { packs: { [pack]: 1 } };
}

/** Gives a gift into a save (the cards onto their counts). */
export function giveBonus(s, gift, now) {
    for (const [id, n] of Object.entries(gift?.packs || {})) s.packs[id] = (s.packs[id] || 0) + n;
    for (const [id, n] of Object.entries(gift?.cards || {})) for (let k = 0; k < n; k++) putStack(s, { id }, now);
    if (gift?.dust > 0) s.dust = (s.dust || 0) + gift.dust;
}

/** Whether a gift is one as drawn here (for a save's checks and tests). */
export const isBonus = (g) => !!g && typeof g === 'object' && Object.keys(g).length === 1
    && (g.dust > 0 || Object.entries(g.packs || g.cards || {}).every(([id, n]) => Number.isInteger(n) && n > 0 && (g.packs ? !!T.packs[id] : !!CARDS[id])));
