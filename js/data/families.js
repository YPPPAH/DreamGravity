// Families (2026-12-21, the user's pick "signature moves and families"; the families and their numbers are mine):
// each creature belongs to one, by what kind of animal it is. Two of a family in a squad give each of them the
// family's small bonus; three give each the family's power (js/game/battle.js familyPassives). Wild creatures
// count too, so a Cave team of one family is stronger.
// Each bonus is a passive as the creatures' own (js/game/effects.js), so the words come from js/game/describe.js.
export const FAMILIES = {
    hunters: { name: 'Hunters', two: { mods: [{ mod: 'dealPct', pct: 20, when: 'firstAttack' }] }, three: { mods: [{ mod: 'dealPct', pct: 40, when: 'firstAttack' }] } },
    wings: { name: 'Wings', two: { mods: [{ mod: 'evadeFirstHit', pct: 20 }] }, three: { mods: [{ mod: 'evadeFirstHit', pct: 40 }] } },
    sea: { name: 'Sea', two: { triggers: [{ on: 'turnStart', effects: [{ op: 'heal', to: 'self', pctMax: 2 }] }] }, three: { triggers: [{ on: 'turnStart', effects: [{ op: 'heal', to: 'self', pctMax: 4 }] }] } },
    shells: { name: 'Shells', two: { triggers: [{ on: 'battleStart', effects: [{ op: 'shield', to: 'self', pctMax: 10 }] }] }, three: { triggers: [{ on: 'battleStart', effects: [{ op: 'shield', to: 'self', pctMax: 20 }] }] } },
    bugs: { name: 'Bugs', two: { triggers: [{ on: 'battleStart', effects: [{ op: 'charge', to: 'self', n: 1 }] }] }, three: { triggers: [{ on: 'battleStart', effects: [{ op: 'charge', to: 'self', n: 2 }] }] } },
    scales: { name: 'Scales', two: { mods: [{ mod: 'dealPct', pct: 12, when: 'targetBelowHalf' }] }, three: { mods: [{ mod: 'dealPct', pct: 25, when: 'targetBelowHalf' }] } },
    beasts: { name: 'Beasts', two: { mods: [{ mod: 'takePct', pct: -6 }] }, three: { mods: [{ mod: 'takePct', pct: -12 }] } },
};
/** Each family's creatures, by card id (the Index's family pages: js/game/book.js). */
export const MEMBERS = {
    hunters: ['ember_fox', 'badger', 'ember_lynx', 'timber_wolf', 'blaze_tiger', 'smoke_panther', 'sun_lion', 'gale_kitsune', 'cinder_kirin', 'jade_qilin', 'flame_chimera'],
    wings: ['gale_hawk', 'storm_owl', 'dusk_bat', 'cloud_swift', 'breeze_sparrow', 'squall_gull', 'reed_duck', 'mist_crane', 'storm_raven', 'zip_hummingbird', 'drift_pelican', 'hover_kestrel', 'frost_penguin', 'flame_falcon', 'scarlet_ibis', 'thunder_eagle', 'tempest_condor', 'zephyr_peacock', 'storm_petrel', 'cyclone_harrier', 'gale_frigatebird', 'paradise_bird', 'gale_quetzal', 'aurora_swan', 'harpy_eagle', 'flare_cassowary', 'sunfire_phoenix', 'thunderbird', 'storm_griffin', 'cloud_pegasus', 'holly_robin'],
    sea: ['river_otter', 'pike', 'moon_jelly', 'seahorse', 'tide_starfish', 'ink_octopus', 'manta_ray', 'coral_axolotl', 'surf_dolphin', 'tide_orca', 'abyss_shark', 'storm_marlin', 'kelp_seadragon', 'pearl_walrus', 'lantern_angler', 'aurora_beluga', 'prism_shrimp', 'glacier_narwhal', 'giant_otter', 'pink_river_dolphin', 'tide_leviathan', 'abyss_kraken', 'coral_hippocamp', 'koi_dragon'],
    shells: ['reef_crab', 'snapping_turtle', 'hedgehog', 'lava_snail', 'armadillo', 'thorn_porcupine', 'crystal_pangolin', 'geode_tortoise', 'coral_sea_turtle'],
    bugs: ['cinder_moth', 'fire_ant', 'dragonfly', 'stag_beetle', 'coal_scorpion', 'ember_firefly', 'leaf_ladybug', 'swallowtail', 'flare_hornet', 'jade_mantis', 'solar_scarab'],
    scales: ['fire_salamander', 'lava_toad', 'pond_frog', 'ash_viper', 'spark_gecko', 'lava_crocodile', 'magma_komodo', 'bloom_chameleon', 'giant_salamander', 'ember_drake', 'lava_wyrm', 'frost_wyvern', 'sky_serpent', 'sand_basilisk'],
    beasts: ['wild_boar', 'burrow_mole', 'cinder_hare', 'rock_goat', 'dust_meerkat', 'sky_squirrel', 'cinder_bull', 'bramble_stag', 'mud_hippo', 'clay_beaver', 'moss_bear', 'mammoth', 'granite_rhino', 'oak_gorilla', 'inferno_ram', 'sequoia_moose', 'opal_anteater', 'geode_golem', 'grove_treant', 'spore_behemoth', 'frost_stag', 'yule_boar', 'ginger_golem'],
};
/** A creature's family id, by card id. */
export const FAMILY_OF = Object.fromEntries(Object.entries(MEMBERS).flatMap(([f, ids]) => ids.map((id) => [id, f])));
