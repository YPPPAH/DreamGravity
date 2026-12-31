// The deep floors' items (js/game/mineitems.js; their numbers: T.mining.kit after the supplies): made at the tool shed of
// a find of a floor below and one thing from outside the mine; the Flare's light shared through the floor's own rock (no
// new table), the Rope Ladder, the Warp Stone, the Miner's Tonic, the Echo Bell, the Lucky Brew used where the player is;
// the Drill's straight tunnel and the Blasting Charge's wide blast broken by the server as dynamite's rock is.
// (Approved by the user, 2026-12-26.)
import test from 'node:test';
import assert from 'node:assert/strict';
import { T } from '../js/data/tuning.js';
import { CARDS } from '../js/data/cards.js';
import { setFeature } from '../js/data/features.js';
import { mineLayout, geoOf, canHit, reachedFloor, cellXY, newMining, isRock, hpAt, hardAt, lastFloor, gotKey } from '../js/game/mine.js';
import { DEEP_ITEMS, USE_KINDS, BLAST_KINDS, FLARE_CELL, drillCells, fortuneAt, bellOn, tonicTimes, runs } from '../js/game/mineitems.js';
import { blastCells, blastSize, toolCells, KIT_NAMES, blastHard, tooHardFor } from '../js/game/minework.js';
import { swingHits, swingCut } from '../js/game/pickaxes.js';
import { MINE_FINDS } from '../js/game/minelog.js';
import { newSave, validate } from '../js/game/save.js';
import { applyOp } from '../js/game/ops.js';
import { treasurePct } from '../js/game/event.js';
import { playerXpFor, unlockLevel } from '../js/game/player.js';
import { play } from '../server/play.js';
import { memoryDb } from '../server/memory-db.js';

setFeature('mountains', true);
const NOW = Date.UTC(2027, 2, 10, 12);
const DAY = '2027-03-10';
const ctx = (now = NOW) => ({ now, dateKey: new Date(now).toISOString().slice(0, 10) });
const K = T.mining.kit;
/** A player of the Mountains, `down` floors climbed today, holding `kit`. */
const miner = (kit = {}, down = 1, pick = 'orichalcum') => {
    const s = newSave(5, NOW);
    s.player.xp = playerXpFor(unlockLevel('mountains'));
    s.mining = { ...newMining(), pick, kit: { ...kit }, ...(down > 1 ? { down: { [DAY]: down } } : {}) };
    return s;
};
const use = (s, kind, floor = 1, now = NOW) => applyOp(s, { type: 'mineUse', kind, floor, day: DAY }, ctx(now));
/** A shared mine of players (each: [down, kit]), on the stand-in database. */
async function world(users) {
    let value = null;
    const store = { get: () => value, set: (v) => { value = structuredClone(v); } };
    const db = memoryDb(store);
    let seeds = 900;
    const send = (user, ops, now = NOW) => play({ user, ops, db, now, seed: () => seeds++ });
    for (const [user, [down, kit]] of Object.entries(users)) {
        await send(user, []);
        const v = structuredClone(value);
        v.saves[user].data.player = { xp: playerXpFor(unlockLevel('mountains')) };
        v.saves[user].data.mining = { ...newMining(), pick: 'orichalcum', kit, down: { [DAY]: down } };
        store.set(v);
    }
    const res = async (user, op, now = NOW) => (await send(user, [op], now)).body.results[0];
    return { res, get: () => value };
}

test('the deep items: made at the tool shed of a deep find and one thing from outside the mine (a sink), held as counts', () => {
    const mined = new Set([...MINE_FINDS, ...Object.keys(T.mining.smelt)]);
    const deep = new Set(['moonstone', 'adamantite', 'sunstone', 'void_crystal', 'cobalt_ingot', 'platinum_ingot', 'orichalcum_ingot', 'starmetal_ingot', 'starmetal_ore']);
    assert.deepEqual(DEEP_ITEMS.toSorted(), [...USE_KINDS, 'drill', 'charge'].toSorted(), 'each used or thrown');
    for (const id of DEEP_ITEMS) {
        const k = K[id];
        assert.ok(k && k.makes === 1, id);
        assert.ok(KIT_NAMES[id], `${id}: a name`);
        const needs = Object.keys(k.needs);
        assert.ok(deep.has(needs[0]), `${id}: first a deep find (${needs[0]})`);
        const outside = needs.filter((n) => !mined.has(n));
        assert.equal(outside.length, 1, `${id}: one thing from outside the mine (${outside})`);
        for (const n of needs) assert.ok(CARDS[n], `${id}: ${n} is a card`);
    }
    // made as a support is: the recipe taken, one more held, kept by the save
    const s0 = miner();
    for (const [id, n] of Object.entries(K.ladder.needs)) s0.stacks[id] = n;
    const s = applyOp(s0, { type: 'kitMake', kind: 'ladder' }, ctx()).save;
    assert.equal(s.mining.kit.ladder, 1);
    for (const id of Object.keys(K.ladder.needs)) assert.ok(!s.stacks[id], `${id} used`);
    assert.throws(() => applyOp(s, { type: 'kitMake', kind: 'ladder' }, ctx()), /It takes/);
    assert.deepEqual(validate(structuredClone(s)).mining.kit, s.mining.kit, 'kept by the save');
});

test('the Rope Ladder: down to the deepest floor reached today, at once; refused where it goes nowhere deeper', () => {
    let s = miner({ ladder: 3 }, 4);
    const r = use(s, 'ladder', 1);
    assert.deepEqual([r.result.to, r.save.mining.kit.ladder], [4, 2]);
    assert.equal(use(s, 'ladder', 2).result.to, 4, 'from any floor above it');
    assert.throws(() => use(s, 'ladder', 4), /as deep as you went today/);
    assert.throws(() => use(miner({ ladder: 1 }), 'ladder', 1), /Climb down a floor first/);
    // yesterday's climb does not count, and a used one is gone
    s = miner({ ladder: 1 }, 1);
    s.mining.down = { '2027-03-09': 5 };
    assert.throws(() => use(s, 'ladder', 1), /Climb down a floor first/);
    s = use(miner({ ladder: 1 }, 3), 'ladder', 1).save;
    assert.equal(s.mining.kit.ladder, undefined);
    assert.throws(() => use(s, 'ladder', 1), /You have no Rope Ladder/);
    // not on a floor the player has not climbed down to, nor with another day's mine
    assert.throws(() => use(miner({ ladder: 1 }, 2), 'ladder', 3), /hidden/);
    assert.throws(() => applyOp(miner({ ladder: 1 }, 3), { type: 'mineUse', kind: 'ladder', floor: 1, day: '2027-03-09' }, ctx()), /new mine/);
});

test('the Warp Stone: used up, nothing else (the page takes the player to the rope); not a thing put down or thrown', () => {
    const r = use(miner({ warp: 2 }, 3), 'warp', 3);
    assert.deepEqual(r.result, { kind: 'warp', floor: 3 });
    assert.equal(r.save.mining.kit.warp, 1);
    assert.throws(() => applyOp(miner({ warp: 1 }), { type: 'mineUse', kind: 'support', floor: 1, day: DAY }, ctx()), /cannot be used here/);
    assert.throws(() => applyOp(miner({ warp: 1 }), { type: 'mineHit', hits: [], blast: 5, tool: 'warp' }, ctx()), /not a way to dig/);
});

test('the Miner\'s Tonic: swings count x2 for 10 minutes, on the server\'s count too; used again it runs longer, up to an hour', () => {
    const lay = mineLayout(DAY, 1);
    const cell = lay.kinds.findIndex((k) => k === 'stone');
    let s = miner({ tonic: 9 }, 1, 'bronze');
    const one = swingHits(s, new Map(), cell, lay, NOW);
    assert.ok(one > 0);
    s = use(s, 'tonic', 1).save;
    assert.equal(s.mining.tonic, NOW + K.tonic.ms);
    assert.equal(tonicTimes(s, NOW + 1), K.tonic.times);
    assert.equal(swingHits(s, new Map(), cell, lay, NOW + 1), one * K.tonic.times);
    assert.equal(swingHits(s, new Map(), cell, lay, NOW + K.tonic.ms), one, 'over at its time');
    for (let k = 2; k <= K.tonic.most / K.tonic.ms; k++) s = use(s, 'tonic', 1).save;
    assert.equal(s.mining.tonic, NOW + K.tonic.most);
    assert.throws(() => use(s, 'tonic', 1), /enough tonic/);
    assert.equal(s.mining.kit.tonic, 9 - K.tonic.most / K.tonic.ms, 'a refused one is kept');
    assert.equal(validate(structuredClone(s)).mining.tonic, s.mining.tonic, 'kept by the save');
});

test('the server: a swing under the Miner\'s Tonic counts twice on the shared rock', async () => {
    const lay = mineLayout(DAY, 3);
    const reach = reachedFloor(lay, new Map());
    const cells = lay.kinds.map((k, i) => i).filter((i) => isRock(lay.kinds[i]) && canHit(lay, new Map(), i, reach)).sort((a, b) => hpAt(lay, b) - hpAt(lay, a));
    const w = await world({ ana: [3, { tonic: 1 }] });
    const a = await w.res('ana', { type: 'mineHit', hits: [[cells[0], 1]], day: DAY, floor: 3 });
    assert.ok(!a.error, a.error);
    const plain = a.result.done[0][1];
    assert.ok(!(await w.res('ana', { type: 'mineUse', kind: 'tonic', floor: 3, day: DAY }, NOW + 1000)).error);
    const b = await w.res('ana', { type: 'mineHit', hits: [[cells[1], 1]], day: DAY, floor: 3 }, NOW + 60e3);
    assert.ok(!b.error, b.error);
    assert.ok(2 * plain < hpAt(lay, cells[1]));
    assert.deepEqual(b.result.done, [[cells[1], 2 * plain]], 'twice');
});

test('the Echo Bell: a minute on the floor it rang on; again, longer, up to ten', () => {
    let s = use(miner({ bell: 20 }, 3), 'bell', 3).save;
    assert.deepEqual(s.mining.bell, { day: DAY, floor: 3, until: NOW + K.bell.ms });
    assert.ok(bellOn(s, DAY, 3, NOW + 1));
    assert.ok(!bellOn(s, DAY, 2, NOW + 1), 'that floor only');
    assert.ok(!bellOn(s, DAY, 3, NOW + K.bell.ms), 'a minute');
    for (let k = 2; k <= K.bell.most / K.bell.ms; k++) s = use(s, 'bell', 3).save;
    assert.equal(s.mining.bell.until, NOW + K.bell.most);
    assert.throws(() => use(s, 'bell', 3), /still ringing/);
    // rung on another floor: it starts over there
    s = use(s, 'bell', 2).save;
    assert.deepEqual(s.mining.bell, { day: DAY, floor: 2, until: NOW + K.bell.ms });
});

test('the Lucky Brew: 1 rock in 4 gives its finds twice for 10 minutes, on the one roll the treasures\' Fortune is', () => {
    let s = miner({ brew: 2 });
    assert.equal(fortuneAt(s, NOW), 0);
    s = use(s, 'brew', 1).save;
    assert.ok(runs(s, 'brew', NOW + 1));
    assert.equal(fortuneAt(s, NOW + 1), K.brew.pct);
    assert.equal(fortuneAt(s, NOW + K.brew.ms), 0, 'over');
    s.cards.pan = { id: 'prospectors_pan' };
    assert.equal(treasurePct(s, 'fortunePct', NOW), T.relics.list.prospectors_pan.bonus.fortunePct);
    s.cards.heart = { id: 'mountain_heart' };
    const both = treasurePct(s, 'fortunePct', NOW);
    assert.ok(both > T.relics.list.prospectors_pan.bonus.fortunePct, 'the Heart of the Mountain\'s too');
    assert.equal(fortuneAt(s, NOW + 1), K.brew.pct + both, 'added up: one chance');
});

test('the Flare: lit once a day a floor, shown to everybody on it, through the floor\'s own rock (a cell past its grid); none where there is no way down', async () => {
    assert.ok(FLARE_CELL > geoOf(6).size && FLARE_CELL < 65536, 'past every grid, inside what the database takes');
    const w = await world({ ana: [3, { flare: 2 }], ben: [3, { flare: 1 }], cat: [6, { flare: 1 }] });
    const lit = await w.res('ana', { type: 'mineUse', kind: 'flare', floor: 3, day: DAY });
    assert.ok(!lit.error, lit.error);
    assert.deepEqual(lit.result, { kind: 'flare', floor: 3 });
    assert.equal(w.get().saves.ana.data.mining.kit.flare, 1);
    // ben sees it on floor 3 (not on floor 2), and his own is refused, and kept
    const look = (await w.res('ben', { type: 'mineLook', floor: 3 }, NOW + 1000)).result;
    assert.ok(look.cells.some(([i]) => i === FLARE_CELL), JSON.stringify(look.cells));
    const look2 = (await w.res('ben', { type: 'mineLook', floor: 2 }, NOW + 1000)).result;
    assert.ok(!look2.cells.some(([i]) => i === FLARE_CELL));
    const again = await w.res('ben', { type: 'mineUse', kind: 'flare', floor: 3, day: DAY }, NOW + 2000);
    assert.match(again.error || '', /burns on this floor already/);
    assert.equal(w.get().saves.ben.data.mining.kit.flare, 1);
    // nothing of it is a rock broken: ana's next hits claim nothing of it, keep nothing of it
    const lay = mineLayout(DAY, 3);
    const reach = reachedFloor(lay, new Map());
    const cell = lay.kinds.findIndex((k, i) => canHit(lay, new Map(), i, reach) && isRock(k));
    const hit = await w.res('ana', { type: 'mineHit', hits: [[cell, 1]], day: DAY, floor: 3 }, NOW + 60e3);
    assert.ok(!hit.error, hit.error);
    assert.ok(!hit.result.finds.some((f) => f.cell === FLARE_CELL));
    assert.ok(!(w.get().saves.ana.data.mining.got?.[gotKey(DAY, 3)] || []).includes(FLARE_CELL));
    // floor 6 has no way down: refused, kept
    const six = await w.res('cat', { type: 'mineUse', kind: 'flare', floor: 6, day: DAY });
    assert.match(six.error || '', /no way down/);
    assert.equal(w.get().saves.cat.data.mining.kit.flare, 1);
    // the page's rules alone never light one (the server's word: `lit`)
    assert.throws(() => use(miner({ flare: 1 }, 3), 'flare', 3), /burns on this floor already/);
});

test('the Drill: a straight tunnel of 12 cells the way it faces, up to the border; broken by the server as dynamite\'s, its finds the thrower\'s', async () => {
    const lay = mineLayout(DAY, 3), g = lay.g;
    const reach = reachedFloor(lay, new Map());
    // a rock beside the start, the way into the rock
    let best = null;
    for (const i of lay.kinds.map((_, i) => i).filter((i) => canHit(lay, new Map(), i, reach))) {
        for (const dir of ['up', 'down', 'left', 'right']) {
            const c = drillCells(lay, new Map(), i, dir);
            if (!best || c.length > best.c.length) best = { i, dir, c };
        }
    }
    assert.equal(best.c.length, K.drill.length, 'twelve rocks on a line');
    const [x0, y0] = cellXY(best.i, g);
    for (const c of best.c) { const [x, y] = cellXY(c, g); assert.ok(x === x0 || y === y0, 'on one line'); }
    assert.deepEqual(toolCells(lay, new Map(), best.i, 'drill', best.dir), best.c);
    // at the border it stops (never into it)
    const edge = g.cols + 2;                                            // (row 1, x 2: up is the border)
    assert.deepEqual(drillCells(lay, new Map(), edge, 'up'), isRock(lay.kinds[edge]) ? [edge] : []);
    assert.ok(drillCells(lay, new Map(), g.cols * 5 + g.cols - 4, 'right').length <= 3);
    assert.deepEqual(drillCells(lay, new Map(), best.i, 'sideways'), []);
    // the server: without a way, refused; with it, those rocks given way, one drill used
    const w = await world({ ana: [3, { drill: 1 }] });
    const no = await w.res('ana', { type: 'mineHit', hits: [], blast: best.i, tool: 'drill', day: DAY, floor: 3 });
    assert.match(no.error || '', /not a way to dig/);
    const r = await w.res('ana', { type: 'mineHit', hits: [], blast: best.i, tool: 'drill', dir: best.dir, day: DAY, floor: 3 }, NOW + 1000);
    assert.ok(!r.error, r.error);
    assert.deepEqual([...r.result.blasted].sort((a, b) => a - b), [...best.c].sort((a, b) => a - b));
    assert.ok(r.result.finds.length >= best.c.length, `${r.result.finds.length} finds of ${best.c.length} rocks`);
    assert.equal(r.result.tool, 'drill');
    assert.equal(w.get().saves.ana.data.mining.kit.drill, undefined);
    const again = await w.res('ana', { type: 'mineHit', hits: [], blast: best.c.at(-1), tool: 'drill', dir: best.dir, day: DAY, floor: 3 }, NOW + 2000);
    assert.match(again.error || '', /no Drill/);
});

test('the Blasting Charge: a blast of radius 3.2 (37 cells, dynamite\'s 21), up to the hardest rock there is', async () => {
    assert.equal(blastSize('dynamite'), 21);
    assert.equal(blastSize('charge'), 37);
    assert.ok(BLAST_KINDS.includes('charge'));
    // made of the sixth floor's ore itself, not an ingot of it (the owner, 2026-12-31)
    assert.deepEqual(K.charge.needs, { starmetal_ore: 1, coal: 3, vine: 4 });
    const lay = mineLayout(DAY, 6);
    const reach = reachedFloor(lay, new Map());
    const near = lay.kinds.map((_, i) => i).filter((i) => canHit(lay, new Map(), i, reach));
    const target = near.reduce((a, i) => (blastCells(lay, new Map(), i, 'charge').length > blastCells(lay, new Map(), a, 'charge').length ? i : a), near[0]);
    const cells = blastCells(lay, new Map(), target, 'charge');
    assert.ok(cells.length > blastCells(lay, new Map(), target).length);
    const w = await world({ ana: [6, { charge: 1 }] });
    const r = await w.res('ana', { type: 'mineHit', hits: [], blast: target, tool: 'charge', day: DAY, floor: 6 });
    assert.ok(!r.error, r.error);
    assert.deepEqual([...r.result.blasted].sort((a, b) => a - b), [...cells].sort((a, b) => a - b));
    assert.equal(w.get().saves.ana.data.mining.kit.charge, undefined);
    // a swing on the hardest rock there (void: 8) with the Orichalcum Pickaxe (7): at half pace
    const s = miner({}, 6);
    assert.equal(swingCut(s, 8), swingCut(s, 7) / 2);
});

test('dynamite breaks the softer half of the hardest rock there is, the Blasting Charge all of it (the owner, 2026-12-30)', async () => {
    // the hardest rock of any floor's layout: 8 (the sixth floor's ores); dynamite up to half of it, the Charge all
    let top = 0;
    for (let f = 1; f <= lastFloor(); f++) { const lay = mineLayout(DAY, f); for (let i = 0; i < lay.g.size; i++) if (isRock(lay.kinds[i])) top = Math.max(top, hardAt(lay, i)); }
    assert.equal(top, 8);
    assert.equal(blastHard('dynamite'), top / 2);
    assert.equal(blastHard('charge'), top);
    assert.equal(blastHard('drill'), Infinity, 'the Drill: any rock');
    // the fourth floor: rock of 5 and 6 round rock dynamite goes on is left as it was
    const four = mineLayout(DAY, 4);
    const mixed = four.kinds.map((_, i) => i).find((i) => isRock(four.kinds[i]) && !tooHardFor(four, i) && blastCells(four, new Map(), i, 'charge').some((c) => hardAt(four, c) > 4));
    assert.ok(mixed !== undefined);
    const round = blastCells(four, new Map(), mixed);
    assert.ok(round.length && round.every((c) => hardAt(four, c) <= 4));
    assert.ok(blastCells(four, new Map(), mixed, 'charge').some((c) => !round.includes(c) && hardAt(four, c) > 4), 'the Charge breaks what dynamite leaves');
    // the server: dynamite by the fourth floor's way in (its stone: 4) breaks it all; by the fifth's (stone: 5) refused
    const near = (f) => { const lay = mineLayout(DAY, f), reach = reachedFloor(lay, new Map()); return [lay, lay.kinds.map((_, i) => i).filter((i) => canHit(lay, new Map(), i, reach))]; };
    const [lay4, near4] = near(4), [lay5, near5] = near(5);
    const soft = near4[0], hard = near5[0];
    assert.ok(!tooHardFor(lay4, soft) && tooHardFor(lay5, hard));
    const w = await world({ ana: [5, { dynamite: 2, charge: 1 }] });
    const r = await w.res('ana', { type: 'mineHit', hits: [], blast: soft, day: DAY, floor: 4 });
    assert.ok(!r.error, r.error);
    assert.deepEqual([...r.result.blasted].sort((a, b) => a - b), [...blastCells(lay4, new Map(), soft)].sort((a, b) => a - b));
    // on rock too hard for it a stick is refused and kept; the Charge breaks it
    const no = await w.res('ana', { type: 'mineHit', hits: [], blast: hard, day: DAY, floor: 5 }, NOW + 1000);
    assert.match(no.error || '', /Too hard: needs a Blasting Charge/);
    assert.equal(w.get().saves.ana.data.mining.kit.dynamite, 1);
    const yes = await w.res('ana', { type: 'mineHit', hits: [], blast: hard, tool: 'charge', day: DAY, floor: 5 }, NOW + 2000);
    assert.ok(!yes.error, yes.error);
    assert.ok(yes.result.blasted.includes(hard));
    // the page's rules count what the server broke (its word), nothing more
    assert.throws(() => applyOp(miner({}, 5), { type: 'mineHit', hits: [], blast: hard, day: DAY, floor: 5 }, ctx()), /no dynamite/);
});
