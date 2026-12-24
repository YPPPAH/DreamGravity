// The Library's creature Index pays, as the fish log does (owner's pick 2026-12-24, idea 14). Each tab (Normal,
// Golden, Rainbow) has a row for each rarity: every creature of it found (on the Golden tab: found as a golden card)
// gives that row's packs, once. A family's page (js/data/families.js) all found gives Stardust, once, and a crest on
// the profile (js/game/sheet.js). js/game/ops.js applyOp looks after every move, so the server pays it, worked out
// from the save each time; a row whole before there were such rewards is paid at the next move (the server's tick at
// the start of every request is one). What was paid is kept in save.book: 'common', 'gold:rare', 'family:wings'
// (none: nothing yet).
import { T, RARITY } from '../data/tuning.js';
import { CARDS, CARD_IDS } from '../data/cards.js';
import { FAMILIES, MEMBERS } from '../data/families.js';

/** The Index's tabs: '' (Normal) and each variation (T.mutations: gold, rainbow). */
export const BOOK_TABS = ['', ...Object.keys(T.mutations)];
const CREATURES = CARD_IDS.filter((id) => CARDS[id].kind === 'creature');
// (the lists are worked out once: earnBook looks at them after every move)
const KEPT = new Map();
const kept = (key, make) => (KEPT.has(key) ? KEPT.get(key) : KEPT.set(key, make()).get(key));
/** The creatures a tab shows: a golden or rainbow tab has no event creatures (they come from its shop and the Forge,
 * never golden or rainbow). */
export const tabIds = (tab) => (tab ? CREATURES.filter((id) => CARDS[id].rarity !== 'event') : CREATURES);
/** The rarities a tab has rows for, the commonest first. */
export const tabRarities = (tab) => kept(`r|${tab}`, () => [...new Set(tabIds(tab).map((id) => CARDS[id].rarity))].sort((a, b) => RARITY[a].order - RARITY[b].order));
/** A row's creatures, by element and then the set's order. */
export const rowIds = (tab, rarity) => kept(`${tab}|${rarity}`, () => tabIds(tab).filter((id) => CARDS[id].rarity === rarity)
    .sort((a, b) => T.elements.indexOf(CARDS[a].element) - T.elements.indexOf(CARDS[b].element)));
/** A family page's creatures: its members but the event ones (from one event only, they could never all be found). */
export const familyIds = (f) => (MEMBERS[f] || []).filter((id) => CARDS[id] && CARDS[id].rarity !== 'event');
export const FAMILY_IDS = Object.keys(FAMILIES);

/** The key a paid row is kept under (save.book): 'common', 'gold:common'; a family page: 'family:hunters'. */
export const rowKey = (tab, rarity) => (tab ? `${tab}:${rarity}` : rarity);
export const familyKey = (f) => `family:${f}`;
/** What a row gives: { packs }, or undefined (an event row). */
export const rowReward = (tab, rarity) => T.book.rows[tab || '']?.[rarity];
/** The Stardust a family's page gives. */
export const familyDust = (f) => T.book.families[f] || 0;

/** How many times a creature was found on a tab (Normal: at all; Golden: as a golden card). */
export const foundOn = (s, id, tab) => (tab ? s.index?.[id]?.[tab] : s.index?.[id]?.n) || 0;
const whole = (s, ids, tab) => ids.length > 0 && ids.every((id) => foundOn(s, id, tab) > 0);
export const paidOf = (s) => (Array.isArray(s.book) ? s.book : []);

/** Every reward the save has made whole and not been paid: [{ key, tab?, rarity?, family?, packs?, dust? }]. */
export function bookDue(s) {
    const paid = new Set(paidOf(s));
    const due = [];
    for (const tab of BOOK_TABS) {
        for (const rarity of tabRarities(tab)) {
            const reward = rowReward(tab, rarity);
            const key = rowKey(tab, rarity);
            if (reward && !paid.has(key) && whole(s, rowIds(tab, rarity), tab)) due.push({ key, tab, rarity, packs: { ...reward.packs } });
        }
    }
    for (const f of FAMILY_IDS) {
        const key = familyKey(f);
        if (familyDust(f) > 0 && !paid.has(key) && whole(s, familyIds(f), '')) due.push({ key, family: f, dust: familyDust(f) });
    }
    return due;
}

/** Pays what is due (bookDue) into the save, and notes it paid. @returns what was paid, [] for nothing */
export function earnBook(s) {
    if (!s.index || typeof s.index !== 'object') return [];
    const due = bookDue(s);
    if (!due.length) return due;
    for (const d of due) {
        for (const [pack, n] of Object.entries(d.packs || {})) s.packs[pack] = (s.packs[pack] || 0) + n;
        if (d.dust) s.dust = (s.dust || 0) + d.dust;
    }
    s.book = [...paidOf(s), ...due.map((d) => d.key)];
    return due;
}

/** What a paid key gave, as bookDue says it (for the page's message). */
export function paidInfo(key) {
    if (key.startsWith('family:')) {
        const family = key.slice(7);
        return { key, family, dust: familyDust(family) };
    }
    const [tab, rarity] = key.includes(':') ? key.split(':') : ['', key];
    return { key, tab, rarity, packs: { ...rowReward(tab, rarity)?.packs } };
}

/** Whether a family's page was paid (its crest on the profile). */
export const hasCrest = (s, f) => paidOf(s).includes(familyKey(f));
