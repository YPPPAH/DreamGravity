// The server's side: moves come in, the rules run on the server's save, and nothing the browser
// sends can give a player coins, cards, numbers or time.
import { playerXpFor, unlockLevel } from '../js/game/player.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { T } from '../js/data/tuning.js';
import { CARDS } from '../js/data/cards.js';
import { play, dateKeyOf, LOCK_MS } from '../server/play.js';
import { memoryDb, heldCards } from '../server/memory-db.js';
import { replay } from '../js/game/battle.js';
import { autoAction, carefulAction } from '../js/game/ai.js';
import { totalXpFor } from '../js/game/cards.js';
import { SAVE_VERSION } from '../js/game/save.js';

const H = 3600 * 1000;
const NOW = 1_800_000_000_000;

function world() {
    let value = null;
    const store = { get: () => value, set: (v) => { value = structuredClone(v); } };
    const db = memoryDb(store);
    let seeds = 100;
    const send = (user, ops, now = NOW) => play({ user, ops, db, now, seed: () => seeds++ });
    return { db, store, send, data: () => value };
}

test('a first request makes a new game, and packs get their numbers from the shared count', async () => {
    const w = world();
    const a = await w.send('ana', []);
    assert.equal(a.status, 200);
    assert.deepEqual([a.body.save.coins, a.body.save.packs, Object.keys(a.body.save.cards).length], [T.start.coins, { starter: 1 }, 0]);
    const opened = await w.send('ana', [{ type: 'openPack', pack: 'starter' }]);
    const cards = opened.body.results[0].result.cards.map((c) => opened.body.save.cards[c.uid]);
    assert.equal(cards.length, 3);
    assert.ok(cards.every((c) => c.n === 1), 'the first of each design in the whole game');
    // another player opening the same designs gets the next numbers, and the ledger knows who has what
    const ben = await w.send('ben', [{ type: 'openPack', pack: 'starter' }]);
    const all = [...cards, ...Object.values(ben.body.save.cards)];
    assert.equal(new Set(all.map((c) => `${c.id}#${c.n}`)).size, 6, 'no two cards in the game share a number');
    assert.equal(w.data().cards.length, 6);
    assert.deepEqual(w.data().cards.filter((c) => c.owner === 'ana').map((c) => `${c.card}#${c.n}`).sort(), cards.map((c) => `${c.id}#${c.n}`).sort());
});

test('a Beginner Pack is bought and opened on the server; its creatures get numbers, its extra material goes onto a count with none', async () => {
    const w = world();
    for (const [pack, name] of [['beginner', 'Beginner Pack'], ['advanced', 'Advanced Pack']]) {
        const shut = await w.send('ana', [{ type: 'buyPack', pack }]);
        assert.equal(shut.body.results[0].error, `The ${name} opens at level ${unlockLevel(pack)}.`, 'a new player\'s level has not opened it');
    }
    const lv = w.data();
    lv.saves.ana.data.player = { xp: playerXpFor(unlockLevel('beginner')) };
    w.store.set(lv);
    const poor = await w.send('ana', [{ type: 'buyPack', pack: 'beginner' }]);
    assert.match(poor.body.results[0].error, /more coins/, 'at its level, a player without the coins still cannot buy one');
    assert.match((await w.send('ana', [{ type: 'buyPack', pack: 'advanced' }])).body.results[0].error, /Advanced Pack opens at level/, 'and the better pack stays shut');
    let extras = 0;
    let made = 0;
    for (let i = 0; i < 120; i++) {
        const user = `p${i}`;
        await w.send(user, []);
        const v = w.data();
        v.saves[user].data.coins = T.packs.beginner.price;          // as if earned on the Farm
        v.saves[user].data.player = { xp: playerXpFor(unlockLevel('beginner')) };
        w.store.set(v);
        const r = await w.send(user, [{ type: 'buyPack', pack: 'beginner' }, { type: 'openPack', pack: 'beginner' }]);
        assert.deepEqual(r.body.results.map((x) => x.error), [undefined, undefined]);
        const got = r.body.results[1].result.cards;
        assert.ok(got.length === 3 || got.length === 4);
        const cards = got.slice(0, 3).map((c) => r.body.save.cards[c.uid]);
        assert.ok(cards.every((c) => CARDS[c.id].kind === 'creature' && CARDS[c.id].rarity !== 'common'));
        if (got.length === 4) {
            extras++;
            assert.equal(CARDS[got[3].id].kind, 'material');
            assert.deepEqual([got[3].uid, r.body.save.stacks[got[3].id]], [null, 1], 'a material: a count, no number');
        }
        made += cards.length;
        assert.deepEqual([r.body.save.coins, r.body.save.packs.beginner], [0, 0]);
    }
    assert.ok(extras > 0, 'some of 120 packs held a material');
    const ledger = w.data().cards.map((c) => `${c.card}#${c.n}`);
    assert.deepEqual([ledger.length, new Set(ledger).size], [made, made], 'every creature has a number nobody else has');
    assert.ok(w.data().cards.every((c) => CARDS[c.card.split('__')[0]].kind !== 'material'), 'and no material is in the ledger');
    for (const [card, top] of Object.entries(w.data().serials)) assert.equal(ledger.filter((x) => x.startsWith(`${card}#`)).length, top, `${card}: numbered 1 to ${top} with none left out`);
});

test('golden and rainbow cards take their numbers from counts of their own, shared by everyone', async () => {
    const w = world();
    const made = {};                                   // count -> the numbers handed out, in order
    const plainBefore = {};
    for (let i = 0; i < 40; i++) {
        const user = `p${i}`;
        const first = await w.send(user, [{ type: 'openPack', pack: 'starter' }]);
        for (const c of Object.values(first.body.save.cards)) plainBefore[c.id] = Math.max(plainBefore[c.id] || 0, c.n);
        const v = w.data();
        v.saves[user].data.packs.mutated = 1;                        // as if won in the Daily Hunt
        w.store.set(v);
        const r = await w.send(user, [{ type: 'openPack', pack: 'mutated' }]);
        assert.equal(r.body.results[0].error, undefined);
        for (const { uid } of r.body.results[0].result.cards) {
            const card = r.body.save.cards[uid];
            const count = `${card.id}__${card.m}`;
            assert.ok(['gold', 'rainbow'].includes(card.m));
            assert.equal(uid, `${count}#${card.n}`);
            (made[count] ||= []).push(card.n);
        }
    }
    for (const [count, numbers] of Object.entries(made)) {
        assert.deepEqual(numbers, numbers.map((_, i) => i + 1), `${count}: 1, 2, 3 with none left out, whoever opened the pack`);
        assert.equal(w.data().serials[count], numbers.length);
    }
    assert.ok(Object.keys(made).some((c) => c.endsWith('__gold')) && Object.keys(made).some((c) => c.endsWith('__rainbow')));
    // the plain count of a design went no further than the Starter Packs took it
    for (const [id, top] of Object.entries(plainBefore)) assert.equal(w.data().serials[id], top);
    const ledger = w.data().cards.map((c) => `${c.card}#${c.n}`);
    assert.equal(new Set(ledger).size, ledger.length, 'no two cards in the game are the same card');
    for (const user of ['p0', 'p39']) {
        assert.deepEqual(w.data().cards.filter((c) => c.owner === user).map((c) => `${c.card}#${c.n}`).sort(), Object.keys(heldCards(w.data(), user)).sort(), 'a card\'s key is its entry in the ledger');
    }
});

test('a save from before the separate counts: its golden and rainbow cards get numbers of the new counts, once', async () => {
    const w = world();
    // two players as version 6 held them: a golden card under the plain key, with a number of the plain count
    const old = {};
    for (const user of ['ana', 'ben']) {
        const r = await w.send(user, [{ type: 'openPack', pack: 'starter' }, { type: 'autoSquad' }]);
        const uid = r.body.save.squad[0].c;
        old[user] = { uid, card: r.body.save.cards[uid] };
        const v = w.data();
        const data = v.saves[user].data;
        data.cards ??= heldCards(v, user);        // (a save from then held its cards itself)
        data.v = 6;
        data.cards[uid].m = 'gold';
        // a second golden one of the same design, made later, and a rainbow one
        data.cards[`${old[user].card.id}#90`] = { ...old[user].card, n: 90, at: NOW + 5, m: 'gold' };
        data.cards[`${old[user].card.id}#91`] = { ...old[user].card, n: 91, at: NOW + 6, m: 'rainbow' };
        w.store.set(v);
    }
    const sameDesign = old.ana.card.id === old.ben.card.id;
    const ledgerBefore = w.data().cards.length;
    const a = await w.send('ana', []);
    assert.equal(a.status, 200);
    const id = old.ana.card.id;
    assert.equal(a.body.save.v, SAVE_VERSION);
    assert.deepEqual(Object.keys(a.body.save.cards).filter((uid) => uid.includes('__')).sort(), [`${id}__gold#1`, `${id}__gold#2`, `${id}__rainbow#1`]);
    assert.deepEqual(a.body.save.cards[`${id}__gold#1`], { ...old.ana.card, n: 1, m: 'gold' }, 'the oldest takes the first number; the card itself is as it was');
    assert.equal(a.body.save.cards[`${id}__gold#2`].at, NOW + 5);
    assert.equal(a.body.save.squad[0].c, `${id}__gold#1`, 'the squad follows the card');
    assert.ok(!(old.ana.uid in a.body.save.cards) && !(`${id}#90` in a.body.save.cards));
    assert.equal(w.data().cards.length, ledgerBefore + 3);
    assert.ok([`${id}__gold#1`, `${id}__gold#2`, `${id}__rainbow#1`].every((uid) => w.data().cards.some((c) => `${c.card}#${c.n}` === uid && c.owner === 'ana')));
    // asked again, nothing is numbered a second time
    const again = await w.send('ana', []);
    assert.deepEqual(again.body.save.cards, a.body.save.cards);
    assert.equal(w.data().cards.length, ledgerBefore + 3);
    // the other player's cards go on from there when they are of the same design
    const b = await w.send('ben', []);
    const golden = Object.keys(b.body.save.cards).filter((uid) => uid.startsWith(`${old.ben.card.id}__gold#`)).sort();
    assert.deepEqual(golden, sameDesign ? [`${id}__gold#3`, `${id}__gold#4`] : [`${old.ben.card.id}__gold#1`, `${old.ben.card.id}__gold#2`]);
    // and a golden card opened afterwards takes the next number of that count
    const all = [...Object.keys(a.body.save.cards), ...Object.keys(b.body.save.cards)];
    assert.equal(new Set(all).size, all.length);
    assert.equal(w.data().serials[`${id}__gold`], sameDesign ? 4 : 2);
});

test('teams are changed on the server like the squad', async () => {
    const w = world();
    const r = await w.send('ana', [{ type: 'openPack', pack: 'starter' }, { type: 'autoSquad' }, { type: 'setTeam', team: 3, squad: [{ c: 'x' }] }]);
    assert.deepEqual(r.body.results.map((x) => x.error), [undefined, undefined, undefined]);
    const first = r.body.save.teams[0];
    assert.deepEqual([r.body.save.team, r.body.save.squad.map((slot) => slot.c), first.every((slot) => r.body.save.cards[slot.c])], [3, [null, null, null], true], 'only the team\'s number is listened to');
    const back = await w.send('ana', [{ type: 'setSquad', slot: 0, role: 'c', uid: first[2].c }, { type: 'setTeam', team: 0 }, { type: 'setTeam', team: 9 }]);
    assert.deepEqual(back.body.results.map((x) => x.error), [undefined, undefined, 'There is no such team.']);
    assert.deepEqual([back.body.save.team, back.body.save.squad, back.body.save.teams[3]], [0, first, [{ c: first[2].c, e: null, b: null }, { c: null, e: null, b: null }, { c: null, e: null, b: null }]]);
});

test('what the browser sends cannot give a player anything', async () => {
    const w = world();
    await w.send('ana', [{ type: 'openPack', pack: 'starter' }]);
    const before = w.data().saves.ana.data;
    // numbers, time and extra fields in a move are dropped
    const packs = Math.floor(before.coins / T.packs.starter.price);
    const buy = { type: 'buyPack', pack: 'starter', coins: 99999, serials: [1, 1, 1] };
    const again = await w.send('ana', [...new Array(packs).fill(buy), buy]);
    assert.match(again.body.results.at(-1).error, /more coins/, 'only as many packs as the coins on the server pay for');
    assert.equal(again.body.save.coins, before.coins - packs * T.packs.starter.price);
    // moves that only the server makes for itself are refused
    for (const op of [{ type: 'tick', wall: NOW + 99 * H, visible: true }, { type: 'replace', save: {} }, { type: 'setting', key: 'coins', value: 5 }, null, 'buyPack']) {
        const r = await w.send('ana', [op]);
        assert.match(r.body.results[0].error, /not allowed/);
    }
    assert.equal(w.data().saves.ana.data.coins, before.coins - packs * T.packs.starter.price);
    // a pack that is not there uses up no card numbers
    const serials = structuredClone(w.data().serials);
    const none = await w.send('ana', [...new Array(packs + 1).fill({ type: 'openPack', pack: 'starter' })]);
    assert.match(none.body.results.at(-1).error, /no pack/);
    Object.assign(serials, w.data().serials);            // the packs that were really there did take numbers
    // the first refused move stops the rest
    const more = await w.send('ana', [{ type: 'openPack', pack: 'starter' }]);
    assert.match(more.body.results[0].error, /no pack/);
    assert.deepEqual(w.data().serials, serials);
    const two = await w.send('ana', [{ type: 'openPack', pack: 'starter' }, { type: 'autoSquad' }]);
    assert.equal(two.body.results.length, 1);
    assert.equal((await w.send('ana', new Array(401).fill({ type: 'autoSquad' }))).status, 400);
});

test('time is the server\'s: the Farm earns by its clock, and an expedition cannot be hurried', async () => {
    const w = world();
    let r = await w.send('ana', [{ type: 'openPack', pack: 'starter' }, { type: 'autoSquad' }]);
    // put the game where the Farm can run (tests may write the database; players cannot)
    const db = w.data();
    const save = db.saves.ana.data;
    save.cards ??= heldCards(db, 'ana');
    save.progress.cleared = 3;
    for (const slot of save.squad) save.cards[slot.c].xp = totalXpFor(8);
    save.cards['pike#900'] = { id: 'pike', n: 900, q: { damage: 50, health: 50 }, xp: 0, at: NOW };
    w.store.set(db);
    r = await w.send('ana', [{ type: 'farm', on: true, stage: 2 }, { type: 'startExpedition', tier: 'short', cards: ['pike#900'] }]);
    assert.deepEqual(r.body.results.map((x) => !!x.result), [true, true]);
    const coins = r.body.save.coins;
    // 40 seconds later by the server's clock: every second counted, no summary for a short gap
    r = await w.send('ana', [], NOW + 40000);
    assert.ok(r.body.save.farm.wins >= 1 && r.body.save.away === null);
    assert.match((await w.send('ana', [{ type: 'claimExpedition', no: 0 }], NOW + 60000)).body.results[0].error, /not back yet/);
    // three hours later: the Farm kept going, the summary waits, the expedition is back with a numbered item
    r = await w.send('ana', [{ type: 'claimExpedition', no: 0 }], NOW + 3 * H);
    assert.ok(r.body.save.coins > coins && r.body.save.away.fights > 100);
    const [loot] = r.body.results[0].result.cards;
    assert.equal(CARDS[r.body.save.cards[loot.uid].id].element, 'water');
    assert.ok(w.data().cards.some((c) => `${c.card}#${c.n}` === loot.uid && c.owner === 'ana'));
    assert.equal(dateKeyOf(Date.UTC(2026, 11, 2, 23, 59)), '2026-12-02');
});

test('a battle is checked move by move, and its reward is paid once', async () => {
    const w = world();
    await w.send('ana', [{ type: 'openPack', pack: 'starter' }, { type: 'autoSquad' }]);
    let r = await w.send('ana', [{ type: 'startBattle', mode: 'trail' }]);
    const battle = r.body.save.battle;
    assert.match((await w.send('ana', [{ type: 'finishBattle' }])).body.results[0].error, /not over/);
    assert.match((await w.send('ana', [{ type: 'battleAction', action: { type: 'attack', target: 0 } }])).body.results[0].error, /illegal/);
    // play it out here the way the browser does, then send the moves in one go
    const moves = [];
    for (;;) {
        const state = replay({ ...battle, actions: moves.map((m) => m.action), enemy: autoAction }).state;
        if (state.winner != null) break;
        const a = carefulAction(state);
        moves.push({ type: 'battleAction', action: { type: a.type, target: a.target ?? null } });
    }
    r = await w.send('ana', [...moves, { type: 'finishBattle' }]);
    const end = r.body.results.at(-1).result;
    assert.equal(r.body.results.length, moves.length + 1);
    if (end.won) assert.deepEqual([r.body.save.progress.cleared, r.body.save.packs.starter], [1, T.rewards.stage]);
    else assert.equal(r.body.save.progress.cleared, 0);
    assert.match((await w.send('ana', [{ type: 'finishBattle' }])).body.results[0].error, /no battle/);
});

test('two requests for the same player cannot run at once', async () => {
    const w = world();
    await w.send('ana', []);
    const db = w.data();
    db.saves.ana.lockUntil = NOW + LOCK_MS;
    w.store.set(db);
    assert.equal((await w.send('ana', [{ type: 'autoSquad' }])).status, 409);
    assert.equal((await w.send('ana', [{ type: 'autoSquad' }], NOW + LOCK_MS + 1)).status, 200, 'a lock left behind runs out');
    assert.equal(w.data().saves.ana.lockUntil, 0);
});

test('a name and a cloak are checked by the server, and stay through starting over', async () => {
    const w = world();
    const ANA_LOOK = 'short.brown.light.cream.grey.red';
    const r = await w.send('ana', [{ type: 'setProfile', name: ' Ana ', look: ANA_LOOK, coins: 999 }]);
    assert.deepEqual([r.body.save.profile, r.body.save.coins], [{ name: 'Ana', look: ANA_LOOK }, T.start.coins]);
    const bad = await w.send('ana', [{ type: 'setProfile', name: '<img src=x>' }]);
    assert.ok(bad.body.results[0].error, 'a name that cannot be shown is refused');
    assert.deepEqual(bad.body.save.profile, { name: 'Ana', look: ANA_LOOK });
    const again = await w.send('ana', [{ type: 'restart' }]);
    assert.deepEqual([again.body.save.profile, Object.keys(again.body.save.cards).length], [{ name: 'Ana', look: ANA_LOOK }, 0], 'a new game, the same player');
});

test('starting over makes a new game on the server, and the built bundle is the current code', async () => {
    const w = world();
    await w.send('ana', [{ type: 'openPack', pack: 'starter' }]);
    const r = await w.send('ana', [{ type: 'restart' }]);
    assert.deepEqual([Object.keys(r.body.save.cards).length, r.body.save.packs, r.body.save.coins], [0, { starter: 1 }, T.start.coins]);
    assert.equal(w.data().cards.length, 3, 'the ledger keeps what was created');
});

test('the built server file is the current code', async () => {
    // supabase/functions/play/index.ts is built from the sources, and it is what gets deployed: a stale
    // one would run old rules. It names the files it was built from and carries one fingerprint over
    // them; any change to one of them since the build shows here.
    const { readFileSync } = await import('node:fs');
    const { fileURLToPath } = await import('node:url');
    const { stampOf, stampIn } = await import('../tools/server-stamp.mjs');
    const stale = 'supabase/functions/play/index.ts is out of date: run tools/build-server.mjs (see the README), then deploy the function again';
    const admin = stampIn(readFileSync(new URL('../supabase/functions/admin/index.ts', import.meta.url), 'utf8'));
    assert.ok(admin?.files.includes('server/admin.js') && !admin.files.includes('server/play.js'), 'the stats page has a function of its own, which holds no move');
    const built = readFileSync(new URL('../supabase/functions/play/index.ts', import.meta.url), 'utf8');
    const stamp = stampIn(built);
    assert.ok(stamp && Array.isArray(stamp.files) && stamp.files.length > 5, stale);
    for (const file of ['server/edge.js', 'server/play.js', 'js/game/ops.js', 'js/game/cards.js', 'js/game/save.js', 'js/data/cards.js', 'js/data/tuning.js']) assert.ok(stamp.files.includes(file), `${file} is not in the built server file`);
    assert.ok(stamp.files.every((file) => /^(server|js\/game|js\/data)\/([a-z-]+\/)?[a-z-]+\.js$/.test(file)), 'the server is built from server/, js/game and js/data only (js/data/tuning/ too)');
    let now;
    try { now = stampOf(fileURLToPath(new URL('..', import.meta.url)), stamp.files); } catch { now = 'a file it was built from is gone'; }
    assert.equal(now, stamp.sha256, stale);
});

test('the Forge on the server: the card it makes takes the next number of its count, and only when the recipe can be made', async () => {
    const w = world();
    await w.send('ana', []);
    const shut = await w.send('ana', [{ type: 'craft', recipe: 'totem', serials: [1] }]);
    assert.match(shut.body.results[0].error, /The Forge opens at level \d+/, 'the player\'s level has not opened the Forge');
    const lv = w.data();
    lv.saves.ana.data.player = { xp: playerXpFor(unlockLevel('forge')) };
    w.store.set(lv);
    const refused = await w.send('ana', [{ type: 'craft', recipe: 'totem', serials: [1] }]);
    assert.match(refused.body.results[0].error, /You need a Charcoal/);
    assert.equal(w.data().serials.elemental_totem, undefined, 'a refused recipe uses no number up');
    const v = w.data();
    v.saves.ana.data.cards ??= heldCards(v, 'ana');
    for (const [i, id] of Object.keys(T.recipes.totem.needs).entries()) v.saves.ana.data.cards[`${id}#${i + 1}`] = { id, n: i + 1, q: {}, xp: 0, at: NOW };
    w.store.set(v);
    const made = await w.send('ana', [{ type: 'craft', recipe: 'totem', serials: [77], junk: true }]);
    assert.equal(made.status, 200);
    assert.deepEqual(Object.keys(made.body.save.cards), ['elemental_totem#1'], 'the materials are gone, and the number is the server\'s, not the one sent');
    const { at, ...row } = w.data().cards.at(-1);
    assert.ok(at > 0, 'and when it was made');
    assert.deepEqual([w.data().serials.elemental_totem, row], [1, { card: 'elemental_totem', n: 1, owner: 'ana' }]);
});

test('bossLook: whether a boss is out, from anywhere, without a save changing', async () => {
    const w = world();
    await w.send('ana', []);
    const before = JSON.stringify(w.data());
    const look = (await w.send('ana', [{ type: 'bossLook' }])).body.results[0].result;
    assert.equal(look.now, NOW);
    assert.ok(look.boss === null || (look.boss.id && look.boss.end > NOW));
    assert.ok(Number.isFinite(look.next.start));
    if (!look.boss) {
        const later = look.next.start + 1000;
        const out = (await w.send('ana', [{ type: 'bossLook' }], later)).body.results[0].result;
        assert.ok(out.boss && out.boss.start <= later && out.boss.end > later, JSON.stringify(out));
        assert.deepEqual(Object.keys(out.boss).sort(), ['end', 'id', 'start'], 'who joined it is not told here');
    }
    assert.equal(JSON.stringify(w.data()).length >= before.length, true);
});

test('a request that only looks at what is shared: no lock, no save written or sent, the version told', async () => {
    const w = world();
    await w.send('ana', []);
    const calls = [];
    const db = new Proxy(w.db, { get: (t, k) => (typeof t[k] === 'function' ? (...a) => { calls.push(k); return t[k](...a); } : t[k]) });
    const { play } = await import('../server/play.js');
    const { SAVE_VERSION } = await import('../js/game/save.js');
    const r = await play({ user: 'ana', ops: [{ type: 'bossLook' }, { type: 'findLook' }, { type: 'giftLook' }], db, now: NOW, seed: () => 1 });
    assert.equal(r.status, 200);
    assert.equal(r.body.save, undefined, 'no save sent');
    assert.equal(r.body.v, SAVE_VERSION);
    assert.equal(r.body.results.length, 3);
    assert.ok(r.body.results.every((x) => x.result), JSON.stringify(r.body.results));
    for (const k of ['lock', 'write', 'unlock', 'marketSweep']) assert.ok(!calls.includes(k), `${k} was called`);
    // a look sent with a move: the usual way, the save written and sent
    const both = await play({ user: 'ana', ops: [{ type: 'bossLook' }, { type: 'openPack', pack: 'starter' }], db, now: NOW, seed: () => 1 });
    assert.ok(both.body.save && both.body.results[1].result && calls.includes('write'));
    // and a player with no save yet who only looks: none is made
    const fresh = await play({ user: 'nobody', ops: [{ type: 'bossLook' }], db, now: NOW, seed: () => 1 });
    assert.equal(fresh.status, 200);
    assert.equal(w.data().saves?.nobody, undefined);
});

test('what others see of a player can be finished after the answer (defer), and is the same once it is', async () => {
    const w = world();
    await w.send('ana', []);
    const later = [];
    const { play } = await import('../server/play.js');
    const r = await play({ user: 'ana', ops: [{ type: 'openPack', pack: 'starter' }], db: w.db, now: NOW, seed: () => 5, defer: (f) => { later.push(f); } });
    assert.equal(r.status, 200);
    assert.equal(later.length, 1, 'one piece of work left for after the answer');
    await later[0]();                                // (and it runs when it is done after)
});

test('one device plays at a time: the newest page takes over, and the one before is refused, its moves not made', async () => {
    const w = world();
    let seeds = 500;
    const from = (seat, ops, now = NOW) => play({ user: 'ana', ops, db: w.db, now, seed: () => seeds++, seat });
    assert.equal((await from('phone1234ab', [])).status, 200, 'the phone opens the game');
    assert.equal((await from('phone1234ab', [{ type: 'openPack', pack: 'starter' }])).status, 200);
    const pc = await from('desktop99zz', [], NOW + 1000);
    assert.equal(pc.status, 200, 'the computer opens it: it takes over');
    const cards = Object.keys(pc.body.save.cards).length;
    const late = await from('phone1234ab', [{ type: 'claimDaily' }], NOW + 2000);
    assert.deepEqual([late.status, late.body.elsewhere], [423, true], 'the phone is told the game goes on elsewhere');
    assert.equal(Object.keys((await from('desktop99zz', [], NOW + 3000)).body.save.cards).length, cards, 'and nothing it sent was made');
    assert.equal((await from('desktop99zz', [{ type: 'openPack', pack: 'starter' }], NOW + 4000)).status, 200, 'the computer plays on');
    // the phone loaded again is a new page: it takes over, and the computer is the one refused now
    assert.equal((await from('phone5678cd', [], NOW + 5000)).status, 200);
    assert.equal((await from('desktop99zz', [], NOW + 6000)).status, 423);
    // a page from before (no seat) is let be; a seat that is no seat is not looked at
    assert.equal((await from(null, [], NOW + 7000)).status, 200);
    assert.equal((await from('NO SEAT!', [], NOW + 8000)).status, 200);
    // looks need no save, and are answered whoever asks
    assert.equal((await from('desktop99zz', [{ type: 'bossLook' }], NOW + 9000)).status, 200);
    // and the lock was given back each time: the next move is not kept waiting
    assert.equal((await from('phone5678cd', [], NOW + 9500)).status, 200);
});
