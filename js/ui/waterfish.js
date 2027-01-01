// Fishing, at the Lake (from the pier's end) and at the River (from anywhere on its bank), in the world itself:
// no menu and no buttons but the bait's. Standing still where the water is, a small line under the hero says
// how to begin (Space, or a tap on the water on a phone); the hero turns to the water and holds the rod out
// over it (the River's rods, tools/art/river.py: to the side, up or down the water), and the float goes out.
// When it bites, the float bobs in rings (the Lake's old rod, tools/art/river.py float_bite) and "A bite!"
// waits for the key or a tap; then the needle swings over the water: each tap must stop it in the green,
// three times. What is landed pops up over the water as its card, with the fishing XP it gave. Esc (or a tap
// on the hero) puts the rod away. A bite left HOOK_MS (a minute): the rod fishes by itself (Auto) while the hero stays.
// The small lines can be turned off in the Settings (on this device: js/ui/hints.js).
// At the River the fish run counts (js/ui/riverlife.js shows it); its own finds: a rod part, Golden Roe, an otter.
// The rules: js/game/fishing.js, js/game/river.js.
import { T, RARITY } from '../data/tuning.js';
import { CARDS } from '../data/cards.js';
import { masteryInfo, needleOf, rodOf, baitOf, kgText, runAt, inRun, dishOn, nightFish, partsWanted } from '../game/fishing.js';
import { nightLife } from '../game/night.js';
import { h, icon, pix, num, setText } from './dom.js';
import { tr } from '../lang/index.js';
import { cardEl } from './card.js';
import { SCENES } from './scenes.js';
import { packImg, packName } from './screens/packs.js';
import { now } from './platform.js';
import { is as keyIs, keyLabel } from './keys.js';
import { gotCard } from '../game/cards.js';
import { hintsOn, touchy } from './hints.js';
import { HERO } from '../data/hero.js';
import { isTall } from './hero.js';

const BITE_MIN_MS = 600;                 // a cast's float settles at least this long before a bite
const BITE_LATER_MS = [1000, 2000];      // and a bite comes this much later than it once did (a wait for it: 2.6 to 6 s; 3.6 to 8 s until 2026-12-14)
const REEL_SHOW_MS = 450;                // the needle's last tap stays this long on screen
// the light running round the Auto tag's border: its 32 x 13 pixels (two on screen each), a head and a dimmer tail
const RUNNING = '<svg class="fish-run" viewBox="0 0 32 13" aria-hidden="true"><rect x=".5" y=".5" width="31" height="12"/><rect class="is-head" x=".5" y=".5" width="31" height="12"/></svg>';
const HOOK_MS = 60 * 1000;               // a bite waits this long for the player to reel in; then the rod fishes by itself
const REACH = 30;                        // how far out the float lands to the side (at most: never past the River's middle)
const TAP_REACH = 90;                    // a tap on the water this near the hero fishes there

// the rod in hand, the Lake's rods drawn small (tools/art/river.py rod_side): a picture of ROD_SIDE art pixels,
// the hands at ROD_HANDS in it and the tip at ROD_TIP; drawn facing east, turned for the west
const ROD_SIDE = [22, 20], ROD_HANDS = [2, 17], ROD_TIP = [17, 2];
// facing up the water the rod rises over the hero's head (drawn behind them), facing down it is held out toward
// us (over them): tools/art/river.py ROD_UP, ROD_DOWN, their hands and tips
const ROD_END = {
    up: { size: [10, 28], hands: [4, 26], tip: [6, 1] },
    down: { size: [10, 20], hands: [4, 1], tip: [6, 18] },
};
const ROD_PIC = { left: 'rodside', right: 'rodside', up: 'rodup', down: 'roddown' };
const rodArt = (id, way = 'right') => `assets/river/${ROD_PIC[way]}-${id in T.fishing.rods ? id : 'wooden'}.png`;
const WAYS = { l: 'left', r: 'right', u: 'up', d: 'down' };

/** The places the water can be fished from, [x, y, ways]: the River's bank squares (tools/art/river.py
 *  bank_cells), the Lake's pier (its wide end and the narrow deck to it, the ways the water lies). */
const LAKE_ROD = SCENES.lake?.places?.rod;
const BANK = SCENES.river?.bank || [];
// the Lake: anywhere on the pier's wide end (its row of spots, from one end to the other, and from its front edge
// back to them), out over the water in front, and at its sides and back edge that way too; and anywhere on the
// narrow deck out to it, to either side (down to a little before the shore). The ground there is only the pier's.
const PIER = LAKE_ROD ? (() => {
    const all = [LAKE_ROD.spot, ...(LAKE_ROD.spots || [])], xs = all.map(([x]) => x), y = Math.max(...all.map((q) => q[1]));
    return [Math.min(...xs) - 6, y - 30, Math.max(...xs) + 6, y + 3];
})() : null;
const LAKE_WALK = SCENES.lake?.walk || [], LAKE_CELL = SCENES.lake?.cell || 4;
const lakeOpen = (x, y) => LAKE_WALK[Math.floor(y / LAKE_CELL)]?.[Math.floor(x / LAKE_CELL)] === '1';
/** The narrow deck from the shore to the wide end: [x0, y0, x1, y1], or null. */
const DECK = PIER ? (() => {
    const row = (y) => [...(LAKE_WALK[Math.floor(y / LAKE_CELL)] || '')].flatMap((c, i) => (c === '1' ? [i] : []));
    const y0 = PIER[3] + 4, under = row(y0);
    if (!under.length) return null;
    // (down to where the shore meets it: the deck open, and the water either side of it)
    const at = (cx, y) => LAKE_WALK[Math.floor(y / LAKE_CELL)]?.[cx] === '1';
    const deck = (y) => under.every((cx) => at(cx, y)) && !at(under[0] - 1, y) && !at(under.at(-1) + 1, y);
    let y1 = y0;
    while (y1 < LAKE_WALK.length * LAKE_CELL && deck(y1 + LAKE_CELL)) y1 += LAKE_CELL;
    return [under[0] * LAKE_CELL, PIER[3] + 1, (under.at(-1) + 1) * LAKE_CELL - 1, y1 + LAKE_CELL - 1];
})() : null;
/** The Lake's deep water (where its fish swim, tools/art/lake.py swim_cells): the middles of its squares. */
const SWIM = (() => { const l = SCENES.lake?.life; return l ? l.swim.map(([x, y]) => [x + l.cell / 2, y + l.cell / 2]) : []; })();
const SHORE_REACH = 44;                 // how far out from the Lake's shore deep water may be, to fish it
const SHORE_DIRS = { u: [0, -1], l: [-1, 0], r: [1, 0], d: [0, 1] };
/** Where a float cast from the Lake's shore at (x, y) the way `w` lands: the nearest deep water that way, or null. */
function shoreFloat(x, y, w) {
    const [dx, dy] = SHORE_DIRS[w];
    let best = null, far = SHORE_REACH + 1;
    for (const [sx, sy] of SWIM) {
        const along = (sx - x) * dx + (sy - y) * dy, aside = Math.abs((sx - x) * dy - (sy - y) * dx);
        if (along >= 8 && along < far && aside <= 10) { best = [sx, sy]; far = along; }
    }
    return best;
}
const onPier = (x, y) => PIER && x >= PIER[0] && x <= PIER[2] && y >= PIER[1] && y <= PIER[3];
const onDeck = (x, y) => DECK && x >= DECK[0] && x <= DECK[2] && y >= DECK[1] && y <= DECK[3] && lakeOpen(x, y);
/** The ways the Lake's water lies from (x, y) on the pier ('u' out from its end first), or null off it. */
function lakeWays(x, y) {
    const edge = (dx, dy) => !lakeOpen(x + dx * 10, y + dy * 10);
    if (onPier(x, y)) return `u${edge(-1, 0) ? 'l' : ''}${edge(1, 0) ? 'r' : ''}${edge(0, 1) ? 'd' : ''}`;
    if (onDeck(x, y)) return 'lr';
    // the shore: toward deep water close enough (up first: the Lake lies above the shore)
    const ways = lakeOpen(x, y) ? 'ulrd'.split('').filter((w) => shoreFloat(x, y, w)).join('') : '';
    return ways || null;
}
/** The River's middle, a point every few pixels down. */
const MID = SCENES.river?.flow?.lanes?.[2] || [];
function midAt(y) {
    let best = MID[0];
    for (const p of MID) if (Math.abs(p[1] - y) < Math.abs(best[1] - y)) best = p;
    return best ? best[0] : 0;
}
/** The River's stepping stones (its one way across): where a tap walks all the way over to, or null if not on them. */
const STONES = SCENES.river?.flow?.stones || [];
function acrossFrom(x, y, from) {
    if (!STONES.length) return null;
    const xs = STONES.map((s) => s[0]), y0 = Math.round(STONES.reduce((a, s) => a + s[1], 0) / STONES.length);
    const [x0, x1] = [Math.min(...xs), Math.max(...xs)];
    if (Math.abs(y - y0) > 12 || x < x0 - 12 || x > x1 + 12) return null;
    return x > from ? [x1 + 16, y0] : [x0 - 16, y0];
}
/** How far from the River's edge (its bank squares, one deep) the hero may stand and still fish: the open
 *  ground behind them too, and over the short gaps between them. */
const BANK_NEAR = 18;
/** The River's bank square nearest where the hero stands (the float goes out from it), or null. */
export const bankAt = (x, y, water = 'river') => {
    if (water === 'lake') {
        const ways = lakeWays(x, y);
        if (!ways) return null;
        // (on the shore, a fourth: where the float lands, the way the hero fishes)
        return onPier(x, y) || onDeck(x, y) ? [x, y, ways] : [x, y, ways, (way) => shoreFloat(x, y, way[0])];
    }
    let best = null, d = BANK_NEAR;
    for (const b of BANK) { const e = Math.hypot(b[0] - x, b[1] - y); if (e <= d) { best = b; d = e; } }
    return best;
};

/** The fishing line pinned in the world (art pixels): drawn by `lay`, pixel by pixel. */
const lineEl = (cls) => h('i', { class: `rf-string ${cls}`, 'aria-hidden': 'true' });
/**
 * The way to fish from the bank square `b`: toward a tap on the water (`toward`: [dx, dy] from the hero), if the
 * water lies that way; else the way the hero faces, if it lies that way too (on the River's ford: up or down),
 * else the first the water lies.
 */
const DIRS = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] };
function wayAt(b, facing, toward = null) {
    const ways = [...(b?.[2] || '')].map((c) => WAYS[c]).filter(Boolean);
    if (toward && (toward[0] || toward[1])) {
        const along = (w) => (DIRS[w][0] * toward[0] + DIRS[w][1] * toward[1]) / Math.hypot(...toward);
        const best = ways.filter((w) => along(w) > .3).sort((a, b_) => along(b_) - along(a))[0];
        if (best) return best;
    }
    if (ways.includes(facing)) return facing;
    if (ways.length) return ways[0];
    return b && midAt(b[1]) < b[0] ? 'left' : 'right';
}
/**
 * A rod held at (x, y) fishing `way`: where its picture goes (its middle), its tip, the float, and how deep it
 * is drawn (`under`: behind the hero facing up, else over them).
 */
function rigAt(x, y, way, lake = false, edge = null, raise = 0) {
    // (a step or two back from the River's edge: the float lands as far out as from the edge itself; `raise`: the hands
    // higher, for a tall body)
    const [ex, ey] = edge || [x, y];
    if (way === 'up' || way === 'down') {
        const r = ROD_END[way], up = way === 'up';
        const hands = up ? [x + 1, y - 8 - raise] : [x + 2, y - 6 - raise];
        return {
            way,
            rodAt: [hands[0] + r.size[0] / 2 - r.hands[0], hands[1] + r.size[1] / 2 - r.hands[1]],
            tip: [hands[0] + r.tip[0] - r.hands[0], hands[1] + r.tip[1] - r.hands[1]],
            float: up ? [x + 5, Math.min(y, ey) - 46] : [x + 5, Math.max(y, ey) + 20],
            under: up ? y - 1 : y + 1,
        };
    }
    const dir = way === 'left' ? -1 : 1;
    if (lake && edge?.[3]) return { ...rigAt(x, y, way, false, null, raise), float: edge[3](way) };    // (from the Lake's shore: out to its deep water)
    const out = lake ? 22 : Math.abs(ex - x) + Math.min(REACH, Math.max(10, Math.abs(midAt(y) - ex)));       // (the Lake: out from the pier's side)
    const hands = [x + dir * 3, y - 9 - raise];
    return {
        way,
        rodAt: [hands[0] + dir * (ROD_SIDE[0] / 2 - ROD_HANDS[0]), hands[1] + ROD_SIDE[1] / 2 - ROD_HANDS[1]],
        tip: [hands[0] + dir * (ROD_TIP[0] - ROD_HANDS[0]), hands[1] + ROD_TIP[1] - ROD_HANDS[1]],
        float: [x + dir * out, y - 6],
        under: y + 1,
    };
}
/** The rod's picture's classes for a way: turned for the west, sized for up and down. */
const rodCls = (way) => `rf-rod${way === 'left' ? ' is-west' : ''}${way === 'up' || way === 'down' ? ` is-${way}` : ''}`;
/** Lays a line from a (the rod's tip, where it is pinned) to b (the float), one art pixel at a time, bowing a little. */
function lay(el, [x0, y0], [x1, y1]) {
    const dx = x1 - x0, dy = y1 - y0;
    const n = Math.max(2, Math.round(Math.max(Math.abs(dx), Math.abs(dy))));
    const sag = Math.min(2, Math.hypot(dx, dy) / 16);
    const seen = new Set();
    const dots = [];
    for (let k = 1; k < n; k++) {
        const t = k / n;
        const x = Math.round(dx * t), y = Math.round(dy * t + Math.sin(t * Math.PI) * sag);
        if (seen.has(`${x},${y}`)) continue;
        seen.add(`${x},${y}`);
        dots.push(h('b', { style: { '--dx': x, '--dy': y } }));
    }
    el.replaceChildren(...dots);
}
/** Whether the player is typing, or a menu, a window or a list over the page is open: the keys are theirs then. */
const busy = (e) => !!e.target?.closest?.('input, textarea, select, [contenteditable="true"]')
    || !!document.querySelector('.overlay, .battle-panel, .card-menu, .pmenu, .purse:not([hidden])') || [...document.querySelectorAll('.placewrap')].some((w) => w.getClientRects().length);

/**
 * @param {{ ui, store, world: () => object, water: 'lake'|'river', onFish?: () => void }} o   onFish: fishing started or stopped (the others are told)
 * @returns {{ setHere(on: boolean): void, setOthers(list: object[]): void, start(at?: number[]): void, stop(): void, tell(r): boolean, refresh(): void, readonly on: boolean, readonly state: string }}
 */
export function createFishing({ ui, store, world, water, onFish = () => {} }) {
    const LAKE = water === 'lake';
    const here_ = (x, y) => bankAt(x, y, water);
    const STAND = LAKE ? `rodstand${LAKE_ROD.sprite.endsWith('-winter') ? '-winter' : ''}` : null;     // (the pier's rod holder, its rod in the hero's hands)
    const rodSprite = () => { const id = rodOf(store.save).id; return `${id === 'wooden' ? 'rod' : `rod-${id}`}${LAKE_ROD.sprite.endsWith('-winter') ? '-winter' : ''}`; };
    let here = false;
    let on = false;
    let state = 'idle';                               // idle, casting, waiting, hooked (a bite, waiting for the player), bite (the needle), reeling
    let hookTimer = 0;
    let run = 0;
    const off = [];
    let tick = 0;
    let biteTimer = 0;
    let raf = 0;
    let spot = null;            // where the hero stands to fish
    let rig = null;             // the rod as held: its way ('left', 'right', 'up', 'down'), picture, tip, float (rigAt)
    let float = null;           // where the float lands

    // ---- under the hero: a small line saying what to do (unless turned off), and the bait while fishing
    const hintEl = h('span', { class: 'fish-hint' });
    const baitBtn = h('button', { type: 'button', class: 'fish-tag fish-bait', onClick: (e) => { e.stopPropagation(); nextBait(); } });
    const runTag = h('span', { class: 'fish-tag fish-tag--xp', hidden: true });
    const autoTag = h('span', { class: 'fish-tag fish-tag--auto', hidden: true, title: 'The rod fishes by itself, without bait' }, 'Auto');
    autoTag.insertAdjacentHTML('beforeend', RUNNING);
    // at night (night life, T.night.life.fish): the moon and how much rarer the fish are
    const nightTag = h('span', { class: 'fish-tag fish-tag--night', hidden: true,
        title: `Night: rarer fish, and more of ${nightFish(water).map((id) => CARDS[id].name).join(', ')}` },
    icon('moon', ''), `Rare x${T.night.life.fish.rarePct / 100}`);
    // (the bait and, on a River fishing spot, its XP side by side under the hint; while the rod fishes by itself
    // neither counts: one tag says Auto in their place)
    const hud = h('div', { class: 'fish-hud', role: 'group', 'aria-label': 'Fishing' }, hintEl, h('div', { class: 'fish-hud-row' }, autoTag, baitBtn, runTag, nightTag));
    let unHud = null;
    let hudAt = null;
    function putHud(at) {
        if (unHud && hudAt && hudAt[0] === at[0] && hudAt[1] === at[1]) return;
        unHud?.();
        hudAt = at;
        unHud = world().pin(at, hud);
    }
    const hideHud = () => { unHud?.(); unHud = null; hudAt = null; };
    /** The line for now: how to start, cast or stop (while the rod fishes by itself, only how to stop). */
    function hint() {
        const k = keyLabel('fish'), touch = touchy();
        if (!on) return touch ? 'Tap the water to fish' : `${k} to start fishing`;
        if (state === 'idle' && !ui.autoFish.on) return touch ? 'Tap the water to cast · tap yourself to stop' : `${k} to cast · Esc to stop fishing`;
        if (state === 'hooked' || state === 'bite') return '';
        return touch ? 'Tap yourself to stop' : 'Esc to stop fishing';
    }
    /** Standing still where the water can be fished, the rod put away: the line saying how to start. */
    function look() {
        if (!here || on) return;
        const p = world().hero;
        const b = !p.moving && !p.steering && here_(p.x, p.y);           // (not while the hero is steered by a held press)
        if (b && hintsOn()) { refreshHud(); putHud([p.x, p.y + 6]); } else hideHud();
    }
    function refreshHud() {
        const t = hintsOn() ? hint() : '';
        // (casting and stopping each on a line of its own)
        if (hintEl.dataset.t !== t) { hintEl.dataset.t = t; hintEl.replaceChildren(...t.split(' · ').map((x) => h('span', null, x))); }
        hintEl.hidden = !t;
        const auto = on && ui.autoFish.on;
        autoTag.hidden = !auto;
        baitBtn.hidden = !on || auto;
        const s = store.save;
        const b = baitOf(s);
        baitBtn.replaceChildren(...(b ? [icon(`bait-${b}`, T.fishing.bait[b].name), `${num(s.fishing.bait[b])}`] : [h('span', null, 'No bait')]));
        baitBtn.title = tr(b ? `${T.fishing.bait[b].name}: rare fish x${T.fishing.bait[b].rare}. Tap for another` : `No bait chosen (${LAKE ? 'the fishing shop by the pier' : 'the mill'} sells some). Tap to choose`);
        const inside = !LAKE && float && inRun(s, float, now());
        runTag.hidden = !inside || auto;
        if (inside) { setText(runTag, dishOn(s, 'feast', now()) ? 'XP x3' : 'XP x1.5'); runTag.title = tr('A fishing spot: more XP here'); }
        nightTag.hidden = !on || !nightLife(now());
        hud.classList.toggle('is-empty', hintEl.hidden && baitBtn.hidden && runTag.hidden && autoTag.hidden && nightTag.hidden);
    }

    const floatEl = h('span', { class: 'lf-float rf-float', 'aria-hidden': 'true' }, h('i'));
    const floatIs = (cls) => { floatEl.classList.remove('is-cast', 'is-waiting', 'is-bite'); floatEl.classList.add(cls); };
    const rodEl = pix(rodArt('wooden'), '', 'rf-rod');
    const lineToFloat = lineEl('rf-fline');
    // while the rod fishes by itself: its line out and the float bobbing on the water
    const autoFloat = h('span', { class: 'lf-float rf-float is-waiting', 'aria-hidden': 'true' }, h('i'));
    const autoLine = lineEl('rf-fline');
    let autoOff = null;
    function autoRig() {
        const want = on && state === 'idle' && ui.autoFish.on && float;
        if (want && !autoOff) {
            const offs = [world().pin(float, autoFloat, { under: spot[1] + 2 }), world().pin(rig.tip, autoLine, { under: spot[1] + 1 })];
            lay(autoLine, rig.tip, float);
            autoOff = () => offs.forEach((f) => f());
        } else if (!want && autoOff) { autoOff(); autoOff = null; }
    }

    function refresh() {
        if (!on) return;
        refreshHud();
        const src = rodArt(rodOf(store.save).id, rig?.way);
        if (!rodEl.src.endsWith(src)) rodEl.src = src;
        if (LAKE) world().setSprite('rod', STAND);
        autoRig();
    }

    function nextBait() {
        const s = store.save;
        const held = Object.keys(T.fishing.bait).filter((b) => s.fishing.bait[b] > 0);
        if (!held.length) { ui.toast(`No bait: ${LAKE ? 'the fishing shop by the pier' : 'the mill'} sells some.`); return; }
        const list = [...held, null];
        const next = list[(list.indexOf(baitOf(s)) + 1) % list.length];
        ui.act({ type: 'setBait', bait: next });
        refresh();
    }

    // the card shown for the last catch: taken away at once when the next cast goes out (it would cover the float)
    let popOff = null;
    const unpop = () => { popOff?.(); popOff = null; };
    // ---- a cast
    async function cast() {
        if (!on || state !== 'idle') return;
        if (ui.autoFish.on) ui.autoFish.stop();
        const mine = ++run;
        state = 'casting';
        unpop();
        floatIs('is-cast');
        off.push(world().pin(float, floatEl, { under: spot[1] + 2 }));          // (in front of the rod and its line)
        off.push(world().pin(rig.tip, lineToFloat, { under: spot[1] + 1 }));
        lay(lineToFloat, rig.tip, float);
        refresh();
        const cast0 = performance.now();
        const r = await ui.ask({ type: 'fishCast', water, ...(LAKE ? {} : { at: float.map(Math.round) }) });
        if (mine !== run) return;
        if (!r) { reset(); return; }
        state = 'waiting';
        floatIs('is-waiting');
        refresh();
        // (the wait for a bite counted from the cast, not from the server's answer: that time was waiting too)
        const wait = 1600 + Math.random() * 2400 + BITE_LATER_MS[0] + Math.random() * (BITE_LATER_MS[1] - BITE_LATER_MS[0]) - (performance.now() - cast0);
        biteTimer = setTimeout(() => { if (mine === run) bite(r.rarity); }, Math.max(BITE_MIN_MS, wait));
    }

    // a bite: the float bobs in rings and "A bite!" waits for the player (the fishing key, or a tap) before the
    // needle swings; left HOOK_MS, the bite goes and the rod fishes by itself (Auto: its own timer starts)
    let hooked = null;                                // { rarity, unpin }
    function bite(rarity) {
        state = 'hooked';
        floatIs('is-bite');
        // (how long is left, counted down: then the rod goes on by itself)
        const auto = h('span', { class: 'lf-hook-auto' });
        const ends = performance.now() + HOOK_MS;
        const count = () => {
            if (state !== 'hooked') { clearInterval(tick); return; }
            const s = Math.max(1, Math.ceil((ends - performance.now()) / 1000));
            setText(auto, `Or leave it: in ${s >= 60 ? 'a minute' : `${s} s`} the rod goes on by itself`);
        };
        const tick = setInterval(count, 250);
        count();
        const box = h('button', { type: 'button', class: 'lf-needlebox lf-hookbox', onPointerdown: (e) => { e.preventDefault(); e.stopPropagation(); swing(); } },
            h('b', { class: 'lf-bite' }, 'A bite!'), h('span', { class: 'lf-hook-k' }, touchy() ? 'Tap to reel in' : `${keyLabel('fish')} or tap to reel in`),
            auto);
        hooked = { rarity, unpin: world().pin([float[0], float[1] - 30], box, { inView: true }) };
        const mine = run;
        hookTimer = setTimeout(async () => {
            if (mine !== run || state !== 'hooked') return;
            run++;
            reset();
            await ui.autoFish.start(water);
            refresh();
        }, HOOK_MS);
        refresh();
    }
    let needle = null;
    function swing() {
        if (state !== 'hooked' || !hooked) return;
        clearTimeout(hookTimer);
        const { rarity } = hooked;
        hooked.unpin();
        hooked = null;
        state = 'bite';
        const s = store.save;
        const zone = rodOf(s).zone + (dishOn(s, 'herb_trout', now()) ? T.items.herb_trout.zone : 0);
        const { zonePct, sweepMs, hits: need } = needleOf(rarity, masteryInfo(s.fishing.xp).level, zone);
        const zoneEl = h('span', { class: 'lf-zone' });
        const hand = h('span', { class: 'lf-hand' });
        const pips = h('span', { class: 'lf-pips' });
        const bar = h('div', { class: 'lf-needle', data: { rarity }, onPointerdown: (e) => { e.preventDefault(); e.stopPropagation(); tapNeedle(); } }, zoneEl, hand);
        const box = h('div', { class: 'lf-needlebox' }, h('b', { class: 'lf-bite' }, 'A bite!'), bar, pips);
        const t0 = performance.now();
        needle = { need, hits: 0, zoneAt: 0, zonePct, done: false, bar, zone: zoneEl, pips, at: () => { const t = ((performance.now() - t0) / sweepMs) % 2; return (t < 1 ? t : 2 - t) * 100; } };
        place();
        off.push(world().pin([float[0], float[1] - 30], box, { inView: true }));
        const frame = () => { if (!needle || needle.done) return; hand.style.left = `${needle.at()}%`; raf = requestAnimationFrame(frame); };
        raf = requestAnimationFrame(frame);
        refresh();
    }
    function place() {
        const n = needle;
        n.zoneAt = 5 + Math.random() * (90 - n.zonePct);
        n.zone.style.left = `${n.zoneAt}%`;
        n.zone.style.width = `${n.zonePct}%`;
        n.pips.replaceChildren(...Array.from({ length: n.need }, (_, i) => h('i', { class: i < n.hits ? 'is-on' : '' })));
    }
    function tapNeedle() {
        const n = needle;
        if (state !== 'bite' || !n || n.done) return;
        const x = n.at();
        if (x >= n.zoneAt && x <= n.zoneAt + n.zonePct) {
            n.hits++;
            n.bar.classList.remove('is-hit');
            void n.bar.offsetWidth;
            n.bar.classList.add('is-hit');
            if (n.hits < n.need) { place(); return; }
        } else n.bar.classList.add('is-miss');
        n.done = true;
        cancelAnimationFrame(raf);
        n.pips.replaceChildren(...Array.from({ length: n.need }, (_, i) => h('i', { class: i < n.hits ? 'is-on' : 'is-off' })));
        state = 'reeling';
        refresh();
        reel(n.hits, run);
    }
    async function reel(hits, mine) {
        // (asked at once; the needle stays a moment all the same, its last tap seen)
        const [r] = await Promise.all([ui.ask({ type: 'fishReel', hits }), new Promise((res) => setTimeout(res, REEL_SHOW_MS))]);
        if (mine !== run) return;
        reset();
        if (r) show(r);
    }

    /** What came of a catch, over the water: its card, the XP it gave, a new level and what that brought. */
    function show(r, { auto = false } = {}) {
        const w = world();
        const at = float ? [float[0], float[1] - 34] : [spot[0], spot[1] - 40];
        if (!r.caught) { w.bubble(at, [h('span', null, 'It got away...')], { lost: true }); return; }
        const s = store.save;
        const card = r.cards?.[0] ? gotCard(s, r.cards[0]) : null;
        const id = card?.id;
        const T_ = T.fishing.river;
        // the River run's own: a part, Golden Roe, an otter (not cards: a picture and a word)
        const own = r.part ? h('span', { class: 'lf-pop-packbox' }, pix(`assets/art/gear-${r.part}.png`, '', 'rf-pop-gear'), h('b', null, T_.parts[r.part]))
            : r.roe ? h('span', { class: 'lf-pop-packbox' }, pix('assets/art/gear-roe.png', '', 'rf-pop-gear'), h('b', null, `Golden Roe x${r.roe}`))
                : r.otter ? h('span', { class: 'lf-pop-packbox' }, pix(`assets/river/otter-face-${r.otter.skin}.png`, '', 'rf-pop-otter'),
                    h('b', null, r.otter.kept ? `A ${RARITY[r.otter.rarity].name} fisher otter!` : 'An otter! (no room: it swam off)')) : null;
        const what = own || (card ? cardEl(card, { cls: 'lf-pop-card' })
            : r.pack ? h('span', { class: 'lf-pop-packbox' }, packImg(r.pack, 'lf-pop-pack'), h('b', null, packName(r.pack))) : null);
        const name = id ? CARDS[id].name : r.pack ? packName(r.pack) : r.part ? T_.parts[r.part] : r.roe ? 'Golden Roe' : r.otter ? 'a fisher otter' : 'something';
        const pop = h('div', { class: `lf-pop ${auto ? 'is-auto' : ''} ${r.run ? 'is-run' : ''}`.trim(), role: 'status', 'aria-label': `Caught: ${name}, ${r.xp} fishing XP` },
            h('span', { class: 'lf-pop-what' }, what,
                r.cards?.[0]?.isNew ? h('span', { class: 'lf-pop-new' }, 'New') : null,
                h('span', { class: 'lf-star', title: `+${num(r.xp)} fishing XP` }, icon('fxp', 'Fishing level'), h('b', null, `+${num(r.xp)}`)),
                r.g ? h('span', { class: 'lf-kg', title: 'What it weighed' }, kgText(r.g)) : null));
        unpop();
        const unpin = w.pin(at, pop);
        const fade = setTimeout(() => pop.classList.add('is-going'), own ? 4500 : 3000);
        const gone = setTimeout(unpop, own ? 5100 : 3600);
        popOff = () => { clearTimeout(fade); clearTimeout(gone); unpin(); };
        const over = [spot[0], spot[1] - 34];
        if (r.levelUp) {
            const extra = (r.cards || []).slice(card ? 1 : 0).map((c) => gotCard(s, c)).filter(Boolean);
            setTimeout(() => w.bubble(over, [
                h('span', null, `Fishing level ${r.levelUp}!`),
                ...(r.rewards || []).flatMap((x) => Object.entries(x.packs || {}).map(([p, n]) => h('span', { title: packName(p) }, packImg(p, 'loot-pack'), n > 1 ? `x${n}` : ''))),
                ...extra.map((c) => h('span', { title: CARDS[c.id].name }, pix(`assets/art/${c.id}.png`, CARDS[c.id].name, 'loot-art'))),
                ...(r.rewards || []).filter((x) => x.coins).map((x) => h('span', null, icon('coin', 'Coins'), ` +${num(x.coins)}`)),
            ], { ms: 5000 }), 900);
        }
        // every fish of its rarity caught now: the set's reward
        if (r.set) {
            const rar = RARITY[r.set.rarity];
            setTimeout(() => w.bubble(over, [
                h('span', null, `All ${rar.name}${LAKE ? '' : ' River'} fish!`),
                ...Object.entries(r.set.packs || {}).map(([p, n]) => h('span', { title: packName(p) }, packImg(p, 'loot-pack'), n > 1 ? `x${n}` : '')),
                r.set.coins ? h('span', null, icon('coin', 'Coins'), ` +${num(r.set.coins)}`) : null,
            ].filter(Boolean), { ms: 6000 }), r.levelUp ? 6200 : 900);
        }
        // (the last part of the next rod to build: its workshop at the mill)
        const want = partsWanted(store.save.fishing.rod);
        if (r.part && store.save.river && want.rod && want.parts.every((k) => store.save.river.parts[k] > 0)) {
            setTimeout(() => ui.toast(`All the rod parts for the ${T.fishing.rods[want.rod].name}! Take them to the mill.`), 1500);
        }
        if (r.otter?.kept) setTimeout(() => ui.toast('Give your otter a rod at the mill, and it will fish for you.'), 1500);
        refresh();
    }

    function reset() {
        clearTimeout(biteTimer);
        clearTimeout(hookTimer);
        hooked?.unpin();
        hooked = null;
        cancelAnimationFrame(raf);
        needle = null;
        state = 'idle';
        while (off.length) off.pop()();
        refresh();
        autoRig();                  // (stopped: its line comes in too)
    }

    let unRod = () => {};
    /**
     * Fishing starts where the hero stands (a bank square, a spot at the pier's end). `at`: a spot to walk to
     * first (the Lake's rod, tapped from afar); `andCast`: the float goes out at once.
     */
    function start(at = null, andCast = false, toward = null) {
        if (!here || on) return;
        const p = world().hero;
        let b = here_(p.x, p.y);
        if (!b && at) {
            // (not there yet: walked to it, then fishing starts)
            world().goTo(at, () => { if (here && !on && here_(world().hero.x, world().hero.y)) start(null, andCast); });
            return;
        }
        if (!b) return;
        on = true;
        spot = [p.x, p.y];
        rig = rigAt(p.x, p.y, wayAt(b, p.facing, toward), LAKE, b, isTall(world().wearing) ? HERO.tall : 0);
        float = rig.float;
        world().face(rig.way);
        world().root(true);
        off.length = 0;
        // (the line and the bait under the hero; fishing down the water, above them: the float is below)
        hud.classList.toggle('is-above', rig.way === 'down');
        hideHud();
        putHud(rig.way === 'down' ? [p.x, p.y - 30] : [p.x, p.y + 6]);
        rodEl.className = rodCls(rig.way);
        rodEl.src = rodArt(rodOf(store.save).id, rig.way);
        const unpinRod = world().pin(rig.rodAt, rodEl, { under: rig.under });
        unRod = () => { unpinRod(); unRod = () => {}; };
        tick = setInterval(() => refresh(), 1000);
        refresh();
        onFish();
        if (andCast) cast();
    }
    function stop() {
        if (!on) return;
        on = false;
        run++;
        clearInterval(tick);
        reset();
        unRod();
        hideHud();
        hud.classList.remove('is-above');
        ui.autoFish.stop();                        // (the rod fishes by itself only with the player there)
        world().root(false);
        if (LAKE) world().setSprite('rod', rodSprite());
        float = null;
        onFish();
    }

    // the hero walked off (moved some other way): fishing stops; standing at the water: the line saying how to start
    setInterval(() => {
        if (!here) return;
        if (on) {
            const p = world().hero;
            if (Math.hypot(p.x - spot[0], p.y - spot[1]) > 4) stop();
        } else look();
    }, 300);

    // ---- the keys: the fishing key (Space) starts, casts, reels in and taps the needle; Esc puts the rod away
    document.addEventListener('keydown', (e) => {
        if (!here) return;
        if (on && e.key === 'Escape' && !e.repeat && !busy(e)) { e.preventDefault(); e.stopPropagation(); stop(); return; }
        if (!keyIs(e, 'fish')) return;
        if (!on) {
            if (e.repeat || busy(e)) return;
            const p = world().hero;
            if (!here_(p.x, p.y)) return;
            e.preventDefault();
            start(null, true);
            return;
        }
        // in the chat: while its line is empty the key is the rod's (a cast, the needle at a bite); once a
        // message is begun a space is a space, at a bite too (a stray tap would lose the fish)
        // (a letter as the key is always the line's there: it would be the message's first letter)
        const letter = e.key.length === 1 && e.key !== ' ';
        const chatLine = e.target.closest?.('.chat') && e.target.matches?.('input') && !letter ? e.target : null;
        if (e.target.closest?.('input, textarea, select') && !(chatLine && !chatLine.value.trim())) return;
        e.preventDefault();
        e.stopPropagation();
        if (state === 'bite') tapNeedle();
        else if (state === 'hooked' && !e.repeat) swing();
        else if (state === 'idle' && !e.repeat) cast();
    }, true);
    document.addEventListener('keyup', (e) => { if (on && keyIs(e, 'fish') && !e.target.closest?.('input, textarea, select')) e.preventDefault(); }, true);

    /**
     * A tap in the world (js/ui/world.js tapFirst): on the water near the hero standing at it, fishing starts and
     * the float goes out; fishing, a tap on the water casts, on the hero puts the rod away, anywhere at a bite
     * reels in or stops the needle. @returns whether the tap was fishing's
     */
    function tapped(x, y) {
        if (!here) return false;
        const w = world();
        const p = w.hero;
        const onHero = Math.abs(x - p.x) <= 8 && y <= p.y + 2 && y >= p.y - 26;
        const wet = !w.openAt(x, y) && Math.hypot(x - p.x, y - p.y) <= TAP_REACH;
        // a tap on the stepping stones, or just by them, walks all the way over (on a phone the far bank is off
        // the screen; a tap a little off the stones is not a cast either), the rod put away first
        const over = !LAKE && state !== 'hooked' && state !== 'bite' ? acrossFrom(x, y, p.x) : null;
        if (over) {
            stop();
            w.goTo(over, () => {});
            return true;
        }
        if (!on) {
            if (!wet || p.moving || !here_(p.x, p.y)) return false;
            start(null, true, [x - p.x, y - p.y]);
            return true;
        }
        if (state === 'hooked') { swing(); return true; }
        if (state === 'bite') { tapNeedle(); return true; }
        if (onHero) { stop(); return true; }
        if (wet && state !== 'reeling') {
            // (a tap on the water another way it lies: the hero turns and casts that way, the float out or not)
            const way = wayAt(here_(p.x, p.y), rig.way, [x - p.x, y - p.y]);
            if (way !== rig.way) {
                stop();
                start(null, false, [x - p.x, y - p.y]);
                // (casts are T.fishing.castMs apart: one just made, this one goes out when it may)
                const mine = run, wait = T.fishing.castMs - (now() - (store.save.fishing.lastCast || 0));
                setTimeout(() => { if (mine === run && on && state === 'idle') cast(); }, Math.max(0, wait) + 50);
            } else if (state === 'idle') cast();
            return true;
        }
        return true;                               // (the rod in hand: a tap elsewhere does nothing)
    }

    // ---- the others fishing: the rod in their hands, its line and float (only for the eye; a player's `rod` is
    // told only while they fish)
    const theirs = new Map();                      // key -> { x, y, rod, way, off }
    // (their rod waits till their figure has walked to where they fish: asked again in a moment)
    let othersAgain = 0, othersList = [];
    function setOthers(list) {
        othersList = list;
        clearTimeout(othersAgain);
        const seen = new Set();
        for (const p of here ? list : []) {
            const b = here_(p.x, p.y);
            if (!T.fishing.rods[p.rod] || !b) continue;
            const stand = world().playerAt?.(p.key);
            if (stand && Math.hypot(stand[0] - p.x, stand[1] - p.y) > 3) {
                othersAgain = setTimeout(() => setOthers(othersList), 400);
                continue;
            }
            seen.add(p.key);
            let o = theirs.get(p.key);
            const g = rigAt(p.x, p.y, o && o.x === p.x && o.y === p.y ? o.way : wayAt(b, p.facing), LAKE, b, isTall(p.look) ? HERO.tall : 0);
            world().faceOther(p.key, g.way);       // (facing the water, as the hero fishes)
            if (o && (o.x !== p.x || o.y !== p.y || o.rod !== p.rod)) { o.off(); o = null; }
            if (o) continue;
            const rod = pix(rodArt(p.rod, g.way), '', rodCls(g.way));
            const line = lineEl('rf-fline');
            const bob = h('span', { class: 'lf-float rf-float is-waiting', 'aria-hidden': 'true' }, h('i'));
            const offs = [world().pin(g.rodAt, rod, { under: g.under }), world().pin(g.tip, line, { under: g.under }), world().pin(g.float, bob, { under: g.float[1] + 2 })];
            lay(line, g.tip, g.float);
            theirs.set(p.key, { x: p.x, y: p.y, rod: p.rod, way: g.way, off: () => offs.forEach((f) => f()) });
        }
        for (const [k, o] of theirs) if (!seen.has(k)) { o.off(); theirs.delete(k); world().faceOther(k, null); }
    }

    return {
        get on() { return on; },
        get state() { return state; },
        setOthers,
        setHere(yes) {
            here = yes;
            if (!yes) { stop(); hideHud(); setOthers([]); return; }
            if (LAKE) world().setSprite('rod', rodSprite());
            world().tapFirst?.(water, tapped);
        },
        start,
        stop,
        refresh,
        /** A catch of the rod fishing by itself: shown over the water when the player fishes here. @returns whether it was */
        tell(r) {
            if (!on) return false;
            show(r, { auto: true });
            return true;
        },
        /** Where the River's fish run is now (for the eye: js/ui/riverlife.js). */
        run: () => runAt(now()),
    };
}
