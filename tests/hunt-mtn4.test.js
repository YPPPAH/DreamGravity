// The fourth hunt's mountain part (2026-12-24): the cart never takes the jeweler's things nor the piece worn; the mine
// switch shuts the stands by the mine too; a level does not say a switched-off place is open; mine moves carry their
// day (yesterday's hits just after midnight go on yesterday's rock, never on today's); a few mine moves in a request at
// most; the owner's page leaves out days of an older layout.
import test from 'node:test';
import assert from 'node:assert/strict';
import { setFeature, setLiveOff, offSwitch, liveOff } from '../js/data/features.js';
import { mineLayout, canHit, reachedFloor, mineKey, hpOf, UNIT } from '../js/game/mine.js';
import { scrapPrice } from '../js/game/minework.js';
import { newSave } from '../js/game/save.js';
import { applyOp } from '../js/game/ops.js';
import { playerXpFor, unlockLevel, unlocksOn } from '../js/game/player.js';
import { writeLook, readLook } from '../js/game/profile.js';
import { play } from '../server/play.js';
import { memoryDb } from '../server/memory-db.js';
import { mineRows, dayOf } from '../admin/mountains.js';

const NOW = Date.UTC(2027, 2, 10, 12);
const DAY = new Date(NOW).toISOString().slice(0, 10);

test('the cart: found and smelted materials yes; cut gems and jewellery no; the piece worn never', () => {
    setFeature('mountains', true);
    assert.ok(scrapPrice('sand') > 0 || scrapPrice('coal') > 0, 'a mined material sells');
    assert.ok(scrapPrice('gold_ingot') > 0, 'a smelted one too');
    for (const id of ['cut_ruby', 'cut_quartz', 'ruby_ring', 'quartz_bracelet', 'amber_amulet', 'jewel_crown']) assert.equal(scrapPrice(id), 0, id);
    const ctx = { now: NOW, dateKey: DAY };
    const s = newSave(7, NOW);
    s.player.xp = playerXpFor(unlockLevel('mountains'));
    s.stacks.ruby_ring = 1;
    s.stacks.cut_ruby = 3;
    s.profile = { ...s.profile, look: writeLook({ ...readLook(s.profile?.look), jewel: 'ruby_ring' }) };
    assert.throws(() => applyOp(s, { type: 'scrapSell', id: 'ruby_ring', n: 1 }, ctx), /only materials/);
    assert.throws(() => applyOp(s, { type: 'scrapSell', id: 'cut_ruby', n: 1 }, ctx), /only materials/);
    assert.equal(s.stacks.ruby_ring, 1);
    s.stacks.gold_ingot = 2;
    assert.equal(applyOp(s, { type: 'scrapSell', id: 'gold_ingot', n: 1 }, ctx).result.coins, scrapPrice('gold_ingot'));
});

test('the mine switch shuts the stands by the mine with it', () => {
    setLiveOff(['mine']);
    try {
        for (const id of ['mine', 'smelter', 'toolshed', 'orders', 'cart', 'geodes']) {
            assert.equal(offSwitch(id)?.id, 'mine', id);
            assert.ok(liveOff(id), id);
        }
        assert.equal(offSwitch('chest'), null, 'not the rest of the Mountains');
    } finally { setLiveOff([]); }
});

test('a level opens only what is switched on', () => {
    setFeature('mountains', false);
    try {
        assert.ok(!unlocksOn().some((u) => u.id === 'mountains'), 'switched off while it is built');
        setFeature('mountains', true);
        assert.ok(unlocksOn().some((u) => u.id === 'mountains'));
        setLiveOff(['casino']);
        assert.ok(!unlocksOn().some((u) => u.id === 'casino'), 'switched off by the owner');
    } finally { setLiveOff([]); setFeature('mountains', true); }
});

/** A server on memory, with `ana` at the Mountains' level. */
async function world() {
    let value = null;
    const store = { get: () => value, set: (v) => { value = structuredClone(v); } };
    const db = memoryDb(store);
    let seeds = 1200;
    const send = (ops, now) => play({ user: 'ana', ops, db, now, seed: () => seeds++ });
    await send([], NOW);
    const v = structuredClone(value);
    v.saves.ana.data.player = { xp: playerXpFor(unlockLevel('mountains')) };
    v.saves.ana.data.mining = { ...v.saves.ana.data.mining, kit: { rail: 3 } };
    store.set(v);
    return { send, db, get: () => value };
}
const hittable = (day) => {
    const lay = mineLayout(day);
    const reached = reachedFloor(lay, new Map());
    return lay.kinds.findIndex((_, i) => canHit(lay, new Map(), i, reached) && hpOf(lay.kinds[i]) > UNIT);      // (more than a swing: eighths)
};

test('mine hits carry their day: yesterday\'s just after midnight go on yesterday\'s rock, later ones nowhere', async () => {
    setFeature('mountains', true);
    const midnight = Date.UTC(2027, 2, 11);
    const before = new Date(midnight - 1000).toISOString().slice(0, 10), after = new Date(midnight).toISOString().slice(0, 10);
    const w = await world();
    const old = hittable(before);
    // sent 30 s into the new day: on yesterday's rock, not today's
    let r = (await w.send([{ type: 'mineHit', hits: [[old, 1]], day: before }], midnight + 30000)).body.results[0];
    assert.ok(!r.error, r.error);
    assert.deepEqual(r.result.done, [[old, UNIT]]);
    assert.deepEqual((await w.db.mineLook(mineKey(before))).hits.filter(([c]) => c === old), [[old, UNIT]]);
    assert.deepEqual((await w.db.mineLook(mineKey(after))).hits.filter(([c]) => c === old), [], 'today\'s rock untouched');
    // long after midnight: not put anywhere, nothing charged
    r = (await w.send([{ type: 'mineHit', hits: [[old, 1]], day: before }], midnight + 3600000)).body.results[0];
    assert.ok(!r.error, r.error);
    assert.deepEqual(r.result.done, []);
    assert.equal(r.result.used, 0);
    assert.deepEqual((await w.db.mineLook(mineKey(before))).hits.filter(([c]) => c === old), [[old, UNIT]]);
    // a day it never was, and dynamite or supplies from another day: refused or nowhere
    r = (await w.send([{ type: 'mineHit', hits: [[old, 1]], day: '2020-01-01' }], midnight + 3600000 + 2000)).body.results[0];
    assert.deepEqual(r.result.done, []);
    r = (await w.send([{ type: 'mineHit', hits: [], blast: old, day: before }], midnight + 10000)).body.results[0];
    assert.match(r.error, /new mine/);
    r = (await w.send([{ type: 'minePut', kind: 'rail', cells: [1], day: before }], midnight + 10000)).body.results[0];
    assert.match(r.error, /new mine/);
    assert.equal(w.get().saves.ana.data.mining.kit.rail, 3, 'the rails are still theirs');
    // with no day (an older page): today's, as before
    const now2 = midnight + 7200000;
    const cell = hittable(after);
    r = (await w.send([{ type: 'mineHit', hits: [[cell, 1]] }], now2)).body.results[0];
    assert.deepEqual(r.result.done, [[cell, UNIT]]);
});

test('a few mine moves and looks in one request at most', async () => {
    setFeature('mountains', true);
    const w = await world();
    const looks = (await w.send(Array.from({ length: 5 }, () => ({ type: 'mineLook' })), NOW + 1000)).body.results;
    assert.equal(looks.filter((x) => x.result).length, 2);
    assert.ok(looks.slice(2).every((x) => /Too many/.test(x.error)));
    const moves = (await w.send(Array.from({ length: 6 }, () => ({ type: 'mineHit', hits: [] })), NOW + 2000)).body.results;
    assert.equal(moves.filter((x) => x.result).length, 4);
    assert.match(moves[4].error, /Too many/);
    // the next request may again
    assert.ok((await w.send([{ type: 'mineLook' }], NOW + 3000)).body.results[0].result);
});

test('the owner\'s page reads a day of the mine only under its own layout', () => {
    const rows = [[mineKey(DAY), '1,2', 5, 1, 0], [`${DAY}v1`, '3', 2, 1, 0], ['nonsense', '', 0, 0, 0]];
    const kept = mineRows({ b: { mine: rows } });
    // (a day of an older layout is kept for its numbers only, since 0.48.43: its cells are not drawn on today's)
    assert.deepEqual(kept.map((r) => r[0]), [mineKey(DAY), `${DAY}v1`]);
    assert.equal(dayOf(kept[0]).day, DAY);
    assert.deepEqual([dayOf(kept[1]).old, dayOf(kept[1]).lay, dayOf(kept[1]).floor], [true, null, 1]);
});
