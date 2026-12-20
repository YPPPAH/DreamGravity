"""The inside of the Magic shop: the wizard's tower on the Plaza, a room the player walks around in, read
like the Library's (library.py, whose machinery this copies).

One room seen from above and a little from the front: a back wall of purple-grey stone with a round window
full of night sky, shelves of glowing bottles either side of it and herbs hung to dry; a floor of stone
flags, a runner from the door to the Star altar and a ring of stars on the floor. In it stand the Star
altar (a gold star floating over a stone pedestal: stars), the Cauldron (a lilac brew bubbling over a
small fire: Stardust), the Blessing font (a stone basin of glowing water: blessings) and the door.

build() draws the pictures into assets/magicroom/, writes js/data/magicroom.js and a picture of the whole
room into build/sheets/.
"""
import json
import math
import os
import sys

from px import Img, blend, lcg
from world import (CELL, GOLD, GOLD_D, GOLD_L, STEEL, STEEL_D, STEEL_L, WOOD, WOOD_D, WOOD_DD, WOOD_L, cast, crop, ell, fit, hero_sheet,
                   outline, over, paint, poly, rect, shade, shadow, strip)

W, H = 208, 232
ROOM = (40, 28, 167, 203)              # the walls' outer edge: x0, y0, x1, y1
WALL = 6                               # how thick a wall's top is
BACK_TOP, BACK_FOOT = 32, 71           # the back wall, seen from the front
CORE = (ROOM[0], ROOM[1], ROOM[2] + 1, ROOM[3] + 1)
FLOOR = (52, 76, 158, 195)             # the character's feet stay inside this box
DOOR = (93, 114)                       # the gap in the wall nearest to us
SPAWN = (104, 182)                     # just inside the door
DARK = '#120f1c'                       # what is outside the room

#          id          name             sprite      canvas at    stands at   faces
PLACES = (
    ('altar', 'Star altar', 'altar', (91, 60), (104, 108), 'up'),
    ('cauldron', 'Cauldron', 'cauldron', (55, 118), (70, 158), 'up'),
    ('font', 'Blessing font', 'font', (126, 116), (139, 158), 'up'),
    ('door', 'Door', 'door', (92, 185), (104, 192), 'down'),
)
TO = {'door': 'plaza'}                 # a place that leads to another place to walk around in
UNDER = {'door'}                       # a place that lies on the floor: walkers are drawn over it
STRIPS = {'altar': (4, 220), 'cauldron': (4, 180), 'font': (4, 240), 'candle': (3, 170)}
CANDLES = ((80, 70), (120, 70))
MUSHROOMS = ((50, 168), (146, 168))
CRATES = ((50, 80),)
BOOKS = ((148, 84),)
PROP_FOOT = 5                          # how many rows of a picture, from the bottom, stand on the floor

# the shop's colours (as magicshop.py's): purples, the glow of what is brewed here, the night outside
PU_DD, PU_D, PU, PU_L, PU_LL = '#24163f', '#3b2566', '#563a8f', '#7a5cb8', '#a98ae0'
NIGHT, NIGHT_L = '#1e1838', '#2c2452'
CY, CY_L, CY_D = '#7fe8ff', '#dcfbff', '#3aa6d0'
MG, MG_L, MG_D = '#e070ff', '#f6c4ff', '#9a3ac8'
GR, GR_L, GR_D = '#7cf08a', '#d4ffd0', '#36a85a'
AM, AM_L = '#ffb84a', '#fff0b8'
STAR, STAR_L, STAR_W = '#ffd24a', '#fff3a0', '#fffbe6'
# the tower's stone, inside: a little darker than outside, warmed by candles
ST, ST_L, ST_D, ST_DD = '#8c82a6', '#aaa0c2', '#6c6288', '#4e4668'
TOP, TOP_L, TOP_D = '#4a4460', '#665f80', '#2e2a40'                 # the walls' tops (as the Library's)
FLAG, FLAG_L, FLAG_D, FLAG_DD = '#9a8478', '#ae988a', '#857064', '#5e4a46'   # the floor's flags: warm in the candle light
IRON, IRON_L, IRON_D = '#3a3648', '#5c5870', '#211e2c'                # the cauldron
BREW, BREW_L, BREW_D = '#c49cff', '#eedcff', '#8a5ad8'               # its lilac brew


# ============================================================ the places, each drawn on its own
def _star5(cx, cy, r_out, r_in, turn=0.0):
    pts = []
    for k in range(10):
        a = -math.pi / 2 + turn + k * math.pi / 5
        r = r_out if k % 2 == 0 else r_in
        pts.append((cx + r * math.cos(a), cy + r * math.sin(a)))
    return poly(pts)


def altar_frame(i):
    """The Star altar: a carved stone pedestal, and over it a gold star that floats, bobbing, its light
    pulsing and sparks turning round it."""
    im = Img(26, 42)
    bob = (0, -1, -1, 0)[i]
    # the pedestal: a slab, a fluted column, a capital, a gold dish on top
    base = rect(3, 36, 22, 39) | rect(5, 34, 20, 35)
    shade(im, base, ST, ST_L, ST_D)
    paint(im, rect(3, 39, 22, 39), ST_DD)
    col_ = rect(7, 23, 18, 33)
    paint(im, col_, ST)
    paint(im, rect(7, 23, 8, 33), ST_L)                                       # lit on its left
    paint(im, rect(17, 23, 18, 33), ST_D)
    for x in (10, 13, 16):                                                     # flutes
        paint(im, rect(x, 24, x, 32), ST_D if x > 10 else ST)
    paint(im, rect(11, 24, 11, 32), ST_L)
    paint(im, {(12, 27), (12, 29), (14, 28)}, CY)                              # runes, glowing faintly
    im.put(12, 28, CY_L)
    cap = rect(4, 20, 21, 22)
    shade(im, cap, ST, ST_L, ST_D)
    paint(im, rect(4, 22, 21, 22), ST_DD)
    paint(im, rect(8, 19, 17, 19), GOLD)                                       # the gold dish
    paint(im, rect(8, 19, 11, 19), GOLD_L)
    paint(im, rect(9, 18, 16, 18), GOLD_D)
    # the light on the dish, under the star
    glow = (STAR_L, STAR)[i % 2]
    paint(im, {(11, 18), (12, 18), (13, 18), (14, 18)}, glow)
    cy = 9 + bob
    # the star itself
    star = _star5(12.5, cy + .8, 7.2, 3.1)
    paint(im, star, STAR)
    lit = {(x, y) for x, y in star if (x - 12.5) + (y - cy) < -1.5}
    paint(im, lit, STAR_L)
    paint(im, {(x, y) for x, y in star if (x - 12.5) + (y - cy) > 3.5}, '#e0a020')
    paint(im, {(12, cy), (13, cy), (12, cy + 1)}, STAR_W)
    out = outline(im, '#3a2a10')
    # sparks round it, turning (drawn after the outline: loose light)
    ring = ((2, cy - 4), (22, cy - 6), (23, cy + 5), (1, cy + 7), (12, cy - 9 + 0), (20, cy + 11), (4, cy + 12), (24, cy))
    for n, (x, y) in enumerate(ring):
        if (n + i) % 3 == 0:
            out.put(x, y, STAR_W)
            for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                if out.get(x + dx, y + dy)[3] == 0:
                    out.put(x + dx, y + dy, STAR)
        elif (n + i) % 3 == 1:
            out.put(x, y, STAR_L)
    return out


def altar():
    return strip([altar_frame(i) for i in range(4)])


def cauldron_frame(i):
    """The Cauldron: a black iron pot on three short legs over a small fire, a lilac brew bubbling in it
    and sparkles rising off it."""
    im = Img(30, 32)
    # the fire under it: logs, then flames that lick up by turns
    paint(im, rect(8, 28, 21, 29), WOOD)
    paint(im, rect(8, 28, 21, 28), WOOD_L)
    paint(im, {(7, 29), (22, 29)}, WOOD_D)
    paint(im, rect(10, 30, 19, 30), WOOD_D)
    flames = (((10, 27), (11, 26), (11, 27), (14, 25), (14, 26), (14, 27), (15, 26), (15, 27), (18, 26), (18, 27), (19, 27)),
              ((10, 26), (10, 27), (11, 27), (13, 26), (13, 27), (14, 25), (14, 26), (14, 27), (17, 27), (18, 25), (18, 26), (18, 27)),
              ((11, 25), (11, 26), (11, 27), (12, 27), (15, 25), (15, 26), (15, 27), (14, 27), (18, 27), (19, 26), (19, 27)),
              ((10, 27), (11, 26), (11, 27), (14, 26), (14, 27), (15, 25), (15, 26), (15, 27), (17, 26), (18, 26), (18, 27), (19, 27)))
    # the legs
    paint(im, {(6, 26), (6, 27), (5, 28), (23, 26), (23, 27), (24, 28)}, IRON_D)
    # the pot: a round belly, lit on its upper left
    belly = ell(14.5, 16.5, 11.5, 8.5) - rect(0, 0, 30, 11)
    shade(im, belly, IRON, IRON_L, IRON_D, hd=2, ld=2)
    paint(im, {(x, y) for x, y in belly if y > 22 and x > 9 and x < 20}, '#7a3a2a')   # the fire's light on its bottom
    paint(im, {(x, y) for x, y in belly if y == 23 and 11 < x < 18}, '#a8502a')
    im.put(6, 15, IRON_L)
    paint(im, {(7, 14), (8, 14), (6, 16)}, '#8a86a0')                        # a shine on the iron
    # the rim, and the brew in it
    rim = ell(14.5, 11.5, 12, 3.5)
    paint(im, rim, IRON_D)
    paint(im, {(x, y) for x, y in rim if y <= 10}, IRON_L)
    brew = ell(14.5, 11.6, 9.8, 2.4)
    paint(im, brew, BREW)
    paint(im, {(x, y) for x, y in brew if y == min(yy for _, yy in brew)}, BREW_D)   # the far edge, in the rim's shade
    # bubbles that rise and pop, turn by turn
    bubbles = (((9, 11), (16, 12)), ((11, 11), (18, 11)), ((8, 12), (14, 11), (19, 12)), ((12, 12), (17, 11)))
    for x, y in bubbles[i]:
        im.put(x, y, BREW_L)
        im.put(x + 1, y, BREW_L)
        im.put(x, y - 1, BREW_L)
    paint(im, {(5, 13), (6, 14), (24, 13), (23, 14)}, IRON)                  # its two ear-handles
    for x, y in flames[i]:                                                     # the flames, licking up round its bottom
        y -= 1
        im.put(x, y, '#ffd24a' if y <= 24 else '#f68a2c' if y == 25 else '#e0402a')
    for x in range(9, 21):                                                     # embers under the logs
        if (x + i) % 3 == 0:
            im.put(x, 27, '#ff8a3a')
    out = outline(im)
    # sparkles and a little steam rising, by turns (loose: after the outline)
    rise = ((10, 7), (17, 5), (13, 2), (20, 8), (8, 3))
    for n, (x, y) in enumerate(rise):
        yy = y - (i + n) % 4
        c = (BREW_L, '#ffffff', MG_L, BREW)[(n + i) % 4]
        if yy >= 0:
            out.put(x, yy, c)
    if i % 2 == 0:
        for x, y in ((15, 8), (14, 7)):
            out.put(x, y, '#d8c8f0')
    return out


def cauldron():
    return strip([cauldron_frame(i) for i in range(4)])


def font_frame(i):
    """The Blessing font: a wide stone basin on a short stem, full of water that glows cyan, a shimmer
    passing over it and motes of light lifting off."""
    im = Img(28, 32)
    base = rect(6, 28, 21, 30) | rect(8, 26, 19, 27)
    shade(im, base, ST, ST_L, ST_D)
    paint(im, rect(6, 30, 21, 30), ST_DD)
    stem = rect(10, 17, 17, 25)
    paint(im, stem, ST)
    paint(im, rect(10, 17, 11, 25), ST_L)
    paint(im, rect(16, 17, 17, 25), ST_D)
    paint(im, rect(10, 21, 17, 21), ST_D)                                      # a carved ring round it
    paint(im, rect(10, 20, 17, 20), ST_L)
    # the basin: a bowl, wide at the top
    bowl = ell(13.5, 11, 12.5, 7) - rect(0, 0, 28, 9)
    shade(im, bowl, ST, ST_L, ST_D, hd=2, ld=2)
    paint(im, {(x, y) for x, y in bowl if y == max(yy for xx, yy in bowl if xx == x)}, ST_DD)
    for x in (6, 11, 16, 21):                                                  # leaves carved on its side
        paint(im, {(x, 13), (x + 1, 14), (x, 15)}, ST_D if x > 13 else ST_L)
    lip = ell(13.5, 9.5, 13, 3.6)
    paint(im, lip, ST_L)
    paint(im, {(x, y) for x, y in lip if y >= 11}, ST)
    water = ell(13.5, 9.7, 10.8, 2.5)
    paint(im, water, CY)
    paint(im, {(x, y) for x, y in water if y == min(yy for _, yy in water)}, CY_D)
    # the shimmer: a band of light that slides across
    sx = 6 + i * 4
    paint(im, {(x, y) for x, y in water if sx <= x <= sx + 2 and y >= 9}, CY_L)
    paint(im, {(x, y) for x, y in water if x == sx + 3 and y == 10}, '#ffffff')
    out = outline(im)
    # motes of light rising off it (loose)
    for n, (x, y) in enumerate(((7, 5), (14, 3), (20, 6), (11, 1), (18, 2))):
        yy = y - (i + n * 3) % 4
        if yy >= 0:
            out.put(x, yy, (CY_L, '#ffffff', CY, CY_L)[(i + n) % 4])
    return out


def font():
    return strip([font_frame(i) for i in range(4)])


def door():
    """The way out: a purple mat on the floor in front of the door, a gold arrow pointing out."""
    im = Img(24, 12)
    mat = rect(1, 1, 22, 10)
    shade(im, mat, PU, PU_L, PU_D)
    paint(im, rect(2, 2, 2, 9), GOLD_D)
    paint(im, rect(21, 2, 21, 9), GOLD_D)
    paint(im, rect(11, 2, 12, 5), GOLD_L)                                    # the arrow's shaft, then its head
    for y, (a, b) in enumerate(((8, 15), (9, 14), (10, 13), (11, 12)), 6):
        paint(im, rect(a, y, b, y), GOLD_L)
    return outline(im, PU_DD)


# ============================================================ what else stands in it
def candle_frame(i):
    """A tall iron candle stand with a fat wax candle."""
    im = Img(8, 26)
    flame = ((3, 1), (4, 1), (3, 2), (4, 2), (3, 3), (4, 3)), ((4, 0), (3, 1), (4, 1), (3, 2), (4, 2), (4, 3)), ((3, 0), (3, 1), (4, 1), (3, 2), (4, 2), (3, 3))
    for x, y in flame[i]:
        im.put(x, y, '#ffd24a' if y < 2 else '#f68a2c')
    im.put(3 + (i % 2), 2, '#fff6c8')
    paint(im, rect(2, 4, 5, 8), '#e8dcc8')                                   # the candle, wax run down it
    paint(im, rect(2, 4, 2, 8), '#fff6e6')
    paint(im, {(5, 6), (5, 7)}, '#c8b89c')
    paint(im, rect(1, 9, 6, 9), STEEL_L)                                     # its dish
    paint(im, rect(3, 10, 4, 21), STEEL)
    paint(im, rect(3, 10, 3, 21), STEEL_L)
    paint(im, rect(2, 15, 5, 15), STEEL_D)
    paint(im, rect(1, 22, 6, 23), STEEL_D)
    paint(im, rect(1, 22, 6, 22), STEEL)
    return outline(im)


def candle():
    return strip([candle_frame(i) for i in range(3)])


def mushrooms():
    """Glowing blue mushrooms grown in a clay pot."""
    im = Img(14, 18)
    for cx, top, r, stalk in ((4.5, 4, 3.4, 4), (9.5, 1, 4.2, 6), (7.5, 8, 2.4, 2)):
        cap = ell(cx, top + 2.2, r, 2.4) - rect(0, int(top + 3), 14, 18)
        paint(im, rect(int(cx) - 0, top + 3, int(cx), top + 3 + stalk), '#e8e0f0')
        paint(im, cap, CY_D)
        paint(im, {(x, y) for x, y in cap if y <= top + 1}, CY)
        paint(im, {(int(cx) - 1, top + 1)}, CY_L)
    pot = rect(2, 12, 11, 13) | rect(3, 14, 10, 16)
    shade(im, pot, '#b5623a', '#d98a5c', '#7f3f24')
    paint(im, rect(2, 12, 11, 12), '#d98a5c')
    out = outline(im)
    for x, y in ((1, 2), (13, 5), (12, 0)):                                   # motes
        out.put(x, y, CY_L)
    return out


def crate():
    """A crate of raw crystals, magenta and cyan, some taller than its sides."""
    im = Img(16, 18)
    for x0, top, c, hi, lo in ((2, 5, MG, MG_L, MG_D), (5, 2, CY, CY_L, CY_D), (8, 4, MG, MG_L, MG_D), (10, 1, CY, CY_L, CY_D), (12, 6, MG, MG_L, MG_D)):
        shard = {(x, y) for x in (x0, x0 + 1) for y in range(top + (1 if x == x0 + 1 else 0), 10)}
        paint(im, shard, c)
        paint(im, {(x, y) for x, y in shard if x == x0 and y <= top + 1}, hi)
        paint(im, {(x, y) for x, y in shard if x == x0 + 1 and y >= top + 2}, lo)
    box = rect(1, 9, 14, 16)
    paint(im, box, WOOD)
    paint(im, rect(1, 9, 14, 9), WOOD_L)
    paint(im, rect(1, 9, 1, 16), WOOD_L)
    paint(im, rect(14, 10, 14, 16), WOOD_D)
    paint(im, rect(2, 13, 13, 13), WOOD_D)                                     # its planks
    paint(im, {(7, 10), (7, 11), (7, 12), (8, 14), (8, 15), (8, 16)}, WOOD_D)
    paint(im, rect(1, 16, 14, 16), WOOD_DD)
    out = outline(im)
    out.put(11, 0, '#ffffff')
    return out


def spellbooks():
    """Old spellbooks piled on the floor, a candle stub on top."""
    im = Img(16, 16)
    for (x0, x1, y, c, lc) in ((1, 13, 13, PU, PU_L), (2, 12, 10, '#2f6a5a', '#4a9a84'), (1, 12, 7, '#8a2a3a', '#b8485a')):
        paint(im, rect(x0, y - 2, x1, y), c)
        paint(im, rect(x0, y - 2, x1, y - 2), lc)
        paint(im, rect(x1, y - 1, x1, y - 1), '#fff4d6')                     # pages
        paint(im, {(x0 + 2, y - 1), (x0 + 3, y - 1)}, GOLD)                   # a gold clasp
    paint(im, rect(6, 1, 8, 4), '#e8dcc8')                                    # a candle stub
    paint(im, rect(6, 1, 6, 4), '#fff6e6')
    im.put(7, 0, '#ffd24a')
    return outline(im)


# ============================================================ the room
def _bottle_shelf(g, x0, x1, top, seed):
    """One bay of shelves on the back wall: a dark wooden case, three boards of bottles and jars, some
    of them glowing."""
    rnd = lcg(seed)
    paint(g, rect(x0, top, x1, BACK_FOOT - 6), WOOD_DD)
    paint(g, rect(x0, top, x1, top + 1), WOOD)
    paint(g, rect(x0, top, x0, BACK_FOOT - 6), WOOD_D)
    paint(g, rect(x1, top, x1, BACK_FOOT - 6), WOOD_D)
    glows = ((CY, CY_L), (MG, MG_L), (GR, GR_L), (AM, AM_L), (BREW, BREW_L))
    for row in range(3):
        y0 = top + 3 + row * 10
        paint(g, rect(x0 + 1, y0, x1 - 1, y0 + 7), '#22182a')                  # the dark behind them
        x = x0 + 2
        while x <= x1 - 3:
            kind = int(next(rnd) * 4)
            c, hi = glows[int(next(rnd) * len(glows))]
            if next(rnd) < .25:                                              # a dull one: not every bottle glows
                c, hi = blend(c, '#3a3048', .55), blend(hi, '#3a3048', .45)
            foot = y0 + 7
            if kind == 0:                                                    # a round flask
                paint(g, rect(x, foot - 2, x + 2, foot), c)
                g.put(x + 1, foot - 3, '#b0aac0')
                g.put(x + 1, foot - 4, WOOD_L)
                g.put(x, foot - 2, hi)
                x += 4
            elif kind == 1:                                                  # a tall bottle
                paint(g, rect(x, foot - 4, x + 1, foot), c)
                g.put(x, foot - 5, '#b0aac0')
                g.put(x, foot - 6, WOOD_L)
                paint(g, {(x, foot - 4), (x, foot - 3)}, hi)
                x += 3
            elif kind == 2:                                                  # a squat jar with a cork
                paint(g, rect(x, foot - 1, x + 2, foot), c)
                paint(g, rect(x, foot - 2, x + 2, foot - 2), WOOD_L)
                g.put(x, foot - 1, hi)
                x += 4
            else:                                                            # a gap, a little scroll
                if next(rnd) < .5:
                    paint(g, rect(x, foot - 1, x + 2, foot), '#e8dcb8')
                    g.put(x + 2, foot - 1, '#c8b890')
                x += 3
        paint(g, rect(x0 + 1, y0 + 8, x1 - 1, y0 + 8), WOOD)                 # the board
        paint(g, rect(x0 + 1, y0 + 9, x1 - 1, y0 + 9), WOOD_D)


def _moon_window(g, cx, cy, r):
    """A round window in the back wall: night sky, a crescent moon and stars, a gold rim, a cross of lead."""
    paint(g, ell(cx, cy, r + 2.5), ST_DD)                                     # the deep stone round it
    paint(g, ell(cx, cy, r + 1.5), GOLD_D)
    paint(g, ell(cx, cy, r + 1.5) - ell(cx + .7, cy + .7, r + .8), GOLD)      # its rim, lit upper left
    sky = ell(cx, cy, r)
    for x, y in sky:
        t = (y - (cy - r)) / (2 * r)
        c = '#1a1430' if t < .35 else NIGHT if t < .7 else '#2a2050'
        if abs(t - .35) < .05 and (x + y) % 2 or abs(t - .7) < .05 and (x + y) % 2:
            c = NIGHT
        g.put(x, y, c)
    moon = ell(cx + 4, cy - 3, 4.2) - ell(cx + 6, cy - 4.5, 3.6)
    paint(g, moon, '#fff1b8')
    paint(g, {(x, y) for x, y in moon if y > cy - 1}, '#e8cf80')
    for x, y in ((cx - 7, cy - 5), (cx - 3, cy - 9), (cx - 9, cy + 2), (cx + 1, cy + 6), (cx + 8, cy + 5), (cx - 4, cy + 8)):
        g.put(int(x), int(y), '#ffffff' if (x + y) % 3 else '#bfe8ff')
    for x, y in ((cx - 6, cy - 1), (cx + 9, cy - 1), (cx - 1, cy - 4)):
        g.put(int(x), int(y), '#8f88c0')
    paint(g, {(x, y) for x, y in sky if x == int(cx)} | {(x, y) for x, y in sky if y == int(cy)}, '#3a3250')   # the lead cross
    paint(g, ell(cx, cy, 1.2), '#3a3250')
    for x, y in sky:                                                          # a glint on the glass
        if (x - cx) + (y - cy) == -r + 2 and x < cx:
            g.put(x, y, '#5a5290')


def _herbs(g, x0, x1, y):
    """A rod across the wall with bundles of herbs and a string of crystals hung from it to dry."""
    paint(g, rect(x0, y, x1, y), WOOD_D)
    paint(g, rect(x0, y - 1, x1, y - 1), WOOD)
    rnd = lcg(x0 + y)
    x = x0 + 2
    n = 0
    while x < x1 - 2:
        g.put(x, y + 1, '#c8b890')                                            # the string
        if n % 3 == 2:                                                        # a crystal on a string
            paint(g, {(x, y + 2), (x, y + 3)}, '#c8b890')
            paint(g, {(x, y + 4), (x, y + 5), (x, y + 6)}, CY if n % 2 else MG)
            g.put(x, y + 4, CY_L if n % 2 else MG_L)
            g.put(x, y + 7, CY_D if n % 2 else MG_D)
        else:                                                                 # a bundle of herbs, head down
            c, cl = (('#5f9a4a', '#8cc46a'), ('#8a7a3a', '#b8a85a'), ('#7a5a9a', '#a184c4'))[int(next(rnd) * 3)]
            paint(g, {(x, y + 2), (x, y + 3)}, '#a8823a')
            paint(g, rect(x - 1, y + 4, x + 1, y + 6) | {(x, y + 7)}, c)
            paint(g, {(x - 1, y + 4), (x - 1, y + 5)}, cl)
        x += 4
        n += 1


def land():
    """The floor and the walls: one full picture. Nothing in this room goes over the walkers."""
    g = Img(W, H, DARK)
    x0, y0, x1, y1 = ROOM
    # the floor: flags of stone in rows, each row's joints shifted, a few stones lighter or darker
    rnd = lcg(23)
    for row, ry in enumerate(range(BACK_FOOT + 1, y1 + 1, 9)):
        xs = [x0]
        x = x0 - (row * 7) % 13
        while x < x1:
            x += 11 + int(next(rnd) * 9)
            xs.append(min(x, x1 + 1))
        for a, b in zip(xs, xs[1:]):
            tone = next(rnd)
            c = FLAG_L if tone < .18 else FLAG_D if tone > .85 else FLAG
            for y in range(ry, min(ry + 9, y1 + 1)):
                for xx in range(max(a, x0), min(b, x1 + 1)):
                    cc = c
                    if y == ry + 8 or xx == b - 1:
                        cc = FLAG_DD                                         # the gap between stones
                    elif y == ry or xx == a:
                        cc = blend(c, '#ffffff', .12)                         # its lit edge
                    g.put(xx, y, cc)
    for _ in range(70):                                                      # wear and specks
        x, y = x0 + 8 + int(next(rnd) * (x1 - x0 - 16)), BACK_FOOT + 3 + int(next(rnd) * (y1 - BACK_FOOT - 10))
        g.put(x, y, FLAG_D if next(rnd) < .6 else FLAG_L)
    # the runner from the door to the altar: deep purple, gold edges, small stars along it
    cx0, cx1 = 96, 111
    paint(g, rect(cx0, 100, cx1, y1 - WALL), PU_D)
    paint(g, rect(cx0, 100, cx0 + 1, y1 - WALL), GOLD)
    paint(g, rect(cx1 - 1, 100, cx1, y1 - WALL), GOLD)
    paint(g, rect(cx0, 100, cx1, 101), GOLD)
    paint(g, rect(cx0 + 2, 102, cx1 - 2, y1 - WALL), PU_D)
    for y in range(106, y1 - WALL - 3, 10):
        paint(g, {(103, y), (104, y), (103, y + 2), (104, y + 2), (102, y + 1), (105, y + 1)}, PU_L)
        paint(g, {(103, y + 1), (104, y + 1)}, GOLD_L)
    # a ring of stars inlaid in the floor, round the middle of the room
    mx, my = 104, 146
    ring = ell(mx, my, 30, 16) - ell(mx, my, 28.6, 14.8)
    paint(g, {(x, y) for x, y in ring if not (cx0 <= x <= cx1)}, GOLD_D)
    inner = ell(mx, my, 22, 11) - ell(mx, my, 21, 10.2)
    paint(g, {(x, y) for x, y in inner if not (cx0 <= x <= cx1)}, PU_L)
    for a in range(0, 360, 30):
        sx, sy = round(mx + 25.5 * math.cos(math.radians(a))), round(my + 13.2 * math.sin(math.radians(a)))
        if not (cx0 - 1 <= sx <= cx1 + 1):
            g.put(sx, sy, GOLD_L)
            if a % 90 == 0:
                for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                    g.put(sx + dx, sy + dy, GOLD)
    # a soft shadow under the back wall
    for y in range(BACK_FOOT + 1, BACK_FOOT + 5):
        for x in range(x0 + WALL, x1 - WALL + 1):
            if y < BACK_FOOT + 3 or (x + y) % 2 == 0:
                g.p[y][x] = blend(g.p[y][x], '#141a2c', .32)

    # the back wall: courses of stone, lit by the candles
    for y in range(BACK_TOP, BACK_FOOT + 1):
        for x in range(x0, x1 + 1):
            course = (y - BACK_TOP) // 6
            c = ST
            if (y - BACK_TOP) % 6 == 5:
                c = ST_D                                                     # the mortar under a course
            elif (x + course * 7) % 14 == 0:
                c = ST_D                                                     # a joint
            elif (x + course * 7) % 14 == 1 and (y - BACK_TOP) % 6 == 0:
                c = ST_L                                                     # a stone's lit corner
            g.put(x, y, c)
    paint(g, rect(x0, BACK_FOOT - 5, x1, BACK_FOOT), ST_DD)                # a skirting of dark stone
    paint(g, rect(x0, BACK_FOOT - 5, x1, BACK_FOOT - 5), ST_D)
    _bottle_shelf(g, 46, 80, BACK_TOP + 2, 7)
    _bottle_shelf(g, 128, 161, BACK_TOP + 2, 19)
    _moon_window(g, 104, 48, 12)
    # two candles in iron sconces either side of the window, their light warm on the stone
    for sx in (86, 122):
        for x, y in ell(sx, 46, 7, 7):
            if (x + y) % 2 == 0 and g.p[y][x][:3] in ((140, 130, 166), (108, 98, 136)):
                g.p[y][x] = blend(g.p[y][x], '#ffcf7a', .22)
        paint(g, rect(sx - 2, 52, sx + 2, 52), STEEL)
        paint(g, rect(sx, 53, sx, 55), STEEL_D)
        paint(g, rect(sx - 1, 48, sx + 1, 51), '#e8dcc8')
        g.put(sx - 1, 48, '#fff6e6')
        paint(g, {(sx, 46), (sx, 47)}, '#ffd24a')
        g.put(sx, 45, '#fff6c8')
    _herbs(g, 47, 79, BACK_TOP + 1)
    _herbs(g, 129, 160, BACK_TOP + 1)
    # the walls' tops: stone, lit along the inner edge (as the Library's)
    for box in ((x0, y0, x1, BACK_TOP - 1), (x0, y0, x0 + WALL - 1, y1), (x1 - WALL + 1, y0, x1, y1), (x0, y1 - WALL + 1, x1, y1)):
        paint(g, rect(*box), TOP)
    paint(g, rect(x0, y0, x1, y0), TOP_L)
    paint(g, rect(x0, y0, x0, y1), TOP_L)
    paint(g, rect(x0 + WALL - 1, BACK_TOP, x0 + WALL - 1, y1 - WALL), TOP_D)
    paint(g, rect(x1 - WALL + 1, BACK_TOP, x1 - WALL + 1, y1 - WALL), TOP_L)
    paint(g, rect(x1, y0, x1, y1), TOP_D)
    paint(g, rect(x0, y1, x1, y1), TOP_D)
    paint(g, rect(x0 + WALL, y1 - WALL + 1, x1 - WALL, y1 - WALL + 1), TOP_L)
    paint(g, rect(x0, BACK_TOP - 1, x1, BACK_TOP - 1), TOP_D)
    for x in range(x0 + 9, x1, 14):                                          # joints in the stone
        paint(g, rect(x, y0 + 1, x, BACK_TOP - 2), TOP_D)
        paint(g, rect(x + 5, y1 - WALL + 2, x + 5, y1 - 1), TOP_D)
    for y in range(BACK_TOP + 8, y1 - WALL, 14):
        paint(g, rect(x0 + 1, y, x0 + WALL - 2, y), TOP_D)
        paint(g, rect(x1 - WALL + 2, y + 6, x1 - 1, y + 6), TOP_D)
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


# ============================================================ putting it together
def scene():
    """Everything that stands in the room. Returns (places, props): each entry has its trimmed picture."""
    draw = {'altar': altar, 'cauldron': cauldron, 'font': font, 'door': door}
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
    for at in MUSHROOMS:
        prop('mushrooms', mushrooms(), at)
    for at in CRATES:
        prop('crate', crate(), at)
    for at in BOOKS:
        prop('spellbooks', spellbooks(), at)
    return places, props


def _foot(p):
    """The rows of a picture that stand on the floor, as a box (its strip's first frame)."""
    x0, w = p['at'][0], p['size'][0]
    return rect(x0 + 1, p['base'] - PROP_FOOT + 1, x0 + w - 2, p['base'])


def walk_rows(places, props):
    solid = set()
    for pid, p in places.items():
        if pid not in UNDER:
            solid |= _foot(p)
    for p in props:
        solid |= _foot(p)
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
        sys.exit(f'magicroom: the start {SPAWN} is not on open floor')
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
            sys.exit(f'magicroom: {pid} is used from {p["spot"]}, which cannot be walked to')
        if pid not in UNDER and sy < p['base'] - 2:
            sys.exit(f'magicroom: {pid} would be used from behind')
        corners = (p['spot'], p['at'], (p['at'][0] + p['size'][0], p['at'][1] + p['size'][1]))
        if not all(x0 <= x <= x1 and y0 <= y <= y1 for x, y in corners):
            sys.exit(f'magicroom: {pid} does not fit inside the room {CORE}: {corners}')
        for other in ids:
            q = places[other]
            if other == pid or other in UNDER:
                continue
            if q['at'][0] <= sx < q['at'][0] + q['size'][0] and q['at'][1] <= sy < q['at'][1] + q['size'][1]:
                sys.exit(f'magicroom: the spot of {pid} is inside the picture of {other}')
            if other > pid and math.hypot(sx - q['spot'][0], sy - q['spot'][1]) < 16:
                sys.exit(f'magicroom: {pid} and {other} are used from the same spot')
            # two names over the things may not cover each other (a name is about 40 x 8 px)
            if other > pid and pid not in UNDER and abs(p['label'][0] - q['label'][0]) < 40 and abs(p['label'][1] - q['label'][1]) < 8:
                sys.exit(f'magicroom: the names of {pid} and {other} would cover each other')
    return len(seen)


HEADER = """\
// The inside of the Magic shop: the wizard's tower on the Plaza, a room the player walks around in. It is
// read like the Library's (js/data/library.js says what each part means): the Star altar opens the stars,
// the Cauldron Stardust, the Blessing font the blessings, and the door leads back to the Plaza.
//
// Written by tools/art/build.py (tools/art/magicroom.py), which also draws the pictures: change it there.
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


def draw_all():
    """The room and what stands in it, checked: (ground, front, tile, places, props, rows, reached)."""
    places, props = scene()
    rows = walk_rows(places, props)
    ground, front = land()
    for p in list(places.values()) + props:                 # what stands on the floor throws a little shadow on it
        if p['sprite'] != 'door':
            cast(ground, p['at'][0] + p['size'][0] / 2, p['base'] + .5, p['size'][0] / 2 + 1, 2.4, .26)
    if not ground.opaque() or (ground.w, ground.h) != (W, H):
        sys.exit('magicroom: the floor must be a full picture with no holes')
    tile = Img(32, 32, DARK)
    rim = [(x, y) for x in range(W) for y in (0, H - 1)] + [(x, y) for y in range(H) for x in (0, W - 1)]
    for x, y in rim:
        if ground.p[y][x] != tile.p[y % 32][x % 32]:
            sys.exit(f'magicroom: something reaches the edge of the picture at ({x}, {y})')
    reached = check_layout(rows, places)
    return ground, front, tile, places, props, rows, reached


def build(root, sheets):
    """Draws everything, writes js/data/magicroom.js, and returns one line saying what was made."""
    ground, front, tile, places, props, rows, reached = draw_all()     # (checked before anything is written)
    out_dir = os.path.join(root, 'assets', 'magicroom')
    os.makedirs(out_dir, exist_ok=True)
    wanted = {'ground.png': ground, 'front.png': front, 'tile.png': tile}
    for p in list(places.values()) + props:
        wanted[f'{p["sprite"]}.png'] = p['img']
    for name, img in wanted.items():
        img.save(os.path.join(out_dir, name))
    for name in os.listdir(out_dir):                        # a picture nothing uses any more
        if name.endswith('.png') and name not in wanted:
            os.remove(os.path.join(out_dir, name))
    compose(ground, places, props, hero_sheet('teal'), shadow()).save(os.path.join(sheets, 'magicroom.png'), 3)

    lines = ['    "dir": "magicroom"', f'    "size": {_flat([W, H])}', f'    "core": {_flat(list(CORE))}', f'    "spawn": {_flat(list(SPAWN))}',
             f'    "cell": {CELL}', '    "ground": "ground"', '    "front": "front"', '    "tile": "tile"',
             '    "walk": [\n' + ',\n'.join(f'        {_flat(v)}' for v in rows) + '\n    ]',
             '    "places": {\n' + ',\n'.join(f'        {json.dumps(k)}: {_flat(_place(v))}' for k, v in places.items()) + '\n    }',
             '    "props": [\n' + ',\n'.join(f'        {_flat(_prop(v))}' for v in props) + '\n    ]']
    with open(os.path.join(root, 'js', 'data', 'magicroom.js'), 'w', encoding='utf-8', newline='\n') as f:
        f.write(HEADER + 'export const MAGICROOM = {\n' + ',\n'.join(lines) + '\n};\n')
    return f'magicroom {W}x{H}: {len(places)} places, {len(props)} props, {reached} squares to walk on'
