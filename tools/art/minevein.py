"""The mine's crystal veins at night (js/game/mine.js veinsOf, js/ui/mine.js): a few plain rocks of the day's mine glow
from 20:00 to 06:00 in Paris. Drawn over a rock's top as its ore and finds are (mine.py nuggets, find_pic: 16 x 14, the
page puts them 2 px down when no floor is below), in the geode cutter's amethyst (geodecut.py): a dark seam across the
rock, violet crystal points standing up out of it (lit on the left, white at the tips), and their glow round them, see-
through, so the rock shows under it. The page lights them in the dark besides (a soft violet ring that breathes).

    vein-0    the seam rising to the right, a big point in the middle
    vein-1    the seam falling to the right, two big points

    python3 tools/art/minevein.py [sheet.png]     writes assets/mine/<name>.png (minekit.py's pictures() has them too)
"""
import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)

from px import Img, blend, sheet  # noqa: E402
from world import outline, poly  # noqa: E402

AME, AME_L, AME_D, AME_W = '#8a4fc8', '#c89af0', '#4a2a7a', '#f4e8ff'      # (geodecut.py's)
LIT = blend(AME, AME_L, .4)                                                 # (lit from within: lighter than the geode's)
SEAM, RIM = '#22123a', '#2a1244'                                            # the crack the crystals grow in, their outline
GLOW = (206, 160, 255)                                                      # their light, see-through


def shard(im, cx, base, top, w):
    """A crystal point standing up from (cx, base) to `top`, `w` wide at its foot: lit on its left side, dark on its
    right, white at the tip and down its ridge."""
    pts = poly([(cx - w, base), (cx - w * .7, top + 2), (cx, top), (cx + w * .7, top + 2), (cx + w, base)])
    for x, y in pts:
        if 0 <= x < im.w and 0 <= y < im.h:
            im.put(x, y, LIT)
    for x, y in pts:
        if not (0 <= x < im.w and 0 <= y < im.h):
            continue
        if x < cx - .5 and (x - 1, y) not in pts:
            im.put(x, y, AME_L)                                              # its lit side
        elif x > cx and (x + 1, y) not in pts:
            im.put(x, y, AME_D)                                              # its dark side
    ridge = round(cx - .5)
    for y in range(int(top), int(top + (base - top) * .55) + 1):
        if (ridge, y) in pts:
            im.put(ridge, y, AME_W if y < top + 2 else AME_L)
    return pts


def vein(variant):
    im = Img(16, 14)
    if variant == 0:
        seam = [(0, 12), (4, 11), (7, 9), (10, 8), (13, 6), (15, 5)]
        points = [(3.5, 12, 7.5, 1.6), (8, 10, 2, 2.4), (12.5, 8, 4.5, 1.6), (5.5, 11, 9, 1.0)]
        sparks = [(13, 1), (1, 7)]
    else:
        seam = [(0, 6), (3, 7), (6, 9), (9, 10), (12, 11), (15, 12)]
        points = [(4, 9, 2.5, 2.0), (10.5, 12, 4, 2.3), (7, 10, 6.5, 1.1), (14, 13, 9.5, 1.2)]
        sparks = [(1, 2), (14, 5)]
    crystal = set()
    for cx, base, top, w in points:
        crystal |= shard(im, cx, base, top, w)
    outline(im, RIM)
    for (x0, y0), (x1, y1) in zip(seam, seam[1:]):                          # (one pixel wide, under the crystals)
        crack = Img(16, 14)
        crack.line(x0, y0, x1, y1, SEAM)
        for y in range(14):
            for x in range(16):
                if crack.get(x, y)[3] and (x, y) not in crystal:
                    im.put(x, y, SEAM)
    # the glow: a see-through ring round the crystals, fainter further off (dithered), never over them nor the seam
    solid = {(x, y) for y in range(im.h) for x in range(im.w) if im.get(x, y)[3]}
    for y in range(im.h):
        for x in range(im.w):
            if (x, y) in solid:
                continue
            d = min((math.hypot(x - u, y - v) for u, v in crystal), default=9)
            if d <= 1.5:
                im.put(x, y, GLOW + (170,))
            elif d <= 2.6:
                im.put(x, y, GLOW + (100,))
            elif d <= 3.8 and (x + y) % 2 == 0:
                im.put(x, y, GLOW + (55,))
    for x, y in sparks:                                                     # a glint or two in the glow
        if (x, y) not in solid:
            im.put(x, y, AME_W)
    return im


def pictures():
    """By file name in assets/mine/."""
    return {'vein-0.png': vein(0), 'vein-1.png': vein(1)}


def build(sheet_path=None):
    made = pictures()
    root = os.path.normpath(os.path.join(HERE, '..', '..', 'assets', 'mine'))
    for name, img in made.items():
        img.save(os.path.join(root, name))
    if sheet_path:
        sheet(list(made.values()), 2, pad=4, labels=[n[:-4] for n in made]).save(sheet_path, 8)
    print(f'minevein: {len(made)} pictures')
    return made


if __name__ == '__main__':
    build(sys.argv[1] if len(sys.argv) > 1 else None)
