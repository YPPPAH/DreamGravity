// The loading screen in index.html (css/loading.css): its snowman gains a ball for each step of the start, and its
// line says what is being waited on. Gone once the game's screen fills the page; elsewhere these do nothing.

/** Step `n` reached (2: the server answered, 3: the save is here), with what is being done now. */
export function loadingStep(app, n, text) {
    const el = app.querySelector('.loading');
    if (!el) return false;
    el.dataset.step = String(n);
    const say = el.querySelector('.loading-say');
    if (say && text) say.textContent = text;
    return true;
}

/** `?loading=slow` in the address: each step held 1.5 s, the finished snowman 3 s (to look at it; nothing else waits). */
export const loadingPause = (ms = 1500) => (new URLSearchParams(location.search).get('loading') === 'slow'
    ? new Promise((done) => setTimeout(done, ms)) : null);
