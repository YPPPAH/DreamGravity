"""The inside of the Plaza's town hall: a room the player walks around in, read like the jeweler (tools/art/jeweler.py).

The owner's idea (2026-12-30): once the town hall stands, the town's projects are given inside it, not on lots around
town: "inside the th we could do a board where multiple projects are posted and when one is fulfilled it drops in the
game". One room seen from above and a little from the front, dressed as the hall outside (tools/art/townlot.py): a cream
back wall between grey stone pilasters, tall blue windows, the town's clock over the clerk's desk with a red banner
either side, oak panelling below; a floor of cream and grey marble squares, a red runner from the door.

At the back the clerk behind the desk, writing in the town's book (decoration), a lamp either side. Out in front of the
desk the project board on its legs: up to three posters pinned on it ("town", "town2", "town3": js/ui/town.js puts up
each project posted, js/game/town.js townPosted), each the project's building as its plan, rising with each mark
(bronze, silver, gold) as the Plaza's lot did, the three medals at its foot; a place with no project shows only its pin.
Left, the bingo board on its legs ("bingo": the week's card, js/ui/bingo.js); right, the town's archive. Benches either
side for those who wait, plants. No menu: one walks up to a thing.

build() draws the pictures into assets/townhall/, writes js/data/townhall.js and a picture of the whole room into
build/sheets/.
"""
import json
import os
import sys

from px import Img, blend, load_png
from world import CELL, GOLD, GOLD_D, GOLD_L, WOOD, WOOD_D, WOOD_DD, WOOD_L, cast, crop, ell, fit, halve, outline, paint, rect, shade, strip
from library import door
import casinoroom as R
import herodata

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))

W, H = 352, 320
MID = W // 2
ROOM = (24, 24, 327, 303)
WALL = 6
BACK_TOP, BACK_FOOT = 28, 84
CORE = (ROOM[0], ROOM[1], ROOM[2] + 1, ROOM[3] + 1)
FLOOR = (36, 90, 316, 295)
SPAWN = (MID, ROOM[3] - 23)
DARK = '#100e18'

CLERK = dict(hair='short', hairc='ash', skin='tan', top='waistcoat', pants='black', face='roundglasses', hat='bowler')
DESK_AT = (MID - 48, 56)                # the clerk's desk, against the back wall (a prop: the clerk behind it)
POSTER = (40, 56)                       # a poster on the project board
GAP = 6                                 # between two posters, and at the board's ends
BOARD_W = 3 * POSTER[0] + 4 * GAP        # the project board, out in front of the desk
BOARD_AT = (MID - BOARD_W // 2, 108)
BOARD_H = 86
POSTS = ('town', 'town2', 'town3')      # its three places, left to right
SLOTS = [(BOARD_AT[0] + GAP + k * (POSTER[0] + GAP), BOARD_AT[1] + 11) for k in range(3)]
SPOT_Y = BOARD_AT[1] + 98               # where one stands to read a poster
BINGO_AT, BINGO_SPOT = (40, 100), (68, 172)             # the bingo board on its legs, left
STRIPS = {'desk': (4, 700)}
TO = {'door': 'plaza'}
UNDER = {'door'}
BENCHES = ((46, 222), (46, 260), (254, 222), (254, 260))
PLANTS = ((36, 270), (300, 270))
LAMPS = ((108, 62), (228, 62))
ARCHIVE_AT = (258, 94)                  # the town's archive, right: a glass-fronted cabinet of ledgers and plans
STAGES = 3                              # a poster's stages after the plan: one a mark

# the hall's own colours, as outside (tools/art/townbuilt.py)
CREAM, CREAM_L, CREAM_D = '#f1e2c0', '#fff4dc', '#d6c298'
PIL, PIL_L, PIL_D = '#a8a8b8', '#cacad6', '#7a7a8c'
RED, RED_L, RED_D = '#b8442e', '#d8664a', '#8a3222'
GLASS, GLASS_L, GLASS_D = '#3a6aa8', '#8ab8e8', '#24487a'
MARB, MARB_L, MARB_G, MARB_GD = '#ece2cc', '#f8f0de', '#a8a4b4', '#8c8898'
OAK, OAK_L, OAK_D = '#9a6a3c', '#b8844e', '#6e4626'
TOP, TOP_L, TOP_D = '#3a2a22', '#56402e', '#1e140e'
PLAN, PLAN_L, PLAN_D = '#2a4a78', '#a8c8f0', '#1c355a'
PAPER, PAPER_D = '#f6eed8', '#d8ccae'


# ------------------------------------------------------------------ the room
def land():
    """The floor and the walls: one full picture."""
    g = Img(W, H, DARK)
    x0, y0, x1, y1 = ROOM
    for y in range(BACK_FOOT + 1, y1 + 1):                                       # the floor: marble squares, cream and grey
        for x in range(x0, x1 + 1):
            cx, cy = (x - x0) // 16, (y - BACK_FOOT - 1) // 16
            u, v = (x - x0) % 16, (y - BACK_FOOT - 1) % 16
            grey = (cx + cy) % 2 == 1
            c = (MARB_G if grey else MARB)
            if (u == 0 or v == 0):
                c = MARB_GD if grey else '#d6ccb4'
            elif (u == 1 or v == 1) and not grey:
                c = MARB_L
            elif grey and (u * 3 + v * 5 + cx) % 23 == 0:                        # a vein in the grey
                c = '#9894a4'
            g.put(x, y, c)
    for lx in (84, 268):                                                         # the windows' light on the floor
        for y in range(BACK_FOOT + 1, BACK_FOOT + 58):
            k = (y - BACK_FOOT) / 58
            for x in range(round(lx - 12 + k * 10), round(lx + 12 + k * 10)):
                if (x + y) % 2 == 0 or k < .7:
                    g.p[y][x] = blend(g.p[y][x], '#fff6dc', .22 * (1 - k))
    rx0, rx1 = MID - 14, MID + 13                                                # the red runner from the door to the board
    paint(g, rect(rx0, SPOT_Y - 6, rx1, y1 - WALL), RED)
    for x in (rx0, rx1):
        paint(g, rect(x, SPOT_Y - 6, x, y1 - WALL), GOLD_D)
    for x in (rx0 + 2, rx1 - 2):
        paint(g, rect(x, SPOT_Y - 6, x, y1 - WALL), GOLD)
    paint(g, rect(rx0, SPOT_Y - 6, rx1, SPOT_Y - 6), GOLD)
    for y in range(SPOT_Y + 4, y1 - WALL, 14):                                     # little gold keys down it
        paint(g, rect(MID - 3, y, MID + 2, y) | rect(MID - 1, y - 2, MID, y + 2), RED_L)
    for y in range(BACK_FOOT + 1, BACK_FOOT + 5):                                  # a soft shadow under the back wall
        for x in range(x0 + WALL, x1 - WALL + 1):
            if y < BACK_FOOT + 3 or (x + y) % 2 == 0:
                g.p[y][x] = blend(g.p[y][x], '#100c10', .3)

    # the back wall: cream plaster, oak panelling below a gold rail, grey stone pilasters
    for y in range(BACK_TOP, BACK_FOOT + 1):
        for x in range(x0, x1 + 1):
            g.put(x, y, CREAM_D if (y - BACK_TOP) % 9 == 8 and (x // 3) % 7 == 0 else CREAM)
    paint(g, rect(x0, BACK_TOP, x1, BACK_TOP + 1), CREAM_L)
    paint(g, rect(x0, BACK_FOOT - 14, x1, BACK_FOOT), OAK_D)
    for x in range(x0 + 3, x1 - 12, 18):
        paint(g, rect(x, BACK_FOOT - 11, x + 14, BACK_FOOT - 3), OAK)
        paint(g, rect(x, BACK_FOOT - 11, x + 14, BACK_FOOT - 11) | rect(x, BACK_FOOT - 11, x, BACK_FOOT - 3), OAK_L)
    paint(g, rect(x0, BACK_FOOT - 15, x1, BACK_FOOT - 15), GOLD_L)
    paint(g, rect(x0, BACK_FOOT - 14, x1, BACK_FOOT - 14), GOLD_D)
    for wx in (84, 268):                                                           # two tall arched windows, blue glass
        win = rect(wx - 11, BACK_TOP + 12, wx + 10, BACK_FOOT - 19) | ell(wx - .5, BACK_TOP + 12, 11, 8)
        win = {(x, y) for x, y in win if y >= BACK_TOP + 4}
        paint(g, {(x, y) for x, y in rect(wx - 13, BACK_TOP + 2, wx + 12, BACK_FOOT - 17) if any((x + dx, y + dy) in win for dx in (-2, -1, 0, 1, 2) for dy in (-2, -1, 0, 1, 2))}, PIL_D)
        paint(g, {(x, y) for x, y in rect(wx - 13, BACK_TOP + 2, wx + 12, BACK_FOOT - 17) if any((x + dx, y + dy) in win for dx in (-1, 0, 1) for dy in (-1, 0, 1))}, PIL_L)
        shade(g, win, GLASS, GLASS_L, GLASS_D, 2, 1)
        paint(g, {(wx - 7 + k // 2, BACK_TOP + 14 + k) for k in range(14)} | {(wx - 6 + k // 2, BACK_TOP + 14 + k) for k in range(10)}, '#6a98d0')
        paint(g, rect(wx - 1, BACK_TOP + 5, wx, BACK_FOOT - 19) | rect(wx - 11, BACK_TOP + 26, wx + 10, BACK_TOP + 27), '#f4f0e6')
        paint(g, rect(wx - 13, BACK_FOOT - 18, wx + 12, BACK_FOOT - 17), PIL_L)    # the sill
        paint(g, rect(wx - 13, BACK_FOOT - 16, wx + 12, BACK_FOOT - 16), PIL_D)
    for px_ in (40, 128, 216, 304):                                               # the pilasters, a capital on each
        paint(g, rect(px_ - 4, BACK_TOP, px_ + 3, BACK_FOOT - 16), PIL)
        paint(g, rect(px_ - 4, BACK_TOP, px_ - 3, BACK_FOOT - 16), PIL_L)
        paint(g, rect(px_ + 2, BACK_TOP, px_ + 3, BACK_FOOT - 16), PIL_D)
        for y in range(BACK_TOP + 8, BACK_FOOT - 16, 8):
            paint(g, rect(px_ - 4, y, px_ + 3, y), PIL_D)
        paint(g, rect(px_ - 6, BACK_TOP + 2, px_ + 5, BACK_TOP + 4), PIL_L)
        paint(g, rect(px_ - 6, BACK_TOP + 5, px_ + 5, BACK_TOP + 5), PIL_D)
    # the town's clock over the desk, a red banner with the gold house either side
    cx, cy = MID - .5, BACK_TOP + 15
    paint(g, ell(cx, cy, 11), GOLD_D)
    paint(g, ell(cx, cy, 10), GOLD)
    paint(g, ell(cx, cy, 8), '#fbf6e8')
    for k in range(12):
        import math
        a = k * math.pi / 6
        g.put(round(cx + math.sin(a) * 6.5), round(cy - math.cos(a) * 6.5), '#3a2a22')
    paint(g, rect(MID - 1, round(cy) - 5, MID - 1, round(cy)) | rect(MID - 1, round(cy), MID + 3, round(cy)), '#3a2a22')
    paint(g, {(MID - 1, round(cy))}, RED)
    for bx in (MID - 34, MID + 24):
        paint(g, rect(bx - 2, BACK_TOP + 3, bx + 11, BACK_TOP + 4), GOLD_D)          # the rod
        ban = rect(bx, BACK_TOP + 5, bx + 9, BACK_TOP + 36) | {(bx + k, BACK_TOP + 37 + min(k, 9 - k)) for k in range(10) if min(k, 9 - k) < 4}
        shade(g, ban, RED, RED_L, RED_D)
        paint(g, rect(bx, BACK_TOP + 5, bx + 9, BACK_TOP + 6), GOLD)
        paint(g, rect(bx + 2, BACK_TOP + 15, bx + 7, BACK_TOP + 20) | {(bx + 3, BACK_TOP + 14), (bx + 6, BACK_TOP + 14), (bx + 4, BACK_TOP + 13), (bx + 5, BACK_TOP + 13), (bx + 4, BACK_TOP + 12), (bx + 5, BACK_TOP + 12)}, GOLD)
        paint(g, rect(bx + 4, BACK_TOP + 18, bx + 5, BACK_TOP + 20), RED_D)            # the house's door
        paint(g, rect(bx + 1, BACK_TOP + 26, bx + 8, BACK_TOP + 26), GOLD_D)
    for sx in (156, 196):                                                          # sconces, their light on the wall
        for y in range(BACK_TOP, BACK_FOOT - 15):
            for x in range(sx - 12, sx + 13):
                d = ((x - sx) / 12) ** 2 + ((y - BACK_TOP - 34) / 10) ** 2
                if d < 1:
                    g.p[y][x] = blend(g.p[y][x], '#ffe0a0', .28 * (1 - d))
        paint(g, rect(sx - 1, BACK_TOP + 36, sx, BACK_TOP + 40), GOLD_D)
        paint(g, rect(sx - 2, BACK_TOP + 31, sx + 1, BACK_TOP + 35), '#fff0c0')
        paint(g, rect(sx - 2, BACK_TOP + 31, sx + 1, BACK_TOP + 31), GOLD)

    # the walls' tops
    for box in ((x0, y0, x1, BACK_TOP - 1), (x0, y0, x0 + WALL - 1, y1), (x1 - WALL + 1, y0, x1, y1), (x0, y1 - WALL + 1, x1, y1)):
        paint(g, rect(*box), TOP)
    paint(g, rect(x0, y0, x1, y0) | rect(x0, y0, x0, y1), TOP_L)
    paint(g, rect(x0 + WALL - 1, BACK_TOP, x0 + WALL - 1, y1 - WALL), TOP_D)
    paint(g, rect(x1 - WALL + 1, BACK_TOP, x1 - WALL + 1, y1 - WALL), TOP_L)
    paint(g, rect(x1, y0, x1, y1) | rect(x0, y1, x1, y1), TOP_D)
    paint(g, rect(x0 + WALL, y1 - WALL + 1, x1 - WALL, y1 - WALL + 1), TOP_L)
    paint(g, rect(x0, BACK_TOP - 1, x1, BACK_TOP - 1), RED_D)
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
def desk_frame(pose):
    """The clerk behind the desk, facing us: `pose` 'rest' / 'breathe', 'write' (the quill down on the book), 'look' (it
    raised, the book read over)."""
    out = Img(96, 54)
    who = Img(20, 30)
    who.paste(herodata.figure(**CLERK, view='down'), 0, 1 if pose == 'breathe' else 0)
    out.paste(outline(who), 38, 0)
    d = Img(96, 44)
    shade(d, rect(0, 18, 95, 25), OAK_L, '#d0a068', OAK)                          # the top: oak, a green leather inset
    paint(d, rect(4, 19, 91, 24), '#3a6a3c')
    paint(d, rect(4, 19, 91, 19), '#4e8650')
    shade(d, rect(0, 26, 95, 43), OAK, OAK_L, OAK_D)                               # the front: three panels
    paint(d, rect(0, 26, 95, 26), GOLD_D)
    for x in (4, 35, 66):
        paint(d, rect(x, 29, x + 25, 40), OAK_D)
        paint(d, rect(x + 1, 30, x + 24, 39), OAK)
        paint(d, rect(x + 1, 30, x + 24, 30), OAK_L)
    paint(d, rect(44, 32, 51, 37), GOLD_D)                                         # the town's house on the middle one
    paint(d, rect(45, 33, 50, 37) | {(46, 31), (47, 30), (48, 30), (49, 31)}, GOLD)
    paint(d, rect(47, 35, 48, 37), GOLD_D)
    out.paste(outline(d), 0, 10)
    t = Img(96, 44)
    paint(t, rect(34, 16, 61, 22), PAPER)                                          # the town's book, open
    paint(t, rect(34, 16, 61, 16) | rect(47, 16, 48, 22), PAPER_D)
    for y in (18, 20):
        paint(t, rect(36, y, 45, y) | rect(50, y, 59, y), '#9a9080')
    paint(t, rect(34, 22, 61, 22), RED_D)
    paint(t, rect(68, 17, 72, 21), '#2a2a3a')                                       # the inkwell
    paint(t, rect(69, 16, 71, 16), '#4a4a5a')
    paint(t, rect(10, 16, 22, 21), PAPER)                                          # papers, a stamp
    paint(t, rect(11, 14, 21, 15), PAPER_D)
    paint(t, rect(13, 17, 20, 17) | rect(13, 19, 18, 19), '#9a9080')
    paint(t, rect(25, 14, 27, 19), WOOD_D)
    paint(t, rect(24, 19, 28, 21), RED)
    paint(t, ell(82.5, 19, 3, 2), GOLD)                                            # the bell
    paint(t, rect(82, 15, 83, 16), GOLD_D)
    paint(t, rect(79, 21, 86, 21), GOLD_D)
    if pose == 'write':                                                            # the quill: down on the page, or raised
        paint(t, {(52 + k, 19 - k) for k in range(7)}, '#f4f0e6')
        paint(t, {(53 + k, 19 - k) for k in range(5)}, '#d8d0c0')
    else:
        paint(t, {(70 + k // 2, 15 - k) for k in range(8)}, '#f4f0e6')
        paint(t, {(71 + k // 2, 15 - k) for k in range(6)}, '#d8d0c0')
    out.paste(outline(t), 0, 10)
    return out


def building_small(project):
    """The project's building (as it stands built, tools/art/townbuilt.py, without its shadow) at half size, or a quarter
    if that is still too big for a poster's frame."""
    sys.path.insert(0, HERE)
    import townbuilt
    small = halve(townbuilt.building(project)[0])
    while small.w > POSTER[0] - 8 or small.h > 38:
        small = halve(small)
    return small


def poster(project=None, stage=0):
    """A poster on the project board, POSTER: cream paper pinned at the top, the project's building in a frame and the
    marks' three medals under it. `stage` 0: the building as its plan, white lines on blue; 1 and 2: rising (a third, two
    thirds) in colour from its foot, the rest still the plan, poles either side; 3: whole, on a sky, a gold star. With
    no project: the board's cork where a poster hung, only its pin left."""
    w, h = POSTER
    im = Img(w, h)
    if project is None:
        paint(im, rect(3, 3, w - 4, h - 3), '#d4a870')                              # the cork kept paler there
        for k in range(14):
            im.put(5 + (k * 13) % (w - 10), 6 + (k * 7) % (h - 12), '#c89a62')
        paint(im, {(w // 2 - 1, 2), (w // 2, 2)}, RED_L)                           # the pin left
        paint(im, {(w // 2 - 1, 3), (w // 2, 3)}, RED_D)
        return im
    paper = Img(w, h)
    shade(paper, rect(1, 2, w - 2, h - 2), PAPER, '#fffaf0', PAPER_D)
    paint(paper, {(w - 2, 2), (1, h - 2)}, (0, 0, 0, 0))                           # a corner curled
    fx0, fy0, fx1, fy1 = 4, 6, w - 5, 45                                           # the picture's frame
    sky = stage >= STAGES
    paint(paper, rect(fx0, fy0, fx1, fy1), '#a8d4ee' if sky else PLAN)
    if sky:
        paint(paper, rect(fx0, fy1 - 3, fx1, fy1), '#8aa86a')
        paint(paper, rect(fx0, fy1 - 3, fx1, fy1 - 3), '#a8c47e')
    else:
        for x in range(fx0 + 3, fx1, 5):                                           # the plan's squares
            paint(paper, rect(x, fy0, x, fy1), '#33578a')
        for y in range(fy0 + 3, fy1, 5):
            paint(paper, rect(fx0, y, fx1, y), '#33578a')
    small = building_small(project)
    left, foot = (w - small.w) // 2, fy1 - (3 if sky else 1)
    keep = small.h if stage >= STAGES else round(small.h * stage / STAGES)
    cut = small.h - keep                                                           # the rows above it are not built yet
    solid = {(x, y) for y in range(small.h) for x in range(small.w) if small.p[y][x][3]}
    for x, y in solid:
        px_, py_ = left + x, foot - small.h + 1 + y
        if not (fx0 <= px_ <= fx1 and fy0 <= py_ <= fy1):
            continue
        if y >= cut:
            paper.put(px_, py_, small.p[y][x])
        elif any((x + dx, y + dy) not in solid for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))):
            paper.put(px_, py_, '#e8f4ff')                                         # its outline in white lines
        elif (x + y) % 4 == 0:
            paper.put(px_, py_, PLAN_L)
    if 0 < stage < STAGES:                                                          # poles either side, a plank across
        top = max(fy0, foot - keep - 2)
        for x in (left - 2, left + small.w + 1):
            if fx0 <= x <= fx1:
                paint(paper, rect(x, top, x, foot), WOOD_L)
        paint(paper, rect(max(fx0, left - 3), top, min(fx1, left + small.w + 2), top), WOOD)
    if sky:                                                                        # built: a gold star in the corner
        star = {(fx1 - 4, fy0 + 1), (fx1 - 5, fy0 + 2), (fx1 - 4, fy0 + 2), (fx1 - 3, fy0 + 2), (fx1 - 6, fy0 + 3), (fx1 - 5, fy0 + 3),
                (fx1 - 4, fy0 + 3), (fx1 - 3, fy0 + 3), (fx1 - 2, fy0 + 3), (fx1 - 5, fy0 + 4), (fx1 - 3, fy0 + 4), (fx1 - 6, fy0 + 5), (fx1 - 2, fy0 + 5)}
        paint(paper, star, GOLD_L)
    paint(paper, rect(fx0 - 1, fy0 - 1, fx1 + 1, fy0 - 1) | rect(fx0 - 1, fy1 + 1, fx1 + 1, fy1 + 1)
          | rect(fx0 - 1, fy0, fx0 - 1, fy1) | rect(fx1 + 1, fy0, fx1 + 1, fy1), OAK_D)
    for k, (c, l, d) in enumerate(MEDAL_COLOURS):                                  # the marks: struck when reached
        cx = w // 2 - 10 + k * 10
        if k < stage:
            paint(paper, ell(cx, 50, 3.2), d)
            paint(paper, ell(cx, 50, 2.4), c)
            paint(paper, {(cx - 1, 49)}, l)
        else:
            paint(paper, ell(cx, 50, 3.2) - ell(cx, 50, 2.2), '#bcb096')
    im.paste(outline(paper), 0, 0)
    paint(im, {(w // 2 - 1, 1), (w // 2, 1), (w // 2 - 1, 2), (w // 2, 2)}, RED)      # the pin
    paint(im, {(w // 2 - 1, 1)}, RED_L)
    return im


MEDAL_COLOURS = (('#c07a3a', '#e8a868', '#7a4418'), ('#c8d0e0', '#f4f8ff', '#7a8298'), (GOLD, GOLD_L, GOLD_D))      # (as tools/art/townlot.py MEDALS)


def project_board():
    """The project board on two legs, BOARD_W wide: an oak frame round a cork board, a header plank with the town's gold
    house in a red shield, its posters pinned on by the page (the places "town", "town2", "town3")."""
    w = BOARD_W
    im = Img(w, BOARD_H)
    for x in (12, w - 15):                                                         # the legs
        paint(im, rect(x, 60, x + 2, BOARD_H - 1), OAK_D)
        paint(im, rect(x, 60, x, BOARD_H - 1), OAK)
        paint(im, rect(x - 2, BOARD_H - 2, x + 4, BOARD_H - 1), OAK_D)
    shade(im, rect(0, 6, w - 1, 72), OAK, OAK_L, OAK_D)                          # the frame
    paint(im, rect(3, 10, w - 4, 69), '#c89a62')                                  # the cork
    for k in range(140):
        im.put(4 + (k * 37) % (w - 8), 11 + (k * 17) % 58, '#b0844e')
    paint(im, rect(3, 10, w - 4, 10), '#a87a46')
    shade(im, rect(6, 0, w - 7, 7), OAK_L, '#d0a068', OAK)                         # the header plank, a shield on it
    paint(im, rect(6, 7, w - 7, 7), OAK_D)
    sh = rect(w // 2 - 7, 0, w // 2 + 6, 9) | {(w // 2 - 7 + k, 10 + k // 3) for k in range(7)} | {(w // 2 + 6 - k, 10 + k // 3) for k in range(7)} | rect(w // 2 - 4, 10, w // 2 + 3, 11) | rect(w // 2 - 2, 12, w // 2 + 1, 12)
    shade(im, sh, RED, RED_L, RED_D)
    house = rect(w // 2 - 3, 4, w // 2 + 2, 8) | {(w // 2 - 2, 3), (w // 2 + 1, 3), (w // 2 - 1, 2), (w // 2, 2)}
    paint(im, house, GOLD)
    paint(im, rect(w // 2 - 1, 6, w // 2, 8), RED_D)
    for x in (10, w - 13):                                                         # brass studs at the header's ends
        paint(im, rect(x, 2, x + 1, 3), GOLD_L)
    return outline(im)


def bingo_board():
    """The bingo board on two legs: a cork board, the week's card pinned on it (a red head, 4 x 4 squares, some stamped)."""
    im = Img(56, 62)
    for x in (8, 46):
        paint(im, rect(x, 34, x + 2, 61), OAK_D)
        paint(im, rect(x, 34, x, 61), OAK)
    shade(im, rect(0, 0, 55, 41), OAK, OAK_L, OAK_D)
    paint(im, rect(3, 3, 52, 38), '#c89a62')
    for k in range(40):                                                            # the cork's grain
        im.put(4 + (k * 17) % 48, 4 + (k * 11) % 34, '#b0844e')
    paint(im, rect(13, 5, 42, 36), PAPER)                                         # the card
    paint(im, rect(13, 5, 42, 10), RED)
    paint(im, rect(13, 5, 42, 5), RED_L)
    for k in range(5):
        paint(im, rect(16 + k * 5, 7, 18 + k * 5, 8), '#fff4dc')
    stamped = {0, 3, 5, 6, 10, 12, 15}
    for r in range(4):
        for c in range(4):
            x, y = 15 + c * 7, 12 + r * 6
            paint(im, rect(x, y, x + 5, y + 4), PAPER_D)
            paint(im, rect(x + 1, y + 1, x + 4, y + 3), '#fffaf0')
            if r * 4 + c in stamped:
                paint(im, ell(x + 2.5, y + 2, 2, 1.6), '#3a8a4a')
    paint(im, {(27, 4), (28, 4)}, GOLD_L)                                          # a pin
    paint(im, rect(4, 14, 10, 22), '#f4e08a')                                      # notes pinned either side
    paint(im, rect(45, 18, 51, 27), '#a8d0f0')
    paint(im, rect(5, 16, 9, 16) | rect(5, 18, 8, 18) | rect(46, 20, 50, 20) | rect(46, 22, 49, 22), '#8a8070')
    return outline(im)


def archive():
    """The town's archive: a tall oak cabinet, glass doors over shelves of ledgers and rolled plans, a globe on top."""
    im = Img(54, 64)
    shade(im, ell(27, 6, 5, 5), '#4a8ac8', '#7ab0e0', '#2a5a90')                    # the globe on its stand
    paint(im, {(25, 4), (26, 4), (27, 5), (29, 6), (24, 7), (25, 8)}, '#5aa04a')
    paint(im, rect(26, 11, 27, 12) | rect(23, 13, 30, 13), GOLD_D)
    shade(im, rect(2, 14, 51, 63), OAK, OAK_L, OAK_D)
    paint(im, rect(0, 14, 53, 16), OAK_D)
    paint(im, rect(0, 14, 53, 14), OAK_L)
    for x0 in (5, 28):                                                             # two glass doors, shelves behind
        paint(im, rect(x0, 19, x0 + 20, 54), '#3a2a22')
        for k, y in enumerate((27, 38, 49)):
            paint(im, rect(x0, y + 1, x0 + 20, y + 1), OAK_D)
            for b in range(6):                                                     # ledgers, plans rolled up
                bx = x0 + 1 + b * 3 + (k % 2)
                if (b + k + x0) % 5 == 4:
                    paint(im, rect(bx, y - 2, bx + 2, y), '#e8dcc0')
                    paint(im, {(bx + 1, y - 1)}, '#a89c80')
                else:
                    c = (RED, '#3a6a3c', '#2a4a78', OAK_L, '#6a4a7a')[(b * 3 + k + x0) % 5]
                    paint(im, rect(bx, y - 7 + (b % 2), bx + 1, y), c)
        paint(im, {(x0 + 2 + k // 2, 21 + k) for k in range(12)}, '#8a9ab0')
        paint(im, rect(x0, 19, x0 + 20, 19) | rect(x0, 19, x0, 54), OAK_L)
    paint(im, rect(25, 33, 26, 37), GOLD)                                           # the handles
    paint(im, rect(29, 33, 30, 37), GOLD)
    paint(im, rect(5, 57, 48, 60), OAK_D)
    return outline(im)


def bench():
    """A long oak bench with a back, for those who wait."""
    im = Img(52, 26)
    shade(im, rect(1, 0, 50, 9), OAK, OAK_L, OAK_D)
    paint(im, rect(1, 4, 50, 4), OAK_D)
    shade(im, rect(0, 11, 51, 16), OAK_L, '#d0a068', OAK)
    paint(im, rect(0, 17, 51, 18), OAK_D)
    for x in (3, 46):
        paint(im, rect(x, 19, x + 2, 25), OAK_D)
    paint(im, rect(24, 19, 27, 21), OAK_D)
    return outline(im)


def plant():
    """A potted bay tree, clipped round."""
    im = Img(20, 34)
    shade(im, rect(5, 24, 14, 33), RED, RED_L, RED_D)
    paint(im, rect(4, 23, 15, 24), '#c8664a')
    paint(im, rect(9, 14, 10, 23), WOOD_D)
    shade(im, ell(9.5, 9, 8, 8), '#3f8f42', '#5fb04e', '#2c6b38')
    for x, y in ((6, 6), (12, 5), (9, 10), (13, 11), (5, 11)):
        im.put(x, y, '#8fd066')
    return outline(im)


def lamp():
    """A brass floor lamp with a cream shade, lit."""
    im = Img(16, 40)
    for y in range(0, 8):
        half = 3 + y * .6
        paint(im, rect(round(7.5 - half), y, round(7.5 + half), y), '#fff6e0' if y < 3 else '#e6dcc4')
    paint(im, rect(2, 8, 13, 8), '#b0a488')
    paint(im, rect(7, 9, 8, 37), GOLD)
    paint(im, rect(4, 37, 11, 39), GOLD_D)
    return outline(im)


def scene(project=None, stage=0):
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

    frames, ms = STRIPS['desk']
    prop('desk', strip([desk_frame(p) for p in ('rest', 'write', 'breathe', 'look')]), DESK_AT, frames, ms)
    prop('board', project_board(), BOARD_AT)
    base = BOARD_AT[1] + BOARD_H                                                   # (the posters over the board, a row in front)
    for pid, at in zip(POSTS, SLOTS):
        place(pid, 'Town project', 'poster-0', poster(), at, (at[0] + POSTER[0] // 2, SPOT_Y), whole=True, base=base)
    place('bingo', 'Bingo', 'bingo', bingo_board(), BINGO_AT, BINGO_SPOT)
    place('door', 'Door', 'door', door(), (MID - 12, ROOM[3] - 18), (MID, ROOM[3] - 11), 'down')
    for k, at in enumerate(BENCHES):
        prop('bench', bench(), at)
    for at in PLANTS:
        img, at2 = fit(plant(), at)
        prop('plant', img, at2)
    for at in LAMPS:
        img, at2 = fit(lamp(), at)
        prop('lamp', img, at2)
    img, at2 = fit(archive(), ARCHIVE_AT)
    prop('archive', img, at2)
    return places, props


def posters():
    """Every poster of every project at every stage: { project: [sprites] } (js/ui/town.js puts up the one of each project
    posted, at the marks it reached), and their pictures."""
    sys.path.insert(0, HERE)
    from townlot import PROJECTS
    pics = {'poster-0': poster()}
    stages = {}
    for project in PROJECTS:
        stages[project] = [f'poster-{project}-{s}' for s in range(STAGES + 1)]
        for s in range(STAGES + 1):
            pics[f'poster-{project}-{s}'] = poster(project, s)
    return stages, pics


def feet(places):
    """What may not be stepped on, as boxes (x0, y0, x1, y1) on the floor."""
    b = places['bingo']
    bx0, by1 = BOARD_AT[0], BOARD_AT[1] + BOARD_H - 1
    return {'desk': (DESK_AT[0] + 1, DESK_AT[1] + 30, DESK_AT[0] + 94, DESK_AT[1] + 53),
            'board': (bx0 + 8, by1 - 6, bx0 + BOARD_W - 9, by1),
            'bingo': (b['at'][0] + 6, b['base'] - 4, b['at'][0] + b['size'][0] - 7, b['base'])}


HEADER = """\
// The inside of the town hall: a room of the Plaza the player walks around in, once the town hall is built (the owner's
// idea, 2026-12-30: the town's projects are given in here, on a board, several at once). It is read like the jeweler
// (js/data/jeweler.js). The places "town", "town2" and "town3" are the posters on the project board: js/ui/town.js puts
// up the projects posted (js/game/town.js townPosted), each at the marks it reached (`stages`), `empty` where none is,
// and opens the town's window at the one walked up to; "bingo" the week's card (js/ui/bingo.js).
//
// Written by tools/art/build.py (tools/art/townhall.py), which also draws the pictures: change it there.
"""


def build(root, sheets):
    """Draws everything, writes js/data/townhall.js, and returns one line saying what was made."""
    out_dir = os.path.join(root, 'assets', 'townhall')
    os.makedirs(out_dir, exist_ok=True)
    places, props = scene()
    stages, pics = posters()
    rows = R.walk_rows(props, feet(places), FLOOR, (W, H))
    ground, front = land()
    for p in list(places.values()) + props:
        if p['sprite'] == 'door' or p['sprite'].startswith('poster'):
            continue
        cast(ground, p['at'][0] + p['size'][0] / 2, p['base'] + .5, p['size'][0] / 2 + 1, 2.4, .3)
    if not ground.opaque() or (ground.w, ground.h) != (W, H):
        sys.exit('townhall: the floor must be a full picture with no holes')
    reached = R.check_layout(rows, places, SPAWN, CORE, UNDER, 'townhall')
    wanted = {'ground.png': ground, 'front.png': front, 'tile.png': Img(32, 32, DARK)}
    for name, img in pics.items():
        wanted[f'{name}.png'] = img
    for p in list(places.values()) + props:
        wanted.setdefault(f'{p["sprite"]}.png', p['img'])
    for name, img in wanted.items():
        img.save(os.path.join(out_dir, name))
    for name in os.listdir(out_dir):
        if name.endswith('.png') and name not in wanted:
            os.remove(os.path.join(out_dir, name))

    out = ground.copy()
    who = outline(herodata.figure(hair='pony', hairc='ginger', top='cream'))
    shown = {'town': 'poster-clocktower-1', 'town2': 'poster-garden-0'}           # (the sheet: two posted, the third place empty)
    sample = {k: {**p, 'img': wanted[f'{shown[k]}.png']} if k in shown else p for k, p in places.items()}
    todo = [(p['base'], i, crop(p['img'], 0, 0, p['size'][0] - 1, p['size'][1] - 1), p['at']) for i, p in enumerate(list(sample.values()) + props)]
    todo.append((SPAWN[1], 99, who, (SPAWN[0] - 10, SPAWN[1] - 27)))
    for _, _, img, at in sorted(todo, key=lambda t: t[:2]):
        for y in range(img.h):
            for x in range(img.w):
                c = img.p[y][x]
                if c[3] == 255:
                    out.put(at[0] + x, at[1] + y, c)
                elif c[3]:
                    out.put(at[0] + x, at[1] + y, blend(out.get(at[0] + x, at[1] + y), c, c[3] / 255))
    out.save(os.path.join(sheets, 'townhall.png'), 3)
    sheet_posters = [pics['poster-0']] + [pics[n] for st in stages.values() for n in st]
    from px import sheet
    sheet(sheet_posters, 9, pad=4, bg='#c89a62').save(os.path.join(sheets, 'townhall-posters.png'), 4)

    flat = R._flat
    post = lambda k: {**R._place(places[k]), 'stages': stages, 'empty': 'poster-0'}
    lines = ['    "dir": "townhall"', f'    "size": {flat([W, H])}', f'    "core": {flat(list(CORE))}', f'    "spawn": {flat(list(SPAWN))}',
             f'    "cell": {CELL}', '    "ground": "ground"', '    "front": "front"', '    "tile": "tile"',
             '    "walk": [\n' + ',\n'.join(f'        {flat(v)}' for v in rows) + '\n    ]',
             '    "places": {\n' + ',\n'.join(f'        {json.dumps(k)}: {flat(post(k) if k in POSTS else R._place(v))}' for k, v in places.items()) + '\n    }',
             '    "props": [\n' + ',\n'.join(f'        {flat(R._prop(v))}' for v in props) + '\n    ]']
    with open(os.path.join(root, 'js', 'data', 'townhall.js'), 'w', encoding='utf-8', newline='\n') as f:
        f.write(HEADER + 'export const TOWNHALL = {\n' + ',\n'.join(lines) + '\n};\n')
    return f'townhall {W}x{H}: {len(places)} places, {len(props)} props, {len(pics)} posters, {reached} squares to walk on'


if __name__ == '__main__':
    sheets = os.path.join(ROOT, 'build', 'sheets')
    os.makedirs(sheets, exist_ok=True)
    print(build(ROOT, sheets))
