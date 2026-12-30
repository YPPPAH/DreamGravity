// The deep floors' relics (js/game/relics.js; their numbers: js/data/tuning/relics.js): two a floor in the chests of floors
// 3-6, held like the Swift Boots (one counts, the spare ones are for trading), each changing the mine while held.
// (Approved by the user, 2026-12-26; the names "Prospector's Pan" and "Guild Seal" are theirs.)
import test from 'node:test';
import assert from 'node:assert/strict';
import { T } from '../js/data/tuning.js';
import { CARDS } from '../js/data/cards.js';
import { setFeature } from '../js/data/features.js';
import { mineLayout, newMining, lastFloor, hpAt } from '../js/game/mine.js';
import { RELICS, isRelic, relicsOf, relicIn, rollRelic, charmOn, withCharm } from '../js/game/relics.js';
import { BOOTS } from '../js/game/boots.js';
import { claimTreasures } from '../js/game/minetreasure.js';
import { MINE_FINDS } from '../js/game/minelog.js';
import { swingCut, pickUnits, pickHard } from '../js/game/pickaxes.js';
import { boardOrders } from '../js/game/minework.js';
import { fortuneAt } from '../js/game/mineitems.js';
import { treasurePct } from '../js/game/event.js';
import { newSave } from '../js/game/save.js';
import { applyOp } from '../js/game/ops.js';
import { hashSeed, makeRng } from '../js/game/rng.js';
import { playerXpFor, unlockLevel } from '../js/game/player.js';

setFeature('mountains', true);
const NOW = Date.UTC(2027, 2, 10, 12);
const DAY = '2027-03-10';
const L = T.relics.list;
const days = (n, from = Date.UTC(2027, 0, 1)) => Array.from({ length: n }, (_, k) => new Date(from + k * 86400e3).toISOString().slice(0, 10));
/** A save holding the relics named (and its pickaxe). */
const holding = (ids = [], pick = 'bronze') => {
    const s = newSave(7, NOW);
    s.mining = { ...newMining(), pick };
    ids.forEach((id, k) => { s.cards[`r${k}`] = { id }; });
    return s;
};

test('the relics: eight treasure cards, two a floor of 3-6 (Epic on 3-4, Heroic on 5-6), placed with the boots in the mine log', () => {
    assert.equal(RELICS.length, 8);
    for (const f of [3, 4, 5, 6]) assert.equal(relicsOf(f).length, 2, `floor ${f}`);
    assert.deepEqual(relicsOf(3).toSorted(), ['miners_helmet', 'prospectors_pan']);
    assert.deepEqual(relicsOf(5).toSorted(), ['deep_map', 'guild_seal']);
    for (const id of RELICS) {
        assert.equal(CARDS[id]?.kind, 'treasure', id);
        assert.equal(CARDS[id].rarity, L[id].floor <= 4 ? 'epic' : 'heroic', id);
        assert.ok(L[id].floor <= lastFloor(), id);
        assert.ok(isRelic(id));
        assert.ok(MINE_FINDS.includes(id), `${id}: in the mine log`);
    }
    assert.equal(CARDS.prospectors_pan.name, 'Prospector\'s Pan');
    assert.equal(CARDS.guild_seal.name, 'Guild Seal');
    assert.ok(isRelic(BOOTS) && !isRelic('mountain_heart'));
    // in the log: after the boots, before the treasures
    assert.ok(MINE_FINDS.indexOf(BOOTS) < MINE_FINDS.indexOf(RELICS[0]) && MINE_FINDS.indexOf(RELICS.at(-1)) < MINE_FINDS.indexOf('mountain_heart'));
});

test('found in chests of their floor only, in relicIn(floor) of a hundred, either of the two; the same dice on the page and the server', () => {
    assert.deepEqual([relicIn(1), relicIn(2), relicIn(3), relicIn(6)], [0, 0, T.relics.chest[3], T.relics.chest[6]]);
    const got = { 3: {}, 6: {} };
    let n = 0;
    for (const day of days(200)) {
        for (const f of [3, 6]) {
            const lay = mineLayout(day, f);
            lay.kinds.forEach((kind, cell) => {
                if (kind === 'bigchest') { assert.ok(rollRelic(5, day, cell, kind, f) === null || L[rollRelic(5, day, cell, kind, f)].floor === f); return; }
                if (kind !== 'chest') { assert.equal(rollRelic(5, day, cell, kind, f), null); return; }
                n += f === 3;
                const id = rollRelic(5, day, cell, kind, f);
                if (id) { assert.equal(L[id].floor, f); got[f][id] = (got[f][id] || 0) + 1; }
                assert.equal(rollRelic(5, day, cell, kind, f), id, 'the same again');
            });
        }
        if (Object.keys(got[3]).length === 2 && Object.keys(got[6]).length === 2 && n > 2000) break;
    }
    assert.equal(Object.keys(got[3]).length, 2, 'both of floor 3');
    assert.equal(Object.keys(got[6]).length, 2, 'both of floor 6');
    const three = Object.values(got[3]).reduce((a, b) => a + b, 0);
    assert.ok(Math.abs(three / n * 100 - relicIn(3)) < 2, `${(three / n * 100).toFixed(1)}% of ${n} chests`);
    // none on floors 1-2, chest or not
    assert.equal(rollRelic(5, DAY, 10, 'chest', 2), null);
    assert.equal(rollRelic(5, DAY, 10, 'bigchest', 2), null);
    // the boosted chest beside the way down: twice as often (2026-12-30)
    let big = 0;
    for (let cell = 0; cell < 4000; cell++) big += rollRelic(5, DAY, cell, 'bigchest', 3) !== null;
    assert.ok(Math.abs(big / 4000 * 100 - 2 * relicIn(3)) < 2, `${(big / 40).toFixed(1)}% of boosted chests`);
});

test('a chest broken: its relic comes with the rock\'s treasures (numbered by the server as the boots are)', () => {
    let hit = null;
    for (const day of days(120)) {
        const lay = mineLayout(day, 4);
        const cell = lay.kinds.findIndex((k, i) => k === 'chest' && rollRelic(9, day, i, k, 4));
        if (cell >= 0) { hit = { day, cell }; break; }
    }
    assert.ok(hit);
    const s = holding();
    s.seed = 9;
    const out = claimTreasures(s, { claims: [[hit.day, hit.cell, 1, true, 4]] });
    const id = rollRelic(9, hit.day, hit.cell, 'chest', 4);
    assert.ok(out.some((t) => t.id === id && t.floor === 4 && t.cell === hit.cell), JSON.stringify(out));
    assert.ok(!claimTreasures(s, { claims: [[hit.day, hit.cell, 1, false, 4]] }).some((t) => t.id === id), 'not the hits that did not break it');
});

test('the Prospector\'s Pan: 1 rock in 20 gives its finds twice, on the one Fortune roll (never twice over)', () => {
    assert.equal(L.prospectors_pan.bonus.fortunePct, 5);
    assert.equal(fortuneAt(holding(), NOW), 0);
    assert.equal(fortuneAt(holding(['prospectors_pan']), NOW), 5);
    assert.equal(fortuneAt(holding(['prospectors_pan', 'prospectors_pan']), NOW), 5, 'a spare one adds nothing');
});

test('the Titan Gloves: a swing counts 25% more (rounded down); nothing on rock the pickaxe does not dig', () => {
    const units = pickUnits('bronze'), hard = pickHard('bronze');
    assert.equal(swingCut(holding(), hard), units);
    assert.equal(swingCut(holding(['titan_gloves']), hard), Math.floor(units * 1.25));
    assert.equal(swingCut(holding(['titan_gloves']), hard + 1), Math.floor((units / 2) * 1.25), 'half pace, 25% more');
    assert.equal(swingCut(holding(['titan_gloves']), hard + 2), 0);
});

test('the Diamond Tip: rock two harder than the pickaxe digs, at a quarter of the pace (swings only); with the gloves, 25% more of that', () => {
    const units = pickUnits('bronze'), hard = pickHard('bronze');
    assert.equal(L.diamond_tip.bonus.tipHard, 2);
    assert.equal(swingCut(holding(), hard + 2), 0, 'without it: nothing');
    assert.equal(swingCut(holding(['diamond_tip']), hard + 2), Math.floor(units / 4));
    assert.equal(swingCut(holding(['diamond_tip']), hard + 3), 0, 'three harder: still nothing');
    assert.equal(swingCut(holding(['diamond_tip']), hard + 1), units / 2, 'one harder: half, as before');
    assert.equal(swingCut(holding(['diamond_tip']), hard), units);
    assert.equal(swingCut(holding(['diamond_tip', 'titan_gloves']), hard + 2), Math.floor(Math.floor(units / 4) * 1.25));
    // with the Orichalcum Pickaxe (7): floor 6's void crystal (8) at half, and nothing is past it
    assert.equal(swingCut(holding(['diamond_tip'], 'orichalcum'), 9), Math.floor(pickUnits('orichalcum') / 4));
});

test('the Guild Seal: orders on the board pay 25% more coins (to 5); the rest of the order as it was', () => {
    const plain = boardOrders(holding(), DAY);
    const sealed = boardOrders(holding(['guild_seal']), DAY);
    assert.equal(sealed.length, plain.length);
    plain.forEach((o, k) => {
        assert.equal(sealed[k].id, o.id);
        assert.deepEqual(sealed[k].needs, o.needs);
        assert.equal(sealed[k].coins, Math.round((o.coins * 1.25) / 5) * 5, `${o.coins}`);
        assert.ok(sealed[k].coins > o.coins);
    });
});

test('the Geode Charm: 1 rock in 50 also holds a Geode, on dice of its own (after Fortune: one Geode at most)', () => {
    assert.equal(L.geode_charm.bonus.geodePct, 2);
    const s = holding(['geode_charm']);
    let on = 0;
    const N = 20000;
    for (let cell = 0; cell < N; cell++) on += charmOn(s, DAY, cell, 6, NOW);
    assert.ok(Math.abs(on / N * 100 - 2) < 0.4, `${(on / N * 100).toFixed(2)}%`);
    assert.equal(charmOn(holding(), DAY, 5, 6, NOW), false, 'not held: never');
    const cell = [...Array(500).keys()].find((c) => charmOn(s, DAY, c, 6, NOW));
    assert.deepEqual(withCharm({ cards: ['stone'] }, s, DAY, cell, 6, NOW).cards, ['stone', 'geode']);
    assert.deepEqual(withCharm({ cards: ['stone'] }, holding(), DAY, cell, 6, NOW).cards, ['stone']);
});

test('the Miner\'s Helmet, the Deep Map, the Void Lens: what they show is held as a bonus (the page draws it)', () => {
    assert.equal(treasurePct(holding(['miners_helmet']), 'oreSee', NOW), 4);
    assert.equal(treasurePct(holding(['deep_map']), 'gateMap', NOW), 1);
    assert.equal(treasurePct(holding(['void_lens']), 'chestSee', NOW), 12);
    assert.equal(treasurePct(holding(['void_lens', 'void_lens']), 'chestSee', NOW), 12, 'once');
    assert.equal(treasurePct(holding(), 'oreSee', NOW), 0);
});

test('the Geode Charm counts from the move after its chest, not in the move that opens it (bug hunt 5)', () => {
    const lay = mineLayout(DAY, 6), ctx = { now: NOW, dateKey: DAY };
    const chests = lay.kinds.map((k, i) => (k === 'chest' ? i : -1)).filter((i) => i >= 0);
    let seed = null, chest = null;
    for (let sd = 1; sd < 5000 && seed === null; sd++) for (const c of chests) if (rollRelic(sd, DAY, c, 'chest', 6) === 'geode_charm') { seed = sd; chest = c; break; }
    const stone = lay.kinds.findIndex((k, i) => k === 'stone' && makeRng(hashSeed(seed, 'mine-geode', DAY, i, 6)).next() * 100 < L.geode_charm.bonus.geodePct);
    assert.ok(seed !== null && stone >= 0);
    const base = () => { const s = newSave(seed, NOW); s.player.xp = playerXpFor(unlockLevel('mountains')); s.mining = { ...newMining(), pick: 'orichalcum', down: { [DAY]: 6 } }; return s; };
    const claim = (c) => [DAY, c, hpAt(lay, c), true, 6];
    const cardsOf = (r, c) => r.result.finds.find((f) => f.cell === c).cards.map((x) => x.id ?? x);
    const alone = applyOp(base(), { type: 'mineHit', hits: [], done: [], claims: [claim(stone)], swings: 0, floor: 6, day: DAY }, ctx);
    const both = applyOp(base(), { type: 'mineHit', hits: [], done: [], claims: [claim(stone), claim(chest)], swings: 0, floor: 6, day: DAY, serials: [1] }, ctx);
    assert.deepEqual(cardsOf(both, stone), cardsOf(alone, stone), 'no Geode yet');
    assert.ok(Object.values(both.save.cards).some((c) => c.id === 'geode_charm'), 'the charm out of the chest');
    assert.equal(withCharm({ cards: [] }, both.save, DAY, stone, 6, NOW).cards.includes('geode'), true, 'held: it counts from now');
});
