// What the mined things are for (js/game/minework.js): the smelter, the tool shed's supplies put down in the shared mine,
// the order board and the scrap cart.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { T } from '../js/data/tuning.js';
import { CARDS } from '../js/data/cards.js';
import { setFeature } from '../js/data/features.js';
import { mineLayout, hpOf, canHit, reachedFloor, cellXY, cleanMining, COLS, MINE_V, UNIT } from '../js/game/mine.js';
import { smeltPrice, boardOrders, orderAt, ordersFor, scrapPrice, blastCells, hitTimes, readThings } from '../js/game/minework.js';
import { newSave, validate } from '../js/game/save.js';
import { applyOp } from '../js/game/ops.js';
import { playerXpFor, unlockLevel } from '../js/game/player.js';
import { play } from '../server/play.js';
import { memoryDb } from '../server/memory-db.js';

setFeature('mountains', true);
const NOW = Date.UTC(2027, 2, 10, 12);
const DAY = new Date(NOW).toISOString().slice(0, 10);
const ctx = (now = NOW) => ({ now, dateKey: new Date(now).toISOString().slice(0, 10) });
const player = () => { const s = newSave(5, NOW); s.player.xp = playerXpFor(unlockLevel('mountains')); return s; };
const give = (s, stacks) => { for (const [id, n] of Object.entries(stacks)) s.stacks[id] = (s.stacks[id] || 0) + n; return s; };

test('the smelter: 5 ore and a coal an ingot (the user\'s numbers), bronze of one copper and three tin; every recipe makes a material', () => {
    for (const [id, needs] of Object.entries(T.mining.smelt)) {
        assert.equal(CARDS[id]?.kind, 'material', id);
        for (const k of Object.keys(needs)) assert.ok(CARDS[k], `${id}: ${k}`);
    }
    assert.deepEqual(T.mining.smelt.copper_ingot, { copper_ore: 5, coal: 1 });
    assert.deepEqual(T.mining.smelt.glass, { sand: 5, coal: 1 });
    assert.deepEqual(T.mining.smelt.bronze_ingot, { copper_ingot: 1, tin_ingot: 3, coal: 1 });
    assert.deepEqual(smeltPrice('iron_ingot', 3).needs, { iron_ore: 15, coal: 3 });
    let s = give(player(), { copper_ore: 11, coal: 5 });
    assert.throws(() => applyOp(s, { type: 'smelt', item: 'copper_ingot', n: 3 }, ctx()), /It takes 15 Copper Ore/);
    s = applyOp(s, { type: 'smelt', item: 'copper_ingot', n: 2 }, ctx()).save;
    assert.equal(s.stacks.copper_ingot, 2);
    assert.equal(s.stacks.copper_ore, 1);
    assert.equal(s.stacks.coal, 3);
    assert.throws(() => applyOp(s, { type: 'smelt', item: 'ruby', n: 1 }, ctx()), /no such/);
});

test('the tool shed: supplies made of cards, held as counts; rails come by the score', () => {
    let s = give(player(), { iron_ingot: 2, gravel: 12, coal: 2, sand: 3, flint: 1 });
    s = applyOp(s, { type: 'kitMake', kind: 'rail', n: 2 }, ctx()).save;
    assert.equal(s.mining.kit.rail, 2 * T.mining.kit.rail.makes);
    s = applyOp(s, { type: 'kitMake', kind: 'dynamite' }, ctx()).save;
    assert.equal(s.mining.kit.dynamite, 1);
    assert.throws(() => applyOp(s, { type: 'kitMake', kind: 'dynamite' }, ctx()), /It takes/);
    assert.deepEqual(validate(structuredClone(s)).mining.kit, s.mining.kit, 'kept by the save');
});

test('the order board: three of the day, by Mining level, the same on the page and the server; filled once; a free reroll', () => {
    let s = player();
    const o = boardOrders(s, DAY);
    assert.equal(o.length, 3);
    assert.equal(new Set(o.map((x) => x.id)).size, 3, 'three different');
    assert.ok(o.every((x) => ordersFor(1).includes(x.id)));
    assert.deepEqual(boardOrders(s, DAY), o, 'the same again');
    // pays more than the scrap cart for the same
    for (const x of o) {
        const scrap = Object.entries(x.needs).reduce((a, [id, n]) => a + scrapPrice(id) * n, 0);
        assert.ok(x.coins > scrap, `${x.id}: ${x.coins} > ${scrap}`);
    }
    assert.ok(orderAt('stonemason', 40).needs.cobblestone > orderAt('stonemason', 1).needs.cobblestone, 'grows with the level');
    assert.throws(() => applyOp(s, { type: 'orderFill', slot: 0 }, ctx()), /It takes/);
    give(s, o[0].needs);
    const coins = s.coins;
    const r = applyOp(s, { type: 'orderFill', slot: 0 }, ctx());
    s = r.save;
    assert.equal(s.coins, coins + o[0].coins);
    assert.equal(s.mining.filled, 1);
    assert.equal(s.mining.xp, o[0].xp);
    assert.throws(() => applyOp(give(structuredClone(s), o[0].needs), { type: 'orderFill', slot: 0 }, ctx()), /filled already/);
    assert.throws(() => applyOp(s, { type: 'orderReroll', slot: 0 }, ctx()), /filled already/);
    const r1 = applyOp(s, { type: 'orderReroll', slot: 1 }, ctx());
    assert.equal(r1.result.coins, 0, 'the first is free');
    assert.notEqual(r1.save.mining.orders.ids[1], o[1].id);
    assert.equal(new Set(r1.save.mining.orders.ids).size, 3);
    const r2 = applyOp(r1.save, { type: 'orderReroll', slot: 2 }, ctx());
    assert.equal(r2.result.coins, T.mining.orders.reroll);
    assert.deepEqual(validate(structuredClone(r2.save)).mining.orders, r2.save.mining.orders, 'kept by the save');
    // the next day: a new board
    const next = boardOrders(r2.save, '2027-03-11');
    assert.ok(next.every((x) => !x.done));
});

test('the scrap cart: a quarter of the Market worth, materials only', () => {
    assert.equal(scrapPrice('cobblestone'), 5);
    assert.equal(scrapPrice('coal'), 25);
    assert.equal(scrapPrice('ember_fox'), 0);
    let s = give(player(), { cobblestone: 30 });
    const coins = s.coins;
    s = applyOp(s, { type: 'scrapSell', id: 'cobblestone', n: 30 }, ctx()).save;
    assert.equal(s.coins, coins + 150);
    assert.equal(s.stacks.cobblestone, undefined);
    assert.equal(s.mining.scrapped, 150);
    assert.throws(() => applyOp(s, { type: 'scrapSell', id: 'cobblestone', n: 1 }, ctx()), /You have 0/);
});

test('supplies in the shared mine: put on dug floor once a cell; a support doubles hits near it; dynamite breaks round rock, all its finds the thrower\'s', async () => {
    let value = null;
    const store = { get: () => value, set: (v) => { value = structuredClone(v); } };
    const db = memoryDb(store);
    let seeds = 700;
    const send = (user, ops, now = NOW) => play({ user, ops, db, now, seed: () => seeds++ });
    for (const user of ['ana', 'ben']) {
        await send(user, []);
        const v = structuredClone(value);
        v.saves[user].data.player = { xp: playerXpFor(unlockLevel('mountains')) };
        v.saves[user].data.mining = { ...v.saves[user].data.mining, kit: { support: 2, lantern: 1, rail: 20, dynamite: 1 } };
        store.set(v);
    }
    const lay = mineLayout(DAY);
    const reached = reachedFloor(lay, new Map());
    const cell = lay.kinds.findIndex((_, i) => canHit(lay, new Map(), i, reached));
    const near = (a, b) => (cellXY(a)[0] - cellXY(b)[0]) ** 2 + (cellXY(a)[1] - cellXY(b)[1]) ** 2 <= 16;
    const floor = [...reached].filter((c) => cellXY(c)[1] < 94).sort((a, b) => Number(near(b, cell)) - Number(near(a, cell)));
    // a support on the floor: everybody sees it; nobody can put another on that cell
    const put = (await send('ana', [{ type: 'minePut', kind: 'support', cells: [floor[0]] }])).body.results[0];
    assert.ok(!put.error, put.error);
    assert.deepEqual(put.result.put, [floor[0]]);
    const look = (await send('ben', [{ type: 'mineLook' }])).body.results[0].result;
    assert.deepEqual(look.things, [[floor[0], 's']]);
    assert.equal(readThings('12:s,30:r').get(30), 'rail');
    const twice = (await send('ben', [{ type: 'minePut', kind: 'lantern', cells: [floor[0]] }])).body.results[0];
    assert.match(twice.error, /dug floor|first/);
    const rock = (await send('ben', [{ type: 'minePut', kind: 'rail', cells: [lay.kinds.findIndex((_, i) => canHit(lay, new Map(), i))] }])).body.results[0];
    assert.ok(rock.error, 'not on rock');
    // a swing beside the support counts double on the rock, and once at the pace
    assert.equal(hitTimes(new Map([[floor[0], 'support']]), cell), 2);
    const hit = (await send('ben', [{ type: 'mineHit', hits: [[cell, 1]] }], NOW + 60e3)).body.results[0];
    assert.ok(!hit.error, hit.error);
    assert.equal(lay.kinds[cell], 'dirt', '(as soft as a Wooden Pickaxe: its swing in full)');
    assert.deepEqual(hit.result.done, [[cell, Math.min(2 * UNIT, hpOf(lay.kinds[cell]))]], 'two hits, in eighths');
    assert.equal(hit.result.used, 1);
    // dynamite on rock beside the floor: the rock round it gives way, its finds to the thrower; one stick used
    const target = lay.kinds.findIndex((_, i) => canHit(lay, new Map(), i, reached) && i !== cell && Math.abs(i - cell) > 2 * COLS);
    const cells = blastCells(lay, new Map(), target);
    assert.ok(cells.length >= 9, `${cells.length}`);
    const boom = (await send('ana', [{ type: 'mineHit', hits: [], blast: target }], NOW + 70e3)).body.results[0];
    assert.ok(!boom.error, boom.error);
    assert.deepEqual([...boom.result.blasted].sort((a, b) => a - b), [...cells].sort((a, b) => a - b));
    assert.ok(boom.result.finds.length >= cells.length - 1, `${boom.result.finds.length} of ${cells.length}`);
    assert.equal(value.saves.ana.data.mining.kit.dynamite, undefined);
    const again = (await send('ana', [{ type: 'mineHit', hits: [], blast: target - COLS }], NOW + 80e3)).body.results[0];
    assert.match(again.error, /no dynamite/);
    // the owner's page: the day in short (cells broken, players, things)
    const v = structuredClone(value);
    v.owners = ['ana'];
    store.set(v);
    const stats = await db.statsRead('ana', 7, NOW + 90e3, []);
    const [day, broken, hits, players, n] = stats.mine[0];
    assert.equal(day, `${DAY}v${MINE_V}`);
    assert.ok(broken.split(',').length >= cells.length);
    assert.ok(hits > 0 && players === 2 && n === 1, JSON.stringify(stats.mine[0]));
    // the next day's first hits keep the day before the last in short
    await send('ben', [{ type: 'mineHit', hits: [[cell, 1]] }], NOW + 2 * 86400e3);
    await send('ben', [{ type: 'mineHit', hits: [[mineLayout('2027-03-12').kinds.findIndex((_, i) => canHit(mineLayout('2027-03-12'), new Map(), i)), 1]] }], NOW + 2 * 86400e3 + 1000);
    const later = await db.statsRead('ana', 7, NOW + 2 * 86400e3 + 2000, []);
    assert.ok(later.mine.some((r) => r[0] === `${DAY}v${MINE_V}` && r[3] === 2), JSON.stringify(later.mine.map((r) => [r[0], r[3]])));
});

test('a save\'s mining: what is not sound is dropped', () => {
    const m = cleanMining({ kit: { rail: 5, support: -1, cannon: 3 }, orders: { day: DAY, level: 3, ids: ['nope'], rolls: [0], done: [false], rerolls: 0 }, filled: 2 });
    assert.deepEqual(m.kit, { rail: 5 });
    assert.equal(m.orders, null);
    assert.equal(m.filled, 2);
});

test('a rock of any floor takes one database call at most (HIT_MOST), the same cap in the SQL and the stand-in', async () => {
    const { HIT_MOST, hpOf, isRock } = await import('../js/game/mine.js');
    for (let f = 1; f <= 6; f++) for (const kind of Object.keys(T.mining.hp)) if (isRock(kind)) assert.ok(hpOf(kind, f) <= HIT_MOST, `${kind} on floor ${f}`);
    const sql = readFileSync(new URL('../tools/supabase/schema.sql', import.meta.url), 'utf8');
    assert.match(sql, new RegExp(`if p_n < 1 or p_n > ${HIT_MOST} or p_hp < 1 then\\s+raise exception 'mine_hit: not a hit'`));
    const mem = readFileSync(new URL('../server/memory-db.js', import.meta.url), 'utf8');
    assert.match(mem, new RegExp(`if \\(n < 1 \\|\\| n > ${HIT_MOST} \\|\\| hp < 1\\) throw new Error\\('mine_hit: not a hit'\\)`));
});
