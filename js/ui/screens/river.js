// The River's menus (fishing itself is on the bank: js/ui/riverfish.js). The mill is the River's fishing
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
import { packImg, packName } from './packs.js';
import { itemLines } from './event.js';

const R = () => T.fishing.river;
const coins = (n) => [icon('coin', 'Coins'), ` ${num(n)}`];
const item = (card, ...under) => h('div', { class: 'shop-item' }, card, h('div', { class: 'shop-under' }, ...under));
const mins = (ms) => (ms >= 3600000 ? `${ms / 3600000} h` : `${ms / 60000} min`);
const clock = (ms) => { const t = Math.max(0, Math.ceil(ms / 1000)); const hh = Math.floor(t / 3600); const mm = Math.floor((t % 3600) / 60); return hh ? `${hh}h ${String(mm).padStart(2, '0')}m` : `${mm}:${String(t % 60).padStart(2, '0')}`; };

/** The workshop, as a campfire row (and the Forge's recipes): the four rod parts, Build (with the coins it
takes), the Leaping Salmon Rod. */
function workshop(ui) {
    const s = ui.store.save;
    const rod = T.fishing.rods.leaping;
    const parts = Object.entries(R().parts);
    const has = (k) => s.river.parts[k] || 0;
    const owned = s.fishing.rod === 'leaping';
    const ok = !owned && parts.every(([k]) => has(k) > 0) && s.coins >= rod.price;
    return h('div', { class: 'cook-list river-workshop' },
        h('div', { class: `cook-row ${ok ? 'is-ok' : ''}`.trim() },
            h('div', { class: 'cook-main' }, h('div', { class: 'cook-needs', style: { '--n': parts.length } },
                parts.map(([k, name]) => h('div', { class: `cook-need ${has(k) || owned ? 'is-ok' : ''}`.trim(), data: { part: k } },
                    gearEl({ id: k, name, rarity: 'rare', lines: ['Rod part'], count: `${Math.min(has(k), 1)}/1` })))),
            // (the coins it takes are on the button)
            owned ? h('span', { class: 'shop-tag cook-go' }, 'In use')
                : button(['Build', h('span', { class: 'cook-price' }, icon('coin', 'Coins'), num(rod.price))], () => { if (ui.act({ type: 'buildRod' })) ui.toast(`${rod.name}: built!`); },
                    { cls: 'btn--go cook-go', disabled: !ok, title: s.coins < rod.price ? `You need ${num(rod.price - s.coins)} more coins` : '' })),
            h('div', { class: 'cook-dish' },
                gearEl({ id: 'leaping', name: rod.name, rarity: rod.rarity, lines: [`Rare x${rod.rare} · zone +${rod.zone}%`, `Fishing spot x${rod.runWide}`] }))));
}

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
        if (ui.act({ type: 'otterWork', no })) { ui.go(''); ui.toast(`${got}Off it goes to the water.`); }
    };
    const stop = async () => {
        const got = await emptied();
        if (got == null) return;
        if (ui.act({ type: 'otterStop' })) { ui.go(''); ui.toast(`${got}The otter goes home to rest.`); }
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
                button(`Empty the basket${b.n ? ` (${num(b.n)})` : ''}`, async () => {
                    const x = await ui.ask({ type: 'otterBasket' });
                    if (x) ui.toast(`${told(x)}.`);
                }, { cls: 'btn--go', disabled: !b.n }))) : null,
        // the otters' rod
        r.otters.length ? h('div', { class: 'otter-rod' },
            h('b', null, r.otterRod ? `The otters fish with a ${T.fishing.rods[r.otterRod].name}.` : 'The otters need a rod first.'),
            h('div', { class: 'row' }, nextRods.slice(0, 2).map((id) => {
                const rod = T.fishing.rods[id];
                return button([`${rod.name} `, ...coins(rod.price)], () => { if (ui.act({ type: 'buyOtterRod', rod: id })) ui.toast(`The otters got a ${rod.name}.`); },
                    { cls: 'btn--go', disabled: level < rod.mastery || s.coins < rod.price || b.n > 0, title: level < rod.mastery ? `Fishing mastery ${rod.mastery}` : '' });
            }))) : null,
        r.otters.length ? h('div', { class: 'grid shop-grid otter-grid' }, r.otters.map((x) => otterCard(x, { rod: r.otterRod, working: o?.no === x.no, busy: b.n > 0, onWork: () => work(x.no), onStop: stop }))) : null);
}

/** The rod workshop, right of the chest. */
export function workshopScreen(ui) {
    return { el: h('section', { class: 'screen fishshop' }, workshop(ui)) };
}

/** The otters' house, and the basket by it: the otters, their rod, the basket. */
export function otterHouseScreen(ui) {
    return { el: h('section', { class: 'screen fishshop' }, otters(ui)) };
}

/** A card standing for something given or needed: its picture and name, a count under it. */
const thing = (id, note, found = true) => designEl(CARDS[id], { found, named: true, note });

/** The old fisher's hut: today's three fish, and what bringing them gives. */
export function hutScreen(ui) {
    const s = ui.store.save;
    const day = dateKey();
    const want = hutWant(s.seed, day);
    const reward = hutReward(s.seed, day, playerLevel(s));
    const done = s.river.hut === day;
    const have = (id) => s.stacks?.[id] || 0;               // (fish and finds: counts)
    const ok = want.every((w) => have(w.id) >= w.n);
    return {
        el: h('section', { class: 'screen river-hut' },
            // (done: said at the top, where it is seen first)
            done ? h('div', { class: 'river-donehead' }, h('span', { class: 'shop-tag river-done' }, 'Completed'), h('p', { class: 'plain river-say' }, '"Thank you kindly."'))
                : h('p', { class: 'plain river-say' }, '"Would you bring me these?"'),
            h('div', { class: 'grid shop-grid' }, want.map((w) => h('div', { class: `shop-cell ${have(w.id) >= w.n || done ? '' : 'is-shut'}`.trim() },
                thing(w.id, `${num(done ? w.n : Math.min(have(w.id), w.n))}/${w.n}`, !!s.index[w.id])))),
            h('h3', { class: 'head river-for' }, 'Rewards'),
            // what it gives: the finds as cards, the pack, then coins, mastery and player XP as big icons
            h('div', { class: 'river-reward' },
                ...reward.finds.map((id) => h('div', { class: 'river-gift river-gift--card' }, thing(id, '', true))),
                ...Object.entries(reward.packs).map(([p, n]) => h('div', { class: 'river-gift', title: packName(p) }, packImg(p, 'river-gift-pack'), h('b', { class: 'river-gift-name' }, n > 1 ? `${packName(p)} x${n}` : packName(p)))),
                h('div', { class: 'river-gift-icons' },
                    h('span', { class: 'river-gift', title: 'Coins' }, icon('coin', 'Coins'), h('b', null, num(reward.coins))),
                    h('span', { class: 'river-gift', title: 'Fishing mastery XP' }, icon('fxp', 'Mastery XP'), h('b', null, `+${num(reward.xp)}`)),
                    h('span', { class: 'river-gift', title: 'Player XP' }, icon('pxp', 'Player XP'), h('b', null, `+${num(reward.player)}`)))),
            done ? null
                // (first taken on, as a quest: then it shows at the top left till it is brought)
                : s.river.hutTaken !== day ? button('Accept', () => { if (ui.act({ type: 'hutTake' })) ui.toast('Taken on: it shows at the top left.'); }, { cls: 'btn--go btn--big' })
                : button('Give them', async () => { const r = await ui.ask({ type: 'hutGive' }); if (r) ui.toast(`+${num(r.coins)} coins, +${num(r.player?.xp || 0)} XP${r.player?.level > r.player?.before ? `: level ${r.player.level}!` : ''}`); }, { cls: 'btn--go btn--big', disabled: !ok })),
    };
}

/** The tile beside a place's racks or pans that adds one more: each card it takes (its picture, held/needed),
 *  and the button (`next`: river.js's rackNext / panNext; null at the most: no tile). */
function addTile(ui, next, title, label, op, said) {
    if (!next) return null;
    const s = ui.store.save;
    return h('div', { class: 'shed-rack pan-add' },
        h('b', { class: 'pan-add-title' }, title),
        h('div', { class: 'pan-add-needs' }, next.needs.map((n) => h('span', { class: `pan-need ${n.have >= n.need ? 'is-ok' : ''}`.trim(), title: CARDS[n.id].name },
            pix(s.index[n.id] ? `assets/art/${n.id}.png` : `assets/sil/${n.id}.png`, CARDS[n.id].name, 'pan-need-pic'),
            h('span', { class: 'pan-need-name' }, CARDS[n.id].name),
            h('span', { class: 'pan-need-n' }, `${num(Math.min(n.have, n.need))}/${n.need}`)))),
        button(label, () => { if (ui.act({ type: op })) ui.toast(said); }, { cls: 'btn--go', disabled: !next.ok }));
}

/** The drying shed: its racks (empty, drying with the time left, or dry with Take), then each wood as a campfire
 *  row: what goes on a rack (a count on it: held/needed), Dry, and the wood it comes off as (with how long). */
export function shedScreen(ui) {
    const s = ui.store.save;
    const S = R().shed;
    const racks = s.river.shed;
    const free = racks.some((x) => !x);
    const timers = [];
    const rack = (r, i) => {
        if (!r) return h('div', { class: 'shed-rack is-empty' }, h('span', null, 'Empty rack'));
        const to = S.dry[r.wood].to;
        const left = () => dryAt(r) - now();
        if (left() <= 0) {
            return h('div', { class: 'shed-rack is-dry' }, thing(to, 'Dry!', true),
                button('Take', async () => { const x = await ui.ask({ type: 'shedTake', rack: i }); if (x) ui.toast(`${CARDS[to].name}: in the chest.`); }, { cls: 'btn--go' }));
        }
        const t = h('span', { class: 'shed-left' }, clock(left()));
        timers.push(() => { if (left() <= 0) ui.refresh(); else t.textContent = clock(left()); });
        return h('div', { class: 'shed-rack' }, thing(to, 'Drying', !!s.index[to]), t);
    };
    return {
        el: h('section', { class: 'screen river-shed' },
            h('div', { class: 'shed-racks' }, racks.map(rack), addTile(ui, rackNext(s), 'Another rack', 'Add rack', 'rackAdd', 'Another rack in the shed.')),
            h('div', { class: 'cook-list' }, Object.entries(S.dry).map(([wood, d]) => {
                const u = shedUse(s, wood);
                return h('div', { class: `cook-row ${u.ok && free ? 'is-ok' : ''}`.trim() },
                    h('div', { class: 'cook-main' },
                        h('div', { class: 'cook-needs', style: { '--n': 2 } },
                            h('div', { class: `cook-need ${u.ok ? 'is-ok' : ''}`.trim() }, thing(wood, `${num(Math.min(u.have, d.n))}/${d.n}`, !!s.index[wood]))),
                        // Dry, and under it how long it takes (as Cook at the campfire)
                        h('div', { class: 'cook-go-box' },
                            button(free ? 'Dry' : racks.length > 1 ? 'Racks full' : 'Rack in use', () => { if (ui.act({ type: 'shedPut', wood })) ui.toast(`On the rack: ${CARDS[d.to].name} in ${mins(d.ms)}.`); },
                                { cls: 'btn--go cook-go', disabled: !u.ok || !free }),
                            h('span', { class: 'cook-time' }, mins(d.ms)))),
                    h('div', { class: 'cook-dish' }, thing(d.to, '', !!s.index[d.to])));
            }))),
        onTick() { for (const f of timers) f(); },
    };
}

/** The campfire: its pans on top (as the shed's racks), then the dishes; for each, what it takes as cards (a count
 *  on each: held/needed), Cook (onto a free pan), the dish and how long it cooks. */
export function campfireScreen(ui) {
    const s = ui.store.save;
    const free = s.river.pans.some((x) => !x);
    const timers = [];
    const dishEl = (id, note) => { const def = T.items[id]; return gearEl({ id, name: def.name, rarity: def.rarity, lines: itemLines(def), count: note }); };
    // the pans, as the shed's racks: empty, cooking (the time left), or ready (Take)
    const pan = (p, i) => {
        if (!p) return h('div', { class: 'shed-rack is-empty' }, h('span', null, 'Empty pan'));
        const left = () => cookedAt(p) - now();
        if (left() <= 0) {
            return h('div', { class: 'shed-rack is-dry' }, dishEl(p.dish, 'Ready!'),
                button('Take', () => { if (ui.act({ type: 'cookTake', pan: i })) ui.toast(`${T.items[p.dish].name}: in the chest's Items.`); }, { cls: 'btn--go' }));
        }
        const t = h('span', { class: 'shed-left' }, clock(left()));
        timers.push(() => { if (left() <= 0) ui.refresh(); else t.textContent = clock(left()); });
        return h('div', { class: 'shed-rack' }, dishEl(p.dish, 'Cooking'), t);
    };
    return {
        onTick() { for (const f of timers) f(); },
        el: h('section', { class: 'screen river-cook' },
            h('div', { class: 'shed-racks' }, s.river.pans.map(pan), addTile(ui, panNext(s), 'Another pan', 'Add pan', 'panAdd', 'Another pan on the campfire.')),
            h('div', { class: 'cook-list' }, Object.keys(R().cook).map((id) => {
                const def = T.items[id];
                const st = cookState(s, id);
                // the fish: any River fish of a rarity, one card standing for them all
                const r = st.fish.rarity;
                const needs = [
                    h('div', { class: `cook-need ${st.fish.have >= st.fish.need ? 'is-ok' : ''}`.trim() },
                        gearEl({ id: 'anyfish', name: 'Any River fish', rarity: r, lines: [`Any ${RARITY[r].name}`, 'River fish'], count: `${num(Math.min(st.fish.have, st.fish.need))}/${st.fish.need}` })),
                    ...st.needs.map((n) => h('div', { class: `cook-need ${n.have >= n.need ? 'is-ok' : ''}`.trim() },
                        thing(n.id, `${num(Math.min(n.have, n.need))}/${n.need}`, !!s.index[n.id]))),
                ];
                // what it takes, Cook, the dish
                return h('div', { class: `cook-row ${st.ok ? 'is-ok' : ''}`.trim(), data: { dish: id } },
                    h('div', { class: 'cook-main' },
                        h('div', { class: 'cook-needs', style: { '--n': needs.length } }, needs),
                        // Cook, and under it how long the dish takes
                        h('div', { class: 'cook-go-box' },
                            button(free ? 'Cook' : s.river.pans.length > 1 ? 'Pans full' : 'Pan in use', () => { if (ui.act({ type: 'cook', dish: id })) ui.toast(`On the fire: ${def.name} in ${mins(R().cook[id].ms)}.`); }, { cls: 'btn--go cook-go', disabled: !st.ok || !free }),
                            h('span', { class: 'cook-time' }, mins(R().cook[id].ms)))),
                    h('div', { class: 'cook-dish' },
                        gearEl({ id, name: def.name, rarity: def.rarity, lines: itemLines(def), count: s.items[id] ? `x${num(s.items[id])}` : '' })));
            }))),
    };
}
