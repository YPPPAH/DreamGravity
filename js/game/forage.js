// Foraging: trees, bushes and stones in the world that sparkle, and what falls out when one is shaken.
//
// Shared by every player, like the winter gifts (js/game/event.js): a map has a few slots of each kind
// (T.forage.slots), and the sparkle of a slot stands on one of the map's things of that kind
// (js/data/shake-spots.js, every one a player can walk up to), chosen by the slot and `gen`, how often
// it was shaken (the server keeps `gen` and when; this module knows nothing of the database). Every n-th
// thing is the slot's, and two sparkles of a slot in a row never stand on the same one.
//
// What falls out is the shaker's own luck: drawn from their save's seed, the slot and its gen.
import { T, RARITY } from '../data/tuning.js';
import { CARDS, CARD_IDS } from '../data/cards.js';
import { SHAKE_SPOTS } from '../data/shake-spots.js';
import { FIREFLY_SPOTS } from '../data/firefly-spots.js';
import { hashSeed, makeRng } from './rng.js';

const F = () => T.forage;

/** The kinds of thing that can be shaken, and the pool each is shaken out of. */
export const SHAKE_KINDS = ['tree', 'bush', 'rock'];
/**
 * What is out at night only, and kept as a shaken thing is: fireflies over a map (T.night.life.fireflies), walked into
 * for a small find of the bush pool. Out by day too as far as the shared records go: the moves and the page see to the night.
 */
export const NIGHT_KINDS = ['firefly'];
const SPOTS = Object.fromEntries([...new Set([...Object.keys(SHAKE_SPOTS), ...Object.keys(FIREFLY_SPOTS)])]
    .map((scene) => [scene, { ...SHAKE_SPOTS[scene], ...(FIREFLY_SPOTS[scene] ? { firefly: FIREFLY_SPOTS[scene] } : {}) }]));
const slotsOf = (scene, kind) => (kind === 'firefly' ? T.night.life?.fireflies.slots[scene] : F().slots[scene]?.[kind]) || 0;
/** The tiers of a pool, the commonest first ('junk' is the Material tier). */
export const TIERS = ['junk', 'uncommon', 'rare', 'epic'];
/** The pools: rock, tree, bush, water (the Lake's) and river (the River's), each by tier: { rock: { junk: [ids], ... } }. */
export const POOLS = Object.fromEntries(['rock', 'tree', 'bush', 'water', 'river'].map((source) => [source,
    Object.fromEntries(TIERS.map((tier) => [tier, CARD_IDS.filter((id) => CARDS[id].kind === 'material' && CARDS[id].source === source && CARDS[id].rarity === tier)]))]));
/** The treasures of a pool (one find in T.forage.treasureIn). */
export const TREASURES_OF = Object.fromEntries(['rock', 'tree', 'bush', 'water', 'river'].map((source) => [source,
    CARD_IDS.filter((id) => CARDS[id].kind === 'treasure' && CARDS[id].source === source)]));

/** The maps things are shaken on, in order. */
export const SHAKE_SCENES = [...new Set([...Object.keys(F().slots), ...Object.keys(T.night.life?.fireflies.slots || {})])];

/** How many sparkles of a kind a map has at once (0: none): never more than it has of them. */
export const shakeSlots = (scene, kind) => Math.min(SPOTS[scene]?.[kind]?.length || 0, slotsOf(scene, kind));

/** Every slot of every map: [{ scene, kind, slot }]. */
export const ALL_SLOTS = SHAKE_SCENES.flatMap((scene) => [...SHAKE_KINDS, ...NIGHT_KINDS].flatMap((kind) =>
    Array.from({ length: shakeSlots(scene, kind) }, (_, slot) => ({ scene, kind, slot }))));

/** The shared record's name of a slot: 'forest.tree.12'. */
export const shakeKey = (scene, kind, slot) => `${scene}.${kind}.${slot}`;

/**
 * The sparkle of a slot at its `gen`: { scene, kind, slot, gen, spot (the thing's index), at: [x, y] (its foot),
 * stand: [x, y] (where it is shaken from), night (out at night only: fireflies) }, the same for everybody; or null for a slot or gen there is not.
 */
export function shakeAt(scene, kind, slot, gen) {
    const n = shakeSlots(scene, kind);
    if (!Number.isInteger(slot) || slot < 0 || slot >= n || !Number.isInteger(gen) || gen < 0) return null;
    const mine = SPOTS[scene][kind].map((at, spot) => ({ at, spot })).filter((_, i) => i % n === slot);
    // two halves of the slot's things, taken by turns: the next sparkle is never where the last one was
    const half = mine.filter((_, i) => i % 2 === gen % 2);
    const from = half.length ? half : mine;
    const pick = from[makeRng(hashSeed('shake', scene, kind, slot, gen)).int(from.length)];
    return { scene, kind, slot, gen, spot: pick.spot, at: pick.at.slice(0, 2), stand: pick.at.slice(2, 4), ...(NIGHT_KINDS.includes(kind) ? { night: true } : {}) };
}

/**
 * How long a shaken thing takes to sparkle again with `online` players about: T.forage.respawnMs alone,
 * shorter the more there are (÷ √n), never under T.forage.respawnMinMs. Rounded to the minute.
 */
export function respawnFor(online) {
    const n = Math.max(1, Math.floor(online) || 1);
    return Math.max(F().respawnMinMs, Math.round(F().respawnMs / Math.sqrt(n) / 60000) * 60000);
}

/** The sparkle a slot holds now, from its shared record ({ gen, back }, or nothing if never shaken); null while it regrows. */
export function shakeStanding(scene, kind, slot, rec, now) {
    if ((rec?.back ?? 0) > now) return null;
    return shakeAt(scene, kind, slot, rec?.gen ?? 0);
}

/** The pool a kind of thing is shaken out of. */
export const poolOf = (kind) => (kind === 'tree' ? 'tree' : kind === 'bush' || kind === 'firefly' ? 'bush' : 'rock');

/**
 * The tier drawn with `rng` from `odds` (% each; what is left over is nothing: null). `more` (1.1: 10% more)
 * makes every tier but the commonest that much likelier, taken from nothing.
 */
export function rollTier(rng, odds, more = 1) {
    let roll = rng.next() * 100;
    for (const tier of [...TIERS].reverse()) {          // the rarest first
        const pct = (odds[tier] || 0) * (tier === 'junk' ? 1 : more);
        if (roll < pct) return tier;
        roll -= pct;
    }
    return null;
}

/**
 * What falls out of a shake: the card's id and its tier ('treasure' for a treasure), or null for nothing.
 * Drawn from the shaker's save seed and the slot's record, so it is the same on the page and the server.
 * `more`: the Golden Acorn's share (1 + foragePct / 100).
 */
export function rollShake(seed, key, gen, kind, more = 1) {
    const source = poolOf(kind);
    const luck = makeRng(hashSeed(seed, 'shake-treasure', key, gen));
    if (TREASURES_OF[source].length && luck.next() * F().treasureIn < 1) return { id: luck.pick(TREASURES_OF[source]), tier: 'treasure' };
    const rng = makeRng(hashSeed(seed, 'shake', key, gen));
    const tier = rollTier(rng, kind === 'firefly' ? T.night.life.fireflies.odds : F().odds, more);
    if (!tier || !POOLS[source][tier].length) return null;
    return { id: rng.pick(POOLS[source][tier]), tier };
}

/**
 * A material fished up (rng: the cast's own): one of the Lake's water pool, or the River's (`pool` 'river'),
 * its tier by T.forage.water (the same chances at both).
 */
export function rollWater(rng, pool = 'water') {
    const tier = rollTier(rng, F().water) || 'junk';
    return rng.pick(POOLS[pool][tier].length ? POOLS[pool][tier] : POOLS[pool].junk);
}

/**
 * What opening Geode number `no` of a save gives: a gem (an Epic), or it breaks into a rock material
 * of a lower tier. Another kind of geode (geodeCutOf: the Small Geode) by its own `odds` ({ gem, uncommon, junk }) and
 * its own draws (`key`: its id), from the same pools. @returns { id, gem: boolean }
 */
export function crackGeode(seed, no, odds = F().geode, key = 'geode') {
    const rng = makeRng(hashSeed(seed, key, no));
    const kinds = ['gem', 'uncommon', 'junk'];
    const kind = kinds[rng.weighted(kinds.map((k) => odds[k] || 0))];
    if (kind === 'gem') return { id: rng.pick(F().gems), gem: true };
    return { id: rng.pick(POOLS.rock[kind]), gem: false };
}
/** What the geode cutter cracks (js/game/ops.js openGeode), the Geode first. */
export const GEODES = ['geode', 'small_geode'];
/**
 * The geode cutter's price and odds for a kind (T.mining.geodeCut; the Geode's odds T.forage.geode), and the save's
 * counter of those cracked (save.counters): { id, coins, odds, counter }, or null for what it does not crack.
 */
export function geodeCutOf(id) {
    const cut = T.mining?.geodeCut;
    if (!cut) return null;
    if (id === 'geode') return { id, coins: cut.coins, odds: F().geode, counter: 'geode' };
    if (id === 'small_geode' && cut.small_geode) return { id, coins: cut.small_geode.coins, odds: cut.small_geode.odds, counter: 'smallGeode' };
    return null;
}

/** Text for a chance in %, as a decimal however small: 0.0001%. */
/** A material tier's name: the first is Common (the rarity's own name, Material, is for "a material at all", as in a pack's odds). */
export const tierName = (t) => (t === 'junk' ? 'Common' : RARITY[t].name);

export function pctText(pct) {
    if (pct >= 1) return `${+pct.toFixed(2)}%`;
    const digits = Math.max(2, Math.ceil(-Math.log10(pct)) + 1);
    return `${+pct.toFixed(digits)}%`;
}

/** The order of a tier, for sorting (RARITY's). */
export const tierOrder = (tier) => RARITY[tier]?.order ?? 0;
