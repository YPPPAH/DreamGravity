// Town projects (js/game/town.js, js/game/ops.js townGive/townMarks, server/play.js): one shared order a week.
import test from 'node:test';
import assert from 'node:assert/strict';
import { T } from '../js/data/tuning.js';
import { playerXpFor, unlockLevel } from '../js/game/player.js';
import { CARDS } from '../js/data/cards.js';
import { townOrder, projectOf, townState, marksOf, piecePay, pointsOf, weekKey, townDue, rowId } from '../js/game/town.js';
import { newSave, migrate, startOver } from '../js/game/save.js';
import { applyOp } from '../js/game/ops.js';
import { play } from '../server/play.js';
import { memoryDb } from '../server/memory-db.js';
import { setLiveOff } from '../js/data/features.js';

const DAY = 86400000;
const T0 = Date.UTC(2026, 11, 21, 10);              // a Monday, 10:00 UTC
const ctxAt = (now) => ({ now, dateKey: new Date(now).toISOString().slice(0, 10) });
const WEEK = weekKey(T0);
const ORDER = townOrder(WEEK);
const caps = Object.fromEntries(ORDER.rows.map((r) => [r.id, r.need]));

function server() {
    let value = null;
    const store = { get: () => value, set: (v) => { value = structuredClone(v); } };
    const db = memoryDb(store);
    let seeds = 300;
    const send = (user, ops, now, verified = true) => play({ user, verified, ops, db, now, seed: () => seeds++ });
    /** Makes a player with `stacks` of materials (at the level that opens the town's projects: 4, since 0.48.27). */
    async function player(user, stacks, now = T0) {
        await send(user, [], now);
        const v = structuredClone(store.get());
        Object.assign(v.saves[user].data.stacks, stacks);
        v.saves[user].data.player.xp = playerXpFor(unlockLevel('town'));
        store.set(v);
    }
    const saveOf = (user) => store.get().saves[user].data;
    return { db, send, player, saveOf, store };
}
const lots = (n) => Object.fromEntries(ORDER.rows.map((r) => [r.id, n]));

test('the week\'s order: the same for everybody, one project in turn, rows sized by rarity', () => {
    assert.deepEqual(townOrder(WEEK), ORDER);
    assert.equal(ORDER.rows.length, 4);
    for (const r of ORDER.rows) {
        assert.ok(CARDS[r.id] && CARDS[r.id].kind === 'material', r.id);
        assert.equal(r.need, Math.round(T.town.rowWorth[CARDS[r.id].rarity] / T.market.material[CARDS[r.id].rarity]));
    }
    // three weeks in a row: three projects, then the first again
    const ids = [0, 1, 2, 3].map((k) => projectOf(weekKey(T0 + k * 7 * DAY)).id);
    assert.equal(new Set(ids.slice(0, 3)).size, 3);
    assert.equal(ids[3], ids[0]);
    // every material a project may ask for is a card, and none is asked twice in one order
    for (const p of T.town.projects) for (const list of p.rows) for (const x of list) assert.ok(CARDS[rowId(x)], rowId(x));
    assert.equal(new Set(ORDER.rows.map((r) => r.id)).size, ORDER.rows.length);
});

test('giving takes the pieces and pays for each; a page cannot say what was taken', () => {
    const s = newSave(1, T0);
    const [a, b] = ORDER.rows;
    s.stacks[a.id] = 10;
    s.stacks[b.id] = 3;
    // (from the level that opens the town's projects: 4, since 0.48.27)
    assert.throws(() => applyOp(s, { type: 'townGive', items: { [a.id]: 4 } }, ctxAt(T0)), /Town projects open at level 4/);
    s.player.xp = playerXpFor(unlockLevel('town'));
    const coins = s.coins;
    // (the check alone, as the server makes it before it asks the counts: nothing changes)
    const dry = applyOp(s, { type: 'townGive', items: { [a.id]: 4, [b.id]: 3 } }, ctxAt(T0));
    assert.deepEqual(dry.result.asked, { [a.id]: 4, [b.id]: 3 });
    assert.equal(dry.save.stacks[a.id], 10);
    // the counts took all of a's and 2 of b's (its row had only 2 left)
    const out = applyOp(s, { type: 'townGive', items: { [a.id]: 4, [b.id]: 3 }, used: { [a.id]: 4, [b.id]: 2 } }, ctxAt(T0));
    assert.equal(out.save.stacks[a.id], 6);
    assert.equal(out.save.stacks[b.id], 1);
    assert.equal(out.save.coins - coins, 4 * piecePay(a.id) + 2 * piecePay(b.id));
    assert.equal(out.save.town.pts, 4 * pointsOf(a.id) + 2 * pointsOf(b.id));
    assert.equal(out.save.town.week, WEEK);
    // more than is held, things the order does not ask for, odd numbers: refused
    assert.throws(() => applyOp(s, { type: 'townGive', items: { [a.id]: 11 } }, ctxAt(T0)), /You have 10/);
    assert.throws(() => applyOp(s, { type: 'townGive', items: { ember_fox: 1 } }, ctxAt(T0)), /does not need/);
    assert.throws(() => applyOp(s, { type: 'townGive', items: { [a.id]: 1.5 } }, ctxAt(T0)), /not a number/);
    assert.throws(() => applyOp(s, { type: 'townGive', items: { [a.id]: 4 }, used: {} }, ctxAt(T0)), /all it needs/);
    // switched off by the owner: refused
    setLiveOff(['town']);
    try { assert.throws(() => applyOp(s, { type: 'townGive', items: { [a.id]: 1 } }, ctxAt(T0)), /unavailable/); } finally { setLiveOff([]); }
});

test('the counts add up across players, a full row takes no more, and the plaque names the top givers', async () => {
    const { send, player, saveOf } = server();
    const [a, b] = ORDER.rows;
    await player('ana', { [a.id]: 500, [b.id]: 5 });
    await player('ben', { [a.id]: 500 });
    const r1 = await send('ana', [{ type: 'townGive', items: { [a.id]: 40, [b.id]: 5 } }], T0 + 1000);
    assert.equal(r1.body.results[0].error, undefined);
    // (what the page says was taken is not listened to: the counts say)
    const r2 = await send('ben', [{ type: 'townGive', items: { [a.id]: 30 }, used: { [a.id]: 400 }, pts: 9999 }], T0 + 2000);
    assert.equal(saveOf('ben').stacks[a.id], 470);
    assert.equal(saveOf('ben').town.pts, 30 * pointsOf(a.id));
    const town = r2.body.results[0].result.town;
    assert.equal(town.rows.find((r) => r.id === a.id).got, 70);
    assert.equal(town.rows.find((r) => r.id === a.id).mine, 30);
    assert.equal(town.rows.find((r) => r.id === b.id).got, 5);
    // ben asks for more than the row still wants: only what it wants is taken (and paid)
    const left = a.need - 70;
    const before = saveOf('ben').stacks[a.id];
    const r3 = await send('ben', [{ type: 'townGive', items: { [a.id]: left + 50 } }], T0 + 3000);
    assert.deepEqual(r3.body.results[0].result.used, { [a.id]: left });
    assert.equal(before - saveOf('ben').stacks[a.id], left);
    const r4 = await send('ana', [{ type: 'townGive', items: { [a.id]: 1 } }], T0 + 4000);
    assert.match(r4.body.results[0].error, /all it needs/);
    assert.equal(saveOf('ana').stacks[a.id], 460, 'a refused gift takes nothing');
    // what everybody sees
    const look = (await send('cy', [{ type: 'townLook' }], T0 + 5000)).body.results[0].result;
    assert.equal(look.project, ORDER.project);
    assert.equal(look.rows.find((r) => r.id === a.id).got, a.need);
    assert.deepEqual(look.top.map((x) => x.pts), [(30 + left) * pointsOf(a.id), 40 * pointsOf(a.id) + 5 * pointsOf(b.id)].sort((x, y) => y - x));
    assert.equal(look.top.some((x) => x.me), false, 'cy gave nothing');
    assert.equal(look.givers, 2);
    assert.ok(!JSON.stringify(look).includes('"ana"') && !JSON.stringify(look).includes('"ben"'), 'no player\'s id is told');
});

test('the marks pay once: the giver who reached one at once, the others who gave enough by letter, those who gave too little nothing', async () => {
    const { send, player, saveOf } = server();
    await player('ana', lots(1000));
    await player('ben', lots(1000));
    await player('cy', lots(1000));
    const [a] = ORDER.rows;
    // ben gives enough to share the marks; cy gives too little
    await send('ben', [{ type: 'townGive', items: { [a.id]: T.town.least } }], T0 + 1000);
    await send('cy', [{ type: 'townGive', items: { [a.id]: 1 } }], T0 + 1500);
    // ana fills the whole order: all three marks, paid to her at once
    const coins = saveOf('ana').coins;
    const r = await send('ana', [{ type: 'townGive', items: Object.fromEntries(ORDER.rows.map((x) => [x.id, x.need])) }], T0 + 2000);
    const res = r.body.results[0].result;
    assert.deepEqual(res.marks.map((m) => m.mark), ['bronze', 'silver', 'gold']);
    assert.equal(res.town.reached, 3);
    const pieces = Object.entries(res.used).reduce((x, [id, n]) => x + n * piecePay(id), 0);
    assert.equal(saveOf('ana').coins - coins, pieces + T.town.marks.reduce((x, m) => x + m.coins, 0));
    assert.equal(saveOf('ana').packs.epic, 1);
    // ben, back within the check's wait: nothing looked for yet
    await send('ben', [], T0 + 3000);
    assert.equal(saveOf('ben').letters.filter((l) => l.kind === 'townMark').length, 0);
    // ... and after it: one letter a mark, each claimed on its own
    await send('ben', [], T0 + 1000 + T.town.checkMs + 1);
    const letters = saveOf('ben').letters.filter((l) => l.kind === 'townMark');
    assert.deepEqual(letters.map((l) => l.board), ['bronze', 'silver', 'gold']);
    assert.ok(letters.every((l) => l.held && l.week === WEEK));
    const c0 = saveOf('ben').coins;
    await send('ben', [{ type: 'claimLetter', at: letters[0].at, kind: 'townMark', board: 'bronze' }], T0 + 1000 + T.town.checkMs + 2);
    assert.equal(saveOf('ben').coins - c0, T.town.marks[0].coins);
    assert.equal(saveOf('ben').letters.filter((l) => l.kind === 'townMark' && l.held).length, 2);
    // never twice: another look later pays nothing more
    await send('ben', [], T0 + 1000 + 3 * T.town.checkMs);
    assert.equal(saveOf('ben').letters.filter((l) => l.kind === 'townMark').length, 3);
    assert.equal(townDue(saveOf('ben'), T0 + 1000 + 4 * T.town.checkMs), false, 'all its marks are paid: nothing more is asked');
    // cy gave too little: no letter
    await send('cy', [], T0 + 1000 + T.town.checkMs + 1);
    assert.equal(saveOf('cy').letters.filter((l) => l.kind === 'townMark').length, 0);
    // a page cannot pay itself a mark
    const forged = await send('cy', [{ type: 'townMarks', week: WEEK, reached: 3, pts: 999 }], T0 + 1000 + T.town.checkMs + 2);
    assert.ok(forged.body.results[0].error);
});

test('the week rolls over: a new project with empty counts; the week before\'s marks reach those away by letter, once', async () => {
    const { send, player, saveOf } = server();
    await player('ana', lots(1000));
    await player('ben', lots(1000));
    const [a, b] = ORDER.rows;
    // ben gives enough to share; ana then reaches bronze, and he does not come back that week
    const enough = Math.ceil(T.town.least / pointsOf(a.id));
    assert.ok(enough < a.need, 'his share fits in the first row');
    await send('ben', [{ type: 'townGive', items: { [a.id]: enough } }], T0 + 1000);
    const bronze = Math.ceil(T.town.marks[0].at / 100 * ORDER.rows.reduce((x, r) => x + r.need * T.market.material[CARDS[r.id].rarity], 0) / T.market.material[CARDS[b.id].rarity]);
    const r = await send('ana', [{ type: 'townGive', items: { [b.id]: Math.min(b.need, bronze), [a.id]: a.need - enough } }], T0 + 2000);
    assert.equal(r.body.results[0].result.town.reached >= 1, true);
    const next = T0 + 7 * DAY + 1000;
    // the next week: another project, nothing given to it yet
    const look = (await send('ana', [{ type: 'townLook' }], next)).body.results[0].result;
    assert.notEqual(look.project, ORDER.project);
    assert.equal(look.week, weekKey(next));
    assert.ok(look.rows.every((x) => x.got === 0));
    assert.equal(look.reached, 0);
    // ben comes back: the week before's marks by letter, and it is closed
    await send('ben', [], next);
    const marks = r.body.results[0].result.town.reached;
    assert.equal(saveOf('ben').letters.filter((l) => l.kind === 'townMark').length, marks);
    assert.equal(saveOf('ben').town.closed, true);
    await send('ben', [], next + T.town.checkMs + 1);
    assert.equal(saveOf('ben').letters.filter((l) => l.kind === 'townMark').length, marks, 'not twice');
    // what he gives now counts for the new week only
    const nextOrder = townOrder(weekKey(next));
    await player('ben', { [nextOrder.rows[0].id]: 50 }, next);
    const g = await send('ben', [{ type: 'townGive', items: { [nextOrder.rows[0].id]: 5 } }], next + 2000);
    assert.equal(g.body.results[0].error, undefined);
    assert.deepEqual([saveOf('ben').town.week, saveOf('ben').town.paid, saveOf('ben').town.closed], [weekKey(next), 0, false]);
});

test('a save keeps its town part, and starting over keeps the marks paid', () => {
    const s = newSave(1, T0);
    s.town = { week: WEEK, pts: 30, paid: 2, at: T0, closed: false, junk: 1 };
    s.letters = [{ at: T0, kind: 'townMark', board: 'bronze', week: WEEK, coins: 1000, packs: {}, dust: 0, read: false, held: true }];
    const m = migrate(JSON.parse(JSON.stringify(s)));
    assert.deepEqual(m.town, { week: WEEK, pts: 30, paid: 2, at: T0, closed: false });
    assert.equal(m.letters[0].held, true, 'its letter still holds its prize');
    const bad = newSave(1, T0);
    bad.town = { week: 'soon', pts: -3 };
    assert.equal('town' in migrate(JSON.parse(JSON.stringify(bad))), false);
    const again = startOver(m, newSave(2, T0 + 1000));
    assert.deepEqual(again.town, m.town);
    // the order's marks, as the rules count them
    assert.equal(marksOf(ORDER, {}), 0);
    assert.equal(marksOf(ORDER, caps), T.town.marks.length);
    assert.equal(townState(WEEK, [['u', 'Ana', ORDER.rows[0].id, 3], ['u', 'Ana', 'ember_fox', 9]], 'u').mine, 3 * pointsOf(ORDER.rows[0].id), 'what the order does not ask for counts nothing');
});
