// The Trail: an endless row of numbered stages in blocks of five, one element per block, with a boss
// (an Elder with extra health) at the end of each block. A stage is fully decided by its number.
import { T } from '../data/tuning.js';
import { CARDS, CARD_IDS } from '../data/cards.js';
import { hashSeed, makeRng } from './rng.js';
import { wildUnit, feedXpOf } from './cards.js';

// wild creatures are always Common ones, so a stage's strength comes from its number alone
const CREATURES = CARD_IDS.filter((id) => CARDS[id].kind === 'creature' && CARDS[id].rarity === 'common');

/** How much stronger than fresh cards the enemies of stage n are. */
export const stageMult = (n) => T.stage.start + T.stage.growA * Math.pow(Math.max(0, n - 1), T.stage.growPow);

export function stageInfo(n) {
    const block = Math.floor((n - 1) / T.stage.areaSize);
    const element = T.elements[block % T.elements.length];
    return {
        n, element, boss: n % T.stage.areaSize === 0, lap: Math.floor(block / T.elements.length) + 1,
        mult: stageMult(n), level: Math.max(1, 1 + Math.round((stageMult(n) - 1) * 100 / T.level.statPct)),
    };
}

/**
 * The enemies of stage n, by slot. A plain stage has three, always of three different elements, so no
 * squad meets a stage that is all strong or all weak against it; the middle one is from the block's
 * own element. A boss stage has that middle one alone, as an Elder worth three creatures.
 */
export function stageEnemies(n) {
    const info = stageInfo(n);
    const rng = makeRng(hashSeed('stage', n));
    const of = (element) => rng.pick(CREATURES.filter((id) => CARDS[id].element === element));
    const [a, b] = rng.shuffle(T.elements.filter((el) => el !== info.element));
    const ids = [of(a), of(info.element), of(b)];
    if (info.boss) return [null, wildUnit(ids[1], info.mult, { elder: true }), null];
    return ids.map((id) => wildUnit(id, info.mult));
}

/** The pack stage n gives: the next one every T.rewards.every stages, up to the last of the row. */
export const stagePack = (n) => T.rewards.trail[Math.min(T.rewards.trail.length - 1, Math.floor((Math.max(1, n) - 1) / T.rewards.every))];

/** What beating stage n for the first time gives: so many packs, more for a boss, and one other pack (`extra`) on top. */
export const stageReward = (n) => (stageInfo(n).boss ? { pack: stagePack(n), count: T.rewards.boss, extra: T.rewards.bossExtra } : { pack: stagePack(n), count: T.rewards.stage });

/** The plain pack the Daily Hunt gives at player level `level`: the best one that level has reached. */
export function dailyPack(level = 1) {
    const row = (T.rewards.dailyByLevel || []).find(([from, pack]) => level >= from && T.packs[pack]);
    return row ? row[1] : T.rewards.pack;
}

/** What the first Daily Hunt win of a day gives at player level `level`. */
export const dailyReward = (level = 1) => ({ pack: dailyPack(level), count: T.rewards.daily });

/** The mutated pack of a plain one (the pack whose `of` is it), or null. */
export const mutatedOf = (pack) => Object.keys(T.packs).find((id) => T.packs[id].of === pack) || null;

/**
 * The pack the day's first Daily Hunt win gives in place of its usual one, or null: some wins only, the
 * mutated one of the level's pack. Which days it comes is fixed by the save's seed and the date, so asking
 * twice gives the same answer.
 */
export function dailyBonus(seed, dateKey, level = 1) {
    const bonus = T.rewards.dailyBonus;
    const pack = bonus && mutatedOf(dailyPack(level));
    if (!pack) return null;
    return makeRng(hashSeed(seed, 'daily-bonus', dateKey)).next() * 100 < bonus.pct ? { pack, count: 1 } : null;
}

export const farmXp = (n) => Math.round(T.farm.xpBase + T.farm.xpPerStage * n);

/** XP a fed card gives on top of the XP it already had. */
export const feedBonus = (cleared) => T.feed.bonusXp + Math.round(T.feed.farmWins * farmXp(cleared));
/** What feeding `card` gives: the XP it had (not what catching up once gave it), feedBonus, and its rarity's. */
export const feedGain = (card, cleared) => feedXpOf(card) + feedBonus(cleared) + (T.feed.rarityXp[CARDS[card.id]?.rarity] || 0);

/** The Daily Hunt: a random squad a little weaker than the player's next stage. */
export function dailyEnemies(seed, dateKey, cleared) {
    const rng = makeRng(hashSeed(seed, 'daily', dateKey));
    const mult = stageMult(cleared + 1) * T.stage.dailyPct / 100;
    return rng.shuffle(CREATURES).slice(0, 3).map((id) => wildUnit(id, mult));
}
