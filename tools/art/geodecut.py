"""The Geode cutter window's pictures (the Mountains map's geode cutter, mineart.py geode_cutter(), seen up close), as
furnace.py draws the smelter's furnace and workbench.py the tool shed's bench.

    cut-0      a big geode sitting on a leather pad on the cutting stone, the chisel stood up, the hammer by it
    cut-hot    the moment it is opened: the hammer down on the chisel, the geode split in two halves, purple crystals
               shining in each, chips flying
    cut-wall   a 32 x 32 tile: the rock face behind the cutter, grey stone in rough courses

All but the tile 120 x 104, clear round them, drawn in the same place so they swap.

    python3 tools/art/geodecut.py [sheet.png]     writes assets/mine/<name>.png (minekit.py's pictures() has them too)
"""
import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)

from px import Img, blend, sheet  # noqa: E402
from world import STEEL, STEEL_D, STEEL_L, STONE, STONE_D, STONE_DD, STONE_L, WOOD, WOOD_D, WOOD_L, ell, outline, paint, rect, shade  # noqa: E402

W, H = 120, 104
RIND, RIND_L, RIND_D, RIND_DD = '#7a7484', '#a49eb0', '#4a4556', '#2a2434'
AME, AME_L, AME_D, AME_W = '#8a4fc8', '#c89af0', '#4a2a7a', '#f4e8ff'


def _hash(x, y, s=0):
    return ((x * 73856093) ^ (y * 19349663) ^ (s * 83492791)) & 1023


def stone(im):
    """The cutting stone: a wide block of dressed grey stone, its top lit, a chip out of its front corner."""
    top = rect(14, 66, 105, 72)
    front = rect(10, 73, 109, 98)
    shade(im, front, STONE, STONE_L, STONE_DD)
    for x, y in front:
        if _hash(x, y, 2) > 990:
            im.put(x, y, STONE_D)
    paint(im, rect(10, 73, 109, 73), STONE_L)
    paint(im, top, STONE_L)
    paint(im, rect(14, 72, 105, 72), STONE)
    for x in (40, 78):                                                  # its joints
        paint(im, rect(x, 76, x, 97), STONE_D)
    for x, y in ((10, 73), (11, 73), (10, 74)):                         # the chip
        im.put(x, y, (0, 0, 0, 0))


def pad(im):
    paint(im, ell(60, 67, 22, 4), '#5a3820')
    paint(im, ell(60, 66, 20, 3), '#8f5d36')
    paint(im, rect(44, 65, 76, 65), '#bd8650')


def whole(im):
    """A geode, round and rough: lit from the top left, pitted, in a dark rim."""
    cx, cy, rx, ry = 60, 52, 17, 15
    paint(im, ell(cx, cy, rx + 1, ry + 1), RIND_DD)
    body = ell(cx, cy, rx, ry)
    shade(im, body, RIND, RIND_L, RIND_D, 2, 3)
    paint(im, ell(cx - 6, cy - 6, 4, 3) & body, RIND_L)                  # the light on its shoulder
    im.put(cx - 7, cy - 7, '#c8c2d4')
    for x, y in body:
        if _hash(x, y, 7) > 960:
            im.put(x, y, blend(RIND, RIND_DD, .5))                        # pits


def half(im, cx, cy, tilt):
    """One half of a split geode, its face turned to us: the rough rind round a pale band and the crystals inside."""
    rx, ry = 13, 14
    paint(im, ell(cx, cy, rx + 1, ry + 1), RIND_DD)
    shade(im, ell(cx, cy, rx, ry), RIND, RIND_L, RIND_D, 2, 2)
    paint(im, ell(cx + tilt, cy, rx - 3, ry - 3), '#e6e0ee')
    core = ell(cx + tilt, cy, rx - 5, ry - 5)
    for x, y in core:
        d = math.hypot((x - cx - tilt) / (rx - 5), (y - cy) / (ry - 5))
        c = AME_D if d > .8 else AME if d > .45 else AME_L
        if _hash(x, y, 9) > 900:
            c = AME_L if c != AME_L else AME_W                              # facets catching the light
        im.put(x, y, c)
    for gx, gy in ((-3, -4), (2, -1), (-1, 3)):
        im.put(cx + tilt + gx, cy + gy, AME_W)


def chisel(im, x, top, struck=False):
    paint(im, rect(x, top, x + 2, top + 13), STEEL)
    paint(im, rect(x, top, x, top + 13), STEEL_L)
    paint(im, rect(x + 2, top, x + 2, top + 13), STEEL_D)
    paint(im, rect(x + 1, top + 14, x + 1, top + 16), STEEL_D)            # its edge
    paint(im, rect(x - 1, top, x + 3, top + 1), STEEL_L if struck else STEEL)


def hammer(im, down=False):
    if not down:                                                         # lying on the stone, to the right
        for x in range(82, 101):
            im.put(x, 64, WOOD_L if x % 4 else WOOD)
            im.put(x, 65, WOOD)
        head = rect(96, 58, 103, 65)
        shade(im, head, STEEL, STEEL_L, STEEL_D)
        return
    for i in range(22):                                                  # coming down onto the chisel's head
        x, y = 66 + i, 24 - i // 3
        im.put(x, y, WOOD_L if i % 4 else WOOD)
        im.put(x, y + 1, WOOD)
    head = rect(56, 18, 66, 25)
    shade(im, head, STEEL, STEEL_L, STEEL_D)


def chips(im):
    for x, y, c in ((40, 36, AME_L), (36, 44, RIND_L), (82, 38, AME_W), (86, 46, RIND), (44, 30, AME_W), (78, 30, AME_L),
                    (33, 52, RIND_L), (90, 54, AME_L), (50, 28, '#ffffff'), (72, 27, '#ffffff')):
        im.put(x, y, c)
        im.put(x + 1, y, blend(c, '#000000', .3))


def cut(state):
    im = Img(W, H)
    stone(im)
    pad(im)
    if state == 'hot':
        half(im, 44, 52, 2)
        half(im, 77, 52, -2)
        chisel(im, 59, 32, struck=True)
        hammer(im, down=True)
    else:
        whole(im)
        chisel(im, 59, 20)
        hammer(im)
    out = outline(im)
    if state == 'hot':
        chips(out)
    return out


def wall():
    """The rock face, 32 x 32: grey stones in rough courses of 8, each its own shade, dark joints."""
    im = Img(32, 32)
    tones = ['#4a4652', '#524e5c', '#45414d', '#57535f', '#4d4957']
    for y in range(32):
        for x in range(32):
            im.put(x, y, '#24212a')
    for row in range(4):
        y0 = row * 8
        off = (row * 5) % 12
        for b in range(3):
            x0 = b * 12 - off
            w = 11 if b < 2 else 32 - 24 - 1 + 12
            tone = tones[(row * 2 + b) % len(tones)]
            for y in range(y0, y0 + 7):
                for x in range(x0, x0 + min(w, 11)):
                    xx = x % 32
                    v = _hash(xx, y, row * 3 + b) / 1023
                    c = tone
                    if y == y0:
                        c = blend(tone, '#8a8494', .35)
                    elif y == y0 + 6:
                        c = blend(tone, '#14121a', .4)
                    elif v > .9:
                        c = blend(tone, '#14121a', .3)
                    im.put(xx, y, c)
    return im


def pictures():
    """By file name in assets/mine/."""
    return {'cut-0.png': cut('rest'), 'cut-hot.png': cut('hot'), 'cut-wall.png': wall()}


def build(sheet_path=None):
    made = pictures()
    root = os.path.normpath(os.path.join(HERE, '..', '..', 'assets', 'mine'))
    for name, img in made.items():
        img.save(os.path.join(root, name))
    if sheet_path:
        sheet(list(made.values()), 3, pad=6, labels=[n[:-4] for n in made]).save(sheet_path, 3)
    print(f'geodecut: {len(made)} pictures')
    return made


if __name__ == '__main__':
    build(sys.argv[1] if len(sys.argv) > 1 else None)
