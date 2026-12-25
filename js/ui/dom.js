// Small helpers for building page elements without a framework.
// Every text they put on the page is in the player's language (js/lang/index.js tr): the code writes English. An
// element given translate: 'no' keeps its text and title as they are (a player's name, a chat line, typed text).
import { tr, TRANSLATING } from '../lang/index.js';

// (the attributes a person reads)
const SAID = new Set(['title', 'aria-label', 'placeholder', 'alt']);

/** h('div', { class: 'x', onClick: fn }, child, 'text', [more]) */
export function h(tag, attrs, ...kids) {
    const el = document.createElement(tag);
    const say = TRANSLATING && attrs?.translate !== 'no';
    for (const [key, value] of Object.entries(attrs || {})) {
        if (value == null || value === false) continue;
        if (key === 'class') el.className = value;
        else if (key === 'style') for (const [prop, v] of Object.entries(value)) el.style.setProperty(prop, v);
        else if (key === 'data') Object.assign(el.dataset, value);
        else if (key.startsWith('on')) el.addEventListener(key.slice(2).toLowerCase(), value);
        else if (value === true) el.setAttribute(key, '');
        else el.setAttribute(key, say && SAID.has(key) ? tr(String(value)) : value);
    }
    append(el, kids);
    return el;
}

export function append(el, kids) {
    const say = TRANSLATING && el.getAttribute?.('translate') !== 'no';
    for (const kid of kids.flat(Infinity)) {
        if (kid == null || kid === false || kid === '') continue;
        el.append(kid.nodeType ? kid : document.createTextNode(say ? tr(String(kid)) : String(kid)));
    }
    return el;
}

/** Sets an element's text, in the player's language (as h() does): for the places that would set textContent. */
export function setText(el, text) {
    el.textContent = TRANSLATING && el.getAttribute?.('translate') !== 'no' ? tr(String(text)) : text;
}

/** A pixel-art image: never smoothed, never draggable. */
export const pix = (src, alt = '', cls = '') => h('img', { src, alt, class: `pix ${cls}`.trim(), draggable: 'false' });
export const icon = (name, alt = '', cls = '') => pix(`assets/icon/${name}.png`, alt, `ico ${cls}`.trim());

export function button(label, onClick, { cls = '', disabled = false, title = null } = {}) {
    return h('button', { type: 'button', class: `btn ${cls}`.trim(), disabled, title, onClick }, label);
}

export const num = (n) => Math.floor(n).toLocaleString('en-US');
/**
 * A number in few letters, for a narrow top bar: 950, 5.0K, 12K, 1.2M, 34M, 5.6B (rounded down, never up:
 * a player never seems to have more than they do).
 */
export function short(n) {
    n = Math.floor(n);
    if (n < 1000) return String(n);
    for (const [k, unit] of [[1e9, 'B'], [1e6, 'M'], [1e3, 'K']]) {
        if (n < k) continue;
        const x = n / k;
        return x < 10 ? `${(Math.floor(x * 10) / 10).toFixed(1)}${unit}` : `${Math.floor(x)}${unit}`;
    }
    return String(n);
}

export function duration(ms) {
    const minutes = Math.floor(ms / 60000);
    if (minutes < 1) return 'less than a minute';
    if (minutes < 60) return `${minutes} min`;
    const hours = Math.floor(minutes / 60);
    return minutes % 60 ? `${hours} h ${minutes % 60} min` : `${hours} h`;
}

/** Replaces everything inside `el`. */
export function fill(el, ...kids) {
    el.replaceChildren();
    return append(el, kids);
}

export const wait = (ms) => new Promise((done) => setTimeout(done, ms));

/**
 * Calls `fn` on a right click, or on a finger held still on `el` (a phone has no right click). The tap
 * that ends a held finger does nothing else.
 */
export function onHold(el, fn, ms = 450) {
    onHoldWithin(el, null, (e) => fn(e), ms);
}

/**
 * The same, for whatever under `root` matches `selector` (null: root itself), even drawn after: `fn(e, el)` with the matching
 * element. One set of listeners on `root`.
 */
export function onHoldWithin(root, selector, fn, ms = 450) {
    let timer = 0;
    let from = null;
    let fired = -1e9;
    let swallow = -1e9;                  // (the lifted finger's tap, after a long press)
    const hit = (e) => (selector ? e.target.closest?.(selector) : root);
    const cancel = () => { clearTimeout(timer); timer = 0; };
    const fire = (e, el) => { fired = performance.now(); fn(e, el); };
    root.addEventListener('pointerdown', (e) => {
        if (e.pointerType === 'mouse' || e.button !== 0) return;
        const el = hit(e);
        if (!el) return;
        from = [e.clientX, e.clientY];
        cancel();
        timer = setTimeout(() => { timer = 0; swallow = performance.now(); fire(e, el); }, ms);
    });
    root.addEventListener('pointermove', (e) => { if (timer && Math.hypot(e.clientX - from[0], e.clientY - from[1]) > 8) cancel(); });
    for (const type of ['pointerup', 'pointercancel', 'pointerleave']) root.addEventListener(type, cancel);
    root.addEventListener('contextmenu', (e) => {
        const el = hit(e);
        if (!el) return;
        e.preventDefault();
        e.stopPropagation();
        cancel();                                                     // (a phone's own long press, come first: not both)
        if (performance.now() - fired > 800) fn(e, el);               // (or come after ours; a mouse's right clicks may follow each other fast)
    });
    root.addEventListener('click', (e) => { if (performance.now() - swallow < 800) { swallow = -1e9; e.stopImmediatePropagation(); e.preventDefault(); } }, true);
}
