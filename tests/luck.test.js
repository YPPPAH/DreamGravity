// The Luck level (js/game/luck.js; js/data/tuning/luck.js): XP from every gamble, the level worked out from it with no
// highest level, a Lucky Pack each level (a Pack of Packs too each 10th) paid once, and its luck on every chance, at most
// one point at the casino, where every game still gives back less than is bet.
import test from 'node:test';
import assert from 'node:assert/strict';
import { T, RARITY } from '../js/data/tuning.js';
import { CARDS } from '../js/data/cards.js';
import { luckXpForNext, luckXpFor, luckLevelInfo, luckLevel, luckPts, levelPts, luckPrize, casinoLuckXp, casinoLuckLeft, luckDue } from '../js/game/luck.js';
import { openPack, packOdds, packSize, packCounts, lean } from '../js/game/packs.js';
import { returnOf } from '../js/game/casino.js';
import { packCoins } from '../js/game/merchant.js';
import { newSave, validate, migrate } from '../js/game/save.js';
import { applyOp } from '../js/game/ops.js';
import { playerXpFor, unlockLevel } from '../js/game/player.js';
import { setLiveOff } from '../js/data/features.js';
import { mint } from '../js/game/cards.js';
import { makeRng } from '../js/game/rng.js';
import { play } from '../server/play.js';
import { memoryDb } from '../server/memory-db.js';

const NOW = 1_800_000_000_000;
const DAY = new Date(NOW).toISOString().slice(0, 10);
const ctx = { now: NOW, dateKey: DAY };
const C = T.casino;

/** A save at a Luck level's XP (and the casino open, with chips). */
function at(xp, { chips = 0, paid } = {}) {
    const s = newSave(1, NOW);
    s.player.xp = playerXpFor(unlockLevel('casino'));
    s.casino.chips = chips;
    s.luck = { xp, paid: paid ?? luckLevelInfo(xp).level };
    return s;
}

test('the XP curve: 100, 110, 120... and the level worked out from the XP, with no highest level', () => {
    assert.deepEqual([1, 2, 3, 10, 100].map(luckXpForNext), [100, 110, 120, 190, 1090]);
    assert.deepEqual([1, 2, 3, 4].map(luckXpFor), [0, 100, 210, 330]);
    assert.deepEqual(luckLevelInfo(0), { level: 1, into: 0, need: 100 });
    assert.deepEqual(luckLevelInfo(99), { level: 1, into: 99, need: 100 });
    assert.deepEqual(luckLevelInfo(100), { level: 2, into: 0, need: 110 });
    assert.deepEqual(luckLevelInfo(209), { level: 2, into: 109, need: 110 });
    assert.deepEqual(luckLevelInfo(210), { level: 3, into: 0, need: 120 });
    assert.deepEqual([luckLevelInfo(-5).level, luckLevelInfo(NaN).level, luckLevelInfo(undefined).level], [1, 1, 1]);
    // step by step, as far as one likes: always the level whose XP it has reached, and not the next one's
    let xp = 0;
    for (let lv = 1; lv <= 2000; lv++) {
        assert.equal(luckXpFor(lv), xp);
        assert.deepEqual(luckLevelInfo(xp), { level: lv, into: 0, need: luckXpForNext(lv) }, `level ${lv}`);
        assert.equal(luckLevelInfo(xp + luckXpForNext(lv) - 1).level, lv);
        xp += luckXpForNext(lv);
    }
    assert.equal(luckLevelInfo(1e12).level > 4000, true, 'no cap');
    assert.equal(luckLevel({}), 1, 'a save with no luck is at the first level');
    assert.equal(luckLevel({ luck: { xp: 330 } }), 4);
});

test('the luck: +0.01 for every level past the first, with no end; at the casino at most +1', () => {
    assert.deepEqual([1, 2, 10, 13, 101, 501].map(levelPts), [0, 0.01, 0.09, 0.12, 1, 5]);
    const s = at(luckXpFor(301));
    assert.equal(luckPts(s, 'pack'), 3);
    assert.equal(luckPts(s, 'upgrade'), 3);
    assert.equal(luckPts(s, 'casino'), 1, 'the casino stops at one point');
    assert.equal(luckPts(at(luckXpFor(51)), 'casino'), 0.5);
    assert.equal(luckPts(newSave(1, NOW), 'pack'), 0);
    // switched off by the owner: no luck
    setLiveOff(['luck']);
    try { assert.equal(luckPts(s, 'pack'), 0); } finally { setLiveOff([]); }
});

test('every casino game still gives back less than is bet with a full point of luck', () => {
    const packChips = Object.fromEntries(Object.keys(T.packs).map((id) => [id, (packCoins(id) || 0) / C.chipCoins]));
    const most = T.luck.casino.most;
    assert.equal(most, 1);
    for (const [game, [least, top]] of [['flip', C.flip.bet], ['slots', C.slots.bet], ['shell', C.shell.bet], ['roulette', C.roulette.bet], ['twentyOne', C.twentyOne.bet],
        ['hilo', C.hilo.bet], ['diceBeat', C.dice.bet], ['diceDoubles', C.dice.bet], ['duel', C.duel.bet]]) {
        for (let bet = least; bet <= top; bet++) {
            const r = returnOf(game, bet, {}, most);
            assert.ok(r < 1, `${game} at ${bet} chips with +${most}: ${r}`);
            assert.ok(r >= returnOf(game, bet), `${game}: luck never makes it worse`);
        }
    }
    assert.ok(returnOf('wheel', C.wheel.cost, packChips, most) < 1);
    // the luck the games give is what returnOf says: played with many numbers, the coin flip and the shell game
    const s = at(luckXpFor(101), { chips: 1e6 });
    const N = 20000;
    for (const [op, chance] of [[{ type: 'casinoShell', bet: 10, cup: 2 }, 1 / 3 + 0.01], [{ type: 'casinoShell', bet: 10, cup: 0 }, 1 / 3 + 0.01], [{ type: 'casinoDice', bet: 10, on: 'beat' }, 575 / 1296 + 0.01], [{ type: 'casinoDice', bet: 10, on: 'doubles' }, 1 / 6 + 0.01]]) {
        let won = 0;
        for (let i = 0; i < N; i++) {
            const x = (i + 0.5) / N;
            const l = [x, ((i * 7919) % N + 0.5) / N, ((i * 104729) % N + 0.5) / N, ((i * 1299709) % N + 0.5) / N];
            if (applyOp(s, { ...op, luck: l }, ctx).result.win > 0) won++;
        }
        assert.ok(Math.abs(won / N - chance) < 0.012, `${JSON.stringify(op)} won ${(won / N * 100).toFixed(2)}%, should be ${(chance * 100).toFixed(2)}%`);
    }
    let heads = 0;
    for (let i = 0; i < N; i++) if (applyOp(s, { type: 'casinoFlip', bet: 10, call: 'tails', luck: [(i + 0.5) / N] }, ctx).result.won) heads++;
    assert.ok(Math.abs(heads / N - 0.51) < 0.001, `the side called comes ${heads / N}`);
    // with no luck the games are as they were
    const plain = at(0, { chips: 100 });
    assert.equal(applyOp(plain, { type: 'casinoFlip', bet: 10, call: 'heads', luck: [0.505] }, ctx).result.won, false);
    assert.equal(applyOp(s, { type: 'casinoFlip', bet: 10, call: 'heads', luck: [0.505] }, ctx).result.won, true);
    assert.equal(applyOp(plain, { type: 'casinoShell', bet: 10, cup: 0, luck: [0.34] }, ctx).result.gem, 1);
    assert.equal(applyOp(s, { type: 'casinoShell', bet: 10, cup: 0, luck: [0.34] }, ctx).result.gem, 0);
});

test('the casino gives 1 Luck XP for 10 chips bet, at most 500 a day', () => {
    assert.deepEqual([0, 9, 10, 55, 5000, 9999].map(casinoLuckXp), [0, 0, 1, 5, 500, 500]);
    let s = at(0, { chips: 100000 });
    const lose = [0.99, 0.5, 0.99];
    s = applyOp(s, { type: 'casinoSlots', bet: 5, luck: lose }, ctx).save;
    assert.equal(s.luck.xp, 0, 'five chips: nothing yet');
    s = applyOp(s, { type: 'casinoSlots', bet: 5, luck: lose }, ctx).save;
    assert.equal(s.luck.xp, 1, 'ten chips bet that day: one');
    for (let i = 0; i < 60; i++) s = applyOp(s, { type: 'casinoSlots', bet: 100, luck: lose }, ctx).save;
    assert.equal(s.luck.xp, 500, 'at most 500 a day');
    assert.equal(casinoLuckLeft(s, DAY), 0);
    // the wheel's spin is a bet too; a free one is not
    const wheel = applyOp(s, { type: 'casinoWheel', luck: [0.01] }, ctx).save;
    assert.equal(wheel.luck.xp, 500);
    // the next day (UTC) it starts again
    const next = { now: NOW + 86400000, dateKey: new Date(NOW + 86400000).toISOString().slice(0, 10) };
    s = applyOp(s, { type: 'casinoSlots', bet: 100, luck: lose }, next).save;
    assert.equal(s.luck.xp, 510);
    // a move at the casino that bets nothing gives nothing
    assert.equal(applyOp(s, { type: 'casinoBuy', n: 5 }, next).save.luck.xp, 510);
    // the other gambles: a pack, an upgrade try, a regrind
    assert.deepEqual(T.luck.xp, { pack: 1, upgrade: 3, reroll: 2, mystery: 2, geode: 1 });
    const p = newSave(2, NOW);
    p.packs = { starter: 2 };
    const r = applyOp(p, { type: 'openPack', pack: 'starter' }, ctx).save;
    assert.equal(r.luck.xp, 1);
    assert.equal(applyOp(r, { type: 'openPack', pack: 'starter' }, ctx).save.luck.xp, 2);
});

test('a Luck level\'s luck on a pack: points from the commonest tier to the rarest the draw can give', () => {
    const near = (a, b) => a.every(([r, p], i) => r === b[i][0] && Math.abs(p - b[i][1]) < 1e-9);
    assert.ok(near(packOdds('epic', 0.1), [['uncommon', 29.9], ['rare', 45], ['superior', 22], ['epic', 3.1]]), 'the Epic Pack at Luck 11: 3% Epic is 3.1%');
    assert.ok(near(packOdds('starter', 1), [['common', 59], ['basic', 27], ['uncommon', 14]]));
    assert.deepEqual(packOdds('epic', 0), packOdds('epic'));
    assert.deepEqual(lean([60, 30, 10], 0), [60, 30, 10]);
    assert.deepEqual(lean([100], 5), [100]);
    assert.deepEqual(lean([3, 97], 10), [0, 100], 'never below none');
    // with no luck a pack is what it was: the same cards from the same numbers
    for (const id of ['starter', 'beginner', 'advanced', 'epic', 'mutated', 'materials_advanced']) {
        for (let n = 0; n < 50; n++) assert.deepEqual(openPack(id, { seed: 3, packNo: n, serials: {}, now: 0, luck: 0 }), openPack(id, { seed: 3, packNo: n, serials: {}, now: 0 }));
    }
    // much luck: more of the rarest; the counts asked first are the ones it gives
    const rare = (luck) => {
        let n = 0;
        for (let i = 0; i < 3000; i++) n += openPack('epic', { seed: 9, packNo: i, serials: {}, now: 0, luck }).cards.filter((c) => CARDS[c.id].rarity === 'epic').length;
        return n / 9000;
    };
    const plain = rare(0), lucky = rare(10);
    assert.ok(Math.abs(plain - 0.03) < 0.01 && Math.abs(lucky - 0.13) < 0.02, `Epic ${plain} with no luck, ${lucky} with 10 points`);
    for (let i = 0; i < 30; i++) {
        const o = { seed: 4, packNo: i, serials: {}, now: 0, luck: 7 };
        assert.deepEqual(packCounts('mutated_epic', o), openPack('mutated_epic', o).cards.map((c) => (c.m ? `${c.id}__${c.m}` : c.id)));
    }
    // and at the grindstone: a perfect one likelier, and none of it with no luck
    for (let i = 0; i < 200; i++) assert.deepEqual(mint('ember_fox', makeRng(i), 1, 0, 0), mint('ember_fox', makeRng(i), 1, 0));
    let perfect = 0;
    for (let i = 0; i < 4000; i++) if (mint('ember_fox', makeRng(i), 1, 0, 5).q.damage === 100) perfect++;
    assert.ok(Math.abs(perfect / 4000 - 0.052) < 0.012, `perfect ${perfect / 4000}`);
});

test('the Lucky Pack: 3 cards of any kind, a bit better than the Advanced Pack, from Luck levels only', () => {
    const P = T.packs.lucky;
    assert.equal(P.name, 'Lucky Pack');
    assert.equal(packSize('lucky'), 3);
    assert.equal(packCoins('lucky'), null, 'no merchant sells it');
    const odds = Object.fromEntries(packOdds('lucky'));
    assert.ok(odds.uncommon < 60 && odds.rare > 30 && odds.superior > 10 && odds.epic > 0, JSON.stringify(odds));
    const kinds = {}, tiers = {};
    for (let i = 0; i < 3000; i++) {
        const { cards } = openPack('lucky', { seed: 11, packNo: i, serials: {}, now: 0 });
        assert.equal(cards.length, 3);
        const creatures = cards.filter((c) => CARDS[c.id].kind === 'creature');
        assert.equal(new Set(creatures.map((c) => CARDS[c.id].element)).size, creatures.length, 'its creatures of different elements');
        for (const c of cards) {
            const d = CARDS[c.id];
            kinds[d.kind] = (kinds[d.kind] || 0) + 1;
            tiers[`${d.kind}:${d.rarity}`] = (tiers[`${d.kind}:${d.rarity}`] || 0) + 1;
            assert.ok(['uncommon', 'rare', 'superior', 'epic'].includes(d.rarity), d.rarity);
        }
    }
    // (by `any`'s weights: creatures 4 in 6 since 2026-12-25, B24)
    const any = T.packs.lucky.any, all = any.creature + any.equipment + any.blessing;
    assert.deepEqual(any, { creature: 4, equipment: 1, blessing: 1 });
    assert.ok(['creature', 'equipment', 'blessing'].every((k) => Math.abs(kinds[k] / 9000 - any[k] / all) < 0.03), JSON.stringify(kinds));
    assert.ok(tiers['creature:epic'] > 0 && tiers['equipment:rare'] > 0 && tiers['blessing:uncommon'] > 0, JSON.stringify(tiers));
    assert.ok(Object.keys(RARITY).length);
});

test('each level gives a Lucky Pack, every 10th a Pack of Packs too, paid once', () => {
    assert.deepEqual(luckPrize(2), { packs: { lucky: 1 } });
    assert.deepEqual(luckPrize(10), { packs: { lucky: 1, pack_of_packs: 1 } });
    // a pack opened that reaches level 2
    let s = at(99, { paid: 1 });
    s.packs = { starter: 3 };
    let r = applyOp(s, { type: 'openPack', pack: 'starter' }, ctx);
    assert.deepEqual([r.save.luck, r.save.packs.lucky], [{ xp: 100, paid: 2 }, 1]);
    // the next move pays nothing again
    r = applyOp(r.save, { type: 'openPack', pack: 'starter' }, ctx);
    assert.deepEqual([r.save.luck, r.save.packs.lucky], [{ xp: 101, paid: 2 }, 1]);
    // levels reached and not paid (the XP came while it was switched off, say): paid at the next move, the server's tick
    // included, each level once, and a Pack of Packs at level 10
    s = at(luckXpFor(12) + 5, { paid: 1 });
    s.packs = {};
    r = applyOp(s, { type: 'tick' }, ctx);
    assert.deepEqual([r.save.packs.lucky, r.save.packs.pack_of_packs, r.save.luck.paid], [11, 1, 12]);
    assert.deepEqual(luckDue(r.save), []);
    // and after a reload (the save read again), nothing more
    const again = migrate(structuredClone(r.save));
    assert.deepEqual(applyOp(again, { type: 'tick' }, ctx).save.packs, r.save.packs);
    // switched off: no XP, no prizes
    setLiveOff(['luck']);
    try {
        const off = at(99, { paid: 1 });
        off.packs = { starter: 1 };
        const o = applyOp(off, { type: 'openPack', pack: 'starter' }, ctx).save;
        assert.deepEqual([o.luck.xp, o.packs.lucky || 0], [99, 0]);
    } finally { setLiveOff([]); }
});

test('a broken luck part of a save is mended; starting over starts it again', () => {
    const s = newSave(1, NOW);
    assert.equal(s.luck, undefined, 'a new game has none');
    s.luck = { xp: 250.7, paid: 'x' };
    validate(s);
    assert.deepEqual(s.luck, { xp: 250, paid: 1 });
    s.luck = { xp: -1 };
    validate(s);
    assert.equal(s.luck, undefined);
    s.luck = 'lots';
    validate(s);
    assert.equal(s.luck, undefined);
});

test('on the server: Luck XP and its prizes are the server\'s, paid once whatever the page sends', async () => {
    let value = null;
    const db = memoryDb({ get: () => value, set: (v) => { value = structuredClone(v); } });
    const send = (ops) => play({ user: 'ana', verified: true, ops, db, now: NOW, seed: () => 3 });
    await send([]);
    value.saves.ana.data.packs = { starter: 3 };
    value.saves.ana.data.luck = { xp: 99, paid: 1 };
    value = structuredClone(value);
    let r = await send([{ type: 'openPack', pack: 'starter' }]);
    assert.equal(r.body.results[0].error, undefined);
    assert.deepEqual([r.body.save.luck, r.body.save.packs.lucky], [{ xp: 100, paid: 2 }, 1]);
    r = await send([{ type: 'openPack', pack: 'lucky' }]);
    assert.equal(r.body.results[0].error, undefined);
    assert.equal(r.body.results[0].result.cards.length, 3);
    assert.deepEqual([r.body.save.luck, r.body.save.packs.lucky || 0], [{ xp: 101, paid: 2 }, 0]);
    // a page that sends a luck of its own in a move: not taken (the save's is the server's)
    r = await send([{ type: 'openPack', pack: 'starter', luck: [0.5] }, { type: 'tick' }]);
    assert.deepEqual(r.body.save.luck, { xp: 102, paid: 2 });
});
