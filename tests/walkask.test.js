// Asking the server on the way (js/ui/walkask.js): a little before arriving, never for a walk given up first.
import test from 'node:test';
import assert from 'node:assert/strict';
import { walkAsk, LEAD_MS } from '../js/ui/walkask.js';

const tick = (ms) => new Promise((res) => setTimeout(res, ms));
/** A world whose hero walks `ms` long: arrives by itself, or is sent elsewhere with `elsewhere()`. */
function world(ms) {
    const start = Date.now();
    let onArrive = null;
    const w = {
        heading: () => onArrive,
        arrivingIn: () => Math.max(0, ms - (Date.now() - start)),
        goTo(then) { onArrive = then; setTimeout(() => { if (onArrive === then) { onArrive = null; then(); } }, ms); return true; },
        elsewhere() { onArrive = () => {}; },
    };
    return w;
}

test('far off: asked only a little before arriving, answered once there', async () => {
    const w = world(LEAD_MS + 500);
    let askedAt = null;
    const t0 = Date.now();
    const out = await walkAsk(w, (then) => w.goTo(then), async () => { askedAt = Date.now() - t0; return 'ok'; });
    assert.deepEqual(out, { r: 'ok', there: true });
    assert.ok(askedAt >= 400 && askedAt < LEAD_MS + 500, `asked at ${askedAt} ms`);
});

test('near: asked at once', async () => {
    const w = world(200);
    let asked = false;
    const p = walkAsk(w, (then) => w.goTo(then), async () => { asked = true; return 'ok'; });
    await tick(20);
    assert.ok(asked);
    assert.deepEqual(await p, { r: 'ok', there: true });
});

test('a walk given up before the asking asks nothing; after it, what came is shown all the same', async () => {
    const far = world(LEAD_MS + 1500);
    let asked = false;
    const p = walkAsk(far, (then) => far.goTo(then), async () => { asked = true; return 'ok'; });
    await tick(150);
    far.elsewhere();
    assert.equal(await p, null);
    assert.equal(asked, false);

    const near = world(400);
    const q = walkAsk(near, (then) => near.goTo(then), async () => 'ok');
    await tick(50);
    near.elsewhere();
    assert.deepEqual(await q, { r: 'ok', there: false });

    // no walk began (out of a fight's ring): nothing asked
    assert.equal(await walkAsk(near, () => false, async () => { throw new Error('asked'); }), null);
});

test('the server out of reach', async () => {
    const w = world(100);
    assert.deepEqual(await walkAsk(w, (then) => w.goTo(then), async () => { throw new Error('down'); }), { failed: true });
});
