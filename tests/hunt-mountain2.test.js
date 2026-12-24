// The Mountains' second hunt (2026-12-25): what the cart takes, what a stick of dynamite says it breaks.
import test from 'node:test';
import assert from 'node:assert/strict';
import { T } from '../js/data/tuning.js';
import { scrapPrice, blastSize } from '../js/game/minework.js';

test('the cart takes materials found or smelted: not the Forge Charm, not an event\'s, not the jeweler\'s', () => {
    assert.equal(scrapPrice(T.upgrade.charm), 0);
    assert.equal(scrapPrice('candy_cane'), 0);
    assert.equal(scrapPrice('cut_quartz'), 0);
    assert.ok(scrapPrice('cobblestone') > 0 && scrapPrice('iron_ingot') > 0);
});

test('a stick breaks at most the round less the floor it is thrown from', () => {
    assert.equal(blastSize() - 1, 20);
});
