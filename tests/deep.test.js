// The Deep: the Cave's weekly season (js/game/deep.js; its moves in js/game/ops.js; its leaderboard in server/play.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import { T } from '../js/data/tuning.js';
import { FAMILY_OF } from '../js/data/families.js';
import { weekKey, weekEnds, weekFamily, deepEnemies, deepInfo, deepDust, deepRanks, deepRow } from '../js/game/deep.js';
import { prizeFor, packRank } from '../js/game/prizes.js';
import { newSave, migrate } from '../js/game/save.js';
import { applyOp } from '../js/game/ops.js';
import { wildUnit } from '../js/game/cards.js';
import { playerXpFor } from '../js/game/player.js';
import { replay } from '../js/game/battle.js';
import { autoAction, carefulAction } from '../js/game/ai.js';
import { BADGES } from '../js/game/sheet.js';
import { play } from '../server/play.js';
import { memoryDb } from '../server/memory-db.js';

const MON = Date.parse('2026-12-21T00:00:00Z');
const DAY = 24 * 3600 * 1000;

test('a week runs Monday to Monday (UTC); its family is the same for everybody and changes each week', () => {
    assert.equal(weekKey(MON), '2026-12-21');
    assert.equal(weekKey(MON + 7 * DAY - 1), '2026-12-21');
    assert.equal(weekKey(MON + 7 * DAY), '2026-12-28');
    assert.equal(weekKey(MON - 1), '2026-12-14');
    assert.equal(weekEnds(MON + 3 * DAY), MON + 7 * DAY);
    assert.notEqual(weekFamily('2026-12-21'), weekFamily('2026-12-28'));
});

test('a stage\'s monsters are all of the week\'s family, the same each time, stronger the deeper; every 5th a boss', () => {
    const w = '2026-12-21';
    const one = deepEnemies(w, 1);
    assert.deepEqual(one.map((u) => u.cardId), deepEnemies(w, 1).map((u) => u.cardId));
    assert.ok(one.every((u) => FAMILY_OF[u.cardId] === weekFamily(w)));
    assert.ok(deepInfo(2).mult > deepInfo(1).mult);
    // stage 1 as strong as Trail stage 10, each next one 2 Trail stages more (the owner, 2026-12-31: it was 4)
    assert.deepEqual([1, 2, 3, 11].map((n) => deepInfo(n).as), [10, 12, 14, 30]);
    const boss = deepEnemies(w, T.deep.bossEvery);
    assert.ok(!boss[0] && boss[1].elder && !boss[2]);
    assert.equal(deepDust(1), T.deep.dust);
    assert.equal(deepDust(T.deep.bossEvery), T.deep.bossDust);
});

test('deeper is ahead; at the same stage, who got there first', () => {
    const r = deepRanks([{ user: 'a', stage: 3, at: 5 }, { user: 'b', stage: 4, at: 9 }, { user: 'c', stage: 3, at: 2 }]);
    assert.deepEqual(r.map((x) => [x.user, x.k]), [['b', 1], ['c', 2], ['a', 3]]);
});

const ctxAt = (now) => ({ now, dateKey: new Date(now).toISOString().slice(0, 10) });
function ready(level = 15) {
    let s = newSave(5, MON);
    s = applyOp(s, { type: 'openPack', pack: 'starter' }, ctxAt(MON)).save;
    s = applyOp(s, { type: 'autoSquad' }, ctxAt(MON)).save;
    s.player = { ...s.player, xp: playerXpFor(level) };
    return s;
}
function win(s, now) {
    s.battle.sides[0] = ['ember_fox', 'gale_hawk', 'reef_crab'].map((id) => wildUnit(id, 40));      // (sure of the win)
    for (;;) {
        const r = replay({ ...s.battle, enemy: autoAction });
        if (r.state.winner != null) { assert.equal(r.state.winner, 0); break; }
        s = applyOp(s, { type: 'battleAction', action: carefulAction(r.state) }, ctxAt(now)).save;
    }
    return applyOp(s, { type: 'finishBattle' }, ctxAt(now));
}

test('the Deep: opens at its level; a stage won counts for the week, gives Stardust, and starts over the next week', () => {
    assert.throws(() => applyOp(ready(10), { type: 'startBattle', mode: 'deep' }, ctxAt(MON)), /opens at level/);
    let s = applyOp(ready(), { type: 'startBattle', mode: 'deep' }, ctxAt(MON + 1000)).save;
    assert.deepEqual([s.battle.mode, s.battle.stage, s.battle.week], ['deep', 1, '2026-12-21']);
    const dust = s.dust;
    let r = win(s, MON + 2000);
    assert.equal(r.result.won, true);
    assert.deepEqual([r.save.deep.week, r.save.deep.cleared, r.save.deep.at, r.save.dust - dust], ['2026-12-21', 1, MON + 2000, T.deep.dust]);
    assert.deepEqual([r.save.deep.best, r.save.deep.bestAt], [1, MON + 2000], 'the deepest ever, too');
    // the next week's stage 1 is no deeper: the deepest ever stays as it was
    const w2 = win(applyOp(r.save, { type: 'startBattle', mode: 'deep' }, ctxAt(MON + 7 * DAY)).save, MON + 7 * DAY + 500).save;
    assert.deepEqual([w2.deep.week, w2.deep.cleared, w2.deep.best, w2.deep.bestAt], ['2026-12-28', 1, 1, MON + 2000]);
    s = applyOp(r.save, { type: 'startBattle', mode: 'deep' }, ctxAt(MON + 3000)).save;
    assert.equal(s.battle.stage, 2);
    s = applyOp(s, { type: 'leaveBattle' }, ctxAt(MON + 3000)).save;
    // the next week: stage 1 again
    s = applyOp(s, { type: 'startBattle', mode: 'deep' }, ctxAt(MON + 7 * DAY)).save;
    assert.deepEqual([s.battle.stage, s.battle.week], [1, '2026-12-28']);
    // a fight begun on Sunday and won after midnight counts for nothing
    let late = applyOp(r.save, { type: 'startBattle', mode: 'deep' }, ctxAt(MON + 7 * DAY - 1000)).save;
    late = win(late, MON + 7 * DAY + 1000).save;
    assert.equal(late.deep.cleared, 1);
});

test('a prize of the Deep: a letter with Stardust and a pack, paid once, and the badges', () => {
    let s = ready();
    const r = applyOp(s, { type: 'deepPrize', week: '2026-12-14', place: 1 }, ctxAt(MON));
    s = r.save;
    assert.equal(applyOp(s, { type: 'deepPrize', week: '2026-12-14', place: 1 }, ctxAt(MON)).result.again, true);
    const has = (id) => BADGES.find((b) => b.id === id).has(s);
    assert.ok(has('deepest') && has('deep-three'));
    const dust = s.dust;
    const claimed = applyOp(s, { type: 'claimLetter' }, ctxAt(MON));
    assert.equal(claimed.save.dust - dust, T.deep.prizes[0].dust, 'not known how many played: in full');
    const [pack] = Object.keys(r.result.packs);
    assert.equal(claimed.save.packs[pack], (s.packs[pack] || 0) + 1);
});

test('the leaderboard: confirmed players of the week, deepest first; the next week pays the first three', async () => {
    let value = null;
    const store = { get: () => value, set: (v) => { value = structuredClone(v); } };
    const db = memoryDb(store);
    let seeds = 100;
    const send = (user, ops, now, verified = true) => play({ user, verified, ops, db, now, seed: () => seeds++ });
    for (const [u, stage] of [['ana', 4], ['ben', 7], ['cy', 2], ['dee', 1]]) {
        await send(u, [], MON + 1000);
        const v = structuredClone(store.get());
        v.saves[u].data.deep = { ...v.saves[u].data.deep, week: '2026-12-21', cleared: stage, at: MON + stage, boardWeek: '' };
        store.set(v);
        await send(u, [], MON + 2000, u !== 'dee');            // (dee is a guest: not on the board)
    }
    const top = (await send('ana', [{ type: 'deepLook' }], MON + 3000)).body.results[0].result;
    assert.deepEqual(top.rows.map((x) => [x.name.length > 0, x.stage, x.k, x.me]), [[true, 7, 1, false], [true, 4, 2, true], [true, 2, 3, false]]);
    assert.equal(top.mine, 2);
    const next = await send('ben', [], MON + 7 * DAY + 1000);
    const letter = next.body.save.letters.find((l) => l.kind === 'deepWon');
    assert.deepEqual([letter.week, letter.place, letter.dust], ['2026-12-21', 1, Math.ceil(T.deep.prizes[0].dust / 2)], 'three on the board: a quiet week, half');
    assert.deepEqual(letter.packs, prizeFor('weekly', 'deep', '2026-12-21', 1, 3, T.deep.prizes[0]).packs);
    assert.equal(next.body.save.deep.first, true);
    const again = await send('ben', [], MON + 7 * DAY + 5000);
    assert.equal(again.body.save.letters.filter((l) => l.kind === 'deepWon').length, 1, 'paid once');
    const cy = await send('cy', [], MON + 8 * DAY);
    assert.equal(cy.body.save.letters.find((l) => l.kind === 'deepWon')?.place, 3);
    // all time: last week's deepest stays when the week starts over; a week deeper than ever moves a player up
    const fresh = (await send('ana', [{ type: 'deepLook' }], MON + 8 * DAY + 1000)).body.results[0].result;
    assert.deepEqual([fresh.rows, fresh.mine], [[], null], 'the new week starts empty');
    assert.deepEqual(fresh.ever.rows.map((x) => [x.stage, x.k, x.me]), [[7, 1, false], [4, 2, true], [2, 3, false]]);
    assert.equal(fresh.ever.mine, 2);
    const v = structuredClone(store.get());
    v.saves.cy.data.deep = { ...v.saves.cy.data.deep, week: '2026-12-28', cleared: 5, at: MON + 8 * DAY + 5, boardWeek: '' };
    store.set(v);
    await send('cy', [], MON + 8 * DAY + 2000);
    const later = (await send('cy', [{ type: 'deepLook' }], MON + 8 * DAY + 3000)).body.results[0].result;
    assert.deepEqual(later.rows.map((x) => [x.stage, x.me]), [[5, true]]);
    assert.deepEqual(later.ever.rows.map((x) => [x.stage, x.me]), [[7, false], [5, true], [4, false]]);
    assert.equal(later.ever.mine, 2);
    assert.equal(later.ever.rows.length + later.rows.length, 4, 'a guest is on neither');
});

test('the deepest stage ever: kept in the save, raised only by a deeper stage; a save of before gets its last week\'s', () => {
    const s = newSave(1, MON);
    assert.deepEqual([s.deep.best, s.deep.bestAt], [0, 0]);
    const old = structuredClone(s);
    delete old.deep.best; delete old.deep.bestAt;
    old.deep = { ...old.deep, week: '2026-12-14', cleared: 9, at: 1234 };
    const m = migrate(old);
    assert.deepEqual([m.deep.best, m.deep.bestAt], [9, 1234]);
    assert.deepEqual(deepRow({ ...m, deep: { ...m.deep, week: '2026-12-21', cleared: 3, at: 99 } }, MON), { week: '2026-12-21', stage: 3, at: 99, ever: { stage: 9, at: 1234 } });
    assert.equal(deepRow(m, MON), null, 'nothing this week: not written');
});

test('prizes: drawn by rank, the same for everybody, smaller on a quiet day; a new pack joins by itself', () => {
    const a = prizeFor('daily', 'fishing.best', '2026-12-22', 1, 9, {});
    assert.deepEqual(a, prizeFor('daily', 'fishing.best', '2026-12-22', 1, 9, {}));
    const ranks = (place, of) => [...Array(200)].map((_, i) => packRank(Object.keys(prizeFor('daily', 'casino.win', `d${i}`, place, of, {}).packs)[0]));
    const avg = (xs) => xs.reduce((x, y) => x + y, 0) / xs.length;
    assert.ok(avg(ranks(1, 9)) > avg(ranks(2, 9)) && avg(ranks(2, 9)) > avg(ranks(3, 9)), 'first gets better packs');
    assert.ok(avg(ranks(1, 2)) < avg(ranks(1, 9)), 'a quiet day: smaller');
    assert.ok(ranks(1, 9).every((r) => r <= T.prizes.most), 'none of the best packs yet');
    assert.equal(prizeFor('weekly', 'deep', 'w', 1, 2, { dust: 500 }).dust, 250);
    T.packs.test_new = { name: 'New', price: null, holds: { creature: 3 }, odds: { basic: 50, uncommon: 50 } };
    try {
        const seen = new Set([...Array(400)].map((_, i) => Object.keys(prizeFor('daily', 'fishing.most', `n${i}`, 1, 9, {}).packs)[0]));
        assert.ok(seen.has('test_new'), 'a pack added to the game turns up among the prizes');
    } finally { delete T.packs.test_new; }
});
