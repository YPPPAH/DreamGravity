// Seeded random numbers. Everything random in the game comes from here, so the same seed always
// replays the same way. Nothing in js/game or js/data may call Math.random.

/** Turns any list of parts (strings, numbers) into a 32-bit seed. */
export function hashSeed(...parts) {
    const s = parts.join('|');
    let h = 0x811c9dc5;
    for (let i = 0; i < s.length; i++) {
        h ^= s.charCodeAt(i);
        h = Math.imul(h, 0x01000193);
    }
    h ^= h >>> 16; h = Math.imul(h, 0x85ebca6b);
    h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35);
    h ^= h >>> 16;
    return h >>> 0;
}

/** One step of mulberry32. Pure: returns the next state and a number in [0, 1). */
export function step(a) {
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return { a: a >>> 0, value: ((t ^ (t >>> 14)) >>> 0) / 4294967296 };
}

/** A small generator object for code that draws many numbers in a row. */
export function makeRng(seed) {
    let a = seed >>> 0;
    const next = () => { const r = step(a); a = r.a; return r.value; };
    return {
        next,
        int: (n) => Math.floor(next() * n),
        pick: (list) => list[Math.floor(next() * list.length)],
        /** Average of two rolls: middle values are common, extremes are rare. */
        triangular: () => (next() + next()) / 2,
        /** Picks an index by weight. */
        weighted(weights) {
            const total = weights.reduce((x, y) => x + y, 0);
            let r = next() * total;
            for (let i = 0; i < weights.length; i++) { r -= weights[i]; if (r < 0) return i; }
            return weights.length - 1;
        },
        shuffle(list) {
            const out = list.slice();
            for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(next() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; }
            return out;
        },
    };
}
