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
//                                              folk.task.done.<task> the same for the quests by task; folk.xp the player XP they paid
//             shake.n.<scene>.<kind>           shakes (a tree, bush or rock), shake.tier.<kind>.<tier> what fell (`none`: nothing),
//                                              shake.got.<card> each thing that fell
//             pk.n.<pack>                      packs opened, by the pack whose cards came out (one that turned up: the one above);
//                                              pk.r.<pack>.<rarity>, pk.c.<pack>.<card>, pk.m.<pack>.<gold|rainbow> what came out;
//                                              pk.up.<pack> turned into the one above, pk.b.<pack>.<bonus> a pack on top,
//                                              pk.p.<pack>.<pack> a Pack of Packs' pack
//   me      the same for this player alone: here, <place> (moves made at it), opened (packs), refused, max.coins (most at once),
//           casino.<table> (rounds)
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

/** Moves that only hand things from one player to another: the cards and packs in them are not made or used up. */
const TRADE = new Set(['tradeList', 'tradeCancel', 'tradeBuy', 'tradeBid', 'bazaarSell', 'bazaarBuy', 'bazaarOrder', 'bazaarCancel', 'marketGot']);
/** Where in the game a move is made. (Moves not here are not counted: they come by themselves, or say little.) */
export const PLACE = {
    startBattle: 'cave', farm: 'cave', forestFight: 'forest', forestClaim: 'forest', startExpedition: 'expeditions',
    fishCast: 'water', fishAutoOn: 'water', riverBottle: 'water', riverDig: 'water', otterWork: 'water', otterBasket: 'water', cook: 'water', damTap: 'water', hutGive: 'water', hutTake: 'water', hutReroll: 'water',
    mineHit: 'mine', minePut: 'mine', mineDown: 'mine', smelt: 'mine', kitMake: 'mine', orderFill: 'mine', orderReroll: 'mine', scrapSell: 'mine',
    folkGive: 'folk', folkClaim: 'folk',
    buyPack: 'shop', craft: 'forge', upgrade: 'forge', nightBuy: 'night', leafPick: 'night', mothCatch: 'night', starCatch: 'night', merchantTrade: 'merchant', shake: 'forage', pickGift: 'forage',
    ...Object.fromEntries([...TRADE].filter((t) => t !== 'marketGot').map((t) => [t, 'market'])),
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

    return {
        /** A move that was made: the save before and after it, the move and what it gave. */
        move(before, after, op, result, now) {
            const t = op.type === 'finishBattle' && before.battle?.mode === 'daily' ? 'dailyHunt' : op.type;      // (told apart: what it gives is its own)
            const coins = after.coins - before.coins;
            add(all, `${TRADE.has(t) ? 'trade' : 'coin'}${coins > 0 ? '+' : '-'}.${t}`, Math.abs(coins));
            if (coins > 0) add(me, 'max.coins', coins);
            if (PLACE[t]) add(me, PLACE[t]);
            if (t === 'openPack') { add(all, `pack-.${op.pack}`); add(me, 'opened'); packOut(op, result, after); }
            if (t === 'shake') {
                add(all, `shake.n.${op.scene}.${op.kind}`);
                add(all, `shake.tier.${op.kind}.${result?.tier || 'none'}`);
                for (const c of gotOf(result, after)) add(all, `shake.got.${c.id}`);
            }
            // the townsfolk: a player's day's jobs, drawn by their first move of the day, and each one done
            if (after.folk?.day && after.folk.day !== before.folk?.day && featureOn('folk')) {          // (switched off: nothing offered)
                for (const j of Object.values(folkJobs(after, after.folk.day))) { add(all, `folk.offer.${j.who}`); if (j.task) add(all, `folk.task.offer.${j.task}`); }
            }
            if ((t === 'folkGive' || t === 'folkClaim') && result?.who) {
                add(all, `folk.done.${result.who}`);
                add(all, 'folk.xp', result.xp || 0);
                const task = folkJobs(after, after.folk.day)[result.who]?.task;
                if (task) add(all, `folk.task.done.${task}`);
            }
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
                for (const id of new Set([...Object.keys(a), ...Object.keys(b)])) {
                    const d = (b[id] || 0) - (a[id] || 0);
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
            if (t === 'forestFight') later.push(() => {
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
