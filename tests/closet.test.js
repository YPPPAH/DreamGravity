// The clothes shop after its first round (0.47.0): what it has when (the season's things, the week's), the day's sale, boots,
// the rewards that are earned and never sold, and the outfits kept at its mirror.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { T } from '../js/data/tuning.js';
import { BOOTS, CAT_EARS, HAT_NAMES, REWARDS, SEASONAL, WEEKLY, forSale, kindOf } from '../js/data/looks.js';
import { applyOp } from '../js/game/ops.js';
import { newSave, migrate } from '../js/game/save.js';
import { playerXpFor, unlockLevel } from '../js/game/player.js';
import { profileOf, readLook, writeLook } from '../js/game/profile.js';
import { ALWAYS, GRACE_MS, chargeAt, priceAt, saleAt, seasonalAt, seasonOf, stockAt, weekOf, weeklyAt } from '../js/game/stock.js';
import { EARNED_BY, earnRewards } from '../js/game/rewards.js';
import { standing, standInfo } from '../js/ui/clothes.js';

const DAY = 86400000;
const NOW = Date.parse('2026-12-13T12:00:00Z');            // (a Sunday in winter)
const at = (iso) => ({ now: Date.parse(iso), dateKey: iso.slice(0, 10) });
const ctx = { now: NOW, dateKey: '2026-12-13' };
const op = (save, o, c = ctx) => applyOp(save, o, c);
const rich = (coins = 1000000, level = unlockLevel('clothes')) => { const s = newSave(7, NOW); return { ...s, coins, player: { xp: playerXpFor(level) } }; };

test('the seasons go by the month (UTC), the week turns on Monday', () => {
    const months = ['winter', 'winter', 'spring', 'spring', 'spring', 'summer', 'summer', 'summer', 'autumn', 'autumn', 'autumn', 'winter'];
    months.forEach((season, m) => assert.equal(seasonOf(Date.UTC(2026, m, 15)), season, `month ${m + 1}`));
    assert.equal(seasonOf(Date.parse('2026-02-28T23:59:59Z')), 'winter');
    assert.equal(seasonOf(Date.parse('2026-03-01T00:00:00Z')), 'spring');
    const sunday = Date.parse('2026-12-13T23:59:59Z'), monday = Date.parse('2026-12-14T00:00:00Z');
    assert.equal(weekOf(monday), weekOf(sunday) + 1);
    assert.equal(weekOf(monday + 6 * DAY + DAY - 1), weekOf(monday));
});

test('the week\'s stands: so many of each kind, every one of the pool in its turn, the same for everyone', () => {
    for (const [kind, n] of Object.entries(T.clothes.weekly)) {
        const pool = WEEKLY.filter((id) => kindOf(id) === kind);
        const turns = Math.ceil(pool.length / n);
        const start = Date.parse('2027-01-04T00:00:00Z');                       // (a Monday that starts a round of turns or not: any)
        const seen = new Set();
        const first = Math.floor(weekOf(start) / turns) * turns;               // the first week of the round
        for (let w = 0; w < turns; w++) {
            const picks = weeklyAt((first + w) * 7 * DAY - 3 * DAY + DAY / 2)[kind];
            assert.equal(picks.length, n);
            assert.equal(new Set(picks).size, n, 'no thing twice in a week');
            for (const id of picks) { assert.equal(kindOf(id), kind); seen.add(id); }
        }
        assert.deepEqual([...seen].sort(), [...pool].sort(), `every ${kind} of the pool stands once in ${turns} weeks`);
    }
    assert.deepEqual(weeklyAt(NOW), weeklyAt(NOW + DAY / 3), 'the same all week');
});

test('what is on the stands: always the same things, the season\'s, the week\'s; nothing else is sold', () => {
    const stock = stockAt(NOW);
    for (const id of ALWAYS) assert.ok(stock.has(id));
    assert.ok(seasonalAt(NOW).every((id) => SEASONAL.winter.includes(id) && stock.has(id)) && seasonalAt(NOW).length === Math.min(T.clothes.season, SEASONAL.winter.length));
    // a season with more things than stands: they take turns, each week, every one before any comes back
    const seen = new Set(Array.from({ length: Math.ceil(SEASONAL.winter.length / T.clothes.season) }, (_, k) => seasonalAt(NOW + k * 7 * 86400000)).flat());
    assert.equal(seen.size, SEASONAL.winter.length, 'every winter thing has its turn');
    for (const id of SEASONAL.autumn) assert.ok(stockAt(Date.parse('2026-10-14T12:00:00Z')).has(id), id);
    for (const id of SEASONAL.summer) assert.ok(!stock.has(id), id);
    assert.ok(!stock.has('captain') && !forSale('captain') && Object.keys(REWARDS).every((id) => !forSale(id)), 'rewards are never sold');
    assert.ok(BOOTS.slice(1).every((id) => stock.has(id)) && !stock.has('leather'), 'boots of every colour; the leather ones are everybody\'s');
    const s = rich();
    assert.throws(() => op(s, { type: 'clothesBuy', items: ['sunhat'] }), /not in the shop today/);
    assert.throws(() => op(s, { type: 'clothesBuy', items: ['captain'] }), /no such thing/);
    const summer = op(s, { type: 'clothesBuy', items: ['sunhat'] }, at('2027-07-01T10:00:00Z'));
    assert.deepEqual(summer.save.closet, ['sunhat']);
    // bought just as the season turned, as it was shown: on the stands a moment ago
    assert.ok(chargeAt(s, 'sunhat', Date.parse('2026-09-01T00:00:00Z') + GRACE_MS / 2) !== null);
    assert.equal(chargeAt(s, 'sunhat', Date.parse('2026-09-01T00:00:00Z') + GRACE_MS * 2), null);
    // what changes with the date stands on the back room's numbered stands
    const week = weeklyAt(NOW);
    assert.deepEqual(standing('weekhat_2', NOW), { kind: 'hat', id: week.hat[1] });
    assert.deepEqual(standing('season_1', NOW), { kind: kindOf(seasonalAt(NOW)[0]), id: seasonalAt(NOW)[0] });
    assert.equal(standing('season_12', Date.parse('2026-10-14T12:00:00Z')), null, 'a stand the season leaves empty');
    assert.deepEqual(standing('boots_redboots', NOW), { kind: 'boots', id: 'redboots' });
});

test('the day\'s sale: three of what the player has not got, cheaper; another three tomorrow', () => {
    const s = rich();
    const sale = saleAt(s, NOW);
    assert.equal(sale.length, T.clothes.sale.stands);
    assert.ok(sale.every((id) => stockAt(NOW).has(id) && ['hat', 'cape', 'top', 'hair'].includes(kindOf(id))), 'on stands of their own (not a dye or boots, on a shelf with one price)');
    assert.notDeepEqual(saleAt(s, NOW + DAY), sale);
    const id = sale[0];
    const full = T.clothes.prices[kindOf(id)];
    assert.equal(priceAt(s, id, NOW), Math.round(full * (1 - T.clothes.sale.off) / 10) * 10);
    const { save, result } = op(s, { type: 'clothesBuy', items: [id] });
    assert.equal(result.price, priceAt(s, id, NOW));
    assert.equal(save.coins, s.coins - result.price);
    assert.ok(!saleAt(save, NOW).includes(id) && saleAt(save, NOW).length === T.clothes.sale.stands, 'what is bought is not on sale any more, another is');
    const plate = standInfo(s, NOW);
    const stand = Object.keys(plate).find((place) => standing(place, NOW)?.id === id);
    assert.deepEqual([plate[stand].plate.was, plate[stand].plate.text], [String(full / 1000) + 'K', String(priceAt(s, id, NOW) / 1000) + 'K'], 'the old price crossed out before the new');
});

test('boots: bought, worn, and kept in a look', () => {
    const s = rich();
    assert.throws(() => op(s, { type: 'setProfile', look: writeLook({ ...readLook(profileOf(s).look), boots: 'redboots' }) }), /pair of boots is not yours yet/);
    const { save, result } = op(s, { type: 'clothesBuy', items: ['redboots'] });
    assert.equal(result.price, T.clothes.prices.boots);
    assert.equal(readLook(profileOf(save).look).boots, 'redboots');
    assert.match(profileOf(save).look, /\.redboots\.none\.none\.none$/);
    const back = op(save, { type: 'setProfile', look: writeLook({ ...readLook(profileOf(save).look), boots: 'leather' }) }).save;
    assert.equal(profileOf(back).look.split('.').length, 6, 'the leather boots again: the short word');
    // a look of boots that are not the player's: the leather ones
    assert.equal(readLook(migrate({ ...structuredClone(save), closet: [] }).profile.look).boots, 'leather');
});

test('rewards: earned by what the save shows, once, the player\'s for good', () => {
    const s = rich();
    assert.deepEqual(earnRewards(structuredClone(s)), []);
    const done = {
        captain: { fishing: { ...s.fishing, xp: 1e9 } },
        miner: { progress: { cleared: T.stage.areaSize } },
        knight: { forest: { ...s.forest, claimed: ['b1.3'] } },
        candlecrown: { advent: { year: 2026, days: Array.from({ length: T.advent.days }, (_, i) => i + 1), got: {} } },
        galaxy: { player: { xp: playerXpFor(30) } },
    };
    assert.deepEqual(Object.keys(done).sort(), Object.keys(REWARDS).sort());
    assert.deepEqual(Object.keys(EARNED_BY).sort(), Object.keys(REWARDS).sort());
    for (const [id, change] of Object.entries(done)) {
        const save = { ...structuredClone(s), ...change };
        const { save: after, result } = op(save, { type: 'setProfile', hat: null });          // (any move at all)
        assert.deepEqual([after.closet, result.earned], [[id], [id]], id);
        assert.equal(op(after, { type: 'setProfile', hat: null }).result.earned, undefined, `${id}: once`);
    }
    // worn like what is bought
    const captain = op({ ...structuredClone(s), ...done.captain }, { type: 'setProfile', hat: null }).save;
    assert.equal(op(captain, { type: 'setProfile', hat: 'captain' }).save.hat, 'captain');
    assert.throws(() => op(s, { type: 'setProfile', hat: 'captain' }), /not yours yet/);
    // the cat ears wait for the hidden cats: drawn, not sold, nobody's
    assert.ok(CAT_EARS.length && CAT_EARS.every((id) => HAT_NAMES[id] && !forSale(id) && !stockAt(NOW).has(id) && !Object.hasOwn(EARNED_BY, id)));
    assert.throws(() => op(s, { type: 'setProfile', hat: CAT_EARS[0] }), /not yours yet/);
    // a save keeps it through its checks
    assert.deepEqual(migrate(structuredClone(captain)).closet, ['captain']);
});

test('outfits at the mirror: one free, more bought up to five; only of what is the player\'s', () => {
    const s = rich();
    assert.deepEqual([s.outfits, s.outfitSlots], [[], T.clothes.outfits.free]);
    const mine = profileOf(s).look;
    const kept = op(s, { type: 'outfitSave', slot: 0, look: mine, hat: null }).save;
    assert.deepEqual(kept.outfits, [{ look: mine }]);
    assert.throws(() => op(kept, { type: 'outfitSave', slot: 1, look: mine }), /no such outfit/);
    assert.throws(() => op(kept, { type: 'outfitSave', slot: 0, look: writeLook({ ...readLook(mine), top: 'tux' }) }), /not yours yet/);
    assert.throws(() => op(kept, { type: 'outfitSave', slot: 0, look: mine, hat: 'tophat' }), /not yours yet/);
    let more = kept;
    for (let n = T.clothes.outfits.free; n < T.clothes.outfits.most; n++) more = op(more, { type: 'outfitBuy' }).save;
    assert.equal(more.outfitSlots, T.clothes.outfits.most);
    assert.equal(more.coins, s.coins - (T.clothes.outfits.most - T.clothes.outfits.free) * T.clothes.outfits.price);
    assert.throws(() => op(more, { type: 'outfitBuy' }), /most there can be/);
    assert.throws(() => op(rich(T.clothes.outfits.price - 1), { type: 'outfitBuy' }), /1 more coins/);
    const tux = op(more, { type: 'clothesBuy', items: ['tux'] }).save;
    const four = op(tux, { type: 'outfitSave', slot: 3, look: profileOf(tux).look }).save;
    assert.deepEqual([four.outfits.length, four.outfits[1], four.outfits[3].look], [4, null, profileOf(tux).look]);
    // a save's outfits are checked: no more than its places, a broken one is an empty place
    const odd = migrate({ ...structuredClone(four), outfitSlots: 99, outfits: [{ look: 'nonsense' }, ...four.outfits.slice(1), { look: mine }, { look: mine }] });
    assert.deepEqual([odd.outfitSlots, odd.outfits.length, odd.outfits[0]], [T.clothes.outfits.most, T.clothes.outfits.most, null]);
});

test('a name is chosen once: then it is fixed, kept through a reload and a new game', () => {
    const s = newSave(7, NOW);
    assert.equal(s.profile, undefined);
    const named = op(s, { type: 'setProfile', name: '  Ana  B ' }).save;
    assert.deepEqual([named.profile.name, named.profile.fixed], ['Ana B', true]);
    assert.throws(() => op(named, { type: 'setProfile', name: 'Bo' }), /already chosen/);
    const look = op(named, { type: 'setProfile', look: writeLook(readLook(profileOf(named).look)) }).save;
    assert.equal(look.profile.fixed, true, 'a new look keeps the name fixed');
    assert.equal(migrate(JSON.parse(JSON.stringify(named))).profile.fixed, true);
});
