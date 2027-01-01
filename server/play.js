// The server's side of the game. The browser sends moves; this runs them through the same rules
// (js/game/ops.js) on the server's copy of the save, with the server's clock and the database's card
// numbers, and sends the save back. The browser never writes a save, so it cannot give itself anything.
//
// It runs in a Supabase Edge Function (server/edge.js) and, with a stand-in database, in the tests
// and the browser walk-through. `db` is:
//   lock(user, now, fresh)  -> { data, rev, inline, owed? } with the row locked for this request, or null when another
//                              request for the same player is running. `fresh()` makes a first save. `data` is
//                              the whole save, its cards read from their rows (js/game/cardrows.js); `inline`
//                              when they were still in the save itself (a save from before cards had rows).
//                              `owed`, if there: the Market already settled and what it keeps for the player read
//                              in the same trip (marketSweep + marketOwed; null when that failed).
//   mint(user, counts)      -> the next shared number of each count (a card design, or a design's golden
//                              or rainbow cards: countOf in js/game/cards.js), recorded as that player's
//   write(user, rest, rev, { put, drop, fresh }) -> stores the save without its cards (`rest`), and of its cards
//                              only those that changed (put: new or changed, drop: gone; fresh: all its rows
//                              made anew, put holding every card), marks the Market's `owed` ids given, frees the
//                              lock, and gives the new rev
//   unlock(user)            -> frees the lock without storing
//   forestSpots()           -> { spot: { gen, gone } } for every Forest spot that was ever fought (gone: ms)
//   forestTake(spot, gen, now, respawnMs) -> true when this player got that creature, false when it is gone
//   forestJoins(boss)       -> [{ attempt, user, name, unit, at }]: who joined that boss
//   forestBoss(now)         -> { n, start, cut }: the record of the last boss, turned to `now` (bossTurn)
//   forestBossCut(ms)       -> takes `ms` off the wait for the next boss (a Forest win)
//   forestJoin({ boss, attempt, user, name, unit, now, party, waitMs }) -> true when the player is in that attempt
//   giftSpots(event)        -> { '<scene>.<slot>': { gen, gone } } for every gift slot of that event ever taken
//   giftTake(slot, gen, now, respawnMs) -> true when this player got that gift ('<event>/<scene>.<slot>'), false when it is gone
//   seen(user, now)         -> notes that the player's page asked just now (who is online, for the sparkles' regrowing)
//   onlineSince(since)      -> how many players were seen since then
//   otterSet(user, row)     -> the player's fisher otter at work for everybody to see: { name, rarity, skin, since, fullAt }, or null (none)
//   statsAdd(user, day, rows) -> counts what happened in a request, for the owner's stats page (rows: server/record.js)
//   pollsFor(user, now)     -> [{ id, q, options, at, ends, pick, counts }]: the owner's polls, open or lately closed, newest
//                              first (ends: ms, null: until closed; pick: this player's answer or null; counts: the votes of
//                              each answer, null while it is open and they have not voted)
//   pollVote(user, id, pick, now) -> true when the vote was taken (again: it is changed), false for a closed poll or no such answer
//   pollDrop(user, id)      -> whether poll `id` was there: it leaves the player's mailbox (their vote still counts)
//   feedbackSend(user, kind, text, info, now) -> 'ok', or 'many' (10 in the last 24 hours): a message to the owner
//   feedbackFor(user, now)  -> [{ id, kind, text, at, reply, replied }]: the player's own messages of the last 60 days, newest first
//                              (not those whose answer they deleted)
//   feedbackDrop(user, id)  -> whether the player's answered message `id` was there: its answer leaves their mailbox
//   ottersAt(now)           -> [{ user, name, rarity, skin, since, fullAt }]: every otter at work (fullAt still to come, or lately)
//   tradeUncancel(id, seller), bazaarUncancel(id, user) -> a listing or order taken back in a request whose save was not
//                              written, put up again (undoMore)
//   giantHit(user, week, name, n, hp, now, oldest) -> { dealt, used, fell, hp }: n health off the Giant `week` (the day it
//                              came; made with `hp` health at its first swing), only as much as it still has: `used`;
//                              `fell` when this hit felled it. Giants before `oldest` are deleted.
//   giantLook(week, prev)   -> { hp (null: no swing yet), dealt, fellAt (ms or null), before (players who swung at the
//                              Giant `prev`), by: [{ user, name, n }] (each player's health taken, the most first) }
//   giantLives()            -> the two newest Giants, [{ week, hp, dealt, fellAt, weekly }], the newest first (js/game/giant.js
//                              giantLife: which stands now, or when the next comes, and its health)
//   marketForget(user)      -> starting over: the player's orders off the book, and what their listings and bids bring
//                              later marked given as it comes (market_forget); null when that failed
//   the post box (gifts and swaps between friends: js/game/trade.js, tools/supabase/schema.sql swap_offers):
//   swapPlayers(since, n)   -> [{ user, name, seed, xp }]: players with a confirmed email seen since then, the latest first
//   swapHeld(user)          -> that player's save, its cards read from their rows (not locked: only looked at), or null
//   swapAdd({ from, fromName, to, toName, kind, give, ask, rev, now, ends, dayStart, perDay, open }) -> { id } or { why }
//   swapGet(id)             -> { id, from, to, fromName, toName, kind, give, ask, state, live } or null
//   swapAccept(id, user, rev, now, day, took) -> { heart } (it is this player's now, till their save is written) or { why }
//   swapEnd(id, user, how, now) -> { ok } or { why }: taken back by its sender (how 'cancel') or declined ('decline'):
//                              what it held is owed back to its sender
//   swapSettle(user, now)   -> settles the offers of that player, sent or come: swap_settle
//   swapList(user, now, dayStart) -> { in: [offers to them], out: [theirs waiting], today: sent today }
//   swapForget(user)        -> starting over: the player's offers still open are gone, nothing given back
import { T } from '../js/data/tuning.js';
import { setLiveOff, liveOff, offWords, offSwitch, STARTS_OFF, featureOn, NEXT_UPDATE } from '../js/data/features.js';
import { VERSION } from '../js/data/version.js';
import { printsOf, changesOf, withoutCards } from '../js/game/cardrows.js';
import { applyOp, mintPlan, BUILT_IN, giantCan, giantSquad, giantSeed } from '../js/game/ops.js';
import { giantFight, giantOf, giantDue, giantLife, oldestWeek } from '../js/game/giant.js';
import { catapultRows, catapultState, togetherWith, boulderOf } from '../js/game/giant.js';
import { awayUids } from '../js/game/expeditions.js';
import { bossAt, bossById, bossDue, bossOf, bossShown, bossState, buddyUnit, buddyOf } from '../js/game/forest.js';
import { isOpen, unlockLevel } from '../js/game/player.js';
import { profileOf } from '../js/game/profile.js';
import { CARDS } from '../js/data/cards.js';
import { cleanNote } from '../js/game/polls.js';
import { cleanFeedback } from '../js/game/feedback.js';
import { newSave, migrate, rekey, OWN_COUNTS, keepLetters, SAVE_VERSION, startOver } from '../js/game/save.js';
import { countOf, gotCard, uidOf } from '../js/game/cards.js';
import { eventAt, giftKey, slotsOf, GIFT_SCENES, furious } from '../js/game/event.js';
import { dayStats, everStats } from '../js/game/fishing.js';
import { workingOtter, basketOf } from '../js/game/river.js';
import { weekKey, deepRow } from '../js/game/deep.js';
import { mineStats } from '../js/game/minelog.js';
import { ALL_SLOTS, SHAKE_SCENES, shakeKey, respawnFor } from '../js/game/forage.js';
import { LUCK, luckOf, casinoStats } from '../js/game/casino.js';
import { listingOf, upFor, swapSide, swapEmpty, swapShelf, friendHandle } from '../js/game/trade.js';
import { teamUids } from '../js/game/ops.js';
import { defaultProfile } from '../js/game/profile.js';
import { playerLevelInfo } from '../js/game/player.js';
import { countOf as countOfCard } from '../js/game/cards.js';
import { recorder } from './record.js';
import { mineLayout, canHit, hpAt, hitsAllowed, reachedFloor, cleanHits, mineKey, keyOf, veinsOf, veinNight, isFloor, lastFloor, wentDown, gotKey, gateOpen, geoOf, HIT_MOST } from '../js/game/mine.js';
import { downHidden } from '../js/game/ops.js';
import { canPut, toolCells, tooHardFor, THING_CODE, CODE_THING, KIT_NAMES } from '../js/game/minework.js';
import { BLAST_KINDS, DIRS, FLARE_CELL, FLARE_LIT, FLARE_OPEN } from '../js/game/mineitems.js';
import { swingHits } from '../js/game/pickaxes.js';
import { townOrder, townState, townDueKey, townPosted, ORDER_WEEK } from '../js/game/town.js';
import { lendLook, lendFight, lendWon, lendSettle, lendSeen, lendShare } from './lend.js';
import { builtTown, builtList, setBuilt, isBuilding, setTownPick, townPick, setTownBegun, townBegun } from '../js/game/townbuilt.js';
import { bingoNew, bingoDue, bingoBoard } from '../js/game/bingo.js';

// What a player may ask for, and the fields of each move that are listened to. Anything else in a
// request is dropped: time, card numbers and dice always come from here.
const MOVES = {
    tradeList: ['uid', 'price', 'auction', 'hours'], tradeCancel: ['id'], tradeBuy: ['id'], tradeBid: ['id', 'amount'],
    bazaarSell: ['item', 'qty', 'least'], bazaarBuy: ['item', 'qty', 'most'], bazaarOrder: ['item', 'side', 'price', 'qty'], bazaarCancel: ['id'],
    openPack: ['pack'],
    buyPack: ['pack'],
    openAdvent: ['day'],
    openPresent: [],
    setSquad: ['slot', 'role', 'uid'],
    autoSquad: [],
    setTeam: ['team'],
    craft: ['recipe'],
    feed: ['target', 'fodder'],
    lockCard: ['uid', 'on'],
    setLoadout: ['no', 'cards'],
    rateArt: ['card', 'vote'],
    startBattle: ['mode', 'stage'],
    battleAction: ['action'],
    finishBattle: [],
    leaveBattle: [],
    farm: ['on', 'stage'],
    startExpedition: ['tier', 'cards'],
    claimExpedition: ['no'],
    dismissAway: [],
    setting: ['key', 'value'],
    setProfile: ['name', 'look', 'hat'],
    wearBadge: ['badge'],                // (a badge worn by the name: js/game/sheet.js BADGES)
    clothesBuy: ['items'], outfitSave: ['slot', 'look', 'hat'], outfitBuy: [],
    petBuy: ['pet'], petTagBuy: ['tag'], petFoodBuy: ['n'], petFoodMake: ['recipe', 'n', 'fish'], petFollow: ['pet'], petTag: ['pet', 'tag'], petFeed: ['meal'], petPat: [],
    forestBuddy: ['uid'],
    forestFight: ['spot', 'gen'],
    forestGrass: ['ring'],
    forestClaim: ['boss', 'attempt'],
    pickGift: ['scene', 'slot', 'gen'],
    eventBuy: ['item'],
    nightBuy: ['item'],
    useItem: ['item', 'uid'],
    readLetters: [],
    dropClaimed: [],
    dropLetters: ['kinds', 'upTo'],
    claimLetter: ['at', 'kind', 'board'],
    bookClaim: ['kind', 'id'],          // (a whole row or family page of the Library's Index: js/game/book.js)
    seePlace: ['place'],
    upgrade: ['uid', 'charm', 'at'],
    smithReroll: ['uid', 'charm'], smithSmelt: ['uid', 'uids', 'hits'], jewelPolish: ['gem', 'n'], jewelMake: ['item'],
    magicDust: ['uids'], magicStar: ['uid', 'copy'],
    museumGive: ['find', 'uid'], museumWish: ['n'], museumClaim: [],
    folkGive: ['who'], folkClaim: ['who'],
    townGive: ['items', 'project'],
    giantHit: [],
    giantBuild: ['items'],              // (the catapult in Giant's Hollow: js/game/giant.js)
    fishCast: ['water', 'at'],
    fishReel: ['hits'],
    fishAuto: [],
    fishAutoOn: ['water'],
    sellFish: ['id'],
    buyRod: ['rod', 'water'],
    buyBait: ['bait', 'n', 'water'],
    setBait: ['bait'],
    shake: ['scene', 'kind', 'slot', 'gen'],
    mineHit: ['hits', 'blast', 'tool', 'dir', 'day', 'floor'],
    mineUse: ['kind', 'day', 'floor'],                  // (an item of the deep floors used where the player is: js/game/mineitems.js)
    minePut: ['kind', 'cells', 'day', 'floor'], mineDown: ['floor', 'day'], smelt: ['item', 'n'], kitMake: ['kind', 'n'], orderFill: ['slot', 'id'], orderReroll: ['slot', 'id'], scrapSell: ['id', 'n'],
    pickMake: ['pick'],                 // (a pickaxe made at the tool shed: js/game/pickaxes.js)
    stoneMake: [],                      // (the Fortune Stone made, or raised a step, at the tool shed: js/game/fortune.js)
    // night life's own (js/game/nightlife.js): moonleaf in the Forest, moths by the lamps, shooting stars
    leafPick: ['spot'], mothCatch: ['scene', 'lamp'], starCatch: ['star'],
    openGeode: ['uid', 'id'],
    merchantTrade: ['visit', 'offer', 'cards', 'times'],
    casinoBuy: ['n'],
    casinoCash: ['n'],
    casinoFlip: ['bet', 'call', 'again', 'take'],
    casinoSlots: ['bet'],
    casinoShell: ['bet', 'cup'],
    casinoWheel: ['free', 'times'],
    casinoRoulette: ['bets'], casinoDrink: ['drink'], casinoDeal: ['bet'], casinoHit: [], casinoStand: [], casinoHiLo: ['bet', 'guess', 'take'],
    casinoDice: ['bet', 'on'], casinoDuel: ['bet', 'uid', 'lend'],
    // the River (js/game/river.js)
    buildRod: ['rod'],                 // (which rod of the mill's workshop: none, the Leaping Salmon Rod)
    buyOtterRod: ['rod'],
    otterWork: ['no'],
    otterStop: [],
    otterBasket: [],
    riverBottle: [],
    riverDig: ['spot'],
    hutGive: ['slot', 'id'],            // (the old fisher's board: js/game/river.js fisherBoard)
    hutTake: ['slot', 'id'],
    hutReroll: ['slot', 'id'],
    dry: ['wood', 'n'],
    shedTake: ['rack'],
    rackAdd: [],
    damTap: [],
    cook: ['dish', 'n'],
    cookTake: ['pan'],
    panAdd: [],
    // the post box (gifts and swaps with a friend: js/game/trade.js)
    swapOffer: ['to', 'give', 'ask'], swapAccept: ['id'], swapCancel: ['id'], swapDecline: ['id'],
    // helpers lent to friends (js/game/lend.js, server/lend.js)
    lendSet: ['uid'], lendTake: ['to'],
};
const MINTS = ['openPack', 'claimExpedition', 'craft', 'forestFight', 'forestGrass', 'forestClaim', 'eventBuy', 'nightBuy', 'fishReel', 'fishAuto', 'payOwed', 'shake', 'openGeode', 'merchantTrade',
    'otterBasket', 'riverDig', 'hutGive', 'damTap', 'shedTake', 'dry', 'starCatch', 'stoneMake'];
// (moves whose dice the server throws: the save's seed is known to its page, so without this a page could tell what a
// pack, a craft, a buy, a trade, a pat, a shake or a night life find would give before making it, and wait for a good one;
// or which of the Forest's tall grass to walk in, for the creature that jumps out and the fight it is)
export const DICE = ['openPack', 'upgrade', 'smithReroll', 'smithSmelt', 'craft', 'eventBuy', 'nightBuy', 'merchantTrade', 'claimExpedition', 'petPat', 'shake', 'leafPick', 'mothCatch', 'starCatch', 'forestGrass', 'forestFight'];
const OTTER_SEEN_MS = 60 * 60 * 1000;      // an otter whose basket is full still sits by it for everybody this long
const MAX_MOVES = 400;
const FIND_MS = 24 * 3600 * 1000;      // treasures fished up are told for a day
const MINT_MAX = 12;                 // numbers the database hands out in one call

/** The next numbers for `counts`, asked of the database MINT_MAX at a time (none asked for: none asked). */
async function mintAll(db, user, counts) {
    const out = [];
    for (let i = 0; i < counts.length; i += MINT_MAX) out.push(...await db.mint(user, counts.slice(i, i + MINT_MAX)));
    return out;
}

export const dateKeyOf = (now) => new Date(now).toISOString().slice(0, 10);       // the day changes at midnight UTC for everyone

/** Whether a value sent with a move is plain: no name every object has ('constructor', '__proto__'...), as text or as
 * a key, at any depth, and of a sane size. (js/game/ops.js checks the move's own fields the same way.) */
function plain(v, depth = 0) {
    if (typeof v === 'string') return !BUILT_IN.has(v);
    if (v === null || typeof v !== 'object') return true;
    if (depth >= 4) return false;
    if (Array.isArray(v)) return v.length <= 5000 && v.every((x) => plain(x, depth + 1));
    const keys = Object.keys(v);
    return keys.length <= 200 && keys.every((k) => !BUILT_IN.has(k) && plain(v[k], depth + 1));
}

/** What a move that failed tells the player: a rule's own words; a bug (anything but a plain Error) only that it failed. */
function refusal(e) {
    if (e?.constructor === Error) return e.message;
    return 'That move went wrong, and was not made.';
}

function clean(op) {
    if (!Object.hasOwn(MOVES, op?.type)) return null;
    const fields = MOVES[op.type];
    const out = { type: op.type };
    for (const key of fields) if (op[key] !== undefined) out[key] = op[key];
    if (!plain(out)) return null;
    // (the XPs ticked into the top bar beside the level, js/ui/xplist.js: the list's keys by commas, any XP's)
    if (out.type === 'setting' && out.key === 'xps') return typeof out.value === 'string' && /^(?:[a-z]{1,8}(?:,[a-z]{1,8}){0,11})?$/.test(out.value) ? out : null;
    if (out.type === 'setting' && !((out.key === 'speed' && (out.value === 1 || out.value === 2)) || (out.key === 'finds' && ['card', 'line', 'chat'].includes(out.value)) || (out.key === 'chat' && (out.value === 'one' || out.value === 'two')) || (out.key === 'aura' && (out.value === 'on' || out.value === 'off'))
        || (out.key === 'lang' && ['en', 'es'].includes(out.value))          // (the language played in: the stats page counts players by it)
        || (out.key === 'wallet' && typeof out.value === 'string' && out.value.length <= 40 && (out.value === '' || out.value.split(',').every((k) => ['dust', 'chips', 'event', 'packs'].includes(k)))))) return null;
    return out;
}

/**
 * @param {{ user: string, verified?: boolean, ops: object[], db: object, now: number, seed: () => number }} request
 *   verified: the account has a confirmed email (not a guest): only such players are on leaderboards.
 *   base: the rev of the save the page holds (the `rev` it was last sent), or null.
 *   seat: the page's own id, made anew each time the game is loaded: the newest page to send moves plays, and one it
 *   took over from (on another device: a newer tab is stopped by the browser itself) is answered 423, { elsewhere }.
 *   defer: runs what can be done after the answer (others' view of the player); by default at once, waited for.
 *   social: what the player did with the others, as the page counted it ({ chat, wave, ... }: js/game/social.js), or null:
 *   counted for the stats page only (server/record.js), never part of a save.
 * @returns {Promise<{ status: number, body: object }>} body is { save, rev, results, now } or { error }; with `base`
 *   the save the server had, { save (no cards), cards: { put, drop }, rev, results, now }; for moves that
 *   only look (LOOKS) { v, results, now }: the save was not needed, and is not sent
 *   results has one entry per move that was looked at: { result } or { error }. The first refused
 *   move stops the rest.
 */
// ---- the owner's switches (js/data/features.js SWITCHES): which are off, read at most every SWITCH_MS on each server
// instance, so they cost the database next to nothing. Every answer says which are off ({ off }): an open page sends a
// player out of what was switched off, at their next request or look.
const SWITCH_MS = 15 * 1000;
// (a page asking for them on purpose, `switchLook`: as the game is looked at again, or a minute's check with nothing else
// to ask: read again unless read this moment, so a switch turned in the admin page counts at once: the owner, 2026-12-25)
const SWITCH_FRESH_MS = 2 * 1000;
// (Those that start off are off till the table has a row for them, and till the table is read: js/data/features.js STARTS_OFF.)
let switchRead = { at: -Infinity, off: [...STARTS_OFF], next: null };
/** For the tests: the switches are read again at the next request. */
export const forgetSwitches = () => { switchRead = { at: -Infinity, off: [...STARTS_OFF], next: null }; };
async function switchesNow(db, now, fresh = false) {
    if (now - switchRead.at < (fresh ? SWITCH_FRESH_MS : SWITCH_MS) && now >= switchRead.at) return switchRead.off;
    try { switchRead = { at: now, off: await offNow(db), next: (await db.nextUpdate?.()) ?? null }; } catch { switchRead = { ...switchRead, at: now }; }   // (unread: as they were)
    return switchRead.off;
}
// ---- the next update (the owner's ask, 2026-12-30: "add a place on the admin to set a date and time for the next update
// that shows to players inside the game"): set on the stats page, kept as the switches' row NEXT_UPDATE (off: set, its
// time when: server/admin.js adminSwitches), read with them; every answer says it ({ next }: the time, or null).
// ---- one version of the game at a time (the owner, 2026-12-30: "make sure a player in a version newer of older cant
// play"): a page says its version (js/data/version.js) with its moves (`ver`); a page on another one has none played,
// and is told the server's ({ v, ver, results: [] }): it shows that the game is being updated, or loads itself again
// (js/ui/cloud.js). Every answer says the version (`ver`). A request with no `ver` (the tests, the tools) plays as before:
// the Edge Function (server/edge.js) sends an old page's missing one as null, which is never this one.
export const otherVersion = (ver) => ver !== undefined && ver !== VERSION;
/** The switches off: those the owner switched off, and those that start off and were never switched on (STARTS_OFF). */
async function offNow(db) {
    const off = ((await db.switchesOff?.()) || []).filter((id) => id !== NEXT_UPDATE);
    if (!STARTS_OFF.length) return off;
    const on = new Set((await db.switchesOn?.()) || []);
    return [...off, ...STARTS_OFF.filter((id) => !on.has(id) && !off.includes(id))];
}

// ---- town buildings (js/game/townbuilt.js): which stand, and the project the owner put on the lot, read at most every
// BUILT_MS on each server instance while the town's projects or its buildings are switched on: which project the lot works
// on hangs on them (js/game/town.js townKey). Every answer says which stand ({ built }), and the owner's pick ({ townPick }),
// and the projects begun ({ townBegun }: their places on the town hall's board, js/game/town.js townPosted).
const BUILT_MS = 60 * 1000;
let builtRead = -Infinity;
/** For the tests: the buildings are read again at the next request (and none stands till then). */
export const forgetBuilt = () => { builtRead = -Infinity; setBuilt([]); setTownPick(null); setTownBegun([]); };
async function builtNow(db, now) {
    if (!(featureOn('town') || featureOn('buildings')) || (now - builtRead < BUILT_MS && now >= builtRead)) return;
    builtRead = now;
    const got = await quiet(() => db.townNow());
    if (got) { setBuilt(got.built); setTownPick(got.pick); setTownBegun(got.begun); }
}
/** An order reached its last mark (`st`: townState): its project's building is built for good, the first time, whatever
 *  the buildings' switch (it only says whether they show), and the lot goes on to the next project. */
async function townBuild(db, st, now) {
    if (st.reached < T.town.marks.length || builtList().includes(st.order.project) || !isBuilding(st.order.project)) return;
    const ids = await quiet(() => db.townBuild(st.order.project, weekKey(now)));
    if (ids) setBuilt(ids);
}

export async function play(args) {
    const off = await switchesNow(args.db, args.now, Array.isArray(args.ops) && args.ops.some((o) => o?.type === 'switchLook'));
    setLiveOff(off);
    if (otherVersion(args.ver)) return { status: 200, body: { v: SAVE_VERSION, ver: VERSION, results: [], now: args.now, off, next: switchRead.next } };
    await builtNow(args.db, args.now);
    const out = await playMoves(args);
    if (out.status === 200 && out.body) Object.assign(out.body, { off, ver: VERSION, next: switchRead.next, built: builtList(), ...(townPick() ? { townPick: townPick() } : {}), ...(townBegun().length ? { townBegun: townBegun() } : {}) });
    return out;
}

async function playMoves({ user, verified = false, ops, db, now, seed, base = null, seat = null, social = null, defer = (f) => f() }) {
    let listedNow = [];                  // (the Market's listings made in this request, until its save is written)
    let boughtNow = [];                  // (and the ones bought: put up again if it never is)
    let bidNow = [];                     // (and the bids made: undone if it never is)
    let placedNow = [];                  // (the Bazaar orders put on the book: taken off again if it never is)
    let cancelledNow = [];               // (and the listings and orders taken back: put up again if it never is: undoMore)
    let swapped = false;                 // (a move of the post box was made: its offers are settled once the save is written)
    const begun = clock();               // (when the request began: it makes no moves past MOVES_MS, well inside its lock)
    // (A Bazaar trade is not undone so: the save is locked for this request, and is only not written when the
    // database fails right after the trade. Then the player keeps what they paid with, and gets what they bought.
    // What waits on the book is taken off again, though: placedNow. And no request outlives its lock by its moves: MOVES_MS.)
    if (!Array.isArray(ops) || ops.length > MAX_MOVES) return { status: 400, body: { error: 'Too many moves at once.' } };
    const mail = { n: 0 };               // (the mailbox's moves in this request: mailTooMany)
    // Only looking at what all players share (the page asks so every half minute or minute, on every map): answered
    // without the save. No lock, no write, no save sent back: { v, results, now }, v the save version this server
    // plays by. (Writing the whole save back for each of these was most of the database's writes, and made it slow.)
    if (ops.length && ops.every((o) => LOOKS.has(o?.type))) {
        const results = [];
        for (const raw of ops) {
            try { results.push(await look(raw, { user, verified, db, now, dateKey: dateKeyOf(now), mail })); }
            catch (e) {
                if (e.constructor !== Error) throw e;
                results.push({ error: e.message });
                break;
            }
        }
        return { status: 200, body: { v: SAVE_VERSION, results, now } };
    }
    const t0 = performance.now();
    const rec = recorder();              // (what happened, counted for the owner's stats page: server/record.js)
    const row = await db.lock(user, now, () => newSave(seed(), now));
    if (!row) return { status: 409, body: { error: 'Another move is still being worked on. Try again.' } };
    try {
        // what each card was as read: a move then writes only the cards it changed
        const before = printsOf(row.inline ? {} : row.data?.cards);
        let save = migrate(row.data);
        if (row.data?.v < OWN_COUNTS) save = await recount(save, user, db);
        // one page plays at a time: a page not seen before takes over (save.seats.now), and one taken over from is
        // refused, so that two devices cannot play on two copies of the game. (A page that says no seat, one from
        // before, is let be.)
        if (typeof seat === 'string' && SEAT.test(seat)) {
            const seats = save.seats || { now: null, gone: [] };
            if (seats.gone.includes(seat)) {
                await db.unlock(user, now);
                return { status: 423, body: { error: ELSEWHERE, elsewhere: true } };
            }
            if (seats.now !== seat) save.seats = { now: seat, gone: [seats.now, ...seats.gone].filter(Boolean).slice(0, SEATS_KEPT) };
        }
        const ctx = { now, dateKey: dateKeyOf(now) };
        const lendBefore = lendSeen(save);          // (what friends see of this player's helper: written again if it changes)
        const lendWins = [];                         // (the Cave fights won with a friend's helper: counted once the save is written)
        // what the player did with the others, as the page counted it (js/game/social.js): no more than the time since
        // their last request allows (the clock's lastSeen: that request's, the tick below makes it this one's)
        try { rec.social(social, now - (save.clock?.lastSeen ?? now)); } catch { /* (only the stats page's count) */ }
        // time first: whatever the Farm did since the last request, by the server's clock
        // a move made: the save goes on from it, and it is counted
        const made = (op) => {
            const out = applyOp(save, op, ctx);
            try { rec.move(save, out.save, op, out.result, now); } catch { /* (only the stats page's count) */ }
            save = out.save;
            return out;
        };
        made({ type: 'tick', wall: now, visible: true, exact: true });
        // cards the save is owed (a thing that became a card) are given first, numbered like any other
        if (Object.keys(save.owed || {}).length) {
            const counts = mintPlan(save, { type: 'payOwed' }, now);
            made({ type: 'payOwed', serials: await mintAll(db, user, counts) });
        }
        // a boss fight this player was in and won, that they did not come to take: paid now, with a letter
        if (save.forest?.joined) {
            // (each loot paid counted as the claim it is, the player not at the Forest for it)
            save = await payBoss(save, user, db, now, ctx, (a, b, op, r) => { try { rec.move(a, b, { ...op, away: true }, r, now); } catch { /* (only the stats page's count) */ } });
        }
        // the fishing leaderboard's prizes: looked for once a day (the day's first look by anyone decides the winners)
        let boardNew = false;
        if (save.fishing.boardDay !== ctx.dateKey) {
            const due = await quiet(() => db.boardPrizes(user, ctx.dateKey));
            if (due) {
                for (const p of due) made({ type: 'boardPrize', board: p.board, day: p.day, place: p.place || 1, of: p.of ?? null });
                save.fishing.boardDay = ctx.dateKey;
                boardNew = true;
            }
        }
        // the casino's leaderboard's prizes: the same, once a day (the first three of each tab of the day before)
        let casinoNew = false;
        if (save.casino.boardDay !== ctx.dateKey) {
            const due = await quiet(() => db.casinoPrizes(user, ctx.dateKey));
            if (due) {
                for (const p of due) made({ type: 'casinoPrize', board: p.board, day: p.day, place: p.place, of: p.of ?? null });
                save.casino.boardDay = ctx.dateKey;
                casinoNew = true;
            }
        }
        // the mine's leaderboard's prizes: the same, once a day (the first three of each tab, the blocks and the Mining XP, of
        // the day before)
        let mineNew = false;
        if (save.mining.boardDay !== ctx.dateKey) {
            const due = await quiet(() => db.minePrizes(user, ctx.dateKey));
            if (due) {
                for (const p of due) made({ type: 'minePrize', board: p.board, day: p.day, place: p.place, of: p.of ?? null });
                save.mining.boardDay = ctx.dateKey;
                mineNew = true;
            }
        }
        // the Deep's prizes: looked for once a week (the week's first look by anyone decides the week before's first three)
        let deepNew = false;
        const week = weekKey(now);
        if (save.deep.boardWeek !== week) {
            const due = await quiet(() => db.deepPrizes(user, week));
            if (due) {
                for (const p of due) made({ type: 'deepPrize', week: p.week, place: p.place, of: p.of ?? null });
                save.deep.boardWeek = week;
                deepNew = true;
            }
        }
        // town projects: the marks reached by everybody's gifts since, of an order the player gave to (by letter): one order a
        // request, the one looked at longest ago of those owed a look (js/game/town.js townDueKey): a project on the board at
        // most every T.town.checkMs, one built or gone off the board once more.
        const townParts = save.town?.parts || {};
        // A save of before 0.48.36 whose part was an order of a week after the Town hall's (ORDER_WEEK): it gave that week's
        // part up for it, and the rules paid that part every mark it reached first (it could not give to the next order
        // before). Those marks are paid already: `before`, for the project that carries that week's gifts on. (A save still
        // in that week's part is in the project's (cleanTown), paid as it was.) Bug hunt 5, B1.
        const townLegacy = Object.keys(ORDER_WEEK).find((p) => !townParts[p] && Object.keys(townParts).some((k) => /^\d{4}-\d{2}-\d{2}$/.test(k) && k > ORDER_WEEK[p]));
        let townBefore;
        if (townLegacy) {
            const rows = await quiet(() => db.townLook(ORDER_WEEK[townLegacy]));
            if (rows) { const st = townState(ORDER_WEEK[townLegacy], rows, user); townBefore = st.mine >= T.town.least ? st.reached : 0; }
        }
        const townTo = townDueKey(save.town, now) || (townBefore !== undefined ? townLegacy : null);
        if (townTo) {
            const rows = await quiet(() => db.townLook(townTo));
            if (rows) {
                const st = townState(townTo, rows, user);
                await townBuild(db, st, now);
                // (`settled`: a project built: nothing more to look for in it, ever; `closed`: off the board; `before`, above)
                made({ type: 'townMarks', week: townTo, reached: st.reached, pts: st.mine, letter: true, closed: !townPosted(now).includes(townTo),
                    ...(builtList().includes(townTo) ? { settled: true } : {}), ...(townTo === townLegacy && townBefore !== undefined ? { before: townBefore } : {}) });
            }
        }
        // the town hall's bingo (js/game/bingo.js): the lines everybody's squares filled since, of a week the player did a
        // square in (by letter): looked for at most every T.bingo.checkMs while that week runs, and once more after it
        if (featureOn('bingo')) {
            for (const bw of bingoDue(save, now)) {
                const rows = await quiet(() => db.bingoLook(bw));
                if (rows) made({ type: 'bingoLines', week: bw, done: bingoBoard(bw, rows, user).done, letter: true, closed: bw !== week });
            }
        }
        // the Giant (js/game/giant.js): one this player swung at, looked at now and then (and at once when the page saw it
        // fall: 'giantClaim'): fallen, its loot by their share, by letter; one of the weeks before that escaped, nothing
        if (giantDue(save, now) || (ops.some((o) => o?.type === 'giantClaim') && now - giantOf(save).lookAt >= GIANT_CLAIM_MS)) await giantSettle(save, user, db, now, made, (s) => { save = s; });
        // a helper lent to friends: what it won for them, now and then, by letter (server/lend.js)
        await lendSettle(save, user, verified, db, now, made, (s) => { save = s; });
        // the Market: auctions and listings whose time is up are settled (anybody's, by whoever comes first), then
        // what it kept for this player is given, all at once (coins for what sold, cards bought, won or come back)
        // (the database may have done both with the lock, in the same trip: `owed` came with the save, null when
        // that part failed)
        let owedGiven = [];
        if (!('owed' in row)) await quiet(() => db.marketSweep(now));
        const owed = 'owed' in row ? row.owed : await quiet(() => db.marketOwed(user));
        if (owed?.length) {
            made({ type: 'marketGot', rows: owed });
            owedGiven = owed.map((r) => r.id);
        }
        const statsBefore = JSON.stringify([dayStats(save, ctx.dateKey), everStats(save)]);
        const casinoBefore = JSON.stringify(casinoStats(save, ctx.dateKey));
        const mineBefore = JSON.stringify(mineStats(save, ctx.dateKey));
        const deepBefore = JSON.stringify(deepRow(save, now));
        const otterBefore = JSON.stringify(otterRow(save, now));
        const results = [];
        // A move the page numbered (`page`, `seq`: js/ui/store.js) is done once: a page that never got the answer
        // sends it again, and it is then only answered.
        const doneOf = (page) => save.sent.find((x) => x[0] === page)?.[1] ?? -1;
        const markDone = (page, seq) => { save = { ...save, sent: [...save.sent.filter((x) => x[0] !== page), [page, seq]].slice(-5) }; };
        for (const raw of ops) {
            const numbered = typeof raw?.page === 'string' && raw.page.length >= 4 && raw.page.length <= 24 && Number.isSafeInteger(raw.seq) && raw.seq >= 0;
            if (numbered && raw.seq <= doneOf(raw.page)) { results.push({ result: {}, again: true }); continue; }
            // (a request that went on too long stops here: its save is written while its lock surely holds. Its first
            // move is always made: a slow database alone does not stop all play)
            if (results.length && clock() - begun > MOVES_MS) { results.push({ error: TOO_LONG }); break; }
            // starting over is the one move that is not in the rules: the save is simply made anew.
            // Cards the old game held stay in the ledger under the player's name; they are gone from play.
            // The player stays who they were: a chosen name and cloak go over to the new game, and what the old
            // one was already given (leaderboard prizes, boss loot, advent doors) is not given again.
            if (raw?.type === 'restart') {
                // (what the old game has at the Market: the auctions it leads go with it, its Bazaar orders are taken off
                // the book with nothing given back)
                // (all the auctions it leads, however many are up: not only the newest the Market shows)
                const leads = await quiet(() => db.tradeLeading(user));
                // (market_forget: every order off the book, and what its listings and bids bring later marked given as it
                // comes, however many: the save's own list, trade.dead, keeps only the newest. Not there yet: the orders
                // one by one, as before)
                const forgot = await quiet(() => db.marketForget(user));
                if (!forgot) for (const o of (await quiet(() => db.bazaarMine(user))) || []) await quiet(() => db.bazaarCancel(o.id, user));
                // (the finds this player is first for in the Hall of Firsts: their prize is not paid to the new game again)
                const firsts = ((await quiet(() => db.museumFirsts())) || []).filter((r) => r.user === user).map((r) => r.find);
                // (the post box: what the old game laid down in offers still open is gone with it)
                await quiet(() => db.swapForget?.(user));
                save = startOver(save, newSave(seed(), now), leads || [], firsts);
                if (numbered) markDone(raw.page, raw.seq);
                results.push({ result: {} });
                continue;
            }
            // the shared things (leaderboards, the Market, treasures found, otters, the Forest, gifts): no save changes
            if (LOOKS.has(raw?.type)) {
                try { results.push(await look(raw, { user, verified, db, now, dateKey: ctx.dateKey, mail })); }
                catch (e) {
                    results.push({ error: refusal(e) });
                    break;
                }
                continue;
            }
            if (raw?.type === 'giantClaim') {          // (the page saw the Giant fall: settled above, before any move)
                if (numbered) markDone(raw.page, raw.seq);
                results.push({ result: { giant: giantOf(save) } });
                continue;
            }
            if (raw?.type === 'forestJoin') {
                try {
                    await forestJoin(save, user, raw.boss, db, now);
                    results.push({ result: await forestLook(user, db, now) });
                } catch (e) {
                    results.push({ error: refusal(e) });
                    break;
                }
                continue;
            }
            const op = clean(raw);
            if (!op) { results.push({ error: 'That move is not allowed.' }); break; }
            // (what this move did at the Market, undone if the move itself then fails: the save goes on without it)
            const marks = [listedNow.length, boughtNow.length, bidNow.length, placedNow.length, cancelledNow.length];
            // the casino's luck is this server's own, never the save's (whose seed the page knows)
            if (LUCK[op.type]) op.luck = Array.from({ length: LUCK[op.type] }, () => luckOf(seed()));
            // (and the dice of packs, upgrades, the grindstone, the furnace, the Forge, the shops, the merchant and expeditions)
            if (DICE.includes(op.type)) op.luck = [luckOf(seed())];
            if (op.type === 'casinoWheel') op.verified = verified;
            try {
                // a wild creature is shared: the player takes it first (after the move is known to be
                // allowed), and plays the fight only when nobody else got it
                if (op.type === 'forestFight') {
                    if (!Number.isInteger(op.spot) || !Number.isInteger(op.gen)) throw new Error('There is no such creature.');
                    applyOp(save, { ...op, taken: true, serials: mintPlan(save, op, now).map((_, i) => Number.MAX_SAFE_INTEGER - i) }, ctx);
                    if (!(await db.forestTake(op.spot, op.gen, now, T.forest.respawnMs))) throw new Error('Someone else got to it first.');
                    op.taken = true;
                }
                // a gift is shared the same way: the first to ask for it gets it
                if (op.type === 'pickGift') {
                    applyOp(save, { ...op, taken: true }, ctx);
                    const ev = eventAt(now);
                    if (!(await db.giftTake(`${ev.id}/${giftKey(op.scene, op.slot)}`, op.gen, now, ev.gifts.respawnMs))) throw new Error('Someone got to it first.');
                    op.taken = true;
                }
                // a sparkling tree, bush or stone is shared the same way: the first to shake it gets what falls out
                if (op.type === 'shake') {
                    if (typeof op.scene !== 'string' || typeof op.kind !== 'string' || !Number.isInteger(op.slot) || !Number.isInteger(op.gen)) throw new Error('There is nothing to shake there.');
                    applyOp(save, { ...op, taken: true, serials: mintPlan(save, op, now).map((_, i) => Number.MAX_SAFE_INTEGER - i) }, ctx);
                    if (verified) await quiet(() => db.seen(user, now));
                    if (!(await db.shakeTake(shakeKey(op.scene, op.kind, op.slot), op.gen, now, await shakeRespawn(db, now)))) throw new Error('Someone got to it first.');
                    op.taken = true;
                }
                // the mine: the hits counted on the shared rock first (at a swing's pace, on cells beside floor), then
                // the cells this player hit that have given way (theirs, or anybody's hit): the move takes their finds
                if ((op.type === 'mineHit' || op.type === 'minePut' || op.type === 'mineDown' || op.type === 'mineUse') && mineTooMany(mail, 'mineMoves')) throw new Error(TOO_MANY);
                if (op.type === 'mineHit') await mineDig(save, user, op, db, now, ctx);
                // a treasure in a rock this player broke (js/game/minetreasure.js): numbered for the whole game, as a shake's
                // (asked for only when there is one: the move is tried first, as MINTS are)
                if (op.type === 'mineHit') {
                    const counts = mintPlan(save, op, now);
                    if (counts.length) {
                        applyOp(save, { ...op, serials: counts.map((_, i) => Number.MAX_SAFE_INTEGER - i) }, ctx);
                        op.serials = await mintAll(db, user, counts);
                    }
                }
                // down the shaft to a floor below: if anybody broke its way down today (the move checks the rest)
                if (op.type === 'mineDown') await mineDownDo(save, op, db, ctx);
                // supplies put down in the mine are everybody's: on reached floor, one a cell (the first to put one there)
                if (op.type === 'minePut') await minePutDo(save, user, op, db, ctx);
                // an item of the deep floors used: a Flare's light put on the floor for everybody (the rest is the move's)
                if (op.type === 'mineUse') await mineUseDo(save, user, op, db, ctx);
                // a boss fight: the server says who was in it; only one of them takes its loot
                if (op.type === 'forestClaim') {
                    const boss = await bossFor(op.boss, db, now);
                    const at = boss && bossState(boss, await db.forestJoins(boss.id), now).attempts.find((a) => a.attempt === op.attempt);
                    if (!at || !at.started || !at.members.some((m) => m.user === user)) throw new Error('You were not in that fight.');
                    op.party = at.members.map((m) => m.unit);
                    if (Number.isFinite(boss.start)) op.start = boss.start;
                }
                // town projects: checked by the rules first, then given into everybody's counts (each row up to what it asks),
                // then the move with what they took; a mark it reached pays the giver at once
                let townAfter = null;
                if (op.type === 'townGive') {
                    const { result } = applyOp(save, op, ctx);
                    const order = townOrder(result.week);
                    const r = await quiet(() => db.townGive(user, profileOf(save).name, result.week, result.asked, Object.fromEntries(order.rows.map((x) => [x.id, x.need]))));
                    if (!r) throw new Error('The town board cannot be reached now. Try again.');
                    townAfter = townState(result.week, r.rows, user);
                    op.used = r.used;
                    op.pts = townAfter.mine;
                    op.project = result.week;
                    setTownBegun([...townBegun(), result.week]);      // (begun: it keeps its place on the board, town_now says so too)
                }
                // the catapult in Giant's Hollow: checked by the rules first, then given into everybody's counts (each row up to
                // what it asks), then the move with what they took
                let builtAfter = null;
                if (op.type === 'giantBuild') {
                    // (to the standing Giant's catapult: none while it is down)
                    const g = await giantCall(() => giantShared(db, now, true));
                    if (g.fellAt != null) throw new Error('The Giant is down. Build the catapult when the next one comes.');
                    op.week = g.week;
                    const { result } = applyOp(save, op, ctx);
                    const caps = Object.fromEntries(catapultRows().map((r) => [r.id, r.need]));
                    const r = await quiet(() => db.giantBuild(user, profileOf(save).name, result.week, result.asked, caps));
                    if (!r) throw new Error('The catapult cannot be reached now. Try again.');
                    op.used = r.used;
                    builtAfter = catapultState(r.rows, user);
                }
                // the Market: checked by the rules first, then the shared step, then the move with what the server says
                if (TRADES.includes(op.type)) op.verified = verified;
                if (op.type === 'tradeList') {
                    const { result } = applyOp(save, op, ctx);
                    const ends = now + upFor(!!op.auction, op.hours);
                    const id = await market(() => db.tradeAdd({ seller: user, name: profileOf(save).name, count: countOfCard(result.card.id, result.card.m), ...listingOf(result.card, op.price), auction: !!op.auction, listed: now, ends }));
                    listedNow.push(id);
                    op.listing = { id, ends };
                }
                if (op.type === 'tradeCancel') {
                    applyOp(save, op, ctx);
                    if (!(await market(() => db.tradeCancel(op.id, user)))) throw new Error('That card was just bought, or its time is up: it comes back by itself.');
                    cancelledNow.push({ id: op.id });
                    op.back = true;
                }
                if (op.type === 'tradeBuy') {
                    const l = await market(() => db.tradeGet(op.id, now));
                    if (!l) throw new Error('That card is gone from the Market.');
                    if (l.seller === user) throw new Error('That card is yours.');
                    if (l.auction) throw new Error('That card is up for auction: bid on it.');
                    applyOp(save, { ...op, price: l.price }, ctx);
                    const got = await market(() => db.tradeBuy(op.id, user, now, profileOf(save).name));
                    if (!got) throw new Error('Somebody bought it first.');
                    boughtNow.push(op.id);
                    op.listing = got;
                }
                if (op.type === 'tradeBid') {
                    applyOp(save, op, ctx);
                    const r = await market(() => db.tradeBid(op.id, user, profileOf(save).name, op.amount, now));
                    if (r.why) throw new Error(r.why);
                    bidNow.push({ id: op.id, amount: op.amount });
                    op.bid = { ends: r.ends };
                }
                // the Bazaar: the trade is the database's (at once, against the book); the move then gives and takes
                if (op.type === 'bazaarSell') {
                    applyOp(save, op, ctx);
                    const r = await market(() => db.bazaarTrade({ user, name: profileOf(save).name, item: op.item, side: 'sell', price: op.least, qty: op.qty, rest: false, now }));
                    if (!r.fills.length) throw new Error('Nobody is buying that at your price now. Put up a sell offer instead.');
                    op.fills = r.fills.map((f) => f.price);
                }
                if (op.type === 'bazaarBuy') {
                    applyOp(save, op, ctx);
                    const r = await market(() => db.bazaarTrade({ user, name: profileOf(save).name, item: op.item, side: 'buy', price: op.most, qty: op.qty, budget: save.coins, rest: false, now }));
                    if (!r.fills.length) throw new Error('Nothing is up for sale at your price now. Place a buy order instead.');
                    op.got = { count: r.fills.length, spent: r.fills.reduce((a, f) => a + f.price, 0) };
                }
                if (op.type === 'bazaarOrder') {
                    applyOp(save, op, ctx);
                    const r = await market(() => db.bazaarTrade({ user, name: profileOf(save).name, item: op.item, side: op.side, price: op.price,
                        qty: op.qty, rest: true, now }));
                    if (r.id != null) placedNow.push(r.id);
                    op.placed = { id: r.id, fills: r.fills, left: r.left };
                }
                if (op.type === 'bazaarCancel') {
                    applyOp(save, op, ctx);
                    const back = await market(() => db.bazaarCancel(op.id, user));
                    if (!back) throw new Error('That order was filled, or is gone.');
                    cancelledNow.push({ id: op.id, bazaar: true });
                    op.back = back;
                }
                // the post box: checked by the rules first, then the shared step, then the move with what the server says
                if (SWAPS.includes(op.type)) {
                    op.verified = verified;
                    swapped = true;              // (settled after the write even when refused: one may be found never sent)
                    await swapStep(op, { user, save, db, now, ctx, rev: row.rev });
                }
                // a swing at the Giant: the server looks which Giant stands and how much health it has left, plays the swing,
                // and adds what it took to the shared bar (only as much as was left). The one the player swung at before, if
                // it is not settled yet, is settled first.
                if (op.type === 'giantHit') {
                    if (!verified) throw new Error('Add an email in Settings to fight the Giant.');
                    giantCan(save, ctx);
                    const g = await giantCall(() => giantShared(db, now, true));
                    if (g.fellAt != null) throw new Error('The Giant is down. A new one comes a day after it falls.');
                    const week = g.week;
                    const had = giantOf(save);
                    if (had.week && had.week !== week && !had.done.includes(had.week)) await giantSettle(save, user, db, now, made, (s) => { save = s; }, g);
                    giantCan(save, ctx, week);
                    op.luck = [luckOf(seed())];
                    const left = g.hp - g.dealt;
                    // (in Giant's Hollow: close after another player's swing, the squad hits harder; its catapult built, its
                    // boulder after the fight)
                    const hollow = featureOn('hollow');
                    const friend = hollow ? togetherWith(g.by, user, now) : null;
                    const f = giantFight({ seed: giantSeed(save, op, week, ctx.dateKey), squad: giantSquad(save, now, !!friend), left });
                    const boulder = hollow && catapultState(g.parts).built ? boulderOf(left, f.dealt, g.hp) : 0;
                    const r = await giantCall(() => db.giantHit(user, week, profileOf(save).name, f.dealt + boulder, g.hp, now, oldestWeek(week, g.prev)));
                    giantCache.delete(giantKey(db));
                    op.hit = { week, left, used: r.used, total: r.dealt, hp: r.hp, fell: r.fell, ...(friend ? { together: true, friend: friend.name } : {}), ...(boulder ? { boulder } : {}) };
                }
                // a Cave fight: the friend's helper the player took, as its owner's cards are now (server/lend.js)
                if (op.type === 'startBattle') await lendFight(op, { user, verified, save, db, now });
                if (MINTS.includes(op.type)) {
                    const counts = mintPlan(save, op, now);
                    // make sure the move is allowed before any card number is used up
                    applyOp(save, { ...op, serials: counts.map((_, i) => Number.MAX_SAFE_INTEGER - i) }, ctx);
                    op.serials = await mintAll(db, user, counts);
                }
                const out = made(op);
                if (op.type === 'finishBattle' && out.result?.won && out.result.helper) lendWins.push(out.result.helper);
                if (builtAfter) {
                    giantCache.delete(giantKey(db));
                    out.result = { ...out.result, catapult: builtAfter };
                }
                if (townAfter) {
                    // (the gift that reached the last mark: built for good, once the gift is the save's, as the lot goes on)
                    await townBuild(db, townAfter, now);
                    const done = builtList().includes(townAfter.week);
                    const marks = made({ type: 'townMarks', week: townAfter.week, reached: townAfter.reached, pts: townAfter.mine, closed: done, ...(done ? { settled: true } : {}),
                        ...(townBefore !== undefined && townAfter.week === townLegacy ? { before: townBefore } : {}) });
                    out.result = { ...out.result, marks: marks.result.paid, town: townLook(townAfter) };
                }
                // (an offer taken back: what it held is given at once, the Market's way)
                if (op.type === 'swapCancel') {
                    const back = ((await quiet(() => db.marketOwed(user))) || []).filter((r) => !owedGiven.includes(r.id));
                    if (back.length) {
                        made({ type: 'marketGot', rows: back });
                        owedGiven.push(...back.map((r) => r.id));
                    }
                }
                // a treasure fished up or shaken out (or traded for at a merchant: the Golden Scales): told to everybody, with who and its number
                if (op.type === 'fishReel' || op.type === 'fishAuto' || op.type === 'shake' || op.type === 'merchantTrade') {
                    for (const c of out.result?.cards || []) {
                        const card = save.cards[c.uid];
                        if (card && CARDS[card.id]?.kind === 'treasure') await quiet(() => db.findAdd({ user, name: profileOf(save).name, card: card.id, n: card.n, at: now }));
                    }
                }
                // one dug up in the mine, the same (a find's `treasures`)
                if (op.type === 'mineHit') {
                    for (const c of (out.result?.finds || []).flatMap((f) => f.treasures || [])) {
                        const card = save.cards[c.uid];
                        if (card && CARDS[card.id]?.kind === 'treasure') await quiet(() => db.findAdd({ user, name: profileOf(save).name, card: card.id, n: card.n, at: now }));
                    }
                }
                // the swing that felled the Giant: this player is paid at once (the others as they come: giantSettle)
                if (op.type === 'giantHit' && out.result?.fell) await giantSettle(save, user, db, now, made, (s) => { save = s; });
                // every Forest win brings the next boss closer, for everybody
                if ((op.type === 'forestFight' || op.type === 'forestGrass') && out.result?.won) await db.forestBossCut(T.forest.boss.cutMs);
                // the first of everybody to give a thing is named in the Hall of Firsts, and paid for it by letter
                if (op.type === 'museumGive' && verified && await quiet(() => db.museumFirst(user, profileOf(save).name, op.find, now))) made({ type: 'museumFirst', find: op.find });
                if (numbered) markDone(raw.page, raw.seq);
                results.push({ result: out.result });
            } catch (e) {
                // A move that fails stops the rest, and the save is written as it was before it: the moves before
                // it stand (a bet lost, a Bazaar trade made: the database has them, and so must the save). What it
                // did itself at the Market is undone. One that failed by a bug, not a rule, is told as a refusal.
                for (const id of listedNow.splice(marks[0])) await quiet(() => db.tradeCancel(id, user));
                for (const id of boughtNow.splice(marks[1])) await quiet(() => db.tradeUnbuy(id, user));
                for (const b of bidNow.splice(marks[2])) await quiet(() => db.tradeUnbid(b.id, user, b.amount));
                await undoMore(db, user, placedNow.splice(marks[3]), cancelledNow.splice(marks[4]));
                results.push({ error: refusal(e) });
                break;
            }
        }
        // the town hall's bingo (js/game/bingo.js): the squares of the week the player did by now, told to everybody's card
        // (the first to tell one puts their face on it); each line they fill pays at once
        if (featureOn('bingo') && builtTown('townhall')) {
            const did = bingoNew(save, week);
            if (did.length) {
                const p = profileOf(save, now);
                const rows = await quiet(() => db.bingoDo(user, p.name, p.look, p.hat || '', week, did));
                if (rows) made({ type: 'bingoLines', week, did, done: bingoBoard(week, rows, user).done });
            }
        }
        const changes = changesOf(before, save.cards);
        // (what the Market kept for the player and the save now holds is marked given with the write itself)
        const rev = await db.write(user, withoutCards(save), row.rev, { ...changes, fresh: !!row.inline, owed: owedGiven });
        listedNow = [];
        boughtNow = [];
        bidNow = [];
        placedNow = [];
        cancelledNow = [];
        // What others see of this player, updated once the save is written: the player need not wait for it
        // (`defer`: the real server finishes it after the answer has gone).
        const stats = dayStats(save, ctx.dateKey), ever = everStats(save);
        const casino = casinoStats(save, ctx.dateKey);
        const otter = otterRow(save, now);
        const name = profileOf(save).name;
        if (results.some((r) => r.error)) rec.refused();
        const first = ops[0]?.type;                 // (a page can send any word here: only a move's name is counted)
        rec.took(performance.now() - t0, !ops.length ? 'none' : Object.hasOwn(MOVES, first) || LOOKS.has(first) ? first : 'other');
        await defer(async () => {
            // on the leaderboard: what a confirmed player stands with today and of all time, when it changed (or once a day).
            // (Only once the day's prizes were looked for: yesterday's row decides them, and is not to go first.)
            if (verified && save.fishing.boardDay === ctx.dateKey && (boardNew || JSON.stringify([stats, ever]) !== statsBefore)) {
                await quiet(() => db.boardSet(user, { name, day: ctx.dateKey, ...stats, ever }));
            }
            if (verified && casino.ever && save.casino.boardDay === ctx.dateKey && (casinoNew || JSON.stringify(casino) !== casinoBefore)) {
                await quiet(() => db.casinoSet(user, { name, date: ctx.dateKey, day: casino.day, ever: casino.ever }));
            }
            // the mine's leaderboard (js/game/minelog.js): the blocks a confirmed player broke and the Mining XP they got,
            // today and of all time, when it changed (once the day's prizes were looked for, as the casino's)
            const mined = mineStats(save, ctx.dateKey);
            if (verified && mined.ever && save.mining.boardDay === ctx.dateKey && (mineNew || JSON.stringify(mined) !== mineBefore)) {
                await quiet(() => db.mineBoardSet(user, { name, date: ctx.dateKey, day: mined.day, ever: mined.ever }));
            }
            // the Deep: how deep a confirmed player got this week, when it changed (once this week's prizes were looked for)
            const deep = deepRow(save, now);
            if (verified && deep && save.deep.boardWeek === week && (deepNew || JSON.stringify(deep) !== deepBefore)) {
                await quiet(() => db.deepSet(user, { name, ...deep }));
            }
            // the fisher otter at work, for everybody to see at the River (when it changed)
            if (JSON.stringify(otter) !== otterBefore) await quiet(() => db.otterSet(user, otter));
            // the post box: the offers sent are on their way now, those taken paid to their senders (swap_settle)
            if (swapped) await quiet(() => db.swapSettle(user, now));
            // a helper lent to friends: what they see of it, when it changed; the fights won with a friend's, for its owner
            await lendShare(save, user, verified, lendBefore, db, now);
            for (const h of lendWins) await lendWon(h, { user, verified, save, db, now });
            await quiet(() => db.statsAdd(user, ctx.dateKey, rec.rows()));
        });
        // the page holds the save as it was (it says which, `base`: the rev it was last sent): it is sent the save
        // without its cards, and only the cards that changed. Otherwise, all of it.
        if (!row.inline && Number.isInteger(base) && base === row.rev) return { status: 200, body: { save: withoutCards(save), cards: changes, rev, results, now } };
        return { status: 200, body: { save, rev, results, now } };
    } catch (e) {
        // (a card put up in a request whose save was never written: its listing is taken down again)
        for (const id of listedNow) await quiet(() => db.tradeCancel(id, user));
        for (const id of boughtNow) await quiet(() => db.tradeUnbuy(id, user));
        for (const b of bidNow) await quiet(() => db.tradeUnbid(b.id, user, b.amount));
        await undoMore(db, user, placedNow, cancelledNow);
        await db.unlock(user, now);           // (only the lock this request took: another may hold it by now)
        await quiet(() => db.statsAdd(user, dateKeyOf(now), { all: { error: 1 }, me: {}, cards: {}, stages: [] }));
        throw e;
    }
}

const SEAT = /^[a-z0-9]{6,24}$/;
const SEATS_KEPT = 12;                   // (pages taken over from, remembered: more devices than anybody has)
const ELSEWHERE = 'Your game goes on on another device.';

// ---- the mailbox's moves (polls and messages: read, vote, delete): each costs the database a call and needs no lock, so
// a page in a loop could send hundreds a minute. A player may make MAIL_MOST reads and MAIL_MOST votes or deletes in any
// MAIL_MS (the page itself makes about two reads in a minute at most: js/ui/polls.js, js/ui/feedback.js), and
// MAIL_PER_REQUEST in one request. Counted in this server instance's memory only (no table): each edge instance keeps
// its own count and forgets it when it stops, which is enough to stop a loop. (Sending a message has its own limit, in SQL.)
const MAIL_OPS = new Map([['pollLook', 'read'], ['feedbackLook', 'read'], ['pollVote', 'write'], ['pollDrop', 'write'], ['feedbackDrop', 'write']]);
const MAIL_MOST = 5;
const MAIL_MS = 60000;
const MAIL_PER_REQUEST = 3;
const MAIL_USERS = 5000;                 // (players counted at once at most: the oldest counts are dropped first)
const TOO_MANY = 'Too many at once. Try again in a minute.';
const mailTimes = new Map();             // `${user}|read` or `${user}|write` -> the times of that player's last ones
/** For the tests: every count starts again. */
export const forgetMail = () => mailTimes.clear();
/** Whether one more mailbox move of this player is too many now (if not, it is counted). */
function mailTooMany(user, type, now, mail) {
    if (++mail.n > MAIL_PER_REQUEST) return true;
    const k = `${user}|${MAIL_OPS.get(type)}`;
    const times = (mailTimes.get(k) || []).filter((t) => now - t < MAIL_MS && t <= now);
    if (times.length >= MAIL_MOST) { mailTimes.set(k, times); return true; }
    times.push(now);
    mailTimes.delete(k);                 // (kept newest last, so the oldest is the first to go)
    mailTimes.set(k, times);
    if (mailTimes.size > MAIL_USERS) mailTimes.delete(mailTimes.keys().next().value);
    return false;
}

/** The moves that only look at what all players share: they need no save and change none. */
const LOOKS = new Set(['swapLook', 'boardLook', 'tradeLook', 'casinoBoardLook', 'deepLook', 'mineBoardLook', 'museumLook', 'findLook', 'otterLook', 'bossLook', 'forestLook', 'giftLook', 'shakeLook', 'townLook', 'bingoLook', 'giantLook', 'mineLook',
    'pollLook', 'pollVote', 'pollDrop', 'feedbackLook', 'feedbackSend', 'feedbackDrop', 'switchLook', 'lendLook']);              // (a vote or a message is written, but no part of a save: it needs no lock)

/**
 * One look (a move in LOOKS) answered: { result } or { error }. Throws (an Error) where the move list is
 * to stop there (the Forest, gifts, shaking).
 */
async function look(raw, { user, verified, db, now, dateKey, mail = { n: 0 } }) {
    if (MAIL_OPS.has(raw.type) && mailTooMany(user, raw.type, now, mail)) return { error: TOO_MANY };
    if (raw.type === 'mineLook' && mineTooMany(mail, 'mineLooks')) return { error: TOO_MANY };
    // (the page asks a few at a time; past LOOK_MOST in one request, or a second message, nothing is asked of the database)
    mail.looks = (mail.looks || 0) + 1;
    if (mail.looks > LOOK_MOST || (raw.type === 'feedbackSend' && (mail.sent = (mail.sent || 0) + 1) > 1)) return { error: TOO_MANY };
    switch (raw.type) {
        case 'switchLook':                  // (the owner's switches: every answer says which are off, { off }: play above)
            return { result: {} };
        case 'boardLook': {                 // (the fishing leaderboard)
            const top = await quiet(() => db.boardTop(user, T.fishing.board.top, dateKey));
            return top ? { result: { now, verified, ...top } } : { error: 'The leaderboard cannot be read now. Try again later.' };
        }
        case 'tradeLook': {                 // (the Market: every card up, newest first; which are the player's)
            // who put a card up is not told (only "yours"): a seller alone learns, by letter, who bought theirs.
            // prices: what each card sold for, on average, in the last day and week ({ id: { d1, n1, d7, n7 } })
            // the Bazaar's book (every card with orders: its prices each side) and this player's orders
            const list = await quiet(() => db.tradeBrowse(now, T.trade.browse));
            if (!list) return { error: 'The Market cannot be reached now. Try again later.' };
            const [prices, book, orders] = await Promise.all([quiet(() => db.tradePrices(now)), quiet(() => db.bazaarBook(T.trade.bazaar.depth)), quiet(() => db.bazaarMine(user))]);
            return { result: { now, verified, prices: prices || {}, book: book || {}, orders: orders || [],
                list: list.map(({ seller, name, bidder, ...l }) => ({ ...l, mine: seller === user, lead: !!bidder && bidder === user })) } };
        }
        case 'casinoBoardLook': {           // (the casino's leaderboard: the day's and of all time)
            const top = await quiet(() => db.casinoTop(user, T.casino.board.top, dateKey));
            return top ? { result: { now, verified, ...top } } : { error: 'The leaderboard cannot be read now. Try again later.' };
        }
        case 'mineBoardLook': {             // (the mine's leaderboard: the day's and of all time)
            const top = await quiet(() => db.mineBoardTop(user, T.mining.board.top, dateKey));
            return top ? { result: { now, verified, ...top } } : { error: 'The leaderboard cannot be read now. Try again later.' };
        }
        case 'deepLook': {                  // (the Deep's leaderboard: this week's)
            const top = await quiet(() => db.deepTop(user, T.deep.top, weekKey(now)));
            return top ? { result: { now, verified, ...top } } : { error: 'The leaderboard cannot be read now. Try again later.' };
        }
        case 'museumLook': {                // (the museum's Hall of Firsts: who gave each find first, of everybody)
            const rows = await quiet(() => db.museumFirsts());
            return rows ? { result: { now, verified, firsts: rows.map(({ user: u, ...r }) => ({ ...r, me: u === user })) } } : { error: 'The Hall of Firsts cannot be read now. Try again later.' };
        }
        case 'townLook': {                  // (the Plaza's lot, or the town hall's board: each project's order, how far everybody got, its plaque)
            const keys = townPosted(now);
            if (!keys.length) return { result: { now, rest: true } };          // (every building built: the lot rests)
            const all = await Promise.all(keys.map((key) => quiet(() => db.townLook(key))));
            if (all.some((rows) => !rows)) return { error: 'The town board cannot be read now. Try again later.' };
            const sts = keys.map((key, i) => townState(key, all[i], user));
            for (const st of sts) await townBuild(db, st, now);            // (an order that reached its last mark: its building stands, if it did not yet)
            // (the first at the top, as a page of before 0.48.48 reads it; every one in `boards`)
            return { result: { now, ...townLook(sts[0]), boards: sts.map(townLook) } };
        }
        case 'bingoLook': {                 // (the town hall: the week's card, who did each square first, the lines full)
            if (!featureOn('bingo') || !builtTown('townhall')) return { error: 'That is not open yet.' };
            const week = weekKey(now);
            const rows = await quiet(() => db.bingoLook(week));
            return rows ? { result: { now, ...bingoBoard(week, rows, user) } } : { error: 'The bingo card cannot be read now. Try again later.' };
        }
        case 'findLook': {                  // (anywhere: treasures fished up in the last day, told to everybody)
            if (verified) await quiet(() => db.seen(user, now));      // (every open page asks this once a minute: who is online. A guest, made by anybody as often as they like, is not counted)
            const finds = await quiet(() => db.findsSince(now - FIND_MS));
            return { result: { now, finds: (finds || []).map(({ user: u, ...f }) => ({ ...f, me: u === user })) } };
        }
        case 'otterLook': {                 // (at the River: every fisher otter at work, offline players' too)
            const rows = await quiet(() => db.ottersAt(now - OTTER_SEEN_MS));
            return { result: { now, otters: (rows || []).map(({ user: u, ...o }) => ({ ...o, me: u === user })) } };
        }
        case 'pollLook': return pollsOf(user, verified, db, now);       // (the mailbox: what the owner asks the players)
        case 'pollVote': {
            if (!verified) return { error: 'Add an email in Settings to vote.' };
            if (!Number.isSafeInteger(raw.poll) || !Number.isInteger(raw.pick) || raw.pick < 0) return { error: 'There is no such answer.' };
            const note = typeof raw.note === 'string' ? cleanNote(raw.note) || null : null;
            const taken = await quiet(() => db.pollVote(user, raw.poll, raw.pick, now, note));
            if (taken === false) return { error: 'That poll is closed.' };
            return taken ? pollsOf(user, verified, db, now) : { error: 'Your vote did not get through. Try again.' };
        }
        case 'pollDrop': {                  // (a poll deleted from the mailbox, as an answer can be)
            if (!verified) return { error: 'Add an email in Settings first.' };
            if (!Number.isSafeInteger(raw.poll) || raw.poll < 1) return { error: 'There is no such letter.' };
            const gone = await quiet(() => db.pollDrop(user, raw.poll));
            return gone == null ? { error: 'The letter could not be deleted. Try again.' } : pollsOf(user, verified, db, now);
        }
        case 'feedbackLook': return feedbackOf(user, verified, db, now);       // (the mailbox: the player's messages, and the owner's answers)
        case 'feedbackSend': {              // (the button under the bell)
            if (!verified) return { error: 'Add an email in Settings to send messages.' };
            let m;
            try { m = cleanFeedback(raw); } catch (e) { return { error: e.message }; }
            const sent = await quiet(() => db.feedbackSend(user, m.kind, m.text, m.info, now));
            if (sent === 'many') return { error: 'That is a lot of messages for one day. Try again tomorrow.' };
            return sent === 'ok' ? feedbackOf(user, verified, db, now) : { error: 'Your message did not get through. Try again.' };
        }
        case 'feedbackDrop': {              // (an answer deleted from the mailbox)
            if (!verified) return { error: 'Add an email in Settings first.' };
            if (!Number.isSafeInteger(raw.id) || raw.id < 1) return { error: 'There is no such letter.' };
            const gone = await quiet(() => db.feedbackDrop(user, raw.id));
            return gone == null ? { error: 'The letter could not be deleted. Try again.' } : feedbackOf(user, verified, db, now);
        }
        case 'swapLook': return swapLook(raw, { user, verified, db, now });
        case 'lendLook': return lendLook(user, verified, db, now);         // (friends' helpers: server/lend.js)
        case 'giantLook': {                 // (the Giant's shared health bar, and who took the most of it)
            const r = await quiet(() => giantSeen(user, db, now));
            return r ? { result: r } : { error: 'The Giant cannot be seen now. Try again later.' };
        }
        case 'bossLook': return { result: await bossLook(db, now) };      // (anywhere: is a boss out? for the notice every player gets)
        case 'giftLook': return { result: await giftLook(db, now) };
        case 'shakeLook': return { result: await shakeLook(user, db, now, raw.scene, verified) };
        case 'mineLook': {                  // (the mine: everybody's hits on today's rock of a floor, and what is put down in it)
            const floor = raw.floor ?? 1;
            if (!isFloor(floor)) return { error: 'There is no such floor in the mine.' };
            const m = await db.mineLook(mineKey(dateKey, floor));
            return { result: { day: dateKey, ...(floor > 1 ? { floor } : {}), cells: m.hits, things: m.things } };
        }
        default: return { result: await forestLook(user, db, now) };     // (forestLook)
    }
}

// (the mine's moves each cost the database a few calls, a look sends the whole day's rock back: the page sends one hit
// move, one put and one look at a time. More in one request are refused.)
const MINE_PER_REQUEST = { mineLooks: 2, mineMoves: 4 };
/** Whether one more mine look or move (`what`) in this request is too many (if not, it is counted). */
function mineTooMany(count, what) {
    count[what] = (count[what] || 0) + 1;
    return count[what] > MINE_PER_REQUEST[what];
}

const DAY_MS = 24 * 3600 * 1000;
// (hits dug in yesterday's mine and sent just after midnight still go on it, this long into the new day)
const MINE_LATE_MS = 90 * 1000;
/** The day a mine move goes on: the one it says it was made in (`op.day`, none from an older page: today), when that is
 *  today or yesterday's within MINE_LATE_MS of midnight; else null (it is not put anywhere). */
function mineDayOf(op, now, today) {
    const d = op.day ?? today;
    if (d === today) return today;
    return d === dateKeyOf(now - DAY_MS) && now - Date.parse(`${today}T00:00:00Z`) < MINE_LATE_MS ? d : null;
}
/** The mines whose finds may still be taken: today's and the days before it (T.mining.keepDays in all). */
const mineDays = (now) => Array.from({ length: T.mining.keepDays }, (_, k) => dateKeyOf(now - k * DAY_MS));
// (a vein broken in the night's last moments, its hits sent just after: still the night's, this long into the day)
const VEIN_LATE_MS = 30 * 1000;
/** A mineHit move's hits put on the shared rock of its floor: `op.done` (the hits counted on each) and `op.claims` set. */
async function mineDig(save, user, op, db, now, ctx) {
    const floor = op.floor ?? 1;
    if (!isFloor(floor)) throw new Error('There is no such floor in the mine.');
    const hits = cleanHits(op.hits || [], 40, floor);
    if (!hits) throw new Error('That is not a way to dig.');
    const blast = op.blast ?? null;
    // (what goes on that rock: dynamite, a Blasting Charge, a Drill the way `dir`: js/game/mineitems.js)
    const tool = blast === null ? null : op.tool ?? 'dynamite';
    if (blast !== null && (!Number.isInteger(blast) || !BLAST_KINDS.includes(tool) || (tool === 'drill' && !DIRS.includes(op.dir)))) throw new Error('That is not a way to dig.');
    // (a move made in another day's mine: its cell numbers are of that day's layout, never put on today's. Yesterday's
    // hits sent just after midnight still count there; anything else goes nowhere, and only the finds are given)
    const day = mineDayOf(op, now, ctx.dateKey);
    if (day !== ctx.dateKey && blast !== null) throw new Error(tool === 'dynamite' ? 'A new mine has opened: the dynamite is still yours.' : 'A new mine has opened: what you hold is still yours.');
    if (!day) hits.length = 0;
    applyOp(save, { ...op, done: [], claims: [], swings: 0, blasted: blast === null ? null : [] }, ctx);   // (the player may be there at all; has the dynamite)
    // (a floor below: its rock is only hit by a player who climbed down to it that day)
    if (floor > 1 && (hits.length || blast !== null) && !wentDown(save.mining, day, floor)) throw new Error(downHidden(floor));
    const lay = mineLayout(day || ctx.dateKey, floor), days = mineDays(now);
    const look = hits.length || blast !== null ? await db.mineLook(mineKey(day, floor)) : { hits: [], things: [] };
    const state = new Map(look.hits);
    const things = new Map(look.things.map(([c, code]) => [c, CODE_THING[code]]));
    let left = hitsAllowed(save.mining, now);                       // (no more than a swing's pace since the last hits)
    let reached = reachedFloor(lay, state);
    // the crystal veins glowing now (at night): one broken by this player's hit is theirs (`op.veins`, with its claim)
    const night = veinNight(now) || veinNight(now - VEIN_LATE_MS);
    const glowing = day && night && floor === 1 ? veinsOf(day, night) : new Set();
    const veins = [];
    const glowed = (cell, r) => { if (r.broke && glowing.has(cell)) veins.push([day, night, cell]); };
    // (the dynamite's rock checked before any hit is written: a refused move must leave the shared rock as it was, or
    // its hits would stand without the save's pace being charged for them, again and again)
    if (blast !== null && !canHit(lay, state, blast, reached)) throw new Error(tool === 'dynamite' ? 'Dynamite goes on rock beside the floor you can reach.' : 'That goes on rock beside the floor you can reach.');
    // (and not on rock too hard for it: dynamite breaks up to T.mining.kit.dynamite.hard, a Blasting Charge harder)
    if (blast !== null && tool !== 'drill' && tooHardFor(lay, blast, tool)) throw new Error(tool === 'dynamite' ? `Too hard: needs a ${KIT_NAMES.charge}` : `Too hard for a ${KIT_NAMES[tool]}.`);
    const done = [];
    let swings = 0;
    for (const [cell, n] of hits) {
        const want = Math.min(n, left);
        if (want < 1) break;
        if (!canHit(lay, state, cell, reached)) continue;           // (somebody broke it first, or it is not beside floor)
        // (what a swing counts on the rock, in eighths of a hit: the player's pickaxe, half on rock one harder, more
        // beside a support; asked for no more than the rock still takes, as the database would count it)
        const each = swingHits(save, things, cell, lay, now), hp = hpAt(lay, cell);
        if (!each) continue;                                        // (too hard for the pickaxe: no swing counted, none charged)
        const r = await hitRock(db, user, mineKey(day, floor), cell, Math.min(want * each, hp - (state.get(cell) || 0)), hp, mineKey(days.at(-1)));
        state.set(cell, r.hits);
        if (r.hits >= hp) reached = reachedFloor(lay, state);
        if (r.used) { const sw = Math.ceil(r.used / each); done.push([cell, r.used]); left -= sw; swings += sw; }
        glowed(cell, r);
    }
    op.done = done;
    op.swings = swings;
    // dynamite: put on rock that can be hit, it breaks the rock round it at once (outside the swings' pace): all theirs
    if (blast !== null && !canHit(lay, state, blast, reached)) {
        op.blast = null;                                            // (the hits sent with it broke that rock already: no stick used)
        op.blasted = null;
    } else if (blast !== null) {
        const blasted = [];
        for (const cell of toolCells(lay, state, blast, tool, op.dir)) {
            const hp = hpAt(lay, cell);
            const r = await hitRock(db, user, mineKey(day, floor), cell, Math.max(1, hp - (state.get(cell) || 0)), hp, mineKey(days.at(-1)));
            state.set(cell, r.hits);
            if (r.used) blasted.push([cell, r.used]);
            glowed(cell, r);
        }
        op.blasted = blasted;
    }
    op.veins = veins;
    // (the database keeps a day's floor under its layout's key: back to plain days and floors for the move)
    // (only the cells not taken yet are asked for: the rest would be sent for nothing, each time)
    const keys = days.flatMap((d) => Array.from({ length: lastFloor() }, (_, k) => [d, k + 1]));
    const got = Object.fromEntries(keys.map(([d, f]) => [mineKey(d, f), save.mining?.got?.[gotKey(d, f)] || []]));
    op.claims = (await db.mineMine(user, keys.map(([d, f]) => mineKey(d, f)), got))
        .map(([key, ...rest]) => { const k = keyOf(key); return k ? [k.day, ...rest.slice(0, 3), k.floor] : null; })
        .filter((c) => c && c[1] < geoOf(c[4]).size);                   // (not a Flare's light: a cell past the floor's grid)
}

/** `n` (1 or more) hits on a cell of the shared rock (in eighths), asked of the database HIT_MOST at a time (a floor
 *  below's rock can take more at once than mine_hit counts at a call): { hits, used, broke } as one call's. */
async function hitRock(db, user, key, cell, n, hp, oldest) {
    let r = null, used = 0;
    for (let left = n; left > 0;) {
        const ask = Math.min(left, HIT_MOST);
        r = await db.mineHit(user, key, cell, ask, hp, oldest);
        used += r.used;
        left -= ask;
        if (r.used < ask || r.broke) break;                         // (the rock took no more)
    }
    return { hits: r.hits, used, broke: r.broke };
}

/** A mineDown move: down the shaft of the floor above (`op.floor` - 1) to `op.floor`, if anybody broke that floor's way
 *  down today: `op.open` set (the move checks the Mining level and the floor above). */
async function mineDownDo(save, op, db, ctx) {
    if ((op.day ?? ctx.dateKey) !== ctx.dateKey) throw new Error('A new mine has opened: its way down is somewhere else today.');
    if (!isFloor(op.floor) || op.floor < 2) throw new Error('There is no such floor in the mine.');
    applyOp(save, { ...op, open: true }, ctx);                      // (the level, the floor above: before the database is asked)
    const above = mineLayout(ctx.dateKey, op.floor - 1);
    const look = await db.mineLook(mineKey(ctx.dateKey, op.floor - 1));
    if (!gateOpen(above, new Map(look.hits))) throw new Error(downHidden(op.floor));
    op.open = true;
}

/** A mineUse move (js/game/mineitems.js): a Flare's light put on its floor of today's mine, for everybody on it, kept as
 *  a hit on FLARE_CELL (past the floor's grid: nobody digs there; a look tells it with the hits); `op.lit` set. Lit once
 *  a day a floor: the first to light it (the database counts the one hit once). The other items are the move's alone. */
async function mineUseDo(save, user, op, db, ctx) {
    if ((op.day ?? ctx.dateKey) !== ctx.dateKey) throw new Error('A new mine has opened: what you hold is still yours.');
    if (op.kind !== 'flare') return;
    applyOp(save, { ...op, lit: true }, ctx);                       // (held, on that floor, a way down there: before the database is asked)
    // (its way down broken already: nothing to light, the Flare kept: bug hunt 5)
    const lay = mineLayout(ctx.dateKey, op.floor ?? 1);
    if (reachedFloor(lay, new Map((await db.mineLook(mineKey(ctx.dateKey, op.floor ?? 1))).hits)).has(lay.gate)) throw new Error(FLARE_OPEN);
    const r = await db.mineHit(user, mineKey(ctx.dateKey, op.floor ?? 1), FLARE_CELL, 1, 1, mineKey(mineDays(ctx.now).at(-1)));
    if (!r.used) throw new Error(FLARE_LIT);
    op.lit = true;
}

/** A minePut move's things put down on the shared floor: `op.put` set to the cells it went on (none: refused). */
async function minePutDo(save, user, op, db, ctx) {
    const cells = Array.isArray(op.cells) && op.cells.length >= 1 && op.cells.length <= 40 && op.cells.every(Number.isInteger) ? [...new Set(op.cells)] : null;
    if (!cells || !Object.hasOwn(THING_CODE, op.kind)) throw new Error('That cannot be put down.');
    if ((op.day ?? ctx.dateKey) !== ctx.dateKey) throw new Error('A new mine has opened: what you put down is still yours.');      // (other cells there)
    applyOp(save, { ...op, put: cells }, ctx);                      // (the player may be there, and has that many; on a floor below, went down)
    const floor = op.floor ?? 1;
    const day = ctx.dateKey, lay = mineLayout(day, floor);
    const look = await db.mineLook(mineKey(day, floor));
    const state = new Map(look.hits), things = new Map(look.things.map(([c, code]) => [c, CODE_THING[code]]));
    const reached = reachedFloor(lay, state);
    const ok = cells.filter((c) => canPut(lay, state, things, c, reached));
    if (!ok.length) throw new Error(cells.length > 1 ? 'Those go on the dug floor, one a cell.' : 'That goes on the dug floor, where nothing is yet.');
    const put = await db.minePut(user, mineKey(day, floor), ok, THING_CODE[op.kind], T.mining.thingsMost);
    if (!put.length) throw new Error(things.size >= T.mining.thingsMost ? 'Today\'s mine is full of things.' : 'Somebody put something there first.');
    op.put = put;
}

/** How a town order stands, as the page is told (js/ui/town.js): no player's id, only names and whether it is theirs. */
function townLook(st) {
    return { week: st.week, project: st.order.project, rows: st.order.rows.map((r) => ({ ...r, got: st.totals[r.id] || 0, mine: st.mineBy[r.id] || 0 })),
        reached: st.reached, pct: st.pct, mine: st.mine, top: st.top, givers: st.givers };
}

/** The polls in a player's mailbox. Only those with a confirmed email are asked: a guest account is made by anybody, as often as they like. */
async function pollsOf(user, verified, db, now) {
    const polls = verified ? await quiet(() => db.pollsFor(user, now)) : [];
    return polls ? { result: { now, polls } } : { error: 'The polls cannot be read now.' };
}

/** A player's own messages and the owner's answers (none for a guest, who cannot send). */
async function feedbackOf(user, verified, db, now) {
    const list = verified ? await quiet(() => db.feedbackFor(user, now)) : [];
    return list ? { result: { now, messages: list } } : { error: 'Your messages cannot be read now.' };
}

/** The otter a save has at work, as everybody sees it ({ name, rarity, skin, since, fullAt }), or null. */
function otterRow(save, now) {
    const o = workingOtter(save);
    return o ? { name: profileOf(save).name, rarity: o.rarity, skin: o.skin, since: o.since, fullAt: basketOf(save, now).fullAt } : null;
}

/**
 * A save from before golden and rainbow cards had counts of their own: such a card holds a number of
 * its design's plain count. Each takes the next number of its own count here, the oldest card first,
 * and goes under its new key. (Its old number stays in the ledger and is never given again.)
 */
async function recount(save, user, db) {
    const cards = Object.values(save.cards).filter((card) => card.m).sort((a, b) => a.at - b.at || a.n - b.n || (a.id < b.id ? -1 : 1));
    const numbers = await mintAll(db, user, cards.map((card) => countOf(card.id, card.m)));
    cards.forEach((card, j) => { card.n = numbers[j]; });
    return rekey(save);
}

/** A boss by its id, with its times when it is the last one (a fight's start can hang on its end). */
async function bossFor(id, db, now) {
    const last = bossOf(await db.forestBoss(now));
    return last?.id === String(id) ? last : bossById(id);
}

/**
 * The boss fights a player joined and won but did not take the loot of (they walked away, or the game
 * was shut): `payMs` after such a fight started, its loot is given here, and a letter says what it was.
 * Until every fight of that boss they were in is settled, the save keeps which boss it was. `paid(before, after, op,
 * result)` is told of each claim made (for the stats page's count).
 */
async function payBoss(save, user, db, now, ctx, paid = () => {}) {
    const boss = await bossFor(save.forest.joined, db, now);
    if (!boss) return { ...save, forest: { ...save.forest, joined: null } };
    const st = bossState(boss, await db.forestJoins(boss.id), now);
    let waiting = false;
    for (const a of st.attempts) {
        if (!a.members.some((m) => m.user === user)) continue;
        // (one alone never fights: their attempt is settled once the boss is gone, or a newer one is out)
        if (!a.started) { if (a.startsAt != null || (boss.end != null && now < boss.end)) waiting = true; continue; }
        if (now < a.startsAt + T.forest.boss.payMs) { waiting = true; continue; }
        if (!a.won || save.forest.claimed.includes(`${boss.id}.${a.attempt}`)) continue;
        const op = { type: 'forestClaim', boss: boss.id, attempt: a.attempt, party: a.members.map((m) => m.unit), ...(Number.isFinite(boss.start) ? { start: boss.start } : {}) };
        const counts = mintPlan(save, op, now);
        op.serials = await mintAll(db, user, counts);
        const out = applyOp(save, op, ctx);
        const r = out.result;
        paid(save, out.save, op, r);
        save = out.save;
        save.letters = keepLetters([...(save.letters || []), { at: now, kind: 'bossWon', boss: boss.cardId, pack: r.pack, coins: r.coins, flakes: r.flakes || 0,
            cards: (r.cards || []).map((c) => gotCard(save, c)?.id).filter(Boolean), read: false }]);
    }
    return waiting ? save : { ...save, forest: { ...save.forest, joined: null } };
}

/** Joins the boss that is out now with the player's Forest creature. Throws a message when it cannot. */
async function forestJoin(save, user, bossId, db, now) {
    const boss = bossAt(await db.forestBoss(now), now);
    if (!boss || String(bossId) !== boss.id) throw new Error('The boss is not here.');
    if (!isOpen(save, 'forest')) throw new Error(`The Forest opens at level ${unlockLevel('forest')}.`);
    if (liveOff('forest')) throw new Error(offWords(offSwitch('forest')));        // (switched off for a while: no joining either)
    const unit = furious(buddyUnit(save, awayUids(save)), save, now);       // as strong as it is when it joins
    if (!unit) throw new Error('Bring a creature to the Forest first.');
    const B = T.forest.boss;
    // two tries: the attempt this player saw may start just before they get in
    for (let tries = 0; tries < 2; tries++) {
        const st = bossState(boss, await db.forestJoins(boss.id), now);
        if (st.beaten) throw new Error('The boss was beaten already.');
        // (the save keeps which boss was joined: if the player is away when the fight is won, payBoss pays them)
        if (st.attempts.some((a) => !a.started && a.members.some((m) => m.user === user))) { save.forest.joined = boss.id; return; }
        if (await db.forestJoin({ boss: boss.id, attempt: st.open, user, name: profileOf(save).name, unit, now, party: B.party, waitMs: B.waitMs })) {
            save.forest.joined = boss.id;
            save.forest.fought = buddyOf(save, awayUids(save));        // (the creature that fights takes the boss's XP: forestClaim)
            return;
        }
    }
    throw new Error('The fight is starting without you. Try the next one.');
}

/**
 * What the Forest holds now, for one player: the spots ({ spot: { gen, back } }, only those ever
 * fought), and the boss: who is out now and how the attempts on it stand (`me` marks the player's
 * place; no other player's account is named), or when the next one comes.
 */
async function forestLook(user, db, now) {
    const spots = Object.fromEntries(Object.entries(await db.forestSpots()).map(([spot, r]) => [spot, { gen: r.gen, back: r.gone == null ? 0 : r.gone + T.forest.respawnMs }]));
    const rec = await db.forestBoss(now);
    const boss = bossShown(rec, now);              // (just gone: still told about, `over`, so its last fight is seen)
    let fights = null;
    if (boss) {
        const st = bossState(boss, await db.forestJoins(boss.id), now);
        fights = {
            over: now >= boss.end, beaten: st.beaten, open: st.open,
            attempts: st.attempts.map((a) => ({
                attempt: a.attempt, startsAt: a.startsAt, started: a.started, won: a.won,
                members: a.members.map((m) => ({ name: m.name, unit: m.unit, at: m.at, me: m.user === user })),
            })),
        };
    }
    return { now, spots, boss: boss && { ...boss, ...fights }, next: { start: bossDue(rec) } };
}

/** Only whether the Forest's boss is out: { now, boss: { id, start, end } or null, next: { start } }. */
async function bossLook(db, now) {
    const rec = await db.forestBoss(now);
    const boss = bossAt(rec, now);
    // beaten: a party won a fight with it (it stays out till its end, but there is nothing more to join)
    const beaten = boss ? bossState(boss, await db.forestJoins(boss.id), now).beaten : false;
    return { now, boss: boss && { id: boss.id, start: boss.start, end: boss.end, beaten }, next: { start: bossDue(rec) } };
}

/**
 * The event's gifts now: { now, event (its id, or null out of one), gifts: { scene: { slot: { gen, back } } } }
 * (back: when a gift lies in that slot again; 0 when it never was taken). Every slot is named.
 */
async function giftLook(db, now) {
    const ev = eventAt(now);
    if (!ev) return { now, event: null, gifts: {} };
    const taken = await db.giftSpots(ev.id);
    const gifts = {};
    for (const scene of GIFT_SCENES) {
        gifts[scene] = {};
        for (let slot = 0; slot < slotsOf(ev, scene); slot++) {
            const r = taken[giftKey(scene, slot)];
            gifts[scene][slot] = { gen: r?.gen ?? 0, back: r?.gone == null ? 0 : r.gone + ev.gifts.respawnMs };
        }
    }
    return { now, event: ev.id, gifts };
}

/** How long a shaken thing takes to sparkle again now: by how many players are online (respawnFor). */
async function shakeRespawn(db, now) {
    return respawnFor((await quiet(() => db.onlineSince(now - T.forage.onlineMs))) || 1);
}

/**
 * What is shaken now: { now, online, respawnMs, shakes: { 'scene.kind.slot': { gen, back } } } (back: when it
 * sparkles again, by the regrowing time of now; 0 when it never was shaken). Every slot of every map is named.
 * The player asking is online.
 */
/** Where the sparkles stand: of the map `scene` only when one is asked for (the page asks for its own), every map's else. */
async function shakeLook(user, db, now, scene = null, verified = false) {
    if (verified) await quiet(() => db.seen(user, now));
    const online = Math.max(1, (await quiet(() => db.onlineSince(now - T.forage.onlineMs))) || 1);
    const respawnMs = respawnFor(online);
    const taken = await db.shakeSpots();
    const shakes = {};
    const one = SHAKE_SCENES.includes(scene) ? scene : null;
    for (const s of ALL_SLOTS) {
        if (one && s.scene !== one) continue;
        const key = shakeKey(s.scene, s.kind, s.slot);
        const r = taken[key];
        shakes[key] = { gen: r?.gen ?? 0, back: r?.gone == null ? 0 : r.gone + respawnMs };
    }
    return { now, online, respawnMs, shakes, ...(one ? { scene: one } : {}) };
}

/** A call to the Market's tables: what fails there is told to the player as the Market out of reach. */
/** The Market's moves: only for players who confirmed their email. */
const TRADES = ['tradeList', 'tradeBuy', 'tradeBid', 'bazaarSell', 'bazaarBuy', 'bazaarOrder', 'bazaarCancel'];

async function market(call) {
    try { return await call(); } catch { throw new Error('The Market cannot be reached now. Try again later.'); }
}

/**
 * A call for the leaderboard that may fail (its tables not made yet, say) without the game failing:
 * its answer, or null.
 */
async function quiet(call) {
    try { return await call(); } catch { return null; }
}

export const LOCK_MS = 15000;

// ---- a request's time. Its lock runs out after LOCK_MS: another request may then take the save, and the slow one's
// write is refused (save_write), its Market steps undone after the other side may have acted on them. So no move is
// begun past MOVES_MS: the rest are refused (TOO_LONG), and the save is written while the lock surely holds.
// (A normal request takes well under a second.)
export const MOVES_MS = LOCK_MS / 2;
const TOO_LONG = 'That took too long: the rest of your moves were not made. Try again.';
let clock = () => performance.now();
/** For the tests: the clock a request's time is read by (none: the real one). */
export const setClock = (f) => { clock = f || (() => performance.now()); };
const LOOK_MOST = 12;                    // (looks answered in one request: the page sends a handful at most)

/** What a request did at the Bazaar and the Market's cancels, undone when its save is not written (or the move failed
 * after them): its orders taken off the book (what was filled at once stands), the listings and orders it took back
 * put up again (nobody can have touched a cancelled one). */
async function undoMore(db, user, placed, cancelled) {
    for (const id of placed) await quiet(() => db.bazaarCancel(id, user));
    for (const c of cancelled) await quiet(() => (c.bazaar ? db.bazaarUncancel(c.id, user) : db.tradeUncancel(c.id, user)));
}
// ---- the post box: gifts and swaps between friends (js/game/trade.js; the database's side: tools/supabase/schema.sql
// swap_offers). What is laid down leaves its sender's save with the move that sends it, and is held in the offer; what is
// asked leaves the taker's with the move that accepts it. The database settles an offer only by what the saves say once
// they were written (swap.sent, swap.took: swap_settle), so a request whose save is never written undoes nothing by hand.
const SWAPS = ['swapOffer', 'swapAccept', 'swapCancel', 'swapDecline'];
// (DAY_MS: the mine's, above, the same day long)
const dayStartOf = (now) => Math.floor(now / DAY_MS) * DAY_MS;      // (the day changes at midnight UTC, as dateKeyOf)
const nameOf = (r) => (typeof r.name === 'string' && r.name ? r.name : defaultProfile(r.seed).name).slice(0, 40);

/** The friends a player can send to: players with a confirmed email seen lately, at the Market's level, not themselves:
 *  [{ user, to: their handle, name, lv }] (`user` never leaves the server). */
async function swapFriends(db, user, now) {
    const rows = await market(() => db.swapPlayers(now - T.swap.seenDays * DAY_MS, T.swap.friends));
    // (at the Market's level, or kept from before the levels moved, as isOpen says: bug hunt 5; `kept` is told by the
    // database since 0.48.38, none from one of before)
    return (rows || []).filter((r) => r.user !== user && isOpen({ player: { xp: Number(r.xp) || 0, kept: Array.isArray(r.kept) ? r.kept : [] } }, 'market'))
        .map((r) => ({ user: r.user, to: friendHandle(r.user), name: nameOf(r), lv: playerLevelInfo(Number(r.xp) || 0).level }));
}

/** The server's part of a post box move, before the move itself is made with what it says (op.placed, op.offer and
 *  op.settled, op.done). Throws a message when it cannot be done. */
async function swapStep(op, { user, save, db, now, ctx, rev }) {
    if (op.type === 'swapOffer') {
        const { result } = applyOp(save, op, ctx);              // (the giver's side checked first)
        const friend = (await swapFriends(db, user, now)).find((f) => f.to === op.to);
        if (!friend) throw new Error('That friend cannot get offers now.');
        // what is asked: of the friend's cards and stacks that could go now, copied as they are (only shown: what goes on
        // accepting is what they hold then)
        const ask = swapSide(op.ask);
        let asked = { cards: [], stacks: {} };
        if (!swapEmpty(ask)) {
            const theirs = await market(() => db.swapHeld(friend.user));
            if (!theirs) throw new Error('That friend cannot get offers now.');
            const shelf = swapShelf(theirs, new Set(teamUids(theirs)), now);
            const byUid = new Map(shelf.cards.map((c) => [uidOf(c), c]));
            const cards = ask.cards.map((uid) => byUid.get(uid));
            if (cards.some((c) => !c)) throw new Error(`${friend.name} cannot give one of those now.`);
            for (const [id, n] of Object.entries(ask.stacks)) if ((shelf.stacks[id] || 0) < n) throw new Error(`${friend.name} has fewer than that.`);
            asked = { cards, stacks: ask.stacks };
        }
        const r = await market(() => db.swapAdd({ from: user, fromName: profileOf(save).name, to: friend.user, toName: friend.name, kind: swapEmpty(ask) ? 'gift' : 'swap',
            give: result.give, ask: asked, rev, now, ends: now + T.swap.days * DAY_MS, dayStart: dayStartOf(now), perDay: T.swap.perDay, open: T.swap.open }));
        if (r?.why) throw new Error(r.why);
        op.placed = { id: r.id };
        return;
    }
    if (op.type === 'swapAccept') {
        const o = await market(() => db.swapGet(op.id));
        if (!o || o.to !== user || o.state !== 'open') throw new Error('That offer is gone.');
        const offer = { id: o.id, give: o.give, ask: o.ask };
        const { result } = applyOp(save, { ...op, offer }, ctx);  // (the taker's side checked: what goes is what they hold now)
        const r = await market(() => db.swapAccept(op.id, user, rev, now, ctx.dateKey, result.ask));
        if (r?.why) throw new Error(r.why);
        op.offer = offer;
        op.settled = { heart: !!r.heart };
        return;
    }
    // taken back, or declined
    applyOp(save, op, ctx);
    const r = await market(() => db.swapEnd(op.id, user, op.type === 'swapCancel' ? 'cancel' : 'decline', now));
    if (!r?.ok) throw new Error(r?.why || 'That offer was answered already.');
    op.done = true;
}

/** The post box as a player sees it (a look: no save needed): their offers settled first, then { now, verified, in: the
 *  offers that came, out: theirs waiting, today: sent today }; `friends: true` adds who they can send to; `to` (a friend's
 *  handle) adds what of that friend's could be asked for ({ cards, stacks }). */
async function swapLook(raw, { user, verified, db, now }) {
    if (!verified) return { result: { now, verified, in: [], out: [], today: 0, friends: [] } };
    await quiet(() => db.swapSettle(user, now));
    const list = await quiet(() => db.swapList(user, now, dayStartOf(now)));
    if (!list) return { error: 'The post box cannot be reached now. Try again later.' };
    const out = { now, verified, in: list.in, out: list.out, today: list.today };
    if (raw.friends === true || typeof raw.to === 'string') {
        const friends = await quiet(() => swapFriends(db, user, now));
        if (!friends) return { error: 'The post box cannot be reached now. Try again later.' };
        out.friends = friends.map(({ user: _, ...f }) => f);
        const friend = typeof raw.to === 'string' ? friends.find((f) => f.to === raw.to) : null;
        if (friend) {
            const theirs = await quiet(() => db.swapHeld(friend.user));
            if (theirs) out.theirs = { to: friend.to, ...swapShelf(theirs, new Set(teamUids(theirs)), now) };
        }
    }
    return { result: out };
                }
// ---- the Giant (js/game/giant.js)
const GIANT_CACHE_MS = 15 * 1000;        // the shared bar, as read, kept this long on each server instance (every open page looks)
const GIANT_CLAIM_MS = 20 * 1000;        // a page that saw it fall makes the server look at once, but not more often than this
const giantCache = new WeakMap();        // db -> { at, v }
// (the live server makes a new db for each request, server/edge.js `perRequest`: its bar is kept under one key for all of them)
const LIVE = {};
const giantKey = (db) => (db.perRequest ? LIVE : db);
/**
 * The Giant as the database has it (`fresh`: read now, not kept): which stands (js/game/giant.js giantLife, from the two
 * newest), and its bar: { week, hp, dealt, fellAt, next (felled: when the next comes, ms), born, by, parts }. A Giant due
 * but not swung at yet has its health worked out here, and no row till its first swing.
 */
async function giantShared(db, now, fresh = false) {
    const c = giantCache.get(giantKey(db));
    if (!fresh && c && now - c.at < GIANT_CACHE_MS && now >= c.at && !(c.v.next != null && now >= c.v.next)) return c.v;
    const life = giantLife(await db.giantLives(), now);
    const r = await db.giantLook(life.week, '');
    // (felled between the two reads: as the second says)
    const fellAt = r.fellAt ?? life.fellAt;
    const v = { ...r, week: life.week, prev: life.prev ?? null, born: life.born, hp: r.hp ?? life.hp, dealt: r.hp == null ? 0 : r.dealt, fellAt, next: fellAt != null ? fellAt + T.giant.rest : null,
        by: Array.isArray(r.by) ? r.by : [], parts: Array.isArray(r.parts) ? r.parts : [] };
    giantCache.set(giantKey(db), { at: now, v });
    return v;
}
/** For the tests: the shared bar is read again at the next look. */
export const forgetGiant = (db) => giantCache.delete(giantKey(db));
/** What a page is told of the Giant: { now, week, next, hp, dealt, fell, players, mine, top: [{ name, n, me }] } (`next`:
 *  felled, when the next comes; `ends`, the same, for a page from before); and, for Giant's Hollow, `last` (another
 *  player's latest swing, the one a swing now would be together with: { at, name }, or null) and `catapult`
 *  (js/game/giant.js catapultState). */
async function giantSeen(user, db, now) {
    const g = await giantShared(db, now);
    const last = g.by.filter((x) => x.user !== user && Number.isFinite(x.at)).sort((a, b) => b.at - a.at)[0] || null;
    return { now, week: g.week, next: g.next, ends: g.next, hp: g.hp, dealt: g.dealt, fell: g.fellAt != null, players: g.by.length,
        mine: g.by.find((x) => x.user === user)?.n || 0, top: g.by.slice(0, 5).map((x) => ({ name: x.name, n: x.n, me: x.user === user })),
        last: last && { at: last.at, name: last.name }, catapult: catapultState(g.parts, user) };
}
/** A call for the Giant: what fails there is told as the Giant out of reach. */
async function giantCall(call) {
    try { return await call(); } catch { throw new Error('The Giant cannot be reached now. Try again later.'); }
}
/**
 * Settles the Giant a save swung at, when it can: fallen, the 'giantPrize' move pays this player's share by letter; one
 * no longer kept, or one of the weeks before that is no longer the one standing (it escaped at its week's end), pays
 * nothing. Otherwise only when it was looked at is noted. `made` makes a move on the request's save; `put` puts a
 * changed save back in its place; `life`: the Giant standing, when already read (giantShared).
 */
async function giantSettle(save, user, db, now, made, put, life = null) {
    const g = giantOf(save);
    if (!g.week || g.done.includes(g.week)) return;
    const r = await quiet(() => db.giantLook(g.week, ''));
    if (!r) return;                       // (not reached: looked at again at the next request)
    if (r.fellAt != null) {
        // (`top`: this player dealt the most of its health, ties too; a relic that drops (js/game/giantrelics.js) is
        // numbered first, as a mine's treasure is, and told to everybody once the move has made it)
        const mine = r.by.find((x) => x.user === user)?.n || 0;
        const op = { type: 'giantPrize', week: g.week, fell: true, mine, hp: r.hp, ...(mine > 0 && r.by.every((x) => !(x.n > mine)) ? { top: true } : {}) };
        const counts = mintPlan(save, op, now);
        if (counts.length) {
            const serials = await quiet(() => mintAll(db, user, counts));
            if (!serials) return;             // (not numbered: settled at a later request)
            op.serials = serials;
        }
        const out = made(op);
        const relic = out.result?.relic;
        if (relic) await quiet(() => db.findAdd({ user, name: profileOf(save).name, card: relic.id, n: relic.n, at: now }));
        return;
    }
    const standing = r.hp == null ? null : life || await quiet(() => giantShared(db, now));
    if (r.hp == null || (standing && standing.week !== g.week)) made({ type: 'giantPrize', week: g.week, fell: false });
    else put({ ...save, giant: { ...g, lookAt: now } });
}
export { T };
