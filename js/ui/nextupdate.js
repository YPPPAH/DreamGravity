// The next update, as the server says it (the owner sets its time on the stats page: server/admin.js adminSwitches; the
// owner's ask, 2026-12-30: "add a place on the admin to set a date and time for the next update that shows to players
// inside the game"): a small note at the top of the screen with the day and time, in the player's own time, and how
// long till then. Gone once the time is past (the game then waits for the new version: js/ui/cloud.js).
// Not there all the time (the owner, 2026-12-30: "the update banner only appears for some time smartly after a comeback
// etc."): it shows for SHOW_MS when the game opens, when the player comes back to it after AWAY_MS or more out of sight,
// and when the time is set or changed; then it goes. In the last SOON_MS before the update it stays. (My numbers.)
import { h, icon } from './dom.js';
import { now } from './platform.js';
import { LANG, t } from '../lang/index.js';

const MIN = 60 * 1000, HOUR = 60 * MIN, DAY = 24 * HOUR;
const SHOW_MS = 20 * 1000, AWAY_MS = 5 * MIN, SOON_MS = 30 * MIN;

let next = null;
let showUntil = 0;                 // (the page's own clock: shown till then)
let redraw = () => {};
const showAWhile = () => { showUntil = Date.now() + SHOW_MS; redraw(); };
/** The time an answer said (js/ui/store.js), or null. A time new to the page (the first answer's, or one set or changed
 *  since) shows the note for a while. */
export function setNextUpdate(ms) {
    const was = next;
    next = Number.isFinite(ms) ? ms : null;
    if (next !== null && next !== was) showAWhile();
}
export const nextUpdate = () => next;
/** Whether the note shows now, for an update at `at` (`t`: the game's time, `wall`: the page's own clock). */
export const noteShown = (at, t, wall = Date.now()) => at > t && (at - t <= SOON_MS || wall < showUntil);
/** How long till a time, short, in the player's language: "2 d 4 h", "3 h 20 min", "12 min", "under a minute". */
export function tillText(ms) {
    if (ms < MIN) return t('under a minute');
    if (ms < HOUR) return t('{n} min', { n: Math.floor(ms / MIN) });
    if (ms < DAY) return t('{n} h {n2} min', { n: Math.floor(ms / HOUR), n2: Math.floor((ms % HOUR) / MIN) });
    return t('{n} d {n2} h', { n: Math.floor(ms / DAY), n2: Math.floor((ms % DAY) / HOUR) });
}

/** The note, kept up to date every few seconds: { el } (in the top of the screen's banners, js/ui/main.js). */
export function createUpdateNotice() {
    const when = h('b', { class: 'upd-when' }), left = h('span', { class: 'upd-left' });
    const el = h('div', { class: 'upd-note', role: 'status', hidden: true }, icon('gear', ''), h('span', null, 'Update: '), when, left);
    let shown = '';
    const draw = () => {
        const at = next, n = now();
        if (!noteShown(at, n)) { el.hidden = true; shown = ''; return; }
        el.hidden = false;
        const day = new Date(at).toLocaleString(LANG === 'es' ? 'es-ES' : 'en-GB', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
        if (day !== shown) { when.textContent = day; shown = day; }
        left.textContent = t(' · in {time}', { time: tillText(at - n) });        // (already in the player's language)
    };
    redraw = draw;
    // (back after a while out of sight: another tab, a locked phone)
    let hiddenAt = document.hidden ? Date.now() : 0;
    document.addEventListener('visibilitychange', () => {
        if (document.hidden) hiddenAt = Date.now();
        else if (hiddenAt && Date.now() - hiddenAt >= AWAY_MS) showAWhile();
    });
    showAWhile();
    setInterval(draw, 5000);
    return { el, draw };
}
