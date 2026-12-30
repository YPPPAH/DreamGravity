"""The Heroic fish of the River: its grandest fish of fantasy, a rarity above the Epic ones (js/data/cards.js,
2026-12-30). Drawn by hand like the River's Epic ones (river_fish_big.py): 48x36, a scene of their own water:
    heroic    Wisp Eel, Thunder Salmon, Jade Arowana, Stonejaw Catfish, Dragon Gate Carp

A ghost of an eel, half see-through, winding under the willow roots at night among will-o'-wisps; a salmon
leaping a waterfall in a storm, lightning running along its sides; an arowana of jade gems rimmed in gold in
a clear jungle river; a catfish so old its head and back have turned to mossy boulders, on a muddy bed among
them; and the carp at the Dragon Gate, golden-red, growing horns and whiskers, leaping the waterfall under
the stone gate. Each one glows a little, and each has a halo of its own light in the water around it, so a
Heroic card reads brighter and grander than an Epic one beside it.
Their helpers come from river_fish_big.py (Pose for fish that leap, paint() for what stays on the backdrop).
What is painted straight onto the backdrop (roots, foam, spray, wisps of light) stays out of the card's
silhouette.
"""
import math

import scenes
from creatures_water import _creases, _tube
from fish import OUT, body, bubbles, cols, layer, stone
from px import blend, hx, lcg, sparkle
from river_fish_big import Pose, lines, paint
from sprite import E


class Pose2(Pose):
    """Pose (river_fish_big.py), and grown or shrunk by `sc` about its centre."""

    def __init__(self, cx, cy, a, k=0.0, uc=None, sc=1.0):
        super().__init__(cx, cy, a, k, uc)
        self.sc = sc

    def at(self, u, v):
        v = v + self.k * (u - self.uc) ** 2
        du, dv = (u - self.cx) * self.sc, (v - self.cy) * self.sc
        return self.cx + du * self.c - dv * self.s, self.cy + du * self.s + dv * self.c

    def local(self, x, y):
        fx, fy = x + .5 - self.cx, y + .5 - self.cy
        u = self.cx + (fx * self.c + fy * self.s) / self.sc
        v = self.cy + (-fx * self.s + fy * self.c) / self.sc
        return u, v - self.k * (u - self.uc) ** 2


def ell(s, cx, cy, rx, ry, c):
    """A filled ellipse painted straight onto the backdrop (scenes.ell would count it in the silhouette)."""
    for y in range(36):
        for x in range(48):
            if ((x + .5 - cx) / rx) ** 2 + ((y + .5 - cy) / ry) ** 2 <= 1:
                s.p[y][x] = hx(c)


def spine(tube):
    """The centre line of a tube: (x, y, radius) at each step."""
    return [(e[1], e[2], e[3]) for e in tube]


def aura(s, m, rings):
    """A glow in the water round a fish: `rings` are (how far out, colour, strength), nearest first."""
    pts = list(m)
    for y in range(36):
        for x in range(48):
            if (x, y) in m:
                continue
            d = min(math.hypot(x - px_, y - py_) for px_, py_ in pts)
            for r, c, k in rings:
                if d <= r and (d <= r - 1 or (x + y) % 2 == 0):
                    s.p[y][x] = blend(s.p[y][x], c, k)
                    break


def depth(m):
    """How deep in a shape each of its pixels lies: 1 on its edge, 2 next in, and so on."""
    d, edge = {}, [p for p in m if any((p[0] + i, p[1] + j) not in m for i, j in ((1, 0), (-1, 0), (0, 1), (0, -1)))]
    k = 1
    while edge:
        for p in edge:
            d[p] = k
        k += 1
        edge = list({(x + i, y + j) for x, y in edge for i, j in ((1, 0), (-1, 0), (0, 1), (0, -1))
                     if (x + i, y + j) in m and (x + i, y + j) not in d})
    return d


def roots(s, x0, y0, n, length, seed, c=('#4a2a22', '#6a3a2a', '#2e1a16')):
    """Willow roots in the water: a bunch of thin red-brown threads hanging down and drifting."""
    rnd = lcg(seed)
    for _ in range(n):
        x, y = x0 + (next(rnd) - .5) * 5, y0
        drift = (next(rnd) - .5) * .7
        cc = c[int(next(rnd) * len(c))]
        for k in range(int(length * (.55 + next(rnd) * .5))):
            x += drift + math.sin(k * .5 + x0) * .35
            y += 1
            s.put(round(x), round(y), cc)
            if k % 5 == 3 and next(rnd) < .5:                                                    # a hair branching off
                s.put(round(x) + (1 if drift > 0 else -1), round(y) + 1, cc)


def wisp(s, x, y, core='#f0fff8', mid='#8af8e0', glow='#2a6a6a', r=3.4):
    """A will-o'-wisp: a bright core in a dithered halo of light."""
    for yy in range(36):
        for xx in range(48):
            d = math.hypot(xx + .5 - x - .5, yy + .5 - y - .5)
            if d < r and (d < r - 1.2 or (xx + yy) % 2 == 0):
                s.p[yy][xx] = blend(s.p[yy][xx], glow, .55 if d < r - 1.2 else .4)
    s.put(x, y, core)
    for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        s.put(x + dx, y + dy, mid)


def curve(pts):
    """A smooth line through (x, y) points: the points along it, about one a pixel."""
    p = [pts[0]] + list(pts) + [pts[-1]]
    out = []
    for i in range(len(p) - 3):
        a, b, c, d = p[i:i + 4]
        steps = max(2, round(math.hypot(c[0] - b[0], c[1] - b[1]) * 1.4))
        for k in range(steps):
            t = k / steps
            out.append(tuple(.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t
                                   + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3) for j in range(2)))
    return out + [pts[-1]]


def trail(s, pts, c, k0, k1, skip=(), motes=False):
    """A thread of light along a curve, fading from strength k0 to k1; with `motes`, breaking up into
    specks further and further apart."""
    line = curve(pts)
    seen = set()
    gap, nxt = 1, 0
    for i, (x, y) in enumerate(line):
        q = (math.floor(x), math.floor(y))
        if q in seen or q in skip or not (0 <= q[0] < 48 and 0 <= q[1] < 36):
            continue
        seen.add(q)
        if motes:
            if len(seen) - 1 < nxt:
                continue
            nxt, gap = nxt + gap, gap + (1 if len(seen) > 3 else 0)
        s.p[q[1]][q[0]] = blend(s.p[q[1]][q[0]], c, k0 + (k1 - k0) * i / max(1, len(line) - 1))


def membrane(sp, s, m, solid, edge_c, fill_c, k_edge, k_fill, rays=None):
    """A see-through fin: the scene shows through it, its free edge lit; `rays` (pixel sets) faintly drawn."""
    for x, y in m:
        free = any((x + i, y + j) not in m and (x + i, y + j) not in solid for i, j in ((1, 0), (-1, 0), (0, 1), (0, -1)))
        sp.img.p[y][x] = blend(s.p[y][x], edge_c if free else fill_c, k_edge if free else k_fill)
    for x, y in rays or ():
        if (x, y) in m and sp.img.p[y][x] != blend(s.p[y][x], edge_c, k_edge):
            sp.img.p[y][x] = blend(s.p[y][x], edge_c, k_fill + .16)


# ------------------------------------------------------------------ Wisp Eel
def wisp_eel():
    s = scenes.water(61, 'under')
    s.bands([(0, '#142444'), (5, '#111e3a'), (11, '#0e1930'), (18, '#0b1429'), (25, '#091124'), (31, '#070e1c')])  # the river at night
    for x in range(20, 48):                                                                     # the surface, moonlight on it
        s.put(x, 0, '#3a5a82' if (x * 5) % 7 else '#8aa8d0')
        if (x * 3) % 7 == 0:
            s.put(x, 1, '#24406a')
    for x in range(48):                                                                         # the silt bottom
        for y in range(33 - int(1 + 1.3 * abs(math.sin(x * .33 + 1))), 36):
            s.put(x, y, '#121722' if (x + y) % 5 else '#1a202c')
    for cx, cy, rx, ry, c in ((6, 34.4, 5, 2.4, '#1a2232'), (41, 34.6, 6, 2.2, '#182030'), (25, 35.2, 3.4, 1.4, '#1e2838')):
        stone(s, cx, cy, rx, ry, c, lit=.14, shade=.3)
    for x in range(48):                                                                         # the bank overhead, where the willow stands
        h = (4 + round(1.4 * math.sin(x * .5) + math.sin(x * .23)) if x < 22 else
             max(0, 3 - (x - 22) // 2) if x < 28 else 1 + round(math.sin(x * .7)) if x > 40 else 0)
        for y in range(h):
            s.put(x, y, '#1c1418' if y < h - 1 else '#2a1e22')
    R, RH, RL = '#3a2624', '#58382e', '#241614'
    for path in ("3,3,1.6 4.6,7,1.2 4,10,.8 5,12,.5", "15,4,1.8 17,7,1.3 16.4,10,.9 17.6,12,.6",            # the willow's roots, reaching down
                 "45,1,1.4 44,4,1 45,7,.6"):
        paint(s, _tube(path), R, RH, RL)
    for x0, y0, n, length, seed in ((4, 8, 6, 9, 1), (16, 9, 7, 9, 2), (10, 4, 4, 8, 3), (44, 5, 4, 7, 5), (21, 3, 3, 5, 6)):
        roots(s, x0, y0, n, length, seed, ('#4a2a2a', '#5a3430', '#3a2024'))                    # their fine red hair, swaying
    path = "0.6,23.4,.5 3,18,1 7,13.6,1.7 12.4,14.4,2.3 17.8,20.4,2.8 23.8,24.6,3.1 30,23.2,3.2 34.8,18.4,3.2 38.8,14.2,3 42,12.4,2.8"
    tube = _tube(path)
    sp_ = spine(tube)
    n = len(sp_)
    sp = layer()
    bm = sp.mask(tube + [E(42.6, 12.4, 3.6, 2.9), "42.6,9.8 46.8,12.9 42.6,15.2"])                 # body, and the head with its pointed snout
    fin_top, fin_bot, edge_top, edge_bot, mid = [], [], [], [], []
    for i in range(1, n - 1):                                                                   # one long fin above and below, swept back a little
        x, y, r = sp_[i]
        dx, dy = sp_[i + 1][0] - sp_[i - 1][0], sp_[i + 1][1] - sp_[i - 1][1]
        L = math.hypot(dx, dy) or 1
        tx, ty = dx / L, dy / L
        nx, ny = ty, -tx
        t = i / (n - 1)
        h = (3.2 + .8 * math.sin(i * .4)) * min(1, (t - .01) * 9, (.78 - t) * 9) if .01 < t < .78 else 0
        hb = (2.8 + .7 * math.sin(i * .4 + 2.4)) * min(1, (t - .01) * 9, (.6 - t) * 9) if .01 < t < .6 else 0
        h, hb = max(.6, h), max(.6, hb)
        back = .35
        fin_top.append((x + nx * (r + h) - tx * h * back, y + ny * (r + h) - ty * h * back))
        fin_bot.append((x - nx * (r + hb) - tx * hb * back, y - ny * (r + hb) - ty * hb * back))
        edge_top.append((x + nx * (r + h + .7) - tx * h * back, y + ny * (r + h + .7) - ty * h * back, tx, ty, h))
        edge_bot.append((x - nx * (r + hb + .7) - tx * hb * back, y - ny * (r + hb + .7) - ty * hb * back, tx, ty, hb))
        mid.append((x, y))
    fbm = sp.mask([[mid[i], mid[i + 1], fin_bot[i + 1], fin_bot[i]] for i in range(len(mid) - 1)]) - bm   # (in strips, so they hold where it bends)
    fm = sp.mask([[mid[i], mid[i + 1], fin_top[i + 1], fin_top[i]] for i in range(len(mid) - 1)]
                 + ["1.6,23.8 -1.4,27.8 -.6,23.2 -1.6,19.4 1.4,21.4"]) - bm | fbm
    pm = sp.mask(["38.6,16 37.4,19.6 35,21.6 33.8,20.8 35.8,16.8"])                               # its pectoral fin

    def along(x, y):                                                                            # how far along it, tail 0 to head 1
        return min(range(n), key=lambda i: (sp_[i][0] - x - .5) ** 2 + (sp_[i][1] - y - .5) ** 2) / (n - 1)
    aura(s, bm | fm, ((1.5, '#3aa4c0', .22), (3.6, '#1e5a78', .14)))                             # the water glowing round it
    membrane(sp, s, fm, bm, '#d8feff', '#4ab8dc', .95, .55)
    top, bot = cols(bm)
    dep = depth(bm)
    for (x, y) in bm:                                                                           # the body: a glowing skin, clear as glass inside
        a = along(x, y)
        d = dep[(x, y)]
        lit = any((x + i, y + j) not in bm for i, j in ((-1, 0), (0, -1), (-1, -1)))
        hh = (y + .5 - top[x]) / max(1, bot[x] + 1 - top[x])
        if d == 1:
            c, k = ('#f4ffff', .96) if lit or hh < .5 else ('#5ac0e0', .9)
        elif d == 2:
            c, k = ('#b4f4fc', .82) if hh < .5 else ('#3a9cc4', .72)
        else:
            c, k = '#48b8dc', .34
        if a > .86:                                                                             # its head, solid light
            c, k = ('#f4ffff', .96) if d == 1 and (lit or hh < .5) else ('#5ac0e0', .9) if d == 1 else \
                ('#d0faff', .92) if hh < .45 else ('#8ae4f4', .9) if hh < .75 else ('#4ab0d4', .9)
        elif a < .14:                                                                           # its tail, fading out
            k *= .5 + a * 3.5
        sp.img.p[y][x] = blend(s.p[y][x], c, k)
    membrane(sp, s, pm, bm, '#e8ffff', '#7ae0f4', .95, .62, {(36, 18), (35, 19)})
    for x, y in fbm:                                                                            # a soft dark seam where the fin under it leaves the body
        if any((x + i, y + j) in bm for i, j in ((1, 0), (-1, 0), (0, 1), (0, -1))):
            sp.img.p[y][x] = blend(s.p[y][x], '#1a5a7c', .8)
    for i in range(5, int(n * .84), 3):                                                         # its bones, showing through
        x, y, r = sp_[i]
        dx, dy = sp_[i + 1][0] - sp_[i - 1][0], sp_[i + 1][1] - sp_[i - 1][1]
        L = math.hypot(dx, dy) or 1
        nx, ny = dy / L, -dx / L
        for f in (-r * .55, r * .55):
            q = (math.floor(x + nx * f - dx / L * abs(f) * .5), math.floor(y + ny * f - dy / L * abs(f) * .5))
            if q in bm and dep[q] >= 3:
                sp.img.p[q[1]][q[0]] = blend(sp.img.p[q[1]][q[0]], '#ffffff', .4)
    for j, (x, y) in enumerate(curve(mid[3:int(n * .86)])):                                     # and its spine, bone by bone
        q = (math.floor(x), math.floor(y))
        if q in bm and dep[q] >= 2:
            sp.img.p[q[1]][q[0]] = blend(sp.img.p[q[1]][q[0]], '#ffffff', .55 if j % 3 else .2)
    sp.outline('#061a26')
    _creases(sp, '#2a8aa8')
    for y in range(36):                                                                         # its outline fading with it, toward the tail
        for x in range(48):
            if sp.img.p[y][x] == hx('#061a26') and along(x, y) < .3:
                sp.img.p[y][x] = blend(s.p[y][x], '#061a26', .3 + along(x, y) * 2.3)
    for x, y in ((42, 11), (45, 11), (42, 12), (45, 12), (43, 13), (44, 13)):                  # its eye, a cold white light in a dark socket
        if sp.img.get(x, y) != hx('#061a26'):
            sp.img.put(x, y, hx('#2a7090'))
    sp.img.rect(43, 11, 44, 12, hx('#ffffff'))
    sp.img.put(44, 12, hx('#5ae0f8'))
    for x in range(40, 47):                                                                     # the long mouth
        sp.img.put(x, 14 if x < 45 else 13, hx('#1e7090'))
    for y in range(11, 15):                                                                     # gill slit
        sp.img.put(39 + (1 if y in (12, 13) else 0), y, hx('#58c4e0'))
    sp.onto(s)
    solid = {(x, y) for y in range(36) for x in range(48) if sp.img.p[y][x][3]}
    for edge, js, sign in ((edge_top, (10, 22, 34), 1), (edge_bot, (12, 26), -1)):               # wisps of light streaming off its fins
        for j in js:
            x, y, tx, ty, h = edge[j]
            nx, ny = ty * sign, -tx * sign
            pts = [(x, y)] + [(x - tx * k * 2.2 + nx * k * k * .4, y - ty * k * 2.2 + ny * k * k * .4) for k in (1, 2, 3, 4)]
            trail(s, pts, '#b8fcff', .85, .3, solid, motes=True)
            ex, ey = math.floor(pts[-1][0]), math.floor(pts[-1][1])
            if 0 <= ex < 48 and 0 <= ey < 36:                                                   # a last speck at its end
                s.put(ex, ey, blend(s.p[ey][ex], '#d8ffff', .5))
    for pts, k0 in ((((0, 23), (-2, 27)), .8), (((1, 20), (2, 15), (1.4, 11), (3, 7.4), (6, 6)), .8),     # and off its tail
                    (((1, 26), (3, 29), (3.4, 32), (2, 34)), .7)):
        trail(s, pts, '#b8fcff', k0, .3, solid, motes=True)
    for x, y, r in ((24, 7, 3.4), (33, 4, 2.8), (45, 27, 3.2), (9, 29, 2.8), (35, 31, 2.4)):     # will-o'-wisps, drifting
        wisp(s, x, y, r=r)
    for x, y in ((28, 13), (41, 31), (17, 31), (40, 6), (46, 20), (20, 12)):
        s.put(x, y, '#5ac8c0')
    sparkle(s, 26, 18, hx('#ffffff'), hx('#8af4ff'))
    return s


def bolt(img, pts, core, glow, k=.55, put=None):
    """A crackle of lightning through the points: a white-hot core with a glow either side."""
    put = put or (lambda x, y, c: img.put(x, y, c))
    path = []
    for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
        steps = max(1, round(max(abs(x1 - x0), abs(y1 - y0)) * 1.5))
        for j in range(steps + 1):
            q = (math.floor(x0 + (x1 - x0) * j / steps), math.floor(y0 + (y1 - y0) * j / steps))
            if not path or path[-1] != q:
                path.append(q)
    for x, y in path:
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            if (x + dx, y + dy) not in path and 0 <= x + dx < img.w and 0 <= y + dy < img.h and img.p[y + dy][x + dx][3]:
                put(x + dx, y + dy, blend(img.p[y + dy][x + dx], glow, k))
    for x, y in path:
        if 0 <= x < img.w and 0 <= y < img.h:
            put(x, y, hx(core))
    return path


# ------------------------------------------------------------- Thunder Salmon
def thunder_salmon():
    s = scenes.water(62, 'under')
    s.bands([(0, '#14122a'), (4, '#1a1832'), (8, '#22203c'), (12, '#2a2846'), (16, '#302e4e')])     # a storm at night
    scenes.halo(s, 9, 6, 13, '#2c2c54', ry=.8)                                                  # the flash lighting up the clouds
    scenes.halo(s, 9, 6, 8, '#3c3e6e', ry=.8)
    for cx, cy, rx, ry, c in ((4, 0, 12, 4.4, '#0e0c1e'), (24, -1, 14, 4.4, '#110f24'), (42, 0, 10, 4, '#0e0c1e'),
                              (16, 3.4, 7, 2.2, '#1a1834'), (33, 3, 6, 2, '#181630')):
        ell(s, cx, cy, rx, ry, c)                                                               # heavy clouds
    for cx, cy, rx in ((5, 3.6, 5), (14, 2, 4)):                                                # their edges, lit by the flash
        for x in range(round(cx - rx), round(cx + rx)):
            if 0 <= x < 48 and (x * 3) % 4:
                s.put(x, round(cy + .6 * math.cos((x - cx) / rx * 1.5)), '#5a5a8e')
    bolt(s, [(10, 3), (8, 7), (10.4, 9), (7, 13), (8.6, 15), (6, 19)], '#ffffff', '#9ab8ff', .55)   # lightning, striking down
    bolt(s, [(8, 7), (4.4, 9.4), (3.6, 12)], '#d8e6ff', '#6a7ac8', .4)
    for x in range(48):                                                                         # the far bank, dark under the storm
        h = 2 + round(1.2 * math.sin(x * .45) + .8 * math.sin(x * 1.3))
        for y in range(19 - h, 21):
            s.put(x, y, '#141224')
    for x in range(22, 48):                                                                     # the ledge the river falls from
        top = 11 + (0 if x > 25 else 25 - x) + (1 if (x * 7) % 5 == 0 else 0)
        for y in range(top, 15):
            s.put(x, y, '#3a3652' if y > top else '#5a5678')
    for x in range(24, 48):                                                                     # the waterfall, pouring off it
        for y in range(14, 28):
            w = (x * 5 + y // 3 + (x // 4) * 3) % 9
            s.put(x, y, '#aab4e0' if w == 0 else '#7a86c0' if w < 3 else '#5a66a2' if w < 6 else '#4a5490')
        s.put(x, 14, '#dce2fa')
        if x % 3:
            s.put(x, 15, '#aab4e0')
    for y in range(14, 28):                                                                     # its edge
        s.put(24, y, '#363e6e')
    s.rect(0, 21, 23, 27, '#242a50')                                                            # the river above the rapids
    for x in range(48):                                                                         # the rapids below, churning
        for y in range(27, 36):
            s.put(x, y, '#262e5c' if y < 31 else '#1e264c')
    for y in range(21, 36):
        for x in range(48):
            if y < 27 and x > 23:
                continue
            w = math.sin(x * .5 + y * 1.4) + math.sin(x * .19 - y * .7)
            if w > 1.3:
                s.put(x, y, '#c8d0f0' if w > 1.7 else '#7a86bc')
    for x in range(23, 48):                                                                     # foam where the falls strike
        y = 27 + (1 if (x * 3) % 5 < 2 else 0)
        s.put(x, y, '#e8eeff')
        if x % 3 == 0:
            s.put(x, y - 1, '#c8d0f0')
    P = Pose2(25.4, 17.8, -32, .008, sc=.94)
    sp = layer()
    F, FH, FL = '#6a5cb0', '#a094e4', '#3a2e78'
    sp.blob([P.shape("10.4,18 2,9 4.4,13.6 5,18 4.4,22.6 2,27.4 10.4,19.4")], F, FH, FL)                  # the broad tail, forked a little
    sp.blob([P.shape("22,12.4 24,6.8 26.6,6.6 29.6,11.6")], F, FH, FL)                                  # dorsal fin
    sp.blob([P.shape("13.4,14 14.4,11.6 16.2,13.4")], F, FH, FL)                                        # the little fin behind it
    sp.blob([P.shape("14.4,22.4 15.6,26 19.4,23.4")], F, FH, FL)                                        # anal fin
    sp.blob([P.shape("26,24.2 27,27.6 30.4,24.6")], F, FH, FL)                                          # pelvic fin
    shape = "44.6,16.4 42,13.6 35,11.6 26,11 17,12.2 11.6,14.8 9.6,18 11.6,21.2 17,23.4 26,24.8 35,24.4 41.6,22.6 44.6,21 46.6,18.4"
    m = body(sp, [P.shape(shape)], [(.26, '#34286c'), (.46, '#7a6eb8'), (.72, '#b4aee0'), (1, '#ecebff')], rim=.28)
    for x, y in m:                                                                              # its back lit blue by the storm
        if (x, y - 1) not in m or (x - 1, y) not in m and (x - 1, y - 1) not in m:
            sp.img.p[y][x] = blend(sp.img.p[y][x], '#a8c4ff', .55)
    for x, y in m:                                                                              # its scales, catching the flashes
        u, v = P.local(x, y)
        if (round(u) + 2 * (round(v) // 2)) % 4 == 0 and round(v) % 2 == 0 and 14 < u < 38 and v > 19:
            sp.img.p[y][x] = blend(sp.img.p[y][x], '#ffffff', .3)
    for u, v in ((16, 14.6), (19, 13.4), (22, 14.4), (25, 12.8), (31, 12.6), (34, 13.6), (37, 13), (13, 16.2), (7, 14.6), (6, 21.6)):
        q = P.px(u, v)                                                                          # the black spots of a salmon over its back
        if q in m or u < 9:
            sp.img.put(*q, hx('#120e2a'))
    sp.blob([P.shape("36,20 32.6,23.2 37.4,22.2")], F, FH, FL)                                          # pectoral fin
    sp.blob([P.shape("44.4,20.4 46.6,18.6 47.4,20.6 46,22.4 43,22.4")], '#5a4c98', '#8a7cc8', '#2e2462')   # the hooked jaw of a big male
    sp.outline(OUT)
    for k in range(8):                                                                          # gill cover
        sp.img.put(*P.px(37.6 + (1 if 2 <= k <= 5 else 0), 14.6 + k), hx('#3a2e78'))

    def zap(pts, core='#ffffff', glow='#2aa8ff', k=.75):
        bolt(sp.img, [P.at(u, v) for u, v in pts], core, glow, k,
             put=lambda x, y, c: sp.img.put(x, y, c) if (x, y) in m else None)
    zap([(10.6, 18.4), (13.6, 16.6), (16.6, 19.4), (20.4, 17), (23.6, 19.6), (27.4, 17.2), (30.6, 19.4), (34, 17.8)], k=.6)   # lightning along its side
    zap([(16.6, 19.4), (18.4, 22), (17.4, 23.6)], '#d8f4ff', '#2a98f0', .4)                              # and forking off it
    zap([(27.4, 17.2), (26.4, 14.4), (28, 12.6)], '#d8f4ff', '#2a98f0', .4)
    zap([(23.6, 19.6), (25.4, 22.8)], '#d8f4ff', '#2a98f0', .4)
    for u in range(40, 47):                                                                     # the mouth
        sp.img.put(*P.px(u + .3, 19.6 + (u - 40) * .12), hx('#241a50'))
    ex, ey = P.px(40.6, 15.6)
    for dx, dy in ((-1, 0), (0, -1), (2, 1), (1, 2), (-1, 1), (1, -1)):                         # an eye full of lightning
        if sp.img.get(ex + dx, ey + dy) != hx(OUT):
            sp.img.put(ex + dx, ey + dy, hx('#5ac8ff'))
    sp.img.rect(ex, ey, ex + 1, ey + 1, hx('#ffffff'))
    sp.img.put(ex + 1, ey + 1, hx('#2a68c8'))
    sm = {(x, y) for y in range(36) for x in range(48) if sp.img.p[y][x][3]}
    aura(s, sm, ((1.4, '#7a9af8', .3), (3, '#4a5ab0', .14)))                                    # the air crackling round it
    sp.onto(s)
    for pts in (((5, 30), (2, 31), (1, 34)), ((14, 9), (12, 6), (14, 4)), ((40, 4), (43, 3), (44, 0)),   # sparks leaping off its fins
                ((46, 14), (47, 17))):
        bolt(s, [(x, y) for x, y in pts], '#e0f4ff', '#5a8ae0', .35)
    for x, y in ((3, 26), (7, 33), (10, 32), (1, 23), (13, 34), (9, 28)):                      # drops thrown off its tail
        s.put(x, y, '#e8f0ff')
    for x, y in ((30, 2), (21, 6), (46, 8)):
        sparkle(s, x, y, hx('#ffffff'), hx('#8ab0ff'))
    return s


# --------------------------------------------------------------- Jade Arowana
def jade_arowana():
    s = scenes.water(63, 'under')
    s.bands([(0, '#64c4a0'), (5, '#50b094'), (11, '#409c88'), (17, '#32887c'), (23, '#26746e'), (29, '#1e6060')])  # a clear jungle river
    for x in range(-12, 48, 8):                                                                 # green-gold light coming down
        for y in range(0, 31):
            xx = x + y // 3
            for w in range(3):
                if 0 <= xx + w < 48 and (xx + w + y) % 2 == 0:
                    s.put(xx + w, y, blend(s.p[y][xx + w], '#f0ffb0', .24 * (1 - y / 34)))
    for x in range(48):                                                                         # the surface, bright from below
        s.put(x, 0, '#b0ecd0' if (x * 3) % 5 else '#e8fff4')
    for x in range(48):                                                                         # the sand and pebbles of its bed
        for y in range(32 - int(1 + abs(math.sin(x * .3)) * 1.2), 36):
            s.put(x, y, '#6a7a52' if (x + y) % 4 else '#7e8e62')
    for cx, cy, rx, ry, c in ((8, 34, 3.6, 1.8, '#5a6a5a'), (19, 34.6, 2.4, 1.2, '#6a7a6a'), (37, 34, 4, 2, '#56665a')):
        stone(s, cx, cy, rx, ry, c, lit=.22)
    for x0, hgt, ph in ((3, 9, 0), (14, 6, 2), (30, 7, 1), (44, 10, 3)):                       # water plants
        for i in range(hgt):
            x = x0 + round(math.sin((i + ph) * .6) * 1.2)
            s.put(x, 31 - i, '#2e7a4a' if i % 3 else '#4aa060')
            if i % 3 == 1:
                s.put(x + 1, 31 - i, '#3a8a54')
    for x, w in ((20, 4), (29, 3)):                                                             # leaves floating on the surface, dark from below
        for xx in range(x, x + w):
            s.put(xx, 0, '#2a5a3a')
            if xx not in (x, x + w - 1):
                s.put(xx, 1, '#2a5a3a')
    for path in ("-1,0,1.2 6,.6,.9 13,.4,.7", "35,.4,.7 41,.8,.9 49,0,1.2"):                     # branches hanging over the water
        paint(s, _tube(path), '#4a3a24', '#6a5434', '#2a2014')
    G, GH, GD = '#4a9a3a', '#8ad060', '#24602a'
    for cx, cy, a, ln, w in ((2, .6, 96, 8, 1.7), (6.6, 1, 78, 9.4, 1.9), (11, .8, 100, 7, 1.6),
                             (37, 1, 82, 7.4, 1.7), (41.4, 1.2, 100, 9, 1.9), (46, .6, 86, 6.6, 1.6)):
        r_ = math.radians(a)                                                                    # and their long leaves, dipping in
        tipx, tipy = cx + math.cos(r_) * ln, cy + math.sin(r_) * ln
        nx_, ny_ = -math.sin(r_) * w, math.cos(r_) * w
        lm = paint(s, [[(cx, cy - .4), (cx + (tipx - cx) * .4 + nx_, cy + (tipy - cy) * .4 + ny_), (tipx, tipy),
                        (cx + (tipx - cx) * .4 - nx_, cy + (tipy - cy) * .4 - ny_)]], G, GH, GD)
        for k in range(1, int(ln)):                                                             # each with its midrib
            q = (math.floor(cx + math.cos(r_) * k), math.floor(cy + math.sin(r_) * k))
            if q in lm:
                s.put(*q, '#2e6a2a')
    sp = layer()
    F, FH, FL = '#226a50', '#3a8c68', '#103a2c'
    shape = "42.6,13.8 39,13.2 32,13 24,13.2 16,14 10,15.4 7.4,18.2 9.6,20.6 16,22.8 24,24 32,23.8 37.6,22.4 41,19.8 43.2,16.6"
    m = sp.mask([shape])
    fin_m = set()
    for pts, bx, by in (("8,18.4 3.4,13.4 .6,14.2 -.6,18.4 .6,22.6 3.4,23.6 8,19.6", 9, 18.8),      # the round tail
                        ("22,13.2 16,10.6 11,9.4 8,10.4 7,13.6 8.6,16.4", 18, 16),                # the long dorsal fin, far back
                        ("26,23.4 19,27.2 12,27.8 8,25.6 7.4,21.6 9.4,20", 22, 20),               # and the anal fin under it, longer
                        ("27.6,23.4 26.6,26.4 29.8,24.2", 28, 23)):                              # pelvic fin
        fm = sp.blob([pts], F, FH, FL)
        fin_m |= fm
        for x, y in fm:                                                                         # rays fanning out from its root
            if round(math.atan2(y + .5 - by, x + .5 - bx) * 9) % 3 == 0 and sp.img.p[y][x] == hx(F):
                sp.img.p[y][x] = hx('#4a9e78')
    for x, y in fin_m:                                                                          # and edged in gold
        if any((x + i, y + j) not in fin_m and (x + i, y + j) not in m for i, j in ((1, 0), (-1, 0), (0, 1), (0, -1))):
            sp.img.p[y][x] = hx('#e8c050' if (x + y) % 4 else '#fff0a0') if (x - 1, y) not in fin_m or (x, y - 1) not in fin_m else hx('#a87a1c')
    top, bot = cols(m)
    gem = ("GGGg", "GHMD", "gMDD")                                                              # one scale: a jade gem set in gold
    tones = (('#8ad8a8', '#248a58', '#145a3c'), ('#a8f0c4', '#34a06a', '#1c6a48'), ('#d0fae0', '#5ac08a', '#2e8a5e'))
    for x, y in m:                                                                              # its great scales, row on row
        h = (y + .5 - top[x]) / max(1, bot[x] + 1 - top[x])
        if x > 35:                                                                              # (but not on its head)
            c = '#2a8656' if h < .3 else '#36a068' if h < .72 else '#5abf86'
            sp.img.p[y][x] = hx(c)
            continue
        r = (y - 13) // 3
        ch = gem[(y - 13) % 3][(x + (r % 2) * 2) % 4]
        H, M, D = tones[0 if h < .34 else 1 if h < .7 else 2]
        sp.img.p[y][x] = hx({'G': '#f4cc54', 'g': '#a87a1c', 'H': H, 'M': M, 'D': D}[ch])
    for x, y in m:                                                                              # rim light, and a shadow along its belly
        if (x, y - 1) not in m:
            sp.img.p[y][x] = blend(sp.img.p[y][x], '#ffffff', .3)
        elif (x, y + 1) not in m:
            sp.img.p[y][x] = blend(sp.img.p[y][x], '#0a2a1a', .3)
    sp.blob(["36.6,19.6 32,23 27.4,25.2 29,25.8 34,24.2 37.4,21.6"], F, FH, FL)                  # the long pectoral fin
    sp.outline(OUT)
    for k in range(9):                                                                          # the gill plate, edged in gold
        sp.img.put(35 + (1 if 2 <= k <= 6 else 0), 14 + k, hx('#f0c850' if k % 3 else '#fff0a0'))
    for x in range(36, 42):                                                                     # a gold line along its cheek
        sp.img.put(x, 20 - (x - 36) // 3, hx('#d8b040'))
    sp.img.rect(38, 15, 39, 16, hx('#ffe070'))                                                  # a big gold eye
    sp.img.put(39, 16, hx('#12090c'))
    sp.img.put(38, 16, hx('#8a5a10'))
    sp.img.put(38, 15, hx('#fff8d0'))
    for k in range(4):                                                                          # the steep mouth, turned up
        sp.img.put(42 - k // 2, 15 + k, hx('#0e2a1a'))
    sm = {(x, y) for y in range(36) for x in range(48) if sp.img.p[y][x][3]}
    aura(s, sm, ((1.5, '#c8f0a0', .3), (3.5, '#a0e0a0', .16)))                                  # the jade glowing in the water
    sp.onto(s)
    for pts in (((42, 17), (44, 15), (46, 13)), ((41, 18), (44, 17), (47, 16))):                 # the two barbels on its chin
        lines(s, pts, '#f0d070')
    for x, y in ((19, 16), (28, 17), (13, 19)):
        sparkle(s, x, y, hx('#ffffff'), hx('#c8f8a0'))
    for x, y in ((40, 7), (6, 12), (28, 6)):
        sparkle(s, x, y, hx('#fff8c0'), hx('#a8e080'))
    bubbles(s, ((46, 10), (47, 6)))
    return s


# ----------------------------------------------------------- Stonejaw Catfish
def stonejaw_catfish():
    s = scenes.water(64, 'under')
    s.bands([(0, '#7e7650'), (5, '#706846'), (11, '#625a3e'), (17, '#544c34'), (23, '#463e2c'), (29, '#383224')])  # a deep, muddy river bed
    for x0 in (2, 18, 34):                                                                      # what light gets down so deep
        for y in range(0, 28):
            xx = x0 + y // 4
            for w in range(3):
                if 0 <= xx + w < 48 and (xx + w + y) % 2 == 0:
                    s.put(xx + w, y, blend(s.p[y][xx + w], '#e0d8a8', .14 * (1 - y / 30)))
    for cx, cy, rx, ry, c in ((3, 24, 6, 6, '#5e5440'), (45, 22, 5, 6, '#5a503c')):
        stone(s, cx, cy, rx, ry, c, lit=.1, shade=.2)                                           # boulders further off, dim in the murk
    for x in range(48):                                                                         # the mud
        for y in range(31 - int(1 + 1.2 * abs(math.sin(x * .27 + 2))), 36):
            s.put(x, y, '#3a3020' if (x * 3 + y) % 5 else '#4a3e2a')
    for cx, cy, rx, ry, c in ((3, 33, 6, 3.6, '#6a6452'), (44, 33.4, 6, 3.2, '#66604e'), (17, 35, 4, 2, '#5e584a'), (31, 35, 3.6, 1.8, '#6a6452')):
        pts = stone(s, cx, cy, rx, ry, c, lit=.22)
        for x, y in pts:                                                                        # silt settled on them
            if (x, y - 1) not in pts and (x + y) % 3:
                s.put(x, y, '#8a8266')
    rnd = lcg(64)
    for _ in range(40):                                                                         # silt drifting in the water
        x, y = int(next(rnd) * 48), int(next(rnd) * 30)
        s.put(x, y, blend(s.p[y][x], '#c8b888', .3 if next(rnd) < .7 else .5))
    P = Pose2(24, 20, 0, 0, sc=.93)                                                             # (drawn a little smaller than its shapes)

    def at(x, y):
        return P.px(x + .5, y + .5)
    sp = layer()
    F, FH, FL = '#3e3226', '#5e4e3a', '#221a12'
    sp.blob([P.shape("8,20.4 2.6,16 1,17.6 1,23.6 2.6,25.4 8,22")], F, FH, FL)                      # the small round tail
    sp.blob([P.shape("8,22.4 30,26.8 28.6,30.4 18,30 9.6,26.8")], '#382e22', '#544634', '#1e1810')  # the long fin under it
    shape = "46.8,22 46.4,17.6 44,14.4 38,13 30,13.6 22,15 15,16.8 9,18.6 6,20 6,22.4 9,23.8 15,25.2 22,26.6 30,27.6 38,27.6 43.4,26.4 46.4,24.4"
    m = body(sp, [P.shape(shape)], [(.34, '#3a3024'), (.6, '#55472f'), (.82, '#8a7656'), (1, '#c4b08a')], rim=.14)
    rnd = lcg(65)
    for _ in range(40):                                                                         # its skin mottled, like the mud it lies in
        x, y = 8 + int(next(rnd) * 34), 17 + int(next(rnd) * 8)
        for q in ((x, y), (x + 1, y)):
            if q in m and (q[0], q[1] + 2) in m and (q[0], q[1] - 1) in m:
                sp.img.p[q[1]][q[0]] = blend(sp.img.p[q[1]][q[0]], '#20180e' if next(rnd) < .6 else '#7a6a4a', .6)
    S, SH, SL = '#9a988a', '#d4d2be', '#5a5850'
    stones = []
    for cx, cy, rx, ry in ((12, 17.4, 2.8, 2), (17.4, 15.6, 3.4, 2.6), (23.4, 13.8, 3.8, 3), (30.4, 12.6, 4.4, 3.4), (37.4, 12.4, 4.2, 3.2)):
        stones.append(sp.blob([E(*P.at(cx, cy), rx * P.sc, ry * P.sc)], S, SH, SL, hd=1, ld=2))  # its back grown into boulders
    head = sp.blob([P.shape("37,12.6 42,11.6 45.6,13.4 47.4,17 47.4,21 44,21.6 38,21 35,18")], '#7e7c70', SH, SL, hd=1, ld=1)   # and its head into a great stone
    for pts in (((39, 12), (40, 14), (39, 16), (37, 18)), ((44, 13), (44, 15), (46, 17)), ((40, 19), (43, 18), (47, 19))):
        pts = [at(*q) for q in pts]
        lines(sp.img, pts, '#3a3832')                                                           # cracks across it
        for x, y in pts[1:]:
            if (x + 1, y) in head:
                sp.img.put(x + 1, y, hx('#b8b6a4'))
    jaw = sp.blob([P.shape("35.6,21.6 44,21.4 47.8,21.8 47.4,24.6 43,26.6 37,25.8")], '#7a786c', '#aeac9c', '#4a4840')   # the stone jaw under it, jutting
    lines(sp.img, [at(42, 22), at(41, 24), at(42, 25)], '#3a3832')
    allst = set(head) | jaw
    for st in stones:
        allst |= st
    M, MH, ML = '#5a8a2e', '#8abc4a', '#3a6a1e'
    top, _ = cols(allst)
    for x in range(9, 46):                                                                      # moss grown over the stones
        if x not in top:
            continue
        h = 2 if math.sin(x * 1.3) + math.sin(x * .41) > .3 else 1 if math.sin(x * .8 + 1) > -.4 else 0
        for y in range(top[x], top[x] + h):
            sp.img.p[y][x] = hx((MH, M, ML)[(x + y) % 3] if y == top[x] else (M, ML)[(x * 3 + y) % 2])
    for x, y in ((14, 18), (20, 16), (27, 15), (33, 14), (25, 16)):                            # lichen, pale, in spots
        if at(x, y) in allst:
            sp.img.put(*at(x, y), hx('#c8c8a0'))
    for x, y in ((24, 16), (31, 15), (39, 18), (18, 17)):                                     # and flecks of quartz in the stone, glinting
        if at(x, y) in allst:
            sp.img.put(*at(x, y), hx('#f4f4e8'))
    sp.blob([P.shape("27.6,9.6 28.6,7 30.4,9.4")], M, MH, ML)                                       # tufts of weed on top
    sp.blob([P.shape("36,9.6 37.4,7.8 38.4,9.8")], M, MH, ML)
    sp.blob([P.shape("37.6,23.6 32,29.4 33.6,30.2 39.6,26")], F, FH, FL)                            # pectoral fin
    sp.outline(OUT)
    _creases(sp, '#2a2822')
    ex, ey = at(41, 15)
    for dx, dy in ((-1, 0), (2, 0), (-1, 1), (2, 1), (0, -1), (1, -1), (0, 2), (1, 2)):
        if sp.img.get(ex + dx, ey + dy) != hx(OUT):
            sp.img.put(ex + dx, ey + dy, blend(sp.img.get(ex + dx, ey + dy), '#ff9a30', .5))
    sp.img.rect(ex, ey, ex + 1, ey + 1, hx('#ffb040'))                                          # a small eye, glowing amber deep in the rock
    sp.img.put(ex + 1, ey + 1, hx('#3a1a08'))
    sp.img.put(ex, ey, hx('#fff0b0'))
    my = at(40, 21)[1]
    for x in range(at(36, 21)[0], 48):                                                          # the wide mouth, and its blunt stone teeth
        if sp.img.get(x, my)[3]:
            sp.img.put(x, my, hx('#1a1610'))
    for x in (39, 42, 45, 47):
        q = (at(x, 21)[0], my)
        if sp.img.get(*q)[3]:
            sp.img.put(*q, hx('#d8d4c0'))
    sm = {(x, y) for y in range(36) for x in range(48) if sp.img.p[y][x][3]}
    aura(s, sm, ((1.5, '#c8c48e', .26), (3.5, '#aaa676', .14)))                                 # a faint light on the silt round it
    sp.onto(s)
    for pts, c in ((((46, 19), (47, 14), (46, 9), (42, 6), (36, 5), (30, 6)), '#d8c898'),      # its long whiskers, one swept back over its head
                   (((46, 21), (47, 25), (47, 30), (44, 33), (38, 34)), '#d8c898'),            # one trailing under it
                   (((43, 25), (43, 28), (41, 30)), '#b8a878'), (((40, 25), (39, 28), (37, 30)), '#b8a878')):
        lines(s, [at(*q) for q in pts], c)
    for x, y in ((46, 18), (46, 17), (47, 22)):                                                 # thick at the root
        s.put(*at(x, y), '#d8c898')
    for x, y in ((21, 9), (12, 11), (6, 4)):
        sparkle(s, x, y, hx('#f0f0c0'), hx('#8abc4a'))
    for x, y in ((16, 8), (27, 5), (33, 8), (9, 14), (39, 3), (24, 10)):                         # spores off its moss, glowing as they drift
        s.put(x, y, '#d8f890' if (x + y) % 2 else '#a8e060')
    bubbles(s, ((44, 3), (42, 1)))
    return s


def carp_scales(sp, m, P, u0, u1, v0, v1, ramp, rim, lit, stamp=((-1, 0), (-1, 1), (0, 1))):
    """A carp's body (drawn level and laid out by P) coloured by height from `ramp`, back to belly, and its
    scales over it in rows: each one's free edge, toward the tail, in `rim` (the pixels of `stamp`), its middle lit
    in `lit`. (Stamped the same at every scale, so they stay even when the fish is turned.)"""
    def at(v, cols):
        return cols[min(len(cols) - 1, max(0, int((v - v0) / (v1 - v0) * len(cols))))]
    for x, y in m:
        u, v = P.local(x, y)
        k = (v - v0) / (v1 - v0) * len(ramp)
        if k - int(k) > .75 and (x + y) % 2:
            k += 1
        sp.img.p[y][x] = hx(ramp[min(len(ramp) - 1, max(0, int(k)))])
    for j in range(7):
        for i in range(9):
            u, v = u0 + 1.6 + i * 3.4 + (j % 2) * 1.7, v0 + 2 + j * 2.8
            if not u0 < u < u1:
                continue
            cx, cy = P.px(u, v)
            for dx, dy in stamp:
                q = (cx + dx, cy + dy)
                if q in m and (q[0], q[1] - 1) in m and (q[0] - 1, q[1]) in m and (q[0] + 1, q[1] + 1) in m:
                    sp.img.p[q[1]][q[0]] = hx(at(v, rim))
            if (cx, cy) in m:
                sp.img.p[cy][cx] = hx(at(v, lit))
    for x, y in m:                                                                              # rim light, and a shadow along its belly
        if (x, y - 1) not in m or (x - 1, y) not in m and (x - 1, y - 1) not in m:
            sp.img.p[y][x] = blend(sp.img.p[y][x], '#ffffff', .3)
        elif (x + 1, y + 1) not in m or (x, y + 1) not in m:
            sp.img.p[y][x] = blend(sp.img.p[y][x], '#4a0e06', .3)


# ------------------------------------------------------------ Dragon Gate Carp
def dragon_carp():
    s = scenes.water(65, 'under')
    s.bands([(0, '#4e6aaa'), (3, '#6a84bc'), (6, '#8e9ec8'), (9, '#b8b4c8'), (12, '#dcc8b8')])      # the sky at dawn
    scenes.halo(s, 39, 6, 13, '#e8d0b0')                                                        # the sun rising behind the gate
    scenes.halo(s, 39, 6, 8, '#f8e4b8')
    scenes.halo(s, 39, 6, 4.4, '#fff4d8')
    for x in range(48):                                                                         # far peaks, blue in the haze
        h = 4 + round(2.4 * math.sin(x * .21 + 1) + 1.4 * math.sin(x * .53))
        for y in range(15 - h, 16):
            s.put(x, y, '#8aa2c8' if y > 15 - h else '#a4badc')
    for x in range(48):                                                                         # the cliffs the river falls between
        if x < 29:
            top = 12 + round(math.sin(x * .7) * .8) - (2 if x < 10 else 0) + (x - 22 if x > 22 else 0) // 2
            for y in range(top, 31):
                s.put(x, y, '#3a4a4a' if (x * 3 + y * 2) % 7 else '#46585a')
            s.put(x, top, '#5a8a4a')
            s.put(x, top + 1, '#4a7a42' if x % 2 else '#3a4a4a')
    for px_, base, hgt in ((4, 10, 7), (12, 12, 5), (19, 12, 6)):                               # pines on them
        for i in range(hgt):
            w = (hgt - i) // 2
            for x in range(px_ - w, px_ + w + 1):
                s.put(x, base - i, '#24402e' if x <= px_ else '#1a3024')
    s.rect(29, 9, 47, 13, '#5a86b8')                                                            # the river above, running to the edge,
    for x in range(29, 48):
        if (x * 3) % 5 < 2:
            s.put(x, 10 + x % 2, '#9ac0e4')
        if 34 < x < 44:                                                                         # the dawn shining on it through the gate
            for y in range(9, 13):
                if (x + y) % 2 == 0 or 36 < x < 42:
                    s.put(x, y, '#ffe8a8' if (x * 3 + y) % 4 else '#fff8e0')
    for x in range(29, 48):                                                                     # the falls, pouring off the edge
        for y in range(13, 31):
            w = (x * 5 + y // 3 + (x // 3) * 2) % 8
            s.put(x, y, '#f0f8ff' if w < 2 else '#c0daf0' if w < 4 else '#90b8e0' if w < 6 else '#7aa4d4')
        s.put(x, 13, '#ffffff')
    for y in range(13, 31):
        s.put(28, y, '#2e3c3e')
    S, SH, SL = '#8c8a7e', '#c0beb0', '#5a5850'                                                 # the Dragon Gate: a stone arch over the falls
    for x0 in (32.4, 43.4):
        paint(s, ["%s,5.6 %s,5.6 %s,13.6 %s,13.6" % (x0, x0 + 2.6, x0 + 2.6, x0)], S, SH, SL)
    paint(s, ["31,7.6 48,7.6 48,8.8 31,8.8"], S, SH, SL)                                        # the lower beam
    paint(s, ["30,3.4 48,3.4 48,5.8 30.6,5.8"], S, SH, SL)                                      # the great beam
    paint(s, ["30.4,1 47,1 48.6,0 48,3.2 29.4,3.2 28.4,-.2"], '#3a5a5a', '#5a8078', '#243a3a')    # its roof, the eaves turned up
    for x in range(30, 48, 2):
        s.put(x, 3, '#2a4444')
    paint(s, ["37.4,3.6 41.6,3.6 41.6,5.8 37.4,5.8"], '#e0b040', '#fff0a0', '#a07418')           # a gold plaque on it
    for x, y in ((38, 4), (38, 5), (40, 4), (40, 5)):
        s.put(x, y, '#6a4a10')
    for x in range(48):                                                                         # the pool below, foaming
        for y in range(31, 36):
            s.put(x, y, '#4a7ab0' if (x + y) % 3 else '#5a8ac0')
    for y in range(28, 36):
        for x in range(48):
            w = math.sin(x * .7 + y * 1.1) + math.sin(x * .23 - y * .5)
            if w > (1.3 if y > 31 else .9) and x > 24:
                s.put(x, y, '#ffffff' if w > 1.6 else '#d8ecfa')
    P = Pose2(20.4, 20.4, -32, .01, sc=.78)
    sp = layer()
    R, RH, RL = '#e0401a', '#ff8a3a', '#8a1a10'

    def flowing(pts):
        fm = sp.blob([P.shape(pts)], R, RH, RL)
        for x, y in fm:                                                                         # gold toward their edges, red at the root
            if any((x + i, y + j) not in fm for i, j in ((1, 0), (-1, 0), (0, 1), (0, -1))):
                sp.img.p[y][x] = hx('#ffd050' if (x - 1, y) not in fm or (x, y - 1) not in fm else '#e88a20')
            elif any((x + i, y + j) not in fm for i, j in ((2, 0), (-2, 0), (0, 2), (0, -2))) and (x + y) % 2:
                sp.img.p[y][x] = hx('#ff9a30')
        return fm
    tail = flowing("11,18.6 6,13.4 1.6,8 -2.4,4 -4.6,5.4 -2.6,9.6 0,14 1.4,18.2 -.4,22.6 -3,26.6 -3.6,29.6 0,28.6 4,25 7.6,22 11,20.2")   # a long flowing tail, like a dragon's
    for x, y in tail:                                                                           # its rays, streaming out
        u, v = P.local(x, y)
        if round(math.atan2(v - 18.8, u - 12) * 7) % 2 == 0 and sp.img.p[y][x] == hx(R):
            sp.img.p[y][x] = hx('#f06a24')
    flowing("35,9.4 31,5 28,7 24,4.4 21.4,6.8 18,5.6 15.6,8.6 12,9.6 11.4,14 18,11.4 28,9.2")    # its crest, like a mane, down its back
    flowing("16,23.6 14.6,28 18,30 20.6,26.4 22,24.6")
    flowing("28,26.4 27.4,30.6 31,32 31.6,27.6")
    shape = "46.4,16.4 44.6,12.6 40,9.8 32,8.6 24,9 17,11.8 12.4,15.6 11,18.8 12.4,21.8 17,24.6 24,26.6 31,27.2 37,25.8 42,23 45.4,19.6"
    m = sp.mask([P.shape(shape)])
    carp_scales(sp, m, P, 12, 34, 8.6, 27.2,
                ('#b82a14', '#e0501a', '#f08a20', '#f8b830', '#ffd860', '#ffeaa0'),
                ('#7a1a0c', '#a8300e', '#c0521a', '#d07a1c', '#d89a30', '#e0b060'),
                ('#f06a2a', '#ff9a40', '#ffc050', '#ffe080', '#fff0b0', '#fffae0'))
    flowing("36,20.6 32,24.6 30,28 34,26.6 37.4,22.6")                                          # pectoral fin, flowing too
    sp.outline(OUT)
    _creases(sp, '#8a2a10')
    for k in range(10):                                                                         # gill cover
        sp.img.put(*P.px(35.8 + (1 if 2 <= k <= 6 else 0), 11 + k * 1.3), hx('#a8300e'))
    horns = layer()
    for path in ("40.4,10.6,1.1 39.6,7.4,.9 38,4.6,.7 36.6,3.4,.55", "39.6,7.4,.7 41.6,5.4,.55",     # two small dragon's horns, budding,
                 "43.4,12,1 44.2,8.6,.8 44.6,5.8,.6 46,4.4,.5", "44.2,8.6,.6 46.4,8,.5"):             # branching like antlers
        horns.blob([E(*P.at(e[1], e[2]), e[3] * P.sc + .2) for e in _tube(path)], '#f8e8b8', '#fffcf0', '#b89a64')
    horns.outline(OUT)
    sp.img.paste(horns.img)
    ex, ey = P.px(41.4, 14)
    sp.img.rect(ex - 1, ey - 1, ex + 1, ey + 1, hx('#ffe070'))                                  # a great gold eye, under a fierce brow
    sp.img.rect(ex, ey, ex + 1, ey + 1, hx('#12090c'))
    sp.img.put(ex - 1, ey - 1, hx('#ffffff'))
    for dx in (-2, -1, 0, 1):
        sp.img.put(ex + dx, ey - 2 + (1 if dx == -2 else 0), hx('#7a1408'))
    for u in range(43, 47):                                                                     # the mouth
        sp.img.put(*P.px(u, 18.6), hx('#5a1008'))
    sm = {(x, y) for y in range(36) for x in range(48) if sp.img.p[y][x][3]}
    aura(s, sm, ((1.4, '#ffe8a0', .32), (3.2, '#ffd070', .14)))                                 # a golden light round it
    sp.onto(s)
    for pts in ((P.at(45.6, 18.4), P.at(49, 21), P.at(50, 26), P.at(47, 30), P.at(49, 34)),     # long whiskers, a dragon's, flowing back
                (P.at(44.6, 19.4), P.at(45.6, 23.4), P.at(43.6, 27), P.at(44.6, 31))):
        trail(s, [(x + 1, y + .6) for x, y in pts], '#b8640e', .9, .7, sm)
        trail(s, pts, '#ffc838', 1, .85, sm)
    for u, v in ((22, 14.6), (28, 20.6), (17, 18.6), (31, 13.4)):                               # its scales glinting
        q = P.px(u, v)
        if q in m:
            s.put(*q, '#ffffff')
    for x, y in ((7, 33), (3, 30), (11, 34), (1, 27), (9, 31)):                                 # spray thrown off its tail
        s.put(x, y, '#ffffff')
    for x, y in ((16, 3), (6, 8), (46, 20)):
        sparkle(s, x, y, hx('#ffffff'), hx('#ffe080'))
    return s


CARDS = {'wisp_eel': wisp_eel, 'thunder_salmon': thunder_salmon, 'jade_arowana': jade_arowana,
         'stonejaw_catfish': stonejaw_catfish, 'dragon_carp': dragon_carp}
