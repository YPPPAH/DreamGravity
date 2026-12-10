"""What the River gives up in place of the Lake's water finds (a cast that hooks no fish), by tier:
    common    Smooth Pebble, Willow Twig, Caddis Case, Watercress
    uncommon  Gold Flake, Kingfisher Feather, River Agate
    rare      Bog Oak, Beaver Tooth
    epic      Naiad Tear
and the three Superior water creatures only the fish run gives: Giant Otter, Pink River Dolphin, Giant Salamander.
Drawn like materials.py (the object centred, lit from the upper left, outlined, on a backdrop; rarer = more
sparkle and a grander backdrop) and creatures_water.py (the animal as Sprites, so it gives the silhouette).
The finds lie on a gravel bar by the running river (bank()); its light turns golden for the rare ones and to
moonlight for the epic one. The creatures each have their own place: the giant otter roars on a log in a jungle
river, the pink river dolphin leaps through a ring of water in a flooded forest, the giant salamander lunges
along the bed of a fast mountain stream. Backdrop shapes are painted straight onto the picture (_fill), so
only the find or the animal makes the card's silhouette.
"""
import math

import scenes
from creatures_water import _creases, _tube
from items import _oval
from px import Img, blend, hx, lcg, sparkle
from sprite import E, Sprite

OUT = '#1a1020'
W, H = 48, 36


def _fill(img, shapes, c):
    """Paint shapes (as Sprite.mask takes them) straight onto the backdrop: unlike scenes.ell and scenes.poly,
    nothing is pasted, so the build does not count them in the card's silhouette."""
    for x, y in Sprite(W, H, 0, 0, 1).mask(shapes):
        img.put(x, y, c)


def _ell(img, cx, cy, rx, ry, c):
    _fill(img, [E(cx, cy, rx, ry)], c)


def _poly(img, pts, c):
    _fill(img, [pts], c)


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
        _ell(s, 39, 4, 2.6, 2.6, '#f4f2dc')                          # the moon
        _ell(s, 38.4, 3.4, 1.4, 1.4, '#ffffff')
    elif mood == 'gold':
        _ell(s, 36, 10, 4, 4, '#ffeec0')                             # the low sun over the far bank
        _ell(s, 36, 10, 2.6, 2.6, '#fffbe8')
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
        _ell(s, rx, ry, 3, 1.8, ROCK[0])
        _ell(s, rx - .6, ry - .7, 1.8, .9, ROCK[1])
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
    _ell(s, 24, 31.4, 18, 2.6, '#7d8a84')                           # the damp patch they were tipped out on
    _ell(s, 24, 31.8, 15, 1.6, '#6f7c76')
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

    leaves = [leaf(37, 9.4, -62, 10, 2.0), leaf(41.6, 12.4, -10, 6.4, 1.7), leaf(30, 18, 205, 9, 1.9), leaf(24, 21, 120, 7, 1.7)]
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
    CX, CY, R, A0, A1 = 35.0, 38.0, 20.0, 194, 282                         # lying on its side, curved like a claw

    def arc(t, rr):
        a = math.radians(A0 + (A1 - A0) * t)
        return CX + rr * math.cos(a), CY + rr * math.sin(a)

    def wid(t):
        return 6.8 + 1.6 * math.sin(math.pi * t * .8)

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
            c = '#e0661a'
            if (x - 1, y - 1) not in m or (x - 1, y) not in m:
                c = '#ffc06a'                                              # its lit edge
            elif k > .36:
                c = '#ff9238'
            elif k < .17:
                c = '#9a3c12'                                              # where the enamel meets the ivory
            sp.img.p[y][x] = hx(c)
        elif t <= .1 and sp.img.p[y][x] == hx('#f2e6c8'):
            sp.img.p[y][x] = hx('#e0cc9c')                                 # the root, duller
    sp.outline(OUT)
    bevel = sp.mask([[tip, arc(19 / 24, R - wid(19 / 24) / 2), arc(.98, R - .4)]])
    for x, y in bevel:                                                    # the worn flat face of the chisel, pale and shining
        if (x, y) in m and sp.img.p[y][x] != hx(OUT):
            sp.img.p[y][x] = hx('#fff8e8' if (x - 1, y - 1) in bevel else '#ffffff')
    root = arc(0, R)
    sp.img.rect(int(root[0]) - 1, int(root[1]) - 1, int(root[0]) + 1, int(root[1]), hx('#8a6a48'))   # the hollow root, end on
    for x, y in ((16, 25), (17, 23), (18, 21), (20, 19), (22, 17)):       # the enamel's shine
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


# ------------------------------------------------------------------- creatures
def giant_otter():
    s = Img(W, H)
    s.bands([(0, '#6a9a64'), (5, '#5f8e5a'), (11, '#52804e')])            # the jungle wall across the river, hazy in the heat
    r = lcg(1201)
    for _ in range(34):                                                   # big leaves
        x, y = next(r) * W, next(r) * 15
        _ell(s, x, y, 1.6 + next(r) * 2.2, .9 + next(r) * 1.2, ('#3f6a3c', '#4a7a44', '#7aaa68', '#5a8a50')[int(next(r) * 4)])
    scenes.halo(s, 15, 10, 9, '#8cba7a')                                  # a gap of light behind the roar
    for x0 in (3, 33, 44):                                                # hanging lianas
        for y in range(0, 15):
            s.put(x0 + round(math.sin(y * .5 + x0) * .8), y, '#2f4a2a')
    for x in range(W):                                                    # the far bank's edge
        s.put(x, 15, '#3a5a34')
        if x % 3:
            s.put(x, 16, '#4a6a3e')
    s.rect(0, 17, W - 1, H - 1, '#94a070')                               # the tea-brown jungle river
    for y0, c in ((21, '#889464'), (26, '#7c8858'), (31, '#707c4e')):
        for y in range(y0, H):
            for x in range(W):
                if y > y0 or (x + y) % 2 == 0:
                    s.put(x, y, c)
    for _ in range(12):
        x, y = int(next(r) * 44), 18 + int(next(r) * 17)
        s.rect(x, y, x + 2 + int(next(r) * 4), y, '#b8c492' if next(r) < .6 else '#646e44')
    _poly(s, [(0, 30), (14, 28.2), (30, 27.2), (48, 26.2), (48, 31.4), (30, 32.6), (14, 33.6), (0, 35.6)], '#6a4428')   # the log
    _poly(s, [(0, 30), (14, 28.2), (30, 27.2), (48, 26.2), (48, 27.6), (30, 28.6), (14, 29.6), (0, 31.4)], '#9a6c42')
    for x0 in (3, 12, 22, 36, 44):                                        # bark grooves and moss
        y = 31.6 - x0 * .08
        s.line(x0, round(y + .8), x0 + 3, round(y + .6), '#4a2c18')
    for x in range(0, 48, 2):
        y = round(29.8 - x * .078)
        if (x * 7) % 5 < 3:
            s.put(x, y, '#6a9a3a')
    for x in range(W):
        if (x + 1) % 2 == 0:
            s.put(x, 35, '#5a5a38')

    sp = Sprite(48, 36, 0, 0, 1)
    F, FH, FL = '#5a3826', '#84583c', '#36201a'                            # dark chocolate fur
    C, CH, CL = '#ecdab4', '#fff4d8', '#bca47e'
    sp.blob(_tube("30,27.4,3 36,27,2.6 41,26,2 45,24.4,1.3 47.6,23.2,.7"), F, FH, FL)           # the long flat tail along the log
    sp.blob(["28.6,27 33,27.4 34,30 29.4,30.4"], F, FH, FL)                                      # hind foot
    sp.blob(_tube("31,24.4,4.2 26,21.4,5.2 21,17.6,5.2 17.4,12.8,4.8"), F, FH, FL, hd=2, ld=2)     # thick body, rearing up
    sp.blob([E(16, 8.6, 5.2, 4.6)], F, FH, FL, hd=2)                                             # head thrown back
    sp.blob([E(19.4, 5.2, 1.3, 1.3)], F, FH, FL)                                                 # small ear
    sp.blob(["13.6,6.4 8.8,3.6 7.8,5.6 12,9.4"], F, FH, FL)                                          # upper jaw
    sp.blob(["13,10.8 9,10.2 8.6,12 12.6,13.2"], F, FH, FL)                                    # lower jaw, dropped open
    sp.blob(["12.8,8.2 8.8,5.2 8.8,10.2 12.8,10.8"], '#9a2a38', None, '#5a1420')                     # the roaring mouth
    sp.blob(["12.8,12.2 18.8,12.6 20,16.6 17.4,19 15,17.8 13,15.4"], C, CH, CL)                              # the cream throat blotch
    sp.blob(_tube("20,19,1.8 19.4,23.4,1.6 19,27,1.5"), F, FH, FL)                                # front leg, on the log
    sp.blob([E(19.4, 28.2, 2.4, 1.2)], FL)                                                       # webbed paw
    sp.blob(_tube("17.4,19.4,1.6 13.4,20.4,1.4 10.6,19.2,1.2"), F, FH, FL)                           # the other arm raised, claws out
    sp.blob([E(9.8, 18.8, 1.8, 1.4)], FL, F)
    sp.outline(OUT)
    _creases(sp, '#2a160e')
    for x, y in ((9, 5), (11, 7), (9, 10), (11, 10)):                                            # fangs
        sp.img.put(x, y, hx('#ffffff'))
    sp.img.rect(8, 3, 9, 3, hx('#12090c'))                                                       # nose
    sp.img.rect(14, 6, 15, 6, hx('#12090c'))                                                     # eye, screwed shut in the roar
    sp.img.put(14, 5, hx(FH))
    for x, y in ((14, 13), (16, 17), (13, 15), (19, 15)):                                        # the blotch's ragged edge
        sp.img.put(x, y, hx(F))
    for x, y in ((7, 18), (8, 20), (7, 20)):                                                     # claws
        sp.img.put(x, y, hx('#e8e0d0'))
    for x, y in ((19, 12), (23, 15), (27, 18), (31, 21), (13, 5)):                               # wet gleam on the fur
        if sp.img.get(x, y)[3] and sp.img.get(x, y) != hx(OUT):
            sp.img.put(x, y, hx('#b08a64'))
    sp.onto(s)
    for i in range(11):                                                   # water drops swirling up round its roar
        t = math.radians(150 + i * 34)
        rr = 9 + i * .9
        x, y = round(16 + rr * math.cos(t)), round(11 + rr * .7 * math.sin(t))
        if not (0 <= x < W - 1 and 1 <= y < 26) or any(s.get(x + dx, y + dy) == hx(OUT) for dx in (0, 1) for dy in (0, 1)):
            continue
        s.put(x, y, '#ffffff')
        s.put(x + 1, y, '#bfeefc')
        s.put(x, y + 1, '#8fd3ea')
        s.put(x + 1, y + 1, '#5fb4d8')
    return s


def pink_river_dolphin():
    s = Img(W, H)
    s.bands([(0, '#c8e0a0'), (5, '#a8cc88'), (10, '#88b070'), (16, '#6a9458')])   # light through the flooded forest
    r = lcg(1301)
    for _ in range(26):                                                   # the canopy overhead
        x, y = next(r) * W, next(r) * 7 - 1
        _ell(s, x, y, 2.4 + next(r) * 3, 1.4 + next(r) * 1.6, ('#2f5a2e', '#3f6e36', '#56874a')[int(next(r) * 3)])
    for x0, w_, c, c2 in ((2, 3, '#4a3a2c', '#5e4a38'), (13, 2, '#6a5a44', '#7e6c52'), (38, 4, '#4a3a2c', '#5e4a38'),
                          (31, 2, '#7a6a52', '#8e7c62'), (46, 2, '#5a4a38', '#6e5c46')):   # trunks standing in the water
        s.rect(x0, 3, x0 + w_ - 1, 23, c)
        s.rect(x0, 3, x0, 23, c2)
        for y in range(18, 24):                                           # the high-water mark
            if y % 2:
                s.put(x0 + (y % w_), y, '#8a8064')
    for x, y in ((8, 2), (24, 4), (43, 1), (19, 9)):                       # hanging moss
        s.rect(x, y, x, y + 3, '#5a7a3a')
    s.rect(0, 24, W - 1, H - 1, '#2e3a2c')                               # dark tea-coloured flood water
    for y0, c in ((28, '#26322a'), (32, '#1e2a24')):
        for y in range(y0, H):
            for x in range(W):
                if y > y0 or (x + y) % 2 == 0:
                    s.put(x, y, c)
    for x0, w_ in ((2, 3), (13, 2), (38, 4), (31, 2), (46, 2)):           # the trunks' broken reflections
        for y in range(25, 33, 2):
            s.rect(x0 + (y % 3 == 0), y, x0 + w_ - 1, y, '#4a4a38')
    for _ in range(10):
        x, y = int(next(r) * 44), 25 + int(next(r) * 10)
        s.rect(x, y, x + 2 + int(next(r) * 3), y, '#5a6a50')
    for x in range(W):
        s.put(x, 24, '#7a8a6a' if (x * 3) % 7 < 4 else '#5a6a4a')
    for rx, ry, c in ((14.5, 11.2, '#7ad0e8'), (13.5, 10.2, '#d8f6ff')):  # the ring of water it leaps through: the back half
        for a in range(0, 360, 2):
            if 150 < a < 250:
                continue
            x, y = round(24 + rx * math.cos(math.radians(a))), round(15 + ry * math.sin(math.radians(a)))
            s.put(x, y, c)

    sp = Sprite(48, 36, 0, 0, 1)
    P, PH, PL = '#e894ae', '#ffd0dc', '#a85a78'
    sp.blob(["7.4,26.4 3,23 1.2,24.4 3.8,27.6 1,30.6 2.6,31.8 6.6,29.6"], P, PH, PL)              # tail flukes
    body = _tube("6.6,28,1.2 10,24,2.6 14.6,18,3.8 20,13.6,4.6 26,11.4,4.8 31.4,11.8,4.2")
    m = sp.blob(body + [E(35.2, 11.4, 4.2, 4.0)], P, PH, PL, hd=2, ld=2)                         # body and the bulging melon
    for x, y in m:                                                        # greyer pink along the back, palest on the belly
        bx = x + .5
        top = min(yy for xx, yy in m if xx == x)
        if y - top < 2 and sp.img.p[y][x] == hx(P):
            sp.img.p[y][x] = hx('#c88aa4')
        elif (x + 1, y + 2) not in m and sp.img.p[y][x] == hx(P) and bx > 12:
            sp.img.p[y][x] = hx('#f8bcd0')
    sp.blob(["20.6,9.4 24,7.6 27.6,8.4"], '#c88aa4', PH, PL)                                      # a low ridge, no tall fin
    sp.blob(_tube("38.2,14.6,1.2 41.2,16.6,.9 44.4,18.8,.75 46.4,19.8,.55"), P, PH, PL)            # the long slender beak
    sp.blob(["27.4,15 25.4,21.6 28.8,21 30.6,16"], P, PH, PL)                                    # broad paddle flipper
    sp.outline(OUT)
    sp.img.put(35, 13, hx('#12090c'))                                                            # a small eye
    sp.img.put(34, 12, hx(PL))
    for x, y in ((37, 15), (38, 16), (39, 16), (41, 17), (42, 18)):                              # the line of the mouth
        sp.img.put(x, y, hx(PL))
    for x, y in ((18, 13), (21, 11), (24, 10), (33, 8), (34, 8)):                                 # wet shine
        if sp.img.get(x, y)[3] and sp.img.get(x, y) != hx(OUT):
            sp.img.put(x, y, hx('#ffffff'))
    sp.onto(s)
    for rx, ry, c in ((14.5, 11.2, '#7ad0e8'), (13.5, 10.2, '#d8f6ff')):  # ... and the front half, over it
        for a in range(152, 249, 2):
            x, y = round(24 + rx * math.cos(math.radians(a))), round(15 + ry * math.sin(math.radians(a)))
            s.put(x, y, c)
    _ell(s, 6, 30.6, 5.4, 1.6, '#b8e6f2')                           # the splash where it left the water
    _ell(s, 6, 30, 3.6, .9, '#ffffff')
    for x, y in ((2, 27), (10, 26), (12, 29), (1, 29), (9, 23), (4, 21)):
        s.put(x, y, '#e8fbff')
    for x, y in ((40, 23), (43, 26), (36, 4), (12, 5)):                    # drops shed from the ring
        s.put(x, y, '#d8f6ff')
    return s


def giant_salamander():
    s = Img(W, H)
    s.bands([(0, '#9adcd0'), (3, '#6cbcb4'), (8, '#57a6a2'), (15, '#4a9494'), (22, '#3e8286'), (28, '#357276')])   # a cold clear mountain stream, from under the water
    for x in range(W):                                                    # the rushing surface overhead
        s.put(x, 0, '#e8fbff' if (x * 5) % 7 < 3 else '#b8ece8')
        if (x * 3) % 5 < 2:
            s.put(x, 1, '#c8f2ec')
    for y in range(2, 26):                                                # light rippling down through it
        for x in range(W):
            if (x + y * .5) % 11 < 2 and (x + y) % 2 == 0:
                s.put(x, y, blend(s.p[y][x], '#d8fff4', .22 * (1 - y / 30)))
    for cx, cy, rx, ry in ((3, 14, 8, 9), (45, 12, 7, 10), (40, 30, 9, 5)):   # mossy boulders
        _ell(s, cx, cy, rx, ry, '#4a5a5e')
        _ell(s, cx - rx * .2, cy - ry * .25, rx * .7, ry * .6, '#5e6e70')
        _ell(s, cx - rx * .15, cy - ry * .62, rx * .75, ry * .35, '#4f8a4a')   # moss on its crown
        _ell(s, cx - rx * .3, cy - ry * .7, rx * .4, ry * .18, '#6aa85a')
    s.rect(0, 31, W - 1, H - 1, '#6a6a5a')                               # the stony bed
    r = lcg(1401)
    for _ in range(30):
        x, y = int(next(r) * W), 31 + int(next(r) * 5)
        _ell(s, x, y, 1 + next(r) * 1.4, .8, ('#8a8a78', '#54544a', '#9a9480', '#76705e')[int(next(r) * 4)])
    for x in range(W):
        if (x * 7) % 9 < 5:
            s.put(x, 31, '#8a8a76')
    for _ in range(16):                                                   # the current racing past
        x, y = int(next(r) * 44), 3 + int(next(r) * 26)
        s.rect(x, y, x + 3 + int(next(r) * 5), y, '#bff0ea' if next(r) < .6 else '#2f6a6e')

    sp = Sprite(48, 36, 0, 0, 1)
    B, BH, BL = '#6e604a', '#9a8a68', '#42362a'                            # wrinkled brown-grey hide
    sp.blob(["9.4,21 5.4,17.6 1.6,15.2 0.4,16.8 2.4,21 5.6,25 9.6,27"], B, BH, BL)                # the tall flat tail, swept up
    sp.blob(_tube("14,27,1.8 11,29.4,1.4 8.4,30.4,1.1"), B, BH, BL)                               # hind leg, pushing off
    sp.blob(_tube("30.4,24.6,1.8 34,27.4,1.4 37.6,28.8,1.1"), B, BH, BL)                          # front leg, reaching forward
    body = _tube("7.6,22.6,2.6 12,24.6,3.6 18,25.6,4.2 24,24.6,4.6 29.6,22.4,4.4 33.4,20.4,4")
    m = sp.blob(body, B, BH, BL, hd=2, ld=2)
    sp.blob(["34,21 44.4,18.6 44.4,21.2 35,22.8"], '#6a3434', None, '#3a1616')                     # the gaping mouth
    sp.blob([_oval(39.6, 22.4, 5.8, 1.8, -6)], '#7a6c54', '#9a8a68', BL)                          # the lower jaw, dropped open
    sp.blob([_oval(38.6, 18.2, 6.6, 3.6, -12), E(44, 18.6, 1.6, 1.8)], B, BH, BL, hd=2)          # the broad, round, flat head, raised
    sp.blob(["5.6,30 10.4,29.6 10.6,31.4 5.4,31.6", "36,28.4 41,28.6 41,30.4 36,30.4"], BL, B)       # splayed toes
    sp.outline(OUT)
    for x, y in m:                                                        # dark blotches and pale mottles all over
        h = (x * 37 + y * 61 + (x // 3) * 11) % 19
        if sp.img.p[y][x] == hx(B):
            if h < 3:
                sp.img.p[y][x] = hx('#4e4234')
            elif h == 7:
                sp.img.p[y][x] = hx('#8a7a5c')
    for i in range(6, 33, 2):                                             # the wrinkled skin fold down its flank
        x = i
        y = int(26.6 + .6 * math.sin(i * .35)) + (1 if i < 12 else 0) - (1 if i > 28 else 0)
        if sp.img.get(x, y)[3] and sp.img.get(x, y) != hx(OUT):
            sp.img.put(x, y, hx('#9a8a68'))
            if sp.img.get(x + 1, y + 1)[3] and sp.img.get(x + 1, y + 1) != hx(OUT):
                sp.img.put(x + 1, y + 1, hx(BL))
    for x0, y0 in ((16, 22), (21, 21), (26, 20), (12, 23)):               # creases across the back
        sp.img.put(x0, y0, hx(BL))
        sp.img.put(x0 + 1, y0 + 1, hx(BL))
    for x in range(34, 46):                                               # the wide mouth line, a little open
        y = round(21.2 - (x - 34) * .14)
        if sp.img.get(x, y)[3] and sp.img.get(x, y) != hx(OUT):
            sp.img.put(x, y, hx('#3a1616'))
            if x > 39:
                sp.img.put(x, y + 1, hx('#6a3434'))
    sp.img.put(37, 16, hx('#12090c'))                                     # tiny beady eyes, high on the head
    sp.img.put(41, 15, hx('#12090c'))
    sp.img.put(36, 16, hx('#c8b88a'))
    sp.img.put(45, 17, hx(BL))                                            # nostril
    for x, y in ((35, 15), (19, 21), (25, 20), (30, 18)):                 # wet gleam
        if sp.img.get(x, y)[3] and sp.img.get(x, y) != hx(OUT):
            sp.img.put(x, y, hx('#b8a882'))
    sp.onto(s)
    for x, y, big in ((45, 12, 1), (46, 8, 0), (44, 5, 1), (46, 2, 0), (12, 16, 0), (20, 14, 1), (9, 9, 0), (39, 9, 0)):   # bubbles
        s.put(x, y, '#ffffff')
        if big:
            s.put(x + 1, y, '#bff0ea')
            s.put(x, y + 1, '#bff0ea')
            s.put(x + 1, y + 1, '#7ac8c4')
    return s


IDS = ['smooth_pebble', 'willow_twig', 'caddis_case', 'watercress', 'gold_flake', 'kingfisher_feather', 'river_agate',
       'bog_oak', 'beaver_tooth', 'naiad_tear']
CREATURES = ['giant_otter', 'pink_river_dolphin', 'giant_salamander']
CARDS = {i: globals()[i] for i in IDS + CREATURES}
