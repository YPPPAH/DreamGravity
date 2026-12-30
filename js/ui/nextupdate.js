// The next update, as the server says it (the owner sets its time on the stats page: server/admin.js adminSwitches; the
// owner's ask, 2026-12-30: "add a place on the admin to set a date and time for the next update that shows to players
// inside the game"): a small note at the top of the screen with the day and time, in the player's own time, and how
// long till then. Gone once the time is past (the game then waits for the new version: js/ui/cloud.js).
import { h, icon } from './dom.js';
import { now } from './platform.js';
import { LANG } from '../lang/index.js';

let next = null;
/** The time an answer said (js/ui/store.js), or null. */
export function setNextUpdate(ms) { next = Number.isFinite(ms) ? ms : null; }
export const nextUpdate = () => next;

const MIN = 60 * 1000, HOUR = 60 * MIN, DAY = 24 * HOUR;
/** How long till a time, short: "2 d 4 h", "3 h 20 min", "12 min", "under a minute". */
export function tillText(ms) {
    if (ms < MIN) return 'under a minute';
    if (ms < HOUR) return `${Math.floor(ms / MIN)} min`;
    if (ms < DAY) return `${Math.floor(ms / HOUR)} h ${Math.floor((ms % HOUR) / MIN)} min`;
    return `${Math.floor(ms / DAY)} d ${Math.floor((ms % DAY) / HOUR)} h`;
}

/** The note, kept up to date every few seconds: { el } (in the top of the screen's banners, js/ui/main.js). */
export function createUpdateNotice() {
    const when = h('b', { class: 'upd-when' }), left = h('span', { class: 'upd-left' });
    const el = h('div', { class: 'upd-note', role: 'status', hidden: true }, icon('gear', ''), h('span', null, 'Update: '), when, left);
    let shown = '';
    const draw = () => {
        const t = now(), at = next;
        if (!(at > t)) { el.hidden = true; shown = ''; return; }
        el.hidden = false;
        const day = new Date(at).toLocaleString(LANG === 'es' ? 'es-ES' : 'en-GB', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
        if (day !== shown) { when.textContent = day; shown = day; }
        left.textContent = ` · in ${tillText(at - t)}`;
    };
    draw();
    setInterval(draw, 5000);
    return { el, draw };
}
