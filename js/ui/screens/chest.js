// The chest: the cards you own, your squad, and your items: packs waiting to be opened, and materials.
import { T } from '../../data/tuning.js';
import { CARDS } from '../../data/cards.js';
import { uidOf, isMaxLevel, valueOf } from '../../game/cards.js';
import { boostOn } from '../../game/event.js';
import { now } from '../platform.js';
import { squadValue } from '../../game/ops.js';
import { h, button, num, icon, duration } from '../dom.js';
import { cardEl } from '../card.js';
import { mineView, openCard } from './cards.js';
import { squadScreen } from './squad.js';
import { openPacks, packImg, packName } from './packs.js';

const TABS = { cards: 'chest', squad: 'chest/squad', items: 'chest/items' };
const isMaterial = (card) => CARDS[card.id].kind === 'material' || CARDS[card.id].kind === 'fish';      // (fish lie here too)

/** Hot Cocoa: which creature drinks it. */
function pickCreature(ui, item) {
    const s = ui.store.save;
    const mine = Object.values(s.cards).filter((c) => CARDS[c.id].kind === 'creature' && !isMaxLevel(c)).sort((a, b) => valueOf(b) - valueOf(a));
    if (!mine.length) { ui.toast('None of your creatures can level up.'); return; }
    const close = ui.modal(h('div', { class: 'pick' },
        h('h2', { class: 'head' }, `${T.items[item].name}: for which creature?`),
        h('div', { class: 'grid' }, mine.map((card) => cardEl(card, {
            onClick: () => {
                close();
                const r = ui.act({ type: 'useItem', item, uid: uidOf(card) });
                if (r) ui.toast(`${CARDS[card.id].name}: +${num(r.result.gain)} XP${r.result.level > r.result.before ? `, level ${r.result.level}!` : ''}`);
            },
        }))),
        button('Cancel', () => close())));
}

/** The things to use (T.items): each with how many, what it does, and a button to use one. */
function usables(ui) {
    const s = ui.store.save;
    const ids = Object.keys(T.items).filter((id) => s.items?.[id] > 0);
    if (!ids.length) return null;
    const t = now();
    return h('div', { class: 'usables' }, ids.map((id) => {
        const def = T.items[id];
        const running = def.ms && boostOn(s, id, t);
        const note = def.dmgPct ? `+${def.dmgPct}% damage` : def.coinPct ? `×${1 + def.coinPct / 100} coins` : def.xpPct ? `×${1 + def.xpPct / 100} XP` : def.upgradePct ? `+${def.upgradePct}% upgrade chance at the Forge` : `XP of ${def.farmWins} Farm wins`;
        return h('div', { class: 'usable', data: { item: id } },
            icon(id, def.name, 'usable-ico'),
            h('span', { class: 'usable-text' }, h('b', null, `${def.name} x${s.items[id]}`), h('i', null, def.ms ? `${note}, ${duration(def.ms)}${running ? ` · ${duration(s.boosts[id].until - t)} left` : ''}` : note)),
            def.upgradePct ? null : button(running ? 'Add time' : 'Use', () => {
                if (!def.ms) { pickCreature(ui, id); return; }
                if (ui.act({ type: 'useItem', item: id })) ui.toast(`${def.name}: on for ${duration(ui.store.save.boosts[id].until - now())}.`);
            }, { cls: 'btn--go' }));
    }));
}

/**
 * Items: every pack the player holds (press one to open it), and the materials, one stack for each kind
 * with how many (they are all alike), each in a cell of the same grid; then the things to use.
 */
function itemsView(ui) {
    const s = ui.store.save;
    const held = Object.keys(T.packs).filter((id) => s.packs[id] > 0);
    const stacks = new Map();
    for (const card of Object.values(s.cards).filter(isMaterial).sort((a, b) => CARDS[a.id].name.localeCompare(CARDS[b.id].name) || a.n - b.n)) {
        if (!stacks.has(card.id)) stacks.set(card.id, []);
        stacks.get(card.id).push(card);
    }
    const use = usables(ui);
    const fish = Object.values(s.cards).filter((c) => CARDS[c.id].kind === 'fish');
    const fishCoins = fish.reduce((a, c) => a + CARDS[c.id].price, 0);
    if (!held.length && !stacks.size && !use) {
        return h('div', { class: 'panel' }, h('p', { class: 'plain' }, 'Packs you buy or win wait here until you open them. Materials are kept here too.'));
    }
    const packCell = (id) => h('button', {
        type: 'button', class: 'held-pack', data: { pack: id }, onClick: () => openPacks(ui, id), 'aria-label': `Open ${packName(id)}, ${s.packs[id]} held`,
    }, packImg(id), h('span', { class: 'held-n' }, `x${s.packs[id]}`), h('span', { class: 'held-name' }, packName(id)));
    const matCell = ([id, cards]) => h('button', {
        type: 'button', class: `held-pack held-mat ${cards.length > 1 ? 'is-stack' : ''}`.trim(), data: { card: id }, onClick: () => openCard(ui, uidOf(cards[0])),
        'aria-label': `${CARDS[id].name}, ${CARDS[id].kind === 'fish' ? 'a fish' : 'a material'}, ${cards.length} held`,
    }, h('span', { class: 'held-card' }, cardEl(cards[0])), h('span', { class: 'held-n' }, `x${cards.length}`), h('span', { class: 'held-name' }, CARDS[id].name));
    return h('div', { class: 'items' },
        held.length || stacks.size ? h('div', { class: 'held' }, held.map(packCell), [...stacks].map(matCell)) : null,
        // fish are caught to be sold: all of them at once, for their price
        fish.length ? h('div', { class: 'panel sell-fish' },
            h('span', null, icon('rod', ''), ` ${num(fish.length)} fish`),
            button(['Sell all ', icon('coin', 'Coins'), ` ${num(fishCoins)}`], async () => {
                const r = await ui.ask({ type: 'sellFish' });
                if (r) ui.toast(`Sold ${num(r.n)} fish for ${num(r.coins)} coins.`);
            }, { cls: 'btn--go' })) : null,
        use);
}

export function chestScreen(ui) {
    const s = ui.store.save;
    const tab = TABS[ui.route[1]] ? ui.route[1] : 'cards';
    const packs = Object.values(s.packs).reduce((a, b) => a + b, 0);
    const cards = Object.values(s.cards);
    const materials = cards.filter(isMaterial).length;
    const usable = Object.values(s.items || {}).reduce((a, b) => a + b, 0);
    const seg = (id, label, n) => h('button', { type: 'button', class: `seg-b ${tab === id ? 'is-on' : ''}`, onClick: () => ui.go(TABS[id]) }, label, h('span', { class: 'seg-n' }, n));
    return {
        el: h('section', { class: 'screen chest' },
            packs && tab !== 'items' ? h('div', { class: 'panel panel--call' },
                h('p', { class: 'head' }, packs === 1 ? 'A pack is waiting' : `${num(packs)} packs are waiting`),
                button('Open', () => openPacks(ui), { cls: 'btn--go' })) : null,
            h('div', { class: 'seg' },
                seg('cards', 'Cards', `${num(cards.length - materials)} cards`),
                seg('squad', 'Squad', `value ${num(squadValue(s))}`),
                seg('items', 'Items', num(packs + materials + usable))),
            tab === 'squad' ? squadScreen(ui).el : tab === 'items' ? itemsView(ui) : mineView(ui)),
    };
}
