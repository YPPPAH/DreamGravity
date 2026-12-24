// XP got, shown as the player's XP is under the top bar's level (js/ui/purse.js): a "+N" with its star (the player's
// blue, Fishing's green, Mining's copper) popping up under what it is about, fading. More while it still shows: added
// to it, its count growing, its time starting over.
import { h, icon, num } from './dom.js';

/** A "+N" under `at` (an element): `pic` its star, `row` how many floats down (0: right under it). */
export function xpFloat(at, n, pic = 'mxp', alt = 'Mining XP', row = 0) {
    if (!at?.isConnected || !(n > 0)) return;
    const live = [...at.children].find((e) => e.classList.contains('xp-float') && e.dataset.pic === pic);
    if (live) {
        const sum = Number(live.dataset.n) + n;
        live.dataset.n = String(sum);
        live.lastChild.textContent = `+${num(sum)}`;
        live.style.animation = 'none';
        void live.offsetWidth;
        live.style.animation = '';
        clearTimeout(live.gone);
        live.gone = setTimeout(() => live.remove(), 3000);
        return;
    }
    const el = h('span', { class: 'purse-float xp-float mxp-float', 'aria-hidden': 'true', data: { n: String(n), pic }, style: { '--row': row } }, icon(pic, alt), h('span', null, `+${num(n)}`));
    at.classList.add('has-mxp');
    at.append(el);
    el.addEventListener('animationend', () => el.remove());
    el.gone = setTimeout(() => el.remove(), 3000);
}

/** Mining XP under `at` (the mine's Mining level, an order paper). */
export const mineXpFloat = (at, n) => xpFloat(at, n, 'mxp', 'Mining XP');
