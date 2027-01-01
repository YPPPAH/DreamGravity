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
import { h, pix, icon, num, onHold, setText } from './dom.js';
import { tr, t as inLang } from '../lang/index.js';
import { CARDS } from '../data/cards.js';
import { HERO } from '../data/hero.js';
import { PLAIN_LOOK } from '../game/profile.js';
import { HERO_VARS, dressSheet, heroSheet, isTall, wearing } from './hero.js';
import { makeGrid, findPath, nearestOpen, nearestReachable } from './path.js';
import { TEST, now } from './platform.js';
import { actionOf, is as keyIs } from './keys.js';
import { moveMode, onMoveMode, pushOf, SLOWEST } from './moving.js';
import { nightLayer } from './night.js';
import { every } from './clock.js';
import { PETS, PET_FRAME, PET_FEET, PET_POSES, PET_VIEWS } from '../data/pets.js';
import { readPetWord } from '../game/pets.js';
import { petSheet, petFrame, petMark } from './pets.js';
import { GIANT_ID, GIANT_SIZE } from '../game/giant.js';
import { shownBadge, plateSrc } from './badges.js';

const SPEED = 80 * (TEST ? 8 : 1);      // art pixels a second (the walk-through hurries)
const RUN = 2.2;                        // how much faster the hero goes when its goal is tapped a second time
const STEP_MS = 95;                     // how long one walking frame shows
// the Giant's Crown over a holder's head (js/game/giantrelics.js; assets/world/giant-crown.png, tools/art/giantrelics.py): its
// size in art pixels; it floats where the name would sit, and the name goes up over it
const CROWN_ART = [10, 7];
const IDLE_MS = 560;                    // how long one standing frame shows
const DUEL_MS = 3200;                   // how long one pair spars in the training ring
const NEAR = 13;                        // this close to a place's spot counts as standing at it
const PLATE_PX = 36;                    // screen pixels kept free above the top places for their name plates
const CORNER = [58, 106];                // screen pixels at the top right of the view: the bell and Write-to-us buttons (css/river.css .inbox, css/feedback.css .msg)
const SLACK = 2;                        // a tap this many art pixels beside a place's picture still counts
const KEY_TELL_MS = 700;                // walking with the keys, the others are told where the hero is this often
const MOMENT_MS = 3200;                 // how long a picture stays over a player's head
const SAY_MS = 6000;                    // and a chat line
const ACT_MS = TEST ? 60 : 520;         // a fight on the map: how long each move shows
const END_MS = TEST ? 200 : 900;        // ... and how long its end stays before it clears (what it gave is shown at once: onEnd)
const BUBBLE_MS = TEST ? 5000 : 3600;   // how long a loot bubble stays (the walk-through looks at it)
const MOMENTS = { pack: 'pack', boss: 'elder', perfect: 'star', fish: 'fish', treasure: 'crown', shake: 'type-plant', fight: 'dmg', wave: 'wave', heart: 'heart', gem: 'type-gem' };       // what happened -> the icon shown for it
// Where another player is drawn who stands at a spot: a step to one side of it, and a little up or
// down so the names do not cover each other. A crowd at the cave is a group, not a pile, and nobody
// stands inside the hero, who is always exactly on the spot. Each takes the first step in ASIDE where
// their name is clear of everybody else's (NAME), so a few at one spot stand round it, not on each other.
const OVERLAP = 8;                      // closer than this to someone else, another player is drawn a step aside
const ASIDE = [[1.1, 0], [-1.1, 0], [0.55, 1.1], [-0.55, 1.1], [0.6, -1], [-0.6, -1], [0, 2.1], [1.65, 1.1]];   // (in names: NAME at the scale, a body's size at least)
const NAME = [76, 36];                  // screen pixels a name takes, across and up (a long one, with "AFK" over it): two closer than this cover each other
const BODY = [24, 10];                  // art pixels: a step aside is never less than this (a big scale's names are small next to the bodies)
/**
 * Where a player is drawn who would stand on someone else at (x, y): the first step aside where their name is clear of
 * the names of those drawn at `drawn` ([x, y] each), at the scale `k` (screen pixels to an art pixel). `open(x, y)`: the
 * nearest open point to it, or null. None clear: the step `pick` falls on (each player one of their own).
 */
export function stepAside(x, y, drawn, k, open, pick = 0) {
    const box = [NAME[0] / k, NAME[1] / k];
    const step = [Math.max(box[0], BODY[0]), Math.max(box[1], BODY[1])];
    const aside = ASIDE.map(([sx, sy]) => [x + Math.round(sx * step[0]), y + Math.round(sy * step[1])]);
    for (const [ax, ay] of aside) {
        const at = open(ax, ay);
        if (at && !drawn.some((d) => Math.abs(d[0] - at[0]) < box[0] && Math.abs(d[1] - at[1]) < box[1])) return at;
    }
    return open(...aside[pick % aside.length]);
}
// the walking actions (their keys are the player's: js/ui/keys.js)
const MOVES = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] };
const sprite = (name) => `assets/world/${name}.png`;
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

/** A thing drawn at a place in the world: `--x --y --w --h` are read by css/world.css. */
function thing(tag, cls, [x, y], [w, ht], z, attrs = {}) {
    return h(tag, { class: `thing ${cls}`, ...attrs, style: { '--x': x, '--y': y, '--w': w, '--h': ht, 'z-index': Math.round(z) } });
}

/** A picture that may be a strip of frames side by side. */
// The marks that can float over a place (drawn by tools/art/icons.py, MARKS there): a strip of frames,
// each `size` pixels, shown `ms` long.
const MARKS = { fight: { size: [17, 16], frames: 4, ms: 170 }, sleep: { size: [20, 15], frames: 4, ms: 520 }, alert: { size: [9, 16], frames: 4, ms: 150 }, new: { size: [15, 15], frames: 4, ms: 220 } };

function picture(src, frames = 1, ms = 0) {
    const img = pix(src, '');
    if (frames > 1) {
        img.style.width = `${frames * 100}%`;
        img.style.animation = `strip-run ${frames * ms}ms steps(${frames}) infinite`;
    }
    return img;
}

/**
 * @param {object} o
 * @param {object} [o.scene]   the place to walk around in: the outpost (js/data/outpost.js) or one shaped like it.
 *        Its pictures are in assets/<scene.dir>/ ('world' when it names none); `scene.ground`, `scene.front` and
 *        `scene.tile` (what fills the screen round it) name pictures of their own. A scene with a `view` is shown
 *        at the scale that fits that much of it, and the view follows the hero; the others show all of their `core`.
 * @param {(id: string, at: number[]) => void} o.onVisit   the hero has walked to a place (`at`: the spot they stand at)
 * @param {(x: number, y: number, run: boolean) => void} [o.onGo]   the hero sets off for (x, y), or is put there
 * @param {{ name: string, look: string, hat?: string }} [o.me]   the player's name, cloak and hat
 * @param {boolean} [o.snow]   snow falls over it (winter, outdoors)
 * @param {(key: string) => boolean} [o.onPlayer]   another player was tapped: true when that was used (a snowball thrown)
 * @param {(key: string, x: number, y: number) => void} [o.onMenu]   a player was right-clicked (or pressed long): their key ('me': the hero), where on the screen
 * @param {() => number} [o.pace]   how much faster the hero walks everywhere now (the Swift Boots: js/ui/boots.js), asked at each step
 */
/** The winter snow's three layers, far to near: a tile's width and height (px), and how long it takes to drift one
 *  tile right and to fall one (ms; 0: no drift). Its pictures: tools/art/snowfall.py. */
const SNOW = [[223, 241, 0, 10000], [283, 307, 20000, 6667], [353, 379, 20000, 6667]];

export function createWorld({ scene: S = O, onVisit, onFenced = () => {}, onGo = () => {}, onPlayer = () => false, onMenu = () => {}, snow = false, night = false, me = { name: '', look: PLAIN_LOOK }, onAnimal: tapAnimal = null, onAnimalMenu = () => {}, pace = () => 1 }) {
    // (a picture of the scene's own folder; 'mine/rope': another's, the Deep's way out being the mine's rope)
    const art = (name) => (name.includes('/') ? `assets/${name}.png` : `assets/${S.dir || 'world'}/${name}.png`);
    const off = new AbortController();            // ends everything this world listens to outside itself (see stop)
    const grid = makeGrid(S);
    // A fight's ring (fence): while one is on, the hero keeps inside it, { at, r: [rx, ry] } (an oval), or
    // null. The hero walks on `walk`, the grid with the ring's outside closed; the others walk on `grid`.
    let fenced = null;
    const inRing = (x, y) => !fenced || ((x - fenced.at[0]) / fenced.r[0]) ** 2 + ((y - fenced.at[1]) / fenced.r[1]) ** 2 <= 1;
    // more ground closed for a while by what stands on it now (the mine's rock: js/ui/mine.js setBlocked): (x, y) => true where closed
    let blocked = null;
    // how much faster the hero walks where they are (the mine's rails: js/ui/mine.js setFaster): (x, y) => a factor
    let faster = null;
    // ... times how much faster they walk everywhere (`pace`: the Swift Boots). Another player walks as fast as they said
    // with their walk (`a.pace`, js/ui/lobby.js), so that their figure keeps up with them
    const paceAt = (a) => (a === hero ? (faster ? faster(a.x, a.y) || 1 : 1) * pace() : a.pace || 1);
    const freeAt = (x, y) => inRing(x, y) && !blocked?.(x, y);
    const walk = { ...grid, open: (cx, cy) => grid.open(cx, cy) && freeAt(...grid.centre(cx, cy)), openAt: (x, y) => grid.openAt(x, y) && freeAt(x, y) };
    const [W, H] = S.size;
    const fh = HERO.head;               // (how tall the character stands, its hair aside)
    const calm = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

    const things = h('div', { class: 'world-things' });
    const labels = h('div', { class: 'world-labels' });
    const tags = h('div', { class: 'world-tags', 'aria-hidden': 'true' });        // the players' names, over everything else in the world
    const tapMark = h('span', { class: 'tapmark', hidden: true, 'aria-hidden': 'true' });
    const ringEl = h('canvas', { class: 'fight-ring', hidden: true, 'aria-hidden': 'true' });
    const world = h('div', { class: 'world', style: { '--W': W, '--H': H, ...HERO_VARS } },
        pix(art(S.ground || 'ground'), '', 'world-ground'), ringEl, things, tapMark, pix(art(S.front || 'front'), '', 'world-front'), labels, tags);
    // how many players are in the outpost; it shows only when somebody else is
    const crowd = h('p', { class: 'world-crowd', hidden: true });
    // a small tag in the view's top corner, of what is on in this place now (night life: js/ui/forest.js)
    const badge = h('p', { class: 'world-badge', hidden: true });
    const snowEl = snow ? h('div', { class: 'snowfall', 'aria-hidden': 'true' }, ...SNOW.map((_, i) => h('i', { class: `snow-${i + 1}` }))) : null;
    const view = h('div', { class: 'worldview' }, world, crowd, badge, snowEl);
    if (S.tile) view.style.backgroundImage = `url('${art(S.tile)}')`;
    const box = h('div', { class: 'worldbox' }, view);

    let k = 3;                           // screen pixels per art pixel
    let active = true;                   // taps and keys move the hero (off while a menu is open)
    let near = null;                     // the place the hero is standing at
    const notes = new Map();             // the pinned notes over places (setNotes): id -> { el, title, text, tone, x, off, w, h, below, shift, y }
    let across = [0, 0];                 // the part of the world in view across, [left, width] (camera(): the notes keep inside it)
    let seen = [0, 0, 1, 1];             // and all of it: [left, top, width, height] (camera(): a shooting star crosses it)
    let openPlace = null;
    const held = new Set();              // walking actions held down (up, down, left, right)
    let drag = null;                     // a press held and dragged on the ground: the hero walks toward it ({ id, x0, y0, cx, cy, on })
    let draggedAt = -1e9;                // when a drag ended (the click that ends it is not a tap)
    let mode = moveMode();               // how a press walks the hero (Settings, Moving: js/ui/moving.js): 'tap', 'drag', 'stick'
    let pad = null;                      // a stick pushed (a drag in 'drag', the joystick in 'stick'): [dx, dy] of length 0..1
    const actors = [];

    // ------------------------------------------------------------ night (outdoors: js/ui/night.js)
    let nightEl = null;                 // { layers, cover } (js/ui/night.js nightLayer)
    let nightOn = false;
    /** The picture a place is drawn with now: its night one at night, else its own. */
    const lookOf = (id) => { const p = S.places[id]; return nightOn && p.night ? p.night : p.sprite; };
    function redraw() {
        for (const id of Object.keys(S.places)) {
            if (!places[id] || !S.places[id].night) continue;
            const want = lookOf(id);
            if (places[id].sprite !== want) {
                // (only its own picture may be a strip: a night picture is one frame)
                const p = S.places[id], f = want === p.sprite ? p.frames || 1 : 1;
                places[id].frames = f;
                places[id].img.style.width = f > 1 ? `${f * 100}%` : '';
                places[id].img.style.animation = f > 1 ? `strip-run ${f * p.ms}ms steps(${f}) infinite` : 'none';
                places[id].sprite = want;
                places[id].img.src = art(want);
            }
        }
    }
    /** Night falls, or day comes: the dark layer with its lights, and the places that look other at night. */
    function setNight(on) {
        on = !!on;
        if (on === nightOn) return;
        nightOn = on;
        if (on && !nightEl) { nightEl = nightLayer(S, art); for (const c of nightEl.layers) world.insertBefore(c, labels); }
        if (nightEl) for (const c of nightEl.layers) c.hidden = !on;
        shade();
        view.classList.toggle('is-night', on);
        redraw();
    }
    /** At night, whoever stands in front of lit windows and bulbs hides them: their pictures, as they are now. */
    function shade() {
        if (!nightOn || !nightEl) return;
        const ready = (img) => img.width > 0 && img.complete !== false;                // (a canvas always is)
        const list = [];
        for (const a of actors) {
            if (a.at && ready(a.sheet)) {
                const w = (a.sheet.naturalWidth || a.sheet.width) / Number(world.style.getPropertyValue('--cols'));
                const ht = (a.sheet.naturalHeight || a.sheet.height) / Number(world.style.getPropertyValue('--rows'));
                list.push({ x: a.at[0], y: a.at[1], w, h: ht, z: Math.round(a.y), key: `${a.look}:${a.cell}:${a.flip}`, draw(g) {
                    if (a.flip) { g.translate(w, 0); g.scale(-1, 1); }
                    g.drawImage(a.sheet, a.cell[0] * w, a.cell[1] * ht, w, ht, 0, 0, w, ht);
                } });
            }
            const b = a.pet, pic = b?.el.firstChild;
            if (b && !b.el.hidden && ready(pic)) {
                const turned = b.el.classList.contains('is-turned');
                list.push({ x: Math.round(b.x - b.w / 2), y: Math.round(b.y - b.h), w: b.w, h: b.h, z: Math.round(b.y), key: `${b.id}:${turned}`, draw(g) {
                    if (turned) { g.translate(b.w, 0); g.scale(-1, 1); }
                    g.drawImage(pic, 0, 0, b.w, b.h);
                } });
            }
            const m = a.animal;                  // (the pet shop's pet: js/ui/pets.js draws its sheet)
            if (m && !m.el.hidden) {
                const [AW, AH] = PET_FRAME;
                const [col, row] = [PET_POSES.indexOf(m.pose), Math.max(0, PET_VIEWS.indexOf(m.dir))];
                const [ax, ay] = [Math.round(m.x - AW / 2), Math.round(m.y - PET_FEET)];
                list.push({ x: ax, y: ay, w: AW, h: AH, z: Math.round(m.y), key: `${m.key}:${m.pose}:${m.dir}:${m.flip}`, draw(g) {
                    if (m.flip) { g.translate(AW, 0); g.scale(-1, 1); }
                    g.drawImage(m.sheet, col * AW, row * AH, AW, AH, 0, 0, AW, AH);
                } });
            }
        }
        nightEl.cover(list);
    }

    // ------------------------------------------------------------ places, scenery, labels
    const places = {};
    for (const [id, p] of Object.entries(S.places)) {
        const img = picture(art(p.sprite), p.frames, p.ms);
        const btn = thing('button', 'place', p.at, p.size, p.base, { type: 'button', data: { place: id, name: p.name }, 'aria-label': p.name });
        img.addEventListener('error', () => btn.classList.add('is-missing'));
        img.addEventListener('load', () => { places[id].solid = solidPixels(img, places[id].frames ?? p.frames); });
        // a picture that moves is a strip seen through a window one frame wide; the window is what lights up
        btn.append(p.frames > 1 ? h('span', { class: 'strip' }, img) : img);
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            if (e.detail === 0) { visit(id); return; }             // pressed with the keyboard
            if (justDragged() || committed) return;
            // A button is a box, but a picture is not: a tap on the empty corner of a place's box
            // belongs to whatever is really drawn there, or to the ground.
            const [x, y] = pointOf(e);
            for (const fn of firstTaps.values()) if (fn(x, y)) return;          // (fishing first: the Lake's rod reaches over the water)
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
    const shakeable = new Map();         // 'kind:x,y' (its foot) -> { el, at, size }: the props that can be shaken (js/ui/forage.js)
    const whens = [];                    // [{ el, when }]: props shown only while their `when` is on (setWhen: the museum's finds)
    for (const p of S.props) {
        const el = thing('span', `prop ${p.frames > 1 ? 'strip' : ''}`.trim(), p.at, p.size, p.base, { 'aria-hidden': 'true' });
        if (p.when) {                    // (its picture is fetched only once it shows: a room may have a hundred of them)
            el.hidden = true;
            whens.push({ el, when: p.when, src: art(p.sprite), frames: p.frames, ms: p.ms });
        } else el.append(picture(art(p.sprite), p.frames, p.ms));
        things.append(el);
        if (p.shake) shakeable.set(`${p.shake}:${p.at[0] + Math.floor(p.size[0] / 2)},${p.base}`, { el, at: p.at, size: p.size });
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
            if (p.gone) continue;                          // (a place not there now: the Christmas present out of its days)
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
        const sheet = heroSheet(actorLook);
        const clip = h('span', { class: 'actor-clip' }, sheet);
        const el = h('span', { class: `actor actor--${kind}`, 'aria-hidden': 'true' }, pix(sprite('shadow'), '', 'actor-shadow'), clip);
        // the name goes with the actor, and so does what is shown over its head for a moment
        const said = h('span', { class: 'nametag-said', hidden: true });
        const named = h('span', { class: 'nametag-name', translate: 'no' }, name);       // (a player's name: as they wrote it, in any language)
        // away from the game: "AFK" and three z's that drift up, one after another
        const afk = h('span', { class: 'nametag-afk', hidden: true }, 'AFK ', h('span', { class: 'zzz' }, h('i', null, 'z'), h('i', null, 'z'), h('i', null, 'z')));
        // the badge worn by the name (js/ui/badges.js): its plate, left of it
        const badge = h('img', { class: 'pix nametag-badge', alt: '', draggable: 'false', hidden: true });
        const tag = h('span', { class: `nametag nametag--${kind}` }, said, afk, h('span', { class: 'nametag-row' }, badge, named));
        const actor = { el, clip, sheet, tag, said, afk, named, badge, badgeId: null, look: actorLook, tall: isTall(actorLook), x, y, dir: 'down', flip: false, away: false, path: [], moving: false, run: false, frame: 0, frameAt: 0, onArrive: null, saidTimer: 0 };
        el.classList.toggle('is-tall', actor.tall);
        things.append(el);
        tags.append(tag);
        actors.push(actor);
        draw(actor);
        return actor;
    }

    function dropActor(a) {
        clearTimeout(a.saidTimer);
        clearTimeout(a.auraTimer);
        clearTimeout(a.drinkTimer);
        clearTimeout(a.hicTimer);
        a.pet?.el.remove();
        if (a.animal) { clearTimeout(a.animal.sitTimer); a.animal.el.remove(); }
        a.el.remove();
        a.tag.remove();
        actors.splice(actors.indexOf(a), 1);
    }

    /** The badge an actor wears by their name (an id: js/game/sheet.js BADGES), or none: its plate shows left of the name. */
    function setBadge(a, id) {
        id = shownBadge(id);
        if (a.badgeId === id) return;
        a.badgeId = id;
        a.badge.hidden = !id;
        if (id) a.badge.src = plateSrc(id);
        else a.badge.removeAttribute('src');
        a.tag.classList.toggle('has-badge', !!id);
    }

    function dress(a, name, actorLook) {
        if (a.look !== actorLook) { a.look = actorLook; a.tall = isTall(actorLook); a.el.classList.toggle('is-tall', a.tall); dressSheet(a.sheet, actorLook); placeCrown(a); draw(a); }
        if (a.named.textContent !== name) a.named.textContent = name;
    }

    /** The row of an actor's frame the name sits on (its bottom): over the hair, or over a hat; `head` above the feet. */
    const nameRow = (a) => HERO.head + (a.tall ? HERO.tall : 0) + (a.look.includes('-') ? 5 : 3);
    /** Puts an actor's crown where its name would sit, over the hair or the hat (its look may have changed). */
    function placeCrown(a) {
        if (a.crown) a.crown.style.setProperty('--top', HERO.feet[1] - nameRow(a) - CROWN_ART[1]);
    }
    /**
     * The Giant's Crown over an actor's head (`on`: its player holds it, js/game/giantrelics.js): a small gold crown that
     * floats where the name would sit, the name going up over it. Seen on every map, by the holder too.
     */
    function setCrown(a, on) {
        on = on === true;
        if (!!a.crown === on) return;
        if (on) {
            a.crown = h('span', { class: 'actor-crown' }, pix('assets/world/giant-crown.png', ''));
            a.el.append(a.crown);
            placeCrown(a);
        } else {
            a.crown.remove();
            a.crown = null;
        }
        draw(a);
    }

    /**
     * A fire of gold round an actor until `until` (ms, the game's clock): a treasure found in the last hour.
     * 0 (or a time past) puts it out. Drawn behind the actor's picture (assets/world/aura.png, tools/art/aura.py).
     */
    function setAura(a, until) {
        const on = Number.isFinite(until) && until > now();
        if (a.auraUntil === (on ? until : 0)) return;
        a.auraUntil = on ? until : 0;
        clearTimeout(a.auraTimer);
        if (!on) { a.aura?.remove(); a.aura = null; return; }
        if (!a.aura) { a.aura = h('span', { class: 'actor-aura' }); a.el.insertBefore(a.aura, a.clip); }
        a.auraTimer = setTimeout(() => setAura(a, 0), Math.min(until - now(), 2 ** 31 - 1));
    }

    /**
     * A drink from the casino's bar in an actor's hand until `drink.until` (null: none): bubbles rise from it,
     * and now and then a hiccup ("hic!" over the head, a little hop). Just for fun: every game draws its
     * own hiccups (assets/casino/drink-<id>-held.png, tools/art/casinogames.py glass_held).
     */
    /** Something the hero carries in hand while shopping (`kind`: an icon's name, 'basket'), or nothing. */
    function setCarry(a, kind) {
        if ((a.carryKind || null) === (kind || null)) return;
        a.carryKind = kind || null;
        if (!kind) { a.carry?.remove(); a.carry = null; return; }
        if (!a.carry) { a.carry = h('span', { class: 'actor-carry' }, pix('', '', 'actor-carry-pic')); a.el.append(a.carry); }
        a.carry.firstChild.src = `assets/icon/${kind}.png`;
        a.carry.dataset.dir = a.dir;
        a.carry.classList.toggle('is-flipped', a.flip);
    }
    function setDrink(a, drink) {
        const on = !!drink && /^[a-z]{1,16}$/.test(drink.id) && Number.isFinite(drink.until) && drink.until > now();
        const key = on ? `${drink.id}:${drink.until}` : '';
        if (a.drinkKey === key) return;
        a.drinkKey = key;
        clearTimeout(a.drinkTimer);
        clearTimeout(a.hicTimer);
        if (!on) { a.drink?.remove(); a.drink = null; return; }
        if (!a.drink) {
            a.drink = h('span', { class: 'actor-drink' }, pix('', '', 'actor-drink-glass'), h('i'), h('i'), h('i'));
            a.el.append(a.drink);
            a.drinkDir = '';
        }
        a.drink.firstChild.src = `assets/casino/drink-${drink.id}-held.png`;
        a.drinkTimer = setTimeout(() => setDrink(a, null), Math.min(drink.until - now(), 2 ** 31 - 1));
        const hic = () => {
            a.hicTimer = setTimeout(() => {
                if (!a.drink) return;
                if (!a.hic) { a.hic = h('span', { class: 'nametag-hic' }, 'hic!'); a.tag.append(a.hic); }
                a.el.classList.remove('is-hic');
                a.hic.classList.remove('is-on');
                void a.el.offsetWidth;                               // (the hop and the word, from the start again)
                a.el.classList.add('is-hic');
                a.hic.classList.add('is-on');
                hic();
            }, TEST ? 2 ** 31 - 1 : 12000 + Math.random() * 26000);
        };
        hic();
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
        const col = (a.moving ? HERO.walk : HERO.idle)[a.frame % (a.moving ? HERO.walk : HERO.idle).length];
        const row = Math.max(0, HERO.rows.indexOf(a.dir));
        a.sheet.style.left = `${-col * 100}%`;
        a.sheet.style.top = `${-row * 100}%`;
        a.cell = [col, row];
        a.at = [Math.round(a.x) - HERO.feet[0], Math.round(a.y) - HERO.feet[1]];          // (its picture's corner)
        a.clip.classList.toggle('is-flipped', a.flip);
        if (a.drink && a.drinkDir !== `${a.dir}${a.flip}`) { a.drinkDir = `${a.dir}${a.flip}`; a.drink.dataset.dir = a.dir; a.drink.classList.toggle('is-flipped', a.flip); }
        if (a.carry) { a.carry.dataset.dir = a.dir; a.carry.classList.toggle('is-flipped', a.flip); }
        a.el.style.transform = `translate3d(${a.at[0] * k}px, ${a.at[1] * k}px, 0)`;
        a.el.style.zIndex = String(Math.round(a.y));
        // in tall grass (the Forest's): a strip of it over the feet only, the grass itself lying under the players
        const deep = !!grassOver && !!inGrass?.(a.x, a.y);
        if (deep && !a.grass) { a.grass = pix(grassOver, '', 'actor-grass'); a.el.append(a.grass); }
        if (a.grass) a.grass.hidden = !deep;
        a.tag.style.transform = `translate3d(${Math.round(a.x) * k}px, ${(Math.round(a.y) - nameRow(a) - (a.crown ? CROWN_ART[1] + 1 : 0)) * k}px, 0) translate(-50%, -100%)`;      // (over the hair, or over a hat; over the Giant's Crown)
    }

    function face(a, dx, dy) {
        if (Math.abs(dx) > Math.abs(dy)) { a.dir = 'side'; a.flip = dx < 0; }
        else if (dy !== 0) { a.dir = dy > 0 ? 'down' : 'up'; a.flip = false; }
    }

    /** Moves an actor for `dt` seconds. @returns whether it is still on its way */
    function step(a, dt, t) {
        let moved = false;
        const pull = a === hero && active && !rooted && !committed && !held.size ? (pad || steer()) : null;
        if (a === hero && (held.size || pull) && active && !rooted && !committed) {
            // walking with the keys, or toward a held press: slide along whatever is in the way
            let dx = 0;
            let dy = 0;
            for (const move of held) { dx += MOVES[move][0]; dy += MOVES[move][1]; }
            if (pull) [dx, dy] = pull;
            if (dx || dy) {
                const len = Math.hypot(dx, dy);
                // (a stick: as fast as it is pushed, from SLOWEST of the pace to all of it: js/ui/moving.js)
                const fast = pull && pull === pad ? Math.max(SLOWEST, Math.min(1, len)) : 1;
                const nx = a.x + dx / len * SPEED * fast * paceAt(a) * dt;
                const ny = a.y + dy / len * SPEED * fast * paceAt(a) * dt;
                a.path = [];
                a.onArrive = null;
                a.run = false;
                setGoal(null);
                face(a, dx, dy);
                if (walk.openAt(nx, ny)) { a.x = nx; a.y = ny; moved = true; }
                else if (walk.openAt(nx, a.y)) { a.x = nx; moved = true; }
                else if (walk.openAt(a.x, ny)) { a.y = ny; moved = true; }
                else {
                    // a jagged edge (a river's bank) catches both slides: turn a little either way, up to
                    // almost square to the way pressed, and go along it rather than stop dead
                    const d = SPEED * fast * paceAt(a) * dt;
                    const base = Math.atan2(dy, dx);
                    for (const turn of [.4, -.4, .8, -.8, 1.2, -1.2, 1.5, -1.5]) {
                        const tx = a.x + Math.cos(base + turn) * d;
                        const ty = a.y + Math.sin(base + turn) * d;
                        if (walk.openAt(tx, ty)) { a.x = tx; a.y = ty; moved = true; break; }
                    }
                }
                keysMoved = keysMoved || moved;
            }
        } else if (a.path.length) {
            let left = SPEED * (a.run ? RUN : 1) * paceAt(a) * dt;
            while (left > 0 && a.path.length) {
                const [tx, ty] = a.path[0];
                const d = Math.hypot(tx - a.x, ty - a.y);
                if (d > 0.01) face(a, tx - a.x, ty - a.y);
                if (d <= left) { a.x = tx; a.y = ty; left -= d; a.path.shift(); }
                else { a.x += (tx - a.x) / d * left; a.y += (ty - a.y) / d * left; left = 0; }
            }
            moved = true;
        }
        if (!moved && a.rest && !a.path.length) turn(a, a.rest);        // (come to a stop where it faces a way: at a fishing spot)
        if (moved !== a.moving) { a.moving = moved; a.frame = 0; a.frameAt = t; }
        else if (moved && t - a.frameAt >= STEP_MS / (a.run ? 1.5 : 1)) { a.frame++; a.frameAt = t; }
        draw(a);
        if (moved && a === hero) { onHeroStep?.(a.x, a.y); if (flies.size) flyStep(a.x, a.y); if (lives.size) lifeStep(a.x, a.y); }
        if (!moved && a.onArrive && !a.path.length) {
            const done = a.onArrive;
            a.onArrive = null;
            done();
        }
        return moved;
    }

    let inGrass = null, grassOver = '';  // where the tall grass grows ((x, y) -> truthy), and the picture of its strip over the feet
    let onHeroStep = null;               // told each step the hero takes: (x, y) of their feet (the Forest's tall grass)
    const flies = new Map();             // the fireflies out at night (setFireflies): key -> { el, x, y, hit }
    const lives = new Map();             // night life's own out (setNightThings): key -> { el, x, y, reach, hit }
    const hero = makeActor(wearing(me.look, me.hat), S.spawn, me.name, 'me');
    setAura(hero, me.aura);
    setDrink(hero, me.drink);
    setBadge(hero, me.badge);
    setCrown(hero, me.crown);

    // ------------------------------------------------------------ other players
    const others = new Map();            // key -> { actor, n }: n counts the player's moves (see js/ui/lobby.js)

    /** The spots of places that have one for each of several players (the Lake's fishing). */
    const shared = Object.values(places).flatMap((q) => (q.spots ? [q.spot, ...q.spots].map((at) => ({ q, at })) : []));
    function beside(key, x, y, fishing = false) {
        if (shared.some(({ at }) => Math.hypot(at[0] - x, at[1] - y) < 2)) return [x, y];      // (one of several spots: just there, each has room)
        if (fishing) return [x, y];                     // (a rod in hand is drawn where they stand: they stand by it, not a step off)
        // where they really are, as on every other screen; only one who would stand on the hero or on
        // another player (where each stands or walks to) steps aside, so the two are not drawn as one
        const rest = [...others].filter(([k]) => k !== key).map(([, o]) => o);
        const taken = [told, ...rest.map((o) => o.at)];
        if (!taken.some((t) => Math.hypot(t[0] - x, t[1] - y) < OVERLAP)) return [x, y];
        // a step aside where the name is clear of the hero's and of the others' (where they are drawn)
        const drawn = [told, ...rest.map((o) => o.drawn || o.at)];
        return stepAside(x, y, drawn, k, (ax, ay) => nearestOpen(grid, ax, ay), hashSeed('aside', key)) || nearestOpen(grid, x, y) || S.spawn;
    }

    /** A player who has come to a place looks at it, as the hero does. */
    function settle(a, x, y) {
        const p = Object.values(places).find((q) => Math.hypot(q.spot[0] - x, q.spot[1] - y) <= NEAR)
            || shared.find(({ at }) => Math.hypot(at[0] - x, at[1] - y) < 2)?.q;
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
            const fishing = !!p.rod;
            const at = beside(p.key, p.x, p.y, fishing);
            let o = others.get(p.key);
            if (!o) {
                // somebody new is simply there: nobody saw them walk in
                o = { actor: makeActor(wearing(p.look, p.hat), at, p.name, 'other'), n: p.n, at: [p.x, p.y], drawn: at, fishing };
                others.set(p.key, o);
                settle(o.actor, p.x, p.y);
                rest(o.actor, p.afk);
                setPet(o.actor, p.pet);
                setAnimal(o.actor, p.animal);
                setAura(o.actor, p.aura);
                setDrink(o.actor, p.drink);
                setBadge(o.actor, p.badge);
                setCrown(o.actor, p.crown);
                continue;
            }
            dress(o.actor, p.name, wearing(p.look, p.hat));
            rest(o.actor, p.afk);
            setPet(o.actor, p.pet);
            setAnimal(o.actor, p.animal);
            setAura(o.actor, p.aura);
            setDrink(o.actor, p.drink);
            setBadge(o.actor, p.badge);
            setCrown(o.actor, p.crown);
            // (one who starts fishing where they were drawn a step aside steps back onto their spot, by their rod)
            if (o.n === p.n && o.fishing === fishing) continue;
            o.n = p.n;
            o.fishing = fishing;
            o.at = [p.x, p.y];
            o.drawn = at;
            const a = o.actor;
            a.pace = p.pace > 0 ? p.pace : 1;               // (as fast as they walk: the Swift Boots worn, js/ui/lobby.js)
            send(a, at, p.run, () => { a.run = false; settle(a, p.x, p.y); });
        }
        for (const [key, o] of others) {
            if (here.has(key)) continue;
            dropActor(o.actor);
            others.delete(key);
        }
        world.classList.toggle('has-others', others.size > 0);
        crowd.hidden = !others.size;
        setText(crowd, `${others.size + 1} here`);
        crowd.title = tr(`${others.size + 1} players are here right now`);
    }

    /** Shows a picture over a player's head for a moment: they opened a pack, beat a boss, found a perfect card, caught something at the Lake, shook a tree. */
    function showMoment(key, what) {
        const a = key === 'me' ? hero : others.get(key)?.actor;          // ('me': a wave or a heart of this player's own, seen by them too)
        if (!a || !MOMENTS[what]) return;
        a.said.replaceChildren(icon(MOMENTS[what], ''));
        a.said.classList.remove('nametag-said--chat');
        a.tag.classList.remove('is-saying');
        a.said.hidden = false;
        a.said.classList.remove('is-on');
        void a.said.offsetWidth;
        a.said.classList.add('is-on');
        clearTimeout(a.saidTimer);
        a.saidTimer = setTimeout(() => { a.said.hidden = true; }, MOMENT_MS);
    }

    /** A chat line over a player's head ('me': this player) for a few seconds, a speech bubble. */
    function say(key, text) {
        const a = key === 'me' ? hero : others.get(key)?.actor;
        if (!a) return;
        a.said.replaceChildren(h('span', { class: 'said-text', translate: 'no' }, text), h('span', { class: 'said-tail' }));        // (text, never markup; as they typed it)
        a.said.classList.add('nametag-said--chat');
        a.tag.classList.add('is-saying');           // (the hero's own shows too when nobody else is here)
        a.said.hidden = false;
        a.said.classList.remove('is-on');
        void a.said.offsetWidth;
        a.said.classList.add('is-on');
        clearTimeout(a.saidTimer);
        a.saidTimer = setTimeout(() => { a.said.hidden = true; a.said.classList.remove('nametag-said--chat'); a.tag.classList.remove('is-saying'); }, SAY_MS);
    }

    // A tab that was out of sight draws nothing meanwhile: back on screen, everybody is where they have got to.
    document.addEventListener('visibilitychange', () => {
        if (document.hidden) return;
        for (const { actor: a } of [...others.values(), ...folks.values()]) {
            if (!a.path.length) continue;
            [a.x, a.y] = a.path.at(-1);
            a.path = [];
        }
        wake();
    }, { signal: off.signal });

    // ------------------------------------------------------------ people of a room who stay at their place
    // (the museum's visitors: no name over them, a look the room chooses; they do not walk)
    const guests = new Map();            // key -> actor
    /** [{ key, look, x, y, face }]: who stands where (x, y: their feet); anyone left out goes. */
    function setGuests(list) {
        const keep = new Set();
        for (const g of list) {
            keep.add(g.key);
            let a = guests.get(g.key);
            if (!a) guests.set(g.key, (a = makeActor(g.look, [g.x, g.y], '', 'guest')));
            else dress(a, '', g.look);
            a.x = g.x;
            a.y = g.y;
            turn(a, g.face || 'down');
            draw(a);
        }
        for (const [key, a] of guests) if (!keep.has(key)) { dropActor(a); guests.delete(key); }
    }

    // ------------------------------------------------------------ the townsfolk (js/ui/folk.js): people of the town who
    // stroll from spot to spot, a mark over their name when they have a job for the player, tapped to be talked to
    const folks = new Map();             // key -> { actor, mark, at, markOf }
    /** [{ key, name, look, x, y, mark ('ask', 'quest', 'done', a mood, null), pace }]: where each is going (x, y: their
     *  feet; one new is just there); anyone left out goes. (Only the name over them, the owner: no trade shown on hover.) */
    function setFolk(list) {
        const keep = new Set();
        for (const f of list) {
            keep.add(f.key);
            let o = folks.get(f.key);
            if (!o) {
                const actor = makeActor(f.look, [f.x, f.y], f.name, 'folk');
                const mark = h('span', { class: 'folk-mark', hidden: true });
                actor.tag.prepend(mark);
                o = { actor, mark, at: [f.x, f.y], markOf: null };
                folks.set(f.key, o);
                turn(actor, 'down');
                draw(actor);
            } else if (o.at[0] !== f.x || o.at[1] !== f.y) {
                o.at = [f.x, f.y];
                const a = o.actor;
                a.pace = f.pace > 0 ? f.pace : 0.5;
                send(a, o.at, false, () => { turn(a, 'down'); draw(a); });
            }
            if (o.markOf !== (f.mark || null)) {
                o.markOf = f.mark || null;
                o.mark.hidden = !f.mark;
                o.mark.className = `folk-mark${f.mark ? ` folk-mark--${f.mark}` : ''}`;
                o.mark.replaceChildren(...(f.mark ? [pix(`assets/folk/mark-${f.mark}.png`, '', 'folk-mark-pic')] : []));
            }
        }
        for (const [key, o] of folks) if (!keep.has(key)) { dropActor(o.actor); folks.delete(key); }
    }
    /** The townsperson drawn under a point of the world (their body, their name or their mark), or null. */
    function folkAtPoint(x, y) {
        let best = null;
        for (const [key, { actor: a, markOf }] of folks) {
            const top = a.y - fh - 8 - (markOf ? 14 : 0);
            if (Math.abs(x - a.x) <= 8 && y >= top && y <= a.y + 1 && (!best || a.y > best.y)) best = { key, y: a.y };
        }
        return best?.key || null;
    }
    let folkHovered = null;
    const hoverFolk = (key) => {
        if (key === folkHovered) return;
        folks.get(folkHovered)?.actor.tag.classList.remove('is-hover');
        folkHovered = key;
        folks.get(key)?.actor.tag.classList.add('is-hover');
        view.style.cursor = key || hovered ? 'pointer' : '';
    };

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
        busy = follow(dt) || busy;
        busy = followAnimals(dt, t) || busy;
        shade();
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
        if (busy || keyed || ((held.size || drag?.on || pad) && active)) raf = requestAnimationFrame(loop);
    }
    function wake() {
        if (raf) return;
        last = performance.now();
        raf = requestAnimationFrame(loop);
    }
    // (on the shared beat, js/ui/clock.js: IDLE_MS on the whole, each frame a beat or so more or less)
    let idleAt = performance.now();
    const idle = every((t) => {
        if (t - idleAt < IDLE_MS) return;
        idleAt = t - idleAt > 2 * IDLE_MS ? t : idleAt + IDLE_MS;
        for (const a of actors) if (!a.moving && !a.away) { a.frame++; draw(a); }
        shade();
    });

    // ------------------------------------------------------------ the camera and the scale
    function axis(pos, viewSize, worldSize, c0, c1) {
        if (viewSize >= worldSize) return (worldSize - viewSize) / 2;       // the whole world fits: centre it
        // every place fits: hold still with the places in the middle, so the outpost reads like a board; the hero
        // walking off past them (into the wood round the outpost): the view slides along, the hero kept in it
        if (viewSize >= c1 - c0) {
            const held = clamp((c0 + c1 - viewSize) / 2, 0, worldSize - viewSize), m = Math.min(20, viewSize / 4);
            return clamp(Math.min(Math.max(held, pos + m - viewSize), pos - m), 0, worldSize - viewSize);
        }
        return clamp(pos - viewSize / 2, 0, worldSize - viewSize);          // too small for that: follow the hero
    }
    let focusBox = null;                 // a part of the world to show whole and hold still on (the Cave's arena in a fight), or null
    let panelEl = null;                  // what stands under the world (the fight's panel), or null
    let panelClose = null;               // (its X: the shop's own close, which forgets what it showed)
    let bottomRoom = 0;                  // screen pixels at the view's bottom under a bar (the mine's tools: setBottom), or 0
    let bottomLeast = 0.5;               // (the share of the view kept above that bar at the least: setBottom)
    let aimAt = null;                    // a point the view is held on in place of the hero, at the same scale (a swing at the Giant: the fight whole), till the hero moves: { at, from }
    // (less a bar's room at the bottom: the view may go that much further down, so what is at the world's bottom edge
    // stands above the bar; never more than half the view, or `bottomLeast` of it; and room for the hero all the same)
    const viewHigh = () => Math.max(view.clientHeight - bottomRoom, view.clientHeight * bottomLeast, (fh + 8) * k) / k;
    // (rounded to a whole pixel, but never past the world's far edge: no strip of the page under or beside it)
    const edge = (v, view, size) => (view < size ? Math.min(Math.round(v), Math.floor(size - view)) : Math.round(v));
    /** The view's top, in art pixels, with the hero standing at height y (`vh`: the view's height). */
    function topFor(y, vh) {
        const c = focusBox || S.core;
        return edge(axis(y - fh / 2, vh, H, c[1] - (focusBox ? 0 : PLATE_PX / k), c[3]), vh, H);     // with room for the name plates above the top places
    }
    function camera() {
        const vw = view.clientWidth / k;
        const vh = viewHigh();
        const c = focusBox || S.core;
        if (aimAt && Math.hypot(hero.x - aimAt.from[0], hero.y - aimAt.from[1]) > 1) aimAt = null;
        const on = (pos, viewSize, worldSize) => (viewSize >= worldSize ? (worldSize - viewSize) / 2 : clamp(pos - viewSize / 2, 0, worldSize - viewSize));
        const cx = edge(aimAt ? on(aimAt.at[0], vw, W) : axis(hero.x, vw, W, c[0], c[2]), vw, W);
        const cy = aimAt ? edge(on(aimAt.at[1], vh, H), vh, H) : topFor(hero.y, vh);
        world.style.transform = `translate3d(${-cx * k}px, ${-cy * k}px, 0)`;
        view.style.backgroundPosition = `${-cx * k}px ${-cy * k}px`;
        across = [cx, vw];
        seen = [cx, cy, vw, vh];
        fitNotes();
    }
    /**
     * Each note moved in from the sides of the view (of the world, where the world is narrower), its arrow still on
     * its place (over the place's plate, where one shows); and two notes that would then cover each other: the higher
     * one's goes up over the lower one's. None for a place wholly out of the view's sides (it would stand on whatever
     * is at the edge: a monster, a plate), but the green one of what to do next; and none under the bell and Write-to-us buttons at the top right (moved left
     * of them). The second hunt, 2026-12-25.
     * One under its place (placeNotes) that would cover another moves aside, its arrow still on its place (the Plaza's
     * town hall's, on the tree's Advent note), or where there is no room aside: over its place again if it went under only
     * for the view, else down under the other. One that going up would go out of the view from its place's spot moves
     * aside too, or goes under its place (the middle one of the town hall's three posters). The hunt of 2026-12-30.
     */
    function fitNotes() {
        const ARROW = 9;                 // (css/notes.css: the gap the arrow fills, in screen pixels)
        const lo = Math.max(across[0], 0) + 2 / k, hi = Math.min(across[0] + across[1], W) - 2 / k;
        // the bell and Write-to-us buttons (css/river.css .inbox, css/feedback.css .msg: 40 px wide, 14 px in, down to 102 px)
        const col = { x0: seen[0] + seen[2] - CORNER[0] / k, y1: seen[1] + CORNER[1] / k };
        const GAP = 2 / k;               // (between two notes, one over the other)
        const ups = [], unders = [];
        for (const [id, n] of notes) {
            const p = places[id];
            if (!p || !n.w) continue;
            // (but a new player's green note, the next thing to do, stays: it shows the way)
            const out = n.tone !== 'now' && (p.at[0] + p.size[0] < across[0] || p.at[0] > across[0] + across[1]);
            if (out !== !!n.out) { n.out = out; n.el.hidden = out; }
            if (out) continue;
            const mid = n.x ?? p.at[0] + p.size[0] / 2, half = n.w / k / 2, ht = n.h / k;
            const shift = Math.max(0, lo - (mid - half)) - Math.max(0, mid + half - hi);
            const over = p.plateH ? Math.min(p.at[1], p.over[1] - (p.plateH + 2) / k) : p.at[1];
            const up = over - ARROW / k - ht, down = p.base + ARROW / k, below = n.flip || n.low;
            (below ? unders : ups).push({ n, p, shift, below, up, down, x0: mid - half + shift, x1: mid + half + shift, y0: below ? down : up, y1: (below ? down : up) + ht });
        }
        const clear = (b) => {
            if (b.y0 >= col.y1 || b.y1 <= seen[1] || b.x1 <= col.x0) return;       // (one above the view: not seen anyway)
            const left = b.x1 - col.x0;
            b.x0 -= left; b.x1 -= left; b.shift -= left;
        };
        const put = [];
        // (the same gap looked for as is left: a note just moved over another is not found on it again)
        const onOne = (b) => put.find((o) => o.x0 < b.x1 + 1 && b.x0 < o.x1 + 1 && o.y0 - GAP < b.y1 - 0.001 && b.y0 < o.y1 + GAP);
        const move = (b, dx, dy) => { b.x0 += dx; b.x1 += dx; b.shift += dx; b.y0 += dy; b.y1 += dy; };
        /** Moves a note aside, the least it can to be clear of all the others, inside the view, its arrow still over the
         *  middle half of its place (the arrow keeps 10 px in from the box's ends). @returns whether it found such a spot */
        function aside(b) {
            const beside = put.filter((o) => o.y0 - GAP < b.y1 - 0.001 && b.y0 < o.y1 + GAP);
            const mid = (b.x0 + b.x1) / 2 - b.shift, end = 10 / k, q = b.p.size[0] / 4, [p0, p1] = [b.p.at[0] + q, b.p.at[0] + b.p.size[0] - q];
            const ok = (dx) => b.x0 + dx >= lo - 0.001 && b.x1 + dx <= hi + 0.001 && b.x0 + dx + end <= Math.max(mid, p1) && b.x1 + dx - end >= Math.min(mid, p0)
                && !onOne({ x0: b.x0 + dx, x1: b.x1 + dx, y0: b.y0, y1: b.y1 });
            const dx = beside.flatMap((o) => [o.x1 + 1.01 - b.x0, o.x0 - 1.01 - b.x1]).sort((a, c) => Math.abs(a) - Math.abs(c)).find(ok);
            if (dx !== undefined) move(b, dx, 0);
            return dx !== undefined;
        }
        /** Moves a note up, or down, till it is on no other one. */
        function stack(b, upward) {
            for (let i = 0; i < 8; i++) {
                const o = onOne(b);
                if (!o) break;
                move(b, 0, upward ? (o.y0 - GAP) - b.y1 : (o.y1 + GAP) - b.y0);
                clear(b);
            }
        }
        const fitsUnder = (b) => b.down + b.n.h / k <= b.n.top + seen[3];        // (in the view from its place's spot)
        // over their places, the lowest first: one on another goes up over it; but one that would then be out of the view
        // from its place's spot (under the top bar) moves aside instead, or where there is no room aside, goes under its place
        for (const b of ups.sort((a, c) => c.y1 - a.y1)) {
            clear(b);
            stack(b, true);
            if (b.y0 < b.up && b.y0 < b.n.top - 6 / k) {
                move(b, 0, b.up - b.y0);
                clear(b);
                if (!aside(b) && fitsUnder(b)) {
                    move(b, 0, b.down - b.y0);
                    b.below = true;
                    unders.push(b);
                    continue;
                }
                stack(b, true);
            }
            put.push(b);
        }
        // under their places, the highest first: one on another moves aside (the Plaza's town hall's, off the tree's Advent
        // note), or where there is no room aside: over its place again if it went under only for the view, else down under it
        for (const b of unders.sort((a, c) => a.y0 - c.y0)) {
            clear(b);
            if (onOne(b) && !aside(b)) {
                if (!b.n.flip) {
                    move(b, 0, b.up - b.y0);
                    b.below = false;
                }
                stack(b, !b.below);
            }
            put.push(b);
        }
        for (const b of put) {
            const { n } = b, shift = Math.round(b.shift * k), y = Math.round((b.below ? b.y0 - ARROW / k : b.y1 + ARROW / k) * 100) / 100;
            if (b.below !== n.below) {
                n.below = b.below;
                n.el.classList.toggle('is-below', b.below);
                n.y = null;
            }
            if (shift !== n.shift) {
                n.shift = shift;
                n.el.style.marginLeft = shift ? `${shift}px` : '';
                if (shift) n.el.style.setProperty('--shift', `${shift}px`);
                else n.el.style.removeProperty('--shift');
            }
            if (y !== n.y) { n.y = y; n.el.style.setProperty('--y', y); }
        }
    }
    // ------------------------------------------------------------ the winter snow (css/forest.css .snowfall)
    // Each tile is a layer of its own, moved whole: the graphics card only shifts it, nothing is painted again
    // (a background sliding inside its box, the snow up to 0.47.4, had the whole screen painted every frame).
    // Moved from here in whole pixels, not by a CSS animation: a layer the browser moves by itself is drawn
    // smeared, each flake over two pixels; one standing still between moves stays sharp. And on the shared beat
    // (js/ui/clock.js), not each frame: each frame drawn has the graphics card lay every layer of the world again.
    function snowStep(t) {
        if (document.hidden || !snowEl.offsetParent) return;    // (a menu is open over the world: no snow shown)
        SNOW.forEach(([w, ht, xMs, yMs], i) => {
            const el = snowEl.children[i];
            const x = xMs ? Math.floor((t / xMs) * w) % w : 0, y = Math.floor((t / yMs) * ht) % ht;
            const at = `translate(${x}px, ${y}px)`;
            if (el.style.transform !== at) el.style.transform = at;
        });
    }
    const snowStop = snowEl && !calm ? every(snowStep) : () => {};

    function resize() {
        const vw = box.clientWidth;
        const vh = view.clientHeight;
        if (!vw || vh <= 0) return;
        // as large as shows every place, in steps the screen can draw as whole pixels: a drawn pixel is always a whole
        // number of the screen's own (on a screen set to 125% too), or one pixel of a face shows wider than the next
        const dpr = window.devicePixelRatio || 1;
        const unit = 1 / dpr;
        const down = (x) => Math.floor(x / unit + 1e-6) * unit, up = (x) => Math.ceil(x / unit - 1e-6) * unit;
        document.documentElement.style.setProperty('--dpr', String(dpr));          // (for the pictures outside the world: css/world.css .heropic)
        const [seeW, seeH] = focusBox ? [focusBox[2] - focusBox[0], focusBox[3] - focusBox[1]] : S.view || [S.core[2] - S.core[0], S.core[3] - S.core[1]];
        const fit = Math.min(vw / seeW, (vh - (focusBox ? 0 : PLATE_PX)) / seeH);
        // (a framed part, a fight, comes as close as it fits)
        k = clamp(down(fit), up(2), down(6));
        world.style.setProperty('--k', String(k));
        // the snow's layers start on a whole pixel of the screen: the world often does not (under a top bar
        // 55.36 px high), and a layer of its own off by a part of a pixel shows each flake smeared over two
        if (snowEl) {
            const r = view.getBoundingClientRect();
            const part = (x) => (Math.round(x * dpr) - x * dpr) / dpr;
            snowEl.style.translate = `${part(r.x)}px ${part(r.y)}px`;
        }
        for (const a of actors) draw(a);
        camera();
        placeNotes();
    }
    const watcher = typeof ResizeObserver === 'function' ? new ResizeObserver(resize) : null;
    watcher?.observe(view);     // the screen, or the panel under the world, changed size
    window.addEventListener('resize', resize, { signal: off.signal });

    // ------------------------------------------------------------ walking and visiting
    /** How far the hero is from a place's picture (0: over it). */
    const boxGap = (p) => Math.hypot(Math.max(p.at[0] - hero.x, 0, hero.x - (p.at[0] + p.size[0])), Math.max(p.at[1] - hero.y, 0, hero.y - p.base));
    function nearby() {
        let found = null;
        for (const p of Object.values(places)) if (!p.gone && (Math.hypot(p.spot[0] - hero.x, p.spot[1] - hero.y) <= NEAR || (p.around && boxGap(p) <= NEAR))) found = p.id;
        if (found === near) return;
        near = found;
        for (const p of Object.values(places)) {
            p.btn.classList.toggle('is-near', p.id === near);
            p.label.classList.toggle('is-near', p.id === near);
        }
    }

    /**
     * The pinned notes (js/ui/notes.js): [{ id, title, text, tone }], a short note pinned over each place
     * named, shown from anywhere; one already there and the same is left as it is.
     */
    function setNotes(list) {
        const want = new Map(list.filter((n) => places[n.id]).map((n) => [n.id, n]));
        for (const [id, n] of notes) {
            const w = want.get(id);
            if (w && w.title === n.title && w.text === n.text && (w.tone || '') === n.tone) continue;
            n.off();
            notes.delete(id);
        }
        for (const [id, w] of want) {
            if (notes.has(id)) continue;
            const p = places[id];
            const el = h('span', { class: `world-note${w.tone ? ` world-note--${w.tone}` : ''}`, role: 'note', data: { note: id } },
                w.title ? h('b', null, w.title) : null, w.text);
            // above the place, its arrow pointing down at it (under it, pointing up, where the world's top is too near);
            // over its middle, or (`plate`: js/ui/notes.js) over where its name plate sits
            const x = w.plate && p.over ? p.over[0] : p.at[0] + p.size[0] / 2;
            notes.set(id, { el, title: w.title, text: w.text, tone: w.tone || '', x, off: pin([x, p.at[1]], el) });
        }
        placeNotes();
    }
    /**
     * Each note above its place, or under it where the world's top is too near (`flip`), or where the view's top with
     * the hero at the place's spot is (under the top bar: the town hall's posters, on a phone on its side) and there is
     * room under it in that view (`low`: fitNotes puts it back over its place where under it would cover another note);
     * inside the world's sides.
     */
    function placeNotes() {
        const ARROW = 9, vh = viewHigh();
        for (const [id, n] of notes) {
            const p = places[id];
            n.el.hidden = n.out = false;           // (measured shown: fitNotes hides it again if its place is out of view)
            n.el.classList.remove('is-below');
            n.el.style.setProperty('--y', Math.round(p.at[1]));
            n.flip = n.el.getBoundingClientRect().top < world.getBoundingClientRect().top + 2;
            n.w = n.el.offsetWidth;
            n.h = n.el.offsetHeight;
            if (p.plateH !== undefined && !p.label.classList.contains('is-bare') && !p.label.classList.contains('place-label--inside')) p.plateH = p.label.offsetHeight;
            const over = p.plateH ? Math.min(p.at[1], p.over[1] - (p.plateH + 2) / k) : p.at[1];
            n.top = Math.max(0, topFor(p.spot[1], vh));
            // (cut by more than its outline and padding, 6 px: some of its text)
            n.low = !n.flip && over - (ARROW + n.h) / k < n.top - 6 / k && p.base + (ARROW + n.h) / k <= n.top + vh;
            n.below = n.flip || n.low;
            n.el.classList.toggle('is-below', n.below);
            if (n.below) n.el.style.setProperty('--y', Math.round(p.base));
            n.shift = n.y = null;
        }
        fitNotes();
    }

    /** The place the hero is on its way to: it stays lit until the hero is there. */
    let goal = null;
    function setGoal(id) {
        if (id === goal) return;
        goal = id;
        for (const p of Object.values(places)) p.btn.classList.toggle('is-goal', p.id === id);
    }

    function walkTo(point, then = null, run = false) {
        if (rooted || committed) return false;            // (the rod in hand, a fight watched, the last steps to a thing already used: no walking off, by any way)
        setGoal(null);
        let way = findPath(walk, [hero.x, hero.y], point);
        if (way === null) {
            // no way there (a pocket of ground cut off from where the hero stands): as near to it as a way leads
            point = nearestReachable(walk, [hero.x, hero.y], point) || point;
            way = findPath(walk, [hero.x, hero.y], point);
        }
        // (the hero walks even when the player asked for no motion: being put there at once was quicker than
        // everybody else, 2026-12-13. Animations off still stops the shakes, snowballs and the like)
        if (way === null) {
            // no way (should not happen): just be there
            const [x, y] = nearestOpen(walk, point[0], point[1]) || S.spawn;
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
        return true;
    }

    /**
     * Where to stand to use a place. A place with more `spots` (the Lake's fishing, one each for several
     * players): the one the hero is at already, else the first nobody else stands at or walks to.
     */
    function spotFor(p) {
        if (p.around) return sideSpot([p.at[0], p.at[1], p.at[0] + p.size[0] - 1, p.base], p.spot);
        const all = [p.spot, ...(p.spots || [])];
        if (all.length === 1) return p.spot;
        const at = all.find((s) => Math.hypot(hero.x - s[0], hero.y - s[1]) < 4);
        if (at) return at;
        const ends = [...others.values()].map((o) => o.at);           // (where each stands or walks to: told, not as drawn)
        return all.find((s) => !ends.some((e) => Math.hypot(e[0] - s[0], e[1] - s[1]) < 8)) || p.spot;
    }

    /** How far the hero walks to a point (along the way found), or Infinity when there is no way. */
    function walkLength(point) {
        const way = findPath(walk, [hero.x, hero.y], point);
        if (way === null) return Infinity;
        let [px, py] = [hero.x, hero.y], n = 0;
        for (const [x, y] of way) { n += Math.hypot(x - px, y - py); [px, py] = [x, y]; }
        return n;
    }
    /**
     * Where to stand to use a thing (its box x0, y0, x1, y1: its foot at the bottom) from whichever side is
     * the nearest walk: below it (`spot`, the usual place, kept when as near), left, right or above it.
     */
    function sideSpot([x0, y0, x1, y1], spot) {
        const [cx, cy] = [(x0 + x1) / 2, (y0 + y1) / 2];
        const sides = [spot, [x0 - 6, Math.max(cy, y1 - 6)], [x1 + 6, Math.max(cy, y1 - 6)], [cx, y0 - 4]];
        let best = spot, bestN = Infinity;
        for (const side of sides) {
            const at = nearestOpen(walk, side[0], side[1]);
            if (!at || Math.hypot(at[0] - side[0], at[1] - side[1]) > 8 || !inRing(at[0], at[1])) continue;
            const n = walkLength(at);
            if (n < bestN - 1) { best = at; bestN = n; }
        }
        return best;
    }

    function visit(id) {
        const p = places[id];
        if (!p || !active || p.gone) return;
        if (!inRing(...p.spot)) { onFenced(id); return; }            // (a fight is on, and the place is outside its ring)
        const hurry = goal === id && hero.moving;          // tapped again on the way there: run
        const spot = spotFor(p);
        walkTo(spot, () => {
            setGoal(null);
            hero.run = false;
            if (p.around) face(hero, p.at[0] + p.size[0] / 2 - hero.x, p.base - 4 - hero.y);      // (from any side: towards it)
            else turn(hero, p.face);
            draw(hero);
            onVisit(id, spot);
        }, hurry);
        setGoal(id);
    }

    const firstTaps = new Map();          // what may take a tap on the world before walking does (tapFirst)
    let rooted = false;                  // the hero stays where they are (fishing on the pier, the rod in hand)
    // the walk on is kept to its end: the thing walked to (a fight, a shake, a gift) was asked for already (js/ui/walkask.js),
    // so it is not given up in its last steps (which would skip the fight). Let go on arrival, or after COMMIT_MS whatever.
    let committed = false, commitTimer = 0;
    const COMMIT_MS = 3000;
    function tapGround(x, y) {
        const target = nearestReachable(walk, [hero.x, hero.y], [x, y]);          // (a cut-off pocket of ground: the nearest point a way leads to)
        if (!target || !active) return;
        tapMark.style.setProperty('--x', Math.round(target[0]));
        tapMark.style.setProperty('--y', Math.round(target[1]));
        tapMark.hidden = false;
        tapMark.classList.remove('is-on');
        void tapMark.offsetWidth;
        tapMark.classList.add('is-on');
        walkTo(target);
    }
    // pressed and dragged on the ground: the hero walks toward the press for as long as it is held (the
    // camera follows, so holding near an edge keeps walking that way); a short press is a tap, as before
    const DRAG_PX = 10;
    function justDragged() { return performance.now() - draggedAt < 400; }
    function steer() {
        if (!drag?.on || rooted || committed || mode === 'drag') return null;
        const [x, y] = pointOf({ clientX: drag.cx, clientY: drag.cy });
        const dx = x - hero.x;
        const dy = y - (hero.y - fh / 2);
        return Math.hypot(dx, dy) < 4 ? null : [dx, dy];
    }
    view.addEventListener('pointerdown', (e) => {
        if (!active || rooted || committed || e.button !== 0 || e.target.closest('button:not(.place), .loot-bubble, .move-stick')) return;    // (a drag may start on a place's picture)
        drag = { id: e.pointerId, x0: e.clientX, y0: e.clientY, cx: e.clientX, cy: e.clientY, on: false };
    });
    view.addEventListener('pointermove', (e) => {
        if (!drag || e.pointerId !== drag.id) return;
        drag.cx = e.clientX;
        drag.cy = e.clientY;
        if (!drag.on && Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0) >= DRAG_PX) {
            drag.on = true;
            view.setPointerCapture?.(e.pointerId);
            view.classList.add('is-steering');
            hero.path = [];
            hero.onArrive = null;
            setGoal(null);
            if (mode === 'drag') floatShow(drag.x0, drag.y0);
            wake();
        }
        if (drag.on && mode === 'drag') floatPush();
    });
    const letGo = (e) => {
        if (!drag || e.pointerId !== drag.id) return;
        if (drag.on) draggedAt = performance.now();
        drag = null;
        view.classList.remove('is-steering');
        if (floatEl && !floatEl.hidden) { floatEl.hidden = true; pad = null; }
    };

    // ------------------------------------------------------------ the sticks (Settings, Moving: js/ui/moving.js)
    // 'drag': a ring drawn where the press began, its knob under the finger; the way from the ring's middle is the way
    // walked, the further the faster. The ring follows a finger that goes past its reach, so turning back is quick.
    // 'stick': a joystick in the bottom left corner, above the chat's button (and above a bar at the bottom: the mine's
    // tools, setBottom). The reach of either: a share of its width.
    const REACH = 0.32;
    const knobAt = (el, x, y) => { el.style.setProperty('--kx', `${Math.round(x)}px`); el.style.setProperty('--ky', `${Math.round(y)}px`); };
    let floatEl = null, floatKnob = null;
    function floatShow(x, y) {
        if (!floatEl) {
            floatKnob = h('span', { class: 'move-stick-knob' });
            floatEl = h('div', { class: 'move-stick is-float', 'aria-hidden': 'true' }, floatKnob);
            view.append(floatEl);
        }
        floatEl.hidden = false;
        const r = view.getBoundingClientRect();
        drag.ox = x;
        drag.oy = y;
        floatEl.style.left = `${Math.round(x - r.left)}px`;
        floatEl.style.top = `${Math.round(y - r.top)}px`;
    }
    function floatPush() {
        const reach = floatEl.offsetWidth * REACH;
        let ox = drag.cx - drag.ox, oy = drag.cy - drag.oy;
        const d = Math.hypot(ox, oy);
        if (d > reach * 1.5) {
            // (past its reach: the ring comes along behind the finger)
            drag.ox = drag.cx - ox / d * reach * 1.5;
            drag.oy = drag.cy - oy / d * reach * 1.5;
            const r = view.getBoundingClientRect();
            floatEl.style.left = `${Math.round(drag.ox - r.left)}px`;
            floatEl.style.top = `${Math.round(drag.oy - r.top)}px`;
            ox = drag.cx - drag.ox;
            oy = drag.cy - drag.oy;
        }
        pad = pushOf(ox, oy, reach);
        const out = Math.min(1, reach / (Math.hypot(ox, oy) || 1));
        knobAt(floatKnob, ox * out, oy * out);
        wake();
    }
    const stickKnob = h('span', { class: 'move-stick-knob' });
    const stickEl = h('div', { class: 'move-stick', hidden: mode !== 'stick', title: 'Push the way to go', 'aria-hidden': 'true' }, stickKnob);
    view.append(stickEl);
    let stickId = null;
    function stickPush(e) {
        const r = stickEl.getBoundingClientRect(), reach = r.width * REACH;
        const ox = e.clientX - (r.left + r.width / 2), oy = e.clientY - (r.top + r.height / 2);
        pad = active && !rooted && !committed ? pushOf(ox, oy, reach) : null;
        const out = Math.min(1, reach / (Math.hypot(ox, oy) || 1));
        knobAt(stickKnob, ox * out, oy * out);
        if (pad) { hero.path = []; hero.onArrive = null; setGoal(null); wake(); }
    }
    const stickLet = (e) => {
        if (e.pointerId !== stickId) return;
        stickId = null;
        pad = null;
        knobAt(stickKnob, 0, 0);
        stickEl.classList.remove('is-held');
    };
    stickEl.addEventListener('pointerdown', (e) => {
        if (e.button !== 0) return;
        e.preventDefault();
        e.stopPropagation();                    // (not a press on the land)
        stickId = e.pointerId;
        stickEl.setPointerCapture?.(e.pointerId);
        stickEl.classList.add('is-held');
        stickPush(e);
    });
    stickEl.addEventListener('pointermove', (e) => { if (e.pointerId === stickId) stickPush(e); });
    stickEl.addEventListener('pointerup', stickLet);
    stickEl.addEventListener('pointercancel', stickLet);
    stickEl.addEventListener('click', (e) => e.stopPropagation());
    off.signal.addEventListener('abort', onMoveMode((m) => {
        mode = m;
        pad = null;
        stickId = null;
        stickEl.hidden = m !== 'stick';
        knobAt(stickKnob, 0, 0);
        if (floatEl) floatEl.hidden = true;
    }));
    view.addEventListener('pointerup', letGo);
    view.addEventListener('pointercancel', letGo);
    view.addEventListener('click', (e) => {
        if (justDragged()) return;
        if (!active || committed || e.target.closest('button, .lf-needlebox')) return;
        const [x, y] = pointOf(e);
        for (const fn of firstTaps.values()) if (fn(x, y)) return;          // (fishing: a tap on the water, js/ui/waterfish.js)
        if (rooted) return;
        const who = playerAtPoint(x, y);
        if (who && onPlayer(who)) return;
        const hit = placeAt(x, y);
        if (hit) visit(hit); else tapGround(x, y);
    });
    // a right click (a long press on a phone) on a player: their menu (on the ground: nothing)
    view.addEventListener('contextmenu', (e) => {
        if (!active) return;
        // (on the player's own pet: its menu, the food to give it)
        if (e.target.closest?.('.animal.is-mine')) { e.preventDefault(); onAnimalMenu(e.clientX, e.clientY); return; }
        const [x, y] = pointOf(e);
        const who = playerAtPoint(x, y) || (Math.abs(x - hero.x) <= 7 && y >= hero.y - fh + 2 && y <= hero.y + 1 ? 'me' : null);
        if (!who) return;
        e.preventDefault();
        onMenu(who, e.clientX, e.clientY);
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
        const label = e.target.closest('.place-label'), at = pointOf(e), folk = label ? null : folkAtPoint(...at);
        // (a townsperson before the place behind them: their line under the name, js/ui/folk.js)
        hover(folk ? null : label ? label.dataset.place : placeAt(...at));
        hoverFolk(folk);
    });
    view.addEventListener('pointerleave', () => { hover(null); hoverFolk(null); });

    const typing = (e) => /^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName || '') || e.target?.isContentEditable;
    document.addEventListener('keydown', (e) => {
        if (!active || rooted || committed || typing(e) || e.altKey || e.ctrlKey || e.metaKey) return;
        const move = actionOf(e);
        if (MOVES[move]) {
            e.preventDefault();
            held.add(move);
            view.classList.add('uses-keys');
            wake();
        } else if (keyIs(e, 'use') && near && !e.target?.closest?.('button')) {
            e.preventDefault();
            visit(near);
        }
    }, { signal: off.signal });
    document.addEventListener('keyup', (e) => { const move = actionOf({ key: e.key }); if (MOVES[move]) held.delete(move); }, { signal: off.signal });
    window.addEventListener('blur', () => {
        held.clear();
        drag = null;
        pad = null;
        stickId = null;
        knobAt(stickKnob, 0, 0);
        if (floatEl) floatEl.hidden = true;
        view.classList.remove('is-steering');
    }, { signal: off.signal });

    /** The other player drawn under a point of the world (their body, not their name), or null. */
    function playerAtPoint(x, y) {
        let best = null;
        for (const [key, { actor: a }] of others) {
            if (Math.abs(x - a.x) <= 7 && y >= a.y - fh + 2 && y <= a.y + 1 && (!best || a.y > best.y)) best = { key, y: a.y };
        }
        return best?.key || null;
    }

    // ------------------------------------------------------------ the winter event: gifts lying about, snowballs
    const gifts = new Map();             // key -> { el, x, y }
    let onGift = () => {};
    /** The gifts lying about: [{ key, x, y, look }] (x, y: where the box stands). A tap on one calls the handler with its key. */
    function setGifts(list, onTap) {
        onGift = onTap || onGift;
        const keep = new Set();
        for (const g of list) {
            keep.add(g.key);
            if (gifts.has(g.key)) continue;
            const el = thing('button', 'gift', [g.x - 5, g.y - 9], [10, 10], g.y, { type: 'button', data: { gift: g.key }, 'aria-label': 'A gift', tabindex: '-1' });
            el.append(pix(`assets/icon/gift-${g.look}.png`, ''));
            el.addEventListener('click', (e) => { e.stopPropagation(); if (active) onGift(g.key); });
            things.append(el);
            gifts.set(g.key, { el, x: g.x, y: g.y });
        }
        for (const [key, g] of gifts) if (!keep.has(key)) { g.el.remove(); gifts.delete(key); }
    }
    // ------------------------------------------------------------ fireflies at night (js/ui/forage.js): walked into, or tapped
    let onFly = () => {};
    const FLY = [23, 19], FLY_FRAMES = 4, FLY_MS = 240;      // a frame of assets/plaza/firefly.png (tools/art/nightlife.py)
    const FLY_REACH = 8;                 // the hero's feet this near a firefly's ground point walk into it (art pixels)
    /**
     * The fireflies out: [{ key, x, y }] (x, y: the ground under them). Drawn over the night's dark (they light
     * themselves). Walking into one calls the handler with its key and true (once, unless it answers false); a tap on one, with false.
     */
    function setFireflies(list, onTap) {
        onFly = onTap || onFly;
        const keep = new Set();
        for (const f of list) {
            keep.add(f.key);
            if (flies.has(f.key)) continue;
            const el = thing('button', 'firefly', [f.x - 11, f.y - 20], FLY, 2600, { type: 'button', data: { firefly: f.key }, 'aria-label': 'Fireflies', tabindex: '-1' });
            el.append(picture('assets/plaza/firefly.png', FLY_FRAMES, FLY_MS));
            el.addEventListener('click', (e) => { e.stopPropagation(); if (active) onFly(f.key, false); });
            things.append(el);
            flies.set(f.key, { el, x: f.x, y: f.y, hit: false });
        }
        for (const [key, f] of flies) if (!keep.has(key)) { f.el.remove(); flies.delete(key); }
    }
    function flyStep(x, y) {
        for (const [key, f] of flies) if (!f.hit && Math.hypot(f.x - x, f.y - y) <= FLY_REACH) f.hit = onFly(key, true) !== false;
    }

    // ------------------------------------------------------------ night life's own (js/ui/nightlife.js): moonleaf, moths, shooting stars
    // a strip of frames each (tools/art/nightlife.py, assets/night/): its frame's size, how many, how long each shows, where
    // its picture's top left is from the point given, and how near the hero's feet come to the thing's foot to walk into it
    const LIFE = {
        moonleaf: { size: [15, 16], frames: 4, ms: 320, off: [-7, -15], reach: 8, label: 'Moonleaf' },
        moth: { size: [27, 21], frames: 4, ms: 150, off: [-13, -10], reach: 7, label: 'Moths' },
    };
    let onLife = () => {};
    /**
     * Night life's things out: [{ key, kind ('moonleaf', 'moth'), x, y (where it is drawn: a plant's foot, the light the
     * moths go round), foot: [x, y] (the ground walked into) }]. Drawn over the night's dark (they glow, or are lit by
     * the lamp). Walking into one calls the handler with its key and true (once, unless it answers false); a tap, false.
     */
    function setNightThings(list, onTap) {
        onLife = onTap || onLife;
        const keep = new Set();
        for (const t of list) {
            keep.add(t.key);
            const L = LIFE[t.kind];
            if (lives.has(t.key) || !L) continue;
            const el = thing('button', `nightthing nightthing--${t.kind}`, [t.x + L.off[0], t.y + L.off[1]], L.size, 2600, { type: 'button', data: { night: t.key }, 'aria-label': L.label, tabindex: '-1' });
            el.append(picture(`assets/night/${t.kind}.png`, L.frames, L.ms));
            el.addEventListener('click', (e) => { e.stopPropagation(); if (active) onLife(t.key, false); });
            things.append(el);
            lives.set(t.key, { el, x: t.foot[0], y: t.foot[1], reach: L.reach, hit: false });
        }
        for (const [key, t] of lives) if (!keep.has(key)) { t.el.remove(); lives.delete(key); }
    }
    function lifeStep(x, y) {
        for (const [key, t] of lives) if (!t.hit && Math.hypot(t.x - x, t.y - y) <= t.reach) t.hit = onLife(key, true) !== false;
    }
    const STAR = [45, 22], STAR_HEAD = [6, 17];       // a frame of assets/night/star.png, and the middle of its head
    /**
     * A shooting star crossing the sky in view, over everything: `path` [x0, y0, x1, y1] in parts of the view (where its
     * head starts and ends), for `ms`. A tap on it calls `onTap` (then it bursts); it is gone at the end by itself.
     * @returns a function that takes it away
     */
    function shootStar({ path, ms }, onTap) {
        const [cx, cy, vw, vh] = seen;
        const [x0, y0, x1, y1] = [cx + path[0] * vw, cy + path[1] * vh, cx + path[2] * vw, cy + path[3] * vh];
        const el = thing('button', 'shootstar', [Math.round(x0 - STAR_HEAD[0]), Math.round(y0 - STAR_HEAD[1])], STAR, 3200, { type: 'button', 'aria-label': 'Shooting star', tabindex: '-1' });
        el.style.setProperty('--dx', Math.round(x1 - x0));
        el.style.setProperty('--dy', Math.round(y1 - y0));
        el.style.setProperty('--ms', `${Math.round(ms)}ms`);
        el.append(picture('assets/night/star.png', 2, 200));
        const gone = () => el.remove();
        el.addEventListener('click', (e) => {
            e.stopPropagation();
            if (!active || el.classList.contains('is-caught')) return;
            // (it stops where it was tapped, and bursts)
            el.style.translate = getComputedStyle(el).translate;
            el.classList.add('is-caught');
            setTimeout(gone, 450);
            onTap?.();
        });
        el.addEventListener('animationend', (e) => { if (e.animationName === 'star-fly') gone(); });
        things.append(el);
        setTimeout(gone, ms + 1000);
        return gone;
    }

    /**
     * Walks the hero up to a thing (a tree, a bush, a rock: `box` x0, y0, x1, y1, its foot at the bottom) from
     * whichever side is nearest (`stand`: where to stand below it), faces it, and calls `then` there.
     * @returns whether the walk began
     */
    function reach(box, stand, then) {
        const [fx, fy] = [(box[0] + box[2]) / 2, box[3]];
        if (!inRing(fx, fy)) { onFenced(null); return false; }
        const spot = sideSpot(box, nearestOpen(walk, stand[0], stand[1]) || stand);
        return walkTo(spot, () => { hero.run = false; face(hero, fx - hero.x, fy - 2 - hero.y); draw(hero); then?.(); });
    }
    /** Walks the hero to a point (a gift), and calls `then` there; `look`: a point to face once there. @returns whether the walk began */
    function goTo([x, y], then, look = null) {
        // (a fight is on and this is outside its ring: nothing there can be reached, nor used, until it is over)
        if (!inRing(x, y)) { onFenced(null); return false; }
        const spot = nearestOpen(walk, x, y + 1);
        return !!spot && walkTo(spot, () => { hero.run = false; if (look) face(hero, look[0] - hero.x, look[1] - hero.y); draw(hero); then?.(); });
    }

    // ------------------------------------------------------------ a travelling merchant (js/ui/merchants.js)
    let merchant = null;                 // { key, el, x, y }
    /**
     * The merchant standing here, or nobody (null): { key, kind, x, y } (x, y: their feet, a spot anyone can
     * walk to). Drawn as its picture (assets/merchant/<kind>.png, 39x26: the figure on the left, its feet at
     * x + 8); a tap calls `onTap`.
     */
    function setMerchant(m, onTap) {
        if (merchant && merchant.key === m?.key) return;
        merchant?.el.remove();
        merchant = null;
        if (!m) return;
        const el = thing('button', 'merchant', [m.x - 8, m.y - 25], [39, 26], m.y, { type: 'button', data: { merchant: m.kind }, 'aria-label': m.name, tabindex: '-1' });
        el.append(pix(`assets/merchant/${m.kind}.png`, ''));
        el.addEventListener('click', (e) => { e.stopPropagation(); if (active) onTap?.(); });
        things.append(el);
        merchant = { key: m.key, el, x: m.x, y: m.y };
    }

    // ------------------------------------------------------------ foraging: what sparkles, and shaking it
    const sparks = new Map();            // key -> { el (the button), prop }
    let onShake = () => {};
    /**
     * What sparkles now: [{ key, kind, x, y }] (x, y: the thing's foot, as js/data/shake-spots.js has it). The
     * thing itself glows (its outline, gold); a tap on it calls the handler.
     */
    function setShakes(list, onTap) {
        onShake = onTap || onShake;
        const keep = new Set();
        for (const s of list) {
            keep.add(s.key);
            if (sparks.has(s.key)) continue;
            const prop = shakeable.get(`${s.kind}:${s.x},${s.y}`);
            if (!prop) continue;
            // (the tap area is the thing's box, a pixel in from its sides)
            const el = thing('button', 'shake-spot', [prop.at[0] + 1, prop.at[1] + 1], [prop.size[0] - 2, prop.size[1] - 1], s.y + 1,
                { type: 'button', data: { shake: s.key }, 'aria-label': `A ${s.kind === 'rock' ? 'stone' : s.kind} to shake`, tabindex: '-1' });
            el.addEventListener('click', (e) => { e.stopPropagation(); if (active) onShake(s.key); });
            things.append(el);
            prop.el.classList.add('is-sparkling');
            sparks.set(s.key, { el, prop });
        }
        for (const [key, sp] of sparks) if (!keep.has(key)) { sp.el.remove(); sp.prop.el.classList.remove('is-sparkling'); sparks.delete(key); }
    }
    /** The thing of that kind whose foot is at (x, y) shakes for a moment. */
    function wiggle(kind, x, y) {
        const p = shakeable.get(`${kind}:${x},${y}`);
        if (!p || calm) return;
        p.el.classList.remove('is-shaking');
        void p.el.offsetWidth;
        p.el.classList.add('is-shaking');
        setTimeout(() => p.el.classList.remove('is-shaking'), 700);
    }
    /** Where a player stands: 'me' (or null) for the hero, another's key for them; null when they are not here. */
    const actorOf = (key) => (!key || key === 'me' ? hero : others.get(key)?.actor || null);
    /** A snowball flies from one player to another and bursts on them (for the show only). */
    function throwBall(from, to) {
        const [a, b] = [actorOf(from), actorOf(to)];
        if (!a || !b || a === b) return;
        if (from === 'me' || !from) face(hero, b.x - a.x, b.y - a.y), draw(hero);
        const [x0, y0, x1, y1] = [a.x, a.y - 12, b.x, b.y - 12];
        const splat = () => {
            const s_ = thing('span', 'splat', [x1 - 4, y1 - 3], [9, 5], b.y + 2, { 'aria-hidden': 'true' });
            s_.append(pix('assets/icon/splat.png', ''));
            things.append(s_);
            setTimeout(() => s_.remove(), 700);
        };
        if (calm) { splat(); return; }
        const ball = thing('span', 'snowball', [x0 - 2, y0 - 2], [4, 4], 3000, { 'aria-hidden': 'true' });
        ball.append(pix('assets/icon/snowball.png', ''));
        things.append(ball);
        const ms = Math.min(700, 200 + Math.hypot(x1 - x0, y1 - y0) * 4);
        ball.style.transition = `left ${ms}ms linear, top ${ms}ms cubic-bezier(.3, -.6, .7, 1)`;
        void ball.offsetWidth;
        ball.style.setProperty('--x', x1 - 2);
        ball.style.setProperty('--y', y1 - 2);
        setTimeout(() => { ball.remove(); splat(); }, ms);
    }

    // ------------------------------------------------------------ the Forest: wild creatures, the one brought, fights
    // (the Giant is no card: its picture is drawn at its own size, js/game/giant.js)
    const mini = (id) => O.minis[id] || (id === GIANT_ID ? GIANT_SIZE : [20, 16]);
    const wilds = new Map();             // key -> { el, id, x, y }
    let onWild = () => {};
    /**
     * The creatures standing about: [{ key, cardId, x, y, level, big, plate }] (x, y: where the feet are).
     * A tap on one calls the handler with its key. `big` draws it twice as large (the boss).
     */
    // words written in the world, scaled with it (the Cave's stage in its arena, its sign's words)
    const written = new Map();
    /** [{ key, at: [x, y], head, text, cls }]: words standing at `at` (their middle); the rest go. */
    function setWords(list) {
        const keep = new Set();
        for (const w of list) {
            keep.add(w.key);
            let el = written.get(w.key);
            if (!el) {
                el = h('span', { class: `world-words ${w.cls || ''}`.trim(), 'aria-hidden': 'true' }, h('b'), h('i'));
                labels.append(el);
                written.set(w.key, el);
            }
            el.className = `world-words ${w.cls || ''}`.trim();          // (its look may change: the hunt's sign once it is won)
            el.style.setProperty('--x', w.at[0]);
            el.style.setProperty('--y', w.at[1]);
            setText(el.children[0], w.head || '');
            setText(el.children[1], w.text || '');
            // (`pct`: how full a bar under the words is, 0..100: the Giant's health, css/giant.css)
            if (w.pct != null) el.style.setProperty('--pct', Math.max(0, Math.min(100, w.pct))); else el.style.removeProperty('--pct');
        }
        for (const [key, el] of written) if (!keep.has(key)) { el.remove(); written.delete(key); }
    }

    /**
     * The ring drawn in the world's own pixels: an oval of gold dashes (light and dark in turn) with a dark
     * edge under it and a faint gold floor inside, on a canvas one art pixel to a pixel, scaled like the rest.
     */
    function drawRing({ at, r }) {
        const [rx, ry] = r.map((v) => Math.round(v));
        const [w, ht] = [rx * 2 + 3, ry * 2 + 3];
        ringEl.width = w;
        ringEl.height = ht;
        ringEl.style.setProperty('--x', Math.round(at[0]) - rx - 1);
        ringEl.style.setProperty('--y', Math.round(at[1]) - ry - 1);
        ringEl.style.setProperty('--w', w);
        ringEl.style.setProperty('--h', ht);
        const g = ringEl.getContext('2d');
        g.clearRect(0, 0, w, ht);
        // the outline's pixels, in order round the oval (no pixel twice)
        const pts = [];
        const seen = new Set();
        const steps = Math.ceil(2 * Math.PI * Math.max(rx, ry) * 2);
        for (let i = 0; i < steps; i++) {
            const t = (i / steps) * 2 * Math.PI;
            const p = [Math.round(rx + 1 + rx * Math.cos(t)), Math.round(ry + 1 + ry * Math.sin(t))];
            const k = p.join();
            if (!seen.has(k)) { seen.add(k); pts.push(p); }
        }
        // the floor inside, faint
        g.fillStyle = 'rgba(255, 214, 107, .10)';
        for (let y = 0; y < ht; y++) {
            const dy = (y - ry - 1) / ry;
            if (Math.abs(dy) >= 1) continue;
            const half = Math.round(rx * Math.sqrt(1 - dy * dy)) - 1;
            if (half > 0) g.fillRect(rx + 1 - half, y, half * 2 + 1, 1);
        }
        g.fillStyle = 'rgba(13, 15, 31, .55)';               // the dark edge, a pixel under the ring
        for (const [x, y] of pts) if (!seen.has(`${x},${y + 1}`)) g.fillRect(x, y + 1, 1, 1);
        pts.forEach(([x, y], i) => {
            const n = Math.floor(i / 3) % 3;                  // dashes of three: light, dark, and a gap
            if (n === 2) return;
            g.fillStyle = n === 0 ? '#ffd66b' : '#c8901a';
            g.fillRect(x, y, 1, 1);
        });
    }

    let onWildHold = null;
    /** `onHold(key)`, if given: a right click or a held finger on one (its numbers, before a fight). */
    function setCreatures(list, onTap, onHold_ = null) {
        onWild = onTap || onWild;
        onWildHold = onHold_;
        const keep = new Set();
        for (const c of list) {
            keep.add(c.key);
            const sig = `${c.cardId}|${c.x}|${c.y}|${c.level}|${c.big ? 1 : 0}|${c.frozen ? 1 : 0}`;
            const old = wilds.get(c.key);
            const words = c.plate || `Lv ${c.level}`;
            // (with `stats`, [health, damage], the plate shows them too, each after its icon)
            // (on a line of their own under the level, so three monsters side by side keep their plates apart)
            const fillPlate = (el) => el.replaceChildren(tr(words), ...(c.stats ? [h('span', { class: 'wild-stats' }, icon('hp', 'Health'), num(c.stats[0]), ' ', icon('dmg', 'Damage'), num(c.stats[1]))] : []));
            if (old && old.sig === sig) {
                if (old.words !== words) { fillPlate(old.plate); old.words = words; }         // (the boss's counts down)
                continue;
            }
            old?.el.remove();
            const [w, ht] = mini(c.cardId).map((v) => v * (c.big ? 2 : 1));
            const el = thing('button', `wild ${c.big ? 'wild--big' : ''} ${c.frozen ? 'wild--frozen' : ''}`.replace(/\s+/g, ' ').trim(), [c.x - w / 2, c.y - ht], [w, ht], c.y,
                { type: 'button', data: { wild: c.key, card: c.cardId }, 'aria-label': `${CARDS[c.cardId]?.name || c.name || 'A creature'}, level ${c.level}`, tabindex: '-1' });
            const plate = h('span', { class: 'wild-plate' });
            fillPlate(plate);
            el.append(pix(`assets/mini/${c.cardId}.png`, ''), plate);
            if (hashSeed('face', c.key) % 2) el.classList.add('is-turned');
            el.addEventListener('click', (e) => { e.stopPropagation(); if (active) onWild(c.key); });
            onHold(el, () => { if (active && onWildHold) onWildHold(c.key); });
            things.append(el);
            wilds.set(c.key, { el, sig, plate, words, id: c.cardId, x: c.x, y: c.y });
        }
        for (const [key, w] of wilds) if (!keep.has(key)) { w.el.remove(); wilds.delete(key); }
    }

    // ------------------------------------------------------------ the pet shop's pets: one may follow each player (its `animal`)
    const [AW, AH] = PET_FRAME;
    const SIT_MS = 5000;                 // standing this long, a pet sits down
    let onAnimal = tapAnimal;            // a tap on the hero's own pet (js/ui/petcare.js)
    /** The pet following an actor, from its word (js/game/pets.js petWord: '<id>.<b|g>.<f|h>'), or none. */
    function setAnimal(a, word) {
        const p = readPetWord(word);
        const key = p ? `${p.id}.${p.grown ? 'grown' : 'baby'}.${p.tag || ''}` : '';
        if ((a.animal?.key || '') === key) { if (p && a.animal.fed !== p.fed) { a.animal.fed = p.fed; drawAnimal(a); } return; }
        if (a.animal) { clearTimeout(a.animal.sitTimer); a.animal.el.remove(); }
        a.animal = null;
        if (!p) return;
        const mine = a === hero;
        const sheet = petSheet(p.id, p.grown ? 'grown' : 'baby', p.tag);
        const clip = h('span', { class: 'animal-clip' }, sheet);
        const [moodUrl, mw, mh] = petMark('hungry');
        const mood = h('span', { class: 'animal-mood', style: { '--mw': mw, '--mh': mh, 'background-image': `url(${moodUrl})` } });
        const el = thing(mine ? 'button' : 'span', `animal${mine ? ' is-mine' : ''}`, [0, 0], [AW, AH], 0,
            mine ? { type: 'button', 'aria-label': `Your ${PETS[p.id].name}` } : { 'aria-hidden': 'true' });
        el.append(clip, mood);
        // (whatever is under the pet comes first: a way out, a place, a tree to shake, a gift, another player; the pet
        // only when it stands on bare ground: a pet sitting on something must never keep the player from it)
        if (mine) el.addEventListener('click', (e) => {
            e.stopPropagation();
            if (!active) return;
            const below = document.elementsFromPoint(e.clientX, e.clientY).find((n) => !el.contains(n) && n.closest('button') && !n.closest('.place, .animal'))?.closest('button');
            if (below) { below.click(); return; }
            const [x, y] = pointOf(e);
            // (and what the place takes before walking: the mine's rock under it is dug, the owner, 2026-12-26)
            for (const fn of firstTaps.values()) if (fn(x, y)) return;
            const who = playerAtPoint(x, y);
            if (who && onPlayer(who)) return;
            const under = placeAt(x, y);
            if (under) visit(under); else onAnimal?.();
        });
        things.append(el);
        const at = animalSpot(a), open = !blocked || petOpen(a.x + at[0], a.y + at[1]);
        a.animal = { el, clip, sheet, mood, key, id: p.id, fed: p.fed, x: open ? a.x + at[0] : a.x, y: open ? a.y + at[1] : a.y, dir: 'down', flip: false, moving: false, frame: 0, frameAt: 0, sitting: false, sitTimer: 0 };
        drawAnimal(a);
        restAnimal(a);
        wake();
    }
    /** Where a pet keeps, from its player: beside and a little behind (on the other side from a creature brought). */
    function animalSpot(a) {
        const side = a.pet ? 1.6 : 1;
        return { down: [16 * side, -3], up: [-16 * side, 3], side: [(a.flip ? 17 : -17) * side, 2] }[a.dir] || [16, 0];
    }
    function drawAnimal(a) {
        const m = a.animal;
        const pose = m.moving ? (m.frame % 2 ? 'walk2' : 'walk1') : m.sitting || !m.fed ? 'sit' : 'stand';
        m.pose = pose;
        petFrame(m.sheet, pose, m.dir);
        m.clip.classList.toggle('is-flipped', m.flip);
        m.el.classList.toggle('is-idle', pose === 'stand');
        m.mood.hidden = m.fed || m.moving;
        m.el.style.setProperty('--x', Math.round(m.x - AW / 2));
        m.el.style.setProperty('--y', Math.round(m.y - PET_FEET));
        m.el.style.zIndex = String(Math.round(m.y));
    }
    /** A pet come to a stop: it stands, and sits down after a while. */
    function restAnimal(a) {
        const m = a.animal;
        clearTimeout(m.sitTimer);
        m.sitting = false;
        m.sitTimer = setTimeout(() => { if (a.animal === m && !m.moving) { m.sitting = true; drawAnimal(a); } }, SIT_MS);
    }
    // Where ground is closed about (the mine's rock: setBlocked), a pet keeps behind its player on the way they came, not
    // beside them: beside, in a tunnel one rock wide, is in the rock, and over the rock the pickaxe goes for next (the
    // owner, 2026-12-26). `a.trail`: the points they passed, the newest last.
    const TRAIL_GAP = 13;                // how far behind them, along the way (art pixels)
    const petOpen = (x, y) => grid.openAt(x, y) && !blocked?.(x, y);
    /** The point the way `a` came, TRAIL_GAP behind them; null before they came that far. */
    function trailSpot(a) {
        const t = a.trail || (a.trail = []), last = t[t.length - 1];
        const moved = last ? Math.hypot(a.x - last[0], a.y - last[1]) : Infinity;
        // (a jump, not a walk: put at a place, come in: the way starts again where they are)
        if (moved > 24) { t.length = 0; t.push([a.x, a.y]); } else if (moved >= 2) { t.push([a.x, a.y]); if (t.length > 40) t.shift(); }
        let need = TRAIL_GAP, px = a.x, py = a.y;
        for (let i = t.length - 1; i >= 0; i--) {
            const [qx, qy] = t[i], d = Math.hypot(qx - px, qy - py);
            if (d >= need) return [px + (qx - px) * need / d, py + (qy - py) * need / d];
            need -= d;
            px = qx; py = qy;
        }
        return null;
    }
    /** Moves each pet towards its place by its player. @returns whether one is still on its way */
    function followAnimals(dt, t) {
        let busy = false;
        for (const a of actors) {
            const m = a.animal;
            if (!m || m.el.hidden) continue;
            const at = animalSpot(a);
            let [tx, ty] = [a.x + at[0], a.y + at[1]];
            if (blocked) {
                // (not come that far yet: beside them where that is open ground, else at their feet)
                const behind = trailSpot(a);
                if (behind) [tx, ty] = behind; else if (!petOpen(tx, ty)) [tx, ty] = [a.x, a.y];
                // (far off, after a jump: there at once, not through the rock)
                if (Math.hypot(tx - m.x, ty - m.y) > 40) { m.x = tx; m.y = ty; }
            }
            const d = Math.hypot(tx - m.x, ty - m.y);
            if (d < 0.6) {
                if (m.moving) { m.moving = false; if (!a.moving) { m.dir = a.dir; m.flip = a.flip; } drawAnimal(a); restAnimal(a); }
                continue;
            }
            const go = Math.min(d, SPEED * 1.2 * paceAt(a) * dt + (d > 50 ? d - 50 : 0));       // (never left far behind: as fast as its player, and a little more)
            const [dx, dy] = [(tx - m.x) / d * go, (ty - m.y) / d * go];
            m.x += dx;
            m.y += dy;
            if (Math.abs(dx) > Math.abs(dy) * 1.2) { m.dir = 'side'; m.flip = dx < 0; } else if (dy) { m.dir = dy > 0 ? 'down' : 'up'; m.flip = false; }
            if (!m.moving) { m.moving = true; m.sitting = false; clearTimeout(m.sitTimer); m.frameAt = t; }
            else if (t - m.frameAt >= STEP_MS) { m.frame++; m.frameAt = t; }
            drawAnimal(a);
            busy = true;
        }
        return busy;
    }
    /** Hearts rising from the hero's pet (patted). */
    function hearts() {
        const m = hero.animal;
        if (!m) return;
        for (const [i, dx] of [-6, 0, 6].entries()) {
            const [url, w, ht] = petMark('heart');
            const el = h('span', { class: 'animal-heart', style: { '--dx': dx, '--mw': w, '--mh': ht, 'background-image': `url(${url})`, 'animation-delay': `${i * 150}ms` } });
            m.el.append(el);
            setTimeout(() => el.remove(), 1400 + i * 150);
        }
    }

    const wait = (ms) => new Promise((done) => setTimeout(done, ms));
    const DISH = [13, 9], EAT_MS = 1500;           // (a pet's dish: tools/art/petshop.py DISH; a bite each EAT_MS / 3)
    /** The hero's pet eats `meal` (T.pets.meals) from a dish put down in front of it: three bites, the dish emptied, then it is
     * taken away (it stays where it was put if the pet walks off). Resolves when it is eaten. */
    async function eat(meal) {
        const m = hero.animal;
        if (!m) return;
        const [ox, oy] = m.dir === 'up' ? [0, -5] : m.dir === 'side' ? [m.flip ? -12 : 12, 1] : [0, 4];
        const at = [Math.round(m.x + ox - DISH[0] / 2), Math.round(m.y + oy - DISH[1] + 3)];
        const dish = thing('span', 'animal-dish', at, DISH, m.y + oy + 1, { 'aria-hidden': 'true' });
        const food = pix(`assets/petshop/dish-${meal}.png`, '');          // (four frames, full to clean, run once: css/pets.css)
        food.style.setProperty('--eat', `${EAT_MS}ms`);
        dish.append(h('span', { class: 'strip' }, food));
        things.append(dish);
        m.el.classList.add('is-eating');
        await wait(EAT_MS);
        m.el.classList.remove('is-eating');
        await wait(350);
        dish.remove();
    }
    /** The hero's pet hops for joy and what it brought rises over it (`src`: a picture; `w`, `ht` its size in art pixels; `card`:
     * a card's picture, framed as one). */
    function brought(src, w = 12, ht = 9, card = false) {
        const m = hero.animal;
        if (!m) return;
        m.el.classList.remove('is-hop');
        void m.el.offsetWidth;                     // (again from the start if it was hopping)
        m.el.classList.add('is-hop');
        setTimeout(() => m.el.classList.remove('is-hop'), 700);
        if (!src) return;
        const el = h('span', { class: `animal-gift${card ? ' is-card' : ''}`, style: { '--gw': w, '--gh': ht } }, pix(src, ''));
        m.el.append(el);
        setTimeout(() => el.remove(), 1800);
    }

    // the creature a player brought walks a little behind them (each actor may have one: its `pet`)
    function setPet(a, id) {
        id = id && CARDS[id]?.kind === 'creature' && O.minis[id] ? id : null;
        if ((a.pet?.id || null) === id) return;
        a.pet?.el.remove();
        a.pet = null;
        if (!id) return;
        const [w, ht] = mini(id);
        const el = thing('span', 'buddy', [0, 0], [w, ht], 0, { 'aria-hidden': 'true' });
        el.append(pix(`assets/mini/${id}.png`, ''));
        things.append(el);
        a.pet = { el, id, x: a.x - 14, y: a.y + 2, w, h: ht };
        placePet(a);
        wake();
    }
    function placePet(a) {
        const b = a.pet;
        b.el.style.setProperty('--x', Math.round(b.x - b.w / 2));
        b.el.style.setProperty('--y', Math.round(b.y - b.h));
        b.el.style.zIndex = String(Math.round(b.y));
        b.el.classList.toggle('is-turned', b.x > a.x + 2);
    }
    /** Moves each creature brought towards its place behind its player. @returns whether one is still on its way */
    function follow(dt) {
        let busy = false;
        for (const a of actors) {
            const b = a.pet;
            if (!b || b.el.hidden) continue;
            const back = { down: [0, -11], up: [0, 9], side: [a.flip ? 15 : -15, 1] }[a.dir] || [-14, 2];
            const [tx, ty] = [a.x + back[0], a.y + back[1]];
            const d = Math.hypot(tx - b.x, ty - b.y);
            if (d < 0.6) continue;
            const go = Math.min(d, SPEED * 1.15 * paceAt(a) * dt + (d > 60 ? d - 60 : 0));       // never left far behind (as fast as its player, and a little more)
            b.x += (tx - b.x) / d * go;
            b.y += (ty - b.y) / d * go;
            placePet(a);
            busy = true;
        }
        return busy;
    }

    /** Walks the hero up to `away` art pixels beside a point (a creature), then calls `then`, facing it. */
    function approach([x, y], then, away = 40) {
        if (!inRing(x, y)) { onFenced(null); return false; }      // (as goTo: outside a fight's ring)
        const side = hero.x <= x ? -1 : 1;
        const spot = nearestOpen(walk, x + side * away, y + 1) || nearestOpen(walk, x - side * away, y + 1) || nearestOpen(walk, x, y + 14);
        if (!spot) return false;
        return walkTo(spot, () => { hero.run = false; turn(hero, side < 0 ? 'right' : 'left'); draw(hero); then?.(); });
    }
    /** What the hero is on the way to do (the walk's own callback), or null: a walk given up shows as it changing. */
    function heading() { return hero.onArrive; }
    /** How long, in ms, till the hero is at the end of their walk (0: there, or not walking). */
    function arrivingIn() {
        let d = 0, x = hero.x, y = hero.y;
        for (const [tx, ty] of hero.path) { d += Math.hypot(tx - x, ty - y); x = tx; y = ty; }
        return d / (SPEED * (hero.run ? RUN : 1) * pace()) * 1000;
    }

    /**
     * Plays a fight where it happens, from its events (js/game/battle.js): `units` are the fighters with
     * where they stand, [{ id, cardId, maxHp, x, y, turned, big }] (id as in the events). Health bars and
     * numbers rise over them; a creature that falls fades, and with `escape` the last one of side 1 left
     * standing runs off instead. `onEnd`: told the moment it is decided (what it gave can show at once).
     * A unit may start below its whole health (`hp`: the Giant, as far as the players have worn it down);
     * `onHit(id, hp)`: told each time a unit's health changes, as it shows (the Giant's bar falls with it).
     * @returns a promise kept when it is over and cleared away
     */
    function playFight({ units, events, escape = false, onEnd = null, onHit = null }) {
        const stage = h('div', { class: 'fight-life', 'aria-hidden': 'true' });
        things.append(stage);
        const by = new Map();
        for (const u of units) {
            const [w, ht] = mini(u.cardId).map((v) => v * (u.big ? 2 : 1));
            const fill = h('i');
            const el = thing('span', `fighter ${u.side === 1 ? 'fighter--foe' : ''} ${u.turned ? 'is-turned' : ''} ${u.big ? 'fighter--big' : ''} ${u.frozen ? 'wild--frozen' : ''}`.replace(/\s+/g, ' ').trim(), [u.x - w / 2, u.y - ht], [w, ht], u.y + 1);
            el.append(pix(`assets/mini/${u.cardId}.png`, ''), h('span', { class: 'fighter-hp' }, fill));
            stage.append(el);
            const hp = Number.isFinite(u.hp) ? Math.max(0, Math.min(u.maxHp, u.hp)) : u.maxHp;
            if (hp < u.maxHp) fill.style.width = `${Math.round(hp * 100 / u.maxHp)}%`;
            by.set(u.id, { ...u, el, fill, hp });
        }
        const pop = (u, text, cls, dy = 0) => {
            const n = h('span', { class: `fight-num ${cls}` }, text);
            n.style.setProperty('--x', u.x);
            n.style.setProperty('--y', u.y - mini(u.cardId)[1] * (u.big ? 2 : 1) - 2 + dy);
            stage.append(n);
            setTimeout(() => n.remove(), 900);
        };
        const wait = (ms) => new Promise((r) => setTimeout(r, ms));
        return (async () => {
            let winner = null;
            for (const e of events) {
                const u = by.get(e.unit);
                if (e.t === 'action' && u) {
                    u.el.classList.remove('is-acting');
                    void u.el.offsetWidth;
                    u.el.classList.add('is-acting');
                    await wait(ACT_MS);
                } else if (e.t === 'damage' && u) {
                    u.hp = e.hp;
                    u.fill.style.width = `${Math.max(0, Math.round(e.hp * 100 / u.maxHp))}%`;
                    onHit?.(e.unit, e.hp);
                    if (e.lost > 0 || e.amount > 0) pop(u, `-${e.lost ?? e.amount}`, e.strong ? 'is-strong' : e.weak ? 'is-weak' : '');
                    u.el.classList.remove('is-hit');
                    void u.el.offsetWidth;
                    u.el.classList.add('is-hit');
                } else if (e.t === 'heal' && u) {
                    u.hp = e.hp;
                    u.fill.style.width = `${Math.max(0, Math.round(e.hp * 100 / u.maxHp))}%`;
                    onHit?.(e.unit, e.hp);
                    if (e.amount > 0) pop(u, `+${e.amount}`, 'is-heal');
                } else if (e.t === 'trigger' && u && e.name) {
                    // (a passive at work, a Giant's relic's above all: its name over the creature for a moment, a little above
                    // where the numbers pop, as the Cave shows it. Map fights left it out till 0.48.17: round 4's bug hunt, G6)
                    pop(u, e.name, 'is-word', -8);
                    await wait(ACT_MS / 2);
                } else if (e.t === 'death' && u) {
                    u.el.classList.add('is-down');
                } else if (e.t === 'end') {
                    winner = e.winner;
                }
            }
            if (escape && winner === 1) {
                for (const u of by.values()) if (u.side === 1 && u.hp > 0) { u.el.classList.add('is-fleeing'); pop(u, 'Escaped!', 'is-word'); }
            }
            onEnd?.(winner);
            await wait(END_MS);
            stage.remove();
            return winner;
        })();
    }

    /** A plate standing over a point of the world, not a place: { at: [x, y], head, text }, or null for none. */
    let sign = null;
    function setSign(s) {
        if (!s) { sign?.remove(); sign = null; return; }
        if (!sign) { sign = h('span', { class: 'place-label world-sign', 'aria-hidden': 'true' }, h('b'), h('i')); labels.append(sign); }
        sign.style.setProperty('--x', s.at[0]);
        sign.style.setProperty('--y', s.at[1]);
        if (sign.dataset.head !== (s.head || '')) { sign.dataset.head = s.head || ''; setText(sign.firstChild, s.head || ''); }
        if (sign.dataset.text !== (s.text || '')) { sign.dataset.text = s.text || ''; setText(sign.lastChild, s.text || ''); }
    }

    /** Words (and pictures) floating up over a point for a moment: what a fight gave. */
    function bubble([x, y], parts, { lost = false, ms = BUBBLE_MS, cls = '', tap = false } = {}) {
        const el = h('div', { class: `loot-bubble ${lost ? 'is-lost' : ''} ${cls}`.replace(/\s+/g, ' ').trim(), role: 'status' }, parts);
        // `tap`: a tap takes it away at once
        if (tap) {
            el.classList.add('is-tappable');
            el.title = tr('Tap to close');
            el.addEventListener('click', (e) => { e.stopPropagation(); el.classList.add('is-going'); setTimeout(() => el.remove(), 250); });
        }
        el.style.setProperty('--x', Math.round(x));
        el.style.setProperty('--y', Math.round(y));
        tags.append(el);
        // over a creature at the edge of the screen it is moved in, to be read whole
        // (measured by its middle and its own width: it is still small as it pops up)
        const b = el.getBoundingClientRect();
        const v = view.getBoundingClientRect();
        const [left, right] = [b.left + b.width / 2 - el.offsetWidth / 2, b.left + b.width / 2 + el.offsetWidth / 2];
        const shift = Math.max(0, v.left + 4 - left) - Math.max(0, right - (v.right - 4));
        if (shift) el.style.marginLeft = `${Math.round(shift)}px`;
        setTimeout(() => el.classList.add('is-going'), ms - 500);
        setTimeout(() => el.remove(), ms);
    }

    /** How long a fight of these events plays, till it is decided (ms). */
    const fightMs = (events) => events.filter((e) => e.t === 'action').length * ACT_MS;

    /**
     * Something of the page's own standing at a point of the world (the fishing on the pier): it moves with
     * the world, over everything in it; or, with `under` (a point's y), among the things there, just behind
     * whatever stands at that y (the rod in the hero's hands: the hero's body is in front of its handle).
     * `inView`: moved in from the screen's sides, to be seen whole (the fishing needle out over a River on a phone).
     * @returns a function that takes it away
     */
    function pin([x, y], el, { under = null, inView = false } = {}) {
        el.style.setProperty('--x', Math.round(x));
        el.style.setProperty('--y', Math.round(y));
        el.classList.add('world-pin');
        if (under == null) tags.append(el);
        else {
            el.style.zIndex = String(Math.round(under) - 1);
            things.append(el);
        }
        if (inView) keepInView(el);
        return () => el.remove();
    }
    /** Moves a pinned thing in from the screen's sides, to be seen whole. */
    function keepInView(el) {
        el.style.marginLeft = '';
        const b = el.getBoundingClientRect();
        const v = view.getBoundingClientRect();
        const shift = Math.max(0, v.left + 4 - b.left) - Math.max(0, b.right - (v.right - 4));
        if (shift) el.style.marginLeft = `${Math.round(shift)}px`;
    }

    /**
     * A beaten boss's reward: a big chest falls onto (x, y), bounces and glows; a tap opens it (or it opens
     * by itself after `waitMs`), with a burst of light. @returns a promise kept when it is open; the chest
     * goes a little after.
     */
    function dropChest([x, y], { waitMs = 3000, stayMs = 4500 } = {}) {
        return new Promise((done) => {
            let opened = false;
            const img = pix('assets/world/chest.png', '');
            const el = h('button', { type: 'button', class: 'boss-chest', 'aria-label': 'A chest: open it', onClick: () => open() },
                h('span', { class: 'boss-chest-glow', 'aria-hidden': 'true' }),
                h('span', { class: 'boss-chest-rays', 'aria-hidden': 'true' }, Array.from({ length: 8 }, () => h('i'))),
                img);
            el.style.setProperty('--x', Math.round(x));
            el.style.setProperty('--y', Math.round(y));
            tags.append(el);
            const timer = setTimeout(() => open(), waitMs);
            function open() {
                if (opened) return;
                opened = true;
                clearTimeout(timer);
                img.src = 'assets/world/chest-open.png';
                el.classList.add('is-open');
                el.disabled = true;
                done();
                setTimeout(() => el.classList.add('is-going'), stayMs - 500);
                setTimeout(() => el.remove(), stayMs);
            }
        });
    }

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
    setNight(night);              // (as it is when the world is drawn: main.js keeps it up to date)
    setAnimal(hero, me.animal);   // (the pet following the player, if one does)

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
         * words over them, { was, text } an old price crossed out before a new one, { mark } one of MARKS, `icon`: 'coin' a coin before the words. With `inside`, the words stand in the picture's dark
         * opening instead of over it.
         */
        update(info) {
            let plates = false;
            for (const p of Object.values(places)) {
                const now = info[p.id] || {};
                if (now.name && now.name !== p.name) {          // (a stand whose thing changes with the date: js/ui/clothes.js)
                    p.name = now.name;
                    p.said = null;
                    p.btn.dataset.name = now.name;
                }
                const text = now.status || '';
                if (text !== p.said) {                     // asked every second: only what changed is touched
                    p.said = text;
                    p.btn.setAttribute('aria-label', text ? inLang('{place}. {state}', { place: p.name, state: text }) : tr(p.name));
                }
                if ((now.own || '') !== (p.btn.dataset.own || '')) p.btn.dataset.own = now.own || '';   // (a tick on the player's own thing: css/clothes.css)
                // (a place that is not there now, `gone`: the Christmas present while it cannot be claimed, js/ui/places.js)
                if (!!now.gone !== !!p.gone) {
                    p.gone = !!now.gone;
                    p.btn.hidden = p.gone;
                    p.label.hidden = p.gone;
                }
                // (a picture that follows the save: the Christmas present, drawn open once opened: js/ui/places.js)
                if (now.sprite && now.sprite !== p.sprite) {
                    p.sprite = now.sprite;
                    if (openPlace !== p.id || !p.open) p.img.src = art(now.sprite);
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
                setText(p.named, plate?.name ? p.name : plate?.head || plate?.was || '');
                p.label.dataset.sale = plate?.was ? 'on' : '';        // (a price cut: the old one crossed out before it, css/clothes.css)
                setText(p.status, plate?.text || '');
                p.label.dataset.icon = plate?.icon || '';             // (a coin before a price: css/clothes.css)
                p.label.dataset.tone = plate?.tone || '';             // ('own': green, a thing that is the player's: css/pets.css)
                const m = MARKS[plate?.mark];
                p.label.dataset.mark = m ? plate.mark : '';
                p.mark.replaceChildren(...(m ? [h('span', { class: 'strip', style: { '--w': m.size[0], '--h': m.size[1] } }, picture(`assets/icon/mark-${plate.mark}.png`, m.frames, m.ms))] : []));
                p.plateH = plate && !inside ? p.label.offsetHeight : 0;
                if (notes.has(p.id)) plates = true;
            }
            if (plates) fitNotes();          // (a note over a place whose plate came, went or grew: over the plate)
        },
        setRing,
        setNotes,
        /** The props with a `when` that show: a Set of their keys (the others are hidden). */
        setWhen(keys) {
            for (const w of whens) {
                const on = keys.has(w.when);
                if (on && !w.el.firstChild) w.el.append(picture(w.src, w.frames, w.ms));
                w.el.hidden = !on;
            }
        },
        /** The notes pinned now and whether each shows: { id: shown } (tests). */
        get notes() { return Object.fromEntries([...notes].map(([id, n]) => [id, !n.el.hidden])); },
        setCreatures,
        setWords,
        setGifts,
        setMerchant,
        get merchant() { return merchant && { key: merchant.key, x: merchant.x, y: merchant.y }; },
        setShakes,
        /** The tag in the view's corner: its pictures and words (and `title`), or null for none. */
        setBadge(parts, title = '') { badge.hidden = !parts; badge.replaceChildren(...(parts || [])); badge.title = tr(title); },
        /** Whether the corner's tag shows. */
        get badgeShown() { return !badge.hidden; },
        setFireflies,
        /** The fireflies out, as drawn: [{ key, x, y }] */
        get fireflies() { return [...flies].map(([key, f]) => ({ key, x: f.x, y: f.y })); },
        setNightThings,
        /** Night life's things out, as drawn: [{ key, x, y }] (x, y: the ground walked into) */
        get nightThings() { return [...lives].map(([key, t]) => ({ key, x: t.x, y: t.y })); },
        shootStar,
        wiggle,
        goTo,
        reach,
        throwBall,
        /** The gifts lying about, as drawn: [{ key, x, y }] */
        get gifts() { return [...gifts].map(([key, g]) => ({ key, x: g.x, y: g.y })); },
        setSign,
        /** What the sign says, for the walk-through, or null. */
        get sign() { return sign && sign.textContent; },
        /** The creature the player brought to walk behind the hero (its design), or null. */
        setBuddy(id) { setPet(hero, id); },
        /** Hides a creature brought (while it fights): the hero's, or another player's by key. */
        holdBuddy(on, key = null) {
            const a = key ? others.get(key)?.actor : hero;
            if (!a?.pet) return;
            a.pet.el.hidden = !!on;
            if (!on) { a.pet.x = a.x - 14; a.pet.y = a.y + 2; placePet(a); wake(); }
        },
        /** Where another player is drawn, by key, or null. */
        /** The way another player faces whenever they stand still (`way`: up, down, left, right; null: as they came). */
        faceOther(key, way) {
            const a = others.get(key)?.actor;
            if (!a || a.rest === way) return;
            a.rest = way || null;
            if (way && !a.moving && !a.path.length) { turn(a, way); draw(a); }
        },
        playerAt(key) { const a = others.get(key)?.actor; return a ? [a.x, a.y] : null; },
        approach,
        heading,
        arrivingIn,
        playFight,
        fightMs,
        bubble,
        dropChest,
        /** The creatures standing about, as drawn: [{ key, cardId, x, y }] */
        get creatures() { return [...wilds].map(([key, w]) => ({ key, cardId: w.id, x: w.x, y: w.y, plate: w.plate.textContent })); },
        get buddy() { return hero.pet && { cardId: hero.pet.id, x: hero.pet.x, y: hero.pet.y, hidden: hero.pet.el.hidden }; },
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
        pin,
        /** Shuts a shop's panel as its X does (a bench switched off by the owner: js/ui/main.js shutOut). @returns whether one was open */
        closePanel() {
            if (!panelEl || !panelClose) return false;
            panelClose();
            if (panelEl) this.setPanel(null);
            return true;
        },
        /**
         * Draws a fight's ring and keeps the hero inside it ({ at: [x, y], r: [rx, ry] }, an oval), or takes it
         * away (null). Places outside it cannot be walked to meanwhile (onFenced is told instead). With
         * `hidden`, the ring is not drawn (a fight the hero stands still for: only the places are held back).
         */
        fence(f) {
            fenced = f ? { at: [...f.at], r: [...f.r] } : null;
            ringEl.hidden = !fenced || !!f.hidden;
            box.classList.toggle('is-fight', !!fenced);          // (the pinned notes away meanwhile: css/notes.css)
            if (fenced) {
                drawRing(fenced);
                // somebody standing outside (should not happen: fights start inside) is brought in
                if (!inRing(hero.x, hero.y)) { const p = nearestOpen(walk, fenced.at[0], fenced.at[1]); if (p) { hero.x = p[0]; hero.y = p[1]; hero.path = []; draw(hero); } }
                else if (hero.path.length && !hero.path.every(([x, y]) => inRing(x, y))) { hero.path = []; hero.onArrive = null; setGoal(null); }
            }
        },
        /** Whether a point is inside the ring of the fight on now (always, with none). */
        inRing,
        /** Closes more ground to the hero: `fn(x, y)` true where it is closed (the mine's rock), or null. */
        setBlocked(fn) { blocked = fn || null; },
        setFaster(fn) { faster = fn || null; },
        /** A new layer over the world, placed in art pixels like everything in it (a fight's fighters). Remove it when done. */
        layer() {
            const el = h('div', { class: 'world-layer' });
            things.append(el);
            return el;
        },
        /** Screen pixels at the view's bottom with a bar over them (the mine's tools at the bottom in the middle): the camera
         *  goes that much further down, so what is at the world's bottom edge (the hero coming in) stands above the bar,
         *  not behind it; past the edge, the place's own tile. 0: none (every other place). `least`: the share of the view
         *  kept above it at the least (a townsperson's window, js/ui/folk.js: 0, the hero above it however tall it is).
         *  The scale stays as it is (rule 6): only the view moves. */
        setBottom(px, least = 0.5) {
            const v = Math.max(0, Math.round(Number(px) || 0));
            const l = v ? Math.min(0.5, Math.max(0, Number(least) || 0)) : 0.5;
            if (v === bottomRoom && l === bottomLeast) return;
            bottomRoom = v;
            bottomLeast = l;
            view.style.setProperty('--room-bottom', `${v}px`);          // (the joystick stands above that bar)
            camera();
            placeNotes();                       // (the view from each place's spot changed with it)
        },
        /** Holds the view on a point of the world [x, y] in place of the hero, at the same scale (rule 6), till the hero
         *  moves; or (null) follows the hero again. */
        aim(point) {
            aimAt = point ? { at: [...point], from: [hero.x, hero.y] } : null;
            camera();
        },
        /** Shows a part of the world [x0, y0, x1, y1] whole and holds still on it, or (null) as before. */
        frame(b) {
            focusBox = b ? [...b] : null;
            resize();
        },
        /** Puts an element under the world in place of the hint (the fight's panel), or (null) takes it away. With `onClose`, the
         * panel gets an X in its corner that calls it (a shop's big panels: the user's ask). */
        setPanel(el, onClose = null) {
            panelEl?.remove();
            panelEl = el || null;
            panelClose = panelEl ? onClose : null;
            if (panelEl && onClose) panelEl.prepend(h('button', { type: 'button', class: 'panel-x', 'aria-label': 'Close', title: 'Close', onclick: (e) => { e.stopPropagation(); onClose(); } }, 'X'));
            if (panelEl) box.append(panelEl);
            box.classList.toggle('has-panel', !!panelEl);
            resize();
        },
        /** `fn(x, y)` is asked first about every tap on the world (art pixels); true: it was its, nothing more is done. */
        /** `first`: before those already there (the River's bottle goes before a cast on the water). */
        tapFirst(key, fn, { first = false } = {}) {
            firstTaps.delete(key);
            if (!fn) return;
            const rest = first ? [...firstTaps] : [];
            if (first) firstTaps.clear();
            firstTaps.set(key, fn);
            for (const [k, f] of rest) firstTaps.set(k, f);
        },
        /** Whether the hero's feet may be at (x, y). */
        openAt: (x, y) => walk.openAt(x, y),
        /** Whether the hero is kept where they are (root). */
        get rooted() { return rooted; },
        /** Keeps the walk on to its end (true), or lets it be changed again (false). */
        commit(on) {
            clearTimeout(commitTimer);
            committed = !!on;
            if (committed) commitTimer = setTimeout(() => { committed = false; }, COMMIT_MS);
        },
        /** Keeps the hero where they are (taps on the world and the walking keys do nothing), or lets them go. */
        root(on) {
            rooted = !!on;
            if (rooted) { held.clear(); pad = null; hero.path = []; hero.onArrive = null; setGoal(null); }
            stickEl.classList.toggle('is-off', rooted);                // (the joystick greyed while it can do nothing)
        },
        /** Draws a place with another of its pictures (the Lake's rod, as the one the player owns). */
        setSprite(id, sprite, ms = 0) {
            const p = places[id];
            if (!p || (p.sprite === sprite && !ms)) return;
            p.sprite = sprite;
            if (openPlace !== id || !p.open) p.img.src = art(sprite);
            // (`ms`: a strip of as many frames as its own played at that pace, from its first frame: the smith's hammer)
            const f = S.places[id]?.frames || 1;
            if (ms && f > 1) { p.img.style.animation = 'none'; void p.img.offsetWidth; p.img.style.animation = `strip-run ${f * ms}ms steps(${f}) infinite`; }
        },
        /** Stands the hero at a place at once (when a menu was opened some other way than by walking). */
        /** Whether the hero stands at a place's spot (as close as `put` leaves it be). */
        standsAt(id) {
            const p = places[id];
            return !!p && Math.hypot(p.spot[0] - hero.x, p.spot[1] - hero.y) <= NEAR;
        },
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
        /** The player's own name, cloak or hat changed (`badge`: the badge worn by the name; left as it is when not said). */
        setMe({ name, look, hat, aura, drink, animal, badge, crown }) { dress(hero, name, wearing(look, hat)); setAura(hero, aura); setDrink(hero, drink); setAnimal(hero, animal); if (badge !== undefined) setBadge(hero, badge); setCrown(hero, crown); },
        /** What the hero carries in hand while shopping ('basket'), or null. */
        setCarry(kind) { setCarry(hero, kind); },
        /** What a tap on the hero's own pet does. */
        onAnimal(f) { onAnimal = f; },
        /** Hearts rise from the hero's pet. */
        hearts,
        eat,
        brought,
        /** The hero's pet as drawn, or null. */
        get animal() { const m = hero.animal; return m && { id: m.id, key: m.key, x: m.x, y: m.y, fed: m.fed, sitting: m.sitting, moving: m.moving }; },
        /** The player went away from the game, or came back: the hero shows it as everybody else's does. */
        setAway(away) { rest(hero, away); },
        setPlayers,
        setGuests,
        setFolk,
        /** The townsperson under a point of the world (art pixels), or null. */
        folkAt: (x, y) => folkAtPoint(x, y),
        /** Where a townsperson stands now ([x, y]: their feet), or null. */
        folkPos(key) { const a = folks.get(key)?.actor; return a ? [Math.round(a.x), Math.round(a.y)] : null; },
        /** Told where the hero's feet are after each step they take ((x, y) => {}), or nobody (null). */
        onStep(f) { onHeroStep = f; },
        /** The tall grass here: `at(x, y)` whether a point is in it, `src` the strip drawn over the feet of a player in it; null: none. */
        setGrass(at, src) { inGrass = at; grassOver = src || ''; for (const a of actors) draw(a); },
        setNight,
        get night() { return nightOn; },
        showMoment,
        say,
        get near() { return near; },
        get hero() { return { x: hero.x, y: hero.y, moving: hero.moving, dir: hero.dir, facing: hero.dir === 'side' ? (hero.flip ? 'left' : 'right') : hero.dir, steering: !!drag?.on }; },
        /** Turns the hero to look a way ('up', 'down', 'left', 'right'). */
        face(dir) { turn(hero, dir); draw(hero); },
        /** The other players as they are drawn: [{ key, name, look, x, y, moving, afk }] */
        get players() { return [...others].map(([key, { actor: a }]) => ({ key, name: a.named.textContent, look: a.look, x: a.x, y: a.y, moving: a.moving, afk: a.away, pet: a.pet?.id || null, facing: a.dir === 'side' ? (a.flip ? 'left' : 'right') : a.dir, badge: a.badgeId })); },
        /** The hero's sheet (its cloak, and hat), for the walk-through. */
        get wearing() { return hero.look; },
        stop() {
            idle();
            clearInterval(ringTimer);
            for (const a of actors) clearTimeout(a.saidTimer);
            if (raf) cancelAnimationFrame(raf);
            snowStop();
            off.abort();
            watcher?.disconnect();
        },
    };
}
