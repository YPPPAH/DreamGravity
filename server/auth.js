// Who is asking, from their sign-in token, checked here instead of asking the sign-in service on every move
// (a trip less). A Supabase token is signed with the project's private key (ES256); its public keys are
// published (/auth/v1/.well-known/jwks.json), fetched once and kept while the function runs.
//
// check(token) gives:
//   { user: { id, is_anonymous, email } }  the token is good: signed by the project, not run out, for a player
//   { bad: true }                          it is not (a wrong signature, run out, another project's)
//   null                                   it cannot be told here (another kind of token, a key not published,
//                                          the keys out of reach): ask the sign-in service, as before
// A token stays good until it runs out (an hour at most), even for an account deleted or banned meanwhile.
const b64url = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (s.length % 4)) % 4)), (c) => c.charCodeAt(0));
const json = (part) => JSON.parse(new TextDecoder().decode(b64url(part)));
const KEEP_MS = 60 * 60 * 1000;         // the public keys are fetched again after this long (and at once for a key not seen)
const SKEW_S = 30;                      // a clock a little off between here and the sign-in service

export function tokenChecker({ url, fetch = globalThis.fetch, subtle = globalThis.crypto.subtle, now = () => Date.now() }) {
    let keys = null;
    let keysAt = 0;
    let asked = null;                   // (one fetch at a time)
    async function fetchKeys() {
        const r = await fetch(`${url}/auth/v1/.well-known/jwks.json`);
        if (!r.ok) throw new Error(`keys: ${r.status}`);
        const out = new Map();
        for (const k of (await r.json()).keys || []) {
            if (k.kty !== 'EC' || k.crv !== 'P-256' || !k.kid) continue;
            const { kty, crv, x, y } = k;
            out.set(k.kid, await subtle.importKey('jwk', { kty, crv, x, y }, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']));
        }
        keys = out;
        keysAt = now();
    }
    async function keyFor(kid) {
        if (!keys || now() - keysAt > KEEP_MS || !keys.has(kid)) {
            asked ||= fetchKeys().finally(() => { asked = null; });
            await asked;
        }
        return keys.get(kid) || null;
    }
    return async function check(token) {
        const parts = typeof token === 'string' ? token.split('.') : [];
        if (parts.length !== 3) return { bad: true };
        let head, body;
        try { head = json(parts[0]); body = json(parts[1]); } catch { return { bad: true }; }
        if (head.alg !== 'ES256' || !head.kid) return null;                  // (an older kind of token: the service tells)
        let key;
        try { key = await keyFor(head.kid); } catch { return null; }
        if (!key) return null;
        let good;
        try { good = await subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, key, b64url(parts[2]), new TextEncoder().encode(`${parts[0]}.${parts[1]}`)); } catch { good = false; }
        if (!good) return { bad: true };
        const t = now() / 1000;
        const aud = Array.isArray(body.aud) ? body.aud : [body.aud];
        if (!(body.exp > t - SKEW_S) || body.iss !== `${url}/auth/v1` || !aud.includes('authenticated') || body.role !== 'authenticated' || typeof body.sub !== 'string' || !body.sub) return { bad: true };
        return { user: { id: body.sub, is_anonymous: body.is_anonymous === true, email: typeof body.email === 'string' && body.email ? body.email : null } };
    };
}
