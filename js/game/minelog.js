// The Mountains' two boards by the mine (their menus: js/ui/screens/minelog.js).
// - The Mine log: every card the mine gives (MINE_FINDS: what its rocks hold, on every floor, the glowing veins'
//   crystals, the chests' Swift Boots and its treasures), as the fish log shows the Lake's fish; how many of each a
//   player found in the mine,
//   kept in their save (save.mining.log: { id: n }, counted by js/game/ops.js mineHit).
// - The leaderboard: the most blocks broken and the most Mining XP, of the day (UTC: as the fishing leaderboard's) and
//   of all time. A block counts for the player whose hit broke it (save.mining.cells, as its finds); the XP is all the
//   Mining XP got, the orders' and the stars' too. Only players with a confirmed email are on it (server/play.js); it
//   gives no prizes. (The owner's ask, 2026-12-25: "the leaderboard with a most blocks broken, mining level".)
import { T } from '../data/tuning.js';
import { MINE_TREASURES } from './minetreasure.js';
import { BOOTS } from './boots.js';
import { RELICS } from './relics.js';
import { SHARD } from './fortune.js';
import { miningInfo, miningTrackBetween } from './mine.js';
import { putStack } from './cards.js';
import { boardOf } from './minework.js';

/** Every card the mine gives: in the order of its loot tables (the first floor's rock first, the lower floor's own ores
 *  after), the veins' crystals, the Fortune Shard (js/game/fortune.js), the chests' Swift Boots and the deep floors' relics,
 *  then its treasures. (`gem`: any of T.forage.gems; coins and packs are no cards.) */
export const MINE_FINDS = (() => {
    const out = new Set();
    for (const list of [...Object.values(T.mining.loot), T.mining.veins.loot]) {
        for (const [id] of list) {
            if (id === 'coins' || id.startsWith('pack:')) continue;
            for (const one of id === 'gem' ? T.forage.gems : id === 'soil' ? Object.keys(T.mining.soil) : [id]) out.add(one);
        }
    }
    return [...out, SHARD, BOOTS, ...RELICS, ...MINE_TREASURES];
})();

/** How many of a card a save found in the mine. */
export const loggedOf = (save, id) => save?.mining?.log?.[id] || 0;

/** Cards found in the mine (ids, one each), noted on the save's log. */
export function logFinds(s, ids) {
    const log = s.mining.log || (s.mining.log = {});
    for (const id of ids) log[id] = (log[id] || 0) + 1;
}

/** A save's mining of the day `dateKey` (`today`: { d, cells, xp }, started again on a new day). */
function today(s, dateKey) {
    if (s.mining.today?.d !== dateKey) s.mining.today = { d: dateKey, cells: 0, xp: 0 };
    return s.mining.today;
}
/** A block broken by this player's hit: counted for good and for the day. */
export function countBlock(s, dateKey) {
    s.mining.cells++;
    today(s, dateKey).cells++;
}
/**
 * Mining XP got: counted for good and for the day, and what every Mining level it reaches gives (T.mining.track, once
 * each: a level is reached once) paid: its packs, its materials onto their counts. The one place every Mining XP goes
 * through (js/game/ops.js: rocks and veins, orders, stars). @returns what was paid: [{ level, packs?, cards? }]
 */
export function gainMiningXp(s, xp, dateKey, now = 0) {
    if (!(xp > 0)) return [];
    // (the day's orders kept as drawn before this XP: they were drawn at the level the player saw them at, and must not
    // change when it goes up. Here, as every Mining XP comes through here: a shooting star's level-up swapped them till
    // 0.48.17, as only mineHit kept them: round 4's bug hunt, G1)
    if (s.mining.orders?.day !== dateKey) s.mining.orders = boardOf(s, dateKey);
    const was = miningInfo(s.mining.xp).level;
    s.mining.xp += xp;
    today(s, dateKey).xp += xp;
    const paid = miningTrackBetween(was, miningInfo(s.mining.xp).level);
    for (const r of paid) {
        for (const [pack, n] of Object.entries(r.packs || {})) s.packs[pack] = (s.packs[pack] || 0) + n;
        for (const [id, n] of Object.entries(r.cards || {})) for (let k = 0; k < n; k++) putStack(s, { id }, now);
    }
    return paid;
}

/** A save's numbers on the leaderboard ({ cells, xp }): of `dateKey` (null: nothing that day) and of all time (null:
 *  never mined). */
export function mineStats(save, dateKey) {
    const m = save?.mining, t = m?.today;
    return {
        day: t && t.d === dateKey && (t.cells > 0 || t.xp > 0) ? { cells: t.cells, xp: t.xp } : null,
        ever: m && (m.cells > 0 || m.xp > 0) ? { cells: m.cells, xp: m.xp } : null,
    };
}

/**
 * The leaderboard's tabs, each comparing two rows ({ cells, xp }), the first first: the most blocks broken; the most
 * Mining XP (of all time: the Mining level). A tab lists only the rows with some of its number (MINE_BOARD_ON). Rows even
 * on it share a place. (tools/supabase/schema.sql mine_tabs orders them the same.)
 */
export const MINE_BOARDS = {
    blocks: (a, b) => b.cells - a.cells,
    level: (a, b) => b.xp - a.xp,
};
export const MINE_BOARD_ON = { blocks: (r) => r.cells > 0, level: (r) => r.xp > 0 };
/** A tab's rows (those it lists) in order, each with its place `k` (1, 1, 3: rows even share one; in the list by account). */
export function mineRanks(rows, tab) {
    const order = MINE_BOARDS[tab];
    const sorted = rows.filter(MINE_BOARD_ON[tab]).sort((a, b) => order(a, b) || (a.user < b.user ? -1 : a.user > b.user ? 1 : 0));
    let k = 0;
    return sorted.map((r, i) => { if (!i || order(sorted[i - 1], r)) k = i + 1; return { ...r, k }; });
}
