// A card locked by the player (kept from feeding, the Market and the Forge), and expedition loadouts.
import test from 'node:test';
import assert from 'node:assert/strict';
import { evenQuality } from '../js/game/cards.js';
import { newSave, validate } from '../js/game/save.js';
import { applyOp, recipeState } from '../js/game/ops.js';
import { cantList, cantSell } from '../js/game/trade.js';
import { playerXpFor } from '../js/game/player.js';
import { T } from '../js/data/tuning.js';

const NOW = 1_800_000_000_000;
/** Makes the move on the save itself (applyOp works on a copy): its result. */
const op = (save, o) => { const r = applyOp(save, o, { now: NOW, dateKey: '2026-12-13' }); for (const k of Object.keys(save)) delete save[k]; Object.assign(save, r.save); return r; };
function player() {
    const s = newSave(7, NOW);
    s.player.xp = playerXpFor(30);
    for (const [uid, id] of [['ember_fox#1', 'ember_fox'], ['ember_fox#2', 'ember_fox'], ['river_otter#1', 'river_otter']]) {
        s.cards[uid] = { id, n: Number(uid.split('#')[1]), q: evenQuality(id, 50), xp: 0, at: NOW };
    }
    return s;
}

test('a card is locked and unlocked; the save keeps only a true lock', () => {
    const s = player();
    assert.equal(op(s, { type: 'lockCard', uid: 'ember_fox#1', on: true }).result.on, true);          // (a level-30 player's first move also earns the Galaxy cape: js/game/rewards.js)
    assert.equal(s.cards['ember_fox#1'].lock, true);
    assert.deepEqual(op(s, { type: 'lockCard', uid: 'ember_fox#1', on: false }).result, { on: false });
    assert.ok(!('lock' in s.cards['ember_fox#1']));
    assert.throws(() => op(s, { type: 'lockCard', uid: 'nope#1', on: true }), /do not have/);
    s.cards['ember_fox#1'].lock = true;
    s.cards['ember_fox#2'].lock = 'yes';
    validate(s);
    assert.equal(s.cards['ember_fox#1'].lock, true);
    assert.ok(!('lock' in s.cards['ember_fox#2']), 'anything but true is dropped');
});

test('a locked card cannot be fed, nor put up at the Market; unlocked, it can', () => {
    const s = player();
    op(s, { type: 'lockCard', uid: 'ember_fox#2', on: true });
    assert.throws(() => op(s, { type: 'feed', target: 'river_otter#1', fodder: ['ember_fox#2'] }), /locked card cannot be fed/);
    assert.ok(s.cards['ember_fox#2'], 'still held');
    assert.match(cantSell(s, 'ember_fox#2', new Set()), /locked/);
    assert.match(cantList(s, 'ember_fox#2', new Set()), /locked/);
    // (a locked card can still be fed others)
    op(s, { type: 'lockCard', uid: 'river_otter#1', on: true });
    assert.ok(op(s, { type: 'feed', target: 'river_otter#1', fodder: ['ember_fox#1'] }).result.gain > 0);
    op(s, { type: 'lockCard', uid: 'ember_fox#2', on: false });
    assert.equal(cantList(s, 'ember_fox#2', new Set()), null);
});

test('the Forge uses only cards that are not locked', () => {
    const s = player();
    T.recipes.__lock_test = { makes: 'river_otter', needs: { ember_fox: 2 } };
    try {
        assert.equal(recipeState(s, '__lock_test').ok, true);
        op(s, { type: 'lockCard', uid: 'ember_fox#1', on: true });
        assert.equal(recipeState(s, '__lock_test').ok, false);
        assert.throws(() => op(s, { type: 'craft', recipe: '__lock_test' }), /not locked/);
        assert.ok(s.cards['ember_fox#1'] && s.cards['ember_fox#2']);
    } finally {
        delete T.recipes.__lock_test;
    }
});

test('expedition loadouts: up to maxCards creatures held; a card gone drops out; a broken list is mended', () => {
    const s = player();
    assert.deepEqual(s.loadouts, Array.from({ length: T.expedition.loadouts }, () => []));
    op(s, { type: 'setLoadout', no: 1, cards: ['ember_fox#1', 'river_otter#1', 'ember_fox#1'] });
    assert.deepEqual(s.loadouts[1], ['ember_fox#1', 'river_otter#1']);
    assert.throws(() => op(s, { type: 'setLoadout', no: 9, cards: [] }), /no such loadout/);
    assert.throws(() => op(s, { type: 'setLoadout', no: 0, cards: ['nope#1'] }), /do not have/);
    assert.throws(() => op(s, { type: 'setLoadout', no: 0, cards: ['ember_fox#1', 'ember_fox#2', 'river_otter#1', 'x#1'] }), /at most/);
    delete s.cards['river_otter#1'];
    s.loadouts.push(['junk']);
    validate(s);
    assert.deepEqual(s.loadouts[1], ['ember_fox#1']);
    assert.equal(s.loadouts.length, T.expedition.loadouts);
    op(s, { type: 'setLoadout', no: 1, cards: [] });
    assert.deepEqual(s.loadouts[1], []);
});
