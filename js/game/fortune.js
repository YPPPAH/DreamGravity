// The Fortune Stone and its shards (the numbers: js/data/tuning/fortune.js, the owner's R16-7; the cards: js/data/cards.js;
// the move: js/game/ops.js stoneMake; the window: the tool shed's rack, js/ui/screens/mountains.js):
// - a rock of the mine broken (any but dirt, a chest or the way down: stoneRock), on any floor, holds a Fortune Shard for
//   the player whose hit broke it, one rock in T.fortune.shardIn, on dice of its own (shardOn, as js/game/mine.js rockPack),
//   besides its finds: the Stone and Fortune leave it as it is;
// - the Fortune Stone, an Epic relic (a treasure card: numbered, tradeable as every relic), is made at the tool shed of
//   its first step (shards, ingots, coins) by a player who holds none, and raised there a step at a time up to +5 (its
//   card's `u`: stoneLevelOf). The best one held is the one raised, and the one that counts (one counts however many);
// - while held, a rock's cards come stoneTimes(level, floor) over (withStone): the first floor x1, each step one floor
//   deeper, a floor past the deepest it reaches by its deepest step's. Only the cards of the rock's own finds (its ore,
//   stone, gems and rare finds; dirt's and the chests' as they are), not its coins, packs nor Mining XP. A fraction: its
//   whole copies of each card, and one more in the fraction of a hundred, on the Stone's own dice;
// - a rock's finds as a break gives them (rockFinds): rolled (js/game/mine.js rollFinds), the Stone's, then Fortune's (the
//   Heart of the Mountain's on top: js/game/minetreasure.js withFortune), the Geode Charm's (js/game/relics.js), then the
//   shard. The server's move (js/game/ops.js mineHit) and the page at the break (js/ui/mine.js) both give them so.
import { T } from '../data/tuning.js';
import { CARDS } from '../data/cards.js';
import { hashSeed, makeRng } from './rng.js';
import { heldOf } from './cards.js';
import { isRock, rollFinds } from './mine.js';
import { withFortune } from './minetreasure.js';
import { withCharm } from './relics.js';
import { pickOf } from './pickaxes.js';

const F = () => T.fortune;
/** The cards' ids. */
export const SHARD = 'fortune_shard', STONE = 'fortune_stone';
/** The Stone's top step: +5. */
export const stoneMax = () => F().steps.length;
const NOT = new Set(['dirt', 'chest', 'bigchest', 'gate']);
/** Whether a kind of rock is one the shards lie in and the Stone works on: every rock but dirt, the chests and the way down. */
export const stoneRock = (kind) => isRock(kind) && !NOT.has(kind);

/** A Stone's level: its card's `u`, +1 to the top (one with none, as made: +1). */
export const stoneLevelOf = (card) => (Number.isInteger(card?.u) && card.u >= 1 ? Math.min(card.u, stoneMax()) : 1);
/** The Stone a save holds that counts, and is raised: the highest, the lowest number of those (null: none held). */
export function heldStone(save) {
    let best = null;
    for (const c of Object.values(save?.cards || {})) {
        if (c?.id !== STONE) continue;
        if (!best || stoneLevelOf(c) > stoneLevelOf(best) || (stoneLevelOf(c) === stoneLevelOf(best) && c.n < best.n)) best = c;
    }
    return best;
}
/** The level of the Stone a save holds (0: none). */
export const stoneLevel = (save) => { const c = heldStone(save); return c ? stoneLevelOf(c) : 0; };
/** The deepest floor a Stone of a level reaches (the floors past it keep its deepest step's). */
export const stoneFloor = (level) => level + 1;
/** How many times over a rock's cards come on a floor with a Stone of a level (0: none): x1 on the first floor and
 *  without one; on floor f the step of floor f, or the Stone's last when f is past it; by the pickaxe dug with (`pick`:
 *  its id) when T.fortune.byPick has its own (the owner's R16-9: the harder the rock for the pickaxe, the more). */
export function stoneTimes(level, floor, pick = null) {
    const k = Math.min(level, floor - 1);
    if (k < 1) return 1;
    const own = typeof pick === 'string' && Object.hasOwn(F().byPick || {}, pick) ? F().byPick[pick][k - 1] : undefined;
    return Number.isFinite(own) ? own : F().steps[k - 1].times;
}
/** The pickaxes with numbers of their own (T.fortune.byPick), in the pickaxes' order. */
export const stonePicks = () => Object.keys(F().byPick || {});
/** In how many rocks of a floor a Fortune Shard lies (T.fortune.shardIn: a floor past the list, its last). */
export const shardInOf = (floor) => { const list = [].concat(F().shardIn); return list[Math.min(Math.max(1, floor), list.length) - 1]; };

/** What the Stone's next step takes: { to, needs, coins } (to 1: made), or null at its top. */
export function stoneNext(save) {
    const level = stoneLevel(save);
    if (level >= stoneMax()) return null;
    const s = F().steps[level];
    return { to: level + 1, needs: { ...s.needs }, coins: s.coins };
}
/** Why the Stone cannot be made, or raised, now, in words ('' : it can). */
export function stoneWhy(save) {
    const next = stoneNext(save);
    if (!next) return `The ${CARDS[STONE].name} is at +${stoneMax()} already.`;
    const short = Object.entries(next.needs).filter(([k, n]) => heldOf(save, k) < n);
    if (short.length) return `It takes ${short.map(([k, n]) => `${n - heldOf(save, k)} more ${CARDS[k].name}`).join(' and ')}.`;
    if ((save.coins || 0) < next.coins) return `You need ${next.coins - (save.coins || 0)} more coins.`;
    return '';
}

/** A rock's dice for `what`: by the save's seed, the day, the cell and the floor (the first floor's without it, as the
 *  loot's: js/game/mine.js rollFinds). */
const dice = (what, seed, day, cell, floor = 1) => makeRng(floor > 1 ? hashSeed(seed, what, day, cell, floor) : hashSeed(seed, what, day, cell));
/** Whether a rock broken holds a Fortune Shard for this save: one in T.fortune.shardIn of those it lies in. */
export const shardOn = (seed, day, cell, kind, floor = 1) => stoneRock(kind) && shardInOf(floor) > 0 && !!CARDS[SHARD] && dice('mine-shard', seed, day, cell, floor).next() * shardInOf(floor) < 1;
/** A rock's finds with the Stone's (`level`: the one held, 0 none; `pick`: the pickaxe dug with): its cards stoneTimes
 *  over; `stone`: how many it added. */
export function withStone(r, seed, day, cell, kind, floor, level, pick = null) {
    const times = stoneRock(kind) ? stoneTimes(level, floor, pick) : 1;
    if (!(times > 1) || !r.cards.length) return r;
    const whole = Math.floor(times), part = times - whole, rng = dice('mine-stone', seed, day, cell, floor);
    const cards = r.cards.flatMap((id) => Array(whole + (rng.next() < part ? 1 : 0)).fill(id));
    return { ...r, cards, stone: cards.length - r.cards.length };
}
/** A rock's finds with its Fortune Shard, when it holds one (`shard`: true). */
export const withShard = (r, seed, day, cell, kind, floor) => (shardOn(seed, day, cell, kind, floor) ? { ...r, cards: [...r.cards, SHARD], shard: true } : r);

/**
 * What a rock broken gives a save, its cards, coins and packs: { cards, coins, packs, stone?, shard? }. `o`: the Mining
 * level as it broke (`level`: its pack, js/game/mine.js rockPack), the Stone held (`stone`: its level), Fortune (`fortune`:
 * in how many of a hundred) and the Geode Charm's (`charm`, at `now`), as the save was before the move.
 */
export function rockFinds(save, day, cell, kind, floor, o) {
    const seed = save.seed;
    const stoned = withStone(rollFinds(seed, day, cell, kind, floor, o.level), seed, day, cell, kind, floor, o.stone || 0, pickOf(save).id);
    return withShard(withCharm(withFortune(stoned, seed, day, cell, floor, o.fortune || 0), save, day, cell, floor, o.now, o.charm), seed, day, cell, kind, floor);
}
