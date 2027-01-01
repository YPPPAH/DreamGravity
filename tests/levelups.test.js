// B37 (0.48.28): player XP for the other levels reached and for orders filled (js/game/levelups.js; the owner's ask,
// "player xp is gained by leveling the other levels and by completing orders"; the numbers mine: T.player).
import test from 'node:test';
import assert from 'node:assert/strict';
import { T } from '../js/data/tuning.js';
import { setFeature } from '../js/data/features.js';
import { newSave } from '../js/game/save.js';
import { applyOp } from '../js/game/ops.js';
import { playerXpFor, playerXpForNext, playerLevel, unlockLevel } from '../js/game/player.js';
import { earnLevelUps, playerShare, orderPlayerXp } from '../js/game/levelups.js';
import { masteryXpFor } from '../js/game/fishing.js';
import { miningInfo } from '../js/game/mine.js';
import { boardOrders } from '../js/game/minework.js';
import { luckXpFor } from '../js/game/luck.js';

setFeature('mountains', true);
const NOW = Date.UTC(2027, 2, 10, 12);
const DAY = new Date(NOW).toISOString().slice(0, 10);
const ctx = { now: NOW, dateKey: DAY };

test('the numbers: a share of what the player\'s own level takes', () => {
    assert.deepEqual([T.player.levelUps, T.player.orderPct], [{ fishing: 4, mining: 4, luck: 3 }, 4]);
    const s = newSave(1, NOW);
    s.player.xp = playerXpFor(20);
    assert.equal(playerShare(s, 4), Math.round(playerXpForNext(20) * 0.04));
    assert.equal(orderPlayerXp(s), playerShare(s, 4));
    assert.ok(orderPlayerXp(s) > 6000 && orderPlayerXp(s) < 7000, `level 20: ${orderPlayerXp(s)}`);
});

test('each level of fishing, Mining and Luck reached pays the player; nothing when none was reached', () => {
    const before = newSave(1, NOW);
    before.player.xp = playerXpFor(15);
    const s = structuredClone(before);
    s.fishing.xp = masteryXpFor(1) + masteryXpFor(2);                       // fishing 1 -> 3
    s.mining.xp = 200;                                                      // Mining 1 -> 2
    s.luck = { paid: 1, xp: luckXpFor(2) };                                 // Luck 1 -> 2
    assert.equal(miningInfo(s.mining.xp).level, 2);
    const share = (pct) => playerShare(before, pct);
    const got = earnLevelUps(before, s);
    assert.deepEqual(got, { xp: 2 * share(T.player.levelUps.fishing) + share(4) + share(3), fishing: 2, mining: 1, luck: 1 });
    assert.equal(s.player.xp, before.player.xp + got.xp);
    // nothing reached (or a game started over, its levels lower): nothing paid, nothing changed
    const same = structuredClone(s);
    assert.equal(earnLevelUps(s, same), null);
    assert.equal(earnLevelUps(s, newSave(2, NOW)), null);
});

test('a move: a mine order pays the player too, and the Mining level it reaches as well', () => {
    const s = newSave(5, NOW);
    s.player.xp = playerXpFor(unlockLevel('mountains'));
    s.mining.xp = 199;                                                      // one XP short of Mining level 2
    const o = boardOrders(s, DAY)[0];
    for (const [id, n] of Object.entries(o.needs)) s.stacks[id] = (s.stacks[id] || 0) + n;
    const r = applyOp(s, { type: 'orderFill', slot: 0 }, ctx);
    assert.equal(r.result.player.xp, orderPlayerXp(s));
    const n = miningInfo(r.save.mining.xp).level - miningInfo(s.mining.xp).level;          // (the levels its Mining XP crossed)
    assert.ok(n >= 1);
    assert.deepEqual([r.result.lift.mining, r.result.lift.xp], [n, n * playerShare(s, T.player.levelUps.mining)]);
    assert.equal(r.save.player.xp, s.player.xp + r.result.player.xp + r.result.lift.xp);
    assert.equal(playerLevel(r.save), playerLevel(s));
    // a move that reaches no level: no `lift`
    const again = applyOp(r.save, { type: 'orderReroll', slot: 1 }, ctx);
    assert.equal(again.result.lift, undefined);
});
