// A card's uses and drops in its box on the stats page (admin/cards.js infoBox), drawn: a row of pictures for each (the
// place, what goes in, what comes out, how often) with a few words; and a pack's own sources as small chips, under the
// pack in Drop chances (packCameFrom). What
// there is comes from the game itself (js/game/uses.js); this file only knows the pictures.
import { T } from '../js/data/tuning.js';
import { CARDS } from '../js/data/cards.js';
import { usesOf, dropsOf, packFrom, rarityName, mealName } from '../js/game/uses.js';
import { KIT_NAMES } from '../js/game/minework.js';
import { TIER, empty, esc, num } from './view.js';

// each place's picture (assets/<it>.png): its building on the Plaza, its corner of a work window, or its mark on a map
const PICS = {
    forge: 'world/forge', anvil: 'smithy/work/anvil-1', grind: 'smithy/work/grind-0', furnace: 'smithy/work/forge-1', magic: 'plaza/magicshop',
    jeweler: 'plaza/jeweler', campfire: 'riverwork/campfire-1', shed: 'riverwork/dryshed-1', petfood: 'plaza/petshop', geode: 'art/geode',
    hut: 'river/fisherhut-1', fishshop: 'lake/fishshop', museum: 'plaza/museum', wish: 'icon/people', feed: 'icon/xp',
    'shake.tree': 'world/wood-tree-0', 'shake.bush': 'world/wood-bush-0', 'shake.rock': 'world/wood-rock', firefly: 'icon/moon', moonleaf: 'art/moonleaf',
    'fish.lake': 'map/lake', 'fish.river': 'map/river', fishing: 'icon/rod', run: 'map/river', otters: 'river/otterhouse', dam: 'river/dam', chest: 'river/chest',
    bottle: 'icon/bottle', forest: 'map/forest', 'forest.night': 'map/forest', boss: 'icon/elder', pet: 'icon/heart', trip: 'world/signpost', night: 'plaza/nightshop-open',
    event: 'plaza/eventshop', 'track.fishing': 'icon/fxp', 'track.player': 'icon/pxp', 'track.mining': 'icon/mxp', 'geode.small': 'art/small_geode', start: 'icon/star', shop: 'world/cottage', cave: 'world/cave',
    daily: 'cave/sign', advent: 'icon/gift-0', 'log.lake': 'map/lake', 'log.river': 'map/river', book: 'plaza/library', giant: 'map/giant',
    boards: 'boards/medal-1', deep: 'cave/deepmat', luck: 'icon/luck', wheel: 'plaza/casino', gift: 'icon/gift-0',
    workshop: 'river/workshop',
    mine: 'mountains/entrance', vein: 'mine/vein-0', smelter: 'mountains/smelter', toolshed: 'mountains/toolshed', orders: 'mountains/orderboard', cart: 'mountains/scrapcart',
};
// (the places of a kind: a merchant's cart, a town project's lot when built, a town mark's medal, a townsperson's "!")
const picOf = (at) => PICS[at] || (at.startsWith('merchant.') ? `merchant/${at.slice(9)}` : at.startsWith('town.') ? `plaza/town-${at.slice(5)}-3` : at.startsWith('mark.') ? `town/mark-${at.slice(5)}` : at.startsWith('folk.') ? 'folk/mark-ask' : 'icon/star');
const img = (src, cls, name = '') => `<img class="${cls}" src="assets/${src}.png" alt="${esc(name)}"${name ? ` title="${esc(name)}"` : ''} loading="lazy">`;
/** A row's own picture: its pack, or its place (the name is written beside it). */
const placePic = (r) => (r.pack ? img(`pack/${r.pack}`, 'pl pk') : img(picOf(r.at), `pl${picOf(r.at).startsWith('icon/') ? ' tiny' : ''}`));
const icon = (name, title = '') => img(`icon/${name}`, 'ic', title);
const color = (r) => TIER[r === 'junk' ? 'common' : r] || '#b4b9d8';
const many = (n) => (n == null || n === 1 ? '' : `<em>${Array.isArray(n) ? n.join('–') : num(n)}</em>`);
const UP_PICS = { shed: 'dryshed', campfire: 'campfire' };

/** One thing that goes in or comes out (js/game/uses.js says which shapes there are): its picture, how many, and with
 *  `words` its name. Every picture tells its name to a pointer resting on it. */
function thing(x, words = false) {
    const named = (pic, name) => `${pic}${many(x.n)}${words ? ` <span>${esc(name)}</span>` : ''}`;
    if (x.card) return named(img(`art/${x.card}`, 'th', CARDS[x.card].name), CARDS[x.card].name);
    if (x.item) return named(img(`art/gear-${x.item}`, 'th', T.items[x.item].name), T.items[x.item].name);
    if (x.pack) return named(img(`pack/${x.pack}`, 'th pk', T.packs[x.pack].name), T.packs[x.pack].name);
    if (x.meal) return named(img(`petshop/bowl-${x.meal}`, 'th meal', mealName(x.meal)), mealName(x.meal));
    if (x.bait) return named(img(`art/gear-${x.bait}`, 'th', T.fishing.bait[x.bait].name), T.fishing.bait[x.bait].name);
    if (x.fish) { const name = `any ${rarityName(x.fish)} ${x.water === 'river' ? 'River ' : ''}fish`; return named(`<span class="any" style="--t:${color(x.fish)}">${img('art/gear-anyfish', 'th', name)}</span>`, name); }
    if (x.mat) { const name = `any ${rarityName(x.mat)} find`; return named(`<span class="any q" style="--t:${color(x.mat)}" title="${esc(name)}">?</span>`, name); }
    if (x.up) return named(img(`riverwork/${UP_PICS[x.of]}-${x.up + 1}`, 'th', `Upgrade ${x.up}`), `Upgrade ${x.up}`);
    if (x.kit) return named(img(`mine/kit-${x.kit}`, 'th', KIT_NAMES[x.kit]), KIT_NAMES[x.kit]);
    if (x.rod) return named(img(`art/gear-${x.rod}`, 'th', T.fishing.rods[x.rod].name), T.fishing.rods[x.rod].name);
    if (x.part) return named(img(`art/gear-${x.part}`, 'th', T.fishing.river.parts[x.part]), T.fishing.river.parts[x.part]);
    if (x.mystery) return named(`${icon('pack', 'A mystery pack')}?`, 'a mystery pack');
    if (x.gift) return named(icon('gift-0', 'A gift (what gives each card lists them)'), 'a gift');
    // (a townsperson's request: some of their other things, those held least; the first few drawn, the rest counted)
    if (x.least) {
        const says = `Some of these, those the player holds least of: ${x.least.map((id) => CARDS[id]?.name || id).join(', ')}`;
        return named(`<span class="amt" title="${esc(says)}">${x.least.slice(0, 3).map((id) => img(`art/${id}`, 'th', CARDS[id]?.name)).join('')}${x.least.length > 3 ? `+${x.least.length - 3}` : ''}</span>`, 'those held least');
    }
    const amount = (pic, n, more = '') => `<span class="amt">${pic}${num(n)}${x.more ? '+' : ''}${more}</span>`;
    if (x.coins != null) return amount(icon('coin', 'Coins'), x.coins, x.each ? ' each' : '');
    if (x.dust != null) return amount('<i class="dust" title="Stardust"></i>', x.dust);
    if (x.flakes != null) return amount(icon('flake', x.currency), x.flakes);
    if (x.xp != null) return amount(icon('xp', 'XP'), x.xp);
    if (x.finds) return `<span class="amt">${x.finds} finds</span>`;
    if (x.star) return `<span class="amt">${icon('star', 'A star')}a star</span>`;
    if (x.reroll) return `<span class="amt">${icon('kind-equipment', 'Equipment')}<i class="sw" style="background:${color(x.reroll)}"></i>re-rolled</span>`;
    if (x.gear) {
        const kinds = `${(x.elements || []).map((e) => icon(`el-${e}`, T.elementNames[e])).join('')}${icon(`kind-${x.gear}`, x.gear === 'blessing' ? 'Blessings' : 'Equipment')}`;
        return `<span class="amt">${kinds}${x.charm ? `+${x.charm}%` : '+1'}</span>`;
    }
    return '';
}
const PLUS = '<i class="plus">+</i>';

/** In how many of a hundred tries: '43.8%', '0.45%', or for what is rarer '1 in 4,500 casts'. */
const plural = (per) => per.replace(/^(\w+)/, (w) => (/(ch|sh)$/.test(w) ? `${w}es` : /[^aeiou]y$/.test(w) ? `${w.slice(0, -1)}ies` : `${w}s`));
const pctOf = (p) => (p >= 99.95 ? '100%' : p >= 10 ? `${+p.toFixed(1)}%` : `${+p.toFixed(2)}%`);
function chance(r) {
    if (r.pct == null) return '';
    if (r.pct < 0.1) return `<em>1 in ${num(100 / r.pct)}</em> ${plural(r.per)}`;
    return `<em>${r.low != null && r.low < r.pct ? `${pctOf(r.low).slice(0, -1)}–` : ''}${pctOf(r.pct)}</em> a ${r.per}`;
}
const chanceWords = (r) => (r.pct == null ? '' : r.pct < 0.1 ? `1 in ${num(100 / r.pct)} ${plural(r.per)}` : `${pctOf(r.pct)} a ${r.per}`);
const tile = (r, eq) => `<div class="fl">${placePic(r)}<b>${esc(r.place)}</b><span class="eq">${eq}</span>${r.note ? `<small>${esc(r.note)}</small>` : ''}</div>`;

/** What takes the card in: a row a place, its recipe drawn (how many of it, and what else → what comes of it). */
export function usedIn(id) {
    const rows = usesOf(id);
    if (!rows.length) return empty('Nothing takes it.');
    return `<div class="flows">${rows.map((r) => {
        const outs = r.gives.slice(0, 8).map((x) => thing(x, !r.or && r.gives.length === 1)).join(r.or ? '' : PLUS) + (r.gives.length > 8 ? `<span class="amt">+${r.gives.length - 8}</span>` : '');
        return tile(r, `<em>×${Array.isArray(r.n) ? r.n.join('–') : num(r.n)}</em>${r.with.map((x) => PLUS + thing(x)).join('')}<i class="to" title="gives"></i>${outs}`);
    }).join('')}</div>`;
}

/** What gives the card: a row a source (made: what it takes; found: how often), and the packs it is in (where a pack
 *  comes from is told under the pack itself, in Drop chances: packCameFrom). */
export function dropsFrom(id) {
    const rows = dropsOf(id);
    if (!rows.length) return empty('Nothing gives it.');
    const drawn = rows.map((r) => tile(r, [r.n > 1 ? `<em>×${num(r.n)}</em>` : '', (r.from || []).map((x) => thing(x)).join(PLUS), chance(r)].filter(Boolean).join(' · ')));
    return `<div class="flows">${drawn.join('')}</div>`;
}

/** A source's few words: how often it gives, what it costs ('2% a fight', '5,000 coins'). */
const sourceWords = (s) => [s.note, chanceWords(s), s.from ? s.from.map((x) => (x.coins ? `${num(x.coins)} coins` : x.flakes ? `${num(x.flakes)} ${x.currency}` : x.pack ? `${x.n} ${T.packs[x.pack].name}` : x.fish || x.mat ? `${x.n} ${rarityName(x.fish || x.mat)} ${x.fish ? 'fish' : 'finds'}` : '')).filter(Boolean).join(' + ') : ''].filter(Boolean).join(', ');

/** Where a pack comes from, under the pack's own table in Drop chances (admin/drops-run.js; it was under each card's
 *  packs in the card's box till the owner moved it, 2026-12-25): a chip a source, its words beside it. */
export function packCameFrom(pack) {
    const list = packFrom(pack);
    if (!list.length) return '';
    return `<h5 class="via-head">Comes from</h5><div class="via">${list.map((s) => { const w = sourceWords(s); return `<span class="chip">${placePic(s)}<span>${esc(s.place)}${w ? ` <small>${esc(w)}</small>` : ''}</span></span>`; }).join('')}</div>`;
}
