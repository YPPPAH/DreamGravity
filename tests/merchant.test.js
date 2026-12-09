// The travelling merchants (js/game/merchant.js): when and where they come, what they bring, and trading.
import test from 'node:test';
import assert from 'node:assert/strict';
import { T } from '../js/data/tuning.js';
import { CARDS } from '../js/data/cards.js';
import { MERCHANT_SPOTS } from '../js/data/merchant-spots.js';
import { visitOf, offersOf, poolOf, packCoins, mysteryPack, merchantAt, nextMerchant, tradesLeft, cardsToGive, MATS_OF, MERCHANT_KINDS } from '../js/game/merchant.js';
import { newSave, migrate, validate } from '../js/game/save.js';
import { applyOp } from '../js/game/ops.js';
import { openPack } from '../js/game/packs.js';
import { playerXpFor } from '../js/game/player.js';
import { mint } from '../js/game/cards.js';
import { makeRng } from '../js/game/rng.js';

const M = T.merchants;
const ctxAt = (now) => ({ now, dateKey: new Date(now).toISOString().slice(0, 10) });
const BASE = Date.UTC(2027, 2, 1);

/** The first visit of a kind (and, if given, in a scene) from BASE on. */
function findVisit(kind, scene = null) {
    for (let n = Math.floor(BASE / M.everyMs); ; n++) {
        const v = visitOf(n);
        if (v && v.kind === kind && (!scene || v.scene === scene)) return v;
    }
}

/** A save with cards of these ids added. */
function withCards(save, ids) {
    const s = structuredClone(save);
    const rng = makeRng(7);
    let n = 1000;
    for (const id of ids) {
        const c = mint(id, rng, n++, BASE);
        s.cards[`${id}#${c.n}`] = c;
    }
    return s;
}

test('a visit comes from its window\'s number alone: who, where, when, what', () => {
    let visits = 0;
    const kinds = new Set();
    for (let n = 400000; n < 401000; n++) {
        const v = visitOf(n);
        assert.deepEqual(v, visitOf(n), 'the same every time');
        if (!v) continue;
        visits++;
        kinds.add(v.kind);
        assert.ok(MERCHANT_KINDS.includes(v.kind));
        assert.ok(Object.keys(M.scenes).includes(v.scene));
        assert.deepEqual(v.at, MERCHANT_SPOTS[v.scene][0], 'it stands at the map\'s merchant spot');
        assert.ok(v.start >= n * M.everyMs && v.start < n * M.everyMs + M.arriveMs);
        assert.equal(v.end - v.start, M.stayMs);
        const offers = offersOf(v, 42);
        assert.equal(offers.length, M.kinds[v.kind].offers);
        assert.equal(new Set(offers.map((o) => o.id)).size, offers.length, 'no offer twice');
        assert.deepEqual(offersOf(v, 42), offers, 'the same for the same player');
    }
    assert.ok(visits > 500 && visits < 700, `about ${M.chance * 100}% of windows have a merchant (${visits} of 1000)`);
    assert.equal(kinds.size, MERCHANT_KINDS.length, 'every merchant comes');
});

test('every map a merchant comes to has one spot; players get other offers of the same visit', () => {
    for (const scene of Object.keys(M.scenes)) assert.equal(MERCHANT_SPOTS[scene]?.length, 1, scene);
    let differ = 0;
    for (let n = 400000; n < 400200; n++) {
        const v = visitOf(n);
        if (v && JSON.stringify(offersOf(v, 1).map((o) => o.id)) !== JSON.stringify(offersOf(v, 2).map((o) => o.id))) differ++;
    }
    assert.ok(differ > 50, `two players mostly get other offers (${differ})`);
});

test('the merchant here now: from its start to its end (and a grace after), and the next to come', () => {
    const v = findVisit('peddler');
    assert.equal(merchantAt(v.start)?.id, v.id);
    assert.equal(merchantAt(v.end - 1)?.id, v.id);
    assert.equal(merchantAt(v.start - 1)?.id === v.id, false);
    assert.equal(merchantAt(v.end)?.id === v.id, false);
    assert.equal(merchantAt(v.end + 1000, M.graceMs)?.id, v.id);
    assert.equal(nextMerchant(v.start - 1)?.id, v.id);
});

test('the trades are made from what the game has: every one gives something there is and asks something that can be had', () => {
    for (const kind of MERCHANT_KINDS) {
        const pool = poolOf(kind);
        assert.ok(pool.length >= M.kinds[kind].offers, `${kind} has enough trades (${pool.length})`);
        assert.equal(new Set(pool.map((o) => o.id)).size, pool.length, `${kind}: each trade's id once`);
        for (const o of pool) {
            const g = o.get;
            assert.ok((g.pack && T.packs[g.pack]) || (g.item && T.items[g.item]) || (g.card && CARDS[g.card]) || g.coins > 0 || (g.mat && MATS_OF[g.mat].length)
                || (g.bait && T.fishing.bait[g.bait[0]]) || g.mystery, `${kind}: ${JSON.stringify(g)}`);
            assert.ok(o.give.coins > 0 || o.give.fish || o.give.mat || o.give.packs, `${kind} asks something`);
            assert.ok(Number.isInteger(o.limit) && o.limit > 0);
        }
    }
    const ids = (kind) => poolOf(kind).map((o) => o.id);
    // every pack is sold (each with a price), and swapped three for one of its next tier
    for (const [id, p] of Object.entries(T.packs)) {
        assert.ok(ids('peddler').includes(`buy:${id}`), `the Peddler sells the ${p.name}`);
        if (p.up) assert.deepEqual(poolOf('peddler').find((o) => o.id === `swap:${id}`)?.give.packs, [id, 3], `3 ${p.name}s for one ${T.packs[p.up].name}`);
    }
    assert.equal(packCoins('mutated'), T.packs.starter.price * M.peddler.mutatedTimes);
    // every bait mastery opens, every boost, every tier of found materials but the last
    for (const [id, b] of Object.entries(T.fishing.bait)) if (b.mastery) assert.ok(ids('fishmonger').includes(`bait:${id}`));
    for (const [id, d] of Object.entries(T.items)) if (d.ms && !d.relic) assert.ok(ids('curio').includes(`boost:${id}`));
    assert.deepEqual(ids('collector').filter((id) => id.startsWith('up:')), ['up:junk', 'up:uncommon', 'up:rare']);
    // a mystery pack is any pack, the same for the same save and trade
    const seen = new Set(Array.from({ length: 400 }, (_, i) => mysteryPack(9, i)));
    assert.ok(seen.size >= 6 && [...seen].every((id) => T.packs[id]), [...seen].join());
    assert.equal(mysteryPack(9, 3), mysteryPack(9, 3));
});

test('the Advanced Materials Pack holds found materials of every tier too; the Materials Pack none', () => {
    const tiers = new Set(), found = new Set();
    for (let i = 0; i < 300; i++) {
        for (const c of openPack('materials_advanced', { seed: 3, packNo: i, serials: {}, now: 1 }).cards) {
            tiers.add(CARDS[c.id].rarity);
            if (CARDS[c.id].source) found.add(c.id);
        }
        for (const c of openPack('materials', { seed: 3, packNo: i, serials: {}, now: 1 }).cards) assert.ok(!CARDS[c.id].wild, c.id);
    }
    assert.deepEqual([...tiers].sort(), ['epic', 'junk', 'rare', 'uncommon']);
    assert.ok(found.size > 30, `many found materials (${found.size})`);
});

test('trading: coins for a pack, fish for a pack, found materials for a rarer one; limits; leaving', () => {
    const peddler = findVisit('peddler', 'plaza');
    const ctx = ctxAt(peddler.start + 1000);
    let s = newSave(1, BASE);
    s.coins = 100000;
    for (const id of Object.keys(T.packs)) s.packs[id] = 20;
    for (const o of offersOf(peddler, s.seed)) {
        const packs = Object.values(s.packs).reduce((a, b) => a + b, 0);
        for (let k = 0; k < o.limit; k++) s = applyOp(s, { type: 'merchantTrade', visit: peddler.id, offer: o.id }, ctx).save;
        assert.equal(Object.values(s.packs).reduce((a, b) => a + b, 0), packs + o.limit * (1 - (o.give.packs?.[1] || 0)), `${o.id}: packs in and out`);
        assert.throws(() => applyOp(s, { type: 'merchantTrade', visit: peddler.id, offer: o.id }, ctx), /taken all you may/);
        assert.equal(tradesLeft(s, peddler, o), 0);
    }
    assert.throws(() => applyOp(s, { type: 'merchantTrade', visit: peddler.id, offer: offersOf(peddler, s.seed)[0].id }, ctxAt(peddler.end + M.graceMs + 1)), /moved on/);
    assert.throws(() => applyOp(s, { type: 'merchantTrade', visit: peddler.id + 1, offer: 0 }, ctx), /moved on/);

    // found materials, traded up: the commonest designs go first, and the last of a design stays while it can
    const coll = findVisit('collector', 'plaza');
    const up = offersOf(coll, 2).find((o) => o.give.mat);
    if (up) {
        const [tier, n] = up.give.mat;
        const [a, b] = MATS_OF[tier];
        let t = withCards(newSave(2, BASE), [...Array(n).fill(a), b]);
        t.coins = 100000;
        const picked = cardsToGive(t, up);
        assert.equal(picked.length, n);
        assert.ok(picked.every((uid) => t.cards[uid].id === a), 'the lone one of a design is kept');
        const r = applyOp(t, { type: 'merchantTrade', visit: coll.id, offer: up.id }, ctxAt(coll.start + 1000));
        t = r.save;
        assert.ok(Object.values(t.cards).some((c) => c.id === b), 'the last of a design stayed');
        if (up.get.mat) {
            assert.equal(r.result.cards.length, 1);
            assert.equal(CARDS[t.cards[r.result.cards[0].uid].id].rarity, up.get.mat);
        }
        const poor = withCards(newSave(2, BASE), Array(n - 1).fill(a));
        assert.throws(() => applyOp(poor, { type: 'merchantTrade', visit: coll.id, offer: up.id }, ctxAt(coll.start + 1000)), /not have enough/);
    }

    // a merchant in the Forest or at the Lake cannot be traded with before the player's level opens it
    const far = findVisit('fishmonger', 'lake');
    const fish = offersOf(far, 4).find((o) => o.give.fish && !o.give.coins);
    let f = withCards(newSave(4, BASE), Array(fish.give.fish[1]).fill(Object.keys(CARDS).find((id) => CARDS[id].kind === 'fish' && CARDS[id].rarity === fish.give.fish[0])));
    assert.throws(() => applyOp(f, { type: 'merchantTrade', visit: far.id, offer: fish.id }, ctxAt(far.start + 1000)), /opens at level/);
    f.player.xp = playerXpFor(40);
    f = applyOp(f, { type: 'merchantTrade', visit: far.id, offer: fish.id }, ctxAt(far.start + 1000)).save;
    assert.equal(Object.values(f.cards).filter((c) => CARDS[c.id].kind === 'fish').length, 0, 'the fish were given');
});

test('the save keeps the visit last traded with; an older save traded with none', () => {
    const s = newSave(5, BASE);
    assert.equal(s.merchant, null);
    const ok = validate({ ...structuredClone(s), merchant: { visit: 12, bought: { 'buy:advanced': 2, 'up:rare': 1, 'X!': 4, mystery: -1 } } });
    assert.deepEqual(ok.merchant, { visit: 12, bought: { 'buy:advanced': 2, 'up:rare': 1 } });
    const old = migrate({ ...structuredClone(s), v: 18, merchant: undefined });
    assert.equal(old.merchant, null);
    assert.equal(old.counters.merchant, 0);
});
