// The mailbox's Delete all (js/ui/screens/mail.js): the letters go, but never one still holding a prize.
import test from 'node:test';
import assert from 'node:assert/strict';
import { newSave } from '../js/game/save.js';
import { applyOp } from '../js/game/ops.js';
import { play } from '../server/play.js';
import { memoryDb } from '../server/memory-db.js';

const NOW = Date.parse('2026-12-24T12:00:00Z');
const ctx = { now: NOW, dateKey: '2026-12-24' };
function withLetters() {
    const s = newSave(1, NOW);
    s.letters = [
        { at: NOW - 5000, kind: 'market', coins: 40, lines: [], read: true, held: false },
        { at: NOW - 4000, kind: 'boardWon', board: 'best', place: 1, day: '2026-12-24', coins: 500, packs: {}, read: false, held: true },
        { at: NOW - 3000, kind: 'bossWon', boss: 'x', coins: 10, read: true, held: false },
        { at: NOW - 2000, kind: 'eventEnd', event: 'winter-2026', flakes: 4, coins: 12, read: true, held: false, claimed: true },
        { at: NOW - 1000, kind: 'market', coins: 3, lines: [], read: false, held: false },
    ];
    return s;
}

test('Delete all takes every letter but those with a prize to claim', () => {
    const r = applyOp(withLetters(), { type: 'dropLetters' }, ctx);
    assert.equal(r.result.n, 4);
    assert.deepEqual(r.save.letters.map((l) => l.kind), ['boardWon']);
    assert.equal(r.save.letters[0].held, true);
    const coins = r.save.coins;
    const got = applyOp(r.save, { type: 'claimLetter', at: NOW - 4000, kind: 'boardWon', board: 'best' }, ctx);
    assert.equal(got.save.coins, coins + 500, 'the prize kept is still paid');
});

test('Delete all of a filter takes only its senders, and none come after it was asked', () => {
    const one = applyOp(withLetters(), { type: 'dropLetters', kinds: ['market'] }, ctx);
    assert.deepEqual(one.save.letters.map((l) => l.kind), ['boardWon', 'bossWon', 'eventEnd']);
    const before = applyOp(withLetters(), { type: 'dropLetters', upTo: NOW - 2500 }, ctx);
    assert.deepEqual(before.save.letters.map((l) => l.at), [NOW - 4000, NOW - 2000, NOW - 1000]);
    assert.equal(applyOp(newSave(1, NOW), { type: 'dropLetters' }, ctx).result.n, 0, 'an empty box: nothing goes');
    for (const kinds of ['market', [1], Array(21).fill('market')]) assert.throws(() => applyOp(withLetters(), { type: 'dropLetters', kinds }, ctx), /No such letters/);
    assert.throws(() => applyOp(withLetters(), { type: 'dropLetters', upTo: 'now' }, ctx), /No such letters/);
});

test('the server takes Delete all, with its filter', async () => {
    let value = {};
    const db = memoryDb({ get: () => structuredClone(value), set: (v) => { value = structuredClone(v); } });
    const go = async (op) => (await play({ user: 'ana', verified: true, ops: [op], db, now: NOW, seed: () => 1 })).body;
    await go({ type: 'readLetters' });
    assert.ok(value.saves?.ana, 'a save was made');
    // (letters put in as if they had come)
    value.saves.ana.data.letters = withLetters().letters;
    const out = await go({ type: 'dropLetters', kinds: ['market', 'bossWon'], upTo: NOW, sneaky: 1 });
    assert.equal(out.results[0].error, undefined);
    assert.equal(out.results[0].result.n, 3);
    assert.deepEqual(out.save.letters.map((l) => l.kind), ['boardWon', 'eventEnd']);
});
