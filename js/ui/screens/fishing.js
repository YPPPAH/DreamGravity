// The Lake's menus. (Fishing itself is done on the pier, in the world: js/ui/lakefish.js.)
// The fishing shop, at the pier's foot: bait, better rods (opened by fishing mastery, bought with coins)
// and fish sold. The fish log (the board on the shore): every fish there is, how many were caught.
import { T, RARITY } from '../../data/tuning.js';
import { CARDS } from '../../data/cards.js';
import { masteryInfo, FISH_IDS, fishOdds, poolOdds, rodOf, baitOf, ROD_IDS } from '../../game/fishing.js';
import { h, button, icon, pix, num } from '../dom.js';

const pct = (x) => `${Math.round(x)}%`;
const clock = (ms) => { const t = Math.round(ms / 1000); return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`; };

/** Mastery: its level over a bar. */
function masteryLine(save) {
    const m = masteryInfo(save.fishing.xp);
    return h('div', { class: 'xpline fish-mastery' },
        h('span', { class: 'xpline-lv' }, `Mastery ${m.level}`),
        h('div', { class: 'xp-bar' }, h('div', { class: 'xp-fill', style: { width: m.max ? '100%' : pct(m.into * 100 / m.need) } })),
        h('span', { class: 'xpline-n' }, m.max ? 'Max' : `${num(m.into)}/${num(m.need)}`));
}

/** A rod's picture: the first frame of its strip at the pier (assets/lake/rod[-kind].png). */
const rodPic = (id) => h('span', { class: 'shop-rod-pic' }, pix(`assets/lake/${id === 'wooden' ? 'rod' : `rod-${id}`}.png`, T.fishing.rods[id].name));

const TABS = { bait: 'fishshop', rods: 'fishshop/rods', sell: 'fishshop/sell' };

/** The fishing shop. */
export function fishShopScreen(ui) {
    const s = ui.store.save;
    const tab = TABS[ui.route[1]] ? ui.route[1] : 'bait';
    const level = masteryInfo(s.fishing.xp).level;
    const fish = Object.values(s.cards).filter((c) => CARDS[c.id].kind === 'fish');
    const seg = (id, label, n) => h('button', { type: 'button', class: `seg-b ${tab === id ? 'is-on' : ''}`, onClick: () => ui.go(TABS[id]) }, label, n != null ? h('span', { class: 'seg-n' }, n) : null);
    const buy = (op, text) => { const r = ui.act(op); if (r) ui.toast(text); };

    const baitRow = (id) => {
        const b = T.fishing.bait[id];
        const held = s.fishing.bait[id] || 0;
        const used = baitOf(s) === id;
        return h('div', { class: `shop-row ${used ? 'is-on' : ''}`.trim(), data: { bait: id } },
            icon(`bait-${id}`, b.name, 'shop-ico'),
            h('span', { class: 'shop-text' }, h('b', null, b.name), h('i', null, `Rare fish x${b.rare}`), h('i', { class: 'shop-held' }, held ? `${num(held)} held${used ? ' · in use' : ''}` : 'None held')),
            h('span', { class: 'shop-buys' },
                button([icon('coin', 'Coins'), ` ${num(b.price)}`], () => buy({ type: 'buyBait', bait: id, n: 1 }, `${b.name} +1`), { cls: 'btn--go', disabled: s.coins < b.price }),
                button(['x10 ', icon('coin', 'Coins'), ` ${num(b.price * 10)}`], () => buy({ type: 'buyBait', bait: id, n: 10 }, `${b.name} +10`), { cls: 'btn--go', disabled: s.coins < b.price * 10 })));
    };

    const rodRow = (id) => {
        const r = T.fishing.rods[id];
        const owned = ROD_IDS.indexOf(id) <= ROD_IDS.indexOf(rodOf(s).id);
        const using = rodOf(s).id === id;
        const shut = level < r.mastery;
        return h('div', { class: `shop-row ${using ? 'is-on' : ''} ${shut ? 'is-shut' : ''}`.trim(), data: { rod: id } },
            rodPic(id),
            h('span', { class: 'shop-text' }, h('b', null, r.name),
                h('i', null, `Zone +${r.zone}% · rare x${r.rare} · auto ${clock(r.autoMs)}`)),
            using ? h('span', { class: 'shop-tag' }, 'In use') : owned ? h('span', { class: 'shop-tag shop-tag--soft' }, 'Owned')
                : shut ? h('span', { class: 'shop-tag shop-tag--shut' }, `Mastery ${r.mastery}`)
                    : button([icon('coin', 'Coins'), ` ${num(r.price)}`], () => buy({ type: 'buyRod', rod: id }, `${r.name}!`), { cls: 'btn--go', disabled: s.coins < r.price }));
    };

    // fish held, one row a design, the dearest first
    const stacks = new Map();
    for (const c of fish) stacks.set(c.id, (stacks.get(c.id) || 0) + 1);
    const sellRow = ([id, n]) => h('div', { class: 'shop-row', data: { fish: id } },
        pix(`assets/art/${id}.png`, CARDS[id].name, 'shop-fish'),
        h('span', { class: 'shop-text' }, h('b', null, `${CARDS[id].name} x${num(n)}`), h('span', { class: 'odds-tag', style: { '--c': RARITY[CARDS[id].rarity].colors.tag } }, RARITY[CARDS[id].rarity].name)),
        button(['Sell ', icon('coin', 'Coins'), ` ${num(CARDS[id].price * n)}`], () => sell(id), { cls: 'btn--go' }));
    async function sell(id = null) {
        const r = await ui.ask({ type: 'sellFish', ...(id ? { id } : {}) });
        if (r) ui.toast(`Sold ${num(r.n)} fish for ${num(r.coins)} coins.`);
    }
    const worth = fish.reduce((a, c) => a + CARDS[c.id].price, 0);

    return {
        el: h('section', { class: 'screen fishshop' },
            h('div', { class: 'seg' }, seg('bait', 'Bait'), seg('rods', 'Rods'), seg('sell', 'Sell fish', fish.length ? num(fish.length) : null)),
            tab === 'bait' ? h('div', { class: 'panel shop-list' }, Object.keys(T.fishing.bait).map(baitRow), h('p', { class: 'plain soft' }, 'One bait a cast by hand. Choose it on the pier.'))
                : tab === 'rods' ? h('div', { class: 'panel shop-list' }, masteryLine(s), ROD_IDS.map(rodRow))
                    : h('div', { class: 'panel shop-list' },
                        stacks.size ? [...stacks].sort((a, b) => CARDS[b[0]].price - CARDS[a[0]].price).map(sellRow) : h('p', { class: 'plain' }, 'No fish yet: catch some at the end of the pier.'),
                        stacks.size > 1 ? h('div', { class: 'row row--center' }, button(['Sell all ', icon('coin', 'Coins'), ` ${num(worth)}`], () => sell(), { cls: 'btn--go btn--big shop-sellall' })) : null)),
    };
}

/** The fish log: every fish, caught or not (a silhouette), with how many and how often it bites. */
export function fishLogScreen(ui) {
    const s = ui.store.save;
    const m = masteryInfo(s.fishing.xp);
    const caught = FISH_IDS.filter((id) => s.index[id]).length;
    const odds = Object.fromEntries(fishOdds(m.level, false, rodOf(s).rare));
    const fishPart = poolOdds().find(([k]) => k === 'fish')[1] / 100;
    return {
        el: h('section', { class: 'screen fishlog' },
            h('div', { class: 'panel' }, h('h2', { class: 'head' }, `Fish log ${caught}/${FISH_IDS.length}`), masteryLine(s)),
            h('div', { class: 'grid fish-grid' }, FISH_IDS.map((id) => {
                const def = CARDS[id];
                const n = s.index[id]?.n || 0;
                return h('div', { class: `fish-entry ${n ? '' : 'is-unknown'}`.trim(), data: { fish: id } },
                    pix(n ? `assets/art/${id}.png` : `assets/sil/${id}.png`, n ? def.name : 'Not caught yet', 'fish-pic'),
                    h('b', null, n ? def.name : '???'),
                    h('span', { class: 'odds-tag', style: { '--c': RARITY[def.rarity].colors.tag } }, RARITY[def.rarity].name),
                    h('span', { class: 'fish-entry-n' }, n ? `x${num(n)} · ` : '', icon('coin', 'Coins'), num(def.price)),
                    h('span', { class: 'fish-entry-odds soft' }, `${(odds[def.rarity] * fishPart / FISH_IDS.filter((x) => CARDS[x].rarity === def.rarity).length).toFixed(1)}% a cast`));
            }))),
    };
}
