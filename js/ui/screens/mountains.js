// The Mountains' stands by the mine (the rules: js/game/minework.js): the smelter (ore, sand and clay into ingots, glass
// and bricks), the tool shed (supplies for the mine), the order board (three orders a day) and the cart (any
// material, for a quarter of its worth). The cards read as everywhere else: held/needed on what a recipe takes (the
// River's campfire), x held on a card, supplies drawn as cards (the fishing shop's bait), the cart as the shop's Sell tab.
import { T } from '../../data/tuning.js';
import { CARDS } from '../../data/cards.js';
import { heldOf } from '../../game/cards.js';
import { smeltPrice, kitPrice, affordable, kitOf, KIT_KINDS, KIT_NAMES, boardOrders, rerollCost, scrapPrice, blastSize } from '../../game/minework.js';
import { dateKey, now } from '../platform.js';
import { designEl, cardEl, gearEl } from '../card.js';
import { h, button, icon, num } from '../dom.js';
import { packImg, packName } from './packs.js';
import { mineXpFloat } from '../xpfloat.js';

const M = () => T.mining;
const coins = (n) => [icon('coin', 'Coins'), ` ${num(n)}`];
const thing = (s, id, note) => designEl(CARDS[id], { found: !!s.index[id] || heldOf(s, id) > 0, named: true, note });
/** What a recipe takes, as cards with held/needed under each. */
function needsEl(s, needs) {
    const list = Object.entries(needs);
    return h('div', { class: 'cook-needs', style: { '--n': list.length } }, list.map(([id, n]) => {
        const have = heldOf(s, id);
        return h('div', { class: `cook-need ${have >= n ? 'is-ok' : ''}`.trim() }, thing(s, id, `${num(have)}/${num(n)}`));
    }));
}
/** A stand's window (the smelter, the tool shed): its work place in the middle (`work`: the furnace, the bench), what goes
 *  in on its left and what comes out on its right; how many and the button under it; the things it makes as small
 *  cards below (one picked). Making: the cards go in, the work place blazes, out comes the stack. */
function workScreen(ui, w) {
    const s = ui.store.save;
    const ids = w.ids(s);
    const most = (id) => affordable(s, (n) => w.price(id, n), w.most);
    if (!ids.includes(w.st.pick)) w.st.pick = ids.find((id) => most(id) > 0) || ids[0];
    const el = h('section', { class: `screen ${w.cls}` });
    let busy = false;
    function draw() {
        if (!ids.length) {
            el.replaceChildren(h('div', { class: 'smelt-forge smelt-forge--none' }, w.work(s, false),
                h('p', { class: 'plain' }, w.none)));
            return;
        }
        const st = w.st;
        const id = st.pick;
        const can = most(id);
        const n = Math.max(1, Math.min(st.n, Math.max(can, 1)));
        const needs = w.price(id, n).needs;
        const fire = w.work(s, true);
        const ins = h('div', { class: 'cook-needs smelt-in', style: { '--n': Object.keys(needs).length } }, Object.entries(needs).map(([nid, k]) => {
            const have = heldOf(s, nid);
            return h('div', { class: `cook-need ${have >= k ? 'is-ok' : ''}`.trim() }, thing(s, nid, `${num(have)}/${num(k)}`));
        }));
        const just = st.just && st.just.id === id && Date.now() - st.just.at < 2500 ? st.just : null;
        st.just = null;
        const out = h('div', { class: `cook-needs smelt-out ${just ? 'is-new' : ''}`.trim(), style: { '--n': 1 } }, h('div', { class: 'cook-need is-ok' }, w.card(s, id)));
        const step = (d) => { st.n = Math.max(1, Math.min(w.most, n + d)); draw(); };
        const go = async () => {
            if (busy || !can) return;
            busy = true;
            el.classList.add('is-smelting');
            fire.classList.add('is-hot');
            await new Promise((r) => setTimeout(r, matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 650));
            st.just = { id, n, at: Date.now() };
            const res = await ui.act(w.op(id, n));
            busy = false;
            el.classList.remove('is-smelting');
            if (!res || res.error) { st.just = null; draw(); }
        };
        el.replaceChildren(
            h('div', { class: 'smelt-forge' }, ins, h('i', { class: 'smelt-arrow', 'aria-hidden': 'true' }), fire, h('i', { class: 'smelt-arrow', 'aria-hidden': 'true' }), out),
            h('div', { class: 'smelt-go' },
                h('div', { class: 'smelt-n' },
                    button('-', () => step(-1), { cls: 'smelt-step', disabled: n <= 1 }),
                    h('b', { class: 'smelt-count' }, `x${n}`),
                    button('+', () => step(1), { cls: 'smelt-step', disabled: n >= Math.max(can, 1) }),
                    button(`Most (${num(can)})`, () => { st.n = Math.max(can, 1); draw(); }, { disabled: can <= 1 || n === can })),
                button(w.verb, go, { cls: 'btn--go btn--big', disabled: !can })),
            ids.length > 1 ? h('div', { class: 'smelt-picks' }, ids.map((pid) => {
                return h('button', { class: `smelt-pick ${pid === id ? 'is-on' : ''} ${most(pid) > 0 ? 'is-ok' : ''}`.trim(), type: 'button', 'aria-pressed': String(pid === id),
                    onclick: () => { if (st.pick !== pid) { st.pick = pid; st.n = 1; draw(); } } }, w.card(s, pid));
            })) : null);
    }
    draw();
    return { el };
}

const smeltSt = { pick: null, n: 1, just: null };      // (the thing picked and how many, kept while the game is open)
/** The smelter: only what the player knows how to make (every thing that goes in found once; the rest shows up as it
 *  is found). The furnace burns while there is coal. */
export function smelterScreen(ui) {
    const known = (s, id) => !!s.index[id] || heldOf(s, id) > 0;
    return workScreen(ui, {
        st: smeltSt, cls: 'mtn-smelter', verb: 'Smelt', most: M().smeltMost, none: 'Bring ore and coal from the mine.',
        ids: (s) => Object.keys(M().smelt).filter((id) => Object.keys(M().smelt[id]).every((k) => known(s, k))),
        price: smeltPrice,
        op: (item, n) => ({ type: 'smelt', item, n }),
        card: (s, id) => thing(s, id, heldOf(s, id) ? `x${num(heldOf(s, id))}` : ''),
        work: (s) => {
            const coal = heldOf(s, 'coal') > 0;
            return h('div', { class: `smelt-fire ${coal ? '' : 'is-cold'}`.trim(), role: 'img', 'aria-label': coal ? 'The furnace, burning' : 'The furnace, cold' });
        },
    });
}

/** A supply as a card (as the fishing shop's bait): its picture, its rarity, what it does in two short lines. */
export function kitLines(kind) {
    const k = M().kit[kind];
    return {
        support: [`Hits x${k.times}`, `${k.r} cells round`],
        lantern: [`Light ${k.r} cells`, `Shows rock ${k.see} off`],
        rail: [`Walk x${k.speed}`, `${k.makes} a make`],
        dynamite: [`Breaks ${blastSize()} rocks`, 'Its finds are yours'],
    }[kind];
}
/** What a supply does, in a line (the wiki). */
export function kitSays(kind) {
    const k = M().kit[kind];
    return {
        support: `Hits on rock within ${k.r} cells count x${k.times}, for everybody`,
        lantern: `Lights ${k.r} cells, and shows the rock ${k.see} cells round it`,
        rail: `Walk x${k.speed} on them. ${k.makes} a make`,
        dynamite: `Breaks the rock up to ${Math.floor(k.r)} cells round where it goes: its finds are yours`,
    }[kind];
}
export const kitCard = (s, kind, count) => gearEl({ id: kind, name: KIT_NAMES[kind], rarity: M().kit[kind].rarity, lines: kitLines(kind), count });

const shedSt = { pick: null, n: 1, just: null };
/** The tool shed: the smelter's window in the shed's wood (the bench in the middle, a lantern lighting it). Its supplies
 *  are put down in the mine (its bar at the bottom), gone when the mine is new. */
export function toolshedScreen(ui) {
    return workScreen(ui, {
        st: shedSt, cls: 'mtn-shed', verb: 'Make', most: M().kitMost, none: '',
        ids: () => KIT_KINDS,
        price: kitPrice,
        op: (kind, n) => ({ type: 'kitMake', kind, n }),
        card: (s, kind) => { const held = kitOf(s)[kind]; return kitCard(s, kind, held ? `x${num(held)}` : ''); },
        work: () => h('div', { class: 'smelt-fire shed-bench', role: 'img', 'aria-label': 'The workbench' }),
    });
}

/** The order board: the day's three orders, each with what it takes, what it pays, Deliver and Replace; over them the time to new ones. */
export function ordersScreen(ui) {
    const s = ui.store.save;
    const day = dateKey();
    const list = boardOrders(s, day);
    const cost = rerollCost(s, day);
    // the time to the day's change (UTC midnight, with the mine), counting down; at 0 the new orders
    const resetAt = Date.parse(`${day}T00:00:00Z`) + 86400000;
    const hms = (ms) => { const x = Math.max(0, Math.ceil(ms / 1000)); return [Math.floor(x / 3600), Math.floor(x / 60) % 60, x % 60].map((v, i) => (i ? String(v).padStart(2, '0') : String(v))).join(':'); };
    const left = h('b', { class: 'mtn-reset-time' }, hms(resetAt - now()));
    return {
        onTick() { if (now() >= resetAt) ui.refresh(); else left.textContent = hms(resetAt - now()); },
        el: h('section', { class: 'screen mtn-orders' },
            h('div', { class: 'mtn-reset' }, 'New orders in ', left),
            h('div', { class: 'mtn-order-list' }, list.map((o) => {
                const ok = Object.entries(o.needs).every(([id, n]) => heldOf(s, id) >= n);
                return h('div', { class: `mtn-order ${o.pack ? 'has-pack' : ''} ${o.done ? 'is-done' : ok ? 'is-ok' : ''}`.replace(/\s+/g, ' ').trim(), data: { slot: String(o.slot) } },
                    h('div', { class: 'mtn-order-head' }, h('b', null, o.name), o.done ? h('span', { class: 'mtn-order-done' }, 'Delivered') : null),
                    needsEl(s, o.needs),
                    h('div', { class: 'mtn-order-pay' },
                        h('span', null, coins(o.coins)), h('span', null, icon('mxp', 'Mining XP'), ` +${num(o.xp)}`),
                        o.pack ? h('span', { class: 'mtn-order-pack' }, packImg(o.pack, 'mtn-pack-pic'), packName(o.pack)) : null),
                    o.done ? null : h('div', { class: 'mtn-order-go' },
                        button('Deliver', async () => {
                            const res = await ui.act({ type: 'orderFill', slot: o.slot, id: o.id });
                            if (!res || res.error) return;
                            // (the Mining XP it paid floats up from its paper's pay, as the player's XP does under the level)
                            requestAnimationFrame(() => mineXpFloat(document.querySelector(`.mtn-order[data-slot="${o.slot}"]`), o.xp));
                        }, { cls: 'btn--go', disabled: !ok }),
                        button(cost ? ['Replace ', ...coins(cost)] : 'Replace (free today)', () => { ui.act({ type: 'orderReroll', slot: o.slot, id: o.id }); },
                            { disabled: s.coins < cost })));
            }))),
    };
}

/** The cart: every material held, dearest first, as the fishing shop's Sell tab (a card, x held, Sell). */
export function cartScreen(ui) {
    const s = ui.store.save;
    const ids = Object.keys(s.stacks || {}).filter((id) => s.stacks[id] > 0 && scrapPrice(id) > 0)
        .sort((a, b) => scrapPrice(b) - scrapPrice(a) || CARDS[a].name.localeCompare(CARDS[b].name));
    const most = (id) => Math.min(s.stacks[id], M().scrapMost);
    return {
        el: h('section', { class: 'screen mtn-cart' },
            ids.length ? [
                h('div', { class: 'grid shop-grid' }, ids.map((id) => h('div', { class: 'shop-cell', data: { card: id } },
                    h('div', { class: 'shop-item' }, cardEl({ id, n: 0, q: {}, xp: 0 }, { badge: `x${num(s.stacks[id])}` }),
                        h('div', { class: 'shop-under' },
                            button(['Sell 1', ...coins(scrapPrice(id))], () => { ui.act({ type: 'scrapSell', id, n: 1 }); }),
                            s.stacks[id] > 1 ? button(['Sell', ...coins(scrapPrice(id) * most(id))], () => { ui.act({ type: 'scrapSell', id, n: most(id) }); }, { cls: 'btn--go' }) : null))))),
            ] : h('p', { class: 'plain' }, 'No materials yet: dig some in the mine.')),
    };
}

/** The geode cutter: a Geode on its stone in the middle, the one to open on its left (held/1), what came out of the
 *  last one on its right; Open, for its coins. Opening: the hammer comes down, the geode splits, out comes the card. */
let geodeGot = null;           // { id, at }: what the last one held (shown on the right while the window is open)
let geodeHit = 0;              // when the hammer came down (the window is drawn anew when the server answers: it stays split)
export function geodesScreen(ui) {
    const el = h('section', { class: 'screen mtn-geodes' });
    let busy = false;
    function draw() {
        const s = ui.store.save;
        const price = M().geodeCut.coins;
        const have = heldOf(s, 'geode');
        const can = have > 0 && s.coins >= price;
        const block = h('div', { class: `smelt-fire geode-block ${Date.now() - geodeHit < 600 ? 'is-hot' : ''}`.trim(), role: 'img', 'aria-label': 'A geode on the cutting stone' });
        const ins = h('div', { class: 'cook-needs smelt-in', style: { '--n': 1 } },
            h('div', { class: `cook-need ${have ? 'is-ok' : ''}`.trim() }, thing(s, 'geode', `${num(have)}/1`)));
        const just = geodeGot && Date.now() - geodeGot.at < 2500;
        const out = h('div', { class: `cook-needs smelt-out ${just ? 'is-new' : ''}`.trim(), style: { '--n': 1 } },
            geodeGot ? h('div', { class: 'cook-need is-ok' }, thing(s, geodeGot.id, `x${num(heldOf(s, geodeGot.id))}`)) : h('div', { class: 'geode-none' }, '?'));
        const go = async () => {
            if (busy || !can) return;
            busy = true;
            geodeHit = Date.now();
            block.classList.add('is-hot');
            const wait = new Promise((r) => setTimeout(r, matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 650));
            const r = await ui.ask({ type: 'openGeode' });
            await wait;
            busy = false;
            const card = r?.cards?.[0];
            if (card) {
                geodeGot = { id: card.id, at: Date.now() };
                ui.toast(r.gem ? `A gem: ${CARDS[card.id].name}!` : `It broke into ${CARDS[card.id].name}.`);
            }
            if (el.isConnected) draw(); else ui.refresh?.();         // (the window shown now is a newer one)
        };
        el.replaceChildren(
            h('div', { class: 'smelt-forge' }, ins, h('i', { class: 'smelt-arrow', 'aria-hidden': 'true' }), block, h('i', { class: 'smelt-arrow', 'aria-hidden': 'true' }), out),
            h('div', { class: 'smelt-go' },
                h('b', { class: 'smelt-count geode-price' }, coins(price)),
                button('Open', go, { cls: 'btn--go btn--big', disabled: !can })),
            ...(have ? [] : [h('p', { class: 'plain geode-where' }, 'Geodes are dug up in the mine and shaken out of stones.')]));
    }
    draw();
    return { el };
}
