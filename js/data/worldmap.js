// The world map the campfire opens: the land around the outpost and the places on it. Everything is in
// art pixels, with (0, 0) at the top left of the land.
//
// Written by tools/art/build.py from tools/art/worldmap.py, which draws the pictures: change the map
// there, not here.
//
//   size     the land (assets/map/ground.png), [width, height]
//   places   by id: `name` as the name plate says it, and its picture (assets/map/<id>.png), drawn with
//            its top left at `at`, `size` wide and high; `open` when it can be gone to (the others are
//            coming soon). Whether the player's level lets them go is the game's business (js/ui/screens/map.js).
export const WORLDMAP = {
    "size": [360, 128],
    "places": {
        "outpost": {"name": "Outpost", "at": [89, 19], "size": [47, 34], "open": true},
        "lake": {"name": "Lake", "at": [171, 17], "size": [47, 32], "open": true},
        "plaza": {"name": "Plaza", "at": [115, 78], "size": [44, 28], "open": true},
        "neighborhood": {"name": "Neighborhood", "at": [187, 71], "size": [47, 36]},
        "forest": {"name": "Forest", "at": [10, 57], "size": [49, 40], "open": true},
        "mountains": {"name": "Mountains", "at": [254, 17], "size": [47, 35]},
        "river": {"name": "River", "at": [303, 51], "size": [33, 25], "open": true},
        "lumberyard": {"name": "Lumberyard", "at": [250, 58], "size": [37, 25]},
        "nightmarket": {"name": "Night market", "at": [254, 93], "size": [30, 18]},
        "beach": {"name": "Beach", "at": [306, 96], "size": [49, 22]}
    }
};
