// The River: opened at fishing mastery 30; the fish run, its rod parts and the rod built of them; the fisher
// otters and their basket; the bottle, the map and the dig; the old fisher's hut, the beaver dam, the campfire.
import test from 'node:test';
import assert from 'node:assert/strict';
import { T } from '../js/data/tuning.js';
import { CARDS } from '../js/data/cards.js';
import { evenQuality, isStack, heldOf } from '../js/game/cards.js';
import { newSave, validate } from '../js/game/save.js';
import { applyOp } from '../js/game/ops.js';
import { playerXpFor, unlockLevel } from '../js/game/player.js';
import { masteryXpFor, masteryLevel, runAt, inRun, rollCatch, fishOf, autoMsOf } from '../js/game/fishing.js';
import { basketOf, bottleNext, digSpotOf, hutWant, damNext, cookState, cookedAt } from '../js/game/river.js';
import { RIVER_SPOTS } from '../js/data/river-spots.js';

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

test('the River opens at fishing mastery 30: before that nothing of it can be done', () => {
    const s = fisher(R.mastery - 1);
    assert.equal(masteryLevel(s.fishing.xp), R.mastery - 1);
    assert.throws(() => at(s, { type: 'fishCast', water: 'river', at: [300, 300] }), /mastery 30/);
    assert.throws(() => at(s, { type: 'riverBottle' }, NOW + R.bottle.everyMs), /mastery 30/);
    assert.throws(() => at(s, { type: 'hutGive' }), /mastery 30/);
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

test('the Leaping Salmon Rod: not sold, built of the four parts at the mill', () => {
    const s = fisher();
    assert.throws(() => at(s, { type: 'buyRod', rod: 'leaping' }));
    assert.throws(() => at(s, { type: 'buildRod' }), /Still missing/);
    for (const k of Object.keys(R.parts)) s.river.parts[k] = 1;
    const coins = s.coins;
    at(s, { type: 'buildRod' });
    assert.equal(s.fishing.rod, 'leaping');
    assert.equal(s.coins, coins - T.fishing.rods.leaping.price);
    assert.deepEqual(s.river.parts, {});
    assert.throws(() => at(s, { type: 'buildRod' }), /You have/);
    assert.throws(() => at(s, { type: 'buyBait', bait: 'roe', n: 1 }), 'Golden Roe is not sold');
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
    assert.equal(s.fishing.xp, xp, 'no mastery XP from an otter');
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

test('the old fisher wants three fish a day, and pays for them once', () => {
    const s = fisher();
    const want = hutWant(s.seed, DAY);
    assert.equal(want.reduce((a, w) => a + w.n, 0), 3);
    assert.ok(want.every((w) => CARDS[w.id].kind === 'fish' && CARDS[w.id].water === 'river'));
    assert.throws(() => at(s, { type: 'hutGive' }), /wants/);
    for (const w of want) give(s, w.id, w.n);
    const coins = s.coins, xp = s.fishing.xp, pxp = s.player.xp, packs = s.packs.advanced || 0;
    const r = at(s, { type: 'hutGive' });
    for (const w of want) assert.equal(count(s, w.id), 0);
    assert.equal(s.coins, coins + r.coins);
    assert.equal(s.fishing.xp, xp + R.hut.xp);
    assert.ok(r.player.xp > 0 && s.player.xp === pxp + r.player.xp, 'player XP too');
    assert.equal(s.packs.advanced, packs + 1);
    assert.equal(r.cards.length >= R.hut.finds, true, 'its River finds');
    for (const w of want) give(s, w.id, w.n);
    assert.throws(() => at(s, { type: 'hutGive' }), /tomorrow/);
});

test('the old fisher\'s request taken on as a quest for the day (kept in the save), not once it is brought', () => {
    const s = fisher();
    at(s, { type: 'hutTake' });
    assert.equal(s.river.hutTaken, DAY);
    assert.equal(validate(JSON.parse(JSON.stringify(s))).river.hutTaken, DAY);
    for (const w of hutWant(s.seed, DAY)) give(s, w.id, w.n);
    at(s, { type: 'hutGive' });
    assert.throws(() => at(s, { type: 'hutTake' }), /tomorrow/);
});

test('the drying shed: wood on a rack comes off as the next wood up, once dry', () => {
    const s = fisher();
    const S = T.fishing.river.shed;
    assert.equal(s.river.shed.length, S.racks.start);
    assert.throws(() => at(s, { type: 'shedPut', wood: 'wood_log' }), /takes 3 Log/);
    give(s, 'wood_log', 3);
    give(s, 'willow_twig', 3);
    give(s, 'hardwood', 3);
    assert.equal(at(s, { type: 'shedPut', wood: 'wood_log' }).rack, 0);
    assert.equal(count(s, 'wood_log'), 0);
    assert.throws(() => at(s, { type: 'shedPut', wood: 'willow_twig' }), /full/, 'one rack to start');
    assert.throws(() => at(s, { type: 'rackAdd' }), /Another rack takes/);
    for (const [id, n] of Object.entries(S.racks.more[0])) give(s, id, n);
    at(s, { type: 'rackAdd' });
    assert.equal(s.river.shed.length, 2);
    give(s, 'willow_twig', 3);
    at(s, { type: 'shedPut', wood: 'willow_twig' });
    assert.throws(() => at(s, { type: 'shedPut', wood: 'hardwood' }), /full/);
    assert.throws(() => at(s, { type: 'shedPut', wood: 'mushroom' }), /does not dry/);
    assert.throws(() => at(s, { type: 'shedTake', rack: 0 }, NOW + S.dry.wood_log.ms - 1), /not dry/);
    at(s, { type: 'shedTake', rack: 0 }, NOW + S.dry.wood_log.ms);
    assert.equal(count(s, 'hardwood'), 4);
    assert.equal(s.river.shed[0], null);
    assert.throws(() => at(s, { type: 'shedTake', rack: 0 }, NOW + S.dry.wood_log.ms), /Nothing/);
    at(s, { type: 'shedTake', rack: 1 }, NOW + S.dry.willow_twig.ms);
    assert.equal(count(s, 'wood_log'), 1);
    // kept in the save as it is
    at(s, { type: 'shedPut', wood: 'hardwood' }, NOW + 5);
    assert.deepEqual(validate(JSON.parse(JSON.stringify(s))).river.shed, [{ wood: 'hardwood', at: NOW + 5 }, null]);
    // every wood dries into a wood
    for (const [id, d] of Object.entries(S.dry)) assert.ok(CARDS[id].type === 'wood' && CARDS[d.to].type === 'wood', id);
});

test('the beaver dam: a Willow Twig (now and then a Beaver Tooth) every half hour', () => {
    const s = fisher();
    at(s, { type: 'damTap' }, NOW);
    assert.equal(count(s, 'willow_twig') + count(s, 'beaver_tooth'), 1);
    assert.throws(() => at(s, { type: 'damTap' }, NOW + 1000), /busy|wait|later/i);
    at(s, { type: 'damTap' }, damNext(s));
    assert.equal(count(s, 'willow_twig') + count(s, 'beaver_tooth'), 2);
});

test('every dish at the campfire takes wood for the fire, and a while to cook', () => {
    for (const [id, c] of Object.entries(R.cook)) assert.ok(Object.keys(c.needs).some((n) => CARDS[n].type === 'wood') && c.ms > 0, id);
});

test('the campfire: River fish and finds cooked into a dish, used like a boost', () => {
    const s = fisher();
    assert.equal(cookState(s, 'smoked_fish').ok, false);
    assert.throws(() => at(s, { type: 'cook', dish: 'smoked_fish' }));
    const rare = fishOf('river').find((id) => CARDS[id].rarity === 'rare');
    give(s, rare, 1);
    give(s, 'hardwood', 1);
    give(s, fishOf('lake').find((id) => CARDS[id].rarity === 'rare'), 1);          // (a Lake fish does not count)
    assert.equal(cookState(s, 'smoked_fish').ok, true);
    assert.equal(at(s, { type: 'cook', dish: 'smoked_fish' }).pan, 0);
    assert.equal(s.items.smoked_fish || 0, 0, 'on the pan, not ready yet');
    assert.equal(count(s, rare), 0);
    assert.equal(count(s, 'hardwood'), 0);
    const ready = cookedAt(s.river.pans[0]);
    assert.equal(ready, NOW + R.cook.smoked_fish.ms);
    assert.throws(() => at(s, { type: 'cookTake', pan: 0 }, ready - 1), /not ready/);
    assert.deepEqual(validate(JSON.parse(JSON.stringify(s))).river.pans, [{ dish: 'smoked_fish', at: NOW }]);
    at(s, { type: 'cookTake', pan: 0 }, ready);
    assert.equal(s.items.smoked_fish, 1);
    assert.equal(s.river.pans[0], null);
    assert.throws(() => at(s, { type: 'cookTake', pan: 0 }, ready), /Nothing/);
    const before = autoMsOf(s, NOW);
    at(s, { type: 'useItem', item: 'smoked_fish' });
    assert.ok(autoMsOf(s, NOW + 1000) < before, 'the auto rod is quicker while it lasts');
    assert.equal(autoMsOf(s, NOW + T.items.smoked_fish.ms + 1000), before);
});

test('the campfire: one pan to start, more for their cards', () => {
    const s = fisher();
    assert.equal(s.river.pans.length, R.pans.start);
    give(s, fishOf('river').find((id) => CARDS[id].rarity === 'common'), 6);
    give(s, 'sticks', 2);
    at(s, { type: 'cook', dish: 'grilled_dace' });
    assert.throws(() => at(s, { type: 'cook', dish: 'grilled_dace' }), /Every pan/);
    assert.throws(() => at(s, { type: 'panAdd' }), /Another pan takes/);
    for (const [id, n] of Object.entries(R.pans.more[0])) give(s, id, n);
    at(s, { type: 'panAdd' });
    assert.equal(s.river.pans.length, 2);
    assert.equal(count(s, 'iron_ore'), 0);
    at(s, { type: 'cook', dish: 'grilled_dace' });
    assert.equal(s.river.pans.filter(Boolean).length, 2);
    assert.equal(validate(JSON.parse(JSON.stringify(s))).river.pans.length, 2, 'kept on load');
    for (const [id, n] of Object.entries(R.pans.more[1])) give(s, id, n);
    at(s, { type: 'panAdd' });
    assert.throws(() => at(s, { type: 'panAdd' }), /every pan/);
    assert.equal(s.river.pans.length, R.pans.start + R.pans.more.length);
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

test('the Golden Reel: fished up at the River only, and with it held the rod by itself catches 10% sooner', async () => {
    const { rollCatch, autoMsOf } = await import('../js/game/fishing.js');
    assert.equal(CARDS.golden_reel.kind, 'treasure');
    assert.equal(CARDS.golden_reel.source, 'river');
    const s = newSave(7);
    const before = autoMsOf(s);
    s.cards['golden_reel#1'] = { id: 'golden_reel', n: 1, q: {}, xp: 0, at: 0 };
    assert.equal(autoMsOf(s), Math.round(before * .9));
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
