// The only place a save changes. applyOp(save, op, ctx) returns a new save and a result; it never
// touches the one it was given. ctx carries what the rules may not read for themselves:
//   ctx.now      the wall clock in milliseconds
//   ctx.dateKey  today's date as text (for the Daily Hunt)
// A wrong move throws an Error whose message can be shown to the player.
import { T, RARITY } from '../data/tuning.js';
import { CARDS } from '../data/cards.js';
import { hashSeed, makeRng } from './rng.js';
import { emptySquad, PLACE_ID, keepLetters, PRIZES_KEPT, CLAIMS_KEPT } from './save.js';
import { uidOf, unitOf, valueOf, levelOf, gainXp, hasLevels, hasStats, gainFarmXp, feedXpOf, fits, mint, serialGiver, countOf, isMaxLevel, totalXpFor, upgradeOf, upgradeCost, upgradeChance, isStack, heldOf, takeStack, putStack, knowsCard, statKeys, isPerfect, isShownTreasure } from './cards.js';
import { openPack, packCounts } from './packs.js';
import { replay, playOut } from './battle.js';
import { autoAction } from './ai.js';
import { adventDay, adventDate, adventPack, adventOpened } from './advent.js';
import { presentDay, presentOpened, presentPacks } from './present.js';
import { stageEnemies, stageReward, dailyReward, dailyBonus, farmXp, feedGain, dailyEnemies } from './stages.js';
import { weekKey, deepNow, deepEnemies, deepDust } from './deep.js';
import { prizeFor } from './prizes.js';
import { wingOf, given as museumHas, isItem, thingName, giftPay, spareCopy, isSpare, dragonHeld, wishesOf, wishDone } from './museum.js';
import { townOrder, givesOf, piecePay, pointsOf, townOf, townPosted, partOf, partFor, weekPts, isTownKey } from './town.js';
import { bingoWeek, bingoPay, linePrize, squaresOf, lineBoard } from './bingo.js';
import { person, folkAbout, folkKept, folkDay, folkJobs, jobReady, questDone } from './folk.js';

/** How many were on a board when its prizes were decided (sent by the server; anything else: not known). */
const ofPlayers = (n) => (Number.isInteger(n) && n > 0 ? n : null);
import { advanceClock, coinsPerHour } from './idle.js';
import { expeditionLoot, lootCounts, tierOf, returnsAt, awayUids, luckOf } from './expeditions.js';
import { SOLD_PARTS, cleanName, isLook, jewelOf, mayWear, needs, needsSay, profileOf, readLook, writeLook } from './profile.js';
import { HAT_NAMES, forSale, kindOf } from '../data/looks.js';
import { chargeAt } from './stock.js';
import { earnRewards } from './rewards.js';
import { claimBook } from './book.js';
import { earnLuck, luckPts } from './luck.js';
import { earnPets, following, isFed, mayPat, giftOf, foodState, mealsOf, bestMeal, addMeals } from './pets.js';
import { PETS } from '../data/pets.js';
import { rerollPrice, payState, rollSmelt } from './smithy.js';
import { starPrice, starsOf, dustOf } from './magic.js';
import { polishPrice, jewelPrice } from './jeweler.js';
import { winXp, gainPlayerXp, isOpen, unlockLevel, playerLevel, earnTrack } from './player.js';
import { earnLevelUps, orderPlayerXp } from './levelups.js';
import { SHOP_PACKS, shopOpen, shopLevel, shopLeft, shopPrice, shopAdd } from './shop.js';
import { wildAt, grassWild, buddyOf, buddyUnit, buddyLevel, forestFight, forestCounts, bossById, bossFight, bossLoot, bossCounts } from './forest.js';
import { eventAt, giftAt, shopItem, priceOf, stockLeft, weekOf, boostOn, boostShare, boosted, furious, withFury, withDishes, FIGHT_DISHES, treasurePct, withTreasures, setMoveNow } from './event.js';
import { shakeAt, shakeKey, rollShake, crackGeode, geodeCutOf, SHAKE_SCENES } from './forage.js';
import { merchantAt, offersOf, tradesLeft, cardsToGive, cardGot, mysteryPack, pricedFor, PICK_MOST } from './merchant.js';
import { luckFor, betOk, payOf, reelOf, slotsPay, sliceOf, casinoToday, canCash, freeSpin, ELEMENTS, SPOTS, numberOf, roulettePays, houseCreature,
    cardOf, rankOf, handTotal, isNatural, dealerHand, hiloWins, hiloPot, casinoStaked, casinoPaid, luckOf as casinoLuckOf } from './casino.js';
import { priceOk, askOk, qtyOk, hoursOk, cantList, cantSell, isBazaar, swapIn, swapSide, swapEmpty, swapCount, cantSwap, afterFee } from './trade.js';
import { nightKey, marketOffer, marketLeft, nightLife } from './night.js';
import { nightRec, leavesOut, leafFind, mothsOut, mothsLeft, mothDust, starAt, starsLeft, starCaught, starXp } from './nightlife.js';
import { riverOpen, rollCatch, masteryLevel, catchXp, trackBetween, catchCards, rodOf, baitOf, baitOpen, ROD_IDS, countToday, fishGrams, fishOf, caughtOf, keepCaught, countCaught, waterOf, setKey, setOf, inRun, xpTimes, autoMsOf, dishOn } from './fishing.js';
import { workingOtter, basketOf, basketCatches, bottleNext, bottleOf, NOTES, digSpotOf, chestOf, fisherBoard, fisherOrders, fisherReady, fisherRerollCost, fisherRerolled, fisherCaught, catchNeed, damNext, damFind, cookState, shedUse, shedKnows, shedFrom, cookKnows, panNext, rackNext, rodBuild } from './river.js';
import { featureOn, offFor, offWords } from '../data/features.js';
import { mineLayout, isRock, miningInfo, cleanHits, atAfter, veinsOf, rollVein, isFloor, wentDown, gotKey, xpOf, floorTune } from './mine.js';
import { smeltPrice, kitPrice, KIT_NAMES, THING_CODE, boardOf, boardOrders, ordersDay, rerollCost, rerolled, scrapPrice } from './minework.js';
import { giveBonus } from './bonus.js';
import { pickPrice, pickWhy } from './pickaxes.js';
import { claimTreasures, rockXp, fossilXp } from './minetreasure.js';
import { BLAST_KINDS, USE_KINDS, fortuneAt, useItem } from './mineitems.js';
import { STONE, heldStone, stoneLevel, stoneNext, stoneWhy, rockFinds } from './fortune.js';
import { logFinds, countBlock, gainMiningXp } from './minelog.js';
import { giantFight, giantOf, swingsLeft, shareOf, giantLoot, boulderMost, WEEK as GIANT_WEEK } from './giant.js';
import { BADGES } from './sheet.js';
import { lendOf, isHandle, helperOk, helperUnit, helperFights, HELPER_SLOT } from './lend.js';
import { catapultGives, withTogether } from './giant.js';
import { rollRelic, giantPay, arrived } from './giantrelics.js';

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

/** Uids of every card that is in use: in a team (the squad too) or out on an expedition. Such a card is not fed or smelted. */
export const busyUids = (save) => new Set([...teamUids(save), ...awayUids(save)]);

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

/**
 * Puts new cards into the save and the index; fish and materials onto their count (isStack: no uid, a fish
 * its weight, its kind's heaviest kept in the index). @returns [{ uid, isNew }], [{ uid: null, id, isNew, g? }]
 */
function addCards(s, cards, now) {
    // a treasure found: a fire of gold round the player for a while (js/ui/world.js; it can be turned off). (One of the
    // Treasure rarity or a Giant's relic: not the Swift Boots, a treasure card of the mine's chests, Epic: js/game/cards.js)
    if (cards.some((card) => isShownTreasure(card.id))) s.aura = now + T.profile.auraMs;
    return cards.map((card) => {
        if (isStack(card.id)) {
            // (a fish: the caught counts kept from before it comes in, as it may be bought: countCaught counts real catches)
            if (CARDS[card.id]?.kind === 'fish') keepCaught(s);
            return putStack(s, card, now);
        }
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

/** The Farm's two sides as the server fights them at `now` (with Fury and the dishes running then; null: none). */
export const farmSidesAt = (save, now = null) => farmSides(save, now != null && boostOn(save, 'fury', now), now != null ? FIGHT_DISHES.filter((id) => boostOn(save, id, now)) : []);
/** Which of Fury and the fight dishes run at `now`, as text: the board plays its fights again when it changes. */
export const farmBoostsAt = (save, now) => ['fury', ...FIGHT_DISHES].filter((id) => boostOn(save, id, now)).join(',');

// ---- the Giant (js/game/giant.js): the squad that swings at it, with Fury and the fight dishes running at `now`
// (`together`: a swing close after another player's, in Giant's Hollow: each creature's damage higher, js/game/giant.js withTogether)
export const giantSquad = (save, now, together = false) => squadUnits(save).map((unit) => {
    const u = withDishes(boostOn(save, 'fury', now) ? withFury(unit) : unit, FIGHT_DISHES.filter((id) => boostOn(save, id, now)));
    return together ? withTogether(u) : u;
});
/** Throws when a save may not swing at the Giant at `ctx.now` (the server asks before it plays the swing); `week`: the Giant
 *  standing (the server's), when known: the one the save swung at before must be settled first. */
export function giantCan(s, ctx, week = null) {
    noBattle(s);
    if (!featureOn('giant')) throw new Error('That is not open yet.');
    // (the Giant opens with its Hollow, at its level, wherever it stands: B37, 0.48.27)
    if (!isOpen(s, 'hollow')) throw new Error(featureOn('hollow') ? `Giant's Hollow opens at level ${unlockLevel('hollow')}.` : `The Giant opens at level ${unlockLevel('hollow')}.`);
    if (swingsLeft(s, ctx.dateKey) < 1) throw new Error('No swings left today. Come back tomorrow.');
    const g = giantOf(s);
    if (week && g.week && g.week !== week && !g.done.includes(g.week)) throw new Error('The last Giant is still being counted. Try again in a moment.');
    if (!giantSquad(s, ctx.now).some(Boolean)) throw new Error('Put a creature in your squad first.');
}
/** The seed of a save's swing: the server's dice (`luck`) with the Giant (`week`: the day it came), the day and the swing's number. */
export const giantSeed = (save, op, week, day) => hashSeed(diceSeed(save, op), 'giant', week, day, giantOf(save).day === day ? giantOf(save).n : 0);

/** The Farm fight going on now: how long it takes and how much of that has passed. Null when the Farm cannot run. */
export function farmPending(save, now = null) {
    const sides = save.farm.on ? farmSidesAt(save, now) : null;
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
        // (an empty squad cannot fight: the Farm stops, and the time it was given is gone, not kept for later)
        s.farm.on = false;
        s.farm.creditMs = 0;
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

/** Whether a recipe of the Forge is listed for a save at `now`: every card it takes found once (the smelter's rule: the
 *  rest show up as they are found), and an event's only while that event is on. */
export function recipeListed(save, recipeId, now) {
    const recipe = T.recipes[recipeId];
    if (!recipe || (recipe.event && eventAt(now)?.season !== recipe.event)) return false;
    return Object.keys(recipe.needs).every((id) => knowsCard(save, id));
}

/** How a recipe of the Forge stands: what it needs, how many of each the player holds, its coins (0: none), and whether it can be made. */
export function recipeState(save, recipeId) {
    const recipe = T.recipes[recipeId];
    const held = Object.values(save.cards).filter((c) => !c.lock);           // (a locked card is kept)
    const needs = Object.entries(recipe.needs).map(([id, need]) => ({ id, need, have: isStack(id) ? heldOf(save, id) : held.filter((c) => c.id === id).length }));
    const coins = recipe.coins || 0;
    return { makes: recipe.makes, needs, coins, ok: needs.every((n) => n.have >= n.need) && (save.coins || 0) >= coins };
}

/** The geode cutter's next crack of `op.id` (the Geode when none is said) for a save: { cut (js/game/forage.js
 *  geodeCutOf), no (its number among those of its kind cracked), got (crackGeode) }, or null for what it does not crack. */
function geodeNext(save, op) {
    const cut = geodeCutOf(op.id ?? 'geode');
    if (!cut) return null;
    const no = save.counters?.[cut.counter] || 0;
    return { cut, no, got: crackGeode(save.seed, no, cut.odds, cut.id) };
}
/**
 * The counts the cards an op is about to create are numbered in, in order ([] for an op that creates
 * none): a card's design, or for a golden or rainbow card that design's own count of the variation
 * (countOf in js/game/cards.js). When card numbers come from the shared counts, the server fetches one
 * number per entry and passes them on as `op.serials`.
 */
export function mintPlan(save, op, now = 0) {
    // (fish and materials are held as counts: given no number)
    return countsOf(save, op, now).filter((count) => !isStack(count));
}
function countsOf(save, op, now) {
    if (op.type === 'openPack' && T.packs[op.pack]) return packCounts(op.pack, { seed: diceSeed(save, op), packNo: save.counters.pack, luck: luckPts(save, 'pack') });
    if (op.type === 'eventBuy') {
        const id = shopCard(shopItem(eventAt(now), op.item));
        return id ? [countOf(id)] : [];
    }
    if (op.type === 'craft') return T.recipes[op.recipe] ? [countOf(T.recipes[op.recipe].makes)] : [];
    if (op.type === 'claimExpedition') {
        const e = save.expeditions.find((x) => x.no === op.no);
        if (!e) return [];
        const held = e.cards.filter((uid) => save.cards[uid]).map((uid) => save.cards[uid]);
        return lootCounts({ seed: diceSeed(save, op), no: e.no, tier: e.tier, elements: held.map((c) => CARDS[c.id].element), luck: held.map(luckOf) });
    }
    if (op.type === 'forestFight') {
        const wild = wildAt(op.spot, op.gen);
        const unit = furious(buddyUnit(save, awayUids(save)), save, now);
        return wild && unit ? forestCounts({ save, wild, unit, no: save.counters.forest, seed: diceSeed(save, op) }) : [];
    }
    if (op.type === 'forestGrass') {
        const seed = diceSeed(save, op);
        const wild = grassWild(seed, save.counters.forest, op.ring, nightLife(now), buddyLevel(save, awayUids(save)));
        const unit = furious(buddyUnit(save, awayUids(save)), save, now);
        return wild && unit ? forestCounts({ save, wild, unit, no: save.counters.forest, seed }) : [];
    }
    if (op.type === 'forestClaim') {
        const boss = bossById(op.boss);
        return boss && Number.isInteger(op.attempt) ? bossCounts({ save, boss, attempt: op.attempt }) : [];
    }
    if (op.type === 'fishReel') {
        const p = save.fishing?.pending;
        return p && op.hits === T.fishing.hits && now - p.at <= T.fishing.maxReelMs ? catchCards(save, p.catch, false, xpTimes(save, p.catch, now)).map((id) => countOf(id)) : [];
    }
    if (op.type === 'fishAuto') return save.fishing ? catchCards(save, autoCatch(save, now), true, xpTimes(save, null, now)).map((id) => countOf(id)) : [];
    // the River's (js/game/river.js)
    if (op.type === 'otterBasket') return save.river ? basketCatches(save, now).filter((c) => c.kind === 'card').map((c) => countOf(c.id)) : [];
    if (op.type === 'riverDig') { const f = save.river && chestOf(save.seed, save.river.dug).find; return f ? [countOf(f)] : []; }
    if (op.type === 'hutGive') { const o = save.river && save.fishing && now ? fisherOrders(save, dateKeyAt(now))[op.slot] : null; return o?.key ? trackIds(save, o.xp).map((id) => countOf(id)) : []; }
    if (op.type === 'damTap') return save.river ? [countOf(damFind(save.seed, save.river.dams))] : [];
    if (op.type === 'shedTake') { const r = save.river?.shed?.[op.rack]; return r ? [countOf(T.fishing.river.shed.dry[r.wood].to)] : []; }
    if (op.type === 'dry') { const d = Object.hasOwn(T.fishing.river.shed.dry, op.wood) ? T.fishing.river.shed.dry[op.wood] : null; const n = op.n ?? 1; return d && Number.isInteger(n) && n >= 1 && n <= T.fishing.river.shed.most ? Array(n).fill(countOf(d.to)) : []; }
    if (op.type === 'payOwed') return owedList(save).map((id) => countOf(id));
    if (op.type === 'shake') { const r = shakeRoll(save, op); return r ? [countOf(r.id)] : []; }
    if (op.type === 'nightBuy') { const o = marketOffer(now, op.item); return o?.kind === 'card' ? [countOf(o.card, o.m)] : []; }
    if (op.type === 'starCatch') { const g = starRoll(save, op); return g?.kind === 'fishing' ? trackIds(save, g.xp).map((id) => countOf(id)) : []; }
    if (op.type === 'merchantTrade') {
        const offer = merchantOffer(save, op, now);
        // (one for each time it is made; a number of times that cannot be is refused when the move is made)
        const times = Number.isInteger(op.times) && offer ? Math.max(1, Math.min(op.times, offer.limit)) : 1;
        return offer ? Array.from({ length: times }, (_, k) => cardGot(save, offer, k, diceSeed(save, op))).filter(Boolean).map((id) => countOf(id)) : [];
    }
    if (op.type === 'openGeode') { const g = geodeNext(save, op); return g && heldOf(save, g.cut.id) ? [countOf(g.got.id)] : []; }
    // (a treasure in a rock this player broke: js/game/minetreasure.js)
    if (op.type === 'mineHit') return claimTreasures(save, op).map((t) => countOf(t.id));
    // (the Fortune Stone, made by a player who holds none: js/game/fortune.js; raised, it keeps its number)
    if (op.type === 'stoneMake') return heldStone(save) ? [] : [countOf(STONE)];
    // (a relic the Giant dropped as it fell: js/game/giantrelics.js; numbered by the server before it makes the move)
    if (op.type === 'giantPrize') { const id = prizeRelic(save, op); return id ? [countOf(id)] : []; }
    return [];
}

/** The relic a giantPrize move gives (its card's id: js/game/giantrelics.js rollRelic), or null: none for a week settled
 *  already, a Giant that escaped, or a share that is paid nothing. */
function prizeRelic(save, op) {
    const week = String(op.week || '');
    if (!GIANT_WEEK.test(week) || giantOf(save).done.includes(week) || !op.fell) return null;
    const share = shareOf(Number(op.mine) || 0, Number(op.hp) || 0);
    return giantLoot(share) ? rollRelic(save.seed, week, share, op.top === true) : null;
}

/** The offer a merchantTrade names ({ visit, offer: its place in the pool }), of the visit going on at `now`, as offered to this save; or null. */
function merchantOffer(save, op, now) {
    const v = merchantAt(now, T.merchants.graceMs);
    return v && v.id === op.visit ? offersOf(v, save.seed).find((o) => o.id === op.offer) || null : null;
}

/** What shaking the sparkle `op` names ({ scene, kind, slot, gen }) gives this save: { id, tier }, or null for nothing. */
function shakeRoll(save, op) {
    const spot = shakeAt(op.scene, op.kind, op.slot, op.gen);
    return spot && rollShake(diceSeed(save, op), shakeKey(op.scene, op.kind, op.slot), op.gen, op.kind, 1 + treasurePct(save, 'foragePct') / 100);   // (the server's dice: DICE)
}

/** What catching the shooting star `op` names gives this save ({ kind, xp }, or null): the move's dice (js/game/nightlife.js starXp). */
const starRoll = (save, op) => starXp(save, makeRng(hashSeed(diceSeed(save, op), 'star', op.star)));

/** Map ids a level opens, for the maps that need one (js/game/player.js). */
const SCENE_LOCK = { forest: 'forest', lake: 'lake', mountains: 'mountains', hollow: 'hollow' };       // (Giant's Hollow: the Giant's map, a level of its own since 0.48.27)
/** Throws when a save may not be in a scene: a level not reached, or (the River) the fishing level. */
/** What a player is told when the way down is not found yet. */
export const DOWN_HIDDEN = 'Find the way down first: its room is hidden in the top of the mine.';
/** Why floor `floor` cannot be gone down to yet: its way down not found. The first floor's is in its top rows, those of
 *  the floors below anywhere in their rock (T.mining.floors[f].gate.anywhere: the owner, 2026-12-30). */
export const downHidden = (floor) => (floor <= 2 ? DOWN_HIDDEN : 'Find the way down first: its room is hidden somewhere in the rock of the floor above.');
/** The floor of the mine a move is on (`op.floor`, none: the first), checked: a floor there is, and (`digs`: the move
 *  hits or puts something down there) one this player climbed down to that day (js/game/mine.js wentDown). */
function mineFloor(s, op, ctx, digs) {
    const floor = op.floor ?? 1;
    if (!isFloor(floor)) throw new Error('There is no such floor in the mine.');
    if (floor > 1 && digs && !wentDown(s.mining, op.day ?? ctx.dateKey, floor)) throw new Error(downHidden(floor));
    return floor;
}
function sceneCheck(s, scene) {
    if (typeof scene !== 'string') throw new Error('That is not open yet.');
    if (!featureOn(scene)) throw new Error('That is not open yet.');            // (switched off while it is built: js/data/features.js)
    if (SCENE_LOCK[scene] && !isOpen(s, SCENE_LOCK[scene])) throw new Error(`That opens at level ${unlockLevel(SCENE_LOCK[scene])}.`);
    if (scene === 'river' && !riverOpen(s)) throw new Error(`The River opens at fishing level ${T.fishing.river.mastery}.`);
}
/** Whether a scene is open to a save (sceneCheck, without its words). */
function sceneOpen(s, scene) {
    try { sceneCheck(s, scene); return true; } catch { return false; }
}

/** The water a fishing move is at ('lake' unless 'river'), checked open for the save. */
function waterCheck(s, water) {
    if (water === 'river') {
        if (!riverOpen(s)) throw new Error(`The River opens at fishing level ${T.fishing.river.mastery}.`);
        return 'river';
    }
    if (!isOpen(s, 'lake')) throw new Error(`The Lake opens at level ${unlockLevel('lake')}.`);
    return 'lake';
}

/** What the rod fishing by itself lands next (at the water it was turned on at). */
const pearl = (save) => 1 + treasurePct(save, 'rarePct') / 100;      // (the Tide Pearl: rarer fish, not more treasures)
const autoCatch = (save, now) => rollCatch(save.seed, save.fishing.casts, masteryLevel(save.fishing.xp), true, rodOf(save).rare * pearl(save), 1, { water: save.fishing.autoWater === 'river' ? 'river' : 'lake', night: nightLife(now) });
/** The day (UTC) of a time, as ctx.dateKey writes it. */
const dateKeyAt = (now) => new Date(now).toISOString().slice(0, 10);
/** The cards the mastery track gives for `xp` more fishing XP. */
const trackIds = (save, xp) => {
    const out = [];
    for (const r of trackBetween(masteryLevel(save.fishing.xp), masteryLevel(save.fishing.xp + xp))) for (const [id, n] of Object.entries(r.cards || {})) for (let i = 0; i < n; i++) out.push(id);
    return out;
};
/** Fishing XP added, and what the levels it reaches give on the track (their cards are minted by the caller). `day`: a
 *  level reached keeps the day's fisher board first, at the level it was drawn at (an order does not grow while it waits:
 *  bug hunt 5). @returns { xp, level, levelUp, rewards } */
function gainMastery(s, xp, day = null) {
    const before = masteryLevel(s.fishing.xp);
    if (day && s.river && s.river.board?.day !== day && masteryLevel(s.fishing.xp + xp) > before) s.river.board = fisherBoard(s, day);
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
    const set = setOf(water, r);
    if (!set || s.fishing.sets.includes(key) || !fishOf(water).filter((f) => CARDS[f].rarity === r).every((f) => caughtOf(s, f) > 0)) return null;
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
/** A treasure dug up in the mine (claimTreasures: { id, day, cell, floor }), numbered by `given` and keeping who found it,
 *  as a shake's, added to the save. */
function mintTreasure(s, t, given, now) {
    const rng = makeRng(hashSeed(s.seed, 'mine-treasure', t.day, t.cell, t.floor));
    const giver = serialGiver(s.serials, given);
    const card = mint(t.id, rng, giver.next(countOf(t.id)), now);
    card.by = profileOf(s).name;
    s.serials = giver.counters;
    return addCards(s, [card], now);
}
/** A relic the Giant dropped (js/game/giantrelics.js), made for the save, numbered by `given` (the server's) and keeping
 *  who found it, as a treasure of the mine is: not added to the save (its letter keeps it till it is claimed). */
function relicCard(s, id, week, given, now) {
    const giver = serialGiver(s.serials, given);
    const card = mint(id, makeRng(hashSeed(s.seed, 'giant-relic-card', week)), giver.next(countOf(id)), now);
    card.by = profileOf(s).name;
    s.serials = giver.counters;
    return card;
}
/** Fish and materials taken away ({ id: n }: wood on a rack, a dish's ingredients). */
const takeUse = (s, use) => { for (const [id, n] of Object.entries(use)) takeStack(s, id, n); };
/** The cards a save is owed (s.owed: { id: n }), one id each, in a fixed order. */
const owedList = (save) => Object.keys(save.owed || {}).sort().flatMap((id) => Array(save.owed[id]).fill(id));

/**
 * Gives a catch (rollCatch) to the save: a card or a pack, its fishing XP, and what reaching a level on the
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
    if (c.kind === 'card') countCaught(s, c.id);          // (a fish: caught; the track's cards are not)
    // (a fish the old fisher's board asks to catch, its order taken on: counted there, js/game/river.js fisherCaught)
    if (c.kind === 'card' && day && CARDS[c.id]?.kind === 'fish' && fisherCaught(s, day, c.id)) out.board = true;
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
    const m = gainMastery(s, catchXp(c, auto, times), day);
    if (day) countToday(s, day, c.kind === 'card' ? c.id : null, m.xp, grams);      // (the day's leaderboard)
    return Object.assign(out, m);
}

/**
 * Gives the Forest creature (and what it carries) XP worth `wins` Farm wins of a stage, twice that
 * while the Study Lamp burns at `now`. @returns the XP the creature got
 */
/** A Forest fight with a wild creature (of a spot, or out of the grass), fought and paid: what the move answers. */
function forestPaid(s, wild, unit, op, ctx, seed = s.seed) {
    const no = s.counters.forest;
    s.counters.forest = no + 1;
    const f = forestFight({ save: s, wild, unit, no, serials: s.serials, given: op.serials || null, now: ctx.now, seed });
    const out = { won: f.won, seed: f.seed, sides: f.sides, coins: 0, pack: null, charm: false, cards: [], player: gainPlayerXp(s, 0), xp: 0 };
    if (!f.won) return out;
    s.counters.forestWon = (s.counters.forestWon || 0) + 1;         // (the Forest's wins: a task of the town hall's bingo)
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

/** `who`: the creature ({ c, e, b }) that fought (a boss fight's: forest.fought); else the one brought to the Forest now. */
function forestXp(s, stage, wins, now, who = null) {
    const b = who || buddyOf(s, awayUids(s));
    if (!b || !s.cards[b.c] || CARDS[s.cards[b.c].id].kind !== 'creature') return 0;
    const xp = boosted(farmXp(stage) * wins, 'study', boostOn(s, 'study', now) ? 1 : 0, treasurePct(s, 'xpPct'));
    let got = 0;
    for (const uid of [b.c, b.e, b.b]) if (uid && s.cards[uid]) { const took = gainFarmXp(s.cards[uid], xp); if (uid === b.c) got = took; }
    return got;
}

// ------------------------------------------------------------------ the event (js/game/event.js)

/**
 * The material an upgrade uses: one of that element (any material for 'any'; never a foraged one: those have a type), the one held the most
 * of (even: by name). An event's material (a Candy Cane) is kept for its recipes. @returns { id } or null
 */
export function upgradeMaterial(s, element, material = null) {
    if (material) return heldOf(s, material) >= 1 ? { id: material } : null;          // (an event's card: its event's own material: upgradeCost)
    const ids = Object.keys(s.stacks || {}).filter((id) => CARDS[id].kind === 'material' && CARDS[id].rarity === 'junk' && !CARDS[id].wild && (element === 'any' || CARDS[id].element === element));
    if (!ids.length) return null;
    // (the one held most; even: by name, so always the same)
    return { id: ids.sort((a, b) => heldOf(s, b) - heldOf(s, a) || (a < b ? -1 : 1))[0] };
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
/** A badge kept for good (js/game/sheet.js BADGES). */
const keepBadge = (s, id) => { if (!(s.badges || []).includes(id)) s.badges = [...(s.badges || []), id]; };
/** The badge an event gives the players who take part in it. */
const EVENT_BADGES = { 'winter-2026': 'first-winter' };

function eventRec(s, ev, now) {
    settleEvent(s, now);
    if (!s.event) s.event = { id: ev.id, flakes: 0, bought: {}, week: weekOf(now) };
    if (EVENT_BADGES[s.event.id]) keepBadge(s, EVENT_BADGES[s.event.id]);
    // (what was bought counts for one week: a new week, the shop's limits are whole again)
    if (s.event.week !== weekOf(now)) { s.event.week = weekOf(now); s.event.bought = {}; }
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

/** Refuses a casino move before the player's level opens the casino. */
/** Takes a bet's chips off the player, once it is whole, within the game's [least, most] and held. */
function stake(s, bet, range) {
    if (!betOk(bet, range)) throw new Error(`A bet is ${range[0]} to ${range[1]} chips.`);
    if (s.casino.chips < bet) throw new Error('You do not have that many chips.');
    s.casino.chips -= bet;
}

/** The end of a hand of Twenty-One: the dealer plays it out with `luck`, and the player is paid. */
function twentyOneEnd(s, ctx, luck) {
    const c = s.casino;
    const { bet, me, up, d } = c.bj;
    const dealer = dealerHand(up, luck);
    const mine = handTotal(me);
    const theirs = handTotal(dealer);
    const win = theirs > 21 || mine > theirs ? payOf(bet, T.casino.twentyOne.win) : mine === theirs ? bet : 0;
    c.chips += win;
    c.bj = null;
    casinoPaid(s, ctx.dateKey, 'twentyone', bet, win, d || ctx.dateKey);       // (on the day it was dealt: its bet is there)
    return { me, dealer, win, done: true };
}

/** How many of `item` a player sells at the Bazaar (`qty`): held, and from 1 to the most at once. */
function bazaarQty(s, item, qty) {
    bazaarItem(item);
    if (!qtyOk(qty)) throw new Error(`From 1 to ${T.trade.bazaar.most} at once.`);
    if (heldOf(s, item) < qty) throw new Error(`You have ${heldOf(s, item)} ${CARDS[item].name}.`);
    return qty;
}
/** `n` of a fish or material come to a save: onto its count and into the index (as cards caught or bought). */
const addStack = (s, id, n, now) => (n > 0 ? addCards(s, Array.from({ length: n }, () => ({ id })), now) : []);
/** How many of the Bazaar's cards (old orders held whole cards; new ones a count) that is. */
const countIn = (x) => (Number.isInteger(x?.count) ? x.count : Array.isArray(x?.cards) ? x.cards.length : 0);

function bazaarItem(item) {
    if (!isBazaar(item)) throw new Error('That is not traded at the Bazaar.');
}

function tradeOpen(s, op) {
    if (!isOpen(s, 'market')) throw new Error(`The Market opens at level ${unlockLevel('market')}.`);
    if (op.verified !== true) throw new Error('The Market is for players who have confirmed their email.');
}

/** What the Market keeps for a player from the post box (market_owed.what): a swap's things, a gift taken (nothing
 *  to give: only told), a heart, and what comes back of an offer taken back, declined or not answered in time. */
const SWAP_ROWS = new Set(['swap', 'gift', 'heart', 'swapBack', 'declined', 'expired']);
/** The post box's moves (gifts and swaps): at the Market's level, for players who confirmed their email. */
function swapOpen(s, op) {
    if (!isOpen(s, 'market')) throw new Error(`Gifts and swaps open at level ${unlockLevel('market')}.`);
    if (op.verified !== true) throw new Error('Gifts and swaps are for players who have confirmed their email.');
}
/** An offer's id, as a move names it. */
const swapId = (id) => {
    if (!Number.isSafeInteger(id) || id < 1) throw new Error('There is no such offer.');
    return id;
};

function casinoOpen(s) {
    if (!isOpen(s, 'casino')) throw new Error(`The casino opens at level ${unlockLevel('casino')}.`);
}

export function applyOp(save, op, ctx = {}) {
    checkOp(op);
    const shut = offFor(op, save);                  // (switched off for a while by the owner: js/data/features.js)
    if (shut) throw new Error(offWords(shut));
    const s = structuredClone(save);
    // (the Mountains' order board of the day kept as the player saw it, before the move: its orders and their gifts, which
    // nothing the move does (a level reached, a pickaxe made, what it gives) changes then: js/game/minework.js ordersDay)
    ordersDay(s, ctx.dateKey);
    setMoveNow(ctx.now);                            // (the pet's bonus counts if it is fed at the move's time: js/game/event.js)
    let result;
    try { result = run(s, op, ctx) || {}; } finally { setMoveNow(null); }
    // (a card the move took out of the save (fed, sold, dusted, given) leaves the loadouts it was in, too)
    if (Array.isArray(s.loadouts)) s.loadouts = s.loadouts.map((l) => (Array.isArray(l) ? l.filter((uid) => s.cards[uid]) : l));
    // (a move that left the coins not a number (NaN), endless or below none went wrong: nothing of it stands)
    if (!Number.isFinite(s.coins) || s.coins < 0) throw new Error('That move went wrong.');
    const earned = earnRewards(s);                  // (clothes earned by what the move did: js/game/rewards.js)
    const pets = earnPets(s);                       // (and the special pets: js/game/pets.js)
    // (Luck XP for a gamble, and the prizes of Luck levels reached: js/game/luck.js. The page sees them in the save.)
    earnLuck(save, s, op, result, ctx);
    bingoWeek(save, s, ctx.now);                    // (the town hall's bingo: a week's counts begin at its first move: js/game/bingo.js)
    folkDay(save, s, ctx.dateKey);                  // (the townsfolk's jobs: a day's counts begin at its first move: js/game/folk.js)
    const lift = earnLevelUps(save, s);             // (player XP for the levels of fishing, Mining and Luck reached: js/game/levelups.js)
    const track = earnTrack(s);                     // (the rewards of player levels reached, once each: T.player.track)
    const got = { ...(earned.length ? { earned } : {}), ...(pets.length ? { pets } : {}), ...(lift ? { lift } : {}), ...(track.length ? { track } : {}) };
    return { save: s, result: Object.keys(got).length ? { ...result, ...got } : result };
}

/** The names every plain object has ('constructor', 'toString', '__proto__'...): never an id in the game. One
 * sent as an id would find something (`T.fishing.rods.constructor` is a function) where nothing is. */
export const BUILT_IN = new Set(Object.getOwnPropertyNames(Object.prototype));
// the moves whose `cards` are a list of card ids (the merchant's are counts of a kind: { id: n })
const UID_LISTS = { feed: ['fodder'], startExpedition: ['cards'], setLoadout: ['cards'], magicDust: ['uids'], smithSmelt: ['uids'] };

/**
 * What any move's fields must be before it is looked at. A card id is text: one sent inside a list (['uid'])
 * still finds its card (a list as a key is its text), but slips past every "already used" check (a Set or
 * includes compares the list itself). And no field of the move is one of the names every object has.
 */
/**
 * The seed a move's dice are thrown with: the server's (`luck`, a number in [0, 1) it draws for packs, upgrades, the
 * grindstone, the furnace, crafts, shop buys, merchant trades, expedition loot and the Forest's tall grass: DICE in server/play.js) when it gave one, so a page cannot work out beforehand which try
 * fails or which pack is the good one; otherwise the save's own (the tests, a save played without a server).
 */
const diceSeed = (s, op) => {
    const x = Array.isArray(op.luck) ? op.luck[0] : null;
    return typeof x === 'number' && x >= 0 && x < 1 ? hashSeed(s.seed, 'dice', Math.floor(x * 2 ** 32)) : s.seed;
};

/** The fields that, when a move has them, name one thing by its id: text or nothing, never a list (['river'] finds
 * GIFT_SPOTS.river as a key, but not `scene === 'river'` nor a Set's has). */
const TEXT_KEYS = new Set(['scene', 'pack', 'recipe', 'item', 'pet', 'hat', 'tag', 'meal', 'bait', 'rod', 'dish', 'gem', 'drink', 'wood', 'find', 'card', 'water', 'kind', 'who']);

function checkOp(op) {
    if (!op || typeof op !== 'object') throw new Error('That move is not allowed.');
    for (const [key, v] of Object.entries(op)) {
        if (typeof v === 'string' && BUILT_IN.has(v)) throw new Error('That move is not allowed.');
        if ((key === 'uid' || key === 'target' || key === 'copy') && v != null && typeof v !== 'string') throw new Error('You do not have that card.');
        if (TEXT_KEYS.has(key) && v != null && typeof v !== 'string') throw new Error('That move is not allowed.');
    }
    for (const key of UID_LISTS[op.type] || []) {
        const list = op[key];
        if (list != null && !(Array.isArray(list) && list.every((uid) => typeof uid === 'string'))) throw new Error('You do not have that card.');
    }
}

function run(s, op, ctx) {
    switch (op.type) {
        case 'openPack': {
            if (!T.packs[op.pack]) throw new Error('There is no such pack.');
            if (!(s.packs[op.pack] > 0)) throw new Error('You have no pack of that kind.');
            s.packs[op.pack]--;
            const opened = openPack(op.pack, { seed: diceSeed(s, op), packNo: s.counters.pack++, serials: s.serials, given: op.serials || null, now: ctx.now, luck: luckPts(s, 'pack') });
            s.serials = opened.serials;
            if (opened.pack) s.packs[opened.pack] = (s.packs[opened.pack] || 0) + 1;     // (a Pack of Packs)
            if (opened.bonus) s.packs[opened.bonus] = (s.packs[opened.bonus] || 0) + 1;   // (a pack on top: the Epic Pack's)
            return { cards: addCards(s, opened.cards, ctx.now), ...(opened.pack ? { pack: opened.pack } : {}), ...(opened.bonus ? { bonus: opened.bonus } : {}), ...(opened.up ? { up: opened.up } : {}) };
        }
        case 'openAdvent': {
            const today = adventDay(ctx.dateKey);
            if (!today) throw new Error('The advent calendar is not open today.');
            if (!isOpen(s, 'advent')) throw new Error(`The advent calendar opens at level ${unlockLevel('advent')}.`);
            // (a door that was missed can still be opened on a later day; one of a day to come cannot)
            const day = op.day ?? today.day;
            if (!Number.isInteger(day) || day < 1 || day > T.advent.days) throw new Error('The calendar has no such door.');
            if (day > today.day) throw new Error('That door cannot be opened yet.');
            const opened = adventOpened(s, today.year);
            if (opened.includes(day)) throw new Error('You have opened that door.');
            const pack = adventPack(s.seed, adventDate(today.year, day));
            const got = s.advent.year === today.year ? s.advent.got : {};
            s.advent = { year: today.year, days: [...opened, day].sort((a, b) => a - b), got: { ...got, [day]: pack } };
            s.packs[pack] = (s.packs[pack] || 0) + 1;
            return { pack, day };
        }
        // The big present in front of the Christmas tree (js/game/present.js): Christmas Day to the 31st, once a year,
        // for every level: every pack the game has, T.present.each of each, to the chest.
        case 'openPresent': {
            const d = presentDay(ctx.dateKey);
            if (!d || !d.day) throw new Error(`The present opens on ${T.present.day} December.`);
            if (presentOpened(s, d.year)) throw new Error('You have opened this year\'s present.');
            const packs = Object.fromEntries(presentPacks());
            for (const [id, n] of Object.entries(packs)) s.packs[id] = (s.packs[id] || 0) + n;
            s.present = d.year;
            return { packs };
        }
        // A pack bought at the Shop (js/game/shop.js): from its level, up to its limit this week, the day's deal for less.
        case 'buyPack': {
            const pack = T.packs[op.pack];
            if (!pack || !SHOP_PACKS.includes(op.pack)) throw new Error('That pack is not for sale.');
            if (!shopOpen(s, op.pack)) throw new Error(`The Shop sells the ${pack.name} from level ${shopLevel(op.pack)}.`);
            if (shopLeft(s, op.pack, ctx.now) <= 0) throw new Error('You have bought all you may of that this week.');
            const price = shopPrice(s, op.pack, ctx.dateKey);
            if (s.coins < price) throw new Error(`You need ${price - s.coins} more coins.`);
            s.coins -= price;
            s.packs[op.pack] = (s.packs[op.pack] || 0) + 1;
            s.shop = shopAdd(s, op.pack, ctx.now);
            return { pack: op.pack, price, left: shopLeft(s, op.pack, ctx.now) };
        }
        case 'setSquad': {
            noBattle(s);
            const { slot, role, uid = null } = op;
            if (!Number.isInteger(slot) || !s.squad[slot] || !Object.hasOwn(KIND, role)) throw new Error('There is no such squad slot.');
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
            // (an event's recipe, hidden once its event is over, cannot be made then either)
            if (recipe.event && eventAt(ctx.now)?.season !== recipe.event) throw new Error('That recipe is for the event only.');
            const used = [];
            // (a locked card is kept: only the others are used)
            for (const [id, n] of Object.entries(recipe.needs)) {
                const have = isStack(id) ? heldOf(s, id) : Object.values(s.cards).filter((c) => c.id === id && !c.lock).length;
                if (have < n) throw new Error(`You need ${n === 1 ? 'a' : n} ${CARDS[id].name}${isStack(id) ? '' : ' (not locked)'} for that.`);
            }
            const coins = recipe.coins || 0;
            if (s.coins < coins) throw new Error(`You need ${coins - s.coins} more coins.`);
            s.coins -= coins;
            for (const [id, n] of Object.entries(recipe.needs)) {
                if (isStack(id)) { takeStack(s, id, n); used.push({ id, n }); continue; }
                const cards = Object.values(s.cards).filter((c) => c.id === id && !c.lock).sort((a, b) => a.at - b.at || a.n - b.n).slice(0, n);
                for (const card of cards) delete s.cards[uidOf(card)];
                used.push({ id, n, uids: cards.map(uidOf) });
            }
            const rng = makeRng(hashSeed(diceSeed(s, op), 'craft', s.counters.craft || 0));
            s.counters.craft = (s.counters.craft || 0) + 1;
            const giver = serialGiver(s.serials, op.serials || null);
            const made = mint(recipe.makes, rng, giver.next(countOf(recipe.makes)), ctx.now);
            s.serials = giver.counters;
            return { cards: addCards(s, [made], ctx.now), used };
        }
        // An equipment or blessing goes up one + at the Forge, or tries to: it costs coins and a material of
        // its element whatever comes of it; it works by upgradeChance (more with a Forge Charm, which is
        // used up); a try that fails costs what was paid, and the item keeps its +.
        case 'upgrade': {
            // (an equipment at the Forge, or at the blacksmith's anvil (`at` 'anvil'), where it is likelier; a blessing
            // at the Magic shop (`at` 'magic'), as likely as at the anvil)
            const at = op.at === 'anvil' || op.at === 'magic' ? op.at : 'forge';
            if (at === 'anvil' && !isOpen(s, 'smithy')) throw new Error(`The blacksmith opens at level ${unlockLevel('smithy')}.`);
            if (at === 'forge' && !isOpen(s, 'forge')) throw new Error(`The Forge opens at level ${unlockLevel('forge')}.`);
            if (at === 'magic' && !isOpen(s, 'magic')) throw new Error(`The Magic shop opens at level ${unlockLevel('magic')}.`);
            const card = s.cards[op.uid];
            if (!card) throw new Error('You do not have that card.');
            const blessing = CARDS[card.id].kind === 'blessing';
            if (blessing && at !== 'magic') throw new Error('Blessings are upgraded at the Magic shop.');
            if (!blessing && at === 'magic') throw new Error('The Magic shop upgrades blessings only.');
            const cost = upgradeCost(card);
            if (!cost) throw new Error(['equipment', 'blessing'].includes(CARDS[card.id].kind) ? 'It is at its highest already.' : 'Only equipment and blessings are upgraded.');
            if (s.coins < cost.coins) throw new Error(`You need ${cost.coins - s.coins} more coins.`);
            const mat = upgradeMaterial(s, cost.element, cost.material);
            if (!mat) throw new Error(cost.material ? `Not enough ${CARDS[cost.material].name}.` : cost.element === 'any' ? 'You need a material.' : `You need a material of ${T.elementNames[cost.element].toLowerCase()}.`);
            const charm = op.charm === true;
            if (charm && !heldOf(s, T.upgrade.charm)) throw new Error('You have no Forge Charm.');
            s.coins -= cost.coins;
            takeStack(s, mat.id);
            if (charm) takeStack(s, T.upgrade.charm);
            // (a Luck level's points on top: js/game/luck.js)
            const chance = Math.min(100, upgradeChance(cost.to, charm, at, CARDS[card.id].rarity) + luckPts(s, 'upgrade'));
            const rng = makeRng(hashSeed(diceSeed(s, op), 'upgrade', s.counters.upgrade));
            s.counters.upgrade += 1;
            const from = upgradeOf(card);
            const ok = rng.next() * 100 < chance;
            // at the anvil a try that works may go up two (T.upgrade.twoPct), never past the top
            const two = ok && at === 'anvil' && cost.to < T.upgrade.max && rng.next() * 100 < T.upgrade.twoPct;
            if (ok) card.u = cost.to + (two ? 1 : 0);
            return { ok, from, to: upgradeOf(card), chance, coins: cost.coins, material: mat.id, charm, at, ...(two ? { two: true } : {}) };
        }
        // ---- fishing at the Lake (js/game/fishing.js). A cast hooks something (the save keeps it till the
        // reel); the reel says how many of the needle's taps hit: all of them land it. Casts come
        // T.fishing.castMs apart at least. The rod that fishes by itself lands a catch every rod's autoMs,
        // counted from when it was turned on (fishAutoOn) or last landed one; fishing by hand and by itself
        // do not go together: a cast puts the rod's own wait back to its start, and while a cast waits to
        // be reeled in the rod catches nothing; turning the rod on lets a cast that is out go.
        // The rod owned and the bait chosen (one used up a cast) make rarer fish likelier.
        // At the River (`water` 'river', from fishing level T.fishing.river.mastery) a cast is the same, with the
        // River's fish and finds; a float `at` [x, y] in the fish run (js/game/fishing.js inRun) adds the run's.
        case 'fishCast': {
            const water = waterCheck(s, op.water);
            const F = T.fishing;
            if (ctx.now - s.fishing.lastCast < F.castMs) throw new Error('Wait a moment before casting again.');
            const bait = baitOf(s);
            if (bait && --s.fishing.bait[bait] <= 0) { delete s.fishing.bait[bait]; s.fishing.use = null; }
            const no = s.fishing.casts;
            const run = water === 'river' && inRun(s, op.at, ctx.now);
            const c = rollCatch(s.seed, no, masteryLevel(s.fishing.xp), false, rodOf(s).rare * (bait ? F.bait[bait].rare : 1) * pearl(s), (bait && F.bait[bait].big) || 1, { water, run, rod: s.fishing.rod, parts: s.river?.parts, night: nightLife(ctx.now) });
            s.fishing.casts = no + 1;
            s.fishing.lastCast = ctx.now;
            s.fishing.lastAuto = ctx.now;
            s.fishing.pending = { no, at: ctx.now, catch: c, water };      // (`water`: the reel is the Lake's or the River's: live switches)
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
            // its wait counted from the float thrown, when one is out (a bite left: the rod takes over that cast);
            // else from now (never from before a whole wait ago: no catch owed for a cast long gone)
            const out = s.fishing.pending?.at;
            s.fishing.lastAuto = out != null ? Math.min(ctx.now, Math.max(out, ctx.now - autoMsOf(s, ctx.now))) : ctx.now;
            s.fishing.pending = null;
            return { at: ctx.now + autoMsOf(s, ctx.now) };
        }
        case 'fishAuto': {
            waterCheck(s, s.fishing.autoWater);
            if (s.fishing.pending && ctx.now - s.fishing.pending.at <= T.fishing.maxReelMs) throw new Error('Reel in the cast first.');
            if (ctx.now - s.fishing.lastAuto < autoMsOf(s, ctx.now)) throw new Error('The rod is still waiting for a bite.');
            const no = s.fishing.casts;
            const c = autoCatch(s, ctx.now);
            s.fishing.casts = no + 1;
            s.fishing.lastAuto = ctx.now;
            return { ...landCatch(s, c, { auto: true, given: op.serials || null, now: ctx.now, cast: no, day: ctx.dateKey, times: xpTimes(s, null, ctx.now) }), auto: true };
        }
        // The fishing shop: a better rod (the mastery it needs, its price; never a worse one than owned),
        // bait (`n` of a kind), and which bait the next casts use (null: none).
        case 'buyRod': {
            if (op.water != null) waterCheck(s, op.water);             // (at the River's mill: only once the River is open)
            const rod = T.fishing.rods[op.rod];
            if (!rod || !isOpen(s, 'lake')) throw new Error('There is no such rod.');
            if (rod.built) throw new Error(`The ${rod.name} is not sold: it is built at the River's mill.`);
            if (ROD_IDS.indexOf(op.rod) <= ROD_IDS.indexOf(rodOf(s).id)) throw new Error('You have that rod or a better one.');
            if (masteryLevel(s.fishing.xp) < rod.mastery) throw new Error(`${rod.name}: fishing level ${rod.mastery} first.`);
            if (s.coins < rod.price) throw new Error(`You need ${rod.price - s.coins} more coins.`);
            s.coins -= rod.price;
            s.fishing.rod = op.rod;
            return { rod: op.rod, coins: rod.price };
        }
        case 'buyBait': {
            if (op.water != null) waterCheck(s, op.water);
            const bait = Object.hasOwn(T.fishing.bait, op.bait) ? T.fishing.bait[op.bait] : null;
            const n = op.n ?? 1;
            if (!bait || !isOpen(s, 'lake') || bait.sold === false) throw new Error('There is no such bait.');
            if (!Number.isInteger(n) || n < 1 || n > 100) throw new Error('That is not a number of bait.');
            if (!baitOpen(s, op.bait)) throw new Error(`${bait.name} is sold from fishing level ${bait.mastery}.`);
            if (s.coins < bait.price * n) throw new Error(`You need ${bait.price * n - s.coins} more coins.`);
            s.coins -= bait.price * n;
            s.fishing.bait[op.bait] = (s.fishing.bait[op.bait] || 0) + n;
            if (!baitOf(s)) s.fishing.use = op.bait;            // (bought with none chosen: it is used from now on)
            return { bait: op.bait, n, coins: bait.price * n };
        }
        // (made by the server only, at a day's change, for a player among the first three (`place`) on a tab of
        // the fishing leaderboard)
        case 'boardPrize': {
            const place = op.place || 1;
            const key = `${op.day}/${op.board}`;
            if (!T.fishing.board.prizes[place - 1] || !['best', 'most', 'mastery'].includes(op.board)) throw new Error('There is no such leaderboard.');
            const prize = prizeFor('daily', `fishing.${op.board}`, String(op.day || ''), place, ofPlayers(op.of), T.fishing.board.prizes[place - 1]);
            if (s.fishing.won.includes(key)) return { board: op.board, again: true };     // (paid already)
            s.fishing.won = [...s.fishing.won, key].slice(-PRIZES_KEPT);
            if (place === 1) s.fishing.first = true;               // (kept for good: the badge, js/game/sheet.js)
            // (the prize waits in the letter until it is claimed in the mailbox)
            s.letters = keepLetters([...(s.letters || []), { at: ctx.now, kind: 'boardWon', board: op.board, day: String(op.day || ''), place, packs: prize.packs || {}, coins: prize.coins || 0, read: false, held: true }]);
            return { board: op.board, place, ...prize };
        }
        // (made by the server only, when a week starts, for a player among the first three (`place`) of the Deep's
        // week before (`week`): its prize, by letter, and the badges)
        case 'deepPrize': {
            const week = String(op.week || '');
            if (!T.deep.prizes[op.place - 1] || !/^\d{4}-\d{2}-\d{2}$/.test(week)) throw new Error('There is no such prize.');
            const prize = prizeFor('weekly', 'deep', week, op.place, ofPlayers(op.of), T.deep.prizes[op.place - 1]);
            if (s.deep.won.includes(week)) return { week, again: true };     // (paid already)
            s.deep = { ...s.deep, won: [...s.deep.won, week].slice(-PRIZES_KEPT), podium: true, first: s.deep.first || op.place === 1 };
            s.letters = keepLetters([...(s.letters || []), { at: ctx.now, kind: 'deepWon', week, place: op.place, packs: prize.packs || {}, dust: prize.dust || 0, coins: 0, read: false, held: true }]);
            return { week, place: op.place, ...prize };
        }
        // A place on a tab of the casino's leaderboard when the day changed (`place` 1..3): its prize, by letter.
        case 'casinoPrize': {
            const key = `${op.day}/${op.board}`;
            if (!T.casino.board.prizes[op.place - 1] || !['win', 'net', 'bet'].includes(op.board)) throw new Error('There is no such leaderboard.');
            const prize = prizeFor('daily', `casino.${op.board}`, String(op.day || ''), op.place, ofPlayers(op.of), T.casino.board.prizes[op.place - 1]);
            if (s.casino.won.includes(key)) return { board: op.board, again: true };     // (paid already)
            s.casino.won = [...s.casino.won, key].slice(-PRIZES_KEPT);
            if (op.place === 1) s.casino.first = true;             // (kept for good: the badge, js/game/sheet.js)
            s.letters = keepLetters([...(s.letters || []), { at: ctx.now, kind: 'casinoWon', board: op.board, day: String(op.day || ''), place: op.place, packs: prize.packs || {}, chips: prize.chips || 0, coins: 0, read: false, held: true }]);
            return { board: op.board, place: op.place, ...prize };
        }
        // (made by the server only, at a day's change, for a player among the first three (`place`) on a tab of the mine's
        // leaderboard, the blocks or the Mining XP, of the day before: its prize, by letter)
        case 'minePrize': {
            const key = `${op.day}/${op.board}`;
            if (!T.mining.board.prizes[op.place - 1] || !['blocks', 'level'].includes(op.board)) throw new Error('There is no such leaderboard.');
            const prize = prizeFor('daily', `mine.${op.board}`, String(op.day || ''), op.place, ofPlayers(op.of), T.mining.board.prizes[op.place - 1]);
            if (s.mining.won.includes(key)) return { board: op.board, again: true };     // (paid already)
            s.mining.won = [...s.mining.won, key].slice(-PRIZES_KEPT);
            s.letters = keepLetters([...(s.letters || []), { at: ctx.now, kind: 'mineWon', board: op.board, day: String(op.day || ''), place: op.place, packs: prize.packs || {}, coins: prize.coins || 0, read: false, held: true }]);
            return { board: op.board, place: op.place, ...prize };
        }
        // ---- the Market (js/game/trade.js). Each move is first only checked (asked without the server's part);
        // the server then does what touches others, and the move is made with what it says.
        //
        // The Auction House. Putting a card up (`uid`): for `price` to buy it now, or (`auction`) with `price` the
        // starting bid, for `hours`. The server gives the listing (`listing` { id, ends }) once it is kept.
        case 'tradeList': {
            tradeOpen(s, op);
            const why = cantList(s, op.uid, new Set(teamUids(s)), ctx.now);
            if (why) throw new Error(why);
            const card = s.cards[op.uid];
            if (!askOk(op.price)) throw new Error(`A price is a whole number of coins, from ${T.trade.least} to ${T.trade.top.toLocaleString('en')}.`);
            if (op.auction && !hoursOk(op.hours)) throw new Error(`An auction lasts ${T.trade.auction.hours.join(', ')} hours.`);
            if (!op.listing) return { card, price: op.price, check: true };
            delete s.cards[op.uid];
            s.trade.open = [...s.trade.open, { id: op.listing.id, card, price: op.price, ends: op.listing.ends, ...(op.auction ? { auction: true } : {}) }];
            return { id: op.listing.id, price: op.price, ends: op.listing.ends };
        }
        // Taking a card back (`id`): the server says it was still up, with no bid on it (`back`).
        case 'tradeCancel': {
            const l = s.trade.open.find((x) => x.id === op.id);
            if (!l) throw new Error('That card is not up at the Market.');
            if (!op.back) return { check: true };
            s.trade.open = s.trade.open.filter((x) => x !== l);
            s.cards[uidOf(l.card)] = l.card;
            return { id: l.id, uid: uidOf(l.card) };
        }
        // Buying a card now (`id`): the server gives the listing it marked bought (`listing` { id, card, price });
        // asked without one, the move is only checked against `price`.
        case 'tradeBuy': {
            tradeOpen(s, op);
            const l = op.listing;
            const price = l ? l.price : op.price;
            if (!Number.isSafeInteger(price) || price < 1) throw new Error('There is no such card at the Market.');
            if (s.coins < price) throw new Error(`That costs ${price} coins.`);
            if (!l) return { check: true };
            if (s.cards[uidOf(l.card)]) throw new Error('That card number is already in your collection.');
            s.coins -= price;
            const [got] = addCards(s, [arrived(l.card, ctx.now)], ctx.now);        // (a Giant's relic: held a while, js/game/giantrelics.js)
            return { uid: got.uid, isNew: got.isNew, price };
        }
        // A bid of `amount` in an auction (`id`): the coins are held from now (`bid`: the server took it). An
        // outbid player gets them back; the winner gets the card when the auction is over (marketGot).
        case 'tradeBid': {
            tradeOpen(s, op);
            if ((s.trade.dead || []).includes(op.id)) throw new Error('Your old game had a part in that auction. Bid on another card.');
            if (!priceOk(op.amount)) throw new Error('A bid is a whole number of coins.');
            if (s.coins < op.amount) throw new Error(`You have ${s.coins} coins: not enough for a bid of ${op.amount}.`);
            if (!op.bid) return { check: true };
            s.coins -= op.amount;
            return { id: op.id, amount: op.amount, ends: op.bid.ends };
        }
        // The Bazaar. Selling now: `qty` of `item` (a fish or material) to the best buy orders, none for less than
        // `least` each. The server gives what each went for (`fills`: [price]); the rest stay.
        case 'bazaarSell': {
            tradeOpen(s, op);
            const qty = bazaarQty(s, op.item, op.qty);
            if (!priceOk(op.least)) throw new Error('A price is a whole number of coins.');
            if (!op.fills) return { check: true, n: qty };
            const sold = Math.min(qty, op.fills.length);
            takeStack(s, op.item, sold);
            const coins = op.fills.reduce((a, b) => a + afterFee(b), 0);     // (the Market's fee off each piece: T.trade.fee)
            s.coins += coins;
            return { sold, coins };
        }
        // Buying now: up to `qty` of `item` from the cheapest sell offers, none for more than `most` each. The
        // server gives how many and what they cost (`got` { count, spent }).
        case 'bazaarBuy': {
            tradeOpen(s, op);
            bazaarItem(op.item);
            if (!qtyOk(op.qty)) throw new Error(`From 1 to ${T.trade.bazaar.most} at once.`);
            if (!priceOk(op.most)) throw new Error('A price is a whole number of coins.');
            if (s.coins < 1) throw new Error('You have no coins.');
            if (!op.got) return { check: true };
            if (op.got.spent > s.coins) throw new Error('Not enough coins.');
            s.coins -= op.got.spent;
            const n = countIn(op.got);
            addStack(s, op.item, n, ctx.now);
            return { bought: n, spent: op.got.spent };
        }
        // An order that waits: `side` buy or sell, `qty` of `item` at `price` each (a buy's coins are held, a
        // sell's fish or materials). It first meets the other side where prices cross; the server gives the order
        // kept (`placed` { id, fills: [{ price }], left }). A buy filled for less than its price gets the difference
        // back at once.
        case 'bazaarOrder': {
            tradeOpen(s, op);
            bazaarItem(op.item);
            if (!askOk(op.price)) throw new Error(`A price is a whole number of coins, from ${T.trade.least} to ${T.trade.top.toLocaleString('en')}.`);
            if (op.side === 'buy') {
                if (!qtyOk(op.qty)) throw new Error(`From 1 to ${T.trade.bazaar.most} at once.`);
                if (s.coins < op.price * op.qty) throw new Error(`That needs ${op.price * op.qty} coins.`);
                if (!op.placed) return { check: true };
                const fills = op.placed.fills;
                s.coins -= fills.reduce((a, f) => a + f.price, 0) + op.price * op.placed.left;
                addStack(s, op.item, fills.length, ctx.now);
                return { id: op.placed.id, filled: fills.length, left: op.placed.left };
            }
            if (op.side !== 'sell') throw new Error('An order buys or sells.');
            const qty = bazaarQty(s, op.item, op.qty);
            if (!op.placed) return { check: true, n: qty };
            takeStack(s, op.item, qty);
            const coins = op.placed.fills.reduce((a, f) => a + afterFee(f.price), 0);   // (the Market's fee off each piece)
            s.coins += coins;
            return { id: op.placed.id, filled: op.placed.fills.length, left: op.placed.left, coins };
        }
        // Cancelling an order (`id`): what it still held comes back (`back` { coins, item, count }; an order from
        // before counts held whole cards: `cards`).
        case 'bazaarCancel': {
            tradeOpen(s, op);
            if (!op.back) return { check: true };
            s.coins += op.back.coins || 0;
            const item = op.back.item || op.back.cards?.[0]?.id;
            const n = isStack(item) ? countIn(op.back) : 0;
            if (n) s.stacks[item] = heldOf(s, item) + n;
            return { coins: op.back.coins || 0, cards: n };
        }
        // ---- the post box (js/game/trade.js): gifts and swaps with a friend. Each move is first only checked; the
        // server then does its part (server/play.js), and the move is made with what it says.
        //
        // An offer to a friend (`to`: their handle; the server finds them): `give`, what the player lays down (it leaves
        // the save at once, held by the server), and `ask`, what of the friend's they would like (nothing: a gift).
        // The server gives the offer it keeps (`placed` { id }).
        case 'swapOffer': {
            swapOpen(s, op);
            const give = swapSide(op.give);
            const ask = swapSide(op.ask);
            if (swapEmpty(give)) throw new Error('Lay down something to give.');
            if (typeof op.to !== 'string' || !op.to) throw new Error('Pick a friend first.');
            const why = cantSwap(s, give, new Set(teamUids(s)), ctx.now);
            if (why) throw new Error(why);
            const cards = give.cards.map((uid) => s.cards[uid]);
            if (!op.placed) return { check: true, give: { cards, stacks: give.stacks }, ask, gift: swapEmpty(ask) };
            const id = swapId(op.placed.id);
            for (const uid of give.cards) delete s.cards[uid];
            for (const [item, n] of Object.entries(give.stacks)) takeStack(s, item, n);
            const w = swapIn(s);
            w.sent = [...w.sent.filter((x) => x !== id), id].slice(-T.swap.keep);
            return { id, gift: swapEmpty(ask), n: swapCount(give) };
        }
        // Accepting an offer a friend sent (`id`). The server gives it (`offer` { id, give: { cards: [card], stacks },
        // ask: { cards: [card], stacks } }) and, once it took it for this player, `settled` { heart }: the friend's
        // things come in, and what they asked for goes (to them, by the server). A heart: the first gift of the day
        // between the two.
        case 'swapAccept': {
            swapOpen(s, op);
            const o = op.offer;
            if (!o || typeof o !== 'object' || swapId(o.id) !== op.id) throw new Error('There is no such offer.');
            const w = swapIn(s);
            if (w.took.includes(o.id)) throw new Error('You took that offer already.');
            const asked = (Array.isArray(o.ask?.cards) ? o.ask.cards : []).filter((c) => c && CARDS[c.id]);
            const ask = swapSide({ cards: asked.map(uidOf), stacks: o.ask?.stacks || {} });
            const why = cantSwap(s, ask, new Set(teamUids(s)), ctx.now);
            if (why) throw new Error(why === 'You do not have that card.' ? 'You no longer have a card it asks for.' : why);
            const gave = (Array.isArray(o.give?.cards) ? o.give.cards : []).filter((c) => c && CARDS[c.id] && !isStack(c.id) && Number.isSafeInteger(c.n));
            const stacks = swapSide({ stacks: o.give?.stacks || {} }).stacks;
            if (gave.some((c) => s.cards[uidOf(c)])) throw new Error('That card number is already in your collection.');
            // (checked: what would go, as it is now: the server keeps it with the offer, for the friend)
            if (!op.settled) return { check: true, ask: { cards: ask.cards.map((uid) => s.cards[uid]), stacks: ask.stacks } };
            for (const uid of ask.cards) delete s.cards[uid];
            for (const [item, n] of Object.entries(ask.stacks)) takeStack(s, item, n);
            const got = addCards(s, gave.map((c) => arrived(structuredClone(c), ctx.now)), ctx.now);
            for (const [item, n] of Object.entries(stacks)) addStack(s, item, n, ctx.now);
            w.took = [...w.took.filter((x) => x !== o.id), o.id].slice(-T.swap.keep);
            if (op.settled.heart) w.hearts++;
            return { id: o.id, cards: got.map((c) => c.uid), stacks, gave: swapCount(ask), heart: !!op.settled.heart };
        }
        // Taking back an offer sent (`id`), or declining one that came: the server marks it (`done`), and what it held
        // goes back to its sender (the Market's way: marketGot).
        case 'swapCancel':
        case 'swapDecline': {
            swapId(op.id);
            return op.done ? { id: op.id } : { check: true };
        }
        // What the Market kept for this player while they were away (never a move of the page's): `rows`
        // [{ id, coins, cards, what, item, n, count, listing, back }]: coins for what sold, cards bought or won or
        // come back, coins of a bid outdone. All of it at once, each row once (its id kept), with one letter.
        case 'marketGot': {
            const seen = new Set(s.trade.got);
            const dead = new Set(s.trade.dead || []);
            // (what a game started over left at the Market is gone with it: marked given, nothing paid)
            // (a bid's rows, outbid or won, by the listing bid on: `bidOf`)
            const deadRow = (r) => { const of = r.listing || r.bidOf; return !!of && dead.has(of); };
            const gone = (op.rows || []).filter((r) => !seen.has(r.id) && deadRow(r));
            if (gone.length) s.trade.got = [...s.trade.got, ...gone.map((r) => r.id)].slice(-T.trade.keepGot);
            const rows = (op.rows || []).filter((r) => !seen.has(r.id) && !deadRow(r));
            if (!rows.length) return { again: true };
            const lines = [];
            const swaps = [];                    // (the post box's: a letter of their own)
            let coins = 0;
            for (const r of rows) {
                if (r.listing) s.trade.open = s.trade.open.filter((x) => x.id !== r.listing);
                coins += r.coins || 0;
                // (fish and materials onto their counts: an old row's cards counted by design, a new one's `count` of `item`;
                // the post box's give a count with each: { id, count })
                const all = (r.cards || []).filter((c) => c && CARDS[c.id]);
                const cards = all.filter((c) => !isStack(c.id) && !s.cards[uidOf(c)]);
                const stacked = all.filter((c) => isStack(c.id)).flatMap((c) => Array(Number.isSafeInteger(c.count) && c.count > 1 ? Math.min(c.count, T.swap.stackMost) : 1).fill(c.id));
                if (r.what === 'heart') swapIn(s).hearts++;
                if (SWAP_ROWS.has(r.what)) {
                    if (r.back) for (const c of cards) s.cards[uidOf(c)] = c;
                    else addCards(s, cards.map((c) => arrived(c, ctx.now)), ctx.now);           // (from a friend: a Giant's relic held a while)
                    if (r.back) for (const id of stacked) s.stacks[id] = heldOf(s, id) + 1;
                    else addCards(s, stacked.map((id) => ({ id })), ctx.now);
                    const got = {};
                    for (const c of all) got[c.id] = (got[c.id] || 0) + (isStack(c.id) ? Math.min(Math.max(1, c.count | 0), T.swap.stackMost) : 1);
                    if (r.what !== 'swapBack') swaps.push({ what: r.what, got: Object.entries(got).slice(0, 20) });     // (one taken back: it came back at once, no news)
                    continue;
                }
                if (!all.length && r.what === 'bzBought' && isStack(r.item)) stacked.push(...Array(Math.min(countIn(r), 1e6)).fill(r.item));
                if (r.back) for (const c of cards) s.cards[uidOf(c)] = c;
                else addCards(s, cards.map((c) => arrived(c, ctx.now)), ctx.now);               // (bought or won: the same)
                if (r.back) for (const id of stacked) s.stacks[id] = heldOf(s, id) + 1;
                else addCards(s, stacked.map((id) => ({ id })), ctx.now);
                // (alike lines together: pebbles sold in three trades are one line)
                const line = { what: r.what, item: r.item, n: r.n ?? null, count: r.count || cards.length + stacked.length || 1, coins: r.coins || 0 };
                const same = line.n === null && lines.find((x) => x.n === null && x.what === line.what && x.item === line.item);
                if (same) { same.count += line.count; same.coins += line.coins; } else lines.push(line);
            }
            s.coins += coins;
            s.trade.got = [...s.trade.got, ...rows.map((r) => r.id)].slice(-T.trade.keepGot);
            if (lines.length) s.letters = keepLetters([...(s.letters || []), { at: ctx.now, kind: 'market', lines: lines.slice(0, 40), more: Math.max(0, lines.length - 40), coins, read: false }]);
            if (swaps.length) s.letters = keepLetters([...(s.letters || []), { at: ctx.now, kind: 'swap', lines: swaps.slice(0, 20), more: Math.max(0, swaps.length - 20), read: false }]);
            return { rows: rows.length, coins };
        }
        // ---- the River (js/game/river.js)
        // A rod of the mill's workshop (T.fishing.rods, `built`; `rod`, the Leaping Salmon Rod when it says none: a page from
        // before there were more): one of each of its parts, the rod it is made of (used up: it was the one in hand, the new
        // one is now), its fish and cards, and its price in coins (js/game/river.js rodBuild).
        case 'buildRod': {
            if (!riverOpen(s)) throw new Error(`The River opens at fishing level ${T.fishing.river.mastery}.`);
            const id = op.rod ?? 'leaping';
            const b = typeof id === 'string' ? rodBuild(s, id) : null;
            if (!b) throw new Error('There is no such rod.');
            const rod = b.rod;
            if (b.why === 'owned') throw new Error(rodOf(s).id === id ? `You have the ${rod.name}.` : `You have a better rod than the ${rod.name}.`);
            if (b.why === 'level') throw new Error(`${rod.name}: fishing level ${rod.mastery} first.`);
            if (b.why === 'from') throw new Error(`The ${rod.name} is made of the ${T.fishing.rods[rod.from].name}: build that first.`);
            if (b.why === 'parts') throw new Error(`Still missing: ${b.missing.join(', ')} (fishing spots give them).`);
            if (b.why === 'fish') throw new Error(`You need ${b.fish.need} ${RARITY[b.fish.rarity].name} fish for that.`);
            if (b.why === 'needs') { const x = b.needs.find((y) => !y.ok); throw new Error(`You need ${x.need} ${CARDS[x.id].name} for that.`); }
            if (b.why === 'coins') throw new Error(`You need ${rod.price - s.coins} more coins.`);
            s.coins -= rod.price;
            for (const { k } of b.parts) if (--s.river.parts[k] <= 0) delete s.river.parts[k];
            takeUse(s, b.use);
            s.fishing.rod = id;
            return { rod: id, coins: rod.price, ...(rod.from ? { from: rod.from } : {}), used: b.use };
        }
        // The otters' rod (one for whichever otter works): a rod of the shop, at its price, a better one than theirs.
        case 'buyOtterRod': {
            if (!riverOpen(s)) throw new Error(`The River opens at fishing level ${T.fishing.river.mastery}.`);
            const rod = Object.hasOwn(T.fishing.rods, op.rod) ? T.fishing.rods[op.rod] : null;
            if (!rod || rod.built) throw new Error('There is no such rod.');
            if (s.river.otterRod && ROD_IDS.indexOf(op.rod) <= ROD_IDS.indexOf(s.river.otterRod)) throw new Error('The otters have that rod or a better one.');
            if (masteryLevel(s.fishing.xp) < rod.mastery) throw new Error(`${rod.name}: fishing level ${rod.mastery} first.`);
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
        // The basket by the otters' house emptied: what the otter caught (cards, packs), no fishing XP; full, it starts again now.
        case 'otterBasket': {
            const o = workingOtter(s);
            if (!o) throw new Error('No otter is at work.');
            const b = basketOf(s, ctx.now);
            const got = basketCatches(s, ctx.now);
            if (!got.length) throw new Error('The basket is empty.');
            const cards = mintIds(s, got.filter((c) => c.kind === 'card').map((c) => c.id), op.serials || null, ['otter-mint', s.river.made], ctx.now);
            const packs = {};
            for (const c of got) if (c.kind === 'pack') { s.packs[c.pack] = (s.packs[c.pack] || 0) + 1; packs[c.pack] = (packs[c.pack] || 0) + 1; }
            for (const c of got) if (c.kind === 'card') countCaught(s, c.id);
            const sets = got.filter((c) => c.kind === 'card').map((c) => fishSet(s, c.id)).filter(Boolean);
            s.river.made += got.length;
            s.river.work.since = b.full ? ctx.now : o.since + got.length * o.every;
            return { n: got.length, cards, packs, sets };
        }
        // A message in a bottle, caught as it drifts by (one every T.fishing.river.bottle.everyMs at most).
        case 'riverBottle': {
            if (!riverOpen(s)) throw new Error(`The River opens at fishing level ${T.fishing.river.mastery}.`);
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
            if (!riverOpen(s)) throw new Error(`The River opens at fishing level ${T.fishing.river.mastery}.`);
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
        // The old fisher's hut: the day's three fish brought, for coins, a River find and fishing XP (once a day).
        // The old fisher's request taken on for the day (a quest: shown on the screen till it is brought, then when to come back).
        // The old fisher's board (js/game/river.js fisherBoard; B37): three orders a day. A bring order is given from the
        // bag at once; a catch order is taken on first (its fish counted as they are caught: landCatch), then given. Each
        // pays coins, fishing XP, the player's XP and now and then a pack. One drawn again: the first a day free, then
        // T.fishing.river.board.reroll coins. `id`: the order's key, as the page saw it (a new day's board: refused).
        case 'hutTake':
        case 'hutGive':
        case 'hutReroll': {
            if (!riverOpen(s)) throw new Error(`The River opens at fishing level ${T.fishing.river.mastery}.`);
            const b = fisherBoard(s, ctx.dateKey);
            const o = Number.isInteger(op.slot) ? fisherOrders(s, ctx.dateKey)[op.slot] : null;
            if (!o?.key) throw new Error('There is no such order.');
            if (op.id !== undefined && op.id !== o.key) throw new Error('The orders have changed. Look at the board again.');
            if (o.done) throw new Error('The old fisher has that one already.');
            if (op.type === 'hutReroll') {
                const cost = fisherRerollCost(s, ctx.dateKey);
                if (s.coins < cost) throw new Error(`You need ${cost - s.coins} more coins.`);
                s.coins -= cost;
                s.river.board = fisherRerolled(s, ctx.dateKey, op.slot);
                return { slot: op.slot, id: s.river.board.keys[op.slot], coins: cost };
            }
            const [fish] = Object.keys(o.needs);
            if (op.type === 'hutTake') {
                if (o.type !== 'catch') throw new Error('That one is given from your bag: nothing to take on.');
                if (o.taken) throw new Error('You have taken that one on already.');
                s.river.board = { ...b, taken: b.taken.map((x, k) => x || k === op.slot) };
                return { slot: op.slot, id: o.key };
            }
            if (!fisherReady(s, o)) {
                if (o.type === 'catch') throw new Error(o.taken ? `Catch ${catchNeed(o) - o.got} more ${CARDS[fish].name}.` : 'Take that one on first, then catch them.');
                throw new Error(`The old fisher wants ${Object.entries(o.needs).map(([id, n]) => `${n} ${CARDS[id].name}`).join(' and ')}.`);
            }
            if (o.type === 'bring') for (const [id, n] of Object.entries(o.needs)) takeStack(s, id, n);
            s.river.board = { ...b, done: b.done.map((x, k) => x || k === op.slot) };
            s.coins += o.coins;
            if (o.pack) s.packs[o.pack] = (s.packs[o.pack] || 0) + 1;
            const ids = trackIds(s, o.xp);
            const m = gainMastery(s, o.xp, ctx.dateKey);
            const player = gainPlayerXp(s, orderPlayerXp(s));          // (player XP too: B37, js/game/levelups.js)
            const cards = mintIds(s, ids, op.serials || null, ['hut-mint', ctx.dateKey, op.slot, b.rolls[op.slot]], ctx.now);
            return { slot: op.slot, id: o.key, coins: o.coins, pack: o.pack, cards, player, ...m };
        }
        // The beaver dam, tapped (every T.fishing.river.dam.everyMs): a Willow Twig, or a Beaver Tooth.
        case 'damTap': {
            if (!riverOpen(s)) throw new Error(`The River opens at fishing level ${T.fishing.river.mastery}.`);
            if (ctx.now < damNext(s)) throw new Error('The beavers are busy. Come back a little later.');
            const id = damFind(s.seed, s.river.dams);
            const cards = mintIds(s, [id], op.serials || null, ['dam-mint', s.river.dams], ctx.now);
            s.river.dams += 1;
            s.river.damAt = ctx.now;
            return { cards };
        }
        // The drying shed (T.fishing.river.shed): `n` lots of a wood dried at once into the next wood up, once the
        // shed has been upgraded far enough for it.
        case 'dry': {
            if (!riverOpen(s)) throw new Error(`The River opens at fishing level ${T.fishing.river.mastery}.`);
            const S = T.fishing.river.shed;
            const d = Object.hasOwn(S.dry, op.wood) ? S.dry[op.wood] : null;
            if (!d) throw new Error('That does not dry into anything.');
            if (!shedKnows(s, op.wood)) throw new Error('The shed needs an upgrade for that.');
            const n = op.n ?? 1;
            if (!Number.isInteger(n) || n < 1 || n > S.most) throw new Error(`From 1 to ${S.most} at one go.`);
            const u = shedUse(s, op.wood, n);
            if (!u.ok) throw new Error(`It takes ${u.need} ${CARDS[shedFrom(op.wood)].name}.`);
            takeUse(s, u.use);
            const cards = mintIds(s, Array(n).fill(d.to), op.serials || null, ['shed-mint', s.river.dried], ctx.now);
            s.river.dried += n;
            return { cards };
        }
        // An upgrade of the drying shed, for its cards (T.fishing.river.shed.ups): the next woods dry there.
        case 'rackAdd': {
            if (!riverOpen(s)) throw new Error(`The River opens at fishing level ${T.fishing.river.mastery}.`);
            const nx = rackNext(s);
            if (!nx) throw new Error('The shed is upgraded all the way.');
            if (!nx.ok) throw new Error(`The upgrade takes ${nx.needs.map((x) => `${x.need} ${CARDS[x.id].name}`).join(', ')}.`);
            takeUse(s, nx.use);
            s.river.rackUp += 1;
            return { up: s.river.rackUp };
        }
        // What was left on a rack when drying stopped taking time (0.47.51): taken off, dry.
        case 'shedTake': {
            if (!riverOpen(s)) throw new Error(`The River opens at fishing level ${T.fishing.river.mastery}.`);
            const r = Number.isInteger(op.rack) ? s.river.shed[op.rack] : null;
            if (!r) throw new Error('Nothing is drying there.');
            const cards = mintIds(s, [T.fishing.river.shed.dry[r.wood].to], op.serials || null, ['shed-mint', s.river.dried], ctx.now);
            s.river.shed.splice(op.rack, 1);
            s.river.dried += 1;
            return { cards };
        }
        // Cooking `n` of a dish at the campfire (T.fishing.river.cook) at once: River fish and other cards in, the
        // dishes among the things to use (T.items); once the campfire has been upgraded far enough for it.
        case 'cook': {
            if (!riverOpen(s)) throw new Error(`The River opens at fishing level ${T.fishing.river.mastery}.`);
            if (!Object.hasOwn(T.fishing.river.cook, op.dish)) throw new Error('There is no such dish.');
            if (!cookKnows(s, op.dish)) throw new Error('The campfire needs an upgrade for that.');
            const n = op.n ?? 1;
            if (!Number.isInteger(n) || n < 1 || n > T.fishing.river.cookMost) throw new Error(`From 1 to ${T.fishing.river.cookMost} at one go.`);
            const st = cookState(s, op.dish, n);
            if (!st.ok) throw new Error(`${T.items[op.dish].name} needs ${st.fish.need} ${st.fish.rarity} River fish${st.needs.map((x) => `, ${x.need} ${CARDS[x.id].name}`).join('')}.`);
            takeUse(s, st.use);
            s.items[op.dish] = (s.items[op.dish] || 0) + n;
            return { dish: op.dish, n, used: Object.values(st.use).reduce((a, k) => a + k, 0) };
        }
        // An upgrade of the campfire, for its cards (T.fishing.river.cookUps): the next dishes are cooked there.
        case 'panAdd': {
            if (!riverOpen(s)) throw new Error(`The River opens at fishing level ${T.fishing.river.mastery}.`);
            const nx = panNext(s);
            if (!nx) throw new Error('The campfire is upgraded all the way.');
            if (!nx.ok) throw new Error(`The upgrade takes ${nx.needs.map((x) => `${x.need} ${CARDS[x.id].name}`).join(', ')}.`);
            takeUse(s, nx.use);
            s.river.panUp += 1;
            return { up: s.river.panUp };
        }
        // What was left on a pan when cooking stopped taking time (0.47.51): taken off, ready.
        case 'cookTake': {
            if (!riverOpen(s)) throw new Error(`The River opens at fishing level ${T.fishing.river.mastery}.`);
            const p = Number.isInteger(op.pan) ? s.river.pans[op.pan] : null;
            if (!p) throw new Error('Nothing is cooking there.');
            s.items[p.dish] = (s.items[p.dish] || 0) + 1;
            s.river.pans.splice(op.pan, 1);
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
            const ids = Object.keys(s.stacks).filter((id) => CARDS[id].kind === 'fish' && (op.id == null || id === op.id));
            if (!ids.length) throw new Error('You have no fish to sell.');
            let coins = 0, n = 0;
            for (const id of ids) { const k = heldOf(s, id); coins += CARDS[id].price * k; n += k; takeStack(s, id, k); }
            coins = Math.floor(coins * (100 + treasurePct(s, 'sellPct')) / 100);          // (the Ancient Coin)
            s.coins += coins;
            return { coins, n };
        }
        // Another team comes into use: the squad is put away as it is, and that team becomes the squad.
        // A card locked (`on`) or unlocked: a locked card cannot be fed, smelted, put up at the Market nor used at the Forge.
        case 'lockCard': {
            const card = Object.hasOwn(s.cards, op.uid) ? s.cards[op.uid] : null;
            if (!card) throw new Error('You do not have that card.');
            if (op.on) card.lock = true;
            else delete card.lock;
            return { on: !!card.lock };
        }
        // An expedition loadout (`no`) set to these creatures (`cards`, maxCards at most; none: emptied).
        case 'setLoadout': {
            if (!Number.isInteger(op.no) || op.no < 0 || op.no >= T.expedition.loadouts) throw new Error('There is no such loadout.');
            const cards = [...new Set(Array.isArray(op.cards) ? op.cards : [])];
            if (cards.length > T.expedition.maxCards) throw new Error(`A loadout holds ${T.expedition.maxCards} creatures at most.`);
            for (const uid of cards) {
                if (typeof uid !== 'string' || !s.cards[uid]) throw new Error('You do not have that card.');
                if (CARDS[s.cards[uid].id].kind !== 'creature') throw new Error('Only creatures go on expeditions.');
            }
            s.loadouts = s.loadouts.map((l, i) => (i === op.no ? cards : l));
            return {};
        }
        case 'rateArt': {
            // a like (1) or dislike (-1) of a card's picture, or 0 to take it back: only of a card the player has found.
            // (server/record.js counts the change for the owner's stats page)
            if (!knowsCard(s, op.card)) throw new Error('You have not found that card.');
            if (![1, -1, 0].includes(op.vote)) throw new Error('That is not a vote.');
            const votes = { ...s.artVotes };
            if (op.vote) votes[op.card] = op.vote; else delete votes[op.card];
            s.artVotes = votes;
            return {};
        }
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
            // (one at its top level would take the cards for nothing)
            if (isMaxLevel(target)) throw new Error('That creature is at its top level: feeding it gives nothing.');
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
                if (s.cards[uid].lock) throw new Error('A locked card cannot be fed. Unlock it first.');
                if (!hasStats(s.cards[uid])) throw new Error('Materials are kept for crafting.');
                gain += feedGain(s.cards[uid], s.progress.cleared);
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
            const squad = squadUnits(s);
            // a friend's helper (js/game/lend.js) in slot 3 of a Cave fight, in place of the player's own: the server found it
            // (`helper`, its owner's cards as they are now), or found it gone (`gone`: it went home, the slot is the player's)
            let lent = null;
            if (op.gone && lendOf(s).take) s.lend = { ...lendOf(s), take: null };
            else if (op.helper != null && helperFights(s, op.mode)) {
                if (!helperOk(op.helper) || !isHandle(op.helper.to)) throw new Error('That helper cannot fight.');
                if (op.helper.to !== lendOf(s).take) throw new Error('That is not the helper you took.');
                squad[HELPER_SLOT] = withTreasures(helperUnit(op.helper, op.helper.name), s);
                lent = { to: op.helper.to, name: String(op.helper.name || '').slice(0, 40), id: op.helper.c.id };
            }
            for (let i = 0; i < squad.length; i++) squad[i] = furious(squad[i], s, ctx.now);
            if (!squad.some(Boolean)) throw new Error('Put a creature in your squad first.');
            let stage = null;
            let enemies;
            if (op.mode === 'trail') {
                stage = op.stage ?? s.progress.cleared + 1;
                if (!Number.isInteger(stage) || stage < 1 || stage > s.progress.cleared + 1) throw new Error('That stage is not open yet.');
                enemies = stageEnemies(stage);
            } else if (op.mode === 'deep') {
                // the Deep: the next stage of this week's (a week gone is started over)
                if (!isOpen(s, 'deep')) throw new Error(`The Deep opens at level ${unlockLevel('deep')}.`);
                const week = weekKey(ctx.now);
                stage = deepNow(s, week).cleared + 1;
                enemies = deepEnemies(week, stage);
            } else if (op.mode === 'daily') {
                if (!isOpen(s, 'hunt')) throw new Error(`The Daily Hunt opens at level ${unlockLevel('hunt')}.`);
                if (s.daily.date === ctx.dateKey && s.daily.done) throw new Error('You already won today\'s hunt. Come back tomorrow.');
                enemies = dailyEnemies(s.seed, ctx.dateKey, s.progress.cleared);
            } else {
                throw new Error('There is no such battle.');
            }
            s.battle = {
                mode: op.mode, stage, date: ctx.dateKey ?? null, ...(op.mode === 'deep' ? { week: weekKey(ctx.now) } : {}),
                seed: hashSeed(s.seed, 'battle', s.counters.battle++),
                sides: [squad, enemies], actions: [], ...(lent ? { helper: lent } : {}),
            };
            return op.gone ? { gone: true } : {};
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
            s.counters.fought = (s.counters.fought || 0) + 1;         // (a fight ended: "Fight in the Cave", js/game/bingo.js COUNTS)
            const won = winner === 0;
            const out = { won, mode: b.mode, stage: b.stage, firstClear: false, pack: null, count: 0, player: null };
            if (b.helper) out.helper = { ...b.helper };          // (a friend's helper fought: a win counts for its owner, server/lend.js)
            let reward = null;
            // the player's own XP: every fight won by hand gives some, a new stage and the day's hunt the most
            let pxp = won ? winXp.hand(b.mode === 'trail' ? b.stage : s.progress.cleared + 1) : 0;
            if (won && b.mode === 'trail' && b.stage === s.progress.cleared + 1) {
                s.progress.cleared = b.stage;
                out.firstClear = true;
                reward = stageReward(b.stage);
                pxp = winXp.newStage(b.stage);
            } else if (won && b.mode === 'deep') {
                // a stage of the Deep: counted for the week it was started in, if that is still this week's
                // (a fight begun on Sunday and won after midnight counts for nothing: the Deep has started over)
                pxp = winXp.hand(s.progress.cleared + 1);
                if (b.week === weekKey(ctx.now) && b.stage === deepNow(s, b.week).cleared + 1) {
                    s.deep = { ...s.deep, week: b.week, cleared: b.stage, at: ctx.now, ...(b.stage > s.deep.best ? { best: b.stage, bestAt: ctx.now } : {}) };
                    out.dust = deepDust(b.stage);
                    s.dust += out.dust;
                    out.firstClear = true;
                }
            } else if (won && b.mode === 'daily' && !(s.daily.date === b.date && s.daily.done)) {
                pxp = winXp.daily(s.progress.cleared + 1);
                s.daily = { date: b.date, done: true };
                reward = 'daily';
            }
            out.player = gainPlayerXp(s, study(s, pxp, ctx.now));
            // the hunt's pack goes by the player's level once this win's XP is in (the best one it allows);
            // some days it is that pack's mutated one instead
            if (reward === 'daily') reward = dailyBonus(s.seed, b.date, playerLevel(s)) || dailyReward(playerLevel(s));
            if (reward && reward.count > 0) {
                out.pack = reward.pack;
                out.count = reward.count;
                s.packs[reward.pack] = (s.packs[reward.pack] || 0) + reward.count;
                if (reward.extra) { out.extra = reward.extra; s.packs[reward.extra] = (s.packs[reward.extra] || 0) + 1; }
            }
            return out;
        }
        case 'leaveBattle': {
            // (given up: it counts as a loss, as the page says, so as a fight ended too: js/game/bingo.js COUNTS)
            if (s.battle) s.counters.fought = (s.counters.fought || 0) + 1;
            s.battle = null;
            return {};
        }
        // ---- helpers lent to friends (js/game/lend.js)
        // The creature this player lends their friends (`uid`; null: none). It stays theirs, and fights for them as before.
        case 'lendSet': {
            const l = lendOf(s);
            if (op.uid != null) {
                const card = s.cards[op.uid];
                if (!card || CARDS[card.id].kind !== 'creature') throw new Error('Pick one of your creatures.');
                if (awayUids(s).includes(op.uid)) throw new Error('That creature is out on an expedition.');
            }
            s.lend = { ...l, uid: op.uid ?? null, lentAt: ctx.now };
            return {};
        }
        // A friend's helper taken into slot 3 for the Cave's fights (`to`: the friend's handle), or sent back (null). The
        // squad stays as it is: the Farm, the Deep and the rest go on with the player's own slot 3.
        case 'lendTake': {
            noBattle(s);
            if (op.to != null && !isHandle(op.to)) throw new Error('There is no such helper.');
            s.lend = { ...lendOf(s), take: op.to ?? null };
            return {};
        }
        // (made by the server only: what this player's helper won for friends, as the database counts it: `total` wins of
        // all time, `wins` of them in the week `week`, with `by`, the friends' names. What was not paid yet is, on one letter
        // that keeps counting until it is claimed)
        case 'lendPaid': {
            const l = lendOf(s);
            const total = Number.isSafeInteger(op.total) && op.total >= 0 ? op.total : l.paid;
            const n = Math.max(0, total - l.paid);
            const week = typeof op.week === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(op.week) ? op.week : l.week;
            s.lend = { ...l, paid: Math.max(l.paid, total), week, wins: Number.isSafeInteger(op.wins) && op.wins >= 0 ? op.wins : l.wins, lookAt: ctx.now };
            if (!n) return { n: 0, dust: 0 };
            const dust = n * T.lend.dust;
            const by = (Array.isArray(op.by) ? op.by : []).filter((x) => typeof x === 'string' && x).map((x) => x.slice(0, 40));
            const id = CARDS[op.id]?.kind === 'creature' ? op.id : (s.cards[l.uid] ? s.cards[l.uid].id : null);
            const open = (s.letters || []).findIndex((x) => x.kind === 'lendWon' && x.held);
            if (open < 0) s.letters = keepLetters([...(s.letters || []), { at: ctx.now, kind: 'lendWon', id, n, dust, by: [...new Set(by)].slice(-5), read: false, held: true }]);
            else {
                const x = s.letters[open];
                s.letters = s.letters.map((y, i) => (i !== open ? y : { ...x, id: id || x.id, n: (x.n || 0) + n, dust: (x.dust || 0) + dust, by: [...new Set([...(x.by || []), ...by])].slice(-5), read: false }));
            }
            return { n, dust };
        }
        // ---- the Giant (js/game/giant.js). A swing: only the server makes it. It looks which Giant stands and how much
        // health it has left, plays the swing (the same fight as here), adds what it took to the shared bar, and puts in
        // `hit`: { week (the Giant: the day it came), left (the health before), used (what was counted: no more than was
        // left), total (the bar's damage after it), hp (the Giant's whole health), fell (this swing felled it) }. The swing
        // counts for the day either way.
        case 'giantHit': {
            const h = op.hit;
            const whole = (x) => Number.isSafeInteger(x) && x >= 0;
            giantCan(s, ctx, typeof h?.week === 'string' ? h.week : null);
            if (!h || typeof h !== 'object' || !GIANT_WEEK.test(h.week) || ![h.left, h.used, h.total, h.hp].every(whole) || h.left < 1) throw new Error('Only the server can swing at the Giant.');
            // (in Giant's Hollow the server may add: `together`, the swing came close after another player's (`friend`: their
            // name), its squad hitting harder; `boulder`, the built catapult's boulder after the fight, counted in `used`)
            const together = h.together === true;
            const boulder = Number.isSafeInteger(h.boulder) && h.boulder > 0 ? Math.min(h.boulder, boulderMost(h.hp)) : 0;      // (its share of the Giant's health at most)
            const g = giantOf(s);
            const day = ctx.dateKey;
            const f = giantFight({ seed: giantSeed(s, op, h.week, day), squad: giantSquad(s, ctx.now, together), left: h.left });
            const used = Math.min(h.used, h.left);
            // (a Giant of the weeks before, counted as escaped at its week's end, that stands again since they came back
            // a day after falling: swung at, it is this save's again, paid when it falls)
            const done = g.done.includes(h.week) ? g.done.filter((w) => w !== h.week) : g.done;
            s.giant = { ...g, week: h.week, dealt: (g.week === h.week ? g.dealt : 0) + used, day, n: (g.day === day ? g.n : 0) + 1, lookAt: ctx.now, done };
            return { week: h.week, seed: f.seed, sides: f.sides, left: h.left, dealt: used, total: h.total, hp: h.hp, fell: !!h.fell, swings: swingsLeft(s, day), mine: s.giant.dealt,
                together, friend: together && typeof h.friend === 'string' ? h.friend.slice(0, 40) : null, boulder };
        }
        // ---- the catapult in Giant's Hollow (js/game/giant.js): materials given into everybody's counts. Checked here first
        // (what is asked, held), then the server gives them to the standing Giant's catapult (`week`: that Giant, the
        // server's), each row up to what it still asks, and makes the move again with what it took (`used`): only that
        // leaves the save. Nothing is paid for it: built, it throws a boulder with every swing at that Giant.
        case 'giantBuild': {
            noBattle(s);
            sceneCheck(s, 'hollow');
            if (!featureOn('giant')) throw new Error('That is not open yet.');
            const week = String(op.week || '');
            if (!GIANT_WEEK.test(week)) throw new Error('The catapult cannot be reached now. Try again.');
            const asked = catapultGives(op.items);
            for (const [id, n] of Object.entries(asked)) if (heldOf(s, id) < n) throw new Error(`You have ${heldOf(s, id)} ${CARDS[id].name}.`);
            if (op.used === undefined) return { week, asked };
            const used = {};
            let pieces = 0;
            for (const [id, n] of Object.entries(op.used && typeof op.used === 'object' ? op.used : {})) {
                if (!Object.hasOwn(asked, id) || !Number.isInteger(n) || n <= 0) continue;
                const k = Math.min(n, asked[id]);
                takeStack(s, id, k);
                used[id] = k;
                pieces += k;
            }
            if (!pieces) throw new Error('The catapult has all it needs of that.');
            return { week, used, pieces };
        }
        // (made by the server only, once for each Giant a save swung at: it fell (`fell`), and this save took `mine` of its
        // `hp`: its loot by that share, by letter; or, one of the weeks before, it escaped at its week's end and pays nothing.
        // `top`: this save dealt the most of its health (ties too): a relic is likelier (js/game/giantrelics.js). A relic
        // that drops is made here, numbered by the server's `serials`, and kept in the letter till it is claimed.)
        case 'giantPrize': {
            const week = String(op.week || '');
            if (!GIANT_WEEK.test(week)) throw new Error('There is no such Giant.');
            const g = giantOf(s);
            if (g.done.includes(week)) return { week, again: true };
            const id = prizeRelic(s, op);
            s.giant = { ...g, done: [...g.done, week].slice(-PRIZES_KEPT) };
            if (!op.fell) return { week, escaped: true };
            const share = shareOf(Number(op.mine) || 0, Number(op.hp) || 0);
            const won = giantLoot(share);
            if (!won) return { week, share };
            const loot = giantPay(s, won);                           // (twice the coins and Stardust with the Giant's Crown held)
            const relic = id ? relicCard(s, id, week, Array.isArray(op.serials) ? op.serials : null, ctx.now) : null;
            keepBadge(s, 'giant');                                   // (kept for good: the badge, js/game/sheet.js)
            s.letters = keepLetters([...(s.letters || []), { at: ctx.now, kind: 'giantWon', week, share: Math.round(share * 1000) / 1000, packs: loot.packs, coins: loot.coins, dust: loot.dust, ...(relic ? { relic } : {}), read: false, held: true }]);
            return { week, share, ...loot, ...(relic ? { relic: { id: relic.id, n: relic.n } } : {}) };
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
            // (while the tall grass is on, no creature stands in the spots: they jump out of the grass, 'forestGrass')
            if (featureOn('grass')) throw new Error('No creature stands there now: they hide in the tall grass.');
            const wild = wildAt(op.spot, op.gen);
            if (!wild) throw new Error('There is no such creature.');
            const unit = furious(buddyUnit(s, awayUids(s)), s, ctx.now);
            if (!unit) throw new Error('Bring a creature to the Forest first.');
            if (!op.taken) throw new Error('That creature is not there any more.');
            // (how the fight goes: the server's dice, as the grass's, so a page cannot work out before which fights win)
            return forestPaid(s, wild, unit, op, ctx, diceSeed(s, op));
        }
        // A creature that jumped out of the tall grass at the player (the page rolled it as they walked; the server
        // only allows one every T.forest.grass.gapMs). Only theirs: nothing shared is taken. Paid as one of a spot.
        case 'forestGrass': {
            if (!isOpen(s, 'forest')) throw new Error(`The Forest opens at level ${unlockLevel('forest')}.`);
            if (!featureOn('grass')) throw new Error('Nothing lives in the grass.');
            if (!Number.isInteger(op.ring) || !T.forest.rings[op.ring]) throw new Error('There is no such grass.');
            const unit = furious(buddyUnit(s, awayUids(s)), s, ctx.now);
            if (!unit) throw new Error('Bring a creature to the Forest first.');
            if (ctx.now - s.forest.grassAt < T.forest.grass.gapMs) throw new Error('Nothing stirs in the grass yet.');
            s.forest.grassAt = ctx.now;
            // (what jumps out and how the fight goes: the server's dice, never known to the page before: DICE in server/play.js)
            const dice = diceSeed(s, op);
            return forestPaid(s, grassWild(dice, s.counters.forest, op.ring, nightLife(ctx.now), buddyLevel(s, awayUids(s))), unit, op, ctx, dice);
        }
        // What a won boss fight gives one of its party, once. The server puts the party in `party` (the
        // units in the order they joined) after checking the player was one of them and the fight is on.
        case 'forestClaim': {
            const boss = bossById(op.boss);
            if (!boss || !Number.isInteger(op.attempt) || !Array.isArray(op.party) || !op.party.length) throw new Error('There is no such boss fight.');
            const key = `${boss.id}.${op.attempt}`;
            if (s.forest.claimed.includes(key)) throw new Error('You already took what that fight gave.');
            if (!bossFight(boss, op.attempt, op.party).won) throw new Error('That fight was lost.');
            s.forest.claimed = [...s.forest.claimed, key].slice(-CLAIMS_KEPT);
            const loot = bossLoot({ save: s, boss, attempt: op.attempt, serials: s.serials, given: op.serials || null, now: ctx.now });
            s.serials = loot.serials;
            const coins = luck(s, loot.coins, ctx.now);
            s.coins += coins;
            s.packs[loot.pack] = (s.packs[loot.pack] || 0) + 1;
            // in an event the boss is its own (the frozen boss of winter), and gives its currency too. (When the boss
            // came is the server's: `start`. The rules alone do not know it, and take the move's time.)
            const ev = eventAt(Number.isFinite(op.start) ? op.start : ctx.now);
            return {
                pack: loot.pack, coins, cards: addCards(s, loot.cards, ctx.now),
                player: gainPlayerXp(s, study(s, winXp.daily(loot.stage), ctx.now)), xp: forestXp(s, loot.stage, T.forest.xpWins * 10, ctx.now, s.forest.fought),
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
            const ms = r.openMs + r.awayMs;           // (all of an absence counts, however long)
            if (s.farm.on && ms > 0) {
                s.farm.creditMs += ms;
                done = farmRun(s, [op.wall - ms, op.wall]);
            }
            // (no "While you were away" any more, the owner's ask of 2026-12-28: what the Farm won is simply there. A
            // summary a save still had from before is let go.)
            if (s.away) s.away = null;
            const ended = settleEvent(s, op.wall);           // an event that is over: what was left of its currency becomes coins
            return { openMs: r.openMs, awayMs: r.awayMs, coins: done.coins, fights: done.fights, fought: done.n, wins: done.wins, xp: done.xp, player: done.player, ended };
        }
        case 'startExpedition': {
            if (!isOpen(s, 'trips')) throw new Error(`Expeditions open at level ${unlockLevel('trips')}.`);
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
            // (each creature's luck as it is now, back: its rarity and level)
            const held = e.cards.filter((uid) => s.cards[uid]).map((uid) => s.cards[uid]);
            const loot = expeditionLoot({ seed: diceSeed(s, op), no: e.no, tier: e.tier, elements: held.map((c) => CARDS[c.id].element), luck: held.map(luckOf), serials: s.serials, given: op.serials || null, now: ctx.now });
            s.serials = loot.serials;
            return { cards: addCards(s, loot.cards, ctx.now) };
        }
        // (the "While you were away" summary closed: a page from before 0.48.23 still sends it)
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
            const next = { name, look, ...(s.profile?.fixed ? { fixed: true } : {}) };
            // a name is chosen once (the page asks for it, saying so): then it is the player's for good
            if (op.name !== undefined) {
                if (next.fixed) throw new Error('Your name is already chosen. Write to us to change it.');
                next.name = cleanName(op.name);
                next.fixed = true;
            }
            if (op.look !== undefined) {
                if (!isLook(op.look)) throw new Error('There is no such look.');
                const parts = readLook(op.look);
                for (const part of SOLD_PARTS) if (!mayWear(s, part, parts[part])) throw new Error(`That ${{ hair: 'hairstyle', hairc: 'hair colour', boots: 'pair of boots', face: 'accessory', neck: 'accessory', back: 'accessory', jewel: 'piece of jewellery' }[part] || part} is not yours yet.`);
                next.look = op.look;
            }
            if (op.hat !== undefined) {
                if (op.hat !== null && !Object.hasOwn(HAT_NAMES, op.hat ?? '')) throw new Error('There is no such hat.');
                if (op.hat !== null && needs(s, op.hat)) throw new Error(needsSay(op.hat));
                if (op.hat !== null && !mayWear(s, 'hat', op.hat)) throw new Error('That hat is not yours yet.');
                s.hat = op.hat;
                if (op.name === undefined && op.look === undefined) return {};
            }
            s.profile = next;
            return {};
        }
        // A badge worn by the name, for everybody to see (js/game/sheet.js BADGES; js/ui/badges.js): one the player has
        // (`badge`: its id), or none (null). It shows while they have it (sheet.js wornBadge).
        case 'wearBadge': {
            if (op.badge === null) { delete s.badge; return { badge: null }; }
            const b = BADGES.find((x) => x.id === op.badge);
            if (!b) throw new Error('There is no such badge.');
            if (!b.has(s)) throw new Error('That badge is not yours yet.');
            s.badge = b.id;
            return { badge: b.id };
        }
        // Hats, capes, tops, hairstyles, hair dyes, boots and accessories bought at the clothes shop (js/ui/clothes.js), for coins:
        // all of `items` or none, one of each kind at most, and only what is on its stands (js/game/stock.js), at what it costs
        // there. They are the player's for good (save.closet), and put on at once.
        case 'clothesBuy': {
            if (!isOpen(s, 'clothes')) throw new Error(`The clothes shop opens at level ${unlockLevel('clothes')}.`);
            const items = [...new Set(Array.isArray(op.items) ? op.items : [])];
            if (!items.length || !items.every((id) => typeof id === 'string' && forSale(id))) throw new Error('The shop has no such thing.');
            if (new Set(items.map(kindOf)).size !== items.length) throw new Error('One of each at a time.');
            if (items.some((id) => s.closet.includes(id))) throw new Error('That is yours already.');
            const charges = items.map((id) => chargeAt(s, id, ctx.now));
            if (charges.includes(null)) throw new Error('That is not in the shop today.');
            const price = charges.reduce((sum, p) => sum + p, 0);
            if (s.coins < price) throw new Error(`You need ${price - s.coins} more coins.`);
            s.coins -= price;
            s.closet = [...s.closet, ...items];
            for (const id of items) {
                if (kindOf(id) === 'hat') { s.hat = id; continue; }
                const { name, look } = profileOf(s);
                s.profile = { name, look: writeLook({ ...readLook(look), [kindOf(id)]: id }), ...(s.profile?.fixed ? { fixed: true } : {}) };   // (a chosen name stays chosen)
            }
            return { items, price };
        }
        // A look kept at the clothes shop's mirror (js/ui/screens/wardrobe.js), to put on at once: in one of the player's
        // places for outfits (T.clothes.outfits: `free` of them, the others bought), of what is theirs to wear.
        case 'outfitSave': {
            if (!isOpen(s, 'clothes')) throw new Error(`The clothes shop opens at level ${unlockLevel('clothes')}.`);
            const slots = s.outfitSlots;
            if (!Number.isInteger(op.slot) || op.slot < 0 || op.slot >= slots) throw new Error('There is no such outfit.');
            if (!isLook(op.look)) throw new Error('There is no such look.');
            const parts = readLook(op.look);
            for (const part of SOLD_PARTS) if (!mayWear(s, part, parts[part])) throw new Error('Something in that look is not yours yet.');
            const hat = op.hat ?? null;
            if (hat !== null && (!Object.hasOwn(HAT_NAMES, hat) || !mayWear(s, 'hat', hat))) throw new Error('That hat is not yours yet.');
            const kept = [...s.outfits];
            while (kept.length < op.slot) kept.push(null);
            kept[op.slot] = { look: op.look, ...(hat ? { hat } : {}) };
            s.outfits = kept;
            return { slot: op.slot };
        }
        case 'outfitBuy': {
            if (!isOpen(s, 'clothes')) throw new Error(`The clothes shop opens at level ${unlockLevel('clothes')}.`);
            const { most, price } = T.clothes.outfits;
            if (s.outfitSlots >= most) throw new Error(`${most} outfits are the most there can be.`);
            if (s.coins < price) throw new Error(`You need ${price - s.coins} more coins.`);
            s.coins -= price;
            s.outfitSlots += 1;
            return { slots: s.outfitSlots, price };
        }
        // ---- the blacksmith (js/game/smithy.js; js/ui/smithy.js)
        // An equipment's stats rolled again at the grindstone (as a new card's are: js/game/cards.js mint); its +, level and
        // number stay. What comes is what it has, better or worse.
        case 'smithReroll': {
            if (!isOpen(s, 'smithy')) throw new Error(`The blacksmith opens at level ${unlockLevel('smithy')}.`);
            const card = s.cards[op.uid];
            if (!card) throw new Error('You do not have that card.');
            const price = rerollPrice(card);
            if (!price) throw new Error('Only equipment is ground again.');
            // (a perfect card, every stat at 100, could only come out worse: the owner, 2026-12-25)
            if (isPerfect(card)) throw new Error('A perfect card is not ground again.');
            const st = payState(s, price);
            if (!st.ok) throw new Error(s.coins < price.coins ? `You need ${price.coins - s.coins} more coins.` : `It takes ${st.needs.map((n) => `${n.need} ${CARDS[n.id].name}`).join(' and ')}.`);
            // Forge Charms (op.charm): one for each of its stats, and no stat falls below what it was
            const charms = op.charm === true ? statKeys(card.id).length : 0;
            if (charms && heldOf(s, T.upgrade.charm) < charms) throw new Error(`It takes ${charms} ${CARDS[T.upgrade.charm].name}${charms === 1 ? '' : 's'}.`);
            s.coins -= price.coins;
            for (const n of st.needs) takeStack(s, n.id, n.need);
            if (charms) takeStack(s, T.upgrade.charm, charms);
            const rng = makeRng(hashSeed(diceSeed(s, op), 'reroll', s.counters.reroll || 0));
            s.counters.reroll = (s.counters.reroll || 0) + 1;
            const from = { ...card.q };
            const rolled = mint(card.id, rng, card.n, card.at, luckPts(s, 'reroll')).q;      // (a Luck level: a perfect one likelier)
            card.q = charms ? Object.fromEntries(Object.entries(rolled).map(([key, q]) => [key, Math.max(q, from[key] ?? 0)])) : rolled;
            const ix = s.index[card.id];                  // (the best of its kind held, as feeding keeps it)
            if (ix) ix.best = Math.max(ix.best, valueOf(card));
            return { uid: op.uid, from, to: { ...card.q }, coins: price.coins, ...(charms ? { charms } : {}) };
        }
        // An equipment smelted in the blacksmith's furnace: it is gone, and materials come out of it, drawn from
        // T.smithy.smelt's pool with its rarity's odds: one, and one more for each of the heat game's `hits` (the player
        // pumps the bellows while the needle is in the white heat: js/ui/smithy.js). One in use, or locked, is not smelted.
        // Several at once (`uids`, as many as T.smithy.smelt.most): one heat game for them all, its hits for each, and
        // each drawn as if smelted on its own (`all`: what each gave).
        case 'smithSmelt': {
            noBattle(s);
            if (!isOpen(s, 'smithy')) throw new Error(`The blacksmith opens at level ${unlockLevel('smithy')}.`);
            const uids = op.uids != null ? [...new Set(Array.isArray(op.uids) ? op.uids : [])] : [op.uid];
            if (!uids.length) throw new Error('Choose at least one equipment.');
            if (uids.length > T.smithy.smelt.most) throw new Error(`${T.smithy.smelt.most} at once at most.`);
            const busy = busyUids(s);
            for (const uid of uids) {
                const card = s.cards[uid];
                if (!card) throw new Error('You do not have that card.');
                if (CARDS[card.id].kind !== 'equipment') throw new Error('Only equipment is smelted.');
                if (card.lock) throw new Error('A locked card cannot be smelted. Unlock it first.');
                if (busy.has(uid)) throw new Error('That is in a team or out on an expedition. Take it out first.');
            }
            const hits = op.hits ?? 0;
            if (!Number.isInteger(hits) || hits < 0 || hits > T.smithy.smelt.rounds) throw new Error('That is not a heat.');
            const all = uids.map((uid) => {
                const item = s.cards[uid].id;
                const rng = makeRng(hashSeed(diceSeed(s, op), 'smelt', s.counters.smelt || 0));
                s.counters.smelt = (s.counters.smelt || 0) + 1;
                delete s.cards[uid];
                return { uid, item, got: rollSmelt(rng, CARDS[item].rarity, hits) };
            });
            const got = all.flatMap((x) => x.got);
            addCards(s, got.map((id) => ({ id })), ctx.now);
            return { uid: all[0].uid, item: all[0].item, hits, got, ...(all.length > 1 ? { all } : {}) };
        }
        // ---- the museum on the Plaza (js/game/museum.js; its numbers: js/data/tuning/museum.js)
        // One of a thing given for good (a card, a stack's one, an item), one at a time, for its reward, which the
        // dragon holds till it is claimed there (museumClaim): nothing comes at once. A numbered card given is the
        // plainest spare one (spareCopy): one locked, in a team, out or with stars is kept. (The Hall of Firsts is the
        // server's: server/play.js.)
        case 'museumGive': {
            if (!isOpen(s, 'museum')) throw new Error(`The museum opens at level ${unlockLevel('museum')}.`);
            const id = op.find;
            if (typeof id !== 'string' || !wingOf(id)) throw new Error('The museum does not take that.');
            if (museumHas(s, id)) throw new Error(`${thingName(id)} is in your museum already.`);
            if (isItem(id)) {
                if (!(s.items[id] > 0)) throw new Error(`You have no ${thingName(id)}.`);
                s.items[id] -= 1;
                if (!s.items[id]) delete s.items[id];
            } else if (isStack(id)) takeStack(s, id);
            else {
                noBattle(s);
                // (the copy the player picked, `uid`; else the plainest spare one)
                const card = op.uid != null ? (typeof op.uid === 'string' && Object.hasOwn(s.cards, op.uid) ? s.cards[op.uid] : null) : spareCopy(s, id, busyUids(s));
                if (op.uid != null && (!card || card.id !== id)) throw new Error('That card is not yours.');
                if (!card || !isSpare(card, busyUids(s))) throw new Error(`No spare ${thingName(id)}: one that is locked, in a team, out on an expedition or with stars is kept.`);
                delete s.cards[uidOf(card)];
            }
            s.museum.given = [...s.museum.given, id];
            const r = giftPay(s.museum.given.length);          // (the same for any gift: more the more were given)
            const held = dragonHeld(s);
            s.museum.held = { coins: held.coins + r.coins, dust: held.dust + r.dust };
            return { find: id, coins: r.coins, dust: r.dust, held: { ...s.museum.held } };
        }
        // All the dragon holds for the player (every gift's pay since they last claimed), paid at once. (Not shut by
        // the museum's switch: what was earned is paid, as the casino's prizes and the Forest's loot are.)
        case 'museumClaim': {
            if (!isOpen(s, 'museum')) throw new Error(`The museum opens at level ${unlockLevel('museum')}.`);
            const held = dragonHeld(s);
            if (!(held.coins > 0 || held.dust > 0)) throw new Error('The dragon holds nothing for you yet.');
            s.coins += held.coins;
            s.dust += held.dust;
            s.museum.held = { coins: 0, dust: 0 };
            return { coins: held.coins, dust: held.dust };
        }
        // A visitor's find of the day (the same for everybody; `n`: which visitor): one given to them (not to the museum),
        // for coins and a little Stardust, paid at once (no longer held by the dragon: the owner, 2026-12-28). Each
        // visitor once a day.
        // A townsperson's job of the day done (js/game/folk.js): a request's things given (folkGive), or a quest's task
        // done enough times since the day began (folkClaim). A request pays the things and packs kept with the day's
        // board (what was shown all day: folkKept), a quest coins; either player XP and its gift (js/game/bonus.js).
        case 'folkGive':
        case 'folkClaim': {
            const p = person(op.who);
            if (!p) throw new Error('There is nobody of that name.');
            const where = folkAbout(op.who, ctx.now, (map) => sceneOpen(s, map));
            if (!where) throw new Error(`${p.name} has gone home for the night.`);
            sceneCheck(s, where);
            const day = ctx.dateKey, b = folkKept(s, day), job = folkJobs({ ...s, folk: b }, day)[op.who];
            if (!job || job.kind !== (op.type === 'folkGive' ? 'ask' : 'quest')) throw new Error(`${p.name} has nothing for you today.`);
            if (b.done.includes(op.who)) throw new Error(`${p.name} thanks you again. Come back tomorrow!`);
            if (!jobReady(s, day, job)) {
                if (job.kind === 'ask') throw new Error(`It takes ${job.n - heldOf(s, job.id)} more ${CARDS[job.id].name}.`);
                throw new Error(`${T.bingo.tasks[job.task].name}: ${questDone(s, day, job.task)} of ${job.n}.`);
            }
            if (job.kind === 'ask') {
                takeStack(s, job.id, job.n);
                giveBonus(s, job.pay, ctx.now);              // (its things and packs: given as a gift's are)
            }
            s.folk = { ...b, done: [...b.done, op.who] };
            s.coins += job.coins || 0;
            giveBonus(s, job.gift, ctx.now);
            const player = gainPlayerXp(s, job.xp);
            return { who: op.who, kind: job.kind, coins: job.coins || 0, ...(job.pay ? { pay: job.pay } : {}), gift: job.gift, xp: job.xp, player };
        }
        case 'museumWish': {
            if (!isOpen(s, 'museum')) throw new Error(`The museum opens at level ${unlockLevel('museum')}.`);
            const wishes = wishesOf(ctx.dateKey);
            if (!Number.isInteger(op.n) || op.n < 0 || op.n >= wishes.length) throw new Error('There is no such visitor.');
            if (wishDone(s, ctx.dateKey, op.n)) throw new Error('This visitor has had a find from you today. Come back tomorrow.');
            const id = wishes[op.n];
            takeStack(s, id);
            const done = s.museum.wish.day === ctx.dateKey ? s.museum.wish.done : [];
            s.museum.wish = { day: ctx.dateKey, done: [...done, op.n] };
            const W = T.museum.wish;
            s.coins += W.coins;
            s.dust += W.dust;
            return { find: id, coins: W.coins, dust: W.dust };
        }
        // (made by the server only: the player was the first of everybody to give `find` (the Hall of Firsts). Its prize
        // comes by letter, one letter for all such gifts until it is claimed.)
        case 'museumFirst': {
            const id = op.find;
            if (typeof id !== 'string' || !wingOf(id) || !museumHas(s, id)) throw new Error('The museum does not have that from you.');
            // (paid once a player: a find given again after starting over is not the first again)
            const firsts = s.museum.firsts || [];
            if (firsts.includes(id)) return { find: id, coins: 0, dust: 0, again: true };
            s.museum.firsts = [...firsts, id];
            const r = giftPay(s.museum.given.indexOf(id) + 1), coins = r.coins * T.museum.first, dust = r.dust * T.museum.first;     // (what that gift paid)
            const open = (s.letters || []).findIndex((l) => l.kind === 'museumFirst' && l.held);
            if (open < 0) s.letters = keepLetters([...(s.letters || []), { at: ctx.now, kind: 'museumFirst', finds: [id], n: 1, coins, dust, read: false, held: true }]);
            else {
                const l = s.letters[open];
                s.letters = s.letters.map((x, i) => (i !== open ? x : { ...l, finds: [...l.finds, id].slice(-T.museum.firstNames), n: l.n + 1, coins: l.coins + coins, dust: l.dust + dust, read: false }));
            }
            return { find: id, coins, dust };
        }
        // ---- town projects at the Plaza's lot, or on the board in the town hall once it stands (js/game/town.js; its
        // numbers: js/data/tuning/town.js)
        // Materials given to the order of a project on the board (`project`: its key; none, from a page of before 0.48.48:
        // the first; js/game/town.js townPosted: each kept till its building is built). The counts are everybody's, the
        // server's (server/play.js): `used` ({ id: n }) is what they took (a row full takes no more), `pts` the player's points
        // in it after it. Without `used` it is only checked (the server's look before it asks the counts). Each piece pays at once.
        case 'townGive': {
            sceneCheck(s, 'plaza');
            if (!featureOn('town')) throw new Error('That is not open yet.');
            if (!isOpen(s, 'town')) throw new Error(`Town projects open at level ${unlockLevel('town')}.`);
            const posted = townPosted(ctx.now);
            if (!posted.length) throw new Error('Every building in town is built. New ones are coming.');
            const week = op.project === undefined ? posted[0] : op.project;
            if (!posted.includes(week)) throw new Error('The town does not need that now.');
            const order = townOrder(week);
            const asked = givesOf(order, op.items);
            for (const [id, n] of Object.entries(asked)) if (heldOf(s, id) < n) throw new Error(`You have ${heldOf(s, id)} ${CARDS[id].name}.`);
            if (op.used === undefined) return { week, asked };
            const used = {};
            let coins = 0, pieces = 0, pts = 0;
            for (const [id, n] of Object.entries(op.used && typeof op.used === 'object' ? op.used : {})) {
                if (!Object.hasOwn(asked, id) || !Number.isInteger(n) || n <= 0) continue;
                const k = Math.min(n, asked[id]);
                takeStack(s, id, k);
                used[id] = k;
                coins += k * piecePay(id);
                pieces += k;
                pts += k * pointsOf(id);
            }
            if (!pieces) throw new Error('The town has all it needs of that.');
            s.coins += coins;
            const t = townOf(s), had = partFor(t, week), wk = weekKey(ctx.now);
            const part = { ...had, pts: Math.max(had.pts + pts, Number.isSafeInteger(op.pts) ? op.pts : 0), closed: false };
            s.town = { ...t, parts: { ...(t.parts || {}), [week]: part }, wk, wkPts: weekPts(t, wk) + pts };
            return { week, used, coins, pieces, pts: part.pts };
        }
        // (made by the server only: server/play.js) The marks order `week` has reached (`reached`, by everybody's; `pts`: the
        // player's points in it): each one not paid yet pays them, once they gave T.town.least points, by letter (`letter`:
        // they were away) or at once (they gave the piece that reached it). `closed`: nothing more to look for while its
        // project is off the board (or it is an order of before); `settled`: its project is built, and this was the look after.
        case 'townMarks': {
            if (!isTownKey(op.week)) return { week: op.week, paid: [] };
            const was = townOf(s), t = partOf(was, op.week);
            const pts = Number.isSafeInteger(op.pts) && op.pts >= 0 ? Math.max(op.pts, t.pts) : t.pts;
            const reached = Number.isInteger(op.reached) ? Math.min(Math.max(op.reached, 0), T.town.marks.length) : 0;
            // (`before`: the server's word, the marks of this project the player was paid in its week before 0.48.36, when a
            // gift to the next week's order took that part's place in the save: js/game/town.js ORDER_WEEK; bug hunt 5, B1)
            const before = Number.isInteger(op.before) ? Math.min(Math.max(op.before, 0), T.town.marks.length) : 0;
            const from = Math.max(t.paid, before);
            const due = pts >= T.town.least ? Math.max(reached, from) : from;
            const project = townOrder(op.week).project;
            const paid = [];
            for (let k = from; k < due; k++) {
                const m = T.town.marks[k];
                const prize = { coins: m.coins || 0, dust: m.dust || 0, packs: { ...(m.packs || {}) } };
                // (`board`: which mark, so each letter of the same moment is claimed on its own: claimLetter)
                if (op.letter) s.letters = keepLetters([...(s.letters || []), { at: ctx.now, kind: 'townMark', board: m.id, week: op.week, project, ...prize, read: false, held: true }]);
                else {
                    s.coins += prize.coins;
                    s.dust += prize.dust;
                    for (const [id, n] of Object.entries(prize.packs)) if (T.packs[id]) s.packs[id] = (s.packs[id] || 0) + n;
                }
                paid.push({ mark: m.id, ...prize });
            }
            const part = { pts, paid: due, at: ctx.now, closed: op.closed === true, ...(op.settled === true || t.done ? { done: true } : {}) };
            s.town = { ...was, parts: { ...(was.parts || {}), [op.week]: part } };
            if (due >= T.town.marks.length) keepBadge(s, 'town-gold');          // (kept for good: the badge, js/game/sheet.js)
            return { week: op.week, paid, letter: !!op.letter };
        }
        // (made by the server only: server/play.js) The town hall's bingo (js/game/bingo.js): the squares of `week` the
        // player did and told just now (`did`), and every square anybody did (`done`, the server's card): each line they
        // fill pays the player, once they did a square of the week, by letter (`letter`: filled by others while they were
        // away) or at once. `closed`: the week is over, and nothing more is looked for. (The week before: its `last`.)
        case 'bingoLines': {
            const b = s.bingo;
            const old = !!b?.last && b.last.week === op.week;
            if (!b || (b.week !== op.week && !old)) return { week: op.week, did: [], paid: [] };
            const r = bingoPay(old ? b.last : b, { did: old ? [] : squaresOf(op.did), done: squaresOf(op.done), closed: op.closed === true || old });
            const paid = [];
            for (const line of r.due) {
                const prize = linePrize(line);
                // (`board`: which line, so each letter of the same moment is claimed on its own: claimLetter)
                if (op.letter) s.letters = keepLetters([...(s.letters || []), { at: ctx.now, kind: 'bingoLine', board: lineBoard(line), week: op.week, ...prize, read: false, held: true }]);
                else {
                    s.coins += prize.coins;
                    s.dust += prize.dust;
                    for (const [id, n] of Object.entries(prize.packs)) if (T.packs[id]) s.packs[id] = (s.packs[id] || 0) + n;
                }
                paid.push({ line, ...prize });
            }
            if (old) {
                const { last, ...rest } = b;
                s.bingo = rest;                              // (the week before: looked at once more, and done with)
            } else s.bingo = { ...r.part, at: ctx.now };
            return { week: op.week, did: old ? [] : squaresOf(op.did).filter((q) => !b.did.includes(q)), paid, letter: !!op.letter };
        }
        // ---- the Magic shop (js/game/magic.js; its numbers: js/data/tuning/magic.js)
        // Spare creatures turned into Stardust: they are gone. One in a team, out on an expedition, locked, or with
        // stars (the Stardust they cost would be lost) is kept.
        case 'magicDust': {
            noBattle(s);
            if (!isOpen(s, 'magic')) throw new Error(`The Magic shop opens at level ${unlockLevel('magic')}.`);
            const uids = [...new Set(Array.isArray(op.uids) ? op.uids : [])];
            if (!uids.length) throw new Error('Choose at least one creature.');
            if (uids.length > T.magic.dustMost) throw new Error(`${T.magic.dustMost} at once at most.`);
            const busy = busyUids(s);
            let dust = 0;
            for (const uid of uids) {
                const card = s.cards[uid];
                if (!card) throw new Error('You do not have that card.');
                if (CARDS[card.id].kind !== 'creature') throw new Error('Only creatures turn into Stardust.');
                if (card.lock) throw new Error('A locked card is kept. Unlock it first.');
                if (busy.has(uid)) throw new Error('That is in a team or out on an expedition. Take it out first.');
                if (starsOf(card)) throw new Error('A creature with stars is kept.');
                dust += dustOf(card);
            }
            for (const uid of uids) delete s.cards[uid];
            s.dust += dust;
            s.counters.dusted = (s.counters.dusted || 0) + uids.length;
            return { dust, n: uids.length };
        }
        // A star for a creature: its level cap one higher, for Stardust and coins (starPrice), and every few stars a
        // copy of the same creature too (`copy`: its uid; a spare one, as for Stardust).
        case 'magicStar': {
            noBattle(s);
            if (!isOpen(s, 'magic')) throw new Error(`The Magic shop opens at level ${unlockLevel('magic')}.`);
            const card = s.cards[op.uid];
            if (!card) throw new Error('You do not have that card.');
            const price = starPrice(card);
            if (!price) throw new Error('Only creatures get stars.');
            if (s.dust < price.dust) throw new Error(`You need ${price.dust - s.dust} more Stardust.`);
            if (s.coins < price.coins) throw new Error(`You need ${price.coins - s.coins} more coins.`);
            let copy = null;
            if (price.copy) {
                copy = s.cards[op.copy];
                if (!copy || op.copy === op.uid || copy.id !== card.id) throw new Error(`This star also takes another ${CARDS[card.id].name}.`);
                if (copy.lock) throw new Error('A locked card is kept. Unlock it first.');
                if (busyUids(s).has(op.copy)) throw new Error('That copy is in a team or out on an expedition. Take it out first.');
                if (starsOf(copy)) throw new Error('A creature with stars is kept.');
            }
            s.dust -= price.dust;
            s.coins -= price.coins;
            if (copy) delete s.cards[op.copy];
            card.st = starsOf(card) + 1;
            s.counters.star = (s.counters.star || 0) + 1;
            return { uid: op.uid, stars: card.st, cap: price.cap, dust: price.dust, coins: price.coins, ...(copy ? { copy: op.copy } : {}) };
        }
        // ---- the pet shop (js/game/pets.js; js/ui/petshop.js)
        // Gems polished at the jeweler's wheel: `n` rough ones and coins make as many polished (counts, not numbered cards).
        case 'jewelPolish': {
            if (!isOpen(s, 'jeweler')) throw new Error(`The jeweler opens at level ${unlockLevel('jeweler')}.`);
            const n = op.n ?? 1;
            if (!Number.isInteger(n) || n < 1 || n > T.jeweler.polishMost) throw new Error('That is not a number of gems.');
            const price = polishPrice(op.gem, n);
            if (!price) throw new Error('There is no such gem to polish.');
            const st = payState(s, price);
            if (!st.ok) throw new Error(s.coins < price.coins ? `You need ${price.coins - s.coins} more coins.` : `It takes ${n} ${CARDS[T.jeweler.polish[op.gem].from].name}.`);
            s.coins -= price.coins;
            for (const x of st.needs) takeStack(s, x.id, x.need);
            addCards(s, Array.from({ length: n }, () => ({ id: op.gem })), ctx.now);
            return { gem: op.gem, n, coins: price.coins };
        }
        // A piece of jewellery made at the jeweler's bench of polished gems, gold and coins (a count; one is worn: T.jeweler.wear).
        case 'jewelMake': {
            if (!isOpen(s, 'jeweler')) throw new Error(`The jeweler opens at level ${unlockLevel('jeweler')}.`);
            const price = jewelPrice(op.item);
            if (!price) throw new Error('The jeweler makes no such thing.');
            const st = payState(s, price);
            if (!st.ok) throw new Error(s.coins < price.coins ? `You need ${price.coins - s.coins} more coins.` : `It takes ${st.needs.map((x) => `${x.need} ${CARDS[x.id].name}`).join(' and ')}.`);
            s.coins -= price.coins;
            for (const x of st.needs) takeStack(s, x.id, x.need);
            const [got] = addCards(s, [{ id: op.item }], ctx.now);
            return { item: op.item, coins: price.coins, isNew: got.isNew };
        }
        // A pet bought (a baby): it follows the player at once.
        case 'petBuy': {
            if (!isOpen(s, 'petshop')) throw new Error(`The pet shop opens at level ${unlockLevel('petshop')}.`);
            if (!Object.hasOwn(PETS, op.pet) || PETS[op.pet].special) throw new Error('The shop has no such pet.');
            if (Object.hasOwn(s.pets.have, op.pet)) throw new Error('That pet is yours already.');
            if (s.coins < T.pets.price) throw new Error(`You need ${T.pets.price - s.coins} more coins.`);
            s.coins -= T.pets.price;
            s.pets.have[op.pet] = { tag: null, fedAt: 0, days: 0, last: null, meal: null };
            s.pets.with = op.pet;
            return { pet: op.pet, price: T.pets.price };
        }
        // A tag of a kind (T.pets.tags), the player's for good: it goes on the pet following them if that one has none.
        case 'petTagBuy': {
            if (!isOpen(s, 'petshop')) throw new Error(`The pet shop opens at level ${unlockLevel('petshop')}.`);
            if (!Object.hasOwn(T.pets.tags, op.tag)) throw new Error('The shop has no such tag.');
            if (s.pets.tags.includes(op.tag)) throw new Error('That tag is yours already.');
            if (s.coins < T.pets.tagPrice) throw new Error(`You need ${T.pets.tagPrice - s.coins} more coins.`);
            s.coins -= T.pets.tagPrice;
            s.pets.tags = [...s.pets.tags, op.tag];
            const pet = following(s);
            if (pet && !s.pets.have[pet].tag) s.pets.have[pet].tag = op.tag;
            return { tag: op.tag, price: T.pets.tagPrice };
        }
        case 'petFoodBuy': {
            if (!isOpen(s, 'petshop')) throw new Error(`The pet shop opens at level ${unlockLevel('petshop')}.`);
            if (!Number.isInteger(op.n) || op.n < 1 || op.n > 100) throw new Error('That is not a number of meals.');
            if (mealsOf(s) + op.n > T.pets.foodMost) throw new Error(`${T.pets.foodMost} meals are the most there can be.`);
            const price = op.n * T.pets.foodPrice;
            if (s.coins < price) throw new Error(`You need ${price - s.coins} more coins.`);
            s.coins -= price;
            addMeals(s, 'plain', op.n);
            return { food: mealsOf(s), price };
        }
        // Pet food made at the shop's table, of fish and other cards (T.pets.food): `n` batches at once (1 if not said).
        case 'petFoodMake': {
            if (!isOpen(s, 'petshop')) throw new Error(`The pet shop opens at level ${unlockLevel('petshop')}.`);
            if (!Object.hasOwn(T.pets.food, op.recipe)) throw new Error('There is no such food.');
            const n = op.n ?? 1;
            if (!Number.isInteger(n) || n < 1 || n > T.pets.mixMost) throw new Error('That is not a number of batches.');
            // the kinds of fish the player chose to put in (none said: any of the rarity, the most plentiful first)
            const only = op.fish ?? null;
            if (only !== null && (!Array.isArray(only) || !only.length || only.length > 200 || new Set(only).size !== only.length
                || only.some((id) => typeof id !== 'string' || CARDS[id]?.kind !== 'fish' || CARDS[id].rarity !== T.pets.food[op.recipe].fish[0]))) throw new Error('Those are not fish for it.');
            const makes = T.pets.food[op.recipe].makes;
            if (mealsOf(s) + makes * n > T.pets.foodMost) throw new Error(`${T.pets.foodMost} meals are the most there can be.`);
            for (let i = 0; i < n; i++) {
                const st = foodState(s, op.recipe, only);
                if (!st.ok) throw new Error(`It needs ${st.fish.need} ${st.fish.rarity} fish${st.needs.map((x) => `, ${x.need} ${CARDS[x.id].name}`).join('')}${n > 1 ? ' a batch' : ''}.`);
                takeUse(s, st.use);
            }
            addMeals(s, op.recipe, makes * n);
            return { food: mealsOf(s), made: makes * n };
        }
        // Which pet follows the player (null: none).
        case 'petFollow': {
            if (op.pet !== null && !Object.hasOwn(s.pets.have, op.pet)) throw new Error('That pet is not yours.');
            s.pets.with = op.pet;
            return { pet: op.pet };
        }
        // A tag of the player's put on one of their pets (null: taken off).
        case 'petTag': {
            if (!Object.hasOwn(s.pets.have, op.pet)) throw new Error('That pet is not yours.');
            if (op.tag !== null && !s.pets.tags.includes(op.tag)) throw new Error('That tag is not yours.');
            s.pets.have[op.pet].tag = op.tag;
            return { pet: op.pet, tag: op.tag };
        }
        // A meal for the pet following the player, the one chosen (`meal`) or else the best the player has (T.pets.meals): fed for T.pets.fedMs, a day more
        // towards being grown, and what it ate is what the day's pat brings by (T.pets.gift).
        case 'petFeed': {
            const pet = following(s);
            if (!pet) throw new Error('No pet is with you.');
            if (isFed(s, pet, ctx.now)) throw new Error('It is not hungry yet.');
            // (`meal`: the food the player chose, from the pet's menu; none: the best there is)
            if (op.meal != null && !(T.pets.meals.includes(op.meal) && (s.pets.food?.[op.meal] || 0) > 0)) throw new Error('You have none of that food.');
            const meal = op.meal ?? bestMeal(s);
            if (!meal) throw new Error('You have no pet food.');
            const x = s.pets.have[pet], today = dateKeyAt(ctx.now);
            s.pets.food[meal] -= 1;
            if (!s.pets.food[meal]) delete s.pets.food[meal];
            x.fedAt = ctx.now;
            x.meal = meal;
            if (x.last !== today) { x.days += 1; x.last = today; }
            return { pet, meal, food: mealsOf(s), days: x.days, grown: x.days === T.pets.growDays };
        }
        // The pet following the player patted, once a day (UTC): what it brings comes of the save's seed and the day.
        case 'petPat': {
            if (!mayPat(s, ctx.now)) throw new Error(following(s) ? 'It was patted today already.' : 'No pet is with you.');
            // (the page feeds a hungry pet first: its last meal, which decides the gift, counts only while it is fed)
            if (!isFed(s, following(s), ctx.now)) throw new Error('It is hungry. Feed it first.');
            const today = dateKeyAt(ctx.now);
            s.pets.patDay = today;
            const meal = s.pets.have[following(s)].meal || 'plain';
            const gift = giftOf(makeRng(hashSeed(diceSeed(s, op), 'pat', today)).next, meal);   // (the server's dice: DICE)
            if (gift.pack) s.packs[gift.pack] = (s.packs[gift.pack] || 0) + 1;
            const cards = gift.material ? addStack(s, gift.material, 1, ctx.now) : [];
            return { pet: following(s), meal, ...gift, cards };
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
            // (fireflies are out at night only: T.night.life.fireflies)
            if (spot.night && !nightLife(ctx.now)) throw new Error('The fireflies come out at night.');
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
        // The mine (js/game/mine.js): the hits the server counted on the shared rock of the floor `floor` (`done`: [[cell,
        // n]], each n what was counted), and the cells that gave way that this player hit (`claims`: [[day, cell, n, broke,
        // floor]], from the server, of any floor). A cell's finds are taken once; only the player whose hit broke it gets
        // them, and its Mining XP (the owner, 2026-12-25: "the last hitter gets the rewards", "all to the last hitter").
        // `veins`: [[day, night, cell]], the glowing veins this player's hits broke at night (the server's word): with the
        // cell's claim, its crystal more (rollVein), once as the claim is.
        case 'mineHit': {
            sceneCheck(s, 'mountains');
            const floor = mineFloor(s, op, ctx, (Array.isArray(op.done) ? op.done : op.hits || []).length > 0 || op.blast != null);
            // (`done`: what the server counted on the rock, in quarter hits: up to a whole cell's)
            const done = Array.isArray(op.done) ? cleanHits(op.done.filter((h) => h[1] > 0), 1e6, floor) : cleanHits(op.hits || [], 40, floor);
            if (!done) throw new Error('That is not a way to dig.');
            // (`swings`: what the server counted at the swing's pace; a hit beside a support counts more on the rock)
            const used = Number.isInteger(op.swings) && op.swings >= 0 ? op.swings : done.reduce((a, [, n]) => a + n, 0);
            // dynamite (or a Blasting Charge, a Drill: `tool`, js/game/mineitems.js): one used, the rock it broke
            // (`blasted`: the server's, outside the pace) told with the hits
            const blasted = op.blast != null && Array.isArray(op.blasted) ? op.blasted.filter((h) => Array.isArray(h) && Number.isInteger(h[0]) && Number.isInteger(h[1]) && h[1] > 0) : [];
            const tool = op.blast != null ? op.tool ?? 'dynamite' : null;
            if (tool !== null && !BLAST_KINDS.includes(tool)) throw new Error('That is not a way to dig.');
            if (tool !== null) {
                if (!((s.mining.kit[tool] || 0) > 0)) throw new Error(tool === 'dynamite' ? 'You have no dynamite. The tool shed makes it.' : `You have no ${KIT_NAMES[tool]}. The tool shed makes it.`);
                s.mining.kit[tool]--;
                if (!s.mining.kit[tool]) delete s.mining.kit[tool];
            }
            const was = miningInfo(s.mining.xp).level;
            if (used) s.mining.at = atAfter(s.mining, ctx.now, used);                        // (the pace the server takes the next hits at: hitsAllowed)
            s.mining.hits += used;
            let xp = used * T.mining.xpHit;
            const finds = [];
            const veins = Array.isArray(op.veins) ? op.veins.filter((v) => Array.isArray(v) && v.length === 3 && /^\d{4}-\d{2}-\d{2}$/.test(v[1])) : [];
            // the mine's treasures (js/game/minetreasure.js): what the ones held give, as the save was when the rocks broke (the
            // page told their finds then): the Heart of the Mountain's Fortune (a rock's cards once more, now and then), the
            // Dragon Fossil's Mining XP; and one in a rock this player broke, besides its finds, numbered as a shake's
            // (`serials`, the server's), keeping who found it; a chest's Swift Boots so too (js/game/boots.js: a card)
            const claimed = Array.isArray(op.claims) && op.claims.length > 0;
            // (Fortune: the Heart's, the Prospector's Pan's and the Lucky Brew's, one roll: js/game/mineitems.js fortuneAt)
            const fortune = claimed ? fortuneAt(s, ctx.now) : 0, fossil = claimed ? treasurePct(s, 'mineXpPct', ctx.now) : 0;
            const charm = claimed ? treasurePct(s, 'geodePct', ctx.now) : 0;      // (before the chests: as the page rolled them)
            // (the Fortune Stone held, its level: a rock's cards more times over on the deep floors, js/game/fortune.js)
            const stone = claimed ? stoneLevel(s) : 0;
            const dug = claimed ? claimTreasures(s, op).map((t, k) => ({ ...t, cards: mintTreasure(s, t, Array.isArray(op.serials) ? [op.serials[k]] : null, ctx.now) })) : [];
            logFinds(s, dug.map((t) => t.id));                     // (the Mine log: js/game/minelog.js)
            for (const c of Array.isArray(op.claims) ? op.claims : []) {
                const [day, cell, n, broke, at = 1] = Array.isArray(c) ? c : [];
                if (typeof day !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(day) || !Number.isInteger(cell) || !Number.isInteger(n) || !isFloor(at)) continue;
                const kind = mineLayout(day, at).kinds[cell];
                if (!isRock(kind)) continue;
                const key = gotKey(day, at);
                const got = s.mining.got[key] || (s.mining.got[key] = []);
                if (got.includes(cell)) continue;
                got.push(cell);
                if (!broke) continue;                                       // (a hit on it, not the one that broke it: nothing)
                if (kind === 'gate') continue;                              // (the way down: a ladder, nothing to break, nothing in it)
                // (and the Geode Charm's Geode, after Fortune: js/game/relics.js; a rock's pack now and then, by the Mining
                // level before this move's XP, as the page told it at the break: js/game/mine.js rockPack; the Fortune
                // Stone's more cards before Fortune, and a Fortune Shard now and then after it all: js/game/fortune.js)
                const r = rockFinds(s, day, cell, kind, at, { level: was, stone, fortune, charm, now: ctx.now });
                if (r.stone) s.mining.stoneAdded = (s.mining.stoneAdded || 0) + r.stone;
                s.coins += r.coins;
                for (const [pack, k] of Object.entries(r.packs)) s.packs[pack] = (s.packs[pack] || 0) + k;
                const cards = mintIds(s, r.cards, null, at > 1 ? ['mine', day, cell, at] : ['mine', day, cell], ctx.now);
                countBlock(s, ctx.dateKey);                                  // (for good and for the day: the leaderboard)
                logFinds(s, r.cards);
                s.mining.found[kind] = (s.mining.found[kind] || 0) + 1;
                xp += rockXp(xpOf(kind, at), fossil, s.seed, day, cell, at);
                // (a glowing vein: only the hit that broke it, at night, and only one of that night's veins; the first floor's)
                const vein = at === 1 ? veins.find(([d, night, i]) => d === day && i === cell && veinsOf(day, night).has(cell)) : null;
                let glow = [];
                const packs = { ...r.packs };
                let coins = r.coins;
                if (vein) {
                    const v = rollVein(s.seed, day, cell);
                    glow = mintIds(s, v.cards, null, ['mine-vein', day, cell], ctx.now);
                    logFinds(s, v.cards);
                    s.coins += v.coins;
                    coins += v.coins;
                    for (const [pack, k] of Object.entries(v.packs)) { s.packs[pack] = (s.packs[pack] || 0) + k; packs[pack] = (packs[pack] || 0) + k; }
                    s.mining.veins = (s.mining.veins || 0) + 1;
                    xp += fossilXp(T.mining.veins.xp, fossil, s.seed, 'vein', day, cell);
                }
                const found = dug.filter((t) => t.day === day && t.cell === cell && t.floor === at).flatMap((t) => t.cards);
                finds.push({ day, cell, kind, ...(at > 1 ? { floor: at } : {}), cards: [...cards, ...glow], coins, packs, ...(vein ? { glow } : {}), ...(found.length ? { treasures: found } : {}),
                    ...(r.stone ? { stone: r.stone } : {}), ...(r.shard ? { shard: true } : {}) });     // (the Stone's cards and a shard: the stats page's)
            }
            // (only the last mines' cells are kept, every floor of them: an older one's finds can no longer be claimed)
            const days = [...new Set(Object.keys(s.mining.got).map((k) => k.slice(0, 10)))].sort().reverse().slice(0, T.mining.keepDays);
            for (const k of Object.keys(s.mining.got)) if (!days.includes(k.slice(0, 10))) delete s.mining.got[k];
            // (the day's orders are kept as drawn before this XP by gainMiningXp: js/game/minelog.js)
            const rewards = gainMiningXp(s, xp, ctx.dateKey, ctx.now);
            const now = miningInfo(s.mining.xp);
            return { used, done: [...done, ...blasted], ...(op.blast != null ? { blast: op.blast, blasted: blasted.map(([c]) => c), ...(tool !== 'dynamite' ? { tool } : {}) } : {}), xp, finds, level: now.level, levelUp: now.level > was, ...(rewards.length ? { rewards } : {}) };
        }
        // ---- what the mined things are for (js/game/minework.js; the menus: js/ui/screens/mountains.js)
        // Smelted at the Mountains' smelter: ore (sand, clay) and coal into `n` ingots (glass, bricks), counts like any material.
        case 'smelt': {
            sceneCheck(s, 'mountains');
            const n = op.n ?? 1;
            if (typeof op.item !== 'string') throw new Error('The smelter makes no such thing.');
            if (!Number.isInteger(n) || n < 1 || n > T.mining.smeltMost) throw new Error('That is not a number to smelt.');
            const price = smeltPrice(op.item, n);
            if (!price) throw new Error('The smelter makes no such thing.');
            const st = payState(s, price);
            if (!st.ok) throw new Error(`It takes ${st.needs.map((x) => `${x.need} ${CARDS[x.id].name}`).join(' and ')}.`);
            for (const x of st.needs) takeStack(s, x.id, x.need);
            addStack(s, op.item, n, ctx.now);
            s.mining.smelted += n;
            return { item: op.item, n };
        }
        // Supplies made at the tool shed (held as counts in the save, put down in the mine: minePut, or dynamite: mineHit).
        case 'kitMake': {
            sceneCheck(s, 'mountains');
            const n = op.n ?? 1;
            if (!Number.isInteger(n) || n < 1 || n > T.mining.kitMost) throw new Error('That is not a number to make.');
            const price = kitPrice(op.kind, n);
            if (!price) throw new Error('The tool shed makes no such thing.');
            const st = payState(s, price);
            if (!st.ok) throw new Error(`It takes ${st.needs.map((x) => `${x.need} ${CARDS[x.id].name}`).join(' and ')}.`);
            for (const x of st.needs) takeStack(s, x.id, x.need);
            const made = n * T.mining.kit[op.kind].makes;
            s.mining.kit[op.kind] = (s.mining.kit[op.kind] || 0) + made;
            return { kind: op.kind, made };
        }
        // A pickaxe made at the tool shed (js/game/pickaxes.js): from the one before it (it goes into the new one), at its
        // Mining level, of its cards and coins. The best one held is the one the mine is dug with.
        case 'pickMake': {
            sceneCheck(s, 'mountains');
            const why = pickWhy(s, op.pick);
            if (why) throw new Error(why);
            const price = pickPrice(op.pick);
            for (const [id, n] of Object.entries(price.needs)) takeStack(s, id, n);
            s.coins -= price.coins;
            s.mining.pick = op.pick;
            return { pick: op.pick, coins: price.coins };
        }
        // The Fortune Stone (js/game/fortune.js) made at the tool shed, +1, by a player who holds none (numbered, `serials`:
        // the server's), or the best one held raised a step, of the step's cards and coins. `to`: its level now.
        case 'stoneMake': {
            sceneCheck(s, 'mountains');
            const why = stoneWhy(s);
            if (why) throw new Error(why);
            const had = heldStone(s), next = stoneNext(s);
            for (const [id, n] of Object.entries(next.needs)) takeStack(s, id, n);
            s.coins -= next.coins;
            if (had) {
                had.u = next.to;
                return { to: next.to, coins: next.coins, uid: uidOf(had) };
            }
            const giver = serialGiver(s.serials, op.serials || null);
            const made = mint(STONE, makeRng(hashSeed(s.seed, 'fortune-stone')), giver.next(countOf(STONE)), ctx.now);
            made.u = next.to;
            s.serials = giver.counters;
            const cards = addCards(s, [made], ctx.now);
            return { to: next.to, coins: next.coins, uid: cards[0]?.uid ?? uidOf(made), cards };
        }
        // Supplies put down in today's mine, on the cells the server took (`put`: server/play.js minePutDo), on its floor `floor`.
        case 'minePut': {
            sceneCheck(s, 'mountains');
            mineFloor(s, op, ctx, true);
            if (!Object.hasOwn(THING_CODE, op.kind)) throw new Error('That cannot be put down.');
            const put = Array.isArray(op.put) ? op.put.filter(Number.isInteger) : [];
            if (!put.length) throw new Error('That goes on the dug floor, where nothing is yet.');
            if ((s.mining.kit[op.kind] || 0) < put.length) throw new Error(`You have ${s.mining.kit[op.kind] ? `only ${s.mining.kit[op.kind]}` : 'no'} ${KIT_NAMES[op.kind]}. The tool shed makes them.`);
            s.mining.kit[op.kind] -= put.length;
            if (!s.mining.kit[op.kind]) delete s.mining.kit[op.kind];
            s.mining.put += put.length;
            return { kind: op.kind, put };
        }
        // An item of the deep floors used where the player is, on its floor (js/game/mineitems.js useItem): a Flare (lit
        // once the server put its light on the floor: `lit`, server/play.js mineUseDo), a Rope Ladder (`to`: the floor it
        // goes down to), a Warp Stone, a Miner's Tonic, an Echo Bell, a Lucky Brew (`until`). One used.
        case 'mineUse': {
            sceneCheck(s, 'mountains');
            const floor = mineFloor(s, op, ctx, true);
            if (!USE_KINDS.includes(op.kind)) throw new Error('That cannot be used here.');
            if ((op.day ?? ctx.dateKey) !== ctx.dateKey) throw new Error('A new mine has opened: what you hold is still yours.');
            if (!((s.mining.kit[op.kind] || 0) > 0)) throw new Error(`You have no ${KIT_NAMES[op.kind]}. The tool shed makes it.`);
            const out = useItem(s, op.kind, floor, op, ctx);
            s.mining.kit[op.kind]--;
            if (!s.mining.kit[op.kind]) delete s.mining.kit[op.kind];
            return { kind: op.kind, floor, ...out };
        }
        // Down the shaft to a floor below (js/game/mine.js): open from the floor's Mining level, from the floor above (reached
        // that day), once its way down is broken (`open`: the server's word, server/play.js mineDownDo). Kept for the day
        // (`down`): the floor's hits are taken from this player that day.
        case 'mineDown': {
            sceneCheck(s, 'mountains');
            const floor = op.floor;
            if (!isFloor(floor) || floor < 2) throw new Error('There is no such floor in the mine.');
            const need = floorTune(floor).level;
            if (miningInfo(s.mining.xp).level < need) throw new Error(`The way down opens at Mining level ${need}.`);
            if (!wentDown(s.mining, ctx.dateKey, floor - 1)) throw new Error('Climb down to the floor above it first.');
            if (!op.open) throw new Error(downHidden(floor));
            s.mining.down = { ...s.mining.down, [ctx.dateKey]: Math.max(floor, s.mining.down?.[ctx.dateKey] || 0) };
            for (const d of Object.keys(s.mining.down).sort().reverse().slice(T.mining.keepDays)) delete s.mining.down[d];
            return { floor, day: ctx.dateKey };
        }
        // An order of the day's board filled: its materials given, its coins, Mining XP and its gift (js/game/bonus.js) taken.
        case 'orderFill': {
            sceneCheck(s, 'mountains');
            const b = boardOf(s, ctx.dateKey), shown = boardOrders(s, ctx.dateKey);
            const o = shown[op.slot];
            if (!Number.isInteger(op.slot) || !o) throw new Error('There is no such order.');
            if (op.id !== undefined && op.id !== o.id) throw new Error('The orders have changed. Look at the board again.');   // (a new day's board)
            if (o.done) throw new Error('That order is filled already.');
            const st = payState(s, { coins: 0, needs: o.needs });
            if (!st.ok) throw new Error(`It takes ${st.needs.filter((x) => x.have < x.need).map((x) => `${x.need - x.have} more ${CARDS[x.id].name}`).join(' and ')}.`);
            for (const x of st.needs) takeStack(s, x.id, x.need);
            // (the gifts kept with it: a board kept before they were keeps them from now, as shown)
            s.mining.orders = { ...b, gifts: b.gifts || shown.map((x) => x.gift), done: b.done.map((d, k) => d || k === op.slot) };
            s.coins += o.coins;
            const was = miningInfo(s.mining.xp).level;
            const rewards = gainMiningXp(s, o.xp, ctx.dateKey, ctx.now);
            giveBonus(s, o.gift, ctx.now);
            s.mining.filled++;
            const lv = miningInfo(s.mining.xp).level;
            const player = gainPlayerXp(s, orderPlayerXp(s));          // (player XP too: B37, js/game/levelups.js)
            return { slot: op.slot, id: o.id, coins: o.coins, xp: o.xp, gift: o.gift, level: lv, levelUp: lv > was, player, ...(rewards.length ? { rewards } : {}) };
        }
        // One order of the day's board drawn again: the first of a day free, then T.mining.orders.reroll coins.
        case 'orderReroll': {
            sceneCheck(s, 'mountains');
            const b = boardOf(s, ctx.dateKey);
            if (!Number.isInteger(op.slot) || op.slot < 0 || op.slot >= b.ids.length) throw new Error('There is no such order.');
            if (op.id !== undefined && op.id !== b.ids[op.slot]) throw new Error('The orders have changed. Look at the board again.');
            if (b.done[op.slot]) throw new Error('That order is filled already.');
            const cost = rerollCost(s, ctx.dateKey);
            if (s.coins < cost) throw new Error(`You need ${cost - s.coins} more coins.`);
            s.coins -= cost;
            s.mining.orders = rerolled(s, ctx.dateKey, op.slot);
            return { slot: op.slot, id: s.mining.orders.ids[op.slot], coins: cost };
        }
        // Materials sold to the scrap cart: a quarter of their Market worth each.
        case 'scrapSell': {
            sceneCheck(s, 'mountains');
            if (typeof op.id !== 'string') throw new Error('The cart takes only materials.');
            const n = op.n ?? 1;
            const each = scrapPrice(op.id);
            if (!each) throw new Error('The cart takes only materials.');
            if (!Number.isInteger(n) || n < 1 || n > T.mining.scrapMost) throw new Error('That is not a number to sell.');
            if (heldOf(s, op.id) < n) throw new Error(`You have ${heldOf(s, op.id)} ${CARDS[op.id].name}.`);
            if (jewelOf(s) === op.id) throw new Error('You are wearing that.');
            takeStack(s, op.id, n);
            s.coins += each * n;
            s.mining.scrapped += each * n;
            return { id: op.id, n, coins: each * n };
        }
        // A Geode opened: a gem, or it breaks into a rock material of a lower tier. The Geode is used up.
        // (at the geode cutter in the Mountains, for coins)
        case 'openGeode': {
            // `id`: the Geode (none said) or the Small Geode, each at its own price, by its own odds and count of draws.
            // At the geode cutter only, the Mountains open or shut (the owner's word, 2026-12-25: opened nowhere else).
            sceneCheck(s, 'mountains');
            const g = geodeNext(s, op);
            if (!g) throw new Error('The geode cutter cracks no such thing.');
            if (!heldOf(s, g.cut.id)) throw new Error(g.cut.id === 'geode' ? 'You have no Geode.' : 'You have no Small Geode.');
            const price = g.cut.coins;
            if (s.coins < price) throw new Error(`The geode cutter asks ${price} coins.`);
            s.coins -= price;
            s.counters[g.cut.counter] = g.no + 1;
            takeStack(s, g.cut.id);
            const rng = makeRng(hashSeed(s.seed, `${g.cut.id}-mint`, g.no));
            const giver = serialGiver(s.serials, op.serials || null);
            const made = mint(g.got.id, rng, giver.next(countOf(g.got.id)), ctx.now);
            s.serials = giver.counters;
            return { id: g.cut.id, gem: g.got.gem, coins: price, cards: addCards(s, [made], ctx.now) };
        }
        case 'pickGift': {
            const ev = eventAt(ctx.now);
            if (!ev) throw new Error('There are no gifts now.');
            const gift = giftAt(ev, op.scene, op.slot, op.gen);
            if (!gift) throw new Error('There is no such gift.');
            sceneCheck(s, op.scene);                     // (only on a map the player has opened)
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
            if (stockLeft(s, ev, item, ctx.now) <= 0) throw new Error('You have bought all you may of that this week.');
            const price = priceOf(ev, item, ctx.dateKey);
            if (rec.flakes < price) throw new Error(`You need ${price - rec.flakes} more ${ev.currency.toLowerCase()}.`);
            const out = { item: item.id, price, cards: [] };
            if (item.kind === 'pack') {
                s.packs[item.pack] = (s.packs[item.pack] || 0) + 1;
                out.pack = item.pack;
            } else if (item.kind === 'hat') {
                if (s.closet.includes(item.hat)) throw new Error('You have it already.');
                s.closet = [...s.closet, item.hat];
                s.hat = item.hat;
            } else if (item.kind === 'item') {
                s.items[item.item] = (s.items[item.item] || 0) + 1;
            } else {
                const id = shopCard(item);
                if (!id) throw new Error('That cannot be bought.');
                const rng = makeRng(hashSeed(diceSeed(s, op), 'event-buy', s.counters.buy || 0));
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
                const rng = makeRng(hashSeed(diceSeed(s, op), 'night-buy', s.counters.buy || 0));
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
        // ---- night life's own (js/game/nightlife.js): each a player's own, so many a night; what it gives is the move's
        // dice (the server's: DICE in server/play.js)
        // A moonleaf walked into in the Forest: a Moonleaf, Nightshade or Rare Petals.
        case 'leafPick': {
            if (!nightLife(ctx.now)) throw new Error('Moonleaf glows at night only.');
            sceneCheck(s, 'forest');
            const key = nightKey(ctx.now);
            if (!leavesOut(s, ctx.now).some((l) => l.spot === op.spot)) throw new Error('Nothing grows there now.');
            const id = leafFind(makeRng(hashSeed(diceSeed(s, op), 'moonleaf', key, op.spot)));
            const rec = nightRec(s, key);
            rec.leaf = [...(rec.leaf || []), op.spot];
            return { spot: op.spot, cards: addStack(s, id, 1, ctx.now) };
        }
        // A moth caught by a lamp of the Plaza or the outpost: a little Stardust.
        case 'mothCatch': {
            if (!nightLife(ctx.now)) throw new Error('The moths come out at night.');
            sceneCheck(s, op.scene);
            if (mothsLeft(s, ctx.now) <= 0) throw new Error('No more moths tonight.');
            if (!mothsOut(s, ctx.now, op.scene).some((m) => m.lamp === op.lamp)) throw new Error('It flew off.');
            const key = nightKey(ctx.now);
            const dust = mothDust(makeRng(hashSeed(diceSeed(s, op), 'moth', key, op.scene, op.lamp)));
            s.dust = (s.dust || 0) + dust;
            const rec = nightRec(s, key);
            rec.moths = [...(rec.moths || []), `${op.scene}.${op.lamp}`];
            return { scene: op.scene, lamp: op.lamp, dust, left: mothsLeft(s, ctx.now) };
        }
        // A shooting star tapped while it crossed the sky over the Lake or the River (`star`: its turn): XP of a kind
        // the dice draw. The server takes the tap a little after it is gone (T.night.life.stars.graceMs: the way there).
        case 'starCatch': {
            if (!nightLife(ctx.now)) throw new Error('Shooting stars come at night.');
            const st = starAt(op.star);
            if (!st) throw new Error('That was no shooting star.');
            sceneCheck(s, st.scene);
            if (ctx.now < st.from || ctx.now > st.until + T.night.life.stars.graceMs) throw new Error('It is gone.');
            if (starCaught(s, ctx.now, op.star)) throw new Error('You caught that one.');
            if (starsLeft(s, ctx.now) <= 0) throw new Error('No more stars tonight.');
            const got = starRoll(s, op);
            const rec = nightRec(s, nightKey(ctx.now));
            rec.stars = [...(rec.stars || []), op.star];
            if (!got) return { star: op.star, kind: null, xp: 0, cards: [] };
            const out = { star: op.star, kind: got.kind, xp: got.xp, cards: [] };
            if (got.kind === 'player') out.player = gainPlayerXp(s, got.xp);
            // (Luck XP: its levels' prizes are paid by applyOp after the move, js/game/luck.js earnLuck)
            else if (got.kind === 'luck') s.luck = { paid: 1, ...s.luck, xp: Math.max(0, Math.floor(s.luck?.xp) || 0) + got.xp };
            else if (got.kind === 'mining') {
                const was = miningInfo(s.mining.xp).level;
                const rewards = gainMiningXp(s, got.xp, ctx.dateKey, ctx.now);
                const lv = miningInfo(s.mining.xp).level;
                Object.assign(out, { level: lv, levelUp: lv > was ? lv : null, ...(rewards.length ? { rewards } : {}) });
            }
            else if (got.kind === 'fishing') {
                // (as the old fisher's: the fishing levels it reaches give what their track gives, its cards numbered here)
                const ids = trackIds(s, got.xp);
                const m = gainMastery(s, got.xp, ctx.dateKey);
                out.cards = mintIds(s, ids, op.serials || null, ['star-mint', op.star], ctx.now);
                Object.assign(out, { level: m.level, levelUp: m.levelUp, rewards: m.rewards });
            }
            return out;
        }
        // A trade with the travelling merchant here now (js/game/merchant.js): what the offer asks is
        // taken (coins, packs, and fish or found materials, picked by cardsToGive), and what it gives is added.
        // `times`: the trade made so many times over at once (none said: once), all of them or none.
        case 'merchantTrade': {
            if (!isOpen(s, 'merchants')) throw new Error(`The travelling merchants come to you from level ${unlockLevel('merchants')}.`);
            const v = merchantAt(ctx.now, T.merchants.graceMs);
            if (!v || v.id !== op.visit) throw new Error('The merchant has moved on.');
            sceneCheck(s, v.scene);
            // (what it asks, less with the Golden Scales held: pricedFor)
            const offer = pricedFor(s, offersOf(v, s.seed).find((o) => o.id === op.offer));
            if (!offer) throw new Error('The merchant has no such thing for you.');
            const left = tradesLeft(s, v, offer);
            if (left <= 0) throw new Error('You have taken all you may of that.');
            const times = op.times ?? 1;
            if (!Number.isInteger(times) || times < 1) throw new Error('That is not a number of times.');
            if (times > left) throw new Error(`You may take that ${left} more ${left === 1 ? 'time' : 'times'}.`);
            const coins = (offer.give.coins || 0) * times;
            if (s.coins < coins) throw new Error(`You need ${coins - s.coins} more coins.`);
            const [packIn, packsPer] = offer.give.packs || [];
            const packsN = packsPer * times;
            if (packIn && !((s.packs[packIn] || 0) >= packsN)) throw new Error(packsN === 1 ? `You need 1 ${T.packs[packIn].name}.` : `You need ${packsN} ${T.packs[packIn].name}s.`);
            const isPick = (x) => x && typeof x === 'object' && !Array.isArray(x) && Object.keys(x).length <= PICK_MOST && Object.entries(x).every(([id, n]) => isStack(id) && Number.isInteger(n) && n > 0);
            if (op.cards != null && !isPick(op.cards)) throw new Error('Those are not cards to trade.');
            const given = cardsToGive(s, offer, op.cards ?? null, times);
            if (given === false) throw new Error('Those cards are not what the merchant asks for.');
            if (!given) throw new Error('You do not have enough to trade.');
            const get = offer.get;
            if (get.item && T.items[get.item]?.relic && (times > 1 || s.items[get.item] > 0)) throw new Error('You have it already.');
            s.coins -= coins;
            if (packIn && (s.packs[packIn] -= packsN) <= 0) delete s.packs[packIn];
            takeUse(s, given);
            const no = s.counters.merchant || 0;
            const each = Array.from({ length: times }, (_, k) => k);
            const out = { offer: offer.id, times, given: Object.values(given).reduce((a, n) => a + n, 0), cards: [] };
            const packs = each.flatMap((k) => (get.mystery ? [mysteryPack(diceSeed(s, op), no + k)] : Array(get.pack ? get.n || 1 : 0).fill(get.pack))).filter(Boolean);
            for (const pack of packs) s.packs[pack] = (s.packs[pack] || 0) + 1;
            if (packs.length) { out.pack = packs[0]; out.packs = packs; }
            if (get.bait) { s.fishing.bait[get.bait[0]] = (s.fishing.bait[get.bait[0]] || 0) + get.bait[1] * times; out.bait = get.bait; }
            if (get.item) { s.items[get.item] = (s.items[get.item] || 0) + times; out.item = get.item; }
            if (get.coins) { s.coins += get.coins * times; out.coins = get.coins * times; }
            const ids = each.map((k) => cardGot(s, offer, k, diceSeed(s, op))).filter(Boolean);
            if (ids.length) {
                const giver = serialGiver(s.serials, op.serials || null);
                const made = ids.map((id, k) => mint(id, makeRng(hashSeed(diceSeed(s, op), 'merchant-mint', no + k)), giver.next(countOf(id)), ctx.now));
                for (const card of made) if (CARDS[card.id].kind === 'treasure') card.by = profileOf(s).name;      // (a treasure keeps who got it)
                s.serials = giver.counters;
                out.cards = addCards(s, made, ctx.now);
            }
            s.counters.merchant = no + times;
            if (s.merchant?.visit !== v.id) s.merchant = { visit: v.id, bought: {} };
            s.merchant.bought[offer.id] = (s.merchant.bought[offer.id] || 0) + times;
            return out;
        }
        // ---- the casino (js/game/casino.js): chips for coins and back, and the games, played with chips.
        // A game's luck is the server's (op.luck): without it the move is refused.
        case 'casinoBuy': {
            casinoOpen(s);
            const n = op.n;
            if (!Number.isInteger(n) || n < 1) throw new Error('That is not a number of chips.');
            const coins = n * T.casino.chipCoins;
            if (s.coins < coins) throw new Error(`You need ${coins - s.coins} more coins.`);
            s.coins -= coins;
            s.casino.chips += n;
            return { chips: n, coins };
        }
        // A drink at the bar upstairs, for chips: in hand for a while (one at a time: a new one takes its place).
        case 'casinoDrink': {
            casinoOpen(s);
            const B = T.casino.bar;
            const d = Object.hasOwn(B.drinks, op.drink) ? B.drinks[op.drink] : null;
            if (!d) throw new Error('The bar does not serve that.');
            if (s.casino.chips < d.chips) throw new Error(`${d.name} costs ${d.chips} chips.`);
            s.casino.chips -= d.chips;
            s.casino.drink = { id: op.drink, until: (ctx.now ?? Date.now()) + B.ms };
            return { drink: op.drink, chips: d.chips };
        }
        case 'casinoCash': {
            casinoOpen(s);
            // (as many as there may be today, with no `n`; a day's chips cashed out are at most the cap)
            const left = canCash(s, ctx.dateKey);
            if (!left) throw new Error('You have cashed out all the chips you can today: more tomorrow.');
            const n = op.n ?? Math.min(s.casino.chips, left);
            if (!Number.isInteger(n) || n < 1) throw new Error('That is not a number of chips.');
            if (n > s.casino.chips) throw new Error('You do not have that many chips.');
            if (n > left) throw new Error(`You can cash out ${left} more chips today.`);
            const coins = n * T.casino.chipCoins;
            const today = casinoToday(s, ctx.dateKey);
            today.chips -= n;
            today.cashed += n;
            s.coins += coins;
            return { chips: n, coins };
        }
        // A coin flip: `call` heads or tails with a `bet`; then, with a pot on the table, `again` (flip it
        // all once more) or `take` (it goes to the chips). The last flip a pot may have takes it by itself.
        case 'casinoFlip': {
            casinoOpen(s);
            const F = T.casino.flip;
            const c = s.casino;
            if (op.take) {
                if (!c.flip) throw new Error('There is nothing on the table.');
                const pot = c.flip.pot;
                c.chips += pot;
                casinoPaid(s, ctx.dateKey, 'flip', c.flip.bet ?? 0, pot, c.flip.d || ctx.dateKey);
                c.flip = null;
                return { took: pot };
            }
            if (op.call !== 'heads' && op.call !== 'tails') throw new Error('Call heads or tails.');
            let stake;
            if (op.again) {
                if (!c.flip) throw new Error('There is nothing on the table to flip again.');
                stake = c.flip.pot;
            } else {
                if (c.flip) throw new Error('Take the pot on the table, or flip it again.');
                if (!betOk(op.bet, F.bet)) throw new Error(`A bet is ${F.bet[0]} to ${F.bet[1]} chips.`);
                if (c.chips < op.bet) throw new Error('You do not have that many chips.');
                stake = op.bet;
            }
            const [x] = luckFor(op, 1);
            // (a Luck level: the side called is a little likelier, at most T.luck.casino.most points: js/game/luck.js)
            const e = luckPts(s, 'casino') / 100;
            const side = e > 0 ? ((op.call === 'heads' ? x < 0.5 + e : x >= 0.5 - e) ? op.call : op.call === 'heads' ? 'tails' : 'heads') : x < 0.5 ? 'heads' : 'tails';
            const n = op.again ? c.flip.n + 1 : 1;
            const bet = op.again ? c.flip.bet ?? 0 : stake;          // (the round's stake: what the leaderboard counts)
            const day = (op.again && c.flip.d) || ctx.dateKey;         // (and the day it was put down: the round counts there)
            if (!op.again) { c.chips -= stake; casinoStaked(s, ctx.dateKey, stake); }
            if (side !== op.call) {
                c.flip = null;
                casinoPaid(s, ctx.dateKey, 'flip', bet, 0, day);
                return { side, won: false, lost: stake };
            }
            const pot = payOf(stake, F.pays);
            if (n >= F.most) {
                c.chips += pot;
                c.flip = null;
                casinoPaid(s, ctx.dateKey, 'flip', bet, pot, day);
                return { side, won: true, pot, n, took: pot };
            }
            c.flip = { pot, n, bet, d: day };
            return { side, won: true, pot, n };
        }
        case 'casinoSlots': {
            casinoOpen(s);
            const S = T.casino.slots;
            if (!betOk(op.bet, S.bet)) throw new Error(`A bet is ${S.bet[0]} to ${S.bet[1]} chips.`);
            if (s.casino.chips < op.bet) throw new Error('You do not have that many chips.');
            const reels = luckFor(op, 3).map(reelOf);
            const { times, line } = slotsPay(reels);
            const win = payOf(op.bet, times);
            s.casino.chips += win - op.bet;
            casinoStaked(s, ctx.dateKey, op.bet);
            casinoPaid(s, ctx.dateKey, 'slots', op.bet, win);
            return { reels, line, times, win, bet: op.bet };
        }
        // The shell game: the gem was hidden before the cups were moved, so there is nothing to follow.
        case 'casinoShell': {
            casinoOpen(s);
            const S = T.casino.shell;
            if (!betOk(op.bet, S.bet)) throw new Error(`A bet is ${S.bet[0]} to ${S.bet[1]} chips.`);
            if (![0, 1, 2].includes(op.cup)) throw new Error('Pick one of the three cups.');
            if (s.casino.chips < op.bet) throw new Error('You do not have that many chips.');
            const [x] = luckFor(op, 1);
            // (a Luck level: the cup picked holds it in a third of the numbers and the luck's points more)
            const e = luckPts(s, 'casino') / 100;
            const gem = e > 0 && (x - op.cup / 3 + 1) % 1 < 1 / 3 + e ? op.cup : Math.min(2, Math.floor(x * 3));
            const win = gem === op.cup ? payOf(op.bet, S.pays) : 0;
            s.casino.chips += win - op.bet;
            casinoStaked(s, ctx.dateKey, op.bet);
            casinoPaid(s, ctx.dateKey, 'shell', op.bet, win);
            return { gem, cup: op.cup, win, bet: op.bet };
        }
        // The Wheel of Fortune: paid with chips, or `free` once a day (the server says whether the
        // account has a confirmed email: op.verified).
        case 'casinoWheel': {
            casinoOpen(s);
            const W = T.casino.wheel;
            // a spin can be bet several times over (W.times): it costs that many times more, and pays that many times more
            const times = op.free || op.times === undefined ? 1 : op.times;
            if (!W.times.includes(times)) throw new Error(`A spin is bet ${W.times.join(', ')} times over.`);
            if (op.free) {
                if (op.verified !== true) throw new Error('The free spin is for players who have confirmed their email.');
                if (!freeSpin(s, ctx.dateKey)) throw new Error('Your free spin is used today. Come back tomorrow.');
            } else if (s.casino.chips < W.cost * times) throw new Error(`A spin costs ${W.cost * times} chips.`);
            const [x] = luckFor(op, 1);
            const slice = sliceOf(x);
            const prize = W.slices[slice];
            if (op.free) s.casino.spun = ctx.dateKey;
            else s.casino.chips -= W.cost * times;
            if (prize.chips) s.casino.chips += prize.chips * times;
            if (prize.pack) s.packs[prize.pack] = (s.packs[prize.pack] || 0) + times;
            if (!op.free) casinoStaked(s, ctx.dateKey, W.cost * times);
            casinoPaid(s, ctx.dateKey, 'wheel', op.free ? 0 : W.cost * times, (prize.chips || 0) * times);
            return { slice, prize, times, free: !!op.free };
        }
        // ---- upstairs. Roulette: `bets` { spot: chips } (js/game/casino.js SPOTS), on as many spots as the
        // table has room for; all of them together are the spin's bet.
        case 'casinoRoulette': {
            casinoOpen(s);
            const R = T.casino.roulette;
            const bets = op.bets && typeof op.bets === 'object' && !Array.isArray(op.bets) ? Object.entries(op.bets) : [];
            if (!bets.length || bets.length > R.spots) throw new Error(`Put chips on 1 to ${R.spots} places on the table.`);
            for (const [spot, n] of bets) {
                if (!Object.hasOwn(SPOTS, spot)) throw new Error('There is no such bet on the table.');
                if (!Number.isInteger(n) || n < 1) throw new Error('A bet is a whole number of chips.');
            }
            const total = bets.reduce((t, [, n]) => t + n, 0);
            stake(s, total, R.bet);
            const [x] = luckFor(op, 1);
            const number = numberOf(x);
            const wins = Object.fromEntries(bets.map(([spot, n]) => [spot, payOf(n, roulettePays(spot, number))]).filter(([, w]) => w));
            const win = Object.values(wins).reduce((t, w) => t + w, 0);
            s.casino.chips += win;
            casinoStaked(s, ctx.dateKey, total);
            casinoPaid(s, ctx.dateKey, 'roulette', total, win);
            return { number, wins, win };
        }
        // Twenty-One: `bet` deals two cards to the player and one up to the dealer. Then `casinoHit` (one more
        // card: over 21 loses, 21 stands by itself) or `casinoStand` (the dealer draws to 17 or more). Nearer 21
        // wins twice the bet; 21 in the first two cards 2.2 times; the same total gives the bet back. The
        // dealer's second card is drawn when they play: nothing on the page shows it before.
        case 'casinoDeal': {
            casinoOpen(s);
            const c = s.casino;
            if (c.bj) throw new Error('Finish the hand on the table first.');
            stake(s, op.bet, T.casino.twentyOne.bet);
            casinoStaked(s, ctx.dateKey, op.bet);
            const [a, b, u, hole] = luckFor(op, 4).map(cardOf);
            const me = [a, b];
            if (isNatural(me)) {
                const dealer = [u, hole];
                const win = isNatural(dealer) ? op.bet : payOf(op.bet, T.casino.twentyOne.natural);
                c.chips += win;
                casinoPaid(s, ctx.dateKey, 'twentyone', op.bet, win);
                return { me, dealer, win, natural: true, done: true };
            }
            c.bj = { bet: op.bet, me, up: u, d: ctx.dateKey };
            return { me, up: u, done: false };
        }
        case 'casinoHit': {
            casinoOpen(s);
            const c = s.casino;
            if (!c.bj) throw new Error('There is no hand on the table.');
            const l = luckFor(op, 13);
            c.bj.me = [...c.bj.me, cardOf(l[0])];
            const total = handTotal(c.bj.me);
            if (total > 21) {
                const out = { me: c.bj.me, bust: true, win: 0, done: true };
                casinoPaid(s, ctx.dateKey, 'twentyone', c.bj.bet, 0, c.bj.d || ctx.dateKey);
                c.bj = null;
                return out;
            }
            if (total === 21) return { ...twentyOneEnd(s, ctx, l.slice(1)), hit: true };
            return { me: c.bj.me, done: false };
        }
        case 'casinoStand': {
            casinoOpen(s);
            if (!s.casino.bj) throw new Error('There is no hand on the table.');
            return twentyOneEnd(s, ctx, luckFor(op, 12));
        }
        // High or low: `bet` turns a card up; then `guess` 'hi' or 'lo' for the next (the same rank loses):
        // right, the pot grows by what the guess's chance pays, less the house's share; `take` it after a
        // right guess. The last guess a round may have takes it by itself.
        case 'casinoHiLo': {
            casinoOpen(s);
            const H = T.casino.hilo;
            const c = s.casino;
            if (op.take) {
                if (!c.hl || c.hl.n < 1) throw new Error('There is nothing to take yet.');
                const pot = c.hl.pot;
                c.chips += pot;
                casinoPaid(s, ctx.dateKey, 'hilo', c.hl.bet, pot, c.hl.d || ctx.dateKey);
                c.hl = null;
                return { took: pot };
            }
            if (op.guess === undefined) {
                if (c.hl) throw new Error('Guess the next card, or take the pot.');
                stake(s, op.bet, H.bet);
                casinoStaked(s, ctx.dateKey, op.bet);
                const [x] = luckFor(op, 1);
                c.hl = { bet: op.bet, card: cardOf(x), pot: op.bet, n: 0, d: ctx.dateKey };
                return { card: c.hl.card };
            }
            if (!c.hl) throw new Error('Turn a card up first.');
            if (op.guess !== 'hi' && op.guess !== 'lo') throw new Error('Guess higher or lower.');
            const rank = rankOf(c.hl.card);
            if (!hiloWins(rank, op.guess)) throw new Error(op.guess === 'hi' ? 'Nothing is higher.' : 'Nothing is lower.');
            const [x] = luckFor(op, 1);
            const next = cardOf(x);
            const right = op.guess === 'hi' ? rankOf(next) > rank : rankOf(next) < rank;
            if (!right) {
                const lost = c.hl.pot;
                casinoPaid(s, ctx.dateKey, 'hilo', c.hl.bet, 0, c.hl.d || ctx.dateKey);
                c.hl = null;
                return { card: next, right: false, lost };
            }
            const pot = hiloPot(c.hl.pot, rank, op.guess, c.hl.bet);
            const n = c.hl.n + 1;
            if (n >= H.most) {
                c.chips += pot;
                casinoPaid(s, ctx.dateKey, 'hilo', c.hl.bet, pot, c.hl.d || ctx.dateKey);
                c.hl = null;
                return { card: next, right: true, pot, took: pot };
            }
            c.hl = { ...c.hl, card: next, pot, n };
            return { card: next, right: true, pot };
        }
        // The dice: the player's two dice and the dealer's. A `bet` `on` 'beat' wins when the player's are
        // higher (the same is the house's); `on` 'doubles' when the player's two dice are the same.
        case 'casinoDice': {
            casinoOpen(s);
            const D = T.casino.dice;
            if (op.on !== 'beat' && op.on !== 'doubles') throw new Error('Bet on beating the dealer, or on doubles.');
            stake(s, op.bet, D.bet);
            const l = luckFor(op, 4);
            let [a, b, c, d] = l.map((x) => Math.min(6, Math.floor(x * 6) + 1));
            // (a Luck level: a roll that lost may be turned, so a win is the luck's points likelier: the dice swapped with
            // the dealer's (a tie stays a tie), or the second die made the first's. Its number is mixed out of the rolls')
            const e = luckPts(s, 'casino') / 100;
            if (e > 0) {
                const y = casinoLuckOf(Math.floor(l[0] * 4294967296) ^ Math.floor(l[3] * 4294967296));
                if (op.on === 'beat' && a + b < c + d && y < e / (575 / 1296)) [a, b, c, d] = [c, d, a, b];
                else if (op.on === 'doubles' && a !== b && y < e / (5 / 6)) b = a;
            }
            const won = op.on === 'beat' ? a + b > c + d : a === b;
            const win = won ? payOf(op.bet, op.on === 'beat' ? D.beat : D.doubles) : 0;
            s.casino.chips += win;
            casinoStaked(s, ctx.dateKey, op.bet);
            casinoPaid(s, ctx.dateKey, 'dice', op.bet, win);
            return { me: [a, b], dealer: [c, d], win };
        }
        // The creature duel: the player puts down one of their creatures (`uid`; its stats do not count and it
        // is never lost). The dealer draws an element, all four alike, and one of their creatures of the same
        // tier: the element that beats the other wins, otherwise a die each (an even chance).
        case 'casinoDuel': {
            casinoOpen(s);
            // (or, with `lend` an element, the house lends its creature of that element)
            const lent = op.lend !== undefined;
            if (lent && !ELEMENTS.includes(op.lend)) throw new Error('The house lends a creature of fire, water, earth or air.');
            const card = lent ? { id: houseCreature(op.lend) } : s.cards[op.uid];
            const def = card && CARDS[card.id];
            if (!def || def.kind !== 'creature') throw new Error('Put down one of your creatures.');
            stake(s, op.bet, T.casino.duel.bet);
            const [e, p, coin, face] = luckFor(op, 4);
            const element = ELEMENTS[Math.min(3, Math.floor(e * 4))];
            const creatures = Object.values(CARDS).filter((c) => c.kind === 'creature' && c.element === element);
            const same = creatures.filter((c) => c.rarity === def.rarity);
            const pool = same.length ? same : creatures;
            const theirs = pool[Math.min(pool.length - 1, Math.floor(p * pool.length))].id;
            const by = T.beats[def.element] === element ? 'element' : T.beats[element] === def.element ? 'element' : 'dice';
            const won = by === 'element' ? T.beats[def.element] === element : coin < 0.5 + luckPts(s, 'casino') / 100;      // (a Luck level: the dice-off a little likelier)
            // the dice shown: two different faces, the winner's higher (one of the 15 ways, from `face`)
            let dice = null;
            if (by === 'dice') {
                const k = Math.min(14, Math.floor(face * 15));
                let hi = 2;
                let left = k;
                while (left >= hi - 1) { left -= hi - 1; hi++; }
                dice = won ? [hi, left + 1] : [left + 1, hi];
            }
            const win = won ? payOf(op.bet, T.casino.duel.pays) : 0;
            s.casino.chips += win;
            casinoStaked(s, ctx.dateKey, op.bet);
            casinoPaid(s, ctx.dateKey, 'duel', op.bet, win);
            return { mine: card.id, theirs, element, by, dice, win };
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
        // a whole row (`kind` 'row', `id` 'common', 'gold:rare') or family page ('family', 'wings') of the Library's
        // Index, claimed there: its packs or Stardust, once (js/game/book.js; it never pays by itself)
        case 'bookClaim': {
            return { book: claimBook(s, op.kind, op.id) };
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
        // the letters whose prize was claimed, thrown away (the mailbox closed). (A prize is never paid twice by its
        // letter: each is kept paid elsewhere, fishing.won, casino.won, forest.claimed, the event's end.)
        case 'dropClaimed': {
            const n = s.letters.length;
            s.letters = s.letters.filter((l) => !l.claimed);
            return { n: n - s.letters.length };
        }
        // the mailbox's Delete all: every letter but those still holding a prize (never lost so), or only those of
        // `kinds` (the senders the mailbox's filter shows), and none written after `upTo` (come while it asked: unseen).
        // @returns { n } letters gone
        case 'dropLetters': {
            const kinds = op.kinds ?? null, upTo = op.upTo ?? Infinity;
            if (kinds !== null && !(Array.isArray(kinds) && kinds.length <= 20 && kinds.every((k) => typeof k === 'string'))) throw new Error('No such letters.');
            if (typeof upTo !== 'number' || Number.isNaN(upTo)) throw new Error('No such letters.');
            const n = s.letters.length;
            s.letters = s.letters.filter((l) => l.held || l.at > upTo || (kinds && !kinds.includes(l.kind)));
            return { n: n - s.letters.length };
        }
        // the prize a letter holds (the one written at `at`, of `kind`), or of every letter holding one
        // when none is named: its packs and coins go to the player. @returns { n letters, coins, packs }
        case 'claimLetter': {
            // (one letter: its time and kind, and its leaderboard's tab: a day's prizes come in the same moment)
            const all = op.at == null;
            const out = { n: 0, coins: 0, chips: 0, dust: 0, packs: {} };
            const cards = [];
            s.letters = s.letters.map((l) => {
                if (!l.held || (!all && (l.at !== op.at || l.kind !== op.kind || (op.board != null && l.board !== op.board)))) return l;
                out.n += 1;
                const coins = Number.isInteger(l.coins) && l.coins > 0 ? Math.min(l.coins, 1e9) : 0;
                s.coins += coins;
                out.coins += coins;
                const dust = Number.isInteger(l.dust) && l.dust > 0 ? Math.min(l.dust, 1e9) : 0;          // (a prize of the Deep: Stardust)
                s.dust += dust;
                out.dust += dust;
                const chips = Number.isInteger(l.chips) && l.chips > 0 ? Math.min(l.chips, 1e9) : 0;      // (a casino prize: chips)
                s.casino.chips += chips;
                out.chips += chips;
                for (const [id, n] of Object.entries(l.packs && typeof l.packs === 'object' ? l.packs : {})) {
                    if (!T.packs[id] || !Number.isInteger(n) || n < 1 || n > 100) continue;
                    s.packs[id] = (s.packs[id] || 0) + n;
                    out.packs[id] = (out.packs[id] || 0) + n;
                }
                // (a relic the Giant dropped: made and numbered when the letter was written, js/game/giantrelics.js)
                const r = l.relic;
                if (r && typeof r === 'object' && CARDS[r.id]?.source === 'giant' && Number.isInteger(r.n) && r.n > 0 && !s.cards[uidOf(r)]) {
                    const [got] = addCards(s, [{ id: r.id, n: r.n, q: {}, xp: 0, at: Number.isFinite(r.at) ? r.at : ctx.now, ...(typeof r.by === 'string' ? { by: r.by.slice(0, 40) } : {}) }], ctx.now);
                    cards.push({ uid: got.uid, id: r.id, n: r.n, isNew: got.isNew });
                }
                return { ...l, held: false, claimed: true, read: true };
            });
            if (!out.n) throw new Error(all ? 'There is nothing to claim.' : 'That letter holds nothing to claim.');
            return cards.length ? { ...out, cards } : out;
        }
        default:
            throw new Error(`unknown op: ${op.type}`);
    }
}
