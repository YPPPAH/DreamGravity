// The mine's floors (js/game/mine.js, T.mining.floors): the way down hidden in the first floor's top rows, a different
// place each day; the floor below, bigger, its start in the middle by the rope, its rock twice as hard, twice the ore
// (copper and tin too) and ores of its own; the climb down from Mining level 10, once anybody broke the way down; and
// each floor's own shared rock. (The owner, 2026-12-25.)
import test from 'node:test';
import assert from 'node:assert/strict';
import { T } from '../js/data/tuning.js';
import { CARDS } from '../js/data/cards.js';
import { setFeature, setLiveOff, offFor, featureOn } from '../js/data/features.js';
import { MINE } from '../js/data/mine.js';
import { MINE2 } from '../js/data/mine-deep.js';
import {
    COLS, ROWS, SIZE, UNIT, mineLayout, gateOf, geoOf, lastFloor, isRock, hpOf, hpAt, xpOf, canHit, floorAt, sides, reachedFloor, depthOf, cellXY,
    ORE_KINDS, DEEP_KINDS, ALL_ORES, mineKey, keyOf, gotKey, wentDown, cleanMining, newMining, miningXpFor, miningInfo, MINE_V, HIT_MOST, hardOf, floorMore, gateOpen,
} from '../js/game/mine.js';
import { pickUnits, swingsFor } from '../js/game/pickaxes.js';
import { canPut, hitTimes } from '../js/game/minework.js';
import { newSave } from '../js/game/save.js';
import { applyOp } from '../js/game/ops.js';
import { playerXpFor, unlockLevel } from '../js/game/player.js';
import { play } from '../server/play.js';
import { memoryDb } from '../server/memory-db.js';
import { wayToGate, dug } from './mine-dig.js';

setFeature('mountains', true);
const NOW = Date.UTC(2027, 2, 10, 12);
const DAY = '2027-03-10';
const ctx = (now = NOW) => ({ now, dateKey: new Date(now).toISOString().slice(0, 10) });
const days = (n, from = Date.UTC(2027, 0, 1)) => Array.from({ length: n }, (_, k) => new Date(from + k * 86400e3).toISOString().slice(0, 10));
/** Mining XP to be at level L. */
const xpAt = (L) => Array.from({ length: L - 1 }, (_, k) => miningXpFor(k + 1)).reduce((a, b) => a + b, 0);
const G1 = geoOf(1), G2 = geoOf(2);

/** The second floor's own ores (DEEP_KINDS: then each floor further down's own). */
const SECOND_KINDS = ['anthracite', 'silver', 'fluorite', 'mithril'];

test('the way down: one hard rock in the first floor\'s top rows, away from the sides, somewhere else each day; none below', () => {
    const G = T.mining.gate;
    const seen = new Set();
    for (const day of days(20)) {
        const lay = mineLayout(day);
        const gate = gateOf(day, 1);
        assert.equal(lay.gate, gate);
        assert.equal(lay.kinds.filter((k) => k === 'gate').length, 1, day);
        assert.equal(lay.kinds[gate], 'gate');
        const [x, y] = cellXY(gate);
        assert.ok(y >= G.rows[0] && y <= G.rows[1], `${day}: row ${y}, the top part`);
        assert.ok(x >= G.side && x < COLS - G.side, `${day}: column ${x}`);
        assert.equal(gateOf(day, 1), mineLayout(day, 1).gate, 'the same for everybody');
        seen.add(gate);
        // the deepest floor has no way further down
        assert.equal(mineLayout(day, lastFloor()).gate, null);
    }
    assert.ok(seen.size >= 18, `${seen.size} places in 20 days`);
    // it looks like the hard rock round it: as hard, its finds the hard rock's
    assert.equal(T.mining.hp.gate, T.mining.hp.hard);
    assert.deepEqual(T.mining.loot.gate, T.mining.loot.hard);
    assert.equal(lastFloor(), 6, 'six floors (the owner, 2026-12-26: one every 10 Mining levels)');
    assert.equal(T.mining.floors[2].level, 10, 'down from Mining level 10 (the owner)');
    assert.deepEqual([3, 4, 5, 6].map((f) => T.mining.floors[f].level), [20, 30, 40, 50]);
});

test('the way down in its room: hidden in the rock, a boosted chest beside it, open to everybody once anybody breaks in', () => {
    // (the owner, 2026-12-30: "draw the way down in a small room like the chests so it gives less chances to miss it, also
    // a boosted chest beside the ladder for the first")
    for (const day of days(12)) {
        for (let f = 1; f < lastFloor(); f++) {
            const lay = mineLayout(day, f), { g, gate, room } = lay;
            assert.ok(room.length >= 3, `${day}/${f}: a room of ${room.length}`);
            for (const i of room) {
                assert.ok(lay.kinds[i] === 'open' || i === lay.bigChest, `${day}/${f}: the room is open floor`);
                // hidden: nothing open beside it but the room itself and its ladder
                assert.ok(sides(i, g).every((j) => room.includes(j) || j === gate || lay.kinds[j] !== 'open'), `${day}/${f}: the room opens into nothing`);
            }
            assert.equal(lay.kinds[lay.bigChest], 'bigchest', `${day}/${f}`);
            assert.ok(sides(gate, g).includes(lay.bigChest), `${day}/${f}: the boosted chest beside the ladder`);
            assert.equal(lay.kinds.filter((k) => k === 'bigchest').length, 1);
        }
        assert.deepEqual(mineLayout(day, lastFloor()).room, [], 'the deepest floor: no way down, no room');
    }
    const lay = mineLayout(DAY), { gate } = lay;
    const { path, wall } = wayToGate(lay);
    // dug up to the room's wall: still hidden, nothing to hit on the ladder
    let hits = dug(lay, path.filter((i) => i !== wall));
    let reached = reachedFloor(lay, hits);
    assert.ok(!gateOpen(lay, hits) && !reached.has(gate) && !lay.room.some((i) => reached.has(i)));
    assert.ok(canHit(lay, hits, wall, reached), 'its wall is hit as any rock beside the floor');
    assert.ok(!canHit(lay, hits, gate, reached));
    // the wall broken: the room and the ladder there for everybody who looks, nothing broken on it
    hits = dug(lay, path);
    reached = reachedFloor(lay, hits);
    assert.ok(gateOpen(lay, hits) && reached.has(gate) && lay.room.filter((i) => i !== lay.bigChest).every((i) => reached.has(i)));
    assert.ok(floorAt(lay, hits, gate) && !hits.has(gate));
    assert.ok(!canHit(lay, hits, gate, reached), 'the ladder is not hit');
    assert.ok(canHit(lay, hits, lay.bigChest, reached), 'the boosted chest is');
    // what is beside the ladder only is not reached through it, nor hit from it
    for (const side of sides(gate)) {
        if (!isRock(lay.kinds[side]) || side === lay.bigChest || sides(side).some((j) => j !== gate && reached.has(j))) continue;
        assert.ok(!canHit(lay, hits, side, reached), 'not hit from the shaft');
        const r2 = reachedFloor(lay, new Map([...hits, [side, hpAt(lay, side)]]));
        assert.ok(!r2.has(side), 'the floor past the shaft is not reached through it');
    }
    // nothing put on the shaft
    assert.ok(!canPut(lay, hits, new Map(), gate, reached));
});

test('floor 2: twice the first floor\'s room, its start in the middle where the rope hangs, every rock diggable from there', () => {
    assert.deepEqual([G2.cols, G2.rows], [MINE2.grid[0], MINE2.grid[1]]);
    assert.ok(G2.size >= 1.9 * SIZE && G2.size < 65536, `${G2.size} cells (the database keeps a cell under 65536)`);
    assert.deepEqual(MINE2.size, [G2.cols * G2.cell, G2.rows * G2.cell]);
    const mid = Math.floor(G2.rows / 2) * G2.cols + Math.floor(G2.cols / 2);
    assert.ok(Math.abs(G2.rope - mid) <= G2.cols + 1, 'the rope in the middle');
    assert.equal(G2.start, G2.rope);
    assert.ok(MINE2.places.out.to === 'mountains', 'the rope: up and out of the mine');
    const [sx, sy] = MINE2.spawn.map((v) => Math.floor(v / G2.cell));
    for (const day of days(6)) {
        const lay = mineLayout(day, 2);
        assert.equal(lay.floor, 2);
        assert.equal(lay.kinds.length, G2.size);
        assert.equal(lay.kinds[G2.rope], 'open', `${day}: the rope's cell`);
        assert.equal(lay.kinds[sy * G2.cols + sx], 'open', `${day}: where the player arrives`);
        const r = reachedFloor(lay, new Map());
        assert.ok(r.has(G2.rope) && r.has(sy * G2.cols + sx) && r.size >= 30, `${day}: the start cavern (${r.size})`);
        assert.ok(lay.kinds.some((_, i) => canHit(lay, new Map(), i, r)), 'something to hit at once');
        // every rock can be got to by digging from the rope
        const seen = new Set([G2.rope]), todo = [G2.rope];
        while (todo.length) for (const j of sides(todo.pop(), G2)) if (!seen.has(j) && lay.kinds[j] !== 'wall') { seen.add(j); todo.push(j); }
        lay.kinds.forEach((k, i) => { if (k !== 'wall') assert.ok(seen.has(i), `${day}: cell ${i} cut off`); });
        // the border is wall all round (no way out at the bottom: the rope is it)
        for (let cx = 0; cx < G2.cols; cx++) assert.equal(lay.kinds[(G2.rows - 1) * G2.cols + cx], 'wall');
        assert.ok(lay.kinds.every((k) => k === 'open' || k === 'wall' || isRock(k)));
        assert.notDeepEqual(lay.kinds, mineLayout(day, 1).kinds.slice(0, 1));
    }
    assert.notDeepEqual(mineLayout('2027-03-10', 2).kinds, mineLayout('2027-03-11', 2).kinds, 'a new one every day');
});

test('floor 2: its rock takes twice the hits, is one harder and gives twice the XP; about twice the ore, of every kind, copper and tin too, and ores of its own', () => {
    // (each floor down from the one above: x2 the hits, +1 hardness, the owner's; x2 the XP, mine; so a third would too)
    assert.deepEqual(T.mining.deeper, { hp: 2, hard: 1, xp: 2 });
    assert.deepEqual(floorMore(3), { hp: 4, hard: 2, xp: 4 });
    for (const k of ['dirt', 'stone', 'hard', ...ORE_KINDS, ...DEEP_KINDS]) {
        assert.equal(hpOf(k, 2), 2 * hpOf(k, 1), k);
        assert.equal(hpOf(k, 1), T.mining.hp[k] * UNIT, k);
        assert.equal(hardOf(k, 2), hardOf(k, 1) + 1, k);
        assert.equal(xpOf(k, 2), 2 * T.mining.xp[k], k);
    }
    // (more than 200, some, the database's count at a call before the floors below the second: one call since)
    assert.ok(hpOf('mithril', 2) > 200 && hpOf('mithril', 2) <= HIT_MOST);
    const lay = mineLayout(DAY, 2);
    const i = lay.kinds.findIndex((k) => k === 'stone');
    assert.equal(hpAt(lay, i), 2 * hpOf('stone'));
    // ore over many days: ~2x the first floor's, every kind of it, and the new ones below only
    const count = (floor) => {
        const n = {};
        for (const day of days(12)) for (const k of mineLayout(day, floor).kinds) n[k] = (n[k] || 0) + 1;
        return n;
    };
    const a = count(1), b = count(2);
    const sum = (n, kinds) => kinds.reduce((x, k) => x + (n[k] || 0), 0);
    const ratio = sum(b, ALL_ORES) / sum(a, ORE_KINDS);
    assert.ok(ratio >= 1.8 && ratio <= 3.2, `ore x${ratio.toFixed(2)}`);
    // (copper and tin aside: the first floor's own since 2027-01-01, the owner's "increasing the starting materials and
    // reducing the high ones" there: it has about as much as the second, and a third of the obsidian and gems it had)
    for (const k of ORE_KINDS.filter((x) => x !== 'copper' && x !== 'tin')) assert.ok((b[k] || 0) >= 1.4 * a[k], `${k}: ${b[k]} below, ${a[k]} on the first floor`);
    for (const k of ['copper', 'tin']) {
        assert.ok(b[k] >= 0.6 * a[k], `${k}: still plenty below (${b[k]} vs ${a[k]})`);
        assert.ok(a[k] >= 3 * a.obsidian && a[k] >= 5 * a.gem && a[k] >= 0.8 * a.iron, `${k}: the first floor's own (${a[k]}; obsidian ${a.obsidian}, gems ${a.gem}, iron ${a.iron})`);
    }
    for (const k of DEEP_KINDS) assert.equal(a[k] || 0, 0, `${k}: below only`);
    for (const k of SECOND_KINDS) assert.ok(b[k] > 12 * 20, `${k}: ${b[k]} in 12 days`);
    for (const k of DEEP_KINDS.filter((x) => !SECOND_KINDS.includes(x))) assert.equal(b[k] || 0, 0, `${k}: further down only`);
    // rarer further out: mithril (Epic) only in the outer reaches, the deeper ores more there
    for (const day of days(4)) {
        const l2 = mineLayout(day, 2);
        // (a pocket's kind goes by where it starts: its rocks may spill a little nearer, as on the first floor)
        l2.kinds.forEach((k, j) => { if (k === 'mithril' || k === 'gem') assert.ok(depthOf(...cellXY(j, G2), G2) >= 0.55, `${day}: ${k} far out`); });
        const near = l2.kinds.filter((k, j) => ALL_ORES.includes(k) && depthOf(...cellXY(j, G2), G2) < 0.15).length;
        const far = l2.kinds.filter((k, j) => ALL_ORES.includes(k) && depthOf(...cellXY(j, G2), G2) > 0.6).length;
        assert.ok(near < far / 4, `${day}: ${near} near the rope, ${far} far out`);
    }
    // and what they give: the four new materials, found nowhere else
    for (const [k, id] of [['anthracite', 'anthracite'], ['silver', 'silver_ore'], ['fluorite', 'fluorite'], ['mithril', 'mithril_ore']]) {
        assert.equal(T.mining.loot[k][0][0], id);
        assert.equal(CARDS[id].source, 'mine');
        assert.ok(CARDS[id].made, `${id}: given there only (no pack, merchant or gift)`);
    }
    assert.deepEqual(['anthracite', 'silver_ore', 'fluorite', 'mithril_ore'].map((id) => CARDS[id].rarity), ['uncommon', 'rare', 'rare', 'epic']);
    // and what they make at the smelter, and the top pickaxe
    assert.deepEqual(T.mining.smelt.silver_ingot, { silver_ore: 5, anthracite: 1 });
    assert.deepEqual(T.mining.smelt.mithril_ingot, { mithril_ore: 5, anthracite: 2, fluorite: 1 });
    assert.ok(T.pickaxes.tiers.obsidian.needs.mithril_ore > 0, 'the Obsidian Pickaxe takes the floor\'s rarest ore');
});

test('each floor its own shared rock: its own key in the database, kept as long as its day\'s first floor', () => {
    assert.equal(MINE_V, 7);
    const k1 = mineKey(DAY), k2 = mineKey(DAY, 2);
    assert.equal(k1, `${DAY}v7`, 'the way down in its room since 2026-12-30: a new layout');
    assert.equal(k2, `${DAY}v702`, 'the floors below: their own version (DEEP_V)');
    for (const k of [k1, k2]) assert.match(k, /^[0-9]{4}-[0-9]{2}-[0-9]{2}v[0-9]+$/, 'as the tables take it');
    // (the database deletes the days before yesterday's first floor's key: a floor below goes with its day)
    assert.ok(k2 > k1 && k2 < mineKey('2027-03-11') && mineKey('2027-03-09', 2) < k1);
    assert.deepEqual(keyOf(k1), { day: DAY, floor: 1 });
    assert.deepEqual(keyOf(k2), { day: DAY, floor: 2 });
    assert.equal(keyOf(`${DAY}v4`), null, 'an older layout\'s');
    assert.equal(keyOf(`${DAY}v502`), null, 'floor 2 of before its way down');
    assert.equal(keyOf(`${DAY}v603`), null, 'a floor below of before the way down\'s room');
    assert.deepEqual(keyOf(`${DAY}v703`), { day: DAY, floor: 3 });
    assert.deepEqual(keyOf(`${DAY}v706`), { day: DAY, floor: 6 });
    assert.equal(keyOf(`${DAY}v707`), null, 'no such floor');
    assert.deepEqual([gotKey(DAY), gotKey(DAY, 2)], [mineKey(DAY), mineKey(DAY, 2)], 'kept by the layout (bug hunt 7)');
    // a save's mining: the cells taken of each floor, the floors climbed down to by day; what is not sound dropped. (Kept by
    // the day, as till bug hunt 7: the layout's now)
    const m = cleanMining({ ...newMining(), got: { [DAY]: [3, 99999], [`${DAY}/2`]: [5, SIZE + 10, 99999], [`${DAY}/7`]: [1], [`${DAY}/1`]: [2], nonsense: [1] },
        down: { [DAY]: 2, '2027-03-09': 2, '2027-03-08': 2, '2027-03-11': 7, '2027-03-12': 1, x: 2 } });
    assert.deepEqual(m.got, { [mineKey(DAY)]: [3], [mineKey(DAY, 2)]: [5, SIZE + 10] });
    assert.deepEqual(m.down, { [DAY]: 2, '2027-03-09': 2 }, 'kept for the last days only');
    assert.ok(wentDown(m, DAY, 1) && wentDown(m, DAY, 2) && !wentDown(m, '2027-03-11', 2));
});

test('the climb down: from Mining level 10, from the floor above, only once the way down is broken that day', () => {
    let s = newSave(3, NOW);
    s.player.xp = playerXpFor(unlockLevel('mountains'));
    const down = (save, extra = {}) => applyOp(save, { type: 'mineDown', floor: 2, day: DAY, open: true, ...extra }, ctx());
    assert.throws(() => down(s), /Mining level 10/);
    s.mining.xp = xpAt(10);
    assert.equal(miningInfo(s.mining.xp).level, 10);
    assert.throws(() => down(s, { open: false }), /hidden in the top of the mine/, 'its way down not found: the server says');
    assert.throws(() => down(s, { floor: 7 }), /no such floor/);
    assert.throws(() => down(s, { floor: 3 }), /Mining level 20/, 'the third floor: from Mining level 20');
    assert.throws(() => down(s, { floor: 1 }), /no such floor/);
    assert.throws(() => applyOp(s, { type: 'mineHit', hits: [[5, 1]], floor: 2 }, ctx()), /hidden in the top of the mine/, 'no digging below before');
    const r = down(s);
    assert.deepEqual(r.result, { floor: 2, day: DAY });
    assert.equal(r.save.mining.down[DAY], 2);
    assert.ok(wentDown(r.save.mining, DAY, 2) && !wentDown(r.save.mining, '2027-03-11', 2), 'for the day only');
    // the lower floor's bench switch shuts the climb and the floor's moves, not the first floor's
    setLiveOff(['minedeep']);
    try {
        assert.equal(offFor({ type: 'mineDown', floor: 2 })?.id, 'minedeep');
        assert.equal(offFor({ type: 'mineHit', floor: 2, hits: [] })?.id, 'minedeep');
        assert.equal(offFor({ type: 'mineHit', hits: [] }), null);
        assert.ok(!featureOn('minedeep') && featureOn('mine'));
    } finally { setLiveOff([]); }
});

/** A play server with players at the Mountains' level (`users`: each one's [Mining level, pickaxe]), and the first floor
 *  dug from its way in up to the way down's room, its last rock whole (`wall`). */
async function world(users) {
    let value = null;
    const store = { get: () => value, set: (v) => { value = structuredClone(v); } };
    const db = memoryDb(store);
    let seeds = 700;
    const send = (user, ops, now = NOW) => play({ user, ops, db, now, seed: () => seeds++ });
    for (const [user, [level, pick]] of Object.entries(users)) {
        await send(user, []);
        const v = structuredClone(value);
        v.saves[user].data.player = { xp: playerXpFor(unlockLevel('mountains')) };
        v.saves[user].data.mining = { ...newMining(), xp: xpAt(level), pick };
        store.set(v);
    }
    const lay = mineLayout(DAY);
    const v = structuredClone(value);
    const m = v.mine[mineKey(DAY)] ||= { cells: {}, by: {} };
    const { path, wall } = wayToGate(lay);
    for (const [i, n] of dug(lay, path.filter((i) => i !== wall))) m.cells[i] = { hits: n, hp: n };
    store.set(v);
    return { send, get: () => value, set: (fn) => { const v = structuredClone(value); fn(v); store.set(v); }, db, lay, wall };
}

test('the server: the climb down is refused till somebody breaks into the way down\'s room, then open to everybody of Mining 10 that day', async () => {
    const w = await world({ ana: [10, 'bronze'], ben: [10, 'bronze'], cat: [9, 'bronze'], dan: [12, 'wooden'] });
    const lay = w.lay;
    const res = async (user, op, now = NOW) => (await w.send(user, [op], now)).body.results[0];
    // not found yet: refused, and nothing in the save
    const early = await res('ben', { type: 'mineDown', floor: 2, day: DAY });
    assert.match(early.error || '', /hidden in the top of the mine/);
    assert.equal(w.get().saves.ben.data.mining.down?.[DAY], undefined);
    // a page can not say it is open
    const lie = await res('ben', { type: 'mineDown', floor: 2, day: DAY, open: true });
    assert.match(lie.error || '', /hidden/);
    // the ladder itself is nothing to hit (nor is it reached yet), and nothing is charged
    const wood = await res('dan', { type: 'mineHit', hits: [[lay.gate, 5]], day: DAY });
    assert.ok(!wood.error, wood.error);
    assert.deepEqual([wood.result.used, wood.result.done], [0, []]);
    // ana breaks the room's wall (as any rock of its kind: its finds and XP to her)
    const kind = lay.kinds[w.wall];
    const hit = await res('ana', { type: 'mineHit', hits: [[w.wall, swingsFor('bronze', kind)]], day: DAY });
    assert.ok(!hit.error, hit.error);
    assert.deepEqual(hit.result.finds.map((x) => [x.cell, x.kind]), [[w.wall, kind]]);
    assert.equal(hit.result.xp, T.mining.xp[kind]);
    // the boosted chest beside the ladder: to the first that breaks it (ana), its finds at once
    const chest = await res('ana', { type: 'mineHit', hits: [[lay.bigChest, swingsFor('bronze', 'bigchest')]], day: DAY }, NOW + 60e3);
    assert.ok(!chest.error, chest.error);
    assert.deepEqual(chest.result.finds.map((x) => x.kind), ['bigchest']);
    assert.ok(chest.result.finds[0].coins >= 500 || chest.result.finds[0].cards?.length, 'its loot');
    assert.equal(chest.result.xp, T.mining.xp.bigchest);
    const again = await res('ben', { type: 'mineHit', hits: [[lay.bigChest, 3]], day: DAY }, NOW + 60e3);
    assert.deepEqual(again.result?.done || [], [], 'gone for the others that day');
    // now ben goes down too (he did not find it): the way is open for everybody that day
    const b = await res('ben', { type: 'mineDown', floor: 2, day: DAY }, NOW + 1000);
    assert.ok(!b.error, b.error);
    assert.equal(w.get().saves.ben.data.mining.down[DAY], 2);
    // below Mining 10: refused, with the level
    const c = await res('cat', { type: 'mineDown', floor: 2, day: DAY }, NOW + 2000);
    assert.match(c.error || '', /Mining level 10/);
    // the next day: another mine, its way down hidden again
    const next = NOW + 24 * 3600e3;
    const d = await res('ben', { type: 'mineDown', floor: 2, day: new Date(next).toISOString().slice(0, 10) }, next);
    assert.match(d.error || '', /hidden/);
});

test('the server: floor 2 is its own shared rock, twice as hard; its finds and XP (x2) to the one whose hit breaks a rock', async () => {
    const w = await world({ ana: [10, 'bronze'], ben: [10, 'copper'] });
    const lay = w.lay;
    const res = async (user, op, now = NOW) => (await w.send(user, [op], now)).body.results[0];
    // before the climb down: floor 2's rock is not hit
    const l2 = mineLayout(DAY, 2);
    const reach2 = reachedFloor(l2, new Map());
    const cell = l2.kinds.findIndex((k, i) => canHit(l2, new Map(), i, reach2) && k === 'stone');
    assert.ok(cell >= 0);
    const no = await res('ana', { type: 'mineHit', hits: [[cell, 3]], day: DAY, floor: 2 });
    assert.match(no.error || '', /hidden/);
    // the room broken into (by ana), both climb down
    await res('ana', { type: 'mineHit', hits: [[w.wall, swingsFor('bronze', lay.kinds[w.wall])]], day: DAY });
    for (const u of ['ana', 'ben']) assert.ok(!(await res(u, { type: 'mineDown', floor: 2, day: DAY }, NOW + 500)).error);
    // a stone below takes twice a stone's hits and is one harder (2): ben's Copper Pickaxe (1) counts half a swing, ana's
    // Bronze one (2) in full; ben gives 9 swings, ana breaks it
    assert.equal(hpAt(l2, cell), 2 * hpOf('stone'));
    assert.equal(hardOf('stone', 2), 2);
    const half = pickUnits('copper') / 2;
    const b = await res('ben', { type: 'mineHit', hits: [[cell, 9]], day: DAY, floor: 2 }, NOW + 60e3);
    assert.ok(!b.error, b.error);
    assert.equal(b.result.used, 9);
    assert.deepEqual(b.result.done, [[cell, 9 * half]], 'copper on floor 2\'s stone: x2 the swings');
    assert.deepEqual(b.result.finds, []);
    const swings = 10;                       // (the rest of it, in Bronze swings, rounded up: what the look shows below)
    // floor 1 does not see floor 2's hits; floor 2's look does
    const look1 = (await res('ben', { type: 'mineLook' }, NOW + 61e3)).result;
    assert.ok(!look1.cells.some(([i, n]) => i === cell && n === 9 * half) || lay.kinds[cell] === 'open');
    const look2 = (await res('ben', { type: 'mineLook', floor: 2 }, NOW + 61e3)).result;
    assert.deepEqual(look2, { day: DAY, floor: 2, cells: [[cell, 9 * half]], things: [] });
    const left = hpAt(l2, cell) - 9 * half;
    const a = await res('ana', { type: 'mineHit', hits: [[cell, swings]], day: DAY, floor: 2 }, NOW + 62e3);
    assert.equal(a.result.used, Math.ceil(left / pickUnits('bronze')), 'only the swings it took');
    assert.deepEqual(a.result.done, [[cell, left]]);
    assert.equal(a.result.finds.length, 1);
    assert.deepEqual([a.result.finds[0].floor, a.result.finds[0].cell], [2, cell]);
    assert.equal(a.result.xp, 2 * T.mining.xp.stone, 'twice a stone\'s XP');
    assert.ok(w.get().saves.ana.data.mining.got[gotKey(DAY, 2)].includes(cell));
    // ben, who gave all but one of its hits: nothing (the last hitter gets the rewards)
    const xpBen = w.get().saves.ben.data.mining.xp;
    const b2 = await res('ben', { type: 'mineHit', hits: [], day: DAY, floor: 2 }, NOW + 63e3);
    assert.deepEqual(b2.result.finds, []);
    assert.equal(w.get().saves.ben.data.mining.xp, xpBen);
    // the same cell number on floor 1 is another rock: untouched
    const one = (await res('ana', { type: 'mineLook' }, NOW + 64e3)).result.cells;
    assert.ok(!one.some(([i]) => i === cell));
    // a support below counts every swing twice over there too (its grid's own cells)
    assert.equal(hitTimes(new Map([[cell + 1, 'support']]), cell, G2), T.mining.kit.support.times);
    assert.equal(hitTimes(new Map([[cell + G2.cols, 'support']]), cell, G2), T.mining.kit.support.times);
    // the rope's cell takes nothing put down
    assert.ok(!canPut(l2, new Map(), new Map(), G2.rope, reachedFloor(l2, new Map())));
});

test('the scenes: floor 2 is a room of its own, opened by the Mining level, the rope back up and out at the mine\'s door', async () => {
    const { SCENES, sceneOpen, floorOfScene, arrival, INDOORS, FLOORS } = await import('../js/ui/scenes.js');
    const { placeName } = await import('../js/ui/profile.js');
    assert.ok(SCENES.mine2 && INDOORS.includes('mine2'));
    assert.deepEqual(FLOORS, { mine2: 2, mine3: 3, mine4: 4, mine5: 5, mine6: 6 });
    assert.deepEqual(['mine', 'mine2', 'mine6', 'mountains', 'outpost'].map(floorOfScene), [1, 2, 6, 0, 0]);
    const s = newSave(3, NOW);
    s.player.xp = playerXpFor(unlockLevel('mountains'));
    assert.ok(sceneOpen(s, 'mine') && !sceneOpen(s, 'mine2'), 'below Mining 10: not open');
    s.mining.xp = xpAt(10);
    assert.ok(sceneOpen(s, 'mine2'));
    setLiveOff(['minedeep']);
    try { assert.ok(!sceneOpen(s, 'mine2') && sceneOpen(s, 'mine'), 'its switch shuts it alone'); } finally { setLiveOff([]); }
    setLiveOff(['mine']);
    try { assert.ok(!sceneOpen(s, 'mine2'), 'the mine\'s switch shuts it too'); } finally { setLiveOff([]); }
    // up the rope: out at the mine's door in the Mountains, as out of the mine
    assert.deepEqual(arrival(SCENES.mountains, 'mine2'), arrival(SCENES.mountains, 'mine'));
    assert.equal(SCENES.mine2.places.out.to, 'mountains');
    assert.deepEqual(SCENES.mine2.spawn, MINE2.spawn);
    assert.equal(placeName('mine2'), 'the mine, floor 2');
    // the first floor's scene is as it was: its way out at the bottom
    assert.deepEqual(MINE.exit, G1.exit);
});

test('the server: a rock of a floor below is asked for in one call (the database counts up to HIT_MOST at a call), by swings and by dynamite', async () => {
    const w = await world({ ana: [30, 'obsidian'] });
    const asks = [];
    const hit = w.db.mineHit;
    w.db.mineHit = (user, day, cell, n, hp, oldest) => { asks.push(n); return hit(user, day, cell, n, hp, oldest); };
    const res = async (op, now) => (await w.send('ana', [op], now)).body.results[0];
    await res({ type: 'mineHit', hits: [[w.wall, swingsFor('obsidian', w.lay.kinds[w.wall])]], day: DAY }, NOW);
    assert.ok(!(await res({ type: 'mineDown', floor: 2, day: DAY }, NOW + 500)).error);
    // the way dug from the rope to the nearest mithril and the nearest gem
    const l2 = mineLayout(DAY, 2), start = reachedFloor(l2, new Map());
    const back = new Map([...start].map((i) => [i, null])), todo = [...start], order = [];
    while (todo.length) {
        const i = todo.shift();
        order.push(i);
        for (const j of sides(i, G2)) if (!back.has(j) && l2.kinds[j] !== 'wall') { back.set(j, i); todo.push(j); }
    }
    const mithril = order.find((i) => l2.kinds[i] === 'mithril'), gem = order.find((i) => l2.kinds[i] === 'gem' && i !== mithril);
    w.set((v) => {
        const m = v.mine[mineKey(DAY, 2)] ||= { cells: {}, by: {} };
        for (const cell of [mithril, gem]) for (let i = back.get(cell); i !== null && !start.has(i); i = back.get(i)) if (isRock(l2.kinds[i])) m.cells[i] = { hits: hpAt(l2, i), hp: hpAt(l2, i) };
        v.saves.ana.data.mining.kit = { dynamite: 1 };
        v.saves.ana.data.mining.at = NOW - 3600e3;
    });
    // 12 swings of an Obsidian Pickaxe (5, as hard as mithril below): 288, asked at once (200 and 88 before 2026-12-26)
    asks.length = 0;
    const a = await res({ type: 'mineHit', hits: [[mithril, 12]], day: DAY, floor: 2 }, NOW + 60e3);
    assert.ok(!a.error, a.error);
    assert.equal(hpAt(l2, mithril), 288);
    assert.deepEqual(a.result.done, [[mithril, 288]]);
    assert.equal(a.result.used, 12);
    assert.deepEqual(asks, [288]);
    assert.deepEqual(a.result.finds.map((f) => [f.cell, f.floor, f.kind]), [[mithril, 2, 'mithril']]);
    assert.ok(w.get().saves.ana.data.stacks.mithril_ore >= 1, 'Mithril Ore found');
    // dynamite on the gem (256): every rock round it breaks at once, each in one call
    asks.length = 0;
    const b = await res({ type: 'mineHit', hits: [], blast: gem, day: DAY, floor: 2 }, NOW + 70e3);
    assert.ok(!b.error, b.error);
    assert.ok(b.result.blasted.includes(gem));
    assert.equal(w.get().mine[mineKey(DAY, 2)].cells[gem].hits, hpAt(l2, gem));
    assert.ok(asks.length > 1 && asks.every((n) => n >= 1 && n <= HIT_MOST), JSON.stringify(asks));
    assert.equal(asks.length, b.result.blasted.length, 'one call a rock');
    assert.ok(asks.includes(256), 'the gem in one call');
});
