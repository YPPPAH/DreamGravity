// The Market in the Plaza (js/game/trade.js): the stall's window. Buy: every card up, by other players;
// Sell: the player's cards that can go (not in a team, not away), each put up for a price in its band;
// Yours: what is up now, and taking it back. What is up comes from the server (tradeLook); every move
// waits for its answer (ui.ask). Only players signed in with a confirmed email can buy or sell.
import { T, RARITY } from '../../data/tuning.js';
import { CARDS } from '../../data/cards.js';
import { coinsOf, uidOf } from '../../game/cards.js';
import { priceBand, feeOf } from '../../game/trade.js';
import { teamUids } from '../../game/ops.js';
import { awayUids } from '../../game/expeditions.js';
import { cardEl } from '../card.js';
import { h, button, icon, num, duration } from '../dom.js';

const TABS = { buy: 'Buy', sell: 'Sell', mine: 'Yours' };
const KINDS = { all: 'All', creature: 'Creatures', item: 'Gear', material: 'Materials', fish: 'Fish', treasure: 'Treasures' };
const SORTS = { new: 'Newest', low: 'Cheapest', high: 'Priciest' };
const ofKind = (kind, id) => kind === 'all' || (kind === 'item' ? ['equipment', 'blessing'].includes(CARDS[id]?.kind) : CARDS[id]?.kind === kind);
const PAGE = 24;
const ASK_MS = 20000;
let look = { at: 0, data: null, asking: false, failed: false };
const view = { kind: 'all', sort: 'new', shown: PAGE };

async function ask(ui) {
    if (look.asking) return;
    look.asking = true;
    try {
        const [r] = await ui.store.request([{ type: 'tradeLook' }]);
        look = { at: Date.now(), data: r?.result || look.data, asking: false, failed: !r?.result };
    } catch {
        look = { ...look, asking: false, failed: true, at: Date.now() };
    }
    if (ui.route[0] === 'market') ui.refresh();
}
const fresh = (ui) => { look.at = 0; ask(ui); };

const coins = (n) => h('span', { class: 'mk-coins' }, icon('coin', 'Coins'), ` ${num(n)}`);
const left = (ends) => (ends > Date.now() ? duration(ends - Date.now()) : 'its time is up');
/** A price tag on a string, under a card. */
const tag = (...kids) => h('div', { class: 'mk-tag' }, ...kids);

export function marketScreen(ui) {
    const tab = TABS[ui.route[1]] ? ui.route[1] : 'buy';
    const s = ui.store.save;
    const guest = !ui.cloud.user()?.email;
    if (tab === 'buy' && !look.asking && Date.now() - look.at > ASK_MS) setTimeout(() => ask(ui), 0);
    const seg = (id) => h('button', { type: 'button', class: `seg-b ${tab === id ? 'is-on' : ''}`, onClick: () => ui.go(`market/${id}`) },
        TABS[id], id === 'mine' ? h('span', { class: 'seg-n' }, `${s.trade.open.length}/${T.trade.most}`) : null);
    const pick = (map, key, on) => h('div', { class: 'mk-chips' }, Object.entries(map).map(([id, label]) =>
        h('button', { type: 'button', class: `mk-chip ${view[key] === id ? 'is-on' : ''}`, onClick: () => { view[key] = id; view.shown = PAGE; on(); } }, label)));
    const note = guest ? h('p', { class: 'mk-note' }, 'Guests can look. To buy or sell, add an email in Settings.') : null;

    let body;
    if (tab === 'buy') {
        const list = (look.data?.list || []).filter((l) => ofKind(view.kind, l.card.id) && CARDS[l.card.id])
            .sort((a, b) => (view.sort === 'low' ? a.price - b.price : view.sort === 'high' ? b.price - a.price : b.id - a.id));
        body = [pick(KINDS, 'kind', () => ui.refresh()), pick(SORTS, 'sort', () => ui.refresh()),
            !look.data ? h('p', { class: 'plain mk-wait' }, look.failed ? 'The Market cannot be reached now.' : 'Loading...')
                : !list.length ? h('p', { class: 'plain mk-wait' }, 'Nothing up for sale here yet.')
                    : h('div', { class: 'grid mk-grid' }, list.slice(0, view.shown).map((l) => h('div', { class: 'mk-item' },
                        cardEl(l.card, { size: 'tile' }),
                        tag(coins(l.price), h('span', { class: 'mk-by' }, l.mine ? 'yours' : `by ${l.name}`), h('span', { class: 'mk-left' }, left(l.ends)),
                            l.mine ? null : button('Buy', () => buy(ui, l), { cls: 'btn--go mk-btn', disabled: guest || s.coins < l.price }))))),
            look.data && list.length > view.shown ? button(`More (${num(list.length - view.shown)})`, () => { view.shown += PAGE; ui.refresh(); }, { cls: 'mk-more' }) : null];
    } else if (tab === 'sell') {
        const teams = new Set(teamUids(s));
        const away = new Set(awayUids(s));
        const cards = Object.values(s.cards).filter((c) => CARDS[c.id] && !teams.has(uidOf(c)) && !away.has(uidOf(c)) && ofKind(view.kind, c.id))
            .sort((a, b) => coinsOf(b) - coinsOf(a));
        const full = s.trade.open.length >= T.trade.most;
        body = [pick(KINDS, 'kind', () => ui.refresh()),
            h('p', { class: 'mk-note' }, full ? `You have ${T.trade.most} cards up: take one back, or wait for it to sell.` : `Pick a card to put up. Cards in a team or away are not shown. The Market keeps ${Math.round(T.trade.fee * 100)}% of a sale.`),
            !cards.length ? h('p', { class: 'plain mk-wait' }, 'No cards to sell.')
                : h('div', { class: 'grid mk-grid' }, cards.slice(0, view.shown).map((c) => h('div', { class: 'mk-item' },
                    cardEl(c, { size: 'tile', onClick: full || guest ? null : () => sell(ui, uidOf(c)) }),
                    tag(h('span', { class: 'mk-by' }, 'worth'), coins(coinsOf(c)), button('Sell', () => sell(ui, uidOf(c)), { cls: 'mk-btn', disabled: full || guest }))))),
            cards.length > view.shown ? button(`More (${num(cards.length - view.shown)})`, () => { view.shown += PAGE; ui.refresh(); }, { cls: 'mk-more' }) : null];
    } else {
        body = [!s.trade.open.length ? h('p', { class: 'plain mk-wait' }, 'Nothing of yours is up. Put a card up in Sell.')
            : h('div', { class: 'grid mk-grid' }, s.trade.open.map((l) => h('div', { class: 'mk-item' },
                cardEl(l.card, { size: 'tile' }),
                tag(coins(l.price), h('span', { class: 'mk-by' }, `you get ${num(l.price - feeOf(l.price))}`), h('span', { class: 'mk-left' }, left(l.ends)),
                    button('Take back', () => takeBack(ui, l), { cls: 'mk-btn' }))))),
        h('p', { class: 'mk-note' }, `A card is up for ${T.trade.days} days. Sold, its coins come to you when you next play; not sold, it comes back.`)];
    }
    return {
        el: h('section', { class: 'screen market' },
            h('div', { class: 'mk-awning', 'aria-hidden': 'true' }),
            h('div', { class: 'seg' }, Object.keys(TABS).map(seg)),
            note, ...body),
        onSync() {},
    };
}

async function buy(ui, l) {
    const def = CARDS[l.card.id];
    if (!(await ui.confirm(`Buy ${def.name} #${l.card.n} for ${num(l.price)} coins?`, `Buy for ${num(l.price)}`))) return;
    const r = await ui.ask({ type: 'tradeBuy', id: l.id });
    if (r) ui.toast(`${def.name} is yours.`);
    fresh(ui);
}

async function takeBack(ui, l) {
    const r = await ui.ask({ type: 'tradeCancel', id: l.id });
    if (r) ui.toast(`${CARDS[l.card.id].name} is back with your cards.`);
    fresh(ui);
}

/** The price sheet for a card: its band, what the Market keeps, what comes to the player. */
function sell(ui, uid) {
    const card = ui.store.save.cards[uid];
    if (!card) return;
    const def = CARDS[card.id];
    const worth = coinsOf(card);
    const [least, most] = priceBand(card);
    let price = Math.min(most, Math.max(least, worth));
    const priceN = h('strong', { class: 'mk-price' });
    const getN = h('span', { class: 'mk-get' });
    const slider = h('input', { type: 'range', min: least, max: most, step: 1, value: price, class: 'mk-range', 'aria-label': 'Price' });
    const show = () => { priceN.replaceChildren(icon('coin', 'Coins'), ` ${num(price)}`); getN.textContent = `The Market keeps ${num(feeOf(price))}: you get ${num(price - feeOf(price))}`; slider.value = price; };
    slider.addEventListener('input', () => { price = Number(slider.value); show(); });
    const set = (n) => { price = Math.min(most, Math.max(least, Math.round(n))); show(); };
    const quick = [[T.trade.band[0], 'Least'], [1, 'Worth'], [2, 'x2'], [T.trade.band[1], 'Most']].map(([k, label]) => button(label, () => set(worth * k), { cls: 'mk-quick' }));
    const nudge = (d) => button(d > 0 ? '+' : '-', () => set(price + d * Math.max(1, Math.round(worth / 20))), { cls: 'mk-quick' });
    let close = null;
    const go = async () => {
        const r = await ui.ask({ type: 'tradeList', uid, price });
        if (!r) return;
        close();
        ui.toast(`${def.name} is up for ${num(price)} coins.`);
        fresh(ui);
    };
    show();
    close = ui.modal(h('div', { class: 'detail mk-sheet' },
        h('div', { class: 'detail-card' }, cardEl(card, { size: 'full' })),
        h('div', { class: 'detail-text' },
            h('h2', { class: 'head' }, `Sell ${def.name}`),
            h('p', { class: 'worth' }, 'Worth ', coins(worth), h('span', { class: 'soft' }, ` · from ${num(least)} to ${num(most)}`)),
            h('p', { class: 'mk-price-line' }, priceN),
            slider,
            h('div', { class: 'row mk-quicks' }, nudge(-1), ...quick, nudge(1)),
            h('p', { class: 'soft' }, getN),
            h('p', { class: 'soft' }, `Up for ${T.trade.days} days. While it is up it is not in your cards.`),
            h('div', { class: 'row' }, button('Cancel', () => close()), button('Put it up', go, { cls: 'btn--go' })))),
    { cls: 'sheet--wide' });
}

/** What the stall says in the Plaza. */
export const marketInfo = (save) => ({ status: save.trade.open.length ? `${save.trade.open.length} of your cards up` : 'Buy and sell cards' });
