// The keyboard controls, and the player's own choice of them (Settings, Controls). Each action has two
// keys at most; the choice is kept on this device (a keyboard is the device's), in localStorage.
// Escape always closes what is open: it is not one of them, so it can never be lost.

const STORE = 'dreamgravity.keys';

/** What the keys do, with the keys they start with (a letter written small; ' ' is Space). */
export const ACTIONS = [
    { id: 'up', name: 'Walk up', keys: ['w', 'ArrowUp'] },
    { id: 'down', name: 'Walk down', keys: ['s', 'ArrowDown'] },
    { id: 'left', name: 'Walk left', keys: ['a', 'ArrowLeft'] },
    { id: 'right', name: 'Walk right', keys: ['d', 'ArrowRight'] },
    { id: 'use', name: 'Go in / use', keys: ['e', 'Enter'] },
    { id: 'chat', name: 'Open the chat', keys: ['t', null] },
    { id: 'fish', name: 'Cast and reel', keys: [' ', null] },
];
export const SLOTS = 2;
/** Keys that cannot be given to an action: they belong to the page (Escape closes, Tab moves the focus). */
const FIXED = new Set(['Escape', 'Tab', 'Shift', 'Control', 'Alt', 'Meta', 'CapsLock', 'ContextMenu', 'OS', 'Dead', 'Unidentified', 'Process']);

/** The key of a key event, as the bindings write it: a letter small, everything else as the browser names it. */
export const keyOf = (e) => (e.key?.length === 1 ? e.key.toLowerCase() : e.key);
/** A key as the player reads it. */
export function keyName(k) {
    if (k == null) return '';
    const names = { ' ': 'Space', ArrowUp: 'Up', ArrowDown: 'Down', ArrowLeft: 'Left', ArrowRight: 'Right', Enter: 'Enter', Backspace: 'Backspace', Delete: 'Del' };
    return names[k] ?? (k.length === 1 ? k.toUpperCase() : k);
}
/** Whether a key can be given to an action. */
export const bindable = (k) => !!k && !FIXED.has(k) && !/^F\d+$/.test(k);

const defaults = () => Object.fromEntries(ACTIONS.map((a) => [a.id, [...a.keys]]));
function load() {
    const out = defaults();
    try {
        const saved = JSON.parse(localStorage.getItem(STORE) || 'null');
        if (saved && typeof saved === 'object') {
            for (const a of ACTIONS) {
                const k = saved[a.id];
                if (Array.isArray(k)) out[a.id] = Array.from({ length: SLOTS }, (_, i) => (typeof k[i] === 'string' && bindable(k[i]) ? k[i] : null));
            }
        }
    } catch { /* (nothing kept, or it cannot be read: the keys they start with) */ }
    return out;
}
let binds = load();
const keep = () => { try { localStorage.setItem(STORE, JSON.stringify(binds)); } catch { /* (private mode: for this visit only) */ } };
// (changed in another tab of the game: the same here)
try { window.addEventListener('storage', (e) => { if (e.key === STORE) binds = load(); }); } catch { /* (no window: a test) */ }

/** The keys of every action now: { id: [key or null, key or null] } */
export const bindings = () => Object.fromEntries(Object.entries(binds).map(([id, k]) => [id, [...k]]));
/** The keys of one action (the empty slots left out). */
export const keysFor = (id) => (binds[id] || []).filter(Boolean);
/** The action a key event is, or null (with a modifier held, none: those are the browser's). */
export function actionOf(e) {
    if (e.altKey || e.ctrlKey || e.metaKey) return null;
    const k = keyOf(e);
    for (const a of ACTIONS) if (binds[a.id].includes(k)) return a.id;
    return null;
}
/** Whether a key event is that action. */
export const is = (e, id) => !(e.altKey || e.ctrlKey || e.metaKey) && (binds[id] || []).includes(keyOf(e));
/** The action's first key, as read: "E", "Space" (for the game's own hints). */
export const keyLabel = (id) => keyName(keysFor(id)[0]) || 'no key';

/**
 * Gives `key` to an action's slot (null: empties it). A key an other action had goes from there.
 * @returns the action the key was taken from, or null
 */
export function bind(id, slot, key) {
    if (!binds[id] || slot < 0 || slot >= SLOTS || (key != null && !bindable(key))) return null;
    let from = null;
    if (key != null) {
        for (const [other, keys] of Object.entries(binds)) {
            const i = keys.indexOf(key);
            if (i >= 0 && !(other === id && i === slot)) { keys[i] = null; if (other !== id) from = other; }
        }
    }
    binds[id][slot] = key;
    keep();
    return from;
}
/** Every action back to the keys it starts with. */
export function resetKeys() {
    binds = defaults();
    try { localStorage.removeItem(STORE); } catch { /* (as above) */ }
}
