// The River's moving water, only for the eye (nothing of it is in the game's rules or on the server):
// little crests of light on the surface, carried down by the current (faster in the middle, slower by the
// banks), each showing for a moment and gone; slow rings of them turning in the calm pool; white water
// breaking below each stepping stone and at the waterwheel's foot; now and then a leaf (in winter a bit of
// ice) drifting by. And life on it: a mallard with three ducklings paddling round a stretch below the stones,
// and now and then a few birds flying over the whole map, their shadows on the ground under them. Where the current runs comes from js/data/river.js `flow` (tools/art/river.py). Each
// player sees their own. Everything moves in whole art pixels.
import { SCENES, SEASON } from './scenes.js';
import { h } from './dom.js';
import { every } from './clock.js';

const RIVER = SCENES.river;
const FLOW = RIVER?.flow;
const CRESTS = 110;
const SWIRL = 12;
const DRIFTERS = 5;
const DUCKS = 3;                                  // ducklings behind the mother
const FORD = FLOW ? FLOW.stones.reduce((a, s) => a + s[1], 0) / FLOW.stones.length : 0;      // the stones' row
// (on the shared beat, js/ui/clock.js, not every frame the screen could show: each frame drawn has the graphics card lay the
// whole world again. The crests, swirls and drifters are drawn on one canvas, not each a thing of the page:
// 130 things moved 60 times a second had the browser lay out and paint them, a quarter of its time)
const LOOKS = {                                   // [colour, its shadow, the shadow's offset in art pixels]
    crest: ['#d6f1fb', 'rgba(31, 95, 149, .55)', [1, 1]],
    'is-leaf': ['#c98a2a', '#8a5a2a', [1, 0]],
    'is-leaf2': ['#6fb04e', '#3f8540', [1, 0]],
    'is-ice': ['#e4f6ff', '#86bfdc', [0, 1]],
};

export function createRiverLife({ world }) {
    const calm = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
    const top = -FLOW.step, bottom = RIVER.size[1] + FLOW.step;
    const MID = (FLOW.lanes.length - 1) / 2;
    // (on the water: just over the ground, under everything standing in the world)
    const WATER = { under: 1 };
    let bits = [], fixed = [], timer = null, last = 0, on = false, flockAt = 0;
    let water = null, pen = null, offWater = null;                 // the canvas the water's bits are drawn on, over the water only
    const [wx0, wx1] = (() => { const xs = FLOW.lanes.flat().map((p) => p[0]); return [Math.max(0, Math.floor(Math.min(...xs)) - 12), Math.min(RIVER.size[0], Math.ceil(Math.max(...xs)) + 12)]; })();
    const rnd = (a, b) => a + Math.random() * (b - a);

    /** Where a lane is across at height y. */
    function xAt(lane, y) {
        const i = Math.max(0, Math.min(lane.length - 2, Math.floor((y - top) / FLOW.step)));
        const [a, b] = [lane[i], lane[i + 1]];
        return a[0] + (b[0] - a[0]) * Math.max(0, Math.min(1, (y - a[1]) / (b[1] - a[1])));
    }
    const place = (el, x, y) => { el.style.setProperty('--x', Math.round(x)); el.style.setProperty('--y', Math.round(y)); };

    // (a bit of the water: where it is now, in art pixels, and how it looks; drawn on the canvas by paint())
    /** A crest on a lane: it shows, rides the current a little way, and fades. */
    function crest(b = null) {
        const li = Math.floor(Math.random() * FLOW.lanes.length);
        const fast = 1 - .5 * Math.abs(li - MID) / MID;                    // the middle runs fastest
        return Object.assign(b || {}, { kind: 'crest', look: 'crest', w: 2 + Math.floor(Math.random() * 4), h: 1, x: 0, alpha: 0,
            lane: FLOW.lanes[li], y: rnd(top, bottom), side: rnd(-4, 4), speed: rnd(26, 40) * fast, age: 0, life: rnd(1400, 3200) });
    }
    /** One of the pool's slow ring: round its middle, a little way out. */
    function swirl(i) {
        return { kind: 'swirl', look: 'crest', w: 2 + (i % 3), h: 1, x: 0, y: 0, alpha: 0, a: i / SWIRL * Math.PI * 2, r: rnd(.25, .75), spin: rnd(.12, .22), age: rnd(0, 3000), life: rnd(2500, 4500) };
    }
    function drifter() {
        return { kind: 'drift', look: SEASON === 'winter' ? 'is-ice' : Math.random() < .5 ? 'is-leaf' : 'is-leaf2', w: 3, h: 2, x: 0, alpha: 1,
            lane: FLOW.lanes[1 + Math.floor(Math.random() * (FLOW.lanes.length - 2))], y: rnd(top, bottom), side: rnd(-3, 3), speed: rnd(12, 18), wob: rnd(0, 6.3) };
    }
    /** The water's bits, as they are now, on the canvas (each centred where it is, in whole art pixels). */
    function paint() {
        pen.clearRect(0, 0, water.width, water.height);
        for (const b of bits) {
            if (!b.look || !(b.alpha > 0)) continue;
            const [fill, shade, [sx, sy]] = LOOKS[b.look];
            const x = Math.round(b.x - b.w / 2) - wx0, y = Math.round(b.y - b.h / 2);
            pen.globalAlpha = b.alpha;
            pen.fillStyle = shade; pen.fillRect(x + sx, y + sy, b.w, b.h);
            pen.fillStyle = fill; pen.fillRect(x, y, b.w, b.h);
        }
        pen.globalAlpha = 1;
    }

    /** A picture that is a strip of frames, each w x h, run at `ms` a frame. */
    function anim(name, frames, w, h_, ms) {
        const img = h('img', { src: `assets/river/${name}.png`, alt: '', draggable: 'false' });
        img.style.width = `${frames * 100}%`;
        img.style.animation = `strip-run ${frames * ms}ms steps(${frames}) infinite`;
        return h('span', { class: 'strip rv-strip', style: { '--w': w, '--h': h_ } }, img);
    }
    // the ducks' round: down the east side of a stretch below the stones, across, up the west side, across
    const loop = () => {
        const y0 = FORD + 30, y1 = FLOW.pool[1] - FLOW.pool[3] - 14, L = FLOW.lanes;
        const pts = [];
        for (let y = y0; y <= y1; y += 4) pts.push([xAt(L[3], y), y]);
        for (let y = y1; y >= y0; y -= 4) pts.push([xAt(L[1], y), y]);
        return pts;
    };
    function ducks() {
        const path = loop();
        const mk = (name, frames, w, h_) => { const el = h('span', { class: 'rl-duck' }, anim(name, frames, w, h_, 420)); return { el, off: world().pin([0, 0], el, { under: 2 }) }; };
        const mum = mk('duck', 2, 10, 8);
        const kids = Array.from({ length: DUCKS }, () => mk('duckling', 2, 6, 6));
        const i = Math.floor(Math.random() * path.length);
        const trail = [];                                                // (a way behind her already: the ducklings in a line from the start)
        for (let k = 0; k < 40; k++) { const p = path[(i - k / 4 + path.length * 10) % path.length | 0]; trail.push([...p]); }
        return { kind: 'ducks', path, i, f: 0, trail, mum, kids, speed: 6 };
    }
    function flock() {
        const n = 3 + Math.floor(Math.random() * 3), dir = Math.random() < .5 ? 1 : -1;
        const birds = Array.from({ length: n }, (_, k) => {
            const el = h('span', { class: 'rl-bird' }, anim('bird', 2, 7, 4, 140 + k * 13));
            const sh = h('span', { class: 'rl-shadow' });
            return { el, sh, off: world().pin([0, 0], el), offS: world().pin([0, 0], sh, { under: 2 }), dx: -Math.ceil(k / 2) * 7 * dir, dy: (k % 2 ? -1 : 1) * Math.ceil(k / 2) * 5 };
        });
        if (dir < 0) for (const b of birds) b.el.classList.add('is-flip');
        return { kind: 'flock', dir, x: dir > 0 ? -30 : RIVER.size[0] + 30, y: rnd(80, RIVER.size[1] - 80), speed: rnd(40, 55), birds };
    }

    function step(b, dt, t) {
        if (b.kind === 'ducks') {
            // the mother along the round; each duckling where she was a little before it
            b.f += b.speed * dt / 1000 / 4;
            while (b.f >= 1) { b.f -= 1; b.i = (b.i + 1) % b.path.length; }
            const p = b.path[b.i], q = b.path[(b.i + 1) % b.path.length];
            const at = [p[0] + (q[0] - p[0]) * b.f, p[1] + (q[1] - p[1]) * b.f];
            b.trail.unshift(at);
            b.trail.length = Math.min(b.trail.length, 1500);
            const face = (u, v) => (Math.abs(v[0] - u[0]) > .05 ? v[0] < u[0] : null);
            const put = (d, xy, prev) => { place(d.el, xy[0], xy[1]); const f = prev && face(prev, xy); if (f != null) d.el.classList.toggle('is-flip', f); };
            put(b.mum, at, b.trail[1]);
            // (each duckling 7 art pixels behind the one before it, along the way she came)
            let j = 0, gone = 0;
            b.kids.forEach((k, i) => {
                while (j < b.trail.length - 2 && gone < (i + 1) * 7) { gone += Math.hypot(b.trail[j + 1][0] - b.trail[j][0], b.trail[j + 1][1] - b.trail[j][1]); j++; }
                put(k, b.trail[j], b.trail[j + 1]);
            });
            return;
        }
        if (b.kind === 'flock') {
            b.x += b.dir * b.speed * dt / 1000;
            for (const k of b.birds) {
                place(k.el, b.x + k.dx, b.y + k.dy);
                place(k.sh, b.x + k.dx + 8, b.y + k.dy + 44);                // (the sun high: the shadow a way below)
            }
            if (b.x < -60 || b.x > RIVER.size[0] + 60) { for (const k of b.birds) { k.off(); k.offS(); } b.gone = true; }
            return;
        }
        if (b.kind === 'crest') {
            b.age += dt;
            b.y += b.speed * dt / 1000;
            if (b.age > b.life || b.y > bottom) { crest(b); return; }
            b.x = xAt(b.lane, b.y) + b.side;
            const onStones = Math.abs(b.y - FORD) < 7;                     // (not over the stepping stones)
            b.alpha = onStones ? 0 : Math.sin(Math.PI * b.age / b.life) * .9;
        } else if (b.kind === 'swirl') {
            const [cx, cy, rx, ry] = FLOW.pool;
            b.a += b.spin * dt / 1000;
            b.age += dt;
            b.x = cx + Math.cos(b.a) * rx * b.r;
            b.y = cy + Math.sin(b.a) * ry * b.r;
            b.alpha = Math.abs(Math.sin(Math.PI * b.age / b.life)) * .75;
        } else {
            b.y += b.speed * dt / 1000;
            if (Math.abs(b.y - FORD) < 7) b.y = FORD + 7;                  // (it slips past the stones)
            if (b.y > bottom) { b.y = top; b.lane = FLOW.lanes[1 + Math.floor(Math.random() * (FLOW.lanes.length - 2))]; }
            b.x = xAt(b.lane, b.y) + b.side + Math.sin(t / 700 + b.wob) * 1.5;
        }
    }

    function frame(t) {
        if (document.hidden) { last = 0; return; }
        const dt = Math.min(150, t - (last || t));
        last = t;
        for (const b of bits) step(b, dt, t);
        if (bits.some((b) => b.gone)) bits = bits.filter((b) => !b.gone);
        if (t >= flockAt) { bits.push(flock()); flockAt = t + rnd(15000, 35000); }
        paint();
    }

    function start() {
        if (on || calm || !FLOW) return;
        on = true;
        flockAt = performance.now() + rnd(4000, 12000);
        water = h('canvas', { class: 'rl-water', width: wx1 - wx0, height: RIVER.size[1], 'aria-hidden': 'true',
            style: { '--w': wx1 - wx0, '--h': RIVER.size[1] } });
        pen = water.getContext('2d');
        offWater = world().pin([wx0, 0], water, WATER);
        bits = [ducks(), ...Array.from({ length: CRESTS }, () => crest()), ...Array.from({ length: SWIRL }, (_, i) => swirl(i)), ...Array.from({ length: DRIFTERS }, drifter)];
        for (const b of bits) if (b.kind === 'crest') b.age = Math.random() * b.life;          // (not all coming up at once)
        // white water breaking below each stone and at the wheel's foot: a few pixels that flicker (css)
        fixed = [...FLOW.stones.map(([x, y]) => [x + 1, y + 6]), FLOW.wheel].map(([x, y], i) =>
            world().pin([x, y], h('span', { class: `rl-foam ${i === FLOW.stones.length ? 'is-wide' : ''}`.trim(), style: { animationDelay: `${-i * 170}ms` } }), WATER));
        last = 0;
        frame(performance.now());
        timer = every(frame);
    }

    function stop() {
        if (!on) return;
        on = false;
        timer?.(); timer = null;
        for (const b of bits) {
            if (b.kind === 'ducks') { b.mum.off(); for (const k of b.kids) k.off(); } else if (b.kind === 'flock') { for (const k of b.birds) { k.off(); k.offS(); } }
        }
        offWater?.();
        water = pen = offWater = null;
        for (const off of fixed) off();
        bits = [];
        fixed = [];
    }

    return {
        /** The player is at the River (true) or not: the water starts or stops moving. */
        setHere(here) { if (here) start(); else stop(); },
    };
}
