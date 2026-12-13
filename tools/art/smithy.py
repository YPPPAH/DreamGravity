"""The inside of the Plaza's blacksmith: a room the player walks around in, read like the pet shop.

One room seen from above and a little from the front: a back wall of soot-dark brick with tools hung on it, a floor of
grey flagstones and the door in the wall nearest to us. At the back the furnace, its fire alive, and the smith at the
anvil (who swings the hammer when something is made or upgraded: js/ui/smithy.js puts the anvil-hit picture up); on the
right the grindstone, its wheel turning. On the floor two rows of display cases, four a side of the runner: each holds
one of the day's pieces of equipment (js/game/smithy.js stockOf), its card's own picture put in it by js/ui/smithy.js.
By the door a quenching barrel, coal, crates of ore. No menu: one walks up to a thing.

build() draws the pictures into assets/smithy/, writes js/data/smithy.js and a picture of the whole room into build/sheets/.
"""
import json
import os
import sys

from px import Img, blend, lcg, text
from world import CELL, GOLD, GOLD_D, GOLD_L, WOOD, WOOD_D, WOOD_L, cast, crop, ell, fit, outline, paint, rect, shade, strip
from library import door
import casinoroom as R
import herodata

HERE = os.path.dirname(os.path.abspath(__file__))

W, H = 352, 400
MID = W // 2
ROOM = (24, 24, 327, 383)
WALL = 6
BACK_TOP, BACK_FOOT = 28, 72
CORE = (ROOM[0], ROOM[1], ROOM[2] + 1, ROOM[3] + 1)
FLOOR = (36, 78, 316, 375)
DOOR = (MID - 11, MID + 10)
SPAWN = (MID, ROOM[3] - 23)
DARK = '#121016'

ART = (48, 36)                          # an equipment card's picture (assets/art/<id>.png): what a case holds
CASE = (56, 54)                         # a display case on its legs
CASE_ROWS = (178, 262)                  # where the feet of each row of cases are
CASE_COLS = (72, 132, 220, 280)         # the middle of each case
SMITH = dict(hair='buzz', hairc='black', skin='brown', top='apron', pants='black', boots='leather')
ANVIL_AT, ANVIL_SPOT = (146, 40), (178, 112)
GRIND_AT, GRIND_SPOT = (258, 60), (276, 118)
FURNACE_AT = (40, 22)
STRIPS = {'anvil': (4, 650), 'anvil-hit': (4, 650), 'grind': (4, 160), 'furnace': (4, 180)}
TO = {'door': 'plaza'}
UNDER = {'door'}
# what stands about for the look of it, (sprite, at)
DECOR = (('barrel', (44, 330)), ('coal', (82, 344)), ('crates', (262, 326)), ('weapons', (300, 300)))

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
    paint(g, rect(304, 34, 310, 54), WOOD_D)                                       # a saw
    paint(g, rect(298, 54, 312, 56), IRON_L)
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


# ------------------------------------------------------------- what stands in it
def furnace_frame(i):
    """The furnace: a brick hood up to the ceiling, a mouth of fire (it moves: `i` of 4), coals glowing, bellows by it."""
    im = Img(64, 58)
    hood = {(x, y) for y in range(0, 26) for x in range(14 - y // 3, 50 + y // 3)}
    for x, y in hood:
        c = BRICK if (x // 6 + y // 4) % 3 else BRICK_B
        if y % 4 == 3 or (x + (y // 4) * 3) % 6 == 0:
            c = MORTAR
        im.put(x, y, c)
    shade(im, rect(4, 26, 59, 54), STONE, STONE_L, STONE_D)                     # the stone hearth
    paint(im, rect(4, 26, 59, 27), STONE_L)
    mouth = ell(31.5, 40, 17, 11) & rect(10, 30, 53, 50)
    paint(im, mouth, '#2a1014')
    rnd = lcg(31 + i * 17)
    for x, y in sorted(mouth):                                                     # the fire, from white-hot at its heart out
        d = ((x - 31.5) / 16) ** 2 + ((y - 46) / 12) ** 2
        flick = next(rnd) * .35
        k = 0 if d + flick < .35 else 1 if d + flick < .7 else 2 if d + flick < 1.05 else 3
        if y < 34 + (i + x) % 3 and k < 2:
            k += 1
        im.put(x, y, FIRE[k])
    for x in range(12, 52, 3):                                                     # coals along its foot
        paint(im, {(x, 50), (x + 1, 50)}, '#ffb43a' if (x + i) % 2 else '#b8321e')
    paint(im, rect(6, 54, 57, 57), STONE_D)
    for k, (sx, sy) in enumerate(((24, 20), (36, 14), (30, 8))):                   # sparks going up the flue
        if (k + i) % 2 == 0:
            paint(im, {(sx + (i % 2), sy - i)}, '#ffe48a')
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


def case():
    """A display case on four legs: a wooden frame, a dark velvet back, the glass catching the light (the piece is put in
    it by the game: its place stands over the case)."""
    w, h = CASE
    im = Img(w, h)
    shade(im, rect(0, 0, w - 1, ART[1] + 5), WOOD, WOOD_L, WOOD_D)                # the frame
    paint(im, rect(3, 3, w - 4, ART[1] + 2), '#2a1830')                           # velvet
    paint(im, {(x, y) for x in range(3, w - 3) for y in range(3, ART[1] + 3) if (x + y) % 9 == 0}, '#3a2440')
    for x in (3, w - 7):                                                          # legs
        shade(im, rect(x, ART[1] + 6, x + 3, h - 2), WOOD, WOOD_L, WOOD_D)
    paint(im, rect(2, ART[1] + 12, w - 3, ART[1] + 13), WOOD_D)                   # a shelf between the legs
    paint(im, rect(1, h - 2, 6, h - 1) | rect(w - 7, h - 2, w - 2, h - 1), WOOD_D)
    return outline(im)


def glass():
    """The glass of a case, over the piece in it: a few light streaks (the rest clear)."""
    im = Img(*ART)
    for k in range(6):
        paint(im, {(4 + k, 2 + k)}, '#ffffff')
        paint(im, {(30 + k, 4 + k), (31 + k, 4 + k)}, '#e8f4ff')
    return im


def barrel():
    """The quenching barrel: water in a hooped barrel, steam over it."""
    im = Img(28, 34)
    shade(im, rect(2, 8, 25, 32), WOOD, WOOD_L, WOOD_D)
    for y in (12, 22, 30):
        paint(im, rect(2, y, 25, y), IRON_D)
    paint(im, ell(13.5, 8, 11.5, 3), '#4a86a8')
    paint(im, ell(13.5, 7.5, 8, 1.5), '#8fd0ea')
    paint(im, {(9, 3), (10, 2), (16, 1), (17, 0), (20, 3)}, '#dfe6ee')
    return outline(im)


def coal():
    """A heap of coal with a shovel in it."""
    im = Img(36, 22)
    heap = ell(17.5, 16, 16, 7) & rect(0, 9, 35, 21)
    paint(im, heap, '#2a2830')
    rnd = lcg(4)
    for _ in range(40):
        im.put(3 + int(next(rnd) * 29), 11 + int(next(rnd) * 9), '#4a4856' if next(rnd) < .6 else '#1a1820')
    paint(im, {(25 + k, 13 - k) for k in range(8)}, WOOD)
    paint(im, rect(20, 13, 25, 16), IRON_L)
    return outline(im)


def crates():
    """Crates of ore: copper, iron, a gold nugget on top."""
    im = Img(44, 36)
    for cx, cy, ore in ((2, 12, '#c8783a'), (22, 14, '#9aa0b4')):
        shade(im, rect(cx, cy, cx + 19, cy + 19), WOOD, WOOD_L, WOOD_D)
        paint(im, rect(cx + 2, cy + 2, cx + 17, cy + 17), WOOD_D)
        paint(im, {(cx + 2 + k, cy + 2 + k) for k in range(16)}, WOOD)
        for k in range(7):
            paint(im, {(cx + 3 + k * 2, cy - 1 + (k % 2))}, ore)
            paint(im, {(cx + 4 + k * 2, cy - 1 + (k % 2))}, blend(ore, '#000000', .3))
    shade(im, ell(32, 9, 4, 3), GOLD, GOLD_L, GOLD_D)
    return outline(im)


def weapons():
    """A barrel of swords and spears, for the look of it."""
    im = Img(24, 46)
    for x, top in ((6, 2), (11, 8), (16, 0)):
        paint(im, rect(x, top, x + 1, 30), IRON_L)
        paint(im, {(x, top - 1)}, '#ffffff')
        paint(im, rect(x - 2, 24, x + 3, 24), GOLD_D)
    shade(im, rect(2, 28, 21, 44), WOOD, WOOD_L, WOOD_D)
    for y in (31, 40):
        paint(im, rect(2, y, 21, y), IRON_D)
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

    k = 0
    for row, base in enumerate(CASE_ROWS):
        for x in CASE_COLS:
            at = (x - CASE[0] // 2, base - CASE[1] + 1)
            prop('case', case(), at)
            # the piece in the case: its place over the case's velvet, the picture put up by the game (an empty glass till then)
            place(f'rack_{k}', 'Display case', 'glass', glass(), (at[0] + 4, at[1] + 3), (x, base + 10), whole=True, base=base + 1)
            places[f'rack_{k}']['label'] = (x, at[1] - 1)
            k += 1
    place('anvil', 'Smith', 'anvil', strip([smith_frame(p) for p in ('rest', 'rest', 'breathe', 'breathe')]), ANVIL_AT, ANVIL_SPOT)
    places['anvil']['label'] = (ANVIL_AT[0] + 32, ANVIL_AT[1] + 12)
    place('grind', 'Grindstone', 'grind', strip([grind_frame(i) for i in range(4)]), GRIND_AT, GRIND_SPOT)
    place('door', 'Door', 'door', door(), (MID - 12, ROOM[3] - 18), (MID, ROOM[3] - 11), 'down')
    prop('furnace', strip([furnace_frame(i) for i in range(4)]), FURNACE_AT, 4, 180)
    drawn = {'barrel': barrel(), 'coal': coal(), 'crates': crates(), 'weapons': weapons()}
    for sprite, at in DECOR:
        img, at = fit(drawn[sprite], at)
        prop(sprite, img, at)
    return places, props


def feet(places):
    """What may not be stepped on, as boxes (x0, y0, x1, y1) on the floor: the foot of each case, the anvil, the grindstone."""
    out = {'anvil': (ANVIL_AT[0] + 2, ANVIL_AT[1] + 36, ANVIL_AT[0] + 58, ANVIL_AT[1] + 45),
           'grind': (GRIND_AT[0] + 2, GRIND_AT[1] + 36, GRIND_AT[0] + 33, GRIND_AT[1] + 45),
           'furnace': (FURNACE_AT[0] + 2, BACK_FOOT, FURNACE_AT[0] + 61, FURNACE_AT[1] + 57)}
    for base in CASE_ROWS:
        for x in CASE_COLS:
            out[f'case_{x}_{base}'] = (x - CASE[0] // 2 + 1, base - 8, x + CASE[0] // 2 - 2, base)
    return out


HEADER = """\
// The inside of the blacksmith: a room of the Plaza the player walks around in. It is read like the Library
// (js/data/library.js). A place "rack_<n>" is a display case holding the day's n-th piece (js/game/smithy.js stockOf; its
// picture put up by js/ui/smithy.js); "anvil" the smith at the anvil (pays, makes, upgrades), "grind" the grindstone.
//
// Written by tools/art/build.py (tools/art/smithy.py), which also draws the pictures: change it there.
"""


def build(root, sheets):
    """Draws everything, writes js/data/smithy.js, and returns one line saying what was made."""
    out_dir = os.path.join(root, 'assets', 'smithy')
    os.makedirs(out_dir, exist_ok=True)
    places, props = scene()
    rows = R.walk_rows([p for p in props if p['sprite'] != 'case' and p['sprite'] != 'furnace'], feet(places), FLOOR, (W, H))
    ground, front = land()
    for p in list(places.values()) + props:
        if p['sprite'] in ('door', 'glass', 'furnace'):
            continue
        cast(ground, p['at'][0] + p['size'][0] / 2, p['base'] + .5, p['size'][0] / 2 + 1, 2.4, .3)
    if not ground.opaque() or (ground.w, ground.h) != (W, H):
        sys.exit('smithy: the floor must be a full picture with no holes')
    reached = R.check_layout(rows, places, SPAWN, CORE, UNDER, 'smithy')
    wanted = {'ground.png': ground, 'front.png': front, 'tile.png': Img(32, 32, DARK),
              'anvil-hit.png': strip([smith_frame(p) for p in ('up', 'hit', 'after', 'rest')])}
    for p in list(places.values()) + props:
        wanted[f'{p["sprite"]}.png'] = p['img']
    for name, img in wanted.items():
        img.save(os.path.join(out_dir, name))
    for name in os.listdir(out_dir):
        if name.endswith('.png') and name not in wanted:
            os.remove(os.path.join(out_dir, name))

    out = ground.copy()
    who = outline(herodata.figure(hair='pony', hairc='ginger', top='cream'))
    sample = sorted(f for f in os.listdir(os.path.join(root, 'assets', 'art')) if f in ('torch.png', 'coal_gauntlet.png', 'ash_cloak.png'))
    from px import load_png
    pics = [load_png(os.path.join(root, 'assets', 'art', f)) for f in sample] or [glass()]
    todo = [(p['base'], i, crop(p['img'], 0, 0, p['size'][0] - 1, p['size'][1] - 1), p['at']) for i, p in enumerate(list(places.values()) + props)]
    for k, (pid, p) in enumerate(sorted((i, q) for i, q in places.items() if i.startswith('rack_'))):
        todo.append((p['base'] - .5, 50 + k, pics[k % len(pics)], p['at']))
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
