// Night life's own (js/game/nightlife.js, T.night.life moonleaf, moths, stars: the owner's picks, 2026-12-24): moonleaf
// to pick in the Forest, moths to catch by the lamps of the Plaza and the outpost, shooting stars over the Lake and the
// River that give a random kind of XP. Each a player's own, so many a night, out only at night; what each gives is the
// server's dice. The clock is faked: every move is made at a time given to it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { T } from '../js/data/tuning.js';
import { CARDS } from '../js/data/cards.js';
import { MOONLEAF_SPOTS, MOTH_LAMPS } from '../js/data/night-spots.js';
import { FOREST } from '../js/data/forest-scene.js';
import { nightKey } from '../js/game/night.js';
import { leafSpots, leavesOut, leafFind, mothsOut, mothsLeft, mothDust, starAt, starTurn, starsComing, starsLeft, starXp, XP_KINDS } from '../js/game/nightlife.js';
import { applyOp, mintPlan } from '../js/game/ops.js';
import { newSave, validate, SAVE_VERSION } from '../js/game/save.js';
import { playerXpFor, playerXpForNext, playerLevel, isOpen } from '../js/game/player.js';
import { masteryInfo, masteryXpFor } from '../js/game/fishing.js';
import { luckXpForNext } from '../js/game/luck.js';
import { hashSeed, makeRng } from '../js/game/rng.js';
import { luckOf } from '../js/game/casino.js';
import { setFeature, setLiveOff } from '../js/data/features.js';
import { play, DICE } from '../server/play.js';
import { memoryDb } from '../server/memory-db.js';

// December: Paris is UTC+1
const paris = (d, h, m = 0) => Date.UTC(2026, 11, d, h - 1, m);
const DAY = paris(10, 12), NIGHT = paris(10, 23), NEXT = paris(11, 23);
const ctx = (now) => ({ now, dateKey: new Date(now).toISOString().slice(0, 10) });
const op = (s, o, now) => applyOp(s, o, ctx(now));
const L = T.night.life;

function ready(seed = 7, level = 40) {
    const s = newSave(seed, 0);
    s.player = { xp: playerXpFor(level) };
    s.fishing.xp = 20000;                // (fishing level 39: the River open)
    return s;
}
/** The first shooting star from `now` on over `scene` (or anywhere), at night. */
function firstStar(now, scene = null) {
    for (let t = starTurn(now); t < starTurn(now) + 500; t++) {
        const st = starAt(t);
        if (st && (!scene || st.scene === scene) && st.from >= now) return st;
    }
    return null;
}

test('the spots: moonleaf on open ground in the Forest anyone can walk to, out of the tall grass; a moth lamp for every street lamp of the Plaza and lantern of the outpost', () => {
    const cell = FOREST.cell;
    assert.ok(MOONLEAF_SPOTS.forest.length >= 20);
    const grass = new Set(FOREST.grass.flatMap((g) => g.rows.flatMap((row, dy) => [...row].map((c, dx) => (c === '1' ? `${g.at[0] + dx},${g.at[1] + dy}` : null)).filter(Boolean))));
    for (const [x, y] of MOONLEAF_SPOTS.forest) {
        const [c, r] = [Math.floor(x / cell), Math.floor(y / cell)];
        assert.equal(FOREST.walk[r][c], '1', `${x},${y}: open ground`);
        assert.ok(!grass.has(`${c},${r}`), `${x},${y}: not in the tall grass`);
    }
    assert.equal(MOTH_LAMPS.plaza.length, 10);
    assert.equal(MOTH_LAMPS.outpost.length, 4);
    for (const lamps of Object.values(MOTH_LAMPS)) for (const l of lamps) assert.ok(l.length === 4 && l.every(Number.isInteger) && l[3] > l[1], 'the light, and the ground under it');
});

test('by day nothing of it is out, and its moves are refused; at night only while night life is on', () => {
    const s = ready();
    assert.deepEqual(leavesOut(s, DAY), []);
    assert.deepEqual(mothsOut(s, DAY, 'plaza'), []);
    assert.equal(mothsLeft(s, DAY), 0);
    assert.equal(starsLeft(s, DAY), 0);
    assert.deepEqual(starsComing(s, DAY, 'lake', 20), []);
    for (let t = starTurn(DAY) - 30; t < starTurn(DAY) + 30; t++) assert.equal(starAt(t), null, 'no star by day');
    assert.throws(() => op(s, { type: 'leafPick', spot: 0 }, DAY), /night/);
    assert.throws(() => op(s, { type: 'mothCatch', scene: 'plaza', lamp: 0 }, DAY), /night/);
    assert.equal(leavesOut(s, NIGHT).length, L.moonleaf.perNight);
    setFeature('nightlife', false);
    try {
        assert.deepEqual(leavesOut(s, NIGHT), []);
        assert.throws(() => op(s, { type: 'leafPick', spot: 0 }, NIGHT), /night/);
    } finally { setFeature('nightlife', true); }
});

test('moonleaf: a few a night, the same spots for everybody, each picked once by each player; a new night, new ones', () => {
    const key = nightKey(NIGHT);
    const spots = leafSpots(key);
    assert.equal(spots.length, L.moonleaf.perNight);
    assert.deepEqual(leavesOut(ready(1), NIGHT), leavesOut(ready(2), NIGHT), 'the same for everybody');
    for (const l of spots) assert.ok(MOONLEAF_SPOTS.forest.some((p) => p[0] === l.at[0] && p[1] === l.at[1]));
    assert.notDeepEqual(leafSpots(nightKey(NEXT)), spots, 'elsewhere the next night');
    let s = ready();
    const held = (save) => Object.keys(L.moonleaf.finds).reduce((a, id) => a + (save.stacks[id] || 0), 0);
    for (const l of spots) {
        const r = op(s, { type: 'leafPick', spot: l.spot }, NIGHT);
        assert.equal(r.result.cards.length, 1);
        assert.ok(Object.keys(L.moonleaf.finds).includes(r.result.cards[0].id));
        assert.equal(held(r.save), held(s) + 1, 'held as a count, as any material');
        assert.throws(() => op(r.save, { type: 'leafPick', spot: l.spot }, NIGHT), /Nothing grows/, 'once');
        s = r.save;
    }
    assert.deepEqual(leavesOut(s, NIGHT), [], 'all picked: none left tonight');
    assert.deepEqual(s.night.leaf, spots.map((l) => l.spot));
    // the next night: as many again (and the night market's buys of the night before are let go too)
    assert.equal(leavesOut(s, NEXT).length, L.moonleaf.perNight);
    const n = op(s, { type: 'leafPick', spot: 0 }, NEXT).save;
    assert.equal(n.night.key, nightKey(NEXT));
    assert.deepEqual(n.night.leaf, [0]);
    // the Forest must be open
    assert.throws(() => op(ready(7, 1), { type: 'leafPick', spot: 0 }, NIGHT), /level/);
    // what it gives: the finds by their weights
    const got = {};
    for (let i = 0; i < 4000; i++) { const id = leafFind(makeRng(hashSeed('t', i))); got[id] = (got[id] || 0) + 1; }
    const sum = Object.values(L.moonleaf.finds).reduce((a, b) => a + b, 0);
    for (const [id, w] of Object.entries(L.moonleaf.finds)) {
        assert.equal(CARDS[id].kind, 'material', `${id}: an existing material card`);
        assert.ok(Math.abs(got[id] / 4000 - w / sum) < 0.03, `${id}: ${got[id]} of 4000`);
    }
});

test('moths: a few out on each map at its lamps, a lamp caught at is done for the night, so many a night on all maps; a little Stardust each', () => {
    let s = ready();
    const out = mothsOut(s, NIGHT, 'plaza');
    assert.equal(out.length, L.moths.slots.plaza);
    assert.equal(mothsOut(s, NIGHT, 'outpost').length, L.moths.slots.outpost);
    assert.deepEqual(mothsOut(s, NIGHT, 'forest'), [], 'no lamps of theirs there');
    assert.deepEqual(mothsOut(ready(3), NIGHT, 'plaza'), out, 'the same lamps for everybody');
    for (const m of out) assert.deepEqual([...m.at, ...m.stand], MOTH_LAMPS.plaza[m.lamp]);
    const dust0 = s.dust;
    const caught = [];
    for (let i = 0; i < L.moths.perNight; i++) {
        const scene = i % 2 ? 'outpost' : 'plaza';
        const m = mothsOut(s, NIGHT, scene)[0];
        const r = op(s, { type: 'mothCatch', scene, lamp: m.lamp }, NIGHT);
        assert.ok(Object.keys(L.moths.dust).map(Number).includes(r.result.dust));
        assert.equal(r.save.dust, s.dust + r.result.dust);
        assert.throws(() => op(r.save, { type: 'mothCatch', scene, lamp: m.lamp }, NIGHT), /flew off|No more/, 'that lamp is done tonight');
        assert.ok(!mothsOut(r.save, NIGHT, scene).some((x) => x.lamp === m.lamp));
        caught.push(`${scene}.${m.lamp}`);
        s = r.save;
    }
    assert.ok(s.dust - dust0 >= L.moths.perNight && s.dust - dust0 <= L.moths.perNight * Math.max(...Object.keys(L.moths.dust).map(Number)));
    assert.deepEqual(s.night.moths, caught);
    assert.equal(mothsLeft(s, NIGHT), 0);
    assert.deepEqual(mothsOut(s, NIGHT, 'plaza'), [], 'all caught that may be: none shown');
    assert.throws(() => op(s, { type: 'mothCatch', scene: 'plaza', lamp: MOTH_LAMPS.plaza.findIndex((_, i) => !caught.includes(`plaza.${i}`)) }, NIGHT), /No more/);
    assert.equal(mothsLeft(s, NEXT), L.moths.perNight, 'the next night, as many again');
    // a map without moths, or one not open, is refused
    assert.throws(() => op(ready(), { type: 'mothCatch', scene: 'forest', lamp: 0 }, NIGHT), /flew off/);
    // the dust by its weights
    const got = {};
    for (let i = 0; i < 4000; i++) { const n = mothDust(makeRng(hashSeed('m', i))); got[n] = (got[n] || 0) + 1; }
    const sum = Object.values(L.moths.dust).reduce((a, b) => a + b, 0);
    for (const [n, w] of Object.entries(L.moths.dust)) assert.ok(Math.abs(got[n] / 4000 - w / sum) < 0.03, `${n} Stardust: ${got[n]} of 4000`);
});

test('shooting stars: the same for everybody, over the Lake or the River, within their turn, at night only; about as often as said', () => {
    const S = L.stars;
    let n = 0, night = 0;
    const scenes = {};
    for (let t = starTurn(NIGHT); t < starTurn(NIGHT) + 2000; t++) {
        const st = starAt(t);
        if (st) {
            n++;
            assert.deepEqual(starAt(t), st, 'the same each time');
            assert.ok(st.from >= t * S.everyMs && st.until === st.from + S.showMs && st.until <= (t + 1) * S.everyMs, 'over within its turn');
            assert.ok(S.scenes.includes(st.scene));
            scenes[st.scene] = (scenes[st.scene] || 0) + 1;
            assert.ok(st.path.every((v) => v >= -0.2 && v <= 1));
            assert.ok(st.path[2] < st.path[0] && st.path[3] > st.path[1], 'down to the left');
        }
    }
    // (2000 turns of 3 minutes reach far past this night: only its night hours have stars)
    for (let t = starTurn(NIGHT); t < starTurn(NIGHT) + 2000; t++) if (nightKey(t * S.everyMs) && nightKey((t + 1) * S.everyMs - 1)) night++;
    assert.ok(Math.abs(n / night - S.chance / 100) < 0.08, `${n} stars in ${night} night turns`);
    for (const sc of S.scenes) assert.ok(scenes[sc] > n / S.scenes.length / 2, `${sc}: ${scenes[sc]}`);
    assert.equal(starAt(-1), null);
    assert.equal(starAt(1.5), null);
    assert.equal(starAt('3'), null);
});

test('a shooting star caught: only while it is seen (and a moment after), once, so many a night; XP of a kind drawn, a share of its next level', () => {
    const S = L.stars;
    let s = ready();
    const st = firstStar(NIGHT);
    const o = { type: 'starCatch', star: st.turn };
    assert.throws(() => op(s, o, st.from - 1), /gone/);
    assert.throws(() => op(s, o, st.until + S.graceMs + 1), /gone/);
    assert.throws(() => op(s, { type: 'starCatch', star: st.turn + 0.5 }, st.from), /no shooting star/);
    const r = op(s, o, st.from + 10);
    assert.ok(Object.keys(S.xp).includes(r.result.kind));
    assert.throws(() => op(r.save, o, st.from + 20), /caught that one/);
    assert.ok(op(s, o, st.until + S.graceMs - 1), 'a moment after it is gone, still (the way there)');
    assert.deepEqual(starsComing(r.save, st.from - 1000, st.scene), starsComing(r.save, st.from - 1000, st.scene).filter((x) => x.turn !== st.turn), 'not shown again');
    // so many a night
    let t = NIGHT;
    for (let i = 0; i < S.perNight; i++) {
        const x = firstStar(t);
        s = op(s, { type: 'starCatch', star: x.turn }, x.from + 5).save;
        t = x.until + 1;
    }
    assert.equal(starsLeft(s, t), 0);
    assert.deepEqual(starsComing(s, t, 'lake', 50), []);
    const over = firstStar(t);
    assert.throws(() => op(s, { type: 'starCatch', star: over.turn }, over.from + 5), /No more/);
    assert.equal(s.night.stars.length, S.perNight);
    // the River's need the River open
    const river = firstStar(NIGHT, 'river');
    const low = ready();
    low.fishing.xp = 0;
    assert.throws(() => op(low, { type: 'starCatch', star: river.turn }, river.from + 5), /River/);
});

test('the XP kinds: player, fishing and Luck each given, a share of what the next level takes; none of a kind that is done or switched off, nor one with no rule', () => {
    const X = L.stars.xp;
    const s = ready();
    s.luck = { xp: 1234, paid: 1 };
    const seen = {};
    for (let i = 0; i < 3000; i++) {
        const g = starXp(s, makeRng(hashSeed('x', i)));
        seen[g.kind] = (seen[g.kind] || 0) + 1;
        const need = XP_KINDS[g.kind].need(s);
        const [lo, hi] = X[g.kind].share;
        assert.ok(g.xp >= Math.max(X[g.kind].least, Math.floor(need * lo / 100)) && g.xp <= Math.max(X[g.kind].least, Math.ceil(need * hi / 100)), `${g.kind} ${g.xp} of ${need}`);
    }
    // (the kinds this save can be given: Mining XP only where the Mountains are on)
    const given = Object.entries(X).filter(([k]) => XP_KINDS[k]?.need(s) > 0);
    const sum = given.reduce((a, [, k]) => a + k.weight, 0);
    for (const [k, x] of given) assert.ok(Math.abs(seen[k] / 3000 - x.weight / sum) < 0.04, `${k}: ${seen[k]} of 3000`);
    assert.equal(XP_KINDS.player.need(s), playerXpForNext(playerLevel(s)));
    assert.equal(XP_KINDS.fishing.need(s), masteryInfo(s.fishing.xp).need);
    // fishing at its top level: never fishing
    const top = ready();
    top.fishing.xp = 1e9;
    assert.equal(XP_KINDS.fishing.need(top), 0);
    for (let i = 0; i < 300; i++) assert.notEqual(starXp(top, makeRng(hashSeed('y', i))).kind, 'fishing');
    // Luck switched off by the owner: never Luck
    setLiveOff(['luck']);
    try { for (let i = 0; i < 300; i++) assert.notEqual(starXp(s, makeRng(hashSeed('z', i))).kind, 'luck'); } finally { setLiveOff([]); }
    // a kind in the tuning with no rule yet: never given
    X.cooking = { weight: 1000, share: [1, 2], least: 1 };
    try { for (let i = 0; i < 300; i++) assert.notEqual(starXp(s, makeRng(hashSeed('w', i))).kind, 'cooking'); } finally { delete X.cooking; }
    // Mining XP (the Mountains): only once the Mountains are open to the player
    const young = ready();
    young.player = { ...young.player, xp: 0 };
    assert.equal(XP_KINDS.mining.need(young), 0);
    assert.ok(XP_KINDS.mining.need(s) > 0 && isOpen(s, 'mountains'), 'the Mountains open (since 0.47.139)');
    setFeature('mountains', false);
    try { assert.equal(XP_KINDS.mining.need(s), 0, 'the Mountains switched off: none'); } finally { setFeature('mountains', true); }
});

test('the XP is given: the player level, the fishing level (with what its track gives), the Luck level (its prize paid) and the Mining level', () => {
    const st = firstStar(NIGHT, 'lake');
    const kinds = {};
    for (let i = 0; i < 60 && Object.keys(kinds).length < 4; i++) {
        const s = ready();
        const luck = [i / 61];
        const r = op(s, { type: 'starCatch', star: st.turn, luck }, st.from + 5);
        const g = r.result;
        kinds[g.kind] = true;
        if (g.kind === 'player') assert.equal(r.save.player.xp, s.player.xp + g.xp);
        if (g.kind === 'fishing') assert.equal(r.save.fishing.xp, s.fishing.xp + g.xp);
        if (g.kind === 'luck') assert.equal(r.save.luck.xp, g.xp);
        if (g.kind === 'mining') assert.equal(r.save.mining.xp, s.mining.xp + g.xp);
    }
    assert.deepEqual(Object.keys(kinds).sort(), ['fishing', 'luck', 'mining', 'player']);
    // a Luck level reached: its Lucky Pack, paid after the move as for any Luck XP
    const s = ready();
    s.luck = { xp: luckXpForNext(1) - 1, paid: 1 };
    for (let i = 0; i < 200; i++) {
        const r = op(s, { type: 'starCatch', star: st.turn, luck: [i / 201] }, st.from + 5);
        if (r.result.kind !== 'luck') continue;
        assert.equal(r.save.packs.lucky, (s.packs.lucky || 0) + 1);
        break;
    }
    // a fishing level reached: what its track gives (the numbers its cards need, asked for first: mintPlan)
    const f = ready();
    f.fishing.xp = [1, 2, 3, 4, 5, 6, 7, 8, 9].reduce((a, lv) => a + masteryXpFor(lv), 0) - 1;     // one short of level 10 (Forge Charms on its track)
    assert.equal(masteryInfo(f.fishing.xp).level, 9);
    for (let i = 0; i < 200; i++) {
        const o = { type: 'starCatch', star: st.turn, luck: [i / 201] };
        const r = op(f, o, st.from + 5);
        if (r.result.kind !== 'fishing') continue;
        assert.ok(r.result.levelUp >= 10);
        assert.ok((r.save.stacks.forge_charm || 0) > (f.stacks.forge_charm || 0), 'its track: Forge Charms');
        assert.deepEqual(mintPlan(f, o, st.from + 5), [], '(held as counts: no numbers)');
        break;
    }
});

test('the save keeps what was done that night, and drops what is not sane', () => {
    const s = ready();
    s.v = SAVE_VERSION;
    s.night = { key: '2026-12-10', bought: {}, leaf: [0, 2, 2, -1, 'x'], moths: ['plaza.3', 'outpost.1', 'constructor', 'plaza.3', 7], stars: [9983000, 1.5] };
    validate(s);
    assert.deepEqual(s.night, { key: '2026-12-10', bought: {}, leaf: [0, 2], moths: ['plaza.3', 'outpost.1'], stars: [9983000] });
    s.night = { key: '2026-12-10', bought: {} };
    validate(s);
    assert.deepEqual(s.night, { key: '2026-12-10', bought: {} }, 'nothing done: nothing added');
});

test('the server: the three moves are allowed, and their dice are the server\'s own (a page cannot know beforehand what it gets)', async () => {
    for (const t of ['leafPick', 'mothCatch', 'starCatch']) assert.ok(DICE.includes(t), t);
    let value = null;
    const store = { get: () => value, set: (v) => { value = structuredClone(v); } };
    const db = memoryDb(store);
    let seed = 4242;
    const send = (ops, now) => play({ user: 'ana', verified: true, ops, db, now, seed: () => seed++ });
    await send([], DAY);
    // up to level 40 and the River (in the stand-in database's own row)
    value.saves.ana.data.player = { xp: playerXpFor(40) };
    value.saves.ana.data.fishing.xp = 30000;
    const day = await send([{ type: 'leafPick', spot: 0 }], DAY);
    assert.match(day.body.results[0].error, /night/);
    // a moonleaf: what it gives is the server's dice, not the save's
    const before = (await send([], NIGHT)).body.save;
    const at = seed;
    const r = await send([{ type: 'leafPick', spot: 1 }], NIGHT);
    assert.ok(!r.body.results[0].error, r.body.results[0].error);
    const want = applyOp(before, { type: 'leafPick', spot: 1, luck: [luckOf(at)] }, ctx(NIGHT)).result.cards[0].id;
    assert.equal(r.body.results[0].result.cards[0].id, want);
    // a moth, and a star
    const m = mothsOut(r.body.save, NIGHT, 'plaza')[0];
    const r2 = await send([{ type: 'mothCatch', scene: 'plaza', lamp: m.lamp }], NIGHT);
    assert.ok(r2.body.results[0].result.dust >= 1);
    const st = firstStar(NIGHT);
    const before3 = (await send([], st.from + 50)).body.save;
    const at3 = seed;
    const r3 = await send([{ type: 'starCatch', star: st.turn }], st.from + 100);
    assert.ok(!r3.body.results[0].error, r3.body.results[0].error);
    const got = r3.body.results[0].result;
    assert.ok(got.xp > 0);
    assert.deepEqual(r3.body.save.night.stars, [st.turn]);
    const server = applyOp(before3, { type: 'starCatch', star: st.turn, luck: [luckOf(at3)] }, ctx(st.from + 100)).result;
    const own = applyOp(before3, { type: 'starCatch', star: st.turn }, ctx(st.from + 100)).result;
    assert.deepEqual([got.kind, got.xp], [server.kind, server.xp], 'the kind and the amount of the server\'s dice');
    assert.notDeepEqual([own.kind, own.xp], [server.kind, server.xp], 'not of the save\'s own seed, which the page knows');
    // a move's own luck sent by a page is not listened to
    const r4 = await send([{ type: 'leafPick', spot: 2, luck: [0.999] }], NIGHT);
    assert.ok(!r4.body.results[0].error);
});

test('a star\'s Mining XP (the Mountains) goes to the Mining level, and says a level reached', async () => {
    const { miningInfo } = await import('../js/game/mine.js');
    const X = T.night.life.stars.xp, was = structuredClone(X);
    for (const k of Object.keys(X)) if (k !== 'mining') delete X[k];
    setFeature('mountains', true);
    try {
        const s = ready();
        assert.ok(isOpen(s, 'mountains'));
        const before = s.mining.xp;
        const st = firstStar(NIGHT);
        const r = op(s, { type: 'starCatch', star: st.turn }, st.from + 5);
        assert.equal(r.result.kind, 'mining');
        assert.equal(r.save.mining.xp, before + r.result.xp);
        assert.equal(r.result.level, miningInfo(r.save.mining.xp).level);
    } finally { for (const k of Object.keys(X)) delete X[k]; Object.assign(X, was); setFeature('mountains', true); }
});
