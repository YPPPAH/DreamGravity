// Going with a player from the online list (js/ui/online.js): only to a place this game may be in (js/ui/scenes.js sceneOpen).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { T } from '../js/data/tuning.js';
import { newSave } from '../js/game/save.js';
import { playerXpFor, unlockLevel } from '../js/game/player.js';
import { masteryXpFor } from '../js/game/fishing.js';
import { setFeature } from '../js/data/features.js';
import { sceneOpen } from '../js/ui/scenes.js';

const at = (level, fishing = 1) => {
    const s = newSave('seed', 0);
    s.player.xp = playerXpFor(level);
    let x = 0; for (let l = 1; l < fishing; l++) x += masteryXpFor(l);
    s.fishing.xp = x;
    return s;
};

test('a player can only be followed to a place this game may be in', () => {
    const fresh = at(1);
    assert.equal(sceneOpen(fresh, 'outpost'), true);
    assert.equal(sceneOpen(fresh, 'nowhere'), false);
    for (const [room, shop] of [['casino', 'casino'], ['casinoup', 'casino'], ['clothes', 'clothes'], ['clothesback', 'clothes'], ['smithy', 'smithy'], ['lake', 'lake']]) {
        assert.equal(sceneOpen(at(unlockLevel(shop) - 1), room), false, `${room} below level ${unlockLevel(shop)}`);
        assert.equal(sceneOpen(at(unlockLevel(shop)), room), true, `${room} at level ${unlockLevel(shop)}`);
    }
    const high = 60;
    assert.equal(sceneOpen(at(high, T.fishing.river.mastery - 1), 'river'), false, 'the River: not before its fishing level');
    assert.equal(sceneOpen(at(high, T.fishing.river.mastery), 'river'), true);
    setFeature('casino', false);
    try { assert.equal(sceneOpen(at(high), 'casinoup'), false, 'not while switched off'); } finally { setFeature('casino', true); }
});
