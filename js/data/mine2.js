// The mine's floors below the first (js/game/mine.js: floor 2 and any deeper): one picture for all of them, a room
// twice the first floor's, read as js/data/mine.js is. It has no way out at the bottom: the player arrives in the start
// cavern in its middle (`start`), where the rope hangs (the place `out`, back up and out to the Mountains). Its
// `tiles` are the first floor's pieces under the same names, its rock in colder, darker colours.
//
// Written by tools/art/build.py (tools/art/mine.py, tools/art/minedeep.py), which also draws the pictures: change it there.
export const MINE2 = {
    "dir": "mine",
    "size": [2240, 2176],
    "core": [0, 0, 2240, 2176],
    "view": [124, 200],
    "spawn": [1128, 1116],
    "cell": 4,
    "ground": "ground2",
    "front": "front",
    "tile": "tile",
    "grid": [140, 136, 16],
    "start": [70.0, 68.0, 4.6, 3.4],
    "tiles": {
        "top-dirt": [288, 266, 128, 128],
        "top-stone": [0, 394, 128, 128],
        "top-hard": [128, 394, 128, 128],
        "top-wall": [256, 394, 128, 128],
        "fog": [0, 128, 128, 128],
        "floor": [384, 394, 128, 128],
        "face-dirt": [0, 522, 128, 8],
        "face-stone": [128, 522, 128, 8],
        "face-hard": [256, 522, 128, 8],
        "face-wall": [384, 522, 128, 8],
        "ore-coal-0": [256, 256, 16, 10],
        "ore-coal-1": [272, 256, 16, 10],
        "ore-copper-0": [288, 256, 16, 10],
        "ore-copper-1": [304, 256, 16, 10],
        "ore-tin-0": [320, 256, 16, 10],
        "ore-tin-1": [336, 256, 16, 10],
        "ore-iron-0": [352, 256, 16, 10],
        "ore-iron-1": [368, 256, 16, 10],
        "ore-gold-0": [384, 256, 16, 10],
        "ore-gold-1": [400, 256, 16, 10],
        "ore-quartz-0": [416, 256, 16, 10],
        "ore-quartz-1": [432, 256, 16, 10],
        "ore-obsidian-0": [448, 256, 16, 10],
        "ore-obsidian-1": [464, 256, 16, 10],
        "ore-gem-0": [480, 256, 16, 10],
        "ore-gem-1": [496, 256, 16, 10],
        "find-geode": [0, 266, 16, 14],
        "find-fossil": [16, 266, 16, 14],
        "find-chest": [32, 266, 16, 14],
        "find-crystal": [48, 266, 16, 14],
        "crack-0": [64, 266, 16, 16],
        "crack-1": [80, 266, 16, 16],
        "crack-2": [96, 266, 16, 16],
        "rubble-0": [112, 266, 16, 16],
        "rubble-1": [128, 266, 16, 16],
        "rubble-2": [144, 266, 16, 16],
        "ore-anthracite-0": [160, 266, 16, 10],
        "ore-anthracite-1": [176, 266, 16, 10],
        "ore-silver-0": [192, 266, 16, 10],
        "ore-silver-1": [208, 266, 16, 10],
        "ore-fluorite-0": [224, 266, 16, 10],
        "ore-fluorite-1": [240, 266, 16, 10],
        "ore-mithril-0": [256, 266, 16, 10],
        "ore-mithril-1": [272, 266, 16, 10]
    },
    "colours": {"dirt": ["#a8845e", "#866444", "#5e4430", "#30221a"], "stone": ["#8f96ab", "#6c7389", "#4f556a", "#33384b"], "hard": ["#61697f", "#474d61", "#33384a", "#1d202c"], "wall": ["#3c3a4c", "#2d2b3b", "#211f2c", "#14131c"]},
    "period": 8,
    "blocks": [[1119, 1093, 1136, 1098], [1073, 1086, 1079, 1091], [1173, 1086, 1179, 1091], [1155, 1114, 1170, 1119]],
    "places": {
        "out": {"name": "Way out", "sprite": "rope", "at": [1118, 1043], "size": [20, 56], "base": 1098, "spot": [1128, 1116], "face": "up", "label": [1128, 1067], "to": "mountains"}
    },
    "props": [
        {"sprite": "lantern", "at": [1072, 1070], "size": [9, 22], "base": 1091},
        {"sprite": "lantern", "at": [1172, 1070], "size": [9, 22], "base": 1091},
        {"sprite": "crate", "at": [1154, 1104], "size": [18, 16], "base": 1119}
    ]
};
