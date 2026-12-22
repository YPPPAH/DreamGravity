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
 * @param {{ act: (op: object) => any, level?: () => HTMLElement }} opts  (`level`: the top bar's level, under which XP got floats up)
 * @returns {{ main: HTMLElement, extras: HTMLElement[], refresh: (v: object) => void }}
 *   refresh(v): v = { save, narrow, chipsShown, held (the casino holds the chips shown), money, event: { name } | null, flakes }
 */
export function createPurse({ act, level = () => null }) {
    const pic = { pxp: () => icon('pxp', 'XP'), coins: () => icon('coin', 'Coins'), chips: () => icon('chip', 'Chips'), dust: () => dustIcon(), event: () => icon('flake', ''), packs: () => icon('pack', 'Packs to open') };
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
    const FLOAT = ['pxp', 'coins', 'dust', 'chips', 'event'];
    // many at once: one after another, each of a currency at least GAP ms after the one before, so that all are
    // seen (the one before then fades out fast); past WAIT waiting, a new one is added to the last of the same sign
    const GAP = 650, WAIT = 4;
    const lines = {};                   // currency -> { next: when another may start (ms), waiting: [amount], timer }
    function floatUp(k, n) {
        const q = (lines[k] ||= { next: 0, waiting: [], timer: 0 });
        const t = performance.now();
        if (!q.waiting.length && t >= q.next) { showFloat(k, n); q.next = t + GAP; return; }
        const end = q.waiting.length - 1;
        if (q.waiting.length >= WAIT && Math.sign(q.waiting[end]) === Math.sign(n)) q.waiting[end] += n;
        else q.waiting.push(n);
        if (!q.timer) pump(k);
    }
    function pump(k) {
        const q = lines[k];
        q.timer = setTimeout(() => {
            q.timer = 0;
            showFloat(k, q.waiting.shift());
            q.next = performance.now() + GAP;
            if (q.waiting.length) pump(k);
        }, Math.max(0, q.next - performance.now()));
    }
    function showFloat(k, n) {
        const v = last;
        if (!v) return;
        const lv = k === 'pxp' ? level() : null;
        const at = lv || (k === 'coins' && !v.chipsShown ? main : k === 'chips' && v.chipsShown ? main : !extra[k]?.el.hidden ? extra[k].el : main);
        const under = lv ? 'level' : at === main ? 'main' : k;       // (each place under the bar has its own rows)
        const bar = main.parentElement;
        if (!bar || !at.isConnected) return;
        const box_ = at.getBoundingClientRect(), barBox = bar.getBoundingClientRect();
        // the same money again: in the same place as the one still showing, over it (both play to their end);
        // another money: a row of its own under the ones still showing, the first row free, a whole float's height apart
        const live = [...bar.querySelectorAll('.purse-float')].filter((e) => e.dataset.under === under);
        const same = live.find((e) => e.dataset.k === k && !e.classList.contains('purse-float--old'));
        let slot = 0;
        if (same) { slot = Number(same.dataset.slot); same.classList.add('purse-float--old'); }
        else { const used = new Set(live.map((e) => Number(e.dataset.slot))); while (used.has(slot)) slot++; }
        const el = h('span', { class: `purse-float${n < 0 ? ' purse-float--spent' : ''}`, 'aria-hidden': 'true', data: { slot: String(slot), under, k }, style: { left: `${box_.left - barBox.left + box_.width / 2}px`, top: `${box_.bottom - barBox.top + 2 + slot * 34}px` } },
            pic[k](), n < 0 ? `-${num(-n)}` : `+${num(n)}`);
        bar.append(el);
        el.addEventListener('animationend', () => el.remove());
        setTimeout(() => el.remove(), 3000);
    }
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
    const amounts = (v) => ({ pxp: v.save.player?.xp || 0, coins: v.save.coins, dust: v.save.dust || 0, chips: v.save.casino?.chips || 0, event: v.flakes, packs: Object.values(v.save.packs).reduce((a, b) => a + b, 0) });
    const NAMES = { coins: 'Coins', dust: 'Stardust', chips: 'Casino chips', packs: 'Packs to open' };
    function draw() {
        if (!last || box.hidden) return;
        const v = last, have = amounts(v), on = ticked(v.save);
        const rows = ['coins', ...PURSE].filter((k) => k !== 'event' || v.event).map((k) => {
            const name = k === 'event' ? v.event.name : NAMES[k];
            const tick = k === 'coins' ? h('i', { class: 'purse-always' }, 'always')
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
        if (had && had.who === v.save.seed) {
            for (const k of FLOAT) {
                if (k === 'chips' && (v.chipsShown || v.held)) continue;          // (the casino shows its own)
                if (k === 'event' && had.ev !== (v.event?.name || null)) continue;
                const d = now_[k] - had[k];
                if (d > 0 || (d < 0 && k !== 'pxp')) floatUp(k, d);         // (spent too: "-N" in red; XP is never spent)
            }
        }
        had = { ...now_, who: v.save.seed, ev: v.event?.name || null };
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
