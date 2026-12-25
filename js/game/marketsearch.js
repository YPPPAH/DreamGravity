// The Market's search (js/ui/screens/market.js): what a player types, read into filters, and the orders the
// cards can be shown in. Plain words are looked for in a card's name (who sells it is not shown); some words
// mean more:
//   a kind       creature(s), gear / item(s) / equipment / blessing(s), material(s) / mat(s), fish, treasure(s)
//   a rarity     common, basic, uncommon, rare, superior, epic, event (also "rares" and so on)
//   an element   fire, water, earth, air
//   a variation  gold / golden, rainbow
//   coins        <500  >100  100-500  2k+  (the price on Buy, the value on Sell; k: thousand, m: million)
//   a number     #123
// Everything typed must hold; within the panel's chips (js/ui/screens/market.js), any one chip of a row does.
import { RARITY } from '../data/tuning.js';
import { CARDS } from '../data/cards.js';
import { tr, LANG } from '../lang/index.js';

/** Words as the search reads them: lower case, without accents ("dragon" finds "Dragón"). */
export const plainWords = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
/** What a card's name is searched in: its English name and, in another language, the name shown too. */
export const nameWords = (def) => { const shown = tr(def.name); return plainWords(shown === def.name ? def.name : `${def.name} ${shown}`); };
/** A to Z by the names the player reads. */
const byName = (a, b) => tr(CARDS[a.card.id].name).localeCompare(tr(CARDS[b.card.id].name), LANG);
import { isStack } from './cards.js';

/** The kinds the Market sorts cards into (gear: equipment and blessings), in the order shown. */
export const MARKET_KINDS = { creature: 'Creatures', gear: 'Gear', material: 'Materials', fish: 'Fish', treasure: 'Treasures' };
export const marketKind = (id) => { const k = CARDS[id]?.kind; return k === 'equipment' || k === 'blessing' ? 'gear' : k; };
/** The rarities of cards there are (lowest first), and the elements. */
export const MARKET_RARITIES = [...new Set(Object.values(CARDS).map((c) => c.rarity))].filter((r) => RARITY[r]).sort((a, b) => RARITY[a].order - RARITY[b].order);
export const MARKET_ELEMENTS = ['fire', 'water', 'earth', 'air'];

const KIND_WORDS = { creature: 'creature', creatures: 'creature', gear: 'gear', item: 'gear', items: 'gear', equipment: 'gear', blessing: 'gear', blessings: 'gear',
    material: 'material', materials: 'material', mat: 'material', mats: 'material', fish: 'fish', fishes: 'fish', treasure: 'treasure', treasures: 'treasure' };
const MUT_WORDS = { gold: 'gold', golden: 'gold', rainbow: 'rainbow' };

/** "2k" -> 2000, "1.5m" -> 1500000, "300" -> 300; null when it is not an amount. */
function amount(t) {
    const m = /^(\d+(?:\.\d+)?)([km])?$/.exec(t);
    return m ? Math.round(Number(m[1]) * ({ k: 1e3, m: 1e6 }[m[2]] || 1)) : null;
}
const cap = (s) => s[0].toUpperCase() + s.slice(1);
const QUALITY_WORDS = { q: 'avg', dmg: 'damage', damage: 'damage', hp: 'health', health: 'health', power: 'power' };
/** The qualities a search or the panel can ask a least of: every stat on average, or one stat. */
export const QUALITY_NAMES = { avg: 'Quality', damage: 'Damage', health: 'Health', power: 'Power' };
/** A card's quality on `key` (0 to 100; 'avg': its stats on average), or null when it has no such stat. */
export function qualityOn(card, key) {
    const keys = CARDS[card.id]?.base ? Object.keys(CARDS[card.id].base) : [];
    if (key === 'avg') return keys.length ? keys.reduce((a, k) => a + (card.q?.[k] ?? 0), 0) / keys.length : null;
    return keys.includes(key) ? card.q?.[key] ?? 0 : null;
}
const fmt = (n) => n.toLocaleString('en');

/** What a player typed, read: the filters, and each word it understood with a label (to show as a pill). */
export function readSearch(q) {
    const f = { words: [], kinds: new Set(), rarities: new Set(), elements: new Set(), muts: new Set(), lo: null, hi: null, n: null, q: {}, pills: [] };
    for (const raw of String(q || '').toLowerCase().split(/\s+/).filter(Boolean)) {
        const pill = (label) => f.pills.push({ raw, label });
        const single = raw.endsWith('s') ? raw.slice(0, -1) : raw;
        let m;
        if ((m = /^([<>])=?(.+)$/.exec(raw)) && amount(m[2]) !== null) {
            const v = amount(m[2]);
            if (m[1] === '<') f.hi = v; else f.lo = v;
            pill(`${m[1] === '<' ? 'up to' : 'from'} ${fmt(v)}`);
        } else if ((m = /^(.+)-(.+)$/.exec(raw)) && amount(m[1]) !== null && amount(m[2]) !== null) {
            f.lo = Math.min(amount(m[1]), amount(m[2]));
            f.hi = Math.max(amount(m[1]), amount(m[2]));
            pill(`${fmt(f.lo)} to ${fmt(f.hi)}`);
        } else if ((m = /^(.+)\+$/.exec(raw)) && amount(m[1]) !== null) {
            f.lo = amount(m[1]);
            pill(`from ${fmt(f.lo)}`);
        } else if ((m = /^(q|dmg|damage|hp|health|power)>?=?(\d{1,3})\+?$/.exec(raw)) && Number(m[2]) <= 100) {
            // a least quality, 0 to 100: q80 (every stat, on average), dmg90, hp70, power60
            const key = QUALITY_WORDS[m[1]];
            f.q[key] = Number(m[2]);
            pill(`${QUALITY_NAMES[key]} ${m[2]}+`);
        } else if ((m = /^#(\d+)$/.exec(raw))) {
            f.n = Number(m[1]);
            pill(`#${m[1]}`);
        } else if (KIND_WORDS[raw]) {
            f.kinds.add(KIND_WORDS[raw]);
            pill(MARKET_KINDS[KIND_WORDS[raw]]);
        } else if (MARKET_RARITIES.includes(raw) || MARKET_RARITIES.includes(single)) {
            const r = MARKET_RARITIES.includes(raw) ? raw : single;
            f.rarities.add(r);
            pill(RARITY[r].name);
        } else if (MARKET_ELEMENTS.includes(raw)) {
            f.elements.add(raw);
            pill(cap(raw));
        } else if (MUT_WORDS[raw]) {
            f.muts.add(MUT_WORDS[raw]);
            pill(cap(MUT_WORDS[raw]));
        } else f.words.push(raw);
    }
    return f;
}

/** Whether an entry (one card, or a stack: { card, amount }) is one the search and the panel
 *  (`panel`: { kinds, rarities, elements, muts: Sets, lo, hi }) let through. */
export function marketMatch(e, f, panel = {}) {
    const def = CARDS[e.card.id];
    if (!def) return false;
    const any = (a, b, v) => (!a.size && !(b?.size)) || a.has(v) || !!b?.has(v);
    if (!any(f.kinds, panel.kinds, marketKind(def.id))) return false;
    if (!any(f.rarities, panel.rarities, def.rarity)) return false;
    if (!any(f.elements, panel.elements, def.element)) return false;
    if (!any(f.muts, panel.muts, e.card.m || 'plain')) return false;
    for (const [lo, hi] of [[f.lo, f.hi], [panel.lo, panel.hi]]) {
        if (lo !== null && lo !== undefined && e.amount < lo) return false;
        if (hi !== null && hi !== undefined && e.amount > hi) return false;
    }
    if (f.n !== null && e.card.n !== f.n) return false;
    for (const [key, least] of [...Object.entries(f.q), ...Object.entries(panel.q || {})]) {
        if (least === null || least === undefined) continue;
        const q = qualityOn(e.card, key);
        if (q === null || q < least) return false;
    }
    const text = nameWords(def);
    return f.words.every((w) => text.includes(plainWords(w)));
}

/** A Bazaar card's book without some orders of it (`orders`: the player's own, each { side, price, left }): what
 *  everybody else has up, which is also all the player can buy or sell at once. */
export function bookWithout(book, orders) {
    const out = { sell: book.sell.map((l) => [...l]), buy: book.buy.map((l) => [...l]), sellN: book.sellN, buyN: book.buyN };
    for (const o of orders) {
        out[`${o.side}N`] -= o.left;
        const level = out[o.side].find((l) => l[0] === o.price);
        if (level) { level[1] -= o.left; level[2]--; }
    }
    for (const side of ['sell', 'buy']) out[side] = out[side].filter((l) => l[1] > 0);
    return out;
}

const KIND_ORDER = Object.keys(MARKET_KINDS);
/** The orders: each a compare of two entries ({ card, amount, value, at }). The first is the one shown at first:
 *  creatures first, then gear, materials, fish, and treasures last; the rarest of each first. */
export const MARKET_SORTS = {
    type: { name: 'By type', cmp: (a, b) => KIND_ORDER.indexOf(marketKind(a.card.id)) - KIND_ORDER.indexOf(marketKind(b.card.id))
        || RARITY[CARDS[b.card.id].rarity].order - RARITY[CARDS[a.card.id].rarity].order || b.value - a.value || CARDS[a.card.id].name.localeCompare(CARDS[b.card.id].name) },
    new: { name: 'Newest', cmp: (a, b) => b.at - a.at },
    low: { name: 'Cheapest', cmp: (a, b) => a.amount - b.amount },
    high: { name: 'Priciest', cmp: (a, b) => b.amount - a.amount },
    deal: { name: 'Best deal', buy: true, cmp: (a, b) => a.amount / Math.max(1, a.value) - b.amount / Math.max(1, b.value) },
    rare: { name: 'Rarest', cmp: (a, b) => RARITY[CARDS[b.card.id].rarity].order - RARITY[CARDS[a.card.id].rarity].order || b.value - a.value },
    value: { name: 'Most value', cmp: (a, b) => b.value - a.value },
    quality: { name: 'Best quality', cmp: (a, b) => (qualityOn(b.card, 'avg') ?? -1) - (qualityOn(a.card, 'avg') ?? -1) || a.amount - b.amount },
    damage: { name: 'Best damage', cmp: (a, b) => (qualityOn(b.card, 'damage') ?? -1) - (qualityOn(a.card, 'damage') ?? -1) || a.amount - b.amount },
    health: { name: 'Best health', cmp: (a, b) => (qualityOn(b.card, 'health') ?? -1) - (qualityOn(a.card, 'health') ?? -1) || a.amount - b.amount },
    name: { name: 'A to Z', cmp: (a, b) => byName(a, b) || (a.card.n || 0) - (b.card.n || 0) },
    ending: { name: 'Ending soon', buy: true, cmp: (a, b) => a.ends - b.ends },
    many: { name: 'Most quantity', cmp: (a, b) => (b.count ?? b.all?.length ?? 1) - (a.count ?? a.all?.length ?? 1) || MARKET_SORTS.type.cmp(a, b) },
};

/** The key cards are stacked by on Buy: the same card, plain or of one variation (golden, rainbow). */
export const stackKey = (card) => `${card.id}${card.m ? `:${card.m}` : ''}`;

/** Whether cards of this kind are alike, one as good as another (no number shown, nothing rolled): materials
 *  and fish (a fish's weight only counted the day it was caught). On the Market they are stacked, and only the
 *  cheapest of a stack can be bought. */
export const stacks = (id) => isStack(id);
