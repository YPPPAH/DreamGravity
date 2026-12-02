// Small helpers for building page elements without a framework.

/** h('div', { class: 'x', onClick: fn }, child, 'text', [more]) */
export function h(tag, attrs, ...kids) {
    const el = document.createElement(tag);
    for (const [key, value] of Object.entries(attrs || {})) {
        if (value == null || value === false) continue;
        if (key === 'class') el.className = value;
        else if (key === 'style') for (const [prop, v] of Object.entries(value)) el.style.setProperty(prop, v);
        else if (key === 'data') Object.assign(el.dataset, value);
        else if (key.startsWith('on')) el.addEventListener(key.slice(2).toLowerCase(), value);
        else if (value === true) el.setAttribute(key, '');
        else el.setAttribute(key, value);
    }
    append(el, kids);
    return el;
}

export function append(el, kids) {
    for (const kid of kids.flat(Infinity)) {
        if (kid == null || kid === false || kid === '') continue;
        el.append(kid.nodeType ? kid : document.createTextNode(String(kid)));
    }
    return el;
}

/** A pixel-art image: never smoothed, never draggable. */
export const pix = (src, alt = '', cls = '') => h('img', { src, alt, class: `pix ${cls}`.trim(), draggable: 'false' });
export const icon = (name, alt = '', cls = '') => pix(`assets/icon/${name}.png`, alt, `ico ${cls}`.trim());

export function button(label, onClick, { cls = '', disabled = false, title = null } = {}) {
    return h('button', { type: 'button', class: `btn ${cls}`.trim(), disabled, title, onClick }, label);
}

export const num = (n) => Math.floor(n).toLocaleString('en-US');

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
