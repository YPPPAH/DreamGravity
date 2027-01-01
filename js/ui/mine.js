// The mine under the Mountains, as the player sees and digs it (the rules: js/game/mine.js).
// - The day's rock is drawn on a canvas just over the floor: rock nobody has seen is dark; rock beside floor shows
//   what it is (dirt, stone, hard rock, an ore, a find), its face where the floor is below it, cracks as it is hit.
// - The rock closes the ground (world.setBlocked); a tap on rock beside floor walks up to it and swings at it until it
//   gives way (or the player walks off). No lamp: dig as long as you like.
// - Hits are played here at once and sent a few at a time (mineHit); the server counts them on the shared rock and
//   gives what the cells this player's hits broke held (a rock's finds and XP are the last hitter's). Everybody's hits
//   are asked for now and then (mineLook) and told to the others on the same floor as they come (the lobby's 'dig': each
//   floor its own room, 'mine', 'mine2'), so the rock cracks and opens for everybody.
// - The mine is dark: the light is round the hero.
// - Supplies from the tool shed are put down from the bar at the bottom in the middle, an inventory bar (js/game/minework.js):
//   supports, lanterns and rails on the dug floor, for everybody (the server keeps them, as the hits); dynamite on rock
//   beside the floor. Before them the pickaxe held, in a slot of its own: framed while a tap on rock digs (no supply in
//   hand). The view goes that much further down (world.setBottom): the hero coming in at the map's bottom edge stands
//   above the bar.
// - The floor and the time till the mine collapses (made anew, at midnight UTC) are in the top bar (`line`, put there by
//   js/ui/main.js), not over the mine.
// - At night the night's crystal veins glow (veinsOf): drawn over their rock, seen and not, each with a little light of
//   its own in the dark. One broken is sent at once: its crystal is told when the server says it was this player's hit.
// - Floors (setHere(floor)): the way down is a hard rock like the others in the first floor's top rows, anywhere on the
//   floors below, looking like the rock it took the place of (gateOf, lay.gateLook); once
//   anybody broke it, a shaft is there for everybody that day. A tap on it climbs down (mineDown, then the scene of the
//   floor below: js/ui/scenes.js FLOORS), or says the Mining level it takes (the padlock, as other locks). A floor below
//   is drawn and dug as the first is, on its own grid (`g`) and in its own colours (js/data/mine-deep.js); the rope in its
//   middle is the way out. A new day there sends the player back up: the shaft is somewhere else in the new mine.
// - Hardness: rock two or more harder than the pickaxe held is drawn a little darker; a tap on it swings nothing (no
//   swing, no pace spent): its sparks fly off with a clink, and a toast names the least pickaxe that breaks it.
// - The mine's treasures (js/game/minetreasure.js): one in a rock this player broke jumps out of it at the break (its dice
//   are the save's, as the finds'); its number comes with the server's answer, and then it is told as one fished up or
//   shaken out is: the moment over the head, the news in the chat, a toast. The Heart of the Mountain's Fortune and the
//   Dragon Fossil's XP are told at the break too (the save's own dice, as the server's).
import { MINE } from '../data/mine.js';
import { T } from '../data/tuning.js';
import { CELL, mineLayout, isRock, hpAt, canHit, floorAt, seenAt, reachedFloor, cellXY as xyOf, sides as sidesOf, round8 as roundOf, depthOf, ALL_ORES, FIND_KINDS, veinsOf, veinNight,
    geoOf, floorScene, floorTune, gotKey, xpOf, wentDown, miningInfo, hardAt, hitsToSend } from '../game/mine.js';
import { litAt, canPut, CODE_THING, KIT_KINDS, KIT_NAMES, kitOf, tooHardFor } from '../game/minework.js';
import { pickOf, swingHits, swingCut, pickFor } from '../game/pickaxes.js';
import { PUT_KINDS, BLAST_KINDS, USE_KINDS, FLARE_CELL, FLARE_OPEN, WARP_HERE, bellOn, runs, fortuneAt } from '../game/mineitems.js';
import { rollRelic } from '../game/relics.js';
import { rockFinds, stoneLevel } from '../game/fortune.js';
import { rollBoots } from '../game/boots.js';
import { rollTreasure, rockXp } from '../game/minetreasure.js';
import { treasurePct } from '../game/event.js';
import { gotCard, isRelic } from '../game/cards.js';
import { miningLevelParts, miningLevelToast } from './levelup.js';
import { CARDS } from '../data/cards.js';
import { h, pix, icon, num, duration, button, setText } from './dom.js';
import { now, dateKey } from './platform.js';
import { every } from './clock.js';
import { lockTag, lockSay } from './locks.js';

const SEND_MS = 8000;                      // hits waiting are sent this often (each sending writes the save: not too often)
// (a rock given way is sent sooner, at most this often: the rock behind it, dug by another player, counts at the server only
// once this one is there; and supplies put on the new floor, or dynamite on the new face, are checked against it)
const BREAK_MS = 2500;
const PERIOD = MINE.period;                // the rock's tops and the floor repeat every so many cells
const LOOK_MS = 12000;                     // everybody's hits asked for this often while in the mine
const DAY_MS = 24 * 3600 * 1000;
const hash = (i) => ((i * 2654435761) >>> 0) % 997;
/** The start cavern's lanterns of a floor's scene: their light in the dark. */
const lanternsOf = (scene) => scene.props.filter((p) => p.sprite === 'lantern').map((p) => [p.at[0] + p.size[0] / 2, p.at[1] + 4]);

export function createMine({ ui, store, world, lobby }) {
    let here = false;
    // the floor shown (1: the first, under the Mountains' door), its grid and its pictures: every cell number here is of it
    let floor = 1, g = geoOf(1), COLS = g.cols, ROWS = g.rows, TILES = MINE.tiles, COLOURS = MINE.colours, LANTERNS = lanternsOf(MINE);
    const cellXY = (i) => xyOf(i, g), sides = (i) => sidesOf(i, g), round8 = (i) => roundOf(i, g);
    /** The rock a cell is drawn as: an ore or a find on stone near the way in, hard rock further; the way down as hard rock. */
    const baseOf = (kind, cx, cy) => (kind === 'wall' ? 'wall' : ['dirt', 'stone', 'hard'].includes(kind) ? kind : kind === 'gate' ? lay?.gateLook || 'hard' : depthOf(cx, cy, g) < 0.62 ? 'stone' : 'hard');
    function setFloor(f) {
        const scene = floorScene(f);
        floor = f; g = geoOf(f); COLS = g.cols; ROWS = g.rows; TILES = scene.tiles; COLOURS = scene.colours; LANTERNS = lanternsOf(scene);
    }
    /** The move's floor, said only below the first (the first floor's moves are as they always were). */
    const onFloor = (f = floor) => (f > 1 ? { floor: f } : {});
    /** Floor one can stand on: reached, and not the shaft down (nobody stands in it). */
    const stand = (j) => reached.has(j) && j !== lay?.gate;
    let day = null, lay = null;
    const told = new Map();                // everybody's hits on each cell, as last heard (the server, the others)
    const flying = new Map();              // this player's hits sent, not answered yet
    const waiting = new Map();             // this player's hits not sent yet (as they count on the rock)
    const waitSw = new Map();              // the swings they were (what is sent: beside a support a swing counts more)
    const things = new Map();              // what is put down in the mine: cell -> 'support' | 'lantern' | 'rail' (the server's)
    const pend = new Map();                // what this player put down, not answered yet
    let all = new Map();                   // both
    const syncThings = () => { all = new Map([...things, ...pend]); };
    const seen = (i) => seenAt(lay, hits, i, reached) || litAt(all, i);
    let tool = null;                       // the supply in hand ('support', ..., 'dynamite', 'charge', 'drill'), or null: digging
    let flareLit = false;                  // a Flare burns on this floor today (the server's: a look tells it, js/game/mineitems.js)
    const total = (i) => (told.get(i) || 0) + (flying.get(i) || 0) + (waiting.get(i) || 0);
    const hits = { get: total };           // (what the rules read: js/game/mine.js)
    let canvas = null, pen = null, unpin = null, darkEl = null, unDark = null, tiles = null, stopBeat = null;
    let dig = null;                        // { cell, at: [x, y], timer }
    let sendTimer = 0, lookTimer = 0, sending = null, lastSent = 0;
    const shown = new Set();               // cells whose finds were told already (at the break, before the server answers)
    const foretold = new Set();            // cells broken here and told at the break, not yet said so by the server
    const xpAhead = new Map();             // the Mining XP shown at a break (cell -> XP), taken back if the cell was not this player's
    const dugAhead = new Map();            // cells whose treasures jumped out at the break (cell -> how many: js/game/minetreasure.js)
    let closing = false;                   // (the page is about to load again: what is waiting is sent, nothing asked after)
    const NONE = new Set();
    let night = null, veins = NONE;        // the night now (null by day) and its crystal veins in this mine
    /** Whether a cell is a vein glowing now: one of the night's, not given way. */
    const glowing = (i) => veins.has(i) && !floorAt(lay, hits, i);
    /** The night and its veins as they are now (the mine's day, the clock): true when that changed. */
    function nightNow() {
        const n = lay && floor === 1 ? veinNight(now()) : null;
        const v = n ? veinsOf(day, n) : NONE;
        if (n === night && v === veins) return false;
        night = n;
        veins = v;
        return true;
    }


    // ---------------------------------------------------------------- the rock, drawn
    let reached = new Set();               // the floor reached from the way in, as drawn (reachedFloor)
    let pickNow = null;                    // the pickaxe held, as drawn: { id }
    let cuts = new Map();                  // what a swing counts on each hardness, as drawn (swingCut: the Diamond Tip's too)
    /** Rock the pickaxe held does not break at all (two or more harder than it; with the Diamond Tip, three). */
    const tooHard = (i) => {
        if (!isRock(lay.kinds[i])) return false;
        const rock = hardAt(lay, i);
        if (!cuts.has(rock)) cuts.set(rock, swingCut(store.save, rock, now()));
        return !cuts.get(rock);
    };
    // what shows through the rock (js/game/mineitems.js, js/game/relics.js): the Echo Bell's chests, geodes and fossils on
    // its floor; the Miner's Helmet's ore and the Void Lens's chests and own treasures round the hero (`from`: the hero's
    // cell when last looked); worked out as the mine is drawn
    const sight = { bell: false, ore: 0, chest: 0, from: -1, treasures: null };
    function sightNow() {
        const s = store.save, t = now();
        sight.bell = !!lay && bellOn(s, day, floor, t);
        sight.ore = treasurePct(s, 'oreSee', t);
        sight.chest = treasurePct(s, 'chestSee', t);
        if (sight.chest && !sight.treasures && lay) {
            sight.treasures = new Set();
            for (let i = 0; i < lay.g.size; i++) if (isRock(lay.kinds[i]) && rollTreasure(s.seed, day, i, floor)) sight.treasures.add(i);
        }
        const me = world().hero;
        sight.from = Math.floor(me.y / CELL) * COLS + Math.floor(me.x / CELL);
    }
    const near = (i, r) => { const [x, y] = cellXY(i), [u, v] = cellXY(sight.from); return (x - u) ** 2 + (y - v) ** 2 <= r * r; };
    /** Whether a cell's rock shows through the dark now (not given way): what the bell, the helmet or the lens shows. */
    function shows(i) {
        const kind = lay.kinds[i];
        if (!isRock(kind) || floorAt(lay, hits, i)) return false;
        if (sight.bell && (kind === 'chest' || kind === 'bigchest' || kind === 'geode' || kind === 'fossil')) return true;
        if (sight.ore && ALL_ORES.includes(kind) && near(i, sight.ore)) return true;
        return !!sight.chest && (kind === 'chest' || kind === 'bigchest' || sight.treasures?.has(i)) && near(i, sight.chest);
    }
    function draw() {
        if (lay) reached = reachedFloor(lay, hits);
        pickNow = pickOf(store.save);
        cuts = new Map();
        sightNow();
        if (!pen || !lay || !tiles?.complete) return;
        pen.clearRect(0, 0, canvas.width, canvas.height);
        for (let i = 0; i < COLS * ROWS; i++) cellDraw(i);
        shaftShow();
        markShow();
    }
    /** A treasure's glint on a rock (the Void Lens): a little gold star, a ring of light round it. */
    function glintDraw(x, y) {
        pen.fillStyle = 'rgba(255, 214, 90, .35)';
        pen.fillRect(x + 4, y + 4, 8, 8);
        pen.fillStyle = '#ffe680';
        pen.fillRect(x + 7, y + 3, 2, 10);
        pen.fillRect(x + 3, y + 7, 10, 2);
        pen.fillStyle = '#fffbe8';
        pen.fillRect(x + 7, y + 7, 2, 2);
    }
    // ---------------------------------------------------------------- the way down marked: a Flare lit, the Deep Map held
    // (a mark on its rock, seen through the dark; an arrow at the view's edge pointing to it while it is off the screen)
    let markEl = null, markOff = null, markAt = null, arrowEl = null;
    const markOn = () => here && lay && lay.gate !== null && !reached.has(lay.gate) && (flareLit || treasurePct(store.save, 'gateMap', now()) > 0);
    function markShow() {
        if (!markOn()) { markOff?.(); markOff = null; markEl = null; markAt = null; if (arrowEl) arrowEl.hidden = true; return; }
        if (markAt === lay.gate && markEl) return;
        markOff?.();
        const [cx, cy] = cellXY(lay.gate);
        markEl = h('span', { class: `mine-mark ${flareLit ? 'is-flare' : ''}`.trim(), 'aria-hidden': 'true' }, pix('assets/mine/mark-down.png', ''));
        markOff = world().pin([cx * CELL + CELL / 2, cy * CELL + CELL / 2], markEl, { under: 99998 });
        markAt = lay.gate;
    }
    function arrowShow() {
        if (!markEl || !here) { if (arrowEl) arrowEl.hidden = true; return; }
        if (!arrowEl) { arrowEl = h('span', { class: 'mine-arrow', 'aria-hidden': 'true' }, pix('assets/mine/mark-arrow.png', '')); world().el.append(arrowEl); }
        const v = world().el.getBoundingClientRect(), m = markEl.getBoundingClientRect();
        const mx = m.left + m.width / 2 - v.left, my = m.top + m.height / 2 - v.top;
        const pad = 26, bottom = v.height - (kitEl ? v.bottom - kitEl.getBoundingClientRect().top + 8 : 0);
        if (mx >= pad && my >= pad && mx <= v.width - pad && my <= bottom - pad) { arrowEl.hidden = true; return; }
        // (on the line from the view's middle to the mark, where it leaves the view: turned to point along it)
        const cx = v.width / 2, cy = bottom / 2, dx = mx - cx, dy = my - cy;
        const k = Math.min((cx - pad) / Math.max(1e-6, Math.abs(dx)), (cy - pad) / Math.max(1e-6, Math.abs(dy)));
        arrowEl.hidden = false;
        arrowEl.style.left = `${Math.round(cx + dx * k)}px`;
        arrowEl.style.top = `${Math.round(cy + dy * k)}px`;
        arrowEl.style.transform = `translate(-50%, -50%) rotate(${Math.round((Math.atan2(dy, dx) * 180) / Math.PI)}deg)`;
    }
    /** The hero walked to another cell: what the helmet and the lens show round it, drawn again. */
    function sightMoved() {
        if (!pen || !lay || (!sight.ore && !sight.chest)) return;
        const was = sight.from, me = world().hero;
        const at = Math.floor(me.y / CELL) * COLS + Math.floor(me.x / CELL);
        if (at === was) return;
        const r = Math.max(sight.ore, sight.chest) + 1;
        const cells = new Set();
        for (const c of [was, at]) {
            if (c < 0) continue;
            const [x0, y0] = cellXY(c);
            for (let y = Math.max(0, y0 - r); y <= Math.min(ROWS - 1, y0 + r); y++) for (let x = Math.max(0, x0 - r); x <= Math.min(COLS - 1, x0 + r); x++) cells.add(y * COLS + x);
        }
        sight.from = at;
        redraw([...cells]);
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
        pickNow = pickOf(store.save);
        for (const i of cells) { const [cx, cy] = cellXY(i); pen.clearRect(cx * CELL, cy * CELL, CELL, CELL); cellDraw(i); }
        markShow();
    }
    const put = (name, dx, dy, sx = 0, sy = 0, w = null, hh = null) => {
        const b = TILES[name];
        if (b) pen.drawImage(tiles, b[0] + sx, b[1] + sy, w ?? b[2], hh ?? b[3], dx, dy, w ?? b[2], hh ?? b[3]);
    };
    function cellDraw(i) {
        const [cx, cy] = cellXY(i);
        const x = cx * CELL, y = cy * CELL;
        const kind = lay.kinds[i];
        const floorUp = cy > 0 && stand(i - COLS);
        const lit = seen(i) || shows(i);
        const wx = (cx % PERIOD) * CELL, wy = (cy % PERIOD) * CELL;
        if (floorAt(lay, hits, i) && reached.has(i)) {
            put('floor', x, y, wx, wy, CELL, CELL);
            if (i === lay.gate) return;                                     // (the shaft down: its picture stands there, shaftShow)
            if (kind !== 'open') put(`rubble-${hash(i) % 3}`, x, y);           // (dug: loose stones lie about)
            if (all.get(i) === 'rail') railDraw(i, x, y);
            const up = cy > 0 ? lay.kinds[i - COLS] : 'wall';
            if (!floorUp && (up === 'wall' || seen(i - COLS))) {    // the face above casts its shade on the floor
                pen.fillStyle = 'rgba(8, 6, 12, .38)';
                pen.fillRect(x, y, CELL, 3);
            }
            return;
        }
        if (!lit && kind !== 'wall') {                       // (dark: rock, or a cavern not dug into yet; a vein's glow shows through)
            put('fog', x, y, wx, wy, CELL, CELL);
            if (glowing(i)) veinDraw(i, x, y + 2);
            return;
        }
        if (floorAt(lay, hits, i)) {                         // a cave seen through the rock, not dug into yet: a dark hollow
            put('floor', x, y, wx, wy, CELL, CELL);
            pen.fillStyle = 'rgba(6, 4, 12, .62)';
            pen.fillRect(x, y, CELL, CELL);
            return;
        }
        const base = baseOf(kind, cx, cy);
        const [L, , , DD] = COLOURS[base];
        put(`top-${base}`, x, y, wx, wy, CELL, CELL);
        const down = cy < ROWS - 1 && stand(i + COLS);
        if (down) put(`face-${base}`, x, y + CELL - 8, wx, 0, CELL, 8);
        if (ALL_ORES.includes(kind)) put(`ore-${kind}-${hash(i) % 2}`, x, y + (down ? 0 : 3));
        if (FIND_KINDS.includes(kind)) put(`find-${kind}`, x, y + (down ? 0 : 2));
        const glow = glowing(i);
        if (glow) veinDraw(i, x, y + (down ? 0 : 2));
        // (the Void Lens: a treasure of this player's in this rock, a gold glint on it)
        if (sight.chest && sight.treasures?.has(i) && near(i, sight.chest)) glintDraw(x, y);
        const t = total(i);
        if (t > 0 && isRock(kind)) {
            const f = t / hpAt(lay, i);
            put(`crack-${f < 0.4 ? 0 : f < 0.75 ? 1 : 2}`, x, y);
        }
        // (too hard for the pickaxe held: a little darker)
        if (!glow && tooHard(i)) { pen.fillStyle = 'rgba(6, 4, 12, .34)'; pen.fillRect(x, y, CELL, CELL); }
        // the rock seen furthest off (not beside a tunnel) lies in half dark (not a vein: it glows)
        if (!glow && !round8(i).some((j) => stand(j))) { pen.fillStyle = 'rgba(6, 4, 12, .42)'; pen.fillRect(x, y, CELL, CELL); }
        // its edges where it meets the floor: lit along the top, a dark line on the sides
        pen.fillStyle = DD;
        if (floorUp) { pen.fillRect(x, y, CELL, 1); pen.fillStyle = L; pen.fillRect(x, y + 1, CELL, 1); pen.fillStyle = DD; }
        if (cx > 0 && stand(i - 1)) pen.fillRect(x, y, 1, CELL);
        if (cx < COLS - 1 && stand(i + 1)) pen.fillRect(x + CELL - 1, y, 1, CELL);
        if (down) pen.fillRect(x, y + CELL - 1, CELL, 1);
    }

    // ---------------------------------------------------------------- the way down: a shaft where its rock gave way
    let shaftOff = null, shaftAt = null;
    function shaftShow() {
        const open = here && lay && lay.gate !== null && floorAt(lay, hits, lay.gate) && reached.has(lay.gate);
        if (!open || shaftAt !== lay.gate) { shaftOff?.(); shaftOff = null; shaftAt = null; }
        shaftNote(open);
        if (!open || shaftOff) return;
        const [cx, cy] = cellXY(lay.gate);
        const el = h('span', { class: 'mine-shaft', 'aria-hidden': 'true' }, pix('assets/mine/shaft.png', ''));
        // (a pin is placed by its middle: the 16 x 20 picture over its cell, its foot on the cell's foot, 4 px above it)
        shaftOff = world().pin([cx * CELL + CELL / 2, cy * CELL + CELL / 2 - 2], el, { under: cy * CELL + 2 });
        shaftAt = lay.gate;
    }
    // (and its pinned note, as a map's places have theirs (js/ui/notes.js): where it leads, or the Mining level it waits
    // for, till this player has climbed down it today. Rule 12, the owner, 2026-12-29: every place to tap has its tooltip)
    let noteOff = null, noteKey = null;
    function shaftNote(open) {
        const next = floor + 1, save = store.save;
        const need = open ? floorTune(next).level : 0;
        const said = open && save && !wentDown(save.mining, day, next) ? (miningInfo(save.mining?.xp || 0).level < need ? lockSay('mining', need) : `Floor ${next}`) : null;
        const key = said && `${day}:${floor}:${lay.gate}:${said}`;
        if (key === noteKey) return;
        noteOff?.(); noteOff = null; noteKey = key;
        if (!said) return;
        const [cx, cy] = cellXY(lay.gate);
        const el = h('span', { class: 'world-note', role: 'note' }, h('b', null, 'Way down'), said);
        // (over the shaft's picture, its arrow pointing down at it; under its foot, pointing up, where the world's top is too near)
        noteOff = world().pin([cx * CELL + CELL / 2, cy * CELL - 4], el);
        if (el.getBoundingClientRect().top < el.parentElement.getBoundingClientRect().top + 2) {
            el.classList.add('is-below');
            el.style.setProperty('--y', (cy + 1) * CELL);
        }
    }
    let goingDown = false;
    /** A tap on the shaft: walk to it and climb down, if the Mining level is there (else its padlock says what it takes). */
    function downAt(i) {
        const next = floor + 1, need = floorTune(next).level;
        const [cx, cy] = cellXY(i);
        const mid = [cx * CELL + 8, cy * CELL + 8];
        if (miningInfo(store.save?.mining?.xp || 0).level < need) {
            world().bubble?.(mid, [lockTag('mining', need)], { lost: true });
            return;
        }
        const at = standFor(i);
        if (!at || goingDown) return;
        stopDig();
        world().goTo(at, () => climbDown(next), mid);
    }
    /** This player's hits all sent and answered: one sending on its way waited for, then those still waiting sent (a
     *  move that needs the rock as broken goes after them: down the shaft, a thing put on the floor, a blast). */
    async function settle() {
        if (sending) await send();
        if (waitSw.size) await send();
    }
    async function climbDown(next) {
        if (goingDown || !here) return;
        goingDown = true;
        try {
            await settle();
            let r = null;
            try { [r] = await store.request([{ type: 'mineDown', floor: next, day }]); } catch { r = { error: 'The server could not be reached.' }; }
            if (r?.error) { ui.toast(r.error); return; }
            ui.travel?.(`mine${next}`);
        } finally { goingDown = false; }
    }

    // ---------------------------------------------------------------- what is put down: rails drawn on the floor, the rest stands
    const pics = {};
    const pic = (name) => pics[name] || (pics[name] = Object.assign(new Image(), { src: `assets/mine/${name}.png`, onload: () => drawSoon() }));
    const railAt = (i) => all.get(i) === 'rail';
    /** A glowing vein's crystals over its rock (two pictures, by the cell). */
    function veinDraw(i, x, y) {
        const im = pic(`vein-${hash(i) % 2}`);
        if (im.complete && im.naturalWidth) pen.drawImage(im, x, y);
    }
    /** A rail joins the rails beside it: straight, a bend, or a crossing. */
    function railDraw(i, x, y) {
        const [cx, cy] = cellXY(i);
        const n = cy > 0 && railAt(i - COLS), s = cy < ROWS - 1 && railAt(i + COLS), w = cx > 0 && railAt(i - 1), e = cx < COLS - 1 && railAt(i + 1);
        const ups = (n ? 1 : 0) + (s ? 1 : 0), sides = (w ? 1 : 0) + (e ? 1 : 0);
        const name = ups && sides ? (ups + sides > 2 ? 'rail-x' : `rail-${n ? 'n' : 's'}${e ? 'e' : 'w'}`) : ups ? 'rail-v' : 'rail-h';
        const im = pic(name);
        if (im.complete && im.naturalWidth) pen.drawImage(im, x, y);
    }
    const standing = new Map();            // cell -> [what, unpin] of the supports and lanterns standing
    function standUp() {
        for (const [i, [what, off]] of standing) if (all.get(i) !== what) { off(); standing.delete(i); }
        if (!here) return;
        for (const [i, what] of all) {
            if (what === 'rail' || standing.has(i)) continue;
            const [cx, cy] = cellXY(i);
            const hgt = what === 'support' ? 26 : 22;                    // (the old, taller ones: the user liked them better, 2026-12-24)
            const el = h('span', { class: `mine-thing is-${what} ${pend.has(i) ? 'is-new' : ''}`.trim(), 'aria-hidden': 'true' }, pix(`assets/mine/put-${what}.png`, ''));
            standing.set(i, [what, world().pin([cx * CELL, (cy + 1) * CELL - hgt], el, { under: (cy + 1) * CELL - 2 })]);
        }
    }
    function thingsChanged() {
        syncThings();
        standUp();
        draw();
        drawKit();
    }

    // ---------------------------------------------------------------- the supplies' bar
    let kitEl = null;
    const putting = { kind: null, cells: [], timer: 0 };      // rails tapped one after another go in one sending
    const pendOf = (kind) => [...pend.values()].filter((w) => w === kind).length;
    const haveOf = (kind) => kitOf(store.save)[kind] - (BLAST_KINDS.includes(kind) ? (blasting === kind ? 1 : 0) : USE_KINDS.includes(kind) ? (using === kind ? 1 : 0) : pendOf(kind));
    /** What a tap on an item's button does, said on it. */
    const kitTitle = (k) => (BLAST_KINDS.includes(k) ? `${KIT_NAMES[k]}: tap rock beside the floor` : USE_KINDS.includes(k) ? `${KIT_NAMES[k]}: tap to use it` : `${KIT_NAMES[k]}: tap the dug floor`);
    // (drawn again only when what it shows changed: it is asked after every answer, and buttons made anew under a press
    // eat its click)
    let kitShown = '';
    function drawKit() {
        if (!kitEl) return;
        const have = KIT_KINDS.filter((k) => kitOf(store.save)[k] > 0 || tool === k);
        if (tool && haveOf(tool) <= 0 && !pendOf(tool)) tool = null;
        const p = pickOf(store.save);
        const key = JSON.stringify([have.map((k) => [k, haveOf(k)]), tool, using, p.id]);
        if (key === kitShown && kitEl.childElementCount) return;
        kitShown = key;
        // an inventory bar (the owner, 2026-12-26): the pickaxe first, in a slot of its own, framed while a tap on rock digs
        // (a tap on it puts the supply in hand away); the supplies beside it, in their box. (No words under them: the
        // picked one is lifted and framed; a tap on a supply picked puts it away too)
        kitEl.replaceChildren(
            h('div', { class: 'mine-kit-box is-pick' },
                h('button', { type: 'button', class: `mine-kit-btn mine-kit-pick ${tool ? '' : 'is-on'}`.trim(), title: `${p.name}: hits x${p.power}, hardness ${p.hardness}`, 'aria-pressed': String(!tool),
                    onClick: () => { if (tool) { tool = null; drawKit(); } } }, pix(`assets/mine/pickaxe-${p.id}.png`, p.name))),
            h('div', { class: 'mine-kit-box' }, ...(have.length ? have.map((k) => h('button', { type: 'button', class: `mine-kit-btn ${tool === k || using === k ? 'is-on' : ''}`.trim(), title: kitTitle(k), 'aria-pressed': String(tool === k),
                // (an item used where the player is: used at the tap; the rest taken in hand, put away at a second tap)
                onClick: () => { if (USE_KINDS.includes(k)) { useKit(k); return; } tool = tool === k ? null : k; drawKit(); } },
            pix(`assets/mine/kit-${k}.png`, KIT_NAMES[k]), h('span', { class: 'mine-kit-n' }, num(Math.max(0, haveOf(k)))))) : [h('span', { class: 'mine-kit-none' }, 'Supplies: the tool shed outside')])));
    }
    // the room the bar takes at the view's bottom (its height and the gap under it): the view may go that much further
    // down (world.setBottom), so the hero at the map's bottom edge, where it comes in, stands above the bar, not behind it.
    // Again when the bar changes size (a smaller screen, the tool shed's words) or the screen does
    let roomWatch = null;
    function fitRoom() {
        if (!kitEl || !here) return;
        const v = world().el.getBoundingClientRect(), b = kitEl.getBoundingClientRect();
        world().setBottom?.(b.height ? v.bottom - b.top + 4 : 0);
        if (buffsEl) buffsEl.style.bottom = `${Math.round(v.bottom - b.top + 6)}px`;          // (the items running: over the bar)
    }
    function putAt(i) {
        if (haveOf(tool) <= 0) { ui.toast(`You have no more ${KIT_NAMES[tool]}. The tool shed makes them.`); return; }
        if (!canPut(lay, hits, all, i, reached)) return;
        if (putting.kind && putting.kind !== tool) flushPut();
        pend.set(i, tool);
        putting.kind = tool;
        putting.cells.push(i);
        thingsChanged();
        clearTimeout(putting.timer);
        putting.timer = setTimeout(flushPut, tool === 'rail' && putting.cells.length < 40 ? 700 : 0);
    }
    async function flushPut() {
        clearTimeout(putting.timer);
        const { kind, cells } = putting;
        putting.kind = null; putting.cells = []; putting.timer = 0;
        if (!kind || !cells.length) return;
        await settle();
        const d = day, f = floor, at = loadNo;
        let r = null;
        try { [r] = await store.request([{ type: 'minePut', kind, cells, day: d, ...onFloor(f) }]); } catch { r = { error: 'The server could not be reached.' }; }
        if (at !== loadNo) return;                                      // (another day's mine, or another floor, since)
        for (const c of cells) pend.delete(c);
        if (r?.result) for (const c of r.result.put || []) things.set(c, kind);
        else if (r?.error) ui.toast(r.error);
        thingsChanged();
    }
    let blasting = null;                   // the item thrown, its answer not come yet ('dynamite', 'charge', 'drill')
    /** Dynamite, a Blasting Charge or a Drill on rock `i` (js/game/mineitems.js): what it breaks gives way at once. The Drill
     *  bores the way the hero faces the rock: from the floor beside it nearest the hero. */
    async function blast(i, kind = 'dynamite') {
        if (blasting || using || haveOf(kind) <= 0) return;
        const dir = kind === 'drill' ? drillDir(i) : null;
        if (kind === 'drill' && !dir) return;
        blasting = kind;
        drawKit();
        await settle();
        const [cx, cy] = cellXY(i);
        if (kind !== 'drill') boom(cx * CELL + 8, cy * CELL + 8, kind === 'charge');
        const d = day, f = floor, at = loadNo;
        sendNo++;
        let r = null;
        try { [r] = await store.request([{ type: 'mineHit', hits: [], blast: i, ...(kind !== 'dynamite' ? { tool: kind } : {}), ...(dir ? { dir } : {}), day: d, ...onFloor(f) }]); } catch { r = { error: 'The server could not be reached.' }; }
        blasting = null;
        if (at === loadNo && r?.result) {
            for (const [c, n] of r.result.done || []) told.set(c, (told.get(c) || 0) + n);
            lobby.dig?.((r.result.done || []).map(([c]) => [c, told.get(c) || 0]));
            const gone = r.result.blasted || [];
            if (kind === 'drill') drillShow(i, gone);
            else for (const c of gone) { const [x, y] = cellXY(c); if (c !== i) puff(x * CELL + 8, y * CELL + 8); }
            draw();
            showFinds(r.result);
        } else if (r?.error) ui.toast(r.error);
        drawKit();
    }
    /** The way a Drill on rock `i` bores: from the floor beside it nearest the hero, on into the rock (null: no floor beside). */
    function drillDir(i) {
        const me = world().hero, [cx, cy] = cellXY(i);
        const from = sides(i).filter(stand).sort((a, b) => { const [ax, ay] = cellXY(a), [bx, by] = cellXY(b); return Math.hypot(ax * CELL + 8 - me.x, ay * CELL + 8 - me.y) - Math.hypot(bx * CELL + 8 - me.x, by * CELL + 8 - me.y); })[0];
        if (from === undefined) return null;
        const [jx, jy] = cellXY(from);
        return cx > jx ? 'right' : cx < jx ? 'left' : cy > jy ? 'down' : 'up';
    }
    /** The Drill boring on: its picture running along the cells it broke, a puff of dust at each in turn. */
    function drillShow(i, cells) {
        const line = [i, ...cells.filter((c) => c !== i)];
        const [x0, y0] = cellXY(line[0]), [x1, y1] = cellXY(line.at(-1));
        const el = h('span', { class: 'mine-drill', 'aria-hidden': 'true' }, pix('assets/mine/kit-drill.png', ''));
        el.classList.toggle('is-left', x1 < x0);
        const off = world().pin([x0 * CELL + 8, y0 * CELL + 8], el, { under: 100000 });
        const ms = Math.max(200, line.length * 55);
        el.animate?.([{ translate: '0 0' }, { translate: `calc(${(x1 - x0) * CELL} * var(--px)) calc(${(y1 - y0) * CELL} * var(--px))` }], { duration: ms, easing: 'linear', fill: 'forwards' });
        line.forEach((c, k) => setTimeout(() => { const [x, y] = cellXY(c); puff(x * CELL + 8, y * CELL + 8); }, k * 55));
        setTimeout(off, ms + 250);
    }
    // ---------------------------------------------------------------- the items used where the player is
    let using = null;                      // the item being used, its answer not come yet
    /** An item of the deep floors used at the tap (js/game/mineitems.js): what it does once the server says so. */
    async function useKit(kind) {
        if (using || blasting || haveOf(kind) <= 0) return;
        // (nothing it would do: kept, not sent: bug hunt 5)
        if (kind === 'warp' && world().standsAt?.('out')) { ui.toast(WARP_HERE); return; }
        if (kind === 'flare' && lay?.gate != null && reached.has(lay.gate)) { ui.toast(FLARE_OPEN); return; }
        using = kind;
        drawKit();
        await settle();
        const d = day, f = floor, at = loadNo;
        let r = null;
        try { [r] = await store.request([{ type: 'mineUse', kind, day: d, ...onFloor(f) }]); } catch { r = { error: 'The server could not be reached.' }; }
        using = null;
        drawKit();
        if (r?.error) { ui.toast(r.error); return; }
        if (!r?.result || at !== loadNo || !here) return;
        const me = world().hero;
        if (kind === 'ladder') { stopDig(); ui.travel?.(`mine${r.result.to}`); return; }
        if (kind === 'warp') { stopDig(); puff(me.x, me.y - 8, true); world().put?.('out'); const at2 = world().hero; puff(at2.x, at2.y - 8, true); return; }
        if (kind === 'flare') { flareLit = true; markShow(); ui.toast('The way down is lit for everybody on this floor today.'); return; }
        if (kind === 'bell') { draw(); ui.toast('The bell rings: chests, geodes and fossils show through the rock.'); }
        if (kind === 'tonic') ui.toast('Your swings count twice for a while.');
        if (kind === 'brew') ui.toast('Luck is with you: more rocks give their finds twice.');
        buffsShow();
    }
    // the items running (the Miner's Tonic, the Lucky Brew, the Echo Bell on this floor): their time over the bar
    let buffsEl = null, bellWas = false;
    function buffsShow() {
        if (!here || !buffsEl) return;
        const s = store.save, t = now();
        const list = [['tonic', runs(s, 'tonic', t) ? s.mining.tonic : 0], ['brew', runs(s, 'brew', t) ? s.mining.brew : 0], ['bell', bellOn(s, day, floor, t) ? s.mining.bell.until : 0]].filter(([, until]) => until);
        const key = list.map(([k]) => k).join();
        if (buffsEl.dataset.list !== key) {
            buffsEl.dataset.list = key;
            buffsEl.replaceChildren(...list.map(([k]) => h('span', { class: 'mine-buff', data: { buff: k }, title: KIT_NAMES[k] }, pix(`assets/mine/kit-${k}.png`, KIT_NAMES[k]), h('span', { class: 'mine-buff-t' }))));
        }
        buffsEl.hidden = !list.length;
        for (const [k, until] of list) {
            const left = Math.max(0, Math.ceil((until - t) / 1000));
            setText(buffsEl.querySelector(`[data-buff="${k}"] .mine-buff-t`), `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`);
        }
        // (the bell gone quiet: what it showed goes dark again)
        const bell = list.some(([k]) => k === 'bell');
        if (bellWas && !bell) draw();
        bellWas = bell;
    }
    /** The blast: four frames over the rock (a flash, the fire ball, smoke and stones, the dust settling); a Blasting
     *  Charge's (`big`) half as large again. */
    function boom(x, y, big = false) {
        const el = h('span', { class: `mine-blast ${big ? 'is-big' : ''}`.trim(), 'aria-hidden': 'true' }, pix('assets/mine/blast-1.png', ''));
        const off = world().pin([x, y], el, { under: 100000 });
        const img = el.firstChild;
        [2, 3, 4].forEach((k, n) => setTimeout(() => { img.src = `assets/mine/blast-${k}.png`; }, 110 * (n + 1)));
        el.animate?.([{ transform: 'translate(-50%, -50%) translate(0, 0)' }, { transform: 'translate(-50%, -50%) translate(2px, -1px)' }, { transform: 'translate(-50%, -50%) translate(-2px, 1px)' }, { transform: 'translate(-50%, -50%) translate(0, 0)' }], { duration: 240, iterations: 2 });
        setTimeout(off, 640);
    }

    // ---------------------------------------------------------------- the ground the rock closes
    /** Rock closes its cell, and a little of the floor's sides beside it (a walker keeps off the rock's edge). */
    function blockedAt(x, y) {
        if (!lay) return false;
        const cx = Math.floor(x / CELL), cy = Math.floor(y / CELL);
        if (cx < 0 || cy < 0 || cx >= COLS || cy >= ROWS) return true;
        const i = cy * COLS + cx;
        if (!stand(i)) return true;
        const ox = x - cx * CELL, oy = y - cy * CELL;
        if (ox < 4 && cx > 0 && !stand(i - 1)) return true;
        if (ox >= CELL - 4 && cx < COLS - 1 && !stand(i + 1)) return true;
        if (oy < 4 && cy > 0 && !stand(i - COLS)) return true;
        return false;
    }

    // ---------------------------------------------------------------- digging
    /** Where to stand to hit a cell: the middle of its floor side nearest the hero, a little off the rock. */
    function standFor(i) {
        const [cx, cy] = cellXY(i);
        const me = world().hero;
        const opts = [];
        for (const j of sides(i)) {
            if (!stand(j)) continue;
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
        // (the shaft down; its picture stands 4 px above its cell, over the rock above: a tap there is on it too, shaftShow)
        const onShaft = i === lay.gate || (lay.gate !== null && i === lay.gate - COLS && y - cy * CELL >= CELL - 4);
        if (onShaft && floorAt(lay, hits, lay.gate) && reached.has(lay.gate)) { downAt(lay.gate); return true; }
        if (tool && PUT_KINDS.includes(tool)) {                          // (a supply in hand: put it down on the floor)
            if (reached.has(i) && canPut(lay, hits, all, i, reached)) { putAt(i); return true; }
            if (reached.has(i)) return false;
            world().bubble?.([x, y], [h('span', null, 'That goes on the dug floor.')], { lost: true });
            return true;
        }
        if (BLAST_KINDS.includes(tool)) {                                // (dynamite, a Blasting Charge, a Drill: on rock beside the floor)
            if (canHit(lay, hits, i, reached) && tool !== 'drill' && tooHardFor(lay, i, tool)) { stopDig(); clink(i, tool); return true; }    // (too hard for it: kept)
            if (canHit(lay, hits, i, reached)) { stopDig(); blast(i, tool); return true; }
            if (reached.has(i)) return false;
            world().bubble?.([x, y], [h('span', null, tool === 'dynamite' ? 'Dynamite goes on rock beside the floor.' : 'That goes on rock beside the floor.')], { lost: true });
            return true;
        }
        if (reached.has(i)) { stopDig(); return false; }                 // (floor: walk there as anywhere)
        if (!isRock(lay.kinds[i]) && !floorAt(lay, hits, i)) return true;     // (the border: nothing to do)
        if (!seen(i) || floorAt(lay, hits, i)) { world().bubble?.([x, y], [h('span', null, 'Dig your way there first.')], { lost: true }); return true; }
        if (!canHit(lay, hits, i, reached)) return true;
        if (!swingHits(store.save, all, i, lay, now())) { stopDig(); clink(i); return true; }       // (too hard: no swing at all)
        startDig(i);
        return true;
    }
    /** A rock too hard for the pickaxe held: its sparks fly with a clink, and the least pickaxe that breaks it is said.
     *  (Or too hard for the dynamite held, `blastKind`: the Blasting Charge is said.) */
    function clink(i, blastKind = null) {
        const [cx, cy] = cellXY(i);
        const at = [cx * CELL + 8, cy * CELL + 12];
        for (let k = 0; k < 4; k++) {
            const spark = h('span', { class: 'mine-chip is-spark', style: { '--dx': Math.round((k - 1.5) * 5), '--dy': -6 - (k % 2) * 4 } });
            const off = world().pin(at, spark, { under: 100000 });
            setTimeout(off, 450);
        }
        if (blastKind) { ui.toast(blastKind === 'dynamite' ? `Too hard: needs a ${KIT_NAMES.charge}` : `Too hard for a ${KIT_NAMES[blastKind]}.`); return; }
        const need = pickFor(hardAt(lay, i));
        const name = need ? T.pickaxes.tiers[need].name : '';           // ("an Iron", "an Obsidian", "an Orichalcum": bug hunt 5)
        ui.toast(!need ? 'Too hard for any pickaxe.' : /^[aeiou]/i.test(name) ? `Too hard: needs an ${name}` : `Too hard: needs a ${name}`);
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
        const each = swingHits(store.save, all, d.cell, lay, now());       // (in eighths: the pickaxe's, half on rock one harder, more by a support)
        if (!each) { stopDig(); clink(d.cell); return; }
        lastSwing = performance.now();
        const vein = glowing(d.cell);
        waiting.set(d.cell, (waiting.get(d.cell) || 0) + each);
        waitSw.set(d.cell, (waitSw.get(d.cell) || 0) + 1);
        const [cx, cy] = cellXY(d.cell);
        showSwing(d.at, [cx * CELL + 8, cy * CELL + 8]);
        const gone = floorAt(lay, hits, d.cell);
        if (gone) {
            draw();
            puff(cx * CELL + 8, cy * CELL + 8, vein);
            lobby.dig?.([[d.cell, total(d.cell)]]);                 // (the others see it open at once)
            foretell(d.cell);
            stopDig();
            // (a glowing vein: sent at once, so its crystal comes now, and the night has not ended when it gets there)
            const soon = vein ? 0 : Math.max(0, lastSent + BREAK_MS - Date.now());
            clearTimeout(sendTimer);
            sendTimer = setTimeout(send, soon);
            return;
        }
        redraw([d.cell]);
        if (!sendTimer) sendTimer = setTimeout(send, SEND_MS);
        d.timer = setTimeout(swing, T.mining.hitMs);
    }
    function showSwing(at, to) {
        if (!pickEl) {
            pickEl = h('span', { class: 'mine-pick', 'aria-hidden': 'true' }, pix(`assets/mine/pick-${pickOf(store.save).id}.png`, ''));     // (the pickaxe held: its head's metal)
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
    function puff(x, y, glow = false) {
        const el = h('span', { class: `mine-puff ${glow ? 'is-glow' : ''}`.trim(), 'aria-hidden': 'true' });
        const off = world().pin([x, y], el, { under: 100000 });
        setTimeout(off, 700);
    }

    // ---------------------------------------------------------------- the server
    async function send() {
        clearTimeout(sendTimer);
        sendTimer = 0;
        if (sending) return sending;
        if (!waitSw.size && sending !== null) return null;
        // (40 swings a cell at most in each of the move's hits: more go in more of its own, and what does not fit waits)
        const list = hitsToSend([...waitSw]);
        const sent = new Map();
        for (const [i, n] of list) sent.set(i, (sent.get(i) || 0) + n);
        // (what is shown on the rock goes with its swings: all of a cell's, or its share of what was sent)
        const moved = [...sent].map(([i, n]) => { const w = waiting.get(i) || 0, all = waitSw.get(i); return [i, n >= all ? w : Math.round((w * n) / all)]; });
        // (told at the break: the answer says if it was so; a cell some of whose swings still wait, by the next answer)
        const check = [...sent].filter(([i, n]) => n >= waitSw.get(i) && foretold.has(i)).map(([i]) => i);
        for (const [i, n] of moved) {
            flying.set(i, (flying.get(i) || 0) + n);
            const w = (waiting.get(i) || 0) - n, sw = waitSw.get(i) - sent.get(i);
            if (sw > 0) { waiting.set(i, w); waitSw.set(i, sw); } else { waiting.delete(i); waitSw.delete(i); }
        }
        const sentDay = day, sentFloor = floor, sentLoad = loadNo;
        sendNo++;
        lastSent = Date.now();
        sending = (async () => {
            let r = null, lost = false;
            try { [r] = await store.request([{ type: 'mineHit', hits: list, day: sentDay, ...onFloor(sentFloor) }]); } catch { r = { error: 'The server could not be reached.' }; lost = true; }
            if (sentLoad !== loadNo) { if (r?.result) showFinds(r.result, true); return; }      // (another day's mine, another floor, since: only its finds are told)
            for (const [i, n] of moved) { const left = (flying.get(i) || 0) - n; if (left > 0) flying.set(i, left); else flying.delete(i); }
            // (it did not get there: a blip, a new build: the hits wait for the next sending, the rock stays dug)
            if (lost) {
                for (const [i, n] of moved) waiting.set(i, (waiting.get(i) || 0) + n);
                for (const [i, n] of list) waitSw.set(i, (waitSw.get(i) || 0) + n);
                if (!sendTimer && here && !closing) sendTimer = setTimeout(send, SEND_MS);
                return;
            }
            if (r?.result) {
                for (const [i, n] of r.result.done || []) told.set(i, (told.get(i) || 0) + n);
                lobby.dig?.([...sent.keys()].map((i) => [i, told.get(i) || 0]));
                untell(check, r.result);
                showFinds(r.result);
            } else if (r?.error) ui.toast(r.error);
        })();
        try { await sending; } finally { sending = null; }
        // (everybody's hits asked for once this sending is answered: a look asked while it was on its way is not used)
        if (waitSw.size && here && !closing) sendTimer = setTimeout(send, 500);
        else if (!closing) await look();                // (the mine shown now: another floor's, if the player went down meanwhile)
        return null;
    }
    /** A cell this player broke: its finds are the save's own (rollFinds with its seed, as the server will give them), so
     *  they jump out of the rock and are told in the chat at once, not when the server answers. */
    function foretell(cell) {
        const save = store.save;
        if (!save || shown.has(cell) || save.mining?.got?.[gotKey(day, floor)]?.includes(cell)) return;
        shown.add(cell);
        foretold.add(cell);
        // (the treasures held: the Heart of the Mountain's Fortune, its cards once more now and then; the Dragon Fossil's XP)
        // (and the Lucky Brew's, one roll; the Geode Charm's Geode: js/game/mineitems.js, js/game/relics.js; a rock's pack
        // now and then, by the Mining level: js/game/mine.js rockPack; the Fortune Stone's more cards, a Fortune Shard now
        // and then: js/game/fortune.js, as the server's move gives them)
        const r = rockFinds(save, day, cell, lay.kinds[cell], floor, { level: miningInfo(save.mining?.xp || 0).level, stone: stoneLevel(save), fortune: fortuneAt(save, now()), now: now() });
        // (a treasure, a chest's Swift Boots, js/game/boots.js, and a deep floor's relic, js/game/relics.js: their numbers
        // come with the server's answer)
        const dug = [rollTreasure(save.seed, day, cell, floor), rollBoots(save.seed, day, cell, lay.kinds[cell], floor), rollRelic(save.seed, day, cell, lay.kinds[cell], floor)].filter(Boolean);
        if (dug.length) dugAhead.set(cell, dug.length);
        const f = { cell, cards: r.cards.map((id) => ({ id })), coins: r.coins, packs: r.packs, ...(dug.length ? { dug } : {}) };
        popOut(cell, f);
        tell([f]);
        // (a gem found: shown over this player's head on everybody's screen, as a fish or a treasure is: the lobby's 'gem'
        // moment, made for the mine but never sent till 0.48.17: round 4's bug hunt, G2)
        if (r.cards.some((id) => T.forage.gems.includes(id)) && lobby.say('gem')) world().showMoment?.('me', 'gem');
        const xp = rockXp(xpOf(lay.kinds[cell], floor), treasurePct(save, 'mineXpPct'), save.seed, day, cell, floor);
        xpAhead.set(cell, xp);
        ui.xpComing?.('mine', xp);   // (its Mining XP too: the server counts it with the next hits sent)
    }
    /** The cells told at the break that the server says gave this player nothing (another player's hits got there
     *  first, or the swings were too fast): their XP shown ahead is taken back, and the player is told. */
    function untell(cells, res) {
        const got = new Set((res.finds || []).filter(isHere).map((f) => f.cell));
        let xp = 0, n = 0;
        for (const i of cells) {
            foretold.delete(i);
            const shownXp = xpAhead.get(i) ?? xpOf(lay.kinds[i], floor);
            xpAhead.delete(i);
            if (got.has(i)) continue;
            dugAhead.delete(i);
            shown.delete(i);
            xp += shownXp;
            n++;
        }
        if (!n) return;
        ui.xpBack?.('mine', xp);
        ui.toast(n > 1 ? 'Somebody broke those rocks first.' : 'Somebody broke that rock first.');
    }
    /** The finds jump out of the broken rock, one picture each, and fly to the character. */
    function popOut(cell, f) {
        const [cx, cy] = cellXY(cell);
        const from = [cx * CELL + 8, cy * CELL + 8];
        const me = world().hero;
        const pics = [...(f.dug || []).map((id) => `assets/art/${id}.png`), ...f.cards.map((c) => `assets/art/${c.id}.png`), ...(f.coins ? ['coin'] : []), ...Object.keys(f.packs || {}).map(() => 'pack')].slice(0, 6);
        pics.forEach((src, k) => {
            const el = h('span', { class: `mine-drop ${src.startsWith('assets/') ? 'is-card' : ''}`.trim(), 'aria-hidden': 'true', style: {
                '--jx': Math.round((k - (pics.length - 1) / 2) * 7 + (Math.random() - 0.5) * 4), '--jy': -20 - Math.round(Math.random() * 6),
                '--tx': Math.round(me.x - from[0]), '--ty': Math.round(me.y - 12 - from[1]), animationDelay: `${k * 70}ms` } },
                src === 'coin' ? icon('coin', '') : src === 'pack' ? icon('pack', '') : pix(src, ''));
            const off = world().pin(from, el, { under: 100000 });
            setTimeout(off, 1300 + k * 70);
        });
    }
    /** A find of the mine shown now: its day and its floor. */
    const isHere = (f) => f.day === day && (f.floor || 1) === floor;
    /** What the server says the cells gave: only those not told at the break (a cell another player broke, say), and a
     *  glowing vein's crystal (never told at the break: only the server knows whose hit broke it, and when). `gone`: the
     *  answer came after the player left that floor (all of it is told, nothing pops out of the rock). */
    function showFinds(res, gone = false) {
        const finds = res.finds || [];
        for (const f of finds) for (const c of f.treasures || []) dugUp(f, c, gone);
        // (gone: the rocks' own finds were told at their break, their crystals not yet)
        if (gone) { tell(finds.filter((f) => f.glow?.length).map((f) => ({ cards: f.glow }))); if (res.levelUp) ui.toast(miningLevelToast(res.level, res.rewards)); return; }
        tell(finds.map((f) => (!isHere(f) || !shown.has(f.cell) ? f : f.glow?.length ? { cards: f.glow } : null)).filter(Boolean));
        for (const f of finds) if (isHere(f) && f.glow?.length) popOut(f.cell, { cards: f.glow });
        for (const f of finds) if (isHere(f)) shown.add(f.cell);
        if (res.levelUp) levelUp(res);
        drawHud();
        drawKit();
    }
    /** A Mining level reached: 'Mining level N!' over the hero with what it gave (js/ui/levelup.js), once what the rock gave
     *  has flown to them; a toast when they left the mine by then. */
    function levelUp(res) {
        setTimeout(() => {
            if (!here) { ui.toast(miningLevelToast(res.level, res.rewards)); return; }
            const hero = world().hero;
            world().bubble([hero.x, hero.y - 34], miningLevelParts(res.level, res.rewards), { ms: 5000 });
        }, 700);
    }
    /** A treasure dug up (`c`: the move's { uid } of it, numbered), told as one fished up or shaken out is: the moment over the
     *  head (on everybody's screen, this player's too), the news in the chat, a toast; out of its rock, if it did not jump
     *  out at the break. */
    function dugUp(f, c, gone) {
        const card = gotCard(store.save, c);
        if (!card || !CARDS[card.id]) return;
        const ahead = dugAhead.get(f.cell) || 0;
        if (!gone && isHere(f) && !ahead) popOut(f.cell, { cards: [], dug: [card.id] });
        if (ahead > 1) dugAhead.set(f.cell, ahead - 1);
        else dugAhead.delete(f.cell);
        // (a relic, the Swift Boots: in the chat's news as "Relic", no crown moment: relics are not treasures, the owner,
        // 2026-12-30)
        if (isRelic(card.id)) {
            ui.foundTreasure?.(card);
            ui.toast([icon('type-relic', ''), ` A relic! ${CARDS[card.id].name} #${card.n}`]);
            return;
        }
        lobby.say('treasure');
        world().showMoment?.('me', 'treasure');
        ui.foundTreasure?.(card);
        ui.toast([icon('crown', ''), ` A treasure! ${CARDS[card.id].name} #${card.n}`]);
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
        // (the coins and the packs after the cards; a treasure, the Swift Boots too, is told when it is numbered: dugUp)
        const more = [];
        if (coins) more.push(h('span', null, icon('coin', ''), ` ${num(coins)} coins`));
        for (const [pack, n] of Object.entries(packs)) more.push(h('b', null, `${n > 1 ? `${n} ` : ''}${T.packs[pack]?.name || pack}`));
        const cards = Object.entries(count).map(([id, n]) => ({ id, count: n }));
        if (cards.length || more.length) ui.chatFound?.(cards, more, 'dug up');
    }
    let sendNo = 0;                         // (sendings started: a look answered across one is not used)
    async function look() {
        clearTimeout(lookTimer);
        if (!here) return;
        lookTimer = setTimeout(look, LOOK_MS);
        const asked = sendNo, busy = !!sending;
        let r = null;
        const f = floor;
        try { [r] = await store.look([{ type: 'mineLook', ...onFloor(f) }]); } catch { return; }
        const res = r?.result;
        if (!res || !here || f !== floor || (res.floor || 1) !== floor) return;
        if (res.day !== day) { newDay(res.day); return; }
        // (asked while hits were on their way: the server may have counted them already while they are still counted as
        // `flying` here, twice; the sending looks again when it is answered)
        if (busy || sending || asked !== sendNo) return;
        told.clear();
        // (a cell past the grid is no rock: the Flare's light, js/game/mineitems.js)
        const lit = res.cells.some(([i]) => i === FLARE_CELL);
        for (const [i, n] of res.cells) if (i < lay.g.size) told.set(i, n);
        if (lit !== flareLit) { flareLit = lit; markOff?.(); markOff = null; markEl = null; markAt = null; }
        things.clear();
        for (const [i, code] of res.things || []) if (CODE_THING[code]) things.set(i, CODE_THING[code]);
        syncThings();
        standUp();
        drawSoon();
        // (a cell told as broken that the server did not break after all: its finds are told again when it really does)
        for (const i of shown) if (!floorAt(lay, hits, i)) shown.delete(i);
    }
    let loadNo = 0;                         // (a day's mine, or a floor, laid out anew: answers to the old one are not used)
    function newDay(d) {
        const fresh = day && d !== day;
        if (fresh) {
            ui.toast('A new mine has opened: everything is different down here today.');
            // (what was dug in the old one and not sent yet goes to the old one: the server takes it for a little while)
            if (waitSw.size) store.request([{ type: 'mineHit', hits: hitsToSend([...waitSw]), day, ...onFloor() }]).catch(() => {});
            if (putting.cells.length) flushPut();
        }
        load(d);
        // (a floor below: its way down was yesterday's: back up and out, to find today's)
        if (fresh && here && floor > 1) { ui.travel?.('mountains'); return; }
        if (here) world().put?.('out');
    }
    /** The day's mine of the floor shown, laid out: everything heard of the one before forgotten. */
    function load(d) {
        loadNo++;
        day = d;
        lay = mineLayout(d, floor);
        nightNow();
        told.clear(); flying.clear(); waiting.clear(); waitSw.clear(); shown.clear(); foretold.clear(); xpAhead.clear(); dugAhead.clear(); things.clear(); pend.clear(); syncThings(); standUp();
        flareLit = false; sight.treasures = null; markOff?.(); markOff = null; markEl = null; markAt = null;
        stopDig();
        draw();
    }

    // ---------------------------------------------------------------- what is round it: the light, the floor's line
    // (the Mining level and its XP are in the top bar: js/ui/xps.js. The floor and the time till the mine collapses are
    // there too while in the mine: `line`, put in the top bar by js/ui/main.js, so nothing covers the mine (the owner,
    // 2026-12-26). The pickaxe is in its slot under the supplies)
    const line = h('div', { class: 'top-mine', role: 'status', hidden: true });
    let lineTime = null;
    function drawHud() {
        if (!here) return;
        const next = new Date(`${day}T00:00:00Z`).getTime() + DAY_MS - now();
        if (line.dataset.floor !== String(floor)) {
            line.dataset.floor = String(floor);
            // (the floor: a little shaft and its number, before the time)
            lineTime = h('span', { class: 'top-mine-time' });
            line.replaceChildren(h('span', { class: 'top-mine-plate' },
                h('span', { class: 'mine-hud-floor', title: `Floor ${floor}` }, h('span', { class: 'mine-hud-shaft', 'aria-hidden': 'true' }), `Floor ${floor}`), lineTime));
        }
        setText(lineTime, `Collapses in ${duration(Math.max(0, next))}`);
    }
    // the dark, drawn at a quarter size (its light falls in steps of four pixels): every lamp cuts a ring of light out of it,
    // the hero's, every other player's, and the lanterns of the start cavern (LANTERNS: the floor's)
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
        // the crystal veins glowing: a little light of their own, breathing (each in its own time), and a violet haze
        const glows = [];
        if (veins.size) {
            const t = performance.now() / 1000;
            for (const i of veins) {
                const [cx, cy] = cellXY(i);
                const x = cx * CELL + 8, y = cy * CELL + 9;
                if (Math.abs(x - me.x) > 420 || Math.abs(y - me.y) > 420 || !glowing(i)) continue;
                const k = 0.5 + 0.5 * Math.sin(t * 2.2 + hash(i));
                light(x, y, 4, 20 + 8 * k);
                glows.push([x, y, k]);
            }
        }
        const lr = T.mining.kit.lantern.r * CELL;
        for (const [i, what] of all) {
            if (what !== 'lantern') continue;
            const [cx, cy] = cellXY(i);
            if (Math.abs(cx * CELL - me.x) < 400 && Math.abs(cy * CELL - me.y) < 400) light(cx * CELL + 11, cy * CELL - 2, 16, lr);
        }
        g.globalCompositeOperation = 'source-over';
        for (const [x, y, k] of glows) {
            const r = 26 + 6 * k;
            const grad = g.createRadialGradient(x / 4, y / 4, 0, x / 4, y / 4, r / 4);
            grad.addColorStop(0, `rgba(176, 120, 255, ${0.16 + 0.12 * k})`);
            grad.addColorStop(1, 'rgba(176, 120, 255, 0)');
            g.fillStyle = grad;
            g.fillRect((x - r) / 4, (y - r) / 4, r / 2, r / 2);
        }
    }

    function enter(f) {
        here = true;
        const d = dateKey();
        if (f !== floor || d !== day) { setFloor(f); load(d); }
        nightNow();
        canvas = h('canvas', { class: 'mine-rock', width: COLS * CELL, height: ROWS * CELL, 'aria-hidden': 'true', style: { '--w': COLS * CELL, '--h': ROWS * CELL } });
        pen = canvas.getContext('2d');
        unpin = world().pin([0, 0], canvas, { under: 1 });
        darkEl = h('canvas', { class: 'mine-dark', width: COLS * CELL / 4, height: ROWS * CELL / 4, 'aria-hidden': 'true', style: { '--w': COLS * CELL, '--h': ROWS * CELL } });
        unDark = world().pin([0, 0], darkEl, { under: 99999 });
        line.hidden = false;
        tiles = new Image();
        tiles.onload = draw;
        tiles.src = 'assets/mine/tiles.png';
        world().setBlocked(blockedAt);
        world().setFaster?.((x, y) => (railAt(Math.floor(y / CELL) * COLS + Math.floor(x / CELL)) ? T.mining.kit.rail.speed : 1));
        kitEl = h('div', { class: 'mine-kit', role: 'toolbar', 'aria-label': 'Tools' });
        world().el.append(kitEl);
        buffsEl = h('div', { class: 'mine-buffs', role: 'status', hidden: true });
        world().el.append(buffsEl);
        drawKit();
        if (typeof ResizeObserver === 'function') { roomWatch = new ResizeObserver(() => fitRoom()); roomWatch.observe(kitEl); }
        addEventListener('resize', fitRoom);
        fitRoom();
        standUp();
        world().tapFirst('mine', tapAt);
        follow();
        stopBeat = every(() => { follow(); sightMoved(); arrowShow(); });
        buffTimer = setInterval(buffsShow, 1000);
        buffsShow();
        drawHud();
        send();                             // (the finds of cells others broke since: taken on the way in; it looks after)
        if (floor > 1 && !wentDown(store.save?.mining, d, floor)) climbIn(d);
    }
    /** On a floor below without the day's climb down in the save (gone there from the online list, say): asked for now;
     *  refused (its way down not found today, the Mining level), back up and out. */
    async function climbIn(d) {
        const f = floor;
        let r = null;
        try { [r] = await store.request([{ type: 'mineDown', floor: f, day: d }]); } catch { r = { error: 'The server could not be reached.' }; }
        if (!r?.error || !here || floor !== f) return;
        ui.toast(r.error);
        ui.travel?.('mountains');
    }
    function leave() {
        here = false;
        stopDig();
        if (waitSw.size) send();
        if (putting.cells.length) flushPut();
        tool = null;
        world().setFaster?.(null);
        clearTimeout(lookTimer);
        stopBeat?.(); stopBeat = null;
        roomWatch?.disconnect(); roomWatch = null;
        removeEventListener('resize', fitRoom);
        world().setBottom?.(0);
        unpin?.(); unDark?.(); kitEl?.remove(); buffsEl?.remove(); arrowEl?.remove();
        clearInterval(buffTimer); buffTimer = 0;
        markOff?.(); markOff = null; markEl = null; markAt = null; arrowEl = null; buffsEl = null; bellWas = false;
        line.hidden = true;
        shaftOff?.(); shaftOff = null; shaftAt = null;
        noteOff?.(); noteOff = null; noteKey = null;
        for (const [, [, off]] of standing) off();
        standing.clear();
        canvas = pen = unpin = darkEl = unDark = kitEl = null;
    }
    let buffTimer = 0;
    let hudTimer = setInterval(() => { if (here) { drawHud(); if (dateKey() !== day) look(); if (nightNow()) draw(); } }, 15000);

    return {
        /** The floor's line (the floor, the time till the mine collapses): shown in the top bar while in the mine. */
        line,
        /** The floor of the mine the player is on now (1, 2...; true: the first), or not in the mine (0, false). */
        setHere(on) {
            const f = on === true ? 1 : Number.isInteger(on) && on > 0 ? on : 0;
            if (f && here && f !== floor) leave();
            if (f && !here) enter(f);
            else if (!f && here) leave();
        },
        /** Another player in the mine hit cells: [[cell, everybody's hits as they know it]]. */
        onDig(cells) {
            if (!here || !Array.isArray(cells)) return;
            let changed = false;
            // (a blast's cells come row by row: one beside the floor opens the way to the next, so pass after pass)
            let left = cells.slice(0, 60);
            for (let pass = 0; pass < 8 && left.length; pass++) {
                const later = [];
                for (const c of left) {
                    if (!Array.isArray(c)) continue;
                    const [i, n] = c;
                    if (!Number.isInteger(i) || !Number.isInteger(n) || i < 0 || i >= COLS * ROWS || n <= (told.get(i) || 0)) continue;
                    // (only rock that can be dug now, and no more hits than it takes: anything else is not believed; the
                    // next look says what is so)
                    if (!canHit(lay, hits, i, reached)) { later.push(c); continue; }
                    const was = floorAt(lay, hits, i);
                    told.set(i, Math.min(n, hpAt(lay, i)));
                    changed = true;
                    if (!was && floorAt(lay, hits, i)) reached = reachedFloor(lay, hits);
                }
                if (later.length === left.length) break;
                left = later;
            }
            if (changed) drawSoon();
        },
        stop() { leave(); clearInterval(hudTimer); hudTimer = 0; },
        /** Sends what is waiting, before the page is loaded again (a new build, a new season): the hits whose finds were
         *  told already, and the supplies put down. Nothing is asked after. */
        async flush() {
            closing = true;
            stopDig();
            try {
                for (let k = 0; k < 4 && (waitSw.size || sending || putting.cells.length); k++) {
                    await Promise.all([waitSw.size || sending ? send() : null, putting.cells.length ? flushPut() : null]);
                }
            } finally { closing = false; }
        },
        /** For the walk-through: the day's layout, and everybody's hits as drawn (`through`: the kinds of the rocks the bell,
         *  the helmet or the lens shows through the dark). */
        get state() { return { day, floor, gate: lay?.gate ?? null, cols: COLS, kinds: lay?.kinds, hits: Object.fromEntries([...Array(COLS * ROWS).keys()].filter((i) => total(i)).map((i) => [i, total(i)])), digging: dig?.cell ?? null, things: Object.fromEntries(all), tool, night, veins: [...veins].filter(glowing), flare: flareLit, mark: !!markEl, through: lay ? [...Array(COLS * ROWS).keys()].filter((i) => !seen(i) && shows(i)).map((i) => lay.kinds[i]) : [] }; },
        /** For the walk-through: a supply in hand (or null). */
        hold(kind) { tool = kind; drawKit(); },
    };
}
