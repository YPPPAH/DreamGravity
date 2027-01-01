// Giant's Hollow (the switch 'hollow'): the Giant's own map under the River, the catapult the players build together, and
// swings together (js/game/giant.js; the server: server/play.js giantHit, giantBuild; the database: giant_parts, giant_hits.at).
import test from 'node:test';
import assert from 'node:assert/strict';
import { T } from '../js/data/tuning.js';
import { CARDS } from '../js/data/cards.js';
import { setFeature, setLiveOff, featureOn, STARTS_OFF, SWITCHES } from '../js/data/features.js';
import { catapultRows, catapultState, catapultGives, togetherWith, withTogether, boulderOf, boulderMost, giantFight } from '../js/game/giant.js';
import { applyOp, giantSquad } from '../js/game/ops.js';
import { newSave } from '../js/game/save.js';
import { heldOf } from '../js/game/cards.js';
import { playerXpFor, unlockLevel } from '../js/game/player.js';
import { worthOf } from '../js/game/town.js';
import { play, forgetSwitches } from '../server/play.js';
import { memoryDb } from '../server/memory-db.js';

const MON = Date.parse('2026-12-21T00:00:00Z');
const WEEK = '2026-12-21';
const ctxAt = (now) => ({ now, dateKey: new Date(now).toISOString().slice(0, 10) });
const ROWS = () => catapultRows();
const NEED = () => Object.fromEntries(ROWS().map((r) => [r.id, r.need]));

/** The Giant (and, with `hollow`, the Hollow) switched on for a test, and everything put back after. */
function on(t, { hollow = true, numbers = {} } = {}) {
    setFeature('giant', true);
    setLiveOff(hollow ? [] : ['hollow']);
    forgetSwitches();
    const was = structuredClone(T.giant);
    Object.assign(T.giant, numbers);
    t.after(() => {
        setFeature('giant', true);
        setLiveOff(STARTS_OFF);
        forgetSwitches();
        for (const k of Object.keys(T.giant)) delete T.giant[k];
        Object.assign(T.giant, was);
    });
}

/** A save at the Forest's level, a squad of three and `stock` materials ({ id: n }). */
function ready(stock = {}) {
    let s = newSave(5, MON);
    s = applyOp(s, { type: 'openPack', pack: 'starter' }, ctxAt(MON)).save;
    s = applyOp(s, { type: 'autoSquad' }, ctxAt(MON)).save;
    s.player = { ...s.player, xp: playerXpFor(unlockLevel('hollow')) };
    s.stacks = { ...(s.stacks || {}), ...stock };
    return s;
}

/** The shared world of a few players, with the stand-in database; `hollow`: the owner has switched the Hollow on. */
function world({ hollow = true } = {}) {
    let value = null;
    const store = { get: () => value, set: (v) => { value = structuredClone(v); } };
    const db = memoryDb(store);
    if (hollow) store.set({ switches: { hollow: { off: false, at: MON } } });
    let seeds = 900;
    const send = (user, ops, now, verified = true) => play({ user, verified, ops, db, now, seed: () => seeds++ });
    const join = async (user, now = MON + 1000, stock = {}) => {
        await send(user, [{ type: 'openPack', pack: 'starter' }], now);
        const v = structuredClone(value);
        const s = v.saves[user].data;
        s.player = { xp: playerXpFor(30) };
        s.packs.starter = 2;
        s.stacks = { ...(s.stacks || {}), ...stock };
        store.set(v);
        await send(user, [{ type: 'openPack', pack: 'starter' }, { type: 'openPack', pack: 'starter' }, { type: 'autoSquad' },
            { type: 'setProfile', name: user[0].toUpperCase() + user.slice(1) }], now);
    };
    const swing = async (user, now) => (await send(user, [{ type: 'giantHit' }], now)).body;
    const give = async (user, items, now) => (await send(user, [{ type: 'giantBuild', items }], now)).body;
    const look = async (user, now) => (await send(user, [{ type: 'giantLook' }], now)).body.results[0].result;
    return { db, store, send, join, swing, give, look, data: () => value };
}

test('the switch: Giant\'s Hollow starts off, till the owner switches it on (its SQL first); its move is the catapult\'s', () => {
    const w = SWITCHES.find((x) => x.id === 'hollow');
    assert.ok(w && w.start === 'off' && w.covers.includes('hollow'));
    assert.ok(STARTS_OFF.includes('hollow'));
    assert.ok(w.ops({ type: 'giantBuild' }) && !w.ops({ type: 'giantHit' }), 'a swing is the Giant\'s own (it stands in the Forest while this is off)');
    // (the server counts it off till the switches table has a row with it on: tests/switches.test.js, server/play.js offNow)
});

test('the catapult: everybody\'s pieces in the same counts, no more than a row asks; built when every row is full; its picture grows with it', (t) => {
    on(t);
    const rows = ROWS();
    assert.ok(rows.length >= 3 && rows.every((r) => CARDS[r.id]?.kind === 'material'), 'materials of the game');
    const empty = catapultState([], 'ana');
    assert.deepEqual([empty.built, empty.stage, empty.pct, empty.builders], [false, 0, 0, []]);
    assert.deepEqual(empty.rows.map((r) => [r.id, r.got, r.need]), rows.map((r) => [r.id, 0, r.need]));
    // two players' pieces of the same row add up; another player's own count is theirs; an unknown item is left out
    const [a, b] = rows;
    const st = catapultState([['ana', 'Ana', a.id, 3], ['ben', 'Ben', a.id, 4], ['ben', 'Ben', b.id, 1], ['ben', 'Ben', 'gold_nugget', 9]], 'ana');
    assert.deepEqual(st.rows.find((r) => r.id === a.id), { id: a.id, need: a.need, got: 7, mine: 3 });
    assert.deepEqual(st.builders, [{ name: 'Ben', n: 5, me: false }, { name: 'Ana', n: 3, me: true }], 'the most pieces first, mine marked, no account named');
    assert.ok(st.builders.every((x) => !('user' in x)));
    // the picture: by the share of its worth given (as the town's), whole only when every row is full
    const all = rows.reduce((s, r) => s + r.need * worthOf(r.id), 0);
    const upTo = (share) => {
        const out = [];
        let left = all * share;
        for (const r of rows) { const n = Math.min(r.need, Math.floor(left / worthOf(r.id))); if (n > 0) out.push(['ana', 'Ana', r.id, n]); left -= n * worthOf(r.id); }
        return out;
    };
    assert.equal(catapultState(upTo(0.2)).stage, 0);
    assert.equal(catapultState(upTo(T.giant.catapult.stages[0] / 100 + 0.02)).stage, 1);
    assert.equal(catapultState(upTo(T.giant.catapult.stages[1] / 100 + 0.02)).stage, 2);
    const nearly = rows.map((r, i) => ['ana', 'Ana', r.id, i === 0 ? r.need - 1 : r.need]);
    assert.deepEqual([catapultState(nearly).built, catapultState(nearly).stage], [false, 2], 'one piece short: not built');
    assert.ok(catapultState(nearly).pct < 100);
    const full = rows.map((r) => ['ana', 'Ana', r.id, r.need + 5]);
    assert.deepEqual([catapultState(full).built, catapultState(full).stage, catapultState(full).pct], [true, 3, 100]);
    assert.ok(catapultState(full).rows.every((r) => r.got === r.need), 'counted up to what a row asks');
    // what a give may ask
    assert.deepEqual(catapultGives({ [a.id]: 2, [b.id]: 0 }), { [a.id]: 2 });
    assert.throws(() => catapultGives({ gold_nugget: 1 }), /does not take that/);
    assert.throws(() => catapultGives({ [a.id]: 1.5 }), /not a number/);
    assert.throws(() => catapultGives({ [a.id]: T.giant.catapult.most + 1 }), /not a number/);
    assert.throws(() => catapultGives({ [a.id]: 0 }), /Pick what to give/);
    assert.throws(() => catapultGives([1]), /Pick what to give/);
});

test('swings together: within the window of another player\'s last swing, never one\'s own, the latest one counted', () => {
    const ms = T.giant.together.ms;
    const now = MON + 10 * ms;
    const by = (rows) => rows.map(([user, name, at]) => ({ user, name, n: 1, at }));
    assert.deepEqual(togetherWith(by([['ben', 'Ben', now - ms + 1000]]), 'ana', now), { name: 'Ben', at: now - ms + 1000 });
    assert.deepEqual(togetherWith(by([['ben', 'Ben', now - ms]]), 'ana', now), { name: 'Ben', at: now - ms }, 'the window\'s very end still counts');
    assert.equal(togetherWith(by([['ben', 'Ben', now - ms - 1]]), 'ana', now), null, 'a moment later, not');
    assert.equal(togetherWith(by([['ana', 'Ana', now - 1000]]), 'ana', now), null, 'one\'s own swing is no friend\'s');
    assert.equal(togetherWith(by([['ben', 'Ben', now + 5000]]), 'ana', now), null, 'none from the future');
    assert.equal(togetherWith(by([['ben', 'Ben', null]]), 'ana', now), null, 'a swing of before its time was noted');
    assert.equal(togetherWith([], 'ana', now), null);
    assert.deepEqual(togetherWith(by([['ben', 'Ben', now - 30000], ['cy', 'Cy', now - 5000], ['ana', 'Ana', now - 1000]]), 'ana', now).name, 'Cy', 'the latest of the others');
    // what it does: the squad's damage, T.giant.together.pct higher
    const u = { cardId: 'ember_fox', dmg: 100, maxHp: 50, passives: [] };
    assert.equal(withTogether(u).dmg, Math.round(100 * (100 + T.giant.together.pct) / 100));
    assert.equal(withTogether(null), null);
    assert.equal(T.giant.together.pct, 25);
    // the boulder: 1% of the Giant's whole health (a flat 300 till 0.49.0: the owner's "% damage"), no more than it has
    // left after the squad
    assert.equal(T.giant.catapult.boulderPct, 1);
    assert.equal(boulderMost(157500), 1575);
    assert.equal(boulderMost(50), 1, 'one at least');
    assert.equal(boulderOf(100000, 1000, 157500), 1575);
    assert.equal(boulderOf(1100, 1000, 157500), 100);
    assert.equal(boulderOf(1000, 1000, 157500), 0);
});

test('the move: giving to the catapult; off with the switch, closed below the Forest\'s level; only what the server took leaves the save', (t) => {
    const [a, b] = ROWS();
    const s = ready({ [a.id]: 10, [b.id]: 2 });
    on(t, { hollow: false });
    assert.throws(() => applyOp(s, { type: 'giantBuild', week: WEEK, items: { [a.id]: 1 } }, ctxAt(MON)), /Giant’s Hollow is temporarily unavailable/);
    setLiveOff([]);
    assert.ok(featureOn('hollow'));
    const low = { ...s, player: { ...s.player, xp: 0 } };
    assert.throws(() => applyOp(low, { type: 'giantBuild', week: WEEK, items: { [a.id]: 1 } }, ctxAt(MON)), /opens at level/);
    assert.throws(() => applyOp(s, { type: 'giantBuild', week: WEEK, items: { [a.id]: 11 } }, ctxAt(MON)), /You have 10/);
    // (to the Giant the server says stands: none named, none given to)
    assert.throws(() => applyOp(s, { type: 'giantBuild', items: { [a.id]: 1 } }, ctxAt(MON)), /The catapult cannot be reached now/);
    // asked first (what the server gives on), then made with what it took
    assert.deepEqual(applyOp(s, { type: 'giantBuild', week: WEEK, items: { [a.id]: 4, [b.id]: 2 } }, ctxAt(MON)).result, { week: WEEK, asked: { [a.id]: 4, [b.id]: 2 } });
    const r = applyOp(s, { type: 'giantBuild', week: WEEK, items: { [a.id]: 4, [b.id]: 2 }, used: { [a.id]: 3, [b.id]: 9, gold_nugget: 5 } }, ctxAt(MON));
    assert.deepEqual(r.result, { week: WEEK, used: { [a.id]: 3, [b.id]: 2 }, pieces: 5 }, 'no more than asked, nothing not asked');
    assert.deepEqual([heldOf(r.save, a.id), heldOf(r.save, b.id)], [7, 0]);
    assert.throws(() => applyOp(s, { type: 'giantBuild', week: WEEK, items: { [a.id]: 4 }, used: {} }, ctxAt(MON)), /has all it needs of that/);
    // a swing the server says came together, with a boulder: the page plays the same fight, harder
    const hit = { week: WEEK, left: 50000, used: 10, total: 10, hp: 50000, fell: false };
    const plain = applyOp(s, { type: 'giantHit', hit, luck: [0.5] }, ctxAt(MON + 5)).result;
    const with_ = applyOp(s, { type: 'giantHit', hit: { ...hit, together: true, friend: 'Ben', boulder: 500 }, luck: [0.5] }, ctxAt(MON + 5)).result;
    assert.deepEqual([plain.together, plain.boulder, with_.together, with_.friend, with_.boulder], [false, 0, true, 'Ben', 500]);
    assert.deepEqual(with_.sides[0].map((u) => u && u.dmg), plain.sides[0].map((u) => u && withTogether(u).dmg), 'its squad hits harder');
    const big = applyOp(s, { type: 'giantHit', hit: { ...hit, boulder: 99999 }, luck: [0.5] }, ctxAt(MON + 5)).result;
    assert.equal(big.boulder, boulderMost(hit.hp), 'never a bigger boulder than the catapult throws: its share of the Giant');
});

test('the server: the Hollow off, the Giant is as before (no catapult, no swings together); the catapult cannot be given to', async (t) => {
    on(t, { hollow: false });
    const [a] = ROWS();
    const w = world({ hollow: false });
    for (const u of ['ana', 'ben']) await w.join(u, MON + 1000, { [a.id]: 20 });
    const given = await w.give('ana', { [a.id]: 5 }, MON + 2000);
    assert.match(given.results[0].error, /Giant’s Hollow is temporarily unavailable/);
    assert.ok(given.off.includes('hollow'), 'every answer says it is off');
    await w.swing('ana', MON + 3000);
    const b = (await w.swing('ben', MON + 4000)).results[0].result;
    assert.deepEqual([b.together, b.boulder], [false, 0], 'close after Ana, but the Hollow is off');
});

test('the server: the Hollow on, everybody builds one catapult; built, every swing that week throws a boulder; swings close together hit harder', async (t) => {
    on(t);
    const rows = ROWS();
    const [a, b] = rows;
    const w = world();
    const stock = Object.fromEntries(rows.map((r) => [r.id, r.need + 10]));
    for (const u of ['ana', 'ben', 'cy']) await w.join(u, MON + 1000, stock);
    // two players' pieces in one count; the last pieces only as many as are still asked
    const g1 = await w.give('ana', { [a.id]: a.need - 2 }, MON + 2000);
    assert.ok(!g1.off.includes('hollow'), 'switched on by the owner');
    assert.deepEqual(g1.results[0].result.used, { [a.id]: a.need - 2 });
    assert.equal(heldOf(g1.save, a.id), 12);
    const g2 = await w.give('ben', { [a.id]: 5, [b.id]: 1 }, MON + 3000);
    assert.deepEqual(g2.results[0].result.used, { [a.id]: 2, [b.id]: 1 }, 'only the two still asked');
    assert.equal(heldOf(g2.save, a.id), a.need + 10 - 2, 'the rest stays with the player');
    const cat = g2.results[0].result.catapult;
    assert.deepEqual([cat.built, cat.rows.find((r) => r.id === a.id).got, cat.rows.find((r) => r.id === a.id).mine], [false, a.need, 2]);
    const full = await w.give('cy', { [a.id]: 1 }, MON + 3500);
    assert.match(full.results[0].error, /has all it needs of that/);
    assert.equal(heldOf(full.save, a.id), a.need + 10, 'nothing taken');
    // not built yet: a swing throws no boulder
    const first = (await w.swing('ana', MON + 4000)).results[0].result;
    assert.deepEqual([first.boulder, first.together], [0, false], 'the first swing of all: nobody to swing with');
    // ben within the window of ana's swing: together, ana named; his fight is the harder one
    const benAt = MON + 4000 + T.giant.together.ms;
    const benBody = await w.swing('ben', benAt);
    const ben = benBody.results[0].result;
    assert.deepEqual([ben.together, ben.friend], [true, 'Ana']);
    assert.deepEqual(ben.sides[0].map((u) => u && u.dmg), giantSquad(benBody.save, benAt).map((u) => u && withTogether(u).dmg), 'each creature hits harder');
    assert.equal(giantFight({ seed: ben.seed, squad: ben.sides[0], left: ben.left }).dealt, ben.dealt, 'the page plays the fight the server counted');
    // ana again at once: ben's swing was just now, so hers comes together too; her own last one does not count
    const ana2 = (await w.swing('ana', MON + 4000 + T.giant.together.ms + 500)).results[0].result;
    assert.deepEqual([ana2.together, ana2.friend], [true, 'Ben']);
    // cy long after: alone
    const cy = (await w.swing('cy', MON + 4000 + 3 * T.giant.together.ms)).results[0].result;
    assert.equal(cy.together, false);
    assert.equal(w.data().giant[WEEK].by.ben.n, ben.dealt, 'what the server counted');
    // the rest of the catapult, everybody's: built
    const rest = Object.fromEntries(rows.slice(1).map((r) => [r.id, r.need - (r.id === b.id ? 1 : 0)]));
    const done = await w.give('cy', rest, MON + 5 * T.giant.together.ms);
    assert.ok(done.results[0].result.catapult.built);
    const look = await w.look('ben', MON + 5 * T.giant.together.ms + 1000);
    assert.ok(look.catapult.built && look.catapult.stage === 3);
    assert.deepEqual(look.catapult.builders.map((x) => x.name).sort(), ['Ana', 'Ben', 'Cy']);
    assert.equal(look.last.name, 'Cy', 'the latest swing of another, for the page\'s "+25%"');
    assert.equal((await w.look('cy', MON + 5 * T.giant.together.ms + 1000)).last.name, 'Ana', '(not one\'s own: Cy\'s was the latest, Ana\'s the one before)');
    // built: the next swing (anybody's) throws a boulder after the fight, counted as theirs
    const before = w.data().giant[WEEK].dealt;
    const bo = (await w.swing('ben', MON + 6 * T.giant.together.ms)).results[0].result;
    assert.equal(bo.boulder, Math.min(boulderMost(bo.hp), bo.left - giantFight({ seed: bo.seed, squad: bo.sides[0], left: bo.left }).dealt), '1% of the Giant, or what the fight left');
    assert.equal(w.data().giant[WEEK].dealt - before, bo.dealt, 'the fight and the boulder, counted together');
    const fight = giantFight({ seed: bo.seed, squad: bo.sides[0], left: bo.left });
    assert.equal(bo.dealt, fight.dealt + bo.boulder, 'the page plays the same fight; the boulder on top');
});

test('the server: a boulder that empties the bar fells the Giant; the next Giant, a new catapult to be built', async (t) => {
    // (its boulder half the Giant's health here, 300 of 600 as the flat boulder was till 0.49.0: 1% would take 6 a swing)
    on(t, { numbers: { least: 600, start: 0, catapult: { ...T.giant.catapult, boulderPct: 50 } } });
    const rows = ROWS();
    const w = world();
    const stock = Object.fromEntries(rows.map((r) => [r.id, r.need]));
    await w.join('ana', MON + 1000, stock);
    await w.join('ben', MON + 1000);
    await w.give('ana', Object.fromEntries(rows.map((r) => [r.id, r.need])), MON + 2000);
    // a Giant of 600 health: the squad leaves some of it, the boulder takes the rest (or the squad does it all)
    let fell = false, boulder = 0;
    for (let i = 0; i < 6 && !fell; i++) {
        const r = (await w.swing(i % 2 ? 'ben' : 'ana', MON + 3000 + i * 100 + Math.floor(i / 2) * 86400000)).results[0];
        assert.ok(!r.error, r.error);
        fell = r.result.fell;
        boulder += r.result.boulder;
        assert.ok(r.result.dealt <= r.result.left, 'never more than it has left');
    }
    assert.ok(fell && boulder > 0);
    const g = w.data().giant[WEEK];
    assert.equal(g.dealt, g.hp);
    // while it is down, nothing is given to a catapult; the next Giant, a day after, has a new one
    const down = await w.give('ben', { [rows[0].id]: 1 }, g.fellAt + 1000);
    assert.match(down.results[0].error, /The Giant is down\. Build the catapult when the next one comes\./);
    const next = await w.look('ana', g.fellAt + T.giant.rest + 1000);
    assert.equal(next.fell, false);
    assert.deepEqual([next.catapult.built, next.catapult.stage, next.catapult.pct], [false, 0, 0], 'a new Giant, a new catapult');
});

test('the page: the catapult as last heard, its picture by stage, and its mark over the map while a held piece is wanted', async () => {
    const { catapultNow, takeCatapult, catapultSprite, catapultInfo, forgetCatapult } = await import('../js/ui/hollow.js');
    const { SCENES, sceneOpen } = await import('../js/ui/scenes.js');
    forgetCatapult();
    const week = '2026-12-21';
    assert.equal(catapultNow(), null);
    const c = catapultState([['f-ana', 'Ana', 'wood_log', 20]], 'me');
    takeCatapult(c, week);
    assert.equal(catapultNow(), c, 'the standing Giant\u2019s, as the server last said (a new Giant: its own, at the next look)');
    takeCatapult({ nonsense: 1 }, week);
    assert.equal(catapultNow(), c, 'what is not one is left out');
    // its pictures: a stage each, the season's, within the four
    const stages = SCENES.hollow.places.catapult.stages;
    assert.equal(stages.length, 4);
    assert.deepEqual([0, 1, 2, 3, 9, -1].map(catapultSprite), [stages[0], stages[1], stages[2], stages[3], stages[3], stages[0]]);
    // over the map: the mark while a piece held is still wanted
    const s = newSave();
    assert.equal(catapultInfo(s).catapult.plate, null, 'nothing held');
    s.stacks = { wood_log: 3 };
    assert.deepEqual(catapultInfo(s).catapult.plate, { mark: 'alert' });
    takeCatapult(catapultState(ROWS().map((r) => ['f-ana', 'Ana', r.id, r.need]), 'me'), week);
    assert.equal(catapultInfo(s).catapult.plate, undefined, 'built: no mark');
    forgetCatapult();
    // the Hollow opens at a level of its own (17 since 0.48.27; with the Forest before), while the Giant and the switch are on
    setFeature('giant', true);
    setLiveOff([]);
    try {
        const young = newSave(), old = newSave(), forester = newSave();
        old.player = { ...old.player, xp: playerXpFor(unlockLevel('hollow')) };
        forester.player = { ...forester.player, xp: playerXpFor(unlockLevel('forest')) };
        assert.deepEqual([sceneOpen(young, 'hollow'), sceneOpen(forester, 'hollow'), sceneOpen(forester, 'forest'), sceneOpen(old, 'hollow')], [false, false, true, true]);
        assert.equal(sceneOpen({ ...forester, player: { ...forester.player, kept: ['hollow'] } }, 'hollow'), true, 'kept from before the levels moved');
        setLiveOff(['hollow']);
        assert.equal(sceneOpen(old, 'hollow'), false, 'switched off');
        setLiveOff([]);
        setFeature('giant', false);
        assert.equal(sceneOpen(old, 'hollow'), false, 'no Giant, no Hollow');
    } finally {
        setFeature('giant', true);
        setLiveOff(STARTS_OFF);
    }
});
