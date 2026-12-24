// The top bar's levels, as its money is (js/ui/purse.js): the first box holds the place's XP (Fishing at the water,
// Mining at the mountain, the player's own elsewhere), and its ">" opens every XP the player has, each with its level,
// its bar and a box to tick: a ticked one shows in the bar too (settings.xps, the ids ticked, by commas: kept with the
// save); the place's is ticked, greyed (it is in the first box already). XP got floats up under its own box in the bar
// (under the first box when it is not shown), as money does; a level up flashes its box.
import { masteryInfo } from '../game/fishing.js';
import { miningInfo } from '../game/mine.js';
import { isOpen, playerLevelInfo } from '../game/player.js';
import { featureOn } from '../data/features.js';
import { h, icon, num } from './dom.js';
import { xpFloat } from './xpfloat.js';

/** The XPs there are, the player's own first. */
export const XPS = ['pxp', 'fish', 'mine'];
const LOOK = {
    pxp: { pic: 'pxp', name: 'Player', lv: playerLevelInfo, xp: (s) => s.player?.xp || 0, has: () => true },
    fish: { pic: 'fxp', name: 'Fishing', lv: masteryInfo, xp: (s) => s.fishing?.xp || 0, has: (s) => (s.fishing?.xp || 0) > 0 || isOpen(s, 'lake') },
    mine: { pic: 'mxp', name: 'Mining', lv: miningInfo, xp: (s) => s.mining?.xp || 0,
        has: (s) => featureOn('mountains') && ((s.mining?.xp || 0) > 0 || isOpen(s, 'mountains')) },
};
export const tickedXps = (save) => (typeof save.settings?.xps === 'string' ? save.settings.xps.split(',').filter((k) => XPS.includes(k)) : []);
const share = (i) => (i.max ? 100 : Math.floor((i.into * 100) / Math.max(1, i.need)));

/**
 * @param {{ act: (op: object) => any, level: HTMLElement, open: () => void }} opts  (`level`: the top bar's LV button;
 *   `open`: the player's level sheet)
 */
export function createXps({ act, level, n: levelN, fill: levelFill, open, redraw = () => last && refresh(last) }) {
    const arrow = h('span', { class: 'purse-arrow', 'aria-hidden': 'true' });
    const star = icon('pxp', 'XP');
    level.prepend(arrow, star);
    level.setAttribute('aria-haspopup', 'true');
    level.setAttribute('aria-expanded', 'false');
    const extra = Object.fromEntries(XPS.map((k) => {
        const n = h('span', { class: 'wallet-n' });
        const fill = h('span', { class: 'lvl-fill' });
        return [k, { el: h('span', { class: `wallet lvl lvl--${k}`, hidden: true }, icon(LOOK[k].pic, `${LOOK[k].name} XP`), n, h('span', { class: 'lvl-bar' }, fill)), n, fill }];
    }));
    const box = h('div', { class: 'purse xps', role: 'dialog', 'aria-label': 'Your levels', hidden: true });
    let last = null, had = null;
    // XP the page already knows is coming (a rock broken in the mine: the server counts it with the next hits sent),
    // shown at once and not again when the save has it; given up after a while if the server never counts it
    const ahead = Object.fromEntries(XPS.map((k) => [k, 0]));
    const aheadOff = {};
    const xpOf = (k, s) => LOOK[k].xp(s) + ahead[k];
    const infoOf = (k, v) => (k === 'pxp' && v.player ? v.player : LOOK[k].lv(xpOf(k, v.save)));
    const close = () => { box.hidden = true; level.setAttribute('aria-expanded', 'false'); level.classList.remove('is-open'); };
    level.addEventListener('click', (e) => {
        e.stopPropagation();
        if (!box.hidden) { close(); return; }
        document.dispatchEvent(new CustomEvent('dg:menu', { detail: box }));     // (the other one of the top bar shuts)
        box.hidden = false;
        box.style.left = `${Math.max(8, Math.min(level.offsetLeft, (box.offsetParent?.clientWidth || 9999) - box.offsetWidth - 8))}px`;   // (under the LV)
        level.setAttribute('aria-expanded', 'true');
        level.classList.add('is-open');
        draw();
    });
    // (in the capture: the world's places, gifts and creatures stop their clicks before they reach the page)
    document.addEventListener('click', (e) => { if (!box.hidden && !box.contains(e.target) && !level.contains(e.target)) close(); }, true);
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !box.hidden) { e.stopPropagation(); close(); } }, true);      // (the list only: the menu behind it stays)
    document.addEventListener('dg:menu', (e) => { if (e.detail !== box && !box.hidden) close(); });

    function row(pic, name, info, tick, onOpen = null) {
        return h('div', { class: `purse-row xps-row xps-row--${pic}` },
            h('span', { class: 'purse-pic' }, icon(pic, `${name} XP`)),
            h('button', { type: 'button', class: 'xps-what', onclick: onOpen || null, disabled: !onOpen },
                h('b', null, name), h('span', { class: 'xps-lv' }, `LV ${info.level}`),
                h('span', { class: 'xps-bar' }, h('span', { class: 'xps-fill', style: { width: `${share(info)}%` } })),
                h('span', { class: 'xps-n' }, info.max ? 'Max' : `${num(info.into)}/${num(info.need)}`)),
            tick);
    }
    let drawn = '';
    function draw() {
        if (!last || box.hidden) return;
        const v = last, on = tickedXps(v.save);
        // (drawn again only when what it shows changed: the bar refreshes often, and rows made anew under a press eat its click)
        const key = JSON.stringify([XPS.map((k) => LOOK[k].has(v.save) && xpOf(k, v.save)), on, v.at]);
        if (key === drawn && box.childElementCount) return;
        drawn = key;
        box.replaceChildren(...XPS.filter((k) => LOOK[k].has(v.save)).map((k) => row(LOOK[k].pic, LOOK[k].name, infoOf(k, v),
            k === v.at
                ? h('input', { type: 'checkbox', class: 'pixbox', checked: true, disabled: true, title: 'Shown here', 'aria-label': `${LOOK[k].name}: shown here` })
                : h('input', { type: 'checkbox', class: 'pixbox', checked: on.includes(k), title: 'Show in the bar', 'aria-label': `Show ${LOOK[k].name} in the bar`, onchange: (e) => {
                    const next = e.target.checked ? [...on.filter((x) => x !== k), k] : on.filter((x) => x !== k);
                    act({ type: 'setting', key: 'xps', value: XPS.filter((x) => next.includes(x)).join(',') });
                } }),
            k === 'pxp' ? () => { close(); open(); } : null)));
    }
    const flash = (el) => { el.classList.remove('is-up'); void el.offsetWidth; el.classList.add('is-up'); };
    /** v = { save, player: playerLevelInfo of the bar's XP, here: the place's XP ('pxp', 'fish', 'mine') } */
    function refresh(v) {
        const on = tickedXps(v.save);
        // the box the ">" is on: the place's XP (its star, level, bar and colour); the player's own elsewhere
        const here = XPS.includes(v.here) && LOOK[v.here].has(v.save) ? v.here : 'pxp';
        last = { ...v, at: here };
        const main = infoOf(here, v);
        const name = here === 'pxp' ? 'Your level' : `${LOOK[here].name} level`;
        star.src = `assets/icon/${LOOK[here].pic}.png`;
        star.alt = here === 'pxp' ? 'XP' : `${LOOK[here].name} XP`;
        levelN.textContent = `LV ${main.level}`;
        levelFill.style.width = `${share(main)}%`;
        level.title = `${name}: ${main.max ? 'the highest' : `${num(main.into)} of ${num(main.need)} XP to level ${main.level + 1}`}. Every XP`;
        for (const k of XPS) if (k !== 'pxp') level.classList.toggle(`lvl--${k}`, here === k);
        // (what the save got that was shown ahead already: taken off what is still to come, not floated again)
        if (had && had.who === v.save.seed) for (const k of XPS) {
            const got = LOOK[k].xp(v.save) - had.real[k];
            if (got > 0 && ahead[k]) ahead[k] -= Math.min(got, ahead[k]);
        }
        const real = Object.fromEntries(XPS.map((k) => [k, LOOK[k].xp(v.save)]));
        const now = Object.fromEntries(XPS.map((k) => [k, xpOf(k, v.save)]));
        const lvs = Object.fromEntries(XPS.map((k) => [k, infoOf(k, v).level]));
        for (const k of XPS) {
            const x = extra[k];
            const show = on.includes(k) && LOOK[k].has(v.save) && k !== here;         // (the place's: in the first box)
            x.el.hidden = !show;
            if (show) {
                const info = infoOf(k, v);
                x.n.textContent = String(info.level);
                x.fill.style.width = `${share(info)}%`;
                x.el.title = `${LOOK[k].name} level ${info.level}: ${num(info.into)} of ${num(info.need)} XP to level ${info.level + 1}`;
            }
            if (k === 'pxp') continue;                                      // (the player's own: floated and flashed by the bar, at at('pxp'))
            if (had && had.who === v.save.seed && now[k] > had[k]) {
                // (its own box when shown, else under the LV, a row below the player's own XP)
                xpFloat(show ? x.el : level, now[k] - had[k], LOOK[k].pic, `${LOOK[k].name} XP`, show || k === here ? 0 : 1 + XPS.indexOf(k));
                if (lvs[k] > had.lv[k]) flash(show ? x.el : level);
            }
        }
        if (had && had.here !== here) flash(level);                    // (a new place: its XP comes in with a flash)
        had = { ...now, real, lv: lvs, who: v.save.seed, here };
        draw();
    }
    /** Where an XP is in the bar: its own box when shown, else the first. */
    const at = (k) => (extra[k] && !extra[k].el.hidden ? extra[k].el : level);
    /** XP the page knows is coming (`k`: 'mine'): shown now, the save's own count later taken as it. */
    function coming(k, n) {
        if (!(n > 0) || !XPS.includes(k) || !last) return;
        ahead[k] += n;
        clearTimeout(aheadOff[k]);
        aheadOff[k] = setTimeout(() => { ahead[k] = 0; redraw(); }, 45000);
        redraw();
    }
    /** XP shown as coming that will not come after all (a rock somebody else broke first): taken off again. */
    function back(k, n) {
        if (!(n > 0) || !XPS.includes(k) || !ahead[k]) return;
        ahead[k] = Math.max(0, ahead[k] - n);
        redraw();
    }
    return { box, extras: XPS.map((k) => extra[k].el), refresh, at, coming, back };
}
