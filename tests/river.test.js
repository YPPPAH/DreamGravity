// The River: opened at fishing level 30; the fish run, its rod parts and the rod built of them; the fisher
// otters and their basket; the bottle, the map and the dig; the old fisher's board, the beaver dam, the campfire.
import test from 'node:test';
import assert from 'node:assert/strict';
import { T } from '../js/data/tuning.js';
import { CARDS } from '../js/data/cards.js';
import { evenQuality, isStack, heldOf } from '../js/game/cards.js';
import { newSave, validate } from '../js/game/save.js';
import { applyOp } from '../js/game/ops.js';
import { playerXpFor, unlockLevel } from '../js/game/player.js';
import { masteryXpFor, masteryLevel, runAt, inRun, rollCatch, fishOf, autoMsOf, rodOf } from '../js/game/fishing.js';
import { basketOf, bottleNext, digSpotOf, fisherOrders, fisherOrderAt, fisherBoard, damNext, cookState, cookCan, rodBuild } from '../js/game/river.js';
import { orderPlayerXp } from '../js/game/levelups.js';
import { play } from '../server/play.js';
import { memoryDb } from '../server/memory-db.js';
import { RIVER_SPOTS } from '../js/data/river-spots.js';
import { POOLS } from '../js/game/forage.js';

const NOW = 1_800_000_000_000;
const DAY = '2027-01-15';
const R = T.fishing.river;
/** Plays an op on the save itself (applyOp gives a new one). */
function at(s, o, now = NOW) {
    const r = applyOp(s, o, { now, dateKey: DAY });
    for (const k of Object.keys(s)) delete s[k];
    Object.assign(s, r.save);
    return r.result;
}
const xpTo = (L) => { let x = 0; for (let l = 1; l < L; l++) x += masteryXpFor(l); return x; };
function fisher(level = R.mastery) {
    const s = newSave(77, NOW);
    s.player.xp = playerXpFor(Math.max(unlockLevel('lake'), 15));
    s.fishing.xp = xpTo(level);
    s.coins = 1_000_000;
    return s;
}
let serial = 1000;
function give(s, id, n = 1) {
    if (isStack(id)) { s.stacks[id] = heldOf(s, id) + n; return s; }          // (fish and materials: a count)
    for (let i = 0; i < n; i++) { const k = ++serial; s.cards[`${id}#${k}`] = { id, n: k, q: evenQuality(id, 50), xp: 0, at: NOW }; }
    return s;
}
const count = (s, id) => (isStack(id) ? heldOf(s, id) : Object.values(s.cards).filter((c) => c.id === id).length);

test('the River opens at fishing level 30: before that nothing of it can be done', () => {
    const s = fisher(R.mastery - 1);
    assert.equal(masteryLevel(s.fishing.xp), R.mastery - 1);
    assert.throws(() => at(s, { type: 'fishCast', water: 'river', at: [300, 300] }), /level 30/);
    assert.throws(() => at(s, { type: 'riverBottle' }, NOW + R.bottle.everyMs), /level 30/);
    assert.throws(() => at(s, { type: 'hutGive' }), /level 30/);
    const ok = fisher();
    assert.equal(masteryLevel(ok.fishing.xp), R.mastery);
    const r = at(ok, { type: 'fishCast', water: 'river', at: [300, 300] });
    assert.ok(r.rarity);
});

test('a River cast hooks River fish and River finds, never the Lake\'s', () => {
    const lake = new Set(fishOf('lake'));
    const river = new Set(fishOf('river'));
    let fish = 0;
    for (let no = 0; no < 3000; no++) {
        const c = rollCatch(5, no, 40, false, 1, 1, { water: 'river' });
        if (c.kind !== 'card') continue;
        assert.ok(!lake.has(c.id), c.id);
        if (river.has(c.id)) fish++;
        else if (CARDS[c.id].source === 'water') assert.fail(`a Lake find at the River: ${c.id}`);
    }
    assert.ok(fish > 1000);
});

test('the fish run: moves every ten minutes, never to the same spot twice running; a cast in it is the run\'s', () => {
    for (let k = 0; k < 200; k++) {
        const a = runAt(NOW + k * R.run.moveMs), b = runAt(NOW + (k + 1) * R.run.moveMs);
        assert.notEqual(a.i, b.i);
        assert.ok(RIVER_SPOTS.runs.some((p) => p[0] === a.at[0] && p[1] === a.at[1]));
    }
    const s = fisher();
    const run = runAt(NOW);
    assert.ok(inRun(s, run.at, NOW));
    assert.ok(!inRun(s, [run.at[0] + R.run.r + 5, run.at[1]], NOW));
    s.fishing.rod = 'leaping';                                   // (twice as wide with the rod built of the run's parts)
    assert.ok(inRun(s, [run.at[0] + R.run.r + 5, run.at[1]], NOW));
    const r = at(fisher(), { type: 'fishCast', water: 'river', at: run.at });
    assert.equal(r.run, true);
    const r2 = at(fisher(), { type: 'fishCast', water: 'lake' });
    assert.ok(!r2.run, 'no run at the Lake');
});

test('the run\'s own draws: creatures, otters, rod parts, Golden Roe, about as often as tuned', () => {
    const got = { creature: 0, otter: 0, part: 0, roe: 0 };
    const N = 60000;
    for (let no = 0; no < N; no++) {
        const c = rollCatch(9, no, 40, false, 1, 1, { water: 'river', run: true });
        if (c.kind === 'part') got.part++;
        else if (c.kind === 'roe') got.roe++;
        else if (c.kind === 'otter') got.otter++;
        else if (c.kind === 'card' && CARDS[c.id].run) got.creature++;
    }
    const near = (n, every) => n > N / every * .6 && n < N / every * 1.5;
    assert.ok(near(got.part, R.run.partIn), `parts ${got.part}`);
    assert.ok(near(got.roe, R.run.roeIn), `roe ${got.roe}`);
    assert.ok(near(got.otter, R.run.otterIn), `otters ${got.otter}`);
    assert.ok(got.creature > 0 && got.creature < N / R.run.creatureIn * 2, `creatures ${got.creature}`);
    // and nothing of the run off it, nor for an otter
    for (let no = 0; no < 20000; no++) {
        const c = rollCatch(9, no, 40, false, 1, 1, { water: 'river' });
        assert.ok(!['part', 'roe', 'otter'].includes(c.kind) && !(c.kind === 'card' && CARDS[c.id].run));
        const o = rollCatch(9, no, 40, true, 1, 1, { water: 'river', otter: true });
        assert.ok(!['part', 'roe', 'otter', 'treasure'].includes(o.kind) && !(o.kind === 'card' && CARDS[o.id]?.kind === 'treasure'));
    }
});

test('no rod part it does not need: only the next rod\'s to build, none of a part held (the plain catch lands), none after the last rod', () => {
    const rods = T.fishing.rods;
    const leap = rods.leaping.parts;
    assert.deepEqual(Object.keys(R.parts).sort(), [...leap, ...rods.stormcaller.parts, ...rods.leviathan.parts].sort(), 'every part is some rod\'s');
    let hits = 0;
    for (let no = 0; no < 60000; no++) {
        const c = rollCatch(9, no, 40, false, 1, 1, { water: 'river', run: true });
        // (the Leviathan Rod built: no rod left to build, no part ever; the cast lands something usable)
        const last = rollCatch(9, no, 40, false, 1, 1, { water: 'river', run: true, rod: 'leviathan' });
        assert.ok(last.kind !== 'part' && (last.kind === 'pack' || last.kind === 'roe' || last.kind === 'otter' || CARDS[last.id]), `cast ${no} lands something usable`);
        if (c.kind !== 'part') continue;
        hits++;
        assert.ok(leap.includes(c.part), `with no built rod, the Leaping Salmon Rod's parts only (${c.part})`);
        assert.deepEqual(rollCatch(9, no, 40, false, 1, 1, { water: 'river', run: true, rod: 'golden' }), c, 'the Golden Rod in hand: the same');
        const held = rollCatch(9, no, 40, false, 1, 1, { water: 'river', run: true, parts: { [c.part]: 1 } });
        assert.notEqual(held.kind, 'part', `cast ${no}: ${c.part} held already`);
        const other = rollCatch(9, no, 40, false, 1, 1, { water: 'river', run: true, parts: Object.fromEntries(leap.filter((k) => k !== c.part).map((k) => [k, 1])) });
        assert.deepEqual(other, c, 'the missing part still comes');
    }
    assert.ok(hits > 50, `parts drawn ${hits}`);
    // the Leaping Salmon Rod in hand: the Stormcaller Rod's parts only, one cast in its partIn; the Stormcaller Rod in
    // hand: the Leviathan Rod's, one in theirs (the other draws of a cast stay those of any rod)
    for (const [rod, next] of [['leaping', 'stormcaller'], ['stormcaller', 'leviathan']]) {
        const got = {};
        let n = 0;
        const N = 120000;
        for (let no = 0; no < N; no++) {
            const c = rollCatch(9, no, 50, false, 1, 1, { water: 'river', run: true, rod });
            if (c.kind !== 'part') continue;
            n++;
            got[c.part] = (got[c.part] || 0) + 1;
            assert.ok(rods[next].parts.includes(c.part), `${rod} in hand: the ${next}'s parts only (${c.part})`);
        }
        const want = N / rods[next].partIn;
        assert.ok(n > want * 0.8 && n < want * 1.25, `${rod}: ${n} parts in ${N} run casts, about ${want}`);
        assert.deepEqual(Object.keys(got).sort(), [...rods[next].parts].sort(), 'each of them comes');
        assert.ok(rods[next].partIn > (rods[rods[next].from].partIn || R.run.partIn), 'each rod\'s parts rarer than the last\'s');
    }
    // and a cast at the River goes by the save's rod
    const s = fisher(35);
    let no = 0;
    while (rollCatch(s.seed, no, masteryLevel(s.fishing.xp), false, 1, 1, { water: 'river', run: true }).kind !== 'part') no++;
    const cast = (rod, n = no) => {
        const f = fisher(35);
        f.fishing.casts = n;
        if (rod) f.fishing.rod = rod;
        at(f, { type: 'fishCast', water: 'river', at: runAt(NOW).at });
        return f.fishing.pending.catch;
    };
    assert.ok(leap.includes(cast(null).part));
    assert.notEqual(cast('leviathan').kind, 'part');
    let storm = 0;
    while (rollCatch(s.seed, storm, masteryLevel(s.fishing.xp), false, T.fishing.rods.leaping.rare, 1, { water: 'river', run: true, rod: 'leaping' }).kind !== 'part') storm++;
    assert.ok(T.fishing.rods.stormcaller.parts.includes(cast('leaping', storm).part), 'the Leaping Salmon Rod in hand: a Storm part');
});

/** A fisher at a fishing level with what a rod of the workshop takes (`id`), the rod before it in hand. */
function builder(id, level = T.fishing.rods[id].mastery) {
    const s = fisher(level);
    const rod = T.fishing.rods[id];
    if (rod.from) s.fishing.rod = rod.from;
    for (const k of rod.parts) s.river.parts[k] = 1;
    if (rod.fish) give(s, fishOf('river').find((x) => CARDS[x].rarity === rod.fish[0]), rod.fish[1]);
    for (const [x, n] of Object.entries(rod.needs || {})) give(s, x, n);
    return s;
}

test('the Leaping Salmon Rod: not sold, built of the four parts at the mill', () => {
    const s = fisher();
    assert.throws(() => at(s, { type: 'buyRod', rod: 'leaping' }));
    assert.throws(() => at(s, { type: 'buildRod' }), /Still missing/);
    for (const k of T.fishing.rods.leaping.parts) s.river.parts[k] = 1;
    s.river.parts.storm_blank = 1;                              // (a part of another rod: not used up)
    const coins = s.coins;
    at(s, { type: 'buildRod' });
    assert.equal(s.fishing.rod, 'leaping');
    assert.equal(s.coins, coins - T.fishing.rods.leaping.price);
    assert.deepEqual(s.river.parts, { storm_blank: 1 });
    assert.throws(() => at(s, { type: 'buildRod' }), /You have/);
    assert.throws(() => at(s, { type: 'buildRod', rod: 'leaping' }), /You have/);
    assert.throws(() => at(s, { type: 'buyBait', bait: 'roe', n: 1 }), 'Golden Roe is not sold');
});

test('the Stormcaller and Leviathan Rods: their numbers as approved, never sold, Heroic and Elite', () => {
    const { leaping, stormcaller, leviathan } = T.fishing.rods;
    assert.deepEqual([leaping.rare, leaping.zone, leaping.price], [2.25, 14, 50000], 'the Leaping Salmon Rod stays as it is');
    assert.deepEqual([stormcaller.rarity, stormcaller.rare, stormcaller.zone, stormcaller.mastery, stormcaller.autoMs, stormcaller.price, stormcaller.from],
        ['heroic', 2.6, 16, 45, 2 * 60 * 1000, 150000, 'leaping']);
    assert.deepEqual([stormcaller.parts.map((k) => R.parts[k]), stormcaller.fish, stormcaller.needs], [['Storm Blank', 'Thunder Reel', 'Lightning Line'], ['heroic', 2], { sapphire: 3 }]);
    assert.deepEqual([leviathan.rarity, leviathan.rare, leviathan.zone, leviathan.mastery, leviathan.autoMs, leviathan.price, leviathan.from],
        ['elite', 3, 18, 50, 2 * 60 * 1000, 400000, 'stormcaller']);
    assert.deepEqual([leviathan.parts.map((k) => R.parts[k]), leviathan.fish, leviathan.needs], [['Abyss Blank', 'Deep Reel', 'Kraken Line'], ['heroic', 5], { ruby: 2, sapphire: 2, emerald: 2, amethyst: 2 }]);
    for (const id of ['stormcaller', 'leviathan']) {
        assert.ok(T.fishing.rods[id].built, `${id}: built, not sold`);
        assert.throws(() => at(fisher(50), { type: 'buyRod', rod: id }), /not sold/);
        assert.equal(T.fishing.rods[id].runWide, leaping.runWide, 'the fish run as wide as with the Leaping Salmon Rod');
    }
    // each rod better than the one it is made of, and the otters never get one
    const ids = ['golden', 'leaping', 'stormcaller', 'leviathan'];
    for (let k = 1; k < ids.length; k++) assert.ok(T.fishing.rods[ids[k]].rare > T.fishing.rods[ids[k - 1]].rare && T.fishing.rods[ids[k]].zone > T.fishing.rods[ids[k - 1]].zone, ids[k]);
    const o = fisher(50);
    o.river.otters.push({ no: 1, rarity: 'common', skin: 'brown' });
    assert.throws(() => at(o, { type: 'buyOtterRod', rod: 'stormcaller' }), /no such rod/);
});

test('the Stormcaller Rod: made at the workshop of the Leaping Salmon Rod (used up), its three parts, 2 Heroic fish, 3 Sapphires, 150,000 coins', () => {
    const rod = T.fishing.rods.stormcaller;
    // all of it there: built; the rod in hand is the new one, the old one and all it took are gone, nothing else
    const s = builder('stormcaller');
    const heroic = fishOf('river').find((x) => CARDS[x].rarity === 'heroic');
    give(s, heroic, 1);                                          // (one fish more than it takes: kept)
    give(s, 'ruby', 4);                                          // (another gem: kept)
    s.river.parts.abyss_blank = 1;
    const before = structuredClone(s);
    const r = at(s, { type: 'buildRod', rod: 'stormcaller' });
    assert.deepEqual([r.rod, r.from, r.coins], ['stormcaller', 'leaping', rod.price]);
    assert.equal(s.fishing.rod, 'stormcaller', 'the new rod in hand');
    assert.equal(s.coins, before.coins - rod.price);
    assert.deepEqual(s.river.parts, { abyss_blank: 1 }, 'its three parts used, another rod\'s kept');
    assert.deepEqual([heldOf(s, heroic), heldOf(s, 'sapphire'), heldOf(s, 'ruby')], [1, 0, 4]);
    // nothing else in the save changed (rule 14): the rest as it was
    const rest = (x) => { const f = { ...x.fishing }, r = { ...x.river }, st = { ...x.stacks }; delete f.rod; delete r.parts; delete st[heroic]; delete st.sapphire; return { f, r, st, cards: x.cards, packs: x.packs, items: x.items, index: x.index }; };
    assert.deepEqual(rest(s), rest(before));
    assert.throws(() => at(s, { type: 'buildRod', rod: 'stormcaller' }), /You have/);
    assert.throws(() => at(s, { type: 'buildRod', rod: 'leaping' }), /better/, 'the Leaping Salmon Rod went into it: not built again');
    // what it needs, each said
    assert.throws(() => at(builder('stormcaller', 44), { type: 'buildRod', rod: 'stormcaller' }), /fishing level 45/);
    const noRod = builder('stormcaller');
    noRod.fishing.rod = 'golden';
    assert.throws(() => at(noRod, { type: 'buildRod', rod: 'stormcaller' }), /made of the Leaping Salmon Rod/);
    const noPart = builder('stormcaller');
    delete noPart.river.parts.thunder_reel;
    assert.throws(() => at(noPart, { type: 'buildRod', rod: 'stormcaller' }), /Still missing: Thunder Reel/);
    const oneFish = builder('stormcaller');
    oneFish.stacks[heroic] = 1;
    assert.throws(() => at(oneFish, { type: 'buildRod', rod: 'stormcaller' }), /2 Heroic fish/);
    // (any Heroic fish: the Lake's count too, the ones held most of first)
    const mixed = builder('stormcaller');
    const lakeHeroic = fishOf('lake').filter((x) => CARDS[x].rarity === 'heroic');
    delete mixed.stacks[heroic];
    give(mixed, lakeHeroic[0], 1);
    give(mixed, lakeHeroic[1], 3);
    at(mixed, { type: 'buildRod', rod: 'stormcaller' });
    assert.deepEqual([heldOf(mixed, lakeHeroic[0]), heldOf(mixed, lakeHeroic[1])], [1, 1]);
    const gems = builder('stormcaller');
    gems.stacks.sapphire = 2;
    assert.throws(() => at(gems, { type: 'buildRod', rod: 'stormcaller' }), /3 Sapphire/);
    const poor = builder('stormcaller');
    poor.coins = rod.price - 1;
    assert.throws(() => at(poor, { type: 'buildRod', rod: 'stormcaller' }), /1 more coins/);
    assert.throws(() => at(fisher(50), { type: 'buildRod', rod: 'golden' }), /no such rod/);
    assert.throws(() => at(fisher(50), { type: 'buildRod', rod: 'toString' }), /not allowed|no such rod/);
    assert.throws(() => at(fisher(50), { type: 'buildRod', rod: 7 }), /not allowed|no such rod/);
});

test('the Leviathan Rod: made of the Stormcaller Rod, its three parts, 5 Heroic fish, 2 of each mine gem, 400,000 coins', () => {
    const rod = T.fishing.rods.leviathan;
    const s = builder('leviathan');
    assert.equal(rodBuild(s, 'leviathan').ok, true);
    const r = at(s, { type: 'buildRod', rod: 'leviathan' });
    assert.deepEqual([r.rod, r.from, s.fishing.rod], ['leviathan', 'stormcaller', 'leviathan']);
    assert.deepEqual([s.river.parts, ['ruby', 'sapphire', 'emerald', 'amethyst'].map((x) => heldOf(s, x))], [{}, [0, 0, 0, 0]]);
    assert.equal(s.coins, 1_000_000 - rod.price);
    assert.equal(fishOf('river').filter((x) => CARDS[x].rarity === 'heroic').reduce((a, x) => a + heldOf(s, x), 0), 0);
    assert.throws(() => at(builder('leviathan', 49), { type: 'buildRod', rod: 'leviathan' }), /fishing level 50/);
    const leap = builder('leviathan');
    leap.fishing.rod = 'leaping';
    assert.throws(() => at(leap, { type: 'buildRod', rod: 'leviathan' }), /made of the Stormcaller Rod/);
    const gem = builder('leviathan');
    delete gem.stacks.emerald;
    assert.equal(rodBuild(gem, 'leviathan').why, 'needs');
    assert.throws(() => at(gem, { type: 'buildRod', rod: 'leviathan' }), /2 Emerald/);
    // the rods in the save are kept by their names (the best one in hand): a save with it cleaned keeps it
    assert.equal(validate(structuredClone(s)).fishing.rod, 'leviathan');
    // and the rod works: rarer fish x3, the zone +18
    assert.deepEqual([rodOf(s).rare, rodOf(s).zone, autoMsOf(s, NOW)], [3, 18, 2 * 60 * 1000]);
});

test('a fisher otter: given a rod, it fills its basket while the player is away, and stops when it is full', () => {
    const s = fisher();
    s.river.otters.push({ no: 1, rarity: 'common', skin: 'brown' });
    assert.throws(() => at(s, { type: 'otterWork', no: 1 }), /rod/);
    at(s, { type: 'buyOtterRod', rod: 'wooden' });
    at(s, { type: 'otterWork', no: 1 });
    const every = T.fishing.rods.wooden.autoMs * R.otters.common.slow;
    assert.equal(basketOf(s, NOW + every * 3 + 5).n, 3);
    assert.throws(() => at(s, { type: 'otterStop' }, NOW + every * 3 + 5), /Empty the otters' basket/);
    const later = NOW + every * 1000;                            // long away: only a basketful
    const b = basketOf(s, later);
    assert.equal(b.n, R.otters.common.basket);
    assert.ok(b.full);
    const xp = s.fishing.xp;
    const r = at(s, { type: 'otterBasket' }, later);
    assert.equal(r.n, R.otters.common.basket);
    assert.equal(s.fishing.xp, xp, 'no fishing XP from an otter');
    assert.ok(r.cards.length > 0 && r.cards.length <= r.n, 'its fish (and a pack now and then)');
    assert.equal(basketOf(s, later).n, 0, 'emptied, it starts again');
    assert.equal(basketOf(s, later + every).n, 1);
    // a rarer otter is quicker and carries more
    assert.ok(R.otters.superior.slow < R.otters.common.slow && R.otters.superior.basket > R.otters.common.basket);
});

test('a bottle every little while: a note and a find; four map pieces make a map, and the map\'s X is dug for a chest', () => {
    const s = fisher();
    let t = NOW;
    assert.throws(() => at(s, { type: 'riverBottle' }, bottleNext(s) - 1), /No bottle/);
    let maps = 0;
    for (let i = 0; i < 400 && !maps; i++) {
        t = Math.max(t, bottleNext(s));
        const r = at(s, { type: 'riverBottle' }, t);
        assert.ok(typeof r.note === 'string' && r.note.length > 10);
        assert.ok(r.piece || r.pack || r.bait || r.coins);
        if (r.map) maps++;
    }
    assert.equal(s.river.maps, 1, 'a map within 400 bottles');
    const spot = digSpotOf(s);
    assert.ok(spot >= 0 && spot < RIVER_SPOTS.digs.length);
    assert.throws(() => at(s, { type: 'riverDig', spot: (spot + 1) % RIVER_SPOTS.digs.length }, t), /another place/);
    const coins = s.coins;
    const r = at(s, { type: 'riverDig', spot }, t);
    assert.ok(r.coins >= R.map.chest.coins[0] && r.coins <= R.map.chest.coins[1]);
    assert.equal(s.coins, coins + r.coins);
    assert.equal(s.river.maps, 0);
    assert.equal(digSpotOf(s), -1);
    assert.throws(() => at(s, { type: 'riverDig', spot }, t), /no Treasure Map/);
});

// the old fisher's board (B37, 0.48.28): a board of the day as the save keeps it, its orders given (the River's fishing level)
const board = (keys) => ({ day: DAY, level: R.mastery, keys, rolls: keys.map(() => 0), done: keys.map(() => false), taken: keys.map(() => false), got: keys.map(() => 0), rerolls: 0 });
/** A fish reeled in by hand (the cast's catch set: the fish asked). */
function reel(s, id) {
    s.fishing.pending = { no: s.fishing.casts, at: NOW - 2000, catch: { kind: 'card', id, rarity: CARDS[id].rarity, g: 120 }, water: 'river' };
    s.fishing.casts += 1;
    return at(s, { type: 'fishReel', hits: T.fishing.hits });
}

test('the old fisher\'s board: three orders a day of River fish, the same each time; bring and catch orders; no fish asked twice', () => {
    const s = fisher();
    const list = fisherOrders(s, DAY);
    assert.equal(list.length, R.board.count);
    assert.deepEqual(fisherOrders(s, DAY), list, 'the same again');
    let catches = 0, n = 0;
    for (let d = 0; d < 300; d++) {
        const day = fisherOrders(s, `d${d}`);
        const fish = day.flatMap((o) => Object.keys(o.needs));
        assert.equal(new Set(fish).size, fish.length, 'no fish asked twice');
        for (const o of day) {
            n++;
            if (o.type === 'catch') catches++;
            assert.ok(fish.every((id) => CARDS[id].kind === 'fish' && CARDS[id].water === 'river'), o.key);
            assert.ok(o.coins > 0 && o.xp > 0 && !o.done && !o.taken && o.got === 0, o.key);
        }
    }
    assert.ok(Math.abs(catches / n - R.board.catchPct / 100) < 0.05, `catch orders: ${catches} of ${n}`);
    // the numbers (mine): a bring order 30 of a common, 20 of a basic at the River's level, twice that at 50 (6 and 4 till
    // 0.49.0: the owner's "increase the quantity"); their price; fishing XP 0.4x what catching them gives: the coins and
    // XP of the 6 and 4 at 5x and 2x, as before ("not to inflate more the economy"). A catch order 3 of a common, at any
    // level; 15x the price, 6x the XP.
    const b = fisherOrderAt('bring:dace,chub', R.mastery);
    assert.deepEqual([b.needs, b.coins, b.xp], [{ dace: 30, chub: 20 }, (6 * 10 + 4 * 22) * 5, (6 * 10 + 4 * 15) * 2]);
    assert.deepEqual(fisherOrderAt('bring:dace,chub', 50).needs, { dace: 60, chub: 40 });
    assert.deepEqual(fisherOrderAt('bring:chub,brown_trout', 50).coins, fisherOrderAt('bring:chub,brown_trout', 50).needs.chub * 22 + fisherOrderAt('bring:chub,brown_trout', 50).needs.brown_trout * 50);
    const c = fisherOrderAt('catch:gudgeon', 50);
    assert.deepEqual([c.needs, c.coins, c.xp], [{ gudgeon: 3 }, 3 * 12 * 15, 3 * 10 * 6]);
    for (const key of ['bring:dace', 'catch:dace,chub', 'bring:chub,dace', 'catch:minnow', 'catch:steelhead', 'pick:dace', 'bring:dace,dace']) assert.equal(fisherOrderAt(key, 30), null, key);
});

test('the day\'s board is kept before a fishing level is reached: its orders do not grow while they wait (bug hunt 5)', () => {
    const s = fisher();
    const xpTo = (L) => { let x = 0; for (let l = 1; l < L; l++) x += masteryXpFor(l); return x; };
    s.fishing.xp = xpTo(45) - 1;
    const before = fisherOrders(s, DAY);
    assert.notEqual(s.river.board?.day, DAY, '(not kept by a look)');
    assert.notDeepEqual(fisherOrders({ ...s, fishing: { ...s.fishing, xp: xpTo(45) } }, DAY).map((o) => o.needs), before.map((o) => o.needs), '(the level 45 board asks more)');
    const r = reel(s, 'dace');
    assert.equal(r.levelUp, 45);
    assert.deepEqual(fisherOrders(s, DAY), before, 'as seen in the morning');
    assert.equal(s.river.board.level, 44);
    // the next day: drawn at the level of then
    assert.equal(fisherBoard(s, 'd2').level, 45);
});

test('a bring order is given from the bag at once: its fish, for coins, fishing XP and the player\'s XP; once', () => {
    const s = fisher();
    s.river.board = board(['bring:dace,chub', 'catch:gudgeon', 'bring:bleak,nase']);
    const [o] = fisherOrders(s, DAY);
    assert.throws(() => at(s, { type: 'hutGive', slot: 0 }), /wants 30 Dace and 20 Chub/);
    assert.throws(() => at(s, { type: 'hutTake', slot: 0 }), /from your bag/);
    give(s, 'dace', 31);
    give(s, 'chub', 20);
    const coins = s.coins, xp = s.fishing.xp, pxp = s.player.xp, pay = orderPlayerXp(s);
    const r = at(s, { type: 'hutGive', slot: 0, id: o.key });
    assert.deepEqual([count(s, 'dace'), count(s, 'chub')], [1, 0]);
    assert.deepEqual([s.coins, s.fishing.xp, r.player.xp, s.player.xp], [coins + o.coins, xp + o.xp, pay, pxp + pay]);
    assert.throws(() => at(s, { type: 'hutGive', slot: 0 }), /has that one already/);
    assert.throws(() => at(s, { type: 'hutReroll', slot: 0 }), /has that one already/);
    assert.throws(() => at(s, { type: 'hutGive', slot: 2, id: 'bring:dace,chub' }), /changed/);
    assert.throws(() => at(s, { type: 'hutGive', slot: 3 }), /no such order/);
    assert.deepEqual(validate(JSON.parse(JSON.stringify(s))).river.board, s.river.board, 'kept by the save');
    // the pack an order pays, now and then: about the numbers' share of a hundred orders
    let packs = 0;
    for (let d = 0; d < 400; d++) for (const x of fisherOrders(s, `d${d}`)) if (x.pack) packs++;
    const want = Object.values(R.board.pack).reduce((a, p) => a + p, 0) / 100;
    assert.ok(Math.abs(packs / 1200 - want) < 0.04, `packs: ${packs} of 1200`);
});

test('a catch order: taken on, then each of its fish caught counts; given once caught, the fish kept', () => {
    const s = fisher();
    s.river.board = board(['catch:gudgeon', 'bring:dace,chub', 'bring:bleak,nase']);
    const [o] = fisherOrders(s, DAY);
    assert.throws(() => at(s, { type: 'hutGive', slot: 0 }), /Take that one on first/);
    reel(s, 'gudgeon');
    assert.equal(fisherOrders(s, DAY)[0].got, 0, 'not before it is taken on');
    at(s, { type: 'hutTake', slot: 0, id: o.key });
    assert.throws(() => at(s, { type: 'hutTake', slot: 0 }), /already/);
    assert.equal(reel(s, 'gudgeon').board, true);
    assert.equal(reel(s, 'dace').board, undefined, 'another fish: not counted');
    assert.equal(fisherOrders(s, DAY)[0].got, 1);
    assert.equal(validate(JSON.parse(JSON.stringify(s))).river.board.got[0], 1, 'kept by the save');
    assert.throws(() => at(s, { type: 'hutGive', slot: 0 }), /Catch 2 more Gudgeon/);
    for (let i = 0; i < 4; i++) reel(s, 'gudgeon');
    assert.equal(fisherOrders(s, DAY)[0].got, 3, 'no more than it asks');
    const held = count(s, 'gudgeon'), coins = s.coins;
    const r = at(s, { type: 'hutGive', slot: 0 });
    assert.equal(count(s, 'gudgeon'), held, 'the fish stay the player\'s');
    assert.equal(s.coins, coins + r.coins);
    assert.equal(r.coins, o.coins);
    // caught on another day: that day's board, not this one
    const next = fisherBoard(s, '2027-01-16');
    assert.notEqual(next, s.river.board);
    assert.deepEqual([next.done, next.taken, next.got], [[false, false, false], [false, false, false], [0, 0, 0]]);
});

test('an order drawn again: the first of a day free, then coins; it asks for none of the others\' fish; taken on, it starts over', () => {
    const s = fisher();
    s.river.board = board(['catch:gudgeon', 'bring:dace,chub', 'bring:bleak,nase']);
    at(s, { type: 'hutTake', slot: 0 });
    reel(s, 'gudgeon');
    const coins = s.coins;
    const r1 = at(s, { type: 'hutReroll', slot: 0, id: 'catch:gudgeon' });
    assert.equal(r1.coins, 0, 'the first is free');
    const now = fisherOrders(s, DAY);
    assert.notEqual(now[0].key, 'catch:gudgeon');
    assert.deepEqual([now[0].taken, now[0].got, now[1].key, now[2].key], [false, 0, 'bring:dace,chub', 'bring:bleak,nase']);
    for (let i = 0; i < 6; i++) {
        at(s, { type: 'hutReroll', slot: 0 });
        const fish = fisherOrders(s, DAY).flatMap((x) => Object.keys(x.needs));
        assert.equal(new Set(fish).size, fish.length, 'no fish asked twice');
    }
    assert.equal(s.coins, coins - 6 * R.board.reroll);
    s.coins = R.board.reroll - 1;
    assert.throws(() => at(s, { type: 'hutReroll', slot: 0 }), /more coins/);
});

test('the board\'s moves on the server: their slot and order key go through; the board is kept', async () => {
    let value = null;
    const store = { get: () => value, set: (v) => { value = structuredClone(v); } };
    const db = memoryDb(store);
    let seeds = 900;
    const T0 = Date.parse(`${DAY}T12:00:00Z`);
    const send = (ops) => play({ user: 'ana', ops, db, now: T0, seed: () => seeds++ });
    await send([]);
    const v = structuredClone(value), d = v.saves.ana.data;
    d.player = { xp: playerXpFor(Math.max(unlockLevel('lake'), 15)) };
    d.fishing = { ...d.fishing, xp: xpTo(R.mastery) };
    d.river = { ...d.river, board: board(['catch:gudgeon', 'bring:dace,chub', 'bring:bleak,nase']) };
    d.stacks = { ...d.stacks, dace: 30, chub: 20 };
    store.set(v);
    const one = async (op) => { const r = (await send([op])).body.results[0]; assert.ok(!r.error, `${op.type}: ${r.error}`); return r.result; };
    await one({ type: 'hutTake', slot: 0, id: 'catch:gudgeon' });
    const given = await one({ type: 'hutGive', slot: 1, id: 'bring:dace,chub' });
    assert.ok(given.coins > 0 && given.player.xp > 0);
    const re = await one({ type: 'hutReroll', slot: 2, id: 'bring:bleak,nase' });
    assert.equal(re.coins, 0);
    const kept = value.saves.ana.data.river.board;
    assert.deepEqual([kept.taken, kept.done, kept.rerolls], [[true, false, false], [false, true, false], 1]);
    assert.notEqual(kept.keys[2], 'bring:bleak,nase');
});

test('the drying shed: wood dries at once into the next wood up; upgrades unlock the better woods', () => {
    const s = fisher();
    const S = T.fishing.river.shed;
    assert.deepEqual(s.river.shed, []);
    assert.throws(() => at(s, { type: 'dry', wood: 'willow_twig' }), /takes 5 Willow Twig/);
    give(s, 'willow_twig', 11);
    give(s, 'wood_log', 3);
    assert.equal(at(s, { type: 'dry', wood: 'willow_twig', n: 2 }).cards.length, 2);
    assert.equal(count(s, 'willow_twig'), 1);
    assert.equal(count(s, 'wood_log'), 5);
    give(s, 'bark', 5);
    at(s, { type: 'dry', wood: 'bark' });
    assert.equal(count(s, 'bark'), 0, 'a Log takes 5 Bark (0.48.25)');
    assert.equal(count(s, 'wood_log'), 6);
    // Finewood: 3 Logs, from the start (the recipe says the wood it takes: a Log has two)
    assert.equal(at(s, { type: 'dry', wood: 'log_fine' }).cards.length, 1);
    assert.equal(count(s, 'finewood'), 1);
    assert.equal(count(s, 'wood_log'), 3);
    give(s, 'wood_log', -2);
    assert.throws(() => at(s, { type: 'dry', wood: 'log_fine' }), /takes 3 Log/);
    give(s, 'wood_log', 2);
    assert.equal(S.dry.driftwood, undefined, 'driftwood is kept for the Forge and the totem');
    assert.throws(() => at(s, { type: 'dry', wood: 'wood_log' }), /needs an upgrade/, 'Log to Hardwood: locked to start');
    for (const bad of [0, -1, 1.5, '2', S.most + 1]) assert.throws(() => at(s, { type: 'dry', wood: 'willow_twig', n: bad }), /at one go/, String(bad));
    assert.throws(() => at(s, { type: 'dry', wood: 'mushroom' }), /does not dry/);
    assert.throws(() => at(s, { type: 'dry', wood: 'constructor' }), /does not dry|not allowed/);
    assert.throws(() => at(s, { type: 'rackAdd' }), /upgrade takes/);
    for (const [id, n] of Object.entries(S.ups[0])) give(s, id, n);
    at(s, { type: 'rackAdd' });
    assert.equal(s.river.rackUp, 1);
    at(s, { type: 'dry', wood: 'wood_log' });
    assert.equal(count(s, 'hardwood'), 1);
    assert.throws(() => at(s, { type: 'dry', wood: 'hardwood' }), /does not dry/, 'Hardwood no longer dries into Bog Oak');
    assert.throws(() => at(s, { type: 'dry', wood: 'finewood' }), /needs an upgrade/, 'Finewood does, after the second upgrade');
    for (const [id, n] of Object.entries(S.ups[1])) give(s, id, n);
    at(s, { type: 'rackAdd' });
    assert.throws(() => at(s, { type: 'rackAdd' }), /all the way/);
    assert.equal(validate(JSON.parse(JSON.stringify(s))).river.rackUp, 2, 'kept on load');
    // every wood dries into a wood; every upgrade unlocks something
    for (const [id, d] of Object.entries(S.dry)) assert.ok(CARDS[d.from || id].type === 'wood' && CARDS[d.to].type === 'wood', id);
    for (const [id, d] of Object.entries(S.dry)) assert.ok(d.from ? !CARDS[id] && S.dry[d.from] : CARDS[id], `${id}: a card's name, or one that says what it takes`);
    assert.deepEqual(Object.values(S.dry).filter((d) => d.to === 'bog_oak').map((d) => [d.from, d.n]), [[undefined, 3]]);
    assert.equal(S.dry.finewood.to, 'bog_oak');
    assert.equal(CARDS.finewood.rarity, 'uncommon');
    for (let u = 1; u <= S.ups.length; u++) assert.ok(Object.values(S.dry).some((d) => d.up === u), `shed upgrade ${u}`);
});

test('what was left on a rack or a pan when they took time is kept, ready to take', () => {
    const s = fisher();
    s.river.shed = [{ wood: 'wood_log', at: NOW }, null, { wood: 'driftwood', at: NOW + 99e9 }, { wood: 'hardwood', at: NOW }];
    s.river.pans = [null, { dish: 'smoked_fish', at: NOW }];
    const v = validate(JSON.parse(JSON.stringify(s)));
    assert.deepEqual(v.river.shed, [{ wood: 'wood_log' }, { wood: 'bark' }, { wood: 'finewood' }], 'driftwood left on a rack still gives its Log, Hardwood its Bog Oak');
    at(v, { type: 'shedTake', rack: 2 });
    assert.equal(count(v, 'bog_oak'), 1);
    assert.deepEqual(v.river.pans, [{ dish: 'smoked_fish' }]);
    at(v, { type: 'shedTake', rack: 1 });
    assert.equal(count(v, 'wood_log'), 1);
    assert.deepEqual(v.river.shed, [{ wood: 'wood_log' }]);
    at(v, { type: 'cookTake', pan: 0 });
    assert.equal(v.items.smoked_fish, 1);
    assert.deepEqual(v.river.pans, []);
    assert.throws(() => at(v, { type: 'cookTake', pan: 0 }), /Nothing/);
});

test('the beaver dam: a Willow Twig (now and then a Beaver Tooth) every half hour', () => {
    const s = fisher();
    at(s, { type: 'damTap' }, NOW);
    assert.equal(count(s, 'willow_twig') + count(s, 'beaver_tooth'), 1);
    assert.throws(() => at(s, { type: 'damTap' }, NOW + 1000), /busy|wait|later/i);
    at(s, { type: 'damTap' }, damNext(s));
    assert.equal(count(s, 'willow_twig') + count(s, 'beaver_tooth'), 2);
});

test('every dish at the campfire takes wood for the fire; every upgrade unlocks dishes', () => {
    for (const [id, c] of Object.entries(R.cook)) assert.ok(Object.keys(c.needs).some((n) => CARDS[n].type === 'wood') && Number.isInteger(c.up), id);
    for (let u = 1; u <= R.cookUps.length; u++) assert.ok(Object.values(R.cook).some((c) => c.up === u), `campfire upgrade ${u}`);
});

test('every card an upgrade of the campfire or the shed takes can be found: shaken, fished up, dried or tapped from the dam', () => {
    const found = new Set([...Object.values(POOLS).flatMap((p) => Object.values(p).flat()), ...Object.values(R.shed.dry).map((d) => d.to), 'willow_twig', 'beaver_tooth']);
    for (const up of [...R.cookUps, ...R.shed.ups]) for (const id of Object.keys(up)) assert.ok(found.has(id), id);
    for (const c of Object.values(R.cook)) for (const id of Object.keys(c.needs)) assert.ok(found.has(id), id);
    assert.equal(T.items.golden_pie.ms, 3 * 60 * 60 * 1000, 'Golden Pie: three hours');
});

test('the campfire: River fish and finds cooked at once into dishes, used like a boost', () => {
    const s = fisher();
    s.river.panUp = 1;
    assert.equal(cookState(s, 'smoked_fish').ok, false);
    assert.throws(() => at(s, { type: 'cook', dish: 'smoked_fish' }));
    const rare = fishOf('river').find((id) => CARDS[id].rarity === 'rare');
    give(s, rare, 2);
    give(s, 'finewood', 3);
    give(s, fishOf('lake').find((id) => CARDS[id].rarity === 'rare'), 1);          // (a Lake fish does not count)
    assert.equal(cookCan(s, 'smoked_fish'), 2);
    assert.throws(() => at(s, { type: 'cook', dish: 'smoked_fish', n: 3 }), /needs 3 rare/);
    assert.equal(at(s, { type: 'cook', dish: 'smoked_fish', n: 2 }).n, 2);
    assert.equal(s.items.smoked_fish, 2);
    assert.equal(count(s, rare), 0);
    assert.equal(count(s, 'finewood'), 1);
    const before = autoMsOf(s, NOW);
    at(s, { type: 'useItem', item: 'smoked_fish' });
    assert.ok(autoMsOf(s, NOW + 1000) < before, 'the auto rod is quicker while it lasts');
    assert.equal(autoMsOf(s, NOW + T.items.smoked_fish.ms * 2 + 1000), before);
});

test('the campfire: upgrades unlock dishes', () => {
    const s = fisher();
    give(s, fishOf('river').find((id) => CARDS[id].rarity === 'common'), 6);
    give(s, 'sticks', 2);
    at(s, { type: 'cook', dish: 'grilled_dace' });
    at(s, { type: 'cook', dish: 'grilled_dace' });
    assert.equal(s.items.grilled_dace, 2, 'no pan to wait for');
    give(s, fishOf('river').find((id) => CARDS[id].rarity === 'rare'), 1);
    give(s, 'finewood', 1);
    assert.equal(cookCan(s, 'smoked_fish'), 0);
    assert.throws(() => at(s, { type: 'cook', dish: 'smoked_fish' }), /needs an upgrade/);
    assert.throws(() => at(s, { type: 'panAdd' }), /upgrade takes/);
    for (const [id, n] of Object.entries(R.cookUps[0])) give(s, id, n);
    at(s, { type: 'panAdd' });
    assert.equal(count(s, 'caddis_case'), 0);
    at(s, { type: 'cook', dish: 'smoked_fish' });
    for (const [id, n] of Object.entries(R.cookUps[1])) give(s, id, n);
    at(s, { type: 'panAdd' });
    assert.throws(() => at(s, { type: 'panAdd' }), /all the way/);
    assert.equal(validate(JSON.parse(JSON.stringify(s))).river.panUp, 2, 'kept on load');
});

test('a save from before the River gets its River on load', () => {
    const s = fisher();
    delete s.river;
    delete s.fishing.autoWater;
    validate(s);
    assert.deepEqual(s.river.otters, []);
    assert.equal(s.river.maps, 0);
    assert.equal(s.fishing.autoWater, 'lake');
});

test('the Golden Reel: fished up at the River only, and with it held the rod by itself catches autoPct % sooner', async () => {
    const { rollCatch, autoMsOf } = await import('../js/game/fishing.js');
    assert.equal(CARDS.golden_reel.kind, 'treasure');
    assert.equal(CARDS.golden_reel.source, 'river');
    const s = newSave(7);
    const before = autoMsOf(s);
    s.cards['golden_reel#1'] = { id: 'golden_reel', n: 1, q: {}, xp: 0, at: 0 };
    assert.equal(autoMsOf(s), Math.round(before * (100 - T.fishing.treasureBonus.golden_reel.autoPct) / 100));
    // (a treasure every cast, for the test: the River's is the Golden Reel, the Lake's never; an otter's catch never one)
    const was = T.fishing.treasureIn;
    T.fishing.treasureIn = 1;
    try {
        for (let no = 0; no < 50; no += 1) {
            assert.equal(rollCatch(11, no, 1, false, 1, 1, { water: 'river' }).id, 'golden_reel');
            assert.notEqual(rollCatch(11, no, 1, false, 1, 1, { water: 'lake' }).id, 'golden_reel');
            assert.notEqual(rollCatch(11, no, 1, true, 1, 1, { water: 'river', otter: true }).rarity, 'treasure');
        }
    } finally { T.fishing.treasureIn = was; }
});

test('skewers: the Fish Skewer (+1 level) after campfire upgrade 1 for 8 basic fish and 2 twigs; the Grand Skewer (+3) after upgrade 2', async () => {
    const { levelOf } = await import('../js/game/cards.js');
    const { poolOf } = await import('../js/game/merchant.js');
    assert.deepEqual(R.cook.fish_skewer, { fish: ['basic', 8], needs: { willow_twig: 2 }, up: 1 });
    assert.deepEqual(R.cook.grand_skewer, { fish: ['uncommon', 10], needs: { willow_twig: 4, hardwood: 1 }, up: 2 });
    assert.equal(T.items.fish_skewer.levels, 1);
    assert.equal(T.items.grand_skewer.levels, 3);
    assert.equal(T.items.grand_skewer.rarity, 'superior');
    const s = fisher();
    const basic = fishOf('river').find((id) => CARDS[id].rarity === 'basic');
    const unc = fishOf('river').find((id) => CARDS[id].rarity === 'uncommon');
    give(s, basic, 8); give(s, unc, 10); give(s, 'willow_twig', 6); give(s, 'hardwood', 1);
    assert.throws(() => at(s, { type: 'cook', dish: 'fish_skewer' }), /needs an upgrade/, 'not at the start any more');
    s.river.panUp = 1;
    assert.throws(() => at(s, { type: 'cook', dish: 'grand_skewer' }), /needs an upgrade/);
    at(s, { type: 'cook', dish: 'fish_skewer' });
    assert.equal(count(s, basic), 0);
    assert.equal(count(s, 'willow_twig'), 4);
    s.river.panUp = 2;
    give(s, unc, -1);
    assert.equal(cookState(s, 'grand_skewer').ok, false, '9 of 10 uncommon fish are not enough');
    give(s, unc, 1);
    at(s, { type: 'cook', dish: 'grand_skewer' });
    assert.equal(count(s, unc), 0);
    assert.equal(count(s, 'willow_twig'), 0);
    assert.equal(count(s, 'hardwood'), 0);
    const cid = Object.keys(CARDS).find((id) => CARDS[id].kind === 'creature' && CARDS[id].rarity === 'common');
    give(s, cid, 1);
    const uid = Object.keys(s.cards).find((u) => s.cards[u].id === cid);
    assert.equal(levelOf(s.cards[uid].xp), 1);
    at(s, { type: 'useItem', item: 'grand_skewer', uid });
    assert.equal(levelOf(s.cards[uid].xp), 4, 'three whole levels');
    at(s, { type: 'useItem', item: 'fish_skewer', uid });
    assert.equal(levelOf(s.cards[uid].xp), 5, 'one whole level');
    assert.ok(!poolOf('fishmonger').some((o) => o.id === 'treat:grand_skewer'), 'the Grand Skewer is cooked only, not traded');
    assert.ok(poolOf('fishmonger').some((o) => o.id === 'treat:fish_skewer'));
    const old = fisher();
    old.items.fish_skewer = 7;                                                       // (an old save's skewers, cooked when they were cheap)
    assert.equal(validate(JSON.parse(JSON.stringify(old))).items.fish_skewer, 7, 'kept');
});
