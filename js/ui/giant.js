// The Giant on screen (the rules: js/game/giant.js). It stands in the Forest, in the glade north-west of the old
// stones, between the ring path and the west path: the one clearing among the Forest's trees wide enough for it and a
// squad before it, by the paths everybody walks, and away from the stones where the Forest's boss comes (the two can
// stand at once). Its plate says the swings left today; the
// bar under its feet, the health everybody has left it. A tap walks up and swings: the server plays the swing, and it
// is played again here, the squad before the Giant, the damage rising off it.
//
// Elsewhere: a mark on the world map by the Forest with the bar (felled: when the next comes, "next in 23h", in place
// of its bar: the owner's ask, 2026-12-25), and a notice in the bell while swings are left today. Felled, the next comes a
// day after (js/data/tuning/giant.js `rest`): the page asks again then, and it stands there.
// Friends hear of each swing by the lobby's 'boss' message (js/ui/lobby.js, with g: 1): who is in the Forest sees the bar
// move; a swing that fells it tells everybody online, who then ask the server for their share (giantClaim).
//
// Giant's Hollow (the switch 'hollow', js/data/features.js): switched on, the Giant stands in its own map under the River
// (js/data/hollow.js `giant`, at the top of its steps) and no longer in the Forest; the world map's mark goes with it.
// There, two things more (the rules: js/game/giant.js): the catapult the players build together (its window:
// js/ui/hollow.js; its picture grows by `catapult.stage`, here), which, built, throws a boulder after every swing; and
// swings together: after another player's swing, a gold "+25%" under the Giant's bar runs down for T.giant.together.ms
// (from the server's `last`, or at once from the lobby's word), and a swing in that time hits harder.
import { T } from '../data/tuning.js';
import { featureOn } from '../data/features.js';
import { HOLLOW } from '../data/hollow.js';
import { isOpen } from '../game/player.js';
import { GIANT_ID, GIANT_NAME, GIANT_SIZE, giantFight, swingsLeft, swingsOf } from '../game/giant.js';
import { h, pix, num, icon, setText } from './dom.js';
import { t as say, tr } from '../lang/index.js';
import { now } from './platform.js';
import { awake, onWake } from './looks.js';
import { SCENES } from './scenes.js';
import { takeCatapult, catapultNow, catapultSprite } from './hollow.js';

/** Where its feet are, in the Forest. */
export const GIANT_AT = [522, 516];
/** The scene the Giant stands in: its own Hollow once that is switched on, else the Forest. */
export const giantScene = () => (featureOn('hollow') ? 'hollow' : 'forest');
/** Where its feet are now. */
const giantAt = () => (giantScene() === 'hollow' ? HOLLOW.giant : GIANT_AT);
const FLY_MS = 760;                      // the catapult's boulder in the air
const ARC = 46;                          // ... how high it flies over the straight line, in art pixels
const THUD_MS = 900;                     // its number rising off the Giant
const LOBBY_LAG = 1500;                  // a swing heard of by the lobby was made about this long before
const HERE_MS = 30 * 1000;               // how often the bar is asked again while the player is in the Forest
const AWAY_MS = 5 * 60 * 1000;           // ... and while they are elsewhere (the bell's notice, the world map)
const MAP_FRESH_MS = 30 * 1000;          // the world map asks again when its bar is older than this
// where the squad stands to swing, from the Giant's feet: left of it, one above the other
const SQUAD_AT = [[-62, -14], [-72, 2], [-60, 18]];
const MAP_MARK = [15, 12];              // the world map's mark, in the map's art pixels (css/giant.css .map-giant)

/** Days and hours to `ms` ('2d 5h', '1d', '5h', '40 min'). */
export function until(ms) {
    const m = Math.max(1, Math.ceil(ms / 60000));
    const d = Math.floor(m / 1440), hh = Math.floor((m % 1440) / 60);
    return d ? (hh ? `${d}d ${hh}h` : `${d}d`) : hh ? `${hh}h` : `${m} min`;
}

/**
 * @param {{ ui, world: () => object, lobby, scene: () => string, redraw: () => void, inbox }} o
 *   scene: the scene the player is in; redraw: the Forest draws what stands in it again (js/ui/forest.js)
 */
export function createGiant({ ui, world, lobby, scene, redraw, inbox }) {
    const store = ui.store;
    let seen = null;                     // what the server last said ({ now, week, next, hp, dealt, fell, players, mine, top, last, catapult }), and when
    let seenAt = -Infinity;
    let busy = false;                    // a swing is being made or played
    let timer = 0;
    let comes = 0;                       // felled: asks again as the next one comes
    let mapMark = null;                  // the world map's mark, while it is open
    let ticking = 0;                     // redraws the "+25%" every second while it runs
    let firing = false;                  // the catapult is throwing (its picture: the arm up)
    // while a swing plays, the bar as far as it has got ({ hp, dealt }): the health before the swing, then down with each
    // hit of the fight, then the boulder's as it lands; the server's total (and "Giant felled") only at the end. (Till
    // 0.49.0 the bar fell at the tap, before the fight: the owner, 2027-01-01, "the giant gets its hit when you click then
    // the fight feels useless".)
    let playing = null;

    const on = () => featureOn('giant') && isOpen(store.save, 'hollow');
    /** The player is where the Giant stands. */
    const here = () => scene() === giantScene();
    const inHollow = () => giantScene() === 'hollow' && scene() === 'hollow';
    const today = () => new Date(now()).toISOString().slice(0, 10);
    const swings = () => swingsLeft(store.save, today());
    const pct = () => { const b = playing || seen; return b ? Math.max(0, Math.round((1 - b.dealt / b.hp) * 1000) / 10) : 100; };
    /** Felled: when the next comes (ms; a server from before says `ends`). */
    const nextAt = () => seen?.next ?? seen?.ends;
    /** What the server said still holds: not a felled Giant whose next one has come since. */
    const fresh = () => !!seen && !(seen.fell && Number.isFinite(nextAt()) && now() >= nextAt());
    /** How long the "+25%" after another player's swing still runs (ms; 0: none). Only in the Hollow, while swings are left. */
    function togetherLeft() {
        const l = seen?.last;
        if (giantScene() !== 'hollow' || !fresh() || seen.fell || swings() < 1 || !l || !Number.isFinite(l.at)) return 0;
        return Math.max(0, T.giant.together.ms - (now() - l.at));
    }

    /** The Giant as a creature where it stands; none while it is down, or a swing plays. */
    function standing() {
        if (!on() || !fresh() || seen.fell || busy) return [];
        const [x, y] = giantAt();
        return [{ key: 'giant', cardId: GIANT_ID, name: GIANT_NAME, x, y, level: T.giant.level, plate: say('{n}/{n2} swings', { n: swings(), n2: swingsOf(store.save) }) }];          // (a 4th with the Giant's Fist held: js/game/giantrelics.js)
    }
    /** What stands in the Forest for js/ui/forest.js: the Giant, while it is there. */
    const creatures = () => (giantScene() === 'forest' ? standing() : []);

    /** The bar under its feet (or, felled, when the next comes); in the Hollow, the "+25%" under it while it runs. */
    function words() {
        if (!here()) return;
        const w = world();
        if (!on() || !fresh()) { w.setWords([]); return; }
        const [x, y] = giantAt();
        if (seen.fell && !playing) { w.setWords([{ key: 'giant', at: [x, y - 40], head: 'Giant felled', text: `next in ${until(nextAt() - now())}`, cls: 'world-words--giant is-down' }]); return; }
        const list = [{ key: 'giant', at: [x, y + 6], head: '', text: `${pct()}%`, pct: pct(), cls: 'world-words--giant' }];
        const left = togetherLeft();
        if (left > 0) list.push({ key: 'giant-together', at: [x, y + 17], head: `+${T.giant.together.pct}%`, text: `${Math.ceil(left / 1000)}s`, pct: (left * 100) / T.giant.together.ms, cls: 'world-words--together' });
        w.setWords(list);
        if (left > 0 && !ticking) ticking = setInterval(() => { if (!togetherLeft() || !here()) { clearInterval(ticking); ticking = 0; } words(); }, 1000);
    }

    /** In the Hollow: the Giant standing at the top of its steps, and the catapult as far as it is built. */
    function drawHollow() {
        if (!inHollow()) return;
        const w = world();
        w.setCreatures(standing(), (key) => { if (key === 'giant') tap(); });
        const pic = catapultSprite(catapultNow()?.stage || 0);
        if (pic && !firing) w.setSprite('catapult', pic);
    }

    function draw() {
        if (giantScene() === 'hollow') drawHollow();
        else redraw();
        words();
        drawMark();
        remind();
    }

    /** The bell's notice: swings left today, while the Giant stands. */
    function remind() {
        const key = `giant:${today()}`;
        if (!on() || !fresh() || seen.fell || swings() < 1) { inbox.drop(key); return; }
        const end = Date.parse(`${today()}T00:00:00Z`) + 24 * 3600 * 1000;
        inbox.add({ key, pic: `assets/art/${GIANT_ID}.png`, title: 'The Giant', text: `${swings()} swing${swings() > 1 ? 's' : ''} today · ${pct()}% left`, until: end, go: giantScene() });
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
        // (a swing heard of by the lobby since, newer than the server's latest: kept till the server says it too)
        const heard = was?.last?.heard && was.week === r.week && !(r.last?.at >= was.last.at - LOBBY_LAG * 2) ? was.last : null;
        seen = heard ? { ...r, last: heard } : r;
        seenAt = now();
        takeCatapult(r.catapult, r.week);
        // felled since this page last looked, and this player had a part: the server pays it (asked at once)
        if (was && was.week === r.week && !was.fell && r.fell && r.mine > 0) claim();
        // felled: asked again as the next one comes (a moment after, the server's clock and this one apart)
        clearTimeout(comes);
        if (r.fell && Number.isFinite(nextAt()) && nextAt() > now()) comes = setTimeout(look, Math.min(nextAt() - now() + 3000, 2 ** 31 - 1));
        draw();
        if (ui.route[0] === 'catapult') ui.refresh();
    }

    /** Asks the server to look at once whether this player is owed a share (it pays by letter). */
    function claim() {
        store.request([{ type: 'giantClaim' }]).catch(() => { /* paid at a later request */ });
    }

    /** The player tapped the Giant: walk up to it and swing. */
    function tap() {
        if (busy || !fresh()) return;
        if (seen.fell) { ui.toast(say('The Giant is down. A new one comes in {time}.', { time: until(nextAt() - now()) })); return; }
        if (swings() < 1) { ui.toast('No swings left today. Come back tomorrow.'); return; }
        world().approach(giantAt(), swing, 58);
    }

    async function swing() {
        if (busy || !here()) return;
        busy = true;
        const w = world();
        // the view on the fight whole, the squad and the Giant, its plate and its bar (the hero stands at its left: on a
        // phone held upright, the Giant was half off the screen), till the hero walks on
        const [gx, gy] = giantAt();
        w.aim?.([gx + Math.round((Math.min(...SQUAD_AT.map(([dx]) => dx)) - 12 + GIANT_SIZE[0] / 2) / 2), gy + Math.round((24 - GIANT_SIZE[1] - 14) / 2)]);
        let res = null;
        ui.holdFloats?.();
        try {
            const [r] = await store.request([{ type: 'giantHit' }]).catch(() => [null]);
            if (!r) { ui.toast('The server could not be reached.'); return; }
            if (r.error) { ui.toast(r.error); look(); return; }
            res = r.result;
            seen = { ...seen, dealt: res.total, hp: res.hp, mine: res.mine, fell: res.fell, ...(res.fell ? { next: now() + T.giant.rest } : {}) };      // (felled: the server's word on when the next comes, at the next look)
            lobby.giant(res.fell);
            if (w !== world() || !here()) return;
            playing = { hp: res.hp, dealt: Math.max(0, res.hp - res.left) };
            draw();
            await play(w, res);
            // the catapult built: its boulder after the fight, at the Giant standing again; the bar takes it as it lands
            if (res.boulder > 0 && inHollow() && w === world()) {
                busy = false;
                firing = true;
                draw();
                try { await fire(w, res.boulder, () => { playing = null; words(); }); } finally { firing = false; }
            }
        } finally {
            busy = false;
            firing = false;
            playing = null;
            ui.releaseFloats?.();
            if (w === world()) draw();
        }
        if (!res || w !== world()) return;
        // (its words over the Giant's head; in the Hollow, where it stands at the top of the map, under the screen's buttons
        // on a phone: over its shoulders, a little toward the player)
        const hollow = inHollow();
        const at = hollow ? [gx + Math.max(-40, Math.min(40, (w.hero?.x ?? gx) - gx)) * 0.6, gy - 60] : [gx, gy - GIANT_SIZE[1] - 4];
        // (a swing together: a gold +25% with it, the friend's name on it)
        const together = res.together ? h('span', { class: 'giant-together', title: res.friend ? say('With {player}', { player: res.friend }, 'giant') : '' }, icon('people', ''), ` +${T.giant.together.pct}%`) : null;
        if (res.fell) {
            lobby.say('boss');
            w.bubble(at, [h('span', null, 'Giant felled!'), h('span', null, `-${num(res.dealt)}`), together], { ms: 6000 });
            ui.toast('Your share of its loot is in the mailbox.');
        } else {
            w.bubble(at, [h('span', { class: 'giant-hit' }, `-${num(res.dealt)}`), together]);
        }
    }

    /** The catapult throws: its arm up, a boulder flying over to the Giant's middle, its number off it; the arm down again. */
    async function fire(w, n, landed = null) {
        const c = SCENES.hollow.places.catapult;
        const [gx, gy] = giantAt();
        const to = [gx, gy - Math.round(GIANT_SIZE[1] * 0.55)];
        const from = HOLLOW.sling || c.label;
        w.setSprite('catapult', c.fire);
        const rock = pix('assets/hollow/boulder.png', '');
        const el = h('span', { class: 'hollow-boulder', 'aria-hidden': 'true' }, rock);
        const off = w.pin(from, el);
        const t0 = performance.now();
        await new Promise((done) => {
            const step = (t) => {
                const k = Math.min(1, (t - t0) / FLY_MS);
                el.style.setProperty('--x', Math.round(from[0] + (to[0] - from[0]) * k));
                el.style.setProperty('--y', Math.round(from[1] + (to[1] - from[1]) * k - Math.sin(k * Math.PI) * ARC));
                // (it tumbles: a quarter turn every few frames, as the art has it)
                const turned = Math.floor(k * 6) % 2 === 1;
                if (rock.dataset.turned !== String(turned)) { rock.dataset.turned = String(turned); rock.src = `assets/hollow/boulder${turned ? '-2' : ''}.png`; }
                if (k < 1 && el.isConnected) requestAnimationFrame(step); else done();
            };
            requestAnimationFrame(step);
        });
        off();
        // the thud: its number rising off the Giant, the Giant shaken
        const thud = h('span', { class: 'hollow-thud', 'aria-hidden': 'true' }, icon('dmg', ''), `-${num(n)}`);
        const gone = w.pin(to, thud);
        landed?.();
        w.el.querySelector('[data-wild="giant"]')?.classList.add('is-thud');
        setTimeout(() => w.el.querySelector('[data-wild="giant"]')?.classList.remove('is-thud'), 500);
        await new Promise((r) => setTimeout(r, 420));
        if (w === world()) w.setSprite('catapult', catapultSprite(catapultNow()?.stage ?? 3));
        await new Promise((r) => setTimeout(r, THUD_MS - 420));
        gone();
    }

    /** Plays a swing again here: the squad left of the Giant, from what the server said. */
    async function play(w, res) {
        let fight;
        try { fight = giantFight({ seed: res.seed, squad: res.sides[0], left: res.left }); } catch { return; }
        const [x, y] = giantAt();
        const units = [
            ...res.sides[0].map((u, i) => (u ? { id: i, side: 0, cardId: u.cardId, maxHp: u.maxHp, x: x + SQUAD_AT[i][0], y: y + SQUAD_AT[i][1], turned: false } : null)).filter(Boolean),
            // (the Giant as worn down so far: its fight bar and the one under it fall together, hit by hit)
            { id: 3, side: 1, cardId: GIANT_ID, maxHp: res.hp, hp: res.left, x, y, turned: true },
        ];
        w.holdBuddy(true);
        try {
            await w.playFight({ units, events: fight.events, onHit: (id, hp) => { if (id !== 3 || !playing) return; playing = { ...playing, dealt: Math.max(0, res.hp - hp) }; words(); } });
        } finally {
            w.holdBuddy(false);
        }
    }

    /** The world map's mark by the Giant's place: its little figure and its bar ({ at, size } of the Forest's or the Hollow's place). */
    function drawMark() {
        if (!mapMark) return;
        const show = on() && fresh();
        mapMark.hidden = !show;
        if (!show) return;
        mapMark.classList.toggle('is-down', seen.fell);
        mapMark.style.setProperty('--pct', seen.fell ? 0 : pct());
        // (felled: when the next comes, under it in place of its bar, as the words over its place say it)
        const next = mapMark.querySelector('.map-giant-next');
        next.hidden = !seen.fell;
        setText(next, seen.fell ? `next in ${until(nextAt() - now())}` : '');
        // (felled, its tooltip says when the next comes too)
        mapMark.title = seen.fell ? `${tr('The Giant was felled')} · ${tr(`next in ${until(nextAt() - now())}`)}` : tr(`The Giant: ${pct()}% left`);
    }

    // asked first a moment after the game is up, then by the timer
    timer = setTimeout(look, 4000);

    return {
        /** What stands in the Forest (for js/ui/forest.js). */
        creatures,
        /** One of the Forest's creatures was tapped. */
        onTap(key) { if (key === 'giant') tap(); },
        /** The player came into a scene (the Forest, the Hollow, or another): asked now, and more often where the Giant is. */
        setHere() { if (inHollow() && seen) draw(); look(); },
        /** Another player swung at it (`fell`: and felled it; `who`: their name, as the lobby has it): ask how the bar stands now. In
         *  the Hollow the "+25%" starts at once, the server's word to follow. */
        onLobby(fell, who = null) {
            if (!fell && here() && fresh() && giantScene() === 'hollow') {
                seen = { ...seen, last: { at: now() - LOBBY_LAG, name: who || '', heard: true } };
                words();
            }
            if (fell || here()) look();
        },
        /** What a gift to the catapult brought back (its `catapult`: js/game/giant.js catapultState): drawn at once. */
        took(c) {
            takeCatapult(c);
            if (seen) draw();
        },
        /** Asks the server again now (the catapult's window, opened). */
        look,
        /** The switches changed (js/data/features.js): the Giant may have moved between the Forest and its Hollow. */
        moved() {
            if (!seen) return;
            // (gone from the Forest: its bar goes with it; the Forest writes no other words)
            if (scene() === 'forest' && !here()) world().setWords([]);
            redraw();
            draw();
        },
        /** The world map's mark ({ at, size }: the Forest's place on it), made anew each time the map opens. */
        mapMark(place) {
            // (by the top right corner of a big place, the Forest; left of a small one, the Hollow, its own height: its name
            // plate is wider than it, and at its corner the mark covered the plate's second line)
            const [x, y] = place.size[0] < MAP_MARK[0] * 2 ? [place.at[0] - MAP_MARK[0] - 2, place.at[1] + 1] : [place.at[0] + place.size[0] - 8, place.at[1] - 4];
            mapMark = h('span', { class: 'map-giant', hidden: true, style: { '--x': x, '--y': y } },
                pix('assets/map/giant.png', ''), h('i', { class: 'map-giant-bar' }), h('b', { class: 'map-giant-next', hidden: true }));
            drawMark();
            if (now() - seenAt > MAP_FRESH_MS) look();
            return mapMark;
        },
        /** For the walk-through: what the server last said, and whether a swing is on. */
        get seen() { return seen; },
        get busy() { return busy; },
    };
}
