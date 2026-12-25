// Night life's own on screen (js/game/nightlife.js, T.night.life): moonleaf glowing in the Forest, moths round the lamps
// of the Plaza and the outpost, shooting stars over the Lake and the River. Each is the player's own (nobody else takes
// them), so the server is asked nothing but the move: where they are comes of the night and the save alone. Shown only
// while night life is on (nightLife: js/game/night.js), and drawn again when the save changes or night turns.
//
// Moonleaf and moths are walked into (or tapped: walk there first), as the fireflies (js/ui/forage.js); a star is tapped
// while it crosses the sky. What each gave floats up over it as the shakes' finds do.
import { T } from '../data/tuning.js';
import { CARDS } from '../data/cards.js';
import { h, icon, pix, num } from './dom.js';
import { cardEl } from './card.js';
import { now } from './platform.js';
import { walkAsk } from './walkask.js';
import { packImg, packName } from './screens/packs.js';
import { miningLevelParts } from './levelup.js';
import { dustIcon } from './screens/magic.js';
import { gotCard } from '../game/cards.js';
import { nightLife } from '../game/night.js';
import { leavesOut, mothsOut, starsComing } from '../game/nightlife.js';

// the XP a star gave: its icon and name (a kind of T.night.life.stars.xp)
const XP_ICON = { player: ['pxp', 'XP'], fishing: ['fxp', 'Fishing XP'], luck: ['luck', 'Luck XP'], mining: ['mxp', 'Mining XP'] };
const SHORT_MS = 1200;                   // a star seen with less than this left of its way is let go (no time to tap it)

/**
 * @param {object} o
 * @param {object} o.ui      the page (store, toast)
 * @param {() => object} o.world   the world on screen now (js/ui/world.js)
 */
export function createNightLife({ ui, world }) {
    const store = ui.store;
    let scene = null;                    // the map the player is on
    let busy = false;                    // a moonleaf or a moth is being taken
    let starTimer = 0;
    const shown = new Set();             // the stars shown on this map (their turns): each crosses once

    /** What is out here now, for this player: the moonleaf of the Forest, the moths of a map's lamps; and the next star. */
    function draw() {
        const t = now();
        const on = !!scene && nightLife(t);
        const list = !on ? [] : scene === 'forest'
            ? leavesOut(store.save, t).map((l) => ({ key: `leaf.${l.spot}`, kind: 'moonleaf', x: l.at[0], y: l.at[1], foot: l.at }))
            : mothsOut(store.save, t, scene).map((m) => ({ key: `moth.${scene}.${m.lamp}`, kind: 'moth', x: m.at[0], y: m.at[1], foot: m.stand }));
        world().setNightThings?.(list, touched);
        planStars();
    }

    /** The next shooting star over this map: shown when its time comes (looked at again every little while). */
    function planStars() {
        clearTimeout(starTimer);
        if (!scene || !T.night.life.stars.scenes.includes(scene) || !nightLife(now())) return;
        const t = now();
        const next = starsComing(store.save, t, scene).find((st) => !shown.has(st.turn) && st.until - Math.max(t, st.from) >= SHORT_MS);
        if (!next) { starTimer = setTimeout(planStars, 60 * 1000); return; }
        if (next.from > t) { starTimer = setTimeout(planStars, Math.min(next.from - t, 2 ** 30)); return; }
        shown.add(next.turn);
        world().shootStar?.({ path: next.path, ms: next.until - t }, () => catchStar(next));
        starTimer = setTimeout(planStars, next.until - t + 50);
    }

    /** A moonleaf or moths walked into or tapped: false when they cannot be taken now (another is being taken; day). */
    function touched(key, walked) {
        if (busy || !nightLife(now())) return false;
        take(key, walked);
        return true;
    }
    /** Walks up to a moonleaf or a lamp's moths (unless walked into: the hero is there) and takes it. */
    async function take(key, walked) {
        const [kind, a, b] = key.split('.');
        const t = now();
        const here = scene;
        const leaf = kind === 'leaf' ? leavesOut(store.save, t).find((l) => l.spot === Number(a)) : null;
        const moth = kind === 'moth' && a === here ? mothsOut(store.save, t, here).find((m) => m.lamp === Number(b)) : null;
        if (!leaf && !moth) return;
        const op = leaf ? { type: 'leafPick', spot: leaf.spot } : { type: 'mothCatch', scene: here, lamp: moth.lamp };
        const ask = () => store.request([op]).then(([r]) => r);
        busy = true;
        try {
            const out = walked ? await ask().then((r) => ({ r }), () => ({ failed: true }))
                : await walkAsk(world(), (then) => world().goTo(leaf ? leaf.at : moth.stand, then, moth ? moth.at : null), ask);
            if (!out) return;
            if (out.failed) { ui.toast('The server could not be reached.'); return; }
            if (here !== scene) return;
            if (leaf) picked(leaf, out.r);
            else caught(moth, out.r);
        } finally {
            busy = false;
            draw();
        }
    }

    /** What a moonleaf gave, over it: its card popping out (or a line, or the chat, as the settings say), as a shake's find. */
    function picked(leaf, r) {
        const over = [leaf.at[0], leaf.at[1] - 16];
        if (r.error) { world().bubble(over, [h('span', null, r.error)], { lost: true }); return; }
        const got = (r.result.cards || []).map((c) => gotCard(store.save, c)).filter(Boolean);
        const finds = store.save.settings?.finds;
        if (finds === 'chat') ui.chatFound?.(got);
        else if (finds === 'line') world().bubble(over, got.map((c) => h('span', { title: CARDS[c.id].name }, pix(`assets/art/${c.id}.png`, CARDS[c.id].name, 'loot-art'), ` ${CARDS[c.id].name}`)));
        else world().bubble(over, got.map((c) => cardEl(c, { size: 'pop' })), { cls: 'loot-bubble--cards', tap: true });
    }

    /** What a moth gave, over its lamp: the Stardust (it floats under the top bar's money too). */
    function caught(moth, r) {
        const over = [moth.at[0], moth.at[1] - 8];
        if (r.error) { world().bubble(over, [h('span', null, r.error)], { lost: true }); return; }
        world().bubble(over, [h('span', { class: 'night-got' }, dustIcon(), h('b', null, `+${num(r.result.dust)}`))]);
    }

    /** A star tapped: what it gave floats up over the hero (and a fishing level it reached, with what that brought). */
    async function catchStar(st) {
        const here = scene;
        let r;
        try { [r] = await store.request([{ type: 'starCatch', star: st.turn }]); } catch { ui.toast('The server could not be reached.'); return; }
        if (here !== scene) return;
        const hero = world().hero;
        const over = [hero.x, hero.y - 34];
        if (r.error) { world().bubble(over, [h('span', null, r.error)], { lost: true }); return; }
        const g = r.result;
        if (!g.kind) { world().bubble(over, [h('span', null, 'It faded.')], { lost: true }); return; }
        const [ico, name] = XP_ICON[g.kind] || ['xp', 'XP'];
        world().bubble(over, [h('span', { class: 'night-got', title: `+${num(g.xp)} ${name}` }, icon('star', ''), icon(ico, name), h('b', null, `+${num(g.xp)}`))]);
        if (g.levelUp) {
            const extra = (g.cards || []).map((c) => gotCard(store.save, c)).filter(Boolean);
            setTimeout(() => world().bubble(over, g.kind === 'mining' ? miningLevelParts(g.levelUp, g.rewards) : [
                h('span', null, `Fishing level ${g.levelUp}!`),
                ...(g.rewards || []).flatMap((x) => Object.entries(x.packs || {}).map(([p, n]) => h('span', { title: packName(p) }, packImg(p, 'loot-pack'), n > 1 ? `x${n}` : ''))),
                ...extra.map((c) => h('span', { title: CARDS[c.id].name }, pix(`assets/art/${c.id}.png`, CARDS[c.id].name, 'loot-art'))),
                ...(g.rewards || []).filter((x) => x.coins).map((x) => h('span', null, icon('coin', 'Coins'), ` +${num(x.coins)}`)),
            ], { ms: 5000 }), 1600);
        }
        planStars();
    }

    return {
        /** The player is on this map now. */
        setScene(id) {
            scene = id;
            shown.clear();
            draw();
        },
        /** The save changed, or night fell or day broke: what is out is drawn again. */
        refresh: draw,
    };
}
