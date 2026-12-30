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

test('an order\'s gift is drawn with it and kept: the day\'s first move keeps the board as shown, a Delivered order shows what it paid (bug hunt 6)', async () => {
    const { CARDS } = await import('../js/data/cards.js');
    const { newMining, cleanMining } = await import('../js/game/mine.js');
    const ctx = { now: NOW, dateKey: DAY };
    let paid = 0, moved = 0;
    for (let seed = 1; seed <= 60; seed++) {
        let s = newSave(seed, NOW);
        s.player = { xp: playerXpFor(20) };
        s.mining = { ...newMining(), xp: 0 };
        s.coins = 1000;
        for (const id of Object.keys(CARDS)) if (CARDS[id].kind === 'material') s.stacks[id] = 500;
        s.stacks.copper_ingot = 2;
        s.stacks.wood_log = 2;
        const shown = boardOrders(s, DAY);
        s = applyOp(s, { type: 'seePlace', place: 'mountains' }, ctx).save;            // (the day's first move)
        assert.deepEqual(s.mining.orders.gifts, shown.map((o) => o.gift), 'kept as shown');
        // later that day: the next pickaxe made, levels reached, things got: the gifts stay
        const later = structuredClone(s);
        later.mining.pick = 'copper';
        later.player.xp = playerXpFor(30);
        later.stacks.copper_ingot = 9;
        assert.deepEqual(boardOrders(later, DAY), boardOrders(s, DAY));
        const unkept = structuredClone(later);
        delete unkept.mining.orders.gifts;
        if (JSON.stringify(boardOrders(unkept, DAY).map((o) => o.gift)) !== JSON.stringify(shown.map((o) => o.gift))) moved++;
        // filled: it pays the gift shown, and still shows that one once Delivered
        const o = shown.find((x) => x.gift.cards);
        if (!o) continue;
        const r = applyOp(s, { type: 'orderFill', slot: o.slot, id: o.id }, ctx);
        assert.deepEqual(r.result.gift, o.gift);
        const done = boardOrders(r.save, DAY);
        assert.ok(done[o.slot].done);
        assert.deepEqual(done.map((x) => x.gift), shown.map((x) => x.gift), `seed ${seed}: every order shows the gift it was drawn with`);
        paid++;
    }
    assert.ok(paid > 10 && moved > 10, `${paid} filled, ${moved} boards whose gifts would have moved`);
});

test('a reroll draws its order\'s gift with it, the others kept; a board kept before there were gifts keeps them from its next move', async () => {
    const { newMining, cleanMining } = await import('../js/game/mine.js');
    const ctx = { now: NOW, dateKey: DAY };
    let s = newSave(7, NOW);
    s.player = { xp: playerXpFor(20) };
    s.mining = newMining();
    s.coins = 1000;
    s = applyOp(s, { type: 'seePlace', place: 'mountains' }, ctx).save;
    const before = s.mining.orders.gifts;
    const r = applyOp(s, { type: 'orderReroll', slot: 1, id: s.mining.orders.ids[1] }, ctx).save;
    assert.deepEqual([r.mining.orders.gifts[0], r.mining.orders.gifts[2]], [before[0], before[2]]);
    assert.equal(r.mining.orders.gifts.length, 3);
    assert.deepEqual(boardOrders(r, DAY).map((o) => o.gift), r.mining.orders.gifts);
    // (as 0.48.55 kept a board: no gifts; the next move draws them as they are shown then)
    const old = structuredClone(s);
    delete old.mining.orders.gifts;
    const shown = boardOrders(old, DAY).map((o) => o.gift);
    assert.deepEqual(applyOp(old, { type: 'seePlace', place: 'plaza' }, ctx).save.mining.orders.gifts, shown);
    // the save's checks keep good gifts and drop a broken list only (the orders and what was done stay)
    assert.deepEqual(cleanMining(structuredClone(r.mining)).orders, r.mining.orders);
    for (const bad of [[{ cards: { nothing: 1 } }, ...before.slice(1)], before.slice(1), 'x', [{ dust: -1 }, ...before.slice(1)]]) {
        const kept = cleanMining({ ...structuredClone(r.mining), orders: { ...r.mining.orders, gifts: bad } }).orders;
        assert.ok(kept && !('gifts' in kept) && kept.ids.length === 3, JSON.stringify(bad));
    }
    // (a player without the Mountains yet: no board kept)
    const young = newSave(8, NOW);
    assert.equal(applyOp(young, { type: 'seePlace', place: 'plaza' }, ctx).save.mining.orders, null);
});
