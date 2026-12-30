// Card instances: creating them, and working out level, stats and value from what is stored.
//
// A stored card is tiny: { id, n, q, xp, at }, and a variation also holds m ('gold' or 'rainbow')
//   id  card design          n   serial number, from the count countOf() names (one for everybody)
//   q   the quality of each of its stats, 0-100: { damage, health } or { power }
//   xp  experience           at  when it was created
// Level, effective stats and value are always derived here, never stored, so retuning the curves in
// tuning.js never needs a save conversion.
import { T, RARITY } from '../data/tuning.js';
import { CARDS, rolledStat } from '../data/cards.js';

/** A treasure as the profile's Treasures shelf, the "Holds a treasure" badge and the gold fire round a finder count it: one
 *  of the Treasure rarity (the Lake's, the River's, the mine's, those shaken out, the Curio Dealer's). Not a relic. */
export const isShownTreasure = (id) => CARDS[id]?.rarity === 'treasure';

/** A relic: a treasure card of another rarity (the Giant's relics, the mine chests' Swift Boots). Held for what it gives,
 *  numbered and named for its finder as a treasure is, but no treasure (the owner, 2026-12-30: "relics are not treasures";
 *  from 0.48.17 to 0.48.30 the Giant's counted as treasures, my call in round 4's G5): "Relic" and its own badge on its
 *  card, the Items tab's Relics, a Relics shelf on the profile; no gold fire, not for the "Holds a treasure" badge. */
export const isRelic = (id) => CARDS[id]?.kind === 'treasure' && CARDS[id]?.rarity !== 'treasure';

/**
 * The count a card's number comes from. A plain card is numbered among all plain cards of its design,
 * a variation among the cards of that design with that variation: there is an Ember Fox #1, a Golden
 * Ember Fox #1 and a Rainbow Ember Fox #1. (No design has two underscores in a row in its id, and the
 * name fits what the database takes as a card id: tests/data.test.js checks both.)
 */
export const countOf = (id, m = null) => (m ? `${id}__${m}` : id);

/** Whether an equipment or blessing is of its creature's element, and so counts for more. A thing of every element fits them all. */
export const fits = (attachDef, creatureDef) => attachDef.element === creatureDef.element || attachDef.element === 'any';

/** The key a card is kept under: its count and its number in it. */
export const uidOf = (card) => `${countOf(card.id, card.m)}#${card.n}`;

const need = [0];
/** XP needed to go from level L to L + 1. */
export function xpForNext(L) {
    for (let i = need.length; i <= L; i++) need[i] = T.level.xpStep * Math.round(T.level.xpBase / T.level.xpStep * Math.pow(i, T.level.xpPow));
    return need[L];
}

/** { level, into, need }: the level for an XP total, XP into that level, and XP the level takes. */
export function levelInfo(xp) {
    let level = 1;
    let left = Math.max(0, Math.floor(xp));
    while (left >= xpForNext(level)) { left -= xpForNext(level); level++; }
    return { level, into: left, need: xpForNext(level) };
}
export const levelOf = (xp) => levelInfo(xp).level;

/** The highest level this card can reach (Infinity when its rarity has no limit) and the XP that takes. */
// (only creatures have levels: a material has none, and an equipment or blessing is upgraded at the Forge: upgradeOf)
// (a creature's stars, `st`, raise it one each: js/game/magic.js)
export const maxLevelOf = (card) => (CARDS[card.id].kind !== 'creature' ? 1 : (T.level.max[CARDS[card.id].rarity] ?? Infinity) + (Number.isInteger(card.st) && card.st > 0 ? card.st : 0));
export const xpCapOf = (card) => (maxLevelOf(card) === Infinity ? Infinity : totalXpFor(maxLevelOf(card)));
export const isMaxLevel = (card) => levelOf(card.xp) >= maxLevelOf(card);
/** The card's level, never above its limit whatever XP it holds. */
export const cardLevel = (card) => Math.min(levelOf(card.xp), maxLevelOf(card));
/** Gives XP to a card (changing it), stopping at its limit. @returns the XP it really took */
export function gainXp(card, xp) {
    const before = card.xp;
    card.xp = Math.min(xpCapOf(card), card.xp + Math.max(0, xp));
    return card.xp - before;
}

/** Total XP needed to reach level L from level 1. */
export function totalXpFor(L) {
    let sum = 0;
    for (let i = 1; i < L; i++) sum += xpForNext(i);
    return sum;
}

// ---- Farm XP
// (There was once "catching up": a card below the player's best one took Farm XP four times over. What it
// gave a card then is still counted in `cx`, and is not passed on when that card is fed to another.)

/** Gives a card the XP of Farm wins. @returns {number} the XP the card took */
export const gainFarmXp = (card, xp) => gainXp(card, Math.max(0, Math.floor(xp)));

/** The XP a card passes on when it is fed to another: what it has, less what catching up once gave it on top (`cx`). */
export const feedXpOf = (card) => Math.max(0, card.xp - (card.cx || 0));

/**
 * Whether cards of this design are held as a count (save.stacks: { id: n }) and not one by one: fish and
 * materials, all alike but a fish's weight (its kind's heaviest kept in the index, as `g`). They have no
 * number and are not in save.cards.
 */
export const isStack = (id) => CARDS[id]?.kind === 'material' || CARDS[id]?.kind === 'fish';
/** How many of a stack design the save holds. */
export const heldOf = (save, id) => save.stacks?.[id] || 0;
/** Has the player come across this design: found it once (the index), or holding it now. */
export const knowsCard = (save, id) => !!CARDS[id] && (!!save.index?.[id] || heldOf(save, id) > 0 || Object.values(save.cards || {}).some((c) => c.id === id));
/**
 * One more of a stack design (a material or a fish: `card` { id, g? }) into the save and the index. @returns { uid: null,
 * id, isNew, g? }. (A fish's caught counts are kept first by js/game/ops.js addCards, which hands every stack card here.)
 */
export function putStack(s, card, now) {
    // (`x`: so many of it at once, a mining pack's ores: js/game/packs.js `many`)
    const x = Number.isInteger(card.x) && card.x > 1 ? card.x : 1;
    s.stacks[card.id] = heldOf(s, card.id) + x;
    const ix = s.index[card.id] || (s.index[card.id] = { n: 0, first: now, best: 0 });
    const isNew = ix.n === 0;
    ix.n += x;
    if (card.g > 0) ix.g = Math.max(ix.g || 0, card.g);
    return { uid: null, id: card.id, isNew, ...(card.g > 0 ? { g: card.g } : {}), ...(x > 1 ? { x } : {}) };
}
/** Takes `n` of a stack design out of the save (all there, or an error). */
export function takeStack(s, id, n = 1) {
    if (!(n > 0) || heldOf(s, id) < n) throw new Error(`Not enough ${CARDS[id]?.name || id}.`);
    s.stacks[id] -= n;
    if (!s.stacks[id]) delete s.stacks[id];
}
/**
 * A card a move gave ({ uid } or, of a stack design, { id, g }), as the page shows it: the card held, or for a
 * stack one like it (no number); null when neither.
 */
export function gotCard(save, got) {
    if (got?.uid && save.cards[got.uid]) return save.cards[got.uid];
    return got?.id && isStack(got.id) ? { id: got.id, n: 0, q: {}, xp: 0, ...(got.g ? { g: got.g } : {}), ...(got.x > 1 ? { x: got.x } : {}) } : null;
}

/**
 * Hands out serial numbers for new cards. With `given` (numbers from the shared count in the
 * database, one per card in order) those are used; without, the save's own counters count up.
 * @returns {{ next: (id: string) => number, counters: Record<string, number> }}
 */
export function serialGiver(counters, given = null) {
    const out = { ...counters };
    let i = 0;
    return {
        counters: out,
        next(id) {
            if (isStack(id)) return 0;                 // (held as a count: no number, none used up)
            if (!given) return (out[id] = (out[id] || 0) + 1);
            const n = given[i++];
            if (!Number.isInteger(n) || n < 1) throw new Error('A card number is missing.');
            return n;
        },
    };
}

/** The stats a card of this design has, in the order they are rolled and shown. */
export const statKeys = (id) => Object.keys(CARDS[id].base);

/** A quality for every stat of a design, all the same: what a card with even rolls holds. */
export const evenQuality = (id, quality) => Object.fromEntries(statKeys(id).map((key) => [key, quality]));

/** Creates a card of design `id`. Each of its stats rolls a quality of its own. `rng` comes from js/game/rng.js. */
export function mint(id, rng, serial, now, luck = 0) {
    if (!CARDS[id]) throw new Error(`unknown card: ${id}`);
    // one card in perfectOdds is perfect: every stat at 100. On every other card each stat rolls by
    // itself, leans towards the middle and stops at 99. (A material has no stats: nothing is rolled.)
    // `luck`: points (in a hundred) more for a perfect one (a Luck level's, at the grindstone: js/game/luck.js)
    const perfect = statKeys(id).length > 0 && (luck > 0 ? rng.next() * 100 < 100 / T.roll.perfectOdds + luck : rng.int(T.roll.perfectOdds) === 0);
    const q = {};
    for (const key of statKeys(id)) q[key] = perfect ? 100 : Math.min(99, Math.floor(rng.triangular() * 100));
    return { id, n: serial, q, xp: 0, at: now };
}

/** The share of its base a stat's quality adds, in percent: 0 to 30. */
export const bonusPct = (quality) => T.roll.minPct + quality * (T.roll.maxPct - T.roll.minPct) / 100;

/** The card's qualities weighed as one number, 0 to 100: for putting cards in order. */
export function qualityOf(card) {
    const keys = statKeys(card.id);
    return keys.length ? keys.reduce((sum, key) => sum + card.q[key], 0) / keys.length : 0;
}

/** The card's variation, { id, name, statPct }, or null for a plain card. */
export const mutationOf = (card) => (card.m && T.mutations[card.m] ? { id: card.m, ...T.mutations[card.m] } : null);

// A stat is worked out whole and rounded down once, at the end: base, times what its quality adds,
// times a golden or rainbow card's share, times what its level adds. (Rounding after each step made a
// quality of 99 show a couple of points under the best on a small stat at a high level.)
// (the tiny bit added keeps a product that is a whole number from falling under it by a rounding error)
const whole = (x) => Math.floor(x + 1e-9);
const qualityTimes = (quality) => (100 + T.roll.minPct + quality * (T.roll.maxPct - T.roll.minPct) / 100) / 100;

/** The card's stats as rolled, before any level. A golden or rainbow card's count for more. */
export function rolledStats(card) {
    const pct = mutationOf(card)?.statPct ?? 100;
    return Object.fromEntries(Object.entries(CARDS[card.id].base).map(([key, base]) => [key, whole(base * qualityTimes(card.q[key]) * pct / 100)]));
}

/**
 * The card's stats at its current level, before rounding: what the card info shows to a tenth, so a
 * better quality always shows (one quality point is 0.3% of the base, often under a whole point).
 */
export function exactStatsOf(card) {
    const def = CARDS[card.id];
    const level = cardLevel(card);
    const pct = def.kind === 'blessing' ? T.level.blessingPct : T.level.statPct;
    const mut = mutationOf(card)?.statPct ?? 100;
    const out = {};
    const up = (T.upgrade.pct[def.kind] || 0) * upgradeOf(card);            // an equipment's or blessing's upgrades
    for (const [key, base] of Object.entries(def.base)) out[key] = base * qualityTimes(card.q[key]) * mut / 100 * (100 + pct * (level - 1) + up) / 100;
    return out;
}

// ---- upgrades (an equipment or blessing, at the Forge)
/** Whether a card is upgraded at the Forge (an equipment or a blessing), rather than levelled by XP. */
export const isUpgradable = (card) => ['equipment', 'blessing'].includes(CARDS[card.id].kind);
/** Its upgrades: 0 to T.upgrade.max. */
export const upgradeOf = (card) => (isUpgradable(card) && Number.isInteger(card.u) ? card.u : 0);
/** The chance, in percent, that a try for +`to` works (with a Forge Charm: `charm`), `at` the blacksmith's 'anvil' or the
 *  'forge', for an item of that `rarity` (a rarer one is harder). */
export function upgradeChance(to, charm = false, at = 'anvil', rarity = 'common') {
    const U = T.upgrade;
    let base = U.first - (U.first - U.last) * (to - 1) / (U.max - 1);
    if (to > 1) base = Math.max(U.forgeLeast, base - (U.rarityLess[rarity] || 0));
    if (at === 'forge' && to > 1) base = Math.max(U.forgeLeast, base - U.forgeLess);
    return Math.min(100, base + (charm ? T.upgrade.charmPct : 0));
}
/** What a try for the card's next + costs: { to, coins, element } (element 'any': any material), or null at the top. */
export function upgradeCost(card) {
    const to = upgradeOf(card) + 1;
    if (!isUpgradable(card) || to > T.upgrade.max) return null;
    const def = CARDS[card.id];
    const coins = Math.round(T.upgrade.coins * to * (T.upgrade.rarityTimes[def.rarity] ?? 1) / 5) * 5;
    // (an event's card takes its event's own material, the one of its edition (Winter 2026's: the Candy Cane), not any
    // material: the owner, 2026-12-25; js/game/ops.js upgradeMaterial)
    const material = def.rarity === 'event' ? eventMaterialOf(def) : null;
    return { to, coins, element: def.element, ...(material ? { material } : {}) };
}
/** The material of an event card's event (of its edition), or null. */
const eventMaterialOf = (def) => Object.values(CARDS).find((c) => c.kind === 'material' && c.rarity === 'event' && c.edition === def.edition)?.id || null;

/** The card's stats at its current level, whole: what it fights with. Creatures and equipment grow 8% a level, blessings 2%. */
export function statsOf(card) {
    return Object.fromEntries(Object.entries(exactStatsOf(card)).map(([key, x]) => [key, whole(x)]));
}

/** The same as bestStatsOf, before rounding. */
export const bestExactOf = (card) => exactStatsOf({ ...card, q: evenQuality(card.id, 100) });

/** Stats weighed together, times the card's rarity. */
function weighed(card, s) {
    const def = CARDS[card.id];
    const raw = def.kind === 'blessing'
        ? s.power * def.valueW
        : (s.damage || 0) * T.value.damage + (s.health || 0) * T.value.health;
    return Math.floor(raw * RARITY[def.rarity].valuePct / 100);
}

/**
 * The number shown at the top of a card: its rolled stats weighed together, times its rarity.
 * It says how good the card itself is, so it does not move when the card levels up.
 */
export const valueOf = (card) => weighed(card, rolledStats(card));
/** The value of the card as it is now: its stats at its level (a creature) or with its upgrades (an item). */
export const valueNowOf = (card) => weighed(card, statsOf(card));

/**
 * What a card is worth in coins, for the market to come. It follows everything that makes the card:
 * its stats at its LEVEL (so it goes up as the card levels), its stat qualities, its rarity, and its
 * mutation (a golden or rainbow card's stats count for more, and it is worth more again, being rarer),
 * in steps of five. A material is worth a set sum.
 */
/** What a smelted thing (T.mining.smelt) is worth: what goes into it (so smelting neither makes nor loses worth). */
function smeltedWorth(id, depth = 0) {
    const r = T.mining?.smelt?.[id];
    if (!r || depth > 3) return null;
    return Object.entries(r).reduce((a, [k, n]) => a + n * (smeltedWorth(k, depth + 1) ?? (T.market.material[CARDS[k]?.rarity] ?? T.market.material.junk)), 0);
}
export function coinsOf(card) {
    const m = T.market;
    if (CARDS[card.id].kind === 'material') return smeltedWorth(card.id) ?? m.material[CARDS[card.id].rarity] ?? m.material.junk;
    if (CARDS[card.id].kind === 'fish' || CARDS[card.id].kind === 'treasure') return CARDS[card.id].price;
    const coins = weighed(card, statsOf(card)) * m.coinsPerValue * (m.mutationTimes[card.m] ?? 1) * (m.rarityTimes[CARDS[card.id].rarity] ?? 1);
    return Math.max(m.step, Math.round(coins / m.step) * m.step);
}

/** A perfect card: every stat at quality 100. (A card with no stats, a material, never is.) */
export const isPerfect = (card) => statKeys(card.id).length > 0 && statKeys(card.id).every((key) => card.q[key] >= 100);

/** Whether a card gains levels (by XP): a creature. (An equipment or blessing is upgraded instead.) */
export const hasLevels = (card) => CARDS[card.id].kind === 'creature';
/** Whether a card has stats: anything but a material. */
export const hasStats = (card) => statKeys(card.id).length > 0;

/** The stats this card would have at its level with the best roll there is: the "of 32" beside its "31". */
export function bestStatsOf(card) {
    return statsOf({ ...card, q: evenQuality(card.id, 100) });
}

function fill(node, power) {
    if (Array.isArray(node)) return node.map((x) => fill(x, power));
    if (node && typeof node === 'object') return Object.fromEntries(Object.entries(node).map(([k, v]) => [k, fill(v, power)]));
    return node === '$' ? power : node;
}

/**
 * Resolves a creature card and what it carries into the plain numbers a battle needs.
 * @returns a unit spec for createBattle, or null when there is no creature
 */
export function unitOf(creature, equip = null, bless = null) {
    if (!creature) return null;
    const def = CARDS[creature.id];
    if (def.kind !== 'creature') throw new Error(`${def.name} is not a creature`);
    const s = statsOf(creature);
    let dmg = s.damage;
    let maxHp = s.health;
    const passives = [];
    if (def.passive) passives.push(def.passive);
    const match = (d) => (fits(d, def) ? T.attach.matchPct : 100);
    if (equip) {
        const ed = CARDS[equip.id];
        if (ed.kind !== 'equipment') throw new Error(`${ed.name} is not equipment`);
        const es = statsOf(equip);
        dmg += Math.floor((es.damage || 0) * match(ed) / 100);
        maxHp += Math.floor((es.health || 0) * match(ed) / 100);
    }
    if (bless) {
        const bd = CARDS[bless.id];
        if (bd.kind !== 'blessing') throw new Error(`${bd.name} is not a blessing`);
        const power = Math.floor(statsOf(bless).power * match(bd) / 100);
        passives.push(fill(bd.grant, power));
    }
    return {
        cardId: def.id, name: def.name, element: def.element, level: cardLevel(creature),
        dmg, maxHp, cost: def.ability.cost, ability: def.ability, passives,
    };
}

/** A creature straight from its design, for enemies: middle rolls scaled by `mult`. */
export function wildUnit(id, mult = 1, { elder = false } = {}) {
    const def = CARDS[id];
    const mid = ([lo, hi]) => Math.floor((lo + hi) / 2);
    const maxHp = Math.max(1, Math.round(mid(def.stats.health) * mult * (elder ? T.stage.bossHealthPct / 100 : 1)));
    const unit = {
        cardId: def.id, name: elder ? `Elder ${def.name}` : def.name, element: def.element,
        level: Math.max(1, 1 + Math.round((mult - 1) * 100 / T.level.statPct)),
        dmg: Math.max(1, Math.round(mid(def.stats.damage) * mult * (elder ? T.stage.bossDamagePct / 100 : 1))), maxHp,
        cost: def.ability.cost, ability: def.ability, passives: def.passive ? [def.passive] : [], elder,
    };
    if (elder) unit.turns = T.stage.bossTurns;           // a boss fights alone and takes this many turns a round
    return unit;
}
