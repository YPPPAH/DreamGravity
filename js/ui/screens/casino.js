// The casino's ground floor (js/game/casino.js): the cashier, the slot machines, the Wheel of Fortune,
// the shell game and the coin flip. Each game fills its menu. The shell game and the coin flip are
// pixel pictures of their tables (tools/art/casinotables.py: the felt with its lines and words printed
// on it, the dealer behind), with what moves laid over them at the same pixels: cups, the coin, chips
// that stack on the bet and slide to whoever won. The chips held show in the top bar (js/ui/main.js).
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
const ART = 'assets/casino';
/** The room's tables and machines (place ids): one game each, only their looks differ. */
export const MACHINES = { slots_purple: 'purple', slots: 'red', slots_blue: 'blue', slots_gold: 'gold' };
const DEALERS = { shell: 'red', shell_blue: 'blue', shell_gold: 'gold', coinflip: 'purple', coinflip_green: 'green', coinflip_teal: 'teal' };

const noChips = (ui, n) => {
    if (ui.store.save.casino.chips >= n) return false;
    ui.toast('Not enough chips: the cashier sells them.');
    return true;
};
/** The next bet of a game's list (a press on the bet goes round them). */
const nextBet = (game) => { const list = BETS[game]; bets[game] = list[(list.indexOf(bets[game]) + 1) % list.length]; return bets[game]; };

// ------------------------------------------------------------------ a table, in its pixels
/** Something laid over a table, its middle at pixel (x, y) of the table's picture, `w` x `h` of its pixels big. */
const at = (el, x, y, w, h) => {
    for (const [k, v] of Object.entries({ x, y, w, h })) el.style.setProperty(`--${k}`, v);
    el.classList.add('at');
    return el;
};

/** The table's picture with its dealer behind it, as big as the menu allows; `kids` are laid over it. */
function pxTable(kind, look, ...kids) {
    const top = h('div', { class: 'ptable' },
        at(pix(`${ART}/dealer-${look}.png`, '', 'ptable-dealer'), 79.5, 14.5, 15, 21),
        pix(`${ART}/table-${kind}.png`, '', 'ptable-felt'),
        ...kids);
    return { wrap: h('div', { class: 'ptable-wrap' }, top), top };
}

/** Chips for `n`: the biggest first, at most 10 of them (a stack shows how much, not every chip). */
function chipsFor(n) {
    const out = [];
    for (const v of [50, 25, 10, 5, 1]) while (n >= v && out.length < 10) { out.push(v); n -= v; }
    return out;
}

/**
 * A stack of chips on the felt, its foot at pixel (x, y). set(n) stacks chips for n, dropping them on
 * one by one; win(n) brings the winnings from the dealer onto it and slides it all to the player;
 * lose() slides it to the dealer. Each returns when its chips have come to rest.
 */
function chipStack(x, y) {
    const el = at(h('div', { class: 'stack' }), x, y, 13, 8);
    const draw = (values) => values.map((v, i) => { const c = pix(`${ART}/chip-${v}.png`, '', 'stack-chip'); c.style.setProperty('--i', i); el.append(c); return c; });
    const glide = (k, opts) => (still() ? Promise.resolve() : el.animate(k, { duration: 420, easing: 'cubic-bezier(.4, 0, .2, 1)', fill: 'forwards', ...opts }).finished);
    return {
        el,
        async set(n) {
            el.getAnimations().forEach((a) => a.cancel());
            el.replaceChildren();
            const chips = draw(chipsFor(n));
            if (still()) return;
            await Promise.all(chips.map((c, i) => c.animate([{ transform: 'translateY(-260%)', opacity: 0 }, { transform: 'none', opacity: 1 }],
                { duration: 180, delay: i * 70, easing: 'cubic-bezier(.3, 1.4, .6, 1)', fill: 'backwards' }).finished));
        },
        async win(n) {
            // the dealer pays: chips come from the far side and land on the stack, then it all goes to the player
            const base = el.children.length;
            const paid = draw(chipsFor(n)).slice(0, Math.max(0, 12 - base));
            if (!still()) {
                await Promise.all(paid.map((c, i) => c.animate([{ transform: 'translate(0, -1400%)', opacity: 0 }, { opacity: 1, offset: .3 }, { transform: 'none', opacity: 1 }],
                    { duration: 420, delay: i * 60, easing: 'cubic-bezier(.2, .8, .3, 1)', fill: 'backwards' }).finished));
                await wait(250);
            }
            await glide([{ transform: 'none', opacity: 1 }, { transform: 'translateY(420%)', opacity: 0 }]);
        },
        async lose() {
            await glide([{ transform: 'none', opacity: 1 }, { transform: 'translateY(-900%) scale(.8)', opacity: 0 }], { duration: 520 });
        },
    };
}

/** Words laid over the felt (what the dealer says, a number), centred at pixel (x, y). */
const says = (x, y, cls = '', w = 140) => at(h('p', { class: `ptext ${cls}`.trim(), role: 'status' }), x, y, w, 8);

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
            h('div', { class: 'cash-counter' },
                h('div', { class: 'cash-held', role: 'status' }, h('span', null, icon('chip', 'Chips'), ` ${num(s.casino.chips)}`), h('span', null, icon('coin', 'Coins'), ` ${num(s.coins)}`)),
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
    return {
        el: h('section', { class: `screen casino casino--slots slot--${look}` },
            h('div', { class: 'slot-cabinet' },
                h('div', { class: 'slot-marquee' }, h('i', { class: 'slot-bulbs', 'aria-hidden': 'true' }), h('span', null, 'SLOTS'), h('i', { class: 'slot-bulbs', 'aria-hidden': 'true' })),
                h('div', { class: 'slot-front' }, h('div', { class: 'slot-window' }, reels), lever),
                said, glass, deck)),
        onSync: () => {},
    };
}

// ------------------------------------------------------------------ the Wheel of Fortune
// Drawn as pixel art on a canvas, anew at each angle (it is turned pixel by pixel, never smoothed).
const WHEEL = 256;                                         // the canvas, in pixels
const SLICE = { 10: [0x5a, 0x2c, 0x62], 25: [0x2f, 0x5f, 0xb8], 50: [0x2f, 0x8a, 0x4a], 100: [0xd8, 0x98, 0x1a], 250: [0xd0, 0x32, 0x3e] };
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

export function wheelScreen(ui) {
    const W = C().wheel;
    const step = 360 / W.slices.length;
    const canvas = h('canvas', { class: 'wheel-px', width: WHEEL, height: WHEEL, role: 'img', 'aria-label': 'The Wheel of Fortune' });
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
        won = -1;
        draw();
        said.textContent = '…';
        said.classList.remove('is-win');
        const out = await ui.ask({ type: 'casinoWheel', ...(free ? { free: true } : {}) });
        if (out) {
            said.textContent = '';
            await turnTo(out.slice);
            won = out.slice;
            paint(angle, lit, won);
            said.textContent = out.prize.chips ? `+${num(out.prize.chips)} chips!` : `${packName(out.prize.pack)}!`;
            said.classList.add('is-win');
        } else said.textContent = 'Spin the wheel!';
        spinning = false;
        draw();
    }

    const buttons = h('div', { class: 'felt-row' });
    const draw = () => {
        const hasFree = freeSpin(ui.store.save, dateKey());
        buttons.replaceChildren(
            h('button', { type: 'button', class: 'felt-btn', disabled: spinning, onClick: () => spin(false) }, 'SPIN ', pix(`${ART}/chip-50.png`, '', 'felt-btn-chip'), ` ${W.cost}`),
            hasFree ? h('button', { type: 'button', class: 'felt-btn felt-btn--gold', disabled: spinning || guest, title: guest ? 'For players with a confirmed email' : null, onClick: () => spin(true) }, 'FREE SPIN') : null,
        );
    };
    draw();
    const packs = [...new Set(W.slices.filter((p) => p.pack).map((p) => p.pack))];
    const key = h('div', { class: 'wheel-key' }, packs.map((id) => h('span', null, h('i', { class: 'wheel-swatch', style: { background: PACK_LOOK[id]?.[0], borderColor: PACK_LOOK[id]?.[1] } }), packName(id))));
    return {
        el: h('section', { class: 'screen casino casino--wheel' }, h('div', { class: 'felt felt--wheel' }, h('div', { class: 'wheel-stand' }, canvas), said, buttons, key)),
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
    said.textContent = 'Tap the bet, then shuffle';
    const betBtn = at(h('button', { type: 'button', class: 'phit phit--ring', 'aria-label': 'Change the bet' }), 50, 160, 36, 26);
    const shuffleBtn = at(h('button', { type: 'button', class: 'phit', 'aria-label': 'Shuffle' }), 110, 160, 54, 18);
    const betN = says(50, 161, 'ptext--bet', 30);    // (no chips at this table: the bet is a number in its ring)
    let stage = 'bet';                              // bet -> shuffling -> pick -> asking -> shown
    const showBet = () => { betN.textContent = `${bets.shell}`; };
    showBet();
    betBtn.addEventListener('click', () => { if (stage === 'bet' || stage === 'shown') { nextBet('shell'); showBet(); } });
    shuffleBtn.addEventListener('click', () => shuffle());

    const place = (cup, slot) => { cups[cup].style.setProperty('--x', CUP_X[slot]); };
    async function shuffle() {
        if (!['bet', 'shown'].includes(stage) || noChips(ui, bets.shell)) return;
        if (stage === 'shown') {                    // (the last round's cups come down first)
            cups.forEach((c) => c.classList.remove('is-up', 'is-mine'));
            gem.hidden = true;
            if (!still()) await wait(300);
        }
        stage = 'shuffling';
        shuffleBtn.disabled = true;
        said.textContent = 'Watch the cups…';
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
        said.textContent = 'Where is the gem?';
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
            said.textContent = out.win ? `+${num(out.win)} chips!` : 'Not there.';
            said.classList.toggle('is-win', !!out.win);
        } else said.textContent = 'Tap the bet, then shuffle';
        stage = 'shown';
        shuffleBtn.disabled = false;
    }

    const { wrap } = pxTable('shell', look, gem, ...cups, betN, said, betBtn, shuffleBtn);
    return { el: h('section', { class: 'screen casino casino--shell' }, wrap), onSync: () => {} };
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
    const takeBtn = at(h('button', { type: 'button', class: 'phit phit--box', 'aria-label': 'Take the pot', onClick: () => take() }), 100, 172, 80, 20);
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
        if (flipping || (!again && noChips(ui, bets.flip))) return;
        flipping = true;
        draw();
        said.classList.remove('is-win');
        said.textContent = '';
        const out = await ui.ask({ type: 'casinoFlip', call, ...(again ? { again: true } : { bet: bets.flip }) });
        if (out) {
            await toss(out.side);
            if (!out.won) {
                said.textContent = `${sideName(out.side)}. Lost ${num(out.lost)}.`;
                await (again ? potStack.lose() : stack.lose());
                potStack.el.replaceChildren();
            } else {
                said.textContent = out.took ? `${sideName(out.side)}! +${num(out.took)} chips!` : `${sideName(out.side)}! Pot ${num(out.pot)}`;
                said.classList.add('is-win');
                if (!again) await stack.lose();                    // (the bet goes into the pot…)
                await potStack.set(out.pot);                       // (…and the pot is paid on top of it)
                if (out.took) await potStack.win(0);
            }
        }
        flipping = false;
        drawn = '';                                   // (the chips moved away: stacked anew)
        draw();
    }
    async function take() {
        if (flipping || !ui.store.save.casino.flip) return;
        flipping = true;
        const out = await ui.ask({ type: 'casinoFlip', take: true });
        if (out) { said.textContent = `+${num(out.took)} chips!`; said.classList.add('is-win'); await potStack.win(0); }
        flipping = false;
        drawn = '';                                   // (the chips moved away: stacked anew)
        draw();
    }

    let drawn = '';
    function draw() {
        const p = ui.store.save.casino.flip;
        calls.forEach((b) => { b.disabled = flipping; });
        doubles.forEach((d) => { d.textContent = p ? `x2 · ${num(Math.floor(p.pot * F.pays + 1e-9))}` : ''; });
        potN.textContent = p ? `TAKE ${num(p.pot)}` : '';
        steps.replaceChildren(...Array.from({ length: F.most }, (_, i) => h('i', { class: p && i < p.n ? 'is-on' : '' })));
        takeBtn.hidden = !p;
        takeBtn.disabled = flipping;
        betBtn.disabled = flipping || !!p;
        betN.textContent = p ? '' : `${bets.flip}`;
        // (the stacks are put back only when what they show changed: not while chips are moving)
        const want = `${p ? p.pot : ''}|${p ? '' : bets.flip}`;
        if (!flipping && want !== drawn) {
            drawn = want;
            if (p) { stack.el.replaceChildren(); potStack.set(p.pot); } else { potStack.el.replaceChildren(); stack.set(bets.flip); }
        }
        if (!said.textContent) said.textContent = p ? 'Take the pot, or call again' : 'Tap the bet, call a side';
    }
    betBtn.addEventListener('click', () => { if (!flipping && !ui.store.save.casino.flip) { nextBet('flip'); draw(); } });
    draw();

    const { wrap } = pxTable('coin', look, shadow, coin, said, ...calls, ...doubles, stack.el, betN, betBtn, potStack.el, potN, steps, takeBtn);
    return { el: h('section', { class: 'screen casino casino--flip' }, wrap), onSync: () => { if (!flipping) draw(); } };
}

/** What the casino's places say, under their names. */
export function casinoInfo(save) {
    const c = save.casino;
    const bet = (game) => ({ status: `Bet ${BETS[game][0]} to ${BETS[game].at(-1)}` });
    return {
        casino: { status: 'Go in' },
        cashier: { status: `${num(c.chips)} chips` },
        ...Object.fromEntries(Object.keys(MACHINES).map((id) => [id, bet('slots')])),
        wheel: { status: freeSpin(save, dateKey()) ? 'A free spin today' : `A spin: ${C().wheel.cost} chips` },
        ...Object.fromEntries(Object.keys(DEALERS).map((id) => [id, id.startsWith('shell') ? bet('shell')
            : c.flip ? { status: `Pot ${num(c.flip.pot)} on the table` } : bet('flip')])),
        stairs: { status: 'Upper floor: coming soon' },
    };
}
