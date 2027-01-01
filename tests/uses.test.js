// What a card is used in and where it comes from (js/game/uses.js): known recipes and sources found, and the chances it
// tells played out with the game's own dice.
import test from 'node:test';
import assert from 'node:assert/strict';
import { usesOf, dropsOf, packFrom, drawnPct, rarityName, mealName } from '../js/game/uses.js';
import { CARDS, CARD_IDS } from '../js/data/cards.js';
import { T } from '../js/data/tuning.js';
import { makeRng, hashSeed } from '../js/game/rng.js';
import { rollShake, crackGeode, geodeCutOf, POOLS } from '../js/game/forage.js';
import { rollCatch, rodOf } from '../js/game/fishing.js';
import { damFind, chestOf } from '../js/game/river.js';
import { giftOf } from '../js/game/pets.js';
import { rollSmelt } from '../js/game/smithy.js';
import { expeditionLoot } from '../js/game/expeditions.js';
import { marketOffers } from '../js/game/night.js';
import { bossLoot } from '../js/game/forest.js';

const use = (id, at) => usesOf(id).filter((r) => r.at === at);
const drop = (id, at) => dropsOf(id).filter((r) => r.at === at);
const gives = (r) => r.gives.map((x) => x.card || x.item || x.meal || x.pack);

test('what a material goes into: the Forge, the upgrades, the River\'s works, the jeweler, the pet shop, the town', () => {
    // charcoal: the Elemental Totem with three others and coins; an upgrade try for fire things (and those of every element)
    const totem = use('charcoal', 'forge')[0];
    assert.deepEqual(gives(totem), ['elemental_totem']);
    assert.deepEqual(totem.with.map((x) => x.card || 'coins').sort(), ['coins', 'driftwood', 'feather', 'pebble']);
    for (const at of ['forge', 'anvil', 'magic']) assert.ok(usesOf('charcoal').some((r) => r.at === at && r.gives[0].elements?.includes('fire')), at);
    // (a common material fits a card of every element too: the Elemental Totem at the Forge; but the one blessing of every
    // element is the Yule Blessing, an event's, which takes Candy Canes only: no 'any' at the Magic shop)
    assert.deepEqual(['forge', 'anvil', 'magic'].map((at) => use('charcoal', at).some((r) => r.gives[0].elements?.includes('any'))), [true, true, false]);
    // candy canes: the six winter recipes, and two at the grindstone for an event piece
    assert.deepEqual(use('candy_cane', 'forge').filter((r) => !r.gives[0].gear).map((r) => [gives(r)[0], r.n]).sort(), [['frost_stag', 16], ['ginger_golem', 8], ['holly_robin', 10], ['peppermint_blade', 6], ['yule_blessing', 6], ['yule_boar', 12]]);
    assert.deepEqual(use('candy_cane', 'grind').map((r) => [r.n, r.gives[0].reroll]), [[2, 'event']]);
    // and a try at upgrading its event's cards, which take no other material
    assert.deepEqual(['forge', 'anvil', 'magic'].map((at) => use('candy_cane', at).filter((r) => r.gives[0].gear).map((r) => r.gives[0].gear)), [['equipment'], ['equipment'], ['blessing']]);
    // bark: dried into a log (five of it), the shed's first upgrade (ten), the town hall's order
    assert.deepEqual(use('bark', 'shed').map((r) => [r.n, gives(r)[0] || `up ${r.gives[0].up}`]), [[5, 'wood_log'], [10, 'up 1']]);
    // a Log: dried into Finewood or Hardwood (three of it); Finewood into Bog Oak
    assert.deepEqual(use('wood_log', 'shed').map((r) => [r.n, gives(r)[0]]), [[3, 'finewood'], [3, 'hardwood']]);
    assert.deepEqual(use('finewood', 'shed').map((r) => [r.n, gives(r)[0]]), [[3, 'bog_oak']]);
    assert.ok(use('bark', 'town.townhall').length === 1 && use('bark', 'town.townhall')[0].n > 0);
    // willow twigs: the campfire's skewers; gold nuggets: the grindstone (Superior), every piece of jewellery
    assert.ok(use('willow_twig', 'campfire').some((r) => gives(r)[0] === 'fish_skewer'));
    assert.deepEqual(use('gold_nugget', 'grind').map((r) => r.gives[0].reroll), ['superior']);
    // (the jewellery's gold: a Gold Ingot, nothing else)
    const gold = Object.keys(T.jeweler.jewels.ruby_ring.needs).find((x) => x.startsWith('gold'));
    assert.equal(gold, 'gold_ingot');
    assert.deepEqual(use(gold, 'jeweler').map((r) => gives(r)[0]).sort(), Object.keys(T.jeweler.jewels).sort());
    assert.deepEqual(use('quartz', 'jeweler').map((r) => gives(r)[0]), ['cut_quartz']);
    assert.ok(use('honeycomb', 'petfood').some((r) => gives(r)[0] === 'honey_treat'));
    // the Forge Charm: a better try at all three upgrades
    assert.deepEqual(usesOf(T.upgrade.charm).filter((r) => r.gives[0].charm).map((r) => r.at), ['forge', 'anvil', 'magic']);
});

test('what a creature, a fish and an equipment go into', () => {
    assert.deepEqual(usesOf('ember_fox').map((r) => r.at), ['magic', 'magic', 'museum', 'feed']);
    assert.deepEqual(usesOf('minnow').map((r) => r.at).filter((at) => !at.startsWith('merchant.')), ['petfood', 'fishshop', 'museum', 'wish', 'folk.marina']);
    assert.deepEqual(use('minnow', 'folk.marina')[0].n, [1, T.folk.ask.most], 'the sailor asks for some, when she does: more of a pile');
    assert.deepEqual(use('minnow', 'folk.marina')[0].gives.map((x) => Object.keys(x)[0]), ['least', 'pack', 'pack', 'gift'], 'her other things held least, a fishing or a materials pack, a gift');
    assert.ok(!use('minnow', 'folk.marina')[0].gives[0].least.includes('minnow') && dropsOf('minnow').some((r) => r.at === 'folk.marina'), 'paid for her other things');
    assert.equal(use('minnow', 'fishshop')[0].gives[0].coins, CARDS.minnow.price);
    assert.ok(use('dace', 'campfire').length && use('dace', 'hut').length, 'a River fish: the campfire and the old fisher');
    assert.ok(!use('minnow', 'campfire').length && !use('minnow', 'hut').length, 'a Lake fish: neither');
    const smelt = use('torch', 'furnace')[0];
    assert.ok(smelt.or && smelt.gives.every((x) => CARDS[x.card]?.kind === 'material'));
    // a treasure is not given to the museum, and a decoration nothing takes but the museum
    assert.ok(!usesOf('sunken_crown').some((r) => r.at === 'museum'));
});

test('where things come from: made, shaken, fished, found at the River, won, bought, packs', () => {
    assert.deepEqual(drop('elemental_totem', 'forge')[0].from.map((x) => x.card || 'coins').sort(), ['charcoal', 'coins', 'driftwood', 'feather', 'pebble']);
    assert.deepEqual(drop('cut_quartz', 'jeweler')[0].from[0], { card: 'quartz', n: 1 });
    assert.ok(drop('wood_log', 'shed').length === 2, 'from bark and from willow twigs');
    assert.ok(drop('charcoal', 'forest')[0].note.includes('Fire'));
    assert.ok(drop('bark', 'shake.tree')[0].pct > 0);
    assert.ok(drop('willow_twig', 'dam')[0].pct > 90 && drop('beaver_tooth', 'dam')[0].pct < 10);
    assert.ok(drop('minnow', 'fish.lake').length && !drop('minnow', 'fish.river').length);
    assert.ok(drop('dace', 'fish.river').length && drop('dace', 'otters').length);
    assert.equal(drop('candy_cane', 'event')[0].from[0].currency, 'Snowflakes');
    assert.ok(drop(T.upgrade.charm, 'track.fishing').length && drop(T.upgrade.charm, 'forest').length);
    assert.ok(drop('ember_fox', 'pack').some((r) => r.pack === 'starter'));
    assert.ok(drop('gold_nugget', 'furnace').length && drop('ruby', 'geode').length);
    assert.ok(drop('torch', 'trip').length, 'equipment: expeditions');
    // the packs, the likeliest first
    const p = drop('ember_fox', 'pack').map((r) => r.pct);
    assert.deepEqual(p, [...p].sort((a, b) => b - a));
});

test('where a pack comes from', () => {
    const at = (id) => packFrom(id).map((r) => r.at);
    assert.ok(at('starter').includes('start') && at('starter').includes('shop'));
    assert.deepEqual(at('lucky'), ['luck']);
    assert.ok(at('pack_of_packs').includes('cave') && at('pack_of_packs').includes('night'));
    assert.ok(packFrom('epic').some((r) => r.at === 'pack' && r.pack === 'pack_of_packs'));
    // every pack comes from somewhere
    assert.deepEqual(Object.keys(T.packs).filter((id) => !packFrom(id).length), []);
});

test('every row is whole: a place, cards that are there, chances between nothing and all', () => {
    const things = (list) => list.every((x) => (!x.card || CARDS[x.card]) && (!x.pack || T.packs[x.pack]) && (!x.item || T.items[x.item]));
    for (const id of CARD_IDS) {
        for (const r of usesOf(id)) assert.ok(r.place && r.at && (r.n > 0 || Array.isArray(r.n)) && things(r.with) && things(r.gives) && r.gives.length, `${id} ${JSON.stringify(r)}`);
        for (const r of dropsOf(id)) assert.ok(r.place && r.at && (r.pct == null || (r.pct > 0 && r.pct <= 100 && r.per)) && things(r.from || []), `${id} ${JSON.stringify(r)}`);
    }
    for (const id of Object.keys(T.packs)) for (const r of packFrom(id)) assert.ok(r.place && (r.pct == null || (r.pct > 0 && r.pct <= 100)), `${id} ${JSON.stringify(r)}`);
});

test('a pick of a few by weight, none twice: the chances add up to how many are picked', () => {
    const w = [5, 3, 2, 1], counts = [1, 2], cw = [1, 1];
    const all = w.reduce((n, _, i) => n + drawnPct(w, counts, cw, i), 0);
    assert.ok(Math.abs(all - 150) < 1e-9, all);
    assert.ok(Math.abs(drawnPct(w, [4], [1], 3) - 100) < 1e-9, 'all of them picked: each is');
    assert.ok(Math.abs(drawnPct(w, [1], [1], 0) - 100 * 5 / 11) < 1e-9);
});

// ---------------------------------------------------------------- the chances, played out
/** Whether what came (`got` of `n`) fits a chance (%) told: within five spreads. */
const fits = (pct, got, n, what) => {
    const p = pct / 100;
    assert.ok(Math.abs(got / n - p) <= 5 * Math.sqrt((p * (1 - p)) / n) + 1e-9, `${what}: ${pct.toFixed(3)}% told, ${((got / n) * 100).toFixed(3)}% came`);
};
const count = (n, roll) => { const had = {}; for (let i = 0; i < n; i++) for (const id of new Set([roll(i)].flat(2).filter(Boolean))) had[id] = (had[id] || 0) + 1; return had; };
const check = (at, had, n, ids = CARD_IDS) => {
    for (const id of ids) {
        const r = drop(id, at)[0];
        if (r || had[id]) fits(r?.pct || 0, had[id] || 0, n, `${at} ${id}`);
    }
};

test('shaking trees, bushes and stones, and cracking a geode, give what the rows tell', () => {
    const N = 60000;
    for (const kind of ['tree', 'bush', 'rock']) check(`shake.${kind}`, count(N, (i) => rollShake(7, `s${kind}`, i, kind)?.id), N, POOLS[kind === 'rock' ? 'rock' : kind].junk.concat(...['uncommon', 'rare', 'epic'].map((t) => POOLS[kind][t])));
    check('geode', count(N, (i) => crackGeode(11, i).id), N);
    const small = geodeCutOf('small_geode');
    check('geode.small', count(N, (i) => crackGeode(11, i, small.odds, small.id).id), N);
});

test('a cast at the Lake and at the River, and the otters\' basket, give what the rows tell', () => {
    const N = 60000, M = T.fishing.river.mastery;
    check('fish.lake', count(N, (i) => rollCatch(3, i, 1).id), N);
    check('fish.river', count(N, (i) => rollCatch(3, i, M, false, 1, 1, { water: 'river' }).id), N);
    check('otters', count(N, (i) => rollCatch(5, i, M, true, rodOf({}).rare, 1, { water: 'river', otter: true }).id), N);
});

test('the River\'s dam and chest, a pet\'s gift and the furnace give what the rows tell (the old fisher gives no finds since his board, 0.48.28)', () => {
    const N = 40000;
    check('dam', count(N, (i) => damFind(9, i)), N, ['willow_twig', 'beaver_tooth']);
    check('chest', count(N, (i) => chestOf(9, i).find), N);
    // a pet: the meal its row names
    for (const id of ['bark', 'gold_nugget', 'ruby']) {
        const r = drop(id, 'pet')[0], meal = T.pets.meals.find((m) => r.note === `fed ${mealName(m).toLowerCase()}`);
        const had = count(N, (i) => giftOf(makeRng(hashSeed(2, 'pat', i)).next, meal).material);
        fits(r.pct, had[id] || 0, N, `pet ${meal} ${id}`);
    }
    // the furnace: one material's draw, of gear of the rarity its row names
    for (const id of ['gold_nugget', 'coal', 'ruby']) {
        const r = drop(id, 'furnace')[0], rarity = Object.keys(T.smithy.smelt.odds).find((k) => r.note === `${rarityName(k)} gear`);
        fits(r.pct, count(N, (i) => rollSmelt(makeRng(hashSeed(4, i)), rarity, 0))[id] || 0, N, `furnace ${rarity} ${id}`);
    }
});

test('an expedition, the night market and the Forest boss give what the rows tell', () => {
    const N = 40000, tiers = T.expedition.tiers.map((t) => t.id);
    for (const id of ['torch', 'hearth_blessing']) {
        const r = drop(id, 'trip')[0], el = CARDS[id].element;
        const at = (tier) => count(N, (i) => expeditionLoot({ seed: 6, no: i, tier, elements: [el], serials: {}, now: 0 }).cards[0].id)[id] || 0;
        // (a Common likeliest on the shortest, a rarer one on the longest)
        const [a, b] = [at(tiers[0]), at(tiers.at(-1))];
        fits(r.low, Math.min(a, b), N, `${id}, the least`);
        fits(r.pct, Math.max(a, b), N, `${id}, the most`);
    }
    const nights = count(N, (i) => marketOffers(`n${i}`).flatMap((o) => [o.pack, o.card]));
    fits(packFrom('pack_of_packs').find((r) => r.at === 'night').pct, nights.pack_of_packs || 0, N, 'night market pack');
    const ruby = drop('ruby', 'night')[0];
    fits(ruby.pct, nights.ruby || 0, N, 'night market ruby');
    const boss = { id: 'b' }, won = count(N, (i) => [bossLoot({ save: { seed: 8 }, boss, attempt: i, serials: {}, now: 0 }).cards.map((c) => c.id), bossLoot({ save: { seed: 8 }, boss, attempt: i, serials: {}, now: 0 }).pack]);
    fits(drop('charcoal', 'boss')[0].pct, won.charcoal || 0, N, 'boss charcoal');
    fits(packFrom(T.forest.boss.rarer).find((r) => r.at === 'boss').pct, won[T.forest.boss.rarer] || 0, N, 'boss rarer pack');
});

test('the Mountains: the smelter, the mine\'s rock, the crystal veins, the tool shed, the orders, the cart', () => {
    // copper ore: five an ingot at the smelter, the Tinker's order, the cart; it comes of a copper rock (at least one, always)
    assert.deepEqual(use('copper_ore', 'smelter').map((r) => [r.n, gives(r)[0]]), [[5, 'copper_ingot']]);
    assert.ok(use('copper_ore', 'orders').some((r) => r.place === 'Tinker'));
    assert.ok(use('copper_ore', 'cart')[0].gives[0].coins > 0);
    assert.deepEqual(drop('copper_ore', 'mine').map((r) => [r.note, Math.round(r.pct)]), [['Copper', 100]]);
    // ingots: made at the smelter; an iron one goes into supports and rails at the tool shed, and the Fortune Stone's first step
    assert.deepEqual(drop('iron_ingot', 'smelter')[0].from.map((x) => x.card).sort(), ['coal', 'iron_ore']);
    assert.deepEqual(use('iron_ingot', 'toolshed').map((r) => r.gives[0].kit || r.gives[0].card).sort(), ['fortune_stone', 'rail', 'support']);
    // quartz: a crystal vein's, always; amethyst a tenth of them; a gem one of the gems of a gem rock
    assert.equal(Math.round(drop('quartz', 'vein')[0].pct), 100);
    assert.equal(Math.round(drop('amethyst', 'vein')[0].pct), 10);
    const gemRock = drop(T.forage.gems[0], 'mine').find((r) => r.note === 'Gems');
    assert.ok(Math.abs(gemRock.pct - 100 / T.forage.gems.length) < 1e-9);
    // the mine's chests and the orders give packs
    assert.ok(packFrom('materials').some((r) => r.at === 'mine' && r.note === 'A chest'));
    assert.ok(packFrom('materials').some((r) => r.at === 'orders'));
});

test('a townsperson\'s request and an order pay a gift, not a Starter Pack; the gifts give what the rows tell (bug hunt 6)', async () => {
    const { drawBonus } = await import('../js/game/bonus.js');
    const { playerXpFor } = await import('../js/game/player.js');
    for (const r of usesOf('coal').filter((x) => x.at.startsWith('folk.') || x.at === 'orders')) {
        // (a request's packs: those of the kinds of the person's things, T.folk.ask.packs; an order's: none)
        const kinds = r.at === 'orders' ? [] : Object.values(T.folk.ask.packs).flatMap((rows) => rows.map(([, p]) => p));
        assert.ok(r.gives.some((x) => x.gift) && r.gives.every((x) => !x.pack || kinds.includes(x.pack)) && !r.gives.some((x) => x.pack === 'starter'), JSON.stringify(r));
    }
    // a player of level 18, nothing of the Copper Pickaxe held yet: coal, copper, tin, small geodes, its ingot and its log
    const save = { seed: 3, player: { xp: playerXpFor(18) }, stacks: {} };
    const N = 40000, had = count(N, (i) => Object.keys(drawBonus(save, makeRng(hashSeed('gift', i)), { pack: 'beginner', level: 18 }).cards || {}));
    const row = (id, note) => drop(id, 'gift').find((r) => !note || r.note === note);
    for (const id of ['coal', 'copper_ore', 'tin_ore', 'small_geode']) fits(row(id).pct, had[id] || 0, N, `gift ${id}`);
    for (const id of ['copper_ingot', 'wood_log']) fits(row(id, 'Copper Pickaxe next, player level 16+').pct, had[id] || 0, N, `gift ${id}`);
    assert.ok(!had.iron_ore && row('iron_ore').note.endsWith('player level 20–33'), row('iron_ore').note);
    assert.deepEqual(packFrom('beginner').filter((r) => r.at === 'folk.gift').map((r) => [r.note, Math.round(r.low), Math.round(r.pct)]), [['levels 10 to 19', 17, 50]]);
    // (an order's pack: a gift of the pack kind, the first below its Mining level, then one by its weight)
    const O = T.mining.orders, w = Object.values(O.pack).reduce((a, b) => a + b, 0), first = Object.keys(O.pack)[0];
    const pack = (100 * T.bonus.weights.pack) / Object.values(T.bonus.weights).reduce((a, b) => a + b, 0);
    assert.deepEqual(packFrom(first).filter((r) => r.at === 'orders').map((r) => r.pct.toFixed(6)), [pack, (pack * O.pack[first]) / w].map((p) => p.toFixed(6)));
});
