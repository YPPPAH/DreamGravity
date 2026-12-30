import { setText } from './dom.js';
import { TEST } from './platform.js';
import { scenesFor } from '../data/loading.js';

// The loading screen in index.html (css/loading.css): one of the scenes (tools/loading-scenes.mjs), and a line saying
// what is being waited on. The step is kept on it (data-step), and the scenes change with it. Gone once the game's
// screen fills the page; elsewhere these do nothing. A copy of it is kept, and shown again for a moment each time the
// player goes to another place (travelCover).

/** How long the loading screen shows between places (the owner: one second, 2026-12-28). In the walk-through none, but
 *  where it sets __dgTest.cover (tools/e2e/serve.mjs, run.mjs). */
const COVER_MS = 1000;
let kept = null;

/** Keeps a copy of the loading screen as the page opened (its scenes, its title, 'Loading' in the player's language),
 *  before anything of it changes: travelCover shows it again. */
export function keepLoading(app) {
    const el = app.querySelector('.loading');
    if (!el) return;
    kept = el.cloneNode(true);
    for (const s of kept.querySelectorAll('script')) s.remove();
}

/** A copy of the loading screen (its steps from `step`), one of the scenes `from` may show (?scene=lake that one). */
function copyOf(from, step) {
    const el = kept.cloneNode(true);
    el.removeAttribute('role');
    el.setAttribute('aria-hidden', 'true');
    const can = (el.dataset.scenes || '').split(' ').filter(Boolean);
    const q = new URLSearchParams(location.search).get('scene');
    const pick = from(can);
    if (can.length) el.dataset.scene = can.includes(q) ? q : pick[Math.floor(Math.random() * pick.length)];
    el.dataset.step = String(step);
    return el;
}

/** The loading screen over everything for a moment, as the player goes to another place (`to`: its map): one of that
 *  place's scenes, or a seasonal one in season, at random (js/data/loading.js; a place with none of its own: any of
 *  them; ?scene=lake that one), going on from its second step to its last. */
export function travelCover(to) {
    const ms = TEST?.cover ?? COVER_MS;
    // (not while the loading screen is held over the game: it stays as it is, under no other)
    if (!kept || !(ms > 0) || held?.el.isConnected) return;
    document.querySelector('.loading--travel')?.remove();
    const el = copyOf((can) => scenesFor(to, can), 2);
    el.classList.add('loading--travel');
    document.body.append(el);
    setTimeout(() => { el.dataset.step = '3'; }, ms / 2);
    setTimeout(() => el.classList.add('is-going'), Math.max(0, ms - 150));
    setTimeout(() => el.remove(), ms);
}

/** Step `n` reached (2: the server answered, 3: the save is here), with what is being done now. */
export function loadingStep(app, n, text) {
    const el = app.querySelector('.loading');
    if (!el) return false;
    el.dataset.step = String(n);
    const say = el.querySelector('.loading-say');
    if (say && text) setText(say, text);
    return true;
}

/** `?loading=slow` in the address: each step held 1.5 s, the end 3 s (to look at it; nothing else waits). */
export const loadingPause = (ms = 1500) => (new URLSearchParams(location.search).get('loading') === 'slow'
    ? new Promise((done) => setTimeout(done, ms)) : null);

// The loading screen held over the game, while it is (one at a time: a second hold takes it over, with its own words):
// { el, by, under, keys }. Nothing under it can be played: the rest of the page cannot be reached (inert), and a key
// pressed goes no further than the page (its own button still takes Enter: that is the browser's; a key let go is
// not stopped, so one held down as it came up does not walk the hero on by itself).
let held = null;
let holds = 0;
function holdUp(el) {
    const under = [...document.body.children].filter((c) => c !== el && !c.inert);
    for (const c of under) c.inert = true;
    const keys = (e) => { if (held?.el === el) e.stopImmediatePropagation(); };
    window.addEventListener('keydown', keys, true);
    held = { el, by: 0, under, keys };
}
function holdDown() {
    if (!held) return;
    for (const c of held.under) c.inert = false;
    window.removeEventListener('keydown', held.keys, true);
    held.el.remove();
    held = null;
}
/** Takes away the loading screen held over the game, whoever held it (the game has stopped: its own screen says why). */
export function dropHold() { holdDown(); }

/**
 * The loading screen held over everything, with `text` where it says what is being waited on (and `extra`: a button),
 * while the game cannot go on: the page and the server on different versions, or the new version coming (the owner,
 * 2026-12-30: "when in a version mismatch do that operations but in a loading screen not the blank one"). Whatever
 * puts things right goes on under it (js/ui/main.js), and nothing the player does reaches the game till it is closed.
 * One held already is taken over, its words and button made these. @returns { say(text), close(), up }, or null where
 * the page has no loading screen kept (`app`'s own is then used, as it opened, when it is still there); `up`: whether
 * it is still held (a later hold took it over: still up, but only that one closes it).
 */
export function holdLoading(app, text, ...extra) {
    let el = app?.querySelector('.loading');
    let by = 0;
    if (!el && kept) {
        if (!held?.el.isConnected) {
            holdDown();
            el = copyOf((can) => can, 3);
            el.classList.add('loading--hold');
            el.setAttribute('role', 'status');
            el.removeAttribute('aria-hidden');
            document.body.append(el);
            holdUp(el);
        }
        el = held.el;
        by = held.by = ++holds;
    }
    if (!el) return null;
    el.dataset.step = '3';
    const say = el.querySelector('.loading-say');
    if (say) setText(say, text);
    el.querySelector('.loading-hold-extra')?.remove();
    if (extra.length) {
        const box = document.createElement('div');
        box.className = 'loading-hold-extra';
        box.append(...extra);
        (say?.parentNode || el).append(box);
        if (by) box.querySelector('button')?.focus();
    }
    return {
        say: (t) => { if (say) setText(say, t); },
        close: () => { if (by && held?.el === el && held.by === by) holdDown(); },
        get up() { return !by || (held?.el === el && el.isConnected); },
    };
}
