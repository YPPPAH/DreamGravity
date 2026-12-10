// The River's own things on the map (the rules are in js/game/river.js and js/game/fishing.js):
// - the fish run: salmon leaping at the spot where it is now (runAt), which moves every ten minutes.
// - a bottle drifting down the middle when one is due: a tap walks to the bank and takes it, and the letter
//   inside says what came with it (a map piece, a pack, bait or coins).
// - the fisher otters: the player's own otter at work and every other player's (`otterLook`, asked now and
//   then), each fishing at a bank spot of its own, with its owner's name over it.
// - the dig spot the Treasure Map marks, while the player holds a map: a tap walks there and digs.
import { T, RARITY } from '../data/tuning.js';
import { CARDS } from '../data/cards.js';
import { RIVER_SPOTS } from '../data/river-spots.js';
import { runAt } from '../game/fishing.js';
import { bottleNext, digSpotOf, workingOtter, basketOf, damNext } from '../game/river.js';
import { timeLeft } from './screens/expeditions.js';
import { SCENES } from './scenes.js';
import { h, pix, icon, num, button } from './dom.js';
import { packImg, packName } from './screens/packs.js';
import { cardEl } from './card.js';
import { now } from './platform.js';

const RIVER = SCENES.river;
const BANK = RIVER?.bank || [];
const MID = RIVER?.flow?.lanes?.[2] || [];
const LOOK_MS = 60000;
const RANK = Object.keys(RARITY);
const art = (name) => `assets/river/${name}.png`;

/** A picture that is a strip of frames, each w x h, run at `ms` a frame. */
function strip(name, frames, [w, h_], ms, cls = '') {
    const img = pix(art(name), '');
    img.style.width = `${frames * 100}%`;
    img.style.animation = `strip-run ${frames * ms}ms steps(${frames}) infinite`;
    return h('span', { class: `strip rv-strip ${cls}`.trim(), style: { '--w': w, '--h': h_ } }, img);
}
/** A bank spot for an otter, the same for the same owner every time. */
function otterSpot(key) {
    let n = 7;
    for (const c of String(key)) n = (n * 31 + c.charCodeAt(0)) >>> 0;
    return BANK.length ? BANK[n % BANK.length] : [0, 0];
}
const midX = (y) => { let b = MID[0]; for (const p of MID) if (Math.abs(p[1] - y) < Math.abs(b[1] - y)) b = p; return b ? b[0] : 0; };

export function createRiverThings({ ui, store, world }) {
    let here = false;
    let offs = [];                  // what is pinned now: taken away when the scene changes
    let leap = null, leapAt = null;
    let bottle = null, bottleRaf = 0;
    let dig = null, digAt = -1;
    let otters = new Map();         // key -> { el, off }
    let others = [];                // the server's list: [{ name, rarity, skin, since, fullAt, me }]
    let lookTimer = 0;

    const clear = () => {
        for (const f of offs) f();
        offs = [];
        leap = null; leapAt = null;
        if (bottle) { bottle.off(); bottle = null; }
        cancelAnimationFrame(bottleRaf);
        if (dig) { dig(); dig = null; digAt = -1; }
        for (const o of otters.values()) o.off();
        otters.clear();
    };

    // ---- the fish run
    function drawRun() {
        const r = runAt(now());
        const key = `${r.at[0]},${r.at[1]}`;
        if (leapAt === key) return;
        if (leap) leap();
        leapAt = key;
        const el = h('span', { class: 'rv-run', title: 'A fishing spot: cast here' },
            strip('leap', 6, [16, 16], 140, 'rv-leap'),
            strip('leap', 6, [16, 16], 170, 'rv-leap rv-leap--2'));
        leap = world().pin(r.at, el, { under: 1 });
    }

    // ---- the bottle
    function drawBottle() {
        const due = bottleNext(store.save) <= now();
        if (!due) { if (bottle) { bottle.off(); bottle = null; cancelAnimationFrame(bottleRaf); } return; }
        if (bottle) return;
        const el = h('button', { type: 'button', class: 'rv-bottle', title: 'A message in a bottle!', onClick: (e) => { e.stopPropagation(); takeBottle(); } },
            strip('bottle', 4, [10, 8], 260));
        const b = { el, y: 40, off: world().pin([midX(40), 40], el, { under: 1 }) };
        bottle = b;
        let last = performance.now();
        const go = (t) => {
            if (bottle !== b) return;
            const dt = Math.min(100, t - last);
            last = t;
            b.y += dt * .006;                                  // slow: it takes a couple of minutes down the river
            if (b.y > RIVER.size[1] - 30) b.y = 40;
            el.style.setProperty('--x', Math.round(midX(b.y)));
            el.style.setProperty('--y', Math.round(b.y));
            bottleRaf = requestAnimationFrame(go);
        };
        bottleRaf = requestAnimationFrame(go);
    }
    function takeBottle() {
        if (!bottle) return;
        const at = [midX(bottle.y), bottle.y];
        world().goTo(at, async () => {
            const r = await ui.ask({ type: 'riverBottle' });
            if (!r) return;
            if (bottle) { bottle.off(); bottle = null; cancelAnimationFrame(bottleRaf); }
            letter(r);
        }, at);
    }
    function letter(r) {
        const got = [
            r.piece ? h('span', { class: 'rv-got' }, pix('assets/art/gear-map_piece.png', 'A map piece', 'rv-got-img'), r.map ? 'The fourth map piece: a Treasure Map!' : `A map piece (${r.pieces}/${T.fishing.river.map.pieces})`) : null,
            r.pack ? h('span', { class: 'rv-got' }, packImg(r.pack, 'rv-got-img'), packName(r.pack)) : null,
            r.bait ? h('span', { class: 'rv-got' }, icon(`bait-${r.bait[0]}`, ''), `${r.bait[1]} ${T.fishing.bait[r.bait[0]].name}`) : null,
            r.coins ? h('span', { class: 'rv-got' }, icon('coin', 'Coins'), ` ${num(r.coins)}`) : null,
        ].filter(Boolean);
        const close = ui.modal(h('div', { class: 'rv-letter' },
            h('p', { class: 'rv-letter-text' }, r.note),
            h('div', { class: 'rv-letter-got' }, got),
            r.map ? h('p', { class: 'plain' }, 'An X now shows on the River: dig there.') : null,
            button('OK', () => close(), { cls: 'btn--go' })));
        drawDig();
    }

    // ---- the dig spot
    function drawDig() {
        const i = digSpotOf(store.save);
        if (i === digAt) return;
        if (dig) { dig(); dig = null; }
        digAt = i;
        if (i < 0) return;
        const at = RIVER_SPOTS.digs[i];
        const el = h('button', { type: 'button', class: 'rv-dig', title: 'The Treasure Map marks this spot: dig!', onClick: (e) => {
            e.stopPropagation();
            world().goTo([at[0], at[1] + 6], async () => {
                const r = await ui.ask({ type: 'riverDig', spot: i });
                if (!r) return;
                const s = store.save;
                const dugEl = pix(art('dig-dug'), '', 'rv-dug');
                const unDug = world().pin(at, dugEl, { under: at[1] });
                setTimeout(unDug, 8000);
                const c = r.cards?.[0] && s.cards[r.cards[0].uid];
                world().bubble([at[0], at[1] - 18], [
                    h('span', null, 'A Buried Chest!'),
                    h('span', null, icon('coin', 'Coins'), ` +${num(r.coins)}`),
                    ...Object.entries(r.packs || {}).map(([p, n]) => h('span', { title: packName(p) }, packImg(p, 'loot-pack'), n > 1 ? `x${n}` : '')),
                    c ? h('span', { title: CARDS[c.id].name }, pix(`assets/art/${c.id}.png`, CARDS[c.id].name, 'loot-art')) : null,
                ].filter(Boolean), { ms: 6000 });
                drawDig();
            }, at);
        } }, pix(art('dig-x'), '', 'rv-dig-img'));
        dig = world().pin(at, el, { under: at[1] });
    }

    // ---- the otters
    function drawOtters() {
        const s = store.save;
        const list = [];
        const mine = workingOtter(s);
        if (mine) {
            const b = basketOf(s, now());
            list.push({ key: 'me', name: 'Your', skin: mine.skin, full: b.full });
        }
        for (const o of others) if (!o.me && !(o.fullAt && o.fullAt <= now())) list.push({ key: `o:${o.name}`, name: `${o.name}'s`, skin: o.skin, full: false });
        else if (!o.me) list.push({ key: `o:${o.name}`, name: `${o.name}'s`, skin: o.skin, full: true });
        const keep = new Set();
        for (const o of list) {
            const id = `${o.key}|${o.skin}|${o.full}`;
            keep.add(id);
            if (otters.has(id)) continue;
            const at = otterSpot(o.key);
            const flip = midX(at[1]) < at[0];               // (the pictures face right: on the east bank they turn round)
            const el = h('span', { class: `rv-otter ${flip ? 'is-flip' : ''} ${o.full ? 'is-full' : ''}`.trim(), title: o.full ? `${o.name} otter: its basket is full` : `${o.name} otter, fishing` },
                o.full ? strip(`otter-walk-${o.skin}`, 4, [16, 14], 99999) : strip(`otter-fish-${o.skin}`, 4, [24, 16], 380),
                h('span', { class: 'rv-otter-name' }, o.key === 'me' ? 'Your otter' : `${o.name} otter`));
            otters.set(id, { off: world().pin([at[0] + (flip ? -4 : 4), at[1] - 4], el, { under: at[1] }) });
        }
        for (const [id, o] of otters) if (!keep.has(id)) { o.off(); otters.delete(id); }
    }
    async function look() {
        clearTimeout(lookTimer);
        if (!here) return;
        try {
            const [r] = await store.request([{ type: 'otterLook' }]);
            if (r?.result && here) { others = r.result.otters || []; drawOtters(); }
        } catch { /* not reached: asked again in a while */ }
        if (here) lookTimer = setTimeout(look, LOOK_MS);
    }

    // ---- the beaver dam: a tap helps the beavers (no menu): what they share, or how long they are busy
    let damBusy = false;
    async function dam() {
        const p = SCENES.river.places.dam;
        const over = [p.label[0], p.label[1] - 6];
        const left = damNext(store.save) - now();
        if (left > 0) { world().bubble(over, [h('span', null, `The beavers are busy: ${timeLeft(left)}`)], { ms: 2500 }); return; }
        if (damBusy) return;
        damBusy = true;
        try {
            const r = await ui.ask({ type: 'damTap' });
            const c = r?.cards?.[0] && store.save.cards[r.cards[0].uid];
            if (c) world().bubble(over, [h('span', null, 'The beavers share:'), h('span', { title: CARDS[c.id].name }, pix(`assets/art/${c.id}.png`, CARDS[c.id].name, 'loot-art'), ` ${CARDS[c.id].name}`)], { ms: 4000 });
        } finally { damBusy = false; }
    }

    // ---- the otters' basket: a tap takes what is in it (no menu), or says there is nothing yet
    let basketBusy = false;
    async function basket() {
        const p = SCENES.river.places.basket;
        const over = [p.label[0], p.label[1] - 6];
        const s = store.save;
        if (!basketOf(s, now()).n) { world().bubble(over, [h('span', null, 'Nothing yet')], { ms: 3000 }); return; }
        if (basketBusy) return;
        basketBusy = true;
        try {
            const r = await ui.ask({ type: 'otterBasket' });
            if (!r) return;
            // every catch as its card (the rarest first), then the packs
            const got = (r.cards || []).map((c) => store.save.cards[c.uid]).filter(Boolean)
                .sort((a, b) => RANK.indexOf(CARDS[b.id].rarity) - RANK.indexOf(CARDS[a.id].rarity) || CARDS[a.id].name.localeCompare(CARDS[b.id].name));
            const packs = Object.entries(r.packs || {});
            const close = ui.modal(h('div', { class: 'rv-basket' },
                h('h2', { class: 'head head--win' }, `The otters' basket: ${num(r.n)}`),
                h('div', { class: 'grid rv-basket-grid' },
                    got.map((c) => cardEl(c)),
                    packs.map(([pk, n]) => h('div', { class: 'river-gift', title: packName(pk) }, packImg(pk, 'river-gift-pack'), h('b', null, n > 1 ? `${packName(pk)} x${n}` : packName(pk))))),
                button('OK', () => close(), { cls: 'btn--go' })),
            { cls: 'sheet--wide' });
            drawBasket();
        } finally { basketBusy = false; }
    }

    // the basket by the otters' house: empty, some in it, full
    function drawBasket() {
        const b = basketOf(store.save, now());
        const p = SCENES.river.places.basket;
        if (p) world().setSprite('basket', `basket-${b.full ? 2 : b.n ? 1 : 0}${p.sprite.endsWith('-winter') ? '-winter' : ''}`);
    }

    function refresh() {
        if (!here) return;
        drawBasket();
        drawRun();
        drawBottle();
        drawDig();
        drawOtters();
    }

    return {
        setHere(yes) {
            if (yes === here) return;
            here = yes;
            clear();
            clearTimeout(lookTimer);
            if (here) { refresh(); look(); }
        },
        refresh,
        dam,
        basket,
        stop() { here = false; clear(); clearTimeout(lookTimer); },
    };
}
