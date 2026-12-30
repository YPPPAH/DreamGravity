// The Swift Boots (js/game/boots.js, their numbers js/data/tuning/boots.js): a treasure card of the mine's chests (Epic,
// js/data/cards.js swift_boots), on every floor, for the player whose hit breaks the chest, again and again: each pair a
// card, numbered by the server and told to everybody. Held, the hero walks 25% faster, one pair worn however many are
// held (js/ui/boots.js: on or off, kept on the device); the spare pairs are for trading. (The owner, 2026-12-25: 7
// chests of a hundred; then "swift boots do not stack dupes are just to trade".)
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { T } from '../js/data/tuning.js';
import { CARDS } from '../js/data/cards.js';
import { setFeature } from '../js/data/features.js';
import { mineLayout, hpAt, isRock, sides, mineKey, canHit, rollFinds, newMining, miningXpFor, xpOf } from '../js/game/mine.js';
import { swingsFor } from '../js/game/pickaxes.js';
import { BOOTS, bootsPace, bootsIn, rollBoots, holdsBoots } from '../js/game/boots.js';
import { MINE_TREASURES } from '../js/game/minetreasure.js';
import { MINE_FINDS } from '../js/game/minelog.js';
import { treasurePct } from '../js/game/event.js';
import { hashSeed, makeRng } from '../js/game/rng.js';
import { uidOf } from '../js/game/cards.js';
import { cantList, cantSwap } from '../js/game/trade.js';
import { newSave, validate, startOver } from '../js/game/save.js';
import { applyOp, mintPlan } from '../js/game/ops.js';
import { profileOf } from '../js/game/profile.js';
import { EARNED_PETS } from '../js/game/pets.js';
import { playerXpFor, unlockLevel } from '../js/game/player.js';
import { wingOf } from '../js/game/museum.js';
import { MERCHANT_KINDS, poolOf } from '../js/game/merchant.js';
import { play } from '../server/play.js';
import { memoryDb } from '../server/memory-db.js';

setFeature('mountains', true);
const NOW = Date.UTC(2027, 2, 10, 12);
const DAY = '2027-03-10';
const ctx = (now = NOW) => ({ now, dateKey: new Date(now).toISOString().slice(0, 10) });
const days = (n, from = Date.UTC(2027, 0, 1)) => Array.from({ length: n }, (_, k) => new Date(from + k * 86400e3).toISOString().slice(0, 10));
/** Mining XP to be at level L. */
const xpAt = (L) => Array.from({ length: L - 1 }, (_, k) => miningXpFor(k + 1)).reduce((a, b) => a + b, 0);
/** The roll the boots had as an item (rollRelic, until 2026-12-25): a chest's own dice, its first number under 7 in 100. */
const asAnItem = (seed, day, cell, floor = 1) => makeRng(floor > 1 ? hashSeed(seed, 'mine-relic', day, cell, floor) : hashSeed(seed, 'mine-relic', day, cell)).next() * 100 < 7;
/** A seed whose dice put the boots in every one of `chests` ([cell, floor]) of DAY's mine (the page's roll and the
 *  server's), and in none of `not`. */
const seedFor = (chests, from = 1, not = []) => {
    for (let s = from; ; s++) if (chests.every(([c, f]) => rollBoots(s, DAY, c, 'chest', f) === BOOTS) && !not.some(([c, f]) => rollBoots(s, DAY, c, 'chest', f))) return s;
};
const chestsOf = (lay) => lay.kinds.flatMap((k, i) => (k === 'chest' ? [i] : []));
/** A card of the boots, numbered n. */
const pair = (n) => ({ id: BOOTS, n, q: {}, xp: 0, at: NOW });
/** A save holding these cards (and no others). */
const holding = (...cards) => ({ ...newSave(4, NOW), cards: Object.fromEntries(cards.map((c) => [uidOf(c), c])) });

test('the Swift Boots: an Epic treasure card of the mine\'s chests, not one of the rocks\' treasures; 25% faster; its picture drawn', () => {
    const d = CARDS[BOOTS];
    assert.deepEqual([d.id, d.name, d.kind, d.rarity, d.source, d.price], ['swift_boots', 'Swift Boots', 'treasure', 'epic', 'chest', 5000]);
    assert.deepEqual(T.boots, { walkPct: 25, mine: { chest: 7, bigchest: 14 } }, 'the boosted chest beside the way down: twice a chest\'s');
    assert.equal(T.items.boots, undefined, 'an item no more');
    assert.ok(!MINE_TREASURES.includes(BOOTS), 'not one of the one-in-a-million treasures of any rock');
    assert.ok(MINE_FINDS.includes(BOOTS), 'in the Mine log');
    assert.equal(bootsIn('chest'), 7);
    assert.equal(bootsIn('bigchest'), 14);
    for (const k of Object.keys(T.mining.hp).filter((x) => x !== 'chest' && x !== 'bigchest')) assert.equal(bootsIn(k), 0, k);
    for (const dir of ['art', 'sil']) {
        const png = readFileSync(`assets/${dir}/${BOOTS}.png`);
        assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [48, 36], `its ${dir === 'art' ? 'picture' : 'silhouette'}`);
    }
    // (the chest's loot is as it was: the boots are rolled on dice of their own)
    assert.ok(!T.mining.loot.chest.some(([id]) => /boots/.test(id)));
});

test('the drop: the chests that held them as an item hold them as a card (the same dice): about 7 in a hundred, on either floor', () => {
    let n = 0, got = 0;
    const on1 = [], on2 = [];
    for (let seed = 1; seed <= 400; seed++) {
        for (const cell of [130, 2201, 5017, 7777, 9001]) {
            for (const floor of [1, 2]) {
                const r = rollBoots(seed, DAY, cell, 'chest', floor);
                assert.equal(r, asAnItem(seed, DAY, cell, floor) ? BOOTS : null, 'as the item\'s roll');
                assert.equal(rollBoots(seed, DAY, cell, 'stone', floor), null, 'only chests');
                n++;
                if (r) got++;
                (floor === 1 ? on1 : on2).push(!!r);
            }
        }
    }
    assert.ok(got / n > 0.055 && got / n < 0.085, `${(got / n * 100).toFixed(1)}% of ${n} chests`);
    assert.notDeepEqual(on1, on2, 'the same cell a floor down: other dice');
});

test('the move: a chest broken gives its loot and a pair, a card numbered as the server says and keeping who found it, in the Mine log; a pair more each time; a chest helped on gives nothing', () => {
    const lay = mineLayout(DAY);
    const [a, b, c] = chestsOf(lay);
    let s = newSave(seedFor([[a, 1], [b, 1], [c, 1]]), NOW);
    s.player.xp = playerXpFor(unlockLevel('mountains'));
    // helped on, not broken (another player's hit broke it): no boots, though its dice hold them
    let r = applyOp(s, { type: 'mineHit', done: [], claims: [[DAY, c, hpAt(lay, c) - 1, false]] }, ctx());
    assert.deepEqual(r.result.finds, []);
    assert.equal(holdsBoots(r.save), false);
    s = r.save;
    const first = { type: 'mineHit', done: [], claims: [[DAY, a, hpAt(lay, a), true]] };
    assert.deepEqual(mintPlan(s, first, NOW), [BOOTS], 'the server is asked for a number for it');
    r = applyOp(s, { ...first, serials: [41] }, ctx());
    const loot = rollFinds(s.seed, DAY, a, 'chest');
    assert.equal(r.result.finds.length, 1);
    const f = r.result.finds[0];
    assert.equal(f.coins, loot.coins, 'its loot, besides');
    assert.equal(r.save.coins, s.coins + loot.coins);
    assert.equal(f.item, undefined, 'no item');
    assert.equal(f.treasures.length, 1, 'with the treasures (server/play.js tells everybody of those)');
    const card = r.save.cards[f.treasures[0].uid];
    assert.deepEqual([card.id, card.n, card.by], [BOOTS, 41, profileOf(r.save).name]);
    assert.equal(r.save.mining.log[BOOTS], 1, 'the Mine log');
    assert.equal(r.result.xp, xpOf('chest'));
    // (not one of the one-in-a-million treasures: no fire of gold, no Phoenix)
    assert.equal(r.save.aura, s.aura);
    assert.equal(EARNED_PETS.phoenix.done(r.save), false);
    s = r.save;
    // another chest whose dice hold them: a second pair, its own card
    r = applyOp(s, { type: 'mineHit', done: [], claims: [[DAY, b, hpAt(lay, b), true]], serials: [42] }, ctx());
    assert.equal(r.result.finds[0].treasures.length, 1);
    const held = Object.values(r.save.cards).filter((x) => x.id === BOOTS).map((x) => x.n).sort();
    assert.deepEqual(held, [41, 42], 'two pairs, two cards');
    assert.equal(r.save.mining.log[BOOTS], 2);
    // kept: a save keeps them
    assert.deepEqual(Object.values(validate(structuredClone(r.save)).cards).filter((x) => x.id === BOOTS).length, 2);
});

test('a save from before, the pairs held as an item: owed as cards, numbered by the server at its next request', async () => {
    const s = newSave(4, NOW);
    s.items = { boots: 2, compass: 1 };
    const v = validate(structuredClone(s));
    assert.deepEqual([v.items, v.owed], [{ compass: 1 }, { swift_boots: 2 }]);
    const w = await world({ ana: [1, 'wooden', 5] });
    const kept = structuredClone(w.get());
    kept.saves.ana.data.items = { boots: 2 };
    w.set(kept);
    await w.send('ana', []);
    assert.deepEqual(pairsOf(w.get(), 'ana'), [`${BOOTS}#1`, `${BOOTS}#2`]);
    const data = w.get().saves.ana.data;
    assert.deepEqual([data.items?.boots, data.owed], [undefined, {}]);
});

test('kept as a card is: gone with a game started over; never in the Museum, nor sold by a merchant', () => {
    const s = holding(pair(1));
    const fresh = startOver(validate(structuredClone(s)), newSave(5, NOW));
    assert.equal(holdsBoots(fresh), false);
    assert.equal(wingOf(BOOTS), null);
    for (const kind of MERCHANT_KINDS) assert.ok(!poolOf(kind).some((o) => [o.get, o.give].some((x) => x?.card === BOOTS || x?.item === 'boots')), kind);
});

test('walking: 25% faster with a pair held and worn, one pair however many are held (a treasure counts once); as anyone without, or with them off', () => {
    assert.equal(bootsPace(holding(pair(3))), 1.25);
    assert.equal(bootsPace(holding(pair(3)), true), 1.25);
    assert.equal(bootsPace(holding(pair(3)), false), 1);
    const three = holding(pair(3), pair(4), pair(9));
    assert.equal(bootsPace(three), 1.25, 'one pair worn: three are no faster');
    assert.equal(treasurePct(three, 'walkPct', NOW), 25, 'as a treasure: once');
    assert.equal(bootsPace(holding()), 1);
    assert.equal(bootsPace({ ...holding(), items: { boots: 1 } }), 1, 'an item no more');
    assert.equal(bootsPace(null), 1);
});

test('the spare pairs are for trading: any pair goes up at the Market or into a swap; one left, as fast; none, as anyone', () => {
    const s = holding(pair(1), pair(2));
    const none = new Set();
    assert.equal(cantList(s, `${BOOTS}#1`, none), null);
    assert.equal(cantList(s, `${BOOTS}#2`, none), null);
    assert.equal(cantSwap(s, { cards: [`${BOOTS}#2`], stacks: {} }, none), null);
    // (each move leaves the save a new one: js/game/ops.js applyOp works on a copy)
    const one = { ...s, cards: { [`${BOOTS}#2`]: s.cards[`${BOOTS}#2`] } };
    assert.equal(bootsPace(one), 1.25);
    assert.equal(bootsPace({ ...one, cards: {} }), 1);
});

test('the switch: on unless taken off; off or on kept on the device, and the hero\'s pace follows at once', async () => {
    const kept = new Map();
    globalThis.localStorage = { getItem: (k) => (kept.has(k) ? kept.get(k) : null), setItem: (k, v) => kept.set(k, String(v)) };
    try {
        const ui = await import('../js/ui/boots.js');
        const save = holding(pair(1));
        assert.equal(ui.bootsOn(), true, 'on by default');
        assert.equal(ui.heroPace(save), 1.25);
        ui.setBootsOn(false);
        assert.deepEqual([kept.get('dreamgravity.boots'), ui.bootsOn(), ui.heroPace(save)], ['off', false, 1]);
        assert.equal(ui.heroPace(holding()), 1);
        // (the page opened again: off, as it was left)
        const again = await import('../js/ui/boots.js?again');
        assert.equal(again.bootsOn(), false);
        ui.setBootsOn(true);
        assert.deepEqual([kept.get('dreamgravity.boots'), ui.bootsOn(), ui.heroPace(save)], ['on', true, 1.25]);
        assert.equal(ui.heroPace(holding()), 1, 'on, but not had');
    } finally {
        delete globalThis.localStorage;
    }
});

/** The boots a player holds on the server: their cards' ids, in order (in the save, or in its rows). */
function pairsOf(v, user) {
    const uids = Object.keys(v.saves[user].data.cards || v.saveCards?.[user] || {});
    return uids.filter((u) => u.startsWith(`${BOOTS}#`)).sort();
}

/** A server with players at the Mountains (Mining level and pickaxe each), and a way dug to the cells asked for. */
async function world(users) {
    let value = null;
    const store = { get: () => value, set: (v) => { value = structuredClone(v); } };
    const db = memoryDb(store);
    let seeds = 300;
    const send = (user, ops, now = NOW) => play({ user, ops, db, now, seed: () => seeds++ });
    for (const [user, [level, pick, seed]] of Object.entries(users)) {
        await send(user, []);
        const v = structuredClone(value);
        v.saves[user].data.player = { xp: playerXpFor(unlockLevel('mountains')) };
        v.saves[user].data.mining = { ...newMining(), xp: xpAt(level), pick };
        v.saves[user].data.seed = seed;
        store.set(v);
    }
    /** Every rock on the way from where the floor is reached to beside `cell` given way (`also`: the cell too). */
    const dig = (floor, cell, also = false) => {
        const lay = mineLayout(DAY, floor), g = lay.g;
        const from = new Map([[g.start, -1]]);
        const todo = [g.start];
        while (todo.length && !from.has(cell)) {
            const i = todo.shift();
            for (const j of sides(i, g)) if (!from.has(j) && lay.kinds[j] !== 'wall' && (j !== lay.gate || j === cell)) { from.set(j, i); todo.push(j); }
        }
        const v = structuredClone(value);
        const m = v.mine[mineKey(DAY, floor)] ||= { cells: {}, by: {} };
        for (let i = from.get(cell); i >= 0; i = from.get(i)) if (isRock(lay.kinds[i])) m.cells[i] = { hits: hpAt(lay, i), hp: hpAt(lay, i) };
        if (also && cell !== lay.gate) m.cells[cell] = { hits: hpAt(lay, cell), hp: hpAt(lay, cell) };
        store.set(v);
        assert.ok(also || canHit(lay, new Map(Object.entries(m.cells).map(([i, c]) => [Number(i), c.hits])), cell), `${cell} can be hit now`);
    };
    return { send, get: () => value, set: (v) => store.set(v), dig };
}

test('the server: the boots come with the chest as the page told them (the same dice), numbered, to the player whose hit breaks it, told to everybody; a pair each time', async () => {
    const lay = mineLayout(DAY);
    const [a, b] = chestsOf(lay);
    const anaSeed = seedFor([[a, 1], [b, 1]]), benSeed = seedFor([[a, 1]], anaSeed + 1);
    const w = await world({ ana: [1, 'wooden', anaSeed], ben: [1, 'wooden', benSeed] });
    w.dig(1, a);
    w.dig(1, b);
    const res = async (user, op, now) => (await w.send(user, [op], now)).body.results[0];
    const swings = swingsFor('wooden', 'chest');
    // ben hits it all but once; ana breaks it: hers, the boots too (ben's dice held them for him as well)
    const hb = await res('ben', { type: 'mineHit', hits: [[a, swings - 1]], day: DAY }, NOW);
    assert.ok(!hb.error, hb.error);
    assert.deepEqual(hb.result.finds, []);
    const ha = await res('ana', { type: 'mineHit', hits: [[a, 3]], day: DAY }, NOW + 5e3);
    assert.ok(!ha.error, ha.error);
    assert.equal(ha.result.used, 1);
    assert.equal(ha.result.finds.length, 1);
    const f = ha.result.finds[0];
    // what the page told at the break (js/ui/mine.js foretell: rollFinds and rollBoots with the save's seed)
    assert.deepEqual([f.cell, f.coins, f.packs], [a, rollFinds(anaSeed, DAY, a, 'chest').coins, rollFinds(anaSeed, DAY, a, 'chest').packs]);
    assert.equal(rollBoots(anaSeed, DAY, a, 'chest', 1), BOOTS);
    assert.deepEqual(f.treasures.map((t) => t.uid), [`${BOOTS}#1`], 'the first pair of the game: number 1');
    assert.deepEqual(pairsOf(w.get(), 'ana'), [`${BOOTS}#1`]);
    // told to everybody, as the mine's treasures are (the chat's news, the notice)
    assert.deepEqual(w.get().finds.map((x) => [x.user, x.card, x.n]), [['ana', BOOTS, 1]]);
    const hb2 = await res('ben', { type: 'mineHit', hits: [], day: DAY }, NOW + 6e3);
    assert.deepEqual(hb2.result.finds, []);
    assert.deepEqual(pairsOf(w.get(), 'ben'), [], 'not to the one who helped');
    // the next chest whose dice hold them: a second pair, its own number
    const hc = await res('ana', { type: 'mineHit', hits: [[b, swings]], day: DAY }, NOW + 60e3);
    assert.deepEqual(hc.result.finds[0].treasures.map((t) => t.uid), [`${BOOTS}#2`]);
    assert.deepEqual(pairsOf(w.get(), 'ana'), [`${BOOTS}#1`, `${BOOTS}#2`]);
    assert.equal(w.get().finds.length, 2);
});

test('the server: a chest on the floor below holds them too, on that floor\'s own dice', async () => {
    const lay1 = mineLayout(DAY), lay2 = mineLayout(DAY, 2);
    const chest = chestsOf(lay2)[0];
    const seed = seedFor([[chest, 2]], 1, [[chest, 1]]);        // (none on the first floor's dice for that cell: the floor's own are read)
    assert.ok(chestsOf(lay2).length > 0);
    const w = await world({ cat: [10, 'bronze', seed] });
    w.dig(1, lay1.gate, true);                  // (a way dug into the way down's room: the ladder there)
    w.dig(2, chest);
    const res = async (op, now) => (await w.send('cat', [op], now)).body.results[0];
    const down = await res({ type: 'mineDown', floor: 2, day: DAY }, NOW);
    assert.ok(!down.error, down.error);
    const r = await res({ type: 'mineHit', hits: [[chest, swingsFor('bronze', 'chest', 2)]], day: DAY, floor: 2 }, NOW + 5e3);
    assert.ok(!r.error, r.error);
    assert.equal(r.result.finds.length, 1);
    const f = r.result.finds[0];
    assert.deepEqual([f.floor, f.cell, f.coins], [2, chest, rollFinds(seed, DAY, chest, 'chest', 2).coins]);
    assert.deepEqual(f.treasures.map((t) => t.uid), [`${BOOTS}#1`]);
    assert.deepEqual(pairsOf(w.get(), 'cat'), [`${BOOTS}#1`]);
});

test('the days\' mines: a player who breaks every chest of four weeks finds them in about 7 of a hundred', () => {
    let chests = 0, found = 0;
    for (const day of days(28)) {
        for (const floor of [1, 2]) {
            const lay = mineLayout(day, floor);
            for (const c of chestsOf(lay)) { chests++; if (rollBoots(77, day, c, 'chest', floor)) found++; }
        }
    }
    assert.ok(chests > 400, `${chests} chests in 4 weeks`);
    assert.ok(found / chests > 0.04 && found / chests < 0.10, `${found} of ${chests}`);
});
