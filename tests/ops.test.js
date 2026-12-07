// Everything that changes a save: packs, squad, feeding, battles and their rewards, away coins, the Farm.
import test from 'node:test';
import assert from 'node:assert/strict';
import { T } from '../js/data/tuning.js';
import { CARDS } from '../js/data/cards.js';
import { levelOf, levelInfo, cardLevel, totalXpFor, valueOf, statsOf, rolledStats, unitOf, maxLevelOf, xpCapOf, isMaxLevel, gainXp, evenQuality, isPerfect, topLevel, isCatchingUp, catchUpXp, gainFarmXp, feedXpOf } from '../js/game/cards.js';
import { newSave, migrate, validate, SAVE_VERSION } from '../js/game/save.js';
import { applyOp, squadUnits, squadUids, squadValue, squadLinks, farmPending, mintPlan, teamsOf, teamUids, teamsWith, recipeState } from '../js/game/ops.js';

const empty = () => [0, 1, 2].map(() => ({ c: null, e: null, b: null }));
import { advanceClock, coinsPerHour } from '../js/game/idle.js';
import { packSize } from '../js/game/packs.js';
import { tierOf } from '../js/game/expeditions.js';
import { replay } from '../js/game/battle.js';
import { autoAction, carefulAction } from '../js/game/ai.js';
import { farmXp, feedBonus, dailyBonus } from '../js/game/stages.js';
import { playerXpFor, playerXpForNext, playerLevel, playerLevelInfo, winXp, unlockLevel, isOpen, gainPlayerXp, earlierXp, catchUpTop } from '../js/game/player.js';
import { adventDay, adventPack, adventWaiting, adventOdds, adventGot, adventPackBefore } from '../js/game/advent.js';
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

test('the Beginner Pack: 200 coins, three creatures that are never Common, and now and then a material on top', () => {
    let save = newSave(1, NOW);
    assert.throws(() => op(save, { type: 'buyPack', pack: 'beginner' }), /The Beginner Pack opens at level \d+/, 'a new player\'s level has not opened it');
    assert.throws(() => op({ ...save, coins: 5000 }, { type: 'buyPack', pack: 'advanced' }), /The Advanced Pack opens at level \d+/, 'nor the better one, whatever the coins');
    assert.doesNotThrow(() => op(save, { type: 'buyPack', pack: 'starter' }), 'the first pack is for sale from the start');
    save.player.xp = playerXpFor(unlockLevel('beginner'));
    assert.throws(() => op(save, { type: 'buyPack', pack: 'beginner' }), /50 more coins/, 'at its level, it still has to be paid for');
    assert.throws(() => op({ ...save, coins: 5000 }, { type: 'buyPack', pack: 'advanced' }), /opens at level/);
    assert.equal(op({ ...save, coins: 5000, player: { xp: playerXpFor(unlockLevel('advanced')) } }, { type: 'buyPack', pack: 'advanced' }).save.packs.advanced, 1);
    assert.throws(() => op(save, { type: 'openPack', pack: 'beginner' }), /no pack of that kind/);
    save.coins = 450;
    save = op(save, { type: 'buyPack', pack: 'beginner' }).save;
    save = op(save, { type: 'buyPack', pack: 'beginner' }).save;
    assert.deepEqual([save.coins, save.packs], [50, { starter: 1, beginner: 2 }]);
    const opened = op(save, { type: 'openPack', pack: 'beginner' });
    assert.equal(opened.save.packs.beginner, 1);
    const design = (s0, c) => CARDS[s0.cards[c.uid].id];
    assert.ok(opened.result.cards.slice(0, 3).every((c) => design(opened.save, c).kind === 'creature' && ['basic', 'uncommon', 'rare'].includes(design(opened.save, c).rarity)));
    // over many packs: every one gives its three creatures; a few give a fourth card, a material the player keeps
    let extras = 0;
    for (let seed = 1; seed <= 400; seed++) {
        let s = newSave(seed, NOW);
        s.packs.beginner = 1;
        const r = op(s, { type: 'openPack', pack: 'beginner' });
        s = r.save;
        assert.deepEqual(mintPlan(newSaveWith(seed), { type: 'openPack', pack: 'beginner' }), r.result.cards.map((c) => s.cards[c.uid].id), 'the server asks for a number for every card, the extra one too');
        assert.ok(r.result.cards.length === 3 || r.result.cards.length === 4);
        if (r.result.cards.length < 4) continue;
        extras++;
        const extra = s.cards[r.result.cards[3].uid];
        assert.deepEqual([CARDS[extra.id].kind, CARDS[extra.id].rarity, extra.q, extra.xp], ['material', 'junk', {}, 0]);
        assert.equal(s.index[extra.id].n, 1, 'it is in the index like any other card');
        assert.doesNotThrow(() => validate(structuredClone(s)));
        assert.deepEqual(migrate(JSON.stringify(s)).cards, s.cards, 'and survives being saved and read again');
        // a material is no fighter and no food: it stays out of the squad, and Auto squad never picks it
        const s2 = op(s, { type: 'autoSquad' }).save;
        assert.ok(!squadUids(s2).includes(r.result.cards[3].uid));
        for (const role of ['c', 'e', 'b']) assert.throws(() => op(s, { type: 'setSquad', slot: 0, role, uid: r.result.cards[3].uid }), /That slot takes/);
        const eater = r.result.cards[0].uid;
        assert.throws(() => op(s, { type: 'feed', target: eater, fodder: [r.result.cards[3].uid] }), /kept for crafting/);
        assert.throws(() => op(s, { type: 'feed', target: r.result.cards[3].uid, fodder: [eater] }), /no levels/);
        assert.throws(() => op(s, { type: 'startExpedition', tier: 'short', cards: [r.result.cards[3].uid] }), /Only creatures/);
    }
    assert.ok(extras >= 4 && extras <= 40, `a material came in ${extras} of 400 packs (the pack says ${T.packs.beginner.extra.pct}%)`);
    function newSaveWith(seed) { const s = newSave(seed, NOW); s.packs.beginner = 1; return s; }
});

test('catching up: a card below the highest level the player has gains Farm XP several times as fast, up to that level', () => {
    const pct = T.catchUp.xpPct;
    assert.ok(pct >= 200 && pct <= 600, 'clearly faster, not instant');
    const card = (id, level, more = 0) => ({ id, n: 1, q: evenQuality(id, 50), xp: totalXpFor(level) + more, at: NOW });
    // ---- the rule by itself
    assert.equal(topLevel({ a: card('ember_fox', 3), b: card('pike', 9), c: card('pike', 1), d: card('torch', 12) }), 9, 'an equipment has no level to count');
    assert.equal(topLevel({}), 1);
    const low = card('ember_fox', 2);
    assert.equal(isCatchingUp(low, 9), true);
    assert.equal(isCatchingUp(card('ember_fox', 9), 9), false, 'level with it: nothing to catch up');
    assert.equal(isCatchingUp(card('ember_fox', 12), 9), false);
    assert.equal(isCatchingUp(card('ember_fox', T.level.max.common), 30), false, 'a card at its own limit cannot go further');
    assert.equal(isCatchingUp({ id: 'pebble', n: 1, q: {}, xp: 0, at: NOW }, 30), false, 'a material has no levels');
    assert.equal(catchUpXp(low, 10, 9), Math.floor(10 * pct / 100), 'far below: every point counts several times');
    assert.equal(catchUpXp(card('ember_fox', 9), 10, 9), 10, 'level with it: as it is');
    assert.equal(catchUpXp(card('ember_fox', 12), 10, 9), 10);
    assert.equal(catchUpXp(low, 0, 9), 0);
    // crossing the line: fast up to it, plain after it
    const short = 40;
    const near = card('ember_fox', 9, -short);
    assert.equal(catchUpXp(near, 100, 9), short + 100 - Math.ceil(short * 100 / pct));
    assert.equal(catchUpXp(near, Math.ceil(short * 100 / pct), 9), short, 'exactly enough to get level');
    // a Common chasing a level it can never reach is fast up to its own limit, and gainXp stops it there
    const capped = card('ember_fox', T.level.max.common, -30);
    assert.ok(catchUpXp(capped, 1000, 30) >= 1000);
    for (const c of [low, near, capped, card('sun_lion', 5)]) {
        let before = 0;
        for (let xp = 0; xp <= 600; xp += 7) {
            const got = catchUpXp(c, xp, 9);
            assert.ok(got >= xp && got <= Math.floor(xp * pct / 100) && got >= before, `never less than the XP itself, never more than ${pct}%, never less for more (${xp} -> ${got})`);
            before = got;
        }
    }
    // ---- on the Farm: one of the squad is far ahead, the others chase it
    let save = started();
    save.progress.cleared = 3;
    save.player.xp = playerXpFor(unlockLevel('catchUp'));      // (the player's level has opened catching up)
    const [lead, ...rest] = squadUids(save);
    save.cards[lead].xp = totalXpFor(8);
    save = op(save, { type: 'farm', on: true, stage: 2 }).save;
    const start = Object.fromEntries(squadUids(save).map((uid) => [uid, save.cards[uid].xp]));
    let wall = NOW;
    let wins = 0;
    for (let i = 0; i < 60 && wins < 3; i++) {
        wall += 1000;
        const r = op(save, { type: 'tick', wall, visible: true });
        save = r.save;
        wins += r.result.fights.filter((f) => f.won).length;
    }
    assert.ok(wins >= 1, 'the squad won on the Farm');
    assert.equal(save.cards[lead].xp, start[lead] + wins * farmXp(2), 'the card that is ahead gains what a win gives');
    for (const uid of rest) assert.equal(save.cards[uid].xp, start[uid] + wins * Math.floor(farmXp(2) * pct / 100), `${uid} gains ${pct}% of it`);
    // a long absence, settled in one go: the others end up level with the leader was, and no further ahead of it
    const back = op(save, { type: 'tick', wall: wall + 6 * H, visible: true }).save;
    for (const uid of rest) {
        assert.ok(levelOf(back.cards[uid].xp) >= Math.min(8, maxLevelOf(back.cards[uid])), `${uid} caught up to level 8`);
        assert.ok(back.cards[uid].xp <= back.cards[lead].xp, 'catching up never overtakes');
    }
    // a card that is not in the squad gains nothing, however far behind it is
    let spare = give(save, 'pike', 9, 50, 0);
    spare = op(spare, { type: 'tick', wall: wall + 2 * H, visible: true }).save;
    assert.equal(spare.cards['pike#9'].xp, 0);
});

test('what catching up gives stays with the card: feeding passes on only the XP the wins themselves gave', () => {
    const pct = T.catchUp.xpPct;
    const card = (id, n, xp = 0) => ({ id, n, q: evenQuality(id, 50), xp, at: NOW });
    // ---- the rule by itself
    const low = card('ember_fox', 1);
    assert.equal(gainFarmXp(low, 10, 9), Math.floor(10 * pct / 100));
    assert.deepEqual([low.xp, low.cx, feedXpOf(low)], [10 * pct / 100, 10 * pct / 100 - 10, 10], 'of 40 XP, 10 came from the win and 30 from catching up');
    gainFarmXp(low, 5, 9);
    assert.deepEqual([low.xp, feedXpOf(low)], [15 * pct / 100, 15], 'and it adds up over the wins');
    const level = card('ember_fox', 2, totalXpFor(9));
    assert.equal(gainFarmXp(level, 10, 9), 10);
    assert.deepEqual([level.cx, feedXpOf(level)], [undefined, totalXpFor(9) + 10], 'a card that is not catching up passes on all it has');
    // crossing the line, and stopping at the card's limit: never more counted than was taken
    const near = card('ember_fox', 3, totalXpFor(9) - 40);
    const took = gainFarmXp(near, 100, 9);
    assert.deepEqual([took, near.cx, feedXpOf(near)], [catchUpXp(card('ember_fox', 3, totalXpFor(9) - 40), 100, 9), took - 100, totalXpFor(9) - 40 + 100]);
    const full = card('ember_fox', 4, xpCapOf(card('ember_fox', 4)) - 6);
    assert.equal(gainFarmXp(full, 100, 30), 6);
    assert.equal(full.cx, undefined, 'it took less than the wins gave: nothing came from catching up');
    assert.equal(gainFarmXp(card('pebble', 1), 50, 9), 0, 'a material gains nothing');
    // ---- in the game: a new card farms beside a strong one, catches up, and is then fed to another
    let save = started();
    save.progress.cleared = 3;
    save.player.xp = playerXpFor(unlockLevel('catchUp'));      // (the player's level has opened catching up)
    const [lead, pupil] = squadUids(save);
    save.cards[lead].xp = totalXpFor(8);
    save = op(save, { type: 'farm', on: true, stage: 2 }).save;
    const before = save.cards[pupil].xp;
    let wall = NOW;
    let wins = 0;
    for (let i = 0; i < 90 && wins < 4; i++) {
        wall += 1000;
        const r = op(save, { type: 'tick', wall, visible: true });
        save = r.save;
        wins += r.result.fights.filter((f) => f.won).length;
    }
    assert.ok(wins >= 1);
    const earned = wins * farmXp(2);
    assert.deepEqual([save.cards[pupil].xp - before, save.cards[pupil].cx, save.cards[lead].cx], [wins * Math.floor(farmXp(2) * pct / 100), wins * (Math.floor(farmXp(2) * pct / 100) - farmXp(2)), undefined]);
    assert.doesNotThrow(() => validate(structuredClone(save)));
    assert.deepEqual(migrate(JSON.stringify(save)).cards, save.cards, 'the count is kept when the game is saved and read again');
    // the pupil leaves the squad and is fed to a card that has nothing: that card gets what the wins gave, not four times it
    save = give(save, 'pike', 9, 50, 0);
    save = give(save, 'pike', 10, 50, 0);
    const slot = save.squad.findIndex((s) => s.c === pupil);
    save = op(save, { type: 'setSquad', slot, role: 'c', uid: 'pike#9' }).save;
    const fed = op(save, { type: 'feed', target: 'pike#10', fodder: [pupil] });
    assert.equal(fed.result.gain, before + earned + feedBonus(save.progress.cleared));
    assert.equal(fed.save.cards['pike#10'].cx, undefined, 'and XP that was fed is plain XP');
    // so feeding cannot turn catching up into XP for the strongest card
    const boost = op(save, { type: 'feed', target: lead, fodder: [pupil] });
    assert.equal(boost.result.gain, before + earned + feedBonus(save.progress.cleared));
    // ---- a save that claims more than can be: the count is cut down to what the card has, or dropped
    const forged = structuredClone(save);
    forged.cards[pupil].cx = 10 ** 9;
    forged.cards[lead].cx = -5;
    forged.cards['pike#9'].cx = 2.5;
    forged.cards['pike#10'].cx = 'all';
    const read = validate(forged);
    assert.deepEqual([read.cards[pupil].cx, read.cards[lead].cx, read.cards['pike#9'].cx, read.cards['pike#10'].cx], [read.cards[pupil].xp, undefined, undefined, undefined]);
    assert.equal(feedXpOf(read.cards[pupil]), 0);
});

test('a version 5 save comes over as it is: the new cards and the second pack are all that changed', () => {
    const now6 = started();
    const v5 = { ...structuredClone(now6), v: 5 };
    const up = migrate(JSON.stringify(v5));
    // (a save from before version 15 gets the places it shows were used as opened)
    assert.deepEqual(up, { ...now6, seen: ['chest', 'shop'] });
    // a Rare card that was at the old limit of level 30 may now go on to 35
    const lion = { id: 'sun_lion', n: 1, q: evenQuality('sun_lion', 50), xp: totalXpFor(30), at: NOW };
    assert.deepEqual([maxLevelOf(lion), isMaxLevel(lion)], [35, false]);
    const old = structuredClone(v5);
    old.cards['sun_lion#1'] = { ...lion, xp: totalXpFor(30) / 5 };      // (XP was counted in fifths of today's then)
    assert.equal(migrate(JSON.stringify(old)).cards['sun_lion#1'].xp, totalXpFor(30), 'and keeps what it had');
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
    assert.deepEqual(done.result, { won: true, mode: 'trail', stage: 1, firstClear: true, pack: 'starter', count: T.rewards.stage, player: { xp: winXp.newStage(1), before: 1, level: 1, opened: [] } });
    assert.equal(done.save.progress.cleared, 1);
    assert.equal(done.save.packs.starter, T.rewards.stage);
    assert.equal(done.save.battle, null);
    // the same stage again: a win, but nothing new
    let again = op(done.save, { type: 'startBattle', mode: 'trail', stage: 1 }).save;
    const replayed = op(fight(again).save, { type: 'finishBattle' });
    assert.equal(replayed.result.won, true);
    assert.equal(replayed.result.player.xp, winXp.hand(1), 'won again by hand: some XP for the player, far less than the first time');
    assert.equal(replayed.save.player.xp, winXp.newStage(1) + winXp.hand(1));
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

test('about every second Daily Hunt win gives a Mutated Pack in place of the Starter Pack, and its card is a variation', () => {
    assert.deepEqual(T.rewards.dailyBonus, { pack: 'mutated', pct: 50 });
    const days = Array.from({ length: 400 }, (_, i) => `day-${i}`);
    const lucky = days.filter((day) => dailyBonus(5, day)).length;
    assert.ok(lucky > 160 && lucky < 240, `about half the days (${lucky} of 400)`);
    assert.deepEqual(dailyBonus(5, 'day-3'), dailyBonus(5, 'day-3'), 'the same day gives the same answer');
    const base = started();
    for (const uid of squadUids(base)) base.cards[uid].xp = totalXpFor(10);
    const hunt = (day) => {
        const c = { now: NOW, dateKey: day };
        let save = op(base, { type: 'startBattle', mode: 'daily' }, c).save;
        for (;;) {
            const r = replay({ ...save.battle, enemy: autoAction });
            if (r.state.winner != null) break;
            save = op(save, { type: 'battleAction', action: carefulAction(r.state) }, c).save;
        }
        return op(save, { type: 'finishBattle' }, c);
    };
    const yes = hunt(days.find((day) => dailyBonus(base.seed, day)));
    assert.deepEqual([yes.result.won, yes.result.pack, yes.result.count, yes.save.packs.mutated, yes.save.packs.starter], [true, 'mutated', 1, 1, 0]);
    const no = hunt(days.find((day) => !dailyBonus(base.seed, day)));
    assert.deepEqual([no.result.won, no.result.pack, no.save.packs.mutated || 0, no.save.packs.starter], [true, 'starter', 0, T.rewards.daily]);
    // the pack opens like any other, and what comes out is golden or rainbow
    const opened = op(yes.save, { type: 'openPack', pack: 'mutated' });
    assert.equal(opened.result.cards.length, 3);
    assert.ok(opened.result.cards.every((c) => ['gold', 'rainbow'].includes(opened.save.cards[c.uid].m)));
    // each is the first of its own count, whatever number the plain cards of its design have reached
    for (const { uid } of opened.result.cards) {
        const card = opened.save.cards[uid];
        assert.deepEqual([uid, card.n, opened.save.serials[`${card.id}__${card.m}`]], [`${card.id}__${card.m}#1`, 1, 1]);
        assert.equal(opened.save.serials[card.id], yes.save.serials[card.id], 'the plain count is not touched');
    }
    assert.equal(opened.save.packs.mutated, 0);
    assert.throws(() => op(yes.save, { type: 'buyPack', pack: 'mutated' }), /not for sale/);
    // a save keeps the variation, and drops one it does not know or that sits on a material
    const kept = validate(structuredClone(opened.save));
    assert.equal(kept.cards[opened.result.cards[0].uid].m, opened.save.cards[opened.result.cards[0].uid].m);
    const odd = give(give(opened.save, 'ember_fox', 900), 'pebble', 901);
    odd.cards['ember_fox#900'].m = 'shiny';
    odd.cards['pebble#901'].m = 'gold';
    const cleaned = validate(odd);
    assert.deepEqual(['m' in cleaned.cards['ember_fox#900'], 'm' in cleaned.cards['pebble#901']], [false, false]);
    // a golden card under a plain card's key is not let through
    const wrong = give(opened.save, 'ember_fox', 902);
    wrong.cards['ember_fox#902'].m = 'gold';
    assert.throws(() => validate(wrong), /mislabelled/);
});

test('a version 6 save: its golden and rainbow cards go under keys of their own, and what names them follows', () => {
    const now7 = started();
    const [first] = now7.squad;
    const fox = now7.cards[first.c];
    // as version 6 held it: variations under the plain key, numbered in the plain count
    const v6 = { ...structuredClone(now7), v: 6 };
    v6.cards[first.c].m = 'gold';
    v6.cards['ember_fox#40'] = { id: 'ember_fox', n: 40, q: evenQuality('ember_fox', 50), xp: 0, at: NOW, m: 'rainbow' };
    v6.cards['ember_fox#41'] = { id: 'ember_fox', n: 41, q: evenQuality('ember_fox', 50), xp: 0, at: NOW, m: 'rainbow' };
    v6.cards['ember_fox#42'] = { id: 'ember_fox', n: 42, q: evenQuality('ember_fox', 50), xp: 0, at: NOW };
    v6.cards['pebble#7'] = { id: 'pebble', n: 7, q: {}, xp: 0, at: NOW, m: 'gold' };             // not a variation: a material has none
    v6.expeditions = [{ no: 0, tier: T.expedition.tiers[0].id, start: NOW, cards: ['ember_fox#40'] }];
    const up = migrate(JSON.stringify(v6));
    const golden = `${fox.id}__gold#${fox.n}`;
    assert.equal(up.v, SAVE_VERSION);
    assert.deepEqual(up.cards[golden], { ...fox, m: 'gold' });
    assert.equal(up.squad[0].c, golden, 'the squad follows');
    assert.deepEqual(up.expeditions[0].cards, ['ember_fox__rainbow#40'], 'and so does an expedition');
    assert.deepEqual([first.c in up.cards, 'ember_fox#40' in up.cards, 'ember_fox#42' in up.cards, up.cards['pebble#7']], [false, false, true, { id: 'pebble', n: 7, q: {}, xp: 0, at: NOW }]);
    assert.equal(Object.keys(up.cards).length, Object.keys(v6.cards).length, 'no card is lost');
    // played by itself (no shared count), the next rainbow fox takes the number after the highest there is
    assert.deepEqual([up.serials.ember_fox__rainbow, up.serials[`${fox.id}__gold`], up.serials[fox.id]], [41, fox.n, now7.serials[fox.id]]);
    assert.deepEqual(migrate(up), up, 'a second time changes nothing');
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
    assert.deepEqual(back.save.away, { ms: 3 * H, fights: fought, wins, xp: fought * farmXp(2), pxp: fought * winXp.farm(2), coins: back.result.coins });
    assert.equal(back.save.player.xp, save.player.xp + fought * winXp.farm(2), 'every Farm win gives the player a little XP too');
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
    assert.equal(up.cards['ember_fox#77'].xp, 200, 'XP is counted five times finer now');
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
    assert.deepEqual(up.cards['ember_fox#71'], { id: 'ember_fox', n: 71, q: { damage: 37, health: 37 }, xp: 600, at: NOW });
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

test('the advent calendar: a door for each day up to today, a pack behind it by the calendar\'s chances, missed days included', () => {
    assert.deepEqual(Object.keys(T.advent.packs), Object.keys(T.packs).filter((id) => T.packs[id].holds.creature), 'every pack of creatures can be in a present');
    assert.equal(Object.values(T.advent.packs).reduce((a, b) => a + b, 0), 100, 'the chances are parts of a hundred');
    assert.deepEqual(adventOdds(), Object.entries(T.advent.packs));
    assert.deepEqual(adventDay('2026-12-04'), { year: 2026, day: 4 });
    assert.deepEqual([adventDay('2026-12-25'), adventDay('2026-11-30'), adventDay(undefined)], [null, null, null]);
    const base = started();
    const on = (day) => ({ now: NOW, dateKey: day });
    assert.deepEqual(adventWaiting(base, '2026-12-04'), [1, 2, 3, 4], 'the days before today can be opened too');
    const a = op(base, { type: 'openAdvent' }, on('2026-12-04'));                 // no day named: today's
    assert.deepEqual(a.result, { pack: adventPack(base.seed, '2026-12-04'), day: 4 });
    assert.equal(a.save.packs[a.result.pack], (base.packs[a.result.pack] || 0) + 1);
    assert.deepEqual(a.save.advent, { year: 2026, days: [4], got: { 4: a.result.pack } }, 'the save keeps what the door gave');
    assert.throws(() => op(a.save, { type: 'openAdvent' }, on('2026-12-04')), /have opened/);
    // a missed day: its own pack, whenever it is opened
    const b = op(a.save, { type: 'openAdvent', day: 2 }, on('2026-12-06'));
    assert.deepEqual([b.result, b.save.advent], [{ pack: adventPack(base.seed, '2026-12-02'), day: 2 }, { year: 2026, days: [2, 4], got: { 2: b.result.pack, 4: a.result.pack } }]);
    assert.deepEqual([adventGot(b.save, 2026, 2), adventGot(b.save, 2026, 3), adventGot(b.save, 2027, 2)], [b.result.pack, null, null]);
    assert.deepEqual(adventWaiting(b.save, '2026-12-06'), [1, 3, 5, 6]);
    assert.throws(() => op(b.save, { type: 'openAdvent', day: 2 }, on('2026-12-06')), /have opened/);
    assert.throws(() => op(b.save, { type: 'openAdvent', day: 7 }, on('2026-12-06')), /not be opened yet|cannot be opened yet/);
    for (const day of [0, 25, 2.5, '3']) assert.throws(() => op(b.save, { type: 'openAdvent', day }, on('2026-12-06')), /no such door/);
    let all = b.save;
    for (const day of adventWaiting(b.save, '2026-12-24')) all = op(all, { type: 'openAdvent', day }, on('2026-12-24')).save;
    assert.deepEqual([all.advent.days.length, adventWaiting(all, '2026-12-24')], [24, []]);
    assert.throws(() => op(b.save, { type: 'openAdvent' }, on('2026-12-25')), /not open/);
    const next = op(b.save, { type: 'openAdvent' }, on('2027-12-01'));
    assert.deepEqual(next.save.advent, { year: 2027, days: [1], got: { 1: next.result.pack } }, 'a new year, a new calendar');
    // each pack as often as the calendar says
    const seen = {};
    for (let seed = 0; seed < 6000; seed++) { const p = adventPack(seed, '2026-12-04'); seen[p] = (seen[p] || 0) + 1; }
    assert.deepEqual(Object.keys(seen).sort(), Object.keys(T.advent.packs).sort());
    for (const [id, pct] of adventOdds()) assert.ok(Math.abs(seen[id] / 60 - pct) < 2, `${id}: ${(seen[id] / 60).toFixed(1)}% of presents, the calendar says ${pct}%`);
    // out of season there is no calendar
    const winter = T.seasons.winter;
    T.seasons.winter = { from: [1, 1], to: [1, 2] };
    try { assert.throws(() => op(base, { type: 'openAdvent' }, on('2026-12-04')), /not open/); } finally { T.seasons.winter = winter; }
    // a save from before the calendar gets an empty one, and a broken one is cleaned
    const old = structuredClone(base); delete old.advent;
    assert.deepEqual(validate(old).advent, { year: null, days: [], got: {} });
    const odd = structuredClone(base); odd.advent = { year: 2026, days: [4, 4, 'x', 99, 7], got: { 4: 'beginner', 5: 'starter', 7: 'nope' } };
    assert.deepEqual(validate(odd).advent, { year: 2026, days: [4, 7], got: { 4: 'beginner' } }, 'only a door that is open keeps a pack, and only one the game has');
});

test('a version 11 save: each opened door of the advent calendar keeps the pack it gave then', () => {
    const v11 = { ...structuredClone(started()), v: 11, advent: { year: 2026, days: [1, 3, 4] } };
    const up = migrate(JSON.stringify(v11));
    assert.equal(up.v, SAVE_VERSION);
    assert.deepEqual(up.advent.days, [1, 3, 4]);
    for (const day of [1, 3, 4]) assert.equal(adventGot(up, 2026, day), adventPackBefore(v11.seed, `2026-12-0${day}`), `day ${day}: what the door gave before the chances changed`);
    assert.ok(Object.values(up.advent.got).every((id) => ['starter', 'beginner', 'mutated', 'mutated_beginner'].includes(id)));
    assert.deepEqual(migrate(JSON.stringify(up)).advent, up.advent, 'and only once');
    const none = migrate(JSON.stringify({ ...structuredClone(started()), v: 11, advent: { year: null, days: [] } }));
    assert.deepEqual(none.advent, { year: null, days: [], got: {} });
});

test('teams: five squads are kept, one is in use, and a card may be in several', () => {
    assert.equal(T.teams.count, 5);
    const fresh = newSave(1, NOW);
    assert.deepEqual([fresh.team, fresh.teams], [0, [null, null, null, null, null]]);
    let s = give(give(give(started(), 'pike', 9), 'torch', 3), 'gale_hawk', 4);
    const first = structuredClone(s.squad);
    assert.deepEqual(teamsOf(s), [first, empty(), empty(), empty(), empty()]);
    // the second team is built from nothing; the first is put away as it was
    s = op(s, { type: 'setTeam', team: 1 }).save;
    assert.deepEqual([s.team, s.squad, s.teams], [1, empty(), [first, null, null, null, null]]);
    assert.deepEqual(squadUnits(s), [null, null, null]);
    s = op(s, { type: 'setSquad', slot: 0, role: 'c', uid: 'pike#9' }).save;
    s = op(s, { type: 'setSquad', slot: 0, role: 'e', uid: 'torch#3' }).save;
    s = op(s, { type: 'setSquad', slot: 1, role: 'c', uid: first[0].c }).save;         // a creature of the first team, too
    const second = structuredClone(s.squad);
    assert.deepEqual(s.teams[0], first, 'putting a card into one team takes it out of no other');
    assert.deepEqual(teamsWith(s, first[0].c), [0, 1]);
    assert.deepEqual(teamsWith(s, 'pike#9'), [1]);
    assert.deepEqual(teamsWith(s, 'gale_hawk#4'), []);
    assert.deepEqual(teamUids(s).sort(), [...new Set([...first, ...second].flatMap((slot) => [slot.c, slot.e, slot.b]).filter(Boolean))].sort());
    // back and forth: each team is as it was left
    s = op(s, { type: 'setTeam', team: 0 }).save;
    assert.deepEqual([s.team, s.squad, s.teams[1], s.teams[0]], [0, first, second, null]);
    assert.deepEqual(op(s, { type: 'setTeam', team: 0 }).save, s, 'the team in use, chosen again: nothing changes');
    s = op(s, { type: 'setTeam', team: 4 }).save;
    assert.deepEqual([s.team, s.squad, s.teams], [4, empty(), [first, second, null, null, null]]);
    s = op(s, { type: 'setTeam', team: 1 }).save;
    assert.deepEqual([s.team, s.squad, s.teams], [1, second, [first, null, null, null, null]], 'an empty team that is left takes no room');
    for (const team of [-1, 5, 1.5, '2', null, undefined]) assert.throws(() => op(s, { type: 'setTeam', team }), /no such team/);
    // the battle is fought by the team in use
    const fighting = op(s, { type: 'startBattle', mode: 'trail' }).save;
    assert.deepEqual(fighting.battle.sides[0].map((u) => u && u.cardId), ['pike', CARDS[s.cards[first[0].c].id].id, null]);
    assert.throws(() => op(fighting, { type: 'setTeam', team: 0 }), /Finish the battle/);
    // a card in a team that is not in use is not fed away, and one in no team is
    assert.throws(() => op(s, { type: 'feed', target: 'pike#9', fodder: [first[1].c] }), /one of your teams/);
    assert.throws(() => op(s, { type: 'feed', target: 'gale_hawk#4', fodder: ['pike#9'] }), /in your squad/);
    assert.ok(!('gale_hawk#4' in op(s, { type: 'feed', target: 'pike#9', fodder: ['gale_hawk#4'] }).save.cards));
    // a creature of a team that is not in use may go on an expedition; its team waits for it
    const out = op(s, { type: 'startExpedition', tier: T.expedition.tiers[0].id, cards: [first[1].c] }).save;
    assert.throws(() => op(out, { type: 'setTeam', team: 0 }), new RegExp(`${CARDS[s.cards[first[1].c].id].name} of that team is out on an expedition`));
    assert.equal(op(out, { type: 'setTeam', team: 2 }).save.team, 2);
});

test('teams in a save: one from before them gets empty ones, and a broken list is repaired', () => {
    const now8 = started();
    const v7 = { ...structuredClone(now8), v: 7 };
    delete v7.team;
    delete v7.teams;
    assert.deepEqual(migrate(JSON.stringify(v7)), { ...now8, seen: ['chest', 'shop'] }, 'the squad becomes the first team');
    const [a, b, c] = now8.squad.map((slot) => slot.c);
    const odd = structuredClone(now8);
    odd.team = 2;
    odd.teams = [
        [{ c: a, e: null, b: null }, { c: a, e: b, b: 'nobody#1' }, { c: c, e: null, b: null }],     // one card twice, a creature as equipment, a card that is not there
        'junk',
        [{ c: b, e: null, b: null }, { c: null, e: null, b: null }, { c: null, e: null, b: null }],  // the place of the team in use
        [{ c: null, e: null, b: null }, { c: null, e: null, b: null }, { c: null, e: null, b: null }],
        [{ c: c }],
        [{ c: a, e: null, b: null }, { c: null, e: null, b: null }, { c: null, e: null, b: null }],  // a sixth
    ];
    const fixed = validate(odd);
    assert.deepEqual(fixed.teams, [
        [{ c: a, e: null, b: null }, { c: null, e: null, b: null }, { c: c, e: null, b: null }],
        null, null, null,
        [{ c: c, e: null, b: null }, { c: null, e: null, b: null }, { c: null, e: null, b: null }],
    ]);
    assert.deepEqual([fixed.team, fixed.squad], [2, now8.squad]);
    assert.deepEqual(validate(structuredClone(fixed)), fixed);
    for (const team of [-1, 5, 'x', 1.5]) assert.equal(validate({ ...structuredClone(now8), team }).team, 0);
});

test('the Forge: one of each material makes an Elemental Totem, which fits every creature', () => {
    const junk = Object.keys(T.recipes.totem.needs);
    let s = started();
    assert.throws(() => op(s, { type: 'craft', recipe: 'totem' }), /The Forge opens at level \d+/);
    s.player.xp = playerXpFor(unlockLevel('forge'));
    assert.deepEqual([recipeState(s, 'totem').ok, recipeState(s, 'totem').needs.map((n) => n.have)], [false, [0, 0, 0, 0]]);
    assert.throws(() => op(s, { type: 'craft', recipe: 'totem' }), /You need a Charcoal/);
    assert.throws(() => op(s, { type: 'craft', recipe: 'nothing' }), /no such recipe/);
    for (const id of junk.slice(0, 3)) s = give(s, id, 2, {});
    assert.throws(() => op(s, { type: 'craft', recipe: 'totem' }), /You need a Feather/);
    assert.equal(Object.keys(s.cards).filter((uid) => junk.includes(s.cards[uid].id)).length, 3, 'a refused recipe uses nothing up');
    s = give(s, 'feather', 2, {});
    s = give(s, 'feather', 7, {});                       // a second feather, found later
    s.cards['feather#7'].at = NOW + 50;
    assert.equal(recipeState(s, 'totem').ok, true);
    assert.deepEqual(mintPlan(s, { type: 'craft', recipe: 'totem' }), ['elemental_totem']);
    const out = op(s, { type: 'craft', recipe: 'totem', serials: [41] });
    const made = out.save.cards['elemental_totem#41'];
    assert.ok(made && out.result.cards[0].uid === 'elemental_totem#41' && out.result.cards[0].isNew);
    assert.deepEqual(Object.values(out.save.cards).filter((c) => junk.includes(c.id)).map((c) => `${c.id}#${c.n}`), ['feather#7'], 'the oldest of each is used up; a spare stays');
    assert.deepEqual(out.result.used.sort(), ['charcoal#2', 'driftwood#2', 'feather#2', 'pebble#2']);
    assert.deepEqual([out.save.counters.craft, out.save.index.elemental_totem.n], [1, 1]);
    assert.deepEqual(Object.keys(made.q).sort(), ['damage', 'health'], 'it rolls like any equipment');
    assert.deepEqual(op(s, { type: 'craft', recipe: 'totem', serials: [41] }).save, out.save, 'the same save makes the same card');
    assert.throws(() => op(out.save, { type: 'craft', recipe: 'totem' }), /You need a Charcoal/);
    // on a creature of any element it counts as a match, as a Torch does on a fire creature only
    const fire = Object.values(out.save.cards).find((c) => CARDS[c.id].kind === 'creature' && CARDS[c.id].element !== 'fire');
    const stats = statsOf(made);
    const bare = unitOf(fire, null, null);
    const worn = unitOf(fire, made, null);
    assert.deepEqual([worn.dmg - bare.dmg, worn.maxHp - bare.maxHp], [Math.floor(stats.damage * T.attach.matchPct / 100), Math.floor(stats.health * T.attach.matchPct / 100)]);
    const torch = give(out.save, 'torch', 5).cards['torch#5'];
    assert.equal(unitOf(fire, torch, null).dmg - bare.dmg, statsOf(torch).damage, 'a Torch is no match for it');
});

test('the index counts golden and rainbow cards apart, and a save from before starts from the cards it holds', () => {
    let s = started();
    s.packs.mutated = 2;
    s = op(s, { type: 'openPack', pack: 'mutated' }).save;
    s = op(s, { type: 'openPack', pack: 'mutated' }).save;
    const mutated = Object.values(s.cards).filter((c) => c.m);
    assert.equal(mutated.length, 6);
    for (const card of mutated) {
        const same = mutated.filter((c) => c.id === card.id && c.m === card.m).length;
        assert.equal(s.index[card.id][card.m], same, `${card.id}: ${card.m}`);
        assert.ok(s.index[card.id].n >= same);
    }
    const plain = Object.values(s.cards).find((c) => !c.m && !mutated.some((m) => m.id === c.id));
    if (plain) assert.deepEqual([s.index[plain.id].gold, s.index[plain.id].rainbow], [undefined, undefined]);
    // version 8 kept no such counts: they are made from the cards held
    const old = structuredClone(s);
    old.v = 8;
    delete old.counters.craft;
    for (const ix of Object.values(old.index)) { delete ix.gold; delete ix.rainbow; }
    const up = migrate(old);
    assert.equal(up.v, SAVE_VERSION);
    assert.deepEqual(up.index, s.index);
    assert.equal(up.counters.craft, 0);
});

test('a version 9 save: its XP is counted five times finer, and every card is at the level it was', () => {
    // what a level cost before, and what a Farm win gave
    const oldNeed = (L) => Math.round(20 * Math.pow(L, 1.5));
    const oldLevel = (xp) => { let L = 1; while (xp >= oldNeed(L)) { xp -= oldNeed(L); L++; } return { level: L, into: xp, need: oldNeed(L) }; };
    const v9 = { ...structuredClone(started()), v: 9 };
    const xps = [0, 1, 19, 20, 21, 76, 77, 78, 1234, 5000, 43210];
    xps.forEach((xp, i) => { v9.cards[`pike#${100 + i}`] = { id: 'pike', n: 100 + i, q: evenQuality('pike', 50), xp, at: NOW, ...(i === 4 ? { cx: 7 } : {}) }; });
    v9.away = { ms: 1000, fights: 4, wins: 3, xp: 9, coins: 12 };
    const up = migrate(JSON.stringify(v9));
    assert.equal(up.v, SAVE_VERSION);
    xps.forEach((xp, i) => {
        const card = up.cards[`pike#${100 + i}`];
        const was = oldLevel(xp);
        if (was.level >= maxLevelOf(card)) return assert.equal(cardLevel(card), maxLevelOf(card));
        assert.equal(card.xp, xp * 5);
        assert.deepEqual(levelInfo(card.xp), { level: was.level, into: was.into * 5, need: was.need * 5 }, `a card with ${xp} XP`);
    });
    assert.equal(up.cards['pike#104'].cx, 35);
    assert.deepEqual(up.away, { ms: 1000, fights: 4, wins: 3, xp: 45, coins: 12 });
    assert.deepEqual(migrate(JSON.stringify(up)), up, 'and only once');
    // a win gives about what it gave (three to nine old points were fifteen to forty-five), and more every stage
    for (const n of [1, 5, 10, 20, 30]) assert.ok(Math.abs(farmXp(n) - 5 * (3 + 0.2 * n)) < 0.01, `stage ${n}`);
});

test('the player\'s level: every win gives XP, by hand far more than on the Farm, and levels open things', () => {
    // the curve: every level costs more than the one before, in whole steps, and never stops
    for (let L = 1; L < 200; L++) { assert.ok(playerXpForNext(L + 1) > playerXpForNext(L)); assert.equal(playerXpForNext(L) % T.player.xpStep, 0); }
    assert.deepEqual(playerLevelInfo(0), { level: 1, into: 0, need: playerXpForNext(1) });
    assert.deepEqual(playerLevelInfo(playerXpFor(7) + 3), { level: 7, into: 3, need: playerXpForNext(7) });
    assert.equal(playerLevelInfo(playerXpFor(7) - 1).level, 6);
    // what a win gives: more at every stage, and in this order at any one stage
    for (let n = 1; n < 100; n++) {
        assert.ok(winXp.farm(n + 1) > winXp.farm(n), `Farm, stage ${n + 1}`);
        assert.ok(winXp.farm(n) * 10 <= winXp.hand(n) && winXp.hand(n) * 10 <= winXp.newStage(n) && winXp.hand(n) * 10 <= winXp.daily(n), `stage ${n}`);
    }
    assert.equal(winXp.newStage(5), 2 * 5 * T.player.newStage, 'a boss gives more');
    // a new save is level 1 with everything that has a level shut
    let save = started();
    assert.deepEqual([save.player, playerLevel(save), isOpen(save, 'forge'), isOpen(save, 'catchUp'), isOpen(save, 'chest'), catchUpTop(save)], [{ xp: 0 }, 1, false, false, true, 1]);
    // gaining: the levels crossed, and what they opened
    const up = gainPlayerXp(save, playerXpFor(unlockLevel('forge')));
    assert.deepEqual(up, { xp: playerXpFor(unlockLevel('forge')), before: 1, level: unlockLevel('forge'), opened: ['beginner', 'catchUp', 'forest', 'advanced', 'lake', 'forge'] });
    assert.deepEqual(gainPlayerXp(save, 1), { xp: 1, before: unlockLevel('forge'), level: unlockLevel('forge'), opened: [] });
    assert.equal(gainPlayerXp(save, -50).xp, 0, 'never less');
    // the day's hunt, won: the most a fight gives
    save = started();
    for (const uid of squadUids(save)) save.cards[uid].xp = totalXpFor(15);
    save = op(save, { type: 'startBattle', mode: 'daily' }, { dateKey: '2026-12-05' }).save;
    const hunt = op(fight(save).save, { type: 'finishBattle' }, { dateKey: '2026-12-05' });
    assert.deepEqual([hunt.result.won, hunt.result.player.xp], [true, winXp.daily(1)]);
    // a lost fight gives nothing
    let weak = started();
    weak.progress.cleared = 40;
    weak = op(weak, { type: 'startBattle', mode: 'trail', stage: 41 }).save;
    const lost = op(fight(weak).save, { type: 'finishBattle' });
    assert.deepEqual([lost.result.won, lost.result.player.xp, lost.save.player.xp], [false, 0, 0]);
});

test('catching up waits for the player\'s level: before it, a card behind the best one gains what a win gives', () => {
    let save = started();
    save.progress.cleared = 3;
    const [lead, ...rest] = squadUids(save);
    save.cards[lead].xp = totalXpFor(8);
    save = op(save, { type: 'farm', on: true, stage: 2 }).save;
    const start = Object.fromEntries(rest.map((uid) => [uid, save.cards[uid].xp]));
    let wall = NOW;
    let wins = 0;
    for (let i = 0; i < 90 && wins < 2; i++) {
        wall += 1000;
        const r = op(save, { type: 'tick', wall, visible: true });
        save = r.save;
        wins += r.result.fights.filter((f) => f.won).length;
    }
    assert.ok(wins >= 1 && !isOpen(save, 'catchUp'));
    for (const uid of rest) assert.deepEqual([save.cards[uid].xp, save.cards[uid].cx], [start[uid] + wins * farmXp(2), undefined], uid);
});

test('a version 10 save: the player starts with the XP of the stages beaten and the Farm fights had', () => {
    const v10 = { ...structuredClone(started()), v: 10 };
    delete v10.player;
    assert.deepEqual(migrate(JSON.stringify(v10)).player, { xp: 0 }, 'nothing beaten: level 1');
    v10.progress.cleared = 7;
    v10.counters.farm = 1000;
    const up = migrate(JSON.stringify(v10));
    const stages = [1, 2, 3, 4, 5, 6, 7].reduce((sum, n) => sum + winXp.newStage(n), 0);
    assert.deepEqual([up.v, up.player.xp, earlierXp(v10)], [SAVE_VERSION, stages + 1000 * winXp.farm(4), stages + 1000 * winXp.farm(4)]);
    assert.ok(playerLevel(up) > 1);
    assert.deepEqual(migrate(JSON.stringify(up)).player, up.player, 'and only once');
    // a broken count is put right, never refused
    for (const bad of [null, { xp: -5 }, { xp: 'x' }, 7]) assert.deepEqual(validate({ ...structuredClone(up), player: bad }).player, { xp: 0 });
    assert.deepEqual(validate({ ...structuredClone(up), player: { xp: 12.9 } }).player, { xp: 12 });
});

test('the places opened: a first visit is kept once; a save from before counts the places it shows were used', () => {
    const s = newSave(1, 0);
    assert.deepEqual(s.seen, []);
    let out = op(s, { type: "seePlace", place: "chest" });
    out = op(out.save, { type: "seePlace", place: "chest" });
    assert.deepEqual(out.save.seen, ['chest'], 'once only');
    assert.throws(() => op(out.save, { type: "seePlace", place: "<b>" }), /No such place/);
    assert.throws(() => op(out.save, { type: "seePlace" }), /No such place/);
    // version 14: what the save shows was used counts as opened; the rest will sparkle
    const old = structuredClone(newSave(2, 0));
    delete old.seen;
    old.v = 14;
    old.cards = { 'ember_fox#1': { id: 'ember_fox', n: 1, q: { damage: 50, health: 50 }, xp: 0, at: 0 } };
    old.serials = { ember_fox: 1 };
    old.index = { ember_fox: { n: 1, first: 0, best: 1 } };
    old.counters.pack = 1;
    old.progress.cleared = 2;
    const up = migrate(old);
    assert.equal(up.v, SAVE_VERSION);
    assert.deepEqual(up.seen.sort(), ['cave', 'chest', 'shop']);
    // a broken list is cleaned: only place ids, each once
    const odd = newSave(3, 0);
    odd.seen = ['chest', 'chest', 7, 'Bad Id', 'forge'];
    assert.deepEqual(validate(odd).seen, ['chest', 'forge']);
});
