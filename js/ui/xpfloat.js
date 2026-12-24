// Mining XP got, shown as the player's XP is under the top bar's level (js/ui/purse.js): a "+N" with its star (the
// copper one, assets/icon/mxp.png) popping up under what it is about, fading. More while it still shows: added to it,
// its count growing, its time starting over.
import { h, icon, num } from './dom.js';

/** A "+N Mining XP" under `at` (an element: the mine's Mining level, an order paper's pay). */
export function mineXpFloat(at, n) {
    if (!at?.isConnected || !(n > 0)) return;
    const live = at.querySelector(':scope > .mxp-float');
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
    const el = h('span', { class: 'purse-float mxp-float', 'aria-hidden': 'true', data: { n: String(n) } }, icon('mxp', 'Mining XP'), h('span', null, `+${num(n)}`));
    at.classList.add('has-mxp');
    at.append(el);
    el.addEventListener('animationend', () => el.remove());
    el.gone = setTimeout(() => el.remove(), 3000);
}
