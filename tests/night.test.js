// Night: the hours (UTC, the same for everybody), the night's name, the night market's things (new every
// night, the same for everybody), buying there, and the save of version 21.
import test from 'node:test';
import assert from 'node:assert/strict';
import { T } from '../js/data/tuning.js';
import { CARDS } from '../js/data/cards.js';
import { isNight, nightKey, nightTurn, marketOffers, marketOffer, marketLeft } from '../js/game/night.js';
import { newSave, migrate, validate, SAVE_VERSION } from '../js/game/save.js';
import { applyOp } from '../js/game/ops.js';
import { playerXpFor } from '../js/game/player.js';
import { PLAZA } from '../js/data/plaza.js';

const at = (d, h, m = 0) => Date.UTC(2026, 11, d, h, m);
const op = (save, o, now) => applyOp(save, o, { now, dateKey: new Date(now).toISOString().slice(0, 10) });

test('night is from 20:00 to 06:00 in Paris (summer time too), named by the day it began on there', () => {
    assert.deepEqual([T.night.zone, T.night.from, T.night.to], ['Europe/Paris', 20, 6]);
    // December: Paris is UTC+1
    const paris = (d, h, m = 0) => Date.UTC(2026, 11, d, h - 1, m);
    assert.deepEqual([paris(10, 19, 59), paris(10, 20), paris(10, 23, 59), paris(11, 0), paris(11, 5, 59), paris(11, 6), paris(11, 12)].map(isNight),
        [false, true, true, true, true, false, false]);
    assert.deepEqual([paris(10, 12), paris(10, 20), paris(10, 23), paris(11, 3)].map(nightKey), [null, '2026-12-10', '2026-12-10', '2026-12-10']);
    assert.equal(nightKey(Date.UTC(2027, 0, 1, 2)), '2026-12-31', 'over the new year');
    // when it turns: by day the next 20:00 there, at night the next 06:00
    assert.deepEqual([paris(10, 12), paris(10, 21), paris(11, 2), paris(10, 20)].map(nightTurn), [paris(10, 20), paris(11, 6), paris(11, 6), paris(11, 6)]);
    // July: Paris is UTC+2
    assert.deepEqual([Date.UTC(2027, 6, 1, 17, 59), Date.UTC(2027, 6, 1, 18), Date.UTC(2027, 6, 2, 3, 59), Date.UTC(2027, 6, 2, 4)].map(isNight), [false, true, true, false]);
    assert.equal(nightTurn(Date.UTC(2027, 6, 1, 12)), Date.UTC(2027, 6, 1, 18));
    // the night the clocks go back (31 October 2027, 03:00 -> 02:00): it ends at 06:00 winter time, 05:00 UTC
    assert.equal(nightTurn(Date.UTC(2027, 9, 30, 22)), Date.UTC(2027, 9, 31, 5));
});

test('the night market: 1 to 5 dear things a night, no two alike, the same for everybody, new every night', () => {
    const pool = T.night.market.pool;
    const pickOk = (o) => Object.values(CARDS).some((c) => c.kind === o.pick.kind && c.rarity === o.pick.rarity);
    assert.ok(pool.every((o) => o.coins >= 2500 && o.limit === 1 && o.weight > 0 && (o.kind === 'pack' ? T.packs[o.pack] : o.kind === 'item' ? T.items[o.item] : pickOk(o))), 'everything it sells is in the game, dear, one a night');
    assert.equal(new Set(pool.map((o) => o.id)).size, pool.length);
    assert.ok(!pool.some((o) => o.pick?.kind === 'treasure'), 'no treasure: one sells for a million');
    const seen = {};
    const sizes = {};
    const cards = {};
    const gemNights = {};
    let changed = 0;
    let last = null;
    for (let d = 0; d < 600; d++) {
        const key = new Date(Date.UTC(2027, 0, 1) + d * 86400000).toISOString().slice(0, 10);
        const offers = marketOffers(key);
        const ids = offers.map((o) => o.id);
        assert.ok(ids.length >= 1 && ids.length <= 5);
        sizes[ids.length] = (sizes[ids.length] || 0) + 1;
        assert.equal(new Set(ids).size, ids.length, 'no two alike');
        assert.deepEqual(marketOffers(key), offers, 'the same every time it is asked');
        for (const o of offers) {
            seen[o.id] = (seen[o.id] || 0) + 1;
            if (o.pick) {
                const def = CARDS[o.card];
                assert.ok(def && def.kind === o.pick.kind && def.rarity === o.pick.rarity, `${o.id}: tonight's card is of its kind (${o.card})`);
                (cards[o.id] ||= new Set()).add(o.card);
                assert.equal(o.coins, o.prices?.[o.card] ?? pool.find((p) => p.id === o.id).coins, `${o.id}: its price, or the one its card has`);
                if (o.id === 'epic_material') (gemNights[['ruby', 'sapphire', 'emerald', 'amethyst'].includes(o.card) ? 'gem' : 'other'] ||= new Set()).add(o.coins);
            }
        }
        if (last && ids.join() !== last) changed++;
        last = ids.join();
    }
    assert.deepEqual(Object.keys(sizes).sort(), ['1', '2', '3', '4', '5'], `nights of one to five things (${JSON.stringify(sizes)})`);
    assert.deepEqual(Object.keys(seen).sort(), pool.map((o) => o.id).sort(), 'everything comes some night');
    assert.ok(cards.golden_epic.size > 10, 'tonight\'s golden creature changes from night to night');
    // the Epic material: one of the mine's four gems for half (B32, 2026-12-28), any other for the full price
    assert.deepEqual([[...gemNights.gem], [...gemNights.other]], [[2500], [5000]]);
    assert.ok(changed > 300, 'other things most nights');
    assert.ok(seen.rainbow_epic < seen.mutated_epic / 2, `the dearest comes seldom (${JSON.stringify(seen)})`);
    assert.deepEqual(marketOffers(null), [], 'by day, nothing');
    // the Plaza: the night market is a place that opens (no building site), with its stall for the night
    for (const season of ['normal', 'winter']) {
        const p = PLAZA.seasons[season].places.nightshop;
        assert.ok(p && !p.soon && p.name === 'Night market' && /^nightshop-open/.test(p.night), season);
    }
});

test('buying at the night market: only at night, for coins, up to the limit a night, again the next night', () => {
    const night = at(10, 22);
    let s = newSave(5, night);
    s.coins = 100000;
    assert.throws(() => op(s, { type: 'nightBuy', item: marketOffers(nightKey(night))[0].id }, night), /opens at level 19/, 'not below level 19');
    s.player.xp = playerXpFor(19);
    const offers = marketOffers(nightKey(night));
    const pack = offers.find((o) => o.kind === 'pack') || offers[0];
    assert.throws(() => op(s, { type: 'nightBuy', item: pack.id }, at(10, 12)), /opens at night/);
    const notTonight = T.night.market.pool.find((o) => !offers.some((x) => x.id === o.id));
    assert.throws(() => op(s, { type: 'nightBuy', item: notTonight.id }, night), /no such thing tonight/);
    for (let i = 0; i < pack.limit; i++) {
        const before = s;
        const r = op(s, { type: 'nightBuy', item: pack.id }, night + i * 60000);
        s = r.save;
        assert.equal(s.coins, before.coins - pack.coins);
        if (pack.kind === 'pack') assert.equal(s.packs[pack.pack], (before.packs[pack.pack] || 0) + 1);
    }
    assert.equal(marketLeft(s, night, pack), 0);
    assert.throws(() => op(s, { type: 'nightBuy', item: pack.id }, night + 3600000), /bought all you may/);
    assert.deepEqual(s.night, { key: '2026-12-10', bought: { [pack.id]: pack.limit } });
    // the next night is new
    const next = at(11, 21);
    if (marketOffer(next, pack.id)) assert.equal(marketLeft(s, next, pack), pack.limit);
    const other = marketOffers(nightKey(next))[0];
    s = op(s, { type: 'nightBuy', item: other.id }, next).save;
    assert.deepEqual(s.night, { key: '2026-12-11', bought: { [other.id]: 1 } });
    // too few coins
    const poor = newSave(6, night);
    poor.player.xp = playerXpFor(20);
    poor.coins = 0;
    assert.throws(() => op(poor, { type: 'nightBuy', item: pack.id }, night), /more coins/);
});

test('a card from the night market is made like any other: tonight\'s golden Epic creature', () => {
    // a night that sells it
    let t = at(1, 21);
    while (!marketOffer(t, 'golden_epic')) t += 86400000;
    const offer = marketOffer(t, 'golden_epic');
    let s = newSave(9, t);
    s.player.xp = playerXpFor(20);
    s.coins = 50000;
    const r = op(s, { type: 'nightBuy', item: 'golden_epic' }, t);
    assert.equal(r.result.cards.length, 1);
    const card = r.save.cards[r.result.cards[0].uid];
    assert.equal(card.id, offer.card);
    assert.equal(card.m, 'gold');
    assert.match(r.result.cards[0].uid, new RegExp(`^${offer.card}__gold#`), 'numbered among the golden ones');
    assert.equal(r.save.coins, 50000 - offer.coins);
});

test('the save of version 21: what was bought at the night market, kept checked', () => {
    assert.equal(SAVE_VERSION >= 21, true);
    const s = newSave(3, at(10, 12));
    assert.equal(s.night, null);
    const old = { ...JSON.parse(JSON.stringify(s)), v: 20 };
    delete old.night;
    assert.equal(migrate(old).night, null, 'a save from before bought nothing');
    const odd = { ...JSON.parse(JSON.stringify(s)), night: { key: '2026-12-10', bought: { feast: 1, nonsense: 3, mutated_epic: -1 } } };
    assert.deepEqual(migrate(odd).night, { key: '2026-12-10', bought: { feast: 1 } });
    assert.equal(migrate({ ...JSON.parse(JSON.stringify(s)), night: { key: 'yesterday', bought: {} } }).night, null);
    validate(migrate(odd));
});

test('the night market opens at level 19 (20 before 0.48.27), and stands in the Plaza as itself before then (no building site)', () => {
    assert.equal(T.player.unlocks.nightshop, 19);
    for (const season of ['normal', 'winter']) {
        const p = PLAZA.seasons[season].places.nightshop;
        assert.deepEqual([p.name, p.site, /^nightshop(-snow)?$/.test(p.sprite)], ['Night market', undefined, true]);
    }
});
