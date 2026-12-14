// What the owner's stats page asks for (admin.html, admin/admin.js), answered only to an account in the `owners` table:
// the numbers (adminLook, which changes nothing), the polls it asks the players (adminPolls), and the players' messages
// with the owner's answers (adminFeedback): all it can write. The
// database checks who is asking itself (stats_read and poll_admin give nothing to anybody else), so this cannot
// forget to. Players go out with their names and a number for this answer only:
// no account ids, emails or seeds.
import { CARDS } from '../js/data/cards.js';
import { profileOf } from '../js/game/profile.js';
import { isStack, coinsOf } from '../js/game/cards.js';
import { unpackCard } from '../js/game/cardrows.js';
import { cleanPoll } from '../js/game/polls.js';
import { cleanReply } from '../js/game/feedback.js';
import { playerLevelInfo } from '../js/game/player.js';

/** The spans the page can ask for, in days. 0: since the game began. */
export const SPANS = [1, 7, 30, 0];             // (1: the last 24 hours, by the hour)
const no = { status: 403, body: { error: 'This page is only for the game\'s owner.' } };
const SKIP = Object.keys(CARDS).filter((id) => isStack(id));
/** A card's worth in coins (js/game/cards.js coinsOf), or 0 for one the game no longer knows. */
const coinsSafe = (card) => { try { return CARDS[card.id] ? coinsOf(card) : 0; } catch { return 0; } };

/**
 * @param {{ user: string, verified: boolean, days: number, now: number, db: { statsRead: Function } }} request
 * @returns {Promise<{ status: number, body: object }>}
 */
export async function adminLook({ user, verified, days, now, db }) {
    if (!verified) return no;                        // (a guest never is)
    if (!SPANS.includes(days)) return { status: 400, body: { error: 'There is no such span of days.' } };
    const raw = await db.statsRead(user, days, now, SKIP);
    if (!raw) return no;
    const at = new Map(raw.players.map((p, i) => [p.user, i]));
    const who = (id) => at.get(id) ?? null;
    // what each bag is worth in coins (each card's worth, as the game shows it): the cards themselves stay here
    const worth = new Map();
    for (const [id, uid, row] of raw.bags || []) worth.set(id, (worth.get(id) || 0) + coinsSafe(unpackCard(uid, row)));
    const { bags, ...rest } = raw;
    return { status: 200, body: {
        ...rest,
        players: raw.players.map(({ user: id, seed, profile, ...p }) => { const { name, look } = profileOf({ seed, profile }); return { ...p, name, look, me: id === user,          // (the look: what they wear, admin/clothes.js)
            worth: worth.get(id) || 0, stackWorth: Object.entries(p.stacks || {}).reduce((a, [sid, n]) => a + (CARDS[sid] ? coinsSafe({ id: sid, n: 0, q: {}, xp: 0 }) * n : 0), 0) }; }),
        odd: raw.odd.map(([k, day, id, v, usual]) => [k, day, who(id), v, usual]),
        mostPacks: raw.mostPacks && [raw.mostPacks[0], who(raw.mostPacks[1]), raw.mostPacks[2]],
        stages: raw.stages.map(([id, ...s]) => [who(id), ...s]),
        up: raw.up.map((l) => ({ ...l, seller: who(l.seller) })),
        sold: raw.sold.map((l) => ({ ...l, seller: who(l.seller), buyer: who(l.buyer) })),
        traders: raw.traders.map(([id, ...t]) => [who(id), ...t]),
        topSale: raw.topSale && { ...raw.topSale, seller: who(raw.topSale.seller), buyer: who(raw.topSale.buyer) },
        casino: raw.casino.map((c) => ({ ...c, user: who(c.user) })),
        finds: raw.finds.map(([id, ...f]) => [who(id), ...f]),
    } };
}

/**
 * The owner's polls: { do: 'list' }, { do: 'new', q, options, days }, { do: 'end', id } or { do: 'delete', id }.
 * @returns {Promise<{ status: number, body: object }>} body: { now, polls: [{ id, q, options, at, ends, counts }] }, newest first. Who voted what is not in it
 */
export async function adminPolls({ user, verified, poll, now, db }) {
    if (!verified) return no;
    const what = poll?.do;
    let data = {};
    if (what === 'new') {
        try { data = cleanPoll(poll); } catch (e) { return { status: 400, body: { error: e.message } }; }
    } else if (what === 'end' || what === 'delete') {
        if (!Number.isSafeInteger(poll.id)) return { status: 400, body: { error: 'There is no such poll.' } };
        data = { id: poll.id };
    } else if (what !== 'list') return { status: 400, body: { error: 'Polls cannot do that.' } };
    const polls = await db.pollAdmin(user, what, data, now);
    return polls ? { status: 200, body: { now, polls } } : no;
}

/**
 * The players' messages: { do: 'list' }, { do: 'reply', id, reply } (an empty one takes it back), { do: 'done', id, done }
 * or { do: 'delete', id }.
 * @returns {Promise<{ status: number, body: object }>} body: { now, messages: [{ id, kind, text, info, at, reply, replied, done, name, level }] },
 *   newest first. The sender goes out by their name only
 */
export async function adminFeedback({ user, verified, feedback, now, db }) {
    if (!verified) return no;
    const what = feedback?.do;
    let data = {};
    if (what !== 'list') {
        if (!['reply', 'done', 'delete'].includes(what)) return { status: 400, body: { error: 'Messages cannot do that.' } };
        if (!Number.isSafeInteger(feedback.id)) return { status: 400, body: { error: 'There is no such message.' } };
        data = { id: feedback.id };
        if (what === 'reply') { try { data.reply = cleanReply(feedback.reply); } catch (e) { return { status: 400, body: { error: e.message } }; } }
        if (what === 'done') data.done = feedback.done !== false;
    }
    const list = await db.feedbackAdmin(user, what, data, now);
    if (!list) return no;
    return { status: 200, body: { now, messages: list.map(({ seed, profile, level, ...m }) => ({ ...m, name: seed == null ? 'A player who left' : profileOf({ seed, profile }).name,
        level: Number.isFinite(level) ? playerLevelInfo(level).level : null })) } };
}
