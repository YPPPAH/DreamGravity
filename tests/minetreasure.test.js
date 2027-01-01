// The mine's two treasures (js/game/minetreasure.js; their numbers js/data/tuning/mining.js treasureIn, treasureBonus):
// one rock broken in a million holds one, any kind, either floor, for the player whose hit breaks it, besides its finds,
// on dice of their own; numbered for the whole game, keeping who found it, told to everybody. Held: the Heart of the
// Mountain's Fortune (a rock's cards once more in 10 of a hundred), the Dragon Fossil's 10% more Mining XP. (The owner's
// design, 2026-12-25.) The rate is tested with T.mining.treasureIn lowered for the test, put back after.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { T } from '../js/data/tuning.js';
import { CARDS } from '../js/data/cards.js';
import { setFeature } from '../js/data/features.js';
import { mineLayout, hpAt, isRock, sides, mineKey, canHit, rollFinds, newMining, miningXpFor, xpOf } from '../js/game/mine.js';
import { swingsFor } from '../js/game/pickaxes.js';
import { MINE_TREASURES, rollTreasure, fortuneOn, withFortune, fossilXp, rockXp, claimTreasures } from '../js/game/minetreasure.js';
import { treasurePct, treasureBonuses } from '../js/game/event.js';
import { boardOf, boardOrders } from '../js/game/minework.js';
import { newSave, validate } from '../js/game/save.js';
import { applyOp } from '../js/game/ops.js';
import { playerXpFor, unlockLevel } from '../js/game/player.js';
import { SHARD, withShard } from '../js/game/fortune.js';
import { profileOf } from '../js/game/profile.js';
import { packCard } from '../js/game/cardrows.js';
import { play } from '../server/play.js';
import { memoryDb } from '../server/memory-db.js';

setFeature('mountains', true);
const NOW = Date.UTC(2027, 2, 10, 12);
const DAY = '2027-03-10';
const ctx = (now = NOW) => ({ now, dateKey: new Date(now).toISOString().slice(0, 10) });
const xpAt = (L) => Array.from({ length: L - 1 }, (_, k) => miningXpFor(k + 1)).reduce((a, b) => a + b, 0);
/** Every rock cell of a floor's layout, with its kind: [[cell, kind]]. */
const rocksOf = (lay) => lay.kinds.flatMap((k, i) => (isRock(k) && k !== 'gate' ? [[i, k]] : []));
/** With T.mining.treasureIn as `n` while `fn` runs (the test's seam: the real number is put back). */
async function rarity(n, fn) {
    const was = T.mining.treasureIn;
    T.mining.treasureIn = n;
    try { return await fn(); } finally { T.mining.treasureIn = was; }
}
/** A save at the Mountains, holding `held` (treasure ids). */
function saveWith(seed, held = []) {
    const s = newSave(seed, NOW);
    s.player.xp = playerXpFor(unlockLevel('mountains'));
    held.forEach((id, k) => { s.cards[`${id}#${k + 1}`] = { id, n: k + 1, q: {}, xp: 0 }; });
    return s;
}
/** The ids of a find's cards, as the save holds them. */
const idsOf = (save, cards) => cards.map((c) => c.id ?? save.cards[c.uid].id);

test('two treasures of the mine: a gem and a stone, one rock in a million, what each gives, their pictures', () => {
    assert.deepEqual(MINE_TREASURES, ['mountain_heart', 'dragon_fossil']);
    assert.deepEqual(MINE_TREASURES.map((id) => [CARDS[id].name, CARDS[id].kind, CARDS[id].rarity, CARDS[id].source, CARDS[id].type]),
        [['Heart of the Mountain', 'treasure', 'treasure', 'mine', 'gem'], ['Dragon Fossil', 'treasure', 'treasure', 'mine', 'stone']]);
    assert.equal(T.mining.treasureIn, 1000000, 'as rare as the Lake\'s');
    // (twice the owner's 10 since 2026-12-26: every treasure's buff; the Heart's Fortune 50 since R16-7, 2027-01-01)
    assert.deepEqual(treasureBonuses().mountain_heart, { fortunePct: 50 });
    assert.deepEqual(treasureBonuses().dragon_fossil, { mineXpPct: 20 });
    for (const id of MINE_TREASURES) {
        const png = readFileSync(`assets/art/${id}.png`);
        assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [48, 36], `${id}'s card picture`);
    }
    // held: what treasurePct reads, one of each enough (more of the same add nothing)
    const s = saveWith(1, ['mountain_heart', 'mountain_heart', 'dragon_fossil']);
    assert.deepEqual([treasurePct(s, 'fortunePct', NOW), treasurePct(s, 'mineXpPct', NOW)], [50, 20]);
    assert.deepEqual([treasurePct(saveWith(1), 'fortunePct', NOW), treasurePct(saveWith(1), 'mineXpPct', NOW)], [0, 0]);
});

test('the dice: one rock in treasureIn, any kind, either floor, each treasure as likely, the same every time', async () => {
    const lay1 = mineLayout(DAY), lay2 = mineLayout(DAY, 2);
    // a few cells of every kind of rock, on both floors
    const pick = (lay) => Object.values(Object.groupBy(rocksOf(lay), ([, k]) => k)).flatMap((cells) => cells.slice(0, 4));
    const cells = [...pick(lay1).map(([c, k]) => [c, k, 1]), ...pick(lay2).map(([c, k]) => [c, k, 2])];
    const kinds = new Set(cells.map(([, k]) => k));
    assert.ok(kinds.size >= 15, `${kinds.size} kinds`);
    await rarity(40, () => {
        let n = 0;
        const got = {}, foundIn = new Set(), on1 = [], on2 = [];
        for (let seed = 1; seed <= 150; seed++) {
            for (const [cell, kind, floor] of cells) {
                const id = rollTreasure(seed, DAY, cell, floor);
                assert.equal(rollTreasure(seed, DAY, cell, floor), id, 'the same dice for the same rock');
                n++;
                if (id) { got[id] = (got[id] || 0) + 1; foundIn.add(kind); }
                if (floor === 1) { on1.push(!!id); on2.push(!!rollTreasure(seed, DAY, cell, 2)); }
            }
        }
        const all = Object.values(got).reduce((a, b) => a + b, 0);
        assert.ok(all / n > 1 / 40 * 0.8 && all / n < 1 / 40 * 1.2, `${all} in ${n} rocks`);
        assert.deepEqual(Object.keys(got).sort(), [...MINE_TREASURES].sort());
        for (const id of MINE_TREASURES) assert.ok(got[id] / all > 0.4 && got[id] / all < 0.6, `${id}: ${got[id]} of ${all}`);
        assert.deepEqual([...foundIn].sort(), [...kinds].sort(), 'in every kind of rock');
        assert.notDeepEqual(on1, on2, 'the same cell a floor down: other dice');
    });
    // the real number: hardly ever
    let real = 0;
    for (let seed = 1; seed <= 60; seed++) for (const [cell, , floor] of cells) if (rollTreasure(seed, DAY, cell, floor)) real++;
    assert.ok(real <= 1, `${real}`);
});

test('the move: a rock this player broke gives its treasure besides its finds, numbered, keeping who found it; a rock helped on, nothing', async () => {
    const lay = mineLayout(DAY);
    const [[a, ka], [b], [c]] = rocksOf(lay).filter(([, k]) => k === 'coal');
    await rarity(1, () => {          // (every rock holds one)
        const s = saveWith(7);
        s.profile = { ...s.profile, name: 'Ana' };
        const r = applyOp(s, { type: 'mineHit', done: [], claims: [[DAY, a, hpAt(lay, a), true], [DAY, b, hpAt(lay, b) - 1, false]] }, ctx());
        assert.equal(r.result.finds.length, 1, 'only the rock this player broke');
        const f = r.result.finds[0];
        assert.equal(f.cell, a);
        assert.deepEqual(idsOf(r.save, f.cards), rollFinds(7, DAY, a, ka).cards, 'its finds as they are');
        assert.equal(f.treasures.length, 1);
        const card = r.save.cards[f.treasures[0].uid];
        assert.equal(card.id, rollTreasure(7, DAY, a, 1));
        assert.equal(card.by, 'Ana', 'who found it');
        assert.equal(card.n, 1, 'the first of its kind (the server gives the number: below)');
        assert.ok(r.save.aura > NOW, 'a fire of gold round the finder');
        assert.equal(r.save.index[card.id].n, 1);
        assert.equal(validate(structuredClone(r.save)).cards[f.treasures[0].uid].by, 'Ana', 'a save keeps it');
        // claimed again: nothing more; the claims as the server's would be read, the same treasures
        const again = applyOp(r.save, { type: 'mineHit', done: [], claims: [[DAY, a, hpAt(lay, a), true]] }, ctx());
        assert.deepEqual(again.result.finds, []);
        assert.deepEqual(claimTreasures(r.save, { claims: [[DAY, a, 1, true], [DAY, c, 1, true], [DAY, c, 1, true], [DAY, b, 1, false]] }).map((t) => t.cell), [c]);
    });
    // and with the real number: the finds only
    const s = saveWith(7);
    const r = applyOp(s, { type: 'mineHit', done: [], claims: [[DAY, a, hpAt(lay, a), true]] }, ctx());
    assert.equal(rollTreasure(7, DAY, a, 1), null);
    assert.equal(r.result.finds[0].treasures, undefined);
});

/** A server with players at the Mountains (Mining level, pickaxe, seed and the treasures held), and a way dug to a cell. */
async function world(users) {
    let value = null;
    const store = { get: () => value, set: (v) => { value = structuredClone(v); } };
    const db = memoryDb(store);
    let seeds = 300;
    const send = (user, ops, now = NOW) => play({ user, ops, db, now, seed: () => seeds++ });
    for (const [user, [level, pick, seed, held = [], name = user]] of Object.entries(users)) {
        await send(user, []);
        const v = structuredClone(value);
        const data = v.saves[user].data;
        data.player = { xp: playerXpFor(unlockLevel('mountains')) };
        data.mining = { ...newMining(), xp: xpAt(level), pick };
        data.seed = seed;
        data.profile = { name, look: profileOf(data).look };
        held.forEach((id, k) => { v.saveCards[user][`${id}#${900 + k}`] = packCard(`${id}#${900 + k}`, { id, n: 900 + k, q: {}, xp: 0 }); });
        store.set(v);
    }
    /** Every rock on the way from where the floor is reached to beside `cell` given way. */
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

test('the server: the treasure comes with the rock as the page told it, numbered for the whole game, told to everybody', async () => {
    const lay = mineLayout(DAY);
    const [[a, ka], [b]] = rocksOf(lay).filter(([, k]) => k === 'coal');
    await rarity(1, async () => {
        const w = await world({ ana: [1, 'wooden', 11, [], 'Ana'], ben: [1, 'wooden', 12, [], 'Ben'] });
        w.dig(1, a);
        w.dig(1, b);
        // ana breaks a (a page may not send the card's number: the server's is used)
        const ha = await w.res('ana', { type: 'mineHit', hits: [[a, swingsFor('wooden', ka)]], day: DAY, serials: [77] }, NOW);
        const ra = ha.results[0];
        assert.ok(!ra.error, ra.error);
        assert.equal(ra.result.finds.length, 1);
        const f = ra.result.finds[0];
        // what the page told at the break (js/ui/mine.js foretell: the same dice by the save's seed)
        assert.deepEqual(idsOf(ha.save, f.cards), rollFinds(11, DAY, a, ka).cards);
        const card = ha.save.cards[f.treasures[0].uid];
        assert.deepEqual([card.id, card.n, card.by], [rollTreasure(11, DAY, a, 1), 1, 'Ana']);
        assert.ok(ha.save.aura > NOW);
        // ben breaks b: the next number of its kind, the whole game's (ben's own first)
        const hb = await w.res('ben', { type: 'mineHit', hits: [[b, swingsFor('wooden', 'coal')]], day: DAY }, NOW + 60e3);
        const rb = hb.results[0];
        assert.ok(!rb.error, rb.error);
        const card2 = hb.save.cards[rb.result.finds[0].treasures[0].uid];
        assert.equal(card2.id, rollTreasure(12, DAY, b, 1));
        assert.equal(card2.n, card2.id === card.id ? 2 : 1, 'numbered for the whole game');
        assert.equal(card2.by, 'Ben');
        // told to everybody, with who and its number
        const look = async (user, now) => (await w.res(user, { type: 'findLook' }, now)).results[0].result.finds;
        const seen = await look('ben', NOW + 120e3);
        assert.deepEqual(seen.map((x) => [x.name, x.card, x.n, x.me]), [['Ben', card2.id, card2.n, true], ['Ana', card.id, 1, false]]);
    });
});

test('Fortune: holding the Heart of the Mountain, a rock gives its cards once more in fortunePct of a hundred; nothing without it', () => {
    const HEART = T.mining.treasureBonus.mountain_heart.fortunePct;
    let on = 0;
    const n = 20000;
    for (let k = 0; k < n; k++) if (fortuneOn(k % 97, DAY, k, 1 + (k % 2), 10)) on++;
    assert.ok(on / n > 0.09 && on / n < 0.11, `${on} of ${n}`);
    assert.equal(fortuneOn(3, DAY, 5, 1, 0), false);
    // its cards twice over, its coins and packs as they are; rollFinds' own rolls unchanged
    const r = { cards: ['coal', 'coal'], coins: 7, packs: { materials: 1 } };
    const lucky = [...Array(500).keys()].find((cell) => fortuneOn(3, DAY, cell, 1, 10));
    assert.deepEqual(withFortune(r, 3, DAY, lucky, 1, 10), { cards: ['coal', 'coal', 'coal', 'coal'], coins: 7, packs: { materials: 1 } });
    assert.deepEqual(withFortune(r, 3, DAY, lucky, 1, 0), r, 'without the Heart');
    assert.deepEqual(withFortune({ cards: [], coins: 300, packs: {} }, 3, DAY, lucky, 1, 10), { cards: [], coins: 300, packs: {} }, 'a chest\'s coins: as they are');
    // the move, over a day's rocks: with the Heart about HEART in a hundred with cards doubled, each as foretold; without, none
    const lay = mineLayout(DAY);
    const rocks = rocksOf(lay).filter(([, k]) => k !== 'chest').slice(0, 1500);
    const claims = rocks.map(([cell]) => [DAY, cell, hpAt(lay, cell), true]);
    for (const held of [['mountain_heart'], []]) {
        const s = saveWith(21, held);
        const out = applyOp(s, { type: 'mineHit', done: [], claims }, ctx());
        let doubled = 0, withCards = 0;
        for (const f of out.result.finds) {
            const base = rollFinds(21, DAY, f.cell, f.kind).cards;
            const ids = idsOf(out.save, f.cards);
            // (and a Fortune Shard now and then, after Fortune, on dice of its own: js/game/fortune.js)
            assert.deepEqual(ids, withShard(withFortune(rollFinds(21, DAY, f.cell, f.kind), 21, DAY, f.cell, 1, held.length ? HEART : 0), 21, DAY, f.cell, f.kind, 1).cards, 'as the page foretells it');
            if (base.length) withCards++;
            if (base.length && ids.filter((id) => id !== SHARD).length === 2 * base.length) doubled++;
        }
        if (held.length) assert.ok(Math.abs(doubled / withCards - HEART / 100) < 0.04, `${doubled} of ${withCards}`);
        else assert.equal(doubled, 0);
    }
});

test('the server: Fortune as the page foretells it, on the dice of the save that holds the Heart', async () => {
    const lay = mineLayout(DAY);
    const coal = rocksOf(lay).filter(([, k]) => k === 'coal').map(([c]) => c);
    let seed = 40, cell = null;
    for (; cell === null; seed++) cell = coal.find((c) => fortuneOn(seed, DAY, c, 1, 10) && rollFinds(seed, DAY, c, 'coal').cards.length) ?? null;
    seed--;
    const w = await world({ cat: [1, 'wooden', seed, ['mountain_heart']] });
    w.dig(1, cell);
    const h = await w.res('cat', { type: 'mineHit', hits: [[cell, swingsFor('wooden', 'coal')]], day: DAY }, NOW);
    const r = h.results[0];
    assert.ok(!r.error, r.error);
    const base = rollFinds(seed, DAY, cell, 'coal').cards;
    assert.deepEqual(idsOf(h.save, r.result.finds[0].cards), [...base, ...base]);
    assert.equal(r.result.finds[0].coins, rollFinds(seed, DAY, cell, 'coal').coins);
});

test('the Dragon Fossil: mineXpPct % more Mining XP, a rock\'s, a vein\'s and an order\'s; the XP the page shows ahead is the server\'s', async () => {
    const FOSSIL = T.mining.treasureBonus.dragon_fossil.mineXpPct;
    assert.equal(fossilXp(20, 10, 1, 'x'), 22);
    assert.equal(fossilXp(20, 0, 1, 'x'), 20);
    // a small rock's: whole on average, on dice of its own
    let sum = 0;
    for (let k = 0; k < 4000; k++) { const x = rockXp(4, 10, 5, DAY, k); assert.ok(x === 4 || x === 5); sum += x; }
    assert.ok(sum / 4000 > 4.3 && sum / 4000 < 4.5, `${sum / 4000}`);
    assert.equal(rockXp(4, 10, 5, DAY, 9), rockXp(4, 10, 5, DAY, 9), 'the same every time');
    // the move: with it, each rock's XP as the page shows it ahead; without, as before
    const lay = mineLayout(DAY);
    const rocks = rocksOf(lay).slice(0, 600);
    const claims = rocks.map(([cell]) => [DAY, cell, hpAt(lay, cell), true]);
    const plain = applyOp(saveWith(31), { type: 'mineHit', done: [], claims }, ctx());
    const more = applyOp(saveWith(31, ['dragon_fossil']), { type: 'mineHit', done: [], claims }, ctx());
    const base = rocks.reduce((a, [, k]) => a + xpOf(k), 0);
    assert.equal(plain.result.xp, base);
    assert.equal(more.result.xp, rocks.reduce((a, [cell, k]) => a + rockXp(xpOf(k), FOSSIL, 31, DAY, cell), 0));
    assert.ok(Math.abs(more.result.xp / base - (1 + FOSSIL / 100)) < 0.01, `${more.result.xp} / ${base}`);
    // an order's, as its board shows it and its delivery pays it
    const [s, s0] = [saveWith(31, ['dragon_fossil']), saveWith(31)];
    for (const x of [s, s0]) x.mining = { ...newMining(), xp: xpAt(10) };
    const shown = boardOrders(s, DAY), was = boardOrders(s0, DAY);
    assert.deepEqual(shown.map((o) => o.id), was.map((o) => o.id), 'the same orders');
    assert.equal(boardOf(s, DAY).ids.length, shown.length);
    shown.forEach((o, k) => { if (o.id) assert.ok(o.xp >= was[k].xp && o.xp <= Math.ceil(was[k].xp * (1 + FOSSIL / 100)), `${o.xp} for ${was[k].xp}`); });
    // the server: the same as the page shows ahead
    const coal = rocksOf(lay).find(([, k]) => k === 'coal')[0];
    const w = await world({ dot: [1, 'wooden', 31, ['dragon_fossil']] });
    w.dig(1, coal);
    const h = await w.res('dot', { type: 'mineHit', hits: [[coal, swingsFor('wooden', 'coal')]], day: DAY }, NOW);
    assert.ok(!h.results[0].error, h.results[0].error);
    assert.equal(h.results[0].result.xp, rockXp(xpOf('coal'), FOSSIL, 31, DAY, coal) + swingsFor('wooden', 'coal') * T.mining.xpHit);
});
