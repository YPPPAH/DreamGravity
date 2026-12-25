// Town buildings built for good (js/game/townbuilt.js): where each stands when it is built, for the page to add
// to its scene (js/ui/townbuilt.js), with its picture (assets/<the scene's dir>/<sprite>.png, `-snow` in winter):
//   at, size, base   as a scene's place or prop (js/data/outpost.js)
//   block    [x0, y0, x1, y1] the ground it closes: nobody walks through it, nor behind its walls
//   cover    [x0, y0, x1, y1] all of its picture: no gift is laid there (js/game/event.js giftAt)
//   place    for one that is used: the place it is (its window: js/ui/places.js), used from `spot`, facing `face`,
//            its name plate at `label`
//
// Written by tools/art/townbuilt.py, which also draws the pictures: change it there.
export const TOWN_BUILT = {
    townhall: {"scene": "plaza", "name": "Town hall", "sprite": "built-townhall", "at": [523, 58], "size": [87, 99], "base": 152, "block": [524, 118, 604, 152], "cover": [523, 58, 609, 156], "place": "townhall", "spot": [564, 158], "face": "up", "label": [564, 64]},
    clocktower: {"scene": "plaza", "name": "Clock tower", "sprite": "built-clocktower", "at": [101, 78], "size": [35, 79], "base": 152, "block": [101, 118, 131, 152], "cover": [101, 78, 135, 156]},
    garden: {"scene": "plaza", "name": "Flower garden", "sprite": "built-garden", "at": [94, 248], "size": [53, 57], "base": 300, "block": [94, 266, 141, 300], "cover": [94, 248, 146, 304]},
};
