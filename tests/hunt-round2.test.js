// The second round of hunters (2026-12-25): the town's last week counted before a new week's gift; the pat's gift and a
// sparkle's shake thrown with the server's dice; the Giant's bar kept across the live server's requests.
import test from 'node:test';
import assert from 'node:assert/strict';
import { T } from '../js/data/tuning.js';
import { applyOp } from '../js/game/ops.js';
import { newSave } from '../js/game/save.js';
import { weekKey, townOrder, townKey } from '../js/game/town.js';
import { DICE, forgetGiant } from '../server/play.js';
import { setFeature } from '../js/data/features.js';
import { play } from '../server/play.js';
import { memoryDb } from '../server/memory-db.js';

const MON = Date.UTC(2026, 11, 21, 12), NEXT = MON + 7 * 86400000;
const ctxAt = (now) => ({ now, dateKey: new Date(now).toISOString().slice(0, 10) });

test('a gift to another town project waits while the last one\'s marks are still owed', () => {
    const s = newSave(3, NEXT);
    s.scene = 'plaza';
    s.player.xp = 1e9;
    // (an order of before 0.48.36, one a week: the week of 28 December's)
    s.town = { week: weekKey(MON + 7 * 86400000), pts: T.town.least, paid: 0, at: MON, closed: false };
    const order = townOrder(townKey(NEXT));
    const id = order.rows[0].id;
    s.stacks = { ...(s.stacks || {}), [id]: 99 };
    {
        assert.throws(() => applyOp(s, { type: 'townGive', items: { [id]: 1 }, used: { [id]: 1 } }, ctxAt(NEXT)), /still being counted/);
        assert.equal(s.town.week, '2026-12-28', 'the last one kept');
        // once the server has closed it, the gift goes in
        s.town.closed = true;
        let ok = true;
        try { applyOp(s, { type: 'townGive', items: { [id]: 1 }, used: { [id]: 1 } }, ctxAt(NEXT)); } catch (e) { ok = !/still being counted/.test(e.message); }
        assert.ok(ok);
    }
});

test('the pat\'s gift and a sparkle\'s shake are the server\'s dice', () => {
    assert.ok(DICE.includes('petPat') && DICE.includes('shake'));
});

test('the Giant\'s bar is kept under one key for a db made anew for each request (server/edge.js)', async (t) => {
    setFeature('giant', true);
    t.after(() => setFeature('giant', true));
    let value = null, calls = 0, seeds = 900;
    const db = memoryDb({ get: () => value, set: (v) => { value = structuredClone(v); } });
    // (as the Edge Function: a new db object for every request)
    const fresh = () => Object.assign(Object.create(db), { perRequest: true, giantLook: (...a) => { calls++; return db.giantLook(...a); } });
    const look = (user, now) => play({ user, verified: true, ops: [{ type: 'giantLook' }], db: fresh(), now, seed: () => seeds++ });
    forgetGiant({ perRequest: true });
    for (let i = 0; i < 5; i++) await look(`p${i}`, MON + i * 1000);
    assert.equal(calls, 1, 'one read for five looks within 15 s');
    await look('p9', MON + 60 * 1000);
    assert.equal(calls, 2, 'read again after');
    forgetGiant({ perRequest: true });
});

test('a project or a row material added later with its `from` week leaves the running week as it was', async () => {
    const { townOrder } = await import('../js/game/town.js');
    const week = '2026-12-21', later = '2027-01-04';
    const before = JSON.stringify(townOrder(week)), beforeNext = JSON.stringify(townOrder(later));
    const was = structuredClone(T.town.projects);
    try {
        T.town.projects.push({ id: 'well', name: 'Well', from: later, rows: [['bark']] });
        for (const p of T.town.projects) for (const row of p.rows) row.push({ id: 'cobblestone', from: later });
        assert.equal(JSON.stringify(townOrder(week)), before, 'this week unchanged');
        assert.notEqual(JSON.stringify(townOrder(later)), beforeNext, 'from its week on, the new ones count');
    } finally { T.town.projects.length = 0; T.town.projects.push(...was); }
});
