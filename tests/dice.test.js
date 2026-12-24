// The server's dice (DICE in server/play.js, diceSeed in js/game/ops.js): the page is sent the whole save, seed
// included, so a roll worked out from the seed and a counter could be known before the move. Crafts, shop buys at the
// event and the night market, merchant trades (the mystery pack, what is minted) and expedition loot are thrown with
// the server's luck, as packs, upgrades, the grindstone and the furnace already were (bug hunt 4, balance item 3).
import test from 'node:test';
import assert from 'node:assert/strict';
import { T } from '../js/data/tuning.js';
import { CARDS } from '../js/data/cards.js';
import { applyOp } from '../js/game/ops.js';
import { newSave } from '../js/game/save.js';
import { mint, uidOf } from '../js/game/cards.js';
import { makeRng, hashSeed } from '../js/game/rng.js';
import { playerXpFor, unlockLevel } from '../js/game/player.js';
import { marketOffers, nightKey } from '../js/game/night.js';
import { eventAt } from '../js/game/event.js';
import { visitOf, offersOf, mysteryPack, cardGot } from '../js/game/merchant.js';
import { expeditionLoot, returnsAt, luckOf } from '../js/game/expeditions.js';
import { play, DICE } from '../server/play.js';
import { memoryDb } from '../server/memory-db.js';

const ctxAt = (now) => ({ now, dateKey: new Date(now).toISOString().slice(0, 10) });
const LUCKS = [0.11, 0.37, 0.52, 0.78, 0.93];
const qOf = (out) => out.result.cards.map((c) => JSON.stringify([out.save.cards[c.uid]?.id ?? c.id, out.save.cards[c.uid]?.q])).join();
/** A save of `level`, with coins. */
function player(level, now, seed = 5) {
    const s = newSave(seed, now);
    s.player.xp = playerXpFor(level);
    s.coins = 1_000_000;
    return s;
}
/** Played without server luck: what the save's seed says (the old way, and what a page could work out); then with each
 *  of LUCKS. Each must still go through. @returns { plain, lucky: [] } of `pick(out)` */
function rolls(s, op, ctx, pick) {
    const plain = pick(applyOp(s, op, ctx));
    const lucky = LUCKS.map((x) => pick(applyOp(s, { ...op, luck: [x] }, ctx)));
    return { plain, lucky };
}
function differs({ plain, lucky }, predicted, what) {
    assert.equal(plain, predicted, `${what}: without the server's luck the save's seed tells it (the prediction is right)`);
    assert.ok(lucky.filter((x) => x !== predicted).length >= LUCKS.length - 1, `${what}: with the server's luck the prediction no longer holds`);
    assert.ok(new Set(lucky).size > 1, `${what}: and the server's luck decides it`);
}

test('the server throws the dice of crafts, shop buys, merchant trades and expedition loot', () => {
    for (const type of ['openPack', 'upgrade', 'smithReroll', 'smithSmelt', 'craft', 'eventBuy', 'nightBuy', 'merchantTrade', 'claimExpedition']) assert.ok(DICE.includes(type), type);
});

test('the Forge: the card a craft makes is not known from the save\'s seed', () => {
    const now = Date.UTC(2027, 2, 1);
    const s = player(Math.max(unlockLevel('forge'), 12), now);
    for (const id of Object.keys(T.recipes.totem.needs)) s.stacks[id] = 1;
    s.counters.craft = 3;
    const predicted = JSON.stringify(['elemental_totem', mint('elemental_totem', makeRng(hashSeed(s.seed, 'craft', 3)), 1, now).q]);
    differs(rolls(s, { type: 'craft', recipe: 'totem', serials: [1] }, ctxAt(now), qOf), predicted, 'craft');
});

test('the night market: the card bought is not known from the save\'s seed', () => {
    let night = null, offer = null;
    for (let d = 1; d <= 28 && !offer; d++) {
        night = Date.UTC(2026, 11, d, 22);
        offer = marketOffers(nightKey(night)).find((o) => o.kind === 'card' && CARDS[o.card].kind === 'creature');
    }
    assert.ok(offer, 'a night with a creature for sale');
    const s = player(30, night);
    const card = mint(offer.card, makeRng(hashSeed(s.seed, 'night-buy', 0)), 1, night);
    const predicted = JSON.stringify([offer.card, card.q]);
    differs(rolls(s, { type: 'nightBuy', item: offer.id, serials: [1] }, ctxAt(night), qOf), predicted, 'nightBuy');
});

test('the event shop: a card bought is not known from the save\'s seed', () => {
    const now = Date.UTC(2026, 11, 10, 12);
    const ev = eventAt(now);
    assert.ok(ev, 'the winter event is on');
    // (the shop sells only Candy Canes as cards today, which roll nothing: a creature on sale for this test)
    const shop = T.event[ev.season ?? 'winter'].shop;
    shop.push({ id: '__dice', kind: 'card', card: 'ember_fox', price: 1 });
    try {
        const s = player(30, now);
        s.event = { ...(s.event || {}), id: ev.id, flakes: 100, bought: {} };
        const predicted = JSON.stringify(['ember_fox', mint('ember_fox', makeRng(hashSeed(s.seed, 'event-buy', 0)), 1, now).q]);
        differs(rolls(s, { type: 'eventBuy', item: '__dice', serials: [1] }, ctxAt(now), qOf), predicted, 'eventBuy');
    } finally { shop.splice(shop.findIndex((x) => x.id === '__dice'), 1); }
});

test('the merchant: the mystery pack and a traded material are not known from the save\'s seed', () => {
    const M = T.merchants;
    const s0 = player(30, Date.UTC(2027, 2, 1));
    let v = null, mystery = null;
    for (let n = Math.floor(Date.UTC(2027, 2, 1) / M.everyMs); !mystery; n++) {
        v = visitOf(n);
        if (v?.scene === 'plaza') mystery = offersOf(v, s0.seed).find((o) => o.get.mystery) || null;
    }
    const ctx = ctxAt(v.start + 1000);
    const s = structuredClone(s0);
    s.counters.merchant = 4;
    const packOf = (out) => out.result.pack;
    // a page could skip trades until an Epic Pack was next; now the server picks it
    const plain = packOf(applyOp(s, { type: 'merchantTrade', visit: v.id, offer: mystery.id }, ctx));
    assert.equal(plain, mysteryPack(s.seed, 4), 'without the server\'s luck the save\'s seed tells it');
    const lucky = Array.from({ length: 40 }, (_, i) => packOf(applyOp(s, { type: 'merchantTrade', visit: v.id, offer: mystery.id, luck: [(i + 0.5) / 40] }, ctx)));
    assert.ok(new Set(lucky).size > 1, `the server's luck decides it (${[...new Set(lucky)]})`);
    assert.ok(lucky.filter((p) => p !== plain).length > 10, 'and the seed no longer tells it');
    // a material of a tier ('mat'): drawn from the move's seed
    const offer = { get: { mat: 'rare' } };
    const mats = new Set(LUCKS.map((x, i) => cardGot(s, offer, 0, hashSeed(s.seed, 'dice', i * 1e8))));
    assert.ok(mats.size > 1, `the material comes from the seed it is given (${[...mats]})`);
    assert.equal(cardGot(s, offer, 0), cardGot(s, offer, 0, s.seed), 'the save\'s seed when none is given');
});

test('expeditions: the loot is thrown when it is claimed, not known from the save\'s seed when they set out', () => {
    const now = Date.UTC(2027, 2, 1);
    let s = player(30, now);
    const fox = mint('ember_fox', makeRng(1), 900, now);
    s.cards[uidOf(fox)] = fox;
    s = applyOp(s, { type: 'startExpedition', tier: T.expedition.tiers.at(-1).id, cards: [uidOf(fox)] }, ctxAt(now)).save;
    const e = s.expeditions[0];
    const back = returnsAt(e) + 1000;
    const predicted = expeditionLoot({ seed: s.seed, no: e.no, tier: e.tier, elements: ['fire'], luck: [luckOf(s.cards[uidOf(fox)])], serials: {}, now: back })
        .cards.map((c) => JSON.stringify([c.id, c.q])).join();
    const pick = (out) => out.result.cards.map((c) => { const card = out.save.cards[c.uid]; return JSON.stringify([card.id, card.q]); }).join();
    differs(rolls(s, { type: 'claimExpedition', no: e.no, serials: [1, 2, 3] }, ctxAt(back), pick), predicted, 'claimExpedition');
});

test('through the server: two requests with the same save and other server luck make other crafts', async () => {
    const got = new Set();
    for (const seed of [11, 12, 13, 14]) {
        let value = null;
        const db = memoryDb({ get: () => value, set: (v) => { value = structuredClone(v); } });
        const now = 1_800_000_000_000;
        await play({ user: 'eve', ops: [], db, now, seed: () => 5 });           // (the same save each time: seed 5)
        const v = structuredClone(value);
        const sv = v.saves.eve.data;
        sv.player = { ...sv.player, xp: playerXpFor(Math.max(unlockLevel('forge'), 12)) };
        sv.coins = 10_000;
        sv.stacks = { ...sv.stacks, ...Object.fromEntries(Object.keys(T.recipes.totem.needs).map((id) => [id, 1])) };
        value = v;
        let n = seed;
        const r = await play({ user: 'eve', ops: [{ type: 'craft', recipe: 'totem' }], db, now: now + 1000, seed: () => n++ });
        assert.ok(r.body.results[0].result, r.body.results[0].error);
        const c = r.body.results[0].result.cards[0];
        got.add(JSON.stringify(r.body.save.cards[c.uid].q));
        assert.equal(r.body.save.coins, 10_000 - T.recipes.totem.coins, 'the totem\'s coins are paid');
    }
    assert.ok(got.size > 1, 'the craft is not known from the save');
});
