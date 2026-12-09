// What the travelling merchant here sells or trades (js/game/merchant.js): each offer as a tile, what it
// gives on it, what it takes under it (with how much of that the player has), and how many more times it
// can be taken this visit. Packs and things to use go to the chest; cards to the collection.
import { T, RARITY } from '../../data/tuning.js';
import { CARDS } from '../../data/cards.js';
import { offersOf, tradesLeft, heldOf } from '../../game/merchant.js';
import { tierName } from '../../game/forage.js';
import { h, button, icon, num, duration } from '../dom.js';
import { now } from '../platform.js';
import { packImg } from './packs.js';
import { designEl, gearEl } from '../card.js';
import { itemLines } from './event.js';

const ABOUT = {
    peddler: 'Packs, for coins. Some you will not find in any shop.',
    fishmonger: 'Fish wanted! Your catch, for packs and more.',
    collector: 'Found something? Trade it up for something rarer.',
    curio: 'Rare things, for coins and rare things.',
};

// The window is the merchant's stall: its cart's awning across the top (the colours of tools/art/merchants.py
// KINDS: awning, stripe), the merchant talking, and the trades as price tags on a shelf.
const AWNING = {
    peddler: ['#c8382a', '#f6ecd8'],
    fishmonger: ['#2f6fc8', '#e6ecf8'],
    collector: ['#4a7a3a', '#e8d4b0'],
    curio: ['#3d2a6b', '#b08ae0'],
};

const fishTier = (t) => RARITY[t]?.name || t;

/** What an offer gives, by name. */
function gotName(get) {
    if (get.pack) return T.packs[get.pack].name;
    if (get.item) return T.items[get.item].name;
    if (get.card) return CARDS[get.card].name;
    if (get.coins) return `${num(get.coins)} coins`;
    if (get.mat) return `A random ${tierName(get.mat)} material`;
    if (get.bait) return `${get.bait[1]} ${T.fishing.bait[get.bait[0]].name}`;
    if (get.mystery) return 'A mystery pack';
    return '';
}

/** Its picture. */
function gotPic(get) {
    if (get.pack) return packImg(get.pack);
    if (get.card) return designEl(CARDS[get.card], { size: 'tile' });
    if (get.item) {
        const def = T.items[get.item];
        return gearEl({ id: get.item, name: def.name, rarity: def.rarity || 'basic', lines: itemLines(def) });
    }
    if (get.coins) return h('span', { class: 'merchant-big' }, icon('coin', 'Coins'));
    if (get.bait) return h('span', { class: 'merchant-big' }, icon(`bait-${get.bait[0]}`, T.fishing.bait[get.bait[0]].name));
    if (get.mystery) return h('span', { class: 'merchant-big merchant-mystery merchant-mystery--pack' }, icon('pack', ''), h('b', null, '?'));
    return h('span', { class: `merchant-big merchant-mystery merchant-mystery--${get.mat}` }, '?');
}

/** What an offer takes, part by part: [icon, words, whether the player has enough]. */
function gives(save, give) {
    const out = [];
    if (give.coins) out.push([icon('coin', 'Coins'), `${num(give.coins)}`, save.coins >= give.coins, `${num(save.coins)} held`]);
    if (give.packs) {
        const [id, n] = give.packs;
        const held = save.packs[id] || 0;
        out.push([icon('pack', 'Packs'), `${n} ${T.packs[id].name}s`, held >= n, `${num(held)} held`]);
    }
    if (give.fish) {
        const [tier, n] = give.fish;
        const held = heldOf(save, 'fish', tier);
        out.push([icon('fish', 'Fish'), `${n} ${fishTier(tier)} fish`, held >= n, `${num(held)} held`]);
    }
    if (give.mat) {
        const [tier, n] = give.mat;
        const held = heldOf(save, 'mat', tier);
        out.push([icon('type-stone', 'Materials'), `${n} ${tierName(tier)} ${n === 1 ? 'material' : 'materials'}`, held >= n, `${num(held)} held`]);
    }
    return out;
}

export function merchantScreen(ui) {
    const s = ui.store.save;
    const v = ui.merchant?.();
    if (!v || v.scene !== ui.scene) return { el: h('section', { class: 'screen merchant' }, h('p', { class: 'plain' }, 'The merchant has moved on. Another will come.')) };

    async function trade(offer) {
        const r = await ui.ask({ type: 'merchantTrade', visit: v.id, offer: offer.id });
        if (!r) return;
        const get = offer.get;
        const card = r.cards?.length ? CARDS[ui.store.save.cards[r.cards[0].uid]?.id] : null;
        ui.toast(card ? `${card.name}! It is in your collection.` : get.coins ? `+${num(get.coins)} coins.`
            : get.mystery ? `It was a ${T.packs[r.pack].name}! It is in the chest.`
            : get.bait ? `${gotName(get)}: in your tackle at the Lake.`
            : get.item ? `${gotName(get)}: use it from the chest, under Items.` : `${gotName(get)}: it is in the chest.`);
    }

    const tile = (offer) => {
        const left = tradesLeft(s, v, offer);
        const parts = gives(s, offer.give);
        const short = parts.some(([, , ok]) => !ok);
        const swap = !!(offer.give.fish || offer.give.mat || offer.give.packs);
        const btn = left <= 0 ? button('Sold out', () => {}, { cls: 'offer-buy', disabled: true })
            : button([h('span', null, swap ? 'Trade' : 'Buy'), h('small', { class: 'event-left' }, `${left} left`)], () => trade(offer),
                { cls: short ? 'offer-buy' : 'offer-buy btn--go', disabled: short, title: short ? 'You do not have enough' : `${swap ? 'Trade for' : 'Buy'}: ${gotName(offer.get)}` });
        return h('div', { class: `offer event-offer merchant-offer merchant-tag ${left <= 0 ? 'is-gone' : ''}`.trim(), data: { offer: offer.id } },
            left <= 0 ? h('span', { class: 'event-tag event-tag--gone' }, 'Sold out') : null,
            h('div', { class: 'event-pic' }, gotPic(offer.get)),
            h('h3', { class: 'head head--small offer-name' }, gotName(offer.get)),
            h('ul', { class: 'merchant-gives' }, parts.map(([ic, words, ok, held]) => h('li', { class: ok ? '' : 'is-short', title: held }, ic, h('span', null, words), h('small', null, held)))),
            btn);
    };

    const [awn, stripe] = AWNING[v.kind] || AWNING.peddler;
    return {
        el: h('section', { class: `screen event merchant merchant--${v.kind}`, style: { '--awn': awn, '--stripe': stripe } },
            h('div', { class: 'merchant-awning', 'aria-hidden': 'true' }),
            h('div', { class: 'merchant-top' },
                h('span', { class: 'merchant-face' }, h('img', { class: 'pix', src: `assets/merchant/${v.kind}.png`, alt: '' })),
                h('span', { class: 'merchant-says' }, h('b', null, v.name), h('span', null, ABOUT[v.kind] || '')),
                h('span', { class: 'merchant-sign event-ends' }, `Leaves in ${duration(Math.max(60000, v.end - now()))}`)),
            h('div', { class: 'merchant-counter', 'aria-hidden': 'true' }),
            h('div', { class: 'offers merchant-shelf' }, offersOf(v, s.seed).map(tile))),
    };
}
