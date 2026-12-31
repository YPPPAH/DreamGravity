// Written out of js/data/tuning.js (it puts it back together as T): change the numbers here.
// One file a feature, so that features built side by side do not change the same lines.

// Night (js/game/night.js): from `from` o'clock to `to` o'clock in `zone` (Paris), the same for every player. The
// outdoor maps go dark and their lamps and fires glow. The Plaza's night market opens then, with
// `offers` things of `pool` for coins, new every night (picked by `weight`), `limit` of each a night.
// kind: pack (the pack `pack`), item (one of T.items), card (one `card`).
export const night = {
    zone: 'Europe/Paris',
    from: 20,
    to: 6,
    // the night market: 1 to 5 things a night (`count`, by `countWeights`), each one of a kind and dear,
    // one of each per player a night. A thing with `pick` is tonight's card of that kind and rarity, the same
    // for everybody (and `m`: golden or rainbow). (No treasure: one sells for a million coins.) The Epic things
    // cost several days of a player's coins (about 5,000 a day by level 20), never more than a week. (The Pack of Packs and
    // the two Superior cards 25% less than at first, the owner's pick 2026-12-25, B22: 9,000, 10,000 and 24,000 before.)
    market: {
        count: [1, 2, 3, 4, 5],
        countWeights: [1, 2, 3, 2, 1],
        pool: [
            { id: 'mutated_epic', kind: 'pack', pack: 'mutated_epic', coins: 15000, limit: 1, weight: 3 },
            { id: 'pack_of_packs', kind: 'pack', pack: 'pack_of_packs', coins: 6750, limit: 1, weight: 2 },
            { id: 'golden_epic', kind: 'card', pick: { kind: 'creature', rarity: 'epic' }, m: 'gold', coins: 20000, limit: 1, weight: 2 },
            { id: 'rainbow_epic', kind: 'card', pick: { kind: 'creature', rarity: 'epic' }, m: 'rainbow', coins: 35000, limit: 1, weight: 1 },
            // (`prices`: what one of the cards it may pick costs instead: the mine's four gems, which the mine gives every
            // day, for half; the owner's B32, 2026-12-28: "keeping it but a bit less pricey")
            { id: 'epic_material', kind: 'card', pick: { kind: 'material', rarity: 'epic' }, coins: 5000, prices: { ruby: 2500, sapphire: 2500, emerald: 2500, amethyst: 2500 }, limit: 1, weight: 2 },
            { id: 'feast', kind: 'item', item: 'feast', coins: 4000, limit: 1, weight: 2 },
            { id: 'mutated_advanced', kind: 'pack', pack: 'mutated_advanced', coins: 6000, limit: 1, weight: 2 },
            // (a Superior sells for more than an Epic: a rainbow one up to 21,185 coins at its top level)
            { id: 'golden_superior', kind: 'card', pick: { kind: 'creature', rarity: 'superior' }, m: 'gold', coins: 7500, limit: 1, weight: 2 },
            { id: 'rainbow_superior', kind: 'card', pick: { kind: 'creature', rarity: 'superior' }, m: 'rainbow', coins: 18000, limit: 1, weight: 1 },
            { id: 'hunters_stew', kind: 'item', item: 'hunters_stew', coins: 2500, limit: 1, weight: 2 },
        ],
    },
    // Night life (js/game/night.js nightLife): at night the outdoor maps change; by day nothing of this counts.
    // - forest: a creature out of the tall grass is one of `pool` (real animals of the night, by tier: its tier is
    //   drawn as by day), and the pack chance of a win is `packPct`% of the day's (pct, perLevel and min alike).
    //   The pack a win gives is one of the creature packs, by `packOdds` (weights, a hundred in all) of the band the
    //   wild creature's level is in, named by the band's day pack (T.forest.packs: under 12 starter, under 25 beginner,
    //   then advanced): the day pack most often, better ones rarer the better they are, rarer in a lower band. A pack the
    //   Shop does not sell yet at the player's level (T.shop.from; a mutated pack as its plain one) is left out, and its
    //   share goes to the day pack (js/game/forest.js nightPackOdds). A band holds only its day pack and packs worth more
    //   (coins and Stardust), so a night win is never a worse pack than by day. (The owner's word 2026-12-25, B18: "spread
    //   the chance to all the creature packs, keeping in mind player level and wild creature level", not fewer packs.)
    // - fish: a fish hooked at the Lake or the River is rarer (`rarePct`% of the rarer kinds' weights, as a rod's
    //   x rare), and the fish of the night of its water (`lake`, `river`) weigh `weight` times the others of their rarity.
    //   (The rod by itself too; the otters' baskets fill over hours: not they.)
    // - fireflies: `slots` of them over a map at once, walked into for a small find of the bush pool (`odds`, %:
    //   the rest is nothing), shared and back again as a shaken tree is (T.forage respawnMs, by who is online).
    life: {
        forest: {
            pool: {
                common: ['storm_owl', 'dusk_bat', 'cinder_moth', 'hedgehog', 'badger', 'ember_fox', 'lava_toad'],
                basic: ['ember_firefly', 'cinder_hare', 'armadillo'],
                uncommon: ['timber_wolf', 'ember_lynx', 'ash_viper', 'thorn_porcupine', 'spark_gecko'],
                rare: ['smoke_panther', 'blaze_tiger'],
                superior: ['crystal_pangolin', 'opal_anteater', 'lava_crocodile', 'aurora_swan'],
            },
            packPct: 200,
            packOdds: {
                starter: { starter: 70, mutated: 8, beginner: 14, mutated_beginner: 3, advanced: 4, epic: 0.5, mutated_advanced: 0.3, mutated_epic: 0.2 },
                beginner: { beginner: 78, mutated: 8, mutated_beginner: 5, advanced: 6, epic: 2, mutated_advanced: 0.7, mutated_epic: 0.3 },
                advanced: { advanced: 70, mutated_beginner: 18, epic: 6, mutated_advanced: 4.5, mutated_epic: 1.5 },
            },
        },
        fish: {
            rarePct: 125,
            weight: 3,
            lake: ['eel', 'catfish', 'zander', 'starlight_koi', 'storm_eel'],
            river: ['burbot', 'walleye', 'wels_catfish', 'moonlit_salmon'],
        },
        fireflies: {
            slots: { plaza: 4 },
            odds: { junk: 80, uncommon: 15, rare: 2, epic: 0.2 },
        },
        // The owner's three more (2026-12-24), each a player's own (not shared, as the fireflies are), counted a night
        // (js/game/nightlife.js; what each gives is the server's dice: DICE in server/play.js):
        // - moonleaf: `perNight` glowing plants in the Forest, on spots of js/data/night-spots.js picked by the night
        //   (the same for everybody), walked into for one of `finds` (by weight): the Moonleaf card, Nightshade or Rare
        //   Petals (Nightshade: the owner's pick, 2026-12-31).
        moonleaf: {
            perNight: 3,
            finds: { moonleaf: 3, nightshade: 1, rare_petals: 1 },
        },
        // - moths: round the street lamps of the Plaza and the outpost's lanterns, `slots` of them out at once on each
        //   (a lamp caught at has no more that night), `perNight` caught at most (the maps together); each one gives
        //   that much Stardust by `dust` (amount: weight).
        moths: {
            slots: { plaza: 3, outpost: 2 },
            perNight: 5,
            dust: { 1: 6, 2: 3, 3: 1 },
        },
        // - stars: the clock is cut into turns of `everyMs`; in `chance`% of them a shooting star crosses the sky over one
        //   of `scenes`, seen for `showMs` (the server takes a tap `graceMs` longer: the way there). Tapped, it gives XP
        //   of one of `xp`'s kinds (by `weight`): a share of what its next level takes (`share`, % from and to), at least
        //   `least`. `perNight` a night. A kind named here and not in js/game/nightlife.js XP_KINDS is never given (Mining
        //   XP, on the mountain branch: a line there and one here).
        stars: {
            everyMs: 3 * 60 * 1000,
            chance: 60,
            showMs: 4000,
            graceMs: 3000,
            scenes: ['lake', 'river'],
            perNight: 5,
            xp: {
                player: { weight: 2, share: [1, 2], least: 50 },
                fishing: { weight: 2, share: [5, 10], least: 10 },
                luck: { weight: 1, share: [5, 10], least: 5 },
                mining: { weight: 2, share: [5, 10], least: 20 },
            },
        },
    },
};
