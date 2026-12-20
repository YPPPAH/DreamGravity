"""The Plaza's Magic shop (in the Sell shop's old plot): a stone wizard's tower under a tall purple hat, with a
crystal-ball window, a stair window, a potion room at its side and a moon sign. The owner's pick (option A), made
taller, then bigger: a wide drum that fills the plot from the Library's side to the potion room.

Drawn with the Plaza's own kit (plaza.py, world.py) on a 64 x 90 canvas whose foundation is on the Sell shop's
line (3 rows over its bottom), so it stands on the same paving. Light from the upper left.
"""
import math

from px import Img, blend, col, text  # noqa: F401
from world import (GOLD, GOLD_D, GOLD_L, STEEL, STEEL_D, STEEL_L, STONE, STONE_D, STONE_DD, STONE_L, WOOD, WOOD_D,  # noqa: F401
                   WOOD_DD, WOOD_L, dither, edge, ell, outline, paint, poly, rect, shade, stroke)
# (plaza.py draws this one from its scene(), so by then it is loaded)
from plaza import SNOW, SNOW_D, SNOW_L, foundation, signboard, tiles  # noqa: E402,F401

# the shop's own colours: a deep purple, and the glow of what is sold inside
PU_DD, PU_D, PU, PU_L, PU_LL = '#24163f', '#3b2566', '#563a8f', '#7a5cb8', '#a98ae0'
ROOF_PU = ('#563a8f', '#7a5cb8', '#3b2566', '#24163f')        # tiles(): base, light, dark, eave
NIGHT, NIGHT_L = '#1e1838', '#2c2452'                          # the dark inside a window
CY, CY_L, CY_D = '#7fe8ff', '#dcfbff', '#3aa6d0'                # cyan glow
MG, MG_L, MG_D = '#e070ff', '#f6c4ff', '#9a3ac8'                # magenta glow
GR, GR_L, GR_D = '#7cf08a', '#d4ffd0', '#36a85a'                # green glow
AM, AM_L = '#ffb84a', '#fff0b8'                                 # amber glow
def star(im, x, y, c=GOLD_L, core='#fff6c8', big=False):
    """A twinkle: a plus of four arms round a bright core (arms two long when big)."""
    im.put(x, y, core)
    for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        im.put(x + dx, y + dy, c)
        if big:
            im.put(x + 2 * dx, y + 2 * dy, c)
def doorstep(im, x0, x1):
    paint(im, rect(x0, 55, x1, 55), STONE_L)
    paint(im, rect(x0, 56, x1, 56), STONE)
def snow_cap(im, pts, depth=2, seed=0):
    """Snow on the top of a shape: its upper `depth` pixels (a ragged hem), light on top, shadow under it."""
    cols = {}
    for x, y in pts:
        cols.setdefault(x, []).append(y)
    for x, ys in cols.items():
        top = min(ys)
        d = depth + ((x * 7 + seed) % 5 == 0) - ((x * 3 + seed) % 7 == 0)
        for y in range(top, top + max(1, d)):
            if (x, y) in pts:
                im.put(x, y, SNOW_L if y == top or (x + y) % 4 else SNOW)
        if (x, top + max(1, d)) in pts:
            im.put(x, top + max(1, d), SNOW_D)
# ================================================================== A: the wizard's tower
TS, TS_L, TS_D, TS_DD = '#bdb5cf', '#dcd6ea', '#948caa', '#6e6688'      # the tower's stone


def _tower_body(im, x0, x1, y0, y1):
    """A round stone tower: lit on the left, in shade on the right; courses of stone whose joints crowd
    together towards its sides, as on a drum. Each stone has a lit top edge and a mortar line under it."""
    w = x1 - x0 + 1

    def tone(u):
        return 0 if u < .14 else 1 if u < .6 else 2 if u < .86 else 3
    fills = (TS_L, TS, TS_D, TS_DD)
    lit = (TS_L, TS_L, TS, TS_D)
    mort = (TS, TS_D, TS_DD, TS_DD)
    for x in range(x0, x1 + 1):
        u = (x - x0 + .5) / w
        t = tone(u)
        for y in range(y0, y1 + 1):
            c = fills[t]
            if t == 1 and u > .5 and (x + y) % 2:          # a dithered step into the shade
                c = TS_D
            if t == 0 and u > .09 and (x + y) % 2:
                c = TS
            im.put(x, y, c)
    for row, yb in enumerate(range(y0 + 3, y1 + 1, 4)):     # yb: the course's mortar row
        joints = set()
        for k in range(-6, 7):
            th = (k + (row % 2) * .5) * math.pi / 7
            if abs(th) < math.pi / 2 - .15:
                joints.add(x0 + int((math.sin(th) + 1) / 2 * w))
        for x in range(x0, x1 + 1):
            t = tone((x - x0 + .5) / w)
            im.put(x, yb, mort[t])
            if x in joints:
                for yy in range(yb - 3, yb):
                    if yy >= y0:
                        im.put(x, yy, mort[t])
            elif yb - 3 >= y0 and x - 1 not in joints or x == x0:
                pass
            if yb - 3 >= y0 and (x - 1) in joints and t < 2:
                im.put(x, yb - 3, lit[t])                     # a stone's lit corner, just right of a joint


def _cone(cx_base, top, bottom, half, bend):
    """A wizard hat's cone as pixel spans: its point leans `bend` pixels to the right."""
    pts = {}
    for y in range(top, bottom + 1):
        t = (y - top) / (bottom - top)
        c = cx_base + bend * (1 - t) ** 2.2
        hw = .6 + t * half
        for x in range(int(math.floor(c - hw + .5)), int(math.ceil(c + hw - .5))):
            pts[(x, y)] = (x - (c - hw)) / (2 * hw)
    return pts



W, H = 64, 90                          # the canvas (its top 2 px under what plaza.check_layout allows)
B = H - 60                             # how far below the first drawing's (50 x 60) its ground lies
DRUM = (5, 38)                         # the tower's sides
HAT = (3, 40)                          # the hat's point (its star above it) and the brim's top row


def _hat(im, snow, cx):
    top, bottom = HAT
    cone = _cone(cx, top, bottom, 17.2, 10)
    for (x, y), u in cone.items():
        c = PU_L if u < .3 else PU if u < .72 else PU_D if u < .92 else PU_DD
        if .2 < u < .3 and (x + y) % 2:
            c = PU
        if .7 < u < .76 and (x + y) % 2:
            c = PU_D
        im.put(x, y, c)
    for (x, y), u in cone.items():                                             # rows of shingles
        if (y - 3) % 4 == 3 and y < bottom:
            im.put(x, y, PU_D if u < .72 else PU_DD)
        elif (y - 3) % 4 and (x * 2 + ((y - 3) // 4) * 3) % 6 == 0 and u > .08:
            im.put(x, y, PU_D if u < .72 else PU_DD)
    x0, x1 = DRUM[0] - 3, DRUM[1] + 3                                          # the brim: wider than the drum
    brim = rect(x0, bottom, x1, bottom + 2) - {(x0, bottom + 2), (x1, bottom + 2)}
    paint(im, brim, PU)
    paint(im, rect(x0, bottom, x1, bottom), PU_LL)
    paint(im, rect(x0 + 1, bottom + 2, x1 - 1, bottom + 2), PU_DD)
    paint(im, rect(int(cx) + 6, bottom + 1, x1, bottom + 1), PU_D)
    dither(im, rect(x0 + 1, bottom + 1, x0 + 7, bottom + 1), PU_L)
    band = {(x, y) for (x, y) in cone if y in (bottom - 4, bottom - 3, bottom - 2)}     # a gold band round it
    paint(im, band, GOLD)
    paint(im, {(x, y) for x, y in band if y == bottom - 4}, GOLD_L)
    paint(im, {(x, y) for x, y in band if cone[(x, y)] > .75 or y == bottom - 2 and cone[(x, y)] > .5}, GOLD_D)
    for x, y in ((14, 32), (27, 25), (21, 15), (11, 36), (31, 34), (25, 35), (17, 28), (29, 17), (23, 8), (13, 30), (24, 20)):
        if (x, y) in cone and .06 < cone[(x, y)] < .94:
            im.put(x, y, GOLD_L)
    star(im, 18, 22, GOLD_L, '#fff6c8')
    star(im, 26, 12, GOLD, GOLD_L)
    star(im, 30, 29, GOLD, GOLD_L)
    if snow:
        snow_cap(im, set(cone), 2, 1)
        for (x, y), u in cone.items():                                        # snow on the shingles' ledges
            if (y - 3) % 4 == 3 and 4 < y < bottom - 6 and u < .5 and (x * 3 + y) % 7 < 4:
                im.put(x, y - 1, SNOW_L)
                im.put(x, y, SNOW_D)
        paint(im, rect(x0, bottom - 1, x1, bottom), SNOW_L)
        paint(im, {(x, bottom + 1) for x in range(x0, x1 + 1) if x % 5 in (1, 2)}, SNOW)
    tip = min(cone, key=lambda p: p[1])
    star(im, tip[0], 2, GOLD_L, '#fff6c8')                                     # the gold star on its point


def _potion_room(im, snow):
    """The low room on the tower's right: a window of potions on two shelves, a purple roof."""
    PL, PL_D, PL_L = '#ddd2ec', '#b8aacf', '#efe8f8'
    x0, x1, top = DRUM[1], 58, 32 + B
    paint(im, rect(x0, top, x1, 54 + B), PL)
    paint(im, rect(x0, top, x1, top + 2), PL_D)
    dither(im, rect(x0, top + 3, x1, top + 3), PL_D)
    paint(im, rect(x1 - 1, top, x1, 54 + B), WOOD_D)                           # its corner post
    paint(im, rect(x1 - 1, top + 3, x1 - 1, 54 + B), WOOD)
    wx0, wx1, wy0, wy1 = 41, 54, top + 4, 50 + B                               # the window
    paint(im, rect(wx0, wy0, wx1, wy1), WOOD_DD)
    paint(im, rect(wx0 + 1, wy0 + 1, wx1 - 1, wy1 - 1), NIGHT)
    paint(im, rect(wx0 + 1, wy0 + 1, wx1 - 1, wy0 + 2), NIGHT_L)
    dither(im, rect(wx0 + 1, wy0 + 3, wx1 - 1, wy0 + 3), NIGHT_L)
    s1, s2 = wy0 + 7, wy1 - 1                                                  # the shelves
    paint(im, rect(wx0 + 1, s1, wx1 - 1, s1), WOOD)
    paint(im, rect(wx0 + 1, s2, wx1 - 1, s2), WOOD)
    bottle(im, 42, s1 - 1, 'flask', GR, GR_L)                               # top shelf
    bottle(im, 47, s1 - 1, 'tall', MG, MG_L)
    bottle(im, 50, s1 - 1, 'jar', CY, CY_L)
    bottle(im, 42, s2 - 1, 'cone', CY, CY_L)                                # bottom shelf
    bottle(im, 47, s2 - 1, 'jar', AM, AM_L)
    bottle(im, 51, s2 - 1, 'tall', MG, MG_L)
    paint(im, rect(wx0 - 1, wy1, wx1 + 1, wy1), PL_L)                          # the sill
    roof = poly([(DRUM[1] - 2, top + 1), (62.5, top + 1), (59.5, top - 7), (DRUM[1] - 2, top - 7)])
    tiles(im, roof, top - 7, *ROOF_PU, 0, snow)
    paint(im, rect(DRUM[1] - 2, top - 9, 59, top - 9), SNOW_L if snow else PU_LL)
    paint(im, rect(DRUM[1] - 2, top - 8, 59, top - 8), SNOW if snow else PU_L)
    # the sign: a crescent moon on a board, on an iron arm out of the corner post
    paint(im, rect(56, top + 1, 62, top + 1), STEEL_D)
    paint(im, {(57, top + 2), (57, top + 3), (61, top + 2), (61, top + 3)}, STEEL)
    paint(im, rect(56, top + 4, 62, top + 11), WOOD_DD)
    paint(im, rect(57, top + 5, 61, top + 10), PU_D)
    for y, row in enumerate(('..XX.', '.XX..', 'XX...', 'XX..o', '.XX..', '..XX.')):
        for x, ch in enumerate(row):
            if ch == 'X':
                im.put(57 + x, top + 5 + y, GOLD_L if y < 3 else GOLD)
            elif ch == 'o':
                im.put(57 + x, top + 5 + y, '#fff6c8')                        # a star by the moon
    if snow:
        paint(im, rect(56, top, 62, top), SNOW_L)
        paint(im, rect(56, top + 3, 62, top + 3), SNOW_L)


def bottle(im, x, y, kind, c, hi, cork=WOOD_L):
    """A glowing bottle standing on y (its foot's row) at x (its left side)."""
    if kind == 'flask':                    # round, 4 wide, a neck
        paint(im, rect(x, y - 2, x + 3, y) | rect(x + 1, y - 3, x + 2, y - 3), c)
        paint(im, {(x + 1, y - 4), (x + 2, y - 4)}, STONE_L)
        im.put(x + 1, y - 5, cork)
        paint(im, {(x, y - 2), (x + 1, y - 3)}, hi)
    elif kind == 'tall':                   # 2 wide, tall
        paint(im, rect(x, y - 4, x + 1, y), c)
        im.put(x, y - 5, STONE_L)
        im.put(x, y - 6, cork)
        paint(im, {(x, y - 4), (x, y - 3)}, hi)
    elif kind == 'jar':                    # 3 wide, low
        paint(im, rect(x, y - 2, x + 2, y), c)
        paint(im, rect(x, y - 3, x + 2, y - 3), cork)
        im.put(x, y - 2, hi)
    elif kind == 'cone':                   # a flask that widens to its foot
        paint(im, rect(x, y - 1, x + 3, y) | rect(x + 1, y - 3, x + 2, y - 2), c)
        im.put(x + 1, y - 4, cork)
        paint(im, {(x, y - 1), (x + 1, y - 3)}, hi)


def magicshop(snow=False):
    """The tower: a wide round drum of stone under a tall, leaning purple hat; a stair window and a crystal
    ball up its front, an arched door; the potion room and its moon sign on its right."""
    im = Img(W, H)
    _potion_room(im, snow)
    _tower_body(im, DRUM[0], DRUM[1], HAT[1], 54 + B)
    foundation(im, 4, 59, 51 + B)
    cx = (DRUM[0] + DRUM[1] + 1) / 2                                           # 22: the drum's middle
    # a narrow stair window, high on the lit side
    sx, sy = 10, 45
    slit = ell(sx + 1, sy + 1, 1.5, 1.5) | rect(sx, sy + 1, sx + 1, sy + 6)
    paint(im, {(x + dx, y + dy) for x, y in slit for dx, dy in ((1, 0), (-1, 0), (0, -1), (0, 1))} - slit, TS_DD)
    paint(im, slit, AM)
    paint(im, {(x, y) for x, y in slit if y <= sy + 1}, AM_L)
    paint(im, {(sx + 1, y) for y in range(sy + 3, sy + 7)}, GOLD)
    paint(im, rect(sx - 1, sy + 7, sx + 2, sy + 7), TS_L)                    # its sill
    # the round window: a crystal ball on a gold stand
    wy = 56.5
    paint(im, ell(cx, wy, 6.6), TS_DD)
    paint(im, ell(cx, wy, 5.5), NIGHT)
    paint(im, ell(cx, wy, 4.6) - ell(cx, wy, 3.5), NIGHT_L)
    ball = ell(cx, wy - .5, 3.3)
    paint(im, ball, CY)
    paint(im, {(x, y) for x, y in ball if (x + .5 - cx) + (y + .5 - wy) < -2.2}, CY_L)    # lit upper left
    paint(im, {(x, y) for x, y in ball if (x + .5 - cx) + (y + .5 - wy) > 2}, MG)        # a swirl of pink low right
    paint(im, {(x, y) for x, y in ball if 1 < (x + .5 - cx) + (y + .5 - wy) <= 2}, MG_L)
    paint(im, {(20, 54), (20, 53), (19, 54)}, '#ffffff')
    paint(im, rect(20, 60, 23, 60), GOLD_L)
    paint(im, rect(19, 61, 24, 61), GOLD_D)
    paint(im, rect(19, 61, 20, 61), GOLD)
    # the door: an arch of stone, a purple door with iron straps
    arch = ell(cx, 74, 7.6, 6.2) | rect(14, 74, 29, 54 + B)
    paint(im, arch, TS_DD)
    leaf = ell(cx, 74.7, 6, 5) | rect(16, 75, 27, 54 + B)
    paint(im, leaf, PU)
    paint(im, {(x, y) for x, y in leaf if x == 16}, PU_L)
    paint(im, {(x, y) for x, y in leaf if x in (19, 24)}, PU_D)               # planks
    paint(im, {(x, y) for x, y in leaf if x == 27}, PU_D)
    for y in (77, 82):                                                         # iron straps
        paint(im, {(x, yy) for x, yy in leaf if yy == y}, STEEL_D)
        paint(im, {(x, yy) for x, yy in leaf if yy == y and x < 19}, STEEL)
    paint(im, {(25, 79)}, GOLD_L)                                             # the handle
    im.put(25, 80, GOLD_D)
    for x, y in ((14, 73), (29, 73), (15, 69), (28, 69), (21, 67), (22, 67)):   # the arch's stones
        im.put(x, y, TS_L if x < cx else TS_D)
    paint(im, rect(12, 55 + B, 31, 55 + B), STONE_L)                           # the doorstep
    paint(im, rect(12, 56 + B, 31, 56 + B), STONE)
    _hat(im, snow, cx - .5)
    return outline(im)
