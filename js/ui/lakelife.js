// The Lake's life, only for the eye (nothing of it is in the game's rules or on the server): fish seen
// through the water, swimming about and now and then rising to the top in a ring, and a frog hopping from lily pad to lily pad. Where they may be comes from js/data/lake.js `life` (written
// by tools/art/lake.py): `swim`, the middles of squares of deep water clear of the pier and the boat, and
// `pads`, the big lily pads. Each player sees their own fish and frog.
import { SCENES, sceneArt } from './scenes.js';
import { h } from './dom.js';
import { every } from './clock.js';

const LAKE = SCENES.lake;
const LIFE = LAKE.life;
const FISH = 6;
const HOP_MS = 520;

export function createLakeLife({ world }) {
    const calm = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
    const cell = LIFE.cell;
    const water = new Set(LIFE.swim.map(([x, y]) => `${x - cell / 2},${y - cell / 2}`));
    const wet = (x, y) => water.has(`${Math.floor(x / cell) * cell},${Math.floor(y / cell) * cell}`);
    // a straight swim stays in the water all the way (so no fish crosses the pier, the boat or the bank)
    const clear = (a, b) => {
        const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 3);
        for (let i = 1; i <= n; i++) if (!wet(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n)) return false;
        return true;
    };
    const any = (list) => list[Math.floor(Math.random() * list.length)];
    let fish = [], frog = null, timer = null, last = 0, on = false, removers = [];

    // (on the water: just over the ground, under everything standing in the world and under the page's own
    // things over it, the fishing buttons, the needle and the catch)
    const WATER = { under: 1 };
    function pinned(at, el) {
        const off = world().pin(at, el, WATER);
        removers.push(off);
        return el;
    }

    /** A ring spreading on the water at (x, y), gone after it spread. */
    function ring([x, y], cls = '') {
        const off = world().pin([x, y], h('span', { class: `ll-ring ${cls}`.trim() }), WATER);
        setTimeout(off, 1400);
    }

    function newFish() {
        const at = any(LIFE.swim).slice();
        const img = h('img', { class: 'll-fish-img', src: sceneArt(LAKE, 'fishshade'), alt: '', draggable: false });
        const el = pinned(at, h('span', { class: 'll-fish' }, img));
        return { at, to: at, el, img, speed: 5 + Math.random() * 7, rest: Math.random() * 3000, dir: 1, size: .75 + Math.random() * .5 };
    }

    /** A new place to swim to: in the water, a little way off, reached without leaving the water. */
    function aim(f) {
        for (let tries = 0; tries < 12; tries++) {
            const to = any(LIFE.swim);
            const d = Math.hypot(to[0] - f.at[0], to[1] - f.at[1]);
            const flat = Math.abs(to[1] - f.at[1]) <= Math.abs(to[0] - f.at[0]) * .6;     // (fish mostly swim across, not up and down)
            if (d > 14 && d < 90 && flat && clear(f.at, to)) { f.to = [to[0] + Math.random() * 6 - 3, to[1] + Math.random() * 6 - 3]; return; }
        }
        f.rest = 600;
    }

    function moveFish(f, dt) {
        if (f.rest > 0) { f.rest -= dt; return; }
        const dx = f.to[0] - f.at[0], dy = f.to[1] - f.at[1];
        const d = Math.hypot(dx, dy);
        if (d < .6) {
            f.rest = 800 + Math.random() * 3500;
            if (Math.random() < .25) ring(f.at);                    // (up to the top for a moment)
            aim(f);
            return;
        }
        const step = Math.min(d, f.speed * dt / 1000);
        f.at = [f.at[0] + dx / d * step, f.at[1] + dy / d * step];
        f.dir = dx >= 0 ? 1 : -1;
        f.el.style.setProperty('--x', f.at[0].toFixed(1));
        f.el.style.setProperty('--y', f.at[1].toFixed(1));
        // (head first: turned to the way it swims, then mirrored when that is to the left)
        f.img.style.transform = `scale(${f.dir * f.size}, ${f.size}) rotate(${Math.atan2(dy, Math.abs(dx)) * 180 / Math.PI}deg)`;
    }

    // ------------------------------------------------------------ the frog
    const sit = ([x, y]) => [x, y - 3];                 // (where it is pinned, its middle, for its feet to be on the pad)
    function newFrog() {
        const at = sit(any(LIFE.pads));
        const img = h('img', { class: 'll-frog-img', src: sceneArt(LAKE, 'frog'), alt: '', draggable: false });
        const el = pinned(at, h('span', { class: 'll-frog' }, img));
        return { at, el, img, wait: 2000 + Math.random() * 3000, hop: null, dir: 1 };
    }

    function moveFrog(fr, dt, t) {
        if (fr.hop) {
            const k = Math.min(1, (t - fr.hop.start) / HOP_MS);
            const x = fr.hop.from[0] + (fr.hop.to[0] - fr.hop.from[0]) * k;
            const y = fr.hop.from[1] + (fr.hop.to[1] - fr.hop.from[1]) * k - Math.sin(k * Math.PI) * fr.hop.high;
            fr.el.style.setProperty('--x', x.toFixed(1));
            fr.el.style.setProperty('--y', y.toFixed(1));
            if (k >= 1) {
                fr.at = fr.hop.to;
                fr.hop = null;
                fr.img.src = sceneArt(LAKE, 'frog');
                ring([fr.at[0], fr.at[1] + 3], 'll-ring--small');
                fr.wait = 1800 + Math.random() * 5000;
            }
            return;
        }
        fr.wait -= dt;
        if (fr.wait > 0) return;
        // the next pad: one near enough to hop to (or, once in a while, the far side of the cluster)
        const near = LIFE.pads.map(sit).filter((p) => { const d = Math.hypot(p[0] - fr.at[0], p[1] - fr.at[1]); return d > 4 && d < 46; });
        const to = near.length ? any(near) : fr.at;
        fr.dir = to[0] >= fr.at[0] ? 1 : -1;
        fr.img.style.transform = `scaleX(${fr.dir})`;
        fr.img.src = sceneArt(LAKE, 'frog-jump');
        fr.hop = { from: fr.at, to, start: t, high: 6 + Math.hypot(to[0] - fr.at[0], to[1] - fr.at[1]) * .15 };
    }

    // (on the shared beat, js/ui/clock.js, not every frame the screen could show: each frame drawn has the graphics card lay
    // the whole world again)
    function frame(t) {
        if (document.hidden) { last = 0; return; }
        const dt = Math.min(150, t - (last || t));
        last = t;
        for (const f of fish) moveFish(f, dt);
        if (frog) moveFrog(frog, dt, t);
    }

    function start() {
        if (on || calm || !LIFE) return;
        on = true;
        fish = Array.from({ length: FISH }, newFish);
        fish.forEach(aim);
        frog = newFrog();
        last = 0;
        frame(performance.now());
        timer = every(frame);
    }

    function stop() {
        if (!on) return;
        on = false;
        timer?.(); timer = null;
        for (const off of removers) off();
        removers = [];
        fish = [];
        frog = null;
    }

    return {
        /** The player is at the Lake (true) or not: the life starts or stops. */
        setHere(here) { if (here) start(); else stop(); },
    };
}
