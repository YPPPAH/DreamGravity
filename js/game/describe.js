// Writes a card's rules text from its data, so the words on screen can never drift from the rules. In the player's
// language (js/lang/index.js t: each phrase is a key of the dictionary; English is the code's own). Page only: the
// server never needs a card's words.
import { T } from '../data/tuning.js';
import { CARDS } from '../data/cards.js';
import { statsOf } from './cards.js';
import { FAMILIES, FAMILY_OF } from '../data/families.js';
import { t, said } from '../lang/index.js';

const times = (n) => (n === 2 ? t('twice') : t('{n} times', { n }));
const turns = (n) => (n === 1 ? t('1 turn') : t('{n} turns', { n }));
/** Whom an effect is on, in the words of a sentence ('Cap': at its start). */
const WHO = {
    self: 'itself', target: 'the target', attacker: 'the attacker', allEnemies: 'all enemies', allAllies: 'all allies',
    randomEnemy: 'a random enemy', weakestEnemy: 'the weakest enemy', weakestAlly: 'your weakest ally',
};

function effect(e) {
    const who = WHO[e.to];
    const Who = who && cap(who);
    switch (e.op) {
        case 'damage': {
            let s;
            if (e.to === 'target') s = t('Hits one enemy for {n}% damage', { n: e.pct });
            else if (e.to === 'attacker') s = t('Deals {n}% damage back to the attacker', { n: e.pct });
            else s = t('Hits {who} for {n}% damage', { who, n: e.pct });
            if (e.hits > 1) s += `, ${times(e.hits)}`;
            if (e.pierce) s += t(', through shields');
            if (e.leech) {
                const back = e.leech === 100 ? t(' and heals itself by that much') : e.leech === 50 ? t(' and heals itself by half of that') : t(' and heals itself by {n}% of that', { n: e.leech });
                s += `${e.hits > 1 || e.pierce ? ',' : ''}${back}`;
            }
            return s;
        }
        case 'heal': return e.to === 'self' ? t('Heals itself for {n}% of its health', { n: e.pctMax }) : t('Heals {who} for {n}% of their health', { who, n: e.pctMax });
        case 'shield': return e.to === 'self' ? t('Gains a shield worth {n}% of its health', { n: e.pctMax }) : t('Shields {who} for {n}% of their health', { who, n: e.pctMax });
        case 'status':
            switch (e.id) {
                case 'burn': return t('Burns {who} for {n}% damage a turn, for {turns}', { who, n: e.power, turns: turns(e.turns) });
                // ("The target deals", "All enemies deal")
                case 'weaken': return t(e.to === 'target' || e.to === 'attacker' ? '{Who} deals {n}% less damage for {turns}' : '{Who} deal {n}% less damage for {turns}', { Who, n: e.power, turns: turns(e.turns) });
                case 'boost': return e.to === 'self' ? t('It deals {n}% more damage for {turns}', { n: e.power, turns: turns(e.turns) }) : t('{Who} deal {n}% more damage for {turns}', { Who, n: e.power, turns: turns(e.turns) });
                case 'stun': return t('{Who} skips its next turn', { Who });
                case 'taunt': return t('Enemies must target it for {turns}', { turns: turns(e.turns) });
                case 'primed': return t('Its next attack hits double');
                default: return t('Applies {id}', { id: e.id });
            }
        case 'charge': {        // a charge is one turn of waiting for the ability
            const vars = { who, turns: turns(Math.abs(e.n)) };
            if (e.to === 'self') return e.n > 0 ? t('Its ability is ready {turns} sooner', vars) : t('Its ability is ready {turns} later', vars);
            return e.n > 0 ? t('The abilities of {who} are ready {turns} sooner', vars) : t('The abilities of {who} are ready {turns} later', vars);
        }
        case 'cleanse': return t('Clears burns and other bad effects from {who}', { who });
        default: return '';
    }
}

const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const low = (s) => s.charAt(0).toLowerCase() + s.slice(1);
const join = (parts) => said(parts.filter(Boolean).join('. ') + '.');

function mod(m) {
    const n = m.pct;
    switch (m.mod) {
        case 'dealPct':
            switch (m.when) {
                case 'firstAttack': return t('+{n}% damage on its first attack', { n });
                case 'targetBurning': return t('+{n}% damage to burning enemies', { n });
                case 'targetBelowHalf': return t('+{n}% damage to enemies below half health', { n });
                case 'selfBelowHalf': return t('+{n}% damage while below half health', { n });
                case 'targetMoreHealth': return t('+{n}% damage to enemies with more health', { n });
                default: return t('+{n}% damage', { n });
            }
        case 'takePct': return n < 0 ? t('Takes {n}% less damage', { n: -n }) : t('Takes {n}% more damage', { n });
        case 'evadeFirstHit': return t('The first hit on it each round does {n}% less', { n });
        case 'auraDealPct': return t('Allies deal {n}% more damage', { n });
        default: return '';
    }
}

const WHEN = { battleStart: 'At battle start', turnStart: 'Each turn', attack: 'On attack', damaged: 'When hit', kill: 'On a kill', death: 'When it falls' };

function passive(p) {
    const parts = (p.mods || []).map(mod);
    for (const tr of p.triggers || []) {
        const body = tr.effects.map(effect).map(low).join(t(', and '));
        parts.push(`${t(WHEN[tr.on])}: ${body}`);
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
    const num = (key) => (s ? `${s[key]}` : t('{n} to {n2}', { n: def.stats[key][0], n2: def.stats[key][1] }));
    if (def.kind === 'equipment') {
        const parts = [];
        if (def.stats.damage) parts.push(t('+{n} damage', { n: num('damage') }));
        if (def.stats.health) parts.push(t('+{n} health', { n: num('health') }));
        return t('{gives} for its creature.', { gives: parts.join(t(' and ')) });
    }
    return passive(fill(def.grant, num('power')));
}

/** The element that beats `element`. */
export const beatenBy = (element) => Object.keys(T.beats).find((k) => T.beats[k] === element);

/** The element wheel in words, for screen readers; on screen it is drawn (js/ui/elements.js). */
export const elementLine = (element) => t('{element}: strong against {strong}, weak against {weak}.', { element: T.elementNames[element], strong: T.elementNames[T.beats[element]], weak: T.elementNames[beatenBy(element)] });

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
    const n = turns(e.turns);
    switch (e.op) {
        case 'damage':
            return `${e.pct}%${e.hits > 1 ? ` ×${e.hits}` : ''} ${t(`to ${who}`)}${e.pierce ? t(', pierces') : ''}${e.leech ? t(', heals {n}% of it', { n: e.leech }) : ''}`;
        case 'heal': return e.to === 'self' ? t('heals itself {n}%', { n: e.pctMax }) : t('heals {who} {n}%', { who, n: e.pctMax });
        case 'shield': return e.to === 'self' ? t('shield {n}%', { n: e.pctMax }) : t('shields {who} {n}%', { who, n: e.pctMax });
        case 'status':
            switch (e.id) {
                case 'burn': return `${t(`burns${on}`)} ${n}`;
                case 'weaken': return `${t(`weakens${on}`)} ${e.power}% ${n}`;
                case 'boost': return `${t(who)} +${e.power}% ${n}`;
                case 'stun': return t(`stuns${on}`);
                case 'taunt': return t('guards {turns}', { turns: n });
                case 'primed': return t('next attack ×2');
                default: return e.id;
            }
        case 'charge': return t(e.to === 'self' ? (e.n > 0 ? 'ability {n} sooner' : 'ability {n} later') : (e.n > 0 ? "{who}'s abilities {n} sooner" : "{who}'s abilities {n} later"), { who, n: Math.abs(e.n) });
        case 'cleanse': return t('cleanses {who}', { who });
        default: return '';
    }
}

/** One short line for a move: the ability's, or `null` for the plain attack. */
export function moveLine(ability = null) {
    if (!ability) return said(`100% ${t('to one')}`);
    return said(ability.effects.map(shortEffect).filter(Boolean).join(', '));
}

// ------------------------------------------------------------------ on a card's face
// What a move or a trait does in a few words, for the card itself ("150% hit, 30% burn", "6% self-heal"): the name
// stays for the card's details. Each part keeps its number where it has one that matters.
const FACE_WHO = { target: 'hit', allEnemies: 'to all', randomEnemy: 'to random', weakestEnemy: 'to weakest', attacker: 'back' };
const all = (e) => ({ allEnemies: ' all', attacker: ' back', randomEnemy: ' random' }[e.to] || '');
function faceEffect(e) {
    switch (e.op) {
        case 'damage': return `${e.pct}%${e.hits > 1 ? `×${e.hits}` : ''} ${t(FACE_WHO[e.to] || 'hit')}${e.pierce ? ` ${t('pierce')}` : ''}${e.leech ? `, ${t('{n}% lifesteal', { n: e.leech })}` : ''}`;
        case 'heal': return `${e.pctMax}% ${t(e.to === 'self' ? 'self-heal' : e.to === 'allAllies' ? 'team heal' : 'ally heal')}`;
        case 'shield': return `${e.pctMax}% ${t(e.to === 'self' ? 'shield' : e.to === 'allAllies' ? 'team shield' : 'ally shield')}`;
        case 'status':
            switch (e.id) {
                case 'burn': return `${e.power}% ${t(`burn${all(e)}`)}`;
                case 'weaken': return `${e.power}% ${t(`weaken${all(e)}`)}`;
                case 'boost': return `+${e.power}% ${t(e.to === 'self' ? 'dmg' : 'team dmg')}`;
                case 'stun': return t(`stun${all(e)}`);
                case 'taunt': return t('taunt');
                case 'primed': return t('next hit ×2');
                default: return e.id;
            }
        case 'charge': return e.n > 0 ? t(e.to === 'self' ? 'ability {n} sooner' : 'team abilities {n} sooner', { n: e.n }) : t(e.to === 'self' ? 'delays itself {n}' : 'delays enemies {n}', { n: -e.n });
        case 'cleanse': return t('cleanse');
        default: return '';
    }
}
const FACE_MOD = {
    firstAttack: (n) => t('+{n}% first hit', { n }), targetBurning: (n) => t('+{n}% vs burning', { n }), targetBelowHalf: (n) => t('+{n}% vs low HP', { n }),
    selfBelowHalf: (n) => t('+{n}% when low', { n }), targetMoreHealth: (n) => t('+{n}% vs bigger', { n }),
};
function faceMod(m) {
    const n = m.pct;
    switch (m.mod) {
        case 'dealPct': return (FACE_MOD[m.when] || ((x) => t('+{n}% dmg', { n: x })))(n);
        case 'takePct': return n < 0 ? t('{n}% less dmg taken', { n: -n }) : t('{n}% more dmg taken', { n });
        case 'evadeFirstHit': return t('{n}% less from 1st hit', { n });
        case 'auraDealPct': return t('+{n}% team dmg', { n });
        default: return '';
    }
}
const FACE_WHEN = { battleStart: 'Start', turnStart: 'Each turn', attack: 'On attack', damaged: 'When hit', kill: 'On kill', death: 'On death' };

/** A creature's ability in a few words, for its card's face. */
export const abilityFace = (ability) => said(ability.effects.map(faceEffect).filter(Boolean).join(', '));
/** A creature's trait (or a blessing's grant) in a few words, for its card's face. */
export function passiveFace(p) {
    const parts = (p.mods || []).map(faceMod);
    for (const tr of p.triggers || []) parts.push(`${t(FACE_WHEN[tr.on], null, 'face')}: ${tr.effects.map(faceEffect).filter(Boolean).join(', ')}`);
    return said(parts.filter(Boolean).join(' · '));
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
