// The blacksmith's smelting games (js/ui/smithy.js plays one, chosen at random, before an equipment is smelted). Each
// scores 0 to T.smithy.smelt.rounds (3): one more material a point (js/game/ops.js smithSmelt). `hard` (0 to 1, by the
// equipment's rarity: T.smithy.smelt.hard) makes each a little harder.
//   heat    hold to pump the bellows, the heat rising while held and falling when let go: keep it in a band that drifts
//   pour    hold to tip the crucible; let go when the mould is full to its line (the metal still runs a moment). Three moulds
//   skim    lumps of slag bubble up in the molten metal: tap each before it sinks
// (localStorage 'dreamgravity.smeltgame' names one to play every time: the walk-through's.)
import { h } from './dom.js';
import { touchy } from './hints.js';

export const GAMES = ['heat', 'pour', 'skim'];
const ROUNDS = 3;
const NAMES = { heat: 'Hold the heat', pour: 'Pour the mould', skim: 'Skim the slag' };
/** A share (0 to 1) as a score: one point for each of `cuts` it reaches. */
const score = (f, cuts) => cuts.filter((c) => f >= c).length;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

/** The game to play this time. */
export function pickGame() {
    let forced = null;
    try { forced = localStorage.getItem('dreamgravity.smeltgame'); } catch { /* (no storage: chance) */ }
    return GAMES.includes(forced) ? forced : GAMES[Math.floor(Math.random() * GAMES.length)];
}

/** Pips: one a round, lit as it goes (true: won, false: lost). */
function pips(marks) {
    return h('span', { class: 'heat-pips' }, Array.from({ length: ROUNDS }, (_, i) => h('i', { class: i < marks.length ? (marks[i] ? 'is-on' : 'is-off') : '' })));
}

/**
 * Starts game `name` in a new element. opts: `hard` (0 to 1), `blow()` (the
 * bellows pumped hard: the furnace roars), `done(score)` (called once, at its end).
 * @returns {{ el: HTMLElement, name: string, how: string, stop: () => void }}
 */
export function startGame(name, opts) {
    const game = { heat, pour, skim }[name] || heat;
    let raf = 0, over = false;
    const keys = [];
    const ctx = {
        ...opts,
        loop(fn) { let last = performance.now(); const go = (t) => { if (over) return; fn(t, Math.min(60, t - last)); last = t; raf = requestAnimationFrame(go); }; raf = requestAnimationFrame(go); },
        key(type, fn) { const f = (e) => { if (!over && fn(e)) { e.preventDefault(); e.stopPropagation(); } }; window.addEventListener(type, f, true); keys.push([type, f]); },
        finish(n) { if (over) return; stop(); setTimeout(() => opts.done(clamp(n, 0, ROUNDS)), 450); },
    };
    function stop() {
        over = true;
        cancelAnimationFrame(raf);
        for (const [type, f] of keys) window.removeEventListener(type, f, true);
        keys.length = 0;
        ctx.onStop?.();
    }
    const { el, how } = game(ctx);
    return { el: h('div', { class: `sg sg--${name}` }, el), name: NAMES[name] || NAMES.heat, how, stop };
}

/** The key Space held or let go (and a pointer held on `el`, or anywhere let go): `on(held)`. */
function holding(ctx, el, on) {
    el.addEventListener('pointerdown', (e) => { e.preventDefault(); on(true); });
    const up = () => on(false);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    const before = ctx.onStop;
    ctx.onStop = () => { before?.(); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up); };
    ctx.key('keydown', (e) => { if (e.key !== ' ') return false; if (!e.repeat) on(true); return true; });
    ctx.key('keyup', (e) => { if (e.key !== ' ') return false; on(false); return true; });
}
const holdWord = () => (touchy() ? 'Hold the button' : 'Hold Space or the button');

// ---------------------------------------------------------------- hold the heat
function heat(ctx) {
    const DUR = 6500, band = 30 - ctx.hard * 12, rise = 52 + ctx.hard * 22, fall = 38 + ctx.hard * 16;
    const zone = h('span', { class: 'sg-band' });
    const fill = h('span', { class: 'sg-fill' });
    const bar = h('div', { class: 'heat-bar sg-heat' }, fill, zone);
    const clock = h('i');
    const btn = h('button', { type: 'button', class: 'btn btn--go' }, 'Pump');
    let heatNow = 15, held = false, inMs = 0, t0 = null, puff = 0;
    holding(ctx, bar, (on) => { held = on; });
    holding(ctx, btn, (on) => { held = on; });
    const phase = Math.random() * 6;
    ctx.loop((t, dt) => {
        if (t0 === null) t0 = t;
        const k = (t - t0) / 1000;
        const mid = 50 + 28 * Math.sin(phase + k * (0.9 + ctx.hard * 0.5)) * Math.cos(k * 0.45);
        heatNow = clamp(heatNow + (held ? rise : -fall) * dt / 1000, 0, 100);
        const inside = Math.abs(heatNow - mid) <= band / 2;
        if (inside) inMs += dt;
        if (held && t - puff > 380) { puff = t; ctx.blow(true); }
        zone.style.left = `${mid - band / 2}%`;
        zone.style.width = `${band}%`;
        fill.style.width = `${heatNow}%`;
        bar.classList.toggle('is-in', inside);
        btn.classList.toggle('is-held', held);
        clock.style.width = `${clamp(100 - (t - t0) / DUR * 100, 0, 100)}%`;
        if (t - t0 >= DUR) ctx.finish(score(inMs / DUR, [0.35, 0.6, 0.85]));
    });
    return { el: h('div', null, bar, h('span', { class: 'sg-clock' }, clock), h('div', { class: 'row' }, btn)),
        how: `${holdWord()} to pump: the heat rises while held and falls when let go. Keep its edge in the white band.` };
}

// ---------------------------------------------------------------- pour the mould
function pour(ctx) {
    const tol = 8 - ctx.hard * 4, drip = 140 + ctx.hard * 90;
    const crucible = h('span', { class: 'sg-crucible' });
    const stream = h('span', { class: 'sg-stream' });
    const metal = h('span', { class: 'sg-metal' });
    const line = h('span', { class: 'sg-line' });
    const mould = h('span', { class: 'sg-mould' }, metal, line);
    const stage = h('div', { class: 'sg-pour' }, crucible, stream, mould);
    const btn = h('button', { type: 'button', class: 'btn btn--go' }, 'Pour');
    const marks = [];
    let row = pips(marks);
    let fill = 0, target = 0, held = false, stopAt = null, judged = true, next = 0, rate = 0;
    const start = () => {
        fill = 0; target = 50 + Math.random() * 32; judged = false; stopAt = null;
        rate = 34 + ctx.hard * 18 + marks.length * 7;
        mould.classList.remove('is-good', 'is-bad', 'is-spill');
        line.style.bottom = `${target}%`;
    };
    const judge = (ok, spill = false) => {
        judged = true;
        marks.push(ok);
        mould.classList.add(ok ? 'is-good' : spill ? 'is-spill' : 'is-bad');
        const r = pips(marks); row.replaceWith(r); row = r;
        if (marks.length >= ROUNDS) ctx.finish(marks.filter(Boolean).length);
        else next = performance.now() + 750;
    };
    const press = (on) => {
        if (judged) { held = false; return; }
        if (on) { held = true; stopAt = null; } else if (held) { held = false; stopAt = performance.now() + drip; }
    };
    holding(ctx, stage, press);
    holding(ctx, btn, press);
    start();
    ctx.loop((t, dt) => {
        if (judged && next && t >= next && marks.length < ROUNDS) { next = 0; start(); }
        const flowing = !judged && (held || (stopAt !== null && t < stopAt));
        if (flowing) fill += rate * dt / 1000;
        if (!judged && fill > 100) { fill = 100; held = false; judge(false, true); }
        if (!judged && !held && stopAt !== null && t >= stopAt) judge(Math.abs(fill - target) <= tol);
        metal.style.height = `${fill}%`;
        stage.classList.toggle('is-pouring', flowing);
        btn.classList.toggle('is-held', held);
    });
    return { el: h('div', null, stage, row, h('div', { class: 'row' }, btn)),
        how: `${holdWord()} to tip the crucible; let go when the metal reaches the line. It runs a moment after.` };
}

// ---------------------------------------------------------------- skim the slag
function skim(ctx) {
    const DUR = 8000, every = 600 - ctx.hard * 150, life = 1000 - ctx.hard * 320;
    const clock = h('i');
    const pool = h('div', { class: 'sg-pool' });
    let t0 = null, spawnAt = 0, caught = 0, gone = 0;
    const live = new Set();
    ctx.loop((t) => {
        if (t0 === null) { t0 = t; spawnAt = t + 250; }
        if (t >= spawnAt && t - t0 < DUR - 600) {
            spawnAt = t + every * (0.7 + Math.random() * 0.6);
            const lump = { born: t, el: h('button', { type: 'button', class: 'sg-lump', 'aria-label': 'Slag', style: { left: `${6 + Math.random() * 82}%`, top: `${10 + Math.random() * 66}%` } }) };
            lump.el.addEventListener('pointerdown', (e) => {
                e.preventDefault();
                if (!live.has(lump)) return;
                live.delete(lump);
                caught++;
                lump.el.classList.add('is-caught');
                ctx.blow(true);
                setTimeout(() => lump.el.remove(), 220);
            });
            live.add(lump);
            pool.append(lump.el);
        }
        for (const lump of [...live]) {
            if (t - lump.born > life) { live.delete(lump); gone++; lump.el.classList.add('is-sunk'); setTimeout(() => lump.el.remove(), 250); }
        }
        clock.style.width = `${clamp(100 - (t - t0) / DUR * 100, 0, 100)}%`;
        if (t - t0 >= DUR) ctx.finish(caught + gone ? score(caught / (caught + gone), [0.4, 0.65, 0.9]) : 0);
    });
    return { el: h('div', null, pool, h('span', { class: 'sg-clock' }, clock)),
        how: `${touchy() ? 'Tap' : 'Click'} the lumps of slag before they sink.` };
}
