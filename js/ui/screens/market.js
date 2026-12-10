// The Market in the Plaza (js/game/trade.js): the stall's window. Buy: every card up, by other players;
// Sell: the player's cards that can go (not in a team, not away), each put up for any price (its value is a
// guide); Yours: what is up now, and taking it back. What is up comes from the server (tradeLook); every move
// waits for its answer (ui.ask). Only players signed in with a confirmed email can buy or sell.
//
// The search bar (js/game/marketsearch.js) reads what is typed ("fox rare <500"), shows each word it
// understood as a pill, and has a panel of chips and an order. Typing redraws only the cards, so the box
// keeps its focus. Materials, one as good as another, are stacked: only the cheapest of a stack is bought.
import { T, RARITY } from '../../data/tuning.js';
import { CARDS } from '../../data/cards.js';
import { uidOf, levelOf } from '../../game/cards.js';
import { kgText } from '../../game/fishing.js';
import { feeOf, valueOf } from '../../game/trade.js';
import { readSearch, marketMatch, marketKind, MARKET_KINDS, MARKET_RARITIES, MARKET_ELEMENTS, MARKET_SORTS, stacks, stackKey } from '../../game/marketsearch.js';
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
let sheetRedraw = null;                // (and the open card's sheet on Buy, with what is up now)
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

const coins = (n, cls = '') => h('span', { class: `mk-coins ${cls}`.trim() }, icon('coin', 'Coins'), ` ${num(n)}`);
const value = (n) => h('span', { class: 'mk-value' }, h('span', { class: 'mk-value-k' }, 'Value'), coins(n, 'mk-coins--small'));
const left = (ends) => (ends > Date.now() ? duration(ends - Date.now()) : 'its time is up');
/** A paper price tag under a card. */
const tag = (mine, ...kids) => h('div', { class: `mk-tag ${mine ? 'mk-tag--mine' : ''}`.trim() }, ...kids);

/** The entries a tab shows, each { key, card, amount (price on Buy, value on Sell), value, at, ends, mine,
 *  all: [listings or uids, cheapest first] }. On Buy every card alike (the same card, the same variation) is in
 *  one stack, the player's own with the rest (the stack shows the cheapest that can be bought); on Sell,
 *  materials and fish (one as good as another). */
function entriesOf(ui, tab) {
    const s = ui.store.save;
    const raw = tab === 'buy'
        ? (look.data?.list || []).filter((l) => CARDS[l.card.id]).map((l) => ({ card: l.card, amount: l.price, value: valueOf(l.card), at: l.id, ends: l.ends, mine: l.mine, item: l }))
        : (() => {
            const teams = new Set(teamUids(s));
            const away = new Set(awayUids(s));
            return Object.values(s.cards).filter((c) => CARDS[c.id] && !teams.has(uidOf(c)) && !away.has(uidOf(c)))
                .map((c) => ({ card: c, amount: valueOf(c), value: valueOf(c), at: c.at || 0, ends: 0, mine: false, item: uidOf(c) }));
        })();
    const out = [];
    const stack = new Map();
    for (const e of raw.sort((a, b) => a.amount - b.amount)) {
        const key = tab === 'buy' ? `stack:${stackKey(e.card)}` : stacks(e.card.id) ? `stack:${e.card.id}` : null;
        if (key && stack.has(key)) { stack.get(key).all.push(e.item); stack.get(key).raw.push(e); continue; }
        const entry = { ...e, key: key || String(e.item?.id ?? e.item), all: [e.item], raw: [e] };
        if (key) stack.set(key, entry);
        out.push(entry);
    }
    // on Buy a stack is shown by its cheapest card that is not the player's (its own only when all are)
    if (tab === 'buy') for (const entry of out) Object.assign(entry, entry.raw.find((x) => !x.mine) || entry.raw[0], { all: entry.all, mine: entry.raw.every((x) => x.mine), some: entry.raw.some((x) => x.mine) });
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
    if (tab === 'buy' && !look.asking && Date.now() - look.at > ASK_MS) setTimeout(() => ask(ui), 0);
    const segs = h('div', { class: 'seg' });
    const drawSegs = () => segs.replaceChildren(...Object.keys(TABS).map((id) => h('button', { type: 'button', class: `seg-b ${tab === id ? 'is-on' : ''}`, onClick: () => ui.go(`market/${id}`) },
        TABS[id], id === 'mine' ? h('span', { class: 'seg-n' }, T.trade.most ? `${ui.store.save.trade.open.length}/${T.trade.most}` : String(ui.store.save.trade.open.length)) : null)));
    const results = h('div', { class: 'mk-results' });
    const note = ok ? null : h('p', { class: 'mk-note' }, 'Guests can look. To buy or sell, add an email in Settings.');

    const apply = () => {
        drawSegs();
        const s = ui.store.save;
        if (tab === 'mine') {
            // alike cards up are one stack: pressed, a sheet of each (price, time left, take back)
            const groups = new Map();
            for (const l of [...s.trade.open].sort((a, b) => a.price - b.price || a.id - b.id)) {
                const k = stackKey(l.card);
                if (!groups.has(k)) groups.set(k, []);
                groups.get(k).push(l);
            }
            put(results, !s.trade.open.length ? h('p', { class: 'plain mk-wait' }, 'Nothing of yours is up. Put a card up in Sell.')
                : h('div', { class: 'grid mk-grid' }, [...groups.entries()].map(([k, ls]) => {
                    const l = ls[0];
                    const many = ls.length > 1;
                    const prices = ls.map((x) => x.price);
                    return h('div', { class: 'mk-item' },
                        h('div', { class: 'mk-cardwrap' }, cardEl(l.card, { size: 'tile', onClick: many ? () => openMine(ui, k) : null }),
                            many ? h('span', { class: 'mk-stack', title: `${ls.length} of yours up` }, `x${ls.length}`) : null),
                        tag(true, coins(l.price), many && Math.max(...prices) > l.price ? h('span', { class: 'mk-by' }, `to ${num(Math.max(...prices))}`) : null,
                            !many && feeOf(l.price) ? h('span', { class: 'mk-by' }, `you get ${num(l.price - feeOf(l.price))}`) : null,
                            h('span', { class: 'mk-left' }, left(Math.min(...ls.map((x) => x.ends)))),
                            many ? button(`See all ${ls.length}`, () => openMine(ui, k), { cls: 'mk-btn' }) : button('Take back', () => takeBack(ui, l), { cls: 'mk-btn' })));
                })),
            h('p', { class: 'mk-note' }, `A card is up for ${T.trade.days} days. Sold, its coins come to you when you next play; not sold, it comes back.`));
            return;
        }
        const v = views[tab];
        if (tab === 'buy' && !look.data) { put(results, h('p', { class: 'plain mk-wait' }, look.failed ? 'The Market cannot be reached now.' : 'Loading...')); return; }
        const f = readSearch(v.q);
        const panel = { kinds: v.kinds, rarities: v.rarities, elements: v.elements, muts: v.muts, lo: v.lo, hi: v.afford ? Math.min(v.hi ?? Infinity, s.coins) : v.hi };
        const all = entriesOf(ui, tab);
        const list = all.filter((e) => marketMatch(e, f, panel)).sort(MARKET_SORTS[v.sort]?.cmp || MARKET_SORTS.type.cmp);
        const full = !!T.trade.most && s.trade.open.length >= T.trade.most;
        const head = h('p', { class: 'mk-found' }, `${num(list.length)} of ${num(all.length)}`,
            tab === 'sell' && full ? h('span', { class: 'mk-full' }, ` · you have ${T.trade.most} cards up`) : null);
        const card = (e) => {
            const many = e.all.length > 1;
            const pile = many ? h('span', { class: 'mk-stack', title: tab === 'buy' ? `${e.all.length} up: the cheapest is sold first` : `${e.all.length} of them` }, `x${e.all.length}`) : null;
            if (tab === 'buy') {
                const l = e.item;
                return h('div', { class: 'mk-item' }, h('div', { class: 'mk-cardwrap' }, cardEl(e.card, { size: 'tile', onClick: () => openListing(ui, l) }), pile),
                    tag(e.mine, coins(e.amount), h('span', { class: 'mk-by' }, e.mine ? (many ? `all ${e.all.length} yours` : 'yours') : many ? `the cheapest of ${e.all.length}` : ''), value(e.value),
                        h('span', { class: 'mk-left' }, left(e.ends)),
                        e.mine ? null : button('Buy', () => buy(ui, l), { cls: 'btn--go mk-btn', disabled: !ok || s.coins < l.price })));
            }
            return h('div', { class: 'mk-item' }, h('div', { class: 'mk-cardwrap' }, cardEl(e.card, { size: 'tile', onClick: full || !ok ? null : () => sell(ui, e.all) }), pile),
                tag(false, coins(e.value), button('Sell', () => sell(ui, e.all), { cls: 'mk-btn', disabled: full || !ok })));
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

async function buy(ui, l) {
    const def = CARDS[l.card.id];
    if (!(await ui.confirm(`Buy ${def.name}${stacks(l.card.id) ? '' : ` #${l.card.n}`} for ${num(l.price)} coins?`, `Buy for ${num(l.price)}`))) return;
    const r = await ui.ask({ type: 'tradeBuy', id: l.id });
    if (r) ui.toast(`${def.name} is yours.`);
    fresh(ui);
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
        const alike = stacks(def.id);
        const sold = look.data?.prices?.[def.id];
        const stat = (k, ...v) => h('div', { class: 'mk-stat' }, h('span', { class: 'mk-stat-k' }, k), ...v);
        put(body,
            h('div', { class: 'detail-card' }, cardEl(ls[0].card, { size: 'full' })),
            h('div', { class: 'detail-text' },
                h('h2', { class: 'head' }, `Your ${def.name}`),
                h('div', { class: 'mk-stats' },
                    stat('Yours up', h('span', { class: 'mk-coins' }, num(ls.length))),
                    stat('Value', coins(valueOf(ls[0].card))),
                    stat('24h average', sold?.n1 ? coins(sold.d1) : h('span', { class: 'mk-stat-none' }, 'no sales')),
                    stat('7d average', sold?.n7 ? coins(sold.d7) : h('span', { class: 'mk-stat-none' }, 'no sales'))),
                h('div', { class: 'mk-list' }, h('table', { class: 'mk-table' }, h('tbody', null, ls.map((l) => h('tr', { class: 'mk-tr is-mine' },
                    h('td', { class: 'mk-td-price' }, coins(l.price)),
                    h('td', { class: 'mk-td-what' }, alike ? (def.kind === 'fish' && l.card.g ? kgText(l.card.g) : '') : `#${l.card.n}`),
                    h('td', { class: 'mk-td-left' }, left(l.ends)),
                    h('td', { class: 'mk-td-buy' }, button('Take back', async () => { await takeBack(ui, l); draw(); }, { cls: 'mk-btn' }))))))),
                h('div', { class: 'row' }, button('Close', () => close()),
                    button(`Take all ${ls.length} back`, async () => {
                        let rs = [];
                        try { rs = await ui.store.request(ls.map((l) => ({ type: 'tradeCancel', id: l.id }))); } catch (e) { ui.toast(`That needs the server: ${e.message}`); }
                        const done = rs.filter((r) => r?.result).length;
                        const why = rs.find((r) => r?.error)?.error;
                        ui.toast(done ? `${done} ${def.name} back with your cards.${why ? ` ${why}` : ''}` : why || 'Nothing came back.');
                        fresh(ui);
                        draw();
                    }))));
    };
    sheetRedraw = draw;
    draw();
}

async function takeBack(ui, l) {
    const r = await ui.ask({ type: 'tradeCancel', id: l.id });
    if (r) ui.toast(`${CARDS[l.card.id].name} is back with your cards.`);
    fresh(ui);
}

/** A card (or a stack) on Buy, pressed: the card large on the left; on the right what it is, its value, what
 *  it sold for on average in the last day and week, and every one alike that is up, cheapest first: its price,
 *  what sets it apart (number, level, weight) and its time left; who sells it is not shown. A press on a row
 *  shows that one; materials and fish, one as good as another, are sold cheapest first. Drawn again when the
 *  Market is asked again. */
function openListing(ui, first) {
    const body = h('div', { class: 'detail mk-detail' });
    const key = stackKey(first.card);
    let shown = first;
    const close = ui.modal(body, { cls: 'sheet--wide', onClose: () => { sheetRedraw = null; } });
    const draw = () => {
        const s = ui.store.save;
        const ok = canTrade(ui);
        const same = (look.data?.list || []).filter((l) => stackKey(l.card) === key).sort((a, b) => a.price - b.price || a.id - b.id);
        if (!same.length) { close(); return; }
        shown = same.find((l) => l.id === shown.id) || same[0];
        const def = CARDS[shown.card.id];
        const alike = stacks(def.id);
        const cheapest = same.find((l) => !l.mine);
        const sold = look.data?.prices?.[def.id];
        const stat = (k, v, sub = null) => h('div', { class: 'mk-stat' }, h('span', { class: 'mk-stat-k' }, k), v, sub ? h('span', { class: 'mk-stat-sub' }, sub) : null);
        const avg = (d, n) => (n ? [coins(d), `${num(n)} sold`] : [h('span', { class: 'mk-stat-none' }, 'no sales'), null]);
        const what = (l) => [
            alike ? (def.kind === 'fish' && l.card.g ? kgText(l.card.g) : null) : `#${l.card.n}`,
            ['creature', 'equipment', 'blessing'].includes(def.kind) ? `Lv ${levelOf(l.card.xp)}` : null].filter(Boolean).join(' · ');
        const row = (l) => {
            const can = !l.mine && (!alike || l === cheapest);
            return h('tr', { class: `mk-tr ${l.id === shown.id ? 'is-on' : ''} ${l.mine ? 'is-mine' : ''}`.trim(), onClick: () => { shown = l; draw(); } },
                h('td', { class: 'mk-td-price' }, coins(l.price)),
                h('td', { class: 'mk-td-what' }, l.mine ? h('strong', null, 'yours ') : null, what(l)),
                h('td', { class: 'mk-td-left' }, left(l.ends)),
                h('td', { class: 'mk-td-buy' }, can ? button('Buy', (ev) => { ev.stopPropagation(); buy(ui, l); }, { cls: 'btn--go mk-btn', disabled: !ok || s.coins < l.price }) : null));
        };
        put(body,
            h('div', { class: 'detail-card' }, cardEl(shown.card, { size: 'full' })),
            h('div', { class: 'detail-text' },
                h('h2', { class: 'head' }, `${shown.card.m ? `${T.mutations[shown.card.m]?.name} ` : ''}${def.name}`),
                h('p', { class: 'mk-kind' }, [RARITY[def.rarity]?.name, MARKET_KINDS[marketKind(def.id)], def.element && def.element !== 'any' ? def.element[0].toUpperCase() + def.element.slice(1) : null].filter(Boolean).join(' · ')),
                ...rulesText(def, shown.card),
                h('div', { class: 'mk-stats' },
                    stat('On sale', h('span', { class: 'mk-coins' }, num(same.length))),
                    stat('Value', coins(valueOf(shown.card))),
                    stat('24h average', ...avg(sold?.d1, sold?.n1)),
                    stat('7d average', ...avg(sold?.d7, sold?.n7))),
                h('div', { class: 'mk-list' }, h('table', { class: 'mk-table' }, h('tbody', null, same.map(row)))),
                h('div', { class: 'row' }, button('Close', () => close()))));
    };
    sheetRedraw = draw;
    draw();
}

/** Puts up cards: each its own move, all at once (the server answers for each). @returns how many went up */
async function listAll(ui, uids, price) {
    let rs = [];
    try {
        rs = await ui.store.request(uids.map((uid) => ({ type: 'tradeList', uid, price })));
    } catch (e) {
        ui.toast(e?.updating ? e.message : `That needs the server: ${e.message}`);
        return 0;
    }
    const done = rs.filter((r) => r?.result).length;
    const why = rs.find((r) => r?.error)?.error;
    if (why) ui.toast(done ? `${done} went up. ${why}` : why);
    return done;
}

/** The price sheet for a card (or several alike: `uids`, how many to put up picked here): any price, the same
 *  for each; its value shown as a guide, with quick picks from it, and the similar offers up now (a press on one
 *  takes its price). */
function sell(ui, uids) {
    const s = ui.store.save;
    uids = uids.filter((u) => s.cards[u]);
    if (!uids.length) return;
    const card = s.cards[uids[0]];
    const def = CARDS[card.id];
    const worth = valueOf(card);
    let price = Math.max(1, worth);
    let count = 1;
    const priceBox = h('input', { type: 'number', min: 1, max: T.trade.top, step: 1, inputmode: 'numeric', class: 'mk-price-box', 'aria-label': 'Price in coins' });
    const getN = h('span', { class: 'mk-get' });
    const countN = h('strong', { class: 'mk-count' });
    const goB = button('Put it up', () => go(), { cls: 'btn--go' });
    const show = (from) => {
        if (from !== priceBox) priceBox.value = price;
        countN.textContent = `${count}`;
        const each = price - feeOf(price);
        getN.textContent = count > 1 ? `You get ${num(each * count)} coins for all ${count} (${num(each)} each).`
            : feeOf(price) ? `The Market keeps ${num(feeOf(price))}: you get ${num(each)}` : `You get all ${num(price)} coins.`;
        goB.textContent = count > 1 ? `Put ${count} up` : 'Put it up';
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
        const same = look.data.list.filter((l) => stackKey(l.card) === key).sort((a, b) => a.price - b.price || a.id - b.id);
        const sold = look.data.prices?.[card.id];
        const alike = stacks(def.id);
        put(offers,
            h('p', { class: 'mk-found' }, same.length ? `Similar offers: ${num(same.length)}` : 'Similar offers: none up now',
                sold?.n7 ? h('span', { class: 'mk-avg' }, ' · 24h avg ', sold.n1 ? num(sold.d1) : '-', ' · 7d avg ', num(sold.d7)) : null),
            same.length ? h('div', { class: 'mk-list mk-list--short' }, h('table', { class: 'mk-table' }, h('tbody', null, same.map((l) => h('tr', { class: `mk-tr ${l.mine ? 'is-mine' : ''}`.trim(), title: 'Use this price', onClick: () => set(l.price) },
                h('td', { class: 'mk-td-price' }, coins(l.price)),
                h('td', { class: 'mk-td-what' }, l.mine ? h('strong', null, 'yours ') : null, alike ? (def.kind === 'fish' && l.card.g ? kgText(l.card.g) : '') : `#${l.card.n}${['creature', 'equipment', 'blessing'].includes(def.kind) ? ` · Lv ${levelOf(l.card.xp)}` : ''}`),
                h('td', { class: 'mk-td-left' }, left(l.ends))))))) : null);
    };
    if (!look.data || Date.now() - look.at > ASK_MS) ask(ui);
    drawOffers();
    sheetRedraw = drawOffers;
    let close = null;
    const go = async () => {
        goB.disabled = true;
        const done = await listAll(ui, uids.slice(0, count), price);
        goB.disabled = false;
        if (!done) return;
        close();
        ui.toast(done > 1 ? `${done} ${def.name} are up for ${num(price)} coins each.` : `${def.name} is up for ${num(price)} coins.`);
        fresh(ui);
    };
    show();
    close = ui.modal(h('div', { class: 'detail mk-sheet' },
        h('div', { class: 'detail-card' }, cardEl(card, { size: 'full' })),
        h('div', { class: 'detail-text' },
            h('h2', { class: 'head' }, `Sell ${def.name}`),
            value(worth),
            offers,
            uids.length > 1 ? h('div', { class: 'row mk-quicks mk-howmany' }, h('span', { class: 'mk-row-k' }, 'How many'),
                button('-', () => setCount(count - 1), { cls: 'mk-quick' }), countN, button('+', () => setCount(count + 1), { cls: 'mk-quick' }),
                button(`All ${uids.length}`, () => setCount(uids.length), { cls: 'mk-quick' })) : null,
            h('label', { class: 'mk-price-line' }, icon('coin', 'Coins'), priceBox, uids.length > 1 ? h('span', { class: 'soft' }, 'each') : null),
            h('div', { class: 'row mk-quicks' }, nudge(-1), ...quick, nudge(1)),
            h('p', { class: 'soft' }, getN),
            h('p', { class: 'soft' }, `Up for ${T.trade.days} days. While it is up it is not in your cards.`),
            h('div', { class: 'row' }, button('Cancel', () => close()), goB))),
    { cls: 'sheet--wide', onClose: () => { if (sheetRedraw === drawOffers) sheetRedraw = null; } });
}

/** What the stall says in the Plaza. */
export const marketInfo = (save) => ({ status: save.trade.open.length ? `${save.trade.open.length} of your cards up` : 'Buy and sell cards' });
