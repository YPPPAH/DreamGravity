// The pinned notes (js/ui/notes.js): which places have a note, and which is the green "next" one.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { notesFor } from '../js/ui/notes.js';
import { SCENES } from '../js/ui/scenes.js';
import { newSave } from '../js/game/save.js';
import { playerXpFor } from '../js/game/player.js';

const outpost = SCENES.outpost.places;
const byId = (list) => Object.fromEntries(list.map((n) => [n.id, n]));

test('a new player: the Chest says to open the first pack, green from anywhere; shut places say nothing', () => {
    const s = newSave(1, 0);
    const n = byId(notesFor(s, outpost, 'outpost'));
    assert.equal(n.chest.title, 'Open your first pack here');
    assert.equal(n.chest.always, true);
    assert.equal(n.chest.tone, 'now');
    assert.equal(n.forge, undefined, 'the Forge opens at level 7');
    assert.ok(n.cave && !n.cave.always, 'the Cave has a note, shown when near');
    // a look in the Chest without opening the pack: the note stays
    s.seen = ['chest'];
    assert.equal(byId(notesFor(s, outpost, 'outpost')).chest?.title, 'Open your first pack here');
});

test('the green note moves on as places are opened; a place opened keeps its note, shown when near', () => {
    const s = newSave(1, 0);
    s.packs = {};
    s.cards = { 'fox#1': { id: 'fox', xp: 0 } };
    s.seen = ['chest'];
    let n = byId(notesFor(s, outpost, 'outpost'));
    assert.ok(n.chest && !n.chest.always && n.chest.title === 'Chest');
    assert.equal(n.cave.tone, 'now');
    s.seen.push('cave', 'farm');
    n = byId(notesFor(s, outpost, 'outpost'));
    assert.equal(n.trips.tone, 'now');
    assert.ok(n.cave && !n.cave.always && !n.cave.tone);
});

test('the Forge gets its note at level 7, shown only when near; past level 3 no note is green', () => {
    const s = newSave(1, 0);
    s.packs = {};
    s.cards = { 'fox#1': { id: 'fox', xp: 0 } };
    s.seen = ['chest'];
    s.player = { xp: playerXpFor(7) };
    const n = byId(notesFor(s, outpost, 'outpost'));
    assert.ok(n.forge, 'the Forge is open at 7');
    assert.ok(!n.forge.always);
    assert.ok(Object.values(n).every((x) => !x.always), 'no green note past level 3');
});

test('the Plaza: the Magic shop has a note, before it is opened and after; a place not built has none', () => {
    const s = newSave(1, 0);
    s.player = { xp: playerXpFor(8) };
    const n = byId(notesFor(s, SCENES.plaza.places, 'plaza'));
    assert.ok(n.magic && n.library);
    assert.equal(n.ranks, undefined);
    s.seen = ['magic'];
    assert.ok(byId(notesFor(s, SCENES.plaza.places, 'plaza')).magic);
});
