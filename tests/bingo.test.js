// Town buildings (js/game/townbuilt.js) and the town hall's bingo (js/game/bingo.js), through the play server
// (server/play.js) and the database's stand-in (server/memory-db.js): built for good, squares claimed once, lines paying.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { T } from '../js/data/tuning.js';
import { playerXpFor, unlockLevel } from '../js/game/player.js';
import { CARDS } from '../js/data/cards.js';
import { bingoCard, progressOf, bingoNew, linesOf, LINES, FULL, SQUARES, bingoBoard, bingoDue, cleanBingo, COUNTS, linePrize } from '../js/game/bingo.js';
import { builtTown, setBuilt, builtList } from '../js/game/townbuilt.js';
import { townOrder, weekKey, townKey } from '../js/game/town.js';
import { newSave, migrate, startOver } from '../js/game/save.js';
import { applyOp } from '../js/game/ops.js';
import { THINGS } from '../js/game/museum.js';
import { play, forgetSwitches, forgetBuilt } from '../server/play.js';
import { memoryDb } from '../server/memory-db.js';
import { adminSwitches, adminTown } from '../server/admin.js';
import { setLiveOff, featureOn, liveOff, STARTS_OFF } from '../js/data/features.js';

const DAY = 86400000;
const T0 = Date.UTC(2026, 11, 21, 10);              // a Monday, 10:00 UTC
const WEEK = weekKey(T0);
const NEXT = weekKey(T0 + 7 * DAY);
const CARD = bingoCard(WEEK);
const goal = (q, week = WEEK) => T.bingo.tasks[bingoCard(week)[q]].goal;

/** A database with the switches `on` switched on (by the owner), and `built` standing. */
function server({ on = ['buildings', 'bingo'], built = [] } = {}) {
    forgetSwitches();
    forgetBuilt();
    let value = { owners: ['owner'], switches: Object.fromEntries(on.map((id) => [id, { off: false, at: 0 }])), townBuilt: Object.fromEntries(built.map((id) => [id, { week: '', at: 0 }])) };
    const store = { get: () => value, set: (v) => { value = structuredClone(v); } };
    const db = memoryDb(store);
    let seeds = 500;
    const send = async (user, ops, now) => (await play({ user, verified: true, ops, db, now, seed: () => seeds++ })).body;
    const saveOf = (user) => store.get().saves[user].data;
    /** Changes a player's stored save (as if they had played). */
    const edit = (user, f) => { const v = structuredClone(store.get()); f(v.saves[user].data); store.set(v); };
    /** The player does the task of square `q` of `week`'s card `n` times more (its goal's times, unless said). */
    const doSquare = (user, q, week = WEEK, n = goal(q, week)) => edit(user, (s) => bump(s, bingoCard(week)[q], n, week));
    return { db, store, send, saveOf, edit, doSquare };
}

/** What doing a task `n` times leaves in a save (each as the game's own moves count it: js/game/bingo.js COUNTS). */
function bump(s, id, n, week) {
    const c = (key) => { s.counters[key] = (s.counters[key] || 0) + n; };
    const r = (key) => { s.river[key] += n; };
    ({
        fish: () => { s.fishing.caught.perch = (s.fishing.caught.perch || 0) + n; },
        forest: () => c('forestWon'), packs: () => c('pack'), shake: () => c('shake'), cave: () => c('battle'), upgrade: () => c('upgrade'),
        craft: () => c('craft'), dust: () => c('dusted'), trips: () => c('expedition'), geode: () => c('geode'), merchant: () => c('merchant'),
        town: () => { s.town = { week: 'townhall', pts: (s.town?.pts || 0) + n, paid: 0, at: 0, closed: false, wk: week, wkPts: (s.town?.wk === week ? s.town.wkPts : 0) + n }; },
        found: () => { for (const k of Object.keys(CARDS).filter((k) => CARDS[k].kind === 'creature' && !s.index[k]).slice(0, n)) s.index[k] = { n: 1 }; },
        chips: () => { s.casino.ever = { bet: (s.casino.ever?.bet || 0) + n, net: 0, win: 0, game: null }; },
        deep: () => { s.deep.cleared = (s.deep.week === week ? s.deep.cleared : 0) + n; s.deep.week = week; s.deep.at = T0; },
        bottle: () => r('bottles'), dig: () => r('dug'), dry: () => r('dried'), dam: () => r('dams'),
        museum: () => { s.museum.given.push(...THINGS.filter((k) => !s.museum.given.includes(k)).slice(0, n)); },
    })[id]();
}
const lettersOf = (s) => (s.letters || []).filter((l) => l.kind === 'bingoLine');

test('town buildings and the bingo start off: till the owner switches them on, nothing is built, read or told', async (t) => {
    t.after(() => { setLiveOff([]); forgetSwitches(); forgetBuilt(); });
    // (a page, before any answer: both off)
    assert.ok(STARTS_OFF.includes('buildings') && STARTS_OFF.includes('bingo'));      // (with any other that starts off: lend)
    const own = (id) => id === 'buildings' || id === 'bingo';
    assert.ok(liveOff('buildings') && !featureOn('bingo') && !featureOn('townhall'), 'the town hall\'s bingo is shut with it');
    setBuilt(['townhall']);
    assert.equal(builtTown('townhall'), false, 'switched off, nothing stands');
    const g = server({ on: [] });
    let reads = 0;
    const read = g.db.townNow;
    g.db.townNow = async () => { reads += 1; return read(); };
    const r = await g.send('ana', [], T0);
    assert.deepEqual(r.off.filter(own), ['buildings', 'bingo'], 'off with no row of theirs: the SQL may not be run yet');
    assert.deepEqual(r.built, [], 'and none stands');
    assert.equal(reads, 1, 'read while the town\'s projects are open: which one the lot works on hangs on what stands');
    // the stats page lists them as off till switched on; switched on, every answer says so
    const owner = (sw) => adminSwitches({ user: 'owner', verified: true, sw, now: T0, db: g.db });
    assert.deepEqual((await owner({ do: 'list' })).body.switches, []);
    await owner({ do: 'set', id: 'buildings', off: false });
    await adminTown({ user: 'owner', verified: true, town: { do: 'set', id: 'townhall', built: true }, now: T0, db: g.db });
    forgetSwitches();
    const on = await g.send('ana', [], T0 + 60 * 1000);
    assert.deepEqual(on.off.filter(own), ['bingo']);
    assert.deepEqual(on.built, ['townhall']);
    assert.ok(builtTown('townhall'));
    assert.equal(reads, 2);
    await g.send('ben', [{ type: 'townLook' }], T0 + 61 * 1000);
    assert.equal(reads, 2, 'read once a minute at most');
    // the bingo still off: its card cannot be looked at, nothing is told
    const look = await g.send('ana', [{ type: 'bingoLook' }], T0 + 62 * 1000);
    assert.match(look.results[0].error, /not open/);
    // the town's projects and its buildings both switched off: not read at all
    await owner({ do: 'set', id: 'town', off: true });
    await owner({ do: 'set', id: 'buildings', off: true });
    forgetSwitches();
    forgetBuilt();
    await g.send('ana', [], T0 + 5 * 60 * 1000);
    assert.equal(reads, 2, 'both off: their table is not read');
});

test('a project\'s building is built for good when everybody\'s gifts reach its last mark: for everybody, from then on, the lot gone on', async (t) => {
    t.after(() => { setLiveOff([]); forgetSwitches(); forgetBuilt(); });
    const g = server();
    const order = townOrder(townKey(T0)), project = order.project;
    assert.equal(project, 'townhall', 'nothing built: the first project');
    await g.send('ana', [], T0);
    g.edit('ana', (s) => { for (const r of order.rows) s.stacks[r.id] = 1000; s.player.xp = playerXpFor(unlockLevel('town')); });
    // most of the order: the first two marks, nothing built
    const most = await g.send('ana', [{ type: 'townGive', items: Object.fromEntries(order.rows.map((r) => [r.id, Math.floor(r.need / 2)])) }], T0 + 1000);
    assert.deepEqual(most.built, []);
    // the rest: the last mark, built
    const r = await g.send('ana', [{ type: 'townGive', items: Object.fromEntries(order.rows.map((x) => [x.id, x.need])) }], T0 + 2000);
    assert.equal(r.results[0].result.town.reached, T.town.marks.length);
    assert.deepEqual(r.built, [project]);
    assert.deepEqual(await g.db.townBuilt(), [project]);
    assert.ok(builtTown(project));
    // everybody is told, a look too; the lot goes on to the next project, the next week too, and the building stays
    forgetBuilt();
    assert.deepEqual((await g.send('ben', [{ type: 'findLook' }], T0 + 3000)).built, [project]);
    assert.equal(townKey(T0 + 3000), 'clocktower', 'the lot runs the next project');
    forgetBuilt();
    assert.deepEqual((await g.send('ben', [], T0 + 7 * DAY + 1000)).built, [project]);
    assert.equal(townKey(T0 + 7 * DAY + 1000), 'clocktower', 'the week after: the same next project');
    // its order is over: a gift to it is refused, and it is built once, the week it was
    const again = T0 + 7 * DAY + 2000;
    const late = await g.send('ana', [{ type: 'townGive', items: { [order.rows[0].id]: 1 } }], again);
    assert.match(late.results[0].error, /does not need/);
    const rows = (await adminTown({ user: 'owner', verified: true, town: { do: 'list' }, now: again, db: g.db })).body.built;
    assert.deepEqual(rows.map((x) => [x.id, x.week]), [[project, WEEK]]);
    // the owner's page: build another for a test, take it down; nobody else may
    const owner = (town, user = 'owner') => adminTown({ user, verified: true, town, now: again, db: g.db });
    const other = T.town.projects.find((p) => p.id !== project).id;
    assert.deepEqual((await owner({ do: 'set', id: other, built: true })).body.built.map((x) => x.id).sort(), [project, other].sort());
    assert.deepEqual((await owner({ do: 'set', id: other, built: false })).body.built.map((x) => x.id), [project]);
    assert.equal((await owner({ do: 'set', id: 'tavernx', built: true })).status, 400);
    assert.equal((await owner({ do: 'set', id: other, built: 'yes' })).status, 400);
    assert.equal((await owner({ do: 'list' }, 'ana')).status, 403);
    // switched off: nothing stands for the game (the table keeps it)
    setLiveOff(['buildings']);
    assert.equal(builtTown(project), false);
    setLiveOff([]);
    assert.ok(builtTown(project));
});

test('the week\'s card: 16 of the tasks, the same for everybody, another the next week; each task has a goal and a picture', () => {
    assert.equal(CARD.length, SQUARES);
    assert.equal(new Set(CARD).size, SQUARES);
    assert.deepEqual(bingoCard(WEEK), CARD);
    assert.notDeepEqual(bingoCard(NEXT), CARD);
    assert.ok(Object.keys(T.bingo.tasks).length >= SQUARES + 4, 'more tasks than squares: the weeks differ');
    for (const [id, task] of Object.entries(T.bingo.tasks)) {
        assert.ok(COUNTS[id], `${id} is counted`);
        assert.ok(task.name && Number.isInteger(task.goal) && task.goal > 0, id);
        assert.ok(existsSync(new URL(`../${task.pic}`, import.meta.url)), `${id}: ${task.pic}`);
    }
    // a task added later: not drawn before its week
    T.bingo.tasks.fish.from = '2031-01-06';
    try { assert.ok(!bingoCard('2030-12-30').includes('fish')); } finally { delete T.bingo.tasks.fish.from; }
    // the lines: 4 rows, 4 columns, 2 diagonals; the whole card besides
    assert.equal(LINES.length, 10);
    assert.ok(LINES.every((l) => l.length === 4 && l.every((q) => q >= 0 && q < SQUARES)));
    assert.deepEqual(linesOf([0, 1, 2, 3, 7]), [0]);
    assert.deepEqual(linesOf([3, 6, 9, 12]), [9]);
    assert.deepEqual(linesOf([...Array(SQUARES).keys()]), [...LINES.keys(), FULL]);
    assert.deepEqual(linePrize(0), { coins: T.bingo.line.coins, dust: 0, packs: T.bingo.line.packs });
    assert.deepEqual(linePrize(FULL), { coins: T.bingo.card.coins, dust: T.bingo.card.dust, packs: T.bingo.card.packs });
});

test('a square counts from the week\'s first move; the first to do it puts their face on it, once', async (t) => {
    t.after(() => { setLiveOff([]); forgetSwitches(); forgetBuilt(); });
    const g = server({ built: ['townhall'] });
    for (const u of ['ana', 'ben', 'cy']) await g.send(u, [], T0 - 3 * DAY);      // (players since the week before)
    // done before the week: counts for nothing
    g.doSquare('ana', 0);
    await g.send('ana', [], T0);
    assert.equal(g.saveOf('ana').bingo.week, WEEK);
    assert.equal(progressOf(g.saveOf('ana'), WEEK)[0], COUNTS[CARD[0]].weekly ? goal(0) : 0, 'the week begins with its first move');
    if (!COUNTS[CARD[0]].weekly) assert.deepEqual(g.saveOf('ana').bingo.did, []);
    // done this week: told at once, with ana's face
    g.doSquare('ana', 1);
    await g.send('ana', [], T0 + 1000);
    assert.ok(g.saveOf('ana').bingo.did.includes(1));
    let board = (await g.send('ana', [{ type: 'bingoLook' }], T0 + 1500)).results[0].result;
    assert.equal(board.week, WEEK);
    assert.equal(board.squares[1].first.name, g.saveOf('ana').profile?.name || board.squares[1].first.name);
    assert.ok(board.squares[1].first.look && board.squares[1].first.me && board.squares[1].mine && board.squares[1].n === 1);
    // ben does it too, later: counted as his, but the face stays ana's
    await g.send('ben', [], T0 + 1600);
    g.doSquare('ben', 1);
    await g.send('ben', [], T0 + 2000);
    assert.ok(g.saveOf('ben').bingo.did.includes(1));
    board = (await g.send('ben', [{ type: 'bingoLook' }], T0 + 2500)).results[0].result;
    assert.equal(board.squares[1].n, 2);
    assert.ok(!board.squares[1].first.me && board.squares[1].mine);
    // told once: more of it changes nothing
    g.doSquare('ana', 1);
    await g.send('ana', [], T0 + 3000);
    const rows = await g.db.bingoLook(WEEK);
    assert.equal(rows.filter((x) => x[0] === 1 && x[1] === 'ana').length, 1);
    assert.equal(rows.filter((x) => x[0] === 1)[0][1], 'ana', 'the first stays first');
    // the town hall not built: nothing is told (it is, once it stands, from the week's counts)
    await g.send('cy', [], T0 + 3100);
    await adminTown({ user: 'owner', verified: true, town: { do: 'set', id: 'townhall', built: false }, now: T0, db: g.db });
    forgetBuilt();
    g.doSquare('cy', 2);
    await g.send('cy', [], T0 + 3200);
    assert.deepEqual(g.saveOf('cy').bingo.did, []);
    assert.match((await g.send('cy', [{ type: 'bingoLook' }], T0 + 3300)).results[0].error, /not open/);
    await adminTown({ user: 'owner', verified: true, town: { do: 'set', id: 'townhall', built: true }, now: T0, db: g.db });
    forgetBuilt();
    await g.send('cy', [], T0 + 3400);
    assert.ok(g.saveOf('cy').bingo.did.includes(2));
    // the bingo switched off: nothing is told
    await adminSwitches({ user: 'owner', verified: true, sw: { do: 'set', id: 'bingo', off: true }, now: T0, db: g.db });
    forgetSwitches();
    g.doSquare('cy', 3);
    await g.send('cy', [], T0 + 3500);
    assert.ok(!g.saveOf('cy').bingo.did.includes(3));
    // a page cannot tell squares, nor pay itself a line
    const coins = g.saveOf('cy').coins;
    const forged = await g.send('cy', [{ type: 'bingoLines', week: WEEK, did: [0, 1, 2, 3], done: [...Array(16).keys()] }], T0 + 3600);
    assert.ok(forged.results[0].error);
    assert.equal(g.saveOf('cy').coins, coins);
});

test('a full line pays everybody who did a square of the week: the one who filled it at once, the others by letter, each once; the whole card on top', async (t) => {
    t.after(() => { setLiveOff([]); forgetSwitches(); forgetBuilt(); });
    const g = server({ built: ['townhall'] });
    for (const u of ['ana', 'ben', 'cy']) await g.send(u, [], T0);
    // ben does one square off the first row; cy none; ana three of the first row
    const off = [...Array(SQUARES).keys()].find((q) => !LINES[0].includes(q));
    g.doSquare('ben', off);
    await g.send('ben', [], T0 + 1000);
    for (const q of LINES[0].slice(0, 3)) g.doSquare('ana', q);
    await g.send('ana', [], T0 + 2000);
    assert.deepEqual(g.saveOf('ana').bingo.paid, []);
    // ana fills the row: paid at once
    const before = g.saveOf('ana');
    g.doSquare('ana', LINES[0][3]);
    await g.send('ana', [], T0 + 3000);
    const after = g.saveOf('ana');
    assert.deepEqual(after.bingo.paid, [0]);
    assert.equal(after.coins - before.coins, T.bingo.line.coins);
    assert.equal((after.packs.beginner || 0) - (before.packs.beginner || 0), 1);
    assert.equal(lettersOf(after).length, 0);
    // ben, back within the check's wait: nothing yet; after it: one letter, claimed for its prize
    await g.send('ben', [], T0 + 1000 + 1000);
    assert.equal(lettersOf(g.saveOf('ben')).length, 0);
    await g.send('ben', [], T0 + 1000 + T.bingo.checkMs + 1);
    const [l] = lettersOf(g.saveOf('ben'));
    assert.ok(l && l.held && l.board === 'line0' && l.week === WEEK && l.coins === T.bingo.line.coins);
    const c0 = g.saveOf('ben').coins;
    await g.send('ben', [{ type: 'claimLetter', at: l.at, kind: 'bingoLine', board: 'line0' }], T0 + 1000 + T.bingo.checkMs + 2);
    assert.equal(g.saveOf('ben').coins - c0, T.bingo.line.coins);
    // never twice
    await g.send('ben', [], T0 + 1000 + 3 * T.bingo.checkMs);
    assert.equal(lettersOf(g.saveOf('ben')).length, 1);
    // cy did no square: nothing, however often they come
    await g.send('cy', [], T0 + 1000 + T.bingo.checkMs + 1);
    assert.equal(lettersOf(g.saveOf('cy')).length, 0);
    assert.deepEqual(bingoDue(g.saveOf('cy'), T0 + 4 * T.bingo.checkMs), [], 'not even looked for');
    // the whole card: ana does every square left; every line and the card pay her at once
    const c1 = g.saveOf('ana');
    for (const q of [...Array(SQUARES).keys()].filter((x) => !c1.bingo.did.includes(x) && x !== off)) g.doSquare('ana', q);
    await g.send('ana', [], T0 + 5000);
    const c2 = g.saveOf('ana');
    assert.deepEqual(c2.bingo.paid, [...LINES.keys(), FULL]);
    assert.equal(c2.coins - c1.coins, (LINES.length - 1) * T.bingo.line.coins + T.bingo.card.coins);
    assert.equal(c2.dust - c1.dust, T.bingo.card.dust);
    assert.equal((c2.packs.epic || 0) - (c1.packs.epic || 0), 1);
    assert.deepEqual(bingoDue(c2, T0 + 5 * T.bingo.checkMs), [], 'all paid: nothing more is looked for');
    // ben: the other nine lines and the card, by letter, each claimed on its own
    await g.send('ben', [], T0 + 5000 + T.bingo.checkMs + 1);
    const ls = lettersOf(g.saveOf('ben'));
    assert.deepEqual(ls.map((x) => x.board).sort(), ['card', ...[...LINES.keys()].map((i) => `line${i}`)].sort());
    const board = (await g.send('cy', [{ type: 'bingoLook' }], T0 + 6000)).results[0].result;
    assert.deepEqual(board.lines, [...LINES.keys(), FULL]);
    assert.equal(board.players, 2);
});

test('the week rolls over: the week before\'s lines reach those away by letter, once; the new week counts from its own first move', async (t) => {
    t.after(() => { setLiveOff([]); forgetSwitches(); forgetBuilt(); });
    const g = server({ built: ['townhall'] });
    for (const u of ['ana', 'ben']) await g.send(u, [], T0);
    const off = [...Array(SQUARES).keys()].find((q) => !LINES[4].includes(q));
    g.doSquare('ben', off);
    await g.send('ben', [], T0 + 1000);
    // ana fills the first column late in the week; ben is not seen again till the next week
    for (const q of LINES[4]) g.doSquare('ana', q);
    await g.send('ana', [], T0 + 6 * DAY);
    assert.deepEqual(g.saveOf('ana').bingo.paid, [4]);
    const r = await g.send('ben', [], T0 + 7 * DAY + 1000);
    assert.equal(r.results.length, 0);
    const s = g.saveOf('ben');
    assert.equal(s.bingo.week, NEXT);
    assert.equal(s.bingo.last, undefined, 'looked at once more, and done with');
    assert.deepEqual(lettersOf(s).map((l) => [l.board, l.week]), [['line4', WEEK]]);
    await g.send('ben', [], T0 + 7 * DAY + T.bingo.checkMs + 2000);
    assert.equal(lettersOf(g.saveOf('ben')).length, 1, 'once');
    // the new week: nothing done yet, whatever was done before it
    assert.deepEqual(s.bingo.did, []);
    assert.deepEqual(bingoNew(s, NEXT).filter((q) => !COUNTS[bingoCard(NEXT)[q]].weekly), []);
});

test('a save keeps its bingo part, and starting over keeps the squares told and lines paid', () => {
    const s = newSave(1, T0);
    const out = applyOp(s, { type: 'tick', wall: T0 }, { now: T0 }).save;
    assert.equal(out.bingo.week, WEEK);
    out.bingo.did = [0, 3];
    out.bingo.paid = [0];
    const kept = migrate(structuredClone(out));
    assert.deepEqual(kept.bingo, out.bingo);
    // what is not a part: dropped, or mended
    assert.equal(cleanBingo({ week: 'soon' }), undefined);
    assert.deepEqual(cleanBingo({ week: WEEK, base: { fish: -1, packs: 2, nope: 3 }, did: [0, 0, 16, 2.5, 4], paid: [10, 11], at: -1, last: { week: NEXT, did: [1] } }),
        { week: WEEK, base: { packs: 2 }, did: [0, 4], paid: [10], at: 0, closed: false });
    // started over: the squares told and lines paid stay (not paid again); the week counts on from the new game
    const old = structuredClone(out);
    old.counters.pack = 40;
    old.bingo.base.packs = 30;
    const fresh = startOver(old, newSave(2, T0));
    assert.deepEqual([fresh.bingo.did, fresh.bingo.paid, fresh.bingo.base.packs], [[0, 3], [0], 0]);
    // the Forest's wins are counted
    assert.equal(migrate({ ...structuredClone(out), counters: { ...out.counters, forestWon: -2 } }).counters.forestWon, undefined);
    // the board as the page sees it, from the database's rows
    const b = bingoBoard(WEEK, [[2, 'ana', 'Ana', 'x', '', 5], [2, 'ben', 'Ben', 'y', 'tophat', 6], [7, 'ben', 'Ben', 'y', '', 7], [99, 'cy', '', '', '', 1]], 'ben');
    assert.deepEqual([b.squares[2].first.name, b.squares[2].n, b.squares[2].mine, b.squares[2].first.me, b.done, b.players], ['Ana', 2, true, false, [2, 7], 2]);
});

test('a building standing is drawn where it stands: a place or a prop, its ground closed; the town hall on the lot\'s plot, the lot gone on in the side lot; taken down, the map is as it was; no gift is laid under it', async (t) => {
    const { dressBuilt, clearOf } = await import('../js/ui/townbuilt.js');
    const { SCENES } = await import('../js/ui/scenes.js');
    const { TOWN_BUILT } = await import('../js/data/townbuilt.js');
    const { GIFT_SPOTS } = await import('../js/data/gift-spots.js');
    const { giftAt, eventAt, slotsOf } = await import('../js/game/event.js');
    const { underBuilt } = await import('../js/game/townbuilt.js');
    t.after(() => { setLiveOff([]); setBuilt([]); dressBuilt(); });
    setLiveOff([]);
    setBuilt([]);
    dressBuilt();
    const bare = SCENES.plaza;
    const cellAt = (sc, [x, y]) => sc.walk[Math.floor(y / sc.cell)][Math.floor(x / sc.cell)];
    const hall = TOWN_BUILT.townhall, tower = TOWN_BUILT.clocktower;
    const mid = (b) => [Math.round((b.block[0] + b.block[2]) / 2), Math.round((b.block[1] + b.block[3]) / 2)];
    assert.equal(cellAt(bare, mid(tower)), '1', 'the ground is open while nothing stands there');
    assert.equal(cellAt(bare, mid(hall.lot)), '1', 'and the side lot, while the lot is on its plot');
    assert.equal(cellAt(bare, mid(hall)), '0', '(the plot: the lot\'s ground, closed while the lot is there)');
    assert.ok(hall.cover[0] >= bare.places.town.at[0] && hall.cover[2] <= bare.places.town.at[0] + bare.places.town.size[0] + 4, 'the town hall stands on the lot\'s plot, where it was built');
    assert.equal(bare.places.townhall, undefined);

    setBuilt(['townhall', 'clocktower', 'garden']);
    assert.deepEqual(dressBuilt(), ['plaza'], 'the Plaza is dressed anew');
    assert.deepEqual(dressBuilt(), [], 'and only once');
    const dressed = SCENES.plaza;
    assert.equal(dressed.places.townhall.name, 'Town hall', 'the town hall is a place: its door opens its window');
    assert.equal(dressed.places.townhall.sprite.startsWith('built-townhall'), true);
    assert.ok(dressed.props.some((p) => p.sprite.startsWith('built-clocktower')), 'the clock tower is a prop');
    assert.ok(dressed.props.some((p) => p.sprite.startsWith('built-garden')), 'and the garden');
    assert.equal(cellAt(dressed, mid(hall)), '0', 'nobody walks through it');
    assert.equal(cellAt(dressed, mid(tower)), '0');
    assert.equal(cellAt(dressed, hall.spot), '1', 'its door is reached');
    for (const [id, p] of Object.entries(bare.places)) if (id !== 'town') assert.deepEqual(dressed.places[id], p, `${id} is where it was`);
    const lot = dressed.places.town;
    assert.deepEqual([lot.at, lot.size, lot.spot, lot.label, lot.name], [hall.lot.at, hall.lot.size, hall.lot.spot, hall.lot.label, 'Town project'], 'the lot goes on in the side lot');
    assert.ok(lot.sprite.startsWith('townside-0') && Object.values(lot.stages).every((l) => l.length === 4 && l.every((x) => x.startsWith('townside-'))), 'in its smaller pictures');
    assert.deepEqual(Object.keys(lot.stages).sort(), Object.keys(bare.places.town.stages).sort(), 'every project\'s');
    assert.equal(cellAt(dressed, mid(hall.lot)), '0', 'nobody walks through the lot');
    assert.equal(cellAt(dressed, hall.lot.spot), '1', 'its board is reached');
    assert.deepEqual(clearOf('plaza', mid(hall)), [Math.round((hall.block[0] + hall.block[2]) / 2), hall.block[3] + 8], 'one standing where it is put up goes to its front');
    assert.deepEqual(clearOf('plaza', mid(hall.lot)), [Math.round((hall.lot.block[0] + hall.lot.block[2]) / 2), hall.lot.block[3] + 8], 'and where the lot comes');
    assert.equal(underBuilt('plaza', mid(hall.lot)), true, 'no gift under the lot');
    assert.deepEqual(clearOf('plaza', [10, 10]), [10, 10]);
    // (no gift under a building: every slot, both halves, a hundred makings)
    const event = eventAt(T0);
    assert.ok(slotsOf(event, 'plaza') > 0, 'the winter event lays gifts in the Plaza');
    for (let gen = 0; gen < 100; gen++) {
        for (let slot = 0; slot < slotsOf(event, 'plaza'); slot++) {
            const g = giftAt(event, 'plaza', slot, gen);
            assert.equal(underBuilt('plaza', g.at), false, `gift ${slot}/${gen} at ${g.at}`);
        }
    }
    assert.ok(GIFT_SPOTS.plaza.some((p) => underBuilt('plaza', p)), 'some spots are under one (else this proves nothing)');

    setLiveOff(['buildings']);
    assert.deepEqual(dressBuilt(), ['plaza'], 'the switch off: the buildings go');
    assert.equal(SCENES.plaza, bare, 'the Plaza as it was');
    assert.equal(underBuilt('plaza', mid(hall)), false);
    setLiveOff([]);
    setBuilt([]);
    assert.deepEqual(dressBuilt(), [], 'nothing standing, nothing changes');
});
