// Shop: spend coins on packs, and open the packs you hold.
import { T } from '../../data/tuning.js';
import { coinsPerHour } from '../../game/idle.js';
import { h, button, icon, num } from '../dom.js';
import { packSize } from '../../game/packs.js';
import { openPacks, packImg, packName, packHolds } from './packs.js';

const FOR_SALE = Object.keys(T.packs).filter((id) => T.packs[id].price != null);

export function shopScreen(ui) {
    const s = ui.store.save;
    const held = Object.entries(s.packs).filter(([, n]) => n > 0);
    const offer = (id) => {
        const pack = T.packs[id];
        const short = Math.max(0, pack.price - s.coins);
        return h('div', { class: 'offer' },
            packImg(id),
            h('div', { class: 'offer-text' },
                h('h3', { class: 'head head--small' }, pack.name),
                h('p', { class: 'plain' }, `${packSize(id)} cards: ${packHolds(id)}.`),
                h('p', { class: 'price' }, icon('coin', 'Coins'), ` ${num(pack.price)}`)),
            button(short ? `${num(short)} short` : 'Buy', () => { if (ui.act({ type: 'buyPack', pack: id })) ui.toast(`${pack.name} bought.`); }, { cls: short ? '' : 'btn--go', disabled: short > 0 }));
    };
    return {
        el: h('section', { class: 'screen shop' },
            held.length ? h('div', { class: 'panel panel--call' },
                h('p', { class: 'head' }, 'Your packs'),
                h('div', { class: 'held' }, held.map(([id, n]) => h('button', { type: 'button', class: 'held-pack', onClick: () => openPacks(ui, id), 'aria-label': `Open ${packName(id)}, ${n} held` }, packImg(id), h('span', { class: 'held-n' }, `x${n}`)))),
                button('Open', () => openPacks(ui), { cls: 'btn--go' })) : null,
            h('h1', { class: 'title' }, 'Shop'),
            h('p', { class: 'plain' }, 'Coins come from the Farm: ', icon('coin', ''), ` ${num(coinsPerHour(s.farm.stage || s.progress.cleared))} an hour of wins${s.farm.on ? '' : ' once it is running'}.`),
            h('div', { class: 'offers' }, FOR_SALE.map(offer))),
    };
}
