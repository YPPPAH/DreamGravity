// The River's moving water, only for the eye (nothing of it is in the game's rules or on the server):
// little crests of light on the surface, carried down by the current (faster in the middle, slower by the
// banks), each showing for a moment and gone; slow rings of them turning in the calm pool; white water
// breaking below each stepping stone and at the waterwheel's foot; now and then a leaf (in winter a bit of
// ice) drifting by. Where the current runs comes from js/data/river.js `flow` (tools/art/river.py). Each
// player sees their own. Everything moves in whole art pixels.
import { SCENES, SEASON } from './scenes.js';
import { h } from './dom.js';

const RIVER = SCENES.river;
const FLOW = RIVER?.flow;
const CRESTS = 110;
const SWIRL = 12;
const DRIFTERS = 5;
const FORD = FLOW ? FLOW.stones.reduce((a, s) => a + s[1], 0) / FLOW.stones.length : 0;      // the stones' row

export function createRiverLife({ world }) {
    const calm = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
    const top = -FLOW.step, bottom = RIVER.size[1] + FLOW.step;
    const MID = (FLOW.lanes.length - 1) / 2;
    // (on the water: just over the ground, under everything standing in the world)
    const WATER = { under: 1 };
    let bits = [], fixed = [], raf = 0, last = 0, on = false;
    const rnd = (a, b) => a + Math.random() * (b - a);

    /** Where a lane is across at height y. */
    function xAt(lane, y) {
        const i = Math.max(0, Math.min(lane.length - 2, Math.floor((y - top) / FLOW.step)));
        const [a, b] = [lane[i], lane[i + 1]];
        return a[0] + (b[0] - a[0]) * Math.max(0, Math.min(1, (y - a[1]) / (b[1] - a[1])));
    }
    const place = (el, x, y) => { el.style.setProperty('--x', Math.round(x)); el.style.setProperty('--y', Math.round(y)); };

    /** A crest on a lane: it shows, rides the current a little way, and fades. */
    function crest(b = null) {
        const li = Math.floor(Math.random() * FLOW.lanes.length);
        const fast = 1 - .5 * Math.abs(li - MID) / MID;                    // the middle runs fastest
        const el = b?.el || h('span', { class: 'rl-crest' });
        el.style.setProperty('--w', String(2 + Math.floor(Math.random() * 4)));
        if (!b) b = { el, off: world().pin([0, 0], el, WATER) };
        return Object.assign(b, { kind: 'crest', lane: FLOW.lanes[li], y: rnd(top, bottom), side: rnd(-4, 4), speed: rnd(26, 40) * fast, age: 0, life: rnd(1400, 3200) });
    }
    /** One of the pool's slow ring: round its middle, a little way out. */
    function swirl(i) {
        const el = h('span', { class: 'rl-crest' });
        el.style.setProperty('--w', String(2 + (i % 3)));
        return { kind: 'swirl', el, off: world().pin([0, 0], el, WATER), a: i / SWIRL * Math.PI * 2, r: rnd(.25, .75), spin: rnd(.12, .22), age: rnd(0, 3000), life: rnd(2500, 4500) };
    }
    function drifter() {
        const el = h('span', { class: `rl-drift ${SEASON === 'winter' ? 'is-ice' : Math.random() < .5 ? 'is-leaf' : 'is-leaf2'}` });
        return { kind: 'drift', el, off: world().pin([0, 0], el, WATER), lane: FLOW.lanes[1 + Math.floor(Math.random() * (FLOW.lanes.length - 2))], y: rnd(top, bottom), side: rnd(-3, 3), speed: rnd(12, 18), wob: rnd(0, 6.3) };
    }

    function step(b, dt, t) {
        if (b.kind === 'crest') {
            b.age += dt;
            b.y += b.speed * dt / 1000;
            if (b.age > b.life || b.y > bottom) { crest(b); return; }
            place(b.el, xAt(b.lane, b.y) + b.side, b.y);
            const onStones = Math.abs(b.y - FORD) < 7;                     // (not over the stepping stones)
            b.el.style.opacity = onStones ? '0' : (Math.sin(Math.PI * b.age / b.life) * .9).toFixed(2);
        } else if (b.kind === 'swirl') {
            const [cx, cy, rx, ry] = FLOW.pool;
            b.a += b.spin * dt / 1000;
            b.age += dt;
            place(b.el, cx + Math.cos(b.a) * rx * b.r, cy + Math.sin(b.a) * ry * b.r);
            b.el.style.opacity = (Math.abs(Math.sin(Math.PI * b.age / b.life)) * .75).toFixed(2);
        } else {
            b.y += b.speed * dt / 1000;
            if (Math.abs(b.y - FORD) < 7) b.y = FORD + 7;                  // (it slips past the stones)
            if (b.y > bottom) { b.y = top; b.lane = FLOW.lanes[1 + Math.floor(Math.random() * (FLOW.lanes.length - 2))]; }
            place(b.el, xAt(b.lane, b.y) + b.side + Math.sin(t / 700 + b.wob) * 1.5, b.y);
        }
    }

    function frame(t) {
        const dt = Math.min(100, t - (last || t));
        last = t;
        for (const b of bits) step(b, dt, t);
        raf = requestAnimationFrame(frame);
    }

    function start() {
        if (on || calm || !FLOW) return;
        on = true;
        bits = [...Array.from({ length: CRESTS }, () => crest()), ...Array.from({ length: SWIRL }, (_, i) => swirl(i)), ...Array.from({ length: DRIFTERS }, drifter)];
        for (const b of bits) if (b.kind === 'crest') b.age = Math.random() * b.life;          // (not all coming up at once)
        // white water breaking below each stone and at the wheel's foot: a few pixels that flicker (css)
        fixed = [...FLOW.stones.map(([x, y]) => [x + 1, y + 6]), FLOW.wheel].map(([x, y], i) =>
            world().pin([x, y], h('span', { class: `rl-foam ${i === FLOW.stones.length ? 'is-wide' : ''}`.trim(), style: { animationDelay: `${-i * 170}ms` } }), WATER));
        last = 0;
        raf = requestAnimationFrame(frame);
    }

    function stop() {
        if (!on) return;
        on = false;
        cancelAnimationFrame(raf);
        for (const b of bits) b.off();
        for (const off of fixed) off();
        bits = [];
        fixed = [];
    }

    return {
        /** The player is at the River (true) or not: the water starts or stops moving. */
        setHere(here) { if (here) start(); else stop(); },
    };
}
