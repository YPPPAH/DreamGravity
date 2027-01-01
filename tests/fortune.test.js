// The Fortune Stone and its shards (R16-7, the owner's pick of 2027-01-01: js/game/fortune.js, js/data/tuning/fortune.js):
// the shard in 1 rock in 250 but dirt and chests, on dice of its own; the Stone made at the tool shed, raised to +5, each
// step a floor deeper and more finds there; the Heart of the Mountain's Fortune at 50 on top; the page's foretelling and
// the server's move alike; the stats page's counts.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { T } from '../js/data/tuning.js';
import { CARDS } from '../js/data/cards.js';
import { setFeature, offFor } from '../js/data/features.js';
import { mineLayout, hpAt, isRock, sides, mineKey, canHit, rollFinds, newMining, miningXpFor, xpOf } from '../js/game/mine.js';
import { swingsFor } from '../js/game/pickaxes.js';
import { SHARD, STONE, stoneMax, stoneRock, stoneLevelOf, heldStone, stoneLevel, stoneFloor, stoneTimes, stoneNext, stoneWhy, shardOn, withStone, rockFinds, stonePicks, shardInOf } from '../js/game/fortune.js';
import { withFortune } from '../js/game/minetreasure.js';
import { treasureBonuses, treasurePct } from '../js/game/event.js';
import { isRelic } from '../js/game/cards.js';
import { newSave, validate } from '../js/game/save.js';
import { applyOp, mintPlan } from '../js/game/ops.js';
import { playerXpFor, unlockLevel } from '../js/game/player.js';
import { profileOf } from '../js/game/profile.js';
import { packCard } from '../js/game/cardrows.js';
import { cleanCard, slimCard, markOf } from '../js/game/livetrade.js';
import { dropsOf, usesOf } from '../js/game/uses.js';
import { MINE_FINDS } from '../js/game/minelog.js';
import { play } from '../server/play.js';
import { memoryDb } from '../server/memory-db.js';
import { recorder } from '../server/record.js';
import { minersPart, recipesPart } from '../admin/mountains.js';
import { SOURCES, optsOf } from '../admin/drops.js';

setFeature('mountains', true);
const NOW = Date.UTC(2027, 2, 10, 12);
const DAY = '2027-03-10';
const ctx = (now = NOW) => ({ now, dateKey: new Date(now).toISOString().slice(0, 10) });
const xpAt = (L) => Array.from({ length: L - 1 }, (_, k) => miningXpFor(k + 1)).reduce((a, b) => a + b, 0);
const rocksOf = (lay) => lay.kinds.flatMap((k, i) => (isRock(k) && k !== 'gate' ? [[i, k]] : []));
const idsOf = (save, cards) => cards.map((c) => c.id ?? save.cards[c.uid].id);
/** A save at the Mountains (Mining level 50, the Orichalcum pickaxe), down to `floor` today, holding a Stone at `level`
 *  (0: none) and `held` (treasure ids). */
function saveAt(seed, floor = 1, level = 0, held = []) {
    const s = newSave(seed, NOW);
    s.player.xp = playerXpFor(unlockLevel('mountains'));
    s.mining = { ...newMining(), xp: xpAt(50), pick: 'orichalcum', ...(floor > 1 ? { down: { [DAY]: floor } } : {}) };
    if (level) s.cards['fortune_stone#1'] = { id: STONE, n: 1, q: {}, xp: 0, u: level };
    held.forEach((id, k) => { s.cards[`${id}#${k + 1}`] = { id, n: k + 1, q: {}, xp: 0 }; });
    return s;
}
/** A day's rocks of a floor broken in one move, as claimed (the server's), the finds of each by cell. */
function breakAll(s, floor, n = 1200) {
    const lay = mineLayout(DAY, floor);
    const claims = rocksOf(lay).slice(0, n).map(([cell]) => [DAY, cell, hpAt(lay, cell), true, ...(floor > 1 ? [floor] : [])]);
    return applyOp(s, { type: 'mineHit', done: [], claims, ...(floor > 1 ? { floor, day: DAY } : {}), serials: Array.from({ length: 40 }, (_, k) => k + 1) }, ctx());
}

test('the two cards: the Fortune Shard a Rare gem of the mine (made: no pack, no merchant), the Fortune Stone an Epic relic of the tool shed; their pictures', () => {
    assert.deepEqual([CARDS[SHARD].name, CARDS[SHARD].kind, CARDS[SHARD].rarity, CARDS[SHARD].type, CARDS[SHARD].source, CARDS[SHARD].made], ['Fortune Shard', 'material', 'rare', 'gem', 'mine', true]);
    assert.equal(CARDS[SHARD].floor, undefined, 'every floor\'s');
    assert.deepEqual([CARDS[STONE].name, CARDS[STONE].kind, CARDS[STONE].rarity, CARDS[STONE].source, CARDS[STONE].type], ['Fortune Stone', 'treasure', 'epic', 'shed', 'magic']);
    assert.ok(isRelic(STONE), 'a relic: tradeable, numbered');
    assert.ok(MINE_FINDS.includes(SHARD) && !MINE_FINDS.includes(STONE), 'the shard on the Mine log, the Stone made');
    for (const id of [SHARD, STONE]) {
        const png = readFileSync(`assets/art/${id}.png`);
        assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [48, 36], `${id}'s picture`);
        readFileSync(`assets/sil/${id}.png`);
    }
    // where each comes from and goes (a card's page, the Library's index)
    assert.deepEqual(dropsOf(SHARD).map((d) => [d.at, d.pct, d.per, d.note]), [250, 150, 90, 50, 30, 12].map((n, k) => ['mine', 100 / n, 'rock', `Floor ${k + 1}`]), 'a line a floor (R16-10)');
    assert.deepEqual(dropsOf(STONE).map((d) => [d.at, d.from]), [['toolshed', [{ card: SHARD, n: 5 }, { card: 'iron_ingot', n: 5 }, { coins: 5000 }]]]);
    assert.equal(usesOf(SHARD).filter((u) => u.at === 'toolshed').length, 5, 'each step');
});

test('the owner\'s steps: make +1 then +2 to +5, each its shards, 5 ingots and coins, a floor deeper and its finds', () => {
    // (the shards likelier each floor down, R16-10; +4 and +5 50 and 80 shards since, "maybe the highest tiers of the
    // fortune stone need more shards to be fair": the owner, 2027-01-01)
    assert.deepEqual(T.fortune.shardIn, [250, 150, 90, 50, 30, 12]);
    assert.deepEqual(T.fortune.steps.map((st) => [st.needs, st.coins, st.times]), [
        [{ fortune_shard: 5, iron_ingot: 5 }, 5000, 1.6],
        [{ fortune_shard: 10, silver_ingot: 5 }, 15000, 3.7],
        [{ fortune_shard: 15, cobalt_ingot: 5 }, 40000, 9.4],
        [{ fortune_shard: 50, platinum_ingot: 5 }, 80000, 11.7],
        [{ fortune_shard: 80, orichalcum_ingot: 5 }, 150000, 28.6]]);
    for (const st of T.fortune.steps) for (const id of Object.keys(st.needs)) assert.ok(CARDS[id], id);
    assert.equal(stoneMax(), 5);
    assert.deepEqual([1, 2, 3, 4, 5].map(stoneFloor), [2, 3, 4, 5, 6]);
});

test('the Stone\'s finds by floor: x1 on floor 1 and without one; on a floor its step\'s; past its deepest, its deepest\'s', () => {
    const table = [0, 1, 2, 3, 4, 5].map((level) => [1, 2, 3, 4, 5, 6].map((f) => stoneTimes(level, f)));
    assert.deepEqual(table, [
        [1, 1, 1, 1, 1, 1],
        [1, 1.6, 1.6, 1.6, 1.6, 1.6],
        [1, 1.6, 3.7, 3.7, 3.7, 3.7],
        [1, 1.6, 3.7, 9.4, 9.4, 9.4],
        [1, 1.6, 3.7, 9.4, 11.7, 11.7],
        [1, 1.6, 3.7, 9.4, 11.7, 28.6]]);
    // a rock's cards so many times over: the whole copies each, one more in the part of a hundred; coins and packs as they are
    const r = { cards: ['coal', 'iron_ore'], coins: 9, packs: { mining: 1 } };
    let got = 0, n = 0;
    for (let cell = 0; cell < 3000; cell++) {
        const x = withStone(r, 5, DAY, cell, 'iron', 4, 3);
        for (const id of ['coal', 'iron_ore']) {
            const k = x.cards.filter((c) => c === id).length;
            assert.ok(k === 9 || k === 10, `${k}`);
            got += k; n++;
        }
        assert.equal(x.stone, x.cards.length - 2);
        assert.deepEqual([x.coins, x.packs], [9, { mining: 1 }]);
        assert.deepEqual(withStone(r, 5, DAY, cell, 'iron', 4, 3), x, 'the same dice each time (the page\'s and the server\'s)');
    }
    assert.ok(Math.abs(got / n - 9.4) < 0.05, `${got / n}`);
    assert.equal(withStone(r, 5, DAY, 3, 'iron', 1, 5), r, 'floor 1 as it is');
    assert.equal(withStone(r, 5, DAY, 3, 'iron', 4, 0), r, 'without one');
    for (const kind of ['dirt', 'chest', 'bigchest']) assert.equal(withStone(r, 5, DAY, 3, kind, 4, 5), r, kind);
});

test('the Stone by the pickaxe dug with (R16-9, the owner\'s "the harder the stone"): the Adamantite and Orichalcum Pickaxes their own', () => {
    const at = (pick) => [1, 2, 3, 4, 5].map((level) => stoneTimes(level, level + 1, pick));
    for (const pick of [null, 'stone', 'iron', 'gold', 'obsidian', 'nope']) assert.deepEqual(at(pick), [1.6, 3.7, 9.4, 11.7, 28.6], String(pick));
    assert.deepEqual(at('adamantite'), [1.6, 3.3, 6.8, 8.5, 28.6]);
    assert.deepEqual(at('orichalcum'), [1.2, 3.0, 6.0, 6.1, 18.5]);
    assert.deepEqual(stonePicks(), ['adamantite', 'orichalcum']);
    for (const id of stonePicks()) assert.ok(T.pickaxes.tiers[id], id);
    assert.equal(stoneTimes(5, 1, 'orichalcum'), 1, 'floor 1 as it is');
    assert.equal(stoneTimes(2, 6, 'orichalcum'), 3.0, 'past its deepest step, that step\'s');
    // a rock broken goes by the save's pickaxe, the page's and the server's alike (rockFinds reads it)
    const lay = mineLayout(DAY, 5), rocks = rocksOf(lay).filter(([, k]) => stoneRock(k)).slice(0, 400);
    const count = (pick) => rocks.reduce((a, [cell, kind]) => {
        const s = saveAt(3); s.mining = { ...(s.mining || {}), pick };
        return a + (rockFinds(s, DAY, cell, kind, 5, { level: 50, stone: 5, now: NOW }).stone || 0);
    }, 0);
    const iron = count('iron'), adam = count('adamantite'), ori = count('orichalcum');
    assert.ok(iron > adam && adam > ori && ori > 0, `${iron} ${adam} ${ori}`);
});

test('the Fortune Shard: 1 rock in 250 of those it lies in on floor 1, likelier each floor down (R16-10), on dice of its own; never dirt, chests or the way down', () => {
    assert.deepEqual(['stone', 'hard', 'coal', 'iron', 'gem', 'geode', 'fossil', 'crystal'].map(stoneRock), Array(8).fill(true));
    assert.deepEqual(['dirt', 'chest', 'bigchest', 'gate', 'wall', 'empty'].map(stoneRock), Array(6).fill(false));
    for (const [floor, oneIn] of [[1, 250], [2, 150], [3, 90], [4, 50], [5, 30], [6, 12], [7, 12]]) {
        let on = 0;
        const n = 100000;
        for (let k = 0; k < n; k++) if (shardOn(k % 13, DAY, k, 'stone', floor)) on++;
        assert.ok(Math.abs(on / n - 1 / oneIn) < 0.15 / oneIn + 0.0003, `floor ${floor}: ${on} of ${n}`);
        assert.equal(shardInOf(floor), oneIn);
    }
    for (let k = 0; k < 20000; k++) for (const kind of ['dirt', 'chest', 'bigchest', 'gate']) assert.equal(shardOn(1, DAY, k, kind, 1), false);
    // the Stone and Fortune do not make it more: one shard at most a rock
    const lay = mineLayout(DAY, 4);
    for (const [cell, kind] of rocksOf(lay).slice(0, 1500)) {
        const r = rockFinds(saveAt(3), DAY, cell, kind, 4, { level: 50, stone: 5, fortune: 50, now: NOW });
        assert.equal(r.cards.filter((c) => c === SHARD).length, shardOn(3, DAY, cell, kind, 4) ? 1 : 0);
        assert.equal(!!r.shard, shardOn(3, DAY, cell, kind, 4));
    }
});

test('the Heart of the Mountain: Fortune 50 (R16-7), on top of the Stone (after its copies)', () => {
    assert.deepEqual(treasureBonuses().mountain_heart, { fortunePct: 50 });
    assert.equal(treasurePct(saveAt(1, 1, 0, ['mountain_heart']), 'fortunePct', NOW), 50);
    const r = { cards: ['cobalt_ore'], coins: 0, packs: {} };
    const lucky = [...Array(500).keys()].find((cell) => withFortune(withStone(r, 8, DAY, cell, 'cobalt', 4, 3), 8, DAY, cell, 4, 50).cards.length > 10);
    assert.ok(lucky !== undefined);
    const stoned = withStone(r, 8, DAY, lucky, 'cobalt', 4, 3);
    assert.deepEqual(withFortune(stoned, 8, DAY, lucky, 4, 50).cards.length, 2 * stoned.cards.length);
});

test('made at the tool shed by one who holds none (+1, a numbered card), raised a step at a time to +5 with each step\'s cards and coins', () => {
    let s = saveAt(4);
    s.coins = 300000;
    assert.equal(stoneLevel(s), 0);
    assert.deepEqual(stoneNext(s), { to: 1, needs: { fortune_shard: 5, iron_ingot: 5 }, coins: 5000 });
    assert.equal(stoneWhy(s), 'It takes 5 more Fortune Shard and 5 more Iron Ingot.');
    assert.throws(() => applyOp(s, { type: 'stoneMake' }, ctx()), /5 more Fortune Shard/);
    s.stacks = { fortune_shard: 165, iron_ingot: 5, silver_ingot: 5, cobalt_ingot: 5, platinum_ingot: 5, orichalcum_ingot: 6 };
    assert.deepEqual(mintPlan(s, { type: 'stoneMake' }, NOW).length, 1, 'a number for the one made');
    let r = applyOp(s, { type: 'stoneMake', serials: [7] }, ctx());
    s = r.save;
    const stone = heldStone(s);
    assert.deepEqual([stone.id, stone.n, stone.u, r.result.to, r.result.coins], [STONE, 7, 1, 1, 5000]);
    assert.deepEqual([s.coins, s.stacks.fortune_shard, s.stacks.iron_ingot], [295000, 160, undefined]);
    assert.deepEqual(mintPlan(s, { type: 'stoneMake' }, NOW), [], 'raised: no number');
    for (const [to, ingot, shards, coins] of [[2, 'silver_ingot', 10, 15000], [3, 'cobalt_ingot', 15, 40000], [4, 'platinum_ingot', 50, 80000], [5, 'orichalcum_ingot', 80, 150000]]) {
        const before = { coins: s.coins, shards: s.stacks.fortune_shard || 0 };
        r = applyOp(s, { type: 'stoneMake' }, ctx());
        s = r.save;
        assert.deepEqual([r.result.to, stoneLevel(s), Object.values(s.cards).filter((c) => c.id === STONE).length], [to, to, 1], `+${to}`);
        assert.deepEqual([before.coins - s.coins, before.shards - (s.stacks.fortune_shard || 0), s.stacks[ingot] || 0], [coins, shards, ingot === 'orichalcum_ingot' ? 1 : 0]);
    }
    assert.equal(s.cards[r.result.uid].n, 7, 'the same card raised');
    assert.throws(() => applyOp(s, { type: 'stoneMake' }, ctx()), /at \+5 already/);
    // short of coins: refused, nothing taken
    const poor = saveAt(5);
    poor.stacks = { fortune_shard: 5, iron_ingot: 5 };
    poor.coins = 4999;
    assert.throws(() => applyOp(poor, { type: 'stoneMake' }, ctx()), /You need 1 more coins/);
    // two held (one traded in): the best one is the one that counts and is raised; a locked one too (rule 13)
    const two = saveAt(6, 1, 0);
    two.cards['fortune_stone#3'] = { id: STONE, n: 3, q: {}, xp: 0, u: 1 };
    two.cards['fortune_stone#9'] = { id: STONE, n: 9, q: {}, xp: 0, u: 2, lock: true };
    two.stacks = { fortune_shard: 15, cobalt_ingot: 5 };
    two.coins = 40000;
    assert.equal(stoneLevel(two), 2);
    const up = applyOp(two, { type: 'stoneMake' }, ctx()).save;
    assert.deepEqual([up.cards['fortune_stone#9'].u, up.cards['fortune_stone#3'].u], [3, 1]);
    // its switch (the tool shed's rack)
    assert.equal(offFor({ type: 'stoneMake' }), null);
});

test('a save keeps its Stone\'s level (+1 to +5), and drops a wrong one', () => {
    const s = saveAt(7);
    s.cards['fortune_stone#1'] = { id: STONE, n: 1, q: {}, xp: 0, u: 4 };
    s.cards['fortune_stone#2'] = { id: STONE, n: 2, q: {}, xp: 0, u: 99 };
    s.cards['fortune_stone#3'] = { id: STONE, n: 3, q: {}, xp: 0, u: 'x' };
    s.cards['mountain_heart#4'] = { id: 'mountain_heart', n: 4, q: {}, xp: 0, u: 3 };
    const v = validate(structuredClone(s));
    assert.deepEqual(['fortune_stone#1', 'fortune_stone#2', 'fortune_stone#3', 'mountain_heart#4'].map((k) => v.cards[k].u), [4, 5, undefined, undefined]);
    assert.equal(stoneLevelOf(v.cards['fortune_stone#3']), 1, 'one with none: as made');
    // the cards kept in rows (js/game/cardrows.js) keep it too
    assert.equal(packCard('fortune_stone#1', s.cards['fortune_stone#1']).u, 4);
    // and a trade's window (js/game/livetrade.js): as the server has it, so the trade is not refused as changed
    const sent = cleanCard(slimCard(s.cards['fortune_stone#1']));
    assert.equal(sent.u, 4);
    assert.equal(markOf(sent), markOf(s.cards['fortune_stone#1']));
    assert.equal(cleanCard(slimCard({ ...s.cards['fortune_stone#1'], u: 9 })).u, undefined);
});

test('the move: each rock\'s finds as the page foretells them (rockFinds), the Stone\'s on its floors, XP, coins and packs as without it', () => {
    for (const [floor, level] of [[1, 5], [2, 1], [3, 3], [4, 3], [6, 5]]) {
        const without = breakAll(saveAt(21, floor), floor);
        const out = breakAll(saveAt(21, floor, level), floor);
        const times = stoneTimes(level, floor, 'orichalcum');       // (saveAt's pickaxe: R16-9)
        let base = 0, more = 0;
        out.result.finds.forEach((f, k) => {
            const w = without.result.finds[k];
            assert.equal(f.cell, w.cell);
            const ids = idsOf(out.save, f.cards);
            const page = rockFinds(saveAt(21, floor, level), DAY, f.cell, f.kind, floor, { level: 50, stone: level, fortune: 0, now: NOW });
            assert.deepEqual(ids.filter((id) => !CARDS[id] || CARDS[id].kind !== 'treasure'), page.cards.filter((id) => CARDS[id].kind !== 'treasure'), `floor ${floor}, cell ${f.cell}: as the page foretells it`);
            assert.deepEqual([f.coins, f.packs], [w.coins, w.packs], 'coins and packs as they are');
            assert.equal(f.stone || 0, page.stone || 0);
            base += idsOf(without.save, w.cards).filter((id) => id !== SHARD && CARDS[id].kind !== 'treasure').length;
            more += f.stone || 0;
        });
        assert.equal(out.result.xp, without.result.xp, 'Mining XP as it is');
        assert.equal(out.save.mining.stoneAdded || 0, more, 'counted on the save');
        if (times === 1) assert.equal(more, 0, `floor ${floor}`);
        else assert.ok(Math.abs((base + more) / base - times) < times * 0.08, `floor ${floor}: x${((base + more) / base).toFixed(2)} of x${times}`);
    }
});

/** A play server with players at Mining 50 (`users`: each one's [seed, Stone level, floor]), down to its floor today. */
async function world(users) {
    let value = null;
    const store = { get: () => value, set: (v) => { value = structuredClone(v); } };
    const db = memoryDb(store);
    let seeds = 500;
    const send = (user, ops, now = NOW) => play({ user, ops, db, now, seed: () => seeds++ });
    for (const [user, [seed, level, floor, stacks = {}, coins = 0]] of Object.entries(users)) {
        await send(user, []);
        const v = structuredClone(value);
        const data = v.saves[user].data;
        data.player = { xp: playerXpFor(unlockLevel('mountains')) };
        data.mining = { ...newMining(), xp: xpAt(50), pick: 'orichalcum', ...(floor > 1 ? { down: { [DAY]: floor } } : {}) };
        data.seed = seed;
        data.stacks = { ...(data.stacks || {}), ...stacks };
        data.coins = coins;
        data.profile = { name: user, look: profileOf(data).look };
        if (level) v.saveCards[user]['fortune_stone#900'] = packCard('fortune_stone#900', { id: STONE, n: 900, q: {}, xp: 0, u: level });
        store.set(v);
    }
    const dig = (floor, cell) => {
        const lay = mineLayout(DAY, floor), g = lay.g;
        const from = new Map([[g.start, -1]]);
        const todo = [g.start];
        while (todo.length && !from.has(cell)) {
            const i = todo.shift();
            for (const j of sides(i, g)) if (!from.has(j) && lay.kinds[j] !== 'wall' && j !== lay.gate) { from.set(j, i); todo.push(j); }
        }
        const v = structuredClone(value);
        const m = v.mine[mineKey(DAY, floor)] ||= { cells: {}, by: {} };
        for (let i = from.get(cell); i >= 0; i = from.get(i)) if (isRock(lay.kinds[i])) m.cells[i] = { hits: hpAt(lay, i), hp: hpAt(lay, i) };
        store.set(v);
        assert.ok(canHit(lay, new Map(Object.entries(m.cells).map(([i, c]) => [Number(i), c.hits])), cell), `${cell} can be hit now`);
    };
    const res = async (user, op, now) => (await send(user, [op], now)).body;
    return { send, res, get: () => value, dig };
}

test('the server: a rock on floor 3 with a Stone at +2 gives what the page foretold, a shard on the first floor too; the Stone made there, numbered for the whole game', async () => {
    const lay = mineLayout(DAY, 3);
    // a rock of cards on floor 3, and a first-floor rock with a shard in it, for seeds 61 and 62
    const cell = rocksOf(lay).find(([c, k]) => stoneRock(k) && rollFinds(61, DAY, c, k, 3, 50).cards.length)[0];
    const lay1 = mineLayout(DAY);
    let seed = 62, shardCell = null;
    for (; shardCell === null; seed++) shardCell = rocksOf(lay1).find(([c, k]) => shardOn(seed, DAY, c, k, 1))?.[0] ?? null;
    seed--;
    const w = await world({ ana: [61, 2, 3], ben: [seed, 0, 1, { fortune_shard: 4, iron_ingot: 5 }, 5000], cat: [63, 0, 1, { fortune_shard: 5, iron_ingot: 5 }, 5000] });
    w.dig(3, cell);
    const kind = lay.kinds[cell];
    const h = await w.res('ana', { type: 'mineHit', hits: [[cell, swingsFor('orichalcum', kind, 3)]], day: DAY, floor: 3 }, NOW);
    const r = h.results[0];
    assert.ok(!r.error, r.error);
    const f = r.result.finds[0];
    const page = rockFinds({ seed: 61, cards: {}, mining: { pick: 'orichalcum' } }, DAY, cell, kind, 3, { level: 50, stone: 2, fortune: 0, now: NOW });
    assert.deepEqual(idsOf(h.save, f.cards), page.cards);
    assert.ok(page.stone > 0 || rollFinds(61, DAY, cell, kind, 3, 50).cards.length * 2.7 >= page.cards.length);
    assert.equal(f.stone || 0, page.stone || 0);
    // ben: a shard from the first floor's rock
    w.dig(1, shardCell);
    const sk = lay1.kinds[shardCell];
    const hb = await w.res('ben', { type: 'mineHit', hits: [[shardCell, swingsFor('orichalcum', sk)]], day: DAY }, NOW);
    assert.ok(!hb.results[0].error, hb.results[0].error);
    assert.ok(idsOf(hb.save, hb.results[0].result.finds[0].cards).includes(SHARD));
    assert.equal(hb.save.stacks.fortune_shard, 5);
    assert.equal(hb.save.mining.log?.[SHARD], 1, 'on the Mine log');
    // both make one: the whole game's numbers, 1 and 2
    const mb = await w.res('ben', { type: 'stoneMake' }, NOW + 1000);
    assert.ok(!mb.results[0].error, mb.results[0].error);
    const mc = await w.res('cat', { type: 'stoneMake' }, NOW + 2000);
    assert.ok(!mc.results[0].error, mc.results[0].error);
    const made = [mb, mc].map((x) => x.save.cards[x.results[0].result.uid]);
    assert.deepEqual(made.map((c) => [c.id, c.u, c.n]), [[STONE, 1, 1], [STONE, 1, 2]]);
    assert.deepEqual([mb.save.coins, mb.save.stacks.fortune_shard, mb.save.stacks.iron_ingot], [0, undefined, undefined]);
    // a second one: refused for want of shards, not a second Stone
    const again = await w.res('cat', { type: 'stoneMake' }, NOW + 3000);
    assert.match(again.results[0].error || '', /10 more Fortune Shard/);
});

test('the stats page: shards found, Stones made and raised, the cards the Stone added by floor; the drop table and the recipes', () => {
    const rec = recorder();
    const base = { coins: 0, packs: {}, cards: {}, stacks: {}, dust: 0, settings: {}, badges: [], seen: [], luck: { xp: 0, paid: 0 }, fishing: { xp: 0 } };
    const mv = (op, result) => rec.move(base, base, op, result, NOW);
    mv({ type: 'mineHit' }, { finds: [{ cell: 1, cards: [], coins: 0, packs: {}, shard: true }, { cell: 2, floor: 3, cards: [], coins: 0, packs: {}, stone: 5 }, { cell: 3, floor: 3, cards: [], coins: 0, packs: {}, stone: 2 }, { cell: 4, cards: [], coins: 0, packs: {} }] });
    mv({ type: 'stoneMake' }, { to: 1, coins: 5000, uid: 'x' });
    mv({ type: 'stoneMake' }, { to: 2, coins: 15000, uid: 'x' });
    const { all } = rec.rows();
    assert.deepEqual([all['mine.shard'], all['mine.stone.3'], all['mine.stone.added.3'], all['stone.make.1'], all['stone.make.2'], all['mine.rocks']], [1, 2, 7, 1, 1, 4]);
    const text = (html) => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
    const b = { sums: all, did: [], days: 1, live: '2026-12-01', today: '2026-12-31', now: NOW, daily: [], made: [], players: [{ name: 'Ana', mine: 500, mineCells: 3, mineWork: { log: { fortune_shard: 3 }, stoneAdded: 41 } }] };
    const miners = minersPart({ b, p: [{ name: 'Ana' }], ui: {} });
    assert.ok(!/undefined|NaN|\[object|Infinity/.test(miners));
    assert.match(text(miners), /Fortune Shards found: 1 \(1 in 4 of the 4 rocks broken; for the stone and ore rocks alone 250 \/ 150 \/ 90 \/ 50 \/ 30 \/ 12 on floors 1 to 6\)/);
    assert.match(text(miners), /Fortune Stones made: 1 , raised to \+2 1, to \+3 0/);
    assert.match(text(miners), /cards the Stone added: 7 \(floor 3 7 on 2 rocks\)/);
    assert.match(text(miners), /Ana .* 3 41 /, 'each player\'s shards and the Stone\'s cards');
    const recipes = text(recipesPart());
    assert.match(recipes, /\+4 5 x11\.7 x8\.5 x6\.1 50 Fortune Shard 5 Platinum Ingot 80,000/);
    assert.match(recipes, /Fortune, 50%, on top/);
    // the drop table: the shard in the rolls, the Stone's and the Heart's lines
    const src = SOURCES.find((x) => x.id === 'mine.rock');
    let shards = 0;
    for (let i = 0; i < 20000; i++) shards += src.roll({ base: 9, i, o: optsOf(src, { kind: 'stone' }) }).filter(([k]) => k.includes(SHARD)).length;
    assert.ok(Math.abs(shards / 20000 - 1 / 250) < 0.0015, `${shards}`);
    const rare = src.rare().join(' ');
    assert.match(rare, /x1\.6 on floor 2, x3\.7 on floor 3, x9\.4 on floor 4, x11\.7 on floor 5, x28\.6 on floor 6/);
    assert.match(rare, /in 50 of a hundred rocks broken its cards come twice/);
});
