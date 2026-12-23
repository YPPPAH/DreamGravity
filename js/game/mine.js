// The mine under the Mountains: one mine a day, the same for every player, dug through together.
//
// - Its layout comes from the day alone (mineLayout): a grid of cells (js/data/mine.js grid), each 'open' floor,
//   'wall' (the border: never breaks) or a rock with hits to take (T.mining.hp): dirt, stone, hard rock, an ore, or a
//   hidden find (a geode, a fossil, a buried chest, crystals). The start cavern at the bottom is open every day, a few
//   caverns lie hidden in the rock, ore runs in veins, and the rock is harder the further in.
// - The hits are shared (the server keeps them: server/play.js mineHit): a cell gives way when everybody's hits on it
//   reach its hp. A cell can only be hit from the floor beside it that is reached from the way in (reachedFloor).
// - A cell's finds go to whoever broke it and to whoever gave it at least T.mining.share of its hits; each rolls their
//   own (rollFinds), and gets Mining XP for it. Every hit costs a little of the lamp, which fills again by itself.
import { T } from '../data/tuning.js';
import { MINE } from '../data/mine.js';
import { hashSeed, makeRng } from './rng.js';

const M = () => T.mining;
export const [COLS, ROWS, CELL] = MINE.grid;
export const SIZE = COLS * ROWS;

/** Whether a kind of cell is rock that can be dug (not floor, not the border). */
export const isRock = (kind) => Object.prototype.hasOwnProperty.call(M().hp, kind);
/** How many hits a kind of cell takes (Infinity: never gives way; 0: floor). */
export const hpOf = (kind) => (isRock(kind) ? M().hp[kind] : kind === 'wall' ? Infinity : 0);
export const ORE_KINDS = ['coal', 'copper', 'tin', 'iron', 'gold', 'quartz', 'obsidian', 'gem'];
export const FIND_KINDS = ['geode', 'fossil', 'chest', 'crystal'];
export const BASE_KINDS = ['dirt', 'stone', 'hard'];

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
                const v = vnoise(nseed, cx, cy, 4) * 0.75 + vnoise(nseed + 1, cx, cy, 2) * 0.25;
                kinds[i] = d < 0.3 ? (v < 0.62 ? 'dirt' : 'stone')
                    : d < 0.62 ? (v < 0.2 ? 'dirt' : v < 0.8 ? 'stone' : 'hard')
                        : (v < 0.45 ? 'stone' : 'hard');
            }
        }
    }
    const inside = (cx, cy) => cx > 0 && cy > 0 && cx < COLS - 1 && cy < ROWS - 1;
    const rockAt = (i) => BASE_KINDS.includes(kinds[i]);
    const span = ([lo, hi]) => lo + rng.int(hi - lo + 1);

    // caverns hidden in the rock: open floor, perhaps a chest in the middle, crystals on the rim of the deep ones
    const caves = [];
    for (let n = span(M().caverns), tries = 0; caves.length < n && tries < 200; tries++) {
        const cx = 3 + rng.int(COLS - 6), cy = 2 + rng.int(ROWS - 9);
        const d = depthOf(cx, cy);
        if (d < 0.35 || caves.some((c) => Math.hypot(c.cx - cx, c.cy - cy) < 7)) continue;
        caves.push({ cx, cy, rx: 1.4 + rng.next() * 1.4, ry: 1.2 + rng.next() * 1.0, d });
    }
    for (const c of caves) {
        for (let cy = 1; cy < ROWS - 1; cy++) {
            for (let cx = 1; cx < COLS - 1; cx++) {
                if (((cx - c.cx) / c.rx) ** 2 + ((cy - c.cy) / c.ry) ** 2 <= 1) kinds[at(cx, cy)] = 'open';
            }
        }
        if (rng.next() < 0.5) kinds[at(c.cx, c.cy)] = 'chest';
        if (c.d > 0.6 && rng.next() < 0.7) {
            const rim = [];
            for (let cy = 1; cy < ROWS - 1; cy++) {
                for (let cx = 1; cx < COLS - 1; cx++) {
                    const i = at(cx, cy);
                    if (rockAt(i) && Math.hypot(cx - c.cx, cy - c.cy) < c.rx + 2 && sides(i).some((j) => kinds[j] === 'open')) rim.push(i);
                }
            }
            if (rim.length) kinds[rng.pick(rim)] = 'crystal';
        }
    }

    // ore in veins: a short wander through the rock, of an ore that lies at that depth
    const vein = (cx, cy) => {
        const band = M().ores.find((b) => depthOf(cx, cy) < b.to) || M().ores[M().ores.length - 1];
        const names = Object.keys(band.kinds);
        const kind = names[rng.weighted(names.map((k) => band.kinds[k]))];
        let len = 3 + rng.int(5);
        let [x, y] = [cx, cy];
        for (let step = 0; len > 0 && step < 30; step++) {
            const i = at(x, y);
            if (inside(x, y) && rockAt(i)) { kinds[i] = kind; len--; }
            const [dx, dy] = rng.pick([[1, 0], [-1, 0], [0, 1], [0, -1]]);
            if (inside(x + dx, y + dy)) { x += dx; y += dy; }
        }
    };
    vein(SX - 5 + rng.int(3), SY - 3);                          // two near the way in, so the first digs find something
    vein(SX + 3 + rng.int(3), SY - 3);
    for (let n = span(M().veins), k = 0; k < n; k++) vein(1 + rng.int(COLS - 2), 1 + rng.int(ROWS - 3));

    // the hidden finds, alone in the rock
    for (const [kind, n] of Object.entries(M().finds)) {
        for (let k = 0, tries = 0; k < n && tries < 100; tries++) {
            const cx = 1 + rng.int(COLS - 2), cy = 1 + rng.int(ROWS - 3);
            if (depthOf(cx, cy) < 0.25 || !rockAt(at(cx, cy))) continue;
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
// `hits` is a Map of cell -> everybody's hits on it so far (what the server says, mineLook).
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
/** Whether a cell has been seen: reached floor, or beside it (all else is dark). */
export const seenAt = (lay, hits, i, reached = reachedFloor(lay, hits)) => reached.has(i) || round8(i).some((j) => reached.has(j));

// ------------------------------------------------------------------ the player's own: lamp, XP, finds
export const newMining = () => ({ xp: 0, lamp: { n: M().lamp.max, at: 0 }, got: {}, cells: 0, hits: 0, found: {} });

/** The lamp at `now`: { n, at } (at: from when the next one fills; `now` when it is full). */
export function lampNow(m, now) {
    const { max, refillMs } = M().lamp;
    const l = m?.lamp || { n: max, at: 0 };
    if (l.n >= max) return { n: max, at: now };
    const k = Math.floor(Math.max(0, now - l.at) / refillMs);
    const n = Math.min(max, l.n + k);
    return { n, at: n >= max ? now : l.at + k * refillMs };
}
/** When the lamp is full again (now, when it is). */
export function lampFullAt(m, now) {
    const l = lampNow(m, now);
    return l.n >= M().lamp.max ? now : l.at + (M().lamp.max - l.n) * M().lamp.refillMs;
}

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

/** Whether a player who gave `n` of a cell's hits (and broke it, or not) gets its finds. */
export const earns = (kind, n, broke) => broke || n >= Math.ceil(hpOf(kind) * M().share);

/**
 * What one player finds in a cell: { cards: [id], coins, packs: { pack: n } }. Each player rolls their own, by their
 * save's seed, the day and the cell (so the same claim always gives the same).
 */
export function rollFinds(seed, day, cell, kind) {
    const rng = makeRng(hashSeed(seed, 'mine', day, cell));
    const out = { cards: [], coins: 0, packs: {} };
    for (const [id, pct, n] of M().loot[kind] || []) {
        if (rng.next() * 100 >= pct) continue;
        if (id === 'coins') out.coins += n[0] + rng.int(n[1] - n[0] + 1);
        else if (id.startsWith('pack:')) out.packs[id.slice(5)] = (out.packs[id.slice(5)] || 0) + n;
        else for (let k = 0; k < n; k++) out.cards.push(id === 'gem' ? rng.pick(T.forage.gems) : id);
    }
    return out;
}

/** The hits a page sends, cleaned: [[cell, n]] with whole n of 1 to 40, at most 60 of them. */
export function cleanHits(list) {
    if (!Array.isArray(list) || list.length > 60) return null;
    const out = [];
    for (const h of list) {
        if (!Array.isArray(h) || h.length !== 2) return null;
        const [cell, n] = h;
        if (!Number.isInteger(cell) || cell < 0 || cell >= SIZE || !Number.isInteger(n) || n < 1 || n > 40) return null;
        out.push([cell, n]);
    }
    return out;
}

/** A save's mining, made sound (js/game/save.js validate). */
export function cleanMining(m) {
    const o = m && typeof m === 'object' && !Array.isArray(m) ? m : {};
    const whole = (n) => (Number.isInteger(n) && n >= 0 ? n : 0);
    const l = o.lamp && typeof o.lamp === 'object' ? o.lamp : {};
    const got = {};
    for (const [day, cells] of Object.entries(o.got && typeof o.got === 'object' ? o.got : {})) {
        if (/^\d{4}-\d{2}-\d{2}$/.test(day) && Array.isArray(cells)) got[day] = cells.filter((c) => Number.isInteger(c) && c >= 0 && c < SIZE).slice(0, SIZE);
    }
    const found = {};
    for (const [k, n] of Object.entries(o.found && typeof o.found === 'object' ? o.found : {})) if (isRock(k) && whole(n)) found[k] = n;
    return {
        xp: whole(o.xp),
        lamp: { n: Math.min(M().lamp.max, Number.isInteger(l.n) && l.n >= 0 ? l.n : M().lamp.max), at: Number.isFinite(l.at) && l.at >= 0 ? l.at : 0 },
        got, cells: whole(o.cells), hits: whole(o.hits), found,
    };
}
