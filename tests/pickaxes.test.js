// Pickaxes (js/game/pickaxes.js, T.pickaxes): made at the tool shed, each from the one before; the best one held digs, a
// swing counting its power on the rock in eighths of a hit (js/game/mine.js UNIT), half on rock one harder than it,
// nothing on rock harder still (the hardness, the owner's rule of 2026-12-25), the same on the page and the server; the
// swings' pace unchanged.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { T } from '../js/data/tuning.js';
import { CARDS } from '../js/data/cards.js';
import { frameOf } from '../js/ui/card.js';
import { setFeature, setLiveOff } from '../js/data/features.js';
import { mineLayout, hpOf, isRock, sides, canHit, reachedFloor, cleanMining, miningInfo, miningXpFor, mineKey, cellXY, UNIT, hardOf, hardCut, ROCK_KINDS, DEEP_KINDS, lastFloor } from '../js/game/mine.js';
import { hitTimes } from '../js/game/minework.js';
import { PICK_IDS, pickOf, pickUnits, pickHard, pickFor, swingsFor, swingHits, pickBefore, pickPrice, pickHeld, pickWhy } from '../js/game/pickaxes.js';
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

test('each pickaxe: its power a whole number of eighths (and half of it), harder, better and later than the one before, made of cards that exist', () => {
    assert.equal(UNIT, 8);
    assert.deepEqual(PICK_IDS, ['wooden', 'copper', 'bronze', 'iron', 'gold', 'obsidian', 'adamantite', 'orichalcum']);
    assert.deepEqual(PICK_IDS.map(pickUnits), [8, 10, 12, 16, 20, 24, 28, 32], 'x1, x1.25, x1.5, x2, x2.5, x3, x3.5, x4');
    assert.deepEqual(PICK_IDS.map(pickHard), [0, 1, 2, 3, 4, 5, 6, 7], 'the hardness of each (the lead\'s numbers)');
    assert.deepEqual(PICK_IDS.map((id) => T.pickaxes.tiers[id].level), [1, 3, 6, 10, 20, 30, 40, 50]);
    assert.deepEqual(PICK_IDS.slice(-2).map((id) => T.pickaxes.tiers[id].rarity), ['heroic', 'elite'], 'the floors further down\'s: the owner\'s');
    for (const [i, id] of PICK_IDS.entries()) {
        const p = T.pickaxes.tiers[id];
        assert.ok(Number.isInteger(p.power * UNIT / 2), `${id}: a whole number of eighths, halved too`);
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

test('the fraction rule: a swing counts power x 8 eighths, half on rock one harder, none harder still; a support doubles it; rocks break in whole swings, the page\'s count', () => {
    const stone = hpOf('stone');
    assert.equal(stone, T.mining.hp.stone * UNIT);
    // the rock's hardness, the lead's numbers (the first floor's; +1 a floor down)
    assert.deepEqual(T.mining.hardness, { dirt: 0, stone: 1, hard: 2, coal: 1, copper: 1, tin: 1, iron: 2, gold: 2, quartz: 2, obsidian: 3, gem: 3,
        chest: 0, geode: 1, fossil: 1, crystal: 2, bigchest: 0, gate: 2, anthracite: 3, silver: 3, fluorite: 3, mithril: 4,
        cobalt: 3, moonstone: 3, platinum: 3, adamantite: 3, orichalcum: 3, sunstone: 3, starmetal: 3, void: 3 });
    assert.ok(ROCK_KINDS.every((k) => Number.isInteger(T.mining.hardness[k])), 'every rock has one');
    // a whole swing as hard or softer, half one harder, nothing two or more harder
    assert.deepEqual([hardCut(10, 1, 0), hardCut(10, 1, 1), hardCut(10, 1, 2), hardCut(10, 1, 3)], [10, 10, 5, 0]);
    // a stone of 6 hits (hardness 1): the Wooden Pickaxe (0) counts half a swing, 12 swings; 5 with the Copper one
    // (1.25 x 5 = 6.25), 4 Bronze, 3 Iron and Gold, 2 Obsidian
    assert.deepEqual(PICK_IDS.map((id) => swingsFor(id, 'stone')), [12, 5, 4, 3, 3, 2, 2, 2]);
    assert.equal(swingsFor('wooden', 'stone'), 2 * T.mining.hp.stone, 'wood on stone: x2');
    assert.equal(swingsFor('wooden', 'dirt'), T.mining.hp.dirt, 'wood on dirt: as before');
    assert.equal(swingsFor('wooden', 'hard'), Infinity, 'wood on hard rock: nothing');
    // copper on floor 2's stone: twice the hits (96) and one harder than the pickaxe (2 to 1: half a swing, 5): 20 swings,
    // where a Bronze Pickaxe (2) takes 8
    assert.equal(hpOf('stone', 2), 2 * stone);
    assert.equal(swingsFor('copper', 'stone', 2), Math.ceil(2 * stone / (pickUnits('copper') / 2)));
    assert.deepEqual([swingsFor('copper', 'stone', 2), swingsFor('bronze', 'stone', 2)], [20, 8]);
    // every rock of every floor: never more swings with a better pickaxe; in full when the pickaxe is as hard
    for (const kind of ROCK_KINDS) {
        for (let f = 1; f <= lastFloor(); f++) {
            const sw = PICK_IDS.map((id) => swingsFor(id, kind, f));
            for (let i = 1; i < sw.length; i++) assert.ok(sw[i] <= sw[i - 1], `${kind}, floor ${f}: ${sw}`);
            for (const id of PICK_IDS) if (hardOf(kind, f) <= pickHard(id)) assert.equal(swingsFor(id, kind, f), Math.ceil(hpOf(kind, f) / pickUnits(id)));
        }
    }
    // every rock that lies on a floor breaks with some pickaxe: the first four's with today's (the Obsidian Pickaxe: the
    // third's mithril, 4 + 2, and the fourth's own finds, 3 + 3, at its half pace), the fifth's and the sixth's with the
    // pickaxes that come with them (the Orichalcum one: the sixth's own finds, 3 + 5, at its half pace)
    const lying = (f) => new Set(['2027-01-01', '2027-01-02', '2027-01-03'].flatMap((d) => mineLayout(d, f).kinds).filter(isRock));
    for (let f = 1; f <= 4; f++) for (const kind of lying(f)) assert.ok(swingsFor('obsidian', kind, f) < Infinity, `${kind}, floor ${f}: the Obsidian Pickaxe`);
    for (let f = 1; f <= lastFloor(); f++) for (const kind of lying(f)) assert.ok(swingsFor(PICK_IDS.at(-1), kind, f) < Infinity, `${kind}, floor ${f}`);
    // (the fifth's own finds, what the Orichalcum Pickaxe is made of, break with the Adamantite one; its mithril, 4 + 4, waits)
    for (const kind of ['dirt', 'stone', 'hard', 'orichalcum', 'sunstone']) assert.ok(swingsFor('adamantite', kind, 5) < Infinity, `${kind}, floor 5: the Adamantite Pickaxe`);
    assert.equal(swingsFor('obsidian', 'hard', 6), Infinity, 'the sixth floor\'s hard rock: past the Obsidian Pickaxe');
    assert.equal(swingsFor('orichalcum', 'starmetal', 6), Math.ceil(hpOf('starmetal', 6) / (pickUnits('orichalcum') / 2)), 'starmetal: at the best pickaxe\'s half pace');
    assert.equal(swingsFor('adamantite', 'orichalcum', 5), Math.ceil(hpOf('orichalcum', 5) / (pickUnits('adamantite') / 2)), 'orichalcum: at the Adamantite one\'s half pace');
    assert.equal(swingsFor('adamantite', 'starmetal', 6), Infinity, 'starmetal: past the Adamantite Pickaxe');
    assert.deepEqual([pickFor(2), pickFor(5), pickFor(6), pickFor(7), pickFor(8)], ['copper', 'gold', 'obsidian', 'adamantite', 'orichalcum'], 'the least pickaxe that breaks it at all');
    // a save's swing: its pickaxe's, beside a support twice that
    const s = player();
    s.mining.pick = 'copper';
    const lay = mineLayout(DAY);
    const cell = lay.kinds.findIndex((k, i) => canHit(lay, new Map(), i) && hardOf(k) <= 1);
    assert.equal(swingHits(s, new Map(), cell, lay), 10);
    const support = [...reachedFloor(lay, new Map())].find((c) => hitTimes(new Map([[c, 'support']]), cell) === 2);
    assert.equal(swingHits(s, new Map([[support, 'support']]), cell, lay), 20);
    assert.equal(swingsToBreak(stone, 20), 3, 'a stone: 3 swings of a Copper Pickaxe by a support (2.5 hits each)');
    // the page's swing on rock too hard for the pickaxe: nothing (it is not swung); one harder: half, a support still doubles
    const wood = player();
    const hardCell = lay.kinds.findIndex((k) => k === 'hard'), stoneCell = lay.kinds.findIndex((k) => k === 'stone');
    assert.equal(swingHits(wood, new Map(), hardCell, lay), 0, 'wood on hard rock');
    assert.equal(swingHits(wood, new Map(), stoneCell, lay), UNIT / 2, 'wood on stone: half a swing');
    const near = [...Array(lay.g.size).keys()].find((c) => lay.kinds[c] === 'open' && hitTimes(new Map([[c, 'support']]), stoneCell) === 2);
    if (near !== undefined) assert.equal(swingHits(wood, new Map([[near, 'support']]), stoneCell, lay), UNIT);
    // floor 2: its stone is 2, so a Copper Pickaxe counts half there, a Bronze one in full
    const l2 = mineLayout(DAY, 2), s2 = l2.kinds.findIndex((k) => k === 'stone');
    assert.equal(swingHits(s, new Map(), s2, l2), pickUnits('copper') / 2, 'copper on floor 2\'s stone: x2 the swings');
    s.mining.pick = 'bronze';
    assert.equal(swingHits(s, new Map(), s2, l2), pickUnits('bronze'));
    // the lower floor's own ores: 3 to Rare, Epic mithril 4 (mine); a floor down, one more
    assert.deepEqual(DEEP_KINDS.slice(0, 4).map((k) => hardOf(k, 2)), [4, 4, 4, 5]);
    // each floor further down's own ore and gem: 3, so 5 on the third, 6 the fourth, 7 the fifth, 8 the sixth
    assert.deepEqual(DEEP_KINDS.slice(4).map((k, i) => hardOf(k, 3 + (i >> 1))), [5, 5, 6, 6, 7, 7, 8, 8]);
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
    const put = (fn) => { const v = structuredClone(value); fn(v); store.set(v); };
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
    return { db, send, set, put, asks, stones, get: () => value };
}

test('the server counts a swing by the pickaxe held, at the same pace: the rock breaks on the swing the page shows it', async () => {
    const w = await world();
    w.set('ana', (s) => { s.mining.pick = 'copper'; });
    const [a, b, ...more] = w.stones(6).out;
    const hp = hpOf('stone');                                     // 48 eighths: 5 swings of copper (50)
    // 4 swings: 40 of 48, not broken (the page shows it whole too)
    let r = (await w.send('ana', [{ type: 'mineHit', hits: [[a, 4]] }])).body.results[0];
    assert.ok(!r.error, r.error);
    assert.deepEqual(r.result.done, [[a, 40]]);
    assert.equal(r.result.used, 4, 'charged in swings');
    assert.equal(r.result.finds.length, 0);
    // the fifth breaks it: 4 counted (what the rock still took), one swing charged
    r = (await w.send('ana', [{ type: 'mineHit', hits: [[a, 3]] }], NOW + 10e3)).body.results[0];
    assert.deepEqual(r.result.done, [[a, hp - 40]]);
    assert.equal(r.result.used, 1, 'only the swing it took');
    assert.equal(r.result.finds.length, 1, 'ana broke it');
    // ben, Wooden, on a stone ana started: their hits count by their own pickaxes and the stone's hardness, together
    // (ana's Copper one, as hard as the stone, 10 a swing; ben's Wooden one, one under it, half a swing: 4)
    r = (await w.send('ana', [{ type: 'mineHit', hits: [[b, 2]] }], NOW + 20e3)).body.results[0];
    assert.deepEqual(r.result.done, [[b, 20]]);
    r = (await w.send('ben', [{ type: 'mineHit', hits: [[b, 9]] }], NOW + 21e3)).body.results[0];
    assert.deepEqual(r.result.done, [[b, hp - 20]], 'the rest of it: 28 eighths');
    assert.equal(r.result.used, Math.ceil((hp - 20) / (UNIT / 2)), '7 Wooden swings, each half');
    assert.equal(r.result.finds.length, 1);
    assert.equal(w.get().mine[mineKey(DAY)].cells[b].hits, hp, 'both counted: 20 + 28');
    // the pace: as many swings as before, whatever the pickaxe: an Obsidian one with its pace used up is let 2 swings'
    // time and the slack, no more (each x3 on the rock: a stone of 48 in 2 swings of 24)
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
    assert.deepEqual(r.result.done, [[cell, 32]], 'iron x2, by a support x2: 4 hits, 32 eighths');
    assert.equal(r.result.used, 1);
    assert.deepEqual(w.get().mine[mineKey(DAY)].cells[cell].hits, r.result.done[0][1]);
});

test('hardness on the server: a Wooden Pickaxe on hard rock counts nothing and spends no pace; wood on stone takes twice the swings', async () => {
    const w = await world();
    const lay = mineLayout(DAY), start = reachedFloor(lay, new Map());
    // the way dug from the way in to the nearest hard rock and the nearest stone (as the stones helper does)
    const back = new Map([...start].map((i) => [i, null])), todo = [...start], order = [];
    while (todo.length) {
        const i = todo.shift();
        order.push(i);
        for (const j of sides(i)) if (!back.has(j) && lay.kinds[j] !== 'wall') { back.set(j, i); todo.push(j); }
    }
    const hard = order.find((i) => lay.kinds[i] === 'hard'), stone = order.find((i) => lay.kinds[i] === 'stone');
    w.put((v) => {
        const m = v.mine[mineKey(DAY)] ||= { cells: {}, by: {} };
        for (const cell of [hard, stone]) for (let i = back.get(cell); i !== null && !start.has(i); i = back.get(i)) if (isRock(lay.kinds[i])) m.cells[i] = { hits: hpOf(lay.kinds[i]), hp: hpOf(lay.kinds[i]) };
        v.saves.ana.data.mining.at = NOW - 60e3;
    });
    const before = structuredClone(w.get().saves.ana.data.mining);
    assert.equal(before.pick, 'wooden');
    let r = (await w.send('ana', [{ type: 'mineHit', hits: [[hard, 5]] }])).body.results[0];
    assert.ok(!r.error, r.error);
    assert.deepEqual([r.result.used, r.result.done], [0, []], 'wood on hard rock: nothing');
    const after = w.get().saves.ana.data.mining;
    assert.deepEqual([after.at, after.hits], [before.at, before.hits], 'no swing, no pace spent');
    assert.ok(!w.get().mine[mineKey(DAY)].cells[hard]?.hits, 'the rock untouched');
    // wood on stone: half a swing each, twice the swings
    r = (await w.send('ana', [{ type: 'mineHit', hits: [[stone, 3]] }], NOW + 5e3)).body.results[0];
    assert.deepEqual(r.result.done, [[stone, 3 * UNIT / 2]]);
    assert.equal(r.result.used, 3);
    // a Copper Pickaxe on the same hard rock: half a swing (one harder), counted
    w.set('ana', (s) => { s.mining.pick = 'copper'; });
    r = (await w.send('ana', [{ type: 'mineHit', hits: [[hard, 2]] }], NOW + 10e3)).body.results[0];
    assert.deepEqual(r.result.done, [[hard, 2 * pickUnits('copper') / 2]]);
});

test('one frame for each rarity, whatever the card (the owner\'s rule 17, 2026-12-31), materials aside (its exception)', () => {
    const byRarity = {};
    for (const def of Object.values(CARDS)) {
        if (def.kind === 'material') continue;
        (byRarity[def.rarity] ||= new Set()).add(frameOf(def));
    }
    for (const [rarity, frames] of Object.entries(byRarity)) assert.equal(frames.size, 1, `${rarity}: ${[...frames]}`);
    for (const r of ['heroic', 'elite']) assert.deepEqual([...byRarity[r]], [`gear-${r}`], `the ${r} cards wear the frame drawn for the pickaxes`);
    const fish = Object.values(CARDS).find((d) => d.kind === 'fish' && d.rarity === 'heroic');
    assert.equal(frameOf(fish), 'gear-heroic', 'a Heroic fish too');
    for (const def of Object.values(CARDS).filter((d) => d.kind === 'material' && d.wild && ['uncommon', 'rare', 'epic'].includes(d.rarity))) {
        assert.equal(frameOf(def), `material-${def.rarity}`, def.id);
    }
    for (const name of new Set(Object.values(CARDS).map(frameOf))) assert.ok(readFileSync(new URL(`../assets/frame/${name}.png`, import.meta.url)).length > 100, name);
});

test('the Heroic, Elite and Legendary pickaxes wear frames of their own (the owner\'s picks, 2026-12-26), 72 x 94 like the rest', () => {
    const size = (file) => { const b = readFileSync(new URL(`../assets/frame/${file}`, import.meta.url)); return [b.readUInt32BE(16), b.readUInt32BE(20)]; };
    for (const r of ['heroic', 'elite', 'legendary']) assert.deepEqual(size(`gear-${r}.png`), [72, 94], `gear-${r}.png`);
    const top = Object.entries(T.pickaxes.tiers).filter(([, p]) => ['heroic', 'elite', 'legendary'].includes(p.rarity));
    assert.deepEqual(top.map(([id]) => id).sort(), ['adamantite', 'orichalcum'], 'the two of the deeper floors');
    for (const [id] of top) assert.equal(frameOf({ id: `gear-pick_${id}`, kind: 'gear', rarity: T.pickaxes.tiers[id].rarity }), `gear-${T.pickaxes.tiers[id].rarity}`, `the ${id} pickaxe card wears gear-<rarity>.png`);
    for (const id of ['adamantite', 'orichalcum']) {
        for (const f of [`art/gear-pick_${id}.png`, `mine/pick-${id}.png`, `mine/pickaxe-${id}.png`]) {
            assert.ok(readFileSync(new URL(`../assets/${f}`, import.meta.url)).length > 100, f);
        }
    }
});

test('the Chest\'s Tools: every pickaxe and rod owned, the ones in use first; counted as its All chip counts them', async () => {
    const { itemsHeld, toolsHeld } = await import('../js/ui/screens/chest.js');
    const { isOpen } = await import('../js/game/player.js');
    const s = give(player(1), { copper_ore: 3 });
    s.packs.starter = 2;
    const tools = toolsHeld(s);
    assert.equal(itemsHeld(s), 2 + 3 + tools.length, 'two packs, three ores and the tools');
    assert.deepEqual(tools.filter((x) => x.kind === 'pick'), [{ kind: 'pick', id: 'wooden', using: true }]);
    // a better pickaxe and rod: those before them are owned too (as the blacksmith and the fishing shop say), a rod built
    // at the mill only while in use, and the otters' rod
    s.mining.pick = 'bronze'; s.fishing.rod = 'carbon'; s.river = { ...(s.river || {}), otterRod: 'bamboo' };
    const held = toolsHeld(s).map((x) => `${x.kind}:${x.id}${x.using ? '*' : ''}`);
    assert.ok(held.includes('pick:bronze*') && held.includes('otterRod:bamboo'), held.join());
    if (isOpen(s, 'lake')) assert.deepEqual(held.filter((x) => x.startsWith('rod:')), ['rod:wooden', 'rod:bamboo', 'rod:carbon*']);
    assert.ok(!held.includes('rod:leaping'), 'the mill rod is not owned till built');
    s.fishing.rod = 'leaping';
    assert.ok(toolsHeld(s).some((x) => x.kind === 'rod' && x.id === 'leaping' && x.using));
    s.player.xp = 0;
    assert.ok(!toolsHeld(s).some((x) => x.kind === 'pick'), 'the Mountains not open yet: no pickaxe shown, none counted');
});
