// The Market in the Plaza (js/game/trade.js): the stall's window. One grid of everything, the sheet a card
// opens by its kind:
//   numbered cards (creatures, gear, treasures): the Auction House. Each up on its own, for a price to buy it
//     now, or in an auction (bids; the highest when its time is up wins). Alike ones are stacked.
//   materials and fish: the Bazaar. One tile per card, its order book in the sheet: buy now from the cheapest
//     sell offers, sell now to the best buy orders, or place an order that waits.
// Buy: what is up (and every Bazaar card with orders); Sell: the player's cards that can go; Yours: their cards
// up, their bids, their Bazaar orders. What is up comes from the server (tradeLook); every move waits for its
// answer (ui.ask). Only players signed in with a confirmed email can trade.
//
// The search bar (js/game/marketsearch.js) reads what is typed ("fox rare <500"), shows each word it
// understood as a pill, and has a panel of chips and an order. Typing redraws only the cards, so the box keeps
// its focus. A Bazaar card with no orders yet is found by its name.
import { T, RARITY } from '../../data/tuning.js';
import { CARDS } from '../../data/cards.js';
import { uidOf, levelOf } from '../../game/cards.js';
import { kgText } from '../../game/fishing.js';
import { feeOf, valueOf, isBazaar, nextBid } from '../../game/trade.js';
import { readSearch, marketMatch, marketKind, MARKET_KINDS, MARKET_RARITIES, MARKET_ELEMENTS, MARKET_SORTS, stackKey } from '../../game/marketsearch.js';
import { teamUids } from '../../game/ops.js';
import { awayUids } from '../../game/expeditions.js';
import { cardEl } from '../card.js';
import { rulesText } from './cards.js';
import { h, button, icon, num, duration } from '../dom.js';

const TABS = { buy: 'Buy', sell: 'Sell', mine: 'Yours' };
const PAGE = 24;
const ASK_MS = 20000;
let look = { at: 0, data: null, asking: false, failed: false };
let redraw = null;                     // (the open window's: draws its cards again, keeping the search box as it is)
let sheetRedraw = null;                // (and the open sheet, with what is up now)
const blank = () => ({ q: '', sort: 'type', open: false, kinds: new Set(), rarities: new Set(), elements: new Set(), muts: new Set(), lo: null, hi: null, afford: false, shown: PAGE });
const views = { buy: blank(), sell: blank() };

async function ask(ui) {
    if (look.asking) return;
    look.asking = true;
    try {
        const [r] = await ui.store.request([{ type: 'tradeLook' }]);
        look = { at: Date.now(), data: r?.result || look.data, asking: false, failed: !r?.result };
    } catch {
        look = { ...look, asking: false, failed: true, at: Date.now() };
    }
    if (ui.route[0] === 'market') redraw?.();
    sheetRedraw?.();
}
const fresh = (ui) => { look.at = 0; ask(ui); };
const canTrade = (ui) => !!ui.cloud.user()?.verified;
/** Fills an element with what is given, leaving out what is not there (null). */
const put = (el, ...kids) => el.replaceChildren(...kids.filter((k) => k !== null && k !== undefined && k !== false));
/** Moves to the server, each its own, all at once: how many went, and the first reason one did not. */
async function askAll(ui, ops) {
    let rs = [];
    try { rs = await ui.store.request(ops); } catch (e) { ui.toast(e?.updating ? e.message : `That needs the server: ${e.message}`); return { done: 0, results: [] }; }
    const why = rs.find((r) => r?.error)?.error;
    const done = rs.filter((r) => r?.result).length;
    if (why) ui.toast(done ? `${done} went. ${why}` : why);
    return { done, results: rs.map((r) => r?.result).filter(Boolean) };
}

const coins = (n, cls = '') => h('span', { class: `mk-coins ${cls}`.trim() }, icon('coin', 'Coins'), ` ${num(n)}`);
const value = (n) => h('span', { class: 'mk-value' }, h('span', { class: 'mk-value-k' }, 'Value'), coins(n, 'mk-coins--small'));
const left = (ends) => (ends > Date.now() ? duration(ends - Date.now()) : 'its time is up');
/** A paper price tag under a card. */
const tag = (mine, ...kids) => h('div', { class: `mk-tag ${mine ? 'mk-tag--mine' : ''}`.trim() }, ...kids);
const stat = (k, ...v) => h('div', { class: 'mk-stat' }, h('span', { class: 'mk-stat-k' }, k), ...v);
const none = (t = 'no sales') => h('span', { class: 'mk-stat-none' }, t);
const avgStats = (sold) => [stat('24h average', sold?.n1 ? coins(sold.d1) : none(), sold?.n1 ? h('span', { class: 'mk-stat-sub' }, `${num(sold.n1)} sold`) : null),
    stat('7d average', sold?.n7 ? coins(sold.d7) : none(), sold?.n7 ? h('span', { class: 'mk-stat-sub' }, `${num(sold.n7)} sold`) : null)];
/** A card as the Bazaar shows it: any one of them (they are alike). */
const sample = (id) => ({ id, n: 0, q: {}, xp: 0, at: 0 });
const kindLine = (def) => h('p', { class: 'mk-kind' }, [RARITY[def.rarity]?.name, MARKET_KINDS[marketKind(def.id)], def.element && def.element !== 'any' ? def.element[0].toUpperCase() + def.element.slice(1) : null].filter(Boolean).join(' · '));
/** The price an auction stands at: its top bid, or where it starts. */
const standsAt = (l) => (l.auction && l.bid ? l.bid : l.price);

/** The player's cards of a Bazaar card that can be sold (not in a team, not away), lightest fish first. */
function sellable(save, item) {
    const teams = new Set(teamUids(save));
    const away = new Set(awayUids(save));
    return Object.values(save.cards).filter((c) => c.id === item && !teams.has(uidOf(c)) && !away.has(uidOf(c)))
        .sort((a, b) => (a.g || 0) - (b.g || 0) || a.n - b.n).map(uidOf);
}

/** The entries a tab shows, each { key, card, amount (a price on Buy, the value on Sell), value, at, ends, mine,
 *  count, all }. Buy: the Auction House's cards, alike ones (the same card and variation) in one stack shown by
 *  its cheapest the player can buy; and a tile for every Bazaar card with orders (with `bazaar`, its best prices
 *  `ask` and `bid`), and for any other the search names. Sell: the player's cards, a Bazaar card's in one stack. */
function entriesOf(ui, tab, f) {
    const s = ui.store.save;
    if (tab === 'sell') {
        const teams = new Set(teamUids(s));
        const away = new Set(awayUids(s));
        const out = [];
        const stack = new Map();
        for (const c of Object.values(s.cards).filter((x) => CARDS[x.id] && !teams.has(uidOf(x)) && !away.has(uidOf(x))).sort((a, b) => valueOf(a) - valueOf(b))) {
            const e = { card: c, amount: valueOf(c), value: valueOf(c), at: c.at || 0, ends: 0, mine: false, key: uidOf(c), all: [uidOf(c)], count: 1, bazaar: isBazaar(c.id) };
            if (e.bazaar && stack.has(c.id)) { const st = stack.get(c.id); st.all.push(uidOf(c)); st.count++; continue; }
            if (e.bazaar) stack.set(c.id, e);
            out.push(e);
        }
        return out;
    }
    const out = [];
    const stack = new Map();
    for (const l of (look.data?.list || []).filter((x) => CARDS[x.card.id]).sort((a, b) => standsAt(a) - standsAt(b))) {
        const key = `ah:${stackKey(l.card)}`;
        const e = { card: l.card, amount: standsAt(l), value: valueOf(l.card), at: l.id, ends: l.ends, mine: l.mine, item: l, key, all: [l], raw: [l] };
        if (stack.has(key)) { stack.get(key).raw.push(l); stack.get(key).all.push(l); continue; }
        stack.set(key, e);
        out.push(e);
    }
    for (const e of out) {
        const show = e.raw.find((x) => !x.mine) || e.raw[0];
        Object.assign(e, { card: show.card, amount: standsAt(show), ends: show.ends, item: show, mine: e.raw.every((x) => x.mine), count: e.raw.length });
    }
    const book = look.data?.book || {};
    const named = f.words.length ? Object.values(CARDS).filter((d) => isBazaar(d.id) && f.words.every((w) => d.name.toLowerCase().includes(w))).map((d) => d.id) : [];
    for (const item of new Set([...Object.keys(book), ...named])) {
        if (!CARDS[item]) continue;
        const b = book[item] || { sell: [], buy: [], sellN: 0, buyN: 0 };
        const card = sample(item);
        const ask = b.sell[0]?.[0] ?? null, bid = b.buy[0]?.[0] ?? null;
        out.push({ bazaar: true, key: `bz:${item}`, item, card, ask, bid, sellN: b.sellN, buyN: b.buyN, amount: ask ?? bid ?? valueOf(card), value: valueOf(card), at: 0, ends: Number.MAX_SAFE_INTEGER, mine: false, count: b.sellN, all: [] });
    }
    return out;
}

/** The search bar: the box, its pills, the order, and the panel of chips (when open). */
function searchBar(ui, tab, v, apply) {
    const box = h('input', { type: 'search', class: 'mk-search', value: v.q, placeholder: 'Search', 'aria-label': 'Search the Market', autocomplete: 'off', spellcheck: 'false' });
    const pills = h('div', { class: 'mk-pills' });
    const drawPills = () => pills.replaceChildren(...readSearch(v.q).pills.map((p) => h('button', { type: 'button', class: 'mk-pill', title: 'Take it out', onClick: () => {
        v.q = v.q.split(/\s+/).filter((w) => w.toLowerCase() !== p.raw).join(' ');
        box.value = v.q; drawPills(); apply();
    } }, p.label, h('span', { class: 'mk-pill-x', 'aria-hidden': 'true' }, 'x'))));
    box.addEventListener('input', () => { v.q = box.value; v.shown = PAGE; drawPills(); apply(); });
    const sorts = Object.entries(MARKET_SORTS).filter(([, o]) => tab === 'buy' || !o.buy);
    const order = h('select', { class: 'mk-sort', 'aria-label': 'Order' }, sorts.map(([id, o]) => h('option', { value: id, selected: v.sort === id }, o.name)));
    order.addEventListener('change', () => { v.sort = order.value; apply(); });
    const count = () => v.kinds.size + v.rarities.size + v.elements.size + v.muts.size + (v.lo !== null) + (v.hi !== null) + (v.afford ? 1 : 0);
    const toggle = h('button', { type: 'button', class: `mk-filters-b ${v.open ? 'is-on' : ''}` });
    const panel = h('div', { class: 'mk-panel' });
    const drawToggle = () => { put(toggle, 'Filters', count() ? h('span', { class: 'mk-filters-n' }, String(count())) : null); toggle.classList.toggle('is-on', v.open); panel.hidden = !v.open; };
    toggle.addEventListener('click', () => { v.open = !v.open; drawToggle(); });
    const chips = (label, set, entries) => h('div', { class: 'mk-row' }, h('span', { class: 'mk-row-k' }, label),
        h('div', { class: 'mk-chips' }, entries.map(([id, name]) => {
            const b = h('button', { type: 'button', class: `mk-chip ${set.has(id) ? 'is-on' : ''}`, onClick: () => { if (set.has(id)) set.delete(id); else set.add(id); b.classList.toggle('is-on', set.has(id)); v.shown = PAGE; drawToggle(); apply(); } }, name);
            return b;
        })));
    const amountBox = (key, place) => {
        const el = h('input', { type: 'number', min: 0, step: 1, inputmode: 'numeric', class: 'mk-num', placeholder: place, value: v[key] ?? '' });
        el.addEventListener('input', () => { v[key] = el.value === '' ? null : Math.max(0, Math.floor(Number(el.value) || 0)); drawToggle(); apply(); });
        return el;
    };
    const afford = h('button', { type: 'button', class: `mk-chip ${v.afford ? 'is-on' : ''}`, onClick: () => { v.afford = !v.afford; afford.classList.toggle('is-on', v.afford); drawToggle(); apply(); } }, 'What I can pay for');
    panel.append(
        chips('Type', v.kinds, Object.entries(MARKET_KINDS)),
        chips('Rarity', v.rarities, MARKET_RARITIES.filter((r) => r !== 'junk' && r !== 'treasure').map((r) => [r, RARITY[r].name])),
        chips('Element', v.elements, MARKET_ELEMENTS.map((e) => [e, e[0].toUpperCase() + e.slice(1)])),
        chips('Variation', v.muts, [['plain', 'Plain'], ...Object.entries(T.mutations).map(([id, m]) => [id, m.name])]),
        h('div', { class: 'mk-row' }, h('span', { class: 'mk-row-k' }, tab === 'buy' ? 'Price' : 'Value'),
            h('div', { class: 'mk-chips' }, amountBox('lo', 'from'), h('span', { class: 'mk-dash' }, '-'), amountBox('hi', 'to'), tab === 'buy' ? afford : null)),
        h('div', { class: 'mk-row mk-row--end' }, button('Clear all', () => { Object.assign(v, blank(), { open: true }); ui.refresh(); }, { cls: 'mk-clear' })));
    drawPills();
    drawToggle();
    return h('div', { class: 'mk-bar' }, h('div', { class: 'mk-bar-top' }, box, order, toggle), pills, panel);
}

export function marketScreen(ui) {
    const tab = TABS[ui.route[1]] ? ui.route[1] : 'buy';
    const ok = canTrade(ui);
    if (!look.asking && Date.now() - look.at > ASK_MS) setTimeout(() => ask(ui), 0);
    const segs = h('div', { class: 'seg' });
    const drawSegs = () => {
        const s = ui.store.save;
        const mine = s.trade.open.length + (look.data?.orders?.length || 0) + (look.data?.list || []).filter((l) => l.lead).length;
        segs.replaceChildren(...Object.keys(TABS).map((id) => h('button', { type: 'button', class: `seg-b ${tab === id ? 'is-on' : ''}`, onClick: () => ui.go(`market/${id}`) },
            TABS[id], id === 'mine' ? h('span', { class: 'seg-n' }, String(mine)) : null)));
    };
    const results = h('div', { class: 'mk-results' });
    const note = ok ? null : h('p', { class: 'mk-note' }, 'Guests can look. To buy or sell, add an email in Settings.');

    const apply = () => {
        drawSegs();
        const s = ui.store.save;
        if (tab === 'mine') { put(results, ...yours(ui)); return; }
        const v = views[tab];
        if (tab === 'buy' && !look.data) { put(results, h('p', { class: 'plain mk-wait' }, look.failed ? 'The Market cannot be reached now.' : 'Loading...')); return; }
        const f = readSearch(v.q);
        const panel = { kinds: v.kinds, rarities: v.rarities, elements: v.elements, muts: v.muts, lo: v.lo, hi: v.afford ? Math.min(v.hi ?? Infinity, s.coins) : v.hi };
        const all = entriesOf(ui, tab, f);
        const list = all.filter((e) => marketMatch(e, f, panel)).sort(MARKET_SORTS[v.sort]?.cmp || MARKET_SORTS.type.cmp);
        const full = !!T.trade.most && s.trade.open.length >= T.trade.most;
        const head = h('p', { class: 'mk-found' }, `${num(list.length)} of ${num(all.length)}`,
            tab === 'sell' && full ? h('span', { class: 'mk-full' }, ` · you have ${T.trade.most} cards up`) : null);
        const pile = (n, title) => (n > 1 ? h('span', { class: 'mk-stack', title }, `x${num(n)}`) : null);
        const card = (e) => {
            if (e.bazaar && tab === 'buy') {
                return h('div', { class: 'mk-item mk-item--bz' }, h('div', { class: 'mk-cardwrap' }, cardEl(e.card, { size: 'tile', onClick: () => openBazaar(ui, e.item) }), pile(e.sellN, `${e.sellN} up for sale`)),
                    tag(false, h('span', { class: 'mk-bz-k' }, 'Bazaar'),
                        h('span', { class: 'mk-bz' }, h('span', { class: 'mk-bz-l' }, 'Buy'), e.ask != null ? coins(e.ask) : none('none up')),
                        h('span', { class: 'mk-bz' }, h('span', { class: 'mk-bz-l' }, 'Sell'), e.bid != null ? coins(e.bid) : none('no orders')),
                        button('Trade', () => openBazaar(ui, e.item), { cls: 'btn--go mk-btn' })));
            }
            if (tab === 'buy') {
                const l = e.item;
                const many = e.count > 1;
                return h('div', { class: 'mk-item' }, h('div', { class: 'mk-cardwrap' }, cardEl(e.card, { size: 'tile', onClick: () => openListing(ui, l) }), pile(e.count, `${e.count} up`)),
                    tag(e.mine, l.auction ? h('span', { class: 'mk-bz-k' }, l.bid ? `Auction · ${num(l.bids)} bid${l.bids > 1 ? 's' : ''}` : 'Auction · starts at') : null,
                        coins(e.amount), h('span', { class: 'mk-by' }, e.mine ? (many ? `all ${e.count} yours` : 'yours') : many ? `the cheapest of ${e.count}` : l.lead ? 'your bid' : ''), value(e.value),
                        h('span', { class: 'mk-left' }, left(e.ends)),
                        e.mine ? null : l.auction ? button(l.lead ? 'Your bid' : 'Bid', () => bidSheet(ui, l), { cls: 'btn--go mk-btn', disabled: !ok || l.lead })
                            : button('Buy', () => buy(ui, l), { cls: 'btn--go mk-btn', disabled: !ok || s.coins < l.price })));
            }
            const open = () => (e.bazaar ? openBazaar(ui, e.card.id, 'sell') : sell(ui, e.all));
            return h('div', { class: 'mk-item' }, h('div', { class: 'mk-cardwrap' }, cardEl(e.card, { size: 'tile', onClick: full || !ok ? null : open }), pile(e.count, `${e.count} of them`)),
                tag(false, e.bazaar ? h('span', { class: 'mk-bz-k' }, 'Bazaar') : null, coins(e.value), button('Sell', open, { cls: 'mk-btn', disabled: (full && !e.bazaar) || !ok })));
        };
        put(results, head,
            !list.length ? h('p', { class: 'plain mk-wait' }, all.length ? 'Nothing matches. Try fewer words or filters.' : tab === 'buy' ? 'Nothing up for sale here yet.' : 'No cards to sell.')
                : h('div', { class: 'grid mk-grid' }, list.slice(0, v.shown).map(card)),
            list.length > v.shown ? button(`More (${num(list.length - v.shown)})`, () => { v.shown += PAGE; apply(); }, { cls: 'mk-more' }) : null);
    };
    redraw = apply;
    apply();
    return {
        el: h('section', { class: 'screen market' },
            h('div', { class: 'mk-awning', 'aria-hidden': 'true' }),
            segs, note,
            tab === 'mine' ? null : searchBar(ui, tab, views[tab], apply),
            results),
        onSync() { apply(); },
    };
}

/** Yours: the cards the player has up at the Auction House (alike ones stacked), the auctions they lead, and
 *  their Bazaar orders. */
function yours(ui) {
    const s = ui.store.save;
    const live = new Map((look.data?.list || []).filter((l) => l.mine).map((l) => [l.id, l]));
    const groups = new Map();
    for (const l of [...s.trade.open].sort((a, b) => a.price - b.price || a.id - b.id)) {
        const k = stackKey(l.card);
        if (!groups.has(k)) groups.set(k, []);
        groups.get(k).push(l);
    }
    const up = [...groups.entries()].map(([k, ls]) => {
        const l = ls[0];
        const many = ls.length > 1;
        const now = live.get(l.id);
        return h('div', { class: 'mk-item' },
            h('div', { class: 'mk-cardwrap' }, cardEl(l.card, { size: 'tile', onClick: many ? () => openMine(ui, k) : null }),
                many ? h('span', { class: 'mk-stack', title: `${ls.length} of yours up` }, `x${ls.length}`) : null),
            tag(true, l.auction ? h('span', { class: 'mk-bz-k' }, now?.bid ? `Auction · ${num(now.bids)} bid${now.bids > 1 ? 's' : ''}` : 'Auction · no bid yet') : null,
                coins(now?.bid || l.price), !many && feeOf(l.price) ? h('span', { class: 'mk-by' }, `you get ${num(l.price - feeOf(l.price))}`) : null,
                h('span', { class: 'mk-left' }, left(Math.min(...ls.map((x) => now?.ends || x.ends)))),
                many ? button(`See all ${ls.length}`, () => openMine(ui, k), { cls: 'mk-btn' })
                    : now?.bid ? h('span', { class: 'mk-by' }, 'bid on: it stays up') : button('Take back', () => takeBack(ui, l), { cls: 'mk-btn' })));
    });
    const bids = (look.data?.list || []).filter((l) => l.lead);
    const orders = look.data?.orders || [];
    const section = (title, ...kids) => h('div', { class: 'mk-section' }, h('h3', { class: 'mk-h' }, title), ...kids);
    return [
        section('Up at the Auction House', up.length ? h('div', { class: 'grid mk-grid' }, up) : h('p', { class: 'plain mk-wait' }, 'Nothing of yours is up. Put a card up in Sell.')),
        section('Your top bids', bids.length ? h('div', { class: 'grid mk-grid' }, bids.map((l) => h('div', { class: 'mk-item' },
            h('div', { class: 'mk-cardwrap' }, cardEl(l.card, { size: 'tile', onClick: () => openListing(ui, l) })),
            tag(true, h('span', { class: 'mk-bz-k' }, 'Your bid'), coins(l.bid), h('span', { class: 'mk-left' }, left(l.ends)))))) : h('p', { class: 'plain mk-wait' }, look.data ? 'No bids of yours lead now.' : 'Loading...')),
        section('Your Bazaar orders', orders.length ? orderTable(ui, orders) : h('p', { class: 'plain mk-wait' }, look.data ? 'No orders. Tap a material or fish on Buy to place one.' : 'Loading...')),
        h('p', { class: 'mk-note' }, `What sells, comes back or is won while you are away reaches you the next time you play, with one letter. A card is up for ${T.trade.days} days; an auction for its hours.`),
    ];
}

/** The player's Bazaar orders: what, a price each, how many filled, and taking it back. */
function orderTable(ui, orders) {
    return h('div', { class: 'mk-list' }, h('table', { class: 'mk-table' }, h('tbody', null, orders.map((o) => h('tr', { class: `mk-tr ${o.side === 'buy' ? 'is-buy' : 'is-sell'}`, onClick: () => openBazaar(ui, o.item) },
        h('td', { class: 'mk-td-side' }, o.side === 'buy' ? 'Buying' : 'Selling'),
        h('td', { class: 'mk-td-what' }, h('strong', null, CARDS[o.item]?.name || o.item)),
        h('td', { class: 'mk-td-price' }, coins(o.price), h('span', { class: 'mk-stat-sub' }, ' each')),
        h('td', { class: 'mk-td-left' }, `${num(o.qty - o.left)}/${num(o.qty)} filled`),
        h('td', { class: 'mk-td-buy' }, button('Cancel', async (ev) => {
            ev.stopPropagation();
            const r = await ui.ask({ type: 'bazaarCancel', id: o.id });
            if (r) ui.toast(o.side === 'buy' ? `Order cancelled: ${num(r.coins)} coins back.` : `Offer cancelled: ${num(r.cards)} back in your cards.`);
            fresh(ui);
        }, { cls: 'mk-btn' })))))));
}

async function buy(ui, l) {
    const def = CARDS[l.card.id];
    if (!(await ui.confirm(`Buy ${def.name} #${l.card.n} for ${num(l.price)} coins?`, `Buy for ${num(l.price)}`))) return;
    const r = await ui.ask({ type: 'tradeBuy', id: l.id });
    if (r) ui.toast(`${def.name} is yours.`);
    fresh(ui);
}

/** A bid in an auction: the least next bid, and quick picks above it. */
function bidSheet(ui, l) {
    const def = CARDS[l.card.id];
    const least = nextBid(l.price, l.bid);
    let amount = least;
    const box = h('input', { type: 'number', min: least, step: 1, inputmode: 'numeric', class: 'mk-price-box', value: least, 'aria-label': 'Your bid' });
    box.addEventListener('input', () => { amount = Math.floor(Number(box.value) || 0); });
    const pick = (n) => button(num(n), () => { amount = n; box.value = n; }, { cls: 'mk-quick' });
    let close = null;
    close = ui.modal(h('div', { class: 'confirm mk-bid' },
        h('h2', { class: 'head' }, `Bid on ${def.name} #${l.card.n}`),
        h('p', { class: 'plain' }, l.bid ? ['Top bid now: ', coins(l.bid), ` (${num(l.bids)} bid${l.bids > 1 ? 's' : ''})`] : ['Starting bid: ', coins(l.price)]),
        h('p', { class: 'soft' }, `Ends in ${left(l.ends)}. Your coins are held while your bid leads; if someone bids more, they come back.`),
        h('label', { class: 'mk-price-line' }, icon('coin', 'Coins'), box),
        h('div', { class: 'row mk-quicks' }, pick(least), pick(Math.ceil(least * 1.25)), pick(Math.ceil(least * 1.5)), pick(least * 2)),
        h('div', { class: 'row' }, button('Cancel', () => close()), button('Bid', async () => {
            if (amount < least) { ui.toast(`The least bid is ${num(least)}.`); return; }
            const r = await ui.ask({ type: 'tradeBid', id: l.id, amount });
            if (!r) return;
            close();
            ui.toast(`You lead the auction for ${def.name} with ${num(amount)} coins.`);
            fresh(ui);
        }, { cls: 'btn--go' }))),
    { cls: 'sheet--small' });
}

/** A card (or a stack of alike ones) at the Auction House, pressed: the card large on the left; on the right
 *  what it is, its value, what alike ones sold for lately, and each one up, cheapest first (price or bid, what
 *  sets it apart, time left), to buy or bid on; who sells it is not shown. */
function openListing(ui, first) {
    const body = h('div', { class: 'detail mk-detail' });
    const key = stackKey(first.card);
    let shown = first;
    const close = ui.modal(body, { cls: 'sheet--wide', onClose: () => { sheetRedraw = null; } });
    const draw = () => {
        const s = ui.store.save;
        const ok = canTrade(ui);
        const same = (look.data?.list || []).filter((l) => stackKey(l.card) === key).sort((a, b) => standsAt(a) - standsAt(b) || a.id - b.id);
        if (!same.length) { close(); return; }
        shown = same.find((l) => l.id === shown.id) || same[0];
        const def = CARDS[shown.card.id];
        const what = (l) => [`#${l.card.n}`, ['creature', 'equipment', 'blessing'].includes(def.kind) ? `Lv ${levelOf(l.card.xp)}` : null,
            l.auction ? (l.bid ? `auction · ${num(l.bids)} bid${l.bids > 1 ? 's' : ''}` : 'auction · no bid') : null].filter(Boolean).join(' · ');
        const row = (l) => h('tr', { class: `mk-tr ${l.id === shown.id ? 'is-on' : ''} ${l.mine || l.lead ? 'is-mine' : ''}`.trim(), onClick: () => { shown = l; draw(); } },
            h('td', { class: 'mk-td-price' }, coins(standsAt(l))),
            h('td', { class: 'mk-td-what' }, l.mine ? h('strong', null, 'yours ') : l.lead ? h('strong', null, 'your bid ') : null, what(l)),
            h('td', { class: 'mk-td-left' }, left(l.ends)),
            h('td', { class: 'mk-td-buy' }, l.mine || l.lead ? null : l.auction ? button('Bid', (ev) => { ev.stopPropagation(); bidSheet(ui, l); }, { cls: 'btn--go mk-btn', disabled: !ok })
                : button('Buy', (ev) => { ev.stopPropagation(); buy(ui, l); }, { cls: 'btn--go mk-btn', disabled: !ok || s.coins < l.price })));
        put(body,
            h('div', { class: 'detail-card' }, cardEl(shown.card, { size: 'full' })),
            h('div', { class: 'detail-text' },
                h('h2', { class: 'head' }, `${shown.card.m ? `${T.mutations[shown.card.m]?.name} ` : ''}${def.name}`),
                kindLine(def),
                ...rulesText(def, shown.card),
                h('div', { class: 'mk-stats' },
                    stat('On sale', h('span', { class: 'mk-coins' }, num(same.length))),
                    stat('Value', coins(valueOf(shown.card))),
                    ...avgStats(look.data?.prices?.[def.id])),
                h('div', { class: 'mk-list' }, h('table', { class: 'mk-table' }, h('tbody', null, same.map(row)))),
                h('div', { class: 'row' }, button('Close', () => close()))));
    };
    sheetRedraw = draw;
    draw();
}

/** A stack of the player's own cards up, pressed: each one, cheapest first, with its price and time left, to
 *  take back one by one or all at once. */
function openMine(ui, key) {
    const body = h('div', { class: 'detail mk-detail' });
    const close = ui.modal(body, { cls: 'sheet--wide', onClose: () => { sheetRedraw = null; } });
    const draw = () => {
        const ls = ui.store.save.trade.open.filter((l) => stackKey(l.card) === key).sort((a, b) => a.price - b.price || a.id - b.id);
        if (!ls.length) { close(); return; }
        const def = CARDS[ls[0].card.id];
        const live = new Map((look.data?.list || []).filter((l) => l.mine).map((l) => [l.id, l]));
        const free = ls.filter((l) => !live.get(l.id)?.bid);
        put(body,
            h('div', { class: 'detail-card' }, cardEl(ls[0].card, { size: 'full' })),
            h('div', { class: 'detail-text' },
                h('h2', { class: 'head' }, `Your ${def.name}`),
                h('div', { class: 'mk-stats' },
                    stat('Yours up', h('span', { class: 'mk-coins' }, num(ls.length))),
                    stat('Value', coins(valueOf(ls[0].card))),
                    ...avgStats(look.data?.prices?.[def.id])),
                h('div', { class: 'mk-list' }, h('table', { class: 'mk-table' }, h('tbody', null, ls.map((l) => {
                    const now = live.get(l.id);
                    return h('tr', { class: 'mk-tr is-mine' },
                        h('td', { class: 'mk-td-price' }, coins(now?.bid || l.price)),
                        h('td', { class: 'mk-td-what' }, `#${l.card.n}`, l.auction ? (now?.bid ? ` · auction · ${num(now.bids)} bids` : ' · auction') : ''),
                        h('td', { class: 'mk-td-left' }, left(now?.ends || l.ends)),
                        h('td', { class: 'mk-td-buy' }, now?.bid ? null : button('Take back', async () => { await takeBack(ui, l); draw(); }, { cls: 'mk-btn' })));
                })))),
                h('div', { class: 'row' }, button('Close', () => close()),
                    free.length ? button(`Take ${free.length} back`, async () => {
                        const { done } = await askAll(ui, free.map((l) => ({ type: 'tradeCancel', id: l.id })));
                        if (done) ui.toast(`${done} ${def.name} back with your cards.`);
                        fresh(ui);
                        draw();
                    }) : null)));
    };
    sheetRedraw = draw;
    draw();
}

async function takeBack(ui, l) {
    const r = await ui.ask({ type: 'tradeCancel', id: l.id });
    if (r) ui.toast(`${CARDS[l.card.id].name} is back with your cards.`);
    fresh(ui);
}

/** The price sheet for a numbered card (or several alike: `uids`, how many to put up picked here): to buy now
 *  at a price, or an auction with a starting bid and its hours; its value shown as a guide, with quick picks,
 *  and the similar offers up now (a press on one takes its price). */
function sell(ui, uids) {
    const s = ui.store.save;
    uids = uids.filter((u) => s.cards[u]);
    if (!uids.length) return;
    const card = s.cards[uids[0]];
    const def = CARDS[card.id];
    const worth = valueOf(card);
    let price = Math.max(1, worth);
    let count = 1;
    let auction = false;
    let hours = T.trade.auction.hours[2];
    const priceBox = h('input', { type: 'number', min: 1, max: T.trade.top, step: 1, inputmode: 'numeric', class: 'mk-price-box', 'aria-label': 'Price in coins' });
    const getN = h('span', { class: 'mk-get' });
    const countN = h('strong', { class: 'mk-count' });
    const priceK = h('span', { class: 'mk-row-k' });
    const goB = button('Put it up', () => go(), { cls: 'btn--go' });
    const modes = h('div', { class: 'seg mk-modes' });
    const hoursRow = h('div', { class: 'row mk-quicks' });
    const show = (from) => {
        if (from !== priceBox) priceBox.value = price;
        countN.textContent = `${count}`;
        priceK.textContent = auction ? 'Starting bid' : count > 1 ? 'Price each' : 'Price';
        const each = price - feeOf(price);
        getN.textContent = auction ? `The highest bid when its ${hours} hour${hours > 1 ? 's are' : ' is'} up wins it; no bid, it comes back.`
            : count > 1 ? `You get ${num(each * count)} coins for all ${count} (${num(each)} each).` : `You get all ${num(price)} coins.`;
        goB.textContent = auction ? (count > 1 ? `Start ${count} auctions` : 'Start the auction') : count > 1 ? `Put ${count} up` : 'Put it up';
        modes.replaceChildren(...[[false, 'Buy now'], [true, 'Auction']].map(([a, label]) => h('button', { type: 'button', class: `seg-b ${auction === a ? 'is-on' : ''}`, onClick: () => { auction = a; show(); } }, label)));
        hoursRow.hidden = !auction;
        hoursRow.replaceChildren(h('span', { class: 'mk-row-k' }, 'Lasts'), ...T.trade.auction.hours.map((x) => button(`${x}h`, () => { hours = x; show(); }, { cls: `mk-quick ${hours === x ? 'is-on' : ''}` })));
    };
    const set = (n, from) => { price = Math.min(T.trade.top, Math.max(1, Math.round(n) || 1)); show(from); };
    const setCount = (n) => { count = Math.min(uids.length, Math.max(1, n)); show(); };
    priceBox.addEventListener('input', () => { if (priceBox.value !== '') set(Number(priceBox.value), priceBox); });
    priceBox.addEventListener('blur', () => show());
    const quick = [[0.5, 'Half'], [1, 'Value'], [2, 'x2'], [5, 'x5']].map(([k, label]) => button(label, () => set(worth * k), { cls: 'mk-quick' }));
    const nudge = (d) => button(d > 0 ? '+' : '-', () => set(price + d * Math.max(1, Math.round(worth / 20))), { cls: 'mk-quick' });
    // what alike cards are up for now (the same card and variation), cheapest first: a press on one takes its price
    const offers = h('div', { class: 'mk-offers' });
    const drawOffers = () => {
        if (!look.data) { put(offers, h('p', { class: 'mk-found' }, look.failed ? 'The Market cannot be reached now.' : 'Looking at the Market...')); return; }
        const key = stackKey(card);
        const same = look.data.list.filter((l) => stackKey(l.card) === key).sort((a, b) => standsAt(a) - standsAt(b) || a.id - b.id);
        const sold = look.data.prices?.[card.id];
        put(offers,
            h('p', { class: 'mk-found' }, same.length ? `Similar offers: ${num(same.length)}` : 'Similar offers: none up now',
                sold?.n7 ? h('span', { class: 'mk-avg' }, ' · 24h avg ', sold.n1 ? num(sold.d1) : '-', ' · 7d avg ', num(sold.d7)) : null),
            same.length ? h('div', { class: 'mk-list mk-list--short' }, h('table', { class: 'mk-table' }, h('tbody', null, same.map((l) => h('tr', { class: `mk-tr ${l.mine ? 'is-mine' : ''}`.trim(), title: 'Use this price', onClick: () => set(standsAt(l)) },
                h('td', { class: 'mk-td-price' }, coins(standsAt(l))),
                h('td', { class: 'mk-td-what' }, l.mine ? h('strong', null, 'yours ') : null, `#${l.card.n}${['creature', 'equipment', 'blessing'].includes(def.kind) ? ` · Lv ${levelOf(l.card.xp)}` : ''}${l.auction ? ' · auction' : ''}`),
                h('td', { class: 'mk-td-left' }, left(l.ends))))))) : null);
    };
    if (!look.data || Date.now() - look.at > ASK_MS) ask(ui);
    drawOffers();
    sheetRedraw = drawOffers;
    let close = null;
    const go = async () => {
        goB.disabled = true;
        const { done } = await askAll(ui, uids.slice(0, count).map((uid) => ({ type: 'tradeList', uid, price, ...(auction ? { auction: true, hours } : {}) })));
        goB.disabled = false;
        if (!done) return;
        close();
        ui.toast(auction ? `${done > 1 ? `${done} auctions` : 'The auction'} for ${def.name} started at ${num(price)} coins.`
            : done > 1 ? `${done} ${def.name} are up for ${num(price)} coins each.` : `${def.name} is up for ${num(price)} coins.`);
        fresh(ui);
    };
    show();
    close = ui.modal(h('div', { class: 'detail mk-sheet' },
        h('div', { class: 'detail-card' }, cardEl(card, { size: 'full' })),
        h('div', { class: 'detail-text' },
            h('h2', { class: 'head' }, `Sell ${def.name}`),
            value(worth),
            offers,
            modes,
            uids.length > 1 ? h('div', { class: 'row mk-quicks mk-howmany' }, h('span', { class: 'mk-row-k' }, 'How many'),
                button('-', () => setCount(count - 1), { cls: 'mk-quick' }), countN, button('+', () => setCount(count + 1), { cls: 'mk-quick' }),
                button(`All ${uids.length}`, () => setCount(uids.length), { cls: 'mk-quick' })) : null,
            priceK,
            h('label', { class: 'mk-price-line' }, icon('coin', 'Coins'), priceBox),
            h('div', { class: 'row mk-quicks' }, nudge(-1), ...quick, nudge(1)),
            hoursRow,
            h('p', { class: 'soft' }, getN),
            h('div', { class: 'row' }, button('Cancel', () => close()), goB))),
    { cls: 'sheet--wide', onClose: () => { if (sheetRedraw === drawOffers) sheetRedraw = null; } });
}

/** A Bazaar card's sheet: the card on the left; on the right its book (the sell offers, cheapest first, and the
 *  buy orders, dearest first), what it sold for lately, and four ways to trade: buy now, sell now, a buy order
 *  or a sell offer that waits. The player's own orders on it are below, to cancel. `start`: 'sell' opens on
 *  selling (from the Sell tab). */
function openBazaar(ui, item, start = 'buy') {
    const def = CARDS[item];
    if (!def) return;
    const body = h('div', { class: 'detail mk-detail mk-bazaar' });
    let mode = start === 'sell' ? 'sellnow' : 'buynow';
    let qty = 1;
    const prices = {};                                 // (a price each typed, kept per way while the sheet is open)
    const close = ui.modal(body, { cls: 'sheet--wide', onClose: () => { sheetRedraw = null; } });
    if (!look.data || Date.now() - look.at > ASK_MS) ask(ui);
    // how much `n` comes to over the book's prices on one side: what it costs (or brings), how many there are, the last price
    const walk = (levels, n) => {
        let total = 0, got = 0, last = null;
        for (const [p, q] of levels) {
            const k = Math.min(q, n - got);
            if (k <= 0) break;
            total += k * p; got += k; last = p;
        }
        return { total, got, last };
    };
    const draw = () => {
        const s = ui.store.save;
        const ok = canTrade(ui);
        const b = look.data?.book?.[item] || { sell: [], buy: [], sellN: 0, buyN: 0 };
        const have = sellable(s, item);
        const mine = (look.data?.orders || []).filter((o) => o.item === item);
        const ask0 = b.sell[0]?.[0] ?? null, bid0 = b.buy[0]?.[0] ?? null;
        const worth = valueOf(sample(item));
        const dflt = { buyorder: bid0 != null ? bid0 + 1 : Math.max(1, worth), selloffer: ask0 != null ? Math.max(1, ask0 - 1) : Math.max(1, worth) };
        const most = { buynow: b.sellN, sellnow: Math.min(have.length, b.buyN), buyorder: T.trade.bazaar.most, selloffer: have.length }[mode];
        qty = Math.max(1, Math.min(qty, Math.max(1, most)));
        const priceOf = () => prices[mode] ?? dflt[mode];
        const summary = h('p', { class: 'mk-sum' });
        const goB = button('', () => go(), { cls: 'btn--go' });
        const qtyBox = h('input', { type: 'number', min: 1, max: Math.max(1, most), step: 1, inputmode: 'numeric', class: 'mk-num mk-qty', value: qty, 'aria-label': 'How many' });
        const priceBox = h('input', { type: 'number', min: 1, max: T.trade.top, step: 1, inputmode: 'numeric', class: 'mk-price-box', value: priceOf(), 'aria-label': 'Price each' });
        const sum = () => {
            const p = priceOf();
            let text = '', label = '', can = ok && most > 0;
            if (mode === 'buynow') {
                const w = walk(b.sell, qty);
                can = can && w.got > 0 && w.total <= s.coins;
                text = !b.sellN ? 'Nothing is up for sale: place a buy order.' : `${w.got < qty ? `Only ${num(w.got)} at the prices shown. ` : ''}Costs ${num(w.total)} coins (${num(Math.round(w.total / Math.max(1, w.got)))} each).${w.total > s.coins ? ' You have not enough coins.' : ''}`;
                label = `Buy ${num(w.got || qty)}`;
            } else if (mode === 'sellnow') {
                const w = walk(b.buy, qty);
                can = can && w.got > 0;
                text = !have.length ? 'You have none of these to sell.' : !b.buyN ? 'Nobody is buying now: put up a sell offer.' : `${w.got < qty ? `Only ${num(w.got)} wanted at the prices shown. ` : ''}You get ${num(w.total)} coins (${num(Math.round(w.total / Math.max(1, w.got)))} each).`;
                label = `Sell ${num(w.got || qty)}`;
            } else if (mode === 'buyorder') {
                can = can && p * qty <= s.coins;
                text = `Holds ${num(p * qty)} coins until it is filled or you cancel it.${ask0 != null && p >= ask0 ? ' It meets sell offers at once, at their price.' : ''}${p * qty > s.coins ? ' You have not enough coins.' : ''}`;
                label = 'Place buy order';
            } else {
                text = !have.length ? 'You have none of these to sell.' : `You get ${num(p * qty)} coins once all ${num(qty)} sell.${bid0 != null && p <= bid0 ? ' It meets buy orders at once, at their price.' : ''}`;
                label = 'Place sell offer';
            }
            summary.textContent = text;
            goB.textContent = label;
            goB.disabled = !can;
        };
        qtyBox.addEventListener('input', () => { if (qtyBox.value !== '') { qty = Math.max(1, Math.min(Math.floor(Number(qtyBox.value) || 1), Math.max(1, most))); sum(); } });
        qtyBox.addEventListener('blur', () => { qtyBox.value = qty; });
        priceBox.addEventListener('input', () => { if (priceBox.value !== '') { prices[mode] = Math.max(1, Math.min(T.trade.top, Math.floor(Number(priceBox.value) || 1))); sum(); } });
        priceBox.addEventListener('blur', () => { priceBox.value = priceOf(); });
        const setQty = (n) => { qty = Math.max(1, Math.min(n, Math.max(1, most))); qtyBox.value = qty; sum(); };
        const setPrice = (n) => { prices[mode] = Math.max(1, Math.min(T.trade.top, Math.round(n))); priceBox.value = priceOf(); sum(); };
        const go = async () => {
            goB.disabled = true;
            const p = priceOf();
            let r = null;
            if (mode === 'buynow') {
                const w = walk(b.sell, qty);
                r = await ui.ask({ type: 'bazaarBuy', item, qty, most: w.last ?? 1 });
                if (r) ui.toast(`Bought ${num(r.bought)} ${def.name} for ${num(r.spent)} coins.`);
            } else if (mode === 'sellnow') {
                const w = walk(b.buy, qty);
                r = await ui.ask({ type: 'bazaarSell', item, uids: have.slice(0, qty), least: w.last ?? 1 });
                if (r) ui.toast(`Sold ${num(r.sold)} ${def.name} for ${num(r.coins)} coins.`);
            } else {
                const side = mode === 'buyorder' ? 'buy' : 'sell';
                r = await ui.ask({ type: 'bazaarOrder', item, side, price: p, ...(side === 'buy' ? { qty } : { uids: have.slice(0, qty) }) });
                if (r) ui.toast(r.filled ? `${num(r.filled)} ${side === 'buy' ? 'bought' : 'sold'} at once${r.left ? `, ${num(r.left)} waiting` : ''}.` : `Your ${side === 'buy' ? 'buy order' : 'sell offer'} for ${num(r.left)} is up.`);
            }
            if (r) { qty = 1; delete prices[mode]; }
            fresh(ui);
            draw();
        };
        const side = (title, rows, cls) => h('div', { class: `mk-book-side ${cls}` }, h('h3', { class: 'mk-h' }, title),
            rows.length ? h('table', { class: 'mk-table mk-book' }, h('tbody', null, rows.map(([p, q, k]) => h('tr', { class: 'mk-tr', title: 'Use this price', onClick: () => { if (mode === 'buyorder' || mode === 'selloffer') setPrice(p); } },
                h('td', { class: 'mk-td-price' }, coins(p)), h('td', { class: 'mk-td-what' }, `x${num(q)}`), h('td', { class: 'mk-td-left' }, `${num(k)} order${k > 1 ? 's' : ''}`)))))
                : h('p', { class: 'mk-stat-none' }, cls === 'is-sell' ? 'none up' : 'none'));
        const MODES = { buynow: 'Buy now', sellnow: 'Sell now', buyorder: 'Buy order', selloffer: 'Sell offer' };
        const ordering = mode === 'buyorder' || mode === 'selloffer';
        put(body,
            h('div', { class: 'detail-card' }, cardEl(sample(item), { size: 'full' })),
            h('div', { class: 'detail-text' },
                h('h2', { class: 'head' }, def.name),
                h('p', { class: 'mk-kind' }, `Bazaar · ${RARITY[def.rarity]?.name || ''} · ${MARKET_KINDS[marketKind(item)]}`),
                h('div', { class: 'mk-stats' },
                    stat('Buy price', ask0 != null ? coins(ask0) : none('none up')),
                    stat('Sell price', bid0 != null ? coins(bid0) : none('none')),
                    ...avgStats(look.data?.prices?.[item]),
                    stat('Value', coins(worth)),
                    stat('You have', h('span', { class: 'mk-coins' }, num(have.length)))),
                !look.data ? h('p', { class: 'mk-found' }, look.failed ? 'The Market cannot be reached now.' : 'Looking at the Market...')
                    : h('div', { class: 'mk-book-wrap' }, side(`Sell offers · ${num(b.sellN)}`, b.sell, 'is-sell'), side(`Buy orders · ${num(b.buyN)}`, b.buy, 'is-buy')),
                h('div', { class: 'seg mk-modes' }, Object.entries(MODES).map(([id, label]) => h('button', { type: 'button', class: `seg-b ${mode === id ? 'is-on' : ''}`, onClick: () => { mode = id; draw(); } }, label))),
                h('div', { class: 'mk-form' },
                    h('div', { class: 'row mk-quicks mk-howmany' }, h('span', { class: 'mk-row-k' }, 'How many'),
                        button('-', () => setQty(qty - 1), { cls: 'mk-quick' }), qtyBox, button('+', () => setQty(qty + 1), { cls: 'mk-quick' }),
                        mode !== 'buyorder' && most > 1 ? button(`All ${num(most)}`, () => setQty(most), { cls: 'mk-quick' }) : null),
                    ordering ? h('div', { class: 'row mk-quicks' }, h('span', { class: 'mk-row-k' }, 'Price each'), icon('coin', 'Coins'), priceBox) : null,
                    ordering ? h('div', { class: 'row mk-quicks' },
                        mode === 'buyorder' && bid0 != null ? button(`Top order +1`, () => setPrice(bid0 + 1), { cls: 'mk-quick' }) : null,
                        mode === 'selloffer' && ask0 != null ? button(`Cheapest -1`, () => setPrice(Math.max(1, ask0 - 1)), { cls: 'mk-quick' }) : null,
                        button('Value', () => setPrice(worth), { cls: 'mk-quick' })) : null,
                    summary,
                    h('div', { class: 'row' }, goB)),
                mine.length ? h('div', { class: 'mk-section' }, h('h3', { class: 'mk-h' }, 'Your orders on it'), orderTable(ui, mine)) : null,
                h('div', { class: 'row' }, button('Close', () => close()))));
        sum();
    };
    sheetRedraw = draw;
    draw();
}

/** What the stall says in the Plaza. */
export const marketInfo = (save) => ({ status: save.trade.open.length ? `${save.trade.open.length} of your cards up` : 'Buy and sell cards' });
