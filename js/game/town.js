// Town projects (its numbers: js/data/tuning/town.js). One project at a time at the Plaza's lot, the same for everybody (a
// town hall, a clock tower, a flower garden...) and the materials it takes, a few rows of them. Everybody gives into the
// same counts (the server keeps them: town_gives), up to what each row asks, for as many weeks as it takes: at the last
// mark its building is built for good (js/game/townbuilt.js) and the lot goes on to the next. Each piece pays its giver a
// little at once; the marks (bronze, silver, gold: a share of the whole order filled) pay everybody who gave at least
// T.town.least points to it, by letter; the lot's picture grows a stage with each mark. A plaque names its top givers.
//
// Till 0.48.36 it was one project a week (its order keyed by the week's Monday, js/game/deep.js weekKey), and a week that
// missed the last mark left its building unbuilt: the owner's word, 2026-12-30, was to keep the gifts till it is built.
// An order's key is now its project's id; a week's key still reads (a save, a letter of before), as the week it was.
import { T } from '../data/tuning.js';
import { CARDS } from '../data/cards.js';
import { hashSeed } from './rng.js';
import { weekKey, weekEnds } from './deep.js';
import { builtList, townPick } from './townbuilt.js';

export { weekKey, weekEnds };
const DAY = 24 * 3600 * 1000;
const WEEK_RE = /^\d{4}-\d{2}-\d{2}$/;
/** Whether `key` is an order's: a project's id, or a week's Monday (an order of before 0.48.36). */
export const isTownKey = (key) => typeof key === 'string' && (WEEK_RE.test(key) || T.town.projects.some((p) => p.id === key));
// The Town hall was the project of the week of 21 December 2026, and that week ended short of its last mark: its gifts
// were kept for it (tools/supabase/schema.sql copies them to its own key), so its order is that week's, the same rows.
export const ORDER_WEEK = { townhall: '2026-12-21' };
/** A save's part in an order of a week whose gifts went on to a project: to that project (js/game/town.js cleanTown). */
const CARRIED = Object.fromEntries(Object.entries(ORDER_WEEK).map(([id, week]) => [week, id]));

/**
 * The project the lot works on now, its order's key: the owner's pick (the stats page) while it is not built, else the
 * first not built in T.town.projects' order (one added later only from its `from` week); null when every one is built:
 * then the lot rests till new ones come (the owner's word, 2026-12-30). `built`, `pick`: as the server says them.
 */
export function townCurrent(now, built = builtList(), pick = townPick()) {
    const week = weekKey(now);
    const open = T.town.projects.filter((p) => (!p.from || p.from <= week) && !built.includes(p.id));
    return (open.find((p) => p.id === pick) || open[0])?.id || null;
}
/** The key of the order the lot works on now (townCurrent), null when it rests. */
export const townKey = (now) => townCurrent(now);

/** Whether a project, or a row's material, is in the order of `week`: one added later says `from`, its first week
 *  (a Monday), so that a week already running, and those before, keep their order. */
const inWeek = (x, week) => !x?.from || x.from <= week;
/** A row's material: 'bark', or { id: 'brick', from: '2027-01-04' } for one added later. */
export const rowId = (x) => (typeof x === 'string' ? x : x?.id);

/** The project of a week (its Monday, 'YYYY-MM-DD'): the next of T.town.projects after the week before's (the order of
 *  a week, till 0.48.36). */
export function projectOf(week) {
    const list = T.town.projects.filter((p) => inWeek(p, week));
    const n = Math.round(Date.parse(`${week}T00:00:00Z`) / (7 * DAY));
    return list[((n % list.length) + list.length) % list.length];
}

/** A material's Market worth (T.market.material by its rarity). */
export const worthOf = (id) => T.market.material[CARDS[id]?.rarity] ?? 20;
/** The points a piece counts for, on the plaque and toward the least to share the marks. */
export const pointsOf = (id) => Math.max(1, Math.round(worthOf(id) / T.town.pointWorth));
/** What one piece given pays its giver, in coins. */
export const piecePay = (id) => Math.max(1, Math.round(worthOf(id) * T.town.payPct / 100));

/**
 * An order (`key`: a project's id, or a week's Monday for one of before): { week: its key, project, name, rows: [{ id,
 * need }] }. Each row asks for one of its materials (picked by the key: a project's rows stay the same till it is built),
 * as many as T.town.rowWorth of its rarity is worth. A row's material added later (`from`) is in a week's order from that
 * week, and in a project's only when it was there when the project began: add one to a project not begun yet.
 */
export function townOrder(key) {
    const week = WEEK_RE.test(key) ? key : null;
    const p = week ? projectOf(week) : T.town.projects.find((x) => x.id === key);
    if (!p) return { week: key, project: null, name: '', rows: [] };
    const seed = week || ORDER_WEEK[p.id] || p.id, asOf = week || ORDER_WEEK[p.id] || p.from || '';
    const rows = [];
    p.rows.forEach((list, i) => {
        const ids = list.filter((x) => !x?.from || x.from <= asOf).map(rowId).filter((id) => CARDS[id] && !rows.some((r) => r.id === id));
        if (!ids.length) return;
        const id = ids[hashSeed('town', seed, i) % ids.length];
        const worth = T.town.rowWorth[CARDS[id].rarity] ?? T.town.rowWorth.junk;
        rows.push({ id, need: Math.max(1, Math.round(worth / worthOf(id))) });
    });
    return { week: key, project: p.id, name: p.name, rows };
}

/** How much of an order is filled (`totals`: { id: given by everybody }), as a share of its worth: 0..1. */
export function filledOf(order, totals) {
    let got = 0, all = 0;
    for (const r of order.rows) {
        all += r.need * worthOf(r.id);
        got += Math.min(r.need, Math.max(0, totals[r.id] || 0)) * worthOf(r.id);
    }
    return all ? got / all : 0;
}
/** How many marks an order has reached (0 .. T.town.marks.length): also the stage its picture is at. */
export function marksOf(order, totals) {
    const pct = filledOf(order, totals) * 100;
    return T.town.marks.filter((m) => pct >= m.at - 1e-9).length;
}

/**
 * How an order stands (`week`: its key), from the server's rows ([[user, name, item, n]], every player's gifts to it): {
 * week, order, totals: { id: n }, reached (marks), pct (0..100, whole), mine (this player's points), mineBy: { id: n },
 * top: [{ name, pts, me }] (the most points first, T.town.top of them), givers (how many gave) }.
 */
export function townState(week, rows, user = null) {
    const order = townOrder(week);
    const asked = new Set(order.rows.map((r) => r.id));
    const totals = {}, mineBy = {}, by = new Map();
    for (const row of Array.isArray(rows) ? rows : []) {
        const [who, name, item, n] = row;
        if (!asked.has(item) || !(Number.isInteger(n) && n > 0)) continue;
        totals[item] = (totals[item] || 0) + n;
        if (who === user) mineBy[item] = (mineBy[item] || 0) + n;
        const b = by.get(who) || { name: '', pts: 0, me: who === user };
        b.pts += n * pointsOf(item);
        if (typeof name === 'string' && name) b.name = name;
        by.set(who, b);
    }
    const top = [...by.values()].sort((a, b) => b.pts - a.pts || a.name.localeCompare(b.name)).slice(0, T.town.top);
    return { week, order, totals, reached: marksOf(order, totals), pct: Math.floor(filledOf(order, totals) * 100), mine: by.get(user)?.pts || 0, mineBy, top, givers: by.size };
}

/**
 * What a give move asks for, checked against the week's order: { id: n } with whole numbers from 1 to T.town.most, and
 * only the order's materials. Throws a message for the player.
 */
export function givesOf(order, items) {
    if (!items || typeof items !== 'object' || Array.isArray(items)) throw new Error('Pick what to give.');
    const out = {};
    for (const [id, n] of Object.entries(items)) {
        if (!order.rows.some((r) => r.id === id)) throw new Error('The town does not need that now.');
        if (!Number.isInteger(n) || n < 0 || n > T.town.most) throw new Error('That is not a number to give.');
        if (n) out[id] = n;
    }
    if (!Object.keys(out).length) throw new Error('Pick what to give.');
    return out;
}

/** A save's part in the town projects, nothing given yet: the order of its last gift (`week`: its key, a project's id), its
 *  points in it, marks paid of it. `wk`, `wkPts` (only once given): the week of its last gift (its Monday) and the points
 *  it gave in that week, whatever the project (the bingo's town square: js/game/bingo.js COUNTS). `paidOf` ({ project: marks paid }, only when there is one): the marks paid of a project
 *  the lot left before it was built (the owner put another on it), so that coming back to it pays none twice. */
export const newTown = () => ({ week: '', pts: 0, paid: 0, at: 0, closed: false });
/** The save's (one from before has none). */
export const townOf = (s) => s.town || newTown();
/** A save's part as read (save.js validate): whole numbers, an order's key. One in a week whose gifts went on to a project
 *  (CARRIED) is in that project now, open again: its points and the marks it was paid go with it. */
export function cleanTown(t) {
    if (!t || typeof t !== 'object') return undefined;
    const whole = (n, most) => (Number.isInteger(n) && n >= 0 ? Math.min(n, most) : 0);
    const week = isTownKey(t.week) ? t.week : '';
    if (!week) return undefined;
    const on = CARRIED[week];
    const out = { week: on || week, pts: whole(t.pts, 1e9), paid: whole(t.paid, T.town.marks.length), at: Number.isFinite(t.at) && t.at >= 0 ? t.at : 0, closed: !on && t.closed === true };
    const left = t.paidOf && typeof t.paidOf === 'object' ? Object.entries(t.paidOf).filter(([id]) => T.town.projects.some((p) => p.id === id)) : [];
    if (left.length) out.paidOf = Object.fromEntries(left.map(([id, n]) => [id, whole(n, T.town.marks.length)]));
    if (WEEK_RE.test(t.wk) && whole(t.wkPts, 1e9)) Object.assign(out, { wk: t.wk, wkPts: whole(t.wkPts, 1e9) });
    return out;
}
/** The points a save's part gave in week `wk` (its Monday), to whatever project (one of before 0.48.36: its week's order's). */
export const weekPts = (t, wk) => (t?.wk === wk ? t.wkPts : t?.week === wk ? t.pts : 0) || 0;
/** The save's part for a gift to order `key`: the one it is in (open again, if the lot left it and came back), or a new one
 *  with the marks it was paid of that project before (`paidOf`, which keeps the part it leaves too). The week's points
 *  (`wk`, `wkPts`: the bingo's) go with it. */
export function townFor(t, key) {
    // (a building the owner took down starts again from nothing: one paid in full is a new part, from no mark)
    if (t?.week === key && !(t.closed && t.paid >= T.town.marks.length)) return { ...t, closed: false };
    const isProject = (id) => T.town.projects.some((p) => p.id === id);
    const paidOf = { ...(t?.paidOf || {}), ...(t?.week && isProject(t.week) ? { [t.week]: t.paid || 0 } : {}) };
    const was = paidOf[key] || 0;
    return { ...newTown(), week: key, paid: was >= T.town.marks.length ? 0 : was, ...(Object.keys(paidOf).length ? { paidOf } : {}), ...(t?.wk ? { wk: t.wk, wkPts: t.wkPts } : {}) };
}
/** Whether a save gave to project `key` before (`paidOf` has it: the marks it was paid there, maybe none) and is not in
 *  an open part of it now (its part closed when the lot left it, or a part of another project): the server counts it in
 *  `key` again when the lot comes back to it (server/play.js), once the part it is in owes nothing more (townDue). (Until
 *  0.48.38 only a closed part was counted back: a gift of a few pieces to the owner's pick in between left a giver out of
 *  the project for good: bug hunt 5, B2.) */
export const townBack = (t, key) => !!(key && t?.week && (t.week !== key || t.closed) && t.paidOf && Object.hasOwn(t.paidOf, key) && t.paidOf[key] < T.town.marks.length);
/** Whether the server should look again for marks a save is owed: it gave enough to an order whose marks are not all paid
 *  (`key`: the order the lot works on now, townKey; one before it is looked at once more, and closed). */
export function townDue(s, now, key) {
    const t = s.town;
    if (!t?.week || t.closed || t.paid >= T.town.marks.length || t.pts < T.town.least) return false;
    return t.week !== key || !(now - t.at < T.town.checkMs && now >= t.at);
}
