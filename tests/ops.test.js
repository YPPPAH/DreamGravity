// Everything that changes a save: packs, squad, feeding, battles and their rewards, away coins, the Farm.
import test from 'node:test';
import assert from 'node:assert/strict';
import { T } from '../js/data/tuning.js';
import { CARDS } from '../js/data/cards.js';
import { levelOf, totalXpFor, valueOf, statsOf, rolledStats, unitOf, maxLevelOf, xpCapOf, isMaxLevel, gainXp, evenQuality, isPerfect } from '../js/game/cards.js';
import { newSave, migrate, validate, SAVE_VERSION } from '../js/game/save.js';
import { applyOp, squadUnits, squadUids, squadValue, squadLinks, farmPending, mintPlan } from '../js/game/ops.js';
import { advanceClock, coinsPerHour } from '../js/game/idle.js';
import { packSize } from '../js/game/packs.js';
import { tierOf } from '../js/game/expeditions.js';
import { replay } from '../js/game/battle.js';
import { autoAction, carefulAction } from '../js/game/ai.js';
import { farmXp, feedBonus } from '../js/game/stages.js';
import { cleanName, defaultProfile, profileOf } from '../js/game/profile.js';

const H = 3600 * 1000;
const NOW = 1_800_000_000_000;
const ctx = { now: NOW, dateKey: '2026-12-02' };
const op = (save, o, c = ctx) => applyOp(save, o, c);

/** A save with the starter pack opened and the best squad set. */
function started(seed = 5) {
    let save = newSave(seed, NOW);
    save = op(save, { type: 'openPack', pack: 'starter' }).save;
    return op(save, { type: 'autoSquad' }).save;
}

/** Adds a card straight into a save, for tests. `q` is one quality for all its stats, or one per stat. */
function give(save, id, n, q = 50, xp = 0) {
    const s = structuredClone(save);
    s.cards[`${id}#${n}`] = { id, n, q: typeof q === 'number' ? evenQuality(id, q) : q, xp, at: NOW };
    return s;
}

/** Plays the battle in the save to the end with the given policy for the player. */
function fight(save, policy = carefulAction) {
    for (;;) {
        const r = replay({ ...save.battle, enemy: autoAction });
        if (r.state.winner != null) return { save, winner: r.state.winner };
        save = op(save, { type: 'battleAction', action: policy(r.state) }).save;
    }
}

test('a new save has the starter pack, some coins and nothing else', () => {
    const save = newSave(1, NOW);
    assert.equal(save.v, SAVE_VERSION);
    assert.equal(save.coins, T.start.coins);
    assert.deepEqual(save.packs, { starter: 1 });
    assert.deepEqual(save.cards, {});
    assert.doesNotThrow(() => validate(structuredClone(save)));
});

test('ops never change the save they are given', () => {
    const save = newSave(1, NOW);
    const before = JSON.stringify(save);
    op(save, { type: 'openPack', pack: 'starter' });
    assert.equal(JSON.stringify(save), before);
    assert.throws(() => op(save, { type: 'nonsense' }), /unknown op/);
});

test('opening a pack adds the cards, counts serials and fills the index', () => {
    let save = newSave(3, NOW);
    const opened = op(save, { type: 'openPack', pack: 'starter' });
    save = opened.save;
    assert.equal(opened.result.cards.length, packSize('starter'));
    assert.ok(opened.result.cards.every((c) => c.isNew));
    assert.equal(Object.keys(save.cards).length, packSize('starter'));
    assert.equal(save.packs.starter, 0);
    for (const [uid, card] of Object.entries(save.cards)) {
        assert.equal(uid, `${card.id}#${card.n}`);
        assert.equal(save.serials[card.id], 1);
        assert.deepEqual(save.index[card.id], { n: 1, first: NOW, best: valueOf(card) });
    }
    assert.throws(() => op(save, { type: 'openPack', pack: 'starter' }), /no pack/);
    assert.throws(() => op(save, { type: 'openPack', pack: 'gold' }), /no such pack/);
    // the same design again gets the next serial and is no longer new
    save.packs.starter = 40;
    const seen = Object.fromEntries(Object.values(save.cards).map((c) => [c.id, true]));
    for (let i = 0; i < 40; i++) {
        const r = op(save, { type: 'openPack', pack: 'starter' });
        save = r.save;
        for (const c of r.result.cards) {
            const id = save.cards[c.uid].id;
            assert.equal(c.isNew, !seen[id] && save.index[id].n === 1);
            seen[id] = true;
        }
    }
    assert.equal(Object.values(save.index).reduce((sum, ix) => sum + ix.n, 0), Object.keys(save.cards).length);
});

test('buying packs costs coins', () => {
    const price = T.packs.starter.price;
    let save = newSave(1, NOW);
    save.coins = price + 10;
    save = op(save, { type: 'buyPack', pack: 'starter' }).save;
    assert.equal(save.coins, 10);
    assert.equal(save.packs.starter, T.start.packs.starter + 1);
    assert.throws(() => op(save, { type: 'buyPack', pack: 'starter' }), new RegExp(`${price - 10} more coins`));
    assert.throws(() => op(save, { type: 'buyPack', pack: 'gold' }), /not for sale/);
});

test('the squad: right kind per slot, one place per card, best squad on request', () => {
    let save = started();
    const units = squadUnits(save);
    assert.equal(units.filter(Boolean).length, 3);
    assert.equal(squadUids(save).length, 3, 'three creatures: packs hold nothing else');
    assert.ok(squadValue(save) > 250);
    const [a, b] = save.squad;
    assert.throws(() => op(save, { type: 'setSquad', slot: 0, role: 'e', uid: a.c }), /takes equipment/);
    assert.throws(() => op(save, { type: 'setSquad', slot: 0, role: 'c', uid: 'ghost#1' }), /do not have/);
    assert.throws(() => op(save, { type: 'setSquad', slot: 7, role: 'c', uid: a.c }), /no such squad slot/);
    const moved = op(save, { type: 'setSquad', slot: 1, role: 'c', uid: a.c }).save;
    assert.equal(moved.squad[1].c, a.c);
    assert.equal(moved.squad[0].c, null, 'the card left its old slot');
    assert.equal(op(save, { type: 'setSquad', slot: 0, role: 'c', uid: null }).save.squad[0].c, null);
    assert.ok(b.c);
    // the best squad gives a matching attachment to the creature of its element
    let s = newSave(1, NOW);
    s = give(s, 'ember_fox', 1, 50);
    s = give(s, 'river_otter', 1, 50);
    s = give(s, 'coral_shield', 1, 50);
    s = give(s, 'torch', 1, 50);
    s = op(s, { type: 'autoSquad' }).save;
    const slotOf = (uid) => s.squad.find((x) => x.c === uid);
    assert.equal(slotOf('ember_fox#1').e, 'torch#1');
    assert.equal(slotOf('river_otter#1').e, 'coral_shield#1');
    assert.equal(s.squad[2].c, null);
});

test('squadLinks says where each squad card sits and what shares its slot', () => {
    let save = op(give(started(), 'torch', 1, { damage: 5 }), { type: 'autoSquad' }).save;
    let links = squadLinks(save);
    assert.deepEqual(Object.keys(links).sort(), squadUids(save).sort());
    save.squad.forEach((slot, i) => {
        const at = { slot: i, creature: slot.c, equipment: slot.e, blessing: slot.b };
        assert.deepEqual(links[slot.c], { ...at, role: 'c' });
        if (slot.e) assert.deepEqual(links[slot.e], { ...at, role: 'e' });
        if (slot.b) assert.deepEqual(links[slot.b], { ...at, role: 'b' });
    });
    // an equipment left in a slot whose creature was taken out is still listed, with no creature beside it
    const i = save.squad.findIndex((slot) => slot.e);
    const { c, e } = save.squad[i];
    save = op(save, { type: 'setSquad', slot: i, role: 'c', uid: null }).save;
    links = squadLinks(save);
    assert.equal(links[c], undefined);
    assert.deepEqual([links[e].slot, links[e].role, links[e].creature], [i, 'e', null]);
    assert.deepEqual(squadLinks(newSave(1, NOW)), {});
});

test('feeding moves all XP plus a bonus, is refused for squad cards, and removes the fed cards', () => {
    let save = newSave(1, NOW);
    save = give(save, 'ember_fox', 1, 50, totalXpFor(6));
    save = give(save, 'ember_fox', 2, 50);
    save = give(save, 'torch', 1, 50, 30);
    save.index.ember_fox = { n: 2, first: NOW, best: 0 };
    const fed = op(save, { type: 'feed', target: 'ember_fox#2', fodder: ['ember_fox#1', 'torch#1'] });
    assert.equal(fed.result.gain, totalXpFor(6) + 30 + 2 * feedBonus(0));
    assert.equal(fed.result.before, 1);
    assert.ok(fed.result.level >= 6, 'the better roll inherits the level');
    assert.deepEqual(Object.keys(fed.save.cards), ['ember_fox#2']);
    assert.equal(fed.save.index.ember_fox.best, valueOf(fed.save.cards['ember_fox#2']));
    assert.equal(fed.save.serials.ember_fox, undefined, 'feeding does not touch the serial counters');
    assert.throws(() => op(save, { type: 'feed', target: 'ember_fox#2', fodder: ['ember_fox#2'] }), /itself/);
    assert.throws(() => op(save, { type: 'feed', target: 'ember_fox#2', fodder: [] }), /at least one/);
    assert.throws(() => op(save, { type: 'feed', target: 'ember_fox#2', fodder: ['nope#1'] }), /do not have/);
    const inSquad = op(save, { type: 'setSquad', slot: 0, role: 'c', uid: 'ember_fox#1' }).save;
    assert.throws(() => op(inSquad, { type: 'feed', target: 'ember_fox#2', fodder: ['ember_fox#1'] }), /squad/);
    assert.doesNotThrow(() => op(inSquad, { type: 'feed', target: 'ember_fox#1', fodder: ['ember_fox#2'] }), 'a squad card may be the one that eats');
});

test('a Trail battle: recorded moves, first-clear pack, no reward for a replay', () => {
    let save = started();
    assert.throws(() => op(save, { type: 'startBattle', mode: 'trail', stage: 2 }), /not open/);
    assert.throws(() => op(newSave(1, NOW), { type: 'startBattle', mode: 'trail' }), /creature in your squad/);
    save = op(save, { type: 'startBattle', mode: 'trail' }).save;
    assert.equal(save.battle.stage, 1);
    assert.throws(() => op(save, { type: 'startBattle', mode: 'trail' }), /Finish the battle/);
    assert.throws(() => op(save, { type: 'setSquad', slot: 0, role: 'c', uid: null }), /Finish the battle/);
    assert.throws(() => op(save, { type: 'finishBattle' }), /not over/);
    assert.throws(() => op(save, { type: 'battleAction', action: { type: 'attack', target: 0 } }), /illegal/);
    // make the squad strong enough to be sure of the win
    for (const uid of squadUids(save)) save.cards[uid].xp = totalXpFor(12);
    save.battle.sides[0] = squadUnits(save);
    const fought = fight(save);
    assert.equal(fought.winner, 0);
    assert.throws(() => op(fought.save, { type: 'battleAction', action: { type: 'attack', target: 3 } }));
    const done = op(fought.save, { type: 'finishBattle' });
    assert.deepEqual(done.result, { won: true, mode: 'trail', stage: 1, firstClear: true, pack: 'starter', count: T.rewards.stage });
    assert.equal(done.save.progress.cleared, 1);
    assert.equal(done.save.packs.starter, T.rewards.stage);
    assert.equal(done.save.battle, null);
    // the same stage again: a win, but nothing new
    let again = op(done.save, { type: 'startBattle', mode: 'trail', stage: 1 }).save;
    const replayed = op(fight(again).save, { type: 'finishBattle' });
    assert.equal(replayed.result.won, true);
    assert.deepEqual([replayed.result.pack, replayed.result.count], [null, 0]);
    assert.equal(replayed.save.progress.cleared, 1);
    assert.equal(replayed.save.packs.starter, T.rewards.stage);
    assert.notEqual(done.save.counters.battle, replayed.save.counters.battle, 'every battle gets its own seed');
});

test('a boss gives more packs than a plain stage, and losing gives nothing', () => {
    let save = started();
    for (const uid of squadUids(save)) save.cards[uid].xp = totalXpFor(30);
    save.progress.cleared = 4;
    save = op(save, { type: 'startBattle', mode: 'trail' }).save;
    assert.deepEqual(save.battle.sides[1].map((u) => (u ? u.elder : null)), [null, true, null], 'a boss stage is one Elder alone');
    const won = op(fight(save).save, { type: 'finishBattle' });
    assert.deepEqual([won.result.pack, won.result.count], ['starter', T.rewards.boss]);
    assert.equal(won.save.packs.starter, T.rewards.boss);
    assert.equal(won.save.progress.cleared, 5);

    let weak = started();
    weak.progress.cleared = 30;
    weak = op(weak, { type: 'startBattle', mode: 'trail' }).save;
    const lost = fight(weak);
    assert.equal(lost.winner, 1);
    const after = op(lost.save, { type: 'finishBattle' });
    assert.deepEqual([after.result.won, after.result.pack, after.result.count, after.save.progress.cleared], [false, null, 0, 30]);
    assert.equal(op(weak, { type: 'leaveBattle' }).save.battle, null);
});

test('the Daily Hunt pays one pack per day', () => {
    let save = started();
    for (const uid of squadUids(save)) save.cards[uid].xp = totalXpFor(10);
    save = op(save, { type: 'startBattle', mode: 'daily' }).save;
    const won = op(fight(save).save, { type: 'finishBattle' });
    assert.deepEqual([won.result.won, won.result.pack, won.result.count], [true, 'starter', T.rewards.daily]);
    assert.equal(won.save.packs.starter, T.rewards.daily);
    assert.deepEqual(won.save.daily, { date: '2026-12-02', done: true });
    assert.throws(() => op(won.save, { type: 'startBattle', mode: 'daily' }), /tomorrow/);
    assert.doesNotThrow(() => op(won.save, { type: 'startBattle', mode: 'daily' }, { now: NOW + 24 * H, dateKey: '2026-12-03' }));
    assert.throws(() => op(save, { type: 'startBattle', mode: 'arena' }), /Finish the battle/);
    assert.throws(() => op(won.save, { type: 'startBattle', mode: 'arena' }), /no such battle/);
});

test('the clock: open time, away time, and no reward for moving the clock', () => {
    const clock = { lastSeen: NOW };
    assert.deepEqual(advanceClock(clock, NOW + 1000, true), { clock: { lastSeen: NOW + 1000 }, openMs: 1000, awayMs: 0 });
    assert.deepEqual(advanceClock(clock, NOW + 9000, true).openMs, 5000, 'one tick counts 5 s of open time at most');
    assert.deepEqual(advanceClock(clock, NOW + 30000, true), { clock: { lastSeen: NOW + 30000 }, openMs: 0, awayMs: 30000 });
    assert.deepEqual(advanceClock(clock, NOW + 3 * H, false), { clock, openMs: 0, awayMs: 0 }, 'a hidden page reports nothing');
    assert.deepEqual(advanceClock(clock, NOW - 5 * H, true), { clock, openMs: 0, awayMs: 0 }, 'the clock went backwards');
    assert.equal(clock.lastSeen, NOW);
    assert.equal(coinsPerHour(0), T.farm.coinBase);
    assert.ok(Math.abs(coinsPerHour(10) - (T.farm.coinBase + T.farm.coinMul * Math.pow(10, T.farm.coinPow))) < 1e-9);
    assert.ok(coinsPerHour(30) > coinsPerHour(10) && coinsPerHour(60) < coinsPerHour(30) * 3, 'grows, but never doubles quickly');
});

/** A squad strong enough to win every Farm fight on stage 2, with the Farm running there. */
function farming() {
    let save = started();
    save.progress.cleared = 3;
    for (const uid of squadUids(save)) save.cards[uid].xp = totalXpFor(8);
    return op(save, { type: 'farm', on: true, stage: 2 }).save;
}

test('the Farm: only on beaten stages, one Auto fight straight after another, XP and coins for wins', () => {
    let save = started();
    assert.throws(() => op(save, { type: 'farm', on: true, stage: 1 }), /already beaten/);
    save.progress.cleared = 3;
    assert.throws(() => op(save, { type: 'farm', on: true, stage: 4 }), /already beaten/);
    save = farming();
    const xp0 = Object.fromEntries(squadUids(save).map((uid) => [uid, save.cards[uid].xp]));
    const first = farmPending(save);
    assert.ok(first.ms > T.farm.pauseMs && first.doneMs === 0);
    let wall = NOW;
    const fights = [];
    for (let i = 0; i < 120; i++) {          // two minutes of one-second ticks
        wall += 1000;
        const r = op(save, { type: 'tick', wall, visible: true });
        save = r.save;
        for (const f of r.result.fights) { fights.push(f); assert.equal(f.won, true); assert.equal(f.xp, farmXp(2)); }
    }
    assert.ok(fights.length >= 4, `no waiting between fights: ${fights.length} in two minutes`);
    assert.equal(fights[0].ms, first.ms, 'a fight takes as long as the moves in it');
    const spent = fights.reduce((sum, f) => sum + f.ms, 0);
    assert.equal(spent + save.farm.creditMs, 120000, 'every second went into a fight');
    assert.equal(save.farm.wins, fights.length);
    for (const uid of squadUids(save)) assert.equal(save.cards[uid].xp, xp0[uid] + fights.length * farmXp(2), uid);
    // coins trickle in for the time spent winning: whole coins are paid, the rest is carried
    const earned = coinsPerHour(2) * spent / (3600 * 1000);
    assert.equal(save.coins, T.start.coins + Math.floor(earned));
    assert.ok(Math.abs(save.farm.coinCarry - (earned - Math.floor(earned))) < 1e-6);
    assert.equal(save.away, null, 'nothing to report while the game is open');
    // a hidden page reports no time, and a stopped Farm earns nothing
    assert.equal(op(save, { type: 'tick', wall: wall + 25000, visible: false }).result.fights.length, 0);
    const stopped = op(op(save, { type: 'farm', on: false }).save, { type: 'tick', wall: wall + 2 * H, visible: true });
    assert.deepEqual([stopped.result.fought, stopped.save.coins, stopped.save.away], [0, save.coins, null]);
    assert.equal(farmPending(op(save, { type: 'farm', on: false }).save), null);
    // a squad that loses earns nothing
    let weak = started();
    weak.progress.cleared = 40;
    weak = op(weak, { type: 'farm', on: true, stage: 40 }).save;
    weak.farm.creditMs = 60000;
    const lost = op(weak, { type: 'tick', wall: NOW + 1000, visible: true });
    assert.ok(lost.result.fights.length >= 1 && lost.result.fights.every((f) => !f.won && f.xp === 0));
    assert.deepEqual([lost.save.farm.wins, lost.save.coins], [0, weak.coins]);
});

test('the Farm keeps going while the game is away, up to its cap, and reports what it earned', () => {
    const save = farming();
    const xp = (s) => s.cards[s.squad[0].c].xp;
    const back = op(save, { type: 'tick', wall: NOW + 3 * H, visible: true });
    const { fought, wins } = back.result;
    assert.ok(fought > 3 * H / 40000 && fought < 3 * H / 5000, `a long absence is settled in one go: ${fought} fights`);
    assert.deepEqual([wins, back.result.fights.length], [fought, 0]);
    assert.ok(back.save.farm.creditMs >= 0 && back.save.farm.creditMs < 60000, 'the time is used up');
    assert.equal(xp(back.save), xp(save) + fought * farmXp(2));
    assert.ok(Math.abs(back.result.coins - 3 * coinsPerHour(2)) <= 2, 'three hours of wins pay three hours of coins');
    assert.equal(back.save.coins, save.coins + back.result.coins);
    assert.deepEqual(back.save.away, { ms: 3 * H, fights: fought, wins, xp: fought * farmXp(2), coins: back.result.coins });
    assert.equal(op(back.save, { type: 'dismissAway' }).save.away, null);
    // the cap
    const capped = op(save, { type: 'tick', wall: NOW + 100 * H, visible: true }).result.fought;
    assert.equal(capped, op(save, { type: 'tick', wall: NOW + T.farm.capMs, visible: true }).result.fought);
    assert.ok(capped > fought);
    // moving the clock back earns nothing, and forward-then-back has to be repaid by real time
    const cheat = op(back.save, { type: 'tick', wall: NOW + 1 * H, visible: true });
    assert.deepEqual([cheat.result.fought, cheat.save.coins, cheat.save.clock.lastSeen], [0, back.save.coins, NOW + 3 * H]);
    assert.ok(op(cheat.save, { type: 'tick', wall: NOW + 4 * H, visible: true }).result.fought > 0);
    // a squad that wins only some of its fights gets that share
    let even = started();
    even.progress.cleared = 3;
    even = op(even, { type: 'farm', on: true, stage: 3 }).save;
    const some = op(even, { type: 'tick', wall: NOW + 2 * H, visible: true });
    assert.ok(some.result.wins >= 0 && some.result.wins <= some.result.fought);
    assert.equal(some.save.farm.wins + some.save.farm.losses, some.result.fought);
});

test('levels stop at the limit of the card\'s rarity', () => {
    const fox = { id: 'ember_fox', n: 1, q: evenQuality('ember_fox', 50), xp: 0, at: 0 };
    assert.deepEqual([maxLevelOf(fox), maxLevelOf({ id: 'sun_lion' })], [T.level.max.common, T.level.max.rare]);
    assert.ok(T.level.max.rare > T.level.max.common);
    assert.equal(xpCapOf(fox), totalXpFor(T.level.max.common));
    const took = gainXp(fox, 10 ** 9);
    assert.deepEqual([took, fox.xp, levelOf(fox.xp), isMaxLevel(fox)], [xpCapOf(fox), xpCapOf(fox), T.level.max.common, true]);
    assert.equal(gainXp(fox, 50), 0);
    // XP put there some other way does not make the card stronger than its limit allows
    assert.deepEqual(statsOf({ ...fox, xp: 10 ** 9 }), statsOf(fox));
    assert.equal(unitOf({ ...fox, xp: 10 ** 9 }).level, T.level.max.common);
    // feeding and farming stop there too, and an old save is brought into line
    let save = started();
    save = give(save, 'pike', 9, 50, 10 ** 6);
    const target = save.squad[0].c;
    save.cards[target].xp = xpCapOf(save.cards[target]) - 5;
    const fed = op(save, { type: 'feed', target, fodder: ['pike#9'] });
    assert.deepEqual([fed.result.gain, fed.result.level, fed.save.cards[target].xp], [5, maxLevelOf(save.cards[target]), xpCapOf(save.cards[target])]);
    const old = structuredClone(save);
    old.cards[target].xp = 10 ** 9;
    assert.equal(migrate(old).cards[target].xp, xpCapOf(save.cards[target]));
});

test('expeditions: spare creatures go, come back after the wait, and bring one item each', () => {
    let save = started();
    save = give(save, 'ember_fox', 9, 50);
    save = give(save, 'pike', 9, 50);
    save = give(save, 'torch', 9, 50);
    const squadCard = save.squad[0].c;
    const send = (cards, tier = 'short', s = save, c = ctx) => op(s, { type: 'startExpedition', tier, cards }, c);
    assert.throws(() => send([]), /at least one/);
    assert.throws(() => send(['ember_fox#9'], 'moon'), /no such expedition/);
    assert.throws(() => send([squadCard]), /squad/);
    assert.throws(() => send(['torch#9']), /Only creatures/);
    assert.throws(() => send(['ghost#1']), /do not have/);
    assert.throws(() => send(['ember_fox#9', 'pike#9', squadCard, 'torch#9']), /at most/);
    let out = send(['ember_fox#9', 'pike#9']).save;
    assert.deepEqual(out.expeditions, [{ no: 0, tier: 'short', start: NOW, cards: ['ember_fox#9', 'pike#9'] }]);
    // while they are out they cannot fight, be fed, or go again
    assert.throws(() => op(out, { type: 'setSquad', slot: 0, role: 'c', uid: 'pike#9' }), /expedition/);
    assert.throws(() => op(out, { type: 'feed', target: squadCard, fodder: ['pike#9'] }), /expedition/);
    assert.throws(() => send(['pike#9'], 'short', out), /already out/);
    assert.ok(!squadUids(op(out, { type: 'autoSquad' }).save).includes('pike#9'));
    assert.throws(() => op(out, { type: 'claimExpedition', no: 0 }), /not back yet/);
    assert.throws(() => op(out, { type: 'claimExpedition', no: 7 }, { now: NOW + 99 * H }), /no such expedition/);
    const later = { now: NOW + tierOf('short').ms, dateKey: ctx.dateKey };
    const back = op(out, { type: 'claimExpedition', no: 0 }, later);
    assert.equal(back.result.cards.length, 2);
    assert.deepEqual(back.save.expeditions, []);
    const loot = back.result.cards.map((c) => back.save.cards[c.uid]);
    assert.deepEqual(loot.map((c) => CARDS[c.id].element), ['fire', 'water']);
    assert.ok(loot.every((c) => CARDS[c.id].kind !== 'creature' && back.save.index[c.id].n >= 1));
    assert.ok(back.save.cards['pike#9'], 'the creatures are home again');
    assert.doesNotThrow(() => op(back.save, { type: 'setSquad', slot: 0, role: 'c', uid: 'pike#9' }));
    // only so many at once
    let full = save;
    for (let i = 0; i < T.expedition.slots; i++) {
        full = give(full, 'badger', 20 + i, 50);
        full = send([`badger#${20 + i}`], 'far', full).save;
    }
    assert.throws(() => send(['pike#9'], 'short', full), /All your expeditions/);
    // a save whose expedition points at a card that is gone is repaired
    const broken = structuredClone(out);
    delete broken.cards['pike#9'];
    broken.squad[1].c = 'ember_fox#9';
    const fixed = migrate(broken);
    assert.deepEqual(fixed.expeditions[0].cards, ['ember_fox#9']);
    assert.equal(fixed.squad[1].c, null, 'a creature cannot be out and in the squad');
});

test('levels come from XP alone, so a card levels up the moment its XP crosses the line', () => {
    let save = started();
    save.progress.cleared = 1;
    const uid = save.squad[0].c;
    save.cards[uid].xp = 19;
    save = op(save, { type: 'farm', on: true, stage: 1 }).save;
    save.farm.creditMs = 120000;
    for (const u of squadUids(save)) if (u !== uid) save.cards[u].xp = totalXpFor(9);   // carry the fight
    save.cards[uid].xp = 19;
    const r = op(save, { type: 'tick', wall: NOW + 1000, visible: true });
    assert.equal(r.result.fights[0].won, true);
    assert.ok(r.result.fights.some((f) => f.levelUps.some((x) => x.uid === uid && x.level >= 2)));
    assert.ok(levelOf(r.save.cards[uid].xp) >= 2);
});

test('a player has a name and a cloak from the start, and can choose both', () => {
    const save = newSave(5, NOW);
    const made = profileOf(save);
    assert.deepEqual(made, defaultProfile(5));
    assert.equal(save.profile, undefined, 'nothing is stored until the player chooses');
    assert.notDeepEqual(defaultProfile(6), made, 'another game, another made-up player');
    for (let seed = 1; seed < 500; seed++) {
        const p = defaultProfile(seed);
        assert.equal(cleanName(p.name), p.name, 'a made-up name is one a player could have chosen');
        assert.ok(T.profile.looks.includes(p.look));
    }
    let s = op(save, { type: 'setProfile', name: '  José   María ' }).save;
    assert.deepEqual(s.profile, { name: 'José María', look: made.look }, 'spaces are tidied, the cloak stays');
    s = op(s, { type: 'setProfile', look: 'gold' }).save;
    assert.deepEqual(profileOf(s), { name: 'José María', look: 'gold' });
    for (const bad of [{ name: 'x' }, { name: 'a'.repeat(T.profile.nameMax + 1) }, { name: '<b>hi</b>' }, { name: 7 }, { name: 'a'.repeat(5000) }, { look: 'pink' }, { look: 3 }]) {
        assert.throws(() => op(s, { type: 'setProfile', ...bad }), Error, JSON.stringify(bad).slice(0, 40));
    }
    // a save is checked when it is read: a broken profile is dropped, a good one kept as it is
    assert.equal(migrate({ ...s, profile: { name: '<script>', look: 'gold' } }).profile, undefined);
    assert.equal(migrate({ ...s, profile: 'Ana' }).profile, undefined);
    assert.deepEqual(migrate({ ...s, profile: { ...s.profile, admin: true } }).profile, { name: 'José María', look: 'gold' });
});

test('a save survives a round trip through text, and bad saves are refused with a reason', () => {
    let save = started();
    save = op(save, { type: 'startBattle', mode: 'trail' }).save;
    const text = JSON.stringify(save);
    assert.deepEqual(migrate(text), save);
    assert.deepEqual(migrate(save), save);
    assert.throws(() => migrate('not json'), /not readable/);
    assert.throws(() => migrate('{"hello":1}'), /not a DreamGravity save/);
    assert.throws(() => migrate({ ...save, v: SAVE_VERSION + 1 }), /newer version/);
    assert.throws(() => migrate({ ...save, coins: -5 }), /coin count/);
    assert.throws(() => migrate({ ...save, cards: { 'dragon#1': { id: 'dragon', n: 1, r: {}, xp: 0 } } }), /unknown card/);
    assert.throws(() => migrate({ ...save, v: 0 }), /everyone started again/);
    // a squad slot that points at a missing card is emptied instead of breaking the game
    const dangling = structuredClone(save);
    dangling.squad[0].c = 'ember_fox#999';
    assert.equal(migrate(dangling).squad[0].c, null);
});

test('packs of a kind the game no longer has become Starter Packs, one for one', () => {
    const old = newSave(1, NOW);
    old.packs = { starter: 1, basic: 2, fire: 1, air: 0, junk: 'x' };
    assert.deepEqual(migrate(JSON.stringify(old)).packs, { starter: 4 });
    assert.deepEqual(migrate(newSave(1, NOW)).packs, { starter: 1 }, 'a current save is left alone');
});

test('an older save is brought up to date one version at a time, when there is a step for it', () => {
    const current = started();
    // a made-up earlier version that kept coins under another name
    const before = SAVE_VERSION - 1;
    const old = { ...structuredClone(current), v: before, gold: 777 };
    delete old.coins;
    const migrations = { [before]: (s) => { const { gold, ...rest } = s; return { ...rest, coins: gold, v: before + 1 }; } };
    const upgraded = migrate(JSON.stringify(old), migrations);
    assert.equal(upgraded.v, SAVE_VERSION);
    assert.equal(upgraded.coins, 777);
    assert.deepEqual(upgraded.cards, current.cards);
    assert.throws(() => migrate(old, { [before]: (s) => s }), /broken/);
});

test('a version 3 save keeps its cards: their stat rolls become qualities', () => {
    const v3 = structuredClone(started());
    v3.v = 3;
    const base = CARDS.ember_fox.base;
    for (const card of Object.values(v3.cards)) { delete card.q; card.r = Object.fromEntries(Object.keys(CARDS[card.id].base).map((k) => [k, CARDS[card.id].stats[k][0]])); }
    v3.cards['ember_fox#77'] = { id: 'ember_fox', n: 77, r: { damage: Math.floor(base.damage * 1.3), health: Math.floor(base.health * 1.3) }, xp: 40, at: NOW };
    v3.cards['ember_fox#78'] = { id: 'ember_fox', n: 78, r: { damage: Math.floor(base.damage * 1.15), health: Math.floor(base.health * 1.15) }, xp: 0, at: NOW };
    const up = migrate(JSON.stringify(v3));
    assert.equal(up.v, SAVE_VERSION);
    const qs = (c) => Object.values(c.q);
    assert.ok(Object.values(up.cards).every((c) => qs(c).length === Object.keys(CARDS[c.id].base).length && qs(c).every((q) => Number.isInteger(q) && q >= 0 && q <= 99) && c.r === undefined));
    assert.ok(qs(up.cards['ember_fox#77']).every((q) => q >= 90), 'the best old rolls become a high quality');
    assert.ok(qs(up.cards['ember_fox#78']).every((q) => q > 35 && q < 65), 'middling rolls stay middling');
    assert.ok(Object.entries(up.cards).filter(([uid]) => !/#7[78]$/.test(uid)).every(([, c]) => qs(c).every((q) => q <= 10)), 'the worst rolls become a low one');
    assert.equal(up.cards['ember_fox#77'].xp, 40);
});

test('a version 4 save keeps its cards as they were: every stat takes the one quality the card had', () => {
    const now5 = started();
    // the same game as version 4 held it: one quality per card
    const v4 = structuredClone(now5);
    v4.v = 4;
    const one = { 'ember_fox#70': 0, 'ember_fox#71': 37, 'ember_fox#72': 100, 'torch#5': 64, 'oak_club#6': 99, 'tide_blessing#7': 12 };
    for (const [uid, q] of Object.entries(one)) v4.cards[uid] = { id: uid.split('#')[0], n: Number(uid.split('#')[1]), q, xp: 120, at: NOW };
    for (const card of Object.values(v4.cards)) if (typeof card.q !== 'number') card.q = 50;
    const before = Object.fromEntries(Object.entries(v4.cards).map(([uid, c]) => [uid, Object.fromEntries(Object.entries(CARDS[c.id].base).map(([key, b]) => [key, Math.floor(b * (100 + c.q * 0.3) / 100)]))]));
    const up = migrate(JSON.stringify(v4));
    assert.equal(up.v, SAVE_VERSION);
    assert.deepEqual(Object.keys(up.cards).sort(), Object.keys(v4.cards).sort());
    assert.deepEqual(up.cards['ember_fox#71'], { id: 'ember_fox', n: 71, q: { damage: 37, health: 37 }, xp: 120, at: NOW });
    assert.deepEqual([up.cards['torch#5'].q, up.cards['oak_club#6'].q, up.cards['tide_blessing#7'].q], [{ damage: 64 }, { damage: 99, health: 99 }, { power: 12 }]);
    for (const [uid, card] of Object.entries(up.cards)) assert.deepEqual(rolledStats(card), before[uid], `${uid} keeps its stats`);
    assert.deepEqual([isPerfect(up.cards['ember_fox#72']), isPerfect(up.cards['oak_club#6']), isPerfect(up.cards['ember_fox#70'])], [true, false, false], 'a perfect card stays perfect, and no other becomes one');
    assert.deepEqual([up.squad, up.coins, up.progress, up.index], [v4.squad, v4.coins, v4.progress, v4.index]);
    // bringing it up to date twice changes nothing more
    assert.deepEqual(migrate(up), up);
    // a version 4 card with no usable quality still stops the save, as before
    const broken = structuredClone(v4);
    broken.cards['ember_fox#71'].q = 'high';
    assert.throws(() => migrate(broken), /has no quality/);
});

test('a card\'s qualities are checked stat by stat, and a stat its design gained later takes the average of the others', () => {
    const save = started();
    const uid = Object.keys(save.cards)[0];
    for (const bad of [50, null, [50, 50], {}, { damage: 'x', health: 'y' }, { damage: -1, health: 101 }, { damage: 5.5, health: 200 }]) {
        const broken = structuredClone(save);
        broken.cards[uid].q = bad;
        assert.throws(() => validate(broken), /has no quality/, JSON.stringify(bad));
    }
    const part = give(save, 'oak_club', 900, { damage: 71 });
    assert.deepEqual(validate(part).cards['oak_club#900'].q, { damage: 71, health: 71 });
    const mixed = give(save, 'ember_fox', 901, { health: 20, damage: 80, luck: 99 });
    assert.deepEqual(validate(mixed).cards['ember_fox#901'].q, { damage: 80, health: 20 }, 'only the design\'s own stats are kept, in its order');
    assert.deepEqual(Object.keys(validate(mixed).cards['ember_fox#901'].q), ['damage', 'health']);
});

test('saves from before the shared card numbers are refused, and say why', () => {
    for (const v of [1, 2]) {
        assert.throws(() => migrate({ ...started(), v }), (e) => e.tooOld === true && /everyone started again/.test(e.message));
    }
});

test('card numbers can come from the shared count instead of the save\'s own counters', () => {
    let save = newSave(3, NOW);
    const designs = mintPlan(save, { type: 'openPack', pack: 'starter' });
    assert.equal(designs.length, packSize('starter'));
    const opened = op(save, { type: 'openPack', pack: 'starter', serials: [501, 77, 9000] });
    assert.deepEqual(opened.result.cards.map((c) => c.uid), [`${designs[0]}#501`, `${designs[1]}#77`, `${designs[2]}#9000`], 'the designs were known beforehand, and each got its number');
    assert.deepEqual(opened.save.serials, {}, 'the save\'s own counters stay out of it');
    assert.deepEqual(op(save, { type: 'openPack', pack: 'starter' }).result.cards.map((c) => c.uid), designs.map((id) => `${id}#1`), 'without given numbers the save counts for itself');
    assert.throws(() => op(save, { type: 'openPack', pack: 'starter', serials: [1, 2] }), /number is missing/);
    assert.throws(() => op(save, { type: 'openPack', pack: 'starter', serials: [1, 0, 3] }), /number is missing/);
    assert.deepEqual(mintPlan(save, { type: 'buyPack', pack: 'starter' }), []);
    // the same number of the same design twice is refused
    save = opened.save;
    save.packs.starter = 1;
    save.counters.pack = 0;
    assert.throws(() => op(save, { type: 'openPack', pack: 'starter', serials: [501, 77, 9000] }), /already in your collection/);
    // expeditions too
    save = give(started(), 'ember_fox', 9, { damage: 22, health: 75 });
    save = op(save, { type: 'startExpedition', tier: 'short', cards: ['ember_fox#9'] }).save;
    const later = { now: NOW + tierOf('short').ms, dateKey: ctx.dateKey };
    const [loot] = mintPlan(save, { type: 'claimExpedition', no: 0 });
    assert.equal(CARDS[loot].element, 'fire');
    assert.deepEqual(op(save, { type: 'claimExpedition', no: 0, serials: [4242] }, later).result.cards.map((c) => c.uid), [`${loot}#4242`]);
    assert.deepEqual(mintPlan(save, { type: 'claimExpedition', no: 5 }), []);
});

test('every card in the set can be put in a squad and fought with', () => {
    let save = newSave(9, NOW);
    let n = 0;
    for (const def of Object.values(CARDS)) {
        save = give(save, def.id, 1, 0);          // the worst copy there is
        n++;
    }
    assert.equal(Object.keys(save.cards).length, n);
    const creatures = Object.values(CARDS).filter((c) => c.kind === 'creature').map((c) => `${c.id}#1`);
    const equipment = Object.values(CARDS).filter((c) => c.kind === 'equipment').map((c) => `${c.id}#1`);
    const blessings = Object.values(CARDS).filter((c) => c.kind === 'blessing').map((c) => `${c.id}#1`);
    for (let i = 0; i < creatures.length; i++) {
        let s = save;
        for (let slot = 0; slot < 3; slot++) {
            s = op(s, { type: 'setSquad', slot, role: 'c', uid: creatures[(i + slot) % creatures.length] }).save;
            s = op(s, { type: 'setSquad', slot, role: 'e', uid: equipment[(i + slot) % 4] }).save;
            s = op(s, { type: 'setSquad', slot, role: 'b', uid: blessings[(i + slot) % 4] }).save;
        }
        s = op(s, { type: 'startBattle', mode: 'trail' }).save;
        const end = fight(s, autoAction);
        assert.ok(end.winner === 0 || end.winner === 1);
    }
});
