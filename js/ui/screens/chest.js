// The chest: the cards you own, your squad, and your items: packs waiting to be opened, and materials.
import { T } from '../../data/tuning.js';
import { CARDS } from '../../data/cards.js';
import { uidOf } from '../../game/cards.js';
import { squadValue } from '../../game/ops.js';
import { h, button, num } from '../dom.js';
import { cardEl } from '../card.js';
import { mineView, openCard } from './cards.js';
import { squadScreen } from './squad.js';
import { openPacks, packImg, packName } from './packs.js';

const TABS = { cards: 'chest', squad: 'chest/squad', items: 'chest/items' };
const isMaterial = (card) => CARDS[card.id].kind === 'material';

/** Items: every pack the player holds (press one to open it), then the materials. */
function itemsView(ui) {
    const s = ui.store.save;
    const held = Object.keys(T.packs).filter((id) => s.packs[id] > 0);
    const materials = Object.values(s.cards).filter(isMaterial).sort((a, b) => CARDS[a.id].name.localeCompare(CARDS[b.id].name) || a.n - b.n);
    if (!held.length && !materials.length) {
        return h('div', { class: 'panel' }, h('p', { class: 'plain' }, 'Packs you buy or win wait here until you open them. Materials are kept here too.'));
    }
    return h('div', { class: 'items' },
        held.length ? h('div', { class: 'held' }, held.map((id) => h('button', {
            type: 'button', class: 'held-pack', data: { pack: id }, onClick: () => openPacks(ui, id), 'aria-label': `Open ${packName(id)}, ${s.packs[id]} held`,
        }, packImg(id), h('span', { class: 'held-n' }, `x${s.packs[id]}`), h('span', { class: 'held-name' }, packName(id))))) : null,
        materials.length ? h('div', { class: 'grid' }, materials.map((card) => cardEl(card, { onClick: () => openCard(ui, uidOf(card)) }))) : null);
}

export function chestScreen(ui) {
    const s = ui.store.save;
    const tab = TABS[ui.route[1]] ? ui.route[1] : 'cards';
    const packs = Object.values(s.packs).reduce((a, b) => a + b, 0);
    const cards = Object.values(s.cards);
    const materials = cards.filter(isMaterial).length;
    const seg = (id, label, n) => h('button', { type: 'button', class: `seg-b ${tab === id ? 'is-on' : ''}`, onClick: () => ui.go(TABS[id]) }, label, h('span', { class: 'seg-n' }, n));
    return {
        el: h('section', { class: 'screen chest' },
            packs && tab !== 'items' ? h('div', { class: 'panel panel--call' },
                h('p', { class: 'head' }, packs === 1 ? 'A pack is waiting' : `${num(packs)} packs are waiting`),
                button('Open', () => openPacks(ui), { cls: 'btn--go' })) : null,
            h('div', { class: 'seg' },
                seg('cards', 'Cards', `${num(cards.length - materials)} cards`),
                seg('squad', 'Squad', `value ${num(squadValue(s))}`),
                seg('items', 'Items', num(packs + materials))),
            tab === 'squad' ? squadScreen(ui).el : tab === 'items' ? itemsView(ui) : mineView(ui)),
    };
}
