// What this player does with the others, counted here for the owner's stats page (the rules: js/game/social.js): the
// live channel (js/ui/lobby.js) counts each chat line said, wave, heart and snowball thrown, each snowball that hits this
// player, and each other player met in a place (once a day each: kept in the browser, so a reload does not meet them
// again). Only how many: no word of the chat, nobody's name. js/ui/store.js takes them with its next request that plays,
// as many as the server takes since it played the last (the rest wait for the next), and gives them back if it did not
// go through.
import { EVERY, MOST, SOCIAL } from '../game/social.js';

const MET_KEY = 'dreamgravity.met';
const MET_MOST = 200;                   // players kept as met today, at most
const SLACK = 2000;                     // (the server counts from its own clock: a request on its way takes a while)
let counts = {};
let playedAt = -Infinity;               // when the server last played a request of this page, by its clock
let met = null;                         // { day, ids: Set } (read from the browser the first time)

/** One more of a kind (js/game/social.js SOCIAL). */
export function socialCount(kind, n = 1) {
    if (SOCIAL.includes(kind) && Number.isInteger(n) && n > 0) counts[kind] = (counts[kind] || 0) + n;
}

const store = () => { try { return globalThis.localStorage || null; } catch { return null; } };
/** Another player (`id`: their account's tag, or their key) met in a place on `day` ('YYYY-MM-DD', the server's): counted
 *  once a day. @returns whether it was the first time today */
export function socialMet(id, day) {
    if (typeof id !== 'string' || !id || typeof day !== 'string') return false;
    if (!met) {
        try { const was = JSON.parse(store()?.getItem(MET_KEY) || 'null'); met = { day: was?.day, ids: new Set(Array.isArray(was?.ids) ? was.ids : []) }; } catch { met = { day: null, ids: new Set() }; }
    }
    if (met.day !== day) met = { day, ids: new Set() };
    if (met.ids.has(id) || met.ids.size >= MET_MOST) return false;
    met.ids.add(id);
    socialCount('met');
    try { store()?.setItem(MET_KEY, JSON.stringify({ day, ids: [...met.ids] })); } catch { /* (a full or shut storage: counted all the same) */ }
    return true;
}

/** The server played a request of this page at `at` (the answer's `now`): what it takes next is counted from then. */
export function socialPlayed(at) { if (Number.isFinite(at)) playedAt = at; }

/** The counts for a request at `now`: as many of each as the server takes since it played the last (the rest wait), or
 *  null when there are none. */
export function socialTake(now = Date.now()) {
    const since = Math.max(0, now - playedAt - SLACK), out = {};
    for (const [k, n] of Object.entries(counts)) {
        const take = Math.min(n, MOST[k], Math.floor(since / EVERY[k]));
        if (take > 0) out[k] = take;
        if (n - take > 0) counts[k] = n - take; else delete counts[k];
    }
    return Object.keys(out).length ? out : null;
}

/** Counts taken that did not reach the server: kept for the next request. */
export function socialBack(taken) {
    for (const [k, n] of Object.entries(taken || {})) socialCount(k, n);
}

/** For the tests: nothing counted, nothing met. */
export function socialReset() { counts = {}; playedAt = -Infinity; met = null; }
/** For the tests: what waits. */
export const socialWaiting = () => ({ ...counts });
