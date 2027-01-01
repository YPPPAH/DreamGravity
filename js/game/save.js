// The save file: one plain object. Creating it, checking it, and bringing old versions up to date.
import { T } from '../data/tuning.js';
import { CARDS } from '../data/cards.js';
import { xpCapOf, statKeys, evenQuality, uidOf, countOf, levelOf, isStack } from './cards.js';
import { earlierXp, keptOf } from './player.js';
import { adventPackBefore } from './advent.js';
import { cleanName, isLook, ownLook, readLook } from './profile.js';
import { HAT_NAMES, HAT_NEEDS, kindOf } from '../data/looks.js';
import { FISH_IDS, caughtFromIndex } from './fishing.js';
import { newRiver, cleanRiver } from './river.js';
import { newMining, cleanMining, gotOfLayout } from './mine.js';
import { newPets, cleanPets } from './pets.js';
import { newMuseum, THINGS } from './museum.js';
import { cleanTown } from './town.js';
import { cleanBingo, countsOf } from './bingo.js';
import { cleanShop } from './shop.js';
import { cleanFolk } from './folk.js';
import { cleanLend } from './lend.js';

// It goes up whenever a save can hold something that the code before could not read: a new shape, and
// also a new card or pack. That is what makes a page and a server of different versions notice each
// other (js/ui/cloud.js) instead of one handing the other a game it cannot show.
export const SAVE_VERSION = 26;
// From this version on a golden or rainbow card is numbered in a count of its own (countOf in
// js/game/cards.js). In a save from before, such a card still holds a number of its design's plain count.
export const OWN_COUNTS = 7;

/** A squad with nobody in it. */
export const emptySquad = () => [0, 1, 2].map(() => ({ c: null, e: null, b: null }));

/**
 * Fishing as it starts: { xp (mastery), casts, pending: { no, at, catch } or null, lastCast, lastAuto (ms),
 * rod (the best owned), bait: { id: how many }, use (the bait chosen, or null) }.
 */
const newFishing = () => ({ xp: 0, casts: 0, caught: {}, pending: null, lastCast: 0, lastAuto: 0, rod: 'wooden', bait: {}, use: null, sets: [], boardDay: '', won: [], first: false, today: null, autoWater: 'lake' });

/** The letters that bring a prize, kept in them (`held`) until it is claimed in the mailbox (the claimLetter op). */
export const HOLDING = ['boardWon', 'casinoWon', 'mineWon', 'eventEnd', 'deepWon', 'museumFirst', 'townMark', 'giantWon', 'lendWon', 'bingoLine'];

/** The letters kept: the newest T.letters.keep, and every one whose prize is not claimed yet however old. */
export function keepLetters(list) {
    let drop = Math.max(0, list.length - T.letters.keep);
    return list.filter((l) => (drop > 0 && !l.held ? (drop--, false) : true));
}

/**
 * The Deep (js/game/deep.js) of a save with nothing in it: the week its stages count for ('YYYY-MM-DD', its Monday),
 * the deepest stage cleared that week and when; the deepest stage of any week and when (best, bestAt: the all-time
 * leaderboard); the week the leaderboard's prizes were last looked for; the prizes paid ('week'); whether it was ever
 * first of a week, or among the first three (the badges).
 */
export const newDeep = () => ({ week: '', cleared: 0, at: 0, best: 0, bestAt: 0, boardWeek: '', won: [], first: false, podium: false });

/** A casino part of a save with nothing in it. */
// The leaderboards' prizes paid ('day/tab', up to 3 tabs a day for the 30 days the server looks back) and the boss
// fights whose loot was taken: kept so many that none drops out while it can still come again.
export const PRIZES_KEPT = 200;
export const CLAIMS_KEPT = 200;
const SENT_KEPT = 5;                 // (pages whose last move done is kept: server/play.js)

export const newCasino = () => ({ chips: 0, day: '', cashed: 0, spun: '', flip: null, bj: null, hl: null, drink: null, today: null, ever: null, boardDay: '', won: [], first: false });

export function newSave(seed, now) {
    return {
        v: SAVE_VERSION,
        seed: seed >>> 0,
        createdAt: now,
        coins: T.start.coins,
        dust: 0,                         // Stardust (the Magic shop: js/game/magic.js)
        packs: { ...T.start.packs },
        cards: {},                       // uid -> { id, n, q, xp, at }, see js/game/cards.js
        stacks: {},                      // fish and materials, held as counts: card id -> how many (isStack in js/game/cards.js)
        serials: {},                     // count (a design, or a design's variation) -> cards created so far
        index: {},                       // card id -> { n, first, best }, and gold / rainbow: how many of the n were that variation; a fish's g: its heaviest (grams)
        counters: { pack: 0, battle: 0, farm: 0, expedition: 0, craft: 0, forest: 0, buy: 0, upgrade: 0, shake: 0, geode: 0, merchant: 0, fought: 0 },
        squad: emptySquad(),             // the team in use: three slots of { c, e, b }, uids or null
        team: 0,                         // which of the teams the squad is
        teams: Array.from({ length: T.teams.count }, () => null),   // the other teams, as they were left; null for an empty one and where the squad is
        loadouts: Array.from({ length: T.expedition.loadouts }, () => []),   // creatures kept together for expeditions (the Squad tab)
        artVotes: {},                // what the player thinks of a card's picture: { id: 1 (likes it) or -1 }, for the owner's stats page
        progress: { cleared: 0 },
        player: { xp: 0 },               // the player's own XP; the level is worked out from it (js/game/player.js)
        farm: { on: false, stage: 0, creditMs: 0, wins: 0, losses: 0, coinCarry: 0 },
        expeditions: [],                 // { no, tier, start, cards: [uid] }
        daily: { date: null, done: false },
        advent: { year: null, days: [], got: {} },   // the advent calendar's doors opened in that year (days of the month), and the pack each gave
        sent: [],                                    // the moves already done, by page: [page id, last move's number] (server/play.js)
        forest: { buddy: null, claimed: [], joined: null, grassAt: 0, fought: null },  // the creature brought to the Forest (a uid; null: the squad's first), the boss fights whose loot was taken ('<boss>.<attempt>'), the boss last joined ('b<n>': the server pays its won fight if the player is away), and when a creature last jumped out of the tall grass
        merchant: null,                  // the travelling merchant's visit last traded with (js/game/merchant.js): { visit (its window's number), bought: { trade id: n } }
        casino: newCasino(),
        deep: newDeep(),                 // the Cave's weekly Deep (js/game/deep.js)
        museum: newMuseum(),             // the museum on the Plaza: what was given, the visitors' finds of the day, and what the dragon holds to claim (js/game/museum.js)
        trade: { open: [], got: [] },    // the cards put up at the Auction House: [{ id: the listing's, card, price, ends, auction? }]; got: the ids of what the Market kept for the player, given (js/game/trade.js)             // the casino's chips, the chips cashed out on `day`, the day of the last free spin, a coin flip's pot still on the table
        night: null,                     // what was bought at the night market, the night it was in (js/game/night.js): { key ('YYYY-MM-DD'), bought: { offer id: n } }
                                         // (and night life's own that night: leaf, moths, stars: js/game/nightlife.js)
        badges: [],                      // badges kept for good once earned (js/game/sheet.js BADGES: 'first-winter', 'giant', 'town-gold')
        event: null,                     // the event the player took part in: { id ('winter-2026'), flakes (its currency), bought: { shop item: n } this week, week (its Monday, 'YYYY-MM-DD') }
        items: {},                       // things to use up (T.items): id -> how many
        owed: {},                        // cards the server still has to give (card id -> how many): it does at the next request
        boosts: {},                      // boosts that were used: id -> { from, until } (ms)
        hat: null,                       // what the character wears on its head ('santa'), for everyone to see
        closet: [],                      // the hats, capes, tops, hairstyles, dyes, boots and accessories that are the player's (js/data/looks.js), worn or not
        outfits: [],                     // looks kept at the clothes shop's mirror ({ look, hat? } or null for an empty place), and how many places there are
        outfitSlots: T.clothes.outfits.free,
        pets: newPets(),                 // the pet shop's pets, tags and food (js/game/pets.js says what each part is)
        aura: 0,                         // until when a fire of gold burns round the character (a treasure found: js/game/ops.js addCards)
        letters: [],                     // { at, kind, ..., read }: what the game wrote to the player (the end of an event)
        seen: [],                        // the places the player has opened (place ids): the others wear a sparkle
        fishing: newFishing(),           // the Lake: fishing XP, casts so far, the cast waiting to be reeled, when the rod last fished
        river: newRiver(),               // the River's own things (js/game/river.js): otters, rod parts, the map, the hut, the dam
        mining: newMining(),             // the mine under the Mountains (js/game/mine.js): Mining XP, the lamp, the finds taken
        clock: { lastSeen: now },
        away: null,                      // { ms, fights, wins, xp, pxp, coins } (pxp: the player's own XP): what the Farm did while away, waiting to be shown
        battle: null,                    // { mode, stage, date, seed, sides, actions }
        settings: { speed: 1 },
    };
}

// MIGRATIONS[n] turns a version n save into version n + 1. Add one whenever the shape changes.
// Version 3 is where card numbers became one shared count for all players. Everyone started again
// then, so no earlier save can be brought forward.
const MIGRATIONS = {
    // 3 -> 4: a card's separate stat rolls become one quality, 0 to 100, as near to the old rolls as it gets
    3: (s) => ({
        ...s, v: 4,
        cards: Object.fromEntries(Object.entries(s.cards || {}).map(([uid, card]) => {
            const { r, ...rest } = card;
            const base = CARDS[card.id]?.base || {};
            const span = T.roll.maxPct - T.roll.minPct;
            const each = Object.keys(base).filter((key) => Number.isFinite(r?.[key])).map((key) => ((r[key] + 0.5) / base[key] * 100 - 100 - T.roll.minPct) * 100 / span);
            const q = each.length ? Math.round(each.reduce((a, b) => a + b, 0) / each.length) : 50;
            return [uid, { ...rest, q: Math.max(0, Math.min(99, q)) }];
        })),
    }),
    // 4 -> 5: every stat has a quality of its own. A card from before keeps the stats it had: each of
    // its stats takes the one quality the card rolled
    4: (s) => ({
        ...s, v: 5,
        cards: Object.fromEntries(Object.entries(s.cards || {}).map(([uid, card]) =>
            [uid, CARDS[card?.id] ? { ...card, q: evenQuality(card.id, card.q) } : card])),
    }),
    // 5 -> 6: the shape is the same. New cards (Basic and Uncommon creatures, materials) and a second pack
    5: (s) => ({ ...s, v: 6 }),
    // 6 -> 7: a golden or rainbow card goes under a key of its own count ('ember_fox__gold#4'), and the
    // squad and the expeditions follow. It keeps its number here; the server gives it one of the new
    // count (server/play.js), so that every count runs from 1 with none twice.
    6: (s) => {
        const out = { ...s, v: 7, serials: { ...(s.serials || {}) } };
        for (const card of Object.values(out.cards || {})) {
            if (!variationOf(card)) continue;
            const count = countOf(card.id, card.m);
            if (Number.isInteger(card.n)) out.serials[count] = Math.max(out.serials[count] || 0, card.n);
        }
        return rekey(out);
    },
    // 7 -> 8: teams. The squad becomes the first of them, and the others start empty
    7: (s) => ({ ...s, v: 8, team: 0, teams: Array.from({ length: T.teams.count }, () => null) }),
    // 8 -> 9: the Forge makes a card (a new design, and a count of what was made), and the index says
    // which golden and rainbow cards were found. Before, it did not keep that: the cards held now are counted
    8: (s) => {
        const index = Object.fromEntries(Object.entries(s.index || {}).map(([id, ix]) => [id, { ...ix }]));
        for (const card of Object.values(s.cards || {})) {
            const m = variationOf(card);
            if (m && index[card.id]) index[card.id][m] = (index[card.id][m] || 0) + 1;
        }
        return { ...s, v: 9, index, counters: { ...(s.counters || {}), craft: 0 } };
    },
    // 9 -> 10: XP is counted five times finer (so that every Farm stage gives a whole point more than the
    // one before): every XP number in the save is multiplied by five. What a level costs was multiplied
    // by five as well, so every card is at the level it was, as far into it as it was.
    9: (s) => {
        const five = (n) => (Number.isFinite(n) ? n * 5 : n);
        const cards = Object.fromEntries(Object.entries(s.cards || {}).map(([uid, card]) => [uid, card && typeof card === 'object'
            ? { ...card, xp: five(card.xp), ...(card.cx !== undefined ? { cx: five(card.cx) } : {}) } : card]));
        return { ...s, v: 10, cards, away: s.away && typeof s.away === 'object' ? { ...s.away, xp: five(s.away.xp) } : s.away };
    },    // 10 -> 11: the player has a level of their own. A save from before starts with the XP of the stages
    // it has beaten and of the Farm fights it has had (earlierXp in js/game/player.js).
    10: (s) => ({ ...s, v: 11, player: { xp: earlierXp(s) } }),
    // 11 -> 12: the advent calendar's chances changed, so a door no longer works out what it held: the
    // save keeps the pack each door gave. A save from before gets what its doors held then.
    11: (s) => {
        const adv = s.advent && typeof s.advent === 'object' ? s.advent : {};
        const days = Number.isInteger(adv.year) && Array.isArray(adv.days) ? adv.days.filter((d) => Number.isInteger(d)) : [];
        const date = (day) => `${adv.year}-${String(T.advent.month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
        return { ...s, v: 12, advent: { ...adv, got: Object.fromEntries(days.map((day) => [day, adventPackBefore(s.seed, date(day))])) } };
    },
    // 12 -> 13: the Forest. A save from before has brought nobody there and taken nothing.
    12: (s) => ({ ...s, v: 13, forest: { buddy: null, claimed: [] }, counters: { ...s.counters, forest: 0 } }),
    // 13 -> 14: the winter event. A save from before took part in none, and has nothing to use up.
    13: (s) => ({ ...s, v: 14, event: null, items: {}, boosts: {}, hat: null, letters: [], counters: { ...s.counters, buy: 0 } }),
    // 14 -> 15: the places opened. A save from before did not keep them: those the save shows were used
    // count as opened (the chest with cards in it, the cave with a stage won, ...); the rest get the sparkle.
    14: (s) => ({ ...s, v: 15, seen: usedPlaces(s) }),
    // 17 -> 18: rods and bait at the Lake; the Forge Charm is a card now (the ones held are owed as cards)
    17: (s) => {
        const { charm = 0, ...items } = s.items || {};
        return { ...s, v: 18, items, owed: charm > 0 ? { forge_charm: charm } : {}, fishing: { ...s.fishing, rod: 'wooden', bait: {}, use: null } };
    },
    // 18 -> 19: fish are weighed: the day's best catch is its heaviest fish (one caught before is counted
    // with no weight: 0 g); a treasure found puts a fire round the player for an hour (none yet)
    18: (s) => {
        const t = s.fishing?.today;
        const today = t && typeof t === 'object' ? { d: t.d, g: 0, bestFish: t.bestFish || null, fish: t.fish || 0, xp: t.xp || 0 } : null;
        return { ...s, v: 19, aura: 0, fishing: s.fishing ? { ...s.fishing, today } : s.fishing };
    },
    // 19 -> 20: travelling merchants. A save from before traded with none.
    19: (s) => ({ ...s, v: 20, merchant: null, counters: { ...s.counters, merchant: 0 } }),
    // 20 -> 21: the night market. A save from before bought nothing at it.
    20: (s) => ({ ...s, v: 21, night: null }),
    // 21 -> 22: the casino and the Market. A save from before has no chips and nothing up for sale.
    21: (s) => ({ ...s, v: 22, casino: newCasino(), trade: { open: [], got: [] } }),
    // 23 -> 24: a look is hair, skin and clothes (js/game/profile.js), where it was a cloak's colour; a colour
    // chosen before still reads, as that player's cape
    // (the hat of the Event Shop, and the hairstyle and hair colour worn, chosen when they were free: kept as the player's)
    23: (s) => ({ ...s, v: 24, closet: [s.hat, ...['hair', 'hairc'].map((k) => readLook(s.profile?.look)?.[k])].filter((id) => id && kindOf(id)) }),
    // 24 -> 25: every level from 2 to 20 opens one part of the game (B37, 0.48.27): what the levels had opened for a save
    // from before stays open for it (js/game/player.js keptOf), till its own level opens it again. And the mine's cells
    // taken, kept by the day till then, go under the key of the layout they were taken in, 0.48.17's (v5: js/game/mine.js
    // gotKey), so the day's rock of the new layout gives them once more (bug hunt 7)
    24: (s) => ({ ...s, v: 25, player: { ...(s.player || { xp: 0 }), kept: keptOf(s) }, ...(s.mining?.got ? { mining: { ...s.mining, got: gotOfLayout(s.mining.got, 5) } } : {}) }),
    // 25 -> 26: each fishing level takes 4 times the XP (B35, 2027-01-01: T.fishing xpBase / xpStep x4): the fishing XP
    // held, and the day's for the fishing board, are multiplied by 4 with it, so every level and every bar stay where they were
    25: (s) => ({ ...s, v: 26, ...(s.fishing ? { fishing: { ...s.fishing, xp: (s.fishing.xp || 0) * 4, ...(s.fishing.today ? { today: { ...s.fishing.today, xp: (s.fishing.today.xp || 0) * 4 } } : {}) } } : {}) }),
    // 22 -> 23: fish and materials are held as counts, not one card each: those held join their counts
    // (in validate, which does it for any such card still there), a fish's weight its kind's heaviest
    22: (s) => ({ ...s, v: 23, stacks: {} }),
    // 16 -> 17: fishing at the Lake
    16: (s) => ({ ...s, v: 17, fishing: newFishing() }),
    // 15 -> 16: an equipment or blessing no longer gains XP: it is upgraded at the Forge, +1 to +10, each
    // + worth about two of its old levels. A save from before gets +1 for every two levels it had gained,
    // and its XP goes.
    15: (s) => ({
        ...s, v: 16, counters: { ...s.counters, upgrade: 0 },
        cards: Object.fromEntries(Object.entries(s.cards || {}).map(([uid, card]) => {
            const kind = CARDS[card?.id]?.kind;
            if (kind !== 'equipment' && kind !== 'blessing') return [uid, card];
            const level = Math.min(levelOf(card.xp || 0), T.level.max[CARDS[card.id].rarity] ?? Infinity);
            const { cx, ...rest } = card;
            return [uid, { ...rest, xp: 0, u: Math.min(T.upgrade.max, Math.floor((level - 1) / 2)) }];
        })),
    }),
};

/** What a place's id looks like (the places themselves are the page's: js/ui/scenes.js). */
export const PLACE_ID = /^[a-z][a-z0-9_]{0,19}$/;          // (the casino's twin tables: shell_blue, slots_gold, …)

/** The places a save shows were used, for one from before the save kept them. */
function usedPlaces(s) {
    const c = s.counters || {};
    const used = {
        chest: Object.keys(s.cards || {}).length > 0, shop: (c.pack || 0) > 0, cave: (s.progress?.cleared || 0) > 0,
        farm: (s.farm?.stage || 0) > 0, trips: (c.expedition || 0) > 0 || (s.expeditions || []).length > 0, forge: (c.craft || 0) > 0,
        camp: (c.forest || 0) > 0 || !!s.forest?.buddy, event: !!s.event, advent: (s.advent?.days || []).length > 0,
    };
    return Object.keys(used).filter((id) => used[id]);
}

/** The variation a stored card really is: one the game knows, on a card that has stats. Else null. */
const variationOf = (card) => (card && typeof card.m === 'string' && Object.hasOwn(T.mutations, card.m) && CARDS[card.id] && statKeys(card.id).length ? card.m : null);

/**
 * Puts every card under the key its design, variation and number give it, and has all that names a
 * card (the squad, the expeditions) follow. For when a key is made differently or a number changed.
 */
export function rekey(save) {
    const to = {};
    const cards = {};
    for (const [uid, card] of Object.entries(save.cards || {})) {
        if (card && !variationOf(card)) delete card.m;
        const key = card && CARDS[card.id] ? uidOf(card) : uid;
        if (cards[key]) fail(`two of its cards are ${key}`);
        cards[key] = card;
        to[uid] = key;
    }
    save.cards = cards;
    if (Array.isArray(save.squad)) {
        for (const slot of save.squad) for (const role of ['c', 'e', 'b']) if (slot && slot[role] != null) slot[role] = to[slot[role]] ?? null;
    }
    if (Array.isArray(save.teams)) {
        for (const team of save.teams) {
            if (Array.isArray(team)) for (const slot of team) for (const role of ['c', 'e', 'b']) if (slot && slot[role] != null) slot[role] = to[slot[role]] ?? null;
        }
    }
    if (Array.isArray(save.expeditions)) {
        for (const e of save.expeditions) if (e && Array.isArray(e.cards)) e.cards = e.cards.map((uid) => to[uid]).filter(Boolean);
    }
    return save;
}

function fail(why) {
    throw new Error(`This save cannot be used: ${why}.`);
}

/** Checks a save and repairs what can be repaired safely (links to cards that no longer exist). */
export function validate(save) {
    const isObj = (x) => x && typeof x === 'object' && !Array.isArray(x);
    if (!isObj(save)) fail('it is not a save');
    if (save.v !== SAVE_VERSION) fail('its version is not supported');
    if (!Number.isFinite(save.seed)) fail('the seed is missing');
    if (!Number.isFinite(save.coins) || save.coins < 0) fail('the coin count is broken');
    // `dust`: Stardust, a whole number (a save from before has none)
    if (!(Number.isInteger(save.dust) && save.dust >= 0 && save.dust <= 1e12)) save.dust = 0;
    // `book`: the Index's rows and family pages paid (js/game/book.js), text keys; none: nothing paid yet
    if (save.book !== undefined) {
        if (Array.isArray(save.book)) save.book = [...new Set(save.book.filter((k) => typeof k === 'string' && k.length <= 40))];
        else delete save.book;
    }
    // `luck`: the Luck level's XP and the highest level whose prize was given (js/game/luck.js); none: nothing yet
    if (save.luck !== undefined) {
        const l = save.luck;
        if (isObj(l) && Number.isFinite(l.xp) && l.xp >= 0) save.luck = { xp: Math.floor(Math.min(l.xp, 1e12)), paid: Number.isInteger(l.paid) && l.paid >= 1 ? l.paid : 1 };
        else delete save.luck;
    }
    for (const key of ['packs', 'cards', 'serials', 'index', 'counters', 'progress', 'farm', 'daily', 'clock', 'settings']) {
        if (!isObj(save[key])) fail(`"${key}" is missing`);
    }
    if (!Array.isArray(save.squad) || save.squad.length !== 3) fail('the squad is broken');
    if (!Array.isArray(save.expeditions)) fail('the expeditions are broken');
    // `seats`: which page plays (server/play.js): { now: its id, gone: the ids of pages it took over from }
    // `giant`: the weekly Giant (js/game/giant.js giantOf; none in a save from before it)
    if ('giant' in save && !isObj(save.giant)) delete save.giant;
    if ('seats' in save && !(isObj(save.seats) && typeof save.seats.now === 'string' && Array.isArray(save.seats.gone) && save.seats.gone.every((x) => typeof x === 'string'))) delete save.seats;
    // fish and materials: held as counts (save.stacks: { id: n }). One still a card (a save from before, one the
    // Market gave back) joins its count; a fish's weight is kept as its kind's heaviest, in the index.
    {
        const st = isObj(save.stacks) ? save.stacks : {};
        save.stacks = Object.fromEntries(Object.entries(st).filter(([id, n]) => isStack(id) && Number.isInteger(n) && n > 0 && n <= 1e9));
        for (const [uid, card] of Object.entries(save.cards)) {
            if (!isStack(card?.id)) continue;
            save.stacks[card.id] = (save.stacks[card.id] || 0) + 1;
            const ix = save.index[card.id];
            if (Number.isInteger(card.g) && card.g > 0 && card.g <= 1e6 && isObj(ix)) ix.g = Math.max(Number.isInteger(ix.g) ? ix.g : 0, card.g);
            delete save.cards[uid];
        }
        for (const ix of Object.values(save.index)) if (isObj(ix) && 'g' in ix && !(Number.isInteger(ix.g) && ix.g > 0 && ix.g <= 1e6)) delete ix.g;
    }
    for (const [uid, card] of Object.entries(save.cards)) {
        const def = CARDS[card?.id];
        if (!def) fail(`it holds an unknown card (${uid})`);
        if (!Number.isFinite(card.xp) || card.xp < 0) fail(`card ${uid} has broken XP`);
        // `st`: a creature's stars, each one more level it reaches (js/game/magic.js); none: not kept
        if (!(def.kind === 'creature' && Number.isInteger(card.st) && card.st > 0 && card.st <= 1000)) delete card.st;
        card.xp = Math.min(card.xp, xpCapOf(card));          // a level limit added later applies to old cards too
        // `cx` is the part of its XP that catching up gave the card: a whole number, never more than the XP itself
        if (Number.isInteger(card.cx) && card.cx > 0 && statKeys(card.id).length) card.cx = Math.min(card.cx, Math.floor(card.xp));
        else delete card.cx;
        // `m` is a variation the game knows, on a card that has stats; anything else is dropped
        if (!variationOf(card)) delete card.m;
        // `u`: an equipment's or blessing's upgrades, 1 to T.upgrade.max (none: 0, not kept)
        const kind = CARDS[card.id].kind;
        // `by`: on a treasure, who fished it up
        if (kind === 'treasure' && typeof card.by === 'string' && card.by.trim()) card.by = card.by.trim().slice(0, 40);
        else delete card.by;
        // `traded`: on a Giant's relic, when it came from another player (it rests a while before it can go again:
        // js/game/giantrelics.js tradeableAt); none: found by the player, or held from before it
        if (!(kind === 'treasure' && CARDS[card.id].source === 'giant' && Number.isSafeInteger(card.traded) && card.traded > 0)) delete card.traded;
        // `g`: on a fish, what it weighed (grams)
        if (kind === 'fish' && Number.isInteger(card.g) && card.g > 0 && card.g <= 1e6) { /* kept */ } else delete card.g;
        if ((kind === 'equipment' || kind === 'blessing') && Number.isInteger(card.u) && card.u > 0) card.u = Math.min(card.u, T.upgrade.max);
        // (the Fortune Stone's level, +1 to its top: its steps at the tool shed, js/game/fortune.js; one made is +1)
        else if (card.id === 'fortune_stone' && Number.isInteger(card.u) && card.u > 0) card.u = Math.min(card.u, T.fortune.steps.length);
        else delete card.u;
        if (uid !== uidOf(card)) fail(`card ${uid} is mislabelled`);
        // `lock`: the player keeps it (not fed, sold nor used at the Forge)
        if (card.lock !== true) delete card.lock;
        // a quality per stat. A stat the design gained after the card was made takes the average of the others
        const isQ = (q) => Number.isInteger(q) && q >= 0 && q <= 100;
        if (!statKeys(card.id).length) { card.q = {}; card.xp = 0; continue; }       // a material: no stats, no levels
        const rolled = isObj(card.q) ? statKeys(card.id).filter((key) => isQ(card.q[key])) : [];
        if (!rolled.length) fail(`card ${uid} has no quality`);
        const even = Math.round(rolled.reduce((sum, key) => sum + card.q[key], 0) / rolled.length);
        card.q = Object.fromEntries(statKeys(card.id).map((key) => [key, isQ(card.q[key]) ? card.q[key] : even]));
    }
    // the Christmas present (js/game/present.js): the year of the last one opened, or none
    if (!Number.isInteger(save.present)) delete save.present;
    // the advent calendar: a save from before it has none; days are whole numbers, each once
    const adv = isObj(save.advent) ? save.advent : {};
    save.advent = { year: Number.isInteger(adv.year) ? adv.year : null,
        days: Number.isInteger(adv.year) && Array.isArray(adv.days) ? [...new Set(adv.days.filter((d) => Number.isInteger(d) && d >= 1 && d <= 31))] : [] };
    // badges kept for good once earned, for those read from what lasts only a season (the event: js/game/sheet.js BADGES);
    // a save from before them has them from what it holds now. ('advent', all the calendar's doors, is a badge no more
    // since 0.48.34: a save that kept it keeps the id, which shows nothing)
    {
        const kept = Array.isArray(save.badges) ? save.badges.filter((b) => typeof b === 'string' && b.length <= 32) : [];
        if (save.event?.id === 'winter-2026') kept.push('first-winter');
        save.badges = [...new Set(kept)].slice(0, 64);
    }
    // the Forest: a buddy that is one of the save's creatures, and claimed fights as short text ('b<boss>.<attempt>':
    // dropping them would let a boss's loot be taken again)
    const fo = isObj(save.forest) ? save.forest : {};
    save.forest = {
        buddy: typeof fo.buddy === 'string' && save.cards[fo.buddy] && CARDS[save.cards[fo.buddy].id].kind === 'creature' ? fo.buddy : null,
        claimed: Array.isArray(fo.claimed) ? fo.claimed.filter((k) => typeof k === 'string' && /^b?\d{1,9}\.\d{1,4}$/.test(k)).slice(-CLAIMS_KEPT) : [],
        joined: typeof fo.joined === 'string' && /^b\d{1,9}$/.test(fo.joined) ? fo.joined : null,
        grassAt: Number.isFinite(fo.grassAt) && fo.grassAt >= 0 ? fo.grassAt : 0,
        // (the creature, with what it carried, that last joined a boss: its claim's XP goes to it; uids kept as they are,
        // a card no longer held takes nothing)
        fought: isObj(fo.fought) && typeof fo.fought.c === 'string' && fo.fought.c.length <= 64
            ? { c: fo.fought.c, e: typeof fo.fought.e === 'string' && fo.fought.e.length <= 64 ? fo.fought.e : null, b: typeof fo.fought.b === 'string' && fo.fought.b.length <= 64 ? fo.fought.b : null } : null,
    };
    if (!Number.isInteger(save.counters.forest) || save.counters.forest < 0) save.counters.forest = 0;
    // the moves already done, by the page that sent them (server/play.js): a page's id and its last move's number
    save.sent = (Array.isArray(save.sent) ? save.sent : []).filter((x) => Array.isArray(x) && x.length === 2 && typeof x[0] === 'string'
        && x[0].length <= 24 && Number.isSafeInteger(x[1]) && x[1] >= 0).slice(-SENT_KEPT);
    // the event: an event the game knows, a whole count of its currency, and what was bought of its shop
    const count = (x) => Number.isInteger(x) && x > 0;
    const ev = isObj(save.event) ? save.event : null;
    save.event = ev && typeof ev.id === 'string' && /^[a-z]+-\d{4}$/.test(ev.id) && T.event[ev.id.split('-')[0]] ? {
        id: ev.id, flakes: count(ev.flakes) ? ev.flakes : 0,
        bought: Object.fromEntries(Object.entries(isObj(ev.bought) ? ev.bought : {}).filter(([id, n]) => T.event[ev.id.split('-')[0]].shop.some((x) => x.id === id) && count(n))),
        // (the week `bought` counts for, its Monday: none in a save from before the limits were weekly)
        ...(typeof ev.week === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(ev.week) ? { week: ev.week } : {}),
    } : null;
    // the night market: the night (its day) and what of its pool was bought then
    const nt = isObj(save.night) ? save.night : null;
    // (and night life's own, that night: the moonleaf spots picked, the lamps a moth was caught at ('plaza.3'), the
    // shooting stars caught (their turns): js/game/nightlife.js; none: nothing yet)
    const ints = (list, most) => [...new Set((Array.isArray(list) ? list : []).filter((x) => Number.isInteger(x) && x >= 0))].slice(0, most);
    const lamps = (list) => [...new Set((Array.isArray(list) ? list : []).filter((x) => typeof x === 'string' && /^[a-z]{1,20}\.\d{1,3}$/.test(x)))].slice(0, 50);
    const life = nt ? { leaf: ints(nt.leaf, 50), moths: lamps(nt.moths), stars: ints(nt.stars, 50) } : {};
    save.night = nt && typeof nt.key === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(nt.key) ? {
        key: nt.key,
        bought: Object.fromEntries(Object.entries(isObj(nt.bought) ? nt.bought : {}).filter(([id, n]) => T.night.market.pool.some((o) => o.id === id) && count(n))),
        ...Object.fromEntries(Object.entries(life).filter(([, list]) => list.length)),
    } : null;
    // (the Swift Boots were an item, counted, before they were a card: on the mountain branch only, never in the live
    // game. The pairs such a save holds are owed as cards, numbered by the server at its next request as any card owed)
    if (isObj(save.items) && count(save.items.boots)) {
        const owed = isObj(save.owed) ? save.owed : {};
        save.owed = { ...owed, swift_boots: (count(owed.swift_boots) ? owed.swift_boots : 0) + Math.min(save.items.boots, 100) };
    }
    save.items = Object.fromEntries(Object.entries(isObj(save.items) ? save.items : {}).filter(([id, n]) => T.items[id] && count(n)));
    save.boosts = Object.fromEntries(Object.entries(isObj(save.boosts) ? save.boosts : {})
        .filter(([id, b]) => T.items[id]?.ms && isObj(b) && Number.isFinite(b.from) && Number.isFinite(b.until) && b.from < b.until)
        .map(([id, b]) => [id, { from: b.from, until: b.until }]));
    save.closet = [...new Set(Array.isArray(save.closet) ? save.closet : [])].filter((id) => typeof id === 'string' && kindOf(id) !== null && !Object.hasOwn(HAT_NEEDS, id));
    save.hat = Object.hasOwn(HAT_NAMES, save.hat ?? '') && (save.closet.includes(save.hat) || Object.hasOwn(HAT_NEEDS, save.hat)) ? save.hat : null;      // (the crown: kept, shown only while its treasure is held)
    // the badge worn by the name (js/game/sheet.js BADGES, the wearBadge move): an id, or none; shown only while the player has it
    if (save.badge !== undefined && !(typeof save.badge === 'string' && /^[a-z0-9-]{1,32}$/.test(save.badge))) delete save.badge;
    // the outfits (none before 0.47.0: a save from before has the free ones, empty): a look each, or null
    const { free, most } = T.clothes.outfits;
    save.outfitSlots = Number.isInteger(save.outfitSlots) ? Math.min(most, Math.max(free, save.outfitSlots)) : free;
    save.outfits = (Array.isArray(save.outfits) ? save.outfits : []).slice(0, save.outfitSlots)
        .map((o) => (isObj(o) && isLook(o.look) ? { look: o.look, ...(Object.hasOwn(HAT_NAMES, o.hat ?? '') ? { hat: o.hat } : {}) } : null));
    save.pets = cleanPets(save.pets);              // (none before the pet shop: no pets)
    save.aura = Number.isFinite(save.aura) && save.aura > 0 ? save.aura : 0;           // (until when a treasure's fire of gold is on)
    save.letters = keepLetters((Array.isArray(save.letters) ? save.letters : []).filter((l) => isObj(l) && Number.isFinite(l.at) && typeof l.kind === 'string')
        .map((l) => ({ ...l, read: l.read === true, held: l.held === true && HOLDING.includes(l.kind) })));
    if (!Number.isInteger(save.counters.buy) || save.counters.buy < 0) save.counters.buy = 0;
    if (!Number.isInteger(save.counters.upgrade) || save.counters.upgrade < 0) save.counters.upgrade = 0;
    // the merchant's visit last traded with: its window's number, and how often each trade (by its id) was taken
    const mer = isObj(save.merchant) ? save.merchant : null;
    save.merchant = mer && Number.isInteger(mer.visit) && mer.visit >= 0 ? {
        visit: mer.visit, bought: Object.fromEntries(Object.entries(isObj(mer.bought) ? mer.bought : {}).filter(([id, n]) => /^[a-z_]{1,12}(:[a-z_]{1,24})?$/.test(id) && count(n)).slice(0, 20)),
    } : null;
    // the Market: the cards put up (each a whole card, its price and listing's id, when its time is up)
    {
        const t = isObj(save.trade) ? save.trade : {};
        save.trade = { open: (Array.isArray(t.open) ? t.open : []).filter((l) => isObj(l) && Number.isSafeInteger(l.id) && l.id > 0 && isObj(l.card) && CARDS[l.card.id]
            && Number.isInteger(l.card.n) && Number.isSafeInteger(l.price) && l.price > 0 && Number.isFinite(l.ends)).slice(0, T.trade.most || Infinity)
            .map((l) => ({ id: l.id, card: l.card, price: l.price, ends: l.ends, ...(l.auction === true ? { auction: true } : {}) })),
            got: (Array.isArray(t.got) ? t.got : []).filter((id) => Number.isSafeInteger(id) && id > 0).slice(-T.trade.keepGot),
            // the listings of a game started over (its own, and those it bid on): what they bring pays nobody
            ...(Array.isArray(t.dead) && t.dead.length ? { dead: t.dead.filter((id) => Number.isSafeInteger(id) && id > 0).slice(-200) } : {}) };
    }
    // the post box (js/game/trade.js swapIn): the ids of the offers sent and taken, and the hearts. A save from before it
    // has none (made at its first offer).
    if ('swap' in save) {
        const w = isObj(save.swap) ? save.swap : {};
        const ids = (a) => (Array.isArray(a) ? a : []).filter((id) => Number.isSafeInteger(id) && id > 0).slice(-T.swap.keep);
        save.swap = { sent: ids(w.sent), took: ids(w.took), hearts: Number.isSafeInteger(w.hearts) && w.hearts > 0 ? w.hearts : 0 };
    }
    // the casino: whole numbers of chips; a coin flip's pot is whole, and flipped at most the most times
    {
        const c = isObj(save.casino) ? save.casino : {};
        const whole = (n) => (Number.isInteger(n) && n >= 0 ? n : 0);
        const stats = (t) => ({ bet: whole(t.bet), net: Number.isSafeInteger(t.net) ? t.net : 0, win: whole(t.win), game: typeof t.game === 'string' && /^[a-z]{1,12}$/.test(t.game) ? t.game : null });
        const f = c.flip;
        save.casino = {
            chips: whole(c.chips), day: typeof c.day === 'string' ? c.day.slice(0, 10) : '', cashed: whole(c.cashed),
            spun: typeof c.spun === 'string' ? c.spun.slice(0, 10) : '',
            flip: isObj(f) && Number.isInteger(f.pot) && f.pot > 0 && Number.isInteger(f.n) && f.n >= 1 && f.n <= T.casino.flip.most
                ? { pot: f.pot, n: f.n, bet: whole(f.bet), ...(typeof f.d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(f.d) ? { d: f.d } : {}) } : null,
            bj: null, hl: null,
            // a drink from the bar in hand: which, and until when
            drink: isObj(c.drink) && Object.hasOwn(T.casino.bar.drinks, c.drink.id) && Number.isFinite(c.drink.until) && c.drink.until > 0 ? { id: c.drink.id, until: c.drink.until } : null,
            // the leaderboard's numbers: of a day, and of all time (js/game/casino.js casinoStaked)
            today: isObj(c.today) && typeof c.today.d === 'string' ? { d: c.today.d.slice(0, 10), ...stats(c.today) } : null,
            ever: isObj(c.ever) ? stats(c.ever) : null,
            boardDay: typeof c.boardDay === 'string' ? c.boardDay.slice(0, 10) : '',            // (the day the leaderboard's prizes were last looked for)
            won: (Array.isArray(c.won) ? c.won : []).filter((k) => typeof k === 'string' && k.length <= 24).slice(-PRIZES_KEPT),     // (the prizes paid: 'day/tab')
            // whether they were ever first on a tab of it (the badge); a first from before this was kept: told by its letter
            first: c.first === true || save.letters.some((l) => l.kind === 'casinoWon' && l.place === 1),
        };
        // a hand of Twenty-One on the table: its bet, the player's cards (0..51), the dealer's card up
        const card = (n) => Number.isInteger(n) && n >= 0 && n <= 51;
        const bj = c.bj;
        if (isObj(bj) && Number.isInteger(bj.bet) && bj.bet > 0 && Array.isArray(bj.me) && bj.me.length >= 2 && bj.me.length <= 11 && bj.me.every(card) && card(bj.up)) save.casino.bj = { bet: bj.bet, me: [...bj.me], up: bj.up, ...(typeof bj.d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(bj.d) ? { d: bj.d } : {}) };
        // a round of high or low: its bet, the card showing, the pot, how many guesses were right
        const hl = c.hl;
        if (isObj(hl) && Number.isInteger(hl.bet) && hl.bet > 0 && card(hl.card) && Number.isInteger(hl.pot) && hl.pot > 0 && Number.isInteger(hl.n) && hl.n >= 0 && hl.n < T.casino.hilo.most) {
            save.casino.hl = { bet: hl.bet, card: hl.card, pot: hl.pot, n: hl.n, ...(typeof hl.d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(hl.d) ? { d: hl.d } : {}) };   // (`d`: the day it was bet on)
        }
    }
    // the Deep (js/game/deep.js): whole numbers, weeks as dates; a save from before has none
    {
        const d = isObj(save.deep) ? save.deep : {};
        const day = (x) => (typeof x === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(x) ? x : '');
        save.deep = {
            week: day(d.week), cleared: Number.isInteger(d.cleared) && d.cleared >= 0 && d.cleared <= 1e6 ? d.cleared : 0,
            at: Number.isFinite(d.at) && d.at >= 0 ? d.at : 0, boardWeek: day(d.boardWeek),
            won: (Array.isArray(d.won) ? d.won : []).filter((k) => day(k)).slice(-PRIZES_KEPT),
            best: Number.isInteger(d.best) && d.best >= 0 && d.best <= 1e6 ? d.best : 0, bestAt: Number.isFinite(d.bestAt) && d.bestAt >= 0 ? d.bestAt : 0,
            first: d.first === true, podium: d.podium === true || d.first === true,
        };
        if (!save.deep.week) { save.deep.cleared = 0; save.deep.at = 0; }
        // (a save from before the all-time tab has no best: the week it last played is its deepest known)
        if (save.deep.cleared > save.deep.best) { save.deep.best = save.deep.cleared; save.deep.bestAt = save.deep.at; }
    }
    // the museum (js/game/museum.js): things given once each; the day visitors were last given finds, and which of them;
    // what the dragon holds for the player, their gifts' pay till they claim it. (A save of 0.47.102 to 0.47.125, when
    // the visitors were out by mistake, has no `wish`: none given yet.)
    {
        const m = isObj(save.museum) ? save.museum : {};
        const w = isObj(m.wish) ? m.wish : { day: m.wish, done: [0] };          // (a day alone: when there was one visitor)
        const day = typeof w.day === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(w.day) ? w.day : '';
        const k = isObj(m.held) ? m.held : {};
        const amount = (n) => (Number.isInteger(n) && n > 0 && n <= 1e12 ? n : 0);
        save.museum = {
            given: [...new Set(Array.isArray(m.given) ? m.given : [])].filter((id) => THINGS.includes(id)),
            // (the finds whose Hall of Firsts prize was paid, kept over a start-over: not paid again; a letter still held
            // names some of them too)
            firsts: [...new Set([...(Array.isArray(m.firsts) ? m.firsts : []),
                ...(Array.isArray(save.letters) ? save.letters : []).flatMap((l) => (l?.kind === 'museumFirst' && Array.isArray(l.finds) ? l.finds : []))])].filter((id) => THINGS.includes(id)),
            wish: { day, done: day && Array.isArray(w.done) ? [...new Set(w.done.filter((n) => Number.isInteger(n) && n >= 0 && n < T.museum.wish.visitors))] : [] },
            held: { coins: amount(k.coins), dust: amount(k.dust) },
        };
    }
    // town projects (js/game/town.js): the week of the last gift, its points, the marks of it paid; none before town projects
    {
        const t = cleanTown(save.town);
        if (t) save.town = t; else delete save.town;
        // (the town hall's bingo: js/game/bingo.js)
        const b = cleanBingo(save.bingo);
        if (b) save.bingo = b; else delete save.bingo;
    }
    // helpers lent to friends (js/game/lend.js): the one lent, the friend's taken, what was paid; none before them
    {
        const l = cleanLend(save.lend);
        if (l) save.lend = l; else delete save.lend;
    }
    for (const key of ['shake', 'geode', 'merchant']) if (!Number.isInteger(save.counters[key]) || save.counters[key] < 0) save.counters[key] = 0;      // (foraging: js/game/forage.js)
    // the fights ended, won or lost (the town hall's bingo and the townsfolk's "Fight in the Cave": js/game/bingo.js
    // COUNTS; till bug hunt 7 the fights begun counted). A save from before counts those it began, but one going on:
    // the others all ended, so the day's quest and the week's square count on from where they were, without a jump
    if (!Number.isSafeInteger(save.counters.fought) || save.counters.fought < 0) {
        const begun = Number.isSafeInteger(save.counters.battle) && save.counters.battle > 0 ? save.counters.battle : 0;
        save.counters.fought = Math.max(0, begun - (save.battle ? 1 : 0));
    }
    // the Magic shop (js/game/magic.js): stars given and creatures turned into Stardust: kept only when whole numbers
    // (and the Forest's wins, counted since the town hall's bingo: js/game/bingo.js; the Small Geodes cracked: js/game/ops.js openGeode)
    for (const key of ['star', 'dusted', 'forestWon', 'smallGeode']) if (key in save.counters && !(Number.isInteger(save.counters[key]) && save.counters[key] >= 0)) delete save.counters[key];
    // the Shop (js/game/shop.js): the week of what was bought there, and how many of each pack; none before its weekly
    // stock. (The Starter Packs a save bought before, ten at most in all, count for nothing now: that count is gone.)
    delete save.counters.bought;
    {
        const sh = cleanShop(save.shop);
        if (sh) save.shop = sh; else delete save.shop;
    }
    // the townsfolk's board of the day (js/game/folk.js): kept only when whole; a new one is begun by the day's first move
    if ('folk' in save) {
        const f = cleanFolk(save.folk);
        if (f) save.folk = f; else delete save.folk;
    }
    // fishing: whole numbers from 0; a cast waiting to be reeled is dropped unless it is whole
    {
        const f = isObj(save.fishing) ? save.fishing : {};
        const whole = (n) => (Number.isInteger(n) && n >= 0 ? n : 0);
        const p = f.pending;
        const okCatch = (c) => isObj(c) && typeof c.rarity === 'string' && (c.kind === 'card' ? !!CARDS[c.id] : c.kind === 'pack' ? !!T.packs[c.pack]
            : c.kind === 'part' ? !!T.fishing.river.parts[c.part] : c.kind === 'roe' ? Number.isInteger(c.n) && c.n > 0
                : c.kind === 'otter' && !!T.fishing.river.otters[c.rarity]?.skins?.includes(c.skin));
        save.fishing = {
            xp: whole(f.xp), casts: whole(f.casts), lastCast: whole(f.lastCast), lastAuto: whole(f.lastAuto),
            pending: isObj(p) && Number.isInteger(p.no) && p.no >= 0 && Number.isFinite(p.at) && okCatch(p.catch) ? { no: p.no, at: p.at, catch: p.catch, ...(p.water === 'river' ? { water: 'river' } : {}) } : null,
            autoWater: f.autoWater === 'river' ? 'river' : 'lake',         // (where the rod fishes by itself: the Lake or the River)
            // (each fish caught, not bought: the boards and the sets go by it. A save from before: its index counts, the best known)
            caught: isObj(f.caught) ? Object.fromEntries(Object.entries(f.caught).filter(([id, n]) => FISH_IDS.includes(id) && Number.isInteger(n) && n > 0)) : caughtFromIndex(save),
            rod: T.fishing.rods[f.rod] ? f.rod : 'wooden',
            bait: Object.fromEntries(Object.entries(isObj(f.bait) ? f.bait : {}).filter(([id, n]) => T.fishing.bait[id] && Number.isInteger(n) && n > 0)),
            sets: [...new Set((Array.isArray(f.sets) ? f.sets : []).filter((r) => typeof r === 'string' && T.fishing.sets[r.replace(/^river:/, '')]))],
            boardDay: typeof f.boardDay === 'string' ? f.boardDay.slice(0, 10) : '',      // (the day the leaderboard's prizes were last looked for)
            // whether they were ever first on a tab of its leaderboard (the badge); a first from before this was kept: told by
            // its letter (one with no place is from when only the first was paid)
            first: f.first === true || save.letters.some((l) => l.kind === 'boardWon' && (l.place ?? 1) === 1),
            won: (Array.isArray(f.won) ? f.won : []).filter((k) => typeof k === 'string' && k.length <= 24).slice(-PRIZES_KEPT),     // (the prizes paid: 'day/board')     // (the rarities whose every fish was caught: rewarded)
            // the day's numbers for the leaderboard (js/game/fishing.js dayStats): of one day, whole, a known fish
            today: (() => {
                const t = f.today;
                if (!isObj(t) || typeof t.d !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(t.d)) return null;
                const fish = FISH_IDS.includes(t.bestFish) && whole(t.fish) ? t.bestFish : null;
                return { d: t.d, g: fish ? whole(t.g) : 0, bestFish: fish, fish: whole(t.fish), xp: whole(t.xp) };
            })(),
        };
        save.fishing.use = save.fishing.bait[f.use] ? f.use : null;
    }
    save.river = cleanRiver(save.river);
    save.mining = cleanMining(save.mining);
    // cards owed: known designs, whole numbers
    {
        const o = isObj(save.owed) ? save.owed : {};
        save.owed = Object.fromEntries(Object.entries(o).filter(([id, n]) => CARDS[id] && Number.isInteger(n) && n > 0 && n <= 10000));
        // (owed fish and materials need no number: straight onto their counts)
        for (const [id, n] of Object.entries(save.owed)) if (isStack(id)) { save.stacks[id] = (save.stacks[id] || 0) + n; delete save.owed[id]; }
    }
    save.seen = [...new Set((Array.isArray(save.seen) ? save.seen : []).filter((id) => typeof id === 'string' && PLACE_ID.test(id)))].slice(0, T.seenMax);
    // the pack each opened door gave: only of a door that is open, and of a pack the game has
    const got = isObj(adv.got) ? adv.got : {};
    save.advent.got = Object.fromEntries(save.advent.days.filter((d) => T.packs[got[d]]).map((d) => [d, got[d]]));
    // packs of a kind the game no longer has become the pack it gives now, one for one
    for (const [id, n] of Object.entries(save.packs)) {
        if (T.packs[id]) continue;
        delete save.packs[id];
        if (Number.isInteger(n) && n > 0) save.packs[T.rewards.pack] = (save.packs[T.rewards.pack] || 0) + n;
    }
    const kinds = { c: 'creature', e: 'equipment', b: 'blessing' };
    for (const slot of save.squad) {
        for (const role of Object.keys(kinds)) {
            const card = save.cards[slot[role]];
            if (!card || CARDS[card.id].kind !== kinds[role]) slot[role] = null;
        }
    }
    // The teams. `team` is the one in use: it is the squad, and its place in `teams` is null. Every
    // other team is null while it is empty, or three slots like the squad's, holding cards that exist, each once in that team.
    // (A card may be in several teams.) A save from before teams, or a broken list, gets empty ones.
    // Expedition loadouts: T.expedition.loadouts lists of creatures held, each once, maxCards at most (a save
    // from before them, or a broken list, gets empty ones; a card no longer held drops out)
    const lo = Array.isArray(save.loadouts) ? save.loadouts : [];
    save.loadouts = Array.from({ length: T.expedition.loadouts }, (_, i) => [...new Set(Array.isArray(lo[i]) ? lo[i] : [])]
        .filter((uid) => typeof uid === 'string' && CARDS[save.cards[uid]?.id]?.kind === 'creature').slice(0, T.expedition.maxCards));
    // what the player said of card pictures: cards the game knows, 1 or -1 (a save from before them has none)
    save.artVotes = Object.fromEntries(Object.entries(save.artVotes && typeof save.artVotes === 'object' && !Array.isArray(save.artVotes) ? save.artVotes : {})
        .filter(([id, v]) => CARDS[id] && (v === 1 || v === -1)));
    save.team = Number.isInteger(save.team) && save.team >= 0 && save.team < T.teams.count ? save.team : 0;
    const kept = Array.isArray(save.teams) ? save.teams : [];
    save.teams = Array.from({ length: T.teams.count }, (_, i) => {
        if (i === save.team) return null;
        const seen = new Set();
        const team = emptySquad().map((slot, n) => {
            for (const role of Object.keys(kinds)) {
                const uid = Array.isArray(kept[i]) && isObj(kept[i][n]) ? kept[i][n][role] : null;
                const card = typeof uid === 'string' ? save.cards[uid] : null;
                if (card && CARDS[card.id].kind === kinds[role] && !seen.has(uid)) { slot[role] = uid; seen.add(uid); }
            }
            return slot;
        });
        return seen.size ? team : null;                 // a team with nobody in it takes no room
    });
    // an expedition keeps only creatures that still exist, and nothing can be out and in the squad at once
    for (const e of save.expeditions) e.cards = (e.cards || []).filter((uid) => save.cards[uid] && CARDS[save.cards[uid].id].kind === 'creature');
    save.expeditions = save.expeditions.filter((e) => e.cards.length && T.expedition.tiers.some((t) => t.id === e.tier) && Number.isFinite(e.start));
    const out = new Set(save.expeditions.flatMap((e) => e.cards));
    for (const slot of save.squad) if (out.has(slot.c)) slot.c = null;
    // what others see of the player is optional; a broken one is dropped and the made-up one shows again
    if (save.profile !== undefined) {
        let ok = isObj(save.profile) && isLook(save.profile.look);
        try { ok = ok && cleanName(save.profile.name) === save.profile.name; } catch { ok = false; }
        // (what of the clothes shop's is not the player's comes off)
        if (ok) save.profile = { name: save.profile.name, look: ownLook(save, save.profile.look), ...(save.profile.fixed === true ? { fixed: true } : {}) };
        else delete save.profile;
    }
    if (!Number.isFinite(save.clock.lastSeen)) fail('the clock is broken');
    if (!Number.isInteger(save.progress.cleared) || save.progress.cleared < 0) fail('the progress is broken');
    // (`paid`: the highest level whose track reward was given (T.player.track); none: not one yet, paid at the next move)
    const paid = save.player?.paid;
    // (what a save from before 0.48.27 kept of what the levels had opened for it: names of T.player.unlocks, each once)
    const keeps = Array.isArray(save.player?.kept) ? [...new Set(save.player.kept.filter((id) => typeof id === 'string' && Object.hasOwn(T.player.unlocks, id)))] : [];
    save.player = { xp: Number.isFinite(save.player?.xp) && save.player.xp > 0 ? Math.floor(save.player.xp) : 0, ...(Number.isInteger(paid) && paid > 1 && paid <= 1000 ? { paid } : {}),
        ...(keeps.length ? { kept: keeps } : {}) };
    save.farm.stage = Math.min(save.farm.stage | 0, save.progress.cleared);
    if (save.farm.stage < 1) save.farm.on = false;
    return save;
}

/**
 * Accepts a save object or its JSON text, from any earlier version, and returns a current, checked save.
 * `extra` adds or replaces steps and is only passed by tests.
 */
export function migrate(raw, extra = {}) {
    const migrations = { ...MIGRATIONS, ...extra };
    let save;
    try {
        save = typeof raw === 'string' ? JSON.parse(raw) : structuredClone(raw);
    } catch {
        fail('it is not readable');
    }
    if (!save || typeof save !== 'object' || !Number.isInteger(save.v)) fail('it is not a DreamGravity save');
    if (save.v > SAVE_VERSION) fail('it comes from a newer version of the game');
    while (save.v < SAVE_VERSION) {
        const step = migrations[save.v];
        if (!step) throw Object.assign(new Error('This save cannot be used: it is from before card numbers were shared, when everyone started again.'), { tooOld: true });
        const from = save.v;
        save = step(save);
        if (save.v !== from + 1) fail(`the step from version ${from} is broken`);
    }
    return validate(save);
}

/**
 * A new game made over an old one (starting over): what the old one was already given stays given. Its
 * leaderboard prizes, boss loot, advent doors and the year's Christmas present are not given again, and the moves
 * already done stay done.
 */
export function startOver(old, fresh, also = [], firsts = []) {
    const s = structuredClone(fresh);
    if (old?.profile) s.profile = old.profile;
    if (typeof old?.badge === 'string') s.badge = old.badge;          // (the badge worn: it shows again once the new game has it)
    s.fishing.won = [...(old?.fishing?.won || [])];
    s.fishing.boardDay = old?.fishing?.boardDay || '';
    s.casino.won = [...(old?.casino?.won || [])];
    s.casino.boardDay = old?.casino?.boardDay || '';
    s.mining.won = [...(old?.mining?.won || [])];
    s.mining.boardDay = old?.mining?.boardDay || '';
    s.forest.claimed = [...(old?.forest?.claimed || [])];
    if (old?.advent) s.advent = structuredClone(old.advent);
    if (Number.isInteger(old?.present)) s.present = old.present;        // (the Christmas present: the year it was opened)
    // (the Deep's weekly prizes given, and its badges: not given again)
    for (const k of ['won', 'boardWeek', 'first', 'podium']) if (old?.deep?.[k] !== undefined) s.deep[k] = structuredClone(old.deep[k]);
    s.sent = structuredClone(old?.sent || []);
    // (the Giant: the swings of the day and the weeks paid stay as they were)
    if (old?.giant) s.giant = structuredClone(old.giant);
    // (prizes still waiting in the mailbox to be taken stay: their keys above say they were given, so they would never
    // come again; the leaderboard badges they make, too. The device that plays stays the one: one taken over stays out)
    s.letters = structuredClone((old?.letters || []).filter((l) => l?.held));
    for (const k of ['fishing', 'casino']) if (old?.[k]?.first !== undefined) s[k].first = structuredClone(old[k].first);
    if (old?.seats) s.seats = structuredClone(old.seats);
    // (the post box: the offers sent and taken stay known, so that the server settles them right; the hearts stay. What
    // the old game had laid down in offers still open is gone with it: server/play.js swapForget)
    if (old?.swap) s.swap = structuredClone(old.swap);
    // (badges earned for good; the Hall of Firsts prizes paid: the old game's, and `firsts`, the finds the server
    // has this player first for)
    s.badges = [...new Set([...(old?.badges || []), ...(s.badges || [])])];
    s.museum.firsts = [...new Set([...(old?.museum?.firsts || []), ...(old?.letters || []).flatMap((l) => (l?.kind === 'museumFirst' && Array.isArray(l.finds) ? l.finds : [])), ...firsts])];
    // (the town's week: the server still counts the old game's gifts as the player's, so its marks paid are not paid again)
    if (old?.town) s.town = structuredClone(old.town);
    // (a helper lent: the wins the database counted for it stay counted, so what was paid of them is not paid again; the
    // old game's helper is gone with its cards)
    if (old?.lend) s.lend = { ...structuredClone(old.lend), uid: null, take: null };
    // (the town hall's bingo: the squares told and lines paid stay so, not paid again; the week counts on from the new game)
    if (old?.bingo) s.bingo = { ...structuredClone(old.bingo), base: countsOf(s) };
    // the old game is gone: its cards up at the Auction House stay there for others, and what they bring (a sale's
    // coins, a card come back, an auction it bid on) pays nobody (marketGot). (`also`: the listings it bid on.)
    const dead = [...(old?.trade?.dead || []), ...(old?.trade?.open || []).map((l) => l.id), ...also];
    if (dead.length) s.trade.dead = [...new Set(dead)].slice(-200);
    return s;
}
