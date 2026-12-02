// Cards, rolls, levels, packs, stages and rules text.
import test from 'node:test';
import assert from 'node:assert/strict';
import { T, RARITY, elementPct } from '../js/data/tuning.js';
import { CARDS, CARD_IDS } from '../js/data/cards.js';
import { STATUSES } from '../js/data/statuses.js';
import { hashSeed, makeRng, step } from '../js/game/rng.js';
import { mint, statsOf, valueOf, levelOf, levelInfo, xpForNext, totalXpFor, rollQuality, unitOf, wildUnit, uidOf } from '../js/game/cards.js';
import { openPack, poolOf } from '../js/game/packs.js';
import { stageInfo, stageEnemies, stageMult, stageReward, farmXp, feedBonus, dailyEnemies } from '../js/game/stages.js';
import { creatureText, attachmentText, elementLine } from '../js/game/describe.js';

const OPS = ['damage', 'heal', 'shield', 'status', 'charge', 'cleanse'];
const TARGETS = ['self', 'target', 'attacker', 'allEnemies', 'allAllies', 'randomEnemy', 'weakestEnemy', 'weakestAlly'];
const TRIGGERS = ['battleStart', 'turnStart', 'attack', 'damaged', 'kill', 'death'];
const MODS = ['dealPct', 'takePct', 'evadeFirstHit', 'auraDealPct'];
const WHENS = [undefined, 'firstAttack', 'targetBurning', 'targetBelowHalf', 'selfBelowHalf', 'targetMoreHealth'];

test('random numbers repeat for the same seed and differ for another', () => {
    const a = makeRng(123);
    const b = makeRng(123);
    const c = makeRng(124);
    const seqA = Array.from({ length: 20 }, () => a.next());
    assert.deepEqual(seqA, Array.from({ length: 20 }, () => b.next()));
    assert.notDeepEqual(seqA, Array.from({ length: 20 }, () => c.next()));
    assert.ok(seqA.every((x) => x >= 0 && x < 1));
    assert.equal(hashSeed('a', 1), hashSeed('a', 1));
    assert.notEqual(hashSeed('a', 1), hashSeed('a', 2));
    assert.deepEqual(step(1), step(1));
});

test('the random generator is even enough', () => {
    const rng = makeRng(99);
    const buckets = new Array(10).fill(0);
    for (let i = 0; i < 20000; i++) buckets[rng.int(10)]++;
    for (const n of buckets) assert.ok(n > 1800 && n < 2200, `bucket ${n}`);
});

test('the first set is 28 Commons: five creatures, one equipment and one blessing per element', () => {
    assert.equal(CARD_IDS.length, 28);
    for (const el of T.elements) {
        const mine = CARD_IDS.map((id) => CARDS[id]).filter((c) => c.element === el);
        assert.equal(mine.filter((c) => c.kind === 'creature').length, 5, el);
        assert.equal(mine.filter((c) => c.kind === 'equipment').length, 1, el);
        assert.equal(mine.filter((c) => c.kind === 'blessing').length, 1, el);
    }
    for (const c of Object.values(CARDS)) assert.equal(c.rarity, 'common');
});

test('every card is built only from known blocks', () => {
    const checkEffects = (effects, where) => {
        for (const e of effects) {
            assert.ok(OPS.includes(e.op), `${where}: op ${e.op}`);
            assert.ok(TARGETS.includes(e.to), `${where}: target ${e.to}`);
            if (e.op === 'status') assert.ok(STATUSES[e.id], `${where}: status ${e.id}`);
        }
    };
    const checkPassive = (p, where) => {
        assert.ok(p.name, where);
        for (const m of p.mods || []) {
            assert.ok(MODS.includes(m.mod), `${where}: mod ${m.mod}`);
            assert.ok(WHENS.includes(m.when), `${where}: when ${m.when}`);
        }
        for (const tr of p.triggers || []) {
            assert.ok(TRIGGERS.includes(tr.on), `${where}: trigger ${tr.on}`);
            checkEffects(tr.effects, where);
        }
    };
    for (const c of Object.values(CARDS)) {
        assert.ok(c.name.length <= 16, `${c.name} is too long for the name bar`);
        assert.ok(T.elements.includes(c.element));
        for (const [lo, hi] of Object.values(c.stats)) assert.ok(Number.isInteger(lo) && Number.isInteger(hi) && lo > 0 && hi >= lo, c.id);
        if (c.kind === 'creature') {
            assert.ok(c.ability.cost >= 1 && ['enemy', 'none'].includes(c.ability.target), c.id);
            checkEffects(c.ability.effects, c.id);
            if (c.ability.target === 'none') assert.ok(!c.ability.effects.some((e) => e.to === 'target'), `${c.id} needs a target`);
            if (c.passive) checkPassive(c.passive, c.id);
        }
        if (c.kind === 'blessing') checkPassive(c.grant, c.id);
    }
});

test('the element wheel is a closed loop with one strong and one weak matchup each', () => {
    const seen = new Set();
    let el = 'fire';
    for (let i = 0; i < 4; i++) { seen.add(el); el = T.beats[el]; }
    assert.equal(el, 'fire');
    assert.equal(seen.size, 4);
    assert.equal(elementPct('water', 'fire'), 150);
    assert.equal(elementPct('fire', 'water'), 75);
    assert.equal(elementPct('fire', 'earth'), 100);
    assert.equal(elementPct('fire', 'fire'), 100);
});

test('rolls stay inside the range and middle values are the most common', () => {
    const rng = makeRng(5);
    const [lo, hi] = CARDS.ember_fox.stats.damage;
    const [hlo, hhi] = CARDS.ember_fox.stats.health;
    const counts = {};
    for (let i = 0; i < 9000; i++) {
        const card = mint('ember_fox', rng, i + 1, 0);
        assert.ok(card.r.damage >= lo && card.r.damage <= hi);
        assert.ok(card.r.health >= hlo && card.r.health <= hhi);
        counts[card.r.damage] = (counts[card.r.damage] || 0) + 1;
    }
    assert.equal(Object.keys(counts).length, hi - lo + 1, 'every value in the range can be rolled');
    const mid = Math.floor((lo + hi) / 2);
    assert.ok(counts[mid] > counts[lo] * 2 && counts[mid] > counts[hi] * 2, 'the middle is the most common');
});

test('levels: XP per level follows the power curve and never caps', () => {
    assert.deepEqual([1, 2, 3, 4].map(xpForNext), [20, 57, 104, 160]);
    assert.equal(levelOf(0), 1);
    assert.equal(levelOf(19), 1);
    assert.equal(levelOf(20), 2);
    assert.equal(levelOf(20 + 57), 3);
    assert.deepEqual(levelInfo(25), { level: 2, into: 5, need: 57 });
    assert.equal(levelOf(totalXpFor(60)), 60);
    assert.equal(levelOf(totalXpFor(60) - 1), 59);
    assert.ok(levelOf(1e9) > 500, 'there is no cap');
    for (let L = 1; L < 200; L++) assert.ok(xpForNext(L + 1) > xpForNext(L));
    assert.ok(xpForNext(100) < xpForNext(50) * 4, 'slower than doubling');
});

test('stats grow 8% of the roll per level and the value follows', () => {
    const fox = { id: 'ember_fox', n: 1, r: { damage: 14, health: 43 }, xp: 0, at: 0 };
    assert.deepEqual(statsOf(fox), { damage: 14, health: 43 });
    assert.equal(valueOf(fox), Math.floor(14 * T.value.damage + 43 * T.value.health));
    const fox11 = { ...fox, xp: totalXpFor(11) };
    assert.deepEqual(statsOf(fox11), { damage: Math.floor(14 * 1.8), health: Math.floor(43 * 1.8) });
    assert.ok(valueOf(fox11) > valueOf(fox));
    const { damage: [dlo, dhi], health: [hlo, hhi] } = CARDS.ember_fox.stats;
    assert.equal(rollQuality({ ...fox, r: { damage: dhi, health: hhi } }), 100);
    assert.equal(rollQuality({ ...fox, r: { damage: dlo, health: hlo } }), 0);
    assert.equal(rollQuality({ ...fox, r: { damage: dhi, health: hlo } }), Math.round((dhi - dlo) * 100 / (dhi - dlo + hhi - hlo)));
    assert.equal(uidOf(fox), 'ember_fox#1');
});

test('a fresh Common creature is worth about 100', () => {
    const rng = makeRng(1);
    const values = CARD_IDS.filter((id) => CARDS[id].kind === 'creature').map((id) => valueOf(mint(id, rng, 1, 0)));
    for (const v of values) assert.ok(v >= 60 && v <= 140, `value ${v}`);
    const avg = values.reduce((a, b) => a + b, 0) / values.length;
    assert.ok(avg > 85 && avg < 115, `average ${avg}`);
});

test('attachments add to their creature, half as much again when the element matches', () => {
    const fox = { id: 'ember_fox', n: 1, r: { damage: 14, health: 43 }, xp: 0, at: 0 };
    const otter = { id: 'river_otter', n: 1, r: { damage: 12, health: 47 }, xp: 0, at: 0 };
    const torch = { id: 'torch', n: 1, r: { damage: 4 }, xp: 0, at: 0 };
    const tide = { id: 'tide_blessing', n: 1, r: { power: 6 }, xp: 0, at: 0 };
    assert.equal(unitOf(fox).dmg, 14);
    assert.equal(unitOf(fox, torch).dmg, 14 + 6, 'fire torch on a fire creature');
    assert.equal(unitOf(otter, torch).dmg, 12 + 4);
    const blessed = unitOf(otter, null, tide);
    assert.equal(blessed.passives.at(-1).triggers[0].effects[0].pctMax, 9, 'water blessing on a water creature');
    assert.equal(unitOf(fox, null, tide).passives.at(-1).triggers[0].effects[0].pctMax, 6);
    assert.throws(() => unitOf(torch));
    assert.throws(() => unitOf(fox, tide));
    assert.equal(unitOf(null), null);
});

test('packs: size, pool, serial numbers and repeatability', () => {
    const ctx = { seed: 42, packNo: 0, serials: {}, now: 1000 };
    const a = openPack('basic', ctx);
    assert.equal(a.cards.length, 3);
    assert.deepEqual(a, openPack('basic', ctx), 'same seed and pack number, same cards');
    assert.notDeepEqual(a.cards, openPack('basic', { ...ctx, packNo: 1 }).cards);
    assert.deepEqual(ctx.serials, {}, 'the counters passed in are not changed');
    let serials = {};
    const seen = {};
    for (let i = 0; i < 400; i++) {
        const r = openPack('basic', { seed: 7, packNo: i, serials, now: 0 });
        for (const c of r.cards) {
            seen[c.id] = (seen[c.id] || 0) + 1;
            assert.equal(c.n, seen[c.id], 'serials count up from 1 per design');
        }
        serials = r.serials;
    }
    assert.equal(Object.keys(seen).length, 28, 'every design can drop');
    for (const el of T.elements) {
        const r = openPack(el, { seed: 3, packNo: 9, serials: {}, now: 0 });
        assert.ok(r.cards.every((c) => CARDS[c.id].element === el));
        assert.equal(poolOf(el).length, 7);
    }
    assert.throws(() => openPack('nope', ctx));
});

test('the starter pack always makes a playable squad', () => {
    for (let seed = 0; seed < 200; seed++) {
        const { cards } = openPack('starter', { seed, packNo: 0, serials: {}, now: 0 });
        const kinds = cards.map((c) => CARDS[c.id].kind);
        assert.deepEqual(kinds, ['creature', 'creature', 'creature', 'equipment', 'blessing']);
        assert.equal(new Set(cards.slice(0, 3).map((c) => CARDS[c.id].element)).size, 3);
    }
});

test('a made-up Rare card works with no code change', () => {
    CARDS.test_lynx = { ...CARDS.ember_fox, id: 'test_lynx', name: 'Test Lynx', rarity: 'rare' };
    CARD_IDS.push('test_lynx');
    try {
        const card = mint('test_lynx', makeRng(1), 1, 0);
        assert.equal(valueOf(card), Math.floor((card.r.damage * T.value.damage + card.r.health * T.value.health) * RARITY.rare.valuePct / 100));
        let rare = 0;
        let total = 0;
        for (let i = 0; i < 600; i++) {
            for (const c of openPack('fire', { seed: 11, packNo: i, serials: {}, now: 0 }).cards) { total++; if (c.id === 'test_lynx') rare++; }
        }
        const share = RARITY.rare.weight / (RARITY.rare.weight + RARITY.common.weight);
        assert.ok(Math.abs(rare / total - share) < 0.05, `rare share ${rare / total} vs ${share}`);
        assert.equal(unitOf(card).name, 'Test Lynx');
    } finally {
        delete CARDS.test_lynx;
        CARD_IDS.pop();
    }
});

test('stages: blocks of five per element, a boss at the end of each, growing on a power curve', () => {
    assert.equal(stageMult(1), 1, 'stage 1 enemies are as strong as fresh cards');
    const curve = (n) => 1 + T.stage.growA * Math.pow(n - 1, T.stage.growPow);
    for (const n of [2, 5, 10, 50, 100]) assert.ok(Math.abs(stageMult(n) - curve(n)) < 1e-9);
    assert.ok(T.stage.growPow > 1 && T.stage.growPow < 2, 'between a straight line and a square');
    assert.ok(stageMult(2) > 1.05 && stageMult(3) > 1.15, 'not too easy at the start');
    assert.ok(stageMult(100) < stageMult(50) * 3, 'and nowhere near doubling every few stages');
    assert.deepEqual([1, 5, 6, 11, 16, 21].map((n) => stageInfo(n).element), ['fire', 'fire', 'water', 'earth', 'air', 'fire']);
    for (let n = 1; n <= 60; n++) {
        const foes = stageEnemies(n);
        assert.equal(foes.length, 3);
        assert.deepEqual(foes, stageEnemies(n), 'a stage is decided by its number');
        assert.equal(foes.filter((f) => f.elder).length, n % 5 === 0 ? 1 : 0);
        assert.equal(new Set(foes.map((f) => f.element)).size, 3, 'three different elements');
        assert.equal(foes[1].element, stageInfo(n).element, 'the middle one belongs to the block');
        if (n % 5 === 0) assert.ok(foes[1].elder);
        assert.equal(stageReward(n).pack, n % 5 === 0 ? stageInfo(n).element : 'basic');
        assert.ok(stageMult(n + 1) > stageMult(n));
        assert.ok(stageMult(n + 5) < stageMult(n) * 2 || n < 3, 'never doubles within a block after the first steps');
    }
    const elder = stageEnemies(5).find((f) => f.elder);
    const plain = wildUnit(elder.cardId, stageMult(5));
    assert.ok(elder.name.startsWith('Elder '));
    assert.ok(Math.abs(elder.maxHp - plain.maxHp * T.stage.elderHealthPct / 100) <= 2, 'an Elder has extra health');
    assert.equal(elder.dmg, plain.dmg);
    assert.equal(farmXp(1), T.farm.xpBase + T.farm.xpPerStage);
    assert.ok(farmXp(10) > farmXp(9));
    assert.equal(feedBonus(0), T.feed.bonusXp + farmXp(0));
    assert.ok(feedBonus(30) > feedBonus(3), 'a fed card is worth more the further you are');
    assert.deepEqual(dailyEnemies(1, '2026-12-02', 4), dailyEnemies(1, '2026-12-02', 4));
    assert.notDeepEqual(dailyEnemies(1, '2026-12-02', 4), dailyEnemies(1, '2026-12-03', 4));
});

test('rules text is written from the data and reads as sentences', () => {
    for (const id of CARD_IDS) {
        const def = CARDS[id];
        const texts = def.kind === 'creature'
            ? [creatureText(def).ability.text, creatureText(def).passive?.text].filter(Boolean)
            : [attachmentText(def), attachmentText(def, mint(id, makeRng(1), 1, 0))];
        for (const t of texts) {
            assert.ok(t.length > 10 && t.endsWith('.'), `${id}: ${t}`);
            assert.ok(!/undefined|NaN|\$|\[object/.test(t), `${id}: ${t}`);
        }
    }
    assert.equal(creatureText(CARDS.ember_fox).ability.text, 'Hits one enemy for 180% damage.');
    assert.equal(creatureText(CARDS.ember_fox).passive.text, 'Its first attack of the battle hits 50% harder.');
    assert.equal(creatureText(CARDS.pond_frog).ability.text, 'Hits one enemy for 120% damage. The target skips its next turn.');
    assert.equal(creatureText(CARDS.lava_toad).passive.text, 'When it is hit: burns the attacker for 30% damage a turn, for 2 turns.');
    assert.equal(elementLine('water'), 'Water: strong against Fire, weak against Earth.');
});
