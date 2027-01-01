// The Mountains' stands by the mine (the rules: js/game/minework.js): the smelter (ore, sand and clay into ingots, glass
// and bricks), the tool shed (supplies for the mine), the order board (three orders a day) and the cart (any
// material, for a quarter of its worth). The cards read as everywhere else: held/needed on what a recipe takes (the
// River's campfire), x held on a card, supplies drawn as cards (the fishing shop's bait), the cart as the shop's Sell tab.
import { T } from '../../data/tuning.js';
import { CARDS } from '../../data/cards.js';
import { heldOf } from '../../game/cards.js';
import { smeltPrice, kitPrice, affordable, kitOf, SUPPLIES, KIT_NAMES, boardOrders, rerollCost, scrapPrice, blastSize } from '../../game/minework.js';
import { DEEP_ITEMS } from '../../game/mineitems.js';
import { orderPlayerXp } from '../../game/levelups.js';
import { PICK_IDS, pickOf, pickPrice, pickBefore, pickHeld, pickLevelOk, pickWhy } from '../../game/pickaxes.js';
import { STONE, heldStone, stoneNext, stoneWhy, stoneMax, stoneFloor, stoneTimes } from '../../game/fortune.js';
import { GEODES, geodeCutOf } from '../../game/forage.js';
import { dateKey, now } from '../platform.js';
import { designEl, cardEl, gearEl } from '../card.js';
import { h, button, icon, num } from '../dom.js';
import { giftEl } from '../bonus.js';
import { mineXpFloat } from '../xpfloat.js';
import { miningLevelToast } from '../levelup.js';
import { workScreen, workSlot, workNeeds, affordableN } from '../work.js';
import { lockTag } from '../locks.js';
import { offFor } from '../../data/features.js';
import { t } from '../../lang/index.js';

const wait = (ms) => new Promise((r) => setTimeout(r, matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : ms));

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
const smeltSt = { pick: null, n: 1, just: null };      // (the thing picked and how many, kept while the game is open)
/** Whether a player knows a thing: found once (in the index), or held. */
const known = (s, id) => !!s.index[id] || heldOf(s, id) > 0;
/** The smelter: only what the player knows how to make (every thing that goes in found once; the rest shows up as it
 *  is found). The furnace burns while there is coal. */
export function smelterScreen(ui) {
    return workScreen(ui, {
        // (the verb: 'Smelt' alone is a fish's name, js/lang/es/names.js)
        st: smeltSt, cls: 'mtn-smelter', verb: () => t('Smelt', null, 'smelter'), most: M().smeltMost, none: 'Bring ore and coal from the mine.',
        ids: (s) => Object.keys(M().smelt).filter((id) => Object.keys(M().smelt[id]).every((k) => known(s, k))),
        price: smeltPrice,
        // (the moment plays first: the move draws the window anew)
        go: async (item, n) => { await wait(600); return ui.act({ type: 'smelt', item, n }); },
        card: (s, id) => thing(s, id, heldOf(s, id) ? `x${num(heldOf(s, id))}` : ''),
        work: (s, id, hot) => {
            const coal = heldOf(s, 'coal') > 0;
            return h('div', { class: `work-pic smelt-fire ${hot ? 'is-hot' : coal ? '' : 'is-cold'}`.trim(), role: 'img', 'aria-label': coal ? 'The furnace, burning' : 'The furnace, cold' });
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
        dynamite: [`Breaks up to ${blastSize() - 1} rocks`, `Hardness ${k.hard}`],          // (the pickaxes' word: pickLines)
        // the deep floors' items (js/game/mineitems.js)
        flare: ['Shows the way down', 'To all on the floor'],
        ladder: ['Down to your deepest', 'Floor of today'],
        drill: [`Digs ${k.length} cells`, 'The way you face'],
        tonic: [`Swings x${k.times}`, `For ${Math.round(k.ms / 60000)} min`],
        bell: ['Shows chests, geodes', `Fossils: ${Math.round(k.ms / 1000)} s`],
        brew: [`1 rock in ${Math.round(100 / k.pct)}: finds x2`, `For ${Math.round(k.ms / 60000)} min`],
        warp: ['Back to the rope', 'At once'],
        charge: [`Breaks up to ${blastSize('charge') - 1} rocks`, `Hardness ${k.hard}`],
    }[kind];
}
/** What a supply does, in a line (the wiki). */
export function kitSays(kind) {
    const k = M().kit[kind];
    return {
        support: `Hits on rock within ${k.r} cells count x${k.times}, for everybody`,
        lantern: `Lights ${k.r} cells, and shows the rock ${k.see} cells round it`,
        rail: `Walk x${k.speed} on them. ${k.makes} a make`,
        dynamite: `Breaks the rock up to ${Math.floor(k.r)} cells round where it goes, up to hardness ${k.hard}: its finds are yours`,
        flare: 'Shows today\'s way down on your floor, to everybody on it',
        ladder: 'Climbs straight down to the deepest floor you reached today',
        drill: `Digs a straight tunnel ${k.length} cells long, the way you face: its finds are yours`,
        tonic: `Your swings count x${k.times} for ${Math.round(k.ms / 60000)} minutes`,
        bell: `For ${Math.round(k.ms / 1000)} seconds, every chest, geode and fossil on your floor shows through the rock`,
        brew: `For ${Math.round(k.ms / 60000)} minutes, 1 rock in ${Math.round(100 / k.pct)} you break gives its finds twice`,
        warp: 'Takes you back to your floor\'s rope at once',
        charge: `Breaks the rock up to ${Math.floor(k.r)} cells round where it goes, up to hardness ${k.hard}: its finds are yours`,
    }[kind];
}
export const kitCard = (s, kind, count) => gearEl({ id: kind, name: KIT_NAMES[kind], rarity: M().kit[kind].rarity, lines: kitLines(kind), count });

/** A pickaxe as a card (as the supplies): its picture (its head of its metal), its rarity, what a swing counts and its
 *  hardness (the rock it breaks in full: T.mining.hardness). */
export const pickLines = (id) => [`Hits x${T.pickaxes.tiers[id].power}`, `Hardness ${T.pickaxes.tiers[id].hardness}`];
export const pickCard = (id, count = '') => { const p = T.pickaxes.tiers[id]; return gearEl({ id: `pick_${id}`, name: p.name, rarity: p.rarity, lines: pickLines(id), count }); };
const PICKS = PICK_IDS.slice(1);                       // (the ones made: the Wooden Pickaxe is everybody's)
const isPick = (id) => PICKS.includes(id);
/** What making a pickaxe takes, as cards: the pickaxe it is made from (held/1), then its cards (held/needed). Its coins
 *  are on the button. */
function pickIns(s, id) {
    const before = pickBefore(id), has = pickHeld(s, before) ? 1 : 0;
    return [workSlot(!!has, pickCard(before, `${has}/1`)), ...workNeeds(s, pickPrice(id).needs)];
}
/** The button's words for a pickaxe: In use, Owned (it went into the one in use), Locked (its Mining level), or Make with its coins.
 *  (Owned and Locked said of a pickaxe: in Spanish not as of a card or a rod) */
function pickVerb(s, id) {
    if (pickOf(s).id === id) return 'In use';
    if (pickHeld(s, id)) return t('Owned', null, 'pick');
    if (!pickLevelOk(s, id)) return t('Locked', null, 'pick');
    return [t('Make', null, 'shed'), h('span', { class: 'cook-price' }, icon('coin', 'Coins'), num(pickPrice(id).coins))];
}

/** The Fortune Stone (js/game/fortune.js) as the shed shows it: the one held (its card: +level, number), or the one
 *  to make, +1 (no number yet). `next`: as it will be after its next step. */
function stoneCard(s, next = false) {
    const held = heldStone(s), to = stoneNext(s)?.to;
    const card = held ? (next && to ? { ...held, u: to } : held) : { id: STONE, n: 0, q: {}, xp: 0, u: 1 };
    return cardEl(card, { cls: next && to ? 'up-next' : '' });
}
/** What the Stone's next step takes, as cards: the Stone held (1/1: it goes up, it is not used up), then the step's
 *  cards (held/needed). Its coins are on the button. At the top: the Stone alone. */
function stoneIns(s) {
    const held = heldStone(s), next = stoneNext(s);
    return [...(held ? [workSlot(true, h('div', { class: 'stone-held' }, cardEl(held)))] : []), ...(next ? workNeeds(s, next.needs) : [])];
}
/** The button's words for the Stone: Make with its coins, Upgrade to +n with its coins (as the Forge's), or its top. */
function stoneVerb(s) {
    const next = stoneNext(s);
    if (!next) return `+${stoneMax()}`;
    const price = h('span', { class: 'cook-price' }, icon('coin', 'Coins'), num(next.coins));
    return next.to === 1 ? [t('Make', null, 'shed'), price] : [price, ` ${t('Upgrade to +{n}', { n: next.to })}`];
}
/** Under the button: what the next step gives (a Stone at the top: that it is at its highest). */
function stoneAfter(s) {
    const next = stoneNext(s);
    if (!next) return h('p', { class: 'up-max' }, t('At its highest: +{n}', { n: stoneMax() }));
    const f = stoneFloor(next.to);
    return h('p', { class: 'stone-next' }, t('+{n}: floor {n2} finds x{n3}', { n: next.to, n2: f, n3: stoneTimes(next.to, f, pickOf(s).id) }));
}
const isStone = (id) => id === STONE;

/** A card of the shed's: a supply (x held), a pickaxe (x1: the one in use), the Fortune Stone. */
const shedCard = (s, id) => (isStone(id) ? stoneCard(s, true) : isPick(id) ? pickCard(id, pickOf(s).id === id ? 'x1' : '') : kitCard(s, id, kitOf(s)[id] ? `x${num(kitOf(s)[id])}` : ''));
/** The Stone's rack: shown once a Fortune Shard was found (or a Stone is held), as the deep items are once their find is
 *  known; hidden while its switch is off. */
const stoneShown = (s) => !offFor({ type: 'stoneMake' }) && (known(s, 'fortune_shard') || !!heldStone(s));

const shedSt = { pick: null, n: 1, just: null };
/** The deep floors' items the shed shows (js/game/mineitems.js), on a rack of their own under the supplies: those whose
 *  find of a floor below (the first thing each takes) is known, as the smelter shows its recipes. */
const deepItems = (s) => DEEP_ITEMS.filter((k) => known(s, Object.keys(M().kit[k].needs)[0]));
/** The tool shed: the smelter's window in the shed's wood (the bench in the middle, a lantern lighting it). Its supplies
 *  are put down in the mine (its bar at the bottom), gone when the mine is new. Under the supplies' rack, the pickaxes'
 *  (js/game/pickaxes.js): each made from the one before, the one held marked x1, those of a Mining level not reached
 *  padlocked. Under them, the Fortune Stone's (js/game/fortune.js): made, then raised a step at a time. */
export function toolshedScreen(ui) {
    return workScreen(ui, {
        st: shedSt, cls: 'mtn-shed', none: '',
        verb: (s, id) => (isStone(id) ? stoneVerb(s) : isPick(id) ? pickVerb(s, id) : t('Make', null, 'shed')),     // ('Make' alone: other places' own words)
        most: (id) => (isPick(id) || isStone(id) ? 1 : M().kitMost),
        ids: (s) => [...SUPPLIES, ...deepItems(s), ...(offFor({ type: 'pickMake' }) ? [] : PICKS), ...(stoneShown(s) ? [STONE] : [])],         // (the pickaxes' switch off: their rack hidden)
        rows: (s) => [SUPPLIES, ...(deepItems(s).length ? [deepItems(s)] : []), ...(offFor({ type: 'pickMake' }) ? [] : [PICKS]), ...(stoneShown(s) ? [[STONE]] : [])],
        ins: (s, id, n) => (isStone(id) ? stoneIns(s) : isPick(id) ? pickIns(s, id) : workNeeds(s, kitPrice(id, n).needs)),
        can: (s, id) => (isStone(id) ? (stoneWhy(s) ? 0 : 1) : isPick(id) ? (pickWhy(s, id) ? 0 : 1) : affordableN(s, (n) => kitPrice(id, n), M().kitMost)),
        // (the Stone made is a numbered card: the server's move, js/game/ops.js stoneMake)
        go: async (id, n) => { await wait(600); return isStone(id) ? ui.ask({ type: 'stoneMake' }) : ui.act(isPick(id) ? { type: 'pickMake', pick: id } : { type: 'kitMake', kind: id, n }); },
        card: shedCard,
        after: (s, id) => (isStone(id) ? stoneAfter(s) : null),
        pickCard: (s, id) => (isStone(id) ? stoneCard(s) : !isPick(id) || pickLevelOk(s, id) ? shedCard(s, id) : h('span', { class: 'work-locked' }, shedCard(s, id), lockTag('mining', T.pickaxes.tiers[id].level))),
        work: (s, id, hot) => h('div', { class: `work-pic smelt-fire shed-bench ${hot ? 'is-hot' : ''}`.trim(), role: 'img', 'aria-label': 'The workbench' }),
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
                return h('div', { class: `mtn-order ${o.gift?.packs ? 'has-pack' : ''} ${o.done ? 'is-done' : ok ? 'is-ok' : ''}`.replace(/\s+/g, ' ').trim(), data: { slot: String(o.slot) } },
                    // (who asks: a trade, said as a person; 'Jeweler' alone is the Plaza's shop)
                    h('div', { class: 'mtn-order-head' }, h('b', null, t(o.name, null, 'order')), o.done ? h('span', { class: 'mtn-order-done' }, 'Delivered') : null),
                    needsEl(s, o.needs),
                    h('div', { class: 'mtn-order-pay' },
                        h('span', null, coins(o.coins)), h('span', null, icon('mxp', 'Mining XP'), ` +${num(o.xp)}`),
                        // (and the player's own XP: B37, js/game/levelups.js)
                        h('span', null, icon('pxp', 'XP'), ` +${num(orderPlayerXp(s))}`),
                        giftEl(o.gift)),
                    o.done ? null : h('div', { class: 'mtn-order-go' },
                        button('Deliver', async () => {
                            const res = await ui.act({ type: 'orderFill', slot: o.slot, id: o.id });
                            if (!res || res.error) return;
                            if (res.levelUp) ui.toast(miningLevelToast(res.level, res.rewards));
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
                            s.stacks[id] > 1 ? button([t('Sell', null, 'cart'), ...coins(scrapPrice(id) * most(id))], () => { ui.act({ type: 'scrapSell', id, n: most(id) }); }, { cls: 'btn--go' }) : null))))),
            ] : h('p', { class: 'plain' }, 'No materials yet: dig some in the mine.')),
    };
}

/** The geode cutter: a Geode on its stone in the middle, the one to open on its left (held/1), what came out of the
 *  last one on its right; Open, for its coins. Opening: the hammer comes down, the geode splits, out comes the card.
 *  A Small Geode (a Mining level's) is cut the same way, at its own price: with both held, a rack under the plate picks
 *  which (the furnace's picks, js/ui/work.js); the Geode first. */
let geodeGot = null;           // { id, n, at }: what the last one held, how many (shown on the right while the window is open)
let geodeHit = 0;              // when the hammer came down (the window is drawn anew when the server answers: it stays split)
let geodePick = null;          // the kind picked on the rack: kept while one of it is held
export function geodesScreen(ui) {
    const el = h('section', { class: 'screen work mtn-geodes' });
    let busy = false;
    function draw() {
        const s = ui.store.save;
        const held = GEODES.filter((g) => heldOf(s, g) > 0 && geodeCutOf(g));
        const id = held.includes(geodePick) ? geodePick : held[0] || 'geode';
        const price = geodeCutOf(id).coins;
        const have = heldOf(s, id);
        const can = have > 0 && s.coins >= price;
        const block = h('div', { class: `work-pic smelt-fire geode-block ${Date.now() - geodeHit < 600 ? 'is-hot' : ''}`.trim(), role: 'img', 'aria-label': 'A geode on the cutting stone' });
        const ins = h('div', { class: 'work-in', style: { '--n': 1 } },
            h('div', { class: `work-need ${have ? 'is-ok' : ''}`.trim() }, thing(s, id, `${num(have)}/1`)));
        const just = geodeGot && Date.now() - geodeGot.at < 2500;
        const out = h('div', { class: `work-out ${just ? 'is-new' : ''}`.trim() },
            // (on it, how many are held now and how many that one gave: "x4 +1", the owner, 2026-12-26)
            geodeGot ? h('div', { class: 'work-need is-ok' }, thing(s, geodeGot.id, `x${num(heldOf(s, geodeGot.id))} +${num(geodeGot.n)}`)) : h('div', { class: 'geode-none' }, '?'));
        const go = async () => {
            if (busy || !can) return;
            busy = true;
            geodeHit = Date.now();
            block.classList.add('is-hot');
            const wait = new Promise((r) => setTimeout(r, matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 650));
            const r = await ui.ask(id === 'geode' ? { type: 'openGeode' } : { type: 'openGeode', id });
            await wait;
            busy = false;
            const card = r?.cards?.[0];
            if (card) {
                geodeGot = { id: card.id, n: r.cards.length, at: Date.now() };
            }
            if (el.isConnected) draw(); else ui.refresh?.();         // (the window shown now is a newer one)
        };
        el.replaceChildren(
            h('div', { class: 'work-row' }, ins, h('i', { class: 'work-arrow', 'aria-hidden': 'true' }), block, h('i', { class: 'work-arrow', 'aria-hidden': 'true' }), out),
            h('div', { class: 'work-go' },
                h('b', { class: 'work-count geode-price' }, coins(price)),
                button('Open', go, { cls: 'btn--go btn--big', disabled: !can })),
            // (both kinds held: which one, x how many held)
            ...(held.length > 1 ? [h('div', { class: 'work-picks' }, held.map((pid) => h('button', {
                class: `work-pick ${pid === id ? 'is-on' : ''} ${s.coins >= geodeCutOf(pid).coins ? 'is-ok' : ''}`.trim(), type: 'button', 'aria-pressed': String(pid === id),
                onclick: () => { if (busy || geodePick === pid) return; geodePick = pid; draw(); },
            }, thing(s, pid, `x${num(heldOf(s, pid))}`))))] : []));
    }
    draw();
    // (it keeps itself up to date: a redraw made while the server answers would copy the find from before it, and be put
    // over this one once its pictures are in)
    return { el, inPlace: true, onSync() { if (!busy) draw(); } };
}
