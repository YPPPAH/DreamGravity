// A town building built (js/game/townbuilt.js): every player hears of it, once on each device, as a gold banner at the
// top of the screen with the building's picture and where it stands, and a notice under the bell for a day (the owner's
// ask, 2026-12-30: "when one is fulfilled it drops in the game so it's more hyping"). The first time a device hears of
// the buildings (the first answer of the server it gets), those standing are only noted: nobody is told of what stood
// before they came. A building that stands only once town buildings are switched on is told then.
import { TOWN_BUILT } from '../data/townbuilt.js';
import { builtList, builtTown } from '../game/townbuilt.js';
import { h, pix } from './dom.js';
import { SEASON } from './scenes.js';

const TOLD_KEY = 'dreamgravity.built';       // the buildings told on this device (their ids)
const SHOW_MS = 12 * 1000;                   // (counted only while it can be seen: under an open window the banners wait, css/base.css)
const LOOK_MS = 500;                         // (how often that is looked at)
const KEEP_MS = 24 * 3600 * 1000;            // (kept with the notices, js/ui/inbox.js, this long, or until put away)

const toldBuilt = () => { try { return JSON.parse(localStorage.getItem(TOLD_KEY) || 'null'); } catch { return null; } };
const keepTold = (ids) => { try { localStorage.setItem(TOLD_KEY, JSON.stringify(ids)); } catch { /* (private mode: none told) */ } };
const picOf = (id) => `assets/plaza/${TOWN_BUILT[id].sprite}${SEASON === 'winter' ? '-snow' : ''}.png`;

/**
 * @param {{ el: HTMLElement, onNote?: (n: object) => void, seen?: () => boolean }} o   el: where banners go; onNote: every
 *        notice, to keep (js/ui/inbox.js); seen: whether the banners can be seen now (not while a window hides them)
 * @returns {{ heard(): void }}
 */
export function builtNews({ el, onNote = () => {}, seen = () => el.offsetParent !== null }) {
    function tell(id) {
        const b = TOWN_BUILT[id];
        const gone = () => { note.classList.add('is-going'); setTimeout(() => note.remove(), 400); };
        const note = h('div', { class: 'notice notice--treasure notice--built', role: 'status', data: { built: id } },
            h('span', { class: 'notice-pic' }, pix(picOf(id), '')),
            h('span', { class: 'notice-text' },
                h('b', null, 'Built!'),
                h('span', null, b.name),
                h('span', { class: 'notice-find' }, 'In the Plaza')),
            h('button', { type: 'button', class: 'notice-x', 'aria-label': 'Hide this notice', onClick: gone }, '×'));
        el.append(note);
        // (its time runs only while it can be seen: the player whose gift built it is still in the window they gave in,
        // which hides the banners till it is closed; the hunt of 2026-12-30)
        let left = SHOW_MS;
        const look = setInterval(() => {
            if (!note.isConnected) clearInterval(look);
            else if (seen() && (left -= LOOK_MS) <= 0) { clearInterval(look); gone(); }
        }, LOOK_MS);
    }
    return {
        /** The buildings standing, as the server said them (js/ui/store.js tells 'built'): each new one told once. */
        heard() {
            const told = toldBuilt();
            const standing = builtList().filter((id) => TOWN_BUILT[id] && builtTown(id));
            const fresh = told ? standing.filter((id) => !told.includes(id)) : [];
            keepTold([...new Set([...(told || []), ...standing])]);
            fresh.forEach((id, i) => {
                onNote({ key: `built:${id}`, pic: picOf(id), title: 'Built!', text: `${TOWN_BUILT[id].name}, in the Plaza`, until: Date.now() + KEEP_MS, go: 'plaza' });
                setTimeout(() => tell(id), i * 1500);
            });
        },
    };
}
