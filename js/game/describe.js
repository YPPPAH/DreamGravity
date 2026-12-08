// Writes a card's rules text from its data, so the words on screen can never drift from the rules.
import { T } from '../data/tuning.js';
import { CARDS } from '../data/cards.js';
import { statsOf } from './cards.js';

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
