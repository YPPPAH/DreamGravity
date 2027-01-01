// The River's own things, apart from fishing itself (js/game/fishing.js): the fisher otters and their basket,
// the message in a bottle and the Treasure Map, the old fisher's board, the beaver dam and the campfire.
// Pure: the same on the page and the server. The moves are in js/game/ops.js; the numbers in
// js/data/tuning.js (T.fishing.river).
import { T } from '../data/tuning.js';
import { CARDS } from '../data/cards.js';
import { heldOf } from './cards.js';
import { hashSeed, makeRng } from './rng.js';
import { rollCatch, rodOf, fishOf, masteryLevel, ROD_IDS, FISH_IDS } from './fishing.js';
import { RIVER_SPOTS } from '../data/river-spots.js';

const R = () => T.fishing.river;

/**
 * The River's part of a save as it starts: rod parts held, otters (each { no, rarity, skin }) and the one at
 * work ({ no, since }) and how many catches otters made in all (`made`), the rod bought for the otters,
 * map pieces and Treasure Maps held, digs made, bottles opened and when the last one was, the old fisher's board of
 * the day (`board`: fisherBoard), when the dam was last tapped and how often.
 */
export const newRiver = () => ({ parts: {}, otters: [], otterNo: 0, work: null, made: 0, otterRod: null, pieces: 0, maps: 0, dug: 0, bottles: 0, bottleAt: 0, board: null, damAt: 0, dams: 0, shed: [], rackUp: 0, dried: 0, pans: [], panUp: 0 });

/** A River part of a save made whole (unknown or broken bits dropped). */
export function cleanRiver(r) {
    const o = r && typeof r === 'object' && !Array.isArray(r) ? r : {};
    const whole = (n) => (Number.isInteger(n) && n >= 0 ? n : 0);
    const O = R().otters;
    const otters = (Array.isArray(o.otters) ? o.otters : [])
        .filter((x) => x && Number.isInteger(x.no) && x.no >= 0 && O[x.rarity]?.skins?.includes(x.skin))
        .map((x) => ({ no: x.no, rarity: x.rarity, skin: x.skin })).slice(0, O.keep);
    const w = o.work;
    const work = w && otters.some((x) => x.no === w.no) && Number.isFinite(w.since) && w.since >= 0 ? { no: w.no, since: w.since } : null;
    return {
        parts: Object.fromEntries(Object.entries(o.parts && typeof o.parts === 'object' ? o.parts : {}).filter(([k, n]) => R().parts[k] && Number.isInteger(n) && n > 0)),
        otters, otterNo: Math.max(whole(o.otterNo), ...otters.map((x) => x.no + 1)), work, made: whole(o.made),
        otterRod: T.fishing.rods[o.otterRod] && !T.fishing.rods[o.otterRod].built ? o.otterRod : null,
        pieces: whole(o.pieces), maps: whole(o.maps), dug: whole(o.dug), bottles: whole(o.bottles), bottleAt: whole(o.bottleAt),
        // (the old fisher's one request a day, `hut` and `hutTaken`, until his board took its place, 0.48.28: dropped)
        board: cleanBoard(o.board), damAt: whole(o.damAt), dams: whole(o.dams),
        // (the upgrades made; what was left on a rack or a pan when they stopped taking time: taken off as it is)
        rackUp: Math.min(whole(o.rackUp), R().shed.ups.length),
        // (driftwood dried into a Log until bark took its place: still a Log; Hardwood into Bog Oak until Finewood took
        // its place, 0.48.25: still a Bog Oak)
        shed: (Array.isArray(o.shed) ? o.shed : []).map((x) => ({ driftwood: { wood: 'bark' }, hardwood: { wood: 'finewood' } })[x?.wood] || x)
            .filter((x) => x && Object.hasOwn(R().shed.dry, x.wood)).map((x) => ({ wood: x.wood })).slice(0, 3),
        dried: whole(o.dried),
        panUp: Math.min(whole(o.panUp), R().cookUps.length),
        pans: (Array.isArray(o.pans) ? o.pans : []).filter((x) => x && R().cook[x.dish]).map((x) => ({ dish: x.dish })).slice(0, 3),
    };
}

// ------------------------------------------------------------------ the rod workshop
/**
 * How building a rod of the mill's workshop (T.fishing.rods[id], `built`) stands for a save: `owned` (that rod or a better
 * one in hand: built already), `from` (the rod it is made of, used up: whether it is the one in hand), the fishing
 * `level` it needs, its `parts` (held/1 each), `fish` (any fish of a rarity, the Lake's or the River's), the other cards of
 * `needs`, the `coins`; `ok` when all of it is there, `use` the fish and cards it would take (the fish held most of first,
 * as the campfire takes them), `why` the first thing missing (null when ok). Null for a rod not built there.
 */
export function rodBuild(save, id) {
    const rod = Object.hasOwn(T.fishing.rods, id) ? T.fishing.rods[id] : null;
    if (!rod?.built) return null;
    const inHand = rodOf(save).id;
    const owned = ROD_IDS.indexOf(inHand) >= ROD_IDS.indexOf(id);
    const level = { need: rod.mastery || 1, ok: masteryLevel(save.fishing?.xp || 0) >= (rod.mastery || 1) };
    const from = rod.from ? { id: rod.from, ok: inHand === rod.from } : null;
    const held = save.river?.parts || {};
    const parts = (rod.parts || []).map((k) => ({ k, name: R().parts[k], have: held[k] > 0 ? held[k] : 0, ok: held[k] > 0 }));
    const use = {};
    let fish = null;
    if (rod.fish) {
        const [rarity, need] = rod.fish;
        const kinds = FISH_IDS.filter((x) => CARDS[x].rarity === rarity && heldOf(save, x) > 0).sort((p, q) => heldOf(save, q) - heldOf(save, p) || (p < q ? -1 : 1));
        let left = need, have = 0;
        for (const x of kinds) {
            have += heldOf(save, x);
            const k = Math.min(left, heldOf(save, x));
            if (k > 0) { use[x] = k; left -= k; }
        }
        fish = { rarity, need, have, ok: have >= need };
    }
    const needs = Object.entries(rod.needs || {}).map(([x, need]) => ({ id: x, need, have: heldOf(save, x), ok: heldOf(save, x) >= need }));
    for (const x of needs) use[x.id] = (use[x.id] || 0) + x.need;
    const coins = { need: rod.price, have: save.coins || 0, ok: (save.coins || 0) >= rod.price };
    const missing = parts.filter((x) => !x.ok).map((x) => x.name);
    const short = needs.filter((x) => !x.ok).map((x) => CARDS[x.id].name);
    const why = owned ? 'owned' : !level.ok ? 'level' : from && !from.ok ? 'from' : missing.length ? 'parts' : fish && !fish.ok ? 'fish' : short.length ? 'needs' : !coins.ok ? 'coins' : null;
    return { id, rod, owned, level, from, parts, fish, needs, coins, missing, short, ok: !why, why, use };
}

// ------------------------------------------------------------------ the fisher otters
/** An otter's numbers: { slow (x its rod's autoMs), basket (catches it holds), every (ms between catches, with `rod`) }. */
export function otterPace(rarity, rod) {
    const o = R().otters[rarity];
    const autoMs = T.fishing.rods[rod]?.autoMs || T.fishing.rods.wooden.autoMs;
    return { slow: o.slow, basket: o.basket, every: Math.round(autoMs * o.slow) };
}
/** The otter at work in a save, with its numbers, or null. */
export function workingOtter(save) {
    const r = save.river;
    const w = r?.work;
    const otter = w && r.otters.find((x) => x.no === w.no);
    return otter && r.otterRod ? { ...otter, ...w, ...otterPace(otter.rarity, r.otterRod) } : null;
}
/**
 * The basket at `now`: { n (catches in it), full, fullAt (when it is full: the otter stops), next (the next catch's time, null when full) }.
 * The otter makes a catch every `every` from `since` (its start, or the basket last emptied), offline too, until it is full.
 */
export function basketOf(save, now) {
    const o = workingOtter(save);
    if (!o) return { n: 0, full: false, fullAt: null, next: null };
    const n = Math.max(0, Math.min(o.basket, Math.floor((now - o.since) / o.every)));
    const full = n >= o.basket;
    return { n, full, fullAt: o.since + o.basket * o.every, next: full ? null : o.since + (n + 1) * o.every };
}
/** The catches in the basket: the otter's own draws (as the rod by itself catches: no treasure, nothing of the run, no XP). */
export function basketCatches(save, now) {
    const o = workingOtter(save);
    if (!o) return [];
    const { n } = basketOf(save, now);
    const level = masteryLevel(save.fishing.xp);
    const seed = hashSeed(save.seed, 'otter');
    return Array.from({ length: n }, (_, i) => rollCatch(seed, save.river.made + i, level, true, rodOf({ fishing: { rod: save.river.otterRod } }).rare, 1, { water: 'river', otter: true }));
}

// ------------------------------------------------------------------ the message in a bottle, the map
/** When the next bottle may drift by for a save. */
export const bottleNext = (save) => (save.river?.bottleAt || 0) + R().bottle.everyMs;
/** What bottle number `no` of a save holds: { piece } | { pack } | { bait: [id, n] } | { coins }, and a note's number. */
export function bottleOf(seed, no) {
    const B = R().bottle;
    const rng = makeRng(hashSeed(seed, 'bottle', no));
    const note = Math.floor(rng.next() * NOTES.length);
    if (rng.next() * B.packIn < 1) return { note, pack: B.pack };
    if (rng.next() * B.pieceIn < 1) return { note, piece: true };
    const span = ([lo, hi]) => lo + Math.floor(rng.next() * (hi - lo + 1));
    if (rng.next() < 0.5) return { note, bait: [rng.pick(B.baitOf), span(B.bait)] };
    return { note, coins: span(B.coins) };
}
/** The notes a bottle may hold (written by people up the river). */
export const NOTES = [
    'If you find this, the trout are biting by the stones at dawn. — M.',
    'Dear finder: I lost my best lure up here. Keep what you find instead!',
    'Day 12 on the river. The otters stole my lunch again.',
    'The old fisher says the big ones leap where the water shines.',
    'Hello from upstream! Pass it on.',
    'Whoever reads this: the beavers know more than they let on.',
    'Four pieces make the map. I only ever found three.',
    'The mill wheel sings at night. Or maybe that was me.',
];
/** Where the Treasure Map a save holds marks the woods: one of the dig spots (its index), or -1 with no map. */
export const digSpotOf = (save) => (save.river?.maps > 0 ? hashSeed(save.seed, 'dig', save.river.dug) % RIVER_SPOTS.digs.length : -1);
/** What dig number `no` gives: { coins, find (a River find of the rare tier, or null) } besides the chest's packs. */
export function chestOf(seed, no) {
    const C = R().map.chest;
    const rng = makeRng(hashSeed(seed, 'chest', no));
    const coins = C.coins[0] + Math.floor(rng.next() * (C.coins[1] - C.coins[0] + 1));
    const find = rng.next() * C.findIn < 1 ? rareFind(rng) : null;
    return { coins, packs: { ...C.packs }, find };
}
const rareFind = (rng) => {
    const pool = Object.keys(CARDS).filter((id) => CARDS[id].kind === 'material' && CARDS[id].source === 'river' && CARDS[id].rarity === 'rare');
    return rng.pick(pool);
};

// ------------------------------------------------------------------ the old fisher's board
// (B37, 0.48.28: his one request a day became a board of orders, as the mine's: js/game/minework.js boardOf)
const B = () => R().board;
/** The River fish of some rarities, the commonest first. */
const riverFish = (rarities) => fishOf('river').filter((id) => rarities.includes(CARDS[id].rarity));
/** An order's key ('bring:dace,chub', 'catch:gudgeon') read: { type, ids }, or null when the board could not draw it. */
function readKey(key) {
    const m = typeof key === 'string' && /^(bring|catch):([a-z_]+(?:,[a-z_]+)*)$/.exec(key);
    if (!m) return null;
    const ids = m[2].split(','), kinds = B()[m[1]].kinds;
    if (ids.length !== kinds.length || new Set(ids).size !== ids.length) return null;
    return ids.every((id, i) => CARDS[id]?.kind === 'fish' && CARDS[id].water === 'river' && kinds[i].includes(CARDS[id].rarity)) ? { type: m[1], ids } : null;
}
/** An order at a fishing level: { key, type, needs ({ fish: n }), coins, xp }, or null. */
export function fisherOrderAt(key, level) {
    const k = readKey(key);
    if (!k) return null;
    const o = B()[k.type];
    const grow = k.type === 'bring' ? 1 + Math.max(0, level - R().mastery) * B().grow : 1;
    const needs = Object.fromEntries(k.ids.map((id) => [id, Math.max(1, Math.round(o.n[CARDS[id].rarity] * grow))]));
    const sum = (f) => Object.entries(needs).reduce((a, [id, n]) => a + f(CARDS[id]) * n, 0);
    return { key, type: k.type, needs, coins: Math.round((sum((c) => c.price) * o.times) / 5) * 5, xp: Math.round(sum((c) => T.fishing.xp[c.rarity]) * o.xp) };
}
/** An order drawn for a slot, from the save's seed, the day, the slot and how many draws: its key (no fish of `not`, the
 *  board's orders drawn before it, or on a reroll all of them, when there are others to ask for). */
function drawFisherOrder(seed, day, slot, roll, not) {
    const rng = makeRng(hashSeed(seed, 'fisher', day, slot, roll));
    const type = rng.next() * 100 < B().catchPct ? 'catch' : 'bring';
    const asked = new Set(not.flatMap((key) => readKey(key)?.ids || []));
    const ids = [];
    for (const rarities of B()[type].kinds) {
        const pool = riverFish(rarities).filter((id) => !ids.includes(id));
        const fresh = pool.filter((id) => !asked.has(id));
        ids.push(rng.pick(fresh.length ? fresh : pool));
    }
    return `${type}:${ids.join(',')}`;
}
/** The pack an order pays too (or null), drawn the same way. */
function fisherPack(seed, day, slot, roll) {
    const r = makeRng(hashSeed(seed, 'fisher-pack', day, slot, roll)).next() * 100;
    let at = 0;
    for (const [pack, pct] of Object.entries(B().pack)) { at += pct; if (r < at) return pack; }
    return null;
}
/**
 * The day's board as kept in the save: { day, level, keys, rolls, done, taken, got, rerolls }: a new day draws new orders
 * at the fishing level of then (kept for the day: an order does not grow while it waits). `taken`: a catch order taken
 * on; `got`: its fish caught since.
 */
export function fisherBoard(save, day) {
    const b = save.river?.board;
    if (b && b.day === day) return b;
    const keys = [];
    for (let k = 0; k < B().count; k++) keys.push(drawFisherOrder(save.seed, day, k, 0, keys));
    return { day, level: masteryLevel(save.fishing?.xp || 0), keys, rolls: keys.map(() => 0), done: keys.map(() => false), taken: keys.map(() => false), got: keys.map(() => 0), rerolls: 0 };
}
/** The day's orders as shown: [{ slot, key, type, needs, coins, xp, pack, done, taken, got }]. */
export function fisherOrders(save, day) {
    const b = fisherBoard(save, day);
    return b.keys.map((key, slot) => ({ slot, ...fisherOrderAt(key, b.level), pack: fisherPack(save.seed, day, slot, b.rolls[slot]), done: b.done[slot], taken: b.taken[slot], got: b.got[slot] }));
}
/** How many fish a catch order asks for. */
export const catchNeed = (o) => Object.values(o.needs)[0];
/** Whether an order can be given now: a bring order's fish held, a catch order's caught. */
export const fisherReady = (save, o) => !o.done && (o.type === 'catch' ? o.taken && o.got >= catchNeed(o) : Object.entries(o.needs).every(([id, n]) => heldOf(save, id) >= n));
/** What the next reroll costs (the first of a day is free). */
export const fisherRerollCost = (save, day) => (fisherBoard(save, day).rerolls ? B().reroll : 0);
/** A board with one slot drawn again (a new board; the slot's order asks for no fish the board asks for, its own old
 *  order's included: a paid reroll never gives the same order back, as the mine's: js/game/minework.js rerolled). */
export function fisherRerolled(save, day, slot) {
    const b = fisherBoard(save, day);
    const rolls = b.rolls.map((r, k) => (k === slot ? r + 1 : r));
    const keys = b.keys.map((key, k) => (k === slot ? drawFisherOrder(save.seed, day, slot, rolls[slot], b.keys) : key));
    return { ...b, keys, rolls, done: [...b.done], taken: b.taken.map((x, k) => x && k !== slot), got: b.got.map((n, k) => (k === slot ? 0 : n)), rerolls: b.rerolls + 1 };
}
/** A fish caught on a day: counted on that day's catch orders for it that are taken on and not given (up to what they
 *  ask). Whether it counted. */
export function fisherCaught(save, day, id) {
    const b = save.river?.board;
    if (!b || b.day !== day) return false;
    let hit = false;
    const got = b.got.map((g, k) => {
        const o = !b.done[k] && b.taken[k] ? fisherOrderAt(b.keys[k], b.level) : null;
        if (o?.type !== 'catch' || !o.needs[id] || g >= o.needs[id]) return g;
        hit = true;
        return g + 1;
    });
    if (hit) save.river.board = { ...b, got };
    return hit;
}
/** A board kept in a save made whole (null when it is not one: the day's is drawn anew). */
function cleanBoard(b) {
    const n = B().count;
    const list = (a, ok) => Array.isArray(a) && a.length === n && a.every(ok);
    const whole = (x) => Number.isInteger(x) && x >= 0;
    if (!b || typeof b !== 'object' || !/^\d{4}-\d{2}-\d{2}$/.test(b.day) || !Number.isInteger(b.level) || b.level < 1 || !whole(b.rerolls)) return null;
    if (!list(b.keys, (k) => !!readKey(k)) || !list(b.rolls, whole) || !list(b.got, whole)) return null;
    if (!list(b.done, (x) => typeof x === 'boolean') || !list(b.taken, (x) => typeof x === 'boolean')) return null;
    return { day: b.day, level: b.level, keys: [...b.keys], rolls: [...b.rolls], done: [...b.done], taken: [...b.taken], got: [...b.got], rerolls: b.rerolls };
}

// ------------------------------------------------------------------ the beaver dam
/** When the dam may be tapped next. */
export const damNext = (save) => (save.river?.damAt || 0) + R().dam.everyMs;
/** What tap number `no` of the dam gives: a Willow Twig, or a Beaver Tooth one time in `toothIn`. */
export const damFind = (seed, no) => (makeRng(hashSeed(seed, 'dam', no)).next() * R().dam.toothIn < 1 ? 'beaver_tooth' : 'willow_twig');

// ------------------------------------------------------------------ the drying shed
/** Whether a wood dries at the shed yet (the shed upgraded far enough). */
export const shedKnows = (save, wood) => (save.river?.rackUp || 0) >= R().shed.dry[wood].up;
/** The card a recipe of the shed takes (its name, or the `from` it says: a Log has two). */
export const shedFrom = (wood) => R().shed.dry[wood].from || wood;
/** What drying `n` of a wood would take ({ id: n }), and whether there is enough. */
export function shedUse(save, wood, n = 1) {
    const d = R().shed.dry[wood], from = shedFrom(wood);
    const have = heldOf(save, from);
    return { need: d.n * n, have, ok: have >= d.n * n, use: { [from]: d.n * n } };
}
/** How many of a wood can be dried now (0: not known yet, or not enough), up to the most at one go. */
export const shedCan = (save, wood) => (shedKnows(save, wood) ? Math.min(R().shed.most, Math.floor(heldOf(save, shedFrom(wood)) / R().shed.dry[wood].n)) : 0);

// ------------------------------------------------------------------ the campfire
/** Whether a dish is cooked at the campfire yet (the campfire upgraded far enough). */
export const cookKnows = (save, dish) => (save.river?.panUp || 0) >= R().cook[dish].up;
/** The next of a place's upgrades (`list`, `done` of them made): its cards, how many of each are held, what
 *  it would take ({ id: n }), what it opens (`opens`: the recipes with up = done + 1); or null when all are made. */
function upNext(save, list, done, recipes) {
    const want = list[done || 0];
    if (!want) return null;
    const needs = Object.entries(want).map(([id, need]) => ({ id, need, have: heldOf(save, id) }));
    const opens = Object.keys(recipes).filter((id) => recipes[id].up === (done || 0) + 1);
    return { needs, opens, ok: needs.every((n) => n.have >= n.need), use: Object.fromEntries(needs.map((n) => [n.id, n.need])) };
}
/** The campfire's next upgrade (the dishes it opens), or null at the most. */
export const panNext = (save) => upNext(save, R().cookUps, save.river?.panUp, R().cook);
/** The drying shed's next upgrade (the woods it opens), or null at the most. */
export const rackNext = (save) => upNext(save, R().shed.ups, save.river?.rackUp, R().shed.dry);
/**
 * How cooking `n` of a dish stands for a save: what it takes (River fish of a rarity, other cards), how many of each
 * are held, and the cards it would use (the fish held most of first, then each other card).
 */
export function cookState(save, dish, n = 1) {
    const c = R().cook[dish];
    const kinds = Object.keys(save.stacks || {}).filter((id) => CARDS[id]?.kind === 'fish' && CARDS[id].water === 'river' && CARDS[id].rarity === c.fish[0])
        .sort((p, q) => heldOf(save, q) - heldOf(save, p) || (p < q ? -1 : 1));
    const use = {};
    const fishNeed = c.fish[1] * n;
    let left = fishNeed, fishHave = 0;
    for (const id of kinds) {
        fishHave += heldOf(save, id);
        const k = Math.min(left, heldOf(save, id));
        if (k > 0) { use[id] = k; left -= k; }
    }
    const needs = Object.entries(c.needs).map(([id, need]) => ({ id, need: need * n, have: heldOf(save, id) }));
    for (const x of needs) use[x.id] = (use[x.id] || 0) + x.need;
    return { fish: { rarity: c.fish[0], need: fishNeed, have: fishHave }, needs, ok: fishHave >= fishNeed && needs.every((x) => x.have >= x.need), use };
}
/** How many of a dish can be cooked now (0: not known yet, or not enough), up to the most at one go. */
export function cookCan(save, dish) {
    if (!cookKnows(save, dish)) return 0;
    let n = 0;
    while (n < R().cookMost && cookState(save, dish, n + 1).ok) n++;
    return n;
}
