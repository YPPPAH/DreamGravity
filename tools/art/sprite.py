"""Sprite: a transparent layer you draw shapes on, with rim shading and an automatic outline.

Coordinates are "units": pixel = origin + unit * s. Most creatures use s=1 with the origin at the
middle of the 48x36 picture, so x runs -24..24 and `both=True` mirrors a shape left to right.
"""
import math

from px import Img, T, blend, col, hsv, hx, lum


def P(s):
    return [tuple(float(v) for v in p.split(',')) for p in s.split()]


def mirror_pts(pts):
    return [(-x, y) for x, y in reversed(pts)]


def inside(x, y, pts):
    hit = False
    j = len(pts) - 1
    for i in range(len(pts)):
        xi, yi = pts[i]
        xj, yj = pts[j]
        if (yi > y) != (yj > y) and x < (xj - xi) * (y - yi) / (yj - yi) + xi:
            hit = not hit
        j = i
    return hit


def E(cx, cy, rx, ry=None):
    """An ellipse shape for `blob` and `mask`."""
    return ('e', cx, cy, rx, ry or rx)


def _shapes(shapes):
    """Accept one shape or a list of them: a point string, a list of points, or an E(...) ellipse."""
    if isinstance(shapes, str):
        return [P(shapes)]
    if isinstance(shapes, tuple) and shapes and shapes[0] == 'e':
        return [shapes]
    if shapes and isinstance(shapes[0], tuple) and len(shapes[0]) == 2 and isinstance(shapes[0][0], (int, float)):
        return [shapes]
    return [P(s) if isinstance(s, str) else s for s in shapes]


class Sprite:
    def __init__(self, w=48, h=36, ox=24, oy=18, s=1):
        self.img = Img(w, h)
        self.ox, self.oy, self.s = ox, oy, s

    # ------------------------------------------------------------ geometry
    def mask(self, shapes, both=False):
        """The set of pixels covered by any of the shapes (polygons or E(...) ellipses)."""
        norm = _shapes(shapes)
        m = set()
        for py in range(self.img.h):
            for px in range(self.img.w):
                ux = (px + .5 - self.ox) / self.s
                uy = (py + .5 - self.oy) / self.s
                for sh in norm:
                    if isinstance(sh, tuple) and sh[0] == 'e':
                        _, cx, cy, rx, ry = sh
                        hit = ((ux - cx) / rx) ** 2 + ((uy - cy) / ry) ** 2 <= 1 or \
                              (both and ((-ux - cx) / rx) ** 2 + ((uy - cy) / ry) ** 2 <= 1)
                    else:
                        hit = inside(ux, uy, sh) or (both and inside(-ux, uy, sh))
                    if hit:
                        m.add((px, py))
                        break
        return m

    def fill(self, m, c):
        c = col(c)
        for x, y in m:
            self.img.p[y][x] = c

    def poly(self, pts, c, both=False):
        self.fill(self.mask([pts], both), c)

    def disc(self, cx, cy, r, c, ry=None, both=False):
        self.fill(self.mask([E(cx, cy, r, ry)], both), c)

    def blob(self, shapes, base, hi=None, lo=None, hd=1, ld=1, both=False):
        """Fill the shapes with `base`, lighten the top-left rim and darken the bottom-right rim."""
        m = self.mask(shapes, both)
        base = col(base)
        hi = col(hi) if hi else None
        lo = col(lo) if lo else None
        for x, y in m:
            c = base
            dl = next((k for k in range(1, hd + 1) if (x - k, y - k) not in m), 0) if hi else 0
            dd = next((k for k in range(1, ld + 1) if (x + k, y + k) not in m), 0) if lo else 0
            if dl and dd:
                c = hi if dl < dd else lo if dd < dl else base
            elif dl:
                c = hi
            elif dd:
                c = lo
            self.img.p[y][x] = c
        return m

    # -------------------------------------------------------------- pixels
    def px(self, ux, uy):
        return int(math.floor(self.ox + ux * self.s)), int(math.floor(self.oy + uy * self.s))

    def dot(self, ux, uy, c, dx=0, dy=0, both=False):
        x, y = self.px(ux, uy)
        self.img.put(x + dx, y + dy, col(c))
        if both:
            x, y = self.px(-ux, uy)
            self.img.put(x - 1 - dx, y + dy, col(c))

    def dots(self, pts, c, both=False):
        for ux, uy in pts:
            self.dot(ux, uy, c, both=both)

    def line(self, x0, y0, x1, y1, c, both=False):
        a, b = self.px(x0, y0), self.px(x1, y1)
        self.img.line(a[0], a[1], b[0], b[1], c)
        if both:
            a, b = self.px(-x0, y0), self.px(-x1, y1)
            self.img.line(a[0] - 1, a[1], b[0] - 1, b[1], c)

    def erase(self, shapes, both=False):
        for x, y in self.mask(shapes, both):
            self.img.p[y][x] = T

    def outline(self, c='#1a1020', diag=False):
        c = col(c)
        src = [row[:] for row in self.img.p]
        near = ((1, 0), (-1, 0), (0, 1), (0, -1)) + (((1, 1), (-1, -1), (1, -1), (-1, 1)) if diag else ())
        for y in range(self.img.h):
            for x in range(self.img.w):
                if src[y][x][3]:
                    continue
                for dx, dy in near:
                    nx, ny = x + dx, y + dy
                    if 0 <= nx < self.img.w and 0 <= ny < self.img.h and src[ny][nx][3]:
                        self.img.p[y][x] = c
                        break
        return self

    def onto(self, scene, dx=0, dy=0):
        for y in range(self.img.h):
            for x in range(self.img.w):
                scene.put(x + dx, y + dy, self.img.p[y][x])
        return scene

    def bounds(self):
        xs = [x for row in self.img.p for x, p in enumerate(row) if p[3]]
        ys = [y for y, row in enumerate(self.img.p) if any(p[3] for p in row)]
        return (min(xs), min(ys), max(xs), max(ys)) if xs else None


# ------------------------------------------------------------ sprite recolours
def each(sp, fn):
    for y, row in enumerate(sp.img.p):
        for x, c in enumerate(row):
            if c[3]:
                row[x] = fn(c, x, y)
    return sp


def ramp(sp, colours):
    """Remap the sprite's colours, ranked dark to light, onto a colour ramp."""
    cols = [hx(c) for c in colours]
    seen = sorted({c for row in sp.img.p for c in row if c[3]}, key=lum)
    n = max(1, len(seen) - 1)
    m = {c: cols[round(i / n * (len(cols) - 1))] for i, c in enumerate(seen)}
    return each(sp, lambda c, x, y: m[c])


def grey(sp, k):
    def f(c, x, y):
        g = lum(c) * 255
        return tuple(round(c[i] * (1 - k) + g * k) for i in range(3)) + (255,)
    return each(sp, f)


def mix(sp, colour, k):
    t = hx(colour)
    return each(sp, lambda c, x, y: blend(c, t, k))


def prism(sp, sat=.6):
    w, h = sp.img.w, sp.img.h
    dark = min((c for row in sp.img.p for c in row if c[3]), key=lum)
    return each(sp, lambda c, x, y: c if c == dark else hsv(x / w * 1.7 + y / h * .6, sat, .5 + .5 * lum(c)))
