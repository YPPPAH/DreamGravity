// Cards: the list of what you own (in the chest), the two indexes in the Library (every creature, with
// its golden and rainbow variations; every equipment, blessing and material), a card's details, and feeding.
import { T, RARITY } from '../../data/tuning.js';
import { CARDS, CARD_IDS } from '../../data/cards.js';
import { levelInfo, levelOf, statsOf, bonusPct, qualityOf, statKeys, isPerfect, isMaxLevel, maxLevelOf, hasLevels, hasStats, feedXpOf, valueOf, valueNowOf, coinsOf, exactStatsOf, bestExactOf, unitOf, uidOf, mutationOf, upgradeOf, gotCard, isStack, heldOf, knowsCard } from '../../game/cards.js';
import { kgText } from '../../game/fishing.js';
import { treasureBonuses } from '../../game/event.js';
import { creatureText, attachmentText, familyText } from '../../game/describe.js';
import { feedGain } from '../../game/stages.js';
import { squadUids, squadLinks, teamUids } from '../../game/ops.js';
import { awayUids } from '../../game/expeditions.js';
import { starsOf } from '../../game/magic.js';
import { h, button, icon, pix, num, fill, setText } from '../dom.js';
import { t, tr } from '../../lang/index.js';
import { plainWords } from '../../game/marketsearch.js';
import { cardEl, designEl, socket, bonusText, editionIcon, pickCard, matchTag, markMatch, overNext, stonePick } from '../card.js';
import { elementWheel } from '../elements.js';
import { pips } from './forge.js';
import { POOLS, TREASURES_OF, TIERS, tierName } from '../../game/forage.js';
import { BOOK_TABS, tabIds, tabRarities, rowIds, rowKey, rowReward, familyIds, familyKey, familyDust, FAMILY_IDS, foundOn, paidOf, bookDue } from '../../game/book.js';
import { FAMILIES, FAMILY_OF } from '../../data/families.js';
import { CREST_PLATES } from '../../game/sheet.js';
import { packImg } from './packs.js';
import { dustIcon } from './magic.js';
import { resting } from '../../game/giantrelics.js';
import { restUntil } from '../swaps.js';
import { now } from '../platform.js';
import { STONE, SHARD, stoneLevelOf, stoneMax, stoneTimes, stonePicks, shardInOf } from '../../game/fortune.js';

const view = { element: 'all', kind: 'all', sort: 'value', shown: 60 };
const SORTS = {
    value: ['Value', (a, b) => valueOf(b) - valueOf(a)],
    low: ['Lowest value', (a, b) => valueOf(a) - valueOf(b)],
    quality: ['Quality', (a, b) => qualityOf(b) - qualityOf(a) || valueOf(b) - valueOf(a)],
    level: ['Level', (a, b) => b.xp - a.xp || upgradeOf(b) - upgradeOf(a) || valueOf(b) - valueOf(a)],      // (an item: its +)
    newest: ['Newest', (a, b) => b.at - a.at || b.n - a.n],
};
const INVENTORY_SORTS = ['value', 'quality', 'level', 'newest'];
const elementChips = () => [['all', 'All'], ...T.elements.map((el) => [el, icon(`el-${el}-lg`, T.elementNames[el])])];
const byElement = (view) => (c) => view.element === 'all' || CARDS[c.id].element === view.element;

/**
 * A grid of cards under the inventory's filters (element) and sorts, for a picker: it draws itself again
 * when a chip is pressed. `view` keeps the choice ({ element, sort }) between openings; `el` makes each
 * card; `levelName` is what the Level sort is called ('+' for equipment and blessings). `first(card)`: those
 * it says yes to come before the rest, each part in the sort chosen (a squad picker: those that match its creature).
 * `drawn(list)`: told the cards shown, each time it is drawn (the feed's "Choose spare copies" takes only those).
 */
export function filteredGrid(cards, view, el, { sorts = INVENTORY_SORTS, levelName = 'Level', kinds = null, empty = 'No cards match these filters.', first = null, drawn = null } = {}) {
    const box = h('div', { class: 'filtered' });
    const ahead = (a, b) => (first ? Number(first(b)) - Number(first(a)) : 0);
    const draw = () => {
        const list = cards.filter((c) => byElement(view)(c) && (!kinds || !view.kind || view.kind === 'all' || CARDS[c.id].kind === view.kind)).sort((a, b) => ahead(a, b) || SORTS[view.sort][1](a, b));
        const set = (key) => (value) => { view[key] = value; draw(); };
        fill(box,
            h('div', { class: 'filters' },
                chips(elementChips(), view.element, set('element')),
                kinds ? chips(kinds, view.kind || 'all', set('kind')) : null,
                chips(sorts.map((id) => [id, id === 'level' ? levelName : SORTS[id][0]]), view.sort, set('sort'))),
            list.length ? overNext(h('div', { class: 'grid pick-grid' }, list.map(el))) : h('p', { class: 'plain' }, empty));
        drawn?.(list);
    };
    draw();
    return box;
}
/** Which of two copies of a design is the better one: by value (the rolls, weighed), then by the rolls themselves. */
const betterCopy = (a, b) => valueOf(a) - valueOf(b) || qualityOf(a) - qualityOf(b);

// (fish and treasures have the Lake's own log; materials found in the world, the Library's Materials book)
const ITEMS = CARD_IDS.filter((id) => !['creature', 'fish', 'treasure'].includes(CARDS[id].kind) && !CARDS[id].source);
/** The Library's Materials book: by where they are found, then by tier, and the treasures found there. */
const SOURCES = [['rock', 'Stones'], ['tree', 'Trees'], ['bush', 'Bushes'], ['water', 'Lake']];
const sourceIds = (src) => [...TIERS.flatMap((t) => POOLS[src][t]), ...TREASURES_OF[src]];
export const MATERIAL_IDS = SOURCES.flatMap(([src]) => sourceIds(src));
// kinds that lie in the Items tab, not among the cards: materials, fish, treasures
const LOOSE = new Set(['material', 'fish', 'treasure']);

export function chips(options, current, pick) {
    return h('div', { class: 'chips' }, options.map(([id, label]) =>
        h('button', { type: 'button', class: `chip ${id === current ? 'is-on' : ''}`, 'aria-pressed': String(id === current), onClick: () => pick(id) }, label)));
}

const bookView = { m: '', src: 'rock', fam: FAMILY_IDS[0] };     // which cards the index shows: plain ones (''), a variation or 'family' (its page: fam); the Materials book: a source

/**
 * The Library's index: every creature there is, found or not, a row for each rarity, as the fish log has. The tabs
 * show the same creatures as golden and as rainbow cards: found ones in their colours, the others as outlines. A
 * whole row pays once (js/game/book.js), and so does a whole family page (the Families tab): claimed here, by its
 * Claim button; a tab or family with one to claim wears the alert mark, as the Library and its lectern do outside.
 */
export function bookScreen(ui) {
    const s = ui.store.save;
    if (bookView.m !== 'family' && !BOOK_TABS.includes(bookView.m)) bookView.m = '';
    const got = (tab) => tabIds(tab).filter((id) => foundOn(s, id, tab)).length;
    const tabs = [['', 'Normal'], ...Object.entries(T.mutations).map(([id, m]) => [id, m.name])];
    const whole = FAMILY_IDS.filter((f) => familyIds(f).every((id) => foundOn(s, id, '')));
    const chipN = (id) => (id === 'family' ? `${whole.length}/${FAMILY_IDS.length}` : `${got(id)}/${tabIds(id).length}`);
    const due = bookDue(s);
    const waits = (id) => due.some((d) => (id === 'family' ? d.family : !d.family && d.tab === id));
    return { el: h('section', { class: 'screen cards bookrows' },
        h('div', { class: 'chips index-kinds' }, [...tabs, ['family', 'Families']].map(([id, name]) => h('button', {
            type: 'button', class: `chip chip--kind ${id === bookView.m ? 'is-on' : ''}`.trim(), 'aria-pressed': String(id === bookView.m), data: { mutation: id || 'none' },
            onClick: () => { bookView.m = id; ui.refresh(); },
        }, waits(id) ? waitMark() : null, name, h('span', { class: 'chip-n' }, chipN(id))))),
        bookView.m === 'family' ? familyPage(ui, due) : tabRarities(bookView.m).map((r) => bookRow(ui, bookView.m, r, due))) };
}

/** The alert mark, small, on a tab or a family's chip with something to claim (as over the places: js/ui/places.js). */
const waitMark = () => h('span', { class: 'book-wait strip', title: 'To claim' }, pix('assets/icon/mark-alert.png', ''));

/** A whole row or family page claimed (the move bookClaim, js/game/book.js): its packs to the chest, its Stardust
 * under the top bar's money (js/ui/purse.js). */
function claimReward(ui, kind, id) {
    const r = ui.act({ type: 'bookClaim', kind, id });
    if (!r?.book) return;
    const packs = Object.values(r.book.packs || {}).reduce((a, n) => a + n, 0);
    if (packs) ui.toast(`+${packs} pack${packs > 1 ? 's' : ''} (in the chest)`);
    if (r.book.family) ui.toast(`The ${FAMILIES[r.book.family].name} crest is on your profile`);
    ui.refresh();
}

/** A row's or a page's Claim, while it is whole and not claimed yet. */
const claimButton = (ui, kind, id) => button('Claim', () => claimReward(ui, kind, id), { cls: 'btn--go book-claim' });

/** What a whole row or page gives, as the fish log's sets show it: ticked once given. */
const bookSet = (packs, dust, done) => h('span', { class: `fish-set ${done ? 'is-done' : ''}`.trim(), title: done ? 'Given: every one was found' : 'For finding every one' },
    ...Object.entries(packs || {}).map(([p, n]) => h('span', null, packImg(p, 'fish-set-pack'), n > 1 ? `x${n}` : '')),
    dust ? h('span', null, dustIcon(), ` ${num(dust)}`) : null,
    done ? h('b', { class: 'fish-set-tick' }, '✓') : null);

/** A creature of the index, as the tab shows it (`tab`: '' or a variation). */
function bookCard(ui, id, tab) {
    const s = ui.store.save;
    const n = foundOn(s, id, tab);
    const el = designEl(CARDS[id], { found: n > 0, mutation: tab || null, named: !!s.index[id], note: n ? `x${n}` : '', onClick: n ? () => openDesign(ui, id, tab || null) : null });
    el.dataset.creature = id;
    return el;
}

/** A tab's row of a rarity: its creatures, and what finding every one gives (js/game/book.js), with its Claim once whole. */
function bookRow(ui, tab, r, due) {
    const s = ui.store.save;
    const ids = rowIds(tab, r);
    const set = rowReward(tab, r);
    const key = rowKey(tab, r);
    return h('div', { class: 'fish-row', data: { rarity: r } },
        h('div', { class: 'fish-row-head' },
            h('span', { class: 'odds-tag fish-row-tag', style: { '--c': RARITY[r].colors.tag } }, RARITY[r].name, ` ${ids.filter((id) => foundOn(s, id, tab)).length}/${ids.length}`),
            set ? bookSet(set.packs, 0, paidOf(s).includes(key)) : null,
            due.some((d) => d.key === key) ? claimButton(ui, 'row', key) : null),
        h('div', { class: 'fish-cards' }, ids.map((id) => bookCard(ui, id, tab))));
}

/** The Families tab: a chip for each family, and its page: its creatures, the commonest first, and its Stardust. */
function familyPage(ui, due) {
    const s = ui.store.save;
    if (!FAMILY_IDS.includes(bookView.fam)) bookView.fam = FAMILY_IDS[0];
    const f = bookView.fam;
    const ids = familyIds(f).slice().sort((a, b) => RARITY[CARDS[a].rarity].order - RARITY[CARDS[b].rarity].order);
    const have = (x) => familyIds(x).filter((id) => foundOn(s, id, '')).length;
    const done = paidOf(s).includes(familyKey(f));
    const waits = (x) => due.some((d) => d.family === x);
    const fam = familyText(Object.keys(FAMILY_OF).find((id) => FAMILY_OF[id] === f));
    return h('div', { class: 'book-families' },
        chips(FAMILY_IDS.map((x) => [x, [waits(x) ? waitMark() : null, icon(`crest-${x}`, '', 'book-crest'), FAMILIES[x].name, h('span', { class: 'chip-n' }, `${have(x)}/${familyIds(x).length}`)]]), f, (x) => { bookView.fam = x; ui.refresh(); }),
        h('div', { class: 'fish-row', data: { family: f } },
            h('div', { class: 'fish-row-head' },
                h('span', { class: `book-crest-plate ${done ? 'is-on' : ''}`.trim(), style: { '--plate': CREST_PLATES[f] }, title: done ? 'On your profile' : 'Your profile gets it' }, icon(`crest-${f}`, '')),
                h('span', { class: 'odds-tag fish-row-tag', title: fam ? `Two: ${fam.two} Three: ${fam.three}` : '' }, FAMILIES[f].name, ` ${have(f)}/${ids.length}`),
                bookSet(null, familyDust(f), done),
                waits(f) ? claimButton(ui, 'family', f) : null),
            h('div', { class: 'fish-cards' }, ids.map((id) => bookCard(ui, id, '')))));
}

/** The Library's Materials book (the reading table with materials on it): every material found in the world. */
export function materialBookScreen(ui) {
    return { el: h('section', { class: 'screen cards' }, materialIndex(ui)) };
}

/** Every material found in the world, for one source at a time: a row for each tier, and the treasures. */
function materialIndex(ui) {
    const s = ui.store.save;
    const src = bookView.src;
    const rows = [...TIERS.map((t) => [t, POOLS[src][t]]), ['treasure', TREASURES_OF[src]]].filter(([, ids]) => ids.length);
    return h('div', { class: 'matindex' },
        chips(SOURCES.map(([id, name]) => [id, [name, h('span', { class: 'chip-n' }, `${sourceIds(id).filter((x) => s.index[x]).length}/${sourceIds(id).length}`)]]), src, (id) => { bookView.src = id; ui.refresh(); }),
        rows.map(([tier, ids]) => h('div', { class: 'fish-row', data: { rarity: tier } },
            h('div', { class: 'fish-row-head' },
                h('span', { class: 'odds-tag fish-row-tag', style: { '--c': RARITY[tier].colors.tag } }, tier === 'treasure' ? RARITY[tier].name : tierName(tier), ` ${ids.filter((id) => s.index[id]).length}/${ids.length}`)),
            h('div', { class: 'fish-cards' }, ids.map((id) => {
                const n = s.index[id]?.n || 0;
                const el = designEl(CARDS[id], { found: !!n, named: !!n, note: n ? `x${num(n)}` : '', onClick: n ? () => openDesign(ui, id) : null });
                el.dataset.material = id;
                if (!n) el.classList.add('is-unknown');
                return el;
            })))));
}

/** The Library's other index: every equipment, blessing and material there is, found or not. */
export const forgeBookScreen = (ui) => ({ el: h('section', { class: 'screen cards' }, index(ui, ITEMS)) });

/** The cards that share a squad card's slot, as cardEl wants them. */
const slotCards = (save, link) => (link ? { creature: save.cards[link.creature] || null, equipment: save.cards[link.equipment] || null, blessing: save.cards[link.blessing] || null } : null);

// The chest's search, over its Cards and Items tabs alike, kept while the page is open (the owner's ask, 2027-01-01:
// "a search bar on the chest"). A word matches a name in English or as shown, in any case and without accents.
const chestFind = { q: '' };
/** Whether a name is one the chest's search finds: every word typed is in it. */
export function chestMatch() {
    const words = plainWords(chestFind.q).split(/\s+/).filter(Boolean);
    if (!words.length) return () => true;
    return (name) => { const text = plainWords(`${name} ${tr(name)}`); return words.every((w) => text.includes(w)); };
}
/** Whether the chest's search has something typed in it. */
export const chestSearching = () => !!chestFind.q.trim();
/** The chest's search box: typing in it draws the tab's list again (`draw`), the box left as it is. */
export function chestSearch(draw) {
    const box = h('input', { type: 'search', class: 'chest-search', value: chestFind.q, placeholder: 'Search', 'aria-label': 'Search your chest', autocomplete: 'off', spellcheck: 'false' });
    box.addEventListener('input', () => { chestFind.q = box.value; draw(); });
    return box;
}

/** The cards the player owns, with filters and sorting, and the search over them. The chest shows it. */
export function mineView(ui) {
    const s = ui.store.save;
    const links = squadLinks(s);
    const away = new Set(awayUids(s));
    const kindChips = [['all', 'All'], ['creature', 'Creatures'], ['equipment', 'Equipment'], ['blessing', 'Blessings']];
    // (materials are not listed here: they lie under Items, with the packs)
    if (!kindChips.some(([id]) => id === view.kind)) view.kind = 'all';
    const list = Object.values(s.cards)
        .filter((c) => !LOOSE.has(CARDS[c.id].kind) && byElement(view)(c) && (view.kind === 'all' || CARDS[c.id].kind === view.kind))
        .sort(SORTS[view.sort][1]);
    const set = (key) => (value) => { view[key] = value; view.shown = 60; ui.refresh(); };
    if (!Object.values(s.cards).some((c) => !LOOSE.has(CARDS[c.id].kind))) {
        return h('div', { class: 'panel' }, h('p', { class: 'plain' }, 'You have no cards yet. Packs hold creatures: your first one is a gift, and the shop sells more.'));
    }
    // (the cards drawn again as the search is typed in: the box and the chips stay as they are)
    const cards = h('div', { class: 'chest-list' });
    const draw = () => {
        const match = chestMatch();
        const found = list.filter((c) => match(CARDS[c.id].name));
        cards.replaceChildren(...[
            found.length ? null : h('p', { class: 'plain' }, chestSearching() ? 'No cards match this search.' : 'No cards match these filters.'),
            overNext(h('div', { class: 'grid' }, found.slice(0, view.shown).map((card) => {
                const link = links[uidOf(card)];
                return cardEl(card, { onClick: () => openCard(ui, uidOf(card)), badge: link ? 'Squad' : away.has(uidOf(card)) ? 'Away' : null, links: slotCards(s, link) });
            }))),
            found.length > view.shown ? h('div', { class: 'row row--center' }, button(`Show more (${found.length - view.shown} left)`, () => { view.shown += 60; draw(); })) : null,
        ].filter(Boolean));
    };
    draw();
    return h('div', null,
        h('div', { class: 'filters' },
            chestSearch(() => { view.shown = 60; draw(); }),
            chips(elementChips(), view.element, set('element')),
            chips(kindChips, view.kind, set('kind')),
            chips(INVENTORY_SORTS.map((id) => [id, SORTS[id][0]]), view.sort, set('sort'))),
        cards);
}

/** The designs in `all`, a row per element. With `mutation`, as that variation: found is then "found as a golden card". */
function index(ui, all, { mutation = null } = {}) {
    const s = ui.store.save;
    const times = (id) => (mutation ? s.index[id]?.[mutation] : s.index[id]?.n) || 0;
    // (what the Forge makes is of every element: it has a row of its own, after the four)
    return h('div', { class: 'index' }, [...T.elements, 'any'].map((el) => {
        // rarest first; cards of the same rarity keep the set's order
        const ids = all.filter((id) => CARDS[id].element === el).sort((a, b) => RARITY[CARDS[b].rarity].order - RARITY[CARDS[a].rarity].order);
        if (!ids.length) return null;
        const have = ids.filter(times).length;
        return h('div', { class: 'index-row' },
            h('h2', { class: 'head head--row' }, icon(`el-${el}-lg`, ''), ` ${T.elementNames[el]} `, h('span', { class: 'soft' }, `${have}/${ids.length}`)),
            h('div', { class: 'grid' }, ids.map((id) => {
                const n = times(id);
                return designEl(CARDS[id], { found: n > 0, mutation, named: !!s.index[id], note: n ? `x${n}` : '', onClick: n ? () => openDesign(ui, id, mutation) : null });
            })));
    }));
}

const STAT_ICON = { damage: ['dmg', 'Damage'], health: ['hp', 'Health'] };
const statLabel = (def, key) => (STAT_ICON[key] ? icon(...STAT_ICON[key]) : h('span', { class: 'statchip-word' }, def.short));

const qualityTier = (quality) => (quality >= 100 ? 'max' : quality >= 75 ? 'high' : quality >= 40 ? 'mid' : 'low');

/**
 * One stat of a card, short. "31.4 of 32.0" is the card's own number, to a tenth (it fights with the whole 31), and what the best roll would give
 * at its level; under it, the quality that stat rolled, 0 to 100, as a bar.
 */
function statChip(def, key, value, best, quality, plus = 0) {
    const unit = key === 'power' ? '%' : '';
    const sign = def.kind === 'equipment' ? '+' : '';
    // to a tenth, rounded down as the whole number it fights with is (20.75 shows 20.7 and fights as 20)
    const tenth = (x) => (Math.floor(x * 10 + 1e-6) / 10).toFixed(1);
    return h('div', { class: `statchip statchip--rolled ${tenth(value) === tenth(best) ? 'is-max' : ''}`.trim(), data: { stat: key }, title: `It fights with ${Math.floor(value + 1e-9)}: the tenths only tell rolls apart` },
        h('span', { class: 'statchip-main' }, statLabel(def, key), h('strong', null, `${sign}${tenth(value)}${unit}`), h('span', { class: 'soft' }, `of ${tenth(best)}${unit}`),
            plus > 0 ? h('span', { class: 'statchip-plus', title: 'From what it carries' }, `+${plus}`) : null),
        h('span', { class: `quality quality--${qualityTier(quality)}`, title: `Quality ${quality} of 100: this stat is its base plus ${bonusPct(quality).toFixed(1)}%` },
            h('span', { class: 'quality-word' }, 'Quality'),
            h('span', { class: 'quality-bar' }, h('span', { class: 'quality-fill', style: { width: `${quality}%` } })),
            h('strong', { class: 'quality-n' }, quality)));
}

/** A card's stat chips, as its sheet shows them (each stat to a tenth, of its best, with its quality bar). */
export const statChips = (card) => h('div', { class: 'statchips' }, statKeys(card.id).map((key) => statChip(CARDS[card.id], key, exactStatsOf(card)[key], bestExactOf(card)[key], card.q[key])));

/** A card's qualities, small: for each stat its icon, a bar and the quality, 0 to 100 (the Market's tiles). */
export const qualityBars = (card) => (statKeys(card.id).length
    ? h('div', { class: 'qbars' }, statKeys(card.id).map((key) => h('span', { class: `qbar quality--${qualityTier(card.q[key] ?? 0)}`, title: `${key[0].toUpperCase() + key.slice(1)} quality ${card.q[key] ?? 0} of 100` },
        statLabel(CARDS[card.id], key), h('span', { class: 'quality-bar' }, h('span', { class: 'quality-fill', style: { width: `${card.q[key] ?? 0}%` } })), h('strong', { class: 'quality-n' }, String(card.q[key] ?? 0)))))
    : null);

/** The same for a design in the index, which has a range and no roll. */
function rangeChip(def, key) {
    const [lo, hi] = def.stats[key];
    return h('span', { class: 'statchip' }, statLabel(def, key), h('strong', null, `${def.kind === 'equipment' ? '+' : ''}${lo}-${hi}${key === 'power' ? '%' : ''}`));
}

const rule = (name, tag, text) => h('div', { class: 'rule' },
    h('p', { class: 'rule-head' }, name, h('span', { class: 'rule-tag' }, tag)),
    h('p', { class: 'plain' }, text));

/** The event a card comes from (its edition), with its rosette: a line of the details, or null. */
const editionLine = (def) => (def.edition ? h('p', { class: 'plain soft detail-edition' }, icon(editionIcon(def.edition), '', 'wiki-rosette'), ` ${def.edition} edition`) : null);

/** Where a deep material is dug up (its card's `floor`: the second's own have none), as its page says. */
const DUG_ON = { 2: 'Dug up on the mine\'s second floor', 3: 'Dug up on the mine\'s third floor', 4: 'Dug up on the mine\'s fourth floor',
    5: 'Dug up on the mine\'s fifth floor', 6: 'Dug up on the mine\'s sixth floor' };
/** The Fortune Stone's page (js/game/fortune.js): where it is made, and each step's floor and finds, a chip each, the
 *  card's own step lit. */
function stoneRules(card) {
    const level = card ? stoneLevelOf(card) : 0, pick = stonePick(), own = stonePicks().includes(pick);
    return [h('p', { class: 'plain' }, t('A relic made at the Mountains\' tool shed, and raised there up to +{n}.', { n: stoneMax() })),
        h('p', { class: 'plain' }, t('While you hold it, the rocks you break give their cards more times over, the deeper the floor:')),
        h('div', { class: 'statchips stone-steps' }, T.fortune.steps.map((_, k) => h('span', { class: `statchip ${k + 1 === level ? 'is-on' : ''}`.trim() },
            h('b', null, `+${k + 1}`), ` ${t('Floor {n}', { n: k + 2 })} `, h('strong', null, `x${stoneTimes(k + 1, k + 2, pick)}`)))),
        // (the Adamantite and Orichalcum Pickaxes break rock so fast that the Stone adds less with them: R16-9)
        own ? h('p', { class: 'plain soft' }, t('With your {name}: it breaks rock faster, so the Stone adds less.', { name: T.pickaxes.tiers[pick].name })) : null,
        h('p', { class: 'plain soft' }, t('Floor 1 as it is, and dirt, chests, coins, packs and Mining XP. On a floor past its last step: that step\'s.'))].filter(Boolean);
}
export function rulesText(def, card = null) {
    return [editionLine(def), ...rulesOf(def, card)];
}

function rulesOf(def, card) {
    if (def.id === T.upgrade.charm) return [h('p', { class: 'plain' }, `Used up on an upgrade at the Forge: +${T.upgrade.charmPct}% chance.`)];
    if (def.id === 'geode') {
        const g = T.forage.geode;
        return [h('p', { class: 'plain' }, `Shaken out of a stone, or dug up in the mine. The geode cutter in the Mountains opens it for ${num(T.mining.geodeCut.coins)} coins:`),
            h('p', { class: 'plain' }, `${g.gem}% an Epic gem · ${g.uncommon}% it breaks into an Uncommon stone · ${g.junk}% a common one.`)];
    }
    if (def.id === 'small_geode' && T.mining.geodeCut.small_geode) {
        const c = T.mining.geodeCut.small_geode, g = c.odds;
        return [h('p', { class: 'plain' }, `Given by Mining levels. The geode cutter in the Mountains opens it for ${num(c.coins)} coins:`),
            h('p', { class: 'plain' }, `${g.gem}% an Epic gem · ${g.uncommon}% it breaks into an Uncommon stone · ${g.junk}% a common one.`)];
    }
    // (the Fortune Shard: in every floor's rock, what the tool shed makes the Fortune Stone of: js/game/fortune.js)
    // (words as the lines round it: this function's own `t` is a creature's text, further down)
    if (def.id === SHARD) { const deep = [].concat(T.fortune.shardIn).length;
        return [h('p', { class: 'plain' }, icon(`type-${def.type}`, ''), ` ${T.materialTypes[def.type]}. ${`Found in 1 rock in ${shardInOf(1)} on the mine's floor 1, likelier each floor down: 1 in ${shardInOf(deep)} on floor ${deep} (not dirt or chests)`}.`),
        h('p', { class: 'plain' }, `The tool shed makes the ${CARDS[STONE].name} of it, and raises it.`)]; }
    if (def.made) return [h('p', { class: 'plain' }, icon(`type-${def.type}`, ''), ` ${T.materialTypes[def.type]}. ${{ smelter: 'Made at the Mountains\' smelter', mine: DUG_ON[def.floor || 2] }[def.source] || 'Made at the Plaza\'s Jeweler'}.`)];
    if (def.kind === 'material' && def.wild) {
        const where = { rock: 'Shaken out of stones', tree: 'Shaken out of trees', bush: 'Shaken out of bushes', water: 'Fished up at the Lake', river: 'Fished up at the River' }[def.source];
        return [h('p', { class: 'plain' }, icon(`type-${def.type}`, ''), ` ${T.materialTypes[def.type]}. ${where}.`)];
    }
    if (def.kind === 'material') return [h('p', { class: 'plain' }, 'A crafting material. The Forge makes things of it.')];
    if (def.kind === 'fish') return [h('p', { class: 'plain' }, `A fish from the ${def.water === 'river' ? 'River' : 'Lake'}. It sells for ${def.price} coins.`)];
    if (def.id === STONE) return stoneRules(card);
    if (def.kind === 'treasure') {
        const b = treasureBonuses()[def.id] || {};
        const gives = b.coinPct ? `${b.coinPct}% more coins from fights and the Farm` : b.xpPct ? `${b.xpPct}% more XP from fights and the Farm`
            : b.rarePct ? `${b.rarePct}% more chance of rarer fish at the Lake` : b.dmgPct ? `${b.dmgPct}% more damage in every fight`
                : b.sellPct ? `${b.sellPct}% more coins for fish sold` : b.foragePct ? `${b.foragePct}% more chance of rarer things shaken out`
                    : b.hpPct ? `${b.hpPct}% more health for your creatures` : b.autoPct ? `the rod fishing by itself catches ${b.autoPct}% faster`
                        // (the mine's: js/game/minetreasure.js)
                        : b.fortunePct ? `${b.fortunePct}% chance of extra drops from each rock you break` : b.mineXpPct ? `${b.mineXpPct}% more Mining XP`
                            // (the Swift Boots, one pair worn however many are held: js/game/boots.js)
                            : b.walkPct ? `you walk ${b.walkPct}% faster`
                                // (the deep floors' relics: js/game/relics.js)
                                : b.oreSee ? `ore within ${b.oreSee} cells of you shows through the rock in the mine` : b.swingPct ? `your swings count ${b.swingPct}% more in the mine`
                                    : b.tipHard ? `you can dig rock up to ${b.tipHard} harder than your pickaxe, at a quarter of the pace` : b.gateMap ? 'today\'s way down is marked on every floor of the mine'
                                        : b.orderPct ? `orders on the board pay ${b.orderPct}% more coins` : b.chestSee ? `chests and your treasures within ${b.chestSee} cells of you show through the rock`
                                            : b.geodePct ? `1 rock in ${Math.round(100 / b.geodePct)} you break holds a Geode too` 
                                // (the Giant's relics: js/game/giantrelics.js)
                                : b.slayPct ? `your creatures deal ${b.slayPct}% more damage to a foe with more health than they have (Giantslayer)`
                                    : b.endure ? 'once a fight, the first of your creatures to be knocked out lives through that blow, with 1 health left (Endure)'
                                        : b.shockPct ? `when one of your creatures knocks out a foe, rocks fall on every other foe, ${b.shockPct}% of its damage each, and a foe they knock out brings down more (Aftershock)`
                                            : b.thornPct ? `whoever hits one of your creatures takes ${b.thornPct}% of its damage back (Thorns)`
                                                : b.hornPct ? `as every fight starts, your whole squad deals ${b.hornPct}% more damage for ${T.giantRelics.hornTurns} turns (Battle cry)`
                                                    : b.quake ? 'as every fight starts, one foe at random skips its first turn (Quake)'
                                                        : b.swings ? 'one more swing at the Giant every day'
                                                            : b.giantPayPct ? `the Giant's letter pays ${b.giantPayPct}% more coins and Stardust, and a gold crown floats over your head on every map, for everybody to see`
                                                                : b.merchantPct ? `every travelling merchant's trade asks ${b.merchantPct}% less`
                                                                : `your creatures heal ${b.healPct}% of their health every turn`;
        // (the Lake's and the River's are fished up, the mine's dug up; the others shaken out of a stone, a tree or a bush)
        const fished = def.source === 'water' || def.source === 'river';
        const from = { rock: 'a stone', tree: 'a tree', bush: 'a bush' }[def.source];
        const told = { water: 'A treasure fished up from the Lake.', river: 'A treasure fished up from the River.', mine: 'A treasure dug up in the mine.',
            chest: 'A relic found in a chest in the mine.', giant: 'A relic the Giant dropped as it fell.', merchant: 'A treasure the Curio Dealer trades, now and then.' }[def.source] || `A treasure shaken out of ${from}.`;
        return [card?.by ? h('p', { class: 'plain treasure-by' }, fished ? 'Fished up by ' : 'Found by ', h('b', { translate: 'no' }, card.by)) : null,
            h('p', { class: 'plain' }, told),
            h('p', { class: 'plain' }, `While you hold one: ${gives}.`)];
    }
    if (def.kind !== 'creature') {
        return [
            def.kind === 'blessing' ? h('p', { class: 'plain' }, attachmentText(def, card)) : null,     // an equipment's numbers say it all
            // (the match tag, as an equipment or blessing on a creature of its element wears it: js/ui/card.js matchTag)
            h('p', { class: 'plain soft' }, h('span', { class: 'match-tag match-tag--inline', title: 'Counts this much more on a creature of its own element' }, `x${T.attach.matchPct / 100}`), ' on ', icon(`el-${def.element}-lg`, T.elementNames[def.element]), def.element === 'any' ? ' every creature.' : ' creatures.'),
        ];
    }
    const t = creatureText(def);
    const fam = familyText(def.id);
    return [
        rule(t.ability.name, `every ${t.ability.cost} turns`, t.ability.text),
        t.passive ? rule(t.passive.name, 'always on', t.passive.text) : null,
        fam ? rule(`${fam.name} family`, 'two or three in a squad', `Two: ${fam.two} Three: ${fam.three}`) : null,
        elementWheel(def.element),
    ];
}

const STATS = ['damage', 'health', 'power'];

function openDesign(ui, id, mutation = null) {
    const def = CARDS[id];
    const ix = ui.store.save.index[id];
    const m = mutation ? T.mutations[mutation] : null;
    const n = m ? ix[mutation] : ix.n;
    const close = ui.modal(h('div', { class: 'detail' },
        h('div', { class: 'detail-card' }, designEl(def, { size: 'full', mutation, note: `x${n}` })),
        h('div', { class: 'detail-text' },
            h('h2', { class: 'head' }, m ? t('{mutation} {name}', { mutation: m.name, name: def.name }) : def.name),
            h('p', { class: 'plain soft' }, m ? `Found ${num(n)}. Its stats count x${m.statPct / 100}.` : def.kind === 'material' ? `Found ${num(n)}.` : `Found ${num(n)}. Best value ${num(ix.best)}.`),
            h('div', { class: 'statchips' }, STATS.map((key) => (def.stats[key] ? rangeChip(def, key) : null))),
            ...rulesText(def),
            h('div', { class: 'row' }, button('Close', () => close(), { cls: 'btn--go' })))),
    { cls: 'sheet--wide' });
}

/** A card's sheet: `uid` a card held, or the id of a fish or material held (a count: isStack). */
export function openCard(ui, uid) {
    const body = h('div', { class: 'detail' });
    const close = ui.modal(body, { cls: 'sheet--wide' });
    const draw = () => {
        const s = ui.store.save;
        const stack = isStack(uid) ? heldOf(s, uid) : 0;
        // (a fish or material: shown even with none held, as one a shop asks for)
        const card = isStack(uid) && CARDS[uid] ? { id: uid, n: 0, q: {}, xp: 0 } : s.cards[uid];
        if (!card) { close(); return; }
        const def = CARDS[card.id];
        if (!hasStats(card)) {                               // a material: nothing to level, carry or feed
            const heaviest = def.kind === 'fish' ? s.index[def.id]?.g : 0;
            fill(body,
                h('div', { class: 'detail-card' }, cardEl(card, { size: 'full' })),
                h('div', { class: 'detail-text' },
                    h('h2', { class: 'head' }, def.name),
                    h('p', { class: 'worth' }, h('span', { class: 'worth-coins', title: 'Worth in coins, for the market' }, icon('coin', 'Coins'), ' ', h('strong', null, num(coinsOf(card)))),
                        stack ? h('span', { class: 'worth-held' }, ` · ${num(stack)} held`) : null),
                    heaviest ? h('p', { class: 'plain' }, `Your heaviest: ${kgText(heaviest)}`) : null,
                    ...rulesText(def, card),
                    // (a Giant's relic that came by a trade lately: when it can go again, js/game/giantrelics.js)
                    resting(card, now()) ? h('p', { class: 'plain soft lock-note' }, restUntil(card)) : null,
                    artVote(ui, def, draw),
                    h('div', { class: 'row' },
                        button('Close', () => close(), { cls: 'btn--go' }))));
            return;
        }
        const lv = levelInfo(card.xp);
        const stats = statsOf(card);
        const exact = exactStatsOf(card), bestExact = bestExactOf(card);       // (to a tenth on the stat chips)
        const role = { creature: 'c', equipment: 'e', blessing: 'b' }[def.kind];
        const link = squadLinks(s)[uid] || null;
        const isAway = awayUids(s).includes(uid);
        const mates = slotCards(s, link);
        // what the creature gains from the equipment it carries
        const unit = def.kind === 'creature' && mates ? unitOf(card, mates.equipment, mates.blessing) : null;
        const plus = unit ? { damage: unit.dmg - stats.damage, health: unit.maxHp - stats.health } : {};
        // another card in the same slot: a picture, its name, and a press to look at it; `tag`, the match tag when the
        // equipment or blessing is of the creature's element (as on the Squad tab: the line under it then has no x1.5)
        const mate = (kind, sub, tag) => {
            const other = mates[kind];
            return h(other ? 'button' : 'div', { class: `carry-item ${other ? '' : 'is-empty'}`.trim(), type: other ? 'button' : null, onClick: other ? () => { close(); openCard(ui, uidOf(other)); } : null },
                socket(other, kind),
                h('span', { class: 'carry-text' },
                    h('span', { class: 'carry-name' }, other ? CARDS[other.id].name : `No ${kind}`, other ? tag(other) : null),
                    other ? h('span', { class: 'carry-sub' }, sub(other)) : null));
        };
        const carry = !link ? null
            : def.kind === 'creature' ? ['equipment', 'blessing'].map((k) => mate(k, (c) => bonusText(c, card, { mark: false }), (c) => matchTag(c, card, { inline: true })))
                : [mate('creature', (c) => `LV ${levelOf(c.xp)}, ${bonusText(card, c, { mark: false })}`, (c) => matchTag(card, c, { inline: true }))];
        fill(body,
            // (an equipment or blessing carried by a creature of its element wears the match tag on its card too)
            h('div', { class: 'detail-card' }, def.kind === 'creature' || !mates ? cardEl(card, { size: 'full', links: mates }) : markMatch(cardEl(card, { size: 'full', links: mates }), card, mates.creature)),
            h('div', { class: 'detail-text' },
                h('h2', { class: 'head' }, def.name),
                // what it is worth: its value (its rolls and rarity) and in coins, for the market (also its level and mutation)
                h('p', { class: 'worth' },
                    h('span', { class: 'worth-value', title: 'Value: from its stat qualities, mutation and rarity' }, 'Value ', h('strong', null, num(valueOf(card)))),
                    // and the value at its level (a creature) or with its upgrades (an item), when that is more
                    valueNowOf(card) !== valueOf(card) ? h('span', { class: 'worth-value worth-now', title: 'Value with its stats as they are now' },
                        `at ${hasLevels(card) ? `LV ${lv.level}` : `+${upgradeOf(card)}`} `, h('strong', null, num(valueNowOf(card)))) : null,
                    h('span', { class: 'worth-coins', title: 'Worth in coins, for the market: from its level, stat qualities, mutation and rarity' }, icon('coin', 'Coins'), ' ', h('strong', null, num(coinsOf(card))))),
                // a creature levels by XP; an equipment or blessing is upgraded at the Forge, +1 to +10
                hasLevels(card) ? h('div', { class: 'xpline' },
                    h('span', { class: 'xpline-lv' }, `LV ${lv.level}`),
                    h('div', { class: 'xp-bar' }, h('div', { class: 'xp-fill', style: { width: isMaxLevel(card) ? '100%' : `${Math.round(lv.into * 100 / lv.need)}%` } })),
                    h('span', { class: 'xpline-n' }, isMaxLevel(card) ? 'Max level' : `${num(lv.into)}/${num(lv.need)} XP`))
                    : h('div', { class: 'xpline xpline-up', title: 'Upgraded at the Forge' },
                        h('span', { class: 'xpline-lv' }, `+${upgradeOf(card)}`), pips(upgradeOf(card)), h('span', { class: 'xpline-n' }, '🔨 Forge')),
                h('div', { class: 'statchips' }, statKeys(card.id).map((key) => statChip(def, key, exact[key], bestExact[key], card.q[key], plus[key] || 0))),
                ...rulesText(def, card),
                mutationOf(card) ? h('p', { class: 'perfect-note', data: { mutation: card.m } }, `${mutationOf(card).name}: stats x${mutationOf(card).statPct / 100}`) : null,
                isPerfect(card) ? h('p', { class: 'perfect-note' }, `A perfect card: quality 100${statKeys(card.id).length > 1 ? ' on every stat' : ''}.`) : null,
                // where the card is, when it is somewhere: out, or in the squad with what shares its slot. (A card
                // that is neither has nothing here: it is put in the squad on the Squad tab.)
                isAway || link ? h('h3', { class: 'head head--small' }, isAway ? 'Out on an expedition' : `In your squad, slot ${link.slot + 1}`) : null,
                carry ? h('div', { class: 'carry' }, carry) : null,
                link && !isAway ? h('div', { class: 'row row--wrap' }, button('Take out', () => { if (ui.act({ type: 'setSquad', slot: link.slot, role, uid: null })) draw(); })) : null,
                card.lock ? h('p', { class: 'plain soft lock-note' }, 'Locked: it cannot be fed, smelted, sold or used at the Forge.') : null,
                artVote(ui, def, draw),
                h('div', { class: 'row row--wrap' },
                    hasLevels(card) ? button('Feed cards to it', () => openFeed(ui, uid, draw)) : null,
                    button(card.lock ? 'Unlock' : 'Lock', () => { if (ui.act({ type: 'lockCard', uid, on: !card.lock })) draw(); }, { cls: `btn-lock ${card.lock ? 'is-on' : ''}`.trim() }),
                    button('Close', () => close(), { cls: 'btn--go' }))));
    };
    draw();
}

/**
 * Another player's card (on their profile, js/ui/profile.js): its sheet to look at only, with nothing to do to it.
 * `links`: a creature's equipment and blessing, { equipment, blessing }, when it is in their squad.
 */
export function lookCard(ui, card, links = null) {
    const def = CARDS[card.id];
    if (!def) return;
    const lv = levelInfo(card.xp);
    const unit = def.kind === 'creature' && links ? unitOf(card, links.equipment, links.blessing) : null;
    const stats = statsOf(card);
    const plus = unit ? { damage: unit.dmg - stats.damage, health: unit.maxHp - stats.health } : {};
    const exact = hasStats(card) ? exactStatsOf(card) : {}, bestExact = hasStats(card) ? bestExactOf(card) : {};
    let close = null;
    close = ui.modal(h('div', { class: 'detail' },
        h('div', { class: 'detail-card' }, cardEl(card, { size: 'full', links: unit ? { creature: card, ...links } : null })),
        h('div', { class: 'detail-text' },
            h('h2', { class: 'head' }, def.name),
            h('p', { class: 'worth' },
                hasStats(card) ? h('span', { class: 'worth-value', title: 'Value: from its stat qualities, mutation and rarity' }, 'Value ', h('strong', null, num(valueOf(card)))) : null,
                h('span', { class: 'worth-coins', title: 'Worth in coins, for the market' }, icon('coin', 'Coins'), ' ', h('strong', null, num(coinsOf(card))))),
            !hasStats(card) ? null : hasLevels(card)
                ? h('div', { class: 'xpline' }, h('span', { class: 'xpline-lv' }, `LV ${lv.level}`),
                    h('div', { class: 'xp-bar' }, h('div', { class: 'xp-fill', style: { width: isMaxLevel(card) ? '100%' : `${Math.round(lv.into * 100 / lv.need)}%` } })),
                    h('span', { class: 'xpline-n' }, isMaxLevel(card) ? 'Max level' : `${num(lv.into)}/${num(lv.need)} XP`))
                : h('div', { class: 'xpline xpline-up', title: 'Upgraded at the Forge' }, h('span', { class: 'xpline-lv' }, `+${upgradeOf(card)}`), pips(upgradeOf(card))),
            hasStats(card) ? h('div', { class: 'statchips' }, statKeys(card.id).map((key) => statChip(def, key, exact[key], bestExact[key], card.q[key], plus[key] || 0))) : null,
            ...rulesText(def, card),
            mutationOf(card) ? h('p', { class: 'perfect-note', data: { mutation: card.m } }, `${mutationOf(card).name}: stats x${mutationOf(card).statPct / 100}`) : null,
            hasStats(card) && isPerfect(card) ? h('p', { class: 'perfect-note' }, `A perfect card: quality 100${statKeys(card.id).length > 1 ? ' on every stat' : ''}.`) : null,
            h('div', { class: 'row' }, button('Close', () => close(), { cls: 'btn--go' })))),
    { cls: 'sheet--wide' });
}

/**
 * Does the player like this card's picture? A like or a dislike (pressed again: taken back), kept in the save and
 * counted for the owner's stats page (server/record.js, art.up / art.down).
 */
function artVote(ui, def, draw) {
    const s = ui.store.save;
    if (!knowsCard(s, def.id)) return null;
    const mine = s.artVotes?.[def.id] || 0;
    const vote = (v) => { if (ui.act({ type: 'rateArt', card: def.id, vote: mine === v ? 0 : v })) draw(); };
    const pick = (v, face, label) => h('button', { type: 'button', class: `art-vote-btn ${mine === v ? 'is-on' : ''}`.trim(), title: label, 'aria-label': label, 'aria-pressed': String(mine === v), onClick: () => vote(v) }, face);
    return h('div', { class: 'art-vote' },
        h('span', { class: 'art-vote-q' }, 'Do you like the picture?'),
        pick(1, 'Yes', 'I like the picture'),
        pick(-1, 'No', 'I do not like the picture'));
}

// The feed window's filters, as the chest's card list has them (kept between openings): the cheapest first
const feedView = { element: 'all', kind: 'all', sort: 'low' };
const FEED_KINDS = [['all', 'All'], ['creature', 'Creatures'], ['equipment', 'Equipment'], ['blessing', 'Blessings']];
const FEED_SORTS = ['low', 'quality', 'level', 'newest'];

function openFeed(ui, targetUid, after) {
    const s = ui.store.save;
    const target = s.cards[targetUid];
    const busy = new Set([...teamUids(s), ...awayUids(s)]);          // in any team, the one in use or another
    const gainOf = (c) => feedGain(c, s.progress.cleared);
    // (materials are kept for crafting: they are not food)
    const list = Object.values(s.cards).filter((c) => uidOf(c) !== targetUid && !busy.has(uidOf(c)) && hasStats(c) && !c.lock);
    const chosen = new Set();
    // a spare copy is any copy that is not the best one of its design
    const best = {};
    for (const [uid, c] of Object.entries(s.cards)) {
        if (!best[c.id] || betterCopy(c, s.cards[best[c.id]]) > 0) best[c.id] = uid;
    }
    // (a creature with stars is never picked by the shortcut: its stars were paid for; only the cards the filters
    // show are: those hidden stay as they are)
    let shown = list;
    const spare = () => shown.filter((c) => best[c.id] !== uidOf(c) && !starsOf(c)).map(uidOf);
    const summary = h('p', { class: 'plain' });
    const go = button('Feed', () => feed(), { cls: 'btn--go', disabled: true });
    const spareBtn = button(`Choose spare copies (${spare().length})`, () => { spare().forEach((uid) => chosen.add(uid)); update(); });
    let grid = null;
    const update = () => {
        const gain = [...chosen].reduce((sum, uid) => sum + gainOf(s.cards[uid]), 0);
        const after2 = levelOf(target.xp + gain);
        setText(summary, chosen.size
            ? `${chosen.size} chosen: +${num(gain)} XP. ${CARDS[target.id].name} goes from level ${levelOf(target.xp)} to ${after2}.`
            : 'Each card gives the XP shown beside it. Fed cards are gone for good.');
        go.disabled = !chosen.size;
        setText(go, chosen.size ? `Feed ${chosen.size}` : 'Feed');
        const n = spare().length;
        spareBtn.hidden = !n;
        setText(spareBtn, `Choose spare copies (${n})`);
        for (const el of grid?.querySelectorAll('.pick-card[data-uid]') || []) { el.classList.toggle('is-on', chosen.has(el.dataset.uid)); el.setAttribute('aria-pressed', String(chosen.has(el.dataset.uid))); }
    };
    const toggle = (uid) => { if (chosen.has(uid)) chosen.delete(uid); else chosen.add(uid); update(); };
    // each card with the XP it gives on its corner, under the chest's filters
    grid = list.length ? filteredGrid(list, feedView, (c) => pickCard(c, { tag: `+${num(gainOf(c))} XP`, uid: uidOf(c), on: chosen.has(uidOf(c)), onClick: () => toggle(uidOf(c)) }),
        { kinds: FEED_KINDS, sorts: FEED_SORTS, drawn: (cards) => { shown = cards; if (grid) update(); } }) : null;
    async function feed() {
        const yes = await ui.confirm(`Feed ${chosen.size} ${chosen.size === 1 ? 'card' : 'cards'} to ${CARDS[target.id].name}? They are gone for good.`, 'Feed them');
        if (!yes) return;
        // a creature with stars may be fed, but only after a second word naming it (its stars go with it)
        const starred = [...chosen].map((uid) => s.cards[uid]).filter((c) => c && starsOf(c));
        if (starred.length) {
            const stars = (c) => `${starsOf(c)} ${starsOf(c) === 1 ? 'star' : 'stars'}`;
            const one = starred.length === 1;
            const said = one ? `${CARDS[starred[0].id].name} has ${stars(starred[0])}.` : `${starred.map((c) => `${CARDS[c.id].name} (${stars(c)})`).join(', ')} have stars.`;
            const sure = await ui.confirm(`${said} Feed ${one ? 'it' : 'them'} anyway? The stars are gone for good too.`, 'Feed anyway', one ? 'Keep it' : 'Keep them');
            if (!sure) return;
        }
        const r = ui.act({ type: 'feed', target: targetUid, fodder: [...chosen] });
        if (!r) return;
        close();
        ui.toast(r.level > r.before ? `${CARDS[target.id].name} is now level ${r.level}.` : `${CARDS[target.id].name} gained ${num(r.gain)} XP.`);
        after();
    }
    const close = ui.modal(h('div', { class: 'feed' },
        h('h2', { class: 'head' }, `Feed ${CARDS[target.id].name}`),
        summary,
        list.length ? null : h('p', { class: 'plain' }, 'You have no spare cards. Cards in a team or on an expedition cannot be fed.'),
        h('div', { class: 'row row--wrap' },
            spareBtn,
            list.length ? button('Choose none', () => { chosen.clear(); update(); }, { cls: 'btn--quiet' }) : null),
        grid,
        h('div', { class: 'row' }, button('Cancel', () => close()), go)),
    { cls: 'sheet--wide' });
    update();
}
