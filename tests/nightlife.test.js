// Night life (js/game/night.js nightLife, T.night.life): from 20:00 to 06:00 in Paris the Forest's tall grass has the
// creatures of the night and better packs, the Lake and the River rarer fish and more of their night fish, and
// fireflies over the Plaza can be walked into for a small find. By day everything stays exactly as it was.
// The clock is faked: every move is made at a time given to it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { T } from '../js/data/tuning.js';
import { CARDS } from '../js/data/cards.js';
import { isNight, nightLife } from '../js/game/night.js';
import { applyOp, mintPlan } from '../js/game/ops.js';
import { newSave } from '../js/game/save.js';
import { playerXpFor, unlockLevel } from '../js/game/player.js';
import { grassWild, nightPool, forestFight, wildAt, SPOTS, nightPackOdds, dayPackOf } from '../js/game/forest.js';
import { rollCatch, nightFish, waterOf } from '../js/game/fishing.js';
import { ALL_SLOTS, SHAKE_KINDS, shakeAt, shakeSlots, shakeKey, rollShake, POOLS } from '../js/game/forage.js';
import { setFeature } from '../js/data/features.js';
import { play } from '../server/play.js';
import { memoryDb } from '../server/memory-db.js';

// December: Paris is UTC+1
const paris = (d, h, m = 0) => Date.UTC(2026, 11, d, h - 1, m);
const DAY = paris(10, 12), NIGHT = paris(10, 23);
const ctx = (now) => ({ now, dateKey: new Date(now).toISOString().slice(0, 10) });
const op = (s, o, now) => applyOp(s, o, ctx(now));

function ready(seed = 7, level = 40) {
    let s = newSave(seed, 0);
    s.packs.starter = 2;
    s = op(s, { type: 'openPack', pack: 'starter' }, DAY).save;
    s = op(s, { type: 'openPack', pack: 'starter' }, DAY).save;
    s = op(s, { type: 'autoSquad' }, DAY).save;
    s.player = { xp: playerXpFor(level) };
    return s;
}

test('night life is on from 20:00 to 06:00 in Paris, and off when switched off', () => {
    assert.deepEqual([paris(10, 19, 59), paris(10, 20), paris(11, 5, 59), paris(11, 6), DAY, NIGHT].map(nightLife), [false, true, true, false, false, true]);
    assert.deepEqual([DAY, NIGHT].map(nightLife), [DAY, NIGHT].map(isNight));
    assert.equal(nightLife(undefined), false, 'no time given: as by day');
    setFeature('nightlife', false);
    try { assert.equal(nightLife(NIGHT), false); } finally { setFeature('nightlife', true); }
});

test('the night pool: real animals of the night that are wild creatures of each tier the grass has', () => {
    const tiers = new Set(T.forest.rings.flatMap((r) => Object.keys(r.tiers)));
    for (const t of tiers) {
        assert.ok(nightPool(t).length >= 2, `${t}: some of the night`);
        assert.deepEqual(nightPool(t), T.night.life.forest.pool[t], `${t}: every one named is a wild creature of that tier`);
        for (const id of nightPool(t)) assert.ok(CARDS[id].kind === 'creature' && CARDS[id].rarity === t && !CARDS[id].run, id);
    }
    for (const id of ['storm_owl', 'dusk_bat', 'cinder_moth', 'ember_firefly']) assert.ok(Object.values(T.night.life.forest.pool).flat().includes(id), id);
});

test('tall grass by day: exactly as before; at night: a creature of the night, of the tier and level the day would give', () => {
    for (let ring = 0; ring < T.forest.rings.length; ring++) {
        for (let no = 0; no < 200; no++) {
            const day = grassWild(7, no, ring);
            assert.deepEqual(grassWild(7, no, ring, false), day);
            assert.equal(day.night, undefined);
            const night = grassWild(7, no, ring, true);
            assert.equal(night.night, true);
            assert.equal(CARDS[night.id].rarity, CARDS[day.id].rarity, 'the same tier');
            assert.equal(night.level, day.level, 'the same level');
            assert.ok(nightPool(CARDS[night.id].rarity).includes(night.id), night.id);
        }
    }
    // the move: by day the creature of the day, at night one of the night (the server's clock decides)
    const s = ready();
    const d = op(s, { type: 'forestGrass', ring: 1 }, DAY).result;
    assert.equal(d.sides[1][0].cardId, grassWild(s.seed, s.counters.forest, 1).id);
    const n = op(s, { type: 'forestGrass', ring: 1 }, NIGHT).result;
    assert.equal(n.sides[1][0].cardId, grassWild(s.seed, s.counters.forest, 1, true).id);
    assert.ok(nightPool(CARDS[n.sides[1][0].cardId].rarity).includes(n.sides[1][0].cardId));
    // what it will make is counted by the same clock (the numbers of the cards it gives)
    if (n.won) assert.equal(n.cards.filter((c) => c.uid).length, mintPlan(s, { type: 'forestGrass', ring: 1 }, NIGHT).length);
});

test('a win over a creature of the night: a pack twice as often, one of the night\'s packs (B18), everything else as by day', () => {
    const save = ready(3, 20);
    let day = 0, night = 0;
    const kinds = new Set();
    for (let no = 0; no < 3000; no++) {
        const wild = wildAt(no % SPOTS.length, no);
        const unit = { cardId: 'x', name: 'Strong', element: 'fire', level: wild.level, dmg: 9999, maxHp: 99999, cost: 9, ability: CARDS.ember_fox.ability, passives: [] };
        const a = forestFight({ save, wild, unit, no, serials: {}, now: 0 });
        const b = forestFight({ save, wild: { ...wild, night: true }, unit, no, serials: {}, now: 0 });
        assert.ok(a.won && b.won);
        assert.deepEqual([b.coins, b.junk, b.charm], [a.coins, a.junk, a.charm], 'coins, materials, charm: the same');
        if (a.pack) assert.ok(b.pack, 'a pack by day is a pack at night too');
        if (a.pack) assert.equal(a.pack, dayPackOf(wild.level), 'by day: the band\'s pack, as before');
        if (b.pack) assert.ok(nightPackOdds(dayPackOf(wild.level), 20).some(([id]) => id === b.pack), `${b.pack}: one of the night's packs of its band, at level 20`);
        if (b.pack) kinds.add(b.pack);
        day += a.pack ? 1 : 0;
        night += b.pack ? 1 : 0;
    }
    assert.ok(kinds.size >= 5, `the night's packs are of many kinds (${[...kinds]})`);
    const k = T.night.life.forest.packPct / 100;
    assert.ok(Math.abs(night / day - k) < 0.35, `${day} by day, ${night} at night`);
});

test('fishing by day: exactly as before; at night rarer fish, and the night fish likelier among their rarity', () => {
    const L = T.night.life.fish;
    for (const water of ['lake', 'river']) {
        assert.ok(nightFish(water).length >= 3 && nightFish(water).every((id) => waterOf(id) === water), water);
        assert.deepEqual(nightFish(water), L[water], `${water}: every night fish named is one of its fish`);
    }
    const RARE = ['uncommon', 'rare', 'superior', 'epic'];
    const count = (water, night) => {
        const out = { fish: 0, rare: 0, nightFish: 0, uncommon: 0 };
        for (let no = 0; no < 30000; no++) {
            const c = rollCatch(11, no, 20, false, 1, 1, { water, night });
            if (!night) assert.deepEqual(c, rollCatch(11, no, 20, false, 1, 1, { water }), 'by day: as before');
            if (c.kind !== 'card' || CARDS[c.id].kind !== 'fish') continue;
            out.fish++;
            if (RARE.includes(c.rarity)) out.rare++;
            if (c.rarity === 'uncommon') { out.uncommon++; if (nightFish(water).includes(c.id)) out.nightFish++; }
        }
        return out;
    };
    for (const water of ['lake', 'river']) {
        const d = count(water, false), n = count(water, true);
        assert.ok(n.rare / n.fish > d.rare / d.fish * 1.1, `${water}: rarer at night (${d.rare}/${d.fish} -> ${n.rare}/${n.fish})`);
        // among the Uncommon fish: the night's weigh `weight` times the others
        const ids = nightFish(water).filter((id) => CARDS[id].rarity === 'uncommon');
        const all = Object.values(CARDS).filter((c) => c.kind === 'fish' && c.rarity === 'uncommon' && (c.water || 'lake') === water).length;
        const want = ids.length * L.weight / (ids.length * L.weight + all - ids.length);
        assert.ok(Math.abs(n.nightFish / n.uncommon - want) < 0.05, `${water}: ${n.nightFish}/${n.uncommon} of the Uncommon are of the night (want ${want.toFixed(2)})`);
        assert.ok(d.nightFish / d.uncommon < want - 0.1, 'and by day no more than any other');
    }
    // the moves: a cast's catch is decided when it is cast, by the server's clock
    let s = ready();
    s.fishing.xp = 0;
    const cast = (at) => op(s, { type: 'fishCast', water: 'lake' }, at).save.fishing.pending.catch;
    const lv = 1;
    assert.deepEqual(cast(DAY), rollCatch(s.seed, s.fishing.casts, lv, false, 1, 1, { water: 'lake', rod: s.fishing.rod, parts: s.river?.parts }));
    assert.deepEqual(cast(NIGHT), rollCatch(s.seed, s.fishing.casts, lv, false, 1, 1, { water: 'lake', rod: s.fishing.rod, parts: s.river?.parts, night: true }));
});

test('fireflies: slots of their own over the Plaza, out at night only, a small find of the bush pool', () => {
    const F = T.night.life.fireflies;
    const flies = ALL_SLOTS.filter((x) => x.kind === 'firefly');
    assert.deepEqual(flies.map((x) => x.scene + x.slot), Array.from({ length: F.slots.plaza }, (_, i) => `plaza${i}`));
    assert.equal(shakeSlots('plaza', 'firefly'), F.slots.plaza);
    // the shaken things are as they were: the same slots of the same kinds
    const shakes = ALL_SLOTS.filter((x) => SHAKE_KINDS.includes(x.kind));
    assert.equal(shakes.length, Object.entries(T.forage.slots).reduce((n, [scene, kinds]) => n + Object.keys(kinds).reduce((m, k) => m + shakeSlots(scene, k), 0), 0));
    for (let slot = 0; slot < F.slots.plaza; slot++) {
        for (let gen = 0; gen < 8; gen++) {
            const s = shakeAt('plaza', 'firefly', slot, gen);
            assert.equal(s.night, true);
            assert.deepEqual(s.at, s.stand, 'walked into: the point itself');
        }
    }
    assert.equal(shakeAt('plaza', 'tree', 0, 0).night, undefined);
    // what they give: the bush pool's, by their own odds (a small find most times)
    let got = 0;
    for (let r = 0; r < 4000; r++) {
        const f = rollShake(r, 'plaza.firefly.0', 0, 'firefly');
        if (!f) continue;
        got++;
        assert.ok(f.tier === 'treasure' || POOLS.bush[f.tier].includes(f.id), f.id);
    }
    const want = Object.values(F.odds).reduce((a, b) => a + b, 0) / 100;
    assert.ok(Math.abs(got / 4000 - want) < 0.03, `${got} finds of 4000`);
    // the move: refused by day, taken at night
    const s = ready();
    const o = { type: 'shake', scene: 'plaza', kind: 'firefly', slot: 0, gen: 0, taken: true };
    assert.throws(() => op(s, o, DAY), /at night/);
    const r = op(s, o, NIGHT);
    assert.equal(r.save.counters.shake, (s.counters.shake || 0) + 1);
    // trees are shaken by day and night alike
    assert.ok(op(s, { type: 'shake', scene: 'plaza', kind: 'tree', slot: 0, gen: 0, taken: true }, DAY));
    assert.ok(op(s, { type: 'shake', scene: 'plaza', kind: 'tree', slot: 0, gen: 0, taken: true }, NIGHT));
});

test('the server: fireflies by day are refused before they are taken; at night the first gets them, back as a shaken tree is', async () => {
    let value = null;
    const store = { get: () => value, set: (v) => { value = structuredClone(v); } };
    const db = memoryDb(store);
    let seeds = 900;
    const send = (user, ops, now) => play({ user, verified: true, ops, db, now, seed: () => seeds++ });
    await send('ana', [], DAY);
    await send('ben', [], DAY);
    const key = shakeKey('plaza', 'firefly', 1);
    const look = async (now) => (await send('ana', [{ type: 'shakeLook', scene: 'plaza' }], now)).body.results[0].result.shakes[key];
    assert.deepEqual(await look(DAY), { gen: 0, back: 0 });
    const day = await send('ana', [{ type: 'shake', scene: 'plaza', kind: 'firefly', slot: 1, gen: 0 }], DAY);
    assert.match(day.body.results[0].error, /at night/);
    assert.deepEqual(await look(DAY), { gen: 0, back: 0 }, 'not taken by day');
    const a = await send('ana', [{ type: 'shake', scene: 'plaza', kind: 'firefly', slot: 1, gen: 0 }], NIGHT);
    assert.ok(!a.body.results[0].error, a.body.results[0].error);
    const b = await send('ben', [{ type: 'shake', scene: 'plaza', kind: 'firefly', slot: 1, gen: 0 }], NIGHT);
    assert.equal(b.body.results[0].error, 'Someone got to it first.');
    const back = await look(NIGHT);
    assert.equal(back.gen, 1);
    assert.ok(back.back > NIGHT && back.back - NIGHT >= T.forage.respawnMinMs, 'back after a while, as a shaken tree');
});
