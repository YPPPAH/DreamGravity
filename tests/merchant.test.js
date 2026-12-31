// The travelling merchants (js/game/merchant.js): when and where they come, what they bring, and trading.
import test from 'node:test';
import assert from 'node:assert/strict';
import { T } from '../js/data/tuning.js';
import { CARDS } from '../js/data/cards.js';
import { MERCHANT_SPOTS } from '../js/data/merchant-spots.js';
import { visitOf, offersOf, poolOf, packCoins, mysteryPack, merchantAt, nextMerchant, tradesLeft, cardsToGive, autoPick, MATS_OF, MERCHANT_KINDS, pricedFor } from '../js/game/merchant.js';
import { newSave, migrate, validate } from '../js/game/save.js';
import { applyOp } from '../js/game/ops.js';
import { openPack, PACKS_IN_PACK, PACK_OF_PACKS_POOL } from '../js/game/packs.js';
import { playerXpFor, unlockLevel } from '../js/game/player.js';
import { mint, isStack, gotCard } from '../js/game/cards.js';
import { makeRng } from '../js/game/rng.js';

// (what a pack itself holds: its turn into the pack above, T.packUpPct, is tested in tests/data.test.js)
T.packUpPct = 0;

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

/** A new save at the level the travelling merchants come from (18, since 0.48.27; open to all before). */
function trader(seed) {
    const s = newSave(seed, BASE);
    s.player.xp = playerXpFor(unlockLevel('merchants'));
    return s;
}

/** A save with cards of these ids added (fish and materials: onto their count). */
function withCards(save, ids) {
    const s = structuredClone(save);
    const rng = makeRng(7);
    let n = 1000;
    for (const id of ids) {
        if (isStack(id)) { s.stacks[id] = (s.stacks[id] || 0) + 1; continue; }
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
    // every pack is sold (each with a price), and swapped for one of its next tier: a Starter (plain or mutated) one for
    // one, three Materials Packs, two of the others (B31, 2026-12-28: three of each before); a Mining Pack one for one since
    // its price rose to 2,500 (2026-12-31: two of them for an Advanced one of 3,700 gave back less than they took)
    const SWAPS = { starter: 1, beginner: 2, advanced: 2, mutated: 1, mutated_beginner: 2, mutated_advanced: 2, materials: 3, fishing: 2, mining: 1 };
    for (const [id, p] of Object.entries(T.packs)) {
        // (the Lucky Pack is given by Luck levels only: js/data/tuning/luck.js)
        assert.equal(ids('peddler').includes(`buy:${id}`), !p.contains && p.given !== 'luck', `the Peddler sells the ${p.name}${p.contains ? ': no, it is a rare trade' : p.given === 'luck' ? ': no, Luck levels give it' : ''}`);
        if (p.up) assert.deepEqual(poolOf('peddler').find((o) => o.id === `swap:${id}`)?.give.packs, [id, SWAPS[id]], `${SWAPS[id]} ${p.name}s for one ${T.packs[p.up].name}`);
    }
    assert.deepEqual(Object.keys(SWAPS).sort(), Object.keys(T.packs).filter((id) => T.packs[id].up).sort());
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
    // (not before their level: B37, 0.48.27)
    assert.throws(() => applyOp(newSave(1, BASE), { type: 'merchantTrade', visit: peddler.id, offer: offersOf(peddler, 1)[0].id }, ctx), /merchants come to you from level 18/);
    let s = trader(1);
    s.coins = 100000;
    for (const id of Object.keys(T.packs)) s.packs[id] = 20;
    for (const o of offersOf(peddler, s.seed)) {
        const packs = Object.values(s.packs).reduce((a, b) => a + b, 0);
        for (let k = 0; k < o.limit; k++) s = applyOp(s, { type: 'merchantTrade', visit: peddler.id, offer: o.id }, ctx).save;
        assert.equal(Object.values(s.packs).reduce((a, b) => a + b, 0), packs + o.limit * ((o.get.n || 1) - (o.give.packs?.[1] || 0)), `${o.id}: packs in and out`);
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
        let t = withCards(trader(2), [...Array(n).fill(a), b]);
        t.coins = 100000;
        const picked = cardsToGive(t, up);
        assert.deepEqual(picked, { [a]: n }, 'the lone one of a design is kept');
        const r = applyOp(t, { type: 'merchantTrade', visit: coll.id, offer: up.id }, ctxAt(coll.start + 1000));
        const before = t;
        t = r.save;
        assert.equal(t.stacks[b], 1, 'the last of a design stayed');
        assert.equal(t.stacks[a], undefined);
        if (up.get.mat) {
            assert.equal(r.result.cards.length, 1);
            const got = r.result.cards[0];
            assert.equal(CARDS[gotCard(t, got).id].rarity, up.get.mat);
            assert.deepEqual([got.uid, t.stacks[got.id]], [null, (before.stacks[got.id] || 0) + 1], 'onto its count, with no number');
        }
        const poor = withCards(trader(2), Array(n - 1).fill(a));
        assert.throws(() => applyOp(poor, { type: 'merchantTrade', visit: coll.id, offer: up.id }, ctxAt(coll.start + 1000)), /not have enough/);
    }

    // a merchant in the Forest or at the Lake cannot be traded with before the player's level opens it (a save that kept
    // the merchants from before their level moved, below the Lake's)
    const far = findVisit('fishmonger', 'lake');
    const fish = offersOf(far, 4).find((o) => o.give.fish && !o.give.coins);
    let f = withCards(newSave(4, BASE), Array(fish.give.fish[1]).fill(Object.keys(CARDS).find((id) => CARDS[id].kind === 'fish' && CARDS[id].rarity === fish.give.fish[0])));
    f.player = { xp: 0, kept: ['merchants'] };
    assert.throws(() => applyOp(f, { type: 'merchantTrade', visit: far.id, offer: fish.id }, ctxAt(far.start + 1000)), /opens at level/);
    f.player.xp = playerXpFor(40);
    f = applyOp(f, { type: 'merchantTrade', visit: far.id, offer: fish.id }, ctxAt(far.start + 1000)).save;
    assert.equal(Object.keys(f.stacks).filter((id) => CARDS[id].kind === 'fish').length, 0, 'the fish were given');
});

test('a merchant comes to the River too, at its spot, for a player whose fishing has opened the River', () => {
    const v = findVisit('peddler', 'river');
    assert.deepEqual(v.at, MERCHANT_SPOTS.river[0]);
    const offer = offersOf(v, 6).find((o) => o.give.coins && !o.give.packs && !o.give.fish && !o.give.mat);
    const s = newSave(6, BASE);
    s.coins = 1e7;
    s.player.xp = playerXpFor(40);
    assert.throws(() => applyOp(s, { type: 'merchantTrade', visit: v.id, offer: offer.id }, ctxAt(v.start + 1000)), /River opens at fishing level/);
    s.fishing.xp = 1e9;
    assert.ok(applyOp(s, { type: 'merchantTrade', visit: v.id, offer: offer.id }, ctxAt(v.start + 1000)).save.coins < 1e7);
});

test('the save keeps the visit last traded with; an older save traded with none', () => {
    const s = newSave(5, BASE);
    assert.equal(s.merchant, null);
    const ok = validate({ ...structuredClone(s), merchant: { visit: 12, bought: { 'buy:advanced': 2, 'up:rare': 1, 'X!': 4, mystery: -1 } } });
    assert.deepEqual(ok.merchant, { visit: 12, bought: { 'buy:advanced': 2, 'up:rare': 1 } });
    const { merchant, ...counters } = s.counters;
    const old = migrate({ ...structuredClone(s), v: 19, merchant: undefined, counters });
    assert.equal(old.merchant, null);
    assert.equal(old.counters.merchant, 0);
});

test('the Pack of Packs: one other pack, each as likely; a rare trade of the Collector and the Curio Dealer', () => {
    const got = {};
    for (let i = 0; i < 4000; i++) {
        const r = openPack('pack_of_packs', { seed: 5, packNo: i, serials: {}, now: 0 });
        assert.deepEqual(r.cards, []);
        got[r.pack] = (got[r.pack] || 0) + 1;
    }
    assert.deepEqual(Object.keys(got).sort(), PACK_OF_PACKS_POOL().sort(), 'every pack of creatures, never itself');
    assert.deepEqual(PACKS_IN_PACK().filter((id) => !PACK_OF_PACKS_POOL().includes(id)), ['materials', 'materials_advanced', 'materials_epic', 'lucky', 'fishing', 'fishing_advanced', 'mining', 'mining_advanced'], 'and never a pack of materials, nor the Lucky Pack, nor a fishing or mining one');
    for (const n of Object.values(got)) assert.ok(Math.abs(n - 4000 / PACK_OF_PACKS_POOL().length) < 120, JSON.stringify(got));
    // opened as a move: the pack it holds goes to the chest
    let s = newSave(3, BASE);
    s.packs = { pack_of_packs: 1 };
    const r = applyOp(s, { type: 'openPack', pack: 'pack_of_packs' }, ctxAt(BASE));
    assert.equal(r.save.packs.pack_of_packs || 0, 0);
    assert.equal(r.save.packs[r.result.pack], 1);
    assert.deepEqual(r.result.cards, []);
    // a rare trade: in the pools of both, seldom brought
    for (const kind of ['collector', 'curio']) {
        const o = poolOf(kind).find((x) => x.id === 'rare:pack_of_packs');
        assert.ok(o && o.weight < 0.5 && o.limit === 1, kind);
        let seen = 0, visits = 0;
        for (let no = 0; no < 6000; no++) {
            const v = visitOf(no);
            if (v?.kind !== kind) continue;
            visits++;
            if (offersOf(v, 77).some((x) => x.id === o.id)) seen++;
        }
        assert.ok(seen > 0 && seen / visits < 0.15, `${kind}: in ${seen} of ${visits} visits`);
    }
});

test('the player picks the found materials a trade takes; the wrong ones are refused', () => {
    const coll = findVisit('collector', 'plaza');
    const ctx = ctxAt(coll.start + 1000);
    const up = poolOf('collector').find((o) => o.id === 'up:junk');
    let s = trader(8);
    const mats = MATS_OF.junk.slice(0, 3);
    const fish = Object.keys(CARDS).find((id) => CARDS[id].kind === 'fish');
    s.stacks = { [mats[0]]: 3, [mats[1]]: 2, [mats[2]]: 2, [fish]: 1 };
    // force the offer into this player's visit (offers are picked per player)
    const visit = { ...coll };
    const seed = [...Array(400).keys()].find((x) => offersOf(visit, x).some((o) => o.id === up.id));
    s.seed = seed;
    assert.equal(up.give.mat[1], 5);
    const chosen = { [mats[1]]: 2, [mats[2]]: 2, [mats[0]]: 1 };      // the player's pick, not the one that would be made
    assert.notDeepEqual(cardsToGive(s, up), chosen);
    const r = applyOp(s, { type: 'merchantTrade', visit: coll.id, offer: up.id, cards: chosen }, ctx);
    assert.deepEqual([r.save.stacks[mats[0]], r.save.stacks[mats[1]], r.save.stacks[mats[2]], r.save.stacks[fish]], [2, undefined, undefined, 1], 'the pick is taken, the others stay');
    assert.equal(r.result.given, 5);
    assert.equal(r.result.cards.length, 1);
    assert.equal(CARDS[gotCard(r.save, r.result.cards[0]).id].rarity, 'uncommon');
    const no = (cards, why) => assert.throws(() => applyOp(s, { type: 'merchantTrade', visit: coll.id, offer: up.id, cards }, ctx), why);
    no({ [mats[0]]: 1, [mats[1]]: 2, [mats[2]]: 1 }, /not what the merchant asks/);                // too few
    no({ [mats[0]]: 1, [mats[1]]: 3, [mats[2]]: 1 }, /not what the merchant asks/);                // more of a design than held
    no({ [mats[0]]: 1, [mats[1]]: 2, [mats[2]]: 1, [fish]: 1 }, /not what the merchant asks/);     // a fish
    no({ [mats[0]]: 1, [mats[1]]: 2, [mats[2]]: 1, nope: 1 }, /not cards to trade/);               // none such
    no({ [mats[0]]: 2, [mats[1]]: 2, [mats[2]]: 1.5 }, /not cards to trade/);                      // not a whole number
    no(['m0', 'm1', 'm2', 'm3', 'm4'], /not cards to trade/);                                        // a list of card numbers (as before)
    no('m0', /not cards to trade/);
});

test('the player picks the fish a fishmonger\'s trade takes too; the wrong ones are refused', () => {
    const fm = findVisit('fishmonger');
    const ctx = ctxAt(fm.start + 1000);
    const offer = poolOf('fishmonger').find((o) => o.give.fish?.[0] === 'common' && o.give.fish[1] >= 2);
    const [, n] = offer.give.fish;
    let s = trader(8);
    const commons = Object.keys(CARDS).filter((id) => CARDS[id].kind === 'fish' && CARDS[id].rarity === 'common');
    const basic = Object.keys(CARDS).find((id) => CARDS[id].kind === 'fish' && CARDS[id].rarity === 'basic');
    const [cheap, dear] = [...commons].sort((a, b) => CARDS[a].price - CARDS[b].price || (a < b ? -1 : 1));
    s.stacks = { [cheap]: n, [dear]: n, [basic]: 1 };
    s.seed = [...Array(400).keys()].find((x) => offersOf(fm, x).some((o) => o.id === offer.id));
    const chosen = { [dear]: n };                                        // the player's pick: the dearer ones, not the cheapest
    assert.notDeepEqual(cardsToGive(s, offer), chosen);
    const r = applyOp(s, { type: 'merchantTrade', visit: fm.id, offer: offer.id, cards: chosen }, ctx);
    assert.deepEqual([r.save.stacks[dear], r.save.stacks[cheap], r.save.stacks[basic]], [undefined, n, 1], 'the pick is taken, the others stay');
    const no = (cards) => assert.throws(() => applyOp(s, { type: 'merchantTrade', visit: fm.id, offer: offer.id, cards }, ctx), /not what the merchant asks/);
    no({ [dear]: n - 1 });                                              // too few
    no({ [dear]: n - 1, [basic]: 1 });                                  // a fish of another rarity
});

test('a trade made several times over at once is the same as made one by one, and all of it or nothing', () => {
    const seen = new Set();
    for (const kind of MERCHANT_KINDS) {
        const v = findVisit(kind);
        const ctx = ctxAt(v.start + 1000);
        for (const offer of poolOf(kind)) {
            if (offer.limit < 2 || (offer.get.item && T.items[offer.get.item].relic)) continue;
            const seed = [...Array(3000).keys()].find((x) => offersOf(v, x).some((o) => o.id === offer.id));
            if (seed === undefined) continue;
            const s = newSave(seed, BASE);
            s.player = { xp: 1e9 };
            s.fishing.xp = 1e6;
            s.coins = 1e6;
            for (const id of Object.keys(T.packs)) s.packs[id] = 20;
            // (one design of what is asked, so once and at once take the same ones)
            const ask = offer.give.fish || offer.give.mat;
            const what = ask && Object.keys(CARDS).find((id) => CARDS[id].rarity === ask[0] && (offer.give.fish ? CARDS[id].kind === 'fish' : CARDS[id].kind === 'material' && CARDS[id].source));
            s.stacks = what ? { [what]: 100 } : {};
            const op = { type: 'merchantTrade', visit: v.id, offer: offer.id };
            let one = s;
            const packs = [];
            for (let k = 0; k < offer.limit; k++) { const r = applyOp(one, op, ctx); one = r.save; packs.push(...(r.result.packs || [])); }
            const all = applyOp(s, { ...op, times: offer.limit }, ctx);
            assert.deepEqual(all.save, one, `${kind} ${offer.id} x${offer.limit}`);
            assert.deepEqual(all.result.packs || [], packs);
            assert.equal(all.result.times, offer.limit);
            for (const times of [0, -1, 1.5, '2', offer.limit + 1]) assert.throws(() => applyOp(s, { ...op, times }, ctx), /number of times|may take that/);
            if (offer.give.coins) assert.throws(() => applyOp({ ...s, coins: offer.give.coins * 2 - 1 }, { ...op, times: 2 }, ctx), /more coins/, 'not enough for both: neither');
            seen.add(Object.keys(offer.get)[0]);
        }
    }
    assert.ok(['pack', 'item', 'mat', 'coins', 'bait'].every((k) => seen.has(k)), `every kind of thing was tried (${[...seen]})`);
});

test('B31 (2026-12-28): five trades a merchant, none giving back less than it takes, bigger ones, the Epic Materials Pack', async () => {
    const { prizeFor, inBand } = await import('../js/game/prizes.js');
    for (const kind of MERCHANT_KINDS) assert.equal(M.kinds[kind].offers, 5, kind);
    for (let no = 0; no < 300; no++) { const v = visitOf(no); if (v) assert.equal(offersOf(v, no * 7).length, 5, `visit ${no}`); }
    const trade = (kind, id) => poolOf(kind).find((o) => o.id === id);
    // the trades that gave back less: what they ask now
    assert.deepEqual(['materials', 'materials_advanced', 'materials_epic'].map((p) => trade('peddler', `buy:${p}`).give.coins), [50, 220, 700]);
    assert.deepEqual(['materials', 'materials_advanced', 'advanced', 'materials_epic'].map((p) => trade('collector', `matpack:${p}`).give.mat), [['junk', 2], ['uncommon', 2], ['uncommon', 3], ['rare', 3]]);
    assert.deepEqual(trade('collector', 'up:uncommon').give.mat, ['uncommon', 2]);
    assert.deepEqual([trade('curio', 'curio:mutated_advanced').give, trade('curio', 'curio:materials_epic').give], [{ coins: 1200, mat: ['epic', 1] }, { coins: 400, mat: ['rare', 1] }]);
    assert.equal(trade('curio', 'curio:materials_advanced'), undefined, 'the Curio Dealer\'s Advanced Materials Pack became the Epic one');
    // the bigger ones, once a visit
    assert.deepEqual(trade('peddler', 'mid:epic_bundle'), { id: 'mid:epic_bundle', give: { coins: 1800 }, get: { pack: 'epic', n: 3 }, limit: 1, weight: 1 });
    assert.deepEqual(['fishmonger', 'collector', 'curio'].map((k) => [trade(k, 'mid:mutated_epic').give, trade(k, 'mid:mutated_epic').get.pack]),
        [[{ fish: ['epic', 2] }, 'mutated_epic'], [{ mat: ['epic', 4] }, 'mutated_epic'], [{ coins: 3000, mat: ['rare', 2] }, 'mutated_epic']]);
    // the Epic Materials Pack: three found materials of the better tiers, never one of the elements' nor the Forge Charm;
    // the merchants' only (no leaderboard prize, no Pack of Packs, not in the Shop)
    const tiers = {};
    for (let i = 0; i < 600; i++) for (const c of openPack('materials_epic', { seed: 4, packNo: i, serials: {}, now: 1 }).cards) {
        assert.ok(CARDS[c.id].wild && CARDS[c.id].source && !CARDS[c.id].made, c.id);
        tiers[CARDS[c.id].rarity] = (tiers[CARDS[c.id].rarity] || 0) + 1;
    }
    assert.deepEqual(Object.keys(tiers).sort(), ['epic', 'rare', 'uncommon']);
    assert.ok(Math.abs(tiers.epic / 1800 - 0.15) < 0.03 && Math.abs(tiers.uncommon / 1800 - 0.45) < 0.04, JSON.stringify(tiers));
    assert.ok(!inBand(0, 99).includes('materials_epic') && !T.shop.packs.includes('materials_epic') && !PACK_OF_PACKS_POOL().includes('materials_epic'));
    for (let p = 1; p <= 3; p++) assert.ok(!prizeFor('daily', 'fishing.best', '2027-01-01', p).packs.materials_epic);
    assert.equal(T.packs.materials_advanced.up, undefined, 'an Advanced Materials Pack never turns into it as it is opened');
});

test('B31: the Golden Scales, a treasure the Curio Dealer seldom brings, for 150 Epic fish and 250 Epic finds; held, every trade asks 25% less', () => {
    const o = poolOf('curio').find((x) => x.id === 'rare:golden_scales');
    assert.deepEqual([o.give, o.get, o.limit, o.weight], [{ fish: ['epic', 150], mat: ['epic', 250] }, { card: 'golden_scales' }, 1, 0.12]);
    assert.deepEqual([CARDS.golden_scales.kind, CARDS.golden_scales.rarity, CARDS.golden_scales.source], ['treasure', 'treasure', 'merchant']);
    // seldom: about as often as the Pack of Packs
    let seen = 0, visits = 0;
    for (let no = 0; no < 20000; no++) { const v = visitOf(no); if (v?.kind !== 'curio') continue; visits++; if (offersOf(v, 5).some((x) => x.id === o.id)) seen++; }
    assert.ok(seen > 0 && seen / visits < 0.08, `in ${seen} of ${visits} visits`);
    // traded for: the treasure, numbered, keeping who got it; the fish and finds gone
    const v = (() => { for (let no = Math.floor(BASE / M.everyMs); ; no++) { const x = visitOf(no); if (x?.kind === 'curio' && x.scene === 'plaza') for (let seed = 1; seed < 4000; seed++) if (offersOf(x, seed).some((y) => y.id === o.id)) return [x, seed]; } })();
    const [visit, seed] = v;
    const epicFish = Object.keys(CARDS).filter((id) => CARDS[id].kind === 'fish' && CARDS[id].rarity === 'epic');
    let s = newSave(seed, BASE);
    s.player.xp = playerXpFor(40);
    s.stacks[epicFish[0]] = 100; s.stacks[epicFish[1]] = 50; s.stacks[MATS_OF.epic[0]] = 250;
    const r = applyOp(s, { type: 'merchantTrade', visit: visit.id, offer: o.id }, ctxAt(visit.start + 1000));
    const card = Object.values(r.save.cards).find((c) => c.id === 'golden_scales');
    assert.ok(card && card.n >= 1 && typeof card.by === 'string', JSON.stringify(card));
    assert.equal(Object.keys(r.save.stacks).filter((id) => CARDS[id].rarity === 'epic').length, 0, 'the fish and the finds were given');
    // held: what every trade asks, 25% less, rounded down (coins to tens, at least ten; the rest at least one: bug hunt
    // 7, 2026-12-31); not held: as it is
    const held = r.save;
    const cut = (x) => pricedFor(held, x).give;
    assert.deepEqual(cut({ id: 'a', give: { coins: 300, mat: ['rare', 1] }, get: {} }), { coins: 220, mat: ['rare', 1] });
    assert.deepEqual(cut({ id: 'b', give: { fish: ['epic', 150], mat: ['epic', 250] }, get: {} }), { fish: ['epic', 112], mat: ['epic', 187] });
    assert.deepEqual(cut({ id: 'f', give: { fish: ['rare', 2] }, get: {} }), { fish: ['rare', 1] }, '2 asked: 1');
    assert.deepEqual(cut({ id: 'g', give: { coins: 50 }, get: {} }), { coins: 30 });
    assert.deepEqual(cut({ id: 'c', give: { packs: ['starter', 1], mat: ['uncommon', 4] }, get: {} }), { packs: ['starter', 1], mat: ['uncommon', 3] });
    assert.equal(pricedFor(held, { id: 'd', give: { coins: 300 }, get: {} }).cut, 25);
    const plain = { id: 'e', give: { coins: 300 }, get: {} };
    assert.equal(pricedFor(newSave(1, BASE), plain), plain, 'without it, the offer itself');
    // and the move takes the lower price
    const peddler = findVisit('peddler', 'plaza');
    const buy = offersOf(peddler, held.seed).find((x) => x.give.coins && !x.give.packs && !x.give.fish && !x.give.mat);
    const rich = { ...structuredClone(held), coins: 1e6, merchant: null };
    const after = applyOp(rich, { type: 'merchantTrade', visit: peddler.id, offer: buy.id }, ctxAt(peddler.start + 1000)).save;
    assert.equal(1e6 - after.coins, pricedFor(held, buy).give.coins);
    assert.ok(pricedFor(held, buy).give.coins < buy.give.coins);
});

test('H3: the pick sheet\'s Auto pick is the server\'s own pick: the cheapest fish, the finds held most, kind by kind', () => {
    const o = poolOf('curio').find((x) => x.id === 'rare:golden_scales');
    const [visit, seed] = (() => { for (let no = Math.floor(BASE / M.everyMs); ; no++) { const x = visitOf(no); if (x?.kind === 'curio' && x.scene === 'plaza') for (let sd = 1; sd < 4000; sd++) if (offersOf(x, sd).some((y) => y.id === o.id)) return [x, sd]; } })();
    const epicFish = Object.keys(CARDS).filter((id) => CARDS[id].kind === 'fish' && CARDS[id].rarity === 'epic').sort((a, b) => CARDS[a].price - CARDS[b].price || (a < b ? -1 : 1));
    const s = newSave(seed, BASE);
    s.player.xp = playerXpFor(40);
    // more than asked, of several designs: the dearest fish held most, so "cheapest" and "held most" differ
    s.stacks[epicFish[0]] = 60; s.stacks[epicFish[1]] = 60; s.stacks[epicFish.at(-1)] = 200;
    s.stacks[MATS_OF.epic[0]] = 40; s.stacks[MATS_OF.epic[1]] = 300;
    const fish = autoPick(s, o, 'fish'), mat = autoPick(s, o, 'mat');
    assert.equal(Object.values(fish).reduce((a, b) => a + b, 0), 150);
    assert.equal(Object.values(mat).reduce((a, b) => a + b, 0), 250);
    assert.deepEqual(fish, { [epicFish[0]]: 59, [epicFish[1]]: 59, [epicFish.at(-1)]: 32 }, 'the cheapest first, the last of each only if need be');
    assert.deepEqual(mat, { [MATS_OF.epic[1]]: 250 }, 'the finds held most first');
    assert.deepEqual({ ...fish, ...mat }, cardsToGive(s, o), 'both kinds: just what the server takes with no pick');
    // traded with the auto pick, or with none: the same
    const ctx = ctxAt(visit.start + 1000);
    const picked = applyOp(s, { type: 'merchantTrade', visit: visit.id, offer: o.id, cards: { ...fish, ...mat } }, ctx);
    const none = applyOp(s, { type: 'merchantTrade', visit: visit.id, offer: o.id }, ctx);
    assert.deepEqual(picked.save, none.save);
    // too few, or a kind the offer does not ask: nothing to pick
    assert.equal(autoPick({ ...s, stacks: { [epicFish[0]]: 149 } }, o, 'fish'), null);
    assert.equal(autoPick(s, { ...o, give: { mat: o.give.mat } }, 'fish'), null);
    // made several times at once: times x as many
    const fm = poolOf('fishmonger').find((x) => x.give.fish && x.limit >= 2);
    const [tier, per] = fm.give.fish;
    const ofTier = Object.keys(CARDS).filter((id) => CARDS[id].kind === 'fish' && CARDS[id].rarity === tier);
    const t = { ...s, stacks: Object.fromEntries(ofTier.map((id) => [id, per * 2])) };
    assert.equal(Object.values(autoPick(t, fm, 'fish', 2)).reduce((a, b) => a + b, 0), per * 2);
    assert.deepEqual(autoPick(t, fm, 'fish', 2), cardsToGive(t, fm, null, 2));
});
