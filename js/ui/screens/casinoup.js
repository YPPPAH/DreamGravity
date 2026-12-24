// The casino's upper floor (js/game/casino.js): roulette, Twenty-One, high or low, the dice and
// the creature duel. Each is a pixel picture of its table (tools/art/casinogames.py) with what moves laid
// over it at the same pixels, like the ground floor's tables (js/ui/screens/casino.js, whose pieces these use):
// the cards come out of the shoe or the deck and turn over, the dice tumble, the dealer's creature turns up.
//
// Every result comes from the server (ui.ask); a hand of Twenty-One or a round of high or low left on the
// table is in the save, and is laid out again when the table is opened.
import { T, RARITY } from '../../data/tuning.js';
import { CARDS } from '../../data/cards.js';
import { POCKETS, WHEEL_ORDER, colourOf, rankOf, handTotal, hiloWins, hiloPot, ELEMENTS, houseCreature } from '../../game/casino.js';
import { h, pix, num, wait, onHold } from '../dom.js';
import { now } from '../platform.js';
import { bets, still, ART, noChips, addChip, keptBet, tooSmall, chipRack, at, pxTable, chipStack, chipsFor, chipOff, offWithRightClick, says } from './casino.js';

const C = () => T.casino;
/** Each table's dealer (tools/art/casinotables.py DEALERS), as in the room (tools/art/casinoup.py). */
const LOOK = { roulette: 'gold', twentyone: 'blue', hilo: 'green', dice: 'red', duel: 'purple' };
const NAME = { fire: 'Fire', water: 'Water', earth: 'Earth', air: 'Air' };
const BTN_W = { higher: 33 };                       // (tools/art/casinogames.py button: the others are 30 across)

/** Loads pictures before they are needed, so a card or a die never shows blank while it turns. */
const loaded = new Set();
const preload = (srcs) => srcs.forEach((src) => { if (!loaded.has(src)) { loaded.add(src); new Image().src = src; } });
const CARD_PICS = () => [...Array.from({ length: 52 }, (_, n) => `${ART}/card-${n}.png`), `${ART}/card-back.png`];
const DIE_PICS = () => [1, 2, 3, 4, 5, 6].flatMap((n) => [`${ART}/die-${n}.png`, `${ART}/die-red-${n}.png`]);

/** A pixel button (tools/art/casinogames.py BUTTONS) with its middle at (x, y). */
const pbtn = (name, x, y, label, onClick) => at(h('button', { type: 'button', class: 'pbtn', 'aria-label': label, onClick },
    pix(`${ART}/btn-${name}.png`, '', 'pbtn-img')), x, y, BTN_W[name] || 30, 17);
const show = (el, on) => { el.hidden = !on; };

/** Moves something in from (fx, fy) (pixels of the table) to where it lies, turning a card face up on the way if `face` is given. */
async function flyIn(el, fx, fy, ms = 260) {
    if (still()) return;
    const [x, y, w, hh] = ['--x', '--y', '--w', '--h'].map((k) => +el.style.getPropertyValue(k));
    await el.animate([{ translate: `${((fx - x) / w) * 100}% ${((fy - y) / hh) * 100}%`, opacity: .4 }, { translate: '0 0', opacity: 1 }],
        { duration: ms, easing: 'cubic-bezier(.2, .8, .3, 1)' }).finished;
}

// ------------------------------------------------------------------ cards
const cardSrc = (n) => `${ART}/card-${n}.png`;
/** A card on the felt, face up (n) or down (null), its middle at (x, y). */
const cardAt = (n, x, y) => at(pix(n === null ? `${ART}/card-back.png` : cardSrc(n), '', 'pcard'), x, y, 20, 28);
/** Turns a card over to show `n`. */
async function turn(el, n) {
    if (still()) { el.src = cardSrc(n); return; }
    await el.animate([{ scale: '1 1' }, { scale: '0 1' }], { duration: 110, easing: 'ease-in' }).finished;
    el.src = cardSrc(n);
    await el.animate([{ scale: '0 1' }, { scale: '1 1' }], { duration: 110, easing: 'ease-out' }).finished;
}
const RANK_NAME = (n) => ({ 1: 'A', 11: 'J', 12: 'Q', 13: 'K' }[rankOf(n)] || `${rankOf(n)}`);

/**
 * A hand of cards in a row, centred on x, at y: add(n) deals one in from the shoe at (fx, fy) (face down
 * when n is null), and the row spreads to stay centred.
 */
function hand(layer, cx, y, fx, fy) {
    const cards = [];
    const place = () => cards.forEach((c, i) => c.style.setProperty('--x', cx + (i - (cards.length - 1) / 2) * 13));
    return {
        cards,
        async add(n) {
            const c = cardAt(n, cx, y);
            c.style.zIndex = cards.length + 1;
            cards.push(c);
            layer.append(c);
            place();
            await flyIn(c, fx, fy);
        },
        clear() { cards.splice(0).forEach((c) => c.remove()); },
        async sweep() {                                  // (the cards go back to the dealer)
            if (!still() && cards.length) await Promise.all(cards.map((c) => c.animate([{ translate: '0 0', opacity: 1 }, { translate: '0 -160%', opacity: 0 }], { duration: 260, easing: 'ease-in', fill: 'forwards' }).finished));
            this.clear();
        },
    };
}

/** Pays out what a game gave back: more than the bet, the winnings drop on the stack and it all comes back; the bet alone, it slides back; nothing, it goes to the dealer. */
async function settle(stack, bet, win) {
    if (win > bet) await stack.win(win - bet);
    else if (win === bet) await stack.back();
    else await stack.lose();
}

/** The bet's ring: the chips on it, a press takes them all back, and what it comes to over it ("BET 15"). */
function betSpot(ui, game, x, y, betting) {
    const stack = chipStack(x, y + 2);
    const btn = at(h('button', { type: 'button', class: 'phit phit--ring', 'aria-label': 'Change the bet' }), x, y, 30, 20);
    const n = says(x, y - 14, 'ptext--small', 40);
    const shown = () => { n.textContent = `Bet ${bets[game]}`; };
    const rack = chipRack(ui, (v) => { if (betting() && addChip(ui, game, v)) { shown(); stack.add(v); } }, () => ui.store.save.casino.chips - (betting() ? bets[game] : 0));
    btn.addEventListener('click', () => { if (betting() && bets[game]) { bets[game] = 0; shown(); stack.back(); rack.refresh(); } });
    const off = () => { if (betting() && bets[game]) { stack.off(chipOff(game)); shown(); rack.refresh(); } };
    return {
        /** The table's section, a right click on it taking a chip off the bet. */
        on: (section) => offWithRightClick(section, btn, off),
        stack, rack, els: [stack.el, btn, n, ...rack.els],
        /** The last bet again on the felt (as long as the chips held cover it). */
        ready() { keptBet(ui, game); shown(); rack.refresh(); return stack.set(bets[game]); },
        /** Whether the bet can be made: big enough, and held. */
        ok: () => !tooSmall(ui, game) && !noChips(ui, bets[game]),
        shown,
    };
}

// ------------------------------------------------------------------ roulette
// Pixels of its picture (tools/art/casinogames.py roulette_table): the wheel, and the layout of numbers.
const WHEEL_AT = [118, 58, 54];
const GX = 43;                 // the numbers' left edge
const CW = 14;                 // a column's width
const ZY = 30;                 // the 0's top
const RY = 41;                 // the first row's top
const RH = 11;                 // a row's height
const COLS_Y = RY + 12 * RH;   // the columns' bets (10 high)
const DOZ_X = 29;
const OUT_X = 15;
const X1 = GX + 3 * CW;
const OUTSIDE = ['low', 'even', 'red', 'black', 'odd', 'high'];
const BOARD = [OUT_X - 1, ZY - 1, X1 + 1, COLS_Y + 11];          // the part of the felt a tap puts a chip on
const COLOUR = { red: [0xc8, 0x28, 0x3a], black: [0x22, 0x1c, 0x28], green: [0x2a, 0x9a, 0x50] };
const PX = 108;                                                   // (the wheel is drawn two pixels to each of the table's)
let layout = {};               // the chips on the table: { spot: { n, x, y } }; a spin's bets stay for the next
let chipV = 5;                 // the chip a tap puts down

const nums = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i).join('-');
/** Which bet a tap at pixel (x, y) of the table is, and where its chips stand: { spot, x, y }, or null (off the layout). */
function spotAt(x, y) {
    const near = (v, line) => Math.abs(v - line) <= 2;
    if (x >= GX && x <= X1 && y >= COLS_Y && y <= COLS_Y + 10) {
        const c = Math.min(2, Math.floor((x - GX) / CW));
        return { spot: `col${c + 1}`, x: GX + c * CW + CW / 2, y: COLS_Y + 6 };
    }
    if (y >= RY && y < COLS_Y && x >= OUT_X && x < DOZ_X) {
        const k = Math.min(5, Math.floor((y - RY) / 22));
        return { spot: OUTSIDE[k], x: OUT_X + 7, y: RY + k * 22 + 12 };
    }
    if (y >= RY && y < COLS_Y && x >= DOZ_X && x < GX - 2) {
        const k = Math.min(2, Math.floor((y - RY) / 44));
        return { spot: `dozen${k + 1}`, x: DOZ_X + 7, y: RY + k * 44 + 23 };
    }
    if (x < GX - 2 || x > X1 || y < ZY || y >= COLS_Y) return null;
    const c = Math.max(0, Math.min(2, Math.floor((x - GX) / CW)));
    const cx = GX + c * CW + CW / 2;
    const vline = [GX + CW, GX + 2 * CW].find((l) => near(x, l));
    const first = vline === GX + CW ? 1 : 2;                       // (the left number of the two a line between columns splits)
    if (y < RY - 2) return { spot: '0', x: GX + 1.5 * CW, y: ZY + 6 };
    if (y <= RY + 2) return vline ? { spot: `0-${first}-${first + 1}`, x: vline, y: RY + 1 } : { spot: `0-${c + 1}`, x: cx, y: RY + 1 };
    const k = Math.min(11, Math.floor((y - RY) / RH));
    let hb = null;                                                 // the row over a line between two rows, when the tap is on it
    if (k > 0 && near(y, RY + k * RH)) hb = k - 1;
    else if (k < 11 && near(y, RY + (k + 1) * RH)) hb = k;
    const cy = RY + k * RH + RH / 2 + 1;
    const ly = hb === null ? 0 : RY + (hb + 1) * RH + 1;
    if (x <= GX + 2) return hb === null ? { spot: nums(3 * k + 1, 3 * k + 3), x: GX, y: cy } : { spot: nums(3 * hb + 1, 3 * hb + 6), x: GX, y: ly };
    if (vline && hb !== null) { const a = 3 * hb + first; return { spot: [a, a + 1, a + 3, a + 4].join('-'), x: vline, y: ly }; }
    if (vline) { const a = 3 * k + first; return { spot: `${a}-${a + 1}`, x: vline, y: cy }; }
    if (hb !== null) { const a = 3 * hb + c + 1; return { spot: `${a}-${a + 3}`, x: cx, y: ly }; }
    return { spot: `${3 * k + c + 1}`, x: cx, y: cy };
}

/** Draws the wheel turned `turn` degrees, the ball at `ball` degrees and `r` from the middle (its own pixels), the pocket `lit` lit. */
function roulettePainter(canvas) {
    const ctx = canvas.getContext('2d');
    const img = ctx.createImageData(PX, PX);
    const c0 = PX / 2;
    const step = 360 / POCKETS;
    const WOOD = [0x8a, 0x5a, 0x30];
    const WOOD_D = [0x5a, 0x38, 0x1c];
    const WOOD_L = [0xb0, 0x7a, 0x44];
    const GOLD = [0xff, 0xd2, 0x4a];
    const GOLD_D = [0xb0, 0x7a, 0x1a];
    const INK = [0x1a, 0x10, 0x20];
    const colours = WHEEL_ORDER.map((n) => COLOUR[colourOf(n)]);
    return (turn, ball, r, lit = -1) => {
        const px = img.data;
        for (let y = 0; y < PX; y++) {
            for (let x = 0; x < PX; x++) {
                const dx = x + 0.5 - c0;
                const dy = y + 0.5 - c0;
                const d = Math.hypot(dx, dy);
                const i = (y * PX + x) * 4;
                let col = null;
                if (d <= 53) {
                    if (d > 51.5) col = INK;
                    else if (d > 47) col = dx + dy < -34 ? WOOD_L : dx + dy > 34 ? WOOD_D : WOOD;                  // the rim
                    else if (d > 38.5) col = d > 46 ? INK : [0x3a, 0x22, 0x12];                                    // the ball's track
                    else if (d > 24) {                                                                              // the pockets
                        const deg = ((((Math.atan2(dx, -dy) * 180) / Math.PI - turn) % 360) + 720) % 360;
                        const k = Math.floor(deg / step) % POCKETS;
                        const off = Math.abs(deg - (k + 0.5) * step);
                        col = colours[k];
                        if (k === lit) col = col.map((v) => Math.min(255, v + 90));
                        if (d > 37.5 || d < 25.5) col = GOLD_D;
                        else if (((step / 2 - off) * d * Math.PI) / 180 < 0.9) col = GOLD;
                    } else if (d > 8) {                                                                             // the cone, its spokes
                        const deg = ((((Math.atan2(dx, -dy) * 180) / Math.PI - turn) % 90) + 90) % 90;
                        col = deg < 7 ? GOLD : dx + dy < 0 ? WOOD_L : WOOD;
                    } else col = d > 6.5 ? INK : dx + dy < -3 ? [0xff, 0xf0, 0xa0] : GOLD;                         // the hub
                }
                if (col) { px[i] = col[0]; px[i + 1] = col[1]; px[i + 2] = col[2]; px[i + 3] = 255; } else px[i + 3] = 0;
            }
        }
        const bx = c0 + Math.sin((ball * Math.PI) / 180) * r;
        const by = c0 - Math.cos((ball * Math.PI) / 180) * r;
        for (let oy = -3; oy <= 3; oy++) for (let ox = -3; ox <= 3; ox++) {
            const dd = Math.hypot(ox, oy);
            if (dd > 2.9) continue;
            const i = ((Math.round(by) + oy) * PX + Math.round(bx) + ox) * 4;
            const c = dd > 2.1 ? INK : ox + oy < -1 ? [0xff, 0xff, 0xff] : ox + oy > 1 ? [0xc0, 0xc0, 0xd0] : [0xf0, 0xf0, 0xf8];
            px[i] = c[0]; px[i + 1] = c[1]; px[i + 2] = c[2]; px[i + 3] = 255;
        }
        ctx.putImageData(img, 0, 0);
    };
}

export function rouletteScreen(ui) {
    const R = C().roulette;
    const canvas = at(h('canvas', { class: 'wheel-px', width: PX, height: PX, role: 'img', 'aria-label': 'The roulette wheel' }), ...WHEEL_AT, WHEEL_AT[2]);
    const paint = roulettePainter(canvas);
    let turn = 0;
    let ball = 0;
    paint(turn, ball, 42.5);
    let spinning = false;
    const layer = h('div', { class: 'pcards' });
    const stacks = new Map();                                       // spot -> its chips on the felt
    const board = at(h('button', { type: 'button', class: 'pboard', 'aria-label': 'The table: tap where to put a chip', title: 'A click puts a chip down, a right click takes one off' }),
        (BOARD[0] + BOARD[2]) / 2, (BOARD[1] + BOARD[3]) / 2, BOARD[2] - BOARD[0], BOARD[3] - BOARD[1]);
    const result = at(h('div', { class: 'proul-n', hidden: true }), 118, 101, 30, 18);
    const said = says(118, 101, 'ptext--small', 50);
    const betN = says(118, 121, 'ptext--pot', 56);
    const clearBtn = pbtn('clear', 118, 139, 'Take the chips back', () => clear());
    const spinBtn = pbtn('spin', 118, 159, 'Spin', () => spin());
    const won = says(118, 176, 'ptext--small', 56);
    const total = () => Object.values(layout).reduce((t, b) => t + b.n, 0);
    const shown = () => {
        betN.textContent = `Bet ${num(total())}`;
        rack?.refresh();
        clearBtn.disabled = spinning || !total();
        spinBtn.disabled = spinning;
    };
    const stackFor = (spot, x, y) => {
        if (!stacks.has(spot)) { const st = chipStack(x, y); stacks.set(spot, st); layer.append(st.el); }
        return stacks.get(spot);
    };
    // the rack: a press picks the chip a tap puts down
    const rack = chipRack(ui, (v) => pickChip(v), () => ui.store.save.casino.chips - (spinning ? 0 : total()));
    const rackBtns = rack.btns;
    const pickChip = (v) => {
        chipV = v;
        rackBtns.forEach((b, i) => { b.classList.toggle('is-on', [1, 5, 10, 25, 50, 100][i] === v); b.setAttribute('aria-pressed', `${[1, 5, 10, 25, 50, 100][i] === v}`); });
    };
    pickChip(chipV);

    board.addEventListener('click', (e) => {
        if (spinning) return;
        const r = board.getBoundingClientRect();
        const hit = spotAt(BOARD[0] + ((e.clientX - r.left) / r.width) * (BOARD[2] - BOARD[0]), BOARD[1] + ((e.clientY - r.top) / r.height) * (BOARD[3] - BOARD[1]));
        if (!hit) return;
        if (total() + chipV > R.bet[1]) { ui.toast(`The most on one spin is ${num(R.bet[1])} chips.`); return; }
        if (!layout[hit.spot] && Object.keys(layout).length >= R.spots) { ui.toast(`Chips can go on ${R.spots} places at most.`); return; }
        if (noChips(ui, total() + chipV)) return;
        layout[hit.spot] = { n: (layout[hit.spot]?.n || 0) + chipV, x: hit.x, y: hit.y };
        stackFor(hit.spot, hit.x, hit.y).add(chipV);
        said.textContent = '';
        shown();
    });

    // a right click (or a finger held) on a place takes the top chip off it: the place under it, or the stack that rises there
    onHold(board, (e) => {
        if (spinning) return;
        const r = board.getBoundingClientRect();
        const [x, y] = [BOARD[0] + ((e.clientX - r.left) / r.width) * (BOARD[2] - BOARD[0]), BOARD[1] + ((e.clientY - r.top) / r.height) * (BOARD[3] - BOARD[1])];
        const at_ = spotAt(x, y)?.spot;
        const near = Object.entries(layout).map(([spot, b]) => [spot, Math.abs(b.x - x), b.y - y]).filter(([, dx, dy]) => dx <= 6 && dy > -6 && dy < 16).sort((a, b) => a[1] + Math.abs(a[2]) - b[1] - Math.abs(b[2]))[0]?.[0];
        const spot = layout[at_] ? at_ : near;
        if (!spot) return;
        const v = chipsFor(layout[spot].n, Infinity).at(-1);
        layout[spot].n -= v;
        const st = stacks.get(spot);
        if (layout[spot].n) st.off(v);
        else { delete layout[spot]; stacks.delete(spot); st.off(v).then(() => st.el.remove()); }
        said.textContent = '';
        shown();
    });

    /** The chips of the last spin on the table again, if the chips held cover them. */
    function lay() {
        if (total() > ui.store.save.casino.chips) layout = {};
        for (const [spot, b] of Object.entries(layout)) stackFor(spot, b.x, b.y).set(b.n);
        shown();
    }
    function clear() {
        if (spinning) return;
        layout = {};
        for (const st of stacks.values()) st.back().then(() => st.el.remove());
        stacks.clear();
        shown();
    }
    said.textContent = 'Place bets';
    lay();

    async function spin() {
        if (spinning) return;
        if (total() < R.bet[0]) { ui.toast(total() ? `The least on a spin is ${R.bet[0]} chips.` : 'Pick a chip on your rack, then tap the table to put it down.'); return; }
        if (noChips(ui, total())) return;
        rack.enable(false);                 // (first: the rack and the top bar stay as they are, the bet off them)
        spinning = true;
        shown();
        said.textContent = 'Spinning…';
        result.hidden = true;
        won.textContent = '';
        won.classList.remove('is-win');
        const ask = ui.ask({ type: 'casinoRoulette', bets: Object.fromEntries(Object.entries(layout).map(([spot, b]) => [spot, b.n])) });
        let out;
        let done = false;
        ask.then((r) => { out = r; done = true; });
        const t0 = performance.now();
        if (!still()) {
            let last = t0;
            while (!done || performance.now() - t0 < 600) {
                const now = await new Promise(requestAnimationFrame);
                const dt = now - last;
                last = now;
                turn = (turn + dt * 0.12) % 360;
                ball = (ball - dt * 0.42 + 360) % 360;
                paint(turn, ball, 42.5);
            }
        } else await ask;
        if (!out) { said.textContent = 'Place bets'; spinning = false; shown(); rack.enable(true); return; }
        // the wheel slows, the ball runs the other way round to the pocket, drops, rattles and settles
        const pocket = WHEEL_ORDER.indexOf(out.number);
        const step = 360 / POCKETS;
        const ms = still() ? 0 : 2600;
        const turnTo = turn + 160;
        const stopAt = (turnTo + (pocket + 0.5) * step) % 360;
        let ballTo = stopAt;
        while (ballTo > ball - 400) ballTo -= 360;
        const [t, b] = [turn, ball];
        const s0 = performance.now();
        for (;;) {
            const k = ms ? Math.min(1, (performance.now() - s0) / ms) : 1;
            const e = 1 - (1 - k) ** 3;
            turn = t + (turnTo - t) * e;
            ball = b + (ballTo - b) * e;
            const r = k < 0.55 ? 42.5 : 42.5 - ((k - 0.55) / 0.45) * 11.5 + (k > 0.7 && k < 0.85 ? Math.sin((k - 0.7) * 40) * 1.4 : 0);
            paint(turn, ball, Math.max(31, r), k === 1 ? pocket : -1);
            if (k === 1) break;
            await new Promise(requestAnimationFrame);
        }
        said.textContent = '';
        result.textContent = `${out.number}`;
        result.dataset.colour = colourOf(out.number);
        result.hidden = false;
        won.textContent = out.win ? `+${num(out.win)} chips!` : 'Not this time';
        won.classList.toggle('is-win', !!out.win);
        await Promise.all([...stacks].map(([spot, st]) => settle(st, layout[spot]?.n || 0, out.wins[spot] || 0)));
        lay();
        spinning = false;
        shown();
        rack.enable(true);
    }

    return { el: h('section', { class: 'screen casino casino--roulette' }, pxTable('roulette', LOOK.roulette, canvas, board, layer, result, said, betN, clearBtn, spinBtn, won, ...rack.els)), onSync: () => rack.refresh() };
}

// ------------------------------------------------------------------ Twenty-One
const SHOE = [137, 66];                          // (where the cards come out: tools/art/casinogames.py twentyone_table)

export function twentyOneScreen(ui) {
    preload(CARD_PICS());
    const layer = h('div', { class: 'pcards' });
    const dealer = hand(layer, 78, 78, ...SHOE);
    const mine = hand(layer, 80, 136, ...SHOE);
    const theirN = says(24, 78, 'ptext--pot', 24);
    const myN = says(24, 136, 'ptext--pot', 24);
    const said = says(104, 156, 'ptext--small', 88);
    // (a hand left on the table is played on: its bet is already off the chips held, so the rack counts them all)
    let stage = ui.store.save.casino.bj ? 'play' : 'bet';            // bet -> dealing -> play -> asking -> done
    const betting = () => stage === 'bet' || stage === 'done';
    const bet = betSpot(ui, 'twentyOne', 34, 170, betting);
    const dealBtn = pbtn('deal', 116, 172, 'Deal', () => deal());
    const hitBtn = pbtn('hit', 98, 172, 'Hit: one more card', () => play('casinoHit'));
    const standBtn = pbtn('stand', 132, 172, 'Stand', () => play('casinoStand'));
    const totals = (me, them) => {
        myN.textContent = me.length ? `${handTotal(me)}` : '';
        theirN.textContent = them.length ? `${handTotal(them)}` : '';
    };
    const buttons = () => {
        show(dealBtn, betting());
        show(hitBtn, stage === 'play' || stage === 'asking');
        show(standBtn, stage === 'play' || stage === 'asking');
        hitBtn.disabled = standBtn.disabled = stage !== 'play';
        dealBtn.disabled = !betting();
        bet.rack.enable(betting());
    };

    // a hand left on the table: laid out again
    const left = ui.store.save.casino.bj;
    if (left) {
        stage = 'play';
        bets.twentyOne = left.bet;
        bet.shown();
        bet.stack.set(left.bet);
        for (const n of left.me) mine.add(n);
        dealer.add(left.up);
        dealer.add(null);
        totals(left.me, [left.up]);
        said.textContent = 'Hit or stand?';
    } else {
        bet.ready();
        said.textContent = 'Bet, then deal';
    }
    buttons();

    async function deal() {
        if (!betting() || !bet.ok()) return;
        stage = 'dealing';
        buttons();
        said.classList.remove('is-win');
        said.textContent = '';
        totals([], []);
        await Promise.all([mine.sweep(), dealer.sweep()]);
        const out = await ui.ask({ type: 'casinoDeal', bet: bets.twentyOne });
        if (!out) { stage = 'bet'; buttons(); said.textContent = 'Bet, then deal'; return; }
        const up = out.natural ? out.dealer[0] : out.up;
        await mine.add(out.me[0]);
        await dealer.add(up);
        await mine.add(out.me[1]);
        await dealer.add(null);
        totals(out.me, [up]);
        if (out.done) return end(out);
        stage = 'play';
        said.textContent = handTotal(out.me) === 21 ? '21!' : 'Hit or stand?';
        buttons();
    }

    async function play(type) {
        if (stage !== 'play') return;
        stage = 'asking';
        buttons();
        const out = await ui.ask({ type });
        if (!out) { stage = 'play'; buttons(); return; }
        if (type === 'casinoHit') {
            await mine.add(out.me[out.me.length - 1]);
            myN.textContent = `${handTotal(out.me)}`;
        }
        if (out.done) return end(out);
        stage = 'play';
        said.textContent = 'Hit or stand?';
        buttons();
    }

    /** The hand is over: the dealer's card turns, they draw, and the bet is paid. */
    async function end(out) {
        stage = 'asking';
        buttons();
        if (out.bust) {
            said.textContent = 'Over 21!';
        } else {
            await turn(dealer.cards[1], out.dealer[1]);
            theirN.textContent = `${handTotal(out.dealer.slice(0, 2))}`;
            for (const n of out.dealer.slice(2)) {
                if (!still()) await wait(320);
                await dealer.add(n);
                theirN.textContent = `${handTotal(out.dealer.slice(0, dealer.cards.length))}`;
            }
            const me = handTotal(out.me);
            const them = handTotal(out.dealer);
            said.textContent = out.natural && out.win > bets.twentyOne ? `21 in two! +${num(out.win)}`
                : out.win > bets.twentyOne ? (them > 21 ? `Dealer bust! +${num(out.win)}` : `You win! +${num(out.win)}`)
                    : out.win ? 'A tie: bet back' : `Dealer: ${them} to ${me}`;
        }
        said.classList.toggle('is-win', out.win > bets.twentyOne);
        await settle(bet.stack, bets.twentyOne, out.win);
        stage = 'done';
        await bet.ready();
        buttons();
    }

    return { el: bet.on(h('section', { class: 'screen casino casino--twentyone' }, pxTable('twentyone', LOOK.twentyone, layer, theirN, myN, said, ...bet.els, dealBtn, hitBtn, standBtn))), onSync: () => bet.rack.refresh() };
}

// ------------------------------------------------------------------ high or low
const DECK = [36, 86];
const SHOWN = [80, 86];

export function hiloScreen(ui) {
    preload(CARD_PICS());
    const H = C().hilo;
    const layer = h('div', { class: 'pcards' });
    let top = null;                               // the card turned up
    const said = says(80, 128, 'ptext--small', 120);
    // (a round left on the table is played on: its bet is already off the chips held, so the rack counts them all)
    let stage = ui.store.save.casino.hl ? 'guess' : 'bet';           // bet -> asking -> guess -> done
    const betting = () => stage === 'bet' || stage === 'done';
    const bet = betSpot(ui, 'hilo', 34, 168, betting);
    const dealBtn = pbtn('deal', 124, 86, 'Turn a card up', () => start());
    const hiBtn = pbtn('higher', 124, 72, 'Higher', () => guess('hi'));
    const loBtn = pbtn('lower', 124, 98, 'Lower', () => guess('lo'));
    const hiN = says(124, 82, 'ptext--tiny', 34);
    const loN = says(124, 108, 'ptext--tiny', 34);
    const potStack = chipStack(76, 179);                // (the pot's chips, in its box, as at the coin flip)
    const potN = says(112, 167, 'ptext--pot', 52);
    const steps = at(h('span', { class: 'psteps', 'aria-hidden': 'true' }, Array.from({ length: H.most }, () => h('i'))), 112, 177, 40, 5);
    const takeBtn = at(h('button', { type: 'button', class: 'phit phit--box', 'aria-label': 'Take the pot', onClick: () => take() }), 100.5, 172.5, 81, 25);

    /** The table as the round stands: its card, the pot, what each guess would make it, the buttons. */
    function draw() {
        const hl = ui.store.save.casino.hl;
        const guessing = stage === 'guess' && hl;
        show(dealBtn, betting());
        dealBtn.disabled = !betting();
        for (const [btn, n, g] of [[hiBtn, hiN, 'hi'], [loBtn, loN, 'lo']]) {
            show(btn, !!guessing);
            show(n, !!guessing);
            if (!guessing) continue;
            const wins = hiloWins(rankOf(hl.card), g);
            btn.disabled = !wins;
            n.textContent = wins ? `pot ${num(hiloPot(hl.pot, rankOf(hl.card), g, hl.bet))}` : '-';
        }
        potN.textContent = hl ? `Pot ${num(hl.pot)}` : '';
        [...steps.children].forEach((s, i) => s.classList.toggle('is-on', !!hl && i < hl.n));
        show(steps, !!hl);
        show(takeBtn, !!guessing && hl.n >= 1);
        bet.rack.enable(betting());
    }

    async function turnUp(n) {
        const c = cardAt(null, ...SHOWN);
        layer.append(c);
        const old = top;
        top = c;
        await flyIn(c, ...DECK, 220);
        await turn(c, n);
        old?.remove();
    }

    const left = ui.store.save.casino.hl;
    if (left) {
        stage = 'guess';
        bets.hilo = left.bet;
        bet.shown();
        potStack.set(left.pot);
        top = cardAt(left.card, ...SHOWN);
        layer.append(top);
        said.textContent = left.n ? 'Guess again, or take the pot' : 'Higher or lower?';
    } else {
        bet.ready();
        said.textContent = 'Bet, then turn a card up';
    }
    draw();

    async function start() {
        if (!betting() || !bet.ok()) return;
        stage = 'asking';
        draw();
        said.classList.remove('is-win');
        said.textContent = '';
        const out = await ui.ask({ type: 'casinoHiLo', bet: bets.hilo });
        if (!out) { stage = 'bet'; draw(); said.textContent = 'Bet, then turn a card up'; return; }
        bet.stack.clear();                              // (the bet goes into the pot)
        potStack.set(bets.hilo);
        await turnUp(out.card);
        stage = 'guess';
        said.textContent = 'Higher or lower?';
        draw();
    }

    async function guess(g) {
        if (stage !== 'guess') return;
        stage = 'asking';
        draw();
        const was = ui.store.save.casino.hl?.card;          // (the card the guess was on: once lost, the round is gone from the save)
        const out = await ui.ask({ type: 'casinoHiLo', guess: g });
        if (!out) { stage = 'guess'; draw(); return; }
        await turnUp(out.card);
        if (!out.right) {
            said.textContent = was != null && rankOf(out.card) === rankOf(was) ? 'The same: the pot is lost' : `${RANK_NAME(out.card)}: the pot is lost`;
            said.classList.remove('is-win');
            potN.textContent = '';
            await potStack.lose();
            return finish();
        }
        if (out.took) {
            said.textContent = `Five right! +${num(out.took)}`;
            said.classList.add('is-win');
            await paid();
            return finish();
        }
        said.textContent = 'Right! Again, or take it';
        stage = 'guess';
        draw();
        await potStack.set(out.pot);
    }

    async function take() {
        if (stage !== 'guess') return;
        stage = 'asking';
        draw();
        const out = await ui.ask({ type: 'casinoHiLo', take: true });
        if (!out) { stage = 'guess'; draw(); return; }
        said.textContent = `+${num(out.took)} chips!`;
        said.classList.add('is-win');
        await paid();
        finish();
    }
    async function paid() {
        potN.textContent = '';
        await potStack.back();                          // (the pot slides over to the player)
    }
    async function finish() {
        stage = 'done';
        draw();
        await bet.ready();
    }

    return { el: bet.on(h('section', { class: 'screen casino casino--hilo' }, pxTable('hilo', LOOK.hilo, layer, said, hiBtn, loBtn, hiN, loN, dealBtn, potStack.el, potN, steps, takeBtn, ...bet.els))), onSync: () => bet.rack.refresh() };
}

// ------------------------------------------------------------------ the dice
const DICE_AT = { dealer: [[68, 68], [92, 68]], me: [[68, 100], [92, 100]] };

export function diceScreen(ui) {
    preload(DIE_PICS());
    const D = C().dice;
    const dice = Object.fromEntries(Object.entries(DICE_AT).map(([who, spots]) => [who, spots.map(([x, y], i) => at(pix(`${ART}/die-${who === 'dealer' ? 'red-' : ''}${i ? 4 : 3}.png`, '', 'pdie'), x, y, 14, 14))]));
    const said = says(110, 172, 'ptext--small', 80);
    said.textContent = 'Bet, then pick one';
    let rolling = false;
    const bet = betSpot(ui, 'dice', 34, 172, () => !rolling);
    const calls = [['beat', 44, 'Bet on beating the dealer: pays 2.15 times'], ['doubles', 116, 'Bet on doubles: pays 5.5 times']].map(([on, x, label]) => at(h('button', { type: 'button', class: 'phit phit--oval', 'aria-label': label, onClick: () => roll(on) }), x, 133, 54, 24));
    bet.ready();
    const face = (el, who, n) => { el.src = `${ART}/die-${who === 'dealer' ? 'red-' : ''}${n}.png`; };

    async function roll(on) {
        if (rolling || !bet.ok()) return;
        rolling = true;
        calls.forEach((c) => { c.disabled = true; });
        bet.rack.enable(false);
        said.classList.remove('is-win');
        said.textContent = '';
        const out = await ui.ask({ type: 'casinoDice', bet: bets.dice, on });
        if (out) {
            // the dice tumble in: the player's from the near side, the dealer's from theirs, showing faces at random until they land
            for (const [who, got] of [['me', out.me], ['dealer', out.dealer]]) {
                const els = dice[who];
                if (!still()) {
                    const from = who === 'me' ? 260 : -260;
                    const t0 = performance.now();
                    const anims = els.map((el, i) => el.animate([{ translate: `${i ? 40 : -40}% ${from}%`, rotate: `${i ? -300 : 300}deg` }, { translate: '0 0', rotate: '0deg' }],
                        { duration: 620, easing: 'cubic-bezier(.2, .7, .3, 1)' }));
                    while (performance.now() - t0 < 560) {
                        els.forEach((el) => face(el, who, 1 + Math.floor(Math.random() * 6)));
                        await wait(70);
                    }
                    await Promise.all(anims.map((a) => a.finished));
                }
                els.forEach((el, i) => face(el, who, got[i]));
                if (!still()) await wait(200);
            }
            const mine = out.me[0] + out.me[1];
            const theirs = out.dealer[0] + out.dealer[1];
            said.textContent = out.win ? `+${num(out.win)} chips!` : on === 'beat' ? (mine === theirs ? `${mine} each: the house` : `${mine} to ${theirs}`) : 'No doubles';
            said.classList.toggle('is-win', !!out.win);
            await settle(bet.stack, bets.dice, out.win);
            await bet.ready();
        }
        rolling = false;
        calls.forEach((c) => { c.disabled = false; });
        bet.rack.enable(true);
    }

    return { el: bet.on(h('section', { class: 'screen casino casino--dice' }, pxTable('dice', LOOK.dice, ...dice.dealer, ...dice.me, ...calls, said, ...bet.els))), onSync: () => bet.rack.refresh() };
}

// ------------------------------------------------------------------ the creature duel
let duelPick = null;                             // what was put down last, while the page is open: { uid } or { lend: element }

/**
 * What can be put down: the player's creatures, one of each kind, by element and the rarest first; for an
 * element they have none of, the house's creature (lent: { lend }). Each { key, id, def, uid?, lend? }.
 */
function duelChoices(save) {
    const seen = new Map();
    for (const [uid, card] of Object.entries(save.cards)) {
        const def = CARDS[card.id];
        if (def?.kind === 'creature' && !seen.has(card.id)) seen.set(card.id, uid);
    }
    const mine = [...seen].map(([id, uid]) => ({ key: uid, id, uid, def: CARDS[id] }));
    return ELEMENTS.flatMap((el) => {
        const of = mine.filter((c) => c.def.element === el)
            .sort((a, b) => (RARITY[b.def.rarity]?.order ?? 0) - (RARITY[a.def.rarity]?.order ?? 0) || a.def.name.localeCompare(b.def.name));
        const id = houseCreature(el);
        return of.length || !id ? of : [{ key: `lend:${el}`, id, lend: el, def: CARDS[id] }];
    });
}

export function duelScreen(ui) {
    preload(DIE_PICS());
    const choices = () => duelChoices(ui.store.save);
    const chosen = () => choices().find((c) => (duelPick?.uid ? c.uid === duelPick.uid : c.lend && c.lend === duelPick?.lend)) || null;
    if (!chosen()) { const first = choices()[0]; duelPick = first ? (first.uid ? { uid: first.uid } : { lend: first.lend }) : null; }
    const theirs = at(h('div', { class: 'pduel-back' }), 80, 80, 50, 36);
    const theirArt = at(pix(`${ART}/card-back.png`, '', 'pduel-art'), 80, 80, 48, 36);
    theirArt.hidden = true;
    const mineBtn = at(h('button', { type: 'button', class: 'phit pduel-mine', 'aria-label': 'Choose the creature to put down', onClick: () => pick() }), 80, 132, 50, 36);
    const mineArt = pix('', '', 'pduel-art');
    mineBtn.append(mineArt);
    const els = { theirs: at(pix('', '', 'pduel-el'), 100, 68, 12, 12), mine: at(pix('', '', 'pduel-el'), 100, 120, 12, 12) };
    const dice = [at(pix(`${ART}/die-1.png`, '', 'pdie'), 122, 126, 14, 14), at(pix(`${ART}/die-red-1.png`, '', 'pdie'), 140, 126, 14, 14)];
    const said = says(102, 158, 'ptext--small', 84);
    const nameN = says(131, 86, 'ptext--tiny', 40);
    let busy = false;
    const bet = betSpot(ui, 'duel', 34, 172, () => !busy);
    const duelBtn = pbtn('duel', 122, 172, 'Duel', () => duel());
    const picker = h('div', { class: 'pduel-pick', hidden: true });
    const pickerAt = at(picker, 80, 112, 148, 176);

    const lentTag = at(h('span', { class: 'pduel-lent', hidden: true }, 'House'), 64, 145.5, 28, 7);
    function drawMine() {
        const c = chosen();
        const def = c?.def;
        mineArt.hidden = !def;
        els.mine.hidden = !def;
        lentTag.hidden = !c?.lend;
        if (def) {
            mineArt.src = `assets/art/${def.id}.png`;
            els.mine.src = `assets/icon/el-${def.element}-lg.png`;
            mineBtn.setAttribute('aria-label', `${def.name}${c.lend ? ', lent by the house' : ''}: choose another creature`);
        }
        said.textContent = 'Tap yours to change';
        said.classList.remove('is-win');
    }
    const reset = () => {
        theirArt.hidden = true;
        els.theirs.hidden = true;
        dice.forEach((d) => { d.hidden = true; });
        nameN.textContent = '';
        [theirs, theirArt, mineBtn].forEach((e) => e.classList.remove('is-won', 'is-lost'));
    };
    reset();
    drawMine();
    bet.ready();

    // the picker: one element at a time (its tab), sixteen creatures a page: it never needs scrolling
    const PAGE = 16;
    let tab = null;
    let page = 0;
    function pick() {
        if (busy) return;
        if (!picker.hidden) { picker.hidden = true; return; }
        tab = chosen()?.def.element || ELEMENTS[0];
        page = Math.max(0, Math.floor(choices().filter((c) => c.def.element === tab).findIndex((c) => c.key === chosen()?.key) / PAGE));
        drawPicker();
        picker.hidden = false;
    }
    function drawPicker() {
        const all = choices();
        const of = all.filter((c) => c.def.element === tab);
        const pages = Math.max(1, Math.ceil(of.length / PAGE));
        page = Math.min(page, pages - 1);
        const on = chosen()?.key;
        const tabs = h('div', { class: 'pduel-tabs', role: 'tablist' }, ELEMENTS.map((el) => h('button', {
            type: 'button', role: 'tab', class: `pduel-tab${el === tab ? ' is-on' : ''}`, 'aria-selected': `${el === tab}`, 'aria-label': `${NAME[el]}: ${all.filter((c) => c.def.element === el).length}`,
            onClick: () => { tab = el; page = 0; drawPicker(); },
        }, pix(`assets/icon/el-${el}-lg.png`, ''), h('small', null, `${all.filter((c) => c.def.element === el && !c.lend).length}`))));
        const arrow = (d, label) => h('button', { type: 'button', class: 'pduel-page', 'aria-label': label, disabled: page + d < 0 || page + d >= pages, onClick: () => { page += d; drawPicker(); } }, d < 0 ? '◀' : '▶');
        picker.replaceChildren(...[tabs, h('div', { class: 'pduel-pick-grid' },
            of.slice(page * PAGE, (page + 1) * PAGE).map((c) => h('button', { type: 'button', class: `pduel-pick-one${c.key === on ? ' is-on' : ''}`, title: c.lend ? `${c.def.name} (the house's)` : c.def.name,
                'aria-label': c.lend ? `${c.def.name}, lent by the house` : c.def.name,
                onClick: () => { duelPick = c.uid ? { uid: c.uid } : { lend: c.lend }; picker.hidden = true; reset(); drawMine(); } },
            pix(`assets/art/${c.def.id}.png`, ''), c.lend ? h('span', { class: 'pduel-pick-lent' }, 'House') : null))),
        pages > 1 ? h('div', { class: 'pduel-pages' }, arrow(-1, 'The page before'), h('span', null, `${page + 1} / ${pages}`), arrow(1, 'The next page'))
            : of.some((c) => c.lend) ? h('p', { class: 'pduel-pick-note' }, 'None of yours: the house lends one') : null].filter(Boolean));
    }

    async function duel() {
        if (busy || !duelPick || !bet.ok()) return;
        busy = true;
        duelBtn.disabled = true;
        bet.rack.enable(false);
        picker.hidden = true;
        reset();
        said.classList.remove('is-win');
        said.textContent = 'The dealer draws…';
        const out = await ui.ask({ type: 'casinoDuel', bet: bets.duel, ...duelPick });
        if (out) {
            const def = CARDS[out.theirs];
            theirArt.src = `assets/art/${out.theirs}.png`;
            if (!still()) await theirs.animate([{ scale: '1 1' }, { scale: '0 1' }], { duration: 140, easing: 'ease-in' }).finished;
            theirArt.hidden = false;
            els.theirs.src = `assets/icon/el-${out.element}-lg.png`;
            els.theirs.hidden = false;
            nameN.textContent = def?.name || '';
            if (!still()) await theirArt.animate([{ scale: '0 1' }, { scale: '1 1' }], { duration: 140, easing: 'ease-out' }).finished;
            if (!still()) await wait(350);
            const mine = CARDS[out.mine];
            if (out.by === 'element') {
                said.textContent = out.win ? `${NAME[mine.element]} beats ${NAME[out.element]}!` : `${NAME[out.element]} beats ${NAME[mine.element]}`;
            } else {
                said.textContent = mine.element === out.element ? 'Same element: dice!' : 'Even: dice!';
                if (!still()) await wait(500);
                dice.forEach((d) => { d.hidden = false; });
                if (!still()) {
                    const t0 = performance.now();
                    while (performance.now() - t0 < 520) {
                        dice[0].src = `${ART}/die-${1 + Math.floor(Math.random() * 6)}.png`;
                        dice[1].src = `${ART}/die-red-${1 + Math.floor(Math.random() * 6)}.png`;
                        await wait(70);
                    }
                }
                dice[0].src = `${ART}/die-${out.dice[0]}.png`;
                dice[1].src = `${ART}/die-red-${out.dice[1]}.png`;
            }
            (out.win ? [mineBtn] : [theirs, theirArt]).forEach((e) => e.classList.add('is-won'));
            (out.win ? [theirs, theirArt] : [mineBtn]).forEach((e) => e.classList.add('is-lost'));
            if (!still()) await wait(450);
            if (out.win) { said.textContent = `+${num(out.win)} chips!`; said.classList.add('is-win'); }
            await settle(bet.stack, bets.duel, out.win);
            await bet.ready();
        } else drawMine();
        busy = false;
        duelBtn.disabled = false;
        bet.rack.enable(true);
    }

    return { el: bet.on(h('section', { class: 'screen casino casino--duel' }, pxTable('duel', LOOK.duel, theirs, theirArt, mineBtn, els.theirs, els.mine, ...dice, nameN, lentTag, said, ...bet.els, duelBtn, pickerAt))), onSync: () => bet.rack.refresh() };
}

// ------------------------------------------------------------------ the bar
// A drink for chips, just for fun: the player holds it in the world (all see it) for a while, bubbles rising
// from it and a hiccup now and then (js/ui/world.js setDrink). Pixels of tools/art/casinogames.py bar_front.
const DRINK_X = [26, 62, 98, 134];
const minsLeft = (d) => Math.max(1, Math.ceil((d.until - now()) / 60000));

export function barScreen(ui) {
    const B = C().bar;
    const ids = Object.keys(B.drinks);
    const glasses = ids.map((id, i) => at(pix(`${ART}/drink-${id}.png`, '', 'pdrink'), DRINK_X[i], 93, 16, 22));
    const plates = ids.map((id, i) => at(h('button', { type: 'button', class: 'phit phit--plate pdrink-plate', onClick: () => order(id, i) },
        h('b', null, B.drinks[id].name.split(' ')[1]), h('small', null, `${B.drinks[id].chips} chips`)), DRINK_X[i], 127, 32, 22));
    const held = says(80, 160, 'ptext--gold', 120);
    const inHand = says(80, 173, 'ptext--small', 124);
    let pouring = false;

    async function order(id, i) {
        if (pouring) return;
        const r = ui.act({ type: 'casinoDrink', drink: id });
        if (!r) return;
        pouring = true;
        draw();
        const g = glasses[i];
        if (!still()) {                                              // (it slides across the counter to the player, and a new one is poured)
            await g.animate([{ transform: 'none', opacity: 1 }, { transform: 'translateY(60%) scale(1.6)', opacity: 0 }], { duration: 380, easing: 'ease-in' }).finished;
            await g.animate([{ transform: 'translateY(-40%)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 300, easing: 'ease-out' }).finished;
        }
        pouring = false;
    }
    function draw() {
        const s = ui.store.save;
        held.textContent = `${num(s.casino.chips)} chips`;
        const d = s.casino.drink && s.casino.drink.until > now() ? s.casino.drink : null;
        inHand.textContent = d ? `${B.drinks[d.id].name} in hand: ${minsLeft(d)} min` : 'In hand for 10 minutes';
        ids.forEach((id, i) => {
            plates[i].disabled = s.casino.chips < B.drinks[id].chips;
            plates[i].classList.toggle('is-on', d?.id === id);
            plates[i].setAttribute('aria-label', `${B.drinks[id].name}, ${B.drinks[id].chips} chips`);
        });
    }
    draw();
    const back = pix(`${ART}/bar-back.png`, '', 'ptable-felt');
    const keeper = at(pix(`${ART}/dealer-teal.png`, '', 'ptable-dealer'), 80, 84, 32, 36);
    const wrap = h('div', { class: 'ptable-wrap' }, h('div', { class: 'ptable' }, back, keeper, pix(`${ART}/bar-front.png`, '', 'ptable-felt pbar-front'), ...glasses, ...plates, held, inHand));
    return { el: h('section', { class: 'screen casino casino--bar' }, wrap), onSync: draw, inPlace: true };
}

// ------------------------------------------------------------------ what the places say in the room
export function casinoUpInfo(save) {
    const c = save.casino;
    const bet = (game) => ({ status: `Bet ${C()[game].bet[0]} to ${C()[game].bet[1]}` });
    return {
        roulette: bet('roulette'),
        twentyone: c.bj ? { status: 'Your hand is on the table' } : bet('twentyOne'),
        hilo: c.hl ? { status: `Pot ${num(c.hl.pot)} on the table` } : bet('hilo'),
        dice: bet('dice'),
        duel: bet('duel'),
        casinoboard: { status: 'Top players' },
        bar: c.drink && c.drink.until > now() ? { status: `${C().bar.drinks[c.drink.id].name} in hand` } : { status: 'Drinks for chips' },
    };
}
