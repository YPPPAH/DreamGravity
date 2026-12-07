// Fishing at the Lake: what a cast hooks, how hard the needle game is for it, and fishing mastery.
// Pure: the same on the page and the server. The moves are in js/game/ops.js (fishCast, fishReel,
// fishAuto, sellFish); the numbers in js/data/tuning.js (T.fishing).
import { T, RARITY } from '../data/tuning.js';
import { CARDS, CARD_IDS } from '../data/cards.js';
import { hashSeed, makeRng } from './rng.js';

const F = () => T.fishing;
const byRarity = (kind, element = null) => {
    const out = {};
    for (const id of CARD_IDS) if (CARDS[id].kind === kind && (!element || CARDS[id].element === element)) (out[CARDS[id].rarity] ||= []).push(id);
    return out;
};
const FISH = byRarity('fish');
const WATER_CREATURES = byRarity('creature', 'water');
/** The water's own material (Driftwood). */
export const WATER_MATERIAL = CARD_IDS.find((id) => CARDS[id].kind === 'material' && CARDS[id].rarity === 'junk' && CARDS[id].element === 'water');
/** Every fish there is, the commonest first. */
export const FISH_IDS = Object.keys(F().fish).flatMap((r) => FISH[r] || []);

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
 * ever caught (-1: none yet) and `bestFish` that fish, `fish` how many fish it caught in all, `xp` its mastery XP.
 */
export function boardStats(save) {
    let best = -1, bestFish = null, fish = 0;
    for (const id of FISH_IDS) {
        const n = save.index?.[id]?.n || 0;
        if (!n) continue;
        fish += n;
        const order = RARITY[CARDS[id].rarity].order;
        if (order >= best) { best = order; bestFish = id; }
    }
    return { best, bestFish, fish, xp: save.fishing?.xp || 0 };
}

/**
 * The leaderboard's tabs, each an order of its rows ({ user, best, fish, xp }), the first first: the
 * rarest best catch, the most fish caught, the most mastery XP; even, by the next thing, then by account
 * (as tools/supabase/schema.sql orders them).
 */
const byUser = (a, b) => (a.user < b.user ? -1 : a.user > b.user ? 1 : 0);
export const BOARDS = {
    best: (a, b) => b.best - a.best || b.fish - a.fish || byUser(a, b),
    most: (a, b) => b.fish - a.fish || b.best - a.best || byUser(a, b),
    mastery: (a, b) => b.xp - a.xp || b.fish - a.fish || byUser(a, b),
};

export const perksOf = (level) => ({ rare: 1 + (level - 1) * F().rarePerLevel / 100, zone: (level - 1) * F().zonePerLevel });

// ------------------------------------------------------------------ a cast
const RARE = new Set(['uncommon', 'rare', 'superior']);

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

/** In how many casts of a hundred each kind of catch comes (the rarer kinds less when the rod fishes by itself). */
export function poolOdds(auto = false) {
    const k = auto ? F().auto.rarePct / 100 : 1;
    const w = Object.entries(F().pool).map(([kind, n]) => [kind, kind === 'fish' || kind === 'junk' ? n : n * k]);
    const all = w.reduce((a, [, n]) => a + n, 0);
    return w.map(([kind, n]) => [kind, n * 100 / all]);
}

/**
 * What cast number `no` of a save hooks: { kind: 'card', id, rarity } (a fish, Driftwood, a Forge Charm or a
 * water creature) or { kind: 'pack', pack, rarity }. `rarity` sets the needle
 * game ('junk' for what is not a fish or creature).
 */
export function rollCatch(seed, no, level = 1, auto = false, more = 1) {
    const rng = makeRng(hashSeed(seed, 'fish', no));
    const pool = poolOdds(auto);
    const kind = pool[rng.weighted(pool.map(([, n]) => n))][0];
    if (kind === 'fish') {
        const odds = fishOdds(level, auto, more);
        const rarity = odds[rng.weighted(odds.map(([, n]) => n))][0];
        return { kind: 'card', id: rng.pick(FISH[rarity]), rarity };
    }
    if (kind === 'creature') {
        const tiers = Object.entries(F().creature).filter(([r]) => WATER_CREATURES[r]?.length);
        const rarity = tiers[rng.weighted(tiers.map(([, n]) => n))][0];
        return { kind: 'card', id: rng.pick(WATER_CREATURES[rarity]), rarity };
    }
    if (kind === 'junk') return { kind: 'card', id: WATER_MATERIAL, rarity: 'junk' };
    if (kind === 'charm') return { kind: 'card', id: T.upgrade.charm, rarity: 'junk' };
    return { kind: 'pack', pack: F().pack, rarity: 'junk' };
}

/** The needle game for a rarity at a mastery level, with a rod's `zone` more: { zonePct, sweepMs, hits }. */
export function needleOf(rarity, level = 1, zone = 0) {
    const r = F().zonePct[rarity] != null ? rarity : 'junk';
    return { zonePct: Math.min(60, F().zonePct[r] + perksOf(level).zone + zone), sweepMs: F().sweepMs[r], hits: F().hits };
}

/** The mastery XP a catch gives (half when the rod fished by itself). */
export function catchXp(c, auto = false) {
    const base = c.kind === 'card' && CARDS[c.id].kind === 'fish' ? F().xp[c.rarity] ?? F().xpOther : F().xpOther;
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
