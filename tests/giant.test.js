// The Giant (js/game/giant.js): a weekly boss everybody wears down with a few server-played swings a day.
import test from 'node:test';
import assert from 'node:assert/strict';
import { T } from '../js/data/tuning.js';
import { setFeature, featureOn, STARTS_OFF } from '../js/data/features.js';
import { giantFight, giantUnit, giantLoot, giantHp, giantOf, giantDue, swingsLeft, prevWeek, oldestWeek, shareOf } from '../js/game/giant.js';
import { applyOp, giantSquad } from '../js/game/ops.js';
import { newSave, startOver } from '../js/game/save.js';
import { playerXpFor, unlockLevel } from '../js/game/player.js';
import { wildUnit } from '../js/game/cards.js';
import { play } from '../server/play.js';
import { memoryDb } from '../server/memory-db.js';

const MON = Date.parse('2026-12-21T00:00:00Z');
const DAY = 24 * 3600 * 1000;
const WEEK = '2026-12-21';
const ctxAt = (now) => ({ now, dateKey: new Date(now).toISOString().slice(0, 10) });

/** The Giant switched on for a test, and its numbers put back after. */
function on(t, numbers = {}) {
    setFeature('giant', true);
    const was = structuredClone(T.giant);
    Object.assign(T.giant, numbers);
    t.after(() => { setFeature('giant', true); for (const k of Object.keys(T.giant)) delete T.giant[k]; Object.assign(T.giant, was); });
}

test('the Giant is open in code (the owner\'s pick, 2026-12-26); its Hollow by the switch the owner turns on with the publish', () => {
    assert.equal(featureOn('giant'), true);
    assert.ok(STARTS_OFF.includes('hollow'), 'the Hollow: off till switched on, after its SQL');
});

/** A save at the Forest's level with a squad of three. */
function ready() {
    let s = newSave(5, MON);
    s = applyOp(s, { type: 'openPack', pack: 'starter' }, ctxAt(MON)).save;
    s = applyOp(s, { type: 'autoSquad' }, ctxAt(MON)).save;
    s.player = { ...s.player, xp: playerXpFor(unlockLevel('forest')) };
    return s;
}

/** The shared world of a few players, with the stand-in database. */
function world() {
    let value = null;
    const store = { get: () => value, set: (v) => { value = structuredClone(v); } };
    const db = memoryDb(store);
    let seeds = 700;
    const send = (user, ops, now, verified = true) => play({ user, verified, ops, db, now, seed: () => seeds++ });
    const join = async (user, now = MON + 1000) => {
        await send(user, [{ type: 'openPack', pack: 'starter' }], now);
        const v = structuredClone(value);
        v.saves[user].data.player = { xp: playerXpFor(30) };
        v.saves[user].data.packs.starter = 2;
        store.set(v);
        await send(user, [{ type: 'openPack', pack: 'starter' }, { type: 'openPack', pack: 'starter' }, { type: 'autoSquad' }], now);
    };
    const swing = async (user, now) => (await send(user, [{ type: 'giantHit' }], now)).body;
    const look = async (user, now) => (await send(user, [{ type: 'giantLook' }], now)).body.results[0].result;
    return { db, store, send, join, swing, look, data: () => value };
}

test('a swing: the squad fights the Giant for a few rounds; what it took comes off the bar it has left, the same every time', () => {
    const squad = ['ember_fox', 'river_otter', 'pond_frog'].map((id) => wildUnit(id, 3));
    const a = giantFight({ seed: 42, squad, left: 50000 });
    const b = giantFight({ seed: 42, squad, left: 50000 });
    assert.equal(a.dealt, b.dealt);
    assert.ok(a.dealt > 0 && a.dealt < 50000 && !a.fell);
    assert.equal(a.sides[1][0].maxHp, 50000, 'the Giant has the bar\'s health');
    assert.ok(!a.events.some((e) => e.t === 'round' && e.round > T.giant.rounds + 1), 'no more than its rounds');
    const low = giantFight({ seed: 42, squad, left: 50 });
    assert.deepEqual([low.dealt, low.fell], [50, true], 'the swing that empties the bar fells it');
    assert.equal(giantUnit(10).element, 'earth');
});

test('its health grows with last week\'s players; loot by share, nothing under the least share', () => {
    assert.equal(giantHp(0), T.giant.hpPerPlayer * T.giant.leastPlayers);
    assert.equal(giantHp(7), T.giant.hpPerPlayer * 7);
    assert.equal(giantLoot(T.giant.minShare / 2), null);
    const small = giantLoot(T.giant.minShare), big = giantLoot(0.5);
    assert.deepEqual(small.packs, T.giant.bands[0].packs);
    assert.deepEqual(big.packs, T.giant.bands.at(-1).packs);
    assert.ok(big.coins > small.coins && big.dust > small.dust, 'more for more');
    assert.equal(shareOf(50, 100), 0.5);
    assert.equal(shareOf(500, 100), 1);
    assert.equal(prevWeek(WEEK), '2026-12-14');
    assert.equal(oldestWeek(WEEK), new Date(MON - (T.giant.weeksKept - 1) * 7 * DAY).toISOString().slice(0, 10));
});

test('the move: only the server swings; switched off, closed below the Forest\'s level, or with no squad, none', (t) => {
    const s = ready();
    const hit = { week: WEEK, left: 1000, used: 10, total: 10, hp: 1000, fell: false };
    on(t);
    setFeature('giant', false);                         // (shut in code, as it was while it was built)
    assert.throws(() => applyOp(s, { type: 'giantHit', hit }, ctxAt(MON)), /not open yet/, 'switched off while it is built');
    setFeature('giant', true);
    assert.throws(() => applyOp(s, { type: 'giantHit' }, ctxAt(MON)), /Only the server/);
    assert.throws(() => applyOp(s, { type: 'giantHit', hit: { ...hit, week: '2026-12-14' } }, ctxAt(MON)), /Only the server/);
    const low = { ...s, player: { ...s.player, xp: 0 } };
    assert.throws(() => applyOp(low, { type: 'giantHit', hit }, ctxAt(MON)), /opens at level/);
    const none = { ...s, squad: s.squad.map(() => ({ c: null, e: null, b: null })) };
    assert.throws(() => applyOp(none, { type: 'giantHit', hit }, ctxAt(MON)), /squad/);
    const r = applyOp(s, { type: 'giantHit', hit, luck: [0.5] }, ctxAt(MON + 5));
    assert.deepEqual([r.result.dealt, r.result.swings, r.save.giant.dealt, r.save.giant.week], [10, T.giant.swings - 1, 10, WEEK]);
    assert.ok(r.result.sides[0].some(Boolean) && r.result.sides[1][0].maxHp === 1000, 'what the page plays again');
    assert.deepEqual(giantSquad(s, MON).map(Boolean), s.squad.map((x) => !!x.c));
});

test('swings a day are limited, and come again the next day (UTC)', (t) => {
    on(t);
    let s = ready();
    const hit = (now) => ({ type: 'giantHit', hit: { week: '2026-12-21', left: 1000, used: 1, total: 1, hp: 1000, fell: false }, luck: [0.3] });
    for (let i = 0; i < T.giant.swings; i++) s = applyOp(s, hit(), ctxAt(MON + i)).save;
    assert.equal(swingsLeft(s, '2026-12-21'), 0);
    assert.throws(() => applyOp(s, hit(), ctxAt(MON + 10)), /No swings left today/);
    assert.equal(swingsLeft(s, '2026-12-22'), T.giant.swings);
    s = applyOp(s, hit(), ctxAt(MON + DAY)).save;
    assert.deepEqual([s.giant.day, s.giant.n, s.giant.dealt], ['2026-12-22', 1, T.giant.swings + 1]);
    // starting over keeps the day's swings (and the weeks paid)
    const fresh = startOver(s, newSave(9, MON + DAY));
    assert.deepEqual(giantOf(fresh), giantOf(s));
});

test('the server: damage of several players adds up on one bar; a guest cannot swing; four swings a day is one too many', async (t) => {
    on(t);
    const w = world();
    for (const u of ['ana', 'ben']) await w.join(u);
    const first = await w.look('ana', MON + 2000);
    assert.deepEqual([first.hp, first.dealt, first.fell, first.players], [giantHp(0), 0, false, 0]);
    let ana = 0, ben = 0;
    for (let i = 0; i < T.giant.swings; i++) {
        const a = await w.swing('ana', MON + 3000 + i * 100);
        assert.ok(!a.results[0].error, a.results[0].error);
        ana += a.results[0].result.dealt;
        const b = await w.swing('ben', MON + 3050 + i * 100);
        ben += b.results[0].result.dealt;
        assert.equal(b.results[0].result.total, ana + ben, 'the bar holds everybody\'s');
    }
    assert.ok(ana > 0 && ben > 0);
    const extra = await w.swing('ana', MON + 9000);
    assert.match(extra.results[0].error, /No swings left today/);
    const seen = await w.look('ben', MON + 60000);
    assert.deepEqual([seen.dealt, seen.players, seen.mine], [ana + ben, 2, ben]);
    assert.deepEqual(seen.top.map((x) => x.me), ana >= ben ? [false, true] : [true, false], 'the most first, mine marked, no account named');
    assert.ok(seen.top.every((x) => !('user' in x)));
    await w.join('cy');
    const guest = await w.send('cy', [{ type: 'giantHit' }], MON + 9500, false);
    assert.match(guest.body.results[0].error, /email/);
    assert.equal(w.data().giant[WEEK].by.ana.n, ana);
});

test('the server: the swing that fells it pays its player at once; the others by letter as they come, once; too small a share gets nothing', async (t) => {
    on(t, { hpPerPlayer: 600, leastPlayers: 1, minShare: 0.05 });
    const w = world();
    for (const u of ['ana', 'ben', 'cy']) await w.join(u);
    // cy takes a sliver: a swing at a bar with nearly all its health gone (set by hand)
    let a = await w.swing('ana', MON + 2000);
    const v = structuredClone(w.data());
    v.giant[WEEK].by.cy = { name: 'Cy', n: 1, swings: 1 };
    v.giant[WEEK].dealt += 1;
    v.saves.cy.data.giant = { week: WEEK, dealt: 1, day: '2026-12-21', n: 1, done: [], lookAt: MON + 2000 };
    w.store.set(v);
    let fell = a.results[0].result.fell;
    let who = 'ben', at = MON + 3000;
    for (let tries = 0; !fell; tries++) {
        assert.ok(tries < 40 && at < MON + 6 * DAY, 'it falls within the week');
        const r = await w.swing(who, at);
        if (r.results[0].error) { who = who === 'ben' ? 'ana' : 'ben'; at += DAY; continue; }
        fell = r.results[0].result.fell;
        if (fell) a = r;
        else at += 100;
    }
    const feller = who;
    const other = feller === 'ben' ? 'ana' : 'ben';
    const paid = a.save.letters.filter((l) => l.kind === 'giantWon');
    assert.equal(paid.length, 1, 'the feller is paid in the same answer');
    const g = w.data().giant[WEEK];
    assert.equal(g.dealt, g.hp, 'all of it, no more');
    const share = shareOf(g.by[feller].n, g.hp);
    assert.deepEqual([paid[0].week, paid[0].held, paid[0].coins], [WEEK, true, giantLoot(share).coins]);
    // after it fell: no more swings this week
    const late = await w.swing(other, at + 1000);
    assert.match(late.results[0].error, /down this week/);
    // the other: paid when they come (at once with giantClaim, the page having seen it fall; or after checkMs)
    const back = (await w.send(other, [{ type: 'giantClaim' }], at + 60000)).body;
    assert.equal(back.save.letters.filter((l) => l.kind === 'giantWon').length, 1);
    const again = (await w.send(other, [{ type: 'giantClaim' }], at + 60000 + T.giant.checkMs * 2)).body;
    assert.equal(again.save.letters.filter((l) => l.kind === 'giantWon').length, 1, 'paid once');
    // cy: under the least share, settled with nothing
    const cy = (await w.send('cy', [], at + T.giant.checkMs * 3)).body.save;
    assert.equal(cy.letters.filter((l) => l.kind === 'giantWon').length, 0);
    assert.ok(cy.giant.done.includes(WEEK));
    // claiming the letter gives what it says
    const before = (await w.send(feller, [], at + T.giant.checkMs * 3)).body.save;
    const claim = (await w.send(feller, [{ type: 'claimLetter', at: paid[0].at, kind: 'giantWon' }], at + T.giant.checkMs * 3 + 1)).body;
    assert.equal(claim.save.coins, before.coins + paid[0].coins);
    assert.equal(claim.save.dust, before.dust + paid[0].dust);
});

test('the server: a Giant still standing at the week\'s end escapes and pays nothing; the next week has a new one, sized by the players', async (t) => {
    on(t);
    const w = world();
    for (const u of ['ana', 'ben', 'cy']) await w.join(u);
    for (const u of ['ana', 'ben', 'cy']) assert.ok(!(await w.swing(u, MON + 2000)).results[0].error);
    assert.equal(giantDue((await w.send('ana', [], MON + 3000)).body.save, MON + 3000), false, 'just looked: not again for a while');
    const next = MON + 7 * DAY + 5000;
    const s = (await w.send('ana', [], next)).body.save;
    assert.ok(s.giant.done.includes(WEEK), 'settled');
    assert.equal(s.letters.filter((l) => l.kind === 'giantWon').length, 0, 'it escaped: nothing');
    const look = await w.look('ana', next);
    assert.deepEqual([look.week, look.dealt, look.fell, look.hp], ['2026-12-28', 0, false, giantHp(3)], 'a new Giant, as big as three players');
    const r = await w.swing('ana', next + 100);
    assert.ok(!r.results[0].error, r.results[0].error);
    assert.equal(r.save.giant.week, '2026-12-28');
    assert.equal(w.data().giant[WEEK].fellAt, null);
    // the weeks kept: one older than that is gone at the next hit
    const far = MON + 7 * DAY * (T.giant.weeksKept + 1);
    await w.swing('ben', far);
    assert.equal(w.data().giant[WEEK], undefined);
});

test('the stats page\u2019s drop tables have the Giant\u2019s loot, by share, from the game\u2019s own rule', async () => {
    const { SOURCES, labelOf } = await import('../admin/drops.js');
    const src = SOURCES.find((x) => x.id === 'giant');
    assert.ok(src && src.exact, 'a table read straight from the numbers');
    assert.deepEqual(src.opts.share.map(([v]) => v), [...T.giant.bands.map((b) => b.from), 1]);
    for (const [share] of src.opts.share) {
        const loot = giantLoot(share), rows = src.exact({ share }).filter((r) => !r.key.startsWith('card:'));
        assert.deepEqual(rows.map((r) => [r.key, r.pct, r.avg]), [['coins', 100, loot.coins], ['dust', 100, loot.dust], ...Object.entries(loot.packs).map(([id, n]) => [`pack:${id}`, 100, n])]);
        assert.ok(src.exact({ share, top: 'yes' }).every((r) => labelOf(r.key).label && !/undefined/.test(labelOf(r.key).label)));
    }
    // (20%: 1,500 coins, 100 Stardust, an Epic Pack and a Mutated Advanced Pack, at these numbers)
    assert.deepEqual(src.exact({ share: 0.2 }).filter((r) => !r.key.startsWith('card:')).map((r) => [r.key, r.avg]), [['coins', 300 + 6000 * 0.2], ['dust', 20 + 400 * 0.2], ['pack:epic', 1], ['pack:mutated_advanced', 1]]);
    // and the relics on top (js/game/giantrelics.js): 1 in 2 for the top hitter, 1 in 6 from 8%, none below it
    const exactly = (o) => src.exact(o).filter((r) => r.key.startsWith('card:'));
    const relics = (o) => Object.fromEntries(exactly(o).map((r) => [r.key.slice(5), Math.round(r.pct * 100) / 100]));
    assert.deepEqual(relics({ share: 0.2, top: 'yes' }), { bramble_beard: 8.75, war_horn: 8.75, quake_drum: 8.75, giant_toenail: 8.75, giant_tooth: 4.17, moss_heart: 4.17, earthshaker_club: 4.17, giants_crown: 2.5 });
    assert.ok(Math.abs(exactly({ share: 0.2 }).reduce((a, r) => a + r.pct, 0) - 100 / 6) < 1e-9, '1 in 6 in all');
    assert.deepEqual(relics({ share: 0.05 }), {}, 'under 8%: none');
});
