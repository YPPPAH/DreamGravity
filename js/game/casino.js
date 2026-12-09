// The casino's games (T.casino). Each is played with chips, and each gives back a little less than is
// bet over many rounds: returnOf works out exactly how much, and the tests hold every game to it.
//
// The luck of a round is never the save's: the page holds the save's seed and could work a seeded
// result out before betting. The server hands each casino move numbers of its own (`op.luck`, each in
// [0, 1)), and a move without them is refused, so the page cannot play one ahead of the server.
import { T } from '../data/tuning.js';

const C = () => T.casino;
export const SYMBOLS = () => Object.keys(C().slots.weight);
export const ELEMENTS = ['fire', 'water', 'earth', 'air'];

/** How many numbers of luck each move takes. */
export const LUCK = { casinoFlip: 1, casinoSlots: 3, casinoShell: 1, casinoWheel: 1 };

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

// ------------------------------------------------------------------ what each game gives back
/**
 * What a game gives back for every chip bet, over many rounds, worked out exactly (not played): below 1
 * is the house's share. `bet` matters, as wins are rounded down. The coin flip: one flip; the wheel: what
 * its prizes are worth in chips, a pack at `packChips` (its worth in coins ÷ T.casino.chipCoins).
 */
export function returnOf(game, bet, packChips = {}) {
    if (game === 'flip') return payOf(bet, C().flip.pays) / 2 / bet;
    if (game === 'shell') return payOf(bet, C().shell.pays) / 3 / bet;
    if (game === 'slots') {
        const w = C().slots.weight;
        const total = Object.values(w).reduce((a, b) => a + b, 0);
        let back = 0;
        for (const a of SYMBOLS()) for (const b of SYMBOLS()) for (const c of SYMBOLS()) back += (w[a] * w[b] * w[c]) / total ** 3 * payOf(bet, slotsPay([a, b, c]).times);
        return back / bet;
    }
    if (game === 'wheel') {
        const s = C().wheel.slices;
        return s.reduce((sum, x) => sum + (x.chips || packChips[x.pack] || 0), 0) / s.length / C().wheel.cost;
    }
    throw new Error(`no such game: ${game}`);
}

// ------------------------------------------------------------------ the player's chips
/** The casino's part of a save as it is today: the day's count of chips bought starts again each day. */
export function casinoToday(s, dateKey) {
    if (s.casino.day !== dateKey) s.casino = { ...s.casino, day: dateKey, bought: 0 };
    return s.casino;
}

/** How many more chips can be bought today. */
export const canBuy = (s, dateKey) => Math.max(0, C().buyCap - (s.casino.day === dateKey ? s.casino.bought : 0));

/** Whether today's free spin of the wheel is still to be had (for a player with a confirmed email). */
export const freeSpin = (s, dateKey) => s.casino.spun !== dateKey;
