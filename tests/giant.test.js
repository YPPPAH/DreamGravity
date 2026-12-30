// The Giant (js/game/giant.js): a boss everybody wears down with a few server-played swings a day; felled, the next comes a
// day later, its health to last about a week at the pace the last one fell.
import test from 'node:test';
import assert from 'node:assert/strict';
import { T } from '../js/data/tuning.js';
import { setFeature, featureOn, STARTS_OFF } from '../js/data/features.js';
import { giantFight, giantUnit, giantLoot, giantOf, giantDue, swingsLeft, oldestWeek, shareOf, giantLife, nextHp, bornOf, dayKeyOf, startHp } from '../js/game/giant.js';
import { applyOp, giantSquad } from '../js/game/ops.js';
import { newSave, startOver } from '../js/game/save.js';
import { playerXpFor, unlockLevel } from '../js/game/player.js';
import { wildUnit } from '../js/game/cards.js';
import { play, forgetGiant } from '../server/play.js';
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
    s.player = { ...s.player, xp: playerXpFor(unlockLevel('hollow')) };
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

test('loot by share, nothing under the least share', () => {
    assert.equal(giantLoot(T.giant.minShare / 2), null);
    const small = giantLoot(T.giant.minShare), big = giantLoot(0.5);
    assert.deepEqual(small.packs, T.giant.bands[0].packs);
    assert.deepEqual(big.packs, T.giant.bands.at(-1).packs);
    assert.ok(big.coins > small.coins && big.dust > small.dust, 'more for more');
    assert.equal(shareOf(50, 100), 0.5);
    assert.equal(shareOf(500, 100), 1);
    assert.equal(oldestWeek(WEEK), new Date(MON - (T.giant.weeksKept - 1) * 7 * DAY).toISOString().slice(0, 10));
});

test('one Giant at a time: it stands till it falls, the next comes a day after, its health to last a week at the last one\'s pace, moderately', () => {
    const H = 3600 * 1000;
    // (the owner's ask, 2026-12-28: not locked till Monday; a day after it falls; sized to last a week; no big jumps)
    assert.deepEqual([T.giant.rest, T.giant.lasts, T.giant.grow, T.giant.shrink, T.giant.least], [24 * H, 7, 1.25, 0.8, 30000]);
    // none yet: the first comes the day it is first asked for, a week of every swing of about 2,5 players (the owner's word,
    // 2026-12-28) at 3,000 a swing
    assert.deepEqual([T.giant.start, T.giant.swing, startHp()], [2.5, 3000, 157500]);
    assert.deepEqual(giantLife([], MON + 5 * H), { week: WEEK, hp: 157500, dealt: 0, fellAt: null, next: null, born: MON });
    // standing: as the database has it, however long
    const stands = { week: WEEK, hp: 40000, dealt: 1000, fellAt: null };
    assert.deepEqual(giantLife([stands], MON + 30 * DAY), { ...stands, next: null, born: MON, prev: null });
    // felled on day 3: down for a day, then a new one, on the day it comes
    const fell = MON + 3 * DAY + 6 * H;
    const down = { week: WEEK, hp: 40000, dealt: 40000, fellAt: fell };
    assert.deepEqual(giantLife([down], fell + H), { ...down, next: fell + 24 * H, born: MON, prev: null });
    const next = giantLife([down], fell + 24 * H);
    assert.deepEqual([next.week, next.dealt, next.fellAt, next.born], [dayKeyOf(fell + 24 * H), 0, null, fell + 24 * H]);
    assert.equal(next.week, '2026-12-25');
    // its health: felled in 3 days 6 hours, it would have lasted a week at 40,000 x 7 / 3.25 = 86,154: a quarter more at most
    assert.equal(next.hp, 50000);
    // a Giant that took 8 days: 40,000 x 7 / 8 = 35,000, within a fifth less
    assert.equal(nextHp({ week: WEEK, hp: 40000, fellAt: MON + 8 * DAY }, null), 35000);
    // much slower: a fifth less at most; never under the least
    assert.equal(nextHp({ week: WEEK, hp: 40000, fellAt: MON + 30 * DAY }, null), 32000);
    assert.equal(nextHp({ week: WEEK, hp: 31000, fellAt: MON + 30 * DAY }, null), T.giant.least);
    // just right: a week, the same again
    assert.equal(nextHp({ week: WEEK, hp: 40000, fellAt: MON + 7 * DAY }, null), 40000);
    // one that came after another fell: counted from when it came (that fall and the day's rest), not its day's start
    const first = { week: WEEK, hp: 40000, dealt: 40000, fellAt: MON + 2 * DAY + 18 * H };
    const second = { week: '2026-12-24', hp: 50000, dealt: 50000, fellAt: MON + 10 * DAY + 18 * H };
    assert.equal(bornOf(second, first), MON + 3 * DAY + 18 * H);
    assert.equal(nextHp(second, first), 50000, 'stood 7 days: the same health');
    assert.equal(giantLife([second, first], MON + 12 * DAY).hp, 50000);
    // felled in its first minutes: counted as an hour, and a quarter more
    assert.equal(nextHp({ week: WEEK, hp: 30000, fellAt: MON + 60 * 1000 }, null), 37500);
    // from the weekly Giants before (a Monday each): counted from its Monday
    assert.equal(bornOf({ week: '2026-12-28' }, { week: '2026-12-21', fellAt: MON + 2 * DAY }), MON + 7 * DAY);
    // rows not of a Giant are left out
    assert.equal(giantLife([{ week: 'monday', hp: 1, dealt: 0, fellAt: null }], MON).hp, startHp());
    // after one of the weekly Giants (felled in a day: 30,000), the next starts afresh, not a quarter more of it
    const weekly = { week: WEEK, hp: 30000, dealt: 30000, fellAt: MON + DAY, weekly: true };
    assert.equal(giantLife([weekly], MON + 3 * DAY).hp, startHp());
    assert.equal(giantLife([{ ...weekly, weekly: false }], MON + 3 * DAY).hp, 37500);
});

test('the move: only the server swings; switched off, closed below the Hollow\'s level, or with no squad, none', (t) => {
    const s = ready();
    const hit = { week: WEEK, left: 1000, used: 10, total: 10, hp: 1000, fell: false };
    on(t);
    setFeature('giant', false);                         // (shut in code, as it was while it was built)
    assert.throws(() => applyOp(s, { type: 'giantHit', hit }, ctxAt(MON)), /not open yet/, 'switched off while it is built');
    setFeature('giant', true);
    assert.throws(() => applyOp(s, { type: 'giantHit' }, ctxAt(MON)), /Only the server/);
    assert.throws(() => applyOp(s, { type: 'giantHit', hit: { ...hit, week: 'monday' } }, ctxAt(MON)), /Only the server/);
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
    assert.deepEqual([first.hp, first.dealt, first.fell, first.players, first.week], [startHp(), 0, false, 0, WEEK]);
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
    on(t, { least: 600, start: 0, minShare: 0.05 });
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
    // after it fell: no more swings till the next comes, a day later
    const late = await w.swing(other, at + 1000);
    assert.match(late.results[0].error, /The Giant is down\. A new one comes a day after it falls\./);
    const seenDown = await w.look(other, at + 2000);
    assert.deepEqual([seenDown.fell, seenDown.week, seenDown.next], [true, WEEK, g.fellAt + T.giant.rest]);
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

test('the server: felled, the next comes a day later, sized by how fast the last one fell; settled before swinging at it', async (t) => {
    on(t, { least: 600, start: 0, minShare: 0.05 });
    const w = world();
    for (const u of ['ana', 'ben', 'cy']) await w.join(u);
    // cy swings once at the first, then ana and ben fell it (its health set by hand to what is left plus one)
    assert.ok(!(await w.swing('cy', MON + 2000)).results[0].error);
    const v = structuredClone(w.data());
    v.giant[WEEK].hp = v.giant[WEEK].dealt + 1;
    w.store.set(v);
    const fellAt = MON + 3 * DAY;
    const felled = await w.swing('ana', fellAt);
    assert.equal(felled.results[0].result.fell, true);
    const hp = w.data().giant[WEEK].hp;
    // a day's rest: no swing, no catapult
    assert.match((await w.swing('ben', fellAt + 23 * 3600 * 1000)).results[0].error, /is down/);
    // then a new one, on the day it came, sized to last a week at the pace the last fell (it stood 3 days: more health,
    // a quarter at most), the catapult new too
    const back = fellAt + T.giant.rest;
    const look = await w.look('ben', back + 1000);
    const week = dayKeyOf(back);
    assert.deepEqual([look.week, look.dealt, look.fell, look.next, look.hp], [week, 0, false, null, Math.max(T.giant.least, Math.floor(hp * T.giant.grow))]);
    assert.equal(look.hp, nextHp({ week: WEEK, hp, fellAt }, null));
    assert.equal(look.catapult.pct, 0);
    // cy had not come since: swinging at the new one, the first is settled first (a sliver: nothing), then the swing
    const cy = await w.swing('cy', back + 2000);
    assert.ok(!cy.results[0].error, cy.results[0].error);
    assert.ok(cy.save.giant.done.includes(WEEK), 'the first settled');
    assert.deepEqual([cy.save.giant.week, cy.results[0].result.week], [week, week]);
    assert.equal(w.data().giant[week].hp, look.hp);
    // the database keeps the Giants of the last weeks only: one far older is gone at the next hit
    const v2 = structuredClone(w.data());
    v2.giant['2026-10-05'] = { hp: 600, dealt: 600, fellAt: Date.parse('2026-10-06T00:00:00Z'), by: {} };
    w.store.set(v2);
    assert.ok(!(await w.swing('ben', back + 3000)).results[0].error);
    assert.equal(w.data().giant['2026-10-05'], undefined);
    assert.ok(w.data().giant[WEEK], 'the last one kept');
});

test('the server: from the weekly Giants before, one that still stands comes on as the one standing; one left behind by a newer escaped', async (t) => {
    on(t);
    const w = world();
    for (const u of ['ana', 'ben']) await w.join(u);
    // the week of 2026-12-14's Giant was never felled, and a new one came on the 21st (the weekly rule): ana swung at the old
    const v = structuredClone(w.data());
    v.giant = { '2026-12-14': { hp: 30000, dealt: 900, fellAt: null, by: { ana: { name: 'Ana', n: 900, swings: 1, at: MON - 5 * DAY } } },
        [WEEK]: { hp: 30000, dealt: 500, fellAt: null, by: { ben: { name: 'Ben', n: 500, swings: 1, at: MON + 1000 } } } };
    v.saves.ana.data.giant = { week: '2026-12-14', dealt: 900, day: '2026-12-16', n: 1, done: [], lookAt: MON - 5 * DAY };
    w.store.set(v);
    const ana = (await w.send('ana', [], MON + 2 * DAY)).body.save;
    assert.ok(ana.giant.done.includes('2026-12-14'), 'escaped: settled with nothing');
    assert.equal(ana.letters.filter((l) => l.kind === 'giantWon').length, 0);
    // the 21st's stands on past its week: no Monday ends it
    const late = await w.look('ben', MON + 12 * DAY);
    assert.deepEqual([late.week, late.dealt, late.fell], [WEEK, 500, false]);
    // (the SQL marks the weekly ones as it is run: the next after one starts afresh, below)
    const vw = structuredClone(w.data());
    for (const k of Object.keys(vw.giant)) vw.giant[k].weekly = true;
    w.store.set(vw);
    // one the weekly rule let go at its week's end (settled, nothing paid) that stands again: swung at, it is theirs again
    const v2 = structuredClone(w.data());
    v2.saves.ben.data.giant = { ...giantOf(v2.saves.ben.data), week: WEEK, dealt: 500, done: [WEEK], lookAt: MON + 7 * DAY };
    w.store.set(v2);
    const r = await w.swing('ben', MON + 12 * DAY + 1000);
    assert.ok(!r.results[0].error, r.results[0].error);
    assert.ok(!r.save.giant.done.includes(WEEK), 'paid when it falls');
    // felled (its health set by hand to what is left plus one), the next comes a day later and starts afresh
    const v3 = structuredClone(w.data());
    v3.giant[WEEK].hp = v3.giant[WEEK].dealt + 1;
    w.store.set(v3);
    const fell = await w.swing('ana', MON + 12 * DAY + 2000);
    assert.equal(fell.results[0].result.fell, true);
    const next = await w.look('ben', MON + 13 * DAY + 3000);
    assert.deepEqual([next.week, next.hp, next.dealt, next.fell], [dayKeyOf(MON + 13 * DAY + 2000), startHp(), 0, false]);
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
    assert.deepEqual(relics({ share: 0.2, top: 'yes' }), { bramble_beard: 8.75, war_horn: 8.75, quake_drum: 8.75, giant_fist: 8.75, giant_tooth: 4.17, moss_heart: 4.17, earthshaker_club: 4.17, giants_crown: 2.5 });
    assert.ok(Math.abs(exactly({ share: 0.2 }).reduce((a, r) => a + r.pct, 0) - 100 / 6) < 1e-9, '1 in 6 in all');
    assert.deepEqual(relics({ share: 0.05 }), {}, 'under 8%: none');
});

test('a Giant that stood longer than the weeks kept is not deleted at the next one\'s first swing: its givers are paid (bug hunt 5, G1)', async () => {
    const w = world();
    const D0 = Date.parse('2026-12-28T00:00:00Z'), H = 3600 * 1000;
    await w.join('ana', D0 + 1000);
    await w.join('ben', D0 + 1000);
    const a = await w.swing('ana', D0 + 2000);
    await w.swing('ben', D0 + 3000);
    const week = a.results[0].result.week;
    // it stands 30 days; ben fells it (its health set to what is left and one)
    const v = structuredClone(w.data()); v.giant[week].hp = v.giant[week].dealt + 1; w.store.set(v);
    const F = D0 + 30 * DAY + 5 * H;
    forgetGiant(w.db);
    assert.equal((await w.swing('ben', F)).results[0].result.fell, true);
    // ana is away; ben swings at the next one first
    const N = F + T.giant.rest + 60 * 1000;
    forgetGiant(w.db);
    const next = (await w.swing('ben', N)).results[0].result.week;
    assert.notEqual(next, week);
    assert.deepEqual(Object.keys(w.data().giant).sort(), [week, next].sort(), 'the one before kept');
    assert.equal(oldestWeek(next, week), week);
    assert.equal(oldestWeek(next, null), oldestWeek(next));
    // ana, back: her share by letter
    const back = (await w.send('ana', [], N + 2 * H)).body.save;
    assert.equal(back.letters.filter((l) => l.kind === 'giantWon').length, 1);
});
