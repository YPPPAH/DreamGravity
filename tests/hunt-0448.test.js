// The third hunt (2026-12-24, reports in .tools/bug-hunt/{goals,shops,casino,time}.md): the rules' part of its fixes.
import test from 'node:test';
import assert from 'node:assert/strict';
import { T } from '../js/data/tuning.js';
import { newSave } from '../js/game/save.js';
import { CLOTHS } from '../js/data/looks.js';
import { applyOp } from '../js/game/ops.js';
import { casinoStats } from '../js/game/casino.js';
import { playerXpFor, unlockLevel } from '../js/game/player.js';
import { offFor, setLiveOff } from '../js/data/features.js';
import { play, forgetSwitches } from '../server/play.js';
import { memoryDb } from '../server/memory-db.js';
import { adminSwitches } from '../server/admin.js';

const NOW = Date.parse('2026-12-21T12:00:00Z');

test('the Forest switched off: boss loot already won is still paid, and the player can go on playing', async (t) => {
    t.after(() => { setLiveOff([]); forgetSwitches(); });
    let value = { owners: ['owner'] };
    const store = { get: () => value, set: (v) => { value = structuredClone(v); } };
    const db = memoryDb(store);
    let seeds = 300;
    const send = (user, ops, now = NOW) => play({ user, ops, db, now, seed: () => seeds++, verified: true });
    for (const user of ['ana', 'ben']) {
        await send(user, [{ type: 'openPack', pack: 'starter' }]);
        const v = structuredClone(value);
        v.saves[user].data.player = { xp: playerXpFor(unlockLevel('forest')) };
        v.saves[user].data.packs.starter = 1;
        store.set(v);
        await send(user, [{ type: 'openPack', pack: 'starter' }, { type: 'autoSquad' }]);
    }
    const boss = (await send('ana', [{ type: 'forestLook' }])).body.results[0].result.boss;
    const t0 = boss.end - 20000;
    await send('ana', [{ type: 'forestJoin', boss: boss.id }], t0);
    await send('ben', [{ type: 'forestJoin', boss: boss.id }], t0 + 1000);
    const v = structuredClone(value);
    for (const j of v.joins) Object.assign(j.unit, { dmg: 99999, maxHp: 999999 });
    store.set(v);
    await adminSwitches({ user: 'owner', verified: true, sw: { do: 'set', id: 'forest', off: true }, now: NOW, db });
    forgetSwitches();
    const later = boss.end + T.forest.boss.payMs + 1000;
    const r = await send('ana', [{ type: 'setting', key: 'speed', value: 2 }], later);
    assert.equal(r.status, 200);
    assert.deepEqual(r.body.results.map((x) => !!x.result), [true], 'the move is played');
    assert.ok(value.saves.ana.data.letters.some((l) => l.kind === 'bossWon'), 'the loot came by letter');
    assert.equal(value.saves.ana.data.forest.joined, null);
    // the player's own moves at the Forest stay shut
    assert.equal(offFor({ type: 'forestFight' })?.id, 'forest');
});

test('an upgrade is shut by the switch of where it is made: the Forge, the blacksmith\'s anvil, the Magic shop', (t) => {
    t.after(() => setLiveOff([]));
    const where = (at) => offFor({ type: 'upgrade', ...(at ? { at } : {}) })?.id ?? null;
    setLiveOff(['smithy']);
    assert.deepEqual([where('anvil'), where(), where('magic')], ['smithy', null, null]);
    setLiveOff(['magic']);
    assert.deepEqual([where('anvil'), where(), where('magic')], [null, null, 'magic']);
    setLiveOff(['forge']);
    assert.deepEqual([where('anvil'), where(), where('magic'), offFor({ type: 'craft' })?.id], [null, 'forge', null, 'forge']);
});

test('clothes bought keep a chosen name chosen; outfits are the clothes shop\'s, at its level', () => {
    const ctx = { now: NOW, dateKey: '2026-12-21' };
    let s = newSave(1, NOW);
    s.player.xp = playerXpFor(unlockLevel('clothes'));
    s.coins = 1e6;
    s = applyOp(s, { type: 'setProfile', name: 'Bob' }, ctx).save;
    assert.equal(s.profile.fixed, true);
    // a cloth that is in the shop today (not a hat: a hat is not part of the look)
    let bought = null;
    for (const id of Object.keys(CLOTHS)) {
        try { bought = applyOp(s, { type: 'clothesBuy', items: [id] }, ctx).save; break; } catch { /* not today */ }
    }
    assert.ok(bought, 'something is in the shop');
    assert.equal(bought.profile.fixed, true, 'the name stays chosen');
    assert.throws(() => applyOp(bought, { type: 'setProfile', name: 'Alice' }, ctx), /already chosen/);
    const young = newSave(2, NOW);
    young.coins = 1e6;
    assert.throws(() => applyOp(young, { type: 'outfitBuy' }, ctx), /clothes shop opens at level/);
    assert.throws(() => applyOp(young, { type: 'outfitSave', slot: 0, look: young.profile?.look ?? '' }, ctx), /clothes shop opens at level/);
});

test('Twenty-One and High-or-Low: a hand bet on one day and won the next counts on the day of its bet', () => {
    const day1 = '2027-01-15', day2 = '2027-01-16';
    const card = (n) => (n + 0.5) / 52;
    const R = (rank) => rank - 1;
    const s = newSave(1, NOW);
    s.player.xp = playerXpFor(unlockLevel('casino'));
    s.casino.chips = 1000;
    let a = applyOp(s, { type: 'casinoHiLo', bet: 200, luck: [card(R(3))] }, { now: NOW, dateKey: day1 }).save;
    a = applyOp(a, { type: 'casinoHiLo', guess: 'hi', luck: [card(R(9))] }, { now: NOW, dateKey: day1 }).save;
    const took = applyOp(a, { type: 'casinoHiLo', take: true, luck: [] }, { now: NOW + 86400000, dateKey: day2 });
    const pot = took.result.took;
    assert.equal(casinoStats(took.save, day2).day, null, 'nothing on the new day: nothing was bet on it');
    assert.equal(took.save.casino.ever.net, pot - 200, 'all time: what it won, less its bet');
    // the same for Twenty-One, dealt on day 1, stood on day 2
    let b = applyOp(s, { type: 'casinoDeal', bet: 200, luck: [card(R(10)), card(R(9)), card(R(7)), card(R(1))] }, { now: NOW, dateKey: day1 });
    if (b.save.casino.bj) {
        const stood = applyOp(b.save, { type: 'casinoStand', luck: Array(12).fill(card(R(10))) }, { now: NOW + 86400000, dateKey: day2 });
        assert.equal(casinoStats(stood.save, day2).day, null);
    }
});
