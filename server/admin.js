// What the owner's stats page asks for (admin.html, admin/admin.js), answered only to an account in the `owners` table:
// the numbers (adminLook, which changes nothing), and the polls it asks the players (adminPolls, all it can write). The
// database checks who is asking itself (stats_read and poll_admin give nothing to anybody else), so this cannot
// forget to. Players go out with their names and a number for this answer only:
// no account ids, emails or seeds.
import { CARDS } from '../js/data/cards.js';
import { profileOf } from '../js/game/profile.js';
import { isStack } from '../js/game/cards.js';
import { cleanPoll } from '../js/game/polls.js';

/** The spans the page can ask for, in days. 0: since the game began. */
export const SPANS = [7, 30, 0];
const no = { status: 403, body: { error: 'This page is only for the game\'s owner.' } };
const SKIP = Object.keys(CARDS).filter((id) => isStack(id));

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
    return { status: 200, body: {
        ...raw,
        players: raw.players.map(({ user: id, seed, profile, ...p }) => { const { name, look } = profileOf({ seed, profile }); return { ...p, name, look, me: id === user }; }),          // (the look: what they wear, admin/clothes.js)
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
