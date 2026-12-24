// The Shop at the outpost (js/game/shop.js, js/data/tuning/shop.js, js/game/ops.js buyPack, server/play.js): packs
// for coins, each up to so many a week, the better ones from a level, one of them the day's deal at half price.
import test from 'node:test';
import assert from 'node:assert/strict';
import { T } from '../js/data/tuning.js';
import { SHOP_PACKS, shopLevel, shopOpen, openPacks, shopDeal, shopPrice, shopLeft, shopBought, cleanShop, weekOf, weekEnd } from '../js/game/shop.js';
import { newSave, validate } from '../js/game/save.js';
import { applyOp } from '../js/game/ops.js';
import { playerXpFor } from '../js/game/player.js';
import { play } from '../server/play.js';
import { memoryDb } from '../server/memory-db.js';

const DAY = 86400000;
const T0 = Date.UTC(2026, 11, 23, 10);              // a Wednesday, 10:00 UTC
const ctxAt = (now) => ({ now, dateKey: new Date(now).toISOString().slice(0, 10) });
const MONDAY = Date.UTC(2026, 11, 28);              // the next week's first moment
const buy = (s, pack, now = T0) => applyOp(s, { type: 'buyPack', pack }, ctxAt(now));

/** A save at a player level, with coins (the level's own rewards counted paid: T.player.track). */
function player(level, coins = 100000) {
    const s = newSave(7, T0);
    s.player.xp = playerXpFor(level);
    s.player.paid = level;
    s.coins = coins;
    return s;
}
/** A day of the week of T0 whose deal, for a save, is `pack` (null: none that week). */
const dealDay = (s, pack) => [0, 1, 2, 3, 4, 5, 6].map((d) => ctxAt(Date.UTC(2026, 11, 21 + d, 12))).find((c) => shopDeal(s, c.dateKey) === pack) || null;

test('the numbers: four packs, small weekly limits (five at most), the better ones from levels 10, 20, 30, half price on the deal', () => {
    assert.deepEqual(SHOP_PACKS, ['starter', 'beginner', 'advanced', 'epic']);
    assert.deepEqual(T.shop.week, { starter: 5, beginner: 3, advanced: 2, epic: 1 });
    assert.ok(Object.values(T.shop.week).every((n) => n >= 1 && n <= 5), 'never above 5 (the owner\'s word)');
    assert.deepEqual(SHOP_PACKS.map(shopLevel), [1, 10, 20, 30]);
    assert.equal(T.shop.dealPct, 50);
    for (const id of SHOP_PACKS) assert.ok(T.packs[id].price > 0, `${id} has a price`);
    // (what a full week costs, the deal left out)
    assert.equal(SHOP_PACKS.reduce((a, id) => a + T.packs[id].price * T.shop.week[id], 0), 2950);
    // the week: Monday at midnight UTC, as the Deep's and the town's
    assert.equal(weekOf(T0), '2026-12-21');
    assert.equal(weekEnd(T0), MONDAY);
    assert.equal(new Date(MONDAY).getUTCDay(), 1);
});

test('each pack up to its limit a week; one more is refused and costs nothing', () => {
    let s = player(40);
    for (const id of SHOP_PACKS) {
        for (let i = 0; i < T.shop.week[id]; i++) {
            const r = buy(s, id);
            assert.equal(r.result.left, T.shop.week[id] - i - 1);
            s = r.save;
        }
        assert.equal(shopLeft(s, id, T0), 0);
        const before = structuredClone(s);
        assert.throws(() => buy(s, id), /bought all you may of that this week/);
        assert.deepEqual(s, before, 'the save is as it was');
    }
    assert.deepEqual(s.shop, { week: '2026-12-21', bought: { starter: 5, beginner: 3, advanced: 2, epic: 1 } });
    assert.deepEqual([s.packs.starter, s.packs.beginner, s.packs.advanced, s.packs.epic], [T.start.packs.starter + 5, 3, 2, 1]);
    // (the old count of packs bought for good is not kept)
    assert.equal(s.counters.bought, undefined);
});

test('a new week (Monday, midnight UTC) brings the stock back whole', () => {
    let s = player(40);
    for (let i = 0; i < 5; i++) s = buy(s, 'starter').save;
    assert.throws(() => buy(s, 'starter', MONDAY - 1), /this week/, 'Sunday night: still this week');
    assert.equal(shopLeft(s, 'starter', MONDAY - 1), 0);
    assert.equal(shopLeft(s, 'starter', MONDAY), 5);
    assert.equal(shopBought(s, 'starter', MONDAY), 0);
    const r = buy(s, 'starter', MONDAY);
    assert.deepEqual(r.save.shop, { week: '2026-12-28', bought: { starter: 1 } }, 'last week\'s counts are dropped');
    assert.equal(r.result.left, 4);
});

test('the day\'s deal: one of the packs the level has opened, the same for everybody of that level, at half price', () => {
    // at each level, over a long run of days, the deal is only ever an open pack, and every open pack has its days
    for (const [level, open] of [[1, ['starter']], [9, ['starter']], [10, ['starter', 'beginner']], [25, ['starter', 'beginner', 'advanced']], [30, SHOP_PACKS]]) {
        const s = player(level);
        assert.deepEqual(openPacks(s), open);
        const seen = new Set();
        for (let d = 0; d < 120; d++) seen.add(shopDeal(s, ctxAt(T0 + d * DAY).dateKey));
        assert.deepEqual([...seen].sort(), [...open].sort(), `level ${level}`);
    }
    // the same for two players of a level, whatever their saves
    const a = player(30), b = newSave(99, T0);
    b.player.xp = playerXpFor(35);
    for (let d = 0; d < 30; d++) assert.equal(shopDeal(a, ctxAt(T0 + d * DAY).dateKey), shopDeal(b, ctxAt(T0 + d * DAY).dateKey));
    // its price, on its day only; the day is the move's
    let s = player(30);
    for (const id of SHOP_PACKS) {
        const c = dealDay(s, id) || ctxAt([...Array(60).keys()].map((d) => T0 + d * DAY).find((t) => shopDeal(s, ctxAt(t).dateKey) === id));
        assert.equal(shopPrice(s, id, c.dateKey), Math.ceil(T.packs[id].price / 2));
        const r = applyOp(s, { type: 'buyPack', pack: id }, c);
        assert.equal(r.result.price, Math.ceil(T.packs[id].price / 2));
        assert.equal(s.coins - r.save.coins, Math.ceil(T.packs[id].price / 2), `${id} on its deal day`);
        const other = SHOP_PACKS.find((x) => x !== id);
        assert.equal(shopPrice(s, other, c.dateKey), T.packs[other].price, 'the others at their price');
    }
    assert.deepEqual(SHOP_PACKS.map((id) => Math.ceil(T.packs[id].price * T.shop.dealPct / 100)), [75, 100, 200, 400]);
    // coins short of the deal's price: refused with what is missing
    s = player(1, 10);
    assert.throws(() => buy(s, 'starter'), /You need 65 more coins/);
});

test('level gates: the Beginner Pack from 10, the Advanced from 20, the Epic from 30; packs the Shop does not sell', () => {
    for (const [id, level] of [['beginner', 10], ['advanced', 20], ['epic', 30]]) {
        assert.equal(shopOpen(player(level - 1), id), false);
        assert.throws(() => buy(player(level - 1), id), new RegExp(`from level ${level}`), `${id} below its level`);
        const r = buy(player(level), id);
        assert.equal(r.save.packs[id], 1, `${id} at its level`);
    }
    assert.equal(shopOpen(player(1), 'starter'), true);
    for (const id of ['mutated', 'mutated_epic', 'materials', 'pack_of_packs', 'lucky', 'gold', 'constructor']) {
        assert.equal(shopLeft(player(40), id, T0), 0);
        assert.throws(() => buy(player(40), id), /not for sale|not allowed/, id);
    }
});

test('a save: the week kept with whole counts; an old save\'s lifetime count is gone and does not block this week', () => {
    // a save from before: ten Starter Packs bought for good
    const old = player(5);
    old.counters.bought = { starter: 10 };
    const s = validate(structuredClone(old));
    assert.equal(s.counters.bought, undefined);
    assert.equal(s.shop, undefined, 'nothing bought this week');
    assert.equal(shopLeft(s, 'starter', T0), 5);
    assert.equal(buy(s, 'starter').result.left, 4);
    // what is read: a week as a date, whole counts of packs the Shop sells
    assert.deepEqual(cleanShop({ week: '2026-12-21', bought: { starter: 2, epic: 1.5, mutated: 3, beginner: -1, advanced: 0, constructor: 1 } }), { week: '2026-12-21', bought: { starter: 2 } });
    assert.equal(cleanShop({ week: 'monday', bought: { starter: 2 } }), undefined);
    assert.equal(cleanShop(null), undefined);
    const odd = player(5);
    odd.shop = { week: '2026-12-21', bought: [1, 2] };
    assert.deepEqual(validate(structuredClone(odd)).shop, { week: '2026-12-21', bought: {} });
    const kept = buy(player(5), 'starter').save;
    assert.deepEqual(validate(structuredClone(kept)).shop, { week: '2026-12-21', bought: { starter: 1 } });
});

test('on the server: the week and the day are the server\'s; the limit holds across requests', async () => {
    let value = null;
    const store = { get: () => value, set: (v) => { value = structuredClone(v); } };
    const db = memoryDb(store);
    let seeds = 500;
    const send = (ops, now = T0) => play({ user: 'ana', verified: true, ops, db, now, seed: () => seeds++ });
    await send([]);
    const v = structuredClone(store.get());
    v.saves.ana.data.coins = 5000;
    store.set(v);
    const day = ctxAt(T0).dateKey;
    const s0 = store.get().saves.ana.data;
    const first = await send([{ type: 'buyPack', pack: 'starter' }]);
    assert.equal(first.body.results[0].result.price, shopPrice(s0, 'starter', day));
    const more = await send(Array.from({ length: 5 }, () => ({ type: 'buyPack', pack: 'starter' })));
    assert.deepEqual(more.body.results.map((r) => r.error || 'ok'), ['ok', 'ok', 'ok', 'ok', 'You have bought all you may of that this week.']);
    assert.deepEqual(store.get().saves.ana.data.shop, { week: '2026-12-21', bought: { starter: 5 } });
    // a page's clock cannot buy next week's: the server's time counts
    const again = await send([{ type: 'buyPack', pack: 'starter', now: MONDAY, dateKey: '2026-12-28' }]);
    assert.equal(again.body.results[0].error, 'You have bought all you may of that this week.', 'still this week on the server');
    const monday = await send([{ type: 'buyPack', pack: 'starter' }], MONDAY + 60000);
    assert.equal(monday.body.results[0].error, undefined);
    assert.deepEqual(store.get().saves.ana.data.shop, { week: '2026-12-28', bought: { starter: 1 } });
    assert.equal(await send([{ type: 'buyPack', pack: 'beginner' }], MONDAY + 60000).then((r) => r.body.results[0].error), 'The Shop sells the Beginner Pack from level 10.');
});
