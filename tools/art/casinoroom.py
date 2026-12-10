"""The inside of the casino, its ground floor: a room of the Plaza the player walks around in, read like the Library.

One room seen from above and a little from the front: a back wall papered in plum and gold, a crimson
carpet, and the door in the wall nearest to us. Along the back wall: the slot machines, the Wheel of
Fortune and the cashier's booth (chips for coins and back). On the floor: the shell game's table and the
coin flip's table, each with its dealer. In the middle of the back wall, the stairs to the upper floor
(tools/art/casinoup.py).

build() draws the pictures into assets/casino/, writes js/data/casino.js and a picture of the whole room
into build/sheets/.
"""
import json
import math
import os
import sys

from px import Img, blend, lcg
from world import (CELL, GOLD, GOLD_D, GOLD_L, WOOD, WOOD_D, WOOD_DD, WOOD_L, cast, crop, ell, fit, hero_sheet,
                   outline, over, paint, rect, shade, shadow, strip)
from library import door, plant
import casinotables
import casinogames

W, H = 352, 280
ROOM = (32, 28, 319, 251)              # the walls' outer edge: x0, y0, x1, y1
WALL = 6                               # how thick a wall's top is
BACK_TOP, BACK_FOOT = 32, 75           # the back wall, seen from the front
CORE = (ROOM[0], ROOM[1], ROOM[2] + 1, ROOM[3] + 1)
FLOOR = (44, 80, 308, 243)             # the character's feet stay inside this box
DOOR = (166, 185)                      # the gap in the wall nearest to us
SPAWN = (176, 228)                     # just inside the door
DARK = '#140c18'                       # what is outside the room

#          id          name               sprite        canvas at    stands at   faces
PLACES = (
    ('slots_purple', 'Slot machine', 'slot-purple', (42, 50), (50, 100), 'up'),       # (four machines, one game: only their look differs)
    ('slots', 'Slot machine', 'slot-red', (61, 50), (69, 100), 'up'),
    ('slots_blue', 'Slot machine', 'slot-blue', (80, 50), (88, 100), 'up'),
    ('slots_gold', 'Slot machine', 'slot-gold', (99, 50), (107, 100), 'up'),
    ('stairs', 'Upper floor', 'stairs', (148, 34), (176, 104), 'up'),             # (in the middle of the back wall, at the top of the runner)
    ('wheel', 'Wheel of Fortune', 'wheel', (212, 41), (232, 100), 'up'),
    ('cashier', 'Cashier', 'cashier', (262, 42), (284, 100), 'up'),
    ('shell', 'Shell game', 'shelltable', (72, 114), (94, 164), 'up'),          # (every table can be played: one game, its own dealer)
    ('shell_blue', 'Shell game', 'shelltable-blue', (122, 114), (144, 164), 'up'),
    ('coinflip_green', 'Coin flip', 'cointable-green', (186, 114), (208, 164), 'up'),
    ('coinflip', 'Coin flip', 'cointable', (236, 114), (258, 164), 'up'),
    ('coinflip_teal', 'Coin flip', 'cointable-teal', (108, 172), (130, 222), 'up'),
    ('shell_gold', 'Shell game', 'shelltable-gold', (200, 172), (222, 222), 'up'),
    ('door', 'Door', 'door', (164, 233), (176, 240), 'down'),
)
TO = {'door': 'plaza', 'stairs': 'casinoup'}     # a place that leads to another place to walk around in (the upper floor: tools/art/casinoup.py)
SOON = set()                           # a place that opens nothing yet
UNDER = {'door'}                       # a place that lies on the floor: walkers are drawn over it
STRIPS = {'slot-red': (2, 420), 'slot-purple': (2, 460), 'slot-blue': (2, 400), 'slot-gold': (2, 440), 'wheel': (2, 500)}
PLANTS = ((46, 214), (48, 176), (296, 214), (298, 176))
POSTS = ((156, 224), (190, 224))       # the brass posts of the velvet rope either side of the way in

# What may not be stepped on, as boxes on the floor: the foot of each place (the lowest rows of its picture
# for a prop: walk_rows works it out; a table's is deeper).
FEET = {'slot-purple': (43, 80, 57, 87), 'slot-red': (62, 80, 76, 87), 'slot-blue': (81, 80, 95, 87), 'slot-gold': (100, 80, 114, 87), 'wheel': (222, 80, 241, 87), 'cashier': (263, 78, 307, 87),
        'stairs': (148, 76, 203, 93), 'shelltable': (74, 138, 114, 151), 'cointable': (238, 138, 278, 151), 'shelltable-blue': (124, 138, 164, 151), 'cointable-green': (188, 138, 228, 151),
        'cointable-teal': (110, 196, 150, 209), 'shelltable-gold': (202, 196, 242, 209)}
TABLE_FOOT = 14
PROP_FOOT = 5

CARPET, CARPET_L, CARPET_D = '#8a1f2e', '#a8323e', '#64141f'
PAPER, PAPER_L, PAPER_D = '#4a2450', '#5e3066', '#341838'
TOP, TOP_L, TOP_D = '#2a1830', '#46304e', '#170c1c'
FELT, FELT_L, FELT_D = '#2f7a4a', '#4aa066', '#1f5534'
BULB_ON, BULB_OFF = '#fff3b0', '#b0884a'


# ------------------------------------------------------------------ the room
def land():
    """The floor and the walls: one full picture. Nothing in this room goes over the walkers."""
    g = Img(W, H, DARK)
    x0, y0, x1, y1 = ROOM
    # the carpet: crimson with a lattice of gold diamonds
    for y in range(BACK_FOOT + 1, y1 + 1):
        for x in range(x0, x1 + 1):
            u, v = (x - 176) % 16, (y - 80) % 16
            d = abs(u - 8) + abs(v - 8)
            c = CARPET_D if d == 8 else CARPET_L if d == 0 or (d == 4 and (u + v) % 4 == 0) else CARPET
            g.put(x, y, c)
            if d == 0:
                g.put(x, y, GOLD_D)
    # a runner from the door to the stairs: darker, with gold edges
    rx0, rx1 = 168, 183
    paint(g, rect(rx0, 80, rx1, y1 - WALL), '#5a1220')
    paint(g, rect(rx0, 80, rx0, y1 - WALL), GOLD)
    paint(g, rect(rx1, 80, rx1, y1 - WALL), GOLD)
    for y in range(88, y1 - WALL - 3, 10):
        paint(g, {(175, y), (176, y), (174, y + 1), (177, y + 1), (175, y + 2), (176, y + 2)}, GOLD_D)
    # a soft shadow under the back wall
    for y in range(BACK_FOOT + 1, BACK_FOOT + 5):
        for x in range(x0 + WALL, x1 - WALL + 1):
            if y < BACK_FOOT + 3 or (x + y) % 2 == 0:
                g.p[y][x] = blend(g.p[y][x], '#0a0610', .35)

    # the back wall: plum paper with darker stripes, a gold rail, dark wood below it
    paint(g, rect(x0, BACK_TOP, x1, BACK_FOOT), PAPER)
    for x in range(x0, x1 + 1, 6):
        paint(g, rect(x, BACK_TOP, x, BACK_FOOT - 12), PAPER_D)
        if (x // 6) % 2 == 0:
            paint(g, {(x + 3, y) for y in range(BACK_TOP + 4, BACK_FOOT - 14, 8)}, PAPER_L)
    paint(g, rect(x0, BACK_FOOT - 11, x1, BACK_FOOT - 11), GOLD)                  # the rail
    paint(g, rect(x0, BACK_FOOT - 10, x1, BACK_FOOT), WOOD_DD)                    # the panelling under it
    for x in range(x0 + WALL + 2, x1 - WALL - 8, 12):
        paint(g, rect(x, BACK_FOOT - 8, x + 8, BACK_FOOT - 2), WOOD_D)
        paint(g, rect(x, BACK_FOOT - 8, x + 8, BACK_FOOT - 8), WOOD)
    # lamps on the wall, between the things that stand against it
    for lx in (130, 254):
        paint(g, rect(lx, 44, lx + 2, 47), GOLD_D)
        paint(g, rect(lx - 1, 40, lx + 3, 43), '#ffe7a0')
        paint(g, rect(lx, 39, lx + 2, 39), '#fff6d0')
        for r in range(3, 7):                                                     # their glow on the paper
            for a in range(0, 360, 20):
                px, py = round(lx + 1 + r * math.cos(math.radians(a))), round(42 + r * .8 * math.sin(math.radians(a)))
                if BACK_TOP <= py < BACK_FOOT - 11 and g.p[py][px] in (PAPER, PAPER_D, PAPER_L) and (px + py) % 2 == 0:
                    g.p[py][px] = blend(g.p[py][px], '#ffd27a', .35 - r * .04)
    # the walls' tops: dark, edged with gold
    for box in ((x0, y0, x1, BACK_TOP - 1), (x0, y0, x0 + WALL - 1, y1), (x1 - WALL + 1, y0, x1, y1), (x0, y1 - WALL + 1, x1, y1)):
        paint(g, rect(*box), TOP)
    paint(g, rect(x0, y0, x1, y0), TOP_L)
    paint(g, rect(x0, y0, x0, y1), TOP_L)
    paint(g, rect(x0 + WALL - 1, BACK_TOP, x0 + WALL - 1, y1 - WALL), GOLD_D)
    paint(g, rect(x1 - WALL + 1, BACK_TOP, x1 - WALL + 1, y1 - WALL), GOLD_D)
    paint(g, rect(x1, y0, x1, y1), TOP_D)
    paint(g, rect(x0, y1, x1, y1), TOP_D)
    paint(g, rect(x0 + WALL, y1 - WALL + 1, x1 - WALL, y1 - WALL + 1), GOLD_D)
    paint(g, rect(x0, BACK_TOP - 1, x1, BACK_TOP - 1), GOLD)
    for x in range(x0 + 10, x1 - 10, 16):                                         # gold studs along the top
        g.put(x, y0 + 2, GOLD_D)
        g.put(x + 8, y1 - 2, GOLD_D)
    # the doorway: the light of the square lies on the step and fades into the dark outside
    paint(g, rect(DOOR[0], y1 - WALL + 1, DOOR[1], y1), '#e9d9a8')
    paint(g, rect(DOOR[0], y1 - WALL + 1, DOOR[0] + 1, y1), GOLD_D)
    paint(g, rect(DOOR[1] - 1, y1 - WALL + 1, DOOR[1], y1), GOLD_D)
    for y in range(y1 + 1, y1 + 7):
        for x in range(DOOR[0] + 2 + (y - y1), DOOR[1] - 1 - (y - y1)):
            if y < y1 + 3 or (x + y) % 2 == 0:
                g.put(x, y, blend('#e9d9a8', DARK, (y - y1) / 8))
    return g, Img(W, H)


# ------------------------------------------------------------- what stands in it
def bulbs(im, pts, frame, every=2):
    """A row of marquee bulbs: every other one lit, and the other way in the next frame."""
    for n, (x, y) in enumerate(pts):
        im.put(x, y, BULB_ON if (n + frame) % every == 0 else BULB_OFF)


CABINETS = {'slot-red': ('#b8283a', '#e0505a', '#7a1626'), 'slot-purple': ('#6a3a9a', '#9a6ad0', '#3d2468'),
            'slot-blue': ('#2f5fa8', '#5f8fd8', '#1b3a70'), 'slot-gold': ('#c8901a', '#ecc04a', '#7a5410')}


def machine_frame(look, i):
    """One slot machine: a cabinet of its colour, its top lit with bulbs, a window of three reels, a lever on the right."""
    im = Img(17, 38)
    x0 = 1
    k = list(CABINETS).index(look)
    shade(im, rect(x0, 6, x0 + 12, 35), *CABINETS[look])
    paint(im, rect(x0, 2, x0 + 12, 5), GOLD)                                      # the lit top
    paint(im, rect(x0 + 1, 2, x0 + 11, 2), GOLD_L)
    bulbs(im, [(x, 3) for x in range(x0 + 1, x0 + 12, 2)], i + k)
    paint(im, rect(x0 + 2, 9, x0 + 10, 16), '#1a1020')                            # the window
    reels = (('7', '#e0283a'), ('*', GOLD_L), ('o', '#7dd06a'))
    for r in range(3):
        rx = x0 + 3 + r * 3
        paint(im, rect(rx, 10, rx + 1, 15), '#f6efe0')
        sym, c = reels[(r + k + i) % 3]
        if sym == '7':
            paint(im, {(rx, 11), (rx + 1, 11), (rx + 1, 12), (rx, 13), (rx, 14)}, c)
        elif sym == '*':
            paint(im, {(rx, 12), (rx + 1, 12), (rx, 13), (rx + 1, 13)}, c)
            paint(im, {(rx, 11), (rx + 1, 14)}, GOLD)
        else:
            paint(im, {(rx, 12), (rx + 1, 12), (rx, 13), (rx + 1, 13)}, c)
            im.put(rx + 1, 11, '#2f8f4a')
    paint(im, rect(x0 + 2, 18, x0 + 10, 19), GOLD_D)                              # the tray and the coin slot
    paint(im, rect(x0 + 3, 23, x0 + 9, 26), '#2a1020')
    paint(im, rect(x0 + 3, 23, x0 + 9, 23), '#4a2030')
    paint(im, {(x0 + 5, 25), (x0 + 7, 25)}, GOLD_L)                               # coins in the tray
    paint(im, rect(x0 + 1, 29, x0 + 11, 29), GOLD_D)
    paint(im, rect(x0 + 13, 10, x0 + 13, 20), '#9aa0b0')                          # the lever, a red knob on top
    paint(im, rect(x0 + 13, 8, x0 + 14, 9), '#e0283a')
    return outline(im)


def machine(look):
    return strip([machine_frame(look, i) for i in range(2)])


def wheel_frame(i):
    """The Wheel of Fortune: a great wheel of coloured slices on a gold stand, bulbs round its rim, a pointer on top."""
    im = Img(40, 47)
    cx, cy, r = 19.5, 20.5, 17.5
    cols = ('#c8323e', GOLD, '#2a2438', '#2f7a4a', '#c8323e', '#3e6fc8', '#2a2438', GOLD, '#c8323e', '#2f7a4a', '#2a2438', '#e6ecf8')
    for y in range(40):
        for x in range(40):
            dx, dy = x + .5 - cx, y + .5 - cy
            d = math.hypot(dx, dy)
            if d > r:
                continue
            if d > r - 2.2:
                im.put(x, y, GOLD_D if d > r - 1 else GOLD)                         # the rim
                continue
            a = (math.degrees(math.atan2(dy, dx)) + 360 + 15) % 360
            c = cols[int(a // 30)]
            if (a % 30) < 1.6:
                c = '#1a1020'                                                     # between two slices
            if d < 4:
                c = GOLD_L if d < 2.2 else GOLD_D                                 # the hub
            im.put(x, y, c)
    for n in range(16):                                                           # bulbs round the rim
        a = math.radians(n * 22.5)
        x, y = round(cx - .5 + (r - 1) * math.cos(a)), round(cy - .5 + (r - 1) * math.sin(a))
        im.put(x, y, BULB_ON if (n + i) % 2 == 0 else BULB_OFF)
    paint(im, {(18, 0), (19, 0), (20, 0), (21, 0), (19, 1), (20, 1), (19, 2), (20, 2), (19, 3)}, '#e6ecf8')   # the pointer
    paint(im, rect(17, 38, 22, 40), GOLD)                                         # the stand: short, the wheel close over its base
    paint(im, rect(17, 38, 17, 40), GOLD_L)
    paint(im, rect(22, 38, 22, 40), GOLD_D)
    shade(im, rect(10, 41, 29, 45), WOOD, WOOD_L, WOOD_DD)
    paint(im, rect(10, 41, 29, 41), GOLD)
    return outline(im)


def wheel():
    return strip([wheel_frame(i) for i in range(2)])


def figure(look, cap=None):
    """A dealer or the cashier: the player's figure, facing us, a bow tie at the neck (`cap`: a green visor)."""
    fig = crop(hero_sheet(look), 0, 0, 15, 21)
    paint(fig, {(6, 12), (9, 12), (7, 13), (8, 13), (6, 14), (9, 14)}, '#1a1020')   # the bow tie
    paint(fig, {(7, 13), (8, 13)}, GOLD)
    if cap:
        paint(fig, rect(3, 4, 12, 5), cap)
        paint(fig, rect(3, 5, 12, 5), blend(cap, '#000000', .3))
    return fig


def cashier():
    """The cashier's booth: a wooden counter, a brass grille over it, the cashier behind, stacks of chips, a CASHIER plate."""
    im = Img(46, 46)
    paint(im, rect(1, 8, 44, 44), WOOD_DD)                                        # the booth's back
    im.paste(figure('gold', '#2f9a5a'), 15, 13)
    for x in range(4, 43, 4):                                                     # the grille
        paint(im, rect(x, 12, x, 26), '#c8a04a')
    paint(im, rect(2, 11, 43, 11), GOLD)
    paint(im, rect(19, 19, 26, 26), (0, 0, 0, 0))                                 # the opening in the grille, the cashier seen through it
    im.paste(crop(figure('gold', '#2f9a5a'), 4, 6, 11, 13), 19, 19)
    shade(im, rect(1, 27, 44, 30), WOOD_L, '#d9a66c', WOOD)                       # the counter top
    paint(im, rect(1, 31, 44, 44), WOOD_D)                                        # its front, panelled
    for x in (2, 16, 30):
        paint(im, rect(x + 1, 33, x + 12, 42), WOOD)
        paint(im, rect(x + 1, 33, x + 12, 33), WOOD_L)
    paint(im, rect(1, 31, 44, 31), GOLD)
    for x0, c, l in ((5, '#c8323e', '#f0707a'), (9, '#3e6fc8', '#8fb8ff'), (36, '#2f7a4a', '#7dd06a')):   # chips stacked on the counter
        for k in range(3):
            paint(im, rect(x0, 26 - k * 2, x0 + 3, 27 - k * 2), c)
            paint(im, rect(x0, 26 - k * 2, x0 + 3, 26 - k * 2), l)
    # the plate on top: CASHIER in gold on dark
    plate = rect(9, 0, 36, 8)
    shade(im, plate, '#2a1830', '#46304e', '#170c1c')
    paint(im, rect(9, 0, 36, 0), GOLD)
    letters = {'C': ["111", "1..", "1..", "1..", "111"], 'H': ["1.1", "1.1", "111", "1.1", "1.1"], 'I': ["1", "1", "1", "1", "1"],
               'P': ["111", "1.1", "111", "1..", "1.."], 'S': ["111", "1..", "111", "..1", "111"],
               'A': ["111", "1.1", "111", "1.1", "1.1"], 'E': ["111", "1..", "111", "1..", "111"], 'R': ["111", "1.1", "11.", "1.1", "1.1"]}
    x = 10
    for ch in 'CASHIER':
        for yy, row in enumerate(letters[ch]):
            for xx, v in enumerate(row):
                if v == '1':
                    im.put(x + xx, 2 + yy, GOLD_L)
        x += len(letters[ch][0]) + 1
    return outline(im)


def game_table(kind, look=None):
    """A round table of green felt with a gold rim, its dealer behind it: the shell game's three cups and a gem,
    or the coin flip's big coin and a stack of chips."""
    im = Img(44, 38)
    im.paste(figure(look or ('red' if kind == 'shell' else 'purple')), 14, 0)    # the dealer, behind the table
    top = ell(21.5, 20, 20.5, 8)
    paint(im, top, GOLD_D)
    shade(im, ell(21.5, 19.5, 19, 7), FELT, FELT_L, FELT_D)
    paint(im, ell(21.5, 22, 20.5, 8) - ell(21.5, 20, 20.5, 8), WOOD_D)            # the table's edge
    paint(im, rect(19, 29, 24, 34), WOOD_DD)                                       # its foot
    paint(im, rect(13, 34, 30, 36), WOOD_D)
    paint(im, rect(13, 34, 30, 34), WOOD)
    if kind == 'shell':
        for x0 in (9, 19, 29):                                                    # three cups, upside down
            shade(im, rect(x0, 15, x0 + 5, 20) | rect(x0 + 1, 13, x0 + 4, 14), '#a8703e', '#d09a5c', '#6a4422')
            paint(im, rect(x0, 20, x0 + 5, 20), '#4a2c14')
        paint(im, {(21, 23), (22, 22), (23, 23), (22, 24)}, '#7ff0e0')              # the gem, by the middle cup
        im.put(22, 23, '#ffffff')
    else:
        shade(im, ell(21.5, 18.5, 5, 3.4), GOLD, GOLD_L, GOLD_D)                  # the big coin, a star struck on it
        paint(im, {(21, 17), (22, 17), (20, 18), (23, 18), (21, 19), (22, 19)}, GOLD_D)
        for k in range(4):                                                        # a stack of chips by it
            paint(im, rect(31, 19 - k * 2, 35, 20 - k * 2), '#c8323e' if k % 2 else '#e6ecf8')
            paint(im, rect(31, 19 - k * 2, 35, 19 - k * 2), '#f0707a' if k % 2 else '#ffffff')
    return outline(im)


def stairs():
    """The way up, seen from the front: a grand staircase of red-carpeted steps narrowing to a gilded arch in the
    back wall, gold banisters either side, a lamp on each newel post. 56 x 60: its lower steps come out onto the floor."""
    im = Img(56, 60)
    c = 27.5
    # the arch at the top, dark beyond
    paint(im, rect(12, 6, 43, 18) | ell(c, 7, 15.5, 7), GOLD_D)
    paint(im, rect(14, 7, 41, 18) | ell(c, 7.5, 13.6, 6), '#140c18')
    paint(im, ell(c, 7, 15.5, 7) - ell(c, 7.5, 14.6, 6.6) - rect(0, 8, 55, 59), GOLD)
    paint(im, {(27, 0), (28, 0), (27, 1), (28, 1)}, GOLD_L)                           # the keystone
    # the steps: the far ones narrower, each a lit tread over a darker riser, the carpet up their middle
    for k in range(10):
        y = 19 + k * 4
        half = 13 + k * 1.5
        a, b = round(c - half), round(c + half)
        paint(im, rect(a, y, b, y), WOOD_L)
        paint(im, rect(a, y + 1, b, y + 3), WOOD_D)
        paint(im, rect(a, y + 3, b, y + 3), WOOD_DD)
        ca, cb = round(c - half * .55), round(c + half * .55)
        paint(im, rect(ca, y, cb, y), CARPET_L)
        paint(im, rect(ca, y + 1, cb, y + 3), CARPET)
        paint(im, rect(ca + 2, y + 2, cb - 2, y + 2) & {(x, y + 2) for x in range(ca, cb + 1) if (x + k) % 6 == 0}, GOLD_D)   # its pattern
        im.put(ca, y + 1, GOLD)                                                    # its brass stair rods
        im.put(cb, y + 1, GOLD)
    # the banisters along the steps' ends, and their newel posts with lamps
    for k in range(11):
        y = 18 + k * 4
        half = 13 + k * 1.5
        for side in (-1, 1):
            x = round(c + side * (half + 1.5))
            paint(im, rect(x, y - 4, x, y), GOLD_D)                                # a baluster
            for j in range(4):                                                     # the rail, sloping down to us
                im.put(round(c + side * (half + 1.5 + j * .38)), y - 4 + j, GOLD)
    for x in (0, 52):
        paint(im, rect(x, 46, x + 3, 58), GOLD_D)
        paint(im, rect(x, 46, x, 58), GOLD_L)
        paint(im, rect(x - 1, 57, x + 4, 59) & rect(0, 0, 55, 59), GOLD_D)
        paint(im, ell(x + 2, 42.5, 3, 3), '#ffe7a0')                              # its lamp
        paint(im, {(x + 1, 41), (x + 2, 41)}, '#ffffff')
    return outline(im)


def post():
    """A brass post of the velvet rope by the way in."""
    im = Img(6, 16)
    paint(im, rect(2, 2, 3, 13), GOLD_D)
    paint(im, rect(2, 2, 2, 13), GOLD_L)
    paint(im, rect(1, 0, 4, 2), GOLD)
    paint(im, rect(0, 13, 5, 15), GOLD_D)
    paint(im, rect(0, 13, 5, 13), GOLD)
    return outline(im)


# ------------------------------------------------- pictures for the games' menus
def big_cup():
    """A shell game's cup, upside down: turned wood with a darker band, 16 x 15."""
    im = Img(16, 15)
    body = rect(3, 2, 12, 12) | rect(2, 9, 13, 13) | rect(4, 1, 11, 1)
    shade(im, body, '#a8703e', '#d09a5c', '#6a4422')
    paint(im, rect(2, 8, 13, 9), '#7a4a26')                                       # a band round it
    paint(im, rect(2, 8, 13, 8), '#c08850')
    paint(im, rect(1, 13, 14, 14), '#4a2c14')                                     # its rim on the table
    paint(im, rect(5, 3, 5, 7), '#e8b878')                                        # the shine
    return outline(im)


def big_gem():
    """The gem the cups hide: a cut stone of sea green, 11 x 9."""
    im = Img(11, 9)
    paint(im, rect(2, 1, 8, 2) | rect(1, 3, 9, 3) | rect(2, 4, 8, 4) | rect(3, 5, 7, 5) | rect(4, 6, 6, 6) | {(5, 7)}, '#2fc0a8')
    paint(im, rect(2, 1, 8, 1) | {(1, 3), (2, 3)}, '#bff8ec')
    paint(im, rect(3, 2, 4, 3) | {(3, 4)}, '#7ff0e0')
    paint(im, rect(6, 4, 8, 4) | {(6, 5), (7, 5), (6, 6)}, '#1a8070')
    return outline(im)


def coin_face(side):
    """A big gold coin, 18 x 18: heads shows a crown, tails a star."""
    im = Img(18, 18)
    shade(im, ell(9, 9, 8.6, 8.6), GOLD, GOLD_L, GOLD_D, hd=2, ld=2)
    paint(im, ell(9, 9, 6.6, 6.6) - ell(9, 9, 5.6, 5.6), GOLD_D)                 # the ring struck round its face
    if side == 'heads':
        paint(im, rect(5, 10, 12, 11) | {(5, 7), (5, 8), (5, 9), (8, 6), (9, 6), (8, 7), (9, 7), (8, 8), (9, 8), (8, 9), (9, 9), (12, 7), (12, 8), (12, 9),
                                          (6, 9), (7, 9), (10, 9), (11, 9), (6, 8), (11, 8)}, '#a8641a')
    else:
        paint(im, {(8, 4), (9, 4), (8, 5), (9, 5), (4, 7), (5, 7), (6, 7), (7, 7), (8, 7), (9, 7), (10, 7), (11, 7), (12, 7), (13, 7),
                   (5, 8), (6, 8), (7, 8), (8, 8), (9, 8), (10, 8), (11, 8), (12, 8), (6, 9), (7, 9), (8, 9), (9, 9), (10, 9), (11, 9),
                   (6, 10), (7, 10), (10, 10), (11, 10), (5, 11), (6, 11), (11, 11), (12, 11), (8, 6), (9, 6)}, '#a8641a')
    return outline(im, '#5a3410')


GAME_PICTURES = {'game-cup': big_cup, 'game-gem': big_gem, 'game-heads': lambda: coin_face('heads'), 'game-tails': lambda: coin_face('tails')}


def scene():
    """Everything that stands in the room. Returns (places, props): each entry has its trimmed picture."""
    draw = {**{look: (lambda look=look: machine(look)) for look in CABINETS}, 'wheel': wheel, 'cashier': cashier, 'shelltable': lambda: game_table('shell'),
            'cointable': lambda: game_table('coin'), 'shelltable-blue': lambda: game_table('shell', 'blue'), 'shelltable-gold': lambda: game_table('shell', 'gold'),
            'cointable-green': lambda: game_table('coin', 'green'), 'cointable-teal': lambda: game_table('coin', 'teal'), 'stairs': stairs, 'door': door}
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
        if pid in SOON:
            p['soon'] = True
        places[pid] = p
    props = []

    def prop(sprite, img, at, foot=PROP_FOOT):
        frames, ms = STRIPS.get(sprite, (1, 0))
        if frames == 1:
            img, at = fit(img, at)
        entry = {'sprite': sprite, 'img': img, 'at': at, 'size': (img.w // frames, img.h), 'base': at[1] + img.h - 1, 'foot': foot}
        if frames > 1:
            entry.update(frames=frames, ms=ms)
        props.append(entry)

    for at in PLANTS:
        prop('plant', plant(), at)
    for at in POSTS:
        prop('post', post(), at)
    return places, props


# ------------------------------------------------------------ where to walk
def walk_rows(props, feet=None, floor=FLOOR, size=(None, None)):
    """Which squares can be walked on (the upper floor, tools/art/casinoup.py, passes its own room)."""
    w, h = size[0] or W, size[1] or H
    solid = set()
    for x0, y0, x1, y1 in (FEET if feet is None else feet).values():
        solid |= rect(x0, y0, x1, y1)
    for p in props:
        solid |= rect(p['at'][0] + 1, p['base'] - p['foot'] + 1, p['at'][0] + p['size'][0] - 2, p['base'])
    fx0, fy0, fx1, fy1 = floor
    rows = []
    for cy in range(h // CELL):
        row = ''
        for cx in range(w // CELL):
            x0, y0 = cx * CELL, cy * CELL
            box = rect(x0 - 2, y0, x0 + CELL + 1, y0 + CELL - 1)
            ok = x0 - 2 >= fx0 and x0 + CELL + 1 <= fx1 and y0 >= fy0 and y0 + CELL - 1 <= fy1 and not (box & solid)
            row += '1' if ok else '0'
        rows.append(row)
    return rows


def check_layout(rows, places, spawn=SPAWN, core=CORE, under=UNDER, name='casino'):
    def is_open(x, y):
        return 0 <= y // CELL < len(rows) and 0 <= x // CELL < len(rows[0]) and rows[y // CELL][x // CELL] == '1'

    if not is_open(*spawn):
        sys.exit(f'{name}: the start {spawn} is not on open floor')
    seen = {(spawn[0] // CELL, spawn[1] // CELL)}
    todo = list(seen)
    while todo:
        cx, cy = todo.pop()
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            q = (cx + dx, cy + dy)
            if q not in seen and is_open(q[0] * CELL, q[1] * CELL):
                seen.add(q)
                todo.append(q)
    x0, y0, x1, y1 = core
    ids = list(places)
    for pid in ids:
        p = places[pid]
        sx, sy = p['spot']
        if not is_open(sx, sy) or (sx // CELL, sy // CELL) not in seen:
            sys.exit(f'{name}: {pid} is used from {p["spot"]}, which cannot be walked to')
        if pid not in under and p['face'] == 'up' and sy < p['base'] - 2:
            sys.exit(f'{name}: {pid} would be used from behind')
        corners = (p['spot'], p['at'], (p['at'][0] + p['size'][0], p['at'][1] + p['size'][1]))
        if not all(x0 <= x <= x1 and y0 <= y <= y1 for x, y in corners):
            sys.exit(f'{name}: {pid} does not fit inside the room {core}: {corners}')
        for other in ids:
            q = places[other]
            if other == pid or other in under:
                continue
            if q['at'][0] <= sx < q['at'][0] + q['size'][0] and q['at'][1] <= sy < q['at'][1] + q['size'][1]:
                sys.exit(f'{name}: the spot of {pid} is inside the picture of {other}')
            if other > pid and math.hypot(sx - q['spot'][0], sy - q['spot'][1]) < 16:
                sys.exit(f'{name}: {pid} and {other} are used from the same spot')
    return len(seen)


HEADER = """\
// The inside of the casino, its ground floor: a room of the Plaza the player walks around in. It is read
// like the Library (js/data/library.js), with this more:
//
//   soon      on a place: it opens nothing yet
//
// Written by tools/art/build.py (tools/art/casinoroom.py), which also draws the pictures: change it there.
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
    if p.get('soon'):
        entry['soon'] = True
    return entry


def _prop(p):
    entry = {'sprite': p['sprite'], 'at': list(p['at']), 'size': list(p['size']), 'base': p['base']}
    if 'frames' in p:
        entry.update(frames=p['frames'], ms=p['ms'])
    return entry


def compose(ground, places, props, hero, shade_, spawn=SPAWN):
    out = ground.copy()
    todo = [(p['base'], i, p['img'], p['at'], p.get('frames', 1)) for i, p in enumerate(list(places.values()) + list(props))]
    todo.append((spawn[1], len(todo), crop(hero, 0, 0, 15, 21), (spawn[0] - 8, spawn[1] - 21), 'hero'))
    for _, _, img, at, frames in sorted(todo, key=lambda t: t[:2]):
        if frames == 'hero':
            over(out, shade_, at[0] + 2, at[1] + 22 + 2 - shade_.h, .45)
        elif frames > 1:
            img = crop(img, 0, 0, img.w // frames - 1, img.h - 1)
        out.paste(img, at[0], at[1])
    return out


def build(root, sheets):
    """Draws everything, writes js/data/casino.js, and returns one line saying what was made."""
    out_dir = os.path.join(root, 'assets', 'casino')
    os.makedirs(out_dir, exist_ok=True)
    places, props = scene()
    rows = walk_rows(props)
    ground, front = land()
    for p in list(places.values()) + props:                 # what stands on the floor throws a little shadow on it
        if p['sprite'] not in ('door', 'stairs'):
            cast(ground, p['at'][0] + p['size'][0] / 2, p['base'] + .5, p['size'][0] / 2 + 1, 2.4, .26)
    if not ground.opaque() or (ground.w, ground.h) != (W, H):
        sys.exit('casino: the floor must be a full picture with no holes')
    tile = Img(32, 32, DARK)
    rim = [(x, y) for x in range(W) for y in (0, H - 1)] + [(x, y) for y in range(H) for x in (0, W - 1)]
    for x, y in rim:
        if ground.p[y][x] != tile.p[y % 32][x % 32]:
            sys.exit(f'casino: something reaches the edge of the picture at ({x}, {y})')
    reached = check_layout(rows, places)
    wanted = {'ground.png': ground, 'front.png': front, 'tile.png': tile}
    for p in list(places.values()) + props:
        wanted[f'{p["sprite"]}.png'] = p['img']
    for name, draw in GAME_PICTURES.items():               # (the games' menus show these, big)
        wanted[f'{name}.png'] = draw()
    for name, img in {**casinotables.pictures(), **casinogames.pictures()}.items():     # (the tables up close, downstairs and up, their chips, cards, dice and dealers)
        wanted[f'{name}.png'] = img
    for name, img in wanted.items():
        img.save(os.path.join(out_dir, name))
    for name in os.listdir(out_dir):                        # a picture nothing uses any more
        if name.endswith('.png') and name not in wanted:
            os.remove(os.path.join(out_dir, name))
    compose(ground, places, props, hero_sheet('teal'), shadow()).save(os.path.join(sheets, 'casino.png'), 3)

    lines = ['    "dir": "casino"', f'    "size": {_flat([W, H])}', f'    "core": {_flat(list(CORE))}', f'    "spawn": {_flat(list(SPAWN))}',
             f'    "cell": {CELL}', '    "ground": "ground"', '    "front": "front"', '    "tile": "tile"',
             '    "walk": [\n' + ',\n'.join(f'        {_flat(v)}' for v in rows) + '\n    ]',
             '    "places": {\n' + ',\n'.join(f'        {json.dumps(k)}: {_flat(_place(v))}' for k, v in places.items()) + '\n    }',
             '    "props": [\n' + ',\n'.join(f'        {_flat(_prop(v))}' for v in props) + '\n    ]']
    with open(os.path.join(root, 'js', 'data', 'casino.js'), 'w', encoding='utf-8', newline='\n') as f:
        f.write(HEADER + 'export const CASINO = {\n' + ',\n'.join(lines) + '\n};\n')
    return f'casino {W}x{H}: {len(places)} places, {len(props)} props, {reached} squares to walk on'


if __name__ == '__main__':
    here = os.path.dirname(os.path.abspath(__file__))
    root = os.path.dirname(os.path.dirname(here))
    sheets = os.path.join(root, 'build', 'sheets')
    os.makedirs(sheets, exist_ok=True)
    print(build(root, sheets))
