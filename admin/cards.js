// The stats page's gallery: every card of the game (creatures, equipment, blessings, materials, fish, treasures) with
// how many of it players hold, and a box with all there is to know about one. What a card is comes from the game's own
// rules, so it is never out of date; how many there are, from the numbers the page has anyway.
import { T, RARITY } from '../js/data/tuning.js';
import { CARDS, CARD_IDS } from '../js/data/cards.js';
import { cardText } from '../js/game/describe.js';
import { evenQuality, isStack, maxLevelOf, statsOf, totalXpFor, coinsOf } from '../js/game/cards.js';
import { fishOdds, poolOdds, waterOf, kgText, RUN_CREATURES } from '../js/game/fishing.js';
import { POOLS, TREASURES_OF, pctText } from '../js/game/forage.js';
import { TIER, art, brief, empty, esc, icon, num, pressed, switcher, tier, tierName } from './view.js';
import { fairRead } from './fair.js';
import { clothGallery } from './clothes.js';
import { power, sum } from './numbers.js';

export const SORTS = [['creature', 'Creatures'], ['equipment', 'Equipment'], ['blessing', 'Blessings'], ['material', 'Materials'], ['fish', 'Fish'], ['treasure', 'Treasures'], ['clothes', 'Clothes']];
const PLACES = { rock: 'stones', tree: 'trees', bush: 'bushes', water: 'the Lake', river: 'the River' };
const first = (x) => x.replace(/^./, (c) => c.toUpperCase());
const rarityName = (d) => (d.kind === 'material' && d.rarity === 'junk' ? 'Common' : RARITY[d.rarity].name);

// ---------------------------------------------------------------- how many there are
/**
 * Every design with its numbers: { id: { n (held now), gold, rainbow, owners, found (players who ever had it) } }.
 * Fish and materials are counts in the saves; the others are cards.
 */
export function tally(b) {
    const out = Object.fromEntries(CARD_IDS.map((id) => [id, { n: 0, gold: 0, rainbow: 0, owners: 0, found: 0 }]));
    for (const [id, n, owners, gold, rainbow] of b.held) if (out[id]) Object.assign(out[id], { n, owners, gold: gold || 0, rainbow: rainbow || 0 });
    for (const p of b.players) {
        for (const [id, n] of Object.entries(p.stacks || {})) if (out[id] && isStack(id) && n > 0) { out[id].n += n; out[id].owners++; }
        for (const [id, n] of Object.entries(p.index || {})) if (out[id] && n > 0) out[id].found++;
    }
    return out;
}

// ---------------------------------------------------------------- what players think of its picture
/** Likes and dislikes of a card's picture in the span (server/record.js art.up / art.down): { up, down }. */
export function votesOf(b, id) {
    const s = b.sums || {};
    // (a vote taken back in this span but given before it counts -1 here: never shown below 0)
    return { up: Math.max(0, s[`art.up.${id}`] || 0), down: Math.max(0, s[`art.down.${id}`] || 0) };
}
const voteText = ({ up, down }) => `${num(up)} like${up === 1 ? 's' : ''} it · ${num(down)} do${down === 1 ? 'es' : ''} not`;

// ---------------------------------------------------------------- where it comes from
/** In how many of a hundred such packs a design is (at least once), by the pack's own rules (js/game/packs.js rollDesigns). */
export function packChance(packId, id) {
    const pack = T.packs[packId], d = CARDS[id];
    // (a pack of any kind, the Lucky Pack: each of its cards is of this kind in `share` of them)
    const n = pack.holds?.any ? pack.holds.any : pack.holds?.[d.kind] || 0;
    const share = pack.holds?.any ? (pack.any?.[d.kind] || 0) / sum(Object.values(pack.any || {})) : 1;
    let miss = 1;
    if (n && share && (pack.wild || !d.wild) && !d.run && !d.made) {
        const pool = CARD_IDS.filter((x) => CARDS[x].kind === d.kind && (pack.wild || !CARDS[x].wild) && !CARDS[x].run && !CARDS[x].made && (d.kind !== 'creature' || CARDS[x].element === d.element));
        const tiers = Object.keys(pack.odds).filter((r) => pack.odds[r] > 0 && pool.some((x) => CARDS[x].rarity === r));
        const p = ((pack.odds[d.rarity] || 0) / sum(tiers.map((r) => pack.odds[r]))) / pool.filter((x) => CARDS[x].rarity === d.rarity).length;
        // creatures: each slot another element (a pack has no more slots than there are elements); the others: every slot alike
        miss = d.kind === 'creature' ? 1 - (n * share / T.elements.length) * p : (1 - share * p) ** n;
    }
    if (pack.extra?.rarity === d.rarity && !d.wild && !d.run) miss *= 1 - pack.extra.pct / 100 / CARD_IDS.filter((x) => CARDS[x].rarity === d.rarity && !CARDS[x].wild && !CARDS[x].run).length;
    return (1 - miss) * 100;
}
const of = (list, f) => Object.fromEntries(list)[f] || 0;
/** Where a design comes from: [[where, how often]], the words ready to show. */
export function sources(id) {
    const d = CARDS[id], out = [], F = T.fishing, G = T.forage;
    for (const [p, pack] of Object.entries(T.packs)) {
        const c = packChance(p, id);
        if (c > 0) out.push([pack.name, pctText(c)]);
    }
    for (const r of Object.values(T.recipes)) if (r.makes === id) out.push(['Made at the Forge', Object.entries(r.needs).map(([x, n]) => `${n} ${CARDS[x].name}`).join(', ')]);
    if (d.kind === 'fish') {
        const w = waterOf(id), all = CARD_IDS.filter((x) => CARDS[x].kind === 'fish' && waterOf(x) === w && CARDS[x].rarity === d.rarity).length;
        out.push([w === 'river' ? 'Fished at the River' : 'Fished at the Lake', `${pctText(of(poolOdds(), 'fish') * of(fishOdds(1, false, 1, w), d.rarity) / 100 / all)} of casts`]);
    }
    if (d.made) out.push(['Made at the Jeweler', 'by the player']);
    if (d.kind === 'material' && d.wild && !d.made) {
        const pool = POOLS[d.source]?.[d.rarity] || [], water = d.source === 'water' || d.source === 'river';
        if (pool.includes(id)) out.push([water ? `Fished at ${PLACES[d.source]}` : `Shaken from ${PLACES[d.source]}`, water ? `${pctText(of(poolOdds(), 'junk') * G.water[d.rarity] / 100 / pool.length)} of casts` : `${pctText(G.odds[d.rarity] / pool.length)} of shakes`]);
        if (G.gems.includes(id)) out.push(['Inside a Geode', pctText(G.geode.gem / G.gems.length)]);
    }
    // night life's own (js/game/nightlife.js): moonleaf picked in the Forest at night
    const leaf = T.night.life.moonleaf.finds;
    if (leaf[id]) out.push(['A moonleaf picked (the Forest, at night)', `${pctText(leaf[id] / sum(Object.values(leaf)) * 100)} of picks, ${T.night.life.moonleaf.perNight} a night`]);
    if (d.kind === 'treasure') {
        const water = d.source === 'water' || d.source === 'river', n = (water ? F : G).treasureIn * TREASURES_OF[d.source].length;
        out.push([water ? `Fished at ${PLACES[d.source]}` : `Shaken from ${PLACES[d.source]}`, `1 in ${num(n)} ${water ? 'casts' : 'shakes'}`]);
    }
    if (RUN_CREATURES.includes(id)) out.push(['The River’s fish run', `1 in ${num(F.river.run.creatureIn * RUN_CREATURES.length)} casts in it`]);
    else if (d.kind === 'creature' && d.element === 'water' && F.creature[d.rarity]) {
        const all = CARD_IDS.filter((x) => CARDS[x].kind === 'creature' && CARDS[x].element === 'water' && !CARDS[x].run), tiers = Object.keys(F.creature).filter((r) => all.some((x) => CARDS[x].rarity === r));
        out.push(['Fishing', `${pctText(of(poolOdds(), 'creature') * F.creature[d.rarity] / sum(tiers.map((r) => F.creature[r])) / all.filter((x) => CARDS[x].rarity === d.rarity).length)} of casts`]);
    }
    if (id === T.upgrade.charm) out.push(['Fishing', `${pctText(of(poolOdds(), 'charm'))} of casts`]);
    if ((d.kind === 'equipment' || d.kind === 'blessing') && T.elements.includes(d.element) && RARITY[d.rarity].weight > 0) out.push(['Expeditions', `with ${T.elementNames[d.element]} creatures`]);
    for (const e of Object.values(T.event)) for (const x of e?.shop || []) if (x.card === id) out.push([`${e.name} event’s shop`, `${num(x.price)} ${(e.currency || 'coins').toLowerCase()}`]);
    return out;
}
/** What it is used up for: recipes of the Forge. */
const usedFor = (id) => Object.values(T.recipes).filter((r) => r.needs[id]).map((r) => `${r.needs[id]} for ${CARDS[r.makes].name}`);

// ---------------------------------------------------------------- the gallery
const pips = (x, stats) => `<span class="pips"><span class="pip">${brief(x.n)}</span>${stats ? `<span class="pip gold">${brief(x.gold)}</span><span class="pip rainbow">${brief(x.rainbow)}</span>` : ''}</span>`;
const group = { creature: 'element', equipment: 'element', blessing: 'element', material: 'source', fish: 'water', treasure: 'source' };
const groupOf = (d) => ({ element: d.element, source: d.source || 'made', water: d.kind === 'fish' ? waterOf(d.id) : '' }[group[d.kind]]);
const groupName = (d) => { const g = groupOf(d); return (group[d.kind] === 'element' && T.elementNames[g]) || { rock: 'Stones', tree: 'Trees', bush: 'Bushes', water: 'Lake', river: 'River', lake: 'Lake', made: 'Other' }[g] || first(g); };
/** c.ui: show (the kind), only ('all', 'none': nobody has it), q (the words looked for). */
export function gallery(c) {
    const kind = c.ui.show || 'creature', q = (c.ui.q || '').trim().toLowerCase(), t = tally(c.b);
    if (kind === 'clothes') return `<div class="sorts">${switcher('Which cards', 'show', SORTS, kind)}</div>${clothGallery(c)}`;          // (admin/clothes.js)
    const all = CARD_IDS.filter((id) => CARDS[id].kind === kind), has = all.filter((id) => t[id].n > 0).length;
    const stats = ['creature', 'equipment', 'blessing'].includes(kind);
    const voted = (id) => { const v = votesOf(c.b, id); return v.up + v.down > 0; };
    const list = all.filter((id) => (c.ui.only !== 'none' || !t[id].n) && (c.ui.only !== 'voted' || voted(id)) && (!q || `${CARDS[id].name} ${rarityName(CARDS[id])} ${groupName(CARDS[id])}`.toLowerCase().includes(q)));
    const groups = [...new Set(all.map((id) => groupOf(CARDS[id])))];
    const order = (id) => RARITY[CARDS[id].rarity].order;
    return `<div class="sorts">${switcher('Which cards', 'show', SORTS, kind)}</div>
    <div class="gbar"><input class="find" type="search" autocomplete="off" id="seek" placeholder="Name, tier or place" aria-label="Find a card" value="${esc(c.ui.q || '')}"><button type="button" class="btn" data-set="only" data-to="${c.ui.only === 'none' ? 'all' : 'none'}" ${pressed(c.ui.only === 'none')}>Nobody has it</button><button type="button" class="btn" data-set="only" data-to="${c.ui.only === 'voted' ? 'all' : 'voted'}" ${pressed(c.ui.only === 'voted')}>Picture votes</button></div>
    <p class="lead"><b>${has} of ${all.length}</b> are in somebody’s bag</p>
    ${stats ? '<div class="key"><span style="--c:var(--plain)">Normal</span><span style="--c:var(--gold)">Golden</span><span class="rb" style="--c:#c86ad8">Rainbow</span></div>' : ''}
    ${list.length ? groups.map((g) => {
        const ids = list.filter((id) => groupOf(CARDS[id]) === g).sort((a, b) => order(b) - order(a) || CARDS[a].name.localeCompare(CARDS[b].name));
        return ids.length ? `<h3 class="ghead">${['fire', 'water', 'earth', 'air'].includes(g) && group[kind] === 'element' ? icon(`el-${g}-lg`) : ''}${esc(groupName(CARDS[ids[0]]))} <small>${ids.length}</small></h3><div class="gallery">${ids.map((id) => `<button type="button" class="gcard${t[id].n ? '' : ' nobody'}" data-info="${id}" style="--t:${TIER[CARDS[id].rarity] || '#b4b9d8'}">${art(id)}<b>${esc(CARDS[id].name)}</b><small>${rarityName(CARDS[id])}</small>${pips({ ...t[id], n: stats ? t[id].n - t[id].gold - t[id].rainbow : t[id].n }, stats)}${voted(id) ? `<small class="votes">${voteText(votesOf(c.b, id))}</small>` : ''}</button>`).join('')}</div>` : '';
    }).join('') : empty('No card is like that.')}
    <p class="quiet">The numbers: how many players hold right now. Picture votes: likes and dislikes given in the span chosen (All time: every one). Press a card for everything about it.</p>`;
}

// ---------------------------------------------------------------- one card
const dl = (list) => `<dl>${list.filter(([, v]) => v !== '' && v != null).map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl>`;
const NAMES = { damage: 'Damage', health: 'Health', power: 'Power' };
const make = (id, q, more = {}) => statsOf({ id, n: 1, q: evenQuality(id, q), xp: 0, ...more });
/** What the box says about one card. */
export function infoBox(c, id) {
    const d = CARDS[id], x = tally(c.b)[id], players = c.b.players.length, stats = Object.keys(d.base).length > 0, from = sources(id), uses = usedFor(id);
    const text = ['creature', 'equipment', 'blessing'].includes(d.kind) ? cardText(id) : null;
    const top = d.kind === 'creature' ? maxLevelOf({ id }) : null;
    const best = d.kind === 'creature' ? { xp: totalXpFor(top) } : { u: T.upgrade.max };
    const sold = c.b.items.find((i) => i[0] === id), f = d.kind === 'creature' ? fairRead(c.fair.total).find((y) => y.id === id) : null;
    const fights = ['creature', 'equipment', 'blessing'].includes(d.kind) ? power(c.b, { kind: d.kind, mode: 'all', even: false }).find((y) => y.id === id) : null;
    const bonus = d.kind === 'treasure' ? Object.entries(T.fishing.treasureBonus[id] || {})[0] : null;
    const BONUS = { coinPct: 'more coins', xpPct: 'more XP', rarePct: 'more rare fish', autoPct: 'faster auto rod', dmgPct: 'more damage', sellPct: 'more coins for fish', foragePct: 'more rare finds', healPct: 'healed each turn', hpPct: 'more health' };
    return `<div class="boxhead big">${art(id)}<div><h3>${esc(d.name)}</h3><p>${tier(d.rarity).replace(tierName(d.rarity), rarityName(d))}${first(d.kind)}${d.wild ? ` · ${T.materialTypes[d.type]}` : d.kind === 'treasure' || d.kind === 'fish' ? '' : ` · ${T.elementNames[d.element]}`}${d.edition ? ` · ${esc(d.edition)}` : ''}</p></div></div>
    ${d.kind === 'creature' ? `<div class="says"><p><b>${esc(text.ability.name)}</b> <small>every ${text.ability.cost} turns</small><br>${esc(text.ability.text)}</p>${text.passive ? `<p><b>${esc(text.passive.name)}</b> <small>always</small><br>${esc(text.passive.text)}</p>` : ''}</div>` : text ? `<div class="says"><p>${esc(text.text)}</p></div>` : bonus ? `<div class="says"><p>${bonus[1]}% ${BONUS[bonus[0]] || ''} while held</p></div>` : ''}
    ${stats ? `<h4>Stats</h4><table class="stats"><thead><tr><th></th><th>${top ? 'Level 1' : 'New'}</th><th>${top ? `Level ${top}` : `+${T.upgrade.max}`}</th><th>Rainbow, ${top ? `level ${top}` : `+${T.upgrade.max}`}</th></tr></thead><tbody>${Object.keys(d.base).map((k) => `<tr><td>${NAMES[k] || first(k)}</td>${[[{}], [best], [{ ...best, m: 'rainbow' }]].map(([more]) => `<td>${num(make(id, 0, more)[k])} to ${num(make(id, 100, more)[k])}</td>`).join('')}</tr>`).join('')}</tbody></table>` : ''}
    <h4>In the game now</h4>${dl([['Held by players', num(x.n)], ...(stats ? [['Golden', num(x.gold)], ['Rainbow', num(x.rainbow)]] : []), ['Players who have it', `${num(x.owners)} of ${num(players)}`], ['Players who ever had it', `${num(x.found)} of ${num(players)}`],
        [stats ? 'Worth, an average new one' : 'Worth', `${num(coinsOf({ id, n: 1, q: evenQuality(id, 50), xp: 0 }))} coins`], ...(sold ? [[`Sold ${c.b.days ? `in ${c.b.days} days` : 'so far'}`, `${num(sold[1])}, for ${num(sold[2])} on average`]] : []),
        ...(d.kind === 'fish' ? [['Weighs', T.fishing.kg[d.rarity].map((k) => kgText(k * 1000)).join(' to ')]] : []),
        ...(fights?.n ? [['Fights', `${num(fights.n)}, won ${Math.round(fights.won)}%`]] : []), ...(f ? [['Fair test', `wins ${Math.round(f.simple)}%`]] : []),
        ['Its picture', voteText(votesOf(c.b, id))]])}
    <h4>Where it comes from</h4>${from.length ? dl(from.map(([a, b]) => [esc(a), esc(b) || 'yes'])) : empty('Nowhere right now.')}
    ${uses.length ? `<h4>Used at the Forge</h4><p>${esc(uses.join(', '))}</p>` : ''}
    <p class="quiet">${from.some(([a]) => a.endsWith('Pack')) ? 'A pack’s number: how many of a hundred such packs hold it. ' : ''}${from.some(([, b]) => b.includes('casts')) ? 'Casts: by hand, at fishing level 1. ' : ''}${stats ? 'Stats: from the worst roll to a perfect one.' : ''}</p>
    <button type="button" class="btn" data-shut>Close</button>`;
}
