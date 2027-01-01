// The mine's floors further down (js/game/mine.js, T.mining.floors 3 to 6; their pictures js/data/mine-deep.js): one
// every 10 Mining levels, each a little bigger than the one above and in its own rock, each laid out and dug as the
// second; a way down on every floor but the sixth; the first floor's layout as it was and the second's but for its new
// way down. (The owner, 2026-12-26: "the floors for every 10 levels with their progression maybe a bit bigger than the
// actual ones".)
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { T } from '../js/data/tuning.js';
import { setFeature, setLiveOff } from '../js/data/features.js';
import { MINE } from '../js/data/mine.js';
import { MINE2, MINE3, MINE4, MINE5, MINE6 } from '../js/data/mine-deep.js';
import {
    mineLayout, geoOf, lastFloor, isFloor, floorScene, floorTune, floorMore, hpOf, hpAt, hardOf, xpOf, cellXY, reachedFloor, isRock,
    mineKey, keyOf, wentDown, miningXpFor, miningInfo, mineWalk, HIT_MOST, UNIT, depthOf,
} from '../js/game/mine.js';
import { newSave } from '../js/game/save.js';
import { applyOp } from '../js/game/ops.js';
import { playerXpFor, unlockLevel } from '../js/game/player.js';
import { play } from '../server/play.js';
import { memoryDb } from '../server/memory-db.js';
import { newMining } from '../js/game/mine.js';
import { wayToGate, dug } from './mine-dig.js';

setFeature('mountains', true);
const NOW = Date.UTC(2027, 2, 10, 12);
const DAY = '2027-03-10';
const ctx = (now = NOW) => ({ now, dateKey: new Date(now).toISOString().slice(0, 10) });
const days = (n, from = Date.UTC(2027, 0, 1)) => Array.from({ length: n }, (_, k) => new Date(from + k * 86400e3).toISOString().slice(0, 10));
const xpAt = (L) => Array.from({ length: L - 1 }, (_, k) => miningXpFor(k + 1)).reduce((a, b) => a + b, 0);
const SCENES_BY_FLOOR = { 2: MINE2, 3: MINE3, 4: MINE4, 5: MINE5, 6: MINE6 };
const SIZES = { 3: [150, 146], 4: [160, 156], 5: [170, 166], 6: [180, 176] };
/** A PNG's [width, height], from its header. */
const pngSize = (file) => { const b = readFileSync(new URL(`../${file}`, import.meta.url)); return [b.readUInt32BE(16), b.readUInt32BE(20)]; };

test('six floors, one every 10 Mining levels: the second at 10, then 20, 30, 40 and 50 (the last Mining level)', () => {
    assert.equal(lastFloor(), 6);
    assert.ok(isFloor(6) && !isFloor(7) && !isFloor(0));
    assert.deepEqual([2, 3, 4, 5, 6].map((f) => floorTune(f).level), [10, 20, 30, 40, 50]);
    assert.equal(floorTune(6).level, T.mining.maxLevel, 'the sixth from the last Mining level');
});

test('each floor below its own picture: a little bigger than the one above, the rope in its middle, its own rock', () => {
    assert.deepEqual(MINE2.grid.slice(0, 2), [140, 136], 'the second as it was');
    let area = MINE2.grid[0] * MINE2.grid[1];
    const tops = new Set([MINE.tiles['top-stone'].join(), MINE2.tiles['top-stone'].join()]);
    for (const f of [3, 4, 5, 6]) {
        const S = SCENES_BY_FLOOR[f], g = geoOf(f);
        assert.equal(floorScene(f), S);
        assert.deepEqual(S.grid.slice(0, 2), SIZES[f], `floor ${f}`);
        assert.deepEqual([g.cols, g.rows], SIZES[f]);
        assert.ok(g.cols * g.rows > area, `floor ${f}: bigger than the one above`);
        area = g.cols * g.rows;
        assert.ok(g.size < 65536, 'its cells fit the database (mine_cells.cell < 65536)');
        assert.deepEqual(S.size, [g.cols * g.cell, g.rows * g.cell]);
        assert.ok(S.size.every((px) => px <= 4096), 'its picture no wider or taller than a phone takes');
        assert.equal(S.ground, `ground${f}`);
        assert.deepEqual(pngSize(`assets/mine/ground${f}.png`), S.size, 'its ground picture as big as its room');
        // the rope in the middle of its start cavern, the way up and out to the Mountains
        assert.deepEqual(S.start.slice(0, 2), [g.cols / 2, g.rows / 2]);
        assert.equal(S.places.out.to, 'mountains');
        assert.equal(g.rope, Math.floor(S.start[1]) * g.cols + Math.floor(S.start[0]));
        assert.equal(g.exit.length, 0, 'no way out at the bottom');
        // the first floor's pieces by the same names, its rock its own (the ores and finds as everywhere)
        assert.deepEqual(Object.keys(S.tiles).sort(), Object.keys(MINE2.tiles).sort());
        assert.ok(!tops.has(S.tiles['top-stone'].join()), `floor ${f}: stone of its own`);
        tops.add(S.tiles['top-stone'].join());
        assert.deepEqual(S.tiles['ore-gold-0'], MINE2.tiles['ore-gold-0']);
        assert.deepEqual(Object.keys(S.colours).sort(), ['dirt', 'hard', 'stone', 'wall']);
    }
});

test('laid out as the second: a way down anywhere on each but the sixth (the owner, 2026-12-30), every day somewhere else; the start open', () => {
    const near = [], far = [];
    for (const f of [2, 3, 4, 5]) {
        const g = geoOf(f), seen = new Set();
        assert.ok(floorTune(f).gate.anywhere, `floor ${f}: anywhere`);
        for (const day of days(40)) {
            const lay = mineLayout(day, f);
            assert.equal(lay.kinds.filter((k) => k === 'gate').length, 1, `floor ${f}, ${day}`);
            assert.ok(['dirt', 'stone', 'hard'].includes(lay.gateLook), `floor ${f}: it looks like the rock it took the place of (${lay.gateLook})`);
            const [x, y] = cellXY(lay.gate, g);
            assert.ok(x > 0 && y > 0 && x < g.cols - 1 && y < g.rows - 1, 'never the border');
            (depthOf(x, y, g) < 0.35 ? near : far).push(depthOf(x, y, g));
            seen.add(lay.gate);
        }
        assert.ok(seen.size >= 38, `floor ${f}: ${seen.size} places in 40 days`);
    }
    // near the rope some days, in the far corners others
    assert.ok(near.length >= 5 && Math.max(...far) > 0.85, `${near.length} near the rope, the furthest at ${Math.max(...far).toFixed(2)}`);
    // the first floor's as it was: in its top rows
    const G1 = floorTune(1).gate;
    for (const day of days(12)) { const [x, y] = cellXY(mineLayout(day, 1).gate); assert.ok(y >= G1.rows[0] && y <= G1.rows[1] && x >= G1.side, 'floor 1: the top rows'); }
    for (const day of days(5)) assert.equal(mineLayout(day, 6).gate, null, 'the sixth: the bottom of the mine');
    for (const f of [3, 4, 5, 6]) {
        const lay = mineLayout(DAY, f);
        assert.equal(lay.kinds[lay.g.rope], 'open', 'the rope\'s cell');
        assert.ok(reachedFloor(lay, new Map()).size > 20, 'its start cavern');
        // more hard rock a floor down, and ore of the rarer kinds
        const n = (k) => lay.kinds.filter((x) => x === k).length;
        assert.ok(n('hard') > mineLayout(DAY, f - 1).kinds.filter((x) => x === 'hard').length, `floor ${f}: more hard rock`);
        assert.ok(n('gem') > 0 && n('gold') > 0 && n('obsidian') > 0, `floor ${f}: the rarer ores`);
        assert.ok(n('chest') > 0 && n('geode') > 0 && n('fossil') > 0, `floor ${f}: caves, chests and finds`);
    }
});

test('the owner\'s rule on every floor: twice the hits, one harder, twice the XP a floor down', () => {
    for (const f of [3, 4, 5, 6]) {
        assert.deepEqual(floorMore(f), { hp: 2 ** (f - 1), hard: f - 1, xp: 2 ** (f - 1) });
        for (const k of ['stone', 'hard', 'gold', 'gem']) {
            assert.equal(hpOf(k, f), 2 * hpOf(k, f - 1), `${k}, floor ${f}`);
            assert.equal(hardOf(k, f), hardOf(k, f - 1) + 1);
            assert.equal(xpOf(k, f), 2 * xpOf(k, f - 1));
        }
    }
    // the sixth's stone: 6 hits x 32, in eighths; asked of the database in one call (HIT_MOST is more than any rock takes)
    assert.equal(hpOf('stone', 6), T.mining.hp.stone * UNIT * 32);
    assert.ok(hpOf('gem', 6) <= HIT_MOST && Number.isInteger(hpOf('gem', 6)));
    const lay = mineLayout(DAY, 6), i = lay.kinds.indexOf('hard');
    assert.equal(hpAt(lay, i), hpOf('hard', 6));
});

test('each floor its own shared rock: its key in the database, back again from it', () => {
    for (let f = 1; f <= 6; f++) {
        const k = mineKey(DAY, f);
        assert.match(k, /^[0-9]{4}-[0-9]{2}-[0-9]{2}v[0-9]+$/, 'as the tables take it');
        assert.deepEqual(keyOf(k), { day: DAY, floor: f });
    }
    assert.equal(new Set([1, 2, 3, 4, 5, 6].map((f) => mineKey(DAY, f))).size, 6);
    assert.equal(keyOf(`${DAY}v507`), null);
});

// (the first floor's layout and the second's as they were before the floors further down came, 2026-12-26, and before the
// way down's room, 2026-12-30: worked out from the code of before the room, with the way down counted as the rock it was
// and its new place and room left out. The room moved the way down where a room fits; nothing else changed. The first
// floor's with its ores as "ore" since 2027-01-01, when the owner asked for more copper and tin there and fewer obsidian
// and gems: which ore a pocket holds changed, nothing else (these the same worked out with the ores of before))
const ORE_CELLS = new Set(['coal', 'copper', 'tin', 'iron', 'gold', 'quartz', 'obsidian', 'gem']);
const BEFORE = {
    '1/2026-12-20': '82ceef249fbcd787', '1/2026-12-24': 'ffad9d73434f0ce8', '1/2026-12-26': '078e3a969c86c2d4', '1/2026-12-27': '5f0ce3cf7540c5b2',
    '1/2026-12-31': '5335d7e57456d0da', '1/2027-01-05': '097069c292358a15', '1/2027-02-14': 'e8ed7dda892d5534', '1/2027-06-01': 'b5dd39c456c25176',
    '2/2026-12-20': '60004e86a371184d', '2/2026-12-24': '8d418ce354ca4b0e', '2/2026-12-26': '09a0d6ac94ebea5f', '2/2026-12-27': '245c699c967153ad',
    '2/2026-12-31': 'c9de8e531e70a3a9', '2/2027-01-05': 'f01c40d6d22b07cc', '2/2027-02-14': '47b95294475f08b2', '2/2027-06-01': '845c1fe944084dc8',
};
test('each floor as it was but for its way down: its place, where its room fits, and the room round it', () => {
    for (const [key, want] of Object.entries(BEFORE)) {
        const [f, day] = [Number(key[0]), key.slice(2)];
        const lay = mineLayout(day, f);
        assert.notEqual(lay.gate, null, `${key}: a way down`);
        assert.ok(lay.room.length >= 3 && lay.room.includes(lay.bigChest), `${key}: its room, the boosted chest in it`);
        const kinds = [...lay.kinds];
        kinds[lay.gate] = lay.gateLook;
        for (const i of [...lay.room, lay.gate]) kinds[i] = '-';
        assert.equal(createHash('sha256').update(kinds.map((k) => (f === 1 && ORE_CELLS.has(k) ? 'ore' : k)).join(',')).digest('hex').slice(0, 16), want, key);
    }
});

test('the climb down, floor by floor: from each floor\'s Mining level, from the floor above that day, once its way down is open', () => {
    const s = newSave(3, NOW);
    s.player.xp = playerXpFor(unlockLevel('mountains'));
    const down = (save, floor, extra = {}) => applyOp(save, { type: 'mineDown', floor, day: DAY, open: true, ...extra }, ctx());
    s.mining.xp = xpAt(19);
    let r = down(s, 2);
    assert.throws(() => down(r.save, 3), /Mining level 20/);
    r.save.mining.xp = xpAt(50);
    assert.throws(() => down(r.save, 4), /floor above it first/, 'not past a floor not climbed down to');
    for (const f of [3, 4, 5, 6]) {
        assert.throws(() => down(r.save, f, { open: false }), f === 2 ? /hidden in the top of the mine/ : /hidden somewhere in the rock of the floor above/);
        r = down(r.save, f);
        assert.deepEqual(r.result, { floor: f, day: DAY });
        assert.equal(r.save.mining.down[DAY], f);
        assert.ok(wentDown(r.save.mining, DAY, f) && !wentDown(r.save.mining, '2027-03-11', f));
    }
    assert.throws(() => down(r.save, 7), /no such floor/);
    assert.equal(miningInfo(r.save.mining.xp).level, 50);
});

test('the server: the third floor opens once the second\'s way down is broken into; its rock is its own shared rock', async () => {
    let value = null;
    const store = { get: () => value, set: (v) => { value = structuredClone(v); } };
    const db = memoryDb(store);
    let seeds = 900;
    const send = (user, ops, now = NOW) => play({ user, ops, db, now, seed: () => seeds++ });
    for (const user of ['ana', 'ben']) {
        await send(user, []);
        const v = structuredClone(value);
        v.saves[user].data.player = { xp: playerXpFor(unlockLevel('mountains')) };
        v.saves[user].data.mining = { ...newMining(), xp: xpAt(user === 'ana' ? 25 : 15), pick: 'gold', down: { [DAY]: 2 } };
        store.set(v);
    }
    const res = async (user, op) => (await send(user, [op])).body.results[0];
    const early = await res('ana', { type: 'mineDown', floor: 3, day: DAY });
    assert.match(early.error || '', /hidden somewhere in the rock of the floor above/, 'the second floor\'s way down not broken yet');
    // somebody broke into the second floor's way down today (dug a way to its room)
    const l2 = mineLayout(DAY, 2);
    const v = structuredClone(value);
    const cells = (v.mine[mineKey(DAY, 2)] ||= { cells: {}, by: {} }).cells;
    for (const [i, n] of dug(l2, wayToGate(l2).path)) cells[i] = { hits: n, hp: n };
    store.set(v);
    const ok = await res('ana', { type: 'mineDown', floor: 3, day: DAY });
    assert.ok(!ok.error, ok.error);
    assert.equal(value.saves.ana.data.mining.down[DAY], 3);
    const low = await res('ben', { type: 'mineDown', floor: 3, day: DAY });
    assert.match(low.error || '', /Mining level 20/);
    // a hit on the third floor's rock beside its start: its own key, the floor above untouched
    const l3 = mineLayout(DAY, 3), start = reachedFloor(l3, new Map());
    const cell = [...start].flatMap((i) => [i - 1, i + 1, i - l3.g.cols, i + l3.g.cols]).find((i) => !start.has(i) && l3.kinds[i] === 'stone');
    assert.ok(cell !== undefined);
    const hit = await res('ana', { type: 'mineHit', hits: [[cell, 1]], day: DAY, floor: 3 });
    assert.ok(!hit.error, hit.error);
    assert.ok(value.mine[mineKey(DAY, 3)]?.cells?.[cell]?.hits > 0, 'on the third floor\'s own rock');
    assert.equal(value.mine[mineKey(DAY, 2)].cells[cell], undefined);
});

test('the page\'s scenes: a room for every floor, opened by its Mining level, shut by the lower floors\' switch, up the rope to the Mountains', async () => {
    const { SCENES, sceneOpen, floorOfScene, arrival, INDOORS, FLOORS } = await import('../js/ui/scenes.js');
    const { placeName } = await import('../js/ui/profile.js');
    const s = newSave(3, NOW);
    s.player.xp = playerXpFor(unlockLevel('mountains'));
    s.mining.xp = xpAt(30);
    for (const f of [3, 4, 5, 6]) {
        const id = `mine${f}`;
        assert.equal(FLOORS[id], f);
        assert.equal(floorOfScene(id), f);
        assert.ok(SCENES[id] && INDOORS.includes(id));
        assert.deepEqual(SCENES[id].grid, SCENES_BY_FLOOR[f].grid);
        assert.deepEqual(SCENES[id].walk, mineWalk(SCENES_BY_FLOOR[f]));
        assert.equal(sceneOpen(s, id), f <= 4, `${id} at Mining 30`);
        assert.deepEqual(arrival(SCENES.mountains, id), arrival(SCENES.mountains, 'mine'), 'up the rope: out at the mine\'s door');
        assert.equal(placeName(id), `the mine, floor ${f}`);
    }
    setLiveOff(['minedeep']);
    try { assert.ok(!sceneOpen(s, 'mine3') && !sceneOpen(s, 'mine2') && sceneOpen(s, 'mine')); } finally { setLiveOff([]); }
});

test('the walk grid, made row by row: the same as a square at a time, on every floor', () => {
    const squareAtATime = (scene) => {
        const { cell } = scene;
        const [w, h] = scene.size;
        const [COLS, ROWS, CELL] = scene.grid;
        const exit = scene.exit || [];
        const rows = [];
        for (let y = 0; y < h / cell; y++) {
            let row = '';
            for (let x = 0; x < w / cell; x++) {
                const px = x * cell + cell / 2, py = y * cell + cell / 2;
                const cx = Math.floor(px / CELL), cy = Math.floor(py / CELL);
                const border = cx === 0 || cx === COLS - 1 || cy === 0 || (cy === ROWS - 1 && !exit.includes(cx));
                const foot = scene.blocks.some(([x0, y0, x1, y1]) => px >= x0 && px <= x1 + 1 && py >= y0 && py <= y1 + 1);
                row += border || foot ? '0' : '1';
            }
            rows.push(row);
        }
        return rows;
    };
    for (let f = 1; f <= 6; f++) assert.deepEqual(mineWalk(floorScene(f)), squareAtATime(floorScene(f)), `floor ${f}`);
    assert.ok(isRock('gate'));
});
