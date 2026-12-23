"""The mine's supplies drawn as cards (assets/art/gear-*.png), like gear.py: Sprites shaded from the upper left and
outlined, on a backdrop; here the backdrop is the mine itself, a wall of dark stones over a trodden floor.

    support   a timber prop holding up a tunnel's mouth: two posts, a beam with sawn ends, knee braces, iron cleats
    lantern   a miner's oil lantern hung on an iron spike in the rock, lit, its warm light on the stones round it
    rail      a short piece of track lying on the floor: two iron rails on four sleepers, spikes beside it
    dynamite  a bundle of red sticks tied with cord, the fuse lit and sparking

Their colours are the in-mine pictures' (minekit.py: kit-*, put-*, rail-*): the timber, the lantern's steel and flame,
the track's gravel and iron, the dynamite's paper.

    python3 tools/art/gear.py          # draws these with the Lake's gear
"""
import math

import scenes
from gear import OUT, layer
from px import FIRE, Img, blend, col, hx, lcg, sparkle
from sprite import E
from world import STEEL, STEEL_D, STEEL_L, WOOD, WOOD_D, WOOD_DD, WOOD_L

END, END_L, END_D = '#c99a5e', '#e3bf86', '#8a6236'              # a log's sawn end (minekit's)
BED, BED_L, BED_D = '#8d8796', '#aaa4b2', '#6a6474'              # the track's gravel (minekit's)
LIT, LIT_L, LIT_W = '#ffb43a', '#ffd24a', '#fff6c8'              # a lantern's flame (minekit's)
RED, RED_L, RED_D = '#c8382a', '#f0704a', '#8a2424'              # dynamite's paper (minekit's)
CORD, CORD_L = '#5a3820', '#bd8650'
ROCKS = ('#2a2636', '#36304a', '#433c58', '#504868')             # the wall's stones, dark to light
CRACK = '#16121e'
FLOOR = ('#2e241e', '#3e3128', '#4a3c32', '#5a4a3e')             # the trodden floor, dark to light (mine.py's)


def _hash(x, y, s=0):
    return ((x * 73856093) ^ (y * 19349663) ^ (s * 83492791)) & 1023


# ------------------------------------------------------------------ the mine behind
def cave(seed, floor=27, glow=None):
    """A wall of fitted stones (as the mine's rock: each stone lit at its upper left, dark cracks between) over a
    trodden floor from row `floor`. glow = (x, y, r, k): a warm light at (x, y) reaching r, k its strength."""
    s = Img(48, 36)
    r = lcg(seed)
    pts = []
    for gy in range(-1, 5):                                    # one seed point a cell of a jittered grid: even stones
        for gx in range(-1, 6):
            pts.append((gx * 10 + 2 + next(r) * 8, gy * 8 + 1 + next(r) * 7, next(r)))
    for y in range(36):
        for x in range(48):
            if y >= floor:
                continue
            best = sorted(((math.hypot((x + .5 - px_) * .9, y + .5 - py_), px_, py_, t) for px_, py_, t in pts))[:2]
            (d1, px_, py_, t), (d2, *_) = best
            if d2 - d1 < 1.0:
                s.put(x, y, CRACK)
                continue
            lit = (px_ - (x + .5)) + (py_ - (y + .5))          # towards the stone's upper left
            k = 1 + (1 if t > .66 else 0) - (1 if t < .2 else 0)
            if d2 - d1 < 2.0 and lit < 0:
                k -= 1                                         # its lower right rim, in shade
            elif d2 - d1 < 2.0 and lit > 0:
                k += 1                                         # its upper left rim, catching the light
            s.put(x, y, ROCKS[max(0, min(3, k))])
            if _hash(x, y, seed) < 14:
                s.put(x, y, ROCKS[max(0, k - 1)])              # pits in the stone
    for x in range(48):                                        # the floor: trodden earth, pebbles in it
        for y in range(floor, 36):
            h = _hash(x, y, seed + 1)
            c = FLOOR[2] if y == floor else FLOOR[1]
            if h < 200:
                c = FLOOR[0]
            elif h > 940:
                c = FLOOR[3]
            s.put(x, y, c)
        s.put(x, floor - 1, blend(s.p[floor - 1][x], '#000000', .35))   # the wall's foot, in shadow
    for _ in range(7):
        x, y = int(next(r) * 46), floor + 2 + int(next(r) * (34 - floor))
        s.dots(((x, y), (x + 1, y)), '#6a6474')
        s.put(x, y - 1, '#8d8796')
    if glow:
        gx, gy, gr, gk = glow
        for y in range(36):
            for x in range(48):
                d = math.hypot(x + .5 - gx, y + .5 - gy) / gr
                if d < 1:
                    k = gk * (1 - d) ** 1.3
                    if (x + y) % 2 and d > .7:
                        k *= .5                                # dithered to its edge
                    s.p[y][x] = col(blend(s.p[y][x], '#ffa040', k))
    return s


def darken(s, k, y0=0, y1=35):
    for y in range(y0, y1 + 1):
        for x in range(48):
            s.p[y][x] = col(blend(s.p[y][x], '#08060c', k))


# ------------------------------------------------------------------ timber
def _log_v(sp, x0, y0, y1, w=5):
    """An upright log: lit on its left, in shade on its right, bark marks down it."""
    for y in range(y0, y1 + 1):
        for x in range(x0, x0 + w):
            k = x - x0
            c = WOOD_L if k == 0 else WOOD_D if k == w - 1 else WOOD
            if 0 < k < w - 1 and _hash(x, y // 4, 3) < 220:
                c = WOOD_D                                     # the grain, in streaks down it
            sp.img.put(x, y, col(c))
    for y in range(y0 + 4, y1 - 2, 9):                         # a knot or two
        sp.img.put(x0 + 2, y, col(WOOD_DD))
        sp.img.put(x0 + 2, y - 1, col(WOOD_L))


def _log_h(sp, x0, x1, y0, h=5):
    """A log lying across: its top lit, its underside dark, sawn ends showing their rings."""
    for x in range(x0, x1 + 1):
        for y in range(y0, y0 + h):
            k = y - y0
            c = WOOD_L if k == 0 else WOOD_D if k == h - 1 else WOOD
            if 0 < k < h - 1 and _hash(x // 4, y, 5) < 200:
                c = WOOD_D                                     # the grain, in streaks along it
            sp.img.put(x, y, col(c))
    for xe in (x0, x1):                                        # the sawn ends: pale, a ring, a dark heart
        for y in range(y0, y0 + h):
            sp.img.put(xe, y, col(END_L if y == y0 else END_D if y == y0 + h - 1 else END))
    for xe, d in ((x0, 1), (x1, -1)):
        sp.img.put(xe, y0 + h // 2, col(END_D))


def support():
    s = cave(1203, 28, glow=(40, 6, 26, .22))
    # the tunnel going in behind the frame: dark, darker further in, a glimpse of the next prop deep inside
    for y in range(6, 28):
        for x in range(11, 37):
            d = min(x - 11, 36 - x, y - 6) / 8
            s.put(x, y, blend('#06050a', '#1c1826', max(0, 1 - d)))
    for y in range(14, 28):                                    # the next prop in, small and dim
        s.put(18, y, '#2a1e16')
        s.put(29, y, '#2a1e16')
    s.rect(17, 13, 30, 14, '#33251a')
    s.rect(17, 13, 30, 13, '#45321f')
    for y in range(24, 28):                                    # the floor going in, catching a little light
        for x in range(14 + (27 - y), 34 - (27 - y)):
            s.put(x, y, blend('#06050a', FLOOR[1], (y - 23) / 6))
    scenes.shadow(s, 24, 34, 18, FLOOR[0])
    # the frame: knee braces first (under the posts and beam), then the posts and beam
    br = layer()
    for i in range(10):
        for d, c in ((0, WOOD_L), (1, WOOD), (2, WOOD_D)):
            br.img.put(11 + i, 18 - i + d, col(c))
            br.img.put(36 - i, 18 - i + d, col((WOOD, WOOD_D, WOOD_DD)[d]))
    br.outline(OUT)
    br.onto(s)
    sp = layer()
    _log_v(sp, 7, 8, 32)
    _log_v(sp, 36, 8, 32)
    _log_h(sp, 3, 44, 4, 5)
    for x0 in (5, 34):                                         # flat stones under the posts
        sp.blob([E(x0 + 4.5, 33.6, 5.2, 1.9)], BED, BED_L, BED_D)
    for x0 in (17, 29):                                        # a lagging plank on the beam, to hold the roof
        for x in range(x0, x0 + 3):
            sp.img.put(x, 3, col(WOOD_L if x == x0 else WOOD_D))
    sp.outline(OUT)
    for x, y in ((8, 9), (11, 9), (37, 9), (40, 9)):           # iron cleats over the joints, nailed
        sp.img.put(x, y, col(STEEL_L))
        sp.img.put(x + 1, y, col(STEEL))
    for y in (10, 11):
        for x in (8, 9, 10, 11, 37, 38, 39, 40):
            sp.img.put(x, y, col(STEEL if y == 10 else STEEL_D))
    for x in (9, 38):
        sp.img.put(x, 10, col('#c8d0e0'))
    sp.onto(s)
    for x, y in ((2, 30), (45, 31), (44, 24)):                 # a few stones fallen from the roof
        s.dots(((x, y), (x + 1, y)), BED_D)
        s.put(x, y - 1, BED)
    return s


# ------------------------------------------------------------------ the lantern
def lantern():
    s = cave(4411, 31, glow=(24, 19, 26, .62))
    # the iron spike driven into a crack, the lantern's loop over it
    sp = layer()
    sp.blob([[(21, 2.2), (28, 2.8), (28, 4.2), (21, 4.8)]], STEEL, STEEL_L, STEEL_D)
    sp.blob([E(20.6, 3.5, 1.5, 2.4)], STEEL, STEEL_L, STEEL_D)  # its head, hammered flat
    sp.outline(OUT)
    sp.onto(s)
    lp = layer()
    for x, y in ((22, 7), (22, 6), (23, 5), (24, 5), (25, 6), (25, 7)):   # the wire loop, hung on the spike
        lp.img.put(x, y, col(STEEL_L if x < 24 else STEEL))
    # the cap: a vent, a little roof flaring out over the glass
    lp.blob([[(21.6, 7.6), (26.4, 7.6), (26.4, 9), (21.6, 9)]], STEEL, STEEL_L, STEEL_D)
    lp.blob([[(18.2, 11.8), (21.6, 8.8), (26.4, 8.8), (29.8, 11.8)]], STEEL, STEEL_L, STEEL_D)
    lp.blob([[(16.8, 11.6), (31.2, 11.6), (31.2, 13), (16.8, 13)]], STEEL, STEEL_L, STEEL_D)
    # the glass: a globe swelling at its middle, lit from the flame, sooty at its top
    glass = lp.mask([E(24, 19.6, 7.4, 9)])
    glass = {(x, y) for x, y in glass if 13 <= y <= 25}
    for x, y in glass:
        d = math.hypot((x + .5 - 24) / 6.2, (y + .5 - 18.6) / 6.6)
        c = LIT_W if d < .34 else LIT_L if d < .66 else LIT if d < .95 else '#e0862a'
        if y == 13:
            c = '#b8682a'
        lp.img.p[y][x] = col(c)
    # the base: a brass burner inside, the steel oil font under the glass
    lp.blob([[(16.8, 25.6), (31.2, 25.6), (31.2, 27.4), (16.8, 27.4)]], STEEL, STEEL_L, STEEL_D)
    lp.blob([[(17.6, 27.4), (30.4, 27.4), (29.4, 30.6), (18.6, 30.6)]], STEEL, STEEL_L, STEEL_D, ld=2)
    lp.outline(OUT)
    for y in range(13, 26):                                    # the cage: two bars down the front, lit by the flame behind
        for x in (20, 27):
            if (x, y) in glass:
                lp.img.put(x, y, col('#b8702a'))
    for x, y in glass:                                         # a hoop round it
        if y == 23:
            lp.img.put(x, y, col(STEEL if x < 24 else STEEL_D))
    for x, y in ((22, 24), (23, 24), (24, 24), (25, 24), (23, 22), (24, 22)):   # the burner, brass
        lp.img.put(x, y, col('#c8962a' if y == 24 else '#f0d070'))
    for x, y in ((24, 21), (23, 21)):                          # the wick
        lp.img.put(x, y, col('#5a3a20'))
    for x, y, c in ((24, 15, LIT_L), (24, 16, LIT_W), (23, 17, LIT_W), (24, 17, '#ffffff'), (25, 17, LIT_W),
                    (23, 18, '#ffffff'), (24, 18, '#ffffff'), (25, 18, LIT_W), (23, 19, '#ffffff'), (24, 19, '#ffffff'),
                    (23, 20, '#9ad0ff'), (24, 20, LIT_W)):     # the flame: a drop, white at its heart, blue at its root
        lp.img.put(x, y, col(c))
    for x, y in ((18, 15), (18, 16), (18, 17), (19, 14)):      # a glint on the glass
        lp.img.put(x, y, col('#ffffff'))
    lp.img.put(17, 26, col('#c8d0e0'))
    lp.onto(s)
    for x, y in ((10, 12), (37, 9), (39, 24), (8, 26), (33, 4)):   # motes in the light
        s.put(x, y, '#ffd27a')
    sparkle(s, 36, 16, hx('#fff6c8'), hx('#ffb43a'))
    return s


# ------------------------------------------------------------------ the rail
def rail():
    """A short piece of track lying on the floor, its near end towards us: seen from above, the far end smaller."""
    s = cave(2207, 8, glow=(8, 0, 30, .3))
    P = .22                                                    # how fast things shrink going away

    def to(u, z):
        """A point on the floor u across (sleeper ends at +-1) and z along the track (0 near .. 3 far) on the card."""
        k = 1 / (1 + z * P)
        return 24 + u * 20 * k, 29.6 - z * 11 * k
    # the gravel bed it lies on
    bed = layer()
    m = bed.mask([[to(-1.1, -.2), to(1.1, -.2), to(1.1, 3.25), to(-1.1, 3.25)]])
    for x, y in m:
        h = _hash(x, y, 9)
        bed.img.p[y][x] = col(BED_D if h < 330 else BED_L if h > 860 else BED)
    for x, y in list(m):                                       # a ragged edge
        if ((x - 1, y) not in m or (x + 1, y) not in m or (x, y - 1) not in m) and _hash(x, y, 2) & 1:
            bed.img.p[y][x] = (0, 0, 0, 0)
    bed.onto(s)
    for x, y in m:                                             # its foot, in shadow on the floor
        if (x, y + 1) not in m and y + 1 < 36:
            s.put(x, y + 1, FLOOR[0])
    # the sleepers, far to near: a lit top, a near face in shade, sawn ends, a shadow on the gravel in front
    SLEEPERS = (2.9, 1.45, 0.0)                               # (three, as the icon's)
    for z in SLEEPERS:
        d = .32
        (xa, ya), (xb, _) = to(-1, z), to(1, z)
        (xc, yc), (xd, _) = to(-1, z + d), to(1, z + d)
        y0, y1 = math.ceil(yc - .5), round(ya)                 # its top's rows, far to near
        for y in range(y0, y1 + 1):
            t = (y + .5 - yc) / max(1, ya - yc)
            x0, x1 = round(xc + (xa - xc) * t), round(xd + (xb - xd) * t)
            for x in range(x0, x1):
                c = WOOD_L if y == y0 else WOOD
                if y > y0 and _hash(x, y, 7) < 150:
                    c = WOOD_D                                 # the grain
                if x == x0:
                    c = END_L if y == y0 else END
                elif x == x1 - 1:
                    c = END_D
                s.put(x, y, c)
            if y == y1:
                for x in range(x0, x1):                        # the near face, and its shadow on the gravel
                    s.put(x, y + 1, WOOD_DD if x not in (x0, x1 - 1) else END_D)
                    s.put(x, y + 2, OUT)
        for y in range(y0, y1 + 2):                            # an outline at its two ends
            t = min(1, (y + .5 - yc) / max(1, ya - yc))
            s.put(round(xc + (xa - xc) * t) - 1, y, OUT)
            s.put(round(xd + (xb - xd) * t), y, OUT)
        for x in range(round(xc), round(xd)):
            s.put(x, y0 - 1, OUT)
    # the two rails: straight lines running away from us; a lit head, an iron side towards the middle
    for side in (-1, 1):
        rl = layer()
        u0 = .6 * side
        (xn, yn), (xf, yf) = to(u0, -.16), to(u0, 3.24)
        for y in range(round(yf), round(yn) + 1):
            t = (y - yf) / (yn - yf)
            x = xf + (xn - xf) * t
            w = 2 if t < .55 else 3                            # (wider near)
            xl = round(x - w / 2)
            for j in range(w):
                c = STEEL_L if j == 0 else STEEL if j < w - 1 or side < 0 else STEEL_D
                if side > 0 and j == 0:
                    c = STEEL_D if w == 2 else STEEL_D         # its inner side faces the middle: the right rail's left
                if side > 0 and j == 1:
                    c = STEEL_L
                rl.img.put(xl + j, y, col(c))
        yb = round(yn)
        xl = round(xn - 1.5)
        for xx, c in ((xl, STEEL), (xl + 1, STEEL), (xl + 2, STEEL_D)):   # its near cut end: the head over a web and a foot
            rl.img.put(xx, yb + 1, col(c))
        rl.img.put(xl + 1, yb + 2, col(STEEL_D))
        for xx in range(xl - 1, xl + 4):
            rl.img.put(xx, yb + 3, col(STEEL_D if xx > xl + 1 else STEEL))
        rl.outline(OUT)
        for z in SLEEPERS:                                     # spike heads either side of it on each sleeper
            for du in (-.16, .16):
                x, y = to(u0 + du, z + .12)
                if rl.img.get(round(x), round(y)) == col(OUT):
                    rl.img.put(round(x), round(y), col('#c8d0e0'))
        rl.onto(s)
    for x, y in ((10, 3), (39, 2)):                            # glints of ore in the wall
        sparkle(s, x, y, hx('#ffffff'), hx('#d8a040'))
    return s


# ------------------------------------------------------------------ dynamite
def _stick(st, x0, y0, y1, lean, w=6):
    """One stick of dynamite, red paper lit on its left, its top end the paper rolled over, pale."""
    for y in range(y0, y1 + 1):
        dx = round((y1 - y) * lean)
        for k in range(w):
            c = RED_L if k == 1 else RED_D if k == w - 1 else RED
            if y == y1:
                c = RED_D
            st.img.put(x0 + k + dx, y, col(c))
        if y == y0:
            for k in range(w):
                st.img.put(x0 + k + dx, y, col('#e8d4b0' if k < w - 1 else '#c8b08a'))
            st.img.put(x0 + 1 + dx, y, col('#fff4dc'))
        elif y == y0 + 1:
            for k in range(1, w - 1):
                st.img.put(x0 + k + dx, y, col('#c8b08a'))


def dynamite():
    s = cave(905, 30, glow=(30, 3, 22, .5))
    darken(s, .12)
    scenes.shadow(s, 20, 33, 15, FLOOR[0])
    # the crate they came from, behind on the right: planks nailed to corner battens, straw and two more sticks in it
    cr = layer()
    cr.blob([[(31, 14), (47, 14), (47, 33), (31, 33)]], WOOD, WOOD_L, WOOD_DD)
    for y in range(18, 33):                                    # its front: planks across
        for x in range(32, 47):
            k = (y - 18) % 5
            c = WOOD_L if k == 0 else WOOD_DD if k == 4 else WOOD
            if 0 < k < 4 and _hash(x, y, 6) < 120:
                c = WOOD_D
            cr.img.put(x, y, col(c))
    for x in range(31, 48):                                    # its open top, seen from above: the rim, the dark inside
        cr.img.put(x, 14, col(WOOD_L))
        cr.img.put(x, 15, col('#2a1a10'))
        cr.img.put(x, 16, col('#3a2416'))
        cr.img.put(x, 17, col(WOOD_L))
    for x in (31, 32, 46):                                     # the corner battens, nailed
        for y in range(14, 33):
            cr.img.put(x, y, col(WOOD_L if x == 31 else WOOD if x == 32 else WOOD_DD))
    for y in (20, 25, 30):
        cr.img.put(32, y, col(STEEL_L))
        cr.img.put(46, y, col(STEEL))
    cr.outline(OUT)
    for x, y in ((34, 15), (35, 14), (35, 13), (36, 15), (38, 16), (39, 14), (40, 13), (40, 15), (42, 16), (43, 14),
                 (44, 13), (44, 15), (37, 12), (41, 12)):
        cr.img.put(x, y, col('#e0c070' if (x + y) % 2 else '#b8963a'))   # straw in it, sticking up
    cr.onto(s)
    # the bundle, as the icon's: the side sticks behind the middle one, two more further back between them
    for x0, y0, lean in ((10, 5, -.03), (19, 5, .03), (5, 9, -.05), (24, 9, .05), (14, 7, 0)):
        st = layer()
        _stick(st, x0, y0, 32, lean)
        st.outline(OUT)
        st.onto(s)
    for y in (15, 26):                                         # the cord round them, knotted at the front
        cd = layer()
        for x in range(4, 31):
            cd.img.put(x, y, col(CORD_L if (x + y) % 3 else CORD))
            cd.img.put(x, y + 1, col(CORD))
        cd.img.put(16, y - 1, col(CORD_L))                     # the knot
        cd.img.put(17, y - 1, col(CORD))
        cd.outline(OUT)
        for x, yy, c in ((16, y + 2, CORD_L), (15, y + 3, CORD), (18, y + 2, CORD_L), (18, y + 3, CORD)):
            cd.img.put(x, yy, col(c))                          # its loose ends
        cd.onto(s)
    # the fuse, from the middle stick, curling up and over to the right; its end alight
    fuse = [(17, 6), (17, 5), (17, 4), (18, 3), (19, 3), (20, 3), (21, 2), (22, 2), (23, 2)]
    fz = layer()
    for i, (x, y) in enumerate(fuse):
        fz.img.put(x, y, col('#d8d0b0' if i % 2 else '#a89c78'))
    fz.outline(OUT)
    fz.onto(s)
    for x, y, c in ((24, 2, FIRE['W']), (25, 2, FIRE['y']), (24, 1, FIRE['y']), (23, 1, FIRE['n']), (24, 3, FIRE['n']),
                    (25, 1, FIRE['n']), (26, 3, FIRE['r']), (22, 1, FIRE['r'])):
        s.put(x, y, c)                                         # the spark
    for x, y, c in ((27, 0, FIRE['y']), (28, 2, FIRE['n']), (29, 4, FIRE['r']), (21, 0, FIRE['n']), (26, 5, FIRE['r']),
                    (31, 1, FIRE['n'])):
        s.put(x, y, c)                                         # bits flying off it
    sparkle(s, 33, 4, hx('#fff6c8'), FIRE['n'])
    return s


CARDS = {'gear-support': support, 'gear-lantern': lantern, 'gear-rail': rail, 'gear-dynamite': dynamite}


if __name__ == '__main__':
    import os
    import sys
    from px import sheet
    out = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'build', 'preview', 'mine-gear.png')
    sheet([f() for f in CARDS.values()], 4, labels=[c[5:] for c in CARDS]).save(out, 8)
    print(out)
