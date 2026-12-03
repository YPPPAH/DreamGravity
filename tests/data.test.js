// Cards, rolls, levels, packs, stages and rules text.
import test from 'node:test';
import assert from 'node:assert/strict';
import { T, RARITY, elementPct } from '../js/data/tuning.js';
import { CARDS, CARD_IDS, rolledStat } from '../js/data/cards.js';
import { STATUSES } from '../js/data/statuses.js';
import { hashSeed, makeRng, step } from '../js/game/rng.js';
import { mint, statsOf, rolledStats, bonusPct, bestStatsOf, isPerfect, qualityOf, evenQuality, statKeys, valueOf, levelOf, levelInfo, xpForNext, totalXpFor, unitOf, wildUnit, uidOf } from '../js/game/cards.js';

/** A card whose stats all rolled the same quality. */
const made = (id, quality, more = {}) => ({ id, n: 1, q: evenQuality(id, quality), xp: 0, at: 0, ...more });
import { openPack, packSize } from '../js/game/packs.js';
import { expeditionLoot, tierOf, returnsAt } from '../js/game/expeditions.js';
import { stageInfo, stageEnemies, stageMult, stageReward, dailyReward, farmXp, feedBonus, dailyEnemies } from '../js/game/stages.js';
import { creatureText, attachmentText, elementLine, beatenBy } from '../js/game/describe.js';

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

test('the first set, per element: five Common creatures and a Rare one, three Common equipment and a Rare one, three blessings', () => {
    assert.equal(CARD_IDS.length, 52);
    for (const el of T.elements) {
        const mine = CARD_IDS.map((id) => CARDS[id]).filter((c) => c.element === el);
        const count = (kind, rarity) => mine.filter((c) => c.kind === kind && c.rarity === rarity).length;
        assert.deepEqual([count('creature', 'common'), count('creature', 'rare'), count('equipment', 'common'), count('equipment', 'rare'), count('blessing', 'common')], [5, 1, 3, 1, 3], el);
        assert.equal(mine.length, 13, el);
    }
});

test('a stat is its base plus 0% to 30%, by its own quality from 0 to 100, and a card with every stat at 100 is perfect', () => {
    assert.deepEqual([T.roll.minPct, T.roll.maxPct], [0, 30]);
    for (const id of CARD_IDS) {
        const def = CARDS[id];
        for (const [key, base] of Object.entries(def.base)) {
            assert.equal(rolledStat(base, 0), base, `${id} ${key}: quality 0 is the base itself`);
            assert.equal(rolledStat(base, 100), Math.floor(base * 1.30), `${id} ${key}`);
            assert.deepEqual(def.stats[key], [rolledStat(base, 0), rolledStat(base, 100)], 'the range shown is what the qualities give');
            for (let q = 1; q <= 100; q++) assert.ok(rolledStat(base, q) >= rolledStat(base, q - 1), 'a better quality is never worse');
        }
        assert.deepEqual(statKeys(id), Object.keys(def.base));
        assert.equal(isPerfect(made(id, 100, { xp: 500 })), true, id);
        assert.equal(isPerfect(made(id, 99)), false, id);
        // one stat short of 100 is not perfect
        const nearly = made(id, 100);
        nearly.q[statKeys(id)[0]] = 99;
        assert.equal(isPerfect(nearly), false, id);
    }
    assert.equal(bonusPct(50), 15);
    assert.deepEqual([bonusPct(0), bonusPct(100)], [0, 30]);
    // each stat goes by its own quality
    const base = CARDS.ember_fox.base;
    const fox = { id: 'ember_fox', n: 1, q: { damage: 100, health: 0 }, xp: 0, at: 0 };
    assert.deepEqual(rolledStats(fox), { damage: Math.floor(base.damage * 1.30), health: base.health });
    assert.deepEqual(rolledStats({ ...fox, q: { damage: 0, health: 50 } }), { damage: base.damage, health: Math.floor(base.health * 1.15) });
    assert.equal(qualityOf(fox), 50);
    assert.equal(qualityOf({ id: 'torch', q: { damage: 37 } }), 37);
    assert.deepEqual(evenQuality('ember_fox', 50), { damage: 50, health: 50 });
    assert.deepEqual(evenQuality('tide_blessing', 7), { power: 7 });
});

test('expeditions: one item per creature, of its element, rarer on longer ones, the same for the same seed', () => {
    const ctx = { seed: 9, no: 0, tier: 'long', elements: ['fire', 'water', 'air'], serials: {}, now: 5 };
    const a = expeditionLoot(ctx);
    assert.deepEqual(a, expeditionLoot(ctx));
    assert.notDeepEqual(a.cards, expeditionLoot({ ...ctx, no: 1 }).cards);
    assert.deepEqual(a.cards.map((c) => CARDS[c.id].element), ctx.elements);
    assert.ok(a.cards.every((c) => CARDS[c.id].kind !== 'creature'));
    assert.throws(() => expeditionLoot({ ...ctx, tier: 'nowhere' }));
    const seen = new Set();
    const rares = {};
    for (const tier of T.expedition.tiers) {
        rares[tier.id] = 0;
        let serials = {};
        for (let no = 0; no < 600; no++) {
            const r = expeditionLoot({ seed: 4, no, tier: tier.id, elements: T.elements, serials, now: 0 });
            serials = r.serials;
            for (const c of r.cards) { seen.add(c.id); if (CARDS[c.id].rarity === 'rare') rares[tier.id]++; }
        }
    }
    assert.equal(seen.size, CARD_IDS.filter((id) => CARDS[id].kind !== 'creature').length, 'every equipment and blessing can come back');
    const ids = T.expedition.tiers.map((t) => t.id);
    for (let i = 1; i < ids.length; i++) assert.ok(rares[ids[i]] > rares[ids[i - 1]], `${ids[i]} finds more Rares than ${ids[i - 1]}`);
    assert.ok(rares[ids[0]] > 0);
    assert.equal(tierOf('short').id, 'short');
    assert.equal(returnsAt({ tier: 'short', start: 100 }), 100 + tierOf('short').ms);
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

test('every stat rolls a quality of its own: 0 to 99 with the middle the most common, and one card in 500 is perfect', () => {
    const rng = makeRng(5);
    const counts = { damage: new Array(101).fill(0), health: new Array(101).fill(0) };
    const n = 60000;
    let perfect = 0;
    let same = 0;
    let far = 0;
    for (let i = 0; i < n; i++) {
        const card = mint('ember_fox', rng, i + 1, 0);
        assert.deepEqual(Object.keys(card), ['id', 'n', 'q', 'xp', 'at']);
        assert.deepEqual(Object.keys(card.q), ['damage', 'health']);
        for (const key of ['damage', 'health']) {
            assert.ok(Number.isInteger(card.q[key]) && card.q[key] >= 0 && card.q[key] <= 100);
            counts[key][card.q[key]]++;
        }
        // 100 is only ever rolled for the whole card at once
        assert.equal(card.q.damage === 100, card.q.health === 100);
        if (isPerfect(card)) perfect++;
        else {
            if (card.q.damage === card.q.health) same++;
            if (Math.abs(card.q.damage - card.q.health) >= 30) far++;
        }
    }
    for (const key of ['damage', 'health']) {
        const band = (lo, hi) => counts[key].slice(lo, hi + 1).reduce((a, b) => a + b, 0);
        assert.ok(counts[key].slice(0, 100).every((c) => c > 0), `${key}: every quality below 100 can be rolled`);
        assert.ok(band(40, 59) > band(0, 19) * 3 && band(40, 59) > band(80, 99) * 3, `${key}: the middle is the most common`);
    }
    // the two stats do not follow each other: equal rolls are the exception, far apart ones are common
    assert.ok(same < n * 0.03, `the same quality on both stats should be rare (${same} of ${n})`);
    assert.ok(far > n * 0.15, `a card often has one good stat and one poor one (${far} of ${n})`);
    const share = perfect / n;
    assert.ok(share > 0.5 / T.roll.perfectOdds && share < 2 / T.roll.perfectOdds, `about one card in ${T.roll.perfectOdds} is perfect (got one in ${Math.round(1 / share)})`);
    // a card has a quality for each stat its design has, and for nothing else
    for (const id of CARD_IDS) assert.deepEqual(Object.keys(mint(id, rng, 1, 0).q), Object.keys(CARDS[id].base), id);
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

test('stats grow 8% of the roll per level, and the value is the roll and the rarity', () => {
    const fox = made('ember_fox', 40);
    const rolled = rolledStats(fox);
    assert.deepEqual(statsOf(fox), rolled);
    assert.equal(valueOf(fox), Math.floor(rolled.damage * T.value.damage + rolled.health * T.value.health));
    const fox11 = { ...fox, xp: totalXpFor(11) };
    assert.deepEqual(statsOf(fox11), { damage: Math.floor(rolled.damage * 1.8), health: Math.floor(rolled.health * 1.8) });
    assert.equal(valueOf(fox11), valueOf(fox), 'levels do not move the value');
    assert.ok(valueOf(made('ember_fox', 90)) > valueOf(fox), 'a better quality is worth more');
    assert.ok(valueOf({ ...fox, q: { damage: 90, health: 40 } }) > valueOf(fox) && valueOf({ ...fox, q: { damage: 40, health: 90 } }) > valueOf(fox), 'and so is a better quality of either stat');
    // "31 of 32": the best roll there is, at the card's own level
    const { damage: [, dhi], health: [, hhi] } = CARDS.ember_fox.stats;
    assert.deepEqual(bestStatsOf(fox), { damage: dhi, health: hhi });
    assert.deepEqual(bestStatsOf(fox11), { damage: Math.floor(dhi * 1.8), health: Math.floor(hhi * 1.8) });
    assert.deepEqual(bestStatsOf(made('ember_fox', 100)), statsOf(made('ember_fox', 100)));
    assert.deepEqual(bestStatsOf({ ...fox, q: { damage: 3, health: 97 } }), bestStatsOf(fox), 'the best there is does not depend on the card\'s own rolls');
    for (const id of CARD_IDS) {
        const card = mint(id, makeRng(3), 1, 0);
        for (const [key, value] of Object.entries(statsOf(card))) assert.ok(value <= bestStatsOf(card)[key], `${id} ${key}`);
    }
});

test('a fresh Common creature is worth about 100', () => {
    const rng = makeRng(1);
    const of = (rarity) => CARD_IDS.filter((id) => CARDS[id].kind === 'creature' && CARDS[id].rarity === rarity).map((id) => valueOf(mint(id, rng, 1, 0)));
    for (const v of of('rare')) assert.ok(v > 130 && v < 200, `a Rare creature is clearly worth more: ${v}`);
    const values = of('common');
    for (const v of values) assert.ok(v >= 60 && v <= 140, `value ${v}`);
    const avg = values.reduce((a, b) => a + b, 0) / values.length;
    assert.ok(avg > 85 && avg < 115, `average ${avg}`);
});

test('attachments add to their creature, half as much again when the element matches', () => {
    const fox = made('ember_fox', 50);
    const otter = made('river_otter', 50);
    const torch = made('torch', 50);
    const tide = made('tide_blessing', 50);
    const [f, o, t, p] = [statsOf(fox).damage, statsOf(otter).damage, statsOf(torch).damage, statsOf(tide).power];
    assert.equal(unitOf(fox).dmg, f);
    assert.equal(unitOf(fox, torch).dmg, f + Math.floor(t * 1.5), 'fire torch on a fire creature');
    assert.equal(unitOf(otter, torch).dmg, o + t);
    const blessed = unitOf(otter, null, tide);
    assert.equal(blessed.passives.at(-1).triggers[0].effects[0].pctMax, Math.floor(p * 1.5), 'water blessing on a water creature');
    assert.equal(unitOf(fox, null, tide).passives.at(-1).triggers[0].effects[0].pctMax, p);
    assert.throws(() => unitOf(torch));
    assert.throws(() => unitOf(fox, tide));
    assert.equal(unitOf(null), null);
});

test('packs: one kind for now, its size, serial numbers and repeatability', () => {
    assert.deepEqual(Object.keys(T.packs), ['starter'], 'the Starter Pack is the only pack');
    assert.ok(T.packs.starter.price > 0, 'and it can be bought');
    const ctx = { seed: 42, packNo: 0, serials: {}, now: 1000 };
    const a = openPack('starter', ctx);
    assert.equal(packSize('starter'), Object.values(T.packs.starter.holds).reduce((x, y) => x + y, 0));
    assert.equal(a.cards.length, packSize('starter'));
    assert.deepEqual(a, openPack('starter', ctx), 'same seed and pack number, same cards');
    assert.notDeepEqual(a.cards, openPack('starter', { ...ctx, packNo: 1 }).cards);
    assert.deepEqual(ctx.serials, {}, 'the counters passed in are not changed');
    let serials = {};
    const seen = {};
    for (let i = 0; i < 400; i++) {
        const r = openPack('starter', { seed: 7, packNo: i, serials, now: 0 });
        for (const c of r.cards) {
            seen[c.id] = (seen[c.id] || 0) + 1;
            assert.equal(c.n, seen[c.id], 'serials count up from 1 per design');
        }
        serials = r.serials;
    }
    assert.equal(Object.keys(seen).length, 24, 'every creature can drop, the Rare ones too');
    const rareDrops = Object.entries(seen).filter(([id]) => CARDS[id].rarity === 'rare').reduce((sum, [, n]) => sum + n, 0);
    assert.ok(rareDrops > 0 && rareDrops < 1200 * 0.2, `Rare creatures are a small share of what packs hold (${rareDrops} of 1200)`);
    assert.ok(Object.keys(seen).every((id) => CARDS[id].kind === 'creature'), 'packs hold only creatures');
    assert.throws(() => openPack('nope', ctx));
    assert.throws(() => packSize('nope'));
});

test('a pack holds what its recipe says, and its creatures are of different elements', () => {
    const { holds } = T.packs.starter;
    const want = ['creature', 'equipment', 'blessing'].flatMap((kind) => Array(holds[kind] || 0).fill(kind));
    assert.ok(holds.creature >= 3, 'the first pack has to fill a squad');
    for (let seed = 0; seed < 200; seed++) {
        const { cards } = openPack('starter', { seed, packNo: 0, serials: {}, now: 0 });
        assert.deepEqual(cards.map((c) => CARDS[c.id].kind), want);
        const creatures = cards.filter((c) => CARDS[c.id].kind === 'creature');
        assert.equal(new Set(creatures.map((c) => CARDS[c.id].element)).size, Math.min(creatures.length, T.elements.length));
    }
});

test('a made-up Rare card works with no code change', () => {
    CARDS.test_lynx = { ...CARDS.ember_fox, id: 'test_lynx', name: 'Test Lynx', rarity: 'rare' };
    CARD_IDS.push('test_lynx');
    try {
        const card = mint('test_lynx', makeRng(1), 1, 0);
        assert.equal(valueOf(card), Math.floor((rolledStats(card).damage * T.value.damage + rolledStats(card).health * T.value.health) * RARITY.rare.valuePct / 100));
        let rare = 0;
        let total = 0;
        for (let i = 0; i < 1500; i++) {
            for (const c of openPack('starter', { seed: 11, packNo: i, serials: {}, now: 0 }).cards) {
                if (CARDS[c.id].kind !== 'creature' || CARDS[c.id].element !== 'fire') continue;      // the places the lynx can drop in
                total++;
                if (c.id === 'test_lynx') rare++;
            }
        }
        // the Rare weight, scaled by the pack, against the Common weight; then shared with the other Rare fire creature
        const weight = RARITY.rare.weight * T.packs.starter.rarePct / 100;
        const share = weight / (weight + RARITY.common.weight) / 2;
        assert.ok(Math.abs(rare / total - share) < 0.02, `rare share ${rare / total} vs ${share}`);
        assert.equal(unitOf(card).name, 'Test Lynx');
    } finally {
        delete CARDS.test_lynx;
        CARD_IDS.pop();
    }
});

test('stages: blocks of five per element, a boss at the end of each, growing on a power curve', () => {
    assert.equal(stageMult(1), T.stage.start);
    assert.ok(T.stage.start > 0.8 && T.stage.start <= 1, 'stage 1 enemies are about as strong as fresh cards');
    const curve = (n) => T.stage.start + T.stage.growA * Math.pow(n - 1, T.stage.growPow);
    for (const n of [2, 5, 10, 50, 100]) assert.ok(Math.abs(stageMult(n) - curve(n)) < 1e-9);
    assert.ok(T.stage.growPow > 1 && T.stage.growPow < 2, 'between a straight line and a square');
    assert.ok(stageMult(2) > stageMult(1) * 1.1 && stageMult(3) > stageMult(1) * 1.25, 'not too easy at the start');
    assert.ok(stageMult(100) < stageMult(50) * 3, 'and nowhere near doubling every few stages');
    assert.deepEqual([1, 5, 6, 11, 16, 21].map((n) => stageInfo(n).element), ['fire', 'fire', 'water', 'earth', 'air', 'fire']);
    for (let n = 1; n <= 60; n++) {
        const foes = stageEnemies(n);
        assert.equal(foes.length, 3);
        assert.deepEqual(foes, stageEnemies(n), 'a stage is decided by its number');
        assert.equal(foes[1].element, stageInfo(n).element, 'the middle one belongs to the block');
        if (n % 5 === 0) {
            assert.deepEqual([foes[0], foes[2]], [null, null], 'a boss stands alone');
            assert.deepEqual([foes[1].elder, foes[1].turns], [true, T.stage.bossTurns]);
        } else {
            assert.equal(new Set(foes.map((f) => f.element)).size, 3, 'three different elements');
            assert.ok(foes.every((f) => !f.elder && f.turns === undefined));
        }
        assert.deepEqual(stageReward(n), { pack: T.rewards.pack, count: n % 5 === 0 ? T.rewards.boss : T.rewards.stage });
        assert.ok(stageMult(n + 1) > stageMult(n));
        assert.ok(stageMult(n + 5) < stageMult(n) * 2 || n < 3, 'never doubles within a block after the first steps');
    }
    assert.ok(T.packs[T.rewards.pack], 'rewards are paid in a pack that exists');
    assert.ok(T.rewards.boss > T.rewards.stage, 'a boss pays more than a plain stage');
    assert.deepEqual(dailyReward(), { pack: T.rewards.pack, count: T.rewards.daily });
    const elder = stageEnemies(5).find((f) => f?.elder);
    const plain = wildUnit(elder.cardId, stageMult(5));
    assert.ok(elder.name.startsWith('Elder '));
    assert.ok(Math.abs(elder.maxHp - plain.maxHp * T.stage.bossHealthPct / 100) <= 2, 'an Elder has several creatures\' health');
    assert.ok(Math.abs(elder.dmg - plain.dmg * T.stage.bossDamagePct / 100) <= 1, 'each of its three hits is a little lighter');
    assert.equal(farmXp(1), Math.round(T.farm.xpBase + T.farm.xpPerStage));
    assert.ok(farmXp(10) >= farmXp(9) && farmXp(20) > farmXp(10));
    assert.equal(feedBonus(0), T.feed.bonusXp + Math.round(T.feed.farmWins * farmXp(0)));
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
            assert.ok(t.length > 10 && t.length <= 90 && t.endsWith('.'), `${id}: ${t}`);
            assert.ok(!/undefined|NaN|\$|\[object/.test(t), `${id}: ${t}`);
        }
    }
    assert.equal(creatureText(CARDS.ember_fox).ability.text, 'Hits one enemy for 180% damage.');
    assert.equal(creatureText(CARDS.ember_fox).passive.text, '+50% damage on its first attack.');
    assert.equal(creatureText(CARDS.pond_frog).ability.text, 'Hits one enemy for 120% damage. The target skips its next turn.');
    assert.equal(creatureText(CARDS.lava_toad).passive.text, 'When hit: burns the attacker for 30% damage a turn, for 2 turns.');
    assert.equal(attachmentText(CARDS.torch), `+${CARDS.torch.stats.damage[0]} to ${CARDS.torch.stats.damage[1]} damage for its creature.`);
    assert.equal(elementLine('water'), 'Water: strong against Fire, weak against Earth.');
    for (const el of T.elements) assert.equal(T.beats[beatenBy(el)], el, 'beatenBy is the other direction of beats');
});
