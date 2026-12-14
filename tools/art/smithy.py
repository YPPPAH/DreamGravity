"""The inside of the Plaza's blacksmith: a room the player walks around in, read like the pet shop.

One room seen from above and a little from the front: a back wall of soot-dark brick with tools hung on it, a floor of
grey flagstones and the door in the wall nearest to us. At the back the furnace, its fire alive, and the smith at the
anvil (who swings the hammer when something is made or upgraded: js/ui/smithy.js puts the anvil-hit picture up); on the
right the grindstone, its wheel turning; between them the bellows and the quenching trough. On the floor two fine
tables, a side of the runner each, for the crafting to come (props for now). By the door the bins of ores, coal, a
workbench with a vice.
No menu: one walks up to a thing.

build() draws the pictures into assets/smithy/, writes js/data/smithy.js and a picture of the whole room into build/sheets/.
"""
import json
import os
import sys

from px import Img, blend, lcg, text
import math

from world import CELL, GOLD, GOLD_D, GOLD_L, WOOD, WOOD_D, WOOD_L, cast, crop, edge, ell, fit, outline, paint, rect, shade, strip
from library import door
import casinoroom as R
import herodata

HERE = os.path.dirname(os.path.abspath(__file__))

W, H = 352, 352
MID = W // 2
ROOM = (24, 24, 327, 335)
WALL = 6
BACK_TOP, BACK_FOOT = 28, 72
CORE = (ROOM[0], ROOM[1], ROOM[2] + 1, ROOM[3] + 1)
FLOOR = (36, 78, 316, 327)
DOOR = (MID - 11, MID + 10)
SPAWN = (MID, ROOM[3] - 23)
DARK = '#121016'

TABLES = (('table_plans', 100), ('table_gems', 252))     # the fine tables for crafting (to come): the middle of each
TABLE_FOOT = 196                        # where their feet stand
SMITH = dict(hair='buzz', hairc='black', skin='brown', top='apron', pants='black', boots='leather')
ANVIL_AT, ANVIL_SPOT = (146, 40), (178, 112)
GRIND_AT, GRIND_SPOT = (258, 60), (276, 118)
FURNACE_AT = (40, 24)
FURNACE = (104, 60)                     # the forge (64 wide) and its bellows
FURNACE_SPOT = (92, 96)
STRIPS = {'anvil': (4, 650), 'anvil-hit': (4, 650), 'grind': (4, 160), 'furnace': (4, 200), 'furnace-blow': (4, 90)}
TO = {'door': 'plaza'}
UNDER = {'door'}
# what stands about for the look of it, (sprite, at)
DECOR = (('trough', (212, 78)), ('ores', (42, 248)), ('coal', (124, 262)), ('workbench', (250, 244)), ('ingots', (212, 262)),
         ('firewood', (38, 96)), ('sacks', (112, 96)), ('barrel', (294, 104)))

STONE, STONE_B, STONE_L, STONE_D = '#7c7a86', '#6e6c78', '#97949f', '#4e4c58'
BRICK, BRICK_B, BRICK_L, MORTAR = '#5a3a34', '#4c302c', '#74504a', '#2e2024'
TOP, TOP_L, TOP_D = '#3a2a24', '#56403a', '#22160f'
IRON, IRON_L, IRON_D = '#5f6070', '#9aa0b4', '#33343f'
FIRE = ('#ffe48a', '#ffb43a', '#f0662a', '#b8321e')
CLOTH, CLOTH_L, CLOTH_D = '#8a2a2a', '#b04a3a', '#5a1a1a'


# ------------------------------------------------------------------ the room
def land():
    """The floor and the walls: one full picture."""
    g = Img(W, H, DARK)
    x0, y0, x1, y1 = ROOM
    for y in range(BACK_FOOT + 1, y1 + 1):                                       # the floor: big grey flagstones
        row = (y - BACK_FOOT - 1) // 14
        for x in range(x0, x1 + 1):
            col = (x + (row % 2) * 11) // 22
            c = STONE if (row + col) % 3 else STONE_B
            if (y - BACK_FOOT - 1) % 14 == 13 or (x + (row % 2) * 11) % 22 == 0:
                c = STONE_D
            elif (y - BACK_FOOT - 1) % 14 == 0:
                c = STONE_L
            g.put(x, y, c)
    rnd = lcg(9)
    for _ in range(260):                                                          # soot and chips on the stones
        x, y = x0 + int(next(rnd) * (x1 - x0)), BACK_FOOT + 2 + int(next(rnd) * (y1 - BACK_FOOT - 3))
        if g.p[y][x][:3] != tuple(int(STONE_D[i:i + 2], 16) for i in (1, 3, 5)):
            g.p[y][x] = blend(g.p[y][x], '#2a2630', .25)
    rx0, rx1 = MID - 8, MID + 7                                                    # the runner from the door: a worn red cloth
    paint(g, rect(rx0, BACK_FOOT + 40, rx1, y1 - WALL), CLOTH)
    for x in (rx0, rx1):
        paint(g, rect(x, BACK_FOOT + 40, x, y1 - WALL), CLOTH_D)
    for y in range(BACK_FOOT + 44, y1 - WALL, 8):
        paint(g, rect(rx0 + 3, y, rx1 - 3, y), CLOTH_L)
    # the glow of the furnace on the floor in front of it
    fx, fy = FURNACE_AT[0] + 30, BACK_FOOT + 6
    for y in range(BACK_FOOT + 1, BACK_FOOT + 40):
        for x in range(x0 + WALL, x0 + 120):
            d = ((x - fx) / 60) ** 2 + ((y - fy) / 30) ** 2
            if d < 1:
                g.p[y][x] = blend(g.p[y][x], '#ff9a3a', .22 * (1 - d))
    for y in range(BACK_FOOT + 1, BACK_FOOT + 5):                                  # a soft shadow under the back wall
        for x in range(x0 + WALL, x1 - WALL + 1):
            if y < BACK_FOOT + 3 or (x + y) % 2 == 0:
                g.p[y][x] = blend(g.p[y][x], '#100c10', .35)

    # the back wall: soot-dark brick, a stone footing
    for y in range(BACK_TOP, BACK_FOOT + 1):
        row = (y - BACK_TOP) // 5
        for x in range(x0, x1 + 1):
            c = BRICK if (x // 11 + row) % 3 else BRICK_B
            if (y - BACK_TOP) % 5 == 4 or (x + (row % 2) * 5) % 11 == 0:
                c = MORTAR
            elif (y - BACK_TOP) % 5 == 0:
                c = BRICK_L
            g.put(x, y, c)
    paint(g, rect(x0, BACK_FOOT - 6, x1, BACK_FOOT), STONE_D)
    paint(g, rect(x0, BACK_FOOT - 6, x1, BACK_FOOT - 6), STONE)
    # tools on the wall: tongs, hammers, a saw, horseshoes
    for k, tx in enumerate(range(112, 146, 8)):
        paint(g, rect(tx, 36, tx + 1, 54), WOOD_D if k % 2 else WOOD)               # handles
        paint(g, rect(tx - 2, 34, tx + 3, 37), IRON_L if k % 2 else IRON)          # heads
        paint(g, {(tx, 33)}, '#2a2630')
    for k, hx in enumerate((206, 220, 234)):                                       # horseshoes
        paint(g, {(hx + i, 40) for i in range(1, 5)} | {(hx, 41 + i) for i in range(5)} | {(hx + 5, 41 + i) for i in range(5)}, IRON_L)
        paint(g, {(hx + 2, 39)}, '#2a2630')
    g.paste(trophy(), 284, 29)                                                     # a shield with two swords crossed behind it
    # a lantern hung by the sign, its light on the bricks
    for y in range(BACK_TOP, BACK_FOOT - 6):
        for x in range(250, 282):
            d = ((x - 266) / 16) ** 2 + ((y - 46) / 14) ** 2
            if d < 1:
                g.p[y][x] = blend(g.p[y][x], '#ffb45a', .28 * (1 - d))
    paint(g, rect(265, 34, 266, 39), IRON_D)
    paint(g, rect(263, 40, 268, 48), IRON_D)
    paint(g, rect(264, 41, 267, 47), '#ffd27a')
    paint(g, rect(264, 41, 265, 43), '#fff2c0')
    # a sign: SMITHY on a plank
    paint(g, rect(204, 52, 246, 62), WOOD_D)
    paint(g, rect(205, 53, 245, 61), WOOD_L)
    text(g, 213, 55, 'SMITHY', '#3a2416')

    # the walls' tops
    for box in ((x0, y0, x1, BACK_TOP - 1), (x0, y0, x0 + WALL - 1, y1), (x1 - WALL + 1, y0, x1, y1), (x0, y1 - WALL + 1, x1, y1)):
        paint(g, rect(*box), TOP)
    paint(g, rect(x0, y0, x1, y0) | rect(x0, y0, x0, y1), TOP_L)
    paint(g, rect(x0 + WALL - 1, BACK_TOP, x0 + WALL - 1, y1 - WALL), TOP_D)
    paint(g, rect(x1 - WALL + 1, BACK_TOP, x1 - WALL + 1, y1 - WALL), TOP_L)
    paint(g, rect(x1, y0, x1, y1) | rect(x0, y1, x1, y1), TOP_D)
    paint(g, rect(x0 + WALL, y1 - WALL + 1, x1 - WALL, y1 - WALL + 1), TOP_L)
    paint(g, rect(x0, BACK_TOP - 1, x1, BACK_TOP - 1), WOOD_D)
    for y in range(BACK_TOP + 8, y1 - WALL, 18):                                 # iron studs along the side walls' tops
        for x in (x0 + 2, x1 - 3):
            paint(g, rect(x, y, x + 1, y + 1), IRON_L)
    # the doorway
    paint(g, rect(DOOR[0], y1 - WALL + 1, DOOR[1], y1), '#e9d9a8')
    paint(g, rect(DOOR[0], y1 - WALL + 1, DOOR[0] + 1, y1) | rect(DOOR[1] - 1, y1 - WALL + 1, DOOR[1], y1), WOOD_D)
    for y in range(y1 + 1, y1 + 7):
        for x in range(DOOR[0] + 2 + (y - y1), DOOR[1] - 1 - (y - y1)):
            if y < y1 + 3 or (x + y) % 2 == 0:
                g.put(x, y, blend('#e9d9a8', DARK, (y - y1) / 8))
    return g, Img(W, H)


def trophy():
    """On the wall: a heater shield, red with a gold anvil on it, two swords crossed behind it (hilts down)."""
    im = Img(36, 32)
    for flip in (False, True):                                                      # the swords
        sw = Img(36, 32)
        for k in range(26):                                                         # the blade, tip up and out
            x, y = 6 + k, 27 - k
            paint(sw, {(x, y)}, '#e8ecf4')
            paint(sw, {(x + 1, y)}, '#9aa0b4')
        paint(sw, {(32, 1)}, '#e8ecf4')
        paint(sw, {(6 + k, 22 + k) for k in range(-3, 4)} | {(7 + k, 22 + k) for k in range(-3, 4)}, GOLD)   # the guard
        paint(sw, {(3, 29), (4, 28), (4, 29), (5, 27)}, '#5a3a26')                  # the grip
        paint(sw, {(2, 30), (2, 31), (1, 30)}, GOLD_D)                               # the pommel
        sw = outline(sw)
        if flip:
            sw.p = [row[::-1] for row in sw.p]
        im.paste(sw, 0, 0)
    sh = Img(36, 32)                                                                # the shield
    body = {(x, y) for y in range(5, 27) for x in range(9, 27)
            if y < 15 or abs(x - 17.5) <= 8.5 * math.sqrt(max(0, 1 - ((y - 15) / 12) ** 2))}
    paint(sh, body, GOLD_D)
    inner = {(x, y) for x, y in body if all(n in body for n in ((x - 1, y), (x + 1, y), (x, y - 1), (x, y + 1)))}
    shade(sh, inner, CLOTH, CLOTH_L, CLOTH_D)
    paint(sh, {(x, 6) for x in range(10, 26)}, GOLD_L)
    paint(sh, rect(13, 11, 22, 12) | rect(12, 11, 12, 11) | rect(16, 13, 19, 15) | rect(14, 16, 21, 17), GOLD)   # an anvil
    paint(sh, rect(13, 11, 22, 11), GOLD_L)
    im.paste(outline(sh), 0, 0)
    return im


# ------------------------------------------------------------- what stands in it
def _block(im, x0, y0, x1, y1, base, warm=None):
    """One dressed stone block: lit on its top and left, dark at its foot and right (mortar is what is left around it)."""
    for y in range(y0, y1 + 1):
        for x in range(x0, x1 + 1):
            c = STONE_L if y == y0 or x == x0 else STONE_D if y == y1 or x == x1 else base
            im.put(x, y, blend(c, '#ff8a3a', warm(x, y)) if warm else c)


def forge_frame(i, hot=False):
    """The forge: a hearth of big dressed stones with a round-arched mouth, the fire in it alive (`i` of 4) on a bed of
    coals, a stone sill in front lit by it; over it a riveted iron hood and its flue going up through the ceiling."""
    im = Img(64, 60)
    cx = 31.5
    glow = lambda x, y: max(0, .45 - (((x - cx) / 30) ** 2 + ((y - 40) / 20) ** 2) * .45)
    # the hearth: courses of stone, staggered
    paint(im, rect(4, 24, 59, 55), MORTAR)
    for row, y in enumerate(range(24, 54, 6)):
        xs = [4] + list(range(4 + (7 if row % 2 else 12), 60, 14)) + [60]
        for a, b in zip(xs, xs[1:]):
            if b - a > 2:
                _block(im, a, y, b - 2, y + 4, STONE if (a // 14 + row) % 3 else STONE_B, glow)
    paint(im, rect(2, 54, 61, 59), STONE_D)                                         # the plinth
    paint(im, rect(2, 54, 61, 54), STONE)
    # the mouth: a round arch
    mouth = (ell(cx, 37, 13, 10) & rect(0, 27, 63, 37)) | rect(19, 37, 44, 48)
    ring = ((ell(cx, 37, 17, 14) & rect(0, 23, 63, 37)) | rect(15, 37, 48, 48)) - mouth
    for x, y in ring:                                                               # its arch stones, a keystone at the top
        k = int((math.atan2(y - 37, x - cx) + math.pi) / math.pi * 9) if y < 37 else (y - 37) // 4 + 20
        c = '#b8b4c0' if k % 2 else '#a29eac'
        im.put(x, y, blend(c, '#ff9a4a', .25))
    for x, y in ring:
        a = math.atan2(y - 37, x - cx)
        if y < 37 and abs(((a + math.pi) / math.pi * 9) % 1) < .12:
            im.put(x, y, MORTAR)
    paint(im, rect(29, 23, 34, 26) - mouth, '#c4c0cc')
    paint(im, rect(29, 23, 34, 23), '#dcd8e2')
    paint(im, rect(29, 23, 29, 26) | rect(34, 23, 34, 26), MORTAR)
    paint(im, mouth, '#1a0a0c')
    # the fire: hot at its heart, licking up the back of the arch
    rnd = lcg(31 + i * 17)
    for x, y in sorted(mouth):
        lick = math.sin(x * .9 + i * 1.7) * 2.5 + math.sin(x * .37 - i) * 2
        h = 46 - y                                                                  # how high above the coals
        reach = (17 if hot else 12) + lick - abs(x - cx) * (.25 if hot else .35)
        if h < reach:
            f = h / max(reach, 1) + next(rnd) * .18
            im.put(x, y, FIRE[0] if f < .3 else FIRE[1] if f < .55 else FIRE[2] if f < .8 else FIRE[3])
    for x in range(19, 45):                                                         # the bed of coals
        for y in (45, 46, 47, 48):
            v = (x * 7 + y * 3 + i * 5) % 9
            if y >= 47 or v < 6:
                im.put(x, y, '#ffe48a' if v == 0 else '#ff8a2a' if v < 3 else '#b8321e' if v < 6 else '#5a1a14')
    # the sill in front: a thick slab, its top lit by the fire
    paint(im, rect(12, 48, 51, 49), blend(STONE_L, '#ffb45a', .45))
    paint(im, rect(12, 48, 51, 48), blend('#c8c4d0', '#ffd08a', .45))
    paint(im, rect(12, 50, 51, 52), STONE_D)
    paint(im, rect(12, 53, 51, 53), '#3a3844')
    # the hood: riveted iron, its flue going up
    hood = {(x, y) for y in range(10, 24) for x in range(round(24 - (y - 10) * 1.45), round(40 + (y - 10) * 1.45))}
    for x, y in hood:
        im.put(x, y, '#4a4856' if (x + 2) % 9 else '#3a3844')
    paint(im, edge(hood, -1, 0) | edge(hood, 0, -1), '#6a6878')
    paint(im, rect(3, 22, 60, 23), '#2e2c38')
    paint(im, rect(3, 21, 60, 21), '#5a5868')
    for x in range(6, 59, 6):
        paint(im, {(x, 22)}, IRON_L)
    flue = rect(25, 0, 38, 9)
    for x, y in flue:
        im.put(x, y, '#3e3c4a')
    paint(im, rect(25, 0, 26, 9), '#5a5868')
    paint(im, rect(37, 0, 38, 9), '#2a2834')
    for y in (2, 7):
        paint(im, rect(24, y, 39, y + 1), '#5a5868')
        paint(im, {(26, y), (31, y), (36, y)}, IRON_L)
    for k, (sx, sy) in enumerate(((27, 30), (34, 28), (30, 25)) + (((24, 33), (38, 31), (33, 22), (21, 27)) if hot else ())):
        if (k + i) % 2 == 0 or hot:                                                 # sparks up into the hood
            paint(im, {(sx + (i % 2), sy - i)}, '#ffe48a' if k % 3 else '#fff6d0')
    return outline(im)


def furnace_frame(i, hot=False):
    """The forge with its bellows beside it, one picture (walked up to, it smelts: js/ui/smithy.js). `hot`: the bellows
    pumped hard, the fire roaring (the heat game's picture, furnace-blow)."""
    im = Img(*FURNACE)
    im.paste(forge_frame(i, hot), 0, 0)
    im.paste(bellows_frame(i if hot else (0, 0, 1, 1)[i]), 59, 34)
    return im


def bellows_frame(i):
    """The great bellows on its trestle by the forge, from the side: two paddle boards hinged at the brass nozzle (in the
    fire, on the left), pleated leather between them, folds pointing to the nozzle. It pumps (`i` of 4: the top board
    rises and falls, the pleats with it)."""
    im = Img(40, 26)
    mid = 12
    rise = (7, 9, 11, 9)[i]                                                         # how far the top board's end is up
    def top_y(x):
        return mid - 1 - (x - 8) * rise / 27
    def bot_y(x):
        return mid + 1 + (x - 8) * 7 / 27
    for x in range(9, 35):                                                          # the leather, puffed out a little
        t, b = round(top_y(x)) + 1, round(bot_y(x)) - 1
        for y in range(t, b + 1):
            fold = (x - 9 - abs(y - (t + b) / 2) * .7) % 5
            im.put(x, y, '#9a5434' if fold < 1 else '#3e1c10' if fold < 2 else '#64301c')
    for x in range(8, 36):                                                          # the boards: paddles, two pixels thick
        ty, by = round(top_y(x)), round(bot_y(x))
        paint(im, {(x, ty), (x, ty - 1)}, WOOD_L)
        paint(im, {(x, ty - 1)}, '#e0b47a')
        paint(im, {(x, by), (x, by + 1)}, WOOD)
        paint(im, {(x, by + 1)}, WOOD_D)
    for x, y in ((36, round(top_y(36))), (37, round(top_y(37)) - 1), (38, round(top_y(38)) - 1)):   # the handles
        paint(im, {(x, y), (x, y - 1)}, WOOD_D)
    paint(im, rect(1, mid - 1, 8, mid + 1), GOLD_D)                                 # the nozzle
    paint(im, rect(2, mid - 1, 8, mid - 1), GOLD_L)
    paint(im, rect(0, mid - 1, 0, mid + 1), IRON_D)
    paint(im, rect(7, mid - 2, 9, mid + 2), IRON)                                   # its iron collar
    for x in (14, 29):                                                              # the trestle
        y0 = round(bot_y(x)) + 2
        shade(im, rect(x, y0, x + 2, 25), WOOD, WOOD_L, WOOD_D)
    return outline(im)


def sacks():
    """Two burlap sacks of charcoal against the wall, tied at the neck; one open, the charcoal showing."""
    im = Img(28, 30)
    def sack(cx, top, open_):
        body = ell(cx, top + 15, 7, 9) | (ell(cx, top + 9, 5.5, 6) & rect(0, top + 4, 40, top + 12))
        shade(im, body, '#a8916a', '#c8b48a', '#6e5a3c')
        for x, y in body:                                                           # the weave
            if (x + y) % 3 == 0 and (x - 1, y - 1) in body and (x + 1, y + 1) in body:
                im.put(x, y, '#968058')
        if open_:
            paint(im, ell(cx, top + 4, 5, 2), '#6e5a3c')
            paint(im, ell(cx, top + 4, 4, 1.4), '#24222a')
            paint(im, {(cx - 2, top + 3), (cx + 1, top + 4), (cx + 2, top + 3)}, '#4a4856')
        else:
            paint(im, rect(cx - 2, top + 5, cx + 2, top + 6), '#5a4428')          # the twine
            paint(im, {(cx - 1, top + 2), (cx, top + 1), (cx + 1, top + 2), (cx - 2, top + 3), (cx + 2, top + 3), (cx, top + 3),
                       (cx - 1, top + 4), (cx + 1, top + 4)}, '#b8a27a')            # the tuft above the tie
    sack(9, 4, False)
    sack(19, 6, True)
    return outline(im)


def firewood():
    """Split logs stacked for the forge between two stakes, their cut ends to us."""
    im = Img(36, 24)
    for x in (1, 33):
        shade(im, rect(x, 0, x + 1, 23), WOOD, WOOD_L, WOOD_D)
    rows = ((19, (6, 14, 22, 30)), (12, (10, 18, 26)), (5, (14, 22)))
    for cy, xs in rows:
        for k, cx in enumerate(xs):
            r = 4 if (k + cy) % 3 else 3.5
            paint(im, ell(cx, cy, r, r - .5), '#4a2e1c')                            # bark
            shade(im, ell(cx, cy - .5, r - 1, r - 1.5), '#d8b07a', '#ecca94', '#a8804e')
            paint(im, ell(cx, cy - .5, r - 2.4, r - 2.9) - ell(cx, cy - .5, r - 3.2, r - 3.6), '#a8804e')   # a ring
            paint(im, {(cx, round(cy - .5))}, '#8a6038')
    return outline(im)


def smith_frame(pose):
    """The smith at the anvil, seen from the side (the anvil on the right). `pose`: 'rest' / 'breathe' (the hammer down by the
    side), 'up' (raised over the head), 'hit' (on the hot iron, sparks flying), 'after'."""
    out = Img(64, 46)
    body = herodata.figure(**SMITH, view='side')
    by = 16 if pose != 'breathe' else 17
    who = Img(20, 30)
    who.paste(body, 0, 1 if pose != 'breathe' else 2)
    out.paste(outline(who), 2, 14)
    hx, hy = 13, 36                                                               # the hand
    ham = Img(64, 46)                                                             # the hammer, outlined on its own so it reads
    if pose == 'up':
        paint(ham, {(hx + k // 4, hy - k) for k in range(0, 13)} | {(hx + 1 + k // 4, hy - k) for k in range(0, 13)}, WOOD)
        paint(ham, rect(hx + 1, hy - 19, hx + 9, hy - 13), IRON_L)
        paint(ham, rect(hx + 1, hy - 13, hx + 9, hy - 13), IRON_D)
    elif pose in ('hit', 'after'):
        paint(ham, {(hx + k, hy - k // 3) for k in range(0, 11)} | {(hx + k, hy + 1 - k // 3) for k in range(0, 11)}, WOOD)
        paint(ham, rect(hx + 10, hy - 10, hx + 16, hy - 3), IRON_L)
        paint(ham, rect(hx + 10, hy - 3, hx + 16, hy - 3), IRON_D)
    else:
        paint(ham, rect(hx, hy, hx + 1, hy + 4), WOOD)
        paint(ham, rect(hx - 3, hy + 5, hx + 4, hy + 8), IRON_L)
    # the anvil: dark iron, its horn towards the smith, on a squat foot; a bar on it, glowing while it is worked
    anvil = Img(64, 46)
    paint(anvil, rect(24, 34, 50, 37) | rect(18, 35, 24, 36) | {(17, 35)}, IRON)
    paint(anvil, rect(24, 34, 50, 34) | rect(18, 35, 24, 35), IRON_L)
    paint(anvil, rect(30, 38, 44, 40), IRON_D)
    paint(anvil, rect(26, 41, 48, 44), IRON)
    paint(anvil, rect(26, 41, 48, 41), IRON_L)
    hot = pose in ('up', 'hit', 'after')
    paint(anvil, rect(23, 32, 34, 33), '#ffb43a' if hot else '#8a8f9e')
    paint(anvil, rect(24, 32, 33, 32), '#ffe48a' if hot else IRON_L)
    out.paste(outline(anvil), 0, 0)
    out.paste(outline(ham), 0, 0)
    if pose == 'hit':                                                              # sparks off the strike
        for sx, sy in ((20, 27), (34, 24), (38, 28), (18, 31), (40, 31), (22, 22), (36, 20), (43, 26)):
            paint(out, {(sx, sy)}, '#ffe48a')
        paint(out, {(35, 26), (21, 25), (39, 23)}, '#fff6d0')
    elif pose == 'after':
        for sx, sy in ((19, 24), (41, 22), (37, 17)):
            paint(out, {(sx, sy)}, '#ffb43a')
    return out


def grind_frame(i):
    """The grindstone: a round stone wheel on a wooden frame, a treadle; the wheel turns (`i` of 4)."""
    im = Img(36, 46)
    shade(im, rect(4, 26, 31, 30), WOOD, WOOD_L, WOOD_D)                          # the frame
    for x in (6, 27):
        shade(im, rect(x, 30, x + 2, 44), WOOD, WOOD_L, WOOD_D)
    paint(im, rect(6, 40, 29, 41), WOOD_D)                                         # the treadle bar
    wheel = ell(17.5, 16, 12.5, 12.5)
    shade(im, wheel, '#b9b4a8', '#dcd8cc', '#86827a')
    paint(im, ell(17.5, 16, 12.5, 12.5) - ell(17.5, 16, 11, 11), '#6e6a62')
    for k in range(4):                                                             # marks on its face, where the turn puts them
        import math
        a = (k / 4 + i / 16) * 2 * math.pi
        px_, py_ = round(17.5 + 7 * math.cos(a)), round(16 + 7 * math.sin(a))
        paint(im, {(px_, py_), (px_ + 1, py_)}, '#86827a')
    paint(im, ell(17.5, 16, 2, 2), IRON_D)
    paint(im, rect(2, 22, 33, 24), '#4a86a8')                                     # a trough of water under it
    paint(im, rect(3, 22, 32, 22), '#8fd0ea')
    if i % 2 == 0:
        paint(im, {(30, 6), (32, 4)}, '#ffe48a')                                    # a spark off the edge
    return outline(im)


def trough():
    """The quenching trough: water in a long wooden box, steam off it."""
    im = Img(36, 22)
    shade(im, rect(1, 8, 34, 20), WOOD, WOOD_L, WOOD_D)
    paint(im, rect(1, 12, 34, 12) | rect(1, 18, 34, 18), IRON_D)
    paint(im, rect(3, 8, 32, 10), '#3a6e8a')
    paint(im, rect(5, 8, 20, 8), '#8fd0ea')
    paint(im, {(9, 5), (10, 4), (10, 2), (18, 6), (19, 4), (26, 5), (25, 3)}, '#dfe6ee')
    paint(im, rect(28, 4, 29, 9), IRON_L)                                           # tongs left in it
    paint(im, rect(31, 3, 32, 9), IRON_L)
    return outline(im)


def ores():
    """Bins of the ores the smith is paid in: copper, iron, tin, gold; a scoop in one."""
    im = Img(80, 30)
    for k, (ore, hi) in enumerate((('#c8783a', '#e8a060'), ('#7a8090', '#b4bac8'), ('#b8c0cc', '#eef2f8'), (GOLD, GOLD_L))):
        x = 1 + k * 20
        shade(im, rect(x, 12, x + 17, 28), WOOD, WOOD_L, WOOD_D)
        paint(im, rect(x + 2, 14, x + 15, 26), WOOD_D)
        heap = ell(x + 8.5, 13, 7.5, 4) & rect(x + 1, 8, x + 16, 14)
        rnd = lcg(5 + k)
        for px_, py_ in sorted(heap):
            im.put(px_, py_, hi if next(rnd) < .35 else ore if next(rnd) < .8 else blend(ore, '#000000', .35))
        paint(im, rect(x + 2, 20, x + 15, 21), IRON_D)
    paint(im, {(50 + k, 9 - k // 2) for k in range(8)}, WOOD_L)                     # a scoop
    paint(im, rect(46, 9, 50, 11), IRON_L)
    return outline(im)


def barrel():
    """A barrel of old swords, hilts up, to be mended or melted down."""
    im = Img(26, 36)
    paint(im, ell(12.5, 15, 9.5, 2), '#24181a')                                      # its mouth, dark inside
    for k, (x, top, guard) in enumerate(((8, 3, GOLD), (13, 1, IRON_L), (18, 4, GOLD_D))):
        paint(im, rect(x, top + 5, x + 1, 15), '#c8ccd8')                            # the blade
        paint(im, rect(x, top + 5, x, 15), '#eef0f6')
        paint(im, rect(x - 2, top + 4, x + 3, top + 4), guard)                       # the guard, the grip, the pommel
        paint(im, rect(x, top + 1, x + 1, top + 3), '#6a4228')
        paint(im, rect(x, top, x + 1, top), guard)
    body = {(x, y) for y in range(15, 35) for x in range(2, 24) if abs(x - 12.5) <= 9.5 + 1.2 * math.sin((y - 15) / 19 * math.pi)}
    for x, y in body:                                                                 # the staves
        c = WOOD_L if x < 7 else WOOD_D if x > 19 else WOOD
        im.put(x, y, c if (x - 1) % 5 else '#5a3a22')
    paint(im, {(x, 15) for x in range(3, 23)} - rect(7, 15, 20, 15), WOOD_L)          # the rim
    for y in (19, 30):                                                                # iron hoops
        row = {(x, yy) for x, yy in body if yy in (y, y + 1)}
        paint(im, row, IRON)
        paint(im, {(x, yy) for x, yy in row if yy == y}, IRON_L)
    return outline(im)


def workbench():
    """A workbench seen a little from above: a thick plank top with a vice at its right end, a hammer, tongs, a file, a
    half-made blade on it; a shelf under it with a bucket and scrap."""
    im = Img(64, 40)
    top = rect(0, 10, 63, 17)
    for x, y in top:                                                                  # the top, its planks
        im.put(x, y, WOOD_L if y == 10 else '#a8784a' if (y - 10) % 4 == 3 else '#c08a58')
    shade(im, rect(0, 18, 63, 21), WOOD, WOOD, WOOD_D)                               # its front edge
    paint(im, rect(0, 18, 63, 18), '#5e3c22')
    for x in (2, 57):                                                                 # legs
        shade(im, rect(x, 22, x + 4, 39), WOOD, WOOD_L, WOOD_D)
    shade(im, rect(4, 31, 59, 33), WOOD, WOOD_L, WOOD_D)                             # the shelf
    shade(im, rect(10, 24, 19, 31), IRON, IRON_L, IRON_D)                            # a bucket on it
    paint(im, rect(10, 26, 19, 26) | rect(10, 29, 19, 29), IRON_D)
    paint(im, ell(14.5, 24, 4.5, 1), '#2a2830')
    paint(im, {(26, 30), (27, 29), (28, 30), (33, 30), (34, 30), (40, 29), (41, 30)}, '#8a8f9e')   # scrap
    # the vice: a block clamped at the end, its jaws, its screw and bar
    shade(im, rect(50, 4, 59, 13), IRON, IRON_L, IRON_D)
    paint(im, rect(50, 2, 53, 4), IRON_L)
    paint(im, rect(56, 2, 59, 4), IRON_L)
    paint(im, rect(54, 2, 55, 4), '#2a2830')
    paint(im, rect(60, 7, 62, 8), IRON_D)
    paint(im, rect(62, 3, 63, 12), IRON_L)
    paint(im, rect(48, 14, 61, 15), IRON_D)
    # on the top: a blade being made (no hilt yet), a hammer, tongs, a file
    paint(im, {(6 + k, 13 - k // 6) for k in range(26)}, '#e8ecf4')
    paint(im, {(6 + k, 14 - k // 6) for k in range(26)}, '#8a90a4')
    paint(im, {(32, 9), (33, 9)}, '#e8ecf4')
    paint(im, rect(2, 14, 5, 14), '#6a5a4a')
    paint(im, {(36 + k, 15 - k // 4) for k in range(9)} | {(36 + k, 16 - k // 4) for k in range(9)}, '#e0c08a')   # the hammer
    shade(im, rect(43, 9, 47, 14), IRON, IRON_L, IRON_D)
    paint(im, {(20 + k, 16) for k in range(12)} | {(20 + k, 17 - (k > 8)) for k in range(12)}, IRON_D)   # tongs
    paint(im, rect(2, 11, 10, 11), '#7a7a88')                                         # a file
    return outline(im)


WAL, WAL_L, WAL_D, WAL_DD = '#6a3a22', '#94583a', '#46240f', '#2c160a'       # walnut, polished
FELT, FELT_L, FELT_D = '#2e5e44', '#3f7a58', '#1d3e2c'                          # the green leather of the tops


def _fine_table(w=74, h=46):
    """A fine crafting table seen a little from above (the crafting to come is done at them): a walnut top framed in
    brass with a green leather inlay, a carved apron with a brass medallion, turned legs on brass feet.
    Returns (picture, the inlay's box x0, y0, x1, y1) for what lies on it."""
    im = Img(w, h)
    t0, t1 = 8, 22                                                                    # the top, as seen from above
    shade(im, rect(1, t0, w - 2, t1), WAL, WAL_L, WAL_D)
    paint(im, rect(2, t0, w - 3, t0), WAL_L)                                         # a lit back edge
    for x in range(3, w - 3, 9):                                                     # a faint grain
        paint(im, {(x + (y * 3) % 5, y) for y in range(t0 + 1, t1) if (x + y) % 4 == 0}, '#5e321c')
    paint(im, rect(4, t0 + 2, w - 5, t0 + 2) | rect(4, t1 - 2, w - 5, t1 - 2) |      # the brass frame round the inlay
          rect(4, t0 + 2, 4, t1 - 2) | rect(w - 5, t0 + 2, w - 5, t1 - 2), GOLD)
    paint(im, rect(5, t0 + 2, w - 6, t0 + 2), GOLD_L)
    for x, y in ((4, t0 + 2), (w - 5, t0 + 2), (4, t1 - 2), (w - 5, t1 - 2)):       # its corners, a stud each
        paint(im, {(x, y)}, GOLD_L)
    box = (5, t0 + 3, w - 6, t1 - 3)
    shade(im, rect(*box), FELT, FELT_L, FELT_D)
    for x in range(box[0] + 1, box[2], 2):                                           # the leather's tooled edge
        im.put(x, box[1] + 1, FELT_D if x % 4 else FELT)
        im.put(x, box[3] - 1, FELT_D if x % 4 else FELT)
    # the front: a thick lip, then an apron with a brass line inlaid along it and a medallion in the middle
    shade(im, rect(0, t1 + 1, w - 1, t1 + 3), WAL, WAL_L, WAL_D)
    paint(im, rect(0, t1 + 1, w - 1, t1 + 1), WAL_L)
    paint(im, rect(0, t1 + 3, w - 1, t1 + 3), WAL_DD)
    a0, a1 = t1 + 4, t1 + 9
    shade(im, rect(2, a0, w - 3, a1), WAL_D, WAL, WAL_DD)
    paint(im, rect(6, a0 + 2, w - 7, a0 + 2), GOLD_D)
    paint(im, rect(6, a0 + 2, w - 7, a0 + 2) - rect(w // 2 - 6, a0, w // 2 + 5, a1), GOLD)
    for x in (5, w - 6):                                                             # a rosette at each end of the line
        paint(im, {(x, a0 + 1), (x - 1, a0 + 2), (x + 1, a0 + 2), (x, a0 + 3)}, GOLD)
        paint(im, {(x, a0 + 2)}, GOLD_L)
    mid = (w - 1) / 2
    shade(im, ell(mid, a0 + 2.5, 4.6, 3.4), GOLD, GOLD_L, GOLD_D)                     # the medallion: a dark gem set in it
    paint(im, ell(mid, a0 + 2.5, 2, 1.4), '#7a1a2a')
    paint(im, {(round(mid) - 1, a0 + 2)}, '#e8607a')
    # tall turned legs: a block under the apron, a bead, a long waist, a bead, a brass foot
    for lx in (3, w - 8):
        shade(im, rect(lx, a1 + 1, lx + 4, h - 4), WAL, WAL_L, WAL_D)
        for y in (a1 + 4, h - 8):
            shade(im, rect(lx - 1, y, lx + 5, y + 1), WAL, WAL_L, WAL_D)
        paint(im, rect(lx + 1, a1 + 6, lx + 3, h - 10), WAL_D)
        paint(im, rect(lx + 1, a1 + 6, lx + 1, h - 10), WAL)
        shade(im, rect(lx - 1, h - 3, lx + 5, h - 1), GOLD, GOLD_L, GOLD_D)
    shade(im, rect(8, h - 7, w - 9, h - 6), WAL_D, WAL, WAL_DD)                      # a stretcher between the legs
    return im, box


def _book(im, x, y):
    """An open pattern book, a sword drawn on its pages, a red ribbon out of it."""
    paint(im, rect(x, y, x + 17, y + 9), '#5a2a1e')                                    # the cover, open under the pages
    paint(im, rect(x + 1, y, x + 8, y + 8), '#f2e6c8')
    paint(im, rect(x + 9, y, x + 16, y + 8), '#e8d8b4')
    paint(im, rect(x + 8, y, x + 9, y + 8), '#c4ae86')                                 # the gutter
    paint(im, rect(x + 1, y + 8, x + 16, y + 8), '#d4c098')
    paint(im, {(x + 2 + k, y + 6 - k // 2) for k in range(6)}, '#4a5a7a')             # the drawing: a blade, its guard
    paint(im, {(x + 3, y + 4), (x + 4, y + 7), (x + 2, y + 7)}, '#4a5a7a')
    for k in range(4):                                                                  # lines of writing on the right page
        paint(im, rect(x + 11, y + 2 + k * 2, x + 14 - (k % 2), y + 2 + k * 2), '#9a8a6e')
    paint(im, {(x + 9, y + 9), (x + 9, y + 10), (x + 10, y + 11)}, '#c8302a')


def _compass(im, x, y):
    """A pair of brass dividers, open."""
    paint(im, {(x + 3, y), (x + 3, y + 1)}, GOLD_L)
    paint(im, {(x + 3 - k // 2, y + 2 + k) for k in range(6)} | {(x + 3 + k // 2, y + 2 + k) for k in range(6)}, GOLD)
    paint(im, {(x, y + 7), (x + 6, y + 7)}, '#d8dce8')


def _inkwell(im, x, y):
    """A glass inkwell with a quill in it."""
    shade(im, rect(x, y + 3, x + 4, y + 6), '#2a2a3a', '#5a6a8a', '#14141e')
    paint(im, rect(x + 1, y + 2, x + 3, y + 2), GOLD)
    paint(im, {(x + 3 + k // 2, y + 2 - k) for k in range(7)}, '#f4f0e8')               # the quill, its feather
    paint(im, {(x + 5 + k // 2, y + 1 - k) for k in range(5)}, '#d8d2c8')


def _candle(im, x, y):
    """A candle in a brass holder, lit."""
    shade(im, ell(x + 2, y + 9, 3, 1.2), GOLD, GOLD_L, GOLD_D)
    paint(im, rect(x + 1, y + 3, x + 3, y + 8), '#f2ead6')
    paint(im, rect(x + 3, y + 3, x + 3, y + 8), '#d0c4a4')
    paint(im, {(x + 2, y + 2)}, '#3a2a20')
    paint(im, {(x + 2, y), (x + 2, y + 1), (x + 1, y + 1)}, '#ffd76b')
    paint(im, {(x + 2, y - 1)}, '#fff6c8')


def _plan(im, x, y):
    """A plan of a sword on blue paper, drawn in white lines, its corners pinned down."""
    paint(im, rect(x, y, x + 15, y + 8), '#3e6aa8')
    paint(im, rect(x, y, x + 15, y), '#6a94cc')
    paint(im, rect(x + 15, y + 1, x + 15, y + 8), '#2c4c7c')
    blade = {(x + 5 + k, y + 5 - k // 2) for k in range(9)}                          # a sword, in white lines: the blade
    paint(im, blade, '#d8e8ff')
    paint(im, {(x + 4, y + 3), (x + 4, y + 4), (x + 5, y + 6), (x + 5, y + 7)}, '#d8e8ff')   # the guard across it
    paint(im, {(x + 3, y + 6), (x + 2, y + 6), (x + 1, y + 7)}, '#b8d0f8')            # the grip and pommel
    paint(im, rect(x + 9, y + 6, x + 13, y + 6) | rect(x + 10, y + 7, x + 13, y + 7), '#9ab8e8')  # notes under it
    paint(im, {(x + 1, y + 1), (x + 14, y + 1)}, GOLD_L)                               # pins


def _gems(im, x, y):
    """A little brass dish of cut gems."""
    shade(im, ell(x + 4, y + 3, 4.5, 2), GOLD, GOLD_L, GOLD_D)
    paint(im, ell(x + 4, y + 2.6, 3, 1.1), GOLD_D)
    for (dx, dy), c, l in (((2, 2), '#c8283a', '#ff8a96'), ((4, 1), '#2a68d8', '#9ac4ff'), ((6, 2), '#22a05a', '#8af0b0')):
        paint(im, {(x + dx, y + dy), (x + dx + 1, y + dy)}, c)
        paint(im, {(x + dx, y + dy)}, l)


def _loupe(im, x, y):
    """A jeweller's loupe on its stand."""
    paint(im, rect(x + 2, y + 4, x + 2, y + 7), GOLD_D)
    paint(im, rect(x, y + 7, x + 4, y + 7), GOLD)
    paint(im, ell(x + 2, y + 2, 2.2, 2.2) - ell(x + 2, y + 2, 1.1, 1.1), GOLD)
    paint(im, {(x + 2, y + 2), (x + 1, y + 2)}, '#cfeaff')


def table_plans():
    """The left fine table: an open pattern book, brass dividers, an inkwell and quill, a candle."""
    im, (x0, y0, x1, y1) = _fine_table()
    _book(im, x0 + 9, y0 - 1)
    _compass(im, x0 + 31, y0)
    _inkwell(im, x0 + 44, y0 + 1)
    _candle(im, x1 - 8, y0 - 3)
    return outline(im)


def table_gems():
    """The right fine table: a blue plan of a sword, a dish of cut gems, a loupe, a candle."""
    im, (x0, y0, x1, y1) = _fine_table()
    _candle(im, x0 + 2, y0 - 3)
    _plan(im, x0 + 12, y0)
    _gems(im, x0 + 33, y0 + 2)
    _loupe(im, x0 + 46, y0)
    return outline(im)


def ingots():
    """Bars of iron and copper stacked crosswise on a little pallet, ready to be worked."""
    im = Img(34, 26)
    shade(im, rect(1, 20, 32, 22), WOOD, WOOD_L, WOOD_D)                             # the pallet
    for x in (2, 15, 28):
        paint(im, rect(x, 23, x + 3, 25), WOOD_D)
    def bar(x, y, colour, hi, w=10):
        """A bar seen from above and the front: a lit top, a slanted front, a dark foot."""
        paint(im, rect(x + 1, y, x + w - 2, y + 1), hi)
        paint(im, rect(x, y + 2, x + w - 1, y + 3), colour)
        paint(im, rect(x, y + 4, x + w - 1, y + 4), blend(colour, '#000000', .45))
        paint(im, {(x + 2, y)}, '#ffffff')
    IRONS, COPPER = ('#7a8090', '#c4cad8'), ('#c06a32', '#f0a868')
    for k in range(3):
        bar(2 + k * 10, 15, *(COPPER if k == 1 else IRONS))
    for k in range(2):
        bar(7 + k * 10, 10, *IRONS)
    bar(12, 5, *COPPER)
    return outline(im)


def coal():
    """A low bin of coal, heaped over its rim, a shovel stuck in it."""
    im = Img(36, 26)
    shade(im, rect(1, 12, 34, 25), WOOD, WOOD_L, WOOD_D)
    paint(im, rect(3, 14, 32, 23), WOOD_D)
    paint(im, rect(1, 18, 34, 19), IRON_D)
    heap = ell(17.5, 13, 16, 6) & rect(1, 5, 34, 14)
    rnd = lcg(4)
    for x, y in sorted(heap):                                                       # lumps, lit on top
        v = next(rnd)
        im.put(x, y, '#5a5866' if v < .2 and (x, y - 1) not in heap or v < .08 else '#3a3844' if v < .55 else '#24222c')
    paint(im, {(24 + k // 2, 9 - k) for k in range(9)} | {(25 + k // 2, 9 - k) for k in range(9)}, WOOD_L)   # the shovel
    shade(im, rect(20, 9, 26, 13), IRON, IRON_L, IRON_D)
    paint(im, rect(27, 0, 31, 1), WOOD_D)
    return outline(im)


def scene():
    """Everything that stands in the room. Returns (places, props): each entry has its picture."""
    places = {}

    def place(pid, name, sprite, img, at, spot, face='up', whole=False, base=None):
        frames, ms = STRIPS.get(sprite, (1, 0))
        if frames == 1 and not whole:
            img, at = fit(img, at)
        wide = img.w // frames
        top = next(y for y, r in enumerate(img.p) if any(c[3] for c in r))
        p = {'name': name, 'sprite': sprite, 'img': img, 'at': at, 'size': (wide, img.h),
             'base': base if base is not None else at[1] if pid in UNDER else at[1] + img.h - 1,
             'spot': spot, 'face': face, 'label': (at[0] + wide // 2, at[1] + top - 1)}
        if frames > 1:
            p.update(frames=frames, ms=ms)
        if pid in TO:
            p['to'] = TO[pid]
        places[pid] = p

    props = []

    def prop(sprite, img, at, frames=1, ms=0):
        p = {'sprite': sprite, 'img': img, 'at': at, 'size': (img.w // frames, img.h), 'base': at[1] + img.h - 1, 'foot': R.PROP_FOOT}
        if frames > 1:
            p.update(frames=frames, ms=ms)
        props.append(p)

    place('anvil', 'Smith', 'anvil', strip([smith_frame(p) for p in ('rest', 'rest', 'breathe', 'breathe')]), ANVIL_AT, ANVIL_SPOT)
    places['anvil']['label'] = (ANVIL_AT[0] + 32, ANVIL_AT[1] + 12)
    place('grind', 'Grindstone', 'grind', strip([grind_frame(i) for i in range(4)]), GRIND_AT, GRIND_SPOT)
    place('door', 'Door', 'door', door(), (MID - 12, ROOM[3] - 18), (MID, ROOM[3] - 11), 'down')
    place('furnace', 'Furnace', 'furnace', strip([furnace_frame(i) for i in range(4)]), FURNACE_AT, FURNACE_SPOT)
    places['furnace']['label'] = (FURNACE_AT[0] + 32, FURNACE_AT[1] + 20)
    drawn = {'trough': trough(), 'ores': ores(), 'coal': coal(), 'workbench': workbench(),
             'firewood': firewood(), 'sacks': sacks(), 'ingots': ingots(), 'barrel': barrel()}
    for sprite, at in DECOR:
        img, at = fit(drawn[sprite], at)
        prop(sprite, img, at)
    for sprite, x in TABLES:                                                         # the fine tables, a side of the runner each
        img = globals()[sprite]()
        prop(sprite, img, (x - img.w // 2, TABLE_FOOT - img.h + 1))
    return places, props


def feet(places):
    """What may not be stepped on, as boxes (x0, y0, x1, y1) on the floor: the foot of each case, the anvil, the grindstone."""
    out = {'anvil': (ANVIL_AT[0] + 2, ANVIL_AT[1] + 36, ANVIL_AT[0] + 58, ANVIL_AT[1] + 45),
           'grind': (GRIND_AT[0] + 2, GRIND_AT[1] + 36, GRIND_AT[0] + 33, GRIND_AT[1] + 45),
           'furnace': (FURNACE_AT[0] + 2, BACK_FOOT, FURNACE_AT[0] + FURNACE[0] - 3, FURNACE_AT[1] + FURNACE[1] - 1)}
    return out


HEADER = """\
// The inside of the blacksmith: a room of the Plaza the player walks around in. It is read like the Library
// (js/data/library.js). "anvil" the smith at the anvil (upgrades), "grind" the grindstone, "furnace" the furnace (smelts).
//
// Written by tools/art/build.py (tools/art/smithy.py), which also draws the pictures: change it there.
"""


def build(root, sheets):
    """Draws everything, writes js/data/smithy.js, and returns one line saying what was made."""
    out_dir = os.path.join(root, 'assets', 'smithy')
    os.makedirs(out_dir, exist_ok=True)
    places, props = scene()
    rows = R.walk_rows(props, feet(places), FLOOR, (W, H))
    ground, front = land()
    for p in list(places.values()) + props:
        if p['sprite'] in ('door', 'furnace'):
            continue
        cast(ground, p['at'][0] + p['size'][0] / 2, p['base'] + .5, p['size'][0] / 2 + 1, 2.4, .3)
    if not ground.opaque() or (ground.w, ground.h) != (W, H):
        sys.exit('smithy: the floor must be a full picture with no holes')
    reached = R.check_layout(rows, places, SPAWN, CORE, UNDER, 'smithy')
    wanted = {'ground.png': ground, 'front.png': front, 'tile.png': Img(32, 32, DARK),
              'anvil-hit.png': strip([smith_frame(p) for p in ('up', 'hit', 'after', 'rest')]),
              'furnace-blow.png': strip([furnace_frame(i, True) for i in range(4)])}
    for p in list(places.values()) + props:
        wanted[f'{p["sprite"]}.png'] = p['img']
    for name, img in wanted.items():
        img.save(os.path.join(out_dir, name))
    for name in os.listdir(out_dir):
        if name.endswith('.png') and name not in wanted:
            os.remove(os.path.join(out_dir, name))

    out = ground.copy()
    who = outline(herodata.figure(hair='pony', hairc='ginger', top='cream'))
    todo = [(p['base'], i, crop(p['img'], 0, 0, p['size'][0] - 1, p['size'][1] - 1), p['at']) for i, p in enumerate(list(places.values()) + props)
            ]
    todo.append((SPAWN[1], 99, who, (SPAWN[0] - 10, SPAWN[1] - 27)))
    for _, _, img, at in sorted(todo, key=lambda t: t[:2]):
        out.paste(img, *at)
    out.save(os.path.join(sheets, 'smithy.png'), 3)

    flat = R._flat
    lines = ['    "dir": "smithy"', f'    "size": {flat([W, H])}', f'    "core": {flat(list(CORE))}', f'    "spawn": {flat(list(SPAWN))}',
             f'    "cell": {CELL}', '    "ground": "ground"', '    "front": "front"', '    "tile": "tile"',
             '    "walk": [\n' + ',\n'.join(f'        {flat(v)}' for v in rows) + '\n    ]',
             '    "places": {\n' + ',\n'.join(f'        {json.dumps(k)}: {flat(R._place(v))}' for k, v in places.items()) + '\n    }',
             '    "props": [\n' + ',\n'.join(f'        {flat(R._prop(v))}' for v in props) + '\n    ]']
    with open(os.path.join(root, 'js', 'data', 'smithy.js'), 'w', encoding='utf-8', newline='\n') as f:
        f.write(HEADER + 'export const SMITHY = {\n' + ',\n'.join(lines) + '\n};\n')
    return f'blacksmith {W}x{H}: {len(places)} places, {len(props)} props, {reached} squares to walk on'


if __name__ == '__main__':
    root = os.path.dirname(os.path.dirname(HERE))
    sheets = os.path.join(root, 'build', 'sheets')
    os.makedirs(sheets, exist_ok=True)
    print(build(root, sheets))
