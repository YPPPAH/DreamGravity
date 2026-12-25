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
    "size": [424, 128],
    "places": {
        "outpost": {"name": "Outpost", "at": [153, 19], "size": [47, 34], "open": true},
        "lake": {"name": "Lake", "at": [235, 17], "size": [47, 32], "open": true},
        "plaza": {"name": "Plaza", "at": [179, 78], "size": [44, 28], "open": true},
        "neighborhood": {"name": "Neighborhood", "at": [251, 71], "size": [47, 36]},
        "forest": {"name": "Forest", "at": [74, 57], "size": [49, 40], "open": true},
        "lumberyard": {"name": "Lumberyard", "at": [81, 16], "size": [37, 25]},
        "beach": {"name": "Beach", "at": [4, 100], "size": [49, 18]},
        "mountains": {"name": "Mountains", "at": [312, 17], "size": [55, 35], "open": true},
        "river": {"name": "River", "at": [367, 51], "size": [33, 25], "open": true},
        "hollow": {"name": "Giant's Hollow", "at": [382, 94], "size": [21, 16], "open": true}
    }
};
