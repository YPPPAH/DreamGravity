"""The inside of the Library: a room of the Plaza the player walks around in, read like the outpost.

One room seen from above and a little from the front, as the outpost is: a back wall of bookshelves,
a wooden floor, and the door in the wall nearest to us. In it stand the two indexes (creatures; what
the Forge and the expeditions give), the Materials table (materials of every kind on a reading table), the wiki's desk and the crystal ball.

build() draws the pictures into assets/library/, writes js/data/library.js and a picture of the whole
room into build/sheets/.
"""
import json
import math
import os
import sys

from px import D, Img, blend, col, lcg
from world import (CELL, GOLD, GOLD_D, GOLD_L, STEEL, STEEL_D, STEEL_L, WOOD, WOOD_D, WOOD_DD, WOOD_L, cast, crop, ell, fit, hero_sheet,
                   lectern, outline, over, paint, rect, shade, shadow, strip)

W, H = 208, 248
ROOM = (40, 28, 167, 219)              # the walls' outer edge: x0, y0, x1, y1
WALL = 6                               # how thick a wall's top is
SHELF_TOP, SHELF_FOOT = 32, 71         # the back wall with its shelves, seen from the front
CORE = (ROOM[0], ROOM[1], ROOM[2] + 1, ROOM[3] + 1)
FLOOR = (52, 76, 158, 211)             # the character's feet stay inside this box
DOOR = (93, 114)                       # the gap in the wall nearest to us
SPAWN = (104, 198)                     # just inside the door
DARK = '#120f1c'                       # what is outside the room

#          id          name           sprite     canvas at    stands at   faces
PLACES = (
    ('wiki', 'Wiki', 'desk', (82, 60), (104, 100), 'up'),
    ('book', 'Index', 'lectern', (56, 108), (66, 144), 'up'),
    ('forgebook', 'Forge index', 'ironstand', (132, 108), (142, 144), 'up'),
    ('orb', 'Crystal ball', 'orb', (93, 140), (104, 178), 'up'),
    ('matbook', 'Materials', 'herbtable', (52, 158), (64, 190), 'up'),
    ('door', 'Door', 'door', (92, 201), (104, 208), 'down'),
)
TO = {'door': 'plaza'}                 # a place that leads to another place to walk around in
UNDER = {'door'}                       # a place that lies on the floor: walkers are drawn over it
STRIPS = {'orb': (4, 260), 'candle': (3, 170)}
CANDLES = ((70, 66), (131, 66))
PLANTS = ((48, 190), (150, 190))
TABLES = ((134, 158),)               # (the one on the left holds the Materials book: a place)
STACKS = ((48, 82), (150, 84), (120, 196))

# What may not be stepped on, as boxes (x0, y0, x1, y1) on the floor: the foot of each place. (The foot
# of a prop is the lowest rows of its picture: walk_rows works it out.)
FEET = {'desk': (84, 80, 124, 91), 'lectern': (60, 130, 71, 135), 'ironstand': (136, 130, 147, 135), 'orb': (97, 160, 110, 169),
        'herbtable': (53, 177, 76, 181)}
PROP_FOOT = 5                          # how many rows of a prop's picture, from the bottom, stand on the floor

PLANK, PLANK_L, PLANK_D, PLANK_DD = '#b98a56', '#cfa26c', '#9c7040', '#7a5430'
STONE, STONE_L, STONE_D = '#4a4460', '#665f80', '#2e2a40'
PLASTER, PLASTER_D = '#5d5674', '#4a4460'
RUG, RUG_L, RUG_D = '#a8323f', '#cf5258', '#7a1f2c'
PAGE, PAGE_D, INK = '#fff4d6', '#e4d09c', '#a8915f'
SPINES = ('#c8382a', '#2f6fc8', '#2f8f4a', '#d9a52c', '#7a4fb0', '#e6dcc0', '#3f9cc0', '#b5523a', '#5f677d')


# ------------------------------------------------------------------ the room
def bookcase(g, x0, x1, seed):
    """One bay of the back wall: a wooden case with three shelves of books."""
    rnd = lcg(seed)
    paint(g, rect(x0, SHELF_TOP, x1, SHELF_FOOT), WOOD_DD)
    paint(g, rect(x0, SHELF_TOP, x1, SHELF_TOP + 1), WOOD)                   # the top board, lit
    paint(g, rect(x0, SHELF_TOP, x0, SHELF_FOOT), WOOD_D)
    paint(g, rect(x1, SHELF_TOP, x1, SHELF_FOOT), WOOD_D)
    for row in range(3):
        top = SHELF_TOP + 3 + row * 12
        paint(g, rect(x0 + 1, top, x1 - 1, top + 9), '#2a1c14')              # the dark behind the books
        x = x0 + 1
        while x <= x1 - 1:
            wide = 1 if next(rnd) < .3 else 2
            tall = 6 + int(next(rnd) * 4)
            c = SPINES[int(next(rnd) * len(SPINES))]
            if next(rnd) < .12:                                              # a gap, or a book leaning
                x += wide
                continue
            wide = min(wide, x1 - x)
            paint(g, rect(x, top + 10 - tall, x + wide - 1, top + 9), c)
            paint(g, rect(x, top + 10 - tall, x, top + 9), blend(c, '#ffffff', .25))
            if tall > 7:
                paint(g, rect(x, top + 12 - tall, x + wide - 1, top + 12 - tall), GOLD_L)   # a band on the spine
            x += wide
        paint(g, rect(x0 + 1, top + 10, x1 - 1, top + 11), WOOD)             # the shelf board
        paint(g, rect(x0 + 1, top + 11, x1 - 1, top + 11), WOOD_D)


def land():
    """The floor and the walls: one full picture. Nothing in this room goes over the walkers."""
    g = Img(W, H, DARK)
    x0, y0, x1, y1 = ROOM
    # the floor: planks running across, their ends staggered
    rnd = lcg(11)
    for y in range(SHELF_FOOT + 1, y1 + 1):
        row = (y - SHELF_FOOT - 1) // 7
        for x in range(x0, x1 + 1):
            c = PLANK if row % 2 else blend(PLANK, PLANK_L, .35)
            if (y - SHELF_FOOT - 1) % 7 == 6:
                c = PLANK_D                                                  # the gap between two rows
            elif (x + row * 23) % 41 == 0:
                c = PLANK_D                                                  # where two planks meet
            g.put(x, y, c)
    for _ in range(90):                                                      # grain
        x, y = x0 + 8 + int(next(rnd) * (x1 - x0 - 16)), SHELF_FOOT + 3 + int(next(rnd) * (y1 - SHELF_FOOT - 12))
        if (y - SHELF_FOOT - 1) % 7 not in (5, 6):
            paint(g, rect(x, y, x + 2 + int(next(rnd) * 4), y), PLANK_L if next(rnd) < .5 else PLANK_D)
    # the long carpet from the door to the desk, and a round one under the crystal ball
    cx0, cx1 = 96, 111
    paint(g, rect(cx0, 94, cx1, y1 - WALL), RUG)
    paint(g, rect(cx0, 94, cx0 + 1, y1 - WALL), GOLD)
    paint(g, rect(cx1 - 1, 94, cx1, y1 - WALL), GOLD)
    paint(g, rect(cx0, 94, cx1, 95), GOLD)
    for y in range(100, y1 - WALL - 4, 12):
        paint(g, {(103, y), (104, y), (102, y + 1), (105, y + 1), (103, y + 2), (104, y + 2)}, RUG_L)
    ring = ell(104, 166, 24, 13)
    paint(g, ring, RUG_D)
    paint(g, ell(104, 166, 22, 11.5), '#3d2a6b')
    paint(g, ell(104, 166, 22, 11.5) - ell(104, 166, 20.5, 10.4), GOLD)
    paint(g, ell(104, 166, 15, 7.5) - ell(104, 166, 13.6, 6.6), '#7a4fb0')
    for a in range(0, 360, 45):                                              # stars round its rim
        sx, sy = round(104 + 17.6 * math.cos(math.radians(a))), round(166 + 9 * math.sin(math.radians(a)))
        g.put(sx, sy, GOLD_L)
    # a soft shadow under the back wall
    for y in range(SHELF_FOOT + 1, SHELF_FOOT + 5):
        for x in range(x0 + WALL, x1 - WALL + 1):
            if y < SHELF_FOOT + 3 or (x + y) % 2 == 0:
                g.p[y][x] = blend(g.p[y][x], '#141a2c', .32)

    # the back wall: plaster in the middle, a case of books either side
    paint(g, rect(x0, SHELF_TOP, x1, SHELF_FOOT), PLASTER)
    paint(g, rect(x0, SHELF_FOOT - 5, x1, SHELF_FOOT), WOOD_D)               # the skirting
    paint(g, rect(x0, SHELF_FOOT - 5, x1, SHELF_FOOT - 5), WOOD)
    for i, (a, b) in enumerate(((46, 63), (64, 81), (126, 143), (144, 161))):
        bookcase(g, a, b, 31 + i * 17)
    # between the cases, over the desk: a board with what is worth knowing pinned to it
    paint(g, rect(86, 36, 121, 58), WOOD_D)
    paint(g, rect(87, 37, 120, 57), '#c9a56f')
    for (a, b, c, d), tone in (((89, 39, 99, 47), PAGE), ((101, 40, 110, 50), '#dff0ff'), ((112, 39, 118, 46), PAGE), ((90, 49, 98, 55), '#ffe9b0'), ((111, 48, 118, 55), PAGE)):
        paint(g, rect(a, b, c, d), tone)
        paint(g, rect(a, d, c, d), PAGE_D)
        for y in range(b + 2, d - 1, 2):
            paint(g, rect(a + 1, y, c - 1 - (y % 3), y), INK)
        g.put((a + c) // 2, b, '#e0402a')                                    # its pin
    # the walls' tops: stone, lit along the inner edge
    for box in ((x0, y0, x1, SHELF_TOP - 1), (x0, y0, x0 + WALL - 1, y1), (x1 - WALL + 1, y0, x1, y1), (x0, y1 - WALL + 1, x1, y1)):
        paint(g, rect(*box), STONE)
    paint(g, rect(x0, y0, x1, y0), STONE_L)
    paint(g, rect(x0, y0, x0, y1), STONE_L)
    paint(g, rect(x0 + WALL - 1, SHELF_TOP, x0 + WALL - 1, y1 - WALL), STONE_D)
    paint(g, rect(x1 - WALL + 1, SHELF_TOP, x1 - WALL + 1, y1 - WALL), STONE_L)
    paint(g, rect(x1, y0, x1, y1), STONE_D)
    paint(g, rect(x0, y1, x1, y1), STONE_D)
    paint(g, rect(x0 + WALL, y1 - WALL + 1, x1 - WALL, y1 - WALL + 1), STONE_L)
    paint(g, rect(x0, SHELF_TOP - 1, x1, SHELF_TOP - 1), STONE_D)
    for x in range(x0 + 9, x1, 14):                                          # joints in the stone
        paint(g, rect(x, y0 + 1, x, SHELF_TOP - 2), STONE_D)
        paint(g, rect(x + 5, y1 - WALL + 2, x + 5, y1 - 1), STONE_D)
    for y in range(SHELF_TOP + 8, y1 - WALL, 14):
        paint(g, rect(x0 + 1, y, x0 + WALL - 2, y), STONE_D)
        paint(g, rect(x1 - WALL + 2, y + 6, x1 - 1, y + 6), STONE_D)
    # the doorway: the wall is open, and the light of the square lies on the step
    paint(g, rect(DOOR[0], y1 - WALL + 1, DOOR[1], y1), '#e9d9a8')
    paint(g, rect(DOOR[0], y1 - WALL + 1, DOOR[0] + 1, y1), WOOD_D)
    paint(g, rect(DOOR[1] - 1, y1 - WALL + 1, DOOR[1], y1), WOOD_D)
    paint(g, rect(DOOR[0] + 2, y1 - 1, DOOR[1] - 2, y1), '#cdb47c')
    for y in range(y1 + 1, y1 + 7):                                          # and fades into the dark outside
        for x in range(DOOR[0] + 2 + (y - y1), DOOR[1] - 1 - (y - y1)):
            if y < y1 + 3 or (x + y) % 2 == 0:
                g.put(x, y, blend('#e9d9a8', DARK, (y - y1) / 8))
    return g, Img(W, H)


# ------------------------------------------------------------- what stands in it
def desk():
    """The wiki: a wide desk with a great open book, a scroll and a sign with a question mark."""
    im = Img(46, 36)
    top = rect(1, 16, 44, 24)
    shade(im, top, WOOD_L, '#d9a66c', WOOD)
    paint(im, rect(1, 25, 44, 26), WOOD)                                     # the edge
    paint(im, rect(1, 27, 44, 33), WOOD_D)                                   # the front
    paint(im, rect(1, 27, 44, 27), WOOD_DD)
    for x in (2, 22, 42):
        paint(im, rect(x, 28, x + 1, 33), WOOD_DD)
    paint(im, rect(8, 29, 15, 31), WOOD)                                     # drawers
    paint(im, rect(29, 29, 36, 31), WOOD)
    paint(im, {(11, 30), (12, 30), (32, 30), (33, 30)}, GOLD_L)
    # the open book
    paint(im, rect(13, 13, 32, 22), '#3f6fb8')
    paint(im, rect(14, 12, 22, 20), PAGE)
    paint(im, rect(23, 12, 31, 20), PAGE)
    paint(im, rect(22, 12, 23, 20), PAGE_D)
    paint(im, rect(14, 20, 31, 20), PAGE_D)
    for y in (14, 16, 18):
        paint(im, rect(15, y, 20 if y != 18 else 18, y), INK)
        paint(im, rect(25, y, 30 if y != 16 else 28, y), INK)
    # a scroll, an inkwell with a quill
    paint(im, rect(35, 18, 42, 21), PAGE)
    paint(im, rect(35, 18, 35, 21), PAGE_D)
    paint(im, rect(42, 17, 43, 22), '#e4d09c')
    paint(im, rect(36, 19, 40, 19), INK)
    paint(im, rect(3, 19, 6, 22), '#2b2940')
    paint(im, rect(3, 19, 6, 19), '#5f677d')
    paint(im, {(6, 17), (7, 15), (8, 13), (9, 11), (7, 16), (8, 14), (9, 12)}, '#f4f6fa')
    paint(im, {(10, 10), (10, 11), (9, 10)}, '#cdd4e0')
    # the sign: a gold question mark on a dark plate, on a short post behind the book
    plate = rect(18, 0, 28, 10)
    shade(im, plate, '#2b2940', '#4a4668', '#1a1830')
    paint(im, rect(18, 0, 28, 0), GOLD)
    paint(im, rect(18, 10, 28, 10), GOLD_D)
    paint(im, {(21, 3), (22, 2), (23, 2), (24, 2), (25, 3), (25, 4), (24, 5), (23, 6), (23, 8)}, GOLD_L)
    paint(im, rect(22, 11, 24, 11), WOOD_D)
    return outline(im)


def ironstand():
    """The Forge's index: an open book on a stand of iron, with a hammer on its pages."""
    im = Img(20, 28)
    paint(im, rect(2, 4, 9, 11), PAGE)
    paint(im, rect(10, 4, 17, 11), PAGE)
    paint(im, rect(9, 4, 10, 11), PAGE_D)
    paint(im, rect(2, 11, 17, 11), PAGE_D)
    paint(im, {(4, 6), (5, 6), (6, 6), (5, 7), (5, 8), (5, 9)}, STEEL_D)                 # a hammer drawn on the left page
    paint(im, {(4, 5), (5, 5), (6, 5)}, STEEL)
    paint(im, {(13, 5), (14, 5), (12, 6), (15, 6), (12, 7), (15, 7), (13, 8), (14, 8), (13, 9), (14, 9)}, '#3f6fb8')   # a shield on the right one
    paint(im, rect(1, 12, 18, 13), '#c8651e')                                # the cover: forge orange
    paint(im, rect(1, 12, 18, 12), '#f08a3a')
    paint(im, rect(1, 14, 18, 15), STEEL_L)                                  # the desk's edge, iron
    paint(im, rect(1, 15, 18, 15), STEEL)
    paint(im, {(15, 12), (15, 13), (15, 14), (15, 15), (15, 16)}, '#ffd24a')
    paint(im, rect(6, 16, 13, 17), STEEL_D)                                  # an anvil's waist and foot
    shade(im, rect(8, 18, 11, 22), STEEL, STEEL_L, STEEL_D)
    paint(im, rect(5, 23, 14, 24), STEEL)
    paint(im, rect(3, 25, 16, 26), STEEL_D)
    paint(im, rect(3, 25, 16, 25), STEEL)
    paint(im, rect(3, 25, 4, 25), STEEL_L)
    return outline(im)


def orb_frame(i):
    """A crystal ball on a draped stand. Light turns inside it."""
    im = Img(22, 34)
    cloth, cloth_l, cloth_d = '#5a3a9a', '#8a6ad0', '#3a2468'
    shade(im, rect(5, 20, 16, 31) | rect(4, 22, 17, 31), cloth, cloth_l, cloth_d)       # the draped stand
    paint(im, {(4, 31), (6, 31), (8, 31), (10, 31), (12, 31), (14, 31), (16, 31)}, GOLD)  # its fringe
    paint(im, rect(4, 30, 17, 30), GOLD_D)
    paint(im, {(7, 24), (11, 26), (14, 23), (9, 28)}, GOLD_L)                # stars on the cloth
    paint(im, rect(6, 18, 15, 20), GOLD)                                     # the ring the ball rests in
    paint(im, rect(6, 18, 15, 18), GOLD_L)
    paint(im, rect(6, 20, 15, 20), GOLD_D)
    ball = ell(11, 10.5, 8.2, 8.2)
    shade(im, ball, '#6a5ad8', '#b4a8ff', '#3a2a8a', hd=2, ld=2)
    paint(im, ell(11, 11, 5.2, 5.2), '#8f7af0')
    # the light inside: a swirl that goes round
    turn = ((7, 12), (8, 9), (10, 7), (13, 7), (15, 9), (15, 12), (13, 14), (10, 14))
    for n in range(4):
        x, y = turn[(i * 2 + n) % len(turn)]
        im.put(x, y, ('#ffffff', '#dff0ff', '#a8d8ff', '#8fb8ff')[n])
    im.put(10 + (i % 2), 10 + (i // 2), '#ffffff')
    paint(im, {(6, 6), (7, 5), (7, 6)}, '#ffffff')                           # the shine on the glass
    im.put(8, 4, '#e6e0ff')
    out = outline(im)
    for x, y in ((1, 3 + i % 2), (20, 8 - i % 2), (3, 16), (19, 15 + i % 2)) if i % 2 == 0 else ((2, 6), (20, 4), (1, 13), (18, 17)):   # sparks round it
        out.put(x, y, '#dfd0ff')
    return out


def orb():
    return strip([orb_frame(i) for i in range(4)])


def door():
    """The way out: a mat on the floor in front of the door, with an arrow pointing out."""
    im = Img(24, 12)
    mat = rect(1, 1, 22, 10)
    shade(im, mat, '#7a5a34', '#9c7a4c', '#5a3f22')
    paint(im, rect(2, 2, 2, 9), '#c9a56f')
    paint(im, rect(21, 2, 21, 9), '#c9a56f')
    paint(im, rect(11, 2, 12, 5), GOLD_L)                                    # the arrow's shaft, then its head
    for y, (a, b) in enumerate(((8, 15), (9, 14), (10, 13), (11, 12)), 6):
        paint(im, rect(a, y, b, y), GOLD_L)
    return outline(im, '#3a2416')


def candle_frame(i):
    """A tall iron candle stand."""
    im = Img(8, 26)
    flame = ((3, 1), (4, 1), (3, 2), (4, 2), (3, 3), (4, 3)), ((4, 0), (3, 1), (4, 1), (3, 2), (4, 2), (4, 3)), ((3, 0), (3, 1), (4, 1), (3, 2), (4, 2), (3, 3))
    for x, y in flame[i]:
        im.put(x, y, '#ffd24a' if y < 2 else '#f68a2c')
    im.put(3 + (i % 2), 2, '#fff6c8')
    paint(im, rect(3, 4, 4, 7), '#f3ead8')                                   # the candle
    paint(im, rect(2, 8, 5, 8), STEEL_L)                                     # its dish
    paint(im, rect(3, 9, 4, 21), STEEL)
    paint(im, rect(3, 9, 3, 21), STEEL_L)
    paint(im, rect(2, 14, 5, 14), STEEL_D)
    paint(im, rect(1, 22, 6, 23), STEEL_D)
    paint(im, rect(1, 22, 6, 22), STEEL)
    return outline(im)


def candle():
    return strip([candle_frame(i) for i in range(3)])


def plant():
    """A fern in a clay pot."""
    im = Img(14, 22)
    leaf, leaf_l, leaf_d = '#3f8f42', '#6fc05a', '#2c6b38'
    for pts, c in ((((6, 13), (5, 9), (3, 6), (1, 4)), leaf), (((7, 13), (8, 8), (10, 5), (12, 3)), leaf), (((6, 13), (6, 7), (6, 3), (7, 1)), leaf_l),
                   (((5, 13), (3, 11), (1, 10), (0, 10)), leaf_d), (((8, 13), (10, 11), (12, 10), (13, 10)), leaf_d)):
        for (ax, ay), (bx, by) in zip(pts, pts[1:]):
            n = max(abs(bx - ax), abs(by - ay))
            for k in range(n + 1):
                x, y = round(ax + (bx - ax) * k / n), round(ay + (by - ay) * k / n)
                im.put(x, y, c)
                im.put(x + 1, y, c)
    pot = rect(3, 14, 10, 15) | rect(4, 16, 9, 20)
    shade(im, pot, '#b5623a', '#d98a5c', '#7f3f24')
    paint(im, rect(3, 14, 10, 14), '#d98a5c')
    return outline(im)


def table(herbs=False):
    """A small reading table with an open book and a stool. `herbs`: the Materials table, its green book
    open among materials of every kind: a log, a crystal, a stone, a mushroom, a gold nugget, a leaf and a flower."""
    im = Img(26, 24)
    shade(im, ell(11, 8, 10.5, 6), WOOD_L, '#d9a66c', WOOD)
    paint(im, ell(11, 10, 10.5, 6) - ell(11, 8, 10.5, 6), WOOD_D)
    paint(im, rect(9, 15, 12, 20), WOOD_D)                                   # its leg
    paint(im, rect(6, 21, 15, 21), WOOD_DD)
    if herbs:
        paint(im, rect(3, 5, 6, 5), '#9a6838')                                  # a log, its end showing its rings
        paint(im, rect(3, 6, 6, 6), '#7a4f28')
        paint(im, rect(3, 7, 6, 7), '#5a3818')
        paint(im, rect(7, 5, 7, 7), '#e8c48a')
        paint(im, {(7, 6)}, '#b8864a')
        paint(im, {(11, 0)}, '#ffffff')                                          # a blue crystal standing up behind the book
        paint(im, {(10, 1), (10, 2), (10, 3), (10, 4)}, '#bff0ff')
        paint(im, {(11, 1), (11, 2), (11, 3), (11, 4)}, '#4ab0f0')
        paint(im, {(12, 1), (12, 2), (12, 3), (12, 4)}, '#1e60b0')
        paint(im, {(13, 3), (13, 4), (14, 4)}, '#a070e0')                        # and a little violet one
        paint(im, {(17, 3), (18, 3), (19, 3), (17, 4), (19, 4), (20, 4)}, '#d84a3a')   # a mushroom
        paint(im, {(18, 4)}, '#ffffff')
        paint(im, {(18, 5), (18, 6)}, '#f0e6d0')
        paint(im, rect(7, 6, 14, 10), '#2f8f4a')                                 # the Materials book, open
        paint(im, rect(8, 6, 10, 9), PAGE)
        paint(im, rect(11, 6, 13, 9), PAGE)
        paint(im, {(8, 7), (9, 8)}, '#4ab04a')                                   # a pressed leaf on its page
        paint(im, {(12, 7), (12, 8)}, INK)
        paint(im, {(10, 10), (11, 10)}, GOLD)                                    # the gold leaf on its spine
        paint(im, {(16, 8), (17, 7), (18, 7)}, '#d0d4de')                        # a grey stone
        paint(im, {(17, 8), (18, 8), (19, 8)}, '#8a90a0')
        paint(im, {(17, 9), (18, 9)}, '#5e6474')
        paint(im, {(15, 11)}, '#fff3a0')                                         # a gold nugget
        paint(im, {(16, 11), (15, 12), (16, 12)}, '#ffd24a')
        paint(im, {(17, 12)}, '#c8901a')
        paint(im, {(4, 10), (5, 10), (6, 11), (5, 11)}, '#5fbf4a')              # a leaf
        paint(im, {(4, 11), (3, 12)}, '#2f7f34')
        paint(im, {(10, 12), (9, 13), (11, 13), (10, 14)}, '#ff8ac8')            # a flower
        paint(im, {(10, 13)}, '#ffd24a')
    else:
        paint(im, rect(6, 5, 15, 10), '#2f8f4a')                             # a book left open
        paint(im, rect(7, 5, 10, 9), PAGE)
        paint(im, rect(11, 5, 14, 9), PAGE)
        paint(im, {(8, 6), (9, 6), (8, 8), (12, 6), (13, 6), (12, 8), (13, 8)}, INK)
    shade(im, ell(21.5, 17, 3.6, 2.4), '#a8323f', '#cf5258', '#7a1f2c')      # the stool's cushion
    paint(im, rect(19, 19, 19, 22), WOOD_D)
    paint(im, rect(24, 19, 24, 22), WOOD_D)
    return outline(im)


def stack(seed):
    """Books piled on the floor."""
    rnd = lcg(seed)
    im = Img(12, 14)
    y = 12
    for n in range(3 + seed % 2):
        wide = 7 + int(next(rnd) * 3)
        x = 1 + int(next(rnd) * (10 - wide))
        c = SPINES[int(next(rnd) * len(SPINES))]
        paint(im, rect(x, y - 2, x + wide, y), c)
        paint(im, rect(x, y - 2, x + wide, y - 2), blend(c, '#ffffff', .3))
        paint(im, rect(x + wide, y - 1, x + wide, y - 1), PAGE)
        y -= 3
    return outline(im)


def scene():
    """Everything that stands in the room. Returns (places, props): each entry has its trimmed picture."""
    draw = {'desk': desk, 'lectern': lectern, 'ironstand': ironstand, 'orb': orb, 'door': door, 'herbtable': lambda: table(herbs=True)}
    places = {}
    for pid, name, sprite, at, spot, face in PLACES:
        img = draw[sprite]()
        frames, ms = STRIPS.get(sprite, (1, 0))
        if frames == 1:
            img, at = fit(img, at)
        wide = img.w // frames
        top = next(y for y, r in enumerate(img.p) if any(c[3] for c in r))
        p = {'name': name, 'sprite': sprite, 'img': img, 'at': at, 'size': (wide, img.h), 'base': at[1] if pid in UNDER else at[1] + img.h - 1,
             'spot': spot, 'face': face, 'label': (at[0] + wide // 2, at[1] + top - 1)}
        if frames > 1:
            p.update(frames=frames, ms=ms)
        if pid in TO:
            p['to'] = TO[pid]
        places[pid] = p
    props = []

    def prop(sprite, img, at, frames=1, ms=0):
        if frames == 1:
            img, at = fit(img, at)
        entry = {'sprite': sprite, 'img': img, 'at': at, 'size': (img.w // frames, img.h), 'base': at[1] + img.h - 1}
        if frames > 1:
            entry.update(frames=frames, ms=ms)
        props.append(entry)

    for at in CANDLES:
        prop('candle', candle(), at, *STRIPS['candle'])
    for at in PLANTS:
        prop('plant', plant(), at)
    for at in TABLES:
        prop('table', table(), at)
    for i, at in enumerate(STACKS):
        prop(f'stack-{i}', stack(5 + i * 3), at)
    return places, props


# ------------------------------------------------------------ where to walk
def walk_rows(props):
    solid = set()
    for x0, y0, x1, y1 in FEET.values():
        solid |= rect(x0, y0, x1, y1)
    for p in props:
        solid |= rect(p['at'][0] + 1, p['base'] - PROP_FOOT + 1, p['at'][0] + p['size'][0] - 2, p['base'])
    fx0, fy0, fx1, fy1 = FLOOR
    rows = []
    for cy in range(H // CELL):
        row = ''
        for cx in range(W // CELL):
            x0, y0 = cx * CELL, cy * CELL
            box = rect(x0 - 2, y0, x0 + CELL + 1, y0 + CELL - 1)
            ok = x0 - 2 >= fx0 and x0 + CELL + 1 <= fx1 and y0 >= fy0 and y0 + CELL - 1 <= fy1 and not (box & solid)
            row += '1' if ok else '0'
        rows.append(row)
    return rows


def check_layout(rows, places):
    def is_open(x, y):
        return 0 <= y // CELL < len(rows) and 0 <= x // CELL < len(rows[0]) and rows[y // CELL][x // CELL] == '1'

    if not is_open(*SPAWN):
        sys.exit(f'library: the start {SPAWN} is not on open floor')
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
            sys.exit(f'library: {pid} is used from {p["spot"]}, which cannot be walked to')
        if pid not in UNDER and sy < p['base'] - 2:
            sys.exit(f'library: {pid} would be used from behind')
        corners = (p['spot'], p['at'], (p['at'][0] + p['size'][0], p['at'][1] + p['size'][1]))
        if not all(x0 <= x <= x1 and y0 <= y <= y1 for x, y in corners):
            sys.exit(f'library: {pid} does not fit inside the room {CORE}: {corners}')
        for other in ids:
            q = places[other]
            if other == pid or other in UNDER:
                continue
            if q['at'][0] <= sx < q['at'][0] + q['size'][0] and q['at'][1] <= sy < q['at'][1] + q['size'][1]:
                sys.exit(f'library: the spot of {pid} is inside the picture of {other}')
            if other > pid and math.hypot(sx - q['spot'][0], sy - q['spot'][1]) < 16:
                sys.exit(f'library: {pid} and {other} are used from the same spot')
    return len(seen)


HEADER = """\
// The inside of the Library: a room of the Plaza, the third place the player walks around in. It is
// read like the outpost (js/data/outpost.js says what each part means), with these things more:
//
//   dir       the folder its pictures are in (assets/<dir>/<sprite>.png)
//   ground, front, tile   the pictures of the floor and walls, of what goes over the walkers (nothing
//             here) and of what fills the screen round the room
//   to        on a place: it opens no menu, it leads to that place to walk around in (the door leads
//             back to the Plaza). The Library of the Plaza leads here the same way.
//
// Written by tools/art/build.py (tools/art/library.py), which also draws the pictures: change it there.
"""


def _flat(value):
    return json.dumps(value, separators=(', ', ': '))


def _place(p):
    entry = {'name': p['name'], 'sprite': p['sprite'], 'at': list(p['at']), 'size': list(p['size']), 'base': p['base'],
             'spot': list(p['spot']), 'face': p['face'], 'label': list(p['label'])}
    if 'frames' in p:
        entry.update(frames=p['frames'], ms=p['ms'])
    if p.get('to'):
        entry['to'] = p['to']
    return entry


def _prop(p):
    entry = {'sprite': p['sprite'], 'at': list(p['at']), 'size': list(p['size']), 'base': p['base']}
    if 'frames' in p:
        entry.update(frames=p['frames'], ms=p['ms'])
    return entry


def compose(ground, places, props, hero, shade_):
    out = ground.copy()
    todo = [(p['base'], i, p['img'], p['at'], p.get('frames', 1)) for i, p in enumerate(list(places.values()) + list(props))]
    todo.append((SPAWN[1], len(todo), crop(hero, 0, 0, 15, 21), (SPAWN[0] - 8, SPAWN[1] - 21), 'hero'))
    for _, _, img, at, frames in sorted(todo, key=lambda t: t[:2]):
        if frames == 'hero':
            over(out, shade_, at[0] + 2, at[1] + 22 + 2 - shade_.h, .45)
        elif frames > 1:
            img = crop(img, 0, 0, img.w // frames - 1, img.h - 1)
        out.paste(img, at[0], at[1])
    return out


def build(root, sheets):
    """Draws everything, writes js/data/library.js, and returns one line saying what was made."""
    out_dir = os.path.join(root, 'assets', 'library')
    os.makedirs(out_dir, exist_ok=True)
    places, props = scene()
    rows = walk_rows(props)
    ground, front = land()
    for p in list(places.values()) + props:                 # what stands on the floor throws a little shadow on it
        if p['sprite'] != 'door':
            cast(ground, p['at'][0] + p['size'][0] / 2, p['base'] + .5, p['size'][0] / 2 + 1, 2.4, .26)
    if not ground.opaque() or (ground.w, ground.h) != (W, H):
        sys.exit('library: the floor must be a full picture with no holes')
    tile = Img(32, 32, DARK)
    rim = [(x, y) for x in range(W) for y in (0, H - 1)] + [(x, y) for y in range(H) for x in (0, W - 1)]
    for x, y in rim:
        if ground.p[y][x] != tile.p[y % 32][x % 32]:
            sys.exit(f'library: something reaches the edge of the picture at ({x}, {y})')
    reached = check_layout(rows, places)
    wanted = {'ground.png': ground, 'front.png': front, 'tile.png': tile}
    for p in list(places.values()) + props:
        wanted[f'{p["sprite"]}.png'] = p['img']
    for name, img in wanted.items():
        img.save(os.path.join(out_dir, name))
    for name in os.listdir(out_dir):                        # a picture nothing uses any more
        if name.endswith('.png') and name not in wanted:
            os.remove(os.path.join(out_dir, name))
    compose(ground, places, props, hero_sheet('teal'), shadow()).save(os.path.join(sheets, 'library.png'), 3)

    lines = ['    "dir": "library"', f'    "size": {_flat([W, H])}', f'    "core": {_flat(list(CORE))}', f'    "spawn": {_flat(list(SPAWN))}',
             f'    "cell": {CELL}', '    "ground": "ground"', '    "front": "front"', '    "tile": "tile"',
             '    "walk": [\n' + ',\n'.join(f'        {_flat(v)}' for v in rows) + '\n    ]',
             '    "places": {\n' + ',\n'.join(f'        {json.dumps(k)}: {_flat(_place(v))}' for k, v in places.items()) + '\n    }',
             '    "props": [\n' + ',\n'.join(f'        {_flat(_prop(v))}' for v in props) + '\n    ]']
    with open(os.path.join(root, 'js', 'data', 'library.js'), 'w', encoding='utf-8', newline='\n') as f:
        f.write(HEADER + 'export const LIBRARY = {\n' + ',\n'.join(lines) + '\n};\n')
    return f'library {W}x{H}: {len(places)} places, {len(props)} props, {reached} squares to walk on'
