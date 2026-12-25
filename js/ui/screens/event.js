// The Event Shop (the Plaza's top right house, while an event is on): spend the event's currency
// (js/game/event.js, T.event). The day's deal first, at half price; then everything, each with what is
// left of its limit this week (new each Monday). What is bought lies in the chest (packs, cards, things to use), or is put on (the hat).
import { T } from '../../data/tuning.js';
import { CARDS } from '../../data/cards.js';
import { eventAt, dealOf, priceOf, stockLeft, weekEnd } from '../../game/event.js';
import { profileOf } from '../../game/profile.js';
import { h, button, icon, num, duration } from '../dom.js';
import { now, dateKey } from '../platform.js';
import { packImg } from './packs.js';
import { designEl, gearEl } from '../card.js';
import { heroPicture } from '../hero.js';
import { t } from '../../lang/index.js';

/** What a thing of the shop is called. */
export function itemName(item, ev) {
    if (item.kind === 'pack') return T.packs[item.pack].name;
    if (item.kind === 'card') return `${item.m === 'gold' ? 'Golden ' : item.m === 'rainbow' ? 'Rainbow ' : ''}${CARDS[item.card].name}`;
    if (item.kind === 'hat') return 'Santa Hat';
    if (item.kind === 'item') return T.items[item.item].name;
    return item.id;
}

/** Its picture (the night market's things too). */
export function itemPic(item, save) {
    if (item.kind === 'pack') return packImg(item.pack);
    if (item.kind === 'card') return designEl(CARDS[item.card], { size: 'tile', mutation: item.m || null });
    if (item.kind === 'hat') return h('span', { class: 'event-hat' }, heroPicture(`${profileOf(save).look}-${item.hat}`));
    // a thing to use: drawn as a card (assets/art/gear-<id>.png), what it does on it
    const def = T.items[item.item];
    return gearEl({ id: item.item, name: def.name, rarity: def.rarity || 'basic', lines: itemLines(def) });
}

/** What a thing to use does, on its card: its kind, and its effect. */
export function itemLines(def) {
    // the River's dishes (T.items, `dish`): what it does on one line, how long on the next (a card's line is short)
    if (def.dish) {
        const t = def.ms ? duration(def.ms) : 'Dish';
        if (def.fishXpPct) return [`+${def.fishXpPct}% fishing XP`, t];
        if (def.zone) return [`Needle green +${def.zone}`, t];
        if (def.hpPct) return [`+${def.hpPct}% health`, t];
        if (def.autoPct) return [`Auto ${def.autoPct}% faster`, t];
        if (def.healPct) return [`+${def.dmgPct}% dmg, heal ${def.healPct}%`, t];
        if (def.kgTimes) return [`Fish x${def.kgTimes} weight`, t];
        if (def.coinPct) return [`x${1 + def.coinPct / 100} coins`, t];
        if (def.levels) return [`${def.levels === 1 ? '+1 level' : `+${def.levels} levels`} to a creature`, 'Dish'];
        if (def.farmWins) return [`XP of ${def.farmWins} Farm wins`, 'Dish'];
    }
    if (def.dmgPct) return ['Boost', `+${def.dmgPct}% damage, ${duration(def.ms)}`];
    if (def.coinPct) return ['Boost', `x${1 + def.coinPct / 100} coins, ${duration(def.ms)}`];
    if (def.xpPct) return ['Boost', `x${1 + def.xpPct / 100} XP, ${duration(def.ms)}`];
    if (def.levels) return ['Treat', `${def.levels === 1 ? '+1 level' : `+${def.levels} levels`} to a creature`];
    if (def.farmWins) return ['Treat', `XP of ${def.farmWins} Farm wins`];
    if (def.relic) return ['Relic', def.walkPct ? `Walk ${def.walkPct}% faster` : 'Points to gifts'];      // (the Swift Boots; the Gift Compass)
    return [''];
}

let buying = false;                      // (one purchase at a time: a press while one is on its way to the server does nothing)

export function eventScreen(ui) {
    const s = ui.store.save;
    const ev = eventAt(now());
    if (!ev) return { el: h('section', { class: 'screen event' }, h('p', { class: 'plain' }, 'The Event Shop is closed until the next event.')) };
    const have = s.event?.id === ev.id ? s.event.flakes : 0;
    const today = dateKey();
    const deal = dealOf(ev, today);
    const cur = (n) => [icon('flake', ev.currency), ` ${num(n)}`];

    async function buy(item) {
        if (buying) return;
        buying = true;
        try { await ui.ask({ type: 'eventBuy', item: item.id }); } finally { buying = false; }
    }
    /** `n` of a thing bought in one go (Candy Canes for the Forge's recipes, packs). */
    async function buyMany(item, n) {
        if (buying) return;
        buying = true;
        let rs = null;
        try { rs = await ui.askMany(Array.from({ length: n }, () => ({ type: 'eventBuy', item: item.id }))); } finally { buying = false; }
        const got = (rs || []).filter(Boolean).length;
        if (got) ui.toast(`Bought ${got} × ${itemName(item, ev)}`);
    }
    const MANY = 5;                      // (how many the second button buys)
    // (what can be bought again and again: not a hat or a relic, which are had once)
    const many = (item) => item.kind !== 'hat' && !(item.kind === 'item' && T.items[item.item]?.relic);

    // (sold out: nothing left, or a relic or the hat owned)
    const soldOut = (item) => stockLeft(s, ev, item, now()) <= 0 || (item.kind === 'hat' && s.closet.includes(item.hat))
        || (item.kind === 'item' && !!T.items[item.item].relic && s.items?.[item.item] > 0);
    const offer = (item, big = false) => {
        const price = priceOf(ev, item, today);
        const left = stockLeft(s, ev, item, now());
        const owned = item.kind === 'hat' ? s.closet.includes(item.hat) : item.kind === 'item' && T.items[item.item].relic && s.items?.[item.item] > 0;
        const short = price > have;
        const sale = item.id === deal;
        let btn;
        if (owned || left <= 0) btn = button(owned ? t('Owned', null, 'event') : 'Sold out', () => {}, { cls: 'offer-buy', disabled: true });
        // (on the day's deal, the old price is struck out inside the button, by the new)
        // (and what is left of a limited thing, right of the price)
        else btn = button([h('span', { class: 'event-price' }, ...(sale ? [h('s', { class: 'event-was' }, cur(item.price)), ' '] : []), ...cur(price)),
            item.limit != null ? h('small', { class: 'event-left', title: 'This week' }, `${left} left`) : null], () => buy(item),
            { cls: short ? 'offer-buy' : 'offer-buy btn--go', disabled: short, title: short ? `${num(price - have)} short` : `Buy: ${itemName(item, ev)}` });
        // a second button: MANY at once, when there is enough for them and enough left
        const five = !owned && many(item) && left >= MANY && have >= price * MANY
            ? button([`Buy ${MANY} · `, ...cur(price * MANY)], () => buyMany(item, MANY), { cls: 'offer-many', title: `Buy ${MANY}: ${num(price * MANY)} ${ev.currency.toLowerCase()}` }) : null;
        const gone = soldOut(item);
        return h('div', { class: `offer event-offer ${big ? 'event-offer--deal' : ''} ${gone ? 'is-gone' : ''}`.replace(/\s+/g, ' ').trim(), data: { item: item.id } },
            // a tag on the corner: sold out (when nothing is left, even on the day's deal), else the deal's discount
            gone ? h('span', { class: 'event-tag event-tag--gone' }, 'Sold out') : sale ? h('span', { class: 'event-tag event-sale', title: 'Today\'s deal' }, h('small', null, 'Daily deal'), `−${100 - ev.dealPct}%`) : null,
            h('div', { class: 'event-pic' }, itemPic(item, s)),
            h('h3', { class: 'head head--small offer-name' }, itemName(item, ev)),
            five ? h('div', { class: 'offer-buys' }, btn, five) : btn);
    };

    const dealItem = ev.shop.find((x) => x.id === deal);
    return {
        el: h('section', { class: 'screen event' },
            h('div', { class: 'event-top' },
                h('span', { class: 'event-have', title: ev.currency }, icon('flake', ev.currency), h('strong', null, num(have))),
                h('span', { class: 'event-ends' }, `Ends in ${ev.end - now() > 2 * 86400000 ? `${Math.floor((ev.end - now()) / 86400000)} days` : duration(ev.end - now())}`),
                // (the limits are new each week, from Monday: told while the event goes on past it)
                weekEnd(now()) < ev.end ? h('span', { class: 'event-ends event-restock' }, `New stock in ${weekEnd(now()) - now() > 2 * 86400000 ? `${Math.floor((weekEnd(now()) - now()) / 86400000)} days` : duration(weekEnd(now()) - now())}`) : null),
            // the day's deal is the first of the grid, marked, not a block of its own over it; what is sold
            // out comes last (the deal too, once sold out)
            h('div', { class: 'offers' }, [dealItem, ...ev.shop.filter((x) => x.id !== deal)].map((x, i) => ({ x, big: i === 0 && !soldOut(x) }))
                .sort((a, b) => soldOut(a.x) - soldOut(b.x)).map(({ x, big }) => offer(x, big)))),
    };
}
