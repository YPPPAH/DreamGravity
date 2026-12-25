// The pets of the Plaza's pet shop: what a save has of them and what they do. A pet is bought a baby (or earned: EARNED_PETS);
// one follows the player at a time. Its bonus is the tag on its collar (T.pets.tags: the treasures' kinds of bonus), counted
// only for the pet following, only while it is fed (a meal of pet food keeps it fed T.pets.fedMs). Fed on T.pets.growDays
// different days (UTC), it is grown: bigger, and its tag gives more. Once a day it may be patted, for a small gift.
// Pure: the time is always passed in.
//
// save.pets: { have: { <pet>: { tag (a tag kind or null), fedAt (ms of its last meal, or 0), days (days fed), last ('YYYY-MM-DD'
// of its last meal, or null), meal (what it last ate: T.pets.meals, or null) } }, with (the pet following, or null), tags: [kinds
// bought], food ({ <meal>: how many }: the shop's 'plain' and the foods made at the table), patDay ('YYYY-MM-DD' or null) }
import { T } from '../data/tuning.js';
import { PETS } from '../data/pets.js';
import { CARDS, CARD_IDS } from '../data/cards.js';
import { heldOf } from './cards.js';

const DAY = 86400000;
export const dayKey = (now) => new Date(Math.floor(now / DAY) * DAY).toISOString().slice(0, 10);

/** What each tag gives, in words. */
export const TAG_NAMES = { coin: 'More coins', xp: 'More XP', rare: 'More rare fish', auto: 'Faster auto rod', sell: 'More for fish sold', forage: 'Rarer finds', dmg: 'More damage', hp: 'More health' };

/** A save's pets as they start. */
export const newPets = () => ({ have: {}, with: null, tags: [], food: {}, patDay: null });

/** How many meals a save has, of all kinds together. */
export const mealsOf = (save) => Object.values(save.pets?.food || {}).reduce((a, b) => a + b, 0);
/** The best meal a save has (T.pets.meals: the first held), or null. */
export const bestMeal = (save) => T.pets.meals.find((m) => (save.pets?.food?.[m] || 0) > 0) || null;
/** Meals put in (`n` of `meal`). */
export function addMeals(s, meal, n) { s.pets.food[meal] = (s.pets.food[meal] || 0) + n; }

/** A save's pets made sound (anything unknown dropped): what the save normaliser keeps. */
export function cleanPets(p) {
    const out = newPets();
    if (!p || typeof p !== 'object') return out;
    for (const [id, x] of Object.entries(p.have || {})) {
        if (!PETS[id] || !x || typeof x !== 'object') continue;
        out.have[id] = { tag: Object.hasOwn(T.pets.tags, x.tag) ? x.tag : null, fedAt: Number.isFinite(x.fedAt) && x.fedAt > 0 ? x.fedAt : 0,
            days: Number.isInteger(x.days) && x.days > 0 ? x.days : 0, last: typeof x.last === 'string' && /^\d{4}-\d\d-\d\d$/.test(x.last) ? x.last : null,
            meal: T.pets.meals.includes(x.meal) ? x.meal : null };
    }
    out.with = out.have[p.with] ? p.with : null;
    out.tags = [...new Set((Array.isArray(p.tags) ? p.tags : []).filter((t) => Object.hasOwn(T.pets.tags, t)))];
    // (meals were one count before there were kinds of them: those are the shop's plain ones)
    const food = Number.isInteger(p.food) ? { plain: p.food } : p.food && typeof p.food === 'object' ? p.food : {};
    let room = T.pets.foodMost;
    for (const m of T.pets.meals) {
        const n = Number.isInteger(food[m]) ? Math.max(0, Math.min(room, food[m])) : 0;
        if (n) { out.food[m] = n; room -= n; }
    }
    out.patDay = typeof p.patDay === 'string' && /^\d{4}-\d\d-\d\d$/.test(p.patDay) ? p.patDay : null;
    return out;
}

/** The special pets: never sold, earned by what a save shows was done (as the reward clothes, js/game/rewards.js). */
export const EARNED_PETS = {
    // (one of the Treasure rarity: the Swift Boots, a treasure card of the mine's chests, are Epic)
    phoenix: { how: 'Find a treasure.', done: (s) => CARD_IDS.some((id) => CARDS[id].rarity === 'treasure' && s.index?.[id]) },
    slime: { how: 'Shake trees, bushes and stones 1,000 times.', done: (s) => (s.counters?.shake || 0) >= 1000 },
    dragon: { how: 'Beat the Cave’s fifth boss.', done: (s) => (s.progress?.cleared || 0) >= T.stage.areaSize * 5 },
};
/** Gives the special pets a save has earned and has not got (one follows, if none did). @returns their ids */
export function earnPets(s) {
    if (!s.pets) return [];
    const got = Object.keys(EARNED_PETS).filter((id) => !s.pets.have[id] && EARNED_PETS[id].done(s));
    for (const id of got) s.pets.have[id] = { tag: null, fedAt: 0, days: 0, last: null, meal: null };
    if (got.length && !s.pets.with) s.pets.with = got[0];        // (with none following, it follows)
    return got;
}

/** Whether a pet of the save is fed at `now`. */
export const isFed = (save, id, now) => { const x = save.pets?.have?.[id]; return !!x && x.fedAt > 0 && now - x.fedAt < T.pets.fedMs; };
/** Whether a pet of the save is grown. */
export const isGrown = (save, id) => (save.pets?.have?.[id]?.days || 0) >= T.pets.growDays;
/** The pet following the player, or null. */
export const following = (save) => (save.pets?.with && save.pets.have[save.pets.with] ? save.pets.with : null);

/**
 * The % more of `key` (coinPct, xpPct… the treasures' words) the pet following the player gives at `now`: its tag's, if it is
 * fed; more once it is grown.
 */
export function petPct(save, key, now) {
    const id = following(save);
    if (!id || !isFed(save, id, now)) return 0;
    const tag = save.pets.have[id].tag;
    return tag && T.pets.tags[tag] === key ? T.pets.bonus[isGrown(save, id) ? 'grown' : 'baby'] : 0;
}

/** Whether the pet following may be patted at `now` (once a day, UTC). */
export const mayPat = (save, now) => !!following(save) && save.pets.patDay !== dayKey(now);

/** What a pat gives after a `meal` (T.pets.gift: the better the food, the rarer): { material: id } or { pack: id }, from the save's
 * seed and the day (the same on the page and the server). */
export function giftOf(rng, meal = 'plain') {
    const G = T.pets.gift[meal] || T.pets.gift.plain;
    const pick = (weights) => {
        const all = Object.entries(weights), total = all.reduce((n, [, w]) => n + w, 0);
        let roll = rng() * total;
        for (const [k, w] of all) { if (roll < w) return k; roll -= w; }
        return all[all.length - 1][0];
    };
    if (pick(G.odds) === 'pack') return { pack: pick(G.packs) };
    const pool = CARD_IDS.filter((id) => CARDS[id].kind === 'material' && CARDS[id].wild && G.material.includes(CARDS[id].rarity) && !CARDS[id].run && !CARDS[id].made);
    return { material: pool[Math.floor(rng() * pool.length)] };
}

/** The kinds of fish a save holds that a recipe may take (its rarity, any water), the most plentiful first. */
export const fishFor = (save, recipe) => Object.keys(save.stacks || {})
    .filter((id) => CARDS[id]?.kind === 'fish' && CARDS[id].rarity === T.pets.food[recipe].fish[0] && heldOf(save, id) > 0)
    .sort((p, q) => heldOf(save, q) - heldOf(save, p) || (p < q ? -1 : 1));

/** How many batches of a recipe a save can make now (`only`: the kinds of fish the player chose, or null for any): what it holds, and the room for meals (T.pets.foodMost). */
export function batchesOf(save, recipe, only = null) {
    const r = T.pets.food[recipe], st = foodState(save, recipe, only);
    const by = [Math.floor(st.fish.have / r.fish[1]), ...st.needs.map((n) => Math.floor(n.have / n.need)), Math.floor((T.pets.foodMost - mealsOf(save)) / r.makes), T.pets.mixMost];
    return Math.max(0, Math.min(...by));
}

/**
 * What making pet food by a recipe (T.pets.food) takes from a save: { ok, fish: { rarity, need, have }, needs: [{ id, need, have }], use }.
 * Fish of the rarity from any water (`only`: of those kinds alone, the player's choice), the most plentiful first.
 */
export function foodState(save, recipe, only = null) {
    const r = T.pets.food[recipe];
    const kinds = fishFor(save, recipe).filter((id) => !only || only.includes(id));
    const use = {};
    let left = r.fish[1], fishHave = 0;
    for (const id of kinds) {
        fishHave += heldOf(save, id);
        const k = Math.min(left, heldOf(save, id));
        if (k > 0) { use[id] = k; left -= k; }
    }
    const needs = Object.entries(r.needs).map(([id, need]) => ({ id, need, have: heldOf(save, id) }));
    for (const n of needs) use[n.id] = (use[n.id] || 0) + n.need;
    return { fish: { rarity: r.fish[0], need: r.fish[1], have: fishHave }, needs, ok: fishHave >= r.fish[1] && needs.every((n) => n.have >= n.need), use };
}

/**
 * What others see of the pet following: '<id>.<b|g>.<f|h>[.<tag>]' (baby or grown, fed or hungry, the tag on its collar), or
 * null. In the player's profile (js/game/profile.js profileOf), sent to the others (js/ui/lobby.js).
 */
export function petWord(save, now) {
    const id = following(save);
    if (!id) return null;
    const tag = save.pets.have[id].tag;
    return `${id}.${isGrown(save, id) ? 'g' : 'b'}.${isFed(save, id, now) ? 'f' : 'h'}${tag ? `.${tag}` : ''}`;
}
/** A pet word read back: { id, grown, fed, tag }, or null for anything else. */
export function readPetWord(word) {
    const m = typeof word === 'string' && /^([a-z]{1,16})\.([bg])\.([fh])(?:\.([a-z]{1,10}))?$/.exec(word);
    if (!m || !Object.hasOwn(PETS, m[1]) || (m[4] && !Object.hasOwn(T.pets.tags, m[4]))) return null;
    return { id: m[1], grown: m[2] === 'g', fed: m[3] === 'f', tag: m[4] || null };
}

