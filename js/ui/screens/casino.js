// The casino's ground floor (js/game/casino.js): the cashier, the slot machines, the Wheel of Fortune,
// the shell game and the coin flip. A game's result comes from the server (ui.ask), so the screens
// play their animation once it has answered, and keep themselves up to date in place (onSync) so that
// an answer from the server meanwhile does not cut an animation short.
import { T } from '../../data/tuning.js';
import { canBuy, freeSpin } from '../../game/casino.js';
import { dateKey } from '../platform.js';
import { h, button, icon, pix, num, wait } from '../dom.js';
import { packImg, packName } from './packs.js';

const C = () => T.casino;
const BETS = { flip: [2, 5, 10, 25], slots: [1, 2, 5, 10], shell: [1, 5, 10, 25] };
const bets = { flip: 5, slots: 1, shell: 5 };              // the bet last chosen at each game, while the page is open
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const chipsOf = (n) => [icon('chip', 'chips'), ` ${num(n)}`];
const SYMBOL_ICON = { star: 'star', pack: 'pack', fish: 'fish', fire: 'el-fire-lg', water: 'el-water-lg', earth: 'el-earth-lg', air: 'el-air-lg' };
const symbol = (sym) => icon(SYMBOL_ICON[sym], sym, 'reel-sym');

/** The chips and coins held, at the top of every game: brought up to date in place. */
function purse(ui) {
    const chips = h('b', null);
    const coins = h('b', null);
    const el = h('div', { class: 'casino-purse', role: 'status' },
        h('span', null, icon('chip', ''), ' Chips ', chips), h('span', null, icon('coin', ''), ' Coins ', coins));
    const update = () => {
        chips.textContent = num(ui.store.save.casino.chips);
        coins.textContent = num(ui.store.save.coins);
    };
    update();
    return { el, update };
}

/** The row of bets to pick from (the one chosen is lit). */
function betRow(game, onPick = () => {}) {
    const row = h('div', { class: 'casino-bets', role: 'radiogroup', 'aria-label': 'Bet' });
    const draw = () => row.replaceChildren(...BETS[game].map((v) => h('button', {
        type: 'button', role: 'radio', 'aria-checked': String(bets[game] === v), class: `casino-bet ${bets[game] === v ? 'is-on' : ''}`.trim(),
        onClick: () => { bets[game] = v; draw(); onPick(v); },
    }, icon('chip', ''), h('span', null, num(v)))));
    draw();
    return row;
}

/** A game's screen: its purse on top, and onSync that only brings the purse up to date. */
const gameScreen = (ui, cls, top, ...kids) => {
    const bag = purse(ui);
    return { el: h('section', { class: `screen casino ${cls}` }, bag.el, top, ...kids), onSync: bag.update, bag };
};

// ------------------------------------------------------------------ the cashier
export function cashierScreen(ui) {
    const s = ui.store.save;
    const left = canBuy(s, dateKey());
    const price = C().chipCoins;
    const buy = (n) => { if (ui.act({ type: 'casinoBuy', n })) ui.toast(`+${num(n)} chips`); };
    const cash = (n) => { const r = ui.act({ type: 'casinoCash', ...(n ? { n } : {}) }); if (r) ui.toast(`+${num(r.result.coins)} coins`); };
    const buyBtn = (n) => button([icon('chip', ''), ` ${num(n)} · `, icon('coin', ''), ` ${num(n * price)}`], () => buy(n), { cls: 'btn--go', disabled: n > left || s.coins < n * price });
    const cashBtn = (n) => button([icon('chip', ''), ` ${num(n)} = `, icon('coin', ''), ` ${num(n * price)}`], () => cash(n), { disabled: s.casino.chips < n });
    return {
        el: h('section', { class: 'screen casino casino--cashier' },
            purse(ui).el,
            h('div', { class: 'casino-rate', 'aria-label': `1 chip is ${price} coins, both ways` },
                h('span', null, icon('chip', ''), ' 1'), h('b', null, '='), h('span', null, icon('coin', ''), ` ${price}`), h('small', null, 'both ways')),
            h('div', { class: 'panel' },
                h('p', { class: 'head' }, 'Buy chips'),
                h('div', { class: 'casino-meter', style: { '--f': `${((C().buyCap - left) / C().buyCap) * 100}%` } },
                    h('span', null, `${num(C().buyCap - left)} / ${num(C().buyCap)} today`)),
                h('div', { class: 'row row--wrap' }, [10, 50, 100, 500].map(buyBtn))),
            h('div', { class: 'panel' },
                h('p', { class: 'head' }, 'Cash in'),
                h('div', { class: 'row row--wrap' }, [10, 100].map(cashBtn),
                    button(['All · ', icon('coin', ''), ` ${num(s.casino.chips * price)}`], () => cash(null), { cls: 'btn--go', disabled: !s.casino.chips })))),
    };
}

// ------------------------------------------------------------------ the slot machines
export function slotsScreen(ui) {
    const S = C().slots;
    const SYMS = Object.keys(S.weight);
    const reels = [0, 1, 2].map((i) => h('div', { class: 'reel' }, symbol(SYMS[(i * 3 + 3) % SYMS.length])));
    const said = h('p', { class: 'casino-said', role: 'status' }, 'Pull!');
    let spinning = false;
    const pull = button('Pull', () => go(), { cls: 'btn--go btn--big' });

    async function go() {
        if (spinning) return;
        if (ui.store.save.casino.chips < bets.slots) { ui.toast('Buy chips at the cashier.'); return; }
        spinning = true;
        pull.disabled = true;
        said.textContent = '…';
        let k = 0;
        const timer = still() ? null : setInterval(() => reels.forEach((r, i) => { r.replaceChildren(symbol(SYMS[(k + i * 2) % SYMS.length])); r.classList.add('is-spin'); }, k++), 70);
        const out = await ui.ask({ type: 'casinoSlots', bet: bets.slots });
        if (!still()) await wait(450);
        clearInterval(timer);
        if (out) {
            for (const [i, r] of reels.entries()) {        // the reels stop one after another
                r.classList.remove('is-spin');
                r.replaceChildren(symbol(out.reels[i]));
                if (!still()) await wait(260);
            }
            said.textContent = out.win ? `+${num(out.win)} chips!` : 'No luck.';
            said.classList.toggle('is-win', !!out.win);
        } else {
            reels.forEach((r) => r.classList.remove('is-spin'));
            said.textContent = 'Pull!';
        }
        screen.bag.update();
        spinning = false;
        pull.disabled = false;
    }

    // what pays, drawn: the symbols and what they pay times the bet
    const line = (syms, times) => h('div', { class: 'pay-line' }, h('span', { class: 'pay-syms' }, syms.map((x) => (x ? symbol(x) : h('i', { class: 'pay-any' }, '?')))), h('b', null, `×${times}`));
    const pays = h('div', { class: 'panel pay-table', 'aria-label': 'What pays' },
        line(['star', 'star', 'star'], S.three.star), line(['pack', 'pack', 'pack'], S.three.pack), line(['fish', 'fish', 'fish'], S.three.fish),
        line(['fire', 'fire', 'fire'], S.element), line(['star', 'star', null], S.stars[2]), line(['water', 'water', null], S.pair), line(['star', null, null], S.stars[1]),
        h('p', { class: 'pay-note' }, 'Any element pays the same.'));
    const screen = gameScreen(ui, 'casino--slots', h('div', { class: 'slot-machine' },
        h('div', { class: 'slot-lights', 'aria-hidden': 'true' }),
        h('div', { class: 'slot-window' }, reels),
        said), h('div', { class: 'casino-play' }, betRow('slots'), pull), pays);
    return screen;
}

// ------------------------------------------------------------------ the Wheel of Fortune
const SLICE_COLOUR = { 10: '#4a2450', 25: '#2f5fa8', 50: '#2f7a4a', 100: '#c8901a', 250: '#c8323e' };
const sliceText = (p) => (p.chips ? `${num(p.chips)} chips` : packName(p.pack));

export function wheelScreen(ui) {
    const W = C().wheel;
    const n = W.slices.length;
    const step = 360 / n;
    const stops = W.slices.map((p, i) => `${p.chips ? SLICE_COLOUR[p.chips] || '#4a2450' : '#f3e3bf'} ${i * step}deg ${(i + 1) * step}deg`).join(', ');
    const face = h('div', { class: 'wheel-face', style: { background: `conic-gradient(${stops})` } },
        W.slices.map((p, i) => h('span', { class: `wheel-label ${p.pack ? 'is-pack' : ''}`.trim(), style: { '--a': `${i * step + step / 2}deg` } },
            p.chips ? h('b', null, num(p.chips)) : packImg(p.pack, 'wheel-pack'))));
    let turned = 0;
    const said = h('p', { class: 'casino-said', role: 'status' }, 'Spin!');
    let spinning = false;
    const guest = !ui.cloud.user()?.email;

    async function spin(free) {
        if (spinning) return;
        if (!free && ui.store.save.casino.chips < W.cost) { ui.toast(`A spin costs ${W.cost} chips. Buy chips at the cashier.`); return; }
        spinning = true;
        draw();
        said.textContent = '…';
        const out = await ui.ask({ type: 'casinoWheel', ...(free ? { free: true } : {}) });
        if (out) {
            const centre = out.slice * step + step / 2;
            const from = turned - 360 * 5;
            turned = from - ((((from + centre) % 360) + 360) % 360);
            face.style.transform = `rotate(${turned}deg)`;
            if (!still()) await wait(3600);
            said.textContent = out.prize.chips ? `+${num(out.prize.chips)} chips!` : `${packName(out.prize.pack)}! It is in the chest.`;
            said.classList.add('is-win');
        } else said.textContent = 'Spin!';
        spinning = false;
        screen.bag.update();
        draw();
    }

    const buttons = h('div', { class: 'row row--wrap row--center' });
    const draw = () => {
        const s = ui.store.save;
        const hasFree = freeSpin(s, dateKey());
        buttons.replaceChildren(
            button(['Spin · ', ...chipsOf(W.cost)], () => spin(false), { cls: 'btn--go btn--big', disabled: spinning }),
            hasFree ? button('Free spin', () => spin(true), { cls: 'btn--big', disabled: spinning || guest, title: guest ? 'For players with a confirmed email' : null }) : null,
        );
    };
    draw();
    // the prizes, each with how many slices it has of the 24
    const count = {};
    for (const p of W.slices) count[sliceText(p)] = (count[sliceText(p)] || 0) + 1;
    const prizes = h('div', { class: 'panel wheel-odds', 'aria-label': 'Prizes' }, Object.entries(count).map(([text, k]) => {
        const p = W.slices.find((x) => sliceText(x) === text);
        return h('div', { class: 'wheel-odd' }, p.chips ? h('i', { class: 'wheel-dot', style: { background: SLICE_COLOUR[p.chips] } }) : packImg(p.pack, 'wheel-pack'), h('span', null, text), h('b', null, `${k}/${n}`));
    }), h('p', { class: 'pay-note' }, guest ? 'One free spin a day once your email is confirmed (Settings).' : 'One free spin a day.'));
    const screen = gameScreen(ui, 'casino--wheel', h('div', { class: 'wheel' }, h('i', { class: 'wheel-pin', 'aria-hidden': 'true' }), face), said, buttons, prizes);
    screen.onSync = () => { screen.bag.update(); if (!spinning) draw(); };
    return screen;
}

// ------------------------------------------------------------------ the shell game
export function shellScreen(ui) {
    const S = C().shell;
    const cups = [0, 1, 2].map((i) => h('button', { type: 'button', class: 'shell-cup', 'aria-label': `Cup ${i + 1}`, disabled: true, onClick: () => pick(i) },
        pix('assets/casino/game-gem.png', '', 'shell-gem'), pix('assets/casino/game-cup.png', '', 'shell-cup-img')));
    const said = h('p', { class: 'casino-said', role: 'status' }, 'Bet, then watch the cups.');
    let stage = 'bet';                 // bet -> shuffling -> pick -> asking -> shown
    const play = button(['Play · ', ...chipsOf(bets.shell)], () => shuffle(), { cls: 'btn--go btn--big' });
    const betBar = betRow('shell', (v) => { play.replaceChildren('Play · ', ...chipsOf(v)); });

    async function shuffle() {
        if (stage === 'shuffling' || stage === 'asking') return;
        if (ui.store.save.casino.chips < bets.shell) { ui.toast('Buy chips at the cashier.'); return; }
        stage = 'shuffling';
        play.disabled = true;
        cups.forEach((c) => c.classList.remove('is-up', 'has-gem', 'is-mine'));
        said.textContent = 'The dealer hides the gem and moves the cups…';
        const row = cups[0].parentNode;
        row.classList.add('is-shuffling');
        if (!still()) await wait(1500);
        row.classList.remove('is-shuffling');
        stage = 'pick';
        said.textContent = 'Where is the gem?';
        cups.forEach((c) => { c.disabled = false; });
        cups[1].focus();
    }

    async function pick(i) {
        if (stage !== 'pick') return;
        stage = 'asking';
        cups.forEach((c) => { c.disabled = true; });
        const out = await ui.ask({ type: 'casinoShell', bet: bets.shell, cup: i });
        if (out) {
            cups[i].classList.add('is-mine', 'is-up');
            cups[out.gem].classList.add('has-gem');
            if (!still()) await wait(500);
            cups[out.gem].classList.add('is-up');
            said.textContent = out.win ? `+${num(out.win)} chips!` : 'Not there.';
            said.classList.toggle('is-win', !!out.win);
        } else said.textContent = 'Bet, then watch the cups.';
        stage = 'shown';
        play.disabled = false;
        screen.bag.update();
    }

    const screen = gameScreen(ui, 'casino--shell',
        h('div', { class: 'shell-table' }, h('div', { class: 'shell-cups' }, cups)), said,
        h('div', { class: 'casino-play' }, betBar, play),
        h('div', { class: 'panel pay-table' }, h('div', { class: 'pay-line' }, h('span', { class: 'pay-syms' }, pix('assets/casino/game-gem.png', 'gem', 'pay-gem')), h('b', null, `×${S.pays}`)),
            h('p', { class: 'pay-note' }, 'The gem is hidden before the cups move: there is nothing to follow, only luck. 1 in 3.')));
    return screen;
}

// ------------------------------------------------------------------ the coin flip
export function flipScreen(ui) {
    const F = C().flip;
    const coin = h('div', { class: 'flip-coin' }, pix('assets/casino/game-heads.png', 'Heads', 'flip-face'));
    const said = h('p', { class: 'casino-said', role: 'status' });
    const controls = h('div', { class: 'casino-play' });
    let flipping = false;

    async function flip(call, again) {
        if (flipping) return;
        if (!again && ui.store.save.casino.chips < bets.flip) { ui.toast('Buy chips at the cashier.'); return; }
        flipping = true;
        draw();
        coin.classList.remove('is-flip');
        void coin.offsetWidth;
        if (!still()) coin.classList.add('is-flip');
        const [out] = await Promise.all([ui.ask({ type: 'casinoFlip', call, ...(again ? { again: true } : { bet: bets.flip }) }), still() ? null : wait(900)]);
        coin.classList.remove('is-flip');
        if (out) {
            coin.replaceChildren(pix(`assets/casino/game-${out.side}.png`, out.side === 'heads' ? 'Heads' : 'Tails', 'flip-face'));
            said.textContent = !out.won ? `${out.side === 'heads' ? 'Heads' : 'Tails'}. Lost ${num(out.lost)}.` : out.took ? `${out.side === 'heads' ? 'Heads' : 'Tails'}! +${num(out.took)} chips!` : `${out.side === 'heads' ? 'Heads' : 'Tails'}! The pot is ${num(out.pot)}.`;
            said.classList.toggle('is-win', !!out.won);
        }
        flipping = false;
        screen.bag.update();
        draw();
    }
    async function take() {
        const out = await ui.ask({ type: 'casinoFlip', take: true });
        if (out) { said.textContent = `+${num(out.took)} chips!`; said.classList.add('is-win'); }
        screen.bag.update();
        draw();
    }

    const calls = (again) => h('div', { class: 'row row--center' },
        button(['Heads'], () => flip('heads', again), { cls: 'btn--go', disabled: flipping }),
        button(['Tails'], () => flip('tails', again), { cls: 'btn--go', disabled: flipping }));
    function draw() {
        const pot = ui.store.save.casino.flip;
        if (pot) {
            controls.replaceChildren(
                h('div', { class: 'flip-pot' }, h('span', null, 'Pot'), h('b', null, ...chipsOf(pot.pot)),
                    h('span', { class: 'flip-steps', 'aria-label': `flip ${pot.n} of ${F.most}` }, Array.from({ length: F.most }, (_, i) => h('i', { class: i < pot.n ? 'is-on' : '' })))),
                h('div', { class: 'row row--center' }, button(['Take ', ...chipsOf(pot.pot)], () => take(), { cls: 'btn--big', disabled: flipping })),
                h('p', { class: 'pay-note' }, `Or flip it all again for ${num(Math.floor(pot.pot * F.pays + 1e-9))}:`), calls(true));
        } else controls.replaceChildren(betRow('flip'), calls(false));
    }
    draw();
    if (!said.textContent) said.textContent = ui.store.save.casino.flip ? 'Your pot is still on the table.' : 'Call it!';
    const screen = gameScreen(ui, 'casino--flip', h('div', { class: 'flip-table' }, coin), said, controls,
        h('div', { class: 'panel pay-table' }, h('div', { class: 'pay-line' }, h('span', { class: 'pay-syms' }, pix('assets/casino/game-heads.png', 'heads', 'pay-gem'), ' / ', pix('assets/casino/game-tails.png', 'tails', 'pay-gem')), h('b', null, `×${F.pays}`)),
            h('p', { class: 'pay-note' }, `A win can be flipped again, double or nothing, ${F.most} flips at most.`)));
    screen.onSync = () => { screen.bag.update(); if (!flipping) draw(); };
    return screen;
}

/** What the casino's places say, under their names. */
export function casinoInfo(save) {
    const c = save.casino;
    return {
        casino: { status: 'Go in' },
        cashier: { status: `${num(c.chips)} chips` },
        slots: { status: `Bet ${BETS.slots[0]} to ${BETS.slots.at(-1)}` },
        wheel: { status: freeSpin(save, dateKey()) ? 'A free spin today' : `A spin: ${C().wheel.cost} chips` },
        shell: { status: `Bet ${BETS.shell[0]} to ${BETS.shell.at(-1)}` },
        coinflip: { status: c.flip ? `Pot ${num(c.flip.pot)} on the table` : `Bet ${BETS.flip[0]} to ${BETS.flip.at(-1)}` },
        stairs: { status: 'Upper floor: coming soon' },
    };
}
