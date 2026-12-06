// The world map the campfire opens: the land around the outpost and the places on it. Everything is in
// art pixels, with (0, 0) at the top left of the land.
//
// Written by tools/art/build.py from tools/art/worldmap.py, which draws the pictures: change the map
// there, not here.
//
//   size     the whole land (assets/map/ground.png), [width, height]
//   near     the part of it the map opens on, [left, top, width, height]: the rest is seen zoomed out
//   places   by id: `name` as the name plate says it, and its picture (assets/map/<id>.png), drawn with
//            its top left at `at`, `size` wide and high; `open` when it can be gone to (the others are
//            coming soon). Whether the player's level lets them go is the game's business (js/ui/screens/map.js).
export const WORLDMAP = {
    "size": [248, 128],
    "near": [72, 0, 176, 128],
    "places": {
        "outpost": {"name": "Outpost", "at": [89, 19], "size": [47, 34], "open": true},
        "pond": {"name": "Fishing Pond", "at": [171, 17], "size": [47, 32]},
        "plaza": {"name": "Plaza", "at": [115, 78], "size": [44, 28], "open": true},
        "neighborhood": {"name": "Neighborhood", "at": [187, 71], "size": [47, 36]},
        "forest": {"name": "Forest", "at": [10, 57], "size": [49, 40], "open": true}
    }
};
