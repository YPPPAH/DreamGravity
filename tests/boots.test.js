// The Swift Boots (js/game/boots.js, their numbers js/data/tuning/boots.js): a relic in the mine's chests, on every
// floor, for the player whose hit breaks the chest, again and again (each pair counted); worn, the hero walks 25% faster,
// one pair at a time (js/ui/boots.js: on or off, kept on the device). (The owner, 2026-12-25; 7 chests of a hundred,
// more than one pair: the owner's ask the same day.)
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { T } from '../js/data/tuning.js';
import { setFeature } from '../js/data/features.js';
import { mineLayout, hpAt, isRock, sides, mineKey, canHit, rollFinds, newMining, miningXpFor, xpOf } from '../js/game/mine.js';
import { swingsFor } from '../js/game/pickaxes.js';
import { bootsPace, rollRelic, relicsIn } from '../js/game/boots.js';
import { newSave, validate, startOver } from '../js/game/save.js';
import { applyOp } from '../js/game/ops.js';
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
/** A seed whose dice put the boots in every one of `chests` ([cell, floor]) of DAY's mine (the page's roll and the
 *  server's), and in none of `not`. */
const seedFor = (chests, from = 1, not = []) => {
    for (let s = from; ; s++) if (chests.every(([c, f]) => rollRelic(s, DAY, c, 'chest', f) === 'boots') && !not.some(([c, f]) => rollRelic(s, DAY, c, 'chest', f))) return s;
};
const chestsOf = (lay) => lay.kinds.flatMap((k, i) => (k === 'chest' ? [i] : []));

test('the Swift Boots: an epic relic, 25% faster, its card drawn; 7 chests of a hundred hold them, no other rock', () => {
    const b = T.items.boots;
    assert.deepEqual([b.name, b.rarity, b.relic, b.stack, b.walkPct], ['Swift Boots', 'epic', true, true, 25]);
    assert.deepEqual(relicsIn('chest'), [['boots', 7]]);
    for (const k of Object.keys(T.mining.hp).filter((x) => x !== 'chest')) assert.deepEqual(relicsIn(k), [], k);
    const png = readFileSync('assets/art/gear-boots.png');
    assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [48, 36], 'its card\'s picture');
    // (the chest's loot is as it was: the boots are rolled on dice of their own)
    assert.ok(!T.mining.loot.chest.some(([id]) => /boots/.test(id)));
});

test('the drop: about 7 chests in a hundred, on either floor, the same roll every time; had or not', () => {
    let n = 0, got = 0;
    const on1 = [], on2 = [];
    for (let seed = 1; seed <= 400; seed++) {
        for (const cell of [130, 2201, 5017, 7777, 9001]) {
            for (const floor of [1, 2]) {
                const r = rollRelic(seed, DAY, cell, 'chest', floor);
                assert.equal(rollRelic(seed, DAY, cell, 'chest', floor), r, 'the same dice for the same chest');
                assert.ok(r === null || r === 'boots');
                n++;
                if (r) got++;
                (floor === 1 ? on1 : on2).push(!!r);
                assert.equal(rollRelic(seed, DAY, cell, 'chest', floor, { boots: 2 }), r, 'had: found again all the same');
                assert.equal(rollRelic(seed, DAY, cell, 'stone', floor), null, 'only chests');
            }
        }
    }
    assert.ok(got / n > 0.055 && got / n < 0.085, `${(got / n * 100).toFixed(1)}% of ${n} chests`);
    assert.notDeepEqual(on1, on2, 'the same cell a floor down: other dice');
    assert.equal(rollRelic(5, DAY, 130, 'chest', 1, { compass: 1 }) === null, rollRelic(5, DAY, 130, 'chest', 1) === null, 'another relic held changes nothing');
});

test('the move: the claim of a chest broken gives its loot and the boots, a pair more each time; a chest helped on gives nothing', () => {
    const lay = mineLayout(DAY);
    const [a, b, c] = chestsOf(lay);
    let s = newSave(seedFor([[a, 1], [b, 1], [c, 1]]), NOW);
    s.player.xp = playerXpFor(unlockLevel('mountains'));
    // helped on, not broken (another player's hit broke it): no boots, though its dice hold them
    let r = applyOp(s, { type: 'mineHit', done: [], claims: [[DAY, c, hpAt(lay, c) - 1, false]] }, ctx());
    assert.deepEqual(r.result.finds, []);
    assert.ok(!(r.save.items?.boots > 0));
    s = r.save;
    r = applyOp(s, { type: 'mineHit', done: [], claims: [[DAY, a, hpAt(lay, a), true]] }, ctx());
    const loot = rollFinds(s.seed, DAY, a, 'chest');
    assert.equal(r.result.finds.length, 1);
    assert.deepEqual([r.result.finds[0].item, r.result.finds[0].coins], ['boots', loot.coins], 'the boots, besides its loot');
    assert.equal(r.save.items.boots, 1);
    assert.equal(r.save.coins, s.coins + loot.coins);
    s = r.save;
    // another chest whose dice hold them: a second pair, besides its loot
    r = applyOp(s, { type: 'mineHit', done: [], claims: [[DAY, b, hpAt(lay, b), true]] }, ctx());
    assert.equal(r.result.finds.length, 1);
    assert.equal(r.result.finds[0].item, 'boots');
    assert.equal(r.save.items.boots, 2, 'a second pair');
    assert.equal(r.result.xp, xpOf('chest'));
    // kept: a save keeps them; they are not used up
    assert.equal(validate(structuredClone(r.save)).items.boots, 2);
    assert.throws(() => applyOp(r.save, { type: 'useItem', item: 'boots' }, ctx()), /kept, not used up/);
});

test('kept as the Gift Compass is: gone with a game started over; never in the Museum, nor sold by a merchant', () => {
    const s = newSave(4, NOW);
    s.items = { boots: 1, compass: 1 };
    const fresh = startOver(validate(structuredClone(s)), newSave(5, NOW));
    assert.equal(fresh.items?.boots > 0, fresh.items?.compass > 0, 'as the compass');
    assert.ok(!(fresh.items?.boots > 0));
    assert.equal(wingOf('boots'), null);
    for (const kind of MERCHANT_KINDS) assert.ok(!poolOf(kind).some((o) => o.get?.item === 'boots' || o.give?.item === 'boots'), kind);
});

test('walking: 25% faster with the boots held and worn; as anyone without them, or with them off', () => {
    assert.equal(bootsPace({ items: { boots: 1 } }), 1.25);
    assert.equal(bootsPace({ items: { boots: 1 } }, true), 1.25);
    assert.equal(bootsPace({ items: { boots: 1 } }, false), 1);
    assert.equal(bootsPace({ items: {} }), 1);
    assert.equal(bootsPace({ items: { boots: 3 } }), 1.25, 'one pair worn: three pairs are no faster');
    assert.equal(bootsPace({ items: { compass: 1 } }), 1);
    assert.equal(bootsPace(null), 1);
});

test('the switch: on unless taken off; off or on kept on the device, and the hero\'s pace follows at once', async () => {
    const kept = new Map();
    globalThis.localStorage = { getItem: (k) => (kept.has(k) ? kept.get(k) : null), setItem: (k, v) => kept.set(k, String(v)) };
    try {
        const ui = await import('../js/ui/boots.js');
        const save = { items: { boots: 1 } };
        assert.equal(ui.bootsOn(), true, 'on by default');
        assert.equal(ui.heroPace(save), 1.25);
        ui.setBootsOn(false);
        assert.deepEqual([kept.get('dreamgravity.boots'), ui.bootsOn(), ui.heroPace(save)], ['off', false, 1]);
        assert.equal(ui.heroPace({ items: {} }), 1);
        // (the page opened again: off, as it was left)
        const again = await import('../js/ui/boots.js?again');
        assert.equal(again.bootsOn(), false);
        ui.setBootsOn(true);
        assert.deepEqual([kept.get('dreamgravity.boots'), ui.bootsOn(), ui.heroPace(save)], ['on', true, 1.25]);
        assert.equal(ui.heroPace({ items: {} }), 1, 'on, but not had');
    } finally {
        delete globalThis.localStorage;
    }
});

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
            for (const j of sides(i, g)) if (!from.has(j) && lay.kinds[j] !== 'wall' && j !== lay.gate) { from.set(j, i); todo.push(j); }
        }
        const v = structuredClone(value);
        const m = v.mine[mineKey(DAY, floor)] ||= { cells: {}, by: {} };
        for (let i = from.get(cell); i >= 0; i = from.get(i)) if (isRock(lay.kinds[i])) m.cells[i] = { hits: hpAt(lay, i), hp: hpAt(lay, i) };
        if (also) m.cells[cell] = { hits: hpAt(lay, cell), hp: hpAt(lay, cell) };
        store.set(v);
        assert.ok(also || canHit(lay, new Map(Object.entries(m.cells).map(([i, c]) => [Number(i), c.hits])), cell), `${cell} can be hit now`);
    };
    return { send, get: () => value, dig };
}

test('the server: the boots come with the chest as the page told them (the same dice), to the player whose hit breaks it, a pair each time', async () => {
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
    // what the page told at the break (js/ui/mine.js foretell: rollFinds and rollRelic with the save's seed)
    assert.deepEqual([f.cell, f.item, f.coins, f.packs], [a, rollRelic(anaSeed, DAY, a, 'chest', 1, {}), rollFinds(anaSeed, DAY, a, 'chest').coins, rollFinds(anaSeed, DAY, a, 'chest').packs]);
    assert.equal(f.item, 'boots');
    assert.equal(w.get().saves.ana.data.items.boots, 1);
    const hb2 = await res('ben', { type: 'mineHit', hits: [], day: DAY }, NOW + 6e3);
    assert.deepEqual(hb2.result.finds, []);
    assert.ok(!(w.get().saves.ben.data.items?.boots > 0), 'not to the one who helped');
    // the next chest whose dice hold them: a second pair, as the page tells it too
    const hc = await res('ana', { type: 'mineHit', hits: [[b, swings]], day: DAY }, NOW + 60e3);
    assert.equal(hc.result.finds.length, 1);
    assert.equal(hc.result.finds[0].item, 'boots');
    assert.equal(rollRelic(anaSeed, DAY, b, 'chest', 1, w.get().saves.ana.data.items), 'boots', 'the page tells them too');
    assert.equal(w.get().saves.ana.data.items.boots, 2);
});

test('the server: a chest on the floor below holds them too, on that floor\'s own dice', async () => {
    const lay1 = mineLayout(DAY), lay2 = mineLayout(DAY, 2);
    const chest = chestsOf(lay2)[0];
    const seed = seedFor([[chest, 2]], 1, [[chest, 1]]);        // (none on the first floor's dice for that cell: the floor's own are read)
    assert.ok(chestsOf(lay2).length > 0);
    const w = await world({ cat: [10, 'bronze', seed] });
    w.dig(1, lay1.gate, true);                  // (the way down, broken)
    w.dig(2, chest);
    const res = async (op, now) => (await w.send('cat', [op], now)).body.results[0];
    const down = await res({ type: 'mineDown', floor: 2, day: DAY }, NOW);
    assert.ok(!down.error, down.error);
    const r = await res({ type: 'mineHit', hits: [[chest, swingsFor('bronze', 'chest', 2)]], day: DAY, floor: 2 }, NOW + 5e3);
    assert.ok(!r.error, r.error);
    assert.equal(r.result.finds.length, 1);
    const f = r.result.finds[0];
    assert.deepEqual([f.floor, f.cell, f.item, f.coins], [2, chest, rollRelic(seed, DAY, chest, 'chest', 2, {}), rollFinds(seed, DAY, chest, 'chest', 2).coins]);
    assert.equal(f.item, 'boots');
    assert.equal(w.get().saves.cat.data.items.boots, 1);
});

test('the days\' mines: a player who breaks every chest of four weeks finds them in about 7 of a hundred', () => {
    let chests = 0, found = 0;
    for (const day of days(28)) {
        for (const floor of [1, 2]) {
            const lay = mineLayout(day, floor);
            for (const c of chestsOf(lay)) { chests++; if (rollRelic(77, day, c, 'chest', floor)) found++; }
        }
    }
    assert.ok(chests > 400, `${chests} chests in 4 weeks`);
    assert.ok(found / chests > 0.04 && found / chests < 0.10, `${found} of ${chests}`);
});
