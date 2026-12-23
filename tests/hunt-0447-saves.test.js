// Bugs found by the second hunt of 2026-12-23 (.tools/bug-hunt: saves.md, trade.md, admin.md), each kept from coming back.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newSave, startOver, validate } from '../js/game/save.js';
import { memoryDb } from '../server/memory-db.js';

const NOW = Date.parse('2026-12-20T12:00:00Z');

test('starting over keeps the prizes still waiting in the mailbox, the leaderboard badges, and which device plays', () => {
    const old = newSave(5, NOW);
    old.fishing.won = ['2026-12-20/best'];
    old.fishing.first = true;
    old.casino.first = true;
    old.letters = [{ at: NOW, kind: 'boardWon', board: 'most', day: '2026-12-20', packs: { advanced: 1 }, coins: 1000, read: false, held: true },
        { at: NOW - 1, kind: 'news', read: true }];
    old.seats = { now: 'pageB', gone: ['pageA'] };
    const s = validate(startOver(old, newSave(9, NOW)));
    assert.equal(s.letters.length, 1, 'the held prize, not the rest');
    assert.equal(s.letters[0].held, true);
    assert.equal(s.fishing.first, true);
    assert.equal(s.casino.first, true);
    assert.deepEqual(s.seats, { now: 'pageB', gone: ['pageA'] }, 'a device taken over stays out');
});

test('starting over finds every auction the player leads, not only the newest the Market shows', async () => {
    let value = null;
    const db = memoryDb({ get: () => value, set: (v) => { value = structuredClone(v); } });
    const card = { id: 'ember_fox', n: 1, q: {}, xp: 0 };
    const first = await db.tradeAdd({ seller: 's', name: 'S', count: 'ember_fox', card, price: 10, auction: true, listed: NOW, ends: NOW + 3600e3 });
    for (let k = 0; k < 305; k++) await db.tradeAdd({ seller: 's', name: 'S', count: 'ember_fox', card, price: 10, auction: true, listed: NOW, ends: NOW + 3600e3 });
    const v = structuredClone(value);
    v.trade.find((l) => l.id === first).bidder = 'whale';
    value = v;
    assert.ok(!(await db.tradeBrowse(NOW, 300)).some((l) => l.id === first), 'not among the newest 300');
    assert.deepEqual(await db.tradeLeading('whale'), [first]);
});

test('an answer to an old message still reaches the mailbox (answered ones first)', async () => {
    let value = { owners: ['owner'] };
    const db = memoryDb({ get: () => value, set: (v) => { value = structuredClone(v); } });
    for (let k = 0; k < 31; k++) assert.equal(await db.feedbackSend('p', 'idea', `m${k}`, {}, NOW - (40 - k) * 86400e3 / 4), 'ok');
    const firstId = value.feedback[0].id;
    await db.feedbackAdmin('owner', 'reply', { id: firstId, reply: 'thanks' }, NOW);
    const seen = await db.feedbackFor('p', NOW);
    assert.equal(seen.length, 30);
    assert.ok(seen.some((m) => m.id === firstId && m.reply === 'thanks'));
    assert.ok(seen.every((m, i) => i === 0 || seen[i - 1].id > m.id), 'newest first still');
});
