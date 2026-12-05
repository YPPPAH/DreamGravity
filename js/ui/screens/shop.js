// Shop: spend coins on packs. What is bought lies in the chest, under Items.
import { T, RARITY } from '../../data/tuning.js';
import { h, button, icon, num } from '../dom.js';
import { packSize, packOdds } from '../../game/packs.js';
import { packImg } from './packs.js';
import { isOpen, unlockLevel } from '../../game/player.js';

const FOR_SALE = Object.keys(T.packs).filter((id) => T.packs[id].price != null);

/** What a pack holds, as a picture: how many cards, and a bar with a slice for each rarity as wide as its odds. */
function openOdds(ui, id) {
    const pack = T.packs[id];
    const odds = packOdds(id);              // what can come out of it today
    const pct = (share) => (share < 0.5 ? 'under 1%' : `${Math.round(share)}%`);
    const plate = (rarity) => h('span', { class: 'odds-tag', style: { '--c': RARITY[rarity].colors.tag } }, RARITY[rarity].name);
    const close = ui.modal(h('div', { class: 'odds' },
        h('h2', { class: 'head' }, pack.name),
        h('div', { class: 'odds-top' }, packImg(id), h('p', { class: 'odds-count' }, h('strong', null, packSize(id)), ' creatures')),
        h('ul', { class: 'odds-list' },
            odds.map(([r, share]) => h('li', null, plate(r), h('strong', null, pct(share)))),
            pack.extra ? h('li', { class: 'odds-extra', title: 'One extra card, in that many packs of a hundred' }, plate(pack.extra.rarity), h('strong', null, `${pack.extra.pct}%`)) : null),
        h('div', { class: 'row' }, button('Close', () => close(), { cls: 'btn--go' }))),
    { cls: 'sheet--small' });
}

export function shopScreen(ui) {
    const s = ui.store.save;
    // a pack for sale: its picture (press it to see what is in it), its name, and its price on the button
    const offer = (id) => {
        const pack = T.packs[id];
        const short = pack.price > s.coins;
        const shut = !isOpen(s, id);                // the player's level has not opened it: it shows, with the level in place of the price
        return h('div', { class: `offer ${shut ? 'is-shut' : ''}`.trim(), data: { pack: id } },
            h('button', { type: 'button', class: 'offer-pack', onClick: () => openOdds(ui, id), 'aria-label': `${pack.name}: what is in it` }, packImg(id)),
            h('h3', { class: 'head head--small offer-name' }, pack.name),
            shut ? button(`Level ${unlockLevel(id)}`, () => {}, { cls: 'offer-buy offer-level', disabled: true, title: `Opens at level ${unlockLevel(id)}` })
                : button([icon('coin', 'Coins'), ` ${num(pack.price)}`], () => { if (ui.act({ type: 'buyPack', pack: id })) ui.toast(`${pack.name} bought. It is in the chest.`); },
                    { cls: short ? 'offer-buy' : 'offer-buy btn--go', disabled: short, title: short ? `${num(pack.price - s.coins)} coins short` : `Buy a ${pack.name}` }));
    };
    return {
        el: h('section', { class: 'screen shop' },
            h('div', { class: 'offers' }, FOR_SALE.map(offer))),
    };
}
