// A badge worn by the name (js/game/sheet.js BADGES, the wearBadge move, js/ui/badges.js): one the player has earned,
// or none; others see its plate by the name over the head and in the chat (it rides on the lobby's look word).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { T } from '../js/data/tuning.js';
import { playerXpFor, unlockLevel } from '../js/game/player.js';
import { newSave, migrate, startOver } from '../js/game/save.js';
import { applyOp } from '../js/game/ops.js';
import { sheetOf, cleanSheet, BADGES, BADGE_GROUPS, isBadge, hasBadge, wornBadge } from '../js/game/sheet.js';
import { setLiveOff, offFor, SWITCHES } from '../js/data/features.js';
import { createLobby, wornLook, readWorn } from '../js/ui/lobby.js';
import { PLAIN_LOOK } from '../js/game/profile.js';
import { play } from '../server/play.js';
import { memoryDb } from '../server/memory-db.js';
import { weekKey, townOrder } from '../js/game/town.js';

const NOW = Date.UTC(2026, 11, 7, 15, 30);
const op = (s, o) => applyOp(s, o, { now: NOW }).save;
function started() {
    let s = newSave(5, NOW);
    s = op(s, { type: 'openPack', pack: 'starter' });
    return op(s, { type: 'autoSquad' });
}

test('a badge is worn by the name once the player has it: none, or another, at any time', () => {
    let s = started();
    assert.throws(() => op(s, { type: 'wearBadge', badge: 'champion' }), /not yours yet/, 'not earned: refused');
    for (const bad of ['nope', 42, '', undefined, { id: 'champion' }, 'Champion']) {
        assert.throws(() => op(s, { type: 'wearBadge', badge: bad }), /no such badge/, `no such badge: ${JSON.stringify(bad)}`);
    }
    for (const bad of ['__proto__', 'toString']) assert.throws(() => op(s, { type: 'wearBadge', badge: bad }));      // (refused before: js/game/ops.js checkOp)
    s.fishing.first = true;                               // (first on the fishing leaderboard: the champion's cup)
    const r = applyOp(s, { type: 'wearBadge', badge: 'champion' }, { now: NOW });
    assert.deepEqual([r.save.badge, r.result], ['champion', { badge: 'champion' }]);
    s = r.save;
    s.deep.first = true;
    s = op(s, { type: 'wearBadge', badge: 'deepest' });
    assert.equal(s.badge, 'deepest', 'another one of theirs, at once');
    const off = applyOp(s, { type: 'wearBadge', badge: null }, { now: NOW });
    assert.deepEqual(['badge' in off.save, off.result], [false, { badge: null }], 'none');
    assert.equal(op(s, { type: 'wearBadge', badge: 'deepest' }).badge, 'deepest', 'the same again changes nothing');
});

test('the badge worn shows only while the player has it, and while badges are switched on', () => {
    const s = started();
    s.fishing.first = true;
    const worn = op(s, { type: 'wearBadge', badge: 'champion' });
    assert.equal(wornBadge(worn), 'champion');
    assert.deepEqual([sheetOf(worn).w, cleanSheet(sheetOf(worn)).w], ['champion', 'champion'], 'on the profile sheet too');
    // (a badge the save no longer shows: a save from elsewhere, an older one)
    const lost = structuredClone(worn);
    lost.fishing.first = false;
    assert.equal(wornBadge(lost), null);
    assert.equal('w' in sheetOf(lost), false);
    assert.equal(wornBadge({ ...worn, badge: 'nope' }), null);
    assert.equal(wornBadge(null), null);
    try {
        setLiveOff(['badges']);
        assert.equal(wornBadge(worn), null, 'switched off: none shows');
        assert.equal('w' in sheetOf(worn), false);
        assert.ok(offFor({ type: 'wearBadge', badge: 'champion' }), 'and none is put on');
        assert.throws(() => op(s, { type: 'wearBadge', badge: 'champion' }), /^Error: Badges by the name are temporarily unavailable\.$/);
        assert.throws(() => op(worn, { type: 'wearBadge', badge: null }), /temporarily unavailable/, 'nor taken off: it is only not shown');
        assert.equal(offFor({ type: 'setProfile', name: 'Ana' }), null, 'only that move');
    } finally { setLiveOff([]); }
    assert.equal(wornBadge(worn), 'champion', 'on again: it shows again');
    const sw = SWITCHES.find((w) => w.id === 'badges');
    assert.ok(sw && /^[a-z]{1,24}$/.test(sw.id));
});

test('a sheet from elsewhere says a badge worn only when it is a badge it also says the player has', () => {
    const s = started();
    s.fishing.first = true;
    const p = sheetOf(op(s, { type: 'wearBadge', badge: 'champion' }));
    assert.equal(cleanSheet({ ...p, w: 'perfect' }).w, undefined, 'a badge not among theirs');
    assert.equal(cleanSheet({ ...p, w: 'nope', b: [...p.b, 'nope'] }).w, undefined, 'no such badge');
    assert.equal(cleanSheet({ ...p, w: ['champion'] }).w, undefined);
    assert.equal(cleanSheet({ ...p, w: undefined }).w, undefined);
});

test('the badge worn is kept by the save, checked when it is read, and stays through starting over', () => {
    const s = started();
    Object.values(s.cards)[0].u = T.upgrade.max;              // (an item at +10: the forged badge, which a new game has not got)
    const worn = op(s, { type: 'wearBadge', badge: 'forged' });
    assert.equal(migrate(JSON.stringify(worn)).badge, 'forged');
    for (const bad of ['<img src=x>', 7, 'x'.repeat(40), { a: 1 }]) assert.equal('badge' in migrate(JSON.stringify({ ...worn, badge: bad })), false, `${JSON.stringify(bad)}: dropped`);
    const again = startOver(worn, newSave(1, NOW));
    assert.equal(again.badge, 'forged', 'kept for the new game');
    assert.equal(wornBadge(again), null, 'shown once the new game has it again');
    again.cards.x = { id: Object.values(s.cards)[0].id, u: T.upgrade.max };
    assert.equal(wornBadge(again), 'forged');
    assert.equal('badge' in startOver(started(), newSave(1, NOW)), false, 'none: none');
    // (one kept through starting over, as the fishing leaderboard's first place is: worn on at once)
    const champ = started();
    champ.fishing.first = true;
    assert.equal(wornBadge(startOver(op(champ, { type: 'wearBadge', badge: 'champion' }), newSave(1, NOW))), 'champion');
});

test('the four new badges come from what the save keeps', () => {
    const s = started();
    for (const id of ['giant', 'forged', 'museum-first', 'town-gold']) assert.equal(hasBadge(s, id), false, `${id}: a new game has not got it`);
    // an item at the top of its upgrades
    const item = Object.values(s.cards)[0];
    item.u = T.upgrade.max - 1;
    assert.equal(hasBadge(s, 'forged'), false);
    item.u = T.upgrade.max;
    assert.equal(hasBadge(s, 'forged'), true);
    // first of everybody to give a find to the Museum (the server's Hall of Firsts)
    s.museum.firsts = ['minnow'];
    assert.equal(hasBadge(s, 'museum-first'), true);
    // a share of a fallen Giant's loot: kept for good once paid (and a letter of it from before: as good)
    const week = '2026-12-07';
    const fell = op(s, { type: 'giantPrize', week, fell: true, mine: 500, hp: 1000 });
    assert.ok(fell.badges.includes('giant') && hasBadge(fell, 'giant'));
    const escaped = op(s, { type: 'giantPrize', week, fell: false });
    assert.equal(hasBadge(escaped, 'giant'), false, 'it got away: no badge');
    assert.equal(hasBadge({ ...s, letters: [{ kind: 'giantWon', week }] }, 'giant'), true);
    // a town project's gold mark: its letter (from before), or kept for good
    const gold = T.town.marks.at(-1).id;
    assert.equal(hasBadge({ ...s, letters: [{ kind: 'townMark', board: T.town.marks[0].id }] }, 'town-gold'), false, 'not the first mark');
    assert.equal(hasBadge({ ...s, letters: [{ kind: 'townMark', board: gold }] }, 'town-gold'), true);
    assert.equal(hasBadge({ ...s, badges: ['town-gold'] }, 'town-gold'), true);
    // all in their groups, and each one a badge
    assert.ok(BADGES.every((b) => BADGE_GROUPS.includes(b.group) && isBadge(b.id)));
    assert.equal(new Set(BADGES.map((b) => b.id)).size, BADGES.length);
});

test('every badge has its plate: a 13 x 13 picture', () => {
    for (const b of BADGES) {
        const file = new URL(`../assets/badge/${b.id}.png`, import.meta.url);
        assert.ok(existsSync(file), `${b.id}: assets/badge/${b.id}.png (python3 tools/art/badges.py)`);
        const png = readFileSync(file);
        assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [13, 13], b.id);
        assert.ok(/^[a-z0-9-]{1,32}$/.test(b.id), `${b.id}: an id the save keeps`);
    }
});

// ---- the lobby: the badge worn rides on the look word ('<look>~<badge>'), so the record keeps its ten keys

test('a badge rides on the look word, and a word that is not a badge shows none', () => {
    const look = 'short.brown.light.cream.grey.red';
    assert.equal(wornLook(look, null), look, 'none: the look as it was (older pages read it as ever)');
    assert.equal(wornLook(look, 'champion'), `${look}~champion`);
    assert.deepEqual(readWorn(`${look}~champion`), { look, badge: 'champion' });
    assert.deepEqual(readWorn(look), { look, badge: null });
    assert.deepEqual(readWorn(`${look}~nope`), { look, badge: null }, 'no such badge');
    assert.deepEqual(readWorn('<b>~champion'), { look: PLAIN_LOOK, badge: 'champion' }, 'a look that is none: the plain one');
    assert.deepEqual(readWorn(42), { look: PLAIN_LOOK, badge: null });
    assert.deepEqual(readWorn(undefined), { look: PLAIN_LOOK, badge: null });
    assert.deepEqual(readWorn(`${look}~champion~perfect`).badge, 'champion');
});

/** A clock whose timers move only when the test says so, and a channel for presence and messages. */
function room() {
    let t = 1_800_000_000_000;
    let seq = 0;
    const due = [];
    const later = (fn, ms) => { const job = { at: t + Math.max(0, ms), seq: seq++, fn }; due.push(job); return () => { const i = due.indexOf(job); if (i >= 0) due.splice(i, 1); }; };
    const pass = (ms) => {
        const end = t + ms;
        for (;;) {
            due.sort((a, b) => a.at - b.at || a.seq - b.seq);
            if (!due.length || due[0].at > end) break;
            const job = due.shift();
            t = job.at;
            job.fn();
        }
        t = end;
    };
    const clients = new Map();
    const records = () => Object.fromEntries([...clients.values()].filter((c) => c.record).map((c) => [c.key, [{ presence_ref: 'x', ...c.record }]]));
    const sync = () => { for (const h of clients.keys()) h.onPresence(records()); };
    const open = (h) => {
        const me = { key: h.key, record: null };
        clients.set(h, me);
        later(() => h.onStatus('on'), 0);
        return {
            track(r) { me.record = structuredClone(r); sync(); },
            send(event, payload) { for (const o of clients.keys()) if (o !== h) o.onMessage(event, structuredClone(payload)); },
            close() { clients.delete(h); sync(); },
        };
    };
    const written = (key) => [...clients.values()].find((c) => c.key === key)?.record;
    const forge = (extra) => { for (const h of clients.keys()) h.onPresence({ ...records(), ...extra }); };
    return { now: () => t, later, pass, open, written, forge };
}

test('others see the badge worn by the name, over the head and in the chat; one taken off goes', () => {
    const r = room();
    const look = 'short.brown.light.cream.grey.red';
    const ana = { name: 'Ana', look, badge: 'champion', pet: 'cat', hat: 'tophat', rod: 'oak', animal: 'dog' };
    const heard = [];
    const make = (key, me) => createLobby({ key, me, at: [126, 158], size: [240, 260], open: r.open, now: r.now, later: r.later, onChat: (from, m) => heard.push([from.name, from.badge, m]) });
    const a = make('aaaa1111', () => ({ ...ana }));
    const b = make('bbbb2222', () => ({ name: 'Ben', look: 'teal' }));
    a.join(); b.join();
    r.pass(3000);
    const seen = () => b.players.find((p) => p.key === 'aaaa1111');
    assert.deepEqual([seen().name, seen().look, seen().badge], ['Ana', look, 'champion']);
    assert.equal(a.players.find((p) => p.key === 'bbbb2222').badge, null, 'none worn: none');
    assert.ok(Object.keys(r.written('aaaa1111')).length <= 10, `ten keys at most, with every extra on (${Object.keys(r.written('aaaa1111'))})`);
    assert.equal(r.written('aaaa1111').look, `${look}~champion`);
    // the chat: the speaker's badge, as presence says it
    a.chat('look at my cup');
    assert.deepEqual(heard, [['Ana', 'champion', 'look at my cup']]);
    // taken off
    ana.badge = null;
    r.pass(31000);
    a.refresh();
    r.pass(1100);
    assert.deepEqual([seen().look, seen().badge], [look, null]);
    // a record that says a badge that is none: none shown, the look kept
    r.forge({ cccc3333: [{ name: 'Fake', look: `${look}~crown`, x: 1, y: 1, n: 1 }] });
    assert.deepEqual(b.players.filter((p) => p.key === 'cccc3333').map((p) => [p.look, p.badge]), [[look, null]]);
});

// ---- the server: the move is let through, and the rules decide

function world() {
    let value = null;
    const store = { get: () => value, set: (v) => { value = structuredClone(v); } };
    const db = memoryDb(store);
    let seeds = 100;
    const send = (user, ops, now = NOW) => play({ user, ops, db, now, seed: () => seeds++ });
    const edit = (user, fn) => { const v = structuredClone(store.get()); fn(v.saves[user].data); store.set(v); };
    return { send, edit, saveOf: (user) => store.get().saves[user].data };
}

test('the server lets a badge be worn, refuses one not earned, and takes nothing else from the move', async () => {
    const w = world();
    await w.send('ana', []);
    const no = await w.send('ana', [{ type: 'wearBadge', badge: 'champion' }]);
    assert.match(no.body.results[0].error, /not yours yet/);
    assert.equal('badge' in w.saveOf('ana'), false);
    w.edit('ana', (d) => { d.fishing.first = true; });
    const coins = w.saveOf('ana').coins;
    const yes = await w.send('ana', [{ type: 'wearBadge', badge: 'champion', coins: 99999, fishing: { first: true } }]);
    assert.deepEqual([yes.body.results[0].error, yes.body.save.badge, w.saveOf('ana').badge, w.saveOf('ana').coins], [undefined, 'champion', 'champion', coins]);
    const off = await w.send('ana', [{ type: 'wearBadge', badge: null }]);
    assert.deepEqual([off.body.results[0].error, 'badge' in w.saveOf('ana')], [undefined, false]);
});

test('a town project filled to its gold mark: the badge, kept for good', async () => {
    let value = null;
    const store = { get: () => value, set: (v) => { value = structuredClone(v); } };
    const db = memoryDb(store);
    let seeds = 300;
    const T0 = Date.UTC(2026, 11, 21, 10);
    const send = (user, ops, now) => play({ user, verified: true, ops, db, now, seed: () => seeds++ });
    const order = townOrder(weekKey(T0));
    await send('ana', [], T0);
    const v = structuredClone(store.get());
    Object.assign(v.saves.ana.data.stacks, Object.fromEntries(order.rows.map((r) => [r.id, 1000])));
    v.saves.ana.data.player.xp = playerXpFor(unlockLevel('town'));          // (the town's projects open at level 4)
    store.set(v);
    const r = await send('ana', [{ type: 'townGive', items: Object.fromEntries(order.rows.map((x) => [x.id, x.need])) }], T0 + 2000);
    assert.equal(r.body.results[0].result.town.reached, T.town.marks.length);
    const s = store.get().saves.ana.data;
    assert.ok(s.badges.includes('town-gold') && hasBadge(s, 'town-gold'));
});
