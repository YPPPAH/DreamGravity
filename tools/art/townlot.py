"""The town's lot on the Plaza (js/game/town.js), the top row's middle: a roped-off plot of earth where a project is built each week, with the
give board in front of it. Its picture grows a stage with each mark reached (none, bronze, silver, gold); every stage of
every project is drawn on the same canvas (W x H), so the page only swaps the picture (js/ui/town.js, world.setSprite).

    stage 0   the plot: stakes and a rope round it, a pile of planks and a crate; the board with its plan
    stage 1   the foundation laid, and stuff for the next part
    stage 2   the frame up in scaffolding
    stage 3   done: painted, roofed, a pennant flying

The board's three sockets light bronze, silver and gold with the marks. Each piece is drawn on its own (one function
each), then put together. plaza.py places it and writes it into js/data/plaza.js (its `stages`).

    python3 tools/art/townlot.py        writes build/sheets/townlot.png to look at (4x)
"""
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)

from px import D, Img, blend, col, hx, sheet  # noqa: E402
from world import (GOLD, GOLD_D, GOLD_L, LEAF, LEAF_D, LEAF_DD, LEAF_L, LEAF_LL, STONE, STONE_D, STONE_DD, STONE_L, WOOD, WOOD_D,  # noqa: E402
                   WOOD_DD, WOOD_L, DIRT, DIRT_D, DIRT_DD, DIRT_L, dither, edge, ell, outline, paint, poly, rect, shade)
import winter  # noqa: E402

W, H = 120, 96                     # the canvas of every stage: the top row's middle, where the Library and the Magic shop stood
PROJECTS = ('townhall', 'clocktower', 'garden')     # (as js/data/tuning/town.js projects)
STAGES = 4
# The clock tower, the garden and the board were drawn for the lot's first canvas (72 x 78, at the Plaza's left side):
# they keep their numbers there (FOOT, CX) and are moved by OLD onto this one. The town hall is drawn on this one (HC).
OLD = (28, 18)
BOARD_AT = (0, 18)                 # (the board keeps the front left corner)
FOOT = 72                          # the old canvas's front edge, where things stand
CX = 43                            # the old canvas's middle of what is built
CXN = CX + OLD[0]                  # the same middle on this canvas
PLOT = (3, 75, W - 4, 95)          # the plot of earth: x0, y0, x1, y1 (its front on the canvas's foot)
BRONZE, BRONZE_L, BRONZE_D = '#c07a3a', '#e8a868', '#7a4418'
SILVER, SILVER_L, SILVER_D = '#c8d0e0', '#f4f8ff', '#7a8298'
RED, RED_L, RED_D = '#c8382a', '#f0704a', '#8a2424'
CREAM, CREAM_D = '#f6ecd8', '#cfc4ac'
PAPER, PAPER_D, INK = '#4a7ab8', '#34588a', '#d8ecff'     # the plan: white lines on blue paper
SLATE, SLATE_L, SLATE_D = '#4a5a7a', '#6f82a6', '#323e56'
ROPE = '#d8c08a'


def lay(base, *layers):
    """Pictures put one over the other, each already outlined (things in front last)."""
    out = base.copy()
    for im in layers:
        out.paste(im)
    return out


# ------------------------------------------------------------------ the ground and what every stage has
def plot():
    """The plot of trodden earth, its rim a little darker: drawn without an outline."""
    im = Img(W, H)
    x0, y0, x1, y1 = PLOT
    area = poly([(x0 + 2, y0), (x1 - 2, y0), (x1, y0 + 2), (x1, y1 - 2), (x1 - 2, y1), (x0 + 2, y1), (x0, y1 - 2), (x0, y0 + 2)])
    paint(im, area, DIRT)
    for x, y in area:                                  # tread marks and small stones
        n = (x * 7 + y * 13) % 23
        if n == 0:
            im.put(x, y, DIRT_L)
        elif n in (5, 11) and (x + y) % 3:
            im.put(x, y, DIRT_D)
    paint(im, edge(area, 0, -1) | edge(area, -1, 0), DIRT_D)
    paint(im, edge(area, 0, 1) | edge(area, 1, 0), DIRT_DD)
    for x, y in ((14, 80), (30, 88), (52, 84), (61, 91), (22, 92), (80, 79), (98, 87), (110, 82)):
        paint(im, {(x, y), (x + 1, y)}, STONE_L)
        im.put(x, y + 1, STONE_D)
    return im


def stakes():
    """Stakes at the plot's back corners and its front right one, a rope between them, and along the front from the
    right front stake to the board's post."""
    im = Img(W, H)
    x0, y0, x1, y1 = PLOT
    posts = ((x0 + 4, y0 + 2), (x1 - 4, y0 + 2), (x1 - 4, y1 - 2))
    for x, y in posts:
        paint(im, rect(x, y - 7, x + 1, y), WOOD)
        im.put(x, y - 7, WOOD_L)
        paint(im, rect(x + 1, y - 6, x + 1, y), WOOD_D)
    for (a, b), (c, d) in (((x0 + 5, y0 - 3), (x1 - 4, y0 - 3)), ((x1 - 3, y0 - 3), (x1 - 3, y1 - 7))):
        n = max(abs(c - a), abs(d - b))
        for i in range(n + 1):
            x, y = a + (c - a) * i // n, b + (d - b) * i // n
            sag = 0 if d != b else (1 if 0.2 < i / n < 0.8 else 0)
            im.put(x, y + sag, ROPE)
    for x in range(22, x1 - 4):
        im.put(x, y1 - 6 + (1 if 30 < x < x1 - 12 else 0), ROPE)
    return outline(im)


def moved(im, at):
    """A picture of the old canvas put on this one at `at`."""
    out = Img(W, H)
    out.paste(im, *at)
    return out


def board(marks):
    """The give board at the front left: a frame on two posts, the plan pinned on it, and three sockets under it
    that light bronze, silver and gold as the marks are reached (`marks`: how many)."""
    im = Img(W, H)
    for x in (4, 18):                                  # posts
        paint(im, rect(x, 50, x + 1, 76), WOOD)
        paint(im, rect(x, 50, x, 76), WOOD_L)
    paint(im, rect(1, 47, 22, 69), WOOD_DD)            # the frame
    paint(im, rect(2, 48, 21, 68), WOOD)
    paint(im, rect(2, 48, 21, 48), WOOD_L)
    paint(im, rect(3, 49, 20, 63), '#e8d4a8')          # cork
    dither(im, rect(3, 49, 20, 63), '#d4bc8a')
    paint(im, rect(5, 50, 18, 61), PAPER)              # the plan: blue paper, a house drawn on it in white
    paint(im, rect(5, 61, 18, 61), PAPER_D)
    plan = rect(8, 55, 15, 59) - rect(9, 56, 14, 58)
    paint(im, plan, INK)
    for i in range(4):
        paint(im, {(8 + i, 54 - i), (15 - i, 54 - i)}, INK)
    paint(im, rect(11, 57, 12, 59), INK)
    paint(im, {(6, 52), (17, 52)}, INK)                # its measures
    paint(im, {(11, 50), (12, 50)}, RED)               # a red pin
    im.put(11, 49, RED_L)
    for i, (c, l, d) in enumerate(((BRONZE, BRONZE_L, BRONZE_D), (SILVER, SILVER_L, SILVER_D), (GOLD, GOLD_L, GOLD_D))):
        x = 5 + i * 6                                  # the sockets: dark till their mark is reached
        dot = ell(x + 1.5, 66, 2.2)
        if i < marks:
            paint(im, dot, c)
            paint(im, {(x + 1, 65), (x, 66)}, l)
            paint(im, {(x + 2, 67), (x + 3, 66)}, d)
        else:
            paint(im, dot, '#3a2a1c')
            im.put(x + 1, 65, WOOD_D)
    paint(im, rect(1, 46, 22, 46), WOOD_D)             # a little roof over it
    paint(im, rect(0, 45, 23, 45), WOOD_L)
    return outline(im)


def planks(x0, y0, n=4, long=14):
    """A pile of planks, seen from the front: `n` of them, each a little shorter than the one under it."""
    im = Img(W, H)
    for i in range(n):
        y = y0 - i * 2
        a, b = x0 + i, x0 + long - i % 2
        paint(im, rect(a, y - 1, b, y), WOOD_L if i % 2 else '#c89058')
        paint(im, rect(a, y, b, y), WOOD)
        im.put(b, y - 1, WOOD_D)
    return outline(im)


def crate(x0, y0, w=8, h=7):
    """A crate standing with its foot at y0."""
    im = Img(W, H)
    top = y0 - h + 1
    paint(im, rect(x0, top, x0 + w - 1, y0), WOOD)
    paint(im, rect(x0, top, x0 + w - 1, top), WOOD_L)
    paint(im, rect(x0, top + 2, x0 + w - 1, top + 2) | rect(x0, y0 - 1, x0 + w - 1, y0 - 1), WOOD_D)
    for i in range(1, h - 3):                          # a brace across
        im.put(x0 + 1 + (i * (w - 3)) // (h - 4), top + 2 + i, WOOD_DD)
    return outline(im)


def sacks(x0, y0, c='#cdb88a'):
    """Two sacks side by side (of sand, of seed), their feet at y0."""
    im = Img(W, H)
    for k, (dx, ht) in enumerate(((0, 7), (6, 6))):
        body = ell(x0 + dx + 3, y0 - ht / 2 + .5, 3.3, ht / 2)
        paint(im, body, c)
        paint(im, {(x, y) for x, y in body if x - (x0 + dx) > 3 and y > y0 - ht / 2}, blend(col(c), col('#5a4630'), .35))
        paint(im, {(x0 + dx + 2, y0 - ht + 1), (x0 + dx + 4, y0 - ht + 1), (x0 + dx + 3, y0 - ht)}, blend(col(c), col('#5a4630'), .5))
    return outline(im)


def stones(x0, y0, n=3):
    """A heap of cut stone blocks."""
    im = Img(W, H)
    spots = [(0, 0), (6, 0), (3, -4), (9, -4), (6, -8)][:n]
    for dx, dy in spots:
        b = rect(x0 + dx, y0 + dy - 3, x0 + dx + 5, y0 + dy)
        shade(im, b, STONE, STONE_L, STONE_D)
    return outline(im)


def scaffold(x0, x1, top, foot=FOOT, floors=2, ladder=True):
    """Scaffolding: poles at both ends, boards across at each floor, a cross brace, and a ladder up the right."""
    im = Img(W, H)
    for x in (x0, x1):
        paint(im, rect(x, top, x, foot), '#c89058')
        im.put(x, top, WOOD_L)
    step = (foot - top) // (floors + 1) if floors else 0
    for f in range(1, floors + 1):
        y = foot - f * step
        paint(im, rect(x0 - 1, y, x1 + 1, y + 1), WOOD)
        paint(im, rect(x0 - 1, y, x1 + 1, y), WOOD_L)
        a, b = (x0 + 1, y + step - 1), (x1 - 1, y + 2)
        n = max(abs(b[0] - a[0]), abs(b[1] - a[1]))
        for i in range(n + 1):
            im.put(a[0] + (b[0] - a[0]) * i // n, a[1] + (b[1] - a[1]) * i // n, WOOD_D)
    if ladder:
        lx = x1 + 2
        paint(im, rect(lx, top + 4, lx, foot) | rect(lx + 3, top + 4, lx + 3, foot), WOOD_L)
        for y in range(top + 6, foot, 3):
            paint(im, rect(lx + 1, y, lx + 2, y), WOOD)
    return outline(im)


def pennant(x, y, c=RED, tall=7):
    """A pole with a small flag flying right, its foot at (x, y)."""
    im = Img(W, H)
    paint(im, rect(x, y - tall, x, y), WOOD_DD)
    im.put(x, y - tall - 1, GOLD_L)
    paint(im, poly([(x + 1, y - tall), (x + 7, y - tall + 2), (x + 1, y - tall + 4)]), c)
    paint(im, {(x + 1, y - tall), (x + 2, y - tall)}, blend(col(c), col('#ffffff'), .35))
    return outline(im)


def bunting(x0, x1, y, sag=3, colors=(RED, GOLD_L, '#3f9cc0', CREAM)):
    """A string of little flags between two points at height y, sagging in the middle."""
    im = Img(W, H)
    n = x1 - x0
    for i in range(n + 1):
        t = i / n
        yy = y + round(sag * 4 * t * (1 - t))
        im.put(x0 + i, yy, '#5a3820')
        if i % 4 == 1 and 0 < i < n - 1:
            c = colors[(i // 4) % len(colors)]
            paint(im, {(x0 + i, yy + 1), (x0 + i + 1, yy + 1), (x0 + i, yy + 2)}, c)
    return im                                          # (fine lines: no outline)


# ------------------------------------------------------------------ the town hall: drawn on the whole canvas (the others: on the old one, moved)
# (2026-12-30, the owner: "the th does not occupy all the space on the middle space": drawn in the middle of the plot since,
# HC, with a lower wing either side, WING wide, so that built it fills the plot from side to side)
HC = W // 2                                          # its middle
HX0, HX1 = HC - 37, HC + 37                          # its middle block's front wall
WING = 17                                            # each wing's width, beyond the middle block
WX0, WX1 = HX0 - WING, HX1 + WING                    # the wings' outer ends
WT = 40                                              # the top of its walls
WWT = 60                                             # the top of the wings' walls (one floor)
WALL, WALL_D, WALL_DD = '#efe2c6', '#cdbc98', '#a8966e'
GLASS, GLASS_L = '#34588a', '#7fa8d8'
TILE, TILE_L, TILE_D = '#b8442e', '#d8664a', '#7a2a1e'
SHADOW = '#454053'


def hall_base():
    """Its plinth of grey stone the width of the hall and its wings, and three wide steps up to the door."""
    im = Img(W, H)
    paint(im, rect(WX0 - 2, 80, WX1 + 2, 87), STONE)
    paint(im, rect(WX0 - 2, 80, WX1 + 2, 80), STONE_L)
    paint(im, rect(WX0 - 2, 84, WX1 + 2, 84), STONE_D)
    for x in range(WX0 - 2, WX1 + 3):
        if (x - WX0) % 8 == 0:
            paint(im, rect(x, 81, x, 83), STONE_D)
        if (x - WX0) % 8 == 4:
            paint(im, rect(x, 85, x, 87), STONE_D)
    paint(im, rect(WX1 - 2, 81, WX1 + 2, 87), STONE_D)
    for k, (w, y) in enumerate(((8, 88), (10, 90), (12, 92))):        # the steps, wider as they come down
        paint(im, rect(HC - w, y, HC + w, y + 1), STONE_L if k % 2 == 0 else STONE)
        paint(im, rect(HC - w, y + 1, HC + w, y + 1), STONE_D)
    return outline(im)


def hall_window(im, x, y, h=10):
    """A tall window, 7 wide: blue panes in a cream frame, a stone lintel with its keystone, a white sill."""
    paint(im, rect(x - 1, y - 1, x + 7, y + h), WALL_DD)
    paint(im, rect(x, y, x + 6, y + h - 1), GLASS)
    paint(im, rect(x, y, x, y + 2) | rect(x + 1, y, x + 1, y), GLASS_L)
    paint(im, rect(x + 3, y, x + 3, y + h - 1) | rect(x, y + h // 2, x + 6, y + h // 2), WALL)      # the glazing bars
    paint(im, rect(x - 1, y - 2, x + 7, y - 2), STONE)                                              # the lintel
    paint(im, rect(x + 2, y - 3, x + 4, y - 2), STONE_L)
    paint(im, rect(x - 2, y + h, x + 8, y + h), '#ffffff')                                          # the sill
    paint(im, rect(x - 1, y + h + 1, x + 7, y + h + 1), WALL_DD)


WINDOWS = (HX0 + 4, HX0 + 14, HX1 - 20, HX1 - 10)                    # the middle block's windows, each 7 wide


def hall_walls(done=True):
    """The front wall from the plinth up to WT: cream plaster in courses, stone quoins at its corners and round the
    middle bay, the right side in shadow, a band between the floors. Done: its windows, the doorway between two
    columns under a balcony, a tall door onto the balcony."""
    im = Img(W, H)
    paint(im, rect(HX0, WT, HX1, 79), WALL)
    for y in range(WT, 80):
        if (y - WT) % 5 == 4:
            paint(im, rect(HX0, y, HX1, y), WALL_D)
    for x0 in (HX0, HC - 14, HC + 12, HX1 - 2):                   # quoins: the corners and the middle bay's edges
        for y in range(WT, 80):
            long = ((y - WT) // 4) % 2 == 0
            xs = rect(x0, y, x0 + 2, y) if x0 in (HX0, HC - 14) or not long else rect(x0 - 1 if x0 == HX1 - 2 else x0, y, x0 + 2, y)
            if long and x0 == HX0:
                xs = rect(x0, y, x0 + 3, y)
            if long and x0 == HX1 - 2:
                xs = rect(x0 - 1, y, x0 + 2, y)
            paint(im, xs, STONE_L if (y - WT) % 4 else STONE)
    shade_x = HX1 - 6
    for x, y in rect(shade_x, WT, HX1, 79):                          # its right end in shadow
        c = im.get(x, y)
        if c[3]:
            im.put(x, y, blend(c, col(SHADOW), .22))
    paint(im, rect(HX0, 56, HX1, 57), WALL_D)                        # the band between the floors
    paint(im, rect(HX0, 56, HX1, 56), '#ffffff')
    if not done:
        for x in WINDOWS:                                            # the window holes, not glazed yet
            paint(im, rect(x, 44, x + 6, 53) | rect(x, 63, x + 6, 73), WALL_DD)
        paint(im, rect(HC - 6, 64, HC + 6, 79), WALL_DD)
        return outline(im)
    for x in WINDOWS:                                                # (mirrored about HC)
        hall_window(im, x, 44)
        hall_window(im, x, 63)
    # the doorway: an arch, a fanlight, two leaves of dark wood
    arch = rect(HC - 6, 66, HC + 6, 79) | (ell(HC, 66, 6.5, 4.5) & rect(HC - 6, 61, HC + 6, 66))
    paint(im, arch, WALL_DD)
    paint(im, rect(HC - 5, 67, HC + 5, 79), WOOD)
    paint(im, rect(HC, 67, HC, 79), WOOD_DD)
    paint(im, rect(HC - 5, 67, HC - 5, 79), WOOD_L)
    paint(im, rect(HC - 4, 69, HC - 2, 72) | rect(HC + 2, 69, HC + 4, 72) | rect(HC - 4, 74, HC - 2, 77) | rect(HC + 2, 74, HC + 4, 77), WOOD_D)
    paint(im, {(HC - 1, 73), (HC + 1, 73)}, GOLD_L)                # the handles
    paint(im, ell(HC, 66, 5, 3.2) & rect(HC - 5, 62, HC + 5, 66), GLASS)
    paint(im, {(HC - 2, 64), (HC - 1, 63)}, GLASS_L)
    paint(im, rect(HC - 5, 66, HC + 5, 66), WALL_DD)
    for cx in (HC - 10, HC + 10):                                  # the columns either side, holding the balcony
        paint(im, rect(cx - 1, 62, cx + 1, 79), '#fbf6ea')
        paint(im, rect(cx + 1, 62, cx + 1, 79), WALL_D)
        paint(im, rect(cx - 1, 62, cx - 1, 79), '#ffffff')
        paint(im, rect(cx - 2, 61, cx + 2, 61) | rect(cx - 2, 79, cx + 2, 79), STONE_L)
    # upstairs in the middle: a tall door onto the balcony, the balcony on its slab
    paint(im, rect(HC - 4, 45, HC + 4, 57) | (ell(HC, 45, 4.5, 3) & rect(HC - 4, 42, HC + 4, 45)), WALL_DD)
    paint(im, rect(HC - 3, 46, HC + 3, 57) | (ell(HC, 45.5, 3.5, 2.2) & rect(HC - 3, 43, HC + 3, 46)), GLASS)
    paint(im, rect(HC, 44, HC, 57) | rect(HC - 3, 50, HC + 3, 50), WALL)
    paint(im, {(HC - 2, 45), (HC - 3, 46), (HC - 3, 47)}, GLASS_L)
    paint(im, rect(HC - 12, 58, HC + 12, 60), STONE)
    paint(im, rect(HC - 12, 58, HC + 12, 58), STONE_L)
    paint(im, rect(HC - 12, 60, HC + 12, 60), STONE_D)
    paint(im, rect(HC - 12, 52, HC + 12, 52), '#ffffff')         # its rail and balusters
    for x in range(HC - 11, HC + 12, 2):
        paint(im, rect(x, 53, x, 57), '#fbf6ea')
    return outline(im)


def wing_walls(done=True):
    """The two wings either side of the middle block: one floor of cream plaster in courses up to WWT, stone quoins at
    their outer corners, a tall window in each (its hole only while building), the right one's far end in shadow."""
    im = Img(W, H)
    wings = ((WX0, HX0 - 1), (HX1 + 1, WX1))
    for x0, x1 in wings:
        paint(im, rect(x0, WWT, x1, 79), WALL)
        for y in range(WWT, 80):
            if (y - WWT) % 5 == 4:
                paint(im, rect(x0, y, x1, y), WALL_D)
    for y in range(WWT, 80):                                         # quoins at the outer corners
        long = ((y - WWT) // 4) % 2 == 0
        c = STONE_L if (y - WWT) % 4 else STONE
        paint(im, rect(WX0, y, WX0 + (3 if long else 2), y) | rect(WX1 - (3 if long else 2), y, WX1, y), c)
    for x, y in rect(WX1 - 5, WWT, WX1, 79):                         # the right one's end in shadow, as the hall's
        c = im.get(x, y)
        if c[3]:
            im.put(x, y, blend(c, col(SHADOW), .22))
    for x0, x1 in wings:
        wx = (x0 + x1 + 1) // 2 - 3
        if done:
            hall_window(im, wx, 65, 10)
        else:
            paint(im, rect(wx, 65, wx + 6, 74), WALL_DD)
    return outline(im)


def wing_roofs():
    """Each wing's low hipped roof of red tiles, its inner end against the middle block, white eaves under it."""
    im = Img(W, H)
    top = WWT - 8
    for left in (True, False):
        x0, x1 = (WX0, HX0 - 1) if left else (HX1 + 1, WX1)
        pts = ([(x0 - 2, WWT + .5), (x0 + 6, top + .5), (x1 + 1, top + .5), (x1 + 1, WWT + .5)] if left
               else [(x0 - 1, WWT + .5), (x0 - 1, top + .5), (x1 - 6, top + .5), (x1 + 2, WWT + .5)])
        for x, y in poly(pts):
            c = TILE if (y - top) % 3 else TILE_D
            if c == TILE and (x + ((y - top) // 3) * 2) % 4 == 0:
                c = TILE_L
            if not left and x > x1 - 6 + (y - top) * .9:              # the right one's far slope in shadow
                c = TILE_D
            im.put(x, y, c)
        paint(im, rect(x0 + 6 if left else x0, top, x1 if left else x1 - 6, top), TILE_L)
        paint(im, rect(x0 - 2 if left else x0, WWT, x1 if left else x1 + 2, WWT + 1), WALL_D)      # the eaves
        paint(im, rect(x0 - 2 if left else x0, WWT, x1 if left else x1 + 2, WWT), '#ffffff')
    return outline(im)


def wing_rafters():
    """The wings' roofs before their tiles: a beam along the eaves, rafters up to a ridge beam."""
    im = Img(W, H)
    for left in (True, False):
        x0, x1 = (WX0, HX0 - 1) if left else (HX1 + 1, WX1)
        paint(im, rect(x0 - 2 if left else x0, WWT - 1, x1 if left else x1 + 2, WWT), WOOD)
        paint(im, rect(x0 - 2 if left else x0, WWT - 1, x1 if left else x1 + 2, WWT - 1), WOOD_L)
        paint(im, rect(x0 + 5 if left else x0, WWT - 8, x1 if left else x1 - 5, WWT - 7), WOOD_D)
        for x in range(x0 + 3, x1, 4):
            paint(im, rect(x, WWT - 6, x, WWT - 2), WOOD)
    return outline(im)


def hall_rafters():
    """The roof's frame before its tiles: a beam along the eaves and the ridge, the hips, rafters between, and the
    pediment's frame over the middle."""
    im = Img(W, H)

    def line(x0, y0, x1, y1, c=WOOD):
        n = max(abs(x1 - x0), abs(y1 - y0))
        for i in range(n + 1):
            im.put(round(x0 + (x1 - x0) * i / n), round(y0 + (y1 - y0) * i / n), c)
    paint(im, rect(HX0 - 3, WT - 1, HX1 + 3, WT), WOOD)
    paint(im, rect(HX0 - 3, WT - 1, HX1 + 3, WT - 1), WOOD_L)
    paint(im, rect(HX0 + 9, 27, HX1 - 9, 28), WOOD_D)
    line(HX0 - 3, WT - 1, HX0 + 9, 27)
    line(HX1 + 3, WT - 1, HX1 - 9, 27)
    for x in range(HX0 + 6, HX1 - 4, 6):
        paint(im, rect(x, 28, x, WT - 2), WOOD)
    line(HC - 17, WT - 1, HC, 24, WOOD_D)
    line(HC + 17, WT - 1, HC, 24, WOOD_D)
    return outline(im)


def hall_roof():
    """A hipped roof of red tiles, low and wide, white eaves under it."""
    im = Img(W, H)
    roof = poly([(HX0 - 3, WT + .5), (HX0 + 9, 27.5), (HX1 - 9, 27.5), (HX1 + 3, WT + .5)])
    for x, y in roof:
        c = TILE if (y - 27) % 3 else TILE_D
        if c == TILE and (x + ((y - 27) // 3) * 2) % 4 == 0:
            c = TILE_L
        if x > HX1 - 9 + (y - 27) * .85:
            c = TILE_D
        im.put(x, y, c)
    paint(im, rect(HX0 + 9, 27, HX1 - 9, 27), TILE_L)
    paint(im, rect(HX0 - 3, WT, HX1 + 3, WT + 1), WALL_D)          # the eaves
    paint(im, rect(HX0 - 3, WT, HX1 + 3, WT), '#ffffff')
    return outline(im)


def hall_pediment():
    """The pediment over the middle bay, in front of the roof: cream in a white cornice, the town's clock in it."""
    im = Img(W, H)
    ped = poly([(HC + .5, 22.5), (HC + 18.5, WT + .5), (HC - 17.5, WT + .5)])
    paint(im, ped, WALL)
    paint(im, {(x, y) for x, y in ped if x > HC + 6 and y > 30}, blend(col(WALL), col(SHADOW), .12))
    paint(im, edge(ped, 0, -1) | edge(ped, -1, 0) | edge(ped, 1, 0), '#ffffff')
    paint(im, ell(HC + .5, 33, 5.2), GOLD_D)                       # the clock: a gold ring, a white face
    paint(im, ell(HC + .5, 33, 4.6), GOLD)
    paint(im, ell(HC + .5, 33, 3.8), '#fbf6ea')
    for a, b in ((HC, 29), (HC + 1, 29), (HC, 37), (HC + 1, 37), (HC - 3, 33), (HC + 4, 33)):
        im.put(a, b, '#3a2a1c')
    paint(im, rect(HC, 30, HC, 33) | {(HC + 1, 33), (HC + 2, 34)}, '#1a1020')
    im.put(HC - 1, 31, GOLD_L)
    return outline(im)


def hall_cupola():
    """The bell tower on the ridge, behind the pediment: a square base, an open belfry with its bell, a red dome."""
    im = Img(W, H)
    paint(im, rect(HC - 6, 20, HC + 7, 27), WALL)
    paint(im, rect(HC + 4, 20, HC + 7, 27), blend(col(WALL), col(SHADOW), .22))
    paint(im, rect(HC - 6, 20, HC + 7, 20), '#ffffff')
    paint(im, rect(HC - 5, 12, HC + 6, 19), '#2a2438')
    paint(im, rect(HC - 5, 12, HC - 4, 19) | rect(HC + 5, 12, HC + 6, 19), '#fbf6ea')
    paint(im, ell(HC + .5, 16.5, 2.4, 2.2), GOLD)
    paint(im, {(HC - 1, 15), (HC, 15)}, GOLD_L)
    paint(im, rect(HC, 19, HC + 1, 19), GOLD_D)
    paint(im, rect(HC - 6, 11, HC + 7, 11), WALL_D)
    dome = ell(HC + .5, 11, 6.5, 4.5) & rect(HC - 6, 6, HC + 7, 10)
    paint(im, dome, TILE)
    paint(im, {(x, y) for x, y in dome if x > HC + 3}, TILE_D)
    paint(im, {(HC - 3, 8), (HC - 2, 7)}, TILE_L)
    paint(im, ell(HC + .5, 5.5, 1.4), GOLD)
    return outline(im)


def townhall(stage):
    # (the wings before the middle block: its outline is the seam between them)
    if stage == 1:
        return [hall_base(), stones(36, 93, 3), stones(84, 93, 2), planks(88, 79, 3, 12), crate(30, 78), sacks(100, 94)]
    if stage == 2:
        return [hall_base(), wing_walls(False), wing_rafters(), hall_walls(False), hall_rafters(), scaffold(HX1 - 13, HX1, 30, 80, 3, ladder=True), planks(32, 95, 2, 10), sacks(102, 95)]
    return [hall_base(), wing_walls(), wing_roofs(), hall_walls(), hall_cupola(), hall_roof(), hall_pediment(), pennant(HC, 5, RED, 5)]


# ------------------------------------------------------------------ the clock tower: stone, a clock face, a slate spire
TX0, TX1 = CX - 11, CX + 11                          # its shaft


def tower_base():
    """The foot: a wide plinth of big blocks, a step in front, the doorway left open."""
    im = Img(W, H)
    base = rect(TX0 - 3, 62, TX1 + 3, 71)
    paint(im, base, STONE)
    for y in range(62, 72, 3):
        for x in range(TX0 - 3, TX1 + 4):
            if (x + (y // 3) * 4) % 8 == 0:
                paint(im, rect(x, y, x, y + 2), STONE_D)
        paint(im, rect(TX0 - 3, y, TX1 + 3, y), STONE_L if y == 62 else STONE_D)
    paint(im, rect(TX1 + 1, 63, TX1 + 3, 71), STONE_D)
    paint(im, rect(CX - 4, 64, CX + 4, 71), STONE_DD)    # the doorway
    paint(im, ell(CX + .5, 64.5, 4.5, 2.5) & rect(CX - 4, 61, CX + 4, 64), STONE_DD)
    return outline(im)


def tower_shaft(top, door=True):
    """The shaft of the tower from its plinth up to `top`: courses of pale stone, quoins at the corners."""
    im = Img(W, H)
    paint(im, rect(TX0, top, TX1, 62), '#c9c0b0')
    for y in range(top, 62):
        if (y - top) % 4 == 3:
            paint(im, rect(TX0, y, TX1, y), '#a89e8c')
        else:
            for x in range(TX0, TX1 + 1):
                if (x + ((y - top) // 4) * 3) % 7 == 0:
                    im.put(x, y, '#b3a998')
    for x in (TX0, TX1 - 1):                           # the corner stones, long and short by turns
        for y in range(top, 62):
            k = (y - top) // 3
            w = 2 if k % 2 else 3
            if x == TX0:
                paint(im, rect(x, y, x + w - 1, y), '#ddd6c8' if (y - top) % 3 else '#a89e8c')
            else:
                paint(im, rect(x - w + 2, y, x + 1, y), '#ddd6c8' if (y - top) % 3 else '#a89e8c')
    paint(im, rect(TX1 - 3, top, TX1, 62), blend(col('#c9c0b0'), col('#454053'), .25))      # its right side in shadow
    for y in range(top, 62):
        if (y - top) % 4 == 3:
            paint(im, rect(TX1 - 3, y, TX1, y), blend(col('#a89e8c'), col('#454053'), .25))
    if door and top < 48:                              # a narrow window high on the shaft
        paint(im, rect(CX - 1, 48, CX + 1, 54), '#3a3448')
        paint(im, {(CX, 47)}, '#3a3448')
    return outline(im)


def tower_door():
    """The door in the plinth: arched, wooden, studded."""
    im = Img(W, H)
    door = rect(CX - 3, 64, CX + 3, 71) | (ell(CX + .5, 64.5, 3.5, 2) & rect(CX - 3, 62, CX + 3, 64))
    paint(im, door, WOOD)
    paint(im, {(x, y) for x, y in door if x == CX - 3}, WOOD_L)
    paint(im, {(x, y) for x, y in door if x == CX}, WOOD_D)
    paint(im, {(CX - 2, 66), (CX + 2, 66), (CX - 2, 69), (CX + 2, 69)}, STONE_DD)
    im.put(CX + 2, 67, GOLD_L)
    return im


def tower_top():
    """The clock storey and the spire, over the shaft (from y 36 up): a cornice, the clock's wall with a round face and
    its hands, a ledge, a belfry with its bell, slate up to a gold ball."""
    im = Img(W, H)
    wall = rect(TX0, 20, TX1, 33)
    paint(im, wall, '#c9c0b0')
    paint(im, rect(TX1 - 3, 20, TX1, 33), blend(col('#c9c0b0'), col('#454053'), .25))
    paint(im, rect(TX0 - 2, 34, TX1 + 2, 35), STONE_L)            # the cornice under the clock
    paint(im, rect(TX0 - 2, 36, TX1 + 2, 36), STONE_D)
    paint(im, ell(CX + .5, 26.5, 7.6), GOLD_D)                     # the face in a gold ring
    paint(im, ell(CX + .5, 26.5, 7), GOLD)
    paint(im, ell(CX + .5, 26.5, 6), '#fbf6ea')
    for a, b in ((CX, 21), (CX + 1, 21), (CX, 32), (CX + 1, 32), (CX - 5, 26), (CX - 5, 27), (CX + 6, 26), (CX + 6, 27)):
        im.put(a, b, '#3a2a1c')                                    # the hours
    paint(im, rect(CX, 23, CX, 27), '#1a1020')                     # the hands: ten past ...
    paint(im, {(CX + 1, 27), (CX + 2, 26), (CX + 3, 26)}, '#1a1020')
    im.put(CX, 27, RED)
    paint(im, rect(TX0 - 1, 18, TX1 + 1, 19), STONE_L)            # a ledge, and the belfry's arches over it
    paint(im, rect(TX0 - 1, 19, TX1 + 1, 19), STONE_D)
    paint(im, rect(TX0, 11, TX1, 17), '#c9c0b0')
    paint(im, rect(TX1 - 3, 11, TX1, 17), blend(col('#c9c0b0'), col('#454053'), .25))
    for ax in (CX - 7, CX + 2):
        paint(im, rect(ax, 13, ax + 5, 17) | (ell(ax + 3, 13.5, 3, 1.8) & rect(ax, 11, ax + 5, 13)), '#2a2438')
    paint(im, ell(CX - 3.5, 16, 2, 1.5) | ell(CX + 5.5, 16, 2, 1.5), GOLD)          # the bells
    paint(im, {(CX - 4, 15), (CX + 5, 15)}, GOLD_L)
    spire = poly([(CX + .5, 0), (TX1 + 3.5, 11.5), (TX0 - 2.5, 11.5)])
    for x, y in spire:
        c = SLATE if (x + y // 2) % 4 else SLATE_D
        if x > CX + y * .5:
            c = SLATE_D if (x + y // 2) % 4 else '#26304a'
        elif (x + y) % 5 == 0:
            c = SLATE_L
        im.put(x, y, c)
    paint(im, rect(TX0 - 3, 11, TX1 + 3, 11), SLATE_D)
    return outline(im)


def finial():
    """A gold ball on the spire's tip."""
    im = Img(W, H)
    paint(im, ell(CX + .5, 1.5, 1.6), GOLD)
    im.put(CX, 1, GOLD_L)
    return outline(im)


def pulley(top):
    """A beam out from the scaffold's top with a rope and a hook carrying a stone."""
    im = Img(W, H)
    paint(im, rect(TX1 - 2, top, TX1 + 9, top + 1), WOOD)
    paint(im, rect(TX1 - 2, top, TX1 + 9, top), WOOD_L)
    paint(im, ell(TX1 + 8, top + 2.5, 1.5), WOOD_DD)
    paint(im, rect(TX1 + 8, top + 3, TX1 + 8, top + 16), ROPE)
    shade(im, rect(TX1 + 6, top + 17, TX1 + 11, top + 20), STONE, STONE_L, STONE_D)
    return outline(im)


def clocktower(stage):
    if stage == 1:
        return [tower_base(), stones(12, 75, 3), stones(53, 75, 2), sacks(56, 66, '#ddd2bc')]
    if stage == 2:
        return [tower_base(), tower_shaft(40, door=False), scaffold(TX0 - 4, TX1 + 4, 34, 62, 2, ladder=False), pulley(34), stones(55, 75, 2)]
    shaft = tower_shaft(36)
    return [tower_base(), lay(shaft, tower_door()), tower_top(), finial()]


# ------------------------------------------------------------------ the flower garden: beds, a path, an arch with roses
BEDS = ((22, 63, 38, 71), (48, 63, 64, 71))           # two beds either side of the path (x0, y0, x1, y1)


def garden_beds():
    """Two low raised beds of dark earth in board frames, and a path of flat stones between them."""
    im = Img(W, H)
    for x0, y0, x1, y1 in BEDS:
        paint(im, rect(x0, y0, x1, y1), WOOD)
        paint(im, rect(x0, y0, x1, y0), WOOD_L)
        paint(im, rect(x0, y1 - 2, x1, y1), WOOD_D)                # its front board, in shadow
        paint(im, rect(x0, y1 - 2, x1, y1 - 2), WOOD)
        soil = rect(x0 + 1, y0 + 1, x1 - 1, y1 - 3)
        paint(im, soil, '#5a3c28')
        dither(im, soil, '#6a4a30')
    out = outline(im)
    for cy in (61, 65, 69, 73):                         # (the path's stones lie flat: no outline)
        for c, (x, y) in enumerate(((CX - 2, cy), (CX + 2, cy + 1))):
            st = ell(x + .5, y + .5, 2, 1.3)
            paint(out, st, '#cfc7b8' if c else STONE_L)
            paint(out, edge(st, 0, 1), STONE)
    return out


def sprouts():
    """Rows of little green shoots in the beds."""
    im = Img(W, H)
    for x0, y0, x1, y1 in BEDS:
        for y in (y0 + 3, y0 + 6):
            for x in range(x0 + 2 + (y - y0) % 2, x1 - 1, 3):
                paint(im, {(x, y), (x, y - 1)}, LEAF)
                im.put(x - 1, y - 2, LEAF_L)
                im.put(x + 1, y - 2, LEAF_L)
    return im


def flowers():
    """The beds in bloom: round leafy clumps over their boards, flowers of every colour on them."""
    im = Img(W, H)
    colors = (('#e0483a', '#ff8a7a'), ('#ffd24a', '#fff1a0'), ('#c070e0', '#e8b0ff'), ('#f6f0ff', '#ffffff'), ('#ff8ad0', '#ffc8ec'))
    for b, (x0, y0, x1, y1) in enumerate(BEDS):
        for i, x in enumerate(range(x0 + 3, x1 - 1, 5)):
            clump = ell(x + .5, y0 + 1.5, 3.4, 3.6)
            shade(im, clump, LEAF, LEAF_L, LEAF_D)
            c, l = colors[(i * 2 + b) % len(colors)]
            for dx, dy in ((-1, -2), (1, -1), (-2, 1), (2, 1), (0, 2)):
                if (dx + dy + i) % 3:
                    im.put(x + dx, y0 + 1 + dy, c)
            im.put(x, y0 - 1, l)
    im = outline(im, LEAF_DD)
    for x0, y0, x1, y1 in BEDS:                        # (the beds' front boards stay in front of them)
        paint(im, rect(x0, y1 - 2, x1, y1), WOOD_D)
        paint(im, rect(x0, y1 - 2, x1, y1 - 2), WOOD)
    return im


def arch(done):
    """The arch over the path at the back: two posts and a round top of laths; when done, painted, and roses up it."""
    im = Img(W, H)
    c, l, d = ('#f0ead8', '#ffffff', '#c8bea4') if done else ('#c89058', WOOD_L, WOOD)
    x0, x1, foot = CX - 9, CX + 10, 58
    for x in (x0, x1):
        paint(im, rect(x, 32, x + 1, foot), c)
        paint(im, rect(x, 32, x, foot), l)
        paint(im, rect(x + 1, 32, x + 1, foot), d)
    top = {(x, y) for x, y in ell(CX + 1, 33, 10.5, 9) if y <= 33} - ell(CX + 1, 33, 8.5, 7)
    if not done:                                       # still in parts: the top only half on
        top = {(x, y) for x, y in top if x <= CX + 2}
    paint(im, top, c)
    paint(im, edge(top, 0, -1), l)
    for y in range(40, foot, 5):                        # laths across the sides
        paint(im, rect(x0 - 2, y, x0 + 3, y) | rect(x1 - 2, y, x1 + 3, y), d)
    im = outline(im)
    if done:                                           # roses climbing it
        for x, y in sorted(top | rect(x0 - 1, 32, x0 + 2, foot) | rect(x1 - 1, 32, x1 + 2, foot)):
            n = (x * 5 + y * 3) % 7
            if n in (0, 3):
                im.put(x, y, LEAF if n else LEAF_D)
            elif n == 5 and (x + y) % 2:
                im.put(x, y, '#e0483a')
                if (x + 1, y) in top:
                    im.put(x + 1, y, '#ff8a7a')
    return im


def birdbath():
    """A stone bird bath with water in its bowl."""
    im = Img(W, H)
    x = 64
    paint(im, rect(x - 1, 64, x + 1, 72), STONE)
    paint(im, rect(x - 1, 64, x - 1, 72), STONE_L)
    paint(im, rect(x - 3, 72, x + 3, 73), STONE_D)
    paint(im, ell(x + .5, 62.5, 4.5, 2), STONE)
    paint(im, ell(x + .5, 62, 3.4, 1.1), '#8fd3e6')
    im.put(x - 1, 61, '#ffffff')
    return outline(im)


def watering_can(x0, y0):
    """A green watering can, its foot at y0."""
    im = Img(W, H)
    paint(im, rect(x0, y0 - 4, x0 + 5, y0), '#3f8a5a')
    paint(im, rect(x0, y0 - 4, x0 + 5, y0 - 4), '#62b07a')
    paint(im, {(x0 + 6, y0 - 3), (x0 + 7, y0 - 4), (x0 + 8, y0 - 5)}, '#3f8a5a')
    paint(im, {(x0 + 1, y0 - 6), (x0 + 2, y0 - 7), (x0 + 3, y0 - 7), (x0 + 4, y0 - 6)}, '#2c6b40')
    return outline(im)


def garden(stage):
    if stage == 1:
        return [garden_beds(), sacks(56, 75, '#8a6a48'), planks(24, 76, 2, 9), watering_can(12, 75)]
    if stage == 2:
        return [arch(False), garden_beds(), sprouts(), sacks(60, 75, '#8a6a48'), watering_can(12, 75)]
    return [arch(True), garden_beds(), flowers(), birdbath(), bunting(CX - 8, CX + 10, 30, 2)]


BUILDS = {'townhall': townhall, 'clocktower': clocktower, 'garden': garden}


# ------------------------------------------------------------------ the pictures
def stage_picture(project, stage, snow=False):
    """One stage of one project (stage 0 is the same for all): W x H, its foot on the plot's front edge."""
    if stage == 0:
        parts = [planks(54, 88, 4, 16), crate(76, 87), stones(92, 90, 2)]
    elif project == 'townhall':
        parts = BUILDS[project](stage)
    else:
        parts = [moved(im, OLD) for im in BUILDS[project](stage)]
    rope = [stakes()] if stage < 3 else []
    out = lay(plot(), *rope, *parts, moved(board(stage), BOARD_AT))
    if snow:
        bx, by = BOARD_AT
        out = winter.snowy(out, 2, where=lambda x, y: not (bx + 4 <= x <= bx + 19 and by + 49 <= y <= by + 62), dirt=True)     # (the plan stays blue)
    return out


def sprite_name(project, stage, snow=False):
    return ('town-0' if stage == 0 else f'town-{project}-{stage}') + ('-snow' if snow else '')


def pictures(snow=False):
    """Every picture of the lot: { sprite name: Img } (stage 0 once, shared)."""
    out = {sprite_name(None, 0, snow): stage_picture(None, 0, snow)}
    for p in PROJECTS:
        for k in range(1, STAGES):
            out[sprite_name(p, k, snow)] = stage_picture(p, k, snow)
    return out


def stages(snow=False):
    """What js/data/plaza.js says of them: { project: [sprite of stage 0, 1, 2, 3] }."""
    return {p: [sprite_name(p, k, snow) for k in range(STAGES)] for p in PROJECTS}


# ------------------------------------------------------------------ the marks' medals (the give window: js/ui/screens/town.js)
MEDALS = {'bronze': (BRONZE, BRONZE_L, BRONZE_D, '#3f8a5a'), 'silver': (SILVER, SILVER_L, SILVER_D, '#3f6ab0'), 'gold': (GOLD, GOLD_L, GOLD_D, RED)}


def medal(kind):
    """A mark's medal, 16 x 20: a round medal on a ribbon folded in a V, a star struck in its middle (no number: the
    leaderboards' have theirs, tools/art/medals.py)."""
    c, l, d, rib = MEDALS[kind]
    im = Img(16, 20)
    rl, rd = blend(col(rib), col('#ffffff'), .3), blend(col(rib), col('#000000'), .3)
    paint(im, poly([(2, 0), (7, 0), (9.5, 8), (6.5, 9)]), rib)          # the ribbon's two tails
    paint(im, poly([(9, 0), (14, 0), (9.5, 9), (6.5, 8)]), rd)
    paint(im, rect(2, 0, 6, 0), rl)
    disc = ell(8, 13, 6)
    paint(im, disc, c)
    paint(im, {(x, y) for x, y in disc if (x - 8) + (y - 13) > 4}, d)
    paint(im, {(x, y) for x, y in disc if (x - 8) + (y - 13) < -5}, l)
    paint(im, ell(8, 13, 4) - ell(8, 13, 3), d)                            # the rim struck in
    star = {(8, 10), (8, 11), (7, 12), (8, 12), (9, 12), (6, 12), (10, 12), (7, 13), (8, 13), (9, 13), (7, 14), (9, 14), (6, 15), (10, 15)}
    paint(im, star, l)
    return outline(im)


def build(root):
    """Writes the medals of the marks (assets/town/mark-<id>.png). (The lot's pictures are the Plaza's: plaza.py.)"""
    folder = os.path.join(root, 'assets', 'town')
    os.makedirs(folder, exist_ok=True)
    for kind in MEDALS:
        medal(kind).save(os.path.join(folder, f'mark-{kind}.png'))
    return f'town: {len(MEDALS)} medals'


if __name__ == '__main__':
    root = os.path.normpath(os.path.join(HERE, '..', '..'))
    cobble = Img(W, H, '#b7b0a2')
    for y in range(H):
        for x in range(W):
            if y % 4 == 3 or (x + ((y // 4) % 2) * 3) % 6 == 5:
                cobble.p[y][x] = hx('#8f887e')
    items, labels = [], []
    for snow in (False, True):
        for name, img in pictures(snow).items():
            items.append(lay(cobble, img))
            labels.append(name.replace('town-', '')[:16])
    items += [lay(Img(W, H, '#3a3f58'), medal(k)) for k in MEDALS]
    labels += list(MEDALS)
    build(root)
    out = os.path.join(root, 'build', 'sheets', 'townlot.png')
    sheet(items, 10, pad=4, labels=labels).save(out, 4)
    print(out)
