// Written out of js/data/tuning.js (it puts it back together as T): change the numbers here.
// One file a feature, so that features built side by side do not change the same lines.

// What the Forge makes (the move: js/game/ops.js craft; the window: js/ui/screens/forge.js). `needs` is how many cards of
// each design are used up, `makes` the card that comes of it (its stats roll like any card's), `coins` what it costs on
// top (none: nothing). The cards used up are the oldest the player has. A recipe is listed only once every card it takes
// has been found (the smelter's rule: js/game/ops.js recipeListed), and one of an `event` (a season's id, T.event) only
// while that event is on: out of it, it can neither be seen nor made.
//
// Prices, in Market worth (T.market.material: junk 20, uncommon 100, rare 200, epic 1000): a Rare equipment takes about
// 580, as the totem does (below); a Rare blessing, which the furnace does not take, about 1,000: the equipment's 580 times
// what a Rare blessing is worth against a Rare equipment at the Market (65 to 38 coins: js/game/cards.js coinsOf). Coins
// make up what the materials do not.
// The materials are the ones nothing else takes (2026-12-24: not the town's rows, the campfire's, the drying shed's, the
// pet table's, the jeweler's, nor any the Mountains' mine or smelter take, branch mountain), with dried wood from the shed
// and the elements' own materials (the Materials Pack's) to tell the element. Three blessings take the night plant's
// Moonleaf and Rare Petals instead of an Epic material (the owner's pick, 2026-12-31: common night finds).
export const recipes = {
    // (500 coins: a rare equipment that the furnace turns into 1-4 materials worth about 193 each at the Market,
    // from four junk materials worth 80: about break-even at 2 hits of the heat game, a gain at 3)
    totem: { makes: 'elemental_totem', needs: { charcoal: 1, driftwood: 1, pebble: 1, feather: 1 }, coins: 500 },

    // fire: a fang of thorns and nightshade; a bow of hardwood strung over kindling leaves
    dragon_fang: { makes: 'dragon_fang', needs: { thorns: 2, nightshade: 1, charcoal: 4 }, coins: 100 },
    sunstone_bow: { makes: 'sunstone_bow', needs: { hardwood: 1, leaves: 5, charcoal: 4 }, coins: 200 },
    dragon_blessing: { makes: 'dragon_blessing', needs: { rune_stone: 1, charcoal: 2 } },
    // water: nightshade on a bog-oak blade; a bog-oak trident (water mint grows by the River)
    abyss_blade: { makes: 'abyss_blade', needs: { nightshade: 1, bog_oak: 1, driftwood: 4 }, coins: 100 },
    tidal_trident: { makes: 'tidal_trident', needs: { bog_oak: 1, mint: 2, driftwood: 4 }, coins: 100 },
    siren_blessing: { makes: 'siren_blessing', needs: { mermaid_scale: 1, driftwood: 2 } },
    // earth: a crown of leaves and thorns on hardwood (all materials, no coins)
    oak_crown: { makes: 'oak_crown', needs: { leaves: 10, thorns: 1, hardwood: 1, pebble: 4 } },
    verdant_blessing: { makes: 'verdant_blessing', needs: { moonleaf: 5, pebble: 2 } },
    titan_blessing: { makes: 'titan_blessing', needs: { moonleaf: 5, pebble: 2 } },
    // air: a hardwood bow, a mantle of leaves, both with mint
    storm_bow: { makes: 'storm_bow', needs: { hardwood: 1, mint: 2, feather: 4 }, coins: 100 },
    wing_mantle: { makes: 'wing_mantle', needs: { leaves: 10, mint: 1, feather: 4 }, coins: 200 },
    aurora_blessing: { makes: 'aurora_blessing', needs: { rare_petals: 5, feather: 2 } },

    // the winter event's: Candy Canes come from its shop
    stag: { makes: 'frost_stag', needs: { candy_cane: 16 }, event: 'winter' },
    golem: { makes: 'ginger_golem', needs: { candy_cane: 8 }, event: 'winter' },
    boar: { makes: 'yule_boar', needs: { candy_cane: 12 }, event: 'winter' },
    robin: { makes: 'holly_robin', needs: { candy_cane: 10 }, event: 'winter' },
    peppermint: { makes: 'peppermint_blade', needs: { candy_cane: 6 }, event: 'winter' },
    yule: { makes: 'yule_blessing', needs: { candy_cane: 6 }, event: 'winter' },
};
