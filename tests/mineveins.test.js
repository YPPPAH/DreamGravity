// Crystal veins at night in the mine (js/game/mine.js veinsOf, T.mining.veins): a few plain rocks of the day's mine glow
// from 20:00 to 06:00 in Paris, the same for everybody; the hit that breaks one at night takes a crystal more, once.
import test from 'node:test';
import assert from 'node:assert/strict';
import { T } from '../js/data/tuning.js';
import { setFeature } from '../js/data/features.js';
import { CARDS } from '../js/data/cards.js';
import { mineLayout, veinsOf, veinNight, rollVein, rollFinds, round8, depthOf, cellXY, sides, reachedFloor, isRock, hpOf, mineKey, MINE_V, UNIT } from '../js/game/mine.js';
import { swingsFor } from '../js/game/pickaxes.js';
import { nightKey } from '../js/game/night.js';
import { newSave } from '../js/game/save.js';
import { applyOp } from '../js/game/ops.js';
import { playerXpFor, unlockLevel } from '../js/game/player.js';
import { play } from '../server/play.js';
import { memoryDb } from '../server/memory-db.js';

setFeature('mountains', true);
setFeature('nightlife', true);
// March: Paris is UTC+1 (summer time from the 28th)
const NOON = Date.UTC(2027, 2, 10, 11), EVENING = Date.UTC(2027, 2, 10, 22), EARLY = Date.UTC(2027, 2, 10, 2);
const DAY = '2027-03-10';
const ctx = (now) => ({ now, dateKey: new Date(now).toISOString().slice(0, 10) });

test('the veins glow only at night: by day there are none, at night the night\'s own, and none when night life is off', () => {
    assert.equal(veinNight(NOON), null);
    assert.equal(veinNight(EVENING), '2027-03-10');
    assert.equal(veinNight(EARLY), '2027-03-09', 'after midnight: the night that began the evening before');
    assert.equal(veinsOf(DAY, veinNight(NOON)).size, 0);
    setFeature('nightlife', false);
    try { assert.equal(veinNight(EVENING), null); } finally { setFeature('nightlife', true); }
});

test('a night\'s veins: plain rocks of the day\'s mine, none beside another, none by the way in, the same for everybody, others each night', () => {
    const V = T.mining.veins;
    for (const day of ['2027-03-10', '2027-03-11', '2027-07-01']) {
        const lay = mineLayout(day);
        const before = lay.kinds.slice();
        const night = nightKey(Date.parse(`${day}T21:00:00Z`));
        const veins = veinsOf(day, night);
        assert.equal(veins.size, V.count, day);
        for (const i of veins) {
            assert.ok(['stone', 'hard'].includes(lay.kinds[i]), `${day}: ${i} is ${lay.kinds[i]}`);
            assert.ok(depthOf(...cellXY(i)) >= V.from, `${day}: ${i} too near the way in`);
            assert.ok(!round8(i).some((j) => veins.has(j)), `${day}: ${i} beside another`);
        }
        assert.deepEqual([...veinsOf(day, night)], [...veins], 'the same for everybody');
        assert.deepEqual(lay.kinds, before, 'the layout itself is not changed (MINE_V stays)');
        const other = veinsOf(day, nightKey(Date.parse(`${day}T02:00:00Z`)));
        assert.notDeepEqual([...other].sort(), [...veins].sort(), `${day}: the two nights of a day's mine have their own veins`);
    }
    assert.equal(MINE_V, 7, '(4: the rock counted in quarter hits, for the pickaxes; 5: the way down hidden in the first floor; 7: in its room; the veins changed no layout)');
    // what a vein gives: existing cards, a Quartz always, an Amethyst now and then; the same for the same save and cell
    let amethyst = 0;
    for (let cell = 0; cell < 2000; cell++) {
        const r = rollVein(7, DAY, cell);
        assert.ok(r.cards.every((id) => CARDS[id]?.kind === 'material'));
        assert.equal(r.cards.filter((id) => id === 'quartz').length, 1);
        amethyst += r.cards.includes('amethyst') ? 1 : 0;
    }
    assert.ok(amethyst > 120 && amethyst < 290, `${amethyst} of 2000`);
    assert.deepEqual(rollVein(7, DAY, 99), rollVein(7, DAY, 99));
});

test('the move: a vein the server says this player broke at night gives its crystal with the claim, once; a helper\'s claim does not', () => {
    let s = newSave(3, NOON);
    s.player.xp = playerXpFor(unlockLevel('mountains'));
    const night = veinNight(EVENING);
    const [cell, other] = [...veinsOf(DAY, night)];
    const kind = mineLayout(DAY).kinds[cell];
    const plain = rollFinds(s.seed, DAY, cell, kind).cards.length;
    const r = applyOp(s, { type: 'mineHit', done: [[cell, 2]], claims: [[DAY, cell, 2, true]], veins: [[DAY, night, cell]] }, ctx(EVENING));
    s = r.save;
    const f = r.result.finds[0];
    assert.equal(f.glow.length, rollVein(s.seed, DAY, cell).cards.length);
    assert.equal(f.cards.length, plain + f.glow.length);
    assert.ok(s.stacks.quartz >= 1);
    assert.equal(s.mining.veins, 1);
    assert.equal(r.result.xp, T.mining.xp[kind] + T.mining.veins.xp);
    // the same again: taken once
    const again = applyOp(s, { type: 'mineHit', done: [], claims: [[DAY, cell, 2, true]], veins: [[DAY, night, cell]] }, ctx(EVENING));
    assert.equal(again.result.finds.length, 0);
    assert.equal(again.save.mining.veins, 1);
    // a helper's claim (did not break it): nothing at all, vein or not (the last hitter gets the rewards); a cell that is
    // not one of that night's veins: the rock's finds only
    const helper = applyOp(s, { type: 'mineHit', done: [], claims: [[DAY, other, 4 * UNIT, false]], veins: [[DAY, night, other]] }, ctx(EVENING)).result;
    assert.deepEqual([helper.finds.length, helper.xp], [0, 0]);
    const plainRock = mineLayout(DAY).kinds.findIndex((k, i) => k === 'stone' && !veinsOf(DAY, night).has(i));
    const fake = applyOp(s, { type: 'mineHit', done: [], claims: [[DAY, plainRock, 6, true]], veins: [[DAY, night, plainRock]] }, ctx(EVENING)).result.finds[0];
    assert.equal(fake.glow, undefined);
    const otherNight = applyOp(s, { type: 'mineHit', done: [], claims: [[DAY, other, 6, true]], veins: [[DAY, '2027-03-01', other]] }, ctx(EVENING)).result.finds[0];
    assert.equal(otherNight.glow, undefined, 'not a vein of that night');
});

/** A memory database with the cells leading from the way in to `cell` dug out already (so it can be hit). */
function dugTo(value, day, cell) {
    const lay = mineLayout(day);
    const start = reachedFloor(lay, new Map());
    const back = new Map([...start].map((i) => [i, null]));
    const todo = [...start];
    while (todo.length && !back.has(cell)) {
        const i = todo.shift();
        for (const j of sides(i)) if (!back.has(j) && lay.kinds[j] !== 'wall') { back.set(j, i); todo.push(j); }
    }
    const m = value.mine[mineKey(day)] || (value.mine[mineKey(day)] = { cells: {}, by: {} });
    for (let i = back.get(cell); i !== null && !start.has(i); i = back.get(i)) {
        if (isRock(lay.kinds[i])) m.cells[i] = { hits: hpOf(lay.kinds[i]), hp: hpOf(lay.kinds[i]) };
    }
}

test('the server: by day a vein is a plain rock; at night the hit that breaks it takes the crystal, the helper nothing', async () => {
    let value = null;
    const store = { get: () => value, set: (v) => { value = structuredClone(v); } };
    const db = memoryDb(store);
    let seeds = 500;
    const send = (user, ops, now) => play({ user, ops, db, now, seed: () => seeds++ });
    for (const user of ['ana', 'ben']) {
        await send(user, [], NOON);
        const v = structuredClone(value);
        v.saves[user].data.player = { xp: playerXpFor(unlockLevel('mountains')) };
        v.saves[user].data.mining.pick = 'bronze';                // (a vein is stone or hard rock: a Bronze Pickaxe breaks both in full)
        store.set(v);
    }
    const night = veinNight(EVENING);
    const [byDay, atNight] = [...veinsOf(DAY, night)];
    const v = structuredClone(value);
    dugTo(v, DAY, byDay);
    dugTo(v, DAY, atNight);
    store.set(v);
    const lay = mineLayout(DAY);
    // by day: one of tonight's veins broken is a plain rock
    const hp1 = swingsFor('bronze', lay.kinds[byDay]);          // (in swings of a Bronze Pickaxe)
    const d = (await send('ana', [{ type: 'mineHit', hits: [[byDay, hp1]], day: DAY }], NOON)).body.results[0];
    assert.ok(!d.error, d.error);
    assert.equal(d.result.finds.length, 1);
    assert.equal(d.result.finds[0].glow, undefined, 'by day: no crystal');
    // at night: ben gives most of its hits, ana breaks it
    const hp = swingsFor('bronze', lay.kinds[atNight]);
    const b = (await send('ben', [{ type: 'mineHit', hits: [[atNight, hp - 1]], day: DAY }], EVENING)).body.results[0];
    assert.ok(!b.error, b.error);
    assert.equal(b.result.finds.length, 0, 'not given way yet');
    const a = (await send('ana', [{ type: 'mineHit', hits: [[atNight, 5]], day: DAY }], EVENING + 5000)).body.results[0];
    assert.equal(a.result.used, 1);
    const f = a.result.finds.find((x) => x.cell === atNight);
    assert.ok(f?.glow?.length >= 1, JSON.stringify(a.result.finds));
    assert.ok(value.saves.ana.data.stacks.quartz >= 1);
    assert.equal(value.saves.ana.data.mining.veins, 1);
    // ben gave most of its hits, ana broke it: nothing for ben, no rock's finds, no crystal
    const b2 = (await send('ben', [{ type: 'mineHit', hits: [], day: DAY }], EVENING + 6000)).body.results[0];
    assert.equal(b2.result.finds.length, 0);
    assert.ok(!value.saves.ben.data.mining.veins);
    // once: ana's next move gives nothing more for it
    const a2 = (await send('ana', [{ type: 'mineHit', hits: [], day: DAY }], EVENING + 9000)).body.results[0];
    assert.ok(!a2.result.finds.some((x) => x.cell === atNight));
    assert.equal(value.saves.ana.data.mining.veins, 1);
    // a page can not say a vein was broken: what it sends of `veins` is dropped
    const c = (await send('ben', [{ type: 'mineHit', hits: [], day: DAY, veins: [[DAY, night, byDay]] }], EVENING + 12000)).body.results[0];
    assert.ok(!c.error && !value.saves.ben.data.mining.veins);
});
