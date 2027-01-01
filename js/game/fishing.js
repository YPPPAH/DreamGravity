// Fishing at the Lake and the River: what a cast hooks, how hard the needle game is for it, and fishing level.
// The River (`water` 'river') plays the same, with its own fish and finds, and the fish run (riverRun).
// Pure: the same on the page and the server. The moves are in js/game/ops.js (fishCast, fishReel,
// fishAuto, sellFish); the numbers in js/data/tuning.js (T.fishing).
import { T, RARITY } from '../data/tuning.js';
import { CARDS, CARD_IDS } from '../data/cards.js';
import { hashSeed, makeRng } from './rng.js';
import { rollWater } from './forage.js';
import { isOpen } from './player.js';
import { RIVER_SPOTS } from '../data/river-spots.js';
import { treasurePct } from './event.js';

const F = () => T.fishing;
const byRarity = (kind, element = null) => {
    const out = {};
    for (const id of CARD_IDS) if (CARDS[id].kind === kind && (!element || CARDS[id].element === element)) (out[CARDS[id].rarity] ||= []).push(id);
    return out;
};
/** The waters fished: the Lake's and the River's. A fish is of one of them (its card's `water`; none: the Lake). */
export const WATERS = ['lake', 'river'];
export const waterOf = (id) => CARDS[id]?.water || 'lake';
const fishBy = (water) => {
    const out = {};
    for (const id of CARD_IDS) if (CARDS[id].kind === 'fish' && waterOf(id) === water) (out[CARDS[id].rarity] ||= []).push(id);
    return out;
};
const FISH_OF = Object.fromEntries(WATERS.map((w) => [w, fishBy(w)]));
const FISH = FISH_OF.lake;
// The water creatures a cast may hook, by rarity (the fish run's own creatures, `run`, are hooked only there; js/game/uses.js reads it too)
export const WATER_CREATURES = (() => { const out = {}; for (const id of CARD_IDS) if (CARDS[id].kind === 'creature' && CARDS[id].element === 'water' && !CARDS[id].run) (out[CARDS[id].rarity] ||= []).push(id); return out; })();
/** The fish run's own creatures. */
export const RUN_CREATURES = CARD_IDS.filter((id) => CARDS[id].kind === 'creature' && CARDS[id].run);
/** The water's own material (Driftwood). */
export const WATER_MATERIAL = CARD_IDS.find((id) => CARDS[id].kind === 'material' && CARDS[id].rarity === 'junk' && !CARDS[id].wild && CARDS[id].element === 'water');
/** The fish of a water, the commonest first. */
export const fishOf = (water = 'lake') => Object.keys(F().fish).flatMap((r) => FISH_OF[water][r] || []);
/** Every fish there is (the Lake's, then the River's), the commonest first of each. */
export const FISH_IDS = WATERS.flatMap((w) => fishOf(w));
/** The treasures a cast can fish up (one cast in T.fishing.treasureIn): the Lake's (source 'water'), and the River's. */
export const TREASURE_IDS = CARD_IDS.filter((id) => CARDS[id].kind === 'treasure' && CARDS[id].source === 'water');
const TREASURES_OF = { lake: TREASURE_IDS, river: CARD_IDS.filter((id) => CARDS[id].kind === 'treasure' && CARDS[id].source === 'river') };
/** The key a set of a water's fish of a rarity is kept under (save.fishing.sets): 'common', 'river:common'. */
export const setKey = (water, rarity) => (water === 'lake' ? rarity : `${water}:${rarity}`);
/** What catching every fish of a water's rarity gives: { coins, packs } (each water its own), or undefined. */
export const setOf = (water, rarity) => (water === 'river' ? F().river.sets : F().sets)[rarity];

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

/** Whether a save may go to the River: the Lake open (the player's level) and fishing level T.fishing.river.mastery. */
export const riverOpen = (save) => isOpen(save, 'lake') && masteryLevel(save?.fishing?.xp || 0) >= F().river.mastery;

/** The rod a save fishes with: { id, name, mastery, price, zone, rare, autoMs } (the best bought; the wooden one at first). */
export const rodOf = (save) => { const id = T.fishing.rods[save?.fishing?.rod] ? save.fishing.rod : 'wooden'; return { id, ...T.fishing.rods[id] }; };
/** How long the rod by itself waits for a catch at `now`: its own autoMs, less while Smoked Fish runs, less with the Golden Reel held. */
export const autoMsOf = (save, now = 0) => Math.round(rodOf(save).autoMs * (100 - (dishOn(save, 'smoked_fish', now) ? T.items.smoked_fish.autoPct : 0) - treasurePct(save, 'autoPct', now || undefined)) / 100);
/** Whether a dish (T.items) is running for a save at `now`. */
export const dishOn = (save, id, now) => Boolean(save?.boosts?.[id] && save.boosts[id].until > now);
/** The rods in order, the plainest first. */
export const ROD_IDS = Object.keys(T.fishing.rods);
/** The rods built at the mill's rod workshop (not sold), in order: the Leaping Salmon Rod, then each made of the one before. */
export const BUILT_IDS = ROD_IDS.filter((id) => T.fishing.rods[id].built);
/** The next rod to build for one with `rod` in hand: the first built rod above it (null: none left). */
export const nextBuilt = (rod) => BUILT_IDS.find((id) => ROD_IDS.indexOf(id) > ROD_IDS.indexOf(T.fishing.rods[rod] ? rod : 'wooden')) || null;
/** The rod parts the fish run gives one with `rod` in hand: the next rod's to build (the Storm parts only with the Leaping
 *  Salmon Rod in hand, the Abyss parts only with the Stormcaller Rod: nobody gathers parts for a rod they cannot build yet),
 *  and one cast in its run in how many a part comes. */
export function partsWanted(rod) {
    const next = nextBuilt(rod);
    return next ? { rod: next, parts: T.fishing.rods[next].parts || [], partIn: T.fishing.rods[next].partIn || F().river.run.partIn } : { rod: null, parts: [], partIn: 0 };
}

// ------------------------------------------------------------------ the River's fish run
/** Where the fish run is at `now`: { at: [x, y], r, i (its spot), until } (every player sees the same). */
export function runAt(now) {
    const R = F().river.run;
    const turn = Math.floor(now / R.moveMs);
    const n = RIVER_SPOTS.runs.length;
    // every n turns visit each spot once, in a shuffled order; never twice in a row at the same spot (a new
    // round that would start where the last ended starts with its second instead)
    const round = (b) => {
        const order = [...Array(n).keys()];
        for (let k = n - 1; k > 0; k--) { const j = hashSeed('fish-run', b, k) % (k + 1); [order[k], order[j]] = [order[j], order[k]]; }
        return order;
    };
    const b = Math.floor(turn / n);
    const order = round(b);
    if (n > 2 && order[0] === round(b - 1)[n - 1]) [order[0], order[1]] = [order[1], order[0]];
    const i = order[turn - b * n];
    return { at: RIVER_SPOTS.runs[i], r: R.r, i, until: (turn + 1) * R.moveMs };
}
/** Whether a float at [x, y] lies in the fish run at `now`, for a save (the Leaping Salmon Rod's owner: `runWide` times as wide). */
export function inRun(save, at, now) {
    if (!Array.isArray(at) || at.length !== 2 || !at.every(Number.isFinite)) return false;
    const run = runAt(now);
    return Math.hypot(at[0] - run.at[0], at[1] - run.at[1]) <= run.r * (rodOf(save).runWide || 1);
}
/** The fishing XP a catch is multiplied by: the run's (and the Feast's on it), Grilled Dace's. */
export function xpTimes(save, c, now = 0) {
    let k = 1;
    if (c?.run) k *= F().river.run.xpPct / 100 * (dishOn(save, 'feast', now) ? T.items.feast.runTimes : 1);
    if (dishOn(save, 'grilled_dace', now)) k *= (100 + T.items.grilled_dace.fishXpPct) / 100;
    return k;
}
/** The otter a cast into the run hooks: its rarity (by `weight`) and one of its skins. */
function rollOtter(rng) {
    const O = F().river.otters;
    const rarities = Object.keys(O).filter((r) => O[r]?.weight);
    const rarity = rarities[rng.weighted(rarities.map((r) => O[r].weight))];
    return { rarity, skin: rng.pick(O[rarity].skins) };
}
/** The bait a cast by hand would use now: its id while one is chosen and held, else null. */
export const baitOf = (save) => { const b = save?.fishing?.use; return b && T.fishing.bait[b] && save.fishing.bait?.[b] > 0 ? b : null; };

/** The perks of a mastery level: rarer things x`rare`, the zone + `zone` points of %. */
/** Whether a save's fishing level lets it buy a bait (some bait needs a level: T.fishing.bait[...].mastery). */
export const baitOpen = (save, id) => masteryLevel(save.fishing.xp) >= (T.fishing.bait[id]?.mastery || 1);

/**
 * How many fish of `id` a save really caught (by hand, by the rod by itself, by its otters): not bought or
 * given (save.fishing.caught: { id: n }). A save from before that was kept has only its index's counts (every
 * fish got): the best known, so they stand in for it.
 */
export function caughtOf(save, id) {
    const c = save?.fishing?.caught;
    return c && typeof c === 'object' ? (Number.isInteger(c[id]) && c[id] > 0 ? c[id] : 0) : (save?.index?.[id]?.n || 0);
}
/** The caught counts a save from before they were kept starts with: its index's (every fish got so far). */
export const caughtFromIndex = (save) => Object.fromEntries(FISH_IDS.filter((id) => save?.index?.[id]?.n > 0).map((id) => [id, save.index[id].n]));
/** Makes sure save.fishing.caught is kept from now on (an old save's made from its index, before more fish come in any way). */
export function keepCaught(save) {
    if (!save?.fishing) return;
    const c = save.fishing.caught;
    if (!c || typeof c !== 'object' || Array.isArray(c)) save.fishing.caught = caughtFromIndex(save);
}
/** Counts a fish of `id` as really caught (anything else: nothing). */
export function countCaught(save, id) {
    if (!FISH_IDS.includes(id) || !save?.fishing) return;
    keepCaught(save);
    save.fishing.caught[id] = (save.fishing.caught[id] || 0) + 1;
}

/**
 * What a save stands on the fishing leaderboard with: `best` the order of the rarest rarity of fish it
 * ever caught (-1: none yet), `bestFish` the dearest fish of it and `bestN` how many of that rarity it
 * caught, `fish` how many fish it caught in all, `xp` its fishing XP (all of it: no top level caps it).
 */
export function boardStats(save) {
    let best = -1, bestFish = null, bestN = 0, fish = 0;
    for (const id of FISH_IDS) {
        const n = caughtOf(save, id);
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
 * `fish` how many fish, `xp` the fishing XP got that day. (`bestN` is no longer used: 0.)
 */
export function dayStats(save, dateKey) {
    const t = save.fishing?.today;
    return t && t.d === dateKey && t.fish ? { best: t.g, bestFish: t.bestFish, bestN: 0, fish: t.fish, xp: t.xp }
        : { best: -1, bestFish: null, bestN: 0, fish: 0, xp: t && t.d === dateKey ? t.xp : 0 };
}

/**
 * The numbers of all time for the leaderboard's All time tabs (as dayStats): the heaviest fish ever (its kind's
 * heaviest, as the index keeps it), the fish caught in all (caughtOf: not those bought) and the fishing XP in all.
 */
export function everStats(save) {
    let best = -1, bestFish = null, fish = 0;
    for (const id of FISH_IDS) {
        const n = caughtOf(save, id);
        if (!n) continue;
        const ix = save.index?.[id] || {};
        fish += n;
        if ((ix.g || 0) > best) { best = ix.g || 0; bestFish = id; }
    }
    return { best: fish ? best : -1, bestFish, fish, xp: save.fishing?.xp || 0 };
}

/** Counts a catch in the day's numbers (save.fishing.today): a fish of `id` weighing `g` grams (id null: none), `xp` fishing XP. */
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
const RARE = new Set(['uncommon', 'rare', 'superior', 'epic', 'heroic']);

/**
 * In how many casts of a hundred each fish rarity comes, with the mastery perk, the auto rod's handicap,
 * and `more` (the rod's and the bait's x rare).
 */
export function fishOdds(level, auto = false, more = 1, water = 'lake') {
    const k = perksOf(level).rare * (auto ? F().auto.rarePct / 100 : 1) * more;
    const w = Object.entries(F().fish).filter(([r]) => FISH_OF[water][r]?.length).map(([r, n]) => [r, RARE.has(r) ? n * k : n]);
    const all = w.reduce((a, [, n]) => a + n, 0);
    return w.map(([r, n]) => [r, n * 100 / all]);
}

/** A pack's Mutated Pack (T.packs `of`): { starter: 'mutated', beginner: 'mutated_beginner', ... }. */
const MUTATED_OF = Object.fromEntries(Object.entries(T.packs).filter(([, p]) => p.of).map(([id, p]) => [p.of, id]));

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
 * water creature or a treasure) or { kind: 'pack', pack, rarity }; at the River's fish run (`run`) maybe one of its
 * own: a run creature (a card, `run`), { kind: 'otter', rarity, skin }, { kind: 'part', part } or { kind: 'roe', n }.
 * `rarity` sets the needle game ('junk' for what is not a fish, creature or treasure).
 * opts: `water` ('lake', 'river'), `run` (a cast by hand into the fish run), `otter` (an otter's catch: no treasure),
 * `rod` and `parts` (the save's rod and rod parts held: no part it does not need), `night` (js/game/night.js nightLife:
 * rarer fish, and the night's fish of the water likelier among those of their rarity: T.night.life.fish).
 */
export function rollCatch(seed, no, level = 1, auto = false, more = 1, big = 1, { water = 'lake', run = false, otter = false, rod = null, parts = null, night = false } = {}) {
    // a treasure: its own draw (the same chance for every cast, nothing changes it)
    const luck = makeRng(hashSeed(seed, 'treasure', no));
    const treasures = otter ? [] : TREASURES_OF[water];
    if (treasures.length && luck.next() * F().treasureIn < 1) return { kind: 'card', id: luck.pick(treasures), rarity: 'treasure' };
    // the fish run's own things: their own draws, the rarest first
    if (run) {
        const R = F().river.run;
        const r = makeRng(hashSeed(seed, 'run', no));
        if (RUN_CREATURES.length && r.next() * R.creatureIn < 1) return { kind: 'card', id: r.pick(RUN_CREATURES), rarity: 'superior', run: true };
        if (r.next() * R.otterIn < 1) return { kind: 'otter', ...rollOtter(r), run: true };
        // a part of the next rod to build (js/data/tuning/fishing.js rods), at its own chance (none left to build: none)
        // (its draw made all the same: the cast's other draws are those of any other rod)
        const want = partsWanted(rod), roll = r.next();
        if (want.parts.length && roll * want.partIn < 1) {
            // (that part held already: the cast lands its plain catch)
            const part = r.pick(want.parts);
            if (!(parts?.[part] > 0)) return { kind: 'part', part, rarity: 'rare', run: true };
        }
        if (r.next() * R.roeIn < 1) return { kind: 'roe', n: R.roeN, rarity: 'rare', run: true };
    }
    const rng = makeRng(hashSeed(seed, 'fish', no));
    const pool = poolOdds(auto, level);
    const kind = pool[rng.weighted(pool.map(([, n]) => n))][0];
    const tag = run ? { run: true } : {};
    if (kind === 'fish') {
        const odds = fishOdds(level, auto, more * (night ? nightRare() : 1), water);
        const rarity = odds[rng.weighted(odds.map(([, n]) => n))][0];
        const ids = FISH_OF[water][rarity];
        const id = night ? ids[rng.weighted(ids.map((x) => nightWeight(water, x)))] : rng.pick(ids);
        return { kind: 'card', id, rarity, g: fishGrams(seed, no, rarity, big), ...tag };
    }
    if (kind === 'creature') {
        const tiers = Object.entries(F().creature).filter(([r]) => WATER_CREATURES[r]?.length);
        const rarity = tiers[rng.weighted(tiers.map(([, n]) => n))][0];
        return { kind: 'card', id: rng.pick(WATER_CREATURES[rarity]), rarity, ...tag };
    }
    if (kind === 'junk') return { kind: 'card', id: rollWater(rng, water === 'river' ? 'river' : 'water'), rarity: 'junk', ...tag };      // (a material of the water's pool: js/game/forage.js)
    if (kind === 'charm') return { kind: 'card', id: T.upgrade.charm, rarity: 'junk', ...tag };
    const packs = packsAt(level);
    const pack = packs[rng.weighted(packs.map(([, n]) => n))][0];
    // (sometimes mutated: the Mutated Pack of it, when it has one)
    const mutated = MUTATED_OF[pack] && rng.next() * 100 < (F().packMutatedPct || 0) ? MUTATED_OF[pack] : null;
    return { kind: 'pack', pack: mutated || pack, rarity: 'junk', ...(mutated ? { mutated: true } : {}), ...tag };
}

/** At night: how much likelier the rarer fish are (as a rod's x rare). */
export const nightRare = () => T.night.life.fish.rarePct / 100;
/** The fish of the night of a water (T.night.life.fish), those that are its fish. */
export const nightFish = (water = 'lake') => (T.night.life.fish[water] || []).filter((id) => waterOf(id) === water && CARDS[id]?.kind === 'fish');
/** How much a fish weighs among those of its rarity at night: the night's fish of its water more. */
const nightWeight = (water, id) => (nightFish(water).includes(id) ? T.night.life.fish.weight : 1);

/** The needle game for a rarity at a mastery level, with a rod's `zone` more: { zonePct, sweepMs, hits }. */
export function needleOf(rarity, level = 1, zone = 0) {
    const r = F().zonePct[rarity] != null ? rarity : 'junk';
    return { zonePct: Math.min(60, F().zonePct[r] + perksOf(level).zone + zone), sweepMs: F().sweepMs[r], hits: F().hits };
}

/** The fishing XP a catch gives (half when the rod fished by itself; x`times`: xpTimes). */
export function catchXp(c, auto = false, times = 1) {
    const base = c.kind !== 'card' ? F().xpOther : CARDS[c.id].kind === 'treasure' ? F().xpTreasure
        : CARDS[c.id].kind === 'fish' ? F().xp[c.rarity] ?? F().xpOther : F().xpOther;
    return Math.round(base * (auto ? F().auto.xpPct / 100 : 1) * times);
}

/**
 * The cards landing a catch makes, in order: the catch itself when it is a card, then what the mastery
 * levels it reaches give on the track. (The same list numbers them first: mintPlan.)
 */
export function catchCards(save, c, auto = false, times = 1) {
    const out = c.kind === 'card' ? [c.id] : [];
    const xp = save.fishing.xp;
    for (const r of trackBetween(masteryLevel(xp), masteryLevel(xp + catchXp(c, auto, times)))) {
        for (const [id, n] of Object.entries(r.cards || {})) for (let i = 0; i < n; i++) out.push(id);
    }
    return out;
}
