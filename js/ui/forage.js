// Foraging on screen (js/game/forage.js): trees, bushes and stones that sparkle on the maps, a tap to walk
// up to one and shake it, the thing shaking, and what fell out floating up.
//
// A sparkle is shared by every player, like the winter gifts (js/ui/gifts.js): where it stands is the same
// everywhere (shakeAt); the server only keeps how often each slot was shaken and when (`shakeLook`, for this
// map only). That is asked when the player comes onto a map and once a minute after, with the other shared
// checks (js/ui/looks.js); between, a sparkle shaken here (by this player, or seen shaken by another) is
// simply taken off until it is due back.
//
// Fireflies (T.night.life.fireflies) are kept the same way, and shown at night only (nightLife): walking into them
// (or a tap, to walk there) takes them, for a small find.
import { T } from '../data/tuning.js';
import { CARDS } from '../data/cards.js';
import { ALL_SLOTS, SHAKE_SCENES, shakeAt, shakeKey, shakeStanding } from '../game/forage.js';
import { h, icon, pix } from './dom.js';
import { cardEl } from './card.js';
import { now } from './platform.js';
import { walkAsk } from './walkask.js';
import { gotCard } from '../game/cards.js';
import { nightLife } from '../game/night.js';

const NOTHING = { tree: 'Only leaves fell.', bush: 'Only a few leaves fell.', rock: 'Nothing under it.', firefly: 'They flew off.' };

/**
 * @param {object} o
 * @param {object} o.ui      the page (store, toast)
 * @param {() => object} o.world   the world on screen now (js/ui/world.js)
 * @param {object} o.lobby   the live channel (js/ui/lobby.js)
 * @param {object} o.looks   the minute's shared check (js/ui/looks.js)
 */
export function createForage({ ui, world, lobby, looks }) {
    const store = ui.store;
    let scene = null;                    // the map the player is on, when things can be shaken there
    let recs = {};                       // 'scene.kind.slot' -> { gen, back }, as the server last said, and what was seen since
    let looked = false;
    let dueTimer = 0;
    let shaking = false;
    let respawnMs = T.forage.respawnMs;  // how long a shaken one takes to come back now, as the server last said (by who is online)

    /** What sparkles here now, on the map; and a wake-up for when the next one is due back. */
    function draw() {
        if (!scene || !looked) { world().setShakes?.([]); world().setFireflies?.([]); return; }
        const t = now();
        const dark = nightLife(t);
        const list = [];
        const flies = [];
        let next = Infinity;
        for (const { kind, slot } of ALL_SLOTS.filter((s) => s.scene === scene)) {
            const key = shakeKey(scene, kind, slot);
            const s = shakeStanding(scene, kind, slot, recs[key], t);
            if (s?.night && !dark) continue;                // (fireflies: at night only)
            if (!s) { next = Math.min(next, recs[key].back); continue; }
            (s.night ? flies : list).push({ key: `${kind}.${slot}.${s.gen}`, kind, x: s.at[0], y: s.at[1] });
        }
        world().setShakes?.(list, tap);
        world().setFireflies?.(flies, touched);
        clearTimeout(dueTimer);
        if (next < Infinity) dueTimer = setTimeout(draw, Math.min(next - t + 50, 2 ** 30));
    }

    /** What shakeLook said (of the map it was asked for: one gone from since is let be). */
    function take(res) {
        if (!scene || (res.scene && res.scene !== scene)) return;
        recs = { ...(res.shakes || {}) };
        if (res.respawnMs > 0) respawnMs = res.respawnMs;
        looked = true;
        draw();
    }
    const op = () => (scene ? { type: 'shakeLook', scene } : null);
    looks?.add({ op, take });

    /** Asks the server where things stand now (on coming onto a map; then once a minute with the others). */
    async function look() {
        if (!scene) return;
        try {
            const [r] = await store.look([op()]);
            if (r?.result) take(r.result);
        } catch { /* not reached: asked again in a while */ }
    }

    /** Takes a slot's sparkle off the map until it is due back (it was shaken at `gen`). */
    function gone(kind, slot, gen) {
        const key = shakeKey(scene, kind, slot);
        if ((recs[key]?.gen ?? 0) > gen) return;
        recs[key] = { gen: gen + 1, back: now() + respawnMs };
    }

    /** Fireflies walked into or tapped: false when they cannot be taken now (another is being taken; day). */
    function touched(key, walked) {
        if (shaking || !nightLife(now())) return false;
        tapFly(key, walked);
        return true;
    }
    /**
     * The player walked into fireflies (`walked`), or tapped them: walk there first. Taken at once when walked into
     * (the hero is there); the find floats up over them.
     */
    async function tapFly(key, walked) {
        const [kind, slot, gen] = key.split('.');
        const s = shakeAt(scene, kind, Number(slot), Number(gen));
        if (!s || shaking || !nightLife(now())) return;
        const here = scene;
        const ask = () => store.request([{ type: 'shake', scene: here, kind: s.kind, slot: s.slot, gen: s.gen }]).then(([r]) => r);
        shaking = true;
        try {
            const out = walked ? await ask().then((r) => ({ r }), () => ({ failed: true })) : await walkAsk(world(), (then) => world().goTo(s.at, then), ask);
            if (!out) return;
            if (out.failed) { ui.toast('The server could not be reached.'); return; }
            if (here !== scene) return;
            gone(s.kind, s.slot, s.gen);
            draw();
            landed(s, here, out.r);
        } finally {
            shaking = false;
        }
    }

    /** What a shake (or fireflies) gave, over the thing: the card, the line, or "nothing"; a treasure told. */
    function landed(s, here, r) {
        const over = [s.at[0], s.at[1] - 16];
        if (r.error) {
            world().bubble(over, [h('span', null, r.error)], { lost: true });
            look();
            return;
        }
        lobby.shake?.(`${here}.${s.kind}.${s.slot}.${s.gen}`);
        const got = (r.result.cards || []).map((c) => gotCard(store.save, c)).filter(Boolean);
        if (!got.length) { world().bubble(over, [h('span', null, NOTHING[s.kind])], { lost: true }); return; }
        // the card itself pops out of what was shaken (a tap closes it); or, as the player may choose in
        // the settings, a line with its picture and name
        const finds = store.save.settings?.finds;
        if (finds === 'chat') { if (r.result.tier !== 'treasure') ui.chatFound?.(got, [], 'shook out'); }      // (a treasure: told in the chat already, as news)
        else if (finds === 'line') world().bubble(over, got.map((c) => h('span', { title: CARDS[c.id].name }, pix(`assets/art/${c.id}.png`, CARDS[c.id].name, 'loot-art'), ` ${CARDS[c.id].name}`)));
        else world().bubble(over, got.map((c) => cardEl(c, { size: 'pop' })), { cls: 'loot-bubble--cards', tap: true });
        if (r.result.tier === 'treasure') {
            lobby.say('treasure');
            ui.foundTreasure?.(got[0]);
            ui.toast([icon('crown', ''), ` A treasure! ${CARDS[got[0].id].name} #${got[0].n}`]);
        }
    }

    /** The player tapped a sparkle: walk up to the thing and shake it (asked for on the way, a little before getting there: see walkask.js). */
    async function tap(key) {
        const [kind, slot, gen] = key.split('.');
        const s = shakeAt(scene, kind, Number(slot), Number(gen));
        if (!s || shaking) return;
        const here = scene;
        shaking = true;
        try {
            const out = await walkAsk(world(), (then) => world().reach([s.at[0] - 4, s.at[1] - 6, s.at[0] + 4, s.at[1]], [s.stand[0], s.stand[1] - 1], then),
                () => store.request([{ type: 'shake', scene: here, kind: s.kind, slot: s.slot, gen: s.gen }]).then(([r]) => r),
                () => {
                    world().wiggle?.(s.kind, s.at[0], s.at[1]);
                    lobby.say?.('shake');                             // a leaf over this player's head, for the others
                });
            if (!out) return;
            if (out.failed) { ui.toast('The server could not be reached.'); return; }
            if (here !== scene) return;
            gone(s.kind, s.slot, s.gen);
            draw();
            landed(s, here, out.r);
        } finally {
            shaking = false;
        }
    }

    return {
        /** The player is on this map now (with things to shake or not). */
        setScene(id) {
            clearTimeout(dueTimer);
            recs = {};
            looked = false;
            scene = SHAKE_SCENES.includes(id) ? id : null;
            draw();
            look();
        },
        /** Another player here shook a sparkle: it is gone here too. */
        onShake(key, g) {
            const [where, kind, slot, gen] = g.split('.');
            if (where !== scene || !looked) return;
            gone(kind, Number(slot), Number(gen));
            draw();
        },
        look,
        /** Night fell or day broke: the fireflies come out, or go. */
        redraw: draw,
    };
}
