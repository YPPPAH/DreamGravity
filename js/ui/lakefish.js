// Fishing on the pier, in the world itself (no menu). Walking to the rod at the pier's end brings up its
// buttons by the hero: Cast, the rod fishing by itself, the bait, and the fishing level bar. A cast
// throws the float out; after a while it bites, and the needle swings over the water: each tap (the
// button, the bar or Space) must stop it in the green, three times. What is landed pops up over the
// water as its card, with the mastery it gave; a new mastery level and what it brings float up too.
// At the rod the hero holds it (its holder keeps only the bucket) and stays there: Stop puts the rod back
// and the buttons away, lets the hero walk again, and the rod stops fishing by itself (the player must be
// there for it). The rules: js/game/fishing.js.
import { T, RARITY } from '../data/tuning.js';
import { CARDS } from '../data/cards.js';
import { masteryInfo, needleOf, rodOf, baitOf, kgText } from '../game/fishing.js';
import { h, icon, pix, num } from './dom.js';
import { cardEl } from './card.js';
import { is as keyIs, keyLabel } from './keys.js';
import { SCENES } from './scenes.js';
import { packImg, packName } from './screens/packs.js';
import { gotCard } from '../game/cards.js';

const BITE_MIN_MS = 600;                 // a cast's float settles at least this long before a bite
const REEL_SHOW_MS = 450;                // the needle's last tap stays this long on screen

const LAKE = SCENES.lake;
const SPOT = LAKE.places.rod.spot;
const SPOTS = [SPOT, ...(LAKE.places.rod.spots || [])];                 // where the hero stands to fish (at the rod; the others, `spots`, are along the pier's end:
                                                   // what follows is drawn for this one, and moved along with the spot fished from)
const FLOAT = [186, 96];                           // where the float lies on the water (over the one drawn in the picture)
const NEEDLE = [200, 64];                          // the needle game, over the water beyond it
const HUD = [200, 156];                            // the buttons, on the pier below the hero
const CATCH = [200, 58];                           // where a catch's card pops up: over the water beyond the hero
const NEAR = 20;
const HOOK_MS = 60 * 1000;                         // a bite waits this long for the player to reel in; then the rod fishes by itself
const WINTER = LAKE.places.rod.sprite.endsWith('-winter');

/** The rod picture of the rod a save owns (assets/lake/rod[-kind][-winter].png). */
const rodSprite = (save) => { const id = rodOf(save).id; return `${id === 'wooden' ? 'rod' : `rod-${id}`}${WINTER ? '-winter' : ''}`; };
/** While the hero fishes: the holder with only the bucket, and the rod in the hero's hands (tools/art/lake.py). */
const STAND = `rodstand${WINTER ? '-winter' : ''}`;
const heldArt = (save) => `assets/lake/rodheld-${rodOf(save).id}${WINTER ? '-winter' : ''}.png`;
const HELD = [200, 103];                           // the held rod's picture: the rod's own canvas (48 x 44 at 176, 81)

/**
 * @param {{ ui, store, world: () => object, onFish?: () => void }} o   onFish: fishing started or stopped (the others are told)
 * @returns {{ setHere(on: boolean): void, setOthers(list: object[]): void, start(at?: number[]): void, stop(): void, tell(r): boolean, refresh(): void, readonly on: boolean, readonly state: string }}
 */
export function createLakeFishing({ ui, store, world, onFish = () => {} }) {
    let here = false;
    let on = false;
    let state = 'idle';                            // idle, casting, waiting, hooked (a bite, waiting for the player), bite (the needle), reeling
    let hookTimer = 0;
    let atY = SPOT[1];                             // the spot fished from: its depth (the float is drawn in front of the rod in hand and its line)
    let run = 0;                                   // a number for each cast, so a cast left behind stops by itself
    const off = [];                                // what to take away when the buttons go
    let watch = 0;
    let tick = 0;
    let biteTimer = 0;
    let raf = 0;
    let keys = null;
    let dx = 0;                                    // how far the spot fished from is right of the rod's own
    const by = ([x, y]) => [x + dx, y];

    // ---- the buttons and the bar of mastery
    const castBtn = h('button', { type: 'button', class: 'lf-btn lf-cast', onClick: () => (state === 'hooked' ? swing() : state === 'bite' ? tapNeedle() : cast()) }, 'Cast');
    // by hand or by itself, one at a time: Auto lets a cast that is out go; Cast stops Auto
    const autoBtn = h('button', { type: 'button', class: 'lf-btn lf-auto', onClick: async () => {
        if (ui.autoFish.on) ui.autoFish.stop();
        else {
            if (state !== 'idle') { run++; reset(); }
            await ui.autoFish.start();
        }
        refresh();
    } });
    const baitBtn = h('button', { type: 'button', class: 'lf-btn lf-bait', onClick: () => nextBait() });
    const stopBtn = h('button', { type: 'button', class: 'lf-btn lf-stop', title: 'Put the rod back', onClick: () => stop() }, 'Stop');
    const levelN = h('span', { class: 'wallet-n' });
    const level = h('b', { class: 'lf-lv', title: 'Fishing level' }, icon('fxp', 'Fishing level'), levelN);       // (written like the money)
    const fillEl = h('i');
    const hud = h('div', { class: 'lf-hud', role: 'group', 'aria-label': 'Fishing' },
        h('div', { class: 'lf-row' }, castBtn, autoBtn, baitBtn, stopBtn),
        h('div', { class: 'lf-mastery' }, level, h('span', { class: 'lf-bar' }, fillEl)));
    const float = h('span', { class: 'lf-float', 'aria-hidden': 'true' }, h('i'));
    /** The float's state (its other classes, like the world's pin, stay). */
    const floatIs = (cls) => { float.classList.remove('is-cast', 'is-waiting', 'is-bite'); float.classList.add(cls); };

    function refresh() {
        if (!on) return;
        const s = store.save;
        const m = masteryInfo(s.fishing.xp);
        levelN.textContent = String(m.level);
        fillEl.style.width = `${m.max ? 100 : Math.round(m.into * 100 / m.need)}%`;
        const a = ui.autoFish;
        autoBtn.classList.toggle('is-on', a.on);
        autoBtn.textContent = a.on ? `Auto ${clock(a.left())}` : 'Auto';
        autoBtn.title = a.on ? 'The rod is fishing by itself: tap to stop it' : `Let the rod fish by itself: a catch every ${clock(rodOf(s).autoMs)} while you stay here`;
        const b = baitOf(s);
        baitBtn.replaceChildren(...(b ? [icon(`bait-${b}`, T.fishing.bait[b].name), `${num(s.fishing.bait[b])}`] : [h('span', null, 'No bait')]));
        baitBtn.title = b ? `${T.fishing.bait[b].name}: rare fish x${T.fishing.bait[b].rare}. Tap for another` : 'No bait chosen (the fishing shop sells some). Tap to choose';
        castBtn.textContent = state === 'bite' ? 'Tap!' : state === 'hooked' ? 'Reel!' : 'Cast';
        castBtn.classList.toggle('is-tap', state === 'bite' || state === 'hooked');
        castBtn.disabled = state === 'casting' || state === 'waiting' || state === 'reeling';
        const k = keyLabel('fish');
        castBtn.title = state === 'hooked' ? `A bite: reel in (or ${k}); left a minute, the rod fishes by itself` : state === 'bite' ? `Tap (or ${k}) with the needle in the green` : state === 'idle' && a.on ? `Cast by hand, or ${k} (the rod stops fishing by itself)` : `Cast, or ${k}`;
        world().setSprite('rod', STAND);
        if (held.getAttribute('src') !== heldArt(s)) held.src = heldArt(s);
        held.classList.toggle('is-out', state !== 'idle');                     // (a float out: the one drawn on it hidden)
    }
    const held = h('img', { class: 'lf-held', alt: '', 'aria-hidden': 'true', draggable: 'false' });
    const clock = (ms) => { const t = Math.ceil(ms / 1000); return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`; };

    /** The next bait held, then none, then round again. */
    function nextBait() {
        const s = store.save;
        const held = Object.keys(T.fishing.bait).filter((b) => s.fishing.bait[b] > 0);
        if (!held.length) { ui.toast('No bait: the fishing shop by the pier sells some.'); return; }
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
        if (ui.autoFish.on) ui.autoFish.stop();    // (by hand now: the rod stops fishing by itself)
        const mine = ++run;
        state = 'casting';
        unpop();
        floatIs('is-cast');
        off.push(world().pin(by(FLOAT), float, { under: atY + 2 }));     // (in front of the rod in hand and its line; under the buttons and the needle)
        refresh();
        const cast0 = performance.now();
        const r = await ui.ask({ type: 'fishCast' });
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
    // swings; left a minute, the bite goes and the rod fishes by itself (Auto: its own timer starts)
    let hooked = null;                             // { rarity, box }
    function bite(rarity) {
        state = 'hooked';
        floatIs('is-bite');
        const box = h('button', { type: 'button', class: 'lf-needlebox lf-hookbox', onPointerdown: (e) => { e.preventDefault(); e.stopPropagation(); swing(); } },
            h('b', { class: 'lf-bite' }, 'A bite!'), h('span', { class: 'lf-hook-k' }, `${keyLabel('fish')} or tap to reel in`));
        hooked = { rarity, unpin: world().pin(by(NEEDLE), box) };
        const mine = run;
        hookTimer = setTimeout(async () => {
            if (mine !== run || state !== 'hooked') return;
            run++;
            reset();
            await ui.autoFish.start();
            refresh();
        }, HOOK_MS);
        refresh();
        if (!document.activeElement?.closest?.('input, textarea, select, [contenteditable="true"]')) castBtn.focus({ preventScroll: true });
    }
    // the needle swings; a tap stops it: in the green, a hit, and the green moves; out of it, the fish is gone
    let needle = null;
    function swing() {
        if (state !== 'hooked' || !hooked) return;
        clearTimeout(hookTimer);
        const { rarity } = hooked;
        hooked.unpin();
        hooked = null;
        state = 'bite';
        const s = store.save;
        const { zonePct, sweepMs, hits: need } = needleOf(rarity, masteryInfo(s.fishing.xp).level, rodOf(s).zone);
        const zone = h('span', { class: 'lf-zone' });
        const hand = h('span', { class: 'lf-hand' });
        const pips = h('span', { class: 'lf-pips' });
        const bar = h('div', { class: 'lf-needle', data: { rarity }, onPointerdown: (e) => { e.preventDefault(); e.stopPropagation(); tapNeedle(); } }, zone, hand);
        const box = h('div', { class: 'lf-needlebox' }, h('b', { class: 'lf-bite' }, 'A bite!'), bar, pips);
        const t0 = performance.now();
        needle = { need, hits: 0, zoneAt: 0, zonePct, done: false, bar, zone, pips, at: () => { const t = ((performance.now() - t0) / sweepMs) % 2; return (t < 1 ? t : 2 - t) * 100; } };
        place();
        off.push(world().pin(by(NEEDLE), box));
        const frame = () => { if (!needle || needle.done) return; hand.style.left = `${needle.at()}%`; raf = requestAnimationFrame(frame); };
        raf = requestAnimationFrame(frame);
        refresh();
        // the TAP button takes the keys, unless the player is typing (the chat): they keep their line, and Space taps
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

    /** What came of a catch, over the water: its picture, the mastery it gave, a new level and what that brought. */
    function show(r, { auto = false } = {}) {
        const w = world();
        if (!r.caught) { w.bubble(by(CATCH), [h('span', null, 'It got away...')], { lost: true }); return; }
        const s = store.save;
        const card = r.cards?.[0] ? gotCard(s, r.cards[0]) : null;
        const id = card?.id;
        // the card itself, in its frame (a pack: its picture and name)
        const what = card ? cardEl(card, { cls: 'lf-pop-card' })
            : r.pack ? h('span', { class: 'lf-pop-packbox' }, packImg(r.pack, 'lf-pop-pack'), h('b', null, packName(r.pack))) : null;
        // the mastery it gave: the XP star in green (fishing's), with the number, on the card's top right corner;
        // a fish never caught before: New on its top left
        const pop = h('div', { class: `lf-pop ${auto ? 'is-auto' : ''}`.trim(), role: 'status', 'aria-label': `Caught: ${id ? CARDS[id].name : r.pack ? packName(r.pack) : 'something'}, ${r.xp} fishing XP` },
            h('span', { class: 'lf-pop-what' }, what,
                r.cards?.[0]?.isNew ? h('span', { class: 'lf-pop-new' }, 'New') : null,
                h('span', { class: 'lf-star', title: `+${num(r.xp)} fishing XP` }, icon('fxp', 'Fishing level'), h('b', null, `+${num(r.xp)}`)),
                r.g ? h('span', { class: 'lf-kg', title: 'What it weighed' }, kgText(r.g)) : null));
        unpop();
        const unpin = w.pin(by(CATCH), pop);
        const fade = setTimeout(() => pop.classList.add('is-going'), 3000);
        const gone = setTimeout(unpop, 3600);
        popOff = () => { clearTimeout(fade); clearTimeout(gone); unpin(); };
        if (r.levelUp) {
            const extra = (r.cards || []).slice(card ? 1 : 0).map((c) => gotCard(s, c)).filter(Boolean);
            setTimeout(() => w.bubble(by([SPOT[0], SPOT[1] - 30]), [
                h('span', null, `Fishing level ${r.levelUp}!`),
                ...(r.rewards || []).flatMap((x) => Object.entries(x.packs || {}).map(([p, n]) => h('span', { title: packName(p) }, packImg(p, 'loot-pack'), n > 1 ? `x${n}` : ''))),
                ...extra.map((c) => h('span', { title: CARDS[c.id].name }, pix(`assets/art/${c.id}.png`, CARDS[c.id].name, 'loot-art'))),
                ...(r.rewards || []).filter((x) => x.coins).map((x) => h('span', null, icon('coin', 'Coins'), ` +${num(x.coins)}`)),
            ], { ms: 5000 }), 900);
        }
        // every fish of its rarity caught now: the set's reward
        if (r.set) {
            const rar = RARITY[r.set.rarity];
            setTimeout(() => w.bubble(by([SPOT[0], SPOT[1] - 30]), [
                h('span', null, `All ${rar.name} fish!`),
                ...Object.entries(r.set.packs || {}).map(([p, n]) => h('span', { title: packName(p) }, packImg(p, 'loot-pack'), n > 1 ? `x${n}` : '')),
                r.set.coins ? h('span', null, icon('coin', 'Coins'), ` +${num(r.set.coins)}`) : null,
            ].filter(Boolean), { ms: 6000 }), r.levelUp ? 6200 : 900);
        }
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
    }

    /** Fishing starts, at `at` (one of the spots; the rod's own if not said). */
    function start(at = SPOT) {
        if (!here || on) return;
        on = true;
        dx = at[0] - SPOT[0];
        atY = at[1];
        off.length = 0;
        const unhud = world().pin(by(HUD), hud);
        world().root(true);                        // (the rod in hand, the hero stays: Stop lets them go)
        const unheld = world().pin(by(HELD), held, { under: at[1] });        // (held out in front: the hero's body hides its handle)
        // Space: the needle's tap at a bite, and a cast when the rod is idle (not a button's own press: the
        // key is the game's here; held down, it casts once)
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
            // in the chat: while its line is empty Space is the rod's (a cast, the needle at a bite); once a
            // message is begun a space is a space, at a bite too (a stray tap would lose the fish)
            // (a letter as the key is always the line's there: it would be the message's first letter)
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
        stopHud = () => { unhud(); unheld(); document.removeEventListener('keydown', keys, true); document.removeEventListener('keyup', keysUp, true); };
        // (should the hero be moved some other way, the buttons go)
        watch = setInterval(() => {
            const p = world().hero;
            if (Math.hypot(p.x - SPOT[0] - dx, p.y - SPOT[1]) > NEAR) stop();
        }, 300);
        tick = setInterval(() => { if (ui.autoFish.on) refresh(); }, 1000);
        refresh();
        onFish();
    }
    // the fishing key, standing on a spot at the pier's end with the rod put away: fishing starts (not while typing,
    // nor over a menu or a window)
    document.addEventListener('keydown', (e) => {
        if (!here || on || e.repeat || !keyIs(e, 'fish')) return;
        if (e.target?.closest?.('input, textarea, select, [contenteditable="true"]')) return;
        if (document.querySelector('.overlay, .battle-panel') || [...document.querySelectorAll('.placewrap')].some((w) => w.getClientRects().length)) return;
        const p = world().hero;
        const at = SPOTS.find((q) => Math.hypot(q[0] - p.x, q[1] - p.y) <= NEAR);
        if (!at) return;
        e.preventDefault();
        start(at);
    });
    let stopHud = () => {};
    function stop() {
        if (!on) return;
        on = false;
        run++;
        clearInterval(watch);
        clearInterval(tick);
        reset();
        stopHud();
        ui.autoFish.stop();                        // (the rod fishes by itself only with the player there)
        world().root(false);
        world().setSprite('rod', rodSprite(store.save));
        onFish();
    }

    // ---- the others fishing here: the rod in their hands, at the spot they stand at (only for the eye)
    const theirs = new Map();                      // key -> { img, x, off }
    function setOthers(list) {
        const seen = new Set();
        for (const p of here ? list : []) {
            if (!T.fishing.rods[p.rod] || !SPOTS.some((q) => Math.hypot(q[0] - p.x, q[1] - p.y) < 2)) continue;
            seen.add(p.key);
            world().faceOther(p.key, 'up');                     // (facing the water, as the hero fishes)
            const src = `assets/lake/rodheld-${p.rod}${WINTER ? '-winter' : ''}.png`;
            let o = theirs.get(p.key);
            if (o && o.x !== p.x) { o.off(); o = null; }
            if (!o) {
                const img = h('img', { class: 'lf-held', alt: '', 'aria-hidden': 'true', draggable: 'false', src });
                o = { img, x: p.x, off: world().pin([HELD[0] + p.x - SPOT[0], HELD[1]], img, { under: p.y }) };
                theirs.set(p.key, o);
            } else if (o.img.getAttribute('src') !== src) o.img.src = src;
        }
        for (const [k, o] of theirs) if (!seen.has(k)) { o.off(); theirs.delete(k); world().faceOther(k, null); }
    }

    return {
        get on() { return on; },
        get state() { return state; },
        setOthers,
        setHere(yes) {
            here = yes;
            if (!yes) { stop(); setOthers([]); }
            else world().setSprite('rod', rodSprite(store.save));
        },
        start,
        stop,
        refresh,
        /** A catch of the rod fishing by itself: shown over the water when the player is at the Lake. @returns whether it was */
        tell(r) {
            if (!on) return false;
            show(r, { auto: true });
            return true;
        },
    };
}
