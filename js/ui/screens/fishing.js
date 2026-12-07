// The Lake's menus. (Fishing itself is done on the pier, in the world: js/ui/lakefish.js.)
// The fishing shop, at the pier's foot: bait, better rods (opened by fishing mastery, bought with coins)
// and fish sold, every one of them a card with its price under it. The fish log (the board on the shore):
// every fish there is as a card, a row for each rarity, the ones not caught yet as outlines.
import { T, RARITY } from '../../data/tuning.js';
import { CARDS } from '../../data/cards.js';
import { masteryInfo, FISH_IDS, rodOf, baitOf, ROD_IDS } from '../../game/fishing.js';
import { cardEl, designEl, gearEl } from '../card.js';
import { h, button, icon, num } from '../dom.js';

const clock = (ms) => { const t = Math.round(ms / 1000); return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`; };
const RARITIES = ['common', 'basic', 'uncommon', 'rare', 'superior'];
const coins = (n) => [icon('coin', 'Coins'), ` ${num(n)}`];

const TABS = { bait: 'fishshop', rods: 'fishshop/rods', sell: 'fishshop/sell' };

/** A card with what can be done with it under it. */
const item = (card, ...under) => h('div', { class: 'shop-item' }, card, h('div', { class: 'shop-under' }, ...under));

/** The fishing shop. */
export function fishShopScreen(ui) {
    const s = ui.store.save;
    const tab = TABS[ui.route[1]] ? ui.route[1] : 'bait';
    const level = masteryInfo(s.fishing.xp).level;
    const fish = Object.values(s.cards).filter((c) => CARDS[c.id].kind === 'fish');
    const seg = (id, label, n) => h('button', { type: 'button', class: `seg-b ${tab === id ? 'is-on' : ''}`, onClick: () => ui.go(TABS[id]) }, label, n != null ? h('span', { class: 'seg-n' }, n) : null);
    const buy = (op, text) => { const r = ui.act(op); if (r) ui.toast(text); };

    const baitCard = (id) => {
        const b = T.fishing.bait[id];
        const held = s.fishing.bait[id] || 0;
        return h('div', { data: { bait: id }, class: `shop-cell ${baitOf(s) === id ? 'is-on' : ''}`.trim() }, item(
            gearEl({ id, name: b.name, rarity: b.rarity, lines: ['Bait', `Rare fish x${b.rare}`], count: held ? `x${num(held)}` : '' }),
            button(coins(b.price), () => buy({ type: 'buyBait', bait: id, n: 1 }, `${b.name} +1`), { cls: 'btn--go', disabled: s.coins < b.price }),
            button(['x10', ...coins(b.price * 10)], () => buy({ type: 'buyBait', bait: id, n: 10 }, `${b.name} +10`), { cls: 'btn--go', disabled: s.coins < b.price * 10 })));
    };

    const rodCard = (id) => {
        const r = T.fishing.rods[id];
        const owned = ROD_IDS.indexOf(id) <= ROD_IDS.indexOf(rodOf(s).id);
        const using = rodOf(s).id === id;
        const shut = level < r.mastery;
        return h('div', { data: { rod: id }, class: `shop-cell ${using ? 'is-on' : ''} ${shut && !owned ? 'is-shut' : ''}`.trim() }, item(
            gearEl({ id, name: r.name, rarity: r.rarity, lines: [`Rare x${r.rare} · zone +${r.zone}%`, `Auto ${clock(r.autoMs)}`] }),
            using ? h('span', { class: 'shop-tag' }, 'In use') : owned ? h('span', { class: 'shop-tag shop-tag--soft' }, 'Owned')
                : shut ? h('span', { class: 'shop-tag shop-tag--shut' }, `Mastery ${r.mastery}`)
                    : button(coins(r.price), () => buy({ type: 'buyRod', rod: id }, `${r.name}!`), { cls: 'btn--go', disabled: s.coins < r.price })));
    };

    // fish held: one card a kind with how many, the dearest first
    const stacks = new Map();
    for (const c of fish) stacks.set(c.id, [...(stacks.get(c.id) || []), c]);
    const sellCard = ([id, cards]) => h('div', { data: { fish: id }, class: 'shop-cell' }, item(
        cardEl(cards[0], { badge: `x${num(cards.length)}` }),
        button(['Sell', ...coins(CARDS[id].price * cards.length)], () => sell(id), { cls: 'btn--go' })));
    async function sell(id = null) {
        const r = await ui.ask({ type: 'sellFish', ...(id ? { id } : {}) });
        if (r) ui.toast(`Sold ${num(r.n)} fish for ${num(r.coins)} coins.`);
    }
    const worth = fish.reduce((a, c) => a + CARDS[c.id].price, 0);

    return {
        el: h('section', { class: 'screen fishshop' },
            h('div', { class: 'seg' }, seg('bait', 'Bait'), seg('rods', 'Rods'), seg('sell', 'Sell fish', fish.length ? num(fish.length) : null)),
            tab === 'bait' ? h('div', { class: 'grid shop-grid' }, Object.keys(T.fishing.bait).map(baitCard))
                : tab === 'rods' ? h('div', { class: 'grid shop-grid' }, ROD_IDS.map(rodCard))
                    : stacks.size ? [
                        stacks.size > 1 ? h('div', { class: 'row row--center' }, button(['Sell all', ...coins(worth)], () => sell(), { cls: 'btn--go btn--big shop-sellall' })) : null,
                        h('div', { class: 'grid shop-grid' }, [...stacks].sort((a, b) => CARDS[b[0]].price - CARDS[a[0]].price).map(sellCard)),
                    ] : h('p', { class: 'plain' }, 'No fish yet: catch some at the end of the pier.')),
    };
}

/** The fish log: every fish as a card, a row for each rarity; one not caught yet is its outline. */
export function fishLogScreen(ui) {
    const s = ui.store.save;
    const caught = FISH_IDS.filter((id) => s.index[id]).length;
    return {
        el: h('section', { class: 'screen fishlog' },
            h('h2', { class: 'head' }, `Fish log ${caught}/${FISH_IDS.length}`),
            RARITIES.map((r) => {
                const ids = FISH_IDS.filter((id) => CARDS[id].rarity === r);
                return h('div', { class: 'fish-row', data: { rarity: r } },
                    h('span', { class: 'odds-tag fish-row-tag', style: { '--c': RARITY[r].colors.tag } }, RARITY[r].name, ` ${ids.filter((id) => s.index[id]).length}/${ids.length}`),
                    h('div', { class: 'fish-cards' }, ids.map((id) => {
                        const n = s.index[id]?.n || 0;
                        const el = designEl(CARDS[id], { found: !!n, note: n ? `x${num(n)}` : '' });
                        el.dataset.fish = id;
                        el.classList.add('fish-entry');
                        if (!n) el.classList.add('is-unknown');
                        return el;
                    })));
            })),
    };
}
