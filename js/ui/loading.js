import { setText } from './dom.js';

// The loading screen in index.html (css/loading.css): one of the scenes (tools/loading-scenes.mjs), and a line saying
// what is being waited on. The step is kept on it (data-step), and the scenes change with it. Gone once the game's
// screen fills the page; elsewhere these do nothing.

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
