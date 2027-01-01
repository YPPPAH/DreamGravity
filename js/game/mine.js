// The mine under the Mountains: one mine a day, the same for every player, dug through together.
//
// - Its layout comes from the day alone (mineLayout): a grid of cells (js/data/mine.js grid), each 'open' floor,
//   'wall' (the border: never breaks) or a rock with hits to take (T.mining.hp): dirt, stone, hard rock, an ore, or a
//   hidden find (a geode, a fossil, a buried chest, crystals). The start cavern at the bottom is open every day, a few
//   caverns lie hidden in the rock, ore lies in pockets (few near the way in), and the rock is harder the further in.
// - The hits are shared (the server keeps them: server/play.js mineHit): a cell gives way when everybody's hits on it
//   reach its hp. A cell can only be hit from the floor beside it that is reached from the way in (reachedFloor).
// - A cell's finds go to the player whose hit broke it (the owner, 2026-12-25: "the last hitter gets the rewards"), its
//   Mining XP too: they roll their own (rollFinds). There is no lamp nor energy: dig as long as you like.
// - At night a few plain rocks glow: crystal veins (veinsOf), picked from the day and the night alone. The hit that
//   breaks one at night takes a crystal more (the server says whose hit that was: server/play.js mineDig); by day it is
//   a plain rock. The layout itself is the same by night and by day.
// - Floors: the first is under the Mountains' door (js/data/mine.js). Each day's floor (all but the deepest) has its way
//   down (gateOf): a ladder in a small room of its own hidden in the rock (in the first floor's top part; anywhere on a
//   floor below), a boosted chest beside it (the owner, 2026-12-30). Once anybody breaks into the room the ladder is
//   there for everybody that day (gateOpen), and a player of the next floor's Mining level (T.mining.floors) climbs down. A floor
//   below (js/data/mine-deep.js: each a bigger room in its own rock, six floors in all) is laid out the same way, from the
//   day and its number, and dug together the same way; the player arrives in a small cavern in its middle, where a rope
//   hangs back up and out of the mine. Its rock
//   takes more hits, is harder and gives more XP (T.mining.deeper), and holds ores of its own. Each floor's cells are
//   numbered on its own grid: a floor's layout carries its grid (`g`: geoOf) and every rule here reads it from there.
// - Hardness (the owner, 2026-12-25): every rock has one (T.mining.hardness, more a floor down), every pickaxe too. A
//   swing on rock one harder than the pickaxe counts half; two or more harder, nothing (hardCut; js/game/pickaxes.js
//   swingHits). The rock's hits never depend on who swings: only what a swing counts does.
import { T } from '../data/tuning.js';
import { MINE } from '../data/mine.js';
import { MINE2, MINE3, MINE4, MINE5, MINE6 } from '../data/mine-deep.js';
import { hashSeed, makeRng } from './rng.js';
import { nightLife, nightKey } from './night.js';
import { isBonus } from './bonus.js';

const M = () => T.mining;
/** The deepest floor there is (each below the first in T.mining.floors, by number). */
export const lastFloor = () => 1 + Object.keys(M().floors || {}).length;
/** Whether `f` is a floor of the mine. */
export const isFloor = (f) => Number.isInteger(f) && f >= 1 && f <= lastFloor();
/** What a floor's rock takes more than the first's, is harder and gives (T.mining.deeper: each floor down from the one
 *  above): { hp: times its hits, hard: more hardness, xp: times its XP }. */
export const floorMore = (f) => ({ hp: M().deeper.hp ** (f - 1), hard: M().deeper.hard * (f - 1), xp: M().deeper.xp ** (f - 1) });
/** A floor's numbers (T.mining.floors; the first floor's are T.mining's own): { level, hp, hard, xp, bands, caverns, ... }. */
export const floorTune = (f) => ({ ...(f > 1 ? M().floors[f] : { level: 1, bands: M().bands, caverns: M().caverns, pockets: M().pockets, finds: M().finds, findsFrom: M().findsFrom, ores: M().ores, gate: M().gate }), ...floorMore(f) });
/** The picture a floor is laid out on: each floor its own (js/data/mine.js, js/data/mine-deep.js; a floor with no
 *  picture of its own, the second's). */
const SCENE_OF = { 1: MINE, 2: MINE2, 3: MINE3, 4: MINE4, 5: MINE5, 6: MINE6 };
export const floorScene = (f) => SCENE_OF[f] || (f > 1 ? MINE2 : MINE);

const geos = new Map();
/**
 * A floor's grid: { floor, cols, rows, cell, size, start (the cell the floor is reached from: the way in at the first
 * floor's bottom, the rope's cell in the middle of one below), exit (the bottom row's open cells), rope, sx, sy, srx, sry
 * (the start cavern's middle and half sizes, in cells), maxD (how far its furthest corner is from there) }.
 */
export function geoOf(floor = 1) {
    if (geos.has(floor)) return geos.get(floor);
    const S = floorScene(floor);
    const [cols, rows, cell] = S.grid;
    const [sx, sy, srx, sry] = S.start;
    const maxD = Math.max(...[[0, 0], [cols, 0], [0, rows], [cols, rows]].map(([x, y]) => Math.hypot(x - sx, y - sy)));
    const exit = S.exit || [];
    const rope = exit.length ? null : Math.floor(sy) * cols + Math.floor(sx);
    const g = { floor, cols, rows, cell, size: cols * rows, start: exit.length ? (rows - 1) * cols + exit[0] : rope, exit, rope, sx, sy, srx, sry, maxD };
    geos.set(floor, g);
    return g;
}
const G1 = geoOf(1);
/** The first floor's grid: [columns, rows, a cell's size in pixels], and its cells. */
export const [COLS, ROWS, CELL] = [G1.cols, G1.rows, G1.cell];
export const SIZE = G1.size;

/** Whether a kind of cell is rock that can be dug (not floor, not the border). */
export const isRock = (kind) => Object.prototype.hasOwnProperty.call(M().hp, kind);
/** The rock counts in eighths of a hit: a swing of the Wooden Pickaxe counts UNIT of them (one hit), a better pickaxe
 *  more (js/game/pickaxes.js: a Copper Pickaxe's 1.25 hits are 10), half of it on rock one harder (a Copper
 *  Pickaxe's: 5). All whole numbers, the same on the page and the server: nothing is rounded away, and nobody's dice
 *  decide a swing. */
export const UNIT = 8;
/** The most the database counts on a cell at one call (tools/supabase/schema.sql mine_hit): more is asked in turns. More
 *  than any rock of any floor takes (the sixth floor's mithril: 4,608), so a blast is one call a rock: it was 200, and a
 *  Blasting Charge on the sixth floor asked some 300 calls (2026-12-26: the database's quota). */
export const HIT_MOST = 10000;
/** How much a kind of cell takes on a floor, in eighths of a hit (T.mining.hp x UNIT, x T.mining.deeper.hp a floor
 *  down; Infinity: never gives way; 0: floor). The same whoever hits it. */
export const hpOf = (kind, floor = 1) => (isRock(kind) ? M().hp[kind] * UNIT * floorMore(floor).hp : kind === 'wall' ? Infinity : 0);
/** How much a cell of a floor's layout takes, in eighths of a hit. */
export const hpAt = (lay, i) => hpOf(lay.kinds[i], lay.floor);
/** The Mining XP for a rock of a kind given way on a floor. */
export const xpOf = (kind, floor = 1) => (M().xp[kind] || 0) * floorMore(floor).xp;
/** How hard a kind of rock is on a floor (T.mining.hardness, + T.mining.deeper.hard a floor down; not rock: Infinity). */
export const hardOf = (kind, floor = 1) => (isRock(kind) ? M().hardness[kind] + floorMore(floor).hard : Infinity);
/** How hard a cell of a floor's layout is. */
export const hardAt = (lay, i) => hardOf(lay.kinds[i], lay.floor);
/** What a swing counting `units` counts on rock of hardness `rock` with a pickaxe of hardness `pick`: all of it on rock
 *  as hard or softer, half on rock one harder (the units are even: UNIT), nothing on rock harder still. */
export const hardCut = (units, pick, rock) => (rock <= pick ? units : rock === pick + 1 ? Math.floor(units / 2) : 0);
export const ORE_KINDS = ['coal', 'copper', 'tin', 'iron', 'gold', 'quartz', 'obsidian', 'gem'];
/** The ores found on the floors below only: the second's, then each further floor's own ore and rare gem (the third's,
 *  the fourth's, the fifth's, the sixth's: T.mining.floors). */
export const DEEP_KINDS = ['anthracite', 'silver', 'fluorite', 'mithril', 'cobalt', 'moonstone', 'platinum', 'adamantite', 'orichalcum', 'sunstone', 'starmetal', 'void'];
export const FIND_KINDS = ['geode', 'fossil', 'chest', 'crystal', 'bigchest'];
export const BASE_KINDS = ['dirt', 'stone', 'hard'];
/** Every kind of rock there is, the plain ones first (the Library's and the drop tables' order); the way down last. */
export const ROCK_KINDS = [...BASE_KINDS, ...ORE_KINDS, ...DEEP_KINDS, ...FIND_KINDS, 'gate'];
/** Ore of any floor, drawn as ore in the rock (js/ui/mine.js). */
export const ALL_ORES = [...ORE_KINDS, ...DEEP_KINDS];

const at = (cx, cy, g = G1) => cy * g.cols + cx;
/** A cell's column and row (on a floor's grid: the first floor's unless said). */
export const cellXY = (i, g = G1) => [i % g.cols, Math.floor(i / g.cols)];
/** The cells beside one (up, down, left, right), inside the grid. */
export function sides(i, g = G1) {
    const [x, y] = cellXY(i, g);
    const out = [];
    if (x > 0) out.push(i - 1);
    if (x < g.cols - 1) out.push(i + 1);
    if (y > 0) out.push(i - g.cols);
    if (y < g.rows - 1) out.push(i + g.cols);
    return out;
}
/** The eight cells round one. */
export function round8(i, g = G1) {
    const [x, y] = cellXY(i, g);
    const out = [];
    for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
            if ((dx || dy) && x + dx >= 0 && y + dy >= 0 && x + dx < g.cols && y + dy < g.rows) out.push(at(x + dx, y + dy, g));
        }
    }
    return out;
}

const inStart = (cx, cy, g) => ((cx + 0.5 - g.sx) / g.srx) ** 2 + ((cy + 0.5 - g.sy) / g.sry) ** 2 <= 1;
/** How far a cell is from where the floor is reached (the way in, the rope): 0 there, 1 at the far end. */
export const depthOf = (cx, cy, g = G1) => Math.min(1, Math.hypot(cx + 0.5 - g.sx, cy + 0.5 - g.sy) / g.maxD);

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

/** A floor's walk grid (as every map's, js/ui/path.js): its border and the feet of what stands in it closed (the rock
 * of the day closes more: js/ui/mine.js). */
export function mineWalk(scene) {
    const { cell } = scene;
    const [w, h] = scene.size;
    const [COLS, ROWS, CELL] = scene.grid;
    const exit = scene.exit || [];
    // (made row by row from three kinds of row, the border's columns closed in each: the top row, the bottom one with
    // the way out open, and every other; then the feet of what stands, on the rows they reach. As a square at a time
    // would make it, only quicker: six floors of thousands of squares are made as the page opens)
    const cols = [];
    for (let x = 0; x < w / cell; x++) cols.push(Math.floor((x * cell + cell / 2) / CELL));
    const side = (cx) => cx === 0 || cx === COLS - 1;
    const kinds = {
        top: cols.map(() => '0').join(''),
        bottom: cols.map((cx) => (side(cx) || !exit.includes(cx) ? '0' : '1')).join(''),
        middle: cols.map((cx) => (side(cx) ? '0' : '1')).join(''),
    };
    const rows = [];
    for (let y = 0; y < h / cell; y++) {
        const py = y * cell + cell / 2, cy = Math.floor(py / CELL);
        const row = cy === 0 ? kinds.top : cy === ROWS - 1 ? kinds.bottom : kinds.middle;
        const feet = scene.blocks.filter(([, y0, , y1]) => py >= y0 && py <= y1 + 1);
        if (!feet.length) { rows.push(row); continue; }
        const out = row.split('');
        for (let x = 0; x < out.length; x++) {
            const px = x * cell + cell / 2;
            if (feet.some(([x0, , x1]) => px >= x0 && px <= x1 + 1)) out[x] = '0';
        }
        rows.push(out.join(''));
    }
    return rows;
}

const layouts = new Map();
/**
 * A day's mine, one floor of it: { day, floor, g, kinds, gate, gateLook, bigChest, room } (`kinds[cell]`: 'open', 'wall' or a rock's kind; `g` the
 * floor's grid; `gate` the cell of the way down to the next floor, or null on the deepest; `room` the open cells round it, `bigChest` the boosted chest), the same for everyone,
 * worked out from the day ('2026-12-23') and the floor alone.
 */
export function mineLayout(day, floor = 1) {
    const key = `${day}/${floor}`;
    if (layouts.has(key)) return layouts.get(key);
    const g = geoOf(floor), F = floorTune(floor);
    const { cols: COLS, rows: ROWS, size: SIZE } = g;
    const seeds = floor > 1 ? [day, floor] : [day];          // (the first floor's as it always was)
    const rng = makeRng(hashSeed('mine', ...seeds));
    const nseed = hashSeed('mine-rock', ...seeds);
    const depth = (cx, cy) => depthOf(cx, cy, g);
    const xy = (i) => cellXY(i, g);
    const side = (i) => sides(i, g);
    const kinds = new Array(SIZE);
    const border = (cx, cy) => cx === 0 || cx === COLS - 1 || cy === 0 || cy === ROWS - 1;
    for (let cy = 0; cy < ROWS; cy++) {
        for (let cx = 0; cx < COLS; cx++) {
            const i = at(cx, cy, g);
            if (cy === ROWS - 1 && g.exit.includes(cx)) kinds[i] = 'open';
            else if (border(cx, cy)) kinds[i] = 'wall';
            else if (inStart(cx, cy, g)) kinds[i] = 'open';
            else {
                const d = depth(cx, cy);
                const v = vnoise(nseed, cx, cy, 6) * 0.7 + vnoise(nseed + 1, cx, cy, 2.5) * 0.3;
                const band = F.bands.find((x) => d < x.to) || F.bands.at(-1);
                kinds[i] = v < band.dirt ? 'dirt' : v > 1 - band.hard ? 'hard' : 'stone';
            }
        }
    }
    const inside = (cx, cy) => cx > 0 && cy > 0 && cx < COLS - 1 && cy < ROWS - 1;
    const rockAt = (i) => BASE_KINDS.includes(kinds[i]);
    const span = ([lo, hi]) => lo + rng.int(hi - lo + 1);

    // caverns hidden in the rock: open floor, perhaps a chest in the middle, crystals on the rim of the deep ones
    const caves = [];
    for (let n = span(F.caverns), tries = 0; caves.length < n && tries < 500; tries++) {
        const cx = 4 + rng.int(COLS - 8), cy = 3 + rng.int(ROWS - 10);
        const d = depth(cx, cy);
        if (d < 0.18 || caves.some((c) => Math.hypot(c.cx - cx, c.cy - cy) < 12)) continue;
        caves.push({ cx, cy, rx: 1.6 + rng.next() * 2.6, ry: 1.3 + rng.next() * 1.8, d });
    }
    for (const c of caves) {
        const near = [];
        for (let cy = Math.max(1, Math.floor(c.cy - c.ry - 2)); cy <= Math.min(ROWS - 2, Math.ceil(c.cy + c.ry + 2)); cy++) {
            for (let cx = Math.max(1, Math.floor(c.cx - c.rx - 2)); cx <= Math.min(COLS - 2, Math.ceil(c.cx + c.rx + 2)); cx++) {
                const wob = vnoise(nseed + 7, cx, cy, 1.5) * 0.5;
                if (((cx - c.cx) / c.rx) ** 2 + ((cy - c.cy) / c.ry) ** 2 <= 0.75 + wob) kinds[at(cx, cy, g)] = 'open';
                else near.push(at(cx, cy, g));
            }
        }
        if (rng.next() < 0.45) kinds[at(c.cx, c.cy, g)] = 'chest';
        if (c.d > 0.55 && rng.next() < 0.7) {
            const rim = near.filter((i) => rockAt(i) && side(i).some((j) => kinds[j] === 'open'));
            for (let k = 0; k < 1 + rng.int(2) && rim.length; k++) kinds[rim.splice(rng.int(rim.length), 1)[0]] = 'crystal';
        }
    }

    // ore in pockets: a cluster of cells grown from one, of an ore found at that depth; few near the way in
    const P = F.pockets;
    for (let k = 0; k < P.count; k++) {
        const cx = 1 + rng.int(COLS - 2), cy = 1 + rng.int(ROWS - 3);
        const d = depth(cx, cy);
        if (d < P.from || rng.next() > P.keep + (1 - P.keep) * d || !rockAt(at(cx, cy, g))) continue;
        const band = F.ores.find((b) => d < b.to) || F.ores.at(-1);
        const names = Object.keys(band.kinds);
        const kind = names[rng.weighted(names.map((n) => band.kinds[n]))];
        const cells = [at(cx, cy, g)];
        kinds[cells[0]] = kind;
        for (let size = span(P.size), tries = 0; cells.length < size && tries < 40; tries++) {
            const next = rng.pick(side(rng.pick(cells)));
            const [nx, ny] = xy(next);
            if (inside(nx, ny) && rockAt(next) && depth(nx, ny) >= P.from) { kinds[next] = kind; cells.push(next); }
        }
    }

    // the hidden finds, alone in the rock
    for (const [kind, n] of Object.entries(F.finds)) {
        for (let k = 0, tries = 0; k < n && tries < 400; tries++) {
            const cx = 1 + rng.int(COLS - 2), cy = 1 + rng.int(ROWS - 3);
            if (depth(cx, cy) < F.findsFrom || !rockAt(at(cx, cy, g))) continue;
            kinds[at(cx, cy, g)] = kind;
            k++;
        }
    }

    // the way down, from its own rolls (the rest of the layout is as it was): on the first floor one hard rock in its top
    // rows; on the floors below (`anywhere`) any rock of the floor, beside the rope or in the furthest corner, each as
    // likely. `gateLook`: the rock it took the place of. Round it a small room of its own (the owner, 2026-12-30: "like the
    // chests, so it gives less chances to miss it"): open floor hidden in the rock as any cavern, a dark hollow once seen,
    // never opening into floor open already (the rock round it stays whole); the ladder is there as soon as the room is
    // broken into, nothing to break (floorAt, canHit, gateOpen). Beside it a boosted chest (`bigchest`, T.mining.loot): its
    // finds go to the hit that breaks it, so to the first player there each day.
    let gate = null, gateLook = null, bigChest = null, room = [];
    if (floor < lastFloor() && F.gate) {
        const grng = makeRng(hashSeed('mine-gate', day, floor));
        const [r0, r1] = F.gate.rows || [0, ROWS], side0 = F.gate.side || 0;
        const fits = (i, ok) => { const [x, y] = xy(i); return (F.gate.anywhere || (y >= r0 && y <= r1 && x >= side0 && x < COLS - side0)) && ok(kinds[i]); };
        // the room's cells round a way down at i (its oval, T.mining.gateRoom), and whether all of it fits in the rock:
        // inside the walls, rock, with rock between it and any floor open already (so that the room is found by digging)
        const { rx, ry } = M().gateRoom;
        const oval = (i) => {
            const [gx, gy] = xy(i), out = [];
            for (let y = gy - Math.ceil(ry); y <= gy + Math.ceil(ry); y++) {
                for (let x = gx - Math.ceil(rx); x <= gx + Math.ceil(rx); x++) if (((x - gx) / rx) ** 2 + ((y - gy) / ry) ** 2 <= 1) out.push([x, y]);
            }
            return out;
        };
        const solid = new Uint8Array(SIZE);                                     // (rock, none of it beside open floor)
        for (let i = 0; i < SIZE; i++) solid[i] = isRock(kinds[i]) && !side(i).some((j) => kinds[j] === 'open') ? 1 : 0;
        const roomFits = (i) => solid[i] === 1 && oval(i).every(([x, y]) => inside(x, y) && solid[at(x, y, g)] === 1);
        // (as likely anywhere its room fits; on a day it fits nowhere, anywhere as before: the room as much of it as fits)
        for (const roomy of [true, false]) {
            for (const ok of F.gate.anywhere ? [(k) => BASE_KINDS.includes(k)] : [(k) => k === 'hard', (k) => BASE_KINDS.includes(k)]) {
                const list = [];
                for (let i = 0; i < SIZE; i++) if (fits(i, ok) && (!roomy || roomFits(i))) list.push(i);
                if (list.length) { gate = list[grng.int(list.length)]; break; }
            }
            if (gate !== null) break;
        }
        if (gate !== null) { gateLook = kinds[gate]; kinds[gate] = 'gate'; }
        if (gate !== null) {
            const gy = xy(gate)[1];
            for (const [x, y] of oval(gate)) {
                const i = at(x, y, g);
                if (!inside(x, y) || i === gate || !isRock(kinds[i])) continue;
                if (side(i).some((j) => kinds[j] === 'open')) continue;                // (floor open already: rock left between)
                room.push(i);
            }
            const was = new Map(room.map((i) => [i, kinds[i]]));
            for (const i of room) kinds[i] = 'open';
            // the room in one piece once its chest stands (round the ladder, not through it): the biggest piece of it kept,
            // any nook cut off rock again as it was; the chest beside the ladder and that piece
            const pieceOf = (without) => {
                let best = [];
                const seen = new Set([without, gate]);
                for (const i0 of room) {
                    if (seen.has(i0)) continue;
                    const piece = [i0];
                    seen.add(i0);
                    for (let k = 0; k < piece.length; k++) for (const j of side(piece[k])) if (!seen.has(j) && was.has(j)) { seen.add(j); piece.push(j); }
                    if (piece.length > best.length) best = piece;
                }
                return best;
            };
            const by = sides(gate, g).filter((i) => was.has(i));
            const flank = by.filter((i) => xy(i)[1] === gy);                        // (beside it on its row, else above or below)
            const order = [...grng.shuffle([...flank]), ...grng.shuffle(by.filter((i) => !flank.includes(i)))];
            let keep = pieceOf(null);
            for (const c of order) {
                const piece = pieceOf(c);
                if (piece.length && side(c).some((j) => piece.includes(j)) && side(gate).some((j) => piece.includes(j))) { bigChest = c; keep = piece; break; }
            }
            for (const i of room) if (i !== bigChest && !keep.includes(i)) kinds[i] = was.get(i);
            room = room.filter((i) => i === bigChest || keep.includes(i));
            if (bigChest !== null) kinds[bigChest] = 'bigchest';
        }
    }
    const out = { day, floor, g, kinds, gate, gateLook, bigChest, room };
    layouts.set(key, out);
    if (layouts.size > 14) layouts.delete(layouts.keys().next().value);       // (six floors of two days, and room: bug hunt 5)
    return out;
}
/** The cell of a day's floor that is the way down to the next, or null (the deepest floor). */
export const gateOf = (day, floor = 1) => mineLayout(day, floor).gate;

// ------------------------------------------------------------------ the shared state of a day's mine
// `hits` is a Map of cell -> everybody's hits on it so far, in eighths of a hit (UNIT; what the server says, mineLook).
/** Whether a cell has given way. */
export const broken = (lay, hits, i) => isRock(lay.kinds[i]) && (hits.get(i) || 0) >= hpAt(lay, i);
/** Whether a cell is floor now: open from the start (the way down too: a ladder in its room), or given way. */
export const floorAt = (lay, hits, i) => lay.kinds[i] === 'open' || i === lay.gate || broken(lay, hits, i);
/**
 * The floor reached from the way in (a Set of cells): the start cavern, what was dug from it, and a cavern once dug
 * into. A cavern nobody has broken into is not in it: it stays dark, and its rim can not be hit from inside it. The
 * way down once broken is reached, but leads nowhere on this floor: it is a shaft, nobody stands in it.
 */
export function reachedFloor(lay, hits) {
    const { g } = lay;
    const seen = new Set([g.start]);
    const todo = [g.start];
    while (todo.length) {
        for (const j of sides(todo.pop(), g)) if (!seen.has(j) && floorAt(lay, hits, j)) { seen.add(j); if (j !== lay.gate) todo.push(j); }
    }
    return seen;
}
/** Whether a cell can be hit now: rock not given way, beside reached floor (not the shaft down: no standing in it, and
 *  nothing to break: it is a ladder). */
export const canHit = (lay, hits, i, reached = reachedFloor(lay, hits)) => Number.isInteger(i) && i >= 0 && i < lay.g.size && isRock(lay.kinds[i])
    && i !== lay.gate && !broken(lay, hits, i) && sides(i, lay.g).some((j) => reached.has(j) && j !== lay.gate);
/** Whether a cell has been seen: reached floor, or rock up to SEEN cells from it (all else is dark: ore further off is
 * found by digging towards what shows). */
export const SEEN = 2;
export function seenAt(lay, hits, i, reached = reachedFloor(lay, hits)) {
    if (reached.has(i)) return true;
    const { g } = lay;
    const [x, y] = cellXY(i, g);
    for (let dy = -SEEN; dy <= SEEN; dy++) {
        for (let dx = -SEEN; dx <= SEEN; dx++) {
            const nx = x + dx, ny = y + dy;
            if (nx >= 0 && ny >= 0 && nx < g.cols && ny < g.rows && reached.has(at(nx, ny, g))) return true;
        }
    }
    return false;
}
/** Whether the way down of a day's floor is open: its room broken into (by anybody: then it is open to everybody). */
export const gateOpen = (lay, hits, reached = reachedFloor(lay, hits)) => lay.gate !== null && reached.has(lay.gate);

// ------------------------------------------------------------------ the player's own: XP, finds
// (`at`: when this player's last hits were counted: the server takes no more than a swing's pace since)
// (`kit`: the supplies held, by kind; `orders`: the day's order board (js/game/minework.js boardOf); `filled`: orders
// filled, `scrapped`: coins from the scrap cart, `smelted` and `put`: things made at the smelter, things put down in the mine;
// `veins`: crystal veins broken at night; `down`: the deepest floor this player climbed down to, by day: { day: floor })
// (`got`: the cells taken, by mine: under each floor's layout key, mineKey: gotKey)
// (`pick`: the best pickaxe held, the one used: js/game/pickaxes.js; `tonic`, `brew`, `bell`: the deep floors' items
// running, once used: js/game/mineitems.js)
// (`log`: the cards found in the mine, how many of each: the Mine log; `today`: { d, cells, xp }, the blocks broken and
// the Mining XP got on the day d, for the leaderboard: js/game/minelog.js)
// (`boardDay`, `won`: the leaderboard's prizes, as the fishing and casino ones: the day they were last looked for, and the
// ones paid, 'day/tab'; since 0.48.56)
// (`stoneAdded`: the cards the Fortune Stone added to the finds, for good, once it added some: js/game/fortune.js)
export const newMining = () => ({ xp: 0, at: 0, got: {}, cells: 0, hits: 0, found: {}, kit: {}, orders: null, filled: 0, scrapped: 0, smelted: 0, put: 0, veins: 0, down: {}, pick: 'wooden', log: {}, today: null, boardDay: '', won: [] });

/** How many hits the server takes from a player at `now`: as many swings as fit since their last, and a few more. */
export function hitsAllowed(m, now) {
    // (not clamped at 0: when the clock is ahead of now, the slack is used up first, not given again each sending)
    const since = now - (m?.at || 0);
    return Math.max(0, Math.min(M().burst, Math.floor(since / M().hitMs) + M().slack));
}
/** The mine's layout, numbered: raised whenever mineLayout or the hp change, so the hits kept for a day under an older
 *  layout (other cells, other hp) are never read with this one. The database keeps a day's hits under mineKey.
 *  (4: the hits counted in quarters, UNIT, for the pickaxes; 5: the way down hidden in the first floor, the floors below,
 *  and the hits counted in eighths for the hardness; 7: the way down in a room of its own, a boosted chest beside it) */
export const MINE_V = 7;
/** The floors below the first: a version of their own (6 since the deeper floors: floor 2 got its way down, anywhere in
 *  the rock; 7 with the first floor's, the way down in its room): so that on the day a layout comes out, the floor dug
 *  that morning under the old one is not read on the new one (a way down in a tunnel dug through, the tunnel beyond cut
 *  off: bug hunt 5). That day's floors start afresh. (6 was never live: 0.48.17 had floor 2 under the first's, v502.) */
export const DEEP_V = 7;
/** The key a day's floor is kept under in the database: '2026-12-25v7' (the first floor), '2026-12-25v702' (floor 2:
 *  digits only, as the tables take; it sorts after its day's first floor, so it is kept as long). */
export const mineKey = (day, floor = 1) => (floor > 1 ? `${day}v${DEEP_V}${String(floor).padStart(2, '0')}` : `${day}v${MINE_V}`);
/** A database key back to its day and floor: { day, floor }, or null when it is another layout's. */
export function keyOf(key) {
    if (typeof key !== 'string') return null;
    const day = key.slice(0, 10);
    for (let f = 1; f <= lastFloor(); f++) if (key === mineKey(day, f)) return { day, floor: f };
    return null;
}
/** Where a save keeps the cells of a day's floor it has taken (`got`): under its layout's key, as the database keeps the
 *  floor ('2026-12-25v7', '2026-12-25v702'). Till bug hunt 7 by the day alone ('2026-12-25', '2026-12-25/2'): on the day a
 *  new layout came out, the cells a player took that morning under the old one gave nothing when broken again in the new
 *  rock (the owner, 2026-12-31: they give once more). A layout's cell is still never given twice. */
export const gotKey = (day, floor = 1) => mineKey(day, floor);
/** A `got` key as kept till bug hunt 7 ('day', 'day/floor') back to its day and floor, or null. */
function dayKeyOf(k) {
    const m = typeof k === 'string' && /^(\d{4}-\d{2}-\d{2})(?:\/(\d{1,2}))?$/.exec(k);
    const floor = m ? (m[2] ? Number(m[2]) : 1) : 0;
    return m && isFloor(floor) && (floor > 1 || !m[2]) ? { day: m[1], floor } : null;
}
/** A save's `got` as kept till bug hunt 7, by the day, put under the keys of the layout it was taken in, `v` (one number
 *  for every floor then: '2026-12-25v5', '2026-12-25v502'), nothing in it lost (js/game/save.js, 24 -> 25: 0.48.17's). */
export function gotOfLayout(got, v) {
    const out = {};
    for (const [k, cells] of Object.entries(got && typeof got === 'object' && !Array.isArray(got) ? got : {})) {
        const m = /^(\d{4}-\d{2}-\d{2})(?:\/(\d{1,2}))?$/.exec(k);
        const key = m ? `${m[1]}v${v}${m[2] ? m[2].padStart(2, '0') : ''}` : k;
        out[key] = Array.isArray(out[key]) && Array.isArray(cells) ? [...new Set([...out[key], ...cells])] : cells;
    }
    return out;
}
/** Whether a player may dig a day's floor: the first, always; one below, once they climbed down to it that day. */
export const wentDown = (m, day, floor) => floor === 1 || (Number.isInteger(m?.down?.[day]) && m.down[day] >= floor);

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
/** What the Mining levels after `from`, up to `to`, give (T.mining.track): [{ level, packs?, cards? }], lowest first. */
export const miningTrackBetween = (from, to) => Object.entries(M().track || {}).map(([lv, r]) => ({ level: Number(lv), ...r })).filter((r) => r.level > from && r.level <= to).sort((a, b) => a.level - b.level);

/**
 * What one player finds in a cell: { cards: [id], coins, packs: { pack: n } }. Each player rolls their own, by their
 * save's seed, the day, the cell and its floor (so the same claim always gives the same). With it, a rock's pack now and
 * then (rockPack), by the player's Mining level `level` as the rock broke.
 */
export function rollFinds(seed, day, cell, kind, floor = 1, level = 1) {
    const r = rollLoot(makeRng(floor > 1 ? hashSeed(seed, 'mine', day, cell, floor) : hashSeed(seed, 'mine', day, cell)), M().loot[kind]);
    const pack = isRock(kind) && kind !== 'gate' ? rockPack(seed, day, cell, floor, level) : null;
    if (pack) r.packs[pack] = (r.packs[pack] || 0) + 1;
    return r;
}
/**
 * The pack a rock broken holds for this save besides its finds (T.mining.rockPack), or null: one rock in `oneIn`, of any
 * kind, on any floor; from Mining level `advancedFrom` on, `advancedPct` of a hundred of them the Advanced one. On dice of
 * its own (the save's seed, the day, the cell and the floor, as the treasures': js/game/minetreasure.js), so the rock's
 * finds roll as they did; the page tells it at the break and the server's move gives the same.
 */
export function rockPack(seed, day, cell, floor = 1, level = 1) {
    const R = M().rockPack;
    if (!R || !(R.oneIn > 0) || !T.packs[R.pack]) return null;
    const rng = makeRng(floor > 1 ? hashSeed(seed, 'mine-pack', day, cell, floor) : hashSeed(seed, 'mine-pack', day, cell));
    if (rng.next() * R.oneIn >= 1) return null;
    return level >= R.advancedFrom && T.packs[R.advanced] && rng.next() * 100 < R.advancedPct ? R.advanced : R.pack;
}
/** A list of loot ([id, in how many of a hundred, how many]: T.mining.loot's) rolled: { cards: [id], coins, packs }. */
/** One of T.mining.soil, by weight (dirt's find: `soil` in a loot list). */
function soilPick(rng) {
    const ids = Object.keys(M().soil);
    return ids[rng.weighted(ids.map((id) => M().soil[id]))];
}
function rollLoot(rng, list) {
    const out = { cards: [], coins: 0, packs: {} };
    for (const [id, pct, n] of list || []) {
        if (rng.next() * 100 >= pct) continue;
        if (id === 'coins') out.coins += n[0] + rng.int(n[1] - n[0] + 1);
        else if (id.startsWith('pack:')) out.packs[id.slice(5)] = (out.packs[id.slice(5)] || 0) + n;
        else for (let k = 0; k < n; k++) out.cards.push(id === 'gem' ? rng.pick(T.forage.gems) : id === 'soil' ? soilPick(rng) : id);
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

/** The swings that wait on each cell ([[cell, swings]]) as one sending's hits, as cleanHits takes them: a cell's swings
 *  past HIT_SWINGS in more of its own (swings piled up while sendings got nowhere, or an answer was slow: the whole move
 *  was refused till then, and the page dropped them), at most HIT_LIST of them; the swings that do not fit wait for the
 *  next sending. */
export const HIT_SWINGS = 40, HIT_LIST = 60;
export function hitsToSend(list) {
    const out = [];
    for (const [cell, n] of list) {
        for (let left = n; left > 0 && out.length < HIT_LIST; left -= HIT_SWINGS) out.push([cell, Math.min(left, HIT_SWINGS)]);
        if (out.length >= HIT_LIST) break;
    }
    return out;
}
/** The hits a page sends, cleaned: [[cell, n]] with whole n of 1 to `most` (swings: 40), at most 60 of them, cells of the
 *  floor's grid. (What the server counted on the rock is in eighths of a hit: up to a cell's hpOf.) */
export function cleanHits(list, most = HIT_SWINGS, floor = 1) {
    if (!Array.isArray(list) || list.length > HIT_LIST || !isFloor(floor)) return null;
    const size = geoOf(floor).size;
    const out = [];
    for (const h of list) {
        if (!Array.isArray(h) || h.length !== 2) return null;
        const [cell, n] = h;
        if (!Number.isInteger(cell) || cell < 0 || cell >= size || !Number.isInteger(n) || n < 1 || n > most) return null;
        out.push([cell, n]);
    }
    return out;
}

/** A save's mining, made sound (js/game/save.js validate). */
export function cleanMining(m) {
    const o = m && typeof m === 'object' && !Array.isArray(m) ? m : {};
    const whole = (n) => (Number.isInteger(n) && n >= 0 ? n : 0);
    // (`got`, under each floor's layout key: one of another layout, a day dug before the one now came out, kept as it is
    // till its day goes (js/game/ops.js mineHit keeps the last keepDays); one kept by the day, as till bug hunt 7, is of
    // the layout now: js/game/save.js puts a save's from before this layout under its own)
    const got = {}, most = Math.max(...Array.from({ length: lastFloor() }, (_, f) => geoOf(f + 1).size));
    for (const [k, cells] of Object.entries(o.got && typeof o.got === 'object' ? o.got : {})) {
        const was = dayKeyOf(k), key = was ? mineKey(was.day, was.floor) : k, at = keyOf(key);
        if (!Array.isArray(cells) || !(at || /^\d{4}-\d{2}-\d{2}v\d{1,4}$/.test(key))) continue;
        const size = at ? geoOf(at.floor).size : most;
        const list = cells.filter((c) => Number.isInteger(c) && c >= 0 && c < size);
        got[key] = (got[key] ? [...new Set([...got[key], ...list])] : list).slice(0, size);
    }
    const down = {};
    for (const [day, f] of Object.entries(o.down && typeof o.down === 'object' && !Array.isArray(o.down) ? o.down : {})) {
        if (/^\d{4}-\d{2}-\d{2}$/.test(day) && isFloor(f) && f > 1) down[day] = f;
    }
    for (const day of Object.keys(down).sort().reverse().slice(M().keepDays)) delete down[day];
    const found = {};
    for (const [k, n] of Object.entries(o.found && typeof o.found === 'object' ? o.found : {})) if (isRock(k) && whole(n)) found[k] = n;
    const kit = {};
    for (const k of Object.keys(M().kit)) if (whole(o.kit?.[k])) kit[k] = o.kit[k];         // (the supplies and the deep floors' items)
    const b = o.orders;
    const list = (x, ok) => Array.isArray(x) && x.length > 0 && x.length <= 6 && x.every(ok);
    const orders = b && typeof b === 'object' && /^\d{4}-\d{2}-\d{2}$/.test(b.day) && Number.isInteger(b.level) && b.level >= 1
        && list(b.ids, (id) => typeof id === 'string' && T.mining.orders.list.some((x) => x.id === id))
        && list(b.rolls, (r) => Number.isInteger(r) && r >= 0) && list(b.done, (d) => typeof d === 'boolean')
        && b.rolls.length === b.ids.length && b.done.length === b.ids.length && whole(b.rerolls) === b.rerolls
        ? { day: b.day, level: b.level, ids: [...b.ids], rolls: [...b.rolls], done: [...b.done], rerolls: b.rerolls,
            // (each order's gift as drawn with it: a broken list is drawn again, as for a board kept before there were any)
            ...(list(b.gifts, isBonus) && b.gifts.length === b.ids.length ? { gifts: structuredClone(b.gifts) } : {}) } : null;
    const log = {};
    for (const [id, n] of Object.entries(o.log && typeof o.log === 'object' && !Array.isArray(o.log) ? o.log : {}).slice(0, 200)) if (/^[a-z][a-z0-9_]{0,40}$/.test(id) && whole(n) > 0) log[id] = n;
    const t = o.today;
    const today = t && typeof t === 'object' && /^\d{4}-\d{2}-\d{2}$/.test(t.d) ? { d: t.d, cells: whole(t.cells), xp: whole(t.xp) } : null;
    // (the Miner's Tonic, the Lucky Brew: until when they run; the Echo Bell: on which floor of which day, until when.
    // Kept only once used: js/game/mineitems.js)
    const until = (n) => (Number.isFinite(n) && n > 0 ? n : 0);
    const rung = o.bell;
    const bell = rung && typeof rung === 'object' && /^\d{4}-\d{2}-\d{2}$/.test(rung.day) && isFloor(rung.floor) && until(rung.until) ? { day: rung.day, floor: rung.floor, until: rung.until } : null;
    return {
        xp: whole(o.xp), at: Number.isFinite(o.at) && o.at >= 0 ? o.at : 0,
        got, cells: whole(o.cells), hits: whole(o.hits), found,
        kit, orders, filled: whole(o.filled), scrapped: whole(o.scrapped), smelted: whole(o.smelted), put: whole(o.put), veins: whole(o.veins), down,
        pick: typeof o.pick === 'string' && Object.hasOwn(T.pickaxes.tiers, o.pick) ? o.pick : 'wooden',
        log, today,
        boardDay: typeof o.boardDay === 'string' ? o.boardDay.slice(0, 10) : '',          // (the day the leaderboard's prizes were last looked for)
        won: (Array.isArray(o.won) ? o.won : []).filter((k) => typeof k === 'string' && k.length <= 24).slice(-200),     // (the prizes paid: 'day/tab')
        ...(until(o.tonic) ? { tonic: o.tonic } : {}), ...(until(o.brew) ? { brew: o.brew } : {}), ...(bell ? { bell } : {}),
        // (the cards the Fortune Stone added to this player's finds, for good: the stats page's. Kept once there are some)
        ...(whole(o.stoneAdded) ? { stoneAdded: o.stoneAdded } : {}),
    };
}
