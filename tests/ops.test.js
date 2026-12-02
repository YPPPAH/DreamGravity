// Everything that changes a save: packs, squad, feeding, battles and their rewards, away coins, the Farm.
import test from 'node:test';
import assert from 'node:assert/strict';
import { T } from '../js/data/tuning.js';
import { CARDS } from '../js/data/cards.js';
import { levelOf, totalXpFor, valueOf } from '../js/game/cards.js';
import { newSave, migrate, validate, SAVE_VERSION } from '../js/game/save.js';
import { applyOp, squadUnits, squadUids, squadValue, squadLinks } from '../js/game/ops.js';
import { advanceClock, awayCoins, coinsPerHour } from '../js/game/idle.js';
import { replay } from '../js/game/battle.js';
import { autoAction, carefulAction } from '../js/game/ai.js';
import { farmXp, feedBonus } from '../js/game/stages.js';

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

/** Adds a card straight into a save, for tests. */
function give(save, id, n, r, xp = 0) {
    const s = structuredClone(save);
    s.cards[`${id}#${n}`] = { id, n, r, xp, at: NOW };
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
    assert.equal(opened.result.cards.length, 5);
    assert.ok(opened.result.cards.every((c) => c.isNew));
    assert.equal(Object.keys(save.cards).length, 5);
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
    assert.equal(squadUids(save).length, 5, 'three creatures, the equipment and the blessing');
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
    s = give(s, 'ember_fox', 1, { damage: 14, health: 43 });
    s = give(s, 'river_otter', 1, { damage: 12, health: 47 });
    s = give(s, 'coral_shield', 1, { health: 17 });
    s = give(s, 'torch', 1, { damage: 5 });
    s = op(s, { type: 'autoSquad' }).save;
    const slotOf = (uid) => s.squad.find((x) => x.c === uid);
    assert.equal(slotOf('ember_fox#1').e, 'torch#1');
    assert.equal(slotOf('river_otter#1').e, 'coral_shield#1');
    assert.equal(s.squad[2].c, null);
});

test('squadLinks says where each squad card sits and what shares its slot', () => {
    let save = started();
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
    save = give(save, 'ember_fox', 1, { damage: 12, health: 38 }, totalXpFor(6));
    save = give(save, 'ember_fox', 2, { damage: 16, health: 48 });
    save = give(save, 'torch', 1, { damage: 4 }, 30);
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
    assert.ok(save.battle.sides[1].some((u) => u.elder));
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
    assert.equal(coinsPerHour(0), 30);
    assert.ok(Math.abs(coinsPerHour(10) - (T.afk.base + T.afk.mul * Math.pow(10, T.afk.pow))) < 1e-9);
    assert.ok(coinsPerHour(30) > coinsPerHour(10) && coinsPerHour(60) < coinsPerHour(30) * 3, 'grows, but never doubles quickly');
    assert.equal(awayCoins(1 * H, 0), 30);
    assert.equal(awayCoins(8 * H, 0), 240);
    assert.equal(awayCoins(80 * H, 0), 240, 'capped at 8 hours');
});

test('away time pays coins once, and they wait in a summary until dismissed', () => {
    let save = started();
    const coins = save.coins;
    const hidden = op(save, { type: 'tick', wall: NOW + 3 * H, visible: false, farming: false });
    assert.equal(hidden.save.coins, coins);
    const back = op(save, { type: 'tick', wall: NOW + 3 * H, visible: true, farming: false });
    assert.equal(back.result.coins, 90);
    assert.equal(back.save.coins, coins + 90);
    assert.deepEqual(back.save.away, { ms: 3 * H, coins: 90 });
    const again = op(back.save, { type: 'tick', wall: NOW + 3 * H + 1000, visible: true, farming: false });
    assert.equal(again.save.coins, coins + 90);
    assert.equal(op(again.save, { type: 'dismissAway' }).save.away, null);
    // moving the clock back earns nothing, and forward-then-back has to be repaid by real time
    const cheat = op(back.save, { type: 'tick', wall: NOW + 1 * H, visible: true, farming: false });
    assert.equal(cheat.save.coins, coins + 90);
    assert.equal(cheat.save.clock.lastSeen, NOW + 3 * H);
    const later = op(cheat.save, { type: 'tick', wall: NOW + 4 * H, visible: true, farming: false });
    assert.equal(later.result.coins, 30);
});

test('the Farm: only on beaten stages, one Auto fight per 20 seconds on screen, XP for the squad', () => {
    let save = started();
    assert.throws(() => op(save, { type: 'farm', on: true, stage: 1 }), /already beaten/);
    save.progress.cleared = 3;
    for (const uid of squadUids(save)) save.cards[uid].xp = totalXpFor(8);
    assert.throws(() => op(save, { type: 'farm', on: true, stage: 4 }), /already beaten/);
    save = op(save, { type: 'farm', on: true, stage: 2 }).save;
    const xp0 = Object.fromEntries(squadUids(save).map((uid) => [uid, save.cards[uid].xp]));
    let wall = NOW;
    let fights = 0;
    for (let i = 0; i < 100; i++) {          // 100 seconds of one-second ticks
        wall += 1000;
        const r = op(save, { type: 'tick', wall, visible: true, farming: true });
        save = r.save;
        for (const f of r.result.fights) { fights++; assert.equal(f.won, true); assert.equal(f.xp, farmXp(2)); }
    }
    assert.equal(fights, 5);
    assert.equal(save.farm.wins, 5);
    for (const uid of squadUids(save)) assert.equal(save.cards[uid].xp, xp0[uid] + 5 * farmXp(2), uid);
    assert.equal(save.coins, T.start.coins, 'the Farm pays no coins');
    // no XP when the page is hidden, when not on the Farm screen, or after a long gap
    const hidden = op(save, { type: 'tick', wall: wall + 25000, visible: false, farming: true });
    assert.equal(hidden.result.fights.length, 0);
    const elsewhere = op(save, { type: 'tick', wall: wall + 5000, visible: true, farming: false });
    assert.equal(elsewhere.save.farm.creditMs, save.farm.creditMs);
    const slept = op(save, { type: 'tick', wall: wall + 2 * H, visible: true, farming: true });
    assert.equal(slept.result.fights.length, 0);
    assert.equal(slept.result.coins, awayCoins(2 * H, 3), 'a long gap is away time: coins, not XP');
    // a squad that loses earns nothing
    let weak = started();
    weak.progress.cleared = 40;
    weak = op(weak, { type: 'farm', on: true, stage: 40 }).save;
    weak.farm.creditMs = T.farm.battleMs;
    const lost = op(weak, { type: 'tick', wall: NOW + 1000, visible: true, farming: true });
    assert.deepEqual(lost.result.fights.map((f) => [f.won, f.xp]), [[false, 0]]);
    assert.equal(lost.save.farm.losses, 1);
    assert.equal(op(weak, { type: 'farm', on: false }).save.farm.on, false);
});

test('levels come from XP alone, so a card levels up the moment its XP crosses the line', () => {
    let save = started();
    save.progress.cleared = 1;
    const uid = save.squad[0].c;
    save.cards[uid].xp = 19;
    save = op(save, { type: 'farm', on: true, stage: 1 }).save;
    save.farm.creditMs = T.farm.battleMs - 1000;
    for (const u of squadUids(save)) if (u !== uid) save.cards[u].xp = totalXpFor(9);   // carry the fight
    save.cards[uid].xp = 19;
    const r = op(save, { type: 'tick', wall: NOW + 1000, visible: true, farming: true });
    assert.equal(r.result.fights[0].won, true);
    assert.ok(r.result.fights[0].levelUps.some((x) => x.uid === uid && x.level === 2));
    assert.equal(levelOf(r.save.cards[uid].xp), 2);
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
    assert.throws(() => migrate({ ...save, v: 0 }), /too old/);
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

test('an older save is brought up to date one version at a time', () => {
    const current = started();
    // a made-up version 0 that kept coins under another name
    const old = { ...structuredClone(current), v: 0, gold: 777 };
    delete old.coins;
    const migrations = { 0: (s) => { const { gold, ...rest } = s; return { ...rest, coins: gold, v: 1 }; } };
    const upgraded = migrate(JSON.stringify(old), migrations);
    assert.equal(upgraded.v, SAVE_VERSION);
    assert.equal(upgraded.coins, 777);
    assert.deepEqual(upgraded.cards, current.cards);
    assert.throws(() => migrate(old, { 0: (s) => s }), /broken/);
});

test('every card in the set can be put in a squad and fought with', () => {
    let save = newSave(9, NOW);
    let n = 0;
    for (const def of Object.values(CARDS)) {
        const r = Object.fromEntries(Object.entries(def.stats).map(([k, [lo]]) => [k, lo]));
        save = give(save, def.id, 1, r);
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
