// The fourth bug hunt's rule bugs (0.47.54), each kept from coming back: ids sent as a list (a star's copy, a gift's
// map), a card gone from the save left in a loadout, the Farm's board without Fury, the boss's XP to the creature that
// fought, badges of one season kept for good, a creature's stars on the profile sheet, the Hall of Firsts after
// starting over, and the River's mill when the Lake is switched off.
import test from 'node:test';
import assert from 'node:assert/strict';
import { T } from '../js/data/tuning.js';
import { CARDS } from '../js/data/cards.js';
import { setLiveOff } from '../js/data/features.js';
import { applyOp, farmSidesAt, farmBoostsAt, squadUnits } from '../js/game/ops.js';
import { newSave, validate } from '../js/game/save.js';
import { playerXpFor, unlockLevel } from '../js/game/player.js';
import { mint, uidOf, unitOf, totalXpFor } from '../js/game/cards.js';
import { makeRng } from '../js/game/rng.js';
import { bossById, bossFight } from '../js/game/forest.js';
import { masteryXpFor } from '../js/game/fishing.js';
import { sheetOf, cleanSheet, BADGES, isBadge, wornBadge } from '../js/game/sheet.js';
import { THINGS } from '../js/game/museum.js';
import { stageEnemies } from '../js/game/stages.js';
import { play } from '../server/play.js';
import { memoryDb } from '../server/memory-db.js';

const WINTER = Date.UTC(2026, 11, 20, 12);
const ctxAt = (now) => ({ now, dateKey: new Date(now).toISOString().slice(0, 10) });
const op = (s, o, now = WINTER) => applyOp(s, o, ctxAt(now));
const first = (kind, rarity) => Object.values(CARDS).filter((c) => c.kind === kind && c.rarity === rarity).map((c) => c.id).sort()[0];

/** A save at `level` with coins, Stardust and these cards ([id, serial, extra]): the save and their uids. */
function held(cards, level = 30) {
    const s = { ...newSave(5, WINTER), coins: 1_000_000, dust: 100_000, player: { xp: playerXpFor(level) } };
    const uids = cards.map(([id, n, extra = {}]) => {
        const card = { ...mint(id, makeRng(n), n, WINTER), ...extra };
        s.cards[uidOf(card)] = card;
        return uidOf(card);
    });
    return { s, uids };
}
const fishingXpFor = (level) => Array.from({ length: level - 1 }, (_, i) => masteryXpFor(i + 1)).reduce((a, n) => a + n, 0);

test('a star\'s copy sent inside a list is refused: it cannot eat a creature in the squad', () => {
    const fox = first('creature', 'common');
    const { s, uids: [uid, copy] } = held([[fox, 1, { st: 4 }], [fox, 2]], unlockLevel('magic'));
    s.squad[0].c = copy;
    assert.throws(() => op(s, { type: 'magicStar', uid, copy }), /in a team/);
    assert.throws(() => op(s, { type: 'magicStar', uid, copy: [copy] }), /do not have that card/);
    assert.throws(() => op(s, { type: 'magicStar', uid, copy: [uid] }), /do not have that card/, 'nor the card itself');
});

test('a gift\'s map sent inside a list is refused: no River gift below its fishing level, none on a map switched off', (t) => {
    t.after(() => setLiveOff([]));
    const s = held([], 12).s;
    const gift = { type: 'pickGift', slot: 0, gen: 0, taken: true };
    assert.throws(() => op(s, { ...gift, scene: 'river' }), /River opens at fishing level/);
    assert.throws(() => op(s, { ...gift, scene: ['river'] }), /not allowed/);
    setLiveOff(['forest']);
    assert.throws(() => op(s, { ...gift, scene: 'forest' }), /not open yet/);
    assert.throws(() => op(s, { ...gift, scene: ['forest'] }), /not allowed/);
    // (and any other id a move names: a pack, an item, a bait...)
    assert.throws(() => op(s, { type: 'buyPack', pack: ['basic'] }), /not allowed/);
});

test('a creature that leaves the save (dusted, fed, sold, given) leaves its loadouts too', () => {
    const fox = first('creature', 'common');
    let { s, uids: [a, b] } = held([[fox, 1], [fox, 2]], unlockLevel('magic'));
    s = op(s, { type: 'setLoadout', no: 0, cards: [a, b] }).save;
    s = op(s, { type: 'magicDust', uids: [a] }).save;
    assert.deepEqual(s.loadouts[0], [b]);
    assert.doesNotThrow(() => op(s, { type: 'setLoadout', no: 0, cards: s.loadouts[0] }), 'the loadout can be saved as it is');
});

test('the Farm\'s board fights with Fury and the dishes while they run, as the server does', () => {
    let s = newSave(5, WINTER);
    s = op(s, { type: 'openPack', pack: 'starter' }).save;
    s = op(s, { type: 'autoSquad' }).save;
    s.farm.stage = 1;
    const plain = farmSidesAt(s, WINTER);
    assert.deepEqual(plain, [squadUnits(s), stageEnemies(1)]);
    assert.equal(farmBoostsAt(s, WINTER), '');
    s.boosts = { fury: { from: WINTER - 1000, until: WINTER + 60_000 } };
    assert.equal(farmBoostsAt(s, WINTER), 'fury');
    const fury = farmSidesAt(s, WINTER);
    const dmg = (side) => side.filter(Boolean).map((u) => u.dmg);
    assert.ok(dmg(fury[0]).every((d, i) => d > dmg(plain[0])[i]), 'Fury\'s damage is on the board\'s squad');
    assert.deepEqual(farmSidesAt(s, WINTER + 120_000), plain, 'and gone when it ends');
});

test('a boss fight\'s XP goes to the creature that joined it, not to the one brought to the Forest at the claim', () => {
    const ids = Object.keys(CARDS).filter((id) => CARDS[id].kind === 'creature' && CARDS[id].rarity === 'epic').slice(0, 3);
    const party = ids.map((id, i) => { const c = mint(id, makeRng(i + 1), 1, 0); c.xp = 1e12; return unitOf(c, null, null); });
    const boss = bossById('b2');
    assert.equal(bossFight(boss, 0, party).won, true);
    const fox = first('creature', 'common');
    const { s, uids: [fought, weak] } = held([[fox, 1, { xp: totalXpFor(3) }], [fox, 2]], unlockLevel('forest'));
    s.forest.buddy = weak;                                  // (switched after the join)
    s.forest.fought = { c: fought, e: null, b: null };
    const claim = { type: 'forestClaim', boss: 'b2', attempt: 0, party };
    const r = op(s, claim);
    assert.ok(r.result.xp > 0 && r.save.cards[fought].xp > s.cards[fought].xp, 'the one that fought');
    assert.equal(r.save.cards[weak].xp, s.cards[weak].xp, 'not the one brought now');
    // gone from the save by the claim: nobody takes it
    const gone = structuredClone(s);
    delete gone.cards[fought];
    const r2 = op(gone, claim);
    assert.equal(r2.result.xp, 0);
    assert.equal(r2.save.cards[weak].xp, s.cards[weak].xp);
    // the save keeps it through loading
    assert.deepEqual(validate(structuredClone(s)).forest.fought, { c: fought, e: null, b: null });
    assert.equal(validate({ ...structuredClone(s), forest: { ...s.forest, fought: ['x'] } }).forest.fought, null);
});

test('the server: joining the boss keeps which creature joined', async () => {
    let value = null;
    const store = { get: () => value, set: (v) => { value = structuredClone(v); } };
    const db = memoryDb(store);
    const NOW = 1_800_000_000_000;
    let seeds = 300;
    const send = (user, ops, now = NOW) => play({ user, ops, db, now, seed: () => seeds++ });
    await send('ana', [{ type: 'openPack', pack: 'starter' }]);
    const v = structuredClone(value);
    v.saves.ana.data.player = { xp: playerXpFor(unlockLevel('forest')) };
    store.set(v);
    await send('ana', [{ type: 'autoSquad' }]);
    const boss = (await send('ana', [{ type: 'forestLook' }])).body.results[0].result.boss;
    const r = await send('ana', [{ type: 'forestJoin', boss: boss.id }], boss.start + 1000);
    assert.ok(!r.body.results[0].error, r.body.results[0].error);
    const save = value.saves.ana.data;
    assert.equal(save.forest.joined, boss.id);
    // (the squad's first creature, none brought: its uid, as the save's card rows name it)
    assert.equal(save.forest.fought.c, save.squad.map((x) => x.c).find(Boolean));
});

test('the Winter 2026 badge stays after the event is over; all the advent doors give no badge (0.48.34)', () => {
    let s = held([], 12).s;
    s = op(s, { type: 'pickGift', scene: 'plaza', slot: 0, gen: 0, taken: true }).save;
    assert.ok(s.badges.includes('first-winter'));
    const after = Date.UTC(2027, 0, 20, 12);
    s = op(s, { type: 'tick', wall: after, visible: true, exact: true }, after).save;
    assert.equal(s.event, null, 'the event was settled');
    assert.ok(sheetOf(s).b.includes('first-winter'));
    // a save from before the badges were kept has them from what it holds now
    const old = held([], 12).s;
    delete old.badges;
    old.event = { id: 'winter-2026', flakes: 3, bought: {}, week: '2026-12-14' };
    assert.ok(validate(old).badges.includes('first-winter'));
    assert.equal(BADGES.find((b) => b.id === 'first-winter').name, 'Winter 2026', 'named by its year (it was First Winter)');
    // advent: all the doors of 2026 give no badge any more (the owner's word, 2026-12-30)
    let a = held([], 30).s;
    a.advent = { year: 2026, days: Array.from({ length: T.advent.days - 1 }, (_, i) => i + 1), got: {} };
    a = op(a, { type: 'openAdvent', day: T.advent.days }, Date.UTC(2026, 11, T.advent.days, 12)).save;
    assert.equal(a.advent.days.length, T.advent.days, 'every door opened');
    assert.ok(!a.badges.includes('advent') && !validate(structuredClone(a)).badges.includes('advent'));
    assert.ok(!isBadge('advent') && !BADGES.some((b) => b.id === 'advent'));
    // a save that kept it before: the id stays in it, shown nowhere, and worn it is none
    const kept = { ...structuredClone(a), badges: [...a.badges, 'advent'], badge: 'advent' };
    assert.ok(validate(structuredClone(kept)).badges.includes('advent'), 'kept, in case it comes back');
    assert.ok(!sheetOf(kept).b.includes('advent'));
    assert.equal(wornBadge(kept), null);
});

test('the profile sheet keeps a creature\'s stars: its level cap and stats as in the game', () => {
    const fox = first('creature', 'common');
    const stars = 5;
    const { s, uids: [uid] } = held([[fox, 1, { st: stars, xp: totalXpFor(T.level.max.common + stars) }]]);
    s.squad[0].c = uid;
    const sheet = sheetOf(s);
    assert.equal(sheet.sq[0][0].st, stars);
    assert.equal(cleanSheet(JSON.parse(JSON.stringify(sheet))).sq[0][0].st, stars);
    const odd = JSON.parse(JSON.stringify(sheet));
    odd.sq[0][0].st = 'x';
    odd.sq[0][1] = { ...odd.sq[0][0], id: first('equipment', 'common'), st: 3 };
    const clean = cleanSheet(odd);
    assert.equal(clean.sq[0][0].st, undefined);
    assert.ok(!clean.sq[0][1] || clean.sq[0][1].st === undefined, 'stars only on a creature');
});

test('the Hall of Firsts pays a find once a player, even after they start over', async () => {
    let value = null;
    const store = { get: () => value, set: (v) => { value = structuredClone(v); } };
    const db = memoryDb(store);
    let seeds = 200, t = WINTER;
    const send = (user, ops) => play({ user, verified: true, ops, db, now: (t += 2000), seed: () => seeds++ });
    const find = THINGS.find((id) => CARDS[id]?.kind === 'material' && !CARDS[id].wild) ?? THINGS.find((id) => CARDS[id]);
    const ready = async () => {
        const v = structuredClone(store.get());
        v.saves.ana.data.player.xp = playerXpFor(T.player.unlocks.museum);
        v.saves.ana.data.stacks[find] = 1;
        store.set(v);
    };
    await send('ana', []);
    await ready();
    const r = await send('ana', [{ type: 'museumGive', find }]);
    assert.ok(!r.body.results[0].error, r.body.results[0].error);
    const letter = r.body.save.letters.find((l) => l.kind === 'museumFirst');
    assert.ok(letter);
    await send('ana', [{ type: 'claimLetter', at: letter.at, kind: 'museumFirst' }]);
    await send('ana', [{ type: 'restart' }]);
    assert.ok(store.get().saves.ana.data.museum.firsts.includes(find), 'the server says which finds were theirs');
    await ready();
    const again = await send('ana', [{ type: 'museumGive', find }]);
    assert.ok(!again.body.results[0].error, again.body.results[0].error);
    assert.equal(again.body.save.letters.filter((l) => l.kind === 'museumFirst').length, 0, 'no prize again');
    // the move itself: a find already paid is paid nothing
    const s = structuredClone(again.body.save);
    assert.deepEqual(applyOp(s, { type: 'museumFirst', find }, ctxAt(t)).result, { find, coins: 0, dust: 0, again: true });
});

test('the River\'s mill sells bait and rods with the Lake switched off, and not with the River switched off', (t) => {
    t.after(() => setLiveOff([]));
    const s = held([], 30).s;
    s.fishing.xp = fishingXpFor(T.fishing.river.mastery);
    const [bait] = Object.entries(T.fishing.bait).find(([, b]) => b.sold !== false && !(b.mastery > 1));
    const buy = { type: 'buyBait', bait, n: 1 };
    setLiveOff(['lake']);
    assert.throws(() => op(s, buy), /Lake is temporarily unavailable/, 'the Lake\'s shop is shut');
    assert.equal(op(s, { ...buy, water: 'river' }).result.n, 1, 'the mill is open');
    setLiveOff(['river']);
    assert.throws(() => op(s, { ...buy, water: 'river' }), /River is temporarily unavailable/);
    assert.equal(op(s, buy).result.n, 1);
    setLiveOff([]);
    const low = held([], 30).s;
    assert.throws(() => op(low, { ...buy, water: 'river' }), /River opens at fishing level/, 'the mill only once the River is open');
});
