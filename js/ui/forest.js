// The Forest on screen: the wild creatures standing in their spots, a tap to fight one, the fight
// played where it happens, and what it gave floating up. Other players' fights are played too, for
// whoever passes by.
//
// Which creature stands in a spot is the same everywhere (js/game/forest.js); the server only keeps how
// often each spot was fought and when (`forestLook`). That is asked when the player comes in and every
// little while after; between, a spot that was fought here (by this player, or seen being fought by
// another) is simply taken off until it is due back.
//
// The boss stands on the old stones while it is out. A tap joins the fight against it (the server keeps
// who joined); the plate over it counts the party and the time to the start. When a fight starts,
// everybody in the Forest plays it, the same from the members' units; a member who won then takes what
// it gave (`forestClaim`).
import { T } from '../data/tuning.js';
import { CARDS } from '../data/cards.js';
import { FOREST } from '../data/forest-scene.js';
import { OUTPOST } from '../data/outpost.js';
import { SPOTS, standing, wildAt, buddyOf, bossFight } from '../game/forest.js';
import { playOut } from '../game/battle.js';
import { autoAction } from '../game/ai.js';
import { awayUids } from '../game/expeditions.js';
import { h, icon, pix, num, duration } from './dom.js';
import { now } from './platform.js';
import { SEASON } from './scenes.js';
import { walkAsk } from './walkask.js';
import { gotCard } from '../game/cards.js';

// In winter the boss is the Frost Elder: the same fight, drawn icy (css/world.css, .wild--frozen)
const FROZEN = SEASON === 'winter';
const BOSS_NAME = FROZEN ? 'Frost Elder' : 'Boss';

const LOOK_MS = 30 * 1000;              // how often the shared spots are asked again while the player is here
const PARTY_MS = 4 * 1000;              // ... and while this player waits with others for the boss fight to start
const LATE_MS = 90 * 1000;              // a boss fight that started longer ago than this is not played any more, only paid
// where the members of a boss fight stand, from the boss's place: left of it, one above the other
const PARTY_AT = [[-42, -10], [-48, 7], [-38, 24]];
const CLAIM_MS = 2500;                  // what a won boss fight gives is asked for this long before its end, so the chest drops as the boss falls
const CHEST_MS = 1200;                  // the boss's chest opens by itself after this long
const ROOM = 3;                         // art pixels between a fighter and the creature it fights

/**
 * The ring round a fight on the map: an oval holding the creature fought, where the player stands and any
 * other point given, with room to step about. @returns { at, r } for world.fence
 */
export function ringRound(...points) {
    const xs = points.map((p) => p[0]);
    const ys = points.map((p) => p[1]);
    const at = [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2];
    return { at, r: [Math.max(30, (Math.max(...xs) - Math.min(...xs)) / 2 + 18), Math.max(20, (Math.max(...ys) - Math.min(...ys)) / 2 + 14)] };
}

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
 * @param {(id: string) => void} [o.onBeaten]   the boss (by its id) was beaten: its notices can go
 */
export function createForest({ ui, world, lobby, onBeaten = () => {} }) {
    const store = ui.store;
    let here = false;
    let recs = {};                       // spot -> { gen, back }, as the server last said, and what was seen since
    let looked = false;                  // the server has said where things stand since the player came in
    let lookTimer = 0;
    let dueTimer = 0;
    let fighting = false;                // this player's fight is on (one at a time)
    const shown = new Set();             // spots whose fight is being played right now
    let boss = null;                     // the boss that is out, and how the fights against it stand (forestLook), or null
    let coming = null;                   // ... and when the next comes ({ start }, as the server said; each win here brings it closer)
    let bossBusy = false;                // a fight against it is being played
    let joining = false;
    const played = new Set();            // boss fights seen here: '<boss>.<attempt>'
    let tick = 0;                        // redraws the boss's plate every second while it counts down
    let startTimer = 0;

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
        const b = bossNow(t);
        if (b) list.push(b);
        world().setCreatures(looked ? list : [], tap);
        clearTimeout(dueTimer);
        if (next < Infinity) dueTimer = setTimeout(draw, Math.min(next - t + 50, 2 ** 30));
        // the plate over the boss counts down while a party gathers
        const counting = !!b && !!openFight()?.members.length;
        if (counting && !tick) tick = setInterval(draw, 1000);
        else if (!counting && tick) { clearInterval(tick); tick = 0; }
    }

    // ------------------------------------------------------------ the boss
    const party = T.forest.boss.party;
    const out = (t = now()) => !!boss && !boss.beaten && t >= boss.start && t < boss.end;
    /** The fight against the boss that players are gathering for, not started yet, or null. */
    const openFight = () => (boss?.attempts || []).find((a) => !a.started) || null;
    const clock = (ms) => { const s = Math.max(0, Math.ceil(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };

    /** The boss as a creature on the map, with what its plate says, or null. */
    function bossNow(t) {
        if (!out(t) || bossBusy) return null;
        const a = openFight();
        const n = a?.members.length || 0;
        const plate = !n ? `${BOSS_NAME} Lv ${T.forest.boss.level}` : a.startsAt ? `${n}/${party} · ${clock(a.startsAt - t)}` : `${n}/${party}`;
        return { key: `boss.${boss.id}`, cardId: boss.cardId, x: FOREST.den[0], y: FOREST.den[1], level: T.forest.boss.level, big: true, frozen: FROZEN, plate };
    }

    /** What the server said about the boss: plays a fight that has started, takes what a won one gave. */
    function seeBoss(b, soon) {
        boss = b;
        coming = soon;
        clearTimeout(startTimer);
        if (!boss) return;
        // (while its last fight is being played, it stands: told once that is over)
        if (boss.beaten && !bossBusy && !boss.attempts.some((a) => a.won && !played.has(`${boss.id}.${a.attempt}`) && now() - a.startsAt < LATE_MS)) onBeaten(boss.id);
        for (const a of boss.attempts) {
            const key = `${boss.id}.${a.attempt}`;
            if (!a.started || played.has(key)) continue;
            played.add(key);
            const mine = a.members.some((m) => m.me);
            if (now() - a.startsAt < LATE_MS) playBoss(a, mine);
            else if (mine && a.won && !store.save.forest.claimed.includes(key)) giveClaim(askClaim(boss.id, a));
        }
        // the moment the gathering party's fight starts, it is asked about again (and so played)
        const a = openFight();
        holdForStart(a);
        if (a?.startsAt) startTimer = setTimeout(look, Math.max(0, a.startsAt - now()) + 300);
        if (a?.members.some((m) => m.me) && !a.startsAt) startTimer = setTimeout(look, PARTY_MS);
    }

    // A member near the stones whose fight has not started keeps inside its ring until it does (alone too: the
    // fight's own ring takes over when it starts). Walk away, under the ring, lets them go: their creature
    // is still in the fight, and they are not held again for it.
    let waiting = null;                  // the attempt held for ('<boss>.<attempt>'), its ring's Walk away button
    const walked = new Set();
    function holdForStart(a) {
        const w = world();
        const [x, y] = FOREST.den;
        const key = a && boss ? `${boss.id}.${a.attempt}` : null;
        const due = here && !bossBusy && a && !a.started && a.members.some((m) => m.me) && !walked.has(key);
        if (due && !waiting && Math.hypot(w.hero.x - x, w.hero.y - y) < 120) {
            const ring = ringRound([x, y], [w.hero.x, w.hero.y], [x + PARTY_AT[1][0], y + PARTY_AT[1][1]]);
            w.fence(ring);
            const btn = h('button', { type: 'button', class: 'lf-btn boss-away', onClick: () => { walked.add(key); unhold(); } }, 'Walk away');
            waiting = { key, off: w.pin([ring.at[0], ring.at[1] + ring.r[1] + 9], btn) };
        } else if (!due && waiting) unhold();
    }
    function unhold() {
        if (!waiting) return;
        waiting.off();
        waiting = null;
        if (!bossBusy) world().fence(null);
    }

    /** Plays a fight against the boss on the old stones, for everybody here. */
    async function playBoss(a, mine) {
        const units = a.members.map((m) => m.unit);
        let fight;
        try { fight = bossFight(boss, a.attempt, units); } catch { return; }
        const [x, y] = FOREST.den;
        const fighters = [
            ...units.map((u, i) => ({ id: i, side: 0, cardId: u.cardId, maxHp: u.maxHp, x: x + PARTY_AT[i][0], y: y + PARTY_AT[i][1], turned: false })),
            { id: 3, side: 1, cardId: boss.cardId, maxHp: fight.sides[1][0].maxHp, x: x + 6, y, turned: true, big: true, frozen: FROZEN },
        ];
        bossBusy = true;
        const held = !!waiting;                  // (the fight's own ring takes over from the one of the wait)
        if (waiting) { waiting.off(); waiting = null; }
        draw();
        const w = world();                       // (the world this fight is played in, even if the player leaves it)
        if (mine) w.holdBuddy(true);
        // a member standing near keeps inside the fight's ring until it is over (one far off only watches)
        const near = mine && (held || Math.hypot(w.hero.x - x, w.hero.y - y) < 120);
        if (near) w.fence(ringRound([x, y], [w.hero.x, w.hero.y], [x + PARTY_AT[1][0], y + PARTY_AT[1][1]]));
        // (what it gives is asked for while the fight still plays, and the chest drops the moment the boss falls)
        const id = boss.id;
        const asked = mine && a.won ? new Promise((r) => setTimeout(r, Math.max(0, w.fightMs(fight.events) - CLAIM_MS))).then(() => askClaim(id, a)) : null;
        try {
            await w.playFight({ units: fighters, events: fight.events, onEnd: () => {
                if (!a.won) return;
                onBeaten(id);
                if (mine) { lobby.boss(true); giveClaim(asked); }
            } });
        } finally {
            if (near) w.fence(null);
            if (mine) w.holdBuddy(false);
            bossBusy = false;
            if (a.won && boss) boss.beaten = true;
            draw();
        }
        if (mine && !a.won && w === world()) w.bubble([x, y - 40], [h('span', null, 'The boss is still standing.')], { lost: true });
    }

    /** Asks for what a won boss fight gave this player, once: the answer, { failed: true } when the server was not reached, or null (taken already). */
    function askClaim(id, a) {
        if (store.save.forest.claimed.includes(`${id}.${a.attempt}`)) return null;
        return store.request([{ type: 'forestClaim', boss: id, attempt: a.attempt }]).then(([r]) => r, () => ({ failed: true }));
    }
    /** Shows it: a chest drops on the old stones (tapped, or after a moment, it opens), and what it held rises out. */
    async function giveClaim(asked) {
        const w = world();
        const [x, y] = FOREST.den;
        const chest = here ? w.dropChest([x, y + 10], { waitMs: CHEST_MS }) : null;
        const r = await asked;
        if (!r) return;
        if (r.failed) { ui.toast('The server could not be reached.'); return; }
        if (r.error) { ui.toast(r.error); return; }
        if (!chest) { ui.toast('The boss was beaten: what it gave is yours.'); return; }
        await chest;
        if (here && w === world()) w.bubble([x, y - 46], loot({ won: true, ...r.result }), { ms: 6000 });
    }

    /** The player tapped the boss: walk up to the stones and join the fight against it. */
    function joinBoss() {
        if (joining || !out()) return;
        if (!buddy()) { ui.toast('Bring a creature: pick one at the Camp.'); return; }
        const a = openFight();
        if (a?.members.some((m) => m.me)) { ui.toast(a.members.length < 2 ? 'Waiting for more players.' : 'The fight starts soon.'); return; }
        const [x, y] = FOREST.den;
        world().approach([x, y], async () => {
            if (joining || !out()) return;
            joining = true;
            try {
                const [r] = await store.request([{ type: 'forestJoin', boss: boss.id }]);
                if (r?.error) { ui.toast(r.error); return; }
                lobby.boss();
                apply(r.result);
            } catch {
                ui.toast('The server could not be reached.');
            } finally {
                joining = false;
            }
        }, 78);
    }

    /** What forestLook said. */
    function apply(res) {
        recs = {};
        for (const [spot, rec] of Object.entries(res.spots || {})) recs[spot] = rec;
        looked = true;
        seeBoss(res.boss || null, res.next || null);
        draw();
    }

    /** Asks the server where things stand. */
    async function look() {
        clearTimeout(lookTimer);
        if (!here) return;
        try {
            const [r] = await store.look([{ type: 'forestLook' }]);
            if (r?.result && here) apply(r.result);
        } catch { /* not reached: asked again in a while */ }
        if (here) lookTimer = setTimeout(look, LOOK_MS);
    }

    /** Takes a spot's creature off the map until it is due back (it was fought at `gen`). */
    function gone(spot, gen) {
        if ((recs[spot]?.gen ?? 0) > gen) return;
        recs[spot] = { gen: gen + 1, back: now() + T.forest.respawnMs };
    }

    /** Plays a fight at a spot: `side` is where the fighter of side 0 stands, -1 left of the creature, 1 right; `onEnd`: the moment it is decided. */
    async function play(spot, seed, sides, side, onEnd = null) {
        const [x, y] = FOREST.spots[spot];
        const units = [
            { id: 0, side: 0, cardId: sides[0][0].cardId, maxHp: sides[0][0].maxHp, x: x + side * apart(sides[0][0].cardId, sides[1][0].cardId), y: y + 1, turned: side > 0 },
            { id: 3, side: 1, cardId: sides[1][0].cardId, maxHp: sides[1][0].maxHp, x, y, turned: side < 0 },
        ];
        const { events } = playOut({ seed, sides, policies: [autoAction, autoAction] });
        shown.add(spot);
        draw();
        try {
            return await world().playFight({ units, events, escape: true, onEnd });
        } finally {
            shown.delete(spot);
            draw();
        }
    }

    /** What a won fight gave, in pictures: coins, XP, a pack, a Material. */
    function loot(r, wild = null) {
        if (!r.won) return [h('span', null, `${CARDS[wild.id].name} escaped!`)];
        return [
            h('span', null, icon('coin', 'Coins'), `+${num(r.coins)}`),
            r.player?.xp ? h('span', null, icon('pxp', 'XP'), `+${num(r.player.xp)}`) : null,
            r.flakes ? h('span', null, icon('flake', 'Snowflakes'), `+${num(r.flakes)}`) : null,
            r.pack ? h('span', { title: T.packs[r.pack].name }, pix(`assets/pack/${r.pack}.png`, T.packs[r.pack].name, 'loot-pack')) : null,
            ...(r.cards || []).map((c) => gotCard(store.save, c)).filter(Boolean).map((c) => h('span', { title: CARDS[c.id].name }, pix(`assets/art/${c.id}.png`, CARDS[c.id].name, 'loot-art'))),
        ].filter(Boolean);
    }

    /** The player tapped a wild creature: walk up to it, and fight it (asked for on the way, a little before getting there: see walkask.js). */
    async function tap(key) {
        if (key.startsWith('boss.')) { joinBoss(); return; }
        if (fighting || !here) return;
        const [spot, gen] = key.split('.').map(Number);
        if (!buddy()) { ui.toast('Bring a creature: pick one at the Camp.'); return; }
        const wild = wildAt(spot, gen);
        fighting = true;
        try {
            // the player stands behind their creature, which stands beside the wild one
            const w = world();                   // (the world this fight is played in)
            const out = await walkAsk(w, (then) => w.approach(FOREST.spots[spot], then, apart(store.save.cards[buddy().c].id, wild.id) + 14),
                () => store.request([{ type: 'forestFight', spot, gen }]).then(([r]) => r));
            if (!out) return;
            if (out.failed) { ui.toast('The server could not be reached.'); return; }
            const r = out.r;
            if (r.error) {
                ui.toast(r.error);
                look();
                return;
            }
            const res = r.result;
            gone(spot, gen);
            if (res.won && coming) coming = { start: coming.start - T.forest.boss.cutMs };
            lobby.fight({ s: spot, g: gen, d: res.seed, u: res.sides[0][0] });
            const [x, y] = FOREST.spots[spot];
            // what it gave: shown as the creature falls
            let told = false;
            const tell = () => { if (!told && w === world()) w.bubble([x, y - 22], loot(res, wild), { lost: !res.won }); told = true; };
            // (a walk given up on the way: the fight was fought all the same; what it gave is shown where it was)
            if (out.there && w === world() && here) {
                const side = w.hero.x <= x ? -1 : 1;
                w.holdBuddy(true);
                w.fence(ringRound([x, y], [w.hero.x, w.hero.y]));        // the player keeps near their creature until it is over
                try {
                    await play(spot, res.seed, res.sides, side, tell);
                } finally {
                    w.fence(null);
                    w.holdBuddy(false);
                }
            }
            tell();
        } finally {
            fighting = false;
        }
    }

    return {
        /** The player came into the Forest (or left it, with false). */
        setHere(on) {
            here = !!on;
            if (!here && waiting) { waiting.off(); waiting = null; }        // (the ring went with the world left)
            clearTimeout(lookTimer);
            clearTimeout(dueTimer);
            clearTimeout(startTimer);
            clearInterval(tick);
            tick = 0;
            if (!here) { looked = false; recs = {}; shown.clear(); boss = null; return; }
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
        /** Another player here joined the boss fight: ask how it stands now. */
        onBoss() { if (here) look(); },
        /** Once a second: while no boss stands in the middle, a sign there says when the next comes. */
        tick() {
            if (!here || out() || bossBusy) { world().setSign(null); return; }
            const t = now();
            const soon = coming && coming.start > t ? coming : null;
            world().setSign(soon ? { at: FOREST.den, head: 'Boss in', text: soon.start - t < 60000 ? `${Math.ceil((soon.start - t) / 1000)} s` : duration(soon.start - t) } : null);
        },
        joinBoss,
        /** The boss that is out now (and the fights against it), or null; and when the next comes. */
        get boss() { return out() ? boss : null; },
        get nextBoss() { return coming; },
        /** The fight this player has on, for the walk-through: whether one is being fought. */
        get fighting() { return fighting; },
    };
}
