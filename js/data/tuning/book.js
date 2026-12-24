// Written out of js/data/tuning.js (it puts it back together as T): change the numbers here.

// The Library's creature Index pays, as the fish log does (js/game/book.js; owner's pick 2026-12-24, idea 14;
// the numbers are mine). Each row is a rarity of a tab: every creature of it found (as a golden card on the Golden
// tab, as a rainbow one on the Rainbow tab) gives the row's packs, once. Event creatures have no row reward.
// Golden and Rainbow rows give one step less than the Normal row of the same rarity.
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
            common: { packs: { starter: 1 } },
            basic: { packs: { beginner: 1 } },
            uncommon: { packs: { advanced: 1 } },
            rare: { packs: { advanced: 2 } },
            superior: { packs: { epic: 1 } },
            epic: { packs: { epic: 2 } },
        },
    },
    // A family's page (js/data/families.js; its event creatures left out) all found: this much Stardust, once,
    // and the family's crest on the profile (js/game/sheet.js). About twice what one of each turns into.
    families: { hunters: 320, wings: 630, sea: 580, shells: 120, bugs: 80, scales: 470, beasts: 400 },
};
