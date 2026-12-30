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
//
// Once the town hall stands, the projects are given at the board inside it (the owner, 2026-12-30: "inside the th we could
// do a board where multiple projects are posted and when one is fulfilled it drops in the game"): T.town.posted of them at
// once (townPosted), each with its own counts, marks and plaque; one reaching its last mark is built at once and the next
// goes up: the owner's pick if there is one, else the next in line. A save keeps a part of each project it gave to (`parts`).
import { T } from '../data/tuning.js';
import { CARDS } from '../data/cards.js';
import { featureOn } from '../data/features.js';
import { hashSeed } from './rng.js';
import { weekKey, weekEnds } from './deep.js';
import { builtList, townPick, townBegun } from './townbuilt.js';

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
/** Whether the projects are given at the board inside the town hall: it stands (and town buildings show; `shown`: whether
 *  they do, the switch's word by default). Till then at the Plaza's lot, one at a time (townCurrent). */
export const boardOn = (built = builtList(), shown = featureOn('buildings')) => shown && built.includes('townhall');

/**
 * The projects that can be given to now, their orders' keys in T.town.projects' order (so each keeps its place). Before the
 * town hall stands: the one the lot works on (townCurrent). Once it stands: T.town.posted of those not built, on its board:
 * the begun ones first (somebody gave to them: they stay till built), then the owner's pick, then the next in line (the
 * owner, 2026-12-30: "Your pick, else next"). None when every one is built. `begun`: as the server says it (town_now);
 * `shown`: whether town buildings show (the stats page, which keeps no switches of its own, says it).
 */
export function townPosted(now, built = builtList(), pick = townPick(), begun = townBegun(), shown = featureOn('buildings')) {
    if (!boardOn(built, shown)) {
        const one = townCurrent(now, built, pick);
        return one ? [one] : [];
    }
    const week = weekKey(now);
    const open = T.town.projects.filter((p) => (!p.from || p.from <= week) && !built.includes(p.id)).map((p) => p.id);
    const most = T.town.posted;
    const on = open.filter((id) => begun.includes(id)).slice(0, most);
    if (pick && open.includes(pick) && !on.includes(pick) && on.length < most) on.push(pick);
    for (const id of open) if (on.length < most && !on.includes(id)) on.push(id);
    return open.filter((id) => on.includes(id));
}
/** The key of the first order that can be given to now (townPosted), null when every one is built. */
export const townKey = (now) => townPosted(now)[0] ?? null;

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

/** A save's part in the town projects: `parts`, one for each order it gave to (its key: a project's id, or a week's
 *  Monday for an order of before 0.48.36): { pts: its points in it, paid: its marks paid, at: when they were last looked
 *  for, closed: nothing more to look for (the project left the board, or an order of before), done: its project was built
 *  and the marks looked for after it }. `wk`, `wkPts` (only once given): the week of its last gift (its Monday) and the
 *  points it gave in that week, whatever the project (the bingo's town square: js/game/bingo.js COUNTS).
 *  (Till 0.48.48 a save had one part, the order of its last gift: `week`, `pts`, `paid`, `at`, `closed`, and `paidOf`, the
 *  marks paid of the projects it left: cleanTown reads it into `parts`, nothing of it lost.) */
export const newTown = () => ({ parts: {} });
/** The save's (one from before has none). */
export const townOf = (s) => s.town || newTown();
const newPart = () => ({ pts: 0, paid: 0, at: 0, closed: false });
/** A save's part in order `key` (`t`: its town part), a new one when it gave nothing to it. */
export const partOf = (t, key) => t?.parts?.[key] || newPart();
/** A save's part as read (save.js validate): whole numbers, orders' keys. One in a week whose gifts went on to a project
 *  (CARRIED) is in that project now, open again: its points and the marks it was paid go with it. */
export function cleanTown(t) {
    if (!t || typeof t !== 'object') return undefined;
    const whole = (n, most) => (Number.isInteger(n) && n >= 0 ? Math.min(n, most) : 0);
    const M = T.town.marks.length;
    const part = (p, closed) => ({ pts: whole(p.pts, 1e9), paid: whole(p.paid, M), at: Number.isFinite(p.at) && p.at >= 0 ? p.at : 0, closed, ...(p.done === true ? { done: true } : {}) });
    const parts = {};
    if (t.parts && typeof t.parts === 'object' && !Array.isArray(t.parts)) {
        for (const [key, p] of Object.entries(t.parts)) {
            if (!isTownKey(key) || !p || typeof p !== 'object') continue;
            const on = CARRIED[key];
            if (!on || !parts[on]) parts[on || key] = part(p, !on && p.closed === true);
        }
    } else {
        // (a save of before 0.48.48: the marks paid of the projects it left, then the part of its last gift)
        const left = t.paidOf && typeof t.paidOf === 'object' ? Object.entries(t.paidOf).filter(([id]) => T.town.projects.some((p) => p.id === id)) : [];
        for (const [id, n] of left) parts[id] = { ...newPart(), paid: whole(n, M), closed: true };
        if (isTownKey(t.week)) {
            const on = CARRIED[t.week];
            parts[on || t.week] = part(t, !on && t.closed === true);
        }
    }
    const out = { parts };
    if (WEEK_RE.test(t.wk) && whole(t.wkPts, 1e9)) Object.assign(out, { wk: t.wk, wkPts: whole(t.wkPts, 1e9) });
    return Object.keys(parts).length || out.wk ? out : undefined;
}
/** The points a save's part gave in week `wk` (its Monday), to whatever project (one of before 0.48.36: its week's order's). */
export const weekPts = (t, wk) => (t?.wk === wk ? t.wkPts : t?.parts?.[wk]?.pts) || 0;
/** A save's part in order `key` before a gift to it: its own, or a new one when its project's building was taken down
 *  after it was built (the owner's test: it starts again from nothing, no mark paid). */
export function partFor(t, key, built = builtList()) {
    const p = partOf(t, key);
    return (p.done || (p.closed && p.paid >= T.town.marks.length)) && !built.includes(key) ? newPart() : p;
}
/**
 * The order a save is owed a look at, for the marks reached by everybody's gifts since (server/play.js, by letter): its
 * key, or null. A project on the board: at most every T.town.checkMs once it gave T.town.least points (and at once when
 * its part was closed: the project came back onto the board); one built: once more, and done; any other (it left the
 * board, an order of before): once more, and closed. The one looked at longest ago first.
 */
export function townDueKey(t, now, posted = townPosted(now), built = builtList()) {
    let best = null;
    for (const [key, p] of Object.entries(t?.parts || {})) {
        if (p.paid >= T.town.marks.length) continue;
        const due = built.includes(key) ? !p.done
            : posted.includes(key) ? p.closed || (p.pts >= T.town.least && !(now - p.at < T.town.checkMs && now >= p.at))
                : !p.closed && p.pts >= T.town.least;
        if (due && (!best || p.at < best.at)) best = { key, at: p.at };
    }
    return best?.key ?? null;
}
