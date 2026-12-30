// Keeps an open game on the newest build. The page asks its host for js/data/build.js now and then
// (never from the browser's cache); when the build number there is higher than the one running (it goes
// up with every change to the page: tools/stamp-page.mjs), the game
// loads itself again: at once if nothing is open, else as soon as the battle or sheet in the way is
// closed. Before it does, every file the page has loaded is fetched afresh, so the new page is not
// put together from new and old files out of the browser's cache.
// The server needs no part in this: it is the page's own files that say what the newest build is.
// Players in the live outpost also say which build they are on (js/ui/lobby.js): one on a newer build
// makes every other open game ask at once.
//
// A host may hand out old copies of its files for a while after an update (a CDN keeps them some
// minutes). So the question carries a query that no copy was kept for, and a game that loaded itself
// again and is still old tries again a little later, TRIES times, before it asks the player to reload.
import { BUILD } from '../data/build.js';

const CHECK_MS = 5 * 60 * 1000;      // a game out of sight asks this often
const SHOWN_MS = 60 * 1000;          // ... one in sight this often
const HURRY_MS = 30 * 1000;          // ... and this often while the server says this page is behind
const SEEN_MS = 60 * 1000;           // coming back into sight asks too, at most this often
const HINT_MS = 10 * 1000;           // another player's newer build makes it ask, at most this often
const REFRESH_MS = 15 * 1000;        // the longest the new files are waited for
const TRIES = 3;                     // loads of one build that came back old, before the player is asked
const AGAIN_MS = [60 * 1000, 3 * 60 * 1000];   // the wait after the first and the second of them
const KEY = 'dreamgravity.updatedTo';
const RESUME_KEY = 'dreamgravity.resume';   // where the player was, kept over a reload (sessionStorage: this tab only; a new tab starts as usual)
const RESUME_MS = 2 * 60 * 1000;            // older than this, it is not taken up
const BASE = new URL('../../', import.meta.url).href;
const FILES = /\.(js|css|png|html|json|woff2?|ttf|svg|ico)$/;
// how many are fetched afresh at a time: all at once (some 2,000 files after an evening's play) is more than the
// browser takes, and it refuses the rest (net::ERR_INSUFFICIENT_RESOURCES), which then keep their old copies (0.49.0)
const AT_ONCE = 24;

// (the list of what the page has loaded is what gets fetched afresh: room for all of it)
if (typeof performance.setResourceTimingBufferSize === 'function') performance.setResourceTimingBufferSize(4000);

/** The build number the host serves now, or null when it cannot be told. */
export async function latestBuild() {
    const res = await fetch(new URL(`js/data/build.js?t=${Date.now()}`, BASE), { cache: 'no-store' });
    if (!res.ok) return null;
    const n = Number(/BUILD = (\d+);/.exec(await res.text())?.[1]);
    return Number.isInteger(n) ? n : null;
}

/** Whether the host has a newer build than the one running. @returns {Promise<number|null>} its number, or null */
export async function newerBuild() {
    const n = await latestBuild();
    return n != null && n > BUILD ? n : null;
}

/** Fetches the page and every file it has loaded past the browser's cache, which keeps the new copies. */
export async function refreshFiles() {
    const urls = new Set([location.href.split('#')[0]]);
    for (const e of performance.getEntriesByType('resource')) {
        const url = e.name.split(/[?#]/)[0];
        if (url.startsWith(BASE) && FILES.test(url)) urls.add(url);
    }
    const queue = [...urls];
    const one = async () => {
        for (let url = queue.shift(); url; url = queue.shift()) await fetch(url, { cache: 'reload' }).then((r) => r.arrayBuffer()).catch(() => {});
    };
    const all = Promise.all(Array.from({ length: AT_ONCE }, one));
    await Promise.race([all, new Promise((done) => setTimeout(done, REFRESH_MS))]);
    queue.length = 0;                       // (out of time: the rest is left, as the page is loaded again now)
    return urls.size;
}

/** Loads the game again as build `to`, with fresh files. */
export async function loadAgain(to) {
    await refreshFiles();
    const was = tried();
    const tries = was?.to === to ? was.tries + 1 : 1;
    try { sessionStorage.setItem(KEY, JSON.stringify({ to, tries, at: Date.now() })); } catch { /* no storage: the reload still happens */ }
    location.reload();
}

/** Keeps what the player was doing (`state`: where they stood, fishing...) for the page loaded again (an update, a reload). */
export function keepForReload(state) {
    try { sessionStorage.setItem(RESUME_KEY, JSON.stringify({ ...state, at: Date.now() })); } catch { /* no storage: the game starts as usual */ }
}
/** What keepForReload kept, once (and only just before: a reload of the player's own later starts as usual), or null. */
export function takeKept() {
    try {
        const raw = sessionStorage.getItem(RESUME_KEY);
        sessionStorage.removeItem(RESUME_KEY);
        const v = raw ? JSON.parse(raw) : null;
        return v && Date.now() - v.at >= 0 && Date.now() - v.at < RESUME_MS ? v : null;
    } catch { return null; }
}

/** The build this tab has already loaded itself again for and is still not on: { to, tries, at }, or null. */
export function tried() {
    try {
        const raw = sessionStorage.getItem(KEY);
        if (!raw) return null;
        const v = /^\d+$/.test(raw) ? { to: Number(raw), tries: 1, at: 0 } : JSON.parse(raw);      // (a game from before kept the build alone)
        return Number.isInteger(v?.to) && Number.isInteger(v.tries) ? v : null;
    } catch { return null; }
}
try { if (tried() && tried().to <= BUILD) sessionStorage.removeItem(KEY); } catch { /* no storage */ }

/**
 * Watches for a newer build while the game is open.
 * @param {object} o
 * @param {() => boolean} o.busy    something is open that a reload would break into (a battle, a sheet)
 * @param {() => boolean} o.behind  the server has said this page is too old for it
 * @param {() => Promise} o.sync    sends the moves still waiting
 * @param {(text: string) => void} o.toast
 * @param {(text: string) => void} o.cover   hides the game behind one line while the new files come
 * @param {() => void} [o.keep]  keeps what the player was doing, for the new page to go on with
 * @returns {{ tick(): void, check(): Promise<number|null>, hint(n: number): void, readonly target: number|null }}
 */
export function watchBuild({ busy, behind, sync, toast, cover, keep = () => {} }) {
    let target = null;                        // the newer build the host has
    let askedAt = Date.now();
    let asking = false;
    let applying = false;
    let told = null;                          // what the player was told, and for which build
    let hintAt = 0;

    async function check() {
        if (asking || applying) return target;
        asking = true;
        askedAt = Date.now();
        try {
            const n = await newerBuild();
            if (n && n > (target || 0)) target = n;
        } catch { /* no connection: asked again later */ } finally { asking = false; }
        step();
        return target;
    }

    async function apply() {
        applying = true;
        cover('Updating the game');
        try { await sync(); } catch { /* what could not be sent is sent by the new page's first request, or was never accepted */ }
        keep();
        await loadAgain(target);
    }

    /** With a newer version known: load it now, or say why not yet. */
    function step() {
        if (!target || applying) return;
        const t = tried();
        if (t?.to === target) {
            // this tab has loaded itself again for it and is still on the old build (the host gave old
            // files): a while later it tries again; after TRIES it does not go round in circles, the
            // player is asked instead
            if (t.tries >= TRIES) {
                if (told !== `${target}!`) { told = `${target}!`; toast('A new version is out. Reload the page to get it.'); }
                return;
            }
            if (Date.now() - t.at < AGAIN_MS[t.tries - 1]) return;
        }
        if (busy()) {
            if (told !== `${target}`) { told = `${target}`; toast('A new version is out. The game loads it when you close this.'); }
            return;
        }
        apply();
    }

    document.addEventListener('visibilitychange', () => { if (!document.hidden && Date.now() - askedAt >= SEEN_MS) check(); });

    return {
        /** Once a second. */
        tick() {
            if (Date.now() - askedAt >= (behind() ? HURRY_MS : document.hidden ? CHECK_MS : SHOWN_MS)) check();
            else step();
        },
        check,
        /** Another player is on build `n`: when that is newer, ask the host now (the host is what is believed). */
        hint(n) {
            if (!(n > BUILD) || n <= (target || 0) || Date.now() - hintAt < HINT_MS) return;
            hintAt = Date.now();
            check();
        },
        get target() { return target; },
    };
}
