// The Mining level's rewards (T.mining.track, paid by js/game/minelog.js gainMiningXp: the one place every Mining XP
// goes through) and the Small Geode they give, cracked at the geode cutter at its own price and odds (T.mining.geodeCut,
// js/game/forage.js crackGeode). (The owner's ask, 2026-12-25: "mining level maybe some lower grade geodes some
// minerals and some packs".)
import test from 'node:test';
import assert from 'node:assert/strict';
import { T } from '../js/data/tuning.js';
import { CARDS } from '../js/data/cards.js';
import { setFeature } from '../js/data/features.js';
import { mineLayout, canHit, hpOf, UNIT, miningInfo, miningXpFor, miningTrackBetween } from '../js/game/mine.js';
import { gainMiningXp } from '../js/game/minelog.js';
import { boardOrders } from '../js/game/minework.js';
import { POOLS, crackGeode, geodeCutOf, GEODES } from '../js/game/forage.js';
import { starAt, starTurn } from '../js/game/nightlife.js';
import { isStack, heldOf } from '../js/game/cards.js';
import { newSave, validate } from '../js/game/save.js';
import { applyOp, mintPlan } from '../js/game/ops.js';
import { playerXpFor, unlockLevel } from '../js/game/player.js';
import { dropsOf, usesOf, packFrom, forgetUses } from '../js/game/uses.js';
import { play } from '../server/play.js';
import { memoryDb } from '../server/memory-db.js';

setFeature('mountains', true);
const NOW = Date.UTC(2027, 2, 10, 12);
const DAY = new Date(NOW).toISOString().slice(0, 10);
const ctx = (now = NOW) => ({ now, dateKey: new Date(now).toISOString().slice(0, 10) });
const M = T.mining;
/** The Mining XP that reaches level L. */
const xpTo = (L) => Array.from({ length: L - 1 }, (_, i) => miningXpFor(i + 1)).reduce((a, b) => a + b, 0);
/** A save that may go to the Mountains, `left` Mining XP short of level `L`. */
function miner(seed, L = 2, left = 1) {
    const s = newSave(seed, NOW);
    s.player.xp = playerXpFor(unlockLevel('mountains'));
    s.mining.xp = xpTo(L) - left;
    return s;
}
/** What the track's levels after `from`, up to `to`, give in all: { packs: { id: n }, cards: { id: n } }. */
function trackSum(from, to) {
    const out = { packs: {}, cards: {} };
    for (const r of miningTrackBetween(from, to)) for (const key of ['packs', 'cards']) for (const [id, n] of Object.entries(r[key] || {})) out[key][id] = (out[key][id] || 0) + n;
    return out;
}
/** What a save gained of packs and stacks since `before`. */
function gained(before, after) {
    const out = { packs: {}, cards: {} };
    for (const [id, n] of Object.entries(after.packs)) if (n !== (before.packs[id] || 0)) out.packs[id] = n - (before.packs[id] || 0);
    for (const [id, n] of Object.entries(after.stacks)) if (n !== (before.stacks[id] || 0)) out.cards[id] = n - (before.stacks[id] || 0);
    return out;
}

test('the track: every Mining level from 2 to the top gives something; its packs are packs, its cards materials held on counts', () => {
    const levels = Object.keys(M.track).map(Number);
    assert.deepEqual(levels, Array.from({ length: M.maxLevel - 1 }, (_, i) => i + 2), 'each level, 2 to the top, once');
    for (const [lv, r] of Object.entries(M.track)) {
        assert.ok(Object.keys(r).length && Object.keys(r).every((k) => k === 'packs' || k === 'cards'), `${lv}: packs and cards only`);
        for (const [p, n] of Object.entries(r.packs || {})) {
            assert.ok(T.packs[p], `${lv}: there is no pack "${p}"`);
            assert.ok(Number.isInteger(n) && n > 0, `${lv}: ${p} x${n}`);
        }
        for (const [id, n] of Object.entries(r.cards || {})) {
            assert.ok(CARDS[id], `${lv}: there is no card "${id}"`);
            assert.ok(CARDS[id].kind === 'material' && isStack(id), `${lv}: ${id} is a material, held as a count`);
            assert.ok(Number.isInteger(n) && n > 0, `${lv}: ${id} x${n}`);
        }
    }
    // the Small Geode: a Mining level's only (in no rock, pack or merchant: made), cut at the geode cutter
    assert.equal(CARDS.small_geode.rarity, 'uncommon');
    assert.ok(CARDS.small_geode.made && CARDS.small_geode.source === 'mine');
    assert.ok(Object.values(POOLS).every((tiers) => Object.values(tiers).every((ids) => !ids.includes('small_geode'))), 'in no foraging pool');
    assert.ok(Object.values(M.loot).every((list) => list.every(([id]) => id !== 'small_geode')), 'in no rock of the mine');
    assert.deepEqual(miningTrackBetween(3, 3), []);
    assert.deepEqual(miningTrackBetween(1, 3).map((r) => r.level), [2, 3]);
});

test('gainMiningXp pays each level reached once, its packs and its materials; XP within a level pays nothing', () => {
    const s = miner(5, 2, 1);
    const at = structuredClone(s);
    assert.deepEqual(gainMiningXp(s, 0, DAY, NOW), []);
    assert.deepEqual(gained(at, s), { packs: {}, cards: {} }, 'nothing for nothing');
    // one XP short of level 2: that one XP reaches it
    let paid = gainMiningXp(s, 1, DAY, NOW);
    assert.deepEqual(paid, [{ level: 2, ...M.track[2] }]);
    assert.equal(heldOf(s, 'small_geode'), M.track[2].cards.small_geode);
    assert.equal(s.index.small_geode.n, M.track[2].cards.small_geode, 'on the index too');
    assert.deepEqual(gainMiningXp(s, 1, DAY, NOW), [], 'more of level 2: nothing');
    // three levels at once: each of them paid
    const before = structuredClone(s);
    paid = gainMiningXp(s, xpTo(5) - s.mining.xp, DAY, NOW);
    assert.deepEqual(paid.map((r) => r.level), [3, 4, 5]);
    assert.deepEqual(gained(before, s), trackSum(2, 5));
    assert.equal(miningInfo(s.mining.xp).level, 5);
    // all the way up, a little at a time: every level paid once, nothing twice
    const t = miner(6, 2, miningXpFor(1));
    const start = structuredClone(t);
    const levels = [];
    for (let k = 0; k < 4000 && !miningInfo(t.mining.xp).max; k++) levels.push(...gainMiningXp(t, 97 + (k % 5) * 61, DAY, NOW).map((r) => r.level));
    assert.deepEqual(levels, Object.keys(M.track).map(Number), 'each level once, in order');
    assert.deepEqual(gained(start, t), trackSum(1, M.maxLevel));
    assert.deepEqual(gainMiningXp(t, 1e6, DAY, NOW), [], 'past the top: nothing');
    assert.equal(validate(t).mining.xp, t.mining.xp);
});

test('every Mining XP pays the track: a rock broken, an order filled, a shooting star', () => {
    // a rock broken (mineHit): one XP short of level 2
    const lay = mineLayout(DAY);
    const cell = lay.kinds.findIndex((k) => k === 'copper');
    let s = miner(7, 2, 1);
    const hit = applyOp(s, { type: 'mineHit', done: [[cell, 3]], claims: [[DAY, cell, 3, true]] }, ctx());
    assert.ok(hit.result.xp > 0 && hit.result.levelUp);
    assert.deepEqual(hit.result.rewards, [{ level: 2, ...M.track[2] }]);
    assert.equal(heldOf(hit.save, 'small_geode'), M.track[2].cards.small_geode);
    // the next rock, within level 2: no rewards said
    const cell2 = lay.kinds.findIndex((k, i) => k === 'copper' && i !== cell);
    const again = applyOp(hit.save, { type: 'mineHit', done: [[cell2, 3]], claims: [[DAY, cell2, 3, true]] }, ctx());
    assert.ok(!again.result.levelUp && !('rewards' in again.result));
    assert.equal(heldOf(again.save, 'small_geode'), M.track[2].cards.small_geode, 'nothing paid twice');
    // an order filled: one XP short of level 5 (a pack)
    s = miner(8, 5, 1);
    s = applyOp(s, { type: 'mineHit', done: [], claims: [] }, ctx()).save;
    const o = boardOrders(s, DAY)[0];
    for (const [id, n] of Object.entries(o.needs)) s.stacks[id] = n;
    const packs = s.packs.materials || 0;
    const fill = applyOp(s, { type: 'orderFill', slot: 0, id: o.id }, ctx());
    assert.ok(fill.result.levelUp);
    assert.deepEqual(fill.result.rewards.map((r) => r.level)[0], 5);
    assert.equal(fill.save.packs.materials, packs + M.track[5].packs.materials + (o.pack === 'materials' ? 1 : 0));
    // a shooting star of Mining XP: one XP short of level 3
    const X = T.night.life.stars.xp, was = structuredClone(X);
    for (const k of Object.keys(X)) if (k !== 'mining') delete X[k];
    try {
        const night = Date.UTC(2026, 11, 10, 22);
        let st = null;
        for (let t = starTurn(night); !st && t < starTurn(night) + 500; t++) { const x = starAt(t); if (x && x.from >= night) st = x; }
        s = miner(9, 3, 1);
        s.fishing.xp = 80000;                // (fishing level 39: the River open, for a star over it)
        const star = applyOp(s, { type: 'starCatch', star: st.turn }, ctx(st.from + 5));
        assert.equal(star.result.kind, 'mining');
        assert.equal(star.result.levelUp, 3);
        assert.deepEqual(star.result.rewards, [{ level: 3, ...M.track[3] }]);
        assert.equal(heldOf(star.save, 'copper_ore') - heldOf(s, 'copper_ore'), M.track[3].cards.copper_ore);
        assert.deepEqual(mintPlan(s, { type: 'starCatch', star: st.turn }), [], 'materials on counts: no card numbers');
    } finally { for (const k of Object.keys(X)) delete X[k]; Object.assign(X, was); }
});

test('the Small Geode at the geode cutter: its own price and odds, from the Geode\'s pools; the Geode the same as ever', () => {
    const cut = geodeCutOf('small_geode');
    assert.deepEqual(cut, { id: 'small_geode', coins: 50, odds: { gem: 8, uncommon: 42, junk: 50 }, counter: 'smallGeode' });
    assert.deepEqual(geodeCutOf('geode'), { id: 'geode', coins: M.geodeCut.coins, odds: T.forage.geode, counter: 'geode' });
    assert.equal(geodeCutOf('ruby'), null);
    assert.deepEqual(GEODES, ['geode', 'small_geode']);
    // the Geode: what it gave before for the same seed and number (its odds the default)
    for (let no = 0; no < 300; no++) assert.deepEqual(crackGeode(9, no, T.forage.geode, 'geode'), crackGeode(9, no));
    assert.deepEqual([0, 1, 2, 3, 4, 5].map((no) => crackGeode(9, no).id), [0, 1, 2, 3, 4, 5].map((no) => crackGeode(9, no, T.forage.geode).id));
    // the Small Geode: its odds, played out
    const kinds = { gem: 0, uncommon: 0, junk: 0 };
    const N = 20000;
    for (let no = 0; no < N; no++) {
        const g = crackGeode(9, no, cut.odds, 'small_geode');
        kinds[g.gem ? 'gem' : CARDS[g.id].rarity]++;
        assert.ok(g.gem ? T.forage.gems.includes(g.id) : POOLS.rock[CARDS[g.id].rarity].includes(g.id));
    }
    for (const k of ['gem', 'uncommon', 'junk']) assert.ok(Math.abs((kinds[k] / N) * 100 - cut.odds[k]) < 1.5, `${k}: ${kinds[k]}`);
    // cut: its price, one used up, its own count of draws; the Geode's count untouched
    const s = miner(10, 2, 1);
    s.stacks.small_geode = 2;
    s.stacks.geode = 1;
    s.coins = 120;
    assert.throws(() => applyOp(s, { type: 'openGeode', id: 'ruby' }, ctx()), /no such thing/);
    const one = applyOp(s, { type: 'openGeode', id: 'small_geode' }, ctx());
    assert.equal(one.save.coins, 70, '50 coins');
    assert.equal(one.save.stacks.small_geode, 1);
    assert.equal(one.save.stacks.geode, 1, 'the Geode kept');
    assert.deepEqual([one.save.counters.smallGeode, one.save.counters.geode], [1, 0]);
    assert.equal(one.result.id, 'small_geode');
    assert.equal(one.result.cards[0].id, crackGeode(s.seed, 0, cut.odds, 'small_geode').id, 'the first of its own draws');
    assert.deepEqual(mintPlan(s, { type: 'openGeode', id: 'small_geode' }), [], 'a gem or a stone: no number');
    const two = applyOp(one.save, { type: 'openGeode', id: 'small_geode' }, ctx());
    assert.equal(two.save.stacks.small_geode, undefined, 'the last one gone');
    assert.throws(() => applyOp(two.save, { type: 'openGeode', id: 'small_geode' }, ctx()), /no Small Geode/);
    assert.throws(() => applyOp(two.save, { type: 'openGeode' }, ctx()), /asks 200 coins/, 'the Geode (none said) at its own price');
    assert.equal(validate(two.save).counters.smallGeode, 2, 'its count kept by the save');
    // what the Library's lists say: where it comes from, what it is for
    forgetUses();
    assert.ok(dropsOf('small_geode').some((r) => r.at === 'track.mining' && r.place === 'Mining levels'));
    assert.ok(packFrom('materials').some((r) => r.at === 'track.mining' && r.place === 'Mining levels'), 'a pack the track gives');
    const use = usesOf('small_geode').find((r) => r.at === 'geode');
    assert.deepEqual([use.place, use.with], ['Geode cutter', [{ coins: 50 }]]);
    const ruby = dropsOf('ruby').find((r) => r.at === 'geode.small');
    assert.ok(Math.abs(ruby.pct - cut.odds.gem / T.forage.gems.length) < 1e-9, 'a gem: its share of the gem odds');
});

test('the server: a Mining level reached pays its rewards in the stored save, and a Small Geode is cut there', async () => {
    let value = null;
    const store = { get: () => value, set: (v) => { value = structuredClone(v); } };
    const db = memoryDb(store);
    let seeds = 500;
    const send = (ops, now = NOW) => play({ user: 'ana', verified: true, ops, db, now, seed: () => seeds++ });
    await send([]);
    const v = structuredClone(value);
    v.saves.ana.data.player = { xp: playerXpFor(unlockLevel('mountains')) };
    v.saves.ana.data.mining.xp = xpTo(2) - 1;
    v.saves.ana.data.coins = 60;
    store.set(v);
    const lay = mineLayout(DAY);
    const cell = lay.kinds.findIndex((k, i) => k === 'dirt' && canHit(lay, new Map(), i));
    const r = (await send([{ type: 'mineHit', hits: [[cell, hpOf('dirt') / UNIT]] }], NOW + 60000)).body.results[0];
    assert.ok(!r.error, JSON.stringify(r));
    assert.ok(r.result.levelUp);
    assert.deepEqual(r.result.rewards, [{ level: 2, ...M.track[2] }]);
    assert.equal(value.saves.ana.data.stacks.small_geode, M.track[2].cards.small_geode, 'kept in the stored save');
    // the Small Geode cut on the server: the move's `id` gets through
    const c = (await send([{ type: 'openGeode', id: 'small_geode' }], NOW + 120000)).body.results[0];
    assert.ok(!c.error, JSON.stringify(c));
    assert.equal(c.result.id, 'small_geode');
    assert.equal(value.saves.ana.data.coins, 10);
    assert.equal(value.saves.ana.data.stacks.small_geode, undefined);
    assert.equal(value.saves.ana.data.counters.smallGeode, 1);
});
