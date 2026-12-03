// The chest: the cards you own, your squad, and any packs waiting to be opened.
import { squadValue } from '../../game/ops.js';
import { h, button, num } from '../dom.js';
import { mineView } from './cards.js';
import { squadScreen } from './squad.js';
import { openPacks } from './packs.js';

export function chestScreen(ui) {
    const s = ui.store.save;
    const tab = ui.route[1] === 'squad' ? 'squad' : 'cards';
    const packs = Object.values(s.packs).reduce((a, b) => a + b, 0);
    const seg = (id, label, n) => h('button', { type: 'button', class: `seg-b ${tab === id ? 'is-on' : ''}`, onClick: () => ui.go(id === 'cards' ? 'chest' : 'chest/squad') }, label, h('span', { class: 'seg-n' }, n));
    return {
        el: h('section', { class: 'screen chest' },
            packs ? h('div', { class: 'panel panel--call' },
                h('p', { class: 'head' }, packs === 1 ? 'A pack is waiting' : `${num(packs)} packs are waiting`),
                button('Open', () => openPacks(ui), { cls: 'btn--go' })) : null,
            h('div', { class: 'seg' },
                seg('cards', 'Cards', `${num(Object.keys(s.cards).length)} cards`),
                seg('squad', 'Squad', `value ${num(squadValue(s))}`)),
            tab === 'squad' ? squadScreen(ui).el : mineView(ui)),
    };
}
