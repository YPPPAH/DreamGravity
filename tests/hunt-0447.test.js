// Bugs found by the hunt of 2026-12-23 (.tools/bug-hunt: fishing.md, battle.md), each kept from coming back.
import test from 'node:test';
import assert from 'node:assert/strict';
import { T } from '../js/data/tuning.js';
import { CARDS } from '../js/data/cards.js';
import { newSave } from '../js/game/save.js';
import { applyOp } from '../js/game/ops.js';
import { playerXpFor } from '../js/game/player.js';
import { fishOf, everStats, boardStats, caughtOf, masteryXpFor } from '../js/game/fishing.js';
import { createBattle, applyAction } from '../js/game/battle.js';

const NOW = 1_800_000_000_000;
const DAY = '2027-01-15';
function at(s, o, now = NOW) {
    const r = applyOp(s, o, { now, dateKey: DAY });
    for (const k of Object.keys(s)) delete s[k];
    Object.assign(s, r.save);
    return r.result;
}
const xpTo = (L) => { let x = 0; for (let l = 1; l < L; l++) x += masteryXpFor(l); return x; };
function player(level = 1) {
    const s = newSave(41, NOW);
    s.player.xp = playerXpFor(60);           // (the Lake, the River and the Bazaar all open)
    s.fishing.xp = xpTo(level);
    s.coins = 1_000_000;
    return s;
}
const buy = (s, id, n = 1) => at(s, { type: 'bazaarBuy', item: id, qty: n, most: 50, verified: true, got: { count: n, spent: n * 10 } });
/** Lands a fish of `id` by hand (a cast already hooked: the reel). */
function catchOne(s, id, now = NOW) {
    s.fishing.pending = { no: s.fishing.casts, at: now, catch: { kind: 'card', id, rarity: CARDS[id].rarity, g: 500 } };
    return at(s, { type: 'fishReel', hits: T.fishing.hits }, now + 3000);
}
const commonsOf = (water) => fishOf(water).filter((id) => CARDS[id].rarity === 'common');

test('fish bought at the Bazaar are not "fish caught" on the All time board', () => {
    const s = player();
    const id = fishOf('lake')[0];
    buy(s, id, 3);
    assert.equal(s.index[id].n, 3, 'still in the index (found)');
    assert.equal(everStats(s).fish, 0, 'bought, not caught');
    assert.equal(boardStats(s).fish, 0);
    assert.equal(caughtOf(s, id), 0);
    catchOne(s, id);
    assert.equal(everStats(s).fish, 1, 'one really caught');
    assert.equal(caughtOf(s, id), 1);
    buy(s, id, 2);
    assert.equal(everStats(s).fish, 1);
});

test('a save from before caught fish were kept counts its index, and buying keeps that number', () => {
    const s = player();
    const id = fishOf('lake')[0];
    s.index[id] = { n: 7, first: NOW, best: 0, g: 900 };
    s.stacks[id] = 7;
    delete s.fishing.caught;
    assert.equal(caughtOf(s, id), 7, 'the best known: the index');
    assert.equal(everStats(s).fish, 7);
    buy(s, id, 4);
    assert.equal(s.index[id].n, 11);
    assert.equal(caughtOf(s, id), 7, 'what was bought after is not caught');
    assert.equal(everStats(s).fish, 7);
    catchOne(s, id);
    assert.equal(everStats(s).fish, 8);
});

test('a fish set is earned by catching every fish of it, not by buying them', () => {
    const s = player();
    const commons = commonsOf('lake');
    assert.ok(commons.length >= 2);
    for (const id of commons.slice(0, -1)) buy(s, id);
    const coins = s.coins;
    let r = catchOne(s, commons.at(-1));
    assert.equal(r.set, undefined, 'four bought and one caught: no set');
    assert.deepEqual(s.fishing.sets, []);
    for (const id of commons.slice(0, -2)) assert.equal(catchOne(s, id).set, undefined);
    r = catchOne(s, commons.at(-2));
    assert.ok(r.set, 'the last one caught: the set');
    assert.equal(r.set.rarity, 'common');
    assert.ok(s.coins >= coins + r.set.coins);
    assert.equal(catchOne(s, commons[0]).set, undefined, 'once');
});

test('the otters\' basket counts as caught', () => {
    const s = player(T.fishing.river.mastery);
    s.river.otters.push({ no: 1, rarity: 'common', skin: 'brown' });
    at(s, { type: 'buyOtterRod', rod: 'wooden' });
    at(s, { type: 'otterWork', no: 1 });
    const later = NOW + T.fishing.rods.wooden.autoMs * T.fishing.river.otters.common.slow * 1000;
    const r = at(s, { type: 'otterBasket' }, later);
    const fish = r.cards.filter((c) => CARDS[c.id]?.kind === 'fish').length;
    assert.ok(fish > 0);
    assert.equal(everStats(s).fish, fish);
});

// ---------------------------------------------------------------- fights
const unit = (o = {}) => ({
    cardId: 'test', name: 'Unit', element: 'fire', level: 1, dmg: o.dmg ?? 10, maxHp: o.maxHp ?? 1000, cost: 3,
    ability: { name: 'Test', cost: 3, target: 'enemy', ai: 'always', effects: [{ op: 'damage', to: 'target', pct: 200 }] },
    passives: o.passives || [],
});
const thorn = [{ name: 'Thorn', triggers: [{ on: 'damaged', effects: [{ op: 'damage', to: 'attacker', pct: 100 }] }] }];

test('Primed doubles only its own next attack: not a reflect, and the reflect does not use it up', () => {
    const fight = (primed) => {
        let { state } = createBattle({ seed: 1, sides: [[unit({ passives: thorn })], [unit()]], first: 1 });
        if (primed) state.units[0].statuses.push({ id: 'primed', turns: 3, power: 0 });
        let r = applyAction(state, { type: 'attack', target: 0 });          // the foe hits it: the thorns answer
        const reflect = r.events.filter((e) => e.t === 'damage' && e.kind === 'reflect').map((e) => e.amount);
        const left = r.state.units[0].statuses.some((x) => x.id === 'primed');
        r = applyAction(r.state, { type: 'attack', target: 3 });            // its own attack
        const hit = r.events.find((e) => e.t === 'damage' && e.kind === 'hit' && e.unit === 3).amount;
        return { reflect, left, hit, after: r.state.units[0].statuses.some((x) => x.id === 'primed') };
    };
    const plain = fight(false), primed = fight(true);
    assert.deepEqual(primed.reflect, plain.reflect, 'the reflect is not doubled');
    assert.ok(primed.left, 'the reflect did not use Primed up');
    assert.equal(primed.hit, plain.hit * 2, 'its own attack is doubled');
    assert.equal(primed.after, false, 'and that uses it up');
});

test('an evade carries how much it took off', () => {
    const mods = [{ name: 'W', mods: [{ mod: 'evadeFirstHit', pct: 40 }] }];
    const { state } = createBattle({ seed: 1, sides: [[unit()], [unit({ passives: mods })]], first: 0 });
    const r = applyAction(state, { type: 'attack', target: 3 });
    const ev = r.events.find((e) => e.t === 'evade');
    assert.equal(ev.pct, 40);
    assert.equal(r.events.find((e) => e.t === 'damage').amount, 6);
});
