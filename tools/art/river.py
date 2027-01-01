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
import boardlights
import woodland
from px import Img, blend, col, lcg, sheet
from world import (CELL, DIRT, DIRT_D, DIRT_DD, DIRT_L, GRASS, LEAF, LEAF_D, LEAF_DD, LEAF_L, SAND, SAND_D, SAND_L, STONE,
                   STEEL_D, STEEL_L, STONE_D, STONE_DD, STONE_L, WATER, WATER_D, WATER_L, WOOD, WOOD_D, WOOD_DD, WOOD_L, bush, cast, chest,
                   crop, darken, dither, edge, ell, fit, hero_sheet, lawn, outline, over, paint, path, poly, rect, rock,
                   shade, shadow, strip, stroke)
from plaza import SNOW_D, SNOW_L, fir, forest_tile, snowfield
from lake import RODS, depth, fishboard, fishlog, reeds, round_tree, spread
from world import wood_pic
import lamps
import xmas
import river_props as rp
import riverups as ru
import fisherhut
import rodbench
import hollow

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
CHEST_AT = (100, 224)
# the farm fields north of the mill, by the river (for later use): x0, y0, x1, y1, what grows
FIELDS = ((112, 44, 180, 96, 'wheat'), (192, 44, 252, 96, 'cabbage'), (112, 108, 180, 152, 'carrot'), (192, 108, 246, 152, 'soil'))
FENCE = (104, 36, 258, 160)             # round the fields, open at the bottom middle
SCARECROW = (183, 100)                  # its foot, between the fields
# the paths: from the way out up the shore to the mill, a branch to the stepping stones and one to the fields
PATH = ((122, 800), (124, 740), (140, 680), (150, 600), (160, 520), (176, 440), (190, 360), (200, 300), (222, 284), (240, 270))
TO_FIELDS = ((200, 300), (146, 272), (132, 220), (150, 180), (182, 162))
TO_FORD = ((176, 436), (220, 432), (264, 430))
WOOD_PATH = ((340, 430), (380, 420), (430, 400), (480, 380), (530, 360), (580, 372))
WOOD_PATH2 = ((380, 420), (400, 480), (420, 560), (460, 620), (520, 660), (570, 700))
WOOD_PATH3 = ((430, 400), (440, 330), (452, 250), (472, 170), (500, 110))
CLEARINGS = ((530, 352, 34, 22), (568, 690, 38, 26), (500, 104, 30, 20), (424, 562, 26, 18))   # open ground in the woods
CAMPFIRE_AT = (518, 334)                # (the first clearing)
HUT_AT = (542, 660)                     # (the second)
HERON = (272, 380)                      # where the heron's feet are, in the shallows by the west bank
SHED_AT = (474, 70)                     # the woodcutter's corner, where the north path ends (the third clearing): the drying shed
FIREUP_AT = (495, 337)                  # the campfire's upgrades: its cook, on its west side (riverups.py cook; js/ui/riverups.js)
SHEDUP_AT = (442, 96)                   # the drying shed's: a sawhorse on its west side, where the clearing opens
DAM_AT = (380, 590)                     # on the bank by the calm pool (the fourth clearing and the third are still free)
RIVERLOG_AT = (204, 386)                # by the road to the stepping stones, on its north side
FISHBOARD_AT = (124, 388)               # the fishing leaderboard (the Lake's own board): across the path from the fish log
WORKSHOP_AT = (144, 216)                # the rod workshop, right of the chest
OTTERS_AT = (90, 288)                   # the otters' house, south-west of the mill
BASKET_AT = (136, 312)                  # by the otters' house, where they leave their catches
HOLLOW_AT = (186, 634)                  # the way down to Giant's Hollow (tools/art/hollow.py gate): on the shore below the calm pool
# room kept clear of the shore's trees and bushes round what stands by the mill
SHORE_THINGS = ((RIVERLOG_AT, (32, 36)), (WORKSHOP_AT, (40, 34)), (OTTERS_AT, (44, 38)), (BASKET_AT, (16, 14)))
RUN_YS = (92, 318, 506, 612, 700, 772)  # where the fish run may be, down the river's middle (js/data/river-spots.js)
DIGS = 8                                # how many places in the woods a Treasure Map may mark
FLOW_STEP = 8                           # the current's lanes: a point every this many pixels down
UNDER = {'map'}                         # a place that lies on the ground: walkers are drawn over it
FRAMES = {'wheel': (4, 180), 'smoke': (6, 220), 'campfire': (4, 160), 'fisher': (2, 700), 'beaver': (4, 200), 'lumberjack': (6, 200), 'heron': (6, 700),
          'cook': ru.COOK_FRAMES}            # the waterwheel turns; the cook idles (riverups.py)
REED_BEDS = ((262, 560, (9, 12, 8, 11)), (268, 640, (8, 10, 12)), (250, 330, (10, 8, 11)), (344, 260, (9, 11, 8)), (372, 640, (8, 12, 9, 10)),
             (270, 120, (9, 12, 10)), (332, 520, (10, 8, 12)), (346, 740, (8, 11, 9)))
BANK_ROCKS = ((262, 470, 1), (342, 360, 2), (342, 470, 3), (258, 600, 4))
FLOWERS = ('#ff6a7a', '#ffd34d', '#ffffff', '#c58aff', '#ff9a3c')
FRONT_FIRS = ()                         # (the bottom row went: the wood round the wide picture is there now)
# The River as drawn here (640 x 800) is set in a wider picture, OX east and OY down (whole tiles), the river running on
# off its top and its foot, the grass and the wood (woodland.py) round the land, to walk among and out to the edge.
OX, OY = 96, 32
WW, WH = W + 2 * OX, H + 2 * OY                   # 832 x 864
OPEN = (54, 36, WW - 54, WH - 26, 30)             # the grass round the land: west open, east the woods' floor, the trees close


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


EDGE = west_edge(MILL_Y + 50, MILL_Y + 80)
MILL_SIZE = (70, 80)                    # the mill's picture: its sign hangs off the west wall, 10 pixels out
MILL_AT = (EDGE - 66, MILL_Y)           # the mill's top left: its east wall at the water
MILL_DOOR = MILL_AT[0] + 52             # the middle of its door
MILL_BASE = MILL_Y + MILL_SIZE[1] - 1
WHEEL_AT = (EDGE - 2, MILL_BASE - (WHEEL - SUNK) - 1)   # the waterwheel's top left: out in the river on its axle, its foot under the water
FORD = (west_edge(FORD_Y - 5, FORD_Y + 5) - 6, max(x for x, y in water_set() if abs(y - FORD_Y) <= 5) + 6)
PLACES = (
    # id, name, sprite, top left, where the character stands to use it, which way they face
    ('mill', 'Mill', 'mill', MILL_AT, (MILL_DOOR, MILL_BASE + 7), 'up'),
    ('chest', 'Chest', 'chest', CHEST_AT, (CHEST_AT[0] + 14, CHEST_AT[1] + 32), 'up'),
    ('map', 'Way out', 'exitmat', MAT_AT, (MAT_AT[0] + 12, MAT_AT[1] + 8), 'down'),
    # the River's own (js/ui/screens/river.js): its fish log, the otters' basket, and in the woods' clearings the
    # old fisher's hut, the campfire and the beaver dam
    ('riverlog', 'River fish log', 'riverlog', RIVERLOG_AT, (RIVERLOG_AT[0] + 16, RIVERLOG_AT[1] + 42), 'up'),
    ('fishboard', 'Fishing leaderboard', 'fishboard', FISHBOARD_AT, (FISHBOARD_AT[0] + 14, FISHBOARD_AT[1] + 44), 'up'),
    ('workshop', 'Rod workshop', 'workshop', WORKSHOP_AT, (WORKSHOP_AT[0] + 20, WORKSHOP_AT[1] + 40), 'up'),
    ('otters', 'Otter house', 'otterhouse', OTTERS_AT, (OTTERS_AT[0] + 15, OTTERS_AT[1] + 44), 'up'),
    ('basket', 'Otter basket', 'basket', BASKET_AT, (BASKET_AT[0] + 8, BASKET_AT[1] + 20), 'up'),
    ('hut', "Old fisher's hut", 'hut', HUT_AT, (HUT_AT[0] + 22, HUT_AT[1] + 54), 'up'),
    ('campfire', 'Campfire', 'campfire', CAMPFIRE_AT, (CAMPFIRE_AT[0] + 12, CAMPFIRE_AT[1] + 32), 'up'),
    ('dam', 'Beaver dam', 'dam', DAM_AT, (DAM_AT[0] + 32, DAM_AT[1] + 38), 'up'),
    ('shed', 'Drying shed', 'shed', SHED_AT, (SHED_AT[0] + 24, SHED_AT[1] + 52), 'up'),
    # beside each, where it is upgraded (a small menu, no window): the campfire's cook (talked to from his right, on
    # our left: the hero stands beside him, not in front), and the shed's sawhorse
    ('fireup', 'Cook', 'cook', FIREUP_AT, (FIREUP_AT[0] - 11, FIREUP_AT[1] + 23), 'right'),
    ('shedup', 'Shed upgrade', 'shedup', SHEDUP_AT, (SHEDUP_AT[0] + 13, SHEDUP_AT[1] + 26), 'up'),
    # the stairs down to Giant's Hollow, the Moss Giant's valley (js/data/hollow.js): `to` it
    ('hollow', "Giant's Hollow", 'hollowgate', HOLLOW_AT, (HOLLOW_AT[0] + 23, HOLLOW_AT[1] + 44), 'up'),
)


def is_east(x, y):
    return x > mid_x(y)


def ford():
    """Where feet may cross: the row of stepping stones."""
    return rect(FORD[0], FORD_Y - 5, FORD[1], FORD_Y + 5)


def stone_spots():
    return [(int(FORD[0] + 10 + i * (FORD[1] - FORD[0] - 20) / (STONES - 1)), FORD_Y + (1 if i % 2 else -1)) for i in range(STONES)]


# what stands in the woods, room kept round it (top left, size): no tree's foot below it hides it, none behind it (the
# cook's with room on his left, where the hero stands to talk to him)
WOODS_THINGS = ((SHED_AT, (58 + 26, 44)), (CAMPFIRE_AT, (24, 24)), ((FIREUP_AT[0] - 16, FIREUP_AT[1]), (16 + 20, 23)), (SHEDUP_AT, (26, 20)),
                (HUT_AT, (52 + 20, 46)), (DAM_AT, (64 + 18, 30)))


def clearings():
    out = set()
    for cx, cy, rx, ry in CLEARINGS:
        out |= ell(cx, cy, rx, ry)
    for (x, y), (w, h) in WOODS_THINGS:
        out |= rect(x - 14, y - 4, x + w + 14, y + h + 34)
    return out


def fields_set():
    x0, y0, x1, y1 = FENCE
    return rect(x0 - 6, y0 - 6, x1 + 6, y1 + 22)


def mill_set():
    return rect(MILL_AT[0] - 34, MILL_Y - 4, MILL_AT[0] + 72, MILL_BASE + 20) | rect(CHEST_AT[0] - 8, CHEST_AT[1] - 6, CHEST_AT[0] + 36, CHEST_AT[1] + 40)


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
    for (x, y), (w, h) in SHORE_THINGS:
        ways |= rect(x - 14, y - 6, x + w + 14, y + h + 26)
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
    # (what grew where the leaderboard stands is taken away, the rest left where it was)
    bx, by = FISHBOARD_AT
    out = [t for t in out if not (bx - 16 <= t[0] <= bx + 28 + 16 and by - 4 <= t[1] <= by + 38 + 30)]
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
    keep |= rect(FISHBOARD_AT[0] - 6, FISHBOARD_AT[1] - 8, FISHBOARD_AT[0] + 34, FISHBOARD_AT[1] + 46)      # (not under the leaderboard)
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
def window(im, x, y, w=6, h=6, lit='#ffe9a0'):
    paint(im, rect(x, y, x + w - 1, y + h - 1), '#3a2416')
    paint(im, rect(x + 1, y + 1, x + w - 2, y + h - 2), lit)
    paint(im, rect(x + w // 2 - 1 + (w % 2), y + 1, x + w // 2 - 1 + (w % 2), y + h - 2) | rect(x + 1, y + h // 2 - 1, x + w - 2, y + h // 2 - 1), '#3a2416')


def mill(snow=False):
    """The mill, the River's fishing shop: two storeys. Below, timber walls with the shop counter under a striped
    awning (fish hanging over it) and the door; above, white plaster and dark beams; a blue roof with a brick
    chimney; a fish sign hanging off the west wall on an iron bracket. MILL_SIZE, its east wall at x 65."""
    w, h = 60, MILL_SIZE[1]
    im = Img(w, h)
    roof, roof_l, roof_d = '#3f6f9a', '#5a8cb8', '#2a4a6a'
    mid = (w - 1) / 2
    slope = lambda x: (abs(x - mid) - 3) / (w / 2 - 3) * 26        # the roof's edge, how far down at x
    for y in range(0, 27):
        half = 3 + y / 26 * (w / 2 - 3)
        for x in range(int(mid - half), int(mid + half) + 1):
            im.put(x, y, roof_l if x < mid - half + 2 else roof_d if x > mid + half - 2 else roof)
    for y in range(3, 27, 4):                                            # rows of slates
        half = 3 + y / 26 * (w / 2 - 3)
        paint(im, {(x, y) for x in range(int(mid - half) + 1, int(mid + half)) if x % 4 != y % 4}, roof_d)
    # the chimney: bricks standing out of the roof's east slope, a cap on top, its foot along the slope
    cx0, cx1 = 41, 46
    for x in range(cx0, cx1 + 1):
        foot = int(slope(x)) + 1
        for y in range(1, foot + 1):
            c = '#b0604a' if x == cx0 else '#7a3a2e' if x == cx1 else '#964c3c'
            if (y % 3 == 0) or (y % 6 in (1, 2) and x == cx0 + 3) or (y % 6 in (4, 5) and x == cx0 + 1):
                c = '#6a3428'
            im.put(x, y, c)
        im.put(x, foot + 1, roof_d)                                      # its shadow on the slates
    paint(im, rect(cx0 - 1, 0, cx1 + 1, 1), '#5a2c22')
    paint(im, rect(cx0 - 1, 0, cx1 + 1, 0), '#8a4a3a')
    window(im, 27, 12, 6, 7)
    # the upper floor: plaster and beams
    paint(im, rect(4, 26, w - 5, 47), '#efe6d2')
    beams = rect(4, 26, w - 5, 27) | rect(4, 46, w - 5, 47)
    for x in (4, 17, 40, w - 5):
        beams |= rect(x, 26, x + 1, 47)
    for i in range(17):
        beams |= {(6 + i * 10 // 17, 28 + i), (38 - i * 10 // 17, 28 + i)}
    paint(im, beams, '#4a2e1a')
    window(im, 24, 31, 9, 9)
    window(im, 46, 32, 6, 7)
    # the ground floor: timber, the counter under its awning on the left, the door on the right
    top = 48
    paint(im, rect(4, top, w - 5, h - 9), WOOD)
    for x in range(6, w - 5, 5):
        paint(im, rect(x, top, x, h - 9), WOOD_D)
    for x in range(5, 32):
        c = '#f2f2f2' if (x // 4) % 2 else '#d04a3a'
        paint(im, {(x, top + 1), (x, top + 2), (x, top + 3)}, c)
        if x % 4 == 2:
            im.put(x, top + 4, c)
    paint(im, rect(6, top + 5, 30, h - 10), '#3a2416')
    paint(im, rect(6, top + 13, 30, top + 14), WOOD_L)                  # the counter
    paint(im, rect(6, top + 15, 30, top + 15), WOOD_DD)
    for x, col_ in ((9, '#9ab0c0'), (15, '#c0d070'), (21, '#e0907a'), (27, '#9ab0c0')):
        im.put(x, top + 5, '#d9c9a0')
        paint(im, ell(x, top + 8, 1.6, 2.4), col_)
        paint(im, {(x - 1, top + 11), (x + 1, top + 11)}, col_)
    paint(im, rect(32, top + 4, 34, top + 7), '#ffd76b')                 # a lantern between them
    im.put(33, top + 3, '#3a2416')
    paint(im, rect(2, h - 9, w - 3, h - 1), STONE)
    for x0 in range(2, w - 3, 7):
        paint(im, rect(x0, h - 9, x0, h - 1), STONE_D)
    paint(im, rect(2, h - 9, w - 3, h - 9), STONE_L)
    # the door: as tall as a person and down to the ground through the stone foot; a beam lintel and posts,
    # planks, a little window, the handle, and a stone step before it
    paint(im, rect(36, top + 2, 49, h - 3), '#4a2e1a')                   # the frame
    paint(im, rect(35, top + 2, 50, top + 3), '#3a2416')                 # the lintel
    paint(im, rect(38, top + 4, 47, h - 3), '#7a4a28')
    for x in (40, 43, 46):
        paint(im, rect(x, top + 4, x, h - 3), '#6a3c20')
    paint(im, rect(38, top + 15, 47, top + 15), '#5a3418')               # a ledger board across
    paint(im, rect(41, top + 6, 44, top + 10), '#3a2416')
    paint(im, rect(42, top + 7, 43, top + 9), '#ffe9a0')
    paint(im, rect(46, top + 17, 46, top + 18), '#ffd76b')
    paint(im, rect(34, h - 2, 51, h - 1), STONE_L)                      # the step
    paint(im, rect(34, h - 1, 51, h - 1), STONE_D)
    out = outline(im)
    # the sign, hanging off an iron bracket on the west wall
    sign = Img(14, 11)
    paint(sign, rect(0, 2, 13, 10), WOOD_L)
    paint(sign, rect(0, 2, 13, 2) | rect(0, 10, 13, 10), WOOD_D)
    paint(sign, ell(6, 6.5, 3.5, 2), '#4fa3d6')
    paint(sign, {(10, 5), (10, 8), (11, 6), (11, 7)}, '#4fa3d6')
    sign.put(5, 6, '#1a1020')
    paint(sign, {(3, 0), (3, 1), (10, 0), (10, 1)}, '#3a3a44')
    sign = outline(sign)
    big = Img(*MILL_SIZE)
    big.paste(out, 10, 0)
    paint(big, rect(2, 30, 14, 30), '#3a3a44')
    big.paste(sign, 0, 31)
    if snow:
        big = winter.snowy(big, 3)
    return big


# ----------------------------------------------- what stands round the mill
def fish_crate(snow=False):
    """A crate of the day's catch: slats, fish heads and tails over the top."""
    im = Img(14, 11)
    shade(im, rect(0, 3, 13, 10), '#b8885a', '#d0a070', '#8a6038', 1, 1)
    paint(im, rect(0, 6, 13, 6), '#8a6038')
    for x, c in ((2, '#9ab0c0'), (6, '#e0907a'), (10, '#c0d070')):
        paint(im, ell(x + 1, 3, 2.2, 1.5), c)
        im.put(x, 3, '#1a1020')
    out = outline(im)
    return winter.snowy(out, 1) if snow else out


def sacks(snow=False):
    """Two flour sacks leaning together."""
    im = Img(16, 12)
    for cx in (5, 11):
        shade(im, ell(cx, 7, 4.5, 4.6), '#efe3c4', '#fff6e0', '#c8b48a', 1, 1)
        paint(im, rect(cx - 1, 1, cx, 3), '#c8b48a')
    paint(im, rect(4, 7, 6, 8), '#b0503a')
    out = outline(im)
    return winter.snowy(out, 2) if snow else out


def net_rack(snow=False):
    """A fishing net hung to dry between two posts, a float or two on it."""
    im = Img(26, 22)
    for x in (1, 23):
        paint(im, rect(x, 2, x + 1, 21), WOOD_D)
    paint(im, rect(0, 2, 25, 3), WOOD)
    for y in range(4, 17):
        for x in range(3, 23):
            if (x + y) % 3 == 0 or (x - y) % 3 == 0:
                if y < 16 - abs(x - 13) // 4:
                    im.put(x, y, '#d9c9a0')
    paint(im, ell(8, 8, 1.4, 1.4), '#e0483a')
    paint(im, ell(17, 11, 1.4, 1.4), '#f2f2f2')
    out = outline(im)
    return winter.snowy(out, 1) if snow else out


def rod_rack(snow=False):
    """A rack with three rods leaning in it."""
    im = Img(14, 26)
    paint(im, rect(0, 20, 13, 21), WOOD)
    paint(im, rect(0, 24, 13, 25), WOOD_D)
    paint(im, rect(1, 20, 2, 25) | rect(11, 20, 12, 25), WOOD_D)
    for i, (x, tip) in enumerate(((3, '#e0483a'), (7, '#7ff0e0'), (10, '#ffd76b'))):
        for y in range(1 + i * 2, 24):
            im.put(x + (24 - y) // 10, y, WOOD_DD if i == 1 else '#8a5a30')
        im.put(x + (24 - (1 + i * 2)) // 10, i * 2, tip)
    out = outline(im)
    return winter.snowy(out, 1) if snow else out


def flower_pot(seed, snow=False):
    im = Img(7, 8)
    paint(im, rect(1, 4, 5, 7), '#b0603a')
    paint(im, rect(1, 4, 5, 4), '#d07a4a')
    if not snow:
        paint(im, {(2, 2), (4, 1), (3, 3), (2, 3), (4, 3)}, LEAF)
        paint(im, {(2, 1), (4, 0), (3, 2)}, FLOWERS[seed % len(FLOWERS)])
    out = outline(im)
    return winter.snowy(out, 1) if snow else out


def bench(snow=False):
    im = Img(20, 9)
    paint(im, rect(0, 2, 19, 3), WOOD)
    paint(im, rect(0, 2, 19, 2), WOOD_L)
    paint(im, rect(2, 4, 3, 8) | rect(16, 4, 17, 8), WOOD_D)
    out = outline(im)
    return winter.snowy(out, 2) if snow else out


def smoke():
    """The chimney's smoke, rising and fading: a strip of frames (the same in both seasons)."""
    frames = []
    n = FRAMES['smoke'][0]
    for f in range(n):
        im = Img(12, 20)
        for k in range(3):
            t = (k + f / n) / 3                                          # how far up this puff is, 0..1
            cx, cy, r = 4 + t * 5, 18 - t * 16, 1.4 + t * 2.2
            c = blend('#f4f8fc', '#c8d4e0', t)
            paint(im, {(x, y) for x, y in ell(cx, cy, r, r * .85) if 0 <= x < 12 and 0 <= y < 20 and (t < .7 or (x + y) % 2)}, c)
        frames.append(im)
    return strip(frames)


def mill_props(snow):
    """What stands round the mill: (name, picture, foot middle x, foot y)."""
    mx, base = MILL_AT[0], MILL_BASE
    return [('fishcrate', fish_crate(snow), mx + 20, base + 9), ('fishcrate', fish_crate(snow), mx + 33, base + 7),
            ('sacks', sacks(snow), mx + 4, base + 2),
            ('pot-0', flower_pot(0, snow), mx + 43, base + 4),
            ('pot-1', flower_pot(1, snow), mx + 61, base + 4), ('bench', bench(snow), mx - 12, base + 14)]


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
    if pid in AROUND:
        p['around'] = True
    return p


# used from any side: the hero walks to whichever is nearest (js/ui/world.js sideSpot)
AROUND = ('dam',)


def scene(snow, ground, way=frozenset()):
    """One season's places and props. In winter every picture has a name of its own ('<name>-winter')."""
    tag = '-winter' if snow else ''
    cold = (lambda im: winter.snowy(im, 2)) if snow else (lambda im: im)
    draw = {'mill': lambda: mill(snow), 'chest': lambda: cold(chest()), 'exitmat': lambda: exitmat(ground, snow),
            'riverlog': lambda: fishlog(snow), 'fishboard': lambda: fishboard(snow), 'basket': lambda: cold(rp.basket(0)), 'otterhouse': lambda: rp.otter_house(snow), 'workshop': lambda: rp.workshop(snow), 'hut': lambda: rp.hut(snow),
            'campfire': lambda: rp.campfire(snow), 'dam': lambda: rp.dam(snow), 'shed': lambda: rp.shed(snow),
            'cook': lambda: ru.cook(snow), 'shedup': lambda: ru.sawhorse(snow), 'hollowgate': lambda: hollow.gate(snow)}
    places = {}
    for row in PLACES:
        pid, name, sprite, at, spot, face = row
        places[pid] = placed((pid, name, sprite + tag, at, spot, face), draw[sprite]())
    places['chest'].update(open=f'chest-open{tag}', open_img=cold(chest(True)))
    places['hollow']['to'] = 'hollow'
    places['fishboard'].update(img=boardlights.gooseneck(places['fishboard']['img'], 8))     # (a reading lamp over it)
    places['riverlog'].update(img=boardlights.eave_light(places['riverlog']['img'], 10, 8, 23))     # (a brass light under its eave, as the casino board's)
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
    prop('smoke', smoke(), (MILL_AT[0] + 10 + 39, MILL_Y - 19), frames=FRAMES['smoke'])
    fi = rp.fisher(snow)
    prop('fisher', fi, (HUT_AT[0] + 52, HUT_AT[1] + 46 - fi.h), frames=FRAMES['fisher'])
    # a heron in the shallows by the west bank, below the fish log; smoke from the old fisher's chimney
    hr = rp.heron()
    prop('heron', hr, (HERON[0] - 7, HERON[1] - hr.h + 1), frames=FRAMES['heron'])
    prop('smoke', smoke(), (HUT_AT[0] + 31 - 6, HUT_AT[1] - 18), frames=FRAMES['smoke'])
    lj = rp.lumberjack(snow)
    prop('lumberjack', lj, (SHED_AT[0] + 50, SHED_AT[1] + 44 - lj.h), frames=FRAMES['lumberjack'])
    bv = rp.beaver()
    prop('beaver', bv, (DAM_AT[0] + 64, DAM_AT[1] + 30 - bv.h), frames=FRAMES['beaver'])
    for name, im, fx, fy in mill_props(snow):
        prop(name, im, (fx - im.w // 2, fy - im.h + 1))
    sc = scarecrow(snow)
    prop('scarecrow', sc, (SCARECROW[0] - sc.w // 2, SCARECROW[1] - sc.h + 1))
    for x, y, seed in BANK_ROCKS:
        im = cold(rock(seed))
        prop(f'rock-{seed}', im, (x - im.w // 2, y - im.h + 1), 'rock')
    # lamp posts along the paths, lit at night (tools/art/lamps.py)
    feet = _feet_ground()
    ok = lambda x, y: all((x + dx, y + dy) in feet and (x + dx, y + dy) not in way for dx in range(-4, 5) for dy in range(-3, 2))
    spots = (lamps.along(PATH, 62, 12) + lamps.along(TO_FIELDS, 60, 10, start_side=-1) + lamps.along(TO_FORD, 50, 10)
             + lamps.along(WOOD_PATH, 70, 11) + lamps.along(WOOD_PATH2, 70, 10, start_side=-1) + lamps.along(WOOD_PATH3, 70, 10))
    lamps.add('river', props, places, spots, ok)
    return places, props


_feet = []


def _feet_ground():
    if not _feet:
        _feet.append(walkable())
    return _feet[0]


def shadows(g, places, props):
    """What stands on the ground throws a little shadow on it."""
    for p in list(places.values()) + props:
        if p['sprite'].startswith(('exitmat', 'wheel', 'smoke', 'rock-', 'heron')):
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
        if p['sprite'].startswith(('wheel', 'smoke', 'heron')):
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
    """The squares one can fish from: open ground with the water close in front (on the bank, or on the stones),
    each [x, y, ways]: the ways the water lies ('l', 'r', 'u', 'd': as much of it that way as the most, or
    nearly; on the ford's stones up and down, the river both sides of them). js/ui/riverfish.js fishes the way
    the hero faces, if it is one of them, else the first."""
    water = water_set()
    near = {p for p, k in spread(water, 9).items() if k > 0}
    ford_ = ford()
    out = []
    for cy, row in enumerate(rows):
        for cx, c in enumerate(row):
            x, y = cx * CELL + CELL // 2, cy * CELL + CELL // 2
            if c != '1' or (x, y) not in near | ford_:
                continue
            n = {w: sum(1 for d in range(3, 24) for e in range(-3, 4) if (x + dx * d + dy * e, y + dy * d + dx * e) in water)
                 for w, (dx, dy) in (('l', (-1, 0)), ('r', (1, 0)), ('u', (0, -1)), ('d', (0, 1)))}
            if (x, y) in ford_ and (n['u'] > 100 or n['d'] > 100):
                ways = ''.join(w for w in 'ud' if n[w] > 100)           # (on the stones: up or down, where the water is open)
            else:
                most = max(n['l'], n['r'], n['u'], n['d'])
                ways = ''.join(w for w in 'lrud' if n[w] and n[w] >= most * .8) or ('r' if x < W // 2 else 'l')
            out.append([x, y, ways])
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
// chest), `map` (the way out, at the bottom of the path: it opens the world map) and `hollow` (the stairs down
// to Giant's Hollow, below the calm pool: `to` the scene it leads to, js/data/hollow.js). `bank`: the middles of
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
    if p.get('around'):
        entry['around'] = True
    if p.get('to'):
        entry['to'] = p['to']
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
    hx_, hy_ = SPAWN[0] + OX, SPAWN[1] + OY
    todo.append((hy_, len(todo), crop(hero, 0, 0, 15, 21), (hx_ - 8, hy_ - 21), 'hero'))
    sx, sy = stone_spots()[2]
    sx, sy = sx + OX, sy + OY
    todo.append((sy + 4, len(todo), crop(hero, 0, 0, 15, 21), (sx - 8, sy + 4 - 21), 'hero'))
    for _, _, img, at, frames in sorted(todo, key=lambda t: t[:2]):
        if frames == 'hero':
            over(out, shade_, at[0] + 2, at[1] + 22 + 2 - shade_.h, .45)
        elif frames > 1:
            img = crop(img, 0, 0, img.w // frames - 1, img.h - 1)
        out.paste(img, at[0], at[1])
    out.paste(front)
    return out


# the rod in the hero's hands on the River's bank, seen from the side (js/ui/riverfish.js pins it): on a
# canvas of ROD_SIDE, the hands at ROD_HANDS and the tip at ROD_TIP; drawn facing right (east), turned
# round in the page for the west. The line to the float is the page's, the float lands at varying reach.
ROD_SIDE = (22, 20)
ROD_HANDS = (2, 17)
ROD_TIP = (17, 2)


def rod_side(kind='wooden'):
    """The rod held out over the water, the Lake's rods drawn small: from the hands up and out to its tip,
    bowed a little by the line; the butt thicker, the reel just above the hands, the tip in its colour."""
    im = Img(*ROD_SIDE)
    shaft, grip, tip = RODS[kind]
    (hx, hy), (tx, ty) = ROD_HANDS, ROD_TIP
    pts = []
    for k in range(121):
        t = k / 120
        x = hx + (tx - hx) * t
        y = hy + (ty - hy) * t - 3 * t * (1 - t) + 2.5 * t ** 4            # (rising steeply, the tip bowed down)
        p = (round(x), round(y))
        if not pts or pts[-1] != p:
            pts.append(p)
    paint(im, set(pts), shaft)
    paint(im, {(x - 1, y) for x, y in pts[:5]}, blend(shaft, '#000000', .3) if kind != 'golden' else '#b07a10')   # (thicker at the butt)
    paint(im, {(hx - 1, hy + 1), (hx, hy + 1)}, grip)                    # the grip, below the hands
    marks = {'bamboo': '#5a6a2a', 'golden': '#fff8c0', 'leaping': '#c8a040', 'stormcaller': '#8ae8ff', 'leviathan': '#e0b040'}
    if kind in marks:
        for i in (len(pts) // 3, len(pts) * 2 // 3):
            im.put(*pts[i], marks[kind])
    rx, ry = pts[3]
    paint(im, {(rx + 1, ry), (rx + 2, ry), (rx + 1, ry + 1), (rx + 2, ry + 1)}, STEEL_L)   # the reel
    im.put(rx + 2, ry + 1, STEEL_D)
    im.put(*pts[-1], tip)
    return outline(im)                                                   # (no snow on a rod in the hand)


# the rod held facing up the water (the hero's back to us: the rod rises over their head, drawn behind them)
# and facing down it (toward us: held out before them, drawn over them); canvases, hands, tips as ROD_*
ROD_UP, ROD_UP_HANDS, ROD_UP_TIP = (10, 28), (4, 26), (6, 1)
ROD_DOWN, ROD_DOWN_HANDS, ROD_DOWN_TIP = (10, 20), (4, 1), (6, 18)


def rod_end(kind, size, hands, tip, up):
    """The rod seen from behind (`up`) or from before: straight from the hands to the tip, bowed a little to
    the side by the line; thicker at the butt, the reel by the hands, the grip on the hands' far side."""
    im = Img(*size)
    shaft, grip, tipc = RODS[kind]
    (hx, hy), (tx, ty) = hands, tip
    pts = []
    for k in range(121):
        t = k / 120
        x = hx + (tx - hx) * t + 1.6 * t * t
        y = hy + (ty - hy) * t
        p = (round(x), round(y))
        if not pts or pts[-1] != p:
            pts.append(p)
    paint(im, set(pts), shaft)
    paint(im, {(x - 1, y) for x, y in pts[:5]}, blend(shaft, '#000000', .3) if kind != 'golden' else '#b07a10')
    g = 1 if up else -1                                                  # (the grip: below the hands seen from behind, above them from before)
    paint(im, {(hx, hy + g), (hx - 1, hy + g)}, grip)
    marks = {'bamboo': '#5a6a2a', 'golden': '#fff8c0', 'leaping': '#c8a040', 'stormcaller': '#8ae8ff', 'leviathan': '#e0b040'}
    if kind in marks:
        for i in (len(pts) // 3, len(pts) * 2 // 3):
            im.put(*pts[i], marks[kind])
    rx, ry = pts[3]
    paint(im, {(rx + 1, ry), (rx + 2, ry), (rx + 1, ry - g), (rx + 2, ry - g)}, STEEL_L)   # the reel
    im.put(rx + 2, ry, STEEL_D)
    im.put(*pts[-1], tipc)
    return outline(im)


def bobber():
    """The float on the water (js/ui/riverfish.js), the Lake's own (tools/art/lake.py, on its rod's picture):
    a red cap with a light on it, a white band, outlined; a fleck of light water each side where it sits."""
    bob = Img(4, 5)
    paint(bob, rect(1, 1, 2, 2), '#e0483a')
    bob.put(1, 1, '#ff8a6a')
    paint(bob, rect(1, 3, 2, 3), '#ffffff')
    out = Img(8, 6)
    out.paste(outline(bob), 2, 0)
    paint(out, {(2, 4), (5, 4)}, WATER_L)
    return out


def float_bite():
    """A bite (js/ui/waterfish.js): the float bobbing in rings of water, three frames of 16 x 8, the Lake's old
    rod's own float (tools/art/lake.py rod_frame): still, dipped with two flecks, then the rings wider."""
    frames = []
    for i in range(3):
        im = Img(16, 8)
        fx, fy = 7, 2 + (0, 1, 0)[i]
        rings = ((), ((fx - 3, fy + 3), (fx + 4, fy + 3)), ((fx - 5, fy + 3), (fx + 6, fy + 3), (fx - 4, fy + 4), (fx + 5, fy + 4)))[i]
        paint(im, set(rings) | {(fx - 1, fy + 3), (fx + 2, fy + 3)}, WATER_L)
        bob = Img(4, 5)
        paint(bob, rect(1, 1, 2, 2), '#e0483a')
        bob.put(1, 1, '#ff8a6a')
        paint(bob, rect(1, 3, 2, 3), '#ffffff')
        im.paste(outline(bob), fx - 1, fy - 1)
        frames.append(im)
    return strip(frames)


def extras():
    """The River's pictures that are not places or props (js/ui/riverlife.js, js/ui/screens/river.js pin or show them):
    the fisher otters of every skin (walking, swimming, fishing; a face for menus), the basket filling up, the
    message in a bottle, a fish leaping in the run, the dig spot, a beaver's face."""
    out = {}
    for skin in rp.SKINS:
        out[f'otter-walk-{skin}.png'] = rp.otter_walk(skin)
        out[f'otter-sleep-{skin}.png'] = rp.otter_sleep(skin)
        out[f'otter-swim-{skin}.png'] = rp.otter_swim(skin)
        out[f'otter-fish-{skin}.png'] = rp.otter_fish(skin)
        out[f'otter-face-{skin}.png'] = rp.otter_face(skin)
    for n in range(3):
        out[f'basket-{n}.png'] = rp.basket(n)
        out[f'basket-{n}-winter.png'] = winter.snowy(rp.basket(n), 2)
    for kind in RODS:
        out[f'rodside-{kind}.png'] = rod_side(kind)
        out[f'rodup-{kind}.png'] = rod_end(kind, ROD_UP, ROD_UP_HANDS, ROD_UP_TIP, True)
        out[f'roddown-{kind}.png'] = rod_end(kind, ROD_DOWN, ROD_DOWN_HANDS, ROD_DOWN_TIP, False)
    out['bottle.png'] = rp.bottle()
    out['beaver-walk.png'] = rp.beaver_walk()
    out['duck.png'] = rp.duck()
    out['duckling.png'] = rp.duckling()
    out['bird.png'] = rp.bird()
    out['beaver-swim.png'] = rp.beaver_swim()
    out['bottle-open.png'] = rp.bottle_open()
    out['letter-paper.png'] = rp.letter_paper()
    out['zee.png'] = rp.zee()
    out['leap.png'] = rp.leap()
    out['float.png'] = bobber()
    out['floatbite.png'] = float_bite()
    out['dig-x.png'] = rp.dig('x')
    out['dig-dug.png'] = rp.dig('dug')
    b = rp.beaver()
    face = Img(14, 10)
    face.paste(b, 0, 0)
    out['beaver-face.png'] = face
    out.update(rodbench.pictures())                    # (the Rod workshop's and the Old fisher's hut's windows)
    out.update(fisherhut.pictures())
    return out


def dig_spots(rows, seen, things=()):
    """Where a Treasure Map may mark the woods: DIGS open squares east of the river, spread far apart (the
    first the farthest from the stepping stones, then each the farthest from those chosen), clear of the clearings."""
    free = sorted((cx * CELL + CELL // 2, cy * CELL + CELL // 2) for cx, cy in seen if is_east(cx * CELL, cy * CELL))
    free = [p for p in free if p[0] > FORD[1] + 30 and 60 < p[1] < H - 60
            and all(((p[0] - x) / (w + 14)) ** 2 + ((p[1] - y) / (h + 14)) ** 2 > 1 for x, y, w, h in CLEARINGS)
            # in the open: no tree, bush or thing drawn over the X or close round it (its canopy would hide it)
            and not any(t['at'][0] - 14 < p[0] < t['at'][0] + t['size'][0] + 14 and t['at'][1] - 10 < p[1] < t['at'][1] + t['size'][1] + 16 for t in things)
            # nor under the feet of one using a place (the cook is talked to from beside him, not from under him)
            and not any(abs(p[0] - t['spot'][0]) < 16 and abs(p[1] - t['spot'][1]) < 12 for t in things if 'spot' in t)]
    out = [max(free, key=lambda p: math.hypot(p[0] - FORD[1], p[1] - FORD_Y))]
    while len(out) < DIGS:
        out.append(max(free, key=lambda p: min(math.hypot(p[0] - q[0], p[1] - q[1]) for q in out)))
    return out


def write_spots(root, rows, seen, things=()):
    """js/data/river-spots.js: the few spots the rules need (js/game/fishing.js, js/game/river.js), apart from the
    big scene file: where the fish run may be, and the places a Treasure Map may mark."""
    runs = [[round(mid_x(y)) + OX, y + OY] for y in RUN_YS]
    digs = [[x + OX, y + OY] for x, y in dig_spots(rows, seen, things)]
    with open(os.path.join(root, 'js', 'data', 'river-spots.js'), 'w', encoding='utf-8', newline='\n') as f:
        f.write('// Written by tools/art/river.py: do not edit. The River\'s spots the rules use (art pixels): where the fish run\n'
                '// may be (T.fishing.river.run), and where a Treasure Map may mark the woods for digging.\n'
                f'export const RIVER_SPOTS = {{ "runs": {_flat(runs)}, "digs": {_flat(digs)} }};\n')


DEPTH = woodland.depth_fn(OPEN, 8)


def _kept():
    """The River's own picture, kept as drawn: its land and its water (in the wide picture's numbers)."""
    return {(x + OX, y + OY) for x, y in poly(LAND) | set(water_set()) if 0 <= x < W and 0 <= y < H}


def river_at(x, y):
    """How far (x, y) of the wide picture is from the river's water, across (negative: in it)."""
    return abs(x - OX + .5 - mid_x(y - OY)) - half_at(y - OY)


def _trail():
    return stroke([(122 + OX, 786 + OY), (121 + OX, 812 + OY), (123 + OX, WH - 9)], 8) - _kept()


_WOOD = []
_DIGS = []                              # where a Treasure Map may mark the woods (the River's own numbers): set by build first


def woods_rim(x, y, im):
    """Whether a tree of the wood (its foot at (x, y) of the wide picture) may stand on the River's own land: on the
    woods' east side, past their last trees, so the woods and the wood round them meet with no strip of bare floor
    between. Clear of the clearings, the paths and the Treasure Map's spots, as the woods' own trees are."""
    xi, yi = x - OX, y - OY
    if not is_east(xi - 30, yi) or not (xi >= W - 26 or yi < 46 or yi > H - 36):     # (east, top and foot of the woods)
        return False
    box = (xi - im.w // 2, yi - im.h + 1, xi + im.w // 2, yi)
    keep = clearings() | stroke(WOOD_PATH, 12) | stroke(WOOD_PATH2, 12) | stroke(WOOD_PATH3, 12)
    if any((bx, by) in keep for bx in range(box[0], box[2] + 1, 4) for by in range(box[1], box[3] + 1, 4)):
        return False
    return not any(box[0] - 14 < dx < box[2] + 14 and box[1] - 10 < dy < box[3] + 16 for dx, dy in _DIGS)


def wood():
    """The wood round the River: [(name, (x, y) its foot)], in the wide picture (made once). Every one is a prop."""
    if _WOOD:
        return _WOOD
    if not _DIGS:
        sys.exit('river: the Treasure Map spots must be known before the wood is planted')
    kept = _kept()
    # the woods' own trees and bushes, so the wood's trees on their rim do not stand in them
    stood = []
    for tx, ty, kind in woods_trees():
        im = tree(kind, False)
        stood.append((tx + OX, ty + OY, im.w, im.h, woodland.trunk('tree', im.h)))
    for bx, by, seed in woods_bushes():
        im = bush(seed)
        stood.append((bx + OX, by + OY, im.w, im.h, 0))

    def off(x, y, name, im):
        if any((x + dx, y + dy) in kept for dx, dy in ((0, 0), (-12, 0), (12, 0), (0, -8), (0, 9), (-9, 6), (9, 6), (-9, -6), (9, -6))):
            return not woods_rim(x, y, im)
        if river_at(x, y) < 14 + im.w / 2:                                  # (the river runs on, clear, off both ends)
            return True
        if abs(x - 122 - OX) < (18 if DEPTH(x, y) > 0 else 13) and y > 780 + OY:     # (the path goes out between them)
            return True
        if woodland.trunk(name, im.h) and any((x, y - k) in kept for k in (im.h // 2, im.h * 3 // 4)) and y > 40 + OY \
                and not woods_rim(x, y, im):
            return True                                                    # (no crown over the land, hiding who walks there; but in the woods)
        return False
    planted = woodland.plant(WW, WH, DEPTH, off, [], stood, close=lambda x, y: is_east(x - OX - 20, y - OY))      # (east: the woods go on)

    def thin(name, x, y):
        """Every other tree of the woods' rim and the wood east of them: planted close, they stood twice as thick as the woods."""
        if not (x - OX > W - 40 or woods_rim(x, y, wood_pic(name, False))):
            return False
        return ((x * 73856093) ^ (y * 19349663)) >> 3 & 1
    _WOOD.extend((name, (x, y)) for name, (x, y) in planted if not thin(name, x, y))
    return _WOOD


def widen(ground, front, tile, snow):
    """The River's picture set in the wide one: the river on off the top and the foot, the grass, the wood's floor,
    the path on south. (The wood's trees are props: `wide_props`.)"""
    kept, trail = _kept(), _trail()
    g, f = Img(WW, WH), Img(WW, WH)
    grass = woodland.floor(g, DEPTH, lambda x, y: (x, y) in kept, snow, 41)
    if not snow:                                                            # east of the river, the woods' floor as in the woods
        floor = sorted(p for p in grass if is_east(p[0] - OX - 20, p[1] - OY))
        darken(g, set(floor), .14, '#123a2a')
        rnd = lcg(12)
        for x, y in floor:
            v = next(rnd)
            if v < .025:
                g.put(x, y, '#b8862f' if v < .012 else '#8a5a2a')
    for x, y in kept:
        if 0 <= x < WW and 0 <= y < WH:
            g.p[y][x] = ground.p[y - OY][x - OX]
            f.p[y][x] = front.p[y - OY][x - OX]
    # the river past the old picture's ends: its water and banks, the rows just inside mirrored (so the join is not seen)
    for y in list(range(0, OY + 24)) + list(range(OY + H - 16, WH)):
        yo = y - OY
        src = 48 - yo if yo < 24 else 2 * (H - 17) - yo
        for x in range(WW):
            if river_at(x, y) > 2.5:
                continue
            xs = round(x - OX - mid_x(yo) + mid_x(src))
            if 0 <= xs < W:
                g.p[y][x] = ground.p[src][xs]
    if snow:
        trodden = Img(WW, WH)
        path(trodden, trail, 14)
        trodden = winter.recolour(trodden, grass=False, leaves=False, water=False)
        for x, y in trail:
            g.p[y][x] = trodden.p[y][x]
    else:
        path(g, trail, 14)
    woodland.dress(g, {p for p in grass if p not in trail and DEPTH(*p) <= -2 and river_at(*p) > 8}, snow)
    woodland.shade(g, wood(), DEPTH)
    for x in range(WW):                                                     # the rim: the page's tile (but the river)
        for y in (0, WH - 1):
            if river_at(x, y) > 7:
                g.p[y][x] = tile.p[y % 32][x % 32]
            f.p[y][x] = (0, 0, 0, 0)
    for y in range(WH):
        for x in (0, WW - 1):
            g.p[y][x] = tile.p[y % 32][x % 32]
            f.p[y][x] = (0, 0, 0, 0)
    return g, f


def moved(p):
    """A place or a prop, moved into the wide picture."""
    q = dict(p)
    q['at'] = (p['at'][0] + OX, p['at'][1] + OY)
    q['base'] = p['base'] + OY
    for k in ('spot', 'label'):
        if k in p:
            q[k] = (p[k][0] + OX, p[k][1] + OY)
    if p.get('spots'):
        q['spots'] = [(x + OX, y + OY) for x, y in p['spots']]
    return q


def wide_props(snow):
    tag = '-winter' if snow else ''
    out = []
    for name, (x, y) in wood():
        im = wood_pic(name, snow)
        out.append({'sprite': f'wood-{name}{tag}', 'img': im, 'at': (x - im.w // 2, y - im.h + 1), 'size': (im.w, im.h), 'base': y})
    return out


def wide_rows(places, props):
    """The walking grid of the wide picture: the River's own land (out to its edge) and the grass round it; not the
    water, the fence or the feet of what stands."""
    wet = set(spread(water_set(), 4))
    fence = {(x + dx, y + dy) for x, y in fence_line() for dx in (-1, 0, 1) for dy in (-1, 0, 1)}
    own = ((poly(LAND) - wet) | ford()) - fence
    ground = {(x + OX, y + OY) for x, y in own}
    kept = _kept()
    ground |= {(x, y) for y in range(WH) for x in range(WW) if (x, y) not in kept and DEPTH(x, y) <= 0 and river_at(x, y) > 6}
    solid = {(x + OX, y + OY) for x, y in solid_feet(places, props)} | woodland.feet(wood())
    rows = []
    for cy in range(WH // CELL):
        row = ''
        for cx in range(WW // CELL):
            x0, y0 = cx * CELL, cy * CELL
            box = rect(x0 - 2, y0, x0 + CELL + 1, y0 + CELL - 1)
            ok = 4 <= x0 - 2 and x0 + CELL + 1 < WW - 4 and 4 <= y0 and y0 + CELL - 1 < WH - 4 and box <= ground and not (box & solid)
            row += '1' if ok else '0'
        rows.append(row)
    return rows


def build(root, sheets):
    """Draws everything, writes js/data/river.js, and returns one line saying what was made."""
    out_dir = os.path.join(root, 'assets', 'river')
    os.makedirs(out_dir, exist_ok=True)
    hero, shade_ = hero_sheet('teal'), shadow()
    wanted, seasons, seen, rows, wide_walk = {}, {}, None, None, None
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
        walk_props = list(props)
        if snow:                                    # (Christmas lights: after the shadows and the walking, in nobody's way)
            props += xmas.eaves(places, {'mill': [(13, 67, 27)], 'workshop': [(2, 37, 7)], 'otters': [(3, 35, 20)], 'hut': [(3, 41, 23)], 'shed': [(2, 47, 16)]})
        if rows is not None and season_rows != rows:
            sys.exit('river: the two seasons must leave the same ground to walk on')
        rows = season_rows
        seen = check_layout(rows, places, front)                # (the River's own checks, in its own numbers)
        if not snow:
            things_old = list(places.values()) + list(props)
            _DIGS[:] = dig_spots(rows, seen, things_old)     # (before the wood is planted: none of it stands over them)
        wide = wide_rows(places, walk_props)
        if wide_walk is not None and wide != wide_walk:
            sys.exit('river: the two seasons must leave the same ground to walk on (in the wide picture)')
        wide_walk = wide
        ground, front = widen(ground, front, tile, snow)
        places = {k: moved(v) for k, v in places.items()}
        props = [moved(p) for p in props] + wide_props(snow)
        wanted[f'ground{tag}.png'], wanted[f'front{tag}.png'], wanted[f'tile{tag}.png'] = ground, front, tile
        for p in list(places.values()) + props:
            wanted[f'{p["sprite"]}.png'] = p['img']
            if p.get('open'):
                wanted[f'{p["open"]}.png'] = p['open_img']
        seasons[sid] = {'ground': f'ground{tag}', 'front': f'front{tag}', 'tile': f'tile{tag}', 'places': places, 'props': props}
        compose(ground, front, places, props, hero, shade_).save(os.path.join(sheets, f'river-{sid}.png'), 2)
    wanted.update(extras())
    for name, img in wanted.items():
        img.save(os.path.join(out_dir, name))
    for name in os.listdir(out_dir):                        # a picture nothing uses any more
        if name.endswith('.png') and name not in wanted:
            os.remove(os.path.join(out_dir, name))

    bank = [[c[0] + OX, c[1] + OY, *c[2:]] for c in bank_cells(rows) if (c[0] // CELL, c[1] // CELL) in seen]
    # the current's lanes (js/ui/riverlife.js): points down the water every FLOW_STEP pixels, across it from bank to bank
    flow = [[[round(mid_x(y) + k * half_at(y) * .82) + OX, y + OY] for y in range(-OY - FLOW_STEP, H + OY + FLOW_STEP + 1, FLOW_STEP)] for k in (-.62, -.32, 0, .32, .62)]
    pool = [POOL[0] + OX, POOL[1] + OY, POOL[2], POOL[3]]
    lines = ['    "dir": "river"', f'    "size": {_flat([WW, WH])}', f'    "core": {_flat([CORE[0] + OX, CORE[1] + OY, CORE[2] + OX, CORE[3] + OY])}', f'    "view": {_flat(list(VIEW))}',
             f'    "spawn": {_flat([SPAWN[0] + OX, SPAWN[1] + OY])}', f'    "cell": {CELL}',
             f'    "bank": {_flat(bank)}',
             f'    "flow": {{ "step": {FLOW_STEP}, "lanes": {_flat(flow)}, "pool": {_flat(pool)}, "stones": {_flat([[x + OX, y + OY] for x, y in stone_spots()])}, '
             f'"wheel": {_flat([WHEEL_AT[0] + WHEEL // 2 + OX, WHEEL_AT[1] + WHEEL - SUNK + 1 + OY])} }}',
             '    "walk": [\n' + ',\n'.join(f'        {_flat(v)}' for v in wide_walk) + '\n    ]']
    parts = []
    for sid, s in seasons.items():
        inner = [f'            "ground": {json.dumps(s["ground"])}', f'            "front": {json.dumps(s["front"])}', f'            "tile": {json.dumps(s["tile"])}',
                 '            "places": {\n' + ',\n'.join(f'                {json.dumps(k)}: {_flat(_place(v))}' for k, v in s['places'].items()) + '\n            }',
                 '            "props": [\n' + ',\n'.join(f'                {_flat(_prop(v))}' for v in s['props']) + '\n            ]']
        parts.append(f'        {json.dumps(sid)}: {{\n' + ',\n'.join(inner) + '\n        }')
    lines.append('    "seasons": {\n' + ',\n'.join(parts) + '\n    }')
    with open(os.path.join(root, 'js', 'data', 'river.js'), 'w', encoding='utf-8', newline='\n') as f:
        f.write(HEADER + 'export const RIVER = {\n' + ',\n'.join(lines) + '\n};\n')
    write_spots(root, rows, seen, things_old)
    return f'river {WW}x{WH}: {len(seasons["normal"]["places"])} places, {len(seasons["normal"]["props"])} props, {len(seen)} open squares, {len(bank)} bank squares'


if __name__ == '__main__':
    here = os.path.dirname(os.path.abspath(__file__))
    root = os.path.normpath(os.path.join(here, '..', '..'))
    os.makedirs(os.path.join(root, 'build', 'sheets'), exist_ok=True)
    print(build(root, os.path.join(root, 'build', 'sheets')))
