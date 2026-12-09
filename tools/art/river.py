"""The River: a river running down through the land, an open shore on its west side and woods on its east.

Draws assets/river/*.png and writes js/data/river.js. It is built like the Lake (lake.py) and with the
outpost's tools (world.py); the page shows it with the same code (js/ui/world.js). It is larger than a
phone's screen: the view follows the character there.

The river comes in at the top and leaves at the bottom, widening into a calm pool on its way. On the west
shore stand the mill (its waterwheel turning in the river) with the chest beside it, and the way out (the
world map) at the bottom of the path. A row of stepping stones crosses to the woods on the east side,
where the trees, bushes and stones can be shaken. Fishing is done from anywhere on the bank (`bank`: the
squares of open ground at the water's edge) and from the stones.

Everything follows the season, as at the Lake. Winter: snow on the shore and the trees, thin ice along the
banks, the water open in the middle. Both are drawn here every time; the game picks one.

    python3 tools/art/build.py      # draws everything, this included
"""
import json
import math
import os
import sys

import winter
from px import Img, blend, col, lcg, sheet
from world import (CELL, DIRT, DIRT_D, DIRT_DD, DIRT_L, GRASS, LEAF, LEAF_D, LEAF_DD, LEAF_L, SAND, SAND_D, SAND_L, STONE,
                   STONE_D, STONE_DD, STONE_L, WATER, WATER_D, WATER_L, WOOD, WOOD_D, WOOD_DD, WOOD_L, bush, cast, chest,
                   crop, darken, dither, edge, ell, fit, hero_sheet, lawn, outline, over, paint, path, poly, rect, rock,
                   shade, shadow, strip, stroke)
from plaza import SNOW_D, SNOW_L, fir, forest_tile, snowfield
from lake import depth, reeds, round_tree, spread

W, H = 640, 800
VIEW = (124, 200)                       # what a screen shows of it at least: the Plaza's scale
CORE = (24, 28, W - 24, H - 28)         # every place is in here
FLOOR = (20, 30, W - 20, H - 24)        # the character's feet stay inside this box
LAND = ((16, 22), (W - 16, 22), (W - 12, 200), (W - 14, 520), (W - 16, H - 18), (W // 2, H - 14), (16, H - 18), (12, 520), (14, 200))
# the river's middle, from where it comes in at the top to where it leaves at the bottom, and how wide it is
RIVER = ((300, -24), (310, 60), (298, 150), (278, 240), (284, 330), (304, 420), (298, 500), (280, 580), (292, 660), (312, 730), (304, 830))
HALF = 28                               # half its width
POOL = (318, 610, 58, 34)               # where it widens into a calm pool: middle and radii
FORD_Y = 430                            # the stepping stones' row, across the river
STONES = 6                              # how many stones
SPAWN = (122, 744)
MAT_AT = (110, 762)                     # where the way out lies, on the path at the bottom (its top left)
MILL_Y = 182                            # the mill's top (it stands on the bank, its waterwheel in the river)
WHEEL = 36                              # the waterwheel's frames' size
SUNK = 9                                # how much of the wheel is under the water
CHEST_AT = (132, 214)
# the farm fields north of the mill, by the river (for later use): x0, y0, x1, y1, what grows
FIELDS = ((112, 44, 180, 96, 'wheat'), (192, 44, 252, 96, 'cabbage'), (112, 108, 180, 152, 'carrot'), (192, 108, 246, 152, 'soil'))
FENCE = (104, 36, 258, 160)             # round the fields, open at the bottom middle
SCARECROW = (183, 100)                  # its foot, between the fields
# the paths: from the way out up the shore to the mill, a branch to the stepping stones and one to the fields
PATH = ((122, 800), (124, 740), (140, 680), (150, 600), (160, 520), (176, 440), (190, 360), (200, 300), (210, 256), (216, 244))
TO_FIELDS = ((200, 300), (186, 240), (182, 196), (182, 162))
TO_FORD = ((176, 436), (220, 432), (264, 430))
WOOD_PATH = ((340, 430), (380, 420), (430, 400), (480, 380), (530, 360), (580, 372))
WOOD_PATH2 = ((380, 420), (400, 480), (420, 560), (460, 620), (520, 660), (570, 700))
WOOD_PATH3 = ((430, 400), (440, 330), (452, 250), (472, 170), (500, 110))
CLEARINGS = ((530, 352, 34, 22), (568, 690, 38, 26), (500, 104, 30, 20), (424, 562, 26, 18))   # open ground in the woods (for what comes later)
FLOW_STEP = 8                           # the current's lanes: a point every this many pixels down
UNDER = {'map'}                         # a place that lies on the ground: walkers are drawn over it
FRAMES = {'wheel': (4, 180)}            # the waterwheel turns
REED_BEDS = ((262, 560, (9, 12, 8, 11)), (268, 640, (8, 10, 12)), (250, 330, (10, 8, 11)), (344, 260, (9, 11, 8)), (372, 640, (8, 12, 9, 10)),
             (270, 120, (9, 12, 10)), (332, 520, (10, 8, 12)), (346, 740, (8, 11, 9)))
BANK_ROCKS = ((262, 470, 1), (342, 360, 2), (342, 470, 3), (258, 600, 4))
FLOWERS = ('#ff6a7a', '#ffd34d', '#ffffff', '#c58aff', '#ff9a3c')
FRONT_FIRS = tuple((x, H - 1 - (i % 2) * 2, 26 + (i * 5) % 5) for i, x in enumerate(range(22, W - 18, 17)) if not 96 <= x <= 150 and not 270 <= x <= 344)


# ------------------------------------------------------------------ the shapes
def mid_x(y):
    """Where the river's middle is at height y."""
    pts = RIVER
    for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
        if y0 <= y <= y1:
            t = (y - y0) / (y1 - y0)
            t = t * t * (3 - 2 * t)
            return x0 + (x1 - x0) * t
    return pts[-1][0]


def half_at(y):
    return HALF + 2.5 * math.sin(y * .07 + 1.3) + 1.5 * math.sin(y * .19)


_WATER = None


def water_set():
    global _WATER
    if _WATER is None:
        out = set()
        for y in range(-4, H + 4):
            cx, half = mid_x(y), half_at(y)
            for x in range(int(cx - half - 1), int(cx + half + 2)):
                if abs(x + .5 - cx) <= half:
                    out.add((x, y))
        cx, cy, rx, ry = POOL
        out |= ell(cx, cy, rx, ry)
        _WATER = frozenset((x, y) for x, y in out if 0 <= x < W and 0 <= y < H)
    return _WATER


def west_edge(y0, y1):
    """The west bank's water's edge between two heights: its smallest x."""
    return min(x for x, y in water_set() if y0 <= y <= y1)


EDGE = west_edge(MILL_Y + 18, MILL_Y + 44)
MILL_AT = (EDGE - 58, MILL_Y)           # the mill's top left: its east wall at the water
WHEEL_AT = (EDGE - 2, MILL_Y + 12)      # the waterwheel's top left: out in the river on its axle, its foot under the water
FORD = (west_edge(FORD_Y - 5, FORD_Y + 5) - 6, max(x for x, y in water_set() if abs(y - FORD_Y) <= 5) + 6)
PLACES = (
    # id, name, sprite, top left, where the character stands to use it, which way they face
    ('mill', 'Mill', 'mill', MILL_AT, (MILL_AT[0] + 27, MILL_Y + 60), 'up'),
    ('chest', 'Chest', 'chest', CHEST_AT, (CHEST_AT[0] + 14, CHEST_AT[1] + 32), 'up'),
    ('map', 'Way out', 'exitmat', MAT_AT, (MAT_AT[0] + 12, MAT_AT[1] + 8), 'down'),
)


def is_east(x, y):
    return x > mid_x(y)


def ford():
    """Where feet may cross: the row of stepping stones."""
    return rect(FORD[0], FORD_Y - 5, FORD[1], FORD_Y + 5)


def stone_spots():
    return [(int(FORD[0] + 10 + i * (FORD[1] - FORD[0] - 20) / (STONES - 1)), FORD_Y + (1 if i % 2 else -1)) for i in range(STONES)]


def clearings():
    out = set()
    for cx, cy, rx, ry in CLEARINGS:
        out |= ell(cx, cy, rx, ry)
    return out


def fields_set():
    x0, y0, x1, y1 = FENCE
    return rect(x0 - 6, y0 - 6, x1 + 6, y1 + 22)


def mill_set():
    return rect(MILL_AT[0] - 10, MILL_Y - 4, MILL_AT[0] + 66, MILL_Y + 70) | rect(CHEST_AT[0] - 8, CHEST_AT[1] - 6, CHEST_AT[0] + 36, CHEST_AT[1] + 40)


_WOODS = None


def woods_trees():
    """Where the woods' trees stand (x, foot y, kind): a jittered grid, clear of the river, the paths and the clearings."""
    global _WOODS
    if _WOODS is not None:
        return _WOODS
    rnd = lcg(91)
    near_water = set(spread(water_set(), 16))
    ways = stroke(WOOD_PATH, 12) | stroke(WOOD_PATH2, 12) | stroke(WOOD_PATH3, 12) | clearings()
    out = []
    for gy in range(52, H - 40, 24):
        for gx in range(300, W - 24, 23):
            x = int(gx + (next(rnd) - .5) * 14 + (11 if (gy // 24) % 2 else 0))
            y = int(gy + (next(rnd) - .5) * 10)
            if x > W - 30 or (x, y) in near_water or any((x + dx, y + dy) in ways for dx in (-8, 0, 8) for dy in (-6, 0)):
                continue
            if not is_east(x - 30, y):
                continue
            out.append((x, y, int(next(rnd) * 10)))
    _WOODS = out
    return out


def woods_bushes():
    rnd = lcg(44)
    trees = woods_trees()
    wet, clear = set(spread(water_set(), 10)), clearings()
    out = []
    for i in range(300):
        x, y = int(340 + next(rnd) * 270), int(60 + next(rnd) * 680)
        if all(math.hypot(x - tx, y - ty) > 16 for tx, ty, _ in trees) and all(math.hypot(x - bx, y - by) > 30 for bx, by, _ in out) \
                and (x, y) not in wet and (x, y) not in clear and is_east(x - 30, y):
            out.append((x, y, 1 + i % 5))
        if len(out) >= 14:
            break
    return out


_SHORE = None


def shore_green():
    """The west shore's trees and bushes (x, foot y, kind, 'tree' or 'bush'): along its edge and here and there, clear of the
    paths, the fields, the mill and the water."""
    global _SHORE
    if _SHORE is not None:
        return _SHORE
    rnd = lcg(63)
    wet = set(spread(water_set(), 14))
    ways = stroke(PATH, 16) | stroke(TO_FORD, 14) | stroke(TO_FIELDS, 14) | fields_set() | mill_set() | rect(MAT_AT[0] - 20, MAT_AT[1] - 40, MAT_AT[0] + 44, H)
    out = []
    for i in range(900):
        x, y = int(30 + next(rnd) * 230), int(60 + next(rnd) * 700)
        edge_ = x < 60
        if (x, y) in wet or (x, y) in ways or is_east(x + 20, y):
            continue
        if any(math.hypot(x - ox, y - oy) < (26 if edge_ else 46) for ox, oy, _, _ in out):
            continue
        kind = 'tree' if edge_ or next(rnd) < .55 else 'bush'
        out.append((x, y, int(next(rnd) * 5), kind))
    _SHORE = out
    return out


# ------------------------------------------------------------------ the ground
def land(snow):
    """The ground and the layer that goes over the walkers, in one season. Returns them, the tile, and the path."""
    tile = forest_tile(snow)
    g = Img(W, H)
    for y in range(H):
        for x in range(W):
            g.p[y][x] = tile.p[y % 32][x % 32]
    front = Img(W, H)
    meadow = poly(LAND)
    if snow:
        snowfield(g, meadow, 23)
    else:
        lawn(g, meadow, 37)
        # the woods' floor: darker, with fallen leaves
        floor = {(x, y) for x, y in meadow if is_east(x - 20, y)}
        darken(g, floor, .14, '#123a2a')
        rnd = lcg(12)
        for x, y in sorted(floor):
            v = next(rnd)
            if v < .025:
                g.put(x, y, '#b8862f' if v < .012 else '#8a5a2a')
    near = {(x, y) for x, y in meadow if any((x + dx, y + dy) not in meadow for dx, dy in ((-7, 0), (7, 0), (0, 7), (0, -7), (-5, -5), (5, -5), (-5, 5), (5, 5)))}
    darken(g, near, .16, '#2c4a52' if snow else '#123a2a')

    water = water_set()
    out = spread(water, 4)
    # the bank: mud along the water, a little gravel
    if snow:
        paint(g, {p for p, k in out.items() if k == 1}, SNOW_D)
        dither(g, {p for p, k in out.items() if k == 2}, SNOW_D)
    else:
        paint(g, {p for p, k in out.items() if k == 1}, DIRT_D)
        dither(g, {p for p, k in out.items() if k == 2}, DIRT_D)
        rnd = lcg(19)
        for p, k in sorted(out.items()):
            if k == 3 and next(rnd) < .12:
                g.put(*p, STONE_L if next(rnd) < .5 else STONE)

    # the water: shallow at the banks, deeper in the middle; it runs down, so its lines run down too
    deep = depth(water)
    cold = (lambda c: blend(c, '#5b7f9a', .28)) if snow else (lambda c: col(c))
    DEEP, DEEPER = blend(WATER, WATER_D, .6), blend(WATER_D, '#1d5a84', .45)
    SHALLOW = blend(WATER, WATER_L, .3)
    for (x, y), d in deep.items():
        n = d + 2.5 * math.sin(y * .09 + x * .03) + 1.5 * math.sin(y * .23 - x * .05 + 1)
        if d <= 3 or (d == 4 and (x + y) % 2 == 0):
            c = SHALLOW
        elif n < 11 or (n < 13 and (x + y) % 2):
            c = WATER
        elif n < 20 or (n < 22 and (x + y) % 2):
            c = DEEP
        else:
            c = DEEPER
        g.p[y][x] = cold(c)
    rnd = lcg(83)
    for _ in range(420):                                                 # the surface: little crests across the current (they move: riverlife.js)
        x, y = int(next(rnd) * W), int(next(rnd) * H)
        n = 2 + int(next(rnd) * 3)
        if all((x + i, y) in water and (x + i, y + 1) in water and deep[(x + i, y)] > 4 for i in range(n + 1)):
            paint(g, rect(x, y, x + n, y), cold(blend(WATER_L, WATER, .25)) if deep[(x, y)] < 14 else cold(blend(WATER_L, WATER, .5)))
            paint(g, rect(x + 1, y + 1, x + n + 1, y + 1), cold(blend(WATER, WATER_D, .5)))
    if snow:                                                             # thin ice along the banks
        for (x, y), d in deep.items():
            lip = 3 + 1.5 * math.sin(x * .13 + y * .05) + math.sin(x * .37 + y * .21)
            if d <= lip:
                g.put(x, y, winter.ICE_L if d <= 1 else winter.ICE if d < lip - 1 else winter.ICE_D)
            elif d <= lip + 1 and (x + y) % 2 == 0:
                g.put(x, y, winter.ICE_D)
    for x, y, tall in REED_BEDS:
        reeds(g, x, y, tall, snow)

    # the stepping stones, a little shadow of water round each
    for i, (sx, sy) in enumerate(stone_spots()):
        st = ell(sx, sy, 6.5, 4.5)
        darken(g, {(x + 1, y + 2) for x, y in st}, .35)
        shade(g, st, STONE, SNOW_L if snow else STONE_L, STONE_D, 1, 1)
        if not snow:
            paint(g, {(sx - 7, sy + 3), (sx - 6, sy + 4), (sx + 7, sy + 3), (sx + 8, sy + 4)}, WATER_L)
        else:
            paint(g, {(x, y) for x, y in st if y <= sy - 2}, SNOW_L)

    # the waterwheel's foot: white water churned up where it dips into the river
    wx, wy = WHEEL_AT
    churn = {(x, y) for x in range(wx + 6, wx + WHEEL - 4) for y in range(wy + WHEEL - SUNK, wy + WHEEL - SUNK + 3) if (x, y) in water}
    darken(g, churn, .2)
    for x, y in churn:
        if (x * 3 + y * 5) % 5 == 0:
            g.put(x, y, '#e2f6ff')
    paint(g, rect(wx + WHEEL // 2 + 4, wy + WHEEL // 2, wx + WHEEL // 2 + 5, wy + WHEEL - SUNK + 1), WOOD_DD)   # its post, down into the water

    fields(g, snow)
    if not snow:
        flowers(g, meadow - water)

    # the paths
    way = (stroke(PATH, 6.2) | stroke(TO_FORD + ((FORD[0] + 4, FORD_Y),), 5.2) | stroke(TO_FIELDS, 4.4)) & meadow
    way |= (stroke(((FORD[1] - 4, FORD_Y),) + WOOD_PATH, 5.2) | stroke(WOOD_PATH2, 4.4) | stroke(WOOD_PATH3, 4.4)) & meadow
    way |= rect(MAT_AT[0] + 4, MAT_AT[1] + 4, MAT_AT[0] + 20, H - 1) & meadow
    way -= water
    way -= fields_inside()
    for cx, cy, rx, ry in CLEARINGS:                                     # the clearings: bare, trodden earth
        way |= ell(cx, cy, rx * .7, ry * .7) & meadow
    if snow:
        trodden = Img(W, H)
        path(trodden, way, 14)
        trodden = winter.recolour(trodden, grass=False, leaves=False, water=False)
        for x, y in way:
            g.p[y][x] = trodden.p[y][x]
    else:
        path(g, way, 14)

    for x, y, tall in FRONT_FIRS:
        im = fir(900 + x, tall, snow)
        front.paste(im, x - im.w // 2, y - im.h)
    return g, front, tile, way


def fields_inside():
    out = set()
    for x0, y0, x1, y1, _ in FIELDS:
        out |= rect(x0, y0, x1, y1)
    return out


def fence_line():
    """The fence round the fields: its rails, open at the bottom middle (the gate)."""
    x0, y0, x1, y1 = FENCE
    ring = rect(x0, y0, x1, y1) - rect(x0 + 2, y0 + 2, x1 - 2, y1 - 2)
    gate = rect(174, y1 - 2, 192, y1)
    return ring - gate


def fields(g, snow):
    """The farm fields: furrows, and what grows in each; a wooden fence round them all."""
    soil, soil_d, soil_dd = ('#9a6a3e', '#7a5030', '#5a3820') if not snow else (winter.SNOW, winter.SNOW_D, winter.SNOW_DD)
    for x0, y0, x1, y1, crop_ in FIELDS:
        box = rect(x0, y0, x1, y1)
        paint(g, box, soil)
        for y in range(y0 + 1, y1, 4):                                   # the furrows
            paint(g, rect(x0, y, x1, y), soil_d)
            paint(g, {(x, y + 1) for x in range(x0, x1 + 1) if x % 3 == 0}, soil_dd)
        paint(g, edge(box, 0, -1) | edge(box, -1, 0), soil_dd)
        if snow:                                                         # under snow: only stubble shows
            for y in range(y0 + 3, y1, 4):
                paint(g, {(x, y) for x in range(x0 + 1, x1, 3)}, '#c8b080' if crop_ == 'wheat' else '#6a8a5a' if crop_ != 'soil' else soil_d)
            continue
        if crop_ == 'wheat':
            for y in range(y0 + 4, y1 + 1, 4):
                for x in range(x0 + 1, x1, 2):
                    paint(g, {(x, y - 1), (x, y - 2)}, '#d9a52c' if (x + y) % 3 else '#c08a20')
                    g.put(x, y - 3, '#ffe08a')
        elif crop_ == 'cabbage':
            for y in range(y0 + 3, y1, 8):
                for x in range(x0 + 3, x1 - 1, 7):
                    xx = x + (3 if (y // 8) % 2 else 0)
                    shade(g, ell(xx, y, 2.6, 2.2), '#7cc35f', '#a8e07a', '#3f8540', 1, 1)
        elif crop_ == 'carrot':
            for y in range(y0 + 3, y1, 4):
                for x in range(x0 + 2, x1, 4):
                    paint(g, {(x, y - 1), (x - 1, y - 2), (x + 1, y - 2)}, '#5fb04e')
                    g.put(x, y, '#ff8a2a')
    # the fence: rails with a post every few pixels
    wood_, wood_d = (WOOD_L, WOOD_D)
    for x, y in fence_line():
        g.put(x, y, wood_ if (x + y) % 2 else wood_d)
    x0, y0, x1, y1 = FENCE
    for x in range(x0, x1 + 1, 8):
        for y in (y0, y1):
            if (x, y) in fence_line():
                paint(g, rect(x, y - 2, x + 1, y + 1), WOOD_DD)
                g.put(x, y - 2, SNOW_L if snow else WOOD_L)
    for y in range(y0, y1 + 1, 8):
        for x in (x0, x1):
            paint(g, rect(x, y - 1, x + 1, y + 1), WOOD_DD)


def flowers(g, ground):
    """Little clusters of wild flowers on the west shore, clear of the paths and the fields."""
    rnd = lcg(29)
    keep = stroke(PATH, 9) | stroke(TO_FIELDS, 8) | stroke(TO_FORD, 8) | fields_set() | mill_set()
    for _ in range(70):
        cx, cy = int(28 + next(rnd) * 230), int(40 + next(rnd) * 720)
        if (cx, cy) in keep or is_east(cx + 26, cy):
            continue
        c = FLOWERS[int(next(rnd) * len(FLOWERS))]
        for _ in range(5 + int(next(rnd) * 6)):
            x, y = cx + int((next(rnd) - .5) * 12), cy + int((next(rnd) - .5) * 7)
            if (x, y) in ground and (x, y) not in keep:
                g.put(x, y + 1, LEAF_D)
                g.put(x, y, c)


def scarecrow(snow=False):
    """A scarecrow on its post between the fields: a straw hat, a patched shirt, arms out."""
    im = Img(17, 26)
    paint(im, rect(8, 8, 8, 25), WOOD_D)
    paint(im, rect(1, 11, 15, 12), WOOD)
    paint(im, rect(5, 10, 11, 18), '#4a78c0')
    paint(im, rect(6, 14, 7, 15), '#c0503a')
    paint(im, rect(1, 13, 3, 14) | rect(13, 13, 15, 14), '#e0c060')
    paint(im, ell(8.5, 6.5, 3, 3), '#f0d8a8')
    im.put(7, 6, '#3a2416')
    im.put(10, 6, '#3a2416')
    paint(im, rect(3, 3, 13, 3), '#d9a52c')
    paint(im, rect(6, 0, 11, 2), '#e0b84a')
    out = outline(im)
    return winter.snowy(out, 2) if snow else out


# --------------------------------------------------------------------- things
def mill(snow=False):
    """The mill: a stone foot, timber walls, a red roof, a door at the front and a sack by it."""
    w, h = 56, 54
    im = Img(w, h)
    roof, roof_l, roof_d = '#b0483a', '#d0664e', '#7a2c26'
    # the roof: a steep gable
    for y in range(0, 22):
        half = 6 + y * 1.25
        for x in range(int(w / 2 - half), int(w / 2 + half) + 1):
            if 0 <= x < w:
                im.put(x, y, roof_l if x < w / 2 - half + 2 else roof_d if x > w / 2 + half - 2 else roof)
    for y in range(3, 22, 4):                                            # rows of shingles
        half = 6 + y * 1.25
        paint(im, {(x, y) for x in range(int(w / 2 - half) + 1, int(w / 2 + half)) if 0 <= x < w and x % 4 != y % 4}, roof_d)
    # the walls: timber planks over a stone foot
    paint(im, rect(4, 22, w - 5, h - 9), WOOD)
    for x in range(6, w - 5, 5):
        paint(im, rect(x, 22, x, h - 9), WOOD_D)
    paint(im, rect(4, 22, w - 5, 23), WOOD_DD)
    foot = rect(2, h - 9, w - 3, h - 1)
    paint(im, foot, STONE)
    for x0 in range(2, w - 3, 7):
        paint(im, rect(x0, h - 9, x0, h - 1), STONE_D)
    paint(im, rect(2, h - 5, w - 3, h - 5), STONE_D)
    paint(im, rect(2, h - 9, w - 3, h - 9), STONE_L)
    # the door and a window under the gable
    paint(im, rect(22, h - 22, 33, h - 2), WOOD_DD)
    paint(im, rect(23, h - 21, 32, h - 2), '#6a4024')
    im.put(31, h - 12, '#ffd76b')
    paint(im, rect(24, 10, 31, 17), '#3a2416')
    paint(im, rect(25, 11, 30, 16), '#ffe9a0')
    paint(im, rect(27, 11, 28, 16) | rect(25, 13, 30, 14), '#3a2416')
    # a flour sack by the door
    paint(im, ell(40, h - 5, 4, 4), '#efe3c4')
    im.put(40, h - 9, '#b8a070')
    out = outline(im)
    return winter.snowy(out, 3) if snow else out


def wheel(snow=False):
    """The waterwheel turning, a strip of frames: on an axle out of the mill's wall, a rim with paddles and spokes,
    its foot (SUNK pixels) under the water, white water breaking where the paddles go in."""
    frames = []
    r = WHEEL / 2 - 3
    c = WHEEL / 2 - .5
    for f in range(FRAMES['wheel'][0]):
        im = Img(WHEEL, WHEEL)
        a0 = f * math.pi / 2 / FRAMES['wheel'][0]
        ring = {(x, y) for x in range(WHEEL) for y in range(WHEEL) if r - 2.2 <= math.hypot(x - c, y - c) <= r}
        paint(im, ring, WOOD)
        for k in range(8):                                               # the paddles
            a = a0 + k * math.pi / 4
            for t in range(0, 5):
                x, y = c + math.cos(a) * (r + t * .6 - 1), c + math.sin(a) * (r + t * .6 - 1)
                paint(im, {(int(round(x)), int(round(y))), (int(round(x + math.sin(a))), int(round(y - math.cos(a))))}, WOOD_L if k % 2 else WOOD)
        for k in range(4):                                               # the spokes
            a = a0 + k * math.pi / 4 * 2 + math.pi / 4
            for t in range(int(r)):
                im.put(int(round(c + math.cos(a) * t)), int(round(c + math.sin(a) * t)), WOOD_D)
                im.put(int(round(c - math.cos(a) * t)), int(round(c - math.sin(a) * t)), WOOD_D)
        paint(im, rect(0, int(c) - 1, int(c), int(c) + 1), WOOD_DD)        # the axle, out of the mill's wall to the hub
        paint(im, rect(0, int(c) - 1, int(c), int(c) - 1), WOOD_D)
        paint(im, ell(c + .5, c + .5, 3), STONE_D)
        paint(im, ell(c + .5, c + .5, 1.6), STONE_L)
        im = outline(im)
        cut = WHEEL - SUNK                                               # under the water: gone, a line of white where it goes in
        for y in range(cut, WHEEL):
            for x in range(WHEEL):
                im.clear(x, y)
        for x in range(2, WHEEL - 2):
            if im.get(x, cut - 1)[3] or (x + f) % 2:
                im.put(x, cut - 1 + (x + f) % 2, '#e2f6ff' if (x + f) % 3 else '#a8dcf0')
        frames.append(winter.snowy(im, 1) if snow else im)
    return strip(frames)


def exitmat(ground, snow):
    """The way out: the path itself, a few stones round it and an arrow cut in it, pointing out (as the Lake's)."""
    ax, ay = MAT_AT
    im = crop(ground, ax, ay, ax + 23, ay + 11)
    cut, lit, rim = (winter.SNOW_DD, SNOW_L, SNOW_D) if snow else (DIRT_DD, DIRT_L, DIRT_D)
    dither(im, rect(0, 0, 23, 11) - rect(1, 1, 22, 10), rim)
    arrow = rect(11, 1, 12, 5) | {(x, y) for y, (a, b) in enumerate(((7, 16), (8, 15), (9, 14), (10, 13), (11, 12)), 5) for x in range(a, b + 1)}
    for x, y in arrow:
        if (x, y + 1) not in arrow:
            im.put(x, y + 1, lit)
    paint(im, arrow, cut)
    for x, y in ((0, 0), (22, 0), (0, 10), (22, 10)):
        paint(im, rect(x, y, x + 1, y + 1), STONE)
        im.put(x, y, SNOW_L if snow else STONE_L)
        im.put(x + 1, y + 1, STONE_D)
    return im


def tree(kind, snow):
    """One of ten trees (pictures shared by all that look alike): 0-4 round ones, 5-9 firs."""
    return fir(1500 + kind * 37, 28 + kind % 4 * 3, snow) if kind >= 5 else round_tree(kind % 5, snow)


# ------------------------------------------------------------- putting it down
def placed(row, img):
    pid, name, sprite, at, spot, face = row
    frames, ms = FRAMES.get(sprite.split('-')[0], (1, 0))
    if frames == 1:
        img, at = fit(img, at)
    wide = img.w // frames
    top = next(y for y, r in enumerate(img.p) if any(c[3] for c in r))
    p = {'name': name, 'sprite': sprite, 'img': img, 'at': at, 'size': (wide, img.h), 'base': at[1] if pid in UNDER else at[1] + img.h - 1, 'spot': spot,
         'face': face, 'label': (at[0] + wide // 2, at[1] + top - 1)}
    if frames > 1:
        p.update(frames=frames, ms=ms)
    return p


def scene(snow, ground, way=frozenset()):
    """One season's places and props. In winter every picture has a name of its own ('<name>-winter')."""
    tag = '-winter' if snow else ''
    cold = (lambda im: winter.snowy(im, 2)) if snow else (lambda im: im)
    draw = {'mill': lambda: mill(snow), 'chest': lambda: cold(chest()), 'exitmat': lambda: exitmat(ground, snow)}
    places = {}
    for row in PLACES:
        pid, name, sprite, at, spot, face = row
        places[pid] = placed((pid, name, sprite + tag, at, spot, face), draw[sprite]())
    places['chest'].update(open=f'chest-open{tag}', open_img=cold(chest(True)))
    props = []

    def prop(sprite, img, at, shake=None, frames=None):
        if sprite.startswith(('tree-', 'bush-')):                        # nothing grows on a path
            cx, base = at[0] + img.w // 2, at[1] + img.h - 1
            if any((cx + dx, base + dy) in way for dx in range(-7, 8) for dy in range(-4, 3)):
                return
        if frames:
            props.append({'sprite': sprite + tag, 'img': img, 'at': at, 'size': (img.w // frames[0], img.h), 'base': at[1] + img.h - 1, 'frames': frames[0], 'ms': frames[1]})
            return
        img, at = fit(img, at)
        props.append({'sprite': sprite + tag, 'img': img, 'at': at, 'size': (img.w, img.h), 'base': at[1] + img.h - 1, **({'shake': shake} if shake else {})})

    prop('wheel', wheel(snow), WHEEL_AT, frames=FRAMES['wheel'])
    for x, y, kind, what in shore_green():
        if what == 'tree':
            k = kind if (x + y) % 3 else 5 + kind
            im = tree(k, snow)
            prop(f'tree-{k}', im, (x - im.w // 2, y - im.h + 1), 'tree')
        else:
            im = cold(bush(1 + kind))
            prop(f'bush-{1 + kind}', im, (x - im.w // 2, y - im.h + 1), 'bush')
    for x, y, kind in woods_trees():
        im = tree(kind, snow)
        prop(f'tree-{kind}', im, (x - im.w // 2, y - im.h + 1), 'tree' if kind < 5 else None)
    for x, y, seed in woods_bushes():
        im = cold(bush(seed))
        prop(f'bush-{seed}', im, (x - im.w // 2, y - im.h + 1), 'bush')
    sc = scarecrow(snow)
    prop('scarecrow', sc, (SCARECROW[0] - sc.w // 2, SCARECROW[1] - sc.h + 1))
    for x, y, seed in BANK_ROCKS:
        im = cold(rock(seed))
        prop(f'rock-{seed}', im, (x - im.w // 2, y - im.h + 1), 'rock')
    return places, props


def shadows(g, places, props):
    """What stands on the ground throws a little shadow on it."""
    for p in list(places.values()) + props:
        if p['sprite'].startswith(('exitmat', 'wheel', 'rock-')):
            continue
        w = p['size'][0]
        if p['sprite'].startswith('tree-'):
            w = 14
        cast(g, p['at'][0] + p['size'][0] / 2 + 1.5, p['base'] + .5, w / 2 + 1, 2.4, .24)


def solid_feet(places, props):
    solid = set()
    for pid, p in places.items():
        if pid in UNDER:
            continue
        solid |= rect(p['at'][0] + 1, p['base'] - 6, p['at'][0] + p['size'][0] - 2, p['base'])
    for p in props:
        if p['sprite'].startswith('wheel'):
            continue
        if p['sprite'].startswith('tree-'):
            cx = p['at'][0] + p['size'][0] // 2
            solid |= rect(cx - 4, p['base'] - 3, cx + 4, p['base'])
        else:
            solid |= rect(p['at'][0] + 1, p['base'] - 4, p['at'][0] + p['size'][0] - 2, p['base'])
    return solid


def walkable():
    """Where feet may be: the land (not the water, nor right at its edge), and the stepping stones."""
    meadow = poly(LAND)
    inner = {(x, y) for x, y in meadow if all((x + dx, y + dy) in meadow for dx, dy in ((-10, 0), (10, 0), (0, 8), (0, -8)))}
    wet = set(spread(water_set(), 4))
    return ((inner - wet) | ford()) - {(x + dx, y + dy) for x, y in fence_line() for dx in (-1, 0, 1) for dy in (-1, 0, 1)}


def walk_rows(places, props):
    ground = walkable()
    solid = solid_feet(places, props)
    fx0, fy0, fx1, fy1 = FLOOR
    rows = []
    for cy in range(H // CELL):
        row = ''
        for cx in range(W // CELL):
            x0, y0 = cx * CELL, cy * CELL
            box = rect(x0 - 2, y0, x0 + CELL + 1, y0 + CELL - 1)
            ok = x0 - 2 >= fx0 and x0 + CELL + 1 <= fx1 and y0 >= fy0 and y0 + CELL - 1 <= fy1 and box <= ground and not (box & solid)
            row += '1' if ok else '0'
        rows.append(row)
    return rows


def bank_cells(rows):
    """The squares one can fish from: open ground with the water close in front (on the bank, or on the stones)."""
    water = water_set()
    near = {p for p, k in spread(water, 9).items() if k > 0}
    out = []
    for cy, row in enumerate(rows):
        for cx, c in enumerate(row):
            if c == '1' and (cx * CELL + CELL // 2, cy * CELL + CELL // 2) in near | ford():
                out.append([cx * CELL + CELL // 2, cy * CELL + CELL // 2])
    return out


def check_layout(rows, places, front):
    def is_open(x, y):
        return 0 <= y // CELL < len(rows) and 0 <= x // CELL < len(rows[0]) and rows[y // CELL][x // CELL] == '1'

    def hidden(x, y):
        return any(front.get(px_, py_)[3] for px_ in range(x - 8, x + 8) for py_ in range(y - 21, y + 1))

    if not is_open(*SPAWN) or hidden(*SPAWN):
        sys.exit(f'river: the start {SPAWN} is not on open ground in plain view')
    seen = {(SPAWN[0] // CELL, SPAWN[1] // CELL)}
    todo = list(seen)
    while todo:
        cx, cy = todo.pop()
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            q = (cx + dx, cy + dy)
            if q not in seen and is_open(q[0] * CELL, q[1] * CELL):
                seen.add(q)
                todo.append(q)
    east = [(cx, cy) for cx, cy in seen if is_east(cx * CELL - 30, cy * CELL)]
    if len(east) < 200:
        sys.exit('river: the woods across the stepping stones cannot be walked to')
    x0, y0, x1, y1 = CORE
    ids = list(places)
    for pid in ids:
        p = places[pid]
        sx, sy = p['spot']
        if not is_open(sx, sy) or (sx // CELL, sy // CELL) not in seen:
            sys.exit(f'river: {pid} is used from {p["spot"]}, which cannot be walked to')
        if hidden(sx, sy):
            sys.exit(f'river: a tree top would cover the character standing at {pid}')
        if sy < p['base'] - 2:
            sys.exit(f'river: {pid} would be used from behind')
        corners = (p['spot'], p['label'], p['at'], (p['at'][0] + p['size'][0], p['at'][1] + p['size'][1]))
        if not all(x0 - 2 <= x <= x1 + 2 and y0 - 12 <= y <= y1 + 4 for x, y in corners):
            sys.exit(f'river: {pid} does not fit inside the core {CORE}: {corners}')
    return seen


HEADER = """\
// The River: a river running down through the land, an open shore on its west side and woods on its east,
// stepping stones between them. It is read like the Lake (js/data/lake.js): `dir`, `view` (the view
// follows the character), and `seasons` (by the date: js/game/season.js), each with its own ground, top
// layer, tile, places and props. The places: `mill` (the River's fishing shop), `chest` (the outpost's
// chest) and `map` (the way out, at the bottom of the path: it opens the world map). `bank`: the middles of
// the squares one can fish from, anywhere along the water and on the stepping stones. `flow`: the lanes the
// current runs down (js/ui/riverlife.js), a point every `step` pixels; the calm `pool` (middle, radii), the
// stepping `stones` and the waterwheel's foot (`wheel`), where the water breaks white.
//
// Written by tools/art/build.py (tools/art/river.py), which also draws the pictures: change it there.
"""


def _flat(value):
    return json.dumps(value, separators=(', ', ': '))


def _place(p):
    entry = {'name': p['name'], 'sprite': p['sprite'], 'at': list(p['at']), 'size': list(p['size']), 'base': p['base'],
             'spot': list(p['spot']), 'face': p['face'], 'label': list(p['label'])}
    if 'frames' in p:
        entry.update(frames=p['frames'], ms=p['ms'])
    if p.get('open'):
        entry['open'] = p['open']
    return entry


def _prop(p):
    entry = {'sprite': p['sprite'], 'at': list(p['at']), 'size': list(p['size']), 'base': p['base']}
    if p.get('shake'):
        entry['shake'] = p['shake']
    if 'frames' in p:
        entry.update(frames=p['frames'], ms=p['ms'])
    return entry


def compose(ground, front, places, props, hero, shade_):
    """The whole scene to look at, with a character at the start."""
    out = ground.copy()
    todo = [(p['base'], i, p['img'], p['at'], p.get('frames', 1)) for i, p in enumerate(list(places.values()) + list(props))]
    todo.append((SPAWN[1], len(todo), crop(hero, 0, 0, 15, 21), (SPAWN[0] - 8, SPAWN[1] - 21), 'hero'))
    sx, sy = stone_spots()[2]
    todo.append((sy + 4, len(todo), crop(hero, 0, 0, 15, 21), (sx - 8, sy + 4 - 21), 'hero'))
    for _, _, img, at, frames in sorted(todo, key=lambda t: t[:2]):
        if frames == 'hero':
            over(out, shade_, at[0] + 2, at[1] + 22 + 2 - shade_.h, .45)
        elif frames > 1:
            img = crop(img, 0, 0, img.w // frames - 1, img.h - 1)
        out.paste(img, at[0], at[1])
    out.paste(front)
    return out


def build(root, sheets):
    """Draws everything, writes js/data/river.js, and returns one line saying what was made."""
    out_dir = os.path.join(root, 'assets', 'river')
    os.makedirs(out_dir, exist_ok=True)
    hero, shade_ = hero_sheet('teal'), shadow()
    wanted, seasons, seen, rows = {}, {}, None, None
    for sid, snow in (('normal', False), ('winter', True)):
        tag = '-winter' if snow else ''
        ground, front, tile, way = land(snow)
        places, props = scene(snow, ground, way)
        shadows(ground, places, props)
        if not ground.opaque():
            sys.exit('river: the ground must be a full picture with no holes')
        rim = [(x, y) for x in range(W) for y in (0, H - 1)] + [(x, y) for y in range(H) for x in (0, W - 1)]
        wet = set(spread(water_set(), 6))                   # (the river itself runs off the top and the bottom)
        for x, y in rim:
            if (x, y) not in wet and (ground.p[y][x] != tile.p[y % 32][x % 32] or front.p[y][x][3]):
                sys.exit(f'river: something reaches the edge of the world at ({x}, {y})')
        season_rows = walk_rows(places, props)
        if rows is not None and season_rows != rows:
            sys.exit('river: the two seasons must leave the same ground to walk on')
        rows = season_rows
        seen = check_layout(rows, places, front)
        wanted[f'ground{tag}.png'], wanted[f'front{tag}.png'], wanted[f'tile{tag}.png'] = ground, front, tile
        for p in list(places.values()) + props:
            wanted[f'{p["sprite"]}.png'] = p['img']
            if p.get('open'):
                wanted[f'{p["open"]}.png'] = p['open_img']
        seasons[sid] = {'ground': f'ground{tag}', 'front': f'front{tag}', 'tile': f'tile{tag}', 'places': places, 'props': props}
        compose(ground, front, places, props, hero, shade_).save(os.path.join(sheets, f'river-{sid}.png'), 2)
    for name, img in wanted.items():
        img.save(os.path.join(out_dir, name))
    for name in os.listdir(out_dir):                        # a picture nothing uses any more
        if name.endswith('.png') and name not in wanted:
            os.remove(os.path.join(out_dir, name))

    bank = [c for c in bank_cells(rows) if (c[0] // CELL, c[1] // CELL) in seen]
    # the current's lanes (js/ui/riverlife.js): points down the water every FLOW_STEP pixels, across it from bank to bank
    flow = [[[round(mid_x(y) + k * half_at(y) * .82), y] for y in range(-FLOW_STEP, H + FLOW_STEP + 1, FLOW_STEP)] for k in (-.62, -.32, 0, .32, .62)]
    lines = ['    "dir": "river"', f'    "size": {_flat([W, H])}', f'    "core": {_flat(list(CORE))}', f'    "view": {_flat(list(VIEW))}',
             f'    "spawn": {_flat(list(SPAWN))}', f'    "cell": {CELL}',
             f'    "bank": {_flat(bank)}',
             f'    "flow": {{ "step": {FLOW_STEP}, "lanes": {_flat(flow)}, "pool": {_flat(list(POOL))}, "stones": {_flat([list(p) for p in stone_spots()])}, '
             f'"wheel": {_flat([WHEEL_AT[0] + WHEEL // 2, WHEEL_AT[1] + WHEEL - SUNK + 1])} }}',
             '    "walk": [\n' + ',\n'.join(f'        {_flat(v)}' for v in rows) + '\n    ]']
    parts = []
    for sid, s in seasons.items():
        inner = [f'            "ground": {json.dumps(s["ground"])}', f'            "front": {json.dumps(s["front"])}', f'            "tile": {json.dumps(s["tile"])}',
                 '            "places": {\n' + ',\n'.join(f'                {json.dumps(k)}: {_flat(_place(v))}' for k, v in s['places'].items()) + '\n            }',
                 '            "props": [\n' + ',\n'.join(f'                {_flat(_prop(v))}' for v in s['props']) + '\n            ]']
        parts.append(f'        {json.dumps(sid)}: {{\n' + ',\n'.join(inner) + '\n        }')
    lines.append('    "seasons": {\n' + ',\n'.join(parts) + '\n    }')
    with open(os.path.join(root, 'js', 'data', 'river.js'), 'w', encoding='utf-8', newline='\n') as f:
        f.write(HEADER + 'export const RIVER = {\n' + ',\n'.join(lines) + '\n};\n')
    return f'river {W}x{H}: {len(seasons["normal"]["places"])} places, {len(seasons["normal"]["props"])} props, {len(seen)} open squares, {len(bank)} bank squares'


if __name__ == '__main__':
    here = os.path.dirname(os.path.abspath(__file__))
    root = os.path.normpath(os.path.join(here, '..', '..'))
    os.makedirs(os.path.join(root, 'build', 'sheets'), exist_ok=True)
    print(build(root, os.path.join(root, 'build', 'sheets')))
