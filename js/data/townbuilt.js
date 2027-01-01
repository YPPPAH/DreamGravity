// Town buildings built for good (js/game/townbuilt.js): where each stands when it is built, for the page to add
// to its scene (js/ui/townbuilt.js), with its picture (assets/<the scene's dir>/<sprite>.png, `-snow` in winter):
//   at, size, base   as a scene's place or prop (js/data/outpost.js)
//   block    [x0, y0, x1, y1] the ground it closes: nobody walks through it, nor behind its walls
//   cover    [x0, y0, x1, y1] all of its picture: no gift is laid there (js/game/event.js giftAt)
//   place    for one that is used: the place it is (its window: js/ui/places.js), used from `spot`, facing `face`,
//            its name plate at `label`; `to`: the room its door leads into (the town hall's: js/data/townhall.js)
//   takes    the scene's place it takes away while it stands (the town hall, on the lot's plot: the lot, `town`)
//
// Written by tools/art/townbuilt.py, which also draws the pictures: change it there.
export const TOWN_BUILT = {
    townhall: {"scene": "plaza", "name": "Town hall", "sprite": "built-townhall", "at": [284, 2], "size": [119, 99], "base": 96, "block": [284, 62, 398, 96], "cover": [284, 2, 402, 100], "place": "townhall", "spot": [341, 110], "face": "up", "label": [341, 8], "to": "townhall", "takes": "town"},
    clocktower: {"scene": "plaza", "name": "Clock tower", "sprite": "built-clocktower", "at": [85, 306], "size": [35, 79], "base": 380, "block": [85, 346, 115, 380], "cover": [85, 306, 119, 384]},
    garden: {"scene": "plaza", "name": "Flower garden", "sprite": "built-garden", "at": [554, 328], "size": [53, 57], "base": 380, "block": [554, 346, 601, 380], "cover": [554, 328, 606, 384]},
};
