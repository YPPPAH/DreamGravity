// Written out of js/data/tuning.js (it puts it back together as T): change the numbers here.

// The Plaza's pet shop (js/ui/petshop.js) and the pets that follow their players (js/game/pets.js). A pet is bought a baby;
// its bonus is not its own but its collar tag's (any tag on any pet), and only the pet following the player counts, only
// while it is fed. Fed `growDays` days (each a different day, UTC), it is grown, and its tag gives `bonus.grown`.
export const pets = {
    price: 10000,                       // a pet (the special ones are not sold: js/game/pets.js EARNED_PETS)
    tagPrice: 5000,                     // a tag of a kind: the player's for good, put on any pet
    foodPrice: 200,                     // a meal of pet food
    // the % more a tag gives (as the treasures' bonuses, js/data/tuning/fishing.js treasureBonus, which give 10)
    bonus: { baby: 3, grown: 6 },
    // the tags there are, and the bonus each is (the treasures' words: js/game/event.js treasurePct adds the pet's)
    tags: { coin: 'coinPct', xp: 'xpPct', rare: 'rarePct', auto: 'autoPct', sell: 'sellPct', forage: 'foragePct', dmg: 'dmgPct', hp: 'hpPct' },
    fedMs: 24 * 60 * 60 * 1000,         // a meal keeps a pet fed this long
    growDays: 7,
    // once a day (UTC) the pet following the player may be patted: it brings one of these (weights)
    gift: { coins: [100, 500], odds: { coins: 70, material: 28, pack: 2 }, material: ['junk', 'uncommon'], pack: 'beginner' },
    // pet food made at the shop's table: fish of a rarity (any water), [rarity, how many], other cards, and the meals it makes
    // (a batch; up to `mixMost` batches at once)
    food: {
        kibble: { fish: ['common', 2], needs: { seeds: 1 }, makes: 4 },
        berry_mash: { fish: ['basic', 1], needs: { wild_berries: 1 }, makes: 6 },
        apple_crunch: { fish: ['uncommon', 1], needs: { wild_apple: 1 }, makes: 10 },
        honey_treat: { fish: ['rare', 1], needs: { honeycomb: 1 }, makes: 20 },
    },
    mixMost: 99,
    foodMost: 999,                      // meals kept at most
};
