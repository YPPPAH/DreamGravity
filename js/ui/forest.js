// The Forest on screen: walking in the tall grass, a wild creature may jump out ("!"); the fight is
// played there, and what it gave floats up. Other players' grass fights are played too, for whoever
// passes by. (No creature stands about the Forest: the spots' creatures of before are gone.)
//
// The server is asked how the boss stands (`forestLook`) when the player comes in and every little while after.
//
// The boss stands on the old stones while it is out. A tap joins the fight against it (the server keeps
// who joined); the plate over it counts the party and the time to the start. When a fight starts,
// everybody in the Forest plays it, the same from the members' units; a member who won then takes what
// it gave (`forestClaim`).
import { T } from '../data/tuning.js';
import { CARDS } from '../data/cards.js';
import { FOREST } from '../data/forest-scene.js';
import { OUTPOST } from '../data/outpost.js';
import { buddyOf, bossFight } from '../game/forest.js';
import { featureOn } from '../data/features.js';
import { playOut } from '../game/battle.js';
import { autoAction } from '../game/ai.js';
import { awayUids } from '../game/expeditions.js';
import { h, pix, icon, duration } from './dom.js';
import { t as say } from '../lang/index.js';
import { now } from './platform.js';
import { SEASON } from './scenes.js';
import { awake, onWake } from './looks.js';
import { gotCard } from '../game/cards.js';
import { nightLife } from '../game/night.js';
import { leavesOut } from '../game/nightlife.js';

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

// the tall grass: each cell of it ('cx,cy') -> the ring it grows in (js/data/forest-scene.js `grass`)
const GRASS = new Map();
for (const p of FOREST.grass || []) {
    p.rows.forEach((row, dy) => [...row].forEach((c, dx) => { if (c === '1') GRASS.set(`${p.at[0] + dx},${p.at[1] + dy}`, p.ring); }));
}
/** The ring of the tall grass at a point of the Forest, or null where none grows. */
export const grassAt = (x, y) => GRASS.get(`${Math.floor(x / FOREST.cell)},${Math.floor(y / FOREST.cell)}`) ?? null;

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
    // (room for a creature's own passives and all the Giant's fight relics: at 4 and 600 characters a relic holder's were all
    // dropped, and onlookers saw a weaker creature, now and then losing a fight it won, till 0.48.17: round 4's bug hunt, G4)
    const passives = Array.isArray(u.passives) && u.passives.length <= 12 && JSON.stringify(u.passives).length <= 3000 ? u.passives : [];
    return { cardId: def.id, name: def.name, element: def.element, level, dmg, maxHp, cost: def.ability.cost, ability: def.ability, passives };
}

/**
 * @param {object} o
 * @param {object} o.ui      the page (store, toast)
 * @param {() => object} o.world   the world on screen now (js/ui/world.js)
 * @param {object} o.lobby   the live channel (js/ui/lobby.js)
 * @param {(id: string) => void} [o.onBeaten]   the boss (by its id) was beaten: its notices can go
 * @param {() => object[]} [o.more]   more creatures standing in the Forest (the Giant: js/ui/giant.js), drawn with the boss
 * @param {(key: string) => void} [o.onMore]   one of those was tapped
 */
export function createForest({ ui, world, lobby, onBeaten = () => {}, more = () => [], onMore = () => {} }) {
    const store = ui.store;
    let here = false;
    let looked = false;                  // the server has said where things stand since the player came in
    let lookTimer = 0;
    let fighting = false;                // this player's fight is on (one at a time)
    let boss = null;                     // the boss that is out, and how the fights against it stand (forestLook), or null
    let coming = null;                   // ... and when the next comes ({ start }, as the server said; each win here brings it closer)
    let bossBusy = false;                // a fight against it is being played
    let joining = false;
    const played = new Set();            // boss fights seen here: '<boss>.<attempt>'
    let tick = 0;                        // redraws the boss's plate every second while it counts down
    let startTimer = 0;

    const away = () => awayUids(store.save);
    const buddy = () => buddyOf(store.save, away());

    /** The boss on the map, while it is out. */
    function draw() {
        if (!here) return;
        const t = now();
        // (no creature stands about: they jump out of the tall grass; only the boss is seen)
        const b = bossNow(t);
        world().setCreatures([...(looked && b ? [b] : []), ...more()], tap);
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
        const plate = !n ? say('{name} Lv {n}', { name: BOSS_NAME, n: T.forest.boss.level }) : a.startsAt ? `${n}/${party} · ${clock(a.startsAt - t)}` : `${n}/${party}`;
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
        if (a?.startsAt) startTimer = setTimeout(look, Math.max(0, a.startsAt - now()) + 300);
        if (a?.members.some((m) => m.me) && !a.startsAt) startTimer = setTimeout(look, PARTY_MS);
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
        draw();
        const w = world();                       // (the world this fight is played in, even if the player leaves it)
        if (mine) w.holdBuddy(true);
        // (no ring holds anybody to a boss fight: a member walks where they like while it plays, 2026-12-13)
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
        ui.holdFloats?.();                   // (the money floats up as the chest opens)
        try {
            const r = await asked;
            if (!r) return;
            if (r.failed) { ui.toast('The server could not be reached.'); return; }
            if (r.error) { ui.toast(r.error); return; }
            if (!chest) { ui.toast('The boss was beaten: what it gave is yours.'); return; }
            await chest;
            const parts = loot({ won: true, ...r.result });
            if (here && w === world() && parts.length) w.bubble([x, y - 46], parts, { ms: 6000 });
        } finally {
            ui.releaseFloats?.();
        }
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
        looked = true;
        seeBoss(res.boss || null, res.next || null);
        draw();
    }

    /** Asks the server where things stand: now, and every LOOK_MS while here; those timed asks wait while the game
     *  is not looked at (the tab hidden, the player away: js/ui/looks.js), and one goes when it is again. */
    async function look(timed = false) {
        clearTimeout(lookTimer);
        if (!here) return;
        if (!timed || awake()) {
            try {
                const [r] = await store.look([{ type: 'forestLook' }]);
                if (r?.result && here) apply(r.result);
            } catch { /* not reached: asked again in a while */ }
        }
        if (here) lookTimer = setTimeout(() => look(true), LOOK_MS);
    }
    onWake(() => { if (here) look(); });             // (not timed: asked now)

    /** What a won fight gave, in pictures: a pack, a Material. (The coins, snowflakes and XP float up under the top bar's
     * money and level, js/ui/purse.js.) */
    function loot(r, wild = null) {
        if (!r.won) return [h('span', null, `${CARDS[wild.id].name} escaped!`)];
        return [
            wild ? h('span', null, `${CARDS[wild.id].name} beaten!`) : null,
            r.pack ? h('span', { title: T.packs[r.pack].name }, pix(`assets/pack/${r.pack}.png`, T.packs[r.pack].name, 'loot-pack')) : null,
            ...(r.cards || []).map((c) => gotCard(store.save, c)).filter(Boolean).map((c) => h('span', { title: CARDS[c.id].name }, pix(`assets/art/${c.id}.png`, CARDS[c.id].name, 'loot-art'))),
        ].filter(Boolean);
    }

    /** Plays a fight with the wild creature at `at`, the fighter of side 0 on its `side` (-1 left, 1 right of where it
     *  came from: it faces the way back); `onEnd`: the moment it is decided. */
    function playAt([fx, fy], side, seed, sides, onEnd = null) {
        const gap = apart(sides[0][0].cardId, sides[1][0].cardId);
        const units = [
            { id: 0, side: 0, cardId: sides[0][0].cardId, maxHp: sides[0][0].maxHp, x: fx - side * gap, y: fy + 1, turned: side < 0 },
            { id: 3, side: 1, cardId: sides[1][0].cardId, maxHp: sides[1][0].maxHp, x: fx, y: fy, turned: side > 0 },
        ];
        const { events } = playOut({ seed, sides, policies: [autoAction, autoAction] });
        return world().playFight({ units, events, escape: true, onEnd });
    }

    // ------------------------------------------------------------ the tall grass
    let walked = 0;                      // art pixels walked in the grass since its dice were last rolled
    let steps = 0;                       // steps in the grass since a creature last jumped out (each makes the next likelier)
    let last = null;                     // where the hero's feet were at the step before
    /** The hero took a step: in the tall grass, now and then a creature jumps out (T.forest.grass; the server allows one a while). */
    function stepped(x, y) {
        const was = last;
        last = [x, y];
        const ring = grassAt(x, y);
        if (!here || fighting || ring === null || !was || !featureOn('grass') || !buddy()) { walked = 0; return; }
        const G = T.forest.grass;
        walked += Math.hypot(x - was[0], y - was[1]);
        while (walked >= G.stepPx) {
            walked -= G.stepPx;
            if (now() - (store.save.forest.grassAt || 0) < G.gapMs) continue;
            steps++;
            if (Math.random() * 100 < G.stepPct * steps) { steps = 0; rustle(ring); return; }
        }
    }

    /** A creature jumps out of the grass at the player: they stop, and their creature fights it there. */
    async function rustle(ring) {
        fighting = true;
        walked = 0;
        const w = world();
        w.root(true);
        ui.holdFloats?.();
        let told = false;
        try {
            const [hx, hy] = [w.hero.x, w.hero.y];
            w.bubble([hx, hy - 34], [h('span', { class: 'grass-alert' }, '!')], { ms: 900, cls: 'loot-bubble--alert' });
            const [r] = await store.request([{ type: 'forestGrass', ring }]).catch(() => [null]);
            if (!r) { ui.toast('The server could not be reached.'); return; }
            if (r.error) { ui.toast(r.error); return; }
            const res = r.result;
            const [mine, foe] = [res.sides[0][0], res.sides[1][0]];
            const side = w.hero.facing === 'left' ? -1 : 1;
            const gap = apart(mine.cardId, foe.cardId);
            const [fx, fy] = [Math.round(hx + side * (gap + 14)), hy];
            if (res.won && coming) coming = { start: coming.start - T.forest.boss.cutMs };
            lobby.fight({ d: res.seed, u: mine, w: foe, at: [fx, fy], t: side });
            const tell = () => {
                if (told) return;
                told = true;
                const parts = loot(res, { id: foe.cardId });
                if (w === world() && parts.length) w.bubble([fx, fy - 22], parts, { lost: !res.won });
                ui.releaseFloats?.();
            };
            if (w === world() && here) {
                w.holdBuddy(true);
                w.fence({ ...ringRound([fx, fy], [hx, hy]), hidden: true });        // (no ring drawn, as in the Cave: the owner, 2026-12-25; the hero stands still meanwhile, the places stay held back)
                try {
                    await playAt([fx, fy], side, res.seed, res.sides, tell);
                } finally {
                    w.fence(null);
                    w.holdBuddy(false);
                }
            }
            tell();
        } finally {
            if (!told) ui.releaseFloats?.();
            w.root(false);
            fighting = false;
        }
    }

    /** At night (night life): a tag in the corner, the moon, an owl and the better pack chance; and the moonleaf still to find
     *  tonight (js/game/nightlife.js), when there is any. Drawn again only when it changed (it is asked after every move). */
    let tagWas = '';
    function nightTag() {
        const on = here && nightLife(now());
        const k = T.night.life.forest.packPct / 100;
        const leaves = on ? leavesOut(store.save, now()).length : 0;
        if (`${on}|${leaves}` === tagWas && world().badgeShown === on) return;
        tagWas = `${on}|${leaves}`;
        world().setBadge?.(on ? [icon('moon', ''), pix('assets/art/storm_owl.png', '', 'world-badge-art'), h('span', null, `Packs x${k}`),
            ...(leaves ? [pix('assets/art/moonleaf.png', '', 'world-badge-art'), h('span', null, `${leaves}`)] : [])] : null,
        on ? `Night: creatures of the night in the tall grass, packs x${k}${leaves ? `; ${leaves} moonleaf glowing somewhere` : ''}` : '');
    }

    /** The player tapped a creature on the map: only the boss stands on it. */
    function tap(key) {
        if (key.startsWith('boss.')) joinBoss();
        else onMore(key);
    }

    return {
        /** The player came into the Forest (or left it, with false). */
        setHere(on) {
            here = !!on;
            clearTimeout(lookTimer);
            clearTimeout(startTimer);
            clearInterval(tick);
            tick = 0;
            last = null;
            walked = 0;
            world().onStep?.(here ? stepped : null);
            world().setGrass?.(here ? (x, y) => grassAt(x, y) !== null : null, `assets/forest/grass-over${FROZEN ? '-winter' : ''}.png`);
            nightTag();
            if (!here) { looked = false; boss = null; return; }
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
        /** Another player here met a creature in the tall grass: play it by them, for the show. */
        async onFight(key, f) {
            if (!here || !looked || !Number.isInteger(f.d) || !Array.isArray(f.at) || ![-1, 1].includes(f.t)) return;
            const [mine, foe] = [cleanUnit(f.u), cleanUnit(f.w)];
            const at = world().playerAt(key);
            if (!mine || !foe || !at || !f.at.every(Number.isFinite) || Math.hypot(f.at[0] - at[0], f.at[1] - at[1]) > 80) return;
            world().holdBuddy(true, key);
            try {
                await playAt(f.at, f.t, f.d, [[mine], [foe]]);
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
        /** Night fell or day broke. */
        night: nightTag,
        /** Draws what stands in the Forest again (the Giant changed). */
        redraw: draw,
        /** The boss that is out now (and the fights against it), or null; and when the next comes. */
        get boss() { return out() ? boss : null; },
        get nextBoss() { return coming; },
        /** The fight this player has on, for the walk-through: whether one is being fought. */
        get fighting() { return fighting; },
    };
}
