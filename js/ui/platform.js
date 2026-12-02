// Everything the game needs from the browser, in one place: the clock, storage, random seeds, the
// one-tab lock and save codes. The rules in js/game never touch these directly.

const KEY = 'dreamgravity.save';
const BACKUP = 'dreamgravity.save.backup';

let offset = 0;                               // only ever changed by the debug hooks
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
 * Makes sure only one tab runs the game, so two tabs cannot overwrite each other's save.
 * @returns {Promise<boolean>} true when this tab may run
 */
export function claimTab() {
    if (!navigator.locks) return Promise.resolve(true);
    return new Promise((answer) => {
        navigator.locks.request('dreamgravity', { ifAvailable: true }, (lock) => {
            answer(!!lock);
            return lock ? new Promise(() => {}) : undefined;      // hold the lock for as long as the tab lives
        }).catch(() => answer(true));
    });
}

const toBase64 = (text) => btoa(String.fromCharCode(...new TextEncoder().encode(text)));
const fromBase64 = (code) => new TextDecoder().decode(Uint8Array.from(atob(code), (c) => c.charCodeAt(0)));

/** A save as one line of text that can be copied to another device. */
export function saveCode(save) {
    const text = JSON.stringify(save);
    let out = '';
    for (let i = 0; i < text.length; i += 3000) out += toBase64(text.slice(i, i + 3000)) + '.';
    return `DG1.${out}`;
}

/** @returns {string} the save's JSON text. Throws if the code is not one of ours. */
export function readCode(code) {
    const parts = code.trim().split('.').filter(Boolean);
    if (parts.shift() !== 'DG1' || !parts.length) throw new Error('That is not a DreamGravity save code.');
    try {
        return parts.map(fromBase64).join('');
    } catch {
        throw new Error('That save code is damaged.');
    }
}
