// The casino (js/game/casino.js): every game keeps a share of what is bet, the luck is the server's
// alone, and chips never turn into more coins than were paid for them except by luck.
import test from 'node:test';
import assert from 'node:assert/strict';
import { T } from '../js/data/tuning.js';
import { returnOf, slotsPay, reelOf, sliceOf, luckOf, SYMBOLS, LUCK } from '../js/game/casino.js';
import { packCoins } from '../js/game/merchant.js';
import { newSave, migrate, validate, SAVE_VERSION } from '../js/game/save.js';
import { applyOp } from '../js/game/ops.js';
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
    for (const [game, [least, most]] of [['flip', C.flip.bet], ['slots', C.slots.bet], ['shell', C.shell.bet]]) {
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
    for (const op of [{ type: 'casinoSlots', bet: 1 }, { type: 'casinoShell', bet: 1, cup: 0 }, { type: 'casinoFlip', bet: 2, call: 'heads' }, { type: 'casinoWheel' }]) {
        assert.throws(() => applyOp(s, op, ctx), /only plays with the server/, op.type);
        assert.throws(() => run(s, op, [2, 2, 2]), /only plays with the server/, `${op.type}: numbers out of [0, 1)`);
        assert.throws(() => run(s, op, []), /only plays with the server/, `${op.type}: too few numbers`);
    }
    for (const [type, n] of Object.entries(LUCK)) assert.ok(n >= 1, type);
});

test('chips: bought at their price up to the day\'s cap, cashed back at the same price', () => {
    const shut = newSave(1, NOW);
    shut.coins = 1000;
    assert.throws(() => applyOp(shut, { type: 'casinoBuy', n: 1 }, ctx), /casino opens at level 20/);
    let s = player({ coins: 10_000 });
    s = applyOp(s, { type: 'casinoBuy', n: 300 }, ctx).save;
    assert.equal(s.coins, 7000);
    assert.equal(s.casino.chips, 300);
    assert.throws(() => applyOp(s, { type: 'casinoBuy', n: 201 }, ctx), /200 more chips today/);
    s = applyOp(s, { type: 'casinoBuy', n: 200 }, ctx).save;
    assert.throws(() => applyOp(s, { type: 'casinoBuy', n: 1 }, ctx), /all the chips you can today/);
    s = applyOp(s, { type: 'casinoCash', n: 100 }, ctx).save;
    assert.equal(s.coins, 6000);
    assert.throws(() => applyOp(s, { type: 'casinoBuy', n: 1 }, ctx), /all the chips/, 'cashing chips in does not free the day\'s cap');
    s = applyOp(s, { type: 'casinoBuy', n: 500 }, { now: NOW + 86_400_000, dateKey: '2027-01-16' }).save;
    assert.equal(s.casino.chips, 900, 'the next day the cap starts again');
    s = applyOp(s, { type: 'casinoCash' }, ctx).save;
    assert.equal(s.casino.chips, 0);
    assert.equal(s.coins, 10_000, 'bought and cashed in, nothing is lost or made');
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
    assert.deepEqual(s.casino, { chips: 0, day: '', bought: 0, spun: '', flip: null });
    const bad = newSave(1, NOW);
    bad.casino = { chips: -4, bought: 2.5, day: 7, flip: { pot: 9, n: 99 } };
    validate(bad);
    assert.deepEqual(bad.casino, { chips: 0, day: '', bought: 0, spun: '', flip: null });
});

test("the casino's twin tables lose their sparkle when opened (their ids have a _ in them)", () => {
    let s = newSave(1, NOW);
    for (const place of ['shell_blue', 'coinflip_teal', 'slots_gold']) s = applyOp(s, { type: 'seePlace', place }, ctx).save;
    assert.deepEqual(s.seen.slice(-3), ['shell_blue', 'coinflip_teal', 'slots_gold']);
    assert.deepEqual(validate(structuredClone(s)).seen.slice(-3), ['shell_blue', 'coinflip_teal', 'slots_gold']);
    assert.throws(() => applyOp(s, { type: 'seePlace', place: 'Shell-Blue' }, ctx));
});
