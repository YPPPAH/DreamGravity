// The owner's page, the Mountains: how far the players dig the shared mine each day (to know when it wants to be bigger or
// smaller), what each digs, and every trade there is at the Mountains: the order board's orders, the cart's
// prices, the smelter's and the tool shed's recipes (js/game/minework.js, T.mining). It only shows things.
import { CARDS } from '../js/data/cards.js';
import { T } from '../js/data/tuning.js';
import { mineLayout, isRock, cellXY, depthOf, ALL_ORES, FIND_KINDS, keyOf, geoOf, lastFloor, ROCK_KINDS, hardOf, floorTune, mineKey, reachedFloor, hpAt } from '../js/game/mine.js';
import { orderAt, scrapPrice, blastSize, KIT_KINDS, KIT_NAMES } from '../js/game/minework.js';
import { miningInfo, UNIT } from '../js/game/mine.js';
import { PICK_IDS, pickBefore, pickPrice, swingsFor } from '../js/game/pickaxes.js';
import { STONE, SHARD, stoneTimes, stonePicks, shardInOf } from '../js/game/fortune.js';
import { art, empty, esc, few, num, packPic, shortDay, switcher, giftsText } from './view.js';
import { gifts, keyed, one } from './numbers.js';

const pctOf = (n) => `${few(n * 100)}%`;
const name = (id) => esc(CARDS[id]?.name || id);
const needsText = (needs) => Object.entries(needs).map(([id, n]) => `<span class="lab">${art(id)}${num(n)} ${name(id)}</span>`).join(' ');

/** A day's floor kept under an older layout's key ('2026-12-26v5' the first floor, '2026-12-26v502' a floor below: the
 *  layout has changed since, MINE_V and DEEP_V), so its cells are not drawn on today's; its numbers still count.
 *  { day, floor, old: true }, or null (today's layout: keyOf). */
export function oldKeyOf(key) {
    const m = typeof key === 'string' && !keyOf(key) && /^(\d{4}-\d{2}-\d{2})v(\d+)$/.exec(key);
    if (!m) return null;
    const floor = m[2].length >= 3 ? Number(m[2].slice(-2)) : 1;
    return floor >= 1 && floor <= lastFloor() ? { day: m[1], floor, old: true } : null;
}
const anyKeyOf = (key) => keyOf(key) || oldKeyOf(key);
/** The days of the mine, each floor's its own row: the newest day first, its first floor before the floors below. A day
 *  kept under an older layout stays, as an older layout's day (oldKeyOf). */
export const mineRows = (c) => (c.b.mine || []).filter((row) => anyKeyOf(row?.[0]))
    .map((row) => [row, anyKeyOf(row[0])]).sort(([, a], [, b]) => (a.day === b.day ? a.floor - b.floor : a.day < b.day ? 1 : -1)).map(([row]) => row);
/** A day's floor of the mine (stats_read `mine`: [key, broken 'cell,cell', hits, players, things]) worked out against its
 *  layout (`g`: its grid; `gate`: whether its way down was found). An older layout's day (`old`): its counts only. */
export function dayOf([key, brokenText, hits, players, things]) {
    const was = oldKeyOf(key);
    if (was) {
        const broken = String(brokenText || '').split(',').filter(Boolean);
        return { key, day: was.day, floor: was.floor, old: true, g: null, lay: null, broken, rock: 0, share: 0, deep: 0, top: 0, ore: 0, finds: 0, gate: false, hits, players, things };
    }
    const { day, floor } = keyOf(key);
    const lay = mineLayout(day, floor), g = lay.g;
    const broken = String(brokenText || '').split(',').filter(Boolean).map(Number).filter((c) => Number.isInteger(c) && c >= 0 && c < g.size);
    const rock = lay.kinds.filter((k) => isRock(k)).length;
    let deep = 0, top = g.rows, ore = 0, finds = 0;
    for (const c of broken) {
        const [x, y] = cellXY(c, g);
        deep = Math.max(deep, depthOf(x, y, g));
        top = Math.min(top, y);
        if (ALL_ORES.includes(lay.kinds[c])) ore++;
        if (FIND_KINDS.includes(lay.kinds[c])) finds++;
    }
    // (the way down found: its room broken into, the ladder reached)
    const gate = lay.gate !== null && reachedFloor(lay, new Map(broken.map((c) => [c, hpAt(lay, c)]))).has(lay.gate);
    return { key, day, floor, g, lay, broken, rock, share: rock ? broken.length / rock : 0, deep, top, ore, finds, gate, hits, players, things };
}

/** What was dug, bright; the rest of the map dimmed under it (so a dug cell is never read as gold ore). */
const DUG = '#ffd84a';
const dim = (hex) => `#${[1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * 0.55 + 12 * 0.45).toString(16).padStart(2, '0')).join('')}`;
/** A small picture of a day's mine: the rock (dark), ore and finds (coloured), the floor from the start (pale), what was dug (gold). */
function mapPic(d) {
    if (typeof document === 'undefined') return '';
    const k = 3;
    const { cols, rows, size } = d.g;
    const cv = document.createElement('canvas');
    cv.width = cols * k; cv.height = rows * k;
    const g = cv.getContext('2d');
    const dug = new Set(d.broken);
    const ORE = { coal: '#2b2b2b', copper: '#d07a3a', tin: '#a9b8c8', iron: '#8a6a5a', gold: '#f0c030', quartz: '#e8e8f0', obsidian: '#4a2a6a', gem: '#e04080',
        anthracite: '#16161e', silver: '#f4f6fa', fluorite: '#9a6ae0', mithril: '#7ae8f4', gate: '#ff5a3a',
        cobalt: '#3366e6', moonstone: '#c2cee4', platinum: '#c6c1b8', adamantite: '#d01c3c', orichalcum: '#f0926a', sunstone: '#ff8a2a', starmetal: '#2e3a6c', void: '#7a2ac0' };
    for (let i = 0; i < size; i++) {
        const kind = d.lay.kinds[i];
        const [x, y] = cellXY(i, d.g);
        g.fillStyle = i === d.lay.gate ? ORE.gate : dug.has(i) ? DUG : dim(kind === 'open' ? '#8a7a68' : kind === 'wall' ? '#0c0a10' : ORE[kind] || (FIND_KINDS.includes(kind) ? '#40d0c0' : kind === 'dirt' ? '#4a3a2c' : kind === 'stone' ? '#3a3844' : '#2a2834'));
        g.fillRect(x * k, y * k, k, k);
    }
    return `<img class="minemap" src="${cv.toDataURL()}" alt="The mine of ${esc(d.day)}, floor ${d.floor}: what was dug in gold" width="${cols * k}" height="${rows * k}">`;
}

/** Whether the mine's size fits how far players got: the busiest recent day says (a floor's days). */
function sizeSay(days) {
    if (!days.length) return 'No day dug yet.';
    const { cols, rows, floor } = days[0].g;
    const best = days.reduce((a, d) => (d.share > a.share ? d : a), days[0]);
    const deepest = Math.max(...days.map((d) => d.deep));
    const say = best.share > 0.6 || deepest > 0.92 ? '<b>Players reach its limits</b>: a bigger mine (or harder rock further in) would give them room.'
        : best.share < 0.1 && deepest < 0.5 ? '<b>Plenty of room</b>: most of each day\'s mine is never dug. A smaller one would feel fuller.'
            : '<b>It fits</b>: the busiest day dug a good part of it, with rock left over.';
    const found = days.filter((d) => d.gate).length;
    return `${floor > 1 ? `Floor ${floor}` : 'The mine'} is ${cols} x ${rows} cells (${num(days[0].rock)} of them rock, the start ${floor > 1 ? 'in the middle' : 'at the bottom'}). The busiest day (${shortDay(best.day)}) dug ${pctOf(best.share)} of its rock; the deepest any day got is ${pctOf(deepest)} of the way to the far end. ${say}${floor < lastFloor() ? ` Its way down was found on ${num(found)} of these ${num(days.length)} days.` : ''}`;
}

export function mineDaysPart(c) {
    const days = mineRows(c).map(dayOf);
    if (!days.length) return empty('Nobody has dug in the mine yet (or the database keeps no days: run the mine SQL).');
    const floors = [...new Set(days.filter((d) => !d.old).map((d) => d.floor))].sort((a, b) => a - b);
    const dash = (d, text) => (d.old ? '–' : text);
    return `${floors.map((f) => `<p>${sizeSay(days.filter((d) => d.floor === f && !d.old))}</p>`).join('')}
    <div class="scroll"><table><thead><tr><th>Day</th><th>Floor</th><th>Players</th><th>Rocks broken</th><th>Of its rock</th><th>Deepest</th><th>Highest row</th><th>Way down</th><th>Ore</th><th>Finds</th><th>Hits</th><th>Things put down</th></tr></thead><tbody>${days.map((d) =>
        `<tr><td>${shortDay(d.day)}${d.old ? ' <small>(older layout)</small>' : ''}</td><td>${d.floor}</td><td>${num(d.players)}</td><td>${num(d.broken.length)}</td><td>${dash(d, pctOf(d.share))}</td><td>${dash(d, pctOf(d.deep))}</td><td>${d.broken.length && d.floor === 1 ? `${d.g.rows - d.top} of ${d.g.rows}` : '–'}</td><td>${d.floor < lastFloor() && !d.old ? (d.gate ? 'Found' : 'Not found') : '–'}</td><td>${dash(d, num(d.ore))}</td><td>${dash(d, num(d.finds))}</td><td>${num(Math.round(d.hits / UNIT))}</td><td>${num(d.things)}</td></tr>`).join('')}</tbody></table></div>
    <p class="quiet">Deepest: how far the furthest rock broken is from the way in (a floor below: from the rope in its middle), 100% at the far end. Way down: its small room hidden in the rock (the first floor's in its top rows) broken into that day, the ladder there (from Mining level ${T.mining.floors[2].level} the floor below is open). Hits: in whole hits, a Wooden Pickaxe's full swing each (the rock counts eighths; a floor below's takes x${T.mining.deeper.hp} a floor). A day is kept here in short once it is two days old.</p>`;
}

/** The map's colours (mapPic), for its key. */
const MAP_KEY = [['Dug', DUG], ['Open from the start', dim('#8a7a68')], ['Dirt', dim('#4a3a2c')], ['Rock', dim('#3a3844')], ['Ore and finds', '', 'rb dim'], ['Way down', '#ff5a3a']];

export function mineMapPart(c) {
    const all = mineRows(c).map(dayOf);
    const today = new Date().toISOString().slice(0, 10);          // (the mine's day changes at midnight UTC)
    const floors = Array.from({ length: lastFloor() }, (_, k) => k + 1);
    const f = floors.includes(Number(c.ui.mfloor)) ? Number(c.ui.mfloor) : 1;
    const g = geoOf(f);
    // the floor's last three days, newest first; a floor nobody has dug in these days: its map of today, nothing dug
    const its = all.filter((d) => d.floor === f).slice(0, 3);
    const days = its.length ? its : [{ ...dayOf([mineKey(today, f), '', 0, 0, 0]), none: true }];
    const said = (d) => (d.none ? 'Nothing dug yet' : [`${num(d.broken.length)} ${d.broken.length === 1 ? 'rock' : 'rocks'}`, `${num(d.players)} ${d.players === 1 ? 'player' : 'players'}`,
        ...(f < lastFloor() && !d.old ? [d.gate ? 'way down found' : 'way down not found'] : [])].join(' · '));
    const pic = (d) => (d.old ? `<div class="mapgone" style="aspect-ratio:${g.cols}/${g.rows}">Dug on an older layout: no map</div>` : mapPic(d));
    return `${switcher('Which floor', 'mfloor', floors.map((n) => [n, `Floor ${n}`]), f)}
    <p class="lead">Floor ${f}: ${g.cols} x ${g.rows} cells${f > 1 ? `, opens at Mining level ${floorTune(f).level}` : ''}. ${its.length > 1 ? `Its last ${its.length} days, newest first.` : its.length ? 'Its last day dug.' : 'Nobody has dug it in the days kept: here is today\'s.'}</p>
    <div class="minemaps">${days.map((d) => `<figure>${pic(d)}<figcaption><b>${d.none ? 'Today' : shortDay(d.day)}</b><small>${said(d)}</small></figcaption></figure>`).join('')}</div>
    <div class="key under">${MAP_KEY.filter(([n]) => n !== 'Way down' || f < lastFloor()).map(([n, colour, cls]) => `<span class="${cls || ''}" style="--c:${colour || '#c86ad8'}">${n}</span>`).join('')}</div>`;
}

/** The packs found in rocks besides their finds (js/game/mine.js rockPack; mine.pack.<pack> and mine.rocks, counted since
 *  2026-12-31): how many of each, and one rock broken in how many gave one (the owner's pick: 1 in 700). */
function rockPacks(c) {
    const R = T.mining.rockPack;
    if (!R || !c.b.sums) return '';
    const got = keyed(c.b, 'mine.pack.'), rocks = one(c.b, 'mine.rocks'), all = Object.values(got).reduce((a, v) => a + v, 0);
    if (!rocks) return '';
    return `<p class="quiet">Packs found in rocks besides their finds (1 rock in ${num(R.oneIn)}; from Mining level ${R.advancedFrom}, ${R.advancedPct}% of them the Advanced one): ${all
        ? `${[R.pack, R.advanced].filter((id) => got[id]).map((id) => `${packPic(id)} ${num(got[id])} <small>${esc(T.packs[id].name)}</small>`).join(' · ')}, 1 in ${num(Math.round(rocks / all))} of the ${num(rocks)} rocks broken`
        : `none yet, of ${num(rocks)} rocks broken`} (counted since 31 December 2026).</p>`;
}

/** The Fortune Stone's and its shards' (js/game/fortune.js; counted since R16-7, server/record.js): the shards found and
 *  one rock in how many gave one, the Stones made (+1) and raised (to +2 to +5), and the cards the Stone added to the
 *  finds, by floor (and on how many rocks). */
function stoneCounts(c) {
    const F = T.fortune;
    if (!F || !c.b.sums) return '';
    const shards = one(c.b, 'mine.shard'), rocks = one(c.b, 'mine.rocks'), made = keyed(c.b, 'stone.make.'), on = keyed(c.b, 'mine.stone.'), added = keyed(c.b, 'mine.stone.added.');
    const floors = Object.keys(added).filter((k) => /^\d+$/.test(k)).map(Number).sort((a, b) => a - b), more = floors.reduce((a, f) => a + added[f], 0);
    const steps = F.steps.map((_, k) => made[k + 1] || 0);
    if (!shards && !steps.some(Boolean) && !more) return `<p class="quiet">${esc(CARDS[SHARD].name)}s (1 rock in ${[].concat(F.shardIn).map(num).join(' / ')} on floors 1 to ${[].concat(F.shardIn).length}, not dirt or chests): none found yet${rocks ? `, of ${num(rocks)} rocks broken` : ''}. No ${esc(CARDS[STONE].name)} made yet.</p>`;
    return `<p class="quiet">${art(SHARD)} ${esc(CARDS[SHARD].name)}s found: <b>${num(shards)}</b>${shards && rocks ? ` (1 in ${num(Math.round(rocks / shards))} of the ${num(rocks)} rocks broken; for the stone and ore rocks alone ${[].concat(F.shardIn).map(num).join(' / ')} on floors 1 to ${[].concat(F.shardIn).length})` : ''}
    · ${art(STONE)} ${esc(CARDS[STONE].name)}s made: <b>${num(steps[0])}</b>, raised ${steps.slice(1).map((n, k) => `to +${k + 2} ${num(n)}`).join(', ')}
    · cards the Stone added: <b>${num(more)}</b>${floors.length ? ` (${floors.map((f) => `floor ${f} ${num(added[f])} on ${num(on[f] || 0)} rocks`).join(', ')})` : ''}. Counted since the Stone came (R16-7).</p>`;
}

export function minersPart(c) {
    const list = (c.b.players || []).map((p, i) => ({ name: c.p[i]?.name || p.name, xp: p.mine || 0, cells: p.mineCells || 0, w: p.mineWork || {} }))
        .filter((x) => x.xp || x.cells || x.w.filled || x.w.scrapped).sort((a, b) => b.xp - a.xp);
    if (!list.length) return empty('Nobody has mined yet.');
    // the leaderboard's prizes paid (since 0.48.56): by tab and place
    const won = c.b.sums ? keyed(c.b, 'mine.prize.') : {}, TAB = { blocks: 'Most blocks broken', level: 'Mining level' };
    const prizes = Object.keys(TAB).map((t) => [t, [1, 2, 3].map((k) => won[`${t}.${k}`] || 0)]).filter(([, v]) => v.some(Boolean));
    return `${prizes.length ? `<p class="quiet">Leaderboard prizes paid: ${prizes.map(([t, v]) => `${TAB[t]} ${v.map((n, i) => `#${i + 1} ${num(n)}`).join(', ')}`).join(' · ')}</p>` : ''}${rockPacks(c)}${stoneCounts(c)}<div class="scroll"><table><thead><tr><th>Player</th><th>Mining level</th><th>Pickaxe</th><th>Rocks broken</th><th>Swings</th><th>Orders filled</th><th>Coins from the cart</th><th>Smelted</th><th>Things put down</th><th>Crystal veins</th><th>Fortune Shards found</th><th>Cards the Stone added</th><th>Supplies held</th></tr></thead><tbody>${list.map((x) =>
        `<tr><td>${esc(x.name)}</td><td>${num(miningInfo(x.xp).level)}</td><td>${esc((T.pickaxes.tiers[x.w.pick] || T.pickaxes.tiers[PICK_IDS[0]]).name)}</td><td>${num(x.cells)}</td><td>${num(x.w.hits || 0)}</td><td>${num(x.w.filled || 0)}</td><td>${num(x.w.scrapped || 0)}</td><td>${num(x.w.smelted || 0)}</td><td>${num(x.w.put || 0)}</td><td>${num(x.w.veins || 0)}</td><td>${num(x.w.log?.[SHARD] || 0)}</td><td>${num(x.w.stoneAdded || 0)}</td><td>${KIT_KINDS.filter((k) => x.w.kit?.[k]).map((k) => `${num(x.w.kit[k])} ${KIT_NAMES[k]}`).join(', ') || '–'}</td></tr>`).join('')}</tbody></table></div>`;
}

const LEVELS = [1, 10, 25, 50];
export function ordersPart(c) {
    const O = T.mining.orders, B = T.bonus, sum = (o) => Object.values(o).reduce((a, v) => a + v, 0);
    const packs = Object.entries(O.pack).map(([p]) => `${packPic(p)} ${esc(T.packs[p]?.name || p)}`).join(' or ');
    const filled = c?.b?.sums ? keyed(c.b, 'order.fill.') : {}, paid = c?.b?.sums ? gifts(c.b, 'order') : [];
    const w = B.weights, all = sum(w);
    return `<p>Three orders a day for each player, drawn from these by their Mining level (kept for the day, with their gifts). Each need grows by ${few(O.grow * 100)}% a level. An order pays ${O.coinsPct}% of what it takes is worth at the Market (the cart pays ${T.mining.scrapPct}%), Mining XP ${O.xpPct}% of it, and a gift: some of what the next pickaxe takes, of the things whose ore the player level has opened (${few((w.pick / all) * 100)}%), ores of the player level (${few((w.ore / all) * 100)}%), a geode (${few((w.geode / all) * 100)}%), Stardust (${few((w.dust / all) * 100)}%) or a pack (${few((w.pack / all) * 100)}%: ${packs}), among those open to the player. The first reroll of a day is free, then ${num(O.reroll)} coins.</p>
    ${c?.b?.sums ? `<p class="quiet">Filled in these days: <b>${num(sum(filled))}</b> · replaced: ${num(one(c.b, 'order.reroll'))}${paid.length ? ` · gifts paid: ${giftsText(paid)}` : ''}</p>` : ''}
    <div style="overflow-x:auto"><table><thead><tr><th>Order</th><th>From level</th>${c?.b?.sums ? '<th>Filled</th>' : ''}${LEVELS.map((l) => `<th>At level ${l}</th>`).join('')}</tr></thead><tbody>${O.list.map((o) =>
        `<tr><td><b>${esc(o.name)}</b></td><td>${o.from}</td>${c?.b?.sums ? `<td>${num(filled[o.id] || 0)}</td>` : ''}${LEVELS.map((l) => { const x = orderAt(o.id, l); return `<td>${l < o.from ? '–' : `${Object.entries(x.needs).map(([id, n]) => `${num(n)} ${name(id)}`).join("<br>")}<br><small>${num(x.coins)} coins · ${num(x.xp)} XP</small>`}</td>`; }).join('')}</tr>`).join('')}</tbody></table></div>`;
}

export function scrapPart() {
    const ids = Object.keys(CARDS).filter((id) => scrapPrice(id) > 0);
    const by = {};
    for (const id of ids) (by[CARDS[id].rarity] ||= []).push(id);
    return `<p>The cart buys any material but the jeweler's for ${T.mining.scrapPct}% of its Market worth, as many as a player likes.</p>
    <table><thead><tr><th>Rarity</th><th>Market worth</th><th>The cart pays</th><th>Materials</th></tr></thead><tbody>${Object.entries(by).sort((a, b) => scrapPrice(a[1][0]) - scrapPrice(b[1][0])).map(([r, list]) =>
        `<tr><td>${esc(r[0].toUpperCase() + r.slice(1))}</td><td>${num(T.market.material[r] ?? T.market.material.junk)}</td><td>${num(scrapPrice(list[0]))}</td><td>${num(list.length)}</td></tr>`).join('')}</tbody></table>`;
}

export function recipesPart() {
    const k = T.mining.kit;
    const does = { support: `hits within ${k.support.r} cells count x${k.support.times}`, lantern: `lights ${k.lantern.r} cells, shows rock ${k.lantern.see} cells off`, rail: `walk x${k.rail.speed}`, dynamite: `breaks the rock up to ${Math.floor(k.dynamite.r)} cells round (${blastSize()} rocks)`,
        // (the deep floors' items: js/game/mineitems.js)
        flare: 'shows today\'s way down on its floor to everybody there', ladder: 'down to the deepest floor reached today', drill: `a straight tunnel of ${k.drill.length} cells`,
        tonic: `swings x${k.tonic.times} for ${Math.round(k.tonic.ms / 60000)} min`, bell: `chests, geodes and fossils show through the rock for ${Math.round(k.bell.ms / 1000)} s`,
        brew: `+${k.brew.pct}% Fortune for ${Math.round(k.brew.ms / 60000)} min`, warp: 'back to the floor\'s rope', charge: `breaks the rock up to ${Math.floor(k.charge.r)} cells round (${blastSize('charge')} rocks)` };
    return `<div class="split2" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(320px,1fr));gap:16px">
    <div><p class="sub">The smelter</p><table><thead><tr><th>Makes</th><th>Of</th></tr></thead><tbody>${Object.entries(T.mining.smelt).map(([id, needs]) =>
        `<tr><td><span class="lab">${art(id)}${name(id)}</span></td><td>${needsText(needs)}</td></tr>`).join('')}</tbody></table></div>
    <div><p class="sub">The tool shed (put down in the day's mine, for everybody; at most ${num(T.mining.thingsMost)} a day)</p><table><thead><tr><th>Makes</th><th>Of</th><th>Does</th></tr></thead><tbody>${KIT_KINDS.map((kind) =>
        `<tr><td><span class="lab"><img class="art" src="assets/mine/kit-${kind}.png" alt="">${k[kind].makes > 1 ? `${k[kind].makes} ` : ''}${KIT_NAMES[kind]}</span></td><td>${needsText(k[kind].needs)}</td><td>${does[kind]}</td></tr>`).join('')}</tbody></table></div></div>${stoneSteps()}`;
}
/** The Fortune Stone's steps at the tool shed (js/data/tuning/fortune.js): each one's floor, the finds there, what it takes. */
function stoneSteps() {
    const F = T.fortune;
    if (!F) return '';
    return `<p class="sub">The tool shed: the ${esc(CARDS[STONE].name)} (made by a player who holds none, +1, then raised a step at a time; held, a rock's cards, but dirt's and the chests', come x these on its floors, by the pickaxe dug with (R16-9: ${stonePicks().map((id) => esc(T.pickaxes.tiers[id].name)).join(' and ')} their own, the others "Finds"): floor 1 x1, a floor past its last step by that step's; coins, packs and Mining XP as they are. The Heart of the Mountain's Fortune, ${T.mining.treasureBonus.mountain_heart.fortunePct}%, on top)</p>
    <table><thead><tr><th>Step</th><th>Floor</th><th>Finds</th>${stonePicks().map((id) => `<th>${esc(T.pickaxes.tiers[id].name)}</th>`).join('')}<th>Takes</th><th>Coins</th></tr></thead><tbody>${F.steps.map((st, k) =>
        `<tr><td><span class="lab">${art(STONE)}+${k + 1}</span></td><td>${num(k + 2)}</td><td>x${stoneTimes(k + 1, k + 2)}</td>${stonePicks().map((id) => `<td>x${stoneTimes(k + 1, k + 2, id)}</td>`).join('')}<td>${needsText(st.needs)}</td><td>${num(st.coins)}</td></tr>`).join('')}</tbody></table>`;
}

export function picksPart() {
    const P = T.pickaxes.tiers;
    return `<p>Made at the tool shed, each from the one before it (it goes into the new one). The best one held is the one dug with: a swing counts its hits on the rock, x${T.mining.kit.support.times} beside a support; on rock one harder than it, half; harder still, nothing. The swings' pace is the same for all.</p>
    <div class="scroll"><table><thead><tr><th>Pickaxe</th><th>Mining level</th><th>A swing</th><th>Hardness</th><th>Takes</th><th>Coins</th></tr></thead><tbody>${PICK_IDS.map((id) => {
        const p = P[id], price = pickPrice(id);
        return `<tr><td><span class="lab"><img class="art" src="assets/art/gear-pick_${id}.png" alt="">${esc(p.name)}</span></td><td>${num(p.level)}</td><td>${p.power} ${p.power === 1 ? 'hit' : 'hits'} (${num(Math.round(p.power * UNIT))} eighths)</td><td>${num(p.hardness)}</td><td>${price ? `<span class="lab">1 ${esc(P[pickBefore(id)].name)}</span> ${needsText(price.needs)}` : 'Everybody has it'}</td><td>${price ? num(price.coins) : '–'}</td></tr>`;
    }).join('')}</tbody></table></div>`;
}

/** Whether a kind of rock lies on a floor: an ore where the floor's ore bands have it (T.mining.ores, T.mining.floors),
 *  a way down on a floor with one below it. */
const lies = (kind, f) => (ALL_ORES.includes(kind) ? floorTune(f).ores.some((b) => b.kinds[kind] > 0) : kind === 'gate' ? f < lastFloor() : true);
export function hardPart() {
    const D = T.mining.deeper, floors = Array.from({ length: lastFloor() }, (_, k) => k + 1);
    const short = (id) => esc(T.pickaxes.tiers[id].name.replace(/ Pickaxe$/, ''));
    return `<p>Hardness, the owner's rule: a rock as hard as the pickaxe or softer takes its swings in full; one harder, each counts half (twice the swings); two or more harder, a swing does nothing (the page does not swing, the server counts none, the toast names the least pickaxe that breaks it). A floor down: every rock x${D.hp} the hits and +${D.hard} hardness, x${D.xp} the XP. Below: the swings that break a rock alone, without a support (a support halves them); –: that pickaxe does not break it; blank: not on that floor.</p>
    <div class="scroll"><table><thead><tr><th rowspan="2">Rock</th>${floors.map((f) => `<th colspan="${1 + PICK_IDS.length}">Floor ${f}</th>`).join('')}</tr>
    <tr>${floors.map(() => `<th>Hardness</th>${PICK_IDS.map((id) => `<th>${short(id)} (${T.pickaxes.tiers[id].hardness})</th>`).join('')}`).join('')}</tr></thead><tbody>${ROCK_KINDS.map((k) =>
        `<tr><td>${esc(k)}</td>${floors.map((f) => (lies(k, f) ? `<td>${num(hardOf(k, f))}</td>${PICK_IDS.map((id) => { const n = swingsFor(id, k, f); return `<td>${n === Infinity ? '–' : num(n)}</td>`; }).join('')}` : `<td></td>${PICK_IDS.map(() => '<td></td>').join('')}`)).join('')}</tr>`).join('')}</tbody></table></div>`;
}

/** The Mountains' parts, for admin/parts.js CATS (a part's fifth: its number, see the top of parts.js). */
export const MOUNTAIN_PARTS = [['The mine, day by day', 12, mineDaysPart, 0, 29], ['What was dug', 12, mineMapPart, 0, 47], ['Who mines', 12, minersPart, 0, 48],
    ['Order board: every order', 12, ordersPart, 1, 49], ['Smelter and tool shed', 12, recipesPart, 0, 50], ['Pickaxes', 12, picksPart, 0, 51], ['Hardness: the swings a rock takes', 12, hardPart, 0, 52], ['Cart: what it pays', 6, scrapPart, 0, 53]];
