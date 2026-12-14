// The blacksmith's smelting games (js/ui/smithy.js plays one, chosen at random, before an equipment is smelted). Each
// scores 0 to T.smithy.smelt.rounds (3): one more material a point (js/game/ops.js smithSmelt). `hard` (0 to 1, by the
// equipment's rarity: T.smithy.smelt.hard) makes each a little harder.
//   needle  the fishing needle in the furnace's colours: pump the bellows while it is in the white heat, three times
//   heat    hold to pump the bellows, the heat rising while held and falling when let go: keep it in a band that drifts
//   pour    hold to tip the crucible; let go when the mould is full to its line (the metal still runs a moment). Three moulds
//   skim    lumps of slag bubble up in the molten metal: tap each before it sinks
//   stoke   the smith calls an order (coal, bellows, water): tap it back; one step longer each round
// (localStorage 'dreamgravity.smeltgame' names one to play every time: the walk-through's.)
import { h } from './dom.js';
import { touchy } from './hints.js';

export const GAMES = ['needle', 'heat', 'pour', 'skim', 'stoke'];
const ROUNDS = 3;
const NAMES = { needle: 'White heat', heat: 'Hold the heat', pour: 'Pour the mould', skim: 'Skim the slag', stoke: 'Stoke in order' };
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
 * Starts game `name` in a new element. opts: `hard` (0 to 1), `needle` ({ zonePct, sweepMs }: the needle's), `blow()` (the
 * bellows pumped hard: the furnace roars), `done(score)` (called once, at its end).
 * @returns {{ el: HTMLElement, name: string, how: string, stop: () => void }}
 */
export function startGame(name, opts) {
    const game = { needle, heat, pour, skim, stoke }[name] || needle;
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
    return { el: h('div', { class: `sg sg--${name}` }, el), name: NAMES[name] || NAMES.needle, how, stop };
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

// ---------------------------------------------------------------- the needle
function needle(ctx) {
    const { zonePct, sweepMs } = ctx.needle;
    const zone = h('span', { class: 'heat-zone' }, 'white heat');
    const hand = h('span', { class: 'heat-hand' });
    const marks = [];
    let zoneAt = 0, row = pips(marks);
    const t0 = performance.now();
    const at = () => { const t = ((performance.now() - t0) / sweepMs) % 2; return (t < 1 ? t : 2 - t) * 100; };
    const place = () => { zoneAt = 5 + Math.random() * (90 - zonePct); zone.style.left = `${zoneAt}%`; zone.style.width = `${zonePct}%`; const r = pips(marks); row.replaceWith(r); row = r; };
    const pump = () => {
        const x = at(), ok = x >= zoneAt && x <= zoneAt + zonePct;
        marks.push(ok);
        ctx.blow(ok);
        bar.classList.remove('is-hit', 'is-miss');
        void bar.offsetWidth;
        bar.classList.add(ok ? 'is-hit' : 'is-miss');
        place();
        if (marks.length >= ROUNDS) ctx.finish(marks.filter(Boolean).length);
    };
    const bar = h('div', { class: 'heat-bar', onPointerdown: (e) => { e.preventDefault(); pump(); } }, zone, hand);
    place();
    ctx.loop(() => { hand.style.left = `${at()}%`; });
    ctx.key('keydown', (e) => { if (e.key !== ' ' && e.key !== 'Enter') return false; if (!e.repeat) pump(); return true; });
    return { el: h('div', null, bar, row, h('div', { class: 'row' }, h('button', { type: 'button', class: 'btn btn--go', onPointerdown: (e) => { e.preventDefault(); pump(); } }, 'Pump!'))),
        how: `${touchy() ? 'Tap' : 'Space or tap'} to pump the bellows while the needle is in the white heat.` };
}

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
    const DUR = 8000, every = 620 - ctx.hard * 160, life = 1350 - ctx.hard * 450;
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

// ---------------------------------------------------------------- stoke in order
function stoke(ctx) {
    const THINGS = [['coal', 'Coal', '1'], ['bellows', 'Bellows', '2'], ['water', 'Water', '3']];
    const show = 620 - ctx.hard * 220;
    const say = h('p', { class: 'sg-say' }, 'Watch the smith...');
    const marks = [];
    let row = pips(marks);
    let seq = [], got = 0, phase = 'show';
    const btns = THINGS.map(([id, label, key], i) => h('button', { type: 'button', class: `sg-thing sg-thing--${id}`, onPointerdown: (e) => { e.preventDefault(); tap(i); } },
        h('b', null, label), touchy() ? null : h('small', null, key)));
    const lit = (i, ms) => { btns[i].classList.add('is-lit'); setTimeout(() => btns[i].classList.remove('is-lit'), ms); };
    const timers = [];
    const later = (fn, ms) => timers.push(setTimeout(fn, ms));
    ctx.onStop = () => timers.forEach(clearTimeout);
    function round() {
        seq = Array.from({ length: 3 + marks.length }, () => Math.floor(Math.random() * 3));
        got = 0; phase = 'show';
        say.textContent = 'Watch the smith...';
        seq.forEach((i, k) => later(() => lit(i, show * 0.7), 500 + k * show));
        later(() => { phase = 'input'; say.textContent = 'Your turn!'; }, 500 + seq.length * show);
    }
    function end(ok) {
        phase = 'wait';
        marks.push(ok);
        say.textContent = ok ? 'Just right!' : 'Not that one.';
        const r = pips(marks); row.replaceWith(r); row = r;
        if (marks.length >= ROUNDS) ctx.finish(marks.filter(Boolean).length);
        else later(round, 900);
    }
    function tap(i) {
        if (phase !== 'input') return;
        lit(i, 180);
        if (i === 1) ctx.blow(true);
        if (seq[got] !== i) { end(false); return; }
        if (++got >= seq.length) end(true);
    }
    ctx.key('keydown', (e) => { const k = ['1', '2', '3'].indexOf(e.key); if (k < 0) return false; if (!e.repeat) tap(k); return true; });
    round();
    return { el: h('div', null, say, h('div', { class: 'sg-things' }, btns), row),
        how: `Watch the order the smith calls, then ${touchy() ? 'tap' : 'tap or press 1 2 3 for'} it back. One more each round.` };
}
