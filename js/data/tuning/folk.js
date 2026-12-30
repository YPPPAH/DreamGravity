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
//   ask       how many of a thing a request wants, by the thing's rarity (a range); its pay: `coinsPct` % of the things'
//             worth in coins (fish: their price; materials: T.market.material), `xpPct` % of the player's level in player
//             XP, and the player's pack of the day (js/game/stages.js dailyPack: the player's level's)
//   quest     each task's goal (a day's, smaller than the bingo's week); pay: `coins` + `coinsPerLevel` x the player's
//             level, `xpPct` % of their level, and the pack of the day
//   (my numbers, 2026-12-30: the owner picked the kinds of pay, not how much)
export const folk = {
    asks: 3,
    quests: 2,
    strollMs: 40 * 1000,
    graceMs: 5 * 60 * 1000,
    ask: {
        count: { junk: [5, 8], uncommon: [1, 2], common: [3, 4], basic: [2, 2] },
        coinsPct: 100,
        xpPct: 3,
    },
    quest: {
        goals: { fish: 6, forest: 3, shake: 5, cave: 5, trips: 1, geode: 1, bottle: 1, dam: 1, packs: 2, upgrade: 1, craft: 1, dust: 3, museum: 1, merchant: 1, dry: 1 },
        coins: 100,
        coinsPerLevel: 15,
        xpPct: 5,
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
