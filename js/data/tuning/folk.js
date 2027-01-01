// Written out of js/data/tuning.js (it puts it back together as T): change the numbers here.
// One file a feature, so that features built side by side do not change the same lines.

// The townsfolk (the owner's ask, 2026-12-30: "to make the game a bit alive we could draw some cosmetic and some not
// cosmetic npc arround the game that with time move and some ask for items in change for goods or give some kind of
// small quests"; their picks: requests and quests, moving by the hour, 3 requests and 2 quests a day). The rules:
// js/game/folk.js; the moves: js/game/ops.js folkGive, folkClaim; on the maps: js/ui/folk.js.
//
// Everybody sees the same people at the same places: where each is comes from the clock (`hours`, Paris time, as the
// night's: T.night.zone), and on a map they stroll from one of its open spots to any other (js/data/gift-spots.js), a
// new one every `strollMs`, so they cross it (the owner, 2026-12-30). What each asks of a player is that
// player's own, drawn for the day (the day as every board's: UTC): `asks` of the people with `asks`, `quests` of those
// with `quests`; the others only live there. A job may still be done `graceMs` after its giver went on elsewhere.
//   people    id: { name, job (what they are), look, hat (js/data/looks.js), hours: [[from hour, map or null (home)], ...]
//             (from the first of the day on; before it, the day before's last), asks: [card ids] or quests: [bingo
//             task ids] (js/data/tuning/bingo.js: their names, pictures and what they count), lines: what they say when
//             they have nothing for the player }
//             (never a material only the Forge's recipes take: tests/forge.test.js keeps those for them)
//   ask       a request (the owner, 2026-12-31: "townfolks ask smartly for the items most in hand and swap them for other
//             resources"; their picks: the things held most are favoured, "not guaranteed but favorable"; "could be 1 but
//             the reward has to be proportional"; paid in the things missed, "+ some packs of the things you miss or
//             random packs"). Of the person's things the player can come by, each as likely as 1 + the square root of
//             how many they hold; how many: any number from 1 to the larger of the rarity's `count` top and `share` %
//             of what they hold of it, at most `most`. Its pay, drawn with it as the day's board begins and kept: the
//             person's other things the player holds least of, of those worth no more than what is given (one or two
//             kinds: `kinds`; none: the cheapest one), as many as come nearest to
//             what is given is worth (fish: their price; materials: T.market.material), at least one; packs worth about
//             `packPct` % of it (as many as it pays for, the rest a chance of one more): the pack of the kind of the
//             thing held least (`packs`, by kind: `fish`, `ore` one the Mining Pack holds, `material` any other; each
//             [from player level, pack]: the costliest open one the share pays for once, else the first), or 1
//             time in `randomOneIn` any pack the Pack Peddler sells (the cheaper ones likelier: as its mystery pack);
//             `xpPct` % of the player's level in player XP and a gift (js/game/bonus.js), both in proportion to its
//             size (the owner, 2026-12-31: 3 stones paid as much XP and a gift as a big request): a request worth
//             `fullPerLevel` x the player level or more pays them whole, a smaller one that share of the XP (at least 1)
//             and the gift as likely as that share. No coins (till 0.48.56: the things' worth in coins, and `count` was
//             the whole range)
//   quest     each task's goal (a day's, smaller than the bingo's week); pay: `coins` + `coinsPerLevel` x the player's
//             level, `xpPct` % of their level by the task (the owner, 2027-01-01, of Upgrade cards x1 paying 700 coins,
//             21,868 XP and 4 Gold Nuggets at level 40: "maybe too much no?"; then "yea" to 1% for a task of one go
//             and 2% for one of a few minutes: till 0.48.66 every task 5%, more than a whole Mining level's 4%), and a
//             gift
//   (my numbers, 2026-12-30 and 2026-12-31: the owner picked the kinds of pay, not how much)
export const folk = {
    asks: 3,
    quests: 2,
    strollMs: 40 * 1000,
    graceMs: 5 * 60 * 1000,
    ask: {
        count: { junk: [5, 8], uncommon: [1, 2], common: [3, 4], basic: [2, 2] },
        share: 15,
        most: 50,
        kinds: 2,
        packPct: 50,
        randomOneIn: 3,
        packs: { fish: [[1, 'fishing'], [30, 'fishing_advanced']], ore: [[1, 'mining'], [30, 'mining_advanced']], material: [[1, 'materials'], [1, 'materials_advanced']] },
        xpPct: 3,
        fullPerLevel: 25,
    },
    quest: {
        goals: { fish: 6, forest: 3, shake: 5, cave: 5, trips: 1, geode: 1, bottle: 1, dam: 1, packs: 2, upgrade: 1, craft: 1, dust: 3, museum: 1, merchant: 1, dry: 1 },
        coins: 100,
        coinsPerLevel: 15,
        xpPct: { fish: 2, forest: 2, shake: 2, cave: 2, trips: 1, geode: 1, bottle: 1, dam: 1, packs: 1, upgrade: 1, craft: 1, dust: 1, museum: 1, merchant: 1, dry: 1 },
    },
    people: {
        rosa: {
            name: 'Rosa', job: 'Baker', hat: 'toque',
            look: { hair: 'bob', hairc: 'auburn', skin: 'fair', top: 'white', pants: 'grey', boots: 'leather' },
            hours: [[6, 'plaza'], [11, 'outpost'], [15, 'plaza'], [20, null]],
            asks: ['seeds', 'herbs', 'wild_berries', 'wild_apple', 'wild_onion', 'acorn'],
            lines: ['Fresh bread at dawn, every day.', 'The oven never sleeps!'],
        },
        bram: {
            name: 'Bram', job: 'Gardener', hat: 'straw',
            look: { hair: 'curly', hairc: 'brown', skin: 'tan', top: 'green', pants: 'grey', boots: 'leather' },
            hours: [[7, 'outpost'], [11, 'plaza'], [15, 'forest'], [20, null]],
            asks: ['wood_log', 'sticks', 'sapling', 'plant_fiber', 'grass_tuft', 'dye_flowers', 'pine_cone'],
            lines: ['The roses are coming along nicely.', 'Mind the flower beds!'],
        },
        marina: {
            name: 'Marina', job: 'Sailor', hat: 'bandana',
            look: { hair: 'braids', hairc: 'black', skin: 'brown', top: 'blue', pants: 'white', boots: 'leather' },
            hours: [[7, 'lake'], [11, 'river'], [15, 'lake'], [18, 'plaza'], [20, null]],
            asks: ['minnow', 'perch', 'bluegill', 'roach', 'smelt', 'trout', 'carp', 'bream', 'seaweed', 'reed', 'snail_shell', 'dace', 'gudgeon', 'chub'],
            lines: ['The wind is good today.', 'I\'ve sailed every water there is.'],
            // (her gift, when it is a pack: a fishing one, not the pack of the day: [from player level, pack]; mine, 2026-12-30)
            packs: [[1, 'fishing'], [30, 'fishing_advanced']],
        },
        dusty: {
            name: 'Dusty', job: 'Miner', hat: 'cap',
            look: { hair: 'spiky', hairc: 'black', skin: 'light', top: 'grey', pants: 'black', boots: 'leather' },
            hours: [[7, 'mountains'], [11, 'plaza'], [14, 'mountains'], [19, null]],
            asks: ['cobblestone', 'gravel', 'clay', 'flint', 'coal', 'copper_ore', 'tin_ore', 'iron_ore'],
            lines: ['Deeper is darker, and richer.', 'Watch your head in the mine.'],
            packs: [[1, 'mining'], [30, 'mining_advanced']],          // (as Marina's: a mining pack)
        },
        hazel: {
            name: 'Hazel', job: 'Herbalist', hat: 'witch',
            look: { hair: 'long', hairc: 'ash', skin: 'light', top: 'purple', pants: 'black', boots: 'leather' },
            hours: [[8, 'forest'], [12, 'lake'], [15, 'forest'], [18, 'river'], [20, null]],
            asks: ['herbs', 'thistle', 'mushroom', 'vine', 'cotton', 'lichen', 'reed', 'watercress'],
            lines: ['Every leaf heals something.', 'The forest is generous today.'],
        },
        tom: {
            name: 'Tom', job: 'Postman', hat: 'cap',
            look: { hair: 'short', hairc: 'ginger', skin: 'fair', top: 'red', pants: 'blue', boots: 'leather' },
            hours: [[7, 'plaza'], [9, 'outpost'], [11, 'forest'], [13, 'lake'], [15, 'mountains'], [17, 'plaza'], [20, null]],
            quests: ['fish', 'forest', 'shake', 'cave', 'trips', 'geode', 'bottle', 'dam'],
            lines: ['Letters, letters, letters!', 'My feet know every road.'],
        },
        quill: {
            name: 'Quill', job: 'Professor', hat: 'tophat',
            look: { hair: 'buzz', hairc: 'white', skin: 'tan', top: 'waistcoat', pants: 'black', boots: 'leather', face: 'roundglasses' },
            hours: [[9, 'plaza'], [12, 'lake'], [15, 'river'], [17, 'plaza'], [20, null]],
            quests: ['packs', 'upgrade', 'craft', 'dust', 'museum', 'merchant', 'dry'],
            lines: ['Knowledge is the best treasure.', 'Have you read the Library\'s books?'],
        },
        pip: {
            name: 'Pip', job: 'Kid', hat: 'propeller',
            look: { hair: 'pigtails', hairc: 'blond', skin: 'light', top: 'red', pants: 'blue', boots: 'leather' },
            hours: [[8, 'outpost'], [11, 'plaza'], [14, 'lake'], [17, 'plaza'], [20, null]],
            lines: ['Have you seen the Giant? It\'s huge!', 'Race you to the fountain!', 'I found a shiny pebble today.'],
        },
        iris: {
            name: 'Iris', job: 'Painter', hat: 'sunhat',
            look: { hair: 'long', hairc: 'black', skin: 'dark', top: 'gold', pants: 'cream', boots: 'leather' },
            hours: [[10, 'plaza'], [13, 'river'], [16, 'lake'], [18, 'plaza'], [20, null]],
            lines: ['The light is lovely today.', 'I\'m painting the town hall.', 'Have you been to the Museum?'],
        },
        otto: {
            name: 'Otto', job: 'Night guard', hat: 'tricorn',
            look: { hair: 'short', hairc: 'sandy', skin: 'tan', top: 'black', pants: 'black', boots: 'leather' },
            hours: [[0, 'forest'], [3, 'plaza'], [6, null], [20, 'plaza']],
            lines: ['All quiet tonight.', 'Mind the fireflies, they tickle.', 'Off to bed, the sun is coming.'],
        },
    },
};
