// The page and the server on different versions of the game (js/ui/cloud.js, js/ui/store.js; server/play.js otherVersion):
// a server on another version plays none of the moves it is sent, so the page keeps them and sends them once the
// versions agree, from this page or from the page loaded again (they are kept with the browser's copy of the save).
// One from before that lock (it says no version) played them: those are not sent twice. Run against the real server
// code, a stand-in database, and the page's own line to it.
import test from 'node:test';
import assert from 'node:assert/strict';

// (the browser's storage, for the copy of the save: js/ui/platform.js)
const kept = new Map();
globalThis.localStorage = { getItem: (k) => kept.get(k) ?? null, setItem: (k, v) => kept.set(k, String(v)), removeItem: (k) => kept.delete(k) };

const { play } = await import('../server/play.js');
const { memoryDb } = await import('../server/memory-db.js');
const { VERSION } = await import('../js/data/version.js');

/** A server on version `ver` (null: one from before the lock, which says none and plays what it is sent). */
function server() {
    let value = { owners: [] };
    const db = memoryDb({ get: () => structuredClone(value), set: (v) => { value = structuredClone(v); } });
    let seeds = 1;
    const s = {
        ver: VERSION,
        async start() {},
        user: () => ({ id: 'ana', verified: true }),
        onChange() {},
        async play(ops, base = null, seat = null, ver = undefined) {
            const own = s.ver === null || s.ver === VERSION;
            const out = await play({ user: 'ana', verified: true, ops: JSON.parse(JSON.stringify(ops)), base, seat, db, now: Date.now(), seed: () => seeds++, ver: own ? ver : `not-${ver}` });
            if (out.status !== 200) throw new Error(out.body.error);
            const body = JSON.parse(JSON.stringify(out.body));
            if (s.ver === null) delete body.ver; else body.ver = s.ver;
            return body;
        },
        saved: async () => (await play({ user: 'ana', verified: true, ops: [], db, now: Date.now(), seed: () => 1 })).body.save,
    };
    return s;
}
globalThis.__dgTest = { cloud: null };
const { connectCloud } = await import('../js/ui/cloud.js');
const { createStore } = await import('../js/ui/store.js');
const { loadCache } = await import('../js/ui/platform.js');

async function opened(srv) {
    globalThis.__dgTest.cloud = srv;
    const backend = await connectCloud();
    const first = await backend.play([]);
    return { backend, store: createStore(first.save, backend) };
}

test('a move that reaches a server on another version is kept, and sent once the versions agree', async () => {
    const srv = server();
    const { store } = await opened(srv);
    const coins = store.save.coins;
    const bought = store.dispatch({ type: 'buyPack', pack: 'starter' });
    assert.equal(bought.error, undefined);
    srv.ver = '0.0.1';                             // (the server went back: this page is ahead)
    assert.equal(await store.sync(), false);
    assert.match(store.updating, /being updated/);
    assert.equal((await srv.saved()).packs.starter, 1, 'the server played nothing');
    assert.equal(store.save.packs.starter, 2, 'the page still shows the move');
    srv.ver = VERSION;
    assert.equal(await store.sync(), true);
    assert.equal(store.updating, '');
    const s = await srv.saved();
    assert.equal(s.packs.starter, 2, 'the move was sent once they agreed');
    assert.equal(s.coins, coins - bought.price);
    assert.equal(store.save.packs.starter, 2);
});

test('this page behind: the moves are kept with the copy of the save, and the page loaded again sends them', async () => {
    kept.clear();
    const srv = server();
    const { store, backend } = await opened(srv);
    store.dispatch({ type: 'buyPack', pack: 'starter' });
    srv.ver = '99.0.0';
    assert.equal(await store.sync(), false);
    assert.equal(store.stale, true);
    const copy = loadCache('ana');
    assert.equal(copy.queue.length, 1, 'the move waits with the copy');
    assert.equal(copy.queue[0].type, 'buyPack');
    // (the page loaded again, on the server's version: it starts from the copy, with the moves waiting)
    srv.ver = VERSION;
    const again = createStore(copy.save, backend, copy.queue);
    assert.equal(again.save.packs.starter, 2);
    assert.equal(await again.sync(), true);
    assert.equal((await srv.saved()).packs.starter, 2, 'sent by the page loaded again');
    assert.equal(loadCache('ana').queue.length, 0, 'and no longer waiting');
    // (sent a second time by a page that never got the answer: the server knows it is done)
    const twice = createStore(copy.save, backend, copy.queue);
    assert.equal(await twice.sync(), true);
    assert.equal((await srv.saved()).packs.starter, 2);
});

test('a server from before the lock played what it was sent: it is not sent twice', async () => {
    const srv = server();
    const { store } = await opened(srv);
    store.dispatch({ type: 'buyPack', pack: 'starter' });
    srv.ver = null;
    assert.equal(await store.sync(), false);
    assert.match(store.updating, /being updated/);
    assert.equal((await srv.saved()).packs.starter, 2, 'it played the move');
    srv.ver = VERSION;
    assert.equal(await store.sync(), true);
    assert.equal((await srv.saved()).packs.starter, 2, 'and was not sent it again');
});
