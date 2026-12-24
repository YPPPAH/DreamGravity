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
import { createBattle, applyAction } from './battle.js';
import { autoAction } from './ai.js';
import { weekKey, weekEnds } from './deep.js';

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

/** Swings a save has left on the day `dateKey`. */
export const swingsLeft = (save, dateKey) => { const g = giantOf(save); return Math.max(0, G().swings - (g.day === dateKey ? g.n : 0)); };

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
