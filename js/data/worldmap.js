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
    "size": [176, 128],
    "places": {
        "outpost": {"name": "Outpost", "at": [17, 19], "size": [47, 34], "open": true},
        "pond": {"name": "Fishing Pond", "at": [99, 17], "size": [47, 32]},
        "plaza": {"name": "Plaza", "at": [43, 78], "size": [44, 28], "open": true},
        "neighborhood": {"name": "Neighborhood", "at": [115, 71], "size": [47, 36]},
        "forest": {"name": "Forest", "at": [0, 70], "size": [48, 40], "open": true}
    }
};
