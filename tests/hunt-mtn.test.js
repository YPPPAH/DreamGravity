// The third hunt's mountain part (2026-12-24, .tools/bug-hunt/mountain-sinks.md and time.md): dynamite refused before
// any hit is written, the day's orders kept from the first Mining XP of the day, a move on an order that changed refused.
import test from 'node:test';
import assert from 'node:assert/strict';
import { setFeature } from '../js/data/features.js';
import { mineLayout, canHit, reachedFloor, miningInfo } from '../js/game/mine.js';
import { boardOrders } from '../js/game/minework.js';
import { newSave } from '../js/game/save.js';
import { applyOp } from '../js/game/ops.js';
import { playerXpFor, unlockLevel } from '../js/game/player.js';
import { play } from '../server/play.js';
import { memoryDb } from '../server/memory-db.js';

setFeature('mountains', true);
const NOW = Date.UTC(2027, 2, 10, 12);
const DAY = new Date(NOW).toISOString().slice(0, 10);

test('a dynamite move that is refused leaves the shared rock as it was (no hits without the pace)', async () => {
    let value = null;
    const store = { get: () => value, set: (v) => { value = structuredClone(v); } };
    const db = memoryDb(store);
    let seeds = 900;
    const send = (user, ops, now = NOW) => play({ user, ops, db, now, seed: () => seeds++ });
    await send('ana', []);
    const v = structuredClone(value);
    v.saves.ana.data.player = { xp: playerXpFor(unlockLevel('mountains')) };
    v.saves.ana.data.mining = { ...v.saves.ana.data.mining, kit: { dynamite: 1 } };
    store.set(v);
    const lay = mineLayout(DAY);
    const reached = reachedFloor(lay, new Map());
    const cell = lay.kinds.findIndex((_, i) => canHit(lay, new Map(), i, reached));
    for (let k = 0; k < 3; k++) {
        const r = (await send('ana', [{ type: 'mineHit', hits: [[cell, 40]], blast: 1 }], NOW + k * 1000)).body.results[0];
        assert.match(r.error, /Dynamite goes on rock/);
    }
    const look = (await send('ana', [{ type: 'mineLook' }], NOW + 5000)).body.results[0].result;
    assert.deepEqual(look.cells.filter(([c]) => c === cell), [], 'not one hit on the rock');
    assert.equal(value.saves.ana.data.mining.kit.dynamite, 1, 'the stick is still theirs');
});

test('the order board: drawn at the level of the day\'s first Mining XP, kept when the level goes up; a move on an order that is gone is refused', () => {
    const ctx = { now: NOW, dateKey: DAY };
    const s = newSave(5, NOW);
    s.player.xp = playerXpFor(unlockLevel('mountains'));
    const seen = boardOrders(s, DAY);
    // a rock broken that gives Mining XP up past a level: the board stays the one seen
    s.mining.xp = 0;
    const lay = mineLayout(DAY);
    const reached = reachedFloor(lay, new Map());
    const cell = lay.kinds.findIndex((_, i) => canHit(lay, new Map(), i, reached));
    const r = applyOp(s, { type: 'mineHit', done: [[cell, 1]], swings: 1, claims: [[DAY, cell, 99, true]] }, ctx);
    assert.ok(r.result.xp > 0, 'it gave Mining XP');
    const up = structuredClone(r.save);
    up.mining.xp += 100000;                                            // (many levels more)
    assert.ok(miningInfo(up.mining.xp).level > miningInfo(0).level);
    assert.deepEqual(boardOrders(up, DAY).map((o) => [o.id, o.needs]), seen.map((o) => [o.id, o.needs]));
    // Deliver / Replace naming an order that is not on that slot (a new day's board): refused, nothing taken
    up.coins = 1000;
    assert.throws(() => applyOp(up, { type: 'orderReroll', slot: 0, id: 'not-it' }, ctx), /orders have changed/);
    assert.throws(() => applyOp(up, { type: 'orderFill', slot: 0, id: 'not-it' }, ctx), /orders have changed/);
    assert.equal(applyOp(up, { type: 'orderReroll', slot: 0, id: seen[0].id }, ctx).result.slot, 0);
    // the smelter and the cart take ids as words only
    assert.throws(() => applyOp(up, { type: 'smelt', item: ['glass'] }, ctx), /no such thing|not allowed/);
    assert.throws(() => applyOp(up, { type: 'scrapSell', id: ['sand'] }, ctx), /only materials/);
});
