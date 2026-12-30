// The post box in the Plaza (js/game/trade.js swap*, js/game/ops.js swapOffer/swapAccept, server/play.js): gifts and
// swaps between friends. What is laid down is held by the server; nothing may ever be given twice or lost, whichever
// request fails on the way.
import test from 'node:test';
import assert from 'node:assert/strict';
import { T } from '../js/data/tuning.js';
import { playerXpFor, unlockLevel } from '../js/game/player.js';
import { uidOf, isStack, heldOf } from '../js/game/cards.js';
import { applyOp } from '../js/game/ops.js';
import { newSave, migrate, startOver } from '../js/game/save.js';
import { swapSide, friendHandle, heartsOf } from '../js/game/trade.js';
import { play } from '../server/play.js';
import { memoryDb, heldCards } from '../server/memory-db.js';
import { adminLook } from '../server/admin.js';
import * as N from '../admin/numbers.js';

const NOW = 1_800_000_000_000;
const D = 86400000;
const saveIn = (v, user) => ({ ...v.saves[user].data, cards: heldCards(v, user) });

function world() {
    let value = null;
    const db = memoryDb({ get: () => value, set: (v) => { value = structuredClone(v); } });
    let failWrite = 0;                   // (the next so many save writes fail, as a database can)
    const write = db.write;
    db.write = async (...a) => { if (failWrite > 0) { failWrite--; throw new Error('database: gone'); } return write(...a); };
    const send = (user, ops, now = NOW, verified = !user.startsWith('guest')) => play({ user, verified, ops, db, now, seed: () => 7 });
    const one = async (user, op, now = NOW) => (await send(user, [op], now)).body.results[0];
    // a player of the Market's level, seen in the game (a friend to pick), with cards of their own
    const give = (user, cards, level = unlockLevel('market')) => {
        const v = structuredClone(value);
        const sv = v.saves[user].data;
        sv.cards ??= heldCards(v, user);
        sv.player.xp = playerXpFor(level);
        for (const [id, n] of cards) {
            if (isStack(id)) { sv.stacks[id] = heldOf(sv, id) + n; continue; }
            const card = { id, n, q: { damage: 50, health: 50 }, xp: 0, at: NOW };
            sv.cards[uidOf(card)] = card;
            v.cards.push({ card: id, n, owner: user });
        }
        if (!user.startsWith('guest')) v.seen = { ...(v.seen || {}), [user]: NOW };       // (as findLook: only a confirmed player is seen)
        value = v;
    };
    /** Changes a player's save by hand (a card fed meanwhile, say). */
    const edit = (user, fn) => {
        const v = structuredClone(value);
        const sv = v.saves[user].data;
        sv.cards ??= heldCards(v, user);
        fn(sv);
        value = v;
    };
    const save = (user) => saveIn(value, user);
    const owner = (id, n) => value.cards.find((c) => c.card === id && c.n === n)?.owner;
    const look = async (user, more = {}, now = NOW) => (await one(user, { type: 'swapLook', ...more }, now)).result;
    return { db, send, one, give, edit, save, owner, look, get: () => value, fail: (n = 1) => { failWrite = n; } };
}

/** Every card and fish anywhere: in both saves, held in an offer still open, or owed and not given. Nothing is made or lost. */
function census(w, users) {
    const v = w.get();
    const out = {};
    const add = (id, n = 1) => { out[id] = (out[id] || 0) + n; };
    for (const u of users) {
        const s = w.save(u);
        for (const c of Object.values(s.cards)) add(uidOf(c));
        for (const [id, n] of Object.entries(s.stacks)) add(id, n);
    }
    const side = (x) => { for (const c of x?.cards || []) add(uidOf(c)); for (const [id, n] of Object.entries(x?.stacks || {})) add(id, n); };
    for (const o of v.swaps || []) if (o.state === 'open' && o.live) side(o.give);
    for (const o of v.swaps || []) if (o.state === 'accepted') side(o.give);         // (till its taker's save is written either way)
    for (const r of v.owed || []) if (r.state === 'open') for (const c of r.cards || []) add(isStack(c.id) ? c.id : uidOf(c), isStack(c.id) ? c.count || 1 : 1);
    return Object.fromEntries(Object.entries(out).filter(([, n]) => n > 0).sort());
}

async function two() {
    const w = world();
    for (const u of ['ana', 'ben']) await w.send(u, []);
    w.give('ana', [['ember_fox', 9001], ['cinder_moth', 9002], ['pebble', 5]]);
    w.give('ben', [['fire_salamander', 9003], ['pebble', 2]]);
    return w;
}
const BEN = friendHandle('ben'), ANA = friendHandle('ana');

test('a gift: laid down at once, accepted in the mailbox, the first of the day a heart for both; taken once', async () => {
    const w = await two();
    const before = census(w, ['ana', 'ben']);
    const seen = await w.look('ana', { friends: true });
    assert.deepEqual(seen.friends.map((f) => [f.to, f.name.length > 0]), [[BEN, true]], 'ben, and not ana herself; no account id');
    assert.ok(!JSON.stringify(seen).includes('"ben"'), 'the account id stays on the server');
    let r = await w.one('ana', { type: 'swapOffer', to: BEN, give: { cards: ['ember_fox#9001'], stacks: { pebble: 3 } } });
    assert.ok(r.result?.gift, r.error);
    const id = r.result.id;
    assert.ok(!w.save('ana').cards['ember_fox#9001']);
    assert.equal(w.save('ana').stacks.pebble, 2);
    assert.deepEqual(w.save('ana').swap.sent, [id]);
    assert.deepEqual(census(w, ['ana', 'ben']), before, 'held by the post box: nothing made, nothing lost');
    const mine = await w.look('ana');
    assert.deepEqual(mine.out.map((o) => [o.id, o.kind, o.state]), [[id, 'gift', 'open']]);
    assert.equal(mine.today, 1);
    const box = await w.look('ben');
    assert.deepEqual(box.in.map((o) => [o.id, o.kind, o.give.cards.map(uidOf), o.give.stacks]), [[id, 'gift', ['ember_fox#9001'], { pebble: 3 }]]);
    assert.ok(!('from' in box.in[0]) || typeof box.in[0].from === 'string', 'the sender by name only');
    assert.match((await w.one('ana', { type: 'swapAccept', id })).error, /gone/, 'not hers to take');
    r = await w.one('ben', { type: 'swapAccept', id });
    assert.ok(r.result, r.error);
    assert.equal(r.result.heart, true);
    assert.ok(w.save('ben').cards['ember_fox#9001']);
    assert.equal(w.save('ben').stacks.pebble, 5);
    assert.equal(heartsOf(w.save('ben')), 1);
    assert.equal(w.owner('ember_fox', 9001), 'ben', 'the ledger follows');
    assert.match((await w.one('ben', { type: 'swapAccept', id })).error, /gone/, 'taken once');
    assert.deepEqual(census(w, ['ana', 'ben']), before);
    // ana: told, and her heart, when she comes
    r = await w.send('ana', [], NOW + 1000);
    assert.equal(heartsOf(r.body.save), 1);
    const letter = r.body.save.letters.find((l) => l.kind === 'swap');
    assert.deepEqual(letter.lines.map((x) => x.what).sort(), ['gift', 'heart']);
    assert.equal(r.body.save.letters.filter((l) => l.kind === 'market').length, 0, 'not a Market letter');
    r = await w.send('ana', [], NOW + 2000);
    assert.equal(heartsOf(r.body.save), 1, 'once');
    // a second gift the same day, either way round: no heart more
    r = await w.one('ben', { type: 'swapOffer', to: ANA, give: { stacks: { pebble: 1 } } });
    const id2 = r.result.id;
    r = await w.one('ana', { type: 'swapAccept', id: id2 }, NOW + 3000);
    assert.equal(r.result.heart, false);
    // the next day: a heart again
    r = await w.one('ben', { type: 'swapOffer', to: ANA, give: { stacks: { pebble: 1 } } }, NOW + D);
    r = await w.one('ana', { type: 'swapAccept', id: r.result.id }, NOW + D + 1000);
    assert.equal(r.result.heart, true);
    assert.equal(heartsOf(w.save('ana')), 2);
});

test('a swap: the friend gives what was asked when accepting, and its sender gets it with a letter', async () => {
    const w = await two();
    const before = census(w, ['ana', 'ben']);
    const theirs = (await w.look('ana', { to: BEN })).theirs;
    assert.deepEqual(theirs.cards.map(uidOf), ['fire_salamander#9003']);
    assert.deepEqual(theirs.stacks, { pebble: 2 });
    let r = await w.one('ana', { type: 'swapOffer', to: BEN, give: { cards: ['ember_fox#9001'] }, ask: { cards: ['fire_salamander#9003'], stacks: { pebble: 2 } } });
    assert.equal(r.result.gift, false);
    // ben feeds his salamander meanwhile: what goes is the card as it is when he accepts
    w.edit('ben', (sv) => { sv.cards['fire_salamander#9003'].xp = 77; });
    r = await w.one('ben', { type: 'swapAccept', id: r.result.id });
    assert.equal(r.result.heart, false, 'only gifts give hearts');
    assert.ok(w.save('ben').cards['ember_fox#9001']);
    assert.ok(!w.save('ben').cards['fire_salamander#9003']);
    assert.equal(w.save('ben').stacks.pebble, undefined);
    assert.deepEqual(census(w, ['ana', 'ben']), before);
    r = await w.send('ana', [], NOW + 1000);
    const got = r.body.save.cards['fire_salamander#9003'];
    assert.equal(got.xp, 77, 'the card as it was given');
    assert.equal(r.body.save.stacks.pebble, 7);
    assert.equal(w.owner('fire_salamander', 9003), 'ana');
    assert.deepEqual(r.body.save.letters.find((l) => l.kind === 'swap').lines.map((x) => [x.what, x.got]), [['swap', [['fire_salamander', 1], ['pebble', 2]]]]);
    assert.deepEqual(census(w, ['ana', 'ben']), before);
});

test('taken back, declined, or not answered in time: it comes back to its sender, once', async () => {
    const w = await two();
    const before = census(w, ['ana', 'ben']);
    let r = await w.one('ana', { type: 'swapOffer', to: BEN, give: { cards: ['ember_fox#9001'] } });
    const a = r.result.id;
    r = await w.one('ana', { type: 'swapCancel', id: a });
    assert.ok(r.result, r.error);
    assert.ok(w.save('ana').cards['ember_fox#9001'], 'back at once');
    assert.match((await w.one('ana', { type: 'swapCancel', id: a })).error, /answered already/, 'taken back once');
    assert.match((await w.one('ben', { type: 'swapAccept', id: a })).error, /gone/);
    assert.deepEqual(census(w, ['ana', 'ben']), before);
    assert.equal((await w.look('ana')).today, 0, 'taken back: it does not count');
    // declined
    r = await w.one('ana', { type: 'swapOffer', to: BEN, give: { cards: ['ember_fox#9001'] } });
    const b = r.result.id;
    assert.match((await w.one('ana', { type: 'swapDecline', id: b })).error, /not yours/);
    assert.match((await w.one('ben', { type: 'swapCancel', id: b })).error, /not yours/);
    assert.ok((await w.one('ben', { type: 'swapDecline', id: b })).result);
    assert.match((await w.one('ben', { type: 'swapAccept', id: b })).error, /gone/);
    r = await w.send('ana', [], NOW + 1000);
    assert.ok(r.body.save.cards['ember_fox#9001']);
    assert.deepEqual(r.body.save.letters.filter((l) => l.kind === 'swap').map((l) => l.lines[0].what), ['declined'], 'one taken back is no news');
    assert.deepEqual(census(w, ['ana', 'ben']), before);
    // not answered: back after T.swap.days, by itself
    r = await w.one('ana', { type: 'swapOffer', to: BEN, give: { stacks: { pebble: 4 } } }, NOW + 2000);
    const c = r.result.id;
    assert.equal((await w.look('ben', {}, NOW + T.swap.days * D - 1000)).in.length, 1);
    assert.equal((await w.look('ben', {}, NOW + T.swap.days * D + 3000)).in.length, 0);
    assert.match((await w.one('ben', { type: 'swapAccept', id: c }, NOW + T.swap.days * D + 4000)).error, /gone/);
    r = await w.send('ana', [], NOW + T.swap.days * D + 5000);
    assert.equal(r.body.save.stacks.pebble, 5);
    assert.deepEqual(census(w, ['ana', 'ben']), before);
});

test('who may: a confirmed email, the Market\'s level, a friend who is not yourself; no locked card or one in a team', async () => {
    const w = await two();
    await w.send('guest1', []);
    w.give('guest1', [['ember_fox', 9100]]);
    await w.send('cleo', []);
    w.give('cleo', [['ember_fox', 9200]], unlockLevel('market') - 1);
    assert.match((await w.one('guest1', { type: 'swapOffer', to: BEN, give: { cards: ['ember_fox#9100'] } })).error, /confirmed their email/);
    assert.match((await w.one('cleo', { type: 'swapOffer', to: BEN, give: { cards: ['ember_fox#9200'] } })).error, /open at level/);
    assert.ok(!(await w.look('ana', { friends: true })).friends.some((f) => f.to === friendHandle('cleo')), 'below the level: not a friend to pick');
    assert.ok(!(await w.look('ana', { friends: true })).friends.some((f) => f.to === friendHandle('guest1')), 'a guest is never seen');
    assert.match((await w.one('ana', { type: 'swapOffer', to: ANA, give: { cards: ['ember_fox#9001'] } })).error, /cannot get offers/, 'not to herself');
    assert.match((await w.one('ana', { type: 'swapOffer', to: friendHandle('cleo'), give: { cards: ['ember_fox#9001'] } })).error, /cannot get offers/);
    assert.match((await w.one('ana', { type: 'swapOffer', to: BEN, give: {} })).error, /something to give/);
    assert.match((await w.one('ana', { type: 'swapOffer', to: BEN, give: { cards: ['ember_fox#9001', 'ember_fox#9001'] } })).error, /twice/);
    assert.match((await w.one('ana', { type: 'swapOffer', to: BEN, give: { stacks: { pebble: 6 } } })).error, /You have 5/);
    assert.match((await w.one('ana', { type: 'swapOffer', to: BEN, give: { stacks: { pebble: 0 } } })).error, /From 1/);
    assert.match((await w.one('ana', { type: 'swapOffer', to: BEN, give: { stacks: { ember_fox: 1 } } })).error, /not a fish or material/);
    assert.match((await w.one('ana', { type: 'swapOffer', to: BEN, give: { cards: ['pebble#1'] } })).error, /do not have/);
    assert.ok((await w.one('ana', { type: 'lockCard', uid: 'ember_fox#9001', on: true })).result);
    assert.match((await w.one('ana', { type: 'swapOffer', to: BEN, give: { cards: ['ember_fox#9001'] } })).error, /locked/);
    assert.ok((await w.one('ana', { type: 'setSquad', slot: 0, role: 'c', uid: 'cinder_moth#9002' })).result);
    assert.match((await w.one('ana', { type: 'swapOffer', to: BEN, give: { cards: ['cinder_moth#9002'] } })).error, /team/);
    // asking for one of ben's that is locked, or more than he has
    assert.ok((await w.one('ben', { type: 'lockCard', uid: 'fire_salamander#9003', on: true })).result);
    assert.match((await w.one('ana', { type: 'swapOffer', to: BEN, give: { stacks: { pebble: 1 } }, ask: { cards: ['fire_salamander#9003'] } })).error, /cannot give/);
    assert.match((await w.one('ana', { type: 'swapOffer', to: BEN, give: { stacks: { pebble: 1 } }, ask: { stacks: { pebble: 3 } } })).error, /fewer/);
    assert.equal(w.save('ana').stacks.pebble, 5, 'nothing left her for a refused offer');
    assert.deepEqual(w.get().swaps || [], []);
});

test('what was asked is sold, locked or used meanwhile: accepting is refused, and nothing moves', async () => {
    const w = await two();
    const r = await w.one('ana', { type: 'swapOffer', to: BEN, give: { cards: ['ember_fox#9001'] }, ask: { cards: ['fire_salamander#9003'] } });
    const id = r.result.id;
    const before = census(w, ['ana', 'ben']);
    assert.ok((await w.one('ben', { type: 'lockCard', uid: 'fire_salamander#9003', on: true })).result);
    assert.match((await w.one('ben', { type: 'swapAccept', id })).error, /locked/);
    assert.ok((await w.one('ben', { type: 'lockCard', uid: 'fire_salamander#9003', on: false })).result);
    assert.ok((await w.one('ben', { type: 'setSquad', slot: 0, role: 'c', uid: 'fire_salamander#9003' })).result);
    assert.match((await w.one('ben', { type: 'swapAccept', id })).error, /team/);
    assert.ok((await w.one('ben', { type: 'setSquad', slot: 0, role: 'c', uid: null })).result);
    // sold at the Market meanwhile
    const sold = await w.one('ben', { type: 'tradeList', uid: 'fire_salamander#9003', price: 100 });
    assert.ok(sold.result, sold.error);
    assert.match((await w.one('ben', { type: 'swapAccept', id })).error, /no longer have/);
    assert.ok(!w.save('ben').cards['ember_fox#9001']);
    assert.equal(w.get().swaps[0].state, 'open', 'still waiting: he may get it back and accept');
    assert.ok((await w.one('ben', { type: 'tradeCancel', id: sold.result.id })).result);
    assert.ok((await w.one('ben', { type: 'swapAccept', id })).result);
    assert.deepEqual(census(w, ['ana', 'ben']), before);
});

test('limits: offers a day, and waiting at once', async () => {
    const w = await two();
    w.give('ana', [['pebble', 20]]);
    // T.swap.open wait at once (more than the day allows: 10 a day, 5 waiting)
    const sent = [];
    for (let i = 0; i < T.swap.open; i++) { const r = await w.one('ana', { type: 'swapOffer', to: BEN, give: { stacks: { pebble: 1 } } }); assert.ok(r.result, r.error); sent.push(r.result.id); }
    assert.match((await w.one('ana', { type: 'swapOffer', to: BEN, give: { stacks: { pebble: 1 } } })).error, /waiting already/);
    // taken ones count for the day, not as waiting: T.swap.perDay in a day, then no more till the next
    for (const id of sent) assert.ok((await w.one('ben', { type: 'swapAccept', id })).result);
    for (let i = T.swap.open; i < T.swap.perDay; i++) {
        const r = await w.one('ana', { type: 'swapOffer', to: BEN, give: { stacks: { pebble: 1 } } });
        assert.ok(r.result, r.error);
        assert.ok((await w.one('ben', { type: 'swapAccept', id: r.result.id })).result);
    }
    assert.match((await w.one('ana', { type: 'swapOffer', to: BEN, give: { stacks: { pebble: 1 } } })).error, /today/);
    assert.equal(w.save('ana').stacks.pebble, 25 - T.swap.perDay);
    assert.ok((await w.one('ana', { type: 'swapOffer', to: BEN, give: { stacks: { pebble: 1 } } }, NOW + D)).result, 'the next day: more');
    assert.throws(() => swapSide({ cards: Array.from({ length: T.swap.cards + 1 }, (_, i) => `ember_fox#${i + 1}`) }), /at most/);
});

test('the sender\'s save is not written: the offer never counts, and its things stay theirs', async () => {
    const w = await two();
    const before = census(w, ['ana', 'ben']);
    w.fail();
    await assert.rejects(w.send('ana', [{ type: 'swapOffer', to: BEN, give: { cards: ['ember_fox#9001'] } }]));
    assert.ok(w.save('ana').cards['ember_fox#9001'], 'still hers');
    const o = w.get().swaps[0];
    assert.equal(o.state, 'open');
    // till her save is written again it is on its way: it cannot be taken nor shown
    assert.equal((await w.look('ben')).in.length, 0);
    assert.match((await w.one('ben', { type: 'swapAccept', id: o.id })).error, /on its way/);
    assert.match((await w.one('ana', { type: 'swapCancel', id: o.id })).error, /on its way/);
    assert.equal(w.get().swaps[0].state, 'void', 'her next save written settles it: never sent');
    assert.match((await w.one('ana', { type: 'swapCancel', id: o.id })).error, /answered already/);
    assert.match((await w.one('ben', { type: 'swapAccept', id: o.id })).error, /gone/);
    assert.deepEqual(census(w, ['ana', 'ben']), before);
    assert.equal((await w.look('ana')).today, 0);
});

test('the taker\'s save is not written: they did not get it, it waits again, and is then taken once', async () => {
    const w = await two();
    const before = census(w, ['ana', 'ben']);
    let r = await w.one('ana', { type: 'swapOffer', to: BEN, give: { cards: ['ember_fox#9001'] }, ask: { stacks: { pebble: 2 } } });
    const id = r.result.id;
    w.fail();
    await assert.rejects(w.send('ben', [{ type: 'swapAccept', id }]));
    assert.ok(!w.save('ben').cards['ember_fox#9001']);
    assert.equal(w.save('ben').stacks.pebble, 2);
    assert.equal(w.get().swaps[0].state, 'accepted', 'not known yet');
    assert.match((await w.one('ana', { type: 'swapCancel', id })).error, /answered already/, 'not taken back while it is being taken');
    // ana comes: nothing for her (ben's save does not say he took it)
    r = await w.send('ana', [], NOW + 1000);
    assert.equal(r.body.save.stacks.pebble, 5);
    // ben's next request is written: it was never taken, so it waits again
    await w.send('ben', [], NOW + 2000);
    assert.equal((await w.look('ben', {}, NOW + 3000)).in.length, 1);
    assert.equal(w.get().swaps[0].state, 'open');
    assert.deepEqual(census(w, ['ana', 'ben']), before);
    r = await w.one('ben', { type: 'swapAccept', id }, NOW + 4000);
    assert.ok(r.result, r.error);
    r = await w.send('ana', [], NOW + 5000);
    assert.equal(r.body.save.stacks.pebble, 7);
    assert.deepEqual(census(w, ['ana', 'ben']), before);
    assert.equal(w.get().swaps[0].state, 'done');
});

test('the taker\'s save is written but the settling after it is not: the next look settles it, once', async () => {
    const w = await two();
    const before = census(w, ['ana', 'ben']);
    const r = await w.one('ana', { type: 'swapOffer', to: BEN, give: { cards: ['ember_fox#9001'] }, ask: { stacks: { pebble: 1 } } });
    const settle = w.db.swapSettle;
    w.db.swapSettle = async () => { throw new Error('database: gone'); };
    assert.ok((await w.one('ben', { type: 'swapAccept', id: r.result.id })).result);
    w.db.swapSettle = settle;
    assert.equal(w.get().swaps[0].state, 'accepted');
    assert.deepEqual(census(w, ['ana', 'ben']), { ...before, 'ember_fox#9001': 2, pebble: before.pebble - 1 }, '(the fox counted in ben\'s save and as still held, the pebble on its way to ana)');
    await w.look('ana');
    await w.look('ben');
    assert.equal(w.get().swaps[0].state, 'done');
    await w.send('ana', [], NOW + 1000);
    assert.deepEqual(census(w, ['ana', 'ben']), before);
});

test('starting over: the old game\'s open offers are gone with it; its hearts and the offers it took stay known', async () => {
    const w = await two();
    let r = await w.one('ana', { type: 'swapOffer', to: BEN, give: { cards: ['ember_fox#9001'] } });
    const id = r.result.id;
    r = await w.one('ben', { type: 'swapOffer', to: ANA, give: { stacks: { pebble: 1 } } });
    await w.one('ana', { type: 'swapAccept', id: r.result.id });
    assert.equal(heartsOf(w.save('ana')), 1);
    await w.send('ana', [{ type: 'restart' }], NOW + 1000);
    assert.equal(w.get().swaps.find((o) => o.id === id).state, 'gone');
    assert.match((await w.one('ben', { type: 'swapAccept', id })).error, /gone/);
    assert.equal(heartsOf(w.save('ana')), 1);
    assert.equal(w.save('ana').cards['ember_fox#9001'], undefined);
    const s = startOver({ ...newSave(1, NOW), swap: { sent: [3], took: [4], hearts: 2 } }, newSave(2, NOW));
    assert.deepEqual(s.swap, { sent: [3], took: [4], hearts: 2 });
});

test('the rules alone: a move checked without the server\'s part changes nothing; a save from before has no post box', () => {
    const s = newSave(1, NOW);
    s.player.xp = playerXpFor(unlockLevel('market'));
    s.stacks.pebble = 3;
    const r = applyOp(s, { type: 'swapOffer', to: 'x', give: { stacks: { pebble: 2 } }, verified: true });
    assert.equal(r.result.check, true);
    assert.equal(r.save.stacks.pebble, 3);
    assert.equal(r.save.swap, undefined);
    assert.equal(heartsOf(s), 0);
    const m = migrate({ ...s, swap: { sent: [1, 'x', -2], took: 'no', hearts: -1 } });
    assert.deepEqual(m.swap, { sent: [1], took: [], hearts: 0 });
    // a made-up offer to accept: refused by its id
    assert.throws(() => applyOp(s, { type: 'swapAccept', id: 1, verified: true, offer: { id: 2, give: {}, ask: {} } }), /no such offer/);
});

test('the post box opens with the Market', () => {
    assert.equal(unlockLevel('swap'), unlockLevel('market'));
});

test('the owner\'s stats page sees each trade: who, what each side gave and its worth, and how the others ended', async () => {
    const w = await two();
    w.get().owners = ['ana'];
    // a gift, a swap, and one declined
    let r = await w.one('ana', { type: 'swapOffer', to: BEN, give: { stacks: { pebble: 2 } } });
    assert.ok((await w.one('ben', { type: 'swapAccept', id: r.result.id }, NOW + 1000)).result);
    r = await w.one('ana', { type: 'swapOffer', to: BEN, give: { cards: ['ember_fox#9001'] }, ask: { cards: ['fire_salamander#9003'] } }, NOW + 2000);
    assert.ok((await w.one('ben', { type: 'swapAccept', id: r.result.id }, NOW + 3000)).result);
    r = await w.one('ana', { type: 'swapOffer', to: BEN, give: { cards: ['cinder_moth#9002'] } }, NOW + 4000);
    assert.ok((await w.one('ben', { type: 'swapDecline', id: r.result.id }, NOW + 5000)).result);
    for (const u of ['ana', 'ben']) await w.look(u, {}, NOW + 6000);        // (settled: the taken ones are done)
    const res = await adminLook({ user: 'ana', verified: true, days: 7, now: NOW + 7000, db: w.db });
    assert.equal(res.status, 200);
    const b = JSON.parse(JSON.stringify(res.body)), at = (name) => b.players.findIndex((p) => p.me === (name === 'ana'));
    assert.ok(!JSON.stringify(b.swaps).includes('"ben"') && !JSON.stringify(b.swaps).includes('"ana"'), 'players go out by their number');
    assert.deepEqual(b.swaps.map((o) => [o.kind, o.from, o.to]), [['swap', at('ana'), at('ben')], ['gift', at('ana'), at('ben')]], 'the taken ones, newest first');
    const [swap, gift] = b.swaps;
    assert.deepEqual(swap.give.cards.map(uidOf), ['ember_fox#9001']);
    assert.deepEqual(swap.took.cards.map(uidOf), ['fire_salamander#9003'], 'what the taker gave back');
    assert.deepEqual(gift.give.stacks, { pebble: 2 });
    assert.equal(gift.heart, true, 'the first gift of the day between the two');
    assert.deepEqual(b.swapEnds, { done: 2, declined: 1 });
    assert.deepEqual(b.swapDays, [[new Date(NOW).toISOString().slice(0, 10), 1, 1]]);
    // the page: worth both ways, and who gave and got what
    const t = N.trades(b);
    assert.equal(t[1].gave, N.worthOf({ id: 'pebble' }) * 2);
    assert.equal(t[1].got, 0);
    assert.equal(t[0].got, N.worthOf(swap.took.cards[0]));
    const folk = N.tradeFolk(b);
    assert.deepEqual(folk.map((x) => [x.i, x.n, x.gifts]).sort(), [[at('ana'), 2, 1], [at('ben'), 2, 0]].sort());
    assert.equal(folk.find((x) => x.i === at('ben')).got, t[0].gave + t[1].gave);
    // a game before the database had them: none, and the page says so
    const old = await adminLook({ user: 'ana', verified: true, days: 7, now: NOW + 7000, db: { statsRead: async (...a) => { const raw = await w.db.statsRead(...a); delete raw.swaps; return raw; } } });
    assert.equal(old.body.swaps, undefined);
});

test('a player below the Market\'s level who kept it from before the levels moved is a friend too (bug hunt 5)', async () => {
    const w = await two();
    w.edit('ben', (d) => { d.player.xp = playerXpFor(unlockLevel('market') - 1); d.player.kept = ['market', 'swap']; });
    assert.deepEqual((await w.look('ana', { friends: true })).friends.map((f) => f.to), [BEN]);
    // one who did not keep it: not
    w.edit('ben', (d) => { delete d.player.kept; });
    assert.deepEqual((await w.look('ana', { friends: true })).friends.map((f) => f.to), []);
});
