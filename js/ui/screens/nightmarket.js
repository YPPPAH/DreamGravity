// The night market (the Plaza, at night: js/game/night.js, T.night.market): a few things for coins, new
// every night, each with what is left of its limit tonight. What is bought lies in the chest.
import { T } from '../../data/tuning.js';
import { CARDS } from '../../data/cards.js';
import { nightKey, nightTurn, marketOffers, marketLeft } from '../../game/night.js';
import { h, button, icon, num, duration } from '../dom.js';
import { now } from '../platform.js';
import { itemName, itemPic } from './event.js';
import { clockAt } from '../night.js';
import { gotCard } from '../../game/cards.js';

let buying = false;                      // (one purchase at a time: a press while one is on its way to the server does nothing)

export function nightMarketScreen(ui) {
    const s = ui.store.save;
    const t = now();
    const key = nightKey(t);
    if (!key) {
        return { el: h('section', { class: 'screen nightmarket' },
            h('p', { class: 'plain' }, `The night market is shut. It opens at night, at ${clockAt(nightTurn(t))} (in ${duration(nightTurn(t) - t)}).`)) };
    }
    async function buy(offer) {
        if (buying) return;
        buying = true;
        let r = null;
        try { r = await ui.ask({ type: 'nightBuy', item: offer.id }); } finally { buying = false; }
        if (!r) return;
        // (only a card drawn by chance is told: which one it was)
        const got = r.cards?.length ? CARDS[gotCard(ui.store.save, r.cards[0])?.id]?.name : null;
        if (got) ui.toast(`You got ${got}.`);
    }
    const coins = (n) => [icon('coin', 'Coins'), ` ${num(n)}`];
    const offerEl = (o) => {
        const left = marketLeft(s, t, o);
        const short = o.coins > s.coins;
        const btn = left <= 0 ? button('Sold out', () => {}, { cls: 'offer-buy', disabled: true })
            : button([h('span', { class: 'event-price' }, ...coins(o.coins)), h('small', { class: 'event-left' }, `${left} left`)], () => buy(o),
                { cls: short ? 'offer-buy' : 'offer-buy btn--go', disabled: short, title: short ? `${num(o.coins - s.coins)} short` : `Buy: ${itemName(o)}` });
        return h('div', { class: `offer event-offer ${left <= 0 ? 'is-gone' : ''}`.trim(), data: { item: o.id } },
            left <= 0 ? h('span', { class: 'event-tag event-tag--gone' }, 'Sold out') : null,
            h('div', { class: 'event-pic' }, itemPic(o, s)),
            h('h3', { class: 'head head--small offer-name' }, itemName(o)),
            btn);
    };
    const offers = marketOffers(key);
    return {
        el: h('section', { class: 'screen event nightmarket' },
            h('div', { class: 'event-top' },
                // (only how long it stays open: the coins are on the bar at the top)
                h('span', { class: 'event-ends', title: `Closes at ${clockAt(nightTurn(t))}` }, `Closes in ${duration(nightTurn(t) - t)}`)),
            h('div', { class: 'offers' }, offers.map((o) => ({ o, gone: marketLeft(s, t, o) <= 0 })).sort((a, b) => a.gone - b.gone).map(({ o }) => offerEl(o)))),
    };
}
