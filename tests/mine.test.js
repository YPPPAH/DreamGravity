// The mine under the Mountains (js/game/mine.js): the day's layout, the shared rock, the lamp and the finds.
import test from 'node:test';
import assert from 'node:assert/strict';
import { T } from '../js/data/tuning.js';
import { MINE } from '../js/data/mine.js';
import { setFeature } from '../js/data/features.js';
import { COLS, ROWS, SIZE, mineLayout, isRock, hpOf, canHit, floorAt, seenAt, sides, lampNow, miningInfo, earns, rollFinds, cleanHits, cleanMining, newMining } from '../js/game/mine.js';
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

test('the lamp: a hit a lamp; it fills one a minute up to its top', () => {
    const { max, refillMs } = T.mining.lamp;
    const m = { ...newMining(), lamp: { n: 10, at: NOW } };
    assert.deepEqual(lampNow(m, NOW), { n: 10, at: NOW });
    assert.deepEqual(lampNow(m, NOW + refillMs * 3 + 5), { n: 13, at: NOW + refillMs * 3 });
    assert.equal(lampNow(m, NOW + refillMs * max * 2).n, max);
    assert.equal(lampNow(newMining(), NOW).n, max);
});

test('Mining level: as fishing\'s, 1 to 50; a share of a cell\'s hits earns its finds; finds are the same for the same claim', () => {
    assert.deepEqual(miningInfo(0), { level: 1, into: 0, need: 50, max: false });
    assert.equal(miningInfo(50).level, 2);
    assert.equal(miningInfo(1e9).level, T.mining.maxLevel);
    assert.ok(earns('stone', 0, true) && earns('stone', 2, false) && !earns('stone', 1, false));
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

test('the move: the lamp pays the hits, a claim gives finds once, and only to a player at the Mountains\' level', () => {
    let s = newSave(3, NOW);
    assert.throws(() => applyOp(s, { type: 'mineHit', hits: [[40, 1]] }, ctx()), /level/);
    s.player.xp = playerXpFor(unlockLevel('mountains'));
    const lay = mineLayout(DAY);
    const cell = lay.kinds.findIndex((k) => k === 'copper');
    const r = applyOp(s, { type: 'mineHit', done: [[cell, 3]], claims: [[DAY, cell, 3, true]] }, ctx());
    s = r.save;
    assert.equal(r.result.used, 3);
    assert.equal(s.mining.lamp.n, T.mining.lamp.max - 3);
    assert.ok(r.result.finds.length === 1 && s.stacks.copper_ore >= 1);
    assert.equal(r.result.xp, 3 * T.mining.xpHit + T.mining.xp.copper);
    const again = applyOp(s, { type: 'mineHit', done: [], claims: [[DAY, cell, 3, true]] }, ctx()).result;
    assert.equal(again.finds.length, 0, 'taken once');
    s.mining.lamp = { n: 2, at: NOW };
    assert.throws(() => applyOp(s, { type: 'mineHit', done: [[cell, 3]] }, ctx()), /lamp/);
});

test('the server: two players dig a cell together, both get its finds; nobody digs where there is no floor', async () => {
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
    const cell = lay.kinds.findIndex((_, i) => canHit(lay, new Map(), i) && hpOf(lay.kinds[i]) >= 4);
    const hp = hpOf(lay.kinds[cell]);
    const a = (await send('ana', [{ type: 'mineHit', hits: [[cell, hp - 2]] }])).body.results[0];
    assert.ok(!a.error, a.error);
    assert.equal(a.result.used, hp - 2);
    assert.equal(a.result.finds.length, 0, 'not given way yet');
    const look = (await send('ben', [{ type: 'mineLook' }])).body.results[0].result;
    assert.deepEqual(look, { day: DAY, cells: [[cell, hp - 2]] });
    // ben breaks it with more than it takes: only what it took is paid
    const b = (await send('ben', [{ type: 'mineHit', hits: [[cell, 9]] }])).body.results[0];
    assert.equal(b.result.used, 2);
    assert.equal(b.result.finds.length, 1, 'ben broke it');
    // ana gets hers on her next move (she gave most of its hits)
    const a2 = (await send('ana', [{ type: 'mineHit', hits: [] }])).body.results[0];
    assert.equal(a2.result.finds.length, 1);
    assert.equal(a2.result.finds[0].cell, cell);
    // a cell not beside floor: nothing is hit, nothing paid
    const far = lay.kinds.findIndex((k, i) => isRock(k) && !seenAt(lay, new Map([[cell, hp]]), i));
    const c = (await send('ana', [{ type: 'mineHit', hits: [[far, 3]] }])).body.results[0];
    assert.equal(c.result.used, 0);
    // the next day: yesterday's finds still come, its rows stay until the day after
    const next = NOW + 24 * 3600 * 1000;
    assert.deepEqual((await send('ben', [{ type: 'mineLook' }], next)).body.results[0].result.cells, []);
});
