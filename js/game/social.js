// What players do together goes from player to player only, over the live channel (js/ui/lobby.js): the chat lines, the
// waves and hearts over a head, the snowballs, who meets whom in a place. So that the owner's stats page has its numbers
// too (rule 15, the owner's pick of 2026-12-31), each page counts them (js/ui/social.js) and sends the counts with its
// next request that plays (js/ui/store.js): only how many, never what was said, nor to whom. The server takes them only
// as whole numbers, each up to what a page can really have done since its last request (EVERY: so a day holds at most
// a day's worth, however many requests a page sends), and at most MOST at a time, and counts them by the day
// (server/record.js: social.<kind>).
//   chat    chat lines said
//   wave    waves, heart: hearts (the player menu: over this player's head for everybody there)
//   snow    snowballs thrown at another player; hit: snowballs that hit this player (seen by the player hit)
//   met     other players met: another player in the same place, not away, each once a day (by their account)

/** The shortest time between two of a kind a page says, in ms (js/ui/lobby.js: a chat line every 1.5 s, a moment over a
 *  head as often, a snowball a second; snowballs that hit this player come from the others, each a second at most:
 *  four a second taken; a player met, one a second at most). */
export const EVERY = { chat: 1500, wave: 1500, heart: 1500, snow: 1000, hit: 250, met: 1000 };
/** The most of a kind one request takes, however long since the last (a page sends them every 30 s or sooner). */
export const MOST = { chat: 60, wave: 60, heart: 60, snow: 120, hit: 120, met: 40 };
/** The kinds counted. */
export const SOCIAL = Object.keys(MOST);

/**
 * The counts a request brought, as the server takes them: { kind: n } of the kinds above, each a whole number up to what
 * `ms` (the time since this player's last request) and MOST allow; anything else left out. {} when there is nothing.
 */
export function cleanSocial(raw, ms = Infinity) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
    const out = {}, since = Number.isFinite(ms) ? Math.max(0, ms) : Infinity;
    for (const k of SOCIAL) {
        const n = raw[k];
        if (!Number.isInteger(n) || n <= 0) continue;
        const take = Math.min(n, MOST[k], Math.floor(since / EVERY[k]));
        if (take > 0) out[k] = take;
    }
    return out;
}
