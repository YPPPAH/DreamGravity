// The outpost on screen: the ground, the places, and the hero walking between them.
//
// Everything is placed in art pixels (js/data/outpost.js) and drawn `k` screen pixels to one art
// pixel, the same way the cards are. Places are real buttons, so they work with a keyboard and a
// screen reader as well as a finger: pressing one walks the hero to it and then opens it.
//
// The hero is an "actor", and so is every other player who is in the outpost right now. The hero is
// moved by taps and keys; the others by what js/ui/lobby.js hears, each finding its own way here.
import { OUTPOST as O } from '../data/outpost.js';
import { hashSeed } from '../game/rng.js';
import { h, pix, icon } from './dom.js';
import { makeGrid, findPath, nearestOpen } from './path.js';
import { TEST } from './platform.js';

const SPEED = 80 * (TEST ? 8 : 1);      // art pixels a second (the walk-through hurries)
const RUN = 2.2;                        // how much faster the hero goes when its goal is tapped a second time
const STEP_MS = 95;                     // how long one walking frame shows
const IDLE_MS = 560;                    // how long one standing frame shows
const DUEL_MS = 3200;                   // how long one pair spars in the training ring
const NEAR = 13;                        // this close to a place's spot counts as standing at it
const PLATE_PX = 36;                    // screen pixels kept free above the top places for their name plates
const HINT_PX = 56;                     // screen pixels the hint under the world may take (two lines)
const SLACK = 2;                        // a tap this many art pixels beside a place's picture still counts
const KEY_TELL_MS = 700;                // walking with the keys, the others are told where the hero is this often
const MOMENT_MS = 3200;                 // how long a picture stays over a player's head
const MOMENTS = { pack: 'pack', boss: 'elder', perfect: 'star' };       // what happened -> the icon shown for it
// Where another player is drawn who stands at a spot: a step to one side of it, and a little up or
// down so the names do not cover each other. A crowd at the cave is a group, not a pile, and nobody
// stands inside the hero, who is always exactly on the spot.
const ASIDE = [[16, 7], [-16, 7], [15, -7], [-15, -7], [29, 1], [-29, 1], [3, 14], [-3, 14]];
const KEYS = {
    ArrowLeft: [-1, 0], a: [-1, 0], A: [-1, 0], ArrowRight: [1, 0], d: [1, 0], D: [1, 0],
    ArrowUp: [0, -1], w: [0, -1], W: [0, -1], ArrowDown: [0, 1], s: [0, 1], S: [0, 1],
};
const sprite = (name) => `assets/world/${name}.png`;
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

/** A thing drawn at a place in the world: `--x --y --w --h` are read by css/world.css. */
function thing(tag, cls, [x, y], [w, ht], z, attrs = {}) {
    return h(tag, { class: `thing ${cls}`, ...attrs, style: { '--x': x, '--y': y, '--w': w, '--h': ht, 'z-index': Math.round(z) } });
}

/** A picture that may be a strip of frames side by side. */
// The marks that can float over a place (drawn by tools/art/icons.py, MARKS there): a strip of frames,
// each `size` pixels, shown `ms` long.
const MARKS = { fight: { size: [17, 16], frames: 4, ms: 170 }, sleep: { size: [20, 15], frames: 4, ms: 520 }, alert: { size: [9, 16], frames: 4, ms: 150 } };

function picture(src, frames = 1, ms = 0) {
    const img = pix(src, '');
    if (frames > 1) {
        img.style.width = `${frames * 100}%`;
        img.style.animation = `strip-run ${frames * ms}ms steps(${frames}) infinite`;
    }
    return img;
}

/** One standing frame of the walking character, in a cloak colour: for menus. `--s` in CSS is its scale. */
export function heroPicture(look) {
    const [fw, fh] = O.hero.frame;
    return h('span', { class: 'heropic', 'aria-hidden': 'true', style: { '--fw': fw, '--fh': fh, '--cols': O.hero.idle.length + O.hero.walk.length, '--rows': O.hero.rows.length } },
        pix(sprite(`hero-${look}`), '', 'actor-sheet'));
}

/**
 * @param {object} o
 * @param {object} [o.scene]   the place to walk around in: the outpost (js/data/outpost.js) or one shaped like it.
 *        Its pictures are in assets/<scene.dir>/ ('world' when it names none); `scene.ground`, `scene.front` and
 *        `scene.tile` (what fills the screen round it) name pictures of their own. A scene with a `view` is shown
 *        at the scale that fits that much of it, and the view follows the hero; the others show all of their `core`.
 * @param {(id: string) => void} o.onVisit   the hero has walked to a place
 * @param {(x: number, y: number, run: boolean) => void} [o.onGo]   the hero sets off for (x, y), or is put there
 * @param {{ name: string, look: string }} [o.me]   the player's name and cloak
 */
export function createWorld({ scene: S = O, onVisit, onGo = () => {}, me = { name: '', look: O.hero.looks[0] } }) {
    const art = (name) => `assets/${S.dir || 'world'}/${name}.png`;
    const off = new AbortController();            // ends everything this world listens to outside itself (see stop)
    const grid = makeGrid(S);
    const [W, H] = S.size;
    const [fw, fh] = O.hero.frame;
    const calm = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

    const things = h('div', { class: 'world-things' });
    const labels = h('div', { class: 'world-labels' });
    const tags = h('div', { class: 'world-tags', 'aria-hidden': 'true' });        // the players' names, over everything else in the world
    const tapMark = h('span', { class: 'tapmark', hidden: true, 'aria-hidden': 'true' });
    const world = h('div', { class: 'world', style: { '--W': W, '--H': H, '--fw': fw, '--fh': fh, '--cols': O.hero.idle.length + O.hero.walk.length, '--rows': O.hero.rows.length } },
        pix(art(S.ground || 'ground'), '', 'world-ground'), things, tapMark, pix(art(S.front || 'front'), '', 'world-front'), labels, tags);
    // how many players are in the outpost; it shows only when somebody else is
    const crowd = h('p', { class: 'world-crowd', hidden: true });
    const view = h('div', { class: 'worldview' }, world, crowd);
    if (S.tile) view.style.backgroundImage = `url('${art(S.tile)}')`;
    // the hint has its own strip under the world, so it never covers a place
    const hint = h('p', { class: 'world-hint', role: 'status', hidden: true });
    const box = h('div', { class: 'worldbox' }, view, hint);

    let k = 3;                           // screen pixels per art pixel
    let active = true;                   // taps and keys move the hero (off while a menu is open)
    let near = null;                     // the place the hero is standing at
    let openPlace = null;
    const held = new Set();              // movement keys held down
    const actors = [];

    // ------------------------------------------------------------ places, scenery, labels
    const places = {};
    for (const [id, p] of Object.entries(S.places)) {
        const img = picture(art(p.sprite), p.frames, p.ms);
        const btn = thing('button', 'place', p.at, p.size, p.base, { type: 'button', data: { place: id, name: p.name }, 'aria-label': p.name });
        img.addEventListener('error', () => btn.classList.add('is-missing'));
        img.addEventListener('load', () => { places[id].solid = solidPixels(img, p.frames); });
        // a picture that moves is a strip seen through a window one frame wide; the window is what lights up
        btn.append(p.frames > 1 ? h('span', { class: 'strip' }, img) : img);
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            if (e.detail === 0) { visit(id); return; }             // pressed with the keyboard
            // A button is a box, but a picture is not: a tap on the empty corner of a place's box
            // belongs to whatever is really drawn there, or to the ground.
            const [x, y] = pointOf(e);
            const hit = placeAt(x, y);
            if (hit) visit(hit); else tapGround(x, y);
        });
        // What floats over a place: nothing for most (the picture says what it is), a line or two of
        // words for a few, a small moving mark for the Farm. update() fills it in.
        const [mark, named, status] = [h('span', { class: 'place-mark' }), h('b'), h('i')];
        const label = h('button', { type: 'button', class: 'place-label is-bare', tabindex: '-1', 'aria-hidden': 'true', data: { place: id }, style: { '--x': p.label[0], '--y': p.label[1] } }, mark, named, status);
        label.addEventListener('click', (e) => { e.stopPropagation(); visit(id); });
        things.append(btn);
        labels.append(label);
        places[id] = { ...p, id, btn, img, label, over: p.label, mark, named, status };       // `over`: where a plate sits over the place
    }
    for (const p of S.props) {
        const el = thing('span', `prop ${p.frames > 1 ? 'strip' : ''}`.trim(), p.at, p.size, p.base, { 'aria-hidden': 'true' });
        el.append(picture(art(p.sprite), p.frames, p.ms));
        things.append(el);
    }

    /**
     * Which pixels of a picture are drawn (not see-through), or null when the browser will not say.
     * Of a strip of `frames`, a pixel counts when any frame draws it.
     */
    function solidPixels(img, frames = 1) {
        try {
            const full = img.naturalWidth;
            const w = Math.floor(full / frames);
            const ht = img.naturalHeight;
            const canvas = document.createElement('canvas');
            canvas.width = full;
            canvas.height = ht;
            const ctx = canvas.getContext('2d', { willReadFrequently: true });
            ctx.drawImage(img, 0, 0);
            const data = ctx.getImageData(0, 0, full, ht).data;
            const solid = new Uint8Array(w * ht);
            let any = 0;
            for (let y = 0; y < ht; y++) {
                for (let x = 0; x < w; x++) {
                    for (let f = 0; f < frames; f++) {
                        if (data[(y * full + f * w + x) * 4 + 3] > 60) { solid[y * w + x] = 1; any++; break; }
                    }
                }
            }
            // a browser that hides picture data hands back a blank or a full sheet: then the box has to do
            return any && any < solid.length ? { w, h: ht, solid } : null;
        } catch {
            return null;
        }
    }

    /** The place whose picture is drawn at (x, y), with a little slack for fingers; the nearest one in front wins. */
    function placeAt(x, y) {
        let best = null;
        for (const p of Object.values(places)) {
            const px = Math.floor(x - p.at[0]);
            const py = Math.floor(y - p.at[1]);
            if (px < -SLACK || py < -SLACK || px >= p.size[0] + SLACK || py >= p.size[1] + SLACK) continue;
            let hit = !p.solid && px >= 0 && py >= 0 && px < p.size[0] && py < p.size[1];
            for (let dy = -SLACK; p.solid && !hit && dy <= SLACK; dy++) {
                for (let dx = -SLACK; !hit && dx <= SLACK; dx++) {
                    const sx = px + dx;
                    const sy = py + dy;
                    hit = sx >= 0 && sy >= 0 && sx < p.solid.w && sy < p.solid.h && p.solid.solid[sy * p.solid.w + sx] === 1;
                }
            }
            if (hit && (!best || p.base > best.base)) best = p;
        }
        return best ? best.id : null;
    }

    /** Where in the world a tap or the pointer is, in art pixels. */
    function pointOf(e) {
        const box = world.getBoundingClientRect();
        return [(e.clientX - box.left) / k, (e.clientY - box.top) / k];
    }

    // ------------------------------------------------------------ actors
    function makeActor(actorLook, [x, y], name, kind) {
        const sheet = pix(sprite(`hero-${actorLook}`), '', 'actor-sheet');
        const clip = h('span', { class: 'actor-clip' }, sheet);
        const el = h('span', { class: `actor actor--${kind}`, 'aria-hidden': 'true' }, pix(sprite('shadow'), '', 'actor-shadow'), clip);
        // the name goes with the actor, and so does what is shown over its head for a moment
        const said = h('span', { class: 'nametag-said', hidden: true });
        const named = h('span', { class: 'nametag-name' }, name);
        // away from the game: "AFK" and three z's that drift up, one after another
        const afk = h('span', { class: 'nametag-afk', hidden: true }, 'AFK ', h('span', { class: 'zzz' }, h('i', null, 'z'), h('i', null, 'z'), h('i', null, 'z')));
        const tag = h('span', { class: `nametag nametag--${kind}` }, said, afk, named);
        const actor = { el, clip, sheet, tag, said, afk, named, look: actorLook, x, y, dir: 'down', flip: false, away: false, path: [], moving: false, run: false, frame: 0, frameAt: 0, onArrive: null, saidTimer: 0 };
        things.append(el);
        tags.append(tag);
        actors.push(actor);
        draw(actor);
        return actor;
    }

    function dropActor(a) {
        clearTimeout(a.saidTimer);
        a.el.remove();
        a.tag.remove();
        actors.splice(actors.indexOf(a), 1);
    }

    function dress(a, name, actorLook) {
        if (a.look !== actorLook) { a.look = actorLook; a.sheet.src = sprite(`hero-${actorLook}`); }
        if (a.named.textContent !== name) a.named.textContent = name;
    }

    /** Marks an actor as away from the game (or back): "AFK zzz" over the head, the z's moving, and it stands still and a little faded. */
    function rest(a, away) {
        away = !!away;
        if (a.away === away) return;
        a.away = away;
        a.afk.hidden = !away;
        a.el.classList.toggle('is-afk', away);
        if (away) { a.frame = 0; draw(a); }
    }

    /** Turns an actor the way a place is looked at from its spot: 'up', 'down', 'left' or 'right'. */
    function turn(a, way) {
        a.dir = way === 'left' || way === 'right' ? 'side' : way;
        a.flip = way === 'left';
    }

    function draw(a) {
        const col = (a.moving ? O.hero.walk : O.hero.idle)[a.frame % (a.moving ? O.hero.walk : O.hero.idle).length];
        const row = Math.max(0, O.hero.rows.indexOf(a.dir));
        a.sheet.style.left = `${-col * 100}%`;
        a.sheet.style.top = `${-row * 100}%`;
        a.clip.classList.toggle('is-flipped', a.flip);
        a.el.style.transform = `translate3d(${(Math.round(a.x) - O.hero.feet[0]) * k}px, ${(Math.round(a.y) - O.hero.feet[1]) * k}px, 0)`;
        a.el.style.zIndex = String(Math.round(a.y));
        a.tag.style.transform = `translate3d(${Math.round(a.x) * k}px, ${(Math.round(a.y) - O.hero.feet[1] - 1) * k}px, 0) translate(-50%, -100%)`;
    }

    function face(a, dx, dy) {
        if (Math.abs(dx) > Math.abs(dy)) { a.dir = 'side'; a.flip = dx < 0; }
        else if (dy !== 0) { a.dir = dy > 0 ? 'down' : 'up'; a.flip = false; }
    }

    /** Moves an actor for `dt` seconds. @returns whether it is still on its way */
    function step(a, dt, t) {
        let moved = false;
        if (a === hero && held.size && active) {
            // walking with the keys: slide along whatever is in the way
            let dx = 0;
            let dy = 0;
            for (const key of held) { dx += KEYS[key][0]; dy += KEYS[key][1]; }
            if (dx || dy) {
                const len = Math.hypot(dx, dy);
                const nx = a.x + dx / len * SPEED * dt;
                const ny = a.y + dy / len * SPEED * dt;
                a.path = [];
                a.onArrive = null;
                a.run = false;
                setGoal(null);
                face(a, dx, dy);
                if (grid.openAt(nx, ny)) { a.x = nx; a.y = ny; moved = true; }
                else if (grid.openAt(nx, a.y)) { a.x = nx; moved = true; }
                else if (grid.openAt(a.x, ny)) { a.y = ny; moved = true; }
                keysMoved = keysMoved || moved;
            }
        } else if (a.path.length) {
            let left = SPEED * (a.run ? RUN : 1) * dt;
            while (left > 0 && a.path.length) {
                const [tx, ty] = a.path[0];
                const d = Math.hypot(tx - a.x, ty - a.y);
                if (d > 0.01) face(a, tx - a.x, ty - a.y);
                if (d <= left) { a.x = tx; a.y = ty; left -= d; a.path.shift(); }
                else { a.x += (tx - a.x) / d * left; a.y += (ty - a.y) / d * left; left = 0; }
            }
            moved = true;
        }
        if (moved !== a.moving) { a.moving = moved; a.frame = 0; a.frameAt = t; }
        else if (moved && t - a.frameAt >= STEP_MS / (a.run ? 1.5 : 1)) { a.frame++; a.frameAt = t; }
        draw(a);
        if (!moved && a.onArrive && !a.path.length) {
            const done = a.onArrive;
            a.onArrive = null;
            done();
        }
        return moved;
    }

    const hero = makeActor(me.look, S.spawn, me.name, 'me');

    // ------------------------------------------------------------ other players
    const others = new Map();            // key -> { actor, n }: n counts the player's moves (see js/ui/lobby.js)

    function beside(key, x, y) {
        const [dx, dy] = ASIDE[hashSeed('aside', key) % ASIDE.length];
        return nearestOpen(grid, x + dx, y + dy) || nearestOpen(grid, x, y) || S.spawn;
    }

    /** A player who has come to a place looks at it, as the hero does. */
    function settle(a, x, y) {
        const p = Object.values(places).find((q) => Math.hypot(q.spot[0] - x, q.spot[1] - y) <= NEAR);
        if (!p) return;
        turn(a, p.face);
        draw(a);
    }

    /** Sets an actor walking to a point; it is just put there when it cannot be seen walking anyway. */
    function send(a, point, run, then) {
        const way = calm || document.hidden ? null : findPath(grid, [a.x, a.y], point);
        if (way === null) {
            a.x = point[0];
            a.y = point[1];
            a.path = [];
        } else {
            a.path = way;
        }
        a.run = !!run;
        a.onArrive = then;
        wake();
    }

    /** Everybody else who is in the outpost: [{ key, name, look, x, y, n, run, afk }]. Asked again whenever anything about them changes. */
    function setPlayers(list) {
        const here = new Set();
        for (const p of list) {
            here.add(p.key);
            const at = beside(p.key, p.x, p.y);
            let o = others.get(p.key);
            if (!o) {
                // somebody new is simply there: nobody saw them walk in
                o = { actor: makeActor(p.look, at, p.name, 'other'), n: p.n };
                others.set(p.key, o);
                settle(o.actor, p.x, p.y);
                rest(o.actor, p.afk);
                continue;
            }
            dress(o.actor, p.name, p.look);
            rest(o.actor, p.afk);
            if (o.n === p.n) continue;
            o.n = p.n;
            const a = o.actor;
            send(a, at, p.run, () => { a.run = false; settle(a, p.x, p.y); });
        }
        for (const [key, o] of others) {
            if (here.has(key)) continue;
            dropActor(o.actor);
            others.delete(key);
        }
        world.classList.toggle('has-others', others.size > 0);
        crowd.hidden = !others.size;
        crowd.textContent = `${others.size + 1} here`;
        crowd.title = `${others.size + 1} players are here right now`;
    }

    /** Shows a picture over a player's head for a moment: they opened a pack, beat a boss, found a perfect card. */
    function showMoment(key, what) {
        const a = others.get(key)?.actor;
        if (!a || !MOMENTS[what]) return;
        a.said.replaceChildren(icon(MOMENTS[what], ''));
        a.said.hidden = false;
        a.said.classList.remove('is-on');
        void a.said.offsetWidth;
        a.said.classList.add('is-on');
        clearTimeout(a.saidTimer);
        a.saidTimer = setTimeout(() => { a.said.hidden = true; }, MOMENT_MS);
    }

    // A tab that was out of sight draws nothing meanwhile: back on screen, everybody is where they have got to.
    document.addEventListener('visibilitychange', () => {
        if (document.hidden) return;
        for (const { actor: a } of others.values()) {
            if (!a.path.length) continue;
            [a.x, a.y] = a.path.at(-1);
            a.path = [];
        }
        wake();
    }, { signal: off.signal });

    // ------------------------------------------------------------ telling the others where the hero goes
    let told = [hero.x, hero.y, false];
    function tell(x, y, run = false) {
        if (told[0] === x && told[1] === y && told[2] === run) return;
        told = [x, y, run];
        onGo(x, y, run);
    }
    let keysMoved = false;               // the keys moved the hero in this frame
    let keyed = false;                   // ... and the others have not been told yet where it stopped
    let keyedAt = 0;

    // ------------------------------------------------------------ the loop: runs only while something moves
    let raf = 0;
    let last = 0;
    function loop(t) {
        raf = 0;
        const dt = Math.min(0.05, Math.max(0, (t - last) / 1000));
        last = t;
        let busy = false;
        keysMoved = false;
        for (const a of actors) busy = step(a, dt, t) || busy;
        camera();
        nearby();
        if (keysMoved) {
            // walking with the keys has no goal to tell of: the others get where the hero is, now and then
            if (!keyed || t - keyedAt >= KEY_TELL_MS) { keyedAt = t; tell(Math.round(hero.x), Math.round(hero.y)); }
            keyed = true;
        } else if (keyed) {
            // ... and where it stopped (unless a tap has sent it off meanwhile: that was told already)
            keyed = false;
            if (!hero.path.length) tell(Math.round(hero.x), Math.round(hero.y));
        }
        if (busy || keyed || (held.size && active)) raf = requestAnimationFrame(loop);
    }
    function wake() {
        if (raf) return;
        last = performance.now();
        raf = requestAnimationFrame(loop);
    }
    const idle = setInterval(() => {
        for (const a of actors) if (!a.moving && !a.away) { a.frame++; draw(a); }
    }, IDLE_MS);

    // ------------------------------------------------------------ the camera and the scale
    function axis(pos, viewSize, worldSize, c0, c1) {
        if (viewSize >= worldSize) return (worldSize - viewSize) / 2;       // the whole world fits: centre it
        // every place fits: hold still with the places in the middle, so the outpost reads like a board
        if (viewSize >= c1 - c0) return clamp((c0 + c1 - viewSize) / 2, 0, worldSize - viewSize);
        return clamp(pos - viewSize / 2, 0, worldSize - viewSize);          // too small for that: follow the hero
    }
    function camera() {
        const vw = view.clientWidth / k;
        const vh = view.clientHeight / k;
        const cx = Math.round(axis(hero.x, vw, W, S.core[0], S.core[2]));
        const cy = Math.round(axis(hero.y - fh / 2, vh, H, S.core[1] - PLATE_PX / k, S.core[3]));     // with room for the name plates above the top places
        world.style.transform = `translate3d(${-cx * k}px, ${-cy * k}px, 0)`;
        view.style.backgroundPosition = `${-cx * k}px ${-cy * k}px`;
    }
    function resize() {
        const vw = box.clientWidth;
        const vh = box.clientHeight - HINT_PX;          // as if the hint were always there, so the scale does not jump when it comes and goes
        if (!vw || vh <= 0) return;
        // as large as shows every place, in steps the screen can draw as whole pixels
        const dpr = Math.round(window.devicePixelRatio || 1);
        const unit = dpr > 1 && Math.abs((window.devicePixelRatio || 1) - dpr) < 0.01 ? 1 / dpr : 1;
        const [seeW, seeH] = S.view || [S.core[2] - S.core[0], S.core[3] - S.core[1]];
        const fit = Math.min(vw / seeW, (vh - PLATE_PX) / seeH);
        k = clamp(Math.floor(fit / unit) * unit, 2, 6);
        world.style.setProperty('--k', String(k));
        for (const a of actors) draw(a);
        camera();
    }
    const watcher = typeof ResizeObserver === 'function' ? new ResizeObserver(resize) : null;
    watcher?.observe(view);     // the screen, or the hint under the world, changed size
    window.addEventListener('resize', resize, { signal: off.signal });

    // ------------------------------------------------------------ walking and visiting
    function nearby() {
        let found = null;
        for (const p of Object.values(places)) if (Math.hypot(p.spot[0] - hero.x, p.spot[1] - hero.y) <= NEAR) found = p.id;
        if (found === near) return;
        near = found;
        for (const p of Object.values(places)) {
            p.btn.classList.toggle('is-near', p.id === near);
            p.label.classList.toggle('is-near', p.id === near);
        }
    }

    /** The place the hero is on its way to: it stays lit until the hero is there. */
    let goal = null;
    function setGoal(id) {
        if (id === goal) return;
        goal = id;
        for (const p of Object.values(places)) p.btn.classList.toggle('is-goal', p.id === id);
    }

    function walkTo(point, then = null, run = false) {
        setGoal(null);
        const way = findPath(grid, [hero.x, hero.y], point);
        if (way === null || calm) {
            // no way (should not happen) or the player asked for no motion: just be there
            const [x, y] = nearestOpen(grid, point[0], point[1]) || S.spawn;
            hero.x = x;
            hero.y = y;
            hero.path = [];
        } else {
            hero.path = way;
        }
        hero.run = run && hero.path.length > 0;
        hero.onArrive = then;
        const [gx, gy] = hero.path.length ? hero.path.at(-1) : [hero.x, hero.y];
        tell(Math.round(gx), Math.round(gy), hero.run);
        wake();
    }

    function visit(id) {
        const p = places[id];
        if (!p || !active) return;
        const hurry = goal === id && hero.moving;          // tapped again on the way there: run
        walkTo(p.spot, () => {
            setGoal(null);
            hero.run = false;
            turn(hero, p.face);
            draw(hero);
            onVisit(id);
        }, hurry);
        setGoal(id);
    }

    function tapGround(x, y) {
        const target = nearestOpen(grid, x, y);
        if (!target || !active) return;
        tapMark.style.setProperty('--x', Math.round(target[0]));
        tapMark.style.setProperty('--y', Math.round(target[1]));
        tapMark.hidden = false;
        tapMark.classList.remove('is-on');
        void tapMark.offsetWidth;
        tapMark.classList.add('is-on');
        walkTo(target);
    }
    view.addEventListener('click', (e) => {
        if (!active || e.target.closest('button')) return;
        const [x, y] = pointOf(e);
        const hit = placeAt(x, y);
        if (hit) visit(hit); else tapGround(x, y);
    });
    // with a mouse, the place under the pointer lights up (by its picture, not its box)
    let hovered = null;
    const hover = (id) => {
        if (id === hovered) return;
        hovered = id;
        for (const p of Object.values(places)) p.btn.classList.toggle('is-hover', p.id === id);
        view.style.cursor = id ? 'pointer' : '';
    };
    view.addEventListener('pointermove', (e) => {
        if (e.pointerType !== 'mouse') return;
        const label = e.target.closest('.place-label');
        hover(label ? label.dataset.place : placeAt(...pointOf(e)));
    });
    view.addEventListener('pointerleave', () => hover(null));

    const typing = (e) => /^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName || '') || e.target?.isContentEditable;
    document.addEventListener('keydown', (e) => {
        if (!active || typing(e) || e.altKey || e.ctrlKey || e.metaKey) return;
        if (KEYS[e.key]) {
            e.preventDefault();
            held.add(e.key);
            view.classList.add('uses-keys');
            wake();
        } else if ((e.key === 'Enter' || e.key === ' ' || e.key === 'e' || e.key === 'E') && near && !e.target?.closest?.('button')) {
            e.preventDefault();
            visit(near);
        }
    }, { signal: off.signal });
    document.addEventListener('keyup', (e) => { held.delete(e.key); }, { signal: off.signal });
    window.addEventListener('blur', () => held.clear(), { signal: off.signal });

    // ------------------------------------------------------------ the training ring
    // Three against three would be a heap in a ring this size, so one of each side spars at a time
    // and the fighters change every few seconds.
    const ring = h('div', { class: 'ring-life', 'aria-hidden': 'true' });
    things.append(ring);
    let ringKey = '';
    let ringTimer = 0;
    function setRing({ on = false, mine = [], foes = [] } = {}) {
        const key = JSON.stringify([on, mine, foes]);
        if (key === ringKey) return;
        ringKey = key;
        clearInterval(ringTimer);
        if (!S.places.farm) return;                               // only the outpost has a training ring
        const z = S.places.farm.base + 1;                 // always in front of the ring's own picture
        const stand = (cls, src, [w, ht], [x, y]) => {
            const el = thing('span', cls, [x - w / 2, y - ht], [w, ht], z);
            el.append(pix(src, ''));
            return el;
        };
        const ours = mine.filter((id) => O.minis[id]);
        const theirs = foes.filter((id) => O.minis[id]);
        if (!on || !ours.length || !theirs.length) {
            ring.replaceChildren(...(O.farm.dummySize ? [stand('mini mini--dummy', sprite('dummy'), O.farm.dummySize, O.farm.dummy)] : []));
            return;
        }
        let round = 0;
        const spar = () => {
            const a = ours[round % ours.length];
            const b = theirs[round % theirs.length];
            ring.replaceChildren(
                stand('mini mini--mine', `assets/mini/${a}.png`, O.minis[a], O.farm.duel[0]),
                stand('mini mini--foe', `assets/mini/${b}.png`, O.minis[b], O.farm.duel[1]));
            round++;
        };
        spar();
        ringTimer = setInterval(spar, DUEL_MS);
    }

    resize();
    return {
        el: box,
        /** Whether taps and keys move the hero. Off while a menu is open. */
        setActive(on) {
            active = !!on;
            if (!active) held.clear();
            box.classList.toggle('is-quiet', !active);
            box.inert = !active;                       // nothing behind an open menu can be reached by the keyboard
        },
        /**
         * How each place stands: { [id]: { status, plate } }. `status` is said to a screen reader with
         * the place's name. `plate` is what floats over the place, for the few that show anything:
         * { text } a line of words, { name: true, text } the place's name over them, { head, text } other
         * words over them, { mark } one of MARKS. With `inside`, the words stand in the picture's dark
         * opening instead of over it.
         */
        update(info) {
            for (const p of Object.values(places)) {
                const now = info[p.id] || {};
                const text = now.status || '';
                if (text !== p.said) {                     // asked every second: only what changed is touched
                    p.said = text;
                    p.btn.setAttribute('aria-label', text ? `${p.name}. ${text}` : p.name);
                }
                const plate = now.plate || null;
                const shown = JSON.stringify(plate);
                if (shown === p.shown) continue;
                p.shown = shown;
                p.label.classList.toggle('is-bare', !plate);
                p.label.classList.toggle('place-label--mark', !!plate?.mark);
                // words written in the picture's own dark opening, when the plate asks for it and the place has one
                const inside = !!(plate?.inside && p.inside);
                p.label.classList.toggle('place-label--inside', inside);
                const [x, y] = inside ? p.inside : p.over;
                p.label.style.setProperty('--x', x);
                p.label.style.setProperty('--y', y);
                p.named.textContent = plate?.name ? p.name : plate?.head || '';
                p.status.textContent = plate?.text || '';
                const m = MARKS[plate?.mark];
                p.label.dataset.mark = m ? plate.mark : '';
                p.mark.replaceChildren(...(m ? [h('span', { class: 'strip', style: { '--w': m.size[0], '--h': m.size[1] } }, picture(`assets/icon/mark-${plate.mark}.png`, m.frames, m.ms))] : []));
            }
        },
        setHint(text) {
            if ((text || '') === hint.textContent) return;
            hint.hidden = !text;
            hint.textContent = text || '';
        },
        setRing,
        /** Which place's menu is open: its open picture shows meanwhile. */
        setOpen(id) {
            if (id === openPlace) return;
            for (const key of [openPlace, id]) {
                const p = places[key];
                if (p?.open) p.img.src = art(key === id ? p.open : p.sprite);
            }
            openPlace = id;
        },
        visit,
        /** Stands the hero at a place at once (when a menu was opened some other way than by walking). */
        put(id) {
            const p = places[id];
            if (!p || Math.hypot(p.spot[0] - hero.x, p.spot[1] - hero.y) <= NEAR) return;
            hero.x = p.spot[0];
            hero.y = p.spot[1];
            hero.path = [];
            hero.onArrive = null;
            hero.run = false;
            turn(hero, p.face);
            draw(hero);
            camera();
            nearby();
            tell(Math.round(hero.x), Math.round(hero.y));
        },
        focus(id) { places[id]?.btn.focus({ preventScroll: true }); },
        /** The player's own name and cloak changed. */
        setMe({ name, look }) { dress(hero, name, look); },
        /** The player went away from the game, or came back: the hero shows it as everybody else's does. */
        setAway(away) { rest(hero, away); },
        setPlayers,
        showMoment,
        get near() { return near; },
        get hero() { return { x: hero.x, y: hero.y, moving: hero.moving }; },
        /** The other players as they are drawn: [{ key, name, look, x, y, moving, afk }] */
        get players() { return [...others].map(([key, { actor: a }]) => ({ key, name: a.named.textContent, look: a.look, x: a.x, y: a.y, moving: a.moving, afk: a.away })); },
        stop() {
            clearInterval(idle);
            clearInterval(ringTimer);
            for (const a of actors) clearTimeout(a.saidTimer);
            if (raf) cancelAnimationFrame(raf);
            off.abort();
            watcher?.disconnect();
        },
    };
}
