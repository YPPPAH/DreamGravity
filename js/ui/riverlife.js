// The River's moving water, only for the eye (nothing of it is in the game's rules or on the server):
// streaks of current running down the river, and now and then a leaf (in winter a bit of ice) drifting
// with it. Where the current runs comes from js/data/river.js `flow` (written by tools/art/river.py): lanes
// down the water, a point every `step` pixels. Each player sees their own.
import { SCENES, SEASON } from './scenes.js';
import { h } from './dom.js';

const RIVER = SCENES.river;
const FLOW = RIVER?.flow;
const STREAKS = 70;
const DRIFTERS = 6;

export function createRiverLife({ world }) {
    const calm = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
    const top = -FLOW.step, bottom = RIVER.size[1] + FLOW.step;
    // (on the water: just over the ground, under everything standing in the world)
    const WATER = { under: 1 };
    let bits = [], raf = 0, last = 0, on = false;

    /** Where a lane is across at height y. */
    function xAt(lane, y) {
        const i = Math.max(0, Math.min(lane.length - 2, Math.floor((y - top) / FLOW.step)));
        const [a, b] = [lane[i], lane[i + 1]];
        return a[0] + (b[0] - a[0]) * Math.max(0, Math.min(1, (y - a[1]) / (b[1] - a[1])));
    }

    function make(kind, y) {
        const lane = FLOW.lanes[Math.floor(Math.random() * FLOW.lanes.length)];
        const el = kind === 'streak'
            ? h('span', { class: 'rl-streak', style: { '--l': 6 + Math.floor(Math.random() * 9) } })
            : h('span', { class: `rl-drift ${SEASON === 'winter' ? 'is-ice' : Math.random() < .5 ? 'is-leaf' : 'is-leaf2'}` });
        const off = world().pin([xAt(lane, y), y], el, WATER);
        // streaks run with the current; drifters a little slower, rocking side to side
        return { kind, lane, y, el, off, side: (Math.random() - .5) * 5, wob: Math.random() * 6.3, life: Math.random(),
            speed: kind === 'streak' ? 22 + Math.random() * 18 : 10 + Math.random() * 6 };
    }

    function step(b, dt, t) {
        b.y += b.speed * dt / 1000;
        if (b.y > bottom) {                                        // gone down out of sight: back in at the top, on another lane
            b.off();
            Object.assign(b, make(b.kind, top));
            return;
        }
        const sway = b.kind === 'streak' ? 0 : Math.sin(t / 700 + b.wob) * 1.5;
        b.el.style.setProperty('--x', Math.round(xAt(b.lane, b.y) + b.side + sway));
        b.el.style.setProperty('--y', Math.round(b.y));
        if (b.kind === 'streak') b.el.style.opacity = (.35 + .45 * Math.abs(Math.sin(t / 900 + b.wob))).toFixed(2);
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
        bits = [...Array.from({ length: STREAKS }, () => make('streak', top + Math.random() * (bottom - top))),
            ...Array.from({ length: DRIFTERS }, () => make('drift', top + Math.random() * (bottom - top)))];
        last = 0;
        raf = requestAnimationFrame(frame);
    }

    function stop() {
        if (!on) return;
        on = false;
        cancelAnimationFrame(raf);
        for (const b of bits) b.off();
        bits = [];
    }

    return {
        /** The player is at the River (true) or not: the water starts or stops moving. */
        setHere(here) { if (here) start(); else stop(); },
    };
}
