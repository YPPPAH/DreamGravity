// Pickaxes (js/game/pickaxes.js, T.pickaxes): made at the tool shed, each from the one before; the best one held digs, a
// swing counting its power on the rock in quarter hits (js/game/mine.js UNIT), the same on the page and the server; the
// swings' pace unchanged.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { T } from '../js/data/tuning.js';
import { CARDS } from '../js/data/cards.js';
import { setFeature, setLiveOff } from '../js/data/features.js';
import { mineLayout, hpOf, isRock, sides, canHit, reachedFloor, cleanMining, miningInfo, miningXpFor, mineKey, cellXY, UNIT } from '../js/game/mine.js';
import { hitTimes } from '../js/game/minework.js';
import { PICK_IDS, pickOf, pickUnits, swingHits, pickBefore, pickPrice, pickHeld, pickWhy } from '../js/game/pickaxes.js';
import { newSave, validate } from '../js/game/save.js';
import { applyOp } from '../js/game/ops.js';
import { playerXpFor, unlockLevel } from '../js/game/player.js';
import { play } from '../server/play.js';
import { memoryDb } from '../server/memory-db.js';

setFeature('mountains', true);
const NOW = Date.UTC(2027, 2, 10, 12);
const DAY = new Date(NOW).toISOString().slice(0, 10);
const ctx = (now = NOW) => ({ now, dateKey: new Date(now).toISOString().slice(0, 10) });
/** The Mining XP that reaches a level. */
const xpTo = (level) => { let xp = 0; for (let l = 1; l < level; l++) xp += miningXpFor(l); return xp; };
const player = (level = 1) => { const s = newSave(5, NOW); s.player.xp = playerXpFor(unlockLevel('mountains')); s.mining.xp = xpTo(level); return s; };
const give = (s, stacks) => { for (const [id, n] of Object.entries(stacks)) s.stacks[id] = (s.stacks[id] || 0) + n; return s; };
/** A save that can make `id`: the pickaxe before it held, its Mining level, its cards and coins. */
const ready = (id) => { const s = give(player(T.pickaxes.tiers[id].level), pickPrice(id).needs); s.mining.pick = pickBefore(id); s.coins = pickPrice(id).coins; return s; };
/** How many swings break a rock: what the page shows (swingHits each swing) until it reaches the rock's hp. */
const swingsToBreak = (hp, each) => Math.ceil(hp / each);

test('each pickaxe: its power a whole number of quarter hits, better and later than the one before, made of cards that exist', () => {
    assert.equal(UNIT, 4);
    assert.deepEqual(PICK_IDS, ['wooden', 'copper', 'bronze', 'iron', 'gold', 'obsidian']);
    assert.deepEqual(PICK_IDS.map(pickUnits), [4, 5, 6, 8, 10, 12], 'x1, x1.25, x1.5, x2, x2.5, x3');
    assert.deepEqual(PICK_IDS.map((id) => T.pickaxes.tiers[id].level), [1, 3, 6, 10, 20, 30]);
    for (const [i, id] of PICK_IDS.entries()) {
        const p = T.pickaxes.tiers[id];
        assert.ok(Number.isInteger(p.power * UNIT), `${id}: a whole number of quarters`);
        assert.ok(T.rarities.some((r) => r.id === p.rarity), `${id}: a card frame`);
        assert.equal(readFileSync(`assets/art/gear-pick_${id}.png`).readUInt32BE(16), 48, `${id}: its card's picture`);
        for (const f of [`assets/mine/pick-${id}.png`, `assets/mine/pickaxe-${id}.png`]) assert.ok(readFileSync(f).length > 0, f);
        if (!i) {
            assert.equal(pickPrice(id), null, 'the Wooden Pickaxe: everybody has it');
            continue;
        }
        const before = T.pickaxes.tiers[PICK_IDS[i - 1]];
        assert.equal(pickBefore(id), PICK_IDS[i - 1]);
        assert.ok(p.power > before.power && p.level > before.level && p.coins > (before.coins || 0), id);
        assert.ok(p.level <= T.mining.maxLevel);
        for (const k of Object.keys(p.needs)) assert.equal(CARDS[k]?.kind, 'material', `${id}: ${k}`);
    }
    // a new save digs with the Wooden one; the save keeps the best held, and nothing else
    const s = player();
    assert.equal(s.mining.pick, 'wooden');
    assert.equal(pickOf(s).id, 'wooden');
    assert.equal(cleanMining({ pick: 'iron' }).pick, 'iron');
    assert.equal(cleanMining({ pick: 'diamond' }).pick, 'wooden');
    assert.equal(cleanMining({ pick: 7 }).pick, 'wooden');
    assert.equal(pickOf({ mining: { pick: 'toString' } }).id, 'wooden');
});

test('the fraction rule: a swing counts power x 4 quarter hits, a support doubles it; rocks break in whole swings, the page\'s count', () => {
    const stone = hpOf('stone');
    assert.equal(stone, T.mining.hp.stone * UNIT);
    // a stone of 6 hits: 6 swings with the Wooden Pickaxe, 5 with the Copper one (1.25 x 5 = 6.25), 4 Bronze, 3 Iron and
    // Gold, 2 Obsidian
    assert.deepEqual(PICK_IDS.map((id) => swingsToBreak(stone, pickUnits(id))), [6, 5, 4, 3, 3, 2]);
    // every rock: never more swings with a better pickaxe, and the Iron Pickaxe takes half the Wooden one's (rounded up)
    for (const [kind, hp] of Object.entries(T.mining.hp)) {
        const sw = PICK_IDS.map((id) => swingsToBreak(hp * UNIT, pickUnits(id)));
        for (let i = 1; i < sw.length; i++) assert.ok(sw[i] <= sw[i - 1], `${kind}: ${sw}`);
        assert.equal(sw[3], Math.ceil(hp / 2), `${kind}: iron`);
        assert.ok(hp * UNIT * 2 <= 200, `${kind}: floor 2's rock (x2) still within mine_hit's 200 a call`);
    }
    // a save's swing: its pickaxe's, beside a support twice that
    const s = player();
    s.mining.pick = 'copper';
    const lay = mineLayout(DAY);
    const cell = lay.kinds.findIndex((_, i) => canHit(lay, new Map(), i));
    assert.equal(swingHits(s, new Map(), cell), 5);
    const support = [...reachedFloor(lay, new Map())].find((c) => hitTimes(new Map([[c, 'support']]), cell) === 2);
    assert.equal(swingHits(s, new Map([[support, 'support']]), cell), 10);
    assert.equal(swingsToBreak(stone, 10), 3, 'a stone: 3 swings of a Copper Pickaxe by a support (2.5 hits each)');
});

test('the tool shed makes a pickaxe from the one before, at its Mining level, of its cards and coins; the one made digs', () => {
    // each in turn, from the Wooden one up
    for (const id of PICK_IDS.slice(1)) {
        const s = ready(id);
        const price = pickPrice(id);
        assert.equal(pickWhy(s, id), '');
        const r = applyOp(s, { type: 'pickMake', pick: id }, ctx());
        assert.deepEqual(r.result, { pick: id, coins: price.coins });
        assert.equal(r.save.mining.pick, id);
        assert.equal(r.save.coins, 0);
        for (const k of Object.keys(price.needs)) assert.ok(!r.save.stacks[k], `${id}: its ${k} used`);
        assert.equal(pickOf(r.save).id, id);
        assert.ok(pickHeld(r.save, pickBefore(id)), 'the one before went into it: it is still had');
        assert.equal(validate(structuredClone(r.save)).mining.pick, id, 'kept by the save');
        // not twice, nor one below it
        assert.throws(() => applyOp(r.save, { type: 'pickMake', pick: id }, ctx()), /or a better one/);
        if (pickBefore(id) !== 'wooden') assert.throws(() => applyOp(r.save, { type: 'pickMake', pick: pickBefore(id) }, ctx()), /or a better one/);
    }
    // the one before it first: a Wooden Pickaxe makes no Bronze one, however much it holds
    const skip = ready('bronze');
    skip.mining.pick = 'wooden';
    assert.throws(() => applyOp(skip, { type: 'pickMake', pick: 'bronze' }, ctx()), /made from the Copper Pickaxe/);
    // its Mining level
    const low = ready('iron');
    low.mining.xp = xpTo(T.pickaxes.tiers.iron.level) - 1;
    assert.equal(miningInfo(low.mining.xp).level, T.pickaxes.tiers.iron.level - 1);
    assert.throws(() => applyOp(low, { type: 'pickMake', pick: 'iron' }, ctx()), /Iron Pickaxe: Mining level 10 first/);
    // its cards, its coins
    const short = ready('copper');
    short.stacks.copper_ingot -= 1;
    assert.throws(() => applyOp(short, { type: 'pickMake', pick: 'copper' }, ctx()), /It takes 1 more Copper Ingot/);
    const poor = ready('copper');
    poor.coins -= 1;
    assert.throws(() => applyOp(poor, { type: 'pickMake', pick: 'copper' }, ctx()), /1 more coins/);
    // nothing else: the Wooden one, a made-up one
    for (const pick of ['wooden', 'diamond', undefined]) assert.throws(() => applyOp(ready('copper'), { type: 'pickMake', pick }, ctx()), /no such pickaxe/);
    // not before the Mountains are open
    const away = ready('copper');
    away.player.xp = 0;
    assert.throws(() => applyOp(away, { type: 'pickMake', pick: 'copper' }, ctx()), /opens at level/);
});

test('the pickaxes\' switch: off, none is made (the shed\'s supplies still are); the mine\'s switch shuts them too', (t) => {
    t.after(() => setLiveOff([]));
    setLiveOff(['minepicks']);
    assert.throws(() => applyOp(ready('copper'), { type: 'pickMake', pick: 'copper' }, ctx()), /^Error: Pickaxes at the tool shed are temporarily unavailable\.$/);
    const s = give(player(), T.mining.kit.rail.needs);
    s.coins = 1e6;
    assert.ok(!applyOp(s, { type: 'kitMake', kind: 'rail' }, ctx()).error);
    setLiveOff(['mine']);
    assert.throws(() => applyOp(ready('copper'), { type: 'pickMake', pick: 'copper' }, ctx()), /temporarily unavailable/);
});

/** Two players at the Mountains on a memory database; `asks`: every mineHit the server makes of the database. */
async function world() {
    let value = null;
    const store = { get: () => value, set: (v) => { value = structuredClone(v); } };
    const db = memoryDb(store);
    const asks = [];
    const hit = db.mineHit;
    db.mineHit = (user, day, cell, n, hp, oldest) => { asks.push({ cell, n, hp }); return hit(user, day, cell, n, hp, oldest); };
    let seeds = 300;
    const send = (user, ops, now = NOW) => play({ user, ops, db, now, seed: () => seeds++ });
    for (const user of ['ana', 'ben']) {
        await send(user, []);
        const v = structuredClone(value);
        v.saves[user].data.player = { xp: playerXpFor(unlockLevel('mountains')) };
        store.set(v);
    }
    const set = (user, fn) => { const v = structuredClone(value); fn(v.saves[user].data); store.set(v); };
    // the stones nearest the way in, the way to them dug (the start cavern is ringed with dirt): `n` that can be hit
    const stones = (n) => {
        const lay = mineLayout(DAY), start = reachedFloor(lay, new Map());
        const back = new Map([...start].map((i) => [i, null])), todo = [...start], order = [];
        while (todo.length) {
            const i = todo.shift();
            order.push(i);
            for (const j of sides(i)) if (!back.has(j) && lay.kinds[j] !== 'wall') { back.set(j, i); todo.push(j); }
        }
        const want = order.filter((i) => lay.kinds[i] === 'stone').slice(0, n * 3);
        const v = structuredClone(value);
        const m = v.mine[mineKey(DAY)] ||= { cells: {}, by: {} };
        for (const cell of want) {
            for (let i = back.get(cell); i !== null && !start.has(i); i = back.get(i)) {
                if (isRock(lay.kinds[i])) m.cells[i] = { hits: hpOf(lay.kinds[i]), hp: hpOf(lay.kinds[i]) };
            }
        }
        store.set(v);
        const hits = new Map(Object.entries(m.cells).map(([c, x]) => [Number(c), x.hits]));
        const out = want.filter((c) => canHit(lay, hits, c) && !hits.has(c)).slice(0, n);
        assert.equal(out.length, n);
        return { out, floor: [...reachedFloor(lay, hits)] };
    };
    return { db, send, set, asks, stones, get: () => value };
}

test('the server counts a swing by the pickaxe held, at the same pace: the rock breaks on the swing the page shows it', async () => {
    const w = await world();
    w.set('ana', (s) => { s.mining.pick = 'copper'; });
    const [a, b, ...more] = w.stones(6).out;
    const hp = hpOf('stone');                                     // 24 quarter hits: 5 swings of copper (25)
    // 4 swings: 20 of 24, not broken (the page shows it whole too)
    let r = (await w.send('ana', [{ type: 'mineHit', hits: [[a, 4]] }])).body.results[0];
    assert.ok(!r.error, r.error);
    assert.deepEqual(r.result.done, [[a, 20]]);
    assert.equal(r.result.used, 4, 'charged in swings');
    assert.equal(r.result.finds.length, 0);
    // the fifth breaks it: 4 counted (what the rock still took), one swing charged
    r = (await w.send('ana', [{ type: 'mineHit', hits: [[a, 3]] }], NOW + 10e3)).body.results[0];
    assert.deepEqual(r.result.done, [[a, hp - 20]]);
    assert.equal(r.result.used, 1, 'only the swing it took');
    assert.equal(r.result.finds.length, 1, 'ana broke it');
    // ben, Wooden, on a stone ana started: their hits count by their own pickaxes, together
    r = (await w.send('ana', [{ type: 'mineHit', hits: [[b, 2]] }], NOW + 20e3)).body.results[0];
    assert.deepEqual(r.result.done, [[b, 10]]);
    r = (await w.send('ben', [{ type: 'mineHit', hits: [[b, 9]] }], NOW + 21e3)).body.results[0];
    assert.deepEqual(r.result.done, [[b, hp - 10]], 'the rest of it: 14 quarters');
    assert.equal(r.result.used, Math.ceil((hp - 10) / UNIT), '4 Wooden swings (the last one half used)');
    assert.equal(r.result.finds.length, 1);
    // the pace: as many swings as before, whatever the pickaxe: an Obsidian one with its pace used up is let 2 swings'
    // time and the slack, no more (each x3 on the rock: a stone of 24 in 2 swings of 12)
    const t0 = NOW + 40e3;
    w.set('ana', (s) => { s.mining.pick = 'obsidian'; s.mining.at = t0; });
    const stones = more;
    const quick = (await w.send('ana', [{ type: 'mineHit', hits: stones.map((c) => [c, 20]) }], t0 + 2 * T.mining.hitMs)).body.results[0];
    assert.ok(!quick.error, quick.error);
    assert.equal(quick.result.used, 2 + T.mining.slack, 'the pace: 2 swings\' time and the slack');
    assert.deepEqual(quick.result.done, stones.slice(0, 3).map((c) => [c, hp]));
    // never more asked of the database than the rock still takes (mine_hit takes 200 at most)
    assert.ok(w.asks.length > 5 && w.asks.every(({ n, hp: most }) => n >= 1 && n <= most && n <= 200), JSON.stringify(w.asks));
});

test('a pickaxe beside a support: both count, a swing charged once', async () => {
    const w = await world();
    w.set('ben', (s) => { s.mining.pick = 'iron'; s.mining.kit = { support: 1 }; });
    const { out: [cell], floor: floors } = w.stones(1);
    const floor = floors.find((c) => cellXY(c)[1] < 94 && hitTimes(new Map([[c, 'support']]), cell) === 2);
    const put = (await w.send('ben', [{ type: 'minePut', kind: 'support', cells: [floor] }])).body.results[0];
    assert.ok(!put.error, put.error);
    const r = (await w.send('ben', [{ type: 'mineHit', hits: [[cell, 1]] }], NOW + 60e3)).body.results[0];
    assert.ok(!r.error, r.error);
    assert.deepEqual(r.result.done, [[cell, 16]], 'iron x2, by a support x2: 4 hits, 16 quarters');
    assert.equal(r.result.used, 1);
    assert.deepEqual(w.get().mine[mineKey(DAY)].cells[cell].hits, r.result.done[0][1]);
});
