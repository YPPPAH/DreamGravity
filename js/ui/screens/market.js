// The Market in the Plaza (js/game/trade.js): the stall's window. One grid of everything, the sheet a card
// opens by its kind:
//   numbered cards (creatures, gear, treasures): the Auction House. Each up on its own, for a price to buy it
//     now, or in an auction (bids; the highest when its time is up wins). Each on its own: the quality of
//     each of its stats (0 to 100) sets it apart, shown on its tile, sorted and filtered by.
//   materials and fish: the Bazaar. One tile per card, its order book in the sheet: buy now from the cheapest
//     sell offers, sell now to the best buy orders, or place an order that waits.
// Buy: what is up (and every Bazaar card with orders); Sell: the player's cards that can go; Yours: their cards
// up, their bids, their Bazaar orders. What is up comes from the server (tradeLook); every move waits for its
// answer (ui.ask). Only players signed in with a confirmed email can trade.
//
// The search bar (js/game/marketsearch.js) reads what is typed ("fox rare <500"), shows each word it
// understood as a pill, and has a panel of chips and an order. Typing redraws only the cards, so the box keeps
// its focus. A Bazaar card with no orders yet is found by its name. On Buy, "Hide yours" leaves out what the
// player has up themselves (kept on this device).
import { T, RARITY } from '../../data/tuning.js';
import { CARDS } from '../../data/cards.js';
import { uidOf, heldOf } from '../../game/cards.js';
import { kgText } from '../../game/fishing.js';
import { feeOf, feeIsLeast, afterFee, valueOf, isBazaar, nextBid, endless } from '../../game/trade.js';
import { readSearch, marketMatch, nameWords, plainWords, marketKind, MARKET_KINDS, MARKET_RARITIES, MARKET_ELEMENTS, MARKET_SORTS, QUALITY_NAMES, qualityOn, bookWithout } from '../../game/marketsearch.js';
import { teamUids } from '../../game/ops.js';
import { awayUids } from '../../game/expeditions.js';
import { cardEl } from '../card.js';
import { isGiantRelic, resting, tradeableAt } from '../../game/giantrelics.js';
import { relicRestNote, relicRestText, restUntil, dayOf } from '../swaps.js';
import { rulesText, statChips, qualityBars } from './cards.js';
import { h, button, icon, num, duration, fill, setText } from '../dom.js';
import { tr, t, said } from '../../lang/index.js';
import { now } from '../platform.js';

const TABS = { buy: 'Buy', sell: 'Sell', mine: 'Yours' };
const PAGE = 24;
const ASK_MS = 20000;
let look = { at: 0, data: null, asking: false, failed: false };
let redraw = null;                     // (the open window's: draws its cards again, keeping the search box as it is)
let sheetRedraw = null;                // (and the open sheet, with what is up now)
const blank = () => ({ q: '', sort: 'type', open: false, kinds: new Set(), rarities: new Set(), elements: new Set(), muts: new Set(), lo: null, hi: null, qmin: {}, afford: false, shown: PAGE });
const views = { buy: blank(), sell: blank(), mine: blank() };
const HIDE_KEY = 'dreamgravity.marketHide';
let hideMine = (() => { try { return localStorage.getItem(HIDE_KEY) === 'on'; } catch { return false; } })();
const setHideMine = (on) => { hideMine = on; try { localStorage.setItem(HIDE_KEY, on ? 'on' : 'off'); } catch { /* (private mode: for this visit only) */ } };
const NO_BOOK = { sell: [], buy: [], sellN: 0, buyN: 0 };
/** The player's own orders on a Bazaar card. */
const ordersOn = (item) => (look.data?.orders || []).filter((o) => o.item === item);

async function ask(ui) {
    if (look.asking) return;
    look.asking = true;
    try {
        const [r] = await ui.store.look([{ type: 'tradeLook' }]);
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
// (the most moves sent in one request: the server takes 400 at most with those waiting to go, server/play.js MAX_MOVES)
const AT_ONCE = 100;
/** Moves to the server, each its own, AT_ONCE to a request: how many went, and the first reason one did not. */
async function askAll(ui, ops) {
    const rs = [];
    for (let i = 0; i < ops.length; i += AT_ONCE) {
        try { rs.push(...await ui.store.request(ops.slice(i, i + AT_ONCE))); } catch (e) {
            if (!rs.length) { ui.toast(e?.updating ? e.message : `That needs the server: ${e.message}`); return { done: 0, results: [] }; }
            rs.push({ error: e?.updating ? e.message : `That needs the server: ${e.message}` });
            break;
        }
    }
    const why = rs.find((r) => r?.error)?.error;
    const done = rs.filter((r) => r?.result).length;
    if (why) ui.toast(done ? `${done} went. ${why}` : why);
    return { done, results: rs.map((r) => r?.result).filter(Boolean) };
}

const coins = (n, cls = '') => h('span', { class: `mk-coins ${cls}`.trim() }, icon('coin', 'Coins'), ` ${num(n)}`);
const value = (n) => h('span', { class: 'mk-value' }, h('span', { class: 'mk-value-k' }, 'Value'), coins(n, 'mk-coins--small'));
const left = (ends, t = now()) => (endless(ends, t) ? '' : ends > t ? duration(ends - t) : 'its time is up');      // (a price to buy it now: up for good, no time shown)
/** A paper price tag under a card. */
const tag = (mine, ...kids) => h('div', { class: `mk-tag ${mine ? 'mk-tag--mine' : ''}`.trim() }, ...kids);
/** What the Market keeps of a sale, on a small tag by its "You get": "Market fee 1%" (T.trade.fee); or, where its least
 *  fee (1 coin) is more than that share (a piece under 100 coins at 1%), the coins it keeps in all. `sold`: [[price, how many]].
 *  Null when it keeps nothing (the owner, 2026-12-25: "on the you get on the market draw the % the market takes", then
 *  "instead of -1% in red draw 'market fee 1%'"). */
function feeTag(sold) {
    const taken = sold.reduce((a, [p, n]) => a + feeOf(p) * n, 0);
    if (!taken) return null;
    const least = sold.some(([p, n]) => n > 0 && feeIsLeast(p));
    return h('span', { class: 'odds-tag mk-fee', title: `The Market keeps ${num(taken)} coin${taken === 1 ? '' : 's'}${least ? ' (1 a piece at least)' : ''}` },
        least ? ['Market fee', icon('coin', 'Coins'), num(taken)] : `Market fee ${+(T.trade.fee * 100).toFixed(2)}%`);
}
/** A part of a card's sheet, marked: 'card' (what the card is) or 'market' (its prices and trading). */
const part = (kind, ...kids) => h('div', { class: `mk-part mk-part--${kind}` },
    h('div', { class: 'mk-part-h' }, kind === 'market' ? [icon('coin', ''), ' Market'] : 'Card'), ...kids);
const stat = (k, ...v) => h('div', { class: 'mk-stat' }, h('span', { class: 'mk-stat-k' }, k), ...v);
const none = (t = 'no sales') => h('span', { class: 'mk-stat-none' }, t);
const avgStats = (sold) => [stat('24h average', sold?.n1 ? coins(sold.d1) : none(), sold?.n1 ? h('span', { class: 'mk-stat-sub' }, `${num(sold.n1)} sold`) : null),
    stat('7d average', sold?.n7 ? coins(sold.d7) : none(), sold?.n7 ? h('span', { class: 'mk-stat-sub' }, `${num(sold.n7)} sold`) : null)];
/** A card as the Bazaar shows it: any one of them (they are alike). */
const sample = (id) => ({ id, n: 0, q: {}, xp: 0, at: 0 });
const kindLine = (def) => h('p', { class: 'mk-kind' }, said([RARITY[def.rarity]?.name, MARKET_KINDS[marketKind(def.id)], def.element && def.element !== 'any' ? def.element[0].toUpperCase() + def.element.slice(1) : null].filter(Boolean).map((x) => tr(x)).join(' · ')));
/** The price an auction stands at: its top bid, or where it starts. */
const standsAt = (l) => (l.auction && l.bid ? l.bid : l.price);

/** How many of a Bazaar card (a fish or material: a count) the player can sell, as a list of that many. */
const sellable = (save, item) => Array(heldOf(save, item)).fill(item);

/** The entries a tab shows, each { key, card, amount (a price on Buy, the value on Sell), value, at, ends, mine,
 *  count, all }. Buy: the Auction House's cards, alike ones (the same card and variation) in one stack shown by
 *  its cheapest the player can buy; and a tile for every Bazaar card with orders (with `bazaar`, its best prices
 *  `ask` and `bid`), and for any other the search names; without the player's own when they are hidden. Sell: the player's cards, a Bazaar card's in one stack. */
function entriesOf(ui, tab, f) {
    const s = ui.store.save;
    if (tab === 'sell') {
        const teams = new Set(teamUids(s));
        const away = new Set(awayUids(s));
        const out = [];
        const stack = new Map();
        // (fish and materials: one stack each, as many as are held)
        for (const [id, n] of Object.entries(s.stacks || {})) {
            if (!CARDS[id]) continue;
            const card = sample(id);
            out.push({ card, amount: valueOf(card), value: valueOf(card), at: 0, ends: 0, mine: false, key: id, all: [], count: n, bazaar: true });
        }
        for (const c of Object.values(s.cards).filter((x) => CARDS[x.id] && !teams.has(uidOf(x)) && !away.has(uidOf(x)) && !x.lock).sort((a, b) => valueOf(a) - valueOf(b))) {
            const e = { card: c, amount: valueOf(c), value: valueOf(c), at: c.at || 0, ends: 0, mine: false, key: uidOf(c), all: [uidOf(c)], count: 1, bazaar: isBazaar(c.id) };
            if (e.bazaar && stack.has(c.id)) { const st = stack.get(c.id); st.all.push(uidOf(c)); st.count++; continue; }
            if (e.bazaar) stack.set(c.id, e);
            out.push(e);
        }
        return out;
    }
    // (numbered cards are each their own: their stats set them apart)
    const out = (look.data?.list || []).filter((x) => CARDS[x.card.id] && !(hideMine && x.mine))
        .map((l) => ({ card: l.card, amount: standsAt(l), value: valueOf(l.card), at: l.id, ends: l.ends, mine: l.mine, item: l, key: `ah:${l.id}`, all: [l], count: 1 }));
    const book = look.data?.book || {};
    const named = f.words.length ? Object.values(CARDS).filter((d) => isBazaar(d.id) && f.words.every((w) => nameWords(d).includes(plainWords(w)))).map((d) => d.id) : [];
    for (const item of new Set([...Object.keys(book), ...named])) {
        if (!CARDS[item]) continue;
        const b = hideMine ? bookWithout(book[item] || NO_BOOK, ordersOn(item)) : book[item] || NO_BOOK;
        if (hideMine && !b.sellN && !b.buyN && !named.includes(item)) continue;          // (only the player's own were up)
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
    const sorts = Object.entries(MARKET_SORTS).filter(([, o]) => tab !== 'sell' || !o.buy);
    const order = h('select', { class: 'mk-sort', 'aria-label': 'Order' }, sorts.map(([id, o]) => h('option', { value: id, selected: v.sort === id }, o.name)));
    order.addEventListener('change', () => { v.sort = order.value; apply(); });
    const count = () => v.kinds.size + v.rarities.size + v.elements.size + v.muts.size + (v.lo !== null) + (v.hi !== null) + (v.afford ? 1 : 0) + Object.keys(v.qmin).length;
    const toggle = h('button', { type: 'button', class: `mk-filters-b ${v.open ? 'is-on' : ''}` });
    const panel = h('div', { class: 'mk-panel' });
    const drawToggle = () => { put(toggle, tr('Filters'), count() ? h('span', { class: 'mk-filters-n' }, String(count())) : null); toggle.classList.toggle('is-on', v.open); panel.hidden = !v.open; };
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
        h('div', { class: 'mk-row' }, h('span', { class: 'mk-row-k' }, tab === 'sell' ? 'Value' : 'Price'),
            h('div', { class: 'mk-chips' }, amountBox('lo', t('from', null, 'price')), h('span', { class: 'mk-dash' }, '-'), amountBox('hi', t('to', null, 'price')), tab === 'buy' ? afford : null)),
        h('div', { class: 'mk-row' }, h('span', { class: 'mk-row-k' }, 'Quality'),
            h('div', { class: 'mk-chips' }, ...Object.entries(QUALITY_NAMES).map(([k, name]) => {
                const el = h('input', { type: 'number', min: 0, max: 100, step: 1, inputmode: 'numeric', class: 'mk-num mk-num--q', placeholder: `${name} ≥`, value: v.qmin[k] ?? '', 'aria-label': `${name} at least` });
                el.addEventListener('input', () => { if (el.value === '') delete v.qmin[k]; else v.qmin[k] = Math.max(0, Math.min(100, Math.floor(Number(el.value) || 0))); v.shown = PAGE; drawToggle(); apply(); });
                return el;
            }))),
        h('div', { class: 'mk-row mk-row--end' }, button('Clear all', () => { Object.assign(v, blank(), { open: true }); ui.refresh(); }, { cls: 'mk-clear' })));
    drawPills();
    drawToggle();
    return h('div', { class: 'mk-bar' }, h('div', { class: 'mk-bar-top' }, box, order, toggle), pills, panel);
}

export function marketScreen(ui) {
    const tab = Object.hasOwn(TABS, ui.route[1] ?? '') ? ui.route[1] : 'buy';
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
        const v = views[tab];
        if (tab === 'mine') {
            // (the same search and filters: on the cards up, the bids that lead and the Bazaar orders alike)
            const f = readSearch(v.q);
            const panel = { kinds: v.kinds, rarities: v.rarities, elements: v.elements, muts: v.muts, lo: v.lo, hi: v.hi, q: v.qmin };
            put(results, ...yours(ui, (e) => marketMatch(e, f, panel), MARKET_SORTS[v.sort]?.cmp || MARKET_SORTS.type.cmp));
            return;
        }
        if (tab === 'buy' && !look.data) { put(results, h('p', { class: 'plain mk-wait' }, look.failed ? 'The Market cannot be reached now.' : 'Loading...')); return; }
        const f = readSearch(v.q);
        const panel = { kinds: v.kinds, rarities: v.rarities, elements: v.elements, muts: v.muts, lo: v.lo, hi: v.afford ? Math.min(v.hi ?? Infinity, s.coins) : v.hi, q: v.qmin };
        const all = entriesOf(ui, tab, f);
        const list = all.filter((e) => marketMatch(e, f, panel)).sort(MARKET_SORTS[v.sort]?.cmp || MARKET_SORTS.type.cmp);
        const full = !!T.trade.most && s.trade.open.length >= T.trade.most;
        // (how many of the player's own are up: with none, there is nothing to hide)
        const own = tab === 'buy' ? (look.data.list || []).filter((l) => l.mine).length + (look.data.orders || []).length : 0;
        const head = h('div', { class: 'mk-head' }, h('p', { class: 'mk-found' }, `${num(list.length)} of ${num(all.length)}`,
            tab === 'sell' && full ? h('span', { class: 'mk-full' }, ` · you have ${T.trade.most} cards up`) : null),
        own ? h('button', { type: 'button', class: `mk-chip mk-hide ${hideMine ? 'is-on' : ''}`.trim(), 'aria-pressed': String(hideMine), onClick: () => { setHideMine(!hideMine); v.shown = PAGE; apply(); } }, `${hideMine ? 'Yours hidden' : 'Hide yours'} (${num(own)})`) : null);
        const pile = (n, title) => (n > 1 ? h('span', { class: 'mk-stack', title }, `x${num(n)}`) : null);
        const card = (e) => {
            if (e.bazaar && tab === 'buy') {
                return h('div', { class: 'mk-item mk-item--bz' }, h('div', { class: 'mk-cardwrap' }, cardEl(e.card, { size: 'tile', onClick: () => openBazaar(ui, e.item) })),
                    tag(false,
                        // (Buy and Sell one under the other, their words and prices lined up)
                        h('span', { class: 'mk-bz-rows' },
                            h('span', { class: 'mk-bz-l' }, 'Buy'), e.ask != null ? coins(e.ask) : none('none'),
                            h('span', { class: 'mk-bz-l' }, 'Sell'), e.bid != null ? coins(e.bid) : none('no orders')),
                        button(t('Trade', null, 'bazaar'), () => openBazaar(ui, e.item), { cls: 'btn--go mk-btn' })));
            }
            if (tab === 'buy') {
                const l = e.item;
                return h('div', { class: 'mk-item' }, h('div', { class: 'mk-cardwrap' }, cardEl(e.card, { size: 'tile', onClick: () => openListing(ui, l) })),
                    tag(e.mine, l.auction ? h('span', { class: 'mk-bz-k' }, l.bid ? `Auction · ${num(l.bids)} bid${l.bids > 1 ? 's' : ''}` : 'Auction · starts at') : null,
                        coins(e.amount), e.mine || l.lead ? h('span', { class: 'mk-by' }, e.mine ? 'yours' : 'your bid') : null, qualityBars(e.card), value(e.value),
                        h('span', { class: 'mk-left' }, left(e.ends)),
                        e.mine ? null : l.auction ? button(l.lead ? 'Your bid' : 'Bid', () => bidSheet(ui, l), { cls: 'btn--go mk-btn', disabled: !ok || l.lead })
                            : button('Buy', () => buy(ui, l), { cls: 'btn--go mk-btn', disabled: !ok || s.coins < l.price })));
            }
            const open = () => (e.bazaar ? openBazaar(ui, e.card.id, 'sell') : sell(ui, e.all));
            // (a Giant's relic that came by a trade lately rests: the day it can go on it, Sell greyed: js/game/giantrelics.js)
            const rests = !e.bazaar && resting(e.card, now());
            return h('div', { class: `mk-item ${rests ? 'is-resting' : ''}`.trim(), title: rests ? restUntil(e.card) : null },
                h('div', { class: 'mk-cardwrap' }, cardEl(e.card, { size: 'tile', onClick: full || !ok || rests ? null : open, badge: rests ? dayOf(tradeableAt(e.card)) : null }), pile(e.count, `${e.count} of them`)),
                tag(false, coins(e.value), e.bazaar ? null : qualityBars(e.card), button('Sell', open, { cls: 'mk-btn', disabled: (full && !e.bazaar) || !ok || rests, title: rests ? restUntil(e.card) : null })));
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
            searchBar(ui, tab, views[tab], apply),
            results),
        onSync() { apply(); },
    };
}

/** Yours: the cards the player has up at the Auction House (alike ones stacked), the auctions they lead, and
 *  their Bazaar orders. */
function yours(ui, match = () => true, cmp = null) {
    const s = ui.store.save;
    const live = new Map((look.data?.list || []).filter((l) => l.mine).map((l) => [l.id, l]));
    // each as an entry the search knows ({ card, amount, value, at, ends }), kept if it matches, in the order chosen
    const pick = (list, entry) => {
        const es = list.map((x) => ({ x, ...entry(x) })).filter(match);
        return (cmp ? es.sort(cmp) : es).map((e) => e.x);
    };
    const upAll = [...s.trade.open].sort((a, b) => a.ends - b.ends || a.id - b.id);
    const upShown = pick(upAll, (l) => ({ card: l.card, amount: live.get(l.id)?.bid || l.price, value: valueOf(l.card), at: l.id, ends: live.get(l.id)?.ends || l.ends }));
    const up = upShown.map((l) => {
        const now = live.get(l.id);
        return h('div', { class: 'mk-item' },
            h('div', { class: 'mk-cardwrap' }, cardEl(l.card, { size: 'tile', onClick: now ? () => openListing(ui, now) : null })),
            tag(true, l.auction ? h('span', { class: 'mk-bz-k' }, now?.bid ? `Auction · ${num(now.bids)} bid${now.bids > 1 ? 's' : ''}` : 'Auction · no bid yet') : null,
                coins(now?.bid || l.price), feeOf(now?.bid || l.price) ? h('span', { class: 'mk-by' }, `you get ${num(afterFee(now?.bid || l.price))}`) : null,
                qualityBars(l.card),
                h('span', { class: 'mk-left' }, left(now?.ends || l.ends)),
                now?.bid ? h('span', { class: 'mk-by' }, 'bid on: it stays up') : button('Take back', () => takeBack(ui, l), { cls: 'mk-btn' })));
    });
    const bidsAll = (look.data?.list || []).filter((l) => l.lead);
    const bids = pick(bidsAll, (l) => ({ card: l.card, amount: l.bid, value: valueOf(l.card), at: l.id, ends: l.ends }));
    const ordersAll = look.data?.orders || [];
    const orders = pick(ordersAll, (o) => ({ card: sample(o.item), amount: o.price, value: valueOf(sample(o.item)), at: o.id, ends: Number.MAX_SAFE_INTEGER, count: o.left }));
    const section = (title, ...kids) => h('div', { class: 'mk-section' }, h('h3', { class: 'mk-h' }, title), ...kids);
    const none = 'Nothing of these matches. Try fewer words or filters.';
    return [
        section('Up at the Auction House', up.length ? h('div', { class: 'grid mk-grid' }, up) : h('p', { class: 'plain mk-wait' }, upAll.length ? none : 'Nothing of yours is up. Put a card up in Sell.')),
        section('Your top bids', bids.length ? h('div', { class: 'grid mk-grid' }, bids.map((l) => h('div', { class: 'mk-item' },
            h('div', { class: 'mk-cardwrap' }, cardEl(l.card, { size: 'tile', onClick: () => openListing(ui, l) })),
            tag(true, h('span', { class: 'mk-bz-k' }, 'Your bid'), coins(l.bid), h('span', { class: 'mk-left' }, left(l.ends)))))) : h('p', { class: 'plain mk-wait' }, !look.data ? 'Loading...' : bidsAll.length ? none : 'No bids of yours lead now.')),
        section('Your Bazaar orders', orders.length ? orderTable(ui, orders) : h('p', { class: 'plain mk-wait' }, !look.data ? 'Loading...' : ordersAll.length ? none : 'No orders. Tap a material or fish on Buy to place one.')),
    ];
}

/** The player's Bazaar orders: what, a price each, how many filled, and taking it back. */
/** The player's orders in the Bazaar, a row each; `named`: with the card's name, a tap opening its sheet (not on
 * that card's own sheet: there the rows are just shown). */
function orderTable(ui, orders, named = true) {
    return h('div', { class: 'mk-list mk-list--orders' }, h('table', { class: 'mk-table mk-orders' }, h('tbody', null, orders.map((o) => h('tr', { class: `mk-tr ${o.side === 'buy' ? 'is-buy' : 'is-sell'} ${named ? '' : 'is-still'}`.trim(), onClick: named ? () => openBazaar(ui, o.item) : null },
        // (three cells, so that a long name has room even on a phone: what, its price and how much is done, Cancel)
        h('td', { class: 'mk-td-what' }, h('span', { class: 'mk-td-side' }, o.side === 'buy' ? 'Buying' : 'Selling'),
            named ? h('strong', null, CARDS[o.item]?.name || o.item) : null),
        h('td', { class: 'mk-td-price' }, h('span', { class: 'mk-nowrap' }, coins(o.price), h('span', { class: 'mk-stat-sub' }, ' each')),
            h('span', { class: 'mk-td-left' }, `${num(o.qty - o.left)}/${num(o.qty)} filled`)),
        h('td', { class: 'mk-td-buy' }, button('Cancel', (ev) => {
            ev.stopPropagation();
            once(async () => { await ui.ask({ type: 'bazaarCancel', id: o.id }); fresh(ui); });
        }, { cls: 'mk-btn' })))))));
}

// (one of these at a time: a second press while one is on its way to the server does nothing)
let asking = false;
async function once(fn) {
    if (asking) return null;
    asking = true;
    try { return await fn(); } finally { asking = false; }
}

function buy(ui, l) {
    const def = CARDS[l.card.id];
    return once(async () => {
        // (a Giant's relic: it rests once bought, js/game/giantrelics.js; said before)
        const ask = `Buy ${def.name} #${l.card.n} for ${num(l.price)} coins?`;
        if (!(await ui.confirm(isGiantRelic(def.id) ? [ask, ' ', relicRestText(1)] : ask, `Buy for ${num(l.price)}`))) return;
        await ui.ask({ type: 'tradeBuy', id: l.id });
        fresh(ui);
    });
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
        relicRestNote(isGiantRelic(def.id) ? 1 : 0),
        h('label', { class: 'mk-price-line' }, icon('coin', 'Coins'), box),
        h('div', { class: 'row mk-quicks' }, pick(least), pick(Math.ceil(least * 1.25)), pick(Math.ceil(least * 1.5)), pick(least * 2)),
        h('div', { class: 'row' }, button('Cancel', () => close()), button('Bid', async () => {
            if (amount < least) { ui.toast(`The least bid is ${num(least)}.`); return; }
            if (asking) return;
            const r = await once(() => ui.ask({ type: 'tradeBid', id: l.id, amount }));
            if (!r) return;
            close();
            fresh(ui);
        }, { cls: 'btn--go' }))),
    { cls: 'sheet--small' });
}

/** A card at the Auction House, pressed: the card large on the left; on the right its stats (each with its
 *  quality, 0 to 100), its value, what its design sold for lately, and every other one of its design up now to
 *  compare (price or bid, quality of each stat, time left; a press shows that one). Who sells is not shown. */
function openListing(ui, first) {
    const body = h('div', { class: 'detail mk-detail' });
    let shown = first;
    const close = ui.modal(body, { cls: 'sheet--wide', onClose: () => { sheetRedraw = null; } });
    const draw = () => {
        const s = ui.store.save;
        const ok = canTrade(ui);
        const list = look.data?.list || [];
        shown = list.find((l) => l.id === shown.id) || null;
        if (!shown) { close(); return; }
        const l = shown;
        const def = CARDS[l.card.id];
        const keys = def.base ? Object.keys(def.base) : [];
        const same = list.filter((x) => x.card.id === def.id).sort((a, b) => standsAt(a) - standsAt(b) || a.id - b.id);
        const qcell = (card, key) => {
            const q = qualityOn(card, key) ?? 0;
            return h('td', { class: `mk-td-q quality--${q >= 100 ? 'max' : q >= 75 ? 'high' : q >= 40 ? 'mid' : 'low'}` }, h('strong', { class: 'quality-n' }, String(Math.round(q))));
        };
        const row = (x) => h('tr', { class: `mk-tr ${x.id === l.id ? 'is-on' : ''} ${x.mine || x.lead ? 'is-mine' : ''}`.trim(), onClick: () => { shown = x; draw(); } },
            h('td', { class: 'mk-td-price' }, coins(standsAt(x))),
            ...keys.map((k) => qcell(x.card, k)),
            h('td', { class: 'mk-td-what' }, x.mine ? h('strong', null, 'yours ') : x.lead ? h('strong', null, 'your bid ') : null,
                [`#${x.card.n}`, x.card.m ? T.mutations[x.card.m]?.name : null, x.auction ? 'auction' : null].filter(Boolean).join(' · ')),
            h('td', { class: 'mk-td-left' }, left(x.ends)));
        const act = l.mine ? h('p', { class: 'mk-by' }, 'Yours.')
            : l.lead ? h('p', { class: 'mk-by' }, 'Your bid leads.')
                : l.auction ? button(l.bid ? `Bid (top: ${num(l.bid)})` : `Bid (from ${num(l.price)})`, () => bidSheet(ui, l), { cls: 'btn--go', disabled: !ok })
                    : button(`Buy for ${num(l.price)}`, () => buy(ui, l), { cls: 'btn--go', disabled: !ok || s.coins < l.price });
        put(body,
            h('div', { class: 'detail-card' }, cardEl(l.card, { size: 'full' })),
            h('div', { class: 'detail-text' },
                h('h2', { class: 'head' }, `${l.card.m ? `${T.mutations[l.card.m]?.name} ` : ''}${def.name} #${l.card.n}`),
                part('card', kindLine(def), keys.length ? statChips(l.card) : null, ...rulesText(def, l.card)),
                part('market',
                h('div', { class: 'mk-stats' },
                    stat('Value', coins(valueOf(l.card))),
                    ...avgStats(look.data?.prices?.[def.id])),
                l.mine ? null : relicRestNote(isGiantRelic(def.id) ? 1 : 0),
                h('div', { class: 'row' }, act),
                same.length > 1 ? h('h3', { class: 'mk-h' }, `${def.name} up now · ${num(same.length)}`) : null,
                same.length > 1 ? h('div', { class: 'mk-list' }, h('table', { class: 'mk-table' },
                    h('thead', null, h('tr', null, h('th', null, 'Price'), ...keys.map((k) => h('th', null, QUALITY_NAMES[k] || k)), h('th', null, ''), h('th', null, t('Left', null, 'time')))),
                    h('tbody', null, same.map(row)))) : null),
                h('div', { class: 'row' }, button('Close', () => close()))));
    };
    sheetRedraw = draw;
    draw();
}

function takeBack(ui, l) {
    return once(async () => { await ui.ask({ type: 'tradeCancel', id: l.id }); fresh(ui); });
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
    let price = Math.max(T.trade.least, worth);
    let count = 1;
    let auction = false;
    let hours = T.trade.auction.hours[2];
    let cheapest = null;                // (the cheapest alike card up now, once the Market is read: a price to go under)
    // the form, as the Bazaar's (openBazaar): the words in a column, the boxes alike, what helps fill one on its right
    const priceBox = h('input', { type: 'number', min: T.trade.least, max: T.trade.top, step: 1, inputmode: 'numeric', class: 'mk-in', 'aria-label': 'Price in coins' });
    const countN = h('input', { type: 'number', min: 1, max: uids.length, step: 1, inputmode: 'numeric', class: 'mk-in', 'aria-label': 'How many' });
    const priceK = h('span', { class: 'mk-field-k' });
    const priceHelp = h('span');
    const totalK = h('span', { class: 'mk-field-k' });
    const totalN = h('output', { class: 'mk-in mk-total', 'aria-label': 'Total' });
    const feeAt = h('span', { class: 'mk-fee-at' });            // (what the Market keeps of it: feeTag)
    const note = h('p', { class: 'mk-sum' });
    const goB = button('Put it up', () => go(), { cls: 'btn--go' });
    const modes = h('div', { class: 'seg mk-modes' });
    const fields = h('div', { class: 'mk-fields' });
    /** The rows of the form, for the way chosen (an auction: how long it lasts too). */
    const layout = () => {
        fields.replaceChildren(
            ...(uids.length > 1 ? [h('span', { class: 'mk-field-k' }, 'How many'), h('span', { class: 'mk-field' }, countN),
                h('span', null, button('Max', () => setCount(uids.length), { cls: 'mk-quick', title: `${num(uids.length)}` }))] : []),
            priceK, h('span', { class: 'mk-field' }, icon('coin', 'Coins'), priceBox), priceHelp,
            ...(auction ? [h('span', { class: 'mk-field-k' }, 'Lasts'),
                h('span', { class: 'mk-hours' }, ...T.trade.auction.hours.map((x) => button(`${x}h`, () => { hours = x; layout(); show(); }, { cls: `mk-quick ${hours === x ? 'is-on' : ''}` })))] : []),
            totalK, h('span', { class: 'mk-field is-out' }, icon('coin', 'Coins'), totalN), feeAt);
        modes.replaceChildren(...[[false, 'Buy now'], [true, 'Auction']].map(([a, label]) => h('button', { type: 'button', class: `seg-b ${auction === a ? 'is-on' : ''}`, onClick: () => { auction = a; layout(); show(); } }, label)));
    };
    const show = (from) => {
        if (from !== priceBox) priceBox.value = price;
        if (from !== countN) countN.value = count;
        setText(priceK, auction ? 'Starting bid' : count > 1 ? 'Price each' : 'Price');
        priceHelp.replaceChildren(cheapest != null && cheapest > T.trade.least ? button('Cheapest -1', () => set(cheapest - 1), { cls: 'mk-quick' }) : button('Value', () => set(worth), { cls: 'mk-quick' }));
        setText(totalK, auction ? 'At least' : 'You get');
        const total = afterFee(price) * count;
        totalN.value = num(total);
        totalN.textContent = num(total);
        fill(feeAt, feeTag([[price, count]]));
        setText(note, auction ? `The highest bid when its ${hours} hour${hours > 1 ? 's are' : ' is'} up wins it; no bid, it comes back.` : '');
        note.hidden = !auction;
        setText(goB, auction ? (count > 1 ? `Start ${count} auctions` : 'Start the auction') : count > 1 ? `Put ${count} up` : 'Put it up');
    };
    const set = (n, from) => { price = Math.min(T.trade.top, Math.max(T.trade.least, Math.round(n) || T.trade.least)); show(from); };
    const setCount = (n, from) => { count = Math.min(uids.length, Math.max(1, Math.floor(n) || 1)); show(from); };
    countN.addEventListener('input', () => { if (countN.value !== '') setCount(Number(countN.value), countN); });
    countN.addEventListener('blur', () => show());
    priceBox.addEventListener('input', () => { if (priceBox.value !== '') set(Number(priceBox.value), priceBox); });
    priceBox.addEventListener('blur', () => show());
    // what it sold for lately and its value, as the Bazaar's; then what alike cards are up for now (the same card
    // and variation), cheapest first: a press on one takes its price
    const offers = h('div', { class: 'mk-offers' });
    const drawOffers = () => {
        const sold = look.data?.prices?.[card.id];
        const stats = h('div', { class: 'mk-stats' }, ...avgStats(sold), stat('Value', coins(worth)));
        if (!look.data) { put(offers, stats, h('p', { class: 'mk-found' }, look.failed ? 'The Market cannot be reached now.' : 'Looking at the Market...')); return; }
        const same = look.data.list.filter((l) => l.card.id === card.id).sort((a, b) => standsAt(a) - standsAt(b) || a.id - b.id);
        cheapest = same.find((l) => !l.mine) ? standsAt(same.find((l) => !l.mine)) : null;
        show();
        put(offers, stats,
            h('h3', { class: 'mk-h' }, `Up now · ${num(same.length)}`),
            same.length ? h('div', { class: 'mk-list mk-list--short' }, h('table', { class: 'mk-table' }, h('tbody', null, same.map((l) => h('tr', { class: `mk-tr ${l.mine ? 'is-mine' : ''}`.trim(), title: 'Use this price', onClick: () => set(standsAt(l)) },
                h('td', { class: 'mk-td-price' }, coins(standsAt(l))),
                h('td', { class: 'mk-td-what' }, l.mine ? h('strong', null, 'yours ') : null, `#${l.card.n}${l.card.m ? ` · ${T.mutations[l.card.m]?.name}` : ''}${l.auction ? ' · auction' : ''}`),
                h('td', { class: 'mk-td-qs' }, qualityBars(l.card)),
                h('td', { class: 'mk-td-left' }, left(l.ends))))))) : h('p', { class: 'mk-stat-none' }, 'none'));
    };
    if (!look.data || Date.now() - look.at > ASK_MS) ask(ui);
    layout();
    drawOffers();
    sheetRedraw = drawOffers;
    let close = null;
    const go = async () => {
        goB.disabled = true;
        const { done } = await askAll(ui, uids.slice(0, count).map((uid) => ({ type: 'tradeList', uid, price, ...(auction ? { auction: true, hours } : {}) })));
        goB.disabled = false;
        if (!done) return;
        close();
        fresh(ui);
    };
    show();
    close = ui.modal(h('div', { class: 'detail mk-sheet' },
        h('div', { class: 'detail-card' }, cardEl(card, { size: 'full' })),
        h('div', { class: 'detail-text' },
            h('h2', { class: 'head' }, def.name),
            part('card', kindLine(def), def.base ? statChips(card) : null),
            part('market',
                offers,
                modes,
                h('div', { class: 'mk-form' }, fields, note, relicRestNote(isGiantRelic(def.id) ? 1 : 0), h('div', { class: 'row' }, goB))),
            h('div', { class: 'row' }, button('Cancel', () => close())))),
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
    // how much `n` comes to over the book's prices on one side: what it costs (or brings), how many there are, the last
    // price, and what selling them brings after the Market's fee on each piece (`net`: T.trade.fee)
    const walk = (levels, n) => {
        let total = 0, got = 0, last = null, net = 0;
        const sold = [];                                   // ([price, how many]: what the Market's fee is taken of)
        for (const [p, q] of levels) {
            const k = Math.min(q, n - got);
            if (k <= 0) break;
            total += k * p; got += k; last = p; net += k * afterFee(p); sold.push([p, k]);
        }
        return { total, got, last, net, sold };
    };
    const draw = () => {
        const s = ui.store.save;
        const ok = canTrade(ui);
        const book = look.data?.book?.[item] || NO_BOOK;
        const have = sellable(s, item);
        const mine = ordersOn(item);
        const others = bookWithout(book, mine);            // (a trade at once is only ever with somebody else's)
        const b = hideMine ? others : book;
        const ask0 = b.sell[0]?.[0] ?? null, bid0 = b.buy[0]?.[0] ?? null;
        const worth = valueOf(sample(item));
        const LEAST = T.trade.least;                       // (nothing is put up for less: T.trade.least)
        const dflt = { buyorder: bid0 != null ? Math.max(LEAST, bid0 + 1) : Math.max(LEAST, worth), selloffer: ask0 != null ? Math.max(LEAST, ask0 - 1) : Math.max(LEAST, worth) };
        // (at most bazaar.most in one go, whichever way: the server takes no more)
        const most = Math.min(T.trade.bazaar.most, { buynow: others.sellN, sellnow: Math.min(have.length, others.buyN), buyorder: T.trade.bazaar.most, selloffer: have.length }[mode]);
        qty = Math.max(1, Math.min(qty, Math.max(1, most)));
        const priceOf = () => prices[mode] ?? dflt[mode];
        const selling = mode === 'sellnow' || mode === 'selloffer';
        const totalK = h('span', { class: 'mk-field-k' }, 'Total');
        const summary = h('p', { class: 'mk-sum' });           // (only what needs saying: not enough coins, nobody buying, ...)
        const totalN = h('output', { class: 'mk-in mk-total', 'aria-label': 'Total' });
        const feeAt = h('span', { class: 'mk-fee-at' });        // (what the Market keeps of a sale: feeTag)
        const goB = button('', () => go(), { cls: 'btn--go' });
        const qtyBox = h('input', { type: 'number', min: 1, max: Math.max(1, most), step: 1, inputmode: 'numeric', class: 'mk-in', value: qty, 'aria-label': 'How many' });
        const priceBox = h('input', { type: 'number', min: LEAST, max: T.trade.top, step: 1, inputmode: 'numeric', class: 'mk-in', value: priceOf(), 'aria-label': 'Price each' });
        const sum = () => {
            const p = priceOf();
            let text = '', label = '', total = 0, can = ok && most > 0, fee = null;
            if (mode === 'buynow') {
                const w = walk(others.sell, qty);
                total = w.total;
                can = can && w.got > 0 && w.total <= s.coins;
                text = !others.sellN ? 'Nothing is up for sale: place a buy order.' : `${w.got < qty ? `Only ${num(w.got)} up at these prices. ` : ''}${w.total > s.coins ? 'You have not enough coins.' : ''}`;
                label = `Buy ${num(w.got || qty)}`;
            } else if (mode === 'sellnow') {
                const w = walk(others.buy, qty);
                total = w.net;
                fee = feeTag(w.sold);
                can = can && w.got > 0;
                text = !have.length ? 'You have none of these to sell.' : !others.buyN ? 'Nobody is buying now: put up a sell offer.' : w.got < qty ? `Only ${num(w.got)} wanted at these prices.` : '';
                label = `Sell ${num(w.got || qty)}`;
            } else if (mode === 'buyorder') {
                total = p * qty;
                can = can && p * qty <= s.coins;
                text = `${ask0 != null && p >= ask0 ? 'It meets sell offers at once, at their price. ' : ''}${p * qty > s.coins ? 'You have not enough coins.' : ''}`;
                label = 'Place buy order';
            } else {
                total = afterFee(p) * qty;
                fee = feeTag([[p, qty]]);
                text = !have.length ? 'You have none of these to sell.' : bid0 != null && p <= bid0 ? 'It meets buy orders at once, at their price.' : '';
                label = 'Place sell offer';
            }
            totalN.value = num(total);
            totalN.textContent = num(total);
            setText(totalK, selling ? 'You get' : 'Total');
            fill(feeAt, fee);
            setText(summary, text.trim());
            summary.hidden = !summary.textContent;
            setText(goB, label);
            goB.disabled = !can;
        };
        qtyBox.addEventListener('input', () => { if (qtyBox.value !== '') { qty = Math.max(1, Math.min(Math.floor(Number(qtyBox.value) || 1), Math.max(1, most))); sum(); } });
        qtyBox.addEventListener('blur', () => { qtyBox.value = qty; });
        priceBox.addEventListener('input', () => { if (priceBox.value !== '') { prices[mode] = Math.max(LEAST, Math.min(T.trade.top, Math.floor(Number(priceBox.value) || LEAST))); sum(); } });
        priceBox.addEventListener('blur', () => { priceBox.value = priceOf(); });
        const setQty = (n) => { qty = Math.max(1, Math.min(n, Math.max(1, most))); qtyBox.value = qty; sum(); };
        const setPrice = (n) => { prices[mode] = Math.max(LEAST, Math.min(T.trade.top, Math.round(n))); priceBox.value = priceOf(); sum(); };
        const go = async () => {
            goB.disabled = true;
            const p = priceOf();
            let r = null;
            if (mode === 'buynow') {
                const w = walk(others.sell, qty);
                r = await ui.ask({ type: 'bazaarBuy', item, qty, most: w.last ?? 1 });
            } else if (mode === 'sellnow') {
                const w = walk(others.buy, qty);
                r = await ui.ask({ type: 'bazaarSell', item, qty, least: w.last ?? 1 });
            } else {
                const side = mode === 'buyorder' ? 'buy' : 'sell';
                r = await ui.ask({ type: 'bazaarOrder', item, side, price: p, qty });
            }
            if (r) { qty = 1; delete prices[mode]; }
            fresh(ui);
            draw();
        };
        const side = (title, rows, cls) => h('div', { class: `mk-book-side ${cls}` }, h('h3', { class: 'mk-h' }, title),
            rows.length ? h('table', { class: 'mk-table mk-book' }, h('tbody', null, rows.map(([p, q, k]) => h('tr', { class: 'mk-tr', title: 'Use this price', onClick: () => { if (mode === 'buyorder' || mode === 'selloffer') setPrice(p); } },
                h('td', { class: 'mk-td-price' }, coins(p)), h('td', { class: 'mk-td-what' }, `x${num(q)}`), h('td', { class: 'mk-td-left' }, `${num(k)} order${k > 1 ? 's' : ''}`)))))
                : h('p', { class: 'mk-stat-none' }, 'none'));
        const MODES = { buynow: 'Buy now', sellnow: 'Sell now', buyorder: 'Buy order', selloffer: 'Sell offer' };
        const ordering = mode === 'buyorder' || mode === 'selloffer';
        put(body,
            h('div', { class: 'detail-card' }, cardEl(sample(item), { size: 'full' })),
            h('div', { class: 'detail-text' },
                h('h2', { class: 'head' }, def.name),
                part('card', kindLine(def), ...rulesText(def, sample(item))),
                part('market',
                h('div', { class: 'mk-stats' },
                    ...avgStats(look.data?.prices?.[item]),
                    stat('Value', coins(worth))),
                !look.data ? h('p', { class: 'mk-found' }, look.failed ? 'The Market cannot be reached now.' : 'Looking at the Market...')
                    : h('div', { class: 'mk-book-wrap' }, side(`Sell offers · ${num(b.sellN)}`, b.sell, 'is-sell'), side(`Buy orders · ${num(b.buyN)}`, b.buy, 'is-buy')),
                h('div', { class: 'seg mk-modes' }, Object.entries(MODES).map(([id, label]) => h('button', { type: 'button', class: `seg-b ${mode === id ? 'is-on' : ''}`, onClick: () => { mode = id; draw(); } }, label))),
                h('div', { class: 'mk-form' },
                    // (one grid: the words in a column, the two boxes alike, what helps fill one on its right)
                    h('div', { class: 'mk-fields' },
                        h('span', { class: 'mk-field-k' }, 'How many'), h('span', { class: 'mk-field' }, qtyBox),
                        h('span', null, mode !== 'buyorder' && most > 1 ? button('Max', () => setQty(most), { cls: 'mk-quick', title: `${num(most)}` }) : null),
                        ordering ? [
                            h('span', { class: 'mk-field-k' }, 'Price each'), h('span', { class: 'mk-field' }, icon('coin', 'Coins'), priceBox),
                            h('span', null, mode === 'buyorder' && bid0 != null ? button('Top order +1', () => setPrice(bid0 + 1), { cls: 'mk-quick' })
                                : mode === 'selloffer' && ask0 != null && ask0 > LEAST ? button('Cheapest -1', () => setPrice(ask0 - 1), { cls: 'mk-quick' }) : null)] : null,
                        // (what it all comes to: costs, holds, or brings)
                        totalK, h('span', { class: 'mk-field is-out' }, icon('coin', 'Coins'), totalN), feeAt),
                    summary,
                    h('div', { class: 'row' }, goB)),
                mine.length ? h('div', { class: 'mk-section' }, h('h3', { class: 'mk-h' }, 'Your orders on it'), orderTable(ui, mine, false)) : null),
                h('div', { class: 'row' }, button('Close', () => close()))));
        sum();
    };
    sheetRedraw = draw;
    draw();
}

/** What the stall says in the Plaza. */
export const marketInfo = (save) => ({ status: save.trade.open.length ? `${save.trade.open.length} of your cards up` : 'Buy and sell cards' });
