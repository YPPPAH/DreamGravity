// The casino's upper floor (js/game/casino.js): the element wheel, Twenty-One, high or low, the dice and
// the creature duel. Each is a pixel picture of its table (tools/art/casinogames.py) with what moves laid
// over it at the same pixels, like the ground floor's tables (js/ui/screens/casino.js, whose pieces these use):
// the cards come out of the shoe or the deck and turn over, the dice tumble, the dealer's creature turns up.
//
// Every result comes from the server (ui.ask); a hand of Twenty-One or a round of high or low left on the
// table is in the save, and is laid out again when the table is opened.
import { T, RARITY } from '../../data/tuning.js';
import { CARDS } from '../../data/cards.js';
import { POCKETS, pocketElement, rankOf, handTotal, hiloWins, hiloPot, ELEMENTS } from '../../game/casino.js';
import { h, pix, num, wait } from '../dom.js';
import { bets, still, ART, noChips, addChip, keptBet, tooSmall, chipRack, at, pxTable, chipStack, says } from './casino.js';

const C = () => T.casino;
/** Each table's dealer (tools/art/casinotables.py DEALERS), as in the room (tools/art/casinoup.py). */
const LOOK = { roulette: 'gold', twentyone: 'blue', hilo: 'green', dice: 'red', duel: 'purple' };
const NAME = { fire: 'Fire', water: 'Water', earth: 'Earth', air: 'Air', gold: 'Gold' };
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
const RANK_NAME = (n) => ({ 1: 'Elder', 11: 'J', 12: 'Q', 13: 'K' }[rankOf(n)] || `${rankOf(n)}`);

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

/** The bet's ring: the chips on it, a press takes them all back, and its number under it. */
function betSpot(ui, game, x, y, betting) {
    const stack = chipStack(x, y + 2);
    const btn = at(h('button', { type: 'button', class: 'phit phit--ring', 'aria-label': 'Change the bet' }), x, y, 30, 20);
    const n = says(x, y + 13, 'ptext--small', 30);
    const shown = () => { n.textContent = `${bets[game]}`; };
    const rack = chipRack((v) => { if (betting() && addChip(ui, game, v)) { shown(); stack.add(v); } });
    btn.addEventListener('click', () => { if (betting() && bets[game]) { bets[game] = 0; shown(); stack.back(); } });
    return {
        stack, rack, els: [stack.el, btn, n, ...rack.els],
        /** The last bet again on the felt (as long as the chips held cover it). */
        ready() { keptBet(ui, game); shown(); return stack.set(bets[game]); },
        /** Whether the bet can be made: big enough, and held. */
        ok: () => !tooSmall(ui, game) && !noChips(ui, bets[game]),
        shown,
    };
}

// ------------------------------------------------------------------ the element wheel
// Pixels of its picture (tools/art/casinogames.py ROULETTE_*).
const WHEEL_AT = [48, 78, 64];
const ONE = [0, 1, 2, 3].map((i) => [14 + i * 33, 114, 31, 21]);
const TWO = [0, 1, 2, 3, 4, 5].map((i) => [14 + i * 22, 138, 20, 19]);
const GOLD_BOX = [14, 161, 45, 27];
const PAIRS = ELEMENTS.flatMap((a, i) => ELEMENTS.slice(i + 1).map((b) => `${a}+${b}`));
const POCKET_RGB = { fire: [0xe0, 0x40, 0x2a], water: [0x2f, 0x7f, 0xd0], earth: [0x8a, 0x5a, 0x30], air: [0xd8, 0xec, 0xff], gold: [0xf8, 0xc8, 0x38] };
const PX = 128;                                   // (the wheel is drawn two pixels to each of the table's)

/** Draws the wheel turned `turn` degrees, the ball at `ball` degrees, `r` from the middle (its own pixels), the pocket `lit` lit. */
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
    return (turn, ball, r, lit = -1) => {
        const px = img.data;
        for (let y = 0; y < PX; y++) {
            for (let x = 0; x < PX; x++) {
                const dx = x + 0.5 - c0;
                const dy = y + 0.5 - c0;
                const d = Math.hypot(dx, dy);
                const i = (y * PX + x) * 4;
                let col = null;
                if (d <= 63) {
                    if (d > 61) col = INK;
                    else if (d > 56) col = dx + dy < -40 ? WOOD_L : dx + dy > 40 ? WOOD_D : WOOD;                   // the rim
                    else if (d > 46) col = d > 55 ? INK : [0x3a, 0x22, 0x12];                                        // the ball's track
                    else if (d > 30) {                                                                                // the pockets
                        const deg = ((((Math.atan2(dx, -dy) * 180) / Math.PI - turn) % 360) + 720) % 360;
                        const k = Math.floor(deg / step) % POCKETS;
                        const off = Math.abs(deg - (k + 0.5) * step);
                        col = POCKET_RGB[pocketElement(k)];
                        if (k === lit) col = col.map((v) => Math.min(255, v + 60));
                        if (((step / 2 - off) * d * Math.PI) / 180 < 1 || d > 45 || d < 31.5) col = d > 45 || d < 31.5 ? GOLD_D : GOLD;
                        else if (d > 42) col = col.map((v) => v * 0.75);
                    } else if (d > 10) {                                                                              // the cone, its spokes
                        const deg = ((((Math.atan2(dx, -dy) * 180) / Math.PI - turn) % 90) + 90) % 90;
                        col = deg < 6 ? GOLD : dx + dy < 0 ? WOOD_L : WOOD;
                    } else col = d > 8.5 ? INK : dx + dy < -4 ? [0xff, 0xf0, 0xa0] : GOLD;                            // the hub
                }
                if (col) { px[i] = col[0]; px[i + 1] = col[1]; px[i + 2] = col[2]; px[i + 3] = 255; } else px[i + 3] = 0;
            }
        }
        // the ball: white, a shade at its foot
        const bx = c0 + Math.sin((ball * Math.PI) / 180) * r;
        const by = c0 - Math.cos((ball * Math.PI) / 180) * r;
        for (let oy = -3; oy <= 3; oy++) for (let ox = -3; ox <= 3; ox++) {
            const dd = Math.hypot(ox, oy);
            if (dd > 3.2) continue;
            const i = ((Math.round(by) + oy) * PX + Math.round(bx) + ox) * 4;
            const c = dd > 2.3 ? INK : ox + oy < -1 ? [0xff, 0xff, 0xff] : ox + oy > 1 ? [0xc0, 0xc0, 0xd0] : [0xf0, 0xf0, 0xf8];
            px[i] = c[0]; px[i + 1] = c[1]; px[i + 2] = c[2]; px[i + 3] = 255;
        }
        ctx.putImageData(img, 0, 0);
    };
}

export function rouletteScreen(ui) {
    const canvas = at(h('canvas', { class: 'wheel-px', width: PX, height: PX, role: 'img', 'aria-label': 'The element wheel' }), ...WHEEL_AT, WHEEL_AT[2]);
    const paint = roulettePainter(canvas);
    let turn = 0;
    let ball = 0;
    paint(turn, ball, 50);
    let on = 'fire';
    let spinning = false;
    const spots = {};
    const spot = (id, [x, y, w, hh], label) => {
        spots[id] = at(h('button', { type: 'button', class: 'phit pspot', 'aria-label': label, 'aria-pressed': 'false', onClick: () => choose(id) }), x + w / 2, y + hh / 2, w, hh);
        return spots[id];
    };
    ELEMENTS.forEach((e, i) => spot(e, ONE[i], `Bet on ${NAME[e]}: pays 4 times`));
    PAIRS.forEach((p, i) => spot(p, TWO[i], `Bet on ${p.split('+').map((e) => NAME[e]).join(' or ')}: pays 2 times`));
    spot('gold', GOLD_BOX, 'Bet on gold: pays 20 times');
    const choose = (id) => {
        if (spinning) return;
        on = id;
        for (const [k, el] of Object.entries(spots)) { el.classList.toggle('is-on', k === id); el.setAttribute('aria-pressed', `${k === id}`); }
    };
    choose(on);
    const result = at(pix(`assets/icon/el-fire-lg.png`, '', 'proll-el'), 117, 84, 18, 18);
    result.hidden = true;
    const said = says(117, 99, 'ptext--small', 48);
    said.textContent = 'Pick, bet, spin';
    const bet = betSpot(ui, 'roulette', 80, 173, () => !spinning);
    const spinBtn = pbtn('spin', 126, 173, 'Spin', () => spin());
    bet.ready();

    async function spin() {
        if (spinning || !bet.ok()) return;
        spinning = true;
        spinBtn.disabled = true;
        bet.rack.enable(false);
        said.textContent = 'No more bets…';
        said.classList.remove('is-win');
        result.hidden = true;
        const ask = ui.ask({ type: 'casinoRoulette', bet: bets.roulette, on });
        // the wheel turns one way, the ball runs round the other, until the answer: then both slow, the ball drops in its pocket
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
                paint(turn, ball, 50.5);
            }
        } else await ask;
        if (!out) { said.textContent = 'Pick, bet, spin'; spinning = false; spinBtn.disabled = false; bet.rack.enable(true); return; }
        const step = 360 / POCKETS;
        const ms = still() ? 0 : 2600;
        const turnTo = turn + 160;
        // where the pocket will be when the wheel stops, and the ball a turn and more round to it (going the other way)
        const stopAt = (turnTo + (out.pocket + 0.5) * step) % 360;
        let ballTo = stopAt;
        while (ballTo > ball - 400) ballTo -= 360;
        const [t, b] = [turn, ball];
        const s0 = performance.now();
        for (;;) {
            const k = ms ? Math.min(1, (performance.now() - s0) / ms) : 1;
            const e = 1 - (1 - k) ** 3;
            turn = t + (turnTo - t) * e;
            ball = b + (ballTo - b) * e;
            const r = k < 0.55 ? 50.5 : 50.5 - (k - 0.55) / 0.45 * 12.5 + (k > 0.7 && k < 0.85 ? Math.sin((k - 0.7) * 40) * 1.6 : 0);   // (it drops, rattles, settles)
            paint(turn, ball, Math.max(38, r), k === 1 ? out.pocket : -1);
            if (k === 1) break;
            await new Promise(requestAnimationFrame);
        }
        result.src = out.got === 'gold' ? 'assets/icon/coin.png' : `assets/icon/el-${out.got}-lg.png`;
        result.hidden = false;
        said.textContent = out.win ? `+${num(out.win)} chips!` : NAME[out.got];
        said.classList.toggle('is-win', !!out.win);
        await settle(bet.stack, bets.roulette, out.win);
        await bet.ready();
        spinning = false;
        spinBtn.disabled = false;
        bet.rack.enable(true);
    }

    return { el: h('section', { class: 'screen casino casino--roulette' }, pxTable('roulette', LOOK.roulette, canvas, result, said, ...Object.values(spots), ...bet.els, spinBtn)), onSync: () => {} };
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
    const said = says(98, 156, 'ptext--small', 100);
    let stage = 'bet';                           // bet -> dealing -> play -> asking -> done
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
                : out.win > bets.twentyOne ? (them > 21 ? `Dealer over 21! +${num(out.win)}` : `You win! +${num(out.win)}`)
                    : out.win ? 'A tie: your bet back' : `Dealer wins, ${them} to ${me}`;
        }
        said.classList.toggle('is-win', out.win > bets.twentyOne);
        await settle(bet.stack, bets.twentyOne, out.win);
        stage = 'done';
        await bet.ready();
        buttons();
    }

    return { el: h('section', { class: 'screen casino casino--twentyone' }, pxTable('twentyone', LOOK.twentyone, layer, theirN, myN, said, ...bet.els, dealBtn, hitBtn, standBtn)), onSync: () => {} };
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
    let stage = 'bet';                           // bet -> asking -> guess -> done
    const betting = () => stage === 'bet' || stage === 'done';
    const bet = betSpot(ui, 'hilo', 34, 168, betting);
    const dealBtn = pbtn('deal', 124, 86, 'Turn a card up', () => start());
    const hiBtn = pbtn('higher', 124, 72, 'Higher', () => guess('hi'));
    const loBtn = pbtn('lower', 124, 98, 'Lower', () => guess('lo'));
    const hiN = says(124, 82, 'ptext--tiny', 34);
    const loN = says(124, 108, 'ptext--tiny', 34);
    const potN = says(100, 168, 'ptext--pot', 76);
    const steps = at(h('span', { class: 'psteps', 'aria-hidden': 'true' }, Array.from({ length: H.most }, () => h('i'))), 100, 177, 40, 5);
    const takeBtn = at(h('button', { type: 'button', class: 'phit phit--box', 'aria-label': 'Take the pot', onClick: () => take() }), 100, 172, 80, 24);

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
        bet.stack.set(left.bet);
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
        await turnUp(out.card);
        stage = 'guess';
        said.textContent = 'Higher or lower?';
        draw();
    }

    async function guess(g) {
        if (stage !== 'guess') return;
        stage = 'asking';
        draw();
        const out = await ui.ask({ type: 'casinoHiLo', guess: g });
        if (!out) { stage = 'guess'; draw(); return; }
        await turnUp(out.card);
        if (!out.right) {
            said.textContent = rankOf(out.card) === rankOf(ui.store.save.casino.hl?.card ?? -1) ? 'The same: the pot is lost' : `${RANK_NAME(out.card)}: the pot is lost`;
            said.classList.remove('is-win');
            potN.textContent = '';
            await bet.stack.lose();
            return finish();
        }
        if (out.took) {
            said.textContent = `Five right! +${num(out.took)}`;
            said.classList.add('is-win');
            await paid(out.took);
            return finish();
        }
        said.textContent = 'Right! Again, or take it';
        stage = 'guess';
        draw();
    }

    async function take() {
        if (stage !== 'guess') return;
        stage = 'asking';
        draw();
        const out = await ui.ask({ type: 'casinoHiLo', take: true });
        if (!out) { stage = 'guess'; draw(); return; }
        said.textContent = `+${num(out.took)} chips!`;
        said.classList.add('is-win');
        await paid(out.took);
        finish();
    }
    async function paid(n) {
        potN.textContent = '';
        await settle(bet.stack, bets.hilo, n);
    }
    async function finish() {
        stage = 'done';
        draw();
        await bet.ready();
    }

    return { el: h('section', { class: 'screen casino casino--hilo' }, pxTable('hilo', LOOK.hilo, layer, said, hiBtn, loBtn, hiN, loN, dealBtn, potN, steps, takeBtn, ...bet.els)), onSync: () => {} };
}

// ------------------------------------------------------------------ the dice
const DICE_AT = { dealer: [[68, 72], [92, 72]], me: [[68, 104], [92, 104]] };

export function diceScreen(ui) {
    preload(DIE_PICS());
    const D = C().dice;
    const dice = Object.fromEntries(Object.entries(DICE_AT).map(([who, spots]) => [who, spots.map(([x, y], i) => at(pix(`${ART}/die-${who === 'dealer' ? 'red-' : ''}${i ? 4 : 3}.png`, '', 'pdie'), x, y, 14, 14))]));
    const said = says(110, 172, 'ptext--small', 80);
    said.textContent = 'Bet, then pick one';
    let rolling = false;
    const bet = betSpot(ui, 'dice', 34, 172, () => !rolling);
    const calls = [['beat', 44, 'Bet on beating the dealer: pays 2.15 times'], ['doubles', 116, 'Bet on doubles: pays 5.5 times']].map(([on, x, label]) => at(h('button', { type: 'button', class: 'phit phit--oval', 'aria-label': label, onClick: () => roll(on) }), x, 140, 54, 26));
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

    return { el: h('section', { class: 'screen casino casino--dice' }, pxTable('dice', LOOK.dice, ...dice.dealer, ...dice.me, ...calls, said, ...bet.els)), onSync: () => {} };
}

// ------------------------------------------------------------------ the creature duel
let duelUid = null;                              // the creature put down last, while the page is open

/** The player's creatures, one of each kind, the rarest first. */
function myCreatures(save) {
    const seen = new Map();
    for (const [uid, card] of Object.entries(save.cards)) {
        const def = CARDS[card.id];
        if (def?.kind === 'creature' && !seen.has(card.id)) seen.set(card.id, uid);
    }
    return [...seen].map(([id, uid]) => ({ id, uid, def: CARDS[id] }))
        .sort((a, b) => (RARITY[b.def.rarity]?.order ?? 0) - (RARITY[a.def.rarity]?.order ?? 0) || a.def.name.localeCompare(b.def.name));
}

export function duelScreen(ui) {
    preload(DIE_PICS());
    const creatures = () => myCreatures(ui.store.save);
    if (!duelUid || !ui.store.save.cards[duelUid]) duelUid = creatures()[0]?.uid || null;
    const theirs = at(h('div', { class: 'pduel-back' }), 80, 79.5, 50, 36);
    const theirArt = at(pix(`${ART}/card-back.png`, '', 'pduel-art'), 80, 79.5, 48, 36);
    theirArt.hidden = true;
    const mineBtn = at(h('button', { type: 'button', class: 'phit pduel-mine', 'aria-label': 'Choose the creature to put down', onClick: () => pick() }), 80, 131.5, 50, 36);
    const mineArt = pix('', '', 'pduel-art');
    mineBtn.append(mineArt);
    const els = { theirs: at(pix('', '', 'pduel-el'), 100, 68, 12, 12), mine: at(pix('', '', 'pduel-el'), 100, 120, 12, 12) };
    const dice = [at(pix(`${ART}/die-1.png`, '', 'pdie'), 122, 126, 14, 14), at(pix(`${ART}/die-red-1.png`, '', 'pdie'), 140, 126, 14, 14)];
    const said = says(80, 158, 'ptext--small', 130);
    const nameN = says(131, 86, 'ptext--tiny', 40);
    let busy = false;
    const bet = betSpot(ui, 'duel', 34, 172, () => !busy);
    const duelBtn = pbtn('duel', 122, 172, 'Duel', () => duel());
    const picker = h('div', { class: 'pduel-pick', hidden: true });
    const pickerAt = at(picker, 80, 112, 148, 176);

    function drawMine() {
        const card = ui.store.save.cards[duelUid];
        const def = card && CARDS[card.id];
        mineArt.hidden = !def;
        els.mine.hidden = !def;
        if (def) {
            mineArt.src = `assets/art/${def.id}.png`;
            els.mine.src = `assets/icon/el-${def.element}-lg.png`;
            mineBtn.setAttribute('aria-label', `${def.name}: choose another creature`);
        }
        said.textContent = def ? 'Tap your creature to change it' : 'You have no creature to put down';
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

    function pick() {
        if (busy) return;
        if (!picker.hidden) { picker.hidden = true; return; }
        picker.replaceChildren(h('p', { class: 'pduel-pick-title' }, 'Put down a creature'), h('div', { class: 'pduel-pick-grid' },
            creatures().map(({ uid, def }) => h('button', { type: 'button', class: `pduel-pick-one${uid === duelUid ? ' is-on' : ''}`, title: def.name, 'aria-label': def.name,
                onClick: () => { duelUid = uid; picker.hidden = true; reset(); drawMine(); } },
            pix(`assets/art/${def.id}.png`, ''), pix(`assets/icon/el-${def.element}-lg.png`, '', 'pduel-pick-el')))));
        picker.hidden = false;
    }

    async function duel() {
        if (busy || !duelUid || !bet.ok()) return;
        busy = true;
        duelBtn.disabled = true;
        bet.rack.enable(false);
        picker.hidden = true;
        reset();
        said.classList.remove('is-win');
        said.textContent = 'The dealer draws…';
        const out = await ui.ask({ type: 'casinoDuel', bet: bets.duel, uid: duelUid });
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
                said.textContent = mine.element === out.element ? 'The same element: dice!' : 'Neither is stronger: dice!';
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

    return { el: h('section', { class: 'screen casino casino--duel' }, pxTable('duel', LOOK.duel, theirs, theirArt, mineBtn, els.theirs, els.mine, ...dice, nameN, said, ...bet.els, duelBtn, pickerAt)), onSync: () => {} };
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
    };
}
