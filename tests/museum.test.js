// The museum on the Plaza (js/game/museum.js; its moves in js/game/ops.js; the Hall of Firsts in server/play.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import { T } from '../js/data/tuning.js';
import { CARDS } from '../js/data/cards.js';
import { MUSEUM, MUSEUM_DRAWN, MUSEUM_CASES, MUSEUM_LEVELS } from '../js/data/museum.js';
import { THINGS, WINGS, WING_THINGS, BONES, bonesOf, giftPay, wingOf, spareCopy, caseLevel, dragonHeld, dragonHolds, wishesOf, wishDone, visitorLook } from '../js/game/museum.js';
import { isLook } from '../js/game/profile.js';
import { newSave, migrate, startOver } from '../js/game/save.js';
import { applyOp, busyUids } from '../js/game/ops.js';
import { SWITCHES, setLiveOff, offFor } from '../js/data/features.js';
import { playerXpFor } from '../js/game/player.js';
import { uidOf } from '../js/game/cards.js';
import { play } from '../server/play.js';
import { memoryDb } from '../server/memory-db.js';

const T0 = Date.parse('2026-12-21T10:00:00Z');
const HOUR = 3600 * 1000;
const ctxAt = (now) => ({ now, dateKey: new Date(now).toISOString().slice(0, 10) });
function ready(level = T.player.unlocks.museum) {
    const s = newSave(5, T0);
    s.player = { ...s.player, xp: playerXpFor(level) };
    s.stacks = Object.fromEntries(THINGS.filter((id) => ['fish', 'material'].includes(CARDS[id]?.kind)).map((id) => [id, 2]));
    return s;
}
const give = (s, find, now = T0) => applyOp(s, { type: 'museumGive', find }, ctxAt(now));
const card = (id, n, more = {}) => ({ id, n, q: {}, xp: 0, at: 1, ...more });

test('every card and item is in the museum once, but treasures and relics', () => {
    assert.equal(new Set(THINGS).size, THINGS.length);
    for (const c of Object.values(CARDS)) assert.equal(!!wingOf(c.id), c.kind !== 'treasure', c.id);
    for (const [id, it] of Object.entries(T.items)) assert.equal(!!wingOf(id), !it.relic, id);
    assert.equal(wingOf('compass'), null);
    for (const w of ['stones', 'gems', 'lake', 'river']) for (const id of MUSEUM_DRAWN[w]) assert.equal(wingOf(id), w, id);
    assert.deepEqual(WINGS.slice(4), MUSEUM_CASES);
});

test('the room: each fish, stone and gem drawn has its picture, each case its quarters, the dragon its bones', () => {
    const whens = new Set(MUSEUM.props.map((p) => p.when).filter(Boolean));
    for (const w of ['lake', 'river', 'stones', 'gems']) for (const id of MUSEUM_DRAWN[w]) assert.ok(whens.has(`m:${id}`), id);
    for (const w of MUSEUM_CASES) for (let lv = 1; lv <= MUSEUM_LEVELS; lv++) assert.ok(whens.has(`m:${w}-${lv}`), `${w} ${lv}`);
    for (let n = 0; n <= BONES; n++) assert.ok(whens.has(`m:bones${n}`));
    for (const w of MUSEUM_CASES) assert.ok(MUSEUM.places[`${w}_case`], w);
});

test('a fish given: one taken, kept for good, its reward held by the dragon; not twice; shut before its level', () => {
    let s = ready();
    const id = WING_THINGS.lake[0], coins = s.coins, dust = s.dust;
    const r = give(s, id);
    s = r.save;
    assert.equal(s.stacks[id], 1);
    assert.deepEqual(s.museum.given, [id]);
    assert.deepEqual([r.result.coins, r.result.dust], [giftPay(1).coins, giftPay(1).dust]);
    assert.deepEqual([s.coins - coins, s.dust - dust], [0, 0], 'nothing paid at once');
    assert.deepEqual(s.museum.held, giftPay(1), 'the dragon holds it');
    assert.ok(giftPay(1).coins > 0);
    assert.throws(() => give(s, id), /already/);
    assert.throws(() => give(s, 'sunken_crown'), /does not take/);
    assert.throws(() => give(ready(T.player.unlocks.museum - 1), id), /opens at level/);
    s.stacks = {};
    assert.throws(() => give(s, WING_THINGS.lake[1]), /Not enough/);
    assert.deepEqual(migrate(JSON.parse(JSON.stringify(s))).museum.given, [id], 'kept through a reload');
});

test('every gift pays the same whatever it is, a little more each time', () => {
    const g = T.museum.gift;
    assert.deepEqual(giftPay(1), { coins: g.coins + g.coinsPer, dust: g.dust });
    for (let n = 2; n <= THINGS.length; n++) {
        assert.ok(giftPay(n).coins > giftPay(n - 1).coins, `${n}`);
        assert.ok(giftPay(n).dust >= giftPay(n - 1).dust, `${n}`);
    }
    // a rare thing and a junk one, given second, pay alike
    const junk = WING_THINGS.stones.find((id) => CARDS[id].rarity === 'junk'), rare = THINGS.find((id) => CARDS[id]?.kind === 'fish' && CARDS[id].rarity === 'rare');
    let a = give(ready(), WING_THINGS.lake[0]).save, b = structuredClone(a);
    const pa = give(a, junk).result, pb = give(b, rare).result;
    assert.deepEqual([pa.coins, pa.dust], [pb.coins, pb.dust]);
    assert.deepEqual([pa.coins, pa.dust], [giftPay(2).coins, giftPay(2).dust]);
});

test('a creature given: the plainest spare copy; locked, in a team or starred ones are kept', () => {
    let s = ready();
    s.cards = {};
    const plain = card('ember_fox', 7), gold = card('ember_fox', 3, { m: 'gold' }), locked = card('ember_fox', 1, { lock: true }), starred = card('ember_fox', 2, { st: 1 });
    for (const c of [plain, gold, locked, starred]) s.cards[uidOf(c)] = c;
    assert.equal(uidOf(spareCopy(s, 'ember_fox', busyUids(s))), uidOf(plain));
    s = give(s, 'ember_fox').save;
    assert.ok(!s.cards[uidOf(plain)] && s.cards[uidOf(gold)] && s.cards[uidOf(locked)] && s.cards[uidOf(starred)]);
    let t = ready();
    t.cards = { [uidOf(locked)]: locked };
    assert.throws(() => give(t, 'ember_fox'), /No spare/);
    t = ready();
    t.items = { cocoa: 1, compass: 1 };
    t = give(t, 'cocoa').save;
    assert.equal(t.items.cocoa, undefined);
    assert.throws(() => give(t, 'compass'), /does not take/);
});

test('the cases fill by quarters, full only when all is given; the dragon grows with the whole museum', () => {
    let s = ready();
    assert.equal(caseLevel(s, 'nature'), 0);
    const nature = WING_THINGS.nature.filter((id) => s.stacks[id]);
    s = give(s, nature[0]).save;
    assert.equal(caseLevel(s, 'nature'), 1);
    s.museum.given = [...WING_THINGS.nature];
    assert.equal(caseLevel(s, 'nature'), MUSEUM_LEVELS);
    s.museum.given = WING_THINGS.nature.slice(1);
    assert.equal(caseLevel(s, 'nature'), MUSEUM_LEVELS - 1);
    s.museum.given = [...THINGS];
    assert.equal(bonesOf(s), BONES);
    s.museum.given = THINGS.slice(0, Math.ceil(THINGS.length / BONES));
    assert.equal(bonesOf(s), 1);
});

test('a gift pays nothing at once: its rewards stack on the dragon, gift after gift', () => {
    let s = ready();
    const coins = s.coins, dust = s.dust;
    assert.deepEqual(s.museum.held, { coins: 0, dust: 0 }, 'a new save: nothing held');
    assert.equal(dragonHolds(s), false);
    const [a, b, c] = WING_THINGS.lake;
    s = give(s, a).save;
    s = give(s, b).save;
    const r = give(s, c);
    s = r.save;
    const want = { coins: giftPay(1).coins + giftPay(2).coins + giftPay(3).coins, dust: giftPay(1).dust + giftPay(2).dust + giftPay(3).dust };
    assert.deepEqual([s.coins, s.dust], [coins, dust], 'no coins nor Stardust yet');
    assert.deepEqual(s.museum.held, want);
    assert.deepEqual(dragonHeld(s), want);
    assert.deepEqual(r.result, { find: c, coins: giftPay(3).coins, dust: giftPay(3).dust, held: want }, 'each pays what it paid before');
    assert.ok(dragonHolds(s));
    assert.deepEqual(migrate(JSON.parse(JSON.stringify(s))).museum.held, want, 'kept through a reload');
});

test('a claim pays all the dragon holds, once, and empties it; with nothing held it is refused', () => {
    let s = ready();
    assert.throws(() => applyOp(s, { type: 'museumClaim' }, ctxAt(T0)), /holds nothing/, 'nothing given yet');
    s = give(give(s, WING_THINGS.lake[0]).save, WING_THINGS.gems[0]).save;
    const held = { ...s.museum.held }, coins = s.coins, dust = s.dust;
    const r = applyOp(s, { type: 'museumClaim' }, ctxAt(T0 + 1000));
    s = r.save;
    assert.deepEqual(r.result, held);
    assert.deepEqual([s.coins - coins, s.dust - dust], [held.coins, held.dust]);
    assert.deepEqual(s.museum.held, { coins: 0, dust: 0 });
    assert.equal(dragonHolds(s), false);
    assert.throws(() => applyOp(s, { type: 'museumClaim' }, ctxAt(T0 + 2000)), /holds nothing/, 'paid once');
    // the next gift starts a new stack
    s = give(s, WING_THINGS.lake[1]).save;
    assert.deepEqual(s.museum.held, giftPay(3));
    // a save below the museum's level is refused, whatever it holds
    const low = ready(T.player.unlocks.museum - 1);
    low.museum.held = { coins: 50, dust: 1 };
    assert.throws(() => applyOp(low, { type: 'museumClaim' }, ctxAt(T0)), /opens at level/);
});

test('the dragon\'s stack in a save: cleaned when loaded, and gone with a start-over (the old game\'s coins are)', () => {
    const s = ready();
    s.museum.held = { coins: 120, dust: 3 };
    for (const [bad, want] of [[{ coins: -5, dust: 1.5 }, { coins: 0, dust: 0 }], ['lots', { coins: 0, dust: 0 }], [{ coins: 7 }, { coins: 7, dust: 0 }]]) {
        const t = JSON.parse(JSON.stringify(s));
        t.museum.held = bad;
        assert.deepEqual(migrate(t).museum.held, want, JSON.stringify(bad));
    }
    const fresh = startOver(s, newSave(9, T0 + 1000));
    assert.deepEqual(fresh.museum.held, { coins: 0, dust: 0 });
});

test('the visitors: each wants a different find a day, the same for everybody; each once a day; a new look each day; the dragon holds their pay', () => {
    const day = ctxAt(T0).dateKey, next = ctxAt(T0 + 24 * HOUR).dateKey;
    const wishes = wishesOf(day);
    assert.equal(wishes.length, T.museum.wish.visitors);
    assert.equal(new Set(wishes).size, wishes.length);
    assert.deepEqual(wishesOf(day), wishes);
    for (const id of wishes) assert.ok(T.museum.wish.rarities.includes(CARDS[id].rarity));
    for (let i = 0; i < wishes.length; i++) {
        assert.ok(isLook(visitorLook(day, i)), visitorLook(day, i));
        assert.equal(visitorLook(day, i), visitorLook(day, i));
        assert.ok(MUSEUM.places[['visitor', 'visitor2', 'visitor3'][i]], 'their places in the room');
    }
    assert.ok([0, 1, 2].some((i) => visitorLook(day, i) !== visitorLook(next, i)), 'new looks the next day');
    let s = ready();
    const coins = s.coins, dust = s.dust, W = T.museum.wish;
    const r = applyOp(s, { type: 'museumWish', n: 1 }, ctxAt(T0));
    s = r.save;
    assert.deepEqual([s.stacks[wishes[1]], s.museum.given.length], [1, 0], 'one taken, not into the museum');
    assert.deepEqual([s.coins, s.dust], [coins, dust], 'nothing paid at once');
    assert.deepEqual(s.museum.held, { coins: W.coins, dust: W.dust }, 'the dragon holds it');
    assert.deepEqual(r.result, { find: wishes[1], coins: W.coins, dust: W.dust, held: { coins: W.coins, dust: W.dust } });
    assert.ok(wishDone(s, day, 1) && !wishDone(s, day, 0));
    assert.throws(() => applyOp(s, { type: 'museumWish', n: 1 }, ctxAt(T0 + HOUR)), /tomorrow/);
    s = applyOp(s, { type: 'museumWish', n: 0 }, ctxAt(T0 + HOUR)).save;
    s = give(s, WING_THINGS.gems[0]).save;
    s = applyOp(s, { type: 'museumWish', n: 2 }, ctxAt(T0 + HOUR)).save;
    assert.deepEqual(s.museum.wish, { day, done: [1, 0, 2] });
    assert.deepEqual(s.museum.held, { coins: 3 * W.coins + giftPay(1).coins, dust: 3 * W.dust + giftPay(1).dust }, 'with a gift\'s, on one stack');
    assert.throws(() => applyOp(s, { type: 'museumWish', n: 3 }, ctxAt(T0)), /no such visitor/);
    assert.throws(() => applyOp(s, { type: 'museumWish' }, ctxAt(T0)), /no such visitor/);
    assert.deepEqual(migrate(JSON.parse(JSON.stringify(s))).museum.wish, s.museum.wish, 'kept through a reload');
    const got = applyOp(s, { type: 'museumClaim' }, ctxAt(T0 + 2 * HOUR));
    assert.deepEqual([got.save.coins - coins, got.save.dust - dust], [3 * W.coins + giftPay(1).coins, 3 * W.dust + giftPay(1).dust], 'claimed at the dragon');
    const t = applyOp(s, { type: 'museumWish', n: 1 }, ctxAt(T0 + 24 * HOUR)).save;
    assert.deepEqual(t.museum.wish, { day: next, done: [1] });
    // a visitor wants nothing of one who does not have it
    const none = ready();
    for (const id of wishes) delete none.stacks[id];
    assert.throws(() => applyOp(none, { type: 'museumWish', n: 0 }, ctxAt(T0)), /Not enough/);
});

test('the visitors in a save: one of when there was one visitor, and one of when they were out by mistake (0.47.102 to 0.47.125), still load', () => {
    const day = ctxAt(T0).dateKey;
    // a day alone: when there was one visitor, the first had theirs that day
    const old = JSON.parse(JSON.stringify(ready()));
    old.museum = { given: [], wish: day, box: 5 };
    assert.deepEqual(migrate(old).museum, { given: [], firsts: [], wish: { day, done: [0] }, held: { coins: 0, dust: 0 } });
    // no `wish` at all, something held: none given yet, the stack kept
    const out = JSON.parse(JSON.stringify(ready()));
    out.museum = { given: [WING_THINGS.lake[0]], firsts: [], held: { coins: 40, dust: 1 } };
    assert.deepEqual(migrate(out).museum, { given: [WING_THINGS.lake[0]], firsts: [], wish: { day: '', done: [] }, held: { coins: 40, dust: 1 } });
    // bad fields cleaned: a visitor who is not there, a day that is not one
    const bad = JSON.parse(JSON.stringify(ready()));
    bad.museum = { given: [], firsts: [], wish: { day, done: [0, 7, -1, 'x', 0] } };
    assert.deepEqual(migrate(bad).museum.wish, { day, done: [0] });
    bad.museum.wish = { day: 'soon', done: [1] };
    assert.deepEqual(migrate(bad).museum.wish, { day: '', done: [] });
    assert.ok(SWITCHES.some((w) => w.id === 'museumwish' && w.parent === 'museum'), 'their own switch, under the museum\'s');
});

test('the museum switched off by the owner: no gift is taken, but what the dragon holds is still paid', (t) => {
    t.after(() => setLiveOff([]));
    const s = give(ready(), WING_THINGS.lake[0]).save;
    setLiveOff(['museum']);
    assert.equal(offFor({ type: 'museumGive' })?.id, 'museum');
    assert.equal(offFor({ type: 'museumWish' })?.id, 'museum');
    assert.equal(offFor({ type: 'museumClaim' }), null);
    assert.throws(() => give(s, WING_THINGS.lake[1]), /temporarily unavailable/);
    assert.deepEqual(applyOp(s, { type: 'museumClaim' }, ctxAt(T0)).result, giftPay(1));
});

test('the server: a gift and a visitor\'s find held, then claimed (the moves are let through)', async () => {
    let value = null;
    const store = { get: () => value, set: (v) => { value = structuredClone(v); } };
    const db = memoryDb(store);
    let seeds = 300;
    const send = (ops, now) => play({ user: 'ana', verified: true, ops, db, now, seed: () => seeds++ });
    const id = WING_THINGS.gems[0];
    await send([], T0);
    const v = structuredClone(store.get());
    v.saves.ana.data.player.xp = playerXpFor(T.player.unlocks.museum);
    v.saves.ana.data.stacks[id] = 1;
    store.set(v);
    const given = await send([{ type: 'museumGive', find: id }], T0 + 1000);
    assert.equal(given.body.results[0].error, undefined);
    assert.deepEqual(given.body.save.museum.held, giftPay(1));
    const coins = given.body.save.coins, dust = given.body.save.dust;
    // a visitor's find: let through, its pay on the same stack
    const wish = wishesOf(ctxAt(T0 + 1500).dateKey)[0], w = structuredClone(store.get());
    w.saves.ana.data.stacks[wish] = (w.saves.ana.data.stacks[wish] || 0) + 1;
    store.set(w);
    const wished = await send([{ type: 'museumWish', n: 0 }], T0 + 1500);
    assert.equal(wished.body.results[0].error, undefined);
    const both = { coins: giftPay(1).coins + T.museum.wish.coins, dust: giftPay(1).dust + T.museum.wish.dust };
    assert.deepEqual(wished.body.save.museum.held, both);
    assert.deepEqual([wished.body.save.coins, wished.body.save.dust], [coins, dust], 'nothing paid at once');
    const got = await send([{ type: 'museumClaim' }], T0 + 2000);
    assert.equal(got.body.results[0].error, undefined);
    assert.deepEqual(got.body.results[0].result, both);
    assert.deepEqual([got.body.save.coins - coins, got.body.save.dust - dust], [both.coins, both.dust]);
    assert.deepEqual(got.body.save.museum.held, { coins: 0, dust: 0 });
    assert.match((await send([{ type: 'museumClaim' }], T0 + 3000)).body.results[0].error, /holds nothing/);
});

test('the Hall of Firsts: the first confirmed player to give a thing is named, never replaced', async () => {
    let value = null;
    const store = { get: () => value, set: (v) => { value = structuredClone(v); } };
    const db = memoryDb(store);
    let seeds = 100;
    const send = (user, ops, now, verified = true) => play({ user, verified, ops, db, now, seed: () => seeds++ });
    const id = WING_THINGS.gems[0];
    for (const u of ['ana', 'ben', 'cy']) {
        await send(u, [], T0);
        const v = structuredClone(store.get());
        v.saves[u].data.player.xp = playerXpFor(T.player.unlocks.museum);
        v.saves[u].data.stacks[id] = 1;
        store.set(v);
    }
    const guest = await send('cy', [{ type: 'museumGive', find: id }], T0 + 1000, false);
    assert.equal(guest.body.results[0].error, undefined);
    await send('ana', [{ type: 'museumGive', find: id }], T0 + 2000);
    await send('ben', [{ type: 'museumGive', find: id }], T0 + 3000);
    const look = (await send('ben', [{ type: 'museumLook' }], T0 + 4000)).body.results[0].result;
    assert.equal(look.firsts.find((r) => r.find === id).me, false);
    const mine = (await send('ana', [{ type: 'museumLook' }], T0 + 5000)).body.results[0].result.firsts.find((r) => r.find === id);
    assert.equal(mine.me, true, 'ana was first of the confirmed players (cy is a guest)');
});

test('a numbered card: the copy picked is the one given, if it may be', () => {
    let s = ready();
    s.cards = {};
    const plain = card('ember_fox', 7), gold = card('ember_fox', 3, { m: 'gold' }), locked = card('ember_fox', 1, { lock: true });
    for (const c of [plain, gold, locked]) s.cards[uidOf(c)] = c;
    assert.throws(() => applyOp(s, { type: 'museumGive', find: 'ember_fox', uid: uidOf(locked) }, ctxAt(T0)), /No spare/);
    assert.throws(() => applyOp(s, { type: 'museumGive', find: 'ember_fox', uid: 'nope#1' }, ctxAt(T0)), /not yours/);
    s = applyOp(s, { type: 'museumGive', find: 'ember_fox', uid: uidOf(gold) }, ctxAt(T0)).save;
    assert.ok(!s.cards[uidOf(gold)] && s.cards[uidOf(plain)]);
});

test('the first giver of a thing: paid its reward again twice, by one letter for all such gifts until claimed', async () => {
    let value = null;
    const store = { get: () => value, set: (v) => { value = structuredClone(v); } };
    const db = memoryDb(store);
    let seeds = 200;
    const send = (user, ops, now) => play({ user, verified: true, ops, db, now, seed: () => seeds++ });
    const [a, b] = WING_THINGS.gems;
    for (const u of ['ana', 'ben']) {
        await send(u, [], T0);
        const v = structuredClone(store.get());
        v.saves[u].data.player.xp = playerXpFor(T.player.unlocks.museum);
        v.saves[u].data.stacks[a] = 1;
        v.saves[u].data.stacks[b] = 1;
        store.set(v);
    }
    await send('ana', [{ type: 'museumGive', find: a }], T0 + 1000);
    const r = await send('ana', [{ type: 'museumGive', find: b }], T0 + 2000);
    const mine = r.body.save.letters.filter((l) => l.kind === 'museumFirst');
    const want = (giftPay(1).coins + giftPay(2).coins) * T.museum.first;
    assert.deepEqual([mine.length, mine[0].n, mine[0].coins, mine[0].finds], [1, 2, want, [a, b]]);
    const coins = r.body.save.coins;
    const got = await send('ana', [{ type: 'claimLetter', at: mine[0].at, kind: 'museumFirst' }], T0 + 3000);
    assert.equal(got.body.save.coins - coins, want);
    const late = await send('ben', [{ type: 'museumGive', find: a }], T0 + 4000);
    assert.equal(late.body.save.letters.filter((l) => l.kind === 'museumFirst').length, 0, 'the second giver gets no such prize');
    assert.ok((await send('ana', [{ type: 'museumFirst', find: a }], T0 + 5000)).body.results[0].error, 'a page cannot send it');
});
