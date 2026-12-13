"""Shared shapes for the item pictures (the fifth card of every rarity, kind and element, 2026-12-13).

Every function draws one object onto a Sprite in picture pixels (Sprite(48, 36, 0, 0, 1)), shaded with
`blob`, and returns the pixels it covers, so a picture can add its own glow, gems or cracks on top. A long
thing (a sword, a staff, a bow) is laid along an Axis: `t` runs from its grip to its tip, `w` across it.
The element's colours come in as (base, light, dark) triples, like the ones at the top of items.py.
"""
import math

from px import col, hx, sparkle
from sprite import E, Sprite

OUT = '#1a1020'
IRON = ('#4a4656', '#7a7590', '#2a2733')
STEEL = ('#8a8598', '#c8c4d4', '#5a5668')
GOLD = ('#ffd24a', '#fff2a8', '#c8861e')
BRONZE = ('#9a6630', '#d89a4a', '#5a3216')
WOOD = ('#8f5d36', '#bd8650', '#5a3820')
LEATHER = ('#5d3b2c', '#84584a', '#35211a')
BONE = ('#e8dcc0', '#fff8e4', '#b0a080')


class Axis:
    """A straight line through the picture: P(t, w) is t along it from (x0, y0) at `deg` (0 = right,
    90 = up), and w across it (positive to the lower right)."""

    def __init__(self, x0, y0, deg):
        a = math.radians(deg)
        self.x0, self.y0 = x0, y0
        self.u = (math.cos(a), -math.sin(a))
        self.n = (math.sin(a), math.cos(a))

    def P(self, t, w=0.0):
        return (self.x0 + self.u[0] * t + self.n[0] * w, self.y0 + self.u[1] * t + self.n[1] * w)

    def T(self, x, y):
        """How far along the axis a pixel's middle is."""
        return (x + .5 - self.x0) * self.u[0] + (y + .5 - self.y0) * self.u[1]

    def poly(self, pts):
        return [self.P(t, w) for t, w in pts]


def new():
    return Sprite(48, 36, 0, 0, 1)


def pt(sp, x, y, c):
    sp.img.put(round(x), round(y), col(c))


def line(sp, a, b, c):
    sp.img.line(round(a[0]), round(a[1]), round(b[0]), round(b[1]), col(c))


def ring(sp, cx, cy, r, c, step=3):
    c = col(c)
    for a in range(0, 360, step):
        sp.img.put(round(cx - .5 + r * math.cos(math.radians(a))), round(cy - .5 + r * math.sin(math.radians(a))), c)


def star(cx, cy, n, r0, r1, rot=-math.pi / 2, ky=1.0):
    pts = []
    for i in range(n * 2):
        a = rot + i * math.pi / n
        r = r0 if i % 2 == 0 else r1
        pts.append((cx + r * math.cos(a), cy + r * ky * math.sin(a)))
    return pts


def edge_of(m):
    near = ((1, 0), (-1, 0), (0, 1), (0, -1))
    return {(x, y) for x, y in m if any((x + dx, y + dy) not in m for dx, dy in near)}


def recolour(sp, m, fn):
    """Paint some pixels of a mask: fn(x, y) gives a colour or None (leave it)."""
    for x, y in m:
        c = fn(x, y)
        if c:
            sp.img.p[y][x] = col(c)


def bands(sp, m, ax, every, c, on=0):
    """Stripes across a long thing (a wrapped grip, the rings of a staff)."""
    recolour(sp, m, lambda x, y: c if int(ax.T(x, y)) % every == on else None)


# ------------------------------------------------------------------- weapons
def grip(sp, ax, t0, t1, w=2.2, wrap=LEATHER, pommel=IRON, pr=2.6):
    m = sp.blob([ax.poly([(t0, -w), (t1, -w), (t1, w), (t0, w)])], *wrap)
    bands(sp, m, ax, 3, wrap[2])
    if pommel:
        sp.blob([E(*ax.P(t0 - .6), pr, pr)], *pommel)
    return m


def sword(sp, ax, L=40, hilt=12, bw=4.0, blade=STEEL, guard=GOLD, wrap=LEATHER, pommel=GOLD, gw=7.0, curve=0.0, tip=.72):
    """A straight (or, with `curve`, a sabre's) blade. Returns (blade mask, guard mask)."""
    def bend(t):
        return curve * ((t - hilt) / (L - hilt)) ** 2
    top = [(t, -bw + bend(t)) for t in (hilt + 1, hilt + (L - hilt) * .5, L * tip)]
    bot = [(t, bw * .9 + bend(t)) for t in (L * tip, hilt + (L - hilt) * .5, hilt + 1)]
    bm = sp.blob([ax.poly(top + [(L, bend(L))] + bot)], *blade)
    gm = sp.blob([ax.poly([(hilt - 1.6, -gw), (hilt + 1.2, -gw), (hilt + 1.2, gw), (hilt - 1.6, gw)]),
                  E(*ax.P(hilt - .2, -gw), 1.7, 1.7), E(*ax.P(hilt - .2, gw), 1.7, 1.7)], *guard)
    grip(sp, ax, 1.5, hilt - 1.4, 2.1, wrap, pommel)
    return bm - gm, gm


def fuller(sp, ax, t0, t1, c, w=0.0):
    line(sp, ax.P(t0, w), ax.P(t1, w), c)


def shaft(sp, ax, t0, t1, w=1.4, c=WOOD):
    return sp.blob([ax.poly([(t0, -w), (t1, -w), (t1, w), (t0, w)])], *c)


def spearhead(sp, ax, t0, L, w=3.6, c=STEEL):
    return sp.blob([ax.poly([(t0, -1.6), (t0 + 2.5, -w), (t0 + (L - t0) * .55, -w * .8), (L, 0), (t0 + (L - t0) * .55, w * .8), (t0 + 2.5, w), (t0, 1.6)])], *c)


def hammer_head(sp, ax, t, half=8.0, depth=5.0, c=IRON):
    return sp.blob([ax.poly([(t - depth / 2, -half), (t + depth / 2, -half), (t + depth / 2, half), (t - depth / 2, half)])], *c, hd=1, ld=2)


def axe_head(sp, ax, t, reach=10.0, c=STEEL, side=-1):
    s = side
    return sp.blob([ax.poly([(t - 2.4, 0), (t - 5, s * 3), (t - 6.5, s * reach), (t + 1.5, s * (reach + 1.4)), (t + 6, s * reach * .9),
                             (t + 3.5, s * 3), (t + 2.4, 0)])], *c, hd=1, ld=2)


def bow(sp, cx, cy, r, span=58, deg=135, limb=WOOD, string='#e8e0c8', thick=1.6):
    """A bow: an arc of `span` degrees each side of `deg`, centred on (cx, cy), and its string."""
    pts_out, pts_in = [], []
    for i in range(-10, 11):
        a = math.radians(deg + span * i / 10)
        k = thick * (1.25 - .55 * abs(i) / 10)
        pts_out.append((cx + (r + k) * math.cos(a), cy - (r + k) * math.sin(a)))
        pts_in.append((cx + (r - k) * math.cos(a), cy - (r - k) * math.sin(a)))
    m = sp.blob([pts_out + pts_in[::-1]], *limb)
    a0, a1 = math.radians(deg - span), math.radians(deg + span)
    e0 = (cx + r * math.cos(a0), cy - r * math.sin(a0))
    e1 = (cx + r * math.cos(a1), cy - r * math.sin(a1))
    return m, e0, e1


def orb(sp, cx, cy, r, c, shine='#ffffff'):
    m = sp.blob([E(cx, cy, r, r)], *c, hd=2, ld=2)
    pt(sp, cx - r * .45, cy - r * .5, shine)
    return m


# ------------------------------------------------------------------- shields
def round_shield(sp, cx, cy, r, face, rim, boss=None):
    rm = sp.blob([E(cx, cy, r, r)], *rim, hd=1, ld=2)
    fm = sp.blob([E(cx, cy, r - 2.2, r - 2.2)], *face, hd=2, ld=2)
    if boss:
        sp.blob([E(cx, cy, r * .28, r * .28)], *boss)
    return rm, fm


def heater_shield(sp, cx, top, w, h, face, rim, inset=2.0):
    def shape(k):
        x0, x1, y0 = cx - w + k, cx + w - k, top + k
        return [(x0, y0), (x1, y0), (x1, y0 + h * .45), (cx + (w - k) * .55, y0 + h * .82 - k * .4), (cx, top + h - k * 1.2),
                (cx - (w - k) * .55, y0 + h * .82 - k * .4), (x0, y0 + h * .45)]
    rm = sp.blob([shape(0)], *rim, hd=1, ld=2)
    fm = sp.blob([shape(inset)], *face, hd=2, ld=2)
    return rm, fm


# --------------------------------------------------------------- worn things
def helm(sp, cx, cy, r, c, trim=None, visor=True):
    """A rounded helmet seen from the front: dome, cheek guards, and a dark eye slit."""
    m = sp.blob([E(cx, cy, r, r * .95), [(cx - r, cy), (cx - r * .95, cy + r * .9), (cx - r * .35, cy + r * 1.05), (cx - r * .3, cy + r * .35),
                                          (cx + r * .3, cy + r * .35), (cx + r * .35, cy + r * 1.05), (cx + r * .95, cy + r * .9), (cx + r, cy)]],
                *c, hd=2, ld=2)
    if trim:
        sp.blob([[(cx - r - .6, cy - .8), (cx + r + .6, cy - .8), (cx + r + .6, cy + 1.4), (cx - r - .6, cy + 1.4)]], *trim)
    if visor:
        sp.blob([[(cx - r * .72, cy + 2), (cx + r * .72, cy + 2), (cx + r * .6, cy + 4), (cx - r * .6, cy + 4)]], '#120c14')
        sp.blob([[(cx - 1, cy + 3.6), (cx + 1, cy + 3.6), (cx + .8, cy + r * .95), (cx - .8, cy + r * .95)]], *c)
    return m


def boot(sp, x, y, h, c, cuff=None, flip=False):
    """One boot standing on y, its heel at x (toe to the right, or the left with flip)."""
    s = -1 if flip else 1
    pts = [(x, y - h), (x + s * 5, y - h), (x + s * 5.4, y - 5.4), (x + s * 9.6, y - 3.4), (x + s * 10.4, y), (x - s * .6, y)]
    m = sp.blob([pts], *c, hd=1, ld=2)
    if cuff:
        sp.blob([[(x - s * .8, y - h - 1.2), (x + s * 5.8, y - h - 1.2), (x + s * 5.8, y - h + 2), (x - s * .8, y - h + 2)]], *cuff)
    sp.blob([[(x - s * .6, y - 1.4), (x + s * 10.4, y - 1.4), (x + s * 10.4, y), (x - s * .6, y)]], '#2a1c1a')
    return m


def band_ring(sp, cx, cy, r, band, ry=None, wid=2.2):
    ry = ry or r * .62
    m = sp.blob([E(cx, cy, r, ry)], *band, hd=1, ld=2)
    hole = sp.mask([E(cx, cy + .3, r - wid, ry - wid * .8)])
    for x, y in hole:
        sp.img.p[y][x] = (0, 0, 0, 0)
    return m - hole


def gem(sp, cx, cy, r, c, cut=True):
    m = sp.blob([star(cx, cy, 4, r, r, rot=0) if cut else E(cx, cy, r, r)], *c, hd=1, ld=1)
    pt(sp, cx - r * .35, cy - r * .35, '#ffffff')
    return m


def chain(sp, x0, y0, x1, y1, sag, c):
    """A thin chain hanging between two points."""
    for i in range(0, 21):
        k = i / 20
        x = x0 + (x1 - x0) * k
        y = y0 + (y1 - y0) * k + sag * 4 * k * (1 - k)
        if i % 2 == 0:
            pt(sp, x, y, c[0])
        else:
            pt(sp, x, y, c[2])


def crown(sp, cx, base, w, h, c, points=5, jewel=None):
    pts = [(cx - w, base), (cx - w, base - h * .45)]
    for i in range(points):
        k0 = -w + 2 * w * i / (points - 1)
        pts.append((cx + k0, base - h * (1.0 if i % 2 == 0 else .8)))
        if i < points - 1:
            pts.append((cx + k0 + w / (points - 1), base - h * .45))
    pts += [(cx + w, base - h * .45), (cx + w, base)]
    m = sp.blob([pts], *c, hd=1, ld=2)
    sp.blob([[(cx - w - .6, base - 3), (cx + w + .6, base - 3), (cx + w + .6, base), (cx - w - .6, base)]], c[2], c[0], c[2])
    if jewel:
        for i in range(0, points, 2):
            k0 = -w + 2 * w * i / (points - 1)
            sp.blob([E(cx + k0 * .92, base - h + 1.2, 1.3, 1.3)], *jewel)
    return m


def cuirass(sp, cx, cy, sc, c, both_c=None):
    """A breastplate with shoulders (the shape of the Magma Plate), `sc` times its size."""
    body = [(0, -10), (5, -10), (9, -7), (9.6, -1), (8.6, 6), (7.6, 11), (5, 14), (0, 15)]
    paul = [(6, -10.6), (11.6, -11.4), (15.8, -8.6), (16.6, -3.4), (13, -2.4), (8, -4)]

    def place(pts, s):
        return [(cx + s * x * sc, cy + y * sc) for x, y in (pts if s > 0 else pts[::-1])]
    m = sp.blob([place(body, 1) + place(body, -1)], *c, hd=2, ld=2)
    sh = both_c or c
    m |= sp.blob([place(paul, 1), place(paul, -1)], *sh, hd=1, ld=2)
    sp.blob([E(cx, cy - 11 * sc, 3 * sc, 1.6 * sc)], '#120c14')
    return m


def scales(sp, m, step, dark, light=None):
    """Overlapping scales over a mask: a dark arc every `step` pixels, rows offset."""
    def f(x, y):
        row = y // step
        k = (x + (step // 2) * (row % 2)) % step
        if y % step == step - 1 and k not in (0, step - 1):
            return dark
        if light and y % step == 0 and k == step // 2:
            return light
        return None
    recolour(sp, m - edge_of(m), f)


# ------------------------------------------------------------------ blessings
def aura(s, rings, ring_c, spark):
    """What every blessing shares (see items._aura): a soft disc of light, a thin bright ring, four sparkles."""
    s.glow(23.5, 17.5, rings)
    c = hx(ring_c)
    for a in range(0, 360, 3):
        s.put(round(24 - .5 + 15.5 * math.cos(math.radians(a))), round(18 - .5 + 15.5 * math.sin(math.radians(a))), c)
    for x, y in ((6, 5), (41, 5), (5, 30), (42, 30)):
        sparkle(s, x, y, hx('#ffffff'), hx(spark))


def flame(sp, cx, base, h, w, pal, lean=0.0):
    """A flame standing on (cx, base), `h` tall and `w` wide at its belly, in three layers of `pal`
    (a FIRE-like dict: R r n y W)."""
    def shape(k):
        hh, ww = h * k, w * k
        b = base - (1 - k) * h * .12
        return [(cx + lean * hh * .4, b - hh), (cx + ww * .55 + lean * hh * .2, b - hh * .62), (cx + ww, b - hh * .3), (cx + ww * .8, b - hh * .08),
                (cx + ww * .4, b), (cx - ww * .4, b), (cx - ww * .8, b - hh * .08), (cx - ww, b - hh * .3),
                (cx - ww * .5 + lean * hh * .2, b - hh * .52), (cx - ww * .28, b - hh * .4), (cx - ww * .1 + lean * hh * .3, b - hh * .78)]
    m = sp.blob([shape(1)], pal['r'], '#ff7a5a', pal['R'], hd=1, ld=2)
    sp.blob([shape(.7)], pal['n'], pal['y'], pal['r'])
    sp.blob([shape(.42)], pal['y'], pal['W'], pal['n'])
    return m


def sun(sp, cx, cy, r, rays=8, ray=4.0, c=GOLD, core=None):
    m = sp.blob([star(cx, cy, rays, r + ray, r * .9, rot=-math.pi / 2)], *c)
    m |= sp.blob([E(cx, cy, r, r)], *(core or c), hd=2, ld=2)
    return m


def heart(sp, cx, cy, r, c):
    pts = []
    for i in range(48):
        a = 2 * math.pi * i / 48
        x = 16 * math.sin(a) ** 3
        y = -(13 * math.cos(a) - 5 * math.cos(2 * a) - 2 * math.cos(3 * a) - math.cos(4 * a))
        pts.append((cx + x * r / 16, cy + y * r / 16))
    return sp.blob([pts], *c, hd=2, ld=2)


def wing(sp, root, span, rise, c, flip=False, feathers=4):
    """A spread wing from `root`: the arm up and out, feathers fanning down."""
    s = -1 if flip else 1
    x, y = root
    pts = [(x, y), (x + s * span * .35, y - rise), (x + s * span, y - rise * 1.2)]
    for i in range(feathers):
        k = 1 - i / feathers
        pts.append((x + s * span * (k * .95), y - rise * .2 + i * 1.6 + 2))
        pts.append((x + s * span * (k * .95 - .12), y - rise * .45 + i * 1.6 + 1.6))
    pts.append((x + s * span * .1, y + 3))
    return sp.blob([pts], *c, hd=1, ld=2)
