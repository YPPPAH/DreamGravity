// The weekly Giant on screen (the rules: js/game/giant.js). It stands in the Forest, in the glade north-west of the old
// stones, between the ring path and the west path: the one clearing among the Forest's trees wide enough for it and a
// squad before it, by the paths everybody walks, and away from the stones where the Forest's boss comes (the two can
// stand at once). Its plate says the swings left today; the
// bar under its feet, the health everybody has left it. A tap walks up and swings: the server plays the swing, and it
// is played again here, the squad before the Giant, the damage rising off it.
//
// Elsewhere: a mark on the world map by the Forest with the bar, and a notice in the bell while swings are left today.
// Friends hear of each swing by the lobby's 'boss' message (js/ui/lobby.js, with g: 1): who is in the Forest sees the bar
// move; a swing that fells it tells everybody online, who then ask the server for their share (giantClaim).
import { T } from '../data/tuning.js';
import { featureOn } from '../data/features.js';
import { isOpen } from '../game/player.js';
import { GIANT_ID, GIANT_NAME, GIANT_SIZE, giantFight, swingsLeft, weekKey } from '../game/giant.js';
import { h, pix, num } from './dom.js';
import { now } from './platform.js';
import { awake, onWake } from './looks.js';

/** Where its feet are, in the Forest. */
export const GIANT_AT = [522, 516];
const HERE_MS = 30 * 1000;               // how often the bar is asked again while the player is in the Forest
const AWAY_MS = 5 * 60 * 1000;           // ... and while they are elsewhere (the bell's notice, the world map)
const MAP_FRESH_MS = 30 * 1000;          // the world map asks again when its bar is older than this
// where the squad stands to swing, from the Giant's feet: left of it, one above the other
const SQUAD_AT = [[-62, -14], [-72, 2], [-60, 18]];

/** Days and hours to `ms` ('2d 5h', '5h', '40 min'). */
export function until(ms) {
    const m = Math.max(1, Math.ceil(ms / 60000));
    const d = Math.floor(m / 1440), hh = Math.floor((m % 1440) / 60);
    return d ? `${d}d ${hh}h` : hh ? `${hh}h` : `${m} min`;
}

/**
 * @param {{ ui, world: () => object, lobby, here: () => boolean, redraw: () => void, inbox }} o
 *   here: the player is in the Forest; redraw: the Forest draws what stands in it again (js/ui/forest.js)
 */
export function createGiant({ ui, world, lobby, here, redraw, inbox }) {
    const store = ui.store;
    let seen = null;                     // what the server last said ({ now, week, ends, hp, dealt, fell, players, mine, top }), and when
    let seenAt = -Infinity;
    let busy = false;                    // a swing is being made or played
    let timer = 0;
    let mapMark = null;                  // the world map's mark, while it is open

    const on = () => featureOn('giant') && isOpen(store.save, 'forest');
    const today = () => new Date(now()).toISOString().slice(0, 10);
    const swings = () => swingsLeft(store.save, today());
    const pct = () => (seen ? Math.max(0, Math.round((1 - seen.dealt / seen.hp) * 1000) / 10) : 100);
    const fresh = () => seen && seen.week === weekKey(now());

    /** The Giant as a creature standing in the Forest, for js/ui/forest.js; none while it is down, or a swing plays. */
    function creatures() {
        if (!on() || !fresh() || seen.fell || busy) return [];
        return [{ key: 'giant', cardId: GIANT_ID, name: GIANT_NAME, x: GIANT_AT[0], y: GIANT_AT[1], level: T.giant.level, plate: `${swings()}/${T.giant.swings} swings` }];
    }

    /** The bar under its feet (or, felled, when the next comes). */
    function words() {
        if (!here()) return;
        const w = world();
        if (!on() || !fresh()) { w.setWords([]); return; }
        const [x, y] = GIANT_AT;
        if (seen.fell) w.setWords([{ key: 'giant', at: [x, y - 40], head: 'Giant felled', text: `next in ${until(seen.ends - now())}`, cls: 'world-words--giant is-down' }]);
        else w.setWords([{ key: 'giant', at: [x, y + 6], head: '', text: `${pct()}%`, pct: pct(), cls: 'world-words--giant' }]);
    }

    function draw() {
        redraw();
        words();
        drawMark();
        remind();
    }

    /** The bell's notice: swings left today, while the Giant stands. */
    function remind() {
        const key = `giant:${today()}`;
        if (!on() || !fresh() || seen.fell || swings() < 1) { inbox.drop(key); return; }
        const end = Date.parse(`${today()}T00:00:00Z`) + 24 * 3600 * 1000;
        inbox.add({ key, pic: `assets/art/${GIANT_ID}.png`, title: 'The Giant', text: `${swings()} swing${swings() > 1 ? 's' : ''} today · ${pct()}% left`, until: end, go: 'forest' });
    }

    /** Asks the server how the bar stands; again in a while (sooner while in the Forest). */
    async function look() {
        clearTimeout(timer);
        if (on() && (awake() || here())) {
            try {
                const [r] = await store.look([{ type: 'giantLook' }]);
                if (r?.result) see(r.result);
            } catch { /* not reached: asked again in a while */ }
        }
        timer = setTimeout(look, here() ? HERE_MS : AWAY_MS);
    }
    onWake(() => look());

    function see(r) {
        const was = seen;
        seen = r;
        seenAt = now();
        // felled since this page last looked, and this player had a part: the server pays it (asked at once)
        if (was && was.week === r.week && !was.fell && r.fell && r.mine > 0) claim();
        draw();
    }

    /** Asks the server to look at once whether this player is owed a share (it pays by letter). */
    function claim() {
        store.request([{ type: 'giantClaim' }]).catch(() => { /* paid at a later request */ });
    }

    /** The player tapped the Giant: walk up to it and swing. */
    function tap() {
        if (busy || !fresh()) return;
        if (seen.fell) { ui.toast('The Giant is down. A new one comes on Monday.'); return; }
        if (swings() < 1) { ui.toast('No swings left today. Come back tomorrow.'); return; }
        world().approach(GIANT_AT, swing, 58);
    }

    async function swing() {
        if (busy || !here()) return;
        busy = true;
        const w = world();
        let res = null;
        ui.holdFloats?.();
        try {
            const [r] = await store.request([{ type: 'giantHit' }]).catch(() => [null]);
            if (!r) { ui.toast('The server could not be reached.'); return; }
            if (r.error) { ui.toast(r.error); look(); return; }
            res = r.result;
            seen = { ...seen, dealt: res.total, hp: res.hp, mine: res.mine, fell: res.fell };
            lobby.giant(res.fell);
            if (w !== world() || !here()) return;
            draw();
            await play(w, res);
        } finally {
            busy = false;
            ui.releaseFloats?.();
            if (w === world()) draw();
        }
        if (!res || w !== world()) return;
        const [x, y] = GIANT_AT;
        if (res.fell) {
            lobby.say('boss');
            w.bubble([x, y - GIANT_SIZE[1] - 4], [h('span', null, 'Giant felled!'), h('span', null, `-${num(res.dealt)}`)], { ms: 6000 });
            ui.toast('Your share of its loot is in the mailbox.');
        } else {
            w.bubble([x, y - GIANT_SIZE[1] - 4], [h('span', { class: 'giant-hit' }, `-${num(res.dealt)}`)]);
        }
    }

    /** Plays a swing again here: the squad left of the Giant, from what the server said. */
    async function play(w, res) {
        let fight;
        try { fight = giantFight({ seed: res.seed, squad: res.sides[0], left: res.left }); } catch { return; }
        const [x, y] = GIANT_AT;
        const units = [
            ...res.sides[0].map((u, i) => (u ? { id: i, side: 0, cardId: u.cardId, maxHp: u.maxHp, x: x + SQUAD_AT[i][0], y: y + SQUAD_AT[i][1], turned: false } : null)).filter(Boolean),
            { id: 3, side: 1, cardId: GIANT_ID, maxHp: res.left, x, y, turned: true },
        ];
        w.holdBuddy(true);
        try {
            await w.playFight({ units, events: fight.events });
        } finally {
            w.holdBuddy(false);
        }
    }

    /** The world map's mark by the Forest: the Giant's little figure and its bar ({ at, size } of the Forest's place). */
    function drawMark() {
        if (!mapMark) return;
        const show = on() && fresh();
        mapMark.hidden = !show;
        if (!show) return;
        mapMark.classList.toggle('is-down', seen.fell);
        mapMark.style.setProperty('--pct', seen.fell ? 0 : pct());
        mapMark.title = seen.fell ? 'The Giant was felled' : `The Giant: ${pct()}% left`;
    }

    // asked first a moment after the game is up, then by the timer
    timer = setTimeout(look, 4000);

    return {
        /** What stands in the Forest (for js/ui/forest.js). */
        creatures,
        /** One of the Forest's creatures was tapped. */
        onTap(key) { if (key === 'giant') tap(); },
        /** The player came into the Forest (or left it): asked now, and more often while there. */
        setHere() { look(); },
        /** Another player swung at it (`fell`: and felled it): ask how the bar stands now. */
        onLobby(fell) { if (fell || here()) look(); },
        /** The world map's mark ({ at, size }: the Forest's place on it), made anew each time the map opens. */
        mapMark(place) {
            mapMark = h('span', { class: 'map-giant', hidden: true, style: { '--x': place.at[0] + place.size[0] - 8, '--y': place.at[1] - 4 } },
                pix('assets/map/giant.png', ''), h('i', { class: 'map-giant-bar' }));
            drawMark();
            if (now() - seenAt > MAP_FRESH_MS) look();
            return mapMark;
        },
        /** For the walk-through: what the server last said, and whether a swing is on. */
        get seen() { return seen; },
        get busy() { return busy; },
    };
}
