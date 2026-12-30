// The Giant's relics (js/game/giantrelics.js): eight treasure cards the falling Giant drops, by dice of the save's seed
// and the week; numbered by the server, kept in the Giant's letter, given when it is claimed; and what each does.
import test from 'node:test';
import assert from 'node:assert/strict';
import { T } from '../js/data/tuning.js';
import { CARDS, CARD_IDS } from '../js/data/cards.js';
import { setFeature } from '../js/data/features.js';
import { GIANT_RELICS, CROWN, rollRelic, relicChance, pickOdds, giantPay, holds } from '../js/game/giantrelics.js';
import { withTreasures } from '../js/game/event.js';
import { createBattle, applyAction } from '../js/game/battle.js';
import { damage } from '../js/game/effects.js';
import { wildUnit, isRelic, isShownTreasure } from '../js/game/cards.js';
import { applyOp, mintPlan } from '../js/game/ops.js';
import { newSave } from '../js/game/save.js';
import { swingsLeft, swingsOf, giantLoot, shareOf, giantOf } from '../js/game/giant.js';
import { profileOf } from '../js/game/profile.js';
import { playerXpFor, unlockLevel } from '../js/game/player.js';
import { wornLook, readWorn } from '../js/ui/lobby.js';
import { play } from '../server/play.js';
import { memoryDb } from '../server/memory-db.js';
import { packCard } from '../js/game/cardrows.js';
import { playOut } from '../js/game/battle.js';
import { autoAction } from '../js/game/ai.js';
import { cleanUnit } from '../js/ui/forest.js';
import { sheetOf, cleanSheet, hasBadge } from '../js/game/sheet.js';

const MON = Date.parse('2026-12-21T00:00:00Z');
const DAY = 24 * 3600 * 1000;
const WEEK = '2026-12-21';
const ctxAt = (now) => ({ now, dateKey: new Date(now).toISOString().slice(0, 10) });

/** A save holding these relics (one card each, as a claimed letter gives it). */
function holding(ids, seed = 3) {
    const s = newSave(seed, MON);
    ids.forEach((id, i) => { s.cards[`${id}#${i + 1}`] = { id, n: i + 1, q: {}, xp: 0, at: MON }; });
    return s;
}
/** A creature for a test fight: no family (so no family's bonus), no passive of its own. */
const unit = (over = {}) => ({ ...wildUnit('pond_frog'), cardId: 'test_dummy', passives: [], ...over });

test('the eight relics: treasure cards of the Giant, of three rarities; which drops goes by rarity, then evenly', () => {
    assert.deepEqual(GIANT_RELICS, ['giant_tooth', 'moss_heart', 'earthshaker_club', 'bramble_beard', 'war_horn', 'quake_drum', 'giant_fist', 'giants_crown']);
    for (const id of GIANT_RELICS) assert.deepEqual([CARDS[id].kind, CARDS[id].source], ['treasure', 'giant'], id);
    assert.deepEqual(T.giantRelics.pick, { epic: 70, heroic: 25, elite: 5 });
    const odds = pickOdds();
    assert.ok(Math.abs(Object.values(odds).reduce((a, b) => a + b, 0) - 1) < 1e-9);
    for (const id of ['bramble_beard', 'war_horn', 'quake_drum', 'giant_fist']) assert.ok(Math.abs(odds[id] - .175) < 1e-9, id);
    for (const id of ['giant_tooth', 'moss_heart', 'earthshaker_club']) assert.ok(Math.abs(odds[id] - .25 / 3) < 1e-9, id);
    assert.ok(Math.abs(odds[CROWN] - .05) < 1e-9);
    // a relic moved to another rarity takes that rarity's odds by itself
    const was = CARDS.war_horn.rarity;
    CARDS.war_horn.rarity = 'elite';
    try {
        assert.ok(Math.abs(pickOdds().war_horn - .025) < 1e-9 && Math.abs(pickOdds().bramble_beard - .7 / 3) < 1e-9);
    } finally { CARDS.war_horn.rarity = was; }
});

test('who gets one: the top hitter 1 fall in 2, the others from 8% 1 in 6, none below 8%; the same dice every time', () => {
    assert.equal(relicChance(.3, true), 1 / 2);
    assert.equal(relicChance(T.giant.minShare - .001, true), 0, 'a share that is paid nothing gets nothing');
    assert.equal(relicChance(.08, false), 1 / 6);
    assert.equal(relicChance(.0799, false), 0);
    assert.equal(relicChance(T.giant.minShare, false), 0);
    const N = 12000, got = { top: 0, other: 0, below: 0 }, which = {};
    for (let seed = 1; seed <= N; seed++) {
        for (const week of ['2026-12-21', '2026-12-28']) {
            const r = rollRelic(seed, week, .3, true);
            if (r) { got.top++; which[r] = (which[r] || 0) + 1; }
            if (rollRelic(seed, week, .1, false)) got.other++;
            if (rollRelic(seed, week, .07, false)) got.below++;
        }
    }
    const n = N * 2;
    assert.ok(Math.abs(got.top / n - .5) < .015, `top: ${got.top / n}`);
    assert.ok(Math.abs(got.other / n - 1 / 6) < .012, `others: ${got.other / n}`);
    assert.equal(got.below, 0);
    // which, of the relics that dropped: each Epic about 17.5%, each Heroic 8.3%, the Crown 5%
    for (const [id, p] of Object.entries(pickOdds())) assert.ok(Math.abs(which[id] / got.top - p) < .012, `${id}: ${which[id] / got.top} (${p})`);
    assert.equal(rollRelic(77, WEEK, .3, true), rollRelic(77, WEEK, .3, true));
});

test('the prize: the relic is numbered by the server, kept in the letter, and claiming it gives the card, once', () => {
    const op = (s) => ({ type: 'giantPrize', week: WEEK, fell: true, mine: 300, hp: 1000, top: true });
    let seed = 1;
    while (!rollRelic(seed, WEEK, .3, true)) seed++;
    const s = newSave(seed, MON);
    const id = rollRelic(seed, WEEK, .3, true);
    assert.deepEqual(mintPlan(s, op(s), MON + DAY).length, 1, 'one card to number');
    const r = applyOp(s, { ...op(s), serials: [41] }, ctxAt(MON + DAY));
    const letter = r.save.letters.find((l) => l.kind === 'giantWon');
    assert.deepEqual([letter.relic.id, letter.relic.n, letter.relic.by], [id, 41, profileOf(s).name]);
    assert.deepEqual(r.result.relic, { id, n: 41 });
    assert.ok(!r.save.cards[`${id}#41`], 'not held till claimed');
    const loot = giantLoot(shareOf(300, 1000));
    assert.deepEqual([letter.coins, letter.dust], [loot.coins, loot.dust], 'no Crown: the loot as it is');
    const c = applyOp(r.save, { type: 'claimLetter', at: letter.at, kind: 'giantWon' }, ctxAt(MON + DAY + 5));
    assert.deepEqual(c.result.cards.map((x) => [x.id, x.n]), [[id, 41]]);
    assert.equal(c.save.cards[`${id}#41`].by, profileOf(s).name);
    assert.ok(c.save.index[id], 'in the index');
    assert.throws(() => applyOp(c.save, { type: 'claimLetter', at: letter.at, kind: 'giantWon' }, ctxAt(MON + DAY + 6)), /nothing to claim/);
    // a second prize for the same week: nothing more; no relic for a Giant that escaped, nor for a share paid nothing
    assert.deepEqual(mintPlan(r.save, op(r.save), MON + DAY), []);
    assert.deepEqual(mintPlan(s, { type: 'giantPrize', week: WEEK, fell: false }, MON + DAY), []);
    assert.deepEqual(mintPlan(s, { ...op(s), mine: 10 }, MON + DAY), []);
    // with dice that give none: no card to number, no relic in the letter
    let dry = 1;
    while (rollRelic(dry, WEEK, .3, true)) dry++;
    const d = applyOp(newSave(dry, MON), op(), ctxAt(MON + DAY));
    assert.deepEqual([mintPlan(newSave(dry, MON), op(), MON + DAY), d.save.letters.at(-1).relic, d.result.relic], [[], undefined, undefined]);
});

test('the Giant\'s Crown: the letter pays half as much again in coins and Stardust (0.48.31; the packs as they are); it shows over the head', () => {
    const plain = newSave(5, MON), crowned = holding([CROWN], 5);
    const won = giantLoot(.25);
    assert.deepEqual(giantPay(plain, won), won);
    assert.equal(T.giantRelics.bonus.giants_crown.giantPayPct, 50);
    const more = (x) => Math.round(x * 1.5);
    assert.deepEqual(giantPay(crowned, won), { ...won, coins: more(won.coins), dust: more(won.dust) });
    const r = applyOp(crowned, { type: 'giantPrize', week: WEEK, fell: true, mine: 250, hp: 1000 }, ctxAt(MON + DAY));
    const l = r.save.letters.find((x) => x.kind === 'giantWon');
    assert.deepEqual([l.coins, l.dust, l.packs], [more(won.coins), more(won.dust), won.packs]);
    // over the head: the profile says so, and the lobby carries it on the look word (older pages read it as ever)
    assert.equal(profileOf(crowned).crown, true);
    assert.equal('crown' in profileOf(plain), false);
    const look = 'short.brown.light.cream.grey.red';
    assert.equal(wornLook(look, null, true), `${look}~~crown`);
    assert.equal(wornLook(look, 'champion', true), `${look}~champion~crown`);
    assert.equal(wornLook(look, null, false), look);
    assert.deepEqual(readWorn(`${look}~~crown`), { look, badge: null, crown: true });
    assert.deepEqual(readWorn(`${look}~champion~crown`), { look, badge: 'champion', crown: true });
    assert.deepEqual(readWorn(`${look}~champion`), { look, badge: 'champion' });
    const [was, badge] = `${look}~champion~crown`.split('~', 2);     // (how a page of before reads it)
    assert.deepEqual([was, badge], [look, 'champion']);
});

test('the Giant\'s Fist: a 4th swing a day, on the page', () => {
    setFeature('giant', true);
    let s = holding(['giant_fist'], 7);
    s = applyOp(s, { type: 'openPack', pack: 'starter' }, ctxAt(MON)).save;
    s = applyOp(s, { type: 'autoSquad' }, ctxAt(MON)).save;
    s.player = { ...s.player, xp: playerXpFor(unlockLevel('hollow')) };
    assert.equal(swingsOf(s), T.giant.swings + 1);
    assert.equal(swingsOf(newSave(7, MON)), T.giant.swings);
    const hit = { type: 'giantHit', hit: { week: WEEK, left: 1000, used: 1, total: 1, hp: 1000, fell: false }, luck: [0.3] };
    for (let i = 0; i < T.giant.swings + 1; i++) s = applyOp(s, hit, ctxAt(MON + i)).save;
    assert.equal(swingsLeft(s, WEEK), 0);
    assert.throws(() => applyOp(s, hit, ctxAt(MON + 10)), /No swings left today/);
});

// ---- the fights: each fight relic, held by the player whose squad fights (js/game/event.js withTreasures)

test('Giant\'s Tooth: more damage to a bigger foe (a fifth since 0.48.31), its name shown; none more to a smaller one', () => {
    const save = holding(['giant_tooth']);
    const hit = (src, foe) => {
        const { state } = createBattle({ seed: 1, sides: [[src, null, null], [foe, null, null]] });
        return applyAction(state, { type: 'attack', target: 3 }).events;
    };
    const big = unit({ maxHp: 9999 }), small = unit({ maxHp: 5 });
    const base = hit(unit(), big).find((e) => e.t === 'damage').amount;
    const ev = hit(withTreasures(unit(), save), big);
    assert.equal(T.giantRelics.bonus.giant_tooth.slayPct, 20);
    assert.equal(ev.find((e) => e.t === 'damage').amount, Math.floor(unit().dmg * (100 + T.giantRelics.bonus.giant_tooth.slayPct) / 100));
    assert.ok(base < ev.find((e) => e.t === 'damage').amount);
    assert.ok(ev.some((e) => e.t === 'trigger' && e.name === "Giant's Tooth"));
    const ev2 = hit(withTreasures(unit({ maxHp: 9000 }), save), small);
    assert.ok(!ev2.some((e) => e.t === 'trigger'), 'not bigger: no name');
});

test('Moss Heart: once a fight, the first of the squad to be knocked out lives through it at 1 health (a burn too); not the rest (0.48.31)', () => {
    const save = holding(['moss_heart']);
    const { state } = createBattle({ seed: 1, sides: [[withTreasures(unit(), save), withTreasures(unit(), save), null], [withTreasures(unit(), save), unit(), null]] });
    const [a, b] = state.units;
    const ev = [];
    damage(state, a, 99999, ev, { kind: 'burn' });
    assert.equal(a.hp, 1, 'a burn as any blow');
    assert.deepEqual(ev.map((e) => e.t), ['trigger', 'damage'], 'its name, then the blow');
    assert.equal(ev[0].name, 'Moss Heart');
    damage(state, a, 99999, ev, {});
    assert.equal(a.hp, 0, 'once a fight');
    const next = [];
    damage(state, b, 99999, next, { kind: 'hit' });
    assert.equal(b.hp, 0, 'once for the whole squad, not each creature');
    assert.ok(!next.some((e) => e.t === 'trigger'));
    // the other side holding it too: its own once
    damage(state, state.units[3], 99999, [], {});
    assert.equal(state.units[3].hp, 1);
    // a foe without it falls at once
    damage(state, state.units[4], 99999, [], {});
    assert.equal(state.units[4].hp, 0);
});

test('Moss Heart: in a Forest boss party, each holder\'s first creature knocked out lives through it (bug hunt 5, G3)', () => {
    const ana = holding(['moss_heart'], 3), ben = holding(['moss_heart'], 4);
    const { state } = createBattle({ seed: 1, sides: [[withTreasures(unit(), ana), withTreasures(unit(), ana), withTreasures(unit(), ben)], [unit(), null, null]] });
    const [a1, a2, b1] = state.units;
    for (const u of [a1, a2, b1]) damage(state, u, 99999, [], {});
    assert.deepEqual([a1.hp, a2.hp, b1.hp], [1, 0, 1], 'ana\'s once, ben\'s once');
    // what a party's units carry: no save's seed
    assert.ok(!JSON.stringify(withTreasures(unit(), ana)).includes(`"seed"`));
});

test('Earthshaker Club: a knockout brings rocks down on every other foe, and a foe they knock out brings down more', () => {
    const save = holding(['earthshaker_club']);
    const hitter = withTreasures(unit({ dmg: 100 }), save);
    // A falls to the blow; the rocks (20 each since 0.48.31) fell B, and B's fall brings more rocks: C falls only to those
    const rock = T.giantRelics.bonus.earthshaker_club.shockPct;
    assert.equal(rock, 20);
    const foes = [unit({ maxHp: 50 }), unit({ maxHp: rock }), unit({ maxHp: rock * 2 - 5 })];
    const { state } = createBattle({ seed: 1, sides: [[hitter, null, null], foes] });
    const r = applyAction(state, { type: 'attack', target: 3 });
    assert.deepEqual(r.state.units.slice(3).map((u) => u.hp), [0, 0, 0]);
    assert.equal(r.events.filter((e) => e.t === 'trigger' && e.name === 'Earthshaker Club').length, 2);
    assert.ok(r.events.filter((e) => e.t === 'damage' && e.kind === 'reflect').every((e) => e.amount === rock));
    // without it, the blow fells A only
    const plain = applyAction(createBattle({ seed: 1, sides: [[unit({ dmg: 100 }), null, null], foes] }).state, { type: 'attack', target: 3 });
    assert.deepEqual(plain.state.units.slice(3).map((u) => u.hp), [0, rock, rock * 2 - 5]);
});

test('Bramble Beard: whoever hits the holder\'s creature takes a part of its damage back (10% since 0.48.31); thorns set off no thorns', () => {
    const save = holding(['bramble_beard']);
    const thorny = withTreasures(unit({ dmg: 40, maxHp: 500 }), save);
    const { state } = createBattle({ seed: 1, sides: [[unit({ dmg: 20, maxHp: 500 }), null, null], [thorny, null, null]] });
    const r = applyAction(state, { type: 'attack', target: 3 });
    const back = r.events.filter((e) => e.t === 'damage' && e.unit === 0);
    assert.equal(T.giantRelics.bonus.bramble_beard.thornPct, 10);
    assert.deepEqual(back.map((e) => e.amount), [Math.floor(40 * T.giantRelics.bonus.bramble_beard.thornPct / 100)], 'its own damage, 10%');
    assert.ok(r.events.some((e) => e.t === 'trigger' && e.name === 'Bramble Beard'));
    // both sides thorny: one answer only, not back and forth
    const both = createBattle({ seed: 1, sides: [[withTreasures(unit({ dmg: 20, maxHp: 500 }), save), null, null], [thorny, null, null]] });
    const r2 = applyAction(both.state, { type: 'attack', target: 3 });
    assert.equal(r2.events.filter((e) => e.t === 'damage').length, 2, 'the hit, and its thorns');
});

test('War Horn and Quake Drum: as a fight starts, the squad boosted for two turns, one foe stunned: once a fight', () => {
    const save = holding(['war_horn', 'quake_drum']);
    const squad = [withTreasures(unit(), save), withTreasures(unit(), save), withTreasures(unit(), save)];
    const { state, events } = createBattle({ seed: 9, sides: [squad, [unit(), unit(), unit()]] });
    assert.equal(events.filter((e) => e.t === 'trigger' && e.name === 'War Horn').length, 1, 'three carry it, once');
    assert.equal(events.filter((e) => e.t === 'trigger' && e.name === 'Quake Drum').length, 1);
    for (const u of state.units.slice(0, 3)) assert.deepEqual(u.statuses.map((x) => [x.id, x.turns, x.power]), [['boost', T.giantRelics.hornTurns, T.giantRelics.bonus.war_horn.hornPct]]);
    assert.equal(state.units.slice(3).filter((u) => u.statuses.some((x) => x.id === 'stun')).length, 1, 'one foe');
    // on the other side too, each side its own once
    const other = createBattle({ seed: 9, sides: [squad, [withTreasures(unit(), save), null, null]] });
    assert.equal(other.events.filter((e) => e.t === 'trigger' && e.name === 'War Horn').length, 2);
    // the boost: a fifth more damage in the first turns (since 0.48.31)
    assert.equal(T.giantRelics.bonus.war_horn.hornPct, 20);
    const r = applyAction(createBattle({ seed: 9, sides: [[withTreasures(unit(), holding(['war_horn'])), null, null], [unit({ maxHp: 999 }), null, null]] }).state, { type: 'attack', target: 3 });
    assert.equal(r.events.find((e) => e.t === 'damage').amount, Math.floor(unit().dmg * (100 + T.giantRelics.bonus.war_horn.hornPct) / 100));
});

test('no relic held: nothing changes in a fight', () => {
    const u = unit();
    assert.equal(withTreasures(u, newSave(4, MON)), u);
    assert.equal(holds(newSave(4, MON), CROWN), false);
});

// ---- the server: a fall that drops relics (the odds set to always, for the test)

function world() {
    let value = null;
    const store = { get: () => value, set: (v) => { value = structuredClone(v); } };
    const db = memoryDb(store);
    let seeds = 900;
    const send = (user, ops, now, verified = true) => play({ user, verified, ops, db, now, seed: () => seeds++ });
    const join = async (user, relics = [], now = MON + 1000) => {
        await send(user, [{ type: 'openPack', pack: 'starter' }], now);
        const v = structuredClone(value);
        v.saves[user].data.player = { xp: playerXpFor(30) };
        v.saves[user].data.packs.starter = 2;
        store.set(v);
        await send(user, [{ type: 'openPack', pack: 'starter' }, { type: 'openPack', pack: 'starter' }, { type: 'autoSquad' }], now);
        if (relics.length) {
            const w = structuredClone(value);
            relics.forEach((id, i) => { w.saveCards[user][`${id}#${90 + i}`] = packCard(`${id}#${90 + i}`, { id, n: 90 + i, q: {}, xp: 0, at: now }); });
            store.set(w);
        }
    };
    return { db, store, send, join, data: () => value };
}

test('the server: the Fist\'s 4th swing; at the fall each relic is numbered, kept in its letter, told to everybody', async (t) => {
    setFeature('giant', true);
    const was = { g: structuredClone(T.giant), r: structuredClone(T.giantRelics) };
    Object.assign(T.giant, { least: 1e6 });
    Object.assign(T.giantRelics, { top: 1, others: 1 });         // (always, for the test)
    t.after(() => { Object.assign(T.giant, was.g); Object.assign(T.giantRelics, was.r); });
    const w = world();
    await w.join('ana', ['giant_fist']);
    await w.join('ben');
    const swing = async (who, now) => (await w.send(who, [{ type: 'giantHit' }], now)).body.results[0];
    // a day's swings: ana, with the Fist, four; ben three
    let at = MON + 3000;
    for (let i = 0; i < T.giant.swings + 1; i++) assert.ok(!(await swing('ana', at += 100)).error, `ana's swing ${i + 1}`);
    assert.match((await swing('ana', at += 100)).error, /No swings left today/);
    for (let i = 0; i < T.giant.swings; i++) assert.ok(!(await swing('ben', at += 100)).error);
    assert.match((await swing('ben', at += 100)).error, /No swings left today/);
    // the next day, a swing fells it (its health set by hand to what is left plus one)
    const v = structuredClone(w.data());
    v.giant[WEEK].hp = v.giant[WEEK].dealt + 1;
    w.store.set(v);
    const fell = await swing('ben', MON + DAY + 1000);
    assert.equal(fell.result.fell, true);
    const later = MON + DAY + 60000;
    const saves = {};
    for (const who of ['ana', 'ben']) saves[who] = (await w.send(who, [{ type: 'giantClaim' }], later)).body.save;
    const letters = Object.fromEntries(Object.entries(saves).map(([who, sv]) => [who, sv.letters.find((l) => l.kind === 'giantWon')]));
    const g = w.data().giant[WEEK];
    for (const who of ['ana', 'ben']) {
        const l = letters[who];
        assert.ok(l, `${who} paid`);
        assert.ok(shareOf(g.by[who].n, g.hp) >= T.giantRelics.from, 'both from 8%: both get one, at these odds');
        assert.ok(GIANT_RELICS.includes(l.relic.id) && Number.isInteger(l.relic.n) && l.relic.n >= 1, `${who}: ${JSON.stringify(l.relic)}`);
    }
    // numbered in the game's own count, as a mine's treasure is, and told to everybody: a find each, name and number
    for (const who of ['ana', 'ben']) assert.ok(w.data().cards.some((c) => c.card === letters[who].relic.id && c.n === letters[who].relic.n && c.owner === who), who);
    const finds = w.data().finds.filter((f) => GIANT_RELICS.includes(f.card));
    assert.deepEqual(finds.map((f) => [f.user, f.card, f.n]).sort(), ['ana', 'ben'].map((who) => [who, letters[who].relic.id, letters[who].relic.n]).sort());
    assert.ok(finds.every((f) => f.name === profileOf(saves[f.user]).name));
    // claiming gives it
    const l = letters.ben;
    const claim = (await w.send('ben', [{ type: 'claimLetter', at: l.at, kind: 'giantWon' }], later + 10)).body;
    assert.ok(!claim.results[0].error, claim.results[0].error);
    assert.equal(claim.save.cards[`${l.relic.id}#${l.relic.n}`].id, l.relic.id);
    assert.equal(giantOf(claim.save).done.includes(WEEK), true);
});

test('a relic holder\'s grass fight is the same fight on an onlooker\'s screen: every passive, the relics\' too, goes over (round 4, G4)', () => {
    setFeature('grass', true);
    const now = 1_800_000_000_000, c = { now, dateKey: '2027-01-15' };
    const FIGHT = GIANT_RELICS.filter((id) => !['giant_fist', 'giants_crown'].includes(id));
    let differ = 0;
    for (let seed = 1; seed <= 30; seed++) {
        let s = newSave(seed, 0);
        s.packs.starter = 2;
        s = applyOp(s, { type: 'openPack', pack: 'starter' }, c).save;
        s = applyOp(s, { type: 'openPack', pack: 'starter' }, c).save;
        s = applyOp(s, { type: 'autoSquad' }, c).save;
        s.player = { xp: playerXpFor(unlockLevel('hollow')) };
        FIGHT.forEach((id, i) => { s.cards[`${id}#${i + 1}`] = { id, n: i + 1, q: {}, xp: 0, at: 0 }; });
        const r = applyOp(s, { type: 'forestGrass', ring: 1 }, c).result;
        const seen = cleanUnit(r.sides[0][0]);
        assert.equal(seen.passives.length, r.sides[0][0].passives.length, 'every passive kept');
        const real = playOut({ seed: r.seed, sides: r.sides, policies: [autoAction, autoAction] });
        const theirs = playOut({ seed: r.seed, sides: [[seen], r.sides[1]], policies: [autoAction, autoAction] });
        if (real.events.find((e) => e.t === 'end').winner !== theirs.events.find((e) => e.t === 'end').winner) differ++;
    }
    assert.equal(differ, 0);
});

test('relics are no treasures (the owner, 2026-12-30): not for the "Holds a treasure" badge, no gold fire; on the profile\'s sheet for its Relics shelf', () => {
    assert.deepEqual([...GIANT_RELICS, 'swift_boots'].filter((id) => !isRelic(id)), [], 'the Giant\'s relics and the Swift Boots are relics');
    assert.deepEqual(CARD_IDS.filter((id) => CARDS[id].kind === 'treasure' && !isRelic(id)).every((id) => isShownTreasure(id) && CARDS[id].rarity === 'treasure'), true);
    assert.equal([...GIANT_RELICS, 'swift_boots'].some(isShownTreasure), false);
    const s = newSave(7, Date.parse('2026-12-21'));
    GIANT_RELICS.forEach((id, i) => { s.cards[`${id}#${i + 1}`] = { id, n: i + 1, q: {}, xp: 0, at: 0, by: 'Ana' }; });
    s.cards['swift_boots#1'] = { id: 'swift_boots', n: 1, q: {}, xp: 0, at: 0 };
    assert.deepEqual(cleanSheet(sheetOf(s)).tr.map((t) => t.id).sort(), [...GIANT_RELICS, 'swift_boots'].sort(), 'carried for the Relics shelf');
    assert.equal(hasBadge(s, 'treasure'), false);
    s.cards['tide_pearl#1'] = { id: 'tide_pearl', n: 1, q: {}, xp: 0, at: 0 };
    assert.equal(hasBadge(s, 'treasure'), true, 'a treasure is');
    // a relic claimed from the Giant's letter lights no gold fire
    const now = 1_800_000_000_000;
    const l = newSave(3, 0);
    l.letters = [{ at: now - 1000, kind: 'giantWon', week: '2027-01-11', share: 0.4, packs: {}, coins: 100, dust: 0, relic: { id: 'giants_crown', n: 1, at: now - 1000 }, read: false, held: true }];
    const r = applyOp(l, { type: 'claimLetter' }, { now, dateKey: '2027-01-15' });
    assert.ok(r.save.cards['giants_crown#1'] || Object.values(r.save.cards).some((c) => c.id === 'giants_crown'), 'the relic came');
    assert.ok(!(r.save.aura > now));
});

