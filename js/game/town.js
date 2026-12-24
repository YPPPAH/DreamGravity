// Town projects (its numbers: js/data/tuning/town.js). One order a week at the Plaza's lot, the same for everybody: a
// project in turn (a town hall, a clock tower, a flower garden...) and the materials it takes, a few rows of them.
// Everybody gives into the same counts (the server keeps them: town_gives), up to what each row asks. Each piece pays its
// giver a little at once; the marks (bronze, silver, gold: a share of the whole order filled) pay everybody who gave at
// least T.town.least points that week, by letter; the lot's picture grows a stage with each mark. A plaque names the
// week's top givers. The week starts on Monday at midnight UTC, as the Deep's (js/game/deep.js weekKey).
import { T } from '../data/tuning.js';
import { CARDS } from '../data/cards.js';
import { hashSeed } from './rng.js';
import { weekKey, weekEnds } from './deep.js';

export { weekKey, weekEnds };
const DAY = 24 * 3600 * 1000;
const WEEK_RE = /^\d{4}-\d{2}-\d{2}$/;

/** Whether a project, or a row's material, is in the order of `week`: one added later says `from`, its first week
 *  (a Monday), so that a week already running, and those before, keep their order. */
const inWeek = (x, week) => !x?.from || x.from <= week;
/** A row's material: 'bark', or { id: 'brick', from: '2027-01-04' } for one added later. */
export const rowId = (x) => (typeof x === 'string' ? x : x?.id);

/** The project of a week (its Monday, 'YYYY-MM-DD'): the next of T.town.projects after the week before's. */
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
 * The week's order: { week, project, name, rows: [{ id, need }] }. Each row asks for one of its materials (picked by the
 * week), as many as T.town.rowWorth of its rarity is worth.
 */
export function townOrder(week) {
    const p = projectOf(week);
    const rows = [];
    p.rows.forEach((list, i) => {
        const ids = list.filter((x) => inWeek(x, week)).map(rowId).filter((id) => CARDS[id] && !rows.some((r) => r.id === id));
        if (!ids.length) return;
        const id = ids[hashSeed('town', week, i) % ids.length];
        const worth = T.town.rowWorth[CARDS[id].rarity] ?? T.town.rowWorth.junk;
        rows.push({ id, need: Math.max(1, Math.round(worth / worthOf(id))) });
    });
    return { week, project: p.id, name: p.name, rows };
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
 * How a week stands, from the server's rows ([[user, name, item, n]], every player's gifts of the week): { week, order,
 * totals: { id: n }, reached (marks), pct (0..100, whole), mine (this player's points), mineBy: { id: n }, top: [{ name,
 * pts, me }] (the most points first, T.town.top of them), givers (how many gave) }.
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
        if (!order.rows.some((r) => r.id === id)) throw new Error('The town does not need that this week.');
        if (!Number.isInteger(n) || n < 0 || n > T.town.most) throw new Error('That is not a number to give.');
        if (n) out[id] = n;
    }
    if (!Object.keys(out).length) throw new Error('Pick what to give.');
    return out;
}

/** A save's part in the town projects, nothing given yet: the week of its last gift, its points then, marks paid of it. */
export const newTown = () => ({ week: '', pts: 0, paid: 0, at: 0, closed: false });
/** The save's (one from before has none). */
export const townOf = (s) => s.town || newTown();
/** A save's part as read (save.js validate): whole numbers, a week as a date. */
export function cleanTown(t) {
    if (!t || typeof t !== 'object') return undefined;
    const whole = (n, most) => (Number.isInteger(n) && n >= 0 ? Math.min(n, most) : 0);
    const week = typeof t.week === 'string' && WEEK_RE.test(t.week) ? t.week : '';
    if (!week) return undefined;
    return { week, pts: whole(t.pts, 1e9), paid: whole(t.paid, T.town.marks.length), at: Number.isFinite(t.at) && t.at >= 0 ? t.at : 0, closed: t.closed === true };
}
/** Whether the server should look again for marks a save is owed: it gave enough in a week whose marks are not all paid. */
export function townDue(s, now) {
    const t = s.town;
    if (!t?.week || t.closed || t.paid >= T.town.marks.length || t.pts < T.town.least) return false;
    return t.week !== weekKey(now) || !(now - t.at < T.town.checkMs && now >= t.at);
}
