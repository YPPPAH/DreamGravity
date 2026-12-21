// The museum on the Plaza (js/game/museum.js; its moves in js/game/ops.js; the Hall of Firsts in server/play.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import { T } from '../js/data/tuning.js';
import { CARDS } from '../js/data/cards.js';
import { MUSEUM, MUSEUM_FINDS } from '../js/data/museum.js';
import { FINDS, WINGS, BONES, bonesOf, boxCoins, boxLevel, wishOf, findDust } from '../js/game/museum.js';
import { newSave, migrate } from '../js/game/save.js';
import { applyOp } from '../js/game/ops.js';
import { playerXpFor } from '../js/game/player.js';
import { play } from '../server/play.js';
import { memoryDb } from '../server/memory-db.js';

const T0 = Date.parse('2026-12-21T10:00:00Z');
const HOUR = 3600 * 1000;
const ctxAt = (now) => ({ now, dateKey: new Date(now).toISOString().slice(0, 10) });
function ready(level = T.player.unlocks.museum) {
    const s = newSave(5, T0);
    s.player = { ...s.player, xp: playerXpFor(level) };
    s.stacks = Object.fromEntries(FINDS.map((id) => [id, 2]));
    return s;
}
const give = (s, find, now = T0) => applyOp(s, { type: 'museumGive', find }, ctxAt(now));

test('every find the room draws is a fish or a material, once; each has its picture over its place', () => {
    assert.equal(new Set(FINDS).size, FINDS.length);
    assert.ok(FINDS.every((id) => CARDS[id] && ['fish', 'material'].includes(CARDS[id].kind)));
    const whens = new Set(MUSEUM.props.map((p) => p.when).filter(Boolean));
    for (const id of FINDS) assert.ok(whens.has(`m:${id}`), id);
    for (const w of WINGS) assert.ok(whens.has(`m:${w}`), w);
    for (let n = 0; n <= BONES; n++) assert.ok(whens.has(`m:bones${n}`));
    assert.equal(BONES * T.museum.boneEvery <= FINDS.length, true, 'the dragon can be finished');
});

test('a find given: one taken, kept for good, Stardust by its rarity; not twice; shut before its level', () => {
    let s = ready();
    const id = MUSEUM_FINDS.lake[0];
    const r = give(s, id);
    s = r.save;
    assert.equal(s.stacks[id], 1);
    assert.deepEqual(s.museum.given, [id]);
    assert.equal(r.result.dust, findDust(id));
    assert.ok(findDust(id) > 0);
    assert.throws(() => give(s, id), /already/);
    assert.throws(() => give(s, 'ember_fox'), /does not take/);
    const low = ready(T.player.unlocks.museum - 1);
    assert.throws(() => give(low, id), /opens at level/);
    s.stacks = {};
    assert.throws(() => give(s, MUSEUM_FINDS.lake[1]), /Not enough/);
    assert.deepEqual(migrate(JSON.parse(JSON.stringify(s))).museum.given, [id], 'kept through a reload');
});

test('every tenth find a bone and its pack; a whole wing more Stardust', () => {
    let s = ready();
    const packs = { ...s.packs };
    let wingOut = null;
    for (const [i, id] of MUSEUM_FINDS.stones.concat(MUSEUM_FINDS.gems).entries()) {
        const r = give(s, id);
        s = r.save;
        if (i + 1 === T.museum.boneEvery) assert.deepEqual([r.result.bone, r.result.packs], [1, { [T.museum.bones[0]]: 1 }]);
        if (r.result.wing === 'stones') wingOut = r.result;
    }
    assert.ok(wingOut && wingOut.dust >= T.museum.wingDust);
    assert.equal(bonesOf(s), Math.floor(s.museum.given.length / T.museum.boneEvery));
    assert.equal(s.packs[T.museum.bones[0]], (packs[T.museum.bones[0]] || 0) + bonesOf(s));
});

test('the visitor: one find a day, the same for everybody, for coins', () => {
    const day = ctxAt(T0).dateKey;
    assert.equal(wishOf(day), wishOf(day));
    assert.ok(T.museum.wish.rarities.includes(CARDS[wishOf(day)].rarity));
    let s = ready();
    const id = wishOf(day), coins = s.coins;
    const r = applyOp(s, { type: 'museumWish' }, ctxAt(T0));
    s = r.save;
    assert.deepEqual([s.stacks[id], s.coins - coins, s.museum.given.length], [1, T.museum.wish.coins, 0]);
    assert.throws(() => applyOp(s, { type: 'museumWish' }, ctxAt(T0 + HOUR)), /tomorrow/);
    applyOp(s, { type: 'museumWish' }, ctxAt(T0 + 24 * HOUR));
});

test('the coin box fills with the finds on show, up to a day of it; emptied, it starts again', () => {
    let s = ready();
    assert.throws(() => applyOp(s, { type: 'museumBox' }, ctxAt(T0)), /empty/);
    for (const id of MUSEUM_FINDS.lake.slice(0, 4)) s = give(s, id, T0).save;
    assert.equal(boxCoins(s, T0 + 2 * HOUR), 2 * 4 * T.museum.box.perFind);
    assert.equal(boxCoins(s, T0 + 100 * HOUR), T.museum.box.hours * 4 * T.museum.box.perFind);
    assert.equal(boxLevel(s, T0 + 100 * HOUR), 4);
    const coins = s.coins;
    s = applyOp(s, { type: 'museumBox' }, ctxAt(T0 + 3 * HOUR)).save;
    assert.equal(s.coins - coins, 3 * 4 * T.museum.box.perFind);
    assert.equal(boxCoins(s, T0 + 3 * HOUR), 0);
});

test('the Hall of Firsts: the first confirmed player to give a find is named, never replaced', async () => {
    let value = null;
    const store = { get: () => value, set: (v) => { value = structuredClone(v); } };
    const db = memoryDb(store);
    let seeds = 100;
    const send = (user, ops, now, verified = true) => play({ user, verified, ops, db, now, seed: () => seeds++ });
    const id = MUSEUM_FINDS.gems[0];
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
    const row = look.firsts.find((r) => r.find === id);
    assert.equal(row.me, false);
    const mine = (await send('ana', [{ type: 'museumLook' }], T0 + 5000)).body.results[0].result.firsts.find((r) => r.find === id);
    assert.equal(mine.me, true, 'ana was first of the confirmed players (cy is a guest)');
});
