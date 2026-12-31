// The town hall's bingo (its numbers: js/data/tuning/bingo.js), once the town hall is built (js/game/townbuilt.js) and
// switched on (`bingo`: js/data/features.js). A card of 4 x 4 squares a week, the same for everybody: each square a task
// the game already counts (fish caught, Forest wins, packs opened...). A player does a square by doing its task its goal's
// times that week; the first of everybody to do one puts their face on it (the server keeps who did which:
// tools/supabase/schema.sql bingo_done). Each line of four squares done pays every player who did a square that week.
//
// A save's part, save.bingo: { week, base: { task: count }, did: [square], paid: [line], at, closed, last? }:
//   week    the week ('YYYY-MM-DD', its Monday) it counts for: it begins with the save's first move of the week
//           (bingoWeek, run after every move by js/game/ops.js applyOp)
//   base    each task's count as the week began (what the week's squares count from; a weekly task needs none)
//   did     the squares of the week the player did, told to the server (bingoNew: done, not told yet)
//   paid    the lines of the week paid to the player (LINES' numbers, FULL: the whole card)
//   at      when the server last looked for lines others filled (bingoDue); closed: nothing more is looked for
//   last    the week before, while its lines are still to be looked for once more: { week, did, paid }
import { T } from '../data/tuning.js';
import { hashSeed, makeRng } from './rng.js';
import { weekKey, deepNow } from './deep.js';
import { everStats } from './fishing.js';
import { weekPts } from './town.js';

const B = () => T.bingo;
const WEEK_RE = /^\d{4}-\d{2}-\d{2}$/;

/** The card's squares: 4 x 4, numbered row by row from the top left. */
export const SIDE = 4;
export const SQUARES = SIDE * SIDE;
const ALL = [...Array(SQUARES).keys()];
/** The lines, by their squares: the 4 rows, the 4 columns, the 2 diagonals. */
export const LINES = [
    ...[0, 1, 2, 3].map((r) => [0, 1, 2, 3].map((c) => r * SIDE + c)),
    ...[0, 1, 2, 3].map((c) => [0, 1, 2, 3].map((r) => r * SIDE + c)),
    [0, 5, 10, 15], [3, 6, 9, 12],
];
/** The whole card, among the lines paid. */
export const FULL = LINES.length;

const whole = (n) => (Number.isSafeInteger(n) && n > 0 ? n : 0);

/** What each task counts in a save: of all time (the week's: what it grew by since the week began), or (`weekly`) of
 *  the week itself, which the save keeps by itself. "Fight in the Cave" counts a fight as it ends, won or lost (given
 *  up: lost, as the page says), not as it begins: started and left at once, it counted for nothing done (the owner,
 *  2026-12-31, bug hunt 7; js/game/save.js validate starts the count of a save from before). */
export const COUNTS = {
    fish: (s) => everStats(s).fish,
    forest: (s) => s.counters?.forestWon,
    packs: (s) => s.counters?.pack,
    shake: (s) => s.counters?.shake,
    cave: (s) => s.counters?.fought,                                             // (fights ended, won or lost, below)
    town: { weekly: (s, week) => weekPts(s.town, week) },                         // (the points given that week, to any project)
    upgrade: (s) => s.counters?.upgrade,
    craft: (s) => s.counters?.craft,
    dust: (s) => s.counters?.dusted,
    trips: (s) => s.counters?.expedition,
    found: (s) => Object.keys(s.index || {}).length,
    geode: (s) => (s.counters?.geode || 0) + (s.counters?.smallGeode || 0),       // (a Small Geode cracked counts too)
    chips: (s) => s.casino?.ever?.bet,
    deep: { weekly: (s, week) => deepNow(s, week).cleared },
    bottle: (s) => s.river?.bottles,
    dig: (s) => s.river?.dug,
    dry: (s) => s.river?.dried,
    dam: (s) => s.river?.dams,
    merchant: (s) => s.counters?.merchant,
    museum: (s) => s.museum?.given?.length,
};
const ever = (id, s) => (typeof COUNTS[id] === 'function' ? whole(COUNTS[id](s)) : 0);

/** The tasks that may be drawn in `week` (one added later: from its `from`). */
const poolOf = (week) => Object.entries(B().tasks).filter(([id, t]) => COUNTS[id] && !(t.from && t.from > week)).map(([id]) => id);

const cards = new Map();                  // (a week's card, worked out once)
/** The week's card: its 16 tasks' ids, square by square. The same for everybody. */
export function bingoCard(week) {
    if (!cards.has(week)) {
        if (cards.size > 8) cards.clear();
        cards.set(week, makeRng(hashSeed('bingo', week)).shuffle(poolOf(week)).slice(0, SQUARES));
    }
    return cards.get(week);
}

/** Every task's count in a save as it stands (those the week grows from: not the weekly ones). */
export function countsOf(s) {
    const out = {};
    for (const [id, c] of Object.entries(COUNTS)) if (typeof c === 'function') out[id] = whole(c(s));
    return out;
}

/** How much of each square's task the player did in `week`: [n, ...] square by square. */
export function progressOf(s, week) {
    const b = s.bingo;
    return bingoCard(week).map((id) => {
        const c = COUNTS[id];
        if (c.weekly) return whole(c.weekly(s, week));
        if (b?.week !== week) return 0;
        const now = ever(id, s);
        return Math.max(0, now - (Object.hasOwn(b.base, id) ? b.base[id] : now));
    });
}

/** The squares of `week` the player did and has not told yet (they go to the server's card). */
export function bingoNew(s, week) {
    const card = bingoCard(week), did = s.bingo?.week === week ? s.bingo.did : [];
    return progressOf(s, week).flatMap((n, q) => (n >= B().tasks[card[q]].goal && !did.includes(q) ? [q] : []));
}

/** The lines the squares `done` fill (LINES' numbers, and FULL once every square is done). */
export function linesOf(done) {
    const set = new Set(done);
    const out = LINES.flatMap((l, i) => (l.every((q) => set.has(q)) ? [i] : []));
    if (ALL.every((q) => set.has(q))) out.push(FULL);
    return out;
}

/** A line's name (its letter's `board`: 'line0'... 'line9', 'card'). */
export const lineBoard = (line) => (line === FULL ? 'card' : `line${line}`);
export const lineOfBoard = (board) => (board === 'card' ? FULL : Number(String(board || '').replace('line', '')));
export const lineName = (line) => (line === FULL ? 'The whole card' : line < SIDE ? `Row ${line + 1}` : line < 2 * SIDE ? `Column ${line - SIDE + 1}` : 'A diagonal');

/** What a line pays (FULL: the whole card). */
export const linePrize = (line) => {
    const p = line === FULL ? B().card : B().line;
    return { coins: p.coins || 0, dust: p.dust || 0, packs: { ...(p.packs || {}) } };
};

/** A list of squares as told: whole numbers of the card, each once, in order. */
export const squaresOf = (list) => [...new Set((Array.isArray(list) ? list : []).filter((q) => Number.isInteger(q) && q >= 0 && q < SQUARES))].sort((a, b) => a - b);
const linesIn = (list) => [...new Set((Array.isArray(list) ? list : []).filter((l) => Number.isInteger(l) && l >= 0 && l <= FULL))].sort((a, b) => a - b);

/**
 * After every move (js/game/ops.js applyOp): the save's first move of a week begins the week (its counts start from the
 * save as it was before the move, `before`). The week before, if lines of it may still be owed (squares done, not
 * closed), is kept as `last`, for the server to look at once more.
 */
export function bingoWeek(before, s, now) {
    if (!Number.isFinite(now)) return;
    const week = weekKey(now), b = s.bingo;
    if (b?.week && b.week >= week) return;
    const last = b?.week && !b.closed && b.did.length && b.paid.length <= FULL ? { week: b.week, did: b.did, paid: b.paid } : null;
    s.bingo = { week, base: countsOf(before), did: [], paid: [], at: 0, closed: false, ...(last ? { last } : {}) };
}

/** The weeks the server should look at for lines a save is owed: the week before (once: it is over), and this week at
 *  most every checkMs once the player did a square of it and some line is still unpaid. */
export function bingoDue(s, now) {
    const b = s.bingo, out = [];
    if (!b) return out;
    if (b.last) out.push(b.last.week);
    if (b.week === weekKey(now) && !b.closed && b.did.length && b.paid.length <= FULL && !(now - b.at < B().checkMs && now >= b.at)) out.push(b.week);
    return out;
}

/**
 * The squares done (`done`: everybody's, as the server's card has them, and the player's `did`, just told) of `week`:
 * each line they fill not paid yet pays the player, once they did a square of the week. @returns { save part, paid }
 */
export function bingoPay(w, { did = [], done = [], closed = false, letter = false } = {}) {
    const mine = squaresOf([...w.did, ...did]);
    const full = mine.length ? linesOf([...done, ...mine]) : [];
    const due = full.filter((l) => !w.paid.includes(l));
    return { part: { ...w, did: mine, paid: linesIn([...w.paid, ...due]), closed: w.closed === true || closed }, due, letter };
}

/** The server's card of a week (rows: [[square, user, name, look, hat, at], ...], the first of each square first) as the
 *  page sees it: each square's first (name, look, hat; `me`), how many did it, whether `user` did; the lines full. */
export function bingoBoard(week, rows, user) {
    const squares = ALL.map(() => ({ first: null, n: 0, mine: false }));
    const players = new Set();
    for (const r of Array.isArray(rows) ? rows : []) {
        if (!Array.isArray(r)) continue;
        const [q, who, name, look, hat] = r;
        if (!Number.isInteger(q) || q < 0 || q >= SQUARES) continue;
        const sq = squares[q];
        sq.n += 1;
        players.add(who);
        if (who === user) sq.mine = true;
        if (!sq.first) sq.first = { name: String(name || ''), look: String(look || ''), hat: String(hat || ''), me: who === user };
    }
    const done = ALL.filter((q) => squares[q].n > 0);
    return { week, squares, done, lines: linesOf(done), players: players.size };
}

/** A save's part as read (save.js validate). */
export function cleanBingo(b) {
    if (!b || typeof b !== 'object' || typeof b.week !== 'string' || !WEEK_RE.test(b.week)) return undefined;
    const base = {};
    for (const [id, n] of Object.entries(b.base && typeof b.base === 'object' ? b.base : {})) if (typeof COUNTS[id] === 'function' && Number.isSafeInteger(n) && n >= 0) base[id] = n;
    const l = b.last;
    const last = l && typeof l === 'object' && typeof l.week === 'string' && WEEK_RE.test(l.week) && l.week < b.week ? { week: l.week, did: squaresOf(l.did), paid: linesIn(l.paid) } : null;
    return { week: b.week, base, did: squaresOf(b.did), paid: linesIn(b.paid), at: Number.isFinite(b.at) && b.at >= 0 ? b.at : 0, closed: b.closed === true, ...(last ? { last } : {}) };
}
