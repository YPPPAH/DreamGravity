// Everything the game needs from the browser, in one place: the clock, storage, random seeds, the
// one-tab lock. The rules in js/game never touch these directly.

// The browser walk-through (tools/e2e) sets this before the game loads: it gives the game a stand-in
// cloud and its own save, so tests never touch the real database. There is no way to switch it on
// from the address bar.
export const TEST = globalThis.__dgTest || null;

export const STORE = TEST ? 'dreamgravity.test' : 'dreamgravity';
const KEY = `${STORE}.save`;

// The game's clock is the server's: every answer from the server sets it right, so a wrong device
// clock changes nothing. (The walk-through moves time by moving its stand-in server's clock.)
let offset = 0;
let shift = 0;
let synced = false;
// (the server's word, kept for the tab: a page loaded again starts with it, before its first answer; not in the walk-through)
const CLOCK_KEY = `${STORE}.clock`;
try { if (!TEST) offset = Number(sessionStorage.getItem(CLOCK_KEY)) || 0; } catch { /* no storage: the device's clock till the first answer */ }
export const now = () => Date.now() + offset + shift;
export const syncClock = (serverNow) => {
    offset = serverNow - shift - Date.now();
    synced = true;
    try { if (!TEST) sessionStorage.setItem(CLOCK_KEY, String(offset)); } catch { /* no storage */ }
};
/** Whether the server has set the clock yet (before, it is the device's). */
export const clockSynced = () => synced;
export const shiftClock = (ms) => { shift += ms; };

/** Today, as the server counts it: the day changes at midnight UTC for everyone. */
export const dateKey = (t = now()) => new Date(t).toISOString().slice(0, 10);

export function randomSeed() {
    const a = new Uint32Array(1);
    crypto.getRandomValues(a);
    return a[0];
}

/**
 * The browser keeps a copy of the save so the game can be shown at once, and looked at offline. It is
 * only a copy: the real save is on the server. With it, the moves played on it that were still waiting to be sent
 * (js/ui/store.js): the page loaded again sends them. @returns { save, queue } for that player, or null
 */
export function loadCache(user) {
    try {
        const c = JSON.parse(localStorage.getItem(KEY));
        return c && c.user === user && c.save ? { save: c.save, queue: Array.isArray(c.queue) ? c.queue : [] } : null;
    } catch { return null; }
}

/** @returns {boolean} false when the browser refused to store it (private mode, full storage) */
export function storeCache(user, save, queue = []) {
    try { localStorage.setItem(KEY, JSON.stringify({ user, save, ...(queue.length ? { queue } : {}) })); return true; } catch { return false; }
}

/** Asks the browser not to clear the save when it is short of space. It may say no. */
export function keepStorage() {
    try { navigator.storage?.persist?.(); } catch { /* optional */ }
}

/**
 * Makes sure only one tab runs the game, so two tabs cannot overwrite each other's save. The newest
 * tab always wins: that way a sign-in link opened from an email takes over from the tab that asked
 * for it. `onLost` is called in a tab when a newer one has taken over.
 * @returns {Promise<void>} when this tab may run
 */
export function claimTab(onLost) {
    if (!navigator.locks) return Promise.resolve();
    return new Promise((ready) => {
        navigator.locks.request('dreamgravity', { steal: true }, () => {
            ready();
            return new Promise(() => {});                          // hold the lock for as long as the tab lives
        }).catch(() => onLost());                                  // stolen by a newer tab
    });
}
