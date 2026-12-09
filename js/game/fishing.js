// Fishing at the Lake: what a cast hooks, how hard the needle game is for it, and fishing mastery.
// Pure: the same on the page and the server. The moves are in js/game/ops.js (fishCast, fishReel,
// fishAuto, sellFish); the numbers in js/data/tuning.js (T.fishing).
import { T, RARITY } from '../data/tuning.js';
import { CARDS, CARD_IDS } from '../data/cards.js';
import { hashSeed, makeRng } from './rng.js';
import { rollWater } from './forage.js';
import { isOpen } from './player.js';

const F = () => T.fishing;
const byRarity = (kind, element = null) => {
    const out = {};
    for (const id of CARD_IDS) if (CARDS[id].kind === kind && (!element || CARDS[id].element === element)) (out[CARDS[id].rarity] ||= []).push(id);
    return out;
};
const FISH = byRarity('fish');
const WATER_CREATURES = byRarity('creature', 'water');
/** The water's own material (Driftwood). */
export const WATER_MATERIAL = CARD_IDS.find((id) => CARDS[id].kind === 'material' && CARDS[id].rarity === 'junk' && !CARDS[id].wild && CARDS[id].element === 'water');
/** Every fish there is, the commonest first. */
export const FISH_IDS = Object.keys(F().fish).flatMap((r) => FISH[r] || []);
/** The treasures a cast can fish up (one cast in T.fishing.treasureIn): the water's. */
export const TREASURE_IDS = CARD_IDS.filter((id) => CARDS[id].kind === 'treasure' && CARDS[id].source === 'water');

// ------------------------------------------------------------------ mastery
/** XP from level L to L + 1. */
export const masteryXpFor = (L) => F().xpBase + F().xpStep * (L - 1);

/** Mastery from its XP: { level, into, need, max } (need 0 at the top). */
export function masteryInfo(xp) {
    let level = 1;
    let left = Math.max(0, Math.floor(xp || 0));
    while (level < F().maxLevel && left >= masteryXpFor(level)) { left -= masteryXpFor(level); level++; }
    const max = level >= F().maxLevel;
    return { level, into: max ? 0 : left, need: max ? 0 : masteryXpFor(level), max };
}
export const masteryLevel = (xp) => masteryInfo(xp).level;

/** What reaching levels above `from` up to `to` gives (T.fishing.track): [{ level, packs?, items?, coins? }]. */
export const trackBetween = (from, to) => Object.entries(F().track).map(([lv, r]) => ({ level: Number(lv), ...r })).filter((r) => r.level > from && r.level <= to);

/** Whether a save may go to the River: the Lake open (the player's level) and fishing mastery T.fishing.river.mastery. */
export const riverOpen = (save) => isOpen(save, 'lake') && masteryLevel(save?.fishing?.xp || 0) >= F().river.mastery;

/** The rod a save fishes with: { id, name, mastery, price, zone, rare, autoMs } (the best bought; the wooden one at first). */
export const rodOf = (save) => { const id = T.fishing.rods[save?.fishing?.rod] ? save.fishing.rod : 'wooden'; return { id, ...T.fishing.rods[id] }; };
/** The rods in order, the plainest first. */
export const ROD_IDS = Object.keys(T.fishing.rods);
/** The bait a cast by hand would use now: its id while one is chosen and held, else null. */
export const baitOf = (save) => { const b = save?.fishing?.use; return b && T.fishing.bait[b] && save.fishing.bait?.[b] > 0 ? b : null; };

/** The perks of a mastery level: rarer things x`rare`, the zone + `zone` points of %. */
/** Whether a save's fishing mastery lets it buy a bait (some bait needs a level: T.fishing.bait[...].mastery). */
export const baitOpen = (save, id) => masteryLevel(save.fishing.xp) >= (T.fishing.bait[id]?.mastery || 1);

/**
 * What a save stands on the fishing leaderboard with: `best` the order of the rarest rarity of fish it
 * ever caught (-1: none yet), `bestFish` the dearest fish of it and `bestN` how many of that rarity it
 * caught, `fish` how many fish it caught in all, `xp` its mastery XP (all of it: no top level caps it).
 */
export function boardStats(save) {
    let best = -1, bestFish = null, bestN = 0, fish = 0;
    for (const id of FISH_IDS) {
        const n = save.index?.[id]?.n || 0;
        if (!n) continue;
        fish += n;
        const order = RARITY[CARDS[id].rarity].order;
        if (order > best) { best = order; bestFish = id; bestN = 0; }
        if (order === best) {
            bestN += n;
            if (CARDS[id].price > CARDS[bestFish].price) bestFish = id;
        }
    }
    return { best, bestFish, bestN, fish, xp: save.fishing?.xp || 0 };
}

/**
 * What a save stands on the day's leaderboard with (it starts anew at each day's change, midnight UTC):
 * `best` the weight of the heaviest fish caught on `dateKey` in grams (-1: none) and `bestFish` that fish,
 * `fish` how many fish, `xp` the mastery XP got that day. (`bestN` is no longer used: 0.)
 */
export function dayStats(save, dateKey) {
    const t = save.fishing?.today;
    return t && t.d === dateKey && t.fish ? { best: t.g, bestFish: t.bestFish, bestN: 0, fish: t.fish, xp: t.xp }
        : { best: -1, bestFish: null, bestN: 0, fish: 0, xp: t && t.d === dateKey ? t.xp : 0 };
}

/** Counts a catch in the day's numbers (save.fishing.today): a fish of `id` weighing `g` grams (id null: none), `xp` mastery XP. */
export function countToday(save, dateKey, id, xp, g = 0) {
    const t = save.fishing.today?.d === dateKey ? save.fishing.today : { d: dateKey, g: 0, bestFish: null, fish: 0, xp: 0 };
    t.xp += xp;
    if (id && FISH_IDS.includes(id)) {
        t.fish += 1;
        if (!t.bestFish || g > t.g) { t.g = g; t.bestFish = id; }
    }
    save.fishing.today = t;
}

/**
 * The leaderboard's tabs, each comparing two rows ({ user, best, bestN, fish, xp }), the first first:
 * Best catch: the heaviest fish (best: grams); Most fish: the most, then the heaviest; Mastery: the most XP. Rows even on all of it share a place (boardRanks); in the list they go by account.
 * (tools/supabase/schema.sql orders them the same.)
 */
export const BOARDS = {
    best: (a, b) => b.best - a.best || (b.bestN || 0) - (a.bestN || 0),
    most: (a, b) => b.fish - a.fish || b.best - a.best || (b.bestN || 0) - (a.bestN || 0),
    mastery: (a, b) => b.xp - a.xp,
};
const byUser = (a, b) => (a.user < b.user ? -1 : a.user > b.user ? 1 : 0);
/** A tab's rows in order, each with its place `k` (1, 1, 3: rows even share one). */
export function boardRanks(rows, tab) {
    const order = BOARDS[tab];
    const sorted = rows.slice().sort((a, b) => order(a, b) || byUser(a, b));
    let k = 0;
    return sorted.map((r, i) => { if (!i || order(sorted[i - 1], r)) k = i + 1; return { ...r, k }; });
}

export const perksOf = (level) => ({ rare: 1 + (level - 1) * F().rarePerLevel / 100, zone: (level - 1) * F().zonePerLevel });

// ------------------------------------------------------------------ a cast
const RARE = new Set(['uncommon', 'rare', 'superior', 'epic']);

/**
 * In how many casts of a hundred each fish rarity comes, with the mastery perk, the auto rod's handicap,
 * and `more` (the rod's and the bait's x rare).
 */
export function fishOdds(level, auto = false, more = 1) {
    const k = perksOf(level).rare * (auto ? F().auto.rarePct / 100 : 1) * more;
    const w = Object.entries(F().fish).filter(([r]) => FISH[r]?.length).map(([r, n]) => [r, RARE.has(r) ? n * k : n]);
    const all = w.reduce((a, [, n]) => a + n, 0);
    return w.map(([r, n]) => [r, n * 100 / all]);
}

/** The packs a cast can hook at a mastery level: [[pack, weight]] (T.fishing.packs). */
export const packsAt = (level = 1) => Object.entries(F().packs).filter(([, p]) => level >= p.mastery).map(([id, p]) => [id, p.weight]);

/**
 * In how many casts of a hundred each kind of catch comes at a mastery level (the packs open at it
 * together), the rarer kinds less when the rod fishes by itself.
 */
export function poolOdds(auto = false, level = 1) {
    const k = auto ? F().auto.rarePct / 100 : 1;
    const pool = { ...F().pool, pack: packsAt(level).reduce((a, [, n]) => a + n, 0) };
    const w = Object.entries(pool).map(([kind, n]) => [kind, kind === 'fish' || kind === 'junk' ? n : n * k]);
    const all = w.reduce((a, [, n]) => a + n, 0);
    return w.map(([kind, n]) => [kind, n * 100 / all]);
}

/**
 * What a fish of `rarity` hooked at cast `no` weighs, in grams: its own draw (the cast's other draws stay as
 * they were), weighed `big` times with the heaviest kept (T.fishing.bait[...].big).
 */
export function fishGrams(seed, no, rarity, big = 1) {
    const [lo, hi] = F().kg[rarity] || F().kg.common;
    const rng = makeRng(hashSeed(seed, 'kg', no));
    let u = 0;
    for (let i = 0; i < Math.max(1, big); i++) u = Math.max(u, rng.next());
    return Math.round((lo + (hi - lo) * u ** F().kgSkew) * 1000);
}
/** A weight in grams as the page writes it: '3.42 kg' (under 10 kg two decimals, else one). */
export const kgText = (g) => `${(g / 1000).toFixed(g < 10000 ? 2 : 1)} kg`;

/**
 * What cast number `no` of a save hooks: { kind: 'card', id, rarity, g (a fish's weight) } (a fish, Driftwood, a Forge Charm, a
 * water creature or a treasure) or { kind: 'pack', pack, rarity }. `rarity` sets the needle
 * game ('junk' for what is not a fish, creature or treasure).
 */
export function rollCatch(seed, no, level = 1, auto = false, more = 1, big = 1) {
    // a treasure: its own draw (the same chance for every cast, nothing changes it)
    const luck = makeRng(hashSeed(seed, 'treasure', no));
    if (TREASURE_IDS.length && luck.next() * F().treasureIn < 1) return { kind: 'card', id: luck.pick(TREASURE_IDS), rarity: 'treasure' };
    const rng = makeRng(hashSeed(seed, 'fish', no));
    const pool = poolOdds(auto, level);
    const kind = pool[rng.weighted(pool.map(([, n]) => n))][0];
    if (kind === 'fish') {
        const odds = fishOdds(level, auto, more);
        const rarity = odds[rng.weighted(odds.map(([, n]) => n))][0];
        return { kind: 'card', id: rng.pick(FISH[rarity]), rarity, g: fishGrams(seed, no, rarity, big) };
    }
    if (kind === 'creature') {
        const tiers = Object.entries(F().creature).filter(([r]) => WATER_CREATURES[r]?.length);
        const rarity = tiers[rng.weighted(tiers.map(([, n]) => n))][0];
        return { kind: 'card', id: rng.pick(WATER_CREATURES[rarity]), rarity };
    }
    if (kind === 'junk') return { kind: 'card', id: rollWater(rng), rarity: 'junk' };          // (a material of the water's pool: js/game/forage.js)
    if (kind === 'charm') return { kind: 'card', id: T.upgrade.charm, rarity: 'junk' };
    const packs = packsAt(level);
    return { kind: 'pack', pack: packs[rng.weighted(packs.map(([, n]) => n))][0], rarity: 'junk' };
}

/** The needle game for a rarity at a mastery level, with a rod's `zone` more: { zonePct, sweepMs, hits }. */
export function needleOf(rarity, level = 1, zone = 0) {
    const r = F().zonePct[rarity] != null ? rarity : 'junk';
    return { zonePct: Math.min(60, F().zonePct[r] + perksOf(level).zone + zone), sweepMs: F().sweepMs[r], hits: F().hits };
}

/** The mastery XP a catch gives (half when the rod fished by itself). */
export function catchXp(c, auto = false) {
    const base = c.kind !== 'card' ? F().xpOther : CARDS[c.id].kind === 'treasure' ? F().xpTreasure
        : CARDS[c.id].kind === 'fish' ? F().xp[c.rarity] ?? F().xpOther : F().xpOther;
    return Math.round(base * (auto ? F().auto.xpPct / 100 : 1));
}

/**
 * The cards landing a catch makes, in order: the catch itself when it is a card, then what the mastery
 * levels it reaches give on the track. (The same list numbers them first: mintPlan.)
 */
export function catchCards(save, c, auto = false) {
    const out = c.kind === 'card' ? [c.id] : [];
    const xp = save.fishing.xp;
    for (const r of trackBetween(masteryLevel(xp), masteryLevel(xp + catchXp(c, auto)))) {
        for (const [id, n] of Object.entries(r.cards || {})) for (let i = 0; i < n; i++) out.push(id);
    }
    return out;
}
