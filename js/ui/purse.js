// The top bar's money: one currency shown (the coins; in the casino the chips), with a ">" before it that opens
// every currency the player has, each with a box to tick: a ticked one is shown in the bar too (settings.wallet,
// the ids ticked, by commas: kept with the save, on every device).
import { h, icon, num, short } from './dom.js';
import { tr } from '../lang/index.js';
import { dustIcon } from './screens/magic.js';

/** The currencies that can be shown besides the first: Stardust, chips, the event's, packs to open. */
export const PURSE = ['dust', 'chips', 'event', 'packs'];
/** The ids a save has ticked. */
export const ticked = (save) => (typeof save.settings?.wallet === 'string' ? save.settings.wallet.split(',').filter((k) => PURSE.includes(k)) : []);

/**
 * @param {{ act: (op: object) => any, level?: () => HTMLElement, luck?: () => HTMLElement }} opts  (`level`: the top bar's level, under which XP got
 *   floats up; `luck`: its Luck level, under which Luck XP got does)
 * @returns {{ main: HTMLElement, extras: HTMLElement[], refresh: (v: object) => void }}
 *   refresh(v): v = { save, narrow, chipsShown, held (the casino holds the chips shown), money, event: { name } | null, flakes }
 */
export function createPurse({ act, level = () => null, luck = () => null }) {
    const pic = { pxp: () => icon('pxp', 'XP'), lxp: () => icon('luck', 'Luck XP'), coins: () => icon('coin', 'Coins'), chips: () => icon('chip', 'Chips'), dust: () => dustIcon(), event: () => icon('flake', ''), packs: () => icon('pack', 'Packs to open') };
    const n = h('span', { class: 'wallet-n' });
    const mainIcon = icon('coin', 'Coins');
    const arrow = h('span', { class: 'purse-arrow', 'aria-hidden': 'true' });
    const main = h('button', { type: 'button', class: 'wallet wallet--btn purse-btn', 'aria-haspopup': 'true', 'aria-expanded': 'false', title: 'All your currencies' }, arrow, mainIcon, n);
    const extra = Object.fromEntries(PURSE.map((k) => {
        const count = h('span', { class: 'wallet-n' });
        return [k, { el: h('span', { class: `wallet wallet--${k}`, hidden: true }, pic[k](), count), count }];
    }));
    const box = h('div', { class: 'purse', role: 'dialog', 'aria-label': 'Your currencies', hidden: true });
    let last = null, had = null;
    // money got: a "+N" with its picture, fading under the currency in the bar (under the coins when it is not shown);
    // the player's XP got, under their level
    const FLOAT = ['pxp', 'lxp', 'coins', 'dust', 'chips', 'event'];
    // More of the same money while its float still shows: added to it, the count growing, and it starts its
    // time over (so it goes only once nothing more has come for a while). Got and spent each have their own.
    function floatUp(k, n) {
        const v = last;
        if (!v) return;
        // (Luck XP under its clover; the clover not in the bar (its box not ticked), under the level, as another XP's)
        const clover = luck();
        const lv = k === 'pxp' ? level() : k === 'lxp' ? (clover?.hidden ? null : clover?.isConnected ? clover : level()) : null;
        if (k === 'lxp' && !lv) return;
        // (only the currencies that can be ticked have a box of their own: the coins have none, so in the casino, where the
        // chips have the bar's first box, the coins got or spent float under it, with their own picture)
        const box1 = extra[k];
        const at = lv || (k === 'coins' && !v.chipsShown ? main : k === 'chips' && v.chipsShown ? main : box1 && !box1.el.hidden ? box1.el : main);
        const under = lv ? (lv === clover ? 'luck' : 'level') : at === main ? 'main' : k;       // (each place under the bar has its own rows)
        const bar = main.parentElement;
        if (!bar || !at.isConnected) return;
        const box_ = at.getBoundingClientRect(), barBox = bar.getBoundingClientRect();
        // another money (or the same, the other way): a row of its own under the ones still showing, the first row free
        const live = [...bar.querySelectorAll('.purse-float')].filter((e) => e.dataset.under === under);
        const words = (m) => (m < 0 ? `-${num(-m)}` : `+${num(m)}`);
        const same = live.find((e) => e.dataset.k === k && Math.sign(Number(e.dataset.n)) === Math.sign(n));
        if (same) {
            const sum = Number(same.dataset.n) + n;
            same.dataset.n = String(sum);
            same.lastChild.textContent = words(sum);
            same.style.animation = 'none';                    // (its time over: it pops again with the new count)
            void same.offsetWidth;
            same.style.animation = '';
            clearTimeout(same.gone);
            same.gone = setTimeout(() => same.remove(), 3000);
            return;
        }
        let slot = 0;
        const used = new Set(live.map((e) => Number(e.dataset.slot)));
        while (used.has(slot)) slot++;
        const el = h('span', { class: `purse-float${n < 0 ? ' purse-float--spent' : ''}`, 'aria-hidden': 'true', data: { slot: String(slot), under, k, n: String(n) }, style: { left: `${box_.left - barBox.left + box_.width / 2}px`, top: `${box_.bottom - barBox.top + 2 + slot * 34}px` } },
            pic[k](), h('span', null, words(n)));
        bar.append(el);
        el.addEventListener('animationend', () => el.remove());
        el.gone = setTimeout(() => el.remove(), 3000);
    }
    const close = () => { box.hidden = true; main.setAttribute('aria-expanded', 'false'); main.classList.remove('is-open'); };
    main.addEventListener('click', (e) => {
        e.stopPropagation();
        if (!box.hidden) { close(); return; }
        document.dispatchEvent(new CustomEvent('dg:menu', { detail: box }));     // (the other one of the top bar shuts)
        box.hidden = false;
        main.setAttribute('aria-expanded', 'true');
        main.classList.add('is-open');
        draw();
    });
    // (on the way down, before anything else hears it: the world's places, gifts and creatures keep their clicks to themselves)
    document.addEventListener('click', (e) => { if (!box.hidden && !box.contains(e.target) && !main.contains(e.target)) close(); }, true);
    // (Escape shuts the list only: the menu behind it stays open, the rod stays out: nothing else on the page hears it)
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !box.hidden) { e.stopImmediatePropagation(); close(); } }, true);
    document.addEventListener('dg:menu', (e) => { if (e.detail !== box && !box.hidden) close(); });

    /** The amounts of each currency now. */
    const amounts = (v) => ({ pxp: v.save.player?.xp || 0, lxp: v.save.luck?.xp || 0, coins: v.save.coins, dust: v.save.dust || 0, chips: v.save.casino?.chips || 0, event: v.flakes, packs: Object.values(v.save.packs).reduce((a, b) => a + b, 0) });
    const NAMES = { coins: 'Coins', dust: 'Stardust', chips: 'Casino chips', packs: 'Packs to open' };
    // (drawn again only when what it shows changed: the bar refreshes often, and rows made anew under a press eat its click)
    let drawn = '';
    function draw() {
        if (!last || box.hidden) return;
        const v = last, have = amounts(v), on = ticked(v.save);
        const key = JSON.stringify([have, on, v.chipsShown, v.event?.name || null]);
        if (key === drawn && box.childElementCount) return;
        drawn = key;
        const rows = ['coins', ...PURSE].filter((k) => k !== 'event' || v.event).map((k) => {
            const name = k === 'event' ? v.event.name : NAMES[k];
            // (the one in the bar's first box: ticked in grey, not clickable; the coins have no box of their own)
            const first = v.chipsShown ? 'chips' : 'coins';
            const tick = k === first || k === 'coins' ? h('input', { type: 'checkbox', class: 'pixbox', checked: k === first, disabled: true, title: k === first ? 'Shown here' : 'Shown outside the casino', 'aria-label': `${name}: ${k === first ? 'shown here' : 'shown outside the casino'}` })
                : h('input', { type: 'checkbox', class: 'pixbox', checked: on.includes(k), title: 'Show in the bar', 'aria-label': `Show ${name} in the bar`, onchange: (e) => {
                    const next = e.target.checked ? [...on.filter((x) => x !== k), k] : on.filter((x) => x !== k);
                    act({ type: 'setting', key: 'wallet', value: PURSE.filter((x) => next.includes(x)).join(',') });
                } });
            return h('label', { class: 'purse-row' }, h('span', { class: 'purse-pic' }, pic[k]()), h('b', null, name), h('span', { class: 'purse-n' }, num(have[k])), tick);
        });
        box.replaceChildren(...rows);
    }
    function refresh(v) {
        last = v;
        const now_ = amounts(v);
        // (what was there kept first, and a float that fails is let go: a float is only for show, and one that broke the
        // bar here once (coins got in the casino, 0.47.36 to 0.48.11) left the amounts unkept, so every refresh floated
        // the same XP again, ever bigger, and stopped the screens from drawing)
        const before = had;
        had = { ...now_, who: v.save.seed, ev: v.event?.name || null };
        if (before && before.who === v.save.seed) {
            for (const k of FLOAT) {
                if (k === 'chips' && (v.chipsShown || v.held)) continue;          // (the casino shows its own)
                if (k === 'event' && before.ev !== (v.event?.name || null)) continue;
                const d = now_[k] - before[k];
                if (d > 0 || (d < 0 && k !== 'pxp' && k !== 'lxp')) {          // (spent too: "-N" in red; XP is never spent)
                    try { floatUp(k, d); } catch { /* (only for show) */ }
                }
            }
        }
        n.textContent = v.narrow ? short(v.money) : num(v.money);
        main.title = tr(`${v.chipsShown ? 'Chips' : 'Coins'}: ${num(v.money)}. All your currencies`);
        mainIcon.src = `assets/icon/${v.chipsShown ? 'chip' : 'coin'}.png`;
        mainIcon.alt = tr(v.chipsShown ? 'Chips' : 'Coins');
        const have = amounts(v), on = ticked(v.save);
        for (const k of PURSE) {
            const x = extra[k];
            const show = on.includes(k) && (k !== 'event' || !!v.event) && !(k === 'chips' && v.chipsShown);
            x.el.hidden = !show;
            if (show) {
                x.count.textContent = v.narrow ? short(have[k]) : num(have[k]);
                x.el.title = tr(`${k === 'event' ? v.event.name : NAMES[k]}: ${num(have[k])}`);
            }
        }
        draw();
    }
    return { main, box, extras: PURSE.map((k) => extra[k].el), refresh };
}
