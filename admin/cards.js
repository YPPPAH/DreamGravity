// The stats page's gallery: every card of the game (creatures, equipment, blessings, materials, fish, treasures) with
// how many of it players hold, and a box with all there is to know about one. What a card is comes from the game's own
// rules, so it is never out of date; how many there are, from the numbers the page has anyway.
import { T, RARITY } from '../js/data/tuning.js';
import { CARDS, CARD_IDS } from '../js/data/cards.js';
import { cardText } from '../js/game/describe.js';
import { evenQuality, isStack, isRelic, maxLevelOf, statsOf, totalXpFor, coinsOf } from '../js/game/cards.js';
import { waterOf, kgText } from '../js/game/fishing.js';
import { treasureBonuses } from '../js/game/event.js';
import { dropsOf } from '../js/game/uses.js';
import { dropsFrom, usedIn } from './flows.js';
import { TIER, art, brief, empty, esc, icon, num, pressed, switcher, tier, tierName } from './view.js';
import { fairRead } from './fair.js';
import { clothGallery } from './clothes.js';
import { power } from './numbers.js';

export const SORTS = [['creature', 'Creatures'], ['equipment', 'Equipment'], ['blessing', 'Blessings'], ['material', 'Materials'], ['fish', 'Fish'], ['treasure', 'Treasures'], ['relic', 'Relics'], ['clothes', 'Clothes']];
/** A card's tab: its kind, but a relic (a treasure card of another rarity: js/game/cards.js isRelic) on Relics, not
 *  Treasures (the owner, 2027-01-01: "on A31 remove the relics from the treasures tab"; relics are not treasures). */
const sortOf = (id) => (isRelic(id) ? 'relic' : CARDS[id].kind);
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

// ---------------------------------------------------------------- where it comes from, what it is used in
// (worked out by the game itself, js/game/uses.js, and drawn by admin/flows.js; a pack's chance is asked for by the tests here too)
export { packChance } from '../js/game/uses.js';

// ---------------------------------------------------------------- the gallery
const pips = (x, stats) => `<span class="pips"><span class="pip">${brief(x.n)}</span>${stats ? `<span class="pip gold">${brief(x.gold)}</span><span class="pip rainbow">${brief(x.rainbow)}</span>` : ''}</span>`;
const group = { creature: 'element', equipment: 'element', blessing: 'element', material: 'source', fish: 'water', treasure: 'source', relic: 'source' };
const groupOf = (d) => ({ element: d.element, source: d.source || 'made', water: d.kind === 'fish' ? waterOf(d.id) : '' }[group[sortOf(d.id)]]);
const groupName = (d) => { const g = groupOf(d); return (group[sortOf(d.id)] === 'element' && T.elementNames[g]) || { rock: 'Stones', tree: 'Trees', bush: 'Bushes', water: 'Lake', river: 'River', lake: 'Lake', made: 'Other' }[g] || first(g); };
/** c.ui: show (the kind), only ('all', 'none': nobody has it), q (the words looked for). */
export function gallery(c) {
    const kind = c.ui.show || 'creature', q = (c.ui.q || '').trim().toLowerCase(), t = tally(c.b);
    if (kind === 'clothes') return `<div class="sorts">${switcher('Which cards', 'show', SORTS, kind)}</div>${clothGallery(c)}`;          // (admin/clothes.js)
    const all = CARD_IDS.filter((id) => sortOf(id) === kind), has = all.filter((id) => t[id].n > 0).length;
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
    const d = CARDS[id], x = tally(c.b)[id], players = c.b.players.length, stats = Object.keys(d.base).length > 0, from = dropsOf(id);
    const text = ['creature', 'equipment', 'blessing'].includes(d.kind) ? cardText(id) : null;
    const top = d.kind === 'creature' ? maxLevelOf({ id }) : null;
    const best = d.kind === 'creature' ? { xp: totalXpFor(top) } : { u: T.upgrade.max };
    const sold = c.b.items.find((i) => i[0] === id), f = d.kind === 'creature' ? fairRead(c.fair.total).find((y) => y.id === id) : null;
    const fights = ['creature', 'equipment', 'blessing'].includes(d.kind) ? power(c.b, { kind: d.kind, mode: 'all', even: false }).find((y) => y.id === id) : null;
    const bonus = d.kind === 'treasure' ? Object.entries(treasureBonuses()[id] || {})[0] : null;
    const BONUS = { coinPct: 'more coins', xpPct: 'more XP', rarePct: 'more rare fish', autoPct: 'faster auto rod', dmgPct: 'more damage', sellPct: 'more coins for fish', foragePct: 'more rare finds', healPct: 'healed each turn', hpPct: 'more health',
        fortunePct: 'chance of a rock\'s cards once more (Fortune)', mineXpPct: 'more Mining XP', walkPct: 'faster walking (one pair worn)',
        // (the Giant's relics: js/game/giantrelics.js; those that are not a % say it all)
        slayPct: 'more damage to a foe with more health (Giantslayer)', shockPct: 'of the knocker\'s damage to every other foe, chained (Aftershock)', thornPct: 'of the creature\'s damage back to whoever hits it (Thorns)',
        hornPct: `more damage for the squad's first ${T.giantRelics.hornTurns} turns (Battle cry)`, giantPayPct: 'more coins and Stardust from the Giant\'s letter, and a crown over the head',
        endure: 'Endure: the first creature of the squad knocked out lives through it, once a fight, at 1 health,', quake: 'Quake: a foe at random skips its first turn, every fight,', swings: 'A 4th swing at the Giant a day' };
    const PLAIN = new Set(['endure', 'quake', 'swings']);
    return `<div class="boxhead big">${art(id)}<div><h3>${esc(d.name)}</h3><p>${tier(d.rarity).replace(tierName(d.rarity), rarityName(d))}${first(sortOf(id))}${d.wild ? ` · ${T.materialTypes[d.type]}` : d.kind === 'treasure' || d.kind === 'fish' ? '' : ` · ${T.elementNames[d.element]}`}${d.edition ? ` · ${esc(d.edition)}` : ''}</p></div></div>
    ${d.kind === 'creature' ? `<div class="says"><p><b>${esc(text.ability.name)}</b> <small>every ${text.ability.cost} turns</small><br>${esc(text.ability.text)}</p>${text.passive ? `<p><b>${esc(text.passive.name)}</b> <small>always</small><br>${esc(text.passive.text)}</p>` : ''}</div>` : text ? `<div class="says"><p>${esc(text.text)}</p></div>` : bonus ? `<div class="says"><p>${PLAIN.has(bonus[0]) ? '' : `${bonus[1]}% `}${BONUS[bonus[0]] || ''} while held</p></div>` : ''}
    ${stats ? `<h4>Stats</h4><table class="stats"><thead><tr><th></th><th>${top ? 'Level 1' : 'New'}</th><th>${top ? `Level ${top}` : `+${T.upgrade.max}`}</th><th>Rainbow, ${top ? `level ${top}` : `+${T.upgrade.max}`}</th></tr></thead><tbody>${Object.keys(d.base).map((k) => `<tr><td>${NAMES[k] || first(k)}</td>${[[{}], [best], [{ ...best, m: 'rainbow' }]].map(([more]) => `<td>${num(make(id, 0, more)[k])} to ${num(make(id, 100, more)[k])}</td>`).join('')}</tr>`).join('')}</tbody></table>` : ''}
    <h4>In the game now</h4>${dl([['Held by players', num(x.n)], ...(stats ? [['Golden', num(x.gold)], ['Rainbow', num(x.rainbow)]] : []), ['Players who have it', `${num(x.owners)} of ${num(players)}`], ['Players who ever had it', `${num(x.found)} of ${num(players)}`],
        [stats ? 'Worth, an average new one' : 'Worth', `${num(coinsOf({ id, n: 1, q: evenQuality(id, 50), xp: 0 }))} coins`], ...(sold ? [[`Sold ${c.b.days ? `in ${c.b.days} days` : 'so far'}`, `${num(sold[1])}, for ${num(sold[2])} on average`]] : []),
        ...(d.kind === 'fish' ? [['Weighs', T.fishing.kg[d.rarity].map((k) => kgText(k * 1000)).join(' to ')]] : []),
        ...(fights?.n ? [['Fights', `${num(fights.n)}, won ${Math.round(fights.won)}%`]] : []), ...(f ? [['Fair test', `wins ${Math.round(f.simple)}%`]] : []),
        ['Its picture', voteText(votesOf(c.b, id))]])}
    <h4>Drops from</h4>${dropsFrom(id)}
    <h4>Used in</h4>${usedIn(id)}
    <p class="quiet">${from.some((r) => r.pack) ? 'A pack’s chance: in how many of a hundred such packs it is. ' : ''}${from.some((r) => r.per === 'cast' || r.per === 'catch') ? `Casts: by hand, no bait, at the level the water opens (the River: ${T.fishing.river.mastery}). ` : ''}${from.length ? 'No Luck counted. ' : ''}${stats ? 'Stats: from the worst roll to a perfect one.' : ''}</p>
    <button type="button" class="btn" data-shut>Close</button>`;
}
