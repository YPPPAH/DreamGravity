// The big present in front of the Plaza's Christmas tree (js/game/present.js): Christmas Day only, once a year, every
// pack the game has, T.present.each of each (the owner's ask, 2026-12-25).
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { T } from '../js/data/tuning.js';
import { PLAZA } from '../js/data/plaza.js';
import { newSave, validate } from '../js/game/save.js';
import { applyOp } from '../js/game/ops.js';
import { presentDay, presentPacks, presentReady } from '../js/game/present.js';
import { play } from '../server/play.js';
import { memoryDb } from '../server/memory-db.js';

const at = (date) => Date.parse(`${date}T12:00:00Z`);
const open = (save, date) => applyOp(save, { type: 'openPresent' }, { now: at(date), dateKey: date, seed: () => 1 });

test('the present opens from Christmas Day to the 31st, once a year, and holds every pack, five of each', () => {
    const s = newSave(3, at('2026-12-20'));
    const before = { ...s.packs };
    assert.throws(() => open(s, '2026-12-24'), /opens on 25 December/);
    assert.throws(() => open(s, '2027-01-01'), /opens on 25 December/);
    assert.throws(() => open(s, '2027-01-05'), /opens on 25 December/);
    // (the 26th too, for those who could not come on the day: the owner's word, 2026-12-25; up to the 31st since 0.49.0,
    // "last day to claim tree presents is the 31 dec"; just once)
    assert.equal(open(s, '2026-12-31').save.present, 2026, 'the 31st: the last day');
    const late = open(s, '2026-12-26');
    assert.equal(late.save.present, 2026);
    assert.equal(late.save.packs.epic, (before.epic || 0) + 5);
    assert.throws(() => open(late.save, '2026-12-26'), /opened this year/, 'once');
    const r = open(s, '2026-12-25');
    const packs = Object.keys(T.packs);
    assert.equal(packs.length >= 12, true, 'every pack the game has');
    assert.deepEqual(Object.keys(r.result.packs).sort(), [...packs].sort());
    for (const id of packs) assert.equal(r.save.packs[id], (before[id] || 0) + 5, id);
    assert.equal(r.save.present, 2026);
    assert.throws(() => open(r.save, '2026-12-25'), /opened this year/, 'once a year');
    assert.throws(() => open(r.save, '2026-12-26'), /opened this year/, 'opened on the 25th: not again on the 26th');
    // next Christmas: again
    const again = open(r.save, '2027-12-25');
    assert.equal(again.save.present, 2027);
    assert.equal(again.save.packs.epic, (before.epic || 0) + 10);
});

test('the present at a level-one player too, and on the Plaza only while it can be claimed', () => {
    const s = newSave(4, at('2026-12-20'));
    assert.equal(presentReady(s, '2026-12-25'), true, 'level one: no level asked');
    assert.equal(presentReady(s, '2026-12-24'), false, 'not before the day (the Plaza: not there)');
    assert.equal(presentReady(s, '2026-12-26'), true, 'the day after too');
    assert.equal(presentReady(s, '2026-12-31'), true, 'up to the 31st');
    assert.equal(presentReady(s, '2027-01-01'), false, 'not after its days');
    const done = open(s, '2026-12-25').save;
    assert.equal(presentReady(done, '2026-12-25'), false, 'not once opened');
    // (the Plaza's place: there while claimable, else gone, the owner's "remove the big present when it cant be claimed")
    assert.deepEqual(presentDay('2026-12-26'), { year: 2026, day: true, after: false });
    assert.deepEqual(presentDay('2026-12-31'), { year: 2026, day: true, after: false });
    assert.deepEqual(presentDay('2027-01-01'), { year: 2026, day: false, after: true });
    assert.deepEqual(presentDay('2027-01-10'), { year: 2026, day: false, after: true });
    assert.deepEqual(presentDay('2026-11-30'), { year: 2026, day: false, after: false });
    assert.deepEqual(presentPacks().map(([, n]) => n), Object.keys(T.packs).map(() => 5));
});

test('the save keeps the year only: anything else in its place is dropped', () => {
    const s = newSave(5, at('2026-12-20'));
    assert.equal(validate({ ...structuredClone(s), present: 2026 }).present, 2026);
    assert.equal(validate({ ...structuredClone(s), present: 'x' }).present, undefined);
    assert.equal(validate(structuredClone(s)).present, undefined);
});

test('the Plaza in winter has the present in front of the tree, both its pictures drawn', () => {
    const p = PLAZA.seasons.winter.places.present;
    const tree = PLAZA.seasons.winter.places.advent;
    assert.ok(p && !PLAZA.seasons.normal.places.present, 'winter only');
    assert.ok(p.base > tree.base, 'in front of the tree');
    for (const sprite of [p.sprite, p.opened]) assert.ok(existsSync(new URL(`../assets/plaza/${sprite}.png`, import.meta.url)), sprite);
});

test('the server takes the move: on the day it pays, and not twice', async () => {
    let value = null;
    const db = memoryDb({ get: () => value, set: (v) => { value = structuredClone(v); } });
    const day = at('2026-12-25');
    const base = { user: 'u1', verified: true, db, seed: () => 7 };
    await play({ ...base, ops: [], now: day });
    const one = await play({ ...base, ops: [{ type: 'openPresent' }], now: day + 1000 });
    assert.equal(one.status, 200);
    assert.equal(one.body.results[0].result.packs.mutated_epic, 5);
    const two = await play({ ...base, ops: [{ type: 'openPresent' }], now: day + 2000 });
    assert.match(two.body.results[0].error, /opened this year/);
    const early = await play({ ...base, user: 'u2', ops: [{ type: 'openPresent' }], now: at('2026-12-24') });
    assert.match(early.body.results[0].error, /opens on 25 December/);
});
