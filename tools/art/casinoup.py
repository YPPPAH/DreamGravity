"""The casino's upper floor: a room the player walks around in, up the stairs from the ground floor
(tools/art/casinoroom.py, whose pieces it shares).

Darker and grander than downstairs: midnight-blue carpet with a gold lattice, green silk on the walls, a bar
along the back wall and a painting of the four elements over the middle. Five tables, each its dealer: the
element wheel, Twenty-One, high or low, the dice and the creature duel. The stairs back down open in the
floor at the front.

build() draws the pictures into assets/casinoup/ (the tables up close go with the ground floor's, in
assets/casino/), writes js/data/casinoup.js and a picture of the whole room into build/sheets/.
"""
import json
import math
import os
import sys

from px import Img, blend
from world import CELL, GOLD, GOLD_D, GOLD_L, WOOD, WOOD_D, WOOD_DD, WOOD_L, cast, ell, fit, hero_sheet, outline, paint, rect, shade, shadow
from library import plant
import casinoroom as R
import boardlights

W, H = R.W, R.H
ROOM, WALL, BACK_TOP, BACK_FOOT, CORE, DARK = R.ROOM, R.WALL, R.BACK_TOP, R.BACK_FOOT, R.CORE, R.DARK
FLOOR = (44, 80, 308, 222)             # (the stairs down open in the floor in front of it)
SPAWN = (176, 214)                     # at the top of the stairs

CARPET, CARPET_L, CARPET_D = '#1e2c5a', '#2a3c72', '#141e40'
SILK, SILK_L, SILK_D = '#1e4a3c', '#2a5e4c', '#143428'
FELT, FELT_L, FELT_D = R.FELT, R.FELT_L, R.FELT_D

#          id          name              sprite            canvas at   stands at   faces
PLACES = (
    ('roulette', 'Roulette', 'roulettetable', (62, 100), (94, 150), 'up'),
    ('twentyone', 'Twenty-One', 'cardtable', (154, 100), (176, 150), 'up'),
    ('hilo', 'High or low', 'hilotable', (236, 100), (258, 150), 'up'),
    ('dice', 'Dice', 'dicetable', (94, 156), (118, 206), 'up'),
    ('duel', 'Creature duel', 'dueltable', (212, 156), (234, 206), 'up'),
    ('downstairs', 'Ground floor', 'stairsdown', (156, 222), (176, 214), 'down'),
    ('bar', 'Bar', 'bar', (44, 42), (86, 98), 'up'),
    ('casinoboard', 'Leaderboard', 'leaders', (154, 34), (176, 92), 'up'),     # (on the back wall, over the middle)
)
TO = {'downstairs': 'casino'}
UNDER = {'downstairs'}
FEET = {'roulettetable': (64, 124, 124, 137), 'cardtable': (156, 124, 196, 137), 'hilotable': (238, 124, 278, 137),
        'dicetable': (96, 180, 140, 193), 'dueltable': (214, 180, 254, 193), 'bar': (44, 70, 128, 85), 'sofa': (236, 70, 298, 85)}
PLANTS = ((46, 196), (296, 196), (138, 62), (206, 62))     # (the two by the painting stand on the floor at the foot of the wall)
POSTS = ((152, 210), (196, 210))


# ------------------------------------------------------------------ the room
def land():
    """The floor and the walls: one full picture."""
    g = Img(W, H, DARK)
    x0, y0, x1, y1 = ROOM
    # the carpet: midnight blue, a lattice of thin gold lines with a dot where they cross
    for y in range(BACK_FOOT + 1, y1 + 1):
        for x in range(x0, x1 + 1):
            u, v = (x - 176) % 20, (y - 80) % 20
            c = CARPET
            if u == v or u == 20 - v or (u == 0 and v == 0):
                c = CARPET_L
            if (u, v) in ((10, 10),):
                c = GOLD_D
            if (u + v) % 2 and abs(u - 10) + abs(v - 10) > 8 and abs(u - 10) + abs(v - 10) < 11:
                c = CARPET_D
            g.put(x, y, c)
    for y in range(BACK_FOOT + 1, BACK_FOOT + 5):                                  # the back wall's shadow
        for x in range(x0 + WALL, x1 - WALL + 1):
            if y < BACK_FOOT + 3 or (x + y) % 2 == 0:
                g.p[y][x] = blend(g.p[y][x], '#05040c', .4)
    # the back wall: green silk in panels framed in gold, dark wood below a gold rail
    paint(g, rect(x0, BACK_TOP, x1, BACK_FOOT), SILK)
    for x in range(x0, x1 + 1):
        for y in range(BACK_TOP, BACK_FOOT - 11):
            if (x + 2 * y) % 9 == 0:
                g.put(x, y, SILK_D)
            elif (x - 2 * y) % 9 == 0 and (x + y) % 3 == 0:
                g.put(x, y, SILK_L)
    for px0 in range(x0 + 10, x1 - 20, 34):
        paint(g, rect(px0, BACK_TOP + 4, px0 + 26, BACK_TOP + 4) | rect(px0, BACK_FOOT - 15, px0 + 26, BACK_FOOT - 15) |
              rect(px0, BACK_TOP + 4, px0, BACK_FOOT - 15) | rect(px0 + 26, BACK_TOP + 4, px0 + 26, BACK_FOOT - 15), GOLD_D)
    paint(g, rect(x0, BACK_FOOT - 11, x1, BACK_FOOT - 11), GOLD)
    paint(g, rect(x0, BACK_FOOT - 10, x1, BACK_FOOT), WOOD_DD)
    for x in range(x0 + WALL + 2, x1 - WALL - 8, 12):
        paint(g, rect(x, BACK_FOOT - 8, x + 8, BACK_FOOT - 2), WOOD_D)
        paint(g, rect(x, BACK_FOOT - 8, x + 8, BACK_FOOT - 8), WOOD)
    for lx in (128, 222):                                                          # lamps either side of it
        paint(g, rect(lx, 44, lx + 2, 47), GOLD_D)
        paint(g, rect(lx - 1, 40, lx + 3, 43), '#ffe7a0')
        paint(g, rect(lx, 39, lx + 2, 39), '#fff6d0')
        for r in range(3, 7):
            for a in range(0, 360, 20):
                px, py = round(lx + 1 + r * math.cos(math.radians(a))), round(42 + r * .8 * math.sin(math.radians(a)))
                if BACK_TOP <= py < BACK_FOOT - 11 and (px + py) % 2 == 0:
                    g.p[py][px] = blend(g.p[py][px], '#ffd27a', .35 - r * .04)
    # the walls' tops: dark, edged with gold
    TOP, TOP_L, TOP_D = R.TOP, R.TOP_L, R.TOP_D
    for b in ((x0, y0, x1, BACK_TOP - 1), (x0, y0, x0 + WALL - 1, y1), (x1 - WALL + 1, y0, x1, y1), (x0, y1 - WALL + 1, x1, y1)):
        paint(g, rect(*b), TOP)
    paint(g, rect(x0, y0, x1, y0) | rect(x0, y0, x0, y1), TOP_L)
    paint(g, rect(x0 + WALL - 1, BACK_TOP, x0 + WALL - 1, y1 - WALL) | rect(x1 - WALL + 1, BACK_TOP, x1 - WALL + 1, y1 - WALL), GOLD_D)
    paint(g, rect(x1, y0, x1, y1) | rect(x0, y1, x1, y1), TOP_D)
    paint(g, rect(x0 + WALL, y1 - WALL + 1, x1 - WALL, y1 - WALL + 1), GOLD_D)
    paint(g, rect(x0, BACK_TOP - 1, x1, BACK_TOP - 1), GOLD)
    for x in range(x0 + 10, x1 - 10, 16):
        g.put(x, y0 + 2, GOLD_D)
        g.put(x + 8, y1 - 2, GOLD_D)
    return g, Img(W, H)


def painting(g, x, y):
    """Over the middle of the back wall: the four elements round a circle, each beating the next, in a gold frame (44 x 30)."""
    from casinotables import icon
    paint(g, rect(x, y, x + 43, y + 29), GOLD_D)
    paint(g, rect(x + 1, y + 1, x + 42, y + 28), GOLD)
    paint(g, rect(x + 1, y + 1, x + 42, y + 1) | rect(x + 1, y + 1, x + 1, y + 28), GOLD_L)
    paint(g, rect(x + 3, y + 3, x + 40, y + 26), '#1a1430')
    for yy in range(y + 3, y + 27):                                                # a night sky, a few stars
        for xx in range(x + 3, x + 41):
            if (xx * 7 + yy * 13) % 37 == 0:
                g.put(xx, yy, '#8a8ab8')
    cx, cy = x + 22, y + 15
    for k in range(0, 360, 12):                                                    # the circle
        g.put(round(cx + 9 * math.cos(math.radians(k))), round(cy + 8 * math.sin(math.radians(k))), GOLD_D)
    for name, (dx, dy) in (('fire', (0, -8)), ('air', (10, 0)), ('earth', (0, 8)), ('water', (-10, 0))):
        im = icon(f'el-{name}')
        g.paste(im, cx + dx - 3, cy + dy - 3)


# ------------------------------------------------------------- what stands in it
def table_top(im, cx, cy, rx, ry, shape='round'):
    """Green felt in a gold rim and a wooden edge: an oval, or a half moon (flat at the back)."""
    top = ell(cx, cy, rx, ry)
    edge = ell(cx, cy + 2, rx, ry)
    if shape == 'half':
        top = {(x, y) for x, y in top if y >= cy - ry * .45}
        edge = {(x, y) for x, y in edge if y >= cy - ry * .45}
    paint(im, edge - top, WOOD_D)
    paint(im, top, GOLD_D)
    inner = {(x, y) for x, y in ell(cx, cy - .5, rx - 1.5, ry - 1) if (x, y) in top and (x, y - 1) in top}
    shade(im, inner, FELT, FELT_L, FELT_D)
    return inner


def foot(im, cx, y0, w=6):
    paint(im, rect(cx - w // 2, y0, cx + w // 2 - 1, y0 + 5), WOOD_DD)
    paint(im, rect(cx - 9, y0 + 5, cx + 8, y0 + 7), WOOD_D)
    paint(im, rect(cx - 9, y0 + 5, cx + 8, y0 + 5), WOOD)


def mini_card(im, x, y, face=True, red=True):
    paint(im, rect(x, y, x + 3, y + 4), '#1a1020')
    paint(im, rect(x, y, x + 3, y + 3), '#f4ecd8' if face else '#6a3a8a')
    if face:
        im.put(x + 1, y + 1, '#c0341e' if red else '#2a5ab0')


def roulette_room():
    """Roulette's table, long: the wheel in its wooden bowl at one end, the numbers in red and black at the other."""
    im = Img(64, 40)
    im.paste(R.figure('gold'), 33, 0)
    inner = table_top(im, 31.5, 22, 31, 9)
    foot(im, 14, 30)
    foot(im, 49, 30)
    # the wheel: a bowl of dark wood, its pockets in the elements' colours, gold in the middle
    paint(im, ell(14, 20, 9, 5.6), WOOD_DD)
    for x, y in ell(14, 20, 7.5, 4.6):
        a = math.atan2((y - 20) * 1.6, x - 14)
        k = int(((a + math.pi) / (2 * math.pi)) * 37) % 37
        im.put(x, y, '#2a9a50' if k == 0 else '#c8283a' if k % 2 else '#221c28')
    paint(im, ell(14, 20, 3, 2), WOOD)
    paint(im, ell(14, 19.6, 1.6, 1.1), GOLD_L)
    im.put(18, 17, '#ffffff')                                                     # the ball
    # the numbers to bet on, red and black, the 0 at their end, and a few chips on them
    paint(im, rect(26, 18, 27, 24), '#2a9a50')
    for i in range(12):
        for j in range(3):
            im.put(28 + i * 2, 18 + j * 2, '#c8283a' if (i + j) % 2 else '#221c28')
            im.put(29 + i * 2, 18 + j * 2, '#e9dca0')
    paint(im, rect(28, 24, 52, 25), '#e9dca0')
    for x0, c in ((36, '#c8323e'), (50, '#2f5fa8')):
        paint(im, rect(x0, 19, x0 + 2, 20), c)
        im.put(x0, 19, '#ffffff')
    return outline(im)


def card_room():
    """Twenty-One: a half-moon table, the dealer at its straight side, cards dealt round its curve."""
    im = Img(44, 38)
    im.paste(R.figure('blue'), 14, 0)
    table_top(im, 21.5, 20, 20.5, 9, 'half')
    foot(im, 22, 29)
    paint(im, rect(31, 15, 36, 18), WOOD_D)                                       # the shoe
    paint(im, rect(32, 15, 35, 15), '#6a3a8a')
    for x, y, red in ((8, 21, True), (11, 22, False), (20, 25, True), (23, 25, False), (32, 21, False), (35, 20, True), (18, 15, True)):
        mini_card(im, x, y, True, red)
    mini_card(im, 22, 15, False)
    return outline(im)


def hilo_room():
    """High or low: a round table, the deck and the card turned up."""
    im = Img(44, 38)
    im.paste(R.figure('green'), 14, 0)
    table_top(im, 21.5, 20, 20.5, 8)
    foot(im, 22, 29)
    for k in range(3):
        mini_card(im, 12 + k, 18 - k, False)
    paint(im, rect(21, 16, 26, 23), '#1a1020')
    paint(im, rect(21, 16, 26, 22), '#f4ecd8')
    paint(im, {(23, 18), (24, 18), (23, 19), (24, 19), (23, 20)}, '#c0341e')
    for k, c in enumerate(('#c8323e', '#e6ecf8', '#c8323e')):
        paint(im, rect(31, 21 - k * 2, 34, 22 - k * 2), c)
    return outline(im)


def dice_room():
    """The dice: a long table with high rails, two dice tumbling on it."""
    im = Img(48, 38)
    im.paste(R.figure('red'), 16, 0)
    paint(im, rect(1, 14, 46, 31), WOOD_DD)                                       # the rails
    shade(im, rect(1, 13, 46, 29), WOOD, WOOD_L, WOOD_D)
    paint(im, rect(1, 13, 46, 13), GOLD)
    shade(im, rect(4, 16, 43, 26), FELT, FELT_L, FELT_D)
    paint(im, rect(4, 16, 43, 17), FELT_D)                                        # the far rail's shadow
    for x0, y0, pips in ((14, 19, ((1, 1),)), (22, 21, ((0, 0), (2, 2), (1, 1)))):
        paint(im, rect(x0 - 1, y0 - 1, x0 + 3, y0 + 3), '#1a1020')
        paint(im, rect(x0, y0 - 1, x0 + 3, y0 + 2), '#f4f0e6')
        for px, py in pips:
            im.put(x0 + px, y0 + py - 1 + (1 if px == 2 else 0), '#1a1020')
    paint(im, rect(32, 19, 37, 23), '#2a8a50')
    paint(im, rect(32, 19, 37, 19), '#e9dca0')
    foot(im, 10, 30)
    foot(im, 37, 30)
    return outline(im)


def duel_room():
    """The creature duel: a round table, two creature cards face to face, the elements' colours round its rim."""
    im = Img(44, 38)
    im.paste(R.figure('purple'), 14, 0)
    inner = table_top(im, 21.5, 20, 20.5, 8)
    foot(im, 22, 29)
    cols = ('#e0402a', '#d8ecff', '#8a5a30', '#2f7fd0')
    for x, y in ell(21.5, 20.5, 14, 5.4) - ell(21.5, 20.5, 12.6, 4.4):           # a ring in the elements' colours
        if (x, y) in inner:
            k = int(((math.atan2(y - 20.5, (x - 21.5) / 2.6) + math.pi) / (2 * math.pi)) * 4) % 4
            im.put(x, y, cols[k])
    for x0, c in ((12, '#e0402a'), (26, '#2f7fd0')):                              # the two creatures' cards
        paint(im, rect(x0, 15, x0 + 6, 23), '#1a1020')
        paint(im, rect(x0, 15, x0 + 5, 22), '#f4ecd8')
        paint(im, rect(x0 + 1, 16, x0 + 4, 19), c)
        im.put(x0 + 2, 17, '#ffffff')
    return outline(im)


def leaders():
    """On the back wall: the leaderboard, a dark board in a gold frame (44 x 32): LEADERS over three rows,
    a gold, a silver and a bronze medal each, a name's line and a pile of chips."""
    from casinotables import text, chip
    im = Img(44, 32)
    paint(im, rect(0, 0, 43, 31), GOLD_D)
    paint(im, rect(1, 1, 42, 30), GOLD)
    paint(im, rect(1, 1, 42, 1) | rect(1, 1, 1, 30), GOLD_L)
    paint(im, rect(3, 3, 40, 28), '#1a1430')
    text(im, 22, 4, 'LEADERS', GOLD_L)
    paint(im, rect(5, 10, 38, 10), GOLD_D)
    for i, (c, w) in enumerate((('#ffd24a', 22), ('#d8e0ec', 18), ('#e0965a', 15))):
        y = 13 + i * 5
        paint(im, ell(7, y + 1.5, 1.6, 1.6), c)                                   # a medal
        paint(im, rect(11, y + 1, 11 + w - 1, y + 2), '#8a7aa8')                  # a name's line
        im.put(35, y + 2 - i, '#e0a82a'); paint(im, rect(34, y + 3 - i, 37, y + 3), '#c8323e')   # chips, fewer down the rows
    return im


def stairs_down():
    """The way down, opening in the floor at the front: steps going down and away, darker the lower they are,
    a red runner down their middle, brass rails either side. 40 x 30; it covers the front wall where it goes through."""
    im = Img(40, 30)
    paint(im, rect(0, 0, 39, 29), '#0c0810')
    for k in range(7):                                                            # the steps, each a tread and a riser
        y = 1 + k * 4
        lit = 1 - k * .12
        paint(im, rect(4, y, 35, y), blend(WOOD_L, '#0c0810', 1 - lit))
        paint(im, rect(4, y + 1, 35, y + 3), blend(WOOD_D, '#0c0810', 1 - lit))
        paint(im, rect(13, y, 26, y), blend('#a8323e', '#0c0810', 1 - lit))
        paint(im, rect(13, y + 1, 26, y + 3), blend('#8a1f2e', '#0c0810', 1 - lit))
        im.put(13, y + 1, blend(GOLD, '#0c0810', 1 - lit))
        im.put(26, y + 1, blend(GOLD, '#0c0810', 1 - lit))
    for x in (0, 36):                                                             # the rails and their balusters
        paint(im, rect(x, 0, x + 3, 29), '#2a1830')
        paint(im, rect(x + 1, 0, x + 2, 29), GOLD_D)
        paint(im, rect(x + 1, 0, x + 1, 29), GOLD)
        for y in range(3, 29, 5):
            paint(im, rect(x, y, x + 3, y), GOLD_L)
    paint(im, rect(0, 0, 39, 0), GOLD)                                            # the floor's brass edge at the top
    return im


def bar():
    """Along the back wall: a bar of dark wood with a brass rail, its shelves of bottles behind, the barkeeper."""
    im = Img(86, 44)
    paint(im, rect(2, 0, 83, 20), WOOD_DD)                                        # the shelves
    for y in (6, 14):
        paint(im, rect(2, y, 83, y + 1), WOOD)
    cols = ('#5ab070', '#c8323e', '#e0a82a', '#5a8ad8', '#a87ad8', '#e9dca0')
    for i, x in enumerate(range(5, 82, 4)):
        for y, row in ((1, 0), (9, 1)):
            c = cols[(i + row * 3) % len(cols)]
            if (i + row) % 5 == 4:
                continue
            paint(im, rect(x, y + 1, x + 2, y + 4), c)
            im.put(x + 1, y, c)
            im.put(x, y + 2, '#ffffff')
    im.paste(R.figure('teal'), 34, 9)                                             # the barkeeper
    shade(im, rect(0, 26, 85, 29), WOOD_L, '#d9a66c', WOOD)                       # the counter top
    paint(im, rect(0, 30, 85, 43), WOOD_D)
    for x in range(2, 84, 12):
        paint(im, rect(x, 32, x + 9, 41), WOOD)
        paint(im, rect(x, 32, x + 9, 32), WOOD_L)
    paint(im, rect(0, 30, 85, 30), GOLD)
    paint(im, rect(0, 40, 85, 40), GOLD_D)                                        # the foot rail
    for x0, c in ((12, '#e9dca0'), (60, '#c8323e')):                              # two glasses on the counter
        paint(im, rect(x0, 22, x0 + 2, 25), c)
        im.put(x0, 22, '#ffffff')
    return outline(im)


def sofa():
    """A deep red sofa against the back wall, gold studs on its arms."""
    im = Img(64, 26)
    shade(im, rect(4, 2, 59, 13), '#8a1f2e', '#a8323e', '#5a1020')                # the back
    for x in range(8, 57, 8):
        im.put(x, 7, '#5a1020')
        im.put(x, 8, '#c8505a')
    shade(im, rect(4, 13, 59, 20), '#a8323e', '#c8505a', '#7a1626')               # the seat
    paint(im, rect(31, 13, 32, 20), '#7a1626')
    for x0 in (0, 56):                                                            # the arms
        shade(im, rect(x0, 6, x0 + 7, 21), '#8a1f2e', '#a8323e', '#5a1020')
        im.put(x0 + 3, 9, GOLD)
    paint(im, rect(3, 22, 5, 25) | rect(58, 22, 60, 25), WOOD_DD)
    return outline(im)


def scene():
    draw = {'bar': bar, 'leaders': leaders, 'roulettetable': roulette_room, 'cardtable': card_room, 'hilotable': hilo_room, 'dicetable': dice_room, 'dueltable': duel_room, 'stairsdown': stairs_down}
    places = {}
    for pid, name, sprite, at, spot, face in PLACES:
        img = draw[sprite]()
        if pid not in UNDER:
            img, at = fit(img, at)
        top = next(y for y, r in enumerate(img.p) if any(c[3] for c in r))
        p = {'name': name, 'sprite': sprite, 'img': img, 'at': at, 'size': (img.w, img.h), 'base': at[1] if pid in UNDER else at[1] + img.h - 1,
             'spot': spot, 'face': face, 'label': (at[0] + img.w // 2, at[1] + top - 1)}
        if pid in TO:
            p['to'] = TO[pid]
        if pid == 'casinoboard':                     # (a brass picture light over it: the picture taller, as high up)
            lit, lift = boardlights.picture_light(p['img'])
            p.update(img=lit, at=(p['at'][0], p['at'][1] - lift), size=(lit.w, lit.h), label=(p['label'][0], p['label'][1] - lift))
        places[pid] = p
    props = []

    def prop(sprite, img, at, foot_=R.PROP_FOOT):
        img, at = fit(img, at)
        props.append({'sprite': sprite, 'img': img, 'at': at, 'size': (img.w, img.h), 'base': at[1] + img.h - 1, 'foot': foot_})

    prop('sofa', sofa(), (236, 60))
    for at in PLANTS:
        prop('plant', plant(), at)
    for at in POSTS:
        prop('post', R.post(), at)
    return places, props


HEADER = """\
// The inside of the casino, its upper floor: a room the player walks around in, up the stairs from the
// ground floor (js/data/casino.js), read like the Library (js/data/library.js).
//
// Written by tools/art/build.py (tools/art/casinoup.py), which also draws the pictures: change it there.
"""


def build(root, sheets):
    """Draws everything, writes js/data/casinoup.js, and returns one line saying what was made."""
    out_dir = os.path.join(root, 'assets', 'casinoup')
    os.makedirs(out_dir, exist_ok=True)
    places, props = scene()
    feet = {k: v for k, v in FEET.items() if k in {p['sprite'] for p in places.values()}}
    rows = R.walk_rows(props, feet, FLOOR, (W, H))
    ground, front = land()
    for p in list(places.values()) + props:
        if p['sprite'] != 'stairsdown':
            cast(ground, p['at'][0] + p['size'][0] / 2, p['base'] + .5, p['size'][0] / 2 + 1, 2.4, .26)
    if not ground.opaque() or (ground.w, ground.h) != (W, H):
        sys.exit('casinoup: the floor must be a full picture with no holes')
    reached = R.check_layout(rows, places, SPAWN, CORE, UNDER, 'casinoup')
    wanted = {'ground.png': ground, 'front.png': front, 'tile.png': Img(32, 32, DARK)}
    for p in list(places.values()) + props:
        wanted[f'{p["sprite"]}.png'] = p['img']
    for name, img in wanted.items():
        img.save(os.path.join(out_dir, name))
    for name in os.listdir(out_dir):
        if name.endswith('.png') and name not in wanted:
            os.remove(os.path.join(out_dir, name))
    R.compose(ground, places, props, hero_sheet('teal'), shadow(), SPAWN).save(os.path.join(sheets, 'casinoup.png'), 3)

    flat = R._flat
    lines = ['    "dir": "casinoup"', f'    "size": {flat([W, H])}', f'    "core": {flat(list(CORE))}', f'    "spawn": {flat(list(SPAWN))}',
             f'    "cell": {CELL}', '    "ground": "ground"', '    "front": "front"', '    "tile": "tile"',
             '    "walk": [\n' + ',\n'.join(f'        {flat(v)}' for v in rows) + '\n    ]',
             '    "places": {\n' + ',\n'.join(f'        {json.dumps(k)}: {flat(R._place(v))}' for k, v in places.items()) + '\n    }',
             '    "props": [\n' + ',\n'.join(f'        {flat(R._prop(v))}' for v in props) + '\n    ]']
    with open(os.path.join(root, 'js', 'data', 'casinoup.js'), 'w', encoding='utf-8', newline='\n') as f:
        f.write(HEADER + 'export const CASINOUP = {\n' + ',\n'.join(lines) + '\n};\n')
    return f'casino upstairs {W}x{H}: {len(places)} places, {len(props)} props, {reached} squares to walk on'


if __name__ == '__main__':
    here = os.path.dirname(os.path.abspath(__file__))
    root = os.path.dirname(os.path.dirname(here))
    sheets = os.path.join(root, 'build', 'sheets')
    os.makedirs(sheets, exist_ok=True)
    print(build(root, sheets))
