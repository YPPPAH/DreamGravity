// The chest: the cards you own, your squad, and your items: packs waiting to be opened, and materials.
import { compassOn, setCompassOn } from '../gifts.js';
import { bootsOn, setBootsOn } from '../boots.js';
import { BOOTS } from '../../game/boots.js';
import { T, RARITY } from '../../data/tuning.js';
import { CARDS } from '../../data/cards.js';
import { uidOf, isMaxLevel, valueOf, isRelic } from '../../game/cards.js';
import { boostOn } from '../../game/event.js';
import { now } from '../platform.js';
import { squadValue } from '../../game/ops.js';
import { h, button, num, icon, duration, setText } from '../dom.js';
import { tr, t as say } from '../../lang/index.js';
import { cardEl, gearEl, overNext } from '../card.js';
import { itemLines } from './event.js';
import { mineView, openCard, chips, chestSearch, chestMatch, chestSearching } from './cards.js';
import { squadScreen } from './squad.js';
import { openPacks, packImg, packName } from './packs.js';
import { pickCard } from './mountains.js';
import { pickOf, PICK_IDS } from '../../game/pickaxes.js';
import { rodOf, ROD_IDS } from '../../game/fishing.js';
import { rodEl } from './fishing.js';
import { isOpen } from '../../game/player.js';
import { featureOn } from '../../data/features.js';

const TABS = { cards: 'chest', squad: 'chest/squad', items: 'chest/items' };
// a relic's switch (kept on this device): whether it is on, turning it, and what its tag says
const RELIC_SWITCH = {
    compass: [compassOn, setCompassOn, (on) => (on ? 'Gift Compass on: the arrow to the nearest gift is shown. Tap to hide it' : 'Gift Compass off. Tap to show the arrow to the nearest gift')],
};
// the Swift Boots' (a treasure card, js/game/boots.js): on the pair worn, under Treasures
const BOOTS_SWITCH = [bootsOn, setBootsOn, (on) => (on ? `Swift Boots on: you walk ${T.boots.walkPct}% faster. Tap to take them off` : 'Swift Boots off. Tap to put them on')];

/** A switch's tag on a card's corner (a relic's, the Swift Boots'): On or Off, turned with a tap, what it does its title. */
function switchTag([isOn, setOn, words]) {
    const label = () => words(isOn());
    const sw = h('button', {
        type: 'button', class: `usable-tag relic-switch ${isOn() ? 'is-on' : ''}`.trim(), 'aria-pressed': String(isOn()), 'aria-label': label(), title: label(),
        onClick: () => {
            setOn(!isOn());
            setText(sw, isOn() ? 'On' : 'Off');
            sw.classList.toggle('is-on', isOn());
            sw.setAttribute('aria-pressed', String(isOn()));
            sw.title = tr(label());
            sw.setAttribute('aria-label', tr(label()));
        },
    }, isOn() ? 'On' : 'Off');
    return sw;
}
const isMaterial = (card) => ['material', 'fish', 'treasure'].includes(CARDS[card.id].kind);      // (fish and treasures lie here too)

/** Hot Cocoa: which creature drinks it. */
function pickCreature(ui, item) {
    const s = ui.store.save;
    const mine = Object.values(s.cards).filter((c) => CARDS[c.id].kind === 'creature' && !isMaxLevel(c)).sort((a, b) => valueOf(b) - valueOf(a));
    if (!mine.length) { ui.toast('None of your creatures can level up.'); return; }
    const close = ui.modal(h('div', { class: 'pick' },
        h('h2', { class: 'head' }, `${T.items[item].name}: for which creature?`),
        overNext(h('div', { class: 'grid' }, mine.map((card) => cardEl(card, {
            onClick: () => {
                close();
                const r = ui.act({ type: 'useItem', item, uid: uidOf(card) });
                if (r) ui.toast(`${CARDS[card.id].name}: +${num(r.result.gain)} XP${r.result.level > r.result.before ? `, level ${r.result.level}!` : ''}`);
            },
        })))),
        button('Cancel', () => close())));
}

/** What a thing to use does, in a sentence or two. */
export function itemText(def) {
    const time = def.ms ? duration(def.ms) : '';
    const again = def.ms ? ` Using another while it runs adds ${time}.` : '';
    // the River's dishes (cooked at its campfire)
    if (def.fishXpPct) return `+${def.fishXpPct}% fishing XP from every catch, for ${time}.${again}`;
    if (def.zone) return `The fishing needle's green zone is ${def.zone} points wider, for ${time}.${again}`;
    if (def.hpPct) return `Your creatures have ${def.hpPct}% more health in every fight, for ${time}.${again}`;
    if (def.autoPct) return `The rod fishing by itself catches ${def.autoPct}% sooner, for ${time}.${again}`;
    if (def.kgTimes) return `Every fish you catch weighs ${def.kgTimes} times as much, and casts on a fishing spot give ${def.runTimes} times its XP, for ${time}.${again}`;
    if (def.healPct) return `Your creatures hit ${def.dmgPct}% harder and heal ${def.healPct}% of their health each turn in every fight, for ${time}.${again}`;
    if (def.dmgPct) return `Your creatures hit ${def.dmgPct}% harder in every fight you start, for ${time}.${again}`;
    if (def.coinPct) return `x${1 + def.coinPct / 100} coins from fights and the Farm, for ${time}.${again}`;
    if (def.xpPct) return `x${1 + def.xpPct / 100} XP from fights and the Farm, for ${time}.${again}`;
    if (def.levels) return `A creature you pick goes up ${def.levels === 1 ? 'a whole level' : `${def.levels} whole levels`} at once.`;
    if (def.farmWins) return `A creature you pick gets the XP of ${def.farmWins} Farm wins at once.`;
    return '';
}

/** A thing to use, opened: its card big, what it does, how long it still runs, and the button to use one. */
function openItem(ui, id) {
    const body = h('div', { class: 'detail' });
    const close = ui.modal(body, { cls: 'sheet--wide' });
    const draw = () => {
        const s = ui.store.save;
        const def = T.items[id];
        const held = s.items?.[id] || 0;
        const t = now();
        const running = def.ms && boostOn(s, id, t);
        body.replaceChildren(
            h('div', { class: 'detail-card' }, gearEl({ id, name: def.name, rarity: def.rarity || 'basic', lines: itemLines(def), count: held ? `x${num(held)}` : '', size: 'full' })),
            h('div', { class: 'detail-text' },
                h('h2', { class: 'head' }, def.name),
                h('p', { class: 'plain' }, itemText(def)),
                running ? h('p', { class: 'plain usable-left' }, `On: ${duration(s.boosts[id].until - t)} left`) : null,
                h('div', { class: 'row' },
                    held ? button(running ? 'Add time' : 'Use', () => {
                        if (!def.ms) { close(); pickCreature(ui, id); return; }
                        if (ui.act({ type: 'useItem', item: id })) { if (ui.store.save.items?.[id] > 0) draw(); else close(); }
                    }, { cls: 'btn--go item-use' }) : null,
                    button('Close', () => close()))));
    };
    draw();
}

/**
 * The things to use (T.items) and the bait: each with how many, what it does, and a button to use one.
 * @returns {{ kind: 'tool'|'relic'|'use'|'bait', name: string, rarity: string, n: number, el: Element }[]}
 */
function usables(ui) {
    const s = ui.store.save;
    const ids = Object.keys(T.items).filter((id) => s.items?.[id] > 0);
    const baits = Object.keys(T.fishing.bait).filter((id) => s.fishing?.bait?.[id] > 0);
    const t = now();
    // things to use, and bait for the Lake: each a card with how many, what can be done with it under it
    const cell = (data, card, ...under) => h('div', { class: 'usable', data }, card, h('div', { class: 'usable-under' }, ...under));
    // (a relic's switch and a bait's choice: a tag on the card's corner, nothing under it)
    const tagged = (data, card, tag) => h('div', { class: 'usable usable--tagged', data }, card, tag);
    const tag = (text, on, onClick, label) => h('button', { type: 'button', class: `usable-tag ${on ? 'is-on' : ''}`.trim(), onClick, 'aria-pressed': String(on), 'aria-label': label, title: label }, text);
    // the tools: every pickaxe and rod owned (js/game/pickaxes.js, js/game/fishing.js), the ones in use first and tagged as
    // the bait on the hook is (the owner, 2026-12-25; all of them owned: 2026-12-31), the others "Owned" as at the
    // blacksmith's and the fishing shop
    const inUse = (name) => h('span', { class: 'usable-tag is-on', title: `${name}: in use` }, 'In use');
    // ("Owned" as the blacksmith says it of a pickaxe, and the fishing shop of a rod)
    const owned = (pick) => h('span', { class: 'usable-tag' }, pick ? say('Owned', null, 'pick') : 'Owned');
    const tool = (data, name, rarity, card, using, tagEl = null) => ({ kind: 'tool', name, rarity, n: 1, first: using,
        el: tagged(data, card, tagEl || (using ? inUse(name) : owned(!!data.pick))) });
    return [
        ...toolsHeld(s).map(({ kind, id, using }) => (kind === 'pick'
            ? tool({ pick: id }, T.pickaxes.tiers[id].name, T.pickaxes.tiers[id].rarity, pickCard(id), using)
            : kind === 'rod' ? tool({ rod: id }, T.fishing.rods[id].name, T.fishing.rods[id].rarity, rodEl(id), using)
                : tool({ otterRod: id }, T.fishing.rods[id].name, T.fishing.rods[id].rarity, rodEl(id), false,
                    h('span', { class: 'usable-tag', title: `The otters fish with a ${T.fishing.rods[id].name}.` }, 'Otters')))),
        ...ids.map((id) => ({ kind: T.items[id].relic ? 'relic' : 'use', name: T.items[id].name, rarity: T.items[id].rarity || 'basic', n: s.items[id], el: (() => {
            const def = T.items[id];
            const running = def.ms && boostOn(s, id, t);
            // (a relic is kept: it works by itself; the compass's arrow can be turned off and on)
            if (def.relic) {
                const card = gearEl({ id, name: def.name, rarity: def.rarity, lines: itemLines(def) });
                if (!RELIC_SWITCH[id]) return h('div', { class: 'usable', data: { item: id } }, card);
                return tagged({ item: id }, card, switchTag(RELIC_SWITCH[id]));
            }
            // (no button under it: pressed, the card opens what it does, and the button to use it is there)
            // (nothing under it either: while one runs, the time left is a tag on its corner)
            return h('div', { class: 'usable usable--tagged', data: { item: id } },
                gearEl({ id, name: def.name, rarity: def.rarity || 'basic', lines: itemLines(def), count: `x${num(s.items[id])}`, onClick: () => openItem(ui, id) }),
                running ? h('span', { class: 'usable-tag is-on usable-tag--time', title: 'Time left' }, duration(s.boosts[id].until - t)) : null);
        })() })),
        // the River's fisher otters (caught on a fishing spot; put to work at the Otter house)
        ...(s.river?.otters || []).map((o) => {
            const O = T.fishing.river.otters[o.rarity];
            const name = `${T.fishing.river.skins[o.skin]} otter`;
            const working = s.river.work?.no === o.no;
            return { kind: 'otter', name, rarity: o.rarity, n: 1, el: h('div', { class: 'usable', data: { otter: o.no } },
                gearEl({ id: `otter-${o.skin}`, name, rarity: o.rarity, lines: [working ? 'At work' : 'Fisher otter', `Basket of ${O.basket}`] })) };
        }),
        // the River's map pieces (from bottles; four make a Treasure Map) and the maps held (dug up at the X)
        ...(s.river?.pieces > 0 ? [{ kind: 'map', name: 'Map piece', rarity: 'uncommon', n: s.river.pieces, el: h('div', { class: 'usable', data: { item: 'map_piece' } },
            gearEl({ id: 'map_piece', name: 'Map piece', rarity: 'uncommon', lines: ['From River bottles', `${s.river.pieces}/${T.fishing.river.map.pieces} for a map`], count: `x${num(s.river.pieces)}` })) }] : []),
        ...(s.river?.maps > 0 ? [{ kind: 'map', name: 'Treasure Map', rarity: 'rare', n: s.river.maps, el: h('div', { class: 'usable', data: { item: 'treasure_map' } },
            gearEl({ id: 'treasure_map', name: 'Treasure Map', rarity: 'rare', lines: ['Dig at the X', 'on the River'], count: `x${num(s.river.maps)}` })) }] : []),
        ...baits.map((id) => ({ kind: 'bait', name: T.fishing.bait[id].name, rarity: T.fishing.bait[id].rarity, n: s.fishing.bait[id], el: (() => {
            const b = T.fishing.bait[id];
            const using = s.fishing.use === id;
            return tagged({ bait: id }, gearEl({ id, name: b.name, rarity: b.rarity, lines: ['Bait', `Rare fish x${b.rare}`], count: `x${num(s.fishing.bait[id])}` }),
                tag(using ? 'In use' : 'Use', using, () => { if (!using) ui.act({ type: 'setBait', bait: id }); },
                    using ? `${b.name} is on the hook` : `Put ${b.name} on the hook`));
        })() })),
    ];
}

/**
 * The tools held, as { kind: 'pick' | 'rod' | 'otterRod', id, using }: the pickaxes once the Mountains are open to the
 * player (the one in use and those before it, made into it: "Owned" at the blacksmith's), the rods once the Lake is (the
 * one in use and the shop's before it, as the fishing shop counts them; a rod built at the mill only while in use), and
 * the otters' rod at the River.
 */
export function toolsHeld(s) {
    const picks = featureOn('mountains') && isOpen(s, 'mountains') ? PICK_IDS.slice(0, PICK_IDS.indexOf(pickOf(s).id) + 1) : [];
    const rod = rodOf(s).id;
    const rods = isOpen(s, 'lake') ? ROD_IDS.slice(0, ROD_IDS.indexOf(rod) + 1).filter((id) => id === rod || !T.fishing.rods[id].built) : [];
    const otters = T.fishing.rods[s.river?.otterRod] ? [s.river.otterRod] : [];
    return [
        ...picks.map((id) => ({ kind: 'pick', id, using: id === pickOf(s).id })),
        ...rods.map((id) => ({ kind: 'rod', id, using: id === rod })),
        ...otters.map((id) => ({ kind: 'otterRod', id, using: false })),
    ];
}

/** How many things the Items tab holds, as its All chip counts them: packs, materials, fish and treasures, things to use,
 *  bait, the River's finds, and the tools (toolsHeld). */
export function itemsHeld(s) {
    const packs = Object.values(s.packs).reduce((a, b) => a + b, 0);
    const materials = Object.values(s.cards).filter(isMaterial).length + Object.values(s.stacks || {}).reduce((a, b) => a + b, 0);
    const usable = Object.values(s.items || {}).reduce((a, b) => a + b, 0) + Object.values(s.fishing?.bait || {}).reduce((a, b) => a + b, 0) + (s.river?.pieces || 0) + (s.river?.maps || 0) + (s.river?.otters?.length || 0);
    return packs + materials + usable + toolsHeld(s).length;
}

// what the Items tab shows (kept between openings): a kind, and an order
const itemsShown = { kind: 'all', sort: 'rarity' };
const ITEM_KINDS = [['tool', 'Tools'], ['pack', 'Packs'], ['treasure', 'Treasures'], ['relic', 'Relics'], ['material', 'Materials'], ['fish', 'Fish'], ['use', 'Boosts'], ['bait', 'Bait'], ['map', 'Maps'], ['otter', 'Otters']];
const ITEM_SORTS = [['rarity', 'Rarity'], ['most', 'Most'], ['name', 'Name']];
const PACK_ORDER = Object.keys(T.packs);
// packs, plainest to rarest (for the Rarity order: the rarest first)
const PACK_RANK = ['materials', 'starter', 'beginner', 'advanced', 'lucky', 'epic', 'mutated', 'mutated_beginner', 'mutated_advanced', 'mutated_epic'];

/**
 * Items: every pack the player holds (press one to open it), the materials and the fish, one stack for
 * each kind with how many (they are all alike), the things to use and the bait, each in a cell of the
 * same grid. Chips over it show one kind only (those held), and order them: rarest, most, or by name.
 */
function itemsView(ui) {
    const s = ui.store.save;
    // fish and materials: a count each (save.stacks); a treasure is numbered and each is its own
    const stacks = [
        ...Object.entries(s.stacks || {}).map(([id, n]) => ({ key: id, card: { id, n: 0, q: {}, xp: 0 }, n })),
        ...Object.values(s.cards).filter(isMaterial).sort((a, b) => a.n - b.n).map((card) => ({ key: uidOf(card), card, n: 1 })),
    ];
    const packCell = (id) => h('button', {
        type: 'button', class: 'held-pack', data: { pack: id }, onClick: () => openPacks(ui, id), 'aria-label': `Open ${packName(id)}, ${s.packs[id]} held`,
    }, packImg(id), h('span', { class: 'held-n' }, `x${s.packs[id]}`), h('span', { class: 'held-name' }, packName(id)));
    const matCell = ({ key, card, n }, id = card.id) => h('button', {
        type: 'button', class: `held-pack held-mat ${n > 1 ? 'is-stack' : ''}`.trim(), data: { card: id }, onClick: () => openCard(ui, key),
        'aria-label': `${CARDS[id].name}, ${isRelic(id) ? 'a relic' : { fish: 'a fish', treasure: 'a treasure' }[CARDS[id].kind] || 'a material'}, ${n} held`,
    }, h('span', { class: 'held-card' }, cardEl(card)), CARDS[id].kind === 'treasure' ? null : h('span', { class: 'held-n' }, `x${n}`));      // (its name is on its card)
    // (the Swift Boots: one pair is worn, the first held (the lowest number), its switch on its corner; the spare pairs,
    // with none, are for trading)
    const worn = Object.values(s.cards).filter((c) => c.id === BOOTS).sort((a, b) => a.n - b.n)[0];
    const cellOf = (x) => (worn && x.key === uidOf(worn)
        ? h('div', { class: 'usable usable--tagged', data: { worn: BOOTS } }, matCell(x), switchTag(BOOTS_SWITCH)) : matCell(x));
    // everything held, as { kind, name, rarity (a pack: its place in the shop), n, el }
    const all = [
        ...PACK_ORDER.filter((id) => s.packs[id] > 0).map((id) => ({ kind: 'pack', name: packName(id), order: PACK_RANK.indexOf(id), n: s.packs[id], el: packCell(id) })),
        // (a relic, a treasure card of another rarity (js/game/cards.js isRelic), under Relics with the Gift Compass)
        ...stacks.map((x) => { const def = CARDS[x.card.id]; return { kind: isRelic(def.id) ? 'relic' : def.kind, name: def.name, rarity: def.rarity, n: x.n, el: cellOf(x) }; }),
        ...usables(ui),
    ];
    if (!all.length) return h('div', { class: 'panel' }, h('p', { class: 'plain' }, 'Packs you buy or win wait here until you open them. Materials are kept here too.'));
    const kinds = ITEM_KINDS.filter(([k]) => all.some((x) => x.kind === k));
    if (itemsShown.kind !== 'all' && !kinds.some(([k]) => k === itemsShown.kind)) itemsShown.kind = 'all';
    const rank = (x) => (x.kind === 'pack' ? 100 + x.order : RARITY[x.rarity]?.order ?? 0);
    const group = (x) => ITEM_KINDS.findIndex(([k]) => k === x.kind);
    const order = {
        rarity: (a, b) => group(a) - group(b) || rank(b) - rank(a) || a.name.localeCompare(b.name),
        most: (a, b) => b.n - a.n || a.name.localeCompare(b.name),
        name: (a, b) => a.name.localeCompare(b.name),
    }[itemsShown.sort];
    const pinned = (a, b) => (b.kind === 'tool') - (a.kind === 'tool') || !!b.first - !!a.first;     // (the tools first, those in use first of all, whatever the order)
    const shown = all.filter((x) => itemsShown.kind === 'all' || x.kind === itemsShown.kind).sort((a, b) => pinned(a, b) || order(a, b));
    const set = (key) => (v) => { itemsShown[key] = v; ui.refresh(); };
    const count = (k) => all.filter((x) => k === 'all' || x.kind === k).reduce((a, x) => a + x.n, 0);
    const label = (k, name) => [name, h('span', { class: 'chip-n' }, num(count(k)))];
    // one grid, every card in it the same size: five across where there is room; drawn again as the search is typed in
    // (the chest's search, the Cards tab's too: js/ui/screens/cards.js chestSearch)
    const list = h('div', { class: 'chest-list' });
    const draw = () => {
        const match = chestMatch(), found = shown.filter((x) => match(x.name));
        list.replaceChildren(found.length ? overNext(h('div', { class: 'held' }, found.map((x) => x.el)))
            : h('p', { class: 'plain' }, chestSearching() ? 'Nothing here matches this search.' : 'Nothing here.'));
    };
    draw();
    return h('div', { class: 'items' },
        h('div', { class: 'filters' },
            chestSearch(draw),
            chips([['all', label('all', 'All')], ...kinds.map(([k, name]) => [k, label(k, name)])], itemsShown.kind, set('kind')),
            chips(ITEM_SORTS, itemsShown.sort, set('sort'))),
        list);
}

export function chestScreen(ui) {
    const s = ui.store.save;
    const tab = TABS[ui.route[1]] ? ui.route[1] : 'cards';
    const cards = Object.values(s.cards);
    const treasures = cards.filter(isMaterial).length;
    const seg = (id, label, n) => h('button', { type: 'button', class: `seg-b ${tab === id ? 'is-on' : ''}`, onClick: () => ui.go(TABS[id]) }, label, h('span', { class: 'seg-n' }, n));
    return {
        el: h('section', { class: 'screen chest' },
            // (no "packs are waiting" panel: the packs are under Items, its count on that tab)
            h('div', { class: 'seg' },
                seg('cards', 'Cards', `${num(cards.length - treasures)} cards`),
                seg('squad', 'Squad', `value ${num(squadValue(s))}`),
                seg('items', 'Items', num(itemsHeld(s)))),
            tab === 'squad' ? squadScreen(ui).el : tab === 'items' ? itemsView(ui) : mineView(ui)),
    };
}
