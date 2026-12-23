// The Mountains' stands by the mine (the rules: js/game/minework.js): the smelter (ore, sand and clay into ingots, glass
// and bricks), the tool shed (supplies for the mine), the order board (three orders a day) and the scrap cart (any
// material, for a quarter of its worth). Each row reads as the River's campfire: what it takes (cards, held/needed),
// the button, what it makes.
import { T } from '../../data/tuning.js';
import { CARDS } from '../../data/cards.js';
import { heldOf } from '../../game/cards.js';
import { miningInfo } from '../../game/mine.js';
import { smeltPrice, kitPrice, affordable, kitOf, KIT_KINDS, KIT_NAMES, boardOrders, rerollCost, scrapPrice } from '../../game/minework.js';
import { dateKey } from '../platform.js';
import { designEl } from '../card.js';
import { h, button, icon, pix, num } from '../dom.js';
import { packImg, packName } from './packs.js';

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
/** One recipe row: what it takes, a button for one and one for as many as can be paid, and what it makes. */
function recipeRow(s, needs, can, one, all, made) {
    return h('div', { class: `cook-row ${can ? 'is-ok' : ''}`.trim() },
        h('div', { class: 'cook-main' }, needsEl(s, needs),
            h('div', { class: 'cook-go-box mtn-go' },
                button(one[0], one[1], { cls: 'btn--go cook-go', disabled: !can }),
                can > 1 ? button(all[0], all[1], { cls: 'cook-go' }) : null)),
        h('div', { class: 'cook-dish' }, made));
}

/** The smelter: each ingot (glass, brick) a row. */
export function smelterScreen(ui) {
    const s = ui.store.save;
    return {
        el: h('section', { class: 'screen mtn-smelter' },
            h('p', { class: 'mtn-lead' }, 'Ore, sand and clay in, coal to burn. What comes out stacks like any material: the order board wants it, and so does the tool shed.'),
            h('div', { class: 'cook-list' }, Object.keys(M().smelt).map((id) => {
                const can = affordable(s, (n) => smeltPrice(id, n), M().smeltMost);
                return recipeRow(s, smeltPrice(id).needs, can,
                    ['Smelt', () => { ui.act({ type: 'smelt', item: id, n: 1 }); }],
                    [`All (${can})`, () => { ui.act({ type: 'smelt', item: id, n: can }); }],
                    thing(s, id, heldOf(s, id) ? `You have ${num(heldOf(s, id))}` : ''));
            }))),
    };
}

/** What a supply does, in a line. */
export function kitSays(kind) {
    const k = M().kit[kind];
    return {
        support: `Hits on rock within ${k.r} cells count ×${k.times}, for everybody`,
        lantern: `Lights ${k.r} cells, and shows the rock ${k.see} cells round it`,
        rail: `Walk ×${k.speed} on them. ${k.makes} a make`,
        dynamite: `Breaks the rock up to ${Math.floor(k.r)} cells round where it goes: its finds are yours`,
    }[kind];
}
/** A supply as a tile: its picture, name, what it does, how many are held. */
export function kitEl(s, kind, note) {
    return h('div', { class: 'mtn-kit' },
        pix(`assets/mine/kit-${kind}.png`, KIT_NAMES[kind], 'mtn-kit-pic'),
        h('b', null, KIT_NAMES[kind]),
        h('span', { class: 'mtn-kit-says' }, kitSays(kind)),
        h('span', { class: 'mtn-kit-n' }, note ?? `You have ${num(kitOf(s)[kind])}`));
}

/** The tool shed: each supply a row. They are put down in the mine (its bar at the bottom), gone when the mine is new. */
export function toolshedScreen(ui) {
    const s = ui.store.save;
    return {
        el: h('section', { class: 'screen mtn-shed' },
            h('p', { class: 'mtn-lead' }, 'Supplies for the mine. Put them down from the bar in the mine: they help everybody digging today, and go with the mine at midnight (UTC).'),
            h('div', { class: 'cook-list' }, KIT_KINDS.map((kind) => {
                const can = affordable(s, (n) => kitPrice(kind, n), M().kitMost);
                return recipeRow(s, kitPrice(kind).needs, can,
                    ['Make', () => { ui.act({ type: 'kitMake', kind, n: 1 }); }],
                    [`All (${can})`, () => { ui.act({ type: 'kitMake', kind, n: can }); }],
                    kitEl(s, kind));
            }))),
    };
}

/** The order board: the day's three orders, each with what it takes, what it pays, Deliver and Another. */
export function ordersScreen(ui) {
    const s = ui.store.save;
    const day = dateKey();
    const list = boardOrders(s, day);
    const cost = rerollCost(s, day);
    return {
        el: h('section', { class: 'screen mtn-orders' },
            h('p', { class: 'mtn-lead' }, `Three orders a day, sized by your Mining level (${miningInfo(s.mining.xp).level}). New ones at midnight (UTC), with the mine.`),
            h('div', { class: 'mtn-order-list' }, list.map((o) => {
                const ok = Object.entries(o.needs).every(([id, n]) => heldOf(s, id) >= n);
                return h('div', { class: `mtn-order ${o.done ? 'is-done' : ok ? 'is-ok' : ''}`.trim() },
                    h('div', { class: 'mtn-order-head' }, h('b', null, o.name), o.done ? h('span', { class: 'mtn-order-done' }, 'Delivered') : null),
                    needsEl(s, o.needs),
                    h('div', { class: 'mtn-order-pay' },
                        h('span', null, coins(o.coins)), h('span', null, `+${num(o.xp)} Mining XP`),
                        o.pack ? h('span', { class: 'mtn-order-pack' }, packImg(o.pack, 'mtn-pack-pic'), packName(o.pack)) : null),
                    o.done ? null : h('div', { class: 'mtn-order-go' },
                        button('Deliver', () => { ui.act({ type: 'orderFill', slot: o.slot }); }, { cls: 'btn--go', disabled: !ok }),
                        button(cost ? ['Another ', ...coins(cost)] : 'Another (free today)', () => { ui.act({ type: 'orderReroll', slot: o.slot }); },
                            { disabled: s.coins < cost })));
            }))),
    };
}

/** The scrap cart: every material held, dearest first, with what one fetches, Sell 1 and Sell all. */
export function cartScreen(ui) {
    const s = ui.store.save;
    const ids = Object.keys(s.stacks || {}).filter((id) => s.stacks[id] > 0 && scrapPrice(id) > 0)
        .sort((a, b) => scrapPrice(b) - scrapPrice(a) || CARDS[a].name.localeCompare(CARDS[b].name));
    const junk = ids.filter((id) => CARDS[id].rarity === 'junk');
    const junkCoins = junk.reduce((a, id) => a + scrapPrice(id) * s.stacks[id], 0);
    return {
        el: h('section', { class: 'screen mtn-cart' },
            h('p', { class: 'mtn-lead' }, `Any material, for a quarter of its Market worth. The order board and the Market pay better.`),
            junk.length > 1 ? h('div', { class: 'mtn-cart-all' }, button(['Sell all Common for ', ...coins(junkCoins)], async () => {
                for (const id of junk) await ui.act({ type: 'scrapSell', id, n: Math.min(M().scrapMost, s.stacks[id]) });
            })) : null,
            ids.length ? h('div', { class: 'mtn-cart-grid' }, ids.map((id) => {
                const n = s.stacks[id];
                return h('div', { class: 'mtn-cart-item' }, thing(s, id, `×${num(n)}`),
                    h('span', { class: 'mtn-cart-each' }, coins(scrapPrice(id)), ' each'),
                    h('div', { class: 'mtn-cart-go' },
                        button('Sell 1', () => { ui.act({ type: 'scrapSell', id, n: 1 }); }),
                        n > 1 ? button(['All ', ...coins(scrapPrice(id) * Math.min(n, M().scrapMost))], () => { ui.act({ type: 'scrapSell', id, n: Math.min(n, M().scrapMost) }); }, { cls: 'btn--go' }) : null));
            })) : h('p', { class: 'none' }, 'You have no materials to sell.')),
    };
}
