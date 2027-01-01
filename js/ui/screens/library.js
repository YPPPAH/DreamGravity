// The Library's wiki (what is worth knowing, in numbers taken from the rules themselves, so it is
// never out of date) and its crystal ball (which creatures anybody has found, in the whole game).
import { T, RARITY } from '../../data/tuning.js';
import { CARDS, CARD_IDS } from '../../data/cards.js';
import { packOdds, packSize } from '../../game/packs.js';
import { farmXp } from '../../game/stages.js';
import { coinsPerHour } from '../../game/idle.js';
import { countOf, upgradeChance } from '../../game/cards.js';
import { SHOP_PACKS, shopLevel } from '../../game/shop.js';
import { h, icon, pix, num, fill, duration, setText } from '../dom.js';
import { LANG, t, said } from '../../lang/index.js';
import { designEl } from '../card.js';
import { levelLine, levelFacts } from './level.js';
import { luckLine, luckFacts } from './luck.js';
import { luckOff } from '../../game/luck.js';
import { dustIcon } from './magic.js';
import { packImg, packName } from './packs.js';
import { eventAt } from '../../game/event.js';
import { oddsOf } from '../../game/expeditions.js';
import { poolOdds, fishOdds, needleOf, FISH_IDS, TREASURE_IDS, masteryXpFor, fishOf, RUN_CREATURES, nightFish, BUILT_IDS } from '../../game/fishing.js';
import { nightPool } from '../../game/forest.js';
import { POOLS, TREASURES_OF, TIERS, pctText, respawnFor, tierName } from '../../game/forage.js';
import { now, dateKey } from '../platform.js';
import { editionIcon, treasureBonusText } from '../card.js';
import { featureOn } from '../../data/features.js';
import { miningInfo, ROCK_KINDS, hardOf, floorMore } from '../../game/mine.js';
import { KIT_KINDS, KIT_NAMES } from '../../game/minework.js';
import { PICK_IDS, pickBefore, pickPrice } from '../../game/pickaxes.js';
import { STONE, SHARD, stoneTimes, stonePicks, shardInOf } from '../../game/fortune.js';
import { BOOTS, bootsIn } from '../../game/boots.js';
import { MINE_TREASURES } from '../../game/minetreasure.js';
import { kitSays } from './mountains.js';
import { GIANT_ID, swingsOf } from '../../game/giant.js';
import { GIANT_RELICS, pickOdds } from '../../game/giantrelics.js';

const CREATURES = CARD_IDS.filter((id) => CARDS[id].kind === 'creature');
const times = (pct) => `x${pct / 100}`;
const share = (pct) => (pct < 0.5 ? 'under 1%' : `${Math.round(pct)}%`);
/** A line of the wiki with what belongs to it below, set in under it. */
const branch = (head, ...below) => h('div', { class: 'wiki-branch' }, head, below.length ? h('ul', { class: 'facts wiki-branch-body' }, below.map((el) => (el.tagName === 'LI' ? el : h('li', null, el)))) : null);
const tag = (rarity, text = RARITY[rarity].name) => h('span', { class: 'odds-tag', style: { '--c': RARITY[rarity].colors.tag } }, text);
const el = (id) => icon(`el-${id}-lg`, T.elementNames[id]);
const fact = (...kids) => h('li', { class: 'fact' }, ...kids);
const big = (text) => h('strong', { class: 'fact-n' }, text);
const part = (title, ...kids) => h('div', { class: 'panel wiki-part' }, h('h2', { class: 'head head--small' }, title), ...kids);

// ------------------------------------------------------------------ packs
function packsTab() {
    return Object.entries(T.packs).map(([id, pack]) => h('div', { class: 'panel wiki-pack', data: { pack: id } },
        packImg(id),
        h('div', { class: 'wiki-pack-text' },
            h('h2', { class: 'head head--small' }, pack.name),
            pack.contains === 'pack' ? h('p', { class: 'fact-line' }, 'Holds ', big(1), ' pack: any pack of creatures there is, or ever will be · not sold') :
            h('p', { class: 'fact-line' }, big(packSize(id)), pack.holds.any ? ' cards of any kind' : pack.holds.fish ? ' fish, of the Lake and the River' : pack.many ? ' ores, a handful of each' : pack.wildOnly ? ' materials, found in the world only' : pack.wild ? ' materials, ones found in the world too' : pack.holds.material ? ' materials, every element as likely' : ' creatures, each of another element',
                pack.given === 'luck' ? [' · ', icon('luck', ''), ' each Luck level'] : pack.board ? [' · ', pack.board === 'mine' ? 'Mining leaderboard' : 'Fishing leaderboard'] : pack.given === 'merchants' ? [' · ', 'from the travelling merchants'] : SHOP_PACKS.includes(id) ? [' · ', icon('coin', 'Coins'), ` ${num(pack.price)} · ${T.shop.week[id]} a week`, shopLevel(id) > 1 ? ` · from level ${shopLevel(id)}` : null] : ' · not sold'),
            h('div', { class: 'wiki-odds' }, packOdds(id).map(([r, pct]) => tag(r, `${RARITY[r].name} ${share(pct)}`))),
            pack.mutation ? h('div', { class: 'wiki-odds' }, Object.entries(pack.mutation).map(([m, pct]) => h('span', { class: `odds-tag odds-tag--${m}` }, `${T.mutations[m].name} ${pct}%`))) : null,
            pack.extra ? h('div', { class: 'wiki-odds wiki-odds--extra', title: 'One extra card, in that many packs of a hundred' }, '+ ', tag(pack.extra.rarity, `${RARITY[pack.extra.rarity].name} ${pack.extra.pct}%`)) : null,
            // a pack that may come on top (the Epic Pack's): its picture and the chance
            pack.bonus ? h('div', { class: 'wiki-odds wiki-odds--extra', title: 'A pack on top, in that many packs of a hundred' }, '+ ',
                Object.entries(pack.bonus).map(([b, pct]) => h('span', { class: 'wiki-bonus' }, packImg(b, 'pack-img--small'), ` ${T.packs[b].name} ${pct}%`))) : null,
)));
}

// --------------------------------------------------------------- elements
function elementsTab() {
    return [
        part('Who beats whom',
            h('ul', { class: 'facts' }, Object.entries(T.beats).map(([a, b]) => fact(el(a), h('span', { class: 'fact-arrow' }, 'beats'), el(b), big(times(T.strongPct)), h('span', { class: 'soft' }, `and takes ${times(T.weakPct)} back`))))),
        part('Equipment and blessings',
            h('ul', { class: 'facts' },
                fact(big(times(T.attach.matchPct)), 'on a creature of their own element'),
                fact(el('any'), 'fits every creature'),
                // (js/data/tuning/forge.js; an event's recipe only while the event is on)
                fact('A Forge recipe shows once all it takes is found'))),
    ];
}

// ------------------------------------------------------------------ cards
function cardsTab() {
    const tiers = Object.keys(T.level.max).filter((r) => CARD_IDS.some((id) => CARDS[id].rarity === r && CARDS[id].kind === 'creature'));
    return [
        part('Tiers',
            h('table', { class: 'wiki-table' },
                h('thead', null, h('tr', null, h('th', null, ''), h('th', null, 'Highest level'), h('th', null, 'Value'))),
                h('tbody', null, tiers.map((r) => h('tr', null, h('td', null, tag(r)), h('td', null, num(T.level.max[r])), h('td', null, times(RARITY[r].valuePct))))))),
        part('What a card rolls',
            h('ul', { class: 'facts' },
                fact('Each stat has a quality of its own,', big('0 to 100')),
                fact('Quality 100 is the base', big(`+${T.roll.maxPct}%`)),
                fact(icon('star', ''), 'A perfect card, every stat at 100:', big(`1 in ${num(T.roll.perfectOdds)}`)))),
        part('Stronger cards',
            h('ul', { class: 'facts' },
                fact('A level', big(`+${T.level.statPct}%`), 'of its stats'),
                Object.entries(T.mutations).map(([m, v]) => fact(h('span', { class: `odds-tag odds-tag--${m}` }, v.name), big(times(v.statPct)), 'stats')))),
        // equipment and blessings: no XP, upgrades at the Forge
        part('Upgrades at the Forge',
            h('ul', { class: 'facts' },
                fact('Equipment, each +', big(`+${T.upgrade.pct.equipment}%`), 'of its stats'),
                fact('Blessing, each +', big(`+${T.upgrade.pct.blessing}%`)),
                fact(icon('charm', ''), CARDS[T.upgrade.charm].name, big(`+${T.upgrade.charmPct}%`), 'chance, used up'),
                fact('At the blacksmith\'s anvil', big(`${T.upgrade.twoPct}%`), 'of the upgrades that work go up two')),
            h('table', { class: 'wiki-table wiki-upgrades' },
                // (the chance at the blacksmith's anvil, by the item's rarity: a rarer one is harder)
                h('thead', null, h('tr', null, h('th', null, ''), UP_RARITIES.map((r) => h('th', null, RARITY[r].name)), h('th', { title: 'Coins, for a Common one' }, icon('coin', 'Coins, for a Common one')))),
                h('tbody', null, Array.from({ length: T.upgrade.max }, (_, i) => i + 1).map((to) => h('tr', null,
                    h('td', null, `+${to}`), UP_RARITIES.map((r) => h('td', null, `${Math.round(upgradeChance(to, false, 'anvil', r))}%`)),
                    h('td', null, num(Math.round(T.upgrade.coins * to / 5) * 5))))))),
    ];
}

const UP_RARITIES = ['common', 'basic', 'uncommon', 'rare'];          // (the rarities items come in)
/** How likely a relic the Giant drops is of each rarity, in a hundred, the likeliest first: [[rarity, pct]] (js/game/giantrelics.js). */
function relicRarities() {
    const out = {};
    for (const [id, p] of Object.entries(pickOdds())) out[CARDS[id].rarity] = (out[CARDS[id].rarity] || 0) + p * 100;
    return Object.entries(out).sort((a, b) => b[1] - a[1]);
}

// ------------------------------------------------------- the Farm and trips
/** In how many of a hundred items an expedition of that length brings each rarity above Common: { rarity: share }. */
function itemShares(tier, luck = 0) {
    const common = RARITY.common.order;
    const out = {};
    // (half equipment, half blessings: each kind's odds over the rarities it has)
    for (const kind of ['equipment', 'blessing']) {
        const pool = CARD_IDS.filter((id) => CARDS[id].kind === kind && CARDS[id].element === T.elements[0]);
        const odds = oddsOf(tier.id, luck, T.elements[0]).filter(([r]) => pool.some((id) => CARDS[id].rarity === r));
        const total = odds.reduce((sum, [, p]) => sum + p, 0);
        for (const [r, p] of odds) if (RARITY[r].order > common) out[r] = (out[r] || 0) + 50 * p / (total || 1);
    }
    return out;
}
// the rarities an expedition can bring above Common, the most common first
const ITEM_TIERS = Object.keys(itemShares(T.expedition.tiers[0])).sort((a, b) => RARITY[a].order - RARITY[b].order);

function idleTab(save) {
    const top = Math.max(1, save.progress.cleared);
    const stages = [...new Set([1, 5, 10, 20, 30, 50, top])].sort((a, b) => a - b);
    return [
        part('The Farm',
            h('table', { class: 'wiki-table' },
                h('thead', null, h('tr', null, h('th', null, 'Stage'), h('th', null, icon('xp', 'XP'), ' a win'), h('th', null, icon('coin', 'Coins'), ' an hour'))),
                h('tbody', null, stages.map((n) => h('tr', { class: n === top ? 'is-mine' : '' }, h('td', null, num(n)), h('td', null, num(farmXp(n))), h('td', null, num(coinsPerHour(n))))))),
            h('p', { class: 'fact-line soft' }, 'It runs while you are away, however long.')),
        part('Expeditions',
            h('table', { class: 'wiki-table wiki-table--trips' },
                h('thead', null, h('tr', null, h('th', null, ''), h('th', null, 'Away'), ITEM_TIERS.map((r) => h('th', null, tag(r))))),
                h('tbody', null, T.expedition.tiers.map((t) => h('tr', { data: { trip: t.id } }, h('td', null, t.name), h('td', null, duration(t.ms)), ITEM_TIERS.map((r) => h('td', null, share(itemShares(t)[r]))))))),
            h('p', { class: 'fact-line soft' }, `One item for each creature sent, of its element. ${T.expedition.slots} expeditions at a time, ${T.expedition.maxCards} creatures each.`),
            // (luck: a rarer, higher-level creature; the table is a Common at level 1)
            h('p', { class: 'fact-line soft' }, `Rarer, higher-level creatures find rarer items: an Epic at level ${T.level.max.epic} brings a Rare ${share(itemShares(T.expedition.tiers[0], T.expedition.luck.rarity.epic + T.level.max.epic).rare)} of the time on a ${T.expedition.tiers[0].name} (the table: a Common at level 1).`)),
        part('Fights',
            h('ul', { class: 'facts' },
                fact('From round', big(num(T.battle.fatigueFrom)), 'all damage rises', big(`+${T.battle.fatiguePct}%`), 'a round'),
                fact(icon('elder', ''), 'A boss, every', big(num(T.stage.areaSize)), 'stages, acts', big(`${T.stage.bossTurns} times`), 'a round'))),
        // the Giant (js/game/giant.js), once it is out: one at a time, the next a day after it falls, its health to last
        // about a week at the pace the last one fell
        featureOn('giant') ? part('The Giant',
            h('ul', { class: 'facts' },
                fact(pix(`assets/art/${GIANT_ID}.png`, '', 'wiki-giant'), featureOn('hollow') ? 'In Giant\u2019s Hollow, for everybody' : 'At the Forest, for everybody'),
                fact(big(num(swingsOf(save))), 'swings a day, of', big(num(T.giant.rounds)), 'rounds'),
                fact('Felled: loot by your share, from', big(`${Math.round(T.giant.minShare * 100)}%`)),
                fact('Felled: a new one', big(`${Math.round(T.giant.rest / 3600000)}h`), 'later'),
                fact('Its health: to last about', big(`${T.giant.lasts} days`), 'at the pace the last one fell'))) : null,
        // the relics it drops as it falls, on top of its loot (js/game/giantrelics.js): who gets one, how likely each rarity
        // is, and what each gives while held (each relic of a rarity as likely)
        featureOn('giant') ? part('Giant\u2019s relics',
            h('ul', { class: 'facts' },
                fact('Felled: a relic for the top hitter', big(`1 in ${T.giantRelics.top}`)),
                fact('For the others, from', big(`${Math.round(T.giantRelics.from * 100)}%`), 'of its health', big(`1 in ${T.giantRelics.others}`)),
                // (one that changed hands rests before it can again: js/game/giantrelics.js tradeableAt)
                fact('Traded: it can be traded again after', big(`${T.giantRelics.tradeDays} days`))),
            h('div', { class: 'wiki-odds', data: { giant: 'relic' } }, relicRarities().map(([r, p]) => tag(r, `${RARITY[r].name} ${share(p)}`))),
            h('ul', { class: 'facts' }, ...GIANT_RELICS.map((id) => fact(tag(CARDS[id].rarity, CARDS[id].name), big(treasureBonusText(id)))))) : null,
    ].filter(Boolean);
}

// ----------------------------------------------------------------- events
const DAY = (m, d) => new Date(Date.UTC(2000, m - 1, d)).toLocaleDateString(LANG, { day: 'numeric', month: 'short', timeZone: 'UTC' });
/** The events: when each comes, what it gives, its shop, and its cards (each event's balanced on its own). */
function eventsTab(save) {
    const on = eventAt(now());
    return Object.entries(T.event).map(([season, ev]) => {
        const span = T.seasons[season];
        const cards = CARD_IDS.filter((id) => CARDS[id].rarity === 'event');
        const editions = [...new Set(cards.map((id) => CARDS[id].edition).filter(Boolean))];
        const [lo, hi] = ev.gifts.flakes;
        return part(`${ev.name}${on?.season === season ? ' (on now)' : ''}`,
            h('ul', { class: 'facts' },
                fact('Every year,', big(said(`${DAY(...span.from)} – ${DAY(...span.to)}`))),
                fact(icon('gift-0', ''), 'A gift', big(`${lo}–${hi}`), icon('flake', ev.currency)),
                fact('First come, first served. Back in', big(duration(ev.gifts.respawnMs))),
                fact(icon('elder', ''), 'Forest boss', big(`+${ev.boss}`), icon('flake', ev.currency)),
                fact('Daily deal', big(`−${100 - ev.dealPct}%`)),
                fact('At the end', icon('flake', ev.currency), big(`= ${num(ev.coinsPer)}`), icon('coin', 'Coins'))),
            h('div', { class: 'wiki-editions' }, editions.map((ed) => h('div', { class: 'wiki-edition' },
                h('p', { class: 'fact-line' }, icon(editionIcon(ed), ed, 'wiki-rosette'), ` ${ed}`),
                h('div', { class: 'grid' }, cards.filter((id) => CARDS[id].edition === ed).map((id) => designEl(CARDS[id], { found: !!save.index[id], named: true })))))),
            h('p', { class: 'fact-line soft' }, `Event cards reach level ${T.level.max.event}. Each event's cards are made for that event, so cards of two events are not equally strong.`));
    });
}

/** The player's own level: what a win gives, and what the levels open. */
const levelTab = (save) => [part('Your level', levelLine(save), levelFacts(save))];
// (a tab of its own, the owner's ask 2026-12-24; shown while the Luck level is on)
const luckTab = (save) => [part('Luck', luckLine(save), luckFacts(save, dateKey()))];

// ---------------------------------------------------------------- fishing
function fishingTab() {
    const F = T.fishing;
    const KIND = { fish: 'Fish', junk: 'Material', charm: CARDS[T.upgrade.charm].name, creature: 'Water creature', pack: 'A pack' };
    return [
        // what a cast brings, and under each what it is made of
        part('A cast',
            h('div', { class: 'wiki-tree' }, poolOdds().map(([k, n]) => branch(h('span', { class: 'odds-tag' }, `${KIND[k]} ${share(n)}`), ...({
                fish: [h('div', { class: 'wiki-odds' }, fishOdds(1).map(([r, x]) => tag(r, `${RARITY[r].name} ${share(x)}`))),
                    fact('Green zone', big(`${needleOf('common').zonePct}%`), 'to', big(`${needleOf('epic').zonePct}%`), 'of the bar')],
                junk: [h('div', { class: 'wiki-odds' }, TIERS.map((t) => tag(t, `${tierName(t)} ${pctText(T.forage.water[t])}`)))],
                // the packs a cast can hook, each from a mastery level on
                pack: [fact(...Object.entries(F.packs).map(([id, p]) => h('span', { class: 'wiki-packpair' }, packImg(id, 'wiki-fishpack'), p.mastery > 1 ? `from ${p.mastery}` : 'always')))],
            }[k] || []))),
            // a treasure: what each gives while held
            branch(tag('treasure', `Treasure ${pctText(100 / F.treasureIn)}`), ...TREASURE_IDS.map((id) => fact(CARDS[id].name, big(treasureBonusText(id))))))),
        part('Fish',
            h('table', { class: 'wiki-table wiki-table--tight' },
                h('thead', null, h('tr', null, h('th', null, ''), h('th', null, 'kg'), h('th', null, icon('coin', 'Coins')), h('th', null, 'XP'), h('th', null, 'All caught'))),
                h('tbody', null, Object.keys(F.xp).map((r) => {
                    const prices = fishOf('lake').filter((id) => CARDS[id].rarity === r).map((id) => CARDS[id].price);   // (the Lake's: the River has its own tab)
                    const set = F.sets[r] || {};
                    const [lo, hi] = F.kg[r] || [0, 0];
                    return h('tr', null, h('td', null, tag(r)), h('td', { class: 'wiki-nowrap', title: `${lo} to ${hi} kg` }, `${lo}-${hi}`), h('td', null, `${num(Math.min(...prices))}-${num(Math.max(...prices))}`), h('td', null, `+${F.xp[r]}`),
                        h('td', null, Object.entries(set.packs || {}).map(([p, n]) => `${n > 1 ? `${n} ` : ''}${packName(p)}`).join(', '), set.coins ? [', ', icon('coin', 'Coins'), ` ${num(set.coins)}`] : null));
                }))),
            h('ul', { class: 'facts' },
                fact('Every fish is weighed: the heavy end of a range is rarer'),
                fact('Best catch on the leaderboard:', big('the day\'s heaviest fish')))),
        part('Rods',
            h('table', { class: 'wiki-table wiki-table--tight' },
                h('thead', null, h('tr', null, h('th', null, ''), h('th', null, 'Level'), h('th', null, icon('coin', 'Coins')), h('th', null, 'Zone'), h('th', null, t('Rare', null, 'fish')), h('th', null, 'Auto'))),
                h('tbody', null, Object.values(F.rods).map((r) => h('tr', null, h('td', null, r.name), h('td', null, num(r.mastery)), h('td', null, r.price ? num(r.price) : '-'), h('td', null, `+${r.zone}%`), h('td', null, `x${r.rare}`),
                    h('td', null, `${Math.floor(r.autoMs / 60000)}:${String((r.autoMs / 1000) % 60).padStart(2, '0')}`))))),
            h('ul', { class: 'facts' },
                fact('The best rod owned is used'),
                fact(`${BUILT_IDS.map((id) => F.rods[id].name).join(', ')}:`, big('built at the River\'s mill'), '· never sold'),
                fact(icon('rod', ''), 'By itself, while you stay at the rod: rarer', big(`x${F.auto.rarePct / 100}`), 'fishing XP', big(`x${F.auto.xpPct / 100}`)))),
        part('Bait',
            h('table', { class: 'wiki-table wiki-table--tight' },
                h('thead', null, h('tr', null, h('th', null, 'Bait'), h('th', null, 'Rare fish'), h('th', null, 'Size'), h('th', null, icon('coin', 'Coins')), h('th', null, 'Level'))),
                h('tbody', null, Object.entries(F.bait).map(([id, b]) => h('tr', null, h('td', null, icon(`bait-${id}`, ''), ` ${b.name}`), h('td', null, `x${b.rare}`),
                    h('td', null, b.big > 1 ? h('strong', { class: 'fact-n' }, `best of ${b.big}`) : '-'), h('td', null, num(b.price)), h('td', null, num(b.mastery || 1)))))),
            h('ul', { class: 'facts' }, fact('One used up', big('each cast'), 'by hand'), fact('Fishing without bait works too'),
                ...Object.values(F.bait).filter((b) => b.big > 1).map((b) => fact(h('span', null, b.name), 'weighs each fish', big(`${b.big} times`), 'and keeps the heaviest')))),
        part('Fishing level',
            h('ul', { class: 'facts' },
                fact('Each level', big(`+${F.rarePerLevel}%`), 'rare fish,', big(`+${F.zonePerLevel}%`), 'zone'),
                fact('Level 2 takes', big(`${masteryXpFor(1)} XP`), `· then +${F.xpStep} a level, up to ${F.maxLevel}`))),
    ];
}

// ------------------------------------------------------------------ the River
const mins = (ms) => duration(ms);
const cardsText = (needs) => Object.entries(needs).map(([id, n]) => `${n > 1 ? `${n} ` : ''}${CARDS[id].name}`).join(', ');
/** What a dish does, in a few words (its card says it shorter still). */
function dishDoes(d) {
    if (d.levels) return `+${d.levels} level${d.levels > 1 ? 's' : ''} to a creature`;
    if (d.fishXpPct) return `+${d.fishXpPct}% fishing XP`;
    if (d.zone) return `Needle's green +${d.zone}%`;
    if (d.hpPct) return `+${d.hpPct}% health, every creature`;
    if (d.autoPct) return `Rod by itself ${d.autoPct}% faster`;
    if (d.kgTimes) return `Fish x${d.kgTimes} heavier, fishing spot XP x${d.runTimes}`;
    if (d.healPct) return `+${d.dmgPct}% damage, heal ${d.healPct}% a turn`;
    if (d.coinPct) return `+${d.coinPct}% coins (fights, Farm)`;
    return '';
}

function riverTab() {
    const F = T.fishing;
    const R = F.river;
    const O = R.otters;
    const ranks = Object.keys(RARITY).filter((r) => O[r]);
    const weights = ranks.reduce((a, r) => a + O[r].weight, 0);
    const roe = F.bait.roe;
    const leap = Object.values(F.rods).find((r) => r.built);
    return [
        part('The River',
            h('ul', { class: 'facts' },
                fact('Opens at fishing level', big(num(R.mastery))),
                fact('Its own fish:', big(num(fishOf('river').length)), '· its own log and records'),
                fact(`Fishing there finds River materials and the ${CARDS.golden_reel.name}:`, big(treasureBonusText('golden_reel'))))),
        part('River fish',
            h('table', { class: 'wiki-table wiki-table--tight' },
                h('thead', null, h('tr', null, h('th', null, ''), h('th', null, 'Fish'), h('th', null, icon('coin', 'Coins')), h('th', null, 'XP'))),
                h('tbody', null, Object.keys(F.xp).map((r) => {
                    const ids = fishOf('river').filter((id) => CARDS[id].rarity === r);
                    if (!ids.length) return null;
                    const prices = ids.map((id) => CARDS[id].price);
                    return h('tr', null, h('td', null, tag(r)), h('td', null, ids.map((id) => CARDS[id].name).join(', ')), h('td', null, `${num(Math.min(...prices))}-${num(Math.max(...prices))}`), h('td', null, `+${F.xp[r]}`));
                })))),
        part('Fishing spots',
            h('ul', { class: 'facts' },
                fact('A spot everyone sees · moves every', big(mins(R.run.moveMs))),
                fact('Cast on it by hand: fishing XP', big(`x${R.run.xpPct / 100}`))),
            h('table', { class: 'wiki-table wiki-table--tight' },
                h('thead', null, h('tr', null, h('th', null, 'A cast on it can bring'), h('th', null, 'Chance'))),
                h('tbody', null,
                    h('tr', null, h('td', null, 'A fishing spot creature (', RUN_CREATURES.map((id) => CARDS[id].name).join(', '), ')'), h('td', null, `1 in ${num(R.run.creatureIn)}`)),
                    h('tr', null, h('td', null, 'An otter'), h('td', null, `1 in ${num(R.run.otterIn)}`)),
                    // (a rod's parts only while it is the next to build: js/game/fishing.js partsWanted)
                    ...BUILT_IDS.map((id) => h('tr', null, h('td', null, t('Parts of the {rod} ({list})', { rod: F.rods[id].name, list: F.rods[id].parts.map((k) => R.parts[k]).join(', ') })),
                        h('td', null, `1 in ${num(F.rods[id].partIn || R.run.partIn)}`))),
                    h('tr', null, h('td', null, `${R.run.roeN} ${roe.name}`), h('td', null, `1 in ${num(R.run.roeIn)}`)))),
            h('ul', { class: 'facts' },
                fact(icon('bait-roe', ''), roe.name, ': bait, rare fish', big(`x${roe.rare}`), '· fish', big(`x${roe.big}`), 'heavier'),
                leap ? fact(leap.name, ': the four parts and', icon('coin', 'Coins'), big(num(leap.price)), 'at the mill · better than the Golden Rod, fishing spots', big(`x${leap.runWide}`), 'as wide for you') : null,
                // (the rods made of the one before: that rod used up, its parts, its fish and cards, its coins)
                ...BUILT_IDS.filter((id) => F.rods[id].from).map((id) => {
                    const r = F.rods[id];
                    // (each card's name its own text: translated alone)
                    const cards = Object.entries(r.needs || {}).flatMap(([x, n]) => [', ', big(num(n)), ' ', CARDS[x].name]);
                    return fact(tag(r.rarity, r.name), t(': the {from}, its {n} parts,', { from: F.rods[r.from].name, n: r.parts.length }), big(num(r.fish[1])), t('{rarity} fish of the Lake or River', { rarity: RARITY[r.fish[0]].name }),
                        ...cards, ' ·', icon('coin', 'Coins'), big(num(r.price)), '· fishing level', big(num(r.mastery)), '· rare fish', big(`x${r.rare}`), '· zone', big(`+${r.zone}%`));
                }),
                fact('A rod\'s parts come only once the rod before it is built'))),
        part('Otters',
            h('table', { class: 'wiki-table wiki-table--tight' },
                h('thead', null, h('tr', null, h('th', null, ''), h('th', null, 'Found'), h('th', null, 'A catch'), h('th', null, 'Basket'))),
                h('tbody', null, ranks.map((r) => h('tr', null, h('td', null, tag(r)), h('td', null, share(O[r].weight / weights * 100)),
                    h('td', null, `x${O[r].slow} rod time`), h('td', null, num(O[r].basket)))))),
            h('ul', { class: 'facts' },
                fact('One at work at a time · up to', big(num(O.keep)), 'kept'),
                fact('Needs a rod bought for the otters at the mill'),
                fact('Fishes while you are away · stops when the basket is full'),
                fact('No treasures, no fishing XP'))),
        part('Campfire dishes',
            h('table', { class: 'wiki-table wiki-table--tight' },
                h('thead', null, h('tr', null, h('th', null, 'Dish'), h('th', null, 'Cook with'), h('th', null, 'Upgrade'), h('th', null, 'Does'), h('th', null, 'Lasts'))),
                h('tbody', null, Object.entries(R.cook).map(([id, c]) => {
                    const d = T.items[id];
                    return h('tr', null, h('td', null, tag(d.rarity, d.name)), h('td', null, `${c.fish[1]} ${RARITY[c.fish[0]].name} River fish, ${cardsText(c.needs)}`),
                        h('td', null, c.up ? num(c.up) : '-'), h('td', null, dishDoes(d)), h('td', null, d.ms ? mins(d.ms) : 'at once'));
                }))),
            h('ul', { class: 'facts' },
                fact('Upgrades:', big(num(R.cookUps.length)), '· each unlocks more dishes'),
                fact('Eaten again while it runs: it lasts longer'))),
        part('Drying shed',
            h('table', { class: 'wiki-table wiki-table--tight' },
                h('thead', null, h('tr', null, h('th', null, 'Wood'), h('th', null, 'Dries into'), h('th', null, 'Upgrade'))),
                h('tbody', null, Object.entries(R.shed.dry).map(([id, d]) => h('tr', null, h('td', null, `${d.n} ${CARDS[d.from || id].name}`), h('td', null, `1 ${CARDS[d.to].name}`), h('td', null, d.up ? num(d.up) : '-'))))),
            h('ul', { class: 'facts' }, fact('Upgrades:', big(num(R.shed.ups.length)), '· each unlocks a better wood'))),
        // (his board since 0.48.28, as the mine's: js/game/river.js fisherBoard)
        part("Old fisher's hut",
            h('ul', { class: 'facts' },
                fact(big(t('{n} orders', { n: R.board.count }, 'mine')), 'a day · one free reroll a day, then', big(`${num(R.board.reroll)} coins`)),
                fact(big(t('Bring', null, 'fisher')), 'two River fish from your bag, more as your fishing level grows · pays', icon('coin', 'Coins'), big(`x${R.board.bring.times}`), 'their price'),
                fact(big(t('Catch', null, 'fisher')), 'one River fish, caught after you take the order on (you keep them) · pays', icon('coin', 'Coins'), big(`x${R.board.catch.times}`), 'their price'),
                fact('Each pays fishing XP and player XP', big(`${T.player.orderPct}%`), 'of your level · a pack now and then'))),
        part('Bottles and maps',
            h('ul', { class: 'facts' },
                fact('A bottle drifts by at most every', big(mins(R.bottle.everyMs))),
                fact('Its note:', big(`${R.bottle.bait[0]}-${R.bottle.bait[1]}`), 'bait or', icon('coin', 'Coins'), big(`${R.bottle.coins[0]}-${R.bottle.coins[1]}`)),
                fact('A map piece', big(`1 in ${R.bottle.pieceIn}`), `· ${packName(R.bottle.pack)}`, big(`1 in ${R.bottle.packIn}`)),
                fact(big(num(R.map.pieces)), 'pieces = a Treasure Map: dig at its spot in the woods'),
                fact(`The chest: ${Object.entries(R.map.chest.packs).map(([p, n]) => `${n} ${packName(p)}`).join(', ')} ·`, icon('coin', 'Coins'), big(`${num(R.map.chest.coins[0])}-${num(R.map.chest.coins[1])}`), '· a rare River find', big(`1 in ${R.map.chest.findIn}`)))),
        part('Beaver dam',
            h('ul', { class: 'facts' },
                fact('Tap it every', big(mins(R.dam.everyMs))),
                fact(`${CARDS.willow_twig.name} · or a ${CARDS.beaver_tooth.name}`, big(`1 in ${R.dam.toothIn}`)))),
    ];
}

// ------------------------------------------------------------------ foraging
const MAP_NAMES = { forest: 'Forest', lake: 'Lake', outpost: 'Outpost', plaza: 'Plaza', river: 'River', mountains: 'Mountains' };
const KIND_NAMES = { tree: '{n} trees', bush: '{n} bushes', rock: '{n} stones' };

function foragingTab() {
    const F = T.forage;
    const nothing = 100 - Object.values(F.odds).reduce((a, b) => a + b, 0) - 100 / F.treasureIn;
    const treasures = ['rock', 'tree', 'bush'].flatMap((src) => TREASURES_OF[src]);
    return [
        part('Shake what sparkles',
            h('ul', { class: 'facts' },
                ...Object.entries(F.slots).filter(([scene]) => featureOn(scene)).map(([scene, kinds]) => fact(big(MAP_NAMES[scene]), said(Object.entries(kinds).map(([k, n]) => t(KIND_NAMES[k], { n })).join(' · ')))),
                fact('First to shake it gets it'),
                fact('Back on another one, for everyone, after'),
                // (sooner the more players are online: respawnFor)
                fact(...[1, 2, 4, 9].flatMap((n, i) => [`${i ? ' · ' : ''}${n}${n === 9 ? '+' : ''} online`, big(duration(respawnFor(n)))])))),
        part('A shake',
            h('div', { class: 'wiki-odds' },
                h('span', { class: 'odds-tag' }, `Nothing ${+nothing.toFixed(4)}%`),
                ...TIERS.map((t) => tag(t, `${tierName(t)} ${pctText(F.odds[t])}`)),
                tag('treasure', `Treasure ${pctText(100 / F.treasureIn)}`)),
            h('ul', { class: 'facts' },
                fact('Trees, bushes and stones each have their own finds: the Materials book in the Library'),
                // (a foraged material has a type, not an element)
                fact('Of ten types:', ...Object.entries(T.materialTypes).flatMap(([t, name], i) => [i ? ' · ' : ' ', icon(`type-${t}`, ''), ` ${name}`])),
                fact('Lake fishing finds its own:', ...TIERS.map((t) => tag(t, `${tierName(t)} ${pctText(F.water[t])}`))))),
        part(CARDS.geode.name,
            h('div', { class: 'wiki-odds' },
                tag('epic', `Gem ${F.geode.gem}%`), tag('uncommon', `Breaks: Uncommon stone ${F.geode.uncommon}%`), tag('junk', `Breaks: common stone ${F.geode.junk}%`)),
            h('ul', { class: 'facts' }, fact('Opened by the geode cutter in the Mountains, for', ' ', icon('coin', 'Coins'), ' ', big(num(T.mining.geodeCut.coins))))),
        part('Treasures',
            h('ul', { class: 'facts' }, ...treasures.map((id) => fact(CARDS[id].name, big(treasureBonusText(id)))))),
        nightPart(),
    ];
}

// ------------------------------------------------------------------ mining
const ROCK_NAMES = { dirt: 'Dirt', stone: 'Stone', hard: 'Hard rock', coal: 'Coal', copper: 'Copper', tin: 'Tin', iron: 'Iron', gold: 'Gold', quartz: 'Quartz', obsidian: 'Obsidian', gem: 'Gems',
    geode: 'A geode', fossil: 'A fossil', chest: 'A chest', crystal: 'Crystals', bigchest: 'A boosted chest', anthracite: 'Anthracite', silver: 'Silver', fluorite: 'Fluorite', mithril: 'Mithril', gate: 'The way down',
    cobalt: 'Cobalt', moonstone: 'Moonstone', platinum: 'Platinum', adamantite: 'Adamantite', orichalcum: 'Orichalcum', sunstone: 'Sunstone', starmetal: 'Starmetal', void: 'Void Crystal' };
const DEPTHS = ['Near the way in', 'Halfway', 'Far in'];
/** What a rock gives, in words: each thing and in how many breaks of a hundred (`list`: another list of loot, a vein's);
 *  the Swift Boots a chest may hold last (js/game/boots.js). */
function lootText(kind, list = T.mining.loot[kind]) {
    const soil = Object.values(T.mining.soil).reduce((a, b) => a + b, 0);
    return list.map(([id, pct, n], i, all) => {
        if (i && all[i - 1][0] === id) return `a second ${pct}%`;          // (the same again: one more, now and then)
        // (dirt's one of three, by weight: each with its share)
        if (id === 'soil') return Object.entries(T.mining.soil).map(([x, w]) => `${CARDS[x].name} ${Math.round(pct * w / soil)}%`).join(' · ');
        const what = id === 'coins' ? `${num(n[0])}-${num(n[1])} coins` : id.startsWith('pack:') ? packName(id.slice(5)) : id === 'gem' ? 'a gem' : CARDS[id]?.name || id;
        return pct >= 100 ? what : `${what} ${pct}%`;
    }).join(' · ') + (bootsIn(kind) > 0 ? ` · ${CARDS[BOOTS].name} ${bootsIn(kind)}%` : '');
}

/** How many packs, or cards, a level track gives in all (`key`: 'packs' or 'cards'). */
const trackSum = (track, key) => Object.values(track).reduce((n, r) => n + Object.values(r[key] || {}).reduce((a, b) => a + b, 0), 0);
function miningTab() {
    const M = T.mining;
    const ores = (band) => Object.entries(band.kinds).sort((a, b) => b[1] - a[1]).map(([k]) => ROCK_NAMES[k]).join(', ');
    return [
        part('The mine',
            h('ul', { class: 'facts' },
                fact('A new mine', big('every day'), '(midnight UTC) · the same for everybody'),
                fact('Dug through', big('together'), '· a hit by anyone counts on a rock'),
                fact('A rock broken: its finds and XP to', big('the last hit'), '· whoever broke it'),
                fact('Dig as long as you like · one swing every', big(`${M.hitMs / 1000} s`)),
                fact('Hidden caves', big(`${M.caverns[0]}-${M.caverns[1]}`), 'a mine, with chests and crystals'),
                fact('At night', big(`${M.veins.count} crystal veins`), `glow · the hit that breaks one: ${lootText(null, M.veins.loot)} · +${M.veins.xp} XP`),
                // (today's mine and the keepDays - 1 before it: server/play.js mineDays)
                M.keepDays > 1 ? fact('Finds not taken when the mine closes still come, for', big(M.keepDays === 2 ? 'a day' : `${M.keepDays - 1} days`)) : null)),
        part('Ore, by how far in',
            h('ul', { class: 'facts' },
                ...M.ores.map((band, i) => fact(big(DEPTHS[i] || ''), ores(band))),
                fact('Ore comes in pockets of', big(`${M.pockets.size[0]}-${M.pockets.size[1]}`), 'rocks: few near the way in'),
                fact(big(num(M.finds.geode)), 'geodes and', big(num(M.finds.fossil)), 'fossils hidden in each mine'))),
        // the floors below (js/game/mine.js: T.mining.floors)
        ...Object.entries(M.floors).map(([f, F]) => part(`Floor ${f}`,
            h('ul', { class: 'facts' },
                fact('The way down', big('a ladder'), '· in a small room hidden in the rock of the floor above, somewhere else each day · a boosted chest beside it'),
                fact('Found by anybody:', big('open for everybody'), 'that day · climb down from', big(`Mining level ${F.level}`)),
                fact('A bigger mine · you start', big('in the middle'), '· a rope there is the way out'),
                fact('Rock', big(`x${floorMore(Number(f)).hp}`), 'hits ·', big(`+${floorMore(Number(f)).hard}`), 'hardness · XP', big(`x${floorMore(Number(f)).xp}`)),
                ...F.ores.map((band, i) => fact(big(DEPTHS[i] || ''), ores(band)))))),
        part('Rocks',
            h('ul', { class: 'facts' },
                fact('Harder than your pickaxe by', big('1'), '· twice the swings'),
                fact('By', big('2'), 'or more · it does not break')),
            h('table', { class: 'wiki-table wiki-table--tight' },
                h('thead', null, h('tr', null, h('th', null, ''), h('th', null, 'Hits'), h('th', null, 'Hardness'), h('th', null, 'XP'), h('th', null, 'Finds'))),
                h('tbody', null, ROCK_KINDS.filter((k) => k !== 'gate').map((k) => h('tr', { data: { rock: k } }, h('td', null, ROCK_NAMES[k]), h('td', null, num(M.hp[k])), h('td', null, num(hardOf(k))), h('td', null, num(M.xp[k])), h('td', null, lootText(k))))))),
        // the mine's treasures (js/game/minetreasure.js): in any rock broken, besides its finds; what each gives while held
        part('Treasures',
            h('div', { class: 'wiki-odds', data: { mine: 'treasure' } }, tag('treasure', `Treasure ${pctText(100 / M.treasureIn)}`)),
            h('ul', { class: 'facts' },
                fact('In any rock you break, on any floor · besides its finds'),
                ...MINE_TREASURES.map((id) => fact(CARDS[id].name, big(treasureBonusText(id)))))),
        // a pack in any rock broken, besides its finds (js/game/mine.js rockPack): the Advanced one from a Mining level, one in
        // so many of them (as the fishing tab's packs: each with the level it comes from)
        M.rockPack ? part('Packs',
            h('div', { class: 'wiki-odds', data: { mine: 'pack' } }, tag('uncommon', `${packName(M.rockPack.pack)} ${pctText(100 / M.rockPack.oneIn)}`)),
            h('ul', { class: 'facts' },
                fact('In any rock you break, on any floor · besides its finds'),
                fact(h('span', { class: 'wiki-packpair' }, packImg(M.rockPack.pack, 'wiki-fishpack'), 'always'),
                    h('span', { class: 'wiki-packpair' }, packImg(M.rockPack.advanced, 'wiki-fishpack'), `from ${M.rockPack.advancedFrom}`), big(`1 in ${Math.round(100 / M.rockPack.advancedPct)}`)))) : null,
        part('Mining level',
            h('ul', { class: 'facts' },
                fact('XP for every rock you break'),
                fact('Level 2 takes', big(`${num(miningInfo(0).need)} XP`), `· then +${M.xpStep} a level, up to ${M.maxLevel}`),
                fact('The order board gives Mining XP too'),
                // (what the levels give, T.mining.track: all of it at the Mining level stand)
                M.track ? fact('Levels give', big(`${num(trackSum(M.track, 'packs'))} packs`), 'and', big(`${num(trackSum(M.track, 'cards'))} materials`), '· the Mining level stand shows them') : null)),
        // the Small Geode, a Mining level's: cracked at the geode cutter as the Geode is (the Foraging tab), at its own price and odds
        CARDS.small_geode && M.geodeCut.small_geode ? part(CARDS.small_geode.name,
            h('div', { class: 'wiki-odds' },
                tag('epic', `Gem ${M.geodeCut.small_geode.odds.gem}%`), tag('uncommon', `Breaks: Uncommon stone ${M.geodeCut.small_geode.odds.uncommon}%`), tag('junk', `Breaks: common stone ${M.geodeCut.small_geode.odds.junk}%`)),
            h('ul', { class: 'facts' }, fact('Opened by the geode cutter in the Mountains, for', ' ', icon('coin', 'Coins'), ' ', big(num(M.geodeCut.small_geode.coins))))) : null,
        part('The smelter',
            h('table', { class: 'wiki-table wiki-table--tight' },
                h('thead', null, h('tr', null, h('th', null, 'Makes'), h('th', null, 'Of'))),
                h('tbody', null, Object.entries(M.smelt).map(([id, needs]) => h('tr', null, h('td', null, CARDS[id].name), h('td', null, needsWords(needs))))))),
        part('The tool shed: supplies for the mine',
            h('ul', { class: 'facts' }, fact('Put down in the day\'s mine', big('for everybody'), '· gone with the mine at midnight (UTC)')),
            h('table', { class: 'wiki-table wiki-table--tight' },
                h('thead', null, h('tr', null, h('th', null, 'Makes'), h('th', null, 'Of'), h('th', null, 'Does'))),
                h('tbody', null, KIT_KINDS.map((k) => h('tr', null, h('td', null, `${M.kit[k].makes > 1 ? `${M.kit[k].makes} ` : ''}${KIT_NAMES[k]}`), h('td', null, needsWords(M.kit[k].needs)), h('td', null, kitSays(k))))))),
        part('The tool shed: pickaxes',
            h('ul', { class: 'facts' },
                fact('Each made from', big('the one before'), '· the best one you have digs'),
                fact('One swing every', big(`${M.hitMs / 1000} s`), 'with any · a better one hits more')),
            h('table', { class: 'wiki-table wiki-table--tight' },
                h('thead', null, h('tr', null, h('th', null, ''), h('th', null, 'Mining level'), h('th', null, 'A swing'), h('th', null, 'Hardness'), h('th', null, 'Of'))),
                h('tbody', null, PICK_IDS.map((id) => {
                    const p = T.pickaxes.tiers[id], price = pickPrice(id);
                    return h('tr', null, h('td', null, p.name), h('td', null, num(p.level)), h('td', null, `${p.power} ${p.power === 1 ? 'hit' : 'hits'}`), h('td', null, num(p.hardness)),
                        h('td', null, price ? `${T.pickaxes.tiers[pickBefore(id)].name}, ${needsWords(price.needs)}, ${num(price.coins)} coins` : 'Everybody has it'));
                })))),
        // the Fortune Stone (js/game/fortune.js): its shards, in any rock but dirt and chests; made, then raised a step at a
        // time, each step a floor deeper and more finds there (as the pickaxes' table: each step's floor, finds and cost)
        T.fortune ? part(`The tool shed: the ${CARDS[STONE].name}`,
            h('ul', { class: 'facts' },
                fact(CARDS[SHARD].name, big(`1 in ${num(shardInOf(1))}`), `rocks on floor 1 · 1 in ${num(shardInOf(9))} on floor ${[].concat(T.fortune.shardIn).length} · not dirt or chests`),
                fact('Made of them, then raised', big(`up to +${T.fortune.steps.length}`), '· held, a rock\'s cards come more times over'),
                fact('Floor 1', big('x1'), '· not dirt, chests, coins, packs or XP'),
                fact(CARDS.mountain_heart.name, big(treasureBonusText('mountain_heart')), '· on top of the Stone\'s')),
            h('table', { class: 'wiki-table wiki-table--tight' },
                // (the finds by the pickaxe dug with, a column each for those with their own: R16-9)
                h('thead', null, h('tr', null, h('th', null, ''), h('th', null, 'Floor'), h('th', null, 'Finds'), ...stonePicks().map((id) => h('th', null, T.pickaxes.tiers[id].name)), h('th', null, 'Of'))),
                h('tbody', null, T.fortune.steps.map((st, k) => h('tr', null, h('td', null, `+${k + 1}`), h('td', null, num(k + 2)), h('td', null, `x${stoneTimes(k + 1, k + 2)}`),
                    ...stonePicks().map((id) => h('td', null, `x${stoneTimes(k + 1, k + 2, id)}`)),
                    h('td', null, `${needsWords(st.needs)}, ${num(st.coins)} coins`)))))) : null,
        part('The order board and the cart',
            h('ul', { class: 'facts' },
                fact(big(t('{n} orders', { n: M.orders.count }, 'mine')), 'a day, sized by your Mining level · one free reroll a day, then', big(`${num(M.orders.reroll)} coins`)),
                fact('An order pays', big(`${M.orders.coinsPct}%`), 'of what it takes is worth, Mining XP and a gift'),
                fact('The cart buys any material for', big(`${M.scrapPct}%`), 'of its worth'))),
    ];
}
const needsWords = (needs) => Object.entries(needs).map(([id, n]) => `${n} ${CARDS[id].name}`).join(', ');

/** Night life (T.night.life): what changes outdoors at night, a line each, with pictures. */
function nightPart() {
    const L = T.night.life;
    const art = (id) => pix(`assets/art/${id}.png`, CARDS[id].name, 'wiki-night-art');
    // (the first frame of one of night life's own strips: tools/art/nightlife.py, assets/night/)
    const strip = (name, [w, ht], k = 2) => Object.assign(pix(`assets/night/${name}.png`, '', 'wiki-night-fly'), { style: `width: ${w * k}px; height: ${ht * k}px` });
    const dust = Object.keys(L.moths.dust).map(Number);
    const owls = [...new Set(Object.keys(L.forest.pool).flatMap((t) => nightPool(t)))];
    const flyOdds = 100 - Object.values(L.fireflies.odds).reduce((a, b) => a + b, 0);
    // a Forest win's pack at night, by the wild creature's band (js/game/forest.js nightPackOdds), its day pack first
    const bands = T.forest.packs.map((p, i, all) => [p.pack, i ? all[i - 1].below : 1, p.below]).filter(([day]) => L.forest.packOdds?.[day]);
    return part('At night',
        h('ul', { class: 'facts' },
            fact(icon('moon', ''), big(`${T.night.from}:00 – ${String(T.night.to).padStart(2, '0')}:00`), 'Paris time'),
            fact(big('Forest'), ...owls.slice(0, 4).map(art), `+${owls.length - 4} · packs`, big(times(L.forest.packPct))),
            ...bands.map(([day, lo, below]) => fact(big(`Wild Lv ${lo}${Number.isFinite(below) ? `–${below - 1}` : '+'}`),
                h('span', { class: 'wiki-odds' }, ...Object.entries(L.forest.packOdds[day]).map(([id, w]) => h('span', { class: 'wiki-packpair', title: packName(id) }, packImg(id, 'wiki-fishpack'), `${w}%`))))),
            bands.length ? fact(icon('lock', ''), 'Not in the Shop yet: the first pack') : null,
            fact(big('Fishing'), ...[...nightFish('lake'), ...nightFish('river')].slice(0, 4).map(art), '· rare fish', big(times(L.fish.rarePct)), '· night fish', big(`x${L.fish.weight}`)),
            fact(big('Plaza'), pix('assets/plaza/firefly.png', '', 'wiki-night-fly'), `${L.fireflies.slots.plaza} fireflies · walk into them`),
            fact(h('span', { class: 'wiki-odds' }, ...TIERS.map((t) => tag(t, `${tierName(t)} ${pctText(L.fireflies.odds[t])}`)), h('span', { class: 'odds-tag' }, `Nothing ${+flyOdds.toFixed(2)}%`))),
            // night life's own (js/game/nightlife.js): each a player's own, so many a night
            fact(big('Forest'), strip('moonleaf', [15, 16]), `${L.moonleaf.perNight} a night ·`, ...Object.keys(L.moonleaf.finds).map(art)),
            fact(big('Plaza · Outpost'), strip('moth', [27, 21]), `moths · ${L.moths.perNight} a night ·`, dustIcon(), ` ${Math.min(...dust)}–${Math.max(...dust)}`),
            fact(big('Lake · River'), strip('star', [45, 22], 1.5), `tap · ${L.stars.perNight} a night ·`, icon('pxp', 'XP'), icon('fxp', 'Fishing XP'), ...(luckOff() ? [] : [icon('luck', 'Luck XP')]))));
}

const TABS = [['packs', 'Packs', packsTab], ['elements', 'Elements', elementsTab], ['cards', 'Cards', cardsTab], ['idle', 'Farm and expeditions', idleTab], ['level', 'Level', levelTab], ['luck', 'Luck', luckTab], ['fishing', 'Fishing', fishingTab], ['river', 'River', riverTab], ['foraging', 'Foraging', foragingTab], ['mining', 'Mining', miningTab, 'mountains'], ['events', 'Events', eventsTab]];

/** The wiki: its tab is the second part of the address (#/wiki/fishing). */
export function wikiScreen(ui) {
    const tabs = TABS.filter(([id, , , feature]) => (!feature || featureOn(feature)) && (id !== 'luck' || !luckOff()));      // (a part not open yet: not in the wiki either)
    const tab = tabs.find(([id]) => id === ui.route[1]) || tabs[0];
    return { el: h('section', { class: 'screen wiki', data: { tab: tab[0] } },
        h('div', { class: 'chips wiki-tabs' }, tabs.map(([id, name]) => h('button', {
            type: 'button', class: `chip ${id === tab[0] ? 'is-on' : ''}`.trim(), 'aria-pressed': String(id === tab[0]), onClick: () => ui.go(`wiki/${id}`),
        }, name))),
        tab[2](ui.store.save)) };
}

// --------------------------------------------------------- the crystal ball
/**
 * Every creature there is, and how many of it exist in the whole game: plain, golden and rainbow. A
 * creature this player has not found is an outline here too, so the ball gives nothing away: it only
 * says that somebody has it. Nobody is named.
 */
export function orbScreen(ui) {
    const save = ui.store.save;
    const body = h('div', { class: 'orb-body' }, h('p', { class: 'plain center orb-wait', role: 'status' }, 'The ball clears...'));
    const screen = h('section', { class: 'screen cards orb' }, body);
    let alive = true;
    const draw = (counts) => {
        const of = (id, m = null) => counts[countOf(id, m)] || 0;
        const all = (id) => of(id) + Object.keys(T.mutations).reduce((sum, m) => sum + of(id, m), 0);
        const pip = (cls, n, label) => h('span', { class: `orb-pip ${cls} ${n ? '' : 'is-none'}`.trim(), title: label, 'aria-label': `${label}: ${num(n)}` }, h('i'), num(n));
        const seen = CREATURES.filter((id) => all(id) > 0).length;
        fill(body,
            h('p', { class: 'orb-total', role: 'status' }, h('strong', null, `${seen}/${CREATURES.length}`), ' creatures found by anybody'),
            T.elements.map((element) => {
                // those somebody has first, then the rarest first
                const ids = CREATURES.filter((id) => CARDS[id].element === element).sort((a, b) => (all(b) > 0) - (all(a) > 0) || RARITY[CARDS[b].rarity].order - RARITY[CARDS[a].rarity].order);
                return h('div', { class: 'index-row' },
                    h('h2', { class: 'head head--row' }, icon(`el-${element}-lg`, ''), ` ${T.elementNames[element]} `, h('span', { class: 'soft' }, `${ids.filter((id) => all(id) > 0).length}/${ids.length}`)),
                    h('div', { class: 'grid' }, ids.map((id) => {
                        const card = designEl(CARDS[id], { found: !!save.index[id] });
                        // (an outline says "Not found yet", which here would be about this player: say whether anybody has it)
                        if (!save.index[id]) setText(card.querySelector('.card-line'), all(id) ? 'Somebody has it' : 'Nobody yet');
                        return h('div', { class: `orb-tile ${all(id) ? '' : 'is-none'}`.trim(), data: { card: id, found: all(id) ? '1' : '0' } },
                            card,
                            h('div', { class: 'orb-pips' },
                                pip('orb-pip--plain', of(id), 'Normal cards in the world'),
                                Object.entries(T.mutations).map(([m, v]) => pip(`orb-pip--${m}`, of(id, m), `${v.name} cards in the world`))));
                    })));
            }));
    };
    const fail = () => fill(body, h('p', { class: 'plain center orb-wait', role: 'status' }, 'The ball stays dark: the server cannot be reached now.'));
    if (!ui.cloud.found) fail();
    else ui.cloud.found().then((counts) => { if (alive) draw(counts || {}); }, () => { if (alive) fail(); });
    return { el: screen, unmount() { alive = false; } };
}
