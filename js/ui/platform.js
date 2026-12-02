// Everything the game needs from the browser, in one place: the clock, storage, random seeds, the
// one-tab lock. The rules in js/game never touch these directly.

// The browser walk-through (tools/e2e) sets this before the game loads: it gives the game a stand-in
// cloud and its own save, so tests never touch the real database. There is no way to switch it on
// from the address bar.
export const TEST = globalThis.__dgTest || null;

export const STORE = TEST ? 'dreamgravity.test' : 'dreamgravity';
const KEY = `${STORE}.save`;
const BACKUP = `${STORE}.save.backup`;

let offset = 0;                               // only ever changed by the walk-through
export const now = () => Date.now() + offset;
export const shiftClock = (ms) => { offset += ms; };

export function dateKey(t = now()) {
    const d = new Date(t);
    const two = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
}

export function randomSeed() {
    const a = new Uint32Array(1);
    crypto.getRandomValues(a);
    return a[0];
}

export function loadText() {
    try { return localStorage.getItem(KEY); } catch { return null; }
}

/** @returns {boolean} false when the browser refused to store it (private mode, full storage) */
export function storeText(text) {
    try { localStorage.setItem(KEY, text); return true; } catch { return false; }
}

/** Keeps a copy of a save that could not be read, so nothing is lost when a fresh one replaces it. */
export function backupText(text) {
    try { localStorage.setItem(BACKUP, text); } catch { /* nothing more we can do */ }
}

export function eraseSave() {
    try { localStorage.removeItem(KEY); } catch { /* ignore */ }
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
