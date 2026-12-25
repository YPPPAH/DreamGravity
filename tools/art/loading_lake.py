"""A loading screen (css/loading-lake.css, tools/art/loading_lake.html): night fishing on the Lake.

A calm lake at night under a big moon. The hero sits in a small rowing boat in the middle, fishing, the line
out to a red and white float; the moon's light lies on the water in broken lines that shimmer. Pines black on
the far shore, a wooden dock on the left with a lantern hung at its end, reeds and cattails along the near
shore with fireflies over them; now and then a fish jumps. At the second step the float dips (a bite), at the
third a shooting star crosses the sky.

Drawn at 1x into assets/loading/lake/; the page scales it up by whole numbers. Wide layers (sky, stars, the far
shore, the water, the reeds) are tiles that repeat across; the rest are props placed from the middle of the
screen and the line where the water meets the far shore. The hero is the game's (herodata.py, the default look,
from the side), the rod and the float are drawn as the River's are (river.py rod_side, float_bite), the firs are
plaza.py's, the night is the game's (js/ui/night.js: the world multiplied by a deep blue), the fireflies and the
shooting star are nightlife.py's.

    python3 tools/art/loading_lake.py [--preview DIR]      (DIR: zoomed contact sheets to look at)
"""
import math
import os
import random
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)

import herodata  # noqa: E402
import nightlife  # noqa: E402
import plaza  # noqa: E402
from px import D, Img, blend, col, hx, sheet  # noqa: E402
from world import (STEEL, STEEL_D, STEEL_L, WOOD, WOOD_D, WOOD_DD, WOOD_L, crop, ell, outline, paint, poly, rect,  # noqa: E402
                   shade, strip)

ROOT = os.path.join(HERE, '..', '..')

DARK = hx('#4b58a3')                    # what the world is multiplied by at night (js/ui/night.js DARK)
MOON_LIT = hx('#d8e2ff')                # the moon's light on an edge
LINE_C = '#e8f8ff'                      # the fishing line (css/river.css .rf-string)
ROD = ('#8a5a30', '#d9b77a', '#e0483a')  # the wooden rod: shaft, grip, tip (lake.py RODS)
PLANK, PLANK_L, PLANK_D = '#b98a56', '#cfa26c', '#9c7040'


# ------------------------------------------------------------------ night
def night(img, k=.6, keep=()):
    """The picture as the night shows it: multiplied by the night's blue, `k` of the way (1: as dark as the world
    at night). Colours in `keep` (the float's red, a flame) stay as they are."""
    keep = {col(c)[:3] for c in keep}
    out = img.copy()
    for y in range(img.h):
        for x in range(img.w):
            c = img.p[y][x]
            if not c[3] or c[:3] in keep:
                continue
            m = tuple(round(c[i] * DARK[i] / 255) for i in range(3))
            out.p[y][x] = tuple(round(c[i] + (m[i] - c[i]) * k) for i in range(3)) + (c[3],)
    return out


def moonrim(img, k=.35, dirs=((-1, 0), (0, -1))):
    """The moon's light along the edges that face it (up and to the left): those pixels lightened toward its colour."""
    out = img.copy()
    line = col(D)[:3]
    for y in range(img.h):
        for x in range(img.w):
            c = img.p[y][x]
            if not c[3] or c[:3] == line:
                continue
            if any(not img.get(x + dx, y + dy)[3] or img.get(x + dx, y + dy)[:3] == line for dx, dy in dirs):
                out.p[y][x] = blend(c, MOON_LIT, k)[:3] + (c[3],)
    return out


# ------------------------------------------------------------------ the boat
BW, BH = 80, 46                          # a frame of the boat: the hero in it, the rod, the line and the float
WL = 34                                  # the waterline's row in it
STERN, BOW = 8, 47                       # the hull's ends at its top (the transom's head, the stem's head)


def sheer(x):
    """The near gunwale's top row at x: low in the middle, rising to the stern and more to the bow."""
    u = (x + .5 - (STERN + BOW) / 2) / ((BOW - STERN) / 2)
    return 25.6 - 2.6 * u * u - 2.4 * max(0.0, u) ** 3


def top_row(x):
    return math.floor(sheer(x) + .5)


def hull_set():
    """The near side of the hull above the water: from its gunwale down to the waterline, between the raked
    transom and the curved stem."""
    pts = set()
    for x in range(STERN - 2, BOW + 2):
        for y in range(10, WL + 1):
            top = top_row(x)
            if y < top:
                continue
            if x + .5 < STERN + (y - top) * .3:                          # the transom leans: its foot further in
                continue
            k = max(0.0, (y + .5 - top_row(BOW)) / (WL + 1 - top_row(BOW)))
            if x + .5 > BOW + .5 - 9.5 * k ** 1.5:                       # the stem curves down and back
                continue
            pts.add((x, y))
    return pts


def far_rail(x):
    """The far gunwale's top, seen over the near one (we look from a little above): higher in the middle, the two
    meeting at the ends."""
    u = (x + .5 - (STERN + BOW) / 2) / ((BOW - STERN) / 2)
    return top_row(x) - round(2.2 * max(0.0, 1 - u * u) ** .6)


def boat_hull():
    """The rowing boat from the side, its bow to the right: planks along it in strakes under a lit gunwale; and
    apart, the far side's inside showing over the near one (the hero sits between them). Not outlined; nothing
    under the waterline. Returns (the far side, the near side, the near side's pixels)."""
    far, im = Img(BW, BH), Img(BW, BH)
    hull = hull_set()
    inside = {(x, y) for x in range(STERN, BOW + 1) for y in range(far_rail(x), top_row(x)) if (x, y) not in hull}
    for x, y in inside:
        k = y - far_rail(x)
        far.put(x, y, PLANK_L if k == 0 else WOOD_D if k == 1 else blend(WOOD_D, WOOD_DD, .5))
    for x, y in hull:
        k = y - top_row(x)                                               # rows down from the gunwale
        if k == 0:
            c = PLANK_L                                                  # the gunwale's top, catching the light
        elif k == 1:
            c = WOOD_L
        elif k == 2:
            c = WOOD_DD                                                  # the shadow under its lip
        else:
            band, seam = (k - 3) // 3, (k - 3) % 3 == 2
            c = [WOOD_L, WOOD, blend(WOOD, WOOD_D, .55), WOOD_D][min(3, band)]
            if seam:
                c = blend(c, WOOD_DD, .65)
        im.put(x, y, c)
    for y in range(10, WL + 1):                                          # the transom's edge lit, the stem's dark
        row = sorted(x for x, yy in hull if yy == y)
        if row and y > top_row(row[0]) + 2:
            im.put(row[0], y, blend(im.get(row[0], y), PLANK_L, .5))
        if row and y > top_row(row[-1]) + 1:
            im.put(row[-1], y, blend(im.get(row[-1], y), WOOD_DD, .45))
    for x in range(STERN + 3, BOW - 2, 5):                               # nails along the gunwale
        im.put(x, top_row(x) + 1, blend(STEEL_D, WOOD_L, .3))
    return far, im, hull


def hero_cut():
    """The game's hero, seen from the side (facing right), outlined: the default look."""
    f = herodata.figure(view='side')
    im = Img(22, 30)
    im.paste(f, 1, 1)
    return outline(im)


def rod_pts(hands, tip, bend=0.0):
    """The rod's pixels from the hands to the tip, as river.py rod_side draws it: rising steeply, the tip bowed
    down by the line (`bend`: more, a fish pulling)."""
    (hx_, hy), (tx, ty) = hands, tip
    pts = []
    for k in range(161):
        t = k / 160
        x = hx_ + (tx - hx_) * t
        y = hy + (ty - hy) * t - 3 * t * (1 - t) + (2.5 + bend) * t ** 4
        p = (round(x), round(y))
        if not pts or pts[-1] != p:
            pts.append(p)
    return pts


def rod_img(w, h, hands, tip, bend=0.0):
    """The wooden rod in the hero's hands (river.py rod_side: the butt thicker, the reel above the hands, the grip
    below them, the tip red). Returns the picture and where its tip is."""
    im = Img(w, h)
    shaft, grip, tipc = ROD
    pts = rod_pts(hands, tip, bend)
    paint(im, set(pts), shaft)
    paint(im, {(x - 1, y) for x, y in pts[:6]}, blend(shaft, '#000000', .3))
    hx_, hy = hands
    paint(im, {(hx_ - 1, hy + 1), (hx_, hy + 1), (hx_ - 1, hy + 2)}, grip)
    rx, ry = pts[3]
    paint(im, {(rx + 1, ry), (rx + 2, ry), (rx + 1, ry + 1), (rx + 2, ry + 1)}, STEEL_L)
    im.put(rx + 2, ry + 1, STEEL_D)
    im.put(*pts[-1], tipc)
    return outline(im), pts[-1]


def line_pts(a, b, sag):
    """The fishing line from a (the rod's tip) to b (the float), a pixel at a time, bowing a little (js/ui/waterfish.js lay)."""
    (x0, y0), (x1, y1) = a, b
    dx, dy = x1 - x0, y1 - y0
    n = max(2, round(max(abs(dx), abs(dy))) * 2)
    out = []
    for k in range(1, n):
        t = k / n
        p = (x0 + round(dx * t), y0 + round(dy * t + math.sin(t * math.pi) * sag))
        if p not in out:
            out.append(p)
    return out


def float_img():
    """The game's float (river.py bobber, float_bite): a red cap with a light on it, a white band, outlined."""
    bob = Img(4, 5)
    paint(bob, rect(1, 1, 2, 2), '#e0483a')
    bob.put(1, 1, '#ff8a6a')
    paint(bob, rect(1, 3, 2, 3), '#ffffff')
    return night(outline(bob), .25)


def cut(im, row):
    """Nothing of a picture from that row down (the water)."""
    for y in range(max(0, row), im.h):
        for x in range(im.w):
            im.p[y][x] = (0, 0, 0, 0)
    return im


RIPPLE, RIPPLE_L = '#4a5a9c', '#7a8ad0'      # light on the water near things: dim, bright


def boat_frame(f=0, bite=None):
    """One frame of the boat: rocking (the boat a pixel lower in two of four), the float bobbing; `bite` (0..3):
    a bite's frames instead, the float dipping, rings round it, the rod pulled down, a mark over the hero."""
    sink = (0, 0, 1, 1)[f] if bite is None else (0, 1, 1, 0)[bite]
    far, near, hull = boat_hull()
    both = Img(BW, BH)                                                   # (outlined as one boat)
    both.paste(far)
    both.paste(near)
    both = night(moonrim(outline(both), .25), .55)
    ring = {(x, y) for y in range(BH) for x in range(BW) if both.p[y][x][3] and (x, y) not in hull
            and not far.p[y][x][3] and any((x + dx, y + dy) in hull for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)))}
    boat = Img(BW, BH)
    boat.paste(both)                                                     # the whole boat behind the hero ...
    hero = night(moonrim(hero_cut(), .3), .42)
    hx0 = 13                                                             # the hero on the middle seat, the belt at the gunwale
    hy0 = top_row(hx0 + 12) - 23
    boat.paste(hero, hx0, hy0)
    hands = (hx0 + 1 + 13, hy0 + 1 + 18)
    bend = 0.0 if bite is None else (3.0, 5.0, 2.0, 4.0)[bite]
    rod, tip_at = rod_img(BW, BH, hands, (hands[0] + 22, hands[1] - 18), bend)
    boat.paste(night(rod, .38))
    for x, y in hull | ring:                                             # ... and its near side over them
        boat.p[y][x] = both.p[y][x]
    if bite is not None and bite in (0, 1, 3):                           # "!": a bite
        mark = Img(5, 9)
        paint(mark, rect(1, 1, 2, 4), '#fff6c8')
        paint(mark, rect(1, 6, 2, 7), '#fff6c8')
        mark = outline(mark)
        boat.paste(mark, hx0 + 9, hy0 - 4 - (1 if bite == 1 else 0))
    # the reflection: the hull upside down in the water, broken by the ripples, see-through
    refl = Img(BW, BH)
    for k in range(7):
        src = WL - 1 - k - sink
        for x in range(BW):
            c = boat.get(x, src)
            if not c[3] or (x, src) not in hull and (x, src) not in ring:
                continue
            if (k % 2 == 1 and (x + k + f) % 3 == 0) or k > 4 and (x + k) % 2:
                continue
            dx = (0, 1, 0, -1)[(k + f) % 4] if k > 1 else 0
            refl.put(x + dx, WL + k, blend(c, '#0e1430', .45)[:3] + (150 - k * 14,))
    im = cut(boat, WL - sink)
    out = Img(BW, BH)
    out.paste(im, 0, sink)
    out.paste(refl)
    # where the hull meets the water: a line of light along it, broken, moving
    ends = sorted(x for x, y in hull if y == WL - 1 - sink)
    x0, x1 = ends[0] - 3, ends[-1] + 3
    for x in range(x0, x1 + 1):
        if (x + f * 2) % 5 != 4:
            out.put(x, WL, RIPPLE_L if (x + f) % 7 < 3 else RIPPLE)
    for x in (x0 - 3, x0 - 2, x1 + 2, x1 + 3, x0 - 6, x1 + 6):
        if (x + f) % 3:
            out.put(x, WL + 1, RIPPLE)
    # the float out on the water past the bow, the line to it from the rod's tip
    fx = 70
    dip = (0, 1, 1, 0)[f] if bite is None else (1, 3, 0, 2)[bite]
    bob = float_img()
    fy = WL - 4 + dip
    for y in range(bob.h):
        for x in range(bob.w):
            if bob.p[y][x][3] and fy + y < WL:
                out.put(fx - 1 + x, fy + y, bob.p[y][x])
    # rings round it (float_bite): two flecks where it sits; a bite, rings going out
    flecks = [(fx - 1, WL), (fx + 2, WL)]
    if bite is not None:
        r = (3, 5, 7, 4)[bite]
        flecks += [(fx - r, WL), (fx + 1 + r, WL), (fx - r + 1, WL + 1), (fx + r, WL + 1)]
        if bite in (1, 2):
            flecks += [(fx - r - 2, WL + 1), (fx + r + 3, WL + 1), (fx - 1, WL + 2), (fx + 2, WL + 2)]
    elif f in (1, 2):
        flecks += [(fx - 3, WL), (fx + 4, WL)]
    for p in flecks:
        out.put(p[0], p[1], RIPPLE_L)
    tip = (tip_at[0], tip_at[1] + sink)
    for p in line_pts(tip, (fx + 1, fy + 1 if dip < 2 else WL - 1), .4 if bite is not None else 1.6):
        if not out.get(*p)[3]:
            out.put(p[0], p[1], blend(LINE_C, DARK, .3))
    return out


# ------------------------------------------------------------------ the sky
MOON_R = 16.5                            # the moon's radius
MW = 64                                  # its picture (with the light round it), square; its middle in the middle
MOON, MOON_HI, MOON_LO = '#fff1c8', '#ffffff', '#ecd9a4'
MARE, MARE_D = '#e6d4a2', '#d4bf88'      # its seas, and their darker middles
GLOW = '#fff6c8'


def moon():
    """The full moon: cream, its seas soft and darker, a few craters, lit at its upper left rim and shaded at its
    lower right; round it its light in the sky, dithered rings fainter going out."""
    im = Img(MW, MW)
    c = MW / 2
    # its light round it: three rings, each fainter and sparser
    for y in range(MW):
        for x in range(MW):
            d = math.hypot(x + .5 - c, y + .5 - c)
            if d <= MOON_R + 3.2:
                if (x + y) % 2 == 0 or d <= MOON_R + 1.6:
                    im.p[y][x] = hx(GLOW, 70)
            elif d <= MOON_R + 7.5:
                if (x + y) % 2 == 0:
                    im.p[y][x] = hx(GLOW, 42)
            elif d <= MOON_R + 13.5:
                if x % 2 == 0 and y % 2 == 0:
                    im.p[y][x] = hx(GLOW, 30)
    disc = ell(c, c, MOON_R)
    shade(im, disc, MOON, MOON_HI, MOON_LO, hd=1, ld=2)
    # the seas: soft blotches (as the real moon's: a big one up left, a chain across, one low)
    rnd = random.Random(7)
    seas = ((-6.5, -5.5, 5.2, 4.2), (-1.5, -2.0, 4.0, 3.2), (4.5, -6.0, 3.4, 2.6), (2.5, 3.5, 4.4, 3.0), (-6.0, 4.5, 2.8, 2.2),
            (7.5, 1.5, 2.4, 3.2))
    for sx, sy, rx, ry in seas:
        blob = ell(c + sx, c + sy, rx, ry)
        for x, y in blob:
            if (x, y) not in disc:
                continue
            e = ((x + .5 - c - sx) / rx) ** 2 + ((y + .5 - c - sy) / ry) ** 2
            if e < .3:
                im.put(x, y, MARE_D)
            elif e < .42:
                im.put(x, y, MARE_D if (x + y) % 2 == 0 else MARE)
            elif e < 1 and (e < .82 or (x + y) % 2 == 0):
                im.put(x, y, MARE)
    # craters: a dark rim below its lit side, a bright fleck on the other
    for cx_, cy_ in ((5.5, 8.5), (-9.5, 0.5), (9.5, -8.5), (-2.5, 10.5)):
        x, y = int(c + cx_), int(c + cy_)
        if (x, y) in disc and (x + 1, y + 1) in disc:
            im.put(x, y, MARE_D)
            im.put(x + 1, y, MARE)
            im.put(x + 1, y + 1, MOON_HI)
    # the rim: the upper left catching more light
    for x, y in disc:
        if (x - 1, y) not in disc or (x, y - 1) not in disc:
            if x + y < 2 * c - 6:
                im.put(x, y, MOON_HI)
    return im


# the sky, from high up to the far shore (the page's colour above the tile is the first)
SKY = ('#121733', '#151b3b', '#192043', '#1d264c', '#222c56', '#28335f', '#2e3a69')
SKY_H = 120                              # the tile's height: its last row meets the far shore


def sky():
    """8 wide, a band of each colour, the rows between them dithered; the top band the page's own colour."""
    im = Img(8, SKY_H)
    tops = (0, 22, 44, 64, 82, 98, 110)
    for i, y0 in enumerate(tops):
        y1 = tops[i + 1] if i + 1 < len(tops) else SKY_H
        for y in range(y0, y1):
            for x in range(8):
                im.p[y][x] = hx(SKY[i])
        if i:
            blend_rows(im, y0, SKY[i - 1])
    return im


BAYER = ((0, 8, 2, 10), (12, 4, 14, 6), (3, 11, 1, 9), (15, 7, 13, 5))


def blend_rows(im, y0, above):
    """The first rows of a band dithered into the band above it (an ordered dither, fading over four rows)."""
    for k, share in enumerate((.75, .5, .25, .12)):
        y = y0 + k
        if y >= im.h:
            break
        for x in range(im.w):
            if BAYER[y % 4][x % 4] < share * 16:
                im.p[y][x] = hx(above)


def wrap_put(im, x, y, c):
    im.put(x % im.w, y, c)


def stars_tile():
    """Stars strewn over a tile of the sky (it repeats both ways): small and dim most of them, a few brighter,
    fewer down toward the far shore where the air is thicker."""
    w, h = 163, SKY_H
    im = Img(w, h)
    rnd = random.Random(31)
    placed = []
    for _ in range(4000):
        if len(placed) >= 52:
            break
        x, y = rnd.randrange(w), rnd.randrange(h - 6)
        if rnd.random() < (y / h) ** 2 * .9:                             # thinner near the shore
            continue
        if any(math.hypot(min(abs(x - a), w - abs(x - a)), y - b) < 9 for a, b in placed):
            continue
        placed.append((x, y))
        r = rnd.random()
        if r < .55:
            wrap_put(im, x, y, hx('#6a76b8'))
        elif r < .85:
            wrap_put(im, x, y, hx('#a8b4e8'))
        elif r < .95:
            wrap_put(im, x, y, hx('#e8eeff'))
            for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                wrap_put(im, x + dx, y + dy, hx('#5a64a0'))
        else:
            wrap_put(im, x, y, hx('#fff6c8'))
            wrap_put(im, x + 1, y, hx('#c8c0a0'))
    return im


TW, TH = 229, SKY_H                      # the twinkling stars' tile, four frames of it one under another
TWINKLE = ((23, 18, 0), (88, 40, 2), (151, 12, 1), (196, 52, 3), (57, 70, 1), (126, 86, 3), (210, 96, 0), (8, 58, 2))


def twinkle():
    """A few bright stars, each going through four looks (a cross of light, a smaller one, a dot, the smaller
    cross again) at its own turn: frames one under another, shown in turn (the page moves the picture up)."""
    im = Img(TW, TH * 4)
    looks = (
        {(0, 0): '#ffffff', (1, 0): '#fff6c8', (-1, 0): '#fff6c8', (0, 1): '#fff6c8', (0, -1): '#fff6c8',
         (2, 0): '#a8b8f0', (-2, 0): '#a8b8f0', (0, 2): '#a8b8f0', (0, -2): '#a8b8f0'},
        {(0, 0): '#fff6c8', (1, 0): '#a8b8f0', (-1, 0): '#a8b8f0', (0, 1): '#a8b8f0', (0, -1): '#a8b8f0'},
        {(0, 0): '#c8d0f0'},
        {(0, 0): '#fff6c8', (1, 0): '#a8b8f0', (-1, 0): '#a8b8f0', (0, 1): '#a8b8f0', (0, -1): '#a8b8f0'},
    )
    for f in range(4):
        for x, y, phase in TWINKLE:
            for (dx, dy), c in looks[(f + phase) % 4].items():
                wrap_put(im, x + dx, f * TH + y + dy, hx(c))
    return im


# ------------------------------------------------------------------ the far shore
SW_, SH_ = 192, 52                       # its tile: the shore's waterline at row SHORE_Y, its reflection under it
SHORE_Y = 34
WATER = ('#2a3466', '#252e5e', '#212a57', '#1d2550', '#1a2149', '#171d42', '#141a3b')   # the lake, from far to near
# the firs' colours (plaza.py fir) as the night shows them against the moonlit sky: near ones black-blue, the
# moonlit side lighter; the far ones paler in the haze
FIR_NIGHT = {'#1a1020': '#0c1029', '#143f28': '#0e1331', '#1f5f3a': '#0f1434', '#2f7f4c': '#121839',
             '#4aa35f': '#1a2148', '#8f5d36': '#0e1331', '#5a3820': '#0c1029'}


def fir_dark(seed, tall, haze=0.0):
    f = plaza.fir(seed, tall)
    out = Img(f.w, f.h)
    for y in range(f.h):
        for x in range(f.w):
            c = f.p[y][x]
            if c[3]:
                n = FIR_NIGHT.get('#%02x%02x%02x' % c[:3], '#161d40')
                out.p[y][x] = blend(n, SKY[-1], haze)
    return out


def paste_wrap(dst, src, x, y):
    for dx in (-dst.w, 0, dst.w):
        dst.paste(src, x + dx, y)


def far_shore():
    """The far shore across the lake (it repeats across): low hills in the haze, a row of firs paler behind, a row
    black in front, all the game's firs (plaza.py) as the night shows them; the bank's dark line at the water, and
    under it their reflection, dark, broken by the light on the water."""
    im = Img(SW_, SH_)
    rnd = random.Random(5)
    # the hills: a soft line of them, hazy
    for x in range(SW_):
        t = x / SW_ * 2 * math.pi
        top = SHORE_Y - 13 - 3.5 * math.sin(t + .6) - 2.0 * math.sin(2 * t + 2.1) - 1.2 * math.sin(5 * t)
        for y in range(int(top), SHORE_Y):
            im.p[y][x] = hx('#232c59')
        im.p[int(top)][x] = hx('#2a3462')
    # the far row of firs, then the near row
    x = 0
    while x < SW_:
        tall = rnd.randint(13, 19)
        f = fir_dark(rnd.randint(1, 999), tall, .38)
        paste_wrap(im, f, x - f.w // 2, SHORE_Y + 1 - f.h)
        x += rnd.randint(6, 11)
    x = 3
    while x < SW_:
        tall = rnd.choice((16, 18, 20, 22, 24, 26, 28, 30))
        f = fir_dark(rnd.randint(1, 999), tall)
        paste_wrap(im, f, x - f.w // 2, SHORE_Y + 2 - f.h)
        x += rnd.randint(7, 15) + (rnd.randint(4, 12) if rnd.random() < .2 else 0)
    # the bank: dark, low bushes along it hiding the firs' feet
    for x in range(SW_):
        t = x / SW_ * 2 * math.pi
        top = SHORE_Y - 3 - round(1.2 + 1.2 * math.sin(3 * t + .4) + .8 * math.sin(7 * t + 1.3) + .6 * math.sin(13 * t))
        for y in range(top, SHORE_Y + 1):
            im.p[y][x] = hx('#0c1029')
        if im.p[top - 1][x][3] and rnd.random() < .5:
            im.p[top][x] = hx('#141a3a')                                 # a leaf's edge in the moonlight
    # the reflection: the shore upside down in the water, dark, cut by lines of light
    for k in range(1, SH_ - SHORE_Y):
        y = SHORE_Y + k
        src = SHORE_Y - k
        for x in range(SW_):
            c = im.p[src][x]
            base = hx(WATER[0])
            if c[3] and src >= 0:
                d = blend(c, base, .35 + k * .02)
                im.p[y][x] = d
    # broken by the ripples: rows of the water's own colour through it, and glints
    for y in range(SHORE_Y + 1, SH_):
        k = y - SHORE_Y
        for x in range(SW_):
            if not im.p[y][x][3]:
                continue
            if (k % 3 == 0 and (x // 5 + k) % 3) or (k > 8 and (x + k) % 2 == 0 and k % 3 == 1):
                im.p[y][x] = (0, 0, 0, 0)
    for _ in range(30):                                                  # glints where the ripples catch the sky
        x, y = rnd.randrange(SW_), rnd.randrange(SHORE_Y + 2, SH_)
        for dx in range(rnd.randint(2, 5)):
            im.p[y][(x + dx) % SW_] = hx('#3a4680')
    return im


MIST_W, MIST_H = 211, 12                  # mist lying on the water along the far shore (it repeats across)


def mist():
    """Wisps of mist along the far shore, pale and see-through, thinning out at their ends (dithered)."""
    im = Img(MIST_W, MIST_H)
    rnd = random.Random(21)
    for _ in range(16):
        y = rnd.randint(2, MIST_H - 3)
        x0, n = rnd.randrange(MIST_W), rnd.randint(10, 40)
        a = rnd.choice((38, 48, 58))
        for k in range(n):
            end = min(k, n - 1 - k)
            if end < 3 and (k + y) % 2:
                continue                                                 # (its ends dithered away)
            for dy in ((0, 1) if n > 22 and 3 < k < n - 4 else (0,)):
                im.p[y + dy][(x0 + k) % MIST_W] = hx('#9aa8e0', a)
    return im


# ------------------------------------------------------------------ the water
WT_W, WT_H = 128, 112                    # the water's tile, from the far shore down (the page's colour under it: the last)
WATER_TOPS = (0, 12, 26, 42, 60, 80, 100)


def water():
    """The lake from the far shore toward us, darker as it comes (it repeats across): bands, the rows between them
    dithered, and lines of light on its ripples, many far off where it shows the sky, few near."""
    im = Img(WT_W, WT_H)
    for i, y0 in enumerate(WATER_TOPS):
        y1 = WATER_TOPS[i + 1] if i + 1 < len(WATER_TOPS) else WT_H
        for y in range(y0, y1):
            for x in range(WT_W):
                im.p[y][x] = hx(WATER[i])
        if i:
            blend_rows(im, y0, WATER[i - 1])
    rnd = random.Random(12)
    for _ in range(140):
        y = int(rnd.random() ** 1.7 * (WT_H - 2)) + 1
        i = max(k for k, t in enumerate(WATER_TOPS) if t <= y)
        if rnd.random() < y / WT_H * .8:
            continue
        x, n = rnd.randrange(WT_W), rnd.randint(2, 7 if y < 40 else 5)
        c = blend(WATER[i], '#5a6ab0', .32 if y < 30 else .24)
        for dx in range(n):
            im.p[y][(x + dx) % WT_W] = c
    return im


# the moon's light on the water: rows of broken lines under it, from the far shore down, wider as they come
PATH_W, PATH_H, PATH_F = 52, 96, 4


def moon_path():
    """Four frames of the moon's light on the water, side by side: in each row (every other one) a few lines,
    bright in the middle of the path, dimmer and bluer at its sides; from frame to frame they slide a little and
    change length, so that it shimmers."""
    im = Img(PATH_W * PATH_F, PATH_H)
    rnd = random.Random(44)
    cx = PATH_W / 2
    rows = []
    for y in range(1, PATH_H, 2):
        hw = 2.5 + y * .2                                                # half its width there
        segs = []
        n = 1 + int(hw / 5) + rnd.randint(0, 1)
        for _ in range(n):
            u = rnd.uniform(-1, 1) * (abs(rnd.uniform(0, 1)) ** .6)
            ln = max(1, int(rnd.uniform(.25, .7) * hw * (1 - abs(u) * .5)))
            segs.append((u, ln, rnd.uniform(0, 6.3), rnd.choice((-1, 1))))
        rows.append((y, hw, segs))
    for f in range(PATH_F):
        ox = f * PATH_W
        for y, hw, segs in rows:
            fade = y / PATH_H                                            # (fainter as they come toward us)
            if fade > .35 and (y // 2 + f) % 3 == 0 or fade > .6 and (y // 2 + f) % 3 == 1:
                continue
            for u, ln, ph, way in segs:
                x0 = cx + u * hw + way * 1.6 * math.sin(f * math.pi / 2 + ph) - ln / 2
                ln2 = max(1, ln + round(math.sin(f * math.pi / 2 + ph * 2)))
                for k in range(ln2):
                    x = int(round(x0 + k))
                    if not 0 <= x < PATH_W:
                        continue
                    side = abs(x + .5 - cx) / hw
                    if side > 1.05:
                        continue
                    if side < .35 and fade < .5:
                        c = hx('#fff6c8', 255 if fade < .3 else 220)
                    elif side < .7:
                        c = hx('#e8d89a', 210 if fade < .4 else 170)
                    else:
                        c = hx('#8a9ad8', 170)
                    if fade > .5:
                        c = c[:3] + (int(c[3] * max(.25, 1.5 - fade * 1.4)),)
                    im.p[y][ox + x] = c
    return im


# ------------------------------------------------------------------ the near shore
RW, RH = 176, 50                          # the reeds' tile (it repeats across), its foot on the page's bottom
REED, REED_L, REED_D, REED_DD = '#16303e', '#2e5462', '#0f2230', '#0b1826'   # the reeds at night: leaf, lit edge, shade, behind
CATTAIL, CATTAIL_L, CATTAIL_D = '#3a2624', '#6a4434', '#241618'               # a cattail's brown head, its lit side, its shade
BANK, BANK_L = '#0a0e22', '#151d36'
OUTLINE_NIGHT = '#070a18'


def leaf(cx, base, tall, lean, bend, wide):
    """A reed's leaf as pixels: from its foot up, leaning, bending over more toward its tip, narrowing to a point."""
    pts = set()
    x, y = cx, float(base)
    a = lean
    n = max(4, tall * 2)
    left, right = [], []
    for i in range(n + 1):
        t = i / n
        ang = a + bend * t * t
        w = wide * (1 - t) ** .75 + .35
        nx, ny = math.cos(ang), math.sin(ang)                            # across the leaf
        left.append((x - nx * w, y - ny * w))
        right.append((x + nx * w, y + ny * w))
        x += math.sin(ang) * tall / n
        y -= math.cos(ang) * tall / n
    pts |= poly(left + right[::-1])
    return pts


def wrap_set(pts, w):
    return {(x % w, y) for x, y in pts}


def wrap_outline(im, c):
    """A dark line round what is drawn, the tile's edges wrapping round (so that it repeats without a seam)."""
    src = [row[:] for row in im.p]
    for y in range(im.h):
        for x in range(im.w):
            if src[y][x][3]:
                continue
            for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                ny = y + dy
                if 0 <= ny < im.h and src[ny][(x + dx) % im.w][3]:
                    im.p[y][x] = hx(c)
                    break
    return im


def reeds():
    """The near shore along the bottom (it repeats across): the bank dark, reeds standing on it in clumps, tall and
    short, their leaves fanning out, lit along their moonward edges; cattails standing up among them; outlined."""
    im = Img(RW, RH)
    rnd = random.Random(9)
    floor = RH - 3
    clumps = []
    x = 6
    while x < RW - 8:
        size = rnd.choice((.5, .65, .8, .9, 1.0, 1.0))
        clumps.append((x, size))
        x += rnd.randint(11, 17) + int(size * 8)
    drawn = []                                                           # (pixels, colour of its body) back to front
    for cx, size in clumps:
        n = int(4 + 6 * size)
        for i in range(n):
            side = (i / (n - 1)) * 2 - 1                                 # -1: the clump's left, 1: its right
            tall = int((10 + rnd.random() * 22) * size * (1 - .35 * abs(side))) + 5
            lean = side * .35 + rnd.uniform(-.12, .12)
            bend = side * rnd.uniform(.2, .9) + rnd.uniform(-.15, .15)
            pts = wrap_set(leaf(cx + side * 3 + rnd.uniform(-1, 1), floor, tall, lean, bend, rnd.choice((.9, 1.1, 1.3))), RW)
            drawn.append((pts, REED_DD if i % 3 == 1 else REED))
        if size >= .8 and rnd.random() < .7:
            for k in range(1 if rnd.random() < .6 else 2):
                tall = int(24 + 12 * size + rnd.random() * 6)
                drawn.append(('cattail', (cx + rnd.randint(-3, 3) + k * 4, floor, min(tall, RH - 5), rnd.uniform(-.14, .14))))
    for item, c in drawn:
        if item == 'cattail':
            x0, base, tall, lean = c
            head0 = tall - 13                                            # its head: 8 rows, a spike of 5 over it
            for k in range(tall):
                x = int(round(x0 + math.sin(lean) * k))
                y = base - k
                if head0 <= k < head0 + 8:
                    for d in (-1, 0, 1):
                        cc = CATTAIL_L if d == -1 else CATTAIL if d == 0 else CATTAIL_D
                        if (k == head0 or k == head0 + 7) and d:
                            continue
                        wrap_put(im, x + d, y, hx(cc))
                else:
                    wrap_put(im, x, y, hx(REED_D if k < head0 else '#4a3a30'))
            continue
        pts = item
        for x, y in pts:
            if not 0 <= y < RH:
                continue
            cc = c
            if ((x - 1) % RW, y) not in pts:
                cc = REED_L if c == REED else REED
            elif ((x + 1) % RW, y) not in pts:
                cc = REED_D if c == REED else REED_DD
            im.p[y][x] = hx(cc)
    for x in range(RW):                                                  # the bank under them, its top a gentle wave
        top = floor - 1 - round(1.4 * math.sin(x / RW * 4 * math.pi) + .8 * math.sin(x / RW * 10 * math.pi + 1))
        for y in range(top, RH):
            im.p[y][x] = hx(BANK)
        im.p[top][x] = hx(BANK_L)
    for _ in range(26):                                                  # grass tufts along it
        x = rnd.randrange(RW)
        top = next(y for y in range(RH) if im.p[y][x][:3] == hx(BANK_L)[:3]) if any(im.p[y][x][:3] == hx(BANK_L)[:3] for y in range(RH)) else floor
        for k, dx in enumerate((-1, 0, 1)):
            for j in range(rnd.randint(1, 3) + (1 if dx == 0 else 0)):
                wrap_put(im, x + dx + (j if dx == 1 and j > 1 else 0), top - 1 - j, hx(REED_D))
    return wrap_outline(im, OUTLINE_NIGHT)


# ------------------------------------------------------------------ the dock and its lantern
DK_W, DK_H = 240, 50                      # the dock: from far off to the left out to its end; its waterline at DK_WL
DK_IW = DK_W + 12                         # its picture: and the lantern's arm out past its end
DK_WL = 42
DECK = 31                                 # its boards' top row
POSTS = tuple(range(DK_W - 5, -4, -16))   # its posts' left columns, the end one first
LAMP_POST = DK_W - 5                      # the end post carries the lantern on an arm out over the water
LAMP_GLASS = (DK_W + 3, 15)               # the middle of the lantern's glass (its flame), in the dock's picture
LANTERN = (
    "...D...",
    "..DsD..",
    ".DSssD.",
    "DSsssSD",
    "DyyWyyD",
    "DyWWWyD",
    "DyyWyyD",
    "DyyyyyD",
    ".DSSSD.",
    "..DDD..",
)
LANTERN_PAL = {'D': D, 'S': STEEL_D, 's': STEEL, 'y': '#ffd24a', 'W': '#fff6c8'}


def hanging_lantern(im, x, y):
    """The lantern (world.py lantern's colours: a steel frame, warm glass, its flame white), its ring's top at (x, y)."""
    for dy, row in enumerate(LANTERN):
        for dx, ch in enumerate(row):
            if ch != '.':
                im.put(x + dx - 3, y + dy, LANTERN_PAL[ch])


def dock():
    """A wooden dock from the side, coming out from the left: boards laid across its beams, posts down into the
    water standing a little over the boards, a rail of planks between them under the deck; at its end a taller post
    with an arm out over the water and a lantern hung from it, lit; a bucket with a fish's tail in it (the Lake's,
    by its rod), a coil of rope."""
    im = Img(DK_IW, DK_H)
    for i, x in enumerate(POSTS):                                        # the posts, a little over the boards
        top = DECK - (24 if x == LAMP_POST else 2)
        paint(im, rect(x, top, x + 2, DK_WL - 1), WOOD)
        paint(im, rect(x, top, x, DK_WL - 1), WOOD_L)
        paint(im, rect(x + 2, top, x + 2, DK_WL - 1), WOOD_D)
        paint(im, rect(x, top, x + 2, top), PLANK_L)                     # its top, cut flat, in the light
        paint(im, rect(x, DK_WL - 2, x + 2, DK_WL - 1), blend(WOOD_D, '#24343a', .5))   # wet where it meets the water
    for x in range(DK_W):                                                # the boards and the beam under them
        if any(px_ <= x <= px_ + 2 for px_ in POSTS) and x != LAMP_POST + 3:
            continue
        seam = x % 5 == 4
        im.put(x, DECK, PLANK_D if seam else PLANK_L)
        im.put(x, DECK + 1, PLANK_D if seam else PLANK)
        im.put(x, DECK + 2, WOOD_D)
        im.put(x, DECK + 3, WOOD)
        im.put(x, DECK + 4, WOOD)
        im.put(x, DECK + 5, WOOD_DD)
    for x in range(DK_W):                                                # the beam over the posts' faces too
        if any(px_ <= x <= px_ + 2 for px_ in POSTS):
            im.put(x, DECK + 3, WOOD_L if x in POSTS else WOOD)
            im.put(x, DECK + 4, WOOD)
            im.put(x, DECK + 5, WOOD_DD)
    for x in POSTS:                                                      # bolts through the beam into the posts
        im.put(x + 1, DECK + 4, STEEL_D)
    # the lantern's arm out over the water, a brace under it, its chain, the lantern
    ax, ay = LAMP_POST, DECK - 24
    paint(im, rect(ax, ay, ax + 9, ay + 1), WOOD)
    paint(im, rect(ax, ay, ax + 9, ay), WOOD_L)
    for k in range(4):
        im.put(ax + 3 + k, ay + 5 - k, WOOD_D)
    im.put(ax + 8, ay + 2, STEEL_D)
    hanging_lantern(im, ax + 8, ay + 3)
    # on the boards: a coil of rope, the bucket
    cx, cy = DK_W - 22, DECK - 1
    coil = ell(cx, cy - .5, 3.6, 1.8)
    paint(im, coil, '#d8c08a')
    paint(im, {(x, y) for x, y in coil if y < cy - 1}, '#efdcae')
    paint(im, {(cx - 1, cy - 1), (cx, cy - 1)}, '#8a7048')
    bx = DK_W - 36
    body = rect(bx + 1, DECK - 7, bx + 7, DECK - 1) | rect(bx, DECK - 7, bx + 8, DECK - 6)
    shade(im, body, '#8a95ab', '#c0c8d8', '#5a637a')
    paint(im, rect(bx, DECK - 4, bx + 8, DECK - 4), STEEL_D)
    tail = {(bx + 4, DECK - 8), (bx + 4, DECK - 9), (bx + 3, DECK - 10), (bx + 5, DECK - 10), (bx + 2, DECK - 11), (bx + 6, DECK - 11)}
    paint(im, tail, '#7f9ab8')
    paint(im, {(bx + 3, DECK - 10), (bx + 2, DECK - 11)}, '#c4d4e6')
    out = outline(im)
    # the night on it, and the lantern's warm light on what is near it
    lit = night(out, .6, keep=('#ffd24a', '#fff6c8'))
    gx, gy = LAMP_GLASS
    for y in range(DK_H):
        for x in range(DK_IW):
            c = lit.p[y][x]
            if not c[3] or c[:3] in (hx('#ffd24a')[:3], hx('#fff6c8')[:3]):
                continue
            d = math.hypot(x - gx, (y - gy) * 1.1)
            if d < 26:
                lit.p[y][x] = blend(c, '#ffb050', .42 * (1 - d / 26) ** .8)[:3] + (c[3],)
    lit = moonrim(lit, .16)
    # under the water line: the posts' reflections, broken, and light where they stand in the water
    for x in POSTS:
        for k in range(1, 7):
            if k % 2 == 0:
                continue
            for dx in range(3):
                c = lit.get(x + dx, DK_WL - k)
                if c[3]:
                    lit.put(x + dx + (k // 2) % 2, DK_WL - 1 + k, blend(c, '#0e1430', .45)[:3] + (130,))
        for dx in (-2, -1, 3, 4):
            lit.put(x + dx, DK_WL, hx(RIPPLE))
    return lit


GLOW_W, GLOW_H = 52, 70                   # the lantern's light: round it, and its light on the water under it
GLOW_AT = (26, 16)                        # where the glass is in it


def lamp_glow():
    """The lantern's light, warm, in dithered rings round its glass, fainter out; and its reflection on the water
    below: short warm lines in a column, broken."""
    im = Img(GLOW_W, GLOW_H)
    cx, cy = GLOW_AT
    for y in range(GLOW_H):
        for x in range(GLOW_W):
            d = math.hypot(x + .5 - cx, (y + .5 - cy) * 1.05)
            if d <= 5 and (x + y) % 2 == 0:
                im.p[y][x] = hx('#ffd24a', 110)
            elif d <= 9 and (x + y) % 2 == 0:
                im.p[y][x] = hx('#ffb84a', 60)
            elif d <= 14 and x % 2 == 0 and y % 2 == 0:
                im.p[y][x] = hx('#ffb84a', 45)
    wl = cy + (DK_WL - LAMP_GLASS[1])                                    # the water line under it
    rnd = random.Random(3)
    for k, y in enumerate(range(wl + 1, GLOW_H, 2)):
        n = max(1, 5 - k // 3)
        x0 = cx - n // 2 + rnd.randint(-1, 1)
        for dx in range(n):
            im.p[y][x0 + dx] = hx('#ffd24a' if k < 4 else '#e0a040', 230 - k * 12)
    return im


# ------------------------------------------------------------------ a fish jumping
FW_, FH_, F_WL = 26, 24, 19               # a frame of the jump, the water's row in it
FISH_C = ('#4e6680', '#9cb2c6', '#dce6ee', '#6e86a0')    # a silver fish by moonlight: back, side, belly, fins
SPRAY, SPRAY_D = '#d8e6fa', '#8a9ad8'


def fish(im, cx, cy, ang, a=4.4, b=1.9, cut=None):
    """A fish from the side, its middle at (cx, cy), turned `ang` from facing right (down is positive), drawn as the
    River's leaping salmon (river_props.py leap): an oval body, back, side and belly, a forked tail; `cut`: the
    water's row, nothing of it from there down."""
    back, side_, belly, fin = FISH_C
    ca, sa = math.cos(ang), math.sin(ang)
    pts = {}
    for y in range(int(cy - a - 4), int(cy + a + 5)):
        for x in range(int(cx - a - 4), int(cx + a + 5)):
            dx, dy = x + .5 - cx, y + .5 - cy
            u, v = dx * ca + dy * sa, -dx * sa + dy * ca
            if (u / a) ** 2 + (v / b) ** 2 <= 1:
                pts[(x, y)] = back if v < -b * .3 else belly if v > b * .45 else side_
            elif -a - 2.4 <= u <= -a + .6 and abs(v) <= (-a + .6 - u) * .7 + .3:
                pts[(x, y)] = fin
    out = Img(im.w, im.h)
    for (x, y), c in pts.items():
        if cut is None or y < cut:
            out.put(x, y, c)
    ex, ey = cx + ca * a * .55 + sa * b * .25, cy + sa * a * .55 - ca * b * .25
    if cut is None or ey < cut:
        out.put(int(ex), int(ey), '#1a1020')
    out = outline(out)
    for y in range(cut if cut is not None else im.h, im.h):
        for x in range(im.w):
            out.p[y][x] = (0, 0, 0, 0)
    im.paste(out)


def fish_jump():
    """A fish jumping: ten frames side by side, the first empty (the page holds it most of the time): the water
    breaking, the fish out in an arc over it and back in head first, the splash, rings going out after."""
    path = (None, None, (8, 17.5, -1.15), (9.5, 11.5, -.7), (13, 8.5, 0), (16.5, 11, .75), (18, 16.5, 1.2), None, None, None)
    out = Img(FW_ * len(path), FH_)
    for f, at in enumerate(path):
        im = Img(FW_, FH_)
        if at:
            fish(im, *at, cut=F_WL)
        w = F_WL
        if f == 1:                                                       # it breaks the surface
            paint(im, rect(6, w, 10, w), SPRAY_D)
            paint(im, {(7, w - 1), (9, w - 2)}, SPRAY)
        elif f == 2:
            paint(im, rect(4, w, 12, w), SPRAY_D)
            paint(im, {(5, w - 2), (11, w - 3), (4, w - 4), (12, w - 1)}, SPRAY)
        elif f == 3:
            paint(im, {(3, w), (4, w), (12, w), (13, w)}, SPRAY_D)
            paint(im, {(6, w - 1), (5, w - 3)}, SPRAY)
        elif f == 4:
            paint(im, {(2, w + 1), (14, w + 1)}, SPRAY_D)
        elif f == 6:                                                     # in, head first
            paint(im, rect(15, w, 22, w), SPRAY_D)
            paint(im, {(16, w - 2), (21, w - 2), (15, w - 4), (22, w - 3)}, SPRAY)
        elif f == 7:                                                     # the splash
            paint(im, rect(14, w, 23, w), SPRAY_D)
            paint(im, {(18, w - 1), (19, w - 1), (18, w - 2), (17, w - 4), (20, w - 5), (16, w - 3), (21, w - 3), (19, w - 6)}, SPRAY)
        elif f == 8:                                                     # rings going out
            paint(im, {(13, w), (14, w), (23, w), (24, w), (15, w + 1), (22, w + 1)}, SPRAY_D)
            paint(im, {(18, w - 1), (19, w - 2)}, SPRAY)
        elif f == 9:
            paint(im, {(11, w), (12, w), (25, w), (13, w + 1), (24, w + 1), (18, w + 2), (19, w + 2)}, hx(SPRAY_D, 150))
        out.paste(im, f * FW_, 0)
    return out


# ------------------------------------------------------------------ the game's own night things
FLY_W, FLY_H = 214, 24                    # the fireflies' tile (it repeats across), four frames one under another
SWARMS = ((43, 3, 0), (149, 1, 2))        # where a swarm is in it (top left) and its turn: half a tile apart, neither
                                          # in the tile's middle (the page centres it: the line under the title is there)


def fireflies():
    """The game's fireflies (nightlife.py: four drifting, one dimming in turn), two swarms along a tile that repeats
    across, each at its own turn, the frames one under another (the page shows them in turn). Their light round
    them only near them and fainter: here they are over the dark of the reeds, close to us."""
    ff = nightlife.fireflies()
    im = Img(FLY_W, FLY_H * 4)
    for f in range(4):
        for x, y, turn in SWARMS:
            k = (f + turn) % 4
            for yy in range(nightlife.FH):
                for xx in range(nightlife.FW):
                    c = ff.p[yy][k * nightlife.FW + xx]
                    if not c[3]:
                        continue
                    if c[3] < 255:                                       # the light round them
                        if ((xx - 11) / 11.5) ** 2 + ((yy - 9) / 9.5) ** 2 > .3:
                            continue
                        c = c[:3] + (40,)
                    im.p[f * FLY_H + y + yy][(x + xx) % FLY_W] = c
    return im


def build(root=ROOT):
    """Draws every picture of the scene into assets/loading/lake/."""
    out = os.path.join(root, 'assets', 'loading', 'lake')
    os.makedirs(out, exist_ok=True)
    pics = {
        'sky.png': sky(),
        'stars.png': stars_tile(),
        'twinkle.png': twinkle(),
        'moon.png': moon(),
        'shore.png': far_shore(),
        'water.png': water(),
        'mist.png': mist(),
        'path.png': moon_path(),
        'dock.png': dock(),
        'glow.png': lamp_glow(),
        'boat.png': strip([boat_frame(f) for f in range(4)]),
        'bite.png': strip([boat_frame(0, b) for b in range(4)]),
        'fish.png': fish_jump(),
        'reeds.png': reeds(),
        'flies.png': fireflies(),
        'star.png': nightlife.star(),                                    # (the game's shooting star, as it is)
    }
    for name, im in pics.items():
        im.save(os.path.join(out, name))
    total = sum(os.path.getsize(os.path.join(out, n)) for n in pics)
    return f'loading/lake: {len(pics)} pictures, {total} bytes'


def onto(dst, src, ox=0, oy=0):
    """Paste with see-through pixels mixed in (as the page shows them)."""
    for y in range(src.h):
        for x in range(src.w):
            r, g, b, a = src.p[y][x]
            X, Y = ox + x, oy + y
            if not a or not (0 <= X < dst.w and 0 <= Y < dst.h):
                continue
            u = dst.p[Y][X]
            k = a / 255
            dst.p[Y][X] = tuple(round(u[i] + ((r, g, b)[i] - u[i]) * k) for i in range(3)) + (255,)
    return dst


def on(bg, pic, w=None, h=None):
    """A picture on a plain ground, to look at."""
    out = Img(w or pic.w, h or pic.h, bg)
    return onto(out, pic)


def preview(out_dir):
    """Zoomed sheets of the props and tiles, each on the night's colours, into out_dir."""
    os.makedirs(out_dir, exist_ok=True)
    frames = [boat_frame(f) for f in range(4)] + [boat_frame(0, b) for b in range(4)]
    sheet([on(WATER[2], fr) for fr in frames], 2, bg='#3a3f58').save(os.path.join(out_dir, 'boat.png'), scale=6)
    sheet([on(SKY[3], moon())], 1, bg='#3a3f58').save(os.path.join(out_dir, 'moon.png'), scale=8)
    sk, tile = Img(SW_ * 2, SKY_H), sky()
    for y in range(SKY_H):
        for x in range(sk.w):
            sk.p[y][x] = tile.p[y][x % tile.w]
    onto(sk, stars_tile())
    shore = far_shore()
    onto(sk, shore, 0, SKY_H - SHORE_Y)
    onto(sk, shore, SW_, SKY_H - SHORE_Y)
    sk.save(os.path.join(out_dir, 'sky-shore.png'), scale=3)
    path = moon_path()
    sheet([on(WATER[2], crop(path, f * PATH_W, 0, f * PATH_W + PATH_W - 1, PATH_H - 1)) for f in range(PATH_F)], 4,
          bg='#3a3f58').save(os.path.join(out_dir, 'moonpath.png'), scale=4)
    sheet([on(WATER[-1], reeds())], 1, bg='#3a3f58').save(os.path.join(out_dir, 'reeds.png'), scale=4)
    dk = on(WATER[2], crop(dock(), DK_W - 100, 0, DK_IW - 1, DK_H - 1))
    onto(dk, lamp_glow(), LAMP_GLASS[0] - (DK_W - 100) - GLOW_AT[0], LAMP_GLASS[1] - GLOW_AT[1])
    dk.save(os.path.join(out_dir, 'dock.png'), scale=6)
    fj = fish_jump()
    sheet([on(WATER[2], crop(fj, f * FW_, 0, f * FW_ + FW_ - 1, FH_ - 1)) for f in range(10)], 5,
          bg='#3a3f58').save(os.path.join(out_dir, 'fish.png'), scale=7)


if __name__ == '__main__':
    print(build())
    if '--preview' in sys.argv:
        preview(sys.argv[sys.argv.index('--preview') + 1])
