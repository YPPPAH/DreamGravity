// The fishing and mining packs where the work is done (the owner's picks of 2026-12-31): a Fishing Pack about one catch
// in 40 (T.fishing.packs, the Advanced one from fishing level 30), a Mining Pack in one rock broken in 700 (T.mining.rockPack,
// js/game/mine.js rockPack, the Advanced one in one of ten of them from Mining level 30), and the Mining Packs' Pack Peddler
// prices raised to about what they hold (2,500 and 3,700). Where they show: the wiki rows of where a pack comes from
// (js/game/uses.js), the stats page's counts (server/record.js; admin/features.js, admin/mountains.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import { T } from '../js/data/tuning.js';
import { CARDS } from '../js/data/cards.js';
import { setFeature } from '../js/data/features.js';
import { mineLayout, hpAt, isRock, rollFinds, rockPack, miningXpFor, newMining, sides, mineKey, canHit } from '../js/game/mine.js';
import { rollCatch, poolOdds, packsAt } from '../js/game/fishing.js';
import { packCoins, poolOf, mysteryPack } from '../js/game/merchant.js';
import { openPack } from '../js/game/packs.js';
import { packFrom, forgetUses } from '../js/game/uses.js';
import { newSave } from '../js/game/save.js';
import { applyOp } from '../js/game/ops.js';
import { playerXpFor, unlockLevel } from '../js/game/player.js';
import { swingsFor } from '../js/game/pickaxes.js';
import { play } from '../server/play.js';
import { memoryDb } from '../server/memory-db.js';
import { recorder } from '../server/record.js';
import { minersPart } from '../admin/mountains.js';
import { FEATURE_CATS } from '../admin/features.js';

setFeature('mountains', true);
const NOW = Date.UTC(2027, 2, 10, 12);
const DAY = '2027-03-10';
const ctx = (now = NOW) => ({ now, dateKey: new Date(now).toISOString().slice(0, 10) });
const xpAt = (L) => Array.from({ length: L - 1 }, (_, k) => miningXpFor(k + 1)).reduce((a, b) => a + b, 0);
const rocksOf = (lay) => lay.kinds.flatMap((k, i) => (isRock(k) && k !== 'gate' ? [[i, k]] : []));
const RP = T.mining.rockPack;

// ------------------------------------------------------------------ fishing
test('a cast hooks the Fishing Pack about one catch in 40 from fishing level 1, the Advanced Fishing Pack from 30 about a tenth as often; never a mutated one', () => {
    assert.deepEqual([T.fishing.packs.fishing, T.fishing.packs.fishing_advanced], [{ mastery: 1, weight: 2.5 }, { mastery: 30, weight: 0.28 }]);
    // (each pack's share of the casts: the pool's pack share, split by the packs' weights)
    const shareOf = (level, id, auto = false) => {
        const packs = packsAt(level), all = packs.reduce((a, [, w]) => a + w, 0), w = packs.find(([x]) => x === id)?.[1] || 0;
        return (poolOdds(auto, level).find(([k]) => k === 'pack')[1] * w) / all;
    };
    for (const level of [1, 10, 29, 30, 50]) {
        const one = 100 / shareOf(level, 'fishing');
        assert.ok(one > 38 && one < 43, `level ${level}: one catch in ${one.toFixed(1)}`);
    }
    assert.equal(shareOf(29, 'fishing_advanced'), 0, 'not before fishing level 30');
    assert.ok(Math.abs(shareOf(30, 'fishing_advanced') / shareOf(30, 'fishing') - 0.112) < 0.001);
    const auto = shareOf(1, 'fishing', true) / shareOf(1, 'fishing');
    assert.ok(auto > 0.5 && auto < 0.55, `the auto rod: about half as often, as every rarer catch (${auto.toFixed(3)})`);
    // casts: as often as that, the same every time, at the Lake and at the River; no Mutated Pack of them
    assert.ok(!Object.values(T.packs).some((p) => p.of === 'fishing' || p.of === 'fishing_advanced'));
    const N = 80000, got = { fishing: 0, fishing_advanced: 0 };
    for (let no = 0; no < N; no++) {
        const c = rollCatch(11, no, 40, false, 1, 1, { water: no % 2 ? 'river' : 'lake' });
        if (c.kind === 'pack' && c.pack in got) { got[c.pack]++; assert.ok(!c.mutated, 'never mutated'); }
    }
    const want = (N * shareOf(40, 'fishing')) / 100;
    assert.ok(Math.abs(got.fishing / want - 1) < 0.1, `${got.fishing} Fishing Packs in ${N} casts, about ${Math.round(want)} wanted`);
    assert.ok(got.fishing_advanced / got.fishing > 0.08 && got.fishing_advanced / got.fishing < 0.15, JSON.stringify(got));
    let low = 0;
    for (let no = 0; no < 20000; no++) if (rollCatch(11, no, 29).pack === 'fishing_advanced') low++;
    assert.equal(low, 0, 'none below fishing level 30');
});

test('a Fishing Pack hooked and reeled in goes into the chest', () => {
    let no = 0;
    while (rollCatch(41, no, 1).pack !== 'fishing') no++;
    const s = newSave(41, NOW);
    s.player.xp = playerXpFor(unlockLevel('lake'));
    s.fishing.casts = no;
    const cast = applyOp(s, { type: 'fishCast' }, ctx());
    assert.ok(!cast.error, cast.error);
    const r = applyOp(cast.save, { type: 'fishReel', hits: T.fishing.hits }, ctx(NOW + 3000));
    assert.deepEqual([r.result.caught, r.result.kind, r.result.pack], [true, 'pack', 'fishing']);
    assert.equal(r.save.packs.fishing, 1);
});

// ------------------------------------------------------------------ the mine
test('a pack in the rock: one rock broken in 700, any kind, any floor; one in ten of them the Advanced one from Mining level 30, none below', () => {
    assert.deepEqual(RP, { oneIn: 700, pack: 'mining', advanced: 'mining_advanced', advancedFrom: 30, advancedPct: 10 });
    const cells = [...rocksOf(mineLayout(DAY)).map(([c]) => [c, 1]), ...rocksOf(mineLayout(DAY, 2)).map(([c]) => [c, 2])];
    let n = 0, packs = 0, adv = 0;
    for (let seed = 1; n < 700000; seed++) {
        for (const [cell, floor] of cells) {
            n++;
            const p = rockPack(seed, DAY, cell, floor, 30);
            assert.equal(rockPack(seed, DAY, cell, floor, 30), p, 'the same dice for the same rock');
            if (!p) continue;
            packs++;
            if (p === 'mining_advanced') adv++;
            assert.equal(rockPack(seed, DAY, cell, floor, 29), 'mining', 'the same rocks below level 30: the plain one');
        }
    }
    assert.ok(Math.abs((packs * 700) / n - 1) < 0.1, `${packs} packs in ${n} rocks: one in ${(n / packs).toFixed(0)}`);
    assert.ok(adv / packs > 0.07 && adv / packs < 0.13, `${adv} of ${packs} the Advanced one`);
    let below = 0;
    for (let seed = 1; seed < 400; seed++) for (const [cell, floor] of cells.slice(0, 1000)) if (rockPack(seed, DAY, cell, floor, 1) === 'mining_advanced' || rockPack(seed, DAY, cell, floor, 29) === 'mining_advanced') below++;
    assert.equal(below, 0);
});

test('a rock\'s pack is one of its finds: every kind of rock, its other finds as they were, never the way down', () => {
    const kinds = Object.keys(T.mining.hp).filter((k) => k !== 'gate');
    for (const kind of kinds) {
        let seed = 1;
        while (!rockPack(seed, DAY, 100, 1, 1)) seed++;
        const plain = rollFinds(seed, DAY, 100, kind, 1, 1), deep = rollFinds(seed, DAY, 100, kind, 1, 50);
        assert.ok(plain.packs.mining >= 1, `${kind}: ${JSON.stringify(plain.packs)}`);
        assert.deepEqual([deep.cards, deep.coins], [plain.cards, plain.coins], `${kind}: the level changes only which pack`);
    }
    let gate = 0;
    for (let seed = 1; seed < 7000; seed++) if (rollFinds(seed, DAY, 100, 'gate').packs.mining) gate++;
    assert.equal(gate, 0, 'the way down: a ladder, nothing in it');
});

/** A seed whose dice give `pack` for a rock at a Mining level (on a floor). */
const seedFor = (cell, level, pack, floor = 1) => { let seed = 1; while (rockPack(seed, DAY, cell, floor, level) !== pack) seed++; return seed; };
/** A save at the Mountains with a seed, at a Mining level. */
function miner(seed, level = 1) {
    const s = newSave(seed, NOW);
    s.seed = seed;
    s.player.xp = playerXpFor(unlockLevel('mountains'));
    s.mining = { ...newMining(), xp: xpAt(level) };
    return s;
}

test('the move: a rock broken gives its pack besides its finds, as the page told it; the Advanced one from Mining level 30; on a floor below; broken by dynamite too', () => {
    const lay = mineLayout(DAY), lay2 = mineLayout(DAY, 2);
    const [[a, ka]] = rocksOf(lay).filter(([, k]) => k === 'coal');
    const [[d, kd]] = rocksOf(lay2).filter(([, k]) => k === 'stone');
    for (const [level, pack] of [[1, 'mining'], [30, 'mining_advanced'], [45, 'mining']]) {
        const seed = seedFor(a, level, pack), s = miner(seed, level);
        const r = applyOp(s, { type: 'mineHit', done: [], claims: [[DAY, a, hpAt(lay, a), true]] }, ctx());
        const f = r.result.finds[0];
        assert.equal(f.packs[pack], 1, `level ${level}: ${JSON.stringify(f.packs)}`);
        assert.equal(r.save.packs[pack], 1, 'in the chest');
        // (the page's foretell: js/ui/mine.js, rollFinds with the save's Mining level)
        assert.deepEqual(f.packs, rollFinds(seed, DAY, a, ka, 1, level).packs);
        // a rock helped on, not broken: nothing
        const helped = applyOp(miner(seed, level), { type: 'mineHit', done: [], claims: [[DAY, a, 1, false]] }, ctx());
        assert.ok(!helped.save.packs[pack]);
    }
    // a floor below: its own dice
    const seed2 = seedFor(d, 1, 'mining', 2);
    const down = applyOp(miner(seed2), { type: 'mineHit', done: [], claims: [[DAY, d, hpAt(lay2, d), true, 2]] }, ctx());
    assert.deepEqual([down.result.finds[0].floor, down.result.finds[0].packs.mining], [2, 1], kd);
    // dynamite: the rocks it broke come as claims too
    const seed3 = seedFor(a, 1, 'mining'), boom = miner(seed3);
    boom.mining.kit = { dynamite: 1 };
    const r3 = applyOp(boom, { type: 'mineHit', done: [], blast: a, blasted: [[a, hpAt(lay, a)]], claims: [[DAY, a, hpAt(lay, a), true]] }, ctx());
    assert.ok(!r3.error, r3.error);
    assert.deepEqual([r3.save.mining.kit.dynamite, r3.save.packs.mining], [undefined, 1]);
});

test('the server: the rock\'s pack comes with the rock, as the page told it, and the stats page counts it', async () => {
    const lay = mineLayout(DAY);
    const [[a, ka]] = rocksOf(lay).filter(([, k]) => k === 'coal');
    const seed = seedFor(a, 35, 'mining_advanced');
    let value = null;
    const store = { get: () => value, set: (v) => { value = structuredClone(v); } };
    const db = memoryDb(store);
    let seeds = 300;
    const send = (ops, now = NOW) => play({ user: 'ana', ops, db, now, seed: () => seeds++ });
    await send([]);
    const v = structuredClone(value), data = v.saves.ana.data;
    data.player = { xp: playerXpFor(unlockLevel('mountains')) };
    data.mining = { ...newMining(), xp: xpAt(35), pick: 'wooden' };
    data.seed = seed;
    // (the way from the start dug to beside the rock)
    const g = lay.g, from = new Map([[g.start, -1]]), todo = [g.start];
    while (todo.length && !from.has(a)) { const i = todo.shift(); for (const j of sides(i, g)) if (!from.has(j) && lay.kinds[j] !== 'wall' && j !== lay.gate) { from.set(j, i); todo.push(j); } }
    const m = v.mine[mineKey(DAY)] ||= { cells: {}, by: {} };
    for (let i = from.get(a); i >= 0; i = from.get(i)) if (isRock(lay.kinds[i])) m.cells[i] = { hits: hpAt(lay, i), hp: hpAt(lay, i) };
    store.set(v);
    assert.ok(canHit(lay, new Map(Object.entries(m.cells).map(([i, c]) => [Number(i), c.hits])), a));
    const res = (await send([{ type: 'mineHit', hits: [[a, swingsFor('wooden', ka)]], day: DAY }])).body;
    const r = res.results[0];
    assert.ok(!r.error, r.error);
    assert.deepEqual(r.result.finds[0].packs, rollFinds(seed, DAY, a, ka, 1, 35).packs);
    assert.equal(res.save.packs.mining_advanced, 1);
    const day = value.stats.days[DAY];
    assert.deepEqual([day['mine.pack.mining_advanced'], day['mine.rocks'], day['pack+.mining_advanced.mineHit']], [1, 1, 1]);
});

// ------------------------------------------------------------------ the price
test('the Pack Peddler sells the Mining Pack for 2,500 and the Advanced one for 3,700, about what their ores are worth at the Market; one Mining Pack swaps for an Advanced one', () => {
    assert.deepEqual(['mining', 'mining_advanced', 'fishing', 'fishing_advanced'].map(packCoins), [2500, 3700, 150, 700]);
    const buy = (id) => poolOf('peddler').find((o) => o.id === `buy:${id}`);
    assert.deepEqual([buy('mining').give, buy('mining_advanced').give], [{ coins: 2500 }, { coins: 3700 }]);
    for (const [id, coins] of [['mining', 2500], ['mining_advanced', 3700]]) {
        let worth = 0;
        const N = 3000;
        for (let i = 0; i < N; i++) for (const c of openPack(id, { seed: 5, packNo: i, serials: {}, now: 1 }).cards) worth += T.market.material[CARDS[c.id].rarity] * (c.x || 1);
        assert.ok(Math.abs(worth / N / coins - 1) < 0.08, `${id}: worth ${Math.round(worth / N)}, sold for ${coins}`);
    }
    // (two of them, 5,000, for one of 3,700 gave back less than they took: one for one)
    assert.deepEqual(poolOf('peddler').find((o) => o.id === 'swap:mining').give, { packs: ['mining', 1] });
    // a mystery pack: each pack as likely as 10,000 ÷ its coins, so a Mining Pack far less often than before
    let mining = 0;
    for (let i = 0; i < 20000; i++) if (mysteryPack(3, i).startsWith('mining')) mining++;
    assert.ok(mining / 20000 < 0.02, `${mining} of 20,000`);
});

// ------------------------------------------------------------------ where they show
test('where a pack comes from: the Fishing Packs from fishing, the Mining Packs from any rock with their chance', () => {
    forgetUses();
    const rows = (id, at) => packFrom(id).filter((r) => r.at === at);
    assert.deepEqual(rows('fishing', 'fishing').map((r) => r.note), ['level 1+']);
    assert.deepEqual(rows('fishing_advanced', 'fishing').map((r) => r.note), ['level 30+']);
    const mine = rows('mining', 'mine'), adv = rows('mining_advanced', 'mine');
    assert.deepEqual(mine.map((r) => [r.note, +r.pct.toFixed(5), r.per]), [['Any rock, below Mining level 30', +(100 / 700).toFixed(5), 'rock'], ['Any rock, Mining level 30+', +(90 / 700).toFixed(5), 'rock']]);
    assert.deepEqual(adv.map((r) => [r.note, +r.pct.toFixed(5)]), [['Any rock, Mining level 30+', +(10 / 700).toFixed(5)]]);
});

test('the stats page: packs hooked by hand, by the auto rod and by the otters, and packs found in rocks, with how often', () => {
    const rec = recorder();
    const base = { coins: 0, packs: {}, cards: {}, stacks: {}, dust: 0, settings: {}, badges: [], seen: [], luck: { xp: 0, paid: 0 }, fishing: { xp: 0, pending: { water: 'lake' } } };
    const mv = (op, result, change = {}) => rec.move(base, { ...base, ...change }, op, result, NOW);
    mv({ type: 'fishReel' }, { caught: true, kind: 'pack', pack: 'fishing', rarity: 'junk' }, { packs: { fishing: 1 } });
    mv({ type: 'fishReel' }, { caught: true, kind: 'card', rarity: 'common', cards: [] });
    mv({ type: 'fishAuto' }, { caught: true, kind: 'pack', pack: 'fishing_advanced', rarity: 'junk', auto: true }, { packs: { fishing_advanced: 1 } });
    mv({ type: 'otterBasket' }, { n: 3, cards: [], packs: { fishing: 2 }, sets: [] }, { packs: { fishing: 2 } });
    mv({ type: 'mineHit' }, { finds: [{ cell: 1, cards: [], coins: 0, packs: { mining: 1 } }, { cell: 2, cards: [], coins: 300, packs: { materials: 1 } }, { cell: 3, cards: [], coins: 0, packs: {} }] });
    const { all } = rec.rows();
    assert.deepEqual([all['fish.pack.hand.fishing'], all['fish.pack.auto.fishing_advanced'], all['fish.pack.otter.fishing']], [1, 1, 2]);
    assert.deepEqual([all['mine.rocks'], all['mine.pack.mining'], all['mine.pack.materials']], [3, 1, undefined], 'a chest\'s pack is not a rock\'s');
    // drawn: the fishing part's table, the miners' line
    const fishPart = FEATURE_CATS([]).find((c) => c[0] === 'water')[4].find((p) => p[4] === 60)[2];
    const sums = { ...all, 'fish.land.hand.lake.common': 79, 'fish.cast.lake': 80 };
    const b = { sums, did: [], days: 1, live: '2026-12-01', today: '2026-12-31', now: NOW, daily: [], made: [], players: [{ name: 'Ana', mine: 500, mineCells: 3, mineWork: {} }] };
    const text = (html) => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
    const fish = fishPart({ b, p: [], ui: {} });
    assert.ok(!/undefined|NaN|\[object|Infinity/.test(fish));
    assert.match(text(fish), /Packs hooked/);
    assert.match(text(fish), /Fishing Pack 1 0 2 /);
    const miners = minersPart({ b, p: [{ name: 'Ana' }], ui: {} });
    assert.ok(!/undefined|NaN|\[object|Infinity/.test(miners));
    assert.match(text(miners), /Packs found in rocks besides their finds \(1 rock in 700; from Mining level 30, 10% of them the Advanced one\): 1 Mining Pack , 1 in 3 of the 3 rocks broken/);
});
