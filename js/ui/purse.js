// The top bar's money: one currency shown (the coins; in the casino the chips), with a ">" before it that opens
// every currency the player has, each with a box to tick: a ticked one is shown in the bar too (settings.wallet,
// the ids ticked, by commas: kept with the save, on every device).
import { h, icon, num, short } from './dom.js';
import { dustIcon } from './screens/magic.js';

/** The currencies that can be shown besides the first: Stardust, chips, the event's, packs to open. */
export const PURSE = ['dust', 'chips', 'event', 'packs'];
/** The ids a save has ticked. */
export const ticked = (save) => (typeof save.settings?.wallet === 'string' ? save.settings.wallet.split(',').filter((k) => PURSE.includes(k)) : []);

/**
 * @param {{ act: (op: object) => any }} opts
 * @returns {{ main: HTMLElement, extras: HTMLElement[], refresh: (v: object) => void }}
 *   refresh(v): v = { save, narrow, chipsShown, money, event: { name } | null, flakes }
 */
export function createPurse({ act }) {
    const pic = { coins: () => icon('coin', 'Coins'), chips: () => icon('chip', 'Chips'), dust: () => dustIcon(), event: () => icon('flake', ''), packs: () => icon('pack', 'Packs to open') };
    const n = h('span', { class: 'wallet-n' });
    const mainIcon = icon('coin', 'Coins');
    const arrow = h('span', { class: 'purse-arrow', 'aria-hidden': 'true' });
    const main = h('button', { type: 'button', class: 'wallet wallet--btn purse-btn', 'aria-haspopup': 'true', 'aria-expanded': 'false', title: 'All your currencies' }, arrow, mainIcon, n);
    const extra = Object.fromEntries(PURSE.map((k) => {
        const count = h('span', { class: 'wallet-n' });
        return [k, { el: h('span', { class: `wallet wallet--${k}`, hidden: true }, pic[k](), count), count }];
    }));
    const box = h('div', { class: 'purse', role: 'dialog', 'aria-label': 'Your currencies', hidden: true });
    let last = null;
    const close = () => { box.hidden = true; main.setAttribute('aria-expanded', 'false'); main.classList.remove('is-open'); };
    main.addEventListener('click', (e) => {
        e.stopPropagation();
        if (!box.hidden) { close(); return; }
        box.hidden = false;
        main.setAttribute('aria-expanded', 'true');
        main.classList.add('is-open');
        draw();
    });
    document.addEventListener('click', (e) => { if (!box.hidden && !box.contains(e.target) && !main.contains(e.target)) close(); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !box.hidden) close(); });

    /** The amounts of each currency now. */
    const amounts = (v) => ({ coins: v.save.coins, dust: v.save.dust || 0, chips: v.save.casino?.chips || 0, event: v.flakes, packs: Object.values(v.save.packs).reduce((a, b) => a + b, 0) });
    const NAMES = { coins: 'Coins', dust: 'Stardust', chips: 'Casino chips', packs: 'Packs to open' };
    function draw() {
        if (!last || box.hidden) return;
        const v = last, have = amounts(v), on = ticked(v.save);
        const rows = ['coins', ...PURSE].filter((k) => k !== 'event' || v.event).map((k) => {
            const name = k === 'event' ? v.event.name : NAMES[k];
            const tick = k === 'coins' ? h('i', { class: 'purse-always' }, 'always')
                : h('input', { type: 'checkbox', checked: on.includes(k), 'aria-label': `Show ${name} in the bar`, onchange: (e) => {
                    const next = e.target.checked ? [...on.filter((x) => x !== k), k] : on.filter((x) => x !== k);
                    act({ type: 'setting', key: 'wallet', value: PURSE.filter((x) => next.includes(x)).join(',') });
                } });
            return h('label', { class: 'purse-row' }, h('span', { class: 'purse-pic' }, pic[k]()), h('b', null, name), h('span', { class: 'purse-n' }, num(have[k])), tick);
        });
        box.replaceChildren(h('p', { class: 'purse-head' }, 'Tick to show in the bar'), ...rows);
    }
    function refresh(v) {
        last = v;
        n.textContent = v.narrow ? short(v.money) : num(v.money);
        main.title = `${v.chipsShown ? 'Chips' : 'Coins'}: ${num(v.money)}. All your currencies`;
        mainIcon.src = `assets/icon/${v.chipsShown ? 'chip' : 'coin'}.png`;
        mainIcon.alt = v.chipsShown ? 'Chips' : 'Coins';
        const have = amounts(v), on = ticked(v.save);
        for (const k of PURSE) {
            const x = extra[k];
            const show = on.includes(k) && (k !== 'event' || !!v.event) && !(k === 'chips' && v.chipsShown);
            x.el.hidden = !show;
            if (show) {
                x.count.textContent = v.narrow ? short(have[k]) : num(have[k]);
                x.el.title = `${k === 'event' ? v.event.name : NAMES[k]}: ${num(have[k])}`;
            }
        }
        draw();
    }
    return { main, box, extras: PURSE.map((k) => extra[k].el), refresh };
}
