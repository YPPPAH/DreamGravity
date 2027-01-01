// The River's menus (fishing itself is on the bank: js/ui/waterfish.js). The mill is the River's fishing
// shop (js/ui/screens/fishing.js); the rod workshop beside the chest, where the fish run's rod parts become the
// Leaping Salmon Rod, and it the Stormcaller Rod, and that the Leviathan Rod. The otters' house (and its basket beside it): the fisher otters held, the one
// at work, its rod and its basket. Then the old fisher's hut (his board of the day's orders), the campfire (dishes) and
// the drying shed (wood on racks, into better wood).
// (The beaver dam has no menu: a tap there helps the beavers: js/ui/riverthings.js.)
// The rules: js/game/river.js.
import { T, RARITY } from '../../data/tuning.js';
import { CARDS } from '../../data/cards.js';
import { masteryLevel, ROD_IDS, BUILT_IDS, nextBuilt } from '../../game/fishing.js';
import { orderPlayerXp } from '../../game/levelups.js';
import { workingOtter, basketOf, fisherOrders, fisherReady, fisherRerollCost, catchNeed, cookState, cookCan, cookKnows, shedUse, shedCan, shedKnows, shedFrom, rodBuild } from '../../game/river.js';
import { now, dateKey } from '../platform.js';
import { designEl, gearEl } from '../card.js';
import { h, button, icon, pix, num, setText } from '../dom.js';
import { t as say, said } from '../../lang/index.js';
import { heldOf } from '../../game/cards.js';
import { packImg, packName } from './packs.js';
import { itemLines } from './event.js';
import { workScreen, workSlot, workThing } from '../work.js';
import { lockTag } from '../locks.js';

const R = () => T.fishing.river;
const coins = (n) => [icon('coin', 'Coins'), ` ${num(n)}`];
const item = (card, ...under) => h('div', { class: 'shop-item' }, card, h('div', { class: 'shop-under' }, ...under));
/** The basket's line: when the next catch comes and when it is full. */
const otterWhen = (b) => (b.full ? 'Full: the otter waits until it is emptied.' : `Next catch in ${clock(b.next - now())}. Full in ${clock(b.fullAt - now())}.`);
const clock = (ms) => { const t = Math.max(0, Math.ceil(ms / 1000)); const hh = Math.floor(t / 3600); const mm = Math.floor((t % 3600) / 60); return hh ? `${hh}h ${String(mm).padStart(2, '0')}m` : `${mm}:${String(t % 60).padStart(2, '0')}`; };

/** An otter's card (as in the chest): its picture, rarity, how often it catches with the otters' rod, its basket;
 * under it, the button to put it to work, or to stop it. */
function otterCard(o, { rod, working, busy, onWork, onStop }) {
    const O = R().otters[o.rarity];
    const name = `${R().skins[o.skin]} otter`;
    return h('div', { class: `shop-cell otter-cell ${working ? 'is-on' : ''}`.trim(), data: { otter: o.no } },
        working ? h('span', { class: 'shop-tag otter-atwork' }, 'At work') : null, item(
        gearEl({ id: `otter-${o.skin}`, name, rarity: o.rarity, lines: [rod ? `A catch every ${clock(T.fishing.rods[rod].autoMs * O.slow)}` : 'Needs a rod', `Basket of ${O.basket}`] }),
        working ? button('Stop work', onStop, { title: busy ? 'Its catches go to you first' : '' })
            : button('Put to work', onWork, { cls: 'btn--go', disabled: !rod, title: !rod ? 'Buy the otters a rod first' : busy ? 'The basket\'s catches go to you first' : '' })));
}

/** The otters: the one at work and its basket, the rod bought for them, the others held. */
function otters(ui) {
    const s = ui.store.save;
    const r = s.river;
    const o = workingOtter(s);
    const b = basketOf(s, now());
    const level = masteryLevel(s.fishing.xp);
    const nextRods = ROD_IDS.filter((id) => !T.fishing.rods[id].built && (!r.otterRod || ROD_IDS.indexOf(id) > ROD_IDS.indexOf(r.otterRod)));
    // (the window shuts, so you see the otter walk out of its house to the water, or back in)
    // (put together from its pieces, each in the player's language: the packs' list as long as it comes)
    const told = (x) => {
        const held = x.n === 1 ? say('The basket held 1 catch') : say('The basket held {n} catches', { n: num(x.n) });
        const packs = Object.entries(x.packs || {}).map(([p, n]) => say('{n} {pack}', { n, pack: packName(p) }, 'basket')).join(', ');
        return packs ? say('{held} and {packs}', { held, packs: said(packs) }, 'basket') : held;
    };
    // (stopping, or another otter put to work, takes what is in the basket first: nothing is lost)
    const emptied = async () => {
        if (!basketOf(ui.store.save, now()).n) return '';
        const x = await ui.ask({ type: 'otterBasket' });
        return x ? `${said(`${told(x)}.`)} ` : null;
    };
    const work = async (no) => {
        const got = await emptied();
        if (got == null) return;
        if (ui.act({ type: 'otterWork', no })) { ui.go(''); if (got) ui.toast(got.trim()); }
    };
    const stop = async () => {
        const got = await emptied();
        if (got == null) return;
        if (ui.act({ type: 'otterStop' })) { ui.go(''); if (got) ui.toast(got.trim()); }
    };
    return h('div', { class: 'river-otters' },
        !r.otters.length ? h('div', { class: 'otter-none' }, pix('assets/river/otter-face-brown.png', '', 'otter-face otter-face--none'),
            h('b', null, 'You have no otters yet.'), h('p', { class: 'plain' }, 'Try fishing on a fishing spot.')) : null,
        // the one at work: its basket
        o ? h('div', { class: 'otter-basket' },
            pix(`assets/river/basket-${b.full ? 2 : b.n ? 1 : 0}.png`, 'The basket', 'otter-basket-img'),
            h('div', null,
                h('b', null, `Basket: ${num(b.n)}/${num(o.basket)}`),
                h('p', { class: 'plain otter-when' }, otterWhen(b)),
                h('p', { class: 'otter-claim' }, 'Claim on the basket, outside by the house.'))) : null,      // (a tap on the basket itself: js/ui/riverthings.js)
        // the otters' rod
        r.otters.length ? h('div', { class: 'otter-rod' },
            h('b', null, r.otterRod ? `The otters fish with a ${T.fishing.rods[r.otterRod].name}.` : 'The otters need a rod first.'),
            h('div', { class: 'row' }, nextRods.slice(0, 2).map((id) => {
                const rod = T.fishing.rods[id];
                return button([`${rod.name} `, ...coins(rod.price)], () => { ui.act({ type: 'buyOtterRod', rod: id }); },
                    { cls: 'btn--go', disabled: level < rod.mastery || s.coins < rod.price || b.n > 0, title: level < rod.mastery ? `Fishing level ${rod.mastery}` : '' });
            }))) : null,
        r.otters.length ? h('div', { class: 'grid shop-grid otter-grid' }, r.otters.map((x) => otterCard(x, { rod: r.otterRod, working: o?.no === x.no, busy: b.n > 0, onWork: () => work(x.no), onStop: stop }))) : null);
}

const shopSt = { pick: null, n: 1, just: null };      // (the work window's state, kept while the game is open)
/** A rod of the workshop as a card: what it does (as the fishing shop shows a built rod), a note under it (held/needed). */
const builtCard = (id, count = '') => { const r = T.fishing.rods[id]; return gearEl({ id, name: r.name, rarity: r.rarity, lines: [`Rare x${r.rare} · zone +${r.zone}%`, `Fishing spot x${r.runWide}`], count }); };
/** Why a rod cannot be built now, in a few words (the Build button's tooltip), or ''. */
function buildWhy(b) {
    if (!b || b.ok) return '';
    if (b.why === 'owned') return '';
    if (b.why === 'level') return say('Opens at fishing level {n}', { n: b.level.need });
    if (b.why === 'from') return say('Made of the {rod}: build that first', { rod: T.fishing.rods[b.from.id].name });
    if (b.why === 'parts') return say('Rod parts come from fishing spots');
    if (b.why === 'fish') return say('{n} {rarity} fish needed', { n: b.fish.need, rarity: RARITY[b.fish.rarity].name });
    if (b.why === 'needs') return say('More {name} needed', { name: b.short.join(', ') });
    return say('You need {n} more coins.', { n: num(b.coins.need - b.coins.have) });
}
/** The rod workshop, right of the chest: the work window (js/ui/work.js) with the rods built there (js/data/tuning/
 *  fishing.js rods, `built`: the Leaping Salmon Rod, then the Stormcaller and Leviathan Rods, each of the one before).
 *  In: the rod it is made of (used up), its rod parts (held/1), its fish (any of a rarity, one card standing for them
 *  all, as the campfire's), its other cards (held/needed); the bench, the blank in its vise (tools/art/rodbench.py);
 *  out: the rod. Build, with the coins it takes on it; once owned, In use (or Built: made into the next one). Below, the
 *  rods to pick, the ones whose fishing level is not reached locked. The next rod to build is picked first. */
export function workshopScreen(ui) {
    const built = () => BUILT_IDS;
    if (!shopSt.pick) shopSt.pick = nextBuilt(ui.store.save.fishing.rod) || BUILT_IDS[BUILT_IDS.length - 1];
    const w = workScreen(ui, {
        st: shopSt, cls: 'river-rodshop',
        ids: built,
        ins: (s, id) => {
            const b = rodBuild(s, id);
            const all = b.owned;               // (built already: all of it went in)
            const out = [];
            if (b.from) out.push(workSlot(all || b.from.ok, builtCard(b.from.id, `${all || b.from.ok ? 1 : 0}/1`)));
            for (const p of b.parts) {
                const n = all ? 1 : Math.min(1, p.have);
                const slot = workSlot(n > 0, gearEl({ id: p.k, name: p.name, rarity: 'rare', lines: ['Rod part'], count: `${num(n)}/1` }));
                slot.dataset.part = p.k;
                out.push(slot);
            }
            if (b.fish) {
                const f = b.fish, have = all ? f.need : f.have;
                out.push(workSlot(have >= f.need, gearEl({ id: 'anyfish', name: 'Any fish', rarity: f.rarity, lines: [say('Any {rarity}', { rarity: RARITY[f.rarity].name }, 'fish'), 'Lake or River'], count: `${num(have)}/${num(f.need)}` })));
            }
            for (const x of b.needs) out.push(workSlot(all || x.ok, workThing(s, x.id, `${num(all ? x.need : x.have)}/${num(x.need)}`)));
            return out;
        },
        can: (s, id) => (rodBuild(s, id).ok ? 1 : 0),
        card: (s, id) => builtCard(id),
        pickCard: (s, id) => {
            const c = builtCard(id);
            const need = T.fishing.rods[id].mastery || 1;
            return masteryLevel(s.fishing.xp) >= need ? c : h('span', { class: 'work-locked' }, c, lockTag('fishing', need));
        },
        work: (s, id, hot) => h('div', { class: `work-pic rod-bench ${hot ? 'is-hot' : rodBuild(s, id).owned ? 'is-done' : ''}`.trim(), role: 'img', 'aria-label': 'The rod bench' }),
        // (the coins it takes are on the button; built and made into the next one since: Built)
        verb: (s, id) => (rodBuild(s, id).owned ? (s.fishing.rod === id ? 'In use' : say('Built', null, 'rod')) : ['Build', h('span', { class: 'cook-price' }, icon('coin', 'Coins'), num(T.fishing.rods[id].price))]),
        why: (s, id) => buildWhy(rodBuild(s, id)),
        go: (id) => ui.act({ type: 'buildRod', rod: id }),
        ms: 900,
    });
    return { el: w.el, inPlace: true, onSync: () => { if (!w.el.classList.contains('is-working')) w.redraw(); } };
}

/** The otters' house, and the basket by it: the otters, their rod, the basket. Its clocks count down each second, and
 *  it is drawn anew when a catch lands in the basket (the basket fills by the clock: no move tells it). */
export function otterHouseScreen(ui) {
    const el = h('section', { class: 'screen fishshop' });
    const key = () => { const s = ui.store.save, b = basketOf(s, now()); return `${workingOtter(s)?.no ?? ''}|${b.n}|${b.full}`; };
    let shown = '';
    const draw = () => { shown = key(); el.replaceChildren(otters(ui)); };
    draw();
    const onTick = () => {
        if (key() !== shown) { draw(); return; }
        const line = el.querySelector('.otter-when');
        if (line) setText(line, otterWhen(basketOf(ui.store.save, now())));
    };
    return { el, onTick };
}

/** A card standing for something given or needed: its picture and name, a count under it. */
const thing = (id, note, found = true) => designEl(CARDS[id], { found, named: true, note });

let giving = false;                      // (an order on its way to the server: a second press does not give it twice)
/** Hours, minutes and seconds to go ('9:30:39'). */
const hms = (ms) => { const x = Math.max(0, Math.ceil(ms / 1000)); return [Math.floor(x / 3600), Math.floor(x / 60) % 60, x % 60].map((v, i) => (i ? String(v).padStart(2, '0') : String(v))).join(':'); };
/** The old fisher's board (B37, 0.48.28: his one request a day became three orders, as the mine's board, js/ui/screens/
 *  mountains.js ordersScreen): the old fisher at his door and the time to new orders; under them the day's papers pinned
 *  to his cabin's logs, each asking to bring fish from the bag or to catch some (taken on first: then each one caught
 *  counts, and the order shows at the top left: js/ui/quest.js), what it pays, Deliver and Replace (the first a day
 *  free). No Fill all (the owner's word). */
export function hutScreen(ui) {
    const s = ui.store.save;
    const day = dateKey();
    const list = fisherOrders(s, day);
    const cost = fisherRerollCost(s, day);
    // the time to the day's change (UTC midnight, as the mine's); at 0 the new orders
    const resetAt = Date.parse(`${day}T00:00:00Z`) + 86400000;
    const left = h('b', { class: 'mtn-reset-time' }, hms(resetAt - now()));
    const paper = (o) => {
        const ready = fisherReady(s, o), caught = o.type === 'catch';
        const go = async () => {
            if (giving) return;
            giving = true;
            try { await ui.ask({ type: 'hutGive', slot: o.slot, id: o.key }); } finally { giving = false; }
        };
        return h('div', { class: `mtn-order hut-order ${o.pack ? 'has-pack' : ''} ${o.done ? 'is-done' : ready ? 'is-ok' : ''}`.replace(/\s+/g, ' ').trim(), data: { slot: String(o.slot), type: o.type } },
            h('div', { class: 'mtn-order-head' }, h('b', null, say(caught ? 'Catch' : 'Bring', null, 'fisher')), o.done ? h('span', { class: 'mtn-order-done' }, 'Delivered') : null),
            // (a bring order: held/wanted, as the mine's; a catch order: x how many until taken on, then caught/wanted)
            h('div', { class: 'cook-needs', style: { '--n': Object.keys(o.needs).length } }, Object.entries(o.needs).map(([id, n]) => {
                const have = caught ? o.got : heldOf(s, id);
                return h('div', { class: `cook-need ${have >= n && (o.taken || !caught) ? 'is-ok' : ''}`.trim() },
                    thing(id, caught && !o.taken ? `x${num(n)}` : `${num(have)}/${num(n)}`, !!s.index[id]));
            })),
            h('div', { class: 'mtn-order-pay' },
                h('span', null, coins(o.coins)), h('span', null, icon('fxp', 'Fishing XP'), ` +${num(o.xp)}`),
                h('span', null, icon('pxp', 'XP'), ` +${num(orderPlayerXp(s))}`),
                o.pack ? h('span', { class: 'mtn-order-pack' }, packImg(o.pack, 'mtn-pack-pic'), packName(o.pack)) : null),
            o.done ? null : h('div', { class: 'mtn-order-go' },
                caught && !o.taken ? button('Take on', () => { ui.act({ type: 'hutTake', slot: o.slot, id: o.key }); }, { cls: 'btn--go' })
                    : button('Deliver', go, { cls: 'btn--go', disabled: !ready }),
                button(cost ? ['Replace ', ...coins(cost)] : 'Replace (free today)', () => { ui.act({ type: 'hutReroll', slot: o.slot, id: o.key }); },
                    { disabled: s.coins < cost })));
    };
    return {
        onTick() { if (now() >= resetAt) ui.refresh(); else left.textContent = hms(resetAt - now()); },
        el: h('section', { class: 'screen hut-board' },
            h('div', { class: 'hut-top' }, h('div', { class: 'mtn-reset' }, 'New orders in ', left)),     // (no picture of the hut: the owner, 2026-12-30)
            h('div', { class: 'mtn-order-list' }, list.map(paper))),
    };
}

/** What was left on a rack or a pan when they stopped taking time (0.47.51): ready, with Take. */
const leftTile = (card, take) => h('div', { class: 'shed-rack is-dry' }, card, button('Take', take, { cls: 'btn--go' }));
/** A thing to pick that the place does not make yet: dimmed, with the upgrade padlock on it and the upgrade it opens with
 *  (`up`: "UP 2", js/ui/locks.js). */
const lockedPick = (card, up) => h('span', { class: 'work-locked' }, card, lockTag('up', up));
/** The row over a place's window (things left from when they took time), or null when it has nothing. */
const overRow = (...tiles) => (tiles.some(Boolean) ? h('div', { class: 'shed-racks' }, ...tiles) : null);

/** How long the place's moment plays (the picture blazing, the cards going in) before the move is made: the menu is
 *  drawn anew by the move, so the moment comes first. */
const moment = (f) => new Promise((done) => setTimeout(() => done(f()), matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 650));

const shedSt = { pick: null, n: 1, just: null };
/** The drying shed, as a work window (js/ui/work.js): the wood that goes in (held/needed), the shed, the wood it
 *  comes off as, at once; how many and Dry; below, what each wood comes off as, to pick (as every work window shows
 *  what it makes; no picture of the wood that goes in under it: the owner's asks, 2026-12-25), the ones the shed does
 *  not dry yet locked; (upgraded outside, at the sawhorse: js/ui/riverups.js). */
export function shedScreen(ui) {
    const S = R().shed;
    const dried = (s, wood) => { const to = S.dry[wood].to; return workThing(s, to, heldOf(s, to) ? `x${num(heldOf(s, to))}` : ''); };
    const screen = workScreen(ui, {
        st: shedSt, cls: 'river-shed river-work', most: S.most,
        ids: () => Object.keys(S.dry),
        before: (s) => overRow(...s.river.shed.map((r, i) => leftTile(workThing(s, S.dry[r.wood].to, 'Dry!'), async () => { await ui.ask({ type: 'shedTake', rack: i }); }))),
        ins: (s, wood, n) => { const u = shedUse(s, wood, n); return [workSlot(u.ok, workThing(s, shedFrom(wood), `${num(u.have)}/${num(u.need)}`))]; },
        can: shedCan,
        card: dried,
        pickCard: (s, wood) => { const c = dried(s, wood); return shedKnows(s, wood) ? c : lockedPick(c, S.dry[wood].up); },
        work: (s, wood, hot) => h('div', { class: `work-pic shed-pic ${hot ? 'is-hot' : ''}`.trim(), role: 'img', 'aria-label': 'The drying shed' }),
        verb: (s, wood) => (shedKnows(s, wood) ? 'Dry' : 'Locked'),
        go: (wood, n) => moment(() => ui.ask({ type: 'dry', wood, n })),
    });
    return { el: screen.el };
}

const dishCard = (id, note) => { const def = T.items[id]; return gearEl({ id, name: def.name, rarity: def.rarity, lines: itemLines(def), count: note }); };
const cookSt = { pick: null, n: 1, just: null };
/** The campfire, as a work window (js/ui/work.js): what the dish takes (any River fish of a rarity, one card
 *  standing for them all; the other cards; held/needed), the fire with its pot, the dish, at once; how many and Cook;
 *  the dishes below, the ones the campfire does not cook yet locked; (upgraded outside, by its cook: js/ui/riverups.js). */
export function campfireScreen(ui) {
    const screen = workScreen(ui, {
        st: cookSt, cls: 'river-cook river-work', most: R().cookMost,
        ids: () => Object.keys(R().cook),
        before: (s) => overRow(...s.river.pans.map((p, i) => leftTile(dishCard(p.dish, 'Ready!'), () => { ui.act({ type: 'cookTake', pan: i }); }))),
        ins: (s, id, n) => {
            const c = cookState(s, id, n);
            const r = c.fish.rarity;
            return [
                workSlot(c.fish.have >= c.fish.need, gearEl({ id: 'anyfish', name: 'Any River fish', rarity: r, lines: [say('Any {rarity}', { rarity: RARITY[r].name }, 'fish'), 'River fish'], count: `${num(c.fish.have)}/${num(c.fish.need)}` })),
                ...c.needs.map((x) => workSlot(x.have >= x.need, workThing(s, x.id, `${num(x.have)}/${num(x.need)}`))),
            ];
        },
        can: cookCan,
        card: (s, id) => dishCard(id, s.items[id] ? `x${num(s.items[id])}` : ''),
        pickCard: (s, id) => { const c = dishCard(id, s.items[id] ? `x${num(s.items[id])}` : ''); return cookKnows(s, id) ? c : lockedPick(c, R().cook[id].up); },
        work: (s, id, hot) => h('div', { class: `work-pic cook-pic ${hot ? 'is-hot' : ''}`.trim(), role: 'img', 'aria-label': 'The campfire' }),
        verb: (s, id) => (cookKnows(s, id) ? 'Cook' : 'Locked'),
        go: (dish, n) => moment(() => ui.act({ type: 'cook', dish, n })),
    });
    return { el: screen.el };
}
