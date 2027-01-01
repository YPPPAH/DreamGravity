"""The Lake: a wide lake in the woods with a wooden pier out into it, where the player goes fishing.

Draws assets/lake/*.png and writes js/data/lake.js. It is built like the Plaza (plaza.py) and with the
outpost's tools (world.py); the page shows it with the same code (js/ui/world.js). It is larger than a
phone's screen: the view follows the character there.

The lake fills the upper part; the shore along the bottom and the pier are where one walks. At the far
end of the pier stands the fishing rod (the fishing menu), at its foot the Fish log board and the chest,
and at the bottom the way out (the world map), on the dirt path the way the Plaza's lies in its gate.

Everything follows the season, as in the Plaza. Winter: snow on the shore, the trees and the pier, a rim
of thin ice along the banks, but the water open in the middle (the fish must be caught). Both are drawn
here every time; the game picks one.
"""
import json
import math
import os
import sys

import lamps
import xmas
import winter
import boardlights
import woodland
from px import Img, blend, col, lcg, sheet
from world import (CELL, DIRT, DIRT_D, DIRT_DD, DIRT_L, GRASS, LEAF, LEAF_D, LEAF_DD, LEAF_L, SAND, SAND_D, SAND_L, STEEL,
                   STEEL_D, STEEL_L, STONE, STONE_D, STONE_L, WATER, WATER_D, WATER_L, WOOD, WOOD_D, WOOD_DD, WOOD_L, barrel, bush,
                   cast, chest, crate, crop, crown, darken, dither, edge, ell, fit, flip, hero_sheet, lantern, lawn, log, outline,
                   over, paint, path, poly, rect, rock, shade, shadow, strip, stroke, trunk)
from plaza import SNOW, SNOW_D, SNOW_L, fir, forest_tile, snowfield, snowman
from world import wood_pic

W, H = 400, 360
VIEW = (124, 200)                      # what a screen shows of it at least: the Plaza's scale
CORE = (24, 30, 376, 338)              # every place is in here
LAKE = (200, 142, 166, 92)             # the water: its middle and its radii (a rounded box more than an egg)
MEADOW = ((22, 30), (W - 22, 30), (W - 16, 120), (W - 14, 230), (W - 18, 336), (W // 2, 340), (18, 336), (14, 230), (16, 120))
FLOOR = (24, 40, 376, 334)             # the character's feet stay inside this box
SHORE_TOP = 176                        # and on the shore, below this line (the far bank is nobody's)
PIER = (188, 211)                      # the pier's deck, x0 and x1, from the shore ...
PIER_FOOT = 248                        # ... (where it ends on land) ...
END = (148, 108, 251, 137)             # ... up to its wide end out on the water: x0, y0, x1, y1 (room for five to fish)
# where players stand to fish, along the front of the pier's end, the first free one taken (the rod's own spot first);
# the rod held, the float and the buttons go with the spot (js/ui/lakefish.js)
ROD_SPOTS = ((179, 134), (221, 134), (158, 134), (242, 134))
POSTS = (150, 172, 194, 216)           # the posts along the narrow part (their tops), each side
PATH = ((200, 244), (197, 266), (203, 292), (200, 318), (200, 346))
# narrower paths off it to the places on each side: the fish log and the tackle, the chest, the shop and the leaderboard
SIDE_PATHS = (((197, 280), (174, 276), (152, 276), (130, 286), (110, 294)),
              ((200, 318), (176, 321), (152, 321)),
              ((203, 288), (228, 291), (252, 291), (276, 290), (300, 288)))
MAT_AT = (188, 322)                    # where the way out lies, on the path at the bottom
SPAWN = (200, 306)
BOAT_AT = (166, 152)                   # the rowing boat's top left, moored by the pier

#        id         name           sprite     canvas at     stands at    faces
PLACES = (
    ('rod', 'Fishing spot', 'rod', (176, 81), (200, 134), 'up'),
    ('fishlog', 'Fish log', 'fishlog', (137, 228), (152, 272), 'up'),
    # left of the board: a bucket of rods and bait, the fishing level
    ('tackle', 'Fishing level', 'tackle', (98, 248), (109, 290), 'up'),
    # the fishing shop (bait, rods, fish sold) stands where the pier's path meets the shore
    ('fishshop', 'Fishing shop', 'fishshop', (226, 236), (250, 286), 'up'),
    ('chest', 'Chest', 'chest', (139, 284), (152, 318), 'up'),      # below the fish board
    # right of the shop: the fishing leaderboard (where the crates stood)
    ('fishboard', 'Fishing leaderboard', 'fishboard', (286, 232), (300, 284), 'up'),
    # the way out: on the path at the bottom edge, drawn into the path like the Plaza's in its paving; it opens the world map
    ('map', 'Way out', 'exitmat', MAT_AT, (200, 330), 'down'),
)
UNDER = {'map'}                        # a place that lies on the ground: walkers are drawn over it
STRIPS = {'rod': (3, 420)}             # the float bobs on the water
# What may not be stepped on, as boxes (x0, y0, x1, y1) on the ground.
FEET = {
    'rod': (210, 118, 216, 124), 'bucket': (177, 116, 189, 124),
    'fishlog': (139, 254, 167, 262),
    'tackle': (99, 270, 120, 277),
    'fishshop': (228, 270, 272, 279),
    'chest': (140, 301, 165, 308),
    'fishboard': (288, 262, 312, 270),
    'snowman': (227, 315, 238, 319),     # (in winter only, but the ground to walk on is the same in both)
}
LAMPS = ((176, 224), (214, 224))       # a lantern each side of the pier's foot
# Trees on the shore that can be walked round: (x, y of the trunk's foot, kind). A kind under 6 is a round tree, else a fir that tall.
SHORE_TREES = ((46, 266, 0), (80, 304, 34), (36, 318, 2), (110, 330, 31), (356, 264, 1), (322, 300, 33), (366, 316, 3), (292, 330, 30),
               (20, 192, 33), (24, 236, 4), (W - 20, 194, 5), (W - 24, 234, 30))
BUSHES = ((96, 256, 1), (116, 296, 2), (276, 298, 3), (330, 250, 4), (156, 318, 5))
ROCKS = ((70, 1), (128, 2), (268, 3), (330, 4))         # at the water's edge, along the bottom: x, which
CRATES = (('barrel', (320, 262)),)     # (a barrel by the leaderboard; the crates' place is the board's)
LOG = (332, 288)
SNOWMAN = (226, 300)
# Trees on the banks nobody walks on: drawn into the ground. The far bank's firs (x, foot y, tall), then the sides'.
BACK_FIRS = tuple((x, 44 + (i * 5) % 7, 28 + (i * 3) % 8) for i, x in enumerate(range(30, W - 22, 15)))
SIDE_TREES = ((22, 92, 32), (26, 140, 29), (W - 22, 96, 31), (W - 26, 144, 33))
FRONT_FIRS = ()                        # (the bottom row went: the wood round the wide picture is there now)
# The Lake as drawn here (400 x 360) is set in a wider picture, OX east and OY down (whole swim squares: the fish's
# grid keeps its lines), with the grass and then the wood round it (woodland.py), to walk among, and out to the edge.
OX, OY = 144, 40
WW, WH = W + 2 * OX, H + OY + 44                  # 688 x 444
OPEN = (92, 56, WW - 92, WH - 24, 30)             # the grass round the meadow: a box with round corners; past it the wood
REEDS = ((52, 206, (9, 12, 8, 13, 10, 7)), (84, 222, (8, 11, 9, 12)), (40, 164, (10, 8, 12, 9, 11)), (146, 232, (7, 10, 8)),
         (246, 232, (8, 11, 9)), (318, 222, (9, 12, 10, 8, 11)), (350, 186, (11, 9, 12, 10)), (362, 140, (8, 11, 9)),
         (300, 58, (7, 9, 8, 10)), (96, 60, (8, 10, 7, 9)), (150, 54, (9, 7, 10)))
PADS = ((92, 180, False, 4.4), (101, 186, True, 3.6), (84, 191, False, 3.2), (112, 194, False, 4.0), (98, 198, False, 2.8),
        (302, 102, True, 4.2), (314, 109, False, 3.4), (292, 114, False, 3.8), (306, 118, True, 2.8),
        (262, 192, False, 3.8), (270, 199, True, 3.2), (128, 92, False, 3.6), (138, 98, True, 4.0), (64, 124, False, 3.6), (72, 131, False, 2.8),
        (70, 100, False, 3.8), (80, 107, True, 3.0), (61, 110, False, 2.6), (110, 150, True, 4.0), (121, 157, False, 3.2), (104, 161, False, 2.6),
        (330, 170, True, 3.8), (341, 177, False, 3.0), (321, 181, False, 3.4), (285, 150, False, 3.6), (295, 156, True, 3.0),
        (250, 92, False, 3.4), (259, 86, True, 2.8), (156, 70, False, 3.2), (148, 76, True, 2.6), (226, 66, False, 3.0))
# Plants of the shallows: weed beds seen through the water (x, y, how wide; in winter too), clumps standing
# in the edge (x, y, how many leaves, purple flowers?), and duckweed floating in calm corners (x, y, how wide).
WEEDS = ((60, 150, 14), (106, 206, 16), (146, 216, 12), (258, 214, 14), (318, 202, 12), (350, 128, 14), (334, 74, 12),
         (250, 62, 14), (108, 70, 12), (60, 98, 12))
CLUMPS = ((64, 188, 4, True), (120, 222, 3, False), (36, 128, 3, True), (232, 226, 4, True), (290, 222, 3, False),
          (360, 166, 4, True), (366, 108, 3, False), (330, 64, 3, True), (200, 52, 3, False), (64, 72, 4, False))
DUCKWEED = ((48, 176, 9), (138, 222, 7), (278, 220, 8), (356, 152, 8), (276, 58, 7), (80, 64, 7))
# lotus flowers, each on its own round pad, out in the open water (in winter too: held in the ice, snow on them)
LOTUS = ((150, 182), (248, 168), (352, 126), (110, 80))
LOTUS_FLOWER = ("....w....",
                "...pLp...",
                ".w.pLp.w.",
                ".pPpYpPp.",
                "pPLpYpLPp",
                ".pPPPPPp.",
                "..ddddd..")
LOTUS_COLOURS = {'w': '#fff0f6', 'L': '#ffd0e4', 'P': '#f08ab8', 'p': '#e0609a', 'Y': '#ffd24a', 'd': '#a8386a'}
NO_PLANTS = (END[0] - 14, 40, END[2] + 14, END[3] + 16)   # the pier's end, the boat and the float: kept clear (a fish's half length and more)
# The lake's life (js/ui/lakelife.js): big lily pads a frog hops between (all year: x, y, size), and
# where fish swim under the water: squares of SWIM_CELL of deep water clear of the pier and the boat.
FROG_PADS = ((76, 148, 8.6), (102, 136, 8.0), (88, 118, 7.6), (324, 136, 8.6), (346, 152, 8.0), (318, 164, 7.6), (282, 178, 8.0))
SWIM_CELL = 8

PLANK, PLANK_L, PLANK_D, PLANK_DD = '#b98a56', '#cfa26c', '#9c7040', '#7a5430'
PAGE, PAGE_D, INK = '#fff4d6', '#e4d09c', '#a8915f'
DEEP, DEEPER = blend(WATER, WATER_D, .6), blend(WATER_D, '#1d5a84', .45)
SHALLOW = blend(WATER, WATER_L, .3)
REFLECT = '#2a6a6a'                   # the far bank's trees, upside down in the water


# ------------------------------------------------------------------ the shapes
def lake_r(x, y):
    """How far out a pixel is from the lake's middle: under 1 is water. The bank wobbles a little."""
    cx, cy, rx, ry = LAKE
    dx, dy = (x + .5 - cx) / rx, (y + .5 - cy) / ry
    a = math.atan2(dy, dx)
    wob = 1 + .045 * math.sin(2 * a + 1.1) + .035 * math.sin(3 * a + .6) + .022 * math.sin(5 * a + 2.0) + .012 * math.sin(9 * a + .3)
    return (abs(dx) ** 2.2 + abs(dy) ** 2.2) ** (1 / 2.2) / wob


def lake_set():
    cx, cy, rx, ry = LAKE
    return {(x, y) for y in range(cy - ry - 6, cy + ry + 6) for x in range(cx - rx - 8, cx + rx + 8) if lake_r(x, y) < 1}


def spread(pts, n):
    """How many steps (8 ways round) each pixel near a shape is from it, up to n: {pixel: steps}, the shape itself 0."""
    seen = {p: 0 for p in pts}
    edge_ = [p for p in pts if any((p[0] + dx, p[1] + dy) not in pts for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)))]
    for k in range(1, n + 1):
        nxt = []
        for x, y in edge_:
            for dx in (-1, 0, 1):
                for dy in (-1, 0, 1):
                    q = (x + dx, y + dy)
                    if q not in seen:
                        seen[q] = k
                        nxt.append(q)
        edge_ = nxt
    return seen


def depth(water, n=40):
    """How many steps each pixel of water is from the bank, up to n."""
    out = {}
    front = [p for p in water if any((p[0] + dx, p[1] + dy) not in water for dx in (-1, 0, 1) for dy in (-1, 0, 1))]
    for p in front:
        out[p] = 1
    k = 1
    while front and k < n:
        k += 1
        nxt = []
        for x, y in front:
            for dx in (-1, 0, 1):
                for dy in (-1, 0, 1):
                    q = (x + dx, y + dy)
                    if q in water and q not in out:
                        out[q] = k
                        nxt.append(q)
        front = nxt
    for p in water:
        out.setdefault(p, n)
    return out


def deck():
    """The pier's boards: the narrow part from the shore and its wide end."""
    return rect(PIER[0], END[3] + 1, PIER[1], PIER_FOOT) | rect(*END)


def meadow_inner(meadow):
    return {(x, y) for x, y in meadow if all((x + dx, y + dy) in meadow for dx, dy in ((-10, 0), (10, 0), (0, 8), (0, -8), (-7, -6), (7, -6), (-7, 6), (7, 6)))}


# ------------------------------------------------------------------ the ground
def reeds(g, x, y, tall, snow):
    """Bulrushes standing in the shallows, their feet at (x, y): a stalk for each height."""
    stalk, blade = ('#8a7a52', '#a8966a') if snow else (LEAF_D, LEAF)
    for i, t in enumerate(tall):
        sx = x + i * 2 - (1 if i % 3 == 2 else 0)
        paint(g, rect(sx, y - t, sx, y), stalk)
        paint(g, rect(sx, y - t - 3, sx, y - t - 1), '#6b4a2c')         # the brown head
        g.put(sx, y - t - 2, '#8a6038')
        g.put(sx, y - t - 4, stalk)
        if snow:
            g.put(sx, y - t - 3, SNOW_L)
        if i % 2 == 0:
            paint(g, {(sx - 1, y - 3), (sx - 1, y - 4), (sx - 2, y - 5), (sx - 2, y - 6)}, blade)   # a blade bending away
        else:
            paint(g, {(sx + 1, y - 4), (sx + 1, y - 5), (sx + 2, y - 6)}, blade)
    if not snow:
        paint(g, rect(x - 1, y + 1, x + 2 * len(tall) - 1, y + 1), WATER_L)  # where they stand in the water


def lotus(g, cx, cy, snow=False):
    """A lotus: a round pad flat on the water and a pink flower standing up out of it, its petals open round a yellow heart.
    In winter (`snow`) it is held in the ice, the cut in its pad frozen and snow on its top petals."""
    pad = ell(cx, cy + 1, 6.2, 3.6)
    paint(g, pad, LEAF_L)
    paint(g, edge(pad, 0, 1) | edge(pad, 1, 0), LEAF)
    paint(g, edge(pad, 0, -1), blend(LEAF_L, '#ffffff', .25))
    for k in range(4):                                                   # the cut to its middle
        g.put(int(cx) + 2 + k, int(cy) + 1, winter.ICE_D if snow else WATER)
    for dy, row in enumerate(LOTUS_FLOWER):
        for dx, ch in enumerate(row):
            if ch != '.':
                g.put(int(cx) - 4 + dx, int(cy) - 6 + dy, '#ffffff' if snow and dy <= 2 and ch in 'wL' else LOTUS_COLOURS[ch])
    if snow:                                                             # snow along the pad's top edge
        for x in (int(cx) - 6, int(cx) - 5, int(cx) + 5, int(cx) + 6):    # (beside the flower, not over it)
            g.put(x, int(cy) - 1, '#f4f8ff')


def lily(g, cx, cy, flower, r=3.4):
    pad = ell(cx, cy, r, r * .58)
    paint(g, pad, LEAF_L)
    paint(g, edge(pad, 0, 1) | edge(pad, 1, 0), LEAF)
    for k in range(3):                                                   # the cut to its middle
        g.put(int(cx) + 1 + k, int(cy) - (1 if k == 2 else 0), WATER)
    g.put(int(cx), int(cy), LEAF_D)
    if flower:
        x, y = int(cx) - 1, int(cy) - 2
        paint(g, {(x, y), (x - 1, y + 1), (x + 1, y + 1), (x, y - 1)}, '#ff9ac0')
        g.put(x, y, '#ffd24a')
        g.put(x - 1, y, '#ffe0ee')


def clear_of_pier(x, y):
    x0, y0, x1, y1 = NO_PLANTS
    return not (x0 <= x <= x1 and y0 <= y <= y1) and not (PIER[0] - 14 <= x <= PIER[1] + 14 and y <= PIER_FOOT)


def weed_bed(g, cx, cy, wide, deep, seed, snow=False):
    """Water weed under the surface: fronds swaying up from the bottom, dark through the water, lighter at the tips."""
    rnd = lcg(seed)
    cx, cy = into_water(cx, cy, deep, 6)
    for (x, y), d in deep.items():                                       # the bed shallows the water round it
        e = ((x - cx) / (wide * 1.1)) ** 2 + ((y - cy) / (wide * .55)) ** 2
        if e < 1 and d > 3 and clear_of_pier(x, y):
            g.p[y][x] = blend(g.p[y][x], SHALLOW, .55 if e < .55 else .3 if (x + y) % 2 else 0)
    for _ in range(wide * 2):
        x0 = int(cx + (next(rnd) - .5) * wide * 1.6)
        y0 = int(cy + (next(rnd) - .5) * wide * .7)
        tall = 4 + int(next(rnd) * 6)
        ph = next(rnd) * 6.3
        for k in range(tall):
            x, y = x0 + round(1.3 * math.sin(k * .7 + ph)), y0 - k
            d = deep.get((x, y))
            if d is None or not 2 <= d <= 20 or not clear_of_pier(x, y):
                continue
            stem, tip = ('#2a4a44', '#4a6e5a') if snow else ('#1f5a34', '#5aa850')      # (dull and cold under winter water)
            g.p[y][x] = blend(g.p[y][x], stem if k < tall - 2 else tip, (.5 if snow else .72) if k < tall - 2 else (.4 if snow else .6))
            if k % 3 == 1 and (x + 1, y) in deep:                        # a leaf off the stem
                g.p[y][x + 1] = blend(g.p[y][x + 1], '#2f7440', .55)


def into_water(x, y, deep, d):
    """The nearest point, going toward the lake's middle, that is d steps out from the bank."""
    cx, cy = LAKE[0], LAKE[1]
    for k in range(200):
        t = k / 200
        p = (int(x + (cx - x) * t), int(y + (cy - y) * t))
        if deep.get(p, 0) >= d:
            return p
    return x, y


def clump(g, x, y, n, flowers, deep):
    """Arrowhead standing in the edge water: stems, arrow-shaped leaves, and pickerelweed's purple spikes among them."""
    x, y = into_water(x, y, deep, 3)
    paint(g, rect(x - 2, y + 1, x + 2 * n, y + 1), WATER_L)              # where they stand in the water
    for i in range(n):
        sx, t = x + i * 2, 4 + (i * 3) % 4
        paint(g, rect(sx, y - t, sx, y), LEAF_D)
        lx, ly = sx + (1 if i % 2 else -1), y - t - 1                   # the arrow: a broad head, two barbs below
        paint(g, {(lx, ly - 2), (lx - 1, ly - 1), (lx, ly - 1), (lx + 1, ly - 1), (lx - 1, ly), (lx + 1, ly)}, LEAF)
        g.put(lx, ly - 1, LEAF_L)
        g.put(lx, ly, LEAF_D)
    if flowers:
        fx = x + n
        paint(g, rect(fx, y - 9, fx, y - 6), LEAF_D)
        paint(g, {(fx, y - 12), (fx, y - 11), (fx - 1, y - 11), (fx, y - 10), (fx + 1, y - 10)}, '#8a5ad0')
        g.put(fx, y - 12, '#b48af0')


def duckweed(g, cx, cy, wide, deep, seed):
    """Tiny floating leaves, thick in the middle of a patch and few at its edge."""
    rnd = lcg(seed)
    cx, cy = into_water(cx, cy, deep, 4)
    for _ in range(wide * 5):
        a, r = next(rnd) * 6.3, next(rnd) ** .7 * wide
        x, y = int(cx + math.cos(a) * r), int(cy + math.sin(a) * r * .55)
        if (x, y) in deep and deep[(x, y)] >= 2 and clear_of_pier(x, y):
            g.put(x, y, LEAF_L if next(rnd) < .6 else LEAF)


def planks(g, pts, snow):
    """The pier's boards, laid across it: rows of planks, a gap between rows, nails at the ends."""
    rnd = lcg(808)
    for x, y in sorted(pts):
        row = (y - END[1]) // 4
        if (y - END[1]) % 4 == 3:
            c = PLANK_DD
        else:
            c = PLANK if row % 2 else blend(PLANK, PLANK_L, .35)
            if (x + row * 13) % 29 == 0:
                c = PLANK_D                                             # where two planks meet
            elif next(rnd) < .06:
                c = PLANK_D if next(rnd) < .5 else PLANK_L                # grain
        g.put(x, y, c)
    for y in range(END[1] + 1, PIER_FOOT, 4):                           # nails over the posts below
        for x in ((PIER[0] + 1, PIER[1] - 1) if y > END[3] else (END[0] + 2, PIER[0] + 1, PIER[1] - 1, END[2] - 2)):
            g.put(x, y, STEEL_D)
    paint(g, rect(END[0], END[1], END[2], END[1]), '#dcb983')           # the far edge catches the light
    paint(g, {(x, y) for x, y in pts if x == PIER[0] and y > END[3]} | rect(END[0], END[1], END[0], END[3]), '#dcb983')
    paint(g, {(x, y) for x, y in pts if x == PIER[1] and y > END[3]} | rect(END[2], END[1], END[2], END[3]), PLANK_D)
    if snow:                                                            # snow on the boards, trodden down the middle
        rnd = lcg(909)
        mid = (PIER[0] + PIER[1]) / 2
        for x, y in sorted(pts):
            k = next(rnd)
            gap = (y - END[1]) % 4 == 3
            if abs(x + .5 - mid) < 6 + .7 * math.sin(y * .45) and (y > END[3] or y > END[1] + 8):
                c = g.p[y][x]                                           # trodden: the boards show through, grey with it
                g.put(x, y, blend(c, SNOW_D, .7) if k < .2 else SNOW_D if gap else blend(SNOW, SNOW_D, .5) if k < .55 else SNOW)
            else:
                g.put(x, y, SNOW_D if gap and k < .8 else SNOW_L if k < .3 else SNOW)


def post(g, x, y, snow):
    """A post of the pier standing in the water, its top at (x, y), three pixels wide."""
    paint(g, rect(x - 1, y - 1, x + 3, y + 5), '#1a1020')
    paint(g, rect(x, y, x + 2, y + 1), SNOW_L if snow else WOOD_L)
    paint(g, rect(x, y + 2, x + 2, y + 4), WOOD_D)
    g.put(x, y + 2, WOOD)
    if not snow:
        paint(g, {(x - 2, y + 6), (x - 1, y + 6), (x + 3, y + 6), (x + 4, y + 6)}, WATER_L)


def boat(snow=False):
    """A rowing boat seen from above, its bow up, oars shipped along its sides."""
    im = Img(18, 36)
    hull = poly([(9, 1), (13.5, 5), (16, 12), (16, 27), (14, 33), (4, 33), (2, 27), (2, 12), (4.5, 5)])
    shade(im, hull, WOOD, WOOD_L, WOOD_D, hd=1, ld=1)
    inside = poly([(9, 4), (12.5, 7), (14, 13), (14, 27), (12.4, 31), (5.6, 31), (4, 27), (4, 13), (5.5, 7)])
    paint(im, inside, PLANK)
    for y in range(9, 31, 3):                                            # ribs
        paint(im, {(x, y) for x, yy in inside for x in [x] if yy == y}, PLANK_D)
    for y in (12, 23):                                                   # two seats across
        paint(im, rect(4, y, 14, y + 1), WOOD_L)
        paint(im, rect(4, y + 2, 14, y + 2), WOOD_D)
    paint(im, rect(3, 30, 15, 31) & inside | rect(5, 30, 13, 31), WOOD_L)   # the stern's seat
    for x0 in (5, 12):                                                   # the oars, along the sides
        paint(im, rect(x0, 9, x0, 27), '#e8c692')
        paint(im, rect(min(x0, x0 + (1 if x0 == 5 else -1)), 25, max(x0, x0 + (1 if x0 == 5 else -1)), 28), '#d0a86a')   # their blades
    im.put(9, 1, WOOD_L)
    if snow:
        paint(im, {(x, y) for x, y in inside if (x * 7 + y * 3) % 5 and y not in (12, 13, 23, 24)}, SNOW)
        paint(im, rect(4, 12, 14, 12) | rect(4, 23, 14, 23), SNOW_L)
    return outline(im)


def exitmat(ground, snow):
    """The way out: the path itself where it leaves the shore, a few stones round it and an arrow cut in it,
    pointing out. Cut from the ground it lies on, so it is the path to the pixel."""
    ax, ay = MAT_AT
    im = crop(ground, ax, ay, ax + 23, ay + 11)
    cut, lit, rim = (winter.SNOW_DD, SNOW_L, SNOW_D) if snow else (DIRT_DD, DIRT_L, DIRT_D)
    dither(im, rect(0, 0, 23, 11) - rect(1, 1, 22, 10), rim)
    arrow = rect(11, 1, 12, 5) | {(x, y) for y, (a, b) in enumerate(((7, 16), (8, 15), (9, 14), (10, 13), (11, 12)), 5) for x in range(a, b + 1)}
    for x, y in arrow:
        if (x, y + 1) not in arrow:
            im.put(x, y + 1, lit)
    paint(im, arrow, cut)
    for x, y in ((0, 0), (22, 0), (0, 10), (22, 10)):                    # a stone at each corner
        paint(im, rect(x, y, x + 1, y + 1), STONE)
        im.put(x, y, SNOW_L if snow else STONE_L)
        im.put(x + 1, y + 1, STONE_D)
    return im


def round_tree(kind, snow=False):
    """A round tree, trunk and crown as one picture, the foot of the trunk at its bottom middle."""
    if snow:
        return winter.snowy(round_tree(kind), 3)
    c = crown(150 + kind * 17, 10 + kind % 3 * 1.8, dark=.05 + kind % 2 * .12)
    t = trunk(8 + kind % 3)
    im = Img(max(c.w, t.w) + 2, c.h + t.h - 4)
    im.paste(t, (im.w - t.w) // 2, im.h - t.h)
    im.paste(c, (im.w - c.w) // 2, 0)
    return fit(im)[0]


def shore_tree(x, kind, snow):
    return fir(1200 + x, kind, snow) if kind >= 6 else round_tree(kind, snow)


def land(snow):
    """The ground and the layer that goes over the walkers, in one season. Returns them, the tile, and the path."""
    tile = forest_tile(snow)
    g = Img(W, H)
    for y in range(H):
        for x in range(W):
            g.p[y][x] = tile.p[y % 32][x % 32]
    front = Img(W, H)
    meadow = poly(MEADOW)
    if snow:
        snowfield(g, meadow, 17)
    else:
        lawn(g, meadow, 31)

    water = lake_set()
    out = spread(water, 4)
    # the bank: a line of mud round the water, wider where the pier leaves the shore (a little sandy beach)
    bank = {p for p, k in out.items() if 0 < k <= 2 and p in meadow}
    beach = (ell(200, 244, 34, 11) | ell(176, 238, 16, 7) | ell(226, 238, 14, 6)) & meadow - water
    if snow:
        paint(g, {p for p, k in out.items() if k == 1 and p in meadow}, SNOW_D)
        dither(g, {p for p, k in out.items() if k == 2 and p in meadow}, SNOW_D)
    else:
        paint(g, beach, SAND)
        dither(g, edge(beach, 0, -1) | edge(beach, 0, 1) | edge(beach, 1, 0) | edge(beach, -1, 0), GRASS)
        rnd = lcg(55)
        for x, y in sorted(beach):
            v = next(rnd)
            if v < .04:
                g.put(x, y, SAND_D)
            elif v > .97:
                g.put(x, y, SAND_L)
        paint(g, {p for p, k in out.items() if k == 1 and p in meadow}, DIRT_D)
        dither(g, {p for p, k in out.items() if k == 2 and p in meadow and p not in beach}, DIRT_D)
        dither(g, {p for p, k in out.items() if k == 2 and p in beach}, SAND_D)

    # the water: light in the shallows, darker out in the middle, the far bank's shade and its trees reflected
    deep = depth(water)
    cold = (lambda c: blend(c, '#5b7f9a', .28)) if snow else (lambda c: col(c))
    for (x, y), d in deep.items():
        n = d + 3.5 * math.sin(x * .045 + y * .09) + 2.5 * math.sin(x * .12 - y * .07 + 1)      # the bottom is not even
        if d <= 3 or (d == 4 and (x + y) % 2 == 0):
            c = SHALLOW
        elif n < 15 or (n < 18 and (x + y) % 2):
            c = WATER
        elif n < 30 or (n < 33 and (x + y) % 2):
            c = DEEP
        else:
            c = DEEPER
        g.p[y][x] = cold(c)
    top = {}
    for x, y in water:
        top[x] = min(top.get(x, y), y)
    for x, y in water:                                                   # the shade under the far bank, and the left one
        if y < LAKE[1] and y - top[x] <= 1 or (x - 1, y) not in water and x < LAKE[0]:
            g.p[y][x] = cold(WATER_D)
    for fx, _, tall in BACK_FIRS:                                        # the far bank's firs, upside down in the water
        half, down = tall * .34 + 1, tall * .5
        for x in range(int(fx - half), int(fx + half) + 1):
            if x not in top:
                continue
            for y in range(top[x] + 2, int(top[x] + down)):
                if abs(x + .5 - fx) <= half * (1 - (y - top[x]) / down) and (x, y) in water:
                    g.p[y][x] = blend(g.p[y][x], REFLECT, .45 if (x + y) % 2 else .3)
    rnd = lcg(77)
    for _ in range(190):                                                 # ripples, and glints of light
        x, y = int(40 + next(rnd) * 320), int(60 + next(rnd) * 170)
        n = 2 + int(next(rnd) * 4)
        if all((x + i, y) in water and deep[(x + i, y)] > 5 for i in range(n + 1)):
            c = cold(WATER_L) if deep[(x, y)] < 20 else cold(blend(WATER_L, WATER, .35))
            paint(g, rect(x, y, x + n, y), c)
            if next(rnd) < .2:
                g.put(x + n // 2, y - 1, '#e2f6ff')
    for i, (x, y, wide) in enumerate(WEEDS):                             # weed under the water (under the ice's rim in winter)
        weed_bed(g, x, y, wide, deep, 300 + i, snow)
    if snow:                                                             # a rim of thin ice along the banks
        for (x, y), d in deep.items():
            lip = 3 + 2 * math.sin(x * .13 + y * .05) + math.sin(x * .37 + y * .21)
            if d <= lip:
                c = winter.ICE_L if d <= 1 else winter.ICE if d < lip - 1 else winter.ICE_D
                if d > 1 and (x * 5 + y * 3) % 23 == 0:
                    c = winter.ICE_D                                     # a crack
                g.put(x, y, c)
            elif d <= lip + 1 and (x + y) % 2 == 0:
                g.put(x, y, winter.ICE_D)
    else:
        for i, (x, y, wide) in enumerate(DUCKWEED):
            duckweed(g, x, y, wide, deep, 400 + i)
        for cx, cy, fl, r in PADS:
            lily(g, cx, cy, fl, r)
        for x, y, n, fl in CLUMPS:
            clump(g, x, y, n, fl, deep)
    for cx, cy, r in FROG_PADS:                                          # the frog's pads, in winter too (it hops there all year)
        lily(g, cx, cy, False, r)
    for cx, cy in LOTUS:                                                 # the lotus flowers, all year
        lotus(g, cx, cy, snow)
    for x, y, tall in REEDS:
        reeds(g, x, y, tall, snow)
    for x, seed in ROCKS:                                                # stones half in the water, along the near bank (props: scene)
        y = max(yy for xx, yy in water if xx == x)
        if not snow:
            paint(g, {(x - 6, y + 1), (x - 5, y + 1), (x + 6, y + 1), (x + 7, y + 1)}, WATER_L)

    # the pier: posts in the water, the boards on them, its shadow on the water, the boat tied up by it
    boards = deck()
    for y in POSTS:
        post(g, PIER[0] - 3, y, snow)
        post(g, PIER[1] + 1, y, snow)
    for x in (END[0] - 2, END[0] + 14, END[2] - 15, END[2] - 0):
        post(g, x - 1, END[3] - 1, snow)
    for x, y in boards:
        if (x + 1, y + 1) not in boards and (x + 1, y + 1) in water:
            darken(g, {(x + 1, y + 1), (x + 2, y + 1), (x + 1, y + 2)}, .3)
    planks(g, boards, snow)
    front_face = {(x, y) for x in range(END[0], END[2] + 1) for y in (END[3] + 1, END[3] + 2) if not PIER[0] <= x <= PIER[1]}
    paint(g, front_face, WOOD_D)
    paint(g, {(x, END[3] + 3) for x in range(END[0], END[2] + 1) if not PIER[0] <= x <= PIER[1]}, '#1a1020')
    paint(g, {(x, y) for x, y in edge(boards, -1, 0) | edge(boards, 1, 0) if y > END[3] + 2 and y < LAKE[1] + LAKE[3] - 8}, PLANK_DD)
    paint(g, rect(END[0] - 1, END[1], END[0] - 1, END[3] + 3) | rect(END[2] + 1, END[1], END[2] + 1, END[3] + 3) | rect(END[0] - 1, END[1] - 1, END[2] + 1, END[1] - 1), '#1a1020')
    b = boat(snow)
    bx, by = BOAT_AT
    darken(g, {(x, y) for x, y in ell(bx + b.w / 2 + 1.5, by + b.h / 2 + 1.5, b.w / 2, b.h / 2)}, .3)
    g.paste(b, bx, by)
    g.line(bx + 9, by + 1, PIER[0] - 2, 147, '#e8c692')                # its rope, to the first post
    if not snow:
        paint(g, {(bx - 2, by + 20), (bx - 3, by + 21), (bx + b.w + 1, by + 26), (bx + b.w + 2, by + 27)}, WATER_L)

    # the path from the pier to the way out
    way = stroke(PATH, 12.4) & (meadow | rect(170, 330, 230, 352))
    for side in SIDE_PATHS:
        way |= stroke(side, 6.2) & meadow
    way -= water
    if snow:
        trodden = Img(W, H)
        path(trodden, way, 12)
        trodden = winter.recolour(trodden, grass=False, leaves=False, water=False)
        for x, y in way:
            g.p[y][x] = trodden.p[y][x]
    else:
        path(g, way, 12)

    # (the far bank's firs and the trees down the sides are props, walked round: `bank_trees`; here their shade)
    for x, y, tall in BACK_FIRS + SIDE_TREES:
        cast(g, x + 2, y - 1, 9, 3, .22)
    for x, y, tall in FRONT_FIRS:
        im = fir(700 + x, tall, snow)
        front.paste(im, x - im.w // 2, y - im.h)
    return g, front, tile, way


# --------------------------------------------------------------------- things
# The rods a player can own (T.fishing.rods): the one at the pier's end is drawn as the best they bought.
# kind: (the rod, its grip, its tip)
RODS = {'wooden': ('#8a5a30', '#d9b77a', '#e0483a'), 'bamboo': ('#9a9a3a', '#5a6a2a', '#e0483a'),
        'carbon': ('#1c1f2c', '#c03030', '#7ff0e0'), 'golden': ('#e0a820', '#fff1a0', '#ffffff'),
        'leaping': ('#3a2a1e', '#c8d0dc', '#ff9ab0'),          # (built at the River's mill: ironwood with a silver reel)
        'stormcaller': ('#3e5a94', '#3a2a2a', '#8ae8ff'),      # (and made of it: storm-blue steel, a dark leather grip, its tip aglow)
        'leviathan': ('#d8dcec', '#1e3a4e', '#3ae0d0')}        # (and of that: pearl, a grip of sharkskin, the deep's teal light)


def rod_frame(i, snow=False, kind='wooden', bare=False):
    """The fishing spot: a rod in a forked holder at the pier's end, its line out in the water and the float
    bobbing (three frames), and a bucket beside it with a fish's tail showing."""
    im = Img(48, 44)
    # the rod, from its handle by the post up through the fork to its tip over the water (none: `bare`)
    shaft, grip, tip = RODS[kind]
    if bare:
        shaft = grip = tip = None
    draw_rod = not bare
    if draw_rod:
        im.line(38, 40, 13, 3, shaft)
    if draw_rod:
        im.line(37, 40, 31, 31, blend(shaft, '#000000', .25) if kind != 'golden' else '#b07a10')
    if draw_rod and kind == 'bamboo':                                                                 # its joints
        for k in (8, 16, 24):
            im.put(round(38 - k * 25 / 37), 40 - k, '#5a6a2a')
    if draw_rod and kind == 'golden':                                                    # a shine along it
        for k in (6, 14, 22):
            im.put(round(38 - k * 25 / 37), 40 - k, '#fff8c0')
    if draw_rod:
        paint(im, {(36, 39), (37, 39), (37, 40), (36, 38), (38, 40)}, grip)              # the grip
        paint(im, {(33, 34), (34, 34), (33, 35), (34, 35)}, STEEL_L)                     # the reel
        im.put(34, 35, STEEL_D)
        im.put(13, 3, tip)                                                               # its tip
    # the holder: a short post with a fork at the top
    paint(im, rect(36, 31, 38, 43), WOOD)
    paint(im, rect(36, 31, 36, 43), WOOD_L)
    paint(im, rect(38, 31, 38, 43), WOOD_D)
    paint(im, {(35, 29), (35, 30), (39, 29), (39, 30)}, WOOD)
    paint(im, rect(35, 42, 39, 43), WOOD_D)
    # the bucket, a fish's tail out of the water in it
    body = rect(3, 35, 11, 42) | rect(2, 35, 12, 36)
    shade(im, body, '#8a95ab', '#c0c8d8', '#5a637a')
    paint(im, rect(2, 38, 12, 38), STEEL_D)
    paint(im, ell(7, 34.5, 5.5, 1.7), STEEL_D)
    paint(im, ell(7, 34.6, 4.4, 1.0), WATER)
    tail = {(7, 33), (7, 32), (6, 31), (8, 31), (5, 30), (9, 30), (5, 29), (9, 29)}
    paint(im, tail, '#7f9ab8')
    paint(im, {(6, 31), (5, 30), (5, 29)}, '#c4d4e6')
    out = outline(im)
    if snow:
        out = winter.caps(winter.recolour(out, grass=False, water=False, dirt=False), 2, rim=True)
    if bare:
        return out
    # the line, the float and the rings round it, on the water ahead of the pier: drawn bare, after the outline
    fx, fy = 9, 13 + (0, 1, 0)[i]
    rings = ((), ((fx - 3, fy + 3), (fx + 4, fy + 3)), ((fx - 5, fy + 3), (fx + 6, fy + 3), (fx - 4, fy + 4), (fx + 5, fy + 4)))[i]
    paint(out, set(rings) | {(fx - 1, fy + 3), (fx + 2, fy + 3)}, WATER_L)
    for k in range(1, fy - 4):
        t = k / (fy - 4)
        out.put(round(13 - t * 3.6 + math.sin(t * math.pi) * .9), 3 + k, '#e8f8ff')
    bob = Img(4, 5)
    paint(bob, rect(1, 1, 2, 2), '#e0483a')
    bob.put(1, 1, '#ff8a6a')
    paint(bob, rect(1, 3, 2, 3), '#ffffff')
    out.paste(outline(bob), fx - 1, fy - 1)
    return out


def rod(snow=False, kind='wooden'):
    return strip([rod_frame(0, snow, kind)] * 3)            # (held still: its float's bobbing in rings is a bite's now, tools/art/river.py float_bite)


def rod_stand(snow=False):
    """While the hero fishes: the holder and the bucket, the rod gone from it (three frames like the rod's)."""
    return strip([rod_frame(0, snow, bare=True)] * 3)


def fishshop(snow=False):
    """The fishing shop: a stall with a blue and white awning, a counter of fish on ice, a pot of worms,
    rods leaning on its side and a sign with a hooked fish on top."""
    im = Img(48, 44)
    # the posts and the back wall
    for x in (3, 43):
        paint(im, rect(x, 12, x + 1, 41), WOOD)
        paint(im, rect(x, 12, x, 41), WOOD_L)
    paint(im, rect(5, 14, 42, 28), WOOD_D)
    for y in (17, 21, 25):
        paint(im, rect(5, y, 42, y), WOOD_DD)
    # hooks on the wall with a fish hanging from each
    for x, c in ((10, '#7fb0d8'), (20, '#c8a040'), (30, '#7fa860')):
        im.put(x, 15, STEEL_L)
        paint(im, {(x, 16), (x, 17)}, STEEL)
        fish = {(x - 1, 18), (x, 18), (x + 1, 18), (x - 1, 19), (x, 19), (x + 1, 19), (x - 1, 20), (x, 20), (x + 1, 20), (x, 21), (x - 1, 22), (x + 1, 22)}
        paint(im, fish, c)
        im.put(x, 19, '#1a1020')
    # the awning: blue and white stripes, scalloped at the front
    aw = rect(0, 5, 47, 11)
    for x, y in aw:
        im.put(x, y, '#3f7fc0' if (x // 4) % 2 == 0 else '#f4f4f0')
    for x in range(0, 48):
        if x % 4 in (1, 2):
            im.put(x, 12, '#3f7fc0' if (x // 4) % 2 == 0 else '#f4f4f0')
    paint(im, rect(0, 5, 47, 5), '#2c5c94')
    # the counter: planks, ice and fish laid on it, a pot of worms
    counter = rect(2, 29, 45, 41)
    shade(im, counter, WOOD, WOOD_L, WOOD_DD)
    for x in (12, 24, 36):
        paint(im, rect(x, 32, x, 41), WOOD_D)
    paint(im, rect(4, 27, 30, 29), '#dff4ff')
    paint(im, rect(4, 29, 30, 29), '#a8d4ec')
    for x, c in ((6, '#c0c8d8'), (14, '#e08a5a'), (22, '#c0c8d8')):
        f = {(x + k, 27) for k in range(6)} | {(x + 1 + k, 26) for k in range(4)} | {(x + 6, 26), (x + 6, 28)}
        paint(im, f, c)
        im.put(x + 1, 26, '#1a1020')
    pot = rect(34, 24, 41, 29)
    shade(im, pot, '#a0603a', '#c07a4a', '#7a4428')
    paint(im, rect(35, 24, 40, 24), '#5a3020')
    paint(im, {(36, 23), (37, 22), (38, 23), (39, 22)}, '#e08aa0')                        # worms
    # the sign on top: a fish on a hook
    sign = rect(16, 0, 31, 5)
    shade(im, sign, '#fff1c8', '#ffffff', '#e4d09c')
    paint(im, {(20, 2), (21, 2), (22, 2), (23, 2), (24, 3), (23, 3), (22, 3), (21, 3), (20, 3), (25, 2), (25, 4), (19, 3)}, '#3f9cc0')
    paint(im, {(27, 1), (27, 2), (27, 3), (26, 4)}, STEEL_D)
    out = outline(im)
    return winter.snowy(out, 2) if snow else out


def fishlog(snow=False):
    """The Fish log: a notice board with a little roof, a fish over it, the catches pinned to it."""
    im = Img(32, 36)
    for x in (4, 26):                                                    # the posts
        paint(im, rect(x, 8, x + 1, 33), WOOD)
        paint(im, rect(x, 8, x, 33), WOOD_L)
    paint(im, rect(3, 33, 6, 34) | rect(25, 33, 28, 34), WOOD_D)
    roof = poly([(0, 9), (16, 2), (32, 9)])
    shade(im, roof, WOOD, WOOD_L, WOOD_D)
    paint(im, rect(1, 9, 30, 9), WOOD_DD)
    board = rect(3, 11, 28, 27)
    paint(im, board, WOOD_DD)
    paint(im, rect(4, 12, 27, 26), '#c9a56f')
    # the papers: a fish drawn on the biggest, lines on the others
    for (a, b, c, d), tone in (((5, 13, 15, 21), PAGE), ((17, 13, 26, 18), '#dff0ff'), ((17, 20, 25, 25), PAGE), ((6, 22, 14, 25), '#ffe9b0')):
        paint(im, rect(a, b, c, d), tone)
        paint(im, rect(a, d, c, d), PAGE_D)
        im.put((a + c) // 2, b, '#e0483a')                               # its pin
    fish = {(7, 17), (8, 16), (9, 16), (10, 16), (11, 17), (12, 18), (11, 18), (10, 18), (9, 18), (8, 18), (8, 17), (9, 17), (10, 17), (13, 16), (13, 18), (13, 17)}
    paint(im, fish, '#3f9cc0')
    im.put(8, 16, '#8fd3e6')
    im.put(11, 17, '#1a1020')
    for y in (15, 17):
        paint(im, rect(18, y, 25 - (y % 3), y), INK)
    for y in (21, 23):
        paint(im, rect(18, y, 24 - (y % 2), y), INK)
    paint(im, rect(7, 23, 13, 23), INK)
    # a wooden fish over the roof's peak
    sign = poly([(10, 2.5), (14, 0), (19, 0), (22, 2.5), (19, 5), (14, 5)]) | {(23, 0), (23, 1), (23, 4), (23, 5), (22, 1), (22, 4)}
    paint(im, sign, '#3f9cc0')
    paint(im, {(x, y) for x, y in sign if y <= 1}, '#8fd3e6')
    paint(im, {(x, y) for x, y in sign if y >= 4}, '#2c7aa3')
    im.put(13, 2, '#1a1020')
    out = outline(im)
    return winter.snowy(out, 2) if snow else out


def fishboard(snow=False):
    """The fishing leaderboard: a standing board with a gold, a silver and a bronze row, a cup on top."""
    im = Img(28, 38)
    for x in (4, 22):                                                    # the legs
        paint(im, rect(x, 30, x + 1, 37), WOOD)
        paint(im, rect(x, 30, x, 37), WOOD_L)
    board = rect(1, 9, 26, 31)
    shade(im, board, WOOD, WOOD_L, WOOD_D)
    paint(im, rect(3, 11, 24, 29), '#3a2a22')                            # the dark face the rows are on
    for i, (medal, hi) in enumerate((('#ffd24a', '#fff6c8'), ('#c0c8d8', '#ffffff'), ('#d08a4a', '#f0b680'))):
        y = 13 + i * 6
        paint(im, rect(5, y, 7, y + 2), medal)                            # the medal
        im.put(5, y, hi)
        paint(im, rect(10, y + 1, 22 - i * 2, y + 1), '#e8d8b8')          # the name, a line
        paint(im, rect(10, y + 2, 16 - i, y + 2), '#8a7a60')
    # the cup on top, on a little plinth
    paint(im, rect(10, 7, 17, 8), WOOD_D)
    cup = rect(9, 0, 18, 3) | rect(10, 4, 17, 4) | rect(11, 5, 16, 5) | rect(13, 6, 14, 6)
    paint(im, cup, '#ffd24a')
    paint(im, rect(10, 0, 11, 3), '#fff6c8')
    paint(im, rect(16, 1, 18, 4) & cup | {(17, 4), (16, 5)}, '#e89a2c')
    paint(im, {(7, 1), (7, 2), (8, 3), (20, 1), (20, 2), (19, 3)}, '#ffd24a')       # its handles
    out = outline(im)
    return winter.snowy(out, 2) if snow else out


def frog(jump=False):
    """The frog on the lily pads, facing the viewer: big eyes on top, a smile, a pale belly; in a hop its legs hang out."""
    sit = ("..GGG...GGG..",
           ".GWWKG.GWWKG.",
           ".GWWWGGGWWWG.",
           "GGHHGGGGGHHGG",
           "GGGDDDDDDDGGG",
           "GLLLLLLLLLLLG",
           "GLLLLLLLLLLLG",
           "DGLLLLLLLLLGD",
           "DDGGG...GGGDD",
           ".DD.......DD.")
    hop = ("..GGG...GGG..",
           ".GWWKG.GWWKG.",
           ".GWWWGGGWWWG.",
           "GGHHGGGGGHHGG",
           ".GGDDDDDDDGG.",
           ".GLLLLLLLLLG.",
           "..GLLLLLLLG..",
           "..DD.....DD..",
           ".DD.......DD.",
           "DD.........DD")
    pal_ = {'G': '#5cb83c', 'H': '#8fe05a', 'D': '#2f6a2a', 'L': '#d8f0a0', 'W': '#ffffff', 'K': '#1a1020'}
    im = Img(15, 12)
    for y, row in enumerate(hop if jump else sit):
        for x, c in enumerate(row):
            if c in pal_:
                im.put(x + 1, y + 1, pal_[c])
    return outline(im)


def fish_shade():
    """A fish seen through the water, facing right: only its dark shape (the page makes it faint)."""
    im = Img(13, 6)
    body = ell(7, 2.5, 4.6, 2.1) | {(1, 0), (1, 1), (2, 1), (1, 4), (1, 5), (2, 4), (2, 2), (2, 3), (3, 2), (3, 3)}
    paint(im, body, '#0e3a5c')
    paint(im, {(x, y) for x, y in body if y == 2 and x > 4}, '#1b5478')
    return im


def swim_cells():
    """Where fish may swim: SWIM_CELL squares whose middle is deep water clear of the pier and the boat."""
    water = lake_set()
    deep = depth(water)
    bx, by = BOAT_AT
    out = []
    for y in range(0, H, SWIM_CELL):
        for x in range(0, W, SWIM_CELL):
            cx, cy = x + SWIM_CELL // 2, y + SWIM_CELL // 2
            if deep.get((cx, cy), 0) < 7 or not clear_of_pier(cx, cy) or (bx - 10 <= cx <= bx + 30 and by - 10 <= cy <= by + 48):
                continue
            out.append([cx, cy])
    for cx, cy, r in FROG_PADS:
        if deep.get((cx, cy), 0) < r + 2 or not clear_of_pier(cx, cy):
            sys.exit(f'lake: a frog pad at ({cx}, {cy}) is not well in the water')
    return out


def tackle(snow=False):
    """The fishing level: a wooden bucket with rods standing in it, a tin of bait and a jar of worms by it."""
    im = Img(24, 30)
    # the rods first, standing up out of the bucket at angles, each its own colour (lake's RODS)
    for (x0, x1, y1), kind in (((8, 3, 1), 'bamboo'), ((11, 13, 0), 'wooden'), ((14, 21, 3), 'carbon')):
        shaft, grip, tip = RODS[kind]
        im.line(x0, 18, x1, y1, shaft)
        im.put(x1, y1, tip)
    paint(im, {(15, 14), (16, 14), (15, 15), (16, 15)}, STEEL_L)                      # a reel on the carbon one
    im.put(16, 15, STEEL_D)
    # the bucket: staves and two iron hoops
    body = rect(5, 16, 17, 27) | rect(6, 28, 16, 28)
    shade(im, body, WOOD, WOOD_L, WOOD_D)
    for x in (8, 11, 14):
        paint(im, rect(x, 17, x, 27), WOOD_D)
    paint(im, rect(5, 18, 17, 18) | rect(5, 25, 17, 25), STEEL_D)
    paint(im, rect(5, 16, 17, 16), WOOD_DD)
    # a tin of bait (worms out over its rim) and a jar of sweetcorn
    tin = rect(17, 23, 22, 28)
    shade(im, tin, '#8a95ab', '#c0c8d8', '#5a637a')
    paint(im, rect(17, 25, 22, 26), '#d8262e')
    paint(im, {(18, 22), (19, 21), (20, 22), (21, 21)}, '#ff9ab0')
    jar = rect(1, 22, 5, 28)
    paint(im, jar, '#cfe8f0')
    paint(im, rect(2, 24, 4, 28), '#ffd24a')
    paint(im, rect(1, 22, 5, 22), '#8a5a30')
    out = outline(im)
    return winter.snowy(out, 2) if snow else out


# ------------------------------------------------------------- putting it down
def placed(row, img):
    pid, name, sprite, at, spot, face = row
    frames, ms = STRIPS.get(sprite.split('-')[0], (1, 0))
    if frames == 1:
        img, at = fit(img, at)
    wide = img.w // frames
    top = next(y for y, r in enumerate(img.p) if any(c[3] for c in r))
    p = {'name': name, 'sprite': sprite, 'img': img, 'at': at, 'size': (wide, img.h), 'base': at[1] if pid in UNDER else at[1] + img.h - 1, 'spot': spot,
         'face': face, 'label': (at[0] + wide // 2, at[1] + top - 1)}
    if frames > 1:
        p.update(frames=frames, ms=ms)
    if pid == 'rod':
        p['spots'] = ROD_SPOTS
    return p


def scene(snow, ground):
    """One season's places and props. In winter every picture has a name of its own ('<name>-winter')."""
    tag = '-winter' if snow else ''
    cold = (lambda im: winter.snowy(im, 2)) if snow else (lambda im: im)
    draw = {'rod': lambda: rod(snow), 'fishlog': lambda: fishlog(snow), 'tackle': lambda: tackle(snow), 'fishboard': lambda: fishboard(snow), 'fishshop': lambda: fishshop(snow), 'chest': lambda: cold(chest()), 'exitmat': lambda: exitmat(ground, snow)}
    places = {}
    for row in PLACES:
        pid, name, sprite, at, spot, face = row
        places[pid] = placed((pid, name, sprite + tag, at, spot, face), draw[sprite]())
    places['chest'].update(open=f'chest-open{tag}', open_img=cold(chest(True)))
    places['fishboard'].update(img=boardlights.gooseneck(places['fishboard']['img'], 8))     # (a reading lamp over it)
    places['fishlog'].update(img=boardlights.eave_light(places['fishlog']['img'], 10, 8, 23))     # (a brass light under its eave, as the casino board's)
    props = []

    def prop(sprite, img, at, shake=None):
        img, at = fit(img, at)
        props.append({'sprite': sprite + tag, 'img': img, 'at': at, 'size': (img.w, img.h), 'base': at[1] + img.h - 1, **({'shake': shake} if shake else {})})

    for x, y in LAMPS:
        prop('lantern' if x < 200 else 'lantern-r', cold(lantern() if x < 200 else flip(lantern())), (x, y))
    # what can be shaken (js/game/forage.js): the shore's trees and bushes, and the stones at the water's edge
    for i, (x, y, kind) in enumerate(SHORE_TREES):                        # (the first 8: not the four on the side banks)
        im = shore_tree(x, kind, snow)
        prop(f'tree-{x}', im, (x - im.w // 2, y - im.h + 1), 'tree' if i < 8 else None)
    for x, y, seed in BUSHES:
        prop(f'bush-{seed}', cold(bush(seed)), (x, y), 'bush')
    water = lake_set()
    for x, seed in ROCKS:
        y = max(yy for xx, yy in water if xx == x)
        im = cold(rock(seed))
        prop(f'rock-{seed}', im, (x - im.w // 2, y - 4 - (im.h - rock(seed).h)), 'rock')
    for name, at in CRATES:
        prop(name, cold(crate() if name == 'crate' else barrel()), at)
    prop('log', cold(log()), LOG)
    for sprite, im, at in bank_trees(snow):
        props.append({'sprite': sprite, 'img': im, 'at': at, 'size': (im.w, im.h), 'base': at[1] + im.h - 1})
    if snow:
        props.append({'sprite': 'snowman', 'img': snowman(), 'at': SNOWMAN, 'size': (snowman().w, snowman().h), 'base': SNOWMAN[1] + snowman().h - 1})
    # lamp posts along the paths, lit at night (tools/art/lamps.py); the snowman's corner kept free in summer too
    feet, off = walkable(), lamps.clear_of([PATH], 14) 
    side_off = lamps.clear_of(SIDE_PATHS, 9)
    sx, sy = SNOWMAN
    ok = lambda x, y: (all((x + dx, y + dy) in feet for dx in range(-4, 5) for dy in range(-3, 2)) and off(x, y) and side_off(x, y)
                       and not (sx - 12 <= x <= sx + 28 and sy + 12 <= y <= sy + 32))
    spots = [p for o in (19, 24, 30) for p in lamps.along(PATH[1:], 22, o, phase=.3)]
    spots += [p for side in SIDE_PATHS for o in (12, 16, 20) for s_ in (1, -1) for p in lamps.along(side, 23, o, phase=.6, start_side=s_)]
    lamps.add('lake', props, places, spots, ok, sprite='lantern' + tag, img=cold(lantern()), spacing=40)
    return places, props


def shadows(g, places, props):
    """What stands on the shore throws a little shadow on it."""
    for p in list(places.values()) + props:
        if p['sprite'].startswith(('exitmat', 'rod', 'snowman', 'rock-')):
            continue
        w = p['size'][0]
        if p['sprite'].startswith('tree-'):
            w = 14
        cast(g, p['at'][0] + p['size'][0] / 2 + 1.5, p['base'] + .5, w / 2 + 1, 2.4, .24)
    cast(g, 208, 124, 6, 1.6, .22)                                       # the rod's post and the bucket on the boards
    cast(g, 184, 124, 6, 1.6, .22)


def solid_feet(props):
    solid = set()
    for x0, y0, x1, y1 in FEET.values():
        solid |= rect(x0, y0, x1, y1)
    for p in props:
        if p['sprite'] == 'snowman':
            continue
        if p['sprite'].startswith('tree-'):
            cx = p['at'][0] + p['size'][0] // 2
            solid |= rect(cx - 4, p['base'] - 3, cx + 4, p['base'])
        else:
            solid |= rect(p['at'][0] + 1, p['base'] - 4, p['at'][0] + p['size'][0] - 2, p['base'])
    return solid


def walkable():
    """Where feet may be: the shore (not the water, nor the woods' edge) and the pier."""
    meadow = poly(MEADOW)
    water = lake_set()
    wet = {p for p, k in spread(water, 5).items()}
    return {(x, y) for x, y in meadow_inner(meadow) - wet if y >= SHORE_TOP} | deck()


def walk_rows(props):
    ground = walkable()
    solid = solid_feet(props)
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


def check_banks():
    """Stops if a tree drawn into the ground (one nobody can walk round) stands where somebody walks."""
    ground = walkable()
    for x, y, tall in BACK_FIRS + SIDE_TREES:
        if any((x + dx, y + dy) in ground for dx in range(-8, 9) for dy in range(-4, 3)):
            sys.exit(f'lake: the tree at {(x, y)} on the bank stands where the character walks')


def check_layout(rows, places, front):
    def is_open(x, y):
        return 0 <= y // CELL < len(rows) and 0 <= x // CELL < len(rows[0]) and rows[y // CELL][x // CELL] == '1'

    def hidden(x, y):
        return any(front.get(px_, py_)[3] for px_ in range(x - 8, x + 8) for py_ in range(y - 21, y + 1))

    if not is_open(*SPAWN) or hidden(*SPAWN):
        sys.exit(f'lake: the start {SPAWN} is not on open ground in plain view')
    seen = {(SPAWN[0] // CELL, SPAWN[1] // CELL)}
    todo = list(seen)
    while todo:
        cx, cy = todo.pop()
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            q = (cx + dx, cy + dy)
            if q not in seen and is_open(q[0] * CELL, q[1] * CELL):
                seen.add(q)
                todo.append(q)
    x0, y0, x1, y1 = CORE
    ids = list(places)
    for pid in ids:
        p = places[pid]
        sx, sy = p['spot']
        if not is_open(sx, sy) or (sx // CELL, sy // CELL) not in seen:
            sys.exit(f'lake: {pid} is used from {p["spot"]}, which cannot be walked to')
        if hidden(sx, sy):
            sys.exit(f'lake: a tree top would cover the character standing at {pid}')
        for q in p.get('spots', ()):
            if not is_open(*q) or (q[0] // CELL, q[1] // CELL) not in seen or hidden(*q):
                sys.exit(f'lake: {pid} has a spot {q} that cannot be walked to, or is hidden')
        if sy < p['base'] - 2:
            sys.exit(f'lake: {pid} would be used from behind')
        corners = (p['spot'], p['label'], p['at'], (p['at'][0] + p['size'][0], p['at'][1] + p['size'][1]))
        if not all(x0 - 2 <= x <= x1 + 2 and y0 - 12 <= y <= y1 + 4 for x, y in corners):
            sys.exit(f'lake: {pid} does not fit inside the core {CORE}: {corners}')
        for other in ids:
            q = places[other]
            if other == pid:
                continue
            if q['at'][0] <= sx < q['at'][0] + q['size'][0] and q['at'][1] <= sy < q['at'][1] + q['size'][1]:
                sys.exit(f'lake: the spot of {pid} is inside the picture of {other}')
            if other > pid:
                if math.hypot(sx - q['spot'][0], sy - q['spot'][1]) < 16:
                    sys.exit(f'lake: {pid} and {other} are used from the same spot')
                if abs(p['label'][0] - q['label'][0]) < 34 and abs(p['label'][1] - q['label'][1]) < 14:
                    sys.exit(f'lake: the name plates of {pid} and {other} would overlap')
    return len(seen)


HEADER = """\
// The Lake: a lake in the woods with a pier out into it, where the player goes fishing. It is read like
// the Plaza (js/data/outpost.js and js/data/plaza.js say what each part means): `dir`, `view` (the view
// follows the character), and `seasons` (by the date: js/game/season.js), each with its own ground, top
// layer, tile, places and props. The places are the same in both: `rod` at the far end of the pier (the
// fishing menu), `fishlog` (the Fish log board), `chest` (the outpost's chest) and `map` (the way out, on
// the path at the bottom: it opens the world map, as the Plaza's does). In winter the shore, the trees and
// the pier are under snow and thin ice lies along the banks; the water is open in the middle.
//
// Written by tools/art/build.py (tools/art/lake.py), which also draws the pictures: change it there.
"""


def _flat(value):
    return json.dumps(value, separators=(', ', ': '))


def _place(p):
    entry = {'name': p['name'], 'sprite': p['sprite'], 'at': list(p['at']), 'size': list(p['size']), 'base': p['base'],
             'spot': list(p['spot']), 'face': p['face'], 'label': list(p['label'])}
    if p.get('spots'):
        entry['spots'] = [list(q) for q in p['spots']]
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
    """The whole scene to look at: a character at the start and one fishing at the pier's end."""
    out = ground.copy()
    todo = [(p['base'], i, p['img'], p['at'], p.get('frames', 1)) for i, p in enumerate(list(places.values()) + list(props))]
    hx_, hy_ = SPAWN[0] + OX, SPAWN[1] + OY
    todo.append((hy_, len(todo), crop(hero, 0, 0, 15, 21), (hx_ - 8, hy_ - 21), 'hero'))
    sx, sy = places['rod']['spot']
    todo.append((sy, len(todo), crop(hero, 0, 22, 15, 43), (sx - 8, sy - 21), 'hero'))
    for _, _, img, at, frames in sorted(todo, key=lambda t: t[:2]):
        if frames == 'hero':
            over(out, shade_, at[0] + 2, at[1] + 22 + 2 - shade_.h, .45)
        elif frames > 1:
            img = crop(img, 0, 0, img.w // frames - 1, img.h - 1)
        out.paste(img, at[0], at[1])
    out.paste(front)
    return out


DEPTH = woodland.depth_fn(OPEN, 6)


def _kept():
    return {(x + OX, y + OY) for x, y in poly(MEADOW)}


def _trail():
    """The path on from the way out, down through the wood to the picture's foot (in the wide picture)."""
    return stroke([(200 + OX, 334 + OY), (198 + OX, 362 + OY), (201 + OX, WH - 9)], 9) - _kept()


_WOOD = []


def wood():
    """The wood round the Lake: [(name, (x, y) its foot)], in the wide picture (made once)."""
    if _WOOD:
        return _WOOD
    kept, trail = _kept(), _trail()
    keep = {(x + dx, y + dy) for x, y in kept for dx, dy in ((0, 0),) }

    def off(x, y, name, im):
        near = ((0, 0), (-6, 0), (6, 0), (0, 4)) if y < 60 + OY else ((0, 0), (-12, 0), (12, 0), (0, -8), (0, 9), (-9, 6), (9, 6), (-9, -6), (9, -6))
        if any((x + dx, y + dy) in keep for dx, dy in near):
            return True
        if abs(x - 200 - OX) < (18 if DEPTH(x, y) > 0 else 13) and y > 330 + OY:     # (the path goes out between them)
            return True
        if y > 60 + OY and woodland.trunk(name, im.h) and any((x, y - k) in keep for k in (im.h // 2, im.h * 3 // 4, im.h - 4)):
            return True                                                    # (no crown over the shore, hiding who walks there)
        return False
    stood = [(x + OX, y + OY, 14, tall, 6) for x, y, tall in BACK_FIRS + SIDE_TREES] + [(x + OX, y + OY, 20, 30, 8) for x, y, _ in SHORE_TREES]
    _WOOD.extend(woodland.plant(WW, WH, DEPTH, off, [], stood, close=lambda x, y: y < 76 + OY))     # (close behind the far bank)
    return _WOOD


def behind(y):
    """(Every tree of the wood is a prop: one can walk all round the Lake, up to where the wood gets too thick.)"""
    return False


def bank_trees(snow):
    """The far bank's firs and the trees down the sides, as props (in the Lake's own numbers): [(sprite, picture, at)]."""
    tag = '-winter' if snow else ''
    out = []
    for x, y, tall in BACK_FIRS:
        im = fir(300 + x, tall, snow)
        out.append((f'tree-bank-{x}{tag}', im, (x - im.w // 2, y - im.h)))
    for i, (x, y, tall) in enumerate(SIDE_TREES):
        im = fir(500 + x + y, tall, snow) if i % 3 != 1 else round_tree(i % 6, snow)
        out.append((f'tree-side-{i}{tag}', im, (x - im.w // 2, y - im.h)))
    return out


def widen(ground, front, tile, snow):
    """The Lake's picture set in the wide one, with the grass, the wood's floor, the path on south and the wood's
    trees that nobody walks round (the others are props: `wide_props`)."""
    kept, trail = _kept(), _trail()
    g, f = Img(WW, WH), Img(WW, WH)
    grass = woodland.floor(g, DEPTH, lambda x, y: (x, y) in kept, snow, 31)
    for x, y in kept:
        g.p[y][x] = ground.p[y - OY][x - OX]
        f.p[y][x] = front.p[y - OY][x - OX]
    if snow:
        trodden = Img(WW, WH)
        path(trodden, trail, 12)
        trodden = winter.recolour(trodden, grass=False, leaves=False, water=False)
        for x, y in trail:
            g.p[y][x] = trodden.p[y][x]
    else:
        path(g, trail, 12)
    woodland.dress(g, {p for p in grass if p not in trail and DEPTH(*p) <= -2}, snow)
    trees = wood()
    woodland.shade(g, [t for t in trees if not behind(t[1][1])], DEPTH)

    for x in range(WW):                                                     # the rim: the page's tile goes on from it
        for y in (0, WH - 1):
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
        if behind(y):
            continue
        im = wood_pic(name, snow)
        out.append({'sprite': f'wood-{name}{tag}', 'img': im, 'at': (x - im.w // 2, y - im.h + 1), 'size': (im.w, im.h), 'base': y})
    return out


def wide_rows(props):
    """The walking grid of the wide picture: the Lake's own shore and pier (and its meadow's edge, below the far bank's
    line), and the grass round it; not the feet of what stands."""
    meadow = poly(MEADOW)
    wet = set(spread(lake_set(), 5))
    ground = {(x + OX, y + OY) for x, y in meadow - wet} | {(x + OX, y + OY) for x, y in deck()}
    kept = _kept()
    ground |= {(x, y) for y in range(WH) for x in range(WW) if (x, y) not in kept and DEPTH(x, y) <= 0}
    solid = {(x + OX, y + OY) for x, y in solid_feet(props)} | woodland.feet([t for t in wood() if not behind(t[1][1])])
    rows = []
    for cy in range(WH // CELL):
        row = ''
        for cx in range(WW // CELL):
            x0, y0 = cx * CELL, cy * CELL
            box = rect(x0 - 2, y0, x0 + CELL + 1, y0 + CELL - 1)
            ok = 4 <= x0 - 2 and x0 + CELL + 1 < WW - 4 and y0 + CELL - 1 < WH - 4 and box <= ground and not (box & solid)
            row += '1' if ok else '0'
        rows.append(row)
    return rows


def build(root, sheets):
    """Draws everything, writes js/data/lake.js, and returns one line saying what was made."""
    out_dir = os.path.join(root, 'assets', 'lake')
    os.makedirs(out_dir, exist_ok=True)
    check_banks()
    hero, shade_ = hero_sheet('teal'), shadow()
    wanted, seasons, reached, rows = {}, {}, 0, None
    for sid, snow in (('normal', False), ('winter', True)):
        tag = '-winter' if snow else ''
        ground, front, tile, _ = land(snow)
        places, props = scene(snow, ground)
        shadows(ground, places, props)
        if not ground.opaque():
            sys.exit('lake: the ground must be a full picture with no holes')
        rim = [(x, y) for x in range(W) for y in (0, H - 1)] + [(x, y) for y in range(H) for x in (0, W - 1)]
        for x, y in rim:
            if ground.p[y][x] != tile.p[y % 32][x % 32] or front.p[y][x][3]:
                sys.exit(f'lake: something reaches the edge of the world at ({x}, {y})')
        check_layout(walk_rows(props), places, front)          # (the Lake's own checks, in its own numbers)
        season_rows = wide_rows(props)
        if snow:                                    # (Christmas lights: after the shadows and the walking, in nobody's way)
            props += xmas.eaves(places, {'fishshop': [(1, 46, 12)]})
        if rows is not None and season_rows != rows:
            sys.exit('lake: the two seasons must leave the same ground to walk on')
        rows = season_rows
        ground, front = widen(ground, front, tile, snow)
        places = {k: moved(v) for k, v in places.items()}
        props = [moved(p) for p in props] + wide_props(snow)
        reached = sum(r.count('1') for r in rows)
        wanted[f'ground{tag}.png'], wanted[f'front{tag}.png'], wanted[f'tile{tag}.png'] = ground, front, tile
        for kind in RODS:
            if kind != 'wooden':
                wanted[f'rod-{kind}{tag}.png'] = rod(snow, kind)
        wanted[f'rodstand{tag}.png'] = rod_stand(snow)
        wanted['frog.png'], wanted['frog-jump.png'], wanted['fishshade.png'] = frog(), frog(True), fish_shade()
        for p in list(places.values()) + props:
            wanted[f'{p["sprite"]}.png'] = p['img']
            if p.get('open'):
                wanted[f'{p["open"]}.png'] = p['open_img']
        seasons[sid] = {'ground': f'ground{tag}', 'front': f'front{tag}', 'tile': f'tile{tag}', 'places': places, 'props': props}
        compose(ground, front, places, props, hero, shade_).save(os.path.join(sheets, f'lake-{sid}.png'), 2)
    for name, img in wanted.items():
        img.save(os.path.join(out_dir, name))
    for name in os.listdir(out_dir):                        # a picture nothing uses any more
        if name.endswith('.png') and name not in wanted:
            os.remove(os.path.join(out_dir, name))

    core = [CORE[0] + OX, CORE[1] + OY, CORE[2] + OX, CORE[3] + OY]
    lines = ['    "dir": "lake"', f'    "size": {_flat([WW, WH])}', f'    "core": {_flat(core)}', f'    "view": {_flat(list(VIEW))}',
             f'    "spawn": {_flat([SPAWN[0] + OX, SPAWN[1] + OY])}', f'    "cell": {CELL}',
             f'    "life": {{ "pads": {_flat([[x + OX, y + OY] for x, y, _ in FROG_PADS])}, "cell": {SWIM_CELL}, "swim": {_flat([[x + OX, y + OY] for x, y in swim_cells()])} }}',
             '    "walk": [\n' + ',\n'.join(f'        {_flat(v)}' for v in rows) + '\n    ]']
    parts = []
    for sid, s in seasons.items():
        inner = [f'            "ground": {json.dumps(s["ground"])}', f'            "front": {json.dumps(s["front"])}', f'            "tile": {json.dumps(s["tile"])}',
                 '            "places": {\n' + ',\n'.join(f'                {json.dumps(k)}: {_flat(_place(v))}' for k, v in s['places'].items()) + '\n            }',
                 '            "props": [\n' + ',\n'.join(f'                {_flat(_prop(v))}' for v in s['props']) + '\n            ]']
        parts.append(f'        {json.dumps(sid)}: {{\n' + ',\n'.join(inner) + '\n        }')
    lines.append('    "seasons": {\n' + ',\n'.join(parts) + '\n    }')
    with open(os.path.join(root, 'js', 'data', 'lake.js'), 'w', encoding='utf-8', newline='\n') as f:
        f.write(HEADER + 'export const LAKE = {\n' + ',\n'.join(lines) + '\n};\n')

    names = sorted({n[:-4] for n in wanted if not n.startswith(('ground', 'front', 'tile', 'tree-'))})
    sheet([wanted[f'{n}.png'] for n in names], 6, pad=4, bg=GRASS, labels=[n[:12] for n in names]).save(os.path.join(sheets, 'lake-things.png'), 3)
    return f'lake {WW}x{WH}: {len(seasons["normal"]["places"])} places, {len(seasons)} seasons, {reached} open squares'


if __name__ == '__main__':
    here = os.path.dirname(os.path.abspath(__file__))
    root = os.path.normpath(os.path.join(here, '..', '..'))
    print(build(root, os.path.join(root, 'build', 'sheets')))
