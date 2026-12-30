// Player XP for the player's other levels and for orders (B37, 0.48.28; the owner's ask, 2026-12-28: "player xp is
// gained by leveling the other levels and by completing orders"; the numbers are mine: T.player.levelUps, orderPct).
// Each level of fishing, Mining or Luck a move reaches gives a share of what the player's own level takes now; so does
// each order filled (the mine's board, the fisher's board at the River). Never for a level reached before 0.48.28.
import { T } from '../data/tuning.js';
import { masteryLevel } from './fishing.js';
import { miningInfo } from './mine.js';
import { luckLevel } from './luck.js';
import { gainPlayerXp, playerLevel, playerXpForNext } from './player.js';

/** The other levels, as a save has them. */
const LEVELS = {
    fishing: (s) => masteryLevel(s?.fishing?.xp || 0),
    mining: (s) => miningInfo(s?.mining?.xp || 0).level,
    luck: (s) => luckLevel(s),
};

/** `pct` % of what the save's player level takes (to the next): the player XP an order or another level pays. */
export const playerShare = (save, pct) => Math.round((playerXpForNext(playerLevel(save)) * (pct || 0)) / 100);

/** What an order filled pays the player (T.player.orderPct % of their level). */
export const orderPlayerXp = (save) => playerShare(save, T.player.orderPct);

/**
 * After a move (js/game/ops.js applyOp): player XP for each level of fishing, Mining or Luck that `s` has above `before`.
 * @returns {{ xp: number, fishing?: number, mining?: number, luck?: number } | null} what was paid, and how many levels of each
 */
export function earnLevelUps(before, s) {
    const out = {};
    let xp = 0;
    for (const [k, level] of Object.entries(LEVELS)) {
        const n = level(s) - level(before);
        if (n > 0) {
            out[k] = n;
            xp += n * playerShare(s, T.player.levelUps?.[k]);
        }
    }
    if (!xp) return null;
    gainPlayerXp(s, xp);
    return { xp, ...out };
}
