// The top bar's levels, as its money is (js/ui/purse.js): a ">" before the player's LV opens every XP the player has
// (their own level, Fishing, Mining), each with its level, its bar and a box to tick: a ticked one shows in the bar too
// (settings.xps, the ids ticked, by commas: kept with the save). XP got floats up under its own box in the bar (under
// the LV when it is not shown there), as money does; a level up flashes its box.
import { masteryInfo } from '../game/fishing.js';
import { miningInfo } from '../game/mine.js';
import { isOpen } from '../game/player.js';
import { featureOn } from '../data/features.js';
import { h, icon, num } from './dom.js';
import { xpFloat } from './xpfloat.js';

/** The XPs that can be shown besides the player's own level. */
export const XPS = ['fish', 'mine'];
const LOOK = {
    fish: { pic: 'fxp', name: 'Fishing', info: (s) => masteryInfo(s.fishing?.xp || 0), xp: (s) => s.fishing?.xp || 0, has: (s) => (s.fishing?.xp || 0) > 0 || isOpen(s, 'lake') },
    mine: { pic: 'mxp', name: 'Mining', info: (s) => miningInfo(s.mining?.xp || 0), xp: (s) => s.mining?.xp || 0,
        has: (s) => featureOn('mountains') && ((s.mining?.xp || 0) > 0 || isOpen(s, 'mountains')) },
};
export const tickedXps = (save) => (typeof save.settings?.xps === 'string' ? save.settings.xps.split(',').filter((k) => XPS.includes(k)) : []);
const share = (i) => (i.max ? 100 : Math.floor((i.into * 100) / Math.max(1, i.need)));

/**
 * @param {{ act: (op: object) => any, level: HTMLElement, open: () => void }} opts  (`level`: the top bar's LV button;
 *   `open`: the player's level sheet)
 */
export function createXps({ act, level, n: levelN, fill: levelFill, open }) {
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
    document.addEventListener('click', (e) => { if (!box.hidden && !box.contains(e.target) && !level.contains(e.target)) close(); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !box.hidden) close(); });
    document.addEventListener('dg:menu', (e) => { if (e.detail !== box && !box.hidden) close(); });

    function row(pic, name, info, tick, onOpen) {
        return h('div', { class: `purse-row xps-row xps-row--${pic}` },
            h('span', { class: 'purse-pic' }, icon(pic, `${name} XP`)),
            h('button', { type: 'button', class: 'xps-what', onclick: onOpen || null, disabled: !onOpen },
                h('b', null, name), h('span', { class: 'xps-lv' }, `LV ${info.level}`),
                h('span', { class: 'xps-bar' }, h('span', { class: 'xps-fill', style: { width: `${share(info)}%` } })),
                h('span', { class: 'xps-n' }, info.max ? 'Max' : `${num(info.into)}/${num(info.need)}`)),
            tick);
    }
    function draw() {
        if (!last || box.hidden) return;
        const v = last, on = tickedXps(v.save);
        box.replaceChildren(
            row('pxp', 'Player', v.player, h('i', { class: 'purse-always' }, 'always'), () => { close(); open(); }),
            ...XPS.filter((k) => LOOK[k].has(v.save)).map((k) => row(LOOK[k].pic, LOOK[k].name, LOOK[k].info(v.save),
                h('input', { type: 'checkbox', class: 'pixbox', checked: on.includes(k), title: 'Show in the bar', 'aria-label': `Show ${LOOK[k].name} in the bar`, onchange: (e) => {
                    const next = e.target.checked ? [...on.filter((x) => x !== k), k] : on.filter((x) => x !== k);
                    act({ type: 'setting', key: 'xps', value: XPS.filter((x) => next.includes(x)).join(',') });
                } }))));
    }
    const flash = (el) => { el.classList.remove('is-up'); void el.offsetWidth; el.classList.add('is-up'); };
    /** v = { save, player: playerLevelInfo of the bar's XP, here: the place's XP ('pxp', 'fish', 'mine') } */
    function refresh(v) {
        last = v;
        const on = tickedXps(v.save);
        // the box the ">" is on: the place's XP (its star, level, bar and colour); the player's own elsewhere
        const here = XPS.includes(v.here) && LOOK[v.here].has(v.save) ? v.here : 'pxp';
        const main = here === 'pxp' ? v.player : LOOK[here].info(v.save);
        const name = here === 'pxp' ? 'Your level' : `${LOOK[here].name} level`;
        star.src = `assets/icon/${here === 'pxp' ? 'pxp' : LOOK[here].pic}.png`;
        star.alt = here === 'pxp' ? 'XP' : `${LOOK[here].name} XP`;
        levelN.textContent = `LV ${main.level}`;
        levelFill.style.width = `${share(main)}%`;
        level.title = `${name}: ${main.max ? 'the highest' : `${num(main.into)} of ${num(main.need)} XP to level ${main.level + 1}`}. Every XP`;
        for (const k of XPS) level.classList.toggle(`lvl--${k}`, here === k);
        const now = Object.fromEntries(XPS.map((k) => [k, LOOK[k].xp(v.save)]));
        const lvs = Object.fromEntries(XPS.map((k) => [k, LOOK[k].info(v.save).level]));
        for (const k of XPS) {
            const x = extra[k];
            const show = on.includes(k) && LOOK[k].has(v.save) && k !== here;         // (the place's: in the first box)
            x.el.hidden = !show;
            if (show) {
                const info = LOOK[k].info(v.save);
                x.n.textContent = String(info.level);
                x.fill.style.width = `${share(info)}%`;
                x.el.title = `${LOOK[k].name} level ${info.level}: ${num(info.into)} of ${num(info.need)} XP to level ${info.level + 1}`;
            }
            if (had && had.who === v.save.seed && now[k] > had[k]) {
                // (its own box when shown, else under the LV, a row below the player's own XP)
                xpFloat(show ? x.el : level, now[k] - had[k], LOOK[k].pic, `${LOOK[k].name} XP`, show || k === here ? 0 : 1 + XPS.indexOf(k));
                if (lvs[k] > had.lv[k]) flash(show ? x.el : level);
            } else if (had && had.here !== here && k === here) {
                flash(level);                                           // (a new place: its XP comes in with a flash)
            }
        }
        had = { ...now, lv: lvs, who: v.save.seed, here };
        draw();
    }
    return { box, extras: XPS.map((k) => extra[k].el), refresh };
}
