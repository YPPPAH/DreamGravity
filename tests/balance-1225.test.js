// The owner's answers to the second balance round (2026-12-25): B16 the Giant, B18 night packs in the Forest, B19 the
// town's least, B22 the night market, B25 the Market's fee and least price. (B23 a star's coins: tests/magic.test.js;
// B24 the Lucky Pack and the level track: tests/luck.test.js, tests/balance-1224.test.js.)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { T } from '../js/data/tuning.js';
import { CARDS } from '../js/data/cards.js';
import { openPack } from '../js/game/packs.js';
import { coinsOf } from '../js/game/cards.js';
import { nightPackOdds, dayPackOf, forestFight, grassWild, nightPack, fallingPct } from '../js/game/forest.js';
import { shopLevel } from '../js/game/shop.js';
import { playerXpFor } from '../js/game/player.js';
import { nextHp, startHp } from '../js/game/giant.js';

// (B16 sized the Giant by the players of the week before, 15,000 each: since 0.48.21 it is sized to last a week at the pace
// the last one fell, within a quarter more or a fifth less each time; the first a week of about 2,5 players' swings: the
// owner's asks, 2026-12-28)
test('B16 the Giant: the first a week of 2,5 players at 3,000 a swing; each next one sized to last a week, a quarter more or a fifth less at most', () => {
    assert.deepEqual([T.giant.least, startHp()], [30000, 157500]);
    const MON = Date.parse('2026-12-21T00:00:00Z'), DAY = 864e5;
    const weeks = (perDay) => {
        let hp = startHp(), n = 0;
        while (Math.abs(hp / perDay - 7) > 1 && n < 30) { hp = nextHp({ week: '2026-12-21', hp, fellAt: MON + (hp / perDay) * DAY }, null); n++; }
        return [n, hp];
    };
    // one strong squad alone (7,800 a swing, as the owner's): 157,500 lasts 6.7 days, a week already
    assert.deepEqual(weeks(3 * 7800), [0, 157500]);
    // four friends at 1,400 a swing: it shrinks a fifth a Giant till one lasts a week
    const [n4, hp4] = weeks(4 * 3 * 1400);
    assert.ok(n4 >= 1 && n4 <= 4 && hp4 < 157500, `${n4} Giants, ${hp4}`);
    // the owner and three friends at 3,000: it grows a quarter a Giant
    const [n5, hp5] = weeks(3 * 7800 + 3 * 3 * 3000);
    assert.ok(n5 >= 1 && n5 <= 4 && hp5 > 157500, `${n5} Giants, ${hp5}`);
});

// ---- B18: a pack won at night in the Forest is one of the creature packs, by the band and the player's level

const CREATURE_PACKS = ['starter', 'beginner', 'advanced', 'epic', 'mutated', 'mutated_beginner', 'mutated_advanced', 'mutated_epic'];
const BANDS = T.forest.packs.map((p) => p.pack);
/** A pack's worth, as the Market reckons what is inside (coins) and the Stardust its creatures give: many opened. */
const WORTH = {};
function worthOf(id, n = 1500) {
    if (WORTH[id]) return WORTH[id];
    let coins = 0, dust = 0;
    for (let i = 0; i < n; i++) {
        const o = openPack(id, { seed: 5 + i * 11, packNo: i, serials: {}, now: 0 });
        for (const c of o.cards) {
            coins += coinsOf(c);
            if (CARDS[c.id].kind === 'creature') dust += (T.magic.dust[CARDS[c.id].rarity] || 0) * (T.magic.dustMutation[c.m] || 1);
        }
        if (o.bonus) coins += worthOf(o.bonus, 300).coins;
    }
    return (WORTH[id] = { coins: coins / n, dust: dust / n });
}
const average = (odds, k) => { const all = odds.reduce((a, [, w]) => a + w, 0); return odds.reduce((a, [id, w]) => a + worthOf(id)[k] * w, 0) / all; };

test('B18 the night odds: a band each (named by its day pack), a hundred in all, of the creature packs, all eight in some band', () => {
    const O = T.night.life.forest.packOdds;
    assert.equal(T.night.life.forest.packPct, 200, 'the night\'s pack chance stays twice the day\'s');
    assert.deepEqual(Object.keys(O).sort(), [...BANDS].sort());
    for (const day of BANDS) {
        assert.ok(Math.abs(Object.values(O[day]).reduce((a, b) => a + b, 0) - 100) < 1e-9, `${day}: a hundred`);
        assert.ok(Object.keys(O[day]).every((id) => CREATURE_PACKS.includes(id)), `${day}: creature packs only`);
        assert.ok(Object.entries(O[day]).every(([id, w]) => id === day || w < O[day][day]), `${day}: its day pack the likeliest`);
    }
    assert.deepEqual(CREATURE_PACKS.filter((id) => !BANDS.some((day) => O[day][id] > 0)), [], 'every creature pack comes at night somewhere');
    // the best packs: rarer in a lower band
    for (const id of ['mutated_beginner', 'epic', 'mutated_advanced', 'mutated_epic']) {
        const by = BANDS.map((day) => O[day][id] || 0);
        assert.ok(by.every((w, i) => i === 0 || w > by[i - 1]), `${id} rarer in a lower band (${by})`);
    }
});

test('B18 the player\'s level: packs the Shop has not opened yet are left out, their share the day pack\'s', () => {
    const O = T.night.life.forest.packOdds;
    for (const day of BANDS) for (let level = 1; level <= 50; level++) {
        const odds = nightPackOdds(day, level);
        const of = Object.fromEntries(odds);
        assert.ok(Math.abs(odds.reduce((a, [, w]) => a + w, 0) - 100) < 1e-9, `${day} at ${level}: a hundred still`);
        assert.ok(of[day] >= O[day][day], `${day} at ${level}: the day pack always, with what is left out`);
        for (const [id] of odds) assert.ok(id === day || level >= shopLevel(T.packs[id].of || id), `${day} at ${level}: ${id} not opened yet`);
        const out = Object.entries(O[day]).filter(([id]) => id !== day && level < shopLevel(T.packs[id].of || id)).reduce((a, [, w]) => a + w, 0);
        assert.ok(Math.abs(of[day] - O[day][day] - out) < 1e-9, `${day} at ${level}: the share left out goes to the day pack`);
    }
    assert.deepEqual(nightPackOdds('advanced', 5), [['advanced', 100]], 'a level-5 player in the inner grass: the day\'s pack');
    assert.deepEqual(nightPackOdds('starter', 5).map(([id]) => id), ['starter', 'mutated']);
    assert.deepEqual(Object.fromEntries(nightPackOdds('advanced', 30)), O.advanced, 'from level 30 the odds as they are');
    // a mutated pack goes with its plain one
    assert.ok(!nightPackOdds('beginner', 19).some(([id]) => id === 'mutated_advanced') && nightPackOdds('beginner', 20).some(([id]) => id === 'mutated_advanced'));
});

test('B18 a night win never gives less than the day\'s: no pack of a band is worth less than its day pack, so at any level', () => {
    for (const day of BANDS) {
        const d = worthOf(day);
        for (const [id] of nightPackOdds(day, 50)) {
            const w = worthOf(id);
            assert.ok(w.coins >= d.coins && w.dust >= d.dust, `${day}: ${id} (${w.coins.toFixed(0)} coins, ${w.dust.toFixed(1)} Stardust) against ${d.coins.toFixed(0)}, ${d.dust.toFixed(1)}`);
        }
        let last = 0;
        for (let level = 1; level <= 50; level++) {
            const odds = nightPackOdds(day, level), coins = average(odds, 'coins'), dust = average(odds, 'dust');
            assert.ok(coins >= d.coins - 1e-9 && dust >= d.dust - 1e-9, `${day} at level ${level}: ${coins.toFixed(0)} coins, ${dust.toFixed(1)} Stardust`);
            assert.ok(coins >= last - 1e-9, `${day}: a higher level never pays less (${level})`);
            last = coins;
        }
        // and not far more: at level 35, under one and a half times the day's
        assert.ok(average(nightPackOdds(day, 35), 'coins') < 1.6 * d.coins, `${day}: not far more`);
    }
});

/** A save of a level (only its seed and XP matter to a Forest fight). */
const saveAt = (level, seed = 11) => ({ seed, player: { xp: playerXpFor(level) } });
/** A sure win over `wild`: a creature far stronger, of its level (an even fight: the full pack chance). */
const sure = (wild) => ({ cardId: 'x', name: 'Strong', element: 'fire', level: wild.level, dmg: 9999, maxHp: 99999, cost: 9, ability: CARDS.ember_fox.ability, passives: [] });

test('B18 forestFight at night: the pack by the odds of the creature\'s band and the player\'s level, the same each time; by day the band\'s', () => {
    const tally = (level, ring, n) => {
        const save = saveAt(level), got = {};
        let packs = 0;
        for (let no = 0; no < n; no++) {
            const wild = grassWild(save.seed, no, ring, true);
            const f = forestFight({ save, wild: { ...wild, night: true }, unit: sure(wild), no, serials: {}, now: 0 });
            const again = forestFight({ save, wild: { ...wild, night: true }, unit: sure(wild), no, serials: {}, now: 0 });
            assert.equal(again.pack, f.pack, 'pure: the same fight gives the same pack');
            const day = forestFight({ save, wild: { ...wild, night: false }, unit: sure(wild), no, serials: {}, now: 0 });
            if (day.pack) assert.equal(day.pack, dayPackOf(wild.level), 'by day: the band\'s pack');
            if (!f.pack) continue;
            packs++;
            assert.ok(nightPackOdds(dayPackOf(wild.level), level).some(([id]) => id === f.pack), `${f.pack} at level ${level}`);
            got[f.pack] = (got[f.pack] || 0) + 1;
        }
        return { got, packs };
    };
    // the inner grass (every creature of the top band): a level-5 player only ever gets the day's Advanced Pack ...
    const low = tally(5, 2, 4000);
    assert.deepEqual(Object.keys(low.got), ['advanced']);
    // ... a level-40 one the night's packs, as often as the odds say
    const top = tally(40, 2, 20000);
    const O = T.night.life.forest.packOdds.advanced;
    for (const [id, w] of Object.entries(O)) {
        const share = ((top.got[id] || 0) / top.packs) * 100;
        assert.ok(Math.abs(share - w) < Math.max(1, w * 0.2), `${id}: ${share.toFixed(1)}% of ${top.packs} packs, the odds ${w}%`);
    }
    // the chance of a pack is the night's (twice the day's), as before
    assert.ok(Math.abs((top.packs / 20000) * 100 - fallingPct(nightPack(), 0)) < 0.6, `${top.packs} packs in 20000 wins`);
});

// ---- B19, B22

test('B19 the town: 40 points to share the marks', async () => {
    const { townDueKey } = await import('../js/game/town.js');
    assert.equal(T.town.least, 40);
    const week = '2026-12-28', now = Date.UTC(2027, 0, 4, 12);
    assert.equal(townDueKey({ parts: { [week]: { pts: 39, paid: 0, at: 0, closed: false } } }, now, [], []), null, '39 points: too little');
    assert.equal(townDueKey({ parts: { [week]: { pts: 40, paid: 0, at: 0, closed: false } } }, now, [], []), week, '40 points: its marks are looked for');
});

test('B22 the night market: the Pack of Packs and the Superior cards a quarter cheaper', () => {
    const coins = Object.fromEntries(T.night.market.pool.map((o) => [o.id, o.coins]));
    assert.deepEqual([coins.pack_of_packs, coins.golden_superior, coins.rainbow_superior], [6750, 7500, 18000]);
});

// ---- B25: the Market's fee is 1 coin at least, and nothing is put up for less than 2

test('B25 the fee: 1% rounded down, 1 coin at least; a price of 1 is refused when putting up, bids and limits still take 1', async () => {
    const { feeOf, afterFee, askOk, priceOk, feeIsLeast } = await import('../js/game/trade.js');
    assert.equal(T.trade.least, 2);
    assert.deepEqual([2, 50, 99, 100, 150, 199, 200, 299, 300, 1000].map(feeOf), [1, 1, 1, 1, 1, 1, 2, 2, 3, 10]);
    assert.equal(feeOf(1), 0, 'a price of 1, put up before: its seller keeps it');
    for (let p = 2; p < 5000; p++) assert.ok(feeOf(p) >= 1 && afterFee(p) >= 1, `${p}: 1 coin at least, the seller something`);
    assert.deepEqual([50, 99, 100, 199, 250].map(feeIsLeast), [true, true, false, false, false], 'under 100 the least coin is more than 1%');
    assert.deepEqual([1, 2, 3].map(askOk), [false, true, true]);
    assert.deepEqual([0, 1, 2].map(priceOk), [false, true, true]);
    // the SQL's last word takes the same
    const { readFileSync } = await import('node:fs');
    const sql = readFileSync(new URL('../tools/supabase/schema.sql', import.meta.url), 'utf8');
    const fee = sql.slice(sql.lastIndexOf('create or replace function public.market_fee(')).split('\n$$;')[0];
    assert.match(fee, /p_price <= 1 then 0 else greatest\(1, floor\(p_price::numeric \* 1 \/ 100\)\)::bigint/);
});

test('B25 on the server: a card or an order under 2 coins is refused; a piece sold at 2 pays its seller 1', async () => {
    const { applyOp } = await import('../js/game/ops.js');
    const { unlockLevel } = await import('../js/game/player.js');
    const { uidOf, isStack, heldOf } = await import('../js/game/cards.js');
    const { play } = await import('../server/play.js');
    const { memoryDb, heldCards } = await import('../server/memory-db.js');
    const NOW = 1_800_000_000_000;
    let value = null;
    const db = memoryDb({ get: () => value, set: (v) => { value = structuredClone(v); } });
    const send = (user, ops, now = NOW) => play({ user, verified: true, ops, db, now, seed: () => 7 });
    const give = (user, cards, coins = 0) => {
        const v = structuredClone(value);
        const sv = v.saves[user].data;
        sv.cards ??= heldCards(v, user);
        sv.player.xp = playerXpFor(unlockLevel('market'));
        sv.player.paid = unlockLevel('market');
        sv.coins = coins;
        for (const [id, n] of cards) {
            if (isStack(id)) { sv.stacks[id] = heldOf(sv, id) + 1; continue; }
            const card = { id, n, q: { damage: 50, health: 50 }, xp: 0, at: NOW };
            sv.cards[uidOf(card)] = card;
            v.cards.push({ card: id, n, owner: user });
        }
        value = v;
    };
    for (const u of ['ana', 'ben']) await send(u, []);
    give('ana', [['ember_fox', 9001], ['pebble', 9500], ['pebble', 9501]]);
    give('ben', [], 1000);
    let r = await send('ana', [{ type: 'tradeList', uid: 'ember_fox#9001', price: 1 }, { type: 'tradeList', uid: 'ember_fox#9001', price: 1, auction: true, hours: 1 },
        { type: 'bazaarOrder', item: 'pebble', side: 'sell', price: 1, qty: 1 }]);
    for (const x of r.body.results) assert.match(x.error, /from 2 to/);
    assert.match((await send('ben', [{ type: 'bazaarOrder', item: 'pebble', side: 'buy', price: 1, qty: 1 }])).body.results[0].error, /from 2 to/);
    // (the rules refuse it before the server goes on: the page and the server alike)
    const page = { ...structuredClone(value.saves.ana.data), cards: heldCards(value, 'ana') };
    assert.throws(() => applyOp(page, { type: 'bazaarOrder', item: 'pebble', side: 'sell', price: 1, qty: 1, verified: true }, { now: NOW, dateKey: '2027-01-15' }), /from 2 to/);
    assert.throws(() => applyOp(page, { type: 'tradeList', uid: 'ember_fox#9001', price: 1, verified: true }, { now: NOW, dateKey: '2027-01-15' }), /from 2 to/);
    assert.equal(applyOp(page, { type: 'tradeList', uid: 'ember_fox#9001', price: 2, verified: true }, { now: NOW, dateKey: '2027-01-15' }).result.check, true, 'at 2 it goes');
    r = await send('ana', [{ type: 'bazaarOrder', item: 'pebble', side: 'sell', price: 2, qty: 2 }]);
    assert.equal(r.body.results[0].result.left, 2);
    r = await send('ben', [{ type: 'bazaarBuy', item: 'pebble', qty: 2, most: 2 }]);
    assert.equal(r.body.save.coins, 1000 - 4);
    r = await send('ana', [], NOW + 1000);
    assert.equal(r.body.save.coins, 2 * (2 - 1), 'each piece at 2: 1 to the seller, 1 kept');
});
