// Foraging: sparkling trees, bushes and stones shared by everyone, what falls out of them, the Geode,
// the treasures of the land and what they give, and the Lake's own pool of materials.
import test from 'node:test';
import assert from 'node:assert/strict';
import { T } from '../js/data/tuning.js';
import { CARDS, CARD_IDS } from '../js/data/cards.js';
import { SHAKE_SPOTS } from '../js/data/shake-spots.js';
import { POOLS, TREASURES_OF, SHAKE_KINDS, ALL_SLOTS, shakeAt, shakeSlots, shakeKey, rollShake, crackGeode, pctText, respawnFor } from '../js/game/forage.js';
import { rollCatch, TREASURE_IDS } from '../js/game/fishing.js';
import { withTreasures, treasurePct } from '../js/game/event.js';
import { newSave } from '../js/game/save.js';
import { applyOp, mintPlan } from '../js/game/ops.js';
import { unitOf, isStack, gotCard, heldOf } from '../js/game/cards.js';
import { playerXpFor, unlockLevel } from '../js/game/player.js';
import { play } from '../server/play.js';
import { memoryDb, heldCards } from '../server/memory-db.js';
import { setFeature, featureOn } from '../js/data/features.js';

const NOW = Date.UTC(2027, 2, 10, 12);
const ctx = (now = NOW) => ({ now, dateKey: new Date(now).toISOString().slice(0, 10) });
const FISH = CARD_IDS.find((id) => CARDS[id].kind === 'fish');
const give = (s, id, n = 1) => {
    if (isStack(id)) s.stacks[id] = (s.stacks[id] || 0) + 1;            // (fish and materials: a count)
    else s.cards[`${id}#${n}`] = { id, n, q: {}, xp: 0, at: NOW };
};

test('the pools: rock, tree, bush, water and river, each of four tiers, every card of one pool only and from there only', () => {
    const counts = Object.fromEntries(Object.entries(POOLS).map(([src, tiers]) => [src, Object.values(tiers).map((ids) => ids.length)]));
    assert.deepEqual(counts, { rock: [5, 7, 5, 5], tree: [6, 7, 5, 3], bush: [5, 6, 4, 2], water: [5, 3, 2, 1], river: [4, 3, 2, 1] });
    assert.deepEqual(Object.fromEntries(Object.entries(TREASURES_OF).map(([k, v]) => [k, v.length])), { rock: 2, tree: 2, bush: 2, water: 3, river: 1 }, '(the River\'s treasure: the Golden Reel)');
    const pooled = Object.values(POOLS).flatMap((t) => Object.values(t).flat());
    assert.equal(new Set(pooled).size, pooled.length, 'no card is in two pools');
    // Pebble, Feather and Driftwood are of the pools and still come in packs; every other pooled card is found only
    assert.deepEqual(pooled.filter((id) => !CARDS[id].wild).sort(), ['driftwood', 'feather', 'pebble']);
    assert.deepEqual(TREASURE_IDS.slice().sort(), ['drowned_idol', 'sunken_crown', 'tide_pearl'], 'the Lake gives only its own treasures');
});

test('sparkles: each slot has its own things, never two slots on one, and the next is never where the last was', () => {
    assert.ok(ALL_SLOTS.length > 0);
    for (const scene of Object.keys(SHAKE_SPOTS)) {
        for (const kind of SHAKE_KINDS) {
            const n = shakeSlots(scene, kind);
            if (!n) continue;
            assert.ok(n <= SHAKE_SPOTS[scene][kind].length, `${scene} ${kind}: more slots than things`);
            const owner = new Map();
            for (let slot = 0; slot < n; slot++) {
                let last = null;
                for (let gen = 0; gen < 12; gen++) {
                    const a = shakeAt(scene, kind, slot, gen);
                    assert.deepEqual(a, shakeAt(scene, kind, slot, gen), 'the same for everybody');
                    assert.ok(!owner.has(a.spot) || owner.get(a.spot) === slot, `${scene} ${kind}: two slots on thing ${a.spot}`);
                    owner.set(a.spot, slot);
                    if (SHAKE_SPOTS[scene][kind].filter((_, i) => i % n === slot).length > 1) assert.notEqual(a.spot, last, `${scene} ${kind} ${slot}: twice in a row`);
                    last = a.spot;
                }
            }
            assert.equal(shakeAt(scene, kind, n, 0), null);
            assert.equal(shakeAt(scene, kind, 0, -1), null);
        }
    }
});

test('a full round of 30 shakes gives 9 to 18 commons nine times in ten; rarer tiers come as often as T.forage says', () => {
    assert.deepEqual(T.forage.odds, { junk: 45, uncommon: 5, rare: 0.4, epic: 0.08 });
    assert.equal(T.forage.treasureIn, 1000000);
    assert.equal(T.forage.respawnMs, 30 * 60000);
    const tiers = { junk: 0, uncommon: 0, rare: 0, epic: 0, none: 0 };
    let fair = 0;
    const ROUNDS = 10000;
    for (let r = 0; r < ROUNDS; r++) {
        let commons = 0;
        for (let i = 0; i < 30; i++) {
            const got = rollShake(r, `forest.tree.${i}`, 0, 'tree');
            tiers[got?.tier || 'none']++;
            if (got?.tier === 'junk') commons++;
            if (got) assert.ok(POOLS.tree[got.tier].includes(got.id));
        }
        if (commons >= 9 && commons <= 18) fair++;
    }
    assert.ok(fair / ROUNDS > 0.9, `${fair} of ${ROUNDS}`);
    const pct = (k) => tiers[k] * 100 / (ROUNDS * 30);
    assert.ok(Math.abs(pct('junk') - 45) < 0.6 && Math.abs(pct('uncommon') - 5) < 0.25, JSON.stringify(tiers));
    assert.ok(Math.abs(pct('rare') - 0.4) < 0.06 && Math.abs(pct('epic') - 0.08) < 0.03, JSON.stringify(tiers));
    // the Golden Acorn: everything but the commonest a tenth likelier
    let rare = 0;
    for (let r = 0; r < 300000; r++) if (['uncommon', 'rare', 'epic'].includes(rollShake(r, 'x', 0, 'bush', 1.1)?.tier)) rare++;
    assert.ok(Math.abs(rare * 100 / 300000 - 5.48 * 1.1) < 0.2, String(rare));
    assert.equal(pctText(100 / T.forage.treasureIn), '0.0001%', 'the treasure chance, shown as a decimal');
    assert.equal(pctText(0.08), '0.08%');
    assert.equal(pctText(44.5199), '44.52%');
});

test('the shake move: first come gets what falls out, onto its count (a material has no number); somebody late gets nothing', () => {
    let s = newSave(5, NOW);
    s.player.xp = playerXpFor(unlockLevel('forest'));
    const o = { type: 'shake', scene: 'forest', kind: 'rock', slot: 0, gen: 0 };
    assert.throws(() => applyOp(s, o, ctx()), /Someone got to it first/);
    assert.throws(() => applyOp(s, { ...o, slot: 999, taken: true }, ctx()), /nothing to shake/);
    assert.throws(() => applyOp(s, { ...o, scene: 'moon', taken: true }, ctx()), /nothing to shake/);
    assert.throws(() => applyOp(newSave(5, NOW), { ...o, taken: true }, ctx()), /opens at level/);
    let got = 0;
    for (let slot = 0; slot < shakeSlots('forest', 'rock'); slot++) {
        const one = { ...o, slot, taken: true };
        const plan = mintPlan(s, one, NOW);
        const out = applyOp(s, one, ctx());
        assert.equal(out.result.cards.filter((c) => c.uid).length, plan.length, 'a number asked only for what is no material');
        for (const c of out.result.cards) {
            assert.ok(POOLS.rock[out.result.tier].includes(gotCard(out.save, c).id));
            if (isStack(c.id)) assert.deepEqual([c.uid, out.save.stacks[c.id]], [null, (s.stacks[c.id] || 0) + 1]);
            got++;
        }
        s = out.save;
    }
    assert.equal(s.counters.shake, shakeSlots('forest', 'rock'));
    assert.ok(got > 5, String(got));
});

test('a Geode opens at the geode cutter only: while the Mountains are shut, not at all (the owner\'s word)', () => {
    const was = featureOn('mountains');
    setFeature('mountains', false);
    try {
        const s = newSave(4, NOW);
        give(s, 'geode');
        s.player.xp = playerXpFor(unlockLevel('mountains'));
        s.coins = 10000;
        assert.throws(() => applyOp(s, { type: 'openGeode' }, ctx()), /not open yet/);
    } finally { setFeature('mountains', was); }
});

test('a Geode opens into a gem a third of the time, else it breaks into a lesser rock material; it is used up', () => {
    const kinds = { gem: 0, uncommon: 0, junk: 0 };
    for (let no = 0; no < 20000; no++) {
        const g = crackGeode(9, no);
        kinds[g.gem ? 'gem' : CARDS[g.id].rarity]++;
        assert.ok(g.gem ? T.forage.gems.includes(g.id) : POOLS.rock[CARDS[g.id].rarity].includes(g.id));
    }
    assert.ok(Math.abs(kinds.gem / 200 - 35) < 1.5 && Math.abs(kinds.uncommon / 200 - 35) < 1.5 && Math.abs(kinds.junk / 200 - 30) < 1.5, JSON.stringify(kinds));
    setFeature('mountains', true);
    const s = newSave(4, NOW);
    give(s, 'geode'); give(s, 'geode');
    assert.throws(() => applyOp(s, { type: 'openGeode' }, ctx()), /opens at level/, 'at the geode cutter in the Mountains only');
    s.player.xp = playerXpFor(unlockLevel('mountains'));
    const price = T.mining.geodeCut.coins;
    assert.throws(() => applyOp({ ...s, coins: price - 1 }, { type: 'openGeode' }, ctx()), /asks/, 'for its coins');
    s.coins = price * 2;
    const out = applyOp(s, { type: 'openGeode' }, ctx());
    assert.equal(out.save.coins, price, 'its price paid');
    assert.equal(out.save.stacks.geode, 1, 'one Geode used up');
    assert.equal(out.result.cards.length, 1);
    assert.equal(heldOf(out.save, out.result.cards[0].id), 1, 'what it gave is on its count');
    assert.equal(out.save.counters.geode, 1);
    const two = applyOp(out.save, { type: 'openGeode' }, ctx());
    assert.equal(two.save.stacks.geode, undefined, 'the last one gone');
    assert.throws(() => applyOp(two.save, { type: 'openGeode' }, ctx()), /no Geode/);
    assert.deepEqual(mintPlan(s, { type: 'openGeode' }).length, 0, 'a gem or rock material: no number');
});

test('the treasures of the land: more damage, a heal each turn, more for fish sold, rarer shakes', () => {
    const s = newSave(6, NOW);
    const beast = CARD_IDS.find((id) => CARDS[id].kind === 'creature');
    give(s, beast);
    const plain = unitOf(s.cards[`${beast}#1`]);
    assert.equal(withTreasures(plain, s), plain, 'nothing held: as it is');
    give(s, 'meteorite_fragment');
    give(s, 'moonbloom');
    // (their numbers T.fishing.treasureBonus's: twice the first ones since 2026-12-26, the fight ones half again more)
    const TB = T.fishing.treasureBonus;
    const u = withTreasures(plain, s);
    assert.equal(u.dmg, Math.round(plain.dmg * (100 + TB.meteorite_fragment.dmgPct) / 100));
    assert.deepEqual(u.passives.at(-1).triggers, [{ on: 'turnStart', effects: [{ op: 'heal', to: 'self', pctMax: TB.moonbloom.healPct }] }]);
    give(s, 'golden_acorn');
    assert.equal(treasurePct(s, 'foragePct'), TB.golden_acorn.foragePct);
    // the Golden Apple: more health; the Sunpetal: more coins, as the Sunken Crown's, and both add
    give(s, 'golden_apple');
    assert.equal(withTreasures(plain, s).maxHp, Math.round(plain.maxHp * (100 + TB.golden_apple.hpPct) / 100));
    give(s, 'sunpetal');
    assert.equal(treasurePct(s, 'coinPct'), TB.sunpetal.coinPct);
    give(s, 'sunken_crown');
    assert.equal(treasurePct(s, 'coinPct'), TB.sunpetal.coinPct + TB.sunken_crown.coinPct);
    // the Ancient Coin: more for fish sold
    const sell = (held) => {
        const t = newSave(6, NOW);
        t.player.xp = playerXpFor(unlockLevel('lake'));
        for (let n = 1; n <= 7; n++) give(t, FISH, n);
        if (held) give(t, 'ancient_coin');
        return applyOp(t, { type: 'sellFish' }, ctx()).result.coins;
    };
    assert.equal(sell(true), Math.floor(sell(false) * (100 + TB.ancient_coin.sellPct) / 100));
});

test('the Lake: its material catch comes from the water pool by tier, and never a treasure of the land', () => {
    const tiers = { junk: 0, uncommon: 0, rare: 0, epic: 0 };
    let n = 0;
    for (let no = 0; no < 200000; no++) {
        const c = rollCatch(1, no, 30);
        if (c.kind !== 'card') continue;
        const card = CARDS[c.id];
        assert.notEqual(card.kind === 'treasure' && card.source !== 'water', true);
        if (card.kind === 'material' && card.source === 'water') { tiers[card.rarity]++; n++; }
    }
    assert.ok(n > 1000);
    assert.ok(Math.abs(tiers.junk * 100 / n - 90) < 1.5 && Math.abs(tiers.uncommon * 100 / n - 9) < 1.2, JSON.stringify(tiers));
});

test('the server: a sparkle goes to the first who shakes it and is back 30 minutes later; a treasure is told to all', async () => {
    let value = null;
    const store = { get: () => value, set: (v) => { value = structuredClone(v); } };
    const db = memoryDb(store);
    let seeds = 500;
    const send = (user, ops, now = NOW) => play({ user, verified: true, ops, db, now, seed: () => seeds++ });
    const join = async (user) => {
        await send(user, []);
        const v = structuredClone(value);
        v.saves[user].data.player = { xp: playerXpFor(unlockLevel('forest')) };
        store.set(v);
    };
    await join('ana');
    await join('ben');
    const look = async (now = NOW) => (await send('ana', [{ type: 'shakeLook' }], now)).body.results[0].result.shakes;
    const first = await look();
    assert.equal(Object.keys(first).length, ALL_SLOTS.length);
    assert.deepEqual(first['forest.tree.3'], { gen: 0, back: 0 });
    const a = await send('ana', [{ type: 'shake', scene: 'forest', kind: 'tree', slot: 3, gen: 0 }]);
    assert.ok(!a.body.results[0].error, a.body.results[0].error);
    const b = await send('ben', [{ type: 'shake', scene: 'forest', kind: 'tree', slot: 3, gen: 0 }]);
    assert.equal(b.body.results[0].error, 'Someone got to it first.');
    // two players online: it comes back in 30 min ÷ √2 (21 min), while both are still about
    const R = respawnFor(2);
    assert.equal(R, 21 * 60000);
    assert.deepEqual((await look())['forest.tree.3'], { gen: 1, back: NOW + R });
    // the page asks for its own map only: that map's slots, and which map it was
    const own = (await send('ana', [{ type: 'shakeLook', scene: 'forest' }])).body.results[0].result;
    assert.equal(own.scene, 'forest');
    assert.deepEqual(Object.keys(own.shakes).sort(), ALL_SLOTS.filter((s) => s.scene === 'forest').map((s) => shakeKey('forest', s.kind, s.slot)).sort());
    assert.deepEqual(own.shakes['forest.tree.3'], { gen: 1, back: NOW + R });
    assert.equal(Object.keys((await send('ana', [{ type: 'shakeLook', scene: 'nowhere' }])).body.results[0].result.shakes).length, ALL_SLOTS.length, 'an unknown map: every one');
    await look(NOW + R - 1);
    assert.equal((await send('ben', [{ type: 'shake', scene: 'forest', kind: 'tree', slot: 3, gen: 1 }], NOW + R - 1)).body.results[0].error, 'Someone got to it first.');
    await look(NOW + R);
    assert.ok(!(await send('ben', [{ type: 'shake', scene: 'forest', kind: 'tree', slot: 3, gen: 1 }], NOW + R)).body.results[0].error);
    assert.notEqual(shakeAt('forest', 'tree', 3, 1).spot, shakeAt('forest', 'tree', 3, 0).spot, 'and on another tree');
    // what falls out (a material) goes onto its count, with no number and no row in the ledger
    let counted = 0;
    const ledger = value.cards.length;
    for (let slot = 4; slot < 30; slot++) {
        const r = (await send('ana', [{ type: 'shake', scene: 'forest', kind: 'tree', slot, gen: 0 }])).body.results[0].result;
        for (const c of r.cards) { assert.equal(c.uid, null); assert.ok(value.saves.ana.data.stacks[c.id] >= 1); counted++; }
    }
    assert.ok(counted > 5);
    assert.equal(value.cards.length, ledger, 'no ledger rows for materials');
    // a treasure (made sure of here) is told to everybody, with who found it
    const was = T.forage.treasureIn;
    T.forage.treasureIn = 1;
    try {
        const r = (await send('ben', [{ type: 'shake', scene: 'forest', kind: 'tree', slot: 0, gen: 0 }])).body.results[0].result;
        assert.equal(r.tier, 'treasure');
        // (which of the tree's treasures: the server's dice, server/play.js DICE)
        const got = r.cards.map((c) => heldCards(value, 'ben')[c.uid].id);
        assert.equal(got.length, 1);
        assert.ok(TREASURES_OF.tree.includes(got[0]), got[0]);
        assert.deepEqual(value.finds.map((f) => [f.user, f.card]), [['ben', got[0]]]);
    } finally { T.forage.treasureIn = was; }
    assert.equal(shakeKey('forest', 'bush', 0), 'forest.bush.0');
});

test('every tree, bush and stone that sparkles is a prop of its map, shaken from open ground the start leads to', async () => {
    const { FOREST } = await import('../js/data/forest-scene.js');
    const { LAKE } = await import('../js/data/lake.js');
    const { OUTPOST } = await import('../js/data/outpost.js');
    const { PLAZA } = await import('../js/data/plaza.js');
    const { RIVER } = await import('../js/data/river.js');
    const maps = { forest: FOREST, lake: LAKE, outpost: OUTPOST, plaza: PLAZA, river: RIVER };
    assert.deepEqual(Object.keys(SHAKE_SPOTS).sort(), Object.keys(T.forage.slots).sort());
    for (const [scene, d] of Object.entries(maps)) {
        const c = d.cell;
        const open = (x, y) => d.walk[Math.floor(y / c)]?.[Math.floor(x / c)] === '1';
        const seen = new Set([`${Math.floor(d.spawn[0] / c)},${Math.floor(d.spawn[1] / c)}`]);
        const todo = [[Math.floor(d.spawn[0] / c), Math.floor(d.spawn[1] / c)]];
        while (todo.length) {
            const [x, y] = todo.pop();
            for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
                const k = `${x + dx},${y + dy}`;
                if (!seen.has(k) && d.walk[y + dy]?.[x + dx] === '1') { seen.add(k); todo.push([x + dx, y + dy]); }
            }
        }
        const props = d.props || d.seasons.normal.props;
        for (const [kind, list] of Object.entries(SHAKE_SPOTS[scene])) {
            assert.ok(list.length >= T.forage.slots[scene][kind], `${scene}: enough ${kind}s for its slots`);
            for (const [fx, fy, sx, sy] of list) {
                assert.ok(props.some((p) => p.shake === kind && p.at[0] + Math.floor(p.size[0] / 2) === fx && p.base === fy), `${scene} ${kind} at ${fx},${fy}: no such prop`);
                assert.ok(open(sx, sy) && seen.has(`${Math.floor(sx / c)},${Math.floor(sy / c)}`), `${scene} ${kind} at ${fx},${fy}: shaken from ${sx},${sy}, which cannot be walked to`);
            }
        }
    }
    // in each season: the same things stand where they did (only their pictures change)
    for (const d of [FOREST, OUTPOST]) assert.deepEqual(d.seasons.winter.props.filter((p) => p.shake).length, d.props.filter((p) => p.shake).length);
});

test('the more players online, the sooner what was shaken sparkles again: 30 min alone, ÷ √n, never under 10', async () => {
    assert.deepEqual([0, 1, 2, 3, 4, 6, 9, 50].map((n) => respawnFor(n) / 60000), [30, 30, 21, 17, 15, 12, 10, 10]);
    let value = null;
    const store = { get: () => value, set: (v) => { value = structuredClone(v); } };
    const db = memoryDb(store);
    let seeds = 900;
    const send = (user, ops, now = NOW) => play({ user, verified: true, ops, db, now, seed: () => seeds++ });
    const look = async (user, now = NOW) => (await send(user, [{ type: 'shakeLook' }], now)).body.results[0].result;
    assert.deepEqual(((r) => [r.online, r.respawnMs])(await look('ana')), [1, 30 * 60000], 'alone: 30 min');
    for (const who of ['ben', 'cid', 'dot']) await look(who);
    assert.deepEqual(((r) => [r.online, r.respawnMs])(await look('ana')), [4, 15 * 60000], 'four online: 15 min');
    // a page that stopped asking (closed) is not online any more
    assert.equal((await look('ana', NOW + T.forage.onlineMs + 1)).online, 1);
    // any page counts, wherever it is: the look for treasures found, every minute
    await send('ben', [{ type: 'findLook' }], NOW + T.forage.onlineMs + 2);
    assert.equal((await look('ana', NOW + T.forage.onlineMs + 3)).online, 2);
});

test('a foraged material is of a type, not an element, and the Forge does not take it', async () => {
    const { upgradeMaterial } = await import('../js/game/ops.js');
    const wild = CARD_IDS.filter((id) => CARDS[id].wild && !CARDS[id].made);     // (the jeweler's are made, not found)
    const count = {};
    for (const id of wild) count[CARDS[id].type] = (count[CARDS[id].type] || 0) + 1;
    // (with the River's ten: a stone, two woods, a plant, a metal, a gem, three animals and a magic)
    // (and Finewood, 0.48.25: shaken from trees and dried from Logs)
    assert.deepEqual(count, { stone: 9, soil: 3, metal: 5, gem: 9, wood: 10, plant: 15, flower: 5, fruit: 6, animal: 10, magic: 6 });
    assert.deepEqual(['thistle', 'sticks', 'wild_apple', 'silk', 'rune_stone'].map((id) => CARDS[id].type), ['flower', 'wood', 'fruit', 'animal', 'magic']);
    assert.deepEqual(['pebble', 'driftwood', 'feather'].map((id) => [CARDS[id].element, CARDS[id].type]), [['earth', 'stone'], ['water', 'wood'], ['air', 'animal']], 'the pack materials keep their element');
    const s = newSave(NOW);
    give(s, 'thistle'); give(s, 'wood_log');
    assert.equal(upgradeMaterial(s, 'any'), null);
    assert.equal(upgradeMaterial(s, 'earth'), null);
    give(s, 'pebble');
    assert.equal(upgradeMaterial(s, 'any').id, 'pebble');
});

test('a player may choose how a shake shows its find (a card, a line or the chat) and the chat\'s tabs; nothing else goes into the settings', async () => {
    let value = null;
    const store = { get: () => value, set: (v) => { value = structuredClone(v); } };
    const db = memoryDb(store);
    const send = (ops) => play({ user: 'ana', ops, db, now: NOW, seed: () => 7 });
    await send([{ type: 'setting', key: 'finds', value: 'line' }]);
    assert.equal(value.saves.ana.data.settings.finds, 'line');
    await send([{ type: 'setting', key: 'finds', value: 'popup' }, { type: 'setting', key: 'coins', value: 9 }]);
    assert.equal(value.saves.ana.data.settings.finds, 'line');
    assert.ok(!('coins' in value.saves.ana.data.settings));
    // the finds in the chat; the chat in one tab or two
    await send([{ type: 'setting', key: 'finds', value: 'chat' }, { type: 'setting', key: 'chat', value: 'two' }, { type: 'setting', key: 'chat', value: 'three' }]);
    assert.deepEqual([value.saves.ana.data.settings.finds, value.saves.ana.data.settings.chat], ['chat', 'two']);
});

test('every treasure is of a type too (what it is), though its badge is a crown of its own', () => {
    const ids = CARD_IDS.filter((id) => CARDS[id].kind === 'treasure');
    assert.deepEqual(Object.fromEntries(ids.map((id) => [id, CARDS[id].type])), {
        sunken_crown: 'metal', tide_pearl: 'gem', drowned_idol: 'magic', meteorite_fragment: 'stone', ancient_coin: 'metal',
        golden_acorn: 'fruit', golden_apple: 'fruit', moonbloom: 'flower', sunpetal: 'flower', golden_reel: 'metal',
        mountain_heart: 'gem', dragon_fossil: 'stone',          // (the mine's: js/game/minetreasure.js)
        swift_boots: 'magic',                                   // (the mine's chests': js/game/boots.js)
        giant_tooth: 'stone', moss_heart: 'plant', earthshaker_club: 'wood', bramble_beard: 'plant', war_horn: 'animal', quake_drum: 'wood',
        giant_fist: 'stone', giants_crown: 'metal',          // (the Giant's relics: js/game/giantrelics.js)
        golden_scales: 'metal',                              // (the merchants': js/data/tuning/merchants.js)
        // (the deep floors' chests' relics: js/game/relics.js)
        prospectors_pan: 'metal', miners_helmet: 'metal', titan_gloves: 'metal', diamond_tip: 'gem', deep_map: 'magic', guild_seal: 'metal', void_lens: 'magic', geode_charm: 'gem',
        fortune_stone: 'magic',                              // (made at the tool shed: js/game/fortune.js)
    });
});
