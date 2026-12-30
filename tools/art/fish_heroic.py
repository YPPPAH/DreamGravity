"""The Heroic fish of the Lake: its grandest fish of fantasy, a rarity above the Epic ones (js/data/cards.js,
2026-12-30). Drawn by hand like the Epic ones (fish_epic.py): 48x36, a scene of their own water.
    Crowned Carp      a royal lake at dusk, gold light from above, lily pads overhead
    Aurora Sturgeon   a dark northern lake under the northern lights, ice overhead
    Phoenix Koi       a warm pond, faint steam, embers drifting up
    Moonveil Ray      a moonlit sandy lake bed under a moonbeam
    Lake Leviathan    a deep murky lake with a sunken stone ruin
Each fish is a Sprite of its own (or a fin layer under a body layer), outlined, shaded from the upper left,
with glowing details drawn last; what is painted straight on the water stays out of the card's silhouette.
"""
import math  # noqa: F401 (the drawings use it)

import creatures_water as _water
import fish as _fish
from px import Img

globals().update({k: v for k, v in vars(_water).items() if not k.startswith('__') and k != 'CARDS'})

N4 = ((1, 0), (-1, 0), (0, 1), (0, -1))


def _layer():
    return Sprite(48, 36, 0, 0, 1)


def _reach(src, into, most=40):
    """How far (in steps) each pixel of `into` is from the pixels of `src`."""
    dist = {p: 0 for p in src}
    frontier = list(src)
    for d in range(1, most):
        nxt = []
        for x, y in frontier:
            for dx, dy in N4:
                q = (x + dx, y + dy)
                if q in into and q not in dist:
                    dist[q] = d
                    nxt.append(q)
        frontier = nxt
        if not frontier:
            break
    return dist


def _veils(fins, body, ramp_, rays=(), ray_c=None, far=12, ray_span=(2, 7), rel=None):
    """Fins on a layer of their own, coloured by how far they reach from the body (dark at the root, light
    at the tips, dithered between), with rays; outlined. With `rel`, each fin runs the whole ramp from root
    to tip, as if it were `rel` long. Returns (layer, fin pixels, body pixels, distance)."""
    fs = _layer()
    fm = fs.mask(fins)
    bm = fs.mask(body)
    dist = _reach(bm, fm)
    if rel:
        for f in fins:                                                                 # each fin to its own length
            own = fs.mask([f]) - bm
            most = max([dist.get(p, 0) for p in own] or [1])
            for p in own:
                if p in dist:
                    dist[p] = dist[p] * rel / most
    for (x, y) in fm:
        k = dist.get((x, y), far) + (.9 if (x + y) % 2 else 0)
        fs.img.p[y][x] = hx(next(c for lim, c in ramp_ if k < lim))
    for (x0, y0), (x1, y1) in rays:
        for i in range(25):
            t = i / 24
            p = (round(x0 + (x1 - x0) * t), round(y0 + (y1 - y0) * t))
            d = dist.get(p, 0)
            if p in fm and p not in bm and ray_span[0] <= d <= ray_span[1]:
                if ray_c:
                    fs.img.p[p[1]][p[0]] = hx(ray_c)
                else:                                                                  # a step darker than the fin there
                    i_ = next(k for k, (lim, c) in enumerate(ramp_) if d < lim)
                    fs.img.p[p[1]][p[0]] = hx(ramp_[max(0, i_ - 2)][1])
    fs.outline(OUT)
    return fs, fm, bm, dist


def _over(top, under, crease):
    """Lay the `top` layer over `under`; where top's outline falls on under's colour it becomes a softer crease."""
    for y, row in enumerate(top.img.p):
        for x, q in enumerate(row):
            if not q[3]:
                continue
            u = under.img.get(x, y)
            if q == hx(OUT) and u[3] and u != hx(OUT):
                under.img.p[y][x] = hx(crease)
            else:
                under.img.p[y][x] = q
    return under


def _soft_edge(sp, light, c):
    """Outline pixels touching any of the `light` colours turn to `c`: the glow eats the dark line."""
    lit = {hx(q) for q in light}
    for y, row in enumerate(sp.img.p):
        for x, q in enumerate(row):
            if q == hx(OUT) and any(sp.img.get(x + i, y + j) in lit for i, j in N4):
                row[x] = hx(c)


def _ell(s, cx, cy, rx, ry, c):
    """A filled ellipse painted straight on the water (so it stays out of the silhouette)."""
    for y in range(36):
        for x in range(48):
            if ((x + .5 - cx) / rx) ** 2 + ((y + .5 - cy) / ry) ** 2 <= 1:
                s.put(x, y, c)


def _spark(s, x, y, core='#ffffff', arm='#ffe486'):
    s.put(x, y, core)
    for dx, dy in N4:
        s.put(x + dx, y + dy, arm)


# --------------------------------------------------------------- Crowned Carp
def crowned_carp():
    s = Img(48, 36)
    s.bands([(0, '#f6c060'), (2, '#d08a5e'), (4, '#9a5a6a'), (8, '#74466a'), (13, '#583a64'), (19, '#44305c'), (25, '#33284e'), (30, '#261f42')])
    for y in range(3, 31):                                                                             # gold light slanting in from the upper left
        for x in range(48):
            t = (x + .5 + 9 - y * .55)
            if (t % 11) < 3.2 and (x + y) % 2 == 0:
                s.put(x, y, blend(s.p[y][x], '#ffc870', .34 * (1 - y / 32)))
    for x in range(48):                                                                                # the surface seen from below, lit by the dusk
        s.put(x, 0, '#ffe6a8' if (x * 5) % 7 < 4 else '#fcd284')
    for cx, cy, rx, ry in ((6, .4, 7.4, 2.8), (24, -.2, 4.6, 2.2), (40, .6, 6.6, 2.8)):                  # lily pads overhead, dark against the glow
        _ell(s, cx, cy, rx, ry, '#24362c')
        _ell(s, cx - .8, cy - .6, rx * .7, ry * .5, '#30483a')
        s.put(int(cx), int(cy + ry) - 1, '#1a2820')
        for y in range(int(cy + ry) + 1, 31, 2):                                                       # and their stems, faint
            x = int(cx) + round(math.sin(y * .35 + cx))
            s.put(x, y, blend(s.p[y][x], '#24362c', .4))
    for x, y, c in ((39, 0, '#ffb4cc'), (40, 0, '#ffe0ec'), (41, 0, '#ffb4cc'), (40, 1, '#ffe486'), (39, 1, '#e890b0'), (41, 1, '#e890b0')):
        s.put(x, y, c)                                                                                 # a lotus on a pad, glowing through
    for y in range(31, 36):                                                                            # the dim lake bed
        for x in range(48):
            s.put(x, y, blend(s.p[y][x], '#140f26', .55 if y > 31 else .3))
    for x in range(48):
        if (x * 7) % 9 == 0:
            s.put(x, 32 + x % 3, '#5a4458')
    scenes.halo(s, 36.5, 7, 10, '#6e4a70')                                                             # the crown's glow in the water
    scenes.halo(s, 36.5, 6.5, 6.5, '#8a5a76')
    for x0, hgt, ph in ((3, 12, 0), (6, 8, 2), (45, 11, 1)):                                           # reeds in the dusk, faint
        for i in range(hgt):
            s.put(x0 + round(math.sin((i + ph) * .6)), 32 - i, '#3e3a5e' if i % 3 else '#4e4a6e')

    G, GL = '#eaa52e', '#a8641a'
    fins = ["13.6,17.2 10,13.2 6.6,9 3.6,6 1.6,7 1.4,11.4 3,15.6 4.8,19 3,22.6 1.4,26.8 1.6,31 3.6,32 6.6,29 10,25 13.6,21.2",   # fanned tail
            "28.8,12.4 28,7.4 26,3.4 23.6,4.4 21.4,3.4 19,5 16.8,4.8 14.8,7.4 12.6,8.2 14.4,13",                            # tall dorsal, scalloped
            "33.6,20.6 30.4,23.2 27.4,27.4 26.8,30.6 29.6,30.6 32.6,27.6 35,23.8",                                           # pectoral
            "24.6,24.8 21.4,27.4 19.4,31 21.8,31.6 25.4,29 27,25.8",                                                         # pelvic
            "18,23.6 15.6,26.2 14.2,29.6 16.6,29.8 19.6,27 20.6,24.8"]                                                       # anal
    body = ["43,19.4 41.6,15.8 37.8,13 31,11.6 23.6,11.8 17.6,13.4 14,16 12.4,19 13.8,22.2 17.8,24.4 24.6,25.6 32.4,25.2 38.6,23.4 42.4,21.4"]
    ramp_ = ((2, '#8e1e2e'), (4, '#c0302e'), (6, '#e2522e'), (8, '#f6863a'), (10, '#ffbe52'), (12, '#ffe486'), (99, '#fff6d0'))
    rays = (((12, 17), (3, 6)), ((12, 18), (2, 12)), ((12, 19), (4, 19)), ((12, 20), (2, 26)), ((12, 21), (3, 32)),
            ((27, 12), (26, 4)), ((24, 12), (21, 4)), ((21, 12), (17, 5)), ((18, 13), (14, 8)),
            ((33, 21), (28, 29)), ((24, 25), (21, 30)), ((19, 24), (15, 28)))
    fs, fm, bm, dist = _veils(fins, body, ramp_, rays, None, ray_span=(2, 13))
    _soft_edge(fs, ('#fff6d0', '#ffe486'), '#8a5a3a')

    sp = _layer()
    m = _fish.body(sp, body, [(.22, '#c8761c'), (.5, G), (.8, '#f8c850'), (1, '#ffe6a0')], rim=.3)   # gold, the back deeper, the belly pale
    top, bot = _fish.cols(m)
    for x, y in m:                                                                                     # rows of gold scales, each a small cup
        if not (15 <= x <= 35) or any(q not in m for q in ((x - 1, y - 1), (x + 1, y + 1), (x, y + 1), (x, y - 1))):
            continue
        cx, cy = (x + ((y // 3) % 2) * 2) % 4, y % 3
        if cy == 2 and cx == 1:
            sp.img.p[y][x] = blend(sp.img.p[y][x], '#7a3c0c', .4)
        elif cy == 1 and cx in (0, 2):
            sp.img.p[y][x] = blend(sp.img.p[y][x], '#7a3c0c', .25)
        elif cy == 0 and cx == 1:
            sp.img.p[y][x] = blend(sp.img.p[y][x], '#fff6cc', .6)
    for x, y in m:                                                                                     # a sheen along the upper back
        if 17 <= x <= 33 and y == top[x] + 2 and (x + y) % 3:
            sp.img.p[y][x] = blend(sp.img.p[y][x], '#fff8d8', .55)
    sp.outline(OUT)
    _fish.gill(sp, 35, 14, 23, GL)
    sp.img.rect(38, 15, 39, 16, hx('#12090c'))                                                         # eye, ringed in gold
    for x, y in ((38, 14), (39, 14), (37, 15), (40, 15), (37, 16), (40, 16), (38, 17), (39, 17)):
        sp.img.put(x, y, hx('#ffe070'))
    sp.img.put(38, 15, hx('#ffffff'))
    sp.img.put(43, 20, hx('#6a3810'))                                                                  # mouth
    sp.img.put(42, 20, hx('#6a3810'))

    cr = _layer()                                                                                      # the crown-shaped crest of fins, on its own
    crown = "32,13 31.8,8.8 32.2,5.2 34.2,8 36.2,3.6 38.2,8 40.2,5.2 40.6,9.4 40.8,13.8"
    cm = cr.blob([crown], '#ffd24a', '#fff3a8', '#c08420')
    cr.outline(OUT)
    for x, y in cm:                                                                                    # its band
        if y in (9, 10) and cr.img.p[y][x] != hx(OUT):
            cr.img.p[y][x] = hx('#ffe070' if y == 9 else '#e09422')
    for x, y, c in ((33, 10, '#ff3a5a'), (36, 9, '#4a9aff'), (39, 10, '#3ae08a')):                     # gems in the band
        cr.img.put(x, y, hx(c))
    for x, y in ((32, 5), (36, 3), (40, 5)):                                                           # pearls on its points
        cr.img.put(x, y, hx('#ffffff'))
    _over(cr, sp, '#5a2a10')
    _over(sp, fs, '#8a4a1a')
    fs.onto(s)
    for pts in ([(43, 21), (45, 24), (45, 27), (43, 30), (40, 32), (37, 32)], [(41, 21), (41, 25), (39, 28), (36, 29)]):
        for a, b in zip(pts, pts[1:]):                                                                 # long flowing barbels
            s.line(a[0], a[1], b[0], b[1], '#ffe9a0')
    for x, y in ((7, 5), (45, 10), (13, 33), (46, 31), (26, 34)):                                      # gold motes
        s.put(x, y, '#ffe486')
    _spark(s, 44, 6, '#ffffff', '#d8a070')
    return s


# ------------------------------------------------------------ Aurora Sturgeon
AURORA = ('#b27cff', '#7a8cff', '#3ad6e0', '#3af0a0', '#7aff7a')        # violet at the tail, to teal, to green at the head


def _aurora(t, k=0):
    """The aurora's colour at `t` (0 tail, 1 head), lightened by `k`."""
    t = min(max(t, 0), 1) * (len(AURORA) - 1)
    i = min(int(t), len(AURORA) - 2)
    return blend(blend(AURORA[i], AURORA[i + 1], t - i), '#ffffff', k)


def aurora_sturgeon():
    s = Img(48, 36)
    s.bands([(0, '#123a48'), (6, '#0e2c3e'), (11, '#0b2234'), (17, '#08192a'), (23, '#061321'), (29, '#040d18')])
    for y in range(3, 27):                                                                             # the northern lights shining down through the ice, in curtains
        for x in range(48):
            w = x + 2.4 * math.sin(y * .32 + x * .15) - y * .25
            band = next(((c, min(w % 48 - a, b - w % 48)) for a, b, c in ((1, 8, '#3af0a0'), (17, 23, '#3ad6e0'), (32, 39, '#b27cff'))
                         if a <= w % 48 < b), None)
            if band and ((x + y) % 2 == 0 or band[1] > 1.5):
                s.put(x, y, blend(s.p[y][x], band[0], .26 * (1 - y / 28)))
    scenes.halo(s, 25, 19.5, 23, '#0c2636', ry=.42)                                                    # the plates' glow on the water around it
    edge = [round(3.6 + 1.2 * math.sin(x * .45) + .8 * math.sin(x * 1.3 + 1)) for x in range(48)]
    for x in range(48):                                                                                # the ice overhead, lit from above
        tint = _aurora(1 - x / 47, .5)
        for y in range(edge[x] + 1):
            c = '#e8faff' if y == 0 else blend('#9cd4e4', tint, .35) if y < edge[x] - 1 else blend('#5a9ab4', tint, .3)
            s.put(x, y, c)
        if x % 4 == 1:
            s.put(x, 0, blend('#e8faff', tint, .5))
    for x0, y0, x1, y1 in ((6, 0, 9, 2), (9, 2, 12, 1), (27, 0, 25, 2), (37, 1, 41, 2)):
        s.line(x0, y0, x1, y1, '#6a9ebc')                                                              # cracks in the ice
    for x in range(48):                                                                                # stones on the dark lake bed
        h = int(1 + 1.6 * abs(math.sin(x * .5 + 1)))
        for y in range(34 - h, 36):
            s.put(x, y, '#060e18')
        if (x * 5) % 7 == 0:
            s.put(x, 34 - h, '#1a3040')
    for x, y, c in ((4, 10, '#7affc0'), (44, 9, '#d0b0ff'), (13, 31, '#3ad6e0'), (31, 7, '#a8fff0'), (46, 29, '#7affc0'), (2, 28, '#b27cff')):
        s.put(x, y, c)                                                                                 # motes catching the light

    def t_(x):
        return (x - 6) / 34

    sp = _layer()
    B = '#33415e'
    F, FH, FL = '#2c3a58', '#4a5e86', '#161e30'
    tail = sp.blob(["8.6,16.6 5.6,12.8 2.8,8.2 0.4,4.4 0.4,8.6 1.4,12.8 2.4,17 2.6,19.8 1.2,23.2 0.4,25.8 3.4,24.8 6.2,22.2 8.6,20.8"], F, FH, FL)
    dors = sp.blob(["14.6,15 15.4,10.6 18.6,9.6 19,13.8"], F, FH, FL)                                 # dorsal fin, far back
    sp.blob(["13,22.2 12.2,26 16.2,24"], F, FH, FL)                                                    # anal fin
    sp.blob(["23,25 21.2,28.8 26.4,25.8"], F, FH, FL)                                                  # pelvic fin
    ridge = list(range(21, 40, 4))
    back = [(6.6, 17), (10, 15.4), (15, 13.6), (22, 12.2), (30, 11.8), (36, 12.8), (40, 14.6), (43.4, 16.8), (46.2, 18.6), (47.9, 19.4)]
    belly = [(47.9, 20), (45.6, 20.6), (42.6, 21.6), (39.6, 23.4), (35, 25), (30, 25.8), (22, 25.4), (15, 23.6), (10, 21.8), (6.6, 20.2)]
    body = [back + belly]
    m = _fish.body(sp, body, [(.3, B), (.62, '#41516f'), (1, '#64729a')], rim=.2, dith=False)                       # dark armoured hide
    top, bot = _fish.cols(m)
    for x, y in m:                                                                                     # the aurora catching its back
        k = y - top[x]
        if x >= 7 and k < 4:
            sp.img.p[y][x] = blend(sp.img.p[y][x], _aurora(t_(x)), (.6, .32, .2, .1)[k] if k < 2 or (x + y) % 2 else (.6, .32, .14, .06)[k])
    for x in ridge:                                                                                    # the dorsal row of plates, standing up as spikes
        y = top[x]
        for dx, dy in ((0, -1), (-1, 0), (0, 0), (1, 0), (0, -2)):
            sp.img.put(x + dx, y + dy, hx(B))
    sp.blob(["35,21.8 31,25 28.4,28.6 31.6,27.8 35.6,25.2 37.2,23.2"], F, FH, FL)                     # pectoral fin
    sp.outline(OUT)
    for x in ridge:                                                                                    # ... glowing
        y = top[x]
        sp.img.put(x, y - 2, _aurora(t_(x), .7))
        sp.img.put(x, y - 1, _aurora(t_(x), .35))
        sp.img.put(x, y, _aurora(t_(x)))
        sp.img.put(x - 1, y, _aurora(t_(x), .1))
        sp.img.put(x + 1, y, blend(_aurora(t_(x)), B, .4))
    for row, x0, x1, step in (('side', 9, 40, 3), ('belly', 14, 37, 4)):                               # the rows of plates along its side and belly
        for x in range(x0, x1):
            k = .46 if row == 'side' else .82
            y = round(top[x] + (bot[x] - top[x]) * k)
            c = _aurora(t_(x))
            sp.img.put(x, y, blend(c, B, .55))
            if (x - x0) % step == 1:                                                                   # each plate a small keeled shield
                sp.img.put(x, y, _aurora(t_(x), .65))
                sp.img.put(x + 1, y, _aurora(t_(x), .3))
                sp.img.put(x, y - 1, c)
                sp.img.put(x + 1, y - 1, blend(c, B, .3))
                sp.img.put(x, y + 1, blend(c, '#161e2e', .5))
                sp.img.put(x + 1, y + 1, blend(c, '#161e2e', .6))
    for x, y in tail | dors:                                                                           # the fins' edges glow too
        if sp.img.get(x, y - 1) == hx(OUT) or sp.img.get(x - 1, y) == hx(OUT):
            sp.img.put(x, y, blend(_aurora(t_(x) - .1), F, .45))
    for (x0, y0), (x1, y1) in (((7, 17), (2, 8)), ((7, 19), (2, 17)), ((7, 20), (2, 24))):              # tail rays
        for i in range(9):
            x, y = round(x0 + (x1 - x0) * i / 8), round(y0 + (y1 - y0) * i / 8)
            if (x, y) in tail and sp.img.get(x, y) in (hx(F), hx(FL)):
                sp.img.put(x, y, blend(F, _aurora(.05), .25))
    for x, y in ((5, 13), (3, 9), (7, 15)):                                                            # the plates running up the tail's long lobe
        if (x, y) in tail:
            sp.img.put(x, y, _aurora(.02, .4))
    _fish.gill(sp, 37, 15, 23, '#161e2e')
    sp.img.rect(40, 16, 41, 17, hx('#c8ffe0'))                                                         # small pale eye
    sp.img.put(41, 17, hx('#0a1a14'))
    sp.img.put(40, 16, hx('#ffffff'))
    sp.img.put(47, 19, hx('#9aaac8'))                                                                  # the snout's pale tip
    sp.onto(s)
    for x, n in ((41, 3), (43, 3), (44, 3), (46, 2)):                                                  # barbels under the snout
        y0 = 22 - (x - 41) // 2 + (1 if x == 41 else 0)
        for y in range(y0, y0 + n):
            s.put(x, y, '#c8fff0' if y == y0 + n - 1 else '#8aa0b8')
    return s


# ---------------------------------------------------------------- Phoenix Koi
def _turn(shape, cx, cy, deg, k=1):
    """A shape drawn level (head to the right, centred on 0,0) turned up by `deg`, `k` times its size, set at cx, cy."""
    a = math.radians(deg)
    pts = _pts(shape) if isinstance(shape, str) else shape
    return [(cx + k * (x * math.cos(a) + y * math.sin(a)), cy + k * (-x * math.sin(a) + y * math.cos(a))) for x, y, *_ in pts]


def _oval(cx, cy, rx, ry, n=24):
    return [(cx + rx * math.cos(2 * math.pi * i / n), cy + ry * math.sin(2 * math.pi * i / n)) for i in range(n)]


def phoenix_koi():
    s = Img(48, 36)
    s.bands([(0, '#5a3036'), (3, '#7a3a3a'), (5, '#4a2228'), (10, '#3a1a22'), (17, '#2e141e'), (24, '#24101a'), (30, '#1c0c14')])
    for x in range(48):                                                                                # the warm air over the pond, and its surface
        s.put(x, 1, blend('#5a3036', '#8a4a44', .5) if x % 2 else '#5a3036')
        s.put(x, 2, '#8a4a44')
        s.put(x, 3, '#ffc89a' if (x * 3) % 7 < 4 else '#e89070')
        if (x * 5) % 6 < 2:
            s.put(x, 4, '#a84a3e')
    for cx, ph, n in ((5, 0, 3), (17, 2, 2), (29, 1, 3), (42, 3, 2)):                                  # wisps of steam rising off it
        for y in range(3 - n, 3):
            x = cx + round(math.sin((y + ph) * 1.4) * 1.5)
            s.put(x, y, '#f0cfc4')
            s.put(x + 1, y, '#b8807a')
    CX, CY, A, K = 29, 18.5, 16, 1.08

    def T(shape):
        return _turn(shape, CX, CY, A, K)

    scenes.halo(s, CX + 1, CY, 21, '#3e1c24', ry=.7)                                                   # the koi's fire warming the water
    scenes.halo(s, CX + 1, CY, 15, '#52222a', ry=.7)
    for y in range(32, 36):                                                                            # the pond floor, dark
        for x in range(48):
            s.put(x, y, blend(s.p[y][x], '#0e0609', .5 if y > 32 else .3))
    for x, y in ((3, 34), (12, 33), (21, 35), (38, 34), (45, 33)):                                     # round pebbles
        s.put(x, y, '#4a2a30')
        s.put(x + 1, y, '#3a2028')

    body = T("13.4,0.6 12.4,-2.6 8.8,-5 2,-6 -4,-5.4 -9,-3.4 -12.6,-1.2 -13.6,0.6 -12.6,2.2 -8.6,4.2 -2,5.6 4,5.8 9,4.8 12.4,3")
    fins = [T(f) for f in (
        "-12.6,-1.6 -17,-4.8 -22,-8.4 -28,-10.4 -24.6,-6.6 -19,-2.6 -13,0",                       # the phoenix tail: an upper plume,
        "-13,-0.6 -19,-0.8 -25,0 -31,1.8 -25.4,2.8 -19,2 -13,1.4",                                  # a long middle one,
        "-12.6,0.8 -17,3.6 -21,7.6 -24,12.4 -20,9.8 -16.4,5.6 -12.6,2.4",                           # a lower one
        "-8,-3.6 -11.4,-7.6 -15.4,-9.6 -10.6,-9.2 -9.6,-12.8 -6,-8.4 -4.4,-12.6 -1.6,-8.2 1,-11.2 3.4,-6",   # crest of flames along the back
        "8,3.6 4.6,6.6 0,9 -5,10.6 -9.6,11 -5.4,12 -9,13.8 -3.6,13.4 -6,15.8 0.4,13.6 5,10 9.4,5",           # a wing of feathers for a pectoral fin
        "-4,5.4 -8,7.4 -12.6,8.2 -9,9.4 -11,11 -5.4,9.8 -1.6,6.6")]                                          # pelvic flame
    ramp_ = ((1.5, '#9a1628'), (3, '#d02e26'), (4.5, '#ee5624'), (6, '#ff8a2a'), (7.5, '#ffbc3a'), (9.5, '#ffe070'), (99, '#fff6c8'))
    rays = [(T(a)[0], T(b)[0]) for a, b in (
        ("-13,-0.6", "-27,-9.6"), ("-13,0.4", "-30,1.8"), ("-13,1.4", "-23,11.6"),
        ("-5,-5", "-14,-9.4"), ("-3,-5.6", "-9.6,-12"), ("0,-6", "-4.6,-12"), ("2,-6", "0.6,-10.6"),
        ("7,4", "-8.6,11.2"), ("7,4.4", "-8,13.4"), ("7.6,4.6", "-5,15.2"), ("-4,6", "-11.6,8.6"))]
    fs, fm, bm, dist = _veils(fins, [body], ramp_, rays, None, ray_span=(1, 9), rel=10.5)

    sp = _layer()
    W_, WH, WL = '#f2ece4', '#ffffff', '#d8aa98'
    m = sp.blob([body], W_, WH, WL, hd=2, ld=2)                                                        # white koi body
    for (cx, cy, rx, ry) in ((9.6, -3.8, 2.6, 1.8), (-1, -3, 5.6, 3.2), (-9.4, -0.6, 2.8, 2.2), (3, 3.8, 2.6, 1.4)):   # red patches
        for x, y in sp.mask([T(_oval(cx, cy, rx, ry))]) & m:
            lo = sp.img.p[y][x] == hx(WL)
            sp.img.p[y][x] = hx('#a82418' if lo else '#e43a1c')
            if (x - 1, y - 1) not in m or (x, y - 1) not in m:
                sp.img.p[y][x] = hx('#ff6a3a')
    sp.outline(OUT)
    _over(sp, fs, '#7a2418')
    img = fs.img
    ex, ey = (round(v) for v in T([(8.8, -1.2)])[0])
    img.rect(ex, ey, ex + 1, ey + 1, hx('#1a0a0a'))                                                    # dark eye, a spark in it
    img.put(ex, ey, hx('#fff0c0'))
    for dx, dy in ((-1, 0), (0, -1), (2, 1), (1, 2), (-1, 1), (2, 0)):
        if img.get(ex + dx, ey + dy) in (hx(W_), hx(WH), hx(WL)):
            img.put(ex + dx, ey + dy, hx('#ffb04a'))
    mx, my = (round(v) for v in T([(13, 1.2)])[0])
    img.put(mx, my, hx('#8a4a3a'))
    fs.onto(s)
    bx, by = (round(v) for v in T([(12.4, 2.8)])[0])
    for dx, dy in ((1, 1), (1, 2), (2, 3)):                                                            # barbel
        s.put(bx + dx, by + dy, '#ffe0b0')
    for x, y, c in ((1, 15, '#ffd24a'), (3, 11, '#ff8a2a'), (6, 8, '#ffb040'), (2, 7, '#ff6a2a'), (9, 5, '#ffe070'),
                    (5, 4, '#ff8a2a'), (13, 7, '#ff6a2a'), (2, 31, '#ffb040'), (7, 33, '#ff6a2a'), (44, 9, '#ffd24a'),
                    (40, 29, '#ffb040'), (45, 25, '#ff6a2a'), (30, 33, '#ffd24a'), (37, 6, '#ff8a2a'), (24, 31, '#ff8a2a')):
        s.put(x, y, c)                                                                                 # embers drifting up off it
        s.put(x, y + 1, blend(c, s.p[min(y + 1, 35)][x], .65))
    for x, y in ((4, 13), (11, 9), (42, 31)):
        _spark(s, x, y, '#fff6c8', '#ff9a3a')
    return s


# --------------------------------------------------------------- Moonveil Ray
def moonveil_ray():
    s = Img(48, 36)
    s.bands([(0, '#1e2644'), (9, '#232c4c'), (18, '#283252'), (27, '#2c3858')])                        # the lake bed by night, seen from above
    CX, CY, A, K = 28.6, 17.6, 8, 1

    def T(shape):
        return _turn(shape, CX, CY, A, K)

    for y in range(36):                                                                                # ripples in the sand
        for x in range(48):
            if (x * .45 + y + math.sin(x * .3) * 1.6) % 6 < 1 and (x + y) % 2 == 0:
                s.put(x, y, blend(s.p[y][x], '#141a30', .5))
    for y in range(36):                                                                                # the moonbeam slanting down onto the sand ...
        for x in range(48):
            d = abs(-.61 * (x + .5 - 28) + .79 * (y + .5 - 18))
            if (x + .5 - 28) * .79 + (y + .5 - 18) * .61 < 4 and (d < 6 or (d < 8 and (x + y) % 2 == 0)):
                s.put(x, y, blend(s.p[y][x], '#9aacdc', .26 if d < 4 else .16 if d < 6 else .1))
    for y in range(36):                                                                                # ... into a pool of light round the ray
        for x in range(48):
            d = math.hypot((x + .5 - CX) / 1.3, y + .5 - CY)
            if d < 12 or (d < 14 and (x + y) % 2 == 0):
                s.put(x, y, blend(s.p[y][x], '#a8b8e4', .22 if d < 12 else .12))
            net = math.sin(x * .55 + math.sin(y * .4) * 2) + math.sin(y * .7 + math.sin(x * .3) * 2)
            if net > 1.6 and d < 14:                                                                   # moonlight caught in a net on the sand
                s.put(x, y, blend(s.p[y][x], '#dce8ff', .28))
    for y in range(36):                                                                                # darker toward the corners
        for x in range(48):
            e = math.hypot((x + .5 - 24) / 24, (y + .5 - 18) / 18)
            if e > 1.05 or (e > .92 and (x + y) % 2 == 0):
                s.put(x, y, blend(s.p[y][x], '#10142a', .35))
    for x, y in ((3, 3), (44, 31), (6, 31), (45, 4)):                                                  # pebbles
        _fish.stone(s, x, y, 1.6, 1.1, '#4a5674', .2, .3)
    for x, y in ((40, 33), (2, 15), (46, 15)):                                                         # small shells
        s.dots(((x, y), (x + 1, y), (x + 1, y - 1)), '#8a94b4')

    half = _pts("14.6,0 14.2,1.6 12.8,2.8 11.4,3.4 10.4,4.8 7.8,8 4.4,11.4 0.6,14.4 -3.2,16.4 -7,17.2 -7.4,16.4 -6.2,14 -6,11 "
                "-6.8,8 -8.6,5.4 -11,3.6 -13.6,2 -14.2,0")
    disc = T(half + [(x, -y) for x, y in reversed(half)])
    sh = _layer()
    shade = sh.mask([[(x + 3, y + 3) for x, y in disc]])                                               # its shadow on the sand, down and to the right
    for x, y in shade:
        if (x + y) % 2 == 0 or ((x - 1, y) in shade and (x + 1, y) in shade and (x, y - 1) in shade and (x, y + 1) in shade):
            s.put(x, y, blend(s.p[y][x], '#10162a', .5))
    glow = sh.mask([disc])
    for y in range(36):                                                                                # the moonlight glowing round its wings
        for x in range(48):
            if (x, y) not in glow and any((x + i, y + j) in glow for i in (-2, -1, 0, 1, 2) for j in (-2, -1, 0, 1, 2)):
                near = any((x + i, y + j) in glow for i, j in N4)
                if near or (x + y) % 2 == 0:
                    s.put(x, y, blend(s.p[y][x], '#c8d8ff', .4 if near else .22))

    tl = _layer()                                                                                      # the long thin tail, no line round it
    pts = T("-13.8,0 -17,.6 -21,1.6 -25,1.6 -29,.4 -33,-.6 -37,-.4 -41,.8")
    for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
        tl.img.line(x0, y0 + 1, x1, y1 + 1, hx('#141a32'))
    for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
        tl.img.line(x0, y0, x1, y1, hx('#c4d0ea'))
    tl.img.line(*pts[0], *pts[1], hx('#8a98b8'))
    tl.onto(s)

    sp = _layer()
    m = sp.mask([disc])
    trail = half[9:]
    veil = sp.mask([T(trail + [(x + 2.6, y) for x, y in reversed(trail)]),
                    T([(x, -y) for x, y in trail] + [(x + 2.6, -y) for x, y in reversed(trail)])]) & m
    far = _reach(veil, m)
    for x, y in m:                                                                                     # pale silver, lightest toward the leading edges
        d = far.get((x, y), 0) + (.8 if (x + y) % 2 else 0)
        sp.img.p[y][x] = hx('#7a88ae' if d < 2.5 else '#98a6c8' if d < 5.5 else '#b4c0de' if d < 9 else '#ccd6ee')
    for side in (1, -1):                                                                               # faint rays fanning through each wing
        for tx, ty in ((8, 8), (3.4, 12), (-1.4, 15), (-5.4, 16.4), (-6.6, 12.6), (-7.6, 8)):
            a_, b_ = T([(1, 4.6 * side), (tx * .92, ty * .92 * side)])
            for i in range(13):
                x, y = round(a_[0] + (b_[0] - a_[0]) * i / 12), round(a_[1] + (b_[1] - a_[1]) * i / 12)
                if (x, y) in m:
                    sp.img.p[y][x] = blend(sp.img.p[y][x], '#5a6890', .25)
    body = sp.mask([T("13,0 9.4,3.6 0,5.2 -10,3.4 -13.6,0 -10,-3.4 0,-5.2 9.4,-3.6")]) & m
    for x, y in body:                                                                                  # the raised back along its middle, lit from the upper left
        lit = (x - 1, y - 1) not in body or (x, y - 1) not in body
        dark = (x + 1, y + 1) not in body or (x, y + 1) not in body
        sp.img.p[y][x] = hx('#eef2fc' if lit else '#8290b6' if dark else '#ccd6ee')
    for lx, ly in ((4.6, 8.6), (-0.6, 11.6), (-3.6, 7.6), (-5.6, 14), (1.4, 6.6), (4.6, -8.6), (-0.6, -11.6),
                   (-3.6, -7.6), (-5.6, -14), (1.4, -6.6), (8.4, 5.6), (8.4, -5.6), (-9, 0), (-6, 2.2), (-6, -2.2), (-3, 3.8), (-3, -3.8)):
        x, y = (round(v) for v in T([(lx, ly)])[0])
        if (x, y) in m and (x, y) not in veil:                                                         # its spots
            sp.img.put(x, y, hx('#56648c'))
            if (x + 1, y) in m and abs(ly) > 6:
                sp.img.put(x + 1, y, hx('#6a78a0'))
    moon = sp.mask([_turn(_oval(2.6, 0, 3, 3), CX, CY, A, K)]) - sp.mask([_turn(_oval(4, -.8, 2.7, 2.7), CX, CY, A, K)])
    for x, y in moon:                                                                                  # a crescent moon glowing on its back
        sp.img.p[y][x] = hx('#fff6d8')
    for x, y in {(x + i, y + j) for x, y in moon for i, j in N4} - moon:
        if (x, y) in body:
            sp.img.p[y][x] = hx('#a8c0f4')
    rim = {p for p in m if any((p[0] + i, p[1] + j) not in m for i, j in N4)}
    for x, y in rim:                                                                                   # its edges catch the moon, brightest to the upper left
        up = (x - 1, y) not in m or (x, y - 1) not in m
        sp.img.p[y][x] = hx('#ffffff' if up else '#d8e2f8')
    for x, y in veil - body:                                                                           # the trailing edges thin as a veil: the sand shows through
        sp.img.p[y][x] = blend(sp.img.p[y][x], s.p[y][x], .45 if (x, y) not in rim else .2)
    sp.outline(OUT)
    _soft_edge(sp, ('#ffffff',), '#34447a')
    for y, row in enumerate(sp.img.p):
        for x, q in enumerate(row):
            if q == hx(OUT) and any((x + i, y + j) in veil for i, j in N4):
                row[x] = blend('#34447a', s.p[y][x], .3)
    for lx, ly in ((9, 2.4), (9, -2.4)):                                                               # eyes, and the holes it breathes through behind
        x, y = (round(v) for v in T([(lx, ly)])[0])
        sp.img.put(x, y, hx('#12182e'))
        sp.img.put(x + 1, y, hx('#9ae8ff'))
        bx, by = (round(v) for v in T([(lx - 2.6, ly * 1.2)])[0])
        sp.img.put(bx, by, hx('#5a6890'))
    sp.onto(s)
    for x, y in ((14, 4), (40, 30), (9, 27), (43, 8), (6, 10), (11, 15)):                              # motes in the moonbeam
        s.put(x, y, '#e8f0ff')
    for lx, ly in ((4.4, 12.6), (-3.4, -18.4), (12.6, -5.2), (-8.6, 18.6)):                            # moon-dust glinting off its wings
        x, y = (round(v) for v in T([(lx, ly)])[0])
        _spark(s, x, y, '#ffffff', '#9aaee8')
    return s


# ------------------------------------------------------------- Lake Leviathan
def _spline(path, n=8):
    """Points (x, y, r) along a smooth curve through "x,y,r" points."""
    p = _pts(path)
    p = [p[0]] + p + [p[-1]]
    out = []
    for i in range(len(p) - 3):
        a, b, c, d = p[i:i + 4]
        for k in range(n + (i == len(p) - 4)):
            t = k / n
            out.append(tuple(.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t
                                   + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3) for j in range(3)))
    return out


def lake_leviathan():
    s = Img(48, 36)
    s.bands([(0, '#4a6a4e'), (4, '#3a5842'), (9, '#2e4a38'), (15, '#243e30'), (22, '#1c3228'), (29, '#152820')])   # deep murky water
    for y in range(26):                                                                                # dim light from far above
        for x in range(48):
            if (x + y * .5 + 3) % 14 < 3 and (x + y) % 2 == 0:
                s.put(x, y, blend(s.p[y][x], '#8aa88a', .16 * (1 - y / 26)))
    ST, STH, STL = '#3a5244', '#4e6a56', '#2a3c32'                                                     # the sunken ruin, dim through the murk
    for x0, x1, top in ((1, 5, 13), (39, 43, 7)):                                                     # two columns, the left one broken
        for y in range(top, 33):
            for x in range(x0, x1 + 1):
                c = STH if x == x0 else STL if x == x1 else ST
                if (x - x0) % 2 == 0 and x not in (x0, x1) and y > top + 2:
                    c = blend(ST, STL, .6)                                                             # fluting
                s.put(x, y, c)
        if x0 > 20:
            s.rect(x0 - 1, top, x1 + 1, top + 1, STH)                                                  # its capital
            s.rect(x0 - 1, top + 2, x1 + 1, top + 2, STL)
    for x, y in ((1, 13), (2, 12), (3, 13), (5, 12), (4, 11)):                                         # the broken top of the left column
        s.put(x, y, STH)
    for x in range(33, 48):                                                                            # an arch springing from the right column
        y = 6 - round(math.sqrt(max(0, 49 - (x - 47) ** 2)) * .7)
        s.rect(x, y, x, y + 2, ST)
        s.put(x, y, STH)
        s.put(x, y + 3, STL)
    for x in range(34, 48, 3):                                                                         # the joints of its stones
        y = 6 - round(math.sqrt(max(0, 49 - (x - 47) ** 2)) * .7)
        s.put(x, y + 1, STL)
    for x, y in ((8, 31), (9, 31), (10, 30), (36, 31), (37, 30)):                                      # fallen blocks
        s.put(x, y, STH)
    for y in range(32, 36):                                                                            # rubble and silt on the floor
        for x in range(48):
            s.put(x, y, blend(s.p[y][x], '#0e1a14', .45 if y > 32 else .3))
    for x, y, r in ((8, 33, 2.2), (17, 34, 1.6), (36, 33.4, 2.4), (46, 34, 1.8), (27, 34.6, 1.4)):
        _fish.stone(s, x, y, r, r * .6, STL, .2, .3)
    for x, y in ((24, 4), (6, 6), (44, 18), (20, 20), (3, 27), (39, 30), (14, 16)):                    # murk drifting
        s.put(x, y, '#6a8a6a')
    scenes.halo(s, 21, 9, 10, '#34503a')                                                               # its eye's glow in the murk
    scenes.halo(s, 21, 9, 6, '#3e5e40')

    BODY, BH, BL = '#2c5068', '#4f7c94', '#18304a'
    BEL, BELL = '#d8cca0', '#a89a70'
    CR, CRH, CRL = '#b0303c', '#ff7a5e', '#6a1424'

    LX, LY = 33, 24                                                                                    # the middle of its loop

    def segment(path, crest=True):
        """One stretch of the body: its crest of fins behind it (where it shows: up, or out of the loop), then
        the scaled tube, on a layer of its own."""
        pts = _spline(path)
        sp = _layer()
        if crest:
            fins = []
            for i in range(2, len(pts) - 2, 3):
                x, y, r = pts[i]
                dx, dy = pts[i + 1][0] - pts[i - 1][0], pts[i + 1][1] - pts[i - 1][1]
                L = math.hypot(dx, dy) or 1
                nx, ny = dy / L, -dx / L
                if (x - LX) * nx + (y - LY) * ny < 0:
                    nx, ny = -nx, -ny                                                                  # out of the loop
                if ny > .45:
                    continue                                                                           # hidden under the body
                h = r * .8 + 1.6
                if x + nx * (r + h) < 30 and y + ny * (r + h) < 18 and x > 20:
                    continue                                                                           # none under its jaw
                fins.append([(x + dx / L * 1.3 + nx * (r - .8), y + dy / L * 1.3 + ny * (r - .8)),
                             (x - dx / L * 1.4 + nx * (r + h), y - dy / L * 1.4 + ny * (r + h)),      # swept back, toward the tail
                             (x - dx / L * 1.9 + nx * (r - .8), y - dy / L * 1.9 + ny * (r - .8))])
            sp.blob(fins, CR, CRH, CRL)
        m = sp.blob([E(x, y, r) for x, y, r in pts], BODY, BH, BL, hd=1, ld=2)
        for x, y in m:                                                                                 # a pale belly along its underside, scales on its back
            if (x, y + 1) not in m and (x, y - 1) in m:
                sp.img.p[y][x] = hx(BELL)
            elif (x, y + 2) not in m and (x, y + 1) in m and (x, y - 1) in m:
                sp.img.p[y][x] = hx(BEL)
            elif sp.img.p[y][x] == hx(BODY) and (x + 2 * ((y // 2) % 2)) % 4 == 0 and y % 2 == 0:
                sp.img.p[y][x] = hx('#3a6680')
        sp.outline(OUT)
        return sp, m

    back, mb = segment("12,15,2.1 10.6,20,2.3 12.4,25.4,2.4 17.2,29.2,2.5 24,30.8,2.5 31,30.4,2.5 36.4,28,2.4 39,23.4,2.3 "
                       "37.4,18.6,2.2 33,16.8,2.1 28.6,18.4,2 26.6,23,1.9")
    front, mf = segment("26.6,23,1.9 27.6,27.6,1.8 31,32,1.7 36.6,33.6,1.5 41.6,32.8,1.2 45,29.6,.9 46.4,25.4,.7 45.6,21.4,.5", crest=False)
    _over(front, back, OUT)

    hd = _layer()                                                                                      # the horned head
    hd.blob(_tube("12.4,7.4,1.3 11.2,4.6,1.05 10,2.4,.8 8.4,.8,.6 6.4,.2,.5"), '#a89a78', '#c8bc98', '#6a5e46')   # the far horn
    horn = hd.blob(_tube("15.6,6,1.6 15,3.2,1.25 13.8,1,.95 12,-.6,.7 9.6,-1.2,.55"), '#ece0c4', '#fff8e4', '#a8987a')   # the near horn, sweeping back
    for x, y in ((15, 3), (13, 1)):                                                                    # rings across it
        if (x, y) in horn:
            hd.img.put(x, y, hx('#a8987a'))
    hd.blob(["11,13 7.6,14.6 5,17.6 8.6,17 11.6,15.4", "10.4,9.6 6.6,9.6 3.4,11.4 7,12.2 10.4,12"], CR, CRH, CRL)   # frills behind the jaw
    skull = ("10,9 12,6.4 15,5.2 18,5 20.4,4.2 22.4,5.4 25.4,6.6 28.4,8 30,9.4 29.6,10.8 24.4,11.4 19.4,12.2 15.4,13.4 "
             "11.6,13.6 9.6,11.8")
    hd.blob([skull], BODY, BH, BL, hd=2, ld=1)                                                         # skull, brow and snout
    jaw = "15,12.8 20,13.2 25.4,14.2 27.6,15.4 27,16.6 21,16.8 16,16.2 13.4,14.8"
    jm = hd.blob([jaw], BODY, BH, BL)                                                                  # the lower jaw, open
    for x, y in jm:
        if (x, y + 1) not in jm:
            hd.img.p[y][x] = hx(BEL)
    hd.fill(hd.mask(["18.6,12.2 29.4,10.8 27.6,15 19.4,13.6"]), '#5a1020')                             # the open mouth
    hd.outline(OUT)
    for x, y in ((22, 12), (25, 11), (28, 11), (23, 13), (26, 14)):                                    # fangs
        hd.img.put(x, y, hx('#fff6e0'))
    hd.img.put(22, 13, hx('#fff6e0'))
    hd.img.put(28, 12, hx('#fff6e0'))
    for x, y in ((14, 8), (16, 7), (13, 10), (17, 10), (12, 12)):                                      # scales on the skull
        if hd.img.get(x, y) == hx(BODY):
            hd.img.put(x, y, hx('#3a6680'))
    for x in range(19, 23):                                                                            # the heavy brow over its eye
        hd.img.put(x, 6, hx(BL))
    hd.img.put(28, 9, hx(BL))                                                                          # nostril
    hd.img.p = [[(0, 0, 0, 0)] * 48] + hd.img.p[:-1]                                                   # the whole head a pixel lower
    _over(hd, back, OUT)
    back.onto(s)
    ex, ey = 20, 8
    for x, y in ((ex - 1, ey), (ex + 2, ey + 1), (ex - 1, ey + 1), (ex + 2, ey), (ex, ey + 2), (ex + 1, ey + 2)):
        if s.p[y][x] in (hx(BODY), hx(BH), hx(BL), hx('#3a6680')):
            s.put(x, y, '#8ab84a')                                                                     # the glowing eye
    s.rect(ex, ey, ex + 1, ey + 1, '#e8ff5a')
    s.put(ex, ey, '#ffffff')
    s.put(ex + 1, ey + 1, '#4a6a10')
    for x, y in ((32, 9), (34, 6), (33, 3)):                                                           # bubbles out of its jaws
        s.put(x, y, '#b8d8b0')
        s.put(x + 1, y - 1, '#7a9a7a')
    return s


CARDS = {'crowned_carp': crowned_carp, 'aurora_sturgeon': aurora_sturgeon, 'phoenix_koi': phoenix_koi, 'moonveil_ray': moonveil_ray, 'lake_leviathan': lake_leviathan}
