"""What the River gives up in place of the Lake's water finds (a cast that hooks no fish), by tier:
    common    Smooth Pebble, Willow Twig, Caddis Case, Watercress
    uncommon  Gold Flake, Kingfisher Feather, River Agate
    rare      Bog Oak, Beaver Tooth
    epic      Naiad Tear
and the three Superior water creatures only the fish run gives: Giant Otter, Pink River Dolphin, Giant Salamander.
Drawn like materials.py (the object centred, lit from the upper left, outlined, on a backdrop; rarer = more
sparkle and a grander backdrop) and creatures_water.py (the animal as Sprites, so it gives the silhouette).
The finds lie on a gravel bar by the running river (bank()); its light turns golden for the rare ones and to
moonlight for the epic one.
"""
import math

import scenes
from creatures_water import _creases, _tube
from items import _lines, _oval, _pts
from px import Img, blend, col, hx, lcg, sparkle
from sprite import E, Sprite

OUT = '#1a1020'
W, H = 48, 36


# ------------------------------------------------------------------ the backdrop
def bank(v=0, mood='day'):
    """The River's gravel bar: sky, the far bank's trees, the running water and the gravel the find lies on
    (from y 28). mood 'day' (common, uncommon), 'gold' (rare: evening light), 'moon' (epic)."""
    s = Img(W, H)
    r = lcg(500 + v * 29)
    SKY = {'day': ((0, '#d4f0e4'), (4, '#bce4d8'), (8, '#a6d8ce')),
           'gold': ((0, '#f4c98e'), (4, '#f6d8a4'), (8, '#f2e2b8')),
           'moon': ((0, '#0c1230'), (4, '#131c42'), (8, '#1a2852'))}[mood]
    TREE = {'day': ('#4f8a6a', '#64a07a'), 'gold': ('#6a6a4a', '#8a8458'), 'moon': ('#0e1a2c', '#16263a')}[mood]
    WATER = {'day': ('#55a8c2', '#4898b4', '#3d88a6', '#a9e1ee', '#2f7090', '#eafcff'),
             'gold': ('#6aa0b0', '#5a90a6', '#4d809a', '#ffe0a8', '#3c6a86', '#fff4d8'),
             'moon': ('#1c3a6a', '#173260', '#122a54', '#6a9ad8', '#0c1e40', '#cfe6ff')}[mood]
    GRAVEL = {'day': ('#a6957a', '#bba98a', '#857660', '#7a8a84'),
              'gold': ('#b09272', '#ccae86', '#8a6e56', '#8a7c6c'),
              'moon': ('#3a3a52', '#4c4c68', '#2a2a3e', '#2a3450')}[mood]
    s.bands(list(SKY))
    if mood == 'moon':
        for _ in range(10):
            s.put(int(next(r) * W), int(next(r) * 9), '#e8f0ff')
        scenes.ell(s, 39, 4, 2.6, 2.6, '#f4f2dc')                          # the moon
        scenes.ell(s, 38.4, 3.4, 1.4, 1.4, '#ffffff')
    elif mood == 'gold':
        scenes.ell(s, 36, 10, 4, 4, '#ffeec0')                             # the low sun over the far bank
        scenes.ell(s, 36, 10, 2.6, 2.6, '#fffbe8')
    for x in range(W):                                                     # the far bank's trees
        hgt = int(3.4 + 1.8 * math.sin(x * .55 + v) + 1.2 * math.sin(x * .21 + 2 * v))
        s.rect(x, 12 - max(0, hgt), x, 13, TREE[0])
        if (x + v) % 4 == 0:
            s.put(x, 12 - max(0, hgt), TREE[1])
    s.rect(0, 14, W - 1, 27, WATER[0])
    for y0, c in ((18, WATER[1]), (23, WATER[2])):
        for y in range(y0, 28):
            for x in range(W):
                if y > y0 or (x + y) % 2 == 0:
                    s.put(x, y, c)
    if mood == 'moon':                                                     # the moon's road on the water
        for y in range(15, 27, 2):
            w = 1 + (y - 14) // 4
            s.rect(38 - w, y, 38 + w, y, WATER[3] if y % 4 == 1 else WATER[5])
    if mood == 'gold':
        for y in range(15, 27, 2):
            w = 1 + (y - 14) // 3
            s.rect(36 - w, y, 36 + w, y, WATER[3])
    for _ in range(14):                                                    # the current: long streaks running left to right
        x, y = int(next(r) * 44), 15 + int(next(r) * 12)
        n = 3 + int(next(r) * 5)
        s.rect(x, y, x + n, y, WATER[3] if next(r) < .6 else WATER[4])
    ROCK = {'day': ('#6e7480', '#9aa0aa'), 'gold': ('#7a6a62', '#a8968a'), 'moon': ('#22243a', '#34385a')}[mood]
    for rx, ry in ((3, 22), (45, 18)):                                     # a stone breaking the water, white water round it
        scenes.ell(s, rx, ry, 3, 1.8, ROCK[0])
        scenes.ell(s, rx - .6, ry - .7, 1.8, .9, ROCK[1])
        s.dots(((rx - 3, ry), (rx - 4, ry + 1), (rx + 3, ry + 2), (rx + 4, ry + 2), (rx + 6, ry + 2), (rx - 2, ry + 2)), WATER[5])
    s.rect(0, 28, W - 1, H - 1, GRAVEL[0])
    for x in range(W):                                                     # the wet edge, then the gravel
        s.put(x, 27, GRAVEL[3] if (x * 3 + v) % 5 < 3 else WATER[2])
        s.put(x, 28, GRAVEL[1] if (x * 3 + v) % 5 < 3 else GRAVEL[2])
    for _ in range(22):
        x, y = int(next(r) * W), 29 + int(next(r) * 7)
        c = (GRAVEL[1], GRAVEL[2], GRAVEL[3])[int(next(r) * 3)]
        s.put(x, y, c)
        if next(r) < .4:
            s.put(x + 1, y, c)
    return s


def _rim(s, sp, c, below=29):
    """A faint dithered rim of light round a finished sprite (before it is pasted), above the gravel."""
    for y in range(min(below, H)):
        for x in range(W):
            if not sp.img.p[y][x][3] and (x + y) % 2 == 0:
                if any(sp.img.get(x + dx, y + dy) == hx(OUT) for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))):
                    s.put(x, y, c)


def _wet(sp, pts, c='#ffffff'):
    for x, y in pts:
        if sp.img.get(x, y)[3] and sp.img.get(x, y) != hx(OUT):
            sp.img.put(x, y, hx(c))


# ---------------------------------------------------------------------- common
def smooth_pebble():
    s = bank(0)
    scenes.ell(s, 24, 31.4, 18, 2.6, '#7d8a84')                           # the damp patch they were tipped out on
    scenes.ell(s, 24, 31.8, 15, 1.6, '#6f7c76')
    STONES = (                                                             # centre, radii, tilt, (base, light, shade), speckle
        ((22.6, 21.6), 10.4, 7.0, -8, ('#9ea2ac', '#c8ccd4', '#6c707c'), '#7e828e'),      # the big grey one at the back
        ((34.4, 26.4), 7.0, 4.6, 12, ('#c4a884', '#e4ceac', '#8e7456'), '#a88c6a'),      # tan, front right
        ((13.0, 27.6), 6.4, 4.0, -4, ('#6e6a78', '#9894a2', '#4a4656'), '#5a5664'),      # slate, front left
        ((25.4, 30.4), 3.6, 2.4, 0, ('#d8d2c6', '#f2eee4', '#a8a296'), '#bcb6aa'),       # a little pale one in front
    )
    for (cx, cy), rx, ry, deg, T, spk in STONES:
        sp = Sprite(48, 36, 0, 0, 1)
        m = sp.blob([_oval(cx, cy, rx, ry, deg)], T[0], T[1], T[2], hd=2, ld=2)
        for x, y in m:                                                     # a soft band of light across the crown
            d = ((x + .5 - cx + rx * .3) / rx) ** 2 + ((y + .5 - cy + ry * .35) / ry) ** 2
            if d < .2 and sp.img.p[y][x] == hx(T[0]):
                sp.img.p[y][x] = blend(T[0], T[1], .55)
            elif (x * 7 + y * 13) % 17 == 0 and sp.img.p[y][x] == hx(T[0]):
                sp.img.p[y][x] = hx(spk)                                   # fine speckles in the stone
        sp.outline(OUT)
        gx, gy = int(cx - rx * .45), int(cy - ry * .55)
        _wet(sp, ((gx, gy), (gx + 1, gy), (gx - 1, gy + 1)))               # the wet sheen
        sp.onto(s)
    for x, y in ((16, 33), (31, 33), (8, 31), (40, 31)):                   # drips on the gravel
        s.put(x, y, '#d8eef0')
    return s


def willow_twig():
    s = bank(1)
    scenes.shadow(s, 24, 31, 17, '#857660')
    BARK = ('#8a6a2a', '#b89a48', '#5a4420')                               # yellow-olive willow bark
    WOOD = ('#ecdcb0', '#fff4d4', '#bfa676')                               # the pale wood where it is peeled
    LEAF = ('#7aa85a', '#b4d890', '#4a7238')
    sp = Sprite(48, 36, 0, 0, 1)
    for p0, p1, w0, w1 in (((30, 18), (37, 9), .9, .6), ((15, 25), (11, 30), .8, .6)):    # side shoots
        sp.blob([[(p0[0] - w0, p0[1] - w0), (p1[0] - w1, p1[1] - w1), (p1[0] + w1, p1[1] + w1), (p0[0] + w0, p0[1] + w0)]], *BARK)
    a, b = (5, 29.4), (43, 11.4)
    dx, dy = b[0] - a[0], b[1] - a[1]
    L = math.hypot(dx, dy)
    nx, ny = -dy / L, dx / L
    pts = []
    for i in range(11):
        t = i / 10
        w = 2.1 - .7 * t
        pts.append((a[0] + dx * t - nx * w, a[1] + dy * t - ny * w))
    for i in range(10, -1, -1):
        t = i / 10
        w = 2.1 - .7 * t
        pts.append((a[0] + dx * t + nx * w, a[1] + dy * t + ny * w))
    pts = [(4.6, 31.4), (3.4, 29.6)] + pts[1:-1]                           # the gnawed end comes to a blunt point
    m = sp.blob([pts], *BARK)
    for x, y in m:                                                         # peeled from a third of the way up to beyond the middle
        t = ((x + .5 - a[0]) * dx + (y + .5 - a[1]) * dy) / (L * L)
        off = (x + .5 - a[0]) * nx + (y + .5 - a[1]) * ny
        if .3 < t < .62 + .04 * math.sin(off * 3) or t < .08:
            side = -off
            sp.img.p[y][x] = hx(WOOD[1] if side > .9 else WOOD[2] if side < -.9 else WOOD[0])
    for x, y in m:                                                         # tooth marks across the peeled wood
        t = ((x + .5 - a[0]) * dx + (y + .5 - a[1]) * dy) / (L * L)
        if (.34 < t < .6 or t < .08) and int(t * 60) % 3 == 0 and sp.img.p[y][x] != hx(WOOD[1]):
            sp.img.p[y][x] = hx(WOOD[2])

    def leaf(bx, by, ang, ln, wd):
        ca, sa = math.cos(math.radians(ang)), math.sin(math.radians(ang))
        sh = []
        for i in range(9):
            t = i / 8
            w = wd * math.sin(math.pi * t) ** .8
            sh.append((bx + ca * ln * t - sa * w, by + sa * ln * t + ca * w))
        for i in range(8, -1, -1):
            t = i / 8
            w = wd * math.sin(math.pi * t) ** .8
            sh.append((bx + ca * ln * t + sa * w, by + sa * ln * t - ca * w))
        lm = sp.blob([sh], *LEAF)
        return lm, (bx, by, ca, sa, ln)

    leaves = [leaf(37, 9.4, -60, 9, 1.7), leaf(41.6, 12.4, -8, 6.5, 1.4), leaf(30, 18, 200, 8, 1.6)]
    sp.outline(OUT)
    for lm, (bx, by, ca, sa, ln) in leaves:                                # midribs
        for k in range(2, int(ln) - 1):
            x, y = int(bx + ca * k), int(by + sa * k)
            if (x, y) in lm:
                sp.img.p[y][x] = hx(LEAF[2])
    for x, y in ((40, 14), (36, 15), (12, 26)):                            # buds on the bark
        if (x, y) in m:
            sp.img.p[y][x] = hx('#c8742a')
    sp.onto(s)
    for x, y in ((6, 33), (10, 32), (27, 32)):                             # chips of gnawed wood
        s.dots(((x, y), (x + 1, y)), WOOD[0])
    return s


def caddis_case():
    s = bank(2)
    scenes.shadow(s, 23, 31, 16, '#857660')
    sp = Sprite(48, 36, 0, 0, 1)

    def axis(t):                                                           # a gently curved cone, tail end low left
        return 8 + 24 * t, 26.6 - 10 * t + 3.2 * math.sin(math.pi * t)

    def width(t):
        return 2.8 + 3.4 * t ** .7

    side1, side2 = [], []
    for i in range(21):
        t = i / 20
        x, y = axis(t)
        (x1, y1), (x2, y2) = axis(max(0, t - .01)), axis(min(1, t + .01))
        n = math.hypot(x2 - x1, y2 - y1)
        nx, ny = -(y2 - y1) / n, (x2 - x1) / n
        w = width(t)
        side1.append((x + nx * w, y + ny * w))
        side2.append((x - nx * w, y - ny * w))
    m = sp.mask([side1 + side2[::-1], E(8, 26.6, 2.8, 2.8)])
    STONES = (('#c8bca0', '#ece2c8'), ('#9a948a', '#c4beb4'), ('#b49470', '#d8b890'),
              ('#85807a', '#aeaaa2'), ('#d8cfc0', '#f6f0e4'), ('#a6845e', '#cca880'))
    r = lcg(78)
    grains = []                                                            # the tiny stones it is built of
    for i in range(10):
        t = (i + .5) / 10
        x, y = axis(t)
        for k in ((-.5, .5) if i < 3 else (-.66, 0, .66)):
            grains.append((x + (next(r) - .5) * 1.4, y + k * width(t) + (next(r) - .5) * 1.0,
                           1 + next(r) * .4, STONES[int(next(r) * len(STONES))]))
    owner = {}
    for x, y in m:
        owner[(x, y)] = min(range(len(grains)), key=lambda i: math.hypot(x + .5 - grains[i][0], y + .5 - grains[i][1]) / grains[i][2])
    for (x, y), k in owner.items():
        base, hi = grains[k][3]
        if owner.get((x + 1, y + 1), k) != k or owner.get((x + 1, y), k) != k and owner.get((x, y + 1), k) != k:
            c = blend(base, '#2a2018', .6)                                 # the silk seams between stones
        elif owner.get((x - 1, y - 1), k) != k:
            c = hx(hi)
        else:
            c = hx(base)
        sp.img.p[y][x] = c
    for x, y in m:                                                         # the underside of the tube in shade
        if (x + 1, y + 1) not in m:
            sp.img.p[y][x] = blend(sp.img.p[y][x], '#2a2018', .4)
    for p0, p1, c in (((13, 22), (17, 24), '#5f8a3a'), ((22, 23), (26, 21), '#8a6236'), ((26, 16), (29, 14), '#6a9a42')):
        tmp = Img(48, 36)                                                  # bits of stick and leaf bound in
        tmp.line(p0[0], p0[1], p1[0], p1[1], '#ffffff')
        for y in range(36):
            for x in range(48):
                if tmp.p[y][x][3] and (x, y) in m:
                    sp.img.p[y][x] = hx(c)
    ex, ey = axis(1)
    sp.blob([_oval(ex, ey, 2.2, 6.0, 15)], '#24180f')                      # the open mouth
    sp.blob(["33,17 38,15.6 38.6,20 34,21"], '#e6d2a0', '#fff0c8', '#b89c68')   # the soft pale body in the mouth
    sp.blob([E(38.8, 14.6, 3.2, 2.8)], '#7a4a22', '#b47e40', '#4a2c14')    # the larva's hard head peeking out
    for p0, p1 in (((38, 18), (42, 21)), ((37, 19), (39, 23)), ((39, 17), (43, 18))):    # three legs
        sp.line(p0[0], p0[1], p1[0], p1[1], '#6a4020')
    sp.outline(OUT)
    for x, y in ((37, 13), (39, 13), (40, 14), (38, 16)):                  # the head's markings
        sp.img.put(x, y, hx('#4a2c14') if (x + y) % 2 else hx('#c89050'))
    sp.img.put(40, 15, hx('#12090c'))                                      # eye
    sp.img.put(41, 11, hx(OUT))                                            # feelers
    sp.img.put(42, 10, hx(OUT))
    sp.onto(s)
    return s


def watercress():
    s = bank(3)
    scenes.shadow(s, 24, 32, 12, '#857660')
    G = (('#3a7a2e', '#6aac4c', '#1f4a1a'), ('#4a9036', '#80bc58', '#2a5a20'))
    sp = Sprite(48, 36, 0, 0, 1)
    base = (24, 30)
    SPRIGS = (((9, 15), 0), ((18, 8), 1), ((31, 8), 0), ((39, 16), 1), ((25, 13), 1))   # tip, tone: the middle one in front
    for (tx, ty), _ in SPRIGS:
        sp.line(base[0], base[1], tx, ty, '#7aa454')
        sp.line(base[0] + 1, base[1], tx + 1, ty, '#a8cc7a')
    for (tx, ty), k in SPRIGS:
        dx, dy = tx - base[0], ty - base[1]
        L = math.hypot(dx, dy)
        nx, ny = -dy / L, dx / L
        for t, rr, off in ((.52, 1.7, 2.6), (.74, 2.0, 2.9)):              # two pairs of round leaflets up each sprig
            x, y = base[0] + dx * t, base[1] + dy * t
            for sd in (-1, 1):
                sp.blob([E(x + nx * sd * off, y + ny * sd * off, rr, rr * .9)], *G[k])
        sp.blob([E(tx + dx / L * 1.2, ty + dy / L * 1.2, 3.2, 2.9)], *G[1 - k], hd=1, ld=2)   # the big round end leaflet
    sp.blob(["20.6,25 28.4,25 28.4,27 20.6,27"], '#c89a5a', '#e8c080', '#8a6236')  # the twine round the bunch
    sp.outline(OUT)
    _creases(sp, '#1f4a1a')
    for (tx, ty), k in SPRIGS:                                             # shine on the glossy end leaflets
        dx, dy = tx - base[0], ty - base[1]
        L = math.hypot(dx, dy)
        x, y = int(tx + dx / L * 1.2 - 1.2), int(ty + dy / L * 1.2 - 1.2)
        sp.img.put(x, y, hx('#c4ec9a'))
    for x in (22, 25, 27):
        sp.img.put(x, 26, hx('#8a6236'))
    for x in range(20, 30):                                                # pale cut ends below the twine
        if sp.img.get(x, 30)[3] and sp.img.get(x, 30) != hx(OUT):
            sp.img.put(x, 30, hx('#dcefb8'))
    sp.onto(s)
    for fx, fy in ((15, 1), (29, 1), (6, 8), (38, 9)):                             # small white flowers in heads at the top
        fl = Sprite(48, 36, 0, 0, 1)
        for ddx, ddy in ((0, 1), (1, 0), (2, 1), (1, 2), (3, 2), (4, 1), (-1, 2)):
            fl.img.put(fx + ddx, fy + ddy, hx('#ffffff' if (ddx + ddy) % 2 else '#e6f0dc'))
        fl.outline(OUT)
        fl.img.put(fx + 1, fy + 1, hx('#f6e070'))
        fl.onto(s)
    for x, y in ((22, 33), (26, 33), (24, 34)):                            # the cut ends drip
        s.put(x, y, '#d8eef0')
    return s


# -------------------------------------------------------------------- uncommon
def gold_flake():
    s = bank(4)
    scenes.shadow(s, 24, 34, 20, '#857660')
    sp = Sprite(48, 36, 0, 0, 1)
    CX, CY = 24, 20.6
    sp.blob([E(CX, CY + 1.6, 21, 12)], '#7c8290', '#c8ccd4', '#4a4f5c', hd=1, ld=2)   # the steel pan, tipped towards us
    sp.blob([E(CX, CY + .6, 18.6, 10.2)], '#a2a8b2', '#d4d8de', '#727884')            # its sloping inner wall
    bowl = sp.blob([E(CX, CY + 2.2, 15, 7.6)], '#26222c')                             # the black sand in the bottom
    r = lcg(9)
    for x, y in bowl:
        q = next(r)
        if q < .14:
            sp.img.p[y][x] = hx('#4a4552')
        elif q < .2:
            sp.img.p[y][x] = hx('#15121a')
    for x, y in bowl:                                                     # a film of water over the far part of the sand
        if (x, y - 3) not in bowl and (x + y) % 2 == 0:
            sp.img.p[y][x] = hx('#5a7a8c')
        elif (x, y - 1) not in bowl:
            sp.img.p[y][x] = hx('#6a8a9a')
    sp.outline(OUT)
    for x, y in bowl:                                                     # the gold, gathered in a crescent at the near edge, as panning leaves it
        dx, dy = (x + .5 - CX) / 15, (y + .5 - CY - 2.2) / 7.6
        d = math.hypot(dx, dy)
        if dy > .1 and .55 < d < .92:
            h = (x * 37 + y * 91) % 7
            if h < 3:
                sp.img.p[y][x] = hx(('#ffd24a', '#fff2a8', '#e0a02a')[h])
        elif (x * 53 + y * 17) % 23 == 0:
            sp.img.p[y][x] = hx('#ffd24a')                                # stray specks
    for fx, fy in ((19, 25), (24, 27), (29, 26), (15, 24), (33, 24)):     # the big flakes
        sp.img.rect(fx, fy, fx + 1, fy, hx('#ffd24a'))
        sp.img.put(fx, fy, hx('#fffbe0'))
        sp.img.put(fx + 1, fy - 1, hx('#ffe27a'))
        sp.img.put(fx + 2, fy, hx('#c8861e'))
    for x, y in ((10, 15), (11, 14), (12, 13)):                           # a glint on the rim
        sp.img.put(x, y, hx('#ffffff'))
    sp.onto(s)
    sparkle(s, 24, 27, hx('#ffffff'), hx('#ffe48a'))
    sparkle(s, 33, 24, hx('#ffffff'), hx('#ffe48a'))
    sparkle(s, 6, 5, hx('#ffffff'), hx('#fff2a8'))
    sparkle(s, 42, 5, hx('#ffffff'), hx('#fff2a8'))
    return s


def kingfisher_feather():
    s = bank(5)
    scenes.shadow(s, 24, 32, 15, '#857660')
    sp = Sprite(48, 36, 0, 0, 1)

    def spine(t):                                                         # the quill, curving up from lower left to upper right
        return 8 + 31 * t + 2.6 * math.sin(math.pi * t), 31 - 27 * t + 3 * math.sin(math.pi * t)

    def frame(t):
        x, y = spine(t)
        x1, y1 = spine(max(0, t - .01))
        x2, y2 = spine(min(1, t + .01))
        n = math.hypot(x2 - x1, y2 - y1)
        return x, y, (x2 - x1) / n, (y2 - y1) / n

    def edge(sd, wmax):
        pts = []
        for i in range(31):
            t = .18 + .82 * i / 30
            x, y, tx, ty = frame(t)
            u = (t - .18) / .82
            w = wmax * math.sin(math.pi * min(.999, u * .92 + .04)) ** .45 * (1 - .2 * u)
            w += .5 * math.sin(u * 23) * (u > .3)                          # the ragged edge of the barbs
            if sd > 0 and .5 < u < .56 or sd < 0 and .68 < u < .73:
                w *= .45                                                   # a split in the vane
            pts.append((x - ty * w * sd - tx * w * .45, y + tx * w * sd - ty * w * .45))
        return pts

    vane = edge(1, 6.6) + [spine(1.0)] + edge(-1, 4.4)[::-1]
    m = sp.blob([vane], '#1e7ad4', '#56c8f4', '#123e8a', hd=1, ld=2)
    for x, y in m:                                                        # turquoise tip, electric blue body, orange-rust at the base
        best = min(range(41), key=lambda i: (x + .5 - spine(i / 40)[0]) ** 2 + (y + .5 - spine(i / 40)[1]) ** 2)
        t = best / 40
        c = sp.img.p[y][x]
        if t > .7:
            c = blend(c, '#38f0d8', .5)
        elif t < .3:
            c = hx('#e8762a') if c == hx('#1e7ad4') else hx('#ffb060') if c == hx('#56c8f4') else hx('#a84a18')
        elif t < .36 and (x + y) % 2 == 0:
            c = hx('#e8762a')
        sp.img.p[y][x] = c
    for i in range(14, 40, 3):                                           # barbs: faint lines slanting off the quill
        x0, y0, tx, ty = frame(i / 40)
        for sd, ln in ((1, 6), (-1, 4)):
            for k in range(2, ln):
                x, y = int(x0 - ty * k * sd + tx * k * .55), int(y0 + tx * k * sd + ty * k * .55)
                if (x, y) in m and (x + 1, y + 1) in m and (x - 1, y - 1) in m:
                    sp.img.p[y][x] = blend(sp.img.p[y][x], '#0a2a6a', .3)
    for k in range(3):                                                    # fluffy down at the foot of the vane
        x0, y0, tx, ty = frame(.17 + k * .04)
        sp.blob([E(x0 + ty * 2.4, y0 - tx * 2.4, 1.7, 1.3), E(x0 - ty * 1.8, y0 + tx * 1.8, 1.4, 1.1)], '#f0a868', '#ffd6a8', '#b06a30')
    for i in range(0, 39):                                                # the pale quill
        x, y = spine(i / 40)
        sp.img.put(int(x), int(y), hx('#f6f0e0' if i < 26 else '#c8f8ff'))
    sp.outline(OUT)
    for i in range(0, 7):
        x, y = spine(i / 40)
        sp.img.put(int(x), int(y), hx('#e8dcc0'))
    for i in (22, 23, 25, 26):                                            # a sheen along the vane
        x0, y0, tx, ty = frame(i / 40)
        x, y = int(x0 - ty * 2.6), int(y0 + tx * 2.6)
        if (x, y) in m:
            sp.img.put(x, y, hx('#d8ffff'))
    sp.onto(s)
    sparkle(s, 42, 7, hx('#ffffff'), hx('#8ff0f0'))
    sparkle(s, 8, 10, hx('#ffffff'), hx('#ffc890'))
    sparkle(s, 40, 25, hx('#ffffff'), hx('#8ff0f0'))
    return s


def river_agate():
    s = bank(6)
    scenes.shadow(s, 24, 31, 15, '#857660')
    sp = Sprite(48, 36, 0, 0, 1)
    m = sp.mask(["11,17 13,10 19,6.2 27,5.8 34,7.6 37.6,12 38,19 35,25 28,28.6 19,28.4 13,25"])   # a polished half, cut flat
    dist = {p: 0 for p in m if any((p[0] + dx, p[1] + dy) not in m for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)))}
    todo = list(dist)
    while todo:                                                           # how deep each pixel lies from the edge
        nxt = []
        for x, y in todo:
            for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1), (1, 1), (-1, -1), (1, -1), (-1, 1)):
                q = (x + dx, y + dy)
                if q in m and q not in dist:
                    dist[q] = dist[(x, y)] + (1 if dx == 0 or dy == 0 else 1.4)
                    nxt.append(q)
        todo = nxt
    BANDS = ('#8a421e', '#e07a2e', '#f8e8d0', '#c4582a', '#f0a04a', '#fff4e4', '#d06a2c')
    for (x, y), d in dist.items():                                        # bands that follow the stone's outline, like a fortress wall
        d += .6 * math.sin(x * .4 + y * .25)
        k = int(d / 1.7)
        c = hx(BANDS[k]) if k < len(BANDS) else hx('#cfe4ec') if (x + y) % 3 else hx('#ffffff')   # a clear quartz heart
        sp.img.p[y][x] = c
    for x, y in m:                                                        # polished: lit top-left rim, shaded lower right
        if (x - 1, y - 1) not in m:
            sp.img.p[y][x] = blend(sp.img.p[y][x], '#ffffff', .5)
        elif (x + 1, y + 1) not in m:
            sp.img.p[y][x] = blend(sp.img.p[y][x], '#2a1008', .45)
    sp.outline(OUT)
    for x, y in ((16, 11), (17, 10), (18, 10), (19, 9), (15, 12)):         # the gloss
        sp.img.put(x, y, hx('#ffffff'))
    sp.img.put(31, 24, hx('#ffffff'))
    sp.onto(s)
    sparkle(s, 7, 7, hx('#ffffff'), hx('#ffd8a8'))
    sparkle(s, 42, 25, hx('#ffffff'), hx('#ffd8a8'))
    sparkle(s, 41, 5, hx('#ffffff'), hx('#ffe8c8'))
    return s


# ------------------------------------------------------------------------ rare
def bog_oak():
    s = bank(7, 'gold')
    scenes.shadow(s, 24, 32, 19, '#7a5e48')
    sp = Sprite(48, 36, 0, 0, 1)
    BLK, LIT, SHD = '#2c2228', '#4a3c44', '#16101a'
    body = "6,22 10,14.6 34,8 38.6,9.4 41.6,15 40,19.6 14,29.4 8.4,28.6"   # a split length of black oak, end grain to the left
    m = sp.blob([body], BLK, LIT, SHD, hd=1, ld=2)
    for x, y in m:                                                        # the grain running along it, glossy where it is wet
        u = (x - 6) / 36
        mid = 21.6 - 11 * u
        k = (y + .5 - mid) + 1.2 * math.sin(x * .45)
        if int(k * 1.3) % 3 == 0 and sp.img.p[y][x] == hx(BLK):
            sp.img.p[y][x] = hx('#3a2e36')
        if -4.5 < k < -3 and (x * 3) % 7 < 3:
            sp.img.p[y][x] = hx('#6a6478')                                 # a silvery sheen along the top
    end = sp.blob([_oval(9.4, 22.6, 3.8, 7.2, 20)], '#3a2c2a', '#54443c', '#221a1c')   # the broken end: rings of black wood
    for x, y in end:
        d = math.hypot((x + .5 - 9.6) / 1, (y + .5 - 22.8) / 1.9)
        if int(d * 1.4) % 2 == 0 and sp.img.p[y][x] == hx('#3a2c2a'):
            sp.img.p[y][x] = hx('#2a1e20')
    sp.outline(OUT)
    for crack in (((12, 17), (18, 15), (23, 15), (29, 12)), ((17, 24), (24, 21), (32, 19)), ((26, 19), (33, 15), (38, 13)),
                  ((9, 20), (10, 23), (9, 26)), ((8, 22), (11, 22))):     # silvery cracks
        for (x0, y0), (x1, y1) in zip(crack, crack[1:]):
            tmp = Img(48, 36)
            tmp.line(x0, y0, x1, y1, '#ffffff')
            for y in range(36):
                for x in range(48):
                    if tmp.p[y][x][3] and (x, y) in m:
                        sp.img.p[y][x] = hx('#a8aac0')
                        if (x, y + 1) in m and sp.img.p[y + 1][x] != hx('#a8aac0'):
                            sp.img.p[y + 1][x] = hx(SHD)
    for x, y in ((15, 15), (16, 15), (22, 13), (23, 12), (31, 10), (35, 9)):   # wet gloss on the top edge
        if (x, y) in m:
            sp.img.put(x, y, hx('#d8d4e8'))
    _rim(s, sp, '#ffe0a0')
    sp.onto(s)
    for x, y, c in ((4, 5, '#ffe8b0'), (43, 25, '#ffe8b0'), (21, 4, '#ffffff')):
        sparkle(s, x, y, hx('#ffffff'), hx(c))
    for x, y in ((12, 7), (30, 3), (44, 13)):
        s.put(x, y, '#ffd890')
    return s


def beaver_tooth():
    s = bank(8, 'gold')
    scenes.shadow(s, 26, 32, 16, '#7a5e48')
    sp = Sprite(48, 36, 0, 0, 1)
    CX, CY, R, A0, A1 = 37.0, 37.0, 23.0, 200, 266                         # lying on its side, curved like a claw

    def arc(t, rr):
        a = math.radians(A0 + (A1 - A0) * t)
        return CX + rr * math.cos(a), CY + rr * math.sin(a)

    def wid(t):
        return 6.4 + 1.4 * math.sin(math.pi * t * .8)

    outer, inner = [], []
    for i in range(25):
        t = i / 24
        outer.append(arc(t, R + wid(t) / 2))
        inner.append(arc(t, R - wid(t) / 2))
    tip_o = arc(1.0, R + wid(1) / 2)
    tip = (tip_o[0] + 1.8, tip_o[1] - .2)                                  # the enamel runs out to a sharp point ...
    tooth = outer + [tip] + inner[:19][::-1]                              # ... and the back is ground away to a slanting chisel
    m = sp.blob([tooth], '#f2e6c8', '#fffaee', '#c0a880', hd=1, ld=2)     # ivory dentine
    for x, y in m:                                                        # the orange enamel down the front (the outer curve)
        dx, dy = x + .5 - CX, y + .5 - CY
        rr = math.hypot(dx, dy)
        t = (math.degrees(math.atan2(dy, dx)) % 360 - A0) / (A1 - A0)
        k = (rr - R) / wid(max(0, min(1, t)))
        if t > .1 and k > .08:
            c = '#e8822a'
            if (x - 1, y - 1) not in m or (x - 1, y) not in m:
                c = '#ffc06a'                                              # its lit edge
            elif k > .4:
                c = '#c86418'
            elif k < .18:
                c = '#f4a040'
            sp.img.p[y][x] = hx(c)
        elif t <= .1 and sp.img.p[y][x] == hx('#f2e6c8'):
            sp.img.p[y][x] = hx('#e0cc9c')                                 # the root, duller
    for i in (5, 9, 13, 17):                                              # growth lines across the ivory
        for q in range(4):
            x, y = arc(i / 24, R - wid(i / 24) / 2 + .6 + q * .9)
            x, y = int(x), int(y)
            if (x, y) in m and sp.img.p[y][x] in (hx('#f2e6c8'), hx('#fffaee')):
                sp.img.p[y][x] = hx('#dccaa4')
    sp.outline(OUT)
    bevel = sp.mask([[tip, arc(19 / 24, R - wid(19 / 24) / 2), arc(.98, R - .4)]])
    for x, y in bevel:                                                    # the worn flat face of the chisel, pale and shining
        if (x, y) in m and sp.img.p[y][x] != hx(OUT):
            sp.img.p[y][x] = hx('#fff8e8' if (x - 1, y - 1) in bevel else '#ffffff')
    root = arc(0, R)
    sp.img.rect(int(root[0]) - 1, int(root[1]) - 1, int(root[0]) + 1, int(root[1]), hx('#8a6a48'))   # the hollow root, end on
    for x, y in ((14, 22), (15, 20), (17, 18), (19, 16), (21, 14)):       # the enamel's shine
        if (x, y) in m:
            sp.img.put(x, y, hx('#fff0c0'))
    _rim(s, sp, '#ffe0a0')
    sp.onto(s)
    for x, y in ((35, 31), (38, 33), (12, 32), (15, 34)):                 # pale chips of gnawed wood
        s.dots(((x, y), (x + 1, y), (x + 1, y - 1)), '#ecd6a8')
        s.put(x + 2, y, '#b89a6a')
    for x, y, c in ((40, 6, '#ffe8b0'), (7, 9, '#ffd8a0'), (42, 22, '#ffe8b0')):
        sparkle(s, x, y, hx('#ffffff'), hx(c))
    for x, y in ((10, 4), (14, 20), (45, 14)):
        s.put(x, y, '#ffd890')
    return s


# ------------------------------------------------------------------------ epic
def naiad_tear():
    s = bank(9, 'moon')
    for r_, c in ((17, '#1a3a6e'), (13, '#24508a'), (9.5, '#3270a8')):
        scenes.halo(s, 24, 17, r_, c)                                     # its own light on the night
    r = lcg(919)
    for y in range(28, H):                                                # no gravel: it rose out of the open water
        for x in range(W):
            s.p[y][x] = hx('#0f2450' if y > 31 or (x + y) % 2 and y == 31 else '#12295a')
    for _ in range(8):
        x, y = int(next(r) * 44), 28 + int(next(r) * 8)
        s.rect(x, y, x + 2 + int(next(r) * 4), y, '#2a4c88')
    for rx, ry, c in ((16, 3.4, '#2a5a98'), (11.5, 2.4, '#4a88c8'), (7, 1.5, '#8ac0e8')):   # rings spreading on the water below it
        for a in range(0, 360, 3):
            s.put(round(24 + rx * math.cos(math.radians(a))), round(31.5 + ry * math.sin(math.radians(a))), c)
    sp = Sprite(48, 36, 0, 0, 1)
    CX, CY, R = 24.0, 20.4, 7.6
    drop = [E(CX, CY, R, R * .95)] + [[(CX, 2.4), (CX + R * .72, CY - R * .62), (CX - R * .72, CY - R * .62)]]
    m = sp.blob(drop, '#7ad0f4', '#e8fbff', '#2a78c0', hd=1, ld=2)
    for x, y in m:                                                        # brighter in the heart, ripples ringing inside
        d = math.hypot(x + .5 - CX - 1, (y + .5 - CY - 1) * 1.3)
        c = sp.img.p[y][x]
        if c == hx('#7ad0f4'):
            if d < 3:
                c = hx('#ffffff')
            elif d < 4.6:
                c = hx('#c8f2ff')
            elif abs(d - 6) < .5 or abs(d - 8.2) < .45:
                c = hx('#b4ecff')
            elif y < CY - R * .6:
                c = hx('#9ae0fa') if (x + y) % 2 else hx('#7ad0f4')
            elif x > CX + 2 and y > CY + 2:
                c = hx('#4aa0dc')
        sp.img.p[y][x] = c
    sp.outline('#0c1a3a')
    for x, y in ((20, 14), (19, 15), (19, 16), (21, 12), (22, 10)):       # a streak of shine down its left
        sp.img.put(x, y, hx('#ffffff'))
    sp.img.put(28, 25, hx('#ffffff'))
    sp.onto(s)
    for x, y in ((8, 9), (40, 14), (10, 25), (37, 26), (16, 3)):
        sparkle(s, x, y, hx('#ffffff'), hx('#9fe0ff'))
    for x, y in ((31, 6), (5, 17), (44, 6), (18, 29), (33, 31)):
        s.put(x, y, '#cfefff')
    return s


IDS = ['smooth_pebble', 'willow_twig', 'caddis_case', 'watercress', 'gold_flake', 'kingfisher_feather', 'river_agate',
       'bog_oak', 'beaver_tooth', 'naiad_tear']
CREATURES = ['giant_otter', 'pink_river_dolphin', 'giant_salamander']
import materials  # noqa: E402  (placeholders until drawn)
CARDS = {i: materials.CARDS['reed'] for i in IDS + CREATURES}
CARDS.update({'bog_oak': bog_oak, 'beaver_tooth': beaver_tooth, 'naiad_tear': naiad_tear, 'gold_flake': gold_flake, 'kingfisher_feather': kingfisher_feather, 'river_agate': river_agate, 'smooth_pebble': smooth_pebble, 'willow_twig': willow_twig, 'caddis_case': caddis_case, 'watercress': watercress})
