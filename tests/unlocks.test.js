// B37 (the owner's pick, 2026-12-28): every level from 2 to 20 opens one part of the game, and a save from before
// keeps what the old levels had opened for it (js/game/player.js keptOf; js/game/save.js, 24 -> 25).
import test from 'node:test';
import assert from 'node:assert/strict';
import { newSave, migrate, validate, SAVE_VERSION } from '../js/game/save.js';
import { playerXpFor, unlockLevel, isOpen, keptOf, unlockList, gainPlayerXp } from '../js/game/player.js';

/** A new save at a player level. */
const at = (level) => {
    const s = newSave(1, 0);
    s.player.xp = playerXpFor(level);
    return s;
};

test('B37: one part of the game a level, from 2 to 20', () => {
    const by = {};
    for (const u of unlockList()) (by[u.level] ||= []).push(u.id);
    assert.deepEqual(by, {
        2: ['trips'], 3: ['hunt'], 4: ['town'], 5: ['forest'], 6: ['clothes'], 7: ['forge'], 8: ['petshop'], 9: ['magic'], 10: ['lake', 'advent'],
        11: ['market', 'swap'], 12: ['smithy'], 13: ['museum'], 14: ['jeweler'], 15: ['deep'], 16: ['mountains'], 17: ['hollow'], 18: ['merchants'],
        19: ['nightshop'], 20: ['casino'],
    });
    // the town hall opens with the town's projects; what has no level is open from the start
    assert.deepEqual([unlockLevel('townhall'), unlockLevel('chest'), unlockLevel('cave')], [4, 1, 1]);
    const s = at(1);
    assert.deepEqual(['trips', 'hunt', 'town', 'townhall', 'merchants', 'hollow', 'chest', 'cave', 'shop', 'farm'].map((id) => isOpen(s, id)),
        [false, false, false, false, false, false, true, true, true, true]);
    assert.deepEqual(['trips', 'hunt', 'town', 'townhall', 'forest'].map((id) => isOpen(at(4), id)), [true, true, true, true, false]);
    // a level up says what it opened, one thing a level
    assert.deepEqual(gainPlayerXp(at(1), playerXpFor(3)).opened, ['trips', 'hunt']);
    assert.deepEqual(gainPlayerXp(at(17), playerXpFor(18) - playerXpFor(17)).opened, ['merchants']);
});

test('B37: a save from before keeps what the old levels had opened for it, and nothing more', () => {
    // (the old levels: the Expeditions, the Daily Hunt, the town and the merchants from the start; the Hollow with the
    // Forest at 5; the Magic shop at 7; the Market, its post box and the museum at 10; the Mountains at 12)
    assert.deepEqual(keptOf(at(1)), ['trips', 'hunt', 'town', 'merchants']);
    assert.deepEqual(keptOf(at(5)), ['hollow', 'merchants']);
    assert.deepEqual(keptOf(at(7)), ['magic', 'hollow', 'merchants']);
    assert.deepEqual(keptOf(at(10)), ['market', 'swap', 'museum', 'hollow', 'merchants']);
    assert.deepEqual(keptOf(at(12)), ['museum', 'mountains', 'hollow', 'merchants']);
    assert.deepEqual(keptOf(at(17)), ['merchants']);
    assert.deepEqual([keptOf(at(18)), keptOf(at(40))], [[], []], 'the night market comes sooner than before: nothing to keep');
    // a version 24 save at level 7 comes over keeping the Magic shop, the Hollow and the merchants; the Blacksmith (12, as before) waits
    const old = { ...structuredClone(at(7)), v: 24 };
    const up = migrate(JSON.stringify(old));
    assert.deepEqual([up.v, up.player.kept], [SAVE_VERSION, ['magic', 'hollow', 'merchants']]);
    assert.deepEqual(['magic', 'hollow', 'merchants', 'forge', 'smithy', 'petshop'].map((id) => isOpen(up, id)), [true, true, true, true, false, false]);
    assert.deepEqual(migrate(JSON.stringify(up)).player, up.player, 'once only');
    // a new save keeps nothing; a broken list is put right
    assert.equal('kept' in newSave(1, 0).player, false);
    assert.deepEqual(validate({ ...structuredClone(up), player: { xp: 5, kept: ['magic', 'magic', 'nope', 7, null, 'casino'] } }).player, { xp: 5, kept: ['magic', 'casino'] });
    assert.deepEqual(validate({ ...structuredClone(up), player: { xp: 5, kept: [] } }).player, { xp: 5 });
    assert.deepEqual(validate({ ...structuredClone(up), player: { xp: 5, kept: 'magic' } }).player, { xp: 5 });
});
