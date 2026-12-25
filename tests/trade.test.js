// The Market in the Plaza (js/game/trade.js, server/play.js): the Auction House (numbered cards: bought now or
// in auctions) and the Bazaar (materials and fish: an order book), and what reaches a player who was away.
import test from 'node:test';
import assert from 'node:assert/strict';
import { T } from '../js/data/tuning.js';
import { playerXpFor, unlockLevel } from '../js/game/player.js';
import { uidOf, coinsOf, isStack, heldOf } from '../js/game/cards.js';
import { feeOf, nextBid } from '../js/game/trade.js';
import { play } from '../server/play.js';
import { memoryDb, heldCards } from '../server/memory-db.js';

const NOW = 1_800_000_000_000;
const saveIn = (v, user) => ({ ...v.saves[user].data, cards: heldCards(v, user) });
const D = 86400000, H = 3600000;

function world() {
    let value = null;
    const db = memoryDb({ get: () => value, set: (v) => { value = structuredClone(v); } });
    const send = (user, ops, now = NOW, verified = user !== 'guest') => play({ user, verified, ops, db, now, seed: () => 7 });
    // a player of the Market's level, with coins and a few cards of their own (in the ledger, as minted; fish and
    // materials onto their count, with no number and no row in the ledger)
    const give = (user, cards, coins = 0) => {
        const v = structuredClone(value);
        const sv = v.saves[user].data;
        sv.cards ??= heldCards(v, user);          // (the save holding its cards itself again: moved to rows on the next move)
        sv.player.xp = playerXpFor(unlockLevel('market'));
        sv.coins = coins;
        for (const [id, n] of cards) {
            if (isStack(id)) { sv.stacks[id] = heldOf(sv, id) + 1; continue; }
            const card = { id, n, q: id === 'pebble' ? {} : { damage: 50, health: 50 }, xp: 0, at: NOW };
            sv.cards[uidOf(card)] = card;
            v.cards.push({ card: id, n, owner: user });
        }
        value = v;
    };
    const owner = (id, n) => value.cards.find((c) => c.card === id && c.n === n)?.owner;
    const look = async (user, now = NOW) => (await send(user, [{ type: 'tradeLook' }], now)).body.results[0].result;
    return { send, give, owner, look, get: () => value };
}
const pebbles = (from, k) => Array.from({ length: k }, (_, i) => ['pebble', from + i]);
const ledgerOf = (v, id) => v.cards.filter((c) => c.card === id);
const letters = (save) => save.letters.filter((l) => l.kind === 'market');

test('the Auction House: a card bought now, its seller paid with one letter when they come, once; who sold it is not told', async () => {
    const w = world();
    for (const u of ['ana', 'ben', 'guest']) await w.send(u, []);
    w.give('ana', [['ember_fox', 9001], ['cinder_moth', 9002]]);
    w.give('ben', [], 100000);
    w.give('guest', [['fire_salamander', 9003]]);
    const fox = heldCards(w.get(), 'ana')['ember_fox#9001'];
    const price = coinsOf(fox) * 40;             // (its value is only a guide: any price goes)
    const fee = feeOf(price);
    assert.equal(fee, Math.ceil(price / 100), 'the Market keeps 1%, rounded up');
    for (const bad of [0, 1.5, T.trade.top + 1]) {
        const r = await w.send('ana', [{ type: 'tradeList', uid: 'ember_fox#9001', price: bad }]);
        assert.match(r.body.results[0].error, /whole number of coins/);
    }
    assert.match((await w.send('guest', [{ type: 'tradeList', uid: 'fire_salamander#9003', price: 100 }])).body.results[0].error, /confirmed their email/);
    w.give('ana', [['pebble', 9500]]);
    // a material is no numbered card: there is none to put up at the Auction House (it goes to the Bazaar)
    assert.match((await w.send('ana', [{ type: 'tradeList', uid: 'pebble#9500', price: 5 }])).body.results[0].error, /do not have that card/);
    assert.equal(saveIn(w.get(), 'ana').stacks.pebble, 1, 'the pebble stays on its count');
    let r = await w.send('ana', [{ type: 'tradeList', uid: 'ember_fox#9001', price }]);
    assert.ok(!r.body.save.cards['ember_fox#9001']);
    const id = r.body.results[0].result.id;
    const seen = await w.look('ben');
    assert.deepEqual(seen.list.map((l) => [l.id, l.price, l.mine, l.auction, l.card.id]), [[id, price, false, false, 'ember_fox']]);
    assert.ok(!('seller' in seen.list[0]) && !('name' in seen.list[0]) && !('bidder' in seen.list[0]), 'who sold it stays on the server');
    assert.match((await w.send('ana', [{ type: 'tradeBuy', id }])).body.results[0].error, /yours/);
    r = await w.send('ben', [{ type: 'tradeBuy', id }]);
    assert.equal(r.body.save.coins, 100000 - price);
    assert.ok(r.body.save.cards['ember_fox#9001']);
    assert.equal(w.owner('ember_fox', 9001), 'ben');
    assert.match((await w.send('ben', [{ type: 'tradeBuy', id }])).body.results[0].error, /gone/);
    r = await w.send('ana', [], NOW + 1000);
    assert.equal(r.body.save.coins, price - fee, 'paid the price less the fee');
    assert.deepEqual(r.body.save.trade.open, []);
    assert.deepEqual(letters(r.body.save).map((l) => [l.coins, l.lines.map((x) => x.what)]), [[price - fee, ['sold']]]);
    r = await w.send('ana', [], NOW + 2000);
    assert.equal(r.body.save.coins, price - fee, 'paid once');
    assert.equal(letters(r.body.save).length, 1);
    // its sale counts in the averages
    assert.deepEqual((await w.look('ben', NOW + 3000)).prices.ember_fox, { d1: price, n1: 1, d7: price, n7: 1 });
});

test('an auction: bids held, the outbid paid back, a bid late gives more time, the winner gets the card when it is over', async () => {
    const w = world();
    for (const u of ['ana', 'ben', 'cat']) await w.send(u, []);
    w.give('ana', [['ember_fox', 9001]]);
    w.give('ben', [], 1000);
    w.give('cat', [], 1000);
    assert.match((await w.send('ana', [{ type: 'tradeList', uid: 'ember_fox#9001', price: 100, auction: true, hours: 5 }])).body.results[0].error, /hours/);
    let r = await w.send('ana', [{ type: 'tradeList', uid: 'ember_fox#9001', price: 100, auction: true, hours: 1 }]);
    const id = r.body.results[0].result.id;
    assert.equal(r.body.save.trade.open[0].auction, true);
    assert.match((await w.send('ben', [{ type: 'tradeBuy', id }])).body.results[0].error, /auction/);
    assert.match((await w.send('ben', [{ type: 'tradeBid', id, amount: 99 }])).body.results[0].error, /least bid now is 100/);
    r = await w.send('ben', [{ type: 'tradeBid', id, amount: 100 }]);
    assert.equal(r.body.save.coins, 900, 'the bid is held');
    assert.match((await w.send('ben', [{ type: 'tradeBid', id, amount: 200 }])).body.results[0].error, /top bid/);
    assert.equal((await w.look('cat')).list[0].bid, 100);
    assert.equal((await w.look('ben')).list[0].lead, true);
    assert.match((await w.send('cat', [{ type: 'tradeBid', id, amount: 105 }])).body.results[0].error, new RegExp(`least bid now is ${nextBid(100, 100)}`));
    assert.match((await w.send('ana', [{ type: 'tradeCancel', id }])).body.results[0].error, /just bought|time is up/, 'not taken back once bid on');
    // cat outbids in the last moments: ben's 100 is his again, the auction goes on a little
    r = await w.send('cat', [{ type: 'tradeBid', id, amount: 150 }], NOW + H - 1000);
    assert.equal(r.body.save.coins, 850);
    r = await w.send('ben', [], NOW + H - 500);
    assert.equal(r.body.save.coins, 1000, 'the outbid get their coins back');
    assert.equal(letters(r.body.save)[0].lines[0].what, 'outbid');
    const ends = (await w.look('ben', NOW + H)).list[0].ends;
    assert.ok(ends >= NOW + H - 1000 + T.trade.auction.late, 'a late bid gives more time');
    // over: cat has the card, ana the 150 less the Market's 1% (2)
    r = await w.send('cat', [], ends + 1);
    assert.ok(r.body.save.cards['ember_fox#9001']);
    assert.equal(letters(r.body.save)[0].lines[0].what, 'won');
    assert.equal(w.owner('ember_fox', 9001), 'cat');
    r = await w.send('ana', [], ends + 2);
    assert.equal(r.body.save.coins, 149);
    assert.deepEqual(r.body.save.trade.open, []);
});

test('back by itself when its time is up, or taken back; a card in a team stays; a Market that cannot be reached does not stop the game', async () => {
    const w = world();
    for (const u of ['ana', 'ben']) await w.send(u, []);
    w.give('ana', [['cinder_moth', 9100], ['cinder_moth', 9101]]);
    let r = await w.send('ana', [{ type: 'tradeList', uid: 'cinder_moth#9100', price: 5 }]);
    const id = r.body.results[0].result.id;
    assert.ok(r.body.save.trade.open[0].ends - NOW > 50 * 365 * 86400000, 'a price to buy it now: up for good (no end), till sold or taken back');
    r = await w.send('ana', [{ type: 'tradeCancel', id }]);
    assert.ok(r.body.save.cards['cinder_moth#9100'], 'taken back');
    r = await w.send('ana', [{ type: 'tradeList', uid: 'cinder_moth#9101', price: 5, auction: true, hours: 1 }]);
    r = await w.send('ana', [], NOW + 2 * H);
    assert.ok(r.body.save.cards['cinder_moth#9101'], 'an auction with no bid comes back');
    assert.equal(letters(r.body.save)[0].lines[0].what, 'back');
    const team = r.body.save.squad.map((x) => x.c).find(Boolean);
    if (team) assert.match((await w.send('ana', [{ type: 'tradeList', uid: team, price: 1 }])).body.results[0].error, /team/);
    const broken = await play({ user: 'ben', verified: true, ops: [{ type: 'tradeLook' }], db: { ...memoryDb({ get: () => w.get(), set: () => {} }), tradeBrowse: async () => { throw new Error('no table'); }, marketSweep: async () => { throw new Error('no table'); } }, now: NOW, seed: () => 7 });
    assert.match(broken.body.results[0].error, /cannot be reached/);
});

test('the Bazaar: sell offers and buy orders, bought and sold at once against the book, partly filled, cancelled', async () => {
    const w = world();
    for (const u of ['ana', 'ben', 'cat']) await w.send(u, []);
    w.give('ana', pebbles(9000, 10));
    w.give('ben', [], 10000);
    w.give('cat', pebbles(9100, 4), 0);
    assert.equal(saveIn(w.get(), 'ana').stacks.pebble, 10);
    // ana: 3 at 10 each, 2 at 12 each
    let r = await w.send('ana', [{ type: 'bazaarOrder', item: 'pebble', side: 'sell', price: 10, qty: 3 },
        { type: 'bazaarOrder', item: 'pebble', side: 'sell', price: 12, qty: 2 }]);
    assert.equal(heldOf(r.body.save, 'pebble'), 5, 'the ones on offer are held by the Bazaar, the rest stay');
    assert.match((await w.send('ana', [{ type: 'bazaarOrder', item: 'pebble', side: 'sell', price: 10, qty: 6 }])).body.results[0].error, /You have 5 Pebble/);
    assert.deepEqual(r.body.results.map((x) => x.result.left), [3, 2]);
    assert.match((await w.send('ana', [{ type: 'bazaarOrder', item: 'ember_fox', side: 'buy', price: 1, qty: 1 }])).body.results[0].error, /not traded at the Bazaar/);
    let book = (await w.look('ben')).book.pebble;
    assert.deepEqual(book.sell, [[10, 3, 1], [12, 2, 1]]);
    // ben buys 4 at once, no more than 12 each: 3 at 10 and 1 at 12
    r = await w.send('ben', [{ type: 'bazaarBuy', item: 'pebble', qty: 4, most: 12 }]);
    assert.equal(r.body.save.coins, 10000 - 42);
    assert.equal(heldOf(r.body.save, 'pebble'), 4);
    assert.deepEqual(ledgerOf(w.get(), 'pebble'), [], 'no ledger rows: pebbles have no numbers');
    assert.match((await w.send('ben', [{ type: 'bazaarBuy', item: 'pebble', qty: 1, most: 11 }])).body.results[0].error, /Nothing is up for sale at your price/);
    // ben: a buy order for 5 at up to 12: meets ana's last offer at 12 at once, 4 wait (48 coins held)
    r = await w.send('ben', [{ type: 'bazaarOrder', item: 'pebble', side: 'buy', price: 12, qty: 5 }]);
    assert.equal(r.body.save.coins, 10000 - 42 - 12 - 48);
    assert.equal(r.body.results[0].result.left, 4);
    const order = r.body.results[0].result.id;
    // a buy order at 11 for 2 more: ben has two orders; the book shows the best first
    r = await w.send('ben', [{ type: 'bazaarOrder', item: 'pebble', side: 'buy', price: 11, qty: 2 }]);
    book = (await w.look('cat')).book.pebble;
    assert.deepEqual([book.sell, book.buy], [[], [[12, 4, 1], [11, 2, 1]]]);
    // cat sells 4 at once, no less than 11 each: 4 to ben's order at 12, none to the one at 11 (the least fee, 1 coin
    // a piece under 200 coins: B25)
    r = await w.send('cat', [{ type: 'bazaarSell', item: 'pebble', qty: 4, least: 11 }]);
    assert.equal(r.body.save.coins, 4 * (12 - 1));
    assert.equal(heldOf(r.body.save, 'pebble'), 0);
    // ana comes: paid for her 5 (3 x 10 + 2 x 12, 1 coin a piece kept), one letter; ben comes: his 4 pebbles
    r = await w.send('ana', [], NOW + 1000);
    assert.equal(r.body.save.coins, 3 * 9 + 2 * 11);
    assert.deepEqual(letters(r.body.save).map((l) => l.lines.map((x) => [x.what, x.count, x.coins])), [[['bzSold', 5, 49]]]);
    r = await w.send('ben', [], NOW + 1000);
    assert.equal(heldOf(r.body.save, 'pebble'), 4 + 1 + 4);
    const coins = r.body.save.coins;
    r = await w.send('ben', [{ type: 'tradeLook' }], NOW + 1000);
    assert.deepEqual(r.body.results[0].result.orders.map((o) => [o.price, o.left]), [[11, 2]]);
    assert.equal(r.body.results[0].result.orders.find((o) => o.id === order), undefined, 'a filled order is done');
    // ben cancels the order at 11: its 22 coins back
    r = await w.send('ben', [{ type: 'bazaarCancel', id: r.body.results[0].result.orders[0].id }]);
    assert.equal(r.body.save.coins, coins + 22);
    // ana's own offer is never filled by her own order
    assert.equal(heldOf((await w.send('ana', [])).body.save, 'pebble'), 5, 'the 5 she did not offer');
    r = await w.send('ana', [{ type: 'bazaarOrder', item: 'pebble', side: 'sell', price: 5, qty: 1 }, { type: 'bazaarOrder', item: 'pebble', side: 'buy', price: 6, qty: 1 }]);
    assert.deepEqual(r.body.results.map((x) => x.result.left), [1, 1]);
    assert.equal(heldOf(r.body.save, 'pebble'), 4);
    // a sell offer cancelled: what it held comes back onto the count
    r = await w.send('ana', [{ type: 'bazaarCancel', id: r.body.results[0].result.id }]);
    assert.deepEqual([r.body.results[0].result.cards, heldOf(r.body.save, 'pebble')], [1, 5]);
    // averages count every unit sold
    assert.equal((await w.look('ben', NOW + 2000)).prices.pebble.n7, 9);
});
test('the Bazaar\'s book without the player\'s own orders', async () => {
    const { bookWithout } = await import('../js/game/marketsearch.js');
    const book = { sell: [[80, 3, 1], [100, 7, 2]], buy: [[60, 5, 1]], sellN: 10, buyN: 5 };
    const own = [{ side: 'sell', price: 80, left: 3 }, { side: 'sell', price: 100, left: 2 }, { side: 'buy', price: 60, left: 5 }];
    assert.deepEqual(bookWithout(book, own), { sell: [[100, 5, 1]], buy: [], sellN: 5, buyN: 0 });
    assert.deepEqual(bookWithout(book, []), book);
    assert.deepEqual(book.sell[0], [80, 3, 1], 'the book given is left as it was');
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
    // the stat qualities (0 to 100): a least per stat or on average, typed or from the panel, and the orders by them
    const fox = (damage, health) => e('ember_fox', 100, { q: { damage, health } });
    assert.deepEqual(readSearch('dmg90 hp70+ q80').q, { damage: 90, health: 70, avg: 80 });
    assert.ok(marketMatch(fox(95, 80), readSearch('dmg90 hp70')));
    assert.ok(!marketMatch(fox(85, 80), readSearch('dmg90')));
    assert.ok(!marketMatch(fox(90, 60), readSearch('q80')) && marketMatch(fox(90, 70), readSearch('q80')));
    assert.ok(!marketMatch(e('sapphire', 10), readSearch('q1')), 'a card without stats has no quality');
    assert.ok(!marketMatch(fox(50, 99), readSearch(''), { q: { damage: 60 } }));
    assert.deepEqual([fox(10, 99), fox(90, 20), fox(60, 60)].sort(MARKET_SORTS.damage.cmp).map((x) => x.card.q.damage), [90, 60, 10]);
    assert.deepEqual([fox(10, 99), fox(90, 20), fox(60, 70)].sort(MARKET_SORTS.quality.cmp).map((x) => x.card.q.damage), [60, 90, 10]);
});
