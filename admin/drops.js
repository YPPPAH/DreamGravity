// Drop chances: what each thing of the game gives, and how often. Worked out from the game's own rules and numbers
// (js/game/*, js/data/tuning*), so they follow every change by themselves: each table is either read straight from the
// numbers (`exact`) or found by doing the thing many times with the real rule (`roll`, in a worker: drops-worker.js),
// anew for each version of the game (kept in this browser by its build).
//
// A table's rows: { key, label, rarity, pct (in how many tries of a hundred it comes), avg (how many on average, when
// it can be more than one) }. `rare`: lines for what is too rare to be seen in so many tries (one in a million).
import { T, RARITY } from '../js/data/tuning.js';
import { CARDS } from '../js/data/cards.js';
import { makeRng, hashSeed } from '../js/game/rng.js';
import { openPack, packOdds } from '../js/game/packs.js';
import { grassWild, ringLevels, fallingPct, bossById, bossLoot, nightPack, nightPackOdds, dayPackOf } from '../js/game/forest.js';
import { rollCatch, ROD_IDS } from '../js/game/fishing.js';
import { rollShake, crackGeode, geodeCutOf } from '../js/game/forage.js';
import { giftOf } from '../js/game/pets.js';
import { rollSmelt } from '../js/game/smithy.js';
import { expeditionLoot } from '../js/game/expeditions.js';
import { adventOdds } from '../js/game/advent.js';
import { mysteryPack } from '../js/game/merchant.js';
import { marketOffers } from '../js/game/night.js';
import { dailyPack, mutatedOf } from '../js/game/stages.js';
import { bottleOf, chestOf, damFind } from '../js/game/river.js';
import { rollFinds, rollVein, ROCK_KINDS } from '../js/game/mine.js';
import { BOOTS, bootsIn, rollBoots } from '../js/game/boots.js';
import { MINE_TREASURES } from '../js/game/minetreasure.js';
import { STONE, SHARD, shardOn, stoneTimes, stonePicks, shardInOf } from '../js/game/fortune.js';
import { leafFind, mothDust, starXp } from '../js/game/nightlife.js';
import { playerXpFor } from '../js/game/player.js';
import { masteryXpFor } from '../js/game/fishing.js';
import { luckXpFor } from '../js/game/luck.js';
import { giantLoot, startHp } from '../js/game/giant.js';
import { pickOdds, relicChance } from '../js/game/giantrelics.js';

const packName = (id) => T.packs[id]?.name || id;
const cardKey = (id, m) => `card:${id}${m ? `:${m}` : ''}`;
const RINGS = ['Outer ring', 'Middle ring', 'Inner ring'];
const MUT = { gold: 'Golden', rainbow: 'Rainbow' };

/** The name and tier of a row's key. */
export function labelOf(key) {
    const [kind, id, m] = key.split(':');
    if (kind === 'card') return { label: `${m ? `${MUT[m] || m} ` : ''}${CARDS[id]?.name || id}`, rarity: CARDS[id]?.rarity, card: id };
    if (kind === 'pack') return { label: packName(id), pack: id };
    if (kind === 'up') return { label: `Turned into the ${packName(id)}`, pack: id };
    if (kind === 'item') return { label: T.items[id]?.name || id, rarity: T.items[id]?.rarity, item: id };
    if (kind === 'otter') return { label: `An otter (${id})`, rarity: id };
    if (kind === 'bait') return { label: `Bait: ${T.fishing.bait?.[id]?.name || id}` };
    if (kind === 'xp') return { label: { player: 'Player XP', fishing: 'Fishing XP', luck: 'Luck XP' }[id] || `${id} XP` };
    if (kind === 'part' && id) return { label: `Rod part: ${T.fishing.river.parts[id] || id}`, rarity: 'rare', item: id };          // (item: its picture, assets/art/gear-<part>.png)
    const words = { coins: 'Coins', chips: 'Casino chips', part: 'A rod part', roe: 'Golden Roe', piece: 'A map piece', nothing: 'Nothing', level: 'Level', dust: 'Stardust' };
    return { label: words[kind] || key };
}

// ---- the sources, by group. `opts`: the choices that change it ({ name: [[value, words], ...] }), the first the one shown first.
// (the rod in hand: each makes the rarer fish likelier, x its `rare`; the built ones are made at the mill's workshop)
const rodOpts = Object.entries(T.fishing.rods).map(([id, r]) => [id, `${r.name} (rare x${r.rare})`]);
const fishOpts = { level: [[1, 'Fishing level 1'], [10, '10'], [25, '25'], [40, '40'], [T.fishing.maxLevel, `${T.fishing.maxLevel}`]], how: [['hand', 'Cast by hand'], ['rod', 'The rod by itself']], rod: rodOpts };
const catchKeys = (c) => {
    if (c.kind === 'card') return [[cardKey(c.id), 1]];
    if (c.kind === 'pack') return [[`pack:${c.pack}`, 1]];
    if (c.kind === 'otter') return [[`otter:${c.rarity}`, 1]];
    if (c.kind === 'part') return [[`part:${c.part}`, 1]];
    return [[c.kind, c.n || 1]];
};
const fishRoll = (water) => ({ base, i, o }) => catchKeys(rollCatch(base, i, Number(o.level), o.how === 'rod', T.fishing.rods[o.rod]?.rare || 1, 1, { water }));
// the River's fish run, cast in by hand: its own finds first (a rod part only of the next rod to build, by the rod in hand)
const runOpts = { rod: rodOpts.filter(([id]) => ROD_IDS.indexOf(id) >= ROD_IDS.indexOf('golden')), level: [[T.fishing.river.mastery, `Fishing level ${T.fishing.river.mastery}`], [45, '45'], [T.fishing.maxLevel, `${T.fishing.maxLevel}`]] };
const runRoll = ({ base, i, o }) => catchKeys(rollCatch(base, i, Number(o.level), false, T.fishing.rods[o.rod]?.rare || 1, 1, { water: 'river', run: true, rod: o.rod, parts: {} }));
const treasureLine = (what, inN) => `A treasure: 1 in ${inN.toLocaleString('en-US')} ${what} (before anything else is rolled).`;

export const SOURCES = [
    // packs: every pack there is
    ...Object.keys(T.packs).map((id) => ({
        group: 'Packs', id: `pack.${id}`, name: packName(id), tries: T.packs[id].contains ? 8000 : 20000,
        note: T.packs[id].contains ? 'Holds one other pack, each as likely.' : `Holds ${Object.entries(T.packs[id].holds).map(([k, n]) => (k === 'any' ? `${n} cards of any kind (${Object.entries(T.packs[id].any).map(([x, w]) => `${x} ${w}`).join(', ')})` : `${n} ${k}${n > 1 ? 's' : ''}`)).join(', ')}. Rarity odds: ${packOdds(id).map(([r, p]) => `${r} ${+p.toFixed(1)}%`).join(', ')}.`
            + (T.packs[id].up ? ` In ${T.packUpPct} of 100 it turns into the ${packName(T.packs[id].up)} as it is opened.` : ''),
        per: 'pack',
        roll: ({ base, i }) => {
            const r = openPack(id, { seed: base, packNo: i, serials: {}, now: 0 });
            const out = r.cards.map((c) => [cardKey(c.id, c.m), 1]);
            if (r.pack) out.push([`pack:${r.pack}`, 1]);
            if (r.bonus) out.push([`pack:${r.bonus}`, 1]);
            if (r.up) out.push([`up:${r.up}`, 1]);
            return out;
        },
    })),
    // the Forest
    ...RINGS.map((name, ring) => ({
        group: 'Forest', id: `grass.${ring}`, name: `Tall grass: ${name.toLowerCase()}`, tries: 20000, per: 'creature that jumps out',
        note: `Levels ${T.forest.rings[ring].levels.join(' to ')}${T.forest.rings[ring].follow ? ` (higher with a stronger creature: from ${T.forest.rings[ring].follow.under} levels below the player's creature to ${T.forest.rings[ring].follow.over} above it)` : ''}. A creature jumps out ${T.forest.grass.stepPct} times in 100 every ${T.forest.grass.stepPx} pixels walked in the grass, at most once every ${T.forest.grass.gapMs / 1000} s.`,
        roll: ({ base, i }) => { const w = grassWild(base, i, ring); return w ? [[cardKey(w.id), 1]] : [['nothing', 1]]; },
    })),
    {
        group: 'Forest', id: 'forest.win', name: 'A won Forest fight', per: 'win',
        opts: { gap: [[0, 'Even fight'], [5, '5 levels above it'], [10, '10 above'], [20, '20 above']], ring: RINGS.map((n, r) => [r, n]), when: [['day', 'By day'], ['night', 'At night']],
            level: [[30, 'Player level 30+'], [20, 'Player level 20 to 29'], [10, 'Player level 10 to 19'], [5, 'Player level 5 to 9']],
            buddy: [[0, 'Creature up to level 38'], [45, 'Creature level 45'], [55, 'Creature level 55'], [70, 'Creature level 70']] },
        note: 'Coins come with every win. The Material is the beaten creature\'s element\'s. Being above the wild creature lowers the chances; being below does not raise them. The inner ring\'s creatures go up with the player\'s creature (pick its level; the other rings stay as they are). '
            + `At night the pack chance is ${T.night.life.forest.packPct}% of the day's, and the pack one of the creature packs by the night's odds of the creature's band (night.life.forest.packOdds): a pack the Shop does not sell yet at the player's level gives its share to the band's day pack (by day the level changes nothing).`,
        exact: (o) => {
            const F = T.forest, over = Number(o.gap), [lo, hi] = ringLevels(Number(o.ring), Number(o.buddy)), night = o.when === 'night';
            const packs = {};
            for (let l = lo; l <= hi; l++) {
                const odds = night ? nightPackOdds(dayPackOf(l), Number(o.level)) : [[dayPackOf(l), 1]];
                const all = odds.reduce((a, [, w]) => a + w, 0);
                for (const [id, w] of odds) packs[id] = (packs[id] || 0) + w / all / (hi - lo + 1);
            }
            const pack = fallingPct(night ? nightPack() : F.pack, over);
            return [
                { key: 'coins', pct: 100, avg: F.coinBase + F.coinPerLevel * (lo + hi) / 2 },
                { key: 'material', label: 'A Material (the creature\'s element)', rarity: 'junk', pct: fallingPct(F.junk, over) },
                { key: `card:${T.upgrade.charm}`, pct: fallingPct(F.charm, over) },
                ...Object.entries(packs).map(([id, share]) => ({ key: `pack:${id}`, pct: pack * share })),
            ];
        },
    },
    {
        group: 'Forest', id: 'forest.boss', name: 'The Forest boss (a won fight)', tries: 20000, per: 'win',
        note: `Every member of the party that beat it gets this. The boss: ${Object.entries(T.forest.boss.tiers || {}).map(([r, w]) => `${r} ${w}`).join(', ')} (weights).`,
        roll: ({ base, i }) => {
            const r = bossLoot({ save: { seed: base }, boss: bossById(`b${i}`), attempt: 0, serials: {}, now: 0 });
            return [[`pack:${r.pack}`, 1], ['coins', r.coins], ...r.cards.map((c) => [cardKey(c.id), 1])];
        },
    },
    // fishing
    { group: 'Fishing', id: 'fish.lake', name: 'The Lake', tries: 50000, per: 'catch', opts: fishOpts, roll: fishRoll('lake'),
        note: `No bait (bait makes the rarer fish likelier still: x its rare). Fish of a rarity are each as likely. The rarer fish's weights (Uncommon up) are ${Object.entries(T.fishing.fish).map(([r, w]) => `${r} ${w}`).join(', ')}: 15% lower since January 2027 (rule 16).`,
        rare: () => [treasureLine('catches', T.fishing.treasureIn)] },
    { group: 'Fishing', id: 'fish.river', name: 'The River', tries: 50000, per: 'catch', opts: fishOpts, roll: fishRoll('river'),
        note: 'Outside the fish run, no bait.', rare: () => [treasureLine('catches', T.fishing.treasureIn)] },
    { group: 'Fishing', id: 'river.run', name: 'The River\'s fish run', tries: 60000, per: 'cast in it', opts: runOpts, roll: runRoll,
        note: `A cast by hand on the fish run, no bait, no part held yet. A rod part comes only for the next rod to build with the rod in hand: ${Object.values(T.fishing.rods).filter((r) => r.built).map((r) => `the ${r.name}'s (${r.parts.map((k) => T.fishing.river.parts[k]).join(', ')}) one cast in ${(r.partIn || T.fishing.river.run.partIn).toLocaleString('en-US')}`).join('; ')}; none with the ${T.fishing.rods[ROD_IDS[ROD_IDS.length - 1]].name}.`,
        rare: () => [treasureLine('catches', T.fishing.treasureIn)] },
    { group: 'Fishing', id: 'river.bottle', name: 'A message in a bottle', tries: 20000, per: 'bottle',
        roll: ({ base, i }) => { const b = bottleOf(base, i); return b.pack ? [[`pack:${b.pack}`, 1]] : b.piece ? [['piece', 1]] : b.bait ? [[`bait:${b.bait[0]}`, b.bait[1]]] : [['coins', b.coins]]; } },
    { group: 'Fishing', id: 'river.chest', name: 'A buried chest (River)', tries: 20000, per: 'chest',
        roll: ({ base, i }) => { const c = chestOf(base, i); return [['coins', c.coins], ...Object.entries(c.packs).map(([p, n]) => [`pack:${p}`, n]), ...(c.find ? [[cardKey(c.find), 1]] : [])]; } },
    { group: 'Fishing', id: 'river.dam', name: 'The beaver dam', tries: 20000, per: 'tap', roll: ({ base, i }) => [[cardKey(damFind(base, i)), 1]] },
    // shaking, the geode
    ...['tree', 'bush', 'rock'].map((kind) => ({
        group: 'Shaking', id: `shake.${kind}`, name: `Shaking a ${kind}`, tries: 50000, per: 'shake', note: 'The same in every place: places differ only in how many sparkle.',
        roll: ({ base, i }) => { const r = rollShake(base, 'drops', i, kind); return r ? [[cardKey(r.id), 1]] : [['nothing', 1]]; },
        rare: () => [treasureLine('shakes', T.forage.treasureIn)],
    })),
    { group: 'Shaking', id: 'geode', name: 'Cracking a Geode', tries: 20000, per: 'geode', roll: ({ base, i }) => [[cardKey(crackGeode(base, i).id), 1]] },
    { group: 'Shaking', id: 'small_geode', name: 'Cracking a Small Geode', tries: 20000, per: 'geode', note: 'A Mining level\'s reward: cracked at the geode cutter.',
        roll: ({ base, i }) => { const c = geodeCutOf('small_geode'); return [[cardKey(crackGeode(base, i, c.odds, c.id).id), 1]]; } },
    // the mine at the Mountains
    { group: 'Mining', id: 'mine.rock', name: 'A rock of the mine, broken', tries: 20000, per: 'rock broken', opts: { kind: ROCK_KINDS.filter((k) => k !== 'gate').map((k) => [k, `${k[0].toUpperCase()}${k.slice(1)} (${T.mining.hp[k]} hits)`]) },
        note: `Only the player whose hit breaks it gets this, and its Mining XP: ${ROCK_KINDS.map((k) => `${k} ${T.mining.xp[k]}`).join(', ')}. A floor down: XP x${T.mining.deeper.xp}, its rock x${T.mining.deeper.hp} the hits and +${T.mining.deeper.hard} hardness (the Mountains tab: the swings each pickaxe takes); anthracite, silver, fluorite and mithril lie below only, and the gate is the first floor's way down.${ROCK_KINDS.filter((k) => bootsIn(k) > 0).map((k) => ` A ${k}, on every floor: the ${CARDS[BOOTS].name} too, in ${bootsIn(k)} of a hundred (a treasure card, numbered: one pair worn, the spare ones to trade).`).join('')}`,
        // (and the Fortune Shard, 1 rock in T.fortune.shardIn (by floor) but dirt and chests, on dice of its own: js/game/fortune.js)
        roll: ({ base, i, o }) => { const r = rollFinds(base, 'drops', i, o.kind), boots = rollBoots(base, 'drops', i, o.kind), shard = shardOn(base, 'drops', i, o.kind, 1); return [...r.cards.map((id) => [cardKey(id), 1]), ...(r.coins ? [['coins', r.coins]] : []), ...Object.entries(r.packs).map(([p, n]) => [`pack:${p}`, n]), ...(boots ? [[cardKey(boots), 1]] : []), ...(shard ? [[cardKey(SHARD), 1]] : [])]; },
        // (the mine's treasures: js/game/minetreasure.js)
        rare: () => [`A treasure: 1 in ${T.mining.treasureIn.toLocaleString('en-US')} rocks broken, any kind, on any floor, besides its finds (on dice of its own): ${MINE_TREASURES.map((id) => CARDS[id].name).join(' or ')}, each as likely.`,
            // (a rock's pack: js/game/mine.js rockPack, in the rolls above at Mining level 1)
            ...(T.mining.rockPack ? [`A pack: 1 in ${T.mining.rockPack.oneIn.toLocaleString('en-US')} rocks broken, any kind, on any floor, besides its finds (on dice of its own): the ${T.packs[T.mining.rockPack.pack].name}; from Mining level ${T.mining.rockPack.advancedFrom}, ${T.mining.rockPack.advancedPct} of a hundred of them the ${T.packs[T.mining.rockPack.advanced].name} instead.`] : []),
            // (the shard deeper, likelier: R16-10; what a held Fortune Stone and the Heart do to the cards above:
            // js/game/fortune.js, js/game/minetreasure.js)
            ...(T.fortune ? [`The ${CARDS[SHARD].name} in the rolls above is floor 1's, 1 in ${shardInOf(1)} (not dirt or chests); a floor down, likelier: 1 in ${[].concat(T.fortune.shardIn).slice(1).join(' / ')} on floors 2 to ${[].concat(T.fortune.shardIn).length}.`,
                `The ${CARDS[STONE].name} held (made at the tool shed, +1 to +${T.fortune.steps.length}): the cards above (not dirt's or a chest's) x${T.fortune.steps.map((_, k) => `${stoneTimes(k + 1, k + 2)} on floor ${k + 2}`).join(', x')}${stonePicks().map((id) => `; with the ${T.pickaxes.tiers[id].name} x${T.fortune.steps.map((_, k) => stoneTimes(k + 1, k + 2, id)).join(', x')}`).join('')} (each step reaching a floor deeper; a floor past its last step: that step's; floor 1 x1; a part of a copy, on dice of its own). Coins, packs, the shard and Mining XP as they are.`] : []),
            `The ${CARDS.mountain_heart.name} held: in ${T.mining.treasureBonus.mountain_heart.fortunePct} of a hundred rocks broken its cards come twice (after the Stone's), on dice of its own.`] },
    { group: 'Mining', id: 'mine.vein', name: 'A crystal vein, broken at night', tries: 20000, per: 'vein broken',
        note: `${T.mining.veins.count} rocks glow in the mine each night. Only the hit that breaks one gets this, besides the rock's own finds. Mining XP: ${T.mining.veins.xp} more.`,
        roll: ({ base, i }) => { const r = rollVein(base, 'drops', i); return [...r.cards.map((id) => [cardKey(id), 1]), ...(r.coins ? [['coins', r.coins]] : []), ...Object.entries(r.packs).map(([p, n]) => [`pack:${p}`, n])]; } },
    // the Plaza and the outpost
    { group: 'Shops and pets', id: 'pet.pat', name: 'A pet\'s gift (a pat a day)', tries: 20000, per: 'gift', opts: { meal: Object.keys(T.pets.gift).map((m) => [m, m.replace(/_/g, ' ')]) },
        note: 'By what the pet last ate.',
        roll: ({ base, i, o }) => { const g = giftOf(makeRng(hashSeed(base, 'pat', i)).next, o.meal); return g.pack ? [[`pack:${g.pack}`, 1]] : [[cardKey(g.material), 1]]; } },
    { group: 'Shops and pets', id: 'smelt', name: 'Smelting at the Blacksmith', tries: 20000, per: 'smelt (no hits in the game)', opts: { rarity: Object.keys(T.smithy.smelt.odds).map((r) => [r, `${r[0].toUpperCase()}${r.slice(1)} equipment`]) },
        note: `${T.smithy.smelt.base} Material, one more for each hit in the game (up to ${T.smithy.smelt.rounds}), each rolled the same way.`,
        roll: ({ base, i, o }) => rollSmelt(makeRng(hashSeed(base, 'smelt', i)), o.rarity, 0).map((id) => [cardKey(id), 1]) },
    { group: 'Shops and pets', id: 'mystery', name: 'A merchant\'s mystery pack', tries: 20000, per: 'mystery pack', roll: ({ base, i }) => [[`pack:${mysteryPack(base, i)}`, 1]] },
    { group: 'Shops and pets', id: 'night', name: 'The night market (what is on sale)', tries: 5000, per: 'night', note: 'Each night is the same for everybody.',
        roll: ({ base, i }) => marketOffers(`drops-${base}-${i}`).map((o) => [o.card ? cardKey(o.card, o.m) : o.pack ? `pack:${o.pack}` : o.item ? `item:${o.item}` : o.id, 1]) },
    { group: 'Shops and pets', id: 'advent', name: 'A door of the advent calendar', per: 'door', exact: () => adventOdds().map(([id, pct]) => ({ key: `pack:${id}`, pct })) },
    // expeditions
    { group: 'Expeditions', id: 'trip', name: 'An expedition (per creature sent)', tries: 20000, per: 'creature sent',
        opts: { tier: T.expedition.tiers.map((t) => [t.id, t.name]), luck: [[0, 'A Common creature, level 1'], [60, 'Luck 60'], [90, 'An Epic at level 45']] },
        note: 'Half equipment, half blessings, of the creature\'s element (Fire here; the others alike).',
        roll: ({ base, i, o }) => expeditionLoot({ seed: base, no: i, tier: o.tier, elements: ['fire'], luck: [Number(o.luck)], serials: {}, now: 0 }).cards.map((c) => [cardKey(c.id), 1]) },
    // the Trail, the Daily Hunt, the casino's wheel
    // night life's own (js/game/nightlife.js): a player's own, so many a night, each with the server's dice
    { group: 'Night', id: 'night.moonleaf', name: 'A moonleaf picked (the Forest, at night)', tries: 20000, per: 'moonleaf',
        note: `${T.night.life.moonleaf.perNight} a night for each player.`, roll: ({ base, i }) => [[cardKey(leafFind(makeRng(hashSeed(base, 'moonleaf', i)))), 1]] },
    { group: 'Night', id: 'night.moth', name: 'A moth caught (the Plaza, the outpost, at night)', tries: 20000, per: 'moth',
        note: `${T.night.life.moths.perNight} a night for each player, ${Object.values(T.night.life.moths.slots).join(' and ')} out at once.`, roll: ({ base, i }) => [['dust', mothDust(makeRng(hashSeed(base, 'moth', i)))]] },
    { group: 'Night', id: 'night.star', name: 'A shooting star caught (the Lake, the River, at night)', tries: 20000, per: 'star',
        opts: { level: [[20, 'Level 20, fishing 30, Luck 5'], [10, 'Level 10, fishing 10, Luck 1'], [40, 'Level 40, fishing 45, Luck 20']] },
        note: `${T.night.life.stars.perNight} a night for each player. The XP is a share of what the next level of its kind takes.`,
        roll: ({ base, i, o }) => {
            const [lv, fish, luck] = { 10: [10, 10, 1], 20: [20, 30, 5], 40: [40, 45, 20] }[o.level];
            const save = { player: { xp: playerXpFor(lv) }, fishing: { xp: Array.from({ length: fish - 1 }, (_, k) => masteryXpFor(k + 1)).reduce((a, b) => a + b, 0) }, luck: { xp: luckXpFor(luck), paid: luck } };
            const g = starXp(save, makeRng(hashSeed(base, 'star', i)));
            return g ? [[`xp:${g.kind}`, g.xp]] : [['nothing', 1]];
        } },
    { group: 'Fights and casino', id: 'daily', name: 'The Daily Hunt (the day\'s first win)', per: 'day',
        opts: { level: T.rewards.dailyByLevel.map(([from]) => [Math.max(1, from), `Player level ${Math.max(1, from)}+`]) },
        exact: (o = {}) => {
            const plain = dailyPack(Number(o.level) || 1), b = T.rewards.dailyBonus, mut = b && mutatedOf(plain);
            return mut ? [{ key: `pack:${mut}`, pct: b.pct }, { key: `pack:${plain}`, pct: 100 - b.pct, avg: T.rewards.daily }] : [{ key: `pack:${plain}`, pct: 100, avg: T.rewards.daily }];
        } },
    // the Giant (js/game/giant.js giantLoot): its fall pays each player who took enough of its health, by their share;
    // and now and then a relic on top (js/game/giantrelics.js: relicChance, then pickOdds), likelier for the top hitter
    { group: 'Fights and casino', id: 'giant', name: 'The Giant, felled (by your share of its health)', per: 'fall',
        opts: { share: [...T.giant.bands.map((b) => [b.from, `${Math.round(b.from * 100)}% of its health${b.from === T.giant.minShare ? ' (the least that pays)' : ''}`]), [1, 'All of it (felled alone)']],
            top: [['no', 'Not the top hitter'], ['yes', 'The top hitter (the most of its health, ties too)']] },
        note: `Paid by letter, when it falls, to every player who took ${Math.round(T.giant.minShare * 100)}% of its health or more: less pays nothing. The next comes a day after it falls. `
            + `Coins ${T.giant.coins.base} + ${T.giant.coins.per.toLocaleString('en-US')} x the share, Stardust ${T.giant.dust.base} + ${T.giant.dust.per} x the share, and the packs of the last band the share reaches. `
            + `Its health: enough to last ${T.giant.lasts} days at the pace the one before fell, at most ${Math.round((T.giant.grow - 1) * 100)}% more or ${Math.round((1 - T.giant.shrink) * 100)}% less than that one's, and ${T.giant.least.toLocaleString('en-US')} at least; the first a week of every swing of ${T.giant.start} players at ${T.giant.swing.toLocaleString('en-US')} a swing (${startHp().toLocaleString('en-US')}). `
            + `A relic with it: 1 in ${T.giantRelics.top} for the top hitter, 1 in ${T.giantRelics.others} for the others from ${Math.round(T.giantRelics.from * 100)}% of its health; `
            + `of a rarity by ${Object.entries(T.giantRelics.pick).map(([r, n]) => `${RARITY[r]?.name || r} ${n}`).join(', ')} in a hundred, each of a rarity as likely. The Giant's Crown pays ${T.giantRelics.bonus.giants_crown.giantPayPct}% more coins and Stardust (not shown here). `
            + `A relic that changes hands (a trade, a gift, the Market) cannot again for ${T.giantRelics.tradeDays} days.`,
        exact: (o = {}) => {
            const loot = giantLoot(Number(o.share));
            if (!loot) return [{ key: 'nothing', pct: 100 }];
            const chance = relicChance(Number(o.share), o.top === 'yes');
            const relics = chance > 0 ? Object.entries(pickOdds()).map(([id, p]) => ({ key: cardKey(id), pct: 100 * chance * p })) : [];
            return [{ key: 'coins', pct: 100, avg: loot.coins }, { key: 'dust', pct: 100, avg: loot.dust }, ...Object.entries(loot.packs).map(([id, n]) => ({ key: `pack:${id}`, pct: 100, avg: n })), ...relics];
        } },
    { group: 'Fights and casino', id: 'wheel', name: 'The casino\'s Wheel of Fortune', per: 'spin (times 1)',
        exact: () => {
            const s = T.casino.wheel.slices, rows = {};
            for (const x of s) { const k = x.pack ? `pack:${x.pack}` : `chips:${x.chips}`; rows[k] = (rows[k] || 0) + 100 / s.length; }
            return Object.entries(rows).map(([key, pct]) => (key.startsWith('chips:') ? { key: 'chips', label: `${key.slice(6)} chips`, pct } : { key, pct }));
        } },
];

/** The rows of a source rolled `n` times from `base` (in the worker): { rows, n }. */
export function rollSource(id, o, base, n) {
    const src = SOURCES.find((s) => s.id === id);
    const hits = new Map();
    for (let i = 0; i < n; i++) {
        const seen = new Map();
        for (const [k, amount] of src.roll({ base, i, o })) seen.set(k, (seen.get(k) || 0) + amount);
        for (const [k, amount] of seen) { const h = hits.get(k) || { n: 0, sum: 0 }; h.n++; h.sum += amount; hits.set(k, h); }
    }
    return { n, rows: [...hits].map(([key, h]) => ({ key, pct: (h.n * 100) / n, avg: h.sum / h.n })) };
}

/** The choices a source is shown with, by default. */
export const optsOf = (src, ui = {}) => Object.fromEntries(Object.entries(src.opts || {}).map(([k, list]) => [k, list.some(([v]) => String(v) === String(ui[k])) ? ui[k] : list[0][0]]));

