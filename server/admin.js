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
import { SWITCHES, NEXT_UPDATE, LOCKS } from '../js/data/features.js';
import { isBuilding } from '../js/game/townbuilt.js';

/** The spans the page can ask for, in days. 0: since the game began. */
export const SPANS = [1, 7, 30, 0];             // (1: the last 24 hours, by the hour)
const no = { status: 403, body: { error: 'This page is only for the game\'s owner.' } };
const SKIP = Object.keys(CARDS).filter((id) => isStack(id));
/** A card's worth in coins (js/game/cards.js coinsOf), or 0 for one the game no longer knows. */
const coinsSafe = (card) => { try { return CARDS[card.id] ? coinsOf(card) : 0; } catch { return 0; } };
/** A bag's worth by kind: `kinds` (its cards') with its counts' (fish, materials) added, by their kind. */
function stackKinds(stacks, kinds) {
    const out = { ...kinds };
    for (const [sid, n] of Object.entries(stacks || {})) {
        if (!CARDS[sid] || !(n > 0)) continue;
        const kind = CARDS[sid].kind;
        out[kind] = (out[kind] || 0) + coinsSafe({ id: sid, n: 0, q: {}, xp: 0 }) * n;
    }
    return out;
}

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
    // what each bag is worth in coins (each card's worth, as the game shows it): the cards themselves stay here.
    // Split by kind (`by`: creature, equipment, blessing, treasure, then fish and material from the counts), and its
    // three dearest cards ([card id, golden or rainbow, coins])
    const worth = new Map(), by = new Map(), top = new Map();
    for (const [id, uid, row] of raw.bags || []) {
        const card = unpackCard(uid, row), coins = coinsSafe(card);
        worth.set(id, (worth.get(id) || 0) + coins);
        const kinds = by.get(id) || by.set(id, {}).get(id), kind = CARDS[card.id]?.kind || 'other';
        kinds[kind] = (kinds[kind] || 0) + coins;
        const best = top.get(id) || top.set(id, []).get(id);
        best.push([card.id, card.m || null, coins]);
        if (best.length > 3) { best.sort((a, b) => b[2] - a[2]); best.length = 3; }
    }
    const { bags, ...rest } = raw;
    return { status: 200, body: {
        ...rest,
        players: raw.players.map(({ user: id, seed, profile, ...p }) => { const { name, look } = profileOf({ seed, profile }); return { ...p, name, look, me: id === user,          // (the look: what they wear, admin/clothes.js)
            worth: worth.get(id) || 0, stackWorth: Object.entries(p.stacks || {}).reduce((a, [sid, n]) => a + (CARDS[sid] ? coinsSafe({ id: sid, n: 0, q: {}, xp: 0 }) * n : 0), 0),
            worthBy: stackKinds(p.stacks, by.get(id) || {}), dearest: (top.get(id) || []).sort((a, b) => b[2] - a[2]) }; }),
        odd: raw.odd.map(([k, day, id, v, usual]) => [k, day, who(id), v, usual]),
        mostPacks: raw.mostPacks && [raw.mostPacks[0], who(raw.mostPacks[1]), raw.mostPacks[2]],
        stages: raw.stages.map(([id, ...s]) => [who(id), ...s]),
        up: raw.up.map((l) => ({ ...l, seller: who(l.seller) })),
        sold: raw.sold.map((l) => ({ ...l, seller: who(l.seller), buyer: who(l.buyer) })),
        traders: raw.traders.map(([id, ...t]) => [who(id), ...t]),
        topSale: raw.topSale && { ...raw.topSale, seller: who(raw.topSale.seller), buyer: who(raw.topSale.buyer) },
        casino: raw.casino.map((c) => ({ ...c, user: who(c.user) })),
        finds: raw.finds.map(([id, ...f]) => [who(id), ...f]),
        // (trades between players: none before the database's stats_read has them, then the page says so)
        swaps: raw.swaps ? raw.swaps.map((o) => ({ ...o, from: who(o.from), to: who(o.to) })) : undefined,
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
 * The owner's switches (js/data/features.js SWITCHES): { do: 'list' }, or { do: 'set', id, off } to switch one off for a
 * while, or on again. The play function reads them within SWITCH_MS (server/play.js), and the pages are told with its answers.
 */
export async function adminSwitches({ user, verified, sw, now, db }) {
    if (!verified) return no;
    let id = null, off = false, at = now;
    if (sw?.do === 'set') {
        if (!SWITCHES.some((w) => w.id === sw.id) || typeof sw.off !== 'boolean') return { status: 400, body: { error: 'There is no such switch.' } };
        ({ id, off } = sw);
    } else if (sw?.do === 'update') {
        // (the next update's time for the players to see, or null to take it down: kept as the switches' row
        // 'nextupdate', off while set, its time the row's: server/play.js NEXT_UPDATE. Up to UPDATE_AHEAD ahead.)
        if (sw.at !== null && !(Number.isFinite(sw.at) && sw.at > now && sw.at <= now + UPDATE_AHEAD)) return { status: 400, body: { error: 'Pick a time in the next 60 days.' } };
        [id, off, at] = [NEXT_UPDATE, sw.at !== null, sw.at ?? now];
    } else if (sw?.do !== 'list') return { status: 400, body: { error: 'Switches cannot do that.' } };
    const rows = await db.switchAdmin(user, id, off, at);
    const next = rows?.find((r) => r.id === NEXT_UPDATE && r.off)?.at ?? null;
    return rows ? { status: 200, body: { now, switches: rows.filter((r) => SWITCHES.some((w) => w.id === r.id)), next } } : no;
}
/** How far ahead the next update may be set. */
const UPDATE_AHEAD = 60 * 24 * 60 * 60 * 1000;

/**
 * Town buildings (js/game/townbuilt.js): { do: 'list' }, { do: 'set', id, built } to build one for good (a test) or take
 * one built so down again (its project starts again from nothing; what was given to it is kept on record, no longer
 * counted), { do: 'lock', id, locked } to lock a building its project finished, or unlock it (it stands, every gift to it
 * kept, but nobody goes in or uses it: js/data/features.js LOCKS; the owner, 2026-12-31: such a building is never taken
 * down), or { do: 'pick', id } to put a project up next ('' for none: the next in order). The play function reads them
 * within a minute (server/play.js builtNow; a lock, as a switch, within 15 seconds).
 * @returns body: { now, built: [{ id, week, at }], pick, begun, board, locked } (week: the week a town project built it; ''
 *   when set here; begun: the projects somebody gave to; board: whether town buildings are switched on, so that the town
 *   hall, built, posts the projects on its board: js/game/town.js townPosted; locked: the buildings locked)
 */
export async function adminTown({ user, verified, town, now, db }) {
    if (!verified) return no;
    let id = null, built = false, pick = null, lock = null;
    if (town?.do === 'set') {
        if (!isBuilding(town.id) || typeof town.built !== 'boolean') return { status: 400, body: { error: 'There is no such building.' } };
        ({ id, built } = town);
    } else if (town?.do === 'lock') {
        if (!LOCKS.some((l) => l.id === town.id) || typeof town.locked !== 'boolean') return { status: 400, body: { error: 'There is no such building.' } };
        lock = town;
    } else if (town?.do === 'pick') {
        if (town.id !== '' && !isBuilding(town.id)) return { status: 400, body: { error: 'There is no such building.' } };
        pick = town.id;
    } else if (town?.do !== 'list') return { status: 400, body: { error: 'Buildings cannot do that.' } };
    // (a building its project finished stands for good: locked at most, never taken down; one built here, for a test, is
    // taken down, not locked. The database keeps to it too: town_built_admin)
    if ((id && !built) || lock?.locked) {
        const was = await db.townBuiltAdmin(user, null, false, now);
        if (!was) return no;
        const finished = !!was.find((r) => r.id === (id || lock.id))?.week;
        if (id && finished) return { status: 400, body: { error: 'A building its project finished is not taken down: lock it instead.' } };
        if (lock && !finished) return { status: 400, body: { error: 'Only a building its project finished is locked.' } };
    }
    const rows = await db.townBuiltAdmin(user, id, built, now);
    const picked = rows && await db.townPickAdmin(user, pick, now);
    const switches = picked && await db.switchAdmin(user, lock ? lock.id : null, lock ? lock.locked : false, now);
    const told = switches && await db.townNow();
    return told ? { status: 200, body: { now, built: rows, pick: picked.pick || null, begun: told.begun || [], board: switches.some((w) => w.id === 'buildings' && w.off === false),
        locked: switches.filter((w) => w.off && LOCKS.some((l) => l.id === w.id)).map((w) => w.id).sort() } } : no;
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
        if (!['reply', 'done', 'completed', 'delete'].includes(what)) return { status: 400, body: { error: 'Messages cannot do that.' } };
        if (!Number.isSafeInteger(feedback.id)) return { status: 400, body: { error: 'There is no such message.' } };
        data = { id: feedback.id };
        if (what === 'reply') { try { data.reply = cleanReply(feedback.reply); } catch (e) { return { status: 400, body: { error: e.message } }; } }
        if (what === 'done') data.done = feedback.done !== false;
        if (what === 'completed') data.completed = feedback.completed !== false;
    }
    const list = await db.feedbackAdmin(user, what, data, now);
    if (!list) return no;
    return { status: 200, body: { now, messages: list.map(({ seed, profile, level, ...m }) => ({ ...m, completed: m.completed === true, name: seed == null ? 'A player who left' : profileOf({ seed, profile }).name,
        level: Number.isFinite(level) ? playerLevelInfo(level).level : null })) } };
}
