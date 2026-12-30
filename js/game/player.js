// The player's own level. Every fight won gives player XP: a Farm win a little, a fight won by hand
// much more, a stage beaten for the first time and the day's hunt the most. The level opens things:
// T.player.unlocks says what, and at which level. Like a card's level it is never stored: it is worked
// out from the XP each time, so the curve can be retuned without touching anybody's save.
import { T } from '../data/tuning.js';
import { featureOn } from '../data/features.js';

const need = [0];
/** Player XP needed to go from level L to L + 1. */
export function playerXpForNext(L) {
    const P = T.player;
    for (let i = need.length; i <= L; i++) need[i] = P.xpStep * Math.round(P.xpBase / P.xpStep * Math.pow(i, P.xpPow));
    return need[L];
}

/** { level, into, need }: the level for a player XP total, XP into that level, and XP the level takes. */
export function playerLevelInfo(xp) {
    let level = 1;
    let into = Math.max(0, Math.floor(xp) || 0);
    while (into >= playerXpForNext(level)) into -= playerXpForNext(level++);
    return { level, into, need: playerXpForNext(level) };
}

/** Player XP at which level L is reached. */
export function playerXpFor(L) {
    let xp = 0;
    for (let i = 1; i < L; i++) xp += playerXpForNext(i);
    return xp;
}

export const playerLevel = (save) => playerLevelInfo(save.player?.xp).level;

/** What a fight won gives the player, by how it was won. `stage` is the stage fought (for the hunt: the player's next one). */
export const winXp = {
    farm: (stage) => T.player.farmWin * Math.max(1, stage),
    hand: (stage) => T.player.handWin * Math.max(1, stage),
    newStage: (stage) => T.player.newStage * Math.max(1, stage) * (stage % T.stage.areaSize === 0 ? T.player.bossTimes : 1),
    daily: (stage) => T.player.daily * Math.max(1, stage),
};

/** What opens with another part (its level, and kept with it): the town hall, its posters and its bingo with the town's projects. */
const WITH = { townhall: 'town', town2: 'town', town3: 'town', bingo: 'town' };
/** The level something opens at (1 for what is open from the start). */
export const unlockLevel = (what) => T.player.unlocks[WITH[what] || what] || 1;
/** Whether the save may use it: its level reached, or kept from before the levels moved (keptOf). */
export const isOpen = (save, what) => playerLevel(save) >= unlockLevel(what) || !!save?.player?.kept?.includes(WITH[what] || what);

/** The levels the parts of the game opened at before 0.48.27 (none: from the start; Giant's Hollow with the Forest). */
const BEFORE = { forest: 5, hollow: 5, clothes: 6, forge: 7, magic: 7, petshop: 8, deep: 15, lake: 10, market: 10, swap: 10, advent: 10, museum: 10,
    smithy: 12, mountains: 12, jeweler: 14, casino: 20, nightshop: 20 };
/** What a save from before 0.48.27 keeps (B37, the owner's pick: "anyone who can already go somewhere keeps it"): the
 *  parts the old levels had opened for it that the new ones open later. (js/game/save.js, 24 -> 25: save.player.kept) */
export function keptOf(save) {
    const level = playerLevel(save);
    return Object.keys(T.player.unlocks).filter((id) => T.player.unlocks[id] > level && (BEFORE[id] || 1) <= level);
}

/** Everything a level opens, the lowest level first: [{ id, level }]. */
export const unlockList = () => Object.entries(T.player.unlocks).map(([id, level]) => ({ id, level })).sort((a, b) => a.level - b.level);
/** What a level opens that is open to players now (not switched off while it is built, nor by the owner for a while). */
export const unlocksOn = () => unlockList().filter((u) => featureOn(u.id));

/**
 * Gives the player XP.
 * @returns {{ xp: number, before: number, level: number, opened: string[] }} what was gained, the level
 *   before and after, and what the new levels opened
 */
export function gainPlayerXp(save, xp) {
    xp = Math.max(0, Math.floor(xp) || 0);
    if (!save.player) save.player = { xp: 0 };
    const before = playerLevel(save);
    save.player.xp += xp;
    const level = playerLevel(save);
    return { xp, before, level, opened: unlockList().filter((u) => u.level > before && u.level <= level).map((u) => u.id) };
}

/** What reaching levels above `from` up to `to` gives (T.player.track): [{ level, packs }]. */
export const playerTrackBetween = (from, to) => Object.entries(T.player.track || {}).map(([lv, r]) => ({ level: Number(lv), ...r }))
    .filter((r) => r.level > from && r.level <= to).sort((a, b) => a.level - b.level);
/** The highest level whose track reward was paid (save.player.paid; none: 1, nothing yet). */
export const trackPaid = (save) => (Number.isInteger(save?.player?.paid) && save.player.paid >= 1 ? save.player.paid : 1);

/**
 * After a move (js/game/ops.js applyOp): the track rewards of the levels reached and not paid yet, paid into the
 * save, once each. A save already past them when the track came (no `paid`) gets them all at its next move.
 * @returns {{ level, packs }[]} what was paid (none: [])
 */
export function earnTrack(s) {
    if (!s.player) return [];
    const level = playerLevel(s), paid = trackPaid(s);
    if (level <= paid) return [];
    const due = playerTrackBetween(paid, level);
    for (const r of due) for (const [pack, n] of Object.entries(r.packs || {})) s.packs[pack] = (s.packs[pack] || 0) + n;
    s.player.paid = level;
    return due;
}

/**
 * What a save from before player levels starts with: every stage it has beaten counts as beaten for the
 * first time, and every Farm fight it has had as a win halfway up its stages. (Hunts won and stages
 * played again by hand were never counted, so they give nothing.)
 */
export function earlierXp(save) {
    const cleared = Math.max(0, save.progress?.cleared | 0);
    let xp = 0;
    for (let n = 1; n <= cleared; n++) xp += winXp.newStage(n);
    const fights = Math.max(0, Math.floor(save.counters?.farm) || 0);
    return xp + (cleared ? fights * winXp.farm(Math.ceil(cleared / 2)) : 0);
}
