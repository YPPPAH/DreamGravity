// Bugs found by the hunt of 2026-12-23 (.tools/bug-hunt: newer.md, economy.md, ui.md), each kept from coming back.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { applyOp } from '../js/game/ops.js';
import { newSave, startOver } from '../js/game/save.js';
import { setLiveOff, offFor } from '../js/data/features.js';

const NOW = Date.parse('2026-12-20T12:00:00Z');
const ctx = { now: NOW, dateKey: '2026-12-20' };

test('a list where a card is asked for is refused (magicDust paid twice for [u, [u]])', () => {
    const s = newSave(5, NOW);
    assert.throws(() => applyOp(s, { type: 'magicDust', uids: ['a', ['a']] }, ctx), /do not have that card/);
});

test('the live switches judge the rod by itself and the reel by the water they are at', () => {
    const s = newSave(5, NOW);
    try {
        setLiveOff(['river']);
        assert.ok(offFor({ type: 'fishAuto' }, { fishing: { autoWater: 'river' } }), 'the River\'s rod by itself: shut with the River');
        assert.equal(offFor({ type: 'fishAuto' }, { fishing: { autoWater: 'lake' } }), null, 'the Lake\'s: not');
        assert.ok(offFor({ type: 'fishReel' }, { fishing: { pending: { water: 'river' } } }));
        setLiveOff(['lake']);
        assert.equal(offFor({ type: 'fishAuto' }, { fishing: { autoWater: 'river' } }), null, 'the Lake shut does not stop the River\'s rod');
    } finally { setLiveOff([]); }
    assert.ok(s);
});

test('starting over keeps the Deep\'s prizes given, and its badges', () => {
    const old = newSave(5, NOW);
    old.deep = { ...old.deep, won: ['2026-12-14'], boardWeek: '2026-12-14', first: true, podium: true };
    const s = startOver(old, newSave(6, NOW));
    assert.deepEqual([s.deep.won, s.deep.boardWeek, s.deep.first, s.deep.podium], [['2026-12-14'], '2026-12-14', true, true]);
});

test('what an auction a started-over game bid on brings (outbid coins, the card won) pays nobody', () => {
    const s = newSave(5, NOW);
    s.trade.dead = [41];
    const r = applyOp(s, { type: 'marketGot', rows: [{ id: 1, coins: 5000000, what: 'outbid', listing: null, bidOf: 41 }, { id: 2, cards: [], what: 'won', listing: null, bidOf: 41 }] }, ctx);
    assert.equal(r.save.coins, s.coins);
    assert.deepEqual(r.save.trade.got.slice(-2), [1, 2], 'marked given');
});
