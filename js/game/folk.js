// The townsfolk (the owner's ask of 2026-12-30, their picks: js/data/tuning/folk.js): people of the town who walk about
// the maps by the hour, the same for everybody, some with a request (things for goods) or a small quest for each player.
//
// Where somebody is comes from the clock alone (folkWhere, folkSpot), so every page draws them at the same places. A
// player's jobs of the day are drawn from their save's seed and the day (folkJobs): the people with requests, the
// things and how many, and a task of each quest giver. The save keeps only the day's board (`save.folk`: { day, level,
// river, base, done, gifts, asks }): the level the jobs were drawn at and whether the River was open (so a level-up does
// not change them mid-day), every count of the
// bingo's tasks when the day began (a quest counts from there: js/game/bingo.js COUNTS), who was already helped, the
// gift each job pays as drawn when the day began (so it stays the one shown: folkKept), and each request as drawn then:
// what it asks, how many and what it pays (drawn from what the player held then: askOf).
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
import { packCoins } from './merchant.js';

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
 *  drawn again from the save each time: bug hunt 6), and `asks` ({ who: { id, n, pay } }), each request as drawn then
 *  from what the player held (till 0.48.56 a request did not go by it). A board kept before has neither, or no `asks`:
 *  they are drawn when it is next kept, from the save as it is then. */
export function folkKept(save, day) {
    const b = folkBoard(save, day);
    if (b.gifts && b.asks) return b;
    const jobs = Object.values(folkJobs(save, day));
    return {
        ...b,
        gifts: b.gifts || Object.fromEntries(jobs.map((j) => [j.who, j.gift])),
        asks: b.asks || Object.fromEntries(jobs.filter((j) => j.kind === 'ask').map((j) => [j.who, { id: j.id, n: j.n, pay: j.pay }])),
    };
}
/** Begins the day's board at its first move (`before`: the save before it, whose counts the quests count from, and
 *  whose things held the requests are drawn from). */
export function folkDay(before, s, day) {
    if (typeof day !== 'string' || (s.folk?.day === day && s.folk.gifts && s.folk.asks)) return;
    if (s.folk?.day !== day) { s.folk = folkKept(before, day); return; }
    const kept = folkKept(before, day);
    s.folk = { ...s.folk, gifts: s.folk.gifts || kept.gifts, asks: s.folk.asks || kept.asks };
}

const round5 = (n) => Math.max(5, Math.round(n / 5) * 5);
/** What one of a thing is worth for a request: a fish its price, a material its Market worth by rarity. */
export const askWorth = (id) => (CARDS[id]?.kind === 'fish' ? CARDS[id].price || 0 : T.market.material[CARDS[id]?.rarity] ?? 20);
/** How much of a whole request's XP and gift one pays (0 to 1): what it asks is worth, against T.folk.ask.fullPerLevel x
 *  the player level (the owner, 2026-12-31: a request of 3 stones pays as little). */
export const askPart = (id, n, level) => Math.min(1, (askWorth(id) * n) / (F().ask.fullPerLevel * Math.max(1, level)));
/** The kind of a thing, for the pack a request pays (T.folk.ask.packs): a fish, an ore (one the Mining Pack holds), or
 *  another material. */
export const askKind = (id) => (CARDS[id]?.kind === 'fish' ? 'fish' : T.packs.mining?.cards?.includes(id) ? 'ore' : 'material');
/** The most a request may ask of a thing, for a player holding `held` of it (T.folk.ask: the rarity's top, or a share of
 *  the pile). */
export function askTop(id, held) {
    const A = F().ask, [, hi] = A.count[CARDS[id]?.rarity] || [1, 1];
    return Math.min(A.most, Math.max(hi, Math.round((held * A.share) / 100)));
}
/** The pack of a kind a request pays at a player level, for a share of its worth: of those open at the level, the
 *  costliest the share pays for once, else the first. */
export function kindPack(kind, level, share) {
    const rows = (F().ask.packs[kind] || []).filter(([lv, id]) => level >= lv && packCoins(id));
    const fit = rows.filter(([, id]) => packCoins(id) <= share);
    return (fit.length ? fit.reduce((a, b) => (packCoins(b[1]) > packCoins(a[1]) ? b : a)) : rows[0])?.[1] || null;
}
/** The packs a request's random pack is drawn among, for a share of its worth: those the Pack Peddler sells that the share
 *  pays for once (all of them, when it pays for none), each as likely as 10,000 ÷ its coins (as its mystery pack). */
export function randomPacks(share) {
    const all = Object.keys(T.packs).filter((id) => packCoins(id));
    const fit = all.filter((id) => packCoins(id) <= share);
    return Object.fromEntries((fit.length ? fit : all).map((id) => [id, 10000 / packCoins(id)]));
}

/** Whole numbers of the things `least` (one or two, those held least first) as near as they come to `worth`: one of
 *  them alone, the other alone, or half the worth in the first and the rest in the second; the nearest of those (two
 *  kinds before one, the first before the second when as near), at least one of something. */
export function payThings(least, worth) {
    const [a, b] = least, w = askWorth;
    if (!a) return {};
    const alone = (id) => ({ [id]: Math.max(1, Math.round(worth / w(id))) });
    const ways = [];
    if (b) {
        const na = Math.max(1, Math.round(worth / 2 / w(a)));
        const nb = Math.round((worth - na * w(a)) / w(b));
        if (nb >= 1) ways.push({ [a]: na, [b]: nb });
    }
    ways.push(alone(a));
    if (b) ways.push(alone(b));
    const off = (way) => Math.abs(Object.entries(way).reduce((t, [id, n]) => t + n * w(id), 0) - worth);
    return ways.reduce((best, way) => (off(way) < off(best) ? way : best));
}

/**
 * A request of a townsperson for a player (`save`: as at the board's level; `ids`: the things of theirs the player can come
 * by; `rng`: the request's own): { id, n, pay: { cards, packs } }. The thing: each as likely as 1 + the square root of how
 * many the player holds of it, so a big pile is likely but not sure; how many: 1 to askTop, each as likely. Its pay: the
 * other things the player holds least of (T.folk.ask.kinds of them; held alike: drawn) among those worth no more than
 * what is given (so that it stays in proportion: none, the cheapest one), as near as whole ones come to what is given
 * is worth; and packs worth about T.folk.ask.packPct % of it: the pack of the kind of the thing held least,
 * or 1 time in T.folk.ask.randomOneIn a random one, as many as the share pays for, and one more as likely as what is left
 * of it. (One who has nothing else the player can come by pays the whole worth in packs.)
 */
export function askOf(save, ids, rng, level) {
    const A = F().ask;
    const id = ids[rng.weighted(ids.map((x) => 1 + Math.sqrt(heldOf(save, x))))];
    const n = 1 + rng.int(askTop(id, heldOf(save, id)));
    const worth = askWorth(id) * n;
    const others = rng.shuffle(ids.filter((x) => x !== id)).sort((a, b) => heldOf(save, a) - heldOf(save, b));
    const fit = others.filter((x) => askWorth(x) <= worth);
    const least = fit.length ? fit.slice(0, A.kinds) : [...others].sort((a, b) => askWorth(a) - askWorth(b)).slice(0, 1);
    const share = (worth * (least.length ? A.packPct : 100)) / 100;
    const pick = rng.int(A.randomOneIn) === 0 ? Object.entries(randomPacks(share)) : null;
    const pack = pick ? pick[rng.weighted(pick.map(([, w]) => w))][0] : kindPack(askKind(least[0] || id), level, share);
    const k = pack ? Math.max(least.length ? 0 : 1, Math.floor(share / packCoins(pack) + rng.next())) : 0;
    return { id, n, pay: { cards: payThings(least, worth), packs: k > 0 ? { [pack]: k } : {} } };
}

/**
 * A player's jobs of a day: { who: job }, where a job is { who, kind: 'ask', id, n, pay, gift, xp } (askOf: what it asks
 * and what it pays for it, kept with the board once it began) or { who, kind: 'quest', task, n, coins, gift, xp }; the
 * people with nothing for the player that day are left out. `gift`: what it pays besides, drawn for the job
 * (js/game/bonus.js: some of the next pickaxe's things, ores, a geode, Stardust or the pack of the day; till 0.48.53
 * always the pack of the day), the one kept with the board once it began.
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
        rng.next();
        rng.next();               // (the thing and how many as drawn till 0.48.56: so the quests drawn after stay the day's)
        const ask = b.asks?.[who] || askOf(at, ids, makeRng(hashSeed(save.seed, 'folk-ask', day, who)), level);
        // (its XP and gift in proportion to it, askPart: the gift as likely as its share, drawn once and kept, none too)
        const part = askPart(ask.id, ask.n, level);
        const gift = b.gifts && Object.hasOwn(b.gifts, who) ? b.gifts[who] : makeRng(hashSeed(save.seed, 'folk-gift-part', day, who)).next() < part ? giftOf(who) : null;
        out[who] = { who, kind: 'ask', id: ask.id, n: ask.n, pay: ask.pay, gift, xp: Math.max(1, Math.round(xpOf(F().ask.xpPct) * part)) };
    }
    const questers = FOLK.filter((id) => person(id).quests?.some((t) => canDo(at, t, river))).slice(0, F().quests);
    for (const who of questers) {
        const tasks = person(who).quests.filter((t) => canDo(at, t, river));
        const task = tasks[rng.int(tasks.length)];
        out[who] = { who, kind: 'quest', task, n: F().quest.goals[task], coins: round5(F().quest.coins + F().quest.coinsPerLevel * level), gift: b.gifts?.[who] || giftOf(who), xp: xpOf(F().quest.xpPct[task] ?? 1) };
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
    // (the jobs' gifts and the requests: a broken list is drawn again, as for a board kept before there were any)
    const list = (x, ok) => x && typeof x === 'object' && !Array.isArray(x) && Object.entries(x).every(([who, v]) => person(who) && ok(v, who));
    const out = { ...b };
    if (b.gifts !== undefined && !list(b.gifts, (g) => g === null || isBonus(g))) delete out.gifts;      // (null: a small request's, none)
    if (b.asks !== undefined && !list(b.asks, isAsk)) delete out.asks;
    return out.gifts === b.gifts && out.asks === b.asks ? b : out;
}
/** Whether a kept request is one as drawn (askOf): one of the person's things, how many, and a pay of things and packs. */
function isAsk(a, who) {
    const counts = (x, ok) => x && typeof x === 'object' && !Array.isArray(x) && Object.entries(x).every(([id, n]) => ok(id) && Number.isSafeInteger(n) && n > 0);
    return !!a && typeof a === 'object' && !!person(who).asks?.includes(a.id) && Number.isSafeInteger(a.n) && a.n > 0 && !!a.pay && typeof a.pay === 'object'
        && counts(a.pay.cards, (id) => Object.hasOwn(CARDS, id) && (CARDS[id].kind === 'fish' || CARDS[id].kind === 'material')) && counts(a.pay.packs, (id) => Object.hasOwn(T.packs, id));
}
