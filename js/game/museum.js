// The museum on the Plaza (its numbers: js/data/tuning/museum.js; its room: js/data/museum.js, tools/art/museum.py).
// One of every thing in the game is given for good, one at a time: every card (creatures, equipment, blessings,
// materials, fish) and every item, but treasures and relics. Every gift pays the same, more the more were given
// before it; nothing comes at once: the dragon holds what the gifts pay till the player claims it there. The things
// stand in wings: the Lake's and the River's tank, the stones' desk, the gems' case, and five cases of the lower
// gallery. Visitors each want one find a day, and look new every day (they pay at once). The first
// player of all to give a thing is named in the Hall of Firsts (the server: museum_firsts).
import { T } from '../data/tuning.js';
import { CARDS } from '../data/cards.js';
import { MUSEUM_DRAWN, MUSEUM_CASES, MUSEUM_LEVELS, MUSEUM_BONES } from '../data/museum.js';
import { hashSeed, makeRng } from './rng.js';
import { PARTS, writeLook } from './profile.js';
import { isStack, uidOf, upgradeOf } from './cards.js';

const RARITY = ['junk', 'common', 'basic', 'uncommon', 'rare', 'superior', 'epic', 'heroic', 'event'];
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

/** A save's museum with nothing given. `wish`: the day ('YYYY-MM-DD') and which visitors (0, 1, 2) were given their find
 *  that day. `held`: what the dragon holds for the player, the pay of their gifts since they last claimed it (and, before
 *  0.48.23, of visitors' finds). */
export const newMuseum = () => ({ given: [], firsts: [], wish: { day: '', done: [] }, held: { coins: 0, dust: 0 } });
/** Whether this thing is in the player's museum. */
export const given = (save, id) => save.museum.given.includes(id);
/** What the nth gift pays (n: 1 for the first), whatever it is: { coins, dust }. */
export function giftPay(n) {
    const g = T.museum.gift;
    return { coins: g.coins + g.coinsPer * n, dust: g.dust + Math.floor((n - 1) / g.dustEvery) };
}
/** What the next gift of this save pays. */
export const nextPay = (save) => giftPay(save.museum.given.length + 1);
/** What the dragon holds for the player, to claim there: { coins, dust }. */
export const dragonHeld = (save) => ({ coins: save.museum?.held?.coins || 0, dust: save.museum?.held?.dust || 0 });
/** Whether the dragon holds anything for the player. */
export const dragonHolds = (save) => { const k = dragonHeld(save); return k.coins > 0 || k.dust > 0; };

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

/** What each visitor wants on a day ('YYYY-MM-DD'): a fish or a material each, all different, the same for everybody. */
export function wishesOf(dateKey) {
    const pool = THINGS.filter((id) => isStack(id) && T.museum.wish.rarities.includes(thingRarity(id)));
    const rng = makeRng(hashSeed('museum-wish', dateKey)), out = [];
    while (out.length < Math.min(T.museum.wish.visitors, pool.length)) {
        const id = pool[Math.floor(rng.next() * pool.length)];
        if (!out.includes(id)) out.push(id);
    }
    return out;
}
/** Whether visitor i was given their find on that day. */
export const wishDone = (save, dateKey, i) => save.museum.wish.day === dateKey && save.museum.wish.done.includes(i);

// (what visitors wear: plain clothes or the shop's, a cape now and then, no hats; the same for everybody that day)
const VISITOR_CAPES = ['none', 'none', 'none', ...PARTS.cape.filter((c) => c !== 'none')];
/** How visitor i looks on a day: a new look every day. */
export function visitorLook(dateKey, i) {
    const rng = makeRng(hashSeed('museum-visitor', dateKey, i));
    const pick = (list) => list[Math.floor(rng.next() * list.length)];
    const rare = (list) => (rng.next() < 0.25 ? pick(list.filter((x) => x !== 'none')) : 'none');
    return writeLook({ hair: pick(PARTS.hair), hairc: pick(PARTS.hairc), skin: pick(PARTS.skin), top: pick(PARTS.top), pants: pick(PARTS.pants),
        cape: pick(VISITOR_CAPES), boots: pick(PARTS.boots), face: rare(PARTS.face), neck: rare(PARTS.neck), back: 'none', jewel: 'none' });
}
