// The building blocks abilities and passives are made of. Everything here works on a battle state
// that the caller owns (js/game/battle.js clones before calling) and appends to an event list.
//
// Six ops: damage, heal, shield, status, charge, cleanse.
import { T, elementPct } from '../data/tuning.js';
import { STATUSES } from '../data/statuses.js';
import { step } from './rng.js';

export const alive = (u) => !!u && u.hp > 0;
export const allies = (s, u) => s.units.filter((x) => x && x.side === u.side && x.hp > 0);
export const enemies = (s, u) => s.units.filter((x) => x && x.side !== u.side && x.hp > 0);
export const statusOf = (u, id) => u.statuses.find((x) => x.id === id);
export const modsOf = (u) => u.passives.flatMap((p) => p.mods || []);

function rand(s) {
    const r = step(s.rng);
    s.rng = r.a;
    return r.value;
}

function holds(when, src, tgt) {
    switch (when) {
        case undefined: case null: return true;
        case 'firstAttack': return !src.attacked;
        case 'targetBurning': return !!statusOf(tgt, 'burn');
        case 'targetBelowHalf': return tgt.hp * 2 < tgt.maxHp;
        case 'selfBelowHalf': return src.hp * 2 < src.maxHp;
        case 'targetMoreHealth': return tgt.maxHp > src.maxHp;
        default: throw new Error(`unknown condition: ${when}`);
    }
}

/** From this round on, every hit grows, so no battle can stall. */
export const fatiguePct = (round) => 100 + Math.max(0, round - T.battle.fatigueFrom + 1) * T.battle.fatiguePct;

/** How much less the first hit on `tgt` this round does (its biggest "evade" mod), 0 if none. */
export const evadePct = (tgt) => Math.max(0, ...modsOf(tgt).filter((m) => m.mod === 'evadeFirstHit').map((m) => m.pct));

/**
 * What a hit of `pct` percent of the attacker's damage would do to `tgt` right now, before shields.
 * Pure: it changes nothing, so the Auto player can use it to choose targets.
 * `indirect`: a hit from a passive (reflect, on-attack extras), which Primed does not double:
 * Primed is for the creature's own next attack only.
 */
export function hitAmount(s, src, tgt, pct, { indirect = false } = {}) {
    let bonus = (statusOf(src, 'boost')?.power || 0) - (statusOf(src, 'weaken')?.power || 0);
    if (!indirect && statusOf(src, 'primed')) bonus += 100;
    for (const m of modsOf(src)) if (m.mod === 'dealPct' && holds(m.when, src, tgt)) bonus += m.pct;
    for (const a of allies(s, src)) {
        if (a !== src) for (const m of modsOf(a)) if (m.mod === 'auraDealPct') bonus += m.pct;
    }
    bonus = Math.max(-90, bonus);
    let take = 100;
    for (const m of modsOf(tgt)) if (m.mod === 'takePct') take += m.pct;
    take = Math.max(10, take);
    // whole-number maths in two exact steps, so every device gets the same answer
    let amount = Math.floor(src.dmg * pct * (100 + bonus) / 10000);
    amount = Math.floor(amount * elementPct(src.element, tgt.element) * fatiguePct(s.round) * take / 1e6);
    if (!tgt.evaded) {
        // (more than one, from its trait and its family: the biggest counts)
        const evade = evadePct(tgt);
        if (evade) amount = Math.floor(amount * (100 - evade) / 100);
    }
    return Math.max(1, amount);
}

/** The passive of a unit that keeps it up at 1 health once a fight (its `endure` mod), or null. */
const endurer = (u) => u.passives.find((p) => (p.mods || []).some((m) => m.mod === 'endure')) || null;

/**
 * Takes health (shield first unless `pierce`). Returns the health actually lost. A creature with an `endure` mod (the
 * Giant's Moss Heart: js/game/giantrelics.js) lives through the first blow of the fight that would knock it out, any
 * blow (a burn too), left with 1 health; its passive's name shows as it does. With `once` on the mod, only the first of
 * its side to fall does, however many carry it (noted in the battle's state, `once`, as a once-a-fight trigger is).
 */
export function damage(s, tgt, amount, ev, { from = null, pierce = false, kind = 'hit', strong = false, weak = false } = {}) {
    if (!alive(tgt)) return 0;
    let absorbed = 0;
    if (!pierce && tgt.shield > 0) {
        absorbed = Math.min(tgt.shield, amount);
        tgt.shield -= absorbed;
    }
    let lost = Math.min(tgt.hp, amount - absorbed);
    const could = lost >= tgt.hp && !tgt.endured ? endurer(tgt) : null;
    // (as a once trigger's key, its side's; `of`: its holder's, when a side holds several players' creatures)
    const once = could?.mods.find((m) => m.mod === 'endure' && m.once);
    const side = once ? `${tgt.side}:${could.name}${once.of != null ? `:${once.of}` : ''}` : null;
    const endures = could && !(side && (s.once || []).includes(side)) ? could : null;
    if (endures) {
        tgt.endured = true;
        if (side) (s.once ||= []).push(side);
        lost = tgt.hp - 1;
        ev.push({ t: 'trigger', unit: tgt.id, name: endures.name });
    }
    tgt.hp -= lost;
    if (tgt.hp <= 0) {
        tgt.statuses = [];
        tgt.shield = 0;
    }
    ev.push({ t: 'damage', unit: tgt.id, from, amount, absorbed, lost, hp: tgt.hp, shield: tgt.shield, kind, strong, weak });
    if (tgt.hp <= 0) {
        ev.push({ t: 'death', unit: tgt.id });
        fire(s, tgt, 'death', { attacker: from == null ? null : s.units[from] }, ev, { posthumous: true });
    }
    return lost;
}

export function heal(s, tgt, amount, ev, by = tgt) {
    if (!alive(tgt)) return 0;
    const gained = Math.min(tgt.maxHp - tgt.hp, Math.max(0, amount));
    if (gained <= 0) return 0;
    tgt.hp += gained;
    ev.push({ t: 'heal', unit: tgt.id, by: by.id, amount: gained, hp: tgt.hp });
    return gained;
}

function lowest(list, f) {
    return list.length ? [list.reduce((a, b) => (f(b) < f(a) ? b : a))] : [];
}

function select(s, to, ctx) {
    const me = ctx.actor;
    switch (to) {
        case 'self': return [me];
        case 'target': return ctx.target ? [ctx.target] : [];
        case 'attacker': return ctx.attacker ? [ctx.attacker] : [];
        case 'allEnemies': return enemies(s, me);
        case 'allAllies': return allies(s, me);
        case 'randomEnemy': {
            const list = enemies(s, me);
            return list.length ? [list[Math.floor(rand(s) * list.length)]] : [];
        }
        case 'weakestEnemy': return lowest(enemies(s, me), (u) => u.hp);
        case 'weakestAlly': return lowest(allies(s, me), (u) => u.hp / u.maxHp);
        default: throw new Error(`unknown target: ${to}`);
    }
}

function strike(s, src, tgt, e, ctx, ev) {
    // (a creature that has fallen strikes only from its own "when it falls" passive)
    if ((!alive(src) && !ctx.posthumous) || !alive(tgt)) return;
    // a dealPct that is `told` (the Giant's Tooth: js/game/giantrelics.js) shows its passive's name as it counts, on the
    // creature's own hits (it counts in a passive's too, unsaid)
    if (!ctx.indirect) for (const p of src.passives) if ((p.mods || []).some((m) => m.told && m.mod === 'dealPct' && holds(m.when, src, tgt))) ev.push({ t: 'trigger', unit: src.id, name: p.name });
    const el = elementPct(src.element, tgt.element);
    const amount = hitAmount(s, src, tgt, e.pct, { indirect: !!ctx.indirect });
    const evade = tgt.evaded ? 0 : evadePct(tgt);
    if (evade) {
        tgt.evaded = true;
        ev.push({ t: 'evade', unit: tgt.id, pct: evade });
    }
    // (only the creature's own attack or ability uses Primed up: battle.js reads this from the action's ctx)
    if (!ctx.indirect && statusOf(src, 'primed')) ctx.usedPrimed = true;
    const lost = damage(s, tgt, amount, ev, {
        from: src.id, pierce: !!e.pierce, kind: ctx.indirect ? 'reflect' : 'hit', strong: el > 100, weak: el < 100,
    });
    ctx.dealt = true;
    if (e.leech && lost > 0) heal(s, src, Math.floor(lost * e.leech / 100), ev);
    if (ctx.indirect) {
        // damage from a passive never sets off other passives (thorns answer no thorns); only a passive's `chain` hit
        // that knocks a foe out sets that same passive off again (the Earthshaker Club's rocks bring down more rocks:
        // js/game/giantrelics.js). Each needs one more foe down, so it ends.
        if (e.chain && ctx.passive && !alive(tgt)) firePassive(s, src, ctx.passive, 'kill', { target: tgt }, ev, !!ctx.posthumous);
        return;
    }
    fire(s, src, 'attack', { target: tgt }, ev);
    if (alive(tgt)) fire(s, tgt, 'damaged', { attacker: src }, ev);
    else fire(s, src, 'kill', { target: tgt }, ev);
}

function addStatus(s, tgt, e, ctx, ev) {
    if (!alive(tgt)) return;
    const def = STATUSES[e.id];
    if (!def) throw new Error(`unknown status: ${e.id}`);
    let power = e.power || 0;
    if (e.id === 'burn') power = Math.max(1, Math.floor(ctx.actor.dmg * power / 100));
    // a timed status put on a creature during its own turn should not lose a turn right away
    const fresh = def.kind === 'timed' && s.turnOf === tgt.id;
    let st = statusOf(tgt, e.id);
    if (st) {
        st.turns = Math.max(st.turns, e.turns);
        st.power = Math.max(st.power, power);
    } else {
        st = { id: e.id, turns: e.turns, power };
        tgt.statuses.push(st);
    }
    if (fresh) st.fresh = true;
    ev.push({ t: 'status', unit: tgt.id, by: ctx.actor.id, id: e.id, turns: st.turns, power: st.power });
}

/** Runs a list of effects for `ctx.actor`. */
export function run(s, effects, ctx, ev) {
    for (const e of effects) {
        if (!ctx.posthumous && !alive(ctx.actor)) return;
        switch (e.op) {
            case 'damage':
                for (let h = 0; h < (e.hits || 1); h++) {
                    for (const tgt of select(s, e.to, ctx)) strike(s, ctx.actor, tgt, e, ctx, ev);
                }
                break;
            case 'heal':
                for (const tgt of select(s, e.to, ctx)) heal(s, tgt, Math.floor(tgt.maxHp * e.pctMax / 100), ev, ctx.actor);
                break;
            case 'shield':
                for (const tgt of select(s, e.to, ctx)) {
                    if (!alive(tgt)) continue;
                    tgt.shield = Math.max(tgt.shield, Math.floor(tgt.maxHp * e.pctMax / 100));
                    ev.push({ t: 'shield', unit: tgt.id, by: ctx.actor.id, shield: tgt.shield });
                }
                break;
            case 'status':
                for (const tgt of select(s, e.to, ctx)) addStatus(s, tgt, e, ctx, ev);
                break;
            case 'charge':
                for (const tgt of select(s, e.to, ctx)) {
                    if (!alive(tgt)) continue;
                    tgt.charge = Math.max(0, Math.min(tgt.cost, tgt.charge + e.n));
                    ev.push({ t: 'charge', unit: tgt.id, charge: tgt.charge });
                }
                break;
            case 'cleanse':
                for (const tgt of select(s, e.to, ctx)) {
                    if (!alive(tgt) || !tgt.statuses.some((x) => STATUSES[x.id].bad)) continue;
                    tgt.statuses = tgt.statuses.filter((x) => !STATUSES[x.id].bad);
                    ev.push({ t: 'cleanse', unit: tgt.id });
                }
                break;
            default:
                throw new Error(`unknown op: ${e.op}`);
        }
    }
}

/** Runs the unit's passives that listen for `on`. */
export function fire(s, unit, on, extra, ev, { posthumous = false } = {}) {
    if (!unit || (!posthumous && !alive(unit))) return;
    for (const p of unit.passives) firePassive(s, unit, p, on, extra, ev, posthumous);
}

/**
 * Runs one passive's triggers that listen for `on`. A trigger with `once` works once a fight for its side, however many
 * of the side's creatures carry that passive: the first of them it fires for (the Giant's War Horn and Quake Drum,
 * js/game/giantrelics.js; noted in the battle's state, `once`).
 */
function firePassive(s, unit, p, on, extra, ev, posthumous = false) {
    for (const tr of p.triggers || []) {
        if (tr.on !== on) continue;
        if (tr.once) {
            const key = `${unit.side}:${p.name}`;
            if ((s.once ||= []).includes(key)) continue;
            s.once.push(key);
        }
        const out = [];
        run(s, tr.effects, { actor: unit, indirect: true, posthumous, passive: p, ...extra }, out);
        if (out.length) ev.push({ t: 'trigger', unit: unit.id, name: p.name }, ...out);
    }
}

/** Start-of-turn effects of statuses that tick (burn). */
export function tick(s, u, ev) {
    for (const st of [...u.statuses]) {
        if (STATUSES[st.id].kind !== 'tick') continue;
        if (st.id === 'burn') damage(s, u, st.power, ev, { kind: 'burn' });
        if (!alive(u)) return;
        st.turns--;
        // (the board shows each count going down as it happens, not on the next creature's move)
        ev.push(st.turns <= 0 ? { t: 'expire', unit: u.id, id: st.id } : { t: 'turns', unit: u.id, id: st.id, turns: st.turns });
    }
    u.statuses = u.statuses.filter((x) => x.turns > 0);
}

/** End-of-turn countdown of timed statuses. */
export function countDown(u, ev) {
    if (!alive(u)) return;
    for (const st of u.statuses) {
        if (STATUSES[st.id].kind !== 'timed') continue;
        if (st.fresh) delete st.fresh;
        else {
            st.turns--;
            ev.push(st.turns <= 0 ? { t: 'expire', unit: u.id, id: st.id } : { t: 'turns', unit: u.id, id: st.id, turns: st.turns });
        }
    }
    u.statuses = u.statuses.filter((x) => x.turns > 0);
}
