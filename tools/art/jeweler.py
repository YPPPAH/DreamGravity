"""The inside of the Plaza's jeweler: a room the player walks around in, read like the blacksmith.

One room seen from above and a little from the front: a back wall of deep teal wallpaper over dark panelling, lamps on it,
a parquet floor and a blue runner from the door. At the back on the left the polishing wheel, turning (gems are polished
there: js/ui/jeweler.js opens its panel); in the middle the jeweler behind a glass counter (pays and makes; puts the
bench-work picture up while making), out from the wall; right of it the crown on a little glass counter of its own (decoration
for now). On the floor six marble pedestals,
each with a piece of jewellery under its dome, in miniature, on what suits it: a ring on a cushion, a necklace on a velvet
bust, the bracelet round a velvet roll, the brooch on an easel, the earrings on a stand (tools/art/jewels.py draws them,
here at half size). By the door a velvet sofa and a tea table, a cabinet of gem drawers, a standing mirror, roses.
No menu: one walks up to a thing.

build() draws the pictures into assets/jeweler/, writes js/data/jeweler.js and a picture of the whole room into build/sheets/.
"""
import json
import math
import os
import sys

from px import Img, blend, lcg, load_png, text
from world import CELL, GOLD, GOLD_D, GOLD_L, WOOD, WOOD_D, WOOD_L, cast, crop, ell, fit, outline, paint, rect, shade, strip
from library import door
import casinoroom as R
import herodata
import jewels

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))

W, H = 352, 352
MID = W // 2
ROOM = (24, 24, 327, 335)
WALL = 6
BACK_TOP, BACK_FOOT = 28, 72
CORE = (ROOM[0], ROOM[1], ROOM[2] + 1, ROOM[3] + 1)
FLOOR = (36, 78, 316, 327)
SPAWN = (MID, ROOM[3] - 23)
DARK = '#100e18'

SHOW = (24, 26)                         # a holder on a counter, a piece on it: every one this size
COUNTER = (116, 30)                     # a glass counter: its top (glass over velvet), its front
COUNTERS = ((46, 196), (191, 196))      # where each counter stands: its left edge, its foot
HOLDER = {'ruby_ring': 'cushion', 'quartz_bracelet': 'roll', 'amber_amulet': 'bust', 'sapphire_pendant': 'bust',
          'emerald_brooch': 'easel', 'amethyst_studs': 'tree'}
CASES = (('quartz_bracelet', 66, 196), ('amber_amulet', 104, 196), ('emerald_brooch', 142, 196),       # (the middle of each, the counter's foot)
         ('amethyst_studs', 211, 196), ('sapphire_pendant', 249, 196), ('ruby_ring', 287, 196))
JEWELER = dict(hair='buns', hairc='white', skin='fair', top='waistcoat', pants='black', face='roundglasses', neck='pearls')
BENCH_AT, BENCH_SPOT = (MID - 32, 58), (MID, 144)   # (out from the wall: the jeweler stands on the floor)
CROWN_CASE = (44, 30)                   # the crown's own little glass counter, right of the jeweler: decoration for now
WHEEL_AT, WHEEL_SPOT = (44, 38), (82, 116)
STRIPS = {'bench': (4, 650), 'bench-work': (4, 260), 'wheel': (4, 120)}
TO = {'door': 'plaza'}
UNDER = {'door'}
DECOR = (('sofa', (44, 252)), ('teatable', (104, 264)),
         ('lamp', (32, 230)), ('lamp', (304, 230)))
MIRROR_AT = (226, 250)                  # the standing mirror: walked up to, the jewellery is put on there
CHEST_AT = (256, 248)                   # the chest of gem drawers: the same (the user's word: the mirror, and the chest too)
SITTING = (84, 284, 56, 16)             # the round rug under the sofa and the tea table (its middle, half its size)

PAPER, PAPER_B, PAPER_L = '#24504f', '#1e4544', '#2f6564'
PANEL, PANEL_L, PANEL_D = '#3a2418', '#5a3a26', '#24140c'
OAK, OAK_L, OAK_D = '#9a6a3c', '#b8844e', '#6e4626'
TOP, TOP_L, TOP_D = '#2a1c22', '#46323a', '#160c12'
RUG, RUG_L, RUG_D = '#24407a', '#3a5ca0', '#162a54'
CREAM, CREAM_L, CREAM_D = '#e6dcc4', '#fff6e0', '#b0a488'
MARBLE, MARBLE_L, MARBLE_D = '#d8d4dc', '#f4f2f6', '#a09cac'
IRON, IRON_L, IRON_D = '#4a5060', '#7a8298', '#2a2e3a'


# ------------------------------------------------------------------ the room
def land():
    """The floor and the walls: one full picture."""
    g = Img(W, H, DARK)
    x0, y0, x1, y1 = ROOM
    for y in range(BACK_FOOT + 1, y1 + 1):                                       # the floor: oak parquet, squares of planks
        for x in range(x0, x1 + 1):
            cx, cy = (x - x0) // 12, (y - BACK_FOOT - 1) // 12
            u, v = (x - x0) % 12, (y - BACK_FOOT - 1) % 12
            across = (cx + cy) % 2 == 0
            line = (v % 4 == 3) if across else (u % 4 == 3)
            c = OAK_D if line else (OAK if ((cx * 3 + cy + (v // 4 if across else u // 4)) % 3) else OAK_L)
            if u == 11 or v == 11:
                c = OAK_D
            g.put(x, y, c)
    rx0, rx1 = MID - 12, MID + 11                                                   # the runner from the door: blue, gold edged
    paint(g, rect(rx0, BACK_FOOT + 56, rx1, y1 - WALL), RUG)
    for x in (rx0, rx1):
        paint(g, rect(x, BACK_FOOT + 56, x, y1 - WALL), GOLD_D)
    for x in (rx0 + 2, rx1 - 2):
        paint(g, rect(x, BACK_FOOT + 56, x, y1 - WALL), GOLD)
    paint(g, rect(rx0, BACK_FOOT + 56, rx1, BACK_FOOT + 56), GOLD)
    for y in range(BACK_FOOT + 64, y1 - WALL, 12):                                 # a diamond pattern down it
        paint(g, {(MID + d, y + abs(d) - 3) for d in range(-3, 4)} | {(MID + d, y - abs(d) + 3) for d in range(-3, 4)}, RUG_L)
    cx, cy, rx, ry = SITTING                                                        # a round rug where one sits and waits
    for y in range(cy - ry - 1, cy + ry + 2):
        for x in range(cx - rx - 1, cx + rx + 2):
            d = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2
            if d <= 1:
                g.put(x, y, GOLD_D if d > .86 else GOLD if d > .78 else ('#7a2a3a' if (x // 4 + y // 3) % 2 else '#6a2232') if d > .4 else '#8a3a4a')
    for y in range(BACK_FOOT + 1, BACK_FOOT + 5):                                  # a soft shadow under the back wall
        for x in range(x0 + WALL, x1 - WALL + 1):
            if y < BACK_FOOT + 3 or (x + y) % 2 == 0:
                g.p[y][x] = blend(g.p[y][x], '#100c10', .35)

    # the back wall: teal wallpaper with a small pattern, dark panelling below, a gold rail between
    for y in range(BACK_TOP, BACK_FOOT + 1):
        for x in range(x0, x1 + 1):
            c = PAPER_B if x % 8 == 0 else PAPER
            if (x % 8 == 4) and (y - BACK_TOP) % 6 == 3:
                c = PAPER_L
            g.put(x, y, c)
    paint(g, rect(x0, BACK_FOOT - 14, x1, BACK_FOOT), PANEL)
    for x in range(x0 + 4, x1, 20):
        paint(g, rect(x, BACK_FOOT - 11, x + 15, BACK_FOOT - 3), PANEL_D)
        paint(g, rect(x + 1, BACK_FOOT - 10, x + 14, BACK_FOOT - 4), PANEL_L)
        paint(g, rect(x + 2, BACK_FOOT - 9, x + 13, BACK_FOOT - 5), PANEL)
    paint(g, rect(x0, BACK_FOOT - 15, x1, BACK_FOOT - 15), GOLD_L)
    paint(g, rect(x0, BACK_FOOT - 14, x1, BACK_FOOT - 14), GOLD_D)
    # lamps on the wall, their light on the paper
    for lx in (120, 250):
        for y in range(BACK_TOP, BACK_FOOT - 15):
            for x in range(lx - 16, lx + 17):
                d = ((x - lx) / 16) ** 2 + ((y - 40) / 12) ** 2
                if d < 1:
                    g.p[y][x] = blend(g.p[y][x], '#ffd890', .3 * (1 - d))
        paint(g, rect(lx - 1, 42, lx, 47), GOLD_D)
        paint(g, rect(lx - 3, 36, lx + 2, 41), '#fff0c0')
        paint(g, rect(lx - 3, 36, lx + 2, 36) | rect(lx - 3, 41, lx + 2, 41), GOLD)

    # the walls' tops
    for box in ((x0, y0, x1, BACK_TOP - 1), (x0, y0, x0 + WALL - 1, y1), (x1 - WALL + 1, y0, x1, y1), (x0, y1 - WALL + 1, x1, y1)):
        paint(g, rect(*box), TOP)
    paint(g, rect(x0, y0, x1, y0) | rect(x0, y0, x0, y1), TOP_L)
    paint(g, rect(x0 + WALL - 1, BACK_TOP, x0 + WALL - 1, y1 - WALL), TOP_D)
    paint(g, rect(x1 - WALL + 1, BACK_TOP, x1 - WALL + 1, y1 - WALL), TOP_L)
    paint(g, rect(x1, y0, x1, y1) | rect(x0, y1, x1, y1), TOP_D)
    paint(g, rect(x0 + WALL, y1 - WALL + 1, x1 - WALL, y1 - WALL + 1), TOP_L)
    paint(g, rect(x0, BACK_TOP - 1, x1, BACK_TOP - 1), GOLD_D)
    # the doorway
    d0, d1 = MID - 11, MID + 10
    paint(g, rect(d0, y1 - WALL + 1, d1, y1), '#e9d9a8')
    paint(g, rect(d0, y1 - WALL + 1, d0 + 1, y1) | rect(d1 - 1, y1 - WALL + 1, d1, y1), WOOD_D)
    for y in range(y1 + 1, y1 + 7):
        for x in range(d0 + 2 + (y - y1), d1 - 1 - (y - y1)):
            if y < y1 + 3 or (x + y) % 2 == 0:
                g.put(x, y, blend('#e9d9a8', DARK, (y - y1) / 8))
    return g, Img(W, H)


# ------------------------------------------------------------- what stands in it
def jeweler_frame(pose):
    """The jeweler behind the glass counter, facing us. `pose`: 'rest' / 'breathe', 'up' (a little hammer raised), 'tap'
    (on the piece, a glint), 'shine' (the piece held up, sparkling)."""
    out = Img(64, 48)
    who = Img(20, 30)
    who.paste(herodata.figure(**JEWELER, view='down'), 0, 1 if pose == 'breathe' else 0)
    out.paste(outline(who), 22, 2)
    tool = Img(64, 48)
    if pose == 'up':
        paint(tool, rect(39, 12, 39, 20), WOOD)
        paint(tool, rect(37, 10, 42, 12), GOLD_L)
    elif pose == 'tap':
        paint(tool, {(38 + k, 22 + k // 2) for k in range(6)}, WOOD)
        paint(tool, rect(43, 24, 46, 27), GOLD_L)
    elif pose == 'shine':
        paint(tool, ell(31.5, 13, 3, 3), GOLD)
        paint(tool, ell(31.5, 13, 1.5, 1.5), '#f0506a')
    out.paste(outline(tool), 0, 0)
    # the counter: a dark wood base, a glass top with velvet and trays of stones under it
    counter = Img(64, 48)
    shade(counter, rect(0, 28, 63, 47), PANEL, PANEL_L, PANEL_D)
    paint(counter, rect(2, 30, 61, 37), '#3a1c44')
    for k, gc in enumerate(('#f0506a', '#5a90f4', '#4ad884', '#aa7ef0', '#ffbe4a', '#e8e8f6', '#f0506a', '#5a90f4')):
        paint(counter, rect(5 + k * 7, 32 + k % 2, 6 + k * 7, 33 + k % 2), gc)
    paint(counter, rect(1, 28, 62, 29), '#c8e8f0')
    paint(counter, {(4 + k, 30 + k // 2) for k in range(6)} | {(40 + k, 30 + k // 2) for k in range(5)}, '#e8f6ff')
    paint(counter, rect(0, 38, 63, 38), GOLD)
    for x in range(6, 60, 13):
        paint(counter, rect(x, 41, x + 8, 45), PANEL_D)
    out.paste(outline(counter), 0, 0)
    if pose in ('tap', 'shine'):                                                     # the glint off the piece
        gx, gy = (46, 22) if pose == 'tap' else (32, 8)
        paint(out, {(gx, gy - 2), (gx, gy + 2), (gx - 2, gy), (gx + 2, gy)}, '#fff6c0')
        paint(out, {(gx, gy)}, '#ffffff')
    return out


def wheel_frame(i):
    """The polishing machine on a workbench: a motor in the middle, a cloth buff on each end of its spindle (seen edge on,
    turning: `i` of 4), a lamp with a lens over it, a tray of stones."""
    im = Img(56, 46)
    shade(im, rect(0, 26, 55, 31), WOOD, WOOD_L, WOOD_D)                           # the bench
    for x in (2, 49):
        shade(im, rect(x, 31, x + 4, 45), WOOD, WOOD_L, WOOD_D)
    paint(im, rect(4, 38, 51, 39), WOOD_D)
    shade(im, rect(22, 14, 35, 25), IRON, IRON_L, IRON_D)                         # the motor
    paint(im, rect(24, 24, 33, 25), IRON_D)
    paint(im, rect(11, 18, 46, 19), IRON_L)                                        # the spindle
    for cx in (11, 46):                                                            # the buffs: cloth discs, edge on
        shade(im, ell(cx, 18, 3, 8), '#e8e0d0', '#fffaf0', '#b0a898')
        for k in range(3):
            y = 11 + (k * 5 + i * 2) % 14
            paint(im, {(cx - 1, y), (cx, y)}, '#a8a090')
    paint(im, rect(38, 2, 39, 13), GOLD_D)                                         # the lamp's arm, its lens
    paint(im, rect(39, 2, 48, 3), GOLD_D)
    paint(im, ell(48, 6, 3, 2), '#bfe4f0')
    paint(im, ell(48, 6, 3, 2) - ell(48, 6, 2, 1), GOLD)
    paint(im, rect(1, 23, 8, 25), '#3a1c44')                                        # a tray of stones
    for k, c in enumerate(('#f0506a', '#5a90f4', '#4ad884')):
        paint(im, {(2 + k * 2, 23)}, c)
    if i % 2 == 0:                                                                  # sparks of polish off a buff
        paint(im, {(15, 22), (16, 24)}, '#ffffff')
    else:
        paint(im, {(15, 24), (17, 23)}, '#fff6c0')
    return outline(im)


GLASS = (214, 240, 255, 120)
SHINE = (255, 255, 255, 210)


def dome(im, cx, top, foot, rx):
    """A glass dome over a thing: a faint rim, a streak of light (see-through, not outlined)."""
    ry = foot - top
    for y in range(top, foot + 1):
        for x in range(round(cx - rx) - 1, round(cx + rx) + 2):
            d = ((x + .5 - cx) / rx) ** 2 + ((y + .5 - foot) / ry) ** 2
            if .82 < d <= 1 and not im.get(x, y)[3]:
                im.put(x, y, GLASS)
    for k in range(6):
        im.put(round(cx - rx * .55) + k // 3, top + 5 + k, SHINE)
    im.put(round(cx + rx * .45), top + 6, SHINE)


def pedestal_base(im, top=30):
    """A slim marble pedestal with a gold top, from `top` to the foot of the picture."""
    w, h = im.w, im.h
    cx = w // 2
    shade(im, rect(cx - 6, top + 4, cx + 5, h - 6), MARBLE, MARBLE_L, MARBLE_D)
    paint(im, {(cx - 3 + (y * 3) % 7, y) for y in range(top + 7, h - 8, 4)}, MARBLE_D)
    shade(im, rect(cx - 10, h - 6, cx + 9, h - 1), MARBLE, MARBLE_L, MARBLE_D)
    shade(im, rect(cx - 12, top, cx + 11, top + 3), GOLD, GOLD_L, GOLD_D)


V, VL, VD = '#2c2640', '#463e62', '#1a1428'           # the jeweler's dark velvet: the gold reads on it


def holder(kind):
    """What a piece sits on, on a counter (SHOW, its foot at the bottom): (picture, where the piece's middle goes)."""
    im = Img(*SHOW)
    paint(im, rect(6, 24, 17, 25), GOLD_D)                                          # a little gold foot
    if kind == 'cushion':
        shade(im, ell(11.5, 21, 8, 3.5), V, VL, VD)
        paint(im, {(4, 23), (19, 23)}, GOLD)
        return im, (12, 16)
    if kind == 'bust':
        shade(im, (ell(11.5, 22, 10, 7) & rect(0, 15, 23, 23)) | rect(9, 5, 14, 16) | ell(11.5, 5, 2.5, 1.5), V, VL, VD)
        return im, (12, 15)
    if kind == 'roll':
        shade(im, rect(4, 13, 19, 22), V, VL, VD)
        paint(im, ell(4, 17.5, 1.5, 4.5), VL)
        paint(im, ell(19, 17.5, 1.5, 4.5), VD)
        return im, (12, 16)
    if kind == 'easel':
        paint(im, {(7 + k // 4, 23 - k) for k in range(16)} | {(16 - k // 4, 23 - k) for k in range(16)}, GOLD_D)
        shade(im, rect(5, 4, 18, 17), V, VL, VD)
        return im, (12, 11)
    paint(im, rect(11, 3, 12, 23), GOLD_D)                                          # 'tree': a gold T, a velvet card on it
    paint(im, rect(4, 2, 19, 3), GOLD)
    shade(im, rect(5, 4, 18, 15), V, VL, VD)
    return im, (12, 10)


def show(item, mini=None):
    """A holder with, if it is not ordered, its piece (a miniature) on it."""
    top, (mx, my) = holder(HOLDER[item])
    im = outline(top)
    if mini is not None:
        ox, oy = mx - mini.w // 2, my - mini.h // 2
        for y in range(mini.h):
            for x in range(mini.w):
                X, Y = ox + x, oy + y
                if HOLDER[item] == 'bust' and Y < 15 and not 9 <= X <= 14:
                    continue                                    # (a chain above the shoulders is behind the neck)
                im.put(X, Y, mini.p[y][x])
    return im


def counter(w=COUNTER[0]):
    """A glass counter: its top, glass over dark velvet catching the light; its front, wood with gold, a window low in it."""
    h = COUNTER[1]
    im = Img(w, h)
    paint(im, rect(0, 0, w - 1, 10), V)                                             # the top
    for k in range(0, w, 23):
        paint(im, {(k + j, 1 + j // 2) for j in range(8)} | {(k + j + 2, 1 + j // 2) for j in range(5)}, '#5a5478')
    paint(im, rect(0, 0, w - 1, 0) | rect(0, 0, 0, 10) | rect(w - 1, 0, w - 1, 10), GOLD)
    shade(im, rect(0, 11, w - 1, h - 1), PANEL, PANEL_L, PANEL_D)                   # the front
    paint(im, rect(0, 11, w - 1, 11), GOLD_L)
    paint(im, rect(0, 12, w - 1, 12), GOLD_D)
    paint(im, rect(4, 15, w - 5, 22), '#3a3250')                                    # a window low in it
    paint(im, {(6 + k * 9, 16 + k % 3) for k in range(12)}, '#8a84a8')
    paint(im, rect(4, 15, w - 5, 15), '#c8e8f0')
    paint(im, rect(0, h - 3, w - 1, h - 3), GOLD)
    return outline(im)


def lamp():
    """A gold floor lamp with a cream shade, lit."""
    im = Img(16, 38)
    for y in range(0, 8):
        half = 3 + y * .6
        paint(im, rect(round(7.5 - half), y, round(7.5 + half), y), CREAM_L if y < 3 else CREAM)
    paint(im, rect(2, 8, 13, 8), CREAM_D)
    paint(im, rect(7, 9, 8, 35), GOLD)
    paint(im, rect(4, 35, 11, 37), GOLD_D)
    return outline(im)


def crown_case(crown):
    """The crown on a velvet cushion, on a little glass counter of its own (as the others, shorter): decoration for now."""
    w, h = CROWN_CASE
    top, (mx, my) = holder('cushion')
    im = Img(w, h + SHOW[1] - 7)
    im.paste(counter(w), 0, SHOW[1] - 7)
    im.paste(outline(top), (w - SHOW[0]) // 2, 0)
    im.paste(crown, (w - SHOW[0]) // 2 + mx - crown.w // 2, my - crown.h + 3)
    return im


def sofa():
    """A velvet loveseat, buttoned, on gold feet."""
    im = Img(54, 34)
    P, PL, PD = '#6a2a4a', '#8a4466', '#4a1a32'
    shade(im, rect(4, 2, 49, 18), P, PL, PD)
    shade(im, rect(0, 10, 7, 27) | rect(46, 10, 53, 27), P, PL, PD)
    shade(im, rect(6, 16, 47, 27), '#7a3456', '#9a5476', PD)
    paint(im, rect(26, 16, 27, 27), PD)
    for x in range(10, 46, 7):
        paint(im, {(x, 7), (x + 3, 12)}, GOLD_L)
    for x in (2, 51):
        paint(im, rect(x, 28, x + 1, 33), GOLD_D)
    return outline(im)


def teatable():
    """A small round table: a teapot, two cups, a vase with a rose."""
    im = Img(28, 32)
    shade(im, ell(13.5, 14, 13, 4.5), WOOD, WOOD_L, WOOD_D)
    paint(im, rect(12, 18, 15, 29) | rect(7, 29, 20, 31), WOOD_D)
    shade(im, ell(9, 9, 4, 3.5), CREAM, CREAM_L, CREAM_D)                    # the teapot
    paint(im, {(13, 8), (14, 7)}, CREAM_D)
    paint(im, rect(8, 5, 9, 5), GOLD)
    for x in (16, 21):
        paint(im, rect(x, 11, x + 2, 13), CREAM_L)
    paint(im, rect(24, 4, 25, 12), '#9ad0e0')                               # the vase, a rose in it
    paint(im, {(24, 3), (25, 2), (24, 2), (25, 3)}, '#d8304a')
    return outline(im)


def cabinet():
    """A cabinet of little drawers for gems, brass knobs, a tray of stones and a loupe on top."""
    im = Img(52, 46)
    shade(im, rect(1, 8, 50, 43), WOOD_D, WOOD, '#3a2414')
    for r in range(4):
        for c in range(4):
            x, y = 4 + c * 11, 11 + r * 8
            shade(im, rect(x, y, x + 9, y + 6), WOOD, WOOD_L, WOOD_D)
            paint(im, {(x + 4, y + 3), (x + 5, y + 3)}, GOLD_L)
    paint(im, rect(0, 6, 51, 8), GOLD_D)
    paint(im, rect(6, 3, 28, 6), '#3a1c44')                                 # a tray of stones
    for k, gc in enumerate(('#f0506a', '#5a90f4', '#4ad884', '#aa7ef0', '#ffbe4a', '#e8e8f6')):
        paint(im, {(8 + k * 3, 4 + k % 2)}, gc)
    paint(im, ell(38, 3, 3, 3) - ell(38, 3, 1.6, 1.6), GOLD)                  # a loupe
    paint(im, {(41, 5), (42, 6)}, GOLD_D)
    return outline(im)


def mirror():
    """A tall standing mirror in a gold frame."""
    im = Img(24, 48)
    paint(im, ell(11.5, 16, 10, 15), GOLD)
    paint(im, ell(11.5, 16, 8.5, 13.5), '#9ec8d8')
    paint(im, {(6 + k // 3, 8 + k) for k in range(10)}, '#e4f4fa')
    paint(im, {(15, 22), (16, 23), (16, 24)}, '#e4f4fa')
    paint(im, rect(11, 31, 12, 44), GOLD_D)
    paint(im, rect(4, 44, 19, 46), GOLD_D)
    return outline(im)


def roses():
    """A tall vase of roses on a stand."""
    im = Img(22, 44)
    shade(im, rect(6, 30, 15, 43), MARBLE, MARBLE_L, MARBLE_D)
    paint(im, rect(4, 28, 17, 30), GOLD)
    shade(im, ell(10.5, 22, 5, 7), '#2f6a8a', '#4a8aaa', '#1a4a62')
    for x, y in ((6, 8), (10, 5), (15, 8), (8, 12), (13, 12), (11, 9)):
        paint(im, {(x, y), (x + 1, y), (x, y + 1), (x + 1, y + 1)}, '#d8304a')
        paint(im, {(x, y)}, '#ff7a8a')
    paint(im, {(7, 14), (14, 14), (5, 11), (16, 11)}, '#2a8a4a')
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

    minis = miniatures()
    for cx, base in COUNTERS:
        prop('counter', counter(), (cx, base - COUNTER[1] + 1))
    for item, x, base in CASES:
        # the piece on its holder, standing on the counter's glass (drawn after the counter: its base is the counter's, +1)
        at = (x - SHOW[0] // 2, base - COUNTER[1] + 8 - SHOW[1])
        place(f'case_{item}', 'Display', f'show-{item}', show(item, minis[item]), at, (x, base + 10), whole=True, base=base + 1)
        places[f'case_{item}']['label'] = (x, at[1])
    crown = crown_case(minis['jewel_crown'])
    prop('crown-case', crown, (BENCH_AT[0] + 64 + 10, BENCH_AT[1] + 47 - crown.h + 1))
    place('bench', 'Jeweler', 'bench', strip([jeweler_frame(p) for p in ('rest', 'rest', 'breathe', 'breathe')]), BENCH_AT, BENCH_SPOT)
    places['bench']['label'] = (BENCH_AT[0] + 32, BENCH_AT[1])
    place('polish_wheel', 'Polishing wheel', 'wheel', strip([wheel_frame(i) for i in range(4)]), WHEEL_AT, WHEEL_SPOT)
    img, at = fit(mirror(), MIRROR_AT)
    place('jewel_mirror', 'Mirror', 'mirror', img, at, (at[0] + img.w // 2, at[1] + img.h + 8), whole=True)
    img, at = fit(cabinet(), CHEST_AT)
    place('jewel_chest', 'Jewellery chest', 'cabinet', img, at, (at[0] + img.w // 2, at[1] + img.h + 8), whole=True)
    place('door', 'Door', 'door', door(), (MID - 12, ROOM[3] - 18), (MID, ROOM[3] - 11), 'down')
    drawn = {'sofa': sofa(), 'teatable': teatable(), 'lamp': lamp()}
    for sprite, at in DECOR:
        img, at = fit(drawn[sprite], at)
        prop(sprite, img, at)
    return places, props


def miniatures():
    """Each piece in miniature: drawn by tools/art/jewels.py, halved before its outline (so a chain stays a thin line of gold);
    the crown too."""
    from world import halve
    out = {item: halve(fit(jewels.bare(item, raw=True))[0]) for item in HOLDER}
    out['jewel_crown'] = halve(fit(jewels.bare('jewel_crown', raw=True))[0])
    return out


def feet(places):
    """What may not be stepped on, as boxes (x0, y0, x1, y1) on the floor."""
    out = {'bench': (BENCH_AT[0] + 1, BENCH_AT[1] + 38, BENCH_AT[0] + 62, BENCH_AT[1] + 47),
           'chest': (places['jewel_chest']['at'][0] + 1, places['jewel_chest']['base'] - 5, places['jewel_chest']['at'][0] + places['jewel_chest']['size'][0] - 2, places['jewel_chest']['base']),
           'mirror': (places['jewel_mirror']['at'][0] + 3, places['jewel_mirror']['base'] - 3, places['jewel_mirror']['at'][0] + places['jewel_mirror']['size'][0] - 4, places['jewel_mirror']['base']),
           'wheel': (WHEEL_AT[0] + 1, WHEEL_AT[1] + 36, WHEEL_AT[0] + 54, WHEEL_AT[1] + 45)}
    return out


HEADER = """\
// The inside of the jeweler: a room of the Plaza the player walks around in. It is read like the blacksmith
// (js/data/smithy.js). A place "case_<id>" is a pedestal with a piece of jewellery on it (js/ui/jeweler.js puts up
// "show-<id>-empty" while it is ordered); "bench" the jeweler at the counter (pays, makes), "wheel" the polishing wheel.
//
// Written by tools/art/build.py (tools/art/jeweler.py), which also draws the pictures: change it there.
"""


def build(root, sheets):
    """Draws everything, writes js/data/jeweler.js, and returns one line saying what was made."""
    out_dir = os.path.join(root, 'assets', 'jeweler')
    os.makedirs(out_dir, exist_ok=True)
    places, props = scene()
    rows = R.walk_rows(props, feet(places), FLOOR, (W, H))
    ground, front = land()
    for p in list(places.values()) + props:
        if p['sprite'] == 'door':
            continue
        cast(ground, p['at'][0] + p['size'][0] / 2, p['base'] + .5, p['size'][0] / 2 + 1, 2.4, .3)
    if not ground.opaque() or (ground.w, ground.h) != (W, H):
        sys.exit('jeweler: the floor must be a full picture with no holes')
    reached = R.check_layout(rows, places, SPAWN, CORE, UNDER, 'jeweler')
    wanted = {'ground.png': ground, 'front.png': front, 'tile.png': Img(32, 32, DARK),
              'bench-work.png': strip([jeweler_frame(p) for p in ('up', 'tap', 'up', 'shine')])}
    for item in HOLDER:                                                 # a pedestal whose piece is ordered (js/ui/jeweler.js)
        wanted[f'show-{item}-empty.png'] = show(item)
    for p in list(places.values()) + props:
        wanted[f'{p["sprite"]}.png'] = p['img']
    for name, img in wanted.items():
        img.save(os.path.join(out_dir, name))
    for name in os.listdir(out_dir):
        if name.endswith('.png') and name not in wanted:
            os.remove(os.path.join(out_dir, name))

    out = ground.copy()
    who = outline(herodata.figure(hair='pony', hairc='ginger', top='cream'))
    todo = [(p['base'], i, crop(p['img'], 0, 0, p['size'][0] - 1, p['size'][1] - 1), p['at']) for i, p in enumerate(list(places.values()) + props)]
    todo.append((SPAWN[1], 99, who, (SPAWN[0] - 10, SPAWN[1] - 27)))
    for _, _, img, at in sorted(todo, key=lambda t: t[:2]):
        for y in range(img.h):
            for x in range(img.w):
                c = img.p[y][x]
                if c[3] == 255:
                    out.put(at[0] + x, at[1] + y, c)
                elif c[3]:
                    out.put(at[0] + x, at[1] + y, blend(out.get(at[0] + x, at[1] + y), c, c[3] / 255))
    out.save(os.path.join(sheets, 'jeweler.png'), 3)

    flat = R._flat
    lines = ['    "dir": "jeweler"', f'    "size": {flat([W, H])}', f'    "core": {flat(list(CORE))}', f'    "spawn": {flat(list(SPAWN))}',
             f'    "cell": {CELL}', '    "ground": "ground"', '    "front": "front"', '    "tile": "tile"',
             '    "walk": [\n' + ',\n'.join(f'        {flat(v)}' for v in rows) + '\n    ]',
             '    "places": {\n' + ',\n'.join(f'        {json.dumps(k)}: {flat(R._place(v))}' for k, v in places.items()) + '\n    }',
             '    "props": [\n' + ',\n'.join(f'        {flat(R._prop(v))}' for v in props) + '\n    ]']
    with open(os.path.join(root, 'js', 'data', 'jeweler.js'), 'w', encoding='utf-8', newline='\n') as f:
        f.write(HEADER + 'export const JEWELER = {\n' + ',\n'.join(lines) + '\n};\n')
    return f'jeweler {W}x{H}: {len(places)} places, {len(props)} props, {reached} squares to walk on'


if __name__ == '__main__':
    sheets = os.path.join(ROOT, 'build', 'sheets')
    os.makedirs(sheets, exist_ok=True)
    print(build(ROOT, sheets))
