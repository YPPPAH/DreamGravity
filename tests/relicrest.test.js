// H7 (bug hunt 5's multi-7): a Giant's relic that changes hands (a live trade, the post box, the Market) cannot change
// hands again for T.giantRelics.tradeDays (the owner's pick, 2026-12-31: Giant relics only, 7 days, a warning before),
// so that one relic's bonus is not passed round friends the same day. The card keeps when it came (`traded`); one the
// player found has none. The rules refuse it (js/game/trade.js cantSell, cantSwap, swapShelf), so the server does too.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { T } from '../js/data/tuning.js';
import { CARDS } from '../js/data/cards.js';
import { GIANT_RELICS, isGiantRelic, tradeableAt, resting, arrived, tradeRestMs } from '../js/game/giantrelics.js';
import { cantSell, cantSwap, swapShelf, friendHandle } from '../js/game/trade.js';
import { newSave, validate } from '../js/game/save.js';
import { applyOp } from '../js/game/ops.js';
import { playerXpFor, unlockLevel } from '../js/game/player.js';
import { uidOf } from '../js/game/cards.js';
import { play } from '../server/play.js';
import { memoryDb, heldCards } from '../server/memory-db.js';

const NOW = 1_800_000_000_000;
const DAY = 86400000;
const beard = { id: 'bramble_beard', n: 9101, q: {}, xp: 0, at: NOW };
const sal = { id: 'fire_salamander', n: 9103, q: { damage: 70, health: 70 }, xp: 5, at: NOW };
const ctxAt = (now) => ({ now, dateKey: new Date(now).toISOString().slice(0, 10) });

/** A save at the Market's level, with these cards. */
function holder(cards, seed = 3) {
    const s = newSave(seed, NOW);
    s.player.xp = playerXpFor(Math.max(unlockLevel('market'), unlockLevel('swap')));
    for (const c of cards) s.cards[uidOf(c)] = structuredClone(c);
    return s;
}

test('H7: 7 days, Giant relics only; one found by the player rests not at all, one that came by a trade from when it came', () => {
    assert.equal(T.giantRelics.tradeDays, 7);
    assert.equal(tradeRestMs(), 7 * DAY);
    assert.ok(GIANT_RELICS.length === 8 && GIANT_RELICS.every(isGiantRelic));
    assert.ok(!isGiantRelic('golden_scales') && !isGiantRelic('swift_boots') && !isGiantRelic('fire_salamander'), 'not the treasures, the mine\'s relics, other cards');
    assert.equal(tradeableAt(beard), 0, 'found: free to go');
    const came = arrived(beard, NOW);
    assert.notEqual(came, beard, 'a copy: the card given is left as it is');
    assert.equal(beard.traded, undefined);
    assert.equal(came.traded, NOW);
    assert.equal(tradeableAt(came), NOW + 7 * DAY);
    assert.ok(resting(came, NOW + 7 * DAY - 1) && !resting(came, NOW + 7 * DAY));
    // any other card comes as it is, and never rests
    assert.equal(arrived(sal, NOW), sal);
    assert.equal(tradeableAt({ ...sal, traded: NOW }), 0);
});

test('H7: the save keeps when a Giant relic came; on any other card, or broken, it is dropped; an old relic stays as it was', () => {
    const s = holder([{ ...beard, traded: NOW }, { ...sal, traded: NOW }, { id: 'giants_crown', n: 9104, q: {}, xp: 0, at: NOW, traded: 'soon' }, { id: 'war_horn', n: 9105, q: {}, xp: 0, at: NOW }]);
    s.cards[uidOf({ id: 'golden_scales', n: 9106 })] = { id: 'golden_scales', n: 9106, q: {}, xp: 0, at: NOW, traded: NOW };
    validate(s);
    assert.equal(s.cards[uidOf(beard)].traded, NOW);
    assert.equal(s.cards[uidOf(sal)].traded, undefined);
    assert.equal(s.cards['giants_crown#9104'].traded, undefined);
    assert.equal(s.cards['golden_scales#9106'].traded, undefined, 'a treasure, not a Giant relic');
    assert.deepEqual(s.cards['war_horn#9105'], { id: 'war_horn', n: 9105, q: {}, xp: 0, at: NOW }, 'a relic from before: kept whole, free to go');
});

test('H7: resting, it cannot go to the Market nor to a friend (either side of a swap), nor show on the shelf; after 7 days it can', () => {
    const relic = { ...beard, traded: NOW };
    const s = holder([relic, sal]);
    const none = new Set();
    const day1 = NOW + DAY;
    assert.match(cantSell(s, uidOf(relic), none, day1), /can be traded again in 6 days/);
    assert.match(cantSell(s, uidOf(relic), none, NOW + 7 * DAY - 2 * 3600000), /in 2 hours/);
    assert.match(cantSell(s, uidOf(relic), none, NOW + 7 * DAY - 60000), /in an hour/);
    assert.equal(cantSell(s, uidOf(relic), none, NOW + 7 * DAY), null);
    assert.equal(cantSell(s, uidOf(sal), none, day1), null, 'other cards as before');
    assert.match(cantSwap(s, { cards: [uidOf(relic)], stacks: {} }, none, day1), /traded again/);
    assert.deepEqual(swapShelf(s, none, day1).cards.map(uidOf), [uidOf(sal)]);
    assert.deepEqual(swapShelf(s, none, NOW + 7 * DAY).cards.map(uidOf).sort(), [uidOf(relic), uidOf(sal)].sort());
    // the moves: listed, offered, or asked for in an offer accepted
    const ctx = ctxAt(day1);
    assert.throws(() => applyOp(s, { type: 'tradeList', uid: uidOf(relic), price: 5000, verified: true }, ctx), /can be traded again in 6 days/);
    assert.throws(() => applyOp(s, { type: 'swapOffer', to: 'x', give: { cards: [uidOf(relic)] }, verified: true }, ctx), /can be traded again in 6 days/);
    const offer = { id: 77, give: { cards: [], stacks: { pebble: 1 } }, ask: { cards: [relic], stacks: {} } };
    assert.throws(() => applyOp(s, { type: 'swapAccept', id: 77, offer, verified: true }, ctx), /can be traded again in 6 days/);
    // a week on: all of it goes
    const later = ctxAt(NOW + 7 * DAY);
    assert.ok(applyOp(s, { type: 'tradeList', uid: uidOf(relic), price: 5000, verified: true }, later).result.check);
    assert.ok(applyOp(s, { type: 'swapOffer', to: 'x', give: { cards: [uidOf(relic)] }, verified: true }, later).result.check);
    // found by the player itself: free at once
    const own = holder([beard]);
    assert.ok(applyOp(own, { type: 'tradeList', uid: uidOf(beard), price: 5000, verified: true }, ctx).result.check);
});

test('H7: how it comes marks it: bought, won, swapped or given; what comes back (taken back, not sold) as it was', () => {
    const ctx = ctxAt(NOW + 3 * DAY);
    // bought now at the Auction House
    let s = holder([]);
    s.coins = 1e6;
    let r = applyOp(s, { type: 'tradeBuy', id: 5, verified: true, listing: { id: 5, card: structuredClone(beard), price: 9000 } }, ctx);
    assert.equal(r.save.cards[uidOf(beard)].traded, ctx.now);
    // a swap accepted: what the friend gives
    s = holder([]);
    r = applyOp(s, { type: 'swapAccept', id: 9, offer: { id: 9, give: { cards: [beard, sal], stacks: {} }, ask: { cards: [], stacks: {} } }, settled: { heart: false }, verified: true }, ctx);
    assert.equal(r.save.cards[uidOf(beard)].traded, ctx.now);
    assert.equal(r.save.cards[uidOf(sal)].traded, undefined, 'only a Giant relic');
    // what reaches a player who was away: an auction won, a swap's other side; and one that comes back is not marked
    s = holder([]);
    const old = { ...structuredClone(beard), n: 9201, traded: NOW - 30 * DAY };
    r = applyOp(s, { type: 'marketGot', verified: true, rows: [
        { id: 1, what: 'won', cards: [structuredClone(beard)], item: beard.id, n: beard.n },
        { id: 2, what: 'swap', cards: [{ id: 'war_horn', n: 9202, q: {}, xp: 0, at: NOW }] },
        { id: 3, what: 'back', back: true, listing: 44, cards: [old], item: old.id, n: old.n },
        { id: 4, what: 'swapBack', back: true, cards: [{ id: 'quake_drum', n: 9203, q: {}, xp: 0, at: NOW }] },
    ] }, ctx);
    assert.equal(r.save.cards[uidOf(beard)].traded, ctx.now);
    assert.equal(r.save.cards['war_horn#9202'].traded, ctx.now);
    assert.equal(r.save.cards['bramble_beard#9201'].traded, NOW - 30 * DAY, 'not sold: back as it was');
    assert.equal(r.save.cards['quake_drum#9203'].traded, undefined, 'taken back: never left');
});

// ---- through the real server, as two pages make a live trade (tests/livetrade.test.js does the same)
function world() {
    let value = null;
    const db = memoryDb({ get: () => value, set: (v) => { value = structuredClone(v); } });
    const send = (user, ops, now = NOW) => play({ user, verified: true, ops, db, now, seed: () => 7 });
    const one = async (user, op, now = NOW) => (await send(user, [op], now)).body.results[0];
    const give = (user, cards, now = NOW) => {
        const v = structuredClone(value);
        const sv = v.saves[user].data;
        sv.cards ??= heldCards(v, user);
        sv.player.xp = playerXpFor(Math.max(unlockLevel('swap'), unlockLevel('market')));
        for (const c of cards) {
            sv.cards[uidOf(c)] = structuredClone(c);
            v.cards.push({ card: c.id, n: c.n, owner: user });
        }
        v.seen = { ...(v.seen || {}), [user]: now };
        value = v;
    };
    const save = (user) => ({ ...value.saves[user].data, cards: heldCards(value, user) });
    return { send, one, give, save, get: () => value };
}

test('H7 through the server: a relic traded to a friend cannot be passed on, offered, asked for or put up for 7 days', async () => {
    const w = world();
    for (const u of ['ana', 'ben', 'cy']) await w.send(u, []);
    w.give('ana', [beard]);
    w.give('ben', [sal]);
    w.give('cy', []);
    // Ana, who found it, gives it to Ben for his salamander; he takes it
    const sent = await w.one('ana', { type: 'swapOffer', to: friendHandle('ben'), give: { cards: [uidOf(beard)] }, ask: { cards: [uidOf(sal)] } });
    assert.ok(sent.result, sent.error);
    const took = await w.one('ben', { type: 'swapAccept', id: sent.result.id });
    assert.ok(took.result, took.error);
    assert.equal(w.save('ben').cards[uidOf(beard)].traded, NOW, 'it came to him now');
    const t1 = NOW + 3600000;
    // ... and cannot pass it on (to Cy, or back to Ana), nor put it up at the Market
    const on = await w.one('ben', { type: 'swapOffer', to: friendHandle('cy'), give: { cards: [uidOf(beard)] } }, t1);
    assert.match(on.error, /This relic can be traded again in 7 days\./);
    const listed = await w.one('ben', { type: 'tradeList', uid: uidOf(beard), price: 6000 }, t1);
    assert.match(listed.error, /can be traded again/);
    // a friend is not shown it to ask for, and asking for it is refused
    const look = (await w.one('cy', { type: 'swapLook', to: friendHandle('ben') }, t1)).result;
    assert.ok(!look.theirs.cards.some((c) => c.id === beard.id), 'not on his shelf');
    const asked = await w.one('cy', { type: 'swapOffer', to: friendHandle('ben'), give: { stacks: {} }, ask: { cards: [uidOf(beard)] } }, t1);
    assert.ok(asked.error, 'refused');
    // seven days after it came: it goes again
    const t7 = NOW + 7 * DAY;
    const again = await w.one('ben', { type: 'swapOffer', to: friendHandle('cy'), give: { cards: [uidOf(beard)] } }, t7);
    assert.ok(again.result, again.error);
    const cyTook = await w.one('cy', { type: 'swapAccept', id: again.result.id }, t7 + 1000);
    assert.ok(cyTook.result, cyTook.error);
    assert.equal(w.save('cy').cards[uidOf(beard)].traded, t7 + 1000, 'and rests again with Cy');
    // Ana's salamander came with her next request: a creature, never resting
    const back = await w.send('ana', [], t7);
    assert.ok(back.body.save.cards[uidOf(sal)]);
    assert.equal(back.body.save.cards[uidOf(sal)].traded, undefined);
});

test('H7 on the page: the warning before one goes, the day on a resting one, in the wiki and on the stats page', () => {
    const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
    const swaps = read('js/ui/swaps.js'), swap = read('js/ui/screens/swap.js'), market = read('js/ui/screens/market.js');
    assert.match(swaps, /`This relic can't be traded again for \$\{T\.giantRelics\.tradeDays\} days\.`/, 'the owner\'s words');
    // the trade window (either side), a letter in the mailbox, the Market's sell sheet, a listing, a bid, a purchase
    assert.match(swap, /\.\.\.\[relicRestNote\(giantRelicsIn\(\[\.\.\.s\.mine\.cards, \.\.\.s\.theirs\.cards\]\), 'relic-rest tr-rest'\)\]\.filter\(Boolean\)/);
    assert.match(swaps, /relicRestNote\(giantRelicsIn\(\[\.\.\.\(o\.give\?\.cards \|\| \[\]\), \.\.\.\(o\.ask\?\.cards \|\| \[\]\)\]\)\)/);
    assert.equal((market.match(/relicRestNote\(isGiantRelic\(def\.id\) \? 1 : 0\)/g) || []).length, 3);
    assert.match(market, /isGiantRelic\(def\.id\) \? \[ask, ' ', relicRestText\(1\)\] : ask/);
    // resting: on the trade shelf and the Sell tab, greyed with its day, no tap; on its own sheet, when
    assert.match(swap, /cardEl\(card, \{ size: 'tile', badge: dayOf\(tradeableAt\(card\)\) \}\)/);
    assert.match(market, /button\('Sell', open, \{ cls: 'mk-btn', disabled: \(full && !e\.bazaar\) \|\| !ok \|\| rests, title: rests \? restUntil\(e\.card\) : null \}\)/);
    assert.match(read('js/ui/screens/cards.js'), /resting\(card, now\(\)\) \? h\('p', \{ class: 'plain soft lock-note' \}, restUntil\(card\)\) : null/);
    assert.match(read('js/ui/screens/library.js'), /fact\('Traded: it can be traded again after', big\(`\$\{T\.giantRelics\.tradeDays\} days`\)\)/);
    assert.match(read('admin/parts.js'), /'Giant relics passed on'/);
    assert.match(read('admin/drops.js'), /cannot again for \$\{T\.giantRelics\.tradeDays\} days/);
});

test('H7 on the stats page: the Giant relics that changed hands in the span, traded or sold', async () => {
    const N = await import('../admin/numbers.js');
    const body = {
        swaps: [{ give: { cards: [beard, sal], stacks: { pebble: 3 } }, took: { cards: [{ id: 'war_horn', n: 1 }], stacks: {} } }, { give: { cards: [sal] }, took: {} }],
        sold: [{ card: { id: 'giants_crown', n: 2 } }, { card: sal }],
    };
    assert.deepEqual(N.relicMoves(body), { traded: 2, sold: 1 });
    assert.deepEqual(N.relicMoves({}), { traded: 0, sold: 0 });
    assert.ok(CARDS.giants_crown && CARDS.war_horn);
});
