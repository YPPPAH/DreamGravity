// The battle engine: turn order, every building block, statuses, and the guarantees around them.
import test from 'node:test';
import assert from 'node:assert/strict';
import { T } from '../js/data/tuning.js';
import { CARDS, CARD_IDS } from '../js/data/cards.js';
import { makeRng } from '../js/game/rng.js';
import { wildUnit } from '../js/game/cards.js';
import { createBattle, legalActions, applyAction, replay, playOut } from '../js/game/battle.js';
import { autoAction, carefulAction } from '../js/game/ai.js';
import { fatiguePct, tick, countDown } from '../js/game/effects.js';

const hitAbility = (effects, target = 'enemy', cost = 1) => ({ name: 'Test', cost, target, ai: 'always', effects });
const unit = (o = {}) => ({
    cardId: 'test', name: o.name || 'Unit', element: o.element || 'fire', level: 1,
    dmg: o.dmg ?? 10, maxHp: o.maxHp ?? 100, cost: o.ability?.cost ?? 3,
    ability: o.ability || hitAbility([{ op: 'damage', to: 'target', pct: 200 }], 'enemy', 3),
    passives: o.passives || [],
});
const start = (a, b, seed = 1, first = 0) => createBattle({ seed, sides: [a, b], first });
const attack = (target) => ({ type: 'attack', target });
const ability = (target = null) => ({ type: 'ability', target });
const of = (events, t) => events.filter((e) => e.t === t);

/** Applies actions in order, whoever's turn it is, and returns the last result with all events. */
function play(state, actions) {
    const events = [];
    for (const a of actions) {
        const r = applyAction(state, a);
        state = r.state;
        events.push(...r.events);
    }
    return { state, events };
}

test('turns alternate by slot, starting with the side that goes first', () => {
    const squad = [unit(), unit(), unit()];
    let { state, events } = start(squad, squad);
    const order = [];
    for (let i = 0; i < 6; i++) {
        order.push(state.active);
        const foe = legalActions(state)[0];
        ({ state } = applyAction(state, foe));
    }
    assert.deepEqual(order, [0, 3, 1, 4, 2, 5]);
    assert.equal(state.round, 2);
    assert.equal(events[0].t, 'start');
    assert.equal(start(squad, squad, 1, 1).state.active, 3, 'the other side can go first');
    assert.equal(start([null, unit()], [unit()]).state.active, 1, 'empty slots are skipped');
    assert.throws(() => start([], [unit()]));
});

test('an attack deals the attacker\'s damage, shaped by the element wheel', () => {
    const cases = [['air', 15, true, false], ['water', 7, false, true], ['earth', 10, false, false], ['fire', 10, false, false]];
    for (const [element, amount, strong, weak] of cases) {
        const { state } = start([unit({ element: 'fire' })], [unit({ element })]);
        const r = applyAction(state, attack(3));
        const hit = of(r.events, 'damage')[0];
        assert.equal(hit.amount, amount, element);
        assert.equal(hit.strong, strong);
        assert.equal(hit.weak, weak);
        assert.equal(r.state.units[3].hp, 100 - amount);
    }
});

test('an ability is ready every `cost` turns and not before', () => {
    let { state } = start([unit()], [unit({ maxHp: 1000 })]);
    const ready = () => legalActions(state).some((a) => a.type === 'ability');
    const seen = [];
    for (let turn = 1; turn <= 7; turn++) {
        seen.push(ready());
        ({ state } = applyAction(state, ready() ? ability(3) : attack(3)));   // me
        ({ state } = applyAction(state, attack(0)));                           // them
    }
    assert.deepEqual(seen, [false, false, true, false, false, true, false]);
    assert.throws(() => applyAction(state, ability(3)), /illegal/);
});

test('illegal moves are refused and a finished battle takes no more', () => {
    const { state } = start([unit({ dmg: 500 })], [unit()]);
    assert.throws(() => applyAction(state, attack(0)), /illegal/);
    assert.throws(() => applyAction(state, attack(4)), /illegal/);
    assert.throws(() => applyAction(state, { type: 'dance' }), /illegal/);
    const done = applyAction(state, attack(3));
    assert.equal(done.state.winner, 0);
    assert.deepEqual(done.events.at(-1), { t: 'end', winner: 0 });
    assert.deepEqual(legalActions(done.state), []);
    assert.throws(() => applyAction(done.state, attack(3)), /over/);
});

test('applyAction never changes the state it was given', () => {
    const freeze = (o) => { if (o && typeof o === 'object') { Object.values(o).forEach(freeze); Object.freeze(o); } return o; };
    const squad = ['ember_fox', 'lava_toad', 'hedgehog'].map((id) => wildUnit(id));
    let { state } = start(squad, ['reef_crab', 'dragonfly', 'fire_ant'].map((id) => wildUnit(id)), 9);
    for (let i = 0; i < 40 && state.winner == null; i++) {
        const before = JSON.stringify(state);
        const next = applyAction(freeze(state), autoAction(state)).state;
        assert.equal(JSON.stringify(state), before);
        state = next;
    }
});

test('damage: several hits, all enemies, the weakest enemy, random enemies', () => {
    const foes = () => [unit({ maxHp: 100 }), unit({ maxHp: 60 }), unit({ maxHp: 80 })];
    const use = (effects, target = 'none') => {
        const { state } = start([unit({ ability: hitAbility(effects, target) })], foes(), 5);
        return applyAction(state, ability(target === 'none' ? null : 3));
    };
    assert.deepEqual(of(use([{ op: 'damage', to: 'target', pct: 100, hits: 2 }], 'enemy').events, 'damage').map((e) => [e.unit, e.amount]), [[3, 10], [3, 10]]);
    assert.deepEqual(of(use([{ op: 'damage', to: 'allEnemies', pct: 50 }]).events, 'damage').map((e) => [e.unit, e.amount]), [[3, 5], [4, 5], [5, 5]]);
    assert.deepEqual(of(use([{ op: 'damage', to: 'weakestEnemy', pct: 100 }]).events, 'damage').map((e) => e.unit), [4]);
    const random = of(use([{ op: 'damage', to: 'randomEnemy', pct: 10, hits: 30 }]).events, 'damage').map((e) => e.unit);
    assert.equal(random.length, 30);
    assert.deepEqual([...new Set(random)].sort(), [3, 4, 5], 'random hits spread over the enemies');
    assert.deepEqual(random, of(use([{ op: 'damage', to: 'randomEnemy', pct: 10, hits: 30 }]).events, 'damage').map((e) => e.unit), 'and repeat for the same seed');
});

test('a second hit is lost if the first one downed the target', () => {
    const { state } = start([unit({ dmg: 60, ability: hitAbility([{ op: 'damage', to: 'target', pct: 100, hits: 3 }]) })], [unit({ maxHp: 50 }), unit()]);
    const r = applyAction(state, ability(3));
    assert.equal(of(r.events, 'damage').length, 1);
    assert.equal(of(r.events, 'death')[0].unit, 3);
});

test('shields soak damage first, unless the hit pierces', () => {
    const shielded = () => unit({ passives: [{ name: 'Wall', triggers: [{ on: 'battleStart', effects: [{ op: 'shield', to: 'self', pctMax: 25 }] }] }] });
    const a = start([unit({ dmg: 30 })], [shielded()]);
    assert.equal(a.state.units[3].shield, 25);
    assert.ok(of(a.events, 'trigger').some((e) => e.name === 'Wall'));
    const hit = applyAction(a.state, attack(3));
    assert.deepEqual([hit.state.units[3].shield, hit.state.units[3].hp], [0, 95]);
    assert.equal(of(hit.events, 'damage')[0].absorbed, 25);
    const b = start([unit({ dmg: 30, ability: hitAbility([{ op: 'damage', to: 'target', pct: 100, pierce: true }]) })], [shielded()]);
    const pierced = applyAction(b.state, ability(3));
    assert.deepEqual([pierced.state.units[3].shield, pierced.state.units[3].hp], [25, 70]);
    // a new shield never stacks on a bigger one
    const c = start([unit({ ability: hitAbility([{ op: 'shield', to: 'self', pctMax: 10 }], 'none'), passives: shielded().passives })], [unit()]);
    assert.equal(applyAction(c.state, ability()).state.units[0].shield, 25);
});

test('heal, leech, charge and cleanse', () => {
    const healer = unit({ ability: hitAbility([{ op: 'heal', to: 'weakestAlly', pctMax: 20 }], 'none') });
    let { state } = start([healer, unit()], [unit({ dmg: 30 })]);
    ({ state } = play(state, [attack(3), attack(1), attack(3), attack(3), attack(1), attack(3)]));   // two rounds: unit 1 is at 40
    const healed = applyAction(state, ability());
    assert.equal(of(healed.events, 'heal')[0].unit, 1);
    assert.equal(healed.state.units[1].hp, 60);
    const full = start([healer], [unit()]);
    assert.equal(of(applyAction(full.state, ability()).events, 'heal').length, 0, 'no heal at full health');

    const bat = unit({ dmg: 20, ability: hitAbility([{ op: 'damage', to: 'target', pct: 100, leech: 50 }]) });
    ({ state } = start([bat], [unit({ dmg: 30 })]));
    ({ state } = play(state, [attack(3), attack(0)]));
    assert.equal(state.units[0].hp, 70);
    assert.equal(applyAction(state, ability(3)).state.units[0].hp, 80, 'half of the 20 dealt comes back');

    const drainer = unit({ ability: hitAbility([{ op: 'charge', to: 'target', n: -5 }, { op: 'charge', to: 'self', n: 5 }]) });
    ({ state } = start([drainer], [unit()]));
    ({ state } = play(state, [attack(3), attack(0), attack(3), attack(0)]));
    assert.equal(state.units[3].charge, 2);
    const drained = applyAction(state, ability(3)).state;
    assert.equal(drained.units[3].charge, 1, 'drained to 0, then +1 at the start of its turn');
    assert.equal(drained.units[0].charge, 1, 'charge never goes above the cost');

    const burner = unit({ ability: hitAbility([{ op: 'status', to: 'target', id: 'burn', turns: 3, power: 50 }]) });
    const cleaner = unit({ ability: hitAbility([{ op: 'cleanse', to: 'self' }], 'none') });
    ({ state } = start([burner], [cleaner]));
    ({ state } = play(state, [ability(3)]));
    assert.ok(state.units[3].statuses.some((x) => x.id === 'burn'));
    const cleaned = applyAction(state, ability());
    assert.deepEqual(cleaned.state.units[3].statuses, []);
    assert.equal(of(cleaned.events, 'cleanse').length, 1);
});

test('burn ticks at the start of the bearer\'s turns, for the stated number of turns', () => {
    const burner = unit({ dmg: 20, ability: hitAbility([{ op: 'status', to: 'target', id: 'burn', turns: 3, power: 50 }]) });
    let { state } = start([burner], [unit({ maxHp: 1000 })]);
    const first = applyAction(state, ability(3));
    assert.deepEqual(of(first.events, 'status')[0], { t: 'status', unit: 3, by: 0, id: 'burn', turns: 3, power: 10 });
    const burns = of(first.events, 'damage').filter((e) => e.kind === 'burn');
    state = first.state;
    for (let i = 0; i < 6; i++) {
        const r = applyAction(state, attack(state.active === 0 ? 3 : 0));
        burns.push(...of(r.events, 'damage').filter((e) => e.kind === 'burn'));
        state = r.state;
    }
    assert.deepEqual(burns.map((e) => e.amount), [10, 10, 10]);
    assert.deepEqual(state.units[3].statuses, []);
});

test('weaken and boost change damage, last the stated turns, and keep the stronger value', () => {
    const weakener = unit({ ability: hitAbility([{ op: 'status', to: 'target', id: 'weaken', turns: 2, power: 40 }]) });
    let { state } = start([weakener], [unit({ dmg: 20 })]);
    ({ state } = applyAction(state, ability(3)));
    const hits = [];
    for (let i = 0; i < 3; i++) {
        const r = play(state, [attack(0), attack(3)]);
        hits.push(of(r.events, 'damage')[0].amount);
        state = r.state;
    }
    assert.deepEqual(hits, [12, 12, 20]);

    const booster = unit({ ability: hitAbility([{ op: 'status', to: 'allAllies', id: 'boost', turns: 2, power: 30 }], 'none') });
    ({ state } = start([booster, unit()], [unit({ maxHp: 1000 })]));
    const mine = [];
    let r = applyAction(state, ability());           // unit 0 boosts both
    state = r.state;
    for (let i = 0; i < 9; i++) {
        const me = state.active;
        r = applyAction(state, attack(me < 3 ? 3 : 0));
        if (me < 3) mine.push([me, of(r.events, 'damage')[0].amount]);
        state = r.state;
    }
    // the booster itself keeps the boost for its next two turns; its ally for this round and the next
    assert.deepEqual(mine, [[1, 13], [0, 13], [1, 13], [0, 13], [1, 10], [0, 10]]);
});

test('a stunned creature skips exactly one turn', () => {
    const stunner = unit({ ability: hitAbility([{ op: 'status', to: 'target', id: 'stun', turns: 1 }]) });
    let { state } = start([stunner], [unit()]);
    const r = applyAction(state, ability(3));
    assert.equal(of(r.events, 'skip')[0].unit, 3);
    assert.equal(r.state.active, 0, 'the stunned enemy lost its turn');
    assert.deepEqual(r.state.units[3].statuses, []);
    state = applyAction(r.state, attack(3)).state;
    assert.equal(state.active, 3, 'and acts again on the next one');
});

test('a guarding creature must be targeted until its guard runs out', () => {
    const guard = unit({ ability: hitAbility([{ op: 'status', to: 'self', id: 'taunt', turns: 2 }], 'none') });
    let { state } = start([unit(), unit()], [guard, unit()], 1, 1);      // the guard's side goes first
    ({ state } = applyAction(state, ability()));
    const targetsSeen = [];
    for (let i = 0; i < 9; i++) {
        const legal = legalActions(state);
        if (state.active < 3) targetsSeen.push(legal.filter((a) => a.type === 'attack').map((a) => a.target));
        state = applyAction(state, legal[0]).state;
    }
    // two full rounds of forced targeting, then free choice
    assert.deepEqual(targetsSeen, [[3], [3], [3], [3], [3, 4]]);
});

test('primed doubles the next attack only', () => {
    const mole = unit({ ability: hitAbility([{ op: 'status', to: 'self', id: 'primed', turns: 3 }], 'none') });
    let { state } = start([mole], [unit({ maxHp: 1000 })]);
    ({ state } = play(state, [ability(), attack(0)]));
    const a = applyAction(state, attack(3));
    assert.equal(of(a.events, 'damage')[0].amount, 20);
    assert.ok(!a.state.units[0].statuses.some((x) => x.id === 'primed'));
    const b = play(a.state, [attack(0), attack(3)]);
    assert.equal(of(b.events, 'damage')[1].amount, 10);
});

test('passive mods: first strike, conditions, less damage taken, evade, aura', () => {
    const dealt = (attacker, defender, n = 1, allies = []) => {
        let { state } = start([attacker, ...allies], [defender]);
        const out = [];
        while (out.length < n) {
            const me = state.active;
            const r = applyAction(state, attack(me < 3 ? 3 : 0));
            if (me === 0) out.push(of(r.events, 'damage')[0].amount);
            state = r.state;
        }
        return out;
    };
    const big = { maxHp: 1000 };
    const mod = (m) => [{ name: 'P', mods: [m] }];
    assert.deepEqual(dealt(unit({ passives: mod({ mod: 'dealPct', pct: 50, when: 'firstAttack' }) }), unit(big), 3), [15, 10, 10]);
    assert.deepEqual(dealt(unit({ passives: mod({ mod: 'dealPct', pct: 30, when: 'targetBelowHalf' }) }), unit({ maxHp: 32 }), 3), [10, 10, 13]);
    assert.deepEqual(dealt(unit({ maxHp: 50, passives: mod({ mod: 'dealPct', pct: 30, when: 'selfBelowHalf' }) }), unit({ ...big, dmg: 10 }), 4), [10, 10, 10, 13]);
    assert.deepEqual(dealt(unit({ passives: mod({ mod: 'dealPct', pct: 25, when: 'targetMoreHealth' }) }), unit(big)), [12]);
    assert.deepEqual(dealt(unit({ passives: mod({ mod: 'dealPct', pct: 25, when: 'targetMoreHealth' }) }), unit({ maxHp: 100 })), [10]);
    assert.deepEqual(dealt(unit(), unit({ ...big, passives: mod({ mod: 'takePct', pct: -10 }) })), [9]);
    assert.deepEqual(dealt(unit(), unit(big), 1, [unit({ passives: mod({ mod: 'auraDealPct', pct: 10 }) })]), [11]);
    assert.deepEqual(dealt(unit({ passives: mod({ mod: 'auraDealPct', pct: 10 }) }), unit(big)), [10], 'an aura does not help its owner');

    // evade: the first hit each round does half, later hits in the round are whole
    let { state } = start([unit(), unit()], [unit({ ...big, passives: mod({ mod: 'evadeFirstHit', pct: 50 }) })]);
    const r = play(state, [attack(3), attack(0), attack(3), attack(3), attack(0), attack(3)]);
    assert.deepEqual(of(r.events, 'damage').filter((e) => e.unit === 3).map((e) => e.amount), [5, 10, 5, 10]);
    assert.equal(of(r.events, 'evade').length, 2);
});

test('burning targets take more from a creature that is drawn to flame', () => {
    const moth = unit({ passives: [{ name: 'P', mods: [{ mod: 'dealPct', pct: 25, when: 'targetBurning' }] }] });
    const burner = unit({ ability: hitAbility([{ op: 'status', to: 'target', id: 'burn', turns: 3, power: 10 }]) });
    let { state } = start([moth, burner], [unit({ maxHp: 1000 })]);
    const r = play(state, [attack(3), attack(0), ability(3), attack(3)]);
    assert.deepEqual(of(r.events, 'damage').filter((e) => e.from === 0).map((e) => e.amount), [10, 12]);
});

test('passives that answer a hit never set each other off', () => {
    const spiny = () => unit({ maxHp: 200, passives: [{ name: 'Spines', triggers: [{ on: 'damaged', effects: [{ op: 'damage', to: 'attacker', pct: 40 }] }] }] });
    const { state } = start([spiny()], [spiny()]);
    const r = applyAction(state, attack(3));
    assert.deepEqual(of(r.events, 'damage').map((e) => [e.unit, e.amount, e.kind]), [[3, 10, 'hit'], [0, 4, 'reflect']]);
    // an attack trigger fires on each hit; a dead creature's passive stays silent
    const hearth = unit({ dmg: 500, passives: [{ name: 'Hearth', triggers: [{ on: 'attack', effects: [{ op: 'status', to: 'target', id: 'burn', turns: 2, power: 10 }] }] }] });
    const b = start([hearth], [spiny(), unit({ maxHp: 5000 })]);
    const kill = applyAction(b.state, attack(3));
    assert.equal(of(kill.events, 'death')[0].unit, 3);
    assert.equal(of(kill.events, 'damage').length, 1, 'no spines from a creature that fell');
    assert.equal(of(kill.events, 'status').length, 0, 'and no burn on it');
    const burnHit = applyAction(play(kill.state, [attack(0)]).state, attack(4));
    assert.deepEqual(of(burnHit.events, 'status').map((e) => [e.unit, e.id, e.power]), [[4, 'burn', 50]]);
});

test('what the Basic and Uncommon blessings do: a last blow, a spark on every attack, a chill on the one who hits', () => {
    const grant = (id, power) => JSON.parse(JSON.stringify(CARDS[id].grant).replaceAll('"$"', String(power)));
    // Quake: when it falls it hits every enemy once, and a creature that fell does nothing else
    const quake = unit({ maxHp: 10, dmg: 20, passives: [grant('quake_blessing', 50)] });
    const a = start([unit({ dmg: 500 }), unit()], [quake, unit({ maxHp: 300 })]);
    const fell = applyAction(a.state, attack(3));
    assert.equal(of(fell.events, 'death')[0].unit, 3);
    assert.deepEqual(of(fell.events, 'damage').filter((e) => e.unit < 3).map((e) => [e.unit, e.amount, e.kind]), [[0, 10, 'reflect'], [1, 10, 'reflect']]);
    assert.equal(fell.state.units[3].hp, 0);
    // Storm: every attack also hits a random enemy, and that hit sets nothing else off
    const storm = unit({ dmg: 20, passives: [grant('storm_blessing', 50)] });
    const spiny = () => unit({ maxHp: 200, passives: [{ name: 'Spines', triggers: [{ on: 'damaged', effects: [{ op: 'damage', to: 'attacker', pct: 40 }] }] }] });
    const b = start([storm], [spiny(), spiny()]);
    const hit = applyAction(b.state, attack(3));
    const dealt = of(hit.events, 'damage');
    assert.deepEqual(dealt.map((e) => [e.amount, e.kind]), [[20, 'hit'], [10, 'reflect'], [4, 'reflect']], 'the attack, the spark, and the spines of the one attacked');
    assert.ok([3, 4].includes(dealt[1].unit) && dealt[2].unit === 0);
    // Squall and Frost: the one who hits it, or the one it hits, deals less for a turn
    const squall = unit({ maxHp: 200, passives: [grant('squall_blessing', 20)] });
    const frost = unit({ dmg: 10, passives: [grant('frost_blessing', 18)] });
    const c = start([frost], [squall]);
    const first = applyAction(c.state, attack(3));
    assert.deepEqual(of(first.events, 'status').map((e) => [e.unit, e.id, e.power]), [[3, 'weaken', 18], [0, 'weaken', 20]]);
    // Spring, Bastion and Rain: mending and shields from being hit and from a kill
    const spring = unit({ maxHp: 200, passives: [grant('spring_blessing', 5)] });
    const d = start([unit({ dmg: 50 })], [spring]);
    assert.equal(applyAction(d.state, attack(3)).state.units[3].hp, 200 - 50 + 10);
    const keeper = unit({ dmg: 500, maxHp: 100, passives: [grant('bastion_blessing', 20), grant('rain_blessing', 8)] });
    const e = start([keeper, unit({ maxHp: 100 })], [unit({ maxHp: 10 }), unit()]);
    e.state.units[1].hp = 50;
    const won = applyAction(e.state, attack(3));
    assert.deepEqual([won.state.units[0].shield, won.state.units[1].hp], [20, 58]);
});

test('from round 12 damage rises each round, and a battle can never run forever', () => {
    assert.equal(fatiguePct(11), 100);
    assert.equal(fatiguePct(12), 115);
    assert.equal(fatiguePct(14), 145);
    const wall = () => unit({ dmg: 1, maxHp: 100000 });
    let { state } = start([wall()], [wall()]);
    let rounds = 0;
    const amounts = {};
    while (state.winner == null) {
        const r = applyAction(state, attack(state.active === 0 ? 3 : 0));
        for (const e of of(r.events, 'damage')) amounts[state.round] = e.amount;
        state = r.state;
        rounds = Math.max(rounds, state.round);
    }
    assert.ok(rounds <= T.battle.maxRounds + 1);
    assert.equal(amounts[11], 1);
    assert.equal(state.winner, 1, 'a dead heat goes to the defender');
    const stronger = start([unit({ dmg: 2, maxHp: 100000 })], [wall()]);
    assert.equal(playOut({ seed: 1, sides: [[unit({ dmg: 2, maxHp: 100000 })], [wall()]], policies: [autoAction, autoAction] }).state.winner, 0, 'otherwise the healthier side wins');
    assert.ok(stronger.state);
});

test('the same seed and choices always give the same battle, and events alone rebuild the result', () => {
    const rng = makeRng(77);
    const creatures = CARD_IDS.filter((id) => CARDS[id].kind === 'creature');
    for (let i = 0; i < 60; i++) {
        const sides = [0, 1].map(() => rng.shuffle(creatures).slice(0, 3).map((id) => wildUnit(id, 1 + rng.next())));
        const a = playOut({ seed: i, sides, policies: [autoAction, autoAction] });
        const b = playOut({ seed: i, sides, policies: [autoAction, autoAction] });
        assert.deepEqual(a.events, b.events);
        assert.ok(a.state.winner === 0 || a.state.winner === 1);
        assert.ok(a.state.round <= T.battle.maxRounds + 1);
        const hp = {};
        const shield = {};
        for (const e of a.events) {
            if (e.t === 'damage') { hp[e.unit] = e.hp; shield[e.unit] = e.shield; }
            if (e.t === 'heal') hp[e.unit] = e.hp;
            if (e.t === 'shield') shield[e.unit] = e.shield;
        }
        for (const u of a.state.units) {
            assert.equal(hp[u.id] ?? u.maxHp, u.hp, `health of unit ${u.id} in battle ${i}`);
            assert.equal(shield[u.id] ?? 0, u.shield);
            assert.ok(u.hp >= 0 && u.hp <= u.maxHp);
        }
    }
});

test('battles end under any legal play, and both code players only make legal moves', () => {
    const rng = makeRng(2024);
    const creatures = CARD_IDS.filter((id) => CARDS[id].kind === 'creature');
    const randomly = (s) => rng.pick(legalActions(s));
    const legal = (policy) => (s) => {
        const a = policy(s);
        assert.ok(legalActions(s).some((x) => x.type === a.type && x.target === (a.target ?? null)), JSON.stringify(a));
        return a;
    };
    for (let i = 0; i < 120; i++) {
        const sides = [0, 1].map(() => rng.shuffle(creatures).slice(0, 1 + rng.int(3)).map((id) => wildUnit(id, 1 + 3 * rng.next())));
        const policies = [[randomly, randomly], [legal(autoAction), legal(carefulAction)], [legal(carefulAction), legal(autoAction)]][i % 3];
        const end = playOut({ seed: i, sides, policies }).state;
        assert.ok(end.winner != null);
    }
});

test('Auto keeps an ability that mends until somebody is hurt', () => {
    const mender = unit({ name: 'Mender', ability: { name: 'Mend', cost: 1, target: 'none', ai: 'allyHurt', effects: [{ op: 'heal', to: 'allAllies', pctMax: 20 }] } });
    const { state: s0 } = start([mender, unit({ name: 'Friend' })], [unit({ dmg: 30 })]);
    assert.equal(legalActions(s0).some((a) => a.type === 'ability'), true, 'the ability is ready');
    assert.equal(autoAction(s0).type, 'attack', 'nobody is hurt: it attacks');
    // their turn: the enemy hits one of ours for more than a fifth of its health
    let s = applyAction(s0, autoAction(s0)).state;
    s = applyAction(s, autoAction(s)).state;
    while (s.units[s.active].name !== 'Mender') s = applyAction(s, autoAction(s)).state;
    assert.ok(s.units.some((u) => u && u.side === 0 && u.hp < u.maxHp * 0.8), 'one of ours is hurt now');
    assert.deepEqual(autoAction(s), { type: 'ability', target: null });
    // every hint a card uses is one Auto knows: an unknown one would quietly mean "always"
    const hints = new Set(CARD_IDS.filter((id) => CARDS[id].kind === 'creature').map((id) => CARDS[id].ability.ai));
    for (const hint of hints) assert.ok(['always', 'noShield', 'twoEnemies', 'twoAllies', 'allyHurt'].includes(hint), hint);
    assert.ok(hints.has('allyHurt'));
});

test('a recorded battle replays exactly and can be resumed half way', () => {
    const sides = [['ember_fox', 'river_otter', 'wild_boar'].map((id) => wildUnit(id)), ['fire_ant', 'dragonfly', 'pike'].map((id) => wildUnit(id))];
    const actions = [];
    const recording = (s) => { const a = carefulAction(s); actions.push(a); return a; };
    const live = playOut({ seed: 31, sides, policies: [recording, autoAction] });
    const again = replay({ seed: 31, sides, actions, enemy: autoAction });
    assert.deepEqual(again.state, live.state);
    assert.deepEqual(again.events, live.events);
    assert.equal(again.used, actions.length);
    const half = replay({ seed: 31, sides, actions: actions.slice(0, 2), enemy: autoAction });
    assert.equal(half.state.winner, null);
    assert.ok(half.state.active < 3, 'it stops where the player has to choose');
    assert.throws(() => replay({ seed: 31, sides, actions: [{ type: 'attack', target: 0 }], enemy: autoAction }), /illegal/);
});

test('the careful player beats Auto more often than Auto beats itself', () => {
    const rng = makeRng(404);
    const creatures = CARD_IDS.filter((id) => CARDS[id].kind === 'creature' && CARDS[id].rarity !== 'event');      // (the set as it was when this was measured)
    let careful = 0;
    let auto = 0;
    const n = 150;
    for (let i = 0; i < n; i++) {
        const sides = [rng.shuffle(creatures).slice(0, 3).map((id) => wildUnit(id)), rng.shuffle(creatures).slice(0, 3).map((id) => wildUnit(id, 1.15))];
        if (playOut({ seed: i, sides, policies: [carefulAction, autoAction] }).state.winner === 0) careful++;
        if (playOut({ seed: i, sides, policies: [autoAction, autoAction] }).state.winner === 0) auto++;
    }
    assert.ok(careful > auto + n * 0.08, `careful ${careful} vs auto ${auto} of ${n}`);
});

test('a boss alone takes three turns a round, one after each of the squad\'s', () => {
    const squad = () => [wildUnit('ember_fox'), wildUnit('pike'), wildUnit('badger')];
    const boss = wildUnit('stag_beetle', 1, { elder: true });
    assert.equal(boss.turns, T.stage.bossTurns);
    const { state, events } = playOut({ seed: 3, sides: [squad(), [null, boss, null]], policies: [autoAction, autoAction] });
    assert.deepEqual(events.filter((e) => e.t === 'turn' && e.round === 1).map((e) => e.unit), [0, 4, 1, 4, 2, 4]);
    assert.equal(events.filter((e) => e.t === 'shield' && e.unit === 4).length, 1, 'what it does at the start of battle happens once, not once per turn');
    assert.ok(state.winner === 0 || state.winner === 1);
    // with one of the squad down, the boss still takes its three turns
    const weak = squad();
    weak[0].maxHp = 1;
    const r = playOut({ seed: 4, sides: [weak, [null, { ...boss, maxHp: 5000 }, null]], policies: [autoAction, autoAction] });
    assert.equal(r.events.filter((e) => e.t === 'turn' && e.round === 3 && e.unit === 4).length, 3);
});

test('every count-down of a status is told to the board, so the number on it drops as it happens', () => {
    const u = { id: 3, hp: 100, maxHp: 100, shield: 0, passives: [], statuses: [{ id: 'burn', turns: 2, power: 5 }, { id: 'weaken', turns: 2, power: 20 }] };
    const s = { units: [u], round: 1 };
    const ev = [];
    tick(s, u, ev);                 // burn: 5 damage, then 2 -> 1
    countDown(u, ev);               // weaken: 2 -> 1
    assert.deepEqual(ev.filter((e) => e.t === 'turns').map((e) => [e.id, e.turns]), [['burn', 1], ['weaken', 1]]);
    const ev2 = [];
    tick(s, u, ev2);
    countDown(u, ev2);
    assert.deepEqual(ev2.filter((e) => e.t === 'expire').map((e) => e.id), ['burn', 'weaken']);
    assert.equal(ev2.filter((e) => e.t === 'turns').length, 0);
    assert.equal(u.statuses.length, 0);
    assert.equal(u.hp, 90);
});
