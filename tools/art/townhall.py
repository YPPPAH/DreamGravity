"""The inside of the Plaza's town hall: a room the player walks around in, read like the jeweler (tools/art/jeweler.py).

The owner's idea (2026-12-30): once the town hall stands, the town's projects are given inside it, not on lots around
town: "inside the th we could do a board where multiple projects are posted and when one is fulfilled it drops in the
game". Then (the same day, their pick of layout B, "a meeting hall"): the board up against the back wall, the clerk to
the side, every prop drawn properly; and after seeing it, "the th feels like a church and the desk is facing the void,
the exit arrow does not match the carpet": so no pews in rows and no aisle, a council's table instead, the clerk's
counter facing the hall, a red rug at the door the way-out mat matches. One room seen from above and a little from the
front, dressed as the hall outside (tools/art/townlot.py): a cream back wall under a stone cornice, oak panelling
below; a floor of cream and grey marble squares.

At the back the project board, under the town's clock in its carved crest: up to three posters pinned on it ("town",
"town2", "town3": js/ui/town.js puts up each project posted, js/game/town.js townPosted), each the project's building as
its plan, rising with each mark (bronze, silver, gold), the three medals at its foot; a place with no project shows only
its pin. Either side of it on the wall, gilt frames under picture lights: a picture of each building the town built
hangs in its own once it stands (`when`: js/ui/town.js), the frames still empty wait for the next. Back left the clerk
at the counter, facing the hall (decoration: writing in the town's book, stamping letters), right the bingo board on its
easel ("bingo": the week's card, js/ui/bingo.js). In the middle the council's table on a green rug, chairs round it. By
the door, on its red rug, the town's archive and a palm on the left, a coat stand and the town in miniature under glass
on the right. No menu: one walks up to a thing.

build() draws the pictures into assets/townhall/, writes js/data/townhall.js and a picture of the whole room into
build/sheets/.
"""
import json
import math
import os
import sys

from px import Img, blend, load_png
from world import CELL, GOLD, GOLD_D, GOLD_L, WOOD, WOOD_D, WOOD_DD, WOOD_L, cast, crop, ell, fit, halve, outline, paint, rect, shade, strip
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
EASEL_AT, BINGO_SPOT = (262, 80), (291, 164)            # the bingo board on its easel, right, close to the back wall (the owner: "a bit backwards")
ARCHIVE_AT = (33, 214)                  # the town's archive, by the door on the left: a glass-fronted cabinet of ledgers
DESK_W = 68                             # the counter's width (it stands left of the board)
DESK_AT = (30, 74)                      # the clerk's counter against the back wall, left, facing the hall (a prop: the clerk behind it)
STRIPS = {'desk': (5, 700)}
TO = {'door': 'plaza'}
UNDER = {'door'}
TABLE = (132, 60)                       # the council's table in the middle, its chairs round it
TABLE_AT = (MID + 18 - TABLE[0] // 2, 150)
RUG = (TABLE_AT[0] - 8, TABLE_AT[1] + 8, TABLE_AT[0] + TABLE[0] + 7, TABLE_AT[1] + TABLE[1] + 4)   # green, under it
ENTRY = (MID - 28, ROOM[3] - WALL - 30, MID + 27, ROOM[3] - WALL)                 # the red rug inside the door
PALMS = ((104, 246),)                   # by the archive
STAND_AT = (210, 238)                   # the coat stand, right of the door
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
def _round(x0, y0, x1, y1, r=3):
    """A box with its corners cut round."""
    pts = rect(x0, y0, x1, y1)
    for cx, cy, sx, sy in ((x0, y0, 1, 1), (x1, y0, -1, 1), (x0, y1, 1, -1), (x1, y1, -1, -1)):
        for k in range(r):
            for j in range(r - k):
                pts.discard((cx + sx * j, cy + sy * k))
    return pts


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
    def rug(box, r, base, alt, edge, line, line_d, flower):
        """A rug, its corners round: a dark edge, a gold line, a field of small flowers."""
        x0_, y0_, x1_, y1_ = box
        pts = _round(x0_, y0_, x1_, y1_, r)
        inner = _round(x0_ + 2, y0_ + 2, x1_ - 2, y1_ - 2, max(1, r - 2))
        field = _round(x0_ + 5, y0_ + 5, x1_ - 5, y1_ - 5, max(1, r - 4))
        for x, y in pts:
            if (x, y) not in inner:
                c = edge if (x, y) not in _round(x0_ + 1, y0_ + 1, x1_ - 1, y1_ - 1, max(1, r - 1)) else base
            elif (x, y) not in _round(x0_ + 3, y0_ + 3, x1_ - 3, y1_ - 3, max(1, r - 3)):
                c = line
            elif (x, y) not in _round(x0_ + 4, y0_ + 4, x1_ - 4, y1_ - 4, max(1, r - 3)):
                c = line_d
            elif (x, y) not in field:
                c = base
            else:
                u, v = (x - x0_ - 7) % 10, (y - y0_ - 7) % 10
                c = base if (u + v) % 2 == 0 else alt
                if (u, v) in ((5, 4), (4, 5), (6, 5), (5, 6)):
                    c = flower
            g.put(x, y, c)
    rug(RUG, 8, '#2f5a3a', '#2a5234', '#16301e', GOLD, GOLD_D, '#6a8a4a')              # green, under the council's table
    rug(ENTRY, 4, RED, '#ac3e2a', RED_D, GOLD, GOLD_D, RED_L)                            # red, inside the door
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
    sill = RED_D                                                                   # (the way out: the rug's red, on out)
    paint(g, rect(d0, y1 - WALL + 1, d1, y1), sill)
    paint(g, rect(d0 + 2, y1 - WALL + 1, d1 - 2, y1 - WALL + 1), RED)
    paint(g, rect(d0, y1 - WALL + 1, d0 + 1, y1) | rect(d1 - 1, y1 - WALL + 1, d1, y1), WOOD_D)
    for y in range(y1 + 1, y1 + 7):
        for x in range(d0 + 2 + (y - y1), d1 - 1 - (y - y1)):
            if y < y1 + 3 or (x + y) % 2 == 0:
                g.put(x, y, blend(sill, DARK, (y - y1) / 8))
    return g, Img(W, H)


# ------------------------------------------------------------- what stands in it
def counter():
    """The clerk's counter, seen from the front: a green leather top, the front in carved panels and the town's gold
    house; the clerk stands behind it (desk_frame), the rack of pigeonholes for letters behind them."""
    w, h = DESK_W, 40
    im = Img(w, h)
    shade(im, rect(0, 0, w - 1, 9), OAK_L, OAK_HL, OAK)                              # the top: oak, green leather inset
    paint(im, rect(3, 2, w - 4, 7), GREEN)
    paint(im, rect(3, 2, w - 4, 2), GREEN_L)
    paint(im, rect(3, 7, w - 4, 7), '#2e5530')
    paint(im, rect(0, 10, w - 1, 11), OAK_D)                                          # its edge
    paint(im, rect(0, 10, w - 1, 10), GOLD_D)
    shade(im, rect(1, 12, w - 2, h - 3), OAK, OAK_L, OAK_D)                          # the front: carved panels
    for x in (4, 25, 46):
        x1 = x + 17
        paint(im, rect(x, 15, x1, h - 7), OAK_D)
        paint(im, rect(x + 1, 16, x1, h - 7), OAK)
        paint(im, rect(x + 1, 16, x1 - 1, 16) | rect(x + 1, 16, x + 1, h - 8), OAK_L)
        paint(im, rect(x + 3, 18, x1 - 2, h - 9), OAK_D)
        paint(im, rect(x + 4, 19, x1 - 2, h - 9), OAK)
        paint(im, rect(x + 4, 19, x1 - 3, 19), OAK_L)
    cx = w // 2                                                                      # the town's gold house in the middle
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
    w, h = 48, 32
    im = Img(w, h)
    shade(im, rect(0, 0, w - 1, h - 1), OAK, OAK_L, OAK_D)
    paint(im, rect(0, 0, w - 1, 1), OAK_HL)
    for r in range(3):
        for c in range(5):
            x, y = 3 + c * 9, 4 + r * 8
            paint(im, rect(x, y, x + 7, y + 6), '#2a1e18')
            k = (r * 5 + c) * 7 % 5 if (r, c) != (1, 2) else 4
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
    """The clerk at the counter, facing the hall: `pose` 'rest' / 'breathe', 'write' (the quill down on the book),
    'look' (it raised, the book read over), 'stamp' (the stamp down on a letter)."""
    w = DESK_W
    out = Img(w, 74)
    out.paste(rack(), (w - 48) // 2, 0)
    who = Img(20, 30)
    who.paste(herodata.figure(**CLERK, view='down'), 0, 1 if pose == 'breathe' else 0)
    out.paste(outline(who), (w - 20) // 2, 7)
    c = counter()
    out.paste(outline(c), 0, 34)
    t = Img(w, 20)                                                                    # what lies on the top
    paint(t, rect(23, 2, 44, 7), PAPER)                                              # the town's book, open
    paint(t, rect(23, 2, 44, 2), '#fffaf0')
    paint(t, rect(33, 2, 34, 7), PAPER_D)
    for y in (4, 6):
        paint(t, rect(25, y, 31, y) | rect(36, y, 42, y), '#9a9080')
    paint(t, rect(22, 8, 45, 8), RED_D)
    paint(t, {(22, 7), (45, 7)}, RED)
    paint(t, rect(48, 2, 52, 6), INK)                                                  # the inkwell
    paint(t, rect(49, 1, 51, 1), '#4a4a5a')
    t.put(49, 3, '#5a5a7a')
    for k in range(4):                                                               # letters in a pile, a red seal
        paint(t, rect(3 + k % 2, 6 - k * 2, 11 + k % 2, 7 - k * 2), PAPER if k % 2 == 0 else PAPER_D)
    t.put(8, 1, RED)
    t.put(7, 1, RED_D)
    paint(t, rect(13, 4, 19, 7), '#2a2a3a')                                           # the ink pad
    paint(t, rect(14, 4, 18, 5), RED_D)
    if pose == 'stamp':
        paint(t, rect(14, 0, 17, 3), RED)
        paint(t, rect(15, 0, 16, 1), OAK_D)
    else:
        paint(t, rect(15, 0, 17, 2), OAK_D)                                           # the stamp, standing on the pad
        paint(t, rect(15, 3, 17, 3), RED)
        t.put(16, 0, OAK_L)
    paint(t, ell(59.5, 4, 3.2, 2.6), GOLD)                                             # the bell
    paint(t, {(58, 3), (59, 2)}, GOLD_L)
    paint(t, rect(59, 0, 60, 1), GOLD_D)
    paint(t, rect(56, 6, 63, 7), GOLD_D)
    if pose == 'write':                                                              # the quill: on the page, or raised
        paint(t, {(38 + k, 5 - k) for k in range(6)}, '#f4f0e6')
        paint(t, {(39 + k, 5 - k) for k in range(5)}, '#d8d0c0')
        t.put(37, 6, INK)
    out.paste(outline(t), 0, 30)
    if pose != 'write':                                                              # the quill stands in the inkwell
        paint(out, {(51 + k // 3, 31 - k) for k in range(8)}, '#f4f0e6')
        paint(out, {(52 + k // 3, 31 - k) for k in range(6)}, '#d8d0c0')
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


def _chair_front(im, x, y):
    """A council chair across the table, seen from the front: a tall back of green leather, gold studs, an oak crest."""
    shade(im, rect(x, y + 2, x + 13, y + 15), OAK, OAK_L, OAK_D)                      # the frame
    paint(im, _round(x + 1, y, x + 12, y + 3, 2), OAK_L)                               # its crest, curved
    paint(im, rect(x + 3, y, x + 10, y), OAK_HL)
    shade(im, rect(x + 2, y + 4, x + 11, y + 14), GREEN, GREEN_L, '#2e5530')           # the leather
    for k in range(x + 3, x + 11, 2):
        im.put(k, y + 4, GOLD)
    for k in range(y + 6, y + 14, 2):
        im.put(x + 2, k, GOLD)
        im.put(x + 11, k, GOLD_D)
    paint(im, rect(x + 5, y + 7, x + 8, y + 7), '#2e5530')                             # a button tuft
    im.put(x + 6, y + 9, '#2e5530')


def _chair_back(im, x, y):
    """A council chair on this side, seen from behind: the oak back, its top rail curved, the seat's leather peeping."""
    paint(im, rect(x + 1, y + 13, x + 12, y + 14), GREEN)                              # the seat, either side of the back
    shade(im, rect(x, y + 2, x + 13, y + 12), OAK, OAK_L, OAK_D)
    paint(im, _round(x, y, x + 13, y + 3, 2), OAK_L)
    paint(im, rect(x + 2, y, x + 11, y), OAK_HL)
    for k in (x + 4, x + 6, x + 8):                                                    # the back's slats
        paint(im, rect(k, y + 4, k, y + 10), OAK_D)
    paint(im, rect(x + 2, y + 11, x + 11, y + 11), OAK_DD)
    paint(im, rect(x, y + 13, x + 1, y + 18) | rect(x + 12, y + 13, x + 13, y + 18), OAK_D)   # the back legs
    paint(im, rect(x, y + 18, x + 1, y + 18) | rect(x + 12, y + 18, x + 13, y + 18), OAK_DD)


def _chair_side(im, x, y, flip):
    """A chair at the table's end, seen from the side: its tall back edge on, the leather seat toward the table."""
    bx = x + (7 if flip else 0)
    shade(im, rect(bx, y - 6, bx + 2, y + 22), OAK_L, OAK_HL, OAK_D)                  # the back post, high
    paint(im, rect(bx, y - 6, bx + 2, y - 6), OAK_HL)
    paint(im, rect(bx, y - 3, bx + 2, y + 8), GREEN)                                   # its leather, edge on
    paint(im, rect(bx + (0 if flip else 2), y - 3, bx + (0 if flip else 2), y + 8), '#2e5530')
    paint(im, rect(x, y + 12, x + 9, y + 14), GREEN)                                   # the seat
    paint(im, rect(x, y + 12, x + 9, y + 12), GREEN_L)
    paint(im, rect(x, y + 15, x + 9, y + 15), OAK_D)
    for lx in (x, x + 8):
        paint(im, rect(lx, y + 16, lx + 1, y + 22), OAK_D)


def door():
    """The way out: a mat of the entrance rug's red, gold at its ends, a gold arrow pointing out (as the Museum's)."""
    im = Img(24, 12)
    shade(im, rect(1, 1, 22, 10), RED, RED_L, RED_D)
    paint(im, rect(2, 2, 2, 9) | rect(21, 2, 21, 9), GOLD_D)
    paint(im, rect(11, 2, 12, 5), GOLD_L)                                    # the arrow's shaft, then its head
    for y, (a, b) in enumerate(((8, 15), (9, 14), (10, 13), (11, 12)), 6):
        paint(im, rect(a, y, b, y), GOLD_L)
    return outline(im, '#4a1a10')


def coat_stand():
    """An oak coat stand by the door, three hooks at its top: a bowler and a striped scarf on the left, a long plum coat
    hung by its collar on the right, an umbrella leaning at its feet."""
    w, h = 22, 48
    im = Img(w, h)
    px_ = 10
    shade(im, rect(px_, 5, px_ + 1, 43), OAK_L, OAK_HL, OAK_D)                        # the pole, turned at the top
    paint(im, rect(px_ - 1, 1, px_ + 2, 3) | rect(px_, 0, px_ + 1, 0), OAK_L)
    paint(im, rect(px_, 1, px_ + 1, 1), OAK_HL)
    paint(im, rect(px_ - 1, 4, px_ + 2, 4), OAK_D)
    paint(im, {(px_ - 2, 6), (px_ - 3, 5), (px_ - 4, 5), (px_ + 3, 6), (px_ + 4, 5), (px_ + 5, 5)}, OAK_D)   # the hooks
    paint(im, rect(px_ - 1, 38, px_ + 2, 39), OAK_D)                                  # the collar, then three feet
    paint(im, {(px_ - 2 - k, 40 + k) for k in range(5)} | {(px_ + 3 + k, 40 + k) for k in range(5)} | rect(px_, 40, px_ + 1, 45), OAK_D)
    paint(im, {(px_ - 3 - k, 40 + k) for k in range(4)} | {(px_ + 2 + k, 40 + k) for k in range(4)}, OAK)
    # the coat: hung by its collar from the right hook, shoulders falling, wider to its hem
    coat = set()
    for y in range(7, 35):
        half = 2 if y < 9 else 3 if y < 11 else 4 if y < 24 else 5
        cx = px_ + 6
        coat |= rect(cx - half, y, cx + half - (1 if y < 11 else 0), y)
    shade(im, coat, '#6a3a72', '#8a5a92', '#42244a')
    paint(im, rect(px_ + 5, 7, px_ + 7, 9), '#42244a')                                  # its collar
    paint(im, {(px_ + 5, 10), (px_ + 7, 10)}, '#2a1430')
    paint(im, rect(px_ + 6, 11, px_ + 6, 34), '#42244a')                                # the opening, buttons
    for y in (14, 19, 24):
        im.put(px_ + 7, y, GOLD)
    paint(im, rect(px_ + 9, 13, px_ + 9, 29), '#52305a')                                # a sleeve, hanging
    paint(im, rect(px_ + 8, 30, px_ + 10, 31), '#e8c8a8')                               # (a glove peeping)
    paint(im, {(px_ + 2, 34), (px_ + 4, 34), (px_ + 8, 34), (px_ + 10, 34)}, '#42244a')   # its hem
    # the bowler on the left hook, a striped scarf under it
    paint(im, rect(px_ - 8, 1, px_ - 4, 3) | rect(px_ - 7, 0, px_ - 5, 0), INK)
    paint(im, rect(px_ - 7, 0, px_ - 6, 1), '#4a4a5a')
    paint(im, rect(px_ - 8, 3, px_ - 4, 3), RED_D)
    paint(im, rect(px_ - 10, 4, px_ - 2, 4), INK)
    scarf = rect(px_ - 6, 6, px_ - 4, 22) | rect(px_ - 9, 6, px_ - 7, 17)
    for x, y in scarf:
        im.put(x, y, RED if (y // 2) % 2 == 0 else '#e8c048')
    paint(im, rect(px_ - 9, 6, px_ - 4, 6), '#e8c048')
    paint(im, {(px_ - 6, 23), (px_ - 4, 23), (px_ - 9, 18), (px_ - 7, 18)}, RED_D)      # fringe
    # an umbrella leaning at its feet: the crook, the furled canopy, the tip
    paint(im, {(1, 22), (2, 21), (3, 21), (4, 22), (4, 23)}, OAK_D)
    paint(im, {(1 + k // 6, 23 + k) for k in range(22)}, INK)
    canopy = {(x + k // 7, 28 + k) for k in range(14) for x in (0, 1, 2) if x - (1 if k < 3 or k > 10 else 0) >= 0}
    paint(im, canopy, GLASS_D)
    paint(im, {(0 + k // 7, 28 + k) for k in range(14)}, GLASS)
    return outline(im)


def council_table():
    """The council's table in the middle of the hall, where the town's projects are talked over: an oval of polished
    oak with a green leather top and a gold line, three chairs across it, three on this side, one at each end; on it
    an open ledger, papers, an inkwell and quill, the gavel on its block, a water jug and glasses, a little town flag."""
    w, h = TABLE
    im = Img(w, h)
    tx0, tx1, ty0, ty1 = 10, w - 11, 12, 38                                           # the top
    for x in (26, 59, 92):                                                             # the chairs across, behind it
        _chair_front(im, x, 0)
    _chair_side(im, 0, 14, False)
    _chair_side(im, w - 10, 14, True)
    top = _round(tx0, ty0, tx1, ty1, 6)
    shade(im, top, OAK_L, OAK_HL, OAK_D, 1, 1)
    paint(im, _round(tx0 + 4, ty0 + 3, tx1 - 4, ty1 - 4, 4), GREEN)                    # the leather, a gold line round it
    paint(im, _round(tx0 + 4, ty0 + 3, tx1 - 4, ty1 - 4, 4) - _round(tx0 + 5, ty0 + 4, tx1 - 5, ty1 - 5, 3), GOLD_D)
    paint(im, rect(tx0 + 9, ty0 + 5, tx1 - 9, ty0 + 5), GREEN_L)
    apron = rect(tx0 + 2, ty1 + 1, tx1 - 2, ty1 + 4) - {(tx0 + 2, ty1 + 4), (tx1 - 2, ty1 + 4)}
    paint(im, apron, OAK_D)
    paint(im, rect(tx0 + 3, ty1 + 1, tx1 - 3, ty1 + 1), OAK)
    paint(im, rect(tx0 + 4, ty1 + 5, tx1 - 4, ty1 + 9), '#2a1c14')                    # the dark under it
    for lx in (tx0 + 8, tx1 - 10):                                                      # two thick legs at the ends
        shade(im, rect(lx, ty1 + 5, lx + 2, ty1 + 12), OAK, OAK_L, OAK_D)
    # what lies on it
    lx, ly = 50, 18                                                                     # the open ledger
    paint(im, rect(lx, ly, lx + 15, ly + 9), PAPER)
    paint(im, rect(lx + 7, ly, lx + 8, ly + 9), PAPER_D)
    paint(im, rect(lx, ly + 10, lx + 15, ly + 10), '#7a3a2a')
    for k in range(ly + 2, ly + 9, 2):
        paint(im, rect(lx + 2, k, lx + 5, k) | rect(lx + 10, k, lx + 13, k), '#9a907a')
    for px_, py_ in ((22, 17), (27, 23), (88, 18)):                                       # loose papers, a plan among them
        paint(im, rect(px_, py_, px_ + 8, py_ + 6), PAPER)
        paint(im, rect(px_, py_ + 6, px_ + 8, py_ + 6), PAPER_D)
        paint(im, rect(px_ + 2, py_ + 2, px_ + 6, py_ + 2) | rect(px_ + 2, py_ + 4, px_ + 5, py_ + 4), '#9a907a')
    paint(im, rect(88, 18, 96, 24), PLAN)
    paint(im, rect(89, 19, 95, 19) | rect(89, 19, 89, 23) | rect(92, 21, 95, 21), PLAN_L)
    paint(im, rect(70, 22, 72, 25), INK)                                                 # the inkwell, a quill in it
    paint(im, rect(70, 22, 72, 22), '#5a5a6a')
    paint(im, {(73, 21), (74, 20), (75, 19), (76, 18), (74, 19), (75, 18)}, '#f4f0e8')
    paint(im, rect(100, 27, 107, 29), OAK_DD)                                             # the gavel on its block
    paint(im, rect(101, 26, 106, 26), OAK_D)
    paint(im, rect(101, 22, 106, 24), OAK_L)
    paint(im, rect(101, 22, 106, 22), OAK_HL)
    paint(im, rect(103, 25, 104, 27) | rect(105, 24, 109, 24), OAK_D)
    paint(im, rect(36, 15, 38, 21), GLASS_L)                                              # the water jug and two glasses
    paint(im, rect(36, 15, 38, 15) | {(39, 16), (39, 17)}, '#ffffff')
    paint(im, rect(37, 18, 38, 21), GLASS)
    for gx in (41, 44):
        paint(im, rect(gx, 19, gx + 1, 21), GLASS_L)
        im.put(gx, 21, GLASS)
    paint(im, rect(65, 7, 65, 20), GOLD_D)                                                # the town's little flag
    paint(im, rect(66, 7, 72, 11), RED)
    paint(im, rect(66, 7, 72, 7), RED_L)
    paint(im, {(68, 9), (69, 9), (70, 9), (69, 8)}, GOLD_L)
    paint(im, rect(63, 20, 67, 21), GOLD)
    for x in (26, 59, 92):                                                               # the chairs on this side, in front
        _chair_back(im, x, 33)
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
    prop('table', council_table(), TABLE_AT)
    img, at2 = fit(coat_stand(), STAND_AT)
    prop('stand', img, at2)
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
    return {'desk': (DESK_AT[0] + 1, DESK_AT[1] + 26, DESK_AT[0] + DESK_W - 2, DESK_AT[1] + 73),
            'board': (bx0 + 6, by1 - 8, bx0 + BOARD[0] - 7, by1),
            'bingo': (b['at'][0] + 4, b['base'] - 6, b['at'][0] + b['size'][0] - 5, b['base']),
            'table': (TABLE_AT[0] + 1, TABLE_AT[1] + 14, TABLE_AT[0] + TABLE[0] - 2, TABLE_AT[1] + TABLE[1] - 6)}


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
