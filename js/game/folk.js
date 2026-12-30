// The townsfolk (the owner's ask of 2026-12-30, their picks: js/data/tuning/folk.js): people of the town who walk about
// the maps by the hour, the same for everybody, some with a request (things for goods) or a small quest for each player.
//
// Where somebody is comes from the clock alone (folkWhere, folkSpot), so every page draws them at the same places. A
// player's jobs of the day are drawn from their save's seed and the day (folkJobs): the people with requests, the
// things and how many, and a task of each quest giver. The save keeps only the day's board (`save.folk`: { day, level,
// river, base, done, gifts }): the level the jobs were drawn at and whether the River was open (so a level-up does not
// change them mid-day), every count of the
// bingo's tasks when the day began (a quest counts from there: js/game/bingo.js COUNTS), who was already helped, and the
// gift each job pays as drawn when the day began (so it stays the one shown: folkKept).
// The board is begun by the day's first move (folkDay, from js/game/ops.js applyOp), as the bingo's week is.
import { T } from '../data/tuning.js';
import { CARDS } from '../data/cards.js';
import { GIFT_SPOTS } from '../data/gift-spots.js';
import { hashSeed, makeRng } from './rng.js';
import { hourOf } from './night.js';
import { countsOf, COUNTS } from './bingo.js';
import { isOpen, playerLevel, playerXpFor, playerXpForNext } from './player.js';
import { riverOpen } from './fishing.js';
import { heldOf } from './cards.js';
import { dailyPack } from './stages.js';
import { writeLook } from './profile.js';
import { underBuilt } from './townbuilt.js';
import { drawBonus, isBonus } from './bonus.js';

const F = () => T.folk;
const HOUR = 3600 * 1000;

/** The townsfolk's ids, in the order they are listed. */
export const FOLK = Object.keys(T.folk.people);
/** A townsperson's tuning, or null. */
export const person = (id) => (typeof id === 'string' && Object.hasOwn(F().people, id) ? F().people[id] : null);
/** What a townsperson looks like: a look's word (js/game/profile.js), the hat apart (js/ui/hero.js wearing). */
export const folkLook = (id) => writeLook({ cape: 'none', ...person(id).look });
/** The maps they walk on (those with spots to stroll between). */
export const FOLK_MAPS = Object.keys(GIFT_SPOTS);

/** Where a townsperson is at a time: a map, or null (at home). */
export function folkWhere(id, now) {
    const p = person(id);
    if (!p || !Number.isFinite(now)) return null;
    const h = hourOf(now), hours = [...p.hours].sort((a, b) => a[0] - b[0]);
    const at = hours.filter(([from]) => from <= h).at(-1) || hours.at(-1);           // (before the day's first: the day before's last)
    return FOLK_MAPS.includes(at[1]) ? at[1] : null;
}
/** When a townsperson goes on from where they are at `now`: the next hour of theirs, as a time. */
export function folkLeaves(id, now) {
    const p = person(id), h = hourOf(now);
    const next = [...p.hours].map(([from]) => from).sort((a, b) => a - b).find((from) => from > h);
    const wait = next === undefined ? 24 - h + Math.min(...p.hours.map(([from]) => from)) : next - h;
    return now + Math.round(wait * HOUR);
}
/** Who is on a map at a time. */
export const folkOn = (map, now) => FOLK.filter((id) => folkWhere(id, now) === map);
/** Where a townsperson is about for a job: where they are now, or were `graceMs` ago (they just went on), or null.
 *  `open`: whether the player may be on a map: of the two, the first open to them (one who went on to a map not open to
 *  the player yet, the Mountains or the River, is still helped where they were: bug hunt 6). */
export function folkAbout(id, now, open = () => true) {
    const maps = [folkWhere(id, now), folkWhere(id, now - F().graceMs)].filter(Boolean);
    return maps.find(open) || maps[0] || null;
}


/** How far a townsperson keeps from a gift lying on the map (and from one another): no standing on one (the owner). */
export const FOLK_CLEAR = 22;
/** Where a townsperson stands on a map at a time ([x, y]: their feet): any of the map's open spots, a new one every
 *  T.folk.strollMs (each on a beat of their own), so that they walk across it, through the middle (the owner, 2026-12-30:
 *  "townspeople dont transit the center of the plaza they all stay at the top borders all together": till 0.48.54 each
 *  kept to the few spots nearest a spot of the day). The same on every page. The map's spots are the gifts'
 *  (js/data/gift-spots.js), but those under a town building that stands. The beat's spot is drawn from all of them;
 *  only when it is taken (`avoid`, [[x, y]]: the gifts lying there now, the others already placed, within FOLK_CLEAR)
 *  do they stand at the open spot nearest it, so that a gift picked up or another one moving sends nobody else off
 *  mid-walk (till 0.48.55 the draw was among the open spots, and any change before them moved them: bug hunt 6). */
export function folkSpot(id, map, now, avoid = []) {
    const all = GIFT_SPOTS[map];
    if (!all?.length) return null;
    const free = all.filter((p) => !underBuilt(map, p));
    const spots = free.length ? free : all;
    const lag = hashSeed('folk-beat', id) % F().strollMs;
    const beat = Math.floor((now + lag) / F().strollMs);
    const spot = spots[makeRng(hashSeed('folk-stroll', id, map, beat)).int(spots.length)];
    const near = (p, [x, y]) => Math.hypot(p[0] - x, p[1] - y);
    const open = spots.filter((p) => !avoid.some((a) => near(p, a) < FOLK_CLEAR));
    if (!open.length || open.includes(spot)) return spot;
    return open.reduce((best, p) => (near(p, spot) < near(best, spot) ? p : best));
}
/** When a townsperson next sets off for another spot (their beat's end). */
export function folkNextStroll(id, now) {
    const lag = hashSeed('folk-beat', id) % F().strollMs;
    return (Math.floor((now + lag) / F().strollMs) + 1) * F().strollMs - lag;
}

// ------------------------------------------------------------------ a player's jobs
/** Whether a player can come by a thing a request asks for: where it is found is open to them (`river`: the River). */
function canGet(save, id, river) {
    const c = CARDS[id];
    if (!c) return false;
    if (c.kind === 'fish') return c.water === 'river' ? river : isOpen(save, 'lake');
    if (c.source === 'water') return isOpen(save, 'lake');
    if (c.source === 'river') return river;
    return isOpen(save, 'forest');
}
/** Whether a player can do a quest's task: what it counts is open to them. */
const TASK_OPEN = {
    fish: (s) => isOpen(s, 'lake'), forest: (s) => isOpen(s, 'forest'), shake: () => true, cave: () => true, trips: (s) => isOpen(s, 'trips'),
    geode: (s) => isOpen(s, 'mountains'), bottle: (s, river) => river, dam: (s, river) => river, dry: (s, river) => river, packs: () => true, upgrade: (s) => isOpen(s, 'forge'),
    craft: (s) => isOpen(s, 'forge'), dust: (s) => isOpen(s, 'magic'), museum: (s) => isOpen(s, 'museum'), merchant: (s) => isOpen(s, 'merchants'),
};
const canDo = (save, task, river) => typeof COUNTS[task] === 'function' && !!F().quest.goals[task] && !!TASK_OPEN[task]?.(save, river);

/** The day's board as kept in the save, or a new one (not kept yet: folkDay keeps it at the day's first move). */
export function folkBoard(save, day) {
    const b = save.folk;
    if (b && b.day === day) return b;
    return { day, level: playerLevel(save), river: riverOpen(save), base: countsOf(save), done: [] };
}
/** The day's board as it is kept: with `gifts` ({ who: gift }), what each job pays as drawn when the board began, so
 *  that a gift stays the one shown all day whatever the player holds, makes or reaches meanwhile (till 0.48.55 it was
 *  drawn again from the save each time: bug hunt 6). A board kept before has none: they are drawn when it is next kept. */
export function folkKept(save, day) {
    const b = folkBoard(save, day);
    return b.gifts ? b : { ...b, gifts: Object.fromEntries(Object.values(folkJobs(save, day)).map((j) => [j.who, j.gift])) };
}
/** Begins the day's board at its first move (`before`: the save before it, whose counts the quests count from). */
export function folkDay(before, s, day) {
    if (typeof day !== 'string' || (s.folk?.day === day && s.folk.gifts)) return;
    s.folk = s.folk?.day === day ? { ...s.folk, gifts: folkKept(before, day).gifts } : folkKept(before, day);
}

const round5 = (n) => Math.max(5, Math.round(n / 5) * 5);
/** The coins a request pays for `n` of a thing: its worth, by T.folk.ask.coinsPct (js/game/uses.js shows it too). */
export const askCoins = (id, n) => round5((worthOf(id) * n * F().ask.coinsPct) / 100);
/** What a thing is worth for a request: a fish its price, a material its Market worth by rarity. */
const worthOf = (id) => (CARDS[id]?.kind === 'fish' ? CARDS[id].price || 0 : T.market.material[CARDS[id]?.rarity] ?? 20);

/**
 * A player's jobs of a day: { who: job }, where a job is { who, kind: 'ask', id, n, coins, gift, xp } or { who, kind:
 * 'quest', task, n, coins, gift, xp }; the people with nothing for the player that day are left out. `gift`: what it
 * pays besides its coins and XP, drawn for the job (js/game/bonus.js: some of the next pickaxe's things, ores, a geode,
 * Stardust or the pack of the day; till 0.48.53 always the pack of the day), the one kept with the board once it began.
 */
export function folkJobs(save, day) {
    const b = folkBoard(save, day), level = b.level, river = !!b.river;
    // (what is open to the player as at the board's level: a level reached during the day changes none of its jobs)
    const at = { ...save, player: { ...save.player, xp: playerXpFor(level) } };
    const rng = makeRng(hashSeed(save.seed, 'folk', day));
    const pack = dailyPack(level);
    const xpOf = (pct) => Math.round((playerXpForNext(level) * pct) / 100);      // (as js/game/levelups.js playerShare, at the board's level)
    const out = {};
    // (the sailor's and the miner's pack: one of their work, T.folk.people `packs`, by the board's level)
    const packOf = (who) => (person(who).packs || []).filter(([lv, id]) => level >= lv && T.packs[id]).at(-1)?.[1] || pack;
    const giftOf = (who) => drawBonus(at, makeRng(hashSeed(save.seed, 'folk-gift', day, who)), { pack: packOf(who) });
    const askers = FOLK.filter((id) => person(id).asks?.some((x) => canGet(at, x, river)));
    for (const who of rng.shuffle(askers).slice(0, F().asks)) {
        const ids = person(who).asks.filter((x) => canGet(at, x, river));
        const id = ids[rng.int(ids.length)];
        const [lo, hi] = F().ask.count[CARDS[id].rarity] || [1, 1];
        const n = lo + rng.int(hi - lo + 1);
        out[who] = { who, kind: 'ask', id, n, coins: askCoins(id, n), gift: b.gifts?.[who] || giftOf(who), xp: xpOf(F().ask.xpPct) };
    }
    const questers = FOLK.filter((id) => person(id).quests?.some((t) => canDo(at, t, river))).slice(0, F().quests);
    for (const who of questers) {
        const tasks = person(who).quests.filter((t) => canDo(at, t, river));
        const task = tasks[rng.int(tasks.length)];
        out[who] = { who, kind: 'quest', task, n: F().quest.goals[task], coins: round5(F().quest.coins + F().quest.coinsPerLevel * level), gift: b.gifts?.[who] || giftOf(who), xp: xpOf(F().quest.xpPct) };
    }
    return out;
}
/** How much of a quest's task the player did since the day's board began. */
export function questDone(save, day, task) {
    const b = folkBoard(save, day), c = COUNTS[task];
    if (typeof c !== 'function') return 0;
    const now = Number(c(save)) || 0;
    return Math.max(0, now - (Object.hasOwn(b.base, task) ? b.base[task] : now));
}
/** Whether a job was done that day. */
export const jobDone = (save, day, who) => folkBoard(save, day).done.includes(who);
/** Whether a job can be done now: a request, the things held; a quest, its task done enough times. */
export const jobReady = (save, day, job) => (job.kind === 'ask' ? heldOf(save, job.id) >= job.n : questDone(save, day, job.task) >= job.n);

/** The board as a save may keep it, or null when it is not one (js/game/save.js validate drops it then). */
export function cleanFolk(b) {
    if (!b || typeof b !== 'object' || typeof b.day !== 'string' || !Number.isSafeInteger(b.level) || b.level < 1 || typeof b.river !== 'boolean') return null;
    if (!b.base || typeof b.base !== 'object' || Array.isArray(b.base) || !Object.values(b.base).every((n) => Number.isSafeInteger(n) && n >= 0)) return null;
    if (!Array.isArray(b.done) || !b.done.every((id) => person(id))) return null;
    // (the jobs' gifts: a broken list is drawn again, as for a board kept before there were any)
    const gifts = b.gifts;
    if (gifts !== undefined && !(gifts && typeof gifts === 'object' && !Array.isArray(gifts) && Object.entries(gifts).every(([who, g]) => person(who) && isBonus(g)))) {
        const out = { ...b };
        delete out.gifts;
        return out;
    }
    return b;
}
