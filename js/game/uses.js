// What each card is used for, and where it comes from. Nothing here is a list kept by hand: it is all walked out of the
// game's numbers (T: js/data/tuning.js and js/data/tuning/*.js) and its own rules (js/game/*), so a new recipe, pack,
// trade or place turns up by itself. Pure: no page and no pictures (the owner's stats page draws it: admin/flows.js;
// the game's own page could too).
//
//   usesOf(id)    every place that takes the card in: [{ at, place, n, with, gives, note, or }]
//                   at: the place's key (its picture is the page's business), place: its name, n: how many of the card it
//                   takes (a [least, most] pair when it is either), with: what else goes in, gives: what comes out (`or`:
//                   one of them). A `with` or `gives` thing is one of { card, n } { fish: rarity, water, n } (any fish of it)
//                   { mat: tier, n } (any found material of it) { pack, n } { item, n } { meal, n } { bait, n } { coins }
//                   { dust } { xp } { flakes, currency } { up, of } (a place's upgrade) { gear, elements } (an upgrade try)
//                   { rod } (a fishing rod: T.fishing.rods) { part } (a rod part of the fish run: T.fishing.river.parts)
//                   { charm, gear } { kit } (a tool shed supply) { reroll: rarity } { star: every } { mystery } { finds: n }
//                   { gift } (a job's gift: js/game/bonus.js; what gives each card lists them) { least: [card ids] } (some of
//                   those, the ones the player holds least of: a townsperson's request) (`more`: at least that; `each`: a piece)
//   dropsOf(id)   every source that gives it: [{ at, place, pct, low, per, from, note, pack }]
//                   pct: in how many of a hundred `per` (a pack, a shake, a cast...) it comes, where that can be told
//                   (low: the least of a span); from: what it takes (a recipe, a trade's price); pack: the pack, for a pack's row
//   packFrom(id)  every source of a pack, in the same shape
//
// The chances are of the plain case: by day, no Luck, no treasure, pet or bait bonus, fishing by hand at the level the
// water opens (the Lake 1, the River T.fishing.river.mastery), an even Forest fight. tests/uses.test.js plays the
// game's own dice to check them.
import { T, RARITY } from '../data/tuning.js';
import { CARDS, CARD_IDS } from '../data/cards.js';
import { isStack, statKeys } from './cards.js';
import { POOLS, TREASURES_OF, TIERS, geodeCutOf } from './forage.js';
import { fishOdds, poolOdds, fishOf, RUN_CREATURES, WATER_CREATURES } from './fishing.js';
import { oddsOf as tripOdds } from './expeditions.js';
import { smeltOdds } from './smithy.js';
import { poolOf as tradesOf, MERCHANT_KINDS, MATS_OF, packCoins } from './merchant.js';
import { PACK_OF_PACKS_POOL, packPool } from './packs.js';
import { fallingPct, materialOf, MATERIALS, nightPack, nightPackOdds } from './forest.js';
import { adventOdds } from './advent.js';
import { mutatedOf } from './stages.js';
import { luckPrize } from './luck.js';
import { inBand, ownInBand } from './prizes.js';
import { wingOf, thingRarity, giftPay } from './museum.js';
import { townOrder, piecePay, pointsOf } from './town.js';
import { dustOf } from './magic.js';
import { upgradeMaterial } from './ops.js';
import { orderAt, scrapPrice } from './minework.js';
import { MINE_TREASURES } from './minetreasure.js';
import { FOLK, person, askTop, askKind } from './folk.js';
import { BOOTS, bootsIn } from './boots.js';
import { RELICS, relicIn } from './relics.js';
import { SHARD, STONE, shardInOf } from './fortune.js';
import { pickOdds, relicChance } from './giantrelics.js';
import { bonusKinds, partFrom, rowsAt } from './bonus.js';
import { PICK_IDS, pickBefore, pickPrice } from './pickaxes.js';
import { playerXpFor, unlockLevel } from './player.js';

const sum = (list) => list.reduce((a, b) => a + b, 0);
/** A value of [[key, value]] pairs (0 when not there). */
const of = (pairs, key) => pairs.find(([k]) => k === key)?.[1] || 0;
/** How likely (%) a job's gift (js/game/bonus.js) is of a kind at a player level, in the plain case: each kind open to the
 *  player as likely as its weight of theirs, `next` the pickaxe still to make (the Copper one: a Wooden one held). */
const giftPct = (kind, level, next = PICK_IDS[1]) => {
    const kinds = bonusKinds({ player: { xp: playerXpFor(level) }, stacks: {}, mining: { pick: pickBefore(next) } }, { level });
    return (100 * of(kinds, kind)) / sum(kinds.map(([, w]) => w));
};
/** The player levels after which the gifts' chances change no more (the last row's, the last kind's to open). */
const giftTop = () => Math.max(...T.bonus.ores.map(([lv]) => lv), ...T.bonus.geodes.map(([lv]) => lv), ...T.rewards.dailyByLevel.map(([lv]) => lv), unlockLevel('mountains'), unlockLevel('magic'));
/** Of a span of player levels [lo, hi] (hi null: on), the least and the most of `pct(level)` (0: never in it). */
function spanPcts(lo, hi, pct) {
    const all = [];
    for (let lv = Math.max(1, lo); lv <= Math.min(hi ?? Infinity, Math.max(lo, giftTop())); lv++) all.push(pct(lv));
    return { low: Math.min(...all), pct: Math.max(...all) };
}
/** A rarity's name; the materials' first tier is Common (as js/game/forage.js tierName). */
export const rarityName = (r) => (r === 'junk' ? 'Common' : RARITY[r]?.name || r);
/** A pet meal's name ('honey_treat': 'Honey treat'; the shop's sacks: 'Pet food'), as the pet shop writes them. */
export const mealName = (meal) => (meal === 'plain' ? 'Pet food' : meal.replace(/_/g, ' ').replace(/^./, (c) => c.toUpperCase()));
const fishIds = (rarity, water = null) => CARD_IDS.filter((x) => CARDS[x].kind === 'fish' && CARDS[x].rarity === rarity && (!water || (CARDS[x].water || 'lake') === water));
/** A recipe's other cards: [{ card, n }], all of `needs` but `but`. */
const others = (needs, but = null) => Object.entries(needs || {}).filter(([x]) => x !== but).map(([card, n]) => ({ card, n }));
/** What a merchant's trade takes or gives, as `with` / `gives` things (js/game/merchant.js poolOf). */
const giveOf = (g) => [...(g.coins ? [{ coins: g.coins }] : []), ...(g.fish ? [{ fish: g.fish[0], n: g.fish[1] }] : []), ...(g.mat ? [{ mat: g.mat[0], n: g.mat[1] }] : []), ...(g.packs ? [{ pack: g.packs[0], n: g.packs[1] }] : [])];
/** The mine's rock kinds by name (as the wiki's Mining tab, js/ui/screens/library.js). */
const ROCK = { dirt: 'Dirt', stone: 'Stone', hard: 'Hard rock', coal: 'Coal', copper: 'Copper', tin: 'Tin', iron: 'Iron', gold: 'Gold', quartz: 'Quartz', obsidian: 'Obsidian', gem: 'Gems', geode: 'A geode', fossil: 'A fossil', chest: 'A chest', crystal: 'Crystals', bigchest: 'A boosted chest',
    // (the floor below's own ores, and the first floor's way down: js/game/mine.js)
    anthracite: 'Anthracite, floor 2', silver: 'Silver, floor 2', fluorite: 'Fluorite, floor 2', mithril: 'Mithril, floor 2', gate: 'The way down',
    // (each floor further down's own ore and rare gem)
    cobalt: 'Cobalt, floor 3', moonstone: 'Moonstone, floor 3', platinum: 'Platinum, floor 4', adamantite: 'Adamantite, floor 4',
    orichalcum: 'Orichalcum, floor 5', sunstone: 'Sunstone, floor 5', starmetal: 'Starmetal, floor 6', void: 'Void Crystal, floor 6' };
/** A loot list's cards (js/game/mine.js rollLoot: each line rolled on its own; `gem` one of the gems, `soil` one of
 *  T.mining.soil by weight): { id: in how many of a hundred at least one comes }. */
function lootPcts(list) {
    const miss = {};
    const soil = Object.values(T.mining.soil).reduce((a, b) => a + b, 0);
    for (const [id, pct] of list || []) {
        if (id === 'coins' || id.startsWith('pack:')) continue;
        const shares = id === 'gem' ? T.forage.gems.map((g) => [g, 1 / T.forage.gems.length])
            : id === 'soil' ? Object.entries(T.mining.soil).map(([x, w]) => [x, w / soil]) : [[id, 1]];
        for (const [x, k] of shares) miss[x] = (miss[x] ?? 1) * (1 - pct / 100 * k);
    }
    return Object.fromEntries(Object.entries(miss).map(([x, m]) => [x, 100 * (1 - m)]));
}
const getOf = (g) => (g.pack ? { pack: g.pack, n: 1 } : g.item ? { item: g.item, n: 1 } : g.card ? { card: g.card, n: 1 } : g.mat ? { mat: g.mat, n: 1 } : g.bait ? { bait: g.bait[0], n: g.bait[1] } : g.mystery ? { mystery: true } : { coins: g.coins });

// ---------------------------------------------------------------- chances
/**
 * In how many of a hundred such packs a design is (at least once), by the pack's own rules (js/game/packs.js
 * rollDesigns): its kind's slots, the design's tier among those the pool has, the extra card. (Not the pack turning
 * into the one above it, T.packUpPct: that pack's own chance counts then; packFrom names it.)
 */
export function packChance(packId, id) {
    const pack = T.packs[packId], d = CARDS[id];
    // (a pack of any kind, the Lucky Pack: each of its cards is of this kind in `share` of them)
    const n = pack.holds?.any ? pack.holds.any : pack.holds?.[d.kind] || 0;
    const share = pack.holds?.any ? (pack.any?.[d.kind] || 0) / sum(Object.values(pack.any || {})) : 1;
    let miss = 1;
    // (the designs it can hold: js/game/packs.js packPool)
    const pool = n && share ? packPool(pack, d.kind, d.kind === 'creature' ? d.element : null) : [];
    if (pool.includes(id)) {
        const tiers = Object.keys(pack.odds).filter((r) => pack.odds[r] > 0 && pool.some((x) => CARDS[x].rarity === r));
        const p = ((pack.odds[d.rarity] || 0) / sum(tiers.map((r) => pack.odds[r]))) / pool.filter((x) => CARDS[x].rarity === d.rarity).length;
        // creatures: each slot another element (a pack has no more slots than there are elements); the others: every slot alike
        miss = d.kind === 'creature' ? 1 - (n * share / T.elements.length) * p : (1 - share * p) ** n;
    }
    if (pack.extra?.rarity === d.rarity && !d.wild && !d.run) miss *= 1 - pack.extra.pct / 100 / CARD_IDS.filter((x) => CARDS[x].rarity === d.rarity && !CARDS[x].wild && !CARDS[x].run).length;
    return (1 - miss) * 100;
}

/** Each tier's share (%) as js/game/forage.js rollTier draws it: the rarest first, so a tier gets no more than is left;
 *  what is left at the end is nothing, or goes to `rest` (rollWater's junk). */
function tierPcts(odds, rest = null) {
    const out = {};
    let left = 100;
    for (const t of [...TIERS].reverse()) { out[t] = Math.max(0, Math.min(odds[t] || 0, left)); left -= out[t]; }
    if (rest) out[rest] += left;
    return out;
}

/** Each tier's share (%) of a find fished up at a water's pool ('water': the Lake's, 'river'), as js/game/forage.js
 *  rollWater draws it: what is left over, or a tier with none, is its commonest. */
function waterTiers(pool) {
    const tp = tierPcts(T.forage.water, 'junk');
    for (const t of TIERS) if (t !== 'junk' && !POOLS[pool][t].length) { tp.junk += tp[t]; tp[t] = 0; }
    return tp;
}

/**
 * In how many of a hundred draws the `target`-th thing is among those picked: `n` picked by `weights`, none twice
 * (rng.weighted on what is left, as js/game/night.js marketOffers does), `n` itself one of `counts` by `countWeights`.
 */
export function drawnPct(weights, counts, countWeights, target) {
    const memo = new Map();
    const comes = (gone, left) => {                // the chance it comes in `left` more picks, the `gone` ones out
        if (!left) return 0;
        const key = gone * 64 + left;
        if (memo.has(key)) return memo.get(key);
        const all = sum(weights.filter((_, i) => !(gone & (1 << i))));
        let p = 0;
        weights.forEach((w, i) => {
            if (gone & (1 << i) || !w) return;
            p += i === target ? w / all : (w / all) * comes(gone | (1 << i), left - 1);
        });
        memo.set(key, p);
        return p;
    };
    const total = sum(countWeights);
    return 100 * sum(counts.map((n, k) => (countWeights[k] / total) * comes(0, n)));
}

// ---------------------------------------------------------------- what takes it in
const UPGRADES = [['forge', 'Forge', 'equipment'], ['anvil', 'Anvil', 'equipment'], ['magic', 'Magic shop', 'blessing']];

function walkUses() {
    const out = {};
    const add = (id, row) => { if (CARDS[id]) (out[id] ||= []).push({ with: [], gives: [], note: '', ...row }); };
    const RV = T.fishing.river;

    // the Forge's recipes
    for (const r of Object.values(T.recipes)) for (const [id, n] of Object.entries(r.needs)) {
        add(id, { at: 'forge', place: 'Forge', n, with: [...others(r.needs, id), ...(r.coins ? [{ coins: r.coins }] : [])], gives: [{ card: r.makes, n: 1 }], note: r.event ? `${T.event[r.event]?.name || r.event} only` : '' });
    }
    // an upgrade try takes a material of the item's element (any of them for one of every element: js/game/ops.js
    // upgradeMaterial): at the Forge and the anvil for equipment, at the Magic shop for blessings; a Forge Charm on top is a better chance
    // (an element only where a card of that kind and element takes such a material: an event's card takes its own, below;
    // the one blessing of every element, the Yule Blessing, is an event's)
    const els = [...T.elements, 'any'];
    const kindEls = (gear) => els.filter((e) => CARD_IDS.some((c) => CARDS[c].kind === gear && CARDS[c].element === e && CARDS[c].rarity !== 'event'));
    const gearEls = Object.fromEntries(UPGRADES.map(([, , gear]) => [gear, kindEls(gear)]));
    for (const id of CARD_IDS) {
        if (CARDS[id].kind !== 'material') continue;
        const fits = els.filter((e) => upgradeMaterial({ stacks: { [id]: 1 } }, e)?.id === id);
        for (const [at, place, gear] of UPGRADES) {
            const el = fits.filter((e) => gearEls[gear].includes(e));
            if (el.length) add(id, { at, place, n: 1, gives: [{ gear, elements: el }], note: 'a try' });
        }
    }
    // (an event's material: a try for its event's own cards, which take no other: js/game/cards.js upgradeCost)
    for (const id of CARD_IDS) {
        if (CARDS[id].kind !== 'material' || CARDS[id].rarity !== 'event') continue;
        const kinds = new Set(CARD_IDS.filter((c) => CARDS[c].rarity === 'event' && CARDS[c].edition === CARDS[id].edition).map((c) => CARDS[c].kind));
        for (const [at, place, gear] of UPGRADES) if (kinds.has(gear)) add(id, { at, place, n: 1, gives: [{ gear, elements: [] }], note: 'a try, its event\'s cards' });
    }
    for (const [at, place, gear] of UPGRADES) add(T.upgrade.charm, { at, place, n: 1, gives: [{ charm: T.upgrade.charmPct, gear }], note: 'a try' });
    // the blacksmith: the grindstone rolls an equipment again for coins and a material by its rarity; the furnace melts one down
    const RR = T.smithy.reroll;
    for (const [rarity, needs] of Object.entries(RR.needs)) for (const [id, n] of Object.entries(needs)) {
        add(id, { at: 'grind', place: 'Grindstone', n, with: [...others(needs, id), { coins: RR.coins[rarity] ?? RR.coins.event }], gives: [{ reroll: rarity }] });
    }
    const S = T.smithy.smelt;
    for (const id of CARD_IDS) if (CARDS[id].kind === 'equipment') {
        add(id, { at: 'furnace', place: 'Furnace', n: 1, gives: smeltOdds(CARDS[id].rarity).flatMap((o) => o.ids).map((card) => ({ card })), or: true, note: `${S.base} to ${S.base + S.rounds} of them` });
    }
    // the River's drying shed and campfire, and their upgrades
    for (const [wood, d] of Object.entries(RV.shed.dry)) add(d.from || wood, { at: 'shed', place: 'Drying shed', n: d.n, gives: [{ card: d.to, n: 1 }], note: d.up ? `after upgrade ${d.up}` : '' });
    const ups = (list, at, place) => list.forEach((up, i) => { for (const [id, n] of Object.entries(up)) add(id, { at, place, n, with: others(up, id), gives: [{ up: i + 1, of: at }] }); });
    ups(RV.shed.ups, 'shed', 'Drying shed');
    for (const [dish, c] of Object.entries(RV.cook)) {
        const note = c.up ? `after upgrade ${c.up}` : '';
        for (const [id, n] of Object.entries(c.needs)) add(id, { at: 'campfire', place: 'Campfire', n, with: [{ fish: c.fish[0], water: 'river', n: c.fish[1] }, ...others(c.needs, id)], gives: [{ item: dish, n: 1 }], note });
        for (const id of fishIds(c.fish[0], 'river')) add(id, { at: 'campfire', place: 'Campfire', n: c.fish[1], with: others(c.needs), gives: [{ item: dish, n: 1 }], note: `any ${rarityName(c.fish[0])} River fish${note ? `, ${note}` : ''}` });
    }
    ups(RV.cookUps, 'campfire', 'Campfire');
    // the rod workshop at the mill: a rod made of the one before (used up), its parts, any fish of a rarity and its cards
    for (const [rod, r] of Object.entries(T.fishing.rods)) {
        if (!r.built || (!r.fish && !r.needs)) continue;
        const rest = [...(r.from ? [{ rod: r.from, n: 1 }] : []), ...(r.parts || []).map((part) => ({ part, n: 1 })), { coins: r.price }];
        const note = `fishing level ${r.mastery}`;
        for (const [id, n] of Object.entries(r.needs || {})) add(id, { at: 'workshop', place: 'Rod workshop', n, with: [...(r.fish ? [{ fish: r.fish[0], n: r.fish[1] }] : []), ...others(r.needs, id), ...rest], gives: [{ rod, n: 1 }], note });
        if (r.fish) for (const id of fishIds(r.fish[0])) add(id, { at: 'workshop', place: 'Rod workshop', n: r.fish[1], with: [...others(r.needs), ...rest], gives: [{ rod, n: 1 }], note: `any ${rarityName(r.fish[0])} fish, ${note}` });
    }
    // pet food, at the pet shop's table (fish of a rarity from any water)
    for (const [meal, f] of Object.entries(T.pets.food)) {
        for (const [id, n] of Object.entries(f.needs)) add(id, { at: 'petfood', place: 'Pet shop', n, with: [{ fish: f.fish[0], n: f.fish[1] }, ...others(f.needs, id)], gives: [{ meal, n: f.makes }] });
        for (const id of fishIds(f.fish[0])) add(id, { at: 'petfood', place: 'Pet shop', n: f.fish[1], with: others(f.needs), gives: [{ meal, n: f.makes }], note: `any ${rarityName(f.fish[0])} fish` });
    }
    // the jeweler: a gem polished, jewellery made
    for (const [cut, p] of Object.entries(T.jeweler.polish)) add(p.from, { at: 'jeweler', place: 'Jeweler', n: 1, with: [{ coins: p.coins }], gives: [{ card: cut, n: 1 }] });
    for (const [jewel, j] of Object.entries(T.jeweler.jewels)) for (const [id, n] of Object.entries(j.needs)) {
        add(id, { at: 'jeweler', place: 'Jeweler', n, with: [...others(j.needs, id), { coins: j.coins }], gives: [{ card: jewel, n: 1 }] });
    }
    // the town's projects: one order each since 0.48.36 (js/game/town.js townOrder: a material of each row)
    for (const p of T.town.projects) {
        const order = townOrder(p.id);
        for (const r of order.rows) add(r.id, { at: `town.${order.project}`, place: order.name, n: r.need, gives: [{ coins: piecePay(r.id), each: true }], note: `${pointsOf(r.id)} pt${pointsOf(r.id) === 1 ? '' : 's'} each` });
    }
    // the museum: one of everything given for good (more coins the more were given), and the visitors' finds of the day
    const pay = giftPay(1), W = T.museum.wish;
    for (const id of CARD_IDS) {
        if (!wingOf(id)) continue;
        add(id, { at: 'museum', place: 'Museum', n: 1, gives: [{ coins: pay.coins, more: true }, { dust: pay.dust, more: true }], note: 'once' });
        if (isStack(id) && W.rarities.includes(thingRarity(id))) add(id, { at: 'wish', place: 'Museum visitor', n: 1, gives: [{ coins: W.coins }, { dust: W.dust }], note: 'when wanted' });
    }
    // the townsfolk who ask for it, some days (the more held, the likelier and the more: js/game/folk.js askOf): some of
    // their other things, those the player holds least of, worth as much; packs of their kind worth about half (the first
    // of each kind's: T.folk.ask.packs), player XP by the player's level and a gift (till 0.48.56 its worth in coins)
    for (const who of FOLK) {
        const mine = (person(who).asks || []).filter((id) => CARDS[id] && T.folk.ask.count[CARDS[id].rarity]);
        for (const id of mine) {
            const others = mine.filter((x) => x !== id);
            const packs = [...new Set(others.map((x) => T.folk.ask.packs[askKind(x)]?.[0]?.[1]).filter((p) => T.packs[p]))];
            add(id, { at: `folk.${who}`, place: `${person(who).name}, ${person(who).job.toLowerCase()}`, n: [1, T.folk.ask.most], gives: [{ least: others }, ...packs.map((pack) => ({ pack })), { gift: true }],
                note: `when asked: up to ${askTop(id, 0)}, or ${T.folk.ask.share}% of those held` });
        }
    }
    // the travelling merchants: fish or found materials of a tier for what they trade (trades alike but for which
    // thing to use or bait they give are one row)
    for (const kind of MERCHANT_KINDS) {
        const rows = new Map();
        for (const t of tradesOf(kind)) for (const k of ['fish', 'mat']) {
            if (!t.give[k]) continue;
            const [tier, n] = t.give[k], got = getOf(t.get), withs = t.give.coins ? [{ coins: t.give.coins }] : [];
            const key = `${k}|${tier}|${n}|${t.give.coins || 0}|${got.item || got.bait ? Object.keys(t.get)[0] : t.id}`;
            if (rows.has(key)) { const { row } = rows.get(key); row.gives.push(got); row.or = true; continue; }
            rows.set(key, { k, tier, row: { at: `merchant.${kind}`, place: T.merchants.kinds[kind].name, n, with: withs, gives: [got], note: `any ${rarityName(tier)} ${k === 'fish' ? 'fish' : 'find'}` } });
        }
        for (const { k, tier, row } of rows.values()) for (const id of k === 'fish' ? fishIds(tier) : MATS_OF[tier] || []) add(id, { ...row, gives: [...row.gives] });
    }
    // the old fisher's board: a bring order asks for River fish of its rarities (js/game/river.js fisherOrderAt), for
    // `times` their price and more (a catch order takes none: the fish caught stay the player's)
    const FB = RV.board.bring;
    for (const r of new Set(FB.kinds.flat())) for (const id of fishIds(r, 'river')) {
        add(id, { at: 'hut', place: 'Old fisher’s hut', n: FB.n[r], gives: [{ coins: CARDS[id].price * FB.times, each: true }], note: 'when wanted' });
    }
    // sold at the fishing shop; fed to a creature; turned into Stardust, or a copy for a star, at the Magic shop
    for (const id of CARD_IDS) {
        const d = CARDS[id];
        if (d.kind === 'fish') add(id, { at: 'fishshop', place: 'Fishing shop', n: 1, gives: [{ coins: d.price }] });
        if (statKeys(id).length) add(id, { at: 'feed', place: 'Fed to a creature', n: 1, gives: [{ xp: T.feed.bonusXp + (T.feed.rarityXp[d.rarity] || 0), more: true }] });
        if (d.kind === 'creature') {
            add(id, { at: 'magic', place: 'Magic shop', n: 1, gives: [{ dust: dustOf({ id }) }] });
            add(id, { at: 'magic', place: 'Magic shop', n: 1, gives: [{ star: T.magic.star.copyEvery }], note: `every ${T.magic.star.copyEvery}th star` });
        }
    }
    // a Geode cracked open (js/game/ops.js openGeode, js/game/forage.js crackGeode): a gem, or a stone's find
    if (CARDS.geode) {
        const g = T.forage.geode;
        add('geode', { at: 'geode', place: T.mining?.geodeCut ? 'Geode cutter' : 'Cracked open', n: 1, with: T.mining?.geodeCut ? [{ coins: T.mining.geodeCut.coins }] : [], gives: T.forage.gems.map((card) => ({ card })), or: true, note: `${Math.round((g.gem / (g.gem + g.uncommon + g.junk)) * 100)}% a gem, or a stone’s find` });
    }
    // the Small Geode (a Mining level's), at the same cutter at its own price and odds
    const small = CARDS.small_geode && geodeCutOf('small_geode');
    if (small) {
        const g = small.odds;
        add('small_geode', { at: 'geode', place: 'Geode cutter', n: 1, with: [{ coins: small.coins }], gives: T.forage.gems.map((card) => ({ card })), or: true, note: `${Math.round((g.gem / (g.gem + g.uncommon + g.junk)) * 100)}% a gem, or a stone’s find` });
    }
    // the Mountains (js/game/minework.js): the smelter, the tool shed's supplies, the order board (each order as it is
    // first given: its needs grow with the Mining level), the scrap cart
    if (T.mining) {
        const MI = T.mining;
        for (const [made, needs] of Object.entries(MI.smelt)) for (const [id, n] of Object.entries(needs)) add(id, { at: 'smelter', place: 'Smelter', n, with: others(needs, id), gives: [{ card: made, n: 1 }] });
        for (const [kit, k] of Object.entries(MI.kit)) for (const [id, n] of Object.entries(k.needs)) add(id, { at: 'toolshed', place: 'Tool shed', n, with: others(k.needs, id), gives: [{ kit, n: k.makes }] });
        // (the Fortune Stone's steps: made, +1, then raised a step at a time, js/game/fortune.js)
        (T.fortune?.steps || []).forEach((st, k) => {
            for (const [id, n] of Object.entries(st.needs)) add(id, { at: 'toolshed', place: 'Tool shed', n, with: [...others(st.needs, id), { coins: st.coins }], gives: [{ card: STONE, n: 1 }], note: k ? `${CARDS[STONE].name} +${k} to +${k + 1}` : `${CARDS[STONE].name} made, +1` });
        });
        for (const o of MI.orders.list) {
            const at = orderAt(o.id, o.from);
            for (const [id, n] of Object.entries(at.needs)) add(id, { at: 'orders', place: o.name, n, with: others(at.needs, id), gives: [{ coins: at.coins }, { xp: at.xp }, { gift: true }], note: `Mining level ${o.from}+, more as it grows` });
        }
        for (const id of CARD_IDS) { const c = scrapPrice(id); if (c) add(id, { at: 'cart', place: 'Cart', n: 1, gives: [{ coins: c }] }); }
    }
    return out;
}

// ---------------------------------------------------------------- what gives it
function walkDrops() {
    const out = {};
    const add = (id, row) => { if (CARDS[id]) (out[id] ||= []).push({ note: '', ...row }); };
    const F = T.fishing, G = T.forage, RV = F.river;

    // made: at the Forge, the jeweler, the drying shed
    for (const r of Object.values(T.recipes)) add(r.makes, { at: 'forge', place: 'Forge', from: [...others(r.needs), ...(r.coins ? [{ coins: r.coins }] : [])], note: r.event ? `${T.event[r.event]?.name || r.event} only` : '' });
    for (const [cut, p] of Object.entries(T.jeweler.polish)) add(cut, { at: 'jeweler', place: 'Jeweler', from: [{ card: p.from, n: 1 }, { coins: p.coins }] });
    for (const [jewel, j] of Object.entries(T.jeweler.jewels)) add(jewel, { at: 'jeweler', place: 'Jeweler', from: [...others(j.needs), { coins: j.coins }] });
    for (const [wood, d] of Object.entries(RV.shed.dry)) add(d.to, { at: 'shed', place: 'Drying shed', from: [{ card: d.from || wood, n: d.n }] });
    // the Mountains: smelted; a rock of the mine given way (each kind's finds: js/game/mine.js rollLoot); a crystal vein at night
    if (T.mining) {
        for (const [made, needs] of Object.entries(T.mining.smelt)) add(made, { at: 'smelter', place: 'Smelter', from: others(needs) });
        const rows = [];
        // (not the way down: a ladder since 2026-12-30, nothing broken there)
        for (const [kind, list] of Object.entries(T.mining.loot)) if (kind !== 'gate') for (const [id, pct] of Object.entries(lootPcts(list))) rows.push([id, { at: 'mine', place: 'Mine', pct, per: 'rock', note: ROCK[kind] || kind }]);
        for (const [id, row] of rows.sort((a, b) => b[1].pct - a[1].pct)) add(id, row);
        for (const [id, pct] of Object.entries(lootPcts(T.mining.veins?.loot))) add(id, { at: 'vein', place: 'Crystal vein', pct, per: 'vein', note: 'at night' });
        // a treasure: in any rock broken, on any floor, besides its finds (js/game/minetreasure.js)
        for (const id of MINE_TREASURES) add(id, { at: 'mine', place: 'Mine', pct: 100 / T.mining.treasureIn / MINE_TREASURES.length, per: 'rock', note: 'Any rock, besides its finds' });
        // (the Swift Boots: in a chest, besides its loot, js/game/boots.js)
        for (const kind of Object.keys(T.mining.hp)) if (bootsIn(kind) > 0) add(BOOTS, { at: 'mine', place: 'Mine', pct: bootsIn(kind), per: 'rock', note: ROCK[kind] || kind });
        // (the deep floors' relics: in a chest of their floor, one of its two, js/game/relics.js)
        for (const id of RELICS) { const f = T.relics.list[id].floor; add(id, { at: 'mine', place: 'Mine', pct: relicIn(f) / RELICS.filter((x) => T.relics.list[x].floor === f).length, per: 'rock', note: `Chest, floor ${f}` }); }
        // (the Fortune Shard: in a rock but dirt and chests, besides its finds, likelier each floor down (R16-10), a line a
        // floor as the relics'; the Fortune Stone made of it at the tool shed: js/game/fortune.js)
        if (T.fortune) {
            for (let f = 1; f <= [].concat(T.fortune.shardIn).length; f++) add(SHARD, { at: 'mine', place: 'Mine', pct: 100 / shardInOf(f), per: 'rock', note: `Floor ${f}` });
            const first = T.fortune.steps[0];
            add(STONE, { at: 'toolshed', place: 'Tool shed', from: [...others(first.needs), { coins: first.coins }], note: `+1, then raised there up to +${T.fortune.steps.length}` });
        }
    }
    // a townsperson's request, for their other things: paid in those the player holds least of (js/game/folk.js askOf)
    for (const who of FOLK) for (const id of person(who).asks || []) add(id, { at: `folk.${who}`, place: `${person(who).name}, ${person(who).job.toLowerCase()}`, note: 'for their other things, when held least' });
    // a job's gift (js/game/bonus.js: a townsperson's, an order's): ores and geodes by the player level, one of the newest
    // rows open to it; some of the next pickaxe's things, those whose ore is open at the player level (partFrom; each as
    // likely: the plain case, nothing of it held yet)
    if (T.bonus) {
        const B = T.bonus, gift = { at: 'gift', place: 'Townsfolk, Order board', per: 'gift' }, few = (lo, hi) => (lo === hi ? `${lo}` : `${lo}–${hi}`);
        for (const [kind, rows] of [['ore', B.ores], ['geode', B.geodes]]) {
            rows.forEach(([from, id, lo, hi], i) => {
                const to = rows[i + B.recent]?.[0] ?? null;
                const p = spanPcts(from, to === null ? null : to - 1, (lv) => (rowsAt(rows, lv).some((r) => r[1] === id) ? giftPct(kind, lv) / rowsAt(rows, lv).length : 0));
                if (p.pct > 0) add(id, { ...gift, ...p, note: `x${few(lo, hi)}, player level ${to === null ? `${from}+` : `${from}–${to - 1}`}` });
            });
        }
        for (const pick of PICK_IDS) {
            const needs = Object.entries(pickPrice(pick)?.needs || {});
            for (const [id, n] of needs.filter(([x]) => Number.isFinite(partFrom(x)))) {
                const from = Math.max(partFrom(id), unlockLevel('mountains'));
                const p = spanPcts(from, null, (lv) => giftPct('pick', lv, pick) / needs.filter(([x]) => partFrom(x) <= lv).length);
                add(id, { ...gift, n: Math.max(1, Math.ceil(n / B.pickShare)), ...p, note: `${T.pickaxes.tiers[pick].name} next, player level ${from}+` });
            }
        }
    }
    // the Giant's relics: its fall, on top of its loot, for the top hitter and for the others from T.giantRelics.from of its
    // health (js/game/giantrelics.js: relicChance, then its rarity and one of that rarity's, pickOdds)
    for (const [id, p] of Object.entries(pickOdds())) {
        add(id, { at: 'giant', place: 'Giant', pct: (100 * p) * relicChance(1, true), per: 'fall', note: 'the most of its health' });
        add(id, { at: 'giant', place: 'Giant', pct: (100 * p) * relicChance(T.giantRelics.from, false), per: 'fall', note: `${Math.round(T.giantRelics.from * 100)}%+ of it` });
    }
    // the furnace: each material of a smelt by the equipment's rarity (the rarity that gives it most often)
    const best = {};
    for (const rarity of Object.keys(T.smithy.smelt.odds)) {
        const odds = smeltOdds(rarity), all = sum(odds.map((o) => o.pct));
        for (const o of odds) for (const id of o.ids) { const p = (100 * o.pct) / all / o.ids.length; if (!best[id] || p > best[id][0]) best[id] = [p, rarity]; }
    }
    for (const [id, [pct, r]] of Object.entries(best)) add(id, { at: 'furnace', place: 'Furnace', pct, per: 'material', note: `${rarityName(r)} gear` });

    // shaking trees, bushes and stones, and the fireflies of the night (js/game/forage.js rollShake): a treasure first, then a tier
    const shake = (source, odds, at, place, per, note = '') => {
        const keep = TREASURES_OF[source].length ? 1 - 1 / G.treasureIn : 1, p = tierPcts(odds);
        for (const t of TIERS) for (const id of POOLS[source][t]) add(id, { at, place, pct: (keep * p[t]) / POOLS[source][t].length, per, note });
        for (const id of TREASURES_OF[source]) add(id, { at, place, pct: 100 / G.treasureIn / TREASURES_OF[source].length, per, note });
    };
    shake('tree', G.odds, 'shake.tree', 'Trees', 'shake');
    shake('bush', G.odds, 'shake.bush', 'Bushes', 'shake');
    shake('rock', G.odds, 'shake.rock', 'Stones', 'shake');
    if (T.night.life?.fireflies) shake('bush', T.night.life.fireflies.odds, 'firefly', 'Fireflies', 'firefly', 'at night');
    // a moonleaf picked in the Forest at night (js/game/nightlife.js): one of its finds by weight
    const leaf = T.night.life?.moonleaf;
    if (leaf?.finds) { const all = sum(Object.values(leaf.finds)); for (const [id, w] of Object.entries(leaf.finds)) add(id, { at: 'moonleaf', place: 'Moonleaf', pct: (100 * w) / all, per: 'pick', note: `the Forest at night, ${leaf.perNight} a night` }); }

    // fishing (js/game/fishing.js rollCatch): a treasure first, then the kind of catch, then which
    const cast = ({ water, level, auto = false, more = 1, otter = false, at, place, per, note = '' }) => {
        const src = water === 'river' ? 'river' : 'water';
        const keep = !otter && TREASURES_OF[src].length ? 1 - 1 / F.treasureIn : 1;
        // (the kinds' and the fish rarities' numbers are weights: each as a share of all of them)
        const pool = poolOdds(auto, level), share = (k) => (100 * of(pool, k)) / sum(pool.map(([, n]) => n)), row = (pct) => ({ at, place, pct, per, note });
        const fish = fishOdds(level, auto, more, water), fishAll = sum(fish.map(([, p]) => p));
        for (const [r, p] of fish) {
            const ids = fishOf(water).filter((x) => CARDS[x].rarity === r);
            for (const id of ids) add(id, row((keep * share('fish') * p) / fishAll / ids.length));
        }
        const tp = waterTiers(src);
        for (const t of TIERS) for (const id of POOLS[src][t]) add(id, row((keep * share('junk') * tp[t]) / 100 / POOLS[src][t].length));
        add(T.upgrade.charm, row(keep * share('charm')));
        const tiers = Object.entries(F.creature).filter(([r]) => WATER_CREATURES[r]?.length), all = sum(tiers.map(([, w]) => w));
        for (const [r, w] of tiers) for (const id of WATER_CREATURES[r]) add(id, row((keep * share('creature') * w) / all / WATER_CREATURES[r].length));
        if (!otter) for (const id of TREASURES_OF[src]) add(id, row(100 / F.treasureIn / TREASURES_OF[src].length));
    };
    cast({ water: 'lake', level: 1, at: 'fish.lake', place: 'Lake', per: 'cast' });
    cast({ water: 'river', level: RV.mastery, at: 'fish.river', place: 'River', per: 'cast' });
    // the River's fisher otters: the rod by itself, no treasure (js/game/river.js basketCatches), with the plain rod
    cast({ water: 'river', level: RV.mastery, auto: true, more: F.rods.wooden.rare, otter: true, at: 'otters', place: 'Otters’ basket', per: 'catch' });
    for (const id of RUN_CREATURES) add(id, { at: 'run', place: 'River fish run', pct: 100 / RV.run.creatureIn / RUN_CREATURES.length, per: 'cast in it' });
    // the beaver dam (js/game/river.js damFind), the buried chest (chestOf)
    add('beaver_tooth', { at: 'dam', place: 'Beaver dam', pct: 100 / RV.dam.toothIn, per: 'tap' });
    add('willow_twig', { at: 'dam', place: 'Beaver dam', pct: 100 - 100 / RV.dam.toothIn, per: 'tap' });
    for (const id of POOLS.river.rare) add(id, { at: 'chest', place: 'Buried chest', pct: 100 / RV.map.chest.findIn / POOLS.river.rare.length, per: 'dig' });

    // the Forest: a win over a creature gives its element's material, or a Forge Charm; a boss win materials of any element
    const FO = T.forest;
    for (const e of T.elements) { const m = materialOf(e); if (m) add(m, { at: 'forest', place: 'Forest win', pct: fallingPct(FO.junk, 0), per: 'win', note: `over ${T.elementNames[e]}` }); }
    add(T.upgrade.charm, { at: 'forest', place: 'Forest win', pct: fallingPct(FO.charm, 0), per: 'win' });
    for (const id of MATERIALS) add(id, { at: 'boss', place: 'Forest boss', pct: 100 * (1 - (1 - 1 / MATERIALS.length) ** FO.boss.junk), per: 'win' });
    // a pet's gift of a pat (js/game/pets.js giftOf): a found material of its last meal's tiers (the meal that gives it most often)
    const pet = {};
    for (const meal of T.pets.meals) {
        const g = T.pets.gift[meal];
        if (!g) continue;
        const pool = CARD_IDS.filter((id) => CARDS[id].kind === 'material' && CARDS[id].wild && g.material.includes(CARDS[id].rarity) && !CARDS[id].run && !CARDS[id].made);
        for (const id of pool) { const p = (100 * (g.odds.material || 0)) / sum(Object.values(g.odds)) / pool.length; if (!pet[id] || p > pet[id][0]) pet[id] = [p, meal]; }
    }
    for (const [id, [pct, meal]] of Object.entries(pet)) add(id, { at: 'pet', place: 'Pet’s gift', pct, per: 'pat', note: `fed ${mealName(meal).toLowerCase()}` });
    // a Geode cracked open (js/game/forage.js crackGeode): a gem, or a stone's find of a lower tier
    const GE = G.geode, ge = GE.gem + GE.uncommon + GE.junk;
    for (const id of G.gems) add(id, { at: 'geode', place: 'Geode', pct: (100 * GE.gem) / ge / G.gems.length, per: 'geode' });
    for (const k of ['uncommon', 'junk']) for (const id of POOLS.rock[k]) add(id, { at: 'geode', place: 'Geode', pct: (100 * GE[k]) / ge / POOLS.rock[k].length, per: 'geode' });
    // and a Small Geode (the same pools, its own odds: T.mining.geodeCut)
    const SG = CARDS.small_geode && geodeCutOf('small_geode');
    if (SG) {
        const o = SG.odds, so = o.gem + o.uncommon + o.junk;
        for (const id of G.gems) add(id, { at: 'geode.small', place: CARDS.small_geode.name, pct: (100 * o.gem) / so / G.gems.length, per: 'geode' });
        for (const k of ['uncommon', 'junk']) for (const id of POOLS.rock[k]) add(id, { at: 'geode.small', place: CARDS.small_geode.name, pct: (100 * o[k]) / so / POOLS.rock[k].length, per: 'geode' });
    }

    // expeditions (js/game/expeditions.js expeditionLoot): half equipment, half blessings, of the creature's element, its
    // tier by the expedition (from the shortest to the longest), at luck 0
    for (const id of CARD_IDS) {
        const d = CARDS[id];
        if (!['equipment', 'blessing'].includes(d.kind) || !T.elements.includes(d.element)) continue;
        const pool = CARD_IDS.filter((x) => CARDS[x].kind === d.kind && CARDS[x].element === d.element);
        const pcts = T.expedition.tiers.map((t) => {
            const odds = tripOdds(t.id, 0, d.element).filter(([r]) => pool.some((x) => CARDS[x].rarity === r));
            return (100 * 0.5 * (of(odds, d.rarity) / sum(odds.map(([, p]) => p)))) / pool.filter((x) => CARDS[x].rarity === d.rarity).length;
        }).filter((p) => p > 0);
        if (pcts.length) add(id, { at: 'trip', place: 'Expeditions', pct: Math.max(...pcts), low: Math.min(...pcts), per: 'creature sent', note: `${T.elementNames[d.element]} creatures` });
    }
    // the merchants' trades that give a card, or a found material of a tier at random
    for (const kind of MERCHANT_KINDS) for (const t of tradesOf(kind)) {
        const row = { at: `merchant.${kind}`, place: T.merchants.kinds[kind].name, from: giveOf(t.give) };
        if (t.get.card) add(t.get.card, row);
        if (t.get.mat) for (const id of MATS_OF[t.get.mat] || []) add(id, { ...row, pct: 100 / MATS_OF[t.get.mat].length, per: 'trade' });
    }
    // the night market: tonight's card of a kind (js/game/night.js marketOffers), when that thing is on sale
    const NM = T.night.market;
    NM.pool.forEach((o, i) => {
        if (!o.pick) return;
        const ids = Object.keys(CARDS).filter((id) => CARDS[id].kind === o.pick.kind && (!o.pick.rarity || CARDS[id].rarity === o.pick.rarity) && !CARDS[id].made && !CARDS[id].run);
        const on = drawnPct(NM.pool.map((x) => x.weight), NM.count, NM.countWeights, i);
        for (const id of ids) add(id, { at: 'night', place: 'Night market', pct: on / ids.length, per: 'night', from: [{ coins: o.prices?.[id] ?? o.coins }], note: o.m ? T.mutations[o.m].name : '' });
    });
    // an event's shop
    for (const e of Object.values(T.event)) for (const x of e?.shop || []) if (x.kind === 'card') add(x.card, { at: 'event', place: `${e.name} shop`, from: [{ flakes: x.price, currency: e.currency }] });
    // the level tracks' cards
    const track = (list, at, place) => {
        const got = {};
        for (const [lv, r] of Object.entries(list || {})) for (const [id, n] of Object.entries(r.cards || {})) (got[id] ||= []).push([Number(lv), n]);
        for (const [id, l] of Object.entries(got)) add(id, { at, place, n: sum(l.map(([, n]) => n)), note: `${l.length} level${l.length === 1 ? '' : 's'}, ${Math.min(...l.map(([lv]) => lv))} on` });
    };
    track(F.track, 'track.fishing', 'Fishing levels');
    track(T.player.track, 'track.player', 'Player levels');
    track(T.mining?.track, 'track.mining', 'Mining levels');
    // packs, the likeliest first
    for (const id of CARD_IDS) {
        const rows = Object.keys(T.packs).map((p) => ({ at: 'pack', pack: p, place: T.packs[p].name, pct: packChance(p, id), per: 'pack' })).filter((r) => r.pct > 0);
        for (const r of rows.sort((a, b) => b.pct - a.pct)) add(id, r);
    }
    return out;
}

// ---------------------------------------------------------------- where a pack comes from
function walkPacks() {
    const out = {};
    const add = (id, row) => { if (T.packs[id]) (out[id] ||= []).push({ note: '', ...row }); };
    const packsIn = (packs, row) => { for (const [id, n] of Object.entries(packs || {})) add(id, { ...row, n }); };
    const F = T.fishing, RV = F.river, tr = T.rewards;
    /** A list of levels in few words: '5, 30' or '15 levels, 21 to 49'. */
    const levels = (l) => (l.length <= 3 ? `level${l.length > 1 ? 's' : ''} ${l.join(', ')}` : `${l.length} levels, ${l[0]} to ${l.at(-1)}`);

    // a new game; the Outpost's shop
    packsIn(T.start.packs, { at: 'start', place: 'A new game' });
    for (const id of T.shop.packs) add(id, { at: 'shop', place: 'Outpost shop', from: [{ coins: T.packs[id].price }], note: [T.shop.week?.[id] ? `${T.shop.week[id]} a week` : '', T.shop.from?.[id] ? `level ${T.shop.from[id]}+` : ''].filter(Boolean).join(', ') });
    // the Cave: a stage beaten the first time (a boss: more, and one more pack), the day's Daily Hunt
    tr.trail.forEach((p, i) => add(p, { at: 'cave', place: 'Cave stages', note: i === tr.trail.length - 1 ? `${i * tr.every + 1} on` : `${i * tr.every + 1} to ${(i + 1) * tr.every}` }));
    add(tr.bossExtra, { at: 'cave', place: 'Cave bosses', note: `every ${T.stage.areaSize}th stage` });
    const daily = [...tr.dailyByLevel].sort((a, b) => a[0] - b[0]);
    daily.forEach(([from, p], i) => {
        const lo = Math.max(1, from), hi = daily[i + 1] ? daily[i + 1][0] - 1 : null, note = hi ? `levels ${lo} to ${hi}` : `level ${lo}+`;
        const mut = tr.dailyBonus && mutatedOf(p);
        add(p, { at: 'daily', place: 'Daily Hunt', pct: mut ? 100 - tr.dailyBonus.pct : 100, per: 'day', note });
        if (mut) add(mut, { at: 'daily', place: 'Daily Hunt', pct: tr.dailyBonus.pct, per: 'day', note });
    });
    // the advent calendar; the casino's wheel
    for (const [id, pct] of adventOdds()) add(id, { at: 'advent', place: 'Advent calendar', pct, per: 'door' });
    const sl = T.casino.wheel.slices;
    for (const id of new Set(sl.filter((s) => s.pack).map((s) => s.pack))) add(id, { at: 'wheel', place: 'Casino wheel', pct: (100 * sl.filter((s) => s.pack === id).length) / sl.length, per: 'spin' });
    // fishing: a cast (now and then a pack's mutated one), the fish logs, the fishing level's track
    for (const [id, p] of Object.entries(F.packs)) {
        add(id, { at: 'fishing', place: 'Fishing', note: `level ${p.mastery}+` });
        if (mutatedOf(id) && F.packMutatedPct) add(mutatedOf(id), { at: 'fishing', place: 'Fishing', note: `level ${p.mastery}+, seldom` });
    }
    for (const [water, sets] of [['lake', F.sets], ['river', RV.sets]]) for (const [r, s] of Object.entries(sets)) packsIn(s.packs, { at: `log.${water}`, place: water === 'river' ? 'River fish log' : 'Lake fish log', note: `all ${rarityName(r)}` });
    const track = (list, at, place) => {
        const got = {};
        for (const [lv, r] of Object.entries(list || {})) for (const id of Object.keys(r.packs || {})) (got[id] ||= []).push(Number(lv));
        for (const [id, l] of Object.entries(got)) add(id, { at, place, note: levels(l.sort((a, b) => a - b)) });
    };
    track(F.track, 'track.fishing', 'Fishing levels');
    track(T.player.track, 'track.player', 'Player levels');
    track(T.mining?.track, 'track.mining', 'Mining levels');
    // the Library's index; the town's marks; the Giant; the leaderboards (each place draws a pack of its band, js/game/prizes.js); Luck levels
    for (const [tab, rows] of Object.entries(T.book.rows)) for (const [r, x] of Object.entries(rows)) packsIn(x.packs, { at: 'book', place: 'Library index', note: `all ${tab ? `${T.mutations[tab].name} ` : ''}${rarityName(r)}` });
    for (const m of T.town.marks) packsIn(m.packs, { at: `mark.${m.id}`, place: `Town ${m.name}` });
    for (const b of T.giant.bands) packsIn(b.packs, { at: 'giant', place: 'Giant', note: `${Math.round(b.from * 100)}%+ of it` });
    const board = (bands, at, place) => {
        const got = {};
        bands.forEach((b, i) => { for (const id of new Set([...inBand(b.from, b.to), ...inBand(b.to + 1e-9, b.to + 1)])) (got[id] ||= []).push(`#${i + 1}`); });
        for (const [id, places] of Object.entries(got)) add(id, { at, place, note: places.join(', ') });
    };
    board(T.prizes.daily, 'boards', 'Daily leaderboards');
    // a board's own packs (the fishing and mining packs: js/data/tuning/boardpacks.js), in T.prizes.ownPct of its places
    for (const [family, place] of [['fishing', 'Fishing leaderboard'], ['mine', 'Mining leaderboard']]) {
        const got = {};
        T.prizes.daily.forEach((b, i) => { for (const id of ownInBand(family, b.from, b.to)) (got[id] ||= []).push(`#${i + 1}`); });
        for (const [id, places] of Object.entries(got)) add(id, { at: 'boards', place, pct: T.prizes.ownPct, per: 'place', note: places.join(', ') });
    }
    // and any board's, in T.prizes.anyPct of its places (its own not drawn): one of them all of its band
    if (T.prizes.anyPct) {
        for (const [kind, place] of [['daily', 'Daily leaderboards'], ['weekly', 'The Deep, weekly']]) {
            const got = {};
            T.prizes[kind].forEach((b, i) => { for (const id of ownInBand(null, b.from, b.to)) (got[id] ||= []).push(`#${i + 1}`); });
            for (const [id, places] of Object.entries(got)) add(id, { at: kind === 'weekly' ? 'deep' : 'boards', place, pct: T.prizes.anyPct, per: 'place', note: places.join(', ') });
        }
    }
    // a townsperson's request (js/game/folk.js askOf): the pack of the kind of the thing held least (T.folk.ask.packs), or
    // now and then any the Pack Peddler sells
    if (T.folk?.ask?.packs) {
        const KIND_WORDS = { fish: 'fish', ore: 'ores', material: 'materials' };
        for (const [kind, rows] of Object.entries(T.folk.ask.packs)) rows.forEach(([lv, id]) => add(id, { at: 'folk.pay', place: 'Townsfolk requests', note: `for ${KIND_WORDS[kind] || kind}${lv > 1 ? `, level ${lv}+` : ''}` }));
        for (const id of Object.keys(T.packs)) if (packCoins(id)) add(id, { at: 'folk.pay', place: 'Townsfolk requests', note: `1 time in ${T.folk.ask.randomOneIn}, any` });
    }
    // the townsfolk who give a pack of their work (T.folk.people `packs`: from a player level on), when their gift is a pack
    for (const p of Object.values(T.folk?.people || {})) (p.packs || []).forEach(([lo, id], i, l) => {
        const hi = l[i + 1] ? l[i + 1][0] - 1 : null;
        add(id, { at: 'folk.gift', place: p.name, ...(T.bonus ? spanPcts(lo, hi, (lv) => giftPct('pack', lv)) : {}), per: 'gift', note: hi ? `levels ${lo} to ${hi}` : `level ${lo}+` });
    });
    board(T.prizes.weekly, 'deep', 'The Deep, weekly');
    const lucky = {};
    for (let lv = 1; lv <= T.luck.prize.every; lv++) for (const id of Object.keys(luckPrize(lv).packs)) (lucky[id] ||= []).push(lv);
    for (const [id, l] of Object.entries(lucky)) add(id, { at: 'luck', place: 'Luck levels', note: l.length === T.luck.prize.every ? 'every level' : `every ${T.luck.prize.every}th level` });
    // the Forest: a win, by the wild creature's level; the boss
    const FO = T.forest;
    let lo = 1;
    for (const p of FO.packs) {
        const wild = Number.isFinite(p.below) ? `wild level ${lo} to ${p.below - 1}` : `wild level ${lo}+`;
        add(p.pack, { at: 'forest', place: 'Forest win', pct: fallingPct(FO.pack, 0), per: 'win', note: wild });
        // at night (js/game/forest.js nightPackOdds): a pack of the band's odds, as from player level 30 (fewer kinds below it)
        if (T.night.life?.forest.packOdds) {
            const odds = nightPackOdds(p.pack, 99), all = sum(odds.map(([, w]) => w)), pct = fallingPct(nightPack(), 0);
            for (const [id, w] of odds) add(id, { at: 'forest.night', place: 'Forest win at night', pct: (pct * w) / all, per: 'win', note: wild });
        }
        lo = p.below;
    }
    add(FO.boss.pack, { at: 'boss', place: 'Forest boss', pct: 100 - FO.boss.rarerPct, per: 'win' });
    add(FO.boss.rarer, { at: 'boss', place: 'Forest boss', pct: FO.boss.rarerPct, per: 'win' });
    // the River: a bottle, the buried chest, the old fisher
    add(RV.bottle.pack, { at: 'bottle', place: 'Message in a bottle', pct: 100 / RV.bottle.packIn, per: 'bottle' });
    packsIn(RV.map.chest.packs, { at: 'chest', place: 'Buried chest' });
    for (const [id, pct] of Object.entries(RV.board.pack)) add(id, { at: 'hut', place: 'Old fisher’s hut', pct, per: 'order' });
    // a pet's gift (the meal that gives it most often)
    const pet = {};
    for (const meal of T.pets.meals) {
        const g = T.pets.gift[meal];
        if (!g) continue;
        const all = sum(Object.values(g.packs || {}));
        for (const [id, w] of Object.entries(g.packs || {})) { const p = (100 * (g.odds.pack || 0)) / sum(Object.values(g.odds)) * (w / all); if (!pet[id] || p > pet[id][0]) pet[id] = [p, meal]; }
    }
    for (const [id, [pct, meal]] of Object.entries(pet)) add(id, { at: 'pet', place: 'Pet’s gift', pct, per: 'pat', note: `fed ${mealName(meal).toLowerCase()}` });
    // the merchants: packs bought, swapped up, traded for; the mystery pack (each as likely as 10,000 / its coins)
    for (const kind of MERCHANT_KINDS) for (const t of tradesOf(kind)) {
        const row = { at: `merchant.${kind}`, place: T.merchants.kinds[kind].name, from: giveOf(t.give) };
        if (t.get.pack) add(t.get.pack, row);
        if (t.get.mystery) {
            const w = Object.keys(T.packs).filter((id) => packCoins(id)).map((id) => [id, 10000 / packCoins(id)]), all = sum(w.map(([, x]) => x));
            for (const [id, x] of w) add(id, { ...row, pct: (100 * x) / all, per: 'mystery pack' });
        }
    }
    // the Mountains: a chest in the mine's rock; an order filled (from a Mining level on)
    if (T.mining) {
        for (const [kind, list] of Object.entries(T.mining.loot)) if (kind !== 'gate') for (const [id, pct] of list) if (id.startsWith('pack:')) add(id.slice(5), { at: 'mine', place: 'Mine', pct, per: 'rock', note: ROCK[kind] || kind });
        // (any rock broken, besides its finds: js/game/mine.js rockPack; the Advanced one from a Mining level, in a share of them)
        const RP = T.mining.rockPack;
        if (RP?.oneIn > 0) {
            const any = 100 / RP.oneIn, adv = (any * RP.advancedPct) / 100;
            add(RP.pack, { at: 'mine', place: 'Mine', pct: any, per: 'rock', note: `Any rock, below Mining level ${RP.advancedFrom}` });
            add(RP.pack, { at: 'mine', place: 'Mine', pct: any - adv, per: 'rock', note: `Any rock, Mining level ${RP.advancedFrom}+` });
            add(RP.advanced, { at: 'mine', place: 'Mine', pct: adv, per: 'rock', note: `Any rock, Mining level ${RP.advancedFrom}+` });
        }
        // (the order's gift when it is a pack: the first of them below a Mining level, then one by its weight)
        const O = T.mining.orders, all = sum(Object.values(O.pack || {})), pack = giftPct('pack', giftTop());
        Object.entries(O.pack || {}).forEach(([id, w], i) => {
            if (i === 0) add(id, { at: 'orders', place: 'Order board', pct: pack, per: 'gift', note: `below Mining level ${O.packFrom}` });
            add(id, { at: 'orders', place: 'Order board', pct: (pack * w) / all, per: 'gift', note: `Mining level ${O.packFrom}+` });
        });
    }
    // a townsperson's gift when it is a pack: the player's pack of the day (js/game/stages.js dailyPack; those with packs of their own: above)
    if (T.bonus) daily.forEach(([from, p], i) => {
        const lo = Math.max(1, from), hi = daily[i + 1] ? daily[i + 1][0] - 1 : null;
        add(p, { at: 'folk.gift', place: 'Townsfolk', ...spanPcts(lo, hi, (lv) => giftPct('pack', lv)), per: 'gift', note: hi ? `levels ${lo} to ${hi}` : `level ${lo}+` });
    });
    // the night market; an event's shop
    const NM = T.night.market;
    NM.pool.forEach((o, i) => { if (o.kind === 'pack') add(o.pack, { at: 'night', place: 'Night market', pct: drawnPct(NM.pool.map((x) => x.weight), NM.count, NM.countWeights, i), per: 'night', from: [{ coins: o.coins }] }); });
    for (const e of Object.values(T.event)) for (const x of e?.shop || []) if (x.kind === 'pack') add(x.pack, { at: 'event', place: `${e.name} shop`, from: [{ flakes: x.price, currency: e.currency }] });
    // packs that come of packs: a Pack of Packs, a pack's bonus, a pack turning into the one above it as it is opened
    for (const [p, def] of Object.entries(T.packs)) {
        if (def.contains === 'pack') { const pool = PACK_OF_PACKS_POOL(); for (const id of pool) add(id, { at: 'pack', pack: p, place: def.name, pct: 100 / pool.length, per: 'pack' }); }
        for (const [id, pct] of Object.entries(def.bonus || {})) add(id, { at: 'pack', pack: p, place: def.name, pct, per: 'pack', note: 'on top' });
        if (def.up && T.packUpPct) add(def.up, { at: 'pack', pack: p, place: def.name, pct: T.packUpPct, per: 'pack', note: 'turns into it' });
    }
    return out;
}

// (walked once, the first time they are asked)
let USES = null, DROPS = null, PACKS = null;
// a card's uses in this order: what is made of it first, then what it is traded or given for, and last what any card is fed or given to
const FIRST = ['forge', 'anvil', 'magic', 'grind', 'furnace', 'smelter', 'toolshed', 'jeweler', 'campfire', 'shed', 'petfood', 'geode', 'town', 'orders', 'hut', 'merchant', 'cart', 'fishshop', 'museum', 'wish', 'feed'];
const rank = (at) => { const i = FIRST.indexOf(at.split('.')[0]); return i < 0 ? FIRST.length : i; };
const inOrder = (all) => Object.fromEntries(Object.entries(all).map(([id, rows]) => [id, rows.map((r, i) => [r, i]).sort(([a, i], [b, j]) => rank(a.at) - rank(b.at) || i - j).map(([r]) => r)]));
/** Every place that takes the card in (see the top of this file). */
export const usesOf = (id) => (USES ||= inOrder(walkUses()))[id] || [];
/** Every source that gives the card. */
export const dropsOf = (id) => (DROPS ||= walkDrops())[id] || [];
/** Every source of a pack. */
export const packFrom = (id) => (PACKS ||= walkPacks())[id] || [];
/** Forgets what was walked (a test that changes T walks again). */
export const forgetUses = () => { USES = DROPS = PACKS = null; };
