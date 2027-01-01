// The owner's switches (js/data/features.js SWITCHES): set on the stats page (server/admin.js adminSwitches), read by
// the play server, which refuses what is off and tells every page (body.off). And the drop tables of the stats page
// (admin/drops.js), worked out from the game's own rules.
import test from 'node:test';
import assert from 'node:assert/strict';
import { adminSwitches } from '../server/admin.js';
import { play, forgetSwitches } from '../server/play.js';
import { memoryDb } from '../server/memory-db.js';
import { SWITCHES, setLiveOff, liveOff, featureOn, offFor, offSwitch, STARTS_OFF } from '../js/data/features.js';
import { applyOp } from '../js/game/ops.js';
import { newSave } from '../js/game/save.js';
import { SOURCES, rollSource, optsOf, labelOf } from '../admin/drops.js';
import { T } from '../js/data/tuning.js';
import { SWITCH_MAPS, switchGroups, switchList, switchState } from '../admin/switches.js';
import { WORLDMAP } from '../js/data/worldmap.js';

const NOW = Date.parse('2026-12-21T12:00:00Z');
// (the switches off till the owner first switches them on are in every answer too: tests/townbuilt.test.js)
const own = (id) => !STARTS_OFF.includes(id);
function game() {
    let value = { owners: ['owner'] };
    const db = memoryDb({ get: () => structuredClone(value), set: (v) => { value = structuredClone(v); } });
    return {
        db,
        admin: (sw, over = {}) => adminSwitches({ user: 'owner', verified: true, sw, now: NOW, db, ...over }),
        async player(user, ops, now = NOW) { return (await play({ user, verified: true, ops, db, now, seed: () => 7 })).body; },
    };
}

test('a switch: its places and scenes shut, its moves refused, and only its own', (t) => {
    t.after(() => setLiveOff([]));
    assert.ok(SWITCHES.every((w) => /^[a-z]{1,24}$/.test(w.id) && w.name && typeof w.ops === 'function'), 'ids the database takes');
    assert.equal(new Set(SWITCHES.map((w) => w.id)).size, SWITCHES.length);
    const s = newSave(1, NOW);
    assert.equal(setLiveOff(['casino', 'nonsense']), true);
    assert.equal(setLiveOff(['casino']), false, 'the same again: nothing changed');
    assert.ok(liveOff('casino') && liveOff('casinoup') && !featureOn('casino') && !featureOn('casinoup') && featureOn('market'));
    assert.equal(offSwitch('casinoup').id, 'casino');
    assert.equal(offFor({ type: 'casinoSlots' })?.id, 'casino');
    assert.equal(offFor({ type: 'casinoPrize' }), null, 'a prize already won can still be taken');
    assert.throws(() => applyOp(s, { type: 'casinoDrink', drink: 'lemonade' }, { now: NOW }), /The Casino is temporarily unavailable/);
    setLiveOff(['lake', 'river']);
    assert.equal(offFor({ type: 'fishCast', water: 'river' })?.id, 'river');
    assert.equal(offFor({ type: 'fishCast' })?.id, 'lake');
    assert.equal(offFor({ type: 'setSquad' }), null);
    setLiveOff([]);
    assert.ok(featureOn('casino') && offFor({ type: 'casinoSlots' }) === null);
});

test('a place\'s benches: each shut by itself, the rest of the place open; the place\'s switch shuts them all', async (t) => {
    t.after(() => setLiveOff([]));
    const { SCENES } = await import('../js/ui/scenes.js');
    const at = {};
    for (const [sc, scene] of Object.entries(SCENES)) for (const id of Object.keys(scene.places)) (at[id] ||= []).push(sc);
    const parents = new Map(SWITCHES.filter((w) => !w.parent).map((w) => [w.id, w]));
    const benches = SWITCHES.filter((w) => w.parent);
    assert.equal(benches.filter((w) => w.parent === 'smithy').length, 3, 'the Blacksmith: one for each bench');
    // every bench's places are in the game, in one scene only (a place id shared by scenes would shut both)
    for (const w of benches) {
        assert.ok(parents.has(w.parent), `${w.id}: its place has a switch`);
        assert.ok(!SWITCHES.some((x) => x.parent === w.id), 'one level only');
        for (const id of w.covers) assert.equal(at[id]?.length, 1, `${w.id}: ${id} is one place of the game`);
    }
    // every pen and tag of the pet shop, every jeweler's case: covered (a new one is not left open by mistake)
    const covered = new Set(benches.flatMap((w) => w.covers));
    for (const [sc, pre] of [['petshop', 'pen_'], ['petshop', 'tag_'], ['jeweler', 'case_'], ['casino', 'slots'], ['casino', 'shell'], ['casino', 'coinflip']]) {
        for (const id of Object.keys(SCENES[sc].places).filter((k) => k.startsWith(pre))) assert.ok(covered.has(id), `${id} has a bench switch`);
    }
    // a bench's moves are all its place's: the place's switch shuts them too, and says the place's name
    const MOVES = [
        { type: 'upgrade', uid: 'u', at: 'anvil' }, { type: 'smithReroll' }, { type: 'smithSmelt' }, { type: 'jewelMake' }, { type: 'jewelPolish' },
        { type: 'magicStar' }, { type: 'magicDust' }, { type: 'upgrade', uid: 'u', at: 'magic' }, { type: 'petBuy' }, { type: 'petTagBuy' },
        { type: 'petFoodBuy' }, { type: 'petFoodMake' }, ...['Slots', 'Wheel', 'Shell', 'Flip', 'Roulette', 'Deal', 'Hit', 'Stand', 'HiLo', 'Dice', 'Duel', 'Drink'].map((k) => ({ type: `casino${k}` })),
        { type: 'fishCast', water: 'lake' }, { type: 'buyBait', water: 'lake' }, { type: 'fishCast', water: 'river' }, { type: 'buyRod', water: 'river' },
        { type: 'buildRod' }, { type: 'otterWork' }, { type: 'buyOtterRod' }, { type: 'hutGive' }, { type: 'cook' }, { type: 'cookTake' }, { type: 'panAdd' },
        { type: 'damTap' }, { type: 'dry' }, { type: 'shedTake' }, { type: 'rackAdd' }, { type: 'museumGive' }, { type: 'museumWish' }, { type: 'craft' }, { type: 'upgrade', uid: 'u' },
        // (the Mountains)
        { type: 'mineHit' }, { type: 'minePut' }, { type: 'smelt' }, { type: 'kitMake' }, { type: 'pickMake' }, { type: 'stoneMake' }, { type: 'orderFill' }, { type: 'orderReroll' }, { type: 'scrapSell' }, { type: 'openGeode' },
        { type: 'mineDown', floor: 2 }, { type: 'mineHit', floor: 2 }, { type: 'minePut', floor: 2 },
    ];
    for (const w of benches) {
        const mine = MOVES.filter((op) => w.ops(op, null));
        assert.ok(mine.length, `${w.id}: some move of the game is its own`);
        for (const op of mine) assert.ok(parents.get(w.parent).ops(op, null), `${w.id}: ${op.type} is ${w.parent}'s too`);
        // no two benches of a place share a move
        for (const x of benches) if (x !== w && x.parent === w.parent) for (const op of mine) assert.ok(!x.ops(op, null), `${op.type}: ${w.id} and ${x.id}`);
    }
    for (const op of MOVES) assert.ok(benches.some((w) => w.ops(op, null)), `${op.type}${op.at ? ` at ${op.at}` : ''} belongs to a bench`);
    // the grindstone off: it is shut, the anvil and the furnace are not, nor the Blacksmith
    const s = newSave(1, NOW);
    setLiveOff(['smithygrind']);
    assert.ok(liveOff('grind') && !liveOff('anvil') && !liveOff('furnace') && !liveOff('smithy') && featureOn('smithy'));
    assert.equal(offSwitch('grind').id, 'smithygrind');
    assert.equal(offFor({ type: 'smithReroll' })?.id, 'smithygrind');
    assert.equal(offFor({ type: 'smithSmelt' }), null);
    assert.equal(offFor({ type: 'upgrade', uid: 'u', at: 'anvil' }), null);
    assert.throws(() => applyOp(s, { type: 'smithReroll', uid: 'x' }, { now: NOW }), /^Error: The grindstone is temporarily unavailable\.$/);
    // the Blacksmith off too: its name is said, for every bench
    setLiveOff(['smithygrind', 'smithy']);
    assert.equal(offSwitch('grind').id, 'smithy');
    assert.equal(offSwitch('anvil').id, 'smithy');
    assert.equal(offFor({ type: 'smithReroll' })?.id, 'smithy');
    // and on again: the grindstone stays off by itself
    setLiveOff(['smithygrind']);
    assert.ok(!liveOff('smithy') && liveOff('grind'));
    // a name in the plural
    setLiveOff(['casinoslots']);
    assert.throws(() => applyOp(s, { type: 'casinoSlots', bet: 1 }, { now: NOW }), /The slot machines are temporarily unavailable/);
    assert.ok(liveOff('slots_gold') && !liveOff('wheel') && !liveOff('casino') && !liveOff('casinoup'));
    // the River's drying shed: 'dry' is the River's move too (it was not)
    setLiveOff(['river']);
    assert.equal(offFor({ type: 'dry' })?.id, 'river');
});

test('the owner switches a bench off on the stats page; the play server refuses its moves only', async (t) => {
    t.after(() => { setLiveOff([]); forgetSwitches(); });
    forgetSwitches();
    const g = game();
    const set = await g.admin({ do: 'set', id: 'smithyfurnace', off: true });
    assert.equal(set.status, 200);
    assert.deepEqual(set.body.switches, [{ id: 'smithyfurnace', off: true, at: NOW }]);
    forgetSwitches();
    const r = await g.player('ana', [{ type: 'smithSmelt', uid: 'x', hits: 3 }], NOW + 1000);
    assert.deepEqual(r.off, ['smithyfurnace', ...STARTS_OFF], '(and those that start off: never switched on here)');
    assert.match(r.results[0].error, /The furnace is temporarily unavailable/);
    const other = await g.player('ana', [{ type: 'smithReroll', uid: 'x' }], NOW + 2000);
    assert.doesNotMatch(other.results[0].error || '', /temporarily unavailable/, 'the grindstone next to it works');
});

test('the owner switches the Casino off: every answer says so, its moves are refused, and on again', async (t) => {
    t.after(() => { setLiveOff([]); forgetSwitches(); });
    forgetSwitches();
    const g = game();
    assert.deepEqual((await g.admin({ do: 'list' })).body.switches, []);
    for (const over of [{ user: 'ana' }, { verified: false }]) assert.equal((await g.admin({ do: 'set', id: 'casino', off: true }, over)).status, 403);
    assert.equal((await g.admin({ do: 'set', id: 'nope', off: true })).status, 400);
    assert.equal((await g.admin({ do: 'set', id: 'casino', off: 'yes' })).status, 400);
    assert.deepEqual((await g.player('ana', [])).off, STARTS_OFF, 'only those that start off');
    const set = await g.admin({ do: 'set', id: 'casino', off: true });
    assert.deepEqual(set.body.switches, [{ id: 'casino', off: true, at: NOW }]);
    // (read again only after a while on each server: here, at once with forgetSwitches)
    assert.deepEqual((await g.player('ana', [], NOW + 1000)).off, STARTS_OFF, 'read at most every 15 s');
    forgetSwitches();
    const refused = await g.player('ana', [{ type: 'casinoDrink', drink: 'lemonade' }], NOW + 2000);
    assert.deepEqual(refused.off, ['casino', ...STARTS_OFF]);
    assert.match(refused.results[0].error, /The Casino is temporarily unavailable/);
    assert.deepEqual((await g.player('ben', [{ type: 'boardLook' }], NOW + 3000)).off, ['casino', ...STARTS_OFF], 'a look is told too');
    await g.admin({ do: 'set', id: 'casino', off: false });
    forgetSwitches();
    const again = await g.player('ana', [{ type: 'casinoDrink', drink: 'lemonade' }], NOW + 4000);
    assert.deepEqual(again.off, STARTS_OFF);
    assert.doesNotMatch(again.results[0].error || '', /temporarily unavailable/);
});

test('drop tables: every source of the game works out, from its own rules', () => {
    const ids = new Set();
    for (const s of SOURCES) {
        assert.ok(!ids.has(s.id), s.id);
        ids.add(s.id);
        for (const o of [optsOf(s), ...Object.entries(s.opts || {}).map(([k, l]) => ({ ...optsOf(s), [k]: l.at(-1)[0] }))]) {
            const { rows } = s.exact ? { rows: s.exact(o) } : rollSource(s.id, o, 99, 300);
            assert.ok(rows.length, `${s.id} gives something`);
            for (const r of rows) {
                assert.ok(r.pct > 0 && r.pct <= 100.0001, `${s.id} ${r.key} ${r.pct}`);
                assert.ok((r.label || labelOf(r.key).label) && !/undefined/.test(r.label || labelOf(r.key).label), `${s.id} ${r.key} has a name`);
            }
        }
    }
    // every pack is there, and a pack's cards come in the numbers it holds
    for (const id of Object.keys(T.packs)) assert.ok(ids.has(`pack.${id}`), id);
    const { rows } = rollSource('pack.starter', {}, 5, 2000);
    const cards = rows.filter((r) => r.key.startsWith('card:')).reduce((n, r) => n + r.pct * r.avg, 0) / 100;
    assert.ok(Math.abs(cards - 3) < 0.05, `a Starter Pack holds 3 creatures (${cards})`);
    // read straight from the numbers: the wheel's add up to all of it
    assert.ok(Math.abs(SOURCES.find((s) => s.id === 'wheel').exact({}).reduce((n, r) => n + r.pct, 0) - 100) < 1e-9);
});

test('a switch that starts off (its SQL first): off with no row in the database, on once the owner switches it on, off again when they say', async (t) => {
    t.after(() => { setLiveOff([]); forgetSwitches(); });
    forgetSwitches();
    const g = game();
    assert.ok(STARTS_OFF.includes('hollow'), 'Giant\u2019s Hollow starts off');
    assert.ok((await g.player('ana', [])).off.includes('hollow'));
    assert.ok(!featureOn('hollow'), 'the page is told: closed');
    const on = await g.admin({ do: 'set', id: 'hollow', off: false });
    assert.deepEqual(on.body.switches, [{ id: 'hollow', off: false, at: NOW }]);
    forgetSwitches();
    assert.ok(!(await g.player('ana', [], NOW + 1000)).off.includes('hollow'));
    assert.ok(featureOn('hollow'));
    await g.admin({ do: 'set', id: 'hollow', off: true });
    forgetSwitches();
    assert.ok((await g.player('ana', [], NOW + 2000)).off.includes('hollow'), 'and off again like any other');
});

test('the stats page shows the switches by map, each under one map or under Everywhere (0.48.33), their benches nested (0.48.35)', () => {
    const top = SWITCHES.filter((w) => !w.parent).map((w) => w.id), listed = SWITCH_MAPS.flatMap(([, ids]) => ids);
    for (const [map] of SWITCH_MAPS) assert.ok(WORLDMAP.places[map]?.open, `${map} is a map of the world map`);
    for (const id of listed) assert.ok(top.includes(id), `${id} is a place's switch (not a bench, not gone)`);
    assert.equal(new Set(listed).size, listed.length, 'no switch under two maps');
    const groups = switchGroups(), drawn = groups.flatMap((g) => g[2].map((w) => w.id));
    assert.deepEqual([...drawn].sort(), [...top].sort(), 'every switch is drawn once');
    assert.deepEqual(groups.map((g) => g[0]), ['Outpost', 'Plaza', 'Forest', 'Lake', 'River', 'Mountains', 'Giant\'s Hollow', 'Everywhere']);
    // what is under Everywhere has no map of its own: a new switch with a place there should be put under its map
    assert.deepEqual(groups.at(-1)[2].map((w) => w.id), ['merchants', 'folk', 'swap', 'luck', 'badges', 'lend', 'lang']);
    // drawn: a map with a bench off counts it, one with none off says so
    Object.assign(switchState, { got: { now: NOW, switches: [{ id: 'casinoslots', off: true, at: NOW - 60000 }, { id: 'hollow', off: false, at: NOW }, { id: 'buildings', off: false, at: NOW }, { id: 'bingo', off: false, at: NOW }, { id: 'lend', off: false, at: NOW }] }, said: '', bad: false, busy: '' });
    const html = switchList(), head = (name) => new RegExp(`<b>${name}</b><small class="([^"]*)">([^<]*)</small>`).exec(html)?.slice(1);
    assert.deepEqual(head('Plaza'), ['is-off', '1 off']);
    assert.deepEqual(head('Outpost'), ['', 'All on']);
    assert.ok(html.includes('src="assets/map/hollow.png" alt="" width="42" height="32"'), 'a small map picture is drawn twice as big');
    assert.ok(!/undefined|NaN/.test(html));
    // every place's benches always shown under it, no fold (0.48.35): the one off says so, its place counts it
    const benches = SWITCHES.filter((w) => w.parent);
    assert.equal((html.match(/class="switch switch--bench/g) || []).length, benches.length);
    assert.ok(!html.includes('data-fold'));
    assert.ok(html.includes('<b>The slot machines</b><small>Off · now</small>'));
    assert.ok(html.includes('<b>The Casino</b><small>On · 1 of 10 inside off</small>'));
    assert.ok(html.includes('<b>The Museum</b><small>On · 2 inside</small>'));
    // a map of one place with benches lays them side by side: the Lake, the River, the Mountains (not the Forest: none inside)
    assert.equal((html.match(/class="switches lone"/g) || []).length, 3);
    switchState.got = null;
});

test('one version of the game at a time: a page on another one plays nothing, and is told the server\'s', async (t) => {
    t.after(() => forgetSwitches());
    forgetSwitches();
    const { VERSION } = await import('../js/data/version.js');
    const { newerVersion } = await import('../js/ui/cloud.js').catch(() => ({}));
    const g = game();
    await g.player('ana', []);
    const send = async (ver) => (await play({ user: 'ana', verified: true, ops: [{ type: 'setting', key: 'chat', value: 'two' }], db: g.db, now: NOW, seed: () => 7, ver })).body;
    for (const other of ['0.48.17', '99.0.0', null]) {
        const body = await send(other);
        assert.deepEqual([body.ver, body.results, body.save], [VERSION, [], undefined], `${other}: nothing played, the server's version said`);
    }
    const same = await send(VERSION);
    assert.equal(same.ver, VERSION);
    assert.equal(same.results[0].error, undefined, 'the same version plays');
    if (newerVersion) assert.deepEqual([newerVersion('0.48.53', '0.48.9'), newerVersion('0.48.9', '0.48.53'), newerVersion(undefined, '0.1.0'), newerVersion('1.0.0', '1.0.0')], [true, false, false, false]);
});

test('the next update: the owner sets its time on the stats page, every answer says it, taken down again', async (t) => {
    t.after(() => forgetSwitches());
    forgetSwitches();
    const g = game();
    const at = NOW + 2 * 86400000;
    assert.equal((await g.admin({ do: 'update', at: NOW - 1000 })).status, 400, 'not in the past');
    assert.equal((await g.admin({ do: 'update', at: NOW + 90 * 86400000 })).status, 400, 'nor too far ahead');
    const set = await g.admin({ do: 'update', at });
    assert.equal(set.body.next, at);
    assert.ok(!set.body.switches.some((w) => w.id === 'nextupdate'), 'not a switch of the game');
    const body = await g.player('ana', []);
    assert.equal(body.next, at);
    assert.ok(!body.off.includes('nextupdate'));
    assert.equal((await g.admin({ do: 'list' })).body.next, at);
    assert.equal((await g.admin({ do: 'update', at: null })).body.next, null);
    forgetSwitches();
    assert.equal((await g.player('ana', [])).next, null);
});
