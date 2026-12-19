// One clock for everything that moves on its own: the snow, the River's water, the Lake's fish, the otters,
// the beavers, the standing actors and the CSS animations (strips, foam, flames, sparkles, the Lake's rings...).
//
// Each frame the browser draws has the graphics card lay every layer of the world again. Ten things ticking
// twenty times a second each, but not together, draw far more than twenty frames a second between them: so
// they all wait for this one beat and change at the same moment, one frame for all of them, TICK_MS apart.

export const TICK_MS = 50;
// a CSS animation shorter than this runs by itself (a casino reel's blur: at 20 a second it would jump about
// rather than spin)
const SHORTEST_MS = 400;

const jobs = new Set();
const anims = new Map();            // a CSS animation taken over -> { from: the time its currentTime was 0, ... }
let timer = 0;

function later(t = performance.now()) {
    if (timer || !(jobs.size || anims.size)) return;
    timer = setTimeout(beat, Math.max(1, (Math.floor(t / TICK_MS) + 1) * TICK_MS - performance.now()));
}

function beat() {
    timer = 0;
    // (on the beat: a timer let off a little early counts as on time, not as the beat before)
    const t = Math.round(performance.now() / TICK_MS) * TICK_MS;
    if (!document.hidden) for (const [a, m] of anims) move(a, m, t);
    for (const fn of jobs) fn(t);
    later(t);
}

/** `fn(t)` each beat (t: performance.now(), on the beat) until the function given back is called. */
export function every(fn) {
    jobs.add(fn);
    later();
    return () => { jobs.delete(fn); };
}

// ---- the CSS animations: each held still, and set to where it would be now on the beats its picture changes

/** Where in one round (0..1, rising) the picture changes; null: all the time (a smooth one). */
function changes(a) {
    if (a.effect.getComputedTiming().direction !== 'normal') return null;
    const ks = a.effect.getKeyframes(), at = [0];
    const look = (k) => JSON.stringify(Object.entries(k).filter(([p]) => !['offset', 'computedOffset', 'easing', 'composite'].includes(p)));
    for (let i = 0; i + 1 < ks.length; i++) {
        const o0 = ks[i].computedOffset, o1 = ks[i + 1].computedOffset;
        const n = +(/^steps\((\d+)/.exec(ks[i].easing)?.[1] || 0);
        if (n) for (let j = 0; j <= n; j++) at.push(o0 + j * (o1 - o0) / n);
        else if (o1 > o0 && look(ks[i]) !== look(ks[i + 1])) return null;
        else at.push(o0, o1);
    }
    return [...new Set(at)].sort((x, y) => x - y);
}

function move(a, m, t) {
    const ct = t - m.from;
    if (m.end !== Infinity && ct >= m.end) {
        // done: finished now (so animationend goes off, and a fill: forwards holds its last look)
        anims.delete(a);
        if (a.playState !== 'idle') a.finish();
        return;
    }
    let step = ct;
    if (m.at) {
        const q = (ct - m.delay) / m.round, n = Math.floor(q), f = q - n;
        let i = 0;
        while (i < m.at.length && m.at[i] <= f) i++;
        step = n * m.at.length + i;
    }
    if (step === m.step) return;
    m.step = step;
    if (a.playState === 'idle' || !a.effect?.target?.isConnected) { anims.delete(a); return; }
    a.currentTime = ct;
}

/** Inside the world everything is pixel art and goes with the beat; elsewhere only what loops (the menus' ones
 *  that play once, a notice sliding in, stay smooth). */
function take(a) {
    if (anims.has(a) || typeof CSSAnimation === 'undefined' || !(a instanceof CSSAnimation) || a.playState !== 'running') return;
    const c = a.effect.getComputedTiming();
    if (!(c.duration >= SHORTEST_MS) || a.playbackRate !== 1) return;
    if (c.iterations !== Infinity && !a.effect.target?.closest?.('.worldview')) return;
    const m = { from: performance.now() - a.currentTime, delay: c.delay, round: c.duration, end: c.endTime, at: changes(a), step: null };
    a.pause();
    anims.set(a, m);
    later();
}

/** From now on the CSS animations keep time with the beat. */
export function keepCssInStep() {
    if (typeof document === 'undefined' || !document.getAnimations) return;
    document.getAnimations().forEach(take);
    document.addEventListener('animationstart', (e) => {
        const pseudo = e.pseudoElement || null;
        for (const a of e.target.getAnimations({ subtree: true })) {
            if (a.animationName === e.animationName && a.effect?.target === e.target && (a.effect.pseudoElement || null) === pseudo) take(a);
        }
    }, true);
}
