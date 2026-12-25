// The top bar's ">" on the level: under it, a list of every XP the player has, as the coins' ">" lists every currency
// (js/ui/purse.js): each with its picture, its level, a bar and how far to the next; a press on one with a sheet of its
// own opens it (the player's level, Luck). The owner's ask, 2026-12-25. (The old list's boxes to tick an XP into the
// bar stay out: the owner had the bar's extra XP taken away.)
import { h, icon, num } from './dom.js';

const share = (i) => (i.max ? 100 : Math.floor((i.into * 100) / Math.max(1, i.need)));

/**
 * @param {{ button: HTMLElement, rows: () => { key: string, pic: string, name: string, info: { level: number, into: number, need: number, max?: boolean }, open?: (() => void) | null }[] }} opts
 *   `button`: the top bar's level (its ">" is in it); `rows`: the XPs to list now, the player's own first
 * @returns {{ box: HTMLElement, refresh: () => void, close: () => void }}  (`box`: to put in the top bar, as the purse's)
 */
export function createXpList({ button, rows }) {
    const box = h('div', { class: 'purse xps', role: 'dialog', 'aria-label': 'Your levels', hidden: true });
    button.setAttribute('aria-haspopup', 'true');
    button.setAttribute('aria-expanded', 'false');
    const close = () => { box.hidden = true; button.setAttribute('aria-expanded', 'false'); button.classList.remove('is-open'); };
    button.addEventListener('click', (e) => {
        e.stopPropagation();
        if (!box.hidden) { close(); return; }
        box.hidden = false;
        button.setAttribute('aria-expanded', 'true');
        button.classList.add('is-open');
        drawn = '';
        draw();
        // (under the LV, inside the bar's width)
        box.style.left = `${Math.max(8, Math.min(button.offsetLeft, (box.offsetParent?.clientWidth || 9999) - box.offsetWidth - 8))}px`;
    });
    // (on the way down, before anything else hears it: the world's places keep their clicks to themselves)
    document.addEventListener('click', (e) => { if (!box.hidden && !box.contains(e.target) && !button.contains(e.target)) close(); }, true);
    // (Escape shuts the list only: the menu behind it stays open)
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !box.hidden) { e.stopImmediatePropagation(); close(); } }, true);

    function row(r) {
        const what = [h('b', null, r.name), h('span', { class: 'xps-lv' }, `LV ${num(r.info.level)}`),
            h('span', { class: 'xps-bar' }, h('span', { class: 'xps-fill', style: { width: `${share(r.info)}%` } })),
            h('span', { class: 'xps-n' }, r.info.max ? 'Max' : `${num(r.info.into)}/${num(r.info.need)}`)];
        return h('div', { class: `purse-row xps-row xps-row--${r.pic}`, data: { xp: r.key } },
            h('span', { class: 'purse-pic' }, icon(r.pic, `${r.name} XP`)),
            r.open ? h('button', { type: 'button', class: 'xps-what', onclick: () => { close(); r.open(); } }, ...what) : h('span', { class: 'xps-what' }, ...what),
            r.open ? h('span', { class: 'purse-arrow xps-go', 'aria-hidden': 'true' }) : h('span'));
    }
    // (drawn again only when what it shows changed: the bar refreshes often, and rows made anew under a press eat its click)
    let drawn = '';
    function draw() {
        if (box.hidden) return;
        const list = rows();
        const key = JSON.stringify(list.map((r) => [r.key, r.info, !!r.open]));
        if (key === drawn) return;
        drawn = key;
        box.replaceChildren(...list.map(row));
    }
    return { box, refresh: draw, close };
}
