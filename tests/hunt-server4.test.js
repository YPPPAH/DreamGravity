// The fourth bug hunt's server findings, each kept from coming back: a request whose save is not written leaves no
// Bazaar order or cancel behind, no request makes moves past its lock, a buy or bid undone after the other side
// acted gives nothing twice, starting over leaves the Market however much the old game had there, looks are capped,
// guests do not make the sparkles regrow sooner, and the Market's time stands while it is switched off.
import test from 'node:test';
import assert from 'node:assert/strict';
import { T } from '../js/data/tuning.js';
import { play, MOVES_MS, setClock } from '../server/play.js';
import { memoryDb, heldCards } from '../server/memory-db.js';
import { playerXpFor, unlockLevel } from '../js/game/player.js';
import { uidOf } from '../js/game/cards.js';

const NOW = 1_800_000_000_000;
const HOUR = 3_600_000;

function world() {
    const w = { value: null };
    w.db = memoryDb({ get: () => w.value, set: (v) => { w.value = structuredClone(v); } });
    let t = NOW;
    w.send = (user, ops, now = (t += 2000), verified = true) => play({ user, verified, ops: JSON.parse(JSON.stringify(ops)), db: w.db, now, seed: () => 7 });
    w.edit = (user, f) => { const v = structuredClone(w.value); v.saves[user].data.cards ??= heldCards(v, user); f(v.saves[user].data, v); w.value = v; };
    w.save = (user) => w.value.saves[user].data;
    /** The next save write of `user` fails as one over a save written meanwhile (after `first`, if given). */
    w.failWrite = (user, first) => {
        const write = w.db.write;
        w.db.write = async (u, ...rest) => {
            if (u !== user) return write(u, ...rest);
            w.db.write = write;
            if (first) await first();
            throw new Error('save_write: the save was written meanwhile');
        };
    };
    return w;
}
async function rich(w, user, coins = 1_000_000) {
    await w.send(user, [{ type: 'openPack', pack: 'starter' }, { type: 'autoSquad' }]);
    w.edit(user, (s) => { s.player.xp = playerXpFor(Math.max(unlockLevel('market'), 30)); s.coins = coins; s.stacks.pebble = 500; });
}
/** Gives `user` numbered foxes no squad holds: their uids. */
function foxes(w, user, n, from = 9000) {
    const uids = [];
    w.edit(user, (s, v) => {
        for (let i = 0; i < n; i++) {
            const c = { id: 'ember_fox', n: from + i, q: { damage: 50, health: 50 }, xp: 0, at: NOW };
            s.cards[uidOf(c)] = c;
            v.cards.push({ card: 'ember_fox', n: c.n, owner: user });
            uids.push(uidOf(c));
        }
    });
    return uids;
}

test('a Bazaar order made in a request whose save is not written is taken off the book again', async () => {
    const w = world();
    await rich(w, 'eve');
    w.failWrite('eve');
    await assert.rejects(() => w.send('eve', [{ type: 'bazaarOrder', item: 'pebble', side: 'buy', price: 100, qty: 100 }]), /written meanwhile/);
    assert.deepEqual(await w.db.bazaarMine('eve'), [], 'no order holds coins the save still has');
    assert.equal(w.save('eve').coins, 1_000_000);
});

test('a Bazaar order or a listing taken back in a request whose save is not written is up again: its coins come back once', async () => {
    const w = world();
    await rich(w, 'eve');
    const placed = await w.send('eve', [{ type: 'bazaarOrder', item: 'pebble', side: 'buy', price: 100, qty: 100 }]);
    const id = placed.body.results[0].result.id ?? (await w.db.bazaarMine('eve'))[0].id;
    assert.equal(w.save('eve').coins, 990_000);
    w.failWrite('eve');
    await assert.rejects(() => w.send('eve', [{ type: 'bazaarCancel', id }]), /written meanwhile/);
    assert.equal((await w.db.bazaarMine('eve')).length, 1, 'the order is on the book again');
    await w.send('eve', [{ type: 'bazaarCancel', id }]);
    assert.equal(w.save('eve').coins, 1_000_000, 'paid back once');
    // a listing the same way
    const [uid] = foxes(w, 'eve', 1);
    const listed = await w.send('eve', [{ type: 'tradeList', uid, price: 500 }]);
    const lid = listed.body.save.trade.open[0].id;
    w.failWrite('eve');
    await assert.rejects(() => w.send('eve', [{ type: 'tradeCancel', id: lid }]), /written meanwhile/);
    assert.equal(w.value.trade.find((l) => l.id === lid).state, 'open', 'the card is up again, not lost');
    assert.ok(!heldCards(w.value, 'eve')[uid], 'and not in the save as well');
});

test('no move is begun past MOVES_MS: the rest are refused and the save is written while its lock holds', async () => {
    const w = world();
    await rich(w, 'eve');
    let fake = 0;
    setClock(() => fake);
    const browse = w.db.tradeBrowse;
    w.db.tradeBrowse = async (...a) => { fake += MOVES_MS + 1; return browse(...a); };
    try {
        const r = await w.send('eve', [{ type: 'setting', key: 'speed', value: 2 }, { type: 'tradeLook' }, { type: 'bazaarOrder', item: 'pebble', side: 'buy', price: 100, qty: 100 }]);
        assert.equal(r.status, 200);
        assert.ok(r.body.results[0].result && r.body.results[1].result);
        assert.match(r.body.results[2].error, /too long/);
        assert.equal(r.body.results.length, 3);
        assert.equal(w.save('eve').settings.speed, 2, 'the moves before stand: the save was written');
        assert.deepEqual(await w.db.bazaarMine('eve'), [], 'the late order was not placed');
        assert.equal(w.save('eve').coins, 1_000_000);
    } finally {
        setClock();
        w.db.tradeBrowse = browse;
    }
});

test('a buy undone after its seller took the coins stands: the card is kept for its buyer, never up again', async () => {
    const w = world();
    await rich(w, 'eve');
    await rich(w, 'bob', 50_000);
    const [uid] = foxes(w, 'bob', 1);
    const listed = await w.send('bob', [{ type: 'tradeList', uid, price: 50_000 }]);
    const id = listed.body.save.trade.open[0].id;
    // eve's request buys; bob collects before her write, which then fails
    w.failWrite('eve', () => w.send('bob', []));
    await assert.rejects(() => w.send('eve', [{ type: 'tradeBuy', id }]), /written meanwhile/);
    assert.equal(w.save('bob').coins, 99_500, 'bob was paid once (less the Market\'s 1%)');
    assert.equal(w.value.trade.find((l) => l.id === id).state, 'sold', 'the listing is not up again');
    await w.send('bob', []);
    assert.equal(w.save('bob').coins, 99_500, 'and only once');
    const eve = await w.send('eve', []);
    assert.ok(Object.values(eve.body.save.cards).some((c) => c.id === 'ember_fox' && c.n === 9000), 'the card is eve\'s');
    // not collected yet: undone as before
    const [uid2] = foxes(w, 'bob', 1, 9100);
    const id2 = (await w.send('bob', [{ type: 'tradeList', uid: uid2, price: 1000 }])).body.save.trade.open.find((l) => l.uid === uid2 || l.card?.n === 9100)?.id
        ?? w.value.trade.at(-1).id;
    w.failWrite('eve');
    await assert.rejects(() => w.send('eve', [{ type: 'tradeBuy', id: id2 }]), /written meanwhile/);
    assert.equal(w.value.trade.find((l) => l.id === id2).state, 'open');
    assert.equal(w.value.owed.filter((o) => o.listing === id2).length, 0);
});

test('a bid undone: outbid since, its coins are not owed back; the bid before already paid back, the auction has no top bid', async () => {
    const w = world();
    const db = w.db;
    await w.send('sam', []);
    const id = await db.tradeAdd({ seller: 'sam', name: 'Sam', count: 'ember_fox', card: { id: 'ember_fox', n: 1 }, kind: 'creature', rarity: 'common', price: 100, auction: true, listed: NOW, ends: NOW + 10 * HOUR });
    // ann bids, bob outbids, ann takes her coins back
    await db.tradeBid(id, 'ann', 'Ann', 100, NOW);
    await db.tradeBid(id, 'bob', 'Bob', 200, NOW + 1);
    const refund = w.value.owed.find((o) => o.user === 'ann' && o.what === 'outbid');
    await db.marketOwedDone('ann', [refund.id]);
    // bob's save is never written: ann is not the top bidder again (she would win for nothing)
    await db.tradeUnbid(id, 'bob', 200);
    const l = w.value.trade.find((x) => x.id === id);
    assert.equal(l.bidder, null);
    assert.equal(l.bid, 0);
    // cid bids, dan outbids, cid's save is never written: the coins owed back to cid are not given
    await db.tradeBid(id, 'cid', 'Cid', 300, NOW + 2);
    await db.tradeBid(id, 'dan', 'Dan', 400, NOW + 3);
    assert.equal((await db.marketOwed('cid')).length, 1);
    await db.tradeUnbid(id, 'cid', 300);
    assert.equal((await db.marketOwed('cid')).length, 0);
    assert.equal(w.value.trade.find((x) => x.id === id).bidder, 'dan', 'dan\'s bid stands');
});

test('starting over with more than 200 cards up at the Auction House: none of them, nor their coins, come to the new game', async () => {
    const w = world();
    await rich(w, 'eve');
    const uids = foxes(w, 'eve', 205);
    const r = await w.send('eve', uids.map((uid) => ({ type: 'tradeList', uid, price: 999_999, auction: true, hours: 1 })), NOW + 1000);
    assert.equal(r.body.save.trade.open.length, 205);
    await w.send('eve', [{ type: 'restart' }], NOW + 2000);
    const later = await w.send('eve', [], NOW + 2 * HOUR);
    assert.equal(Object.values(later.body.save.cards).filter((c) => c.id === 'ember_fox').length, 0);
    assert.equal(later.body.save.coins, T.start.coins);
});

test('looks are capped in one request (12, one message): past that nothing is asked of the database', async () => {
    const w = world();
    await rich(w, 'eve');
    let asked = 0;
    const otters = w.db.ottersAt;
    w.db.ottersAt = async (...a) => { asked++; return otters(...a); };
    const r = await w.send('eve', Array.from({ length: 400 }, () => ({ type: 'otterLook' })));
    assert.equal(asked, 12);
    assert.equal(r.body.results.length, 400);
    assert.match(r.body.results[12].error, /Too many/);
    // the same within moves (the save is written)
    asked = 0;
    const m = await w.send('eve', [{ type: 'setting', key: 'speed', value: 2 }, ...Array.from({ length: 20 }, () => ({ type: 'otterLook' }))]);
    assert.equal(m.status, 200);
    assert.equal(asked, 12);
    let sent = 0;
    const send = w.db.feedbackSend;
    w.db.feedbackSend = async (...a) => { sent++; return send(...a); };
    const msg = { type: 'feedbackSend', kind: 'idea', text: 'more fish' };
    const f = await w.send('eve', [msg, msg, msg]);
    assert.equal(sent, 1);
    assert.match(f.body.results[1].error, /Too many/);
});

test('guests are not counted online: they do not make the sparkles grow back sooner', async () => {
    const w = world();
    for (const g of ['g1', 'g2', 'g3', 'g4', 'g5', 'g6', 'g7', 'g8']) {
        await w.send(g, [{ type: 'findLook' }], NOW, false);
        await w.send(g, [{ type: 'shakeLook' }], NOW, false);
    }
    const r = (await w.send('eve', [{ type: 'shakeLook' }], NOW)).body.results[0].result;
    assert.equal(r.online, 1);
    assert.equal(r.respawnMs, 30 * 60000);
});

test('while the Market is switched off its auctions do not end; on again, they get the time it was off', async () => {
    const w = world();
    const db = w.db;
    await w.send('sam', []);
    w.value = { ...w.value, owners: ['own'] };
    const id = await db.tradeAdd({ seller: 'sam', name: 'Sam', count: 'ember_fox', card: { id: 'ember_fox', n: 1 }, kind: 'creature', rarity: 'common', price: 100, auction: true, listed: NOW, ends: NOW + 30 * 60000 });
    await db.tradeBid(id, 'ann', 'Ann', 100, NOW);
    const endsWas = w.value.trade.find((x) => x.id === id).ends;
    await db.switchAdmin('own', 'market', true, NOW + 60000);
    assert.equal(await db.marketSweep(NOW + 2 * HOUR), 0, 'nothing settled while off');
    assert.equal(w.value.trade.find((x) => x.id === id).state, 'open');
    await db.switchAdmin('own', 'market', false, NOW + 60000 + HOUR);
    assert.equal(w.value.trade.find((x) => x.id === id).ends, endsWas + HOUR);
    assert.equal(await db.marketSweep(NOW + 60000 + HOUR + 1000), 0, 'still on: the bidders can bid again');
    assert.equal(await db.marketSweep(endsWas + HOUR + 1), 1);
});
