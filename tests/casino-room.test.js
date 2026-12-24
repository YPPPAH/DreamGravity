// What the casino's room shows (js/ui/screens/casino.js): the chips piled in a rack's tray, the wheel's plate.
import test from 'node:test';
import assert from 'node:assert/strict';
import { chipsLaid, trayPiles, casinoInfo } from '../js/ui/screens/casino.js';
import { worldInfo } from '../js/ui/places.js';
import { newSave } from '../js/game/save.js';
import { playerXpFor, unlockLevel } from '../js/game/player.js';
import { T } from '../js/data/tuning.js';

test('the tray\'s piles never grow over the table, however many chips are held', () => {
    const heights = (n) => trayPiles(chipsLaid(n).tray).map((p) => p.length);
    assert.deepEqual(heights(0), []);
    assert.ok(heights(2000).every((h) => h <= 8), 'a few chips: piles of eight at most');
    for (const n of [50_000, 100_000, 1_000_000, 1e9]) {
        const piles = heights(n);
        assert.ok(piles.length <= 5 && piles.every((h) => h <= 12), `${n} chips: ${piles}`);
    }
    // (the biggest chips first: what is left out is the smallest)
    const big = trayPiles(chipsLaid(1_000_000).tray);
    assert.ok(big.flat().every((v) => v === 500));
});

test('the wheel\'s plate offers the free spin only to a player who may take it', () => {
    const s = newSave(1, Date.now());
    s.player.xp = playerXpFor(unlockLevel('casino'));
    assert.equal(casinoInfo(s).wheel.status, 'A free spin today');
    assert.equal(casinoInfo(s, false).wheel.status, `A spin: ${T.casino.wheel.cost} chips`, 'a guest: their spin is never free');
    assert.equal(worldInfo(s, { verified: false }).wheel.status, `A spin: ${T.casino.wheel.cost} chips`);
    assert.equal(worldInfo(s, { verified: true }).wheel.status, 'A free spin today');
});
