// The Forest on screen: the wild creatures standing in their spots, a tap to fight one, the fight
// played where it happens, and what it gave floating up. Other players' fights are played too, for
// whoever passes by.
//
// Which creature stands in a spot is the same everywhere (js/game/forest.js); the server only keeps how
// often each spot was fought and when (`forestLook`). That is asked when the player comes in and every
// little while after; between, a spot that was fought here (by this player, or seen being fought by
// another) is simply taken off until it is due back.
import { T } from '../data/tuning.js';
import { CARDS } from '../data/cards.js';
import { FOREST } from '../data/forest-scene.js';
import { OUTPOST } from '../data/outpost.js';
import { SPOTS, standing, wildAt, buddyOf } from '../game/forest.js';
import { playOut } from '../game/battle.js';
import { autoAction } from '../game/ai.js';
import { awayUids } from '../game/expeditions.js';
import { h, icon, pix, num } from './dom.js';
import { now } from './platform.js';

const LOOK_MS = 30 * 1000;              // how often the shared spots are asked again while the player is here
const ROOM = 3;                         // art pixels between a fighter and the creature it fights

/** How far apart the middles of two fighters stand: side by side, a little room between. */
const apart = (a, b) => Math.round(((OUTPOST.minis[a]?.[0] || 20) + (OUTPOST.minis[b]?.[0] || 20)) / 2) + ROOM;

/** Another player's creature, as they sent it: only what a fighter is made of, within sense. @returns a unit or null */
export function cleanUnit(u) {
    if (!u || typeof u !== 'object') return null;
    const def = CARDS[u.cardId];
    if (!def || def.kind !== 'creature') return null;
    const n = (v, hi) => (Number.isFinite(v) && v >= 0 && v <= hi ? Math.round(v) : null);
    const [dmg, maxHp, level] = [n(u.dmg, 1e6), n(u.maxHp, 1e7), n(u.level, 1e3)];
    if (dmg == null || !maxHp || level == null) return null;
    const passives = Array.isArray(u.passives) && u.passives.length <= 4 && JSON.stringify(u.passives).length <= 600 ? u.passives : [];
    return { cardId: def.id, name: def.name, element: def.element, level, dmg, maxHp, cost: def.ability.cost, ability: def.ability, passives };
}

/**
 * @param {object} o
 * @param {object} o.ui      the page (store, toast)
 * @param {() => object} o.world   the world on screen now (js/ui/world.js)
 * @param {object} o.lobby   the live channel (js/ui/lobby.js)
 */
export function createForest({ ui, world, lobby }) {
    const store = ui.store;
    let here = false;
    let recs = {};                       // spot -> { gen, back }, as the server last said, and what was seen since
    let looked = false;                  // the server has said where things stand since the player came in
    let lookTimer = 0;
    let dueTimer = 0;
    let fighting = false;                // this player's fight is on (one at a time)
    const shown = new Set();             // spots whose fight is being played right now

    const away = () => awayUids(store.save);
    const buddy = () => buddyOf(store.save, away());

    /** The wild creatures standing now, on the map; and a wake-up for when the next one is due back. */
    function draw() {
        if (!here) return;
        const t = now();
        const list = [];
        let next = Infinity;
        for (const { spot } of SPOTS) {
            if (shown.has(spot)) continue;
            const w = standing(spot, recs[spot], t);
            if (!w) { next = Math.min(next, recs[spot].back); continue; }
            const [x, y] = FOREST.spots[spot];
            list.push({ key: `${spot}.${w.gen}`, cardId: w.id, x, y, level: w.level });
        }
        world().setCreatures(looked ? list : [], tap);
        clearTimeout(dueTimer);
        if (next < Infinity) dueTimer = setTimeout(draw, Math.min(next - t + 50, 2 ** 30));
    }

    /** Asks the server where things stand. */
    async function look() {
        clearTimeout(lookTimer);
        if (!here) return;
        try {
            const [r] = await store.request([{ type: 'forestLook' }]);
            if (r?.result && here) {
                recs = {};
                for (const [spot, rec] of Object.entries(r.result.spots || {})) recs[spot] = rec;
                looked = true;
                draw();
            }
        } catch { /* not reached: asked again in a while */ }
        if (here) lookTimer = setTimeout(look, LOOK_MS);
    }

    /** Takes a spot's creature off the map until it is due back (it was fought at `gen`). */
    function gone(spot, gen) {
        if ((recs[spot]?.gen ?? 0) > gen) return;
        recs[spot] = { gen: gen + 1, back: now() + T.forest.respawnMs };
    }

    /** Plays a fight at a spot: `side` is where the fighter of side 0 stands, -1 left of the creature, 1 right. */
    async function play(spot, seed, sides, side) {
        const [x, y] = FOREST.spots[spot];
        const units = [
            { id: 0, side: 0, cardId: sides[0][0].cardId, maxHp: sides[0][0].maxHp, x: x + side * apart(sides[0][0].cardId, sides[1][0].cardId), y: y + 1, turned: side > 0 },
            { id: 3, side: 1, cardId: sides[1][0].cardId, maxHp: sides[1][0].maxHp, x, y, turned: side < 0 },
        ];
        const { events } = playOut({ seed, sides, policies: [autoAction, autoAction] });
        shown.add(spot);
        draw();
        try {
            return await world().playFight({ units, events, escape: true });
        } finally {
            shown.delete(spot);
            draw();
        }
    }

    /** What a won fight gave, in pictures: coins, XP, a pack, Junk. */
    function loot(r, wild) {
        if (!r.won) return [h('span', null, `${CARDS[wild.id].name} escaped!`)];
        return [
            h('span', null, icon('coin', 'Coins'), `+${num(r.coins)}`),
            r.player?.xp ? h('span', null, icon('pxp', 'XP'), `+${num(r.player.xp)}`) : null,
            r.pack ? h('span', null, icon('pack', T.packs[r.pack].name), T.packs[r.pack].name) : null,
            ...(r.cards || []).map((c) => store.save.cards[c.uid]).filter(Boolean).map((c) => h('span', null, pix(`assets/art/${c.id}.png`, '', 'loot-art'), CARDS[c.id].name)),
        ].filter(Boolean);
    }

    /** The player tapped a wild creature: walk up to it, and fight it. */
    function tap(key) {
        if (fighting) return;
        const [spot, gen] = key.split('.').map(Number);
        if (!buddy()) { ui.toast('Bring a creature: pick one at the Camp.'); return; }
        const wild = wildAt(spot, gen);
        // the player stands behind their creature, which stands beside the wild one
        world().approach(FOREST.spots[spot], () => fight(spot, gen, wild), apart(store.save.cards[buddy().c].id, wild.id) + 14);
    }

    async function fight(spot, gen, wild) {
        if (fighting || !here) return;
        fighting = true;
        try {
            let r;
            try {
                [r] = await store.request([{ type: 'forestFight', spot, gen }]);
            } catch {
                ui.toast('The server could not be reached.');
                return;
            }
            if (r.error) {
                ui.toast(r.error);
                look();
                return;
            }
            const out = r.result;
            gone(spot, gen);
            lobby.fight({ s: spot, g: gen, d: out.seed, u: out.sides[0][0] });
            const [x, y] = FOREST.spots[spot];
            const side = world().hero.x <= x ? -1 : 1;
            world().holdBuddy(true);
            try {
                await play(spot, out.seed, out.sides, side);
            } finally {
                world().holdBuddy(false);
            }
            world().bubble([x, y - 22], loot(out, wild), { lost: !out.won });
        } finally {
            fighting = false;
        }
    }

    return {
        /** The player came into the Forest (or left it, with false). */
        setHere(on) {
            here = !!on;
            clearTimeout(lookTimer);
            clearTimeout(dueTimer);
            if (!here) { looked = false; recs = {}; shown.clear(); return; }
            look();
        },
        /** The creature the player brings changed (or the save did): the one behind the hero follows it. */
        update() {
            if (!here) { world().setBuddy(null); return; }
            const b = buddy();
            world().setBuddy(b ? store.save.cards[b.c].id : null);
        },
        /** The design of the creature walking with this player, for the others to see (null outside the Forest). */
        get pet() { if (!here) return null; const b = buddy(); return b ? store.save.cards[b.c].id : null; },
        /** Another player here fights a wild creature: play it by them, for the show. */
        async onFight(key, f) {
            if (!here || !looked) return;
            const spot = f.s;
            const gen = f.g;
            if (!Number.isInteger(spot) || !SPOTS[spot] || !Number.isInteger(gen) || gen < 0 || gen > 1e7 || !Number.isInteger(f.d) || shown.has(spot)) return;
            const unit = cleanUnit(f.u);
            const wild = wildAt(spot, gen);
            if (!unit || !wild) return;
            gone(spot, gen);
            const at = world().playerAt(key);
            const side = at && at[0] > FOREST.spots[spot][0] ? 1 : -1;
            world().holdBuddy(true, key);
            try {
                await play(spot, f.d, [[unit], [wild.unit]], side);
            } catch { /* a fight that cannot be played is not shown */ } finally {
                world().holdBuddy(false, key);
            }
        },
        /** The fight this player has on, for the walk-through: whether one is being fought. */
        get fighting() { return fighting; },
    };
}
