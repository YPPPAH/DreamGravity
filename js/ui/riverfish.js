// Fishing at the River, from anywhere on its bank (no fixed spot). Standing still at the water's edge brings
// up a Fish button by the hero; with it the hero turns to the water, holds the rod out over it and the
// buttons come up as at the Lake: Cast, the rod fishing by itself, the bait, Stop, and the mastery bar.
// The float lands out on the water ahead; when it lies in the fish run (js/ui/riverlife.js shows it: fish
// leaping) the cast is the run's, and the buttons say so. The needle game and what a catch shows are the
// Lake's (js/ui/lakefish.js); the River adds the run's own finds: a rod part, Golden Roe, a fisher otter.
// The rules: js/game/fishing.js, js/game/river.js.
import { T, RARITY } from '../data/tuning.js';
import { CARDS } from '../data/cards.js';
import { masteryInfo, needleOf, rodOf, baitOf, kgText, runAt, inRun, dishOn } from '../game/fishing.js';
import { h, icon, pix, num } from './dom.js';
import { cardEl } from './card.js';
import { SCENES } from './scenes.js';
import { packImg, packName } from './screens/packs.js';
import { now } from './platform.js';
import { is as keyIs, keyLabel } from './keys.js';
import { gotCard } from '../game/cards.js';

const BITE_MIN_MS = 600;                 // a cast's float settles at least this long before a bite
const REEL_SHOW_MS = 450;                // the needle's last tap stays this long on screen

const RIVER = SCENES.river;
const BANK = RIVER?.bank || [];
const MID = RIVER?.flow?.lanes?.[2] || [];          // the river's middle, a point every few pixels down
const NEAR = 6;                                      // how near a bank square's middle the hero must stand
const HOOK_MS = 60 * 1000;                            // a bite waits this long for the player to reel in; then the rod fishes by itself
const REACH = 30;                                    // how far out the float lands (at most: never past the middle)
// the rods' colours (as tools/art/lake.py RODS: the rod, its tip)
// the rod in hand, the Lake's rods drawn small (tools/art/river.py rod_side): a picture of ROD_SIDE art
// pixels, the hands at ROD_HANDS in it and the tip at ROD_TIP; drawn facing east, turned for the west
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

/** The river's middle at height y. */
function midAt(y) {
    let best = MID[0];
    for (const p of MID) if (Math.abs(p[1] - y) < Math.abs(best[1] - y)) best = p;
    return best ? best[0] : 0;
}
/** The bank square the hero stands on, or null. */
export const bankAt = (x, y) => BANK.find((b) => Math.abs(b[0] - x) <= NEAR && Math.abs(b[1] - y) <= NEAR) || null;

/** The fishing line pinned in the world (art pixels): drawn by `lay`, pixel by pixel, as the Lake's on its rod. */
function lineEl(cls) {
    return h('i', { class: `rf-string ${cls}`, 'aria-hidden': 'true' });
}
/**
 * The way to fish from the bank square `b` ([x, y, ways]: tools/art/river.py bank_cells): the way the hero
 * faces, if the water lies that way too (on the ford's stones: up or down), else the first the water lies.
 */
function wayAt(b, facing) {
    const ways = [...(b?.[2] || '')].map((c) => WAYS[c]).filter(Boolean);
    if (ways.includes(facing)) return facing;
    if (ways.length) return ways[0];
    return b && midAt(b[1]) < b[0] ? 'left' : 'right';
}
/**
 * A rod held at (x, y) fishing `way`: where its picture goes (its middle), its tip, the float, and how deep it
 * is drawn (`under`: behind the hero facing up, else over them).
 */
function rigAt(x, y, way) {
    if (way === 'up' || way === 'down') {
        const r = ROD_END[way], up = way === 'up';
        const hands = up ? [x + 1, y - 10] : [x + 2, y - 8];
        return {
            way,
            rodAt: [hands[0] + r.size[0] / 2 - r.hands[0], hands[1] + r.size[1] / 2 - r.hands[1]],
            tip: [hands[0] + r.tip[0] - r.hands[0], hands[1] + r.tip[1] - r.hands[1]],
            float: up ? [x + 5, y - 46] : [x + 5, y + 20],
            under: up ? y - 1 : y + 1,
        };
    }
    const dir = way === 'left' ? -1 : 1;
    const out = Math.min(REACH, Math.max(10, Math.abs(midAt(y) - x)));
    const hands = [x + dir * 3, y - 9];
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
/**
 * Lays a line from a (the rod's tip, where it is pinned) to b (the float): the Lake's line (tools/art/lake.py
 * rod), one art pixel at a time in its pale blue, bowing a little under its own weight on the way.
 */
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

/**
 * @param {{ ui, store, world: () => object, onFish?: () => void }} o
 * @returns {{ setHere(on: boolean): void, start(): void, stop(): void, tell(r): boolean, refresh(): void, readonly on: boolean }}
 */
export function createRiverFishing({ ui, store, world, onFish = () => {} }) {
    let here = false;
    let on = false;
    let state = 'idle';                               // idle, casting, waiting, hooked (a bite, waiting for the player), bite (the needle), reeling
    let hookTimer = 0;
    let run = 0;
    const off = [];
    let watch = 0;
    let tick = 0;
    let biteTimer = 0;
    let raf = 0;
    let keys = null;
    let spot = null;            // where the hero stands to fish
    let rig = null;             // the rod as held: its way ('left', 'right', 'up', 'down'), picture, tip, float (rigAt)
    let float = null;           // where the float lands
    let unFish = null;          // the Fish button, while it is up

    // ---- the Fish button, by the hero when they stand still at the water's edge
    const fishBtn = h('button', { type: 'button', class: 'lf-btn rf-start', title: 'Fish here', onClick: () => start() }, icon('fish', ''), 'Fish');
    function look() {
        if (!here || on) { hideFish(); return; }
        const p = world().hero;
        const b = !p.moving && !p.steering && bankAt(p.x, p.y);           // (not while the hero is steered by a held press)
        if (b && !unFish) unFish = world().pin([p.x, p.y - 30], fishBtn);
        else if (b && unFish) { fishBtn.style.setProperty('--x', Math.round(p.x)); fishBtn.style.setProperty('--y', Math.round(p.y - 30)); }
        else hideFish();
    }
    const hideFish = () => { if (unFish) { unFish(); unFish = null; } };

    // ---- the buttons and the bar of mastery (the Lake's look)
    const castBtn = h('button', { type: 'button', class: 'lf-btn lf-cast', onClick: () => (state === 'hooked' ? swing() : state === 'bite' ? tapNeedle() : cast()) }, 'Cast');
    const autoBtn = h('button', { type: 'button', class: 'lf-btn lf-auto', onClick: async () => {
        if (ui.autoFish.on) ui.autoFish.stop();
        else {
            if (state !== 'idle') { run++; reset(); }
            await ui.autoFish.start('river');
        }
        refresh();
    } });
    const baitBtn = h('button', { type: 'button', class: 'lf-btn lf-bait', onClick: () => nextBait() });
    const stopBtn = h('button', { type: 'button', class: 'lf-btn lf-stop', title: 'Put the rod away', onClick: () => stop() }, 'Stop');
    const levelN = h('span', { class: 'wallet-n' });
    const fillEl = h('i');
    const runTag = h('span', { class: 'rf-runtag', hidden: true }, 'Fishing spot! XP x1.5');
    const hud = h('div', { class: 'lf-hud rf-hud', role: 'group', 'aria-label': 'Fishing' },
        h('div', { class: 'lf-row' }, castBtn, autoBtn, baitBtn, stopBtn),
        h('div', { class: 'lf-mastery' }, h('b', { class: 'lf-lv', title: 'Fishing level' }, icon('fxp', 'Fishing level'), levelN), h('span', { class: 'lf-bar' }, fillEl)),
        runTag);
    const floatEl = h('span', { class: 'lf-float rf-float', 'aria-hidden': 'true' }, h('i'));
    const floatIs = (cls) => { floatEl.classList.remove('is-cast', 'is-waiting', 'is-bite'); floatEl.classList.add(cls); };
    const rodEl = pix(rodArt('wooden'), '', 'rf-rod');
    const lineToFloat = lineEl('rf-fline');
    // while the rod fishes by itself: its line out and the float bobbing on the water, as at the Lake
    const autoFloat = h('span', { class: 'lf-float rf-float is-waiting', 'aria-hidden': 'true' }, h('i'));
    const autoLine = lineEl('rf-fline');
    let autoOff = null;
    function autoRig() {
        const want = on && state === 'idle' && ui.autoFish.on && float;
        if (want && !autoOff) {
            const offs = [world().pin(float, autoFloat, { under: spot[1] + 2 }), world().pin(tip(), autoLine, { under: spot[1] + 1 })];
            lay(autoLine, tip(), float);
            autoOff = () => offs.forEach((f) => f());
        } else if (!want && autoOff) { autoOff(); autoOff = null; }
    }
    const clock = (ms) => { const t = Math.ceil(ms / 1000); return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`; };
    const tip = () => rig.tip;
    /** Where the rod's picture is pinned (its middle), with the hands where the hero's are. */
    const rodMid = () => rig.rodAt;

    function refresh() {
        if (!on) return;
        const s = store.save;
        const m = masteryInfo(s.fishing.xp);
        levelN.textContent = String(m.level);
        fillEl.style.width = `${m.max ? 100 : Math.round(m.into * 100 / m.need)}%`;
        const a = ui.autoFish;
        autoBtn.classList.toggle('is-on', a.on);
        autoBtn.textContent = a.on ? `Auto ${clock(a.left())}` : 'Auto';
        autoBtn.title = a.on ? 'The rod is fishing by itself: tap to stop it' : 'Let the rod fish by itself while you stay here';
        const b = baitOf(s);
        baitBtn.replaceChildren(...(b ? [icon(`bait-${b}`, T.fishing.bait[b].name), `${num(s.fishing.bait[b])}`] : [h('span', null, 'No bait')]));
        baitBtn.title = b ? `${T.fishing.bait[b].name}: rare fish x${T.fishing.bait[b].rare}. Tap for another` : 'No bait chosen (the mill sells some). Tap to choose';
        castBtn.textContent = state === 'bite' ? 'Tap!' : state === 'hooked' ? 'Reel!' : 'Cast';
        castBtn.classList.toggle('is-tap', state === 'bite' || state === 'hooked');
        castBtn.disabled = state === 'casting' || state === 'waiting' || state === 'reeling';
        const inside = float && inRun(s, float, now());
        runTag.hidden = !inside;
        runTag.textContent = dishOn(s, 'feast', now()) ? 'Fishing spot! XP x3' : 'Fishing spot! XP x1.5';
        const src = rodArt(rodOf(s).id, rig?.way);
        if (!rodEl.src.endsWith(src)) rodEl.src = src;
        autoRig();
    }

    function nextBait() {
        const s = store.save;
        const held = Object.keys(T.fishing.bait).filter((b) => s.fishing.bait[b] > 0);
        if (!held.length) { ui.toast('No bait: the mill sells some.'); return; }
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
        if (state !== 'idle') return;
        if (ui.autoFish.on) ui.autoFish.stop();
        const mine = ++run;
        state = 'casting';
        unpop();
        floatIs('is-cast');
        off.push(world().pin(float, floatEl, { under: spot[1] + 2 }));          // (in front of the rod and its line)
        const unline = world().pin(tip(), lineToFloat, { under: spot[1] + 1 });
        lay(lineToFloat, tip(), float);
        off.push(unline);
        refresh();
        const cast0 = performance.now();
        const r = await ui.ask({ type: 'fishCast', water: 'river', at: float.map(Math.round) });
        if (mine !== run) return;
        if (!r) { reset(); return; }
        state = 'waiting';
        floatIs('is-waiting');
        refresh();
        // (the wait for a bite counted from the cast, not from the server's answer: that time was waiting too)
        const wait = 1600 + Math.random() * 2400 - (performance.now() - cast0);
        biteTimer = setTimeout(() => { if (mine === run) bite(r.rarity); }, Math.max(BITE_MIN_MS, wait));
    }

    // a bite: the float bobs and "A bite!" waits for the player (the fishing key, or a tap) before the needle
    // swings; left a minute, the bite goes and the rod fishes by itself (Auto: its own timer starts) (as at the Lake)
    let hooked = null;                                // { rarity, unpin }
    function bite(rarity) {
        state = 'hooked';
        floatIs('is-bite');
        const box = h('button', { type: 'button', class: 'lf-needlebox lf-hookbox', onPointerdown: (e) => { e.preventDefault(); e.stopPropagation(); swing(); } },
            h('b', { class: 'lf-bite' }, 'A bite!'), h('span', { class: 'lf-hook-k' }, `${keyLabel('fish')} or tap to reel in`));
        hooked = { rarity, unpin: world().pin([float[0], float[1] - 30], box) };
        const mine = run;
        hookTimer = setTimeout(async () => {
            if (mine !== run || state !== 'hooked') return;
            run++;
            reset();
            await ui.autoFish.start('river');
            refresh();
        }, HOOK_MS);
        refresh();
        if (!document.activeElement?.closest?.('input, textarea, select, [contenteditable="true"]')) castBtn.focus({ preventScroll: true });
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
        off.push(world().pin([float[0], float[1] - 30], box));
        const frame = () => { if (!needle || needle.done) return; hand.style.left = `${needle.at()}%`; raf = requestAnimationFrame(frame); };
        raf = requestAnimationFrame(frame);
        refresh();
        // the TAP button takes the keys, unless the player is typing (the chat): they keep their line (as at the Lake)
        if (!document.activeElement?.closest?.('input, textarea, select, [contenteditable="true"]')) castBtn.focus({ preventScroll: true });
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
        const mine = run;
        reel(n.hits, mine);
    }
    async function reel(hits, mine) {
        // (asked at once; the needle stays a moment all the same, its last tap seen)
        const [r] = await Promise.all([ui.ask({ type: 'fishReel', hits }), new Promise((res) => setTimeout(res, REEL_SHOW_MS))]);
        if (mine !== run) return;
        reset();
        if (r) show(r);
    }

    /** What came of a catch, over the water. */
    function show(r, { auto = false } = {}) {
        const w = world();
        const at = float ? [float[0], float[1] - 34] : [spot[0], spot[1] - 40];
        if (!r.caught) { w.bubble(at, [h('span', null, 'It got away...')], { lost: true }); return; }
        const s = store.save;
        const card = r.cards?.[0] ? gotCard(s, r.cards[0]) : null;
        const id = card?.id;
        const T_ = T.fishing.river;
        // the run's own: a part, Golden Roe, an otter (not cards: a picture and a word)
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
        if (r.levelUp) {
            const extra = (r.cards || []).slice(card ? 1 : 0).map((c) => gotCard(s, c)).filter(Boolean);
            setTimeout(() => w.bubble([spot[0], spot[1] - 34], [
                h('span', null, `Fishing level ${r.levelUp}!`),
                ...(r.rewards || []).flatMap((x) => Object.entries(x.packs || {}).map(([p, n]) => h('span', { title: packName(p) }, packImg(p, 'loot-pack'), n > 1 ? `x${n}` : ''))),
                ...extra.map((c) => h('span', { title: CARDS[c.id].name }, pix(`assets/art/${c.id}.png`, CARDS[c.id].name, 'loot-art'))),
                ...(r.rewards || []).filter((x) => x.coins).map((x) => h('span', null, icon('coin', 'Coins'), ` +${num(x.coins)}`)),
            ], { ms: 5000 }), 900);
        }
        if (r.set) {
            const rar = RARITY[r.set.rarity];
            setTimeout(() => w.bubble([spot[0], spot[1] - 34], [
                h('span', null, `All ${rar.name} River fish!`),
                ...Object.entries(r.set.packs || {}).map(([p, n]) => h('span', { title: packName(p) }, packImg(p, 'loot-pack'), n > 1 ? `x${n}` : '')),
                r.set.coins ? h('span', null, icon('coin', 'Coins'), ` +${num(r.set.coins)}`) : null,
            ].filter(Boolean), { ms: 6000 }), r.levelUp ? 6200 : 900);
        }
        if (r.part && store.save.river && Object.keys(T_.parts).every((k) => store.save.river.parts[k] > 0)) {
            setTimeout(() => ui.toast('All four rod parts! The mill can build the Leaping Salmon Rod.'), 1500);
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

    let stopHud = () => {};
    /** Fishing starts where the hero stands (a bank square). */
    function start() {
        if (!here || on) return;
        const p = world().hero;
        const b = bankAt(p.x, p.y);
        if (!b) return;
        hideFish();
        on = true;
        spot = [p.x, p.y];
        rig = rigAt(p.x, p.y, wayAt(b, p.facing));
        float = rig.float;
        world().face(rig.way);
        world().root(true);
        off.length = 0;
        // (the buttons under the hero; fishing down the water, above them: the float is below)
        hud.classList.toggle('is-above', rig.way === 'down');
        const unhud = world().pin(rig.way === 'down' ? [p.x, p.y - 26] : [p.x, p.y + 6], hud);
        rodEl.className = rodCls(rig.way);
        rodEl.src = rodArt(rodOf(store.save).id, rig.way);
        const unrod = world().pin(rodMid(), rodEl, { under: rig.under });
        // (the key is the player's: Space unless changed in the settings, js/ui/keys.js)
        const space = (e) => keyIs(e, 'fish');
        keys = (e) => {
            // Esc with no cast out (Auto's wait included): the rod is put away (not from the chat's line, nor
            // over a menu or a window: Esc closes those)
            if (on && e.key === 'Escape' && state === 'idle' && !e.repeat && !e.target.closest?.('input, textarea, select, [contenteditable="true"]')
                && !document.querySelector('.overlay') && ![...document.querySelectorAll('.placewrap')].some((w) => w.getClientRects().length)) {
                e.preventDefault(); e.stopPropagation(); stop(); return;
            }
            if (!on || !space(e)) return;
            // in the chat: while its line is empty the key is the rod's (a cast, the needle at a bite); once a
            // message is begun a space is a space, at a bite too (as at the Lake, js/ui/lakefish.js)
            const letter = e.key.length === 1 && e.key !== ' ';
            const chatLine = e.target.closest?.('.chat') && e.target.matches?.('input') && !letter ? e.target : null;
            if (e.target.closest?.('input, textarea, select') && !(chatLine && !chatLine.value.trim())) return;
            if (state === 'bite') { e.preventDefault(); e.stopPropagation(); tapNeedle(); return; }
            e.preventDefault();
            e.stopPropagation();
            if (state === 'hooked' && !e.repeat) swing();
            else if (state === 'idle' && !e.repeat && !castBtn.disabled) cast();
        };
        const keysUp = (e) => { if (on && space(e) && !e.target.closest?.('input, textarea, select')) e.preventDefault(); };
        document.addEventListener('keydown', keys, true);
        document.addEventListener('keyup', keysUp, true);
        stopHud = () => { unhud(); unrod(); document.removeEventListener('keydown', keys, true); document.removeEventListener('keyup', keysUp, true); };
        tick = setInterval(() => refresh(), 1000);
        refresh();
        onFish();
    }
    function stop() {
        if (!on) return;
        on = false;
        run++;
        clearInterval(tick);
        reset();
        stopHud();
        ui.autoFish.stop();
        world().root(false);
        float = null;
        onFish();
    }

    // the hero walked off (moved some other way): fishing stops; standing at the edge: the Fish button
    watch = setInterval(() => {
        if (!here) return;
        if (on) {
            const p = world().hero;
            if (Math.hypot(p.x - spot[0], p.y - spot[1]) > 4) stop();
        } else look();
    }, 300);

    // the fishing key, standing on the bank with the rod put away: fishing starts there (not while typing, nor
    // over a menu or a window)
    document.addEventListener('keydown', (e) => {
        if (!here || on || e.repeat || !keyIs(e, 'fish')) return;
        if (e.target?.closest?.('input, textarea, select, [contenteditable="true"]')) return;
        if (document.querySelector('.overlay, .battle-panel') || [...document.querySelectorAll('.placewrap')].some((w) => w.getClientRects().length)) return;
        const p = world().hero;
        if (!bankAt(p.x, p.y)) return;
        e.preventDefault();
        start();
    });

    // ---- the others fishing on the bank: the rod in their hands, its line and float (only for the eye; a
    // player's `rod` is told only while they fish)
    const theirs = new Map();                      // key -> { x, y, rod, off }
    function setOthers(list) {
        const seen = new Set();
        for (const p of here ? list : []) {
            if (!T.fishing.rods[p.rod] || !bankAt(p.x, p.y)) continue;
            seen.add(p.key);
            let o = theirs.get(p.key);
            const g = rigAt(p.x, p.y, o && o.x === p.x && o.y === p.y ? o.way : wayAt(bankAt(p.x, p.y), p.facing));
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
            if (!yes) { stop(); hideFish(); setOthers([]); }
        },
        start,
        stop,
        refresh,
        tell(r) {
            if (!on) return false;
            show(r, { auto: true });
            return true;
        },
        /** Where the fish run is now (for the eye: js/ui/riverlife.js). */
        run: () => runAt(now()),
        destroy() { clearInterval(watch); stop(); },
    };
}
