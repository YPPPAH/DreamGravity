// Fishing at the Lake: what a cast hooks, the reel, the rod that fishes by itself, mastery and its track.
import test from 'node:test';
import assert from 'node:assert/strict';
import { T } from '../js/data/tuning.js';
import { CARDS } from '../js/data/cards.js';
import { coinsOf } from '../js/game/cards.js';
import { newSave, migrate, validate, SAVE_VERSION } from '../js/game/save.js';
import { applyOp, mintPlan } from '../js/game/ops.js';
import { playerXpFor, unlockLevel } from '../js/game/player.js';
import { rollCatch, fishOdds, poolOdds, needleOf, masteryInfo, masteryXpFor, trackBetween, FISH_IDS, WATER_MATERIAL, catchXp } from '../js/game/fishing.js';

const NOW = 1_800_000_000_000;
const at = (s, o, now) => applyOp(s, o, { now, dateKey: '2026-12-07' });
function angler(level = unlockLevel('lake')) {
    const s = newSave(41, NOW);
    s.player.xp = playerXpFor(level);
    return s;
}

test('fish: eight cards of kind fish, water, with a price; sold for that price', () => {
    assert.equal(FISH_IDS.length, 8);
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
            if (c.kind === 'charm' || c.kind === 'pack') got[c.kind]++;
            else if (c.id === WATER_MATERIAL) got.junk++;
            else if (CARDS[c.id].kind === 'fish') { got.fish++; if (['rare', 'superior'].includes(c.rarity)) got.rare++; } else { got.creature++; assert.equal(CARDS[c.id].element, 'water'); }
        }
        return got;
    };
    const hand = tally(false);
    const pct = (n) => n / 200;
    assert.ok(Math.abs(pct(hand.fish) - 85) < 1.5 && Math.abs(pct(hand.junk) - 9) < 1 && Math.abs(pct(hand.charm) - 3) < .6 && Math.abs(pct(hand.creature) - 2.5) < .6 && pct(hand.pack) < 1.2, JSON.stringify(hand));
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
        assert.equal(plan.length, c.kind === 'card' ? 1 : 0);
        if (c.kind === 'card') assert.equal(s.cards[r.result.cards[0].uid].id, c.id);
        assert.equal(r.result.xp, catchXp(c));
        landed++;
    }
    assert.ok(s.fishing.xp > 0 && landed === 40);
    const fish = Object.values(s.cards).filter((c) => CARDS[c.id].kind === 'fish');
    const worth = fish.reduce((a, c) => a + CARDS[c.id].price, 0);
    const sold = at(s, { type: 'sellFish' }, t);
    assert.deepEqual([sold.result.coins, sold.result.n, sold.save.coins], [worth, fish.length, s.coins + worth]);
    assert.throws(() => at(sold.save, { type: 'sellFish' }, t), /no fish/);
});

test('the rod by itself: one catch every two minutes, half the mastery', () => {
    let s = angler();
    const r = at(s, { type: 'fishAuto' }, NOW);
    s = r.save;
    assert.equal(r.result.caught, true);
    assert.equal(r.result.auto, true);
    assert.throws(() => at(s, { type: 'fishAuto' }, NOW + T.fishing.auto.ms - 1), /still waiting/);
    assert.doesNotThrow(() => at(s, { type: 'fishAuto' }, NOW + T.fishing.auto.ms));
    assert.equal(catchXp({ kind: 'card', id: 'sturgeon', rarity: 'rare' }, true), T.fishing.xp.rare / 2);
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
    assert.deepEqual(up.fishing, { xp: 0, casts: 0, pending: null, lastCast: 0, lastAuto: 0 });
    const odd = structuredClone(up);
    odd.fishing = { xp: -4, casts: 2.5, pending: { no: 1, at: 5, catch: { kind: 'card', id: 'nope', rarity: 'x' } }, lastCast: 'x' };
    assert.deepEqual(validate(odd).fishing, { xp: 0, casts: 0, lastCast: 0, lastAuto: 0, pending: null });
});
