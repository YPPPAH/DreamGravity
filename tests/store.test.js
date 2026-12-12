// The page's line to the server (js/ui/store.js): looks at what all players share go beside the moves, not
// in their queue, so a slow look never holds up a tap; and an answer older than a move is never used.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createStore } from '../js/ui/store.js';
import { now, syncClock } from '../js/ui/platform.js';
import { newSave } from '../js/game/save.js';

/** A backend whose answers are given by hand: calls[i] is { ops, answer(body), fail(error) }. */
function stand() {
    const calls = [];
    return {
        calls,
        user: () => ({ id: 'me' }),
        play: (ops) => new Promise((answer, fail) => calls.push({ ops, answer, fail })),
    };
}
const breathe = () => new Promise((r) => setTimeout(r, 5));
const save = () => newSave(1, Date.now());
const looked = (what) => ({ v: 1, results: [{ result: { what } }], now: Date.now() });
const moved = () => ({ save: save(), results: [{ result: { ok: true } }], now: Date.now() });

test('a move does not wait for a slow look', async () => {
    const b = stand();
    const st = createStore(save(), b);
    const look = st.look([{ type: 'giftLook' }]);
    const move = st.request([{ type: 'shake' }]);
    await breathe();
    assert.deepEqual(b.calls.map((c) => c.ops[0].type), ['giftLook', 'shake']);
    b.calls[1].answer(moved());
    assert.deepEqual(await move, [{ result: { ok: true } }]);
    b.calls[0].answer(looked('old'));
    await breathe();
    // the look set out before the move ended: asked again, and only the second answer counts
    assert.equal(b.calls.length, 3);
    b.calls[2].answer(looked('new'));
    assert.equal((await look)[0].result.what, 'new');
});

test('a look does not wait for a slow move, nor for a look of another kind; two of one kind go in turn', async () => {
    const b = stand();
    const st = createStore(save(), b);
    st.request([{ type: 'shake' }]).catch(() => {});
    const gifts = st.look([{ type: 'giftLook' }]);
    const shakes = st.look([{ type: 'shakeLook' }]);
    st.look([{ type: 'giftLook' }]);
    await breathe();
    assert.deepEqual(b.calls.map((c) => c.ops[0].type).sort(), ['giftLook', 'shake', 'shakeLook']);
    b.calls.find((c) => c.ops[0].type === 'shakeLook').answer(looked('s'));
    assert.equal((await shakes)[0].result.what, 's');
    b.calls.find((c) => c.ops[0].type === 'giftLook').answer(looked('g'));
    assert.equal((await gifts)[0].result.what, 'g');
    await breathe();
    assert.equal(b.calls.filter((c) => c.ops[0].type === 'giftLook').length, 2);
});

test('a look that moves keep overtaking goes in the queue in the end', async () => {
    const b = stand();
    const st = createStore(save(), b);
    const look = st.look([{ type: 'giftLook' }]);
    for (let i = 0; i < 3; i++) {
        await breathe();
        const mine = b.calls.at(-1);
        const move = st.request([{ type: 'shake' }]);
        await breathe();
        b.calls.at(-1).answer(moved());
        await move;
        mine.answer(looked('old'));
    }
    await breathe();
    const last = b.calls.at(-1);
    assert.equal(last.ops[0].type, 'giftLook');
    const move = st.request([{ type: 'shake' }]);
    await breathe();
    assert.equal(b.calls.at(-1), last, 'the move waits its turn this time');
    last.answer(looked('new'));
    assert.equal((await look)[0].result.what, 'new');
    await breathe();
    b.calls.at(-1).answer(moved());
    await move;
});

test('a look that fails says offline, and the next one takes the waiting moves with it', async () => {
    const b = stand();
    const st = createStore(save(), b);
    const told = [];
    st.subscribe((op) => told.push(op.type));
    const look = st.look([{ type: 'giftLook' }]);
    await breathe();
    b.calls[0].fail(new Error('no'));
    await assert.rejects(look);
    assert.equal(st.online, false);
    assert.deepEqual(told, ['offline']);
    const next = st.look([{ type: 'giftLook' }]);
    await breathe();
    b.calls[1].answer(looked('back'));
    assert.equal((await next)[0].result.what, 'back');
    assert.equal(st.online, true);
    // failing after a move got through: the server can be reached
    const late = st.look([{ type: 'giftLook' }]);
    const move = st.request([{ type: 'shake' }]);
    await breathe();
    b.calls[3].answer(moved());
    await move;
    b.calls[2].fail(new Error('no'));
    await assert.rejects(late);
    assert.equal(st.online, true);
});

test('a look on another version says so, and looks then ask in the queue until it is over', async () => {
    const b = stand();
    const st = createStore(save(), b);
    const look = st.look([{ type: 'giftLook' }]);
    await breathe();
    b.calls[0].fail(Object.assign(new Error('being updated'), { updating: true, stale: false }));
    await assert.rejects(look);
    assert.equal(st.updating, 'being updated');
    const next = st.look([{ type: 'giftLook' }]);
    await breathe();
    assert.deepEqual(b.calls[1].ops, [], 'first only asks');
    b.calls[1].answer({ save: save(), results: [], now: Date.now() });
    await breathe();
    b.calls[2].answer(looked('back'));
    await next;
    assert.equal(st.updating, '');
});

test('a quick look sets the clock right; a closed tab asks nothing', async () => {
    const b = stand();
    const st = createStore(save(), b);
    const look = st.look([{ type: 'giftLook' }]);
    await breathe();
    b.calls[0].answer({ ...looked('x'), now: Date.now() + 60000 });
    await look;
    assert.ok(Math.abs(now() - Date.now() - 60000) < 500);
    syncClock(Date.now());
    st.freeze();
    await assert.rejects(st.look([{ type: 'giftLook' }]), /another tab/);
    assert.equal(b.calls.length, 1);
});
