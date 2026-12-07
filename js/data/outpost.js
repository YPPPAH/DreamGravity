// The outpost: the small world the player walks around in. Everything is in art pixels, with (0, 0)
// at the top left of the world picture.
//
// Written by tools/art/build.py (tools/art/world.py), which also draws the pictures: change the layout
// there, not here.
//
//   size     the world picture, [width, height]
//   core     [x0, y0, x1, y1]: the part with every place in it; screens are scaled to show all of it
//   spawn    where the character first stands (its feet)
//   cell     the size of one square of `walk`
//   walk     the squares the character's feet may be on: one string per row, '1' = open
//   hero     the character sheets (assets/world/hero-<look>.png): the size of a frame, where the feet are
//            in it, the rows (the way it faces; 'side' looks right) and the columns for standing and walking
//   places   what can be visited, by id. `sprite` is assets/world/<sprite>.png, drawn with its top left
//            at `at`; `base` is the y of its foot line (what is lower on the screen is drawn in front);
//            `spot` is where the character stands to use it and `face` the way it then looks ('up',
//            'down', 'left' or 'right'); `label` is where the name plate sits (centre x, bottom y);
//            `inside`, if there, is the middle of a dark opening in the picture that words fit in;
//            `open`, if there, is the sprite shown while its menu is open
//   props    scenery drawn in the same depth order
//   A place or a prop whose picture moves is a strip of `frames` pictures side by side, each shown for
//   `ms`; its `size` is the size of one frame.
//   farm     the training ring: `duel` is where the two creatures seen sparring stand (their feet; one of
//            the squad, then one of the stage) and `dummy` where the dummy stands while the Farm is off
//   minis    the small creature pictures (assets/mini/<id>.png), cut out of the card pictures,
//            [width, height] each
//   seasons  the outpost in a season of its own (winter, by the date: js/game/season.js): its ground,
//            top layer and tile (what fills the screen round it), and its places and props, which name
//            pictures of their own (the same places, at the same spots)
//
// `farm.dummySize` is the size of the dummy's picture
// (assets/world/dummy.png); the dummy and the creatures stand with the middle of their bottom edge on
// their position. Every creature looks right or straight out of the picture, so one mirrored looks left.
export const OUTPOST = {
    "size": [240, 260],
    "core": [58, 30, 182, 230],
    "spawn": [126, 158],
    "cell": 4,
    "walk": [
        "000000000000000000000000000000000000000000000000000000000000",
        "000000000000000000000000000000000000000000000000000000000000",
        "000000000000000000000000000000000000000000000000000000000000",
        "000000000000000000000000000000000000000000000000000000000000",
        "000000000000000000000000000000000000000000000000000000000000",
        "000000000000000000000000000000000000000000000000000000000000",
        "000000000000000000000000000000000000000000000000000000000000",
        "000000000000000000000000000000000000000000000000000000000000",
        "000000000000000000000000000000000000000000000000000000000000",
        "000000000000000000000000000000000000000000000000000000000000",
        "000000000000000000000000000000000000000000000000000000000000",
        "000000000000000000000000000000000000000000000000000000000000",
        "000000000000000000000000000000000000000000000000000000000000",
        "000000000000000000000000000000000000000000000000000000000000",
        "000000000000000000000000000000000000000000000000000000000000",
        "000000000000000000000000000000000000000000000000000000000000",
        "000000000000000000000000000000000000000000000000000000000000",
        "000000000000000000000000000000000000000000000000000000000000",
        "000000000000000000000000000000000000000000000000000000000000",
        "000000000000000000000000000000000000000000000000000000000000",
        "000000000000000000000000000000000000000000000000000000000000",
        "000000000000000011111111111111110000000000000000000000000000",
        "000000000000000011111111111111100000000000000000000000000000",
        "000000000000000011111111111111111111111111110000000000000000",
        "000000000000000011111111111111111111111111110000000000000000",
        "000000000000000011111111100011111111111111110000000000000000",
        "000000000000000011111111100011111111111111110000000000000000",
        "000000000000000011111111111111111111111111110000000000000000",
        "000000000000000011111111111111111111111111110000000000000000",
        "000000000000000011111111111111111111111111110000000000000000",
        "000000000000000011111111111111111111111111110000000000000000",
        "000000000000000011111111000001111111111111110000000000000000",
        "000000000000000000001111000000001111111111110000000000000000",
        "000000000000000000001111111100001111000000000000000000000000",
        "000000000000000011111111111111111111000000000000000000000000",
        "000000000000000011111111111111111111000000000000000000000000",
        "000000000000000011111111111111111111111111110000000000000000",
        "000000000000000011111111111111111111111111110000000000000000",
        "000000000000000011111111111111111111111111110000000000000000",
        "000000000000000011111111111111111111111111110000000000000000",
        "000000000000000011111100000111111111111111110000000000000000",
        "000000000000000011000000000000111111111111110000000000000000",
        "000000000000000000000000000000001111111111110000000000000000",
        "000000000000000000000000000000000111111111110000000000000000",
        "000000000000000000000000000000000011111111110000000000000000",
        "000000000000000000000000000000000011111111110000000000000000",
        "000000000000000000000000000000000001111111110000000000000000",
        "000000000000000000000000000000000001111111110000000000000000",
        "000000000000000000000000000000000001111111110000000000000000",
        "000000000000000000000000000000000011111111110000000000000000",
        "000000000000000000000000000000000011100000000000000000000000",
        "000000000000000000000000000000000111100000000000000000000000",
        "000000000000000010000000000000011111100000000000000000000000",
        "000000000000000011100000000001111111111111000000000000000000",
        "000000000000000011111111111111111111111111000000000000000000",
        "000000000000000011111111111111111111111111110000000000000000",
        "000000000000000011111111111111111111111111110000000000000000",
        "000000000000000011111111111111111111111111110000000000000000",
        "000000000000000000000000000000000000000000000000000000000000",
        "000000000000000000000000000000000000000000000000000000000000",
        "000000000000000000000000000000000000000000000000000000000000",
        "000000000000000000000000000000000000000000000000000000000000",
        "000000000000000000000000000000000000000000000000000000000000",
        "000000000000000000000000000000000000000000000000000000000000",
        "000000000000000000000000000000000000000000000000000000000000"
    ],
    "hero": {
        "frame": [16, 22],
        "feet": [8, 21],
        "rows": ["down", "up", "side"],
        "idle": [0, 1],
        "walk": [2, 3, 4, 5],
        "looks": ["teal", "red", "blue", "green", "purple", "gold"]
    },
    "places": {
        "cave": {"name": "Cave", "sprite": "cave", "at": [61, 43], "size": [39, 35], "base": 77, "spot": [80, 87], "face": "up", "label": [80, 42], "inside": [80.5, 61.5]},
        "trips": {"name": "Trips", "sprite": "signpost", "at": [97, 80], "size": [16, 25], "base": 104, "spot": [105, 112], "face": "up", "label": [105, 79]},
        "shop": {"name": "Shop", "sprite": "cottage", "at": [133, 30], "size": [48, 58], "base": 87, "spot": [147, 96], "face": "up", "label": [147, 29]},
        "forge": {"name": "Forge", "sprite": "forge", "at": [146, 110], "size": [36, 32], "base": 141, "spot": [160, 150], "face": "up", "label": [164, 109]},
        "mail": {"name": "Mailbox", "sprite": "mailbox", "at": [61, 106], "size": [22, 28], "base": 133, "spot": [72, 142], "face": "up", "label": [72, 108], "open": "mailbox-open", "frames": 4, "ms": 240},
        "farm": {"name": "Farm", "sprite": "ring", "at": [59, 156], "size": [77, 58], "base": 213, "spot": [97, 222], "face": "up", "label": [97, 155]},
        "chest": {"name": "Chest", "sprite": "chest", "at": [150, 184], "size": [28, 26], "base": 209, "spot": [164, 219], "face": "up", "label": [164, 189], "open": "chest-open"},
        "map": {"name": "Campfire", "sprite": "campfire", "at": [112, 119], "size": [16, 18], "base": 136, "spot": [135, 134], "face": "left", "label": [120, 119], "frames": 4, "ms": 140}
    },
    "props": [
        {"sprite": "torch", "at": [61, 53], "size": [7, 13], "base": 78, "frames": 3, "ms": 160},
        {"sprite": "torch", "at": [92, 53], "size": [7, 13], "base": 78, "frames": 3, "ms": 160},
        {"sprite": "smoke", "at": [165, 15], "size": [10, 16], "base": 88, "frames": 4, "ms": 260},
        {"sprite": "forgeglow", "at": [166, 132], "size": [11, 7], "base": 142, "frames": 3, "ms": 180},
        {"sprite": "barrel", "at": [171, 77], "size": [10, 13], "base": 89},
        {"sprite": "lantern", "at": [127, 71], "size": [9, 22], "base": 92},
        {"sprite": "log", "at": [97, 126], "size": [16, 7], "base": 132},
        {"sprite": "banner", "at": [174, 172], "size": [12, 31], "base": 202},
        {"sprite": "crate", "at": [176, 197], "size": [12, 11], "base": 207},
        {"sprite": "sack", "at": [170, 208], "size": [9, 10], "base": 217}
    ],
    "farm": {
        "duel": [[84, 192], [110, 192]],
        "dummy": [97, 193],
        "dummySize": [14, 22]
    },
    "minis": {
        "ember_fox": [22, 19],
        "fire_salamander": [24, 16],
        "cinder_moth": [24, 18],
        "fire_ant": [26, 14],
        "lava_toad": [26, 17],
        "sun_lion": [18, 18],
        "coal_scorpion": [26, 18],
        "lava_snail": [22, 16],
        "ash_viper": [24, 18],
        "cinder_bull": [24, 19],
        "flame_falcon": [24, 16],
        "river_otter": [20, 18],
        "reef_crab": [26, 16],
        "snapping_turtle": [26, 14],
        "pond_frog": [18, 14],
        "pike": [26, 12],
        "tide_orca": [18, 18],
        "moon_jelly": [18, 18],
        "seahorse": [16, 18],
        "ink_octopus": [22, 18],
        "manta_ray": [24, 18],
        "abyss_shark": [24, 17],
        "wild_boar": [26, 16],
        "stag_beetle": [20, 19],
        "burrow_mole": [20, 13],
        "badger": [26, 14],
        "hedgehog": [24, 13],
        "moss_bear": [24, 17],
        "armadillo": [26, 13],
        "rock_goat": [20, 17],
        "timber_wolf": [24, 18],
        "bramble_stag": [24, 19],
        "mammoth": [24, 19],
        "gale_hawk": [26, 20],
        "storm_owl": [18, 18],
        "dragonfly": [26, 17],
        "dusk_bat": [26, 15],
        "cloud_swift": [26, 15],
        "thunder_eagle": [26, 17],
        "sky_squirrel": [24, 19],
        "swallowtail": [24, 15],
        "mist_crane": [24, 19],
        "storm_raven": [22, 17],
        "tempest_condor": [26, 16],
        "spark_gecko": [24, 18],
        "flare_hornet": [26, 14],
        "blaze_tiger": [24, 18],
        "scarlet_ibis": [26, 18],
        "smoke_panther": [24, 13],
        "inferno_ram": [22, 17],
        "solar_scarab": [24, 13],
        "lava_crocodile": [26, 10],
        "magma_komodo": [26, 13],
        "coral_axolotl": [24, 15],
        "frost_penguin": [18, 18],
        "storm_marlin": [26, 19],
        "kelp_seadragon": [26, 17],
        "pearl_walrus": [26, 16],
        "lantern_angler": [24, 19],
        "aurora_beluga": [26, 14],
        "prism_shrimp": [26, 15],
        "glacier_narwhal": [26, 13],
        "thorn_porcupine": [26, 16],
        "mud_hippo": [26, 19],
        "granite_rhino": [26, 15],
        "jade_mantis": [26, 15],
        "oak_gorilla": [22, 18],
        "geode_tortoise": [26, 17],
        "bloom_chameleon": [26, 18],
        "crystal_pangolin": [26, 17],
        "zip_hummingbird": [20, 20],
        "drift_pelican": [26, 16],
        "zephyr_peacock": [24, 17],
        "storm_petrel": [22, 17],
        "gale_frigatebird": [26, 18],
        "paradise_bird": [22, 20],
        "gale_quetzal": [24, 17],
        "aurora_swan": [22, 15],
        "breeze_sparrow": [22, 16],
        "squall_gull": [24, 19],
        "cinder_hare": [18, 19],
        "ember_firefly": [24, 14],
        "reed_duck": [26, 15],
        "tide_starfish": [20, 18],
        "dust_meerkat": [20, 19],
        "leaf_ladybug": [22, 15],
        "frost_stag": [22, 20],
        "ginger_golem": [22, 20]
    },
    "seasons": {
        "winter": {"ground": "ground-winter", "front": "front-winter", "tile": "canopy-winter", "places": {"cave": {"name": "Cave", "sprite": "cave-winter", "at": [61, 43], "size": [39, 35], "base": 77, "spot": [80, 87], "face": "up", "label": [80, 42], "inside": [80.5, 61.5]}, "trips": {"name": "Trips", "sprite": "signpost-winter", "at": [97, 80], "size": [16, 25], "base": 104, "spot": [105, 112], "face": "up", "label": [105, 79]}, "shop": {"name": "Shop", "sprite": "cottage-winter", "at": [133, 30], "size": [48, 58], "base": 87, "spot": [147, 96], "face": "up", "label": [147, 29]}, "forge": {"name": "Forge", "sprite": "forge-winter", "at": [146, 110], "size": [36, 32], "base": 141, "spot": [160, 150], "face": "up", "label": [164, 109]}, "mail": {"name": "Mailbox", "sprite": "mailbox-winter", "at": [61, 106], "size": [22, 28], "base": 133, "spot": [72, 142], "face": "up", "label": [72, 108], "open": "mailbox-open-winter", "frames": 4, "ms": 240}, "farm": {"name": "Farm", "sprite": "ring-winter", "at": [59, 156], "size": [77, 58], "base": 213, "spot": [97, 222], "face": "up", "label": [97, 155]}, "chest": {"name": "Chest", "sprite": "chest-winter", "at": [150, 184], "size": [28, 26], "base": 209, "spot": [164, 219], "face": "up", "label": [164, 189], "open": "chest-open-winter"}, "map": {"name": "Campfire", "sprite": "campfire", "at": [112, 119], "size": [16, 18], "base": 136, "spot": [135, 134], "face": "left", "label": [120, 119], "frames": 4, "ms": 140}}, "props": [{"sprite": "torch", "at": [61, 53], "size": [7, 13], "base": 78, "frames": 3, "ms": 160}, {"sprite": "torch", "at": [92, 53], "size": [7, 13], "base": 78, "frames": 3, "ms": 160}, {"sprite": "smoke", "at": [165, 15], "size": [10, 16], "base": 88, "frames": 4, "ms": 260}, {"sprite": "forgeglow", "at": [166, 132], "size": [11, 7], "base": 142, "frames": 3, "ms": 180}, {"sprite": "barrel-winter", "at": [171, 77], "size": [10, 13], "base": 89}, {"sprite": "lantern-winter", "at": [127, 71], "size": [9, 22], "base": 92}, {"sprite": "log-winter", "at": [97, 126], "size": [16, 7], "base": 132}, {"sprite": "banner-winter", "at": [174, 172], "size": [12, 31], "base": 202}, {"sprite": "crate-winter", "at": [176, 197], "size": [12, 11], "base": 207}, {"sprite": "sack-winter", "at": [170, 208], "size": [9, 10], "base": 217}, {"sprite": "lights-eaves", "at": [135, 58], "size": [45, 4], "base": 88, "frames": 2, "ms": 700}, {"sprite": "lights-deck", "at": [143, 195], "size": [44, 32], "base": 196, "frames": 2, "ms": 900}, {"sprite": "snowman", "at": [199, 181], "size": [18, 24], "base": 204}]}
    }
};
