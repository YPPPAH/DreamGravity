// A town building locked by the owner (the owner, 2026-12-31: "if a building is built by ending the project its take down
// should change for a lock instead"): it stands, every gift to it kept, but nobody goes in or uses it (js/data/features.js
// LOCKS, kept as the switches' row of its id); one built for a test on the stats page is taken down instead, and what was
// given to its project is kept on record (rule 14: server/admin.js adminTown, tools/supabase/schema.sql town_built_admin).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { T } from '../js/data/tuning.js';
import { TOWN_BUILT } from '../js/data/townbuilt.js';
import { SWITCHES, LOCKS, setLiveOff, offSwitch, offFor, offWords, featureOn } from '../js/data/features.js';
import { setBuilt } from '../js/game/townbuilt.js';
import { townOrder } from '../js/game/town.js';
import { applyOp } from '../js/game/ops.js';
import { newSave } from '../js/game/save.js';
import { playerXpFor, unlockLevel } from '../js/game/player.js';
import { play, forgetBuilt, forgetSwitches } from '../server/play.js';
import { adminTown, adminSwitches } from '../server/admin.js';
import { memoryDb } from '../server/memory-db.js';
import { useLang, tr } from '../js/lang/index.js';
import * as es from '../js/lang/es/index.js';

const T0 = Date.UTC(2027, 0, 4, 12);
const ctx = (now = T0) => ({ now, dateKey: new Date(now).toISOString().slice(0, 10) });

test('each town project has its lock: by its building\'s id, named as the game names it, no switch of the Switches part, no other place\'s id', async () => {
    const { SCENES } = await import('../js/ui/scenes.js');
    assert.deepEqual(LOCKS.map((l) => l.id), T.town.projects.map((p) => p.id));
    for (const l of LOCKS) {
        assert.equal(l.name, `The ${T.town.projects.find((p) => p.id === l.id).name}`);
        assert.ok(/^[a-z]{1,24}$/.test(l.id) && !SWITCHES.some((w) => w.id === l.id), 'a row of its own in the switches table');
        assert.ok(TOWN_BUILT[l.id], 'it stands somewhere once built');
        // (its id shuts what has it: only its own place, or the room behind its door)
        for (const [sc, scene] of Object.entries(SCENES)) {
            if (sc === TOWN_BUILT[l.id].to) continue;
            assert.ok(!scene.places?.[l.id], `${sc} has no place ${l.id}`);
        }
    }
});

test('locked, the town hall stands but is shut: its door says so, its room sends the player out, no gift goes to its board; unlocked, open again', async (t) => {
    const { sceneOpen } = await import('../js/ui/scenes.js');
    t.after(() => { setLiveOff([]); setBuilt([]); useLang('en'); });
    const s = newSave(3, T0);
    s.player.xp = playerXpFor(unlockLevel('town'));
    setBuilt(['townhall']);
    setLiveOff([]);
    assert.equal(sceneOpen(s, 'townhall'), true);
    const give = { type: 'townGive', items: { [townOrder('clocktower').rows[0].id]: 1 }, project: 'clocktower' };
    // (town buildings on, as the server says once it names the buildings' switch not off: the board is in the town hall)
    setLiveOff(['townhall']);
    assert.equal(sceneOpen(s, 'townhall'), false, 'its room shut: a player in it is sent out (js/ui/main.js shutOut)');
    assert.equal(featureOn('townhall'), false, 'its door on the Plaza: "Closed for now" (js/ui/places.js), the toast when walked to');
    assert.equal(offSwitch('townhall').id, 'townhall');
    assert.equal(offSwitch('town'), null, 'the projects\' own switch is not it');
    assert.equal(offFor(give, s)?.id, 'townhall');
    assert.throws(() => applyOp(s, give, ctx()), /^Error: The Town hall is temporarily unavailable\.$/);
    useLang('es', es.default, es.fix);
    assert.equal(tr(offWords(offSwitch('townhall'))), 'El Ayuntamiento: no disponible por ahora.');
    useLang('en');
    // town buildings switched off: nothing stands, the lot takes the gifts again, the lock is not in the way
    setLiveOff(['townhall', 'buildings']);
    assert.equal(offFor(give, s)?.id, undefined);
    // unlocked: open again
    setLiveOff([]);
    assert.equal(sceneOpen(s, 'townhall'), true);
    assert.equal(offFor(give, s), null);
});

test('the stats page: Lock for a building its project finished, Take down for one built here; the Switches part never lists a lock', async () => {
    const { townList, townState } = await import('../admin/town.js');
    let value = { owners: ['boss'], townBuilt: { townhall: { week: '2026-12-28', at: T0 } }, town: { townhall: { 'u|bark': { name: 'Ana', n: 9 } } } };
    const db = memoryDb({ get: () => value, set: (v) => { value = structuredClone(v); } });
    const ask = (town) => adminTown({ user: 'boss', verified: true, town, now: T0, db });
    townState.got = (await ask({ do: 'set', id: 'garden', built: true })).body;
    let page = townList();
    assert.match(page, /<b>Town hall<\/b><small>Built the week of 2026-12-28<\/small>[^]*?data-town-lock="townhall" data-locked="1"[^>]*>Lock</);
    assert.match(page, /<b>Flower garden<\/b><small>Built here[^]*?data-building="garden" data-built="0"[^>]*>Take down</);
    assert.ok(!/data-building="townhall"/.test(page), 'a finished one has no Take down');
    for (const line of ['<b>Lock</b>', '<b>Take down</b>', '<b>Build</b>']) assert.ok(page.includes(line), `its line: ${line}`);
    assert.match(page, /title="Lock: [^"]+"/);
    // locked: the row says so, Unlock; the gifts all there
    const locked = (await ask({ do: 'lock', id: 'townhall', locked: true })).body;
    assert.deepEqual(locked.locked, ['townhall']);
    townState.got = locked;
    page = townList();
    assert.match(page, /<div class="switch is-off"><span class="lab"><b>Town hall<\/b><small>Built the week of 2026-12-28 · locked<\/small>[^]*?data-locked="0"[^>]*>Unlock</);
    assert.deepEqual(value.town.townhall, { 'u|bark': { name: 'Ana', n: 9 } });
    // refused: a finished one taken down, one built here locked, no such building, anybody but the owner
    assert.equal((await ask({ do: 'set', id: 'townhall', built: false })).status, 400);
    assert.ok(value.townBuilt.townhall, 'still built');
    assert.equal((await ask({ do: 'lock', id: 'garden', locked: true })).status, 400);
    assert.equal((await ask({ do: 'lock', id: 'castle', locked: true })).status, 400);
    assert.equal((await ask({ do: 'lock', id: 'townhall', locked: 'yes' })).status, 400);
    assert.equal((await adminTown({ user: 'ana', verified: true, town: { do: 'lock', id: 'townhall', locked: false }, now: T0, db })).status, 403);
    // the Switches part: no lock in its list, and none is set through it
    const sw = (await adminSwitches({ user: 'boss', verified: true, sw: { do: 'list' }, now: T0, db })).body.switches;
    assert.ok(!sw.some((w) => w.id === 'townhall'));
    assert.equal((await adminSwitches({ user: 'boss', verified: true, sw: { do: 'set', id: 'townhall', off: false }, now: T0, db })).status, 400);
    // unlocked
    assert.deepEqual((await ask({ do: 'lock', id: 'townhall', locked: false })).body.locked, []);
});

test('the game\'s server: a locked town hall refuses gifts at its board, and tells every page; marks reached are still paid', async (t) => {
    t.after(() => { setLiveOff([]); forgetBuilt(); forgetSwitches(); });
    forgetSwitches();
    forgetBuilt();
    let value = { owners: ['boss'], switches: { buildings: { off: false, at: 0 } }, townBuilt: { townhall: { week: '2026-12-28', at: 0 } } };
    const store = { get: () => value, set: (v) => { value = structuredClone(v); } };
    const db = memoryDb(store);
    let seeds = 100;
    const send = (user, ops, now) => play({ user, verified: true, ops, db, now, seed: () => seeds++ });
    const C = townOrder('clocktower');
    await send('ana', [], T0);
    const v = structuredClone(store.get());
    v.saves.ana.data.stacks[C.rows[0].id] = 50;
    v.saves.ana.data.player.xp = playerXpFor(unlockLevel('town'));
    store.set(v);
    const give = { type: 'townGive', items: { [C.rows[0].id]: 2 }, project: 'clocktower' };
    assert.equal((await send('ana', [give], T0 + 1000)).body.results[0].error, undefined, 'open: given');
    await adminTown({ user: 'boss', verified: true, town: { do: 'lock', id: 'townhall', locked: true }, now: T0, db });
    forgetSwitches();
    const shut = await send('ana', [give], T0 + 2000);
    assert.equal(shut.body.results[0].error, 'The Town hall is temporarily unavailable.');
    assert.ok(shut.body.off.includes('townhall') && shut.body.built.includes('townhall'), 'every page told: it stands, locked');
    assert.equal(store.get().town.clocktower[`ana|${C.rows[0].id}`].n, 2, 'what was given stays');
    await adminTown({ user: 'boss', verified: true, town: { do: 'lock', id: 'townhall', locked: false }, now: T0, db });
    forgetSwitches();
    assert.equal((await send('ana', [give], T0 + 3000)).body.results[0].error, undefined, 'unlocked: given again');
});
