// The owner's switches (js/data/features.js SWITCHES): set on the stats page (server/admin.js adminSwitches), read by
// the play server, which refuses what is off and tells every page (body.off). And the drop tables of the stats page
// (admin/drops.js), worked out from the game's own rules.
import test from 'node:test';
import assert from 'node:assert/strict';
import { adminSwitches } from '../server/admin.js';
import { play, forgetSwitches } from '../server/play.js';
import { memoryDb } from '../server/memory-db.js';
import { SWITCHES, setLiveOff, liveOff, featureOn, offFor, offSwitch } from '../js/data/features.js';
import { applyOp } from '../js/game/ops.js';
import { newSave } from '../js/game/save.js';
import { SOURCES, rollSource, optsOf, labelOf } from '../admin/drops.js';
import { T } from '../js/data/tuning.js';

const NOW = Date.parse('2026-12-21T12:00:00Z');
function game() {
    let value = { owners: ['owner'] };
    const db = memoryDb({ get: () => structuredClone(value), set: (v) => { value = structuredClone(v); } });
    return {
        db,
        admin: (sw, over = {}) => adminSwitches({ user: 'owner', verified: true, sw, now: NOW, db, ...over }),
        async player(user, ops, now = NOW) { return (await play({ user, verified: true, ops, db, now, seed: () => 7 })).body; },
    };
}

test('a switch: its places and scenes shut, its moves refused, and only its own', (t) => {
    t.after(() => setLiveOff([]));
    assert.ok(SWITCHES.every((w) => /^[a-z]{1,24}$/.test(w.id) && w.name && typeof w.ops === 'function'), 'ids the database takes');
    assert.equal(new Set(SWITCHES.map((w) => w.id)).size, SWITCHES.length);
    const s = newSave(1, NOW);
    assert.equal(setLiveOff(['casino', 'nonsense']), true);
    assert.equal(setLiveOff(['casino']), false, 'the same again: nothing changed');
    assert.ok(liveOff('casino') && liveOff('casinoup') && !featureOn('casino') && !featureOn('casinoup') && featureOn('market'));
    assert.equal(offSwitch('casinoup').id, 'casino');
    assert.equal(offFor({ type: 'casinoSlots' })?.id, 'casino');
    assert.equal(offFor({ type: 'casinoPrize' }), null, 'a prize already won can still be taken');
    assert.throws(() => applyOp(s, { type: 'casinoDrink', drink: 'lemonade' }, { now: NOW }), /The Casino is temporarily unavailable/);
    setLiveOff(['lake', 'river']);
    assert.equal(offFor({ type: 'fishCast', water: 'river' })?.id, 'river');
    assert.equal(offFor({ type: 'fishCast' })?.id, 'lake');
    assert.equal(offFor({ type: 'setSquad' }), null);
    setLiveOff([]);
    assert.ok(featureOn('casino') && offFor({ type: 'casinoSlots' }) === null);
});

test('the owner switches the Casino off: every answer says so, its moves are refused, and on again', async (t) => {
    t.after(() => { setLiveOff([]); forgetSwitches(); });
    forgetSwitches();
    const g = game();
    assert.deepEqual((await g.admin({ do: 'list' })).body.switches, []);
    for (const over of [{ user: 'ana' }, { verified: false }]) assert.equal((await g.admin({ do: 'set', id: 'casino', off: true }, over)).status, 403);
    assert.equal((await g.admin({ do: 'set', id: 'nope', off: true })).status, 400);
    assert.equal((await g.admin({ do: 'set', id: 'casino', off: 'yes' })).status, 400);
    assert.deepEqual((await g.player('ana', [])).off, []);
    const set = await g.admin({ do: 'set', id: 'casino', off: true });
    assert.deepEqual(set.body.switches, [{ id: 'casino', off: true, at: NOW }]);
    // (read again only after a while on each server: here, at once with forgetSwitches)
    assert.deepEqual((await g.player('ana', [], NOW + 1000)).off, [], 'read at most every 15 s');
    forgetSwitches();
    const refused = await g.player('ana', [{ type: 'casinoDrink', drink: 'lemonade' }], NOW + 2000);
    assert.deepEqual(refused.off, ['casino']);
    assert.match(refused.results[0].error, /The Casino is temporarily unavailable/);
    assert.deepEqual((await g.player('ben', [{ type: 'boardLook' }], NOW + 3000)).off, ['casino'], 'a look is told too');
    await g.admin({ do: 'set', id: 'casino', off: false });
    forgetSwitches();
    const again = await g.player('ana', [{ type: 'casinoDrink', drink: 'lemonade' }], NOW + 4000);
    assert.deepEqual(again.off, []);
    assert.doesNotMatch(again.results[0].error || '', /temporarily unavailable/);
});

test('drop tables: every source of the game works out, from its own rules', () => {
    const ids = new Set();
    for (const s of SOURCES) {
        assert.ok(!ids.has(s.id), s.id);
        ids.add(s.id);
        for (const o of [optsOf(s), ...Object.entries(s.opts || {}).map(([k, l]) => ({ ...optsOf(s), [k]: l.at(-1)[0] }))]) {
            const { rows } = s.exact ? { rows: s.exact(o) } : rollSource(s.id, o, 99, 300);
            assert.ok(rows.length, `${s.id} gives something`);
            for (const r of rows) {
                assert.ok(r.pct > 0 && r.pct <= 100.0001, `${s.id} ${r.key} ${r.pct}`);
                assert.ok((r.label || labelOf(r.key).label) && !/undefined/.test(r.label || labelOf(r.key).label), `${s.id} ${r.key} has a name`);
            }
        }
    }
    // every pack is there, and a pack's cards come in the numbers it holds
    for (const id of Object.keys(T.packs)) assert.ok(ids.has(`pack.${id}`), id);
    const { rows } = rollSource('pack.starter', {}, 5, 2000);
    const cards = rows.filter((r) => r.key.startsWith('card:')).reduce((n, r) => n + r.pct * r.avg, 0) / 100;
    assert.ok(Math.abs(cards - 3) < 0.05, `a Starter Pack holds 3 creatures (${cards})`);
    // read straight from the numbers: the wheel's add up to all of it
    assert.ok(Math.abs(SOURCES.find((s) => s.id === 'wheel').exact({}).reduce((n, r) => n + r.pct, 0) - 100) < 1e-9);
});
