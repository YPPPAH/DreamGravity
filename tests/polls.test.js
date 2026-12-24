// The owner's polls: written on the stats page (server/admin.js), answered from the mailbox (server/play.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import { adminPolls } from '../server/admin.js';
import { play, forgetMail } from '../server/play.js';
import { memoryDb } from '../server/memory-db.js';
import { readFileSync } from 'node:fs';
import { cleanPoll, cleanNote, pollShares, POLL, POLL_SHOWN_MS } from '../js/game/polls.js';

const NOW = Date.parse('2026-12-12T12:00:00Z'), DAY = 86400000;
function game() {
    let value = { owners: ['owner'] };
    const db = memoryDb({ get: () => structuredClone(value), set: (v) => { value = structuredClone(v); } });
    return {
        db, get value() { return value; },
        admin: (poll, over = {}) => adminPolls({ user: 'owner', verified: true, poll, now: NOW, db, ...over }),
        async player(user, op, { now = NOW, verified = true } = {}) { forgetMail(); return (await play({ user, verified, ops: [op], db, now, seed: () => 1 })).body; },
    };
}
const POLL1 = { do: 'new', q: 'Duels next?', options: ['Yes', 'No', ''], days: 3 };

test('a poll goes from the owner to the mailbox, is voted on, and only its totals come back', async () => {
    const g = game();
    const made = await g.admin(POLL1);
    assert.deepEqual(made.body.polls, [{ id: 1, q: 'Duels next?', options: ['Yes', 'No'], at: NOW, ends: NOW + 3 * DAY, write: false, counts: [0, 0], notes: null }]);
    const seen = (await g.player('ana', { type: 'pollLook' }));
    assert.equal(seen.save, undefined, 'the save has no part in it');
    assert.deepEqual(seen.results[0].result.polls, [{ id: 1, q: 'Duels next?', options: ['Yes', 'No'], at: NOW, ends: NOW + 3 * DAY, write: false, note: null, pick: null, counts: null }], 'how it stands is not told before a vote');
    assert.deepEqual((await g.player('ana', { type: 'pollVote', poll: 1, pick: 0 })).results[0].result.polls[0].counts, [1, 0]);
    await g.player('ben', { type: 'pollVote', poll: 1, pick: 0 });
    const again = (await g.player('ben', { type: 'pollVote', poll: 1, pick: 1 })).results[0].result.polls[0];
    assert.deepEqual([again.pick, again.counts], [1, [1, 1]], 'a second vote changes the first');
    const list = await g.admin({ do: 'list' });
    assert.deepEqual(list.body.polls[0].counts, [1, 1]);
    assert.ok(!/ana|ben|votes/.test(JSON.stringify(list.body)) && !/ana|votes/.test(JSON.stringify(again)), 'who voted what is told to nobody');
    assert.deepEqual(Object.keys(g.value.saves), [], 'no save was made or written');
});

test('who may do what', async () => {
    const g = game();
    for (const over of [{ user: 'ana' }, { verified: false }]) for (const poll of [POLL1, { do: 'list' }, { do: 'end', id: 1 }, { do: 'delete', id: 1 }]) assert.equal((await g.admin(poll, over)).status, 403);
    for (const poll of [{ do: 'drop' }, { do: 'end' }, { do: 'delete', id: '1' }, {}, { do: 'new', q: '', options: ['a', 'b'], days: 1 }]) assert.equal((await g.admin(poll)).status, 400);
    await g.admin(POLL1);
    assert.deepEqual((await g.player('guest', { type: 'pollLook' }, { verified: false })).results[0].result.polls, [], 'a guest is not asked');
    assert.match((await g.player('guest', { type: 'pollVote', poll: 1, pick: 0 }, { verified: false })).results[0].error, /email/);
    for (const bad of [{ poll: 1, pick: 2 }, { poll: 1, pick: -1 }, { poll: 1, pick: 0.5 }, { poll: '1', pick: 0 }, { poll: 9, pick: 0 }, {}]) assert.ok((await g.player('ana', { type: 'pollVote', ...bad })).results[0].error, JSON.stringify(bad));
    assert.deepEqual((await g.admin({ do: 'list' })).body.polls[0].counts, [0, 0]);
});

test('a poll closes by itself or by the owner, shows its result a week, and can be taken back', async () => {
    const g = game();
    await g.admin(POLL1);
    const at = async (now) => (await g.player('ana', { type: 'pollLook' }, { now })).results[0].result.polls;
    assert.match((await g.player('ana', { type: 'pollVote', poll: 1, pick: 0 }, { now: NOW + 3 * DAY })).results[0].error, /closed/);
    assert.deepEqual((await at(NOW + 3 * DAY))[0].counts, [0, 0], 'a closed one shows its result to everybody');
    assert.equal((await at(NOW + 3 * DAY + POLL_SHOWN_MS)).length, 0);
    await g.admin({ ...POLL1, days: 0 });
    assert.equal((await at(NOW + 400 * DAY))[0].ends, null);
    assert.equal((await g.admin({ do: 'end', id: 2 })).body.polls[0].ends, NOW);
    assert.deepEqual((await g.admin({ do: 'delete', id: 2 })).body.polls.map((p) => p.id), [1]);
});

test('a poll may have up to ten answers, and the last can be voted for', async () => {
    const g = game();
    assert.equal(POLL.max, 10);
    const ten = Array.from({ length: 10 }, (_, i) => `Answer ${i + 1}`);
    assert.deepEqual((await g.admin({ do: 'new', q: 'Which next?', options: ten, days: 7 })).body.polls[0].options, ten);
    assert.equal((await g.admin({ do: 'new', q: 'Too many?', options: [...ten, 'Answer 11'], days: 7 })).status, 400);
    const p = (await g.player('ana', { type: 'pollVote', poll: 1, pick: 9 })).results[0].result.polls[0];
    assert.deepEqual([p.pick, p.counts], [9, [0, 0, 0, 0, 0, 0, 0, 0, 0, 1]]);
    assert.ok((await g.player('ana', { type: 'pollVote', poll: 1, pick: 10 })).results[0].error, 'no eleventh answer');
});

test('the database takes as many answers as the game lets the owner write', () => {
    const sql = readFileSync(new URL('../tools/supabase/schema.sql', import.meta.url), 'utf8');
    // (the tables as first made, and the checks swapped on tables made before)
    assert.equal(sql.split(`jsonb_array_length(options) between ${POLL.min} and ${POLL.max})`).length - 1, 2);
    assert.equal(sql.split(`check (pick between 0 and ${POLL.max - 1})`).length - 1, 2);
    assert.match(sql, /drop constraint if exists polls_options_check;/);
    assert.match(sql, /drop constraint if exists poll_votes_pick_check;/);
});

test('a poll is made clean, or says what is wrong with it', () => {
    assert.deepEqual(cleanPoll({ q: '  What​  next?\n', options: [' A ', '', 'B'], days: '7' }), { q: 'What next?', options: ['A', 'B'], days: 7, write: false });
    for (const [over, why] of [[{ q: ' ' }, /question first/], [{ q: 'x'.repeat(POLL.q + 1) }, /letters/], [{ options: ['a'] }, /at least/], [{ options: 'abcdefghijk'.split('') }, /at most/], [{ options: ['a', 'x'.repeat(61)] }, /letters/], [{ options: ['Yes', 'yes'] }, /same/], [{ days: 5 }, /how long/], [{ options: null }, /at least/]]) {
        assert.throws(() => cleanPoll({ q: 'q', options: ['a', 'b'], days: 1, ...over }), why);
    }
    assert.deepEqual(pollShares([2, 1, 1]), [50, 25, 25]);
    assert.deepEqual(pollShares([0, 0]), [0, 0]);
});

test('a poll that lets players write: each sees only their own words; the owner reads all of them, never who', async () => {
    const g = game();
    await g.admin({ ...POLL1, write: true });
    await g.admin(POLL1);                                        // (and one that does not let them)
    const vote = async (user, poll, pick, note) => (await g.player(user, { type: 'pollVote', poll, pick, note })).results[0].result.polls;
    await vote('ana', 1, 0, '  More   pets\nplease ');
    const ben = await vote('ben', 1, 1, 'x'.repeat(500));
    const b1 = ben.find((p) => p.id === 1);
    assert.deepEqual([b1.write, b1.note.length], [true, POLL.note], 'kept to POLL.note letters');
    assert.ok(!JSON.stringify(ben).includes('More pets'), 'nobody else\'s words come back to a player');
    assert.equal((await vote('ana', 2, 0, 'not kept')).find((p) => p.id === 2).note, null, 'a poll that does not let them keeps no words');
    await vote('cid', 1, 0, '   ');
    const owner = (await g.admin({ do: 'list' })).body.polls;
    assert.deepEqual(owner.find((p) => p.id === 1).notes.map(([pick, note]) => [pick, note.slice(0, 9)]).sort(), [[0, 'More pets'], [1, 'xxxxxxxxx']]);
    assert.equal(owner.find((p) => p.id === 2).notes, null);
    assert.ok(!/ana|ben|cid/.test(JSON.stringify(owner)), 'the owner reads the words, not who wrote them');
    await vote('ana', 1, 1, '');
    assert.deepEqual((await g.admin({ do: 'list' })).body.polls.find((p) => p.id === 1).notes.map(([pick]) => pick), [1], 'a vote again without words takes the old words away');
    assert.equal(cleanNote('a\u0000b​ c'), 'a b c');
});

test('a player deletes a poll from their mailbox, as an answer: gone on every device, their vote still counted', async () => {
    const g = game();
    await g.admin(POLL1);
    await g.admin({ ...POLL1, q: 'Raids next?' });
    await g.player('ana', { type: 'pollVote', poll: 1, pick: 0 });
    const left = (await g.player('ana', { type: 'pollDrop', poll: 1 })).results[0].result.polls;
    assert.deepEqual(left.map((p) => p.id), [2], 'the deleted one is gone');
    assert.deepEqual((await g.player('ana', { type: 'pollLook' })).results[0].result.polls.map((p) => p.id), [2], 'and stays gone');
    assert.deepEqual((await g.player('ben', { type: 'pollLook' })).results[0].result.polls.map((p) => p.id), [2, 1], 'for this player only');
    assert.deepEqual((await g.admin({ do: 'list' })).body.polls.find((p) => p.id === 1).counts, [1, 0], 'the vote still counts');
    assert.ok(!/hidden|ana/.test(JSON.stringify((await g.admin({ do: 'list' })).body)), 'nobody is told who deleted it');
    assert.deepEqual((await g.player('ana', { type: 'pollDrop', poll: 2 })).results[0].result.polls, [], 'one not voted on can be deleted too');
    assert.match((await g.player('guest', { type: 'pollDrop', poll: 2 }, { verified: false })).results[0].error, /email/, 'a guest cannot');
    for (const bad of [{ poll: '2' }, { poll: 0 }, {}]) assert.match((await g.player('ana', { type: 'pollDrop', ...bad })).results[0].error, /no such letter/, JSON.stringify(bad));
});

test('the mailbox\'s moves are limited per player: five reads and five votes or deletes a minute, three in one request', async () => {
    const g = game();
    await g.admin(POLL1);
    forgetMail();
    const ask = async (user, ops, now = NOW) => (await play({ user, verified: true, ops, db: g.db, now, seed: () => 1 })).body.results;
    const TOO = 'Too many at once. Try again in a minute.';
    // the page's own use: a look at the start, one each time the mailbox opens (not again within a minute), a vote
    for (let i = 0; i < 5; i++) assert.ok((await ask('ana', [{ type: i % 2 ? 'feedbackLook' : 'pollLook' }], NOW + i * 1000))[0].result, `read ${i + 1}`);
    assert.deepEqual(await ask('ana', [{ type: 'pollLook' }], NOW + 5000), [{ error: TOO }], 'a sixth read within the minute is refused');
    assert.ok((await ask('ana', [{ type: 'pollVote', poll: 1, pick: 0 }], NOW + 6000))[0].result, 'votes and deletes are counted apart');
    assert.ok((await ask('ben', [{ type: 'pollLook' }], NOW + 6000))[0].result, 'and every player apart');
    assert.ok((await ask('ana', [{ type: 'pollLook' }], NOW + 60001))[0].result, 'a minute after the first, one more');
    for (let i = 0; i < 4; i++) assert.ok((await ask('ana', [{ type: 'pollVote', poll: 1, pick: i % 2 }], NOW + 7000 + i))[0].result);
    assert.deepEqual(await ask('ana', [{ type: 'pollDrop', poll: 1 }], NOW + 8000), [{ error: TOO }], 'a sixth vote or delete is refused');
    // a request with many: three at most in it, the rest refused
    const many = await ask('cid', Array.from({ length: 6 }, () => ({ type: 'pollLook' })));
    assert.deepEqual(many.map((r) => (r.error ? r.error : 'ok')), ['ok', 'ok', 'ok', TOO, TOO, TOO]);
    forgetMail();
});
