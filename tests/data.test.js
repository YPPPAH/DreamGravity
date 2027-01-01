// Cards, rolls, levels, packs, stages and rules text.
import test from 'node:test';
import assert from 'node:assert/strict';
import { T, RARITY, elementPct } from '../js/data/tuning.js';
import { CARDS, CARD_IDS, rolledStat } from '../js/data/cards.js';
import { STATUSES } from '../js/data/statuses.js';
import { hashSeed, makeRng, step } from '../js/game/rng.js';
import { mint, countOf, uidOf, statsOf, rolledStats, bonusPct, bestStatsOf, isPerfect, hasLevels, qualityOf, evenQuality, statKeys, valueOf, valueNowOf, coinsOf, exactStatsOf, bestExactOf, levelOf, levelInfo, xpForNext, xpCapOf, gainXp, totalXpFor, unitOf, wildUnit, mutationOf, isStack } from '../js/game/cards.js';

/** A card whose stats all rolled the same quality. */
const made = (id, quality, more = {}) => ({ id, n: 1, q: evenQuality(id, quality), xp: 0, at: 0, ...more });
import { openPack, packSize, packCounts, packOdds, PACKS_IN_PACK } from '../js/game/packs.js';
import { expeditionLoot, tierOf, returnsAt, oddsOf, luckOf } from '../js/game/expeditions.js';
import { packCoins } from '../js/game/merchant.js';
import { stageInfo, stageEnemies, stageMult, stageReward, dailyReward, farmXp, feedBonus, dailyEnemies } from '../js/game/stages.js';
import { creatureText, attachmentText, elementLine, beatenBy } from '../js/game/describe.js';

// (a pack's own cards are what most tests here look at: the turn into the pack above, T.packUpPct, is tested on its own)
const PACK_UP = T.packUpPct;
T.packUpPct = 0;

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

test('the set, per element: creatures of five rarities, five equipment and five blessings of each rarity to Rare, one material', () => {
    assert.equal(CARD_IDS.length, 214 + 108 + 68 + 6 + 30 + 10 + 3 + 1 + 13 + 9 + 4 + 2 + 1 + 1 + 8 + 1 + 4 + 8 + 8 + 10 + 2, 'and 68 foraged or fished materials (Finewood since 0.48.25) and 6 treasures of the land (js/game/forage.js), and the River\'s 30 fish, 10 finds, 3 run creatures and its treasure, the jeweler\'s 6 polished gems and 7 jewels, the smelter\'s 9, the 4 of the mine\'s floor below, the mine\'s 2 treasures (js/game/minetreasure.js), the Swift Boots of its chests (js/game/boots.js), the Small Geode of the Mining levels (T.mining.track) the Giant\'s 8 relics (js/game/giantrelics.js) and the merchants\' Golden Scales; the floors further down\'s 4 ingots and 8 finds (an ore and a rare gem each), and the deep floors\' 8 relics (js/game/relics.js); the 10 Heroic fish, 5 of each water (2026-12-30); the Fortune Shard and the Fortune Stone (R16-7, 2027-01-01: js/game/fortune.js)');
    assert.equal(CARD_IDS.filter((id) => CARDS[id].made).length, 13 + 9 + 4 + 1 + 4 + 8 + 1, 'the jeweler\'s, the smelter\'s, the floor below\'s and the Mining levels\' (given only there); the floors further down\'s ingots and finds; the Fortune Shard (the mine\'s rock only)');
    assert.deepEqual(CARD_IDS.filter((id) => CARDS[id].source === 'mine' && CARDS[id].kind !== 'treasure'), ['anthracite', 'silver_ore', 'fluorite', 'mithril_ore',
        'cobalt_ore', 'moonstone', 'platinum_ore', 'adamantite', 'orichalcum_ore', 'sunstone', 'starmetal_ore', 'void_crystal', 'fortune_shard', 'small_geode'], 'the mine\'s floor below: its own materials (then each floor further down\'s), the Fortune Shard of every floor\'s rock; and the Small Geode, a Mining level\'s');
    // (each floor further down's own: where its card says it is dug up, and the rock it lies in there)
    assert.deepEqual(CARD_IDS.filter((id) => CARDS[id].floor).map((id) => [id, CARDS[id].floor]), [['cobalt_ore', 3], ['moonstone', 3], ['platinum_ore', 4], ['adamantite', 4],
        ['orichalcum_ore', 5], ['sunstone', 5], ['starmetal_ore', 6], ['void_crystal', 6]]);
    assert.deepEqual(CARD_IDS.filter((id) => CARDS[id].source === 'mine' && CARDS[id].kind === 'treasure'), ['mountain_heart', 'dragon_fossil'], 'and the mine\'s treasures');
    assert.deepEqual(CARD_IDS.filter((id) => CARDS[id].source === 'chest'), ['swift_boots', 'prospectors_pan', 'miners_helmet', 'titan_gloves', 'diamond_tip', 'deep_map', 'guild_seal', 'void_lens', 'geode_charm'],
        'and its chests\' Swift Boots, a treasure card of the Epic rarity, and the deep floors\' relics (the third and fourth floor\'s Epic, the fifth and sixth\'s Heroic)');
    for (const id of ['prospectors_pan', 'miners_helmet', 'titan_gloves', 'diamond_tip']) assert.equal(CARDS[id].rarity, 'epic', id);
    for (const id of ['deep_map', 'guild_seal', 'void_lens', 'geode_charm']) assert.equal(CARDS[id].rarity, 'heroic', id);
    assert.deepEqual(CARD_IDS.filter((id) => CARDS[id].source === 'giant').map((id) => [id, CARDS[id].kind, CARDS[id].rarity]), [['giant_tooth', 'treasure', 'heroic'], ['moss_heart', 'treasure', 'heroic'], ['earthshaker_club', 'treasure', 'heroic'],
        ['bramble_beard', 'treasure', 'epic'], ['war_horn', 'treasure', 'epic'], ['quake_drum', 'treasure', 'epic'], ['giant_fist', 'treasure', 'epic'], ['giants_crown', 'treasure', 'elite']], 'and the Giant\'s relics, treasure cards of rarities of their own (js/game/giantrelics.js)');
    assert.equal(CARD_IDS.filter((id) => CARDS[id].kind === 'fish' && !CARDS[id].water).length, 35, 'and the Lake\'s fish, five of each rarity (Common to Heroic)');
    assert.equal(CARD_IDS.filter((id) => CARDS[id].kind === 'fish' && CARDS[id].water === 'river').length, 35, 'and the River\'s, as many');
    assert.equal(CARD_IDS.filter((id) => CARDS[id].kind === 'treasure' && CARDS[id].source === 'water').length, 3, 'and its treasures');
    assert.equal(CARD_IDS.filter((id) => CARDS[id].kind === 'creature').length, 120 + 3, 'and the fish run\'s three');
    assert.deepEqual(CARD_IDS.filter((id) => CARDS[id].run), ['giant_otter', 'pink_river_dolphin', 'giant_salamander'], 'the fish run\'s creatures: water, Superior');
    // a few cards are of every element: what the Forge makes of the four materials, and of the event's Candy Canes
    assert.deepEqual(CARD_IDS.filter((id) => !T.elements.includes(CARDS[id].element) && !CARDS[id].wild).map((id) => [id, CARDS[id].element, CARDS[id].kind]),
        [['elemental_totem', 'any', 'equipment'], ['forge_charm', 'any', 'material'], ['candy_cane', 'any', 'material'], ['peppermint_blade', 'any', 'equipment'], ['yule_blessing', 'any', 'blessing']]);
    assert.deepEqual(T.recipes.totem, { makes: 'elemental_totem', coins: T.recipes.totem.coins, needs: Object.fromEntries(CARD_IDS.filter((id) => CARDS[id].rarity === 'junk' && !CARDS[id].wild).map((id) => [id, 1])) }, 'it takes one of each pack material');
    for (const el of T.elements) {
        const mine = CARD_IDS.map((id) => CARDS[id]).filter((c) => c.element === el && c.rarity !== 'event' && c.kind !== 'fish' && c.kind !== 'treasure' && !c.wild && !c.run);
        const count = (kind, rarity) => mine.filter((c) => c.kind === kind && c.rarity === rarity).length;
        // (the Epic Pack filled the tiers it holds up to five an element, and brought five Epic ones)
        assert.deepEqual(['common', 'basic', 'uncommon', 'rare', 'superior', 'exotic', 'epic'].map((r) => count('creature', r)), [5, 4, 5, 5, 5, 0, 5], el);
        // (five of each, 2026-12-13: what an expedition brings back)
        assert.deepEqual(['common', 'basic', 'uncommon', 'rare'].map((r) => count('equipment', r)), [5, 5, 5, 5], el);
        assert.deepEqual(['common', 'basic', 'uncommon', 'rare'].map((r) => count('blessing', r)), [5, 5, 5, 5], el);
        assert.equal(count('material', 'junk'), 1, el);
        assert.equal(mine.length, 43 + 27, el);
    }
    // the ladder, the most common first: what a pack's odds and a card's highest level go by
    const ladder = ['common', 'basic', 'uncommon', 'rare', 'superior'];
    for (let i = 1; i < ladder.length; i++) {
        assert.ok(RARITY[ladder[i]].order > RARITY[ladder[i - 1]].order, `${ladder[i]} is rarer than ${ladder[i - 1]}`);
        assert.ok(RARITY[ladder[i]].valuePct > RARITY[ladder[i - 1]].valuePct, `${ladder[i]} is worth more`);
        assert.equal(T.level.max[ladder[i]], T.level.max[ladder[i - 1]] + 5, `${ladder[i]} goes five levels higher`);
    }
    assert.deepEqual([T.level.max.common, T.level.max.basic, T.level.max.uncommon], [20, 25, 30]);
    assert.ok(RARITY.junk.order < RARITY.common.order, 'Junk is below everything that fights');
    for (const id of CARD_IDS) assert.ok(/^[a-z][a-z_]{1,40}$/.test(id), `${id}: the database takes ids of this shape only`);
});

test('a material is a card with nothing to roll: no stats, no levels, never perfect', () => {
    const ids = CARD_IDS.filter((id) => CARDS[id].kind === 'material');
    assert.deepEqual(ids.filter((id) => !CARDS[id].wild), ['charcoal', 'driftwood', 'pebble', 'feather', 'forge_charm', 'candy_cane']);
    const rng = makeRng(8);
    for (const id of ids) {
        assert.deepEqual([CARDS[id].rarity, CARDS[id].base, CARDS[id].stats], [{ candy_cane: 'event', forge_charm: 'uncommon' }[id] || (CARDS[id].wild ? CARDS[id].rarity : 'junk'), {}, {}], id);
        for (let n = 1; n <= 600; n++) {
            const card = mint(id, rng, n, 0);
            assert.deepEqual(card, { id, n, q: {}, xp: 0, at: 0 });
            assert.equal(isPerfect(card), false, 'nothing rolled, nothing perfect');
        }
        const card = mint(id, rng, 1, 0);
        assert.deepEqual([hasLevels(card), qualityOf(card), valueOf(card), statsOf(card), xpCapOf(card)], [false, 0, 0, {}, 0], id);
        assert.deepEqual([gainXp(card, 500), card.xp], [0, 0], 'it takes no XP');
        assert.throws(() => unitOf(card), /not a creature/);
    }
    assert.equal(hasLevels(made('ember_fox', 50)), true);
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
        if (!statKeys(id).length) continue;                   // a material: see its own test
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

test('expeditions: a luckier creature (rarer, higher level) brings rarer items back', () => {
    const rare = (tier, luck) => oddsOf(tier, luck).find(([r]) => r === 'rare')[1];
    assert.ok(rare('short', 0) < rare('short', 30) && rare('short', 30) < rare('short', 90));
    assert.ok(Math.abs(oddsOf('short', 90).reduce((a, [, p]) => a + p, 0) - 1) < 1e-9);
    assert.equal(luckOf({ id: 'ember_fox', xp: 0 }), T.expedition.luck.rarity.common + 1);
    // many trips: a lucky creature's items are rarer on the whole
    const order = (c) => ['common', 'basic', 'uncommon', 'rare'].indexOf(CARDS[c.id].rarity);
    const mean = (luck) => {
        let sum = 0;
        for (let no = 0; no < 400; no++) sum += order(expeditionLoot({ seed: 3, no, tier: 'short', elements: ['earth'], luck: [luck], serials: {}, now: 0 }).cards[0]);
        return sum / 400;
    };
    assert.ok(mean(90) > mean(0) + 0.5, `${mean(90)} against ${mean(0)}`);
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
    assert.equal(seen.size, CARD_IDS.filter((id) => ['equipment', 'blessing'].includes(CARDS[id].kind) && T.elements.includes(CARDS[id].element)).length, 'every equipment and blessing of an element can come back');
    assert.ok(!seen.has('elemental_totem'), 'what the Forge makes comes from the Forge only');
    assert.ok([...seen].every((id) => ['equipment', 'blessing'].includes(CARDS[id].kind)), 'and nothing else does');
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
        // (a treasure's name has its bar to itself, no numbers in it: the Heart of the Mountain's, the owner's name for it, fits)
        assert.ok(c.name.length <= (c.kind === 'treasure' ? 21 : 16), `${c.name} is too long for the name bar`);
        if (c.wild) assert.ok(c.type in T.materialTypes && !('element' in c), `${c.id}: a foraged material has a type, not an element`);
        else assert.ok(T.elements.includes(c.element) || (c.element === 'any' && c.kind !== 'creature'), c.id);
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
    assert.deepEqual([1, 2, 3, 4].map(xpForNext), [100, 285, 520, 800]);
    assert.equal(levelOf(0), 1);
    assert.equal(levelOf(99), 1);
    assert.equal(levelOf(100), 2);
    assert.equal(levelOf(100 + 285), 3);
    assert.deepEqual(levelInfo(125), { level: 2, into: 25, need: 285 });
    // every level costs a whole number of steps, which is what let old saves keep their levels to the point
    for (let L = 1; L < 200; L++) assert.equal(xpForNext(L) % T.level.xpStep, 0);
    assert.equal(levelOf(totalXpFor(60)), 60);
    assert.equal(levelOf(totalXpFor(60) - 1), 59);
    assert.ok(levelOf(1e9) > 500, 'there is no cap');
    for (let L = 1; L < 200; L++) assert.ok(xpForNext(L + 1) > xpForNext(L));
    assert.ok(xpForNext(100) < xpForNext(50) * 4, 'slower than doubling');
});

/** A stat worked out whole, rounded down once at the end: what the card shows. */
const exactStat = (id, key, quality, level = 1, mutPct = 100) => Math.floor(CARDS[id].base[key] * (1 + (T.roll.minPct + quality * (T.roll.maxPct - T.roll.minPct) / 100) / 100) * mutPct / 100 * (1 + T.level.statPct * (level - 1) / 100) + 1e-9);

test('stats grow 8% of the roll per level, and the value is the roll and the rarity; the coin worth follows the level', () => {
    const fox = made('ember_fox', 40);
    const rolled = rolledStats(fox);
    assert.deepEqual(statsOf(fox), rolled);
    assert.equal(valueOf(fox), Math.floor(rolled.damage * T.value.damage + rolled.health * T.value.health));
    const fox11 = { ...fox, xp: totalXpFor(11) };
    assert.deepEqual(statsOf(fox11), { damage: exactStat('ember_fox', 'damage', 40, 11), health: exactStat('ember_fox', 'health', 40, 11) });
    assert.equal(valueOf(fox11), valueOf(fox), 'levels do not move the value');
    assert.equal(valueNowOf(fox), valueOf(fox));
    assert.equal(valueNowOf(fox11), Math.floor(statsOf(fox11).damage * T.value.damage + statsOf(fox11).health * T.value.health), 'the value at its level is of the stats at the level');
    assert.ok(valueNowOf(fox11) > valueOf(fox11));
    // the coin worth, for the market: the value in coins, more for a golden or rainbow card, in steps
    const step = T.market.step;
    assert.equal(coinsOf(fox), Math.max(step, Math.round(valueOf(fox) * T.market.coinsPerValue / step) * step));
    assert.equal(coinsOf(fox) % step, 0);
    const s11 = statsOf(fox11), step11 = Math.round(Math.floor(s11.damage * T.value.damage + s11.health * T.value.health) * T.market.coinsPerValue / step) * step;
    assert.equal(coinsOf(fox11), step11, 'the coin worth is of the stats at the level');
    assert.ok(coinsOf(fox11) > coinsOf(fox), 'a higher level is worth more coins');
    const gold = { ...fox, m: 'gold' }, rainbow = { ...fox, m: 'rainbow' };
    assert.ok(coinsOf(rainbow) > coinsOf(gold) && coinsOf(gold) > coinsOf(fox) * 2, 'a mutation is worth more than its stats alone');
    assert.equal(coinsOf({ id: 'candy_cane', n: 1, xp: 0, q: {} }), 20, 'a material is worth a set sum');
    // by its tier: 20, 100, 200, 1,000; a treasure one coin for each chance in a million
    assert.deepEqual(['gravel', 'copper_ore', 'gold_nugget', 'ruby', 'golden_apple', 'tide_pearl'].map((id) => coinsOf({ id, n: 1, xp: 0, q: {} })), [20, 100, 200, 1000, 1000000, 1000000]);
    // a rarer card is worth about half of what getting one from a pack costs: the pack's price per card over its odds
    const perCard = (r) => Math.min(...Object.values(T.packs).filter((p) => p.price && p.odds[r]).map((p) => p.price / 3 / (p.odds[r] / 100)));
    for (const r of ['common', 'basic', 'uncommon', 'rare', 'superior', 'epic']) {
        const list = CARD_IDS.filter((id) => CARDS[id].kind === 'creature' && CARDS[id].rarity === r).map((id) => coinsOf({ id, n: 1, q: evenQuality(id, 50), xp: 0 }));
        const avg = list.reduce((a, b) => a + b, 0) / list.length;
        assert.ok(avg > perCard(r) * 0.4 && avg < perCard(r) * 0.75, `${r}: ${avg} coins against ${Math.round(perCard(r))} from a pack`);
    }
    assert.ok(valueOf(made('ember_fox', 90)) > valueOf(fox), 'a better quality is worth more');
    assert.ok(valueOf({ ...fox, q: { damage: 90, health: 40 } }) > valueOf(fox) && valueOf({ ...fox, q: { damage: 40, health: 90 } }) > valueOf(fox), 'and so is a better quality of either stat');
    // "31 of 32": the best roll there is, at the card's own level
    const { damage: [, dhi], health: [, hhi] } = CARDS.ember_fox.stats;
    assert.deepEqual(bestStatsOf(fox), { damage: dhi, health: hhi });
    assert.deepEqual(bestStatsOf(fox11), { damage: exactStat('ember_fox', 'damage', 100, 11), health: exactStat('ember_fox', 'health', 100, 11) });
    assert.ok(bestStatsOf(fox11).damage >= Math.floor(dhi * 1.8) && bestStatsOf(fox11).health >= Math.floor(hhi * 1.8));
    assert.deepEqual(bestStatsOf(made('ember_fox', 100)), statsOf(made('ember_fox', 100)));
    assert.deepEqual(bestStatsOf({ ...fox, q: { damage: 3, health: 97 } }), bestStatsOf(fox), 'the best there is does not depend on the card\'s own rolls');
    for (const id of CARD_IDS) {
        const card = mint(id, makeRng(3), 1, 0);
        for (const [key, value] of Object.entries(statsOf(card))) assert.ok(value <= bestStatsOf(card)[key], `${id} ${key}`);
    }
    // rounded once, at the end: a quality of 99 is under the best by what one point of quality is worth
    // there, and a point more at most (a level 12 Phoenix Plume of health quality 99 showed "22 of 24"
    // when each step was rounded; an equipment now has upgrades in place of levels)
    const plume = { id: 'phoenix_plume', n: 1, q: { damage: 99, health: 99 }, xp: 0, u: 6, at: 0 };
    assert.deepEqual([statsOf(plume).health, bestStatsOf(plume).health], [24, 24]);
    for (const id of CARD_IDS.filter((x) => statKeys(x).length)) {
        for (const level of [1, 12, 25, 40]) {
            const card = { id, n: 1, q: evenQuality(id, 99), xp: totalXpFor(level), at: 0 };
            if (levelOf(card.xp) !== level) continue;
            const best = bestStatsOf(card);
            const grows = 1 + (CARDS[id].kind === 'blessing' ? T.level.blessingPct : T.level.statPct) * (level - 1) / 100;
            for (const [key, value] of Object.entries(statsOf(card))) {
                const worth = CARDS[id].base[key] * (T.roll.maxPct - T.roll.minPct) / 100 / 100 * grows;      // one point of quality
                assert.ok(best[key] - value <= worth + 1, `${id} ${key} at level ${level}: ${value} of ${best[key]}`);
            }
        }
    }
});

test('a fresh Common creature is worth about 100', () => {
    const rng = makeRng(1);
    const of = (rarity) => CARD_IDS.filter((id) => CARDS[id].kind === 'creature' && CARDS[id].rarity === rarity).map((id) => valueOf(mint(id, rng, 1, 0)));
    for (const v of of('rare')) assert.ok(v > 130 && v < 200, `a Rare creature is clearly worth more: ${v}`);
    // each step up the ladder is worth more on average
    const mean = (list) => list.reduce((a, b) => a + b, 0) / list.length;
    const steps = ['common', 'basic', 'uncommon', 'rare'].map((r) => mean(of(r)));
    for (let i = 1; i < steps.length; i++) assert.ok(steps[i] > steps[i - 1] + 5, `the ladder climbs in value: ${steps.map(Math.round)}`);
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

test('packs: the Shop sells the four plain ones, so many a week, the rest are won; their size, serial numbers and repeatability', () => {
    assert.deepEqual(Object.keys(T.packs), ['starter', 'beginner', 'advanced', 'epic', 'mutated', 'mutated_beginner', 'mutated_advanced', 'mutated_epic', 'materials', 'materials_advanced', 'materials_epic', 'pack_of_packs', 'lucky', 'fishing', 'fishing_advanced', 'mining', 'mining_advanced']);
    // (a pack's price is what it is worth to the merchants; the Shop sells only T.shop's, so many a week to a player, from a level of its own)
    assert.deepEqual([T.shop.packs, T.shop.week, T.shop.from], [['starter', 'beginner', 'advanced', 'epic'], { starter: 5, beginner: 3, advanced: 2, epic: 1 }, { beginner: 10, advanced: 20, epic: 30 }]);
    assert.deepEqual([T.packs.advanced.name, T.packs.advanced.price > T.packs.beginner.price], ['Advanced Pack', true]);
    assert.deepEqual([T.player.unlocks.starter, T.player.unlocks.beginner, T.player.unlocks.advanced], [undefined, undefined, undefined], 'no pack waits for a level to be opened');
    assert.deepEqual([T.packs.mutated.price, T.packs.mutated_beginner.price, T.packs.mutated_advanced.price], [null, null, null], 'a mutated pack cannot be bought');
    assert.deepEqual([T.packs.starter.name, T.packs.beginner.name, T.packs.beginner.price], ['Starter Pack', 'Beginner Pack', 200]);
    assert.ok(T.packs.starter.price > 0 && T.packs.starter.price < T.packs.beginner.price, 'the better one is worth more');
    for (const id of PACKS_IN_PACK()) {             // (packs of cards; the Pack of Packs: tests/merchant.test.js)
        const ctx = { seed: 42, packNo: 0, serials: {}, now: 1000 };
        const a = openPack(id, ctx);
        assert.equal(packSize(id), Object.values(T.packs[id].holds).reduce((x, y) => x + y, 0));
        assert.ok(a.cards.length === packSize(id) || (T.packs[id].extra && a.cards.length === packSize(id) + 1));
        assert.deepEqual(a, openPack(id, ctx), 'same seed and pack number, same cards');
        assert.notDeepEqual(a.cards, openPack(id, { ...ctx, packNo: 1 }).cards);
        assert.deepEqual(ctx.serials, {}, 'the counters passed in are not changed');
        assert.deepEqual(packCounts(id, ctx), a.cards.map((c) => countOf(c.id, c.m)), 'the counts its cards are numbered in can be asked before it is opened');
        assert.deepEqual(packCounts(id, ctx).map((count) => count.split('__')[0]), a.cards.map((c) => c.id));
    }
    let serials = {};
    const seen = {};
    for (let i = 0; i < 8000; i++) {
        const r = openPack(['starter', 'beginner', 'advanced', 'epic'][i % 4], { seed: 7, packNo: i, serials, now: 0 });
        for (const c of r.cards) {
            seen[c.id] = (seen[c.id] || 0) + 1;
            if (isStack(c.id)) assert.equal(c.n, 0, 'a material is held as a count: no number');
            else assert.equal(c.n, seen[c.id], 'serials count up from 1 per design');
        }
        serials = r.serials;
    }
    const creatures = CARD_IDS.filter((id) => CARDS[id].kind === 'creature' && CARDS[id].rarity !== 'event' && !CARDS[id].run);
    assert.ok(creatures.every((id) => seen[id] > 0), 'every creature can drop');
    assert.ok(CARD_IDS.filter((id) => CARDS[id].run).every((id) => !seen[id]), 'the fish run\'s creatures never do');
    assert.ok(!Object.keys(seen).some((id) => CARDS[id].rarity === 'event'), 'an event\'s cards come from no pack');
    assert.ok(Object.keys(seen).every((id) => ['creature', 'material'].includes(CARDS[id].kind)), 'packs hold creatures, and now and then a material');
    assert.throws(() => openPack('nope', { seed: 1, packNo: 0, serials: {}, now: 0 }));
    assert.throws(() => packSize('nope'));
});

test('a pack\'s odds: each rarity as often as the pack says, the most common first', () => {
    const tally = (id, n) => {
        const got = { cards: 0, extra: 0, packs: n };
        for (let i = 0; i < n; i++) {
            const { cards } = openPack(id, { seed: 23, packNo: i, serials: {}, now: 0 });
            cards.forEach((c, at) => {
                if (at >= packSize(id)) { got.extra++; assert.equal(CARDS[c.id].rarity, T.packs[id].extra.rarity); return; }
                got.cards++;
                got[CARDS[c.id].rarity] = (got[CARDS[c.id].rarity] || 0) + 1;
            });
        }
        return got;
    };
    // (the Lucky Pack's cards are of any kind, each kind with tiers of its own: tests/luck.test.js)
    for (const [id, pack] of Object.entries(T.packs).filter(([, p]) => !p.contains && !p.holds.any)) {
        const written = Object.entries(pack.odds);
        // the pack's best rarity is its rarest (in between, a pack may give more of a better one: the Epic
        // Pack has more Rare than Uncommon, the user's wish of 2026-12-10)
        for (let i = 0; i < written.length - 1; i++) assert.ok(written.at(-1)[1] < written[i][1], `${id}: ${written.at(-1)[0]} is harder to get than ${written[i][0]}`);
        for (let i = 1; i < written.length; i++) assert.ok(RARITY[written[i][0]].order > RARITY[written[i - 1][0]].order, `${id}: the odds are listed from the most common rarity up`);
        // what the shop shows: the rarities that have a creature today, as written, in parts of a hundred
        const odds = packOdds(id);
        const live = written.filter(([r]) => CARD_IDS.some((c) => pack.holds[CARDS[c].kind] > 0 && CARDS[c].rarity === r));
        const all = live.reduce((sum, [, n]) => sum + n, 0);
        assert.deepEqual(odds, live.map(([r, n]) => [r, n * 100 / all]), `${id}: the odds of the rarities that exist, as they are written, in parts of a hundred`);
        assert.ok(Math.abs(odds.reduce((sum, [, pct]) => sum + pct, 0) - 100) < 1e-9);
        const got = tally(id, 4000);
        for (const [rarity, pct] of odds) {
            const share = (got[rarity] || 0) / got.cards * 100;
            assert.ok(Math.abs(share - pct) < 1.5, `${id}: ${rarity} came ${share.toFixed(1)}% of the time, the pack says ${pct}%`);
        }
        assert.deepEqual(Object.keys(got).filter((k) => !['cards', 'extra', 'packs'].includes(k)).sort(), odds.map(([r]) => r).sort(), `${id}: nothing else is in it`);
        if (pack.extra) {
            const share = got.extra / got.packs * 100;
            assert.ok(share > pack.extra.pct / 2 && share < pack.extra.pct * 1.5, `${id}: the extra card came in ${share.toFixed(1)}% of packs, the pack says ${pack.extra.pct}%`);
            assert.ok(pack.extra.pct <= 5, 'a very low chance');
        } else assert.equal(got.extra, 0);
    }
    // what the packs are for
    assert.deepEqual(Object.keys(T.packs.starter.odds), ['common', 'basic', 'uncommon']);
    assert.deepEqual(T.packs.mutated.odds, T.packs.starter.odds, 'the Mutated Starter Pack holds what the Starter Pack holds');
    assert.deepEqual(Object.keys(T.packs.advanced.odds), ['uncommon', 'rare', 'superior']);
    assert.deepEqual(T.packs.advanced.extra, T.packs.beginner.extra, 'a material comes as often from the Advanced Pack as from the Beginner Pack');
    assert.deepEqual(packOdds('advanced'), [['uncommon', 60], ['rare', 30], ['superior', 10]]);
    assert.deepEqual(Object.keys(T.packs.beginner.odds), ['basic', 'uncommon', 'rare']);
    assert.deepEqual(Object.keys(T.packs).filter((id) => T.packs[id].odds.superior && !T.packs[id].holds.fish), ['advanced', 'epic', 'mutated_advanced', 'mutated_epic', 'lucky'], 'Superior creatures come from the Advanced and Epic Packs, their mutated ones, and the Lucky Pack');
    assert.deepEqual(Object.keys(T.packs).filter((id) => T.packs[id].odds.epic && T.packs[id].holds.creature), ['epic', 'mutated_epic'], 'Epic creatures from the Epic Pack only, and its mutated one');
    assert.deepEqual(packOdds('epic'), [['uncommon', 30], ['rare', 45], ['superior', 22], ['epic', 3]]);
    // and on top, now and then, a pack of materials: in about 8 and 2 of a hundred
    {
        const on = {};
        for (let i = 0; i < 5000; i++) { const b = openPack('epic', { seed: 5, packNo: i, serials: {}, now: 0 }).bonus; if (b) on[b] = (on[b] || 0) + 1; }
        assert.ok(Math.abs(on.materials / 50 - 8) < 1.2 && Math.abs(on.materials_advanced / 50 - 2) < 0.7 && Object.keys(on).length === 2, `the Epic Pack's bonus packs (${JSON.stringify(on)})`);
    }
    assert.equal(T.packs.starter.odds.rare, undefined, 'no Rare comes from a Starter Pack');
    assert.deepEqual(packOdds('starter'), [['common', 60], ['basic', 27], ['uncommon', 13]]);
    assert.deepEqual(packOdds('beginner'), [['basic', 60], ['uncommon', 30], ['rare', 10]]);
    assert.throws(() => packOdds('nope'));
    assert.equal(T.packs.starter.extra, undefined);
    assert.equal(T.packs.beginner.extra.rarity, 'junk');
});

test('a pack holds what its recipe says, and its creatures are of different elements', () => {
    for (const id of PACKS_IN_PACK().filter((p) => !T.packs[p].holds.any)) {         // (the Lucky Pack: tests/luck.test.js)
        const { holds } = T.packs[id];
        const want = ['creature', 'equipment', 'blessing', 'material', 'fish'].flatMap((kind) => Array(holds[kind] || 0).fill(kind));
        if (T.packs[id].price != null) assert.ok(holds.creature >= 3, 'a pack that is sold has to fill a squad');
        let extras = 0;
        for (let seed = 0; seed < 300; seed++) {
            const { cards } = openPack(id, { seed, packNo: 0, serials: {}, now: 0 });
            assert.deepEqual(cards.slice(0, want.length).map((c) => CARDS[c.id].kind), want);
            const creatures = cards.filter((c) => CARDS[c.id].kind === 'creature');
            assert.equal(new Set(creatures.map((c) => CARDS[c.id].element)).size, Math.min(creatures.length, T.elements.length));
            // the extra card comes on top: it never takes the place of one of the pack's own
            assert.ok(cards.length - want.length <= 1);
            if (cards.length > want.length) { extras++; assert.equal(CARDS[cards.at(-1).id].kind, 'material'); }
        }
        assert.equal(extras > 0, !!T.packs[id].extra, `${id}: an extra card ${T.packs[id].extra ? 'now and then' : 'never'}`);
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
        for (let i = 0; i < 3000; i++) {
            for (const c of openPack('beginner', { seed: 11, packNo: i, serials: {}, now: 0 }).cards) {
                if (CARDS[c.id].kind !== 'creature' || CARDS[c.id].element !== 'fire') continue;      // the places the lynx can drop in
                total++;
                if (c.id === 'test_lynx') rare++;
            }
        }
        // the pack's odds for a Rare, shared with the other Rare fire creatures
        const mates = CARD_IDS.filter((id) => CARDS[id].kind === 'creature' && CARDS[id].element === 'fire' && CARDS[id].rarity === 'rare').length;
        const share = T.packs.beginner.odds.rare / 100 / mates;
        assert.ok(rare > 0 && Math.abs(rare / total - share) < 0.012, `rare share ${rare / total} vs ${share}`);
        assert.equal(unitOf(card).name, 'Test Lynx');
    } finally {
        delete CARDS.test_lynx;
        CARD_IDS.pop();
    }
});

test('a rarity with no card yet counts for nothing in a pack, and its first card comes out with no code change', () => {
    assert.deepEqual([T.rarities[RARITY.rare.order + 1].id, T.rarities[RARITY.rare.order + 2].id], ['superior', 'exotic'], 'Superior is the rarity after Rare, Exotic the one after that');
    assert.ok(RARITY.rare.valuePct < RARITY.superior.valuePct && RARITY.superior.valuePct < RARITY.exotic.valuePct && T.level.max.superior > T.level.max.rare);
    assert.ok(!CARD_IDS.some((id) => CARDS[id].rarity === 'exotic'), 'no card is Exotic');
    const odds = T.packs.advanced.odds;
    T.packs.advanced.odds = { ...odds, exotic: 2 };
    try {
        assert.deepEqual(packOdds('advanced'), [['uncommon', 60], ['rare', 30], ['superior', 10]], 'a share for a rarity without cards is left out');
        CARDS.test_drake = { ...CARDS.ember_fox, id: 'test_drake', name: 'Test Drake', rarity: 'exotic' };
        CARD_IDS.push('test_drake');
        const now = packOdds('advanced');
        assert.deepEqual(now.map(([r]) => r), ['uncommon', 'rare', 'superior', 'exotic']);
        assert.ok(Math.abs(now.reduce((sum, [, pct]) => sum + pct, 0) - 100) < 1e-9 && now[3][1] > 1 && now[3][1] < 3, `a very low chance: ${now[3][1].toFixed(2)}%`);
        let drakes = 0;
        let fire = 0;
        for (let i = 0; i < 6000; i++) {
            for (const c of openPack('advanced', { seed: 31, packNo: i, serials: {}, now: 0 }).cards) {
                if (CARDS[c.id].kind !== 'creature' || CARDS[c.id].element !== 'fire') continue;      // the drake is a fire creature
                fire++;
                if (c.id === 'test_drake') drakes++;
            }
            assert.ok(openPack('beginner', { seed: 31, packNo: i, serials: {}, now: 0 }).cards.every((c) => c.id !== 'test_drake'), 'a pack that does not name the rarity never holds it');
        }
        assert.ok(drakes > 0 && drakes / fire < 0.05, `${drakes} of ${fire} fire creatures were the Exotic one`);
        // and it is a card like any other: a value by its rarity, a level, and no limit until the tuning file gives its rarity one
        const card = mint('test_drake', makeRng(1), 1, 0);
        assert.equal(valueOf(card), Math.floor((rolledStats(card).damage * T.value.damage + rolledStats(card).health * T.value.health) * RARITY.exotic.valuePct / 100));
        assert.equal(xpCapOf(card), Infinity);
        assert.ok(Number.isFinite(xpCapOf(mint('inferno_ram', makeRng(1), 1, 0))) && xpCapOf(mint('inferno_ram', makeRng(1), 1, 0)) > xpCapOf(mint('sun_lion', makeRng(1), 1, 0)), 'a Superior card can be raised further than a Rare one');
    } finally {
        T.packs.advanced.odds = odds;
        if (CARDS.test_drake) { delete CARDS.test_drake; CARD_IDS.pop(); }
    }
    assert.deepEqual(packOdds('advanced').map(([r]) => r), ['uncommon', 'rare', 'superior']);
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
        assert.deepEqual(stageReward(n), { pack: T.rewards.trail[Math.min(7, Math.floor((n - 1) / 5))], ...(n % 5 === 0 ? { count: T.rewards.boss, extra: 'pack_of_packs' } : { count: T.rewards.stage }) });
        assert.ok(stageMult(n + 1) > stageMult(n));
        assert.ok(stageMult(n + 5) < stageMult(n) * 2 || n < 3, 'never doubles within a block after the first steps');
    }
    assert.ok([T.rewards.pack, ...T.rewards.trail].every((p) => T.packs[p]), 'rewards are paid in packs that exist');
    assert.deepEqual([1, 5, 6, 10, 11, 16, 21, 26, 31, 35, 36, 41, 500].map((n) => stageReward(n).pack),
        ['starter', 'starter', 'mutated', 'mutated', 'beginner', 'mutated_beginner', 'advanced', 'mutated_advanced', 'epic', 'epic', 'mutated_epic', 'mutated_epic', 'mutated_epic'], 'a better pack every ten stages: five plain, five mutated');
    T.rewards.trail.forEach((p, i) => { if (i % 2) assert.equal(T.packs[p].of, T.rewards.trail[i - 1], 'each plain pack is followed by its own mutated one'); });
    for (const k of [0, 1]) { const worth = T.rewards.trail.filter((_, i) => i % 2 === k).map(packCoins); assert.deepEqual(worth, [...worth].sort((a, b) => a - b), 'each worth more than the one ten stages before'); }
    assert.ok(T.rewards.boss > T.rewards.stage, 'a boss pays more than a plain stage');
    assert.deepEqual(dailyReward(), { pack: 'starter', count: T.rewards.daily });
    assert.ok(T.rewards.dailyByLevel.every(([, p]) => T.packs[p]), 'the Daily Hunt pays in packs that exist');
    const elder = stageEnemies(5).find((f) => f?.elder);
    const plain = wildUnit(elder.cardId, stageMult(5));
    assert.ok(elder.name.startsWith('Elder '));
    assert.ok(Math.abs(elder.maxHp - plain.maxHp * T.stage.bossHealthPct / 100) <= 2, 'an Elder has several creatures\' health');
    assert.ok(Math.abs(elder.dmg - plain.dmg * T.stage.bossDamagePct / 100) <= 1, 'each of its three hits is a little lighter');
    assert.equal(farmXp(1), Math.round(T.farm.xpBase + T.farm.xpPerStage));
    for (let n = 1; n < 300; n++) assert.ok(farmXp(n + 1) > farmXp(n), `stage ${n + 1} gives more XP a win than stage ${n}`);
    assert.equal(feedBonus(0), T.feed.bonusXp + Math.round(T.feed.farmWins * farmXp(0)));
    assert.ok(feedBonus(30) > feedBonus(3), 'a fed card is worth more the further you are');
    assert.deepEqual(dailyEnemies(1, '2026-12-02', 4), dailyEnemies(1, '2026-12-02', 4));
    assert.notDeepEqual(dailyEnemies(1, '2026-12-02', 4), dailyEnemies(1, '2026-12-03', 4));
});

test('rules text is written from the data and reads as sentences', () => {
    for (const id of CARD_IDS) {
        const def = CARDS[id];
        if (def.kind === 'material' || def.kind === 'fish' || def.kind === 'treasure') continue;      // nothing to say: it does nothing yet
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
    // the wordings the second set needed
    assert.equal(creatureText(CARDS.dusk_bat).ability.text, 'Hits one enemy for 130% damage and heals itself by that much.');
    assert.equal(creatureText(CARDS.timber_wolf).ability.text, 'Hits one enemy for 160% damage and heals itself by half of that.');
    assert.equal(creatureText(CARDS.abyss_shark).ability.text, 'Hits one enemy for 105% damage, twice, and heals itself by half of that.');
    assert.equal(creatureText(CARDS.ash_viper).passive.text, 'On a kill: its ability is ready 2 turns sooner.');
    assert.equal(creatureText(CARDS.storm_raven).passive.text, 'On a kill: heals itself for 25% of its health, and its ability is ready 1 turn sooner.');
    assert.equal(creatureText(CARDS.mammoth).passive.text, 'Takes 10% less damage. At battle start: enemies must target it for 2 turns.');
    assert.equal(creatureText(CARDS.flame_falcon).passive.text, 'When it falls: burns all enemies for 50% damage a turn, for 3 turns.');
    assert.equal(attachmentText(CARDS.torch), `+${CARDS.torch.stats.damage[0]} to ${CARDS.torch.stats.damage[1]} damage for its creature.`);
    assert.equal(elementLine('water'), 'Water: strong against Fire, weak against Earth.');
    for (const el of T.elements) assert.equal(T.beats[beatenBy(el)], el, 'beatenBy is the other direction of beats');
});

test('the list of what is new starts with the version being played, and stays short', async () => {
    const { VERSION } = await import('../js/data/version.js');
    const { CHANGELOG } = await import('../js/data/changelog.js');
    const { readFileSync } = await import('node:fs');
    // the newest entry is this version's middle number (0.24.x: 0.24.0); small updates have none
    const minor = (v) => v.split('.').slice(0, 2).join('.');
    assert.equal(minor(CHANGELOG[0].v), minor(VERSION), 'the newest entry is this version: add one with every new middle number');
    assert.equal(CHANGELOG[0].v.split('.')[2], '0', 'an entry is for a x.y.0 version');
    assert.ok(CHANGELOG.length >= 2 && CHANGELOG.length <= 6, 'the last updates, not all of them');
    const part = (v) => v.split('.').map(Number);
    for (let i = 0; i < CHANGELOG.length; i++) {
        const e = CHANGELOG[i];
        assert.match(e.v, /^\d+\.\d+\.\d+$/);
        assert.match(e.date, /^\d{4}-\d{2}-\d{2}$/);
        assert.ok(e.title.length > 3 && e.title.length <= 60 && e.notes.length >= 1 && e.notes.length <= 10, e.v);
        for (const note of e.notes) assert.ok(note.length > 10 && note.length <= 130 && note.endsWith('.'), `${e.v}: ${note}`);
        // (its main things drawn: a picture each from assets/news, 168 x 100; a name, a line or two, each short)
        for (const s of e.shows || []) {
            const png = readFileSync(new URL(`../assets/news/${s.pic}.png`, import.meta.url));
            assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [168, 100], `${e.v}: ${s.pic}`);
            assert.ok(s.name && s.lines.length >= 1 && s.lines.length <= 2 && s.lines.every((l) => l.length <= 50), `${e.v}: ${s.name}`);
            assert.ok(s.lv === undefined || Number.isInteger(s.lv), `${e.v}: ${s.name}`);
        }
        if (i) {
            const [a, b] = [part(CHANGELOG[i - 1].v), part(e.v)];
            assert.ok(a[0] > b[0] || (a[0] === b[0] && (a[1] > b[1] || (a[1] === b[1] && a[2] > b[2]))), `${CHANGELOG[i - 1].v} comes before ${e.v}: the newest first`);
            assert.ok(CHANGELOG[i - 1].date >= e.date);
        }
    }
});

test('a Mutated Pack is a Starter Pack whose three creatures are golden or rainbow, golden far more often', () => {
    const seen = { gold: 0, rainbow: 0 };
    for (let seed = 0; seed < 600; seed++) {
        const { cards } = openPack('mutated', { seed, packNo: 0, serials: {}, now: 0 });
        assert.equal(cards.length, 3);
        for (const card of cards) {
            assert.equal(CARDS[card.id].kind, 'creature');
            assert.ok(card.m in seen, `a variation the game knows (${card.m})`);
            seen[card.m]++;
        }
    }
    assert.deepEqual([T.packs.mutated.holds, T.packs.mutated.odds], [T.packs.starter.holds, T.packs.starter.odds]);
    assert.deepEqual([T.packs.mutated_beginner.holds, T.packs.mutated_beginner.odds, T.packs.mutated_beginner.mutation], [T.packs.beginner.holds, T.packs.beginner.odds, T.packs.mutated.mutation]);
    assert.deepEqual([T.packs.mutated_advanced.holds, T.packs.mutated_advanced.odds, T.packs.mutated_advanced.mutation, T.packs.mutated_advanced.extra], [T.packs.advanced.holds, T.packs.advanced.odds, T.packs.mutated.mutation, undefined], 'the Advanced Pack mutated, with no material on top, like the other mutated packs');
    for (let seed = 0; seed < 100; seed++) {
        const { cards } = openPack('mutated_advanced', { seed, packNo: 0, serials: {}, now: 0 });
        assert.ok(cards.length === 3 && cards.every((c) => c.m && ['uncommon', 'rare', 'superior'].includes(CARDS[c.id].rarity)), 'an Advanced Pack mutated: Uncommon and up, every card a variation');
    }
    assert.deepEqual([T.packs.mutated_epic.holds, T.packs.mutated_epic.odds, T.packs.mutated_epic.mutation, T.packs.mutated_epic.bonus], [T.packs.epic.holds, T.packs.epic.odds, T.packs.mutated.mutation, undefined], 'the Epic Pack mutated, with no pack on top');
    assert.equal(T.packs.mutated_advanced.up, 'mutated_epic', 'the peddler swaps three Mutated Advanced Packs for one');
    for (let seed = 0; seed < 100; seed++) {
        const { cards } = openPack('mutated_beginner', { seed, packNo: 0, serials: {}, now: 0 });
        assert.ok(cards.length === 3 && cards.every((c) => c.m && CARDS[c.id].rarity !== 'common'), 'a Beginner Pack mutated: no Common, every card a variation');
    }
    assert.ok(seen.rainbow > 120 && seen.gold > seen.rainbow * 3, JSON.stringify(seen));
    // the packs that are sold never hold one
    for (let seed = 0; seed < 200; seed++) {
        for (const id of ['starter', 'beginner', 'advanced']) assert.ok(openPack(id, { seed, packNo: 0, serials: {}, now: 0 }).cards.every((c) => c.m === undefined));
    }
});

test('a golden card has 1.25 times a plain card\'s stats and a rainbow card 1.5 times, at every level', () => {
    assert.deepEqual([T.mutations.gold.statPct, T.mutations.rainbow.statPct], [125, 150]);
    for (const xp of [0, totalXpFor(7)]) {
        const plain = { id: 'ember_fox', n: 1, q: { damage: 40, health: 70 }, xp, at: 0 };
        const base = rolledStats(plain);
        for (const [m, pct] of [['gold', 125], ['rainbow', 150]]) {
            const card = { ...plain, m };
            assert.deepEqual(rolledStats(card), { damage: exactStat('ember_fox', 'damage', 40, 1, pct), health: exactStat('ember_fox', 'health', 70, 1, pct) });
            assert.ok(rolledStats(card).damage >= Math.floor(base.damage * pct / 100));
            assert.ok(statsOf(card).damage > statsOf(plain).damage && statsOf(card).health > statsOf(plain).health);
            assert.ok(valueOf(card) > valueOf(plain), 'its value number says so too');
            assert.ok(unitOf(card).maxHp > unitOf(plain).maxHp && unitOf(card).dmg > unitOf(plain).dmg, 'and it fights with them');
            assert.equal(mutationOf(card).name, T.mutations[m].name);
        }
        assert.equal(mutationOf(plain), null);
        assert.equal(mutationOf({ ...plain, m: 'shiny' }), null, 'an unknown variation counts for nothing');
    }
});

test('a golden or rainbow card is numbered in a count of its own, apart from the plain cards and from each other', () => {
    assert.deepEqual([countOf('ember_fox'), countOf('ember_fox', null), countOf('ember_fox', 'gold'), countOf('ember_fox', 'rainbow')], ['ember_fox', 'ember_fox', 'ember_fox__gold', 'ember_fox__rainbow']);
    assert.deepEqual([uidOf({ id: 'ember_fox', n: 4 }), uidOf({ id: 'ember_fox', n: 4, m: 'gold' }), uidOf({ id: 'ember_fox', n: 4, m: 'rainbow' })], ['ember_fox#4', 'ember_fox__gold#4', 'ember_fox__rainbow#4']);
    // no count can be taken for another, and every one is a name the database takes (tools/supabase/schema.sql)
    const counts = CARD_IDS.flatMap((id) => [null, ...Object.keys(T.mutations)].map((m) => countOf(id, m)));
    assert.equal(new Set(counts).size, counts.length);
    for (const id of CARD_IDS) assert.ok(!id.includes('__'), `${id}: two underscores in a row are kept for variations`);
    for (const m of Object.keys(T.mutations)) assert.match(m, /^[a-z]+$/);
    for (const count of counts) assert.match(count, /^[a-z][a-z_]{1,40}$/, `${count} is a name the database takes`);
    // packs opened one after another: every count runs 1, 2, 3 by itself
    let serials = {};
    const got = {};
    for (let packNo = 0; packNo < 60; packNo++) {
        const pack = ['starter', 'mutated', 'mutated_beginner'][packNo % 3];
        const opened = openPack(pack, { seed: 9, packNo, serials, now: 0 });
        serials = opened.serials;
        for (const card of opened.cards) {
            const count = countOf(card.id, card.m);
            assert.equal(card.n, (got[count] || 0) + 1, `${count}: the next number of its own count`);
            got[count] = card.n;
        }
    }
    assert.deepEqual(serials, got);
    const designs = Object.keys(got).filter((count) => !count.includes('__'));
    assert.ok(designs.some((id) => got[`${id}__gold`] && got[`${id}__rainbow`]), 'some design came out plain, golden and rainbow');
    assert.ok(Object.keys(got).every((count) => CARDS[count.split('__')[0]]));
});

test('the stats before rounding: the whole stat is them rounded down, and a better quality is always more', () => {
    const lo = made('ember_fox', 99), hi = made('ember_fox', 100);
    for (const c of [lo, hi, { ...lo, xp: totalXpFor(9) }, { ...lo, m: 'gold' }]) {
        const x = exactStatsOf(c);
        assert.deepEqual(statsOf(c), Object.fromEntries(Object.entries(x).map(([k, v]) => [k, Math.floor(v + 1e-9)])));
    }
    for (const key of Object.keys(CARDS.ember_fox.base)) assert.ok(exactStatsOf(hi)[key] > exactStatsOf(lo)[key], `${key}: 100 beats 99 before rounding`);
    assert.deepEqual(bestExactOf(lo), exactStatsOf(hi));
});

test('the Materials Pack: three materials, each element as likely, nothing else', () => {
    assert.equal(packSize('materials'), 3);
    const seen = {};
    let serials = {};
    for (let no = 1; no <= 800; no++) {
        const out = openPack('materials', { seed: 9, packNo: no, serials, now: 0 });
        serials = out.serials;
        assert.equal(out.cards.length, 3);
        for (const c of out.cards) {
            assert.equal(CARDS[c.id].kind, 'material');
            assert.equal(CARDS[c.id].rarity, 'junk', 'no event material in it');
            seen[c.id] = (seen[c.id] || 0) + 1;
        }
    }
    assert.deepEqual(Object.keys(seen).sort(), ['charcoal', 'driftwood', 'feather', 'pebble']);
    for (const [id, n] of Object.entries(seen)) assert.ok(n > 2400 * 0.2 && n < 2400 * 0.3, `${id}: ${n} of 2400, near a quarter`);
});

test('a card picture is 48x36, or 128x96 from tools/art/hd/ (the bigger pictures), copied as it is', async () => {
    const { readFileSync, readdirSync } = await import('node:fs');
    const size = (file) => { const d = readFileSync(file); return [d.readUInt32BE(16), d.readUInt32BE(20)].join('x'); };
    const hd = readdirSync('tools/art/hd').filter((f) => f.endsWith('.png')).map((f) => f.slice(0, -4));
    assert.ok(hd.includes('golden_acorn') && hd.includes('golden_apple'));
    for (const id of CARD_IDS) {
        const want = hd.includes(id) ? '128x96' : '48x36';
        assert.equal(size(`assets/art/${id}.png`), want, id);
        if (hd.includes(id)) assert.ok(readFileSync(`assets/art/${id}.png`).equals(readFileSync(`tools/art/hd/${id}.png`)), `${id}: the game has its bigger picture`);
        assert.equal(size(`assets/sil/${id}.png`), '48x36', `${id}: its silhouette`);
    }
    for (const id of hd) assert.ok(CARDS[id], `tools/art/hd/${id}.png is a card's`);
});

test('a pack may turn into the one above it as it opens: about T.packUpPct in a hundred, its cards the better pack\'s', () => {
    T.packUpPct = PACK_UP;
    try {
    const N = 4000;
    let ups = 0;
    for (let i = 0; i < N; i++) {
        const a = openPack('starter', { seed: 9, packNo: i, serials: {}, now: 0 });
        if (!a.up) continue;
        ups++;
        assert.equal(a.up, 'beginner');
        assert.ok(a.cards.every((c) => ['basic', 'uncommon', 'rare', 'junk'].includes(CARDS[c.id].rarity)), 'the Beginner Pack\'s cards');
        assert.deepEqual(packCounts('starter', { seed: 9, packNo: i }), a.cards.map((c) => countOf(c.id, c.m)), 'the server plans the same numbers');
    }
    assert.ok(ups > N * T.packUpPct / 100 / 3 && ups < N * T.packUpPct / 100 * 3, `${ups} of ${N}`);
    for (let i = 0; i < 500; i++) {
        assert.equal(openPack('epic', { seed: 9, packNo: i, serials: {}, now: 0 }).up, undefined, 'none above the Epic Pack');
        assert.equal(openPack('pack_of_packs', { seed: 9, packNo: i, serials: {}, now: 0 }).up, undefined);
    }
    } finally { T.packUpPct = 0; }
});
