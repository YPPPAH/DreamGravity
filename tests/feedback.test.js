// The players' messages: sent from the button under the bell (server/play.js), read and answered on the stats page
// (server/admin.js), the answer read in the mailbox.
import test from 'node:test';
import assert from 'node:assert/strict';
import { adminFeedback } from '../server/admin.js';
import { play, forgetMail } from '../server/play.js';
import { memoryDb } from '../server/memory-db.js';
import { FEEDBACK, FEEDBACK_KINDS, FEEDBACK_SHOWN_MS, cleanFeedback, cleanInfo, cleanText } from '../js/game/feedback.js';

const NOW = Date.parse('2026-12-14T12:00:00Z'), DAY = 86400000;
function game() {
    let value = { owners: ['owner'] };
    const db = memoryDb({ get: () => structuredClone(value), set: (v) => { value = structuredClone(v); } });
    return {
        db, get value() { return value; },
        admin: (feedback, over = {}) => adminFeedback({ user: 'owner', verified: true, feedback, now: NOW, db, ...over }),
        async player(user, op, { now = NOW, verified = true } = {}) { forgetMail(); return (await play({ user, verified, ops: [op], db, now, seed: () => 1 })).body.results[0]; },
    };
}
const BUG = { type: 'feedbackSend', kind: 'bug', text: '  The chest  did not open.\n\n\n\nAt the Forest. ', info: { v: '0.45.28', place: 'forest', screen: '390x844', ua: 'Test', email: 'x' } };

test('a message goes to the owner, is answered, and the answer comes back to its sender only', async () => {
    const g = game();
    const sent = await g.player('ana', BUG);
    assert.deepEqual(sent.result.messages, [{ id: 1, kind: 'bug', text: 'The chest did not open.\n\nAt the Forest.', at: NOW, reply: null, replied: null }]);
    assert.deepEqual(g.value.feedback[0].info, { v: '0.45.28', place: 'forest', screen: '390x844', ua: 'Test' }, 'only what helps find a bug is kept');
    assert.deepEqual(Object.keys(g.value.saves || {}), [], 'no save was made or written');
    const list = (await g.admin({ do: 'list' })).body.messages;
    assert.equal(list.length, 1);
    assert.equal(list[0].name, 'A player who left', 'a sender with no save has no name');
    assert.ok(!/ana/.test(JSON.stringify(list)), 'no account id goes out');
    const answered = (await g.admin({ do: 'reply', id: 1, reply: ' Thanks, fixed in the next version. ' })).body.messages[0];
    assert.deepEqual([answered.reply, answered.replied], ['Thanks, fixed in the next version.', NOW]);
    assert.deepEqual((await g.player('ana', { type: 'feedbackLook' })).result.messages.map((m) => [m.reply, m.replied]), [['Thanks, fixed in the next version.', NOW]]);
    assert.deepEqual((await g.player('ben', { type: 'feedbackLook' })).result.messages, [], 'nobody else sees it');
    assert.equal((await g.admin({ do: 'reply', id: 1, reply: '' })).body.messages[0].reply, null, 'an empty answer takes it back');
    assert.equal((await g.admin({ do: 'done', id: 1, done: true })).body.messages[0].done, true);
    assert.equal((await g.admin({ do: 'done', id: 1, done: false })).body.messages[0].done, false);
    assert.equal((await g.admin({ do: 'completed', id: 1, completed: true })).body.messages[0].completed, true, 'marked completed');
    assert.equal((await g.admin({ do: 'completed', id: 1, completed: false })).body.messages[0].completed, false);
    assert.equal((await g.admin({ do: 'list' })).body.messages[0].completed, false, 'never completed: false, not missing');
    assert.deepEqual((await g.admin({ do: 'delete', id: 1 })).body.messages, []);
});

test('the sender is named as the game names them', async () => {
    const g = game();
    await g.player('ana', { type: 'look' });            // (a save of her own)
    await g.player('ana', { ...BUG, kind: 'idea' });
    const [m] = (await g.admin({ do: 'list' })).body.messages;
    assert.ok(m.name && m.name !== 'A player who left', m.name);
    assert.equal(m.level, 1);
});

test('who may do what', async () => {
    const g = game();
    assert.match((await g.player('guest', BUG, { verified: false })).error, /email/);
    assert.deepEqual((await g.player('guest', { type: 'feedbackLook' }, { verified: false })).result.messages, []);
    for (const bad of [{ kind: 'spam', text: 'x' }, { kind: 'bug', text: '   ' }, { kind: 'bug', text: 'x'.repeat(FEEDBACK.text + 1) }, { text: 'x' }]) {
        assert.ok((await g.player('ana', { type: 'feedbackSend', ...bad })).error, JSON.stringify(bad).slice(0, 60));
    }
    assert.equal(g.value.feedback?.length ?? 0, 0);
    for (const over of [{ user: 'ana' }, { verified: false }]) for (const f of [{ do: 'list' }, { do: 'reply', id: 1, reply: 'x' }, { do: 'delete', id: 1 }]) assert.equal((await g.admin(f, over)).status, 403);
    for (const f of [{ do: 'drop' }, { do: 'reply', id: '1', reply: 'x' }, { do: 'reply', id: 1, reply: 'x'.repeat(FEEDBACK.reply + 1) }, {}]) assert.equal((await g.admin(f)).status, 400, JSON.stringify(f).slice(0, 60));
});

test('ten a day each, and a message stays in the mailbox 60 days', async () => {
    const g = game();
    for (let i = 0; i < FEEDBACK.perDay; i++) assert.ok((await g.player('ana', BUG, { now: NOW + i })).result);
    assert.match((await g.player('ana', BUG, { now: NOW + 20 })).error, /tomorrow/);
    assert.ok((await g.player('ben', BUG)).result, 'another player may still send');
    assert.ok((await g.player('ana', BUG, { now: NOW + DAY + 1 })).result, 'a day later, she may again');
    assert.equal((await g.player('ana', { type: 'feedbackLook' }, { now: NOW + FEEDBACK_SHOWN_MS + 10 })).result.messages.length, 1);
});

test('what a message may be', () => {
    assert.deepEqual(Object.keys(FEEDBACK_KINDS), FEEDBACK.kinds);
    assert.equal(cleanText('a\u0000b​ c\r\n\r\n\r\nd  ', 100), 'ab c\n\nd');
    assert.deepEqual(cleanInfo({ v: 1, screen: 'x'.repeat(40), other: 'no' }), { v: '1', screen: 'x'.repeat(20) });
    assert.deepEqual(cleanInfo(null), {});
    assert.throws(() => cleanFeedback({ kind: 'bug', text: '' }), /Write/);
    assert.deepEqual(cleanFeedback({ kind: 'question', text: 'Why?' }), { kind: 'question', text: 'Why?', info: {} });
});

test('the stats page shows each message with who sent it, from where, and a box to answer', async () => {
    const { msgState, msgList, shortUa } = await import('../admin/feedback.js');
    const g = game();
    await g.player('ana', BUG);
    await g.player('ana', { type: 'feedbackSend', kind: 'idea', text: 'Duels <b>please</b>' });
    await g.admin({ do: 'reply', id: 1, reply: 'Fixed.' });
    msgState.got = (await g.admin({ do: 'list' })).body;
    const counts = async (want) => {
        msgState.got = (await g.admin({ do: 'list' })).body;
        for (const [show, n] of Object.entries(want)) {
            msgState.show = show;
            const html = msgList();
            assert.ok(!/undefined|NaN|\[object/.test(html), show);
            assert.equal((html.match(/<article/g) || []).length, n, show);
        }
    };
    await counts({ open: 1, answered: 1, completed: 0, all: 2, away: 0 });
    // completed: in its own tab only, put away or not
    await g.admin({ do: 'completed', id: 1, completed: true });
    await counts({ open: 1, answered: 0, completed: 1, all: 2, away: 0 });
    await g.admin({ do: 'done', id: 1, done: true });
    await counts({ open: 1, answered: 0, completed: 1, all: 2, away: 0 });
    msgState.show = 'completed';
    assert.match(msgList(), /Not completed/);
    await g.admin({ do: 'completed', id: 1, completed: false });
    await counts({ open: 1, answered: 0, completed: 0, all: 2, away: 1 });
    msgState.show = 'all';
    const html = msgList();
    assert.ok(html.includes('Duels &#60;b&#62;please&#60;/b&#62;'), 'what a player wrote is shown as text, never as the page');
    assert.match(html, /Sent from v0\.45\.28 · forest · 390x844/);
    assert.match(html, /Change the answer/);
    assert.equal(shortUa('Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/131.0 Mobile Safari/537.36'), 'Chrome on Android');
    assert.equal(shortUa('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Version/17.0 Mobile/15E148 Safari/604.1'), 'Safari on iOS');
    msgState.got = { now: NOW, messages: [] };
    assert.match(msgList(), /No player wrote yet/);
});

test('a player deletes an answer from their mailbox: their own, answered ones only; a new answer brings it back', async () => {
    const g = game();
    await g.player('ana', BUG);
    await g.player('ana', { ...BUG, kind: 'idea', text: 'Crabs at the beach.' });
    const look = async (user = 'ana') => (await g.player(user, { type: 'feedbackLook' })).result.messages.map((m) => m.id);
    assert.equal((await g.player('ana', { type: 'feedbackDrop', id: 1 })).result.messages.length, 2, 'not answered yet: nothing to delete');
    await g.admin({ do: 'reply', id: 1, reply: 'Fixed.' });
    await g.admin({ do: 'reply', id: 2, reply: 'Maybe!' });
    assert.match((await g.player('ana', { type: 'feedbackDrop', id: 1 }, { verified: false })).error, /email/, 'a guest cannot');
    assert.match((await g.player('ana', { type: 'feedbackDrop', id: 'x' })).error, /no such letter/);
    await g.player('ben', { type: 'feedbackDrop', id: 1 });
    assert.deepEqual(await look(), [2, 1], 'nobody else deletes it');
    assert.deepEqual((await g.player('ana', { type: 'feedbackDrop', id: 1 })).result.messages.map((m) => m.id), [2]);
    assert.deepEqual(await look(), [2], 'gone from the mailbox');
    const owner = (await g.admin({ do: 'list' })).body;
    assert.deepEqual(owner.messages.map((m) => [m.id, m.hidden]), [[2, false], [1, true]], 'the owner still has it, and sees that it was deleted');
    const { msgState, msgList } = await import('../admin/feedback.js');
    Object.assign(msgState, { got: owner, show: 'all', kind: 'all' });
    assert.match(msgList(), /they read it and deleted it from their mailbox/);
    await g.admin({ do: 'reply', id: 1, reply: 'Fixed for good now.' });
    assert.deepEqual(await look(), [2, 1], 'a new answer goes to the mailbox again');
});
