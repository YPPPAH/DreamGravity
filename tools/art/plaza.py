"""The Plaza: a paved town square in the forest, the second place the player can walk around in.

Draws assets/plaza/*.png and writes js/data/plaza.js. It is built like the outpost (world.py) and with
its tools; the page shows it with the same code (js/ui/world.js).

The middle of the square changes with the season (js/data/tuning.js, `season`): a fountain, or in
winter a Christmas tree with presents, which is a place of its own (the advent calendar), and snow on
the grass. Both are drawn here every time; the game picks one.
"""
import json
import math
import os
import sys

from px import D, Img, blend, col, hx, lcg, sheet, text
from world import (CELL, GOLD, GOLD_D, GOLD_L, GRASS, GRASS_D, GRASS_DD, GRASS_L, STEEL_D, STONE, STONE_D, STONE_DD, STONE_L, WATER, WATER_D,
                   WATER_L, WOOD, WOOD_D, WOOD_DD, WOOD_L, FAR_LINE, canopy, cast, crop, darken, dither, edge, ell, fit, hero_sheet, lantern,
                   lawn, outline, over, paint, plant, poly, rect, shade, shadow, signpost, strip)

W, H = 240, 260
CORE = (58, 30, 182, 230)
SPAWN = (116, 218)
MID = (120, 154)                       # the middle of the square: the fountain's basin, or the foot of the tree
MID_R = (23, 10)                       # what it takes of the ground
FLOOR = (62, 92, 180, 235)             # the character's feet stay inside this box
MEADOW = ((46, 40), (194, 40), (203, 80), (207, 140), (205, 200), (199, 247), (120, 250), (41, 247), (35, 200), (33, 140), (37, 80))
PAVING = ((71, 94), (169, 94), (178, 103), (178, 228), (169, 237), (71, 237), (62, 228), (62, 103))

#        id        name            sprite      canvas at   stands at   faces    not built yet
PLACES = (
    ('library', 'Library', 'library', (58, 32), (84, 99), 'up', True),
    ('sell', 'Sell shop', 'sellshop', (132, 32), (166, 99), 'up', True),
    ('market', 'Market', 'stall', (62, 172), (84, 220), 'up', True),
    ('ranks', 'Leaderboards', 'board', (146, 170), (161, 220), 'up', True),
    ('map', 'Signpost', 'signpost', (126, 198), (134, 226), 'up', False),
)
ADVENT = ('advent', 'Advent', 'tree', (MID[0] - 23, MID[1] - 62), (120, 176), 'up', False)
# What may not be stepped on, as boxes (x0, y0, x1, y1) on the ground.
FEET = {
    'library': (62, 78, 107, 90), 'sellshop': (136, 78, 177, 90), 'stall': (64, 196, 104, 209), 'board': (149, 204, 173, 210),
    'signpost': (132, 220, 135, 223), 'lamp-a': (120, 90, 123, 93), 'lamp-b': (67, 159, 70, 162), 'lamp-c': (173, 159, 176, 162),
    'bench-a': (71, 130, 86, 135), 'bench-b': (153, 130, 168, 135),
}
EDGE_TREES = ((48, 122, 13), (46, 184, 12), (47, 240, 13), (194, 122, 13), (196, 184, 12), (195, 238, 13))
NEAR_TREES = ((32, 256, 12), (57, 258, 13.5), (84, 255, 12), (109, 258, 13.5), (137, 256, 12), (163, 258, 13.5), (190, 255, 12), (213, 257, 12.5))
SNOW, SNOW_L, SNOW_D = '#e4ecf6', '#ffffff', '#b9c8dc'


# --------------------------------------------------------------- the ground
def cobbles(img, pts, warm=0.0, grassy=True):
    """Paving: rows of stones, every other row shifted, a few of them lighter or darker."""
    base = blend(col('#b7b0a2'), col('#d8c9a8'), warm)
    for x, y in pts:
        row = y // 4
        sx = (x + (row % 2) * 3) // 6
        if y % 4 == 3 or (x + (row % 2) * 3) % 6 == 5:
            c = blend(base, col('#5d5768'), .42)
        else:
            tone = ((sx * 73856093) ^ (row * 19349663)) % 9
            c = blend(base, col('#ffffff'), .16) if tone == 0 else blend(base, col('#5d5768'), .14) if tone in (1, 2) else base
            if y % 4 == 0 and tone != 0:
                c = blend(c, col('#ffffff'), .1)
        img.put(x, y, c)
    if grassy:                                                                # it lies in grass: a dark lower edge, grass creeping in above
        paint(img, edge(pts, 0, 1) | edge(pts, 1, 0), blend(base, col('#3d384c'), .6))
        dither(img, edge(pts, 0, -1) | edge(pts, -1, 0), GRASS_D)


def land():
    """The ground and the layer that goes over the walkers (tree tops)."""
    g = Img(W, H)
    tile = canopy()
    for y in range(H):
        for x in range(W):
            g.p[y][x] = tile.p[y % 32][x % 32]
    front = Img(W, H)
    meadow = poly(MEADOW)
    lawn(g, meadow, 23)
    near = {(x, y) for x, y in meadow if any((x + dx, y + dy) not in meadow for dx, dy in ((-9, 0), (9, 0), (0, 9), (0, -9), (-6, -6), (6, -6), (-6, 6), (6, 6)))}
    darken(g, near, .2, '#123a2a')
    square = poly(PAVING)
    doors = rect(74, 88, 94, 96) | rect(158, 88, 174, 96)                    # up to the two doors
    cobbles(g, square | doors)
    ring = ell(MID[0], MID[1], 37, 21)                                        # round the middle, a paler ring
    cobbles(g, ring - ell(MID[0], MID[1], 30, 16), .75, grassy=False)
    way = rect(111, 236, 129, 247)                                            # the way out, south
    cobbles(g, way, .35)
    for x0, y0, x1, y1 in (FEET['library'], FEET['sellshop']):                # the houses' shade
        darken(g, rect(x0 + 2, y1 - 1, x1 + 3, y1 + 2), .28)
    cast(g, 84, 208, 22, 5)
    cast(g, 161, 210, 14, 3.5)
    cast(g, 134, 223, 5, 2)
    cast(g, 122, 93, 4, 2)
    cast(g, 69, 162, 4, 2)
    cast(g, 175, 162, 4, 2)
    cast(g, 79, 135, 9, 2.5)
    cast(g, 161, 135, 9, 2.5)
    cast(g, MID[0] + 2, MID[1] + 3, MID_R[0] + 3, MID_R[1] + 1)
    rnd = lcg(61)
    for i, x in enumerate(range(26, 216, 17)):                                # the row of trees behind the houses
        plant(g, g, x + (i * 5) % 3, 46 + (i * 7) % 4, 300 + i, 10 + (i * 3) % 2, .32 + next(rnd) * .1, FAR_LINE, stem=0)
    for i, (x, y, r) in enumerate(EDGE_TREES):
        plant(g, front, x, y, 720 + i * 13, r)
    for i, (x, y, r) in enumerate(NEAR_TREES):
        plant(g, front, x, y, 930 + i * 7, r, stem=0)
    return g, front


def snowed(ground):
    """The same ground in winter: snow lies on the grass, and a little on the stones."""
    out = ground.copy()
    meadow = poly(MEADOW)
    grass = [col(c)[:3] for c in (GRASS, GRASS_L, GRASS_D, GRASS_DD)]
    rnd = lcg(404)

    def near(c, tones, d=58):
        return any(sum(abs(c[i] - t[i]) for i in range(3)) < d for t in tones)

    for y in range(H):
        for x in range(W):
            c = out.p[y][x]
            v = next(rnd)
            if (x, y) not in meadow:
                continue
            if near(c, grass):
                light = c[1] > 180                                             # the lawn's lighter patches stay lighter
                out.p[y][x] = col(SNOW_L if light or v < .08 else SNOW_D if v > .975 else SNOW)
            elif c[0] > 150 and abs(c[0] - c[1]) < 26 and v < .05:            # a speck on a paving stone
                out.p[y][x] = col(SNOW)
    square = poly(PAVING)
    drift = {(x, y) for x, y in square if any((x + dx, y + dy) not in square for dx, dy in ((-2, 0), (2, 0), (0, 2), (0, -2)))}
    paint(out, {(x, y) for x, y in drift if (x * 7 + y * 3) % 5 < 3 and (x, y) in meadow}, SNOW)
    return out


# ------------------------------------------------------------------- houses
def tiles(im, pts, top, c, light, dark, edge_c, lit_to=14):
    for x, y in pts:
        row, dy = (y - top) // 4, (y - top) % 4
        t = light if dy == 0 else dark if dy == 3 else c
        if dy and (x + (row % 2) * 3) % 6 == 0:
            t = dark
        if t == c and (x + y) % 2 == 0 and x < lit_to:
            t = light
        im.put(x, y, t)
    low = max(y for _, y in pts)
    paint(im, {(x, y) for x, y in pts if y >= low - 1}, edge_c)


def foundation(im, x0, x1, y):
    paint(im, rect(x0, y, x1, y + 4), STONE)
    paint(im, rect(x0, y, x1, y), STONE_L)
    paint(im, rect(x0, y + 4, x1, y + 4), STONE_D)
    for x in range(x0, x1 + 1):
        if x % 7 == 3:
            paint(im, {(x, y + 1), (x, y + 2)}, STONE_D)
        if x % 7 == 0:
            im.put(x, y + 3, STONE_D)


def signboard(im, x0, y0, word, wide=None):
    wide = wide or 4 * len(word) + 2
    paint(im, rect(x0, y0, x0 + wide + 1, y0 + 8), WOOD_DD)
    paint(im, rect(x0 + 1, y0 + 1, x0 + wide, y0 + 7), '#f6e2ae')
    paint(im, rect(x0 + 1, y0 + 7, x0 + wide, y0 + 7), '#dcc084')
    text(im, x0 + 2, y0 + 2, word, '#3a2416')


def library():
    """Stone walls, a slate roof, a double door under a round arch and two windows full of books."""
    im = Img(54, 60)
    WL, WL_D, WL_L = '#cdc6d6', '#a59eb2', '#e4def0'
    paint(im, rect(5, 29, 48, 54), WL)
    for y in range(33, 51, 5):                                              # courses of stone
        for x in range(6, 48):
            if (x + (y // 5) * 4) % 9 == 0:
                paint(im, rect(x, y - 3, x, y), WL_D)
            im.put(x, y + 1, WL_D) if (x * 3 + y) % 4 else None
    paint(im, rect(5, 29, 48, 31), WL_D)
    dither(im, rect(5, 32, 48, 32), WL_D)
    for x in (5, 47):                                                        # corner stones
        paint(im, rect(x, 29, x + 1, 54), STONE_D)
        paint(im, rect(x, 32, x, 54), STONE_L)
    foundation(im, 4, 49, 51)
    # the door: two leaves under an arch
    arch = (ell(27, 41, 8, 6) | rect(19, 41, 34, 54))
    paint(im, arch, STONE_DD)
    leaf = (ell(27, 42, 6.6, 5) | rect(21, 42, 32, 54))
    paint(im, leaf, '#7a4a2c')
    paint(im, {(x, y) for x, y in leaf if x in (21, 22)}, WOOD_L)
    paint(im, {(x, y) for x, y in leaf if x in (26, 27)}, WOOD_DD)
    paint(im, {(x, y) for x, y in leaf if x in (24, 30) and y > 43}, WOOD_D)
    paint(im, {(25, 48), (28, 48)}, GOLD_L)
    paint(im, rect(17, 55, 36, 55), STONE_L)                                 # doorstep
    paint(im, rect(17, 56, 36, 56), STONE)
    # two windows, each a shelf of books
    for x0 in (8, 38):
        paint(im, rect(x0 - 1, 36, x0 + 8, 49), STONE_DD)
        paint(im, rect(x0, 37, x0 + 7, 48), '#3a2c3c')
        books = ('#c8382a', '#ffd24a', '#3f9cc0', '#7fd85a', '#d06aff', '#f0704a', '#e6ecf8', '#2f8a8a')
        for row, y0 in enumerate((37, 41, 45)):
            for i in range(8):
                c = books[(i * 3 + row * 5 + x0) % len(books)]
                paint(im, rect(x0 + i, y0 + (1 if (i + row) % 3 == 0 else 0), x0 + i, y0 + 2), c)
            paint(im, rect(x0, y0 + 3, x0 + 7, y0 + 3), WOOD)
        paint(im, rect(x0 - 2, 50, x0 + 9, 50), WL_L)                        # the sill
    # roof
    roof = poly([(1.5, 30), (52.5, 30), (47.5, 8), (6.5, 8)])
    tiles(im, roof, 8, '#4a6fa5', '#7399cc', '#34507c', '#22385a', 18)
    paint(im, rect(6, 6, 47, 6), '#a9c4e8')
    paint(im, rect(6, 7, 47, 7), '#7399cc')
    # a small gable with a round window, over the door
    gable = poly([(17, 22), (37, 22), (27, 9.5)])
    paint(im, gable, WL)
    paint(im, edge(gable, -1, 0) | edge(gable, 1, 0) | edge(gable, 0, -1), '#22385a')
    paint(im, ell(27, 18, 2.6), '#22385a')
    paint(im, ell(27, 18, 1.7), '#86c8e4')
    im.put(26, 17, '#e2f6ff')
    signboard(im, 11, 23, 'LIBRARY')
    return outline(im)


def sellshop():
    """Plaster walls and a green roof: a counter under a striped awning, coins on it, and a door."""
    im = Img(50, 60)
    PL, PL_D = '#eadcb6', '#c9b68a'
    paint(im, rect(5, 29, 44, 54), PL)
    paint(im, rect(5, 29, 44, 31), PL_D)
    dither(im, rect(5, 32, 44, 32), PL_D)
    for x in (5, 43):
        paint(im, rect(x, 29, x + 1, 54), WOOD_D)
        paint(im, rect(x, 32, x, 54), WOOD)
    foundation(im, 4, 45, 51)
    # the door, to the right
    paint(im, rect(28, 37, 41, 54), WOOD_DD)
    paint(im, rect(29, 38, 40, 54), WOOD)
    paint(im, rect(29, 39, 29, 54), WOOD_L)
    for x in (33, 37):
        paint(im, rect(x, 39, x, 54), WOOD_D)
    paint(im, {(31, 46), (31, 47)}, GOLD_L)
    paint(im, rect(26, 55, 43, 55), STONE_L)
    paint(im, rect(26, 56, 43, 56), STONE)
    # the counter window: where things are sold
    paint(im, rect(8, 39, 24, 50), WOOD_DD)
    paint(im, rect(9, 40, 23, 47), '#3a2c3c')
    paint(im, rect(7, 47, 25, 49), WOOD_L)
    paint(im, rect(7, 49, 25, 50), WOOD)
    for x, y in ((11, 46), (12, 45), (13, 46), (17, 46), (20, 46), (21, 45)):     # coins on it
        im.put(x, y, GOLD_L)
        im.put(x, y + 1, GOLD) if y == 45 else None
    paint(im, {(12, 46), (21, 46)}, GOLD)
    paint(im, {(15, 42), (16, 41), (17, 42), (16, 43), (16, 42)}, '#6fd0c8')     # something that glints, for sale
    for x in range(6, 27):                                                    # the awning
        c = '#ffd24a' if (x // 3) % 2 == 0 else '#fff6dc'
        paint(im, rect(x, 34, x, 38), c)
        im.put(x, 39 if (x % 3) != 1 else 40, c)
        im.put(x, 34, blend(col(c), col('#ffffff'), .5))
    paint(im, rect(6, 33, 26, 33), WOOD_D)
    # roof
    roof = poly([(1.5, 30), (48.5, 30), (44.5, 8), (5.5, 8)])
    tiles(im, roof, 8, '#4f9a5a', '#7cc584', '#357046', '#224a2e', 16)
    paint(im, rect(5, 6, 44, 6), '#b4e2b0')
    paint(im, rect(5, 7, 44, 7), '#7cc584')
    shade(im, rect(9, 3, 14, 13), STONE, STONE_L, STONE_D)                    # chimney
    paint(im, rect(8, 1, 15, 3), STONE_D)
    paint(im, rect(8, 1, 15, 1), STONE_L)
    signboard(im, 26, 26, 'SELL')
    paint(im, ell(21, 21, 3.4), GOLD_D)                                        # a coin on the roof's front
    paint(im, ell(21, 21, 2.5), GOLD_L)
    paint(im, {(21, 20), (21, 21), (21, 22)}, GOLD_D)
    return outline(im)


def stall():
    """The market: a counter under a red and white awning, with crates of goods."""
    im = Img(44, 40)
    for x in (3, 39):                                                         # posts
        paint(im, rect(x, 8, x + 1, 36), WOOD)
        paint(im, rect(x, 8, x, 36), WOOD_L)
    paint(im, rect(5, 12, 38, 24), '#5a4a6a')                                 # the cloth at the back
    dither(im, rect(5, 12, 38, 24), '#4a3c5a')
    for x in range(1, 43):                                                    # the awning
        red = (x // 4) % 2 == 0
        c, lit = ('#c8382a', '#f0704a') if red else ('#f6ecd8', '#ffffff')
        paint(im, rect(x, 3, x, 10), c)
        im.put(x, 3, lit)
        im.put(x, 10, '#8a2424' if red else '#cfc4ac')
        if x % 4 in (1, 2):
            im.put(x, 11, c)
            im.put(x, 12, '#8a2424' if red else '#cfc4ac')
    paint(im, rect(1, 2, 42, 2), WOOD_D)
    # the counter
    paint(im, rect(2, 25, 41, 36), WOOD)
    paint(im, rect(2, 25, 41, 26), WOOD_L)
    paint(im, rect(2, 36, 41, 36), WOOD_DD)
    for x in range(2, 42, 8):
        paint(im, rect(x, 27, x, 35), WOOD_D)
    # goods: three crates, and a pot
    for x0, fruit in ((5, ('#e0483a', '#f0704a')), (15, ('#ffd24a', '#fff1a8')), (25, ('#7fd85a', '#b4f08a'))):
        paint(im, rect(x0, 20, x0 + 7, 24), '#b98a56')
        paint(im, rect(x0, 24, x0 + 7, 24), WOOD_D)
        for i, x in enumerate(range(x0, x0 + 8, 2)):
            paint(im, {(x, 19), (x + 1, 19), (x, 18 + i % 2), (x + 1, 20)}, fruit[0])
            im.put(x, 18 + i % 2, fruit[1])
    paint(im, rect(34, 19, 37, 24), '#3f9cc0')                                # a jar
    paint(im, rect(34, 19, 34, 24), '#8fd3e6')
    paint(im, rect(34, 18, 37, 18), WOOD_D)
    return outline(im)


def board():
    """The leaderboards: a board on two posts with three rows, and a cup on top."""
    im = Img(30, 42)
    for x in (5, 23):
        paint(im, rect(x, 14, x + 1, 39), WOOD)
        paint(im, rect(x, 14, x, 39), WOOD_L)
    paint(im, rect(4, 39, 7, 40) | rect(22, 39, 25, 40), WOOD_D)
    paint(im, rect(2, 11, 27, 33), WOOD_DD)
    paint(im, rect(3, 12, 26, 32), '#f6e2ae')
    paint(im, rect(3, 12, 26, 15), '#c8382a')                                 # the heading
    paint(im, rect(3, 12, 26, 12), '#f0704a')
    for x in range(6, 24, 3):
        im.put(x, 14, '#fff1c8')
    for i, medal in enumerate((GOLD_L, '#d8dce8', '#d08a4a')):               # first, second, third
        y = 18 + i * 5
        paint(im, {(5, y), (6, y), (5, y + 1), (6, y + 1)}, medal)
        im.put(5, y, '#ffffff')
        paint(im, rect(9, y, 19 - i * 3, y), '#3a2416')
        paint(im, rect(9, y + 1, 15 - i * 2, y + 1), '#a08a60')
        paint(im, rect(22, y, 24, y + 1), '#6a5a40')
        paint(im, rect(3, y + 3, 26, y + 3), '#dcc084') if i < 2 else None
    # the cup
    paint(im, rect(11, 2, 18, 6) | rect(12, 7, 17, 7) | rect(14, 8, 15, 9) | rect(12, 10, 17, 10), GOLD)
    paint(im, rect(11, 2, 12, 6) | {(12, 7), (14, 8), (12, 10)}, GOLD_L)
    paint(im, rect(17, 3, 18, 6) | {(17, 7), (17, 10)}, GOLD_D)
    paint(im, {(9, 3), (9, 4), (10, 5), (10, 2), (20, 3), (20, 4), (19, 5), (19, 2)}, GOLD)       # its two ears
    return outline(im)


def bench():
    im = Img(18, 11)
    paint(im, rect(1, 1, 16, 4), WOOD)
    paint(im, rect(1, 1, 16, 1), WOOD_L)
    paint(im, rect(1, 3, 16, 3), WOOD_D)
    paint(im, rect(1, 6, 16, 7), WOOD_L)
    paint(im, rect(1, 7, 16, 7), WOOD)
    for x in (2, 14):
        paint(im, rect(x, 4, x + 1, 9), WOOD_D)
    return outline(im)


# ------------------------------------------------------ the middle of the square
def fountain_frame(i):
    im = Img(46, 40)
    cx = 23
    body = ell(cx, 27, 22, 9) | ell(cx, 31, 22, 9)                            # the basin's wall
    paint(im, body, STONE)
    paint(im, {(x, y) for x, y in body if y > 30 and x > cx + 6}, STONE_D)
    for x, y in body:
        if y > 30 and (x + (y // 3) * 3) % 7 == 0:
            im.put(x, y, STONE_D)
    paint(im, edge(body, 0, 1), STONE_DD)
    rim = ell(cx, 27, 22, 9)
    paint(im, rim, STONE_L)
    paint(im, {(x, y) for x, y in rim if (x + 1, y + 1) not in rim}, STONE)
    pool = ell(cx, 27, 18.5, 6.6)
    paint(im, pool, WATER)
    paint(im, edge(pool, 0, -1) | edge(pool, -1, 0), WATER_D)
    for k in range(7):                                                        # ripples, which move
        x = 7 + (k * 6 + i * 2) % 32
        y = 24 + (k * 5 + i) % 7
        if (x, y) in pool and (x + 1, y) in pool:
            paint(im, {(x, y), (x + 1, y)}, WATER_L)
    paint(im, rect(cx - 2, 12, cx + 1, 28), STONE)                            # the pillar
    paint(im, rect(cx - 2, 12, cx - 2, 28), STONE_L)
    paint(im, rect(cx + 1, 12, cx + 1, 28), STONE_D)
    bowl = ell(cx, 13, 9, 3.2)
    paint(im, bowl, STONE)
    paint(im, edge(bowl, 0, -1), STONE_L)
    paint(im, edge(bowl, 0, 1), STONE_D)
    paint(im, ell(cx, 12.4, 6.5, 1.6), WATER_L)
    paint(im, rect(cx - 1, 5, cx, 11), WATER_L)                               # the jet
    paint(im, {(cx - 1 - (i % 2), 4), (cx + (i % 2), 4), (cx - 2, 6 + i % 3), (cx + 1, 7 - i % 3)}, '#e2f6ff')
    for x in (cx - 9, cx - 8, cx + 7, cx + 8):                                # water falling from the bowl
        for y in range(14, 27):
            if (y + i + x) % 3:
                im.put(x, y, WATER_L if (y + i) % 3 == 1 else '#bfe8f4')
    for x in (cx - 9, cx + 8):                                                # where it lands
        paint(im, {(x - 1 - i % 2, 27), (x + 1 + i % 2, 27), (x, 26)}, '#e2f6ff')
    return outline(im)


def fountain():
    return strip([fountain_frame(i) for i in range(3)])


def present(im, x0, y0, w, h, c, ribbon):
    lit, dark = blend(col(c), col('#ffffff'), .35), blend(col(c), col('#141a2c'), .35)
    paint(im, rect(x0, y0, x0 + w - 1, y0 + h - 1), c)
    paint(im, rect(x0, y0, x0 + w - 1, y0), lit)
    paint(im, rect(x0 + w - 1, y0 + 1, x0 + w - 1, y0 + h - 1), dark)
    mid = x0 + w // 2 - 1
    paint(im, rect(mid, y0, mid + (1 if w > 6 else 0), y0 + h - 1), ribbon)
    paint(im, rect(x0, y0 + h // 2, x0 + w - 1, y0 + h // 2), ribbon) if h > 5 else None
    paint(im, {(mid - 1, y0 - 1), (mid + 2 if w > 6 else mid + 1, y0 - 1), (mid, y0 - 1)}, ribbon)       # the bow


def tree_frame(i):
    """A fir with snow on its boughs, lights that take turns, a star, and presents round its foot."""
    im = Img(46, 72)
    cx = 23
    FIR, FIR_L, FIR_D, FIR_DD = '#2a8a4a', '#49b060', '#1c6638', '#124526'
    paint(im, rect(cx - 2, 58, cx + 1, 66), WOOD)
    paint(im, rect(cx - 2, 58, cx - 2, 66), WOOD_L)
    paint(im, rect(cx + 1, 58, cx + 1, 66), WOOD_D)
    tiers = ((36, 61, 21), (25, 49, 17.5), (15, 37, 13.5), (6, 25, 9.5))      # top y, foot y, half the width at the foot
    lights = []
    for n, (top, foot, half) in enumerate(tiers):
        body = poly([(cx, top), (cx - half, foot), (cx + half, foot)])
        body |= {(x, foot + 1) for x in range(int(cx - half) + 1, int(cx + half)) if (x // 3) % 2 == 0}     # a ragged hem
        paint(im, body, FIR)
        paint(im, {(x, y) for x, y in body if x < cx - (y - top) * .18 and (x + y) % 2 == 0}, FIR_L)
        paint(im, {(x, y) for x, y in body if x > cx + (y - top) * .32}, FIR_D)
        paint(im, {(x, y) for x, y in body if y >= foot - 1}, FIR_DD)
        for x, y in sorted(body):                                              # snow lying on the bough's upper edge
            if (x, y - 1) not in body and (x - 1, y) not in body and x < cx + 2 and (x + y) % 3 != 0:
                im.put(x, y, SNOW_L)
                if (x + y) % 2:
                    im.put(x + 1, y, SNOW)
        k = 0
        for step in range(1, 8):                                               # a string of lights, sagging across the tier
            t = step / 8
            x = round(cx - half * .78 + t * half * 1.56)
            y = round(foot - 3 - math.sin(t * math.pi) * 2.5 - (foot - top) * .16)
            if (x, y) in body:
                lights.append((x, y, n + k))
                k += 1
    colours = ('#ff5a5a', '#ffe84a', '#6ad0ff', '#ff9ae0')
    for x, y, k in lights:
        c = colours[k % 4]
        if (k + i) % 2 == 0:
            im.put(x, y, '#ffffff')
            for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                if im.get(x + dx, y + dy)[3]:
                    im.put(x + dx, y + dy, c)
        else:
            im.put(x, y, blend(col(c), col('#141a2c'), .3))
    for x, y in ((17, 31), (29, 43), (13, 55), (31, 57), (22, 46)):         # baubles
        paint(im, {(x, y), (x + 1, y), (x, y + 1), (x + 1, y + 1)}, ('#e0483a', '#ffd24a', '#6ad0ff')[(x + y) % 3])
        im.put(x, y, '#ffffff')
    star = {(cx - 1, y) for y in range(1, 8)} | {(cx, y) for y in range(1, 8)} | {(x, 4) for x in range(cx - 4, cx + 4)} | {(x, 3) for x in range(cx - 3, cx + 3)}
    star |= {(cx - 2, 5), (cx + 1, 5), (cx - 3, 6), (cx + 2, 6), (cx - 2, 2), (cx + 1, 2)}
    paint(im, star, GOLD_L)
    paint(im, {(cx - 1, 3), (cx, 3), (cx - 1, 4), (cx, 4)}, '#ffffff' if i == 0 else '#fff6c8')
    paint(im, {(x, y) for x, y in star if y >= 6 or x >= cx + 2}, GOLD)
    present(im, 3, 59, 11, 9, '#c8382a', '#ffd24a')
    present(im, 31, 61, 10, 7, '#2f6fc8', '#e6ecf8')
    present(im, 15, 63, 6, 5, '#3f8a3a', '#ff9ac0')
    present(im, 25, 64, 5, 4, '#8a4fc0', '#ffd24a')
    present(im, 40, 64, 5, 4, '#f0a03a', '#c8382a')
    return outline(im)


def tree():
    return strip([tree_frame(i) for i in range(2)])


def snowman():
    im = Img(14, 20)
    paint(im, ell(7, 13.5, 5.2, 4.8), SNOW_L)
    paint(im, ell(7, 6.5, 3.6, 3.4), SNOW_L)
    paint(im, {(x, y) for x, y in ell(7, 13.5, 5.2, 4.8) if x > 9 or y > 16}, SNOW_D)
    paint(im, {(x, y) for x, y in ell(7, 6.5, 3.6, 3.4) if x > 9}, SNOW_D)
    paint(im, {(5, 6), (8, 6), (7, 12), (7, 14)}, '#2a2434')
    paint(im, {(7, 8), (8, 8), (9, 8)}, '#f0803a')
    paint(im, rect(4, 9, 10, 9), '#c8382a')                                    # a scarf
    paint(im, {(10, 10), (10, 11)}, '#c8382a')
    paint(im, rect(4, 2, 10, 2) | rect(5, 0, 9, 1), '#2a2434')                 # a hat
    paint(im, rect(5, 1, 9, 1), '#c8382a')
    return outline(im)


# ------------------------------------------------------------- putting it down
def placed(row, pictures):
    pid, name, sprite, at, spot, face, soon = row
    img = pictures[sprite]
    frames, ms = STRIPS.get(sprite, (1, 0))
    if frames == 1:
        img, at = fit(img, at)
    wide = img.w // frames
    top = next(y for y, r in enumerate(img.p) if any(c[3] for c in r))
    p = {'name': name, 'sprite': sprite, 'img': img, 'at': at, 'size': (wide, img.h), 'base': at[1] + img.h - 1, 'spot': spot, 'face': face,
         'label': (at[0] + wide // 2, at[1] + top - 1)}
    if frames > 1:
        p.update(frames=frames, ms=ms)
    if soon:
        p['soon'] = True
    return p


STRIPS = {'tree': (2, 520), 'fountain': (3, 170)}


def scene():
    pictures = {'library': library(), 'sellshop': sellshop(), 'stall': stall(), 'board': board(), 'signpost': signpost(), 'tree': tree()}
    places = {row[0]: placed(row, pictures) for row in PLACES}
    advent = placed(ADVENT, pictures)
    props = []

    def prop(sprite, img, at, frames=1, ms=0, into=props):
        if frames == 1:
            img, at = fit(img, at)
        entry = {'sprite': sprite, 'img': img, 'at': at, 'size': (img.w // frames, img.h), 'base': at[1] + img.h - 1}
        if frames > 1:
            entry.update(frames=frames, ms=ms)
        into.append(entry)

    prop('lantern', lantern(), (117, 71))
    prop('lantern', lantern(), (64, 140))
    prop('lantern', lantern(), (170, 140))
    prop('bench', bench(), (70, 126))
    prop('bench', bench(), (152, 126))
    normal, winter = [], []
    prop('fountain', fountain(), (MID[0] - 23, MID[1] - 30), 3, 170, normal)
    prop('snowman', snowman(), (166, 104), into=winter)
    return places, props, {'normal': {'ground': 'ground', 'places': {}, 'props': normal},
                           'winter': {'ground': 'ground-winter', 'places': {'advent': advent}, 'props': winter}}


def walk_rows():
    ground = {(x, y) for x, y in poly(MEADOW) if y > 90}
    solid = set()
    for x0, y0, x1, y1 in FEET.values():
        solid |= rect(x0, y0, x1, y1)
    solid |= ell(MID[0], MID[1], MID_R[0] + 2, MID_R[1] + 2)
    solid |= rect(166, 116, 179, 123)                                          # the snowman's place is kept clear all year
    for x, y, _ in EDGE_TREES:
        solid |= rect(x - 3, y - 4, x + 3, y)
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


def check_layout(rows, places, front):
    def is_open(x, y):
        return 0 <= y // CELL < len(rows) and 0 <= x // CELL < len(rows[0]) and rows[y // CELL][x // CELL] == '1'

    def hidden(x, y):
        return any(front.get(px_, py_)[3] for px_ in range(x - 8, x + 8) for py_ in range(y - 21, y + 1))

    if not is_open(*SPAWN) or hidden(*SPAWN):
        sys.exit(f'plaza: the start {SPAWN} is not on open ground in plain view')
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
            sys.exit(f'plaza: {pid} is used from {p["spot"]}, which cannot be walked to')
        if hidden(sx, sy):
            sys.exit(f'plaza: a tree top would cover the character standing at {pid}')
        if sy < p['base'] - 2:
            sys.exit(f'plaza: {pid} would be used from behind')
        corners = (p['spot'], p['label'], p['at'], (p['at'][0] + p['size'][0], p['at'][1] + p['size'][1]))
        if not all(x0 - 2 <= x <= x1 + 2 and y0 - 12 <= y <= y1 + 4 for x, y in corners):
            sys.exit(f'plaza: {pid} does not fit inside the core {CORE}: {corners}')
        for other in ids:
            q = places[other]
            if other == pid:
                continue
            if q['at'][0] <= sx < q['at'][0] + q['size'][0] and q['at'][1] <= sy < q['at'][1] + q['size'][1]:
                sys.exit(f'plaza: the spot of {pid} is inside the picture of {other}')
            if other > pid:
                if math.hypot(sx - q['spot'][0], sy - q['spot'][1]) < 16:
                    sys.exit(f'plaza: {pid} and {other} are used from the same spot')
                if abs(p['label'][0] - q['label'][0]) < 34 and abs(p['label'][1] - q['label'][1]) < 14:
                    sys.exit(f'plaza: the name plates of {pid} and {other} would overlap')
    return len(seen)


HEADER = """\
// The Plaza: the town square, the second place the player walks around in. It is read like the outpost
// (js/data/outpost.js says what each part means), with three things more:
//
//   dir       the folder its pictures are in (assets/<dir>/<sprite>.png)
//   soon      on a place: it is drawn and can be walked to, but opens nothing yet
//   seasons   what changes with the season (`season` in js/data/tuning.js): the ground's picture, and
//             the places and props that are there only then. In winter the Christmas tree in the middle
//             is a place (the advent calendar); otherwise a fountain stands there, as a prop.
//
// Written by tools/art/build.py (tools/art/plaza.py), which also draws the pictures: change it there.
"""


def _flat(value):
    return json.dumps(value, separators=(', ', ': '))


def _place(p):
    entry = {'name': p['name'], 'sprite': p['sprite'], 'at': list(p['at']), 'size': list(p['size']), 'base': p['base'],
             'spot': list(p['spot']), 'face': p['face'], 'label': list(p['label'])}
    if 'frames' in p:
        entry.update(frames=p['frames'], ms=p['ms'])
    if p.get('soon'):
        entry['soon'] = True
    return entry


def _prop(p):
    entry = {'sprite': p['sprite'], 'at': list(p['at']), 'size': list(p['size']), 'base': p['base']}
    if 'frames' in p:
        entry.update(frames=p['frames'], ms=p['ms'])
    return entry


def compose(ground, front, places, props, hero, shade_):
    out = ground.copy()
    todo = [(p['base'], i, p['img'], p['at'], p.get('frames', 1)) for i, p in enumerate(list(places.values()) + list(props))]
    todo.append((SPAWN[1], len(todo), crop(hero, 0, 0, 15, 21), (SPAWN[0] - 8, SPAWN[1] - 21), 'hero'))
    for _, _, img, at, frames in sorted(todo, key=lambda t: t[:2]):
        if frames == 'hero':
            over(out, shade_, at[0] + 2, at[1] + 22 + 2 - shade_.h, .45)
        elif frames > 1:
            img = crop(img, 0, 0, img.w // frames - 1, img.h - 1)
        out.paste(img, at[0], at[1])
    out.paste(front)
    return out


def build(root, sheets):
    """Draws everything, writes js/data/plaza.js, and returns one line saying what was made."""
    out_dir = os.path.join(root, 'assets', 'plaza')
    os.makedirs(out_dir, exist_ok=True)
    places, props, seasons = scene()
    ground, front = land()
    winter_ground = snowed(ground)
    tile = canopy()
    for g in (ground, winter_ground):
        if not g.opaque():
            sys.exit('plaza: the ground must be a full picture with no holes')
        for x in range(W):
            for y in (0, H - 1):
                if g.p[y][x] != tile.p[y % 32][x % 32] or front.p[y][x][3]:
                    sys.exit(f'plaza: something reaches the edge of the world at ({x}, {y})')
        for y in range(H):
            for x in (0, W - 1):
                if g.p[y][x] != tile.p[y % 32][x % 32] or front.p[y][x][3]:
                    sys.exit(f'plaza: something reaches the edge of the world at ({x}, {y})')
    rows = walk_rows()
    reached = 0
    for season in seasons.values():                         # every season's own places must be usable too
        reached = check_layout(rows, {**places, **season['places']}, front)
    wanted = {'ground.png': ground, 'ground-winter.png': winter_ground, 'front.png': front}
    for p in list(places.values()) + props + [q for s in seasons.values() for q in list(s['places'].values()) + s['props']]:
        wanted[f'{p["sprite"]}.png'] = p['img']
    for name, img in wanted.items():
        img.save(os.path.join(out_dir, name))
    for name in os.listdir(out_dir):                        # a picture nothing uses any more
        if name.endswith('.png') and name not in wanted:
            os.remove(os.path.join(out_dir, name))

    data = {
        'dir': 'plaza', 'size': [W, H], 'core': list(CORE), 'spawn': list(SPAWN), 'cell': CELL, 'walk': rows,
        'places': {pid: _place(p) for pid, p in places.items()},
        'props': [_prop(p) for p in props],
    }
    lines = []
    for key, value in data.items():
        if key == 'places':
            lines.append('    "places": {\n' + ',\n'.join(f'        {json.dumps(k)}: {_flat(v)}' for k, v in value.items()) + '\n    }')
        elif key in ('walk', 'props'):
            lines.append(f'    {json.dumps(key)}: [\n' + ',\n'.join(f'        {_flat(v)}' for v in value) + '\n    ]')
        else:
            lines.append(f'    {json.dumps(key)}: {_flat(value)}')
    parts = []
    for sid, s in seasons.items():
        inner = [f'            "ground": {json.dumps(s["ground"])}',
                 '            "places": {' + ', '.join(f'{json.dumps(k)}: {_flat(_place(v))}' for k, v in s['places'].items()) + '}',
                 '            "props": [' + ', '.join(_flat(_prop(v)) for v in s['props']) + ']']
        parts.append(f'        {json.dumps(sid)}: {{\n' + ',\n'.join(inner) + '\n        }')
    lines.append('    "seasons": {\n' + ',\n'.join(parts) + '\n    }')
    with open(os.path.join(root, 'js', 'data', 'plaza.js'), 'w', encoding='utf-8', newline='\n') as f:
        f.write(HEADER + 'export const PLAZA = {\n' + ',\n'.join(lines) + '\n};\n')

    hero, shade_ = hero_sheet('teal'), shadow()
    for sid, s in seasons.items():
        g = winter_ground if s['ground'] != 'ground' else ground
        whole = compose(g, front, {**places, **s['places']}, props + s['props'], hero, shade_)
        whole.save(os.path.join(sheets, f'plaza-{sid}.png'), 3)
        if sid == 'normal':
            check = whole.copy()
            red = hx('#ff3a4a')
            for cy, row in enumerate(rows):
                for cx, ch in enumerate(row):
                    if ch == '0':
                        for i in range(CELL):
                            check.put(cx * CELL + i, cy * CELL + i, red)
            check.save(os.path.join(sheets, 'plaza-check.png'), 3)
    names = [n[:-4] for n in wanted if not n.startswith(('ground', 'front'))]
    sheet([wanted[f'{n}.png'] for n in names], 4, pad=4, bg=GRASS, labels=names).save(os.path.join(sheets, 'plaza-things.png'), 4)
    return f'plaza {W}x{H}: {len(places)} places, {len(seasons)} seasons, {reached} open squares'
