// The pinned notes (js/ui/notes.js): which places have a note, and which is the green "next" one.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { notesFor } from '../js/ui/notes.js';
import { SCENES } from '../js/ui/scenes.js';
import { newSave } from '../js/game/save.js';
import { playerXpFor } from '../js/game/player.js';
import { T } from '../js/data/tuning.js';
import { setLiveOff, STARTS_OFF } from '../js/data/features.js';

const outpost = SCENES.outpost.places;
const byId = (list) => Object.fromEntries(list.map((n) => [n.id, n]));

test('a new player: the Chest says to open the first pack, green; shut places say nothing', () => {
    const s = newSave(1, 0);
    const n = byId(notesFor(s, outpost, 'outpost'));
    assert.equal(n.chest.title, 'Open your first pack here');
    assert.equal(n.chest.tone, 'now');
    assert.equal(n.forge, undefined, 'the Forge opens at level 7');
    assert.ok(n.cave && !n.cave.tone, 'the Cave has a note of its own');
    // a look in the Chest without opening the pack: the note stays
    s.seen = ['chest'];
    assert.equal(byId(notesFor(s, outpost, 'outpost')).chest?.title, 'Open your first pack here');
});

test('the green note moves on as places are opened; a place used loses its note', () => {
    const s = newSave(1, 0);
    s.packs = {};
    s.cards = { 'fox#1': { id: 'fox', xp: 0 } };
    s.seen = ['chest'];
    let n = byId(notesFor(s, outpost, 'outpost'));
    assert.equal(n.chest, undefined, 'the Chest used (and a card had): its note is gone');
    assert.equal(n.cave.tone, 'now');
    s.seen.push('cave', 'farm');
    n = byId(notesFor(s, outpost, 'outpost'));
    assert.equal(n.trips, undefined, 'the Expeditions open at level 2 (since 0.48.27): no note before');
    s.player = { xp: playerXpFor(2) };
    n = byId(notesFor(s, outpost, 'outpost'));
    assert.equal(n.trips.tone, 'now');
    assert.equal(n.cave, undefined);
    assert.ok(n.shop && !n.shop.tone, 'a place not used yet keeps a plain note');
});

test('the Forge gets its note at level 7; past level 3 no note is green', () => {
    const s = newSave(1, 0);
    s.packs = {};
    s.cards = { 'fox#1': { id: 'fox', xp: 0 } };
    s.seen = ['chest'];
    s.player = { xp: playerXpFor(7) };
    const n = byId(notesFor(s, outpost, 'outpost'));
    assert.ok(n.forge, 'the Forge is open at 7');
    assert.ok(Object.values(n).every((x) => !x.tone), 'no green note past level 3');
});

test('the Plaza: the Magic shop has a note till it is used; the leaderboards have one', () => {
    const s = newSave(1, 0);
    s.player = { xp: playerXpFor(9) };          // (the Magic shop opens at level 9 since 0.48.27)
    const n = byId(notesFor(s, SCENES.plaza.places, 'plaza'));
    assert.ok(n.magic && n.library);
    assert.ok(n.ranks);
    s.seen = ['magic'];
    assert.equal(byId(notesFor(s, SCENES.plaza.places, 'plaza')).magic, undefined);
});

test('every map and room: each place that does something has a note', () => {
    const s = newSave(1, 0);
    s.player = { xp: playerXpFor(40) };
    s.fishing = { ...s.fishing, xp: 1e9 };
    for (const [scene, ids] of [['lake', ['rod', 'fishshop', 'fishlog', 'tackle', 'fishboard', 'chest', 'map']], ['river', ['mill', 'hut', 'riverlog', 'workshop', 'otters', 'basket', 'campfire', 'dam', 'shed', 'fireup', 'shedup']], ['cave', ['tent']], ['forest', ['camp', 'chest', 'map']],
        ['smithy', ['anvil', 'grind', 'furnace']], ['jeweler', ['bench', 'polish_wheel', 'jewel_mirror', 'jewel_chest']], ['petshop', ['keeper', 'mixer', 'food']],
        ['clothes', ['tailor', 'mirror', 'backroom']], ['casino', ['cashier', 'slots', 'wheel', 'shell', 'coinflip']], ['casinoup', ['roulette', 'twentyone', 'hilo', 'dice', 'duel', 'bar']],
        ['library', ['wiki', 'book', 'forgebook', 'matbook', 'orb']]]) {
        const n = byId(notesFor(s, SCENES[scene].places, scene));
        for (const id of ids) assert.ok(n[id], `${scene}: ${id} has a note`);
    }
});

test('the Town project and the Catapult have notes; the Christmas present has one only while it can be claimed', () => {
    setLiveOff([]);                                   // (Giant's Hollow's switch starts off: on, as the owner has it)
    try {
        const s = newSave(1, 0);
        s.player = { xp: playerXpFor(40) };
        const town = byId(notesFor(s, SCENES.plaza.places, 'plaza')).town;
        assert.equal(town?.title, 'Town project');
        assert.equal(town.plate, true, 'pinned over its board (its name plate), clear of the tree\'s Advent note');
        assert.equal(byId(notesFor(s, SCENES.hollow.places, 'hollow')).catapult?.title, 'Catapult');
        const present = (day) => byId(notesFor(s, SCENES.plaza.places, 'plaza', day)).present;
        assert.equal(present('2026-12-24'), undefined, 'not before Christmas Day');
        assert.equal(present('2026-12-25')?.text, `Claim ${T.present.each} of every pack`);
        s.seen = ['present'];
        assert.ok(present('2026-12-26'), 'looked at but not claimed: still claimable, so still a note');
        s.present = 2026;
        assert.equal(present('2026-12-26'), undefined, 'claimed: gone');
        delete s.present;
        assert.ok(present('2026-12-31'), 'the 31st: still claimable (the owner, 2027-01-01)');
        assert.equal(present('2027-01-01'), undefined, 'its days gone by: gone');
        assert.equal(present(''), undefined, 'no date given: none');
    } finally {
        setLiveOff(STARTS_OFF);
    }
});
