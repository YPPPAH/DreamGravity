// What the bug hunt of 0.47 found (the nine worst), each kept from coming back: a request that crashes on purpose,
// ids every object has ('constructor'), card ids sent inside a list, prizes paid again, the Forest boss's
// Snowflakes, starting over, a move sent twice, a slow request's write, and a busy sign-in service.
import test from 'node:test';
import assert from 'node:assert/strict';
import { T } from '../js/data/tuning.js';
import { CARDS } from '../js/data/cards.js';
import { play, LOCK_MS } from '../server/play.js';
import { memoryDb } from '../server/memory-db.js';
import { applyOp } from '../js/game/ops.js';
import { newSave, migrate, startOver, PRIZES_KEPT } from '../js/game/save.js';
import { playerXpFor, unlockLevel } from '../js/game/player.js';
import { bossById, bossFight } from '../js/game/forest.js';
import { unitOf, mint, uidOf } from '../js/game/cards.js';
import { makeRng } from '../js/game/rng.js';
import { eventAt } from '../js/game/event.js';
import { createStore } from '../js/ui/store.js';
import { patientFetch } from '../js/ui/cloud.js';

const NOW = 1_800_000_000_000;
const DAY = 86_400_000;

function world() {
    let value = null;
    const db = memoryDb({ get: () => value, set: (v) => { value = structuredClone(v); } });
    let t = NOW;
    // (through JSON, as a request's body comes)
    const send = (user, ops, now = (t += 2000)) => play({ user, verified: true, ops: JSON.parse(JSON.stringify(ops)), db, now, seed: () => 7 });
    const edit = (user, f) => { const v = structuredClone(value); f(v.saves[user].data); value = v; };
    const save = (user) => value.saves[user].data;
    return { db, send, edit, save };
}
/** A player of level 30 (the Market and the River's level), with coins and pebbles. */
async function rich(w, user, coins = 1_000_000) {
    await w.send(user, [{ type: 'openPack', pack: 'starter' }, { type: 'autoSquad' }]);
    w.edit(user, (s) => { s.player.xp = playerXpFor(Math.max(unlockLevel('market'), 30)); s.coins = coins; s.stacks.pebble = 500; });
}

test('a move that crashes the request (a bug, not a rule) is refused alone: the moves before it, a Bazaar order, stand in the save', async () => {
    const w = world();
    await rich(w, 'eve');
    // a move the database crashes on, after a Bazaar order in the same request: the order is the database's, so the
    // save must give up the goods put into it
    const mint0 = w.db.mint;
    w.db.mint = async () => { throw new TypeError('Cannot convert object to primitive value'); };
    w.edit('eve', (s) => { s.packs.starter = 1; });
    const r = await w.send('eve', [{ type: 'bazaarOrder', side: 'sell', item: 'pebble', price: 99_999_999, qty: 500 }, { type: 'openPack', pack: 'starter' }]);
    w.db.mint = mint0;
    assert.equal(r.status, 200);
    assert.ok(r.body.results[0].result, 'the order went through');
    assert.equal(r.body.results[1].error, 'That move went wrong, and was not made.');
    assert.equal(w.save('eve').stacks.pebble ?? 0, 0, 'the pebbles are in the order, not also in the save');
    // taking the order back gives them back once: no more than there were
    const id = r.body.results[0].result.id;
    await w.send('eve', [{ type: 'bazaarCancel', id }]);
    assert.equal(w.save('eve').stacks.pebble, 500);
});

test('a casino round lost is not undone by a move after it that crashes', async () => {
    const w = world();
    await rich(w, 'eve');
    w.edit('eve', (s) => { s.player.xp = playerXpFor(Math.max(unlockLevel('casino'), 30)); s.casino.chips = 1000; });
    const mint0 = w.db.mint;
    w.db.mint = async () => { throw new TypeError('boom'); };
    w.edit('eve', (s) => { s.packs.starter = 1; });
    const r = await w.send('eve', [{ type: 'casinoSlots', bet: 10 }, { type: 'openPack', pack: 'starter' }]);
    w.db.mint = mint0;
    assert.ok(r.body.results[0].result, r.body.results[0].error);
    assert.ok(r.body.results[1].error);
    const won = r.body.results[0].result.win ?? r.body.results[0].result.pay ?? 0;
    assert.equal(w.save('eve').casino.chips, r.body.save.casino.chips, 'the round is in the save written');
    assert.ok(w.save('eve').casino.chips !== 1000 || won === 10, 'the bet was taken (or exactly won back)');
});

test('a card put up at the Auction House, then a move that crashes: the card is listed and gone from the save, not both', async () => {
    const w = world();
    await rich(w, 'eve');
    w.edit('eve', (sv) => { sv.packs.starter = 2; });
    const held = (await w.send('eve', [{ type: 'openPack', pack: 'starter' }])).body.save;
    const squad = new Set(held.squad.flatMap((x) => [x.c, x.e, x.b]));
    const uid = Object.keys(held.cards).find((u) => !squad.has(u));
    const mint0 = w.db.mint;
    w.db.mint = async () => { throw new TypeError('boom'); };
    const r = await w.send('eve', [{ type: 'tradeList', uid, price: 50 }, { type: 'openPack', pack: 'starter' }]);
    w.db.mint = mint0;
    assert.ok(r.body.results[0].result, r.body.results[0].error);
    assert.ok(r.body.results[1].error);
    const after = await w.send('eve', [{ type: 'tradeLook' }]);
    assert.equal(after.body.results[0].result.list.filter((l) => l.mine).length, 1, 'listed');
    assert.equal((await w.send('eve', [])).body.save.cards[uid], undefined, 'and not also kept');
});

test('ids every object has (constructor, toString, __proto__) are no rod, bait, pet, card nor slot: refused, the coins stay whole', async () => {
    const w = world();
    await rich(w, 'eve', 5000);
    w.edit('eve', (s) => { s.fishing.xp = 1e9; });
    const tries = [
        { type: 'buyOtterRod', rod: 'constructor' }, { type: 'buyBait', bait: 'toString' }, { type: 'buyBait', bait: 'constructor', n: 2 },
        { type: 'petFollow', pet: '__proto__' }, { type: 'petFollow', pet: 'constructor' }, { type: 'petTag', pet: 'constructor', tag: null },
        { type: 'petBuy', pet: 'hasOwnProperty' }, { type: 'lockCard', uid: '__proto__', on: true },
        { type: 'setSquad', slot: '__proto__', role: 'constructor', uid: null }, { type: 'casinoRoulette', bets: { __proto__: 5 } },
        { type: 'merchantTrade', visit: 1, offer: 'x', cards: { constructor: 1 } },
    ];
    for (const op of tries) {
        const r = await w.send('eve', [op]);
        assert.ok(r.body.results[0].error, `${JSON.stringify(op)} is refused`);
        assert.equal(r.body.save.coins, 5000);
    }
    assert.equal([].c, undefined, 'nothing was written onto what every list has');
    assert.equal({}.lock, undefined);
    assert.equal(Object.prototype.c, undefined);
    // the rules alone refuse them too (the page plays them first)
    const s = migrate({ ...w.save('eve'), cards: {} });
    assert.throws(() => applyOp(s, { type: 'buyOtterRod', rod: 'constructor' }, { now: NOW }), /not allowed/);
    assert.throws(() => applyOp(s, { type: 'buyBait', bait: 'valueOf' }, { now: NOW }), /not allowed/);
});

test('card ids sent inside a list (["uid"]) are refused: one card cannot be fed many times, nor fill every squad and expedition slot', async () => {
    const w = world();
    await rich(w, 'eve');
    const cards = (await w.send('eve', [])).body.save.cards;
    const creatures = Object.keys(cards).filter((u) => CARDS[cards[u].id].kind === 'creature');
    const [a, b] = creatures;
    const fed = await w.send('eve', [{ type: 'feed', target: a, fodder: [[b], [b], [b]] }]);
    assert.equal(fed.body.results[0].error, 'You do not have that card.');
    for (const op of [{ type: 'setSquad', slot: 1, role: 'c', uid: [a] }, { type: 'startExpedition', tier: T.expedition.tiers[0].id, cards: [[b], [b], [b]] },
        { type: 'feed', target: [a], fodder: [b] }, { type: 'smithSmelt', uid: [a] }, { type: 'tradeList', uid: [a], price: 10 }, { type: 'setLoadout', no: 0, cards: [[a]] }]) {
        assert.ok((await w.send('eve', [op])).body.results[0].error, `${op.type} with a list is refused`);
    }
    assert.ok(cards[b] && (await w.send('eve', [])).body.save.cards[b], 'the card is still there');
});

test('leaderboard prizes: a month of three tabs a day (93) won is kept, so none of them is paid again', () => {
    let s = newSave(1, NOW);
    const days = Array.from({ length: 31 }, (_, i) => new Date(NOW - i * DAY).toISOString().slice(0, 10));
    for (const day of days) for (const board of ['best', 'most', 'mastery']) s = applyOp(s, { type: 'boardPrize', board, day, place: 1 }, { now: NOW }).save;
    for (const day of days) for (const board of ['win', 'net', 'bet']) s = applyOp(s, { type: 'casinoPrize', board, day, place: 1 }, { now: NOW }).save;
    assert.ok(PRIZES_KEPT >= 93);
    s = migrate(s);              // (and through a load)
    for (const day of days) {
        assert.equal(applyOp(s, { type: 'boardPrize', board: 'best', day, place: 1 }, { now: NOW }).result.again, true, `${day} fishing`);
        assert.equal(applyOp(s, { type: 'casinoPrize', board: 'win', day, place: 1 }, { now: NOW }).result.again, true, `${day} casino`);
    }
});

test('the Forest boss gives its Snowflakes in the winter event: the server tells the rules when the boss came', () => {
    const ids = Object.keys(CARDS).filter((id) => CARDS[id].kind === 'creature' && CARDS[id].rarity === 'epic').slice(0, 3);
    const party = ids.map((id, i) => { const c = mint(id, makeRng(i + 1), 1, 0); c.xp = 1e12; return unitOf(c, null, null); });
    const boss = bossById('b2');
    assert.equal(bossFight(boss, 0, party).won, true);
    // a day in the winter event
    let at = Date.UTC(2026, 11, 18, 12);
    assert.ok(eventAt(at)?.boss, 'the winter event has its boss');
    const s = newSave(1, at);
    s.player.xp = playerXpFor(unlockLevel('forest'));
    const op = { type: 'forestClaim', boss: 'b2', attempt: 0, party, start: at - 60_000 };
    const out = applyOp(s, op, { now: at, dateKey: '2026-12-18' }).result;
    assert.ok(out.flakes > 0, 'Snowflakes given');
    // a boss from before the event, claimed in it: none
    at = Date.UTC(2026, 10, 30, 12);
    if (eventAt(at)) return;
    assert.equal(applyOp(s, { ...op, start: at - 30 * DAY }, { now: Date.UTC(2026, 11, 18, 12), dateKey: '2026-12-18' }).result.flakes, 0);
});

test('starting over keeps what was already given: prizes, boss loot and advent doors are not given again', async () => {
    const old = newSave(1, NOW);
    old.fishing.won = ['2027-01-14/best'];
    old.casino.won = ['2027-01-14/win'];
    old.fishing.boardDay = '2027-01-15';
    old.forest.claimed = ['b3.0'];
    old.advent = { year: 2026, days: [1, 2], got: { 1: 'starter', 2: 'starter' } };
    old.profile = { name: 'Eve', look: newSave(2, NOW).profile?.look };
    old.coins = 99_999;
    const s = startOver(old, newSave(9, NOW));
    assert.deepEqual([s.fishing.won, s.casino.won, s.fishing.boardDay, s.forest.claimed, s.advent.days], [['2027-01-14/best'], ['2027-01-14/win'], '2027-01-15', ['b3.0'], [1, 2]]);
    assert.equal(s.coins, T.start.coins, 'the rest is new');
    // on the server: a prize paid before the restart is not paid after it
    const w = world();
    await w.send('eve', []);
    w.edit('eve', (sv) => { sv.fishing.won = ['2027-01-14/best']; });
    const r = await w.send('eve', [{ type: 'restart' }]);
    assert.ok(!r.body.results[0].error);
    assert.deepEqual(w.save('eve').fishing.won, ['2027-01-14/best']);
});

test('a numbered move sent again (its answer was lost) is done once', async () => {
    const w = world();
    await rich(w, 'eve', 10_000);
    const buy = { type: 'buyPack', pack: 'beginner', page: 'pg-one', seq: 0 };
    const first = await w.send('eve', [buy]);
    assert.ok(!first.body.results[0].error, first.body.results[0].error);
    const coins = first.body.save.coins;
    // the page never got that answer: it sends the move again, with the next one
    const again = await w.send('eve', [buy, { ...buy, seq: 1 }]);
    assert.equal(again.body.results[0].again, true);
    assert.ok(!again.body.results[1].error);
    assert.equal(again.body.save.packs.beginner, (first.body.save.packs.beginner || 0) + 1, 'two bought for two moves, not three');
    assert.equal(coins - again.body.save.coins, T.packs.beginner.price);
    // another page's numbers are its own
    assert.ok(!(await w.send('eve', [{ ...buy, page: 'pg-two', seq: 0 }])).body.results[0].again);
    // moves with no number are always done
    assert.ok(!(await w.send('eve', [{ type: 'buyPack', pack: 'beginner' }])).body.results[0].again);
});

test('the page numbers the moves it queues', async () => {
    const calls = [];
    const backend = { user: () => ({ id: 'me' }), play: (ops) => new Promise((answer) => calls.push({ ops, answer })) };
    const st = createStore(newSave(1, Date.now()), backend);
    st.dispatch({ type: 'setting', key: 'speed', value: 2 });
    st.dispatch({ type: 'setting', key: 'speed', value: 1 });
    st.sync();
    await new Promise((r) => setTimeout(r, 5));
    const [a, b] = calls[0].ops;
    assert.equal(typeof a.page, 'string');
    assert.equal(a.page, b.page);
    assert.equal(b.seq, a.seq + 1);
});

test('a request that outlived its lock cannot write over the save another request wrote meanwhile, nor free that one\'s lock', async () => {
    const w = world();
    await w.send('eve', []);
    const a = await w.db.lock('eve', NOW, () => null);
    assert.ok(a);
    const later = NOW + LOCK_MS + 1;
    const b = await w.db.lock('eve', later, () => null);
    assert.ok(b, 'the first lock ran out');
    const { cards, ...rest } = b.data;
    await w.db.unlock('eve', NOW);
    assert.equal(await w.db.lock('eve', later + 1, () => null), null, 'the slow request did not free the new one\'s lock');
    await w.db.write('eve', { ...rest, coins: 777 }, b.rev, {});
    await assert.rejects(() => w.db.write('eve', { ...rest, coins: 1 }, a.rev, {}), /written meanwhile/);
    assert.equal(w.save('eve').coins, 777);
});

test('the sign-in service answering 402 or 429 is passed on as busy (the session is kept); others as they are', async () => {
    const answer = (status) => async () => new Response('{"msg":"x"}', { status });
    const auth = 'https://x.supabase.co/auth/v1/token?grant_type=refresh_token';
    assert.equal((await patientFetch(answer(429))(auth)).status, 503);
    assert.equal((await patientFetch(answer(402))(auth)).status, 503);
    assert.equal((await patientFetch(answer(400))(auth)).status, 400, 'a refused sign-in stays refused');
    assert.equal((await patientFetch(answer(429))('https://x.supabase.co/functions/v1/play')).status, 429, 'only the sign-in service');
    assert.equal((await patientFetch(answer(429))(new Request(auth))).status, 503);
});

test('another player\'s pet word naming what every object has ("constructor.b.h") is no pet', async () => {
    const { readPetWord } = await import('../js/game/pets.js');
    for (const w of ['constructor.b.h', 'tostring.g.f', 'valueof.b.f']) assert.equal(readPetWord(w), null, w);
});
