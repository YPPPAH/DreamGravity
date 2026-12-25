// The mine under the Mountains: one mine a day, the same for every player, dug through together.
//
// - Its layout comes from the day alone (mineLayout): a grid of cells (js/data/mine.js grid), each 'open' floor,
//   'wall' (the border: never breaks) or a rock with hits to take (T.mining.hp): dirt, stone, hard rock, an ore, or a
//   hidden find (a geode, a fossil, a buried chest, crystals). The start cavern at the bottom is open every day, a few
//   caverns lie hidden in the rock, ore lies in pockets (few near the way in), and the rock is harder the further in.
// - The hits are shared (the server keeps them: server/play.js mineHit): a cell gives way when everybody's hits on it
//   reach its hp. A cell can only be hit from the floor beside it that is reached from the way in (reachedFloor).
// - A cell's finds go to whoever broke it and to whoever gave it at least T.mining.share of its hits; each rolls their
//   own (rollFinds), and gets Mining XP for it. There is no lamp nor energy: dig as long as you like.
// - At night a few plain rocks glow: crystal veins (veinsOf), picked from the day and the night alone. The hit that
//   breaks one at night takes a crystal more (the server says whose hit that was: server/play.js mineDig); by day it is
//   a plain rock. The layout itself is the same by night and by day.
import { T } from '../data/tuning.js';
import { MINE } from '../data/mine.js';
import { hashSeed, makeRng } from './rng.js';
import { nightLife, nightKey } from './night.js';

const M = () => T.mining;
export const [COLS, ROWS, CELL] = MINE.grid;
export const SIZE = COLS * ROWS;

/** Whether a kind of cell is rock that can be dug (not floor, not the border). */
export const isRock = (kind) => Object.prototype.hasOwnProperty.call(M().hp, kind);
/** The rock counts in quarter hits: a swing of the Wooden Pickaxe counts UNIT of them (one hit), a better pickaxe more
 *  (js/game/pickaxes.js: a Copper Pickaxe's 1.25 hits are 5). All whole numbers, the same on the page and the server:
 *  nothing is rounded away, and nobody's dice decide a swing. */
export const UNIT = 4;
/** How much a kind of cell takes, in quarter hits (T.mining.hp x UNIT; Infinity: never gives way; 0: floor). */
export const hpOf = (kind) => (isRock(kind) ? M().hp[kind] * UNIT : kind === 'wall' ? Infinity : 0);
export const ORE_KINDS = ['coal', 'copper', 'tin', 'iron', 'gold', 'quartz', 'obsidian', 'gem'];
export const FIND_KINDS = ['geode', 'fossil', 'chest', 'crystal'];
export const BASE_KINDS = ['dirt', 'stone', 'hard'];
/** Every kind of rock there is, the plain ones first (the Library's and the drop tables' order). */
export const ROCK_KINDS = [...BASE_KINDS, ...ORE_KINDS, ...FIND_KINDS];

const at = (cx, cy) => cy * COLS + cx;
/** A cell's column and row. */
export const cellXY = (i) => [i % COLS, Math.floor(i / COLS)];
/** The cells beside one (up, down, left, right), inside the grid. */
export function sides(i) {
    const [x, y] = cellXY(i);
    const out = [];
    if (x > 0) out.push(i - 1);
    if (x < COLS - 1) out.push(i + 1);
    if (y > 0) out.push(i - COLS);
    if (y < ROWS - 1) out.push(i + COLS);
    return out;
}
/** The eight cells round one. */
export function round8(i) {
    const [x, y] = cellXY(i);
    const out = [];
    for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
            if ((dx || dy) && x + dx >= 0 && y + dy >= 0 && x + dx < COLS && y + dy < ROWS) out.push(at(x + dx, y + dy));
        }
    }
    return out;
}

const [SX, SY, SRX, SRY] = MINE.start;
const inStart = (cx, cy) => ((cx + 0.5 - SX) / SRX) ** 2 + ((cy + 0.5 - SY) / SRY) ** 2 <= 1;
const MAX_D = Math.hypot(Math.max(SX, COLS - SX), SY);
/** How far a cell is from the way in: 0 there, 1 at the far end. */
export const depthOf = (cx, cy) => Math.min(1, Math.hypot(cx + 0.5 - SX, cy + 0.5 - SY) / MAX_D);

/** Smooth value noise over the cells (a value every `size` cells, eased between). */
function vnoise(seed, x, y, size) {
    const v = (i, j) => hashSeed(seed, i, j) / 4294967296;
    const gx = x / size, gy = y / size;
    const i = Math.floor(gx), j = Math.floor(gy);
    let fx = gx - i, fy = gy - j;
    fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
    const top = v(i, j) + (v(i + 1, j) - v(i, j)) * fx;
    const bot = v(i, j + 1) + (v(i + 1, j + 1) - v(i, j + 1)) * fx;
    return top + (bot - top) * fy;
}

/** The mine's walk grid (as every map's, js/ui/path.js): its border and the feet of what stands in it closed (the rock
 * of the day closes more: js/ui/mine.js). */
export function mineWalk(scene) {
    const { cell } = scene;
    const [w, h] = scene.size;
    const rows = [];
    for (let y = 0; y < h / cell; y++) {
        let row = '';
        for (let x = 0; x < w / cell; x++) {
            const px = x * cell + cell / 2, py = y * cell + cell / 2;
            const cx = Math.floor(px / CELL), cy = Math.floor(py / CELL);
            const border = cx === 0 || cx === COLS - 1 || cy === 0 || (cy === ROWS - 1 && !MINE.exit.includes(cx));
            const foot = scene.blocks.some(([x0, y0, x1, y1]) => px >= x0 && px <= x1 + 1 && py >= y0 && py <= y1 + 1);
            row += border || foot ? '0' : '1';
        }
        rows.push(row);
    }
    return rows;
}

const layouts = new Map();
/**
 * The day's mine: { day, kinds } (`kinds[cell]`: 'open', 'wall' or a rock's kind), the same for everyone, worked out
 * from the day ('2026-12-23') alone.
 */
export function mineLayout(day) {
    if (layouts.has(day)) return layouts.get(day);
    const rng = makeRng(hashSeed('mine', day));
    const nseed = hashSeed('mine-rock', day);
    const kinds = new Array(SIZE);
    const border = (cx, cy) => cx === 0 || cx === COLS - 1 || cy === 0 || cy === ROWS - 1;
    for (let cy = 0; cy < ROWS; cy++) {
        for (let cx = 0; cx < COLS; cx++) {
            const i = at(cx, cy);
            if (cy === ROWS - 1 && MINE.exit.includes(cx)) kinds[i] = 'open';
            else if (border(cx, cy)) kinds[i] = 'wall';
            else if (inStart(cx, cy)) kinds[i] = 'open';
            else {
                const d = depthOf(cx, cy);
                const v = vnoise(nseed, cx, cy, 6) * 0.7 + vnoise(nseed + 1, cx, cy, 2.5) * 0.3;
                const band = M().bands.find((x) => d < x.to) || M().bands.at(-1);
                kinds[i] = v < band.dirt ? 'dirt' : v > 1 - band.hard ? 'hard' : 'stone';
            }
        }
    }
    const inside = (cx, cy) => cx > 0 && cy > 0 && cx < COLS - 1 && cy < ROWS - 1;
    const rockAt = (i) => BASE_KINDS.includes(kinds[i]);
    const span = ([lo, hi]) => lo + rng.int(hi - lo + 1);

    // caverns hidden in the rock: open floor, perhaps a chest in the middle, crystals on the rim of the deep ones
    const caves = [];
    for (let n = span(M().caverns), tries = 0; caves.length < n && tries < 500; tries++) {
        const cx = 4 + rng.int(COLS - 8), cy = 3 + rng.int(ROWS - 10);
        const d = depthOf(cx, cy);
        if (d < 0.18 || caves.some((c) => Math.hypot(c.cx - cx, c.cy - cy) < 12)) continue;
        caves.push({ cx, cy, rx: 1.6 + rng.next() * 2.6, ry: 1.3 + rng.next() * 1.8, d });
    }
    for (const c of caves) {
        const near = [];
        for (let cy = Math.max(1, Math.floor(c.cy - c.ry - 2)); cy <= Math.min(ROWS - 2, Math.ceil(c.cy + c.ry + 2)); cy++) {
            for (let cx = Math.max(1, Math.floor(c.cx - c.rx - 2)); cx <= Math.min(COLS - 2, Math.ceil(c.cx + c.rx + 2)); cx++) {
                const wob = vnoise(nseed + 7, cx, cy, 1.5) * 0.5;
                if (((cx - c.cx) / c.rx) ** 2 + ((cy - c.cy) / c.ry) ** 2 <= 0.75 + wob) kinds[at(cx, cy)] = 'open';
                else near.push(at(cx, cy));
            }
        }
        if (rng.next() < 0.45) kinds[at(c.cx, c.cy)] = 'chest';
        if (c.d > 0.55 && rng.next() < 0.7) {
            const rim = near.filter((i) => rockAt(i) && sides(i).some((j) => kinds[j] === 'open'));
            for (let k = 0; k < 1 + rng.int(2) && rim.length; k++) kinds[rim.splice(rng.int(rim.length), 1)[0]] = 'crystal';
        }
    }

    // ore in pockets: a cluster of cells grown from one, of an ore found at that depth; few near the way in
    const P = M().pockets;
    for (let k = 0; k < P.count; k++) {
        const cx = 1 + rng.int(COLS - 2), cy = 1 + rng.int(ROWS - 3);
        const d = depthOf(cx, cy);
        if (d < P.from || rng.next() > P.keep + (1 - P.keep) * d || !rockAt(at(cx, cy))) continue;
        const band = M().ores.find((b) => d < b.to) || M().ores.at(-1);
        const names = Object.keys(band.kinds);
        const kind = names[rng.weighted(names.map((n) => band.kinds[n]))];
        const cells = [at(cx, cy)];
        kinds[cells[0]] = kind;
        for (let size = span(P.size), tries = 0; cells.length < size && tries < 40; tries++) {
            const next = rng.pick(sides(rng.pick(cells)));
            const [nx, ny] = cellXY(next);
            if (inside(nx, ny) && rockAt(next) && depthOf(nx, ny) >= P.from) { kinds[next] = kind; cells.push(next); }
        }
    }

    // the hidden finds, alone in the rock
    for (const [kind, n] of Object.entries(M().finds)) {
        for (let k = 0, tries = 0; k < n && tries < 400; tries++) {
            const cx = 1 + rng.int(COLS - 2), cy = 1 + rng.int(ROWS - 3);
            if (depthOf(cx, cy) < M().findsFrom || !rockAt(at(cx, cy))) continue;
            kinds[at(cx, cy)] = kind;
            k++;
        }
    }
    const out = { day, kinds };
    layouts.set(day, out);
    if (layouts.size > 4) layouts.delete(layouts.keys().next().value);
    return out;
}

// ------------------------------------------------------------------ the shared state of a day's mine
// `hits` is a Map of cell -> everybody's hits on it so far, in quarter hits (UNIT; what the server says, mineLook).
/** Whether a cell has given way. */
export const broken = (lay, hits, i) => isRock(lay.kinds[i]) && (hits.get(i) || 0) >= hpOf(lay.kinds[i]);
/** Whether a cell is floor now: open from the start, or given way. */
export const floorAt = (lay, hits, i) => lay.kinds[i] === 'open' || broken(lay, hits, i);
/**
 * The floor reached from the way in (a Set of cells): the start cavern, what was dug from it, and a cavern once dug
 * into. A cavern nobody has broken into is not in it: it stays dark, and its rim can not be hit from inside it.
 */
export function reachedFloor(lay, hits) {
    const start = (ROWS - 1) * COLS + MINE.exit[0];
    const seen = new Set([start]);
    const todo = [start];
    while (todo.length) {
        for (const j of sides(todo.pop())) if (!seen.has(j) && floorAt(lay, hits, j)) { seen.add(j); todo.push(j); }
    }
    return seen;
}
/** Whether a cell can be hit now: rock not given way, beside reached floor. */
export const canHit = (lay, hits, i, reached = reachedFloor(lay, hits)) => Number.isInteger(i) && i >= 0 && i < SIZE && isRock(lay.kinds[i])
    && !broken(lay, hits, i) && sides(i).some((j) => reached.has(j));
/** Whether a cell has been seen: reached floor, or rock up to SEEN cells from it (all else is dark: ore further off is
 * found by digging towards what shows). */
export const SEEN = 2;
export function seenAt(lay, hits, i, reached = reachedFloor(lay, hits)) {
    if (reached.has(i)) return true;
    const [x, y] = cellXY(i);
    for (let dy = -SEEN; dy <= SEEN; dy++) {
        for (let dx = -SEEN; dx <= SEEN; dx++) {
            const nx = x + dx, ny = y + dy;
            if (nx >= 0 && ny >= 0 && nx < COLS && ny < ROWS && reached.has(at(nx, ny))) return true;
        }
    }
    return false;
}

// ------------------------------------------------------------------ the player's own: XP, finds
// (`at`: when this player's last hits were counted: the server takes no more than a swing's pace since)
// (`kit`: the supplies held, by kind; `orders`: the day's order board (js/game/minework.js boardOf); `filled`: orders
// filled, `scrapped`: coins from the scrap cart, `smelted` and `put`: things made at the smelter, things put down in the mine;
// `veins`: crystal veins broken at night)
// (`pick`: the best pickaxe held, the one used: js/game/pickaxes.js)
export const newMining = () => ({ xp: 0, at: 0, got: {}, cells: 0, hits: 0, found: {}, kit: {}, orders: null, filled: 0, scrapped: 0, smelted: 0, put: 0, veins: 0, pick: 'wooden' });

/** How many hits the server takes from a player at `now`: as many swings as fit since their last, and a few more. */
export function hitsAllowed(m, now) {
    // (not clamped at 0: when the clock is ahead of now, the slack is used up first, not given again each sending)
    const since = now - (m?.at || 0);
    return Math.max(0, Math.min(M().burst, Math.floor(since / M().hitMs) + M().slack));
}
/** The mine's layout, numbered: raised whenever mineLayout or the hp change, so the hits kept for a day under an older
 *  layout (other cells, other hp) are never read with this one. The database keeps a day's hits under mineKey.
 *  (4: the hits counted in quarters, UNIT, for the pickaxes) */
export const MINE_V = 4;
export const mineKey = (day) => `${day}v${MINE_V}`;
/** A database key back to its day, or null when it is another layout's. */
export const dayOfKey = (key) => (typeof key === 'string' && key === mineKey(key.slice(0, 10)) ? key.slice(0, 10) : null);

/** The pace clock after `used` hits: moved on a swing's time for each, from no further back than a full burst (what is
 *  not used in one sending is kept for the next: a sending late or early loses no hits). */
export const atAfter = (m, now, used) => Math.max(m?.at || 0, now - M().burst * M().hitMs) + used * M().hitMs;

/** XP from Mining level L to L + 1. */
export const miningXpFor = (L) => M().xpBase + M().xpStep * (L - 1);
/** Mining from its XP: { level, into, need, max } (need 0 at the top). */
export function miningInfo(xp) {
    let level = 1;
    let left = Math.max(0, Math.floor(xp || 0));
    while (level < M().maxLevel && left >= miningXpFor(level)) { left -= miningXpFor(level); level++; }
    const max = level >= M().maxLevel;
    return { level, into: max ? 0 : left, need: max ? 0 : miningXpFor(level), max };
}

/** Whether a player who gave `n` of a cell's quarter hits (and broke it, or not) gets its finds. */
export const earns = (kind, n, broke) => broke || n >= Math.ceil(hpOf(kind) * M().share);

/**
 * What one player finds in a cell: { cards: [id], coins, packs: { pack: n } }. Each player rolls their own, by their
 * save's seed, the day and the cell (so the same claim always gives the same).
 */
export const rollFinds = (seed, day, cell, kind) => rollLoot(makeRng(hashSeed(seed, 'mine', day, cell)), M().loot[kind]);
/** A list of loot ([id, in how many of a hundred, how many]: T.mining.loot's) rolled: { cards: [id], coins, packs }. */
function rollLoot(rng, list) {
    const out = { cards: [], coins: 0, packs: {} };
    for (const [id, pct, n] of list || []) {
        if (rng.next() * 100 >= pct) continue;
        if (id === 'coins') out.coins += n[0] + rng.int(n[1] - n[0] + 1);
        else if (id.startsWith('pack:')) out.packs[id.slice(5)] = (out.packs[id.slice(5)] || 0) + n;
        else for (let k = 0; k < n; k++) out.cards.push(id === 'gem' ? rng.pick(T.forage.gems) : id);
    }
    return out;
}

// ------------------------------------------------------------------ crystal veins at night
/** The night whose veins glow in the mine at `now` (js/game/night.js nightKey: the day it began on), or null by day
 *  (and when night life is switched off). */
export const veinNight = (now) => (nightLife(now) ? nightKey(now) : null);
const veinSets = new Map();
/**
 * A night's crystal veins in a day's mine (a Set of cells): T.mining.veins.count plain rocks (stone or hard rock, none
 * beside another, none nearer the way in than `from`), the same for everyone, worked out from the day and the night
 * alone (the layout's own rolls are not touched: by day the mine is as it always was). A day's mine has two nights in
 * it (the one that began the evening before, after midnight UTC, and its own evening's): each its own veins.
 */
export function veinsOf(day, night) {
    if (!day || !night) return new Set();
    const key = `${day}/${night}`;
    if (veinSets.has(key)) return veinSets.get(key);
    const V = M().veins;
    const { kinds } = mineLayout(day);
    const rng = makeRng(hashSeed('mine-vein', day, night));
    const out = new Set();
    for (let tries = 0; out.size < V.count && tries < V.count * 60; tries++) {
        const cx = 1 + rng.int(COLS - 2), cy = 1 + rng.int(ROWS - 2);
        const i = at(cx, cy);
        if ((kinds[i] !== 'stone' && kinds[i] !== 'hard') || depthOf(cx, cy) < V.from || out.has(i) || round8(i).some((j) => out.has(j))) continue;
        out.add(i);
    }
    veinSets.set(key, out);
    if (veinSets.size > 8) veinSets.delete(veinSets.keys().next().value);
    return out;
}
/** What the hit that breaks a glowing vein takes besides the rock's finds: { cards: [id], coins, packs } (each player
 *  their own, by their save's seed, the day and the cell, as rollFinds). */
export const rollVein = (seed, day, cell) => rollLoot(makeRng(hashSeed(seed, 'mine-vein', day, cell)), M().veins.loot);

/** The hits a page sends, cleaned: [[cell, n]] with whole n of 1 to `most` (swings: 40), at most 60 of them. (What the
 *  server counted on the rock is in quarter hits: up to a cell's hpOf.) */
export function cleanHits(list, most = 40) {
    if (!Array.isArray(list) || list.length > 60) return null;
    const out = [];
    for (const h of list) {
        if (!Array.isArray(h) || h.length !== 2) return null;
        const [cell, n] = h;
        if (!Number.isInteger(cell) || cell < 0 || cell >= SIZE || !Number.isInteger(n) || n < 1 || n > most) return null;
        out.push([cell, n]);
    }
    return out;
}

/** A save's mining, made sound (js/game/save.js validate). */
export function cleanMining(m) {
    const o = m && typeof m === 'object' && !Array.isArray(m) ? m : {};
    const whole = (n) => (Number.isInteger(n) && n >= 0 ? n : 0);
    const got = {};
    for (const [day, cells] of Object.entries(o.got && typeof o.got === 'object' ? o.got : {})) {
        if (/^\d{4}-\d{2}-\d{2}$/.test(day) && Array.isArray(cells)) got[day] = cells.filter((c) => Number.isInteger(c) && c >= 0 && c < SIZE).slice(0, SIZE);
    }
    const found = {};
    for (const [k, n] of Object.entries(o.found && typeof o.found === 'object' ? o.found : {})) if (isRock(k) && whole(n)) found[k] = n;
    const kit = {};
    for (const k of ['support', 'lantern', 'rail', 'dynamite']) if (whole(o.kit?.[k])) kit[k] = o.kit[k];
    const b = o.orders;
    const list = (x, ok) => Array.isArray(x) && x.length > 0 && x.length <= 6 && x.every(ok);
    const orders = b && typeof b === 'object' && /^\d{4}-\d{2}-\d{2}$/.test(b.day) && Number.isInteger(b.level) && b.level >= 1
        && list(b.ids, (id) => typeof id === 'string' && T.mining.orders.list.some((x) => x.id === id))
        && list(b.rolls, (r) => Number.isInteger(r) && r >= 0) && list(b.done, (d) => typeof d === 'boolean')
        && b.rolls.length === b.ids.length && b.done.length === b.ids.length && whole(b.rerolls) === b.rerolls
        ? { day: b.day, level: b.level, ids: [...b.ids], rolls: [...b.rolls], done: [...b.done], rerolls: b.rerolls } : null;
    return {
        xp: whole(o.xp), at: Number.isFinite(o.at) && o.at >= 0 ? o.at : 0,
        got, cells: whole(o.cells), hits: whole(o.hits), found,
        kit, orders, filled: whole(o.filled), scrapped: whole(o.scrapped), smelted: whole(o.smelted), put: whole(o.put), veins: whole(o.veins),
        pick: typeof o.pick === 'string' && Object.hasOwn(T.pickaxes.tiers, o.pick) ? o.pick : 'wooden',
    };
}
