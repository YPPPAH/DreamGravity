"""The Order board window's pieces, drawn as the Mountains map's board (mineart.py orders_board()): its planks, its
slate roof, its ORDERS plank, its papers with their red pins and wax seals. Each small, for CSS to tile or cut in nine,
shown at 2x.

    orders-wood    the board, a tile: planks laid across, 5 a plank (lit top row, dark seam), knots, joints
    orders-slate   the roof, a tile: slates in courses of 2, every other darker, each course moved on by 2
    orders-eave    the roof's edge under the slates (a strip, repeated across)
    orders-sign    the ORDERS plank, cut in nine (4 a side): light wood, lit top, shaded foot, a nail at each end
    orders-paper   an order paper, cut in nine (4 a side): cream, its right edge and foot in shade, outlined
    orders-pin     the red pin at a paper's top
    orders-seal    the wax seal at a paper's foot (red; orders-seal-p purple: one that pays a pack)

    python3 tools/art/boardui.py [sheet.png]     writes assets/mine/orders-*.png (minekit.py's pictures() has them too)
"""
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)

from px import D, Img, blend, sheet  # noqa: E402
from world import STEEL_D, WOOD, WOOD_D, WOOD_DD, WOOD_L  # noqa: E402

PAGE, PAGE_D = '#f4ead2', '#cdbf9c'                        # (mineart's)
SLATE, SLATE_D, SLATE_DD, SLATE_EDGE = '#5f677d', '#4a5266', '#353b4c', '#7a83a0'
SIGN, SIGN_L, SIGN_D = '#d9b77a', '#ecd3a0', '#b08a52'
RED, PURPLE = '#c0303a', '#7a3a9a'


def _hash(x, y, s=0):
    return (((x * 73856093) ^ (y * 19349663) ^ (s * 83492791)) & 1023) / 1023


def wood():
    """48 x 20: four planks of 5 rows; each plank's joints in their own places, a knot or two."""
    im = Img(48, 20)
    joints = {0: (17,), 1: (40,), 2: (8, 31), 3: (26,)}
    for y in range(20):
        plank, r = divmod(y, 5)
        for x in range(48):
            c = WOOD
            if r == 0:
                c = blend(WOOD, WOOD_L, .5)
            elif r == 4:
                c = WOOD_D
            elif _hash(x, y, plank) > .93:
                c = blend(WOOD, WOOD_D, .45)                   # grain
            if x in joints[plank] and r != 0:
                c = WOOD_DD
            elif x - 1 in joints[plank] and r not in (0, 4):
                c = blend(WOOD, WOOD_L, .35)                    # the next plank's end, catching the light
            im.put(x, y, c)
    for x, y in ((11, 7), (35, 12), (22, 17)):
        im.put(x, y, WOOD_DD)
        im.put(x + 1, y, blend(WOOD_DD, WOOD, .5))
    return im


def slate():
    """20 x 10: as the board's roof, slates of 5 in courses of 2, each course moved on by 2, its second row darker."""
    im = Img(20, 10)
    for y in range(10):
        row = y // 2
        for x in range(20):
            c = SLATE if (x + row * 2) % 5 else SLATE_D
            if y % 2 == 1:
                c = blend(c, SLATE_DD, .4)
            im.put(x, y, c)
    return im


def eave():
    """4 x 4: the roof's lit edge, its shadow line, then the board's dark top."""
    im = Img(4, 4)
    for x in range(4):
        im.put(x, 0, SLATE_EDGE)
        im.put(x, 1, WOOD_DD)
        im.put(x, 2, D)
        im.put(x, 3, blend(D, WOOD_DD, .5))
    return im


def sign():
    """12 x 12, 4 a side: the ORDERS plank: outlined, lit top and left, shaded foot and right, a nail in at each end."""
    im = Img(12, 12)
    for y in range(12):
        for x in range(12):
            if x in (0, 11) or y in (0, 11):
                if not ((x in (0, 11)) and (y in (0, 11))):
                    im.put(x, y, D)
            elif y == 1 or x == 1:
                im.put(x, y, SIGN_L)
            elif y == 10 or x == 10:
                im.put(x, y, SIGN_D)
            else:
                im.put(x, y, SIGN)
    for x in (2, 9):                                           # the nails, as the sprite's
        im.put(x, 5, STEEL_D)
        im.put(x, 6, blend(STEEL_D, SIGN_D, .5))
    return im


def paper():
    """12 x 12, 4 a side: a paper, its right edge and foot in shade, a dark outline, the top right corner turned."""
    im = Img(12, 12)
    for y in range(12):
        for x in range(12):
            if x in (0, 11) or y in (0, 11):
                im.put(x, y, D)
            elif x == 10 or y == 10:
                im.put(x, y, PAGE_D)
            else:
                im.put(x, y, PAGE)
    im.put(10, 1, blend(PAGE, PAGE_D, .5))
    return im


def pin():
    """4 x 5: the red pin's head (lit at its top left), its steel point under it."""
    im = Img(4, 5)
    for x, y, c in ((1, 0, '#e0483a'), (2, 0, '#b02a26'), (0, 1, '#e0483a'), (1, 1, '#ff8a6a'), (2, 1, '#e0483a'), (3, 1, '#8a1e1e'),
                    (1, 2, '#b02a26'), (2, 2, '#8a1e1e'), (1, 3, STEEL_D), (1, 4, blend(STEEL_D, '#000000', .3))):
        im.put(x, y, c)
    return im


def seal(c):
    """5 x 4: a blot of wax, lit at its top left, a drip off its right."""
    im = Img(5, 4)
    for x, y, t in ((1, 0, blend(c, '#ffffff', .45)), (2, 0, c), (0, 1, c), (1, 1, c), (2, 1, c), (3, 1, c), (0, 2, blend(c, '#000000', .3)),
                    (1, 2, c), (2, 2, c), (3, 2, blend(c, '#000000', .3)), (4, 2, c), (1, 3, blend(c, '#000000', .3)), (2, 3, blend(c, '#000000', .3))):
        im.put(x, y, t)
    return im


def pictures():
    """By file name in assets/mine/."""
    return {'orders-wood.png': wood(), 'orders-slate.png': slate(), 'orders-eave.png': eave(), 'orders-sign.png': sign(),
            'orders-paper.png': paper(), 'orders-pin.png': pin(), 'orders-seal.png': seal(RED), 'orders-seal-p.png': seal(PURPLE)}


def build(sheet_path=None):
    made = pictures()
    root = os.path.normpath(os.path.join(HERE, '..', '..', 'assets', 'mine'))
    for name, img in made.items():
        img.save(os.path.join(root, name))
    if sheet_path:
        sheet(list(made.values()), 8, pad=4, labels=[n[7:-4] for n in made]).save(sheet_path, 6)
    print(f'boardui: {len(made)} pictures')
    return made


if __name__ == '__main__':
    build(sys.argv[1] if len(sys.argv) > 1 else None)
