// The River's menus (fishing itself is on the bank: js/ui/waterfish.js). The mill is the River's fishing
// shop (js/ui/screens/fishing.js); the rod workshop beside the chest, where the fish run's four rod parts
// become the Leaping Salmon Rod. The otters' house (and its basket beside it): the fisher otters held, the one
// at work, its rod and its basket. Then the old fisher's hut (the day's three fish), the campfire (dishes) and
// the drying shed (wood on racks, into better wood).
// (The beaver dam has no menu: a tap there helps the beavers: js/ui/riverthings.js.)
// The rules: js/game/river.js.
import { T, RARITY } from '../../data/tuning.js';
import { CARDS } from '../../data/cards.js';
import { masteryLevel, ROD_IDS } from '../../game/fishing.js';
import { playerLevel } from '../../game/player.js';
import { workingOtter, basketOf, hutWant, hutReward, cookState, dryAt, shedUse, cookedAt, panNext, rackNext } from '../../game/river.js';
import { now, dateKey } from '../platform.js';
import { designEl, gearEl } from '../card.js';
import { h, button, icon, pix, num } from '../dom.js';
import { workScreen, workSlot } from '../work.js';
import { heldOf } from '../../game/cards.js';
import { packImg, packName } from './packs.js';
import { itemLines } from './event.js';
import { workScreen, workSlot, workThing } from '../work.js';
import { heldOf } from '../../game/cards.js';

const R = () => T.fishing.river;
const coins = (n) => [icon('coin', 'Coins'), ` ${num(n)}`];
const item = (card, ...under) => h('div', { class: 'shop-item' }, card, h('div', { class: 'shop-under' }, ...under));
const mins = (ms) => (ms >= 3600000 ? `${ms / 3600000} h` : `${ms / 60000} min`);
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
    const told = (x) => `The basket held ${num(x.n)} catch${x.n === 1 ? '' : 'es'}${Object.keys(x.packs || {}).length ? ` and ${Object.entries(x.packs).map(([p, n]) => `${n} ${packName(p)}`).join(', ')}` : ''}`;
    // (stopping, or another otter put to work, takes what is in the basket first: nothing is lost)
    const emptied = async () => {
        if (!basketOf(ui.store.save, now()).n) return '';
        const x = await ui.ask({ type: 'otterBasket' });
        return x ? `${told(x)}. ` : null;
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
                h('p', { class: 'plain' }, b.full ? 'Full: the otter waits until it is emptied.' : `Next catch in ${clock(b.next - now())}. Full in ${clock(b.fullAt - now())}.`),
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
/** The rod workshop, right of the chest: the work window (js/ui/work.js) with one thing to make. In: the four rod
 *  parts (held/1); the bench, the blank in its vise (tools/art/rodbench.py); out: the Leaping Salmon Rod. Build, with
 *  the coins it takes on it; once owned, In use. */
export function workshopScreen(ui) {
    const rod = T.fishing.rods.leaping;
    const parts = () => Object.entries(R().parts);
    const owned = (s) => s.fishing.rod === 'leaping';
    const has = (s, k) => s.river.parts[k] || 0;
    const w = workScreen(ui, {
        st: shopSt, cls: 'river-rodshop',
        ids: () => ['leaping'],
        ins: (s) => parts().map(([k, name]) => {
            const n = owned(s) ? 1 : has(s, k);
            const slot = workSlot(n > 0, gearEl({ id: k, name, rarity: 'rare', lines: ['Rod part'], count: `${num(n)}/1` }));
            slot.dataset.part = k;
            return slot;
        }),
        can: (s) => (!owned(s) && parts().every(([k]) => has(s, k) > 0) && s.coins >= rod.price ? 1 : 0),
        card: () => gearEl({ id: 'leaping', name: rod.name, rarity: rod.rarity, lines: [`Rare x${rod.rare} · zone +${rod.zone}%`, `Fishing spot x${rod.runWide}`] }),
        work: (s, id, hot) => h('div', { class: `work-pic rod-bench ${hot ? 'is-hot' : owned(s) ? 'is-done' : ''}`.trim(), role: 'img', 'aria-label': 'The rod bench' }),
        // (the coins it takes are on the button)
        verb: (s) => (owned(s) ? 'In use' : ['Build', h('span', { class: 'cook-price' }, icon('coin', 'Coins'), num(rod.price))]),
        go: () => ui.act({ type: 'buildRod' }),
        ms: 900,
    });
    return { el: w.el, inPlace: true, onSync: () => { if (!w.el.classList.contains('is-working')) w.redraw(); } };
}

/** The otters' house, and the basket by it: the otters, their rod, the basket. */
export function otterHouseScreen(ui) {
    return { el: h('section', { class: 'screen fishshop' }, otters(ui)) };
}

/** A card standing for something given or needed: its picture and name, a count under it. */
const thing = (id, note, found = true) => designEl(CARDS[id], { found, named: true, note });

let giving = false;                      // (the hut's fish on their way to the server: a second press does not give twice)
const hutSt = { pick: null, n: 1, just: null };
/** The old fisher's hut: the work window (js/ui/work.js). In: today's fish (held/n); the old fisher at his door
 *  (tools/art/fisherhut.py: the rack bare, then his fish on it); out: what bringing them gives (the finds as cards, the
 *  pack, coins, fishing XP, player XP). First Accept (a quest: then it shows at the top left till it is brought), then
 *  Give them; Completed once brought, till tomorrow. */
export function hutScreen(ui) {
    const today = (s) => {
        const day = dateKey();
        return { day, want: hutWant(s.seed, day), done: s.river.hut === day, taken: s.river.hutTaken === day };
    };
    const enough = (s, want) => want.every((x) => heldOf(s, x.id) >= x.n);
    const w = workScreen(ui, {
        st: hutSt, cls: 'river-hutwork',
        ids: () => ['hut'],
        ins: (s) => { const t = today(s); return t.want.map((x) => workSlot(t.done || heldOf(s, x.id) >= x.n, thing(x.id, `${num(t.done ? x.n : heldOf(s, x.id))}/${x.n}`, !!s.index[x.id]))); },
        can: (s) => { const t = today(s); return t.done || giving ? 0 : !t.taken ? 1 : enough(s, t.want) ? 1 : 0; },
        card: (s) => {
            const reward = hutReward(s.seed, dateKey(), playerLevel(s));
            return h('div', { class: 'hut-gifts' },
                h('div', { class: 'hut-finds', style: { '--n': reward.finds.length } }, reward.finds.map((id) => thing(id, '', true))),
                h('div', { class: 'hut-more' },
                    ...Object.entries(reward.packs).map(([p, n]) => h('span', { class: 'hut-gift hut-gift--pack', title: packName(p) }, packImg(p, 'hut-pack'), h('b', null, n > 1 ? `${packName(p)} x${n}` : packName(p)))),
                    h('span', { class: 'hut-gift', title: 'Coins' }, icon('coin', 'Coins'), h('b', null, num(reward.coins))),
                    h('span', { class: 'hut-gift', title: 'Fishing XP' }, icon('fxp', 'Fishing XP'), h('b', null, `+${num(reward.xp)}`)),
                    h('span', { class: 'hut-gift', title: 'Player XP' }, icon('pxp', 'Player XP'), h('b', null, `+${num(reward.player)}`))));
        },
        work: (s, id, hot) => {
            const t = today(s);
            // (the moment: only when the fish are given; Accept keeps him as he is)
            const look = hot && t.taken && !t.done ? 'is-hot' : t.done ? 'is-done' : '';
            return h('div', { class: `work-pic hut-door ${look}`.trim(), role: 'img', 'aria-label': 'The old fisher at his door' });
        },
        verb: (s) => { const t = today(s); return t.done ? [h('span', { class: 'hut-done' }, 'Completed')] : t.taken ? 'Give them' : 'Accept'; },
        go: async () => {
            const t = today(ui.store.save);
            if (t.done || giving) return null;
            if (!t.taken) { const r = ui.act({ type: 'hutTake' }); hutSt.just = null; return r; }      // (nothing given yet: nothing pops out)
            // (the XP it gives floats up under the top bar's level: js/ui/purse.js)
            giving = true;
            try { return await ui.ask({ type: 'hutGive' }); } finally { giving = false; }
        },
        get ms() { return today(ui.store.save).taken ? 900 : 0; },        // (Accept: at once)
    });
    return { el: w.el, inPlace: true, onSync: () => { if (!w.el.classList.contains('is-working')) w.redraw(); } };
}

/** The tile beside a place's racks or pans that adds one more: each card it takes (its picture, held/needed),
 *  and the button (`next`: river.js's rackNext / panNext; null at the most: no tile). */
function addTile(ui, next, title, label, op) {
    if (!next) return null;
    const s = ui.store.save;
    return h('div', { class: 'shed-rack pan-add' },
        h('b', { class: 'pan-add-title' }, title),
        h('div', { class: 'pan-add-needs' }, next.needs.map((n) => h('span', { class: `pan-need ${n.have >= n.need ? 'is-ok' : ''}`.trim(), title: CARDS[n.id].name },
            pix(s.index[n.id] ? `assets/art/${n.id}.png` : `assets/sil/${n.id}.png`, CARDS[n.id].name, 'pan-need-pic'),
            h('span', { class: 'pan-need-name' }, CARDS[n.id].name),
            h('span', { class: 'pan-need-n' }, `${num(n.have)}/${n.need}`)))),
        button(label, () => { ui.act({ type: op }); }, { cls: 'btn--go', disabled: !next.ok }));
}

/** How long the place's moment plays (the picture blazing, the cards going in) before the move is made: the menu is
 *  drawn anew by the move, so the moment comes first. */
const moment = (f) => new Promise((done) => setTimeout(() => done(f()), matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 650));
/** Which rack or pan was just filled ({ i, at }): it pops in when the menu is drawn anew. */
const fresh = (put, i) => put.i === i && Date.now() - put.at < 2500;

const shedSt = { pick: null, n: 1, just: null };
const shedPut = { i: -1, at: 0 };
/** The drying shed, as a work window (js/ui/work.js): its racks over it (empty, drying with the time left, or dry with
 *  Take; and the tile that adds one); the wood that goes on a rack (held/needed), the shed, the wood it comes off as;
 *  Dry with how long it takes; the woods to pick below. */
export function shedScreen(ui) {
    const S = R().shed;
    const timers = [];
    const rack = (s, r, i) => {
        if (!r) return h('div', { class: 'shed-rack is-empty' }, h('span', null, 'Empty rack'));
        const to = S.dry[r.wood].to;
        const left = () => dryAt(r) - now();
        if (left() <= 0) {
            return h('div', { class: 'shed-rack is-dry' }, thing(to, 'Dry!', true),
                button('Take', async () => { await ui.ask({ type: 'shedTake', rack: i }); }, { cls: 'btn--go' }));
        }
        const t = h('span', { class: 'shed-left' }, clock(left()));
        timers.push(() => { if (left() <= 0) ui.refresh(); else t.textContent = clock(left()); });
        return h('div', { class: `shed-rack ${fresh(shedPut, i) ? 'is-new' : ''}`.trim() }, thing(to, 'Drying', !!s.index[to]), t);
    };
    const free = (s) => s.river.shed.some((x) => !x);
    const screen = workScreen(ui, {
        st: shedSt, cls: 'river-shed river-work',
        ids: () => Object.keys(S.dry),
        before: (s) => { timers.length = 0; return h('div', { class: 'shed-racks' }, s.river.shed.map((r, i) => rack(s, r, i)), addTile(ui, rackNext(s), 'Another rack', 'Add rack', 'rackAdd')); },
        ins: (s, wood) => { const u = shedUse(s, wood); return [workSlot(u.ok, workThing(s, wood, `${num(u.have)}/${u.need}`))]; },
        can: (s, wood) => (shedUse(s, wood).ok && free(s) ? 1 : 0),
        card: (s, wood) => { const to = S.dry[wood].to; return workThing(s, to, heldOf(s, to) ? `x${num(heldOf(s, to))}` : ''); },
        pickCard: (s, wood) => workThing(s, wood, heldOf(s, wood) ? `x${num(heldOf(s, wood))}` : ''),
        work: (s, wood, hot) => h('div', { class: `work-pic shed-pic ${hot ? 'is-hot' : ''}`.trim(), role: 'img', 'aria-label': 'The drying shed' }),
        verb: (s, wood) => [free(s) ? 'Dry' : s.river.shed.length > 1 ? 'Racks full' : 'Rack in use', h('span', { class: 'cook-time' }, mins(S.dry[wood].ms))],
        go: (wood) => moment(() => {
            const i = ui.store.save.river.shed.findIndex((x) => !x);
            Object.assign(shedPut, { i, at: Date.now() });
            return ui.act({ type: 'shedPut', wood });
        }),
    });
    return { el: screen.el, onTick() { for (const f of timers) f(); } };
}

const dishCard = (id, note) => { const def = T.items[id]; return gearEl({ id, name: def.name, rarity: def.rarity, lines: itemLines(def), count: note }); };
const cookSt = { pick: null, n: 1, just: null };
const panPut = { i: -1, at: 0 };
/** The campfire, as a work window (js/ui/work.js): its pans over it (empty, cooking with the time left, or ready with
 *  Take; and the tile that adds one); what the dish takes (any River fish of a rarity, one card standing for them all;
 *  the other cards; held/needed), the fire with its pot, the dish; Cook with how long it takes; the dishes below. */
export function campfireScreen(ui) {
    const timers = [];
    const pan = (p, i) => {
        if (!p) return h('div', { class: 'shed-rack is-empty' }, h('span', null, 'Empty pan'));
        const left = () => cookedAt(p) - now();
        if (left() <= 0) {
            return h('div', { class: 'shed-rack is-dry' }, dishCard(p.dish, 'Ready!'),
                button('Take', () => { ui.act({ type: 'cookTake', pan: i }); }, { cls: 'btn--go' }));
        }
        const t = h('span', { class: 'shed-left' }, clock(left()));
        timers.push(() => { if (left() <= 0) ui.refresh(); else t.textContent = clock(left()); });
        return h('div', { class: `shed-rack ${fresh(panPut, i) ? 'is-new' : ''}`.trim() }, dishCard(p.dish, 'Cooking'), t);
    };
    const free = (s) => s.river.pans.some((x) => !x);
    const screen = workScreen(ui, {
        st: cookSt, cls: 'river-cook river-work',
        ids: () => Object.keys(R().cook),
        before: (s) => { timers.length = 0; return h('div', { class: 'shed-racks' }, s.river.pans.map(pan), addTile(ui, panNext(s), 'Another pan', 'Add pan', 'panAdd')); },
        ins: (s, id) => {
            const c = cookState(s, id);
            const r = c.fish.rarity;
            return [
                workSlot(c.fish.have >= c.fish.need, gearEl({ id: 'anyfish', name: 'Any River fish', rarity: r, lines: [`Any ${RARITY[r].name}`, 'River fish'], count: `${num(c.fish.have)}/${c.fish.need}` })),
                ...c.needs.map((n) => workSlot(n.have >= n.need, workThing(s, n.id, `${num(n.have)}/${n.need}`))),
            ];
        },
        can: (s, id) => (cookState(s, id).ok && free(s) ? 1 : 0),
        card: (s, id) => dishCard(id, s.items[id] ? `x${num(s.items[id])}` : ''),
        work: (s, id, hot) => h('div', { class: `work-pic cook-pic ${hot ? 'is-hot' : ''}`.trim(), role: 'img', 'aria-label': 'The campfire' }),
        verb: (s, id) => [free(s) ? 'Cook' : s.river.pans.length > 1 ? 'Pans full' : 'Pan in use', h('span', { class: 'cook-time' }, mins(R().cook[id].ms))],
        go: (dish) => moment(() => {
            const i = ui.store.save.river.pans.findIndex((x) => !x);
            Object.assign(panPut, { i, at: Date.now() });
            return ui.act({ type: 'cook', dish });
        }),
    });
    return { el: screen.el, onTick() { for (const f of timers) f(); } };
}
