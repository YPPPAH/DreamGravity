// The server's side of helpers lent to friends (js/game/lend.js; the numbers: T.lend; the database's side:
// tools/supabase/schema.sql lend_helpers). Behind the `lend` switch (js/data/features.js, off until the owner switches it on
// once the SQL is run): while it is off, nothing here asks the database anything.
//
// What friends see of a player's helper is written after that player's requests, when it changed (a verified player's
// only). A friend's Cave fight with it reads its owner's cards as they are then (not as they were seen), and only while they
// are still the owner's. A fight won with it is counted for its owner (a weekly cap), and the owner's save is paid what was
// counted and not paid yet, now and then, by letter (js/game/ops.js lendPaid).
//
//   db.lendSet(user, { handle, name, helper, now })   what friends see of a player's helper (helper null: none lent)
//   db.lendList(since, n)     -> [{ user, handle, name, helper, week, wins }]: the helpers lent by players seen since then,
//                                the latest first
//   db.lendGet(handle, since) -> { user, name, helper, cards } or null: one of them (by its owner's handle), with its owner's
//                                cards of it as they are now (cards: uid -> card; those still the owner's)
//   db.lendWin(handle, from, fromName, week, most) -> true when a friend's won fight with it was counted (never its owner's
//                                own, nor past `most` in that week)
//   db.lendMine(user)         -> { total, week, wins, by, id }: what that player's helper won for friends (total: all time)
import { T } from '../js/data/tuning.js';
import { featureOn } from '../js/data/features.js';
import { lendOf, lendRow, lendKey, helperFrom, helperFights, lendDue, weekWins } from '../js/game/lend.js';
import { friendHandle } from '../js/game/trade.js';
import { profileOf } from '../js/game/profile.js';
import { weekKey } from '../js/game/deep.js';
import { awayUids } from '../js/game/expeditions.js';

const DAY_MS = 86400000;
const sinceOf = (now) => now - T.lend.seenDays * DAY_MS;
const on = () => featureOn('lend');

/** A call that may fail without the game failing: its answer, or null. */
async function quiet(call) {
    try { return await call(); } catch { return null; }
}

/**
 * The 'lendLook' look: { now, verified, week, helpers: [{ to (the friend's handle), name, c, e, b (cards) }], mine: { wins
 * (this week's of this player's own helper), most } }. A guest sees none (their wins would count for nobody's cap).
 */
export async function lendLook(user, verified, db, now) {
    if (!on()) return { result: { now, helpers: [], mine: null } };
    if (!verified) return { result: { now, verified: false, helpers: [], mine: null } };
    const rows = await quiet(() => db.lendList(sinceOf(now), T.lend.most + 1));
    if (!rows) return { error: 'Your friends\' helpers cannot be seen now. Try again later.' };
    const week = weekKey(now);
    const own = rows.find((r) => r.user === user) || (await quiet(() => db.lendMine(user)));
    const helpers = rows.filter((r) => r.user !== user).slice(0, T.lend.most).flatMap((r) => {
        const h = helperFrom(r.helper, r.helper?.cards);
        const full = r.week === week && Number(r.wins) >= weekWins();        // (its week's Stardust all won)
        return h && typeof r.handle === 'string' ? [{ to: r.handle, name: String(r.name || ''), c: h.c, e: h.e, b: h.b, full }] : [];
    });
    return { result: { now, verified: true, week, helpers, mine: { wins: own && own.week === week ? Number(own.wins) || 0 : 0, most: weekWins() } } };
}

/**
 * Before a Cave fight starts (op: the 'startBattle' move): the friend's helper the player took, found as its owner's cards
 * are now (`op.helper`), or gone (`op.gone`: the friend lends none now, or it is no longer theirs: the player's own slot 3
 * fights). The database out of reach: the fight starts without it, the helper still taken.
 */
export async function lendFight(op, { user, verified, save, db, now }) {
    if (!on() || !verified || !helperFights(save, op.mode)) return;
    let got;
    try { got = await db.lendGet(lendOf(save).take, sinceOf(now)); } catch { return; }
    const h = got && got.user !== user ? helperFrom(got.helper, got.cards) : null;
    if (!h) { op.gone = true; return; }
    op.helper = { to: lendOf(save).take, name: String(got.name || ''), c: h.c, e: h.e, b: h.b };
}

/** A Cave fight won with a friend's helper (`helper`: the finishBattle move's result's): counted for its owner. */
export async function lendWon(helper, { user, verified, save, db, now }) {
    if (!on() || !verified || typeof helper?.to !== 'string') return;
    await quiet(() => db.lendWin(helper.to, user, profileOf(save).name, weekKey(now), weekWins()));
}

/**
 * What a lending player's helper won for friends, looked at when due (js/game/lend.js lendDue) and paid by the 'lendPaid'
 * move. `made` makes a move on the request's save; `put` puts a changed save in its place (the database not read: it is
 * looked at again after T.lend.checkMs). What friends see of the helper is written again then too (a write that failed,
 * or a guest's helper whose player has a confirmed email since, is seen so).
 */
export async function lendSettle(save, user, verified, db, now, made, put) {
    if (!on() || !lendDue(save, now)) return;
    if (verified && lendOf(save).uid) await quiet(() => db.lendSet(user, { handle: friendHandle(user), name: profileOf(save).name, helper: lendRow(save, awayUids(save)), now }));
    const r = await quiet(() => db.lendMine(user));
    if (!r) { put({ ...save, lend: { ...lendOf(save), lookAt: now } }); return; }
    made({ type: 'lendPaid', total: Number(r.total) || 0, week: r.week || '', wins: Number(r.wins) || 0, by: Array.isArray(r.by) ? r.by : [], id: r.id ?? null });
}

/** What friends see of a player's helper, as a key: the row is written again only when it changed (lendShare). */
export const lendSeen = (save) => lendKey(profileOf(save).name, lendRow(save, awayUids(save)));

/** Writes what friends see of a player's helper (a verified player's only) when a request changed it (`before`: lendSeen). */
export async function lendShare(save, user, verified, before, db, now) {
    if (!on() || !verified || lendSeen(save) === before) return;
    await quiet(() => db.lendSet(user, { handle: friendHandle(user), name: profileOf(save).name, helper: lendRow(save, awayUids(save)), now }));
}
