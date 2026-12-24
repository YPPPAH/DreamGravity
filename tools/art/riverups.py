"""Where the River's campfire and drying shed are upgraded (a tap opens a small menu: js/ui/riverups.js): beside the
campfire a cook's crate (a frying pan leant on it, a ladle, iron and stone for the next pans in it); beside the
drying shed a sawhorse with a plank on it, a saw in the plank and a bundle of iron bands underneath.

Drawn as river_props.py: a dark outline, light from the upper left, the outpost's colours. Snow with winter.snowy.

    python3 tools/art/riverups.py        # a preview: build/preview/river-ups.png
"""
import os

import winter
from px import Img, sheet
from river_props import _line
from world import (STEEL, STEEL_D, STEEL_L, STONE, STONE_D, STONE_L, WOOD, WOOD_D, WOOD_DD, WOOD_L, ell, outline, paint,
                   rect, shade)

IRON, IRON_L, IRON_D = '#8a6a5a', '#b08a72', '#5a3e32'        # iron ore: rust brown


def cook_crate(snow=False):
    """22 x 20: an open wooden crate, iron ore and a cobblestone in it, a frying pan leant against its right side
    and a ladle against its left."""
    im = Img(22, 20)
    paint(im, rect(3, 8, 17, 18), WOOD)                              # the crate: boards
    for y in (8, 13):
        paint(im, rect(3, y, 17, y), WOOD_L)                         # the boards' top edges, lit
    for y in (12, 18):
        paint(im, rect(3, y, 17, y), WOOD_D)
    for x in (3, 17):
        paint(im, rect(x, 8, x, 18), WOOD_D)                         # its corner posts
    paint(im, {(4, 9), (16, 9), (4, 14), (16, 14)}, STEEL_L)        # nails
    paint(im, rect(4, 6, 16, 7), WOOD_DD)                           # inside, in shadow
    shade(im, ell(7, 6, 2.6, 2.0), IRON, IRON_L, IRON_D)            # iron ore
    paint(im, {(6, 5), (8, 6)}, '#d8a070')
    shade(im, ell(12, 5.5, 2.8, 2.2), STONE, STONE_L, STONE_D)      # a cobblestone
    shade(im, ell(15, 7, 1.8, 1.4), IRON, IRON_L, IRON_D)
    for x, y in _line((1, 4), (4, 18)):                              # the ladle, leant on the left
        paint(im, {(x, y)}, STEEL_D)
    shade(im, ell(1.5, 3, 1.6, 1.4), STEEL, STEEL_L, STEEL_D)
    pan = ell(18.5, 12, 3.2, 3.6)                                    # the frying pan, leant on the right
    shade(im, pan, '#3e3e4a', '#6a6a7a', '#24242e')
    paint(im, ell(18.5, 12, 1.6, 2.0), '#2a2a34')
    paint(im, rect(19, 15, 19, 19), WOOD_D)                          # its handle, down to the ground
    im = outline(im)
    return winter.snowy(im, 1) if snow else im


def sawhorse(snow=False):
    """26 x 20: a sawhorse (two crossed legs at each end), a plank laid along it with a saw stuck in it, and a
    bundle of iron bands on the ground underneath."""
    im = Img(26, 20)
    for a, b in (((4, 8), (1, 19)), ((4, 8), (7, 19)), ((20, 8), (17, 19)), ((20, 8), (23, 19))):   # the legs
        for x, y in _line(a, b):
            paint(im, {(x, y)}, WOOD_D)
    paint(im, rect(2, 7, 22, 8), WOOD)                               # its beam
    paint(im, rect(2, 7, 22, 7), WOOD_L)
    paint(im, rect(0, 4, 25, 6), '#c89a62')                          # the plank on it
    paint(im, rect(0, 4, 25, 4), '#e2b882')
    paint(im, rect(0, 6, 25, 6), '#9a6e40')
    paint(im, {(6, 5), (15, 5), (21, 5)}, '#9a6e40')                 # its grain
    paint(im, rect(11, 0, 16, 3), STEEL)                             # the saw's blade, stuck in the plank
    paint(im, rect(11, 0, 16, 0), STEEL_L)
    paint(im, {(11, 3), (13, 3), (15, 3)}, STEEL_D)                  # teeth
    paint(im, rect(16, 0, 19, 2), WOOD_D)                            # its handle
    paint(im, {(17, 1)}, WOOD_DD)
    for y in (16, 18):                                               # iron bands underneath
        paint(im, rect(9, y, 15, y), IRON)
        paint(im, {(9, y), (15, y)}, IRON_D)
    paint(im, rect(10, 17, 14, 17), IRON_L)
    im = outline(im)
    return winter.snowy(im, 1) if snow else im


if __name__ == '__main__':
    out = os.path.join(os.path.dirname(__file__), '..', '..', 'build', 'preview')
    os.makedirs(out, exist_ok=True)
    sheet([cook_crate(), cook_crate(True), sawhorse(), sawhorse(True)], 2).save(os.path.join(out, 'river-ups.png'), 8)
    print('wrote', os.path.join(out, 'river-ups.png'))
