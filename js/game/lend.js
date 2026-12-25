// Helpers lent to friends (T.lend: js/data/tuning/lend.js). A player lends one of their creatures as their helper; their
// friends see it under slot 3 of their squad and may take it into that slot for the Cave's fights (T.lend.modes), where
// it fights in place of their own slot 3, as its owner's card (its level, and the equipment and blessing it carries in its
// owner's squad). The friend's squad stays as it is: the Farm, the Deep and the rest go on with their own slot 3. The
// helper stays its owner's: nothing of it ever goes into the friend's save but the battle unit made of it for one fight.
// Each such fight won pays its owner Stardust, up to a weekly cap, by letter.
//
// The save keeps it in `lend` (none in a save from before: lendOf gives the empty one):
//   uid     the creature this player lends (null: none)
//   take    the friend's helper this player took into slot 3: the friend's handle (js/game/trade.js friendHandle), or null
//   paid    how many of the wins counted for this player's helper were paid (all time: the database's `total`)
//   week, wins  the week ('YYYY-MM-DD', its Monday) and the wins counted in it, as the server last looked
//   lookAt  when the server last looked at the wins; lentAt: when this player last chose (or stopped lending) a helper
// The server keeps what friends see of a helper (lend_helpers: tools/supabase/schema.sql; server/lend.js) and finds it
// when a fight starts, from the owner's card rows as they are then.
import { T } from '../data/tuning.js';
import { CARDS } from '../data/cards.js';
import { unitOf, cardLevel } from './cards.js';

/** The squad slot a friend's helper fills: the third. */
export const HELPER_SLOT = 2;
const EMPTY = { uid: null, take: null, paid: 0, week: '', wins: 0, lookAt: 0, lentAt: 0 };
const WEEK = /^\d{4}-\d{2}-\d{2}$/;
const whole = (n) => Number.isSafeInteger(n) && n >= 0;

/** A save's lending, every part of it there (the empty one when it has none). */
export function lendOf(save) {
    const l = save?.lend;
    return l && typeof l === 'object' ? { ...EMPTY, ...l } : { ...EMPTY };
}

/** Whether a text can be a friend's handle (js/game/trade.js friendHandle: two numbers in base 36, one after the other). */
export const isHandle = (x) => typeof x === 'string' && /^[0-9a-z]{2,16}$/.test(x);

/** `lend` of a save as it was read, cleaned (save.js validate): null when it holds nothing. */
export function cleanLend(raw) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
    const uid = typeof raw.uid === 'string' && raw.uid.length <= 80 ? raw.uid : null;
    const out = {
        uid, take: isHandle(raw.take) ? raw.take : null,
        paid: whole(raw.paid) ? raw.paid : 0, week: typeof raw.week === 'string' && WEEK.test(raw.week) ? raw.week : '',
        wins: whole(raw.wins) ? raw.wins : 0, lookAt: whole(raw.lookAt) ? raw.lookAt : 0, lentAt: whole(raw.lentAt) ? raw.lentAt : 0,
    };
    return Object.entries(out).some(([key, v]) => v !== EMPTY[key]) ? out : null;
}

/** The most wins of a helper counted in a week (the weekly cap of its owner's Stardust). */
export const weekWins = () => Math.max(0, Math.floor(T.lend.weekMost / Math.max(1, T.lend.dust)));

/**
 * The helper a save lends, as its friends get it: { uid, c (the creature card), e, b (the equipment and blessing it carries
 * in the squad, else in the first of the other teams it is in, else none: { uid, card } or null) }, or null. A creature out
 * on an expedition (`away`: uids) helps nobody until it is back.
 */
export function lentHelper(save, away = []) {
    const uid = lendOf(save).uid;
    const c = uid ? save.cards?.[uid] : null;
    if (!c || CARDS[c.id]?.kind !== 'creature' || away.includes(uid)) return null;
    const teams = [save.squad, ...(Array.isArray(save.teams) ? save.teams : [])].filter(Array.isArray);
    const slot = teams.flat().find((x) => x && x.c === uid) || {};
    const gear = (role, kind) => {
        const g = typeof slot[role] === 'string' ? save.cards[slot[role]] : null;
        return g && CARDS[g.id]?.kind === kind ? { uid: slot[role], card: g } : null;
    };
    return { uid, c, e: gear('e', 'equipment'), b: gear('b', 'blessing') };
}

/**
 * What the server keeps for friends to see of a save's helper (lend_helpers.helper): { uid, e, b (uids or null), cards:
 * { uid: card } }, or null when it lends none.
 */
export function lendRow(save, away = []) {
    const h = lentHelper(save, away);
    if (!h) return null;
    const cards = { [h.uid]: h.c };
    if (h.e) cards[h.e.uid] = h.e.card;
    if (h.b) cards[h.b.uid] = h.b.card;
    return { uid: h.uid, e: h.e?.uid ?? null, b: h.b?.uid ?? null, cards: structuredClone(cards) };
}

/**
 * What of a helper's row friends see changing: its cards, but their XP only as the level it makes. (A lent creature on
 * the Farm gains XP all the time: the row is written again only when its level, a card or a gear's upgrade changes.)
 */
export function lendKey(name, row) {
    if (!row) return 'none';
    const cards = Object.fromEntries(Object.entries(row.cards || {}).map(([uid, c]) => [uid, { ...c, xp: CARDS[c.id]?.kind === 'creature' ? cardLevel(c) : c.xp }]));
    return JSON.stringify([name, row.uid, row.e, row.b, cards]);
}

/**
 * A helper as it fights, from its row and its owner's cards as they are now (`cards`: uid -> card; the rows the database
 * still has): { c, e, b } (cards, e and b null when gone), or null when the creature is no longer its owner's.
 */
export function helperFrom(row, cards) {
    if (!row || typeof row !== 'object' || typeof row.uid !== 'string' || !cards || typeof cards !== 'object') return null;
    const of = (uid, kind) => {
        const card = typeof uid === 'string' ? cards[uid] : null;
        return card && typeof card === 'object' && CARDS[card.id]?.kind === kind ? card : null;
    };
    const c = of(row.uid, 'creature');
    return c ? { c, e: of(row.e, 'equipment'), b: of(row.b, 'blessing') } : null;
}

/** Whether a helper the server sent with a move is one that can fight: a creature, and gear of the right kinds or none. */
export function helperOk(h) {
    const is = (card, kind) => card && typeof card === 'object' && CARDS[card.id]?.kind === kind && Number.isFinite(card.xp) && card.xp >= 0;
    return !!h && typeof h === 'object' && is(h.c, 'creature') && (h.e == null || is(h.e, 'equipment')) && (h.b == null || is(h.b, 'blessing'));
}

/** A helper's battle unit: its owner's card, with its gear (`lent`: its owner's name, shown over it in the arena). */
export function helperUnit(h, name = '') {
    const unit = unitOf(h.c, h.e || null, h.b || null);
    return { ...unit, lent: String(name || '').slice(0, 20) };
}

/** Whether a save's taken helper fights in a fight of `mode`: one taken, and a Cave fight it goes into (T.lend.modes). */
export const helperFights = (save, mode) => !!lendOf(save).take && T.lend.modes.includes(mode);

/**
 * Whether the server should look at what a save's helper won (to pay it): while it lends one, and for T.lend.afterMs
 * after it stopped (a fight begun with it may end later), at most every T.lend.checkMs.
 */
export function lendDue(save, now) {
    const l = lendOf(save);
    if (!l.uid && !(l.lentAt && now - l.lentAt < T.lend.afterMs)) return false;
    return now - l.lookAt >= T.lend.checkMs || now < l.lookAt;
}
