// The only place a save changes. applyOp(save, op, ctx) returns a new save and a result; it never
// touches the one it was given. ctx carries what the rules may not read for themselves:
//   ctx.now      the wall clock in milliseconds
//   ctx.dateKey  today's date as text (for the Daily Hunt)
// A wrong move throws an Error whose message can be shown to the player.
import { T } from '../data/tuning.js';
import { CARDS } from '../data/cards.js';
import { hashSeed, makeRng } from './rng.js';
import { emptySquad, PLACE_ID, keepLetters } from './save.js';
import { uidOf, unitOf, valueOf, levelOf, gainXp, hasLevels, hasStats, gainFarmXp, feedXpOf, fits, mint, serialGiver, countOf, isMaxLevel, totalXpFor, upgradeOf, upgradeCost, upgradeChance } from './cards.js';
import { openPack, packCounts } from './packs.js';
import { replay, playOut } from './battle.js';
import { autoAction } from './ai.js';
import { adventDay, adventDate, adventPack, adventOpened } from './advent.js';
import { stageEnemies, stageReward, dailyReward, dailyBonus, farmXp, feedBonus, dailyEnemies } from './stages.js';
import { advanceClock, coinsPerHour } from './idle.js';
import { expeditionLoot, lootCounts, tierOf, returnsAt, awayUids } from './expeditions.js';
import { cleanName, isLook, profileOf } from './profile.js';
import { winXp, gainPlayerXp, isOpen, unlockLevel, playerLevel } from './player.js';
import { wildAt, buddyOf, buddyUnit, forestFight, forestCounts, bossById, bossFight, bossLoot, bossCounts } from './forest.js';
import { eventAt, giftAt, shopItem, priceOf, stockLeft, boostOn, boostShare, boosted, furious, withFury, withDishes, FIGHT_DISHES, treasurePct, withTreasures } from './event.js';
import { shakeAt, shakeKey, rollShake, crackGeode, SHAKE_SCENES } from './forage.js';
import { merchantAt, offersOf, tradesLeft, cardsToGive, cardGot, mysteryPack } from './merchant.js';
import { nightKey, marketOffer, marketLeft } from './night.js';
import { riverOpen, rollCatch, masteryLevel, catchXp, trackBetween, catchCards, rodOf, baitOf, baitOpen, ROD_IDS, countToday, fishGrams, fishOf, waterOf, setKey, inRun, xpTimes, autoMsOf, dishOn } from './fishing.js';
import { workingOtter, basketOf, basketCatches, bottleNext, bottleOf, NOTES, digSpotOf, chestOf, hutWant, hutReward, damNext, damFind, cookState, dryAt, shedUse, cookedAt, panNext, rackNext } from './river.js';

const KIND = { c: 'creature', e: 'equipment', b: 'blessing' };

/** The squad as battle units (null for an empty slot). */
export function squadUnits(save) {
    return save.squad.map((slot) => withTreasures(unitOf(save.cards[slot.c] || null, save.cards[slot.e] || null, save.cards[slot.b] || null), save));
}

/** Uids of every card that is in the squad, including what the creatures carry. */
export function squadUids(save) {
    return save.squad.flatMap((slot) => [slot.c, slot.e, slot.b]).filter((uid) => uid && save.cards[uid]);
}

/** Every team in order, the one in use (the squad) in its place: [[{ c, e, b } x 3] x T.teams.count]. */
export const teamsOf = (save) => save.teams.map((team, i) => (i === save.team ? save.squad : team || emptySquad()));

/** Uids of every card that is in a team, the one in use or another. A card in several is named once. */
export function teamUids(save) {
    return [...new Set(teamsOf(save).flatMap((team) => team.flatMap((slot) => [slot.c, slot.e, slot.b])))].filter((uid) => uid && save.cards[uid]);
}

/** The teams a card is in, by number from 0 (the one in use too). */
export const teamsWith = (save, uid) => teamsOf(save).map((team, i) => (team.some((slot) => slot.c === uid || slot.e === uid || slot.b === uid) ? i : -1)).filter((i) => i >= 0);

/**
 * Where each squad card sits and what shares its slot: uid -> { slot, role, creature, equipment, blessing }.
 * `role` is 'c', 'e' or 'b'; the other three are uids, or null for an empty place.
 */
export function squadLinks(save) {
    const links = {};
    save.squad.forEach((slot, i) => {
        const at = { slot: i, creature: null, equipment: null, blessing: null };
        for (const [role, kind] of Object.entries(KIND)) if (save.cards[slot[role]]) at[kind] = slot[role];
        for (const [role, kind] of Object.entries(KIND)) if (at[kind]) links[at[kind]] = { ...at, role };
    });
    return links;
}

/** Squad uids that fight and earn XP: creatures, and attachments only when their slot has a creature. */
function fightingUids(save) {
    return save.squad.filter((slot) => save.cards[slot.c]).flatMap((slot) => [slot.c, slot.e, slot.b]).filter((uid) => uid && save.cards[uid]);
}

export const squadValue = (save) => squadUids(save).reduce((sum, uid) => sum + valueOf(save.cards[uid]), 0);

function noBattle(s) {
    if (s.battle) throw new Error('Finish the battle first.');
}

/** Puts new cards into the save and the index. @returns [{ uid, isNew }] */
function addCards(s, cards, now) {
    // a treasure found: a fire of gold round the player for a while (js/ui/world.js; it can be turned off)
    if (cards.some((card) => CARDS[card.id]?.kind === 'treasure')) s.aura = now + T.profile.auraMs;
    return cards.map((card) => {
        const uid = uidOf(card);
        if (s.cards[uid]) throw new Error('That card number is already in your collection.');
        s.cards[uid] = card;
        const ix = s.index[card.id] || (s.index[card.id] = { n: 0, first: now, best: 0 });
        const isNew = ix.n === 0;
        ix.n++;
        if (card.m) ix[card.m] = (ix[card.m] || 0) + 1;         // how many of them were golden, and how many rainbow
        ix.best = Math.max(ix.best, valueOf(card));
        return { uid, isNew };
    });
}

function bestSquad(s) {
    const out = new Set(awayUids(s));
    const by = (kind) => Object.values(s.cards).filter((c) => CARDS[c.id].kind === kind && !out.has(uidOf(c))).sort((a, b) => valueOf(b) - valueOf(a) || a.at - b.at || (uidOf(a) < uidOf(b) ? -1 : 1));
    const creatures = by('creature').slice(0, 3);
    const spare = { e: by('equipment'), b: by('blessing') };
    const squad = creatures.map((c) => ({ c: uidOf(c), e: null, b: null }));
    while (squad.length < 3) squad.push({ c: null, e: null, b: null });
    // hand out attachments best first, to the creature that gains the most from each (element match)
    for (const role of ['e', 'b']) {
        for (const card of spare[role]) {
            const open = squad.filter((slot) => slot.c && !slot[role]);
            if (!open.length) break;
            const match = open.find((slot) => fits(CARDS[card.id], CARDS[s.cards[slot.c].id]));
            (match || open[0])[role] = uidOf(card);
        }
    }
    return squad;
}

/** How long a Farm fight takes: a pause, plus a little for every move made in it. */
export const fightMs = (events) => T.farm.pauseMs + T.farm.actionMs * events.filter((e) => e.t === 'action').length;

/** The Farm's two sides; `fury`: the squad fights with Fury's extra damage; `dishes`: with those dishes' (withDishes). */
function farmSides(s, fury = false, dishes = []) {
    const squad = squadUnits(s).map((unit) => withDishes(fury ? withFury(unit) : unit, dishes));
    return squad.some(Boolean) && s.farm.stage >= 1 ? [squad, stageEnemies(s.farm.stage)] : null;
}

/** The Farm fight going on now: how long it takes and how much of that has passed. Null when the Farm cannot run. */
export function farmPending(save, now = null) {
    const sides = save.farm.on ? farmSides(save, now != null && boostOn(save, 'fury', now), now != null ? FIGHT_DISHES.filter((id) => boostOn(save, id, now)) : []) : null;
    if (!sides) return null;
    const seed = hashSeed(save.seed, 'farm', save.counters.farm);
    return { ms: fightMs(playOut({ seed, sides, policies: [autoAction, autoAction] }).events), doneMs: save.farm.creditMs };
}

/**
 * Spends the Farm's time credit on fights, one straight after another. A long absence really fights
 * `T.farm.sample` of them and scales the rest from those, so coming back after hours costs no more
 * work than a minute. `span` is the time [from, to] those fights filled: a boost counts for the share
 * of it that it ran in (Fury, which changes the fights themselves, when it ran in half of it or more).
 */
function farmRun(s, span = [0, 0]) {
    const out = { n: 0, wins: 0, xp: 0, coins: 0, fights: [], player: gainPlayerXp(s, 0) };
    const share = (id) => boostShare(s, id, span[0], span[1]);
    const sides = farmSides(s, share('fury') >= 0.5, FIGHT_DISHES.filter((id) => share(id) >= 0.5));
    if (!sides) {
        s.farm.on = false;
        return out;
    }
    const stage = s.farm.stage;
    const each = farmXp(stage);
    let used = 0;
    let wonMs = 0;
    while (out.n < T.farm.sample) {
        const seed = hashSeed(s.seed, 'farm', s.counters.farm + out.n);
        const r = playOut({ seed, sides, policies: [autoAction, autoAction] });
        const ms = fightMs(r.events);
        if (s.farm.creditMs - used < ms) break;
        const won = r.state.winner === 0;
        used += ms;
        out.n++;
        if (won) { out.wins++; wonMs += ms; }
        out.fights.push({ seed, sides, stage, won, ms, xp: won ? each : 0, levelUps: [] });
    }
    if (out.n === T.farm.sample) {
        const more = Math.floor((s.farm.creditMs - used) * out.n / used);
        if (more > 0) {
            const share = more / out.n;
            out.fights = [];
            out.wins += Math.round(out.wins * share);
            wonMs += wonMs * share;
            used += Math.round(used * share);
            out.n += more;
        }
    }
    s.farm.creditMs -= used;
    s.counters.farm += out.n;
    s.farm.wins += out.wins;
    s.farm.losses += out.n - out.wins;
    out.xp = boosted(out.wins * each, 'study', share('study'), treasurePct(s, 'xpPct'));
    if (out.wins) {
        const levelUps = [];
        for (const uid of fightingUids(s)) {
            const before = levelOf(s.cards[uid].xp);
            gainFarmXp(s.cards[uid], out.xp);
            const after = levelOf(s.cards[uid].xp);
            if (after > before) levelUps.push({ uid, level: after });
        }
        const last = out.fights.findLast((f) => f.won);
        if (last) last.levelUps = levelUps;
        s.farm.coinCarry = (s.farm.coinCarry || 0) + coinsPerHour(stage) * wonMs / 3600000 * (100 + T.items.luck.coinPct * share('luck') + T.items.golden_pie.coinPct * share('golden_pie') + treasurePct(s, 'coinPct')) / 100;
        out.coins = Math.floor(s.farm.coinCarry);
        s.farm.coinCarry -= out.coins;
        s.coins += out.coins;
        out.player = gainPlayerXp(s, boosted(out.wins * winXp.farm(stage), 'study', share('study'), treasurePct(s, 'xpPct')));       // the player's own XP: a little for every win
    }
    return out;
}

/** How a recipe of the Forge stands: what it needs, how many of each the player holds, and whether it can be made. */
export function recipeState(save, recipeId) {
    const recipe = T.recipes[recipeId];
    const held = Object.values(save.cards);
    const needs = Object.entries(recipe.needs).map(([id, need]) => ({ id, need, have: held.filter((c) => c.id === id).length }));
    return { makes: recipe.makes, needs, ok: needs.every((n) => n.have >= n.need) };
}

/**
 * The counts the cards an op is about to create are numbered in, in order ([] for an op that creates
 * none): a card's design, or for a golden or rainbow card that design's own count of the variation
 * (countOf in js/game/cards.js). When card numbers come from the shared counts, the server fetches one
 * number per entry and passes them on as `op.serials`.
 */
export function mintPlan(save, op, now = 0) {
    if (op.type === 'openPack' && T.packs[op.pack]) return packCounts(op.pack, { seed: save.seed, packNo: save.counters.pack });
    if (op.type === 'eventBuy') {
        const id = shopCard(shopItem(eventAt(now), op.item));
        return id ? [countOf(id)] : [];
    }
    if (op.type === 'craft') return T.recipes[op.recipe] ? [countOf(T.recipes[op.recipe].makes)] : [];
    if (op.type === 'claimExpedition') {
        const e = save.expeditions.find((x) => x.no === op.no);
        if (!e) return [];
        const elements = e.cards.filter((uid) => save.cards[uid]).map((uid) => CARDS[save.cards[uid].id].element);
        return lootCounts({ seed: save.seed, no: e.no, tier: e.tier, elements });
    }
    if (op.type === 'forestFight') {
        const wild = wildAt(op.spot, op.gen);
        const unit = furious(buddyUnit(save, awayUids(save)), save, now);
        return wild && unit ? forestCounts({ save, wild, unit, no: save.counters.forest }) : [];
    }
    if (op.type === 'forestClaim') {
        const boss = bossById(op.boss);
        return boss && Number.isInteger(op.attempt) ? bossCounts({ save, boss, attempt: op.attempt }) : [];
    }
    if (op.type === 'fishReel') {
        const p = save.fishing?.pending;
        return p && op.hits === T.fishing.hits && now - p.at <= T.fishing.maxReelMs ? catchCards(save, p.catch, false, xpTimes(save, p.catch, now)).map((id) => countOf(id)) : [];
    }
    if (op.type === 'fishAuto') return save.fishing ? catchCards(save, autoCatch(save), true, xpTimes(save, null, now)).map((id) => countOf(id)) : [];
    // the River's (js/game/river.js)
    if (op.type === 'otterBasket') return save.river ? basketCatches(save, now).filter((c) => c.kind === 'card').map((c) => countOf(c.id)) : [];
    if (op.type === 'riverDig') { const f = save.river && chestOf(save.seed, save.river.dug).find; return f ? [countOf(f)] : []; }
    if (op.type === 'hutGive') { const r = hutReward(save.seed, now ? dateKeyAt(now) : ''); return [...r.finds, ...trackIds(save, r.xp)].map((id) => countOf(id)); }
    if (op.type === 'damTap') return save.river ? [countOf(damFind(save.seed, save.river.dams))] : [];
    if (op.type === 'shedTake') { const r = save.river?.shed?.[op.rack]; return r ? [countOf(T.fishing.river.shed.dry[r.wood].to)] : []; }
    if (op.type === 'payOwed') return owedList(save).map((id) => countOf(id));
    if (op.type === 'shake') { const r = shakeRoll(save, op); return r ? [countOf(r.id)] : []; }
    if (op.type === 'nightBuy') { const o = marketOffer(now, op.item); return o?.kind === 'card' ? [countOf(o.card, o.m)] : []; }
    if (op.type === 'merchantTrade') {
        const offer = merchantOffer(save, op, now);
        const id = offer && cardGot(save, offer);
        return id ? [countOf(id)] : [];
    }
    if (op.type === 'openGeode') return save.cards[op.uid]?.id === 'geode' ? [countOf(crackGeode(save.seed, save.counters.geode || 0).id)] : [];
    return [];
}

/** The offer a merchantTrade names ({ visit, offer: its place in the pool }), of the visit going on at `now`, as offered to this save; or null. */
function merchantOffer(save, op, now) {
    const v = merchantAt(now, T.merchants.graceMs);
    return v && v.id === op.visit ? offersOf(v, save.seed).find((o) => o.id === op.offer) || null : null;
}

/** What shaking the sparkle `op` names ({ scene, kind, slot, gen }) gives this save: { id, tier }, or null for nothing. */
function shakeRoll(save, op) {
    const spot = shakeAt(op.scene, op.kind, op.slot, op.gen);
    return spot && rollShake(save.seed, shakeKey(op.scene, op.kind, op.slot), op.gen, op.kind, 1 + treasurePct(save, 'foragePct') / 100);
}

/** Map ids a level opens, for the maps that need one (js/game/player.js). */
const SCENE_LOCK = { forest: 'forest', lake: 'lake' };
/** Throws when a save may not be in a scene: a level not reached, or (the River) the fishing mastery. */
function sceneCheck(s, scene) {
    if (SCENE_LOCK[scene] && !isOpen(s, SCENE_LOCK[scene])) throw new Error(`That opens at level ${unlockLevel(SCENE_LOCK[scene])}.`);
    if (scene === 'river' && !riverOpen(s)) throw new Error(`The River opens at fishing mastery ${T.fishing.river.mastery}.`);
}

/** The water a fishing move is at ('lake' unless 'river'), checked open for the save. */
function waterCheck(s, water) {
    if (water === 'river') {
        if (!riverOpen(s)) throw new Error(`The River opens at fishing mastery ${T.fishing.river.mastery}.`);
        return 'river';
    }
    if (!isOpen(s, 'lake')) throw new Error(`The Lake opens at level ${unlockLevel('lake')}.`);
    return 'lake';
}

/** What the rod fishing by itself lands next (at the water it was turned on at). */
const pearl = (save) => 1 + treasurePct(save, 'rarePct') / 100;      // (the Tide Pearl: rarer fish, not more treasures)
const autoCatch = (save) => rollCatch(save.seed, save.fishing.casts, masteryLevel(save.fishing.xp), true, rodOf(save).rare * pearl(save), 1, { water: save.fishing.autoWater === 'river' ? 'river' : 'lake' });
/** The day (UTC) of a time, as ctx.dateKey writes it. */
const dateKeyAt = (now) => new Date(now).toISOString().slice(0, 10);
/** The cards the mastery track gives for `xp` more mastery XP. */
const trackIds = (save, xp) => {
    const out = [];
    for (const r of trackBetween(masteryLevel(save.fishing.xp), masteryLevel(save.fishing.xp + xp))) for (const [id, n] of Object.entries(r.cards || {})) for (let i = 0; i < n; i++) out.push(id);
    return out;
};
/** Mastery XP added, and what the levels it reaches give on the track (their cards are minted by the caller). @returns { xp, level, levelUp, rewards } */
function gainMastery(s, xp) {
    const before = masteryLevel(s.fishing.xp);
    s.fishing.xp += xp;
    const level = masteryLevel(s.fishing.xp);
    const rewards = trackBetween(before, level);
    for (const r of rewards) {
        for (const [pack, n] of Object.entries(r.packs || {})) s.packs[pack] = (s.packs[pack] || 0) + n;
        for (const [item, n] of Object.entries(r.items || {})) s.items[item] = (s.items[item] || 0) + n;
        if (r.coins) s.coins += r.coins;
    }
    return { xp, level, levelUp: level > before ? level : null, rewards };
}
/** A fish just caught: when it is the last of its water's rarity not caught before, the set's reward (once). @returns the set, or null */
function fishSet(s, id) {
    if (CARDS[id]?.kind !== 'fish') return null;
    const water = waterOf(id);
    const r = CARDS[id].rarity;
    const key = setKey(water, r);
    const set = T.fishing.sets[r];
    if (!set || s.fishing.sets.includes(key) || !fishOf(water).filter((f) => CARDS[f].rarity === r).every((f) => s.index[f]?.n > 0)) return null;
    s.fishing.sets = [...s.fishing.sets, key];
    for (const [pack, n] of Object.entries(set.packs || {})) s.packs[pack] = (s.packs[pack] || 0) + n;
    s.coins += set.coins || 0;
    return { rarity: r, water, coins: set.coins || 0, packs: { ...set.packs } };
}
/** Cards minted from ids (numbered by `given`, drawn from the save's seed and `key`), added to the save. */
function mintIds(s, ids, given, key, now) {
    if (!ids.length) return [];
    const rng = makeRng(hashSeed(s.seed, ...key));
    const giver = serialGiver(s.serials, given);
    const cards = ids.map((id) => mint(id, rng, giver.next(countOf(id)), now));
    s.serials = giver.counters;
    return addCards(s, cards, now);
}
/** Cards of a save taken away (fish given, a dish's ingredients). */
const takeCards = (s, cards) => { for (const c of cards) delete s.cards[uidOf(c)]; };
/** The cards a save is owed (s.owed: { id: n }), one id each, in a fixed order. */
const owedList = (save) => Object.keys(save.owed || {}).sort().flatMap((id) => Array(save.owed[id]).fill(id));

/**
 * Gives a catch (rollCatch) to the save: a card or a pack, its mastery XP, and what reaching a level on the
 * track gives. The cards (the catch's, then the track's: catchCards) are numbered by `given`.
 * @returns what the page shows: { caught, kind, rarity, cards (the catch's first), pack, xp, level, levelUp, rewards }
 */
function landCatch(s, c, { auto, given, now, cast, day, times = 1 }) {
    const out = { caught: true, kind: c.kind, rarity: c.rarity, cards: [], pack: null, ...(c.run ? { run: true } : {}) };
    // a fish's weight (a cast from before fish were weighed: weighed now, as by no bait); the Feast doubles it
    let grams = c.kind === 'card' && CARDS[c.id]?.kind === 'fish' ? (Number.isInteger(c.g) && c.g > 0 ? c.g : fishGrams(s.seed, cast, c.rarity)) : 0;
    if (grams && dishOn(s, 'feast', now)) grams *= T.items.feast.kgTimes;
    if (grams) out.g = grams;
    const ids = catchCards(s, c, auto, times);
    if (ids.length) {
        const rng = makeRng(hashSeed(s.seed, 'fish-mint', cast));
        const giver = serialGiver(s.serials, given);
        const cards = ids.map((id) => mint(id, rng, giver.next(countOf(id)), now));
        // a treasure keeps, for good, the name of who fished it up (as it was then); a fish, what it weighed
        for (const card of cards) if (CARDS[card.id].kind === 'treasure') card.by = profileOf(s).name;
        if (grams && cards[0]?.id === c.id) cards[0].g = grams;
        s.serials = giver.counters;
        out.cards = addCards(s, cards, now);
    }
    if (c.kind === 'pack') {
        s.packs[c.pack] = (s.packs[c.pack] || 0) + 1;
        out.pack = c.pack;
    }
    // the fish run's own things that are not cards: a rod part, Golden Roe, an otter
    if (c.kind === 'part') { s.river.parts[c.part] = (s.river.parts[c.part] || 0) + 1; out.part = c.part; }
    if (c.kind === 'roe') { s.fishing.bait.roe = (s.fishing.bait.roe || 0) + c.n; out.roe = c.n; }
    if (c.kind === 'otter') {
        const kept = s.river.otters.length < T.fishing.river.otters.keep;
        if (kept) s.river.otters = [...s.river.otters, { no: s.river.otterNo, rarity: c.rarity, skin: c.skin }];
        out.otter = { no: kept ? s.river.otterNo : null, rarity: c.rarity, skin: c.skin, kept };
        if (kept) s.river.otterNo += 1;
    }
    // the last fish of its water's rarity not caught before: every one of them is now, and the set gives its reward (once)
    const set = c.kind === 'card' ? fishSet(s, c.id) : null;
    if (set) out.set = set;
    const m = gainMastery(s, catchXp(c, auto, times));
    if (day) countToday(s, day, c.kind === 'card' ? c.id : null, m.xp, grams);      // (the day's leaderboard)
    return Object.assign(out, m);
}

/**
 * Gives the Forest creature (and what it carries) XP worth `wins` Farm wins of a stage, twice that
 * while the Study Lamp burns at `now`. @returns the XP the creature got
 */
function forestXp(s, stage, wins, now) {
    const b = buddyOf(s, awayUids(s));
    if (!b) return 0;
    const xp = boosted(farmXp(stage) * wins, 'study', boostOn(s, 'study', now) ? 1 : 0, treasurePct(s, 'xpPct'));
    let got = 0;
    for (const uid of [b.c, b.e, b.b]) if (uid) { const took = gainFarmXp(s.cards[uid], xp); if (uid === b.c) got = took; }
    return got;
}

// ------------------------------------------------------------------ the event (js/game/event.js)

/**
 * The material an upgrade uses: one of that element (any material for 'any'; never a foraged one: those have a type), the one held the most
 * of, the oldest of those. An event's material (a Candy Cane) is kept for its recipes. @returns a card or null
 */
export function upgradeMaterial(s, element) {
    const mats = Object.values(s.cards).filter((c) => CARDS[c.id].kind === 'material' && CARDS[c.id].rarity === 'junk' && !CARDS[c.id].wild && (element === 'any' || CARDS[c.id].element === element));
    if (!mats.length) return null;
    const count = {};
    for (const c of mats) count[c.id] = (count[c.id] || 0) + 1;
    return mats.sort((a, b) => count[b.id] - count[a.id] || a.at - b.at || a.n - b.n)[0];
}

/** The card a thing of the event's shop creates, or null for one that creates none. */
const shopCard = (item) => (item?.kind === 'card' ? item.card : null);

/**
 * Ends the save's event once it is over at `now`: each of its currency left becomes coins, and a letter
 * says so. @returns { event, flakes, coins } of what was ended, or null when nothing was
 */
function settleEvent(s, now) {
    const rec = s.event;
    if (!rec || eventAt(now)?.id === rec.id) return null;
    const season = rec.id.split('-')[0];
    const per = T.event[season]?.coinsPer ?? 0;
    const out = { event: rec.id, flakes: rec.flakes, coins: rec.flakes * per };
    s.event = null;
    // (the coins wait in the letter until they are claimed in the mailbox)
    if (out.flakes > 0) s.letters = keepLetters([...(s.letters || []), { at: now, kind: 'eventEnd', ...out, read: false, held: true }]);
    return out;
}

/** The save's record of the event that is on (a new one when the last was another event). */
function eventRec(s, ev, now) {
    settleEvent(s, now);
    if (!s.event) s.event = { id: ev.id, flakes: 0, bought: {} };
    return s.event;
}

/** Puts some of the event's currency in the save, while an event is on. @returns how many */
function addFlakes(s, ev, n, now) {
    if (!ev || !(n > 0)) return 0;
    eventRec(s, ev, now).flakes += n;
    return n;
}

// (a boost while it runs, and the treasures held, for good)
const luck = (s, n, now) => boosted(n, 'luck', boostOn(s, 'luck', now) ? 1 : 0, treasurePct(s, 'coinPct') + (boostOn(s, 'golden_pie', now) ? T.items.golden_pie.coinPct : 0));
const study = (s, n, now) => boosted(n, 'study', boostOn(s, 'study', now) ? 1 : 0, treasurePct(s, 'xpPct'));

export function applyOp(save, op, ctx = {}) {
    const s = structuredClone(save);
    const result = run(s, op, ctx);
    return { save: s, result: result || {} };
}

function run(s, op, ctx) {
    switch (op.type) {
        case 'openPack': {
            if (!T.packs[op.pack]) throw new Error('There is no such pack.');
            if (!(s.packs[op.pack] > 0)) throw new Error('You have no pack of that kind.');
            s.packs[op.pack]--;
            const opened = openPack(op.pack, { seed: s.seed, packNo: s.counters.pack++, serials: s.serials, given: op.serials || null, now: ctx.now });
            s.serials = opened.serials;
            if (opened.pack) s.packs[opened.pack] = (s.packs[opened.pack] || 0) + 1;     // (a Pack of Packs)
            if (opened.bonus) s.packs[opened.bonus] = (s.packs[opened.bonus] || 0) + 1;   // (a pack on top: the Epic Pack's)
            return { cards: addCards(s, opened.cards, ctx.now), ...(opened.pack ? { pack: opened.pack } : {}), ...(opened.bonus ? { bonus: opened.bonus } : {}) };
        }
        case 'openAdvent': {
            const today = adventDay(ctx.dateKey);
            if (!today) throw new Error('The advent calendar is not open today.');
            // (a door that was missed can still be opened on a later day; one of a day to come cannot)
            const day = op.day ?? today.day;
            if (!Number.isInteger(day) || day < 1 || day > T.advent.days) throw new Error('The calendar has no such door.');
            if (day > today.day) throw new Error('That door cannot be opened yet.');
            const opened = adventOpened(s, today.year);
            if (opened.includes(day)) throw new Error('You have opened that door.');
            const pack = adventPack(s.seed, adventDate(ctx.dateKey, day));
            const got = s.advent.year === today.year ? s.advent.got : {};
            s.advent = { year: today.year, days: [...opened, day].sort((a, b) => a - b), got: { ...got, [day]: pack } };
            s.packs[pack] = (s.packs[pack] || 0) + 1;
            return { pack, day };
        }
        case 'buyPack': {
            const pack = T.packs[op.pack];
            if (!pack || pack.price == null) throw new Error('That pack is not for sale.');
            if (!isOpen(s, op.pack)) throw new Error(`The ${pack.name} opens at level ${unlockLevel(op.pack)}.`);
            if (s.coins < pack.price) throw new Error(`You need ${pack.price - s.coins} more coins.`);
            s.coins -= pack.price;
            s.packs[op.pack] = (s.packs[op.pack] || 0) + 1;
            return { pack: op.pack };
        }
        case 'setSquad': {
            noBattle(s);
            const { slot, role, uid = null } = op;
            if (!s.squad[slot] || !KIND[role]) throw new Error('There is no such squad slot.');
            if (uid != null) {
                const card = s.cards[uid];
                if (!card) throw new Error('You do not have that card.');
                if (CARDS[card.id].kind !== KIND[role]) throw new Error(`That slot takes ${KIND[role] === 'equipment' ? 'equipment' : 'a ' + KIND[role]}.`);
                if (awayUids(s).includes(uid)) throw new Error('That creature is out on an expedition.');
                for (const other of s.squad) if (other[role] === uid) other[role] = null;   // a card is in one place at a time
            }
            s.squad[slot][role] = uid;
            return {};
        }
        case 'autoSquad': {
            noBattle(s);
            s.squad = bestSquad(s);
            return {};
        }
        // The Forge: the cards a recipe needs are used up, the oldest of each design first, and the card
        // it makes is created. (Materials are in no squad and on no expedition, so nothing is left hanging.)
        case 'craft': {
            const recipe = T.recipes[op.recipe];
            if (!recipe) throw new Error('There is no such recipe.');
            if (!isOpen(s, 'forge')) throw new Error(`The Forge opens at level ${unlockLevel('forge')}.`);
            const used = [];
            for (const [id, n] of Object.entries(recipe.needs)) {
                const have = Object.values(s.cards).filter((c) => c.id === id).sort((a, b) => a.at - b.at || a.n - b.n);
                if (have.length < n) throw new Error(`You need ${n === 1 ? 'a' : n} ${CARDS[id].name} for that.`);
                used.push(...have.slice(0, n));
            }
            for (const card of used) delete s.cards[uidOf(card)];
            const rng = makeRng(hashSeed(s.seed, 'craft', s.counters.craft || 0));
            s.counters.craft = (s.counters.craft || 0) + 1;
            const giver = serialGiver(s.serials, op.serials || null);
            const made = mint(recipe.makes, rng, giver.next(countOf(recipe.makes)), ctx.now);
            s.serials = giver.counters;
            return { cards: addCards(s, [made], ctx.now), used: used.map(uidOf) };
        }
        // An equipment or blessing goes up one + at the Forge, or tries to: it costs coins and a material of
        // its element whatever comes of it; it works by upgradeChance (more with a Forge Charm, which is
        // used up); a try that fails costs what was paid, and the item keeps its +.
        case 'upgrade': {
            if (!isOpen(s, 'forge')) throw new Error(`The Forge opens at level ${unlockLevel('forge')}.`);
            const card = s.cards[op.uid];
            if (!card) throw new Error('You do not have that card.');
            const cost = upgradeCost(card);
            if (!cost) throw new Error(['equipment', 'blessing'].includes(CARDS[card.id].kind) ? 'It is at its highest already.' : 'Only equipment and blessings are upgraded.');
            if (s.coins < cost.coins) throw new Error(`You need ${cost.coins - s.coins} more coins.`);
            const mat = upgradeMaterial(s, cost.element);
            if (!mat) throw new Error(cost.element === 'any' ? 'You need a material.' : `You need a material of ${T.elementNames[cost.element].toLowerCase()}.`);
            const charm = op.charm === true;
            // (the oldest Forge Charm card is used up)
            const charmCard = charm ? Object.values(s.cards).filter((c) => c.id === T.upgrade.charm).sort((a, b) => a.at - b.at || a.n - b.n)[0] : null;
            if (charm && !charmCard) throw new Error('You have no Forge Charm.');
            s.coins -= cost.coins;
            delete s.cards[uidOf(mat)];
            if (charmCard) delete s.cards[uidOf(charmCard)];
            const chance = upgradeChance(cost.to, charm);
            const rng = makeRng(hashSeed(s.seed, 'upgrade', s.counters.upgrade));
            s.counters.upgrade += 1;
            const from = upgradeOf(card);
            const ok = rng.next() * 100 < chance;
            if (ok) card.u = cost.to;
            return { ok, from, to: upgradeOf(card), chance, coins: cost.coins, material: mat.id, charm };
        }
        // ---- fishing at the Lake (js/game/fishing.js). A cast hooks something (the save keeps it till the
        // reel); the reel says how many of the needle's taps hit: all of them land it. Casts come
        // T.fishing.castMs apart at least. The rod that fishes by itself lands a catch every rod's autoMs,
        // counted from when it was turned on (fishAutoOn) or last landed one; fishing by hand and by itself
        // do not go together: a cast puts the rod's own wait back to its start, and while a cast waits to
        // be reeled in the rod catches nothing; turning the rod on lets a cast that is out go.
        // The rod owned and the bait chosen (one used up a cast) make rarer fish likelier.
        // At the River (`water` 'river', from fishing mastery T.fishing.river.mastery) a cast is the same, with the
        // River's fish and finds; a float `at` [x, y] in the fish run (js/game/fishing.js inRun) adds the run's.
        case 'fishCast': {
            const water = waterCheck(s, op.water);
            const F = T.fishing;
            if (ctx.now - s.fishing.lastCast < F.castMs) throw new Error('Wait a moment before casting again.');
            const bait = baitOf(s);
            if (bait && --s.fishing.bait[bait] <= 0) { delete s.fishing.bait[bait]; s.fishing.use = null; }
            const no = s.fishing.casts;
            const run = water === 'river' && inRun(s, op.at, ctx.now);
            const c = rollCatch(s.seed, no, masteryLevel(s.fishing.xp), false, rodOf(s).rare * (bait ? F.bait[bait].rare : 1) * pearl(s), (bait && F.bait[bait].big) || 1, { water, run });
            s.fishing.casts = no + 1;
            s.fishing.lastCast = ctx.now;
            s.fishing.lastAuto = ctx.now;
            s.fishing.pending = { no, at: ctx.now, catch: c };
            return { no, rarity: c.rarity, bait, run };
        }
        case 'fishReel': {
            const p = s.fishing.pending;
            if (!p) throw new Error('Cast first.');
            const hits = op.hits;
            if (!Number.isInteger(hits) || hits < 0 || hits > T.fishing.hits) throw new Error('That is not a reel.');
            s.fishing.pending = null;
            const late = ctx.now - p.at > T.fishing.maxReelMs;
            if (ctx.now - p.at < T.fishing.minReelMs) throw new Error('Too quick: wait for a bite.');
            if (late || hits < T.fishing.hits) return { caught: false, rarity: p.catch.rarity, ...(p.catch.run ? { run: true } : {}) };
            return landCatch(s, p.catch, { auto: false, given: op.serials || null, now: ctx.now, cast: p.no, day: ctx.dateKey, times: xpTimes(s, p.catch, ctx.now) });
        }
        case 'fishAutoOn': {
            s.fishing.autoWater = waterCheck(s, op.water);
            s.fishing.lastAuto = ctx.now;
            s.fishing.pending = null;
            return { at: ctx.now + autoMsOf(s, ctx.now) };
        }
        case 'fishAuto': {
            waterCheck(s, s.fishing.autoWater);
            if (s.fishing.pending && ctx.now - s.fishing.pending.at <= T.fishing.maxReelMs) throw new Error('Reel in the cast first.');
            if (ctx.now - s.fishing.lastAuto < autoMsOf(s, ctx.now)) throw new Error('The rod is still waiting for a bite.');
            const no = s.fishing.casts;
            const c = autoCatch(s);
            s.fishing.casts = no + 1;
            s.fishing.lastAuto = ctx.now;
            return { ...landCatch(s, c, { auto: true, given: op.serials || null, now: ctx.now, cast: no, day: ctx.dateKey, times: xpTimes(s, null, ctx.now) }), auto: true };
        }
        // The fishing shop: a better rod (the mastery it needs, its price; never a worse one than owned),
        // bait (`n` of a kind), and which bait the next casts use (null: none).
        case 'buyRod': {
            const rod = T.fishing.rods[op.rod];
            if (!rod || !isOpen(s, 'lake')) throw new Error('There is no such rod.');
            if (rod.built) throw new Error(`The ${rod.name} is not sold: it is built at the River's mill.`);
            if (ROD_IDS.indexOf(op.rod) <= ROD_IDS.indexOf(rodOf(s).id)) throw new Error('You have that rod or a better one.');
            if (masteryLevel(s.fishing.xp) < rod.mastery) throw new Error(`${rod.name}: fishing mastery ${rod.mastery} first.`);
            if (s.coins < rod.price) throw new Error(`You need ${rod.price - s.coins} more coins.`);
            s.coins -= rod.price;
            s.fishing.rod = op.rod;
            return { rod: op.rod, coins: rod.price };
        }
        case 'buyBait': {
            const bait = T.fishing.bait[op.bait];
            const n = op.n ?? 1;
            if (!bait || !isOpen(s, 'lake') || bait.sold === false) throw new Error('There is no such bait.');
            if (!Number.isInteger(n) || n < 1 || n > 100) throw new Error('That is not a number of bait.');
            if (!baitOpen(s, op.bait)) throw new Error(`${bait.name} is sold from fishing mastery ${bait.mastery}.`);
            if (s.coins < bait.price * n) throw new Error(`You need ${bait.price * n - s.coins} more coins.`);
            s.coins -= bait.price * n;
            s.fishing.bait[op.bait] = (s.fishing.bait[op.bait] || 0) + n;
            if (!baitOf(s)) s.fishing.use = op.bait;            // (bought with none chosen: it is used from now on)
            return { bait: op.bait, n, coins: bait.price * n };
        }
        // (made by the server only, at a day's change, for a player first on a tab of the fishing leaderboard)
        case 'boardPrize': {
            const prize = T.fishing.board.prizes[op.board];
            const key = `${op.day}/${op.board}`;
            if (!prize) throw new Error('There is no such leaderboard.');
            if (s.fishing.won.includes(key)) return { board: op.board, again: true };     // (paid already)
            s.fishing.won = [...s.fishing.won, key].slice(-60);
            // (the prize waits in the letter until it is claimed in the mailbox)
            s.letters = keepLetters([...(s.letters || []), { at: ctx.now, kind: 'boardWon', board: op.board, day: String(op.day || ''), packs: prize.packs || {}, coins: prize.coins || 0, read: false, held: true }]);
            return { board: op.board, ...prize };
        }
        // ---- the River (js/game/river.js)
        // The Leaping Salmon Rod: built at the mill from one of each rod part and its price in coins.
        case 'buildRod': {
            if (!riverOpen(s)) throw new Error(`The River opens at fishing mastery ${T.fishing.river.mastery}.`);
            const rod = T.fishing.rods.leaping;
            if (s.fishing.rod === 'leaping') throw new Error(`You have the ${rod.name}.`);
            const missing = Object.keys(T.fishing.river.parts).filter((k) => !(s.river.parts[k] > 0));
            if (missing.length) throw new Error(`Still missing: ${missing.map((k) => T.fishing.river.parts[k]).join(', ')} (fishing spots give them).`);
            if (s.coins < rod.price) throw new Error(`You need ${rod.price - s.coins} more coins.`);
            s.coins -= rod.price;
            for (const k of Object.keys(T.fishing.river.parts)) if (--s.river.parts[k] <= 0) delete s.river.parts[k];
            s.fishing.rod = 'leaping';
            return { rod: 'leaping', coins: rod.price };
        }
        // The otters' rod (one for whichever otter works): a rod of the shop, at its price, a better one than theirs.
        case 'buyOtterRod': {
            if (!riverOpen(s)) throw new Error(`The River opens at fishing mastery ${T.fishing.river.mastery}.`);
            const rod = T.fishing.rods[op.rod];
            if (!rod || rod.built) throw new Error('There is no such rod.');
            if (s.river.otterRod && ROD_IDS.indexOf(op.rod) <= ROD_IDS.indexOf(s.river.otterRod)) throw new Error('The otters have that rod or a better one.');
            if (masteryLevel(s.fishing.xp) < rod.mastery) throw new Error(`${rod.name}: fishing mastery ${rod.mastery} first.`);
            if (basketOf(s, ctx.now).n) throw new Error('Empty the otters\' basket first.');
            if (s.coins < rod.price) throw new Error(`You need ${rod.price - s.coins} more coins.`);
            s.coins -= rod.price;
            s.river.otterRod = op.rod;
            if (s.river.work) s.river.work.since = ctx.now;
            return { rod: op.rod, coins: rod.price };
        }
        // An otter goes to work (another one stops), or the one at work stops: only with its basket empty.
        case 'otterWork': {
            const otter = s.river.otters.find((x) => x.no === op.no);
            if (!otter) throw new Error('There is no such otter.');
            if (!s.river.otterRod) throw new Error('Buy the otters a rod at the mill first.');
            if (basketOf(s, ctx.now).n) throw new Error('Empty the otters\' basket first.');
            s.river.work = { no: otter.no, since: ctx.now };
            return { no: otter.no, ...basketOf(s, ctx.now) };
        }
        case 'otterStop': {
            if (!s.river.work) throw new Error('No otter is at work.');
            if (basketOf(s, ctx.now).n) throw new Error('Empty the otters\' basket first.');
            s.river.work = null;
            return {};
        }
        // The basket by the otters' house emptied: what the otter caught (cards, packs), no mastery XP; full, it starts again now.
        case 'otterBasket': {
            const o = workingOtter(s);
            if (!o) throw new Error('No otter is at work.');
            const b = basketOf(s, ctx.now);
            const got = basketCatches(s, ctx.now);
            if (!got.length) throw new Error('The basket is empty.');
            const cards = mintIds(s, got.filter((c) => c.kind === 'card').map((c) => c.id), op.serials || null, ['otter-mint', s.river.made], ctx.now);
            const packs = {};
            for (const c of got) if (c.kind === 'pack') { s.packs[c.pack] = (s.packs[c.pack] || 0) + 1; packs[c.pack] = (packs[c.pack] || 0) + 1; }
            const sets = got.filter((c) => c.kind === 'card').map((c) => fishSet(s, c.id)).filter(Boolean);
            s.river.made += got.length;
            s.river.work.since = b.full ? ctx.now : o.since + got.length * o.every;
            return { n: got.length, cards, packs, sets };
        }
        // A message in a bottle, caught as it drifts by (one every T.fishing.river.bottle.everyMs at most).
        case 'riverBottle': {
            if (!riverOpen(s)) throw new Error(`The River opens at fishing mastery ${T.fishing.river.mastery}.`);
            if (ctx.now < bottleNext(s)) throw new Error('No bottle has drifted by yet.');
            const b = bottleOf(s.seed, s.river.bottles);
            s.river.bottles += 1;
            s.river.bottleAt = ctx.now;
            const out = { note: NOTES[b.note] };
            if (b.pack) { s.packs[b.pack] = (s.packs[b.pack] || 0) + 1; out.pack = b.pack; }
            if (b.bait) { s.fishing.bait[b.bait[0]] = (s.fishing.bait[b.bait[0]] || 0) + b.bait[1]; out.bait = b.bait; }
            if (b.coins) { s.coins += b.coins; out.coins = b.coins; }
            if (b.piece) {
                s.river.pieces += 1;
                out.piece = true;
                if (s.river.pieces >= T.fishing.river.map.pieces) { s.river.pieces -= T.fishing.river.map.pieces; s.river.maps += 1; out.map = true; }
            }
            out.pieces = s.river.pieces;
            return out;
        }
        // Digging where the Treasure Map marks (`spot`, one of js/data/river-spots.js digs): the Buried Chest.
        case 'riverDig': {
            if (!riverOpen(s)) throw new Error(`The River opens at fishing mastery ${T.fishing.river.mastery}.`);
            if (!(s.river.maps > 0)) throw new Error('You have no Treasure Map.');
            if (op.spot !== digSpotOf(s)) throw new Error('Nothing is buried here. The map marks another place.');
            const c = chestOf(s.seed, s.river.dug);
            s.river.maps -= 1;
            s.river.dug += 1;
            s.coins += c.coins;
            for (const [pack, n] of Object.entries(c.packs)) s.packs[pack] = (s.packs[pack] || 0) + n;
            const cards = c.find ? mintIds(s, [c.find], op.serials || null, ['chest-mint', s.river.dug], ctx.now) : [];
            return { coins: c.coins, packs: c.packs, cards };
        }
        // The old fisher's hut: the day's three fish brought, for coins, a River find and mastery XP (once a day).
        // The old fisher's request taken on for the day (a quest: shown on the screen till it is brought, then when to come back).
        case 'hutTake': {
            if (!riverOpen(s)) throw new Error(`The River opens at fishing mastery ${T.fishing.river.mastery}.`);
            if (s.river.hut === ctx.dateKey) throw new Error('The old fisher has what he needs today. Come back tomorrow.');
            s.river.hutTaken = ctx.dateKey;
            return { day: ctx.dateKey };
        }
        case 'hutGive': {
            if (!riverOpen(s)) throw new Error(`The River opens at fishing mastery ${T.fishing.river.mastery}.`);
            if (s.river.hut === ctx.dateKey) throw new Error('The old fisher has what he needs today. Come back tomorrow.');
            const want = hutWant(s.seed, ctx.dateKey);
            const held = Object.values(s.cards);
            const give = [];
            for (const w of want) {
                const have = held.filter((c) => c.id === w.id).sort((a, b) => (a.g || 0) - (b.g || 0) || a.n - b.n);
                if (have.length < w.n) throw new Error(`The old fisher wants ${want.map((x) => `${x.n} ${CARDS[x.id].name}`).join(' and ')}.`);
                give.push(...have.slice(0, w.n));
            }
            takeCards(s, give);
            const r = hutReward(s.seed, ctx.dateKey, playerLevel(s));
            s.coins += r.coins;
            for (const [pack, n] of Object.entries(r.packs)) s.packs[pack] = (s.packs[pack] || 0) + n;
            s.river.hut = ctx.dateKey;
            const ids = [...r.finds, ...trackIds(s, r.xp)];
            const m = gainMastery(s, r.xp);
            const player = gainPlayerXp(s, r.player);
            const cards = mintIds(s, ids, op.serials || null, ['hut-mint', ctx.dateKey], ctx.now);
            return { coins: r.coins, packs: r.packs, cards, player, ...m };
        }
        // The beaver dam, tapped (every T.fishing.river.dam.everyMs): a Willow Twig, or a Beaver Tooth.
        case 'damTap': {
            if (!riverOpen(s)) throw new Error(`The River opens at fishing mastery ${T.fishing.river.mastery}.`);
            if (ctx.now < damNext(s)) throw new Error('The beavers are busy. Come back a little later.');
            const id = damFind(s.seed, s.river.dams);
            const cards = mintIds(s, [id], op.serials || null, ['dam-mint', s.river.dams], ctx.now);
            s.river.dams += 1;
            s.river.damAt = ctx.now;
            return { cards };
        }
        // The drying shed (T.fishing.river.shed): a wood put on a free rack; taken off dry, one of the next wood up.
        case 'shedPut': {
            if (!riverOpen(s)) throw new Error(`The River opens at fishing mastery ${T.fishing.river.mastery}.`);
            const d = T.fishing.river.shed.dry[op.wood];
            if (!d) throw new Error('That does not dry into anything.');
            const rack = s.river.shed.findIndex((x) => !x);
            if (rack < 0) throw new Error(s.river.shed.length > 1 ? 'Every rack is full.' : 'The rack is full.');
            const u = shedUse(s, op.wood);
            if (!u.ok) throw new Error(`It takes ${d.n} ${CARDS[op.wood].name}.`);
            takeCards(s, u.cards);
            s.river.shed[rack] = { wood: op.wood, at: ctx.now };
            return { rack };
        }
        // One more rack at the drying shed, for its cards (T.fishing.river.shed.racks.more).
        case 'rackAdd': {
            if (!riverOpen(s)) throw new Error(`The River opens at fishing mastery ${T.fishing.river.mastery}.`);
            const nx = rackNext(s);
            if (!nx) throw new Error('The shed has every rack it can hold.');
            if (!nx.ok) throw new Error(`Another rack takes ${nx.needs.map((n) => `${n.need} ${CARDS[n.id].name}`).join(', ')}.`);
            takeCards(s, nx.use);
            s.river.rackUp += 1;
            s.river.shed.push(null);
            return { racks: s.river.shed.length };
        }
        case 'shedTake': {
            if (!riverOpen(s)) throw new Error(`The River opens at fishing mastery ${T.fishing.river.mastery}.`);
            const r = Number.isInteger(op.rack) ? s.river.shed[op.rack] : null;
            if (!r) throw new Error('Nothing is drying there.');
            if (ctx.now < dryAt(r)) throw new Error('It is not dry yet.');
            const cards = mintIds(s, [T.fishing.river.shed.dry[r.wood].to], op.serials || null, ['shed-mint', s.river.dried], ctx.now);
            s.river.shed[op.rack] = null;
            s.river.dried += 1;
            return { cards };
        }
        // Cooking a dish at the campfire (T.fishing.river.cook): River fish and other cards put on a free pan; the
        // dish (T.items) is taken off it when it is ready (cookTake).
        case 'cook': {
            if (!riverOpen(s)) throw new Error(`The River opens at fishing mastery ${T.fishing.river.mastery}.`);
            if (!T.fishing.river.cook[op.dish]) throw new Error('There is no such dish.');
            const st = cookState(s, op.dish);
            if (!st.ok) throw new Error(`${T.items[op.dish].name} needs ${st.fish.need} ${st.fish.rarity} River fish${st.needs.map((n) => `, ${n.need} ${CARDS[n.id].name}`).join('')}.`);
            const pan = s.river.pans.findIndex((x) => !x);
            if (pan < 0) throw new Error('Every pan is in use.');
            takeCards(s, st.use);
            s.river.pans[pan] = { dish: op.dish, at: ctx.now };
            return { dish: op.dish, pan, used: st.use.length };
        }
        // One more pan at the campfire, for its cards (T.fishing.river.pans.more).
        case 'panAdd': {
            if (!riverOpen(s)) throw new Error(`The River opens at fishing mastery ${T.fishing.river.mastery}.`);
            const nx = panNext(s);
            if (!nx) throw new Error('The campfire has every pan it can hold.');
            if (!nx.ok) throw new Error(`Another pan takes ${nx.needs.map((n) => `${n.need} ${CARDS[n.id].name}`).join(', ')}.`);
            takeCards(s, nx.use);
            s.river.panUp += 1;
            s.river.pans.push(null);
            return { pans: s.river.pans.length };
        }
        // A dish taken off its pan once it is ready: one more of it among the things to use.
        case 'cookTake': {
            if (!riverOpen(s)) throw new Error(`The River opens at fishing mastery ${T.fishing.river.mastery}.`);
            const p = Number.isInteger(op.pan) ? s.river.pans[op.pan] : null;
            if (!p) throw new Error('Nothing is cooking there.');
            if (ctx.now < cookedAt(p)) throw new Error('It is not ready yet.');
            s.items[p.dish] = (s.items[p.dish] || 0) + 1;
            s.river.pans[op.pan] = null;
            return { dish: p.dish };
        }
        case 'setBait': {
            if (op.bait != null && !(s.fishing.bait[op.bait] > 0)) throw new Error('You have none of that bait.');
            s.fishing.use = op.bait ?? null;
            return {};
        }
        // Cards the save is owed (what used to be counted and is a card now): the server gives them
        // as soon as it sees them, numbered like any other.
        case 'payOwed': {
            const ids = owedList(s);
            if (!ids.length) return { cards: [] };
            const rng = makeRng(hashSeed(s.seed, 'owed', s.counters.pack));
            const giver = serialGiver(s.serials, op.serials || null);
            const cards = ids.map((id) => mint(id, rng, giver.next(countOf(id)), ctx.now));
            s.serials = giver.counters;
            s.owed = {};
            return { cards: addCards(s, cards, ctx.now) };
        }
        // Sells every fish of a design (`id`), or every fish held (no id), for their price.
        case 'sellFish': {
            const sold = Object.values(s.cards).filter((c) => CARDS[c.id].kind === 'fish' && (op.id == null || c.id === op.id));
            if (!sold.length) throw new Error('You have no fish to sell.');
            let coins = 0;
            for (const c of sold) { coins += CARDS[c.id].price; delete s.cards[uidOf(c)]; }
            coins = Math.floor(coins * (100 + treasurePct(s, 'sellPct')) / 100);          // (the Ancient Coin)
            s.coins += coins;
            return { coins, n: sold.length };
        }
        // Another team comes into use: the squad is put away as it is, and that team becomes the squad.
        case 'setTeam': {
            noBattle(s);
            const to = op.team;
            if (!Number.isInteger(to) || to < 0 || to >= T.teams.count) throw new Error('There is no such team.');
            if (to === s.team) return {};
            const next = (s.teams[to] || emptySquad()).map((slot) => Object.fromEntries(Object.keys(KIND).map((role) => [role, s.cards[slot[role]] ? slot[role] : null])));
            const away = awayUids(s);
            const gone = next.map((slot) => slot.c).find((uid) => away.includes(uid));
            if (gone) throw new Error(`${CARDS[s.cards[gone].id].name} of that team is out on an expedition.`);
            s.teams[s.team] = s.squad.some((slot) => slot.c || slot.e || slot.b) ? s.squad : null;
            s.teams[to] = null;
            s.squad = next;
            s.team = to;
            return {};
        }
        case 'feed': {
            noBattle(s);
            const target = s.cards[op.target];
            if (!target) throw new Error('You do not have that card.');
            if (!hasLevels(target)) throw new Error(CARDS[target.id].kind === 'material' ? 'That card has no levels to gain.' : 'Equipment and blessings are upgraded at the Forge.');
            const fodder = [...new Set(op.fodder || [])];
            if (!fodder.length) throw new Error('Choose at least one card to feed.');
            const busy = new Set(squadUids(s));
            const kept = new Set(teamUids(s));            // in a team that is not in use: it would leave a gap there
            const out = new Set(awayUids(s));
            let gain = 0;
            for (const uid of fodder) {
                if (uid === op.target) throw new Error('A card cannot be fed to itself.');
                if (!s.cards[uid]) throw new Error('You do not have that card.');
                if (busy.has(uid)) throw new Error('Cards in your squad cannot be fed. Take them out first.');
                if (kept.has(uid)) throw new Error('Cards in one of your teams cannot be fed. Take them out first.');
                if (out.has(uid)) throw new Error('Cards on an expedition cannot be fed.');
                if (!hasStats(s.cards[uid])) throw new Error('Materials are kept for crafting.');
                gain += feedXpOf(s.cards[uid]) + feedBonus(s.progress.cleared);       // (not what catching up once gave it)
            }
            for (const uid of fodder) delete s.cards[uid];
            const before = levelOf(target.xp);
            gain = gainXp(target, gain);
            const ix = s.index[target.id];
            if (ix) ix.best = Math.max(ix.best, valueOf(target));
            return { gain, before, level: levelOf(target.xp) };
        }
        case 'startBattle': {
            noBattle(s);
            const squad = squadUnits(s).map((unit) => furious(unit, s, ctx.now));
            if (!squad.some(Boolean)) throw new Error('Put a creature in your squad first.');
            let stage = null;
            let enemies;
            if (op.mode === 'trail') {
                stage = op.stage ?? s.progress.cleared + 1;
                if (!Number.isInteger(stage) || stage < 1 || stage > s.progress.cleared + 1) throw new Error('That stage is not open yet.');
                enemies = stageEnemies(stage);
            } else if (op.mode === 'daily') {
                if (s.daily.date === ctx.dateKey && s.daily.done) throw new Error('You already won today\'s hunt. Come back tomorrow.');
                enemies = dailyEnemies(s.seed, ctx.dateKey, s.progress.cleared);
            } else {
                throw new Error('There is no such battle.');
            }
            s.battle = {
                mode: op.mode, stage, date: ctx.dateKey ?? null,
                seed: hashSeed(s.seed, 'battle', s.counters.battle++),
                sides: [squad, enemies], actions: [],
            };
            return {};
        }
        case 'battleAction': {
            if (!s.battle) throw new Error('There is no battle going on.');
            s.battle.actions.push({ type: op.action.type, target: op.action.target ?? null });
            const r = replay({ ...s.battle, enemy: autoAction });      // throws if the move is not legal
            if (r.used !== s.battle.actions.length) throw new Error('The battle is already over.');
            return { over: r.state.winner != null };
        }
        case 'finishBattle': {
            if (!s.battle) throw new Error('There is no battle going on.');
            const b = s.battle;
            const winner = replay({ ...b, enemy: autoAction }).state.winner;
            if (winner == null) throw new Error('The battle is not over yet.');
            s.battle = null;
            const won = winner === 0;
            const out = { won, mode: b.mode, stage: b.stage, firstClear: false, pack: null, count: 0, player: null };
            let reward = null;
            // the player's own XP: every fight won by hand gives some, a new stage and the day's hunt the most
            let pxp = won ? winXp.hand(b.mode === 'trail' ? b.stage : s.progress.cleared + 1) : 0;
            if (won && b.mode === 'trail' && b.stage === s.progress.cleared + 1) {
                s.progress.cleared = b.stage;
                out.firstClear = true;
                reward = stageReward(b.stage);
                pxp = winXp.newStage(b.stage);
            } else if (won && b.mode === 'daily' && !(s.daily.date === b.date && s.daily.done)) {
                pxp = winXp.daily(s.progress.cleared + 1);
                s.daily = { date: b.date, done: true };
                reward = dailyBonus(s.seed, b.date) || dailyReward();     // some days the hunt gives the rarer pack instead
            }
            out.player = gainPlayerXp(s, study(s, pxp, ctx.now));
            if (reward && reward.count > 0) {
                out.pack = reward.pack;
                out.count = reward.count;
                s.packs[reward.pack] = (s.packs[reward.pack] || 0) + reward.count;
            }
            return out;
        }
        case 'leaveBattle': {
            s.battle = null;
            return {};
        }
        // ---- the Forest (js/game/forest.js)
        case 'forestBuddy': {
            const card = s.cards[op.uid];
            if (!card || CARDS[card.id].kind !== 'creature') throw new Error('Pick one of your creatures.');
            if (awayUids(s).includes(op.uid)) throw new Error('That creature is out on an expedition.');
            s.forest.buddy = op.uid;
            return {};
        }
        // A fight with a wild creature. Only the server can play it: it takes the creature for this
        // player first (it is shared), and says so with `taken`. Won or lost, the creature is gone.
        case 'forestFight': {
            if (!isOpen(s, 'forest')) throw new Error(`The Forest opens at level ${unlockLevel('forest')}.`);
            const wild = wildAt(op.spot, op.gen);
            if (!wild) throw new Error('There is no such creature.');
            const unit = furious(buddyUnit(s, awayUids(s)), s, ctx.now);
            if (!unit) throw new Error('Bring a creature to the Forest first.');
            if (!op.taken) throw new Error('That creature is not there any more.');
            const no = s.counters.forest;
            s.counters.forest = no + 1;
            const f = forestFight({ save: s, wild, unit, no, serials: s.serials, given: op.serials || null, now: ctx.now });
            const out = { won: f.won, seed: f.seed, sides: f.sides, coins: 0, pack: null, charm: false, cards: [], player: gainPlayerXp(s, 0), xp: 0 };
            if (!f.won) return out;
            s.serials = f.serials;
            out.coins = luck(s, f.coins, ctx.now);
            s.coins += out.coins;
            if (f.pack) {
                s.packs[f.pack] = (s.packs[f.pack] || 0) + 1;
                out.pack = f.pack;
            }
            out.charm = f.charm;                   // (its card is among f.cards)
            out.cards = addCards(s, f.cards, ctx.now);
            out.player = gainPlayerXp(s, study(s, winXp.hand(f.stage), ctx.now));
            out.xp = forestXp(s, f.stage, T.forest.xpWins, ctx.now);
            return out;
        }
        // What a won boss fight gives one of its party, once. The server puts the party in `party` (the
        // units in the order they joined) after checking the player was one of them and the fight is on.
        case 'forestClaim': {
            const boss = bossById(op.boss);
            if (!boss || !Number.isInteger(op.attempt) || !Array.isArray(op.party) || !op.party.length) throw new Error('There is no such boss fight.');
            const key = `${boss.id}.${op.attempt}`;
            if (s.forest.claimed.includes(key)) throw new Error('You already took what that fight gave.');
            if (!bossFight(boss, op.attempt, op.party).won) throw new Error('That fight was lost.');
            s.forest.claimed = [...s.forest.claimed, key].slice(-50);
            const loot = bossLoot({ save: s, boss, attempt: op.attempt, serials: s.serials, given: op.serials || null, now: ctx.now });
            s.serials = loot.serials;
            const coins = luck(s, loot.coins, ctx.now);
            s.coins += coins;
            s.packs[loot.pack] = (s.packs[loot.pack] || 0) + 1;
            // in an event the boss is its own (the frozen boss of winter), and gives its currency too
            const ev = eventAt(boss.start);
            return {
                pack: loot.pack, coins, cards: addCards(s, loot.cards, ctx.now),
                player: gainPlayerXp(s, study(s, winXp.daily(loot.stage), ctx.now)), xp: forestXp(s, loot.stage, T.forest.xpWins * 10, ctx.now),
                flakes: ev && eventAt(ctx.now)?.id === ev.id ? addFlakes(s, ev, ev.boss, ctx.now) : 0,
            };
        }
        case 'farm': {
            const stage = op.stage ?? s.farm.stage;
            if (op.on) {
                if (!Number.isInteger(stage) || stage < 1 || stage > s.progress.cleared) throw new Error('Auto can only replay stages you have already beaten.');
                if (!squadUnits(s).some(Boolean)) throw new Error('Put a creature in your squad first.');
            }
            if (stage !== s.farm.stage || !op.on) s.farm.creditMs = 0;
            if (stage !== s.farm.stage) { s.farm.wins = 0; s.farm.losses = 0; }
            s.farm.on = !!op.on;
            s.farm.stage = Math.max(0, Math.min(stage | 0, s.progress.cleared));
            return {};
        }
        case 'tick': {
            const r = advanceClock(s.clock, op.wall, op.visible, !!op.exact);
            s.clock = r.clock;
            let done = { n: 0, wins: 0, xp: 0, coins: 0, fights: [], player: gainPlayerXp(s, 0) };
            const ms = r.openMs + Math.min(r.awayMs, T.farm.capMs);
            if (s.farm.on && ms > 0) {
                s.farm.creditMs += ms;
                done = farmRun(s, [op.wall - ms, op.wall]);
                // what happened while the game was away waits in a summary until it has been seen
                if (r.awayMs >= (op.exact ? T.clock.reportMs : 1) && done.n > 0) {
                    const a = s.away || { ms: 0, fights: 0, wins: 0, xp: 0, pxp: 0, coins: 0 };
                    s.away = { ms: a.ms + r.awayMs, fights: a.fights + done.n, wins: a.wins + done.wins, xp: a.xp + done.xp, pxp: (a.pxp || 0) + done.player.xp, coins: a.coins + done.coins };
                }
            }
            const ended = settleEvent(s, op.wall);           // an event that is over: what was left of its currency becomes coins
            return { openMs: r.openMs, awayMs: r.awayMs, coins: done.coins, fights: done.fights, fought: done.n, wins: done.wins, xp: done.xp, player: done.player, ended };
        }
        case 'startExpedition': {
            const tier = tierOf(op.tier);
            if (!tier) throw new Error('There is no such expedition.');
            if (s.expeditions.length >= T.expedition.slots) throw new Error('All your expeditions are out. Wait for one to come back.');
            const cards = [...new Set(op.cards || [])];
            if (!cards.length) throw new Error('Choose at least one creature to send.');
            if (cards.length > T.expedition.maxCards) throw new Error(`An expedition takes ${T.expedition.maxCards} creatures at most.`);
            const squad = new Set(squadUids(s));
            const out = new Set(awayUids(s));
            for (const uid of cards) {
                const card = s.cards[uid];
                if (!card) throw new Error('You do not have that card.');
                if (CARDS[card.id].kind !== 'creature') throw new Error('Only creatures go on expeditions.');
                if (squad.has(uid)) throw new Error('Creatures in your squad cannot go. Take them out first.');
                if (out.has(uid)) throw new Error('That creature is already out on an expedition.');
            }
            s.expeditions.push({ no: s.counters.expedition++, tier: tier.id, start: ctx.now, cards });
            return {};
        }
        case 'claimExpedition': {
            const i = s.expeditions.findIndex((e) => e.no === op.no);
            if (i < 0) throw new Error('There is no such expedition.');
            const e = s.expeditions[i];
            if (ctx.now < returnsAt(e)) throw new Error('That expedition is not back yet.');
            s.expeditions.splice(i, 1);
            const elements = e.cards.filter((uid) => s.cards[uid]).map((uid) => CARDS[s.cards[uid].id].element);
            const loot = expeditionLoot({ seed: s.seed, no: e.no, tier: e.tier, elements, serials: s.serials, given: op.serials || null, now: ctx.now });
            s.serials = loot.serials;
            return { cards: addCards(s, loot.cards, ctx.now) };
        }
        case 'dismissAway': {
            s.away = null;
            return {};
        }
        case 'setting': {
            s.settings[op.key] = op.value;
            return {};
        }
        // the name and the cloak other players see: either or both may be given
        case 'setProfile': {
            const { name, look } = profileOf(s);
            const next = { name, look };
            if (op.name !== undefined) next.name = cleanName(op.name);
            if (op.look !== undefined) {
                if (!isLook(op.look)) throw new Error('There is no such cloak.');
                next.look = op.look;
            }
            s.profile = next;
            return {};
        }
        // ---- the event (js/game/event.js)
        // A gift picked up. Only the server can say the player got it first: it takes the gift for them
        // (gifts are shared) and says so with `taken`.
        // Shaking a sparkling tree, bush or stone (js/game/forage.js): the server says whether this player
        // was first (`taken`); what falls out comes of their own luck, numbered like any card.
        case 'shake': {
            if (!SHAKE_SCENES.includes(op.scene)) throw new Error('There is nothing to shake there.');
            sceneCheck(s, op.scene);
            const spot = shakeAt(op.scene, op.kind, op.slot, op.gen);
            if (!spot) throw new Error('There is nothing to shake there.');
            if (!op.taken) throw new Error('Someone got to it first.');
            const r = shakeRoll(s, op);
            s.counters.shake = (s.counters.shake || 0) + 1;
            if (!r) return { kind: op.kind, tier: null, cards: [] };
            const rng = makeRng(hashSeed(s.seed, 'shake-mint', shakeKey(op.scene, op.kind, op.slot), op.gen));
            const giver = serialGiver(s.serials, op.serials || null);
            const made = mint(r.id, rng, giver.next(countOf(r.id)), ctx.now);
            if (CARDS[r.id].kind === 'treasure') made.by = profileOf(s).name;          // (a treasure keeps who found it, as at the Lake)
            s.serials = giver.counters;
            return { kind: op.kind, tier: r.tier, cards: addCards(s, [made], ctx.now) };
        }
        // A Geode opened: a gem, or it breaks into a rock material of a lower tier. The Geode is used up.
        case 'openGeode': {
            const geode = s.cards[op.uid];
            if (!geode || geode.id !== 'geode') throw new Error('That is not a Geode.');
            const no = s.counters.geode || 0;
            const got = crackGeode(s.seed, no);
            s.counters.geode = no + 1;
            delete s.cards[op.uid];
            const rng = makeRng(hashSeed(s.seed, 'geode-mint', no));
            const giver = serialGiver(s.serials, op.serials || null);
            const made = mint(got.id, rng, giver.next(countOf(got.id)), ctx.now);
            s.serials = giver.counters;
            return { gem: got.gem, cards: addCards(s, [made], ctx.now) };
        }
        case 'pickGift': {
            const ev = eventAt(ctx.now);
            if (!ev) throw new Error('There are no gifts now.');
            const gift = giftAt(ev, op.scene, op.slot, op.gen);
            if (!gift) throw new Error('There is no such gift.');
            if (!op.taken) throw new Error('Someone got to it first.');
            return { flakes: addFlakes(s, ev, gift.flakes, ctx.now), total: s.event.flakes };
        }
        // Something bought in the event's shop, with its currency. `element`: of which, for a material.
        case 'eventBuy': {
            const ev = eventAt(ctx.now);
            if (!ev) throw new Error('The event shop is closed.');
            const item = shopItem(ev, op.item);
            if (!item) throw new Error('The shop has no such thing.');
            if (item.kind === 'item' && T.items[item.item]?.relic && s.items[item.item] > 0) throw new Error('You have it already.');
            const rec = eventRec(s, ev, ctx.now);
            if (stockLeft(s, ev, item) <= 0) throw new Error(`You have bought all you may of that this ${ev.name.toLowerCase()}.`);
            const price = priceOf(ev, item, ctx.dateKey);
            if (rec.flakes < price) throw new Error(`You need ${price - rec.flakes} more ${ev.currency.toLowerCase()}.`);
            const out = { item: item.id, price, cards: [] };
            if (item.kind === 'pack') {
                s.packs[item.pack] = (s.packs[item.pack] || 0) + 1;
                out.pack = item.pack;
            } else if (item.kind === 'hat') {
                if (s.hat === item.hat) throw new Error('You have it on already.');
                s.hat = item.hat;
            } else if (item.kind === 'item') {
                s.items[item.item] = (s.items[item.item] || 0) + 1;
            } else {
                const id = shopCard(item);
                if (!id) throw new Error('That cannot be bought.');
                const rng = makeRng(hashSeed(s.seed, 'event-buy', s.counters.buy || 0));
                s.counters.buy = (s.counters.buy || 0) + 1;
                const giver = serialGiver(s.serials, op.serials || null);
                const made = mint(id, rng, giver.next(countOf(id)), ctx.now);
                s.serials = giver.counters;
                out.cards = addCards(s, [made], ctx.now);
            }
            rec.flakes -= price;
            rec.bought[item.id] = (rec.bought[item.id] || 0) + 1;
            return out;
        }
        // Something bought at the night market, for coins: one of tonight's things (js/game/night.js).
        case 'nightBuy': {
            if (!isOpen(s, 'nightshop')) throw new Error(`The night market opens at level ${unlockLevel('nightshop')}.`);
            const key = nightKey(ctx.now);
            if (!key) throw new Error('The night market opens at night.');
            const offer = marketOffer(ctx.now, op.item);
            if (!offer) throw new Error('The night market has no such thing tonight.');
            if (marketLeft(s, ctx.now, offer) <= 0) throw new Error('You have bought all you may of that tonight.');
            if (s.coins < offer.coins) throw new Error(`You need ${offer.coins - s.coins} more coins.`);
            if (s.night?.key !== key) s.night = { key, bought: {} };
            const out = { item: offer.id, price: offer.coins, cards: [] };
            if (offer.kind === 'pack') {
                s.packs[offer.pack] = (s.packs[offer.pack] || 0) + 1;
                out.pack = offer.pack;
            } else if (offer.kind === 'item') {
                s.items[offer.item] = (s.items[offer.item] || 0) + 1;
            } else {
                const rng = makeRng(hashSeed(s.seed, 'night-buy', s.counters.buy || 0));
                s.counters.buy = (s.counters.buy || 0) + 1;
                const giver = serialGiver(s.serials, op.serials || null);
                const made = mint(offer.card, rng, giver.next(countOf(offer.card, offer.m)), ctx.now);
                if (offer.m) made.m = offer.m;                                    // (tonight's golden or rainbow one)
                s.serials = giver.counters;
                out.cards = addCards(s, [made], ctx.now);
            }
            s.coins -= offer.coins;
            s.night.bought[offer.id] = (s.night.bought[offer.id] || 0) + 1;
            return out;
        }
        // A trade with the travelling merchant here now (js/game/merchant.js): what the offer asks is
        // taken (coins, packs, and fish or found materials, picked by cardsToGive), and what it gives is added.
        case 'merchantTrade': {
            const v = merchantAt(ctx.now, T.merchants.graceMs);
            if (!v || v.id !== op.visit) throw new Error('The merchant has moved on.');
            sceneCheck(s, v.scene);
            const offer = offersOf(v, s.seed).find((o) => o.id === op.offer);
            if (!offer) throw new Error('The merchant has no such thing for you.');
            if (tradesLeft(s, v, offer) <= 0) throw new Error('You have taken all you may of that.');
            const coins = offer.give.coins || 0;
            if (s.coins < coins) throw new Error(`You need ${coins - s.coins} more coins.`);
            const [packIn, packsN] = offer.give.packs || [];
            if (packIn && !((s.packs[packIn] || 0) >= packsN)) throw new Error(`You need ${packsN} ${T.packs[packIn].name}s.`);
            if (op.cards != null && !(Array.isArray(op.cards) && op.cards.length <= 20 && op.cards.every((u) => typeof u === 'string'))) throw new Error('Those are not cards to trade.');
            const given = cardsToGive(s, offer, op.cards ?? null);
            if (given === false) throw new Error('Those cards are not what the merchant asks for.');
            if (!given) throw new Error('You do not have enough to trade.');
            const get = offer.get;
            if (get.item && T.items[get.item]?.relic && s.items[get.item] > 0) throw new Error('You have it already.');
            s.coins -= coins;
            if (packIn && (s.packs[packIn] -= packsN) <= 0) delete s.packs[packIn];
            for (const uid of given) delete s.cards[uid];               // (fish and found materials: never in a squad)
            const out = { offer: offer.id, given: given.length, cards: [] };
            const pack = get.mystery ? mysteryPack(s.seed, s.counters.merchant || 0) : get.pack;
            if (pack) { s.packs[pack] = (s.packs[pack] || 0) + 1; out.pack = pack; }
            if (get.bait) { s.fishing.bait[get.bait[0]] = (s.fishing.bait[get.bait[0]] || 0) + get.bait[1]; out.bait = get.bait; }
            if (get.item) { s.items[get.item] = (s.items[get.item] || 0) + 1; out.item = get.item; }
            if (get.coins) { s.coins += get.coins; out.coins = get.coins; }
            const id = cardGot(s, offer);
            if (id) {
                const rng = makeRng(hashSeed(s.seed, 'merchant-mint', s.counters.merchant || 0));
                const giver = serialGiver(s.serials, op.serials || null);
                const made = mint(id, rng, giver.next(countOf(id)), ctx.now);
                s.serials = giver.counters;
                out.cards = addCards(s, [made], ctx.now);
            }
            s.counters.merchant = (s.counters.merchant || 0) + 1;
            if (s.merchant?.visit !== v.id) s.merchant = { visit: v.id, bought: {} };
            s.merchant.bought[offer.id] = (s.merchant.bought[offer.id] || 0) + 1;
            return out;
        }
        // One of the things that are used up (T.items): a boost starts (or runs on longer), Hot Cocoa
        // gives a creature (`uid`) XP.
        case 'useItem': {
            const def = T.items[op.item];
            if (!def) throw new Error('There is no such thing.');
            if (!(s.items[op.item] > 0)) throw new Error(`You have no ${def.name}.`);
            if (def.relic) throw new Error(`The ${def.name} is kept, not used up.`);
            let out = { item: op.item };
            if (def.ms) {
                const b = s.boosts[op.item];
                const running = b && b.until > ctx.now;
                s.boosts[op.item] = { from: running ? b.from : ctx.now, until: (running ? b.until : ctx.now) + def.ms };
                out.until = s.boosts[op.item].until;
            } else {
                const card = s.cards[op.uid];
                if (!card || CARDS[card.id].kind !== 'creature') throw new Error('Pick one of your creatures.');
                if (isMaxLevel(card)) throw new Error('That creature is at its highest level.');
                const before = levelOf(card.xp);
                // `levels`: the XP of that many whole levels from where it is now; `farmWins`: of that many Farm wins
                const gain = gainXp(card, def.levels ? totalXpFor(before + def.levels) - totalXpFor(before) : farmXp(Math.max(1, s.progress.cleared)) * def.farmWins);
                const ix = s.index[card.id];
                if (ix) ix.best = Math.max(ix.best, valueOf(card));
                out = { ...out, uid: op.uid, gain, before, level: levelOf(card.xp) };
            }
            if (--s.items[op.item] <= 0) delete s.items[op.item];
            return out;
        }
        // a place opened for the first time: its sparkle goes (js/ui/main.js)
        case 'seePlace': {
            if (typeof op.place !== 'string' || !PLACE_ID.test(op.place)) throw new Error('No such place.');
            if (!s.seen.includes(op.place) && s.seen.length < T.seenMax) s.seen.push(op.place);
            return {};
        }
        case 'readLetters': {
            s.letters = s.letters.map((l) => ({ ...l, read: true }));
            return {};
        }
        // the prize a letter holds (the one written at `at`, of `kind`), or of every letter holding one
        // when none is named: its packs and coins go to the player. @returns { n letters, coins, packs }
        case 'claimLetter': {
            const all = op.at == null;
            const out = { n: 0, coins: 0, packs: {} };
            s.letters = s.letters.map((l) => {
                if (!l.held || (!all && (l.at !== op.at || l.kind !== op.kind))) return l;
                out.n += 1;
                const coins = Number.isInteger(l.coins) && l.coins > 0 ? Math.min(l.coins, 1e9) : 0;
                s.coins += coins;
                out.coins += coins;
                for (const [id, n] of Object.entries(l.packs && typeof l.packs === 'object' ? l.packs : {})) {
                    if (!T.packs[id] || !Number.isInteger(n) || n < 1 || n > 100) continue;
                    s.packs[id] = (s.packs[id] || 0) + n;
                    out.packs[id] = (out.packs[id] || 0) + n;
                }
                return { ...l, held: false, claimed: true, read: true };
            });
            if (!out.n) throw new Error(all ? 'There is nothing to claim.' : 'That letter holds nothing to claim.');
            return out;
        }
        default:
            throw new Error(`unknown op: ${op.type}`);
    }
}
