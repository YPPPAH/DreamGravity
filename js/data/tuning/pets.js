// Written out of js/data/tuning.js (it puts it back together as T): change the numbers here.

// The Plaza's pet shop (js/ui/petshop.js) and the pets that follow their players (js/game/pets.js). A pet is bought a baby;
// its bonus is not its own but its collar tag's (any tag on any pet), and only the pet following the player counts, only
// while it is fed. Fed `growDays` days (each a different day, UTC), it is grown, and its tag gives `bonus.grown`.
export const pets = {
    price: 10000,                       // a pet (the special ones are not sold: js/game/pets.js EARNED_PETS)
    tagPrice: 5000,                     // a tag of a kind: the player's for good, put on any pet
    foodPrice: 200,                     // a meal of pet food
    // the % more a tag gives (as the treasures' bonuses, js/data/tuning/fishing.js treasureBonus, which gave 10 till 2026-12-26, 20 since)
    bonus: { baby: 3, grown: 6 },
    // the tags there are, and the bonus each is (the treasures' words: js/game/event.js treasurePct adds the pet's)
    tags: { coin: 'coinPct', xp: 'xpPct', rare: 'rarePct', auto: 'autoPct', sell: 'sellPct', forage: 'foragePct', dmg: 'dmgPct', hp: 'hpPct' },
    fedMs: 24 * 60 * 60 * 1000,         // a meal keeps a pet fed this long
    growDays: 7,
    // the meals there are, the best first: a hungry pet eats the best the player has ('plain': the shop's sacks; the rest made
    // at the table, `food` below)
    meals: ['honey_treat', 'apple_crunch', 'berry_mash', 'kibble', 'plain'],
    // once a day (UTC) the pet following the player may be patted: it brings a wild material of `material`'s rarities or a pack
    // (`odds`: weights), by the last meal it ate: the better the food, the rarer (no coins: the user's word). A pack is one of
    // `packs` (weights: each pack as likely as its mutated version; no Materials packs, the user's word).
    gift: {
        plain: { odds: { material: 95, pack: 5 }, material: ['junk', 'uncommon'], packs: { beginner: 1, mutated_beginner: 1 } },
        kibble: { odds: { material: 90, pack: 10 }, material: ['uncommon'], packs: { beginner: 1, mutated_beginner: 1 } },
        berry_mash: { odds: { material: 85, pack: 15 }, material: ['uncommon', 'rare'], packs: { advanced: 1, mutated_advanced: 1 } },
        apple_crunch: { odds: { material: 80, pack: 20 }, material: ['rare'], packs: { advanced: 1, mutated_advanced: 1 } },
        honey_treat: { odds: { material: 75, pack: 25 }, material: ['rare', 'epic'], packs: { advanced: 2, mutated_advanced: 2, epic: 1, mutated_epic: 1 } },
    },
    // pet food made at the shop's table: fish of a rarity (any water), [rarity, how many] (ten times what it was: the user's
    // word, the gifts being rarer), other cards, and the meals it makes (5 each: the user's word)
    // (a batch; up to `mixMost` batches at once)
    food: {
        kibble: { fish: ['common', 20], needs: { seeds: 1 }, makes: 5 },
        berry_mash: { fish: ['basic', 10], needs: { wild_berries: 1 }, makes: 5 },
        apple_crunch: { fish: ['uncommon', 10], needs: { wild_apple: 1 }, makes: 5 },
        honey_treat: { fish: ['rare', 10], needs: { honeycomb: 1 }, makes: 5 },
    },
    mixMost: 99,
    foodMost: 999,                      // meals kept at most, of all kinds together
};
