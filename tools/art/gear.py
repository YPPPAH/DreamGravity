#!/usr/bin/env python3
"""Fishing gear bought at the Lake's shop: four baits and four rods, a card picture each, and the
winter event's four goods drawn as cards too.

    python3 tools/art/gear.py          # writes assets/art/gear-*.png and build/preview/gear.png

    baits  Sweetcorn (basic), Worms (common), Shrimp (uncommon), Golden Lure (rare), Silver Minnow (superior)
    rods   Wooden (common), Bamboo (uncommon), Carbon (rare), Golden (superior)
    event  Hot Cocoa (basic), Fury, Lucky Charm, Study Lamp (uncommon); the Gift Compass (event, a relic)
    mine   Support, Lantern, Rail, Dynamite: the mine's supplies (mine_gear.py)
    river  the River's rods and baits (river_gear.py); the Stormcaller and Leviathan rods and their parts (river_rods.py)

The colours follow the rods at the pier's end (lake.py, RODS) and the bait icons (icons.py, bait-*).
Drawn like the equipment cards (items.py): Sprites shaded from the upper left and outlined, on a backdrop.
The rarer, the grander: the sweetcorn sits in a tin on a stone by the water, the worms in the dirt, the lure glints in the deep; the wooden rod
hangs over a pond by day, the golden one over a lake at sunset.
"""
import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)

import scenes                                   # noqa: E402
from px import FIRE, Img, blend, col, hx, lcg, sheet, sparkle  # noqa: E402
from sprite import E, Sprite                    # noqa: E402

OUT = '#1a1020'
STEEL = ('#8a95ab', '#c0c8d8', '#5a637a')      # the tin and the hooks (lake.py's STEEL_L for the light)
WORM = ('#e88aa0', '#ffc0cc', '#b85a74')        # icons.py bait-worms
SHRIMP = ('#f07a4a', '#ffd0b0', '#b84a2a')      # icons.py bait-shrimp, with the light 'a' between
GOLD = ('#e0a820', '#fff1a0', '#9a6a10')        # icons.py bait-lure / lake.py golden rod
CORN = ('#f6c62a', '#ffe68a', '#c8901a')        # icons.py bait-corn


def layer():
    return Sprite(48, 36, 0, 0, 1)


def tint(s, c, k, y0=0, y1=35):
    for y in range(y0, y1 + 1):
        for x in range(48):
            s.p[y][x] = blend(s.p[y][x], c, k)


# ------------------------------------------------------------------- Worms
def _worm(sp, pts, r=1.05):
    """A worm along a path of points: a chain of small discs, its band (the clitellum) a third of the way."""
    m = set()
    n = len(pts)
    for i in range(n - 1):
        (x0, y0), (x1, y1) = pts[i], pts[i + 1]
        steps = max(1, int(math.hypot(x1 - x0, y1 - y0) * 3))
        for k in range(steps + 1):
            t = k / steps
            m |= sp.mask([E(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, r, r)])
    for x, y in m:
        c = WORM[0]
        if (x - 1, y - 1) not in m and (x, y - 1) not in m:
            c = WORM[1]
        elif (x + 1, y + 1) not in m and (x, y + 1) not in m:
            c = WORM[2]
        sp.img.p[y][x] = col(c)
    bx, by = pts[max(1, n // 3)]
    for x, y in m:
        if abs(x + .5 - bx) + abs(y + .5 - by) < 1.6:
            sp.img.p[y][x] = col('#c8607a')
    return m


def worms():
    s = Img(48, 36)
    s.bands([(0, '#3a2a1e'), (10, '#33251a'), (22, '#2c2016')])                                          # damp dark soil
    r = lcg(311)
    for _ in range(30):
        cx, cy, rx, ry = next(r) * 48, next(r) * 36, 1.5 + next(r) * 2.5, 1 + next(r) * 1.5                 # clods (painted, not pasted: they are no part of the card's silhouette)
        s.disc(cx, cy, rx, '#2a1d14' if next(r) < .6 else '#45331f', ry=ry)
    for _ in range(9):                                                                                    # pebbles, wet and shining
        x, y = int(next(r) * 46), int(next(r) * 34)
        s.dots(((x, y), (x + 1, y)), '#6a6058')
        s.put(x, y - 1, '#8a8078')
    for _ in range(14):                                                                                   # wet glints in the mud
        s.put(int(next(r) * 48), int(next(r) * 36), '#5a4a3a')
    for x0, h in ((2, 6), (4, 4), (43, 7), (45, 5), (40, 3)):                                             # grass at the top edge
        for i in range(h):
            s.put(x0 + (i // 3) * (1 if x0 < 24 else -1), i, '#4f7a3a' if i % 2 else '#3f6a2e')
    for x, y, c in ((7, 5, '#6d8a3a'), (8, 5, '#6d8a3a'), (8, 6, '#4f6a2a'), (38, 30, '#a85b2b'), (39, 30, '#a85b2b'), (39, 31, '#7c3f1c')):
        s.put(x, y, c)                                                                                    # a leaf or two
    scenes.shadow(s, 25, 32, 12, '#1e140e')
    # a worm that got out, crawling off over the soil
    w = layer()
    _worm(w, [(36, 32.5), (38.5, 31), (41, 32), (43.5, 31.4), (45.5, 29.6)])
    w.outline(OUT)
    w.onto(s)
    # the tin: a short steel can, open, with a red label
    sp = layer()
    L, R, T0, B0 = 14, 34, 17, 31
    body = {(x, y) for x in range(L, R + 1) for y in range(T0, B0 + 1)}
    body |= sp.mask([E(24.5, B0 + .5, 10.5, 2.2)])
    for x, y in body:
        u = (x - L) / (R - L)
        c = STEEL[1] if u < .12 else STEEL[0] if u < .7 else STEEL[2] if u > .86 else blend(STEEL[0], STEEL[2], .5)
        sp.img.p[y][x] = col(c)
    for x, y in body:                                                                                     # the label round it
        if 21 <= y <= 27:
            u = (x - L) / (R - L)
            sp.img.p[y][x] = col('#f06a5a' if u < .12 else '#c8342a' if u < .7 else '#8a1c22')
    for x in range(L, R + 1):
        sp.img.put(x, 21, col('#ffe0a0'))                                                                 # its gold trim
        sp.img.put(x, 27, col('#c89a40'))
    for x, y in ((18, 23), (19, 24), (20, 23), (21, 24), (22, 23), (23, 24), (24, 23)):                 # a worm drawn on it
        sp.img.put(x, y, col('#ffc0cc'))
    for y in (19, 29):                                                                                    # ridges in the steel
        for x in range(L + 1, R):
            sp.img.put(x, y, col(blend(sp.img.get(x, y), '#1a1020', .25)))
    sp.blob([E(24.5, T0, 10.6, 3.2)], STEEL[1], '#e8eef6', STEEL[2])                                      # the rim
    sp.blob([E(24.5, T0 + .2, 9, 2.3)], '#2c2016')                                                        # soil inside
    for x, y in ((19, 17), (22, 18), (28, 17), (30, 18), (25, 16)):
        sp.img.put(x, y, col('#4a3828'))
    sp.outline(OUT)
    sp.onto(s)
    # the worms, wriggling up out of it
    for pts in ([(18, 18), (17, 15), (18.5, 12), (17, 9.5), (18, 7.5)],
                [(24, 18.4), (25, 15), (23.5, 12), (24.5, 8.5), (27, 6), (29, 7)],
                [(30, 18), (32, 15.5), (31, 13), (33, 11), (35.5, 11.5)],
                [(27, 18.6), (28, 16.5)]):
        w = layer()
        _worm(w, pts)
        w.outline(OUT)
        w.onto(s)
    for x, y in ((14, 8), (38, 9), (21, 4), (33, 5)):                                                     # little wiggle marks
        s.put(x, y, '#8a6a58')
        s.put(x + 1, y - 1, '#8a6a58')
    return s


# ------------------------------------------------------------------ Shrimp
def _shrimp(cx, cy, flip=False, R=4.0):
    """A pink shrimp curled into a C round (cx, cy): its head at the left (right if flipped), its back
    arched over the top in bands and its tail curled under, ending in a pale fan."""
    sp = layer()
    sx = -1 if flip else 1
    A0, A1 = 208, 418

    def on(deg, r):
        a = math.radians(deg)
        return cx + sx * r * math.cos(a), cy + r * math.sin(a)

    tail = [E(*on(deg, R), 2.0 - 1.1 * (deg - A0) / (A1 - A0), 2.0 - 1.1 * (deg - A0) / (A1 - A0)) for deg in range(A0, A1 + 1, 4)]
    head = [E(*on(188, R + .1), 3.0, 2.4), [on(178, R + 1.4), on(168, R + 4.8), on(186, R + 2.4)]]   # the head, and the spike on its brow
    m = sp.mask(tail + head)
    hm = sp.mask(head)
    for x, y in m:
        dx, dy = (x + .5 - cx) * sx, y + .5 - cy
        d = math.hypot(dx, dy)
        ang = math.degrees(math.atan2(dy, dx)) % 360
        c = SHRIMP[0] if d > R - .8 or (x, y) in hm else '#ffb08a'                                        # the paler underside, inside the curl
        if (x - sx, y - 1) not in m and (x, y - 1) not in m:
            c = SHRIMP[1]
        elif (x + sx, y + 1) not in m and (x, y + 1) not in m and c == SHRIMP[0]:
            c = SHRIMP[2]
        if (x, y) not in hm:
            for seg in (212, 244, 274, 304, 334, 4):                                                      # the bands of its shell
                if abs((ang - seg + 180) % 360 - 180) < 4 and d > R - .9:
                    c = SHRIMP[2]
        sp.img.p[y][x] = col(c)
    fan = sp.mask([[on(412, R - .2), on(432, R + 2.2), on(446, R + .4), on(444, R - 2.6)]])               # the tail fan
    for x, y in fan - m:
        sp.img.p[y][x] = col('#ffd0b0' if (x + y) % 3 else '#ffb08a')
    sp.outline(OUT)
    ex, ey = on(182, R + .6)
    sp.img.put(int(ex), int(ey), col(OUT))                                                                # its eye
    for deg in (196, 212, 228):                                                                           # little legs, under its head
        x0, y0 = on(deg, R - 2.4)
        x1, y1 = on(deg + 4, R - 4.0)
        sp.img.line(round(x0 - .5), round(y0 - .5), round(x1 - .5), round(y1 - .5), col('#e05a3a'))
    return sp, on


def shrimp():
    s = Img(48, 36)
    s.bands([(0, '#bfe6ee'), (3, '#9fd4e2'), (6, '#5fb0cc'), (10, '#4a9cb8')])                           # the lake behind the pier
    for x in range(48):
        if (x * 5) % 9 < 3:
            s.put(x, 8 + (x * 3) % 4, '#a9e1ee')
    for x0 in (6, 38):                                                                                    # the pier's posts going down into it
        s.rect(x0, 9, x0 + 2, 15, '#5a3820')
        s.put(x0, 9, '#8a5a30')
        s.rect(x0 - 1, 15, x0 + 3, 15, '#a9e1ee')
    WD = ('#a8784a', '#c8975e', '#6e4a2a')
    for i, y0 in enumerate(range(16, 36, 5)):                                                             # the planks of the pier, near
        for y in range(y0, min(36, y0 + 5)):
            for x in range(48):
                c = WD[1] if y == y0 else WD[2] if y == y0 + 4 else WD[0]
                if (x * 7 + i * 13) % 23 == 0 and y not in (y0, y0 + 4):
                    c = WD[2]
                s.put(x, y, c)
        for x in (4 + i * 7, 36 - i * 5):
            s.put(x % 48, y0 + 2, '#3a2818')                                                              # nail heads
    for x in range(48):
        s.put(x, 15, '#3a2818')
    for x0, y0, n in ((3, 24, 7), (38, 29, 6), (12, 33, 5)):                                              # the grain
        s.rect(x0, y0, x0 + n, y0, WD[2])
    for x, y in ((41, 20), (42, 21), (5, 30), (43, 33)):                                                  # drops of lake water
        s.put(x, y, '#8fd0e0')
    scenes.shadow(s, 24, 32, 16, '#7a5232')
    # the dish: a shallow white bowl with a blue band
    sp = layer()
    sp.blob([E(24, 27, 15.5, 5.2)], '#e8eef4', '#ffffff', '#a8b4c6', hd=1, ld=2)
    sp.blob([E(24, 25.8, 14, 3.6)], '#7fb0d8', '#b8dcf4', '#4a7aa8')
    sp.blob([E(24, 26.1, 12.2, 2.7)], '#dce6f0', '#c4d0de', '#f4f8fc')
    sp.outline(OUT)
    sp.onto(s)
    # three shrimp in it: two side by side, the third lying over them
    for cx, cy, fl in ((25, 13.5, False), (16, 21, False), (32, 21, True)):
        sh, on = _shrimp(cx, cy, fl)
        sh.onto(s)
        hx0, hy0 = on(180, 4.0 + 2.2)                                                                    # long feelers, swept back over it
        for k in range(1, 11):
            t = k / 10
            x = hx0 - (1 if not fl else -1) * (t * 7)
            y = hy0 - 1 - t * 6 + t * t * 4
            s.put(round(x), round(y), '#ffb08a' if k % 4 else '#f07a4a')
    sparkle(s, 41, 5, hx('#ffffff'), hx('#d8f6ff'))
    return s


# -------------------------------------------------------------- Golden Lure
def lure():
    s = Img(48, 36)
    s.bands([(0, '#2a6a98'), (6, '#225a88'), (13, '#1c4a78'), (21, '#163c66'), (28, '#102e54')])        # the deep, darker further down
    for x in range(-14, 48, 7):                                                                           # light from far above
        for y in range(0, 28):
            xx = x + y // 3
            if 0 <= xx < 48 and (xx + y) % 2 == 0:
                s.put(xx, y, blend(s.p[y][xx], '#a8d8f0', .14 - y * .004))
    for x0, hgt, ph in ((2, 14, 0), (5, 9, 2), (44, 16, 1), (41, 8, 3)):                                  # weed coming up from below
        for i in range(hgt):
            x = x0 + round(math.sin((i + ph) * .6) * 1.2)
            s.put(x, 35 - i, '#1f5a4a' if i % 3 else '#2a6a54')
    for x0, y0 in ((6, 25), (37, 8), (40, 11)):                                                           # small fish, keeping their distance
        s.dots(((x0, y0), (x0 + 1, y0), (x0 + 2, y0), (x0 + 1, y0 - 1), (x0 + 1, y0 + 1)), '#3a6a90')
        s.put(x0 + 3, y0 - 1, '#3a6a90')
        s.put(x0 + 3, y0 + 1, '#3a6a90')
        s.put(x0, y0, '#7aa4c4')
    for r_, k in ((15, .1), (11, .18), (7, .26)):                                                         # the gold's own glow in the water
        scenes.halo(s, 24, 17, r_, blend(s.p[17][24 - r_ + 1], '#e0a820', k))
    for y in range(0, 4):
        s.put(23, y, '#d8f0ff' if y % 2 else '#a8c8e0')                                                   # the line, straight down from above
    sp = layer()
    sp.blob([E(23.5, 4.4, 1.5, 1.3)], *STEEL)                                                             # the swivel and split ring
    sp.blob(["22.4,5.2 24.6,5.2 24.6,7.2 22.4,7.2"], *STEEL)
    spoon = ["23.5,6.6 27.8,8.6 30.4,13 30.2,18.4 27.6,22.6 23.6,24.4 19.8,22.6 17.4,18.2 17.2,13 19.4,8.6"]
    m = sp.blob(spoon, GOLD[0], GOLD[1], GOLD[2], hd=2, ld=2)
    for x, y in m:                                                                                        # the hollow of the spoon, brighter
        d = ((x + .5 - 22.4) / 3.4) ** 2 + ((y + .5 - 13.6) / 5) ** 2
        if d < 1 and sp.img.p[y][x] == col(GOLD[0]):
            sp.img.p[y][x] = col('#ffd24a')
    for x, y in m:                                                                                        # a red stripe down it
        if x == 25 and 11 <= y <= 21 and (x + 1, y + 1) in m:
            sp.img.p[y][x] = col('#c8342a')
            sp.img.p[y][x + 1] = col('#8a1c22')
    sp.blob([E(23.6, 25.6, 1.3, 1.3)], *STEEL)                                                            # the ring for the hook
    sp.outline(OUT)
    sp.img.put(23, 4, col(OUT))
    sp.img.put(23, 25, col(OUT))
    sp.onto(s)
    # a treble hook: the shank down from the ring, two bends to the sides and one toward us
    HOOK = [
        "...ss...",
        "...sS...",
        "s..sS..s",
        "sb.sS.bs",
        "s..sS..s",
        "s..sS..s",
        "ss.sS.ss",
        ".sssSss.",
        "..sSSs..",
        "...ss...",
    ]
    hk = layer()
    pal_ = {'s': col(STEEL[1]), 'S': col(STEEL[2]), 'b': col(STEEL[1])}
    for gy, row in enumerate(HOOK):
        for gx, ch in enumerate(row):
            if ch != '.':
                hk.img.put(20 + gx, 26 + gy, pal_[ch])
    hk.outline(OUT)
    hk.img.put(20, 28, col('#ffffff'))
    hk.img.put(27, 28, col('#ffffff'))
    hk.onto(s)
    glint = layer()
    glint.img.put(19, 11, col('#ffffff'))                                                                 # a glint on the gold
    glint.img.put(20, 10, col('#ffffff'))
    glint.img.put(19, 12, col('#fff8d0'))
    glint.onto(s)
    sparkle(s, 31, 8, hx('#ffffff'), hx('#ffd24a'))
    sparkle(s, 15, 20, hx('#fff6c8'), hx('#e0a820'))
    for x, y in ((34, 15), (13, 12), (32, 23), (16, 6)):
        s.put(x, y, '#ffe08a')
    for x, y in ((9, 13), (10, 10), (36, 21), (37, 18), (35, 29)):                                        # bubbles
        s.put(x, y, '#b8e6f4')
        s.put(x + 1, y - 1, '#7ab8d8')
    return s


# -------------------------------------------------------------------- rods
class Rod:
    """A rod laid diagonally from its butt at the bottom left up to its tip at the top right: points along
    it are given by how far up it (t, in pixels) and how far off its middle (w)."""

    def __init__(self, base=(5.5, 34.5), tip=(38.5, 4.5)):
        self.B = base
        self.L = math.hypot(tip[0] - base[0], tip[1] - base[1])
        self.d = ((tip[0] - base[0]) / self.L, (tip[1] - base[1]) / self.L)
        self.n = (-self.d[1], self.d[0])

    def pt(self, t, w=0.0):
        return (self.B[0] + self.d[0] * t + self.n[0] * w, self.B[1] + self.d[1] * t + self.n[1] * w)

    def quad(self, t0, t1, w0, w1=None):
        w1 = w0 if w1 is None else w1
        return [self.pt(t0, -w0), self.pt(t1, -w1), self.pt(t1, w1), self.pt(t0, w0)]

    def ipt(self, t, w=0.0):
        x, y = self.pt(t, w)
        return int(math.floor(x)), int(math.floor(y))

    def at(self, x, y):
        """Where a pixel's middle lies: (t, w)."""
        vx, vy = x + .5 - self.B[0], y + .5 - self.B[1]
        return vx * self.d[0] + vy * self.d[1], vx * self.n[0] + vy * self.n[1]


def _line_to(s, rod, t_tip, end, sag=1.6, c='#eef8ff'):
    """The fishing line from the rod's tip, sagging a little, down to `end`."""
    x0, y0 = rod.pt(t_tip)
    x1, y1 = end
    n = int(max(abs(x1 - x0), abs(y1 - y0))) + 1
    for k in range(n + 1):
        t = k / n
        s.put(round(x0 + (x1 - x0) * t + math.sin(t * math.pi) * sag), round(y0 + (y1 - y0) * t), c)


def _float(s, x, y, ring='#a9e1ee'):
    f = layer()
    f.img.rect(x, y, x + 1, y + 1, col('#e0483a'))
    f.img.put(x, y, col('#ff8a6a'))
    f.img.rect(x, y + 2, x + 1, y + 2, col('#ffffff'))
    f.img.put(x, y - 1, col('#e0483a'))
    f.outline(OUT)
    f.onto(s)
    for dx in (-3, -2, 3, 4):
        s.put(x + dx, y + 3, ring)
    for dx in (-5, 6):
        s.put(x + dx, y + 4, ring)


def _shore(s, top=30, grass=('#4f8a3a', '#6aa84a', '#3a6a2c')):
    """A grassy bank along the bottom, where the angler stands."""
    for x in range(48):
        y0 = top + round(math.sin(x * .35) * .8)
        s.rect(x, y0, x, 35, grass[0])
        s.put(x, y0, grass[1])
        if (x * 7) % 5 == 0:
            s.put(x, y0 - 1, grass[1])
            s.put(x, y0 + 2, grass[2])
        if (x * 3) % 7 == 0:
            s.put(x, 34, grass[2])


def wooden():
    s = scenes.water(3, 'pond')
    _shore(s, 31)
    rod = Rod((6.5, 34), (37.5, 4.5))
    WD = ('#8a5a30', '#b07a48', '#5a3820')
    sp = layer()
    sp.blob([rod.quad(9, rod.L - 2, 1.25, .9)], *WD)                                                      # a plain stick, whittled thinner
    sp.blob([rod.quad(0, 9, 1.8, 1.6)], '#d9b77a', '#f0d8a0', '#a8844a')                                   # its cork grip
    sp.blob([E(*rod.pt(.4), 1.8, 1.8)], *WD)                                                               # the butt end
    sp.outline(OUT)
    for t in (10.2, 11.4):                                                                                 # twine where the grip ends
        a, b = rod.ipt(t, -1.6), rod.ipt(t, 1.6)
        sp.img.line(a[0], a[1], b[0], b[1], col('#5a3820'))
    for t in (16, 23, 30):                                                                                 # knots in the wood
        x, y = rod.ipt(t, .3)
        sp.img.put(x, y, col(WD[2]))
    tx, ty = rod.ipt(rod.L - 1.5)
    sp.img.put(tx, ty, col('#e0483a'))
    sp.onto(s)
    # the line: wound round the stick near the grip, then off the tip and down into the pond
    _line_to(s, rod, rod.L - 1, (41.5, 22), 1.2)
    _float(s, 41, 22)
    return s


def _guides(sp, rod, ts, w, c):
    """Line guides: a small ring standing off the underside of the rod at each t (drawn before the outline)."""
    for t in ts:
        x, y = rod.ipt(t, w)
        sp.img.put(x, y, col(c))


def bamboo():
    s = scenes.water(8, 'pond')
    tint(s, '#c8e8a0', .18, 0, 13)                                                                        # a green morning
    for x0, top in ((1, 0), (4, 3), (44, 1)):                                                             # a bamboo grove on the near bank
        s.rect(x0, top, x0 + 1, 30, '#6a8a3a')
        s.rect(x0, top, x0, 30, '#8aaa4a')
        for y in range(top + 4, 30, 6):
            s.put(x0, y, '#3a5a2a')
            s.put(x0 + 1, y, '#3a5a2a')
            s.dots(((x0 + 2, y - 1), (x0 + 3, y - 2), (x0 + 4, y - 2)), '#5a8a3a')
    _shore(s, 31, ('#5a8a3a', '#7aaa4a', '#3a6a2c'))
    rod = Rod((5.5, 34.5), (38.5, 3.5))
    BB = ('#b4bc44', '#e0e682', '#76862a')                                                                 # yellow-green cane (lake.py's '#9a9a3a', lit)
    JOINTS = (14, 21, 28, 35)
    sp = layer()
    cane = sp.blob([rod.quad(8, rod.L - 2, 1.9, 1.2)] + [rod.quad(j - .2, j + 1.3, 2.3 - j * .02, 2.3 - j * .02) for j in JOINTS], *BB)   # a thick cane, swelling at each joint
    sp.blob([rod.quad(0, 8, 2.0, 2.0)], '#5a6a2a', '#7a8a3a', '#3a4a1a')                                   # its grip, wrapped in dark cord
    for x, y in cane:                                                                                      # the joints: a dark ring, a pale swell after it
        t, w = rod.at(x, y)
        for j in JOINTS:
            if j <= t < j + 1.1:
                sp.img.p[y][x] = col('#3f4a16')
            elif j + 1.1 <= t < j + 2.1 and w < .5:
                sp.img.p[y][x] = col('#f4f4b0')
    sp.blob([[rod.pt(22.4, -.5), rod.pt(24.4, -4.2), rod.pt(24.6, -9.6), rod.pt(20.6, -4.4)]], '#5aaa3a', '#9ae06a', '#2f6a22')   # a leaf at a joint
    sp.outline(OUT)
    for t in (2, 4, 6):                                                                                    # the cord's turns
        a, b = rod.ipt(t, -1.8), rod.ipt(t + 1, 1.8)
        sp.img.line(a[0], a[1], b[0], b[1], col('#3a4a1a'))
    tx, ty = rod.ipt(rod.L - 1.5)
    sp.img.put(tx, ty, col('#e0483a'))
    sp.onto(s)
    _line_to(s, rod, rod.L - 1, (42.5, 23), 1.0)
    _float(s, 42, 23)
    return s


def carbon():
    s = Img(48, 36)
    s.bands([(0, '#e8d8ee'), (4, '#d8d0ea'), (8, '#c4cce6'), (12, '#b0c4e0')])                            # a clear dawn, pale so the black rod stands out
    for x in range(48):                                                                                    # hills far off, blue in the mist
        hgt = int(2 + 1.6 * math.sin(x * .3 + 1) + math.sin(x * .13))
        s.rect(x, 13 - max(0, hgt), x, 13, '#8a9ac4')
    s.rect(0, 14, 47, 35, '#7aa4cc')
    for y0, c in ((18, '#6a96c2'), (24, '#5a88b8'), (30, '#4c7aac')):
        for y in range(y0, 36):
            for x in range(48):
                if y > y0 or (x + y) % 2 == 0:
                    s.put(x, y, c)
    r = lcg(77)
    for _ in range(14):
        x, y = int(next(r) * 44), 15 + int(next(r) * 20)
        s.rect(x, y, x + 2 + int(next(r) * 3), y, '#b8d4ec' if next(r) < .6 else '#3e6a9a')
    for y in range(14, 30, 2):                                                                             # the dawn's light on the water, under the hills
        w = 5 - (y - 14) // 4
        for x in range(12 - w, 13 + w):
            if (x + y // 2) % 3:
                s.put(x, y, '#c8dcf0')
    scenes.halo(s, 12, 12, 5, '#f4e4ee')
    s.disc(12, 12.4, 2.6, '#fff8ec')                                                                       # the sun just up
    for x in range(48):
        hgt = int(2 + 1.6 * math.sin(x * .3 + 1) + math.sin(x * .13))
        if 7 <= x <= 17:
            s.rect(x, 13 - max(0, hgt), x, 13, '#8a9ac4')
    rod = Rod((2.5, 30.5), (40.5, 4))
    C = ('#2a2e3e', '#6a7088', '#0e1016')
    sp = layer()
    sp.blob([rod.quad(12, rod.L - 2, 1.15, .75)], *C)                                                      # a slim black blank
    for t in (rod.L - 3.5, rod.L - 2.5, rod.L - 1.5):                                                      # (kept whole to its tip)
        x, y = rod.ipt(t)
        sp.img.put(x, y, col(C[0]))
    sp.blob([rod.quad(0, 5, 1.8, 1.7)], '#2a2e3e', '#4a5068', '#12141c')                                   # the butt
    sp.blob([E(*rod.pt(.3), 1.9, 1.9)], '#2a2e3e', '#4a5068', '#12141c')
    sp.blob([rod.quad(5, 8, 1.9, 1.9)], *STEEL)                                                            # the reel seat
    sp.blob([rod.quad(8, 12.5, 1.7, 1.4)], '#c03030', '#f06a5a', '#7a1a1a')                                # the red fore grip
    _guides(sp, rod, (18, 25, 32, 38), 1.9, STEEL[1])
    # the spinning reel hanging under the seat: a foot, a silver body with the line on its spool, a crank
    sp.blob([rod.quad(6, 7.2, 1, 3.6)], *STEEL)
    cx, cy = rod.pt(6.6, 5.4)
    sp.blob([E(cx, cy, 3.4, 2.7)], '#c0c8d8', '#eef2f8', '#5a637a', hd=1, ld=1)
    sp.blob([E(cx + 1.2, cy - .2, 1.6, 2.0)], '#2a2e3e', '#7ff0e0', '#12141c')                            # the spool, cyan line on it
    sp.blob([E(cx + 5.4, cy + .6, 1.2, 1.2)], '#c03030', '#f06a5a', '#7a1a1a')                             # the crank knob
    sp.outline(OUT)
    sp.img.line(int(cx + 2.6), int(cy), int(cx + 4.4), int(cy + .6), col(STEEL[1]))                       # the crank arm
    for x, y in [(x, y) for y in range(36) for x in range(48) if sp.img.p[y][x] == col(C[0])]:            # a sheen down the carbon
        t, w = rod.at(x, y)
        if -.9 < w < -.1 and int(t) % 6 in (0, 1, 2) and t < rod.L - 8:
            sp.img.p[y][x] = col('#8a90a8')
    tx, ty = rod.ipt(rod.L - 1.5)
    sp.img.put(tx, ty, col('#7ff0e0'))                                                                     # the cyan tip
    sp.onto(s)
    _line_to(s, rod, rod.L - 1, (44.5, 24), .8, '#ffffff')
    _float(s, 44, 24, '#b8d4ec')
    return s


def golden():
    s = Img(48, 36)
    s.bands([(0, '#2a1850'), (4, '#4a2068'), (8, '#8a3070'), (11, '#d0586a'), (13, '#f4a060')])          # sunset over the lake
    for x, y in ((3, 2), (14, 1), (30, 3), (44, 2), (22, 5), (36, 6)):
        s.put(x, y, '#f4e0ff')
    scenes.halo(s, 33, 14, 9, '#f8b070')
    s.disc(33, 14.5, 5, '#ffd27a')                                                                         # the sun going down
    s.disc(33, 14.5, 3.4, '#fff4c8')
    for x in range(48):                                                                                     # hills dark against it
        hgt = int(1.6 + 1.2 * math.sin(x * .4 + 2) + .8 * math.sin(x * .17))
        s.rect(x, 15 - max(0, hgt), x, 15, '#3a1a48')
    s.rect(0, 16, 47, 35, '#4a2a6a')
    for y0, c in ((20, '#3e2460'), (26, '#321e54'), (31, '#28184a')):
        for y in range(y0, 36):
            for x in range(48):
                if y > y0 or (x + y) % 2 == 0:
                    s.put(x, y, c)
    for y in range(16, 35, 2):                                                                              # the sun's golden path across the water
        w = 4.5 - (y - 16) / 6
        j = (0, 1, -1, 1, 0, -1, 1, 0, -1, 0)[(y // 2) % 10]
        c = '#ffd24a' if y < 22 else '#e0a820' if y < 28 else '#b07a20'
        s.rect(round(33 - w + j), y, round(33 + w + j), y, c)
        if y < 30:
            s.rect(round(33 - w / 2 - j), y + 1, round(33 + w / 2 - j), y + 1, blend(c, '#4a2a6a', .4))
    for x0, y0, n in ((12, 20, 5), (20, 24, 4), (6, 27, 6), (40, 31, 4)):                                 # gold on the ripples
        s.rect(x0, y0, x0 + n, y0, '#8a5a6a')
    rod = Rod((2.5, 30.5), (40.5, 4))
    G = GOLD
    sp = layer()
    sp.blob([rod.quad(11, rod.L - 2, 1.4, .85)], *G)                                                       # the gold blank
    sp.blob([E(*rod.pt(.6), 2.3, 2.3)], '#c8342a', '#ff7a6a', '#7a1a1a')                                   # a ruby in the butt cap
    sp.blob([rod.quad(1.6, 3, 2.1, 2.1)], *G)
    sp.blob([rod.quad(3, 9.5, 1.9, 1.7)], '#f4ead0', '#ffffff', '#c0a878')                                 # an ivory grip
    sp.blob([rod.quad(9.5, 11, 2.1, 2.1)], *G)                                                             # the gold collar
    for t in (17.5, 25.5):                                                                                 # gold bands, raised
        sp.blob([rod.quad(t, t + 1.2, 1.9, 1.9)], *G)
    _guides(sp, rod, (19, 27, 34, 39), 2.1, G[1])
    # a fancy round reel under the grip: gold, ringed, a sapphire at its hub and a crank with an ivory knob
    sp.blob([rod.quad(5.6, 6.8, 1, 3.4)], *G)
    cx, cy = rod.pt(6.2, 5.6)
    sp.blob([E(cx, cy, 3.6, 3.6)], G[0], G[1], G[2], hd=1, ld=1)
    sp.blob([E(cx, cy, 2.2, 2.2)], '#b07a10', '#7a5008', '#e0a820')
    sp.blob([E(cx, cy, 1.1, 1.1)], '#3f8cff', '#9fd0ff', '#1a4aa0')                                        # a sapphire hub
    sp.blob([E(cx + 5, cy - .8, 1.2, 1.2)], '#f4ead0', '#ffffff', '#c0a878')
    sp.outline(OUT)
    sp.img.line(int(cx + 2), int(cy - .4), int(cx + 3.8), int(cy - .8), col(G[1]))                        # the crank arm
    for x, y in [(x, y) for y in range(36) for x in range(48) if sp.img.p[y][x] in (col(G[0]), col(G[1]))]:   # the shine running along it
        t, w = rod.at(x, y)
        if 11 < t < rod.L - 2 and -.8 < w < 0:
            sp.img.p[y][x] = col('#ffffff' if int(t) % 6 in (0, 1) else '#fff8c0')
    for t in (4.6, 6.6, 8.6):                                                                              # gold wire wound round the ivory
        a, b = rod.ipt(t, -1.6), rod.ipt(t + .8, 1.6)
        sp.img.line(a[0], a[1], b[0], b[1], col(G[0]))
    tx, ty = rod.ipt(rod.L - 1.5)
    sp.img.put(tx, ty, col('#ffffff'))
    sp.onto(s)
    _line_to(s, rod, rod.L - 1, (44.5, 25), .8, '#fff4c8')
    _float(s, 44, 25, '#ffd24a')
    for t, w in ((21.5, -4.2), (36, -3.6)):
        x, y = rod.pt(t, w)
        sparkle(s, int(x), int(y), hx('#ffffff'), hx('#ffd24a'))
    sparkle(s, 39, 30, hx('#fff6c8'), hx('#e0a820'))
    for x, y in ((24, 10), (41, 12), (30, 2), (19, 30)):
        s.put(x, y, '#ffe08a')
    return s


# --------------------------------------------------------------- Sweetcorn
def _kernels(sp, m, phase=0):
    """Fill a mask with corn kernels: 2x2 cells in rows offset by one, each lit at its top left and
    shaded at its bottom right, the whole heap a shade darker along its lower right edge."""
    for x, y in m:
        u = x + (y // 2) % 2 + phase
        lx, ly = u % 2, y % 2
        c = CORN[1] if (lx, ly) == (0, 0) else CORN[2] if (lx, ly) == (1, 1) else CORN[0]
        if (x + 1, y + 1) not in m and c != CORN[1]:
            c = CORN[2]
        sp.img.p[y][x] = col(c)


def _kernel(s, x, y):
    """One loose kernel: two by two, outlined."""
    k = layer()
    k.img.put(x, y, col(CORN[1]))
    k.img.put(x + 1, y, col(CORN[0]))
    k.img.put(x, y + 1, col(CORN[0]))
    k.img.put(x + 1, y + 1, col(CORN[2]))
    k.outline(OUT)
    k.onto(s)


def corn():
    s = Img(48, 36)
    s.bands([(0, '#bfe6ee'), (3, '#9fd4e2'), (7, '#6ab8d0'), (12, '#58a8c4'), (18, '#4a9cb8')])           # the shallows by the shore
    for y in (6, 10, 14, 19):
        for x in range(48):
            if (x * 5 + y * 3) % 11 < 3:
                s.put(x, y, '#b8e6f2')                                                                     # ripples
    for x0, y0 in ((37, 12), (8, 16)):                                                                    # fish come to look, dark under the water
        s.disc(x0, y0, 2.6, '#3f88a6', ry=1.2)
        s.dots(((x0 + 3, y0 - 1), (x0 + 3, y0 + 1), (x0 + 4, y0 - 1), (x0 + 4, y0 + 1)), '#3f88a6')
    for x0, hgt in ((1, 26), (3, 20), (45, 24)):                                                          # reeds, a cattail on each
        for y in range(36 - hgt, 36):
            s.put(x0, y, '#4f7a3a' if y % 3 else '#6a9a4a')
        s.rect(x0, 36 - hgt - 3, x0 + 1, 36 - hgt, '#7a4a2a')
        s.put(x0, 36 - hgt - 3, '#a8784a')
    # the stone: a wide flat rock at the water's edge, moss along its top
    st = layer()
    m = st.blob([E(24, 34, 26, 10.5)], '#8a8e86', '#b4b8ae', '#5c6058', hd=1, ld=2)
    for x, y in m:
        edge = 25.6 + 1.2 * math.sin(x * .5) + .8 * math.sin(x * 1.3)
        if y < edge and x < 40:
            st.img.p[y][x] = col('#8ab84a' if (x - 1, y - 1) not in m else '#6a9a3a' if (x * 3 + y) % 5 else '#4f7a2e')
    for x, y in ((8, 31), (13, 33), (41, 30), (36, 34), (20, 34)):
        st.img.put(x, y, col('#6e726a'))                                                                  # pits in the stone
    st.outline(OUT)
    st.onto(s)
    for x in range(-2, 50, 3):                                                                            # the lake lapping at it
        s.put(x, 24 + (x % 2), '#d8f4fa')
    scenes.shadow(s, 23, 30, 10, '#5c6058')
    # the lid, peeled back and standing up behind the tin
    lid = layer()
    lid.blob([E(20.5, 11, 6.4, 4.4)], STEEL[0], STEEL[1], STEEL[2], hd=1, ld=1)
    lid.blob([E(20.5, 11, 4.6, 2.8)], '#a8b2c4', '#d8e0ec', '#7a849a')
    lid.outline(OUT)
    lid.onto(s)
    # the tin: steel, a green label with a cob on it, heaped with kernels
    sp = layer()
    L, R, T0, B0 = 15, 32, 17, 28
    body = {(x, y) for x in range(L, R + 1) for y in range(T0, B0 + 1)}
    body |= sp.mask([E(23.5 + .5, B0 + .5, 9.5, 2.0)])
    for x, y in body:
        u = (x - L) / (R - L)
        c = STEEL[1] if u < .12 else STEEL[0] if u < .7 else STEEL[2] if u > .86 else blend(STEEL[0], STEEL[2], .5)
        if 20 <= y <= 26:
            c = '#7ad06a' if u < .12 else '#3a9a3a' if u < .7 else '#1f6a2a' if u > .86 else '#2c7e32'
        sp.img.p[y][x] = col(c)
    for x in range(L, R + 1):
        sp.img.put(x, 20, col('#ffe68a'))
        sp.img.put(x, 26, col('#c8901a'))
    for x, y in ((21, 22), (22, 22), (21, 23), (22, 23), (21, 24), (22, 24)):                             # the cob on the label
        sp.img.put(x, y, col(CORN[0] if (x + y) % 2 else CORN[1]))
    for x, y in ((20, 23), (20, 24), (23, 23), (23, 24), (21, 25), (22, 25)):
        sp.img.put(x, y, col('#a8e88a'))                                                                  # its husk
    for x, y in ((25, 22), (27, 22), (29, 22), (26, 24), (28, 24)):                                       # loose kernels printed beside it
        sp.img.put(x, y, col(CORN[0]))
    sp.blob([E(24, T0, 9.6, 2.8)], STEEL[1], '#e8eef6', STEEL[2])                                         # the rim
    heap = sp.mask([E(24, T0 + .1, 8.4, 1.9), E(24, T0 - .6, 7.6, 4.4)])
    heap = {(x, y) for x, y in heap if y <= T0 + 1}
    _kernels(sp, heap)
    sp.outline(OUT)
    sp.onto(s)
    for x, y in ((13, 26), (34, 28), (37, 31), (10, 30), (30, 32)):                                       # a few spilled on the stone
        _kernel(s, x, y)
    sparkle(s, 40, 4, hx('#ffffff'), hx('#d8f6ff'))
    return s


# ------------------------------------------------- the winter event's goods
# Drawn as cards too: Hot Cocoa (basic) and Fury, Lucky Charm, Study Lamp (uncommon). Their colours
# follow their icons in icons.py (EVENT_ICONS: cocoa, fury, luck, study).
def cocoa():
    s = Img(48, 36)
    s.bands([(0, '#5a3226'), (14, '#522e22'), (26, '#4a2a20')])                                          # a warm wall
    for x in range(0, 48, 6):                                                                             # striped paper
        for y in range(0, 36):
            if (x + y) % 2 == 0:
                s.put(x, y, '#68392a')
    scenes.halo(s, 44, 20, 14, '#6a3a24')                                                                  # the fire's glow from the right
    scenes.halo(s, 44, 20, 9, '#8a4a26')
    # the window: a night of falling snow
    s.rect(2, 1, 22, 21, '#7a4a2a')
    for y in range(3, 20):
        for x in range(4, 21):
            s.put(x, y, blend('#18244e', '#3a5a9a', (y - 3) / 16))
    for x in range(4, 21):                                                                                 # snow on the ground, a pine
        top = 16 + round(math.sin(x * .7) * .8)
        s.rect(x, top, x, 19, '#dfe8f6')
    for i, y in enumerate(range(9, 17)):
        s.rect(16 - i // 2, y, 16 + i // 2, y, '#1e3a3a')
    r = lcg(91)
    for _ in range(16):
        s.put(4 + int(next(r) * 17), 3 + int(next(r) * 13), '#ffffff')
    s.rect(12, 3, 12, 19, '#7a4a2a')                                                                       # the cross of the frame
    s.rect(4, 11, 20, 11, '#7a4a2a')
    for x0, y0, dx, dy in ((4, 3, 1, 1), (20, 3, -1, 1), (4, 19, 1, -1), (20, 19, -1, -1), (13, 3, 1, 1), (11, 19, -1, -1)):
        s.dots(((x0, y0), (x0 + dx, y0), (x0, y0 + dy)), '#cfe6ff')                                     # frost in the corners
    s.rect(1, 21, 23, 22, '#a8784a')                                                                       # the sill
    s.rect(1, 21, 23, 21, '#c8975e')
    # the table
    WD = ('#8a5a30', '#b07a48', '#5a3820')
    s.rect(0, 29, 47, 35, WD[0])
    s.rect(0, 29, 47, 29, WD[1])
    for x0, y0, n in ((3, 32, 8), (30, 33, 10), (18, 34, 6), (38, 31, 6)):
        s.rect(x0, y0, x0 + n, y0, WD[2])
    scenes.shadow(s, 27, 31, 10, '#5a3820')
    # a gingerbread man lying by the mug
    g = layer()
    GB = ('#b8743a', '#e0a060', '#7a4a20')
    g.blob([E(9.5, 30.2, 5.2, 1.3), E(9.5, 30.8, 2.4, 2.6), E(8, 33.6, 1.3, 2.0), E(11, 33.6, 1.3, 2.0)], *GB)
    g.blob([E(9.5, 26.9, 2.3, 2.1)], *GB)
    g.outline(OUT)
    for x, y in ((8, 26), (10, 26), (9, 30), (9, 32)):
        g.img.put(x, y, col('#ffffff'))
    g.onto(s)
    # the mug: red, a white snowflake on it
    MUG = ('#d8262e', '#ff6a5a', '#8a1420')
    sp = layer()
    sp.blob([E(35, 22.5, 3.6, 4.2)], *MUG)                                                                 # the handle
    for x, y in sp.mask([E(35.2, 22.5, 1.6, 2.4)]):
        sp.img.p[y][x] = (0, 0, 0, 0)
    body = sp.blob([[(19, 15), (33, 15), (33, 28.5), (19, 28.5)], E(26, 28.5, 7, 1.6)], *MUG, hd=1, ld=2)
    for x, y in body:
        u = (x - 19) / 14
        if u > .78 and sp.img.p[y][x] == col(MUG[0]):
            sp.img.p[y][x] = col('#b01c26')
    for x, y in ((26, 18), (26, 19), (26, 20), (26, 21), (26, 22), (23, 20), (24, 20), (25, 20), (27, 20), (28, 20), (29, 20), (24, 18), (28, 18), (24, 22), (28, 22)):
        sp.img.put(x, y, col('#ffffff'))
    sp.blob([E(26, 15, 7.5, 2.2)], MUG[1], '#ffb0a0', MUG[2])                                              # the rim
    sp.blob([E(26, 15.2, 6.3, 1.4)], '#8a5a3a')                                                            # the cocoa
    cream = sp.blob([E(26, 13.6, 6, 2.4), E(25.5, 11.2, 4.3, 2.3), E(26.4, 9, 2.4, 1.8), E(27.6, 7.4, 1, 1.2)],
                    '#fff4e0', '#ffffff', '#e0cdb0')                                                       # whipped cream, a swirl on top
    for x, y in ((22, 12), (23, 13), (28, 11), (29, 12), (26, 10)):
        sp.img.put(x, y, col('#e0cdb0'))
    for x, y, c in ((21, 13, '#ffc8dc'), (22, 13, '#ffc8dc'), (30, 13, '#ffffff'), (31, 13, '#e6ecf8'),
                    (29, 9, '#ffc8dc'), (30, 9, '#ffc8dc'), (29, 10, '#f0a0c0'), (30, 10, '#f0a0c0'),
                    (23, 10, '#ffffff'), (23, 11, '#e6ecf8')):
        sp.img.put(x, y, col(c))                                                                           # marshmallows
    for x, y in ((24, 9), (25, 11), (27, 12), (28, 9)):
        sp.img.put(x, y, col('#8a5a3a'))                                                                   # chocolate drizzle
    sp.outline(OUT)
    sp.onto(s)
    for k, (x0, ph) in enumerate(((23, 0), (29, 2))):                                                      # steam curling up
        for y in range(0, 7 - k):
            x = x0 + round(math.sin((y + ph) * .9) * 1.3)
            s.put(x, y, '#e6ecf8' if y > 1 else '#b8c4dc')
    for x, y in ((41, 8), (44, 15), (39, 25)):
        s.put(x, y, '#ffb050')                                                                             # sparks from the fire
    return s


def _scale(pts, k, cx, cy):
    return [(cx + (x - cx) * k, cy + (y - cy) * k) for x, y in pts]


def fury():
    s = Img(48, 36)
    s.bands([(0, '#140a10'), (7, '#1c0e14'), (16, '#26111a'), (25, '#32141a')])                            # dark, reddening toward the fire
    r = lcg(55)
    for _ in range(5):                                                                                    # smoke drifting
        x0, y0, n = next(r) * 48, next(r) * 30, 10 + int(next(r) * 12)
        for i in range(n):
            x, y = int(x0 + i), int(y0 + math.sin(i * .5 + x0) * 2)
            if (x + y) % 2 == 0:
                s.put(x, y, '#3a2a34')
            s.put(x, y + 1, '#2e2028')
    for rr, c in ((17, '#3a1418'), (13, '#521a18'), (9, '#6e2418')):
        scenes.halo(s, 24, 21, rr, c)
    s.rect(0, 31, 47, 35, '#1e1014')                                                                       # the floor, lit under the bottle
    for x in range(48):
        k = max(0, 1 - abs(x - 24) / 16)
        s.put(x, 31, blend('#2a1418', '#f68a2c', k * .55))
        if (x + 1) % 2:
            s.put(x, 32, blend('#1e1014', '#e0402a', k * .35))
    # the flames bursting from its open neck
    fl = layer()
    outer = [(17.5, 10), (15, 6), (17.6, 6.6), (16.4, 1.6), (19.8, 4.4), (21.2, .2), (23.6, 3.6), (25.4, -1),
             (27.2, 3.4), (30, .8), (29.6, 5.6), (32.6, 4), (30.6, 10)]
    outer = _scale(outer, 1.25, 24, 10)
    fl.blob([outer], FIRE['r'], '#ff6a4a', FIRE['R'])
    fl.blob([_scale(outer, .72, 24, 10.5)], FIRE['n'])
    fl.blob([_scale(outer, .46, 24, 10.6)], FIRE['y'])
    fl.blob([E(24, 9, 1.4, 1.6)], FIRE['W'])
    fl.outline(OUT)
    fl.onto(s)
    # the potion: a round flask of glowing red-orange, a leather cord at its neck
    sp = layer()
    sp.blob([[(20.4, 8.6), (27.6, 8.6), (27.6, 10.6), (20.4, 10.6)]], '#9a5a64', '#e8b8c0', '#4a2030')       # the glass lip
    sp.blob([[(21.4, 10.4), (26.6, 10.4), (26.6, 17), (21.4, 17)]], '#7a3a46', '#d89aa4', '#4a2030')          # the neck
    body = sp.mask([E(24, 24.4, 9.2, 8)])
    for x, y in body:
        d = math.hypot((x + .5 - 22.6) / 8.6, (y + .5 - 24.6) / 7.4)
        c = FIRE['W'] if d < .2 else FIRE['y'] if d < .45 else FIRE['n'] if d < .72 else FIRE['r']
        if y < 18.5:
            c = '#7a3a46' if (x - 1, y - 1) in body else '#d89aa4'                                         # the glass above the potion
        elif (x + 1, y + 1) not in body or (x + 2, y + 1) not in body:
            c = FIRE['R']
        sp.img.p[y][x] = col(c)
    for x in range(15, 34):
        if (x, 18) in body:
            sp.img.p[18][x] = col('#ffb050')                                                              # the potion's surface
    for x, y in ((17, 21), (17, 22), (17, 23), (18, 20), (19, 19)):
        if (x, y) in body:
            sp.img.p[y][x] = col('#ffffff')                                                               # a glint on the glass
    for x, y in ((26, 27), (28, 23), (22, 29), (25, 21)):
        sp.img.p[y][x] = col('#fff6c8')                                                                   # bubbles
    sp.outline(OUT)
    for y in range(11, 17):
        sp.img.put(22, y, col('#f0c8cc'))                                                                 # a shine down the neck
    for x in range(21, 27):                                                                                # the cord, tied twice
        sp.img.put(x, 14, col('#7a4a2a'))
        sp.img.put(x, 15, col('#5a3420'))
    sp.img.put(20, 15, col('#7a4a2a'))
    sp.img.put(19, 16, col('#7a4a2a'))
    sp.onto(s)
    for x, y, k in ((11, 6, 'y'), (36, 9, 'n'), (8, 14, 'n'), (39, 16, 'y'), (13, 2, 'r'), (35, 2, 'y'), (41, 24, 'r'), (6, 22, 'r')):
        s.put(x, y, FIRE[k])                                                                               # embers
    sparkle(s, 38, 5, hx('#fff6c8'), FIRE['n'])
    sparkle(s, 9, 10, hx('#fff6c8'), FIRE['r'])
    return s


def _coin(s, x, y, flat=True):
    c = layer()
    if flat:                                                                                               # its face, and its edge under it
        face = c.blob([E(x, y, 2.6, 1.7)], '#ffd24a', '#fff6c8', '#e89a2c')
        for px_, py_ in c.mask([E(x, y + 1, 2.6, 1.7)]) - face:
            c.img.p[py_][px_] = col('#b8701a')
    else:
        c.blob([E(x, y, 3, 3)], '#ffd24a', '#fff6c8', '#e89a2c')
        c.blob([E(x, y, 1.6, 1.6)], '#f0b030', '#e89a2c', '#fff6c8')
    c.outline(OUT)
    c.onto(s)


def luck():
    s = Img(48, 36)
    s.bands([(0, '#0e2620'), (8, '#123026'), (18, '#163a2c'), (27, '#1a4432')])                           # green velvet
    for rr, c in ((16, '#1c4a36'), (12, '#235a40'), (8, '#2a6a4a')):
        scenes.halo(s, 24, 15, rr, c)
    for y in range(0, 4):                                                                                  # the chain it hangs from
        s.put(24, y, GOLD[1] if y % 2 else GOLD[2])
    # the coins it brings, heaped below
    for x, y in ((5, 30), (9, 32), (15, 33), (4, 34.5), (33, 33), (43, 31), (21, 34.5), (27, 34.5), (45, 34.5), (12, 35)):
        _coin(s, x, y)
    for i in range(4):                                                                                     # a stack
        _coin(s, 38, 28 - i * 1.6)
    _coin(s, 10, 26, flat=False)                                                                           # one stood on its edge
    # the charm: a four-leaf clover set in gold, on a gold loop
    sp = layer()
    sp.blob([E(24, 5, 1.8, 1.8)], *GOLD)
    for x, y in sp.mask([E(24, 5, .8, .8)]):
        sp.img.p[y][x] = (0, 0, 0, 0)
    sp.blob([[(24.8, 17), (26.6, 22), (29.4, 25.8), (28.6, 26.6), (25.4, 22.6), (23.6, 17)]], *GOLD)      # the stem
    sp.outline(OUT)
    sp.onto(s)
    cx, cy = 24, 15.5
    for deg in (225, 315, 135, 45):                                                                        # the leaves, each a heart rimmed in gold
        a = math.radians(deg)
        dx, dy = math.cos(a), math.sin(a)
        nx, ny = -dy, dx
        lobes = [E(cx + dx * 5 + nx * 1.9 * k, cy + dy * 5 + ny * 1.9 * k, 2.7, 2.7) for k in (-1, 1)]
        tri = [(cx + dx * .2, cy + dy * .2), (cx + dx * 5.2 + nx * 3.9, cy + dy * 5.2 + ny * 3.9),
               (cx + dx * 5.2 - nx * 3.9, cy + dy * 5.2 - ny * 3.9)]
        lf = layer()
        m = lf.blob(lobes + [tri], '#4ac05a', '#c8ffb0', '#2f8a3a')
        notch = lf.mask([E(cx + dx * 7.7, cy + dy * 7.7, 1.2, 1.2)])                                       # the dip at a heart's top
        lf.erase([E(cx + dx * 7.7, cy + dy * 7.7, 1.2, 1.2)])
        m -= notch
        for x, y in m:                                                                                     # gold round its outer edge only
            ox, oy = x + .5 - cx, y + .5 - cy
            if math.hypot(ox, oy) > 5.2 and any(q not in m for q in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1))):
                lf.img.p[y][x] = col(GOLD[1] if oy < 0 and ox < 2 else GOLD[0] if oy < 0 or ox < 0 else GOLD[2])
        for t in (1.5, 2.5, 3.5, 4.5):                                                                     # its vein
            x, y = int(cx + dx * t), int(cy + dy * t)
            if (x, y) in m:
                lf.img.p[y][x] = col('#2f8a3a')
        lf.outline(OUT)
        lf.onto(s)
    sp = layer()
    sp.blob([E(cx, cy, 1.4, 1.4)], '#e0a820', '#fff1a0', '#9a6a10')                                       # a gold boss at the heart
    sp.outline(OUT)
    sp.onto(s)
    for x, y in ((23, 1), (25, 2)):
        s.put(x, y, OUT)
    sparkle(s, 15, 8, hx('#ffffff'), hx('#c8ffb0'))
    sparkle(s, 34, 6, hx('#ffffff'), hx('#ffd24a'))
    sparkle(s, 33, 22, hx('#fff6c8'), hx('#ffd24a'))
    for x, y in ((12, 17), (37, 14), (18, 24), (6, 5), (42, 9)):
        s.put(x, y, '#c8ffb0')
    return s


def study():
    s = Img(48, 36)
    s.bands([(0, '#0e1228'), (10, '#141a34'), (20, '#1a2240')])                                            # a room at night
    s.rect(3, 2, 17, 17, '#2a2a44')                                                                        # the window, moon and stars
    for y in range(4, 16):
        for x in range(5, 16):
            s.put(x, y, blend('#0c1638', '#1e3264', (y - 4) / 12))
    s.disc(12, 7.5, 2.2, '#f4f0d8')
    s.disc(13, 7, 1.6, blend('#0c1638', '#1e3264', .25))
    for x, y in ((6, 5), (8, 11), (14, 13), (7, 14), (15, 10)):
        s.put(x, y, '#cfe6ff')
    s.rect(10, 4, 10, 15, '#2a2a44')
    s.rect(5, 10, 15, 10, '#2a2a44')
    for rr, c in ((22, '#262a44'), (17, '#3a3448'), (12, '#5a4636'), (7, '#7a5a34')):                      # the lamp's warm light
        scenes.halo(s, 34, 14, rr, c)
    # the desk
    s.rect(0, 28, 47, 35, '#3a2418')
    for x in range(48):
        k = max(0, 1 - abs(x - 32) / 22)
        s.put(x, 28, blend('#5a3a24', '#c8964a', k))
        for y in range(29, 36):
            if (x + y) % 2 == 0:
                s.put(x, y, blend('#3a2418', '#7a5030', k * .8))
    # the lamp: a brass oil lamp, its glass chimney lit
    B = ('#c8962a', '#f0d070', '#7a5418')
    lp = layer()
    lp.blob([E(35, 29, 6, 1.6)], *B)                                                                       # the foot
    lp.blob([[(33.4, 25), (36.6, 25), (37.4, 28.6), (32.6, 28.6)]], *B)                                     # the stem
    lp.blob([E(35, 23, 5.4, 3.2)], *B, hd=1, ld=2)                                                         # the oil font
    lp.blob([[(31.6, 19), (38.4, 19), (38.4, 20.8), (31.6, 20.8)]], *B)                                     # the burner collar
    lp.blob([E(35, 14.4, 3.8, 5)], '#fff1a0', '#ffffff', '#f0c050')                                         # the glass chimney, glowing
    lp.blob([[(33.2, 6.4), (36.8, 6.4), (36.8, 9.6), (33.2, 9.6)]], '#f0d878', '#ffffff', '#d8b050')
    lp.blob([E(35, 15, 1.4, 2.6)], '#ffd24a')                                                               # the flame
    lp.blob([E(35, 15.6, .7, 1.4)], '#ffffff')
    lp.blob([[(39, 23), (42, 22), (42.4, 25), (39, 24.6)]], *B)                                              # a ring to carry it by
    for x, y in lp.mask([E(41.2, 23.6, .5, .6)]):
        lp.img.p[y][x] = (0, 0, 0, 0)
    lp.outline(OUT)
    for x in range(32, 38):
        lp.img.put(x, 21, col('#7a5418'))
    lp.onto(s)
    # the open book in front of it, its pages lit
    bk = layer()
    bk.blob([[(3, 27), (16, 25), (29, 27), (29, 33.6), (16, 32), (3, 33.6)]], '#7a1a22', '#a82a32', '#4a0e16')   # the cover
    lpg = bk.mask([[(4, 25.8), (15.6, 24), (15.6, 31.2), (4, 32.6)]])
    rpg = bk.mask([[(16.4, 24), (28, 25.8), (28, 32.6), (16.4, 31.2)]])
    for x, y in lpg | rpg:
        u = abs(x + .5 - 16)
        c = '#f4ead0' if u > 2.5 else '#d8c8a8' if u > 1 else '#b8a888'
        if x > 16:
            c = '#fff6e0' if u > 2.5 else c                                                                # the page nearer the lamp, brighter
        bk.img.p[y][x] = col(c)
    for row in range(4):                                                                                   # lines of writing
        for x in range(5, 15):
            y = round(26.4 + row * 1.6 - (x - 4) * .15) + 1
            if (x, y) in lpg and (x * 3 + row) % 7:
                bk.img.p[y][x] = col('#8a7a68')
        for x in range(18, 28):
            y = round(25.4 + row * 1.6 + (x - 17) * .15) + 1
            if (x, y) in rpg and (x * 5 + row) % 7:
                bk.img.p[y][x] = col('#8a7a68')
    bk.outline(OUT)
    bk.onto(s)
    for x, y in ((28, 11), (41, 13), (35, 4)):
        s.put(x, y, '#ffe08a')
    sparkle(s, 43, 8, hx('#fff6c8'), hx('#ffd24a'))
    return s


def compass():
    """The Gift Compass: a brass compass open in the snow at night, its needle on a present lying off to the right."""
    s = Img(48, 36)
    s.bands([(0, '#0c1430'), (9, '#122044'), (18, '#183056')])                                             # a winter night
    for x, y in ((4, 3), (13, 6), (30, 2), (44, 5), (38, 11), (7, 12), (19, 1)):
        s.put(x, y, '#cfe6ff')
    for x in range(48):                                                                                   # snow, in soft drifts
        top = 26 + round(1.6 * math.sin(x * .27) + math.sin(x * .61 + 1))
        for y in range(top, 36):
            s.put(x, y, '#eef6ff' if y == top else blend('#dce8f6', '#b8c8e0', (y - top) / 10))
    # the present it points at
    g = layer()
    g.blob([[(37, 21), (45, 21), (45, 28), (37, 28)]], '#d8262e', '#ff6a6a', '#8a1a20')
    g.blob([[(40.4, 21), (41.6, 21), (41.6, 28), (40.4, 28)]], *GOLD)
    g.blob([[(37, 23.6), (45, 23.6), (45, 24.6), (37, 24.6)]], *GOLD)
    g.blob([E(39.6, 19.6, 1.5, 1.1), E(42.4, 19.6, 1.5, 1.1)], *GOLD)
    g.outline(OUT)
    g.onto(s)
    # the compass: a brass case, its lid hinged open behind, a cream face with a red-and-white needle
    B = ('#c8962a', '#f0d070', '#7a5418')
    lid = layer()
    lid.blob([E(20, 7.5, 9.5, 5)], *B)
    lid.blob([E(20, 7.5, 7.6, 3.6)], '#2a3a5a', '#3a4e74', '#1a2440')                                     # the lid's inside, a little mirror
    lid.outline(OUT)
    lid.onto(s)
    c = layer()
    c.blob([E(20, 21, 11, 9.6)], *B, hd=1, ld=2)
    c.blob([E(20, 20.6, 8.6, 7.4)], '#f4ead0', '#fffaf0', '#d8c8a8')
    c.outline(OUT)
    c.onto(s)
    cx, cy = 20, 20.6
    for (dx, dy) in ((0, -6.4), (0, 6.4), (-7.4, 0), (7.4, 0)):                                            # its four marks
        s.put(round(cx + dx), round(cy + dy), '#5a4636')
    a = math.atan2(24.5 - cy, 41 - cx)                                                                     # (to the present)
    ux, uy = math.cos(a), math.sin(a)
    nx, ny = -uy, ux
    n = layer()
    n.blob([[(cx + ux * 7.6, cy + uy * 7.6), (cx + nx * 2.4, cy + ny * 2.4), (cx - nx * 2.4, cy - ny * 2.4)]], '#d8262e', '#ff6a6a', '#8a1a20')
    n.blob([[(cx - ux * 6.4, cy - uy * 6.4), (cx + nx * 2.2, cy + ny * 2.2), (cx - nx * 2.2, cy - ny * 2.2)]], '#7a8aa4', '#c8d4e8', '#4a566e')
    n.outline(OUT)
    n.onto(s)
    s.disc(cx, cy, 1, '#7a5418')
    s.put(round(cx), round(cy), '#f0d070')
    sparkle(s, 44, 15, hx('#ffffff'), hx('#ffd24a'))
    sparkle(s, 6, 20, hx('#fff6c8'), hx('#ffd24a'))
    for x, y in ((34, 18), (46, 26), (31, 9)):
        s.put(x, y, '#ffe08a')
    return s


SILVER = ('#b8c4d8', '#f4f8ff', '#6a7896')      # icons.py bait-minnow


def minnow():
    """Silver Minnow (superior): a live little fish on the hook, its silver catching the light in clear green
    water, a shoal of its kind further off and the shadow of something big below (bigger catches)."""
    s = Img(48, 36)
    s.bands([(0, '#3a8a9a'), (7, '#2f7a8c'), (14, '#276a7e'), (22, '#1f5a70'), (29, '#184a60')])
    for x in range(-14, 48, 6):                                                                           # light from above
        for y in range(0, 26):
            xx = x + y // 3
            if 0 <= xx < 48 and (xx + y) % 2 == 0:
                s.put(xx, y, blend(s.p[y][xx], '#c8f0f0', .16 - y * .005))
    big = layer()                                                                                         # something big below, a shadow
    big.blob([E(30, 32, 14, 3.2), "40,31 47,28 47,35"], '#123a50')
    big.onto(s)
    for x0, y0 in ((5, 6), (9, 4), (7, 9), (40, 6), (43, 9)):                                             # a shoal, far off
        s.dots(((x0, y0), (x0 + 1, y0), (x0 + 2, y0)), '#5aa0b0')
        s.put(x0 + 3, y0 - 1, '#5aa0b0')
        s.put(x0 + 3, y0 + 1, '#5aa0b0')
    for y in range(0, 13):
        s.put(17, y, '#e0f6ff' if y % 2 else '#a8d0e0')                                                   # the line, down to the hook
    f = layer()
    body = ["12.5,17 16,13.6 22,12.4 29,12.8 34,14.6 36.4,16.8 34,19.2 29,21 22,21.4 16,20.4"]
    m = f.blob(body, SILVER[0], SILVER[1], SILVER[2], hd=2, ld=2)
    for x, y in m:                                                                                        # its back dark, a line of light down its side
        if y <= 14 or (y == 15 and 18 < x < 33):
            f.img.p[y][x] = col('#5a7aa0')
        if y == 17 and 16 < x < 34 and x % 2 == 0:
            f.img.p[y][x] = col('#ffffff')
    f.blob(["35,16.8 41.6,12.4 40,16.8 41.6,21.2"], '#9aa8c4', '#e0e8f8', '#5a6884')                     # the tail, forked
    f.blob(["23,12.8 27,9.8 29,12.8"], '#8a9ab8', '#c8d4e8')                                              # the fin on its back
    f.blob(["22,20.8 25,23.6 27,21"], '#8a9ab8', '#c8d4e8')                                               # and below
    f.outline(OUT)
    f.onto(s)
    hk = layer()                                                                                          # the hook through its lip
    for x, y in ((17, 13), (17, 14), (16, 15), (15, 16)):
        hk.img.put(x, y, col(STEEL[1]))
    for x, y in ((13, 17), (12, 18), (12, 19), (13, 20), (14, 20), (15, 19)):
        hk.img.put(x, y, col(STEEL[1]))
    hk.img.put(15, 18, col(STEEL[0]))
    hk.outline(OUT)
    hk.onto(s)
    for x, y in ((19, 15), (20, 15), (19, 16), (20, 16)):                                                 # the eye, behind the hook, on silver
        s.put(x, y, '#1d1a2a')
    s.put(19, 15, '#ffffff')
    for x, y in ((18, 14), (21, 14), (18, 17), (21, 17), (19, 17), (20, 17)):
        s.put(x, y, SILVER[1])
    for x, y, r in ((38, 8, 1), (40, 4, 1.4), (11, 26, 1)):                                              # bubbles
        s.disc(x, y, r, '#a8e0f0')
        s.put(round(x - r / 2), round(y - r / 2), '#ffffff')
    sparkle(s, 28, 9, hx('#ffffff'), hx('#c8f0ff'))
    sparkle(s, 33, 24, hx('#ffffff'), hx('#c8f0ff'))
    return s


CARDS = {'gear-worms': worms, 'gear-corn': corn, 'gear-shrimp': shrimp, 'gear-lure': lure, 'gear-minnow': minnow,
         'gear-wooden': wooden, 'gear-bamboo': bamboo, 'gear-carbon': carbon, 'gear-golden': golden,
         'gear-cocoa': cocoa, 'gear-fury': fury, 'gear-luck': luck, 'gear-study': study, 'gear-compass': compass}


def main():
    root = os.path.normpath(os.path.join(HERE, '..', '..'))
    pics = []
    import river_gear                               # (the River's: drawn in a file of their own)
    import mine_gear                                # (and the mine's)
    import minedeepkit                              # (and the deep floors' items)
    import pickaxes                                 # (and the tool shed's pickaxes)
    import river_rods                               # (and the rods built beyond the Leaping Salmon Rod, with their parts)
    every = {**CARDS, **river_gear.CARDS, **river_rods.CARDS, **mine_gear.CARDS, **minedeepkit.CARDS, **pickaxes.CARDS}   # (the Swift Boots: a card, relics.py)
    for cid, fn in every.items():
        img = fn()
        if (img.w, img.h) != (48, 36) or not img.opaque():
            sys.exit(f'{cid}: picture must be 48x36 and fully opaque')
        img.save(os.path.join(root, 'assets', 'art', f'{cid}.png'))
        pics.append(img)
    out = os.path.join(root, 'build', 'preview', 'gear.png')
    sheet(pics, 4, labels=[c[5:] for c in every]).save(out, 5)
    print(f'wrote {len(pics)} pictures to assets/art/gear-*.png, preview {out}')


if __name__ == '__main__':
    main()
