// What other players see of a player in the outpost: a name and a cloak colour.
//
// Both are optional in a save (`save.profile`). A player who has not chosen is given a name and a
// cloak made from the game's seed, so everyone is somebody from the first moment and nothing has to
// be stored for it.
import { T } from '../data/tuning.js';
import { hashSeed } from './rng.js';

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

export const isLook = (look) => T.profile.looks.includes(look);

/** The name and cloak a player has before choosing any: always the same for the same game. */
export function defaultProfile(seed) {
    const h = hashSeed('profile', seed);
    const { words, looks } = T.profile;
    return { name: `${words[h % words.length]} ${100 + (h >>> 8) % 900}`, look: looks[(h >>> 20) % looks.length] };
}

/** @returns {{ name: string, look: string, hat?: string }} what others see of the player of this save (the hat: bought in an event's shop) */
export function profileOf(save) {
    const made = defaultProfile(save.seed);
    const out = { name: save.profile?.name || made.name, look: isLook(save.profile?.look) ? save.profile.look : made.look };
    if (save.hat) out.hat = save.hat;
    if (save.aura && save.settings?.aura !== 'off') out.aura = save.aura;          // (until when: a treasure's fire of gold)
    if (save.casino?.drink) out.drink = { ...save.casino.drink };                  // (a drink from the casino's bar in hand, until when)
    return out;
}
