// The server's side of the game. The browser sends moves; this runs them through the same rules
// (js/game/ops.js) on the server's copy of the save, with the server's clock and the database's card
// numbers, and sends the save back. The browser never writes a save, so it cannot give itself anything.
//
// It runs in a Supabase Edge Function (server/edge.js) and, with a stand-in database, in the tests
// and the browser walk-through. `db` is:
//   lock(user, now, fresh)  -> { data, rev } with the row locked for this request, or null when another
//                              request for the same player is running. `fresh()` makes a first save.
//   mint(user, counts)      -> the next shared number of each count (a card design, or a design's golden
//                              or rainbow cards: countOf in js/game/cards.js), recorded as that player's
//   write(user, data, rev)  -> stores the save and frees the lock
//   unlock(user)            -> frees the lock without storing
import { T } from '../js/data/tuning.js';
import { applyOp, mintPlan } from '../js/game/ops.js';
import { newSave, migrate, rekey, OWN_COUNTS } from '../js/game/save.js';
import { countOf } from '../js/game/cards.js';

// What a player may ask for, and the fields of each move that are listened to. Anything else in a
// request is dropped: time, card numbers and dice always come from here.
const MOVES = {
    openPack: ['pack'],
    buyPack: ['pack'],
    openAdvent: ['day'],
    setSquad: ['slot', 'role', 'uid'],
    autoSquad: [],
    setTeam: ['team'],
    craft: ['recipe'],
    feed: ['target', 'fodder'],
    startBattle: ['mode', 'stage'],
    battleAction: ['action'],
    finishBattle: [],
    leaveBattle: [],
    farm: ['on', 'stage'],
    startExpedition: ['tier', 'cards'],
    claimExpedition: ['no'],
    dismissAway: [],
    setting: ['key', 'value'],
    setProfile: ['name', 'look'],
};
const MINTS = ['openPack', 'claimExpedition', 'craft'];
const MAX_MOVES = 400;
const MINT_MAX = 12;                 // numbers the database hands out in one call

export const dateKeyOf = (now) => new Date(now).toISOString().slice(0, 10);       // the day changes at midnight UTC for everyone

function clean(op) {
    const fields = MOVES[op?.type];
    if (!fields) return null;
    const out = { type: op.type };
    for (const key of fields) if (op[key] !== undefined) out[key] = op[key];
    if (out.type === 'setting' && !(out.key === 'speed' && (out.value === 1 || out.value === 2))) return null;
    return out;
}

/**
 * @param {{ user: string, ops: object[], db: object, now: number, seed: () => number }} request
 * @returns {Promise<{ status: number, body: object }>} body is { save, results, now } or { error }
 *   results has one entry per move that was looked at: { result } or { error }. The first refused
 *   move stops the rest.
 */
export async function play({ user, ops, db, now, seed }) {
    if (!Array.isArray(ops) || ops.length > MAX_MOVES) return { status: 400, body: { error: 'Too many moves at once.' } };
    const row = await db.lock(user, now, () => newSave(seed(), now));
    if (!row) return { status: 409, body: { error: 'Another move is still being worked on. Try again.' } };
    try {
        let save = migrate(row.data);
        if (row.data?.v < OWN_COUNTS) save = await recount(save, user, db);
        const ctx = { now, dateKey: dateKeyOf(now) };
        // time first: whatever the Farm did since the last request, by the server's clock
        save = applyOp(save, { type: 'tick', wall: now, visible: true, exact: true }, ctx).save;
        const results = [];
        for (const raw of ops) {
            // starting over is the one move that is not in the rules: the save is simply made anew.
            // Cards the old game held stay in the ledger under the player's name; they are gone from play.
            // The player stays who they were: a chosen name and cloak go over to the new game.
            if (raw?.type === 'restart') {
                const profile = save.profile;
                save = newSave(seed(), now);
                if (profile) save.profile = profile;
                results.push({ result: {} });
                continue;
            }
            const op = clean(raw);
            if (!op) { results.push({ error: 'That move is not allowed.' }); break; }
            try {
                if (MINTS.includes(op.type)) {
                    const counts = mintPlan(save, op);
                    // make sure the move is allowed before any card number is used up
                    applyOp(save, { ...op, serials: counts.map((_, i) => Number.MAX_SAFE_INTEGER - i) }, ctx);
                    op.serials = counts.length ? await db.mint(user, counts) : [];
                }
                const out = applyOp(save, op, ctx);
                save = out.save;
                results.push({ result: out.result });
            } catch (e) {
                if (e.constructor !== Error) throw e;             // a bug, not a refused move
                results.push({ error: e.message });
                break;
            }
        }
        await db.write(user, save, row.rev);
        return { status: 200, body: { save, results, now } };
    } catch (e) {
        await db.unlock(user);
        throw e;
    }
}

/**
 * A save from before golden and rainbow cards had counts of their own: such a card holds a number of
 * its design's plain count. Each takes the next number of its own count here, the oldest card first,
 * and goes under its new key. (Its old number stays in the ledger and is never given again.)
 */
async function recount(save, user, db) {
    const cards = Object.values(save.cards).filter((card) => card.m).sort((a, b) => a.at - b.at || a.n - b.n || (a.id < b.id ? -1 : 1));
    for (let i = 0; i < cards.length; i += MINT_MAX) {
        const part = cards.slice(i, i + MINT_MAX);
        const numbers = await db.mint(user, part.map((card) => countOf(card.id, card.m)));
        part.forEach((card, j) => { card.n = numbers[j]; });
    }
    return rekey(save);
}

export const LOCK_MS = 15000;
export { T };
