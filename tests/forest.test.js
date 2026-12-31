// The Forest: shared wild creatures fought with one creature, loot that falls with the player's level,
// and a boss that a party of players fights together.
import test from 'node:test';
import assert from 'node:assert/strict';
import { T } from '../js/data/tuning.js';
import { CARDS } from '../js/data/cards.js';
import { applyOp, mintPlan } from '../js/game/ops.js';
import { newSave, migrate, validate, SAVE_VERSION } from '../js/game/save.js';
import { playerXpFor, unlockLevel, playerLevel } from '../js/game/player.js';
import { SPOTS, wildAt, grassWild, ringLevels, buddyLevel, standing, buddyOf, fallingPct, forestFight, bossTurn, bossDue, bossOf, bossAt, bossById, bossState, bossFight, bossUnit, tierHasCreatures } from '../js/game/forest.js';
import { play } from '../server/play.js';
import { mint, unitOf, xpCapOf, isStack } from '../js/game/cards.js';
import { makeRng } from '../js/game/rng.js';
import { memoryDb } from '../server/memory-db.js';
import { setFeature } from '../js/data/features.js';

const NOW = 1_800_000_000_000;
const ctx = { now: NOW, dateKey: '2027-01-15' };
const op = (s, o, c = ctx) => applyOp(s, o, c);

/** A save at the Forest's level, with a squad of three from two Starter Packs. */
function ready(seed = 7, level = unlockLevel('forest')) {
    let s = newSave(seed, 0);
    s.packs.starter = 2;
    s = op(s, { type: 'openPack', pack: 'starter' }).save;
    s = op(s, { type: 'openPack', pack: 'starter' }).save;
    s = op(s, { type: 'autoSquad' }).save;
    s.player = { xp: playerXpFor(level) };
    return s;
}

test('the Forest\'s spots: three rings, stronger inwards, each spot the same creature for everybody', () => {
    assert.equal(SPOTS.length, T.forest.rings.reduce((n, r) => n + r.spots, 0));
    for (const ring of T.forest.rings) for (const r of Object.keys(ring.tiers)) assert.ok(tierHasCreatures(r), r);
    for (const { spot, ring } of SPOTS) {
        const [lo, hi] = T.forest.rings[ring].levels;
        for (let gen = 0; gen < 20; gen++) {
            const w = wildAt(spot, gen);
            assert.deepEqual(wildAt(spot, gen), w, 'the same every time it is asked');
            assert.ok(w.level >= lo && w.level <= hi && w.unit.level === w.level, `${spot}/${gen}: level ${w.level}`);
            assert.ok(Object.keys(T.forest.rings[ring].tiers).includes(CARDS[w.id].rarity));
        }
    }
    const kinds = new Set(Array.from({ length: 40 }, (_, gen) => wildAt(0, gen).id));
    assert.ok(kinds.size > 10, 'a spot gets a different creature after each fight');
    assert.equal(wildAt(SPOTS.length, 0), null);
    assert.equal(wildAt(0, -1), null);
    // a fought spot stands empty until its creature comes back
    assert.deepEqual(standing(3, undefined, NOW), wildAt(3, 0));
    assert.equal(standing(3, { gen: 1, back: NOW + 1 }, NOW), null);
    assert.deepEqual(standing(3, { gen: 1, back: NOW }, NOW), wildAt(3, 1));
});

test('the creature brought: the one picked at the Camp, else the squad\'s first, with what it carries', () => {
    let s = ready();
    const first = s.squad[0];
    assert.deepEqual(buddyOf(s), { c: first.c, e: first.e, b: first.b });
    const other = s.squad[2].c;
    s = op(s, { type: 'forestBuddy', uid: other }).save;
    assert.equal(buddyOf(s).c, other);
    assert.throws(() => op(s, { type: 'forestBuddy', uid: 'nope#1' }), /Pick one of your creatures/);
    assert.equal(buddyOf(s, [other]).c, first.c, 'one away on an expedition stays home');
    const empty = newSave(1, 0);
    assert.equal(buddyOf(empty), null);
});

test('a wild fight: only once the server took the creature, loot on a win, nothing on a loss', (t) => {
    // (the spots' creatures of before: only while the tall grass is off, js/data/features.js)
    setFeature('grass', false);
    t.after(() => setFeature('grass', true));
    const s = ready();
    const shut = ready(7, unlockLevel('forest') - 1);
    assert.throws(() => op(shut, { type: 'forestFight', spot: 0, gen: 0, taken: true }), /The Forest opens at level/);
    assert.throws(() => op(s, { type: 'forestFight', spot: 0, gen: 0 }), /not there any more/, 'the browser alone cannot play one');
    assert.throws(() => op(s, { type: 'forestFight', spot: 999, gen: 0, taken: true }), /no such creature/);
    let wins = 0;
    let losses = 0;
    let cur = s;
    for (let spot = 0; spot < 14; spot++) {
        const counts = mintPlan(cur, { type: 'forestFight', spot, gen: 0 });
        const r = op(cur, { type: 'forestFight', spot, gen: 0, taken: true });
        const res = r.result;
        assert.equal(r.save.counters.forest, cur.counters.forest + 1);
        if (res.won) {
            wins++;
            assert.ok(res.coins > 0 && r.save.coins === cur.coins + res.coins);
            assert.equal(res.cards.filter((c) => c.uid).length, counts.length, 'the numbered cards made are the ones the server fetched numbers for');
            assert.ok(res.cards.every((c) => (c.uid ? !isStack(r.save.cards[c.uid].id) : isStack(c.id) && r.save.stacks[c.id] > 0)), 'materials: onto their count, with no number');
            assert.ok(r.save.player.xp > cur.player.xp, 'a win gives the player XP');
        } else {
            losses++;
            assert.deepEqual([res.coins, res.pack, res.cards, r.save.coins, counts], [0, null, [], cur.coins, []], 'the creature escaped: nothing');
        }
        assert.ok(Number.isInteger(res.seed) && res.sides.length === 2, 'what others need to watch the fight');
        cur = r.save;
    }
    assert.ok(wins > 0 && wins + losses === 14, `${wins} won, ${losses} lost`);
});

test('tall grass: a creature of its ring jumps out, only the player\'s, one every little while; fought and paid as one of a spot', () => {
    const s = ready();
    const G = T.forest.grass;
    for (let ring = 0; ring < T.forest.rings.length; ring++) {
        const [lo, hi] = T.forest.rings[ring].levels;
        for (let no = 0; no < 20; no++) {
            const w = grassWild(s.seed, no, ring);
            assert.deepEqual(grassWild(s.seed, no, ring), w, 'the same every time it is asked');
            assert.ok(w.level >= lo && w.level <= hi && Object.keys(T.forest.rings[ring].tiers).includes(CARDS[w.id].rarity), `${ring}/${no}`);
        }
    }
    assert.notDeepEqual(grassWild(1, 0, 0).id === grassWild(2, 0, 0).id && grassWild(1, 1, 0).id === grassWild(2, 1, 0).id ? 'same' : 'differs', 'same', 'each player meets their own');
    assert.equal(grassWild(s.seed, 0, 9), null);
    assert.throws(() => op(ready(7, unlockLevel('forest') - 1), { type: 'forestGrass', ring: 0 }), /The Forest opens at level/);
    assert.throws(() => op(s, { type: 'forestGrass', ring: 7 }), /no such grass/);
    const counts = mintPlan(s, { type: 'forestGrass', ring: 0 });
    const r = op(s, { type: 'forestGrass', ring: 0 });
    assert.equal(r.save.counters.forest, s.counters.forest + 1);
    assert.equal(r.save.forest.grassAt, NOW);
    assert.equal(r.result.sides[1][0].cardId, grassWild(s.seed, s.counters.forest, 0).id, 'the creature fought is the one of that fight');
    if (r.result.won) assert.equal(r.result.cards.filter((c) => c.uid).length, counts.length);
    assert.throws(() => op(r.save, { type: 'forestGrass', ring: 0 }, { ...ctx, now: NOW + G.gapMs - 1 }), /Nothing stirs/, 'not again so soon');
    const again = op(r.save, { type: 'forestGrass', ring: 2 }, { ...ctx, now: NOW + G.gapMs });
    assert.equal(again.save.counters.forest, s.counters.forest + 2);
    // no creature stands in the spots of before: they are all in the grass
    assert.throws(() => op(s, { type: 'forestFight', spot: 0, gen: 0, taken: true }), /hide in the tall grass/);
});

test('the inner ring goes up with the creature brought (rule 16): from 12 below it to 2 above, never under its own levels', () => {
    assert.deepEqual(ringLevels(2, 0), [25, 40], 'no creature: as it always was');
    assert.deepEqual(ringLevels(2, 28), [25, 40]);
    assert.deepEqual(ringLevels(2, 44), [32, 46]);
    assert.deepEqual(ringLevels(2, 70), [58, 72]);
    assert.deepEqual([ringLevels(0, 70), ringLevels(1, 70)], [T.forest.rings[0].levels, T.forest.rings[1].levels], 'the outer rings stay');
    for (let no = 0; no < 200; no++) {
        const w = grassWild(5, no, 2, false, 60);
        assert.ok(w.level >= 48 && w.level <= 62, `${no}: ${w.level}`);
    }
    // the server rolls it with the level of the creature the save brings
    const s = ready();
    const L = buddyLevel(s);
    assert.ok(L > 0);
    const r = op(s, { type: 'forestGrass', ring: 2 });
    assert.equal(r.result.sides[1][0].cardId, grassWild(s.seed, s.counters.forest, 2, false, L).id);
});

test('wild loot: coins by the creature\'s level; Materials and packs best in an even fight, lower when picking on smaller ones', () => {
    // by how far the player's creature is above the wild one: no higher pays in full, and never under `min`
    assert.deepEqual([-10, 0, 5, 10, 40].map((over) => fallingPct(T.forest.junk, over)), [40, 40, 37.5, 35, 25]);
    assert.deepEqual([-10, 0, 5, 10, 40].map((over) => fallingPct(T.forest.pack, over)), [8, 8, 7.5, 7, 5]);
    const share = (over) => {
        const save = ready(3, 20);
        const got = { fights: 0, junk: 0, packs: {}, charms: 0 };
        for (let no = 0; no < 6000; no++) {
            const wild = wildAt(no % SPOTS.length, no);
            const unit = { cardId: 'x', name: 'Strong', element: 'fire', level: wild.level + over, dmg: 9999, maxHp: 99999, cost: 9, ability: CARDS.ember_fox.ability, passives: [] };
            const f = forestFight({ save, wild, unit, no, serials: {}, now: 0 });
            assert.ok(f.won);
            got.fights++;
            got.junk += f.junk.length;
            got.charms += f.charm ? 1 : 0;
            if (f.pack) got.packs[f.pack] = (got.packs[f.pack] || 0) + 1;
            assert.equal(f.coins, Math.round(T.forest.coinBase + T.forest.coinPerLevel * wild.level));
            if (f.pack) assert.equal(f.pack, T.forest.packs.find((p) => wild.level < p.below).pack, 'the pack goes by the creature\'s level');
            for (const id of f.junk) assert.equal(CARDS[id].element, CARDS[wild.id].element, 'the material of its element');
        }
        return got;
    };
    const even = share(0);
    const bully = share(30);
    const F = T.forest, near = (got, want, by) => Math.abs(got - want) < by;
    assert.ok(near(even.junk / even.fights * 100, fallingPct(F.junk, 0), 3), JSON.stringify(even));
    assert.ok(near(bully.junk / bully.fights * 100, fallingPct(F.junk, 30), 3), JSON.stringify(bully));
    const packs = (g) => Object.values(g.packs).reduce((a, b) => a + b, 0) / g.fights * 100;
    assert.ok(near(packs(even), fallingPct(F.pack, 0), 1.2) && near(packs(bully), fallingPct(F.pack, 30), 1.2), `${packs(even)} / ${packs(bully)}`);
    assert.deepEqual(Object.keys(even.packs).sort(), ['advanced', 'beginner', 'starter']);
    // a Forge Charm, by the same level gap
    assert.ok(near(even.charms / even.fights * 100, F.charm.pct, 1.5) && near(bully.charms / bully.fights * 100, fallingPct(F.charm, 30), 1.5), `${even.charms} / ${bully.charms}`);
});

test('a version 12 save: brought nobody to the Forest yet', () => {
    const v12 = { ...structuredClone(ready()), v: 12 };
    delete v12.forest;
    delete v12.counters.forest;
    const up = migrate(JSON.stringify(v12));
    assert.equal(up.v, SAVE_VERSION);
    assert.deepEqual([up.forest, up.counters.forest], [{ buddy: null, claimed: [], joined: null, grassAt: 0, fought: null }, 0]);
    const odd = structuredClone(up);
    odd.forest = { buddy: 'nope#1', claimed: ['12.0', 'x', 5], joined: 'zz', grassAt: -5 };
    odd.counters.forest = -3;
    const fixed = validate(odd);
    assert.deepEqual([fixed.forest, fixed.counters.forest], [{ buddy: null, claimed: ['12.0'], joined: null, grassAt: 0, fought: null }, 0]);
});

test('the boss: out for half an hour, the next 40 minutes after it went, sooner for every Forest win', () => {
    const B = T.forest.boss;
    const r = bossTurn(null, NOW);
    assert.deepEqual(r, { n: 1, start: NOW, cut: 0 }, 'the first comes as soon as anybody looks');
    assert.deepEqual(bossAt(r, NOW + B.ms - 1), bossOf(r));
    assert.equal(bossAt(r, NOW + B.ms), null);
    assert.equal(bossTurn(r, NOW + B.ms + B.gapMs - 1), r, 'not due yet: nothing changes');
    assert.deepEqual(bossTurn(r, NOW + B.ms + B.gapMs + 5000), { n: 2, start: NOW + B.ms + B.gapMs, cut: 0 }, 'it came when it was due, not when somebody looked');
    // wins cut the wait, down to the least
    assert.equal(bossDue({ ...r, cut: 10 * B.cutMs }), NOW + B.ms + B.gapMs - 10 * B.cutMs);
    assert.equal(bossDue({ ...r, cut: 1e9 }), NOW + B.ms + B.minGapMs);
    // nobody looked for hours: it comes now, for its whole half hour
    const late = NOW + 10 * 3600e3;
    assert.deepEqual(bossTurn(r, late), { n: 2, start: late, cut: 0 });
    // which creature: from its number, the same for everybody
    for (let n = 1; n < 300; n++) {
        const b = bossById(`b${n}`);
        assert.deepEqual(bossById(b.id), b);
        assert.ok(Object.keys(B.tiers).includes(CARDS[b.cardId].rarity));
    }
    assert.equal(bossById('x'), null);
    assert.equal(bossById('493000'), null, 'a boss of the old clock is no boss now');
    assert.equal(bossUnit(bossOf(r)).level, B.level);
});

/** A creature of a tier at its level limit, with middle rolls: what a player who has played a while brings. */
function grown(id) {
    const card = mint(id, makeRng(1), 1, 0);
    for (const k of Object.keys(card.q)) card.q[k] = 50;
    card.xp = xpCapOf(card);
    return unitOf(card);
}

test('the boss takes a party: one alone loses, a full party of grown Rare and Superior creatures mostly wins', () => {
    const pool = Object.values(CARDS).filter((d) => d.kind === 'creature' && ['rare', 'superior'].includes(d.rarity)).map((d) => d.id);
    const bosses = Array.from({ length: 120 }, (_, i) => bossById(`b${i + 1}`));
    const won = { 1: 0, 2: 0, 3: 0 };
    bosses.forEach((boss, i) => {
        const units = [0, 1, 2].map((j) => grown(pool[(i * 7 + j * 13) % pool.length]));
        for (const n of [1, 2, 3]) if (bossFight(boss, 0, units.slice(0, n)).won) won[n]++;
    });
    const pct = (n) => Math.round(won[n] / bosses.length * 100);
    assert.ok(pct(1) <= 5, `one alone won ${pct(1)}%`);
    assert.ok(pct(2) < 45 && pct(3) >= 65, `two won ${pct(2)}%, three ${pct(3)}%`);
});

// ---------------------------------------------------------------- on the server, with the stand-in database

function world() {
    let value = null;
    const store = { get: () => value, set: (v) => { value = structuredClone(v); } };
    const db = memoryDb(store);
    let seeds = 300;
    const send = (user, ops, now = NOW) => play({ user, ops, db, now, seed: () => seeds++ });
    /** A player at the Forest's level with a squad. */
    const join = async (user, level = unlockLevel('forest')) => {
        await send(user, [{ type: 'openPack', pack: 'starter' }]);
        const v = structuredClone(value);
        v.saves[user].data.player = { xp: playerXpFor(level) };
        v.saves[user].data.packs.starter = 1;
        store.set(v);
        await send(user, [{ type: 'openPack', pack: 'starter' }, { type: 'autoSquad' }]);
    };
    return { db, store, send, join, data: () => value };
}

test('the server: a wild creature goes to the first who asks, and stands again 5 minutes later (the tall grass off)', async (t) => {
    setFeature('grass', false);
    t.after(() => setFeature('grass', true));
    const w = world();
    await w.join('ana');
    await w.join('ben');
    const look = (await w.send('ana', [{ type: 'forestLook' }])).body.results[0].result;
    assert.deepEqual(look.spots, {}, 'nobody has fought anything yet');
    const a = await w.send('ana', [{ type: 'forestFight', spot: 4, gen: 0 }]);
    assert.ok(!a.body.results[0].error, a.body.results[0].error);
    const b = await w.send('ben', [{ type: 'forestFight', spot: 4, gen: 0 }]);
    assert.equal(b.body.results[0].error, 'Someone else got to it first.');
    assert.equal(b.body.save.counters.forest, 0, 'and nothing happened to his game');
    const after = (await w.send('ben', [{ type: 'forestLook' }])).body.results[0].result;
    assert.deepEqual(after.spots['4'], { gen: 1, back: NOW + T.forest.respawnMs });
    // a win brings the next boss closer for everybody; a loss does not
    assert.equal(after.next.start, look.next.start - (a.body.results[0].result.won ? T.forest.boss.cutMs : 0));
    // the next creature of that spot: not before it stands there
    const early = await w.send('ben', [{ type: 'forestFight', spot: 4, gen: 1 }], NOW + T.forest.respawnMs - 1);
    assert.equal(early.body.results[0].error, 'Someone else got to it first.');
    const late = await w.send('ben', [{ type: 'forestFight', spot: 4, gen: 1 }], NOW + T.forest.respawnMs);
    assert.ok(!late.body.results[0].error);
    // a move that is not allowed takes no creature away from anybody
    const shut = world();
    await shut.join('cid', 1);
    const no = await shut.send('cid', [{ type: 'forestFight', spot: 2, gen: 0 }]);
    assert.match(no.body.results[0].error, /The Forest opens at level/);
    assert.deepEqual((await shut.send('cid', [{ type: 'forestLook' }])).body.results[0].result.spots, {});
    // what the browser sends besides the spot is not listened to
    const cheat = await w.send('ana', [{ type: 'forestFight', spot: 7, gen: 0, taken: true, serials: [1] }]);
    assert.ok(!cheat.body.results[0].error);
    const again = await w.send('ana', [{ type: 'forestFight', spot: 7, gen: 0, taken: true }]);
    assert.equal(again.body.results[0].error, 'Someone else got to it first.');
});

test('the server: a party joins the boss, the fight starts by itself, every member takes its loot once', async () => {
    const w = world();
    for (const u of ['ana', 'ben', 'cid', 'dan']) await w.join(u);
    const boss = (await w.send('ana', [{ type: 'forestLook' }])).body.results[0].result.boss;
    assert.equal(boss.id, 'b1');
    const t0 = boss.start + 1000;
    assert.match((await w.send('ana', [{ type: 'forestJoin', boss: 'b2' }], t0)).body.results[0].error, /not here/);
    assert.match((await w.send('ana', [{ type: 'forestJoin', boss: boss.id }], boss.end)).body.results[0].error, /not here/, 'nor after its half hour');
    const one = (await w.send('ana', [{ type: 'forestJoin', boss: boss.id }], t0)).body.results[0].result;
    assert.deepEqual(one.boss.attempts.map((a) => [a.attempt, a.members.length, a.startsAt]), [[0, 1, null]], 'one alone never fights it, not even when the boss\'s time is up');
    assert.equal(one.boss.attempts[0].members[0].me, true);
    const two = (await w.send('ben', [{ type: 'forestJoin', boss: boss.id }], t0 + 5000)).body.results[0].result;
    assert.equal(two.boss.attempts[0].startsAt, t0 + 5000 + T.forest.boss.waitMs);
    assert.equal(two.boss.attempts[0].members.filter((m) => m.me).length, 1, 'each sees only their own place marked');
    assert.ok(two.boss.attempts[0].members.every((m) => !('user' in m)), 'no account is named');
    const three = (await w.send('cid', [{ type: 'forestJoin', boss: boss.id }], t0 + 9000)).body.results[0].result;
    assert.deepEqual([three.boss.attempts[0].startsAt, three.boss.attempts[0].started], [t0 + 9000, true], 'a full party starts at once');
    // the fourth goes into the next attempt
    const four = (await w.send('dan', [{ type: 'forestJoin', boss: boss.id }], t0 + 9500)).body.results[0].result;
    const won = three.boss.attempts[0].won;
    if (won) assert.match((await w.send('dan', [{ type: 'forestJoin', boss: boss.id }], t0 + 9600)).body.results[0].error ?? 'beaten', /beaten/);
    else assert.deepEqual(four.boss.attempts.map((a) => a.members.length), [3, 1]);
    // everybody sees the same fight
    const units = three.boss.attempts[0].members.map((m) => m.unit);
    assert.equal(bossFight(boss, 0, units).won, won);
    // the loot: for the party only, once each, and only for a fight won
    const claim = (u) => w.send(u, [{ type: 'forestClaim', boss: boss.id, attempt: 0 }], t0 + 20000);
    assert.equal((await claim('dan')).body.results[0].error, 'You were not in that fight.');
    const a = await claim('ana');
    if (won) {
        const r = a.body.results[0].result;
        assert.ok([T.forest.boss.pack, T.forest.boss.rarer].includes(r.pack) && r.coins === T.forest.boss.coins && r.cards.length === T.forest.boss.junk);
        assert.equal((await claim('ana')).body.results[0].error, 'You already took what that fight gave.');
        assert.ok(!(await claim('ben')).body.results[0].error);
    } else {
        assert.equal(a.body.results[0].error, 'That fight was lost.');
    }
});

test('the server: a pair starts the fight a minute after the second joined, and nobody gets in late', async () => {
    const w = world();
    for (const u of ['ana', 'ben', 'cid']) await w.join(u);
    const boss = (await w.send('ana', [{ type: 'forestLook' }])).body.results[0].result.boss;
    const t0 = boss.start + 1000;
    await w.send('ana', [{ type: 'forestJoin', boss: boss.id }], t0);
    await w.send('ben', [{ type: 'forestJoin', boss: boss.id }], t0 + 1000);
    const late = (await w.send('cid', [{ type: 'forestJoin', boss: boss.id }], t0 + 1000 + T.forest.boss.waitMs)).body.results[0];
    const first = late.result ? late.result.boss.attempts[0] : null;
    if (late.result) {
        assert.deepEqual([first.members.length, first.started], [2, true], 'the minute was up: the pair fights alone');
        if (!first.won) assert.equal(late.result.boss.attempts[1].members.length, 1, 'and the late one waits for the next attempt');
    } else {
        assert.match(late.error, /beaten/);
    }
});

test('a boss fight claimed stays claimed: the save keeps it through loading (no loot again on a reload)', async () => {
    const { newSave, migrate } = await import('../js/game/save.js');
    const s = newSave(5, 1_800_000_000_000);
    s.forest.claimed = ['b12.0', 'b7.3', '15.2', 'junk', 'b.1'];
    const back = migrate(JSON.stringify(s));
    assert.deepEqual(back.forest.claimed, ['b12.0', 'b7.3', '15.2']);
    // and the move itself refuses the same fight again after the save went through the server's loading
    const { applyOp } = await import('../js/game/ops.js');
    assert.throws(() => applyOp(back, { type: 'forestClaim', boss: 'b12', attempt: 0, party: [{}] }, { now: 1_800_000_000_000, dateKey: '2027-02-01' }), /already took/);
});

test('the server: a party gathering when the boss\'s time is up fights it then, the fight is still told after, and a member who walked away is paid with a letter', async () => {
    const w = world();
    for (const u of ['ana', 'ben']) await w.join(u);
    const boss = (await w.send('ana', [{ type: 'forestLook' }])).body.results[0].result.boss;
    const t0 = boss.end - 20000;                     // the pair's minute would end after the boss's half hour
    await w.send('ana', [{ type: 'forestJoin', boss: boss.id }], t0);
    const two = (await w.send('ben', [{ type: 'forestJoin', boss: boss.id }], t0 + 1000)).body.results[0].result;
    assert.equal(two.boss.attempts[0].startsAt, boss.end, 'it starts when the boss\'s time is up, not after');
    assert.equal(w.data().saves.ana.data.forest.joined, boss.id);
    // make the pair strong enough to win, so the pay can be seen
    const v = w.data();
    for (const j of v.joins) Object.assign(j.unit, { dmg: 99999, maxHp: 999999 });
    w.store.set(v);
    const after = (await w.send('ben', [{ type: 'forestLook' }], boss.end + 1000)).body.results[0].result;
    assert.ok(after.boss && after.boss.over && after.boss.attempts[0].started && after.boss.attempts[0].won, 'just after its end, the boss and its last fight are still told');
    assert.equal((await w.send('ben', [{ type: 'forestLook' }], boss.end + T.forest.boss.lingerMs + 1)).body.results[0].result.boss, null, 'then it is gone');
    // ben stays and takes his loot; ana walked away: she is paid on her next request, once, with a letter
    assert.ok(!(await w.send('ben', [{ type: 'forestClaim', boss: boss.id, attempt: 0 }], boss.end + 30000)).body.results[0].error);
    const early = (await w.send('ana', [], boss.end + T.forest.boss.payMs - 1000)).body.save;
    assert.deepEqual([early.forest.claimed, early.letters.length], [[], 0], 'not before the others could take theirs');
    const paid = (await w.send('ana', [], boss.end + T.forest.boss.payMs + 1000)).body.save;
    const letter = paid.letters.find((l) => l.kind === 'bossWon');
    assert.ok(letter && letter.boss === boss.cardId && letter.coins > 0 && [T.forest.boss.pack, T.forest.boss.rarer].includes(letter.pack) && letter.cards.length === T.forest.boss.junk);
    assert.deepEqual([paid.forest.claimed, paid.forest.joined], [[`${boss.id}.0`], null]);
    const again = (await w.send('ana', [], boss.end + T.forest.boss.payMs + 5000)).body.save;
    assert.equal(again.letters.filter((l) => l.kind === 'bossWon').length, 1, 'paid once');
    const benAfter = (await w.send('ben', [], boss.end + T.forest.boss.payMs + 5000)).body.save;
    assert.equal(benAfter.letters.filter((l) => l.kind === 'bossWon').length, 0, 'who took it there gets no letter');
    // the stats page counts both claims, the one paid by letter too, by the party's size; she was not at the Forest for it
    const { dateKeyOf } = await import('../server/play.js');
    const day = dateKeyOf(boss.end + T.forest.boss.payMs + 1000), stats = w.data().stats;
    assert.deepEqual([stats.days[day]['boss.claim'], stats.days[day]['boss.party.2']], [2, 2]);
    assert.equal(stats.users[day].ana.forest, undefined, 'paid away from the Forest');
    assert.ok(stats.users[day].ben.forest > 0);
});
