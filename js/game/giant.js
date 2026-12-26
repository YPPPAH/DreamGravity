// The Giant: a weekly boss that every player wears down, online or not (its numbers: js/data/tuning/giant.js).
//
// One Giant a week (the Deep's week: Monday to Monday, UTC), with one health bar shared by everybody; the server
// keeps it (giant_weeks and giant_hits: tools/supabase/schema.sql, server/memory-db.js). A player has a few swings
// a day: in each, the server plays their squad against the Giant for a few rounds (giantFight), and the health it
// took comes off the bar. The Giant in a swing has the bar's health left, so the swing that empties it fells it.
// When it falls, everybody who dealt `minShare` of its health or more gets a letter with loot by their share
// (giantLoot; the server's giantPrize move). Standing at the week's end, it escapes and pays nobody.
//
// What a save keeps (save.giant, none in a save from before it: giantOf gives the defaults):
//   week    the week it last swung at the Giant in ('' none), dealt: its health taken that week (as the server counted)
//   day, n  the day (UTC, 'YYYY-MM-DD') of its last swing and how many swings it made that day
//   done    the weeks settled: paid, escaped, or swung at too little (the newest few)
//   lookAt  when the server last looked whether its week's Giant fell (ms)
import { T } from '../data/tuning.js';
import { CARDS } from '../data/cards.js';
import { createBattle, applyAction } from './battle.js';
import { autoAction } from './ai.js';
import { weekKey, weekEnds } from './deep.js';
import { worthOf } from './town.js';
import { relicSum } from './giantrelics.js';

const G = () => T.giant;
const DAY = 24 * 3600 * 1000;

export const GIANT_ID = 'moss_giant';
export const GIANT_NAME = 'Moss Giant';
/** Its picture in the world (assets/mini/moss_giant.png: drawn by tools/art/giant.py), in art pixels. */
export const GIANT_SIZE = [84, 96];

export { weekKey, weekEnds };
/** The week before `week` ('YYYY-MM-DD', a Monday). */
export const prevWeek = (week) => new Date(Date.parse(`${week}T00:00:00Z`) - 7 * DAY).toISOString().slice(0, 10);
/** The oldest week the database keeps (older ones are deleted as hits come). */
export const oldestWeek = (week) => new Date(Date.parse(`${week}T00:00:00Z`) - (G().weeksKept - 1) * 7 * DAY).toISOString().slice(0, 10);
export const WEEK = /^\d{4}-\d{2}-\d{2}$/;

/** The week's Giant's health, for `players` who swung at the week before's. */
export const giantHp = (players) => G().hpPerPlayer * Math.max(G().leastPlayers, Number.isInteger(players) && players > 0 ? players : 0);

const LEVEL_MULT = () => 1 + (G().level - 1) * T.level.statPct / 100;

/** The Giant as a battle unit, with `left` health (the shared bar's). */
export function giantUnit(left) {
    const dmg = Math.round(G().damage * LEVEL_MULT());
    return {
        cardId: GIANT_ID, name: GIANT_NAME, element: 'earth', level: G().level, dmg, maxHp: Math.max(1, Math.round(left)),
        cost: 3, ability: { name: 'Rockfall', cost: 3, target: 'none', ai: 'always', effects: [{ op: 'damage', to: 'allEnemies', pct: G().rockPct }] },
        passives: [], elder: true, turns: G().turns,
    };
}

/**
 * A swing: the squad (battle units, null for an empty slot) against the Giant with `left` health, for `rounds` rounds
 * at most, on Auto. The same wherever it is played. @returns {{ seed, sides, events, dealt, fell }} dealt: the health
 * it took
 */
export function giantFight({ seed, squad, left }) {
    const sides = [squad, [giantUnit(left)]];
    let { state, events } = createBattle({ seed, sides });
    const all = [...events];
    while (state.winner == null && state.round <= G().rounds) {
        const r = applyAction(state, autoAction(state));
        state = r.state;
        all.push(...r.events);
    }
    const g = state.units[3];
    const hpLeft = Math.max(0, g.hp);
    return { seed, sides, events: all, dealt: Math.max(0, g.maxHp - hpLeft), fell: hpLeft <= 0 };
}

/** A save's Giant, with the defaults for a save that never met it. */
export function giantOf(save) {
    const g = save?.giant || {};
    return {
        week: typeof g.week === 'string' ? g.week : '', dealt: Number.isFinite(g.dealt) ? g.dealt : 0,
        day: typeof g.day === 'string' ? g.day : '', n: Number.isInteger(g.n) ? g.n : 0,
        done: Array.isArray(g.done) ? g.done : [], lookAt: Number.isFinite(g.lookAt) ? g.lookAt : 0,
    };
}

/** Swings a save has a day: T.giant.swings, and one more with the Giant's Toenail held (js/game/giantrelics.js). */
export const swingsOf = (save) => G().swings + relicSum(save, 'swings');
/** Swings a save has left on the day `dateKey`. */
export const swingsLeft = (save, dateKey) => { const g = giantOf(save); return Math.max(0, swingsOf(save) - (g.day === dateKey ? g.n : 0)); };

/** Whether the server is to look if the save's Giant fell (to pay it, or let it go): a week swung at and not settled, and
 *  the last look `checkMs` ago, or that week over. */
export function giantDue(save, now) {
    const g = giantOf(save);
    if (!g.week || g.done.includes(g.week)) return false;
    return weekKey(now) !== g.week || now - g.lookAt >= G().checkMs || now < g.lookAt;
}

/** A share of the Giant's health (0..1): `mine` of `hp`. */
export const shareOf = (mine, hp) => (hp > 0 && mine > 0 ? Math.min(1, mine / hp) : 0);

/** The loot for a share of a fallen Giant: { coins, dust, packs }, or null below `minShare`. */
export function giantLoot(share) {
    if (!(share >= G().minShare)) return null;
    const band = G().bands.filter((b) => share >= b.from).at(-1);
    return {
        coins: Math.round(G().coins.base + G().coins.per * share),
        dust: Math.round(G().dust.base + G().dust.per * share),
        packs: { ...(band?.packs || {}) },
    };
}

// ---- Giant's Hollow (the switch 'hollow', js/data/features.js): the Giant's own map under the River (js/ui/giant.js,
// js/ui/hollow.js). Two things more there, both the server's to count (giant_parts, giant_hits.at:
// tools/supabase/schema.sql "Giant's Hollow"):
//   the catapult: built together, a new one each week. Everybody gives materials into the same counts (each row up to
//     what it asks); built, every swing at that week's Giant fires it once: a boulder, after the squad's fight.
//   swings together: a swing within T.giant.together.ms of another player's last swing at the same Giant hits harder.

/** The catapult's rows (T.giant.catapult.rows): [{ id, need }], only materials the game has. */
export const catapultRows = () => G().catapult.rows.filter((r) => CARDS[r.id] && Number.isInteger(r.need) && r.need > 0);

/**
 * How a week's catapult stands, from the server's rows ([[user, name, item, n]]: every player's pieces given that week):
 * { rows: [{ id, need, got, mine }], built, stage (its picture: 0 a build site .. 3 built), pct (0..100 of its worth, as
 * the town's: js/game/town.js worthOf), builders: [{ name, n, me }] (pieces given, the most first; no account named) }.
 */
export function catapultState(rows, user = null) {
    const order = catapultRows();
    const asked = new Set(order.map((r) => r.id));
    const got = {}, mine = {}, by = new Map();
    for (const row of Array.isArray(rows) ? rows : []) {
        if (!Array.isArray(row)) continue;
        const [who, name, item, n] = row;
        if (!asked.has(item) || !(Number.isInteger(n) && n > 0)) continue;
        const me = user != null && who === user;
        got[item] = (got[item] || 0) + n;
        if (me) mine[item] = (mine[item] || 0) + n;
        const b = by.get(who) || { name: '', n: 0, me };
        b.n += n;
        if (typeof name === 'string' && name) b.name = name;
        by.set(who, b);
    }
    let all = 0, have = 0;
    const list = order.map((r) => {
        const g = Math.min(r.need, got[r.id] || 0);
        all += r.need * worthOf(r.id);
        have += g * worthOf(r.id);
        return { id: r.id, need: r.need, got: g, mine: mine[r.id] || 0 };
    });
    const built = list.length > 0 && list.every((r) => r.got >= r.need);
    const pct = built ? 100 : all ? Math.min(99, Math.floor((have * 100) / all)) : 0;
    const stage = built ? 3 : G().catapult.stages.filter((at) => pct >= at).length;
    const builders = [...by.values()].sort((a, b) => b.n - a.n || a.name.localeCompare(b.name)).slice(0, 5);
    return { rows: list, built, stage, pct, builders };
}

/**
 * What a give to the catapult asks for: { id: n } with whole numbers from 1 to T.giant.catapult.most, and only its rows'
 * materials. Throws a message for the player.
 */
export function catapultGives(items) {
    if (!items || typeof items !== 'object' || Array.isArray(items)) throw new Error('Pick what to give.');
    const rows = catapultRows();
    const out = {};
    for (const [id, n] of Object.entries(items)) {
        if (!rows.some((r) => r.id === id)) throw new Error('The catapult does not take that.');
        if (!Number.isInteger(n) || n < 0 || n > G().catapult.most) throw new Error('That is not a number to give.');
        if (n) out[id] = n;
    }
    if (!Object.keys(out).length) throw new Error('Pick what to give.');
    return out;
}

/** The boulder a built catapult throws after a swing that took `dealt` of the `left` the Giant had: no more than is left. */
export const boulderOf = (left, dealt) => Math.max(0, Math.min(G().catapult.boulder, Math.round(left - dealt)));

/**
 * The swing this one comes together with: the latest of another player's last swings (`by`: [{ user, name, at }], `at` in
 * ms) no longer than T.giant.together.ms before `now`. @returns { name, at } or null
 */
export function togetherWith(by, user, now) {
    let best = null;
    for (const x of Array.isArray(by) ? by : []) {
        if (!x || x.user === user || !Number.isFinite(x.at) || x.at > now || now - x.at > G().together.ms) continue;
        if (!best || x.at > best.at) best = x;
    }
    return best ? { name: typeof best.name === 'string' ? best.name : '', at: best.at } : null;
}

/** A battle unit of a swing together: its damage T.giant.together.pct% higher (as Fury's). */
export const withTogether = (unit) => unit && { ...unit, dmg: Math.round(unit.dmg * (100 + G().together.pct) / 100) };
