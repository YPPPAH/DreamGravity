// The Event Shop (the Plaza's top right house, while an event is on): spend the event's currency
// (js/game/event.js, T.event). The day's deal on top, at half price; then everything, each with what is
// left of its limit. What is bought lies in the chest (packs, cards, things to use), or is put on (the hat).
import { T } from '../../data/tuning.js';
import { CARDS } from '../../data/cards.js';
import { eventAt, dealOf, priceOf, stockLeft } from '../../game/event.js';
import { isOpen, unlockLevel } from '../../game/player.js';
import { profileOf } from '../../game/profile.js';
import { h, button, icon, num, duration } from '../dom.js';
import { now, dateKey } from '../platform.js';
import { packImg } from './packs.js';
import { designEl } from '../card.js';
import { heroPicture } from '../world.js';

/** What a thing of the shop is called. */
export function itemName(item, ev) {
    if (item.kind === 'pack') return T.packs[item.pack].name;
    if (item.kind === 'card') return CARDS[item.card].name;
    if (item.kind === 'material') return 'Material';
    if (item.kind === 'hat') return 'Santa Hat';
    if (item.kind === 'item') return T.items[item.item].name;
    return item.id;
}

/** What a thing of the shop does, in a few words. */
function itemNote(item) {
    if (item.kind === 'pack') return 'Into the chest';
    if (item.kind === 'card') return CARDS[item.card].kind === 'material' ? 'For the Forge' : 'Event creature';
    if (item.kind === 'material') return 'Of an element you pick';
    if (item.kind === 'hat') return 'Worn at once';
    const def = T.items[item.item];
    if (def.dmgPct) return `+${def.dmgPct}% damage, ${duration(def.ms)}`;
    if (def.coinPct) return `×${1 + def.coinPct / 100} coins, ${duration(def.ms)}`;
    if (def.xpPct) return `×${1 + def.xpPct / 100} XP, ${duration(def.ms)}`;
    if (def.farmWins) return `XP of ${def.farmWins} Farm wins`;
    return '';
}

/** Its picture. */
function itemPic(item, save) {
    if (item.kind === 'pack') return packImg(item.pack);
    if (item.kind === 'card') return designEl(CARDS[item.card], { size: 'tile' });
    if (item.kind === 'material') return h('span', { class: 'event-mats' }, T.elements.map((el) => icon(`el-${el}-lg`, T.elementNames[el])));
    if (item.kind === 'hat') return h('span', { class: 'event-hat' }, heroPicture(`${profileOf(save).look}-${item.hat}`));
    return icon(item.item, '', 'event-ico');
}

export function eventScreen(ui) {
    const s = ui.store.save;
    const ev = eventAt(now());
    if (!ev) return { el: h('section', { class: 'screen event' }, h('p', { class: 'plain' }, 'The Event Shop is closed until the next event.')) };
    const have = s.event?.id === ev.id ? s.event.flakes : 0;
    const today = dateKey();
    const deal = dealOf(ev, today);
    const cur = (n) => [icon('flake', ev.currency), ` ${num(n)}`];

    async function buy(item, element = null) {
        const r = await ui.ask({ type: 'eventBuy', item: item.id, ...(element ? { element } : {}) });
        if (!r) return;
        const what = r.cards?.length ? CARDS[ui.store.save.cards[r.cards[0].uid]?.id]?.name || itemName(item, ev) : itemName(item, ev);
        ui.toast(item.kind === 'hat' ? 'The hat is on. Everybody can see it.' : `${what} bought. ${item.kind === 'pack' ? 'It is in the chest.' : item.kind === 'item' ? 'Use it from the chest, under Items.' : 'It is in the chest.'}`);
    }

    /** A material: which element first. */
    function pickElement(item) {
        const close = ui.modal(h('div', { class: 'confirm' },
            h('h2', { class: 'head' }, 'Which element?'),
            h('div', { class: 'row event-els' }, T.elements.map((el) => button([icon(`el-${el}-lg`, ''), ` ${T.elementNames[el]}`], () => { close(); buy(item, el); }))),
            button('Cancel', () => close())),
        { cls: 'sheet--small' });
    }

    const offer = (item, big = false) => {
        const price = priceOf(ev, item, today);
        const left = stockLeft(s, ev, item);
        const lock = item.kind === 'pack' ? (item.lock || item.pack) : null;
        const shut = lock && !isOpen(s, lock);
        const worn = item.kind === 'hat' && s.hat === item.hat;
        const short = price > have;
        const sale = item.id === deal;
        let btn;
        if (shut) btn = button(`Level ${unlockLevel(lock)}`, () => {}, { cls: 'offer-buy offer-level', disabled: true });
        else if (worn || left <= 0) btn = button(worn ? 'Worn' : 'Sold out', () => {}, { cls: 'offer-buy', disabled: true });
        else btn = button(cur(price), () => (item.kind === 'material' ? pickElement(item) : buy(item)),
            { cls: short ? 'offer-buy' : 'offer-buy btn--go', disabled: short, title: short ? `${num(price - have)} short` : `Buy: ${itemName(item, ev)}` });
        return h('div', { class: `offer event-offer ${big ? 'event-offer--deal' : ''} ${shut ? 'is-shut' : ''}`.replace(/\s+/g, ' ').trim(), data: { item: item.id } },
            sale ? h('span', { class: 'event-sale' }, `−${100 - ev.dealPct}%`) : null,
            h('div', { class: 'event-pic' }, itemPic(item, s)),
            h('h3', { class: 'head head--small offer-name' }, itemName(item, ev)),
            h('p', { class: 'event-note' }, itemNote(item)),
            sale ? h('p', { class: 'event-was' }, h('s', null, cur(item.price))) : null,
            item.limit != null ? h('p', { class: 'event-left' }, `${left} of ${item.limit} left`) : null,
            btn);
    };

    const dealItem = ev.shop.find((x) => x.id === deal);
    return {
        el: h('section', { class: 'screen event' },
            h('div', { class: 'event-top' },
                h('span', { class: 'event-have', title: ev.currency }, icon('flake', ev.currency), h('strong', null, num(have))),
                h('span', { class: 'event-ends' }, `Ends in ${ev.end - now() > 2 * 86400000 ? `${Math.floor((ev.end - now()) / 86400000)} days` : duration(ev.end - now())}`)),
            h('h2', { class: 'head head--small event-head' }, "Today's deal"),
            h('div', { class: 'offers event-deal' }, offer(dealItem, true)),
            h('h2', { class: 'head head--small event-head' }, 'Everything'),
            h('div', { class: 'offers' }, ev.shop.filter((x) => x.id !== deal).map((x) => offer(x))),
            h('p', { class: 'plain event-foot' }, `Find ${ev.currency.toLowerCase()} in the gifts lying about the Outpost, the Plaza and the Forest. What is left when the event ends becomes ${ev.coinsPer} coins each.`)),
    };
}
