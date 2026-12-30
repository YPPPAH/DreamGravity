// The mine under the Mountains: a room the player walks around in and digs. Read like the Cave (js/data/cave.js),
// with these things more:
//
//   grid      the mine's cells: [columns, rows, a cell's size]: every day's mine is laid out on them (js/game/mine.js)
//   period    the rock's tops, faces and the floor repeat every so many cells (each cell shows its part)
//   blocks    the feet of what stands in it [x0, y0, x1, y1]: the walk grid is made from them and the border
//             (js/game/mine.js mineWalk)
//   start     the start cavern, open every day: its middle and half sizes [cx, cy, rx, ry], in cells
//   exit      the bottom row's cells left open: the way out
//   tiles     where each piece the rock is drawn with is on tiles.png [x, y, w, h] (js/ui/mine.js)
//   colours   each rock's colours, light to darkest (its edges are drawn with them)
//
// The walk grid closes only the border and the things standing: the rock standing that day closes more (js/ui/mine.js).
//
// Written by tools/art/build.py (tools/art/mine.py), which also draws the pictures: change it there.
export const MINE = {
    "dir": "mine",
    "size": [1600, 1536],
    "core": [0, 0, 1600, 1536],
    "view": [124, 200],
    "spawn": [800, 1526],
    "cell": 4,
    "ground": "ground",
    "front": "front",
    "tile": "tile",
    "grid": [100, 96, 16],
    "start": [50.0, 93.0, 4.4, 2.2],
    "exit": [49, 50],
    "tiles": {
        "top-dirt": [0, 0, 128, 128],
        "top-stone": [128, 0, 128, 128],
        "top-hard": [256, 0, 128, 128],
        "top-wall": [384, 0, 128, 128],
        "fog": [0, 128, 128, 128],
        "floor": [128, 128, 128, 128],
        "face-dirt": [256, 128, 128, 8],
        "face-stone": [384, 128, 128, 8],
        "face-hard": [0, 256, 128, 8],
        "face-wall": [128, 256, 128, 8],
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
        "ore-mithril-1": [272, 266, 16, 10],
        "top-dirt-deep": [288, 266, 128, 128],
        "top-stone-deep": [0, 394, 128, 128],
        "top-hard-deep": [128, 394, 128, 128],
        "top-wall-deep": [256, 394, 128, 128],
        "floor-deep": [384, 394, 128, 128],
        "face-dirt-deep": [0, 522, 128, 8],
        "face-stone-deep": [128, 522, 128, 8],
        "face-hard-deep": [256, 522, 128, 8],
        "face-wall-deep": [384, 522, 128, 8],
        "ore-cobalt-0": [0, 1562, 16, 10],
        "ore-cobalt-1": [16, 1562, 16, 10],
        "ore-moonstone-0": [32, 1562, 16, 10],
        "ore-moonstone-1": [48, 1562, 16, 10],
        "ore-platinum-0": [64, 1562, 16, 10],
        "ore-platinum-1": [80, 1562, 16, 10],
        "ore-adamantite-0": [96, 1562, 16, 10],
        "ore-adamantite-1": [112, 1562, 16, 10],
        "ore-orichalcum-0": [128, 1562, 16, 10],
        "ore-orichalcum-1": [144, 1562, 16, 10],
        "ore-sunstone-0": [160, 1562, 16, 10],
        "ore-sunstone-1": [176, 1562, 16, 10],
        "ore-starmetal-0": [192, 1562, 16, 10],
        "ore-starmetal-1": [208, 1562, 16, 10],
        "ore-void-0": [224, 1562, 16, 10],
        "ore-void-1": [240, 1562, 16, 10],
        "find-bigchest": [256, 1562, 16, 14]
    },
    "colours": {"dirt": ["#d0a468", "#ac8050", "#7e5636", "#3e2818"], "stone": ["#a19bae", "#7b7488", "#5a546a", "#3d384c"], "hard": ["#7c8296", "#5c6174", "#444858", "#2b2e3b"], "wall": ["#4a4458", "#383344", "#2a2633", "#1a1722"]},
    "period": 8,
    "blocks": [[761, 1512, 778, 1517], [789, 1474, 811, 1479], [753, 1472, 759, 1477], [837, 1472, 843, 1477], [823, 1508, 838, 1513]],
    "places": {
        "out": {"name": "Way out", "sprite": "out", "at": [760, 1492], "size": [20, 26], "base": 1517, "spot": [800, 1526], "face": "down", "label": [770, 1491], "to": "mountains"}
    },
    "props": [
        {"sprite": "track", "at": [787, 1475], "size": [26, 61], "base": 1475},
        {"sprite": "minecart", "at": [788, 1461], "size": [25, 19], "base": 1479},
        {"sprite": "lantern", "at": [752, 1456], "size": [9, 22], "base": 1477},
        {"sprite": "lantern", "at": [836, 1456], "size": [9, 22], "base": 1477},
        {"sprite": "crate", "at": [822, 1498], "size": [18, 16], "base": 1513}
    ]
};
