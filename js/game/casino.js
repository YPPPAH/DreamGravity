// The casino's games (T.casino). Each is played with chips, and each gives back a little less than is
// bet over many rounds: returnOf works out exactly how much, and the tests hold every game to it.
//
// The luck of a round is never the save's: the page holds the save's seed and could work a seeded
// result out before betting. The server hands each casino move numbers of its own (`op.luck`, each in
// [0, 1)), and a move without them is refused, so the page cannot play one ahead of the server.
import { T } from '../data/tuning.js';
import { CARDS } from '../data/cards.js';

const C = () => T.casino;
export const SYMBOLS = () => Object.keys(C().slots.weight);
export const ELEMENTS = ['fire', 'water', 'earth', 'air'];

/** How many numbers of luck each move takes. */
export const LUCK = { casinoFlip: 1, casinoSlots: 3, casinoShell: 1, casinoWheel: 1,
    casinoRoulette: 1, casinoDeal: 4, casinoHit: 13, casinoStand: 12, casinoHiLo: 1, casinoDice: 4, casinoDuel: 4 };

/** A number from a server's 32-bit random number, mixed (so that even 1, 2, 3 give spread numbers), in [0, 1). */
export function luckOf(n) {
    let h = (n >>> 0) ^ 0x9e3779b9;
    h = Math.imul(h ^ (h >>> 16), 0x85ebca6b);
    h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
    h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
}

/** The move's luck, checked: `n` numbers in [0, 1). Throws when it has none (a page playing it by itself). */
export function luckFor(op, n) {
    const l = op.luck;
    if (!Array.isArray(l) || l.length < n || !l.slice(0, n).every((x) => typeof x === 'number' && x >= 0 && x < 1)) throw new Error('The casino only plays with the server.');
    return l.slice(0, n);
}

/** Whether `bet` is a whole number of chips within the game's [least, most]. */
export const betOk = (bet, [least, most]) => Number.isInteger(bet) && bet >= least && bet <= most;

/** What `bet` wins at `times` its size: rounded down, so a round never pays more than its odds. */
export const payOf = (bet, times) => Math.floor(bet * times + 1e-9);

// ------------------------------------------------------------------ the slot machine
/** The symbol a reel stops on, for a number of luck. */
export function reelOf(x) {
    const w = C().slots.weight;
    const total = Object.values(w).reduce((a, b) => a + b, 0);
    let at = x * total;
    for (const [sym, n] of Object.entries(w)) {
        if (at < n) return sym;
        at -= n;
    }
    return SYMBOLS()[SYMBOLS().length - 1];
}

/** What three reels pay, times the bet, and the line that pays it (null: none). */
export function slotsPay([a, b, c]) {
    const S = C().slots;
    const lines = [];
    if (a === b && b === c) lines.push({ times: S.three[a] ?? S.element, line: 'three' });
    const stars = [a, b, c].filter((s) => s === 'star').length;
    if (S.stars[stars]) lines.push({ times: S.stars[stars], line: 'stars' });
    if (a === b && ELEMENTS.includes(a)) lines.push({ times: S.pair, line: 'pair' });
    return lines.reduce((best, l) => (l.times > best.times ? l : best), { times: 0, line: null });
}

// ------------------------------------------------------------------ the Wheel of Fortune
/** The slice a spin stops on, for a number of luck. */
export const sliceOf = (x) => Math.min(C().wheel.slices.length - 1, Math.floor(x * C().wheel.slices.length));

// ------------------------------------------------------------------ roulette (upstairs)
// As it is played for real, with one zero: 37 pockets, 0 to 36, red and black. The table's numbers run in
// three columns, 1-2-3 in the first row, 34-35-36 in the last, the 0 over them. A bet covers some numbers
// and pays 36 times the bet over how many it covers (so every bet gives back 36 of each 37 chips).
export const POCKETS = 37;
/** The numbers round the wheel, from the 0, clockwise. */
export const WHEEL_ORDER = [0, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23, 10, 5, 24, 16, 33, 1, 20, 14, 31, 9, 22, 18, 29, 7, 28, 12, 35, 3, 26];
export const RED = new Set([1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36]);
export const numberOf = (x) => Math.min(POCKETS - 1, Math.floor(x * POCKETS));
export const colourOf = (n) => (n === 0 ? 'green' : RED.has(n) ? 'red' : 'black');
/**
 * Every bet there is, by its name: the numbers it covers. Inside, named by their numbers ('17', '17-20' a
 * split, '13-14-15' a street, '13-14-16-17' a corner, '13-…-18' a line of six, '0-1-2' with the 0);
 * outside: red, black, odd, even, low (1-18), high (19-36), the dozens and the columns.
 */
export const SPOTS = (() => {
    const out = {};
    const add = (nums) => { out[nums.join('-')] = nums; };
    const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
    for (let n = 0; n <= 36; n++) add([n]);
    for (let n = 1; n <= 36; n++) {
        if (n % 3) add([n, n + 1]);                                 // side by side
        if (n <= 33) add([n, n + 3]);                               // one over the other
        if (n % 3 === 1) add([n, n + 1, n + 2]);                    // a street: a row
        if (n % 3 && n <= 32) add([n, n + 1, n + 3, n + 4]);        // a corner
        if (n % 3 === 1 && n <= 31) add(range(n, n + 5));           // a line: two rows
    }
    for (const nums of [[0, 1], [0, 2], [0, 3], [0, 1, 2], [0, 2, 3]]) add(nums);
    const all = range(1, 36);
    Object.assign(out, {
        red: all.filter((n) => RED.has(n)), black: all.filter((n) => !RED.has(n)), odd: all.filter((n) => n % 2), even: all.filter((n) => n % 2 === 0),
        low: range(1, 18), high: range(19, 36), dozen1: range(1, 12), dozen2: range(13, 24), dozen3: range(25, 36),
        col1: all.filter((n) => n % 3 === 1), col2: all.filter((n) => n % 3 === 2), col3: all.filter((n) => n % 3 === 0),
    });
    return out;
})();
/** What a bet on `spot` gives back, times the bet, when the ball stops on `n` (0: it loses). */
export const roulettePays = (spot, n) => (SPOTS[spot]?.includes(n) ? 36 / SPOTS[spot].length : 0);

// ------------------------------------------------------------------ the creature duel
/** The creature the house lends for an element, to a player who has none of it: the first common one. */
export const houseCreature = (element) => Object.values(CARDS).find((c) => c.kind === 'creature' && c.element === element && c.rarity === 'common')?.id
    || Object.values(CARDS).find((c) => c.kind === 'creature' && c.element === element)?.id;

// ------------------------------------------------------------------ cards (Twenty-One, high or low)
// A card is a number 0..51: its rank 1..13 (1 is the Elder), its suit an element.
export const cardOf = (x) => Math.min(51, Math.floor(x * 52));
export const rankOf = (n) => (n % 13) + 1;
export const suitOf = (n) => ELEMENTS[Math.floor(n / 13)];
/** A Twenty-One hand's total: the ranks over 10 count 10, an Elder 11 when that does not go over 21. */
export function handTotal(cards) {
    let t = 0;
    let elder = false;
    for (const c of cards) {
        t += Math.min(10, rankOf(c));
        elder ||= rankOf(c) === 1;
    }
    return elder && t + 10 <= 21 ? t + 10 : t;
}
export const isNatural = (cards) => cards.length === 2 && handTotal(cards) === 21;
/** The dealer's hand: their card up, then cards from `luck` until it stands (17 or more). */
export function dealerHand(up, luck) {
    const hand = [up];
    for (let i = 0; handTotal(hand) < C().twentyOne.stands; i++) {
        // (twelve numbers are nearly always plenty: past them, more are mixed out of them)
        const x = i < luck.length ? luck[i] : luckOf(Math.floor(luck[i % luck.length] * 4294967296) + i);
        hand.push(cardOf(x));
    }
    return hand;
}

// ------------------------------------------------------------------ high or low
/** How many of the 13 ranks a guess wins on, from `rank` (the same rank loses). */
export const hiloWins = (rank, guess) => (guess === 'hi' ? 13 - rank : rank - 1);
/** The pot after a right guess: what the guess's chance pays, less the house's share, rounded down, at most the cap. */
export const hiloPot = (pot, rank, guess, bet) => Math.min(bet * C().hilo.cap, payOf(pot, (C().hilo.keep * 13) / hiloWins(rank, guess)));

// ------------------------------------------------------------------ what each game gives back
/**
 * What a game gives back for every chip bet, over many rounds, worked out exactly (not played): below 1
 * is the house's share. `bet` matters, as wins are rounded down. The coin flip: one flip; the wheel: what
 * its prizes are worth in chips, a pack at `packChips` (its worth in coins ÷ T.casino.chipCoins).
 */
export function returnOf(game, bet, packChips = {}, luck = 0) {
    // `luck`: a Luck level's points on the win (js/game/luck.js; the casino's are at most T.luck.casino.most): the games
    // with one chance to win take them (flip, shell, dice, the duel's dice-off); the others are as they are
    const e = luck / 100;
    if (game === 'flip') return (0.5 + e) * payOf(bet, C().flip.pays) / bet;
    if (game === 'shell') return (1 / 3 + e) * payOf(bet, C().shell.pays) / bet;
    if (game === 'slots') {
        const w = C().slots.weight;
        const total = Object.values(w).reduce((a, b) => a + b, 0);
        let back = 0;
        for (const a of SYMBOLS()) for (const b of SYMBOLS()) for (const c of SYMBOLS()) back += (w[a] * w[b] * w[c]) / total ** 3 * payOf(bet, slotsPay([a, b, c]).times);
        return back / bet;
    }
    if (game === 'roulette') {
        // the best of every bet there is (they are all the same: 36 of each 37)
        return Math.max(...Object.keys(SPOTS).map((spot) => {
            let back = 0;
            for (let n = 0; n < POCKETS; n++) back += payOf(bet, roulettePays(spot, n));
            return back / POCKETS / bet;
        }));
    }
    if (game === 'twentyOne') return twentyOneReturn(bet);
    if (game === 'hilo') {
        // one guess, the best one there is from any card
        let most = 0;
        for (let r = 1; r <= 13; r++) for (const g of ['hi', 'lo']) if (hiloWins(r, g)) most = Math.max(most, (hiloWins(r, g) / 13) * hiloPot(bet, r, g, bet) / bet);
        return most;
    }
    if (game === 'diceBeat') return (575 / 1296 + e) * payOf(bet, C().dice.beat) / bet;          // (of 1,296 rolls of four dice, 575 beat the dealer)
    if (game === 'diceDoubles') return (1 / 6 + e) * payOf(bet, C().dice.doubles) / bet;
    if (game === 'duel') return (0.5 + e / 2) * payOf(bet, C().duel.pays) / bet;          // (half the duels are the dice-off's)
    if (game === 'wheel') {
        const s = C().wheel.slices;
        return s.reduce((sum, x) => sum + (x.chips || packChips[x.pack] || 0), 0) / s.length / C().wheel.cost;
    }
    throw new Error(`no such game: ${game}`);
}

/**
 * Twenty-One played as well as it can be (to hit or to stand, whichever gives back more, every time):
 * what it gives back for each chip. The deck never runs out (each card is drawn on its own), as in play.
 */
function twentyOneReturn(bet) {
    const P = Array(11).fill(0);
    for (let r = 1; r <= 13; r++) P[Math.min(10, r)] += 1 / 13;
    const best = (t, elder) => (elder && t + 10 <= 21 ? t + 10 : t);
    const stands = C().twentyOne.stands;
    const win = payOf(bet, C().twentyOne.win) / bet;
    const natural = payOf(bet, C().twentyOne.natural) / bet;
    const dealerMemo = new Map();
    const dealer = (t, elder) => {
        const k = `${t},${elder}`;
        if (dealerMemo.has(k)) return dealerMemo.get(k);
        let out;
        if (t > 21) out = { bust: 1 };
        else if (best(t, elder) >= stands) out = { [best(t, elder)]: 1 };
        else {
            out = {};
            for (let v = 1; v <= 10; v++) for (const [kk, p] of Object.entries(dealer(t + v, elder || v === 1))) out[kk] = (out[kk] || 0) + P[v] * p;
        }
        dealerMemo.set(k, out);
        return out;
    };
    let total = 0;
    for (let up = 1; up <= 10; up++) {
        const dist = dealer(up, up === 1);
        const stand = (me) => Object.entries(dist).reduce((e, [k, p]) => e + p * (k === 'bust' || +k < me ? win : +k === me ? 1 : 0), 0);
        const memo = new Map();
        const play = (t, elder) => {
            if (t > 21) return 0;
            const k = `${t},${elder}`;
            if (memo.has(k)) return memo.get(k);
            const st = stand(best(t, elder));
            let hit = 0;
            if (best(t, elder) < 21) for (let v = 1; v <= 10; v++) hit += P[v] * play(t + v, elder || v === 1);
            const r = Math.max(st, hit);
            memo.set(k, r);
            return r;
        };
        for (let a = 1; a <= 10; a++) for (let b = 1; b <= 10; b++) {
            const elder = a === 1 || b === 1;
            let x;
            if (best(a + b, elder) === 21) {
                const both = up === 1 ? P[10] : up === 10 ? P[1] : 0;           // (the dealer's two cards make 21 too: a push)
                x = both + (1 - both) * natural;
            } else x = play(a + b, elder);
            total += P[up] * P[a] * P[b] * x;
        }
    }
    return total;
}

// ------------------------------------------------------------------ the player's chips
/** The casino's part of a save as it is today: the day's count of chips cashed out starts again each day. */
export function casinoToday(s, dateKey) {
    if (s.casino.day !== dateKey) s.casino = { ...s.casino, day: dateKey, cashed: 0 };
    return s.casino;
}

/** How many more chips can be cashed out today. */
export const canCash = (s, dateKey) => Math.max(0, C().cashCap - (s.casino.day === dateKey ? s.casino.cashed : 0));

/** Whether today's free spin of the wheel is still to be had (for a player with a confirmed email). */
export const freeSpin = (s, dateKey) => s.casino.spun !== dateKey;

// ------------------------------------------------------------------ the leaderboard's numbers
// What a player did at the tables, of the day (`today`, its day `d`) and of all time (`ever`): the chips
// bet (`bet`), won less bet (`net`), and the most a single round won over its bet (`win`, at `game`).
const blank = () => ({ bet: 0, net: 0, win: 0, game: null });
const todayOf = (s, dateKey) => {
    if (s.casino.today?.d !== dateKey) s.casino.today = { d: dateKey, ...blank() };
    if (!s.casino.ever) s.casino.ever = blank();
    return [s.casino.today, s.casino.ever];
};
/** Counts chips put on a game (their bet: the round's stake, once). */
export function casinoStaked(s, dateKey, n) {
    for (const t of todayOf(s, dateKey)) { t.bet += n; t.net -= n; }
}
/**
 * Counts what a round paid (`paid` chips, its stake `bet`, at `game`), at its end. A round started on an earlier day
 * (`from`: a coin flip's pot left on the table over midnight) counts on that day, as its stake did: never on the new
 * day's tab, which never had its stake.
 */
export function casinoPaid(s, dateKey, game, bet, paid, from = dateKey) {
    if (from !== dateKey && !s.casino.ever) s.casino.ever = blank();
    const rows = from === dateKey ? todayOf(s, dateKey) : [...(s.casino.today?.d === from ? [s.casino.today] : []), s.casino.ever];
    for (const t of rows) {
        t.net += paid;
        if (paid - bet > t.win) { t.win = paid - bet; t.game = game; }
    }
}
/** A save's numbers on the casino's leaderboard: of `dateKey` (null: nothing bet that day) and of all time. */
export function casinoStats(save, dateKey) {
    const t = save.casino?.today;
    const e = save.casino?.ever;
    return {
        day: t && t.d === dateKey && t.bet > 0 ? { bet: t.bet, net: t.net, win: t.win, game: t.game } : null,
        ever: e && e.bet > 0 ? { bet: e.bet, net: e.net, win: e.win, game: e.game } : null,
    };
}
/**
 * The leaderboard's tabs, each comparing two rows ({ bet, net, win }), the first first: Biggest win; Net
 * won (then the most bet); Most bet. Rows even on it share a place. (tools/supabase/schema.sql orders them the same.)
 */
export const CASINO_BOARDS = {
    win: (a, b) => b.win - a.win,
    net: (a, b) => b.net - a.net || b.bet - a.bet,
    bet: (a, b) => b.bet - a.bet,
};
/** A tab's rows in order, each with its place `k` (1, 1, 3: rows even share one; in the list by account). */
export function casinoRanks(rows, tab) {
    const order = CASINO_BOARDS[tab];
    const sorted = rows.slice().sort((a, b) => order(a, b) || (a.user < b.user ? -1 : a.user > b.user ? 1 : 0));
    let k = 0;
    return sorted.map((r, i) => { if (!i || order(sorted[i - 1], r)) k = i + 1; return { ...r, k }; });
}
/** The games, as the leaderboard names them. */
export const GAME_NAMES = { slots: 'Slots', shell: 'Shell game', flip: 'Coin flip', wheel: 'Wheel', roulette: 'Roulette', twentyone: 'Twenty-One', hilo: 'High or low', dice: 'Dice', duel: 'Creature duel' };
