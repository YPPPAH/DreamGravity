// What other players see of a player: a name and a look (hair, skin, clothes).
//
// Both are optional in a save (`save.profile`). A player who has not chosen is given a name and a
// look made from the game's seed, so everyone is somebody from the first moment and nothing has to
// be stored for it.
//
// A look is one short word, in the save and on its way to the others: its PARTS with dots between,
// "pony.ginger.light.cream.grey.teal" (no cape: "none"); with boots and accessories, four words more
// ("...teal.redboots.shades.none.none": left out while they are the leather boots and nothing). A word of before
// there was hair, a cloak's colour ("teal"), still reads: the hood in that colour.
import { T } from '../data/tuning.js';
import { HAIRS, FREE_HAIRS, HAIR_COLOURS, SKINS, CLOTHS, CAPES, TOPS, BODIES, OLD_CLOAKS, HAT_NAMES, HAT_NEEDS, BOOTS, ACCESSORIES, kindOf } from '../data/looks.js';
import { CARDS } from '../data/cards.js';
import { hashSeed } from './rng.js';
import { petWord } from './pets.js';
import { holds, CROWN } from './giantrelics.js';

/**
 * A name as it will be shown: no spaces at the ends, single spaces inside.
 * Throws, with a message for the player, when it cannot be used.
 */
export function cleanName(raw) {
    if (typeof raw !== 'string' || raw.length > 64) throw new Error('That name cannot be used.');
    const name = raw.normalize('NFC').replace(/\s+/g, ' ').trim();
    const length = [...name].length;
    if (length < T.profile.nameMin) throw new Error(`A name needs at least ${T.profile.nameMin} characters.`);
    if (length > T.profile.nameMax) throw new Error(`A name can be ${T.profile.nameMax} characters at most.`);
    if (!/^[\p{L}\p{N}][\p{L}\p{N} _.'-]*$/u.test(name)) throw new Error('A name is made of letters, digits, spaces and . _ - \' and starts with a letter or a digit.');
    return name;
}

/** The parts of a look, in the order they are written, and what each can be. */
export const PARTS = {
    hair: Object.keys(HAIRS), hairc: Object.keys(HAIR_COLOURS), skin: Object.keys(SKINS), top: [...Object.keys(CLOTHS), ...Object.keys(TOPS)], pants: Object.keys(CLOTHS), cape: ['none', ...Object.keys(CLOTHS), ...Object.keys(CAPES)],
    boots: BOOTS, face: ['none', ...Object.keys(ACCESSORIES.face)], neck: ['none', ...Object.keys(ACCESSORIES.neck)], back: ['none', ...Object.keys(ACCESSORIES.back)],
    jewel: ['none', ...Object.keys(T.jeweler.wear)],          // (one piece of the jeweler's worn: js/data/hero-jewels.js)
};
const KEYS = Object.keys(PARTS);
// (the parts that came later, and what they are when a look's word leaves them out)
const LATER = { boots: 'leather', face: 'none', neck: 'none', back: 'none', jewel: 'none' };
const FIRST = KEYS.filter((k) => !Object.hasOwn(LATER, k));
const BEFORE_JEWELS = KEYS.filter((k) => k !== 'jewel');         // (a look's word of before the jewels: all but that)

/** A look's word out of its parts (a tall body, `body: 'tall'`, is one more word at the end). */
export const writeLook = (parts) => (Object.keys(LATER).every((k) => (parts[k] || LATER[k]) === LATER[k]) ? FIRST
    : (parts.jewel || 'none') === 'none' ? BEFORE_JEWELS : KEYS).map((k) => parts[k] || LATER[k]).join('.') + (parts.body === 'tall' ? '.tall' : '');          // (no jewel: the word as before the jewels)
/** A look's parts out of its word, or null when it is none. `body`: 'normal' or 'tall' (BODIES). */
// (hair colours that were renamed when they became dyes: an old look's word for them)
const OLD_HAIR_COLOURS = { blue: 'sky', green: 'mint' };
export function readLook(look) {
    if (typeof look !== 'string' || look.length > 160) return null;
    if (OLD_CLOAKS.includes(look)) return { hair: 'hood', hairc: 'brown', skin: 'light', top: 'cream', pants: 'grey', cape: look, ...LATER, body: 'normal' };
    const words = look.split('.').map((w, i) => (i === 1 && OLD_HAIR_COLOURS[w]) || w);
    const body = [FIRST, BEFORE_JEWELS, KEYS].some((k) => words.length === k.length + 1) && words.at(-1) === 'tall' && Object.hasOwn(BODIES, 'tall') ? words.pop() : 'normal';
    const keys = [FIRST, BEFORE_JEWELS, KEYS].find((k) => k.length === words.length) || KEYS;
    if (words.length !== keys.length || !keys.every((k, i) => PARTS[k].includes(words[i]))) return null;
    if (keys === KEYS && words[KEYS.indexOf('jewel')] === 'none') return null;           // (no jewel is written as before the jewels)
    return { ...LATER, ...Object.fromEntries(keys.map((k, i) => [k, words[i]])), body };
}
export const isLook = (look) => readLook(look) !== null;
/** Whether this player may wear a part: what the clothes shop sells (a hat, cape, top, hairstyle, dye, boots or accessory) or gives (REWARDS) only once it is theirs (save.closet); the crown while its treasure is held. */
export const mayWear = (save, part, id) => (part === 'jewel' ? id === 'none' || (save.stacks?.[id] || 0) > 0
    : part === 'hat' ? (HAT_NEEDS[id] ? !needs(save, id) : save.closet.includes(id))
    : !SOLD_PARTS.includes(part) || kindOf(id) !== part || save.closet.includes(id));
/** The parts of a look that must be the player's to wear: what the clothes shop sells, and a piece of the jeweler's (while held). */
export const SOLD_PARTS = ['hair', 'hairc', 'cape', 'top', 'boots', 'face', 'neck', 'back', 'jewel'];
/** The piece of jewellery the player wears, while they hold it, or null. */
export function jewelOf(save) {
    const id = readLook(save.profile?.look)?.jewel;
    return id && id !== 'none' && (save.stacks?.[id] || 0) > 0 ? id : null;
}
/** The % more of `key` the piece worn gives (T.jeweler.wear). */
export const jewelPct = (save, key) => T.jeweler.wear[jewelOf(save)]?.[key] || 0;
/** What card a hat wants that the player does not hold (js/data/looks.js HAT_NEEDS), or null. */
export const needs = (save, hat) => (HAT_NEEDS[hat] && !Object.values(save.cards || {}).some((c) => c.id === HAT_NEEDS[hat]) ? HAT_NEEDS[hat] : null);
/** Why a hat cannot be worn for want of a card. */
export const needsSay = (hat) => `The ${HAT_NAMES[hat] || hat} is only for who holds the ${CARDS[HAT_NEEDS[hat]].name}, a treasure of the Lake.`;
/** A look with whatever of it is not the player's put back to their own plain part (madeLook's). */
export function ownLook(save, look) {
    const parts = readLook(look);
    const plain = readLook(defaultProfile(save.seed).look);
    const off = SOLD_PARTS.filter((part) => !mayWear(save, part, parts[part]));
    if (!off.length) return look;            // (as it was: a cloak's word from before stays one)
    for (const part of off) parts[part] = part === 'cape' ? 'none' : plain[part];          // (boots: the leather ones; an accessory: none)
    return writeLook(parts);
}
/** What somebody wears whose own look cannot be read. */
export const PLAIN_LOOK = writeLook(readLook(OLD_CLOAKS[0]));

// (made up: hair of a natural colour, plain trousers; what stands out is for the player to choose)
const BORN = { hair: FREE_HAIRS, hairc: ['brown', 'black', 'blond', 'ginger', 'brown', 'black', 'sandy', 'auburn'], top: ['cream', 'cream', 'green', 'red', 'blue', 'grey'], pants: ['grey', 'blue', 'grey'] };
/** The name and look a player has before choosing any: always the same for the same game. */
export function defaultProfile(seed) {
    const h = hashSeed('profile', seed);
    const { words } = T.profile;
    return { name: `${words[h % words.length]} ${100 + (h >>> 8) % 900}`, look: madeLook(seed, OLD_CLOAKS[(h >>> 20) % OLD_CLOAKS.length]) };
}
/** The look made for a game, with a cape of that colour (the cloak the player had before there was hair). */
function madeLook(seed, cape) {
    const pick = (k, from) => from[hashSeed('look', k, seed) % from.length];
    return writeLook({ hair: pick('hair', BORN.hair), hairc: pick('hairc', BORN.hairc), skin: pick('skin', PARTS.skin), top: pick('top', BORN.top.filter((c) => c !== cape)), pants: pick('pants', BORN.pants), cape });
}

/** @returns {{ name: string, look: string, hat?: string, crown?: true }} what others see of the player of this save (the hat: bought at the clothes shop, or in an event's; `crown`: the Giant's Crown held) */
export function profileOf(save, now = Date.now()) {
    const made = defaultProfile(save.seed);
    const own = save.profile?.look;
    const out = { name: save.profile?.name || made.name, look: OLD_CLOAKS.includes(own) ? madeLook(save.seed, own) : isLook(own) ? own : made.look };
    if (readLook(out.look).jewel !== 'none' && !jewelOf(save)) out.look = writeLook({ ...readLook(out.look), jewel: 'none' });         // (a piece no longer held)
    if (save.hat && !needs(save, save.hat)) out.hat = save.hat;        // (the crown: only while the treasure is held)
    if (save.aura && save.settings?.aura !== 'off') out.aura = save.aura;          // (until when: a treasure's fire of gold)
    if (save.casino?.drink) out.drink = { ...save.casino.drink };                  // (a drink from the casino's bar in hand, until when)
    const animal = petWord(save, now);
    if (animal) out.animal = animal;                                               // (the pet following them: js/game/pets.js)
    if (holds(save, CROWN)) out.crown = true;                                      // (the Giant's Crown held: a crown over their head, js/game/giantrelics.js)
    return out;
}
