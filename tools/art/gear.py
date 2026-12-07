#!/usr/bin/env python3
"""Fishing gear bought at the Lake's shop: three baits and four rods, a card picture each.

    python3 tools/art/gear.py          # writes assets/art/gear-*.png and build/preview/gear.png

    baits  Worms (common), Shrimp (uncommon), Golden Lure (rare)
    rods   Wooden (common), Bamboo (uncommon), Carbon (rare), Golden (superior)

The colours follow the rods at the pier's end (lake.py, RODS) and the bait icons (icons.py, bait-*).
Drawn like the equipment cards (items.py): Sprites shaded from the upper left and outlined, on a backdrop.
The rarer, the grander: the worms sit in a tin in the dirt, the lure glints in the deep; the wooden rod
hangs over a pond by day, the golden one over a lake at sunset.
"""
import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)

import scenes                                   # noqa: E402
from px import Img, blend, col, hx, lcg, sheet, sparkle  # noqa: E402
from sprite import E, Sprite                    # noqa: E402

OUT = '#1a1020'
STEEL = ('#8a95ab', '#c0c8d8', '#5a637a')      # the tin and the hooks (lake.py's STEEL_L for the light)
WORM = ('#e88aa0', '#ffc0cc', '#b85a74')        # icons.py bait-worms
SHRIMP = ('#f07a4a', '#ffd0b0', '#b84a2a')      # icons.py bait-shrimp, with the light 'a' between
GOLD = ('#e0a820', '#fff1a0', '#9a6a10')        # icons.py bait-lure / lake.py golden rod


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


CARDS = {'gear-worms': worms, 'gear-shrimp': shrimp, 'gear-lure': lure,
         'gear-wooden': wooden, 'gear-bamboo': bamboo, 'gear-carbon': carbon, 'gear-golden': golden}


def main():
    root = os.path.normpath(os.path.join(HERE, '..', '..'))
    pics = []
    for cid, fn in CARDS.items():
        img = fn()
        if (img.w, img.h) != (48, 36) or not img.opaque():
            sys.exit(f'{cid}: picture must be 48x36 and fully opaque')
        img.save(os.path.join(root, 'assets', 'art', f'{cid}.png'))
        pics.append(img)
    out = os.path.join(root, 'build', 'preview', 'gear.png')
    sheet(pics, 4, labels=[c[5:] for c in CARDS]).save(out, 5)
    print(f'wrote {len(pics)} pictures to assets/art/gear-*.png, preview {out}')


if __name__ == '__main__':
    main()
