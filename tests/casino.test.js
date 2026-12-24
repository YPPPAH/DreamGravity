// The casino (js/game/casino.js): every game keeps a share of what is bet, the luck is the server's
// alone, and chips never turn into more coins than were paid for them except by luck.
import test from 'node:test';
import assert from 'node:assert/strict';
import { packRank } from '../js/game/prizes.js';
import { T } from '../js/data/tuning.js';
import { SPOTS, returnOf, slotsPay, reelOf, sliceOf, luckOf, SYMBOLS, LUCK } from '../js/game/casino.js';
import { packCoins } from '../js/game/merchant.js';
import { newSave, newCasino, migrate, validate, SAVE_VERSION } from '../js/game/save.js';
import { applyOp } from '../js/game/ops.js';
import { profileOf } from '../js/game/profile.js';
import { CARDS } from '../js/data/cards.js';
import { playerXpFor, unlockLevel } from '../js/game/player.js';
import { play } from '../server/play.js';
import { memoryDb } from '../server/memory-db.js';

const C = T.casino;
const NOW = 1_800_000_000_000;
const DAY = new Date(NOW).toISOString().slice(0, 10);
const ctx = { now: NOW, dateKey: DAY };

/** A save whose level has opened the casino, with chips and coins. */
function player({ chips = 0, coins = 0 } = {}) {
    const s = newSave(1, NOW);
    s.player.xp = playerXpFor(unlockLevel('casino'));
    s.casino.chips = chips;
    s.coins = coins;
    return s;
}

/** Plays a move with luck that is given (as the server would). */
const run = (s, op, luck) => applyOp(s, { ...op, luck }, ctx);

test('every game gives back less than is bet, at every bet, and not too much less', () => {
    const packChips = Object.fromEntries(Object.keys(T.packs).map((id) => [id, (packCoins(id) || 0) / C.chipCoins]));
    for (const [game, [least, most]] of [['flip', C.flip.bet], ['slots', C.slots.bet], ['shell', C.shell.bet], ['roulette', C.roulette.bet], ['twentyOne', C.twentyOne.bet],
        ['hilo', C.hilo.bet], ['diceBeat', C.dice.bet], ['diceDoubles', C.dice.bet], ['duel', C.duel.bet]]) {
        for (let bet = least; bet <= most; bet++) assert.ok(returnOf(game, bet) < 1, `${game} at ${bet} chips gives back ${returnOf(game, bet)}`);
        const top = returnOf(game, most);
        assert.ok(top >= 0.9 && top <= 0.975, `${game} at its most keeps ${((1 - top) * 100).toFixed(1)}%`);
    }
    // a pot flipped again and again: each flip keeps its share, so a longer run is worse, not better
    let pot = C.flip.bet[1];
    for (let n = 1; n <= C.flip.most; n++) pot = Math.floor(pot * C.flip.pays);
    assert.ok(pot / C.flip.bet[1] < 2 ** C.flip.most, 'five flips won pay less than their chance');
    const wheel = returnOf('wheel', C.wheel.cost, packChips);
    assert.ok(wheel > 0.75 && wheel < 0.92, `the wheel's prizes are worth ${wheel} of a spin`);
    assert.ok(returnOf('wheel', C.wheel.cost) < 0.6, 'and the chips alone it gives back are well under what a spin costs');
    assert.equal(C.wheel.slices.length, 24);
    for (const s of C.wheel.slices) assert.ok(s.chips > 0 || T.packs[s.pack], JSON.stringify(s));
});

test('the reels, the wheel and the cups follow their numbers of luck evenly', () => {
    const w = C.slots.weight;
    const total = Object.values(w).reduce((a, b) => a + b, 0);
    const seen = {};
    for (let i = 0; i < total * 100; i++) seen[reelOf((i + 0.5) / (total * 100))] = (seen[reelOf((i + 0.5) / (total * 100))] || 0) + 1;
    for (const sym of SYMBOLS()) assert.equal(seen[sym], w[sym] * 100, sym);
    assert.equal(reelOf(0.999999999), SYMBOLS().at(-1));
    assert.equal(sliceOf(0), 0);
    assert.equal(sliceOf(0.9999999), 23);
    assert.deepEqual(slotsPay(['star', 'star', 'star']), { times: 250, line: 'three' });
    assert.deepEqual(slotsPay(['fire', 'fire', 'fire']), { times: C.slots.element, line: 'three' });
    assert.deepEqual(slotsPay(['fire', 'fire', 'star']), { times: C.slots.pair, line: 'pair' }, 'a pull pays its best line');
    assert.deepEqual(slotsPay(['star', 'fish', 'star']), { times: 15, line: 'stars' });
    assert.deepEqual(slotsPay(['fish', 'fire', 'fire']), { times: 0, line: null }, 'a pair is the first two reels');
    // the server's numbers, mixed, are spread even when what it is given is not
    const xs = Array.from({ length: 3000 }, (_, i) => luckOf(i));
    assert.ok(xs.every((x) => x >= 0 && x < 1));
    for (let k = 0; k < 3; k++) {
        const n = xs.filter((x) => Math.floor(x * 3) === k).length;
        assert.ok(n > 900 && n < 1100, `a third of them in each third (${n})`);
    }
});

test('a game played without the server\'s luck is refused, so the page cannot know a result first', () => {
    const s = player({ chips: 100 });
    for (const op of [{ type: 'casinoSlots', bet: 1 }, { type: 'casinoShell', bet: 1, cup: 0 }, { type: 'casinoFlip', bet: 2, call: 'heads' }, { type: 'casinoWheel' },
        { type: 'casinoRoulette', bets: { red: 5 } }, { type: 'casinoDeal', bet: 5 }, { type: 'casinoHiLo', bet: 5 }, { type: 'casinoDice', bet: 5, on: 'beat' }]) {
        assert.throws(() => applyOp(s, op, ctx), /only plays with the server/, op.type);
        assert.throws(() => run(s, op, [2, 2, 2]), /only plays with the server/, `${op.type}: numbers out of [0, 1)`);
        assert.throws(() => run(s, op, []), /only plays with the server/, `${op.type}: too few numbers`);
    }
    for (const [type, n] of Object.entries(LUCK)) assert.ok(n >= 1, type);
});

test('chips: bought at their price, as many as one likes; cashed back at the same price, up to the day\'s cap', () => {
    const shut = newSave(1, NOW);
    shut.coins = 1000;
    assert.throws(() => applyOp(shut, { type: 'casinoBuy', n: 1 }, ctx), /casino opens at level 20/);
    let s = player({ coins: 12_000 });
    s = applyOp(s, { type: 'casinoBuy', n: 300 }, ctx).save;
    assert.equal(s.coins, 9000);
    assert.equal(s.casino.chips, 300);
    s = applyOp(s, { type: 'casinoBuy', n: 700 }, ctx).save;
    s = applyOp(s, { type: 'casinoBuy', n: 200 }, ctx).save;
    assert.equal(s.casino.chips, 1200, 'no cap on buying in');
    assert.throws(() => applyOp(s, { type: 'casinoBuy', n: 1 }, ctx), /more coins/);
    s = applyOp(s, { type: 'casinoCash', n: 900 }, ctx).save;
    assert.equal(s.coins, 9000);
    assert.throws(() => applyOp(s, { type: 'casinoCash', n: 101 }, ctx), /100 more chips today/);
    s = applyOp(s, { type: 'casinoCash' }, ctx).save;
    assert.deepEqual([s.casino.chips, s.coins], [200, 10_000], 'cashing out all: as many as the day has left');
    assert.throws(() => applyOp(s, { type: 'casinoCash', n: 1 }, ctx), /all the chips you can today/);
    s = applyOp(s, { type: 'casinoCash' }, { now: NOW + 86_400_000, dateKey: '2027-01-16' }).save;
    assert.equal(s.casino.chips, 0, 'the next day the cap starts again');
    assert.equal(s.coins, 12_000, 'bought and cashed out, nothing is lost or made');
    for (const n of [0, -5, 1.5, '3', null]) assert.throws(() => applyOp(player({ coins: 100, chips: 5 }), { type: 'casinoBuy', n }, ctx), /not a number of chips/, String(n));
    assert.throws(() => applyOp(player({ chips: 5 }), { type: 'casinoCash', n: 6 }, ctx), /that many chips/);
    assert.throws(() => applyOp(player({ coins: 50 }), { type: 'casinoBuy', n: 6 }, ctx), /10 more coins/);
});

test('the coin flip: a pot can be flipped again up to five times, and a lost flip loses it all', () => {
    let s = player({ chips: 100 });
    assert.throws(() => run(s, { type: 'casinoFlip', bet: 1, call: 'heads' }, [0.1]), /2 to 200 chips/);
    assert.throws(() => run(s, { type: 'casinoFlip', bet: 2, call: 'edge' }, [0.1]), /heads or tails/);
    let r = run(s, { type: 'casinoFlip', bet: 20, call: 'heads' }, [0.1]);
    assert.deepEqual(r.result, { side: 'heads', won: true, pot: 39, n: 1 });
    s = r.save;
    assert.equal(s.casino.chips, 80);
    assert.throws(() => run(s, { type: 'casinoFlip', bet: 2, call: 'heads' }, [0.1]), /Take the pot/);
    for (const want of [76, 148, 288]) {
        s = run(s, { type: 'casinoFlip', again: true, call: 'tails' }, [0.7]).save;
        assert.equal(s.casino.flip.pot, want);
    }
    r = run(s, { type: 'casinoFlip', again: true, call: 'tails' }, [0.7]);
    assert.equal(r.result.took, 561, 'the fifth flip won takes the pot by itself');
    assert.equal(r.save.casino.chips, 80 + 561);
    assert.equal(r.save.casino.flip, null);
    s = run(player({ chips: 100 }), { type: 'casinoFlip', bet: 25, call: 'heads' }, [0.2]).save;
    r = run(s, { type: 'casinoFlip', again: true, call: 'heads' }, [0.6]);
    assert.deepEqual([r.result.won, r.save.casino.chips, r.save.casino.flip], [false, 75, null], 'a pot flipped again and lost is gone');
    s = applyOp(s, { type: 'casinoFlip', take: true }, ctx).save;
    assert.equal(s.casino.chips, 75 + 48);
    assert.throws(() => applyOp(s, { type: 'casinoFlip', take: true }, ctx), /nothing on the table/);
});

test('the slot machine, the shell game and the wheel pay what their tables say', () => {
    let r = run(player({ chips: 10 }), { type: 'casinoSlots', bet: 10 }, [0.01, 0.01, 0.01]);
    assert.deepEqual([r.result.reels, r.result.win, r.save.casino.chips], [['star', 'star', 'star'], 2500, 2500]);
    r = run(player({ chips: 10 }), { type: 'casinoSlots', bet: 10 }, [0.99, 0.5, 0.99]);
    assert.deepEqual([r.result.win, r.save.casino.chips], [0, 0]);
    assert.throws(() => run(player({ chips: 5 }), { type: 'casinoSlots', bet: 6 }, [0, 0, 0]), /that many chips/);
    assert.throws(() => run(player({ chips: 500 }), { type: 'casinoSlots', bet: 101 }, [0, 0, 0]), /1 to 100 chips/);
    r = run(player({ chips: 25 }), { type: 'casinoShell', bet: 25, cup: 2 }, [0.9]);
    assert.deepEqual([r.result.gem, r.result.win, r.save.casino.chips], [2, 71, 71]);
    r = run(player({ chips: 25 }), { type: 'casinoShell', bet: 25, cup: 0 }, [0.9]);
    assert.deepEqual([r.result.win, r.save.casino.chips], [0, 0]);
    assert.throws(() => run(player({ chips: 25 }), { type: 'casinoShell', bet: 5, cup: 3 }, [0.9]), /three cups/);
    r = run(player({ chips: 60 }), { type: 'casinoWheel' }, [6.5 / 24]);
    assert.deepEqual([r.result.prize, r.save.casino.chips], [{ chips: 250 }, 260]);
    r = run(player({ chips: 50 }), { type: 'casinoWheel' }, [15.5 / 24]);
    assert.deepEqual([r.result.prize, r.save.casino.chips, r.save.packs.mutated_advanced], [{ pack: 'mutated_advanced' }, 0, 1]);
    assert.throws(() => run(player({ chips: 49 }), { type: 'casinoWheel' }, [0.5]), /costs 50 chips/);
    // bet several times over: it costs and pays that many times more, packs too
    r = run(player({ chips: 250 }), { type: 'casinoWheel', times: 5 }, [6.5 / 24]);
    assert.equal(r.save.casino.chips, 250 - 250 + C.wheel.slices[6].chips * 5);
    r = run(player({ chips: 100 }), { type: 'casinoWheel', times: 2 }, [15.5 / 24]);
    assert.equal(r.save.packs[C.wheel.slices[15].pack], 2);
    assert.throws(() => run(player({ chips: 240 }), { type: 'casinoWheel', times: 5 }, [0.5]), /costs 250 chips/);
    assert.throws(() => run(player({ chips: 900 }), { type: 'casinoWheel', times: 3 }, [0.5]), /times over/);
});

test('the free spin is once a day, and only for a confirmed email', () => {
    let s = player();
    assert.throws(() => run(s, { type: 'casinoWheel', free: true }, [0.1]), /confirmed their email/);
    s = run(s, { type: 'casinoWheel', free: true, verified: true }, [0.1]).save;
    assert.equal(s.casino.spun, DAY);
    assert.throws(() => run(s, { type: 'casinoWheel', free: true, verified: true }, [0.1]), /used today/);
    assert.doesNotThrow(() => applyOp(s, { type: 'casinoWheel', free: true, verified: true, luck: [0.1] }, { now: NOW + 86_400_000, dateKey: '2027-01-16' }));
});

test('on the server: the luck is its own, and a page cannot send luck, or say its email is confirmed', async () => {
    let value = null;
    const db = memoryDb({ get: () => value, set: (v) => { value = structuredClone(v); } });
    let seeds = 1;
    const send = (ops, verified = false) => play({ user: 'ana', verified, ops, db, now: NOW, seed: () => seeds++ });
    await send([]);
    value.saves.ana.data.player = { xp: playerXpFor(unlockLevel('casino')) };
    value.saves.ana.data.coins = 5000;
    value = structuredClone(value);
    let r = await send([{ type: 'casinoBuy', n: 400 }]);
    assert.equal(r.body.results[0].error, undefined);
    assert.equal(r.body.save.casino.chips, 400);
    // a page sending luck that always wins: dropped, the server's is used
    let won = 0;
    let bet = 0;
    for (let i = 0; i < 300 && r.body.save.casino.chips >= 1; i++) {
        r = await send([{ type: 'casinoShell', bet: 1, cup: 0, luck: [0.01] }]);
        assert.equal(r.body.results[0].error, undefined);
        bet++;
        won += r.body.results[0].result.win;
    }
    assert.ok(won < bet * 0.9, `the page's luck was not used: ${won} won of ${bet}`);
    r = await send([{ type: 'casinoWheel', free: true, verified: true }]);
    assert.match(r.body.results[0].error, /confirmed their email/, 'a page cannot say it is verified');
    r = await send([{ type: 'casinoWheel', free: true }], true);
    assert.equal(r.body.results[0].error, undefined);
});

test('a save from before the casino has no chips, and a bad casino part is mended', () => {
    const old = newSave(1, NOW);
    old.v = 20;
    delete old.casino;
    const s = migrate(old);
    assert.equal(s.v, SAVE_VERSION);
    assert.deepEqual(s.casino, newCasino());
    const bad = newSave(1, NOW);
    bad.casino = { chips: -4, cashed: 2.5, day: 7, flip: { pot: 9, n: 99 }, bj: { bet: 5, me: [3, 99], up: 4 }, hl: { bet: 5, card: 3, pot: 9, n: 7 } };
    validate(bad);
    assert.deepEqual(bad.casino, newCasino());
    const good = newSave(1, NOW);
    good.casino = { ...newCasino(), bj: { bet: 5, me: [3, 40], up: 51 }, hl: { bet: 5, card: 0, pot: 9, n: 2 } };
    validate(good);
    assert.deepEqual([good.casino.bj, good.casino.hl], [{ bet: 5, me: [3, 40], up: 51 }, { bet: 5, card: 0, pot: 9, n: 2 }]);
});

test("the casino's twin tables lose their sparkle when opened (their ids have a _ in them)", () => {
    let s = newSave(1, NOW);
    for (const place of ['shell_blue', 'coinflip_teal', 'slots_gold']) s = applyOp(s, { type: 'seePlace', place }, ctx).save;
    assert.deepEqual(s.seen.slice(-3), ['shell_blue', 'coinflip_teal', 'slots_gold']);
    assert.deepEqual(validate(structuredClone(s)).seen.slice(-3), ['shell_blue', 'coinflip_teal', 'slots_gold']);
    assert.throws(() => applyOp(s, { type: 'seePlace', place: 'Shell-Blue' }, ctx));
});

// ------------------------------------------------------------------ upstairs
/** The luck that turns up card `n` (0..51). */
const card = (n) => (n + 0.5) / 52;
const R = (rank, suit = 0) => suit * 13 + rank - 1;          // a card by its rank (1..13) and suit (0..3)

test('roulette as it is played: 37 pockets, every bet pays 36 over how many numbers it covers, several bets a spin', () => {
    const on = (n) => (n + 0.5) / 37;                         // the luck that stops the ball on n
    assert.equal(Object.keys(SPOTS).length, 37 + 57 + 12 + 22 + 11 + 5 + 12);
    let r = run(player({ chips: 100 }), { type: 'casinoRoulette', bets: { 17: 2, '17-20': 2, '16-17-19-20': 1, red: 5, odd: 5, dozen2: 5 } }, [on(17)]);
    // 17 is black and odd: the straight 36, the split 18, the corner 9, odd 2, the second dozen 3; red loses
    assert.deepEqual(r.result.wins, { 17: 72, '17-20': 36, '16-17-19-20': 9, odd: 10, dozen2: 15 });
    assert.deepEqual([r.result.number, r.result.win, r.save.casino.chips], [17, 142, 100 - 20 + 142]);
    r = run(player({ chips: 100 }), { type: 'casinoRoulette', bets: { red: 10, black: 10, '0-1-2': 3 } }, [on(0)]);
    assert.deepEqual([r.result.win, r.save.casino.chips], [36, 113], 'the 0: only what covers it wins');
    for (const bad of [{}, { 37: 5 }, { 'red': 2.5, black: 5 }, { '1-5': 5 }, Object.fromEntries(Array.from({ length: 21 }, (_, n) => [n, 1]))]) {
        assert.throws(() => run(player({ chips: 100 }), { type: 'casinoRoulette', bets: bad }, [0.5]), Object.keys(bad).length ? /no such bet|whole number|1 to 20 places/ : /1 to 20 places/, JSON.stringify(bad));
    }
    assert.throws(() => run(player({ chips: 100 }), { type: 'casinoRoulette', bets: { red: 4 } }, [0.5]), /5 to 200/);
    assert.throws(() => run(player({ chips: 100 }), { type: 'casinoRoulette', bets: { red: 150, black: 51 } }, [0.5]), /5 to 200/);
    for (const [spot, nums] of Object.entries(SPOTS)) assert.equal(Number.isInteger(36 / nums.length), true, spot);
});

test('Twenty-One: the dealer\'s second card is drawn when they play, never kept where the page sees it', () => {
    // 10 and 7 against the dealer's 9: on the table, the dealer's other card nowhere
    let r = run(player({ chips: 100 }), { type: 'casinoDeal', bet: 20 }, [card(R(10)), card(R(7)), card(R(9)), card(R(1))]);
    assert.deepEqual(r.save.casino.bj, { bet: 20, me: [R(10), R(7)], up: R(9), d: '2027-01-15' }, 'the day it was dealt: what it pays counts on that day');
    assert.equal(r.save.casino.chips, 80);
    assert.throws(() => run(r.save, { type: 'casinoDeal', bet: 5 }, [0.1, 0.1, 0.1, 0.1]), /Finish the hand/);
    // stand on 17: the dealer turns a 10 (19) and stands: lost
    let end = run(r.save, { type: 'casinoStand' }, [card(R(10)), ...Array(11).fill(0.5)]);
    assert.deepEqual([end.result.dealer, end.result.win, end.save.casino.bj, end.save.casino.chips], [[R(9), R(10)], 0, null, 80]);
    // the dealer turns a 6 (15), then a 10: over 21, the player wins twice the bet
    end = run(r.save, { type: 'casinoStand' }, [card(R(6)), card(R(10)), ...Array(10).fill(0.5)]);
    assert.deepEqual([end.result.win, end.save.casino.chips], [40, 120]);
    // the dealer makes 17 too: the bet comes back
    end = run(r.save, { type: 'casinoStand' }, [card(R(8)), ...Array(11).fill(0.5)]);
    assert.deepEqual([end.result.win, end.save.casino.chips], [20, 100]);
    // a card more: a 5 goes over 21
    end = run(r.save, { type: 'casinoHit' }, [card(R(5)), ...Array(12).fill(0.5)]);
    assert.deepEqual([end.result.bust, end.save.casino.bj, end.save.casino.chips], [true, null, 80]);
    // a 4 makes 21: the hand stands by itself
    end = run(r.save, { type: 'casinoHit' }, [card(R(4)), card(R(10)), ...Array(11).fill(0.5)]);
    assert.deepEqual([end.result.done, end.result.win], [true, 40]);
    // an Elder and a king first: 2.2 times at once, the bet back if the dealer has 21 in two as well
    r = run(player({ chips: 100 }), { type: 'casinoDeal', bet: 20 }, [card(R(1)), card(R(13)), card(R(9)), card(R(5))]);
    assert.deepEqual([r.result.natural, r.result.win, r.save.casino.chips, r.save.casino.bj], [true, 44, 124, null]);
    r = run(player({ chips: 100 }), { type: 'casinoDeal', bet: 20 }, [card(R(1)), card(R(13)), card(R(10)), card(R(1, 2))]);
    assert.deepEqual([r.result.win, r.save.casino.chips], [20, 100]);
    assert.throws(() => run(player({ chips: 100 }), { type: 'casinoStand' }, Array(12).fill(0.5)), /no hand/);
});

test('high or low: each right guess pays its chance less the house\'s share; the same rank loses; take after a right guess', () => {
    let r = run(player({ chips: 100 }), { type: 'casinoHiLo', bet: 20 }, [card(R(3))]);
    assert.deepEqual(r.save.casino.hl, { bet: 20, card: R(3), pot: 20, n: 0, d: '2027-01-15' });
    assert.throws(() => run(r.save, { type: 'casinoHiLo', take: true }, []), /nothing to take/);
    // higher than a 3: 10 ranks of 13 win, the pot x 0.95 x 13/10 = 24
    let g = run(r.save, { type: 'casinoHiLo', guess: 'hi' }, [card(R(9))]);
    assert.deepEqual([g.result.right, g.result.pot, g.save.casino.hl.n], [true, 24, 1]);
    // lower than a 9: wrong with another 9 (the same loses)
    const lost = run(g.save, { type: 'casinoHiLo', guess: 'lo' }, [card(R(9, 1))]);
    assert.deepEqual([lost.result.right, lost.save.casino.hl, lost.save.casino.chips], [false, null, 80]);
    const took = run(g.save, { type: 'casinoHiLo', take: true }, []);
    assert.deepEqual([took.result.took, took.save.casino.chips], [24, 104]);
    // nothing is higher than a king
    r = run(player({ chips: 100 }), { type: 'casinoHiLo', bet: 20 }, [card(R(13))]);
    assert.throws(() => run(r.save, { type: 'casinoHiLo', guess: 'hi' }, [0.5]), /Nothing is higher/);
    // five right guesses take the pot by themselves (a 7, then up to a king, down to an Elder, …), never more than 20 times the bet
    let t = run(player({ chips: 1000 }), { type: 'casinoHiLo', bet: 200 }, [card(R(7))]).save;
    for (let i = 0; i < 5; i++) {
        const up = (t.casino.hl.card % 13) + 1 < 7;
        const out = run(t, { type: 'casinoHiLo', guess: up ? 'hi' : 'lo' }, [card(R(up ? 13 : 1))]);
        assert.ok(out.result.right && out.result.pot <= 200 * C.hilo.cap);
        t = out.save;
        if (i === 4) assert.deepEqual([out.result.took, t.casino.hl], [out.result.pot, null]);
    }
});

test('the dice: beat the dealer pays 2.15 times, doubles 5.5 times', () => {
    const die = (n) => (n - 0.5) / 6;
    let r = run(player({ chips: 100 }), { type: 'casinoDice', bet: 20, on: 'beat' }, [die(6), die(3), die(4), die(4)]);
    assert.deepEqual([r.result.win, r.save.casino.chips], [43, 123]);
    r = run(player({ chips: 100 }), { type: 'casinoDice', bet: 20, on: 'beat' }, [die(4), die(4), die(5), die(3)]);
    assert.equal(r.result.win, 0, 'the same total is the house\'s');
    r = run(player({ chips: 100 }), { type: 'casinoDice', bet: 20, on: 'doubles' }, [die(2), die(2), die(6), die(6)]);
    assert.equal(r.result.win, 110);
    assert.throws(() => run(player({ chips: 100 }), { type: 'casinoDice', bet: 20, on: 'sevens' }, [0.1, 0.1, 0.1, 0.1]), /beating the dealer/);
});

test('the creature duel is an even chance whatever creature is put down, and the creature is never lost', () => {
    const s = player({ chips: 1000 });
    const uid = 'c1';
    s.cards[uid] = { id: 'x' };
    for (const el of ['fire', 'water', 'earth', 'air']) {
        const id = Object.values(CARDS).find((c) => c.kind === 'creature' && c.element === el).id;
        s.cards[uid] = { ...s.cards[uid], id };
        let won = 0;
        let rounds = 0;
        for (let e = 0; e < 4; e++) for (const coin of [0.25, 0.75]) {
            const r = run(s, { type: 'casinoDuel', bet: 10, uid }, [(e + 0.5) / 4, 0.5, coin, 0.5]);
            rounds++;
            if (r.result.win) won++;
            assert.ok(r.save.cards[uid], 'the creature stays');
            if (r.result.by === 'dice') assert.ok(r.result.win ? r.result.dice[0] > r.result.dice[1] : r.result.dice[0] < r.result.dice[1]);
            assert.equal(CARDS[r.result.theirs].element, r.result.element);
        }
        assert.equal(won * 2, rounds, `${el}: wins half the time`);
    }
    assert.throws(() => run(s, { type: 'casinoDuel', bet: 10, uid: 'nobody' }, [0.1, 0.1, 0.1, 0.1]), /one of your creatures/);
    // a player with no creature of an element: the house lends one
    const lent = run(player({ chips: 100 }), { type: 'casinoDuel', bet: 10, lend: 'air' }, [0.1, 0.5, 0.2, 0.5]);
    assert.equal(CARDS[lent.result.mine].element, 'air');
    assert.throws(() => run(player({ chips: 100 }), { type: 'casinoDuel', bet: 10, lend: 'wind' }, [0.1, 0.1, 0.1, 0.1]), /lends/);
});

test('the bar: a drink for chips, in hand for ten minutes, seen by others', () => {
    let r = applyOp(player({ chips: 30 }), { type: 'casinoDrink', drink: 'mojito' }, ctx);
    assert.deepEqual([r.save.casino.chips, r.save.casino.drink], [15, { id: 'mojito', until: NOW + C.bar.ms }]);
    assert.deepEqual(profileOf(r.save).drink, { id: 'mojito', until: NOW + C.bar.ms });
    r = applyOp(r.save, { type: 'casinoDrink', drink: 'punch' }, ctx);
    assert.equal(r.save.casino.drink.id, 'punch', 'a new drink takes the old one\'s place');
    assert.throws(() => applyOp(r.save, { type: 'casinoDrink', drink: 'cream' }, ctx), /costs 25 chips/);
    assert.throws(() => applyOp(r.save, { type: 'casinoDrink', drink: 'beer' }, ctx), /does not serve/);
    const bad = structuredClone(r.save);
    bad.casino.drink = { id: 'beer', until: 5 };
    assert.equal(validate(bad).casino.drink, null);
});

test('the leaderboard\'s numbers: chips bet, won less bet, the biggest win of a round, of the day and of all time', () => {
    let s = player({ chips: 1000 });
    s = run(s, { type: 'casinoDice', bet: 100, on: 'beat' }, [0.99, 0.99, 0, 0]).save;          // (6 + 6 against 1 + 1: won)
    const dice = Math.floor(100 * C.dice.beat);
    assert.deepEqual(s.casino.today, { d: DAY, bet: 100, net: dice - 100, win: dice - 100, game: 'dice' });
    s = run(s, { type: 'casinoRoulette', bets: { 17: 10 } }, [0]).save;                          // (0: lost)
    assert.deepEqual(s.casino.today, { d: DAY, bet: 110, net: dice - 110, win: dice - 100, game: 'dice' });
    // a coin flip's round counts its first bet once, and what it paid when taken
    s = run(s, { type: 'casinoFlip', bet: 20, call: 'heads' }, [0.1]).save;
    s = run(s, { type: 'casinoFlip', again: true, call: 'heads' }, [0.1]).save;
    const pot = s.casino.flip.pot;
    s = applyOp(s, { type: 'casinoFlip', take: true }, ctx).save;
    assert.equal(s.casino.today.bet, 130);
    assert.equal(s.casino.today.net, dice - 130 + pot);
    assert.deepEqual(s.casino.ever, { bet: 130, net: dice - 130 + pot, win: Math.max(dice - 100, pot - 20), game: pot - 20 > dice - 100 ? 'flip' : 'dice' });
    // the next day starts from 0; all time goes on
    const next = new Date(NOW + 86400000).toISOString().slice(0, 10);
    s = applyOp(s, { type: 'casinoDice', bet: 5, on: 'doubles', luck: [0, 0.5, 0, 0] }, { now: NOW + 86400000, dateKey: next }).save;
    assert.deepEqual(s.casino.today, { d: next, bet: 5, net: -5, win: 0, game: null });
    assert.equal(s.casino.ever.bet, 135);
    assert.deepEqual(validate(structuredClone(s)).casino.today, s.casino.today, 'kept by the save');
});

test('the casino leaderboard: confirmed players only; the first three of each tab get chips and a pack at the day\'s change, once', async () => {
    let value = null;
    const db = memoryDb({ get: () => value, set: (v) => { value = structuredClone(v); } });
    const D = 86400000;
    const send = (user, ops, now, verified = user !== 'guest') => play({ user, verified, ops, db, now, seed: () => 7 });
    for (const u of ['ana', 'ben', 'cat', 'dan', 'guest']) await send(u, [], NOW);
    assert.deepEqual(value.casino, {}, 'nothing bet: nobody on it');
    const day1 = new Date(NOW + D).toISOString().slice(0, 10);
    const did = { ana: [500, 900, 700, 'roulette'], ben: [2000, -300, 100, 'dice'], cat: [50, 10, 40, 'slots'], dan: [80, -80, 0, null], guest: [9999, 9999, 9999, 'dice'] };
    const v = structuredClone(value);
    for (const [u, [bet, net, win, game]] of Object.entries(did)) {
        v.saves[u].data.casino.today = { d: day1, bet, net, win, game };
        v.saves[u].data.casino.ever = { bet: bet * 2, net, win, game };
    }
    value = v;
    for (const u of Object.keys(did)) await send(u, [], NOW + D);
    assert.deepEqual(Object.keys(value.casino).sort(), ['ana', 'ben', 'cat', 'dan'], 'a guest is never on it');
    const look = (await send('ben', [{ type: 'casinoBoardLook' }], NOW + D + 1000)).body.results[0].result;
    assert.deepEqual(look.day.win.map((r) => r.win), [700, 100, 40, 0]);
    assert.deepEqual(look.day.net.map((r) => r.net), [900, 10, -80, -300]);
    assert.deepEqual(look.day.bet.map((r) => r.bet), [2000, 500, 80, 50]);
    assert.deepEqual(look.ever.bet.map((r) => r.bet), [4000, 1000, 160, 100]);
    assert.deepEqual(look.day.mine, { win: 2, net: 4, bet: 1 });
    assert.equal(look.day.win[0].game, 'roulette');
    // the next day: the first three of each tab (a win, or chips won, only above nothing) get their prizes, by letter
    await send('guest', [], NOW + 2 * D);
    const P = C.board.prizes;
    const letters = async (u) => (await send(u, [], NOW + 2 * D + 1000)).body.save.letters.filter((l) => l.kind === 'casinoWon').map((l) => `${l.board}${l.place}`).sort();
    assert.deepEqual(await letters('ana'), ['bet2', 'net1', 'win1']);
    assert.deepEqual(await letters('ben'), ['bet1', 'win2']);
    assert.deepEqual(await letters('cat'), ['net2', 'win3']);
    assert.deepEqual(await letters('dan'), ['bet3'], 'nothing won: no prize for a win, nor for chips won');
    // claimed in the mailbox: chips and a drawn pack each (js/game/prizes.js); fewer than 5 on each tab: a quiet day, half the chips
    const before = value.saves.ana.data;
    const held = before.letters.filter((l) => l.kind === 'casinoWon' && l.held);
    assert.ok(held.every((l) => Object.keys(l.packs).length === 1 && Object.keys(l.packs).every((id) => packRank(id) <= T.prizes.most)), 'one pack each, none of the best yet');
    const r = await send('ana', [{ type: 'claimLetter' }], NOW + 2 * D + 2000);
    assert.equal(r.body.save.casino.chips - before.casino.chips, Math.ceil(P[0].chips / 2) * 2 + Math.ceil(P[1].chips / 2));
    const got = (id) => (r.body.save.packs[id] || 0) - (before.packs[id] || 0);
    for (const id of new Set(held.flatMap((l) => Object.keys(l.packs)))) assert.equal(got(id), held.reduce((a, l) => a + (l.packs[id] || 0), 0), id);
    // not paid twice, even asked again that day
    const again = structuredClone(value);
    again.saves.ana.data.casino.boardDay = '';
    value = again;
    assert.equal((await send('ana', [], NOW + 2 * D + 3000)).body.save.letters.filter((l) => l.kind === 'casinoWon').length, 3);
    // a board that cannot be read (no tables yet) does not stop the game
    const broken = { ...db, casinoPrizes: async () => { throw new Error('no table'); }, casinoTop: async () => { throw new Error('no table'); }, casinoSet: async () => { throw new Error('no table'); } };
    const b = await play({ user: 'ben', verified: true, ops: [{ type: 'casinoBoardLook' }], db: broken, now: NOW + 3 * D, seed: () => 7 });
    assert.equal(b.status, 200);
    assert.match(b.body.results[0].error, /cannot be read/);
});
