// The River's own things on the map (the rules are in js/game/river.js and js/game/fishing.js):
// - the fish run: salmon leaping at the spot where it is now (runAt), which moves every ten minutes.
// - a bottle drifting down the middle when one is due: a tap walks to the bank and takes it, and the letter
//   inside says what came with it (a map piece, a pack, bait or coins).
// - the fisher otters: the player's own otter at work and every other player's (`otterLook`, asked now and
//   then), each fishing at a bank spot of its own, with its owner's name over it.
// - the dig spot the Treasure Map marks, while the player holds a map: a tap walks there and digs.
import { T, RARITY } from '../data/tuning.js';
import { CARDS } from '../data/cards.js';
import { RIVER_SPOTS } from '../data/river-spots.js';
import { runAt } from '../game/fishing.js';
import { bottleNext, digSpotOf, workingOtter, basketOf, damNext } from '../game/river.js';
import { makeGrid, findPath, nearestOpen } from './path.js';
import { timeLeft } from './screens/expeditions.js';
import { SCENES } from './scenes.js';
import { h, pix, icon, num, button } from './dom.js';
import { tr } from '../lang/index.js';
import { packImg, packName } from './screens/packs.js';
import { cardEl, gearEl } from './card.js';
import { now } from './platform.js';
import { every, TICK_MS } from './clock.js';
import { gotCard } from '../game/cards.js';

const RIVER = SCENES.river;
const BANK = RIVER?.bank || [];
const MID = RIVER?.flow?.lanes?.[2] || [];
const GRID = RIVER ? makeGrid(RIVER) : null;
// the trees otters sleep under: the foot of each trunk
const TREES = (RIVER?.props || []).filter((p) => /^(tree|fir)/.test(p.sprite)).map((p) => [p.at[0] + p.size[0] / 2, p.base]);
// whether something standing in front of (x, y) would hide an otter lying there (its picture over the spot)
const covered = (x, y) => (RIVER?.props || []).some((p) => p.base > y && x + 9 > p.at[0] && x - 9 < p.at[0] + p.size[0] && y - 10 < p.base && y > p.at[1]);
const STEP_MS = TICK_MS;
const SPEED = 14;                                   // an otter's walk, art pixels a second
const rand = ([lo, hi]) => lo + Math.random() * (hi - lo);
// the beavers' calm pool by their dam (middle, radii) and where on the bank they go in and come out
const POOL = RIVER?.flow?.pool;
const DAM_SPOT = RIVER?.places?.dam?.spot;
// the otters' house door: your otter walks out of it put to work, and back into it stopped
const HOUSE = RIVER?.places?.otters?.spot;
const BEAVER_SWIM = 9, BEAVER_WALK = 8;            // art pixels a second
const RANK = Object.keys(RARITY);
const art = (name) => `assets/river/${name}.png`;

/** A picture that is a strip of frames, each w x h, run at `ms` a frame. */
function strip(name, frames, [w, h_], ms, cls = '') {
    const img = pix(art(name), '');
    img.style.width = `${frames * 100}%`;
    img.style.animation = `strip-run ${frames * ms}ms steps(${frames}) infinite`;
    return h('span', { class: `strip rv-strip ${cls}`.trim(), style: { '--w': w, '--h': h_ } }, img);
}
/** A bank spot for an otter, the same for the same owner every time. */
function otterSpot(key) {
    let n = 7;
    for (const c of String(key)) n = (n * 31 + c.charCodeAt(0)) >>> 0;
    return BANK.length ? BANK[n % BANK.length] : [0, 0];
}
// a tap this near the bottle (scene px, either way) takes it: it is small, it drifts, and things on the bank may stand over it
const BOTTLE_REACH = [16, 14];
const midX = (y) => { let b = MID[0]; for (const p of MID) if (Math.abs(p[1] - y) < Math.abs(b[1] - y)) b = p; return b ? b[0] : 0; };

export function createRiverThings({ ui, store, world, looks }) {
    let here = false;
    let offs = [];                  // what is pinned now: taken away when the scene changes
    let leap = null, leapAt = null;
    let bottle = null, bottleRaf = 0;
    let dig = null, digAt = -1;
    let digRaf = 0, digNeedle = null;      // the arrow by the hero's feet pointing to the X
    let otters = new Map();         // owner|skin -> the otter as it moves about (see otterActor)
    let otterTick = null;           // (the otters and the beavers move on the shared beat, js/ui/clock.js)
    let others = [];                // the server's list: [{ name, rarity, skin, since, fullAt, me }]
    let settled = false;            // the otters drawn once since you came: one that turns up after is put to work now
    let gone = 0;

    const clear = () => {
        for (const f of offs) f();
        offs = [];
        leap = null; leapAt = null;
        if (bottle) { bottle.off(); bottle = null; }
        world()?.tapFirst?.('bottle', null);
        cancelAnimationFrame(bottleRaf);
        if (dig) { dig(); dig = null; digAt = -1; }
        cancelAnimationFrame(digRaf); digRaf = 0; digNeedle = null;
        for (const o of otters.values()) o.off();
        otters.clear();
        settled = false;
        otterTick?.(); otterTick = null;
        for (const b of beavers) b.off();
        beavers = [];
        beaverTick?.(); beaverTick = null;
    };

    // ---- the fish run
    function drawRun() {
        const r = runAt(now());
        const key = `${r.at[0]},${r.at[1]}`;
        if (leapAt === key) return;
        if (leap) leap();
        leapAt = key;
        const el = h('span', { class: 'rv-run', title: 'A fishing spot: cast here' },
            strip('leap', 6, [16, 16], 140, 'rv-leap'),
            strip('leap', 6, [16, 16], 170, 'rv-leap rv-leap--2'));
        leap = world().pin(r.at, el, { under: 1 });
    }

    // ---- the bottle
    const nearBottle = (x, y) => {
        if (!bottle) return false;
        if (Math.abs(x - midX(bottle.y)) > BOTTLE_REACH[0] || Math.abs(y - bottle.y) > BOTTLE_REACH[1]) return false;
        takeBottle();
        return true;
    };
    function drawBottle() {
        const due = bottleNext(store.save) <= now();
        if (!due) { if (bottle) { bottle.off(); bottle = null; cancelAnimationFrame(bottleRaf); } return; }
        if (bottle) return;
        world().tapFirst?.('bottle', nearBottle, { first: true });
        const el = h('button', { type: 'button', class: 'rv-bottle', title: 'A message in a bottle!', onClick: (e) => { e.stopPropagation(); takeBottle(); } },
            strip('bottle', 4, [10, 8], 260));
        const b = { el, y: 40, off: world().pin([midX(40), 40], el, { under: 1 }) };
        bottle = b;
        let last = performance.now();
        const go = (t) => {
            if (bottle !== b) return;
            const dt = Math.min(100, t - last);
            last = t;
            b.y += dt * .006;                                  // slow: it takes a couple of minutes down the river
            if (b.y > RIVER.size[1] - 30) b.y = 40;
            el.style.setProperty('--x', Math.round(midX(b.y)));
            el.style.setProperty('--y', Math.round(b.y));
            bottleRaf = requestAnimationFrame(go);
        };
        bottleRaf = requestAnimationFrame(go);
    }
    let taking = false;
    function takeBottle() {
        if (!bottle || taking) return;
        const take = async () => {
            taking = true;
            try {
                const r = await ui.ask({ type: 'riverBottle' });
                if (!r) return;
                if (bottle) { bottle.off(); bottle = null; cancelAnimationFrame(bottleRaf); }
                world().tapFirst?.('bottle', null);
                letter(r);
            } finally { taking = false; }
        };
        // (the rod in hand, the hero stands at the water and cannot walk off: the rod's line reaches it from there)
        if (world().rooted) { take(); return; }
        const at = [midX(bottle.y), bottle.y];
        world().goTo(at, take, at);
    }
    function letter(r) {
        // what was in it, as the fisher's hut shows its rewards: things as cards, coins as a big coin
        const P = T.fishing.river.map.pieces;
        const got = [
            r.piece ? h('div', { class: 'river-gift river-gift--card' }, gearEl({ id: r.map ? 'treasure_map' : 'map_piece', name: r.map ? 'Treasure Map' : 'Map piece', rarity: r.map ? 'rare' : 'uncommon',
                lines: r.map ? ['Four pieces: a map!', 'Follow the red arrow'] : ['From River bottles', `${r.pieces}/${P} for a map`] })) : null,
            r.pack ? h('div', { class: 'river-gift', title: packName(r.pack) }, packImg(r.pack, 'river-gift-pack'), h('b', { class: 'river-gift-name' }, packName(r.pack))) : null,
            r.bait ? h('div', { class: 'river-gift river-gift--card' }, gearEl({ id: r.bait[0], name: T.fishing.bait[r.bait[0]].name, rarity: T.fishing.bait[r.bait[0]].rarity,
                lines: ['Bait', `Rare fish x${T.fishing.bait[r.bait[0]].rare}`], count: `x${r.bait[1]}` })) : null,
            r.coins ? h('div', { class: 'river-gift', title: 'Coins' }, icon('coin', 'Coins'), h('b', null, num(r.coins))) : null,
        ].filter(Boolean);
        const close = ui.modal(h('div', { class: 'rv-letter' },
            pix(art('bottle-open'), 'A bottle with a letter', 'rv-letter-bottle'),
            h('p', { class: 'rv-letter-text' }, r.note),
            h('div', { class: 'river-reward rv-letter-got' }, got),
            button('OK', () => close(), { cls: 'btn--go' })));
        drawDig();
    }

    // ---- the dig spot
    function drawDig() {
        const i = digSpotOf(store.save);
        if (i === digAt) return;
        if (dig) { dig(); dig = null; }
        digAt = i;
        if (i < 0) return;
        const at = RIVER_SPOTS.digs[i];
        const el = h('button', { type: 'button', class: 'rv-dig', title: 'The Treasure Map marks this spot: dig!', onClick: (e) => {
            e.stopPropagation();
            world().goTo([at[0], at[1] + 6], async () => {
                const r = await ui.ask({ type: 'riverDig', spot: i });
                if (!r) return;
                const s = store.save;
                const dugEl = pix(art('dig-dug'), '', 'rv-dug');
                const unDug = world().pin(at, dugEl, { under: at[1] });
                setTimeout(unDug, 8000);
                const c = r.cards?.[0] && gotCard(s, r.cards[0]);
                world().bubble([at[0], at[1] - 18], [
                    h('span', null, 'A Buried Chest!'),
                    h('span', null, icon('coin', 'Coins'), ` +${num(r.coins)}`),
                    ...Object.entries(r.packs || {}).map(([p, n]) => h('span', { title: packName(p) }, packImg(p, 'loot-pack'), n > 1 ? `x${n}` : '')),
                    c ? h('span', { title: CARDS[c.id].name }, pix(`assets/art/${c.id}.png`, CARDS[c.id].name, 'loot-art')) : null,
                ].filter(Boolean), { ms: 6000 });
                drawDig();
            }, at);
        } }, pix(art('dig-x'), '', 'rv-dig-img'));
        // the tutorial's red arrow bobbing over the X, and the compass's arrow (red) by the hero's feet pointing to it
        const offX = world().pin(at, el, { under: at[1] });
        const offArrow = world().pin([at[0], at[1] - 22], h('span', { class: 'guide-arrow', 'aria-hidden': 'true' }, h('i')));
        dig = () => { offX(); offArrow(); cancelAnimationFrame(digRaf); digRaf = 0; if (digNeedle) digNeedle.remove(); digNeedle = null; };
        const steer = () => {
            digRaf = requestAnimationFrame(steer);
            const w = world();
            const me = w.hero;
            const far = Math.hypot(at[0] - me.x, at[1] - me.y);
            if (!digNeedle?.isConnected) {
                digNeedle = h('span', { class: 'gift-needle dig-needle', 'aria-hidden': 'true' }, h('img', { class: 'gift-needle-arrow', alt: '', draggable: 'false' }));
                w.pin([me.x, me.y], digNeedle);
            }
            digNeedle.style.display = far < 40 ? 'none' : '';
            if (far < 40) return;
            // (as the Gift Compass draws it: js/ui/gifts.js) one of eight ways, round the hero's feet
            const k = ((Math.round(Math.atan2(at[1] - me.y, at[0] - me.x) / (Math.PI / 4)) % 8) + 8) % 8;
            const a = k * Math.PI / 4;
            digNeedle.style.setProperty('--x', Math.round(me.x + Math.cos(a) * 20));
            digNeedle.style.setProperty('--y', Math.round(me.y + 1 + Math.sin(a) * 10));
            const img = digNeedle.firstChild;
            const src = `assets/icon/compass-arrow${k % 2 ? '-d' : ''}.png`;
            if (img.getAttribute('src') !== src) img.src = src;
            img.style.transform = `rotate(${k % 2 ? ((k + 1) % 8) * 45 : k * 45}deg)`;
        };
        digRaf = requestAnimationFrame(steer);
    }

    // ---- the otters
    // ---- the fisher otters: each fishes on the bank, now and then walks off to another spot along it; a catch
    // of your own otter shows over its head; its basket full, it potters about a little, then goes to sleep
    // at the foot of the nearest tree (zzz) till the basket is emptied. (Only the look: where an otter
    // stands is each player's own.)
    function wantedOtters() {
        const s = store.save;
        const list = [];
        const mine = workingOtter(s);
        if (mine) {
            const b = basketOf(s, now());
            list.push({ key: 'me', name: 'Your', skin: mine.skin, full: b.full, fullAt: b.fullAt });
        }
        for (const o of others) if (!o.me) list.push({ key: `o:${o.name}`, name: o.name ? `${o.name}'s` : 'An', skin: o.skin, full: !!(o.fullAt && o.fullAt <= now()), fullAt: o.fullAt });
        return list;
    }
    function drawOtters() {
        const keep = new Set();
        for (const o of wantedOtters()) {
            const id = `${o.key}|${o.skin}`;
            keep.add(id);
            const a = otters.get(id);
            if (a) { a.full = o.full; continue; }
            otters.set(id, otterActor(o, o.key === 'me' && settled && here));
        }
        for (const [id, a] of [...otters]) {
            if (keep.has(id) || a.leaving) continue;
            otters.delete(id);
            if (a.key === 'me' && settled && here && HOUSE) { goHome(a); otters.set(`${id}|gone${++gone}`, a); }   // (stopped: home it walks)
            else a.off();
        }
        if (here) settled = true;
        if (otters.size && !otterTick) otterTick = every(otterStep);
        if (!otters.size && otterTick) { otterTick(); otterTick = null; }
    }
    /** Stopped: it walks back to the otters' house and goes in. */
    function goHome(a) {
        a.leaving = true;
        a.key = 'gone';
        a.full = false;
        a.said.hidden = true;
        a.way = findPath(GRID, a.at, HOUSE) || [HOUSE];
        a.then = 'gone';
        setLook(a, 'walk', Math.sign(a.way[0][0] - a.at[0]) || 1);
    }
    function otterActor(o, out = false) {
        const home = otterSpot(o.key);
        const longFull = o.full && o.fullAt && now() - o.fullAt > 30000;      // (asleep already when you come by)
        const bed = longFull ? bedOf(home) : null;
        const a = {
            key: o.key, skin: o.skin, full: o.full, at: bed ? [...bed.at] : [...home], way: [], then: 'fish', look: '',
            tree: bed?.tree ?? null, moveAt: now() + rand(T.fishing.river.otters.moveMs), made: o.key === 'me' ? basketOf(store.save, now()).n : 0,
        };
        a.pic = h('span', { class: 'rv-otter-pic' });
        a.said = h('span', { class: 'nametag-said rv-otter-said', hidden: true }, icon('fish', ''));
        a.el = h('span', { class: 'rv-otter' }, a.pic, h('span', { class: 'rv-otter-name' }, a.said, o.key === 'me' ? 'Your otter' : `${o.name} otter`));
        a.off = world().pin(a.at, a.el, { under: a.at[1] });
        a.el.title = tr(`${o.name} otter`);
        setLook(a, bed ? 'sleep' : 'fish');
        if (out && HOUSE) {                                              // just put to work: out of its house, down to the water
            const door = nearestOpen(GRID, HOUSE[0], HOUSE[1]) || HOUSE;
            a.at = [...door];
            place(a);
            a.way = findPath(GRID, a.at, home) || [home];
            a.then = 'fish';
            setLook(a, 'walk', Math.sign(a.way[0][0] - a.at[0]) || 1);
        } else if (o.full && !bed) goWander(a);
        return a;
    }
    /** The otter shown fishing, walking or asleep; `face`: 1 right, -1 left. */
    function setLook(a, look, face = null) {
        const flip = look === 'fish' ? midX(a.at[1]) < a.at[0] : look === 'sleep' ? (a.tree ? a.tree[0] > a.at[0] : false) : face < 0;   // (asleep: its back to the trunk)
        a.el.classList.toggle('is-flip', !!flip);
        a.el.classList.toggle('is-asleep', look === 'sleep');
        a.el.dataset.look = look;                                         // (where its feet are: css/world.css)
        if (look === a.look) return;
        a.look = look;
        a.pic.replaceChildren(
            look === 'fish' ? strip(`otter-fish-${a.skin}`, 4, [24, 16], 380)
                : look === 'walk' ? strip(`otter-walk-${a.skin}`, 4, [22, 14], 120)
                    : strip(`otter-sleep-${a.skin}`, 2, [18, 12], 1100),
            ...(look === 'sleep' ? [h('span', { class: 'rv-zzz', 'aria-hidden': 'true' }, [0, 1, 2].map((i) => pix(art('zee'), '', `rv-z rv-z${i}`)))] : []));   // (replaceChildren writes a null out as the word)
    }
    /** Where to sleep: at the foot of the tree nearest `from` on its own side of the water (or where it is). */
    function bedOf(from) {
        const side = Math.sign(from[0] - midX(from[1]));
        let best = null;
        for (const t of TREES) {
            if (Math.sign(t[0] - midX(t[1])) !== side) continue;
            // its back against the trunk, beside it (right of it if there is room, else left), not hidden behind it
            const spot = [[t[0] + 11, t[1] + 1], [t[0] - 11, t[1] + 1]].find(([x, y]) => GRID.openAt(x, y) && GRID.openAt(x + 8, y) && GRID.openAt(x - 8, y) && !covered(x, y));
            if (!spot) continue;
            const d = Math.hypot(t[0] - from[0], t[1] - from[1]);
            if (d < 160 && (!best || d < best.d)) best = { d, at: [...spot], tree: t };
        }
        return best || { at: [...from], tree: null };
    }
    function walkTo(a, to, then) {
        const way = findPath(GRID, a.at, to);
        a.way = way && way.length < 120 ? way : [to];
        a.then = then;
        setLook(a, 'walk', Math.sign(a.way[0][0] - a.at[0]) || 1);
    }
    function goWander(a) {
        // two little turns near where it is, then off to its tree
        const near = () => nearestOpen(GRID, a.at[0] + (Math.random() - .5) * 36, a.at[1] + (Math.random() - .5) * 24) || a.at;
        const bed = bedOf(a.at);
        const p1 = near(), p2 = near();
        a.tree = bed.tree;
        a.way = [...(findPath(GRID, a.at, p1) || [p1]), ...(findPath(GRID, p1, p2) || [p2]), ...(findPath(GRID, p2, bed.at) || [bed.at])];
        a.then = 'sleep';
        setLook(a, 'walk', Math.sign(a.way[0][0] - a.at[0]) || 1);
    }
    /** Another bank spot along its own side, a little way off. */
    function nextSpot(a) {
        const side = Math.sign(a.at[0] - midX(a.at[1]));
        const near = BANK.filter((b) => Math.sign(b[0] - midX(b[1])) === side && Math.hypot(b[0] - a.at[0], b[1] - a.at[1]) > 30
            && Math.hypot(b[0] - a.at[0], b[1] - a.at[1]) < 130);
        return near.length ? near[Math.floor(Math.random() * near.length)] : null;
    }
    function place(a) {
        a.el.style.setProperty('--x', Math.round(a.at[0]));
        a.el.style.setProperty('--y', Math.round(a.at[1]));
        a.el.style.zIndex = String(Math.round(a.at[1]) - 1);
    }
    function otterStep() {
        if (!here) return;
        if (!otters.size) { otterTick?.(); otterTick = null; return; }
        const t = now();
        for (const a of otters.values()) {
            if (a.key === 'me') {
                const b = basketOf(store.save, t);
                if (b.n > a.made) caught(a);
                a.made = b.n;
                a.full = b.full;
            }
            if (a.way.length) {
                const [tx, ty] = a.way[0];
                const d = Math.hypot(tx - a.at[0], ty - a.at[1]);
                const step = SPEED * STEP_MS / 1000;
                if (d <= step) { a.at = [tx, ty]; a.way.shift(); }
                else a.at = [a.at[0] + (tx - a.at[0]) * step / d, a.at[1] + (ty - a.at[1]) * step / d];
                place(a);
                if (a.way.length) setLook(a, 'walk', Math.sign(a.way[0][0] - a.at[0]) || 1);
                else if (a.then === 'gone') { a.off(); for (const [id, x] of otters) if (x === a) otters.delete(id); }   // (in at its door)
                else setLook(a, a.then);
                continue;
            }
            if (a.look === 'sleep' && !a.full) {                         // the basket emptied: back to the water
                const spot = BANK.length ? BANK.reduce((p, q) => (Math.hypot(q[0] - a.at[0], q[1] - a.at[1]) < Math.hypot(p[0] - a.at[0], p[1] - a.at[1]) ? q : p)) : a.at;
                a.moveAt = t + rand(T.fishing.river.otters.moveMs);
                walkTo(a, spot, 'fish');
            } else if (a.look === 'fish' && a.full) goWander(a);
            else if (a.look === 'fish' && t >= a.moveAt) {
                a.moveAt = t + rand(T.fishing.river.otters.moveMs);
                const spot = nextSpot(a);
                if (spot) walkTo(a, spot, 'fish');
            }
        }
    }
    /** Your otter caught something: the little speech bubble with a fish players show when they catch one. */
    function caught(a) {
        if (a.look !== 'fish') return;
        a.said.hidden = false;
        a.said.classList.remove('is-on');
        void a.said.offsetWidth;
        a.said.classList.add('is-on');
        clearTimeout(a.saidTimer);
        a.saidTimer = setTimeout(() => { a.said.hidden = true; }, 3200);
    }
    // every otter at work: asked on coming to the River, then once a minute with the other shared checks (js/ui/looks.js)
    const take = (res) => { if (here) { others = res.otters || []; drawOtters(); } };
    looks?.add({ op: () => (here ? { type: 'otterLook' } : null), take });
    async function look() {
        if (!here) return;
        try {
            const [r] = await store.look([{ type: 'otterLook' }]);
            if (r?.result) take(r.result);
        } catch { /* not reached: asked again in a while */ }
    }

    // ---- the beaver dam: a tap helps the beavers (no menu): what they share, or how long they are busy
    let damBusy = false;
    async function dam() {
        const p = SCENES.river.places.dam;
        const over = [p.label[0], p.label[1] - 6];
        const left = damNext(store.save) - now();
        if (left > 0) { world().bubble(over, [h('span', null, `The beavers are busy: ${timeLeft(left)}`)], { ms: 2500 }); return; }
        if (damBusy) return;
        damBusy = true;
        try {
            const r = await ui.ask({ type: 'damTap' });
            const c = r?.cards?.[0] && gotCard(store.save, r.cards[0]);
            if (c) world().bubble(over, [h('span', null, 'The beavers share:'), h('span', { title: CARDS[c.id].name }, pix(`assets/art/${c.id}.png`, CARDS[c.id].name, 'loot-art'), ` ${CARDS[c.id].name}`)], { ms: 4000 });
        } finally { damBusy = false; }
    }

    // ---- the otters' basket: a tap takes what is in it (no menu), or says there is nothing yet
    let basketBusy = false;
    async function basket() {
        const p = SCENES.river.places.basket;
        const over = [p.label[0], p.label[1] - 6];
        const s = store.save;
        if (!basketOf(s, now()).n) { world().bubble(over, [h('span', null, 'Nothing yet')], { ms: 3000 }); return; }
        if (basketBusy) return;
        basketBusy = true;
        try {
            const r = await ui.ask({ type: 'otterBasket' });
            if (!r) return;
            // every catch as its card (the rarest first), then the packs
            const got = (r.cards || []).map((c) => gotCard(store.save, c)).filter(Boolean)
                .sort((a, b) => RANK.indexOf(CARDS[b.id].rarity) - RANK.indexOf(CARDS[a.id].rarity) || CARDS[a.id].name.localeCompare(CARDS[b.id].name));
            const packs = Object.entries(r.packs || {});
            const close = ui.modal(h('div', { class: 'rv-basket' },
                h('h2', { class: 'head head--win' }, `The otters' basket: ${num(r.n)}`),
                h('div', { class: 'grid rv-basket-grid' },
                    got.map((c) => cardEl(c)),
                    packs.map(([pk, n]) => h('div', { class: 'river-gift', title: packName(pk) }, packImg(pk, 'river-gift-pack'), h('b', { class: 'river-gift-name' }, n > 1 ? `${packName(pk)} x${n}` : packName(pk))))),
                button('OK', () => close(), { cls: 'btn--go' })),
            { cls: 'sheet--wide' });
            drawBasket();
        } finally { basketBusy = false; }
    }

    // the basket by the otters' house: empty, some in it, full
    function drawBasket() {
        const b = basketOf(store.save, now());
        const p = SCENES.river.places.basket;
        if (p) world().setSprite('basket', `basket-${b.full ? 2 : b.n ? 1 : 0}${p.sprite.endsWith('-winter') ? '-winter' : ''}`);
    }

    function refresh() {
        if (!here) return;
        drawBasket();
        drawRun();
        drawBottle();
        drawDig();
        drawOtters();
        drawBeavers();
    }

    // ---- the beavers (only for the eye): one swimming round the calm pool; one pottering about on the bank by
    // the dam, now and then slipping into the pool for a swim and climbing out again
    let beavers = [], beaverTick = null;
    const calm = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
    // in the water: inside the pool (a little in from its edge)
    const inPool = ([x, y]) => ((x - POOL[0]) / POOL[2]) ** 2 + ((y - POOL[1]) / POOL[3]) ** 2 <= .9;
    const onPool = (t, k = 1) => [POOL[0] + POOL[2] * .62 * k * Math.cos(t), POOL[1] + POOL[3] * .5 * k * Math.sin(t)];
    function beaverEl(b, look, face) {
        if (b.look !== look) {
            b.look = look;
            b.pic.replaceChildren(look === 'swim' ? strip('beaver-swim', 4, [16, 10], 220) : strip('beaver-walk', 4, [16, 10], 160));
            b.el.classList.toggle('is-swim', look === 'swim');
        }
        if (face) b.el.classList.toggle('is-flip', face < 0);
    }
    function moveBeaver(b, [x, y]) {
        b.at = [x, y];
        b.el.style.setProperty('--x', Math.round(x));
        b.el.style.setProperty('--y', Math.round(y));
        b.el.style.zIndex = String(Math.round(y) - 1);
    }
    /** A ring spreading on the water where a beaver slips in or climbs out. */
    function splash(at) {
        const el = h('span', { class: 'rv-splash', 'aria-hidden': 'true' });
        const off = world().pin(at, el, { under: at[1] });
        setTimeout(off, 800);
    }
    function drawBeavers() {
        if (beavers.length || calm || !POOL || !DAM_SPOT || !GRID) return;
        // the bank where they go in: open ground nearest the pool's east end, by the dam
        const shore = nearestOpen(GRID, POOL[0] + POOL[2] + 6, POOL[1] + POOL[3] * .5) || DAM_SPOT;
        const mk = (mode) => {
            const b = { mode, t: Math.random() * 6.28, way: [], until: 0, look: '', shore };
            b.pic = h('span', { class: 'rv-beaver-pic' });
            b.el = h('span', { class: 'rv-beaver', 'aria-hidden': 'true' }, b.pic);
            b.at = mode === 'swim' ? onPool(b.t) : [...DAM_SPOT];
            b.off = world().pin(b.at, b.el, { under: b.at[1] });
            beaverEl(b, mode === 'swim' ? 'swim' : 'walk', 1);
            return b;
        };
        beavers = [mk('swim'), mk('land')];
        beaverTick = every(beaverStep);
    }
    function beaverStep() {
        if (!here) return;
        const dt = STEP_MS / 1000, t = now();
        for (const b of beavers) {
            if (b.mode === 'swim' || b.mode === 'loop') {
                // round the pool (the land one only for a while, then back to its shore)
                const before = b.at;
                b.t += BEAVER_SWIM * dt / (POOL[2] * .5);
                const at = onPool(b.t, b.mode === 'loop' ? .8 : 1);
                moveBeaver(b, at);
                beaverEl(b, 'swim', Math.sign(at[0] - before[0]) || 1);
                if (b.mode === 'loop' && t >= b.until) { b.mode = 'out'; b.way = [b.shore]; }
                continue;
            }
            if (b.way.length) {                                          // walking (or swimming in to / out from the bank)
                const [tx, ty] = b.way[0];
                const d = Math.hypot(tx - b.at[0], ty - b.at[1]);
                const wet = inPool(b.at);
                const step = (wet ? BEAVER_SWIM : BEAVER_WALK) * dt;
                const face = Math.sign(tx - b.at[0]);
                if (d <= step) { moveBeaver(b, [tx, ty]); b.way.shift(); } else moveBeaver(b, [b.at[0] + (tx - b.at[0]) * step / d, b.at[1] + (ty - b.at[1]) * step / d]);
                // (swimming where it is in the water, walking where it is not; a splash where it goes in or comes out)
                const look = inPool(b.at) ? 'swim' : 'walk';
                if (b.look && look !== b.look) splash(b.at);
                beaverEl(b, look, face);
                if (!b.way.length) {
                    if (b.mode === 'in') { b.mode = 'loop'; b.t = Math.atan2((b.at[1] - POOL[1]) / (POOL[3] * .4), (b.at[0] - POOL[0]) / (POOL[2] * .5)); b.until = t + rand([12000, 25000]); }
                    else if (b.mode === 'out') { b.mode = 'land'; b.until = t + rand([2000, 5000]); }
                    else b.until = t + rand([1500, 4000]);               // (a rest where it got to)
                }
                continue;
            }
            if (t < b.until) continue;
            // on land and rested: a little way about the dam, or (one time in three) into the pool
            if (Math.random() < .33) {
                b.way = [...(findPath(GRID, b.at, b.shore) || [b.shore]), onPool(.5, .8)];
                b.mode = 'in';
            } else {
                const to = nearestOpen(GRID, DAM_SPOT[0] + (Math.random() - .3) * 50, DAM_SPOT[1] + (Math.random() - .3) * 16) || DAM_SPOT;
                const way = findPath(GRID, b.at, to);
                b.way = way && way.length < 60 ? way : [to];
            }
        }
    }

    return {
        setHere(yes) {
            if (yes === here) return;
            here = yes;
            clear();
            if (here) { refresh(); look(); }
        },
        refresh,
        dam,
        basket,
        stop() { here = false; clear(); },
    };
}
