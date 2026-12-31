// Town projects (js/game/town.js, js/game/ops.js townGive/townMarks, server/play.js): one shared order at a time, kept till
// its building is built (since 0.48.36: one a week before), the owner's pick on the stats page (server/admin.js adminTown).
import test from 'node:test';
import assert from 'node:assert/strict';
import { T } from '../js/data/tuning.js';
import { playerXpFor, unlockLevel } from '../js/game/player.js';
import { CARDS } from '../js/data/cards.js';
import { townOrder, projectOf, townState, marksOf, piecePay, pointsOf, weekKey, townDueKey, rowId, townCurrent, townKey, townPosted, isTownKey, weekPts, cleanTown } from '../js/game/town.js';
import { COUNTS } from '../js/game/bingo.js';
import { setBuilt, setTownPick, setTownBegun } from '../js/game/townbuilt.js';
import { newSave, migrate, startOver } from '../js/game/save.js';
import { applyOp } from '../js/game/ops.js';
import { play, forgetBuilt, forgetSwitches } from '../server/play.js';
import { adminTown } from '../server/admin.js';
import { memoryDb } from '../server/memory-db.js';
import { setLiveOff, offSwitch, offWords } from '../js/data/features.js';

const DAY = 86400000;
const T0 = Date.UTC(2026, 11, 21, 10);              // a Monday, 10:00 UTC
const ctxAt = (now) => ({ now, dateKey: new Date(now).toISOString().slice(0, 10) });
const KEY = 'townhall';                              // (nothing built: the first project, the lot's)
const ORDER = townOrder(KEY);
const ORDER_C = townOrder('clocktower');
const BUILT_MS = 60 * 1000;                          // (how often a server reads the buildings and the owner's pick: server/play.js)
const caps = Object.fromEntries(ORDER.rows.map((r) => [r.id, r.need]));

/** A part of a save's town (`key`: its order's). */
const partIn = (save, key = KEY) => save.town?.parts?.[key];

function server({ on = [], built = [] } = {}) {
    forgetSwitches();
    forgetBuilt();                                   // (the buildings and the pick are the module's: none, at each test's start)
    // (`on`: switches the owner switched on, such as 'buildings': then the town hall built gives the projects on its board)
    let value = on.length || built.length ? { switches: Object.fromEntries(on.map((id) => [id, { off: false, at: 0 }])), townBuilt: Object.fromEntries(built.map((id) => [id, { week: '', at: 0 }])) } : null;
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
    /** The owner, on the stats page (adminTown): { do: 'list' | 'set' | 'pick', ... } */
    const owner = async (town, now) => {
        const v = structuredClone(store.get() || {});
        if (!(v.owners || []).includes('boss')) { v.owners = [...(v.owners || []), 'boss']; store.set(v); }
        return adminTown({ user: 'boss', verified: true, town, now, db });
    };
    return { db, send, player, saveOf, store, owner };
}
const lots = (n) => Object.fromEntries(ORDER.rows.map((r) => [r.id, n]));

test('the order: the same for everybody, one project at a time in order, rows sized by rarity; the Town hall keeps the week of 21 December\'s', () => {
    assert.equal(townKey(T0), KEY);
    assert.deepEqual(townOrder(KEY), ORDER);
    assert.equal(ORDER.rows.length, 4);
    // the Town hall was that week's project, short of its last mark: its gifts were kept for it, so its rows are that week's
    assert.equal(projectOf('2026-12-21').id, 'townhall');
    assert.deepEqual(ORDER.rows, townOrder('2026-12-21').rows);
    assert.equal(ORDER.week, KEY);
    // which project the lot works on: the first not built, in order; the owner's pick while it is not built; none at the end
    const ids = T.town.projects.map((p) => p.id);
    assert.deepEqual(ids, ['townhall', 'clocktower', 'garden']);
    assert.equal(townCurrent(T0, [], null), 'townhall');
    assert.equal(townCurrent(T0, ['townhall'], null), 'clocktower');
    assert.equal(townCurrent(T0, ['clocktower'], null), 'townhall');
    assert.equal(townCurrent(T0, [], 'garden'), 'garden', 'the owner\'s pick');
    assert.equal(townCurrent(T0, ['garden'], 'garden'), 'townhall', 'a pick built: the first not built again');
    assert.equal(townCurrent(T0, ids, 'garden'), null, 'all built: the lot rests');
    assert.ok(isTownKey('garden') && isTownKey('2026-12-28') && !isTownKey('Garden') && !isTownKey('soon'));
    assert.equal(townOrder('soon').project, null, 'no such order: nothing asked');
    for (const r of ORDER.rows) {
        assert.ok(CARDS[r.id] && CARDS[r.id].kind === 'material', r.id);
        assert.equal(r.need, Math.round(T.town.rowWorth[CARDS[r.id].rarity] / T.market.material[CARDS[r.id].rarity]));
    }
    // an order of a week (before 0.48.36) still reads as it was: three weeks in a row, three projects, then the first again
    const weeks = [0, 1, 2, 3].map((k) => projectOf(weekKey(T0 + k * 7 * DAY)).id);
    assert.equal(new Set(weeks.slice(0, 3)).size, 3);
    assert.equal(weeks[3], weeks[0]);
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
    const pts = 4 * pointsOf(a.id) + 2 * pointsOf(b.id);
    assert.deepEqual(out.save.town.parts, { [KEY]: { pts, paid: 0, at: 0, closed: false } });
    // the week's points, for the bingo's town square: the week's gifts, whatever the project (an order of before: its week's)
    assert.deepEqual([out.save.town.wk, out.save.town.wkPts], [weekKey(T0), pts]);
    assert.equal(COUNTS.town.weekly(out.save, weekKey(T0)), pts);
    assert.equal(COUNTS.town.weekly(out.save, weekKey(T0 + 7 * DAY)), 0, 'the next week: none yet');
    assert.equal(weekPts({ parts: { '2026-12-28': { pts: 7 } } }, '2026-12-28'), 7);
    const next = applyOp(out.save, { type: 'townGive', items: { [a.id]: 1 }, used: { [a.id]: 1 } }, ctxAt(T0 + 7 * DAY));
    assert.deepEqual([next.save.town.wk, next.save.town.wkPts, partIn(next.save).pts], [weekKey(T0 + 7 * DAY), pointsOf(a.id), pts + pointsOf(a.id)]);
    // a project not on the lot (nor the board): refused
    assert.throws(() => applyOp(s, { type: 'townGive', project: 'garden', items: { [a.id]: 1 } }, ctxAt(T0)), /does not need that now/);
    // more than is held, things the order does not ask for, odd numbers: refused
    assert.throws(() => applyOp(s, { type: 'townGive', items: { [a.id]: 11 } }, ctxAt(T0)), /You have 10/);
    assert.throws(() => applyOp(s, { type: 'townGive', items: { ember_fox: 1 } }, ctxAt(T0)), /does not need/);
    assert.throws(() => applyOp(s, { type: 'townGive', items: { [a.id]: 1.5 } }, ctxAt(T0)), /not a number/);
    assert.throws(() => applyOp(s, { type: 'townGive', items: { [a.id]: 4 }, used: {} }, ctxAt(T0)), /all it needs/);
    // switched off by the owner: refused
    setLiveOff(['town']);
    try { assert.throws(() => applyOp(s, { type: 'townGive', items: { [a.id]: 1 } }, ctxAt(T0)), /unavailable/); } finally { setLiveOff([]); }
    // every building built: the lot rests, nothing is asked
    setBuilt(T.town.projects.map((p) => p.id));
    try { assert.throws(() => applyOp(s, { type: 'townGive', items: { [a.id]: 1 } }, ctxAt(T0)), /Every building in town is built/); } finally { setBuilt([]); }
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
    assert.equal(partIn(saveOf('ben')).pts, 30 * pointsOf(a.id));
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

test('the marks pay once: the giver who reached one at once, the others who gave enough by letter, those who gave too little nothing; the last builds it', async () => {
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
    // its last mark: the Town hall is built for good (whatever the buildings' switch), and the lot goes on to the next
    assert.deepEqual(r.body.built, ['townhall']);
    assert.equal(townKey(T0 + 2000), 'clocktower');
    // ben, back at once: its order is over, so it is looked at at once, one letter a mark, and closed
    await send('ben', [], T0 + 3000);
    const letters = saveOf('ben').letters.filter((l) => l.kind === 'townMark');
    assert.deepEqual(letters.map((l) => l.board), ['bronze', 'silver', 'gold']);
    assert.ok(letters.every((l) => l.held && l.week === KEY && l.project === 'townhall'));
    assert.deepEqual([partIn(saveOf('ben')).closed, partIn(saveOf('ben')).done], [true, true]);
    const c0 = saveOf('ben').coins;
    await send('ben', [{ type: 'claimLetter', at: letters[0].at, kind: 'townMark', board: 'bronze' }], T0 + 3001);
    assert.equal(saveOf('ben').coins - c0, T.town.marks[0].coins);
    assert.equal(saveOf('ben').letters.filter((l) => l.kind === 'townMark' && l.held).length, 2);
    // never twice: another look later pays nothing more
    await send('ben', [], T0 + 1000 + 3 * T.town.checkMs);
    assert.equal(saveOf('ben').letters.filter((l) => l.kind === 'townMark').length, 3);
    assert.equal(townDueKey(saveOf('ben').town, T0 + 1000 + 4 * T.town.checkMs), null, 'all its marks are paid: nothing more is asked');
    // cy gave too little: no letter
    await send('cy', [], T0 + 3000);
    assert.equal(saveOf('cy').letters.filter((l) => l.kind === 'townMark').length, 0);
    // a page cannot pay itself a mark
    const forged = await send('cy', [{ type: 'townMarks', week: KEY, reached: 3, pts: 999 }], T0 + 3002);
    assert.ok(forged.body.results[0].error);
    // what everybody sees now: the next project, nothing given to it yet
    const look = (await send('cy', [{ type: 'townLook' }], T0 + 4000)).body.results[0].result;
    assert.deepEqual([look.project, look.week, look.reached], ['clocktower', 'clocktower', 0]);
    assert.ok(look.rows.every((x) => x.got === 0));
});

test('a project goes on over the weeks till it is built, its givers paid as its marks come; with all built the lot rests', async () => {
    const { send, player, saveOf, owner } = server();
    await player('ana', lots(1000));
    await player('ben', lots(1000));
    const [a, b] = ORDER.rows;
    // week one: ben gives enough to share; ana reaches bronze, no more
    const enough = Math.ceil(T.town.least / pointsOf(a.id));
    assert.ok(enough < a.need, 'his share fits in the first row');
    await send('ben', [{ type: 'townGive', items: { [a.id]: enough } }], T0 + 1000);
    const worth = ORDER.rows.reduce((x, r) => x + r.need * T.market.material[CARDS[r.id].rarity], 0);
    const bronze = Math.ceil(T.town.marks[0].at / 100 * worth / T.market.material[CARDS[b.id].rarity]);
    assert.ok(bronze <= b.need, 'one row reaches bronze');
    const r = await send('ana', [{ type: 'townGive', items: { [b.id]: bronze } }], T0 + 2000);
    assert.equal(r.body.results[0].result.town.reached, 1);
    // ben, back within the check's wait: nothing looked for yet; after it, bronze by letter, and his order still open
    await send('ben', [], T0 + 3000);
    assert.equal(saveOf('ben').letters.filter((l) => l.kind === 'townMark').length, 0);
    await send('ben', [], T0 + 1000 + T.town.checkMs + 1);
    assert.deepEqual(saveOf('ben').letters.filter((l) => l.kind === 'townMark').map((l) => l.board), ['bronze']);
    assert.equal(partIn(saveOf('ben')).closed, false);
    // the next week, and the one after: the same project, what was given still counted (it was one a week before 0.48.36)
    for (const k of [1, 2]) {
        const look = (await send('ana', [{ type: 'townLook' }], T0 + k * 7 * DAY)).body.results[0].result;
        assert.deepEqual([look.project, look.week, look.reached], ['townhall', KEY, 1], `week ${k + 1}`);
        assert.equal(look.rows.find((x) => x.id === b.id).got, bronze);
        assert.equal(look.rows.find((x) => x.id === a.id).got, enough);
    }
    // ana fills the rest in the third week: built, and ben's silver and gold come by letter, the order closed
    const later = T0 + 2 * 7 * DAY + 1000;
    const rest = Object.fromEntries(ORDER.rows.map((x) => [x.id, x.need]));
    const g = await send('ana', [{ type: 'townGive', items: rest }], later);
    assert.deepEqual(g.body.results[0].result.marks.map((m) => m.mark), ['silver', 'gold'], 'bronze was paid her already');
    assert.deepEqual(g.body.built, ['townhall']);
    await send('ben', [], later + 1000);
    assert.deepEqual(saveOf('ben').letters.filter((l) => l.kind === 'townMark').map((l) => l.board), ['bronze', 'silver', 'gold']);
    assert.equal(partIn(saveOf('ben')).done, true);
    // the next project: the Clock tower, from nothing; his gift to it is counted there
    const next = townOrder('clocktower');
    await player('ben', { [next.rows[0].id]: 50 }, later + 2000);
    const n = await send('ben', [{ type: 'townGive', items: { [next.rows[0].id]: 5 } }], later + 3000);
    assert.equal(n.body.results[0].error, undefined);
    assert.deepEqual([partIn(saveOf('ben'), 'clocktower').paid, partIn(saveOf('ben'), 'clocktower').closed], [0, false]);
    assert.equal(partIn(saveOf('ben')).paid, T.town.marks.length, 'his Town hall part kept beside it');
    // the last two built (here by the owner): the lot rests, and says so
    await owner({ do: 'set', id: 'clocktower', built: true }, later + 4000);
    await owner({ do: 'set', id: 'garden', built: true }, later + 4000);
    const done = later + 4000 + BUILT_MS;
    const look = await send('ana', [{ type: 'townLook' }], done);
    assert.deepEqual(look.body.results[0].result, { now: done, rest: true });
    assert.deepEqual(look.body.built, ['clocktower', 'garden', 'townhall']);
    const give = await send('ana', [{ type: 'townGive', items: { [next.rows[0].id]: 1 } }], done + 1000);
    assert.match(give.body.results[0].error, /Every building in town is built/);
});

test('the owner puts another project on the lot: its givers keep what it paid them, and are counted in again when it comes back, nothing paid twice', async () => {
    const { send, player, saveOf, owner, store } = server();
    await player('ana', lots(1000));
    await player('ben', lots(1000));
    const [a, b] = ORDER.rows;
    // ben gives his share; ana reaches bronze
    await send('ben', [{ type: 'townGive', items: { [a.id]: Math.ceil(T.town.least / pointsOf(a.id)) } }], T0 + 1000);
    const worth = ORDER.rows.reduce((x, r) => x + r.need * T.market.material[CARDS[r.id].rarity], 0);
    await send('ana', [{ type: 'townGive', items: { [b.id]: Math.ceil(T.town.marks[0].at / 100 * worth / T.market.material[CARDS[b.id].rarity]) } }], T0 + 2000);
    // not an owner, or no such project: refused; the owner puts the Flower garden on the lot
    assert.equal((await adminTown({ user: 'ana', verified: true, town: { do: 'pick', id: 'garden' }, now: T0, db: memoryDb(store) })).status, 403);
    assert.equal((await owner({ do: 'pick', id: 'castle' }, T0 + 3000)).status, 400);
    const picked = await owner({ do: 'pick', id: 'garden' }, T0 + 3000);
    assert.deepEqual([picked.status, picked.body.pick, picked.body.built], [200, 'garden', []]);
    // within a minute the game's server has it: the lot works on the garden, every answer says so
    const at = T0 + 3000 + BUILT_MS;
    const look = await send('ana', [{ type: 'townLook' }], at);
    assert.equal(look.body.results[0].result.project, 'garden');
    assert.equal(look.body.townPick, 'garden');
    // ben, back: the Town hall's bronze by letter, his part in it closed, what it paid him kept
    await send('ben', [], at + 1000);
    assert.deepEqual(saveOf('ben').letters.filter((l) => l.kind === 'townMark').map((l) => l.board), ['bronze']);
    assert.deepEqual([partIn(saveOf('ben')).closed, partIn(saveOf('ben')).paid], [true, 1]);
    // the pick taken back: the lot is on the Town hall again, its gifts as they were
    await owner({ do: 'pick', id: '' }, at + 2000);
    const back = at + 2000 + BUILT_MS;
    const again = (await send('ana', [{ type: 'townLook' }], back)).body.results[0].result;
    assert.deepEqual([again.project, again.reached], ['townhall', 1]);
    // ben is counted in it again at his next visit, with bronze paid already
    await send('ben', [], back + 1000);
    assert.deepEqual([partIn(saveOf('ben')).closed, partIn(saveOf('ben')).paid], [false, 1]);
    // ana builds it; ben gets silver and gold, bronze not twice
    await send('ana', [{ type: 'townGive', items: Object.fromEntries(ORDER.rows.map((x) => [x.id, x.need])) }], back + 2000);
    await send('ben', [], back + 3000);
    assert.deepEqual(saveOf('ben').letters.filter((l) => l.kind === 'townMark').map((l) => l.board), ['bronze', 'silver', 'gold']);
    // the list the stats page shows. Built by its project, it is never taken down (rule 14: the owner, 2026-12-31): it is
    // locked instead, every gift to it kept
    const list = await owner({ do: 'list' }, back + 4000);
    assert.deepEqual([list.body.built.map((x) => x.id), list.body.pick, list.body.locked], [['townhall'], null, []]);
    const gifts = structuredClone(store.get().town.townhall);
    const down = await owner({ do: 'set', id: 'townhall', built: false }, back + 5000);
    assert.deepEqual([down.status, down.body.error], [400, 'A building its project finished is not taken down: lock it instead.']);
    const locked = await owner({ do: 'lock', id: 'townhall', locked: true }, back + 5000);
    assert.deepEqual([locked.status, locked.body.built.map((x) => x.id), locked.body.locked], [200, ['townhall'], ['townhall']]);
    assert.deepEqual(store.get().town.townhall, gifts, 'every gift kept');
    assert.deepEqual(store.get().townBuilt.townhall.week, list.body.built[0].week, 'still built, the week it was');
    // the game's server has it with the switches: every answer says it, and the town hall is shut while it is
    forgetSwitches();
    const told = await send('ana', [], back + 6000);
    assert.ok(told.body.off.includes('townhall') && told.body.built.includes('townhall'));
    assert.equal(offSwitch('townhall')?.name, 'The Town hall');
    assert.equal(offWords(offSwitch('townhall')), 'The Town hall is temporarily unavailable.');
    // unlocked: open again, as it was
    assert.deepEqual((await owner({ do: 'lock', id: 'townhall', locked: false }, back + 7000)).body.locked, []);
    forgetSwitches();
    assert.ok(!(await send('ana', [], back + 8000)).body.off.includes('townhall'));
    assert.equal(offSwitch('townhall'), null);
    // one built here (a test) is taken down, not locked: its project starts again from nothing, what was given to it kept on record
    await player('cy', { [ORDER_C.rows[0].id]: 50 }, back + 9000);
    await owner({ do: 'pick', id: 'clocktower' }, back + 9000);
    forgetBuilt();
    assert.equal((await send('cy', [{ type: 'townGive', items: { [ORDER_C.rows[0].id]: 5 } }], back + 10000)).body.results[0].error, undefined);
    await owner({ do: 'set', id: 'clocktower', built: true }, back + 11000);
    assert.equal((await owner({ do: 'lock', id: 'clocktower', locked: true }, back + 11000)).body.error, 'Only a building its project finished is locked.');
    const given = structuredClone(store.get().town.clocktower);
    const gone = await owner({ do: 'set', id: 'clocktower', built: false }, back + 12000);
    assert.deepEqual(gone.body.built.map((x) => x.id), ['townhall']);
    assert.equal(store.get().town.clocktower, undefined, 'no longer counted');
    assert.deepEqual(store.get().townOld, [{ week: 'clocktower', gone: back + 12000, gifts: given }], 'kept on record');
    forgetBuilt();
    const fresh = (await send('ana', [{ type: 'townLook' }], back + 13000)).body.results[0].result;
    assert.deepEqual([fresh.project, fresh.reached, fresh.givers], ['clocktower', 0, 0]);
});

test('a save keeps its town part, and starting over keeps the marks paid; a part of before 0.48.48 is read into parts, nothing lost', () => {
    const s = newSave(1, T0);
    s.town = { week: KEY, pts: 30, paid: 2, at: T0, closed: false, junk: 1, paidOf: { garden: 1, castle: 2, clocktower: 9 }, wk: '2026-12-28', wkPts: 12 };
    s.letters = [{ at: T0, kind: 'townMark', board: 'bronze', week: KEY, coins: 1000, packs: {}, dust: 0, read: false, held: true }];
    const m = migrate(JSON.parse(JSON.stringify(s)));
    // (the part it was in, and each project it left with the marks it was paid there: closed, looked at again when on the board)
    const M = T.town.marks.length;
    assert.deepEqual(m.town, { parts: { garden: { pts: 0, paid: 1, at: 0, closed: true }, clocktower: { pts: 0, paid: M, at: 0, closed: true }, [KEY]: { pts: 30, paid: 2, at: T0, closed: false } }, wk: '2026-12-28', wkPts: 12 });
    assert.deepEqual(migrate(JSON.parse(JSON.stringify(m))).town, m.town, 'read again: the same');
    // a part in the week of 21 December (the Town hall's, kept for it): in the Town hall now, open again, its marks paid kept
    const old = newSave(1, T0);
    old.town = { week: '2026-12-21', pts: 60, paid: 1, at: T0, closed: true };
    assert.deepEqual(migrate(JSON.parse(JSON.stringify(old))).town, { parts: { [KEY]: { pts: 60, paid: 1, at: T0, closed: false } } });
    // another week's stays that week's (its marks still looked for once, then closed)
    old.town = { week: '2026-12-28', pts: 60, paid: 1, at: T0, closed: false };
    assert.deepEqual(migrate(JSON.parse(JSON.stringify(old))).town, { parts: { '2026-12-28': { pts: 60, paid: 1, at: T0, closed: false } } });
    // the new shape: odd keys and numbers dropped, a project built and settled stays `done`
    assert.deepEqual(cleanTown({ parts: { garden: { pts: 5, paid: 7, at: -1, closed: 'yes', done: true }, Castle: { pts: 1 }, x: 3 }, wk: 'soon', wkPts: 4 }),
        { parts: { garden: { pts: 5, paid: M, at: 0, closed: false, done: true } } });
    assert.equal(m.letters[0].held, true, 'its letter still holds its prize');
    const bad = newSave(1, T0);
    bad.town = { week: 'soon', pts: -3 };
    assert.equal('town' in migrate(JSON.parse(JSON.stringify(bad))), false);
    const again = startOver(m, newSave(2, T0 + 1000));
    assert.deepEqual(again.town, m.town);
    // the order's marks, as the rules count them
    assert.equal(marksOf(ORDER, {}), 0);
    assert.equal(marksOf(ORDER, caps), T.town.marks.length);
    assert.equal(townState(KEY, [['u', 'Ana', ORDER.rows[0].id, 3], ['u', 'Ana', 'ember_fox', 9]], 'u').mine, 3 * pointsOf(ORDER.rows[0].id), 'what the order does not ask for counts nothing');
});

// ---- bug hunt 5 (2026-12-30)
const stock = (...keys) => Object.fromEntries(keys.flatMap((k) => townOrder(k).rows.map((r) => [r.id, 1000])));
const toBronze = (order, row) => Math.ceil(T.town.marks[0].at / 100 * order.rows.reduce((x, r) => x + r.need * T.market.material[CARDS[r.id].rarity], 0) / T.market.material[CARDS[row.id].rarity]);
const share = (row) => Math.ceil(T.town.least / pointsOf(row.id));
const townLetters = (save) => save.letters.filter((l) => l.kind === 'townMark').map((l) => `${l.board}@${l.week}`);

test('B1: a save that gave its 21 December part up for the next week\'s order (before 0.48.36) is not paid the Town hall\'s marks of that week twice', async () => {
    const { send, player, saveOf, store } = server();
    await player('ana', lots(1000));
    await player('ben', lots(1000));
    const [a, b] = ORDER.rows;
    // the week of 21 December as the old code left it: ben gave his share, ana reached bronze, ben was paid it (by letter,
    // at the look that closed his part); then he gave a few pieces to the next week's order, which took his part's place.
    // The database: that week's rows, and the same rows copied to the Town hall's own key (tools/supabase/schema.sql)
    const v = structuredClone(store.get());
    const rows = { [`ben|${a.id}`]: { name: 'ben', n: share(a) }, [`ana|${b.id}`]: { name: 'ana', n: toBronze(ORDER, b) } };
    v.town = { '2026-12-21': structuredClone(rows), townhall: structuredClone(rows), '2026-12-28': { [`ben|x`]: { name: 'ben', n: 3 } } };
    v.saves.ben.data.town = { week: '2026-12-28', pts: 3, paid: 0, at: T0 + 7 * DAY, closed: false };
    store.set(v);
    const NOW = T0 + 9 * DAY;
    // his next visit counts him in the Town hall with bronze paid already: no letter
    await send('ben', [], NOW);
    assert.deepEqual([partIn(saveOf('ben')).paid, partIn(saveOf('ben')).closed], [1, false]);
    assert.equal(partIn(saveOf('ben'), '2026-12-28').pts, 3, 'his part of that week kept');
    assert.deepEqual(townLetters(saveOf('ben')), []);
    // a gift to it: no mark paid twice
    const r = await send('ben', [{ type: 'townGive', items: { [a.id]: 1 } }], NOW + 1000);
    assert.deepEqual(r.body.results[0].result.marks, []);
    // the Town hall built by ana: ben gets silver and gold, by letter, once
    await send('ana', [{ type: 'townGive', items: Object.fromEntries(ORDER.rows.map((x) => [x.id, x.need])) }], NOW + 2000);
    await send('ben', [], NOW + 3000);
    await send('ben', [], NOW + 3000 + T.town.checkMs + 1);
    assert.deepEqual(townLetters(saveOf('ben')), ['silver@townhall', 'gold@townhall']);
    // cat gave her share that week too, then a few pieces to the next week's order, and comes back only now, the Town
    // hall built: silver and gold by letter (bronze was paid that week), once
    await player('cat', lots(0), NOW + 4000);
    const c = structuredClone(store.get());
    c.town['2026-12-21'][`cat|${a.id}`] = { name: 'cat', n: share(a) };
    c.town.townhall[`cat|${a.id}`] = { name: 'cat', n: share(a) };
    c.saves.cat.data.town = { week: '2026-12-28', pts: 3, paid: 0, at: T0 + 7 * DAY, closed: false };
    store.set(c);
    await send('cat', [], NOW + 5000);
    await send('cat', [], NOW + 6000 + T.town.checkMs);
    assert.deepEqual(townLetters(saveOf('cat')), ['silver@townhall', 'gold@townhall']);
    assert.deepEqual([partIn(saveOf('cat')).paid, partIn(saveOf('cat')).done], [T.town.marks.length, true], 'settled: never looked at again');
});

test('B2: a giver who gave a few pieces to the owner\'s pick is counted in again when the lot comes back, paid the rest once', async () => {
    const { send, player, saveOf, owner } = server();
    const G = townOrder('garden');
    await player('ana', stock(KEY, 'garden'));
    await player('ben', stock(KEY, 'garden'));
    const [a, b] = ORDER.rows;
    await send('ben', [{ type: 'townGive', items: { [a.id]: share(a) } }], T0 + 1000);
    await send('ana', [{ type: 'townGive', items: { [b.id]: toBronze(ORDER, b) } }], T0 + 2000);
    await owner({ do: 'pick', id: 'garden' }, T0 + 3000);
    const t = T0 + 3000 + BUILT_MS;
    // ben's next move: 5 pieces to the garden (the look before it settles his Town hall part: bronze)
    await send('ben', [{ type: 'townGive', items: { [G.rows[0].id]: 5 } }], t);
    assert.ok(partIn(saveOf('ben'), 'garden').pts > 0);
    assert.equal(partIn(saveOf('ben')).paid, 1);
    // ana builds the garden; the lot goes back to the Town hall by itself, and ana builds that too
    await send('ana', [{ type: 'townGive', items: Object.fromEntries(G.rows.map((x) => [x.id, x.need])) }], t + 1000);
    assert.equal((await send('ana', [{ type: 'townLook' }], t + 2000)).body.results[0].result.project, KEY);
    await send('ana', [{ type: 'townGive', items: Object.fromEntries(ORDER.rows.map((x) => [x.id, x.need])) }], t + 3000);
    // ben: counted in again, silver and gold by letter, bronze not twice; the badge
    for (const k of [1, 2, 3]) await send('ben', [], t + 3000 + k * 10 * 60000);
    assert.deepEqual(townLetters(saveOf('ben')), ['bronze@townhall', 'silver@townhall', 'gold@townhall']);
    assert.ok(saveOf('ben').badges.includes('town-gold'));
});


test('the board in the town hall: three projects at once, the begun ones first, then the owner\'s pick, then the next in line', () => {
    const was = T.town.projects;
    T.town.projects = [...was, { id: 'well', name: 'Well', rows: was[0].rows }, { id: 'bridge', name: 'Bridge', rows: was[1].rows }];
    try {
        setLiveOff([]);
        assert.equal(T.town.posted, 3);
        // before the town hall stands: the lot's one project
        assert.deepEqual(townPosted(T0, [], null, []), ['townhall']);
        assert.deepEqual(townPosted(T0, [], 'garden', ['townhall']), ['garden']);
        // the town hall built: three on its board, in the projects' order
        assert.deepEqual(townPosted(T0, ['townhall'], null, []), ['clocktower', 'garden', 'well']);
        // a project begun keeps its place; the owner's pick goes up before the next in line, never over a begun one
        assert.deepEqual(townPosted(T0, ['townhall'], null, ['bridge']), ['clocktower', 'garden', 'bridge']);
        assert.deepEqual(townPosted(T0, ['townhall'], 'bridge', []), ['clocktower', 'garden', 'bridge']);
        assert.deepEqual(townPosted(T0, ['townhall'], 'bridge', ['clocktower', 'garden', 'well']), ['clocktower', 'garden', 'well'], 'three begun: the pick waits');
        // one built: the pick goes up in its place, else the next
        assert.deepEqual(townPosted(T0, ['townhall', 'garden'], 'bridge', ['clocktower', 'garden', 'well']), ['clocktower', 'well', 'bridge']);
        assert.deepEqual(townPosted(T0, ['townhall', 'clocktower', 'garden'], null, ['well']), ['well', 'bridge']);
        assert.deepEqual(townPosted(T0, T.town.projects.map((p) => p.id), 'bridge', []), [], 'all built: none');
        // the town buildings switched off: the lot again, one at a time
        setLiveOff(['buildings']);
        assert.deepEqual(townPosted(T0, ['townhall'], null, ['garden']), ['clocktower']);
    } finally {
        T.town.projects = was;
        setLiveOff([]);
    }
});

test('the board: a player gives to two projects at once, each counted on its own; one filled is built at once, told in every answer, the board goes on', async () => {
    const { send, player, saveOf, store } = server({ on: ['buildings'], built: ['townhall'] });
    const C = townOrder('clocktower'), G = townOrder('garden');
    await player('ana', stock('clocktower', 'garden'));
    await player('ben', stock('clocktower', 'garden'));
    // the board: both projects left, each with its own counts
    const look = (await send('ana', [{ type: 'townLook' }], T0)).body;
    assert.deepEqual(look.results[0].result.boards.map((b) => [b.project, b.reached]), [['clocktower', 0], ['garden', 0]]);
    assert.equal(look.results[0].result.project, 'clocktower', 'the first at the top, as a page of before reads it');
    assert.deepEqual(look.built, ['townhall']);
    // ben gives his share to both
    const r1 = (await send('ben', [{ type: 'townGive', project: 'clocktower', items: { [C.rows[0].id]: share(C.rows[0]) } },
        { type: 'townGive', project: 'garden', items: { [G.rows[0].id]: share(G.rows[0]) } }], T0 + 1000)).body;
    assert.deepEqual(r1.results.map((x) => x.error), [undefined, undefined]);
    assert.deepEqual(r1.results.map((x) => x.result.town.project), ['clocktower', 'garden']);
    assert.deepEqual(Object.keys(saveOf('ben').town.parts).sort(), ['clocktower', 'garden']);
    assert.deepEqual(r1.townBegun, ['clocktower', 'garden'], 'begun: they keep their places');
    assert.deepEqual(Object.keys(store.get().town).sort(), ['clocktower', 'garden']);
    // a project not on the board: refused
    const no = (await send('ben', [{ type: 'townGive', project: 'townhall', items: { [ORDER.rows[0].id]: 1 } }], T0 + 1500)).body;
    assert.match(no.results[0].error, /does not need that now/);
    // ana fills the garden: its marks to her at once, built at once, every answer says so; the clock tower alone on the board
    const r2 = (await send('ana', [{ type: 'townGive', project: 'garden', items: Object.fromEntries(G.rows.map((x) => [x.id, x.need])) }], T0 + 2000)).body;
    assert.deepEqual(r2.results[0].result.marks.map((m) => m.mark), ['bronze', 'silver', 'gold']);
    assert.deepEqual(r2.built, ['garden', 'townhall']);
    const after = (await send('cy', [{ type: 'townLook' }], T0 + 3000)).body;
    assert.deepEqual(after.results[0].result.boards.map((b) => b.project), ['clocktower']);
    assert.deepEqual(after.built, ['garden', 'townhall']);
    // ben: the garden's marks by letter, once; his clock tower part as it was (looked at in its own time)
    await send('ben', [], T0 + 4000);
    await send('ben', [], T0 + 5000);
    assert.deepEqual(townLetters(saveOf('ben')), ['bronze@garden', 'silver@garden', 'gold@garden']);
    assert.deepEqual([partIn(saveOf('ben'), 'garden').done, partIn(saveOf('ben'), 'clocktower').paid], [true, 0]);
    // the clock tower's bronze, reached by ana: ben's by letter after the check's wait
    const bronze = toBronze(C, C.rows[1]);
    await send('ana', [{ type: 'townGive', project: 'clocktower', items: { [C.rows[1].id]: bronze } }], T0 + 6000);
    await send('ben', [], T0 + 1000 + T.town.checkMs + 1);
    assert.deepEqual(townLetters(saveOf('ben')).slice(3), ['bronze@clocktower']);
    // a gift with no project named (a page of before 0.48.48): the first on the board
    const old = (await send('ben', [{ type: 'townGive', items: { [C.rows[0].id]: 1 } }], T0 + 7000)).body;
    assert.equal(old.results[0].result.town.project, 'clocktower');
});

test('the marks looked for: a project on the board every so often, one built or gone off the board once more, the longest waiting first', () => {
    const M = T.town.marks.length, least = T.town.least, wait = T.town.checkMs;
    const t = { parts: {
        clocktower: { pts: least, paid: 1, at: T0, closed: false },
        garden: { pts: least, paid: 0, at: T0 - 1, closed: true },
        townhall: { pts: 0, paid: 0, at: 0, closed: true },
        '2026-12-28': { pts: least, paid: 0, at: T0 - 5, closed: false },
    } };
    // on the board: the clock tower and the garden (closed: back on the board, looked at at once); the old week's, open
    assert.equal(townDueKey(t, T0 + 10, ['clocktower', 'garden'], []), '2026-12-28', 'the longest waiting first');
    t.parts['2026-12-28'].closed = true;
    assert.equal(townDueKey(t, T0 + 10, ['clocktower', 'garden'], []), 'garden');
    t.parts.garden.closed = false;
    assert.equal(townDueKey(t, T0 + 10, ['clocktower', 'garden'], []), null, 'both looked at a moment ago');
    assert.equal(townDueKey(t, T0 + wait, ['clocktower', 'garden'], []), 'garden');
    // the Town hall built: once more (a part of a project it left, its points to be read), then done
    assert.equal(townDueKey(t, T0 + 10, ['clocktower', 'garden'], ['townhall']), 'townhall');
    t.parts.townhall.done = true;
    assert.equal(townDueKey(t, T0 + 10, ['clocktower', 'garden'], ['townhall']), null);
    // gone off the board, not built: once more if it gave its share, then closed; all paid: never
    t.parts.clocktower.at = 0;
    assert.equal(townDueKey(t, T0 + 10, ['garden'], ['townhall']), 'clocktower');
    t.parts.clocktower.closed = true;
    assert.equal(townDueKey(t, T0 + 10, ['garden'], ['townhall']), null);
    t.parts.garden = { pts: least, paid: M, at: 0, closed: false };
    assert.equal(townDueKey(t, T0 + wait * 9, ['garden'], ['townhall']), null);
    assert.equal(townDueKey(undefined, T0), null);
});
