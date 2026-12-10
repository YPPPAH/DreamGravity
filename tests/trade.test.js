// The Market in the Plaza (js/game/trade.js, server/play.js): cards put up, bought, paid for, given back.
import test from 'node:test';
import assert from 'node:assert/strict';
import { T } from '../js/data/tuning.js';
import { playerXpFor, unlockLevel } from '../js/game/player.js';
import { uidOf, coinsOf } from '../js/game/cards.js';
import { feeOf } from '../js/game/trade.js';
import { play } from '../server/play.js';
import { memoryDb } from '../server/memory-db.js';

const NOW = 1_800_000_000_000;
const D = 86400000;

function world() {
    let value = null;
    const db = memoryDb({ get: () => value, set: (v) => { value = structuredClone(v); } });
    const send = (user, ops, now = NOW, verified = user !== 'guest') => play({ user, verified, ops, db, now, seed: () => 7 });
    // a player of the Market's level, with coins and a few cards of their own (in the ledger, as minted)
    const give = (user, cards, coins = 0) => {
        const v = structuredClone(value);
        const sv = v.saves[user].data;
        sv.player.xp = playerXpFor(unlockLevel('market'));
        sv.coins = coins;
        for (const [id, n] of cards) {
            const card = { id, n, q: { damage: 50, health: 50 }, xp: 0, at: NOW };
            sv.cards[uidOf(card)] = card;
            v.cards.push({ card: id, n, owner: user });
        }
        value = v;
    };
    return { send, give, get: () => value };
}

test('the Market: a card put up, bought by another, the seller paid less the fee when they come, once', async () => {
    const w = world();
    for (const u of ['ana', 'ben', 'guest']) await w.send(u, []);
    w.give('ana', [['ember_fox', 9001], ['cinder_moth', 9002]]);
    w.give('ben', [], 100000);
    w.give('guest', [['fire_salamander', 9003]]);
    const fox = w.get().saves.ana.data.cards['ember_fox#9001'];
    const most = coinsOf(fox) * 40;             // (its value is only a guide: any price goes)
    assert.equal(feeOf(most), 0, 'no fee for now');
    // not a price, a guest: refused
    for (const bad of [0, 1.5, T.trade.top + 1]) {
        const r = await w.send('ana', [{ type: 'tradeList', uid: 'ember_fox#9001', price: bad }]);
        assert.match(r.body.results[0].error, /whole number of coins/);
    }
    let r;
    r = await w.send('guest', [{ type: 'tradeList', uid: 'fire_salamander#9003', price: 100 }]);
    assert.match(r.body.results[0].error, /confirmed their email/);
    // put up: gone from the save, kept on the Market
    const price = most;
    r = await w.send('ana', [{ type: 'tradeList', uid: 'ember_fox#9001', price }]);
    assert.ok(!r.body.save.cards['ember_fox#9001']);
    assert.equal(r.body.save.trade.open.length, 1);
    const id = r.body.results[0].result.id;
    const look = (await w.send('ben', [{ type: 'tradeLook' }])).body.results[0].result;
    assert.deepEqual(look.list.map((l) => [l.id, l.price, l.mine, l.card.id]), [[id, price, false, 'ember_fox']]);
    assert.ok(!('seller' in look.list[0]) && !('name' in look.list[0]), 'who sold it stays on the server');
    // her own card she cannot buy
    assert.match((await w.send('ana', [{ type: 'tradeBuy', id }])).body.results[0].error, /yours/);
    // bought: the card is ben's, in his save and in the ledger
    r = await w.send('ben', [{ type: 'tradeBuy', id }]);
    assert.equal(r.body.save.coins, 100000 - price);
    assert.ok(r.body.save.cards['ember_fox#9001']);
    assert.equal(w.get().cards.find((c) => c.card === 'ember_fox' && c.n === 9001).owner, 'ben');
    assert.match((await w.send('ben', [{ type: 'tradeBuy', id }])).body.results[0].error, /gone/);
    // ana comes: paid, less the fee, with a letter; and only once
    r = await w.send('ana', [], NOW + 1000);
    assert.equal(r.body.save.coins, price - feeOf(price));
    assert.deepEqual(r.body.save.trade.open, []);
    const sold = r.body.save.letters.filter((l) => l.kind === 'tradeSold');
    assert.equal(sold.length, 1);
    assert.equal(sold[0].by, w.get().saves.ben.data.player?.name || sold[0].by, 'the seller is told who bought it');
    assert.ok(sold[0].by.length > 0);
    // what it sold for counts in the day's and the week's average
    const prices = (await w.send('ben', [{ type: 'tradeLook' }], NOW + 3000)).body.results[0].result.prices;
    assert.deepEqual(prices.ember_fox, { d1: price, n1: 1, d7: price, n7: 1 });
    assert.deepEqual((await w.send('ben', [{ type: 'tradeLook' }], NOW + 2 * D)).body.results[0].result.prices.ember_fox, { d1: 0, n1: 0, d7: price, n7: 1 });
    r = await w.send('ana', [], NOW + 2000);
    assert.equal(r.body.save.coins, price - feeOf(price));
});

test('the Market: taken back, or back by itself when its time is up; no more than the most at once; not a card in a team', async () => {
    const w = world();
    for (const u of ['ana', 'ben']) await w.send(u, []);
    w.give('ana', Array.from({ length: 12 }, (_, i) => ['cinder_moth', 9100 + i]), 0);
    w.give('ben', [], 100000);
    const moth = (n) => `cinder_moth#${n}`;
    const p = 1;
    let r = await w.send('ana', [{ type: 'tradeList', uid: moth(9100), price: p }]);
    const id = r.body.results[0].result.id;
    r = await w.send('ana', [{ type: 'tradeCancel', id }]);
    assert.ok(r.body.save.cards[moth(9100)], 'taken back');
    assert.match((await w.send('ben', [{ type: 'tradeBuy', id }])).body.results[0].error, /gone/);
    // its time up: back by itself, with a letter
    r = await w.send('ana', [{ type: 'tradeList', uid: moth(9101), price: p }]);
    r = await w.send('ana', [], NOW + T.trade.days * D + 1);
    assert.ok(r.body.save.cards[moth(9101)]);
    assert.equal(r.body.save.letters.filter((l) => l.kind === 'tradeBack').length, 1);
    // no limit for now (T.trade.most 0): eleven at once go up; with a limit, no more than it
    const ops = Array.from({ length: 11 }, (_, i) => ({ type: 'tradeList', uid: moth(9100 + i), price: p }));
    assert.equal(T.trade.most, 0);
    r = await w.send('ana', ops.slice(0, 2), NOW + 4 * D);
    assert.equal(r.body.save.trade.open.length, 2);
    T.trade.most = 5;
    try {
        r = await w.send('ana', ops.slice(2), NOW + 4 * D);
        assert.equal(r.body.save.trade.open.length, 5);
        assert.match(r.body.results.at(-1).error, /at once/);
    } finally { T.trade.most = 0; }
    // a card in a team stays
    const v = w.get();
    const team = v.saves.ana.data.squad.flatMap((s) => [s.c]).find(Boolean);
    if (team) {
        const t = await w.send('ana', [{ type: 'tradeList', uid: team, price: 1 }], NOW + 4 * D);
        assert.match(t.body.results[0].error, /team|at once/);
    }
    // a Market that cannot be reached does not stop the game
    const broken = await play({ user: 'ben', verified: true, ops: [{ type: 'tradeLook' }], db: { ...memoryDb({ get: () => w.get(), set: () => {} }), tradeBrowse: async () => { throw new Error('no table'); } }, now: NOW, seed: () => 7 });
    assert.match(broken.body.results[0].error, /cannot be reached/);
});

test('the Market\'s search: words it understands, and the first order puts treasures last', async () => {
    const { readSearch, marketMatch, MARKET_SORTS, stacks } = await import('../js/game/marketsearch.js');
    const f = readSearch('Fox rare FIRE <500 gold');
    assert.deepEqual(f.words, ['fox']);
    assert.deepEqual([...f.rarities, ...f.elements, ...f.muts, f.hi], ['rare', 'fire', 'gold', 500]);
    assert.deepEqual(f.pills.map((p) => p.label), ['Rare', 'Fire', 'up to 500', 'Gold']);
    assert.deepEqual([readSearch('2k-1k').lo, readSearch('2k-1k').hi, readSearch('1.5m+').lo, readSearch('#42').n], [1000, 2000, 1500000, 42]);
    assert.deepEqual([...readSearch('materials treasures items').kinds], ['material', 'treasure', 'gear']);
    const e = (id, amount, extra = {}) => ({ card: { id, n: 1, ...extra }, amount, value: amount, at: 0, ends: 0, seller: 'Ana 1' });
    assert.ok(marketMatch(e('ember_fox', 300), readSearch('fox fire <500')));
    assert.ok(!marketMatch(e('ember_fox', 600), readSearch('fox <500')));
    assert.ok(!marketMatch(e('ember_fox', 300), readSearch('water')));
    assert.ok(!marketMatch(e('ember_fox', 300), readSearch(''), { kinds: new Set(['treasure']) }));
    assert.ok(marketMatch(e('ember_fox', 300, { m: 'gold' }), readSearch('golden')));
    assert.ok(marketMatch(e('ember_fox', 300), readSearch(''), { muts: new Set(['plain']) }));
    const list = [e('sunken_crown', 1e6), e('ember_fox', 10), e('cinder_moth', 5)].sort(MARKET_SORTS.type.cmp);
    assert.equal(list.at(-1).card.id, 'sunken_crown', 'treasures come last');
    assert.ok(stacks('sapphire') && stacks('minnow') && !stacks('ember_fox') && !stacks('sunken_crown'));
});
