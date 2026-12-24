// The clothes that are never sold but earned (js/data/looks.js REWARDS says how, for the player): each is put in the player's
// closet once the save shows it was done, whatever move that was, and is theirs for good. js/game/ops.js applyOp looks
// after every move; a save that had done it before there were such rewards is given it at its next move.
import { T } from '../data/tuning.js';
import { masteryLevel } from './fishing.js';
import { playerLevel } from './player.js';

/** The rewards earned by reaching a player level: { id: level } (the level sheet lists them). */
export const LEVEL_CLOTHES = { galaxy: 30 };
/** What each reward wants of a save. */
export const EARNED_BY = {
    captain: (s) => masteryLevel(s.fishing?.xp || 0) >= 21,                       // fishing level 21
    miner: (s) => (s.progress?.cleared || 0) >= T.stage.areaSize,                  // the Cave's first boss beaten
    knight: (s) => (s.forest?.claimed?.length || 0) > 0,                           // a Forest party boss fight won (and its loot taken)
    candlecrown: (s) => (s.advent?.days?.length || 0) >= T.advent.days,              // every door of a year's advent calendar opened
    galaxy: (s) => playerLevel(s) >= LEVEL_CLOTHES.galaxy,                         // player level 30
};

/** Puts in the closet the rewards a save has earned and has not got. @returns their ids */
export function earnRewards(s) {
    if (!Array.isArray(s.closet)) return [];
    const got = Object.keys(EARNED_BY).filter((id) => !s.closet.includes(id) && EARNED_BY[id](s));
    if (got.length) s.closet = [...s.closet, ...got];
    return got;
}
