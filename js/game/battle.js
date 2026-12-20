// The turn-based squad battle. Pure and deterministic: a seed, two squads and a list of actions
// always give the same battle, so it can be replayed, simulated and, later, run on a server.
//
//   createBattle({ seed, sides, first }) -> { state, events }
//   legalActions(state)                  -> [{ type: 'attack' | 'ability', target }]
//   applyAction(state, action)           -> { state, events }     never changes its input
//   replay({ seed, sides, first, actions, enemy }) -> { state, events, used }
//
// A side is up to three unit specs from js/game/cards.js (unitOf, wildUnit). Units get ids 0..2 for
// side 0 (the player) and 3..5 for side 1. Events carry the resulting numbers, so a screen can play
// a battle back without reading the state.
import { T } from '../data/tuning.js';
import { alive, enemies, statusOf, run, fire, tick, countDown } from './effects.js';
import { FAMILIES, FAMILY_OF } from '../data/families.js';

export function createBattle({ seed, sides, first = 0 }) {
    const units = [];
    sides.forEach((specs, side) => {
        for (let slot = 0; slot < 3; slot++) {
            const spec = specs[slot];
            units.push(spec ? {
                ...structuredClone(spec), id: side * 3 + slot, side, slot,
                hp: spec.maxHp, shield: 0, charge: 0, statuses: [], attacked: false, evaded: false,
            } : null);
        }
    });
    if (!units.slice(0, 3).some(Boolean) || !units.slice(3).some(Boolean)) throw new Error('both sides need a creature');
    familyPassives(units);
    // turns alternate between the sides, each side going through its creatures in slot order;
    // an empty slot does not cost a side its place in the queue
    // a unit with `turns` (a boss) takes that many places in its side's queue
    const lists = [0, 1].map((side) => units.filter((u) => u && u.side === side).flatMap((u) => new Array(u.turns || 1).fill(u.id)).slice(0, 3));
    const order = [];
    for (let i = 0; i < 3; i++) {
        for (const side of [first, 1 - first]) if (lists[side][i] != null) order.push(lists[side][i]);
    }
    const s = { seed: seed >>> 0, rng: seed >>> 0, round: 1, order, ptr: -1, turnOf: null, active: null, winner: null, units };
    const ev = [{ t: 'start', first }];
    for (const id of new Set(order)) fire(s, s.units[id], 'battleStart', {}, ev);
    nextTurn(s, ev);
    return { state: s, events: ev };
}

/**
 * Families (js/data/families.js): two creatures of a family on a side each get its small bonus, three its power,
 * as one more passive. (A boss alone, or creatures of three families, get nothing.)
 */
export function familyPassives(units) {
    for (const side of [0, 1]) {
        const mine = units.filter((u) => u && u.side === side);
        const count = {};
        for (const u of mine) { const f = FAMILY_OF[u.cardId]; if (f) count[f] = (count[f] || 0) + 1; }
        for (const u of mine) {
            const f = FAMILY_OF[u.cardId];
            if (!f || count[f] < 2) continue;
            u.family = { id: f, n: count[f] };
            u.passives = [...u.passives, { name: FAMILIES[f].name, ...structuredClone(FAMILIES[f][count[f] >= 3 ? 'three' : 'two']) }];
        }
    }
}

function checkEnd(s, ev) {
    if (s.winner != null) return true;
    const a = s.units.some((u) => u && u.side === 0 && u.hp > 0);
    const b = s.units.some((u) => u && u.side === 1 && u.hp > 0);
    if (a && b) return false;
    finish(s, a ? 0 : 1, ev);         // if both sides fall at once, the defender wins
    return true;
}

function finish(s, winner, ev) {
    s.winner = winner;
    s.active = null;
    s.turnOf = null;
    ev.push({ t: 'end', winner });
}

function healthShare(s, side) {
    let hp = 0;
    let max = 0;
    for (const u of s.units) if (u && u.side === side) { hp += Math.max(0, u.hp); max += u.maxHp; }
    return hp / max;
}

/** Moves to the next creature that can act and runs everything that happens before it chooses. */
function nextTurn(s, ev) {
    for (;;) {
        if (checkEnd(s, ev)) return;
        s.ptr++;
        if (s.ptr >= s.order.length) {
            s.ptr = 0;
            s.round++;
            for (const u of s.units) if (u) u.evaded = false;
            if (s.round > T.battle.maxRounds) {
                finish(s, healthShare(s, 0) > healthShare(s, 1) ? 0 : 1, ev);
                return;
            }
            ev.push({ t: 'round', round: s.round });
        }
        const u = s.units[s.order[s.ptr]];
        if (!alive(u)) continue;
        s.turnOf = u.id;
        ev.push({ t: 'turn', unit: u.id, round: s.round });
        if (u.charge < u.cost) {
            u.charge++;
            ev.push({ t: 'charge', unit: u.id, charge: u.charge });
        }
        tick(s, u, ev);
        if (alive(u)) fire(s, u, 'turnStart', {}, ev);
        if (checkEnd(s, ev)) return;
        if (!alive(u)) { s.turnOf = null; continue; }
        if (statusOf(u, 'stun')) {
            ev.push({ t: 'skip', unit: u.id });
            countDown(u, ev);
            s.turnOf = null;
            continue;
        }
        s.active = u.id;
        return;
    }
}

/** What the creature whose turn it is may do. An enemy that is guarding must be targeted first. */
export function legalActions(s) {
    if (s.winner != null || s.active == null) return [];
    const u = s.units[s.active];
    const foes = enemies(s, u);
    const guards = foes.filter((f) => statusOf(f, 'taunt'));
    const targets = guards.length ? guards : foes;
    const out = targets.map((t) => ({ type: 'attack', target: t.id }));
    if (u.charge >= u.cost) {
        if (u.ability.target === 'enemy') for (const t of targets) out.push({ type: 'ability', target: t.id });
        else out.push({ type: 'ability', target: null });
    }
    return out;
}

export function applyAction(state, action) {
    if (state.winner != null) throw new Error('the battle is over');
    const target = action.target ?? null;
    if (!legalActions(state).some((a) => a.type === action.type && a.target === target)) {
        throw new Error(`illegal action: ${JSON.stringify(action)}`);
    }
    const s = structuredClone(state);
    const ev = [];
    const u = s.units[s.active];
    const ctx = { actor: u, target: target == null ? null : s.units[target] };
    s.active = null;
    if (action.type === 'attack') {
        ev.push({ t: 'action', unit: u.id, type: 'attack', target, name: 'Attack' });
        run(s, [{ op: 'damage', to: 'target', pct: 100 }], ctx, ev);
    } else {
        u.charge = 0;
        ev.push({ t: 'action', unit: u.id, type: 'ability', target, name: u.ability.name });
        ev.push({ t: 'charge', unit: u.id, charge: 0 });
        run(s, u.ability.effects, ctx, ev);
    }
    if (ctx.dealt) u.attacked = true;
    if (ctx.usedPrimed && alive(u)) {
        u.statuses = u.statuses.filter((x) => x.id !== 'primed');
        ev.push({ t: 'expire', unit: u.id, id: 'primed' });
    }
    countDown(u, ev);
    s.turnOf = null;
    nextTurn(s, ev);
    return { state: s, events: ev };
}

/**
 * Plays a recorded battle. `actions` are side 0's choices in order; `enemy(state)` chooses for side 1.
 * Stops early if the actions run out, so it also restores a battle that is still going.
 */
export function replay({ seed, sides, first = 0, actions = [], enemy }) {
    let { state, events } = createBattle({ seed, sides, first });
    const all = [...events];
    let used = 0;
    while (state.winner == null) {
        const side = state.units[state.active].side;
        let action;
        if (side === 1) action = enemy(state);
        else if (used < actions.length) action = actions[used++];
        else break;
        const r = applyAction(state, action);
        state = r.state;
        all.push(...r.events);
    }
    return { state, events: all, used };
}

/** Plays a battle to the end with one policy per side. */
export function playOut({ seed, sides, first = 0, policies }) {
    let { state, events } = createBattle({ seed, sides, first });
    const all = [...events];
    while (state.winner == null) {
        const r = applyAction(state, policies[state.units[state.active].side](state));
        state = r.state;
        all.push(...r.events);
    }
    return { state, events: all };
}
