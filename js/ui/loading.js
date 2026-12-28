import { setText } from './dom.js';
import { TEST } from './platform.js';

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

/** The loading screen over everything for a moment, as the player goes to another place: one of the scenes at random
 *  (of those the page may show now: in season; ?scene=lake that one), going on from its second step to its last. */
export function travelCover() {
    const ms = TEST?.cover ?? COVER_MS;
    if (!kept || !(ms > 0)) return;
    document.querySelector('.loading--travel')?.remove();
    const el = kept.cloneNode(true);
    el.classList.add('loading--travel');
    el.removeAttribute('role');
    el.setAttribute('aria-hidden', 'true');
    const can = (el.dataset.scenes || '').split(' ').filter(Boolean);
    const q = new URLSearchParams(location.search).get('scene');
    if (can.length) el.dataset.scene = can.includes(q) ? q : can[Math.floor(Math.random() * can.length)];
    el.dataset.step = '2';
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
