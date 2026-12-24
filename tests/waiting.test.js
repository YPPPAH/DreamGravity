// What waits where (the world map's marks, the 'while you were away' sheet) and the Expeditions' Send again.
import test from 'node:test';
import assert from 'node:assert/strict';
import { T } from '../js/data/tuning.js';
import { newSave } from '../js/game/save.js';
import { applyOp } from '../js/game/ops.js';
import { evenQuality } from '../js/game/cards.js';
import { tierOf } from '../js/game/expeditions.js';
import { alertsByScene } from '../js/ui/places.js';
import { againOps } from '../js/ui/loadouts.js';
import { SCENES } from '../js/ui/scenes.js';

const H = 3600 * 1000;
const NOW = Date.now();
const ctx = { now: NOW, dateKey: '2026-12-02' };
const op = (save, o, c = ctx) => applyOp(save, o, c);
const alert = { plate: { mark: 'alert' } };

/** A player of a high level (everything open; the River too, by fishing level), with these creatures. */
function grown(ids = []) {
    const s = newSave(5, NOW);
    s.player.xp = 1e12;
    s.fishing.xp = 1e12;
    for (const [i, id] of ids.entries()) s.cards[`${id}#${i + 1}`] = { id, n: i + 1, q: evenQuality(id, 50), xp: 0, at: NOW };
    return s;
}
const placeIn = (scene, not = []) => Object.keys(SCENES[scene].places).find((id) => !not.includes(id) && !Object.values(SCENES).some((sc) => sc !== SCENES[scene] && sc.places[id]));

test('waiting marks: each alert counts for the world-map place it is in, a room for the place its door is in', () => {
    const s = grown();
    assert.deepEqual(alertsByScene(s, {}), {}, 'nothing waits');
    const river = placeIn('river'), museum = placeIn('museum'), cave = placeIn('cave'), outpost = placeIn('outpost', ['cave']);      // (the Cave's door: below)
    const got = alertsByScene(s, { [river]: alert, [museum]: alert, [cave]: alert, [outpost]: alert, [placeIn('lake')]: { plate: { mark: 'fight' } } });
    assert.deepEqual(got.river, [river]);
    assert.deepEqual(got.plaza, [museum], 'the museum is in the Plaza');
    assert.deepEqual(got.outpost.sort(), [cave, outpost].sort(), 'the Cave is in the Outpost');
    assert.equal(got.lake, undefined, 'only the alert mark counts');
    // a door wearing the mark of what waits in its room (the Library's, for its Index) is one thing waiting, counted inside
    assert.deepEqual(alertsByScene(s, { library: alert, book: alert }).plaza, ['book']);
    assert.deepEqual(alertsByScene(s, { cave: alert }).outpost, ['cave'], 'a door with a mark of its own counts');
    // a place the player cannot go to yet counts for nothing
    const young = newSave(5, NOW);
    assert.equal(alertsByScene(young, { [river]: alert }).river, undefined, 'the River opens by fishing level');
});

test('waiting marks from the save itself: an unread letter and an expedition back wait in the Outpost', () => {
    let s = grown(['ember_fox']);
    assert.ok(!alertsByScene(s).outpost?.includes('mail'));
    s.letters = [{ read: false }];
    s = op(s, { type: 'startExpedition', tier: T.expedition.tiers[0].id, cards: ['ember_fox#1'] }, { now: NOW - 99 * H, dateKey: ctx.dateKey }).save;
    const got = alertsByScene(s).outpost;
    assert.ok(got.includes('mail') && got.includes('trips'), got.join());
});

test('Send again: the same creatures on the same length, when they are free and a slot is', () => {
    let s = grown(['ember_fox', 'pike', 'storm_owl', 'dusk_bat']);
    const long = T.expedition.tiers.at(-1).id;
    s = op(s, { type: 'startExpedition', tier: long, cards: ['ember_fox#1', 'pike#2'] }).save;
    const trip = structuredClone(s.expeditions[0]);
    const later = { now: NOW + tierOf(long).ms, dateKey: ctx.dateKey };
    const back = op(s, { type: 'claimExpedition', no: trip.no }, later).save;
    assert.deepEqual(againOps(back, [trip]), [{ type: 'startExpedition', tier: long, cards: ['ember_fox#1', 'pike#2'] }]);
    // and it goes
    const again = op(back, againOps(back, [trip])[0], later).save;
    assert.deepEqual(again.expeditions.map((e) => [e.tier, e.cards]), [[long, ['ember_fox#1', 'pike#2']]]);
    // one of them put in the squad meanwhile: not sent
    const squad = op(back, { type: 'setSquad', slot: 0, role: 'c', uid: 'pike#2' }, later).save;
    assert.deepEqual(againOps(squad, [trip]), []);
    // one no longer held: the others go
    const sold = structuredClone(back);
    delete sold.cards['pike#2'];
    assert.deepEqual(againOps(sold, [trip])[0].cards, ['ember_fox#1']);
    // no free slot: nothing; several trips back: as many as there are slots
    const full = structuredClone(back);
    full.expeditions = Array.from({ length: T.expedition.slots }, (_, i) => ({ no: 50 + i, tier: long, start: NOW, cards: [] }));
    assert.deepEqual(againOps(full, [trip]), []);
    const other = { no: 9, tier: T.expedition.tiers[0].id, cards: ['storm_owl#3'] };
    const third = { no: 10, tier: long, cards: ['dusk_bat#4'] };
    const one = structuredClone(back);
    one.expeditions = Array.from({ length: T.expedition.slots - 2 }, (_, i) => ({ no: 50 + i, tier: long, start: NOW, cards: [] }));
    assert.deepEqual(againOps(one, [trip, other, third]).map((o) => o.cards), [['ember_fox#1', 'pike#2'], ['storm_owl#3']]);
});
