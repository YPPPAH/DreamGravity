// Bug hunt after 0.48.55: the Golden Scales pick, the old fisher's reroll, the rod workshop's plate, one pack said
// as one, the mine's way down under a blast, swings piled up past 40, the Christmas present after starting over,
// the furnace's list of cards, and the Forest's tall grass on the server's dice.
import test from 'node:test';
import assert from 'node:assert/strict';
import { T, RARITY } from '../js/data/tuning.js';
import { CARDS } from '../js/data/cards.js';
import { setFeature } from '../js/data/features.js';
import { visitOf, offersOf, poolOf, MATS_OF, PICK_MOST } from '../js/game/merchant.js';
import { newSave, startOver } from '../js/game/save.js';
import { applyOp } from '../js/game/ops.js';
import { playerXpFor, unlockLevel } from '../js/game/player.js';
import { masteryXpFor } from '../js/game/fishing.js';
import { fisherBoard, fisherRerolled } from '../js/game/river.js';
import { worldInfo } from '../js/ui/places.js';
import { mineLayout, mineKey, newMining, miningXpFor, reachedFloor, canHit, cleanHits, hitsToSend, HIT_SWINGS, HIT_LIST } from '../js/game/mine.js';
import { blastCells } from '../js/game/minework.js';
import { drillCells } from '../js/game/mineitems.js';
import { mint } from '../js/game/cards.js';
import { makeRng } from '../js/game/rng.js';
import { useLang, t } from '../js/lang/index.js';
import * as es from '../js/lang/es/index.js';
import { play, DICE } from '../server/play.js';
import { memoryDb } from '../server/memory-db.js';
import { wayToGate, dug } from './mine-dig.js';

const ctxAt = (now) => ({ now, dateKey: new Date(now).toISOString().slice(0, 10) });
const xpTo = (L) => { let x = 0; for (let l = 1; l < L; l++) x += masteryXpFor(l); return x; };
/** A server of its own, its database in memory: `send(user, ops, now)`. */
function server() {
    let value = null;
    const store = { get: () => value, set: (v) => { value = structuredClone(v); } };
    const db = memoryDb(store);
    let seeds = 700;
    return { store, data: () => value, send: (user, ops, now) => play({ user, ops, db, now, seed: () => seeds++ }) };
}

test('water-1: a Golden Scales pick of every Epic fish and every Epic find (22 designs) is taken', () => {
    // (the most designs one trade can ask for: the fish of a rarity and the found materials of a tier)
    for (const tier of Object.keys(RARITY)) {
        const fish = Object.keys(CARDS).filter((id) => CARDS[id].kind === 'fish' && CARDS[id].rarity === tier).length;
        assert.ok(fish + (MATS_OF[tier]?.length || 0) <= PICK_MOST, tier);
    }
    const BASE = Date.UTC(2027, 2, 1);
    const o = poolOf('curio').find((x) => x.id === 'rare:golden_scales');
    let visit = null, seed = 0;
    for (let no = Math.floor(BASE / T.merchants.everyMs); !visit; no++) {
        const v = visitOf(no);
        if (v?.kind !== 'curio') continue;
        for (let k = 1; k < 4000 && !visit; k++) if (offersOf(v, k).some((y) => y.id === o.id)) { visit = v; seed = k; }
    }
    const s = newSave(seed, BASE);
    s.player.xp = playerXpFor(40);
    const fish = Object.keys(CARDS).filter((id) => CARDS[id].kind === 'fish' && CARDS[id].rarity === 'epic');
    const cards = {};
    let left = 150;
    for (const id of fish) { s.stacks[id] = 15; cards[id] = Math.min(15, left); left -= cards[id]; }
    left = 250;
    for (const id of MATS_OF.epic) { s.stacks[id] = 21; const k = Math.min(21, Math.ceil(250 / MATS_OF.epic.length), left); cards[id] = k; left -= k; }
    assert.deepEqual([Object.keys(cards).length, Object.values(cards).reduce((a, b) => a + b, 0)], [22, 400]);
    const r = applyOp(s, { type: 'merchantTrade', visit: visit.id, offer: o.id, cards }, ctxAt(visit.start + 1000));
    assert.equal(r.save.cards[r.result.cards[0].uid].id, 'golden_scales');
    for (const id of Object.keys(cards)) assert.equal(r.save.stacks[id] || 0, s.stacks[id] - cards[id], id);
    // (and still not a pick of anything else: more designs than any trade asks for)
    const many = Object.fromEntries(Object.keys(CARDS).filter((id) => CARDS[id].kind === 'fish').slice(0, PICK_MOST + 1).map((id) => [id, 1]));
    assert.throws(() => applyOp(s, { type: 'merchantTrade', visit: visit.id, offer: o.id, cards: many }, ctxAt(visit.start + 1000)), /not cards to trade/);
});

test('water-4: a reroll on the old fisher\'s board never draws the same order back', () => {
    const day = '2027-01-15';
    let same = 0, n = 0;
    for (let seed = 1; seed <= 200; seed++) {
        const s = newSave(seed, 0);
        s.fishing.xp = xpTo(31);
        s.river = { ...(s.river || {}), board: fisherBoard(s, day) };
        for (let k = 0; k < 10; k++) {
            const slot = k % 3, was = s.river.board.keys[slot];
            s.river.board = fisherRerolled(s, day, slot);
            n++;
            if (s.river.board.keys[slot] === was) same++;
            // (and no fish the board's other orders ask for)
            const ids = (key) => key.split(':')[1].split(',');
            const others = new Set(s.river.board.keys.filter((x, j) => j !== slot).flatMap(ids));
            assert.ok(!ids(s.river.board.keys[slot]).some((id) => others.has(id)), `${seed}/${k}`);
        }
    }
    assert.deepEqual([n, same], [2000, 0]);
});

test('water-6: the rod workshop\'s plate says the rod is built once it is (its parts are used up then)', () => {
    const s = newSave(3, 0);
    s.river = { ...(s.river || {}), parts: { reel: 1 } };
    assert.match(worldInfo(s).workshop.status, /^1\/4 rod parts$/);
    s.river.parts = {};
    s.fishing.rod = 'leaping';
    // (since R16-8, 2027-01-01: the Leaping Salmon Rod built, the plate counts the next rod's parts; built once the last is)
    assert.equal(worldInfo(s).workshop.status, '0/3 rod parts');
    s.fishing.rod = 'leviathan';
    assert.equal(worldInfo(s).workshop.status, 'Rod built');
    useLang('es', es.default, es.fix);
    try { assert.equal(t('Rod built'), 'Caña construida'); } finally { useLang('en'); }
});

test('water-8: one pack a trade takes is said as one: "1 Starter Pack", "You need 1 Starter Pack."', () => {
    const BASE = Date.UTC(2027, 2, 1);
    let visit = null, seed = 0, offer = null;
    for (let no = Math.floor(BASE / T.merchants.everyMs); !visit; no++) {
        const v = visitOf(no);
        if (!v) continue;
        for (let k = 1; k < 300 && !visit; k++) {
            const o = offersOf(v, k).find((x) => x.give.packs?.[1] === 1);
            if (o) { visit = v; seed = k; offer = o; }
        }
    }
    const s = newSave(seed, BASE);
    s.player.xp = playerXpFor(40);
    delete s.packs[offer.give.packs[0]];
    assert.throws(() => applyOp(s, { type: 'merchantTrade', visit: visit.id, offer: offer.id }, ctxAt(visit.start + 1000)),
        new RegExp(`^Error: You need 1 ${T.packs[offer.give.packs[0]].name}\\.$`));
    assert.equal(t('{n} {pack}', { n: 1, pack: 'Starter Pack' }, 'merchant'), '1 Starter Pack');
    useLang('es', es.default, es.fix);
    try {
        assert.equal(t('{n} {pack}', { n: 1, pack: 'Starter Pack' }, 'merchant'), '1 × Sobre Inicial');
    } finally { useLang('en'); }
});

test('mtn-2: dynamite, a Blasting Charge and a Drill leave the way down alone (a ladder, nothing to break)', async () => {
    setFeature('mountains', true);
    const NOW = Date.UTC(2027, 2, 10, 12), DAY = '2027-03-10';
    const lay = mineLayout(DAY);
    const { path } = wayToGate(lay);
    const hits = dug(lay, path);
    const reached = reachedFloor(lay, hits);
    assert.ok(reached.has(lay.gate) && canHit(lay, hits, lay.bigChest, reached));
    for (const kind of ['dynamite', 'charge']) assert.ok(!blastCells(lay, hits, lay.bigChest, kind).includes(lay.gate), kind);
    for (const dir of ['up', 'down', 'left', 'right']) {
        const from = lay.bigChest;
        assert.ok(!drillCells(lay, hits, from, dir).includes(lay.gate), dir);
    }
    // through the server: the stick on the chest beside the ladder, its finds and XP but none of the ladder's
    const sv = server();
    await sv.send('ana', [], NOW);
    const xpAt = (L) => Array.from({ length: L - 1 }, (_, k) => miningXpFor(k + 1)).reduce((a, b) => a + b, 0);
    { const v = structuredClone(sv.data()); v.saves.ana.data.player = { xp: playerXpFor(unlockLevel('mountains')) }; v.saves.ana.data.mining = { ...newMining(), xp: xpAt(20), pick: 'gold', kit: { dynamite: 5 } }; sv.store.set(v); }
    { const v = structuredClone(sv.data()); const m = v.mine[mineKey(DAY)] ||= { cells: {}, by: {} }; for (const [i, n] of hits) m.cells[i] = { hits: n, hp: n }; sv.store.set(v); }
    const r = (await sv.send('ana', [{ type: 'mineHit', hits: [], blast: lay.bigChest, day: DAY }], NOW + 5000)).body.results[0];
    assert.ok(r.result, r.error);
    assert.ok(r.result.finds.some((f) => f.kind === 'bigchest'));
    assert.ok(!r.result.finds.some((f) => f.kind === 'gate' || f.cell === lay.gate));
    assert.equal(sv.data().mine[mineKey(DAY)].cells[lay.gate], undefined);
    // (and a claim of it, from a day blasted before the fix, pays nothing)
    const s = newSave(5, 0);
    s.player = { xp: playerXpFor(unlockLevel('mountains')) };
    s.mining = { ...newMining(), xp: xpAt(20) };
    s.scene = 'mountains';
    const c = applyOp(s, { type: 'mineHit', done: [], claims: [[DAY, lay.gate, 80, 1, 1]], day: DAY }, ctxAt(NOW)).result;
    assert.deepEqual([c.finds.length, c.xp], [0, 0]);
});

test('mtn-5: swings piled up past 40 on a rock go in pieces of 40, all of them, and the server takes the move', async () => {
    assert.deepEqual(hitsToSend([[7, 95], [8, 3]]), [[7, 40], [7, 40], [7, 15], [8, 3]]);
    assert.deepEqual(hitsToSend([[7, 40]]), [[7, 40]]);
    const big = hitsToSend([[1, HIT_SWINGS * HIT_LIST + 5], [2, 4]]);
    assert.equal(big.length, HIT_LIST, 'what does not fit waits for the next sending');
    assert.ok(cleanHits(big) && cleanHits(hitsToSend([[1, 95], [2, 41]])));
    setFeature('mountains', true);
    const NOW = Date.UTC(2027, 0, 3, 12), DAY = '2027-01-03';
    const sv = server();
    await sv.send('ana', [], NOW);
    { const v = structuredClone(sv.data()); v.saves.ana.data.player = { xp: playerXpFor(unlockLevel('mountains')) }; v.saves.ana.data.mining = { ...newMining(), pick: 'wooden' }; sv.store.set(v); }
    const lay = mineLayout(DAY), reach = reachedFloor(lay, new Map());
    const [a, b] = lay.kinds.map((k, i) => i).filter((i) => canHit(lay, new Map(), i, reach));
    // (a rock's 50 swings in two of the move's hits, another's after them: taken, each rock its swings till it broke)
    const r = (await sv.send('ana', [{ type: 'mineHit', hits: hitsToSend([[a, 50], [b, 2]]), day: DAY }], NOW + 120e3)).body.results[0];
    assert.ok(r.result, r.error);
    assert.deepEqual(r.result.done.map(([i]) => i), [a, b]);
    assert.equal(r.result.used, T.mining.hp[lay.kinds[a]] + 2);
});

test('econ-2: the Christmas present stays opened after starting over', () => {
    const old = newSave(4, 0);
    old.present = 2026;
    assert.equal(startOver(old, newSave(5, 0)).present, 2026);
    assert.equal(startOver(newSave(4, 0), newSave(5, 0)).present, undefined);
});

test('econ-5: the furnace takes no card in a team, its uid sent inside a list or not', () => {
    const s = newSave(6, 0);
    s.player = { xp: playerXpFor(Math.max(unlockLevel('smithy'), 20)) };
    const card = mint('antler_knife', makeRng(1), 999, 0);
    const uid = 'antler_knife#999';
    s.cards[uid] = card;
    s.squad[0] = { c: null, e: uid, b: null };
    for (const o of [{ uids: [uid] }, { uid }, { uids: [[uid]] }]) {
        assert.throws(() => applyOp(s, { type: 'smithSmelt', ...o, hits: 3 }, ctxAt(0)), /in a team|do not have that card/, JSON.stringify(o));
    }
});

test('giant-4: the tall grass\'s creature and fight are the server\'s dice, not the save\'s: a page cannot work them out', () => {
    assert.ok(DICE.includes('forestGrass'));
    let s = newSave(7, 0);
    s.packs.starter = 2;
    s = applyOp(s, { type: 'openPack', pack: 'starter' }, ctxAt(0)).save;
    s = applyOp(s, { type: 'openPack', pack: 'starter' }, ctxAt(0)).save;
    s = applyOp(s, { type: 'autoSquad' }, ctxAt(0)).save;
    s.player = { xp: playerXpFor(unlockLevel('forest')) };
    const NOW = Date.UTC(2027, 0, 4, 12);
    const seen = new Set();
    for (let k = 0; k < 40; k++) {
        const luck = [k / 40];
        const r = applyOp(s, { type: 'forestGrass', ring: 0, luck }, ctxAt(NOW)).result;
        seen.add(`${r.sides[1][0].cardId}:${r.sides[1][0].level}:${r.seed}`);
    }
    assert.ok(seen.size > 20, `the same save, other dice: ${seen.size} fights of 40`);
    // the same dice: the same fight (the page plays back the server's answer: its seed and sides)
    const a = applyOp(s, { type: 'forestGrass', ring: 0, luck: [0.5] }, ctxAt(NOW)).result;
    const b = applyOp(s, { type: 'forestGrass', ring: 0, luck: [0.5] }, ctxAt(NOW)).result;
    assert.deepEqual([a.seed, a.won, a.coins, a.pack], [b.seed, b.won, b.coins, b.pack]);
});

test('giant-4, the creatures standing in the spots (when the tall grass is off): their fight is the server\'s dice too', (t) => {
    setFeature('grass', false);
    t.after(() => setFeature('grass', true));
    assert.ok(DICE.includes('forestFight'));
    let s = newSave(7, 0);
    s.packs.starter = 2;
    s = applyOp(s, { type: 'openPack', pack: 'starter' }, ctxAt(0)).save;
    s = applyOp(s, { type: 'openPack', pack: 'starter' }, ctxAt(0)).save;
    s = applyOp(s, { type: 'autoSquad' }, ctxAt(0)).save;
    s.player = { xp: playerXpFor(unlockLevel('forest')) };
    const NOW = Date.UTC(2027, 0, 4, 12);
    const fight = (luck) => applyOp(s, { type: 'forestFight', spot: 0, gen: 3, taken: true, luck }, ctxAt(NOW)).result;
    const seeds = new Set(Array.from({ length: 20 }, (_, k) => fight([k / 20]).seed));
    assert.ok(seeds.size > 15, `the same save and creature, other dice: ${seeds.size} fights of 20`);
    const [a, b] = [fight([0.5]), fight([0.5])];
    assert.deepEqual([a.seed, a.won, a.coins, a.pack], [b.seed, b.won, b.coins, b.pack], 'the same dice, the same fight (the page plays back the answer)');
});
