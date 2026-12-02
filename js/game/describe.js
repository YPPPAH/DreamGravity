// Writes a card's rules text from its data, so the words on screen can never drift from the rules.
import { T } from '../data/tuning.js';
import { CARDS } from '../data/cards.js';
import { statsOf } from './cards.js';

const times = (n) => (n === 2 ? 'twice' : `${n} times`);
const turns = (n) => (n === 1 ? '1 turn' : `${n} turns`);

function effect(e) {
    const who = {
        self: 'itself', target: 'the target', attacker: 'the attacker', allEnemies: 'all enemies', allAllies: 'all allies',
        randomEnemy: 'a random enemy', weakestEnemy: 'the enemy with the least health', weakestAlly: 'your weakest ally',
    }[e.to];
    switch (e.op) {
        case 'damage': {
            let s;
            if (e.to === 'target') s = `Hits one enemy for ${e.pct}% damage`;
            else if (e.to === 'attacker') s = `Deals ${e.pct}% damage back to the attacker`;
            else s = `Hits ${who} for ${e.pct}% damage`;
            if (e.hits > 1) s += `, ${times(e.hits)}`;
            if (e.pierce) s += ', ignoring shields';
            if (e.leech) s += ', and heals itself by the damage dealt';
            return s;
        }
        case 'heal': return e.to === 'self' ? `Heals itself for ${e.pctMax}% of its health` : `Heals ${who} for ${e.pctMax}% of their health`;
        case 'shield': return e.to === 'self' ? `Gains a shield worth ${e.pctMax}% of its health` : `Shields ${who} for ${e.pctMax}% of their health`;
        case 'status':
            switch (e.id) {
                case 'burn': return `Burns ${who} for ${e.power}% damage a turn, for ${turns(e.turns)}`;
                case 'weaken': return `${cap(who)} deal ${e.power}% less damage for ${turns(e.turns)}`.replace('The target deal', 'The target deals');
                case 'boost': return `${cap(who)} deal ${e.power}% more damage for ${turns(e.turns)}`.replace('Itself deal', 'It deals');
                case 'stun': return `${cap(who)} skips its next turn`;
                case 'taunt': return `Enemies must target it for ${turns(e.turns)}`;
                case 'primed': return 'Its next attack hits double';
                default: return `Applies ${e.id}`;
            }
        case 'charge': return e.n > 0 ? `${cap(who)} gains ${e.n} charge` : `${cap(who)} loses ${-e.n} charge`;
        case 'cleanse': return `Clears burns and other bad effects from ${who}`;
        default: return '';
    }
}

const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const join = (parts) => parts.filter(Boolean).join('. ') + '.';

function mod(m) {
    switch (m.mod) {
        case 'dealPct':
            switch (m.when) {
                case 'firstAttack': return `Its first attack of the battle hits ${m.pct}% harder`;
                case 'targetBurning': return `Deals ${m.pct}% more damage to burning enemies`;
                case 'targetBelowHalf': return `Deals ${m.pct}% more damage to enemies below half health`;
                case 'selfBelowHalf': return `Deals ${m.pct}% more damage while below half health`;
                case 'targetMoreHealth': return `Deals ${m.pct}% more damage to enemies with more health than it`;
                default: return `Deals ${m.pct}% more damage`;
            }
        case 'takePct': return m.pct < 0 ? `Takes ${-m.pct}% less damage from every hit` : `Takes ${m.pct}% more damage`;
        case 'evadeFirstHit': return `The first hit on it each round does ${m.pct}% less`;
        case 'auraDealPct': return `Its allies deal ${m.pct}% more damage`;
        default: return '';
    }
}

const WHEN = { battleStart: 'At the start of battle', turnStart: 'At the start of its turn', attack: 'When it attacks', damaged: 'When it is hit', kill: 'When it downs an enemy', death: 'When it falls' };

function passive(p) {
    const parts = (p.mods || []).map(mod);
    for (const tr of p.triggers || []) {
        const body = tr.effects.map(effect).join(', and ');
        parts.push(`${WHEN[tr.on]}: ${body.charAt(0).toLowerCase() + body.slice(1)}`);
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
    const tail = ` Half as much again on ${T.elementNames[def.element].toLowerCase()} creatures.`;
    if (def.kind === 'equipment') {
        const parts = [];
        if (def.stats.damage) parts.push(`+${num('damage')} damage`);
        if (def.stats.health) parts.push(`+${num('health')} health`);
        return `Gives its creature ${parts.join(' and ')}.${tail}`;
    }
    return passive(fill(def.grant, num('power'))) + tail;
}

export const elementLine = (element) => {
    const beats = T.beats[element];
    const loses = Object.keys(T.beats).find((k) => T.beats[k] === element);
    return `${T.elementNames[element]}: strong against ${T.elementNames[beats]}, weak against ${T.elementNames[loses]}.`;
};

export const cardText = (id) => (CARDS[id].kind === 'creature' ? creatureText(CARDS[id]) : { text: attachmentText(CARDS[id]) });
