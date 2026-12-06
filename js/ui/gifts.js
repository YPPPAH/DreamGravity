// The event's gifts on screen (js/game/event.js): the boxes lying about the outpost, the Plaza and the
// Forest, a tap to walk up and take one, and what it gave floating up.
//
// A gift is shared by every player, like the Forest's wild creatures: which box lies in a slot, and where,
// is the same everywhere (giftAt); the server only keeps how often each slot was taken and when
// (`giftLook`). That is asked when the player comes into a place and every little while after; between,
// a gift taken here (by this player, or seen taken by another) is simply taken off until it is due back.
import { eventAt, giftStanding, giftAt, slotsOf, GIFT_SCENES } from '../game/event.js';
import { h, icon, num } from './dom.js';
import { now } from './platform.js';

const LOOK_MS = 30 * 1000;              // how often the shared slots are asked again while the player is in a place with gifts

/**
 * @param {object} o
 * @param {object} o.ui      the page (store, toast)
 * @param {() => object} o.world   the world on screen now (js/ui/world.js)
 * @param {object} o.lobby   the live channel (js/ui/lobby.js)
 */
export function createGifts({ ui, world, lobby }) {
    const store = ui.store;
    let scene = null;                    // the place the player is in, when it has gifts in the event that is on
    let recs = {};                       // slot -> { gen, back }, as the server last said, and what was seen since
    let looked = false;
    let lookTimer = 0;
    let dueTimer = 0;
    let taking = false;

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
        world().setGifts(looked ? list : [], tap);
        clearTimeout(dueTimer);
        if (next < Infinity) dueTimer = setTimeout(draw, Math.min(next - t + 50, 2 ** 30));
    }

    /** Asks the server where things stand. */
    async function look() {
        clearTimeout(lookTimer);
        if (!scene) return;
        try {
            const [r] = await store.request([{ type: 'giftLook' }]);
            if (r?.result && scene) {
                recs = { ...(r.result.gifts?.[scene] || {}) };
                looked = true;
                draw();
            }
        } catch { /* not reached: asked again in a while */ }
        if (scene) lookTimer = setTimeout(look, LOOK_MS);
    }

    /** Takes a slot's gift off the map until it is due back (it was taken at `gen`). */
    function gone(slot, gen) {
        if ((recs[slot]?.gen ?? 0) > gen) return;
        recs[slot] = { gen: gen + 1, back: now() + eventAt(now()).gifts.respawnMs };
    }

    /** The player tapped a gift: walk up to it and take it. */
    function tap(key) {
        const [slot, gen] = key.split('.').map(Number);
        const ev = eventAt(now());
        const g = ev && giftAt(ev, scene, slot, gen);
        if (!g) return;
        const here = scene;
        world().goTo(g.at, () => take(here, slot, gen, g.at));
    }

    async function take(here, slot, gen, at) {
        if (taking || here !== scene) return;
        taking = true;
        try {
            let r;
            try {
                [r] = await store.request([{ type: 'pickGift', scene: here, slot, gen }]);
            } catch {
                ui.toast('The server could not be reached.');
                return;
            }
            gone(slot, gen);
            draw();
            if (r.error) {
                world().bubble([at[0], at[1] - 14], [h('span', null, r.error)], { lost: true });
                look();
                return;
            }
            lobby.gift(`${here}.${slot}.${gen}`);
            world().bubble([at[0], at[1] - 14], [h('span', null, icon('flake', eventAt(now())?.currency || ''), `+${num(r.result.flakes)}`)]);
        } finally {
            taking = false;
        }
    }

    return {
        /** The player is in this place now (with gifts or not). */
        setScene(id) {
            clearTimeout(lookTimer);
            clearTimeout(dueTimer);
            recs = {};
            looked = false;
            scene = eventAt(now()) && GIFT_SCENES.includes(id) ? id : null;
            draw();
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
