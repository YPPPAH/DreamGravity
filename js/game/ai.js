// Players made of code.
//
// autoAction is the Auto switch and every enemy: simple and predictable. It uses an ability as soon
// as it is ready and useful, and aims at an enemy it can finish, otherwise where it hits hardest.
// It uses no dice, so it never changes the seeded random sequence.
//
// carefulAction stands in for a thinking player in the balance simulation: it tries every legal move
// and keeps the one that leaves the best position, which makes it focus fire and time abilities.
import { legalActions, applyAction } from './battle.js';
import { allies, enemies, hitAmount } from './effects.js';

function wants(s, u) {
    switch (u.ability.ai) {
        case 'noShield': return u.shield === 0;
        case 'twoEnemies': return enemies(s, u).length >= 2;
        case 'twoAllies': return allies(s, u).length >= 2;
        case 'allyHurt': return allies(s, u).some((a) => a.hp * 5 < a.maxHp * 4);       // somebody is below four fifths
        default: return true;
    }
}

function abilityPct(u) {
    const d = u.ability.effects.find((e) => e.op === 'damage');
    return d ? d.pct * (d.hits || 1) : 100;
}

function bestTarget(s, u, actions, pct) {
    let pick = actions[0];
    let top = -Infinity;
    for (const a of actions) {
        const t = s.units[a.target];
        const dmg = hitAmount(s, u, t, pct);
        const kills = dmg >= t.hp + t.shield;
        const score = (kills ? 1e9 + t.dmg * 1000 : 0) + dmg * 1000 - t.hp;
        if (score > top) { top = score; pick = a; }
    }
    return pick;
}

export function autoAction(s) {
    const u = s.units[s.active];
    const legal = legalActions(s);
    const abilities = legal.filter((a) => a.type === 'ability');
    if (abilities.length && wants(s, u)) {
        return u.ability.target === 'enemy' ? bestTarget(s, u, abilities, abilityPct(u)) : abilities[0];
    }
    return bestTarget(s, u, legal.filter((a) => a.type === 'attack'), 100);
}

/** How a finished battle looks from `side`: a win beats any loss, then the health left on each side. */
function outcome(s, side) {
    let mine = 0;
    let theirs = 0;
    for (const u of s.units) {
        if (!u) continue;
        const share = Math.max(0, u.hp) / u.maxHp;
        if (u.side === side) mine += share; else theirs += share;
    }
    return (s.winner === side ? 1000 : 0) + mine * 100 - theirs * 100;
}

/**
 * Tries every legal move, plays the rest of the battle out with Auto on both sides, and keeps the
 * move with the best ending. Much like a player asking "if I do this, do I still win?".
 */
export function carefulAction(s) {
    const side = s.units[s.active].side;
    const legal = legalActions(s);
    if (legal.length === 1) return legal[0];
    let pick = null;
    let top = -Infinity;
    for (const a of legal) {
        let next = applyAction(s, a).state;
        while (next.winner == null) next = applyAction(next, autoAction(next)).state;
        const score = outcome(next, side) + (a.type === 'attack' ? 0.001 : 0);
        if (score > top) { top = score; pick = a; }
    }
    return pick;
}
