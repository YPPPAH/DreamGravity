// The River's menus (fishing itself is on the bank: js/ui/riverfish.js). The mill is the River's fishing
// shop (js/ui/screens/fishing.js) with two tabs of its own: the workshop, where the fish run's four rod parts
// become the Leaping Salmon Rod, and the otters: the fisher otters held, the one at work, its rod and its
// basket. Then the old fisher's hut (the day's three fish), the campfire (dishes) and the beaver dam.
// The rules: js/game/river.js.
import { T, RARITY } from '../../data/tuning.js';
import { CARDS } from '../../data/cards.js';
import { masteryLevel, ROD_IDS, rodOf } from '../../game/fishing.js';
import { workingOtter, basketOf, hutWant, hutReward, damNext, cookState } from '../../game/river.js';
import { now, dateKey } from '../platform.js';
import { designEl, gearEl } from '../card.js';
import { h, button, icon, pix, num, duration } from '../dom.js';
import { packImg, packName } from './packs.js';
import { itemLines } from './event.js';

const R = () => T.fishing.river;
const coins = (n) => [icon('coin', 'Coins'), ` ${num(n)}`];
const item = (card, ...under) => h('div', { class: 'shop-item' }, card, h('div', { class: 'shop-under' }, ...under));
const clock = (ms) => { const t = Math.max(0, Math.ceil(ms / 1000)); const hh = Math.floor(t / 3600); const mm = Math.floor((t % 3600) / 60); return hh ? `${hh}h ${String(mm).padStart(2, '0')}m` : `${mm}:${String(t % 60).padStart(2, '0')}`; };

/** The workshop: the four rod parts, and the Leaping Salmon Rod built of them. */
function workshop(ui) {
    const s = ui.store.save;
    const rod = T.fishing.rods.leaping;
    const parts = Object.entries(R().parts);
    const has = (k) => s.river.parts[k] || 0;
    const all = parts.every(([k]) => has(k) > 0);
    const owned = s.fishing.rod === 'leaping';
    return h('div', { class: 'river-workshop' },
        h('p', { class: 'plain' }, 'Casts into the fish run sometimes hook a rod part. Bring all four here to build the Leaping Salmon Rod: as good as the Golden Rod, and the fish run counts twice as wide for you.'),
        h('div', { class: 'grid shop-grid' }, parts.map(([k, name]) => h('div', { class: `shop-cell ${has(k) ? '' : 'is-shut'}`.trim(), data: { part: k } }, item(
            gearEl({ id: k, name, rarity: 'rare', lines: ['Rod part', 'From the fish run'], count: has(k) ? `x${num(has(k))}` : '' }),
            h('span', { class: `shop-tag ${has(k) ? '' : 'shop-tag--shut'}`.trim() }, has(k) ? 'Found' : 'Not yet'))))),
        h('div', { class: 'river-build' }, item(
            gearEl({ id: 'leaping', name: rod.name, rarity: rod.rarity, lines: [`Rare x${rod.rare} · zone +${rod.zone}%`, `Run x${rod.runWide} wide`] }),
            owned ? h('span', { class: 'shop-tag' }, 'In use')
                : button(['Build', ...coins(rod.price)], () => { if (ui.act({ type: 'buildRod' })) ui.toast(`${rod.name}: built!`); }, { cls: 'btn--go', disabled: !all || s.coins < rod.price }))));
}

/** An otter's card: its face, its rarity, its speed and basket. */
function otterCard(o, { rod, working, onWork }) {
    const O = R().otters[o.rarity];
    return h('div', { class: `otter-card ${working ? 'is-on' : ''}`.trim(), data: { otter: o.no }, style: { '--c': RARITY[o.rarity].colors.tag } },
        pix(`assets/river/otter-face-${o.skin}.png`, `${R().skins[o.skin]} otter`, 'otter-face'),
        h('b', null, `${R().skins[o.skin]} otter`),
        h('span', { class: 'odds-tag', style: { '--c': RARITY[o.rarity].colors.tag } }, RARITY[o.rarity].name),
        h('span', { class: 'otter-line' }, `A catch every ${rod ? clock(T.fishing.rods[rod].autoMs * O.slow) : `${O.slow}x its rod's time`}`),
        h('span', { class: 'otter-line' }, `Basket of ${O.basket}`),
        working ? h('span', { class: 'shop-tag' }, 'At work') : button('Put to work', onWork, { cls: 'btn--go' }));
}

/** The otters: the one at work and its basket, the rod bought for them, the others held. */
function otters(ui) {
    const s = ui.store.save;
    const r = s.river;
    const o = workingOtter(s);
    const b = basketOf(s, now());
    const level = masteryLevel(s.fishing.xp);
    const nextRods = ROD_IDS.filter((id) => !T.fishing.rods[id].built && (!r.otterRod || ROD_IDS.indexOf(id) > ROD_IDS.indexOf(r.otterRod)));
    const work = (no) => { const x = ui.act({ type: 'otterWork', no }); if (x) ui.toast('Off it goes, fishing up and down the river.'); };
    return h('div', { class: 'river-otters' },
        !r.otters.length ? h('p', { class: 'plain' }, 'No otters yet. About one cast in 500 into the fish run hooks a fisher otter. Give it a rod and it fishes the River for you, even while you are away, into a basket by the mill.') : null,
        // the one at work: its basket
        o ? h('div', { class: 'otter-basket' },
            pix(`assets/river/basket-${b.full ? 2 : b.n ? 1 : 0}.png`, 'The basket', 'otter-basket-img'),
            h('div', null,
                h('b', null, `Basket: ${num(b.n)}/${num(o.basket)}`),
                h('p', { class: 'plain' }, b.full ? 'Full: the otter waits until it is emptied.' : `Next catch in ${clock(b.next - now())}. Full in ${clock(b.fullAt - now())}.`),
                button(`Empty the basket${b.n ? ` (${num(b.n)})` : ''}`, async () => {
                    const x = await ui.ask({ type: 'otterBasket' });
                    if (x) ui.toast(`The basket held ${num(x.n)} catch${x.n === 1 ? '' : 'es'}${Object.keys(x.packs || {}).length ? ` and ${Object.entries(x.packs).map(([p, n]) => `${n} ${packName(p)}`).join(', ')}` : ''}.`);
                }, { cls: 'btn--go', disabled: !b.n }),
                button('Stop work', () => { if (ui.act({ type: 'otterStop' })) ui.toast('The otter rests.'); }, { disabled: !!b.n }))) : null,
        // the otters' rod
        r.otters.length ? h('div', { class: 'otter-rod' },
            h('b', null, r.otterRod ? `The otters fish with a ${T.fishing.rods[r.otterRod].name}.` : 'The otters need a rod first.'),
            h('div', { class: 'row' }, nextRods.slice(0, 2).map((id) => {
                const rod = T.fishing.rods[id];
                return button([`${rod.name} `, ...coins(rod.price)], () => { if (ui.act({ type: 'buyOtterRod', rod: id })) ui.toast(`The otters got a ${rod.name}.`); },
                    { cls: 'btn--go', disabled: level < rod.mastery || s.coins < rod.price || b.n > 0, title: level < rod.mastery ? `Fishing mastery ${rod.mastery}` : '' });
            }))) : null,
        r.otters.length ? h('div', { class: 'otter-grid' }, r.otters.map((x) => otterCard(x, { rod: r.otterRod, working: o?.no === x.no, onWork: () => work(x.no) }))) : null,
        h('p', { class: 'plain small' }, `You can have ${R().otters.slots} otter at work. Otters keep fishing while you are away, until the basket is full; they never catch treasures or the fish run's own things, and give no mastery XP.`));
}

/** The mill's own tabs (js/ui/screens/fishing.js puts them by the shop's). */
export const MILL_TABS = { workshop, otters };

/** The basket by the mill: the otters' tab. */
export function basketScreen(ui) {
    return { el: h('section', { class: 'screen fishshop' }, otters(ui)) };
}

/** The old fisher's hut: today's three fish, and what bringing them gives. */
export function hutScreen(ui) {
    const s = ui.store.save;
    const day = dateKey();
    const want = hutWant(s.seed, day);
    const reward = hutReward(s.seed, day);
    const done = s.river.hut === day;
    const have = (id) => Object.values(s.cards).filter((c) => c.id === id).length;
    const ok = want.every((w) => have(w.id) >= w.n);
    return {
        el: h('section', { class: 'screen river-hut' },
            h('p', { class: 'plain river-say' }, done ? '"Thank you kindly. Come back tomorrow, I\'ll be hungry again."'
                : '"My old knees won\'t take me to the water today. Would you bring me these?"'),
            h('div', { class: 'grid shop-grid' }, want.map((w) => {
                const el = designEl(CARDS[w.id], { found: !!s.index[w.id], note: `${num(Math.min(have(w.id), w.n))}/${w.n}` });
                return h('div', { class: `shop-cell ${have(w.id) >= w.n || done ? '' : 'is-shut'}`.trim() }, item(el, h('span', { class: 'shop-tag shop-tag--soft' }, `${w.n} ${CARDS[w.id].name}`)));
            })),
            h('div', { class: 'river-reward' }, 'For them: ', ...coins(reward.coins), ' · ', pix(`assets/art/${reward.find}.png`, CARDS[reward.find].name, 'loot-art'), ` ${CARDS[reward.find].name} · `, icon('fxp', 'Mastery'), ` +${num(reward.xp)}`),
            done ? h('p', { class: 'plain' }, 'Done for today. New fish tomorrow (midnight UTC).')
                : button('Give them', async () => { const r = await ui.ask({ type: 'hutGive' }); if (r) ui.toast(`+${num(r.coins)} coins, a ${CARDS[reward.find].name} and +${num(r.xp)} mastery.`); }, { cls: 'btn--go btn--big', disabled: !ok })),
    };
}

/** The campfire: the dishes, what each takes, and cooking one. */
export function campfireScreen(ui) {
    const s = ui.store.save;
    return {
        el: h('section', { class: 'screen river-cook' },
            h('p', { class: 'plain' }, 'Cook River fish into dishes. Use them from the chest\'s Items, like the Lucky Charm.'),
            h('div', { class: 'grid shop-grid' }, Object.keys(R().cook).map((id) => {
                const def = T.items[id];
                const st = cookState(s, id);
                const need = [`${st.fish.need} ${RARITY[st.fish.rarity].name} River fish (${num(st.fish.have)})`, ...st.needs.map((n) => `${n.need} ${CARDS[n.id].name} (${num(n.have)})`)];
                return h('div', { class: `shop-cell ${st.ok ? '' : 'is-shut'}`.trim(), data: { dish: id } }, item(
                    gearEl({ id, name: def.name, rarity: def.rarity, lines: itemLines(def), count: s.items[id] ? `x${num(s.items[id])}` : '' }),
                    h('ul', { class: 'cook-needs' }, need.map((t) => h('li', null, t))),
                    button('Cook', () => { if (ui.act({ type: 'cook', dish: id })) ui.toast(`${def.name}: cooked. It is in the chest's Items.`); }, { cls: 'btn--go', disabled: !st.ok })));
            }))),
    };
}

/** The beaver dam: tapped every little while for a Willow Twig, or a Beaver Tooth now and then. */
export function damScreen(ui) {
    const s = ui.store.save;
    const left = damNext(s) - now();
    return {
        el: h('section', { class: 'screen river-dam' },
            pix('assets/river/beaver-face.png', 'A beaver', 'river-dam-img'),
            h('p', { class: 'plain' }, `The beavers are hard at work. Help them, and they share what they find: a Willow Twig, or 1 time in ${R().dam.toothIn} a Beaver Tooth.`),
            left > 0 ? h('p', { class: 'plain' }, `The beavers are busy. Come back in ${clock(left)}.`)
                : button('Help the beavers', async () => {
                    const r = await ui.ask({ type: 'damTap' });
                    const c = r?.cards?.[0] && ui.store.save.cards[r.cards[0].uid];
                    if (c) ui.toast(`The beavers gave you a ${CARDS[c.id].name}.`);
                }, { cls: 'btn--go btn--big' })),
    };
}
