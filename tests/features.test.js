// The switch for features merged while they are still being built (js/data/features.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import { FEATURES, featureOn, setFeature } from '../js/data/features.js';
import { newSave } from '../js/game/save.js';
import { applyOp } from '../js/game/ops.js';
import { playerXpFor } from '../js/game/player.js';

const NOW = 1_800_000_000_000;

test('nothing is switched off on main but what is still being built', () => {
    for (const [id, on] of Object.entries(FEATURES)) assert.equal(typeof on, 'boolean', id);
    assert.equal(featureOn('lake'), FEATURES.lake !== false, 'anything not named is on');
    assert.equal(featureOn('no-such-place'), true);
});

test('a scene switched off: the server takes nobody there, and on again it does', () => {
    const s = newSave(5, NOW);
    s.player = { ...s.player, xp: playerXpFor(20) };
    const shake = { type: 'shake', scene: 'lake', kind: 'tree', slot: 0, gen: 0, taken: false };
    const was = FEATURES.lake;
    try {
        setFeature('lake', false);
        assert.throws(() => applyOp(s, shake, { now: NOW }), /not open yet/);
        setFeature('lake', true);
        assert.throws(() => applyOp(s, shake, { now: NOW }), (e) => !/not open yet/.test(e.message), 'past the switch: the shake is looked at');
    } finally {
        if (was === undefined) delete FEATURES.lake; else FEATURES.lake = was;
    }
});
