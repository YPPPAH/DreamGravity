// What happened in the game, counted by the day for the owner's stats page (admin.html): coins, packs and cards
// that came and went, what players did, how each card does in fights. play() hands every move that was made to a
// recorder, and once the save is written and the player has their answer, the counts go to the database in one
// call (db.statsAdd; tools/supabase/schema.sql, "stats"). Nothing here changes a save or an answer, and a
// failure here is only written to the logs.
//
// rows() gives { all, me, cards, stages }:
//   all     the day's totals, by key:
//             coin+.<move>, coin-.<move>       coins in and out; trade+. and trade-. for those that went between players
//             fights.<mode>, even.<mode>       fights, and those of them that were even (cards, below)
//             pack+.<pack>.<move>, pack-.<pack>   packs got, and packs opened
//             chip.<table>.n, .bet, .back      a casino table's rounds, the chips bet on it and those it paid (max.win.<table>:
//                                              the most one round paid over its bet); chip.wheel.free, .gift: free spins and their chips
//             gone.<move>.<card>               numbered cards used up
//             in.<card>, out.<move>.<card>     fish and materials got and used up
//             move.n, move.slow, move.<ms>     requests, those over 2 seconds, and how many took up to that long
//             max.ms.<move>                    the slowest one (a key starting with max. keeps the highest, not the sum)
//             refused, error
//             art.up.<card>, art.down.<card>   likes and dislikes of a card's picture (a changed vote: -1 on the old, +1 on the new)
//             folk.offer.<who>, folk.done.<who>   the townsfolk's jobs drawn for the players (each player's day begins with
//                                              its board: js/game/folk.js) and those done; folk.task.offer.<task>,
//                                              folk.task.done.<task> the same for the quests by task; folk.xp the player XP they paid;
//             folk.asked.<card>, folk.askedn.<card>   the requests drawn for a thing and how many of it they asked, in all;
//             folk.pay.c.<card>, folk.pay.p.<pack>   what the requests done paid for the things given (out.folkGive.<card>)
//             fish.pack.<hand|auto|otter>.<pack>   packs hooked (a cast by hand, the auto rod, the otters' basket);
//             river.part.<part>, river.rod.<rod>   rod parts landed in the fish run, and rods built of them at the mill;
//             mine.rocks, mine.pack.<pack>     rocks broken, and a rock's pack besides its finds (js/game/mine.js rockPack)
//             mine.shard, mine.stone.<floor>, mine.stone.added.<floor>   Fortune Shards found; rocks whose cards the Fortune
//                                              Stone made more, and the cards it added, by floor; stone.make.<level> the
//                                              Stones made (1) and raised (2 to 5) at the tool shed (js/game/fortune.js)
//             shake.n.<scene>.<kind>           shakes (a tree, bush or rock), shake.tier.<kind>.<tier> what fell (`none`: nothing),
//                                              shake.got.<card> each thing that fell
//             pk.n.<pack>                      packs opened, by the pack whose cards came out (one that turned up: the one above);
//                                              pk.r.<pack>.<rarity>, pk.c.<pack>.<card>, pk.m.<pack>.<gold|rainbow> what came out;
//                                              pk.up.<pack> turned into the one above, pk.b.<pack>.<bonus> a pack on top,
//                                              pk.p.<pack>.<pack> a Pack of Packs' pack
//             social.<kind>                    what players did with each other, as each page counted it (js/game/social.js):
//                                              social.chat lines said, .wave, .heart, .snow snowballs thrown, .hit those that
//                                              hit a player, .met other players met in a place (each once a day, by each)
//   me      the same for this player alone: here, <place> (moves made at it), opened (packs), refused, max.coins (most at once),
//           casino.<table> (rounds), social.<kind>
//   cards   { '<mode>.<card>': { n, w, en, ew, ex, dn, dmg, team, taken, heal, alive } }: fights and wins; of those
//           where the chance was known and even, how many, how many won and how many were to be expected; and, of the
//           `dn` fights looked at blow by blow, its damage, its whole squad's, what it took, healed and shielded, and
//           how often it stood at the end
//   stages  [{ stage, won }]: tries at a stage never beaten before
import { CARDS } from '../js/data/cards.js';
import { squadUnits, squadUids } from '../js/game/ops.js';
import { replay, playOut } from '../js/game/battle.js';
import { autoAction } from '../js/game/ai.js';
import { buddyOf, buddyUnit } from '../js/game/forest.js';
import { awayUids } from '../js/game/expeditions.js';
import { furious } from '../js/game/event.js';
import { makeRng } from '../js/game/rng.js';
import { fightTally, evenChance } from '../js/game/fightstats.js';
import { folkJobs } from '../js/game/folk.js';
import { featureOn } from '../js/data/features.js';
import { T } from '../js/data/tuning.js';
import { merchantAt } from '../js/game/merchant.js';
import { wingOf } from '../js/game/museum.js';
import { masteryLevel } from '../js/game/fishing.js';
import { cleanSocial } from '../js/game/social.js';

/** The Market's moves. */
const MARKET = ['tradeList', 'tradeCancel', 'tradeBuy', 'tradeBid', 'bazaarSell', 'bazaarBuy', 'bazaarOrder', 'bazaarCancel'];
/** Moves that only hand things from one player to another: the cards and packs in them are not made or used up. (The
 * post box's swaps and gifts too: the stats page counts them by its own rows, server/admin.js swaps.) */
const TRADE = new Set([...MARKET, 'marketGot', 'swapOffer', 'swapAccept', 'swapCancel', 'swapDecline']);
/** Where in the game a move is made. (Moves not here are not counted: they come by themselves, or say little.) */
export const PLACE = {
    startBattle: 'cave', farm: 'cave', forestFight: 'forest', forestClaim: 'forest', startExpedition: 'expeditions',
    fishCast: 'water', fishAutoOn: 'water', riverBottle: 'water', riverDig: 'water', otterWork: 'water', otterBasket: 'water', cook: 'water', damTap: 'water', hutGive: 'water', hutTake: 'water', hutReroll: 'water',
    mineHit: 'mine', minePut: 'mine', mineDown: 'mine', smelt: 'mine', kitMake: 'mine', stoneMake: 'mine', orderFill: 'mine', orderReroll: 'mine', scrapSell: 'mine',
    folkGive: 'folk', folkClaim: 'folk', giantHit: 'giant', giantBuild: 'giant', forestGrass: 'forest',
    museumGive: 'museum', museumWish: 'museum', magicStar: 'magic', magicDust: 'magic',
    smithReroll: 'smith', smithSmelt: 'smith', jewelPolish: 'smith', jewelMake: 'smith',
    petBuy: 'pets', petTagBuy: 'pets', petFoodBuy: 'pets', petFoodMake: 'pets', petFeed: 'pets', petPat: 'pets', clothesBuy: 'clothes', outfitBuy: 'clothes',
    dry: 'water', shedTake: 'water', cookTake: 'water', rackAdd: 'water', panAdd: 'water', buildRod: 'water',
    buyPack: 'shop', craft: 'forge', upgrade: 'forge', nightBuy: 'night', leafPick: 'night', mothCatch: 'night', starCatch: 'night', merchantTrade: 'merchant', shake: 'forage', pickGift: 'forage',
    ...Object.fromEntries(MARKET.map((t) => [t, 'market'])),
    ...Object.fromEntries(['Flip', 'Slots', 'Shell', 'Wheel', 'Roulette', 'Deal', 'HiLo', 'Dice', 'Duel'].map((g) => [`casino${g}`, 'casino'])),
};
/** The casino's tables: the moves made at each (js/game/casino.js casinoPaid names them the same). */
export const TABLE = { casinoSlots: 'slots', casinoWheel: 'wheel', casinoShell: 'shell', casinoFlip: 'flip', casinoRoulette: 'roulette', casinoDeal: 'twentyone', casinoHit: 'twentyone', casinoStand: 'twentyone',
    casinoHiLo: 'hilo', casinoDice: 'dice', casinoDuel: 'duel' };
/** Where a round that takes several moves waits in a save's `casino`. */
const ROUND = { flip: 'flip', twentyone: 'bj', hilo: 'hl' };
/** The steps a request's time is counted in, in ms. */
export const STEPS = [50, 100, 150, 200, 300, 500, 1000, 2000, 5000, 60000];
const SLOW_MS = 2000;
/** A fight counts as even when the chance of winning it is between these. */
export const EVEN = [0.25, 0.75];
const FARM_LOOKS = 3;                // of a request's Farm fights, how many are looked at blow by blow

export function recorder() {
    const all = {};
    const me = { here: 1 };
    const cards = {};
    const stages = [];
    const later = [];                // what takes some work (fights): done in rows(), after the player's answer
    const add = (to, key, n = 1) => { if (n) to[key] = key.startsWith('max.') ? Math.max(to[key] || 0, n) : (to[key] || 0) + n; };
    const cardOf = (mode, id) => (cards[`${mode}.${id}`] ||= { n: 0, w: 0, en: 0, ew: 0, ex: 0, dn: 0, dmg: 0, team: 0, taken: 0, heal: 0, alive: 0 });

    /** `n` fights of the cards `slots` ([{ c, e, b }], uids), `w` of them won; `chance`: how likely a win was, if known. */
    /** What a move gave, as cards ({ id, m }): a card by its uid in the save after it, a fish or material by its id. */
    const gotOf = (result, after) => (result?.cards || []).map((c) => (c.id ? { id: c.id } : after.cards[c.uid])).filter((c) => c && CARDS[c.id]);
    /** What came out of a pack opened (pk. above). */
    function packOut(op, result, after) {
        if (!result) return;
        const p = result.up || op.pack;
        if (result.up) add(all, `pk.up.${op.pack}`);
        if (result.pack) add(all, `pk.p.${op.pack}.${result.pack}`);
        if (result.bonus) add(all, `pk.b.${p}.${result.bonus}`);
        add(all, `pk.n.${p}`);
        for (const c of gotOf(result, after)) {
            add(all, `pk.r.${p}.${CARDS[c.id].rarity}`);
            add(all, `pk.c.${p}.${c.id}`);
            if (c.m) add(all, `pk.m.${p}.${c.m}`);
        }
    }
    function fought(mode, save, slots, n, w, chance = null) {
        const even = chance != null && chance >= EVEN[0] && chance <= EVEN[1];
        add(all, `fights.${mode}`, n);
        if (even) add(all, `even.${mode}`, n);
        // (two of the same card in a squad: still one squad with it)
        for (const id of new Set(slots.flatMap((x) => [x.c, x.e, x.b]).map((uid) => save.cards[uid]?.id).filter(Boolean))) {
            const c = cardOf(mode, id);
            c.n += n;
            c.w += w;
            if (even) { c.en += n; c.ew += w; c.ex += n * chance; }
        }
    }
    /** One fight blow by blow: what each creature of the player's side did. */
    function looked(mode, fight) {
        const did = fightTally(fight);
        const mine = fight.state.units.filter((u) => u && u.side === 0);
        const team = mine.reduce((a, u) => a + did[u.id].dmg, 0);
        for (const u of mine) {
            const c = cardOf(mode, u.cardId);
            c.dn++; c.team += team; c.alive += did[u.id].alive ? 1 : 0;
            for (const k of ['dmg', 'taken', 'heal']) c[k] += did[u.id][k];
        }
    }

    /** Each feature's own counts, for its part on the stats page (rule 15, the owner, 2026-12-30: every feature tracked). */
    function features(before, after, op, t, r, now) {
        const dust = (after.dust || 0) - (before.dust || 0);
        if (dust) add(all, `dust${dust > 0 ? '+' : '-'}.${t}`, Math.abs(dust));
        const n = (x) => (Number.isFinite(x) ? x : 0);
        // the Mountains' order board; the gifts a job pays (js/game/bonus.js: a townsperson's, an order's)
        if (t === 'orderFill' && typeof r.id === 'string') add(all, `order.fill.${r.id}`);
        if (t === 'orderReroll' && r && !r.error) add(all, 'order.reroll');
        if (r.gift && (t === 'orderFill' || t === 'folkGive' || t === 'folkClaim')) {
            const src = t === 'orderFill' ? 'order' : 'folk';
            for (const [id, k] of Object.entries(r.gift.packs || {})) add(all, `gift.${src}.p.${id}`, n(k));
            for (const [id, k] of Object.entries(r.gift.cards || {})) add(all, `gift.${src}.c.${id}`, n(k));
            if (r.gift.dust > 0) add(all, `gift.${src}.dust`, n(r.gift.dust));
        }
        // the Giant
        if (t === 'giantHit') { add(all, 'giant.swing'); add(all, 'giant.dmg', n(r.dealt)); if (r.boulder) add(all, 'giant.boulder'); if (r.together) add(all, 'giant.together'); if (r.fell) add(all, 'giant.fell'); }
        if (t === 'giantBuild' && r.used) add(all, 'giant.build', n(r.pieces) || 1);
        if (t === 'giantPrize' && !r.again) {
            add(all, r.escaped ? 'giant.escaped' : r.coins || r.packs ? 'giant.paid' : 'giant.short');
            if (r.relic?.id) add(all, `giant.relic.${r.relic.id}`);
        }
        // the Forest: wild fights by ring (by night or not), the boss's loot by the party's size
        if ((t === 'forestGrass' || t === 'forestFight') && r.won !== undefined) {
            const ring = t === 'forestGrass' ? op.ring : 'old';
            add(all, `forest.n.${ring}`);
            if (r.won) add(all, `forest.won.${ring}`);
        }
        // (loot paid by letter, the player away: server/play.js payBoss, counted the same)
        if (t === 'forestClaim' && (r.pack || r.coins)) { add(all, 'boss.claim'); if (Array.isArray(op.party)) add(all, `boss.party.${op.party.length}`); }
        // the Deep: tries and wins by stage, those who left, its dust and prizes
        const mode = before.battle?.mode;
        if (op.type === 'finishBattle' && mode === 'deep') {
            add(all, `deep.try.${before.battle.stage}`);
            if (r.won) add(all, `deep.won.${before.battle.stage}`);
            add(all, 'deep.dust', n(r.dust));
        }
        if (t === 'leaveBattle' && mode === 'deep') add(all, 'deep.left');
        if (t === 'deepPrize' && !r.again && op.place) add(all, `deep.prize.${op.place}`);
        // the mine's leaderboard prizes (since 0.48.56), by tab and place
        if (t === 'minePrize' && !r.again && op.place) add(all, `mine.prize.${op.board}.${op.place}`);
        // fishing: casts by water, what bit and whether it was landed (by hand or the auto rod); the fishing XP of any
        // move (a catch, the old fisher's orders, a shooting star) and the fishing levels it reached, from the save
        if (t === 'fishCast') { add(all, `fish.cast.${op.water === 'river' ? 'river' : 'lake'}`); if (r.bait) add(all, `fish.bait.${r.bait}`); }
        if (t === 'fishReel' || t === 'fishAuto') {
            const water = (t === 'fishAuto' ? before.fishing?.autoWater : before.fishing?.pending?.water) === 'river' ? 'river' : 'lake';
            const how = t === 'fishAuto' ? 'auto' : 'hand';
            if (r.rarity) add(all, `fish.${r.caught ? 'land' : 'lost'}.${how}.${water}.${r.rarity}`);
            if (r.caught && r.kind) add(all, `fish.kind.${r.kind}`);
            if (r.caught && r.kind === 'pack' && typeof r.pack === 'string') add(all, `fish.pack.${how}.${r.pack}`);
            // (a rod part of the fish run, by part: the mill's workshop builds the rods of them)
            if (r.caught && r.kind === 'part' && typeof r.part === 'string') add(all, `river.part.${r.part}`);
        }
        // (the otters' basket: their catches, packs too)
        if (t === 'otterBasket') for (const [id, k] of Object.entries(r.packs && typeof r.packs === 'object' ? r.packs : {})) add(all, `fish.pack.otter.${id}`, n(k));
        // the mine: rocks this player broke (each a find), and a rock's pack besides its finds (js/game/mine.js rockPack: the
        // mining packs, which no rock's loot holds)
        if (t === 'mineHit' && Array.isArray(r.finds)) {
            const RP = T.mining.rockPack, rock = RP ? [RP.pack, RP.advanced] : [];
            add(all, 'mine.rocks', r.finds.length);
            for (const f of r.finds) for (const [id, k] of Object.entries(f?.packs || {})) if (rock.includes(id)) add(all, `mine.pack.${id}`, n(k));
            // (the Fortune Stone's and its shards: js/game/fortune.js)
            for (const f of r.finds) {
                if (f?.shard) add(all, 'mine.shard');
                if (n(f?.stone) > 0) { const at = Number.isInteger(f.floor) ? f.floor : 1; add(all, `mine.stone.${at}`); add(all, `mine.stone.added.${at}`, n(f.stone)); }
            }
        }
        if (t === 'stoneMake' && Number.isInteger(r.to)) add(all, `stone.make.${r.to}`);
        const fxp = n(after.fishing?.xp) - n(before.fishing?.xp);
        if (fxp > 0) { add(all, 'fish.xp', fxp); add(all, 'fish.level', masteryLevel(after.fishing.xp) - masteryLevel(before.fishing.xp)); }
        // the River's work places: each use, what it gave (cards, packs, dishes, bait, map pieces) and the coins it paid
        const RIVER = { otterWork: 'otters', otterBasket: 'basket', hutGive: 'hut', damTap: 'dam', dry: 'shed', cook: 'campfire', riverBottle: 'bottle', riverDig: 'dig', buildRod: 'rod', buyOtterRod: 'otterrod', rackAdd: 'shedup', panAdd: 'campfireup' };
        if (RIVER[t]) {
            const packs = Object.values(r.packs && typeof r.packs === 'object' ? r.packs : {}).reduce((a, k) => a + n(k), 0) + (typeof r.pack === 'string' ? 1 : 0);
            const got = (Array.isArray(r.cards) ? r.cards.length : 0) + packs + (t === 'cook' ? n(r.n) : 0) + (Array.isArray(r.bait) ? n(r.bait[1]) : 0) + (r.piece ? 1 : 0);
            add(all, `river.n.${RIVER[t]}`);
            add(all, `river.got.${RIVER[t]}`, got);
            if (after.coins > before.coins) add(all, `river.coins.${RIVER[t]}`, after.coins - before.coins);
        }
        if (t === 'cook' && r.dish) add(all, `river.dish.${r.dish}`, n(r.n) || 1);
        if (t === 'buildRod' && typeof r.rod === 'string') add(all, `river.rod.${r.rod}`);          // (the rods built at the workshop, by rod)
        // the Museum
        if (t === 'museumGive' && r.find) { add(all, 'museum.give'); add(all, `museum.wing.${wingOf(r.find) || 'other'}`); }
        if (t === 'museumWish' && r.find) add(all, 'museum.wish');
        // (a first's pay waits in a letter, claimed later: counted here, as the letter's claim is counted as claimLetter)
        if (t === 'museumFirst' && r.find && !r.again) { add(all, 'museum.first'); add(all, 'museum.first.coins', n(r.coins)); add(all, 'museum.first.dust', n(r.dust)); }
        // the Magic tower (its font: the upgrades below, at 'magic')
        if (t === 'magicStar' && r.stars) { add(all, `magic.star.${r.stars}`); if (r.copy) add(all, 'magic.copy'); }
        if (t === 'magicDust') { add(all, 'magic.dusted', n(r.n)); add(all, 'magic.dust', n(r.dust)); }
        // the Forge, the Blacksmith, the Jeweler
        if (t === 'upgrade' && r.from !== undefined) {
            const at = r.at || 'forge', to = n(r.from) + 1;
            add(all, `up.${at}.${to}.try`);
            if (r.ok) add(all, `up.${at}.${to}.ok`);
            if (r.two) add(all, `up.${at}.${to}.two`);
        }
        if (t === 'craft' && typeof op.recipe === 'string') add(all, `craft.${op.recipe}`);
        if (t === 'smithReroll' && r.to) {
            const total = (q) => Object.values(q || {}).reduce((a, v) => a + n(v), 0);
            const d = total(r.to) - total(r.from);
            add(all, `reroll.${d > 0 ? 'up' : d < 0 ? 'down' : 'same'}`);
        }
        if (t === 'smithSmelt' && r.item) add(all, `smelt.hits.${n(r.hits)}`, Array.isArray(r.all) ? r.all.length : 1);
        if (t === 'jewelPolish' && r.gem) add(all, `jewel.polish.${r.gem}`, n(r.n));
        if (t === 'jewelMake' && r.item) add(all, `jewel.make.${r.item}`);
        // the pets and the clothes
        if (t === 'petBuy' && r.pet) add(all, `pet.buy.${r.pet}`);
        if (t === 'petTagBuy' && r.tag) add(all, `pet.tag.${r.tag}`);
        // (pet food in meals: the shop's own, and each recipe's made at the table)
        if (t === 'petFoodBuy' && r.price) add(all, 'pet.bought.plain', n(op.n));
        if (t === 'petFoodMake' && r.made && typeof op.recipe === 'string') add(all, `pet.made.${op.recipe}`, n(r.made));
        if (t === 'petFeed') { add(all, 'pet.feed'); if (r.grown) add(all, 'pet.grown'); }
        if (t === 'petPat') add(all, `pet.pat.${r.pack ? 'pack' : r.material ? 'material' : 'nothing'}`);
        if (t === 'clothesBuy') for (const id of Array.isArray(r.items) ? r.items : []) if (typeof id === 'string') add(all, `clothes.${id}`);
        if (t === 'outfitBuy') add(all, 'outfit.slot', n(r.slots) || 1);
        // the merchants and the night market
        if (t === 'merchantTrade' && r.offer) add(all, `merch.${merchantAt(now, T.merchants.graceMs)?.kind || 'other'}`, n(r.times) || 1);
        if (t === 'nightBuy' && r.item) add(all, `night.buy.${r.item}`);
        if (t === 'leafPick') add(all, 'night.leaf');
        if (t === 'mothCatch' && r.dust) add(all, 'night.moth');
        if (t === 'starCatch' && r.kind) add(all, `night.star.${r.kind}`);
        // the town: gifts to each project, the marks and bingo lines paid
        if (t === 'townGive' && r.used) { add(all, `town.give.${r.week}`); add(all, `town.pieces.${r.week}`, n(r.pieces)); }
        if (t === 'townMarks') for (const p of r.paid || []) if (p?.mark) add(all, `town.mark.${p.mark}`);
        if (t === 'bingoLines') add(all, 'bingo.line', (r.paid || []).length);
        // the small ones: Luck levels, helpers lent, badges, places seen for the first time, the language played in
        const lv = n(after.luck?.paid) - n(before.luck?.paid);
        if (lv > 0) add(all, 'luck.lv', lv);
        const lx = n(after.luck?.xp) - n(before.luck?.xp);
        if (lx > 0) add(all, 'luck.xp', lx);
        if (t === 'lendSet') add(all, op.uid ? 'lend.set' : 'lend.unset');
        if (t === 'lendTake') add(all, 'lend.take');
        if (t === 'lendPaid') add(all, 'lend.paid', n(r.n));
        if (op.type === 'finishBattle' && r.helper) { add(all, 'lend.fight'); if (r.won) add(all, 'lend.win'); }
        if (t === 'wearBadge' && r.badge) add(all, `badge.wear.${r.badge}`);
        for (const b of after.badges || []) if (typeof b === 'string' && !(before.badges || []).includes(b)) add(all, `badge.got.${b}`);
        if (t === 'seePlace' && typeof op.place === 'string' && !(before.seen || []).includes(op.place) && (after.seen || []).includes(op.place)) add(all, `seen.${op.place}`);
        if (after.settings?.lang === 'en' || after.settings?.lang === 'es') add(me, `lang.${after.settings.lang}`);     // (once the page said: js/ui/main.js)
    }

    return {
        /** A move that was made: the save before and after it, the move and what it gave. */
        move(before, after, op, result, now) {
            const t = op.type === 'finishBattle' && before.battle?.mode === 'daily' ? 'dailyHunt' : op.type;      // (told apart: what it gives is its own)
            const coins = after.coins - before.coins;
            add(all, `${TRADE.has(t) ? 'trade' : 'coin'}${coins > 0 ? '+' : '-'}.${t}`, Math.abs(coins));
            if (coins > 0) add(me, 'max.coins', coins);
            // (a move the server made for a player away, op.away: no place of theirs)
            const place = op.away ? null : (t === 'startBattle' && op.mode === 'deep') ? 'deep' : PLACE[t];
            if (place) add(me, place);
            if (t === 'openPack') { add(all, `pack-.${op.pack}`); add(me, 'opened'); packOut(op, result, after); }
            if (t === 'shake') {
                add(all, `shake.n.${op.scene}.${op.kind}`);
                add(all, `shake.tier.${op.kind}.${result?.tier || 'none'}`);
                for (const c of gotOf(result, after)) add(all, `shake.got.${c.id}`);
            }
            // the townsfolk: a player's day's jobs, drawn by their first move of the day, and each one done
            if (after.folk?.day && after.folk.day !== before.folk?.day && featureOn('folk')) {          // (switched off: nothing offered)
                for (const j of Object.values(folkJobs(after, after.folk.day))) {
                    add(all, `folk.offer.${j.who}`);
                    if (j.task) add(all, `folk.task.offer.${j.task}`);
                    if (j.kind === 'ask') { add(all, `folk.asked.${j.id}`); add(all, `folk.askedn.${j.id}`, j.n); }
                }
            }
            if ((t === 'folkGive' || t === 'folkClaim') && result?.who) {
                add(all, `folk.done.${result.who}`);
                add(all, 'folk.xp', result.xp || 0);
                const task = folkJobs(after, after.folk.day)[result.who]?.task;
                if (task) add(all, `folk.task.done.${task}`);
                // (a request's pay: the things and packs it gave for what it took)
                for (const [id, k] of Object.entries(result.pay?.cards || {})) add(all, `folk.pay.c.${id}`, k);
                for (const [id, k] of Object.entries(result.pay?.packs || {})) add(all, `folk.pay.p.${id}`, k);
            }
            features(before, after, op, t, result || {}, now);
            if (t === 'rateArt') {          // (a vote changed: the old one taken off, the new one on)
                const was = before.artVotes?.[op.card] || 0, now_ = after.artVotes?.[op.card] || 0;
                if (was !== now_) {
                    if (was) add(all, `art.${was > 0 ? 'up' : 'down'}.${op.card}`, -1);
                    if (now_) add(all, `art.${now_ > 0 ? 'up' : 'down'}.${op.card}`, 1);
                }
            }
            if (TABLE[t]) {
                const g = TABLE[t], a = before.casino?.ever || { bet: 0, net: 0 }, b = after.casino?.ever || a;
                const bet = b.bet - a.bet, back = b.net - a.net + bet;
                if (op.free) { add(all, `chip.${g}.free`); add(all, `chip.${g}.gift`, back); } else {
                    if (bet) { add(all, `chip.${g}.n`); add(me, `casino.${g}`); }          // (a round counts when its chips go down)
                    add(all, `chip.${g}.bet`, bet);
                    add(all, `chip.${g}.back`, back);
                    if (back) add(all, `max.win.${g}`, Math.max(0, back - (bet || before.casino?.[ROUND[g]]?.bet || 0)));
                }
            }
            for (const k of Object.keys(after.packs)) {
                const got = after.packs[k] - (before.packs[k] || 0);
                if (got > 0) add(all, `pack+.${k}.${t}`, got);
            }
            if (!TRADE.has(t)) {
                for (const uid of Object.keys(before.cards)) if (!after.cards[uid]) add(all, `gone.${t}.${before.cards[uid].id}`);
                const a = before.stacks || {}, b = after.stacks || {};
                // (a job's gift counted apart from what the job took: 'bring me 2 Coal' paid with 12 Coal is 2 given and 12
                // got, not 10 got and nothing given: bug hunt 6)
                const gift = (t === 'folkGive' || t === 'orderFill') && result?.gift?.cards ? result.gift.cards : {};
                for (const id of new Set([...Object.keys(a), ...Object.keys(b)])) {
                    const got = Object.hasOwn(gift, id) && gift[id] > 0 ? gift[id] : 0;
                    const d = (b[id] || 0) - (a[id] || 0) - got;
                    if (got) add(all, `in.${id}`, got);
                    if (d > 0) add(all, `in.${id}`, d);
                    if (d < 0) add(all, `out.${t}.${id}`, -d);
                }
            }
            // the fights
            if ((op.type === 'finishBattle' || t === 'leaveBattle') && before.battle) {
                const b = before.battle;
                if (b.mode === 'trail' && b.stage === before.progress.cleared + 1) stages.push({ stage: b.stage, won: op.type === 'finishBattle' && !!result.won });
                if (op.type === 'finishBattle') later.push(() => {
                    const chance = evenChance({ save: before, uids: squadUids(before), build: (s) => squadUnits(s).map((u) => furious(u, s, now)), enemies: b.sides[1], rng: makeRng(b.seed) });
                    fought('hand', before, before.squad, 1, result.won ? 1 : 0, chance);
                    looked('hand', replay({ ...b, enemy: autoAction }));
                });
            }
            if (t === 'forestFight' || t === 'forestGrass') later.push(() => {          // (wild fights: in tall grass, forestGrass)
                const slot = buddyOf(before, awayUids(before));
                const chance = evenChance({ save: before, uids: Object.values(slot).filter(Boolean), build: (s) => [furious(buddyUnit(s, awayUids(s)), s, now)], enemies: result.sides[1], rng: makeRng(result.seed) });
                fought('forest', before, [slot], 1, result.won ? 1 : 0, chance);
                looked('forest', playOut({ seed: result.seed, sides: result.sides, policies: [autoAction, autoAction] }));
            });
            if (t === 'tick' && result.fought > 0) later.push(() => {
                fought('farm', before, before.squad, result.fought, result.wins);
                for (const f of (result.fights || []).slice(0, FARM_LOOKS)) looked('farm', playOut({ seed: f.seed, sides: f.sides, policies: [autoAction, autoAction] }));
            });
        },
        /** A move that was refused. */
        refused() { add(all, 'refused'); add(me, 'refused'); },
        /** What the player did with the others, as their page counted it (`raw`), `ms` after their last request: only as much
         *  as could be done in that time (js/game/social.js cleanSocial). */
        social(raw, ms) {
            for (const [k, n] of Object.entries(cleanSocial(raw, ms))) { add(all, `social.${k}`, n); add(me, `social.${k}`, n); }
        },
        /** How long the request took, and the first move in it. */
        took(ms, first) {
            add(all, 'move.n');
            add(all, `move.${STEPS.find((s) => ms <= s) ?? STEPS.at(-1)}`);
            if (ms > SLOW_MS) add(all, 'move.slow');
            add(all, `max.ms.${first || 'none'}`, Math.round(ms));
        },
        /** Everything counted, as db.statsAdd takes it. (The work put off is done here, once.) */
        rows() {
            for (const f of later.splice(0)) f();
            return { all, me, cards, stages };
        },
    };
}
