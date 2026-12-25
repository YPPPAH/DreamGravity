"""The Plaza at dusk: one of the loading screens (css/loading-plaza.css, its markup in tools/art/loading_plaza.html).

A street of the Plaza seen from the side as the day ends: the shop fronts in a row along the back (the Library, the
Magic shop, the clothes shop, the pet shop, the blacksmith, the casino, the jeweler, the night market), drawn after
their pictures in the game (plaza.py, magicshop.py, tools/art/shops/) with their names left off the signs, a small
icon on each instead. Their windows glow, smoke curls from two chimneys, a string of bunting hangs across the alley by
the pet shop. Street lamps stand along the kerb: half of them lit at first, the rest coming on as the game loads, and
at the end a light in the pet shop's attic. The sky is in bands from gold at the roofs to night at the top, the first
stars out; now and then a cat walks along the pavement and sits a while in the alley lamp's light.

Everything is drawn at 1x into assets/loading/plaza/; the page scales it up by whole numbers (--lp-s) with sharp
pixels. Running this also says if a place in css/loading-plaza.css no longer fits the pictures.
Light comes from the upper left, as in the world's pictures; at dusk everything but what gives light is dimmed and
cooled (`dusk`).

    python3 tools/art/loading_plaza.py [--sheet FILE] [--view DIR]
        (from the repo root; --sheet: the shops zoomed in, by day and at dusk; --view: the screen at three sizes)
"""
import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)

from px import D, Img, blend, col, hx, lcg, sheet  # noqa: E402
from world import (GOLD, GOLD_D, GOLD_L, STEEL, STEEL_D, STONE, STONE_D, STONE_DD, STONE_L, WOOD, WOOD_D, WOOD_DD,  # noqa: E402
                   WOOD_L, crop, dither, edge, ell, fit, outline, over, paint, poly, rect, shade, strip)
import plaza  # noqa: E402
import petshop  # noqa: E402

OUT = os.path.join(HERE, '..', '..', 'assets', 'loading', 'plaza')


# ------------------------------------------------------------------ a picture that knows which of its pixels give light
class Pic(Img):
    """An Img with a set of lit pixels: those `dusk` leaves as they are (windows, flames, lamps)."""

    def __init__(self, w, h):
        super().__init__(w, h)
        self.lit = set()
        self.at = {}                         # named points on it (a chimney's mouth, a window, a roof's edge)

    def light(self, pts, c):
        pts = {(x, y) for x, y in pts if 0 <= x < self.w and 0 <= y < self.h}
        paint(self, pts, c)
        self.lit |= pts

    def lput(self, x, y, c):
        self.light({(x, y)}, c)


DUSK = '#43386e'           # the cool of the hour: every unlit colour goes a part of the way to it, and darker
DUSK_K, DUSK_DIM = .27, .8


def dim(c, k=DUSK_K, d=DUSK_DIM):
    c = col(c)
    return blend((round(c[0] * d), round(c[1] * d), round(c[2] * d), 255), DUSK, k)


def dusk(pic, k=DUSK_K, d=DUSK_DIM):
    """The picture at dusk: every pixel but the lit ones and the outline dimmed and cooled."""
    out = Img(pic.w, pic.h)
    line = col(D)
    lit = getattr(pic, 'lit', set())
    for y in range(pic.h):
        for x in range(pic.w):
            c = pic.p[y][x]
            if not c[3]:
                continue
            out.p[y][x] = c if (x, y) in lit or c[:3] == line[:3] else dim(c, k, d)[:3] + (c[3],)
    return out


# ------------------------------------------------------------------ the shops' kit
# Every shop is drawn on its own canvas with the street's line at row B (the first row of the pavement: the doorstep
# lies on it and the next). One storey: the wall from B - 1 up to the eaves at B - WALL, the roof ROOF rows over that.
WALL, ROOF = 35, 25
WARM, WARM_L, WARM_LL, WARM_D, WARM_DD = '#ffd76b', '#ffe9a6', '#fff8dc', '#f2a64a', '#c8743a'     # lamplight inside


def eaves_y(B):
    return B - WALL


def wall(im, x0, x1, top, B, c, c_d, post=WOOD_D, post_l=WOOD):
    """A plastered front: a band of shade under the eaves, a post at each corner (lit on its left)."""
    paint(im, rect(x0, top, x1, B - 1), c)
    paint(im, rect(x0, top, x1, top + 2), c_d)
    dither(im, rect(x0, top + 3, x1, top + 3), c_d)
    if post:
        for x in (x0, x1 - 1):
            paint(im, rect(x, top, x + 1, B - 1), post)
            paint(im, rect(x, top + 3, x, B - 1), post_l)


def footing(im, x0, x1, B):
    """The stone course the front stands on (plaza.foundation, its foot on the street's line)."""
    plaza.foundation(im, x0, x1, B - 5)


def step(im, x0, x1, B):
    """A doorstep on the pavement."""
    paint(im, rect(x0, B, x1, B), STONE_L)
    paint(im, rect(x0, B + 1, x1, B + 1), STONE)


def roof(im, x0, x1, B, pal_, over=5, inset=4, lit=None, rows=ROOF):
    """A tiled roof over the front (plaza.tiles): its eave `over` pixels out past the walls, its top `inset` in, and a ridge
    of two rows on it. pal_: base, light, dark, eave."""
    e = eaves_y(B)
    pts = poly([(x0 - over + .5, e + 1), (x1 + over + .5, e + 1), (x1 + over - inset + .5, e - rows + 1), (x0 - over + inset + .5, e - rows + 1)])
    plaza.tiles(im, pts, e - rows + 1, *pal_, lit if lit is not None else x0 + 10)
    ridge_l = blend(col(pal_[1]), col('#ffffff'), .4)
    paint(im, rect(x0 - over + inset, e - rows - 1, x1 + over - inset, e - rows - 1), ridge_l)
    paint(im, rect(x0 - over + inset, e - rows, x1 + over - inset, e - rows), pal_[1])
    return pts


def chimney(im, x0, x1, top, foot):
    shade(im, rect(x0, top + 2, x1, foot), STONE, STONE_L, STONE_D)
    paint(im, rect(x0 - 1, top, x1 + 1, top + 1), STONE_D)
    paint(im, rect(x0 - 1, top, x1 + 1, top), STONE_L)
    paint(im, rect(x0, top + 3, x1, top + 3), STONE_D)


def panes(im, x0, y0, x1, y1, frame=WOOD_DD, lit=True, bars=(), rails=(), glass=None):
    """A window: its frame, warm glass (lit) or dark glass, bars down and rails across."""
    paint(im, rect(x0, y0, x1, y1), frame)
    inside = rect(x0 + 1, y0 + 1, x1 - 1, y1 - 1)
    if lit:
        im.light(inside, WARM)
        im.light(rect(x0 + 1, y0 + 1, x1 - 1, y0 + 2), WARM_L)
        im.light({(x0 + 1, y0 + 1), (x0 + 2, y0 + 1), (x0 + 1, y0 + 2)}, WARM_LL)
        im.light(rect(x0 + 1, y1 - 1, x1 - 1, y1 - 1), WARM_D)
    else:
        paint(im, inside, glass or '#2c2a4a')
    for x in bars:
        paint(im, rect(x, y0 + 1, x, y1 - 1), frame)
    for y in rails:
        paint(im, rect(x0 + 1, y, x1 - 1, y), frame)
    return inside


def awning(im, x0, x1, y0, h, c1, c2, rod=WOOD_D):
    """A striped cloth awning, its foot cut in scallops (as the shops' in the game)."""
    paint(im, rect(x0, y0, x1, y0), rod)
    for x in range(x0, x1 + 1):
        c = c1 if ((x - x0) // 3) % 2 == 0 else c2
        paint(im, rect(x, y0 + 1, x, y0 + h), c)
        im.put(x, y0 + 1, blend(col(c), col('#ffffff'), .45))
        if (x - x0) % 3 != 2:
            im.put(x, y0 + h + 1, c)
        im.put(x, y0 + h + (2 if (x - x0) % 3 != 2 else 1), blend(col(c), col('#1a1020'), .4))


def board(im, x0, y0, x1, y1, face='#f6e2ae', face_d='#dcc084', rim=WOOD_DD):
    paint(im, rect(x0, y0, x1, y1), rim)
    paint(im, rect(x0 + 1, y0 + 1, x1 - 1, y1 - 1), face)
    paint(im, rect(x0 + 1, y1 - 1, x1 - 1, y1 - 1), face_d)


def icon(im, x0, y0, rows, colours):
    for y, row in enumerate(rows):
        for x, ch in enumerate(row):
            if ch != '.':
                im.put(x0 + x, y0 + y, colours[ch])


# ------------------------------------------------------------------ the pet shop (tools/art/shops/petshop.png)
PET_ROOF = ('#c8382a', '#f0704a', '#8a2424', '#5a1616')
CREAM, CREAM_D, CREAM_L = '#eadcb6', '#c9b68a', '#f6ecd8'
MINT, MINT_W = '#2fa59a', '#f4fbf6'
GINGER, GINGER_L, GINGER_D = '#f09a3e', '#f6c27a', '#c86a1e'
PAW = ('..aa.aa..',
       '..aa.aa..',
       'aa.....aa',
       'aa.aaa.aa',
       '..aaaaa..',
       '.aaaaaaa.',
       '..aaaaa..')


def sleeping_cat(im, x, y):
    """A ginger cat asleep on the ridge, a loaf with its head to the right, its tail wrapped round its front (15 x 7;
    (x, y) its top left)."""
    rows = ('..........o..o.',
            '...ooooo..oOoOo',
            '.ooOdOOdooOOOOOo',
            'oOOdOOdOOOOeOOeo',
            'oOOOOOOOOOOOOOOo',
            'oddOOOOOOOOOOOdo',
            '.dddddddddddddd.')
    icon(im, x, y, rows, {'o': GINGER, 'O': GINGER_L, 'd': GINGER_D, 'e': '#3a2416'})


def pet_shop():
    """Cream walls under a red tiled roof, a ginger cat asleep on its ridge; on the left the shop window under a mint
    awning, a grey kitten on a cushion in it and a sunflower; on the right the door, lit; a bone-shaped sign with a paw
    on it over the door; a dormer in the roof whose window is dark till the end (WINDOW_AT: its light)."""
    W_, H_ = 68, 80
    B = H_ - 2
    im = Pic(W_, H_)
    x0, x1 = 6, 61
    e = eaves_y(B)
    wall(im, x0, x1, e, B, CREAM, CREAM_D)
    footing(im, x0 - 1, x1 + 1, B)
    # the shop window, under its awning
    wx0, wx1, wy0, wy1 = 10, 35, B - 24, B - 8
    inside = panes(im, wx0, wy0, wx1, wy1, WOOD_DD, True)
    im.light(rect(wx0 + 1, wy1 - 4, wx1 - 1, wy1 - 1), '#e86a8a')            # a pink cushion along the sill
    im.light(rect(wx0 + 1, wy1 - 4, wx1 - 1, wy1 - 4), '#f08aa0')
    im.light(rect(wx0 + 1, wy1 - 1, wx1 - 1, wy1 - 1), '#c8486a')
    kitten = ('.g...g..',
              '.gg.gg..',
              '.gGGGg..',
              'gGeGeGg.',
              'gGGpGGg.',
              '.gGGGg.t',
              '.gGGGGgt',
              'gGGGGGGt')
    for y, row in enumerate(kitten):                                        # a grey kitten sitting on it
        for x, ch in enumerate(row):
            c = {'g': '#7c7890', 'G': '#a6a2b6', 'e': '#2a2030', 'p': '#f6a992', 't': '#7c7890'}.get(ch)
            if c:
                im.lput(wx0 + 4 + x, wy1 - 12 + y, c)
    fx, fy = wx1 - 6, wy0 + 5                                                # a sunflower in a pot
    im.light(rect(fx, fy + 3, fx, wy1 - 7), '#3f8f42')
    im.light({(fx + 1, fy + 6), (fx + 2, fy + 5), (fx - 1, fy + 8), (fx - 2, fy + 7)}, '#5fb04e')
    im.light(ell(fx + .5, fy + .5, 3.2) - {(fx - 3, fy - 3), (fx + 3, fy - 3), (fx - 3, fy + 3), (fx + 3, fy + 3)}, '#ffc72a')
    im.light({(fx - 2, fy - 2), (fx, fy - 3), (fx + 2, fy - 2), (fx - 3, fy), (fx + 3, fy), (fx - 2, fy + 2), (fx, fy + 3), (fx + 2, fy + 2)}, '#f6a01a')
    im.light(rect(fx - 1, fy - 1, fx + 1, fy + 1), '#8a4a1c')
    im.lput(fx - 1, fy - 1, '#b06a2c')
    im.light(rect(fx - 2, wy1 - 7, fx + 2, wy1 - 5), '#c86a3a')
    im.light(rect(fx - 2, wy1 - 7, fx + 2, wy1 - 7), '#e8905a')
    im.light(rect(fx + 1, wy1 - 6, fx + 2, wy1 - 5), '#a04a2a')
    yx, yy = wx0 + 14, wy1 - 7                                               # a ball of blue yarn, its end hanging
    im.light(ell(yx + 1, yy + 1.5, 2.2, 2), '#5a8ad8')
    im.light({(yx, yy), (yx + 1, yy + 1), (yx + 2, yy + 2)}, '#8ab4f0')
    im.light({(yx + 3, yy + 3), (yx + 4, yy + 4), (yx + 5, yy + 4)}, '#5a8ad8')
    paint(im, rect(wx0 - 1, wy1 + 1, wx1 + 1, wy1 + 1), CREAM_L)               # the sill
    paint(im, rect(wx0 - 1, wy1 + 2, wx1 + 1, wy1 + 2), CREAM_D)
    awning(im, wx0 - 2, wx1 + 2, wy0 - 6, 4, MINT, MINT_W)
    # the door: a glazed door, lit from inside, a cat-face mat before it
    dx0, dx1 = 41, 55
    paint(im, rect(dx0, B - 25, dx1, B - 1), WOOD_DD)
    paint(im, rect(dx0 + 1, B - 24, dx1 - 1, B - 1), '#7a4a2c')
    paint(im, rect(dx0 + 1, B - 24, dx0 + 1, B - 1), WOOD)
    panes(im, dx0 + 3, B - 22, dx1 - 3, B - 10, WOOD_DD, True, bars=(dx0 + 7,))
    paint(im, {(dx1 - 3, B - 7), (dx1 - 3, B - 6)}, GOLD_L)
    step(im, dx0 - 2, dx1 + 2, B)
    paint(im, rect(dx0 + 2, B, dx1 - 2, B), GINGER)                            # the mat
    paint(im, {(dx0 + 4, B), (dx1 - 4, B)}, GINGER_D)
    # the roof, a dormer in it, the chimney, the cat
    pts = roof(im, x0, x1, B, PET_ROOF, lit=x0 + 16)
    top = e - ROOF + 1
    chimney(im, 15, 20, top - 7, top + 5)
    dm0, dm1 = 34, 46                                                        # the dormer: a little gable with a window
    gable = poly([(dm0 - 1.5, e - 9.5), (dm1 + 1.5, e - 9.5), ((dm0 + dm1) / 2 + .5, e - 18.5)])
    paint(im, rect(dm0, e - 12, dm1, e - 3), CREAM)
    paint(im, rect(dm0, e - 12, dm1, e - 11), CREAM_D)
    panes(im, dm0 + 3, e - 11, dm1 - 3, e - 3, WOOD_DD, False, bars=(dm0 + 6,), glass='#2e2846')
    paint(im, rect(dm0 + 4, e - 10, dm0 + 5, e - 8), '#4a3a5e')               # its curtain, drawn
    paint(im, rect(dm0 + 7, e - 10, dm1 - 4, e - 8), '#4a3a5e')
    paint(im, gable, PET_ROOF[0])
    paint(im, edge(gable, 0, -1) | edge(gable, -1, 0), PET_ROOF[1])
    paint(im, edge(gable, 0, 1), PET_ROOF[3])
    paint(im, rect(dm0 - 1, e - 2, dm1 + 1, e - 2), PET_ROOF[3])
    sleeping_cat(im, 46, top - 6)
    im.at.update(smoke=(17, top - 8), attic=(dm0 + 3, e - 11, dm1 - 3, e - 3), roof_l=(x0 - 5 + 2, e - 12))
    # the sign: a bone-shaped board over the door, a red paw on it, on two short chains from the eave
    bx0, bx1, by0 = 37, 59, e + 2
    bone = rect(bx0 + 2, by0 + 1, bx1 - 2, by0 + 9) | ell(bx0 + 2.5, by0 + 2.5, 2.4) | ell(bx0 + 2.5, by0 + 8.5, 2.4) | \
        ell(bx1 - 1.5, by0 + 2.5, 2.4) | ell(bx1 - 1.5, by0 + 8.5, 2.4)
    paint(im, bone, CREAM_L)
    paint(im, edge(bone, 0, 1), '#cfc4ac')
    paint(im, {(x, y) for x, y in edge(bone, 0, -1) if x < bx0 + 8}, '#ffffff')
    icon(im, (bx0 + bx1 + 1) // 2 - 4, by0 + 2, PAW, {'a': '#c8382a'})
    paint(im, {(bx0 + 5, e + 1), (bx1 - 5, e + 1)}, STEEL_D)
    return outline(im), B


# ------------------------------------------------------------------ the Library (plaza.py library())
LIB_ROOF = ('#4a6fa5', '#7399cc', '#34507c', '#22385a')
LS, LS_D, LS_L = '#cdc6d6', '#a59eb2', '#e4def0'
BOOKS = ('#c8382a', '#ffd24a', '#3f9cc0', '#7fd85a', '#d06aff', '#f0704a', '#e6ecf8', '#2f8a8a')
BOOK = ('.rrrrrrrrp.',
        '.RRRRRRRRp.',
        'bbbbbbbbp..',
        'BBBBBBBBp..',
        '..ggggggggp',
        '..GGGGGGGGp')


def bookshelf(im, x0, y0, x1, y1, seed):
    """A window full of books on three shelves, lamplight behind them."""
    im.light(rect(x0, y0, x1, y1), WARM)
    im.light(rect(x0, y0, x1, y0), WARM_L)
    h = (y1 - y0 + 1) // 3
    for row in range(3):
        base = y0 + (row + 1) * h - 1
        im.light(rect(x0, base, x1, base), '#a8703c')                         # the shelf
        x = x0
        k = seed + row * 5
        while x <= x1:
            tall = h - 2 - (k % 3 == 0)
            c = BOOKS[(k * 3 + row) % len(BOOKS)]
            if k % 7 == 3:                                                    # a gap: the light shows
                x += 1
            else:
                im.light(rect(x, base - tall, x, base - 1), c)
                im.lput(x, base - tall, blend(col(c), col('#ffffff'), .35))
            if k % 11 == 5 and x + 2 <= x1:                                   # a book leaning
                im.light({(x + 1, base - 1), (x + 2, base - 2), (x + 2, base - 1)}, BOOKS[(k + 2) % len(BOOKS)])
                x += 2
            x += 1
            k += 1


def library_front():
    """Stone in courses under a slate roof, a little gable over the arched double door with a lit round window in it and
    a fanlight over the door; two windows full of books; an open book on the sign."""
    W_, H_ = 66, 82
    B = H_ - 2
    im = Pic(W_, H_)
    x0, x1 = 6, 59
    e = eaves_y(B)
    paint(im, rect(x0, e, x1, B - 1), LS)
    for i, y in enumerate(range(e + 7, B - 5, 5)):                           # courses of stone
        for x in range(x0, x1 + 1):
            im.put(x, y, LS_D)
            j = (x - x0 + i * 4) % 9
            if j == 0:
                paint(im, rect(x, y - 4, x, y - 1), LS_D)
            elif j == 1:
                im.put(x, y - 4, LS_L)
    paint(im, rect(x0, e, x1, e + 2), LS_D)
    dither(im, rect(x0, e + 3, x1, e + 3), LS_D)
    for x in (x0, x1 - 1):                                                    # corner stones
        paint(im, rect(x, e, x + 1, B - 1), STONE_D)
        paint(im, rect(x, e + 3, x, B - 1), STONE_L)
    footing(im, x0 - 1, x1 + 1, B)
    cx = (x0 + x1 + 1) / 2                                                    # 33
    arch = ell(cx, B - 18, 9.5, 7.5) | rect(int(cx - 9.5), B - 18, int(cx + 8.5), B - 1)
    paint(im, arch, STONE_DD)
    for x, y in arch:                                                         # its voussoirs
        if y < B - 18 and (x, y) not in ell(cx, B - 18, 8.2, 6.2) and (x + y) % 3 == 0:
            im.put(x, y, STONE_D)
    leaf = ell(cx, B - 17, 7.6, 6) | rect(int(cx - 7.5), B - 17, int(cx + 6.5), B - 1)
    paint(im, leaf, '#7a4a2c')
    fan = {(x, y) for x, y in leaf if y <= B - 19}                            # the fanlight, lit
    im.light(fan, WARM)
    im.light({(x, y) for x, y in fan if y <= B - 22}, WARM_L)
    for x, y in fan:                                                          # its glazing bars, as rays
        if x == int(cx) or abs((x + .5 - cx) / max(.5, B - 18.5 - y)) in (1.0,) or (x + .5 - cx) == 3.5 * (B - 18.5 - y) / 3.5 and False:
            im.put(x, y, WOOD_DD)
    paint(im, {(int(cx) - 4, B - 21), (int(cx) - 3, B - 21), (int(cx) + 3, B - 21), (int(cx) + 4, B - 21)}, WOOD_DD)
    paint(im, rect(int(cx - 7.5), B - 19, int(cx + 6.5), B - 19), WOOD_DD)
    lx0, lx1 = int(cx - 7.5), int(cx + 6.5)
    paint(im, rect(lx0, B - 18, lx0, B - 1), WOOD_L)
    paint(im, rect(int(cx) - 1, B - 18, int(cx), B - 1), WOOD_DD)
    for x in (lx0 + 3, lx1 - 3):
        paint(im, rect(x, B - 16, x, B - 2), WOOD_D)
    paint(im, {(int(cx) - 3, B - 9), (int(cx) + 2, B - 9)}, GOLD_L)
    step(im, int(cx) - 11, int(cx) + 10, B)
    for wx in (x0 + 4, x1 - 16):                                              # the windows of books
        paint(im, rect(wx - 1, B - 27, wx + 13, B - 8), STONE_DD)
        bookshelf(im, wx, B - 26, wx + 12, B - 9, wx)
        paint(im, rect(wx - 2, B - 7, wx + 14, B - 7), LS_L)                  # the sill
        paint(im, rect(wx - 1, B - 28, wx + 13, B - 28), LS_L)                # the lintel
    roof(im, x0, x1, B, LIB_ROOF, lit=x0 + 18)
    gable = poly([(cx - 12.5, e - 1.5), (cx + 12.5, e - 1.5), (cx, e - 17.5)])   # a little gable over the door
    paint(im, gable, LS)
    paint(im, edge(gable, -1, 0) | edge(gable, 1, 0) | edge(gable, 0, -1), LIB_ROOF[3])
    paint(im, {(x, y) for x, y in edge(gable, -1, 0) if (x + 1, y) in gable}, LIB_ROOF[1])
    ring = ell(cx, e - 7.5, 3.5)
    paint(im, ring, LIB_ROOF[3])
    glass = ell(cx, e - 7.5, 2.5)
    im.light(glass, WARM)
    im.light({(x, y) for x, y in glass if x < cx - 1 and y < e - 7}, WARM_L)
    paint(im, {(x, y) for x, y in glass if x == int(cx) or y == e - 8}, LIB_ROOF[3])
    board(im, int(cx) - 8, e - 2, int(cx) + 7, e + 7)                           # the sign: an open book
    icon(im, int(cx) - 5, e, BOOK, {'r': '#c8382a', 'R': '#8a2424', 'b': '#3f9cc0', 'B': '#2c7aa3', 'g': '#4aa35f', 'G': '#2f7f4c',
                                     'p': '#fff6dc'})
    paint(im, {(int(cx) - 1, e), (int(cx) - 2, e + 2), (int(cx), e + 4)}, GOLD_L)           # bands on their spines
    return outline(im), B


# ------------------------------------------------------------------ the clothes shop (tools/art/shops/clothes.png)
CL_ROOF = ('#2f8a8a', '#4fb4b0', '#1f6464', '#143e40')
CL, CL_D, CL_L = '#dcd6e4', '#b0a8c0', '#efeaf4'
HAT, HAT_L = '#2a2030', '#4a3c5a'
SHIRT = ('.aaa.aaa.',
         'aaaabaaaa',
         'aaaaaaaaa',
         'aaaaaaaaa',
         '.b.aaa.b.',
         '...aaa...',
         '...aaa...')


def garment(im, x, rail, kind, c, c_d):
    """Something hanging on the rail of the clothes shop's window, its hanger's hook on the rail at x."""
    im.lput(x + 2, rail + 1, '#8a8494')
    shapes = {
        'dress': ('.aaa.', 'aaaaa', '.aaa.', '.aaa.', 'aaaaa', 'aaaaa', 'aaaaa'),
        'coat': ('aa.aa', 'aaaaa', 'aaaaa', 'aaaaa', 'aaaaa', 'aaaaa', 'aaaaa', 'aaaaa'),
        'shirt': ('aa.aa', 'aaaaa', 'aaaaa', 'aaaaa', '.aaa.'),
        'skirt': ('.aaa.', '.aaa.', 'aaaaa', 'aaaaa', 'aaaaa'),
    }
    for y, row in enumerate(shapes[kind]):
        for dx, ch in enumerate(row):
            if ch == 'a':
                im.lput(x + dx, rail + 2 + y, c_d if dx == 4 or (kind == 'coat' and dx == 2 and y > 1) else c)


def clothes_shop():
    """Pale lilac walls under a teal roof, a great top hat on it; a window of clothes on a rail under a yellow awning, a
    teal door, and a shirt on the sign."""
    W_, H_ = 64, 82
    B = H_ - 2
    im = Pic(W_, H_)
    x0, x1 = 5, 58
    e = eaves_y(B)
    wall(im, x0, x1, e, B, CL, CL_D)
    footing(im, x0 - 1, x1 + 1, B)
    wx0, wx1, wy0, wy1 = 9, 34, B - 24, B - 8
    panes(im, wx0, wy0, wx1, wy1, WOOD_DD, True)
    rail = wy0 + 2
    im.light(rect(wx0 + 1, rail, wx1 - 1, rail), '#c89a1e')                    # the rail
    im.light(rect(wx0 + 1, wy1 - 2, wx1 - 1, wy1 - 1), '#d8a860')              # the floor of the window
    for i, (kind, c, c_d) in enumerate((('dress', '#c8382a', '#8a2424'), ('coat', '#2f8a8a', '#1f6464'),
                                        ('shirt', '#7a4aa0', '#56327a'), ('skirt', '#e86a8a', '#b0405a'))):
        garment(im, wx0 + 2 + i * 6, rail, kind, c, c_d)
    paint(im, rect(wx0 - 1, wy1 + 1, wx1 + 1, wy1 + 1), CL_L)
    paint(im, rect(wx0 - 1, wy1 + 2, wx1 + 1, wy1 + 2), CL_D)
    awning(im, wx0 - 2, wx1 + 2, wy0 - 6, 4, '#ffd24a', '#c89a1e')
    dx0, dx1 = 40, 53
    paint(im, rect(dx0, B - 25, dx1, B - 1), WOOD_DD)
    paint(im, rect(dx0 + 1, B - 24, dx1 - 1, B - 1), '#2f8a8a')
    paint(im, rect(dx0 + 1, B - 24, dx0 + 1, B - 1), '#4fb4b0')
    paint(im, rect(dx1 - 1, B - 24, dx1 - 1, B - 1), '#1f6464')
    panes(im, dx0 + 3, B - 21, dx1 - 3, B - 11, '#1f6464', True)
    paint(im, rect(dx0 + 3, B - 8, dx1 - 3, B - 3), '#1f6464')                 # a panel
    paint(im, rect(dx0 + 4, B - 7, dx1 - 4, B - 4), '#2f8a8a')
    paint(im, {(dx1 - 3, B - 13), (dx1 - 3, B - 12)}, GOLD_L)
    step(im, dx0 - 2, dx1 + 2, B)
    roof(im, x0, x1, B, CL_ROOF, lit=x0 + 16)
    top = e - ROOF + 1
    chimney(im, 44, 49, top - 7, top + 5)
    hx0, hb = 16, e - 7                                                        # the top hat, sitting on the roof
    paint(im, rect(hx0, hb - 1, hx0 + 15, hb), HAT)                            # its brim
    paint(im, rect(hx0, hb - 1, hx0 + 15, hb - 1), HAT_L)
    paint(im, rect(hx0 + 3, hb - 11, hx0 + 12, hb - 2), HAT)                   # its crown
    paint(im, rect(hx0 + 3, hb - 11, hx0 + 4, hb - 2), HAT_L)
    paint(im, rect(hx0 + 3, hb - 11, hx0 + 12, hb - 11), HAT_L)
    paint(im, rect(hx0 + 3, hb - 4, hx0 + 12, hb - 2), '#ffd24a')             # its gold band
    paint(im, rect(hx0 + 3, hb - 2, hx0 + 12, hb - 2), '#c89a1e')
    board(im, dx0 - 4, e + 1, dx1 + 4, e + 10)                                 # the sign: a shirt
    icon(im, (dx0 + dx1) // 2 - 4, e + 2, SHIRT, {'a': '#c8382a', 'b': '#8a2424'})
    paint(im, {((dx0 + dx1) // 2, e + 4), ((dx0 + dx1) // 2, e + 6)}, '#fff6dc')       # its buttons
    im.at.update(roof_r=(x1 + 5 - 2, e - 12))
    return outline(im), B


# ------------------------------------------------------------------ the blacksmith (tools/art/shops/smithy.png)
SM_ROOF = ('#a83a2a', '#d0604a', '#7a2a1e', '#4a1810')
BRICK, BRICK_L, BRICK_D, MORTAR = '#7a3a32', '#a8584a', '#5a2a24', '#4a3628'
GREY, GREY_L, GREY_D = '#9a94a8', '#b4aec0', '#76708a'
FIRE_R, FIRE_O, FIRE_Y, FIRE_W = '#e0402a', '#ff8a3a', '#ffd24a', '#fff6c8'
ANVIL = ('aaaaaaaaa...',
         '.aaaaaaaaaaa',
         '...aaaaaa...',
         '....aaaa....',
         '...aaaaaa...',
         '..aaaaaaaa..')


def bricks(im, pts, x0, y0):
    """Brick courses over a set of pixels: three rows each (two of brick, one of mortar), the bricks six long, offset."""
    for x, y in pts:
        r, dy = (y - y0) // 3, (y - y0) % 3
        if dy == 2 or (x - x0 + (r % 2) * 3) % 6 == 5:
            c = MORTAR
        else:
            c = BRICK_L if dy == 0 and (x - x0 + (r % 2) * 3) % 6 < 2 else BRICK
            if (x * 7 + r * 13) % 17 == 0:
                c = BRICK_D
        im.put(x, y, c)


def forge_fire(im, x0, y0, x1, y1, frame=0):
    """The glow in the forge's mouth: coals along the bottom, flames licking up (lit)."""
    for x in range(x0, x1 + 1):
        h = 3 + (x * 5 + frame * 3) % 4 + (2 if (x + frame) % 5 == 2 else 0)
        for y in range(y1 - h, y1 + 1):
            d = y1 - y
            c = FIRE_W if d <= 1 and (x + frame) % 3 == 0 else FIRE_Y if d <= 2 else FIRE_O if d <= h - 2 else FIRE_R
            im.lput(x, y, c)
    for x in range(x0, x1 + 1, 2):                                            # coals
        im.lput(x, y1, '#ffb04a' if (x + frame) % 4 else FIRE_W)


def smithy_front():
    """Brick under a red roof, the forge's mouth glowing on the left with the anvil before it, tools on the wall, a plank
    door in a stone bay on the right; the sign (an anvil) on an iron arm, a wide chimney."""
    W_, H_ = 72, 86
    B = H_ - 2
    im = Pic(W_, H_)
    x0, x1 = 5, 62
    e = eaves_y(B)
    bricks(im, rect(x0, e, x1, B - 1), x0, e)
    paint(im, rect(x0, e, x1, e + 1), BRICK_D)
    bay = rect(43, e + 4, x1, B - 1)                                          # the stone bay round the door
    shade(im, bay, GREY, GREY_L, GREY_D)
    for x, y in bay:
        if (y - e) % 5 == 0 or ((x + ((y - e) // 5) * 4) % 8 == 0):
            im.put(x, y, GREY_D)
    for x in (x0, x1 - 1):
        paint(im, rect(x, e, x + 1, B - 1), WOOD_D)
        paint(im, rect(x, e + 2, x, B - 1), WOOD)
    footing(im, x0 - 1, x1 + 1, B)
    # the forge's mouth: a round-topped opening, the fire in it, a stone sill, the anvil black before it
    mx0, mx1, mt = 9, 33, B - 25
    mouth = ell((mx0 + mx1 + 1) / 2, mt + 7, (mx1 - mx0 + 1) / 2, 7) | rect(mx0, mt + 7, mx1, B - 6)
    paint(im, {(x + dx, y + dy) for x, y in mouth for dx, dy in ((1, 0), (-1, 0), (0, -1))} - mouth, GREY_D)
    im.light(mouth, '#5a1e14')
    im.light({(x, y) for x, y in mouth if y >= mt + 7}, '#8a2a18')
    forge_fire(im, mx0 + 1, mt + 9, mx1 - 1, B - 7)
    im.light({(x, y) for x, y in mouth if y < mt + 4}, '#3a1410')
    paint(im, rect(mx0 - 1, B - 6, mx1 + 1, B - 6), GREY_L)
    ax = 15                                                                     # the anvil, dark against the fire
    icon(im, ax, B - 13, ANVIL, {'a': '#2a2430'})
    paint(im, rect(ax + 1, B - 13, ax + 8, B - 13), '#5a5468')
    paint(im, rect(ax + 4, B - 7, ax + 7, B - 6), '#3a3440')
    # tools on the wall between: a hammer and tongs
    paint(im, rect(37, B - 25, 37, B - 14), WOOD_L)
    paint(im, rect(35, B - 26, 39, B - 24), '#5a6070')
    paint(im, rect(35, B - 26, 39, B - 26), '#a8b0c0')
    paint(im, {(40, B - 24), (40, B - 20), (41, B - 19), (41, B - 23), (40, B - 22), (41, B - 21), (40, B - 18), (40, B - 14)}, '#5a6070')
    # the door: planks, iron straps, light under it
    dx0, dx1 = 47, 58
    paint(im, rect(dx0, B - 24, dx1, B - 1), WOOD_DD)
    paint(im, rect(dx0 + 1, B - 23, dx1 - 1, B - 1), WOOD)
    for x in range(dx0 + 1, dx1):
        if (x - dx0) % 3 == 0:
            paint(im, rect(x, B - 23, x, B - 1), WOOD_D)
    paint(im, rect(dx0 + 1, B - 23, dx0 + 1, B - 1), WOOD_L)
    for y in (B - 20, B - 6):
        paint(im, rect(dx0 + 1, y, dx1 - 1, y), '#3a3440')
    panes(im, dx0 + 3, B - 19, dx1 - 3, B - 13, WOOD_DD, True, bars=((dx0 + dx1) // 2,))
    paint(im, {(dx1 - 2, B - 11), (dx1 - 2, B - 10)}, GOLD_L)
    step(im, dx0 - 2, dx1 + 2, B)
    roof(im, x0, x1, B, SM_ROOF, lit=x0 + 16)
    top = e - ROOF + 1
    cx0 = 14                                                                    # a wide brick chimney, for the forge
    bricks(im, rect(cx0, top - 9, cx0 + 9, top + 6), cx0, top - 9)
    paint(im, rect(cx0, top - 9, cx0, top + 6), BRICK_L)
    paint(im, rect(cx0 - 1, top - 11, cx0 + 10, top - 10), STONE_D)
    paint(im, rect(cx0 - 1, top - 11, cx0 + 10, top - 11), STONE_L)
    # the sign: a board under the eave over the door, on two short chains, an anvil on it
    sx0, sy0 = dx0 - 1, e + 3
    paint(im, {(sx0 + 2, e + 2), (sx0 + 10, e + 2)}, '#3a3440')
    board(im, sx0, sy0, sx0 + 12, sy0 + 8)
    icon(im, sx0 + 2, sy0 + 2, ('aaaaaa...', '.aaaaaaaa', '..aaaa...', '...aa....', '..aaaa...'), {'a': '#2a2430'})
    paint(im, rect(sx0 + 3, sy0 + 2, sx0 + 7, sy0 + 2), '#6a6478')
    im.at.update(smoke=(cx0 + 4, top - 12))
    return outline(im), B


# ------------------------------------------------------------------ the casino (tools/art/shops/casino.png)
CA_ROOF = ('#9a1e2e', '#c8384a', '#701420', '#460c14')
PLUM, PLUM_L, PLUM_D = '#3a2a3e', '#45324a', '#26182a'
SUITS = {
    'spade': ('..a..', '.aaa.', 'aaaaa', 'aaaaa', '..a..'),
    'heart': ('aa.aa', 'aaaaa', 'aaaaa', '.aaa.', '..a..'),
    'diamond': ('..a..', '.aaa.', 'aaaaa', '.aaa.', '..a..'),
    'club': ('.aaa.', 'aaaaa', '.aaa.', 'aaaaa', '..a..'),
}


def bulbs(im, pts, on='#fff1a0', off='#c89a3a', phase=0):
    for i, (x, y) in enumerate(pts):
        im.lput(x, y, on if (i + phase) % 2 == 0 else off)


def casino_front():
    """Two storeys of dark plum between gold pilasters under a red roof: three tall arched windows lit upstairs, red curtains
    in them; downstairs a red and gold awning over a slot machine in the window and a red door in a frame of bulbs. Up its
    right side a tall sign of bulbs with the four suits on it."""
    W_, H_ = 72, 118
    B = H_ - 2
    im = Pic(W_, H_)
    x0, x1 = 5, 58
    e1 = B - 36                                                                 # the floor between
    e = B - 72                                                                  # the eaves
    paint(im, rect(x0, e, x1, B - 1), PLUM)
    for y in range(e + 4, B - 1, 4):                                            # boards
        paint(im, rect(x0, y, x1, y), PLUM_D)
    paint(im, rect(x0, e, x1, e + 2), PLUM_D)
    for x in (x0, x1 - 1, (x0 + x1) // 2):                                      # gold pilasters
        paint(im, rect(x, e, x + 1, B - 1), GOLD)
        paint(im, rect(x, e, x, B - 1), GOLD_L)
        paint(im, rect(x + 1, e, x + 1, B - 1), GOLD_D)
    paint(im, rect(x0 - 1, e1 - 1, x1 + 1, e1 + 1), GOLD)                       # the cornice between the floors
    paint(im, rect(x0 - 1, e1 - 1, x1 + 1, e1 - 1), GOLD_L)
    paint(im, rect(x0 - 1, e1 + 1, x1 + 1, e1 + 1), GOLD_D)
    footing(im, x0 - 1, x1 + 1, B)
    for wx in (9, 23, 37):                                                      # upstairs: three tall arched windows
        arch = ell(wx + 5, e + 13, 5, 4) | rect(wx, e + 13, wx + 10, e + 31)
        paint(im, {(x + dx, y + dy) for x, y in arch for dx, dy in ((1, 0), (-1, 0), (0, -1), (0, 1))} - arch, GOLD_D)
        im.light(arch, WARM)
        im.light({(x, y) for x, y in arch if y <= e + 13}, WARM_L)
        im.light({(x, y) for x, y in arch if y >= e + 29}, WARM_D)
        for x, y in arch:                                                       # red curtains, tied back
            dxl, dxr = x - wx, wx + 10 - x
            reach = 3 if y < e + 20 else 2 if y < e + 24 else 3
            if dxl < reach or dxr < reach:
                im.lput(x, y, '#c8384a' if min(dxl, dxr) < reach - 1 else '#ff7a8a')
        im.light({(wx + 2, e + 22), (wx + 8, e + 22)}, GOLD_L)                  # the tie-backs
        paint(im, rect(wx - 1, e + 32, wx + 11, e + 33), GOLD)
        paint(im, rect(wx - 1, e + 32, wx + 11, e + 32), GOLD_L)
    awning(im, x0 + 1, x1 - 1, e1 + 3, 4, '#c8384a', '#ffd76b', GOLD_D)
    # downstairs: the slot machine in the window
    wx0, wx1, wy0, wy1 = 9, 28, B - 25, B - 8
    paint(im, rect(wx0 - 1, wy0 - 1, wx1 + 1, wy1 + 1), GOLD_D)
    im.light(rect(wx0, wy0, wx1, wy1), '#3a2238')
    im.light(rect(wx0, wy0, wx1, wy0 + 1), '#5a3050')
    sx0, sx1 = wx0 + 3, wx1 - 3
    im.light(rect(sx0, wy0 + 3, sx1, wy1), '#c8384a')                           # the machine
    im.light(rect(sx0, wy0 + 3, sx1, wy0 + 4), '#ff7a8a')
    im.light(rect(sx0 + 1, wy0 + 6, sx1 - 1, wy0 + 11), '#fff6dc')              # its three reels
    for i in range(3):
        rx = sx0 + 2 + i * 4
        im.light({(rx, wy0 + 8), (rx + 1, wy0 + 8), (rx, wy0 + 9), (rx + 1, wy0 + 9)}, '#c8384a')   # a cherry on each
        im.lput(rx + 1, wy0 + 7, '#3f8f42')
    for x in (sx0 + 4, sx0 + 8):
        im.light(rect(x, wy0 + 6, x, wy0 + 11), '#c8b48a')
    im.light(rect(sx0 + 1, wy1 - 3, sx1 - 1, wy1 - 2), '#701420')
    im.light(rect(sx1 + 1, wy0 + 5, sx1 + 1, wy0 + 9), '#d0d0e0')              # its arm
    im.light({(sx1 + 1, wy0 + 4), (sx1 + 2, wy0 + 4), (sx1 + 1, wy0 + 3), (sx1 + 2, wy0 + 3)}, '#ff5a5a')
    # the door: red, two leaves, in a frame of bulbs
    dx0, dx1 = 35, 52
    bulbs(im, [(x, B - 27) for x in range(dx0 - 1, dx1 + 2, 2)] + [(x, y) for y in range(B - 25, B - 1, 2) for x in (dx0 - 1, dx1 + 1)])
    paint(im, rect(dx0 + 1, B - 25, dx1 - 1, B - 1), '#9a1e2e')
    paint(im, rect(dx0 + 1, B - 25, dx1 - 1, B - 25), '#c8384a')
    paint(im, rect((dx0 + dx1) // 2, B - 24, (dx0 + dx1) // 2, B - 1), '#460c14')
    for lx in (dx0 + 3, (dx0 + dx1) // 2 + 2):
        panes(im, lx, B - 22, lx + 4, B - 13, '#701420', True)
    paint(im, {((dx0 + dx1) // 2 - 2, B - 10), ((dx0 + dx1) // 2 + 2, B - 10)}, GOLD_L)
    step(im, dx0 - 2, dx1 + 2, B)
    roof(im, x0, x1, B - 37, CA_ROOF, lit=x0 + 16, rows=24)
    paint(im, rect(x0 - 5 + 4, e - 25, x1 + 5 - 4, e - 25), GOLD_L)             # a gold ridge
    top = e - 24 + 1
    chimney(im, 14, 19, top - 7, top + 5)
    # the sign up its right side: bulbs round a cream board, the four suits on it
    sx0, sx1, sy0, sy1 = x1 + 3, x1 + 11, e + 4, e1 - 4
    paint(im, rect(x1 + 1, sy0 + 3, x1 + 2, sy0 + 4) | rect(x1 + 1, sy1 - 4, x1 + 2, sy1 - 3), '#3a3440')
    paint(im, rect(sx0, sy0, sx1, sy1), '#8a5f12')
    im.light(rect(sx0 + 1, sy0 + 1, sx1 - 1, sy1 - 1), '#fff1c8')
    bulbs(im, [(x, sy0) for x in range(sx0, sx1 + 1, 2)] + [(x, sy1) for x in range(sx0, sx1 + 1, 2)] +
          [(x, y) for y in range(sy0 + 2, sy1 - 1, 2) for x in (sx0, sx1)], '#fff6c8', '#d9a52c', 1)
    for i, (suit, c) in enumerate((('spade', '#2a2030'), ('heart', '#d0304a'), ('diamond', '#d0304a'), ('club', '#2a2030'))):
        for y, row in enumerate(SUITS[suit]):
            for x, ch in enumerate(row):
                if ch == 'a':
                    im.lput(sx0 + 2 + x, sy0 + 3 + i * 7 + y, c)
    return outline(im), B


# ------------------------------------------------------------------ the jeweler (tools/art/shops/jeweler.png)
JW_ROOF = ('#2e3a6e', '#4a5a9a', '#1e2650', '#121836')
JW, JW_D, JW_L = '#ecebf2', '#c4c2d4', '#ffffff'
VELVET, VELVET_L, VELVET_D = '#5a1e3a', '#6e3952', '#44162c'
GEM = ('..aaaaa..',
       '.abbcbba.',
       'aaaaaaaaa',
       '.abbbbba.',
       '..abbba..',
       '...aba...',
       '....a....')


def jeweler_front():
    """White walls between gold pilasters under a navy roof trimmed with gold; a window of velvet with jewels on it, lit
    from above; a navy door with lit glass; a cut gem on the sign."""
    W_, H_ = 64, 78
    B = H_ - 2
    im = Pic(W_, H_)
    x0, x1 = 5, 56
    e = eaves_y(B)
    wall(im, x0, x1, e, B, JW, JW_D, post=GOLD, post_l=GOLD_L)
    for x in (x0 + 1, x1):
        paint(im, rect(x, e + 3, x, B - 1), GOLD_D)
    footing(im, x0 - 1, x1 + 1, B)
    wx0, wx1, wy0, wy1 = 9, 32, B - 24, B - 8
    paint(im, rect(wx0 - 1, wy0 - 1, wx1 + 1, wy1 + 1), GOLD_D)
    paint(im, rect(wx0 - 1, wy0 - 1, wx1 + 1, wy0 - 1), GOLD_L)
    im.light(rect(wx0, wy0, wx1, wy1), VELVET)
    im.light(rect(wx0, wy0, wx1, wy0 + 2), '#8a4a6a')                           # lit from above
    im.light(rect(wx0, wy0 + 3, wx1, wy0 + 4), VELVET_L)
    im.light(rect(wx0, wy1 - 3, wx1, wy1), VELVET_D)
    nx = wx0 + 5                                                                # a necklace on a bust, a ruby on it
    im.light({(nx + i, wy0 + 5 + round(3 * math.sin(i / 8 * math.pi))) for i in range(9)}, GOLD_L)
    im.light({(nx + 4, wy0 + 9), (nx + 4, wy0 + 10), (nx + 3, wy0 + 9), (nx + 5, wy0 + 9)}, '#e0304a')
    im.lput(nx + 4, wy0 + 9, '#ff8a9a')
    for gx, c, hi in ((wx1 - 9, '#3a6ae0', '#a8c8ff'), (wx1 - 4, '#2aa060', '#a8f0c0')):   # gems on little stands
        im.light(rect(gx, wy1 - 5, gx + 2, wy1 - 4), GOLD)
        im.light(rect(gx + 1, wy1 - 3, gx + 1, wy1 - 2), GOLD_D)
        im.light({(gx, wy1 - 7), (gx + 1, wy1 - 8), (gx + 2, wy1 - 7), (gx + 1, wy1 - 6), (gx + 1, wy1 - 7)}, c)
        im.lput(gx + 1, wy1 - 8, hi)
    for x, y in ((wx0 + 3, wy0 + 3), (wx1 - 6, wy0 + 6), (wx0 + 14, wy1 - 4)):   # glints
        im.lput(x, y, '#ffffff')
        for ddx, ddy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            im.lput(x + ddx, y + ddy, '#fff1c8')
    paint(im, rect(wx0 - 2, wy1 + 2, wx1 + 2, wy1 + 2), JW_L)
    dx0, dx1 = 38, 51
    paint(im, rect(dx0, B - 25, dx1, B - 1), GOLD_D)
    paint(im, rect(dx0 + 1, B - 24, dx1 - 1, B - 1), JW_ROOF[0])
    paint(im, rect(dx0 + 1, B - 24, dx0 + 1, B - 1), JW_ROOF[1])
    panes(im, dx0 + 3, B - 22, dx1 - 3, B - 13, JW_ROOF[2], True)
    paint(im, rect(dx0 + 3, B - 9, dx1 - 3, B - 4), JW_ROOF[2])
    paint(im, {(dx1 - 3, B - 11)}, GOLD_L)
    step(im, dx0 - 2, dx1 + 2, B)
    roof(im, x0, x1, B, JW_ROOF, lit=x0 + 16)
    paint(im, rect(x0 - 1, e - ROOF - 1, x1 + 1, e - ROOF - 1), GOLD_L)          # gold along its ridge ...
    paint(im, rect(x0 - 5, e, x1 + 5, e), GOLD)                                   # ... and its eave
    top = e - ROOF + 1
    chimney(im, 13, 18, top - 7, top + 5)
    board(im, 34, e + 2, 55, e + 11, rim=GOLD_D)                                  # the sign: a cut gem
    paint(im, rect(35, e + 3, 54, e + 3), GOLD_L)
    icon(im, 40, e + 3, GEM, {'a': '#3a6ae0', 'b': '#a8e4f4', 'c': '#ffffff'})
    return outline(im), B


# ------------------------------------------------------------------ the night market (tools/art/shops/nightshop-open.png)
NM_ROOF = ('#5a5a9a', '#7c7cc0', '#3e3e74', '#26264a')
NM, NM_D = '#e6d6bc', '#c4ae8a'
MOON = ('..XX.', '.XX..', 'XX...', 'XX..o', '.XX..', '..XX.')


def night_market():
    """Cream walls under a periwinkle roof: on the left its stall open for the night, a starry canopy and a string of
    coloured bulbs over a counter of jars and boxes, lamplight behind; on the right its door, open and lit; the moon sign
    on an iron arm."""
    W_, H_ = 66, 78
    B = H_ - 2
    im = Pic(W_, H_)
    x0, x1 = 5, 56
    e = eaves_y(B)
    wall(im, x0, x1, e, B, NM, NM_D)
    footing(im, x0 - 1, x1 + 1, B)
    sx0, sx1, sy0 = 8, 35, B - 27                                                # the stall's opening
    paint(im, rect(sx0 - 1, sy0, sx1 + 1, B - 5), WOOD_DD)
    im.light(rect(sx0, sy0 + 1, sx1, B - 6), '#5a3a3a')
    im.light(rect(sx0, sy0 + 7, sx1, B - 12), '#f2b45a')                       # lamplight inside, on shelves
    im.light(rect(sx0, sy0 + 7, sx1, sy0 + 8), '#ffd76b')
    for y in (sy0 + 12,):
        im.light(rect(sx0, y, sx1, y), '#a8703c')
    jars = ('#5fd4ff', '#b8f070', '#ff8ad8', '#ffd24a', '#ff8a3a', '#7ad8ff', '#ff6a8a')
    for i, x in enumerate(range(sx0 + 1, sx1, 3)):                              # jars on the shelf
        c = jars[i % len(jars)]
        im.light(rect(x, sy0 + 9, x + 1, sy0 + 11), c)
        im.lput(x, sy0 + 9, blend(col(c), col('#ffffff'), .5))
    canopy = rect(sx0 - 2, sy0 - 1, sx1 + 2, sy0 + 5)                           # the canopy, dark with stars
    paint(im, canopy, '#2a2a5a')
    paint(im, rect(sx0 - 2, sy0 - 1, sx1 + 2, sy0 - 1), '#3d2a6b')
    for x in range(sx0 - 2, sx1 + 3):
        if (x - sx0) % 4 == 1:
            im.put(x, sy0 + 6, '#2a2a5a')
    for x, y in ((sx0 + 2, sy0 + 1), (sx0 + 9, sy0 + 3), (sx0 + 15, sy0 + 1), (sx0 + 22, sy0 + 3), (sx0 + 27, sy0 + 1)):
        im.lput(x, y, '#fff1c8')
    lamps = ('#ff6a8a', '#ffd24a', '#5fd4ff', '#b8f070', '#ff8ad8')            # a string of bulbs along its hem
    for i, x in enumerate(range(sx0 - 1, sx1 + 2, 3)):
        y = sy0 + 7 + (1 if i % 2 else 0)
        im.lput(x, y, lamps[i % len(lamps)])
    paint(im, rect(sx0 - 2, B - 12, sx1 + 2, B - 10), WOOD_L)                   # the counter
    paint(im, rect(sx0 - 2, B - 9, sx1 + 2, B - 5), WOOD)
    paint(im, rect(sx0 - 2, B - 12, sx1 + 2, B - 12), '#d8a868')
    for x in range(sx0, sx1 + 1, 6):
        paint(im, rect(x, B - 9, x, B - 5), WOOD_D)
    goods = (('#ff8a3a', 3, 3), ('#5fd4ff', 2, 4), ('#ff8ad8', 4, 2), ('#b8f070', 3, 3), ('#ffd24a', 2, 2), ('#7a5cb8', 4, 3))
    x = sx0
    for c, w, h in goods:                                                      # boxes and jars on it
        im.light(rect(x, B - 12 - h, x + w - 1, B - 13), c)
        im.light(rect(x, B - 12 - h, x + w - 1, B - 12 - h), blend(col(c), col('#ffffff'), .45))
        x += w + 2
    dx0, dx1 = 41, 53                                                           # the door, open: lamplight in it
    paint(im, rect(dx0, B - 25, dx1, B - 1), WOOD_DD)
    im.light(rect(dx0 + 1, B - 24, dx1 - 1, B - 1), WARM)
    im.light(rect(dx0 + 1, B - 24, dx1 - 1, B - 22), WARM_L)
    im.light(rect(dx0 + 1, B - 24, dx0 + 3, B - 1), '#3e3e74')                  # the door itself, swung in
    im.light(rect(dx0 + 1, B - 24, dx0 + 1, B - 1), '#5a5a9a')
    step(im, dx0 - 2, dx1 + 2, B)
    roof(im, x0, x1, B, NM_ROOF, lit=x0 + 16)
    top = e - ROOF + 1
    chimney(im, 42, 47, top - 7, top + 5)
    my = e + 2                                                                  # the moon sign on an iron arm (as the Magic shop's)
    paint(im, rect(x1 + 1, my, x1 + 8, my), STEEL_D)
    paint(im, {(x1 + 2, my + 1), (x1 + 2, my + 2), (x1 + 7, my + 1), (x1 + 7, my + 2)}, STEEL)
    paint(im, rect(x1 + 1, my + 3, x1 + 9, my + 11), WOOD_DD)
    paint(im, rect(x1 + 2, my + 4, x1 + 8, my + 10), '#3b2566')
    icon(im, x1 + 3, my + 4, MOON, {'X': GOLD_L, 'o': '#fff6c8'})
    return outline(im), B


# ------------------------------------------------------------------ the Magic shop: its own picture (magicshop.py)
MAGIC_LIT = {hx(c)[:3] for c in ('#ffb84a', '#fff0b8', '#7fe8ff', '#dcfbff', '#3aa6d0', '#e070ff', '#f6c4ff', '#9a3ac8',
                                 '#7cf08a', '#d4ffd0', '#36a85a', '#fff6c8', '#ffffff', '#1e1838', '#2c2452')}


def magic_shop():
    """The wizard's tower as the Plaza has it (magicshop.magicshop()): what glows in it (its windows, the stars' cores)
    is kept lit at dusk."""
    import magicshop
    src = magicshop.magicshop(False)
    im = Pic(src.w, src.h)
    for y in range(src.h):
        for x in range(src.w):
            c = src.p[y][x]
            if c[3]:
                im.p[y][x] = c
                if c[:3] in MAGIC_LIT:
                    im.lit.add((x, y))
    return im, 30 + 56


# ------------------------------------------------------------------ the street lamp (plaza.street_lamp())
LAMP_FOOT = plaza.LAMP_FOOT                     # (8, 43): where its foot meets the pavement, in its picture (17 x 45)
GLASS_DARK = {hx('#ffd24a')[:3]: '#2c2a4c', hx('#ffe88a')[:3]: '#36345a', hx('#fff6c8')[:3]: '#5c5a86'}


def lamp_dark():
    """The Plaza's street lamp before it is lit: its panes dark glass with a cold glint, its iron at dusk."""
    im = plaza.street_lamp(False)
    out = Pic(im.w, im.h)
    for y in range(im.h):
        for x in range(im.w):
            c = im.p[y][x]
            if c[3]:
                if c[:3] in GLASS_DARK:
                    out.p[y][x] = hx(GLASS_DARK[c[:3]])
                    out.lit.add((x, y))
                else:
                    out.p[y][x] = c
    return dusk(out)


def lamp_glass():
    """Its panes, lit (as plaza.street_lamp() has them)."""
    im = plaza.street_lamp(False)
    out = Img(im.w, im.h)
    for y in range(im.h):
        for x in range(im.w):
            if im.p[y][x][3] and im.p[y][x][:3] in GLASS_DARK:
                out.p[y][x] = im.p[y][x]
    return out


LIGHT = '#ffd98a'                                # the colour of lamplight, laid over what it falls on


def pool(im, cx, cy, rings, ry_k=1.0, colour=LIGHT):
    """Light laid on a picture in rings: [(radius, alpha)] from the middle out, each ring's edge dithered into the next.
    `ry_k` squashes them (a pool on the ground). Where rings meet, the stronger one wins."""
    c = col(colour)
    for y in range(im.h):
        for x in range(im.w):
            d = math.hypot(x + .5 - cx, (y + .5 - cy) / ry_k)
            a = 0
            for i, (r, alpha) in enumerate(rings):
                if d <= r or (d <= r + 1.6 and (x + y) % 2 == 0):
                    a = alpha
                    break
            if a:
                old = im.p[y][x]
                im.p[y][x] = c[:3] + (max(old[3], round(a * 255)),) if not old[3] or old[:3] == c[:3] else old


# where the lamp picture's top left goes in the light's picture
LIT_AT = (22, 10)
LIT_W, LIT_H = 61, 68


def lamp_light():
    """A lamp coming on: its panes lit, a halo round its head, the wall and the pavement round its foot lit warm (see-through),
    one picture for every lamp (LIT_AT: where the lamp itself is in it)."""
    im = Img(LIT_W, LIT_H)
    ox, oy = LIT_AT
    fx, fy = ox + LAMP_FOOT[0] + .5, oy + LAMP_FOOT[1] + .5
    hx_, hy_ = ox + 8.5, oy + 10
    pool(im, hx_, hy_, [(5, .58), (9, .4), (13, .26), (18, .15), (24, .07)])   # the halo round its head
    pool(im, hx_, hy_ + 16, [(10, .17), (15, .09)], 1.9)                       # the wall behind it, lit down to the ground
    pool(im, fx, fy, [(10, .5), (16, .34), (22, .2), (29, .09)], .26)          # its pool on the pavement
    im.paste(lamp_glass(), ox, oy)
    return im


# ------------------------------------------------------------------ the sky: dusk in bands, gold at the roofs, night at the top
SKY_W, SKY_H = 192, 184
SKY = ((184, '#1d1c42'), (160, '#262450'), (140, '#322b5a'), (122, '#433266'), (106, '#5a396e'), (92, '#773f73'),
       (79, '#994a75'), (67, '#ba5872'), (56, '#d6676c'), (45, '#ea7f66'), (34, '#f59a66'), (23, '#fab571'), (12, '#fdcf86'))
NIGHT = SKY[0][1]                                # the sky above the picture (the page's background)


def sky():
    """The bands, each one's last row dithered into the next; a few faint stars in the darker ones (the bright ones are
    stars.png, which twinkle)."""
    im = Img(SKY_W, SKY_H)
    im.bands([(SKY_H - top, c) for top, c in SKY])
    rnd = lcg(31)
    for _ in range(46):
        x, y = int(next(rnd) * SKY_W), int(next(rnd) * 96)
        k = next(rnd)
        if y > 70 and k < .6:
            continue
        under = im.p[y][x]
        im.put(x, y, blend(under, col('#d8d4ff'), .25 + .3 * (1 - y / 96) * k))
    return im


STAR_TILES = ((157, 131, 7, 101), (211, 113, 6, 202))     # each twinkling layer's tile: w, h, how many, seed


def stars(w, h, n, seed):
    """Bright stars strewn over a see-through tile (never two close, across its edges too): most a single pixel, some a
    small cross."""
    im = Img(w, h)
    rnd = lcg(seed)
    placed = []
    while len(placed) < n:
        x, y = int(next(rnd) * w), int(next(rnd) * h)
        if any(min(abs(x - a), w - abs(x - a)) < 22 and min(abs(y - b), h - abs(y - b)) < 22 for a, b in placed):
            continue
        placed.append((x, y))
        kind = next(rnd)
        if kind < .35:                                                       # a cross of light
            im.put(x, y, '#ffffff')
            for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                im.put((x + dx) % w, (y + dy) % h, '#b8c0ff')
        elif kind < .7:
            im.put(x, y, '#fff6dc')
        else:
            im.put(x, y, '#c8ccff')
    return im


# ------------------------------------------------------------------ far off: hills with a few houses, firs against the sky
FAR_W, FAR_H = 240, 84
HILL, HILL_L, HOUSE, FIRS, FIRS_L = '#5b3c6c', '#6c4878', '#4a3060', '#38284e', '#4a3462'


def far():
    """A long low hill behind the town with small houses on it, their windows lit, and firs in front of it whose points
    rise over the roofs; the whole a repeating tile, its foot on the street's line."""
    im = Img(FAR_W, FAR_H)
    B = FAR_H - 1
    hill = {}
    for x in range(FAR_W):
        t = x / FAR_W * 2 * math.pi
        top = round(B - 58 - 6 * math.sin(t) - 3 * math.sin(3 * t + 1.3) - 2 * math.sin(5 * t + .4))
        hill[x] = top
        paint(im, rect(x, top, x, B), HILL)
        im.put(x, top, HILL_L)
    for hx0, w in ((12, 8), (31, 6), (88, 9), (104, 7), (150, 8), (196, 7), (214, 9)):     # houses along the hill
        base = max(hill[x] for x in range(hx0, hx0 + w)) + 2
        paint(im, rect(hx0, base - 5, hx0 + w - 1, B), HOUSE)
        roof_ = poly([(hx0 - 1, base - 4.5), (hx0 + w + 1, base - 4.5), (hx0 + w / 2, base - 4.5 - w / 2)])
        paint(im, roof_, HOUSE)
        paint(im, {(x, y) for x, y in roof_ if (x - 1, y) not in roof_ or (x, y - 1) not in roof_}, '#5c3c70')
        for k in range(0, w - 2, 3):
            if (hx0 + k) % 4 != 1:
                im.put(hx0 + 1 + k, base - 2, '#f2b45a')
    for i, (fx, tall) in enumerate(((20, 30), (46, 38), (63, 26), (120, 34), (139, 44), (171, 29), (229, 36))):   # firs
        foot = B
        for y in range(foot - tall, foot + 1):
            t = (y - (foot - tall)) / tall
            half = .6 + t * tall * .2 + (1.2 if (y - foot + tall) % 5 in (3, 4) else 0) * t
            for x in range(int(fx - half), int(fx + half) + 1):
                im.put(x % FAR_W, y, FIRS)
            im.put(int(fx - half) % FAR_W, y, FIRS_L)
    rnd = lcg(5)
    for x in range(FAR_W):                                                   # round trees low along the foot
        top = B - 28 - round(6 * abs(math.sin(x / 7.3 + 1)) + 3 * next(rnd))
        for y in range(top, B + 1):
            if im.p[y][x][:3] != hx(FIRS)[:3]:
                im.put(x, y, FIRS)
        if im.p[top - 1][x][:3] != hx(FIRS)[:3]:
            im.put(x, top, FIRS_L)
    return im


# ------------------------------------------------------------------ the street: pavement, kerb, cobbles
PAVE_H, KERB_H = 12, 3
ROAD_STEPS = 4                                   # the cobbles go darker towards us in this many steps ...
ROAD_STEP = 16                                   # ... of this many rows; road.png is the darkest, on down the page
STREET_W = 48
STREET_H = PAVE_H + KERB_H + ROAD_STEPS * ROAD_STEP
SLAB, SLAB_L, SLAB_D, SLAB_J = '#5f5a76', '#6d6884', '#57526e', '#433f58'
KERB_T, KERB, KERB_D = '#7d7893', '#4a4560', '#353149'
COBBLE = ('#58526e', '#665f7c', '#4d4864', '#716a88', '#38334c')   # a stone, a lighter one, a darker one, its lit top, the joints
NIGHT_ROAD = '#141228'                           # what the road goes towards, far from every light


def cobble(x, y, shade_=0.0):
    """The road's stones, rounded: rows of five (four of stone, one of joint), stones eight long, every other row shifted
    half a stone; their corners cut, their tops lit, some lighter or darker; all of it `shade_` of the way to the night."""
    row_, dy = y // 5, y % 5
    sx_ = x + (row_ % 2) * 4
    stone, dx = sx_ // 8, sx_ % 8
    base, light, dark, top, joint = COBBLE
    if dy == 4 or dx == 7 or (dx in (0, 6) and dy in (0, 3)):
        c = joint
    else:
        tone = ((stone * 73856093) ^ (row_ * 19349663)) % 7
        c = light if tone == 0 else dark if tone in (1, 2) else base
        if dy == 0:
            c = top if tone != 1 else base
        elif dy == 3 or dx == 6:
            c = blend(col(c), col(joint), .45)
    return blend(col(c), col(NIGHT_ROAD), shade_) if shade_ else col(c)


def road_shade(y):
    """How far into the dark a row of the road is: a step every ROAD_STEP rows, the steps' edges dithered."""
    return min(ROAD_STEPS, y // ROAD_STEP) * .17


def street():
    """The tile under the shops: the pavement's slabs, the kerb, and the cobbles going darker towards us (road.png carries
    on below)."""
    im = Img(STREET_W, STREET_H)
    for y in range(STREET_H):
        for x in range(STREET_W):
            if y < PAVE_H:
                r, dy = y // 6, y % 6
                if dy == 5 or (x + r * 6) % 12 == 11:
                    c = SLAB_J
                else:
                    tone = (((x + r * 6) // 12) * 7 + r * 3) % 5
                    c = SLAB_L if dy == 0 else SLAB_D if tone == 1 else SLAB
            elif y == PAVE_H:
                c = KERB_T
            elif y < PAVE_H + KERB_H:
                c = KERB if (x // 8 + y) % 9 else KERB_D
                if y == PAVE_H + KERB_H - 1:
                    c = KERB_D
            else:
                ry = y - PAVE_H - KERB_H
                k = road_shade(ry)
                if ry % ROAD_STEP == ROAD_STEP - 1 and (x + y) % 2 == 0:            # a step's last row dithered into the next
                    k = road_shade(ry + 1)
                c = cobble(x, ry, k)
            im.put(x, y, c)
    return im


ROAD_W, ROAD_H = 16, 10


def road():
    """The darkest cobbles, on and on down the page: a tile that carries on from street.png's last rows."""
    im = Img(ROAD_W, ROAD_H)
    off = STREET_H - PAVE_H - KERB_H
    for y in range(ROAD_H):
        for x in range(ROAD_W):
            im.put(x, y, cobble(x, y + off, road_shade(10 ** 6)))
    return im


# ------------------------------------------------------------------ the row of shops
ROW_W = 592
LINE = 124                                       # the street's line in row.png: the shops stand on it
ROW_H = LINE + PAVE_H + KERB_H + 1
# the shops left to right, and the gap after each (the last one's: to the first, round the tile's seam); a sign that
# sticks out has room for the lamp after it; the alley with the bunting is the one after the clothes shop
SHOPS = (('library', library_front, 3), ('magic', magic_shop, 8), ('clothes', clothes_shop, 22), ('petshop', pet_shop, 3),
         ('smithy', smithy_front, 3), ('casino', casino_front, 8), ('jeweler', jeweler_front, 6), ('night', night_market, 14))
MIDDLE = 'petshop'                               # the shop whose middle is the picture's middle


def placed_shops():
    """Each shop, dusk-lit, and where its picture's top left goes in row.png: [[name, img, lit, (x, y), gap]]. The row is a
    tile (row.png repeats on a very wide screen): its middle is the middle of MIDDLE, and a shop over its edge goes on
    at the other one."""
    if _placed:
        return _placed
    out, x = [], 0
    for name, draw, gap in SHOPS:
        im, B = draw()
        lit = set(im.lit)
        img, (ax, ay) = fit(dusk(im))
        out.append([name, img, {(px - ax, py - ay) for px, py in lit}, (x, LINE - (B - ay)), gap, (ax, ay, dict(im.at))])
        x += img.w + gap
    if x != ROW_W:
        sys.exit(f'loading_plaza: the shops and their gaps come to {x}, not ROW_W ({ROW_W})')
    mid = next(o for o in out if o[0] == MIDDLE)
    shift = ROW_W // 2 - (mid[3][0] + mid[1].w // 2)
    for o in out:
        o[3] = ((o[3][0] + shift) % ROW_W, o[3][1])
        (ax, ay, pts), (rx, ry) = o[5], o[3]
        for k, v in pts.items():
            AT[f'{o[0]}.{k}'] = tuple(c + (rx - ax if i % 2 == 0 else ry - ay) for i, c in enumerate(v))
    _placed.extend(out)
    return out


_placed = []
AT = {}                                          # the shops' named points in row.png: 'petshop.smoke' ...


def lamp_spots():
    """Where the lamps stand (x of the post, in row.png): one in each gap between two shops, in its middle."""
    shops = placed_shops()
    out = []
    for name, img, lit, (x, y), gap, _ in shops:
        out.append(((x + img.w + gap // 2) % ROW_W, name))
    return out


LAMP_Y = LINE + 9                                # the lamps' feet: on the pavement, by the kerb
# which lamps are lit when (the page's data-step): the shops' gaps by the name of the shop before them. Half at first,
# every other one (on a phone: the one by the alley); two more at step 2; the rest at step 3.
LIT_AT_STEP = {1: ('library', 'clothes', 'smithy', 'jeweler'), 2: ('magic', 'petshop'), 3: ('casino', 'night')}


def comp(dst, src, ox, oy):
    """`src` laid over `dst` as the page lays one picture over another, see-through pixels over see-through ones too."""
    for y in range(src.h):
        for x in range(src.w):
            r, g, b, a = src.p[y][x]
            X, Y = ox + x, oy + y
            if not a or not (0 <= X < dst.w and 0 <= Y < dst.h):
                continue
            R, G, B_, A = dst.p[Y][X]
            sa, da = a / 255, A / 255
            oa = sa + da * (1 - sa)
            dst.p[Y][X] = tuple(round((s_ * sa + d_ * da * (1 - sa)) / oa) for s_, d_ in ((r, R), (g, G), (b, B_))) + (round(oa * 255),)


def paste_wrapped(dst, src, x, y):
    for dx in (-ROW_W, 0, ROW_W):
        dst.paste(src, x + dx, y)


def comp_wrapped(dst, src, x, y):
    for dx in (-ROW_W, 0, ROW_W):
        comp(dst, src, x + dx, y)


def window_pools(im, shops):
    """The light of the shops' lit windows and doors lying on the pavement before them: under each run of lit columns
    near the ground, a patch that widens and fades towards the kerb (see-through, over the pavement of street.png)."""
    c = col(LIGHT)
    for name, img, lit, (x, y), gap, _ in shops:
        foot = LINE - y                                                      # the street's line in the shop's picture
        cols = sorted({px for px, py in lit if foot - 26 <= py < foot - 4})
        runs, start = [], None
        for i, px in enumerate(cols):
            if start is None:
                start = px
            if i + 1 == len(cols) or cols[i + 1] != px + 1:
                if px - start >= 4:
                    runs.append((start, px))
                start = None
        layer = Img(img.w + 16, PAVE_H)
        for a, b in runs:
            for r in range(PAVE_H - 1):
                spread = r // 2
                alpha = .34 - r * .022
                for px in range(a - spread, b + spread + 1):
                    edge_ = px - (a - spread) < 2 or (b + spread) - px < 2
                    if edge_ and (px + r) % 2:
                        continue
                    layer.p[r][px + 8] = c[:3] + (round(255 * max(.05, alpha * (.6 if edge_ else 1))),)
        comp_wrapped(im, layer, x - 8, LINE)


def row(step=1):
    """The shops in their row on the street's line, the light of their windows on the pavement, their lamps before them:
    those lit from the start (LIT_AT_STEP[1]) with their light."""
    im = Img(ROW_W, ROW_H)
    shops = placed_shops()
    for name, img, lit, (x, y), gap, _ in shops:
        paste_wrapped(im, img, x, y)
    window_pools(im, shops)
    dark = lamp_dark()
    for x, _ in lamp_spots():
        paste_wrapped(im, dark, x - LAMP_FOOT[0], LAMP_Y - LAMP_FOOT[1])
    light = lamp_light()
    for x, after in lamp_spots():
        if any(after in LIT_AT_STEP[k] for k in range(1, step + 1)):
            comp_wrapped(im, light, x - LAMP_FOOT[0] - LIT_AT[0], LAMP_Y - LAMP_FOOT[1] - LIT_AT[1])
    return im


# ------------------------------------------------------------------ what moves, and what comes on
BUNT_FRAMES = 4
BUNT_COLOURS = ('#c8382a', '#ffd24a', '#3f9cc0', '#f6ecd8', '#7fd85a')       # (townlot.bunting's, and a green)


def bunting_frames():
    """The string of little flags across the alley, from the clothes shop's roof to the pet shop's: four frames of it
    swaying (its sag deepening and easing, the flags swinging), lit from below by the alley's lamp. Returns the strip and
    where its first frame's top left goes in row.png."""
    (x0, y0), (x1, y1) = AT['clothes.roof_r'], AT['petshop.roof_l']
    w, h = x1 - x0 + 3, 16
    frames = []
    for f in range(BUNT_FRAMES):
        sag = (5, 6, 5, 4)[f]
        swing = (0, 1, 0, -1)[f]
        im = Img(w, h)
        n = x1 - x0
        pts = []
        for i in range(n + 1):
            t = i / n
            yy = 2 + round(sag * 4 * t * (1 - t))
            im.put(1 + i, yy, '#4a3020')
            pts.append((1 + i, yy))
        k = 0
        for i in range(2, n - 1, 4):
            x, yy = pts[i]
            c = col(BUNT_COLOURS[k % len(BUNT_COLOURS)])
            lit_c = blend(c, col('#fff6dc'), .25)
            dark = blend(c, col('#1a1020'), .35)
            tip = x + 1 + (swing if k % 2 == 0 else -swing) * (1 if 1 < k < 6 else 0)
            flag = {(x, yy + 1), (x + 1, yy + 1), (x + 2, yy + 1), (x, yy + 2), (x + 1, yy + 2), (x + 2, yy + 2),
                    (x + (tip > x + 1) * 1, yy + 3), (x + 1 + (tip > x + 1) * 1 - (tip < x + 1) * 1, yy + 3), (tip, yy + 4)}
            for p in flag:
                im.put(p[0], p[1], c)
            im.put(x, yy + 1, lit_c)
            im.put(x + 2, yy + 2, dark)
            k += 1
        frames.append(dusk(im, .12, .95))
    return strip(frames), (x0 - 1, min(y0, y1) - 2)


SMOKE_W, SMOKE_H, SMOKE_FRAMES, SMOKE_PUFFS = 24, 52, 12, 9
SMOKE = ('#b9aacb', '#d6c9e2', '#93849f')         # a puff, its lit top, its shaded foot: grey lit by the dusk sky


def smoke_frames(seed=0.0):
    """Smoke curling up out of a chimney and leaning away on the breeze: puffs that rise, swell and sway, solid low down
    (painted as one cloud, lit on its upper left, shaded on its lower right), dithered higher up, thinning to dots at
    the top; twelve frames that loop. Its mouth is at SMOKE_MOUTH in each frame."""
    frames = []
    for f in range(SMOKE_FRAMES):
        im = Img(SMOKE_W, SMOKE_H)
        solid, thin, dots = set(), set(), set()
        for k in range(SMOKE_PUFFS):
            t = (f / SMOKE_FRAMES + k / SMOKE_PUFFS) % 1                      # 0: just out of the chimney, 1: gone
            cy = SMOKE_H - 2 - t * (SMOKE_H - 10)
            cx = SMOKE_MOUTH[0] + .5 + t * t * 9 + math.sin(t * 5 + seed) * 2.2 * t
            r = 1.7 + t * 4 + (.7 if k % 2 else 0)
            puff = ell(cx, cy, r, r * .85)
            (solid if t < .52 else thin if t < .76 else dots).update(puff)
        thin -= solid
        dots -= solid | thin
        for x, y in dots:
            if (x * 3 + y * 5 + f) % 6 == 0:
                im.put(x, y, SMOKE[0])
        dither(im, thin, SMOKE[0], f % 2)
        dither(im, {(x, y) for x, y in thin if (x, y - 1) not in thin}, SMOKE[1], f % 2)
        paint(im, solid, SMOKE[0])
        paint(im, {(x, y) for x, y in solid if (x - 1, y) not in solid or (x, y - 1) not in solid}, SMOKE[1])
        paint(im, {(x, y) for x, y in solid if ((x + 1, y) not in solid or (x, y + 1) not in solid) and (x - 1, y) in solid}, SMOKE[2])
        frames.append(im)
    return strip(frames)


SMOKE_MOUTH = (6, SMOKE_H - 1)                   # where the chimney's mouth is in a frame


CAT_W, CAT_H = 18, 14


def cat_frames():
    """The cat that crosses the street (the pet shop's kitten, grown: petshop.pet_img), at dusk: four frames walking
    (walk1, stand, walk2, stand), then one sitting and looking at us."""
    poses = [('side', 'walk1'), ('side', 'stand'), ('side', 'walk2'), ('side', 'stand'), ('down', 'sit')]
    return strip([dusk(petshop.pet_img('kitten', 'grown', v, p), .14, .93) for v, p in poses])


def attic_light():
    """The pet shop's attic window when its lamp comes on (step 3): the panes warm, the curtain drawn aside, a soft light
    round the dormer. Returns the picture and where its top left goes in row.png."""
    x0, y0, x1, y1 = AT['petshop.attic']
    m = 6
    im = Img(x1 - x0 + 1 + 2 * m, y1 - y0 + 1 + 2 * m)
    pool(im, im.w / 2, im.h / 2, [(6, .3), (9, .16), (12, .07)], .8)
    for y in range(y0 + 1, y1):
        for x in range(x0 + 1, x1):
            c = WARM_L if y == y0 + 1 else WARM_D if y == y1 - 1 else WARM
            im.p[y - y0 + m][x - x0 + m] = col(c)
    for y in range(y0 + 1, y1):                                              # the bar and the curtain, drawn aside
        im.p[y - y0 + m][6 + m - 3] = col(WOOD_DD)
    for x, y in ((x0 + 1, y0 + 1), (x0 + 1, y0 + 2), (x0 + 1, y0 + 3), (x1 - 1, y0 + 1), (x1 - 1, y0 + 2), (x1 - 1, y0 + 3), (x1 - 1, y0 + 4)):
        im.p[y - y0 + m][x - x0 + m] = col('#c8486a')
    return im, (x0 - m, y0 - m)


def moon():
    """A thin crescent, warm white, a faint ring of light round it (13 x 13 and its light)."""
    im = Img(21, 21)
    pool(im, 10.5, 10.5, [(7.5, .12), (10, .06)], 1, '#fff1c8')
    lit = ell(10.5, 10.5, 5.5) - ell(13, 8.8, 4.8)
    paint(im, lit, '#fff1c8')
    paint(im, {(x, y) for x, y in lit if (x + 1, y + 1) not in lit or x > 11}, '#e8d49a')
    paint(im, {(x, y) for x, y in lit if (x - 1, y) not in lit and y < 10}, '#ffffff')
    return im


# ------------------------------------------------------------------ the pictures, and the places the page puts them
def lit_tile(step_):
    """The lights that come on at a step (its lamps; at step 3 the attic too) as a tile like row.png, 8 rows taller (the
    lamps' pools reach the kerb): the page lays it over the copies of the row on a very wide screen."""
    placed_shops()
    im = Img(ROW_W, ROW_H + 8)
    light = lamp_light()
    for x, after in lamp_spots():
        if after in LIT_AT_STEP[step_]:
            comp_wrapped(im, light, x - LAMP_FOOT[0] - LIT_AT[0], LAMP_Y - LAMP_FOOT[1] - LIT_AT[1])
    if step_ == 3:
        a, (ax, ay) = attic_light()
        comp(im, a, ax, ay)
    return im


def places():
    """Where css/loading-plaza.css puts each piece in .lp-stage (row.png's box), in art pixels: {name: (x, y)}."""
    placed_shops()
    out = {}
    for x, after in lamp_spots():
        for step_, names in LIT_AT_STEP.items():
            if step_ > 1 and after in names:
                out[f'lamp--{after}'] = (x - LAMP_FOOT[0] - LIT_AT[0], LAMP_Y - LAMP_FOOT[1] - LIT_AT[1])
    out['attic'] = attic_light()[1]
    out['cat'] = (cat_seat() - ROW_W // 2, CAT_Y)                      # (from the middle of the screen; feet below the line)
    out['bunting'] = bunting_frames()[1]
    for name in ('petshop', 'smithy'):
        mx, my = AT[f'{name}.smoke']
        out[f'smoke--{name}'] = (mx - SMOKE_MOUTH[0], my - SMOKE_MOUTH[1])
    return out


def pictures():
    placed_shops()
    b, _ = bunting_frames()
    return {
        'sky': sky(),
        'stars-1': stars(*STAR_TILES[0]),
        'stars-2': stars(*STAR_TILES[1]),
        'moon': moon(),
        'far': far(),
        'row': row(1),
        'street': street(),
        'road': road(),
        'lamp': lamp_light(),
        'lit-2': lit_tile(2),
        'lit-3': lit_tile(3),
        'attic': attic_light()[0],
        'bunting': b,
        'smoke': smoke_frames(),
        'cat': cat_frames(),
    }


def build():
    os.makedirs(OUT, exist_ok=True)
    total = 0
    for name, im in pictures().items():
        path = im.save(os.path.join(OUT, f'{name}.png'))
        total += os.path.getsize(path)
        print(f'  {name}.png  {im.w} x {im.h}  {os.path.getsize(path)} bytes')
    print(f'assets/loading/plaza: {total} bytes in all')
    css = os.path.join(HERE, '..', '..', 'css', 'loading-plaza.css')
    css = open(css, encoding='utf-8').read() if os.path.exists(css) else ''
    for name, (x, y) in places().items():                       # (the page's numbers for them: say so if they differ)
        want = f'.lp-{name} {{ --lp-x: {x}; --lp-y: {y}; }}'
        if want not in css:
            print(f'  css/loading-plaza.css should have: {want}')


# ------------------------------------------------------------------ a look at the whole, as the page lays it out
def scene_view(vw, vh, line_up, step=1):
    """The screen as the page builds it, in art pixels: vw x vh, the street's line `line_up` above the bottom."""
    out = Img(vw, vh, NIGHT)
    L = vh - line_up

    def tile_x(src, y0, centre=True):
        x0 = (vw - src.w) // 2 if centre else 0
        x0 = x0 % src.w - src.w
        for x in range(x0, vw, src.w):
            over(out, src, x, y0)

    tile_x(sky(), L - SKY_H)
    for (w, h, n, seed) in STAR_TILES:
        st = stars(w, h, n, seed)
        for yy in range(0, max(0, L - 112), h):
            for xx in range(0, vw, w):
                over(out, crop(st, 0, 0, w - 1, min(h, L - 112 - yy) - 1), xx, yy)
    tile_x(far(), L - FAR_H + 1)
    st = street()
    tile_x(st, L)
    rd = road()
    for yy in range(L + STREET_H, vh, rd.h):
        tile_x(rd, yy)
    r = row(step)
    rx = (vw - ROW_W) // 2
    oy = L - LINE
    comp(out, r, rx, oy)
    light = lamp_light()
    for x, after in lamp_spots():
        if any(after in LIT_AT_STEP[k] for k in range(2, step + 1)):
            comp(out, light, rx + x - LAMP_FOOT[0] - LIT_AT[0], oy + LAMP_Y - LAMP_FOOT[1] - LIT_AT[1])
    if step >= 3:
        a, (ax, ay) = attic_light()
        comp(out, a, rx + ax, oy + ay)
    b, (bx, by) = bunting_frames()
    comp(out, crop(b, 0, 0, b.w // BUNT_FRAMES - 1, b.h - 1), rx + bx, oy + by)
    sm = smoke_frames()
    for name in ('petshop', 'smithy'):
        mx, my = AT[f'{name}.smoke']
        comp(out, crop(sm, 0, 0, SMOKE_W - 1, SMOKE_H - 1), rx + mx - SMOKE_MOUTH[0], oy + my - SMOKE_MOUTH[1])
    c = cat_frames()
    comp(out, crop(c, 4 * CAT_W, 0, 5 * CAT_W - 1, CAT_H - 1), rx + cat_seat(), L + CAT_Y - CAT_H)
    comp(out, crop(c, 0, 0, CAT_W - 1, CAT_H - 1), rx + cat_seat() - 60, L + CAT_Y - CAT_H)
    mo = moon()
    comp(out, mo, vw // 2 + (60 if vw < vh else 150) - mo.w // 2, round(vh * (.25 if vw < vh else .16)))
    return out


CAT_Y = PAVE_H                                   # the cat's feet: on the pavement, just in front of the lamps


def cat_seat():
    """Where the cat sits a while (its left edge in row.png): in the alley lamp's light, beside its post."""
    return dict((n, x) for x, n in lamp_spots())['clothes'] + 5


def look(path):
    shops = [library_front(), magic_shop(), clothes_shop(), pet_shop(), smithy_front(), casino_front(), jeweler_front(), night_market()]
    items = [im for im, _ in shops] + [dusk(im) for im, _ in shops]
    s = sheet(items, 8, pad=4, bg='#3a3f58')
    s.save(path, 4)
    print(path, s.w * 4, s.h * 4)


if __name__ == '__main__':
    build()
    if '--sheet' in sys.argv:
        look(sys.argv[sys.argv.index('--sheet') + 1])
    if '--view' in sys.argv:
        d = sys.argv[sys.argv.index('--view') + 1]
        for tag, (vw, vh, up) in {'desk': (480, 270, 59), 'phone': (195, 422, 93), 'land': (422, 195, 43)}.items():
            for n in (1, 3):
                v = scene_view(vw, vh, up, n)
                v.save(os.path.join(d, f'view-{tag}-{n}.png'), 2)
                print(os.path.join(d, f'view-{tag}-{n}.png'))
