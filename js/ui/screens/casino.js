// The casino's ground floor (js/game/casino.js): the cashier, the slot machines, the Wheel of Fortune,
// the shell game and the coin flip. Each game is its own table, drawn full size: green felt with its
// lines and words printed on it, a rack of chips to bet from, and only the chips held over it.
//
// A game's result comes from the server (ui.ask), so the screens play their animation once it has
// answered, and keep themselves up to date in place (onSync) so that an answer from the server
// meanwhile does not cut an animation short.
import { T } from '../../data/tuning.js';
import { canBuy, freeSpin } from '../../game/casino.js';
import { dateKey } from '../platform.js';
import { h, button, icon, pix, num, wait } from '../dom.js';
import { packName } from './packs.js';

const C = () => T.casino;
const BETS = { flip: [2, 5, 10, 25], slots: [1, 2, 5, 10], shell: [1, 5, 10, 25] };
const bets = { flip: 5, slots: 1, shell: 5 };              // the bet last chosen at each game, while the page is open
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const SYMBOL_ICON = { star: 'star', pack: 'pack', fish: 'fish', fire: 'el-fire-lg', water: 'el-water-lg', earth: 'el-earth-lg', air: 'el-air-lg' };
const symbol = (sym) => icon(SYMBOL_ICON[sym], sym, 'reel-sym');
/** The four slot machines of the room (place ids): one game, each its own colour. */
export const MACHINES = { slots_purple: 'purple', slots: 'red', slots_blue: 'blue', slots_gold: 'gold' };

/** A chip of `value`, as it lies on the felt (its colour by its value, as in any casino). */
const chip = (value, cls = '') => h('span', { class: `chip-tok chip-tok--${value} ${cls}`.trim(), 'aria-hidden': 'true' }, h('b', null, num(value)));

/** The chips held: the only thing over a table. Brought up to date in place. */
function purse(ui) {
    const n = h('b', null);
    const el = h('div', { class: 'casino-top', role: 'status' }, icon('chip', 'Chips'), n);
    const update = () => { n.textContent = num(ui.store.save.casino.chips); };
    update();
    return { el, update };
}

/** The rack of chips on the felt's edge: a press picks the bet. */
function rack(game, onPick = () => {}) {
    const el = h('div', { class: 'chip-rack', role: 'radiogroup', 'aria-label': 'Bet' });
    const draw = () => el.replaceChildren(...BETS[game].map((v) => h('button', {
        type: 'button', role: 'radio', 'aria-checked': String(bets[game] === v), 'aria-label': `Bet ${v}`, class: `chip-pick ${bets[game] === v ? 'is-on' : ''}`.trim(),
        onClick: () => { bets[game] = v; draw(); onPick(v); },
    }, chip(v))));
    draw();
    return el;
}

/** A game's screen: the chips held on top, the table under it; onSync only brings the chips up to date. */
function table(ui, cls, ...felt) {
    const bag = purse(ui);
    return { el: h('section', { class: `screen casino ${cls}` }, bag.el, ...felt), onSync: bag.update, bag };
}

const noChips = (ui, n) => {
    if (ui.store.save.casino.chips >= n) return false;
    ui.toast('Not enough chips: the cashier sells them.');
    return true;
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
            h('div', { class: 'cash-counter' },
                h('div', { class: 'casino-rate', 'aria-label': `1 chip is ${price} coins, both ways` },
                    h('span', null, icon('chip', ''), ' 1'), h('b', null, '='), h('span', null, icon('coin', ''), ` ${price}`), h('small', null, 'both ways')),
                h('div', { class: 'cash-part' },
                    h('p', { class: 'head' }, 'Buy chips'),
                    h('div', { class: 'casino-meter', style: { '--f': `${((C().buyCap - left) / C().buyCap) * 100}%` } },
                        h('span', null, `${num(C().buyCap - left)} / ${num(C().buyCap)} today`)),
                    h('div', { class: 'row row--wrap' }, [10, 50, 100, 500].map(buyBtn))),
                h('div', { class: 'cash-part' },
                    h('p', { class: 'head' }, 'Cash in'),
                    h('div', { class: 'row row--wrap' }, [10, 100].map(cashBtn),
                        button(['All · ', icon('coin', ''), ` ${num(s.casino.chips * price)}`], () => cash(null), { cls: 'btn--go', disabled: !s.casino.chips }))))),
    };
}

// ------------------------------------------------------------------ the slot machines
export function slotsScreen(ui) {
    const S = C().slots;
    const look = MACHINES[ui.route[0]] || 'red';
    const SYMS = Object.keys(S.weight);
    const reels = [0, 1, 2].map((i) => h('div', { class: 'reel' }, symbol(SYMS[(i * 3 + 3) % SYMS.length])));
    const said = h('p', { class: 'slot-led', role: 'status' }, 'PULL');
    let spinning = false;
    const lever = h('button', { type: 'button', class: 'slot-lever', 'aria-label': 'Pull the lever', onClick: () => go() }, h('i'));
    const spin = h('button', { type: 'button', class: 'slot-spin', onClick: () => go() }, 'SPIN');

    async function go() {
        if (spinning || noChips(ui, bets.slots)) return;
        spinning = true;
        spin.disabled = true;
        lever.classList.add('is-down');
        said.textContent = '';
        said.classList.remove('is-win');
        let k = 0;
        const timer = still() ? null : setInterval(() => reels.forEach((r, i) => { r.replaceChildren(symbol(SYMS[(k + i * 2) % SYMS.length])); r.classList.add('is-spin'); }, k++), 70);
        const out = await ui.ask({ type: 'casinoSlots', bet: bets.slots });
        lever.classList.remove('is-down');
        if (!still()) await wait(450);
        clearInterval(timer);
        if (out) {
            for (const [i, r] of reels.entries()) {        // the reels stop one after another
                r.classList.remove('is-spin');
                r.replaceChildren(symbol(out.reels[i]));
                if (!still()) await wait(260);
            }
            said.textContent = out.win ? `WIN ${num(out.win)}` : 'NO LUCK';
            said.classList.toggle('is-win', !!out.win);
        } else {
            reels.forEach((r) => r.classList.remove('is-spin'));
            said.textContent = 'PULL';
        }
        screen.bag.update();
        spinning = false;
        spin.disabled = false;
    }

    // what pays, printed on the machine's glass
    const line = (syms, times) => h('div', { class: 'pay-line' }, h('span', { class: 'pay-syms' }, syms.map((x) => (x ? symbol(x) : h('i', { class: 'pay-any' })))), h('b', null, `${times}`));
    const glass = h('div', { class: 'slot-glass', 'aria-label': 'What pays, times the bet' },
        line(['star', 'star', 'star'], S.three.star), line(['pack', 'pack', 'pack'], S.three.pack), line(['fish', 'fish', 'fish'], S.three.fish),
        line(['fire', 'fire', 'fire'], S.element), line(['star', 'star', null], S.stars[2]), line(['water', 'water', null], S.pair), line(['star', null, null], S.stars[1]));
    // the buttons on its deck: the bet (1, 2, 5, 10), and SPIN
    const deck = h('div', { class: 'slot-deck' });
    const drawDeck = () => deck.replaceChildren(
        ...BETS.slots.map((v) => h('button', { type: 'button', class: `slot-bet ${bets.slots === v ? 'is-on' : ''}`.trim(), 'aria-pressed': String(bets.slots === v), 'aria-label': `Bet ${v}`,
            onClick: () => { bets.slots = v; drawDeck(); } }, `${v}`)),
        spin);
    drawDeck();
    const screen = table(ui, `casino--slots slot--${look}`,
        h('div', { class: 'slot-cabinet' },
            h('div', { class: 'slot-marquee' }, h('i', { class: 'slot-bulbs', 'aria-hidden': 'true' }), h('span', null, 'SLOTS'), h('i', { class: 'slot-bulbs', 'aria-hidden': 'true' })),
            h('div', { class: 'slot-front' }, h('div', { class: 'slot-window' }, reels), lever),
            said, glass, deck));
    return screen;
}

// ------------------------------------------------------------------ the Wheel of Fortune
// Drawn as pixel art on a small canvas, anew at each angle (it is turned pixel by pixel, never smoothed).
const WHEEL = 144;                                         // the canvas, in pixels
const SLICE = { 10: [0x4a, 0x24, 0x50], 25: [0x2f, 0x5f, 0xa8], 50: [0x2f, 0x7a, 0x4a], 100: [0xc8, 0x90, 0x1a], 250: [0xc8, 0x32, 0x3e] };
const PACK_LOOK = { materials: ['#8a6a44', '#e6ecf8'], materials_advanced: ['#a8323e', '#e6ecf8'], mutated_advanced: ['#a8323e', '#ffd24a'] };
const DIGITS = ['111101101101111', '010110010010111', '111001111100111', '111001111001111', '101101111001001', '111100111001111', '111100111101111', '111001001001001', '111101111101111', '111101111001111'];
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const INK = [26, 16, 32];

/** A slice's label: rows of colours (null: nothing) 7 wide, read from the rim inwards. */
function labelOf(prize) {
    const rows = [];
    const put = (y, x, c) => { while (rows.length <= y) rows.push(Array(7).fill(null)); rows[y][x] = c; };
    if (prize.chips) {
        const digits = [...String(prize.chips)];
        const lit = (k, y, x) => DIGITS[Number(digits[k])][y * 3 + x] === '1';
        for (const pass of ['shadow', 'white']) {                 // a dark shadow under each white pixel
            digits.forEach((_, k) => {
                for (let y = 0; y < 5; y++) for (let x = 0; x < 3; x++) if (lit(k, y, x)) {
                    if (pass === 'shadow') put(k * 6 + y + 2, x + 3, INK);
                    else put(k * 6 + y + 1, x + 2, [255, 255, 255]);
                }
            });
        }
    } else {
        // a little pack: its body's colour, its crimps and emblem
        const [body, trim] = (PACK_LOOK[prize.pack] || ['#7a4fb0', '#e6ecf8']).map(rgb);
        const glyph = ['ooooooo', 'owwwwwo', 'obbbbbo', 'obbwbbo', 'obwwwbo', 'obbwbbo', 'obbbbbo', 'owwwwwo', 'ooooooo'];
        glyph.forEach((row, y) => [...row].forEach((ch, x) => put(y + 1, x, ch === 'o' ? INK : ch === 'w' ? trim : body)));
    }
    return rows;
}

/** Returns paint(angle, lit): draws the wheel turned by `angle` degrees, its bulbs one way or the other. */
function wheelPainter(canvas) {
    const slices = C().wheel.slices;
    const n = slices.length;
    const ctx = canvas.getContext('2d');
    const img = ctx.createImageData(WHEEL, WHEEL);
    const labels = slices.map(labelOf);
    const colours = slices.map((p) => (p.chips ? SLICE[p.chips] || SLICE[10] : [0xf3, 0xe3, 0xbf]));
    const c0 = WHEEL / 2;
    const RIM = 70;
    const FACE = 62;
    const HUB = 9;
    const GOLD = [0xff, 0xd2, 0x4a];
    const GOLD_L = [0xff, 0xf0, 0xa0];
    const GOLD_D = [0xb0, 0x7a, 0x1a];
    const BULBS = Array.from({ length: 24 }, (_, k) => [c0 + Math.sin((k * 15 * Math.PI) / 180) * (RIM - 4), c0 - Math.cos((k * 15 * Math.PI) / 180) * (RIM - 4)]);
    const PIN = ['ooooooooo', 'owwwwwwwo', '.owwrwwo.', '.owwwwwo.', '..owwwo..', '..owwwo..', '...owo...', '...owo...', '....o....'];
    return (angle, lit) => {
        const px = img.data;
        for (let y = 0; y < WHEEL; y++) {
            for (let x = 0; x < WHEEL; x++) {
                const dx = x + 0.5 - c0;
                const dy = y + 0.5 - c0;
                const r = Math.hypot(dx, dy);
                const i = (y * WHEEL + x) * 4;
                let col = null;
                if (r <= RIM) {
                    if (r > FACE + 1) {
                        // the rim: gold, lit from the top left, a dark line round it
                        col = r > RIM - 1 || r < FACE + 2 ? INK : dx + dy < -30 ? GOLD_L : dx + dy > 30 ? GOLD_D : GOLD;
                    } else if (r > FACE) col = INK;
                    else if (r < HUB) col = r > HUB - 1.2 ? INK : dx + dy < -3 ? GOLD_L : dx + dy > 3 ? GOLD_D : GOLD;
                    else {
                        const deg = ((((Math.atan2(dx, -dy) * 180) / Math.PI - angle) % 360) + 720) % 360;
                        const s = Math.floor(deg / (360 / n)) % n;
                        const off = deg - (s + 0.5) * (360 / n);                       // degrees from the slice's middle
                        const edge = (Math.abs(Math.abs(off) - 180 / n) * r * Math.PI) / 180;
                        col = colours[s];
                        if (edge < 0.7) col = r > FACE - 4 ? GOLD : INK;                  // between two slices, a peg at the rim
                        else {
                            const lab = labels[s][Math.floor(FACE - 4 - r)];
                            const cx = Math.floor((r * off * Math.PI) / 180 + 3.5);
                            if (lab && cx >= 0 && cx < 7 && lab[cx]) col = lab[cx];
                            else if (r > FACE - 2.5 || r < HUB + 2) col = col.map((v) => v * 0.72);     // shade at its edges
                        }
                    }
                }
                if (col) { px[i] = col[0]; px[i + 1] = col[1]; px[i + 2] = col[2]; px[i + 3] = 255; } else px[i + 3] = 0;
            }
        }
        // bulbs round the rim that take turns to shine
        BULBS.forEach(([bx, by], k) => {
            const on = (k + lit) % 2 === 0;
            for (const [ox, oy] of [[0, 0], [-1, 0], [0, -1], [-1, -1]]) {
                const i = ((Math.floor(by) + oy) * WHEEL + Math.floor(bx) + ox) * 4;
                const c = on ? (ox || oy ? [0xff, 0xf0, 0xa0] : [0xff, 0xff, 0xff]) : [0x9a, 0x70, 0x30];
                px[i] = c[0]; px[i + 1] = c[1]; px[i + 2] = c[2]; px[i + 3] = 255;
            }
        });
        // the pointer at the top: a white arrow with a red stone
        PIN.forEach((row, y) => [...row].forEach((ch, x) => {
            if (ch === '.') return;
            const i = (y * WHEEL + (c0 - 4 + x)) * 4;
            const c = ch === 'o' ? INK : ch === 'r' ? [0xe0, 0x28, 0x3a] : [0xff, 0xff, 0xff];
            px[i] = c[0]; px[i + 1] = c[1]; px[i + 2] = c[2]; px[i + 3] = 255;
        }));
        ctx.putImageData(img, 0, 0);
    };
}

export function wheelScreen(ui) {
    const W = C().wheel;
    const step = 360 / W.slices.length;
    const canvas = h('canvas', { class: 'wheel-px', width: WHEEL, height: WHEEL, role: 'img', 'aria-label': 'The Wheel of Fortune' });
    const paint = wheelPainter(canvas);
    let angle = 0;
    let lit = 0;
    let spinning = false;
    paint(angle, lit);
    let shown = false;
    const blink = setInterval(() => {             // (stops by itself once the wheel has been on screen and is gone)
        if (!canvas.isConnected) { if (shown) clearInterval(blink); return; }
        shown = true;
        if (!spinning) { lit ^= 1; paint(angle, lit); }
    }, 450);
    const said = h('p', { class: 'felt-said', role: 'status' }, 'Spin the wheel!');
    const guest = !ui.cloud.user()?.email;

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
        if (spinning || (!free && noChips(ui, W.cost))) return;
        spinning = true;
        draw();
        said.textContent = '…';
        said.classList.remove('is-win');
        const out = await ui.ask({ type: 'casinoWheel', ...(free ? { free: true } : {}) });
        if (out) {
            said.textContent = '';
            await turnTo(out.slice);
            said.textContent = out.prize.chips ? `+${num(out.prize.chips)} chips!` : `${packName(out.prize.pack)}!`;
            said.classList.add('is-win');
        } else said.textContent = 'Spin the wheel!';
        spinning = false;
        screen.bag.update();
        draw();
    }

    const buttons = h('div', { class: 'felt-row' });
    const draw = () => {
        const hasFree = freeSpin(ui.store.save, dateKey());
        buttons.replaceChildren(
            h('button', { type: 'button', class: 'felt-btn', disabled: spinning, onClick: () => spin(false) }, 'SPIN ', chip(W.cost, 'chip-tok--inline')),
            hasFree ? h('button', { type: 'button', class: 'felt-btn felt-btn--gold', disabled: spinning || guest, title: guest ? 'For players with a confirmed email' : null, onClick: () => spin(true) }, 'FREE SPIN') : null,
        );
    };
    draw();
    const packs = [...new Set(W.slices.filter((p) => p.pack).map((p) => p.pack))];
    const key = h('div', { class: 'wheel-key' }, packs.map((id) => h('span', null, h('i', { class: 'wheel-swatch', style: { background: PACK_LOOK[id]?.[0], borderColor: PACK_LOOK[id]?.[1] } }), packName(id))));
    const screen = table(ui, 'casino--wheel', h('div', { class: 'felt felt--wheel' }, h('div', { class: 'wheel-stand' }, canvas), said, buttons, key));
    screen.onSync = () => { screen.bag.update(); if (!spinning) draw(); };
    screen.unmount = () => clearInterval(blink);
    return screen;
}

// ------------------------------------------------------------------ the shell game
export function shellScreen(ui) {
    const S = C().shell;
    const cups = [0, 1, 2].map((i) => h('button', { type: 'button', class: 'shell-cup', 'aria-label': `Cup ${i + 1}`, disabled: true, onClick: () => pick(i) },
        pix('assets/casino/game-gem.png', '', 'shell-gem'), pix('assets/casino/game-cup.png', '', 'shell-cup-img')));
    const said = h('p', { class: 'felt-said', role: 'status' }, 'Place your bet');
    let stage = 'bet';                 // bet -> shuffling -> pick -> asking -> shown
    const spot = h('span', { class: 'bet-spot' }, h('small', null, 'BET'), chip(bets.shell));
    const play = h('button', { type: 'button', class: 'felt-btn', onClick: () => shuffle() }, 'SHUFFLE');

    async function shuffle() {
        if (['shuffling', 'pick', 'asking'].includes(stage) || noChips(ui, bets.shell)) return;
        stage = 'shuffling';
        play.disabled = true;
        cups.forEach((c) => c.classList.remove('is-up', 'has-gem', 'is-mine'));
        said.textContent = 'Watch the cups…';
        said.classList.remove('is-win');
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
        } else said.textContent = 'Place your bet';
        stage = 'shown';
        play.disabled = false;
        screen.bag.update();
    }

    const screen = table(ui, 'casino--shell', h('div', { class: 'felt felt--shell' },
        h('p', { class: 'felt-title' }, 'Shell game'),
        h('p', { class: 'felt-sub' }, `Find the gem · pays ${S.pays} × bet`),
        h('div', { class: 'shell-cups' }, cups),
        said,
        h('div', { class: 'felt-row' }, spot, play),
        rack('shell', (v) => spot.replaceChildren(h('small', null, 'BET'), chip(v)))));
    return screen;
}

// ------------------------------------------------------------------ the coin flip
export function flipScreen(ui) {
    const F = C().flip;
    const coin = h('div', { class: 'flip-coin' }, pix('assets/casino/game-heads.png', 'Heads', 'flip-face'));
    const said = h('p', { class: 'felt-said', role: 'status' });
    const calls = h('div', { class: 'flip-calls' });
    const pot = h('div', { class: 'flip-pot' });
    const bottom = h('div', { class: 'flip-bottom' });
    let flipping = false;
    const sideName = (side) => (side === 'heads' ? 'Heads' : 'Tails');

    async function flip(call) {
        const again = !!ui.store.save.casino.flip;
        if (flipping || (!again && noChips(ui, bets.flip))) return;
        flipping = true;
        draw();
        said.classList.remove('is-win');
        coin.classList.remove('is-flip');
        void coin.offsetWidth;
        if (!still()) coin.classList.add('is-flip');
        const [out] = await Promise.all([ui.ask({ type: 'casinoFlip', call, ...(again ? { again: true } : { bet: bets.flip }) }), still() ? null : wait(900)]);
        coin.classList.remove('is-flip');
        if (out) {
            coin.replaceChildren(pix(`assets/casino/game-${out.side}.png`, sideName(out.side), 'flip-face'));
            said.textContent = !out.won ? `${sideName(out.side)}. Lost ${num(out.lost)}.` : out.took ? `${sideName(out.side)}! +${num(out.took)} chips!` : `${sideName(out.side)}! Pot ${num(out.pot)}`;
            said.classList.toggle('is-win', !!out.won);
        }
        flipping = false;
        screen.bag.update();
        draw();
    }
    async function take() {
        if (flipping) return;
        const out = await ui.ask({ type: 'casinoFlip', take: true });
        if (out) { said.textContent = `+${num(out.took)} chips!`; said.classList.add('is-win'); }
        screen.bag.update();
        draw();
    }

    // the two printed ovals: a press calls that side (with a pot on the table: flips it all again)
    function draw() {
        const p = ui.store.save.casino.flip;
        const oval = (side) => h('button', { type: 'button', class: `flip-call flip-call--${side}`, disabled: flipping, onClick: () => flip(side) },
            pix(`assets/casino/game-${side}.png`, '', 'flip-call-img'), h('b', null, sideName(side)), h('small', null, p ? `double · ${num(Math.floor(p.pot * F.pays + 1e-9))}` : `pays ${F.pays} ×`));
        calls.replaceChildren(oval('heads'), oval('tails'));
        pot.replaceChildren(h('small', null, 'POT'), h('b', null, p ? num(p.pot) : '—'),
            h('span', { class: 'flip-steps', 'aria-label': `flip ${p ? p.n : 0} of ${F.most}` }, Array.from({ length: F.most }, (_, i) => h('i', { class: p && i < p.n ? 'is-on' : '' }))));
        bottom.replaceChildren(p ? h('button', { type: 'button', class: 'felt-btn felt-btn--gold', disabled: flipping, onClick: () => take() }, `TAKE ${num(p.pot)}`) : rack('flip'));
        if (!said.textContent) said.textContent = p ? 'Take the pot, or flip again' : 'Pick a chip, call a side';
    }
    draw();
    const screen = table(ui, 'casino--flip', h('div', { class: 'felt felt--flip' },
        h('p', { class: 'felt-title' }, 'Coin flip'),
        h('p', { class: 'felt-sub' }, `Double or nothing · ${F.most} flips at most`),
        coin, said, calls, pot, bottom));
    screen.onSync = () => { screen.bag.update(); if (!flipping) draw(); };
    return screen;
}

/** What the casino's places say, under their names. */
export function casinoInfo(save) {
    const c = save.casino;
    const machines = Object.fromEntries(Object.keys(MACHINES).map((id) => [id, { status: `Bet ${BETS.slots[0]} to ${BETS.slots.at(-1)}` }]));
    return {
        casino: { status: 'Go in' },
        cashier: { status: `${num(c.chips)} chips` },
        ...machines,
        wheel: { status: freeSpin(save, dateKey()) ? 'A free spin today' : `A spin: ${C().wheel.cost} chips` },
        shell: { status: `Bet ${BETS.shell[0]} to ${BETS.shell.at(-1)}` },
        coinflip: { status: c.flip ? `Pot ${num(c.flip.pot)} on the table` : `Bet ${BETS.flip[0]} to ${BETS.flip.at(-1)}` },
        stairs: { status: 'Upper floor: coming soon' },
    };
}
