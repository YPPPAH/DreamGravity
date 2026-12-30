// How a press walks the hero (Settings, Moving: js/ui/moving.js): the choice kept on the device, a stick's push.
import test from 'node:test';
import assert from 'node:assert/strict';
import { moveMode, setMoveMode, onMoveMode, pushOf, MOVE_MODES, DEAD, SLOWEST } from '../js/ui/moving.js';

test('the way of walking: Tap until another is chosen; kept on the device; told to whoever listens', () => {
    const kept = new Map();
    globalThis.localStorage = { getItem: (k) => kept.get(k) ?? null, setItem: (k, v) => kept.set(k, String(v)) };
    try {
        assert.deepEqual(MOVE_MODES, ['tap', 'drag', 'stick']);
        assert.equal(moveMode(), 'tap');
        const heard = [];
        const stop = onMoveMode((m) => heard.push(m));
        setMoveMode('stick');
        assert.equal(moveMode(), 'stick');
        setMoveMode('fly');                                       // (no such way: nothing changes)
        assert.equal(moveMode(), 'stick');
        kept.set('dreamgravity.move', 'nonsense');
        assert.equal(moveMode(), 'tap', 'a stored value it does not know: Tap');
        stop();
        setMoveMode('drag');
        assert.deepEqual(heard, ['stick'], 'heard until stopped');
    } finally {
        delete globalThis.localStorage;
    }
    assert.equal(moveMode(), 'tap', 'no storage at all: Tap');
});

test('a stick\'s push: nothing in its dead middle, then the way and how far, full past its reach', () => {
    assert.equal(pushOf(0, 0, 30), null);
    assert.equal(pushOf(30 * DEAD - 0.5, 0, 30), null);
    const half = pushOf(0, -15, 30);
    assert.ok(Math.abs(half[0]) < 1e-9 && Math.abs(half[1] + 0.5) < 1e-9, 'up, half way');
    const far = pushOf(300, 400, 30);
    assert.ok(Math.abs(Math.hypot(...far) - 1) < 1e-9 && Math.abs(far[0] - 0.6) < 1e-9, 'past its reach: full, the same way');
    assert.ok(SLOWEST > 0 && SLOWEST < 1 && DEAD < SLOWEST);
});
