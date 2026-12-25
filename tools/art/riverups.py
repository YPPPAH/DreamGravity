"""Where the River's campfire and drying shed are upgraded (a tap opens a small menu: js/ui/riverups.js): beside the
campfire the camp cook, a chef in his tall white hat with a ladle; beside the drying shed a sawhorse with a plank on
it, a saw in the plank and a bundle of iron bands underneath.

Drawn as river_props.py: a dark outline, light from the upper left, the outpost's colours. The cook is one of the
River's people as the old fisher and the woodcutter are (river_props.fisher, lumberjack): their size, their skin.
Snow on the sawhorse with winter.snowy; the cook dresses for the cold himself (a wool shirt, a striped scarf,
mittens, his breath white).

    python3 tools/art/riverups.py        # a preview: build/preview/river-ups.png
"""
import os

import winter
from px import Img, sheet
from river_props import _line
from world import STEEL, STEEL_D, STEEL_L, WOOD, WOOD_D, WOOD_DD, WOOD_L, ell, grid, outline, paint, rect, shade, strip

IRON, IRON_L, IRON_D = '#8a6a5a', '#b08a72', '#5a3e32'        # iron ore: rust brown

# ------------------------------------------------------------------ the cook
SKIN, SKIN_D = '#f0c8a0', '#d0a07a'                           # (the old fisher's: river_props.fisher)
WHITE, WHITE_D = '#f4f4f0', '#c8ccd8'
STEAM = '#eef2f8'
COOK_FRAMES = (12, 220)                                       # frames, ms each: his idle (river.py FRAMES)
# 16 wide, facing us: the toque (puffed at the top, pleated, a band), rosy cheeks, a nose, a big moustache, a red
# neckerchief, a white apron over a blue shirt with its sleeves rolled up; the legs under it
_COOK = [
    "................",
    ".....kkk.kk.....",
    "...kkkkkkkkkK...",
    "...kkkkkkkkKK...",
    "....kKkkKkkKK...",
    "....bbbbbbbbB...",
    "....ssssssssS...",
    "....sesssseS....",
    "....rssSSssr....",
    "....smmmmmms....",
    ".....SSSSSS.....",
    "...ccnnNNnncc...",
    "..cccaanNaaccC..",
    "..lllaaaaaalll..",
    "..sscaaaaaaCss..",
    "..ssttttttttss..",
    "...aaaaaaaaaA...",
    "...aaaaaaaaaA...",
    "...aaaaaaaaAA...",
]
# in winter: a brown wool shirt with its sleeves down, a green scarf striped red, its end hanging, red mittens
_COOK_WINTER = _COOK[:11] + [
    "...ggnggnggng...",
    "..cccgnaaaaccC..",
    "..cccngaaaacCC..",
    "..ccCgnaaaaCCC..",
    "..oottttttttoo..",
] + _COOK[16:]
_COOK_LEGS = [
    "....ppp..ppP....",
    "....fff..ffF....",
    "................",
]


def cook(snow=False):
    """12 frames, 20 x 23: the camp cook beside the campfire, facing us, his ladle upright in his left hand (on our
    right), its bowl up by his shoulder. Steam rises off the ladle; he breathes (the top a pixel lower), blinks, and
    now and then lifts the ladle (a wave: come here). In winter his breath shows."""
    P = {'k': WHITE, 'K': WHITE_D, 'b': '#dfe2ea', 'B': WHITE_D, 's': SKIN, 'S': SKIN_D, 'e': '#1a1020', 'r': '#e8907a',
         'm': '#4a2c16', 'n': '#d03a34', 'N': '#a82a28', 'g': '#2f7a4a', 'c': '#5a7aaa', 'C': '#3e5a86', 'l': '#9ab4d8',
         'a': WHITE, 'A': WHITE_D, 't': WHITE_D, 'o': '#d03a34', 'p': '#6a4a34', 'P': '#4e3424', 'f': '#3a2418', 'F': '#2a1a10'}
    if snow:
        P.update(c='#9a5a3e', C='#74402c')
    top, legs = grid(_COOK_WINTER if snow else _COOK, P, 16), grid(_COOK_LEGS, P, 16)
    shut = top.copy()                                                    # (a blink: the eyes shut)
    for x in (5, 10):
        shut.put(x, 7, SKIN_D)
    rest = ((15, 15), (17, 8), (17.5, 6))                                # the hand, the handle's top, the bowl's middle
    wave = ((15, 12), (17, 5), (17.5, 3))
    # each frame: the ladle, the top a pixel lower (a breath), the eyes shut, the steam (0 none, 1 a wisp, 2 two)
    order = [(rest, 0, 0, 0), (rest, 0, 0, 1), (rest, 0, 0, 2), (rest, 1, 0, 0), (rest, 1, 0, 1), (rest, 0, 0, 2),
             (rest, 0, 1, 0), (rest, 0, 0, 1), (rest, 0, 0, 2), (wave, 0, 0, 0), (wave, 0, 0, 0), (rest, 0, 0, 1)]
    frames = []
    for f, (pose, dip, blink, puff) in enumerate(order):
        hand, end, bowl = pose
        im = Img(20, 23)
        im.paste(legs, 1, 20)
        im.paste(shut if blink else top, 1, dip + 1)
        if pose is wave:                                                 # his forearm up to it
            paint(im, {(14, 13), (14, 14)}, P['c'] if snow else SKIN)
        for x, y in _line(hand, end):
            im.put(x, y, STEEL_L)
        shade(im, ell(*bowl, 1.7, 1.3), STEEL, STEEL_L, STEEL_D)
        paint(im, rect(hand[0] - 1, hand[1], hand[0], hand[1]), P['o'] if snow else SKIN)
        out = outline(im)
        bx, by = int(bowl[0]), int(bowl[1])
        for x, y in ((), ((bx - 1, by - 3),), ((bx, by - 3), (bx - 1, by - 5)))[puff]:
            out.put(x, y, STEAM)                                         # steam off the ladle (bare: no outline)
        if snow and f in (3, 4):                                         # his breath, white in the cold
            for x, y in (((3, 11),), ((2, 10), (3, 11)))[f - 3]:
                out.put(x, y + dip, STEAM)
        frames.append(out)
    return strip(frames)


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
    n = COOK_FRAMES[0]
    frames = [Img(20, 23) for _ in range(2 * n)]
    for k, snow in enumerate((False, True)):
        im = cook(snow)
        for f in range(n):
            frames[k * n + f].paste(im, -20 * f, 0)
    sheet(frames + [sawhorse(), sawhorse(True)], n, pad=2).save(os.path.join(out, 'river-ups.png'), 8)
    print('wrote', os.path.join(out, 'river-ups.png'))
