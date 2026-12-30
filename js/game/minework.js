// What the mined things are for, at the Mountains (numbers: T.mining smelt, kit, orders, scrap*; the moves: js/game/ops.js
// smelt, kitMake, minePut, orderFill, orderReroll, scrapSell; the menus: js/ui/screens/mountains.js):
// - the smelter turns ore, sand and clay (and coal, its fuel) into ingots, glass and bricks;
// - the tool shed makes supplies of them, put down in the day's mine for everybody: a support (hits near it count
//   double), a lantern (lights round it, and shows the rock further off), rails (walk faster) and dynamite (a round
//   blast: the rock in it gives way at once). What is put down is the server's, like the hits (server/play.js mineDig),
//   and goes with the day's mine;
// - the order board asks each player for three loads a day, paying better than the scrap cart;
// - the scrap cart buys any material found or smelted (not the jeweler's), for a quarter of its Market worth.
import { T } from '../data/tuning.js';
import { CARDS } from '../data/cards.js';
import { hashSeed, makeRng } from './rng.js';
import { heldOf, coinsOf } from './cards.js';
import { cellXY, isRock, broken, miningInfo, geoOf, hardAt } from './mine.js';
import { treasurePct } from './event.js';
import { fossilXp } from './minetreasure.js';
import { drillCells, DEEP_ITEMS } from './mineitems.js';
import { drawBonus } from './bonus.js';
import { isOpen } from './player.js';

const M = () => T.mining;

// ------------------------------------------------------------------ the smelter and the tool shed
/** What smelting `n` of a thing takes: { coins: 0, needs }, or null for nothing the smelter makes. */
export function smeltPrice(id, n = 1) {
    const r = Object.hasOwn(M().smelt, id) ? M().smelt[id] : null;
    return r ? { coins: 0, needs: Object.fromEntries(Object.entries(r).map(([k, v]) => [k, v * n])) } : null;
}
/** The supplies the tool shed makes, in its order (`SUPPLIES`), and the deep floors' items after them
 *  (js/game/mineitems.js DEEP_ITEMS): all of them held as counts, save.mining.kit. */
export const SUPPLIES = ['support', 'lantern', 'rail', 'dynamite'];
export const KIT_KINDS = [...SUPPLIES, ...DEEP_ITEMS];
export const KIT_NAMES = { support: 'Support', lantern: 'Lantern', rail: 'Rails', dynamite: 'Dynamite',
    flare: 'Flare', ladder: 'Rope Ladder', drill: 'Drill', tonic: "Miner's Tonic", bell: 'Echo Bell', brew: 'Lucky Brew', warp: 'Warp Stone', charge: 'Blasting Charge' };
/** What making a supply `n` times takes: { coins: 0, needs }, or null for none such. */
export function kitPrice(kind, n = 1) {
    const k = KIT_KINDS.includes(kind) ? M().kit[kind] : null;
    return k ? { coins: 0, needs: Object.fromEntries(Object.entries(k.needs).map(([id, v]) => [id, v * n])) } : null;
}
/** How many times a price of `price(n)` can be paid now, at most `most`. */
export function affordable(save, price, most) {
    const one = price(1);
    if (!one) return 0;
    let n = most;
    for (const [id, v] of Object.entries(one.needs)) n = Math.min(n, Math.floor(heldOf(save, id) / v));
    return Math.max(0, n);
}
/** A save's supplies held: { support: n, ... } (none: 0). */
export const kitOf = (save) => Object.fromEntries(KIT_KINDS.map((k) => [k, save.mining?.kit?.[k] || 0]));

// ------------------------------------------------------------------ things put down in the day's mine
// `things`: a Map of cell -> 'support' | 'lantern' | 'rail' (what the server says, with the hits: mineLook). In the
// database each is one letter.
export const THING_CODE = { support: 's', lantern: 'l', rail: 'r' };
export const CODE_THING = { s: 'support', l: 'lantern', r: 'rail' };
const near = (i, j, r, g) => { const [x, y] = cellXY(i, g), [u, v] = cellXY(j, g); return (x - u) ** 2 + (y - v) ** 2 <= r * r; };
/** How many times a hit on a cell counts: more beside a support. (`g`: the floor's grid, js/game/mine.js geoOf: the
 *  first floor's unless said.) */
export function hitTimes(things, cell, g = geoOf(1)) {
    const k = M().kit.support;
    for (const [j, what] of things || []) if (what === 'support' && near(cell, j, k.r, g)) return k.times;
    return 1;
}
/** Whether a lantern shows the rock at a cell. */
export function litAt(things, cell, g = geoOf(1)) {
    const see = M().kit.lantern.see;
    for (const [j, what] of things || []) if (what === 'lantern' && near(cell, j, see, g)) return true;
    return false;
}
/** Whether a thing can be put down at a cell: floor reached from the way in, not the way out (the first floor's bottom
 *  row, the rope's cell, the shaft down), nothing there yet. */
export const canPut = (lay, hits, things, cell, reached) => Number.isInteger(cell) && reached.has(cell) && cellXY(cell, lay.g)[1] < lay.g.rows - 1
    && cell !== lay.gate && cell !== lay.g.rope && !things.has(cell);
/** How many cells dynamite (or a Blasting Charge: `kind`) reaches, rock or not: the round of its radius. */
export function blastSize(kind = 'dynamite') {
    const r = M().kit[kind].r, f = Math.floor(r);
    let n = 0;
    for (let y = -f; y <= f; y++) for (let x = -f; x <= f; x++) if (x * x + y * y <= r * r) n++;
    return n;
}
/** The hardest rock dynamite (or a Blasting Charge: `kind`) breaks (T.mining.kit[kind].hard); the Drill any. */
export const blastHard = (kind = 'dynamite') => M().kit[kind]?.hard ?? Infinity;
/** Whether rock `cell` is too hard for a blast of `kind` (a stick is not put on it; in a blast it is left as it was). */
export const tooHardFor = (lay, cell, kind = 'dynamite') => hardAt(lay, cell) > blastHard(kind);
/** The cells a stick of dynamite (or a Blasting Charge) on rock `cell` breaks: the rock round it not given way and not
 *  too hard for it (never the border, nor the way down: a ladder, nothing to break). */
export function blastCells(lay, hits, cell, kind = 'dynamite') {
    const r = M().kit[kind].r, most = blastHard(kind);
    const { g } = lay;
    const [x, y] = cellXY(cell, g);
    const out = [];
    for (let dy = -Math.floor(r); dy <= Math.floor(r); dy++) {
        for (let dx = -Math.floor(r); dx <= Math.floor(r); dx++) {
            const nx = x + dx, ny = y + dy;
            if (dx * dx + dy * dy > r * r || nx < 1 || ny < 1 || nx >= g.cols - 1 || ny >= g.rows - 1) continue;
            const i = ny * g.cols + nx;
            if (isRock(lay.kinds[i]) && i !== lay.gate && !broken(lay, hits, i) && hardAt(lay, i) <= most) out.push(i);
        }
    }
    return out;
}
/** The cells an item thrown on rock `cell` breaks (js/game/mineitems.js BLAST_KINDS): dynamite's round, the Blasting
 *  Charge's wider one, the Drill's line the way `dir`. */
export const toolCells = (lay, hits, cell, tool, dir) => (tool === 'drill' ? drillCells(lay, hits, cell, dir) : blastCells(lay, hits, cell, tool));
/** The things of a day as the database keeps them ('cell:s,cell:r') back to a Map; and out again. */
export function readThings(text) {
    const out = new Map();
    for (const part of typeof text === 'string' && text ? text.split(',') : []) {
        const [c, code] = part.split(':');
        const cell = Number(c);
        if (Number.isInteger(cell) && CODE_THING[code]) out.set(cell, CODE_THING[code]);
    }
    return out;
}

// ------------------------------------------------------------------ the order board
const O = () => M().orders;
const worthOf = (id) => (CARDS[id] ? coinsOf({ id, n: 0, q: {}, xp: 0 }) : 0);
/** An order of the board's list at a Mining level: { id, name, needs, coins, xp }. */
export function orderAt(id, level) {
    const o = O().list.find((x) => x.id === id);
    if (!o) return null;
    const needs = Object.fromEntries(Object.entries(o.needs).map(([k, n]) => [k, Math.max(1, Math.round(n * (1 + level * O().grow)))]));
    const worth = Object.entries(needs).reduce((a, [k, n]) => a + worthOf(k) * n, 0);
    return { id, name: o.name, needs, coins: Math.round((worth * O().coinsPct) / 100 / 5) * 5, xp: Math.round((worth * O().xpPct) / 100) };
}
/** The orders a Mining level may be given. */
export const ordersFor = (level) => O().list.filter((o) => o.from <= level).map((o) => o.id);
/** An order drawn for a slot: its id (never one of `not`), from the save's seed, the day, the slot and how many draws. */
function drawOrder(seed, day, slot, roll, level, not) {
    const ids = ordersFor(level).filter((id) => !not.includes(id));
    const pool = ids.length ? ids : ordersFor(level);
    return pool[makeRng(hashSeed(seed, 'order', day, slot, roll)).int(pool.length)];
}
/** The pack an order's gift is when it is a pack: one of T.mining.orders.pack by its weight (from `packFrom` Mining
 *  level; before, the first), drawn the same way. */
function orderPack(seed, day, slot, roll, level) {
    const packs = Object.entries(O().pack);
    if (level < O().packFrom) return packs[0][0];
    let r = makeRng(hashSeed(seed, 'order-pack', day, slot, roll)).next() * packs.reduce((a, [, n]) => a + n, 0);
    for (const [pack, n] of packs) { if (r < n) return pack; r -= n; }
    return packs[0][0];
}
/** What an order pays besides its coins and XP (js/game/bonus.js: some of the next pickaxe's things, ores, a geode,
 *  Stardust or a pack; till 0.48.53 a pack now and then), drawn for its slot and roll: its pack at the board's Mining
 *  level, its ores and geodes at the player level (js/game/bonus.js). Drawn once, with its order, and kept on the board. */
const orderGift = (save, day, slot, roll, level) => drawBonus(save, makeRng(hashSeed(save.seed, 'order-gift', day, slot, roll)), { pack: orderPack(save.seed, day, slot, roll, level) });
/**
 * The day's board as kept in the save: { day, level, ids, rolls, done, rerolls, gifts }. A new day draws new orders at the
 * Mining level of then (kept for the day: an order does not grow while it waits), and each one's gift as the player is
 * then (kept too: what an order shows is what it pays, and a Delivered one shows what it paid; till 0.48.55 the gifts
 * were drawn again from the save each time: bug hunt 6). A board kept before has no `gifts`: they are drawn as shown.
 */
export function boardOf(save, day) {
    const b = save.mining?.orders;
    if (b && b.day === day) return b;
    const level = miningInfo(save.mining?.xp).level;
    const ids = [];
    for (let k = 0; k < O().count; k++) ids.push(drawOrder(save.seed, day, k, 0, level, ids));
    return { day, level, ids, rolls: ids.map(() => 0), done: ids.map(() => false), rerolls: 0, gifts: ids.map((id, k) => orderGift(save, day, k, 0, level)) };
}
/** Keeps the day's board at the day's first move (js/game/ops.js applyOp; `s`: the save as it was before it, as the
 *  player saw the board), once the Mountains are open to them: from then on nothing they do that day changes its orders
 *  or their gifts. A board kept before there were gifts on it gets them as they are shown now. */
export function ordersDay(s, day) {
    if (typeof day !== 'string' || !s.mining || !isOpen(s, 'mountains')) return;
    const b = s.mining.orders;
    if (b?.day === day && b.gifts) return;
    s.mining.orders = b?.day === day ? { ...b, gifts: boardOrders(s, day).map((o) => o.gift) } : boardOf(s, day);
}
/** The day's orders as shown: [{ slot, id, name, needs, coins, xp, gift, done }] (the XP with the Dragon Fossil's more, when it
 *  is held: js/game/minetreasure.js; the coins with the Guild Seal's: js/game/relics.js). */
export function boardOrders(save, day) {
    const b = boardOf(save, day), fossil = treasurePct(save, 'mineXpPct'), seal = treasurePct(save, 'orderPct');
    return b.ids.map((id, slot) => {
        const o = orderAt(id, b.level);
        return { slot, ...o, ...(o ? { xp: fossilXp(o.xp, fossil, save.seed, 'order', day, slot, b.rolls[slot]), coins: sealed(o.coins, seal) } : {}), gift: b.gifts?.[slot] || orderGift(save, day, slot, b.rolls[slot], b.level), done: !!b.done[slot] };
    });
}
/** An order's coins with the Guild Seal's `pct` % more (js/game/relics.js), to 5 coins as the board's are. */
const sealed = (coins, pct) => (pct > 0 ? Math.round((coins * (100 + pct)) / 100 / 5) * 5 : coins);
/** What the next reroll costs (the first of a day is free). */
export const rerollCost = (save, day) => (boardOf(save, day).rerolls ? O().reroll : 0);
/** A board with one slot drawn again (a new board object; the slot's order is never one already on the board), its gift
 *  drawn with it (the others' kept). */
export function rerolled(save, day, slot) {
    const b = boardOf(save, day);
    const rolls = b.rolls.map((r, k) => (k === slot ? r + 1 : r));
    const ids = b.ids.map((id, k) => (k === slot ? drawOrder(save.seed, day, slot, rolls[slot], b.level, b.ids) : id));
    const gifts = b.ids.map((id, k) => (k === slot ? orderGift(save, day, k, rolls[k], b.level) : b.gifts?.[k] || orderGift(save, day, k, b.rolls[k], b.level)));
    return { ...b, ids, rolls, done: [...b.done], rerolls: b.rerolls + 1, gifts };
}

// ------------------------------------------------------------------ the scrap cart
/** What the scrap cart pays for one of a card design (0: it does not take it). It takes materials found or smelted, never
 *  the jeweler's (cut gems and jewellery cost far more coins than a quarter of their Market worth). */
export const scrapPrice = (id) => (CARDS[id]?.kind === 'material' && CARDS[id].source !== 'jeweler' && CARDS[id].rarity !== 'event' && id !== T.upgrade.charm
    ? Math.floor((coinsOf({ id, n: 0, q: {}, xp: 0 }) * M().scrapPct) / 100) : 0);
