// The Mountains' two boards by the mine (js/game/minelog.js): the Mine log (every card the mine gives, how many of each a
// player found there) and the leaderboard (the most blocks broken, the Mining level: of the day and of all time).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { T } from '../js/data/tuning.js';
import { CARDS } from '../js/data/cards.js';
import { setFeature } from '../js/data/features.js';
import { mineLayout, canHit, hpOf, UNIT, cleanMining, newMining } from '../js/game/mine.js';
import { MINE_TREASURES } from '../js/game/minetreasure.js';
import { MINE_FINDS, loggedOf, mineStats, mineRanks, countBlock, gainMiningXp } from '../js/game/minelog.js';
import { boardOrders } from '../js/game/minework.js';
import { newSave } from '../js/game/save.js';
import { applyOp } from '../js/game/ops.js';
import { playerXpFor, unlockLevel } from '../js/game/player.js';
import { play } from '../server/play.js';
import { memoryDb } from '../server/memory-db.js';
import { RELICS } from '../js/game/relics.js';
import { SHARD } from '../js/game/fortune.js';

setFeature('mountains', true);
const NOW = Date.UTC(2027, 2, 10, 12);
const DAY = new Date(NOW).toISOString().slice(0, 10);
const D = 24 * 3600 * 1000;
const ctx = (now = NOW) => ({ now, dateKey: new Date(now).toISOString().slice(0, 10) });

test('the Mine log lists every card the mine gives, on every floor, and only those: its rocks\', its veins\', the Fortune Shard, its chests\' Swift Boots, its treasures', () => {
    const want = new Set();
    for (const list of [...Object.values(T.mining.loot), T.mining.veins.loot]) {
        for (const [id] of list) if (id !== 'coins' && !id.startsWith('pack:')) (id === 'gem' ? T.forage.gems : id === 'soil' ? Object.keys(T.mining.soil) : [id]).forEach((x) => want.add(x));
    }
    assert.deepEqual(new Set(MINE_FINDS), new Set([...want, SHARD, 'swift_boots', ...RELICS, ...MINE_TREASURES]));
    assert.equal(new Set(MINE_FINDS).size, MINE_FINDS.length, 'each once');
    assert.ok(MINE_FINDS.every((id) => CARDS[id]), 'all of them cards');
    // (the lower floor's own ores are on it: silver, anthracite, fluorite, mithril)
    for (const id of ['silver_ore', 'anthracite', 'fluorite', 'mithril_ore', 'ruby', 'rune_stone', 'amethyst']) assert.ok(MINE_FINDS.includes(id), id);
    assert.ok(MINE_TREASURES.length >= 2 && MINE_TREASURES.every((id) => MINE_FINDS.includes(id)));
});

test('a block broken counts for the one whose hit broke it, for good and for the day, its finds on the log; a new day starts at 0', () => {
    let s = newSave(3, NOW);
    s.player.xp = playerXpFor(unlockLevel('mountains'));
    const lay = mineLayout(DAY);
    const cell = lay.kinds.findIndex((k) => k === 'copper');
    let r = applyOp(s, { type: 'mineHit', done: [[cell, 3]], claims: [[DAY, cell, 3, true]] }, ctx());
    s = r.save;
    assert.equal(s.mining.cells, 1);
    assert.deepEqual(s.mining.today, { d: DAY, cells: 1, xp: r.result.xp });
    assert.equal(loggedOf(s, 'copper_ore'), r.result.finds[0].cards.length, 'every copper ore it gave is on the log');
    assert.ok(loggedOf(s, 'copper_ore') >= 1 && loggedOf(s, 'iron_ore') === 0);
    assert.deepEqual(mineStats(s, DAY), { day: { cells: 1, xp: s.mining.xp }, ever: { cells: 1, xp: s.mining.xp } });
    // a cell another broke: not counted (nor its finds)
    const other = lay.kinds.findIndex((k, i) => k === 'copper' && i !== cell);
    s = applyOp(s, { type: 'mineHit', done: [], claims: [[DAY, other, 2, false]] }, ctx()).save;
    assert.equal(s.mining.cells, 1);
    // the next day: today's numbers start again, all time's stay
    const next = NOW + D, day2 = ctx(next).dateKey;
    assert.equal(mineStats(s, day2).day, null);
    const cell2 = mineLayout(day2).kinds.findIndex((k) => k === 'coal');
    r = applyOp(s, { type: 'mineHit', done: [[cell2, 3]], claims: [[day2, cell2, 3, true]] }, ctx(next));
    s = r.save;
    assert.deepEqual(s.mining.today, { d: day2, cells: 1, xp: r.result.xp });
    assert.equal(s.mining.cells, 2);
    assert.ok(loggedOf(s, 'coal') >= 1);
});

test('every Mining XP counts for the day: an order\'s too', () => {
    let s = newSave(4, NOW);
    s.player.xp = playerXpFor(unlockLevel('mountains'));
    s = applyOp(s, { type: 'mineHit', done: [], claims: [] }, ctx()).save;
    const o = boardOrders(s, DAY)[0];
    for (const [id, n] of Object.entries(o.needs)) s.stacks[id] = n;
    const r = applyOp(s, { type: 'orderFill', slot: 0, id: o.id }, ctx());
    assert.equal(r.save.mining.xp, o.xp);
    assert.deepEqual(r.save.mining.today, { d: DAY, cells: 0, xp: o.xp });
    assert.deepEqual(mineStats(r.save, DAY), { day: { cells: 0, xp: o.xp }, ever: { cells: 0, xp: o.xp } });
    // (the helpers alone: nothing for nothing)
    const m = { mining: newMining() };
    gainMiningXp(m, 0, DAY);
    assert.equal(m.mining.today, null);
    countBlock(m, DAY);
    assert.deepEqual(m.mining.today, { d: DAY, cells: 1, xp: 0 });
});

test('a Mining level reached by any Mining XP, a shooting star\'s too, leaves the day\'s orders as they were shown (round 4, G1)', () => {
    const s = newSave(1, 0);
    s.player = { xp: playerXpFor(40) };
    let cum = 0;
    for (let L = 1; L <= 9; L++) cum += T.mining.xpBase + T.mining.xpStep * (L - 1);
    s.mining = { ...newMining(), xp: cum - 1 };                         // (one XP short of Mining level 10)
    const shown = JSON.stringify(boardOrders(s, DAY));
    assert.equal(s.mining.orders, null, 'no orders kept yet: the board is worked out each time it is shown');
    gainMiningXp(s, 94, DAY, NOW);                                       // (a shooting star's Mining XP: js/game/ops.js starCatch)
    assert.equal(JSON.stringify(boardOrders(s, DAY)), shown);
    assert.equal(s.mining.orders.day, DAY);
});

test('a save\'s log and day are kept sound', () => {
    assert.deepEqual(cleanMining(null), newMining());
    const m = cleanMining({ log: { coal: 3, 'Bad id': 2, iron_ore: -1, quartz: 1.5, gem: 0 }, today: { d: DAY, cells: 4, xp: 'x' } });
    assert.deepEqual(m.log, { coal: 3 });
    assert.deepEqual(m.today, { d: DAY, cells: 4, xp: 0 });
    assert.equal(cleanMining({ today: { d: 'yesterday', cells: 1, xp: 1 } }).today, null);
    assert.deepEqual(cleanMining({ log: [1, 2] }).log, {});
});

test('the leaderboard\'s order: the most first, rows even share a place, a tab lists only those with some of its number', () => {
    const rows = [{ user: 'a', cells: 5, xp: 0 }, { user: 'b', cells: 9, xp: 40 }, { user: 'c', cells: 5, xp: 90 }, { user: 'd', cells: 0, xp: 10 }];
    assert.deepEqual(mineRanks(rows, 'blocks').map((r) => [r.user, r.k]), [['b', 1], ['a', 2], ['c', 2]]);
    assert.deepEqual(mineRanks(rows, 'level').map((r) => [r.user, r.k]), [['c', 1], ['b', 2], ['d', 3]]);
});

test('the server: confirmed players who mined are on it, today and of all time; a guest is not; a new day starts empty', async () => {
    let value = null;
    const store = { get: () => value, set: (v) => { value = structuredClone(v); } };
    const db = memoryDb(store);
    let seeds = 300;
    const send = (user, ops, now = NOW, verified = true) => play({ user, verified, ops, db, now, seed: () => seeds++ });
    const users = ['ana', 'ben', 'cy', 'dee'];
    for (const user of users) {
        await send(user, [], NOW, user !== 'dee');
        const v = structuredClone(value);
        v.saves[user].data.player = { xp: playerXpFor(unlockLevel('mountains')) };
        store.set(v);
    }
    // each breaks dirt by the way in, one cell after another (soft: a Wooden Pickaxe's swing counts in full)
    const lay = mineLayout(DAY);
    const broken = new Map();
    let at = NOW;
    const breakOne = async (user) => {
        const cell = lay.kinds.findIndex((k, i) => k === 'dirt' && !broken.has(i) && canHit(lay, broken, i));
        const r = (await send(user, [{ type: 'mineHit', hits: [[cell, hpOf('dirt') / UNIT]] }], at += 60000, user !== 'dee')).body.results[0];
        assert.ok(!r.error && r.result.finds.length === 1, JSON.stringify(r));
        broken.set(cell, hpOf('dirt'));
    };
    for (const [user, n] of [['ana', 2], ['ben', 3], ['cy', 1], ['dee', 4]]) for (let k = 0; k < n; k++) await breakOne(user);
    const top = (await send('ana', [{ type: 'mineBoardLook' }], at += 1000)).body.results[0].result;
    assert.equal(top.verified, true);
    assert.deepEqual(top.day.blocks.map((r) => [r.cells, r.k, r.me]), [[3, 1, false], [2, 2, true], [1, 3, false]], 'dee, a guest, is not on it');
    assert.deepEqual(top.day.mine, { blocks: 2, level: 2 });
    assert.deepEqual(top.day.level.map((r) => r.xp), [3, 2, 1].map((n) => n * T.mining.xp.dirt));
    assert.ok(top.day.blocks.every((r) => typeof r.name === 'string' && r.name.length > 0 && !('user' in r)));
    assert.deepEqual(top.ever.blocks.map((r) => r.cells), [3, 2, 1]);
    // the next day: today's tabs start empty, all time's stay
    const fresh = (await send('ben', [{ type: 'mineBoardLook' }], NOW + D + 1000)).body.results[0].result;
    assert.deepEqual([fresh.day.blocks, fresh.day.level, fresh.day.mine], [[], [], { blocks: null, level: null }]);
    assert.deepEqual(fresh.ever.blocks.map((r) => [r.cells, r.me]), [[3, true], [2, false], [1, false]]);
    assert.equal(fresh.ever.mine.level, 1);
    // a guest asking: told they are not on it
    const guest = (await send('dee', [{ type: 'mineBoardLook' }], NOW + D + 2000, false)).body.results[0].result;
    assert.equal(guest.verified, false);
});

test('the real server writes and reads the same board (tools/supabase/schema.sql mine_board, mine_board_top)', () => {
    const sql = readFileSync(new URL('../tools/supabase/schema.sql', import.meta.url), 'utf8');
    const edge = readFileSync(new URL('../server/edge.js', import.meta.url), 'utf8');
    for (const word of ['create table if not exists public.mine_board', 'function public.mine_tabs(', 'function public.mine_board_top(',
        'grant execute on function public.mine_board_top(uuid, int, text) to service_role']) assert.ok(sql.includes(word), word);
    assert.ok(edge.includes("from('mine_board').upsert") && edge.includes("rpc('mine_board_top'"));
    // (the SQL's tabs and orders are the page's)
    assert.match(sql, /rank\(\) over \(order by cells desc\)/);
    assert.match(sql, /rank\(\) over \(order by xp desc\)/);
});
