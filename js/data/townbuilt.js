// Town buildings built for good (js/game/townbuilt.js): where each stands when it is built, for the page to add
// to its scene (js/ui/townbuilt.js), with its picture (assets/<the scene's dir>/<sprite>.png, `-snow` in winter):
//   at, size, base   as a scene's place or prop (js/data/outpost.js)
//   block    [x0, y0, x1, y1] the ground it closes: nobody walks through it, nor behind its walls
//   cover    [x0, y0, x1, y1] all of its picture: no gift is laid there (js/game/event.js giftAt)
//   place    for one that is used: the place it is (its window: js/ui/places.js), used from `spot`, facing `face`,
//            its name plate at `label`
//   lot      for one built on the town lot's plot (the town hall): where the lot goes on while it stands (the Plaza's
//            `town` place moved there: at, size, base, spot, face, label, block, cover as above; its pictures
//            `stages`, `-snow` in winter, drawn by tools/art/townside.py)
//
// Written by tools/art/townbuilt.py, which also draws the pictures: change it there.
export const TOWN_BUILT = {
    townhall: {"scene": "plaza", "name": "Town hall", "sprite": "built-townhall", "at": [311, 2], "size": [87, 99], "base": 96, "block": [312, 62, 392, 96], "cover": [311, 2, 397, 100], "place": "townhall", "spot": [352, 110], "face": "up", "label": [352, 8], "lot": {"at": [521, 82], "size": [72, 78], "base": 159, "spot": [533, 170], "face": "up", "label": [533, 126], "block": [522, 125, 591, 159], "cover": [521, 82, 592, 159], "sprite": "townside-0", "stages": {"townhall": ["townside-0", "townside-townhall-1", "townside-townhall-2", "townside-townhall-3"], "clocktower": ["townside-0", "townside-clocktower-1", "townside-clocktower-2", "townside-clocktower-3"], "garden": ["townside-0", "townside-garden-1", "townside-garden-2", "townside-garden-3"]}}},
    clocktower: {"scene": "plaza", "name": "Clock tower", "sprite": "built-clocktower", "at": [101, 78], "size": [35, 79], "base": 152, "block": [101, 118, 131, 152], "cover": [101, 78, 135, 156]},
    garden: {"scene": "plaza", "name": "Flower garden", "sprite": "built-garden", "at": [94, 248], "size": [53, 57], "base": 300, "block": [94, 266, 141, 300], "cover": [94, 248, 146, 304]},
};
