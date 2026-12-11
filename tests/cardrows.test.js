// A save's cards in rows of their own (js/game/cardrows.js): packed exactly, written only when changed, an old
// save's moved once, and the page sent only the changes.
import test from 'node:test';
import assert from 'node:assert/strict';
import { CARDS } from '../js/data/cards.js';
import { packCard, unpackCard, printsOf, changesOf, withChanges, withoutCards } from '../js/game/cardrows.js';
import { play } from '../server/play.js';
import { memoryDb, heldCards } from '../server/memory-db.js';

const NOW = 1_800_000_000_000;

function world() {
    let value = null;
    const store = { get: () => value, set: (v) => { value = structuredClone(v); } };
    const inner = memoryDb(store);
    const writes = [];
    // (each write noted: which cards it put and dropped)
    const db = new Proxy(inner, { get: (t, k) => (k === 'write' ? (user, rest, rev, ch) => { writes.push({ user, rest, ch }); return t.write(user, rest, rev, ch); } : t[k]) });
    let seeds = 300;
    const send = (user, ops, base = null, now = NOW) => play({ user, ops, db, now, base, seed: () => seeds++ });
    return { send, writes, store, data: () => value };
}

test('a card packed and unpacked is the card it was, whatever it holds', () => {
    assert.ok(Object.keys(CARDS).every((id) => !id.includes('__') && !id.includes('#')), 'no card id holds __ or #');
    const cards = {
        'asp#8': { g: 1360, n: 8, q: {}, at: 1796941041837, id: 'asp', xp: 0 },
        'driftwood#144': { n: 144, q: {}, at: 1796665328158, id: 'driftwood', xp: 0 },
        'ember_fox#15': { n: 15, q: { damage: 56, health: 91 }, at: 1796430424266, id: 'ember_fox', xp: 0 },
        'ember_fox__gold#2': { n: 2, q: { damage: 70, health: 60 }, at: 5, id: 'ember_fox', xp: 1234.5, cx: 100, m: 'gold' },
        'flint_axe#1': { n: 1, q: { damage: 80 }, at: 7, id: 'flint_axe', xp: 0, u: 3 },
    };
    for (const [uid, card] of Object.entries(cards)) assert.deepEqual(unpackCard(uid, packCard(uid, card)), card, uid);
    assert.deepEqual(packCard('asp#8', cards['asp#8']), { g: 1360, at: 1796941041837 });
    assert.deepEqual(packCard('driftwood#144', cards['driftwood#144']), { at: 1796665328158 });
    // a card whose tag does not say what it holds keeps it all
    const odd = { id: 'asp', n: 9, q: {}, xp: 0, at: 1 };
    assert.deepEqual(unpackCard('asp#8', packCard('asp#8', odd)), odd);
});

test('changes: only what is new, changed or gone', () => {
    const before = { 'a#1': { id: 'a', n: 1 }, 'b#1': { id: 'b', n: 1 }, 'c#1': { id: 'c', n: 1 } };
    const after = { 'a#1': { id: 'a', n: 1 }, 'b#1': { id: 'b', n: 1, xp: 5 }, 'd#1': { id: 'd', n: 1 } };
    const ch = changesOf(printsOf(before), after);
    assert.deepEqual(ch, { put: { 'b#1': after['b#1'], 'd#1': after['d#1'] }, drop: ['c#1'] });
    assert.deepEqual(withChanges(before, ch), after);
    assert.deepEqual(withoutCards({ coins: 1, cards: before }), { coins: 1 });
});

test('the server: cards in rows, the save without them; a move writes only the cards it changed', async () => {
    const w = world();
    let r = await w.send('ana', [{ type: 'openPack', pack: 'starter' }]);
    const opened = Object.keys(r.body.save.cards);
    assert.equal(opened.length, 3);
    assert.ok(!('cards' in w.data().saves.ana.data), 'the save row holds no cards');
    assert.deepEqual(heldCards(w.data(), 'ana'), r.body.save.cards, 'the rows hold them, whole again when read');
    // nothing changed in the cards: none written
    r = await w.send('ana', []);
    assert.deepEqual(w.writes.at(-1).ch, { put: {}, drop: [], fresh: false, owed: [] });
    assert.deepEqual(r.body.save.cards, heldCards(w.data(), 'ana'));
    // a move on one card: that one alone
    r = await w.send('ana', [{ type: 'autoSquad' }]);
    assert.deepEqual(w.writes.at(-1).ch.drop, []);
    assert.ok(Object.keys(w.writes.at(-1).ch.put).length <= 3);
});

test('a save from before card rows: its cards move to rows on its next move, and the game sees them as they were', async () => {
    const w = world();
    let r = await w.send('ana', [{ type: 'openPack', pack: 'starter' }]);
    const held = r.body.save.cards;
    // as stored before: the cards inside the save, no rows
    const v = w.data();
    v.saves.ana.data.cards = structuredClone(held);
    v.saveCards = {};
    w.store.set(v);
    r = await w.send('ana', []);
    assert.deepEqual(r.body.save.cards, held);
    assert.equal(w.writes.at(-1).ch.fresh, true, 'every row made anew');
    assert.deepEqual(Object.keys(w.writes.at(-1).ch.put).sort(), Object.keys(held).sort());
    assert.ok(!('cards' in w.data().saves.ana.data));
    assert.deepEqual(heldCards(w.data(), 'ana'), held);
});

test('the page holding the save the server had is sent only the changes, and rebuilds the same save', async () => {
    const w = world();
    let r = await w.send('ana', [{ type: 'openPack', pack: 'starter' }]);
    let page = r.body.save;
    let rev = r.body.rev;
    assert.ok(Number.isInteger(rev));
    for (const ops of [[{ type: 'openPack', pack: 'starter' }], [{ type: 'autoSquad' }], []]) {
        // (the starter pack again: the server says no, and the save stays)
        r = await w.send('ana', ops, rev);
        assert.ok(r.body.cards && !('cards' in r.body.save), 'only the changes sent');
        page = { ...r.body.save, cards: withChanges(page.cards, r.body.cards) };
        rev = r.body.rev;
        const full = await w.send('ana', []);                    // (no base: the whole save)
        rev = full.body.rev;
        assert.deepEqual(page, full.body.save);
    }
    // a page a move behind (its answer lost): the whole save again
    const stale = await w.send('ana', [], rev - 1);
    assert.ok(!stale.body.cards && stale.body.save.cards);
});
