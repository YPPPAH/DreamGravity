// A gift for a job well done, besides its coins and XP: a townsperson's request or quest (js/game/folk.js), an order of
// the Mountains' board (js/game/minework.js). One of a few kinds, drawn among those that help the player now (the owner,
// 2026-12-30: "give more varied rewards not so fixed things ... giving for example some copper needed to progress early
// on"): some of what their next pickaxe takes, ores of their player level, a geode, Stardust, or a pack. The kinds, how
// likely each is and how much: T.bonus (my numbers). The pickaxe's things go by the player level too, as the ores do
// (the owner, 2026-12-31, bug hunt 7: till then a player with the Gold Pickaxe could be given Mithril Ore at level 20):
// only those whose ore is open to it (partFrom), the kind left out while none is.
//
// A gift is { packs?: { id: n }, cards?: { id: n }, dust?: n }: one kind each. Drawn from its own `rng` (the caller's:
// a job's or an order's seed), so it is the same on every page and the server, and the other draws stay as they were.
// It is drawn once, when the day's board begins (or an order is drawn again), and kept on the board (js/game/folk.js
// folkKept, js/game/minework.js boardOf): what a job shows is what it pays all day, whatever the player holds, makes or
// reaches meanwhile (till 0.48.55 it was drawn again from the save each time, so it changed under them: bug hunt 6).
import { T } from '../data/tuning.js';
import { CARDS } from '../data/cards.js';
import { isOpen, playerLevel } from './player.js';
import { PICK_IDS, pickOf, pickPrice } from './pickaxes.js';
import { heldOf, putStack } from './cards.js';

const B = () => T.bonus;
/** Of a list of [from level, card, least, most]: the rows open at `level`, the newest `B().recent` of them. */
export const rowsAt = (rows, level) => rows.filter(([from, id]) => from <= level && CARDS[id]).slice(-B().recent);

/** The pickaxe after the player's (null: they have the last, or the Mountains are not open to them). */
function nextPick(save) {
    if (!isOpen(save, 'mountains')) return null;
    const next = PICK_IDS[PICK_IDS.indexOf(pickOf(save).id) + 1];
    return next && pickPrice(next) ? next : null;
}

/**
 * The player level from which a thing a pickaxe takes may be a gift: the row of `ores` of the ore it is of. Its own row;
 * an ingot's (T.mining.smelt), the latest of the rows of what it is smelted from (copper and tin for bronze; the lower
 * floors' coal and flux, Anthracite and Fluorite, have none and do not count); Infinity, never, for anything else the
 * mine gives (the deep floors' Adamantite and Sunstone, and Orichalcum Ore, so its ingot too: past the rows); the first
 * row's for what it does not give (a Wood Log, of the woods).
 */
export function partFrom(id) {
    const row = B().ores.find(([, x]) => x === id);
    if (row) return row[0];
    const smelt = T.mining?.smelt?.[id];
    if (smelt) { const of = Object.keys(smelt).map(partFrom).filter(Number.isFinite); return of.length ? Math.max(...of) : Infinity; }
    const mined = Object.values(T.mining?.loot || {}).some((list) => list.some(([x]) => x === id));
    return mined ? Infinity : Math.min(...B().ores.map(([lv]) => lv));
}

/** What of the next pickaxe a gift may be at a player level: [[card, how many it takes]], those open to it (partFrom). */
const pickParts = (save, level) => { const next = nextPick(save); return next ? Object.entries(pickPrice(next).needs).filter(([id]) => partFrom(id) <= level) : []; };

/** The kinds of gift open to a player, each [kind, weight] (`level`: the player level the ores, geodes and the pickaxe's
 *  things are of). */
export function bonusKinds(save, { level = playerLevel(save) } = {}) {
    const w = B().weights, out = [['pack', w.pack]];
    if (isOpen(save, 'mountains')) {
        if (pickParts(save, level).length) out.push(['pick', w.pick]);
        if (rowsAt(B().ores, level).length) out.push(['ore', w.ore]);
        if (rowsAt(B().geodes, level).length) out.push(['geode', w.geode]);
    }
    if (isOpen(save, 'magic')) out.push(['dust', w.dust]);
    return out;
}

/**
 * A gift drawn for a player: `pack` the pack it gives when it is a pack, `level` the player level its ores, geodes and
 * pickaxe's things are of (the townsfolk's: their board's, kept for the day). Some of the next pickaxe's things: one it
 * takes whose ore is open at that level, a third of it (rounded up: one copper ingot of the copper pickaxe's three), one
 * the player is short of first.
 */
export function drawBonus(save, rng, { pack, level = playerLevel(save) }) {
    const kinds = bonusKinds(save, { level });
    let r = rng.next() * kinds.reduce((a, [, w]) => a + w, 0), kind = kinds[0][0];
    for (const [k, w] of kinds) { if (r < w) { kind = k; break; } r -= w; }
    const between = ([, id, lo, hi]) => ({ cards: { [id]: lo + rng.int(hi - lo + 1) } });
    if (kind === 'pick') {
        const needs = pickParts(save, level);
        const short = needs.filter(([id, n]) => heldOf(save, id) < n);
        const [id, n] = (short.length ? short : needs)[rng.int((short.length ? short : needs).length)];
        return { cards: { [id]: Math.max(1, Math.ceil(n / B().pickShare)) } };
    }
    if (kind === 'ore') { const rows = rowsAt(B().ores, level); return between(rows[rng.int(rows.length)]); }
    if (kind === 'geode') { const rows = rowsAt(B().geodes, level); return between(rows[rng.int(rows.length)]); }
    if (kind === 'dust') return { dust: B().dust[0] + Math.round(B().dust[1] * playerLevel(save)) };
    return { packs: { [pack]: 1 } };
}

/** Gives a gift into a save (the cards onto their counts). */
export function giveBonus(s, gift, now) {
    for (const [id, n] of Object.entries(gift?.packs || {})) s.packs[id] = (s.packs[id] || 0) + n;
    for (const [id, n] of Object.entries(gift?.cards || {})) for (let k = 0; k < n; k++) putStack(s, { id }, now);
    if (gift?.dust > 0) s.dust = (s.dust || 0) + gift.dust;
}

/** Whether a gift is one as drawn here (for a save's checks and tests): one kind, of one thing. */
export function isBonus(g) {
    if (!g || typeof g !== 'object' || Array.isArray(g) || Object.keys(g).length !== 1) return false;
    if ('dust' in g) return Number.isSafeInteger(g.dust) && g.dust > 0;
    const of = g.packs || g.cards, list = of && typeof of === 'object' && !Array.isArray(of) ? Object.entries(of) : [];
    return list.length === 1 && list.every(([id, n]) => Number.isSafeInteger(n) && n > 0 && Object.hasOwn(g.packs ? T.packs : CARDS, id));
}
