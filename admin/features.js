// The owner's page: each feature of the game its own part (rule 15, the owner, 2026-12-30: "all features of the game must
// be tracked on the admin panel in an useful way"). What is counted is server/record.js features(), by the day, from
// version 0.48.52 on; the places' players a day are its PLACE (admin/numbers.js PLACES). It only shows things.
//
// Each part answers what the owner would ask of the feature: is it used (how many, how often), is it too hard or too
// easy (the share that wins, lands, is done), and what it gives out.
import { CARDS } from '../js/data/cards.js';
import { T } from '../js/data/tuning.js';
import { BADGES } from '../js/game/sheet.js';
import { LANGS } from '../js/lang/index.js';
import * as N from './numbers.js';
import { art, empty, esc, few, grid, icon, num, packPic, rows, tier, tierName, tiles } from './view.js';

const FROM = 'Counted from version 0.48.52 on: nothing counted yet.';
const { sum } = N;
const total = (o) => sum(Object.values(o));
const pct = (v, of) => (of ? `${few((v / of) * 100)}%` : '–');
const words = (id) => String(id).replace(/[_-]+/g, ' ').replace(/([a-z])([A-Z])/g, '$1 $2').replace(/^./, (c) => c.toUpperCase());
/** A thing's name: its card's, an item's, a pack's, or its id in words. */
const named = (id) => CARDS[id]?.name || T.items?.[id]?.name || T.packs?.[id]?.name || words(id);
const pic = (id, text = named(id)) => `<span class="lab">${CARDS[id] ? art(id) : ''}<span>${esc(text)}</span></span>`;
const per = (b) => (b.days === 1 ? 'today' : b.days ? `in ${b.days} days` : 'in all');
const RARITIES = ['junk', 'basic', 'common', 'uncommon', 'rare', 'superior', 'exotic', 'epic', 'heroic', 'mythic', 'legendary'];
const byRarity = (a, b) => RARITIES.indexOf(a) - RARITIES.indexOf(b);
/** The players a day at a place (admin/numbers.js places), or null. */
const daily = (c, id) => N.places(c.b).find((x) => x.id === id) || null;
const playersTile = (c, id, pic_ = 'people') => {
    const p = daily(c, id);
    return [pic_, 'Players a day', p ? few(p.players) : '–', p ? `${few(p.times)} moves a day` : 'none yet'];
};
/** A list of { id: n } as a table: name, how many, its share. */
const countGrid = (gid, o, head, nameOf = (id) => esc(named(id)), first = 10) => {
    const all = total(o);
    const list = Object.entries(o).map(([id, n]) => ({ id, n, name: nameOf(id) }));
    return list.length ? grid(gid, { by: 'n', first, list, cols: [{ k: 'name', n: head, show: (r) => r.name, by: (r) => String(r.name) }, { k: 'n', n: 'How many', show: (r) => num(r.n) }, { k: 's', n: 'Share', by: (r) => r.n, show: (r) => pct(r.n, all) }] }) : '';
};
const barList = (o, nameOf = (id) => esc(named(id)), width = '150px') => rows(Object.entries(o).sort((a, b) => b[1] - a[1]).map(([id, v]) => ({ lab: nameOf(id), v })), width);

// ---- the Giant: swings, damage, the Giants felled, what was paid
const giantPart = (c) => {
    const b = c.b, sw = N.one(b, 'giant.swing');
    if (!sw && !N.one(b, 'giant.paid')) return empty(FROM);
    const dmg = N.one(b, 'giant.dmg'), relics = N.keyed(b, 'giant.relic.');
    const paid = N.one(b, 'giant.paid'), short = N.one(b, 'giant.short'), escaped = N.one(b, 'giant.escaped');
    return `${tiles([playersTile(c, 'giant', 'fury'), ['dmg', 'Swings', num(sw), per(b)], ['hp', 'Damage a swing', sw ? num(Math.round(dmg / sw)) : '–', `${num(dmg)} in all`],
        ['elder', 'Giants felled', num(N.one(b, 'giant.fell')), 'by a last swing']])}
    <p class="sub">Swings</p>${rows([{ lab: 'With a friend close by (stronger)', v: N.one(b, 'giant.together') }, { lab: 'With the catapult\'s boulder', v: N.one(b, 'giant.boulder') }, { lab: 'Catapult gifts', v: N.one(b, 'giant.build') }], '220px')}
    <p class="sub">When a Giant fell or got away</p>${rows([{ lab: 'Paid its share', v: paid }, { lab: 'Too small a share: nothing', v: short }, { lab: 'Got away (not felled in its week)', v: escaped }], '220px')}
    ${total(relics) ? `<p class="sub">Relics dropped</p>${countGrid('giantrelics', relics, 'Relic', (id) => pic(id))}` : '<p class="quiet">No relic dropped in these days.</p>'}`;
};

// ---- the Forest: wild fights by ring, the boss's loot by party size
const RING = (r) => (r === 'old' ? 'Wild (before tall grass)' : T.forest.rings[r] ? `Ring ${Number(r) + 1} <small>levels ${T.forest.rings[r].levels.join('–')}${T.forest.rings[r].follow ? ', up with the creature' : ''}</small>` : esc(r));
const forestPart = (c) => {
    const b = c.b, n = N.keyed(b, 'forest.n.'), won = N.keyed(b, 'forest.won.'), party = N.keyed(b, 'boss.party.');
    if (!total(n) && !N.one(b, 'boss.claim')) return empty(FROM);
    const list = Object.keys(n).map((r) => ({ r, n: n[r], won: won[r] || 0 }));
    return `${tiles([playersTile(c, 'forest', 'splat'), ['dmg', 'Wild fights', num(total(n)), per(b)], ['crown', 'Won', pct(total(won), total(n)), `${num(total(won))} fights`], ['elder', 'Boss loot claimed', num(N.one(b, 'boss.claim')), 'after a boss fell']])}
    <p class="sub">By ring of tall grass</p>${grid('forestrings', { by: 'n', list, cols: [{ k: 'r', n: 'Ring', show: (x) => RING(x.r), by: (x) => x.r }, { k: 'n', n: 'Fights', show: (x) => num(x.n) }, { k: 'won', n: 'Won', by: (x) => x.won / x.n, show: (x) => pct(x.won, x.n) }] })}
    ${total(party) ? `<p class="sub">Boss parties, by size</p>${barList(party, (k) => `${k} players`, '110px')}` : ''}
    <p class="quiet">How each card does in the Forest: Card power, Every card in fights, Forest.</p>`;
};

// ---- the Deep: where the players stall, who leaves, its dust and prizes
const deepPart = (c) => {
    const b = c.b, tr = N.keyed(b, 'deep.try.'), won = N.keyed(b, 'deep.won.');
    if (!total(tr)) return empty(FROM);
    const list = Object.keys(tr).map((st) => ({ st: Number(st), n: tr[st], won: won[st] || 0 }));
    const prizes = N.keyed(b, 'deep.prize.');
    return `${tiles([playersTile(c, 'deep', 'mark-fight'), ['dmg', 'Fights', num(total(tr)), per(b)], ['crown', 'Won', pct(total(won), total(tr)), `${num(total(won))} fights`], ['star', 'Stardust paid', num(N.one(b, 'deep.dust')), `${num(N.one(b, 'deep.left'))} left a fight`]])}
    <p class="sub">By stage: where players stall (a low share won)</p>${grid('deepstages', { by: 'st', list, cols: [{ k: 'st', n: 'Stage', show: (x) => `${x.st}${x.st % T.deep.bossEvery === 0 ? ' <small>Boss</small>' : ''}` }, { k: 'n', n: 'Fights', show: (x) => num(x.n) }, { k: 'won', n: 'Won', by: (x) => x.won / x.n, show: (x) => pct(x.won, x.n) }] })}
    <p class="quiet">Stage 1 is as strong as Trail stage ${T.deep.from}, each next one ${T.deep.step} Trail stages more (4 till 31 December 2026: a stage counted before then was harder).</p>
    ${total(prizes) ? `<p class="quiet">Weekly prizes paid: ${Object.entries(prizes).sort((a, b_) => a[0] - b_[0]).map(([p, v]) => `place ${p}: ${num(v)}`).join(' · ')}</p>` : ''}`;
};

// ---- fishing: casts by water, what bit by rarity and how much of it was landed, by hand or by the auto rod
const fishPart = (c) => {
    const b = c.b, casts = N.keyed(b, 'fish.cast.'), land = N.keyed(b, 'fish.land.'), lost = N.keyed(b, 'fish.lost.');
    if (!total(casts) && !total(land)) return empty(FROM);
    const rowsOf = {};
    const row = (water, rarity) => (rowsOf[`${water}.${rarity}`] ||= { water, rarity, hand: 0, handLost: 0, auto: 0 });
    for (const [k, v] of Object.entries(land)) { const [how, water, rarity] = k.split('.'); if (how === 'auto') row(water, rarity).auto += v; else row(water, rarity).hand += v; }
    for (const [k, v] of Object.entries(lost)) { const [how, water, rarity] = k.split('.'); if (how !== 'auto') row(water, rarity).handLost += v; }
    const list = Object.values(rowsOf).sort((a, b_) => (a.water === b_.water ? byRarity(a.rarity, b_.rarity) : a.water < b_.water ? -1 : 1));
    const hand = sum(list.map((r) => r.hand)), handLost = sum(list.map((r) => r.handLost)), auto = sum(list.map((r) => r.auto));
    const kinds = N.keyed(b, 'fish.kind.'), baits = N.keyed(b, 'fish.bait.');
    return `${tiles([playersTile(c, 'water', 'fish'), ['rod', 'Casts', num(total(casts)), Object.entries(casts).map(([w, v]) => `${words(w)} ${num(v)}`).join(' · ')],
        ['fish', 'Landed by hand', pct(hand, hand + handLost), `${num(hand)} of ${num(hand + handLost)} bites`], ['fxp', 'Fishing XP', num(N.one(b, 'fish.xp')), `${num(N.one(b, 'fish.level'))} levels gained`]])}
    <p class="sub">What bit, and how much was landed</p>${grid('fishrarity', { by: 'n', list: list.map((r) => ({ ...r, n: r.hand + r.handLost + r.auto })), cols: [
        { k: 'water', n: 'Water', show: (r) => words(r.water) }, { k: 'rarity', n: 'Rarity', by: (r) => RARITIES.indexOf(r.rarity), show: (r) => tier(r.rarity) },
        { k: 'n', n: 'Bites', show: (r) => num(r.n) }, { k: 'hand', n: 'Landed by hand', by: (r) => (r.hand + r.handLost ? r.hand / (r.hand + r.handLost) : -1), show: (r) => pct(r.hand, r.hand + r.handLost) },
        { k: 'auto', n: 'Auto rod', show: (r) => num(r.auto) }] })}
    ${auto ? `<p class="quiet">The auto rod landed ${num(auto)} (it always lands).</p>` : ''}
    ${total(kinds) ? `<p class="sub">What was caught</p>${barList(kinds, (k) => ({ card: 'Fish and finds', pack: 'Packs', part: 'Rod parts', roe: 'Roe', otter: 'Otters' }[k] || words(k)))}` : ''}
    ${packsHooked(b, hand + auto)}
    ${total(baits) ? `<p class="sub">Bait used</p>${barList(baits, (k) => `${icon(`bait-${k}`)} ${esc(words(k))}`)}` : ''}`;
};

/** The packs hooked (fish.pack.<hand|auto|otter>.<pack>, counted since 2026-12-31): by pack, how each came, and one catch
 *  in how many landed by hand and by the auto rod it was (the Fishing Pack: about 1 in 40 by hand, the owner's pick of
 *  2026-12-31; the auto rod hooks packs half as often). */
const packsHooked = (b, landed) => {
    const by = {};
    for (const [k, v] of Object.entries(N.keyed(b, 'fish.pack.'))) {
        const i = k.indexOf('.'), how = k.slice(0, i), row = (by[k.slice(i + 1)] ||= { id: k.slice(i + 1), hand: 0, auto: 0, otter: 0 });
        if (how in row) row[how] += v;
    }
    const list = Object.values(by).map((r) => ({ ...r, n: r.hand + r.auto + r.otter }));
    if (!list.length) return '';
    return `<p class="sub">Packs hooked</p>${grid('fishpacks', { by: 'n', list, cols: [
        { k: 'name', n: 'Pack', by: (r) => named(r.id), show: (r) => `<span class="lab">${packPic(r.id)}<span>${esc(named(r.id))}</span></span>` },
        { k: 'hand', n: 'By hand', show: (r) => num(r.hand) }, { k: 'auto', n: 'Auto rod', show: (r) => num(r.auto) }, { k: 'otter', n: 'Otters', show: (r) => num(r.otter) },
        { k: 'in', n: 'One catch in', by: (r) => (r.hand + r.auto ? landed / (r.hand + r.auto) : null), show: (r) => (r.hand + r.auto && landed ? num(Math.round(landed / (r.hand + r.auto))) : '–') }] })}
    <p class="quiet">One catch in: of the catches landed by hand and by the auto rod (the otters' not counted). Counted since 31 December 2026, when the Fishing Packs came into the catches.</p>`;
};

// ---- the River's work places: how often each is used, and what it gave
const RIVER_NAMES = { otters: 'Otters sent to work', basket: 'Otter baskets emptied', hut: 'Old fisher\'s orders', dam: 'Beaver dam', shed: 'Drying shed', campfire: 'Campfire', bottle: 'Bottles opened', dig: 'Digging (map)',
    rod: 'Rods built (workshop)', otterrod: 'Otter rods bought', shedup: 'Shed upgrades', campfireup: 'Campfire upgrades' };
/** A rod part's picture and name, with the rod it goes into. */
const partName = (k) => {
    const rod = Object.values(T.fishing.rods).find((r) => r.parts?.includes(k));
    return `<span class="lab"><img class="ic" src="assets/art/gear-${esc(k)}.png" alt=""><span>${esc(T.fishing.river.parts[k] || words(k))}${rod ? ` <small>${esc(rod.name)}</small>` : ''}</span></span>`;
};
const rodName = (id) => `<span class="lab"><img class="ic" src="assets/art/gear-${esc(id)}.png" alt=""><span>${T.fishing.rods[id] ? `${esc(T.fishing.rods[id].name)} ${tier(T.fishing.rods[id].rarity)}` : esc(words(id))}</span></span>`;
const riverPart = (c) => {
    const b = c.b, uses = N.keyed(b, 'river.n.'), got = N.keyed(b, 'river.got.'), coins = N.keyed(b, 'river.coins.'), dishes = N.keyed(b, 'river.dish.');
    const parts = N.keyed(b, 'river.part.'), rods = N.keyed(b, 'river.rod.');
    if (!total(uses) && !total(parts)) return empty(FROM);
    const list = Object.keys(uses).map((k) => ({ k, n: uses[k], got: got[k] || 0, coins: coins[k] || 0 }));
    return `${list.length ? grid('riverplaces', { by: 'n', list, cols: [{ k: 'k', n: 'Place', show: (r) => esc(RIVER_NAMES[r.k] || words(r.k)) }, { k: 'n', n: 'Times used', show: (r) => num(r.n) },
        { k: 'got', n: 'Things got', show: (r) => (r.got ? num(r.got) : '–') }, { k: 'coins', n: 'Coins paid', show: (r) => (r.coins ? num(r.coins) : '–') }] }) : ''}
    <p class="quiet">Things got: cards, packs, dishes, bait and map pieces.</p>
    ${total(dishes) ? `<p class="sub">Cooked at the campfire</p>${countGrid('riverdishes', dishes, 'Dish')}` : ''}
    <div class="two"><div><p class="sub">Rod parts found in the fish run</p>${total(parts) ? countGrid('riverparts', parts, 'Part', partName) : '<p class="quiet">None found in these days.</p>'}</div>
    <div><p class="sub">Rods built at the workshop</p>${total(rods) ? countGrid('riverrods', rods, 'Rod', rodName) : '<p class="quiet">None built in these days.</p>'}</div></div>
    <p class="quiet">A part comes only for the next rod to build (the Leaping Salmon Rod's four, one run cast in ${num(T.fishing.river.run.partIn)}; ${Object.values(T.fishing.rods).filter((r) => r.from).map((r) => `the ${esc(r.name)}'s ${r.parts.length} once its ${esc(T.fishing.rods[r.from].name)} is built, one in ${num(r.partIn || T.fishing.river.run.partIn)}`).join('; ')}). Parts by part and rods by rod: counted since the Stormcaller and Leviathan rods came (January 2027).</p>`;
};

// ---- the Museum: gifts by wing, visitors served, firsts, what it paid
const museumPart = (c) => {
    const b = c.b, gives = N.one(b, 'museum.give'), wings = N.keyed(b, 'museum.wing.');
    if (!gives && !N.one(b, 'museum.wish')) return empty(FROM);
    // (a first's pay comes by letter: what it held is counted with the first, museum.first.)
    const coins = N.one(b, 'coin+.museumClaim') + N.one(b, 'coin+.museumWish') + N.one(b, 'museum.first.coins'), dust = N.one(b, 'dust+.museumClaim') + N.one(b, 'dust+.museumWish') + N.one(b, 'museum.first.dust');
    return `${tiles([playersTile(c, 'museum', 'type-relic'), ['type-relic', 'Things given', num(gives), per(b)], ['people', 'Visitors served', num(N.one(b, 'museum.wish')), `${num(N.one(b, 'museum.first'))} firsts in the game`],
        ['coin', 'Paid', num(coins), `and ${num(dust)} Stardust`]])}
    ${total(wings) ? `<p class="sub">Given, by wing</p>${barList(wings, (w) => esc(words(w)))}` : ''}`;
};

// ---- the Magic tower: stars put on cards, cards turned to Stardust, the font's blessings (with the upgrades)
const magicPart = (c) => {
    const b = c.b, stars = N.keyed(b, 'magic.star.'), font = N.tries(b, 'up.magic.');
    if (!total(stars) && !N.one(b, 'magic.dusted') && !font.length) return empty(FROM);
    const dustIn = N.keyed(b, 'dust+.'), dustOut = N.keyed(b, 'dust-.');
    return `${tiles([playersTile(c, 'magic', 'type-magic'), ['star', 'Stars put on', num(total(stars)), `${num(N.one(b, 'magic.copy'))} with a copy`], ['kind-creature', 'Cards turned to Stardust', num(N.one(b, 'magic.dusted')), `${num(N.one(b, 'magic.dust'))} Stardust`],
        ['kind-blessing', 'Font: blessed', pct(sum(font.map((x) => x.ok)), sum(font.map((x) => x.n))), `${num(sum(font.map((x) => x.n)))} tries`]])}
    ${total(stars) ? `<p class="sub">Stars reached</p>${barList(stars, (k) => `${'★'.repeat(Math.min(Number(k), 10))} <small>${k}</small>`, '160px')}` : ''}
    <div class="two"><div><p class="sub">Stardust in, by where</p>${total(dustIn) ? barList(dustIn, (k) => esc(words(k)), '130px') : empty('None.')}</div>
    <div><p class="sub">Stardust out, by where</p>${total(dustOut) ? barList(dustOut, (k) => esc(words(k)), '130px') : empty('None.')}</div></div>`;
};

// ---- the Forge, the Blacksmith, the Jeweler: upgrades by station and level (are they too hard?), crafts, regrinds, smelts, jewels
const STATION = { forge: 'Forge', anvil: 'Anvil', magic: 'Blessing font' };
const smithsPart = (c) => {
    const b = c.b, ups = N.tries(b, 'up.'), crafts = N.keyed(b, 'craft.'), reroll = N.keyed(b, 'reroll.'), smelt = N.keyed(b, 'smelt.hits.'), polish = N.keyed(b, 'jewel.polish.'), make = N.keyed(b, 'jewel.make.');
    if (!ups.length && !total(crafts) && !total(reroll) && !total(smelt) && !total(make) && !total(polish)) return empty(FROM);
    const list = ups.map(({ x, n, ok }) => { const [at, to] = x.split('.'); return { at, to: Number(to), n, ok, two: N.one(b, `up.${x}.two`) }; });
    return `${tiles([playersTile(c, 'forge', 'anvil'), ['anvil', 'Upgrade tries', num(sum(list.map((x) => x.n))), `${pct(sum(list.map((x) => x.ok)), sum(list.map((x) => x.n)))} worked`],
        ['kind-equipment', 'Crafted', num(total(crafts)), per(b)], ['type-gem', 'Jewels made', num(total(make)), `${num(total(polish))} gems polished`]])}
    ${list.length ? `<p class="sub">Upgrades, by station and the + tried for</p>${grid('upgrades', { by: 'n', list, cols: [{ k: 'at', n: 'Where', show: (x) => esc(STATION[x.at] || words(x.at)) }, { k: 'to', n: 'Tried for', show: (x) => `+${x.to}` },
        { k: 'n', n: 'Tries', show: (x) => num(x.n) }, { k: 'ok', n: 'Worked', by: (x) => x.ok / x.n, show: (x) => pct(x.ok, x.n) }, { k: 'two', n: 'Two at once', hide: true, show: (x) => (x.two ? num(x.two) : '–') }] })}` : ''}
    ${total(crafts) ? `<p class="sub">Crafted, by recipe</p>${countGrid('crafts', crafts, 'Recipe', (id) => pic(T.recipes?.[id]?.makes || id))}` : ''}
    ${total(reroll) ? `<p class="sub">Ground again at the grindstone</p>${rows([{ lab: 'Came out better', v: reroll.up || 0 }, { lab: 'Came out worse', v: reroll.down || 0 }, { lab: 'The same', v: reroll.same || 0 }], '150px')}` : ''}
    ${total(smelt) ? `<p class="sub">Smelted at the furnace, by hits</p>${barList(smelt, (k) => `${k} hits`, '90px')}` : ''}
    ${total(make) ? `<p class="sub">Jewels made</p>${countGrid('jewels', make, 'Jewel', (id) => pic(id))}` : ''}`;
};

// ---- the pets and the clothes
const shopsPart = (c) => {
    const b = c.b, bought = N.keyed(b, 'pet.buy.'), tags = N.keyed(b, 'pet.tag.'), made = N.keyed(b, 'pet.made.'), food = N.keyed(b, 'pet.bought.'), pats = N.keyed(b, 'pet.pat.'), clothes = N.keyed(b, 'clothes.');
    if (!total(bought) && !N.one(b, 'pet.feed') && !total(pats) && !total(clothes) && !total(made) && !total(food)) return empty(FROM);
    return `${tiles([playersTile(c, 'pets', 'heart'), ['heart', 'Pets bought', num(total(bought)), `${num(total(tags))} tags`], ['food', 'Meals given', num(N.one(b, 'pet.feed')), `${num(N.one(b, 'pet.grown'))} pets grown`],
        ['kind-equipment', 'Clothes sold', num(total(clothes)), `${num(N.one(b, 'coin-.clothesBuy'))} coins`]])}
    <div class="two"><div>${total(bought) ? `<p class="sub">Pets bought</p>${barList(bought, (k) => esc(words(k)), '110px')}` : ''}
    ${total(pats) ? `<p class="sub">A pat gave</p>${barList(pats, (k) => ({ pack: 'A pack', material: 'A material', nothing: 'Nothing' }[k] || esc(k)), '110px')}` : ''}</div>
    <div><p class="sub">Pet food</p>${rows([{ lab: 'Made at the mixing table', v: total(made) }, { lab: 'Bought', v: total(food) }], '170px')}</div></div>
    ${total(clothes) ? `<p class="sub">Clothes sold</p>${countGrid('clothessold', clothes, 'Piece', (id) => esc(words(id)))}` : ''}
    <p class="quiet">Who has and wears what: All cards, Clothes.</p>`;
};

// ---- the merchants and the night market
const tradePart = (c) => {
    const b = c.b, merch = N.keyed(b, 'merch.'), night = N.keyed(b, 'night.buy.'), stars = N.keyed(b, 'night.star.');
    if (!total(merch) && !total(night) && !N.one(b, 'night.moth') && !N.one(b, 'night.leaf') && !total(stars)) return empty(FROM);
    const mName = (k) => esc(T.merchants.kinds[k]?.name || words(k));
    return `${tiles([playersTile(c, 'merchant', 'bell'), ['bell', 'Merchant trades', num(total(merch)), per(b)], playersTile(c, 'night', 'star').map((x, i) => (i === 1 ? 'Night players a day' : x)),
        ['moon', 'Night market sales', num(total(night)), `${num(N.one(b, 'coin-.nightBuy'))} coins`]])}
    <div class="two"><div>${total(merch) ? `<p class="sub">Trades, by merchant</p>${barList(merch, mName, '130px')}` : ''}</div>
    <div><p class="sub">Night life</p>${rows([{ lab: 'Moths caught', v: N.one(b, 'night.moth') }, { lab: 'Moon leaves picked', v: N.one(b, 'night.leaf') }, ...Object.entries(stars).map(([k, v]) => ({ lab: `Falling stars: ${esc(words(k))}`, v }))], '170px')}</div></div>
    ${total(night) ? `<p class="sub">Night market sales</p>${countGrid('nightsales', night, 'Thing', (id) => (T.packs[id] ? `<span class="lab">${packPic(id)}${esc(named(id))}</span>` : pic(id)))}` : ''}`;
};

// ---- the town: gifts to each project, marks and bingo lines paid (the buildings: Switches, Town buildings; the townsfolk: their part)
const townPart = (c) => {
    const b = c.b, gives = N.keyed(b, 'town.give.'), pieces = N.keyed(b, 'town.pieces.'), marks = N.keyed(b, 'town.mark.');
    if (!total(gives) && !total(marks) && !N.one(b, 'bingo.line')) return empty(FROM);
    const proj = (id) => esc(T.town.projects.find((p) => p.id === id)?.name || words(id));
    const list = Object.keys(gives).map((id) => ({ id, n: gives[id], pieces: pieces[id] || 0 }));
    return `${tiles([['people', 'Gifts to projects', num(total(gives)), per(b)], ['type-wood', 'Pieces given', num(total(pieces)), `${num(N.one(b, 'coin+.townGive'))} coins paid back`],
        ['crown', 'Marks paid', num(total(marks)), Object.entries(marks).map(([m, v]) => `${words(m)} ${num(v)}`).join(' · ') || '–'], ['star', 'Bingo lines paid', num(N.one(b, 'bingo.line')), 'each a prize']])}
    ${list.length ? `<p class="sub">By project</p>${grid('townprojects', { by: 'n', list, cols: [{ k: 'id', n: 'Project', show: (r) => proj(r.id) }, { k: 'n', n: 'Gifts', show: (r) => num(r.n) }, { k: 'pieces', n: 'Pieces', show: (r) => num(r.pieces) }] })}` : ''}`;
};

// ---- the small ones: Luck levels, helpers lent, badges, languages, the places seen for the first time
const badgeName = (id) => esc(BADGES.find((x) => x.id === id)?.name || words(id));
const smallPart = (c) => {
    const b = c.b, got = N.keyed(b, 'badge.got.'), worn = N.keyed(b, 'badge.wear.'), seen = N.keyed(b, 'seen.');
    const langs = Object.keys(LANGS).map((l) => ({ l, users: (b.did.find((d) => d[0] === `lang.${l}`) || [])[2] || 0 }));
    const anything = N.one(b, 'luck.xp') || N.one(b, 'lend.fight') || N.one(b, 'lend.set') || total(got) || total(seen) || sum(langs.map((x) => x.users));
    if (!anything) return empty(FROM);
    return `${tiles([['luck', 'Luck levels reached', num(N.one(b, 'luck.lv')), `${num(N.one(b, 'luck.xp'))} Luck XP`], ['lend', 'Fights with a lent helper', num(N.one(b, 'lend.fight')), `${pct(N.one(b, 'lend.win'), N.one(b, 'lend.fight'))} won`],
        ['lend', 'Helpers lent', num(N.one(b, 'lend.set')), `${num(N.one(b, 'lend.take'))} taken back · ${num(N.one(b, 'lend.paid'))} wins paid`], ['crown', 'Badges earned', num(total(got)), `${num(total(worn))} put on`]])}
    <div class="two"><div><p class="sub">Players by language</p>${rows(langs.map((x) => ({ lab: esc(LANGS[x.l]), v: x.users })), '110px')}
    <p class="quiet">Players who played in it in these days.</p></div>
    <div>${total(got) ? `<p class="sub">Badges earned</p>${barList(got, badgeName, '170px')}` : ''}</div></div>
    ${total(seen) ? `<p class="sub">First visits: the places players open for the first time (the tutorial's path)</p>${countGrid('firstseen', seen, 'Place', (id) => esc(words(id)), 15)}` : ''}`;
};

/** The headings these parts are in, for admin/parts.js CATS (a part's numbers: never changed, the next free each). */
export const FEATURE_CATS = (townsfolk) => [          // (`townsfolk`: their parts, drawn in admin/parts.js and admin/folktrades.js)
    ['fights', 'dmg', 'Fights', 'The Forest, the Giant and the Deep: how often they are fought, and won.', [['Forest fights', 12, forestPart, 1, 58], ['The Giant', 12, giantPart, 1, 57], ['The Deep', 12, deepPart, 1, 59]], 1],
    ['water', 'fish', 'Lake and River', 'Fishing, and the River\'s work places.', [['Fishing', 12, fishPart, 1, 60], ['The River\'s places', 12, riverPart, 1, 61]], 1],
    ['shops', 'bell', 'Shops', 'What the Museum, the Magic tower, the smiths, the pet and clothes shops, the merchants and the night market are used for.',
        [['Museum', 6, museumPart, 1, 62], ['Magic tower', 6, magicPart, 1, 63], ['Forge, Blacksmith, Jeweler', 12, smithsPart, 1, 64], ['Pets and clothes', 12, shopsPart, 1, 65], ['Merchants and night market', 12, tradePart, 1, 66]], 1],
    ['town', 'people', 'Town', 'Town projects, bingo and the townsfolk.', [['Town projects and bingo', 12, townPart, 1, 67], ...townsfolk], 1],
    ['extras', 'luck', 'Smaller things', 'Luck levels, helpers lent, badges, languages, and the places players open first.', [['Smaller things', 12, smallPart, 1, 68]], 1],
];
