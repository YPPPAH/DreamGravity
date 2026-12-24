// Shop: spend coins on packs, each up to so many a week (new each Monday), the better ones from a level of their own
// (T.shop, js/game/shop.js). In the Event Shop's cells: the day's deal first, at half price; then the rest, each with
// what is left of it this week; what is sold out after them, and last what the player's level has not opened yet.
// What is bought lies in the chest, under Items.
import { T, RARITY } from '../../data/tuning.js';
import { h, button, icon, num, duration } from '../dom.js';
import { packSize, packOdds } from '../../game/packs.js';
import { packImg } from './packs.js';
import { SHOP_PACKS, shopOpen, shopLevel, shopLeft, shopDeal, shopPrice, weekEnd } from '../../game/shop.js';
import { now, dateKey } from '../platform.js';
import { lockTag } from '../locks.js';

const DAY = 86400000;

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
            pack.extra ? h('li', { class: 'odds-extra', title: 'One extra card, in that many packs of a hundred' }, plate(pack.extra.rarity), h('strong', null, `${pack.extra.pct}%`)) : null,
            // (it may turn into the pack above it as it opens: T.packUpPct)
            // (a picture, no words: the pack's name on a hover)
            pack.up && T.packs[pack.up] ? h('li', { class: 'odds-extra odds-up', title: `Turns into the ${T.packs[pack.up].name} as it opens, in that many packs of a hundred`, 'aria-label': `Turns into the ${T.packs[pack.up].name}: ${T.packUpPct}%` },
                h('span', { class: 'odds-up-pic' }, packImg(pack.up)), h('strong', null, `${T.packUpPct}%`)) : null),
        h('div', { class: 'row' }, button('Close', () => close(), { cls: 'btn--go' }))),
    { cls: 'sheet--small' });
}

export function shopScreen(ui) {
    const s = ui.store.save;
    const t = now(), today = dateKey(t);
    const deal = shopDeal(s, today);
    const coins = (n) => [icon('coin', 'Coins'), ` ${num(n)}`];
    const gone = (id) => shopOpen(s, id) && shopLeft(s, id, t) <= 0;
    // a pack for sale: its picture (press it to see what is in it), its name, and its price on the button with what is left
    const offer = (id) => {
        const pack = T.packs[id];
        const shut = !shopOpen(s, id);              // the player's level has not opened it: it shows, with the level in place of the price
        const left = shopLeft(s, id, t), out = gone(id);
        const price = shopPrice(s, id, today), sale = id === deal;
        const short = price > s.coins;
        // (on the day's deal, the old price is struck out inside the button, by the new; what is left this week, right of it)
        const btn = shut ? button(lockTag('level', shopLevel(id)), () => {}, { cls: 'offer-buy offer-level', disabled: true, title: `Opens at level ${shopLevel(id)}` })
            : out ? button('Sold out', () => {}, { cls: 'offer-buy', disabled: true, title: 'New stock on Monday' })
                : button([h('span', { class: 'event-price' }, ...(sale ? [h('s', { class: 'event-was' }, coins(pack.price)), ' '] : []), ...coins(price)),
                    h('small', { class: 'event-left', title: `This week: ${left} of ${T.shop.week[id]}` }, `${left} left`)], () => { ui.act({ type: 'buyPack', pack: id }); },
                { cls: short ? 'offer-buy' : 'offer-buy btn--go', disabled: short, title: short ? `${num(price - s.coins)} coins short` : `Buy a ${pack.name}` });
        return h('div', { class: `offer event-offer ${sale && !out ? 'event-offer--deal' : ''} ${out ? 'is-gone' : ''} ${shut ? 'is-shut' : ''}`.replace(/\s+/g, ' ').trim(), data: { pack: id } },
            // a tag on the corner: sold out, else the deal's discount
            out ? h('span', { class: 'event-tag event-tag--gone' }, 'Sold out') : sale ? h('span', { class: 'event-tag event-sale', title: 'Today\'s deal' }, h('small', null, 'Daily deal'), `−${100 - T.shop.dealPct}%`) : null,
            h('div', { class: 'event-pic' }, h('button', { type: 'button', class: 'offer-pack', onClick: () => openOdds(ui, id), 'aria-label': `${pack.name}: what is in it` }, packImg(id))),
            h('h3', { class: 'head head--small offer-name' }, pack.name),
            btn);
    };
    const rank = (id) => (!shopOpen(s, id) ? 3 : gone(id) ? 2 : id === deal ? 0 : 1);
    const restock = weekEnd(t) - t;
    return {
        el: h('section', { class: 'screen shop' },
            h('div', { class: 'event-top' }, h('span', { class: 'event-ends event-restock' }, `New stock in ${restock > 2 * DAY ? `${Math.floor(restock / DAY)} days` : duration(restock)}`)),
            h('div', { class: 'offers' }, [...SHOP_PACKS].sort((a, b) => rank(a) - rank(b)).map(offer))),
    };
}
