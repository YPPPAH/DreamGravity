// The top bar's ">" on the level: under it, a list of every XP the player has, as the coins' ">" lists every currency
// (js/ui/purse.js): each with its picture, its level, a bar and how far to the next; a press on one with a sheet of its
// own opens it (the player's level, Luck). Each has a box to tick, as the currencies have: a ticked XP shows in the bar
// too, beside the level, on a plate of its own (its picture and level over a thin bar in its colour, as the Luck clover;
// an XP may have its own plate already, as Luck has its clover). The XP the level itself shows (the player's own; on the
// Mountains branch the place's, js/ui/xps.js) has its box ticked in grey, not to be changed: it is in the bar already
// (the owner's ask, 2026-12-25; it said 'always' on the player's own before). The ticks are settings.xps, the rows' keys by commas, kept with the save on every device; never
// set, Luck alone is ticked (its clover was in the bar before the boxes came). Any row's key ticks the same way (the
// Mountains' Mining too). The owner's asks: the list on 2026-12-25 (without boxes: on the 24th they had had the bar's
// extra XP taken away), then, the same day, its boxes back.
import { h, icon, num } from './dom.js';
import { tr } from '../lang/index.js';

const share = (i) => (i.max ? 100 : Math.floor((i.into * 100) / Math.max(1, i.need)));

/** The XPs in the bar beside the level while none was ever ticked: Luck's clover, there before the boxes came. */
export const XPS_AT_FIRST = ['luck'];
/** The keys of the XPs a save shows in the top bar beside the level (settings.xps, by commas). */
export const tickedXps = (save) => (typeof save?.settings?.xps === 'string' ? save.settings.xps.split(',').filter(Boolean) : [...XPS_AT_FIRST]);
/**
 * settings.xps once `key` is ticked (`on`) or not, from the keys ticked before (`was`): the ticked keys in the list's
 * order (`order`), then those ticked that are not listed now (kept for when they are again).
 */
export function xpsTicked(was, key, on, order) {
    const next = new Set(was.filter((k) => k !== key));
    if (on) next.add(key);
    return [...order.filter((k) => next.has(k)), ...[...next].filter((k) => !order.includes(k))].join(',');
}

/**
 * @param {{ button: HTMLElement, act: (op: object) => any, save: () => object, own?: { [key: string]: HTMLElement }, rows: () => { key: string, pic: string, name: string, info: { level: number, into: number, need: number, max?: boolean }, open?: (() => void) | null, always?: boolean }[] }} opts
 *   `button`: the top bar's level (its ">" is in it); `rows`: the XPs to list now, the player's own first; `own`: the XPs with a plate of their own, by key (shown when ticked; the others'
 *   are made here); `save`: the save the bar shows (its ticks); `act`: sends a tick
 * @returns {{ box: HTMLElement, plates: HTMLElement, refresh: () => void, close: () => void }}  (`box`: to put in the
 *   top bar, as the purse's; `plates`: the ticked XPs' plates, to put beside the level)
 */
export function createXpList({ button, rows, act = () => null, save = () => ({}), own = {} }) {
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

    function row(r, on, list) {
        const what = [h('b', null, r.name), h('span', { class: 'xps-lv' }, `LV ${num(r.info.level)}`),
            h('span', { class: 'xps-bar' }, h('span', { class: 'xps-fill', style: { width: `${share(r.info)}%` } })),
            h('span', { class: 'xps-n' }, r.info.max ? 'Max' : `${num(r.info.into)}/${num(r.info.need)}`)];
        // (the XP the level shows: ticked, in grey, not to be changed)
        const tick = r.key === here ? h('input', { type: 'checkbox', class: 'pixbox', checked: true, disabled: true, title: 'In the level', 'aria-label': `${r.name}: in the level` })
            : h('input', { type: 'checkbox', class: 'pixbox', checked: on.includes(r.key), title: 'Show in the bar', 'aria-label': `Show ${r.name} in the bar`,
                onchange: (e) => act({ type: 'setting', key: 'xps', value: xpsTicked(on, r.key, e.target.checked, list.map((x) => x.key)) }) });
        // (a row with no sheet is the box's label, as a currency's: a press anywhere on it ticks)
        return h(r.open ? 'div' : 'label', { class: `purse-row xps-row xps-row--${r.pic}`, data: { xp: r.key } },
            h('span', { class: 'purse-pic' }, icon(r.pic, `${r.name} XP`)),
            r.open ? h('button', { type: 'button', class: 'xps-what', onclick: () => { close(); r.open(); } }, ...what) : h('span', { class: 'xps-what' }, ...what),
            h('span'),                          // (no ">" on a row: the owner's ask, 2026-12-25; a press on it still opens its sheet)
            tick);
    }
    // (drawn again only when what it shows changed: the bar refreshes often, and rows made anew under a press eat its click)
    let drawn = '';
    let here = 'pxp';                   // (the XP the level shows: refresh's `skip`, the player's own when none is given)
    function draw(list = rows(), on = tickedXps(save())) {
        if (box.hidden) return;
        const key = JSON.stringify([list.map((r) => [r.key, r.info, !!r.open]), on, here]);
        if (key === drawn) return;
        drawn = key;
        box.replaceChildren(...list.map((r) => row(r, on, list)));
    }

    // the ticked XPs' plates beside the level, in the list's order: an XP's own (the Luck clover) as it is, else one made
    // here the first time it is shown (its picture, its level, a thin bar), kept up to date while shown
    const plates = h('span', { class: 'xps-plates' });
    const made = {};
    let shownKeys = '';
    const flash = (el) => { el.classList.remove('is-up'); void el.offsetWidth; el.classList.add('is-up'); };
    function plateOf(r) {
        if (Object.hasOwn(own, r.key)) return own[r.key];
        let p = made[r.key];
        if (!p) {
            p = made[r.key] = { n: h('span', { class: 'wallet-n' }), fill: h('span', { class: 'lvl-fill' }), lv: null };
            p.el = h('span', { class: `wallet xpp xpp--${r.pic}`, data: { xp: r.key } }, icon(r.pic, `${r.name} level`), p.n, h('span', { class: 'lvl-bar' }, p.fill));
        }
        const i = r.info;
        p.n.textContent = num(i.level);
        p.fill.style.width = `${share(i)}%`;
        p.el.title = tr(`${r.name} ${num(i.level)}: ${i.max ? 'the highest' : `${num(i.into)} of ${num(i.need)} XP to ${num(i.level + 1)}`}`);
        if (p.lv !== null && i.level > p.lv && p.el.isConnected) flash(p.el);          // (a level up while shown: it flashes, as the clover does)
        p.lv = i.level;
        return p.el;
    }
    // (`skip`: the XP the level box itself shows here, so it is not shown twice)
    function refresh(skip = null) {
        const list = rows(), on = tickedXps(save());
        here = skip || 'pxp';
        const shown = list.filter((r) => on.includes(r.key) && r.key !== here);
        const els = shown.map(plateOf);
        // (put in again only when which are shown changed: a plate taken out and put back under a press loses it)
        const keys = shown.map((r) => r.key).join();
        if (keys !== shownKeys) { shownKeys = keys; plates.replaceChildren(...els); }
        draw(list, on);
    }
    return { box, plates, refresh, close };
}
