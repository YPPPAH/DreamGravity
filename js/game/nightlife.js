// Night life's own things (T.night.life moonleaf, moths, stars: the owner's picks, 2026-12-24). Unlike the fireflies
// (shared, as a shaken tree: js/game/forage.js) each is a player's own, counted a night in save.night, beside what the
// night market sold them (js/game/night.js): { key, bought, leaf: [spot], moths: ['scene.lamp'], stars: [turn] }.
// They are out only while night life is on (nightLife in js/game/night.js: the one switch), and what each gives comes
// of the move's dice, the server's (DICE in server/play.js): a page knows the save's seed, and would know it before.
//   moonleaf   a few plants in the Forest, on spots of js/data/night-spots.js picked by the night's name (the same for
//              everybody), each walked into once for a Moonleaf (or Nightshade, or Rare Petals)
//   moths      round the lamps of the Plaza and the outpost: a few out at once on each, the lamps taken in an order of
//              the night's; each caught gives a little Stardust, so many a night
//   stars      shooting stars over the Lake and the River, the same for everybody: the clock in turns, a star in some of
//              them (by the turn's number alone); tapped while seen, XP of a kind the dice draw
import { T } from '../data/tuning.js';
import { MOONLEAF_SPOTS, MOTH_LAMPS } from '../data/night-spots.js';
import { nightLife, nightKey } from './night.js';
import { hashSeed, makeRng } from './rng.js';
import { playerXpForNext, playerLevel, isOpen } from './player.js';
import { miningInfo } from './mine.js';
import { featureOn } from '../data/features.js';
import { masteryInfo } from './fishing.js';
import { luckXpForNext, luckLevel, luckOff } from './luck.js';

const L = () => T.night.life;

/** A save's record of the night `key` (null: nothing done that night yet, or by day). */
const recOf = (save, key) => (key && save?.night?.key === key ? save.night : null);

/** The record a move writes into: the save's, made anew when it is of another night (the market's bought with it). */
export function nightRec(s, key) {
    if (s.night?.key !== key) s.night = { key, bought: {} };
    return s.night;
}

// ------------------------------------------------------------ moonleaf
/** Tonight's moonleaf, the same for everybody: [{ spot, at: [x, y] }]; spot i is one of every n-th of the spots. [] by day. */
export function leafSpots(key) {
    if (!key) return [];
    const all = MOONLEAF_SPOTS.forest || [];
    const n = Math.min(L().moonleaf.perNight, all.length);
    return Array.from({ length: n }, (_, spot) => {
        const mine = all.filter((_, i) => i % n === spot);
        return { spot, at: mine[makeRng(hashSeed('moonleaf', key, spot)).int(mine.length)].slice(0, 2) };
    });
}
/** The moonleaf out for a save now: tonight's it has not picked ([] by day, or with night life off). */
export function leavesOut(save, now) {
    if (!nightLife(now)) return [];
    const key = nightKey(now);
    const picked = recOf(save, key)?.leaf || [];
    return leafSpots(key).filter((l) => !picked.includes(l.spot));
}
/** What a moonleaf gives (`rng`: the move's dice): a card id of T.night.life.moonleaf.finds, by weight. */
export function leafFind(rng) {
    const F = L().moonleaf.finds;
    const ids = Object.keys(F);
    return ids[rng.weighted(ids.map((id) => F[id]))];
}

// ------------------------------------------------------------ moths
/** How many moths a save may still catch tonight (0 by day). */
export const mothsLeft = (save, now) => (nightLife(now) ? Math.max(0, L().moths.perNight - (recOf(save, nightKey(now))?.moths || []).length) : 0);

/**
 * The moths out on a map for a save now: [{ lamp, at: [x, y] (the light they go round), stand: [x, y] (where it is caught
 * from) }]: tonight's order of the map's lamps (the same for everybody), the first `slots` it has not caught at, never
 * more than it may still catch. [] by day, or once it caught all it may.
 */
export function mothsOut(save, now, scene) {
    const lamps = Object.hasOwn(MOTH_LAMPS, scene) ? MOTH_LAMPS[scene] : null;
    const left = lamps ? mothsLeft(save, now) : 0;
    if (!left) return [];
    const key = nightKey(now);
    const caught = recOf(save, key)?.moths || [];
    const order = makeRng(hashSeed('moths', key, scene)).shuffle(lamps.map((_, i) => i));
    return order.filter((i) => !caught.includes(`${scene}.${i}`)).slice(0, Math.min(L().moths.slots[scene] || 0, left))
        .map((lamp) => ({ lamp, at: lamps[lamp].slice(0, 2), stand: lamps[lamp].slice(2, 4) }));
}
/** The Stardust a moth gives (`rng`: the move's dice), by T.night.life.moths.dust. */
export function mothDust(rng) {
    const D = L().moths.dust;
    const amounts = Object.keys(D);
    return Number(amounts[rng.weighted(amounts.map((a) => D[a]))]);
}

// ------------------------------------------------------------ shooting stars
/** The turn of the clock a time is in: a star at most in each (T.night.life.stars.everyMs). */
export const starTurn = (now) => Math.floor(now / L().stars.everyMs);

/**
 * The shooting star of a turn, the same for everybody, or null (none in it, or it would fall by day): { turn, scene,
 * from, until (ms: it is seen from, until), path: [x0, y0, x1, y1] (where it starts and ends, in parts of the view's
 * width and height: from high on the right, down to the left) }. It is over within its turn.
 */
export function starAt(turn) {
    const S = L().stars;
    if (!Number.isSafeInteger(turn) || turn < 0) return null;
    const rng = makeRng(hashSeed('star', turn));
    if (rng.next() * 100 >= S.chance) return null;
    const from = turn * S.everyMs + Math.floor(rng.next() * Math.max(1, S.everyMs - S.showMs));
    if (!nightLife(from) || !nightLife(from + S.showMs)) return null;
    const scene = S.scenes[rng.int(S.scenes.length)];
    // (in the view's upper half, under what the page puts along its top: the bar, a notice)
    const x0 = 0.55 + rng.next() * 0.4, y0 = 0.16 + rng.next() * 0.18;
    const path = [x0, y0, x0 - 0.45 - rng.next() * 0.2, y0 + 0.12 + rng.next() * 0.12].map((v) => Math.round(v * 1000) / 1000);
    return { turn, scene, from, until: from + S.showMs, path };
}
/** How many stars a save may still catch tonight (0 by day). */
export const starsLeft = (save, now) => (nightLife(now) ? Math.max(0, L().stars.perNight - (recOf(save, nightKey(now))?.stars || []).length) : 0);
/** Whether a save caught the star of a turn tonight. */
export const starCaught = (save, now, turn) => (recOf(save, nightKey(now))?.stars || []).includes(turn);
/**
 * The stars over a map from `now` on, for `turns` turns, that a save may still catch: [star] (the page shows each as its
 * time comes). [] once it caught all it may tonight.
 */
export function starsComing(save, now, scene, turns = 3) {
    if (!starsLeft(save, now)) return [];
    const t = starTurn(now);
    return Array.from({ length: turns }, (_, i) => starAt(t + i)).filter((st) => st && st.scene === scene && st.until > now && !starCaught(save, now, st.turn));
}

/**
 * The kinds of XP a star can give, and what the next level of each takes for a save (0: nothing to be had: at the top,
 * or switched off). A kind of T.night.life.stars.xp with no line here is never given; the giving is js/game/ops.js
 * starCatch's (Mining XP, on the mountain branch: a line here, its giving there, and its numbers in the tuning).
 */
export const XP_KINDS = {
    player: { need: (s) => playerXpForNext(playerLevel(s)) },
    fishing: { need: (s) => (s.fishing ? masteryInfo(s.fishing.xp).need : 0) },
    luck: { need: (s) => (luckOff() ? 0 : luckXpForNext(luckLevel(s))) },
    // (the Mountains' Mining XP, once they are open to the player)
    mining: { need: (s) => (s.mining && featureOn('mountains') && isOpen(s, 'mountains') ? miningInfo(s.mining.xp).need : 0) },
};

/**
 * What a star gives a save (`rng`: the move's dice): { kind, xp }, a kind it has a level to go in (by weight) and a share
 * of what that level takes (at least `least`); null when there is none.
 */
export function starXp(save, rng) {
    const X = L().stars.xp;
    const kinds = Object.keys(X).filter((k) => Object.hasOwn(XP_KINDS, k) && XP_KINDS[k].need(save) > 0);
    if (!kinds.length) return null;
    const kind = kinds[rng.weighted(kinds.map((k) => X[k].weight))];
    const [lo, hi] = X[kind].share;
    return { kind, xp: Math.max(X[kind].least, Math.round(XP_KINDS[kind].need(save) * (lo + rng.next() * (hi - lo)) / 100)) };
}
