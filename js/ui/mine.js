// The mine under the Mountains, as the player sees and digs it (the rules: js/game/mine.js).
// - The day's rock is drawn on a canvas just over the floor: rock nobody has seen is dark; rock beside floor shows
//   what it is (dirt, stone, hard rock, an ore, a find), its face where the floor is below it, cracks as it is hit.
// - The rock closes the ground (world.setBlocked); a tap on rock beside floor walks up to it and swings at it until it
//   gives way (or the player walks off). No lamp: dig as long as you like.
// - Hits are played here at once and sent a few at a time (mineHit); the server counts them on the shared rock and
//   gives what the cells this player helped break held. Everybody's hits are asked for now and then (mineLook) and
//   told to the others in the mine as they come (the lobby's 'dig'), so the rock cracks and opens for everybody.
// - The mine is dark: the light is round the hero.
import { MINE } from '../data/mine.js';
import { T } from '../data/tuning.js';
import { COLS, ROWS, CELL, mineLayout, isRock, hpOf, canHit, floorAt, seenAt, reachedFloor, miningInfo, rollFinds, cellXY, sides, round8, depthOf, ORE_KINDS, FIND_KINDS } from '../game/mine.js';
import { h, pix, icon, num, duration } from './dom.js';
import { now, dateKey } from './platform.js';
import { every } from './clock.js';

const TILES = MINE.tiles;
const COLOURS = MINE.colours;
const SEND_MS = 8000;                      // hits waiting are sent this often (each sending writes the save: not too often)
const PERIOD = MINE.period;                // the rock's tops and the floor repeat every so many cells
const LOOK_MS = 12000;                     // everybody's hits asked for this often while in the mine
const DAY_MS = 24 * 3600 * 1000;
const baseOf = (kind, cx, cy) => (kind === 'wall' ? 'wall' : ['dirt', 'stone', 'hard'].includes(kind) ? kind : depthOf(cx, cy) < 0.62 ? 'stone' : 'hard');
const hash = (i) => ((i * 2654435761) >>> 0) % 997;

export function createMine({ ui, store, world, lobby }) {
    let here = false;
    let day = null, lay = null;
    const told = new Map();                // everybody's hits on each cell, as last heard (the server, the others)
    const flying = new Map();              // this player's hits sent, not answered yet
    const waiting = new Map();             // this player's hits not sent yet
    const total = (i) => (told.get(i) || 0) + (flying.get(i) || 0) + (waiting.get(i) || 0);
    const hits = { get: total };           // (what the rules read: js/game/mine.js)
    let canvas = null, pen = null, unpin = null, darkEl = null, unDark = null, hud = null, tiles = null, stopBeat = null;
    let dig = null;                        // { cell, at: [x, y], timer }
    let sendTimer = 0, lookTimer = 0, sending = null;
    const shown = new Set();               // cells whose finds were told already (at the break, before the server answers)


    // ---------------------------------------------------------------- the rock, drawn
    let reached = new Set();               // the floor reached from the way in, as drawn (reachedFloor)
    function draw() {
        if (lay) reached = reachedFloor(lay, hits);
        if (!pen || !lay || !tiles?.complete) return;
        pen.clearRect(0, 0, canvas.width, canvas.height);
        for (let i = 0; i < COLS * ROWS; i++) cellDraw(i);
    }
    /** The rules see the change at once; the picture is drawn again once a frame at most (looks, other players' hits
     *  and answers can come together: the whole mine takes ~20 ms to draw). */
    let drawPending = 0;
    function drawSoon() {
        if (lay) reached = reachedFloor(lay, hits);
        if (!drawPending) drawPending = requestAnimationFrame(() => { drawPending = 0; draw(); });
    }
    /** Draws a few cells again (one hit: its cracks), not the whole mine. */
    function redraw(cells) {
        if (!pen || !lay || !tiles?.complete) return;
        for (const i of cells) { const [cx, cy] = cellXY(i); pen.clearRect(cx * CELL, cy * CELL, CELL, CELL); cellDraw(i); }
    }
    const put = (name, dx, dy, sx = 0, sy = 0, w = null, hh = null) => {
        const b = TILES[name];
        if (b) pen.drawImage(tiles, b[0] + sx, b[1] + sy, w ?? b[2], hh ?? b[3], dx, dy, w ?? b[2], hh ?? b[3]);
    };
    function cellDraw(i) {
        const [cx, cy] = cellXY(i);
        const x = cx * CELL, y = cy * CELL;
        const kind = lay.kinds[i];
        const floorUp = cy > 0 && reached.has(i - COLS);
        const lit = seenAt(lay, hits, i, reached);
        const wx = (cx % PERIOD) * CELL, wy = (cy % PERIOD) * CELL;
        if (floorAt(lay, hits, i) && reached.has(i)) {
            put('floor', x, y, wx, wy, CELL, CELL);
            if (kind !== 'open') put(`rubble-${hash(i) % 3}`, x, y);           // (dug: loose stones lie about)
            const up = cy > 0 ? lay.kinds[i - COLS] : 'wall';
            if (!floorUp && (up === 'wall' || seenAt(lay, hits, i - COLS, reached))) {    // the face above casts its shade on the floor
                pen.fillStyle = 'rgba(8, 6, 12, .38)';
                pen.fillRect(x, y, CELL, 3);
            }
            return;
        }
        if (!lit && kind !== 'wall') { put('fog', x, y, wx, wy, CELL, CELL); return; }      // (dark: rock, or a cavern not dug into yet)
        if (floorAt(lay, hits, i)) {                         // a cave seen through the rock, not dug into yet: a dark hollow
            put('floor', x, y, wx, wy, CELL, CELL);
            pen.fillStyle = 'rgba(6, 4, 12, .62)';
            pen.fillRect(x, y, CELL, CELL);
            return;
        }
        const base = baseOf(kind, cx, cy);
        const [L, , , DD] = COLOURS[base];
        put(`top-${base}`, x, y, wx, wy, CELL, CELL);
        const down = cy < ROWS - 1 && reached.has(i + COLS);
        if (down) put(`face-${base}`, x, y + CELL - 8, wx, 0, CELL, 8);
        if (ORE_KINDS.includes(kind)) put(`ore-${kind}-${hash(i) % 2}`, x, y + (down ? 0 : 3));
        if (FIND_KINDS.includes(kind)) put(`find-${kind}`, x, y + (down ? 0 : 2));
        const t = total(i);
        if (t > 0 && isRock(kind)) {
            const f = t / hpOf(kind);
            put(`crack-${f < 0.4 ? 0 : f < 0.75 ? 1 : 2}`, x, y);
        }
        // the rock seen furthest off (not beside a tunnel) lies in half dark
        if (!round8(i).some((j) => reached.has(j))) { pen.fillStyle = 'rgba(6, 4, 12, .42)'; pen.fillRect(x, y, CELL, CELL); }
        // its edges where it meets the floor: lit along the top, a dark line on the sides
        pen.fillStyle = DD;
        if (floorUp) { pen.fillRect(x, y, CELL, 1); pen.fillStyle = L; pen.fillRect(x, y + 1, CELL, 1); pen.fillStyle = DD; }
        if (cx > 0 && reached.has(i - 1)) pen.fillRect(x, y, 1, CELL);
        if (cx < COLS - 1 && reached.has(i + 1)) pen.fillRect(x + CELL - 1, y, 1, CELL);
        if (down) pen.fillRect(x, y + CELL - 1, CELL, 1);
    }

    // ---------------------------------------------------------------- the ground the rock closes
    /** Rock closes its cell, and a little of the floor's sides beside it (a walker keeps off the rock's edge). */
    function blockedAt(x, y) {
        if (!lay) return false;
        const cx = Math.floor(x / CELL), cy = Math.floor(y / CELL);
        if (cx < 0 || cy < 0 || cx >= COLS || cy >= ROWS) return true;
        const i = cy * COLS + cx;
        if (!reached.has(i)) return true;
        const ox = x - cx * CELL, oy = y - cy * CELL;
        if (ox < 4 && cx > 0 && !reached.has(i - 1)) return true;
        if (ox >= CELL - 4 && cx < COLS - 1 && !reached.has(i + 1)) return true;
        if (oy < 4 && cy > 0 && !reached.has(i - COLS)) return true;
        return false;
    }

    // ---------------------------------------------------------------- digging
    /** Where to stand to hit a cell: the middle of its floor side nearest the hero, a little off the rock. */
    function standFor(i) {
        const [cx, cy] = cellXY(i);
        const me = world().hero;
        const opts = [];
        for (const j of sides(i)) {
            if (!reached.has(j)) continue;
            const [jx, jy] = cellXY(j);
            const at = jy > cy ? [jx * CELL + 8, jy * CELL + 7] : jy < cy ? [jx * CELL + 8, jy * CELL + 14] : jx < cx ? [jx * CELL + 10, jy * CELL + 12] : [jx * CELL + 6, jy * CELL + 12];
            opts.push(at);
        }
        opts.sort((a, b) => Math.hypot(a[0] - me.x, a[1] - me.y) - Math.hypot(b[0] - me.x, b[1] - me.y));
        return opts[0] || null;
    }
    function tapAt(x, y) {
        if (!lay) return false;
        const cx = Math.floor(x / CELL), cy = Math.floor(y / CELL);
        if (cx < 0 || cy < 0 || cx >= COLS || cy >= ROWS) return false;
        const i = cy * COLS + cx;
        if (reached.has(i)) { stopDig(); return false; }                 // (floor: walk there as anywhere)
        if (!isRock(lay.kinds[i]) && !floorAt(lay, hits, i)) return true;     // (the border: nothing to do)
        if (!seenAt(lay, hits, i, reached) || floorAt(lay, hits, i)) { world().bubble?.([x, y], [h('span', null, 'Dig your way there first.')], { lost: true }); return true; }
        if (!canHit(lay, hits, i, reached)) return true;
        startDig(i);
        return true;
    }
    function startDig(i) {
        if (dig?.cell === i) return;                            // (tapping the rock being dug again: no extra swing)
        stopDig();
        const stand = standFor(i);
        if (!stand) return;
        const [cx, cy] = cellXY(i);
        const mid = [cx * CELL + 8, cy * CELL + 8];
        dig = { cell: i, at: stand, timer: 0 };
        // (never faster than a swing's pace, however often rocks are tapped: the server would not take the extra hits)
        world().goTo(stand, () => { if (dig?.cell === i) dig.timer = setTimeout(swing, Math.max(0, lastSwing + T.mining.hitMs - performance.now())); }, mid);
    }
    function stopDig() {
        if (dig) clearTimeout(dig.timer);
        dig = null;
        pickEl?.remove();
        pickEl = null;
    }
    let pickEl = null, lastSwing = -1e9;
    function swing() {
        const d = dig;
        if (!d || !here) return;
        const me = world().hero;
        if (me.moving || Math.hypot(me.x - d.at[0], me.y - d.at[1]) > 6) { stopDig(); return; }      // (walked off)
        if (!canHit(lay, hits, d.cell, reached)) { stopDig(); return; }
        lastSwing = performance.now();
        waiting.set(d.cell, (waiting.get(d.cell) || 0) + 1);
        const [cx, cy] = cellXY(d.cell);
        showSwing(d.at, [cx * CELL + 8, cy * CELL + 8]);
        const gone = floorAt(lay, hits, d.cell);
        if (gone) {
            draw();
            puff(cx * CELL + 8, cy * CELL + 8);
            lobby.dig?.([[d.cell, total(d.cell)]]);                 // (the others see it open at once)
            foretell(d.cell);
            stopDig();
            if (!sendTimer) sendTimer = setTimeout(send, SEND_MS);
            return;
        }
        redraw([d.cell]);
        if (!sendTimer) sendTimer = setTimeout(send, SEND_MS);
        d.timer = setTimeout(swing, T.mining.hitMs);
    }
    function showSwing(at, to) {
        if (!pickEl) {
            pickEl = h('span', { class: 'mine-pick', 'aria-hidden': 'true' }, pix('assets/mine/pick.png', ''));
            world().pin([at[0], at[1] - 8], pickEl, { under: at[1] + 2 });
        }
        pickEl.classList.toggle('is-left', to[0] < at[0] - 2);
        pickEl.classList.remove('is-hit');
        void pickEl.offsetWidth;
        pickEl.classList.add('is-hit');
        for (let k = 0; k < 3; k++) {           // chips of stone fly off where it is hit
            const chip = h('span', { class: 'mine-chip', style: { '--dx': Math.round((Math.random() - 0.5) * 14), '--dy': Math.round(-4 - Math.random() * 8) } });
            const off = world().pin([to[0] + (at[0] - to[0]) * 0.3, to[1] + (at[1] - to[1]) * 0.3], chip, { under: 100000 });
            setTimeout(off, 450);
        }
    }
    function puff(x, y) {
        const el = h('span', { class: 'mine-puff', 'aria-hidden': 'true' });
        const off = world().pin([x, y], el, { under: 100000 });
        setTimeout(off, 700);
    }

    // ---------------------------------------------------------------- the server
    async function send() {
        clearTimeout(sendTimer);
        sendTimer = 0;
        if (sending) return sending;
        if (!waiting.size && sending !== null) return null;
        const list = [...waiting].slice(0, 60);
        for (const [i, n] of list) { flying.set(i, (flying.get(i) || 0) + n); waiting.delete(i); }
        const sentDay = day;
        sendNo++;
        sending = (async () => {
            let r = null;
            try { [r] = await store.request([{ type: 'mineHit', hits: list }]); } catch { r = { error: 'The server could not be reached.' } }
            for (const [i, n] of list) { const left = (flying.get(i) || 0) - n; if (left > 0) flying.set(i, left); else flying.delete(i); }
            if (sentDay !== day) return;
            if (r?.result) {
                for (const [i, n] of r.result.done || []) told.set(i, (told.get(i) || 0) + n);
                lobby.dig?.(list.map(([i]) => [i, told.get(i) || 0]));
                showFinds(r.result);
            } else if (r?.error) ui.toast(r.error);
            await look();
        })();
        try { await sending; } finally { sending = null; }
        if (waiting.size && here) sendTimer = setTimeout(send, 500);
        return null;
    }
    /** A cell this player broke: its finds are the save's own (rollFinds with its seed, as the server will give them), so
     *  they jump out of the rock and are told in the chat at once, not when the server answers. */
    function foretell(cell) {
        const save = store.save;
        if (!save || shown.has(cell) || save.mining?.got?.[day]?.includes(cell)) return;
        shown.add(cell);
        const r = rollFinds(save.seed, day, cell, lay.kinds[cell]);
        const f = { cell, cards: r.cards.map((id) => ({ id })), coins: r.coins, packs: r.packs };
        popOut(cell, f);
        tell([f]);
    }
    /** The finds jump out of the broken rock, one picture each, and fly to the character. */
    function popOut(cell, f) {
        const [cx, cy] = cellXY(cell);
        const from = [cx * CELL + 8, cy * CELL + 8];
        const me = world().hero;
        const pics = [...f.cards.map((c) => `assets/art/${c.id}.png`), ...(f.coins ? ['coin'] : []), ...Object.keys(f.packs || {}).map(() => 'pack')].slice(0, 6);
        pics.forEach((src, k) => {
            const el = h('span', { class: `mine-drop ${src.startsWith('assets/') ? 'is-card' : ''}`.trim(), 'aria-hidden': 'true', style: {
                '--jx': Math.round((k - (pics.length - 1) / 2) * 7 + (Math.random() - 0.5) * 4), '--jy': -20 - Math.round(Math.random() * 6),
                '--tx': Math.round(me.x - from[0]), '--ty': Math.round(me.y - 12 - from[1]), animationDelay: `${k * 70}ms` } },
                src === 'coin' ? icon('coin', '') : src === 'pack' ? icon('pack', '') : pix(src, ''));
            const off = world().pin(from, el, { under: 100000 });
            setTimeout(off, 1300 + k * 70);
        });
    }
    /** What the server says the cells gave: only those not told at the break (a cell another player broke, say). */
    function showFinds(res) {
        tell((res.finds || []).filter((f) => f.day !== day || !shown.has(f.cell)));
        for (const f of res.finds || []) if (f.day === day) shown.add(f.cell);
        if (res.levelUp) ui.toast(`Mining level ${res.level}!`);
        drawHud();
    }
    /** Finds told in the chat's Drops, one line for all of them. */
    function tell(finds) {
        const count = {};
        let coins = 0;
        const packs = {};
        for (const f of finds) {
            for (const c of f.cards) count[c.id] = (count[c.id] || 0) + 1;
            coins += f.coins || 0;
            for (const [pack, n] of Object.entries(f.packs || {})) packs[pack] = (packs[pack] || 0) + n;
        }
        const more = [];
        if (coins) more.push(h('span', null, icon('coin', ''), ` ${num(coins)} coins`));
        for (const [pack, n] of Object.entries(packs)) more.push(h('b', null, `${n > 1 ? `${n} ` : ''}${T.packs[pack]?.name || pack}`));
        const cards = Object.entries(count).map(([id, n]) => ({ id, count: n }));
        if (cards.length || more.length) ui.chatFound?.(cards, more);
    }
    let sendNo = 0;                         // (sendings started: a look answered across one is not used)
    async function look() {
        clearTimeout(lookTimer);
        if (!here) return;
        lookTimer = setTimeout(look, LOOK_MS);
        const asked = sendNo, busy = !!sending;
        let r = null;
        try { [r] = await store.look([{ type: 'mineLook' }]); } catch { return; }
        const res = r?.result;
        if (!res || !here) return;
        if (res.day !== day) { newDay(res.day); return; }
        // (asked while hits were on their way: the server may have counted them already while they are still counted as
        // `flying` here, twice; the sending looks again when it is answered)
        if (busy || sending || asked !== sendNo) return;
        told.clear();
        for (const [i, n] of res.cells) told.set(i, n);
        drawSoon();
        // (a cell told as broken that the server did not break after all: its finds are told again when it really does)
        for (const i of shown) if (!floorAt(lay, hits, i)) shown.delete(i);
    }
    function newDay(d) {
        if (day && d !== day) ui.toast('A new mine has opened: everything is different down here today.');
        day = d;
        lay = mineLayout(d);
        told.clear(); flying.clear(); waiting.clear(); shown.clear();
        stopDig();
        draw();
        if (here) world().put?.('out');
    }

    // ---------------------------------------------------------------- what is round it: the light, the level
    function drawHud() {
        if (!hud) return;
        const m = store.save.mining;
        const info = miningInfo(m.xp);
        const next = new Date(`${day}T00:00:00Z`).getTime() + DAY_MS - now();
        hud.replaceChildren(
            h('span', { class: 'mine-hud-level', title: `${num(info.into)} / ${num(info.need)} XP` }, `Mining ${info.level}`),
            h('span', { class: 'mine-hud-xp' }, h('i', { class: 'mine-xp-bar', style: { '--f': info.max ? 1 : (info.into / info.need).toFixed(3) } })),
            h('span', { class: 'mine-hud-day' }, `New mine in ${duration(Math.max(0, next))}`));
    }
    // the dark, drawn at a quarter size (its light falls in steps of four pixels): every lamp cuts a ring of light out of it,
    // the hero's, every other player's, and the lanterns of the start cavern
    const LANTERNS = MINE.props.filter((p) => p.sprite === 'lantern').map((p) => [p.at[0] + p.size[0] / 2, p.at[1] + 4]);
    function follow() {
        if (!darkEl || !here) return;
        const g = darkEl.getContext('2d');
        g.globalCompositeOperation = 'source-over';
        g.clearRect(0, 0, darkEl.width, darkEl.height);
        g.fillStyle = 'rgba(6, 4, 12, .9)';
        g.fillRect(0, 0, darkEl.width, darkEl.height);
        g.globalCompositeOperation = 'destination-out';
        const light = (x, y, r0, r1) => {
            const grad = g.createRadialGradient(x / 4, y / 4, r0 / 4, x / 4, y / 4, r1 / 4);
            grad.addColorStop(0, 'rgba(0,0,0,1)');
            grad.addColorStop(0.55, 'rgba(0,0,0,.55)');
            grad.addColorStop(1, 'rgba(0,0,0,0)');
            g.fillStyle = grad;
            g.fillRect((x - r1) / 4, (y - r1) / 4, r1 / 2, r1 / 2);
        };
        const me = world().hero;
        light(me.x, me.y - 10, 44, 150);
        for (const p of world().players || []) if (Math.abs(p.x - me.x) < 300 && Math.abs(p.y - me.y) < 300) light(p.x, p.y - 10, 30, 110);
        for (const [x, y] of LANTERNS) light(x, y, 12, 70);
    }

    function enter() {
        here = true;
        const d = dateKey();
        if (d !== day) newDay(d);
        canvas = h('canvas', { class: 'mine-rock', width: COLS * CELL, height: ROWS * CELL, 'aria-hidden': 'true', style: { '--w': COLS * CELL, '--h': ROWS * CELL } });
        pen = canvas.getContext('2d');
        unpin = world().pin([0, 0], canvas, { under: 1 });
        darkEl = h('canvas', { class: 'mine-dark', width: COLS * CELL / 4, height: ROWS * CELL / 4, 'aria-hidden': 'true', style: { '--w': COLS * CELL, '--h': ROWS * CELL } });
        unDark = world().pin([0, 0], darkEl, { under: 99999 });
        hud = h('div', { class: 'mine-hud', role: 'status' });
        world().el.append(hud);
        tiles = new Image();
        tiles.onload = draw;
        tiles.src = 'assets/mine/tiles.png';
        world().setBlocked(blockedAt);
        world().tapFirst('mine', tapAt);
        follow();
        stopBeat = every(() => { follow(); });
        drawHud();
        send();                             // (the finds of cells others broke since: taken on the way in; it looks after)
    }
    function leave() {
        here = false;
        stopDig();
        if (waiting.size) send();
        clearTimeout(lookTimer);
        stopBeat?.(); stopBeat = null;
        unpin?.(); unDark?.(); hud?.remove();
        canvas = pen = unpin = darkEl = unDark = hud = null;
    }
    let hudTimer = setInterval(() => { if (here) { drawHud(); if (dateKey() !== day) look(); } }, 15000);

    return {
        /** The player is in the mine now (true) or not. */
        setHere(on) {
            if (on && !here) enter();
            else if (!on && here) leave();
        },
        /** Another player in the mine hit cells: [[cell, everybody's hits as they know it]]. */
        onDig(cells) {
            if (!here || !Array.isArray(cells)) return;
            let changed = false;
            for (const c of cells.slice(0, 60)) {
                if (!Array.isArray(c)) continue;
                const [i, n] = c;
                if (!Number.isInteger(i) || !Number.isInteger(n) || i < 0 || i >= COLS * ROWS || n <= (told.get(i) || 0)) continue;
                // (only rock that can be dug now, and no more hits than it takes: anything else is not believed; the
                // next look says what is so)
                if (!canHit(lay, hits, i, reached)) continue;
                const was = floorAt(lay, hits, i);
                told.set(i, Math.min(n, hpOf(lay.kinds[i])));
                changed = true;
                if (!was && floorAt(lay, hits, i)) reached = reachedFloor(lay, hits);
            }
            if (changed) drawSoon();
        },
        stop() { leave(); clearInterval(hudTimer); hudTimer = 0; },
        /** For the walk-through: the day's layout, and everybody's hits as drawn. */
        get state() { return { day, kinds: lay?.kinds, hits: Object.fromEntries([...Array(COLS * ROWS).keys()].filter((i) => total(i)).map((i) => [i, total(i)])), digging: dig?.cell ?? null }; },
    };
}
