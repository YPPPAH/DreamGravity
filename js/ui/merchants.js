// The travelling merchant on screen (js/game/merchant.js): where one is now comes from the clock alone,
// so the page works it out itself, every few seconds. In the map it came to, it stands at the map's merchant spot; a tap
// walks the player up to it and opens what it sells (js/ui/screens/merchant.js). Wherever the player is,
// a merchant that arrives is told once, as a banner: which merchant, on which map, how long it stays.
import { T } from '../data/tuning.js';
import { merchantAt } from '../game/merchant.js';
import { isOpen, unlockLevel } from '../game/player.js';
import { riverOpen } from '../game/fishing.js';
import { h, button, pix } from './dom.js';
import { lockTag } from './locks.js';
import { now } from './platform.js';

const CHECK_MS = 5 * 1000;
const SHOW_MS = 12 * 1000;
const TOLD_KEY = 'dreamgravity.merchants';            // the visits told on this device (their numbers)
const SCENE_NAMES = { outpost: 'the Outpost', plaza: 'the Plaza', forest: 'the Forest', lake: 'the Lake', river: 'the River' };
const LOCK = { forest: 'forest', lake: 'lake' };

const told = () => { try { return new Set(JSON.parse(localStorage.getItem(TOLD_KEY) || '[]')); } catch { return new Set(); } };
const keepTold = (set) => { try { localStorage.setItem(TOLD_KEY, JSON.stringify([...set].slice(-20))); } catch { /* (told again next time) */ } };

/**
 * @param {object} o
 * @param {object} o.ui          the page (store, go)
 * @param {() => object} o.world the world on screen now (js/ui/world.js)
 * @param {() => string} o.scene the place the player is in
 * @param {(id: string) => void} o.travel  takes the player to another map
 * @param {HTMLElement} o.el     where banners go
 * @param {(note: object) => void} [o.onNote]   each notice, to keep with the others (js/ui/inbox.js)
 * @param {(key: string) => void} [o.onGone]    a notice no longer needed (the merchant's shop opened)
 */
export function createMerchants({ ui, world, scene, travel, el, onNote = () => {}, onGone = () => {} }) {
    let timer = 0;
    let stopped = false;

    const minsLeft = (v) => Math.max(1, Math.ceil((v.end - now()) / 60000));
    // (the River opens with the fishing mastery, not a level)
    const reachable = (v) => (v.scene === 'river' ? riverOpen(ui.store.save) : !LOCK[v.scene] || isOpen(ui.store.save, LOCK[v.scene]));

    function tell(v) {
        // kept with the other notices until the merchant moves on (js/ui/inbox.js)
        onNote({ key: noteKey(v), pic: `assets/merchant/${v.kind}.png`, title: v.name, text: `In ${SCENE_NAMES[v.scene]}`, until: v.end, go: reachable(v) ? v.scene : null });
        el.querySelector('.notice--merchant')?.remove();
        const gone = () => { note.classList.add('is-going'); setTimeout(() => note.remove(), 400); };
        const here = scene() === v.scene;
        const note = h('div', { class: 'notice notice--merchant', role: 'status', data: { merchant: v.kind } },
            h('span', { class: 'notice-pic' }, pix(`assets/merchant/${v.kind}.png`, '')),
            h('span', { class: 'notice-text' },
                h('b', null, v.name),
                h('span', null, here ? `is here in ${SCENE_NAMES[v.scene]}!` : `was seen in ${SCENE_NAMES[v.scene]}.`),
                h('span', { class: 'notice-time' }, reachable(v) ? `${minsLeft(v)} min left` : v.scene === 'river' ? lockTag('fishing', T.fishing.river.mastery) : lockTag('level', unlockLevel(LOCK[v.scene])))),
            !here && reachable(v) ? button('Go', () => { if (travel(v.scene) !== false) gone(); }, { cls: 'btn--go btn--big notice-go' }) : null,
            h('button', { type: 'button', class: 'notice-x', 'aria-label': 'Hide this notice', onClick: gone }, '×'));
        el.append(note);
        setTimeout(gone, SHOW_MS);
    }

    const noteKey = (v) => `merchant:${v.kind}:${v.end}`;
    /** The merchant found: their banner and their notice put away (the bell's count goes down). */
    function met(v) {
        const b = el.querySelector('.notice--merchant');
        if (b) { b.classList.add('is-going'); setTimeout(() => b.remove(), 400); }
        onGone(noteKey(v));
    }

    /** Walks up to the merchant, and opens what they sell. */
    function tap() {
        const v = isOpen(ui.store.save, 'merchants') ? merchantAt(now()) : null;
        if (!v || v.scene !== scene()) { check(); return; }
        world().goTo(v.at, () => { met(v); ui.go('merchant'); });
    }

    function check() {
        clearTimeout(timer);
        if (stopped) return;
        // (before their level they do not come to this player at all: no cart, no banner; js/game/player.js)
        const v = isOpen(ui.store.save, 'merchants') ? merchantAt(now()) : null;
        const w = world();
        w.setMerchant(v && v.scene === scene() ? { key: v.id, kind: v.kind, name: v.name, x: v.at[0], y: v.at[1] } : null, tap);
        if (v) {
            const seen = told();
            if (!seen.has(v.id)) { seen.add(v.id); keepTold(seen); tell(v); }
        }
        timer = setTimeout(check, CHECK_MS);
    }

    return {
        /** The player is in another map now. */
        setScene() { check(); },
        start() { stopped = false; check(); },
        stop() { stopped = true; clearTimeout(timer); },
        /** The visit going on now (for the screen), or null. */
        get now() { return isOpen(ui.store.save, 'merchants') ? merchantAt(now(), T.merchants.graceMs) : null; },
        check,
    };
}
