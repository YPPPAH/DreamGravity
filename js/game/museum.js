// The museum on the Plaza (its numbers: js/data/tuning/museum.js; its room: js/data/museum.js, tools/art/museum.py).
// One of every thing in the game is given for good, one at a time: every card (creatures, equipment, blessings,
// materials, fish) and every item, but treasures and relics. Each pays a reward by its rarity. The things stand in
// wings: the Lake's and the River's tank, the stones' desk, the gems' case, and five cases of the lower gallery.
// A visitor wants one find a day; visitors leave coins in the box by the door. The first player of all to give a
// thing is named in the Hall of Firsts (the server: museum_firsts).
import { T } from '../data/tuning.js';
import { CARDS } from '../data/cards.js';
import { MUSEUM_DRAWN, MUSEUM_CASES, MUSEUM_LEVELS, MUSEUM_BONES } from '../data/museum.js';
import { hashSeed, makeRng } from './rng.js';
import { isStack, uidOf, upgradeOf } from './cards.js';

const HOUR = 60 * 60 * 1000;
const RARITY = ['junk', 'common', 'basic', 'uncommon', 'rare', 'superior', 'epic', 'event'];
/** The wings, in the order the curator lists them. */
export const WINGS = ['lake', 'river', 'stones', 'gems', ...MUSEUM_CASES];
export const BONES = MUSEUM_BONES;

/** Whether an id is an item (T.items) and not a card. */
export const isItem = (id) => !CARDS[id] && !!T.items[id];
/** A thing's name and rarity, card or item. */
export const thingName = (id) => CARDS[id]?.name || T.items[id]?.name || id;
export const thingRarity = (id) => CARDS[id]?.rarity || T.items[id]?.rarity || 'common';

/** The wing a thing goes in, or null for what the museum does not take (treasures, relics). */
function wingFor(id) {
    const c = CARDS[id];
    if (!c) return T.items[id] && !T.items[id].relic ? 'curios' : null;
    if (c.kind === 'fish') return c.water === 'river' ? 'river' : 'lake';
    if (c.kind === 'creature') return 'creatures';
    if (c.kind === 'equipment') return 'equipment';
    if (c.kind === 'blessing') return 'blessings';
    if (c.kind !== 'material') return null;
    if (MUSEUM_DRAWN.stones.includes(id)) return 'stones';                       // (where the room draws it, first)
    if (MUSEUM_DRAWN.gems.includes(id) || c.type === 'gem' || (c.source === 'rock' && c.type === 'magic')) return 'gems';
    if (['stone', 'soil', 'metal'].includes(c.type)) return 'stones';
    return c.source ? 'nature' : 'curios';
}
const byRarity = (a, b) => RARITY.indexOf(thingRarity(a)) - RARITY.indexOf(thingRarity(b)) || thingName(a).localeCompare(thingName(b));
/** Every thing of each wing (the tanks and the front cases in the order they are drawn, the rest by rarity, then name). */
export const WING_THINGS = Object.fromEntries(WINGS.map((w) => {
    const all = [...Object.keys(CARDS), ...Object.keys(T.items)].filter((id) => wingFor(id) === w);
    const drawn = (MUSEUM_DRAWN[w] || []).filter((id) => all.includes(id));
    return [w, [...drawn, ...all.filter((id) => !drawn.includes(id)).sort(byRarity)]];
}));
export const THINGS = WINGS.flatMap((w) => WING_THINGS[w]);
const WING_OF = Object.fromEntries(WINGS.flatMap((w) => WING_THINGS[w].map((id) => [id, w])));
export const wingOf = (id) => WING_OF[id] || null;

/** A save's museum with nothing given. `box`: when the coin box was last emptied (0: not yet opened). */
export const newMuseum = () => ({ given: [], wish: '', box: 0 });
/** Whether this thing is in the player's museum. */
export const given = (save, id) => save.museum.given.includes(id);
/** The reward a thing given pays: { coins, dust }. */
export const rewardOf = (id) => ({ coins: 0, dust: 0, ...(T.museum.reward[thingRarity(id)] || T.museum.reward.common) });

/**
 * The copy of a numbered card the museum would take: one not locked, not in a team nor out (`busy`: their uids),
 * without stars; the plainest of them (no golden or rainbow, no upgrade, the least XP). null when there is none.
 */
export function spareCopy(save, id, busy = new Set()) {
    return spareCopies(save, id, busy)[0] || null;
}
/** Whether a numbered card may be given: not locked, not in a team or out, no stars. */
export const isSpare = (c, busy = new Set()) => !c.lock && !busy.has(uidOf(c)) && !(Number.isInteger(c.st) && c.st > 0);
/** Every copy of a card that may be given, the plainest first (the one given when none is picked). */
export function spareCopies(save, id, busy = new Set()) {
    const free = Object.values(save.cards).filter((c) => c.id === id && isSpare(c, busy));
    return free.sort((a, b) => (a.m ? 1 : 0) - (b.m ? 1 : 0) || upgradeOf(a) - upgradeOf(b) || (a.xp || 0) - (b.xp || 0) || a.n - b.n);
}
/** How many of a thing the player could give now (0 when none is free). */
export function spareOf(save, id, busy = new Set()) {
    if (isItem(id)) return save.items?.[id] || 0;
    if (isStack(id)) return save.stacks?.[id] || 0;
    return Object.values(save.cards).filter((c) => c.id === id && isSpare(c, busy)).length;
}
/** Whether the player holds any of it at all (free or not). */
export const holds = (save, id) => (isItem(id) ? (save.items?.[id] || 0) > 0 : isStack(id) ? (save.stacks?.[id] || 0) > 0 : Object.values(save.cards).some((c) => c.id === id));

/** How many of a wing are given. */
export const givenIn = (save, wing) => WING_THINGS[wing].filter((id) => given(save, id)).length;
export const wingDone = (save, wing) => givenIn(save, wing) === WING_THINGS[wing].length;
/** The dragon's bones: they go up as the whole museum fills. */
export const bonesOf = (save) => Math.min(BONES, Math.floor((save.museum.given.length * BONES) / THINGS.length));
/** How full a case of the lower gallery looks, 0..MUSEUM_LEVELS: one thing shows a little, only all of it full. */
export function caseLevel(save, wing) {
    const n = givenIn(save, wing), all = WING_THINGS[wing].length;
    if (!n) return 0;
    return n >= all ? MUSEUM_LEVELS : Math.min(MUSEUM_LEVELS - 1, Math.ceil((n / all) * (MUSEUM_LEVELS - 1)));
}

/** What the visitor wants on a day ('YYYY-MM-DD'): the same fish or material for everybody. */
export function wishOf(dateKey) {
    const pool = THINGS.filter((id) => isStack(id) && T.museum.wish.rarities.includes(thingRarity(id)));
    return pool[Math.floor(makeRng(hashSeed('museum-wish', dateKey)).next() * pool.length)];
}

/** The coins in the box by the door now: perFind an hour for each thing given, since it was last emptied (hours at most). */
export function boxCoins(save, now) {
    const m = save.museum;
    if (!m.box || !m.given.length) return 0;
    const hours = Math.min(T.museum.box.hours, Math.max(0, now - m.box) / HOUR);
    return Math.floor(hours * T.museum.box.perFind * m.given.length);
}
/** How full the box looks, 0..4. */
export function boxLevel(save, now) {
    const most = T.museum.box.hours * T.museum.box.perFind * save.museum.given.length;
    return most ? Math.min(4, Math.ceil((boxCoins(save, now) / most) * 4)) : 0;
}
