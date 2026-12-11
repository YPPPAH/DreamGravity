// The sign-in token checked in the function (server/auth.js), with real ES256 signatures.
import test from 'node:test';
import assert from 'node:assert/strict';
import { webcrypto } from 'node:crypto';
import { tokenChecker } from '../server/auth.js';

const subtle = webcrypto.subtle;
const URL = 'https://example.supabase.co';
const NOW = 1_800_000_000_000;
const b64 = (bytes) => Buffer.from(bytes).toString('base64url');
const part = (o) => b64(new TextEncoder().encode(JSON.stringify(o)));

async function project(kid = 'k1') {
    const pair = await subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
    const pub = { ...(await subtle.exportKey('jwk', pair.publicKey)), kid, alg: 'ES256', use: 'sig' };
    const sign = async (claims, head = { alg: 'ES256', kid, typ: 'JWT' }) => {
        const body = `${part(head)}.${part(claims)}`;
        const sig = await subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, pair.privateKey, new TextEncoder().encode(body));
        return `${body}.${b64(new Uint8Array(sig))}`;
    };
    return { pub, sign };
}
const claims = (over = {}) => ({ iss: `${URL}/auth/v1`, sub: 'u-1', aud: 'authenticated', role: 'authenticated', exp: NOW / 1000 + 600, is_anonymous: false, email: 'a@b.c', ...over });
function keysAt(list) {
    const asked = { n: 0 };
    const fetch = async (url) => { asked.n++; assert.equal(url, `${URL}/auth/v1/.well-known/jwks.json`); return { ok: true, json: async () => ({ keys: list() }) }; };
    return { fetch, asked };
}

test('a good token tells who it is, the public keys fetched once', async () => {
    const p = await project();
    const { fetch, asked } = keysAt(() => [p.pub]);
    const check = tokenChecker({ url: URL, fetch, subtle, now: () => NOW });
    assert.deepEqual(await check(await p.sign(claims())), { user: { id: 'u-1', is_anonymous: false, email: 'a@b.c' } });
    assert.deepEqual(await check(await p.sign(claims({ sub: 'u-2', is_anonymous: true, email: '' }))), { user: { id: 'u-2', is_anonymous: true, email: null } });
    assert.equal(asked.n, 1, 'the keys are kept');
});

test('a token that is not good is refused', async () => {
    const p = await project();
    const other = await project();                  // (signed by another key with the same name)
    const { fetch } = keysAt(() => [p.pub]);
    const check = tokenChecker({ url: URL, fetch, subtle, now: () => NOW });
    for (const [why, token] of [
        ['run out', await p.sign(claims({ exp: NOW / 1000 - 120 }))],
        ['another project', await p.sign(claims({ iss: 'https://other.supabase.co/auth/v1' }))],
        ['not a player', await p.sign(claims({ role: 'anon' }))],
        ['no one', await p.sign(claims({ sub: '' }))],
        ['wrong signature', await other.sign(claims())],
        ['changed after signing', (await p.sign(claims())).replace(/\.[^.]+\./, `.${part(claims({ sub: 'u-9' }))}.`)],
        ['not a token', 'nonsense'],
    ]) assert.deepEqual(await check(token), { bad: true }, why);
});

test('what cannot be told here is left to the sign-in service', async () => {
    const p = await project('k1');
    let list = [p.pub];
    const { fetch, asked } = keysAt(() => list);
    const check = tokenChecker({ url: URL, fetch, subtle, now: () => NOW });
    // an older kind of token (a shared secret)
    assert.equal(await check(await p.sign(claims(), { alg: 'HS256', typ: 'JWT' })), null);
    // a key not published (yet): asked for again at once, then left to the service
    const next = await project('k2');
    assert.equal(await check(await next.sign(claims())), null);
    // once published, it is used
    list = [p.pub, next.pub];
    assert.ok((await check(await next.sign(claims()))).user);
    assert.ok(asked.n >= 2);
    // the keys out of reach
    const down = tokenChecker({ url: URL, fetch: async () => ({ ok: false, status: 503 }), subtle, now: () => NOW });
    assert.equal(await down(await p.sign(claims())), null);
});
