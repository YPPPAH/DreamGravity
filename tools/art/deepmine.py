"""The card pictures (48x36) of what is dug up on the mine's lower floors only (js/data/cards.js, deep()): Anthracite,
Silver Ore, Fluorite and Mithril Ore. Their ingots are the smelter's (smelted.py).

Drawn by hand, in code, as the ore of materials.py is (a lump seen from the front and a little above, its top lit, its
right in shade: the light from the top left), each on the lower floor's own backdrop: the cold dark rock of the deep
tiles (minedeep.py), a lantern's warm light from the upper left, the dug floor from y 28.

  Anthracite    the hardest coal: glassy black lumps, steel-blue edges, a peacock sheen on the big one's top
  Silver Ore    wire silver: bright curls growing out of a lump of pale calcite, dark silver glance in it
  Fluorite      a cluster of cubes, violet and green, banded inside, a faint violet glow (it is what fluoresces)
  Mithril Ore   the fantasy one (Epic): pale true-silver veins in the deep's blue-black stone, glowing

And the Small Geode (Uncommon, a Mining level's reward: js/data/tuning/mining.js track), on the first floor's warmer
stone and brown floor (deep(pal=FIRST)): a small rough geode cracked in two, a few pale crystals in its hollow.

tools/art/build.py draws them with the other cards (CARDS). On its own, for a look:
    python3 tools/art/deepmine.py [sheet.png]     writes assets/art/<id>.png (and a contact sheet, if asked)
"""
import math
import os
import sys

import px
from px import blend, col, hx, lcg
from smelted import bar
from sprite import E, Sprite

W, H = 48, 36
OUT = os.path.join(os.path.dirname(__file__), '..', '..', 'assets', 'art')
LINE = '#1a1020'


def _lines(sp, segs, c):
    for x0, y0, x1, y1 in segs:
        sp.img.line(x0, y0, x1, y1, col(c))


def _warm(img, cx, cy, r, c, most=.5):
    """A lamp's light laid over what is there: strongest at (cx, cy), gone at r, in dithered steps."""
    c = hx(c)
    for y in range(img.h):
        for x in range(img.w):
            d = math.hypot(x + .5 - cx, y + .5 - cy) / r
            if d >= 1:
                continue
            k = most * (1 - d)
            k = round(k * 6 + (.5 if (x + y) % 2 else 0)) / 6     # (steps, dithered between)
            if k > 0:
                img.put(x, y, blend(img.get(x, y), c, min(k, most)))


# The two floors' walls and dug floors (deep()): the lower floor's cold dark rock (minedeep.py), and the first floor's
# warmer stone over its brown floor (mine.py: ROCK, FLOOR), for what is not of one floor (a Mining level's Small Geode).
DEEP = {'bands': ('#17151b', '#1d1b22', '#24212a'), 'tones': ('#1b1920', '#201e26', '#25222b', '#1e1c23', '#2a2630'),
        'seam': '#0d0c11', 'edge': '#36323e', 'floor': '#26232a', 'lip': ('#3a3540', '#2e2a33'), 'grit': ('#1a181e', '#3c3842', '#48434e')}
FIRST = {'bands': ('#24202c', '#2a2533', '#302a3a'), 'tones': ('#28232f', '#2e2836', '#342d3c', '#2b2632', '#3a3243'),
         'seam': '#14111a', 'edge': '#4a4256', 'floor': '#382d26', 'lip': ('#5a4a3e', '#4a3c32'), 'grit': ('#271f1a', '#5a4a3e', '#6a5848')}


def deep(v=0, lamp=(2, 3), tint=None, pal=DEEP):
    """The lower floor: a wall of cold dark rock in blocks, a lantern's warm light from the upper left, the floor from
    y 28 with grit on it. `tint`: a glow of the subject's own laid on the wall behind it ((cx, cy, r, colour)). `pal`:
    FIRST for the first floor's warmer stone and brown floor."""
    img = px.Img(W, H)
    img.bands([(0, pal['bands'][0]), (9, pal['bands'][1]), (19, pal['bands'][2])])
    r = lcg(400 + v * 17)
    seeds = [(next(r) * W, next(r) * 30 - 2) for _ in range(10)]
    tones = list(pal['tones'])
    for y in range(28):                                       # the wall's blocks: each its own tone, dark seams between
        for x in range(W):
            d = sorted((math.hypot(x + .5 - a, (y + .5 - b) * 1.25), k) for k, (a, b) in enumerate(seeds))
            base = img.get(x, y)
            if d[1][0] - d[0][0] < 1.0:
                img.put(x, y, blend(base, hx(pal['seam']), .7))
            else:
                img.put(x, y, blend(base, hx(tones[d[0][1] % len(tones)]), .55))
                if d[1][0] - d[0][0] < 2.2 and (x + y) % 2 == 0:      # (the block's edge toward the light a shade lighter)
                    img.put(x, y, blend(img.get(x, y), hx(pal['edge']), .5))
    if tint:
        tx, ty, tr, tc = tint
        _warm(img, tx, ty, tr, tc, .55)
    _warm(img, lamp[0] + 3, lamp[1] + 6, 30, '#6a4a2e', .42)   # the lantern's light on the wall
    img.rect(0, 28, W - 1, H - 1, pal['floor'])               # the dug floor
    for x in range(W):
        img.put(x, 28, pal['lip'][0] if (x * 5 + v) % 7 < 4 else pal['lip'][1])
        if (x + v) % 2 == 0:
            img.put(x, 29, pal['lip'][1])
    for _ in range(20):                                       # grit
        x, y = int(next(r) * W), 29 + int(next(r) * 7)
        img.put(x, y, pal['grit'][int(next(r) * 3)])
    _warm(img, lamp[0] + 3, 30, 18, '#5a4230', .3)
    # the lantern itself, hung at the upper left: its iron cap and hook, the warm glass
    lx, ly = lamp
    img.rect(lx + 2, 0, lx + 2, ly, '#3a3540')
    for x, y, c in ((lx + 1, ly + 1, '#4a4450'), (lx + 2, ly + 1, '#5e5866'), (lx + 3, ly + 1, '#4a4450'),
                    (lx, ly + 2, '#2a2630'), (lx + 4, ly + 2, '#2a2630')):
        img.put(x, y, c)
    img.rect(lx, ly + 3, lx + 4, ly + 7, '#2a2630')
    img.rect(lx + 1, ly + 3, lx + 3, ly + 6, '#f2b04a')
    img.put(lx + 1, ly + 3, '#fff0b8')
    img.put(lx + 2, ly + 4, '#ffd77a')
    img.rect(lx + 1, ly + 7, lx + 3, ly + 7, '#4a4450')
    return img


def shadow(img, cx, y, rx, c='#141218'):
    y = int(y)
    for x in range(int(cx - rx), int(cx + rx) + 1):
        if abs(x - cx) < rx - 1.5 or (x + y) % 2 == 0:
            img.put(x, y, c)
        if abs(x - cx) < rx - 3 and (x + y) % 2:
            img.put(x, y + 1, c)


# ---------------------------------------------------------------------------------------------------- Anthracite
def anthracite():
    s = deep(0)
    shadow(s, 24, 31.5, 18)
    K0, K1, K2, K3, K4 = '#0b0a0f', '#14131b', '#20202b', '#3a3e54', '#5e6680'
    SHELL, GLINT = '#474b62', '#eef2ff'
    PEACOCK = ('#4f6fd0', '#8a5ad0', '#c95aa8', '#d8a83a', '#4fb8a4')
    sp = Sprite(48, 36, 0, 0, 1)
    body = "9,30.6 9.6,24 12.6,18 17.6,13.6 24.6,11 31.6,11.6 36.6,15.4 39.4,22.6 37.6,29.2 30.6,32.2 18,32.6"
    top = "9.6,24 12.6,18 17.6,13.6 24.6,11 31.6,11.6 28.6,17 21.6,19.6 13.6,22.4"
    side = "28.6,17 31.6,11.6 36.6,15.4 39.4,22.6 37.6,29.2 30.6,32.2 31.6,24"
    m = sp.blob([body], K2, None, K1, ld=1)
    side_m = sp.mask([side]) & m
    sp.fill(side_m, K1)
    top_m = sp.mask([top]) & m
    sp.fill(top_m, K3)
    front_m = m - side_m - top_m
    for x, y in top_m:                                       # the top's edges toward the light
        if (x - 1, y) not in top_m or (x, y - 1) not in top_m:
            sp.img.p[y][x] = col(K4)
    for x, y in top_m:                                       # its sheen: a band of rainbow across the top, as on peacock coal
        d = math.hypot(x + .5 - 30, (y + .5 - 27) * 1.2)
        band = int((d - 11.5) * 1.6)
        if 0 <= band < len(PEACOCK) and (x, y - 1) in top_m:
            sp.img.p[y][x] = blend(col(K3), hx(PEACOCK[band]), .55)
    for face, cx, cy, radii in ((front_m, 19, 33, (6.4,)), (side_m, 37, 30, (5,))):   # shell-like breaks (conchoidal)
        for r in radii:
            for x, y in face:
                d = math.hypot(x + .5 - cx, (y + .5 - cy) * 1.15)
                if r - .5 <= d < r + .5 and y < cy - 1:
                    sp.img.p[y][x] = col(SHELL if face is front_m else K2)
                elif r + .5 <= d < r + 1.5 and y < cy - 1 and (x + y) % 2 == 0:
                    sp.img.p[y][x] = col(K0)
    for x, y in side_m:
        if (x, y + 1) not in m:
            sp.img.p[y][x] = col(K0)
    _lines(sp, ((14, 22, 21, 20), (22, 19, 28, 17), (29, 18, 31, 23), (31, 24, 31, 30)), '#7a82a0')   # the edges between faces
    small = Sprite(48, 36, 0, 0, 1)                                                                     # a smaller lump before it
    sm = small.blob(["5.6,32.4 6,27.4 8.6,24 13,23.4 16.4,26 16,30.6 12,33"], K2, None, K1, ld=1)
    st = small.mask(["6,27.4 8.6,24 13,23.4 11.4,26.4"]) & sm
    small.fill(st, K3)
    for x, y in st:
        if (x - 1, y) not in st or (x, y - 1) not in st:
            small.img.p[y][x] = col(K4)
    ss = small.mask(["11.4,26.4 13,23.4 16.4,26 16,30.6 12,33 12.6,29"]) & sm
    small.fill(ss, K1)
    _lines(small, ((7, 27, 11, 26), (12, 27, 12, 31)), '#7a82a0')
    small.outline(LINE)
    small.img.put(9, 25, col(GLINT))
    small.img.put(10, 25, col(GLINT))
    sp.blob([E(41.6, 30.8, 2.6, 1.8)], K2, K3, K1)                                                      # chips knocked off it
    sp.outline(LINE)
    for x, y in ((14, 21), (15, 21), (18, 15), (19, 15), (25, 12), (34, 16), (41, 30)):             # glassy glints
        sp.img.put(x, y, col(GLINT))
    sp.onto(s, 0, 0)
    small.onto(s, 0, 0)
    px.sparkle(s, 19, 14, hx('#ffffff'), hx('#8a92ac'))
    px.sparkle(s, 42, 9, hx('#ffffff'), hx('#5a6aa0'))
    return s


# ---------------------------------------------------------------------------------------------------- Silver Ore
def _wire(sp, x, y, heading, length, curl, tones, wide=2):
    """A wire of silver as it grows: from (x, y) at `heading` (degrees, -90 up), bending ever more the same way and
    rolled up at its end (`curl` degrees a pixel there: a ram's horn, the way wire silver grows). `wide` pixels thick,
    its side toward the light bright, a dark edge under it."""
    bright, mid, dark = tones
    pts = []
    a = math.radians(heading)
    n = int(length * 4)
    for k in range(n):
        t = k / n
        a += math.radians(curl * (.1 + .9 * t ** 1.5)) / 4
        x += math.cos(a) / 4
        y += math.sin(a) / 4
        pts.append((x, y, a, t))
    lit, shade = set(), set()
    for x, y, a, t in pts:
        nx, ny = -math.sin(a), math.cos(a)                    # (across the wire)
        w = wide if t < .7 else 1
        for k in range(w):
            off = k - (w - 1) / 2
            c = (int(math.floor(x + nx * off)), int(math.floor(y + ny * off)))
            # the side toward the top left is lit
            (lit if (nx * off * -1 - ny * off) >= 0 or w == 1 else shade).add(c)
    shade -= lit
    on = lit | shade
    for x, y in on:
        if (x, y + 1) not in on and sp.img.get(x, y + 1)[3] == 0:
            sp.img.put(x, y + 1, col(dark))
    for x, y in shade:
        sp.img.put(x, y, col(mid))
    for x, y in lit:
        sp.img.put(x, y, col(bright if (x - 1, y) not in on or (x, y - 1) not in on else mid))
    return on


def silver_ore():
    s = deep(1)
    shadow(s, 24, 31.5, 17)
    sp = Sprite(48, 36, 0, 0, 1)
    R = ('#c9c1b2', '#ebe4d6', '#8e8676')                    # calcite: the pale rock the silver grows in
    AG = ('#f6f8fc', '#c2c8d6', '#6e7486')                   # the silver: bright, mid, dark
    body = "9.6,30.6 10,25 12.6,20.4 17,18.6 20,15.6 25,15 28.6,13.4 33,15 36.4,18 38.4,23 37,27.4 34,31 26,32 18,31.6"
    m = sp.blob([body], *R, hd=1, ld=2)

    def inlay(shapes, *tones, **kw):
        t = Sprite(48, 36, 0, 0, 1)
        mm = t.blob(shapes, *tones, **kw) & m
        for x, y in mm:
            sp.img.p[y][x] = t.img.p[y][x]
        return mm

    inlay(["11,21 17,18 20,15 25,14.6 28.6,13 33,14.6 30,19.6 22,21"], '#ddd6c8', '#f6f1e6', None)      # lit top facet
    inlay(["30,19.6 33,14.6 36.4,17.6 38.6,23 37.2,27.6 34.4,31.4 31.4,25"], '#a39a8a', None, '#7e7666')   # shaded flank
    _lines(sp, ((12, 21, 21, 21), (22, 21, 30, 19), (30, 20, 31, 25), (31, 26, 33, 30)), '#f4efe4')       # ridges
    for e in (E(16, 26.4, 3.0, 2.0), E(27, 25.6, 2.4, 1.8), E(34.6, 22.6, 1.4, 2.4)):                  # silver glance: dark ore in it
        pm = inlay([e], '#4e505c', '#7a7e8e', '#34353f')
        for x, y in pm:
            if (x * 5 + y * 3) % 7 == 0:
                sp.img.p[y][x] = col('#c2c8d6')
    for x, y in ((14, 24), (20, 28), (24, 23), (29, 28), (22, 18), (32, 23), (18, 22)):                 # flakes of silver
        sp.img.put(x, y, col(AG[0]))
        sp.img.put(x + 1, y, col(AG[1]))
    sp.blob([E(42.6, 30.6, 2.2, 1.6)], *R)                                                            # a chip of it
    sp.outline(LINE)
    sp.onto(s, 0, 0)
    w = Sprite(48, 36, 0, 0, 1)                                                                       # the wires, growing up out of the top
    for x, y, heading, length, curl, wide in ((18, 17, -98, 22, -40, 2), (27, 14.6, -76, 24, 38, 2), (22.6, 15.6, -90, 12, 46, 1),
                                              (33, 16.4, -52, 10, 52, 1)):
        _wire(w, x, y, heading, length, curl, (AG[0], AG[1], '#30323e'), wide)
    w.onto(s, 0, 0)
    px.sparkle(s, 21, 5, hx('#ffffff'), hx('#c2c8d6'))
    px.sparkle(s, 40, 8, hx('#ffffff'), hx('#8a92ac'))
    return s


# ---------------------------------------------------------------------------------------------------- Fluorite
VIOLET = ('#2a1450', '#4c2a8c', '#7a4cc4', '#b08ae8', '#ece0ff')    # deep, end (in shade), front, top, shine
GREEN = ('#123c2c', '#1f6a48', '#36a06a', '#78d49a', '#e0ffe8')
LILAC = ('#2a2058', '#40408c', '#6a6ac4', '#a2a6ec', '#eef0ff')


def _cube(x0, yb, a, tones, band, deep_=None):
    """A cube of fluorite: a box seen from the front and a little above, banded inside (it grows in layers: a paler cube
    shows through its front), the light through its upper left corner."""
    sp = Sprite(48, 36, 0, 0, 1)
    f = bar(sp, x0, yb, a, deep_ or a * .62, a, 0, tones, mark=False)
    dk, end, front, top, shine = tones
    fx = [x for x, _ in f['front']]
    fy = [y for _, y in f['front']]
    lx, rx, ty, by = min(fx), max(fx), min(fy), max(fy)
    k = band
    for x, y in f['front']:                                   # the band: a paler square ring inside the front face
        if lx + k <= x <= rx - k and ty + k <= y <= by - k and (x in (lx + k, rx - k) or y in (ty + k, by - k)):
            sp.img.p[y][x] = blend(col(front), hx(top), .5)
    for x, y in f['front']:                                   # the light through it, from the upper left
        if x - lx + y - ty < 4 and (x - lx + y - ty < 2 or (x + y) % 2 == 0):
            sp.img.p[y][x] = blend(col(front), hx(shine), .5)
    for x, y in f['top']:                                     # its top: a paler band along the far edge, too
        if (x, y - 1) not in f['top'] and (x + y) % 2 == 0:
            sp.img.p[y][x] = blend(col(top), hx(shine), .4)
    for x, y in f['right']:                                   # through the shaded side: the colour deeper at its foot
        if (x, y + 2) not in f['right'] and (x, y + 1) in f['right'] and (x + y) % 2:
            sp.img.p[y][x] = col(dk)
    sp.outline(LINE)
    return sp, f


def fluorite():
    s = deep(2, tint=(24, 18, 20, '#3e2a74'))
    shadow(s, 24, 31.5, 19)
    base = Sprite(48, 36, 0, 0, 1)                            # the dark rock the cubes grew on
    base.blob(["6,31.6 8,27.4 14,26 22,26.6 30,25.6 38,26.6 41.6,31.6 30,32.8 16,32.8"], '#2e2a36', '#45404f', '#1c1a22')
    base.outline(LINE)
    base.onto(s, 0, 0)
    for x0, yb, a, tones, band in ((24, 26.4, 10, GREEN, 3), (8, 30.6, 14, VIOLET, 4), (27, 31.4, 7, LILAC, 2), (37, 31.8, 4, VIOLET, 9)):
        sp, f = _cube(x0, yb, a, tones, band)
        sp.onto(s, 0, 0)
    for x, y in ((10, 17), (11, 17), (10, 18)):               # glints on the big cube's lit corner
        s.put(x, y, '#ffffff')
    s.put(26, 16, '#ffffff')
    for x, y, c in ((43, 33, '#7a4cc4'), (44, 33, '#b08ae8'), (5, 34, '#36a06a'), (6, 34, '#78d49a')):   # broken bits
        s.put(x, y, c)
    px.sparkle(s, 11, 16, hx('#ffffff'), hx('#b08ae8'))
    px.sparkle(s, 40, 11, hx('#ffffff'), hx('#78d49a'))
    return s


# ---------------------------------------------------------------------------------------------------- Mithril Ore
def mithril_ore():
    s = deep(3, tint=(24, 20, 23, '#2a6a7c'))
    shadow(s, 24, 31.6, 18, '#101418')
    sp = Sprite(48, 36, 0, 0, 1)
    R = ('#2c3244', '#465068', '#1a1e2a')                     # the deep's blue-black stone
    MI = ('#c4f2fa', '#ffffff', '#6aaac0')                    # true-silver: body, shine, shade
    GLOW = ('#5ad0e4', '#a8f0fa', '#2a8aa0')
    body = "10.6,29 11,22 13.6,16.6 17,14.6 19,11 23.6,10.4 26,7.6 31,8.6 33.4,11.4 36.4,12.6 38.6,19 37,22.4 38,26 34,30.4 27,31.6 23,30.6 16,31.6"
    m = sp.blob([body], *R, hd=1, ld=2)

    def inlay(shapes, *tones, **kw):
        t = Sprite(48, 36, 0, 0, 1)
        mm = t.blob(shapes, *tones, **kw) & m
        for x, y in mm:
            sp.img.p[y][x] = t.img.p[y][x]
        return mm

    inlay(["12,18 17,14 19,10.6 23.6,10 26,7 31.4,8.2 34,11.4 29.6,16.4 21,17.6"], '#3e465c', '#5a6680', None)   # lit top facet
    inlay(["29.6,16.4 34,11.4 37,12.4 39.2,19 37.4,22.4 38.6,26 34.4,31 31,24"], '#20263a', None, '#141824')     # shaded flank
    _lines(sp, ((13, 18, 21, 17), (21, 17, 29, 16), (30, 16, 31, 23), (31, 24, 33, 29)), '#6a7898')       # ridges
    v = Sprite(48, 36, 0, 0, 1)                                                                          # the veins: branching, glowing
    for a, b, c, d in ((12, 26, 17, 23), (17, 23, 22, 24), (22, 24, 27, 21), (27, 21, 31, 22), (22, 24, 21, 28),
                       (27, 21, 26, 17), (26, 17, 28, 13), (31, 22, 35, 20), (17, 23, 16, 19), (31, 22, 32, 27)):
        v.img.line(a, b, c, d, col(MI[0]))
        v.img.line(a, b + 1, c, d + 1, col(MI[0]))
    vein = {(x, y) for y in range(36) for x in range(48) if v.img.p[y][x][3] and (x, y) in m}
    for x, y in vein:
        top = (x, y - 1) not in vein
        sp.img.p[y][x] = col(MI[1] if top and x % 3 == 0 else MI[0] if top else MI[2])
    for x, y in {(x + dx, y + dy) for x, y in vein for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))} - vein:
        if (x, y) in m and (x + y) % 2 == 0:                                                            # its light on the stone round it
            sp.img.p[y][x] = blend(sp.img.p[y][x], hx(GLOW[2]), .6)
    for e in (E(22, 24.2, 2.6, 2.2), E(27.2, 20.6, 2, 1.8), E(16.6, 22.4, 1.8, 1.6)):
        inlay([e], *MI)                                                                                  # nuggets of it bulging out
    sp.blob([E(42, 30.4, 2.4, 1.7)], *R)
    sp.outline(LINE)
    sp.img.put(42, 30, col(MI[0]))
    sp.img.put(41, 30, col(MI[1]))
    for x, y in ((21, 23), (26, 20), (16, 21), (22, 11)):
        sp.img.put(x, y, col('#ffffff'))
    sp.onto(s, 0, 0)
    for x, y in ((8, 12), (40, 6), (44, 20), (6, 22), (35, 4)):                                         # motes of its light
        s.put(x, y, GLOW[1] if (x + y) % 2 else GLOW[0])
    px.sparkle(s, 22, 23, hx('#ffffff'), hx(GLOW[1]))
    px.sparkle(s, 39, 10, hx('#ffffff'), hx(GLOW[0]))
    px.sparkle(s, 12, 8, hx('#ffffff'), hx(GLOW[0]))
    return s


# ---------------------------------------------------------------------------------------------------- Small Geode
def _lumpy(ox, oy, rx, ry, k=1.0, ph=0.0, n=36):
    """A rough round outline: an ellipse with bumps (higher waves than the Geode's: a rougher stone)."""
    pts = []
    for i in range(n):
        a = i * 2 * math.pi / n
        rr = 1 + k * (.07 * math.sin(3 * a + 1 + ph) + .05 * math.sin(5 * a + 2 * ph) + .04 * math.sin(9 * a + ph))
        pts.append((ox + rx * rr * math.cos(a), oy + ry * rr * math.sin(a)))
    return pts


def small_geode():
    """A Mining level's reward (js/data/tuning/mining.js track): a small, rough geode, cracked in two on the first floor's
    floor. The half that faces us shows a small hollow with a few pale crystals, a thin pale band round it, and a thick
    rind; the other half lies beside it, its rough outside up. (Smaller and rougher than the Geode, materials.py; its
    crystals pale, not violet: a lower grade.)"""
    s = deep(3, lamp=(2, 3), tint=(23, 20, 15, '#9a90c8'), pal=FIRST)
    shadow(s, 22, 30.5, 11, '#1e1813')
    shadow(s, 37, 31.5, 6, '#1e1813')
    RIND = ('#6e655a', '#8a8072', '#463f37')                 # the rough outside: base, lit, shade
    FACE = ('#948a7c', '#b0a696', '#6a6155')                 # the broken rind round the hollow
    BAND = '#c4c0d6'
    cx, cy = 22.0, 20.6
    # the other half, lying to the right: its rough outside up, a sliver of its broken edge on its left
    other = Sprite(48, 36, 0, 0, 1)
    om = other.blob([_lumpy(37.2, 27.4, 6.2, 4.4, 1.3, 1.1)], *RIND, hd=1, ld=2)
    edge = other.mask([_lumpy(33.0, 27.6, 2.2, 3.4, .6, .4)]) & om
    other.fill(edge, FACE[0])
    for x, y in edge:
        if (x - 1, y) not in edge:
            other.img.p[y][x] = col(FACE[2])
        elif (x + 1, y) not in edge:
            other.img.p[y][x] = col(BAND)
    for x, y in ((37, 25), (40, 27), (35, 29), (39, 29), (36, 26)):                         # pits in the rind
        if (x, y) in om and (x, y) not in edge:
            other.img.put(x, y, col('#5e554b'))
    other.outline(LINE)
    # the half facing us: the rind's thickness below, its broken face, the band, the hollow
    sp = Sprite(48, 36, 0, 0, 1)
    sp.blob([_lumpy(cx, cy + 1.4, 9.8, 8.4, 1.4, .3)], *RIND, hd=1, ld=2)
    face = sp.blob([_lumpy(cx, cy, 9.2, 7.7, 1.4, .3)], *FACE, hd=2, ld=1)
    sp.blob([_lumpy(cx + .3, cy - .2, 6.3, 5.1, .9, 2.2)], BAND)
    hrx, hry, hcx, hcy = 5.6, 4.5, cx + .3, cy - .2
    hol = sp.mask([_lumpy(hcx, hcy, hrx, hry, .9, 2.2)])
    seeds = []                                                                              # a few crystal points round the wall
    for i in range(4):
        a = i * 2 * math.pi / 4 + .6 + .25 * math.sin(i * 2.3)
        seeds.append((hcx + hrx * .6 * math.cos(a), hcy + hry * .6 * math.sin(a)))
    seeds.append((hcx + .4, hcy + .3))                                                      # and one deep inside
    for x, y in hol:
        fx, fy = x + .5, y + .5
        ds = sorted((math.hypot(fx - a, fy - b), a, b) for a, b in seeds)
        d0, sx, sy = ds[0]
        deep_in = math.hypot((fx - hcx) / hrx, (fy - hcy) / hry) < .4
        if ds[1][0] - d0 < .6:
            c = '#2e2944' if deep_in else '#4a4468'                                          # seams between crystals
        else:
            dot = (fx - sx) * -.7 + (fy - sy) * -.7                                         # (lit from the upper left)
            if d0 < .75 and not deep_in:
                c = '#ffffff'
            elif dot > 0:
                c = '#aaa2c8' if deep_in else '#e2ddf2'
            elif dot > -1.2:
                c = '#7a729e' if deep_in else '#aaa2c8'
            else:
                c = '#57507c' if deep_in else '#7a729e'
        sp.img.p[y][x] = col(c)
    for x, y in ((14, 18), (29, 24), (16, 25), (28, 15), (19, 13), (25, 27), (13, 21)):      # the rind's pits and flecks
        if (x, y) in face and sp.img.get(x, y) in (col(FACE[0]), col(FACE[1])):
            sp.img.put(x, y, col('#8c8274' if (x + y) % 2 else '#d6ccbe'))
    _lines(sp, ((14, 15, 16, 17), (30, 22, 28, 25)), FACE[2])                               # hairline cracks in the rind
    sp.outline(LINE)
    other.onto(s, 0, 0)
    sp.onto(s, 0, 0)
    chips = Sprite(48, 36, 0, 0, 1)                                                         # bits knocked off it
    chips.blob([E(10.6, 30.4, 1.6, 1.1)], *RIND)
    chips.blob([E(30.4, 31.2, 1.2, .9)], *FACE)
    chips.outline(LINE)
    chips.onto(s, 0, 0)
    px.sparkle(s, 19, 15, hx('#ffffff'), hx('#c8c0ec'))
    px.sparkle(s, 41, 10, hx('#f4f0ff'), hx('#9a90c8'))
    return s


PICTURES = {
    'anthracite': anthracite,
    'silver_ore': silver_ore,
    'fluorite': fluorite,
    'mithril_ore': mithril_ore,
    'small_geode': small_geode,
}
CARDS = PICTURES


def build(sheet_path=None):
    made = {}
    for name, draw in PICTURES.items():
        img = draw()
        assert img.w == W and img.h == H and img.opaque(), name
        img.save(os.path.join(OUT, f'{name}.png'))
        made[name] = img
    if sheet_path:
        px.sheet(list(made.values()), 4, labels=[n.replace('_', ' ')[:12] for n in made]).save(sheet_path, 4)
    print(f'deepmine: {len(made)} card pictures')


if __name__ == '__main__':
    if len(sys.argv) > 1 and sys.argv[1] == '--look':                 # (a look only: nothing written to the game)
        imgs = [f() for f in PICTURES.values()]
        px.sheet(imgs, 4, labels=[n.replace('_', ' ')[:12] for n in PICTURES]).save(sys.argv[2], 8)
    else:
        build(sys.argv[1] if len(sys.argv) > 1 else None)
