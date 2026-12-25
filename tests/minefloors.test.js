// The mine's floors (js/game/mine.js, T.mining.floors): the way down hidden in the first floor's top rows, a different
// place each day; the floor below, bigger, its start in the middle by the rope, its rock twice as hard, twice the ore
// (copper and tin too) and ores of its own; the climb down from Mining level 10, once anybody broke the way down; and
// each floor's own shared rock. (The owner, 2026-12-25.)
import test from 'node:test';
import assert from 'node:assert/strict';
import { T } from '../js/data/tuning.js';
import { CARDS } from '../js/data/cards.js';
import { setFeature, setLiveOff, offFor, featureOn } from '../js/data/features.js';
import { MINE } from '../js/data/mine.js';
import { MINE2 } from '../js/data/mine2.js';
import {
    COLS, ROWS, SIZE, UNIT, mineLayout, gateOf, geoOf, lastFloor, isRock, hpOf, hpAt, xpOf, canHit, floorAt, sides, reachedFloor, depthOf, cellXY,
    ORE_KINDS, DEEP_KINDS, ALL_ORES, mineKey, keyOf, gotKey, wentDown, cleanMining, newMining, miningXpFor, miningInfo, MINE_V,
} from '../js/game/mine.js';
import { canPut, hitTimes } from '../js/game/minework.js';
import { newSave } from '../js/game/save.js';
import { applyOp } from '../js/game/ops.js';
import { playerXpFor, unlockLevel } from '../js/game/player.js';
import { play } from '../server/play.js';
import { memoryDb } from '../server/memory-db.js';

setFeature('mountains', true);
const NOW = Date.UTC(2027, 2, 10, 12);
const DAY = '2027-03-10';
const ctx = (now = NOW) => ({ now, dateKey: new Date(now).toISOString().slice(0, 10) });
const days = (n, from = Date.UTC(2027, 0, 1)) => Array.from({ length: n }, (_, k) => new Date(from + k * 86400e3).toISOString().slice(0, 10));
/** Mining XP to be at level L. */
const xpAt = (L) => Array.from({ length: L - 1 }, (_, k) => miningXpFor(k + 1)).reduce((a, b) => a + b, 0);
const G1 = geoOf(1), G2 = geoOf(2);

test('the way down: one hard rock in the first floor\'s top rows, away from the sides, somewhere else each day; none below', () => {
    const G = T.mining.gate;
    const seen = new Set();
    for (const day of days(20)) {
        const lay = mineLayout(day);
        const gate = gateOf(day, 1);
        assert.equal(lay.gate, gate);
        assert.equal(lay.kinds.filter((k) => k === 'gate').length, 1, day);
        assert.equal(lay.kinds[gate], 'gate');
        const [x, y] = cellXY(gate);
        assert.ok(y >= G.rows[0] && y <= G.rows[1], `${day}: row ${y}, the top part`);
        assert.ok(x >= G.side && x < COLS - G.side, `${day}: column ${x}`);
        assert.equal(gateOf(day, 1), mineLayout(day, 1).gate, 'the same for everybody');
        seen.add(gate);
        // the deepest floor has no way further down
        assert.equal(mineLayout(day, lastFloor()).gate, null);
    }
    assert.ok(seen.size >= 18, `${seen.size} places in 20 days`);
    // it looks like the hard rock round it: as hard, its finds the hard rock's
    assert.equal(T.mining.hp.gate, T.mining.hp.hard);
    assert.deepEqual(T.mining.loot.gate, T.mining.loot.hard);
    assert.equal(lastFloor(), 2);
    assert.equal(T.mining.floors[2].level, 10, 'down from Mining level 10 (the owner)');
});

test('the way down once broken: a shaft for everybody, nobody stands in it, nothing is put on it, nothing beyond it is reached through it', () => {
    const lay = mineLayout(DAY);
    const gate = lay.gate;
    // the rock round the gate dug out (all but one side), the gate broken
    const hits = new Map();
    const path = [];
    // a way to it from the way in: straight up the column, then along the row
    const [gx, gy] = cellXY(gate);
    const start = reachedFloor(lay, new Map());
    const startCell = [...start].find((i) => cellXY(i)[1] === ROWS - 2) ?? [...start][0];
    let [x, y] = cellXY(startCell);
    while (y > gy + 1) { y--; path.push(y * COLS + x); }
    while (x !== gx) { x += Math.sign(gx - x); path.push(y * COLS + x); }
    for (const i of path) if (isRock(lay.kinds[i])) hits.set(i, hpAt(lay, i));
    let reached = reachedFloor(lay, hits);
    assert.ok(reached.has(gate + COLS), 'dug to below the gate');
    assert.ok(canHit(lay, hits, gate, reached), 'the gate is hit as any rock beside the floor');
    assert.equal(hpAt(lay, gate), T.mining.hp.gate * UNIT);
    hits.set(gate, hpAt(lay, gate));
    reached = reachedFloor(lay, hits);
    assert.ok(floorAt(lay, hits, gate) && reached.has(gate), 'broken: there for everybody who looks');
    // what is beside the gate only (above it) is not reached through it, nor hit from it
    const above = gate - COLS;
    if (isRock(lay.kinds[above])) {
        assert.ok(!sides(above).some((j) => j !== gate && reached.has(j)) ? !canHit(lay, hits, above, reached) : true, 'not hit from inside the shaft');
        hits.set(above, hpAt(lay, above));
        const r2 = reachedFloor(lay, hits);
        assert.ok(!r2.has(above) || sides(above).some((j) => j !== gate && r2.has(j) && j !== above), 'the floor past the shaft is not reached through it');
    }
    // nothing put on the shaft
    assert.ok(!canPut(lay, hits, new Map(), gate, reached));
});

test('floor 2: twice the first floor\'s room, its start in the middle where the rope hangs, every rock diggable from there', () => {
    assert.deepEqual([G2.cols, G2.rows], [MINE2.grid[0], MINE2.grid[1]]);
    assert.ok(G2.size >= 1.9 * SIZE && G2.size < 65536, `${G2.size} cells (the database keeps a cell under 65536)`);
    assert.deepEqual(MINE2.size, [G2.cols * G2.cell, G2.rows * G2.cell]);
    const mid = Math.floor(G2.rows / 2) * G2.cols + Math.floor(G2.cols / 2);
    assert.ok(Math.abs(G2.rope - mid) <= G2.cols + 1, 'the rope in the middle');
    assert.equal(G2.start, G2.rope);
    assert.ok(MINE2.places.out.to === 'mountains', 'the rope: up and out of the mine');
    const [sx, sy] = MINE2.spawn.map((v) => Math.floor(v / G2.cell));
    for (const day of days(6)) {
        const lay = mineLayout(day, 2);
        assert.equal(lay.floor, 2);
        assert.equal(lay.kinds.length, G2.size);
        assert.equal(lay.kinds[G2.rope], 'open', `${day}: the rope's cell`);
        assert.equal(lay.kinds[sy * G2.cols + sx], 'open', `${day}: where the player arrives`);
        const r = reachedFloor(lay, new Map());
        assert.ok(r.has(G2.rope) && r.has(sy * G2.cols + sx) && r.size >= 30, `${day}: the start cavern (${r.size})`);
        assert.ok(lay.kinds.some((_, i) => canHit(lay, new Map(), i, r)), 'something to hit at once');
        // every rock can be got to by digging from the rope
        const seen = new Set([G2.rope]), todo = [G2.rope];
        while (todo.length) for (const j of sides(todo.pop(), G2)) if (!seen.has(j) && lay.kinds[j] !== 'wall') { seen.add(j); todo.push(j); }
        lay.kinds.forEach((k, i) => { if (k !== 'wall') assert.ok(seen.has(i), `${day}: cell ${i} cut off`); });
        // the border is wall all round (no way out at the bottom: the rope is it)
        for (let cx = 0; cx < G2.cols; cx++) assert.equal(lay.kinds[(G2.rows - 1) * G2.cols + cx], 'wall');
        assert.ok(lay.kinds.every((k) => k === 'open' || k === 'wall' || isRock(k)));
        assert.notDeepEqual(lay.kinds, mineLayout(day, 1).kinds.slice(0, 1));
    }
    assert.notDeepEqual(mineLayout('2027-03-10', 2).kinds, mineLayout('2027-03-11', 2).kinds, 'a new one every day');
});

test('floor 2: its rock takes twice the hits and gives twice the XP; about twice the ore, of every kind, copper and tin too, and ores of its own', () => {
    const F = T.mining.floors[2];
    assert.deepEqual([F.hp, F.xp], [2, 2]);
    for (const k of ['dirt', 'stone', 'hard', ...ORE_KINDS, ...DEEP_KINDS]) {
        assert.equal(hpOf(k, 2), 2 * hpOf(k, 1), k);
        assert.equal(hpOf(k, 1), T.mining.hp[k] * UNIT, k);
        assert.equal(xpOf(k, 2), 2 * T.mining.xp[k], k);
        // (the database takes no more than 200 a hit: a stick of dynamite asks for all a rock still takes at once)
        assert.ok(hpOf(k, 2) <= 200, `${k}: ${hpOf(k, 2)}`);
    }
    const lay = mineLayout(DAY, 2);
    const i = lay.kinds.findIndex((k) => k === 'stone');
    assert.equal(hpAt(lay, i), 2 * hpOf('stone'));
    // ore over many days: ~2x the first floor's, every kind of it, and the new ones below only
    const count = (floor) => {
        const n = {};
        for (const day of days(12)) for (const k of mineLayout(day, floor).kinds) n[k] = (n[k] || 0) + 1;
        return n;
    };
    const a = count(1), b = count(2);
    const sum = (n, kinds) => kinds.reduce((x, k) => x + (n[k] || 0), 0);
    const ratio = sum(b, ALL_ORES) / sum(a, ORE_KINDS);
    assert.ok(ratio >= 1.8 && ratio <= 3.2, `ore x${ratio.toFixed(2)}`);
    for (const k of ORE_KINDS) assert.ok((b[k] || 0) >= 1.4 * a[k], `${k}: ${b[k]} below, ${a[k]} on the first floor`);
    for (const k of ['copper', 'tin']) assert.ok(b[k] >= 1.6 * a[k], `${k}: for the bigger orders (${b[k]} vs ${a[k]})`);
    for (const k of DEEP_KINDS) {
        assert.ok(b[k] > 12 * 20, `${k}: ${b[k]} in 12 days`);
        assert.equal(a[k] || 0, 0, `${k}: below only`);
    }
    // rarer further out: mithril (Epic) only in the outer reaches, the deeper ores more there
    for (const day of days(4)) {
        const l2 = mineLayout(day, 2);
        // (a pocket's kind goes by where it starts: its rocks may spill a little nearer, as on the first floor)
        l2.kinds.forEach((k, j) => { if (k === 'mithril' || k === 'gem') assert.ok(depthOf(...cellXY(j, G2), G2) >= 0.55, `${day}: ${k} far out`); });
        const near = l2.kinds.filter((k, j) => ALL_ORES.includes(k) && depthOf(...cellXY(j, G2), G2) < 0.15).length;
        const far = l2.kinds.filter((k, j) => ALL_ORES.includes(k) && depthOf(...cellXY(j, G2), G2) > 0.6).length;
        assert.ok(near < far / 4, `${day}: ${near} near the rope, ${far} far out`);
    }
    // and what they give: the four new materials, found nowhere else
    for (const [k, id] of [['anthracite', 'anthracite'], ['silver', 'silver_ore'], ['fluorite', 'fluorite'], ['mithril', 'mithril_ore']]) {
        assert.equal(T.mining.loot[k][0][0], id);
        assert.equal(CARDS[id].source, 'mine');
        assert.ok(CARDS[id].made, `${id}: given there only (no pack, merchant or gift)`);
    }
    assert.deepEqual(['anthracite', 'silver_ore', 'fluorite', 'mithril_ore'].map((id) => CARDS[id].rarity), ['uncommon', 'rare', 'rare', 'epic']);
    // and what they make at the smelter, and the top pickaxe
    assert.deepEqual(T.mining.smelt.silver_ingot, { silver_ore: 5, anthracite: 1 });
    assert.deepEqual(T.mining.smelt.mithril_ingot, { mithril_ore: 5, anthracite: 2, fluorite: 1 });
    assert.ok(T.pickaxes.tiers.obsidian.needs.mithril_ore > 0, 'the Obsidian Pickaxe takes the floor\'s rarest ore');
});

test('each floor its own shared rock: its own key in the database, kept as long as its day\'s first floor', () => {
    assert.equal(MINE_V, 5);
    const k1 = mineKey(DAY), k2 = mineKey(DAY, 2);
    assert.equal(k1, `${DAY}v5`);
    assert.equal(k2, `${DAY}v502`);
    for (const k of [k1, k2]) assert.match(k, /^[0-9]{4}-[0-9]{2}-[0-9]{2}v[0-9]+$/, 'as the tables take it');
    // (the database deletes the days before yesterday's first floor's key: a floor below goes with its day)
    assert.ok(k2 > k1 && k2 < mineKey('2027-03-11') && mineKey('2027-03-09', 2) < k1);
    assert.deepEqual(keyOf(k1), { day: DAY, floor: 1 });
    assert.deepEqual(keyOf(k2), { day: DAY, floor: 2 });
    assert.equal(keyOf(`${DAY}v4`), null, 'an older layout\'s');
    assert.equal(keyOf(`${DAY}v503`), null, 'no such floor');
    assert.deepEqual([gotKey(DAY), gotKey(DAY, 2)], [DAY, `${DAY}/2`]);
    // a save's mining: the cells taken of each floor, the floors climbed down to by day; what is not sound dropped
    const m = cleanMining({ ...newMining(), got: { [DAY]: [3, 99999], [`${DAY}/2`]: [5, SIZE + 10, 99999], [`${DAY}/3`]: [1], [`${DAY}/1`]: [2], nonsense: [1] },
        down: { [DAY]: 2, '2027-03-09': 2, '2027-03-08': 2, '2027-03-11': 7, '2027-03-12': 1, x: 2 } });
    assert.deepEqual(m.got, { [DAY]: [3], [`${DAY}/2`]: [5, SIZE + 10] });
    assert.deepEqual(m.down, { [DAY]: 2, '2027-03-09': 2 }, 'kept for the last days only');
    assert.ok(wentDown(m, DAY, 1) && wentDown(m, DAY, 2) && !wentDown(m, '2027-03-11', 2));
});

test('the climb down: from Mining level 10, from the floor above, only once the way down is broken that day', () => {
    let s = newSave(3, NOW);
    s.player.xp = playerXpFor(unlockLevel('mountains'));
    const down = (save, extra = {}) => applyOp(save, { type: 'mineDown', floor: 2, day: DAY, open: true, ...extra }, ctx());
    assert.throws(() => down(s), /Mining level 10/);
    s.mining.xp = xpAt(10);
    assert.equal(miningInfo(s.mining.xp).level, 10);
    assert.throws(() => down(s, { open: false }), /hidden in the top of the mine/, 'its way down not found: the server says');
    assert.throws(() => down(s, { floor: 3 }), /no such floor/);
    assert.throws(() => down(s, { floor: 1 }), /no such floor/);
    assert.throws(() => applyOp(s, { type: 'mineHit', hits: [[5, 1]], floor: 2 }, ctx()), /hidden in the top of the mine/, 'no digging below before');
    const r = down(s);
    assert.deepEqual(r.result, { floor: 2, day: DAY });
    assert.equal(r.save.mining.down[DAY], 2);
    assert.ok(wentDown(r.save.mining, DAY, 2) && !wentDown(r.save.mining, '2027-03-11', 2), 'for the day only');
    // the lower floor's bench switch shuts the climb and the floor's moves, not the first floor's
    setLiveOff(['minedeep']);
    try {
        assert.equal(offFor({ type: 'mineDown', floor: 2 })?.id, 'minedeep');
        assert.equal(offFor({ type: 'mineHit', floor: 2, hits: [] })?.id, 'minedeep');
        assert.equal(offFor({ type: 'mineHit', hits: [] }), null);
        assert.ok(!featureOn('minedeep') && featureOn('mine'));
    } finally { setLiveOff([]); }
});

/** A play server with players at the Mountains' level (`users`: each one's Mining level), and the first floor dug from
 *  its way in to under the gate, the gate itself whole. */
async function world(users) {
    let value = null;
    const store = { get: () => value, set: (v) => { value = structuredClone(v); } };
    const db = memoryDb(store);
    let seeds = 700;
    const send = (user, ops, now = NOW) => play({ user, ops, db, now, seed: () => seeds++ });
    for (const [user, level] of Object.entries(users)) {
        await send(user, []);
        const v = structuredClone(value);
        v.saves[user].data.player = { xp: playerXpFor(unlockLevel('mountains')) };
        v.saves[user].data.mining = { ...newMining(), xp: xpAt(level) };
        store.set(v);
    }
    const lay = mineLayout(DAY);
    const [gx, gy] = cellXY(lay.gate);
    const v = structuredClone(value);
    const m = v.mine[mineKey(DAY)] ||= { cells: {}, by: {} };
    const start = reachedFloor(lay, new Map());
    let [x, y] = cellXY([...start].find((i) => cellXY(i)[1] === ROWS - 2) ?? [...start][0]);
    const dig = (i) => { if (isRock(lay.kinds[i])) m.cells[i] = { hits: hpAt(lay, i), hp: hpAt(lay, i) }; };
    while (y > gy + 1) { y--; dig(y * COLS + x); }
    while (x !== gx) { x += Math.sign(gx - x); dig(y * COLS + x); }
    store.set(v);
    return { send, get: () => value, db, lay };
}

test('the server: the climb down is refused till somebody breaks the way down, then open to everybody of Mining 10 that day', async () => {
    const w = await world({ ana: 10, ben: 10, cat: 9 });
    const lay = w.lay;
    const res = async (user, op, now = NOW) => (await w.send(user, [op], now)).body.results[0];
    // not found yet: refused, and nothing in the save
    const early = await res('ben', { type: 'mineDown', floor: 2, day: DAY });
    assert.match(early.error || '', /hidden in the top of the mine/);
    assert.equal(w.get().saves.ben.data.mining.down?.[DAY], undefined);
    // a page can not say it is open
    const lie = await res('ben', { type: 'mineDown', floor: 2, day: DAY, open: true });
    assert.match(lie.error || '', /hidden/);
    // ana breaks the gate (as any hard rock: its hits, a Wooden Pickaxe's)
    const swings = hpAt(lay, lay.gate) / UNIT;
    const hit = await res('ana', { type: 'mineHit', hits: [[lay.gate, swings]], day: DAY });
    assert.ok(!hit.error, hit.error);
    assert.equal(hit.result.finds.length, 1, 'its finds: the hard rock\'s, to her');
    assert.equal(hit.result.finds[0].kind, 'gate');
    assert.equal(hit.result.xp, T.mining.xp.gate);
    // now ben goes down too (he did not find it): the way is open for everybody that day
    const b = await res('ben', { type: 'mineDown', floor: 2, day: DAY }, NOW + 1000);
    assert.ok(!b.error, b.error);
    assert.equal(w.get().saves.ben.data.mining.down[DAY], 2);
    // below Mining 10: refused, with the level
    const c = await res('cat', { type: 'mineDown', floor: 2, day: DAY }, NOW + 2000);
    assert.match(c.error || '', /Mining level 10/);
    // the next day: another mine, its way down hidden again
    const next = NOW + 24 * 3600e3;
    const d = await res('ben', { type: 'mineDown', floor: 2, day: new Date(next).toISOString().slice(0, 10) }, next);
    assert.match(d.error || '', /hidden/);
});

test('the server: floor 2 is its own shared rock, twice as hard; its finds and XP (x2) to the one whose hit breaks a rock', async () => {
    const w = await world({ ana: 10, ben: 10 });
    const lay = w.lay;
    const res = async (user, op, now = NOW) => (await w.send(user, [op], now)).body.results[0];
    // before the climb down: floor 2's rock is not hit
    const l2 = mineLayout(DAY, 2);
    const reach2 = reachedFloor(l2, new Map());
    const cell = l2.kinds.findIndex((k, i) => canHit(l2, new Map(), i, reach2) && k === 'stone');
    assert.ok(cell >= 0);
    const no = await res('ana', { type: 'mineHit', hits: [[cell, 3]], day: DAY, floor: 2 });
    assert.match(no.error || '', /hidden/);
    // the gate broken (by ana), both climb down
    await res('ana', { type: 'mineHit', hits: [[lay.gate, hpAt(lay, lay.gate) / UNIT]], day: DAY });
    for (const u of ['ana', 'ben']) assert.ok(!(await res(u, { type: 'mineDown', floor: 2, day: DAY }, NOW + 500)).error);
    // a stone below takes twice a stone's hits: ben gives all but one swing, ana breaks it
    const swings = hpAt(l2, cell) / UNIT;
    assert.equal(swings, 2 * T.mining.hp.stone);
    const b = await res('ben', { type: 'mineHit', hits: [[cell, swings - 1]], day: DAY, floor: 2 }, NOW + 60e3);
    assert.ok(!b.error, b.error);
    assert.equal(b.result.used, swings - 1);
    assert.deepEqual(b.result.finds, []);
    // floor 1 does not see floor 2's hits; floor 2's look does
    const look1 = (await res('ben', { type: 'mineLook' }, NOW + 61e3)).result;
    assert.ok(!look1.cells.some(([i, n]) => i === cell && n === (swings - 1) * UNIT) || lay.kinds[cell] === 'open');
    const look2 = (await res('ben', { type: 'mineLook', floor: 2 }, NOW + 61e3)).result;
    assert.deepEqual(look2, { day: DAY, floor: 2, cells: [[cell, (swings - 1) * UNIT]], things: [] });
    const a = await res('ana', { type: 'mineHit', hits: [[cell, 5]], day: DAY, floor: 2 }, NOW + 62e3);
    assert.equal(a.result.used, 1);
    assert.equal(a.result.finds.length, 1);
    assert.deepEqual([a.result.finds[0].floor, a.result.finds[0].cell], [2, cell]);
    assert.equal(a.result.xp, 2 * T.mining.xp.stone, 'twice a stone\'s XP');
    assert.ok(w.get().saves.ana.data.mining.got[`${DAY}/2`].includes(cell));
    // ben, who gave all but one of its hits: nothing (the last hitter gets the rewards)
    const xpBen = w.get().saves.ben.data.mining.xp;
    const b2 = await res('ben', { type: 'mineHit', hits: [], day: DAY, floor: 2 }, NOW + 63e3);
    assert.deepEqual(b2.result.finds, []);
    assert.equal(w.get().saves.ben.data.mining.xp, xpBen);
    // the same cell number on floor 1 is another rock: untouched
    const one = (await res('ana', { type: 'mineLook' }, NOW + 64e3)).result.cells;
    assert.ok(!one.some(([i]) => i === cell));
    // a support below counts every swing twice over there too (its grid's own cells)
    assert.equal(hitTimes(new Map([[cell + 1, 'support']]), cell, G2), T.mining.kit.support.times);
    assert.equal(hitTimes(new Map([[cell + G2.cols, 'support']]), cell, G2), T.mining.kit.support.times);
    // the rope's cell takes nothing put down
    assert.ok(!canPut(l2, new Map(), new Map(), G2.rope, reachedFloor(l2, new Map())));
});

test('the scenes: floor 2 is a room of its own, opened by the Mining level, the rope back up and out at the mine\'s door', async () => {
    const { SCENES, sceneOpen, floorOfScene, arrival, INDOORS, FLOORS } = await import('../js/ui/scenes.js');
    const { placeName } = await import('../js/ui/profile.js');
    assert.ok(SCENES.mine2 && INDOORS.includes('mine2'));
    assert.deepEqual(FLOORS, { mine2: 2 });
    assert.deepEqual(['mine', 'mine2', 'mountains', 'outpost'].map(floorOfScene), [1, 2, 0, 0]);
    const s = newSave(3, NOW);
    s.player.xp = playerXpFor(unlockLevel('mountains'));
    assert.ok(sceneOpen(s, 'mine') && !sceneOpen(s, 'mine2'), 'below Mining 10: not open');
    s.mining.xp = xpAt(10);
    assert.ok(sceneOpen(s, 'mine2'));
    setLiveOff(['minedeep']);
    try { assert.ok(!sceneOpen(s, 'mine2') && sceneOpen(s, 'mine'), 'its switch shuts it alone'); } finally { setLiveOff([]); }
    setLiveOff(['mine']);
    try { assert.ok(!sceneOpen(s, 'mine2'), 'the mine\'s switch shuts it too'); } finally { setLiveOff([]); }
    // up the rope: out at the mine's door in the Mountains, as out of the mine
    assert.deepEqual(arrival(SCENES.mountains, 'mine2'), arrival(SCENES.mountains, 'mine'));
    assert.equal(SCENES.mine2.places.out.to, 'mountains');
    assert.deepEqual(SCENES.mine2.spawn, MINE2.spawn);
    assert.equal(placeName('mine2'), 'the mine, floor 2');
    // the first floor's scene is as it was: its way out at the bottom
    assert.deepEqual(MINE.exit, G1.exit);
});
