// Written out of js/data/tuning.js (it puts it back together as T): change the numbers here.

// The Library's creature Index pays, as the fish log does (js/game/book.js; owner's pick 2026-12-24, idea 14;
// the numbers are mine). Each row is a rarity of a tab: every creature of it found (as a golden card on the Golden
// tab, as a rainbow one on the Rainbow tab) gives the row's packs, once. Event creatures have no row reward.
// Golden rows give one step less than the Normal row of the same rarity; Rainbow rows, the hardest, the Golden rows'
// packs mutated (the owner's pick, 2026-12-31).
export const book = {
    rows: {
        '': {
            common: { packs: { beginner: 1 } },
            basic: { packs: { advanced: 1 } },
            uncommon: { packs: { advanced: 2 } },
            rare: { packs: { epic: 1 } },
            superior: { packs: { epic: 2 } },
            epic: { packs: { mutated_epic: 1 } },
        },
        gold: {
            common: { packs: { starter: 1 } },
            basic: { packs: { beginner: 1 } },
            uncommon: { packs: { advanced: 1 } },
            rare: { packs: { advanced: 2 } },
            superior: { packs: { epic: 1 } },
            epic: { packs: { epic: 2 } },
        },
        rainbow: {
            common: { packs: { mutated: 1 } },
            basic: { packs: { mutated_beginner: 1 } },
            uncommon: { packs: { mutated_advanced: 1 } },
            rare: { packs: { mutated_advanced: 2 } },
            superior: { packs: { mutated_epic: 1 } },
            epic: { packs: { mutated_epic: 2 } },
        },
    },
    // A family's page (js/data/families.js; its event creatures left out) all found: this much Stardust, once,
    // and the family's crest on the profile (js/game/sheet.js). About twice what one of each turns into, and `perEpic`
    // more for each Epic creature on the page (the owner's pick, 2026-12-31: the hardest pages pay more).
    families: { hunters: 320, wings: 630, sea: 580, shells: 120, bugs: 80, scales: 470, beasts: 400 },
    perEpic: 300,
};
