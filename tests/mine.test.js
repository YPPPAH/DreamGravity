// The mine under the Mountains (js/game/mine.js): the day's layout, the shared rock, the lamp and the finds.
import test from 'node:test';
import assert from 'node:assert/strict';
import { T } from '../js/data/tuning.js';
import { MINE } from '../js/data/mine.js';
import { setFeature } from '../js/data/features.js';
import { COLS, ROWS, SIZE, UNIT, mineLayout, isRock, hpOf, canHit, floorAt, seenAt, sides, miningInfo, rollFinds, cleanHits, cleanMining, newMining, gotKey, hitsAllowed, atAfter, depthOf, cellXY, ORE_KINDS } from '../js/game/mine.js';
import { newSave } from '../js/game/save.js';
import { applyOp } from '../js/game/ops.js';
import { playerXpFor, unlockLevel } from '../js/game/player.js';
import { play } from '../server/play.js';
import { memoryDb } from '../server/memory-db.js';

setFeature('mountains', true);
const NOW = Date.UTC(2027, 2, 10, 12);
const DAY = new Date(NOW).toISOString().slice(0, 10);
const ctx = (now = NOW) => ({ now, dateKey: new Date(now).toISOString().slice(0, 10) });

/** The cells reachable from the way in over floor and rock (rock can be dug): every cell but the border. */
function reach(lay) {
    const start = (ROWS - 1) * COLS + MINE.exit[0];
    const seen = new Set([start]);
    const todo = [start];
    while (todo.length) for (const j of sides(todo.pop())) if (!seen.has(j) && lay.kinds[j] !== 'wall') { seen.add(j); todo.push(j); }
    return seen;
}

test('a mine a day: the same for everybody, another the next day; floor, ore, finds, all of it diggable from the way in', () => {
    const a = mineLayout('2027-03-10'), b = mineLayout('2027-03-11');
    assert.deepEqual(a.kinds, mineLayout('2027-03-10').kinds);
    assert.notDeepEqual(a.kinds, b.kinds);
    for (const day of ['2027-03-10', '2027-03-11', '2027-03-12', '2027-07-01']) {
        const lay = mineLayout(day);
        assert.equal(lay.kinds.length, SIZE);
        const count = (k) => lay.kinds.filter((x) => x === k).length;
        assert.ok(lay.kinds.every((k) => k === 'open' || k === 'wall' || isRock(k)), day);
        assert.ok(count('open') > 30, `${day}: the start cavern and caverns (${count('open')})`);
        const ores = lay.kinds.filter((k) => ['coal', 'copper', 'tin', 'iron', 'gold', 'quartz', 'obsidian', 'gem'].includes(k)).length;
        assert.ok(ores >= 40, `${day}: ore in veins (${ores})`);
        assert.ok(count('geode') + count('fossil') >= 4, day);
        // the way in is open, the border is wall, and every rock can be got to by digging
        for (const x of MINE.exit) assert.equal(lay.kinds[(ROWS - 1) * COLS + x], 'open');
        const r = reach(lay);
        lay.kinds.forEach((k, i) => { if (k !== 'wall') assert.ok(r.has(i), `${day}: cell ${i} cut off`); });
        // something to hit right away
        const hits = new Map();
        assert.ok(lay.kinds.some((_, i) => canHit(lay, hits, i)));
    }
});

test('the shared rock: hit from the floor beside it only; it gives way at its hp; what is beside it is seen', () => {
    const lay = mineLayout(DAY);
    const hits = new Map();
    const i = lay.kinds.findIndex((_, j) => canHit(lay, hits, j));
    const far = lay.kinds.findIndex((k, j) => isRock(k) && !seenAt(lay, hits, j));
    assert.ok(far >= 0 && !canHit(lay, hits, far), 'rock deep in can not be hit, nor seen');
    hits.set(i, hpOf(lay.kinds[i]) - 1);
    assert.ok(!floorAt(lay, hits, i));
    hits.set(i, hpOf(lay.kinds[i]));
    assert.ok(floorAt(lay, hits, i) && !canHit(lay, hits, i));
    for (const j of sides(i)) if (isRock(lay.kinds[j])) assert.ok(seenAt(lay, hits, j) && canHit(lay, hits, j));
});

test('no lamp: the server takes hits at a swing\'s pace since the last, a few more, and no more than a burst', () => {
    const m = { ...newMining(), at: NOW };
    assert.equal(hitsAllowed(m, NOW), T.mining.slack);
    assert.equal(hitsAllowed(m, NOW + 10 * T.mining.hitMs), 10 + T.mining.slack);
    // (a clock ahead of now, after a burst: no slack given again for each sending at that moment)
    assert.equal(hitsAllowed({ at: NOW + 10 * T.mining.hitMs }, NOW), 0);
    let fast = { at: 0 }, took = 0;
    for (let k = 0; k < 100; k++) { const n = hitsAllowed(fast, NOW); took += n; fast = { at: atAfter(fast, NOW, n) }; }
    assert.ok(took <= T.mining.burst + T.mining.slack, `${took} hits at one moment`);
    assert.equal(hitsAllowed(m, NOW + 3600e3), T.mining.burst);
    assert.equal(hitsAllowed(newMining(), NOW), T.mining.burst);
    // (what one sending leaves is kept: 30 s of swings sent as 20 now and the rest 10 s later are all taken)
    const k = { at: NOW - 30e3 };
    const first = Math.min(20, hitsAllowed(k, NOW));
    k.at = atAfter(k, NOW, first);
    assert.ok(hitsAllowed(k, NOW + 10e3) >= Math.floor(40e3 / T.mining.hitMs) - first, `${hitsAllowed(k, NOW + 10e3)}`);
});

test('ore lies in pockets, few by the way in, more and richer further in', () => {
    for (const day of ['2027-03-10', '2027-03-11', '2027-03-12']) {
        const lay = mineLayout(day);
        const ore = lay.kinds.map((k, i) => [k, i]).filter(([k]) => ORE_KINDS.includes(k));
        const near = ore.filter(([, i]) => depthOf(...cellXY(i)) < 0.2).length, far = ore.filter(([, i]) => depthOf(...cellXY(i)) > 0.6).length;
        assert.ok(near < far / 4, `${day}: ${near} near, ${far} far`);
        assert.ok(ore.every(([k, i]) => depthOf(...cellXY(i)) >= T.mining.pockets.from || false), 'none right by the way in');
        // (in pockets: most ore has ore of its kind beside it)
        const alone = ore.filter(([k, i]) => !sides(i).some((j) => lay.kinds[j] === k)).length;
        assert.ok(alone < ore.length * 0.15, `${day}: ${alone} of ${ore.length} alone`);
        for (const [k, i] of ore) if (['obsidian', 'gem'].includes(k)) assert.ok(depthOf(...cellXY(i)) >= 0.55, `${k} deep only`);
    }
});

test('Mining level: 1 to 50; finds are the same for the same claim', () => {
    assert.deepEqual(miningInfo(0), { level: 1, into: 0, need: T.mining.xpBase, max: false });
    assert.equal(miningInfo(T.mining.xpBase).level, 2);
    assert.equal(miningInfo(1e9).level, T.mining.maxLevel);
    assert.equal(T.mining.share, undefined, 'no share of the hits earns anything: the last hit takes all (B17)');
    assert.deepEqual(rollFinds(5, DAY, 100, 'copper'), rollFinds(5, DAY, 100, 'copper'));
    assert.ok(rollFinds(5, DAY, 100, 'copper').cards.every((id) => id === 'copper_ore'));
    assert.ok(rollFinds(5, DAY, 101, 'copper').cards.length >= 1);
    const chest = rollFinds(9, DAY, 7, 'chest');
    assert.ok(chest.coins >= 150 && chest.coins <= 450);
    assert.ok(rollFinds(9, DAY, 7, 'gem').cards.every((id) => T.forage.gems.includes(id)));
    assert.equal(cleanHits([[1, 2], [3, 0]]), null);
    assert.deepEqual(cleanHits([[1, 2]]), [[1, 2]]);
    assert.deepEqual(cleanMining(null), newMining());
});

test('the move: hits counted, a claim gives finds once, and only to a player at the Mountains\' level', () => {
    let s = newSave(3, NOW);
    assert.throws(() => applyOp(s, { type: 'mineHit', hits: [[40, 1]] }, ctx()), /level/);
    s.player.xp = playerXpFor(unlockLevel('mountains'));
    const lay = mineLayout(DAY);
    const cell = lay.kinds.findIndex((k) => k === 'copper');
    const r = applyOp(s, { type: 'mineHit', done: [[cell, 3]], claims: [[DAY, cell, 3, true]] }, ctx());
    s = r.save;
    assert.equal(r.result.used, 3);
    assert.equal(s.mining.at, NOW - T.mining.burst * T.mining.hitMs + 3 * T.mining.hitMs);
    assert.ok(r.result.finds.length === 1 && s.stacks.copper_ore >= 1);
    assert.equal(r.result.xp, 3 * T.mining.xpHit + T.mining.xp.copper);
    const again = applyOp(s, { type: 'mineHit', done: [], claims: [[DAY, cell, 3, true]] }, ctx()).result;
    assert.equal(again.finds.length, 0, 'taken once');
    // a cell this player hit but another broke: nothing, not its finds nor its XP (the owner, 2026-12-25: "all to the last
    // hitter"); it is noted as taken all the same
    const other = lay.kinds.findIndex((k, i) => k === 'copper' && i !== cell);
    const helped = applyOp(s, { type: 'mineHit', done: [], claims: [[DAY, other, hpOf('copper') - 1, false]] }, ctx());
    assert.deepEqual([helped.result.finds.length, helped.result.xp], [0, 0]);
    assert.ok(helped.save.mining.got[gotKey(DAY)].includes(other));
    assert.equal(helped.save.mining.cells, s.mining.cells);
});

test('the server: two players dig a cell together, the one whose hit breaks it gets its finds and XP; nobody digs where there is no floor', async () => {
    let value = null;
    const store = { get: () => value, set: (v) => { value = structuredClone(v); } };
    const db = memoryDb(store);
    let seeds = 900;
    const send = (user, ops, now = NOW) => play({ user, ops, db, now, seed: () => seeds++ });
    for (const user of ['ana', 'ben']) {
        await send(user, []);
        const v = structuredClone(value);
        v.saves[user].data.player = { xp: playerXpFor(unlockLevel('mountains')) };
        store.set(v);
    }
    const lay = mineLayout(DAY);
    // (dirt: as soft as a Wooden Pickaxe, whose swing counts in full, UNIT eighths; the rock counts eighths)
    const cell = lay.kinds.findIndex((k, i) => k === 'dirt' && canHit(lay, new Map(), i) && hpOf(k) >= 3 * UNIT);
    const hp = hpOf(lay.kinds[cell]), swings = hp / UNIT;
    const a = (await send('ana', [{ type: 'mineHit', hits: [[cell, swings - 2]] }])).body.results[0];
    assert.ok(!a.error, a.error);
    assert.equal(a.result.used, swings - 2);
    assert.deepEqual(a.result.done, [[cell, (swings - 2) * UNIT]]);
    assert.equal(a.result.finds.length, 0, 'not given way yet');
    const look = (await send('ben', [{ type: 'mineLook' }])).body.results[0].result;
    assert.deepEqual(look, { day: DAY, cells: [[cell, (swings - 2) * UNIT]], things: [] });
    // ben breaks it with more than it takes: only what it took is paid
    const b = (await send('ben', [{ type: 'mineHit', hits: [[cell, 9]] }], NOW + 5000)).body.results[0];
    assert.equal(b.result.used, 2);
    assert.equal(b.result.finds.length, 1, 'ben broke it');
    assert.equal(b.result.xp, 2 * T.mining.xpHit + T.mining.xp[lay.kinds[cell]], 'its XP is his');
    // ana gave most of its hits, but did not break it: nothing for her (the last hitter gets the rewards)
    const xpBefore = value.saves.ana.data.mining.xp;
    const a2 = (await send('ana', [{ type: 'mineHit', hits: [] }], NOW + 6000)).body.results[0];
    assert.equal(a2.result.finds.length, 0);
    assert.equal(value.saves.ana.data.mining.xp, xpBefore);
    assert.ok(value.saves.ana.data.mining.got[gotKey(DAY)].includes(cell), 'her claim on it is spent');
    // a cell not beside floor: nothing is hit, nothing paid
    const far = lay.kinds.findIndex((k, i) => isRock(k) && !seenAt(lay, new Map([[cell, hp]]), i));
    const c = (await send('ana', [{ type: 'mineHit', hits: [[far, 3]] }], NOW + 9000)).body.results[0];
    // too fast: no more than a swing's pace since the last hits
    const near = lay.kinds.findIndex((_, i) => canHit(lay, new Map([[cell, hp]]), i) && i !== cell);
    const quick = (await send('ana', [{ type: 'mineHit', hits: [[near, 20]] }], NOW + 9000 + 2 * T.mining.hitMs)).body.results[0];
    assert.ok(quick.result.used <= 2 + T.mining.slack, `${quick.result.used}`);
    assert.equal(c.result.used, 0);
    // hits kept for today under an older layout (other cells, other hp: here a cell kept as a 3-hit one) are not read
    const now = new Map((await send('ben', [{ type: 'mineLook' }], NOW + 20e3)).body.results[0].result.cells);
    const other = lay.kinds.findIndex((_, i) => canHit(lay, now, i) && !now.has(i));
    assert.ok(other >= 0);
    const old = structuredClone(value);
    old.mine[DAY] = { cells: { [other]: { hits: 2, hp: 3 } }, by: {} };
    store.set(old);
    const seen = (await send('ben', [{ type: 'mineLook' }], NOW + 20e3)).body.results[0].result.cells;
    assert.ok(!seen.some(([i, n]) => i === other && n === 2), 'the old layout\'s hits are not shown');
    const deep = (await send('ben', [{ type: 'mineHit', hits: [[other, 5]] }], NOW + 30e3)).body.results[0];
    assert.equal(deep.result?.used, Math.min(5, hpOf(lay.kinds[other]) / UNIT), JSON.stringify(deep));      // (hit to its own hp, not the old layout's)
    // the next day: yesterday's finds still come, its rows stay until the day after
    const next = NOW + 24 * 3600 * 1000;
    assert.deepEqual((await send('ben', [{ type: 'mineLook' }], next)).body.results[0].result.cells, []);
});

test('every block of dirt gives one of gravel, sand or clay, in their shares, and now and then a second (the owner asked why dirt gave nothing, 2026-12-25)', async () => {
    const day = '2026-12-25';
    const lay = mineLayout(day, 1);
    const dirt = lay.kinds.map((k, i) => [k, i]).filter(([k]) => k === 'dirt').map(([, i]) => i);
    assert.ok(dirt.length > 500);
    const got = { gravel: 0, sand: 0, clay: 0 };
    let two = 0;
    for (const cell of dirt) {
        const r = rollFinds('seed-dirt', day, cell, 'dirt', 1);
        assert.ok(r.cards.length >= 1 && r.cards.length <= 2, `a block of dirt gives one, at most two (${r.cards})`);
        for (const id of r.cards) got[id]++;
        if (r.cards.length === 2) two++;
    }
    assert.deepEqual(Object.keys(got).sort(), Object.keys(T.mining.soil).sort());
    assert.ok(got.gravel > got.sand && got.sand > got.clay * 0.9, JSON.stringify(got));
    assert.ok(two > dirt.length * 0.05 && two < dirt.length * 0.16, `a second now and then (${two} of ${dirt.length})`);
});
