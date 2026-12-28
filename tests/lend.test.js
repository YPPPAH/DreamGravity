// Helpers lent to friends (js/game/lend.js; its moves in js/game/ops.js; the server's side: server/lend.js; the switch
// `lend`, off until the owner switches it on). A friend's helper fights in place of slot 3 in the Cave's trail and Daily
// Hunt only, as its owner's card as it is then; a fight won with it pays its owner Stardust, a weekly cap, by letter.
import test from 'node:test';
import assert from 'node:assert/strict';
import { T } from '../js/data/tuning.js';
import { CARDS } from '../js/data/cards.js';
import { uidOf, unitOf, cardLevel } from '../js/game/cards.js';
import { applyOp, squadUnits } from '../js/game/ops.js';
import { newSave, migrate, startOver, HOLDING } from '../js/game/save.js';
import { lendOf, cleanLend, lentHelper, lendRow, lendKey, helperFrom, helperFights, lendDue, weekWins, HELPER_SLOT } from '../js/game/lend.js';
import { friendHandle } from '../js/game/trade.js';
import { profileOf } from '../js/game/profile.js';
import { weekKey } from '../js/game/deep.js';
import { replay } from '../js/game/battle.js';
import { autoAction, carefulAction } from '../js/game/ai.js';
import { SWITCHES, STARTS_OFF, setLiveOff, offFor, featureOn } from '../js/data/features.js';
import { play, forgetSwitches } from '../server/play.js';
import { memoryDb, heldCards } from '../server/memory-db.js';
import { adminSwitches } from '../server/admin.js';
import { playerXpFor, unlockLevel } from '../js/game/player.js';

const NOW = Date.parse('2026-12-22T12:00:00Z');         // (a Tuesday: the week of 2026-12-21)
const DAY = 86400000;
const ctx = (now = NOW) => ({ now, dateKey: new Date(now).toISOString().slice(0, 10) });
const EQUIP = 'torch', BLESS = 'hearth_blessing';
const card = (id, n, xp = 0) => ({ id, n, q: CARDS[id].kind === 'creature' ? { damage: 60, health: 60 } : CARDS[id].kind === 'equipment' ? { damage: 50, health: 50 } : { power: 50 }, xp, at: NOW });
const strong = (id, n) => card(id, n, 5e6);

/** A save with three creatures in its squad (the first carrying an equipment and a blessing) and a spare one. */
function saveWith(seed = 5) {
    const s = newSave(seed, NOW);
    const cs = [strong('ember_fox', 1), strong('gale_hawk', 1), strong('reef_crab', 1), card('ember_fox', 2), card(EQUIP, 1), card(BLESS, 1)];
    for (const c of cs) s.cards[uidOf(c)] = c;
    const [a, b, c, , e, bl] = cs.map(uidOf);
    s.squad = [{ c: a, e, b: bl }, { c: b, e: null, b: null }, { c, e: null, b: null }];
    return s;
}
const helperOf = (s, name = 'Ana') => { const h = lentHelper(s); return { to: friendHandle('ana'), name, c: h.c, e: h.e?.card || null, b: h.b?.card || null }; };

test('the switch: its own, it starts off (until the owner switches it on), and its moves are refused while off', (t) => {
    t.after(() => setLiveOff([]));
    const w = SWITCHES.find((x) => x.id === 'lend');
    assert.ok(w && w.start === 'off' && STARTS_OFF.includes('lend'));
    setLiveOff(['lend']);
    assert.equal(featureOn('lend'), false);
    assert.equal(offFor({ type: 'lendSet', uid: null })?.id, 'lend');
    assert.equal(offFor({ type: 'lendTake', to: null })?.id, 'lend');
    assert.equal(offFor({ type: 'startBattle', mode: 'trail' }), null, 'a fight is not refused: it is fought without the helper');
    assert.throws(() => applyOp(saveWith(), { type: 'lendTake', to: 'ab12' }, ctx()), /Helpers lent to friends are temporarily unavailable/);
});

test('lending one: only a creature of the player\'s own at home; none stops it', () => {
    const s = saveWith();
    const fox = uidOf(strong('ember_fox', 1));
    let r = applyOp(s, { type: 'lendSet', uid: fox }, ctx());
    assert.deepEqual([lendOf(r.save).uid, lendOf(r.save).lentAt], [fox, NOW]);
    // what friends get of it: the creature, and the gear it carries in the squad
    const row = lendRow(r.save);
    assert.deepEqual([row.uid, row.e, row.b], [fox, uidOf(card(EQUIP, 1)), uidOf(card(BLESS, 1))]);
    assert.deepEqual(Object.keys(row.cards).sort(), [fox, row.e, row.b].sort());
    assert.throws(() => applyOp(s, { type: 'lendSet', uid: uidOf(card(EQUIP, 1)) }, ctx()), /one of your creatures/);
    assert.throws(() => applyOp(s, { type: 'lendSet', uid: 'nobody#1' }, ctx()), /one of your creatures/);
    r = applyOp(r.save, { type: 'lendSet', uid: null }, ctx(NOW + 5));
    assert.deepEqual([lendOf(r.save).uid, lendOf(r.save).lentAt], [null, NOW + 5]);
    assert.equal(lendRow(r.save), null);
    // a creature out on an expedition is lent to nobody till it is back
    const away = applyOp(s, { type: 'lendSet', uid: fox }, ctx()).save;
    assert.equal(lentHelper(away, [fox]), null);
    // a change friends would not see (XP inside the same level) leaves the row as it is; a new level does not
    const k = lendKey('Ana', lendRow(away));
    const more = structuredClone(away);
    more.cards[uidOf(card('ember_fox', 2))].xp += 1;          // (another card)
    assert.equal(lendKey('Ana', lendRow(more)), k);
    assert.notEqual(lendKey('Ben', lendRow(away)), k, 'a new name is seen');
});

test('taking a friend\'s helper: it fights in place of slot 3 in the trail and the Daily Hunt only; the squad stays as it is', () => {
    const ana = applyOp(saveWith(1), { type: 'lendSet', uid: uidOf(strong('ember_fox', 1)) }, ctx()).save;
    let ben = saveWith(2);
    const own = squadUnits(ben);
    assert.throws(() => applyOp(ben, { type: 'lendTake', to: 'NOT A HANDLE' }, ctx()), /no such helper/);
    ben = applyOp(ben, { type: 'lendTake', to: friendHandle('ana') }, ctx()).save;
    assert.equal(lendOf(ben).take, friendHandle('ana'));
    assert.deepEqual(squadUnits(ben), own, 'the Farm goes on with the player\'s own slot 3');
    assert.ok(helperFights(ben, 'trail') && helperFights(ben, 'daily') && !helperFights(ben, 'deep'));
    // the server found it (as its owner's cards are now): it is the battle's slot 3, its friend's name on it
    const helper = helperOf(ana);
    const r = applyOp(ben, { type: 'startBattle', mode: 'trail', helper }, ctx());
    const unit = r.save.battle.sides[0][HELPER_SLOT];
    assert.equal(unit.cardId, 'ember_fox');
    assert.equal(unit.lent, 'Ana');
    assert.equal(unit.dmg, unitOf(helper.c, helper.e, helper.b).dmg, 'its owner\'s level and gear');
    assert.deepEqual(r.save.battle.sides[0].slice(0, 2).map((u) => u.cardId), ['ember_fox', 'gale_hawk'], 'slots 1 and 2 are the player\'s own');
    assert.deepEqual(r.save.battle.helper, { to: friendHandle('ana'), name: 'Ana', id: 'ember_fox' });
    assert.deepEqual(r.save.squad, ben.squad);
    // not in the Deep (its weekly race is the player's own creatures'): there slot 3 is the player's
    const deep = { ...structuredClone(ben), player: { ...ben.player, xp: 1e9 } };
    const d = applyOp(deep, { type: 'startBattle', mode: 'deep', helper }, ctx());
    assert.equal(d.save.battle.sides[0][HELPER_SLOT].cardId, 'reef_crab');
    assert.equal(d.save.battle.helper, undefined);
    // what the server sends is checked: the helper taken, a creature, gear of the right kinds
    assert.throws(() => applyOp(ben, { type: 'startBattle', mode: 'trail', helper: { ...helper, to: friendHandle('cy') } }, ctx()), /not the helper you took/);
    assert.throws(() => applyOp(ben, { type: 'startBattle', mode: 'trail', helper: { ...helper, c: helper.e } }, ctx()), /cannot fight/);
    assert.throws(() => applyOp(ben, { type: 'startBattle', mode: 'trail', helper: { ...helper, e: helper.c } }, ctx()), /cannot fight/);
    // gone (its friend lends another, or none): the fight starts without it, and it is no longer taken
    const g = applyOp(ben, { type: 'startBattle', mode: 'trail', gone: true }, ctx());
    assert.deepEqual(g.result, { gone: true });
    assert.equal(lendOf(g.save).take, null);
    assert.equal(g.save.battle.sides[0][HELPER_SLOT].cardId, 'reef_crab');
    // sent back
    assert.equal(lendOf(applyOp(ben, { type: 'lendTake', to: null }, ctx()).save).take, null);
    assert.throws(() => applyOp(r.save, { type: 'lendTake', to: null }, ctx()), /battle/, 'not during a fight');
});

test('a fight won with it says so (the server counts it for its owner)', () => {
    const ana = applyOp(saveWith(1), { type: 'lendSet', uid: uidOf(strong('ember_fox', 1)) }, ctx()).save;
    let s = applyOp(saveWith(2), { type: 'lendTake', to: friendHandle('ana') }, ctx()).save;
    s = applyOp(s, { type: 'startBattle', mode: 'trail', helper: helperOf(ana) }, ctx()).save;
    for (;;) {
        const r = replay({ ...s.battle, enemy: autoAction });
        if (r.state.winner != null) { assert.equal(r.state.winner, 0); break; }
        s = applyOp(s, { type: 'battleAction', action: carefulAction(r.state) }, ctx()).save;
    }
    const end = applyOp(s, { type: 'finishBattle' }, ctx());
    assert.equal(end.result.won, true);
    assert.deepEqual(end.result.helper, { to: friendHandle('ana'), name: 'Ana', id: 'ember_fox' });
    assert.equal(lendOf(end.save).take, friendHandle('ana'), 'it stays taken for the next fight');
});

test('what a helper won is paid once, by one letter that keeps counting until it is claimed', () => {
    let s = applyOp(saveWith(), { type: 'lendSet', uid: uidOf(strong('ember_fox', 1)) }, ctx()).save;
    const week = weekKey(NOW);
    let r = applyOp(s, { type: 'lendPaid', total: 3, week, wins: 3, by: ['Ben', 'Cy'], id: 'ember_fox' }, ctx());
    assert.deepEqual(r.result, { n: 3, dust: 3 * T.lend.dust });
    let l = r.save.letters.filter((x) => x.kind === 'lendWon');
    assert.equal(l.length, 1);
    assert.deepEqual([l[0].n, l[0].dust, l[0].by, l[0].held, l[0].id], [3, 3 * T.lend.dust, ['Ben', 'Cy'], true, 'ember_fox']);
    assert.ok(HOLDING.includes('lendWon'));
    // the same again: nothing more; more wins: the same letter, more in it
    r = applyOp(r.save, { type: 'lendPaid', total: 3, week, wins: 3, by: ['Ben', 'Cy'] }, ctx(NOW + 1));
    assert.deepEqual(r.result, { n: 0, dust: 0 });
    r = applyOp(r.save, { type: 'lendPaid', total: 5, week, wins: 5, by: ['Cy', 'Dee'] }, ctx(NOW + 2));
    l = r.save.letters.filter((x) => x.kind === 'lendWon');
    assert.deepEqual([l.length, l[0].n, l[0].dust, l[0].by], [1, 5, 5 * T.lend.dust, ['Ben', 'Cy', 'Dee']]);
    assert.deepEqual([lendOf(r.save).paid, lendOf(r.save).wins, lendOf(r.save).week, lendOf(r.save).lookAt], [5, 5, week, NOW + 2]);
    const dust = r.save.dust;
    const c = applyOp(r.save, { type: 'claimLetter', at: l[0].at, kind: 'lendWon' }, ctx(NOW + 3));
    assert.equal(c.save.dust - dust, 5 * T.lend.dust);
    // claimed: the next wins come on a new letter; a total lower than paid (a row made again) pays nothing
    r = applyOp(c.save, { type: 'lendPaid', total: 6, week, wins: 6, by: [] }, ctx(NOW + 4));
    assert.equal(r.save.letters.filter((x) => x.kind === 'lendWon' && x.held).length, 1);
    assert.deepEqual(applyOp(r.save, { type: 'lendPaid', total: 2, week, wins: 2 }, ctx(NOW + 5)).result, { n: 0, dust: 0 });
});

test('the save: lend cleaned when read, the paid wins kept when starting over', () => {
    assert.equal(cleanLend(null), null);
    assert.equal(cleanLend({ uid: null, take: null, paid: 0 }), null, 'nothing in it: none');
    assert.deepEqual(cleanLend({ uid: 'x#1', take: 'BAD!', paid: -4, week: 'monday', wins: 2.5, lookAt: 'no', lentAt: 7, kept: { c: 'y' } }),
        { uid: 'x#1', take: null, paid: 0, week: '', wins: 0, lookAt: 0, lentAt: 7 });
    let s = applyOp(saveWith(), { type: 'lendSet', uid: uidOf(strong('ember_fox', 1)) }, ctx()).save;
    s = applyOp(s, { type: 'lendTake', to: 'ab12cd' }, ctx()).save;
    s = applyOp(s, { type: 'lendPaid', total: 4, week: weekKey(NOW), wins: 4 }, ctx()).save;
    s.lend.junk = 'x';
    const m = migrate(structuredClone(s));
    assert.deepEqual(m.lend, { uid: s.lend.uid, take: 'ab12cd', paid: 4, week: weekKey(NOW), wins: 4, lookAt: NOW, lentAt: NOW });
    const fresh = startOver(m, newSave(9, NOW + 10));
    assert.deepEqual([lendOf(fresh).uid, lendOf(fresh).take, lendOf(fresh).paid], [null, null, 4]);
    // a save from before helpers: none
    const old = structuredClone(saveWith());
    delete old.lend;
    assert.equal(migrate(old).lend, undefined);
});

test('when the server looks at what a helper won: while one is lent, and a while after, at most every few minutes', () => {
    const s = saveWith();
    assert.equal(lendDue(s, NOW), false, 'never lent: never');
    const lent = applyOp(s, { type: 'lendSet', uid: uidOf(strong('ember_fox', 1)) }, ctx()).save;
    assert.equal(lendDue(lent, NOW), true);
    const looked = { ...lent, lend: { ...lent.lend, lookAt: NOW } };
    assert.equal(lendDue(looked, NOW + T.lend.checkMs - 1), false);
    assert.equal(lendDue(looked, NOW + T.lend.checkMs), true);
    const stopped = applyOp(looked, { type: 'lendSet', uid: null }, ctx(NOW + 1)).save;
    assert.equal(lendDue(stopped, NOW + T.lend.checkMs + 1), true, 'a fight begun with it may end later');
    assert.equal(lendDue(stopped, NOW + 1 + T.lend.afterMs), false);
    assert.equal(weekWins(), Math.floor(T.lend.weekMost / T.lend.dust));
});

test('helperFrom: the helper from its owner\'s cards as they are now; gone with its creature', () => {
    const s = applyOp(saveWith(), { type: 'lendSet', uid: uidOf(strong('ember_fox', 1)) }, ctx()).save;
    const row = lendRow(s);
    const now = structuredClone(row.cards);
    now[row.uid].xp += 999999;               // (it grew meanwhile: as it is now)
    const h = helperFrom(row, now);
    assert.equal(cardLevel(h.c), cardLevel(now[row.uid]));
    delete now[row.e];                       // (its equipment sold meanwhile: it fights without)
    assert.equal(helperFrom(row, now).e, null);
    delete now[row.uid];
    assert.equal(helperFrom(row, now), null, 'its creature is no longer its owner\'s');
    assert.equal(helperFrom({ ...row, uid: row.b }, row.cards), null, 'not a creature');
});

// ---- the server (server/lend.js, as with the real database: server/memory-db.js)
function world({ on = true } = {}) {
    let value = { owners: ['owner'], ...(on ? { switches: { lend: { off: false, at: 0 } } } : {}) };
    const db = memoryDb({ get: () => structuredClone(value), set: (v) => { value = structuredClone(v); } });
    const send = (user, ops, now = NOW, verified = !user.startsWith('guest')) => play({ user, verified, ops, db, now, seed: () => 7 });
    const one = async (user, op, now = NOW) => (await send(user, [op], now)).body.results[0];
    /** A player with a strong squad (and a name), seen in the game. */
    const make = async (user, name, seed) => {
        await send(user, []);
        const v = structuredClone(value);
        const sv = v.saves[user].data;
        const ready = saveWith(seed);
        sv.cards = ready.cards;
        sv.squad = ready.squad;
        sv.profile = { name, look: profileOf(sv).look };
        sv.player = { xp: playerXpFor(unlockLevel('hunt')) };            // (the Daily Hunt opens at level 3 since 0.48.27)
        for (const c of Object.values(ready.cards)) v.cards.push({ card: c.id, n: c.n, owner: user });
        if (!user.startsWith('guest')) v.seen = { ...(v.seen || {}), [user]: NOW };
        value = v;
    };
    const save = (user) => ({ ...value.saves[user].data, cards: 'cards' in value.saves[user].data ? value.saves[user].data.cards : heldCards(value, user) });
    const edit = (user, fn) => { const v = structuredClone(value); const sv = v.saves[user].data; fn(sv, v); value = v; };
    return { db, send, one, make, save, edit, get: () => value };
}
/** Plays the battle in a player's save to its end, as the page does, and finishes it. */
async function fightOut(w, user, now) {
    const b = w.save(user).battle;
    const moves = [];
    for (;;) {
        const st = replay({ ...b, actions: moves.map((m) => m.action), enemy: autoAction }).state;
        if (st.winner != null) { assert.equal(st.winner, 0, 'won'); break; }
        const a = carefulAction(st);
        moves.push({ type: 'battleAction', action: { type: a.type, target: a.target ?? null } });
    }
    const r = await w.send(user, [...moves, { type: 'finishBattle' }], now);
    return r.body.results.at(-1);
}
const FOX = uidOf(strong('ember_fox', 1));

test('server: off until switched on: nothing is lent or seen, and a fight is fought without', async (t) => {
    t.after(() => { setLiveOff([]); forgetSwitches(); });
    forgetSwitches();
    const w = world({ on: false });
    await w.make('ana', 'Ana', 1);
    const r = await w.send('ana', [{ type: 'lendSet', uid: FOX }]);
    assert.ok(r.body.off.includes('lend'));
    assert.match(r.body.results[0].error, /temporarily unavailable/);
    assert.deepEqual((await w.one('ana', { type: 'lendLook' })).result.helpers, []);
    assert.equal(w.get().lend, undefined, 'nothing asked of the database');
    // the owner switches it on (once the SQL is run): it works
    const on = await adminSwitches({ user: 'owner', verified: true, sw: { do: 'set', id: 'lend', off: false }, now: NOW, db: w.db });
    assert.equal(on.status, 200);
    forgetSwitches();
    const again = await w.send('ana', [{ type: 'lendSet', uid: FOX }], NOW + 1000);
    assert.ok(!again.body.off.includes('lend'));
    assert.equal(again.body.results[0].error, undefined);
    assert.equal(w.get().lend.ana.helper.uid, FOX);
});

test('server: a friend sees the helper lent, takes it into a Cave fight, wins; its owner is paid by letter, a weekly cap', async (t) => {
    t.after(() => { setLiveOff([]); forgetSwitches(); });
    forgetSwitches();
    const w = world();
    await w.make('ana', 'Ana', 1);
    await w.make('ben', 'Ben', 2);
    await w.make('guest-1', 'Guest', 3);
    assert.equal((await w.one('ana', { type: 'lendSet', uid: FOX })).error, undefined);
    // what friends see: by her handle (never her id), her name, her creature as it is, its gear
    const row = w.get().lend.ana;
    assert.deepEqual([row.handle, row.name, row.helper.uid], [friendHandle('ana'), 'Ana', FOX]);
    const seen = (await w.one('ben', { type: 'lendLook' })).result;
    assert.equal(seen.helpers.length, 1);
    const [f] = seen.helpers;
    assert.deepEqual([f.to, f.name, f.c.id, f.e?.id, f.b?.id, f.full], [friendHandle('ana'), 'Ana', 'ember_fox', EQUIP, BLESS, false]);
    assert.ok(!JSON.stringify(seen).includes('"ana"'), 'no player id goes out');
    assert.deepEqual((await w.one('ana', { type: 'lendLook' })).result.helpers, [], 'nobody sees their own');
    const g = (await w.one('guest-1', { type: 'lendLook' })).result;
    assert.deepEqual([g.verified, g.helpers], [false, []], 'a guest sees none');
    // Ben takes it and fights the trail's stage 1 with it
    await w.send('ben', [{ type: 'lendTake', to: f.to }], NOW + 10);
    const start = await w.send('ben', [{ type: 'startBattle', mode: 'trail' }], NOW + 20);
    assert.deepEqual(start.body.results[0].result, {});
    const b = start.body.save.battle;
    assert.deepEqual([b.sides[0][HELPER_SLOT].cardId, b.sides[0][HELPER_SLOT].lent, b.helper.to], ['ember_fox', 'Ana', f.to]);
    assert.equal(start.body.save.squad[HELPER_SLOT].c, uidOf(strong('reef_crab', 1)), 'Ben\'s own slot 3 stays his');
    const end = await fightOut(w, 'ben', NOW + 30);
    assert.equal(end.result.won, true);
    assert.equal(end.result.helper.name, 'Ana');
    assert.deepEqual([w.get().lend.ana.wins, w.get().lend.ana.total, w.get().lend.ana.by], [1, 1, ['Ben']]);
    // Ana's next request (the look is due): a letter with Stardust; the friend gets nothing extra
    const paid = await w.send('ana', [], NOW + 40);
    const letter = paid.body.save.letters.find((x) => x.kind === 'lendWon');
    assert.deepEqual([letter.n, letter.dust, letter.by, letter.held], [1, T.lend.dust, ['Ben'], true]);
    assert.equal(paid.body.save.lend.paid, 1);
    assert.equal(w.save('ben').letters.some((x) => x.kind === 'lendWon'), false);
    // the weekly cap: past it, wins are no longer counted (nor paid); a new week counts again
    w.edit('ana', (sv, v) => { v.lend.ana.wins = weekWins(); v.lend.ana.total = weekWins(); });
    assert.equal(await w.db.lendWin(f.to, 'ben', 'Ben', weekKey(NOW), weekWins()), false);
    assert.equal((await w.one('ben', { type: 'lendLook' }, NOW + 50)).result.helpers[0].full, true, 'its week is full: the friend is told');
    assert.equal(await w.db.lendWin(f.to, 'ben', 'Ben', weekKey(NOW + 7 * DAY), weekWins()), true);
    assert.deepEqual([w.get().lend.ana.wins, w.get().lend.ana.week], [1, weekKey(NOW + 7 * DAY)]);
});

test('server: never one\'s own helper, and only while its creature is still its owner\'s', async (t) => {
    t.after(() => { setLiveOff([]); forgetSwitches(); });
    forgetSwitches();
    const w = world();
    await w.make('ana', 'Ana', 1);
    await w.make('ben', 'Ben', 2);
    await w.one('ana', { type: 'lendSet', uid: FOX });
    // her own: taken by hand, it is not found for her (the fight is her own squad's) and never counted for her
    await w.send('ana', [{ type: 'lendTake', to: friendHandle('ana') }], NOW + 10);
    const own = await w.send('ana', [{ type: 'startBattle', mode: 'trail' }], NOW + 20);
    assert.deepEqual(own.body.results[0].result, { gone: true });
    assert.equal(own.body.save.battle.helper, undefined);
    assert.equal(own.body.save.battle.sides[0][HELPER_SLOT].cardId, 'reef_crab');
    assert.equal(await w.db.lendWin(friendHandle('ana'), 'ana', 'Ana', weekKey(NOW), weekWins()), false);
    // Ben took it; then Ana's fox is no longer hers (fed, sold, traded): his fight starts without it, and it went home
    await w.send('ben', [{ type: 'lendTake', to: friendHandle('ana') }], NOW + 30);
    w.edit('ana', (sv, v) => { if ('cards' in sv) delete sv.cards[FOX]; else delete v.saveCards.ana[FOX]; });
    const r = await w.send('ben', [{ type: 'startBattle', mode: 'daily' }], NOW + 40);
    assert.deepEqual(r.body.results[0].result, { gone: true });
    assert.equal(r.body.save.lend.take, null);
    assert.equal(r.body.save.battle.sides[0][HELPER_SLOT].cardId, 'reef_crab');
    // a guest can take nothing (the server finds nothing for them)
    await w.make('guest-2', 'G', 4);
    await w.send('guest-2', [{ type: 'lendTake', to: friendHandle('ana') }], NOW + 50);
    const gs = await w.send('guest-2', [{ type: 'startBattle', mode: 'trail' }], NOW + 60);
    assert.equal(gs.body.save.battle.helper, undefined);
});

test('server: what friends see changes with the helper (a new level, gear, none lent); a friend not seen lately is not listed', async (t) => {
    t.after(() => { setLiveOff([]); forgetSwitches(); });
    forgetSwitches();
    const w = world();
    await w.make('ana', 'Ana', 1);
    await w.make('ben', 'Ben', 2);
    await w.one('ana', { type: 'lendSet', uid: FOX });
    await w.send('ana', [], NOW + 100);          // (the server looks at what it won: and writes the row again then)
    const at = w.get().lend.ana.at;
    assert.equal(at, NOW + 100);
    await w.send('ana', [], NOW + 150);
    assert.equal(w.get().lend.ana.at, at, 'nothing changed: not written again');
    // her fox's equipment goes to another slot's creature: friends see it without
    await w.send('ana', [{ type: 'setSquad', slot: 1, role: 'e', uid: uidOf(card(EQUIP, 1)) }], NOW + 200);
    assert.equal(w.get().lend.ana.helper.e, null);
    assert.equal((await w.one('ben', { type: 'lendLook' }, NOW + 300)).result.helpers[0].e, null);
    // she lends none: none to see
    await w.send('ana', [{ type: 'lendSet', uid: null }], NOW + 400);
    assert.equal(w.get().lend.ana.helper, null);
    assert.deepEqual((await w.one('ben', { type: 'lendLook' }, NOW + 500)).result.helpers, []);
    // lent again, and then not seen for longer than T.lend.seenDays: friends no longer find it
    await w.send('ana', [{ type: 'lendSet', uid: FOX }], NOW + 600);
    const later = NOW + (T.lend.seenDays + 1) * DAY;
    assert.deepEqual((await w.one('ben', { type: 'lendLook' }, later)).result.helpers, []);
});
