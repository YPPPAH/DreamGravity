// The winter event: the season by the date, gifts shared by everyone, the event's shop, things used up and
// boosts, the end of the event, and the save of version 14.
import test from 'node:test';
import assert from 'node:assert/strict';
import { T, RARITY } from '../js/data/tuning.js';
import { CARDS, CARD_IDS } from '../js/data/cards.js';
import { GIFT_SPOTS } from '../js/data/gift-spots.js';
import { seasonAt, seasonSpan } from '../js/game/season.js';
import { eventAt, giftAt, giftStanding, dealOf, priceOf, shopItem, stockLeft, weekOf, weekEnd, boostOn, boostShare, slotsOf } from '../js/game/event.js';
import { newSave, migrate, validate, SAVE_VERSION } from '../js/game/save.js';
import { applyOp, recipeState } from '../js/game/ops.js';
import { unitOf, maxLevelOf, levelOf, statKeys, totalXpFor } from '../js/game/cards.js';
import { playerXpFor, unlockLevel } from '../js/game/player.js';
import { farmXp } from '../js/game/stages.js';
import { play } from '../server/play.js';
import { memoryDb } from '../server/memory-db.js';

const DAY = 86400000;
const at = (y, m, d, h = 12) => Date.UTC(y, m - 1, d, h);
const WINTER = at(2026, 12, 10);
const SPRING = at(2027, 3, 1);
const ctxAt = (now) => ({ now, dateKey: new Date(now).toISOString().slice(0, 10) });
const op = (save, o, now = WINTER) => applyOp(save, o, ctxAt(now));

/** A save at `level` with a squad of three Starter creatures and some currency. */
function player(level = 12, flakes = 0) {
    let s = newSave(77, WINTER);
    s.player.xp = playerXpFor(level);
    s.packs.starter = 2;
    s = op(s, { type: 'openPack', pack: 'starter' }).save;
    s = op(s, { type: 'autoSquad' }).save;
    if (flakes) s.event = { id: 'winter-2026', flakes, bought: {} };
    return s;
}

test('the season comes from the date: winter from 23 November to 18 January, every year, the same for everyone (UTC)', () => {
    assert.deepEqual(T.seasons.winter, { from: [11, 23], to: [1, 18] });
    for (const y of [2026, 2027, 2031]) {
        assert.equal(seasonAt(Date.UTC(y, 10, 22, 23, 59, 59, 999)), 'normal', `${y}: the day before`);
        assert.equal(seasonAt(Date.UTC(y, 10, 23)), 'winter', `${y}: the first moment`);
        assert.equal(seasonAt(Date.UTC(y, 11, 31, 23)), 'winter');
        assert.equal(seasonAt(Date.UTC(y + 1, 0, 1)), 'winter', 'over the new year');
        assert.equal(seasonAt(Date.UTC(y + 1, 0, 18, 23, 59, 59, 999)), 'winter', `${y + 1}: the last moment`);
        assert.equal(seasonAt(Date.UTC(y + 1, 0, 19)), 'normal', `${y + 1}: the day after`);
        assert.equal(seasonAt(Date.UTC(y, 6, 1)), 'normal');
        // one winter, named by the year it began, from both sides of the new year
        const span = { id: `winter-${y}`, season: 'winter', start: Date.UTC(y, 10, 23), end: Date.UTC(y + 1, 0, 19) };
        assert.deepEqual(seasonSpan(Date.UTC(y, 11, 2)), span);
        assert.deepEqual(seasonSpan(Date.UTC(y + 1, 0, 10)), span);
    }
    assert.equal(seasonSpan(SPRING), null);
    assert.equal(eventAt(SPRING), null);
    assert.deepEqual([eventAt(WINTER).id, eventAt(WINTER).currency], ['winter-2026', 'Snowflakes']);
});

test('gifts: each slot\'s gift lies on a spot of its own share, the same for everybody, never twice in a row on one spot', () => {
    const ev = eventAt(WINTER);
    assert.deepEqual(Object.keys(GIFT_SPOTS), ['outpost', 'plaza', 'forest', 'lake', 'river', 'mountains']);
    assert.deepEqual(Object.keys(GIFT_SPOTS).map((scene) => slotsOf(ev, scene)), [3, 4, 8, 4, 4, 3]);
    for (const [scene, spots] of Object.entries(GIFT_SPOTS)) {
        const n = slotsOf(ev, scene);
        assert.ok(spots.length >= n * 4, `${scene}: room for every slot to move about (${spots.length} spots)`);
        for (const [x, y] of spots) assert.ok(Number.isInteger(x) && Number.isInteger(y), scene);
        const used = new Set();
        for (let slot = 0; slot < n; slot++) {
            let last = null;
            for (let gen = 0; gen < 40; gen++) {
                const g = giftAt(ev, scene, slot, gen);
                assert.deepEqual(g, giftAt(ev, scene, slot, gen), 'the same each time it is worked out');
                assert.ok(spots.some(([x, y]) => x === g.at[0] && y === g.at[1]), 'on one of the scene\'s spots');
                assert.ok(g.flakes >= 3 && g.flakes <= 7 && g.look >= 0 && g.look < 4);
                assert.notDeepEqual(g.at, last, 'a new gift lies somewhere else');
                last = g.at;
                used.add(`${slot}:${g.at}`);
            }
        }
        // two slots never share a spot: no two gifts lie on each other
        const bySpot = {};
        for (const k of used) { const [slot, spot] = k.split(':'); (bySpot[spot] ||= new Set()).add(slot); }
        assert.ok(Object.values(bySpot).every((slots) => slots.size === 1), scene);
    }
    assert.equal(giftAt(ev, 'plaza', 4, 0), null, 'the Plaza has slots 0 to 3');
    assert.equal(giftAt(ev, 'library', 0, 0), null);
    assert.equal(giftAt(ev, 'plaza', 0, -1), null);
    assert.equal(giftStanding(ev, 'plaza', 1, { gen: 2, back: WINTER + 1 }, WINTER), null, 'not back yet');
    assert.deepEqual(giftStanding(ev, 'plaza', 1, { gen: 2, back: WINTER }, WINTER), giftAt(ev, 'plaza', 1, 2));
    assert.deepEqual(giftStanding(ev, 'plaza', 1, undefined, WINTER), giftAt(ev, 'plaza', 1, 0));
});

test('a gift picked up: its snowflakes go to the player, only while an event is on, and only with the server\'s word', () => {
    const s = player();
    const g = giftAt(eventAt(WINTER), 'forest', 5, 3);
    assert.throws(() => op(s, { type: 'pickGift', scene: 'forest', slot: 5, gen: 3 }), /Someone got to it first/);
    const a = op(s, { type: 'pickGift', scene: 'forest', slot: 5, gen: 3, taken: true });
    assert.deepEqual(a.result, { flakes: g.flakes, total: g.flakes });
    assert.deepEqual(a.save.event, { id: 'winter-2026', flakes: g.flakes, bought: {}, week: weekOf(WINTER) });
    assert.throws(() => op(s, { type: 'pickGift', scene: 'forest', slot: 99, gen: 0, taken: true }), /no such gift/);
    assert.throws(() => op(s, { type: 'pickGift', scene: 'forest', slot: 5, gen: 3, taken: true }, SPRING), /no gifts now/);
});

test('the shop: prices in snowflakes, the day\'s deal at half, limits for one week, no level asked', () => {
    const ev = eventAt(WINTER);
    assert.deepEqual(ev.shop.map((x) => x.id), ['mutated', 'mutated_beginner', 'mutated_advanced', 'mutated_epic', 'starter', 'beginner', 'advanced', 'epic', 'materials', 'candy_cane', 'hat', 'compass', 'cocoa', 'fury', 'luck', 'study']);
    // the deal: one thing a day, the same for everyone, and over the winter many of them
    const days = Array.from({ length: 57 }, (_, i) => new Date(ev.start + i * DAY).toISOString().slice(0, 10));
    assert.equal(dealOf(ev, days[3]), dealOf(eventAt(WINTER + 5 * DAY), days[3]));
    assert.ok(new Set(days.map((d) => dealOf(ev, d))).size >= 8);
    const day = days[17];
    const deal = shopItem(ev, dealOf(ev, day));
    assert.equal(priceOf(ev, deal, day), Math.ceil(deal.price / 2));
    const other = ev.shop.find((x) => x.id !== deal.id);
    assert.equal(priceOf(ev, other, day), other.price);

    const NOW = Date.parse(`${day}T12:00:00Z`);
    let s = player(12, 2000);
    const buy = (item, extra = {}) => { const r = applyOp(s, { type: 'eventBuy', item, ...extra }, ctxAt(NOW)); s = r.save; return r.result; };
    const flakes = () => s.event.flakes;
    // a limited one: five Mutated Starter Packs, then no more this week
    for (let i = 0; i < 5; i++) {
        const before = flakes();
        assert.equal(buy('mutated').pack, 'mutated');
        assert.equal(before - flakes(), priceOf(ev, shopItem(ev, 'mutated'), day));
    }
    assert.equal(s.packs.mutated, 5);
    assert.equal(stockLeft(s, ev, shopItem(ev, 'mutated'), NOW), 0);
    assert.throws(() => buy('mutated'), /bought all you may of that this week/);
    // the next week (from Monday, midnight UTC) five more; and the next winter too
    const monday = weekEnd(NOW);
    assert.equal(new Date(monday).getUTCDay(), 1);
    assert.ok(monday > NOW && monday - NOW <= 7 * DAY);
    assert.equal(weekOf(monday - 1), weekOf(NOW));
    assert.notEqual(weekOf(monday), weekOf(NOW));
    assert.equal(stockLeft(s, ev, shopItem(ev, 'mutated'), monday - 1), 0);
    assert.equal(stockLeft(s, ev, shopItem(ev, 'mutated'), monday), 5);
    let next = applyOp(s, { type: 'eventBuy', item: 'mutated' }, ctxAt(monday)).save;
    assert.equal(next.packs.mutated, 6);
    assert.deepEqual([next.event.week, next.event.bought.mutated], [weekOf(monday), 1]);
    assert.equal(stockLeft(s, eventAt(at(2027, 12, 1)), shopItem(eventAt(at(2027, 12, 1)), 'mutated'), at(2027, 12, 1)), 5);
    // the Epic packs: the Mutated one once a week
    next = applyOp(next, { type: 'eventBuy', item: 'mutated_epic' }, ctxAt(monday)).save;
    next = applyOp(next, { type: 'eventBuy', item: 'epic' }, ctxAt(monday)).save;
    assert.deepEqual([next.packs.mutated_epic, next.packs.epic], [1, 1]);
    assert.throws(() => applyOp(next, { type: 'eventBuy', item: 'mutated_epic' }, ctxAt(monday + DAY)), /this week/);
    // an unlimited one, and packs the player's level has not opened in the coin shop: the event's sells them all the same
    for (let i = 0; i < 7; i++) buy('starter');
    assert.equal(stockLeft(s, ev, shopItem(ev, 'starter'), NOW), Infinity);
    let low = player(1, 900);
    for (const item of ['mutated_beginner', 'advanced', 'mutated_advanced']) low = applyOp(low, { type: 'eventBuy', item }, ctxAt(NOW)).save;
    assert.deepEqual([low.packs.mutated_beginner, low.packs.advanced, low.packs.mutated_advanced], [1, 1, 1]);
    // the Gift Compass, a relic: kept for good, one at most (next winter too), never used up
    let keep = player(12, 900);
    keep = applyOp(keep, { type: 'eventBuy', item: 'compass' }, ctxAt(NOW)).save;
    assert.equal(keep.items.compass, 1);
    assert.throws(() => applyOp(keep, { type: 'eventBuy', item: 'compass' }, ctxAt(at(2027, 12, 1))), /You have it already/);
    assert.throws(() => applyOp(keep, { type: 'useItem', item: 'compass' }, ctxAt(NOW)), /kept, not used up/);
    assert.equal(validate(structuredClone(keep)).items.compass, 1, 'a save keeps it');
    // not enough: nothing changes
    low = player(12, 10);
    assert.throws(() => applyOp(low, { type: 'eventBuy', item: 'hat' }, ctxAt(NOW)), /You need \d+ more snowflakes/);
    assert.throws(() => applyOp(low, { type: 'eventBuy', item: 'nothing' }, ctxAt(NOW)), /no such thing/);
    assert.throws(() => applyOp(low, { type: 'eventBuy', item: 'starter' }, ctxAt(SPRING)), /shop is closed/);
    // a Materials Pack goes to the chest; a Candy Cane (a material: a count) is held at once
    buy('materials');
    assert.equal(s.packs.materials, 1);
    const made = (item) => { const got = buy(item).cards[0]; assert.equal(got.uid, null, 'no number'); return got.id; };
    assert.equal(made('candy_cane'), 'candy_cane');
    assert.equal(s.stacks.candy_cane, 1);
    // the hat goes on at once; things to use go to the items
    buy('hat');
    assert.equal(s.hat, 'santa');
    buy('cocoa'); buy('cocoa'); buy('fury');
    assert.deepEqual(s.items, { cocoa: 2, fury: 1 });
    assert.deepEqual(s.event.bought, { mutated: 5, starter: 7, materials: 1, candy_cane: 1, hat: 1, cocoa: 2, fury: 1 });
    assert.throws(() => buy('hat'), /bought all|on already/);
});

test('the event\'s cards: rarity Event, an edition, a level limit of 40, from the shop and the Forge only', async () => {
    const ids = CARD_IDS.filter((id) => CARDS[id].rarity === 'event');
    assert.deepEqual(ids, ['candy_cane', 'frost_stag', 'ginger_golem', 'yule_boar', 'holly_robin', 'peppermint_blade', 'yule_blessing']);
    for (const id of ids) assert.equal(CARDS[id].edition, 'First Winter', id);
    const { existsSync } = await import('node:fs');
    const { editionIcon } = await import('../js/ui/card.js');
    for (const ed of new Set(CARD_IDS.map((id) => CARDS[id].edition).filter(Boolean))) {
        assert.ok(existsSync(new URL(`../assets/icon/${editionIcon(ed)}.png`, import.meta.url)), `${ed} has its rosette`);
    }
    assert.equal(CARD_IDS.filter((id) => CARDS[id].edition).length, 7, 'only the event\'s cards carry an edition');
    assert.equal(maxLevelOf({ id: 'frost_stag' }), 40);
    assert.equal(maxLevelOf({ id: 'candy_cane' }), 1, 'a material has no levels, of whatever rarity');
    assert.equal(RARITY.event.weight, 0, 'no pack and no expedition gives one');
    // the Forge: six recipes of Candy Canes, a creature of each element among them
    assert.deepEqual(['stag', 'golem', 'boar', 'robin', 'peppermint', 'yule'].map((r) => [T.recipes[r].makes, T.recipes[r].needs]),
        [['frost_stag', { candy_cane: 16 }], ['ginger_golem', { candy_cane: 8 }], ['yule_boar', { candy_cane: 12 }], ['holly_robin', { candy_cane: 10 }], ['peppermint_blade', { candy_cane: 6 }], ['yule_blessing', { candy_cane: 6 }]]);
    assert.deepEqual(['stag', 'golem', 'boar', 'robin'].map((r) => CARDS[T.recipes[r].makes].element).sort(), [...T.elements].sort());
    let s = player(unlockLevel('forge'), 25 * 58);
    for (let i = 0; i < 58; i++) s = applyOp(s, { type: 'eventBuy', item: 'candy_cane' }, ctxAt(at(2026, 12, 1))).save;
    assert.equal(recipeState(s, 'stag').ok, true);
    for (const [recipe, id] of [['stag', 'frost_stag'], ['golem', 'ginger_golem'], ['boar', 'yule_boar'], ['robin', 'holly_robin'], ['peppermint', 'peppermint_blade'], ['yule', 'yule_blessing']]) {
        const r = op(s, { type: 'craft', recipe });
        s = r.save;
        assert.equal(s.cards[r.result.cards[0].uid].id, id);
    }
    assert.equal(Object.values(s.cards).filter((c) => c.id === 'candy_cane').length, 0, '16 + 8 + 12 + 10 + 6 + 6 canes used up');
    // what the Peppermint Blade and the Yule Blessing give fits every creature
    const stag = Object.values(s.cards).find((c) => CARDS[c.id].kind === 'creature');
    const blade = Object.values(s.cards).find((c) => c.id === 'peppermint_blade');
    const bare = unitOf(stag);
    assert.ok(unitOf(stag, blade).dmg > bare.dmg && unitOf(stag, blade).maxHp > bare.maxHp);
    assert.ok(statKeys('yule_blessing').length === 1);
});

test('things used up: a boost runs 30 minutes (again: 30 more), Hot Cocoa gives a creature XP up to its limit', () => {
    let s = player(12);
    s.items = { fury: 2, cocoa: 1, study: 1 };
    assert.throws(() => op(s, { type: 'useItem', item: 'luck' }), /You have no Lucky Charm/);
    s = op(s, { type: 'useItem', item: 'fury' }).save;
    assert.deepEqual(s.boosts.fury, { from: WINTER, until: WINTER + T.items.fury.ms });
    s = op(s, { type: 'useItem', item: 'fury' }, WINTER + 10 * 60000).save;
    assert.deepEqual(s.boosts.fury, { from: WINTER, until: WINTER + 2 * T.items.fury.ms }, 'used again: it runs on longer');
    assert.equal(s.items.fury, undefined);
    assert.equal(boostOn(s, 'fury', WINTER + 59 * 60000), true);
    assert.equal(boostOn(s, 'fury', WINTER + 60 * 60000), false);
    assert.equal(boostShare(s, 'fury', WINTER - 60 * 60000, WINTER + 60 * 60000), 0.5);
    // Hot Cocoa
    const uid = s.squad[0].c;
    assert.throws(() => op(s, { type: 'useItem', item: 'cocoa', uid: 'nobody#1' }), /Pick one of your creatures/);
    const r = op(s, { type: 'useItem', item: 'cocoa', uid });
    assert.equal(r.result.gain, totalXpFor(r.result.before + T.items.cocoa.levels) - totalXpFor(r.result.before));
    assert.equal(r.result.level, r.result.before + 2, "two whole levels up");
    assert.equal(r.save.cards[uid].xp, s.cards[uid].xp + r.result.gain);
    const full = structuredClone(s);
    full.cards[uid].xp = 1e12;
    assert.throws(() => op(validate(full), { type: 'useItem', item: 'cocoa', uid }), /highest level/);
});

test('boosts count in fights: Fury hits harder, the Lucky Charm doubles coins, the Study Lamp doubles XP', () => {
    let s = player(12);
    s.progress.cleared = 3;
    s.boosts = { fury: { from: WINTER, until: WINTER + 1000 } };
    const plain = op({ ...s, boosts: {} }, { type: 'startBattle', mode: 'trail', stage: 1 }).save.battle.sides[0];
    const fury = op(s, { type: 'startBattle', mode: 'trail', stage: 1 }).save.battle.sides[0];
    plain.forEach((u, i) => assert.equal(fury[i].dmg, Math.round(u.dmg * (100 + T.items.fury.dmgPct) / 100)));
    const after = op(s, { type: 'startBattle', mode: 'trail', stage: 1 }, WINTER + 1000).save.battle.sides[0];
    assert.deepEqual(after.map((u) => u.dmg), plain.map((u) => u.dmg), 'and not once it is over');
    // the Farm: an hour of it, with each boost on for all of it
    s.farm = { ...s.farm, on: true, stage: 3 };
    s.clock = { lastSeen: WINTER };
    const hour = (boosts) => applyOp({ ...s, boosts }, { type: 'tick', wall: WINTER + 3600000, visible: true, exact: true }, ctxAt(WINTER + 3600000)).result;
    const base = hour({});
    const all = { from: WINTER - 1, until: WINTER + 2 * 3600000 };
    const lucky = hour({ luck: all });
    const study = hour({ study: all });
    assert.ok(base.wins > 0);
    assert.ok(Math.abs(lucky.coins - 2 * base.coins) <= 1, `coins ${base.coins} -> ${lucky.coins}`);
    assert.equal(study.xp, 2 * base.xp);
    assert.equal(study.player.xp, 2 * base.player.xp);
    const half = hour({ luck: { from: WINTER - 1, until: WINTER + 1800000 } });
    assert.ok(Math.abs(half.coins - 1.5 * base.coins) <= 1, 'for the share of the time it ran');
});

test('the end of the event: what is left of the currency becomes coins, once, with a letter', () => {
    const s = player(12, 40);
    s.clock = { lastSeen: at(2027, 1, 18, 20) };
    const coins = s.coins;
    const inside = applyOp(s, { type: 'tick', wall: at(2027, 1, 18, 23), visible: true }, ctxAt(at(2027, 1, 18, 23)));
    assert.equal(inside.result.ended, null, 'still winter');
    const t = at(2027, 1, 19, 1);
    const end = applyOp(s, { type: 'tick', wall: t, visible: true }, ctxAt(t));
    assert.deepEqual(end.result.ended, { event: 'winter-2026', flakes: 40, coins: 40 * T.event.winter.coinsPer });
    assert.equal(end.save.coins, coins, 'the coins wait in the letter');
    assert.equal(end.save.event, null);
    assert.deepEqual(end.save.letters, [{ at: t, kind: 'eventEnd', event: 'winter-2026', flakes: 40, coins: 120, read: false, held: true }]);
    const again = applyOp(end.save, { type: 'tick', wall: t + 1000, visible: true }, ctxAt(t + 1000));
    assert.equal(again.result.ended, null);
    assert.equal(again.save.coins, end.save.coins);
    assert.deepEqual(applyOp(end.save, { type: 'readLetters' }, ctxAt(t)).save.letters[0].read, true);
    // claimed in the mailbox: the coins, once
    const got = applyOp(end.save, { type: 'claimLetter', at: t, kind: 'eventEnd' }, ctxAt(t));
    assert.deepEqual([got.save.coins, got.result.coins, got.save.letters[0].held, got.save.letters[0].claimed], [coins + 120, 120, false, true]);
    assert.throws(() => applyOp(got.save, { type: 'claimLetter', at: t, kind: 'eventEnd' }, ctxAt(t)), /nothing to claim/);
    // the mailbox shut: the claimed letter goes, and nothing pays it again
    const shut = applyOp(got.save, { type: 'dropClaimed' }, ctxAt(t));
    assert.deepEqual([shut.result.n, shut.save.letters.length, shut.save.coins], [1, 0, coins + 120]);
    const later = applyOp(shut.save, { type: 'tick', wall: t + 5000, visible: true }, ctxAt(t + 5000));
    assert.deepEqual([later.save.letters.length, later.save.coins], [0, coins + 120]);
    // a save that comes back only next winter: the old winter is settled before the new one starts
    const late = applyOp(s, { type: 'pickGift', scene: 'plaza', slot: 0, gen: 0, taken: true }, ctxAt(at(2027, 12, 1)));
    assert.equal(late.save.letters.filter((l) => l.kind === 'eventEnd' && l.held && l.coins === 120).length, 1);
    assert.equal(late.save.event.id, 'winter-2027');
    assert.equal(late.save.event.flakes, late.result.flakes);
});

test('a version 13 save becomes version 14: no event yet, nothing to use, no hat; a broken one is cleaned', () => {
    const old = player();
    for (const key of ['event', 'items', 'boosts', 'hat', 'letters', 'seen']) delete old[key];
    delete old.counters.buy;
    old.v = 13;
    const s = migrate(old);
    assert.deepEqual([s.v, s.event, s.items, s.boosts, s.hat, s.letters, s.counters.buy], [SAVE_VERSION, null, {}, {}, null, [], 0]);
    const odd = player(12, 5);
    odd.event.bought = { mutated: 2, nothing: 4, starter: -1 };
    odd.items = { fury: 2, cocoa: 0, wand: 3 };
    odd.boosts = { fury: { from: 5, until: 3 }, luck: { from: 1, until: 9, x: 1 }, cocoa: { from: 1, until: 2 } };
    odd.hat = 'tophat';                 // (a hat that is not theirs)
    validate(odd);
    assert.deepEqual([odd.event.bought, odd.items, odd.boosts, odd.hat], [{ mutated: 2 }, { fury: 2 }, { luck: { from: 1, until: 9 } }, null]);
    odd.event = { id: 'summer-2026', flakes: 3 };
    assert.equal(validate(odd).event, null, 'an event the game does not know');
});

test('"Junk" is called Material everywhere it is shown', async () => {
    const { readFileSync, readdirSync } = await import('node:fs');
    assert.equal(RARITY.junk.name, 'Material');
    const files = ['js/ui', 'js/ui/screens', 'js/data'].flatMap((dir) => readdirSync(new URL(`../${dir}/`, import.meta.url)).filter((f) => f.endsWith('.js')).map((f) => `${dir}/${f}`));
    for (const f of [...files, 'README.md']) {
        const text = readFileSync(new URL(`../${f}`, import.meta.url), 'utf8')
            .split('\n').filter((line) => !/^\s*(\/\/|\*|\/\*)/.test(line)).join('\n');           // (comments may still say what the id means)
        assert.ok(!/['"`>][^'"`<]*\bJunk\b/.test(text), `${f} shows "Junk"`);
    }
});

test('the server: a gift goes to the first who asks, and another lies in that slot 10 minutes later', async () => {
    let value = null;
    const store = { get: () => value, set: (v) => { value = structuredClone(v); } };
    const db = memoryDb(store);
    let seeds = 900;
    const send = (user, ops, now = WINTER) => play({ user, ops, db, now, seed: () => seeds++ });
    const look = async (now = WINTER) => (await send('ana', [{ type: 'giftLook' }], now)).body.results[0].result;
    const first = await look();
    assert.equal(first.event, 'winter-2026');
    assert.deepEqual(Object.keys(first.gifts.plaza), ['0', '1', '2', '3']);
    assert.deepEqual(first.gifts.plaza[2], { gen: 0, back: 0 });
    const g = giftAt(eventAt(WINTER), 'plaza', 2, 0);
    const a = await send('ana', [{ type: 'pickGift', scene: 'plaza', slot: 2, gen: 0 }]);
    assert.deepEqual(a.body.results[0].result, { flakes: g.flakes, total: g.flakes });
    const b = await send('ben', [{ type: 'pickGift', scene: 'plaza', slot: 2, gen: 0 }]);
    assert.equal(b.body.results[0].error, 'Someone got to it first.');
    assert.equal(b.body.save.event, null, 'and nothing happened to his game');
    const R = T.event.winter.gifts.respawnMs;
    assert.equal(R, 10 * 60000);
    assert.deepEqual((await look()).gifts.plaza[2], { gen: 1, back: WINTER + R });
    assert.equal((await send('ben', [{ type: 'pickGift', scene: 'plaza', slot: 2, gen: 1 }], WINTER + R - 1)).body.results[0].error, 'Someone got to it first.');
    const late = await send('ben', [{ type: 'pickGift', scene: 'plaza', slot: 2, gen: 1 }], WINTER + R);
    assert.ok(!late.body.results[0].error, late.body.results[0].error);
    // what the browser sends besides the slot is not listened to; a gift that is not there is refused
    const cheat = await send('cid', [{ type: 'pickGift', scene: 'plaza', slot: 3, gen: 0, taken: true }]);
    assert.ok(!cheat.body.results[0].error);
    assert.equal((await send('cid', [{ type: 'pickGift', scene: 'plaza', slot: 3, gen: 0, taken: true }])).body.results[0].error, 'Someone got to it first.');
    assert.match((await send('cid', [{ type: 'pickGift', scene: 'plaza', slot: 9, gen: 0 }])).body.results[0].error, /no such gift/);
    // out of winter: no gifts, and a refused pick takes nothing from anybody
    assert.deepEqual(await look(SPRING), { now: SPRING, event: null, gifts: {} });
    assert.match((await send('cid', [{ type: 'pickGift', scene: 'plaza', slot: 0, gen: 0 }], SPRING)).body.results[0].error, /no gifts now/);
    // the shop through the server: a bought Candy Cane (a material) goes onto its count, with no number
    const v = structuredClone(value);
    v.saves.ana.data.event = { id: 'winter-2026', flakes: 700, bought: {} };
    store.set(v);
    const stag = await send('ana', [{ type: 'eventBuy', item: 'candy_cane' }, { type: 'useItem', item: 'cocoa' }]);
    assert.ok(!stag.body.results[0].error, stag.body.results[0].error);
    assert.deepEqual(stag.body.results[0].result.cards[0], { uid: null, id: 'candy_cane', isNew: true });
    assert.equal(stag.body.save.stacks.candy_cane, 1);
    assert.equal(Object.values(stag.body.save.cards).filter((c) => c.id === 'candy_cane').length, 0);
    assert.match(stag.body.results[1].error, /You have no Hot Cocoa/);
    assert.equal(levelOf(0), 1);
});

test('letters: one holding a prize is never dropped for newer ones; a letter of no prize cannot be claimed', async () => {
    const { keepLetters } = await import('../js/game/save.js');
    const old = { at: 1, kind: 'boardWon', board: 'most', packs: { beginner: 1 }, coins: 10, read: true, held: true };
    const many = [old, ...Array.from({ length: 40 }, (_, i) => ({ at: 2 + i, kind: 'bossWon', read: true, held: false }))];
    const kept = keepLetters(many);
    assert.equal(kept.length, T.letters.keep);
    assert.equal(kept[0], old, 'the unclaimed prize stays');
    assert.equal(kept.at(-1).at, 41, 'the newest stay');
    const s = player(12, 0);
    s.letters = [{ at: 5, kind: 'bossWon', read: true, coins: 99 }];
    assert.equal(validate(structuredClone(s)).letters[0].held, false);
    assert.throws(() => applyOp(s, { type: 'claimLetter', at: 5, kind: 'bossWon' }, ctxAt(at(2026, 12, 8))), /holds nothing/);
    // a held letter of an unknown pack pays only what is real
    s.letters = [{ at: 6, kind: 'boardWon', read: false, held: true, packs: { nope: 3, beginner: 2 }, coins: 1000 }];
    const r = applyOp(s, { type: 'claimLetter' }, ctxAt(at(2026, 12, 8)));
    assert.deepEqual([r.result.coins, r.result.packs], [1000, { beginner: 2 }]);
});
