// Fishing at the Lake: what a cast hooks, the reel, the rod that fishes by itself, mastery and its track.
import test from 'node:test';
import assert from 'node:assert/strict';
import { packRank } from '../js/game/prizes.js';
import { T, RARITY } from '../js/data/tuning.js';
import { CARDS } from '../js/data/cards.js';
import { coinsOf, isStack, gotCard } from '../js/game/cards.js';
import { newSave, migrate, validate, SAVE_VERSION } from '../js/game/save.js';
import { applyOp, mintPlan } from '../js/game/ops.js';
import { playerXpFor, unlockLevel } from '../js/game/player.js';
import { rollCatch, fishOdds, poolOdds, needleOf, masteryInfo, masteryXpFor, trackBetween, FISH_IDS, fishOf, WATER_MATERIAL, catchXp, packsAt, TREASURE_IDS, boardRanks, boardStats, dayStats, countToday, fishGrams, kgText } from '../js/game/fishing.js';

const NOW = 1_800_000_000_000;
const at = (s, o, now) => applyOp(s, o, { now, dateKey: '2026-12-07' });
function angler(level = unlockLevel('lake')) {
    const s = newSave(41, NOW);
    s.player.xp = playerXpFor(level);
    return s;
}

test('fish: five of each rarity, of kind fish, water, with a price; sold for that price', () => {
    assert.equal(FISH_IDS.length, 70, 'the Lake\'s 35 and the River\'s 35 (the Heroic ones since 2026-12-30)');
    for (const w of ['lake', 'river']) {
        for (const r of ['common', 'basic', 'uncommon', 'rare', 'superior', 'epic', 'heroic']) assert.equal(fishOf(w).filter((id) => CARDS[id].rarity === r).length, 5, `${w} ${r}`);
    }
    assert.ok(fishOf('lake').every((id) => !fishOf('river').includes(id)), 'none of the Lake\'s fish are at the River');
    // the same worth: each rarity's prices at the River are the Lake's
    for (const r of ['common', 'basic', 'uncommon', 'rare', 'superior', 'epic', 'heroic']) {
        const prices = (w) => fishOf(w).filter((id) => CARDS[id].rarity === r).map((id) => CARDS[id].price).sort((a, b) => a - b);
        assert.deepEqual(prices('river'), prices('lake'), r);
    }
    assert.ok(T.fishing.sets.epic && T.fishing.xp.epic > T.fishing.xp.superior && needleOf('epic').zonePct < needleOf('superior').zonePct, 'Epic: a set, more XP, a harder needle');
    assert.ok(T.fishing.sets.heroic && T.fishing.river.sets.heroic && T.fishing.xp.heroic > T.fishing.xp.epic && needleOf('heroic').zonePct < needleOf('epic').zonePct
        && T.fishing.fish.heroic < T.fishing.fish.epic && T.fishing.kg.heroic[0] > T.fishing.kg.epic[0], 'Heroic: rarer than Epic, heavier, a set at both waters, more XP, a harder needle');
    for (const id of FISH_IDS) assert.deepEqual([CARDS[id].kind, CARDS[id].element, CARDS[id].price > 0], ['fish', 'water', true]);
    assert.equal(coinsOf({ id: 'arapaima', n: 1, q: {}, xp: 0 }), CARDS.arapaima.price);
    assert.ok(CARDS.arapaima.price > CARDS.sturgeon.price && CARDS.sturgeon.price > CARDS.minnow.price);
});

test('a cast hooks what the pool says, as often as it says; the auto rod gets rarer things less', () => {
    const tally = (auto, level = 1) => {
        const got = { fish: 0, junk: 0, charm: 0, creature: 0, pack: 0, rare: 0 };
        for (let no = 0; no < 20000; no++) {
            const c = rollCatch(7, no, level, auto);
            assert.deepEqual(rollCatch(7, no, level, auto), c, 'the same every time');
            if (c.kind === 'pack') got.pack++;
            else if (c.id === 'forge_charm') got.charm++;
            else if (CARDS[c.id].kind === 'material' && CARDS[c.id].source === 'water') got.junk++;
            else if (CARDS[c.id].kind === 'fish') { got.fish++; if (['rare', 'superior'].includes(c.rarity)) got.rare++; } else { got.creature++; assert.equal(CARDS[c.id].element, 'water'); }
        }
        return got;
    };
    const hand = tally(false);
    const pct = (n) => n / 200;
    // (the weights out of all of them: since 2026-12-31 the Fishing Pack's 2.5 with the Starter Pack's 0.5, about 1 cast in 34 a pack)
    const want = Object.fromEntries(poolOdds(false, 1));
    assert.ok(Math.abs(want.fish - (85 * 100) / 102.5) < 1e-9 && Math.abs(want.pack - (3 * 100) / 102.5) < 1e-9, JSON.stringify(want));
    assert.ok(Math.abs(pct(hand.fish) - want.fish) < 1.5 && Math.abs(pct(hand.junk) - want.junk) < 1 && Math.abs(pct(hand.charm) - want.charm) < .6 && Math.abs(pct(hand.creature) - want.creature) < .6 && Math.abs(pct(hand.pack) - want.pack) < .6, JSON.stringify(hand));
    const auto = tally(true);
    assert.ok(auto.charm < hand.charm * .75 && auto.rare < hand.rare * .75, `${JSON.stringify(auto)} / ${JSON.stringify(hand)}`);
    const master = tally(false, 50);
    assert.ok(master.rare > hand.rare * 1.2, 'mastery brings rarer fish');
    assert.ok(Math.abs(poolOdds().reduce((a, [, n]) => a + n, 0) - 100) < 1e-9 && Math.abs(fishOdds(1).reduce((a, [, n]) => a + n, 0) - 100) < 1e-9);
    // the needle: a rarer catch is harder, mastery widens the zone
    assert.ok(needleOf('superior').zonePct < needleOf('common').zonePct && needleOf('superior').sweepMs < needleOf('common').sweepMs);
    assert.ok(needleOf('common', 30).zonePct > needleOf('common', 1).zonePct);
});

test('cast and reel: three hits land the catch; fewer lose it; casts are spaced; the reel waits for a bite', () => {
    let s = angler();
    assert.throws(() => at(angler(1), { type: 'fishCast' }, NOW), /Lake opens/);
    assert.throws(() => at(s, { type: 'fishReel', hits: 3 }, NOW), /Cast first/);
    const cast = at(s, { type: 'fishCast' }, NOW);
    s = cast.save;
    assert.ok(typeof cast.result.rarity === 'string' && s.fishing.pending);
    assert.throws(() => at(s, { type: 'fishCast' }, NOW + 1000), /Wait a moment/);
    assert.throws(() => at(s, { type: 'fishReel', hits: 3 }, NOW + 500), /wait for a bite/);
    const lost = at(s, { type: 'fishReel', hits: 2 }, NOW + 3000);
    assert.deepEqual([lost.result.caught, lost.save.fishing.pending, lost.save.fishing.xp], [false, null, 0]);
    // land a few, counting cards, mastery and coins from selling
    let t = NOW + 10000;
    let landed = 0;
    for (let i = 0; i < 40; i++, t += 5000) {
        s = at(s, { type: 'fishCast' }, t).save;
        const c = s.fishing.pending.catch;
        const plan = mintPlan(s, { type: 'fishReel', hits: 3 }, t + 3000);
        const r = at(s, { type: 'fishReel', hits: 3 }, t + 3000);
        s = r.save;
        assert.equal(r.result.caught, true);
        assert.equal(plan.length, c.kind === 'card' && !isStack(c.id) ? 1 : 0, 'a number only for a card that is no fish or material');
        if (c.kind === 'card') assert.equal(gotCard(s, r.result.cards[0]).id, c.id);
        if (c.kind === 'card' && isStack(c.id)) assert.ok(s.stacks[c.id] > 0, 'a fish or material goes onto its count');
        assert.equal(r.result.xp, catchXp(c));
        landed++;
    }
    assert.ok(s.fishing.xp > 0 && landed === 40);
    const fish = Object.entries(s.stacks).filter(([id]) => CARDS[id].kind === 'fish');
    const worth = fish.reduce((a, [id, n]) => a + CARDS[id].price * n, 0);
    const sold = at(s, { type: 'sellFish' }, t);
    assert.deepEqual([sold.result.coins, sold.result.n, sold.save.coins], [worth, fish.reduce((a, [, n]) => a + n, 0), s.coins + worth]);
    assert.ok(fish.length && Object.keys(sold.save.stacks).every((id) => CARDS[id].kind !== 'fish'), 'every fish sold');
    assert.throws(() => at(sold.save, { type: 'sellFish' }, t), /no fish/);
});

test('the rod by itself: one catch every two minutes, half the mastery', () => {
    let s = angler();
    const r = at(s, { type: 'fishAuto' }, NOW);
    s = r.save;
    assert.equal(r.result.caught, true);
    assert.equal(r.result.auto, true);
    assert.throws(() => at(s, { type: 'fishAuto' }, NOW + T.fishing.rods.wooden.autoMs - 1), /still waiting/);
    assert.doesNotThrow(() => at(s, { type: 'fishAuto' }, NOW + T.fishing.rods.wooden.autoMs));
    // a better rod fishes by itself sooner
    s.fishing.rod = 'golden';
    assert.doesNotThrow(() => at(s, { type: 'fishAuto' }, NOW + T.fishing.rods.golden.autoMs));
    assert.equal(catchXp({ kind: 'card', id: 'sturgeon', rarity: 'rare' }, true), T.fishing.xp.rare / 2);
});

test('the rod by itself: its first catch a whole wait after it is turned on; not at the same time as a cast', () => {
    const W = T.fishing.rods.wooden.autoMs;
    let s = angler();
    s.fishing.lastAuto = NOW - 10 * W;                              // (it last caught long ago)
    s = at(s, { type: 'fishAutoOn' }, NOW).save;
    assert.throws(() => at(s, { type: 'fishAuto' }, NOW + 1), /still waiting/, 'turned on: no catch at once');
    assert.throws(() => at(s, { type: 'fishAuto' }, NOW + W - 1), /still waiting/);
    assert.doesNotThrow(() => at(s, { type: 'fishAuto' }, NOW + W));
    // a cast by hand: the rod catches nothing while it is out, and waits a whole time again after
    const cast = at(s, { type: 'fishCast' }, NOW + W - 5000).save;
    assert.throws(() => at(cast, { type: 'fishAuto' }, NOW + W), /Reel in the cast first/);
    const reeled = at(cast, { type: 'fishReel', hits: T.fishing.hits }, NOW + W).save;
    assert.throws(() => at(reeled, { type: 'fishAuto' }, NOW + W + 1000), /still waiting/);
    assert.doesNotThrow(() => at(reeled, { type: 'fishAuto' }, NOW + 2 * W));
    // turning the rod on while a cast is out (a bite left): the cast goes, and the rod's wait counts from when it was thrown
    const dropped = at(cast, { type: 'fishAutoOn' }, NOW + W).save;
    assert.equal(dropped.fishing.pending, null);
    assert.throws(() => at(dropped, { type: 'fishReel', hits: T.fishing.hits }, NOW + W + 2000), /Cast first/);
    assert.throws(() => at(dropped, { type: 'fishAuto' }, NOW + 2 * W - 5001), /still waiting/);
    assert.doesNotThrow(() => at(dropped, { type: 'fishAuto' }, NOW + 2 * W - 5000), 'a whole wait after the cast');
    // a cast long gone: due at once, not owed more than one catch
    const old = at(cast, { type: 'fishAutoOn' }, NOW + 5 * W).save;
    assert.equal(old.fishing.lastAuto, NOW + 4 * W);
});

test('B35: a fishing level takes 4 times the XP of before (50 + 25 a level), and a save from before keeps its level and bar', () => {
    for (const L of [1, 2, 10, 30, 49]) assert.equal(masteryXpFor(L), 4 * (50 + 25 * (L - 1)));
    let total = 0;
    for (let L = 1; L < 50; L++) total += masteryXpFor(L);
    assert.equal(total, 4 * 31850, 'levels 1 to 50: 127,400 XP');
    // (the old curve, to compare what a save from before showed)
    const oldInfo = (xp) => { let level = 1, left = xp; while (level < 50 && left >= 50 + 25 * (level - 1)) { left -= 50 + 25 * (level - 1); level++; } return { level, into: left }; };
    const s = newSave(7, NOW);
    for (const xp of [0, 49, 50, 1234, 17000, 31849, 31850, 40000]) {
        const up = migrate(JSON.stringify({ ...structuredClone(s), v: 25, fishing: { ...s.fishing, xp, today: { d: '2027-01-01', g: 0, bestFish: null, fish: 3, xp: 120 } } }));
        assert.equal(up.v, SAVE_VERSION);
        assert.equal(up.fishing.xp, xp * 4);
        assert.equal(up.fishing.today.xp, 480, 'the day\'s XP for the board too');
        const was = oldInfo(xp), now = masteryInfo(up.fishing.xp);
        assert.equal(now.level, was.level, `level at ${xp} XP`);
        if (!now.max) assert.equal(now.into, was.into * 4, 'the bar as full as before');
        assert.equal(migrate(JSON.stringify(up)).fishing.xp, xp * 4, 'once only');
    }
    const none = migrate(JSON.stringify({ ...structuredClone(s), v: 25, fishing: { ...s.fishing, xp: 10, today: null } }));
    assert.equal(none.fishing.today, null);
});

test('mastery: levels up to 50 from catch XP; the track gives its rewards once, on the way up', () => {
    assert.deepEqual(masteryInfo(0), { level: 1, into: 0, need: masteryXpFor(1), max: false });
    let total = 0;
    for (let L = 1; L < 50; L++) total += masteryXpFor(L);
    assert.equal(masteryInfo(total).level, 50);
    assert.equal(masteryInfo(total * 2).level, 50);
    assert.deepEqual(trackBetween(4, 5).map((r) => r.level), [5]);
    assert.deepEqual(trackBetween(5, 9), []);
    assert.equal(trackBetween(0, 50).length, Object.keys(T.fishing.track).length);
    for (let lv = 25; lv <= 50; lv++) assert.ok(T.fishing.track[lv], `mastery ${lv} gives something`);
    // landing the catch that reaches level 5 gives a Starter Pack
    let s = angler();
    let need = 0;
    for (let L = 1; L < 5; L++) need += masteryXpFor(L);
    s.fishing.xp = need - 1;
    const packs = s.packs.starter || 0;
    const r = at(s, { type: 'fishAuto' }, NOW);
    assert.equal(r.result.levelUp, 5);
    assert.equal(r.save.packs.starter, packs + 1 + (r.result.pack === 'starter' ? 1 : 0));
});

test('a version 16 save: starts fishing from nothing; a broken fishing record is mended', () => {
    const v16 = { ...structuredClone(angler()), v: 16 };
    delete v16.fishing;
    const up = migrate(JSON.stringify(v16));
    assert.equal(up.v, SAVE_VERSION);
    assert.deepEqual(up.fishing, { xp: 0, casts: 0, caught: {}, pending: null, lastCast: 0, lastAuto: 0, rod: 'wooden', bait: {}, use: null, sets: [], boardDay: '', won: [], first: false, today: null, autoWater: 'lake' });
    const odd = structuredClone(up);
    odd.fishing = { xp: -4, casts: 2.5, pending: { no: 1, at: 5, catch: { kind: 'card', id: 'nope', rarity: 'x' } }, lastCast: 'x' };
    assert.deepEqual(validate(odd).fishing, { xp: 0, casts: 0, caught: {}, lastCast: 0, lastAuto: 0, pending: null, autoWater: 'lake', rod: 'wooden', bait: {}, sets: [], boardDay: '', won: [], first: false, today: null, use: null });
});

test('the fishing shop: rods by mastery and coins, bait used up by casts and making rare fish likelier', () => {
    let s = angler();
    s.coins = 100000;
    assert.throws(() => at(s, { type: 'buyRod', rod: 'bamboo' }, NOW), /level 10/);
    let need = 0;
    for (let L = 1; L < 10; L++) need += masteryXpFor(L);
    s.fishing.xp = need;
    s = at(s, { type: 'buyRod', rod: 'bamboo' }, NOW).save;
    assert.deepEqual([s.fishing.rod, s.coins], ['bamboo', 100000 - T.fishing.rods.bamboo.price]);
    assert.throws(() => at(s, { type: 'buyRod', rod: 'wooden' }, NOW), /better one/);
    assert.throws(() => at(s, { type: 'buyRod', rod: 'golden' }, NOW), /level 40/);
    // bait: bought, chosen at once, one a cast, none left: no bait chosen
    const b = at(s, { type: 'buyBait', bait: 'worms', n: 2 }, NOW);
    s = b.save;
    assert.deepEqual([s.fishing.bait, s.fishing.use, b.result.coins], [{ worms: 2 }, 'worms', 2 * T.fishing.bait.worms.price]);
    assert.throws(() => at(s, { type: 'buyBait', bait: 'worms', n: 0 }, NOW), /number of bait/);
    // Shrimp from mastery 10 (this save has it), the Golden Lure only from 25
    assert.ok(at(s, { type: 'buyBait', bait: 'shrimp', n: 1 }, NOW).result);
    assert.throws(() => at(s, { type: 'buyBait', bait: 'lure', n: 1 }, NOW), /level 25/);
    assert.throws(() => at(s, { type: 'setBait', bait: 'lure' }, NOW), /none of that/);
    s = at(s, { type: 'fishCast' }, NOW).save;
    assert.deepEqual(s.fishing.bait, { worms: 1 });
    s = at(s, { type: 'fishReel', hits: 0 }, NOW + 2000).save;
    s = at(s, { type: 'fishCast' }, NOW + 10000).save;
    assert.deepEqual([s.fishing.bait, s.fishing.use], [{}, null]);
    // the odds: the rod's and the bait's x rare together
    const rare = (more) => fishOdds(1, false, more).filter(([r]) => r === 'rare' || r === 'superior').reduce((a, [, n]) => a + n, 0);
    assert.ok(rare(T.fishing.rods.golden.rare * T.fishing.bait.lure.rare) > rare(1) * 2.5);
    assert.ok(needleOf('rare', 1, T.fishing.rods.golden.zone).zonePct === needleOf('rare', 1).zonePct + T.fishing.rods.golden.zone);
});

test('the Forge Charm is a material: caught onto its count, and an old save\'s charms come onto it too', async () => {
    const { play } = await import('../server/play.js');
    const { memoryDb } = await import('../server/memory-db.js');
    // an old (version 17) save that held 3 charms as an item count: owed, and a material owed goes straight onto its count
    const old = { ...structuredClone(angler()), v: 17, items: { charm: 3 } };
    delete old.owed;
    delete old.stacks;
    delete old.fishing.rod; delete old.fishing.bait; delete old.fishing.use;
    const up = migrate(JSON.stringify(old));
    assert.deepEqual([up.owed, up.stacks.forge_charm, up.items.charm], [{}, 3, undefined]);
    let value = null;
    const db = memoryDb({ get: () => value, set: (v) => { value = structuredClone(v); } });
    await play({ user: 'ana', ops: [], db, now: NOW, seed: () => 1 });
    const v = structuredClone(value);
    v.saves.ana.data = old;
    value = v;
    const r = await play({ user: 'ana', ops: [], db, now: NOW + 1000, seed: () => 1 });
    const save = r.body.save;
    assert.deepEqual([save.owed, save.items.charm], [{}, undefined]);
    assert.equal(save.stacks.forge_charm, 3, 'a count, as any material');
    assert.equal(Object.values(save.cards).filter((c) => c.id === 'forge_charm').length, 0, 'no numbered charm cards');
    // many owed (more than the database would number in one call): all onto the count at once
    const many = structuredClone(value);
    many.saves.ana.data = { ...structuredClone(old), items: { charm: 30 } };
    value = many;
    const r2 = await play({ user: 'ana', ops: [], db, now: NOW + 2000, seed: () => 1 });
    assert.equal(r2.status, 200, JSON.stringify(r2.body).slice(0, 200));
    assert.equal(r2.body.save.stacks.forge_charm, 30);
    assert.deepEqual(r2.body.save.owed, {});
    value = v;
    await play({ user: 'ana', ops: [], db, now: NOW + 1000, seed: () => 1 });
    // a charm hooked and landed goes onto the count too, with no number asked
    let no = 0;
    while (rollCatch(save.seed, no).id !== 'forge_charm') no++;
    let s = structuredClone(save);
    s.fishing.casts = no;
    s = at(s, { type: 'fishCast' }, NOW + 10000).save;
    assert.equal(mintPlan(s, { type: 'fishReel', hits: 3 }, NOW + 13000).length, 0);
    const landed = at(s, { type: 'fishReel', hits: 3 }, NOW + 13000);
    assert.deepEqual([landed.result.cards[0].uid, landed.result.cards[0].id], [null, 'forge_charm']);
    assert.equal(landed.save.stacks.forge_charm, (s.stacks.forge_charm || 0) + 1);
});

test('every fish of a rarity caught: its reward, once, on the catch that makes it whole', async () => {
    const { applyOp } = await import('../js/game/ops.js');
    const { fishOf } = await import('../js/game/fishing.js');
    const { CARDS } = await import('../js/data/cards.js');
    const now = 1_800_000_000_000;
    const ctx = { now, dateKey: '2027-01-10' };
    let s = newSave(9, now);
    const common = fishOf('lake').filter((id) => CARDS[id].rarity === 'common');
    for (const id of common.slice(1)) { s.index[id] = { n: 1, first: now, best: 0 }; s.fishing.caught[id] = 1; }
    const land = (save, id, n) => {
        const t = save.fishing.lastCast + T.fishing.castMs + 1000;
        save.fishing.pending = { no: save.fishing.casts, at: t, catch: { kind: 'card', id, rarity: 'common' } };
        return applyOp(save, { type: 'fishReel', hits: T.fishing.hits, serials: [n] }, { ...ctx, now: t + T.fishing.minReelMs });
    };
    const coins = s.coins;
    const one = land(structuredClone(s), common[0], 501);
    assert.deepEqual(one.result.set, { rarity: 'common', water: 'lake', ...T.fishing.sets.common });
    assert.deepEqual([one.save.fishing.sets, one.save.coins - coins, one.save.packs.beginner || 0], [['common'], T.fishing.sets.common.coins, (s.packs.beginner || 0) + 1]);
    const two = land(one.save, common[0], 502);
    assert.equal(two.result.set, undefined, 'given once');
    // one still missing: nothing
    const s2 = structuredClone(s);
    delete s2.index[common[1]];
    delete s2.fishing.caught[common[1]];
    assert.equal(land(s2, common[0], 503).result.set, undefined);
    // the River's fish are a set of their own: kept as 'river:common', the Lake's not touched
    const rc = fishOf('river').filter((id) => CARDS[id].rarity === 'common');
    const s3 = structuredClone(s);
    for (const id of rc.slice(1)) { s3.index[id] = { n: 1, first: now, best: 0 }; s3.fishing.caught[id] = 1; }
    const three = land(s3, rc[0], 504);
    assert.deepEqual([three.result.set.water, three.save.fishing.sets], ['river', ['river:common']]);
});

test('the fishing leaderboard: confirmed players only, three tabs; the first of each gets a prize at the day\'s change, once', async () => {
    const { play } = await import('../server/play.js');
    const { memoryDb } = await import('../server/memory-db.js');
    let value = null;
    const db = memoryDb({ get: () => value, set: (v) => { value = structuredClone(v); } });
    const DAY = 86400000;
    const send = (user, ops, now, verified = user !== 'guest') => play({ user, verified, ops, db, now, seed: () => 7 });
    for (const u of ['ana', 'ben', 'guest']) await send(u, [], NOW);
    assert.deepEqual(value.board, {}, 'no fish caught: nobody on it');
    // what they caught the next day (put in their saves; that day's first request writes it)
    const day1 = new Date(NOW + DAY).toISOString().slice(0, 10);
    const caught = { ana: { tench: 3, roach: 40 }, ben: { roach: 90 }, guest: { carp: 500 } };
    const weighs = { tench: 2500, roach: 800, carp: 9000 };          // (grams: ana's heaviest is a tench, ben's a roach)
    const mastery = { ana: 400, ben: 900, guest: 99999 };
    const v = structuredClone(value);
    for (const [u, fish] of Object.entries(caught)) {
        const sv = v.saves[u].data;
        for (const [id, n] of Object.entries(fish)) for (let i = 0; i < n; i++) countToday(sv, day1, id, 0, weighs[id] - i);
        countToday(sv, day1, null, mastery[u]);
        sv.index.carp = { n: 9999, first: NOW, best: 0 };          // (fish of other days do not count)
        sv.fishing.caught = { carp: 9999 };
    }
    value = v;
    // (the fish ids used are real, of different rarities)
    assert.ok(['tench', 'roach', 'carp'].every((id) => CARDS[id]?.kind === 'fish'));
    assert.ok(CARDS.tench.rarity !== CARDS.roach.rarity);
    for (const u of ['ana', 'ben', 'guest']) await send(u, [], NOW + DAY);
    assert.deepEqual(Object.keys(value.board).sort(), ['ana', 'ben'], 'a guest is never on it');
    // a guest sees it, and is told it is not on it
    const look = (await send('guest', [{ type: 'boardLook' }], NOW + DAY + 1000)).body.results[0].result;
    assert.equal(look.verified, false);
    assert.deepEqual(look.mine, { best: null, most: null, mastery: null });
    const bestFirst = 'ana';                                     // (the heaviest fish: her tench)
    assert.deepEqual(look.best.map((r) => [r.fish, r.best, r.bestFish]), [[43, 2500, 'tench'], [90, 800, 'roach']]);
    assert.deepEqual(look.most.map((r) => r.fish), [90, 43]);
    assert.deepEqual(look.mastery.map((r) => r.xp), [900, 400]);
    // all time: the fish got ever (the index's counts: the 9999 carp count there), the fishing XP in all
    assert.deepEqual(look.ever.most.map((r) => r.fish), [9999, 9999]);
    assert.deepEqual(look.ever.mine, { best: null, most: null, mastery: null });
    const mine = (await send('ana', [{ type: 'boardLook' }], NOW + DAY + 2000)).body.results[0].result;
    assert.deepEqual([mine.verified, mine.mine.most, mine.mine.mastery, mine.most[1].me, mine.most[0].me], [true, 2, 2, true, false]);
    // the next day: ben was first on Most fish and Mastery, second on Best catch: three prizes, by letter, once
    const packsBefore = structuredClone(value.saves.ben.data.packs);
    await send('guest', [], NOW + 2 * DAY);                    // (the day's first look, by anybody, decides)
    const r = await send('ben', [], NOW + 2 * DAY + 1000);
    const letters = r.body.save.letters.filter((l) => l.kind === 'boardWon');
    assert.deepEqual(letters.map((l) => `${l.board}${l.place}`).sort(), bestFirst === 'ben' ? ['best1', 'mastery1', 'most1'] : ['best2', 'mastery1', 'most1']);
    const P = T.fishing.board.prizes;
    assert.ok(P.length === 3 && letters.every((l) => Object.keys(l.packs).length === 1 && packRank(Object.keys(l.packs)[0]) <= T.prizes.most), 'a pack drawn for each place, none of the best yet');
    // the prizes wait in the letters, until claimed in the mailbox
    assert.deepEqual(r.body.save.packs, packsBefore);
    assert.ok(letters.every((l) => l.held));
    // one letter claimed: only its own prize, though the day's letters came in the same moment
    const one = letters.find((l) => l.board === 'most');
    const first = await send('ben', [{ type: 'claimLetter', at: one.at, kind: one.kind, board: one.board }], NOW + 2 * DAY + 1200);
    assert.equal(first.body.results[0].result.n, 1);
    assert.deepEqual(first.body.save.letters.filter((l) => l.kind === 'boardWon' && l.held).map((l) => l.board).sort(), letters.map((l) => l.board).filter((b) => b !== 'most').sort());
    for (const [id, n] of Object.entries(one.packs)) assert.equal((first.body.save.packs[id] || 0) - (packsBefore[id] || 0), n);
    const claimed = await send('ben', [{ type: 'claimLetter' }], NOW + 2 * DAY + 1500);
    const got = (id) => (claimed.body.save.packs[id] || 0) - (packsBefore[id] || 0);
    for (const id of new Set(letters.flatMap((l) => Object.keys(l.packs)))) assert.equal(got(id), letters.reduce((a, l) => a + (l.packs[id] || 0), 0), id);
    assert.equal(claimed.body.results[0].result.n, letters.length - 1);
    assert.ok(claimed.body.save.letters.every((l) => !l.held));
    // and the new day's board starts empty: everybody from 0
    const fresh = (await send('ana', [{ type: 'boardLook' }], NOW + 2 * DAY + 2000)).body.results[0].result;
    assert.deepEqual([fresh.best, fresh.most, fresh.mastery, fresh.mine.most], [[], [], [], null]);
    assert.equal(fresh.ever.most.length, 2, 'all time stays');
    assert.ok(fresh.ever.mine.most >= 1);
    const again = structuredClone(value);
    again.saves.ben.data.fishing.boardDay = '';                // (even asked again that day: not paid twice)
    value = again;
    const r2 = await send('ben', [], NOW + 2 * DAY + 2000);
    assert.equal(r2.body.save.letters.filter((l) => l.kind === 'boardWon').length, letters.length);
    // a board that cannot be read (no tables yet) does not stop the game
    const broken = { ...db, boardPrizes: async () => { throw new Error('no table'); }, boardTop: async () => { throw new Error('no table'); }, boardSet: async () => { throw new Error('no table'); } };
    const err = console.error; console.error = () => {};
    try {
        const b = await play({ user: 'ana', verified: true, ops: [{ type: 'boardLook' }], db: broken, now: NOW + 3 * DAY, seed: () => 7 });
        assert.deepEqual([b.status, typeof b.body.results[0].error], [200, 'string']);
    } finally { console.error = err; }
});

test('a treasure: one cast in T.fishing.treasureIn, the same casts whatever the mastery, rod, bait or auto', () => {
    assert.deepEqual(TREASURE_IDS, ['sunken_crown', 'tide_pearl', 'drowned_idol']);
    assert.ok(TREASURE_IDS.every((id) => CARDS[id].kind === 'treasure' && CARDS[id].rarity === 'treasure' && CARDS[id].price > 0));
    const was = T.fishing.treasureIn;
    T.fishing.treasureIn = 10;                     // (made common for the test)
    try {
        const found = (level, auto, more) => [...Array(4000).keys()].filter((no) => rollCatch(7, no, level, auto, more).rarity === 'treasure');
        const plain = found(1, false, 1);
        assert.ok(Math.abs(plain.length / 4000 - 0.1) < 0.02, `about one in ten (${plain.length})`);
        assert.deepEqual(found(50, true, 9), plain, 'nothing changes which casts fish one up');
        assert.ok(TREASURE_IDS.every((id) => plain.some((no) => rollCatch(7, no).id === id)), 'each of them can come');
        // landed: the card, the treasure's own XP
        assert.equal(catchXp(rollCatch(7, plain[0])), T.fishing.xpTreasure);
        assert.equal(needleOf('treasure').zonePct, T.fishing.zonePct.treasure);
    } finally { T.fishing.treasureIn = was; }
});

test('packs from the Lake: the Starter Pack and the Fishing Pack always, the Materials Pack from mastery 5, the Beginner from 10, the Advanced from 25, the Advanced Fishing Pack from 30, the Epic from 40; now and then mutated', () => {
    assert.deepEqual(packsAt(1).map(([id]) => id), ['starter', 'fishing']);
    assert.deepEqual(packsAt(5).map(([id]) => id), ['starter', 'fishing', 'materials']);
    assert.deepEqual(packsAt(10).map(([id]) => id), ['starter', 'fishing', 'materials', 'beginner']);
    assert.deepEqual(packsAt(25).map(([id]) => id), ['starter', 'fishing', 'materials', 'beginner', 'advanced']);
    assert.deepEqual(packsAt(29).map(([id]) => id), ['starter', 'fishing', 'materials', 'beginner', 'advanced']);
    assert.deepEqual(packsAt(30).map(([id]) => id), ['starter', 'fishing', 'materials', 'beginner', 'advanced', 'fishing_advanced']);
    assert.deepEqual(packsAt(40).map(([id]) => id), ['starter', 'fishing', 'materials', 'beginner', 'advanced', 'fishing_advanced', 'epic']);
    const hooked = (level) => {
        const got = {};
        for (let no = 0; no < 60000; no++) { const c = rollCatch(7, no, level); if (c.kind === 'pack') got[c.pack] = (got[c.pack] || 0) + 1; }
        return got;
    };
    // (a pack hooked may be its Mutated Pack: T.fishing.packMutatedPct in a hundred; the Materials Pack never)
    const plainOf = (id) => T.packs[id].of || id;
    const h1 = hooked(1);
    assert.deepEqual([...new Set(Object.keys(h1).map(plainOf))].sort(), ['fishing', 'starter']);
    assert.deepEqual([...new Set(Object.keys(hooked(30)).map(plainOf))].sort(), ['advanced', 'beginner', 'fishing', 'fishing_advanced', 'materials', 'starter']);
    const h40 = hooked(40);
    assert.ok(h40.epic > 0 && !('mutated_materials' in h40), `the Epic Pack from mastery 40 (${JSON.stringify(h40)})`);
    const share = h1.mutated / (h1.mutated + h1.starter);
    assert.ok(Math.abs(share * 100 - T.fishing.packMutatedPct) < 2, `about ${T.fishing.packMutatedPct}% of them mutated (${(share * 100).toFixed(1)}%)`);
    const pack = (level) => poolOdds(false, level).find(([k]) => k === 'pack')[1];
    assert.ok(pack(25) > pack(10) && pack(10) > pack(5) && pack(5) > pack(1), 'more packs open, more packs hooked');
});

test('leaderboard order: Best catch by rarity then how many of it; rows even share a place; Mastery by all the XP', () => {
    const row = (user, best, bestN, fish, xp) => ({ user, best, bestN, fish, xp });
    const rows = [row('a', 6, 2, 50, 900), row('b', 6, 5, 40, 900), row('c', 6, 2, 50, 10), row('d', 5, 99, 300, 99999)];
    assert.deepEqual(boardRanks(rows, 'best').map((r) => `${r.user}${r.k}`), ['b1', 'a2', 'c2', 'd4'], 'more of the rarest first; even: one place');
    assert.deepEqual(boardRanks(rows, 'most').map((r) => `${r.user}${r.k}`), ['d1', 'a2', 'c2', 'b4']);
    assert.deepEqual(boardRanks(rows, 'mastery').map((r) => `${r.user}${r.k}`), ['d1', 'a2', 'b2', 'c4']);
    // from a save: the rarest rarity caught, how many of it, its dearest fish
    const s = newSave(7, NOW);
    s.index = { sturgeon: { n: 2 }, muskie: { n: 3 }, roach: { n: 40 } };
    s.fishing.caught = { sturgeon: 2, muskie: 3, roach: 40 };
    s.fishing.xp = 123456;
    assert.deepEqual(boardStats(s), { best: RARITY.rare.order, bestFish: 'muskie', bestN: 5, fish: 45, xp: 123456 });
});

test('the day\'s numbers: only what was caught that day (UTC), from 0 the next', () => {
    const s = newSave(7, NOW);
    assert.deepEqual(dayStats(s, '2026-12-08'), { best: -1, bestFish: null, bestN: 0, fish: 0, xp: 0 });
    countToday(s, '2026-12-08', 'roach', 10, 1400);
    countToday(s, '2026-12-08', 'muskie', 30, 9100);
    countToday(s, '2026-12-08', 'sturgeon', 30, 5200);           // (rarer, but lighter: the muskie stays the best)
    countToday(s, '2026-12-08', null, 5);                       // (a pack or a material: XP, no fish)
    countToday(s, '2026-12-08', 'sunken_crown', 50);            // (a treasure is no fish)
    assert.deepEqual(dayStats(s, '2026-12-08'), { best: 9100, bestFish: 'muskie', bestN: 0, fish: 3, xp: 125 });
    assert.deepEqual(dayStats(s, '2026-12-09'), { best: -1, bestFish: null, bestN: 0, fish: 0, xp: 0 });
    countToday(s, '2026-12-09', 'roach', 10, 700);
    assert.deepEqual(dayStats(s, '2026-12-09'), { best: 700, bestFish: 'roach', bestN: 0, fish: 1, xp: 10 });
    // a reel counts in the day's numbers by the server's date
    const t = angler();
    const cast = applyOp(t, { type: 'fishCast' }, { now: NOW, dateKey: '2026-12-08' }).save;
    const reeled = applyOp(cast, { type: 'fishReel', hits: T.fishing.hits }, { now: NOW + 3000, dateKey: '2026-12-08' });
    assert.ok(reeled.result.caught);
    assert.equal(dayStats(reeled.save, '2026-12-08').xp, reeled.result.xp);
    assert.equal(dayStats(reeled.save, '2026-12-08').fish, FISH_IDS.includes(reeled.result.cards[0]?.id) ? 1 : 0);
});

test('a fish is weighed: within its rarity\'s range, the same for the same cast, heavier with a bait that weighs more', () => {
    for (const [r, [lo, hi]] of Object.entries(T.fishing.kg)) {
        const gs = Array.from({ length: 400 }, (_, no) => fishGrams(7, no, r));
        assert.ok(gs.every((g) => Number.isInteger(g) && g >= lo * 1000 && g <= hi * 1000), r);
        // the heavy end is rarer: most fish weigh under the middle of the range
        assert.ok(gs.filter((g) => g < (lo + hi) * 500).length > 240, r);
        const big = Array.from({ length: 400 }, (_, no) => fishGrams(7, no, r, T.fishing.bait.minnow.big));
        assert.ok(big.every((g, i) => g >= gs[i]), 'a bigger bait never weighs a cast lighter');
        assert.ok(big.reduce((a, b) => a + b) > gs.reduce((a, b) => a + b) * 1.3, 'and on the whole much heavier');
    }
    assert.equal(fishGrams(7, 12, 'rare'), fishGrams(7, 12, 'rare'));
    assert.deepEqual([kgText(3421), kgText(12345)], ['3.42 kg', '12.3 kg']);
    // a reel of a fish: its weight on what it gave, the heaviest of its kind in the index, and in the day's numbers
    let t = angler();
    let weighed = 0;
    for (let i = 0; i < 60; i++) {
        const cast = applyOp(t, { type: 'fishCast' }, { now: NOW + i * 10000, dateKey: '2026-12-08' });
        const r = applyOp(cast.save, { type: 'fishReel', hits: T.fishing.hits }, { now: NOW + i * 10000 + 3000, dateKey: '2026-12-08' });
        const before = t.index[r.result.cards[0]?.id]?.g || 0;
        t = r.save;
        const got = r.result.cards[0];
        if (CARDS[got?.id]?.kind !== 'fish') continue;
        weighed++;
        assert.ok(got.g > 0 && got.g === r.result.g, 'the fish weighs what the catch said');
        assert.equal(gotCard(t, got).g, got.g);
        assert.equal(t.index[got.id].g, Math.max(before, got.g), 'the index keeps the heaviest of its kind');
        assert.ok(dayStats(t, '2026-12-08').best >= got.g);
    }
    assert.ok(weighed > 10, `${weighed} fish weighed`);
    // the Silver Minnow: superior, from mastery 30
    assert.deepEqual([T.fishing.bait.minnow.rarity, T.fishing.bait.minnow.mastery, T.fishing.bait.minnow.rare], ['superior', 30, 2], 'bigger fish, and rarer x2');
});

test('the leaderboard: players even at the top share the day\'s prize', async () => {
    const { play } = await import('../server/play.js');
    const { memoryDb } = await import('../server/memory-db.js');
    let value = null;
    const db = memoryDb({ get: () => value, set: (v) => { value = structuredClone(v); } });
    const DAY = 86400000;
    const send = (user, ops, now) => play({ user, verified: true, ops, db, now, seed: () => 7 });
    for (const u of ['ana', 'ben']) await send(u, [], NOW);
    const v = structuredClone(value);
    const day1 = new Date(NOW + DAY).toISOString().slice(0, 10);
    for (const u of ['ana', 'ben']) { for (let i = 0; i < 10; i++) countToday(v.saves[u].data, day1, 'roach', 50); }
    value = v;
    for (const u of ['ana', 'ben']) await send(u, [], NOW + DAY);
    const look = (await send('ana', [{ type: 'boardLook' }], NOW + DAY + 1000)).body.results[0].result;
    assert.deepEqual(look.best.map((r) => r.k), [1, 1], 'even: both first');
    assert.deepEqual(look.mine, { best: 1, most: 1, mastery: 1 });
    await send('ana', [], NOW + 2 * DAY);
    const won = (u) => value.saves[u].data.letters.filter((l) => l.kind === 'boardWon').map((l) => l.board).sort();
    await send('ben', [], NOW + 2 * DAY + 1000);
    assert.deepEqual(won('ana'), ['best', 'mastery', 'most']);
    assert.deepEqual(won('ben'), ['best', 'mastery', 'most']);
});

test('a treasure found puts a fire of gold round the player for an hour; it can be turned off', async () => {
    const { profileOf } = await import('../js/game/profile.js');
    const t = angler();
    const cast = applyOp(t, { type: 'fishCast' }, { now: NOW, dateKey: '2026-12-08' }).save;
    cast.fishing.pending.catch = { kind: 'card', id: TREASURE_IDS[0], rarity: 'treasure' };
    const r = applyOp(cast, { type: 'fishReel', hits: T.fishing.hits }, { now: NOW + 3000, dateKey: '2026-12-08' });
    assert.equal(r.save.aura, NOW + 3000 + T.profile.auraMs);
    assert.equal(profileOf(r.save).aura, r.save.aura, 'others see it (the lobby sends it with the cloak)');
    assert.equal(profileOf(t).aura, undefined, 'none before');
    const off = applyOp(r.save, { type: 'setting', key: 'aura', value: 'off' }, { now: NOW + 4000 }).save;
    assert.equal(profileOf(off).aura, undefined, 'turned off: not shown');
    // the server takes only on and off
    const { play } = await import('../server/play.js');
    const { memoryDb } = await import('../server/memory-db.js');
    let value = null;
    const db = memoryDb({ get: () => value, set: (v) => { value = structuredClone(v); } });
    await play({ user: 'ana', verified: true, ops: [], db, now: NOW, seed: () => 7 });
    const ok = await play({ user: 'ana', verified: true, ops: [{ type: 'setting', key: 'aura', value: 'off' }], db, now: NOW + 1000, seed: () => 7 });
    assert.equal(ok.body.save.settings.aura, 'off');
    const bad = await play({ user: 'ana', verified: true, ops: [{ type: 'setting', key: 'aura', value: 'blue' }], db, now: NOW + 2000, seed: () => 7 });
    assert.notEqual(bad.body.save.settings.aura, 'blue');
});
