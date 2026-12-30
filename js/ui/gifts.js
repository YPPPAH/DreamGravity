// The event's gifts on screen (js/game/event.js): the boxes lying about the outpost, the Plaza and the
// Forest, a tap to walk up and take one, and what it gave floating up.
//
// A gift is shared by every player, like the Forest's wild creatures: which box lies in a slot, and where,
// is the same everywhere (giftAt); the server only keeps how often each slot was taken and when
// (`giftLook`). That is asked when the player comes into a place and every little while after; between,
// a gift taken here (by this player, or seen taken by another) is simply taken off until it is due back.
//
// A player who holds the Gift Compass (a relic of the Event Shop, T.items.compass) has a gold arrow on the
// ground round their feet, pointing to the nearest gift lying here; it goes when there is none, or when
// they stand at it, or when they turned it off (the Items tab; kept on this device).
// The arrow is pixel art (assets/icon/compass-arrow[-d].png, tools/art/icons.py): straight or slanting,
// turned by quarter turns only, so it points eight ways and its pixels stay square.
import { eventAt, giftStanding, giftAt, slotsOf, GIFT_SCENES } from '../game/event.js';
import { h, icon, num } from './dom.js';
import { now } from './platform.js';
import { walkAsk } from './walkask.js';

const NEEDLE_R = [16, 8];               // the compass arrow's way round the hero's feet (wide, and flatter, being on the ground)
const NEEDLE_NEAR = 12;                 // nearer the gift than this, the arrow goes
const COMPASS_KEY = 'dreamgravity.compass';

/** Whether the Gift Compass's arrow is shown (on unless the player turned it off on this device). */
export function compassOn() {
    try { return localStorage.getItem(COMPASS_KEY) !== 'off'; } catch { return true; }
}
export function setCompassOn(on) {
    try { localStorage.setItem(COMPASS_KEY, on ? 'on' : 'off'); } catch { /* (on again next time) */ }
}

/**
 * @param {object} o
 * @param {object} o.ui      the page (store, toast)
 * @param {() => object} o.world   the world on screen now (js/ui/world.js)
 * @param {object} o.lobby   the live channel (js/ui/lobby.js)
 * @param {object} o.looks   the minute's shared check (js/ui/looks.js): the slots are asked again with it
 */
export function createGifts({ ui, world, lobby, looks }) {
    const store = ui.store;
    let scene = null;                    // the place the player is in, when it has gifts in the event that is on
    let recs = {};                       // slot -> { gen, back }, as the server last said, and what was seen since
    let looked = false;
    let dueTimer = 0;
    let taking = false;
    let lying = [];                      // the gifts on the map now, [{ x, y }]: what the compass points to
    let needle = null;
    let steerRaf = 0, steerWait = 0;

    /** The gifts lying here now, on the map; and a wake-up for when the next one is due back. */
    function draw() {
        if (!scene) { world().setGifts([]); return; }
        const t = now();
        const ev = eventAt(t);
        const list = [];
        let next = Infinity;
        for (let slot = 0; slot < slotsOf(ev, scene); slot++) {
            const g = giftStanding(ev, scene, slot, recs[slot], t);
            if (!g) { next = Math.min(next, recs[slot].back); continue; }
            list.push({ key: `${slot}.${g.gen}`, x: g.at[0], y: g.at[1], look: g.look });
        }
        lying = looked ? list : [];
        world().setGifts(lying, tap);
        if (lying.length && !steerRaf) restartSteer();
        clearTimeout(dueTimer);
        if (next < Infinity) dueTimer = setTimeout(draw, Math.min(next - t + 50, 2 ** 30));
    }

    /**
     * The compass arrow, each frame: round the hero, to the nearest gift (when the player holds the compass).
     * With no compass, the arrow turned off or no gift lying here, it looks again once a second instead of
     * each frame: a page that asks for every frame keeps the graphics card awake for nothing.
     */
    function restartSteer() {
        cancelAnimationFrame(steerRaf);
        clearTimeout(steerWait);
        steer();
    }
    function steer() {
        steerRaf = 0;
        if (!scene) return;
        if (!(lying.length && store.save?.items?.compass > 0 && compassOn())) {
            if (needle) needle.style.display = 'none';
            steerWait = setTimeout(steer, 1000);
            return;
        }
        steerRaf = requestAnimationFrame(steer);
        const w = world();
        const me = w.hero;
        let best = null, far = Infinity;
        for (const g of lying) {
            const d = Math.hypot(g.x - me.x, g.y - me.y);
            if (d < far) { far = d; best = g; }
        }
        if (!best || far < NEEDLE_NEAR) { if (needle) needle.style.display = 'none'; return; }
        if (!needle?.isConnected) {
            needle = h('span', { class: 'gift-needle', 'aria-hidden': 'true' }, h('img', { class: 'gift-needle-arrow', alt: '', draggable: 'false' }));
            w.pin([me.x, me.y], needle);
        }
        needle.style.display = '';
        // one of eight ways (k: eighths of a turn from the right, clockwise, the screen's y going down)
        const k = ((Math.round(Math.atan2(best.y - me.y, best.x - me.x) / (Math.PI / 4)) % 8) + 8) % 8;
        const a = k * Math.PI / 4;
        needle.style.setProperty('--x', Math.round(me.x + Math.cos(a) * NEEDLE_R[0]));
        needle.style.setProperty('--y', Math.round(me.y + 1 + Math.sin(a) * NEEDLE_R[1]));
        needle.dataset.way = k;
        const img = needle.firstChild;
        const src = `assets/icon/compass-arrow${k % 2 ? '-d' : ''}.png`;
        if (img.getAttribute('src') !== src) img.src = src;
        // (the slanting picture points up and right, k = 7: a quarter turn more for each two eighths on)
        img.style.transform = `rotate(${k % 2 ? ((k + 1) % 8) * 45 : k * 45}deg)`;
    }

    /** What giftLook said. */
    function take(res) {
        if (!scene) return;
        recs = { ...(res.gifts?.[scene] || {}) };
        looked = true;
        draw();
    }
    looks?.add({ op: () => (scene ? { type: 'giftLook' } : null), take });

    /** Asks the server where things stand now (on coming into a place; then once a minute with the others). */
    async function look() {
        if (!scene) return;
        try {
            const [r] = await store.look([{ type: 'giftLook' }]);
            if (r?.result) take(r.result);
        } catch { /* not reached: asked again in a while */ }
    }

    /** Takes a slot's gift off the map until it is due back (it was taken at `gen`). */
    function gone(slot, gen) {
        const ev = eventAt(now());
        if (!ev || (recs[slot]?.gen ?? 0) > gen) return;       // (the event over meanwhile: no gifts are drawn anyway)
        recs[slot] = { gen: gen + 1, back: now() + ev.gifts.respawnMs };
    }

    /** The player tapped a gift: walk up to it and take it (asked for on the way, a little before getting there: see walkask.js). */
    async function tap(key) {
        const [slot, gen] = key.split('.').map(Number);
        const ev = eventAt(now());
        const g = ev && giftAt(ev, scene, slot, gen);
        if (!g || taking) return;
        const here = scene;
        const at = g.at;
        taking = true;
        try {
            const out = await walkAsk(world(), (then) => world().goTo(at, then), () => store.request([{ type: 'pickGift', scene: here, slot, gen }]).then(([r]) => r));
            if (!out) return;
            if (out.failed) { ui.toast('The server could not be reached.'); return; }
            if (here !== scene) return;
            const r = out.r;
            // (why not, first: it is said whatever comes after)
            if (r.error) world().bubble([at[0], at[1] - 14], [h('span', null, r.error)], { lost: true });
            gone(slot, gen);
            draw();
            if (r.error) { look(); return; }
            lobby.gift(`${here}.${slot}.${gen}`);
            // (what it gave shows under the top bar's money: js/ui/purse.js)
        } finally {
            taking = false;
        }
    }

    return {
        /** The gifts lying on the map now, [{ x, y }] (the townsfolk keep off them: js/ui/folk.js). */
        lying: () => lying,
        /** The player is in this place now (with gifts or not). */
        setScene(id) {
            clearTimeout(dueTimer);
            recs = {};
            looked = false;
            lying = [];
            cancelAnimationFrame(steerRaf);
            clearTimeout(steerWait);
            steerRaf = steerWait = 0;
            needle?.remove();
            needle = null;
            scene = eventAt(now()) && GIFT_SCENES.includes(id) ? id : null;
            draw();
            if (scene && !steerRaf) restartSteer();
            look();
        },
        /** Another player here took a gift: it is gone here too. */
        onGift(key, g) {
            const [where, slot, gen] = g.split('.');
            if (where !== scene || !looked) return;
            gone(Number(slot), Number(gen));
            draw();
        },
        look,
    };
}
