// Writes a card's rules text from its data, so the words on screen can never drift from the rules.
import { T } from '../data/tuning.js';
import { CARDS } from '../data/cards.js';
import { statsOf } from './cards.js';
import { FAMILIES, FAMILY_OF } from '../data/families.js';

const times = (n) => (n === 2 ? 'twice' : `${n} times`);
const turns = (n) => (n === 1 ? '1 turn' : `${n} turns`);

function effect(e) {
    const who = {
        self: 'itself', target: 'the target', attacker: 'the attacker', allEnemies: 'all enemies', allAllies: 'all allies',
        randomEnemy: 'a random enemy', weakestEnemy: 'the weakest enemy', weakestAlly: 'your weakest ally',
    }[e.to];
    switch (e.op) {
        case 'damage': {
            let s;
            if (e.to === 'target') s = `Hits one enemy for ${e.pct}% damage`;
            else if (e.to === 'attacker') s = `Deals ${e.pct}% damage back to the attacker`;
            else s = `Hits ${who} for ${e.pct}% damage`;
            if (e.hits > 1) s += `, ${times(e.hits)}`;
            if (e.pierce) s += ', through shields';
            if (e.leech) s += `${e.hits > 1 || e.pierce ? ',' : ''} and heals itself by ${e.leech === 100 ? 'that much' : e.leech === 50 ? 'half of that' : `${e.leech}% of that`}`;
            return s;
        }
        case 'heal': return e.to === 'self' ? `Heals itself for ${e.pctMax}% of its health` : `Heals ${who} for ${e.pctMax}% of their health`;
        case 'shield': return e.to === 'self' ? `Gains a shield worth ${e.pctMax}% of its health` : `Shields ${who} for ${e.pctMax}% of their health`;
        case 'status':
            switch (e.id) {
                case 'burn': return `Burns ${who} for ${e.power}% damage a turn, for ${turns(e.turns)}`;
                case 'weaken': return `${cap(who)} deal ${e.power}% less damage for ${turns(e.turns)}`.replace(/^The (target|attacker) deal /, 'The $1 deals ');
                case 'boost': return `${cap(who)} deal ${e.power}% more damage for ${turns(e.turns)}`.replace('Itself deal', 'It deals');
                case 'stun': return `${cap(who)} skips its next turn`;
                case 'taunt': return `Enemies must target it for ${turns(e.turns)}`;
                case 'primed': return 'Its next attack hits double';
                default: return `Applies ${e.id}`;
            }
        case 'charge': {        // a charge is one turn of waiting for the ability
            const whose = e.to === 'self' ? 'Its ability is' : `The abilities of ${who} are`;
            return `${whose} ready ${turns(Math.abs(e.n))} ${e.n > 0 ? 'sooner' : 'later'}`;
        }
        case 'cleanse': return `Clears burns and other bad effects from ${who}`;
        default: return '';
    }
}

const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const low = (s) => s.charAt(0).toLowerCase() + s.slice(1);
const join = (parts) => parts.filter(Boolean).join('. ') + '.';

function mod(m) {
    switch (m.mod) {
        case 'dealPct':
            switch (m.when) {
                case 'firstAttack': return `+${m.pct}% damage on its first attack`;
                case 'targetBurning': return `+${m.pct}% damage to burning enemies`;
                case 'targetBelowHalf': return `+${m.pct}% damage to enemies below half health`;
                case 'selfBelowHalf': return `+${m.pct}% damage while below half health`;
                case 'targetMoreHealth': return `+${m.pct}% damage to enemies with more health`;
                default: return `+${m.pct}% damage`;
            }
        case 'takePct': return m.pct < 0 ? `Takes ${-m.pct}% less damage` : `Takes ${m.pct}% more damage`;
        case 'evadeFirstHit': return `The first hit on it each round does ${m.pct}% less`;
        case 'auraDealPct': return `Allies deal ${m.pct}% more damage`;
        default: return '';
    }
}

const WHEN = { battleStart: 'At battle start', turnStart: 'Each turn', attack: 'On attack', damaged: 'When hit', kill: 'On a kill', death: 'When it falls' };

function passive(p) {
    const parts = (p.mods || []).map(mod);
    for (const tr of p.triggers || []) {
        const body = tr.effects.map(effect).map(low).join(', and ');
        parts.push(`${WHEN[tr.on]}: ${body}`);
    }
    return join(parts);
}

function fill(node, power) {
    if (Array.isArray(node)) return node.map((x) => fill(x, power));
    if (node && typeof node === 'object') return Object.fromEntries(Object.entries(node).map(([k, v]) => [k, fill(v, power)]));
    return node === '$' ? power : node;
}

/** { ability: { name, cost, text }, passive: { name, text } | null } for a creature design. */
export function creatureText(def) {
    return {
        ability: { name: def.ability.name, cost: def.ability.cost, text: join(def.ability.effects.map(effect)) },
        passive: def.passive ? { name: def.passive.name, text: passive(def.passive) } : null,
    };
}

/** Rules text for an equipment or blessing card. Pass the card to use its own numbers, or only the design for the range. */
export function attachmentText(def, card = null) {
    const s = card ? statsOf(card) : null;
    const num = (key) => (s ? `${s[key]}` : `${def.stats[key][0]} to ${def.stats[key][1]}`);
    if (def.kind === 'equipment') {
        const parts = [];
        if (def.stats.damage) parts.push(`+${num('damage')} damage`);
        if (def.stats.health) parts.push(`+${num('health')} health`);
        return `${parts.join(' and ')} for its creature.`;
    }
    return passive(fill(def.grant, num('power')));
}

/** The element that beats `element`. */
export const beatenBy = (element) => Object.keys(T.beats).find((k) => T.beats[k] === element);

/** The element wheel in words, for screen readers; on screen it is drawn (js/ui/elements.js). */
export const elementLine = (element) => `${T.elementNames[element]}: strong against ${T.elementNames[T.beats[element]]}, weak against ${T.elementNames[beatenBy(element)]}.`;

/** A creature's family in words: { id, name, two, three } (js/data/families.js), or null. */
export function familyText(cardId) {
    const f = FAMILY_OF[cardId];
    return f ? { id: f, name: FAMILIES[f].name, two: passive(FAMILIES[f].two), three: passive(FAMILIES[f].three), twoFace: passiveFace(FAMILIES[f].two), threeFace: passiveFace(FAMILIES[f].three) } : null;
}

export const cardText = (id) => (CARDS[id].kind === 'creature' ? creatureText(CARDS[id]) : { text: attachmentText(CARDS[id]) });

// A move in one short line, for the battle's buttons: "140% to one, burns 2 turns". The full text
// above stays for reading about a creature.
const SHORT = {
    self: 'itself', target: 'one', attacker: 'the attacker', allEnemies: 'all', allAllies: 'the team',
    randomEnemy: 'random', weakestEnemy: 'the weakest', weakestAlly: 'the weakest ally',
};
function shortEffect(e) {
    const who = SHORT[e.to];
    const on = e.to === 'target' || e.to === 'self' ? '' : ` ${who}`;          // a status on the target or itself names nobody
    const t = turns(e.turns);
    switch (e.op) {
        case 'damage':
            return `${e.pct}%${e.hits > 1 ? ` ×${e.hits}` : ''} to ${who}${e.pierce ? ', pierces' : ''}${e.leech ? `, heals ${e.leech}% of it` : ''}`;
        case 'heal': return e.to === 'self' ? `heals itself ${e.pctMax}%` : `heals ${who} ${e.pctMax}%`;
        case 'shield': return e.to === 'self' ? `shield ${e.pctMax}%` : `shields ${who} ${e.pctMax}%`;
        case 'status':
            switch (e.id) {
                case 'burn': return `burns${on} ${t}`;
                case 'weaken': return `weakens${on} ${e.power}% ${t}`;
                case 'boost': return `${who} +${e.power}% ${t}`;
                case 'stun': return `stuns${on}`;
                case 'taunt': return `guards ${t}`;
                case 'primed': return 'next attack ×2';
                default: return e.id;
            }
        case 'charge': return `${e.to === 'self' ? 'ability' : `${who}'s abilities`} ${Math.abs(e.n)} ${e.n > 0 ? 'sooner' : 'later'}`;
        case 'cleanse': return `cleanses ${who}`;
        default: return '';
    }
}

/** One short line for a move: the ability's, or `null` for the plain attack. */
export function moveLine(ability = null) {
    if (!ability) return '100% to one';
    return ability.effects.map(shortEffect).filter(Boolean).join(', ');
}

// ------------------------------------------------------------------ on a card's face
// What a move or a trait does in a few words, for the card itself ("150% hit, 30% burn", "6% self-heal"): the name
// stays for the card's details. Each part keeps its number where it has one that matters.
const FACE_WHO = { target: 'hit', allEnemies: 'to all', randomEnemy: 'to random', weakestEnemy: 'to weakest', attacker: 'back' };
const all = (e) => ({ allEnemies: ' all', attacker: ' back', randomEnemy: ' random' }[e.to] || '');
function faceEffect(e) {
    switch (e.op) {
        case 'damage': return `${e.pct}%${e.hits > 1 ? `×${e.hits}` : ''} ${FACE_WHO[e.to] || 'hit'}${e.pierce ? ' pierce' : ''}${e.leech ? `, ${e.leech}% lifesteal` : ''}`;
        case 'heal': return `${e.pctMax}% ${e.to === 'self' ? 'self-heal' : e.to === 'allAllies' ? 'team heal' : 'ally heal'}`;
        case 'shield': return `${e.pctMax}% ${e.to === 'self' ? 'shield' : e.to === 'allAllies' ? 'team shield' : 'ally shield'}`;
        case 'status':
            switch (e.id) {
                case 'burn': return `${e.power}% burn${all(e)}`;
                case 'weaken': return `${e.power}% weaken${all(e)}`;
                case 'boost': return `+${e.power}% ${e.to === 'self' ? 'dmg' : 'team dmg'}`;
                case 'stun': return `stun${all(e)}`;
                case 'taunt': return 'taunt';
                case 'primed': return 'next hit ×2';
                default: return e.id;
            }
        case 'charge': return e.n > 0 ? `${e.to === 'self' ? 'ability' : 'team abilities'} ${e.n} sooner` : `delays ${e.to === 'self' ? 'itself' : 'enemies'} ${-e.n}`;
        case 'cleanse': return 'cleanse';
        default: return '';
    }
}
const FACE_MOD = {
    firstAttack: (p) => `+${p}% first hit`, targetBurning: (p) => `+${p}% vs burning`, targetBelowHalf: (p) => `+${p}% vs low HP`,
    selfBelowHalf: (p) => `+${p}% when low`, targetMoreHealth: (p) => `+${p}% vs bigger`,
};
function faceMod(m) {
    switch (m.mod) {
        case 'dealPct': return (FACE_MOD[m.when] || ((p) => `+${p}% dmg`))(m.pct);
        case 'takePct': return m.pct < 0 ? `${-m.pct}% less dmg taken` : `${m.pct}% more dmg taken`;
        case 'evadeFirstHit': return `${m.pct}% less from 1st hit`;
        case 'auraDealPct': return `+${m.pct}% team dmg`;
        default: return '';
    }
}
const FACE_WHEN = { battleStart: 'Start', turnStart: 'Each turn', attack: 'On attack', damaged: 'When hit', kill: 'On kill', death: 'On death' };

/** A creature's ability in a few words, for its card's face. */
export const abilityFace = (ability) => ability.effects.map(faceEffect).filter(Boolean).join(', ');
/** A creature's trait (or a blessing's grant) in a few words, for its card's face. */
export function passiveFace(p) {
    const parts = (p.mods || []).map(faceMod);
    for (const tr of p.triggers || []) parts.push(`${FACE_WHEN[tr.on]}: ${tr.effects.map(faceEffect).filter(Boolean).join(', ')}`);
    return parts.filter(Boolean).join(' · ');
}
/** A blessing in a few words at the power given: a number, or a range written out ('16-20'). */
export const blessingFaceAt = (def, power) => passiveFace(fill(def.grant, power));
/** A blessing in a few words, with its own power ("Each turn: 6% self-heal"); without a card, its range's low end. */
export const blessingFace = (def, card = null) => blessingFaceAt(def, card ? statsOf(card).power : def.stats.power[0]);
/** A blessing's design in a few words, with the range of its power ("On attack: 16-20% burn"; one number when the range
 *  is one): its card in the Index, at the Forge and wherever a design is shown (js/ui/card.js designEl). */
export function blessingRangeFace(def) {
    const [lo, hi] = def.stats.power;
    return blessingFaceAt(def, lo === hi ? lo : `${lo}-${hi}`);
}
