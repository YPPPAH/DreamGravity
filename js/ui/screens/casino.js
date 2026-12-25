// The casino's ground floor (js/game/casino.js; its upper floor: js/ui/screens/casinoup.js, which uses the pieces exported here): the cashier, the slot machines, the Wheel of Fortune,
// the shell game and the coin flip. Each game fills its menu. The shell game and the coin flip are
// pixel pictures of their tables (tools/art/casinotables.py: the felt with its lines and words printed
// on it, the dealer behind), with what moves laid over them at the same pixels: cups, the coin, chips
// that stack on the bet and slide to whoever won. The chips held show in the top bar (js/ui/main.js).
//
// A game's result comes from the server (ui.ask), so the screens play their animation once it has
// answered, and keep themselves up to date in place (onSync) so that an answer from the server
// meanwhile does not cut an animation short.
import { T } from '../../data/tuning.js';
import { canCash, freeSpin } from '../../game/casino.js';
import { dateKey } from '../platform.js';
import { h, pix, num, wait, onHold, setText } from '../dom.js';
import { tr, t } from '../../lang/index.js';
import { packName } from './packs.js';

const C = () => T.casino;
const RACK = [1, 5, 10, 25, 50, 100];                     // the chips there are (tools/art/casinotables.py RACK)
// the bet last made at each game, while the page is open (upstairs too); none at first on the tables: the player
// puts their own chips down (the slots and the wheel: a bet button chosen, the smallest at first)
export const bets = { flip: 0, slots: 1, shell: 0, wheel: 1, roulette: 0, twentyOne: 0, hilo: 0, dice: 0, duel: 0 };
export const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const SYMBOL_ICON = { star: 'star', pack: 'pack', fish: 'fish', fire: 'el-fire-lg', water: 'el-water-lg', earth: 'el-earth-lg', air: 'el-air-lg' };
export const ART = 'assets/casino';
/** The room's tables and machines (place ids): one game each, only their looks differ. */
export const MACHINES = { slots_purple: 'purple', slots: 'red', slots_blue: 'blue', slots_gold: 'gold' };
const DEALERS = { shell: 'red', shell_blue: 'blue', shell_gold: 'gold', coinflip: 'purple', coinflip_green: 'green', coinflip_teal: 'teal' };

export const noChips = (ui, n) => {
    if (ui.store.save.casino.chips >= n) return false;
    ui.toast('Not enough chips: the cashier sells them.');
    return true;
};
/** Puts a chip of `v` on a game's bet, as long as the bet stays within the game's most and the chips held. */
export function addChip(ui, game, v) {
    const most = C()[game].bet[1];
    if (bets[game] + v > most) { ui.toast(`The most on one bet is ${num(most)} chips.`); return false; }
    if (noChips(ui, bets[game] + v)) return false;
    bets[game] += v;
    return true;
}
/**
 * Takes the top chip off a game's bet (the smallest on the stack): its value, 0 with nothing there.
 */
export function chipOff(game) {
    const v = chipsFor(bets[game], Infinity).at(-1) || 0;
    bets[game] -= v;
    return v;
}
/**
 * A right click on a table takes a chip off (`off(e)`), and a finger held on the bet (`ring`) does too: a phone
 * has none. For a table's section; a right click on its other buttons does nothing.
 */
export function offWithRightClick(section, ring, off) {
    onHold(ring, off);
    ring.title = tr('A click takes the bet back, a right click one chip');
    section.addEventListener('contextmenu', (e) => {
        if (!e.target.closest('.ptable')) return;
        e.preventDefault();                          // (no browser menu over the table)
        if (!e.target.closest('button')) off(e);
    });
    return section;
}
/** The bet made last, if the chips held still cover it (or nothing). */
export const keptBet = (ui, game) => { if (bets[game] > ui.store.save.casino.chips) bets[game] = 0; return bets[game]; };
export const tooSmall = (ui, game) => {
    if (bets[game] >= C()[game].bet[0]) return false;
    ui.toast(bets[game] ? `The least on a bet is ${C()[game].bet[0]} chips.` : 'Put chips on the bet: tap them on your rack.');
    return true;
};

// Pixels of the rack under a table (tools/art/casinotables.py rack): its grooves at y 211, its tray.
const RACK_X = [10, 26, 42, 58, 74, 90];
const TRAY = [100, 156];
const PILE = 8;                                 // the chips in a pile (then the next is begun)
const PILES = 5;                                // the most piles in the tray (more chips: they grow taller)
const TALLEST = 12;                              // the most chips in a pile (more: not drawn, the number under the tray says them; taller covers the table)
const PILED = [500, ...[...RACK].reverse()];     // the chips in the tray, the biggest first (500s too: never bet at once)
/**
 * The chips held, laid out: one in each groove while there are enough for it (from the smallest), and the
 * rest in the tray, as the biggest chips it comes to. @returns {{ grooves: number[], tray: { [value]: how many } }}
 */
export function chipsLaid(n) {
    const grooves = [];
    for (const v of RACK) if (n >= v) { grooves.push(v); n -= v; }
    const tray = {};
    for (const v of PILED) { const k = Math.floor(n / v); tray[v] = k; n -= k * v; }
    return { grooves, tray };
}
/**
 * The tray's piles, left to right, for the chips laid in it (`tray`: chipsLaid's): each pile its chips from the
 * bottom, the biggest first, PILE to a pile (the first filled, then the next), in at most PILES piles; more chips
 * than that, the piles grow taller, up to TALLEST (the rest, the smallest, are not drawn).
 */
export function trayPiles(tray) {
    const all = PILED.flatMap((v) => Array(Math.min(tray[v] || 0, PILES * TALLEST)).fill(v)).slice(0, PILES * TALLEST);
    const nPiles = Math.min(PILES, Math.ceil(all.length / PILE));
    const tall = Math.min(TALLEST, Math.max(PILE, Math.ceil(all.length / Math.max(1, nPiles))));
    return Array.from({ length: nPiles }, (_, i) => all.slice(i * tall, (i + 1) * tall));
}
/**
 * The player's rack of chips in front of a table: in each groove a chip of its value, there while the chips
 * held (`held()`, less what is bet) come to it; a press on one puts one like it on the bet. In the tray on
 * the right, the chips held lie in piles: chips won drop onto them, chips bet go from them. refresh() lays
 * it out again (after a bet is made or paid, and when the server answers).
 */
export function chipRack(ui, onPick, held = () => 0) {
    const chips = RACK.map((v, i) => at(pix(`${ART}/chip-${v}.png`, '', 'prack-chip'), RACK_X[i], 213, 13, 8));
    const btns = RACK.map((v, i) => at(h('button', { type: 'button', class: 'prack', 'aria-label': `Put a ${v} chip on the bet`, onClick: () => { onPick(v); refresh(); } }), RACK_X[i], 211, 16, 20));
    const tray = h('div', { class: 'pcards' });
    const total = says((TRAY[0] + TRAY[1]) / 2, 222.5, 'ptext--tiny prack-total', TRAY[1] - TRAY[0]);
    total.removeAttribute('role');
    const piles = [];                               // the piles in the tray, left to right
    let on = true;
    let first = true;
    let shownN = 0;
    let hold;                                       // (the top bar's chips held by this rack: holdWallet's)
    function refresh() {
        // (while a game is played the rack stays as it was: the server's answer, come before the cups are lifted, shows nothing)
        if (!on && !first) { btns.forEach((b) => { b.disabled = true; }); return; }
        const n = Math.max(0, held());
        shownN = n;
        const { grooves, tray: want } = chipsLaid(n);
        RACK.forEach((v, i) => { chips[i].hidden = !grooves.includes(v); btns[i].disabled = !on || n < v; });
        total.textContent = num(n);
        // the piles: the chips in the tray, the biggest first (trayPiles)
        const cols = trayPiles(want);
        const nPiles = cols.length;
        const room = TRAY[1] - TRAY[0] - 15;
        const step = nPiles > 1 ? Math.min(14, room / (nPiles - 1)) : 0;
        const x0 = (TRAY[0] + TRAY[1]) / 2 - (step * (nPiles - 1)) / 2;
        while (piles.length < nPiles) { const pile = at(h('div', { class: 'stack prack-pile', 'aria-hidden': 'true' }), x0, 213, 13, 8); piles.push(pile); tray.append(pile); }
        piles.forEach((pile, i) => {
            const want_ = cols[i] || [];
            if (i < nPiles) { pile.style.setProperty('--x', x0 + i * step); pile.style.zIndex = String(nPiles - i); }
            const shown = [...pile.children].filter((c) => !c.dataset.going);
            let same = 0;                                               // (the chips that stay: as many from the bottom as are the same)
            while (same < shown.length && same < want_.length && +shown[same].dataset.v === want_[same]) same++;
            for (const c of shown.slice(same).reverse()) {             // chips go: off the top of the pile
                c.dataset.going = '1';
                if (first || still()) c.remove();
                else c.animate([{ transform: 'none', opacity: 1 }, { transform: 'translateY(-300%)', opacity: 0 }], { duration: 220, easing: 'ease-in', fill: 'forwards' }).finished.then(() => c.remove(), () => c.remove());
            }
            for (let j = same; j < want_.length; j++) {                // chips come: they drop onto the pile
                const c = pix(`${ART}/chip-${want_[j]}.png`, '', 'stack-chip');
                c.dataset.v = want_[j];
                c.style.setProperty('--i', j);
                pile.append(c);
                if (!first && !still()) c.animate([{ transform: 'translateY(-500%)', opacity: 0 }, { opacity: 1, offset: .4 }, { transform: 'none', opacity: 1 }],
                    { duration: 340, delay: (j - same) * 40 + (shown.length > same ? 200 : 0), easing: 'cubic-bezier(.25, 1.3, .6, 1)', fill: 'backwards' });
            }
        });
        first = false;
    }
    refresh();
    return {
        els: [at(pix(`${ART}/rack.png`, '', 'prack-img'), 80, 213, 160, 26), ...chips, tray, total, ...btns], btns,
        // (a game is played: the rack, and the top bar's chips, stay as they were until it is over)
        enable: (yes) => {
            if (!yes && on) hold = ui.holdWallet(shownN);
            if (yes && !on) ui.releaseWallet(hold);
            on = yes;
            refresh();
        },
        refresh,
    };
}

// ------------------------------------------------------------------ a table, in its pixels
/** Something laid over a table, its middle at pixel (x, y) of the table's picture, `w` x `h` of its pixels big. */
export const at = (el, x, y, w, h) => {
    for (const [k, v] of Object.entries({ x, y, w, h })) el.style.setProperty(`--${k}`, v);
    el.classList.add('at');
    return el;
};

/** A pixel picture filling the menu (a table, a machine, the counter), `behind` it and `kids` laid over it. */
function pxPicture(src, behind, ...kids) {
    const top = h('div', { class: 'ptable' }, ...behind, pix(src, '', 'ptable-felt'), ...kids);
    return h('div', { class: 'ptable-wrap' }, top);
}
/** A table: its picture, its dealer standing behind it (the rail hides them from the chest down). */
export const pxTable = (kind, look, ...kids) => {
    const wrap = pxPicture(`${ART}/table-${kind}.png`, [at(pix(`${ART}/dealer-${look}.png`, '', 'ptable-dealer'), 80, 18, 32, 36)], ...kids);
    wrap.firstChild.classList.add('ptable--rack');         // (the player's rack of chips in front of it)
    return wrap;
};

/** Chips for `n`: the biggest there are first, so a stack is easy to count; at most 10 of them (a stack shows how much, not every chip). */
export function chipsFor(n, most = 10) {
    const out = [];
    for (const v of PILED) while (n >= v && out.length < most) { out.push(v); n -= v; }
    return out;
}

/**
 * A stack of chips on the felt, its foot at pixel (x, y). set(n) stacks chips for n, dropping them on one
 * by one; win(n) drops the winnings on it from the far side and slides it all to the player; lose() slides
 * it away from the player (to the dealer, into the machine). Each returns when its chips have come to rest.
 */
export function chipStack(x, y) {
    const el = at(h('div', { class: 'stack' }), x, y, 13, 8);
    let sum = 0;                                     // (what the stack comes to)
    const clear = () => { el.getAnimations().forEach((a) => a.cancel()); el.replaceChildren(); sum = 0; };
    const add = (values) => {
        el.querySelectorAll('.is-off').forEach((c) => c.remove());          // (one still on its way off)
        const from = el.children.length;
        return values.slice(0, Math.max(0, 14 - from)).map((v, i) => {
            const c = pix(`${ART}/chip-${v}.png`, '', 'stack-chip');
            c.dataset.v = v;
            c.style.setProperty('--i', from + i);
            el.append(c);
            return c;
        });
    };
    const fall = (chips, from, ms, gap) => Promise.all(chips.map((c, i) => c.animate([{ transform: `translateY(${from}%)`, opacity: 0 }, { opacity: 1, offset: .3 }, { transform: 'none', opacity: 1 }],
        { duration: ms, delay: i * gap, easing: 'cubic-bezier(.25, 1.3, .6, 1)', fill: 'backwards' }).finished));
    const glide = (k, ms = 420) => el.animate(k, { duration: ms, easing: 'cubic-bezier(.4, 0, .2, 1)', fill: 'forwards' }).finished;
    return {
        el,
        clear,
        /** One more chip on top, come from the rack; then the stack is the biggest chips it comes to (five 1s become a 5). */
        async add(v) {
            const [c] = add([v]);
            sum += v;
            const want = sum;
            if (c && !still()) await c.animate([{ transform: 'translateY(700%)', opacity: 0 }, { opacity: 1, offset: .4 }, { transform: 'none', opacity: 1 }],
                { duration: 300, easing: 'cubic-bezier(.25, 1.2, .6, 1)' }).finished.catch(() => {});
            if (sum !== want) return;                   // (more came, or it was taken, meanwhile)
            const now = [...el.children].map((k) => +k.dataset.v);
            const best = chipsFor(sum);
            if (now.join() !== best.join()) { el.replaceChildren(); add(best); sum = want; }
        },
        /** One chip of `v` off the top, back to the player. */
        async off(v) {
            sum = Math.max(0, sum - v);
            el.replaceChildren();
            add(chipsFor(sum));
            if (still()) return;
            const [c] = add([v]);
            if (!c) return;
            c.classList.add('is-off');
            await c.animate([{ transform: 'none', opacity: 1 }, { transform: 'translateY(400%)', opacity: 0 }], { duration: 220, easing: 'ease-in', fill: 'forwards' }).finished.catch(() => {});
            c.remove();
        },
        /** Taken back by the player. */
        async back() {
            if (!still() && el.children.length) await glide([{ transform: 'none', opacity: 1 }, { transform: 'translateY(500%)', opacity: 0 }], 320);
            clear();
        },
        async set(n) {
            clear();
            sum = n;
            const chips = add(chipsFor(n));
            if (!still()) await fall(chips, -260, 200, 60);
        },
        async win(n) {
            const paid = add(chipsFor(n));
            sum += n;
            if (!still()) {
                await fall(paid, -1400, 460, 60);
                el.replaceChildren();                       // (bet and winnings: the biggest chips they come to, to count at a glance)
                add(chipsFor(sum));
                await wait(260);
                await glide([{ transform: 'none', opacity: 1 }, { transform: 'translateY(500%)', opacity: 0 }]);
            }
            clear();
        },
        async lose() {
            if (!still()) await glide([{ transform: 'none', opacity: 1 }, { transform: 'translateY(-900%) scale(.8)', opacity: 0 }], 520);
            clear();
        },
    };
}

/** Words laid over the felt (what the dealer says, a number), centred at pixel (x, y). */
export const says = (x, y, cls = '', w = 140) => at(h('p', { class: `ptext ${cls}`.trim(), role: 'status' }), x, y, w, 8);

// ------------------------------------------------------------------ the cashier
// Pixels of its picture (tools/art/casinotables.py cashier_desk).
export function cashierScreen(ui) {
    const price = C().chipCoins;
    const chipsN = says(59, 105.5, 'ptext--held', 60);
    const coinsN = says(127, 105.5, 'ptext--held', 60);
    const fill = h('i');
    const meter = at(h('div', { class: 'pmeter' }, fill), 80, 166, 128, 5);
    const meterN = says(80, 166.5, 'ptext--tiny', 128);
    const stack = chipStack(80, 88);
    const plate = (x, y, w, hgt, onClick) => at(h('button', { type: 'button', class: 'phit phit--plate', onClick }), x, y, w, hgt);
    const buyAt = [29.5, 64.5, 99.5, 134.5];
    const buys = [10, 50, 100, 500].map((n, i) => ({ n, el: plate(buyAt[i], 136.5, 28, 18, () => buy(n)) }));
    const cashAt = [34.5, 81.5, 128.5];
    const cashes = [10, 100, null].map((n, i) => ({ n, el: plate(cashAt[i], 180, 38, 21, () => cash(n)) }));
    let moving = false;

    async function buy(n) {
        if (moving || !ui.act({ type: 'casinoBuy', n })) return;
        moving = true;
        await stack.win(n);                       // (from the cashier, across the counter, to the player)
        moving = false;
    }
    async function cash(n) {
        const held = Math.min(ui.store.save.casino.chips, canCash(ui.store.save, dateKey()));
        if (moving || !held) return;
        const r = ui.act({ type: 'casinoCash', ...(n ? { n } : {}) });
        if (!r) return;
        moving = true;
        await stack.set(n || held);
        await stack.lose();                       // (the chips go to the cashier)
        moving = false;
    }
    function draw() {
        const s = ui.store.save;
        const left = canCash(s, dateKey());
        const cap = C().cashCap;
        chipsN.textContent = num(s.casino.chips);
        coinsN.textContent = num(s.coins);
        fill.style.width = `${((cap - left) / cap) * 100}%`;
        setText(meterN, `${num(cap - left)} / ${num(cap)} cashed out today`);
        for (const { n, el } of buys) {
            el.disabled = s.coins < n * price;
            el.replaceChildren(h('b', null, num(n)), h('small', null, `${num(n * price)} coins`));
            el.setAttribute('aria-label', tr(`Buy ${n} chips for ${n * price} coins`));
        }
        for (const { n, el } of cashes) {
            const k = n ?? Math.min(s.casino.chips, left);
            el.disabled = !s.casino.chips || s.casino.chips < (n ?? 1) || left < (n ?? 1);
            el.replaceChildren(h('b', null, n ? num(n) : 'ALL'), h('small', null, `= ${num(k * price)} coins`));
            el.setAttribute('aria-label', tr(`Cash out ${n ? n : 'all'} chips`));
        }
    }
    draw();
    return {
        el: h('section', { class: 'screen casino casino--cashier' },
            pxPicture(`${ART}/cashier-desk.png`, [], stack.el, chipsN, coinsN, meter, meterN, ...buys.map((b) => b.el), ...cashes.map((b) => b.el))),
        onSync: draw,
        inPlace: true,                            // (buying in and cashing out are played on the page: the chips go on moving)
    };
}

// ------------------------------------------------------------------ the slot machines
// Pixels of its picture (tools/art/casinotables.py slot_machine).
const REELS_X = [44, 80, 116];
const BET_X = [24, 38, 52, 66, 80, 94];
const PAY_ROWS = [109, 119, 129, 139];

export function slotsScreen(ui) {
    const S = C().slots;
    const look = MACHINES[ui.route[0]] || 'red';
    const SYMS = Object.keys(S.weight);
    const reelSym = (sym) => pix(`assets/icon/${SYMBOL_ICON[sym]}.png`, t(sym, null, 'slot'), 'preel-sym');
    const reels = REELS_X.map((x, i) => at(h('div', { class: 'preel' }, reelSym(SYMS[(i * 3 + 3) % SYMS.length])), x, 62, 30, 36));
    const said = says(80, 95, 'ptext--led', 100);
    setText(said, 'PULL');
    const lights = at(h('i', { class: 'plights', 'aria-hidden': 'true' }), 80, 18, 160, 36);
    const lever = at(h('button', { type: 'button', class: 'plever', 'aria-label': 'Pull the lever', onClick: () => go() }, pix(`${ART}/slot-lever.png`, '')), 150, 42, 10, 40);
    const spin = at(h('button', { type: 'button', class: 'phit', 'aria-label': 'Spin', onClick: () => go() }), 122, 166.5, 35, 17);
    const betBtns = RACK.map((v, i) => at(h('button', { type: 'button', class: 'pbet', 'aria-label': `Bet ${v}`, onClick: () => { if (!spinning) { bets.slots = v; drawBets(); stack.set(v); } } }, `${v}`), BET_X[i], 166, 14, 14));
    const pays = [[S.three.star, S.three.pack, S.three.fish, S.element], [S.stars[2], S.pair, S.stars[1]]]
        .flatMap((col, c) => col.map((n, r) => { const t = says(c ? 124 : 66, PAY_ROWS[r] + 3.5, 'ptext--pay', 24); t.removeAttribute('role'); t.textContent = `${n}`; return t; }));
    const stack = chipStack(46, 191);
    const payout = chipStack(100, 191);
    let spinning = false;
    if (!RACK.includes(bets.slots)) bets.slots = 1;
    const drawBets = () => betBtns.forEach((b, i) => { b.classList.toggle('is-on', RACK[i] === bets.slots); b.setAttribute('aria-pressed', String(RACK[i] === bets.slots)); });
    drawBets();
    stack.set(bets.slots);

    async function go() {
        if (spinning || noChips(ui, bets.slots)) return;
        spinning = true;
        const hold = ui.holdWallet(ui.store.save.casino.chips - bets.slots);
        lever.classList.add('is-down');
        said.textContent = '';
        said.classList.remove('is-win');
        let k = 0;
        const timer = still() ? null : setInterval(() => reels.forEach((r, i) => { r.replaceChildren(reelSym(SYMS[(k + i * 2) % SYMS.length])); r.classList.add('is-spin'); }, k++), 70);
        const [out] = await Promise.all([ui.ask({ type: 'casinoSlots', bet: bets.slots }), stack.lose()]);   // (the bet goes into the machine)
        lever.classList.remove('is-down');
        if (!still()) await wait(350);
        clearInterval(timer);
        if (out) {
            for (const [i, r] of reels.entries()) {        // the reels stop one after another
                r.classList.remove('is-spin');
                r.replaceChildren(reelSym(out.reels[i]));
                if (!still()) await wait(260);
            }
            setText(said, out.win ? `WIN ${num(out.win)}` : 'NO LUCK');
            said.classList.toggle('is-win', !!out.win);
            if (out.win) await payout.win(out.win);        // (the winnings drop in the tray, and come to the player)
        } else {
            reels.forEach((r) => r.classList.remove('is-spin'));
            setText(said, 'PULL');
        }
        await stack.set(bets.slots);
        spinning = false;
        ui.releaseWallet(hold);
    }

    return {
        el: h('section', { class: `screen casino casino--slots slot--${look}` },
            pxPicture(`${ART}/slot-${look}-front.png`, [], lights, ...reels, said, ...pays, ...betBtns, spin, lever, stack.el, payout.el)),
        onSync: () => {},
    };
}

// ------------------------------------------------------------------ the Wheel of Fortune
// Drawn as pixel art on a canvas, anew at each angle (it is turned pixel by pixel, never smoothed).
const WHEEL = 256;                                         // the canvas, in pixels
const SLICE = { 10: [0x2a, 0x24, 0x38], 25: [0x2f, 0x5f, 0xb8], 50: [0x2f, 0x8a, 0x4a], 100: [0xd8, 0x98, 0x1a], 250: [0xd0, 0x32, 0x3e] };
const PACK_LOOK = { materials: ['#8a6a44', '#e6ecf8'], materials_advanced: ['#a8323e', '#e6ecf8'], mutated_advanced: ['#a8323e', '#ffd24a'] };
// digits 5 x 7, read from the rim inwards
const DIGITS = {
    0: ['.###.', '#...#', '#..##', '#.#.#', '##..#', '#...#', '.###.'], 1: ['..#..', '.##..', '..#..', '..#..', '..#..', '..#..', '.###.'],
    2: ['.###.', '#...#', '....#', '...#.', '..#..', '.#...', '#####'], 5: ['#####', '#....', '####.', '....#', '....#', '#...#', '.###.'],
};
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const INK = [26, 16, 32];
const LABEL_W = 20;

/** A slice's label: rows of colours (null: nothing) LABEL_W wide, read from the rim inwards. Drawn 2 pixels to each of its own. */
function labelOf(prize) {
    const rows = [];
    const put = (y, x, c) => { if (x < 0 || x >= LABEL_W) return; while (rows.length <= y) rows.push(Array(LABEL_W).fill(null)); if (c !== INK || !rows[y][x]) rows[y][x] = c; };
    const big = (y, x, c) => { put(y * 2, x * 2, c); put(y * 2 + 1, x * 2, c); put(y * 2, x * 2 + 1, c); put(y * 2 + 1, x * 2 + 1, c); };
    if (prize.chips) {
        // big white digits, one under the other, a dark line round them
        const lit = [];
        [...String(prize.chips)].forEach((d, k) => DIGITS[d].forEach((row, y) => [...row].forEach((ch, x) => { if (ch === '#') lit.push([k * 8 + y + 1, x * 2 + 5]); })));
        const cells = lit.flatMap(([y, x]) => [[y * 2, x], [y * 2 + 1, x], [y * 2, x + 1], [y * 2 + 1, x + 1]]);
        for (const [y, x] of cells) for (const [oy, ox] of [[-1, 0], [1, 0], [0, -1], [0, 1], [1, 1], [2, 0], [2, 1]]) put(y + oy, x + ox, INK);
        for (const [y, x] of cells) put(y, x, [255, 255, 255]);
    } else {
        // a little pack: its body's colour, its crimps and emblem
        const [body, trim] = (PACK_LOOK[prize.pack] || ['#7a4fb0', '#e6ecf8']).map(rgb);
        const glyph = ['ooooooooo', 'owwwwwwwo', 'obbbbbbbo', 'obbbwbbbo', 'obbwwwbbo', 'obwwwwwbo', 'obbwwwbbo', 'obbbwbbbo', 'obbbbbbbo', 'owwwwwwwo', 'ooooooooo'];
        glyph.forEach((row, y) => [...row].forEach((ch, x) => big(y + 1, x + 0.5, ch === 'o' ? INK : ch === 'w' ? trim : body)));
    }
    return rows;
}

/** Returns paint(angle, lit, won): draws the wheel turned by `angle` degrees, its bulbs one way or the other, slice `won` lit up. */
function wheelPainter(canvas) {
    const slices = C().wheel.slices;
    const n = slices.length;
    const ctx = canvas.getContext('2d');
    const img = ctx.createImageData(WHEEL, WHEEL);
    const labels = slices.map(labelOf);
    const colours = slices.map((p) => (p.chips ? SLICE[p.chips] || SLICE[10] : [0xf3, 0xe3, 0xbf]));
    const c0 = WHEEL / 2;
    const RIM = 126;
    const FACE = 113;
    const HUB = 16;
    const GOLD = [0xff, 0xd2, 0x4a];
    const GOLD_L = [0xff, 0xf0, 0xa0];
    const GOLD_D = [0xb0, 0x7a, 0x1a];
    const BULBS = Array.from({ length: 24 }, (_, k) => [c0 + Math.sin((k * 15 * Math.PI) / 180) * (RIM - 6.5), c0 - Math.cos((k * 15 * Math.PI) / 180) * (RIM - 6.5)]);
    const PIN = ['ooooooooooo', 'owwwwwwwwwo', '.owwwrwwwo.', '.owwrrrwwo.', '..owwrwwo..', '..owwwwwo..', '...owwwo...', '...owwwo...', '....owo....', '....owo....', '.....o.....'];
    return (angle, lit, won = -1) => {
        const px = img.data;
        for (let y = 0; y < WHEEL; y++) {
            for (let x = 0; x < WHEEL; x++) {
                const dx = x + 0.5 - c0;
                const dy = y + 0.5 - c0;
                const r = Math.hypot(dx, dy);
                const i = (y * WHEEL + x) * 4;
                let col = null;
                if (r <= RIM) {
                    if (r > FACE + 1) col = r > RIM - 1.2 || r < FACE + 2 ? INK : dx + dy < -50 ? GOLD_L : dx + dy > 50 ? GOLD_D : GOLD;     // the rim
                    else if (r > FACE) col = INK;
                    else if (r < HUB) col = r > HUB - 1.5 ? INK : dx + dy < -6 ? GOLD_L : dx + dy > 6 ? GOLD_D : GOLD;                    // the hub
                    else {
                        const deg = ((((Math.atan2(dx, -dy) * 180) / Math.PI - angle) % 360) + 720) % 360;
                        const s = Math.floor(deg / (360 / n)) % n;
                        const off = deg - (s + 0.5) * (360 / n);                       // degrees from the slice's middle
                        const edge = (Math.abs(Math.abs(off) - 180 / n) * r * Math.PI) / 180;
                        col = colours[s];
                        if (s === won) col = col.map((v) => Math.min(255, v + 70));     // the slice it stopped on, lit
                        if (edge < 0.9) col = r > FACE - 6 ? GOLD : INK;                  // between two slices, a peg at the rim
                        else {
                            const lab = labels[s][Math.floor(FACE - 6 - r)];
                            const cx = Math.floor((r * off * Math.PI) / 180 + LABEL_W / 2);
                            if (lab && cx >= 0 && cx < LABEL_W && lab[cx]) col = lab[cx];
                            else if (r > FACE - 3 || r < HUB + 4) col = col.map((v) => v * 0.72);     // shade at its edges
                        }
                    }
                }
                if (col) { px[i] = col[0]; px[i + 1] = col[1]; px[i + 2] = col[2]; px[i + 3] = 255; } else px[i + 3] = 0;
            }
        }
        BULBS.forEach(([bx, by], k) => {                    // bulbs round the rim that take turns to shine
            const on = (k + lit) % 2 === 0;
            for (let oy = -2; oy <= 2; oy++) for (let ox = -2; ox <= 2; ox++) {
                if (Math.abs(ox) + Math.abs(oy) > 2 || (Math.abs(ox) === 2 && oy) || (Math.abs(oy) === 2 && ox)) continue;
                const i = ((Math.floor(by) + oy) * WHEEL + Math.floor(bx) + ox) * 4;
                const c = on ? (Math.abs(ox) + Math.abs(oy) > 1 ? [0xff, 0xd2, 0x4a] : ox || oy ? [0xff, 0xf0, 0xa0] : [0xff, 0xff, 0xff]) : [0x9a, 0x70, 0x30];
                px[i] = c[0]; px[i + 1] = c[1]; px[i + 2] = c[2]; px[i + 3] = 255;
            }
        });
        PIN.forEach((row, y) => [...row].forEach((ch, x) => {   // the pointer at the top: a white arrow with a red stone, 2 pixels to each of its own
            if (ch === '.') return;
            const c = ch === 'o' ? INK : ch === 'r' ? [0xe0, 0x28, 0x3a] : [0xff, 0xff, 0xff];
            for (const [oy, ox] of [[0, 0], [0, 1], [1, 0], [1, 1]]) {
                const i = ((y * 2 + oy) * WHEEL + (c0 - 11 + x * 2 + ox)) * 4;
                px[i] = c[0]; px[i + 1] = c[1]; px[i + 2] = c[2]; px[i + 3] = 255;
            }
        }));
        ctx.putImageData(img, 0, 0);
    };
}

// Pixels of its console (tools/art/casinotables.py wheel_console): the wheel's middle at (80, 80), 156 across.
const WHEEL_BET_X = [24, 46, 68];

export function wheelScreen(ui) {
    const W = C().wheel;
    const step = 360 / W.slices.length;
    const canvas = at(h('canvas', { class: 'wheel-px', width: WHEEL, height: WHEEL, role: 'img', 'aria-label': 'The Wheel of Fortune' }), 80, 80, 156, 156);
    const paint = wheelPainter(canvas);
    let angle = 0;
    let lit = 0;
    let won = -1;
    let spinning = false;
    paint(angle, lit);
    let shown = false;
    const blink = setInterval(() => {             // (stops by itself once the wheel has been on screen and is gone)
        if (!canvas.isConnected) { if (shown) clearInterval(blink); return; }
        shown = true;
        if (!spinning) { lit ^= 1; paint(angle, lit, won); }
    }, 450);
    const said = says(80, 192, 'ptext--led', 128);
    setText(said, 'SPIN THE WHEEL');
    const guest = !ui.cloud.user()?.verified;
    if (!W.times.includes(bets.wheel)) bets.wheel = 1;
    // bet once, twice or five times over: the button says what the spin costs
    const betBtns = W.times.map((k, i) => at(h('button', { type: 'button', class: 'pbet pbet--wheel', 'aria-label': `Spin for ${W.cost * k} chips: prizes times ${k}`,
        onClick: () => { if (!spinning) { bets.wheel = k; draw(); } } }, `${W.cost * k}`), WHEEL_BET_X[i], 212, 20, 20));
    const spinBtn = at(h('button', { type: 'button', class: 'phit', 'aria-label': 'Spin', onClick: () => spin(false) }), 100.5, 212.5, 34, 21);
    const freeBtn = at(h('button', { type: 'button', class: 'phit phit--dim', 'aria-label': 'Free spin', onClick: () => spin(true) }), 136, 212.5, 31, 21);
    const payout = chipStack(80, 176);

    /** Turns the wheel, five whole turns and more, to stop with slice `k` under the pointer. */
    const turnTo = (k) => new Promise((done) => {
        const from = angle;
        const to = from + 360 * 5 + ((((-(k * step + step / 2) - from) % 360) + 360) % 360);
        if (still()) { angle = to % 360; paint(angle, lit); done(); return; }
        const t0 = performance.now();
        const frame = (t) => {
            const f = Math.min(1, (t - t0) / 4200);
            angle = from + (to - from) * (1 - (1 - f) ** 3);
            paint(angle, Math.floor(t / 120) % 2);
            if (f < 1) requestAnimationFrame(frame);
            else { angle %= 360; done(); }
        };
        requestAnimationFrame(frame);
    });

    async function spin(free) {
        if (spinning) return;
        if (free && (guest || !freeSpin(ui.store.save, dateKey()))) {
            ui.toast(guest ? 'The free spin is for players with a confirmed email.' : 'Your free spin is used today. Come back tomorrow.');
            return;
        }
        if (!free && noChips(ui, W.cost * bets.wheel)) return;
        spinning = true;
        const hold = ui.holdWallet(ui.store.save.casino.chips - (free ? 0 : W.cost * bets.wheel));
        won = -1;
        draw();
        said.textContent = '…';
        said.classList.remove('is-win');
        const out = await ui.ask({ type: 'casinoWheel', ...(free ? { free: true } : { times: bets.wheel }) });
        if (out) {
            said.textContent = '';
            await turnTo(out.slice);
            won = out.slice;
            paint(angle, lit, won);
            const n = out.times || 1;
            setText(said, out.prize.chips ? `+${num(out.prize.chips * n)} CHIPS!` : `${n > 1 ? `${n} x ` : ''}${packName(out.prize.pack)}!`);
            said.classList.add('is-win');
            if (out.prize.chips) await payout.win(out.prize.chips * n);
        } else setText(said, 'SPIN THE WHEEL');
        spinning = false;
        ui.releaseWallet(hold);
        draw();
    }

    function draw() {
        betBtns.forEach((b, i) => { b.classList.toggle('is-on', W.times[i] === bets.wheel); b.setAttribute('aria-pressed', String(W.times[i] === bets.wheel)); b.disabled = spinning; });
        spinBtn.disabled = spinning;
        const hasFree = !guest && freeSpin(ui.store.save, dateKey());
        freeBtn.classList.toggle('is-off', !hasFree);
        freeBtn.disabled = spinning;
        freeBtn.title = tr(guest ? 'For players with a confirmed email' : hasFree ? 'One free spin a day' : 'Used today');
    }
    draw();
    const wrap = pxPicture(`${ART}/wheel-console.png`, [], payout.el, canvas, said, ...betBtns, spinBtn, freeBtn);
    wrap.firstChild.classList.add('ptable--rack');
    return {
        el: h('section', { class: 'screen casino casino--wheel' }, wrap),
        onSync: () => { if (!spinning) draw(); },
        unmount: () => clearInterval(blink),
    };
}

// ------------------------------------------------------------------ the shell game
// Pixels of its picture (tools/art/casinotables.py shell_table): where the cups stand, the bet, the button.
const CUP_X = [40, 80, 120];
const CUP_Y = 104;

export function shellScreen(ui) {
    const look = DEALERS[ui.route[0]] || 'red';
    let slotOf = [0, 1, 2];                         // where each cup stands now
    const cups = [0, 1, 2].map((i) => at(h('button', { type: 'button', class: 'pcup', 'aria-label': `Cup ${i + 1}`, disabled: true, onClick: () => pick(i) },
        pix(`${ART}/table-cup.png`, '', 'pcup-img')), CUP_X[i], CUP_Y - 8, 24, 22));
    const gem = at(pix(`${ART}/table-gem.png`, '', 'pgem'), CUP_X[1], CUP_Y - 2, 14, 11);
    gem.hidden = true;
    const said = says(80, 126);
    setText(said, 'Bet, then shuffle');
    const stack = chipStack(50, 163);
    const betBtn = at(h('button', { type: 'button', class: 'phit phit--ring', 'aria-label': 'Change the bet' }), 50, 160, 36, 26);
    const shuffleBtn = at(h('button', { type: 'button', class: 'phit', 'aria-label': 'Shuffle' }), 110, 160, 54, 18);
    const betN = says(50, 179, 'ptext--small', 30);
    let stage = 'bet';                              // bet -> shuffling -> pick -> asking -> shown
    const showBet = () => { betN.textContent = `${keptBet(ui, 'shell')}`; return stack.set(bets.shell); };
    showBet();
    const betting = () => stage === 'bet' || stage === 'shown';
    // a chip from the rack onto the bet; a press on the bet takes it all back
    const rack = chipRack(ui, (v) => { if (betting() && addChip(ui, 'shell', v)) { betN.textContent = `${bets.shell}`; stack.add(v); } },
        () => ui.store.save.casino.chips - (betting() ? bets.shell : 0));
    betBtn.addEventListener('click', () => { if (betting() && bets.shell) { bets.shell = 0; betN.textContent = '0'; stack.back(); rack.refresh(); } });
    const off = () => { if (betting() && bets.shell) { stack.off(chipOff('shell')); betN.textContent = `${bets.shell}`; rack.refresh(); } };
    shuffleBtn.addEventListener('click', () => shuffle());

    const place = (cup, slot) => { cups[cup].style.setProperty('--x', CUP_X[slot]); };
    async function shuffle() {
        if (!betting() || tooSmall(ui, 'shell') || noChips(ui, bets.shell)) return;
        if (stage === 'shown') {                    // (the last round's cups come down first)
            cups.forEach((c) => c.classList.remove('is-up', 'is-mine'));
            gem.hidden = true;
            if (!still()) await wait(300);
            if (stage !== 'shown') return;
        }
        stage = 'shuffling';
        shuffleBtn.disabled = true;
        rack.enable(false);
        setText(said, 'Watch the cups…');
        said.classList.remove('is-win');
        // the dealer swaps two cups at a time, any two, eight times: every cup moves
        const pairs = [[0, 2], [0, 1], [1, 2], [0, 2], [1, 2], [0, 1], [0, 2], [1, 2]];
        for (const [a, b] of pairs) {
            const ca = slotOf.indexOf(a);
            const cb = slotOf.indexOf(b);
            slotOf[ca] = b;
            slotOf[cb] = a;
            const far = Math.abs(a - b) > 1;
            const ms = still() ? 0 : far ? 320 : 250;
            // one goes round behind (up the felt, under the other), the other round in front
            cups[ca].style.zIndex = 2;
            cups[cb].style.zIndex = 3;
            for (const c of [cups[ca], cups[cb]]) c.style.transitionDuration = `${ms}ms`;
            place(ca, b);
            place(cb, a);
            if (ms) {
                cups[ca].animate([{ translate: '0 0' }, { translate: `0 ${far ? -45 : -28}%` }, { translate: '0 0' }], { duration: ms, easing: 'ease-in-out' });
                cups[cb].animate([{ translate: '0 0' }, { translate: `0 ${far ? 45 : 28}%` }, { translate: '0 0' }], { duration: ms, easing: 'ease-in-out' });
                await wait(ms + 30);
            }
        }
        stage = 'pick';
        setText(said, 'Where is the gem?');
        cups.forEach((c) => { c.disabled = false; });
    }

    async function pick(cup) {
        if (stage !== 'pick') return;
        stage = 'asking';
        cups.forEach((c) => { c.disabled = true; });
        const slot = slotOf[cup];
        const out = await ui.ask({ type: 'casinoShell', bet: bets.shell, cup: slot });
        if (out) {
            cups[cup].classList.add('is-mine', 'is-up');
            gem.style.setProperty('--x', CUP_X[out.gem]);
            gem.hidden = false;
            if (!still()) await wait(450);
            cups[slotOf.indexOf(out.gem)].classList.add('is-up');
            setText(said, out.win ? `+${num(out.win)} chips!` : 'Not there.');
            said.classList.toggle('is-win', !!out.win);
            await (out.win ? stack.win(out.win) : stack.lose());
            await showBet();                        // (the next bet, ready on the felt)
            rack.refresh();
        } else setText(said, 'Bet, then shuffle');
        stage = 'shown';
        shuffleBtn.disabled = false;
        rack.enable(true);
    }

    return { el: offWithRightClick(h('section', { class: 'screen casino casino--shell' }, pxTable('shell', look, gem, ...cups, stack.el, betN, said, betBtn, shuffleBtn, ...rack.els)), betBtn, off), onSync: () => rack.refresh() };
}

// ------------------------------------------------------------------ the coin flip
// Pixels of its picture (tools/art/casinotables.py coin_table).
const COIN_AT = [80, 92];
const SPIN = { heads: 0, tails: 6, frames: 12 };

export function flipScreen(ui) {
    const F = C().flip;
    const look = DEALERS[ui.route[0]] || 'purple';
    const coin = at(h('div', { class: 'pcoin', role: 'img', 'aria-label': 'The coin' }), ...COIN_AT, 26, 26);
    const shadow = at(h('i', { class: 'pcoin-shadow' }), COIN_AT[0], COIN_AT[1] + 12, 24, 6);
    const frame = (k) => coin.style.setProperty('--f', ((k % SPIN.frames) + SPIN.frames) % SPIN.frames);
    frame(SPIN.heads);
    const said = says(80, 113);
    const calls = ['heads', 'tails'].map((side, i) => at(h('button', { type: 'button', class: 'phit phit--oval', 'aria-label': `Call ${side}`, onClick: () => flip(side) }), i ? 116 : 44, 134, 54, 28));
    const doubles = [44, 116].map((x) => says(x, 127, 'ptext--small ptext--gold', 50));
    const stack = chipStack(34, 170);
    const betBtn = at(h('button', { type: 'button', class: 'phit phit--ring', 'aria-label': 'Change the bet' }), 34, 168, 30, 20);
    const betN = says(34, 182, 'ptext--small', 30);
    const potStack = chipStack(84, 177);
    const potN = says(116, 169, 'ptext--pot', 44);
    const steps = at(h('span', { class: 'psteps', 'aria-hidden': 'true' }), 116, 177, 40, 4);
    const takeBtn = at(h('button', { type: 'button', class: 'phit phit--box phit--flip', 'aria-label': 'Take the pot', onClick: () => take() }), 100.5, 172.5, 81, 21);
    let flipping = false;
    const sideName = (side) => (side === 'heads' ? 'Heads' : 'Tails');

    /** Tosses the coin: up, turning over and over, and down on `side`. */
    async function toss(side) {
        if (still()) { frame(SPIN[side]); return; }
        const turns = 3 * SPIN.frames + SPIN[side];               // three whole turns, then to its side
        const ms = 1100;
        const t0 = performance.now();
        coin.animate([{ translate: '0 0' }, { translate: '0 -260%', offset: .45 }, { translate: '0 0' }], { duration: ms, easing: 'cubic-bezier(.3, .6, .4, 1)' });
        shadow.animate([{ scale: '1' }, { scale: '.45', opacity: .4, offset: .45 }, { scale: '1' }], { duration: ms });
        await new Promise((done) => {
            const tick = (t) => {
                const f = Math.min(1, (t - t0) / ms);
                frame(Math.round(turns * (1 - (1 - f) ** 2)));
                if (f < 1) requestAnimationFrame(tick);
                else done();
            };
            requestAnimationFrame(tick);
        });
        coin.animate([{ translate: '0 0' }, { translate: '0 -18%' }, { translate: '0 0' }], { duration: 180 });   // a little bounce
    }

    async function flip(call) {
        const again = !!ui.store.save.casino.flip;
        if (flipping || (!again && (tooSmall(ui, 'flip') || noChips(ui, bets.flip)))) return;
        flipping = true;
        draw();
        said.classList.remove('is-win');
        said.textContent = '';
        const out = await ui.ask({ type: 'casinoFlip', call, ...(again ? { again: true } : { bet: bets.flip }) });
        if (out) {
            await toss(out.side);
            if (!out.won) {
                setText(said, `${sideName(out.side)}. Lost ${num(out.lost)}.`);
                await (again ? potStack.lose() : stack.lose());
            } else {
                setText(said, out.took ? `${sideName(out.side)}! +${num(out.took)} chips!` : `${sideName(out.side)}! Pot ${num(out.pot)}`);
                said.classList.add('is-win');
                if (!again) await stack.lose();                    // (the bet goes into the pot…)
                if (out.took) await potStack.win(out.took);        // (…paid, and all of it to the player)
                else { await potStack.set(out.pot); drawn = `${out.pot}|`; }
            }
        }
        flipping = false;
        if (!ui.store.save.casino.flip) { drawn = ''; keptBet(ui, 'flip'); }   // (the round is over, its chips gone: the next bet stacked anew)
        draw();
    }
    async function take() {
        if (flipping || !ui.store.save.casino.flip) return;
        flipping = true;
        const out = await ui.ask({ type: 'casinoFlip', take: true });
        if (out) { setText(said, `+${num(out.took)} chips!`); said.classList.add('is-win'); await potStack.win(0); }
        flipping = false;
        drawn = '';                                   // (the chips moved away: stacked anew)
        draw();
    }

    let drawn = '';
    function draw() {
        const p = ui.store.save.casino.flip;
        calls.forEach((b) => { b.disabled = flipping; });
        doubles.forEach((d) => { d.textContent = p ? `x2 · ${num(Math.floor(p.pot * F.pays + 1e-9))}` : ''; });
        setText(potN, p ? `TAKE ${num(p.pot)}` : '');
        steps.replaceChildren(...Array.from({ length: F.most }, (_, i) => h('i', { class: p && i < p.n ? 'is-on' : '' })));
        takeBtn.hidden = !p;
        takeBtn.disabled = flipping;
        betBtn.disabled = flipping || !!p;
        betN.textContent = p ? '' : `${bets.flip}`;
        rack.enable(!flipping && !p);
        rack.refresh();
        // (the stacks are put back only when what they show changed: not while chips are moving)
        const want = `${p ? p.pot : ''}|${p ? '' : bets.flip}`;
        if (!flipping && want !== drawn) {
            drawn = want;
            if (p) { stack.clear(); potStack.set(p.pot); } else { potStack.clear(); stack.set(bets.flip); }
        }
        if (!said.textContent) setText(said, p ? 'Take the pot, or call again' : 'Bet, then call a side');
    }
    // a chip from the rack onto the bet; a press on the bet takes it all back
    const rack = chipRack(ui, (v) => {
        if (flipping || ui.store.save.casino.flip || !addChip(ui, 'flip', v)) return;
        drawn = `|${bets.flip}`;                            // (this chip is put on by hand: the stack is not stacked anew)
        stack.add(v);
        draw();
    }, () => ui.store.save.casino.chips - (ui.store.save.casino.flip || flipping ? 0 : bets.flip));
    betBtn.addEventListener('click', () => {
        if (flipping || ui.store.save.casino.flip || !bets.flip) return;
        bets.flip = 0;
        drawn = '|0';
        stack.back();
        draw();
    });
    const off = () => {
        if (flipping || ui.store.save.casino.flip || !bets.flip) return;
        const v = chipOff('flip');
        drawn = `|${bets.flip}`;
        stack.off(v);
        draw();
    };
    keptBet(ui, 'flip');
    draw();

    return { el: offWithRightClick(h('section', { class: 'screen casino casino--flip' }, pxTable('coin', look, shadow, coin, said, ...calls, ...doubles, stack.el, betN, betBtn, potStack.el, potN, steps, takeBtn, ...rack.els)), betBtn, off),
        onSync: () => { if (!flipping) draw(); } };
}

/** What the casino's places say, under their names (`verified`: a confirmed email, which the free spin wants). */
export function casinoInfo(save, verified = true) {
    const c = save.casino;
    const bet = (game) => ({ status: `Bet ${C()[game].bet[0]} to ${C()[game].bet[1]}` });
    return {
        casino: { status: 'Go in' },
        cashier: { status: `${num(c.chips)} chips` },
        ...Object.fromEntries(Object.keys(MACHINES).map((id) => [id, bet('slots')])),
        wheel: { status: verified && freeSpin(save, dateKey()) ? 'A free spin today' : `A spin: ${C().wheel.cost} chips` },
        ...Object.fromEntries(Object.keys(DEALERS).map((id) => [id, id.startsWith('shell') ? bet('shell')
            : c.flip ? { status: `Pot ${num(c.flip.pot)} on the table` } : bet('flip')])),
        stairs: { status: 'Up to the tables' },
        downstairs: { status: 'Down to the cashier' },
    };
}
