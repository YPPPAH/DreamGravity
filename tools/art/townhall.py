"""The inside of the Plaza's town hall: a room the player walks around in, read like the jeweler (tools/art/jeweler.py).

The owner's idea (2026-12-30): once the town hall stands, the town's projects are given inside it, not on lots around
town: "inside the th we could do a board where multiple projects are posted and when one is fulfilled it drops in the
game". Then (the same day, their pick of layout B, "a meeting hall"): the board up against the back wall, the clerk to
the side, every prop drawn properly. One room seen from above and a little from the front, dressed as the hall outside
(tools/art/townlot.py): a cream back wall under a stone cornice, oak panelling below; a floor of cream and grey marble
squares, a red runner from the door to the board.

At the back the project board, under the town's clock in its carved crest: up to three posters pinned on it ("town",
"town2", "town3": js/ui/town.js puts up each project posted, js/game/town.js townPosted), each the project's building as
its plan, rising with each mark (bronze, silver, gold), the three medals at its foot; a place with no project shows only
its pin. Either side of it on the wall, gilt frames under picture lights: a picture of each building the town built
hangs in its own once it stands (`when`: js/ui/town.js), the frames still empty wait for the next. Left the town's
archive, right the bingo board on its easel ("bingo": the week's card, js/ui/bingo.js). Pews in two rows facing the
board, on blue carpets either side of the runner. By the door the clerk at the counter (decoration: writing in the
town's book, stamping letters), palms either side of the door, the town in miniature under glass. No menu: one walks up
to a thing.

build() draws the pictures into assets/townhall/, writes js/data/townhall.js and a picture of the whole room into
build/sheets/.
"""
import json
import math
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
BACK_TOP, BACK_FOOT = 28, 96
CORE = (ROOM[0], ROOM[1], ROOM[2] + 1, ROOM[3] + 1)
FLOOR = (36, 90, 316, 295)
SPAWN = (MID, ROOM[3] - 23)
DARK = '#100e18'

CLERK = dict(hair='short', hairc='ash', skin='tan', top='waistcoat', pants='black', face='roundglasses', hat='bowler')
POSTER = (40, 56)                       # a poster on the project board
GAP = 8                                 # between two posters, and at the board's ends
BOARD = (3 * POSTER[0] + 4 * GAP, 88)   # the project board, standing against the back wall under its clock
BOARD_AT = (MID - BOARD[0] // 2, 27)
POSTER_Y = 20                           # (the posters' top on the board)
POSTS = ('town', 'town2', 'town3')      # its three places, left to right
SLOTS = [(BOARD_AT[0] + GAP + k * (POSTER[0] + GAP), BOARD_AT[1] + POSTER_Y) for k in range(3)]
SPOT_Y = BOARD_AT[1] + BOARD[1] + 14     # where one stands to read a poster
EASEL_AT, BINGO_SPOT = (262, 92), (291, 176)            # the bingo board on its easel, right
ARCHIVE_AT = (33, 84)                   # the town's archive, left: a glass-fronted cabinet of ledgers and plans
DESK_AT = (30, 214)                     # the clerk's counter by the door, left (a prop: the clerk behind it)
STRIPS = {'desk': (5, 700)}
TO = {'door': 'plaza'}
UNDER = {'door'}
PEW = (58, 28)
PEWS = tuple((x, y) for y in (144, 180) for x in (MID - 18 - PEW[0], MID + 18))     # in two rows facing the board
CARPETS = ((MID - 82, 138, MID - 17, 214), (MID + 16, 138, MID + 81, 214))         # blue, under each pair of pews
PALMS = ((133, 246), (194, 246))        # either side of the door
MODEL_AT = (234, 234)                   # the town in miniature under glass, front right
FRAME = (28, 24)                        # the pictures of what the town built, on the back wall
FRAMES_AT = ((36, 42), (67, 42), (257, 42), (288, 42))
HUNG = ('townhall', 'clocktower', 'garden')            # which hangs where (the fourth waits for a building to come)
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
OAK_DD, OAK_HL = '#4e301a', '#d0a068'
CORK, CORK_D, CORK_L = '#c89a62', '#ae8450', '#d8ae78'
GREEN, GREEN_L = '#3a6a3c', '#4e8650'
INK = '#2a2a3a'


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
    for x0_, y0_, x1_, y1_ in CARPETS:                                                # a blue carpet under each pair of pews
        for y in range(y0_, y1_ + 1):
            for x in range(x0_, x1_ + 1):
                e = min(x - x0_, x1_ - x, y - y0_, y1_ - y)
                if e == 0:
                    c = '#1c2648'
                elif e in (2, 3):
                    c = GOLD_D if e == 3 else GOLD
                elif e == 5:
                    c = '#4a5a9a'
                elif e < 5:
                    c = '#2a3a6a'
                else:
                    u, v = (x - x0_ - 6) % 10, (y - y0_ - 6) % 10                         # a pattern of small gold flowers
                    c = '#34447a' if (u + v) % 2 == 0 else '#2e3d72'
                    if (u, v) in ((5, 4), (4, 5), (6, 5), (5, 6)):
                        c = '#a88a3a'
                    elif (u, v) == (5, 5):
                        c = RED
                g.put(x, y, c)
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

    # the back wall: cream plaster in faint stripes, a stone cornice, oak panelling below a gold rail
    for y in range(BACK_TOP, BACK_FOOT + 1):
        for x in range(x0, x1 + 1):
            g.put(x, y, '#e8d6b0' if (x - x0) % 12 in (0, 1) else CREAM)
    paint(g, rect(x0, BACK_TOP, x1, BACK_TOP), CREAM_L)
    paint(g, rect(x0, BACK_TOP + 1, x1, BACK_TOP + 2), PIL_L)
    paint(g, rect(x0, BACK_TOP + 3, x1, BACK_TOP + 4), PIL)
    for x in range(x0 + 1, x1, 3):
        paint(g, rect(x, BACK_TOP + 4, x + 1, BACK_TOP + 5), PIL_L)
        g.put(x + 1, BACK_TOP + 5, PIL_D)
    paint(g, rect(x0, BACK_TOP + 6, x1, BACK_TOP + 6), CREAM_D)
    paint(g, rect(x0, BACK_FOOT - 14, x1, BACK_FOOT), OAK_D)
    for x in range(x0 + 3, x1 - 12, 18):
        paint(g, rect(x, BACK_FOOT - 11, x + 14, BACK_FOOT - 3), OAK)
        paint(g, rect(x, BACK_FOOT - 11, x + 14, BACK_FOOT - 11) | rect(x, BACK_FOOT - 11, x, BACK_FOOT - 3), OAK_L)
    paint(g, rect(x0, BACK_FOOT - 15, x1, BACK_FOOT - 15), GOLD_L)
    paint(g, rect(x0, BACK_FOOT - 14, x1, BACK_FOOT - 14), GOLD_D)
    for fx, fy in FRAMES_AT:                                                         # the gilt frames, each lit from above
        fw, fh = FRAME
        cx = fx + fw / 2 - .5
        for y in range(fy - 4, fy + fh + 4):
            for x in range(fx - 6, fx + fw + 6):
                d = ((x - cx) / (fw / 2 + 6)) ** 2 + ((y - fy + 2) / (fh + 4)) ** 2
                if d < 1:
                    g.p[y][x] = blend(g.p[y][x], '#fff0c8', .35 * (1 - d))
        frame_on(g, fx, fy)
        lx = round(cx)
        paint(g, rect(lx - 6, fy - 4, lx + 5, fy - 3), GOLD)                            # the picture light
        paint(g, rect(lx - 6, fy - 4, lx + 5, fy - 4), GOLD_L)
        paint(g, rect(lx - 1, fy - 2, lx, fy - 1), GOLD_D)
        paint(g, rect(lx - 4, fy + fh + 2, lx + 3, fy + fh + 3), GOLD_D)               # a brass plate under it
        paint(g, rect(lx - 4, fy + fh + 2, lx + 3, fy + fh + 2), GOLD)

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
def counter():
    """The clerk's counter by the door, seen from the front: a green leather top with the town's book open, a rack of
    pigeonholes for letters behind, the front in carved panels and the town's gold house; the clerk stands behind it
    (desk_frame)."""
    w, h = 100, 40
    im = Img(w, h)
    shade(im, rect(0, 0, w - 1, 9), OAK_L, OAK_HL, OAK)                              # the top: oak, green leather inset
    paint(im, rect(3, 2, w - 4, 7), GREEN)
    paint(im, rect(3, 2, w - 4, 2), GREEN_L)
    paint(im, rect(3, 7, w - 4, 7), '#2e5530')
    paint(im, rect(0, 10, w - 1, 11), OAK_D)                                          # its edge
    paint(im, rect(0, 10, w - 1, 10), GOLD_D)
    shade(im, rect(1, 12, w - 2, h - 3), OAK, OAK_L, OAK_D)                          # the front: carved panels
    for k, x in enumerate((4, 36, 68)):
        x1 = x + 27
        paint(im, rect(x, 15, x1, h - 7), OAK_D)
        paint(im, rect(x + 1, 16, x1, h - 7), OAK)
        paint(im, rect(x + 1, 16, x1 - 1, 16) | rect(x + 1, 16, x + 1, h - 8), OAK_L)
        paint(im, rect(x + 3, 18, x1 - 2, h - 9), OAK_D)
        paint(im, rect(x + 4, 19, x1 - 2, h - 9), OAK)
        paint(im, rect(x + 4, 19, x1 - 3, 19), OAK_L)
    cx = 50                                                                          # the town's gold house in the middle
    house = rect(cx - 5, 23, cx + 4, 30) | {(cx - 4, 22), (cx + 3, 22), (cx - 3, 21), (cx + 2, 21), (cx - 2, 20), (cx + 1, 20), (cx - 1, 19), (cx, 19)}
    paint(im, {(x + 1, y + 1) for x, y in house}, OAK_DD)
    shade(im, house, GOLD, GOLD_L, GOLD_D)
    paint(im, rect(cx - 1, 27, cx, 30), OAK_D)
    paint(im, rect(cx - 4, 24, cx - 3, 25) | rect(cx + 2, 24, cx + 3, 25), OAK_D)
    paint(im, rect(0, h - 3, w - 1, h - 1), OAK_DD)                                    # the plinth
    paint(im, rect(0, h - 3, w - 1, h - 3), OAK_D)
    return im


def rack():
    """The pigeonholes behind the clerk: oak, rows of letters, a few rolled plans."""
    w, h = 60, 32
    im = Img(w, h)
    shade(im, rect(0, 0, w - 1, h - 1), OAK, OAK_L, OAK_D)
    paint(im, rect(0, 0, w - 1, 1), OAK_HL)
    for r in range(3):
        for c in range(6):
            x, y = 3 + c * 9, 4 + r * 8
            paint(im, rect(x, y, x + 7, y + 6), '#2a1e18')
            k = (r * 6 + c) * 7 % 5
            if k == 0:
                continue
            if k == 4:
                paint(im, rect(x + 1, y + 3, x + 6, y + 5), '#e8dcc0')                    # a plan, rolled
                im.put(x + 6, y + 4, '#a89c80')
            else:
                for j in range(k):
                    paint(im, rect(x + 1, y + 6 - j - 2, x + 6, y + 6 - j - 2), PAPER if j % 2 == 0 else PAPER_D)
                if k == 3:
                    im.put(x + 4, y + 2, RED)                                                # a seal
    return outline(im)


def desk_frame(pose):
    """The clerk at the counter by the door, facing us: `pose` 'rest' / 'breathe', 'write' (the quill down on the book),
    'look' (it raised, the book read over), 'stamp' (the stamp down on a letter)."""
    w = 100
    out = Img(w, 74)
    out.paste(rack(), 20, 0)
    who = Img(20, 30)
    who.paste(herodata.figure(**CLERK, view='down'), 0, 1 if pose == 'breathe' else 0)
    out.paste(outline(who), 40, 7)
    c = counter()
    out.paste(outline(c), 0, 34)
    t = Img(w, 20)                                                                    # what lies on the top
    paint(t, rect(36, 2, 63, 7), PAPER)                                              # the town's book, open
    paint(t, rect(36, 2, 63, 2), '#fffaf0')
    paint(t, rect(49, 2, 50, 7), PAPER_D)
    for y in (4, 6):
        paint(t, rect(38, y, 47, y) | rect(52, y, 61, y), '#9a9080')
    paint(t, rect(35, 8, 64, 8), RED_D)
    paint(t, {(35, 7), (64, 7)}, RED)
    paint(t, rect(70, 2, 74, 6), INK)                                                  # the inkwell
    paint(t, rect(71, 1, 73, 1), '#4a4a5a')
    im_ = {(71, 3)}
    paint(t, im_, '#5a5a7a')
    for k in range(4):                                                               # letters in a pile, a red seal
        paint(t, rect(6 + k % 2, 6 - k * 2, 18 + k % 2, 7 - k * 2), PAPER if k % 2 == 0 else PAPER_D)
    im = t
    im.put(13, 1, RED)
    im.put(12, 1, RED_D)
    paint(t, rect(22, 4, 29, 7), '#2a2a3a')                                           # the ink pad
    paint(t, rect(23, 4, 28, 5), RED_D)
    if pose == 'stamp':
        paint(t, rect(24, 0, 27, 3), RED)
        paint(t, rect(25, -3 + 3, 26, 1), OAK_D)
    else:
        paint(t, rect(31, 3, 33, 6), RED)                                             # the stamp, standing
        paint(t, rect(31, 0, 33, 2), OAK_D)
        im.put(32, 0, OAK_L)
    paint(t, ell(85.5, 4, 3.2, 2.6), GOLD)                                             # the bell
    paint(t, {(84, 3), (85, 2)}, GOLD_L)
    paint(t, rect(85, 0, 86, 1), GOLD_D)
    paint(t, rect(82, 6, 89, 7), GOLD_D)
    if pose == 'write':                                                              # the quill: on the page, or raised
        paint(t, {(55 + k, 5 - k) for k in range(6)}, '#f4f0e6')
        paint(t, {(56 + k, 5 - k) for k in range(5)}, '#d8d0c0')
        t.put(54, 6, INK)
    else:
        paint(t, {(72 + k // 3, 1 - k) for k in range(1)}, '#f4f0e6')
    out.paste(outline(t), 0, 30)
    if pose != 'write':                                                              # the quill stands in the inkwell
        paint(out, {(73 + k // 3, 31 - k) for k in range(8)}, '#f4f0e6')
        paint(out, {(74 + k // 3, 31 - k) for k in range(6)}, '#d8d0c0')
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


def wall_board():
    """The project board, standing against the back wall: an oak frame round the cork with brass corners, a pediment with
    the town's clock in a gold ring between two carved scrolls, a brass plate at its foot, two short feet."""
    w, h = BOARD
    im = Img(w, h)
    top = 12                                                                         # the frame's top under the pediment
    # the frame: a moulding, light on top and left, dark under and right
    frame = rect(0, top, w - 1, h - 5)
    shade(im, frame, OAK, OAK_L, OAK_D, 2, 2)
    paint(im, rect(2, top + 2, w - 3, top + 2), OAK_HL)
    paint(im, rect(5, top + 5, w - 6, h - 10), OAK_DD)                               # the lip round the cork
    shade(im, rect(6, top + 6, w - 7, h - 11), CORK, CORK_D, CORK_L)                  # the cork: shadow under the lip
    for k in range(420):                                                             # its grain
        x, y = 7 + (k * 37 + k // 7) % (w - 14), top + 7 + (k * 23 + k // 5) % (h - top - 19)
        im.put(x, y, CORK_D if k % 3 else CORK_L)
    for (x, y, fx, fy) in ((1, top + 1, 1, 1), (w - 2, top + 1, -1, 1), (1, h - 6, 1, -1), (w - 2, h - 6, -1, -1)):
        _brass_corner(im, x, y, fx, fy)
    # the pediment: a cornice, two carved scrolls rising to the clock
    paint(im, rect(10, top - 3, w - 11, top), OAK_L)
    paint(im, rect(10, top - 3, w - 11, top - 3), OAK_HL)
    paint(im, rect(10, top, w - 11, top), OAK_D)
    for x in range(12, w - 12, 4):                                                    # dentils under the cornice
        im.put(x, top + 1, OAK_D)
    mid = (w - 1) / 2
    crest = set()                                                                     # the crest: an arch, a curl at each end
    for x in range(14, w - 14):
        d = abs(x - mid) / (mid - 14)
        y = round(top - 3 - 7 * math.cos(d * math.pi / 2) ** .8)
        crest |= {(x, yy) for yy in range(y, top - 2)}
    shade(im, crest, OAK, OAK_HL, OAK_D, 1, 1)
    edge_ = {(x, y) for x, y in crest if (x, y - 1) not in crest}
    paint(im, {(x, y + 3) for x, y in edge_ if (x, y + 3) in crest and abs(x - mid) > 11}, OAK_D)    # a carved groove
    for side in (-1, 1):
        ex = round(mid + side * (mid - 15))
        paint(im, ell(ex, top - 6, 3.2), OAK_L)
        paint(im, ell(ex, top - 6, 3.2) - ell(ex - .7, top - 6.7, 2.6), OAK_D)
        paint(im, ell(ex, top - 6, 1.3), OAK_DD)
        for k in range(3):                                                             # leaves carved toward the clock
            lx = round(mid + side * (22 + k * 12))
            paint(im, {(lx, top - 7 + abs(k - 1)), (lx + side, top - 8 + abs(k - 1)), (lx - side, top - 6 + abs(k - 1))}, OAK_L)
    cy = 9
    paint(im, ell(mid, cy, 9.5), GOLD_D)                                            # the clock in a gold ring
    paint(im, ell(mid, cy, 8.5), GOLD)
    paint(im, ell(mid - .7, cy - .7, 7.5) - ell(mid, cy, 7), GOLD_L)
    paint(im, ell(mid, cy, 7), '#fbf6e8')
    paint(im, ell(mid + .8, cy + .8, 7) - ell(mid, cy, 6.2) & ell(mid, cy, 7), '#e2d8c0')
    for k in range(12):
        a = k * math.pi / 6
        r = 5.6
        im.put(round(mid + math.sin(a) * r), round(cy - math.cos(a) * r), INK if k % 3 == 0 else '#9a9080')
    c0 = (round(mid), round(cy))
    paint(im, {(c0[0], c0[1] - k) for k in range(5)} | {(c0[0] + k, c0[1]) for k in range(4)}, INK)
    im.put(*c0, RED)
    # a brass plate at the foot, and the feet
    paint(im, rect(round(mid) - 12, h - 8, round(mid) + 11, h - 5), GOLD_D)
    paint(im, rect(round(mid) - 11, h - 8, round(mid) + 10, h - 7), GOLD)
    paint(im, rect(round(mid) - 11, h - 8, round(mid) + 10, h - 8), GOLD_L)
    for x in (10, w - 18):
        shade(im, rect(x, h - 4, x + 7, h - 1), OAK, OAK_L, OAK_DD)
    return outline(im)


def _brass_corner(im, x, y, fx, fy):
    """A brass corner plate, its arms along the frame: (fx, fy) which way they point."""
    for k in range(5):
        im.put(x + fx * k, y, GOLD if k else GOLD_L)
        im.put(x, y + fy * k, GOLD)
    im.put(x + fx, y + fy, GOLD_D)
    im.put(x + fx * 4, y, GOLD_D)
    im.put(x, y + fy * 4, GOLD_D)


def easel():
    """The bingo board on an easel: three legs, a cork board with brass corners, the week's card pinned on it, notes either
    side, a ledge with a stamp and its ink pad."""
    w, h = 58, 70
    im = Img(w, h)
    paint(im, {(29 + k // 6, 8 + k) for k in range(54)}, OAK_DD)                     # the back leg
    for x0, x1 in ((15, 6), (42, 51)):                                               # the two front legs, splayed
        for k in range(62):
            x = round(x0 + (x1 - x0) * k / 61)
            paint(im, {(x, 6 + k), (x + 1, 6 + k)}, OAK_L)
            im.put(x + 2, 6 + k, OAK_D)
    shade(im, rect(4, 2, w - 5, 45), OAK, OAK_L, OAK_D, 2, 2)                        # the board's frame
    paint(im, rect(6, 4, w - 7, 4), OAK_HL)
    paint(im, rect(7, 5, w - 8, 42), OAK_DD)
    shade(im, rect(8, 6, w - 9, 42), CORK, CORK_D, CORK_L)
    for k in range(90):
        im.put(9 + (k * 17 + k // 4) % (w - 18), 7 + (k * 11) % 35, CORK_D if k % 3 else CORK_L)
    for (x, y, fx, fy) in ((5, 3, 1, 1), (w - 6, 3, -1, 1), (5, 44, 1, -1), (w - 6, 44, -1, -1)):
        _brass_corner(im, x, y, fx, fy)
    card = rect(16, 8, 41, 41)                                                       # the card: a red head, 4 x 4
    paint(im, rect(17, 9, 42, 42), '#8a6a44')                                       # (its shadow on the cork)
    paint(im, card, PAPER)
    paint(im, rect(16, 8, 41, 13), RED)
    paint(im, rect(16, 8, 41, 8), RED_L)
    for k in range(4):
        paint(im, rect(19 + k * 6, 10, 21 + k * 6, 11), '#fff4dc')
    stamped = {0, 3, 5, 6, 10, 12, 15}
    for r in range(4):
        for c in range(4):
            x, y = 18 + c * 6, 15 + r * 6
            paint(im, rect(x, y, x + 4, y + 4), PAPER_D)
            paint(im, rect(x + 1, y + 1, x + 4, y + 4), '#fffaf0')
            if r * 4 + c in stamped:
                paint(im, ell(x + 2.5, y + 2.5, 2, 2), '#3a8a4a')
                im.put(x + 2, y + 2, '#5ab06a')
    paint(im, {(28, 7), (29, 7), (28, 8), (29, 8)}, GOLD)                            # its pin
    im.put(28, 7, GOLD_L)
    paint(im, rect(9, 12, 14, 19), '#f4e08a')                                         # notes pinned either side
    paint(im, rect(10, 14, 13, 14) | rect(10, 16, 12, 16), '#9a8a50')
    paint(im, rect(43, 22, 48, 31), '#a8d0f0')
    paint(im, rect(44, 24, 47, 24) | rect(44, 26, 46, 26) | rect(44, 28, 47, 28), '#5a7a98')
    im.put(11, 11, RED)
    im.put(45, 21, RED)
    shade(im, rect(3, 46, w - 4, 48), OAK_L, OAK_HL, OAK_D)                            # the ledge, a stamp and its pad on it
    paint(im, rect(10, 44, 15, 45), '#2a2a3a')
    paint(im, rect(11, 44, 14, 44), '#3a8a4a')
    paint(im, rect(41, 41, 42, 44), OAK_D)
    paint(im, rect(39, 44, 44, 45), '#3a8a4a')
    paint(im, ell(41.5, 40.5, 1.6), RED)
    return outline(im)


def archive():
    """The town's archive: a tall oak cabinet with a carved cornice, its right side in shade, two glass doors on shelves of
    ledgers and rolled plans, two drawers under them, a globe and rolled plans on top."""
    w, h = 58, 76
    im = Img(w, h)
    gx, gy = 16, 7                                                                  # the globe on its stand, left
    paint(im, rect(gx - 1, gy + 6, gx, gy + 9), GOLD_D)
    paint(im, rect(gx - 4, gy + 9, gx + 3, gy + 10), GOLD_D)
    paint(im, rect(gx - 3, gy + 9, gx + 2, gy + 9), GOLD)
    shade(im, ell(gx - .5, gy, 6), '#4a8ac8', '#7ab0e0', '#2a5a90', 2, 2)
    paint(im, {(gx - 3, gy - 3), (gx - 2, gy - 3), (gx - 3, gy - 2), (gx - 1, gy - 1), (gx + 1, gy), (gx + 2, gy + 1), (gx + 1, gy + 1),
               (gx - 4, gy + 1), (gx - 3, gy + 2), (gx - 4, gy + 2)}, '#5aa04a')
    paint(im, {(gx + 4 - k // 3, gy - 5 + k) for k in range(12)} - ell(gx - .5, gy, 5.5), GOLD)     # its brass meridian
    for k, (x, c) in enumerate(((32, '#e8dcc0'), (38, '#c8dcf0'), (35, '#e8dcc0'))):    # rolled plans lying on top
        y = 13 - (k == 2) * 2
        paint(im, rect(x, y, x + 13, y + 2), c)
        paint(im, rect(x, y + 2, x + 13, y + 2), '#a89c80')
        paint(im, ell(x + 13.5, y + 1, 1.5), '#bcb096')
    # the cornice: a crown moulding wider than the body
    paint(im, rect(0, 16, w - 1, 18), OAK_L)
    paint(im, rect(0, 16, w - 1, 16), OAK_HL)
    paint(im, rect(1, 19, w - 2, 20), OAK_D)
    for x in range(3, w - 3, 3):
        im.put(x, 19, OAK)
    body = rect(2, 21, w - 3, h - 4)
    shade(im, body, OAK, OAK_L, OAK_D)
    paint(im, rect(w - 7, 21, w - 3, h - 4), OAK_D)                                    # the right side, in shade
    paint(im, rect(w - 7, 21, w - 7, h - 4), OAK_DD)
    for x0 in (5, 27):                                                                # two glass doors on shelves
        x1 = x0 + 19
        paint(im, rect(x0, 24, x1, 56), OAK_DD)
        paint(im, rect(x0 + 1, 25, x1 - 1, 55), '#2a1e18')
        for k, y in enumerate((34, 45, 55)):
            paint(im, rect(x0 + 1, y, x1 - 1, y), OAK_D)
            bx = x0 + 2
            for b in range(6):
                if bx > x1 - 2:
                    break
                if (b + k + x0) % 4 == 3:                                              # a plan rolled up, lying
                    paint(im, rect(bx, y - 3, bx + 3, y - 1), '#e8dcc0')
                    im.put(bx + 3, y - 2, '#a89c80')
                    bx += 5
                else:
                    c = (RED, GREEN, '#2a4a78', OAK_L, '#6a4a7a', '#8a6a2a')[(b * 3 + k + x0) % 6]
                    tall = 7 - (b + k) % 3
                    paint(im, rect(bx, y - tall, bx + 1, y - 1), c)
                    im.put(bx, y - tall + 2, GOLD)                                      # a gold band on the spine
                    bx += 2 + (b % 2)
        for k in range(10):                                                          # the glass: a glint across it
            im.put(x0 + 3 + k // 2, 27 + k, '#8a9ab0')
            im.put(x0 + 4 + k // 2, 27 + k, '#6a7a90')
        paint(im, rect(x0, 40, x1, 40), OAK_D)                                        # the door's bar
        paint(im, rect(x0, 24, x1, 24) | rect(x0, 24, x0, 56), OAK_L)
    paint(im, rect(24, 37, 25, 41), GOLD)                                             # the handles
    paint(im, rect(27, 37, 28, 41), GOLD)
    paint(im, {(24, 37), (27, 37)}, GOLD_L)
    for y0 in (59, 65):                                                               # two drawers, brass pulls
        paint(im, rect(5, y0, w - 10, y0 + 4), OAK_D)
        paint(im, rect(6, y0 + 1, w - 11, y0 + 4), OAK)
        paint(im, rect(6, y0 + 1, w - 11, y0 + 1), OAK_L)
        for x in (14, 34):
            paint(im, rect(x, y0 + 2, x + 3, y0 + 3), GOLD)
            im.put(x, y0 + 2, GOLD_L)
    paint(im, rect(1, h - 4, w - 2, h - 2), OAK_DD)                                    # the plinth
    paint(im, rect(1, h - 4, w - 2, h - 4), OAK_D)
    for x in (3, w - 8):
        paint(im, rect(x, h - 2, x + 4, h - 1), OAK_DD)
    return outline(im)


def pew():
    """A pew seen from behind (it faces the board): over its back the seat's red cushion, the back two planks with a book
    rail between, the ends rising in curls, the dark under the seat."""
    w, h = 58, 28
    im = Img(w, h)
    paint(im, rect(3, 4, w - 4, 6), RED)                                            # the cushion on the seat, behind
    paint(im, rect(3, 4, w - 4, 4), RED_L)
    for x in range(9, w - 8, 10):
        im.put(x, 5, RED_D)
    shade(im, rect(3, 7, w - 4, 11), OAK_L, OAK_HL, OAK, 1, 1)                        # the top plank
    paint(im, rect(3, 12, w - 4, 12), OAK_DD)
    paint(im, rect(3, 13, w - 4, 15), OAK_D)                                          # the book rail, hymn books in it
    for k, x in enumerate(range(6, w - 8, 7)):
        c = (RED_D, '#2a4a78', GREEN, '#6a4a7a')[k % 4]
        paint(im, rect(x, 12 + k % 2, x + 2, 14), c)
    paint(im, rect(3, 15, w - 4, 15), OAK)
    shade(im, rect(3, 16, w - 4, 19), OAK_L, OAK_HL, OAK, 1, 1)                       # the lower plank
    paint(im, rect(4, 20, w - 5, 24), '#2a1c14')                                      # the dark under the seat
    paint(im, rect(4, 20, w - 5, 20), OAK_DD)
    for x in (0, w - 4):                                                             # the ends, curled at the top
        shade(im, rect(x, 3, x + 3, h - 1), OAK_L, OAK_HL, OAK_D)
        paint(im, ell(x + 1.5, 2.2, 2.6, 2.4), OAK_L)
        paint(im, {(x + 1, 1), (x + 2, 1)}, OAK_HL)
        im.put(x + 2, 2, OAK_DD)
        paint(im, rect(x, h - 2, x + 3, h - 1), OAK_D)
    paint(im, rect(w // 2 - 1, 20, w // 2, h - 1), OAK_D)                              # a middle leg
    return outline(im)


def palm():
    """A tall potted palm in a cream urn with a blue band and gold rim."""
    w, h = 30, 50
    im = Img(w, h)
    urn = rect(8, 34, 21, 46) | rect(7, 36, 22, 43) | rect(10, 47, 19, 49)
    shade(im, urn, CREAM, CREAM_L, CREAM_D, 2, 2)
    paint(im, rect(7, 38, 22, 40), GLASS)
    paint(im, rect(7, 38, 22, 38), GLASS_L)
    paint(im, rect(6, 32, 23, 34), GOLD)
    paint(im, rect(6, 32, 23, 32), GOLD_L)
    paint(im, rect(8, 33, 21, 33), '#3a2a1e')
    paint(im, rect(13, 22, 15, 33), '#7a5a3a')                                        # the trunk, ringed
    for y in range(23, 33, 2):
        im.put(14, y, '#5a3e26')
    fronds = [(-1, -.35, 14), (1, -.35, 14), (-1, .25, 12), (1, .25, 12), (-.25, -1, 12), (.35, -.9, 11), (-.8, -.7, 13), (.8, -.7, 13)]
    for dx, dy, n in fronds:
        cx, cy = 14.5, 22
        for k in range(n):
            t = k / n
            x = cx + dx * k
            y = cy + dy * k + 5 * t * t * (1 if dy > -.8 else .3)
            spread = 2.6 * math.sin(t * math.pi)
            for s in (-1, 0, 1):
                xx, yy = round(x - dy * s * spread / 2.6), round(y + dx * s * spread / 2.6 * .6 + abs(s) * 1)
                im.put(xx, yy, '#3f8f42' if s == 0 else ('#5fb04e' if s < 0 else '#2c6b38'))
    return outline(im)


def town_model():
    """The town in miniature under glass: an oak table, a green board with the Plaza's paths, little buildings, the
    fountain; the glass case's edges and a glint."""
    w, h = 64, 48
    im = Img(w, h)
    for x in (4, w - 7):                                                             # the table's legs
        shade(im, rect(x, 34, x + 2, h - 1), OAK, OAK_L, OAK_D)
    shade(im, rect(0, 28, w - 1, 35), OAK, OAK_L, OAK_D)                             # its top's front
    paint(im, rect(0, 28, w - 1, 28), OAK_HL)
    paint(im, rect(2, 36, w - 3, 37), OAK_D)
    base = rect(3, 12, w - 4, 28)                                                    # the model: grass, paths, a square
    paint(im, base, '#6aa04e')
    for x, y in base:
        if (x * 7 + y * 3) % 11 == 0:
            im.put(x, y, '#7ab45a')
    paint(im, rect(29, 12, 34, 28) | rect(3, 19, w - 4, 22), '#e0d0a8')
    paint(im, ell(31.5, 20.5, 6, 4), '#e0d0a8')
    paint(im, ell(31.5, 20, 2.5, 1.6), '#6ab0e0')                                     # the fountain
    im.put(31, 19, '#e8f4ff')
    houses = [(7, 12, RED, '#8a3222', 8, 6), (17, 13, '#3a6aa8', '#24487a', 7, 5), (40, 12, '#c8a040', '#8a6a2a', 9, 6),
              (51, 13, RED, '#8a3222', 7, 5), (8, 23, '#6a4a7a', '#4a3258', 7, 5), (44, 23, '#3a6aa8', '#24487a', 8, 5), (20, 23, GOLD, GOLD_D, 6, 4)]
    for x, y, roof, roof_d, bw, bh in houses:
        paint(im, rect(x, y - bh + 3, x + bw - 1, y + 2), CREAM)                        # its walls
        paint(im, rect(x + bw - 2, y - bh + 3, x + bw - 1, y + 2), CREAM_D)
        paint(im, rect(x + 2, y + 1, x + 2, y + 2), OAK_D)
        paint(im, rect(x - 1, y - bh, x + bw, y - bh + 2), roof)                        # its roof
        paint(im, rect(x - 1, y - bh + 2, x + bw, y - bh + 2), roof_d)
    paint(im, rect(56, 2, 57, 9), PAPER_D)                                            # the clock tower
    paint(im, rect(55, 0, 58, 1), RED)
    paint(im, rect(56, 4, 57, 5), '#fbf6e8')
    for x, y in ((26, 26), (38, 15), (13, 20), (49, 26)):                             # trees
        paint(im, ell(x + .5, y, 2), '#2c6b38')
        im.put(x, y - 1, '#5fb04e')
    glass = rect(1, 0, w - 2, 28)                                                    # the glass case: its edges, a glint
    for x, y in glass:
        if x in (1, w - 2) or y == 0:
            im.put(x, y, blend(im.get(x, y), '#e8f4ff', .7) if im.get(x, y)[3] else (220, 236, 250, 150))
        elif not im.get(x, y)[3]:
            im.put(x, y, (200, 224, 244, 40))
    for k in range(12):
        x, y = 6 + k, 1 + k
        im.put(x, y, blend(im.get(x, y), '#ffffff', .55) if im.get(x, y)[3] else (255, 255, 255, 120))
    paint(im, rect(1, 27, w - 2, 27), GOLD_D)
    return outline(im)


def frame_on(im, x, y):
    """A gilt frame, FRAME, at (x, y) on `im`: dark velvet inside, where a building's picture is hung once built."""
    fw, fh = FRAME
    box = rect(x, y, x + fw - 1, y + fh - 1)
    shade(im, box, GOLD, GOLD_L, GOLD_D, 1, 1)
    paint(im, rect(x + 2, y + 2, x + fw - 3, y + fh - 3), GOLD_D)
    paint(im, rect(x + 3, y + 3, x + fw - 4, y + fh - 4), '#4a2a2e')
    paint(im, rect(x + 3, y + 3, x + fw - 4, y + 3), '#2e1a1e')
    for cx_, cy_ in ((x, y), (x + fw - 1, y), (x, y + fh - 1), (x + fw - 1, y + fh - 1)):     # its corners, rounded out
        im.put(cx_, cy_, GOLD_L if (cx_, cy_) == (x, y) else GOLD_D)
    return im


def shrink(im, w, h):
    """A picture made smaller to fit w x h, each pixel the mean of those it covers (a painting may be soft)."""
    k = max(im.w / w, im.h / h)
    out = Img(max(1, round(im.w / k)), max(1, round(im.h / k)))
    for y in range(out.h):
        for x in range(out.w):
            acc, n, a = [0, 0, 0], 0, 0
            for yy in range(int(y * k), max(int(y * k) + 1, int((y + 1) * k))):
                for xx in range(int(x * k), max(int(x * k) + 1, int((x + 1) * k))):
                    if yy < im.h and xx < im.w:
                        c = im.p[yy][xx]
                        a += 1
                        if c[3]:
                            n += 1
                            for i in range(3):
                                acc[i] += c[i]
            if n and n * 2 >= a:
                out.p[y][x] = (acc[0] // n, acc[1] // n, acc[2] // n, 255)
    return out


def painting(project):
    """The picture of a building the town built, to hang in its frame: the building on a sky over grass."""
    sys.path.insert(0, HERE)
    import townbuilt
    fw, fh = FRAME
    iw, ih = fw - 6, fh - 6
    im = Img(iw, ih)
    for y in range(ih):
        paint(im, rect(0, y, iw - 1, y), blend('#a8d4ee', '#e8f2f8', y / ih))
    paint(im, rect(0, ih - 4, iw - 1, ih - 1), '#7aa45a')
    paint(im, rect(0, ih - 4, iw - 1, ih - 4), '#9ac47a')
    pic = shrink(townbuilt.building(project)[0], iw - 2, ih - 2)
    im.paste(pic, (iw - pic.w) // 2, ih - 2 - pic.h)
    out = Img(iw, ih)
    out.paste(im, 0, 0)
    return out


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

    def prop(sprite, img, at, frames=1, ms=0, when=None, base=None, foot=R.PROP_FOOT):
        p = {'sprite': sprite, 'img': img, 'at': at, 'size': (img.w // frames, img.h),
             'base': base if base is not None else at[1] + img.h - 1, 'foot': foot}
        if frames > 1:
            p.update(frames=frames, ms=ms)
        if when:
            p['when'] = when
        props.append(p)

    frames, ms = STRIPS['desk']
    prop('desk', strip([desk_frame(p) for p in ('rest', 'write', 'breathe', 'stamp', 'look')]), DESK_AT, frames, ms)
    prop('board', wall_board(), BOARD_AT)
    base = BOARD_AT[1] + BOARD[1]                                                  # (the posters over the board, a row in front)
    for pid, at in zip(POSTS, SLOTS):
        place(pid, 'Town project', 'poster-0', poster(), at, (at[0] + POSTER[0] // 2, SPOT_Y), whole=True, base=base)
    place('bingo', 'Bingo', 'bingo', easel(), EASEL_AT, BINGO_SPOT)
    place('door', 'Door', 'door', door(), (MID - 12, ROOM[3] - 18), (MID, ROOM[3] - 11), 'down')
    for at in PEWS:
        prop('pew', pew(), at)
    for at in PALMS:
        img, at2 = fit(palm(), at)
        prop('palm', img, at2)
    img, at2 = fit(archive(), ARCHIVE_AT)
    prop('archive', img, at2)
    img, at2 = fit(town_model(), MODEL_AT)
    prop('model', img, at2)
    for project, (fx, fy) in zip(HUNG, FRAMES_AT):                                  # the pictures, each once its building stands
        prop(f'built-{project}', painting(project), (fx + 3, fy + 3), when=f'built:{project}', base=0, foot=0)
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
    bx0, by1 = BOARD_AT[0], BOARD_AT[1] + BOARD[1] - 1
    return {'desk': (DESK_AT[0] + 1, DESK_AT[1] + 26, DESK_AT[0] + 98, DESK_AT[1] + 73),
            'board': (bx0 + 6, by1 - 8, bx0 + BOARD[0] - 7, by1),
            'bingo': (b['at'][0] + 4, b['base'] - 6, b['at'][0] + b['size'][0] - 5, b['base'])}


HEADER = """\
// The inside of the town hall: a room of the Plaza the player walks around in, once the town hall is built (the owner's
// idea, 2026-12-30: the town's projects are given in here, on a board, several at once). It is read like the jeweler
// (js/data/jeweler.js). The places "town", "town2" and "town3" are the posters on the project board: js/ui/town.js puts
// up the projects posted (js/game/town.js townPosted), each at the marks it reached (`stages`), `empty` where none is,
// and opens the town's window at the one walked up to; "bingo" the week's card (js/ui/bingo.js). The props with a `when`
// are the pictures on the wall of the buildings built: js/ui/town.js shows those that stand ("built:<id>").
//
// Written by tools/art/build.py (tools/art/townhall.py), which also draws the pictures: change it there.
"""


def prop_entry(p):
    """A prop as js/data/townhall.js has it: a picture of a building built shows only once it stands (`when`)."""
    return {**R._prop(p), **({'when': p['when']} if p.get('when') else {})}


def build(root, sheets):
    """Draws everything, writes js/data/townhall.js, and returns one line saying what was made."""
    out_dir = os.path.join(root, 'assets', 'townhall')
    os.makedirs(out_dir, exist_ok=True)
    places, props = scene()
    stages, pics = posters()
    rows = R.walk_rows(props, feet(places), FLOOR, (W, H))
    ground, front = land()
    for p in list(places.values()) + props:
        if p['sprite'] == 'door' or p['sprite'].startswith('poster') or p.get('when'):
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
    hung = {'built:townhall', 'built:clocktower'}                                  # (and two pictures hung)
    todo = [(p['base'], i, crop(p['img'], 0, 0, p['size'][0] - 1, p['size'][1] - 1), p['at']) for i, p in enumerate(list(sample.values()) + props)
            if p.get('when', 'built:townhall') in hung]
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
             '    "props": [\n' + ',\n'.join(f'        {flat(prop_entry(v))}' for v in props) + '\n    ]']
    with open(os.path.join(root, 'js', 'data', 'townhall.js'), 'w', encoding='utf-8', newline='\n') as f:
        f.write(HEADER + 'export const TOWNHALL = {\n' + ',\n'.join(lines) + '\n};\n')
    return f'townhall {W}x{H}: {len(places)} places, {len(props)} props, {len(pics)} posters, {reached} squares to walk on'


if __name__ == '__main__':
    sheets = os.path.join(ROOT, 'build', 'sheets')
    os.makedirs(sheets, exist_ok=True)
    print(build(ROOT, sheets))
