// The Magic shop (js/game/magic.js): spare creatures into Stardust, stars that raise a creature's level cap, and
// blessings upgraded there (no longer at the Forge).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { T } from '../js/data/tuning.js';
import { CARDS } from '../js/data/cards.js';
import { applyOp } from '../js/game/ops.js';
import { newSave, validate } from '../js/game/save.js';
import { playerXpFor, unlockLevel } from '../js/game/player.js';
import { starPrice, dustOf } from '../js/game/magic.js';
import { makeRng } from '../js/game/rng.js';
import { mint, uidOf, maxLevelOf, cardLevel, totalXpFor, xpCapOf } from '../js/game/cards.js';

const NOW = Date.parse('2026-12-20T12:00:00Z');
const at = (t) => ({ now: t, dateKey: new Date(t).toISOString().slice(0, 10) });
const op = (save, o, t = NOW) => applyOp(save, o, at(t));
const first = (kind, rarity) => Object.values(CARDS).filter((c) => c.kind === kind && c.rarity === rarity).map((c) => c.id).sort()[0];
/** A save at the Magic shop's level, with coins and Stardust, and these cards ([id, serial, extra]): the save and the uids. */
function shop(cards, { dust = 100000, coins = 1000000 } = {}) {
    const s = { ...newSave(5, NOW), coins, dust, player: { xp: playerXpFor(unlockLevel('magic')) } };
    const uids = cards.map(([id, n, extra = {}]) => {
        const card = { ...mint(id, makeRng(n), n, NOW), ...extra };
        s.cards[uidOf(card)] = card;
        return uidOf(card);
    });
    return { s, uids };
}

test('a star\'s price goes by the cap it raises, so two creatures at the same cap pay the same', () => {
    const fox = first('creature', 'common'), top = first('creature', 'superior');
    assert.deepEqual(starPrice({ id: fox, st: 0 }), { dust: 5, coins: 550, copy: false, cap: T.level.max.common + 1 });
    assert.equal(starPrice({ id: top }).dust, 50);
    // B34 (2026-12-28): by the creature's rarity, each star 20% dearer than the one before (rounded up), one level of cap
    // each; 10 stars: a Common's cheap, an Epic's possible (about two weeks of Stardust)
    assert.deepEqual([1, 2, 3, 10, 11].map((n) => starPrice({ id: fox, st: n - 1 }).dust), [5, 6, 8, 26, 31]);
    const ten = (r) => { const id = first('creature', r); let d = 0; for (let st = 0; st < 10; st++) d += starPrice({ id, st }).dust; return d; };
    assert.deepEqual(['common', 'basic', 'uncommon', 'rare', 'superior', 'epic'].map(ten), [133, 211, 393, 652, 1301, 2598]);
    assert.equal(ten('event'), ten('superior'), 'an event creature as a Superior (the same cap, the same Stardust)');
    assert.deepEqual([0, 9, 19].map((st) => starPrice({ id: first('creature', 'epic'), st }).cap), [46, 55, 65].map((c) => c), 'one level of cap a star');
    assert.deepEqual([1, 2, 3, 4, 5, 6, 10].map((n) => starPrice({ id: fox, st: n - 1 }).copy), [false, false, false, false, true, false, true], 'every 5th star takes a copy');
    assert.equal(starPrice({ id: first('equipment', 'common') }), null, 'only creatures get stars');
});

test('B23 a star\'s coins grow with its Stardust: 500 and 10 a Stardust, and the move takes them or is refused', () => {
    const fox = first('creature', 'common');
    const S = T.magic.star;
    assert.deepEqual([S.coins, S.coinsPerDust], [500, 10]);
    // (a Common's cap is 20: each star one more)
    const at = (cap) => starPrice({ id: fox, st: cap - T.level.max.common });
    assert.deepEqual([20, 30, 40, 45, 50].map((cap) => at(cap).coins), [550, 810, 2420, 5270, 12370]);
    for (let cap = 20; cap < 60; cap++) {
        const p = at(cap);
        assert.equal(p.coins, S.coins + S.coinsPerDust * p.dust, `cap ${cap}`);
        assert.ok(at(cap + 1).coins > p.coins, `the star after cap ${cap} costs more coins`);
    }
    // the move takes the price it shows, and is refused a coin short of it (the server plays the same move)
    const { s, uids: [uid] } = shop([[fox, 1, { st: 40 - T.level.max.common }]], { dust: 10000, coins: 2420 });
    assert.throws(() => op({ ...s, coins: 2419 }, { type: 'magicStar', uid }), /You need 1 more coins/);
    const r = op(s, { type: 'magicStar', uid });
    assert.deepEqual([r.result.coins, r.result.dust, r.save.coins, r.save.dust], [2420, 192, 0, 10000 - 192]);
});

test('Stardust from spare creatures: by rarity, more for a golden or rainbow one; busy, locked or starred ones are kept', () => {
    const fox = first('creature', 'common'), rare = first('creature', 'rare');
    const { s, uids } = shop([[fox, 1], [rare, 2], [fox, 3, { m: 'gold' }], [fox, 4, { lock: true }], [fox, 5, { st: 1 }], [first('equipment', 'common'), 6]], { dust: 0 });
    assert.deepEqual(uids.slice(0, 3).map((u) => dustOf(s.cards[u])), [1, 8, 2]);
    const r = op(s, { type: 'magicDust', uids: uids.slice(0, 3) });
    assert.deepEqual([r.result, r.save.dust], [{ dust: 11, n: 3 }, 11]);
    assert.ok(uids.slice(0, 3).every((u) => !r.save.cards[u]), 'they are gone');
    assert.throws(() => op(s, { type: 'magicDust', uids: [uids[3]] }), /locked/);
    assert.throws(() => op(s, { type: 'magicDust', uids: [uids[4]] }), /stars is kept/);
    assert.throws(() => op(s, { type: 'magicDust', uids: [uids[5]] }), /Only creatures/);
    s.squad[0].c = uids[0];
    assert.throws(() => op(s, { type: 'magicDust', uids: [uids[0]] }), /in a team/);
    assert.throws(() => op({ ...s, player: { xp: 0 } }, { type: 'magicDust', uids: [uids[1]] }), /Magic shop opens at level/);
});

test('a star raises the level cap by one; XP still climbs it; every 5th star takes a copy of the same creature', () => {
    const fox = first('creature', 'common');
    let { s, uids: [uid, copy, other] } = shop([[fox, 1, { xp: totalXpFor(T.level.max.common) }], [fox, 2], [first('creature', 'rare'), 3]]);
    assert.equal(cardLevel(s.cards[uid]), T.level.max.common);
    const r = op(s, { type: 'magicStar', uid });
    assert.deepEqual(r.result, { uid, stars: 1, cap: T.level.max.common + 1, dust: 5, coins: 550 });
    assert.deepEqual([r.save.dust, r.save.coins], [s.dust - 5, s.coins - 550]);
    assert.equal(maxLevelOf(r.save.cards[uid]), T.level.max.common + 1);
    assert.equal(cardLevel(r.save.cards[uid]), T.level.max.common, 'a new star is climbed with XP');
    assert.ok(xpCapOf(r.save.cards[uid]) > xpCapOf(s.cards[uid]));
    s = r.save;
    for (let i = 0; i < 3; i++) s = op(s, { type: 'magicStar', uid }).save;
    assert.throws(() => op(s, { type: 'magicStar', uid }), /also takes another/, 'the 5th wants a copy');
    assert.throws(() => op(s, { type: 'magicStar', uid, copy: other }), /also takes another/, 'of the same creature');
    assert.throws(() => op(s, { type: 'magicStar', uid, copy: uid }), /also takes another/, 'not itself');
    const five = op(s, { type: 'magicStar', uid, copy });
    assert.deepEqual([five.result.stars, five.result.copy, five.save.cards[copy]], [5, copy, undefined]);
    assert.throws(() => op({ ...s, dust: 0 }, { type: 'magicStar', uid, copy }), /more Stardust/);
    assert.throws(() => op({ ...s, coins: 10 }, { type: 'magicStar', uid, copy }), /more coins/);
    // the save keeps the stars (and the XP they let it hold), and Stardust; nonsense is dropped
    const kept = validate(structuredClone(five.save));
    assert.deepEqual([kept.cards[uid].st, kept.dust], [5, five.save.dust]);
    const bad = structuredClone(five.save);
    bad.dust = -3;
    bad.cards[uid].st = 'x';
    bad.cards[other].st = 2.5;
    const fixed = validate(bad);
    assert.deepEqual([fixed.dust, fixed.cards[uid].st, fixed.cards[other].st], [0, undefined, undefined]);
});

test('blessings are upgraded at the Magic shop, equipment at the Forge or the anvil', () => {
    const { s, uids: [bless, gear] } = shop([[first('blessing', 'common'), 1], [first('equipment', 'common'), 2]]);
    s.player = { xp: playerXpFor(unlockLevel('smithy')) };
    s.stacks = Object.fromEntries(Object.values(CARDS).filter((c) => c.kind === 'material').map((c) => [c.id, 20]));
    assert.throws(() => op(s, { type: 'upgrade', uid: bless }), /Blessings are upgraded at the Magic shop/);
    assert.throws(() => op(s, { type: 'upgrade', uid: bless, at: 'anvil' }), /Blessings are upgraded at the Magic shop/);
    assert.throws(() => op(s, { type: 'upgrade', uid: gear, at: 'magic' }), /blessings only/);
    assert.equal(op(s, { type: 'upgrade', uid: bless, at: 'magic' }).result.at, 'magic');
    assert.equal(op(s, { type: 'upgrade', uid: gear }).result.at, 'forge');
});
