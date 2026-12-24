"""The River's gear and things drawn as cards (assets/art/gear-*.png), like gear.py: Sprites shaded from the
upper left and outlined on a backdrop, the rarer the grander.
    bait   Golden Roe (epic, only from the fish run): golden eggs glowing in a little jar and on a leaf
    rod    Leaping Salmon Rod (epic, built at the mill from four parts): over the river at sunrise, a salmon leaping
    parts  Ironwood Blank, Silver Reel, Silk Line, Leaping Lure (rare): each alone, at the mill or in the river
    dishes cooked at the campfire: Fish Skewer (basic), Grilled Dace (common), Herb Trout, River Chowder (uncommon),
           Smoked Fish, Golden Pie (rare), Grand Skewer, Hunter's Stew (superior), Feast of the Run (epic)
    other  Map Piece (rare), Treasure Map (epic: four pieces joined)

    python3 tools/art/gear.py          # draws these with the Lake's gear
"""
import math

import scenes
from gear import GOLD, OUT, STEEL, Rod, _line_to, layer, tint
from px import FIRE, Img, blend, col, hx, lcg, sparkle
from sprite import E

ROE = ('#ffb42a', '#fff1a0', '#c8701a')          # the golden eggs: their gold, the light on them, their shade
IRON = ('#4a2c1c', '#8a5a3a', '#22120a')          # ironwood: dark, polished
BRASS = ('#c8962a', '#f0d070', '#7a5418')
SILVER = ('#c0c8d8', '#f4f8ff', '#5a637a')
SILK = ('#f4eee0', '#ffffff', '#c8bca0')
PINK = ('#f0a0b0', '#ffe0e8', '#a85a74')          # the salmon's pink
WD = ('#8a5a30', '#b07a48', '#5a3820')            # plain wood (gear.py's)
PARCH = ('#e8d4a0', '#fff0c8', '#b8965a')         # old parchment
TEAR = ('#4ab8ff', '#e0f6ff', '#1a5ab0')          # a naiad's tear (river_finds: naiad_tear), glowing blue


# ------------------------------------------------------------------ helpers
def _fish(sp, cx, cy, L, h, deg=0.0, flip=False, back='#5a6a7a', side='#a8b4c0', belly='#e8eef2', fin=None,
          hi=None, lo=None, dorsal=True, eye=True):
    """A fish seen from the side, nose to tail L long and h high, its middle at (cx, cy), turned by deg (its
    head to the right, or the left if flipped; negative turns its head up). Coloured in three bands (back,
    side, belly) and shaded from the upper left. Returns its mask and a function from its own coordinates
    (u along it, v down it) to the picture's."""
    a = math.radians(deg)
    ca, sa = math.cos(a), math.sin(a)
    fx = -1 if flip else 1
    k = h / 2

    def at(u, v):
        u *= fx
        return (cx + u * ca - v * sa, cy + u * sa + v * ca)

    def local(x, y):
        dx, dy = x + .5 - cx, y + .5 - cy
        return fx * (dx * ca + dy * sa), -dx * sa + dy * ca

    body = [(.5 * L, .05 * k), (.36 * L, -.78 * k), (.1 * L, -k), (-.15 * L, -.85 * k), (-.3 * L, -.36 * k), (-.34 * L, -.16 * k),
            (-.5 * L, -.8 * k), (-.43 * L, 0), (-.5 * L, .8 * k), (-.34 * L, .16 * k), (-.3 * L, .36 * k), (-.15 * L, .8 * k),
            (.1 * L, .96 * k), (.36 * L, .76 * k)]
    shapes = [[at(u, v) for u, v in body]]
    fins = []
    if dorsal:
        fins = [[at(.08 * L, -.92 * k), at(-.1 * L, -1.55 * k), at(-.2 * L, -.78 * k)]]
    m = sp.mask(shapes)
    fm = sp.mask(fins) - m if fins else set()
    m |= fm
    fin = fin or blend(side, back, .5)
    hi = hi or blend(side, '#ffffff', .55)
    lo = lo or blend(back, '#1a1020', .35)
    for x, y in m:
        u, v = local(x, y)
        if (x, y) in fm or u < -.33 * L:
            c = fin
        elif v < -.3 * k:
            c = back
        elif v > .32 * k:
            c = belly
        else:
            c = side
        if (x - 1, y - 1) not in m and (x, y - 1) not in m:
            c = hi if (x, y) not in fm else blend(fin, '#ffffff', .35)
        elif (x + 1, y + 1) not in m and (x, y + 1) not in m:
            c = lo
        sp.img.p[y][x] = col(c)
    if eye:
        ex, ey = at(.33 * L, -.18 * k)
        sp.img.put(int(ex), int(ey), col('#1a1020'))
    return m, at


def _rot(pts, cx, cy, deg, k=1.0):
    a = math.radians(deg)
    ca, sa = math.cos(a), math.sin(a)
    return [(cx + k * (x * ca - y * sa), cy + k * (x * sa + y * ca)) for x, y in pts]


def _flames(s, cx, by, w, h):
    """A campfire's flames, w wide each side and h high, standing on (cx, by)."""
    tpl = [(-1, 0), (-.95, -.4), (-.72, -.3), (-.66, -.78), (-.4, -.5), (-.22, -1), (0, -.6), (.2, -.92), (.42, -.42),
           (.66, -.7), (.78, -.28), (.96, -.36), (1, 0)]
    fl = layer()
    for k_, c in ((1, FIRE['r']), (.72, FIRE['n']), (.45, FIRE['y']), (.2, FIRE['W'])):
        pts = [(cx + x * w * k_, by + y * h * k_) for x, y in tpl]
        if k_ == 1:
            fl.blob([pts], c, '#ff6a4a', FIRE['R'])
        else:
            fl.blob([pts], c)
    fl.outline(OUT)
    fl.onto(s)


def _logs(s, cx, by, w=9):
    """Two logs crossed under a fire, their cut ends pale."""
    lg = layer()
    for d in (-1, 1):
        lg.blob([[(cx - d * w, by - 3.6), (cx - d * (w - 1.4), by - 5.2), (cx + d * w, by - .4), (cx + d * (w - 1.4), by + 1.2)]], *WD)
    for d in (-1, 1):
        lg.blob([E(cx - d * (w - .6), by - 4.2, 1.3, 1.3)], '#d8b07a', '#f0d0a0', '#a8844a')
    lg.outline(OUT)
    lg.onto(s)


def _coals(s, cx, cy, rx, ry=2.0):
    """A bed of glowing coals."""
    r = lcg(int(cx * 7 + cy))
    for y in range(int(cy - ry), int(cy + ry) + 1):
        for x in range(int(cx - rx), int(cx + rx) + 1):
            if ((x + .5 - cx) / rx) ** 2 + ((y + .5 - cy) / ry) ** 2 <= 1:
                v = next(r)
                s.put(x, y, '#2a1414' if v < .35 else '#5a1a14' if v < .6 else FIRE['r'] if v < .8 else FIRE['n'] if v < .94 else FIRE['y'])


def _night(v=0, glow=(24, 30), ground=28):
    """The River's woods at night, a campfire's glow in the middle."""
    s = Img(48, 36)
    s.bands([(0, '#0e1430'), (8, '#141c3a'), (16, '#1a2440')])
    r = lcg(500 + v * 13)
    for _ in range(9):
        s.put(int(next(r) * 48), int(next(r) * 12), '#cfe6ff')
    for x in range(48):                                                                                  # firs, dark against the sky
        hgt = 7 + int(5 * abs(math.sin(x * .41 + v))) + (3 if (x + v) % 9 == 4 else 0)
        s.rect(x, ground - hgt, x, ground, '#0c1a1e' if (x // 3 + v) % 2 else '#102226')
    for rr, c in ((24, '#2a2234'), (18, '#3e2a30'), (12, '#5a3428'), (7, '#7a4424')):
        scenes.halo(s, glow[0], glow[1], rr, c, ry=.8)
    s.rect(0, ground, 47, 35, '#2a1c16')
    for x in range(48):
        k = max(0, 1 - abs(x - glow[0]) / 22)
        s.put(x, ground, blend('#3a2a1e', '#a86a34', k * .7))
        for y in range(ground + 1, 36):
            if (x + y) % 2 == 0:
                s.put(x, y, blend('#2a1c16', '#6a3e22', k * .7))
    return s


def _steam(s, x0s, top=0, n=7, c='#e6ecf8', c2='#b8c4dc'):
    for k, (x0, ph) in enumerate(x0s):
        for y in range(top, top + n - k % 2):
            x = x0 + round(math.sin((y + ph) * .9) * 1.3)
            s.put(x, y, c if y > top + 1 else c2)


def _bench(s, top=26):
    """The mill's workbench: planks, lit from the left, a wall of boards behind."""
    s.bands([(0, '#3a2a22'), (12, '#40302a'), (22, '#46342a')])
    for x in range(0, 48, 7):
        s.rect(x, 0, x, top - 1, '#2c2018')
    for x in range(48):
        for y in range(top):
            if ((x - y * .5) % 19) < 5 and (x + y) % 2 == 0:
                s.put(x, y, blend(s.p[y][x], '#f4d8a0', .14))
    for y in range(top, 36):
        for x in range(48):
            c = WD[1] if y == top else WD[0] if (y - top) % 4 else WD[2]
            if (x * 7 + y * 3) % 29 == 0 and y != top:
                c = WD[2]
            s.put(x, y, c)
    for x, y in ((6, 31), (7, 31), (40, 33), (22, 34), (23, 34), (33, 29)):                              # shavings
        s.put(x, y, '#f0d8a0')


# ------------------------------------------------------------- Golden Roe
def _egg(sp, x, y, r=1.6):
    """One golden egg, ringed in dark amber so it stands apart from its neighbours, a bright dot of light on it."""
    e = layer()
    e.blob([E(x, y, r, r)], *ROE)
    ex, ey = int(x), int(y)
    e.img.put(ex, ey, col('#f08a2a'))                                                                    # the eye of the fry inside
    e.img.put(ex - 1, ey - 1, col('#ffffff'))
    e.outline('#b8600e')
    e.onto(sp.img)


def roe():
    s = Img(48, 36)
    s.bands([(0, '#123a44'), (8, '#164450'), (16, '#1a4e58'), (24, '#1e5660')])                           # the river at dusk
    for x in range(48):
        for y in range(0, 26, 3):
            if (x * 5 + y * 7) % 13 < 3:
                s.put(x, y, '#2a6a74')
    for rr, c in ((20, '#24585a'), (15, '#3a6a50'), (10, '#6a7a3a')):                                    # the gold's glow
        scenes.halo(s, 30, 17, rr, c)
    for x in range(48):                                                                                   # the stone it stands on
        top = 27 + round(math.sin(x * .4) * .7)
        s.rect(x, top, x, 35, '#4a5450')
        s.put(x, top, '#6a7670')
        if (x * 3) % 7 == 0:
            s.put(x, top + 3, '#3a4440')
    scenes.shadow(s, 31, 29, 9, '#2a3430')
    # the jar: a little glass jar, a cork in it, full of glowing eggs
    jar = layer()
    jm = jar.blob([[(23.5, 9.5), (38.5, 9.5), (39.5, 12), (39.5, 28), (38, 29.6), (24, 29.6), (22.5, 28), (22.5, 12)]],
                  '#2a6a6a', '#bfeeee', '#1a4446')
    inside = jar.mask([[(24, 13), (38, 13), (38, 28.2), (24, 28.2)]])
    for x, y in inside:
        jar.img.p[y][x] = col(ROE[2])
    jar.blob([[(26, 6.5), (36, 6.5), (36.5, 9.5), (25.5, 9.5)]], '#c8965a', '#e8c088', '#8a5a2a')         # the cork
    jar.blob([[(23, 9.2), (39, 9.2), (39, 10.8), (23, 10.8)]], '#7ab8b8', '#d8ffff', '#3a7a7a')            # its neck ring
    jar.outline(OUT)
    jar.onto(s)
    eg = layer()
    r = lcg(9)
    pts = [(25 + (i % 4) * 4.2 + (2.1 if (i // 4) % 2 else 0), 27.4 - (i // 4) * 3.6) for i in range(28)]
    for x, y in reversed(pts):
        if 23 <= x <= 40 and y >= 12:
            _egg(eg, x, y + (next(r) - .5) * .4, 2.0)
    for x, y in [(x, y) for y in range(36) for x in range(48) if eg.img.p[y][x][3]]:
        if (x, y) not in inside:
            eg.img.p[y][x] = (0, 0, 0, 0)
    eg.onto(s)
    for x, y in inside:                                                                                   # the glass over them: a shine down its left
        if x in (25, 26) and 13 < y < 26:
            s.put(x, y, blend(s.p[y][x], '#ffffff', .6 if x == 25 else .3))
    for x in range(26, 37):                                                                               # twine round its neck
        s.put(x, 11, '#d8b878' if x % 2 else '#a8844a')
    for x, y in ((24, 12), (23, 13), (23, 14)):
        s.put(x, y, '#d8b878')
    # the leaf in front, a heap of loose eggs on it
    lf = layer()
    lf.blob([[(-1, 27.6), (6, 24.6), (16, 23.4), (25, 25.4), (31, 30.4), (27, 34), (16, 35.8), (1, 35.8)]], '#4a9a3a', '#8ad86a', '#2a6a2a')
    lf.outline(OUT)
    for x in range(1, 30):                                                                                 # its vein
        y = round(29.4 + (x - 1) * .04)
        if lf.img.p[y][x][3] and lf.img.p[y][x] != col(OUT):
            lf.img.put(x, y, col('#2a6a2a'))
    lf.onto(s)
    eg = layer()
    rows = ((21.4, (14,)), (24.4, (10, 14.2, 18.4)), (27.4, (8, 12.2, 16.4, 20.6)), (30.6, (6, 10.2, 14.4, 18.6, 22.8)))
    for y, xs in rows:                                                                                     # a mound of them, the back rows first
        for x in xs:
            _egg(eg, x, y, 2.1)
    eg.outline(OUT)
    eg.onto(s)
    eg = layer()
    _egg(eg, 26, 33, 2.0)
    _egg(eg, 43, 31, 2.0)
    eg.outline(OUT)
    eg.onto(s)
    sparkle(s, 42, 6, hx('#ffffff'), hx('#ffd24a'))
    sparkle(s, 8, 18, hx('#fff6c8'), hx('#ffb42a'))
    sparkle(s, 20, 5, hx('#ffffff'), hx('#ffd24a'))
    for x, y in ((44, 15), (17, 13), (3, 10), (45, 24), (34, 3), (6, 23)):
        s.put(x, y, '#ffe08a')
    return s


# ----------------------------------------------------------- the rod's parts
def blank():
    s = Img(48, 36)
    _bench(s, 25)
    rod = Rod((4.5, 32), (43.5, 5))
    sp = layer()
    sp.blob([rod.quad(3, rod.L - 2, 2.1, 1.2)], *IRON)                                                    # the blank, tapering
    sp.blob([E(*rod.pt(3.2), 2.1, 2.1)], *IRON)
    sp.blob([rod.quad(rod.L - 5.6, rod.L - 1.4, 1.75, 1.75)], *BRASS)                                     # the brass ferrule at its tip end
    sp.blob([rod.quad(5, 8, 2.6, 2.6)], *BRASS)                                                           # and a brass band at the butt
    sp.outline(OUT)
    for x, y in [(x, y) for y in range(36) for x in range(48) if sp.img.p[y][x] == col(IRON[0])]:        # the polish: a long shine, and the grain
        t, w = rod.at(x, y)
        if -1.1 < w < -.2 and 9 < t < rod.L - 7 and int(t) % 7 not in (3, 4):
            sp.img.p[y][x] = col('#b07a50' if int(t) % 7 in (0, 1) else '#7a4a2e')
        elif w > .5 and int(t * 1.7) % 5 == 0:
            sp.img.p[y][x] = col('#341c10')
    for t in (6.5,):
        x, y = rod.ipt(t, -1)
        sp.img.put(x, y, col('#fff6c8'))
    x, y = rod.ipt(rod.L - 3.5, -.8)
    sp.img.put(x, y, col('#fff6c8'))
    sp.onto(s)
    for x, y in ((8, 20), (10, 21), (9, 22)):                                                              # a plane's curl of wood beside it
        s.put(x, y, '#f0d8a0')
    for k in range(26):                                                                                    # a curl of shaving from the plane
        a = k * .42
        rr = 3.4 - k * .1
        s.put(round(35 + math.cos(a) * rr * 1.4), round(30.5 + math.sin(a) * rr * .6), '#fff4d0' if math.sin(a) < 0 else '#d8b878')
    sparkle(s, 38, 13, hx('#ffffff'), hx('#f0d070'))
    sparkle(s, 14, 15, hx('#fff6c8'), hx('#b07a50'))
    return s


def reel():
    s = Img(48, 36)
    s.bands([(0, '#141a38'), (9, '#1a2244'), (18, '#202a50')])                                          # dark blue velvet
    for rr, c in ((17, '#242e58'), (13, '#2c3866'), (9, '#344274')):
        scenes.halo(s, 22, 18, rr, c)
    for y in range(36):
        for x in range(48):
            if (x * 3 + y * 5) % 17 == 0:
                s.put(x, y, blend(s.p[y][x], '#000000', .25))
    cx, cy = 22, 19
    sp = layer()
    sp.blob([[(17, 4.5), (27, 4.5), (26, 7), (18, 7)]], *SILVER)                                           # the foot that clips to the rod
    sp.blob([[(20, 6.5), (24, 6.5), (24, 9.5), (20, 9.5)]], *SILVER)
    sp.blob([E(cx, cy, 11.4, 11.4)], *SILVER, hd=1, ld=2)
    sp.blob([E(cx, cy, 9.2, 9.2)], '#8a95ab', '#5a637a', '#d8e0ec')                                     # the inner rim, hollowed
    sp.blob([E(cx, cy, 7.8, 7.8)], *SILVER)                                                              # the spool face
    for deg in range(0, 360, 60):                                                                        # the holes in it
        a = math.radians(deg + 30)
        sp.blob([E(cx + math.cos(a) * 5.2, cy + math.sin(a) * 5.2, 1.4, 1.4)], '#3a4258', '#2a3046', '#7a849a')
    sp.blob([E(cx, cy, 2.2, 2.2)], '#e8eef8', '#ffffff', '#8a95ab')                                       # the hub
    sp.blob([E(cx, cy, .9, .9)], '#4ab8ff')
    sp.blob([[(cx + 1, cy - 1), (cx + 12.6, cy - 6.6), (cx + 13.6, cy - 4.8), (cx + 2, cy + 1)]], *SILVER)   # the crank arm
    sp.blob([E(cx + 14.4, cy - 6.8, 2.2, 2.6)], '#4a2c1c', '#8a5a3a', '#22120a')                        # its ironwood knob
    sp.outline(OUT)
    for deg in range(200, 260, 8):                                                                       # the line on it, seen at the rim
        a = math.radians(deg)
        sp.img.put(int(cx + math.cos(a) * 8.6), int(cy + math.sin(a) * 8.6), col('#f4eee0'))
    for x, y in ((15, 12), (14, 13), (16, 11)):
        sp.img.put(x, y, col('#ffffff'))
    sp.onto(s)
    sparkle(s, 12, 9, hx('#ffffff'), hx('#c0d8ff'))
    sparkle(s, 37, 26, hx('#ffffff'), hx('#c0d8ff'))
    for x, y in ((40, 6), (6, 28), (34, 33), (5, 5)):
        s.put(x, y, '#c0d8ff')
    return s


def line():
    s = Img(48, 36)
    s.bands([(0, '#e8d8ee'), (5, '#d8cce6'), (11, '#c8c0de'), (18, '#b4b0d4')])                          # a pale morning at the mill's window
    for x in range(48):
        for y in range(0, 26):
            if ((x - y * .6) % 13) < 3 and (x + y) % 2 == 0:
                s.put(x, y, blend(s.p[y][x], '#ffffff', .35))
    s.rect(0, 26, 47, 35, '#8a6a58')                                                                     # the sill
    s.rect(0, 26, 47, 26, '#b08a70')
    for x0, y0, n in ((3, 30, 8), (30, 32, 10), (16, 34, 6)):
        s.rect(x0, y0, x0 + n, y0, '#6a4e40')
    scenes.shadow(s, 22, 28, 12, '#6a4e40')
    # the spool: a wooden reel of thread on its side, shining silk wound on it
    sp = layer()
    sp.blob([E(9.5, 17, 4.2, 10.5)], *WD)                                                               # the near flange
    sp.blob([[(9, 8.4), (32, 8.4), (32, 25.6), (9, 25.6)]], *SILK)                                       # the silk
    sp.blob([E(32, 17, 4.2, 10.5)], *WD)                                                                # the far flange
    sp.blob([E(32, 17, 2.4, 7)], '#b07a48', '#d8a870', '#6e4a2a')
    sp.blob([E(32, 17, 1, 2.6)], '#3a2418')                                                              # the hole through it
    sp.outline(OUT)
    for x in range(12, 29):                                                                              # the windings: fine lines, a shine across
        for y in range(9, 26):
            if sp.img.p[y][x] == col(SILK[0]):
                if (x + y * 2) % 5 == 0:
                    sp.img.p[y][x] = col('#e0d8c4')
                if 11 <= y <= 13:
                    sp.img.p[y][x] = col('#ffffff' if (x + y) % 3 else '#fff8e0')
                elif y >= 22:
                    sp.img.p[y][x] = col(SILK[2])
    sp.onto(s)
    for k in range(0, 40):                                                                               # a loose end, curling off it
        t = k / 39
        x = 28 + t * 16 + math.sin(t * 7) * 2.4
        y = 24 + t * 6 - math.sin(t * 3.4) * 7
        s.put(round(x), round(y), '#ffffff' if k % 3 else '#e8e0d0')
    sparkle(s, 16, 4, hx('#ffffff'), hx('#ffe8f0'))
    sparkle(s, 41, 13, hx('#ffffff'), hx('#ffe8f0'))
    for x, y in ((23, 6), (44, 20), (6, 3)):
        s.put(x, y, '#ffffff')
    return s


_LURE = [(8, 0), (5.5, -2.6), (1, -3.6), (-3, -3), (-5.4, -1.4), (-7, -1.2), (-10, -4.4), (-8.8, .6), (-10.4, 4.6),
         (-6.6, 1.6), (-4.6, 2.4), (-1, 3.2), (4, 2.8), (6.6, 1.6)]


def leapure():
    s = Img(48, 36)
    s.bands([(0, '#2a7a88'), (6, '#226a7c'), (13, '#1c5a70'), (21, '#164a62'), (28, '#123c54')])         # in the river, clear and green
    for x in range(-14, 48, 7):
        for y in range(0, 28):
            xx = x + y // 3
            if 0 <= xx < 48 and (xx + y) % 2 == 0:
                s.put(xx, y, blend(s.p[y][xx], '#c8f0f0', .16 - y * .005))
    for x in range(48):                                                                                   # the stones of the river bed
        top = 31 + round(math.sin(x * .7) * 1.2)
        s.rect(x, top, x, 35, '#2a4a52' if (x // 4) % 2 else '#335860')
        s.put(x, top, '#4a6e74')
    for x0, hgt, ph in ((3, 13, 0), (6, 8, 2), (44, 12, 1)):                                              # weed in the current
        for i in range(hgt):
            s.put(x0 + i // 3 + round(math.sin((i + ph) * .6)), 33 - i, '#2a6a54' if i % 3 else '#3a8a64')
    for rr, c in ((13, '#2a6a80'), (9, '#3a7a8a')):
        scenes.halo(s, 25, 17, rr, c)
    for y in range(0, 7):
        s.put(14, y, '#e0f6ff' if y % 2 else '#a8d0e0')                                                   # the line
    sp = layer()
    sp.blob([E(14.5, 7.5, 1.4, 1.4)], *STEEL)
    pts = _rot(_LURE, 24, 17, -32, 1.45)
    m = sp.blob([pts], PINK[0], PINK[1], PINK[2], hd=1, ld=2)
    for x, y in m:                                                                                        # a silver back, a pink belly, a gleaming side
        u = (x + .5 - 24) * math.cos(math.radians(32)) - (y + .5 - 17) * math.sin(math.radians(32))
        v = (x + .5 - 24) * math.sin(math.radians(32)) + (y + .5 - 17) * math.cos(math.radians(32))
        if v < -1.2 and sp.img.p[y][x] == col(PINK[0]):
            sp.img.p[y][x] = col(SILVER[0] if v > -3 else '#8a95ab')
        if -1.2 <= v < 0 and u > -6 and sp.img.p[y][x] == col(PINK[0]):
            sp.img.p[y][x] = col('#ffffff' if int(u) % 3 else '#f4f8ff')
    sp.blob([_rot([(3, 3), (0, 7.4), (-2, 3)], 24, 17, -32, 1.45)], '#c0c8d8', '#f4f8ff', '#5a637a')      # a diving lip of steel under its chin
    sp.outline(OUT)
    ex, ey = _rot([(5.4, -1)], 24, 17, -32, 1.45)[0]
    sp.img.put(int(ex), int(ey), col('#1a1020'))
    sp.img.put(int(ex) - 1, int(ey) - 1, col('#ffffff'))
    for u_ in (-3, 0, 3):                                                                                 # black spots on its back
        x, y = _rot([(u_, -2.4)], 24, 17, -32, 1.45)[0]
        sp.img.put(int(x), int(y), col('#2a3038'))
    sp.onto(s)
    hk = layer()                                                                                          # a treble hook from its belly, and one at its tail
    for hx0, hy0 in ((24, 23), (11, 25)):
        for x, y in ((hx0, hy0), (hx0, hy0 + 1), (hx0, hy0 + 2), (hx0 - 1, hy0 + 3), (hx0 + 1, hy0 + 3), (hx0 - 2, hy0 + 2), (hx0 + 2, hy0 + 2)):
            hk.img.put(x, y, col(STEEL[1]))
    hk.outline(OUT)
    hk.onto(s)
    sparkle(s, 33, 6, hx('#ffffff'), hx('#ffe0e8'))
    sparkle(s, 38, 21, hx('#ffffff'), hx('#c8f0ff'))
    for x, y in ((9, 12), (10, 9), (40, 12), (41, 9), (36, 29)):
        s.put(x, y, '#b8e6f4')
        s.put(x + 1, y - 1, '#7ab8d8')
    return s


# ------------------------------------------------------ Leaping Salmon Rod
def leaping():
    s = Img(48, 36)
    s.bands([(0, '#3a2a64'), (3, '#6a3a78'), (6, '#b8587a'), (9, '#f08868'), (12, '#ffc488')])           # sunrise over the river
    for x, y in ((5, 1), (19, 2), (42, 1), (30, 3)):
        s.put(x, y, '#f4e0ff')
    scenes.halo(s, 13, 12, 9, '#ffd8a0')
    s.disc(13, 12.5, 4.6, '#fff0b8')
    s.disc(13, 12.5, 3, '#ffffff')
    for x0, hgt in ((1, 7), (4, 5), (8, 6), (19, 8), (23, 5), (27, 7), (31, 6), (36, 9), (40, 6), (44, 8), (47, 5)):
        for i in range(hgt):                                                                              # firs on the far bank, dark against it
            w = i * .45
            s.rect(round(x0 - w), 17 - hgt + i, round(x0 + w), 17 - hgt + i, '#2e1c3e' if i < hgt - 1 else '#3a2448')
    s.rect(0, 15, 47, 16, '#3a2448')
    s.rect(0, 17, 47, 35, '#6a5a9a')
    for y0, c in ((21, '#5a4e8e'), (26, '#4a4280'), (31, '#3c3672')):
        for y in range(y0, 36):
            for x in range(48):
                if y > y0 or (x + y) % 2 == 0:
                    s.put(x, y, c)
    for y in range(17, 35, 2):                                                                            # the sun's path on the water
        w = 4 - (y - 17) / 6
        j = (0, 1, -1, 1, 0, -1, 1, 0, -1, 0)[(y // 2) % 10]
        s.rect(round(13 - w + j), y, round(13 + w + j), y, '#ffd8a0' if y < 24 else '#f0a088')
    for x in range(22, 48):                                                                               # white water, where the salmon run
        y = 29 + (1 if (x * 3) % 7 < 3 else 0)
        s.put(x, y, '#ffffff')
        if (x * 5) % 9 < 4:
            s.put(x, y + 1, '#d8e0ff')
    # the salmon, leaping up at the lure
    f = layer()
    m, at = _fish(f, 35.5, 20.5, 21, 8, -42, back='#5a6a80', side='#e8a0b0', belly='#f8f4f4', fin='#8a98a4')
    for u in (-5, -2.5, 0, 2.5):
        x, y = at(u, -2.6)
        f.img.put(int(x), int(y), col('#2a3038'))
    f.outline(OUT)
    f.onto(s)
    scenes.ell(s, 28.5, 31, 6, 1.4, '#a8c8f0')                                                            # where it broke the water
    scenes.ell(s, 28.5, 30.8, 4, .8, '#ffffff')
    for x, y in ((22, 27), (34, 27), (25, 24), (32, 30), (21, 30), (27, 22), (36, 25)):                  # spray
        s.put(x, y, '#ffffff')
    # the rod: ironwood blank, brass ferrules, a silver reel, the silk line, the lure
    rod = Rod((2.5, 33.5), (34.5, 3.5))
    sp = layer()
    sp.blob([rod.quad(11, rod.L - 2, 1.4, .85)], *IRON)
    sp.blob([E(*rod.pt(.6), 2.2, 2.2)], *SILVER)                                                          # a silver butt cap
    sp.blob([rod.quad(1.6, 9.5, 1.9, 1.7)], '#d9b77a', '#f0d8a0', '#a8844a')                              # a cork grip
    sp.blob([rod.quad(9.5, 11, 2.1, 2.1)], *BRASS)
    for t in (18, 26):
        sp.blob([rod.quad(t, t + 1.2, 1.8, 1.8)], *BRASS)                                                 # brass ferrules
    sp.blob([rod.quad(5.6, 6.8, 1, 3.4)], *SILVER)
    cx, cy = rod.pt(6.2, 5.6)
    sp.blob([E(cx, cy, 3.6, 3.6)], *SILVER, hd=1, ld=1)                                                   # the silver reel
    sp.blob([E(cx, cy, 2.2, 2.2)], '#8a95ab', '#5a637a', '#d8e0ec')
    sp.blob([E(cx, cy, 1, 1)], '#f4eee0')
    sp.blob([E(cx + 5, cy - .8, 1.2, 1.2)], *IRON)
    sp.outline(OUT)
    sp.img.line(int(cx + 2), int(cy - .4), int(cx + 3.8), int(cy - .8), col(SILVER[1]))
    for x, y in [(x, y) for y in range(36) for x in range(48) if sp.img.p[y][x] == col(IRON[0])]:        # its polish
        t, w = rod.at(x, y)
        if 11 < t < rod.L - 3 and -.8 < w < 0:
            sp.img.p[y][x] = col('#c08a5a' if int(t) % 6 in (0, 1) else '#8a5a3a')
    for t in (3.6, 5.6, 7.6):
        a, b = rod.ipt(t, -1.6), rod.ipt(t + .8, 1.6)
        sp.img.line(a[0], a[1], b[0], b[1], col('#a8844a'))
    sp.onto(s)
    _line_to(s, rod, rod.L - 1, (41, 5.5), .4, '#fff8f0')                                                 # the silk line, shining
    lu = layer()
    pts = _rot(_LURE, 41.5, 8.4, -75, .42)
    lu.blob([pts], PINK[0], PINK[1], PINK[2])
    lu.outline(OUT)
    lu.onto(s)
    for t, w in ((21, -4), (33, -3.4)):
        x, y = rod.pt(t, w)
        sparkle(s, int(x), int(y), hx('#ffffff'), hx('#ffe0c0'))
    sparkle(s, 45, 4, hx('#ffffff'), hx('#ffe0e8'))
    for x, y in ((24, 8), (8, 22), (44, 19)):
        s.put(x, y, '#ffe8c8')
    return s


# ------------------------------------------------------------------ dishes
def fish_skewer():
    """Basic: chunks of fish on a twig, propped on a stone by the river in the day."""
    s = scenes.found('water', 2)
    sk = layer()
    sk.blob([[(3, 31), (44, 14.4), (44.6, 15.6), (3.6, 32.4)]], '#8a6a40', '#b0905a', '#5a4020')           # the twig, its bark peeled
    sk.outline(OUT)
    sk.onto(s)
    for i, (x, y) in enumerate(((13, 25.6), (21, 22.4), (29, 19.2), (37, 16))):                           # the chunks, browned at the corners
        ch = layer()
        cm = ch.blob([[(x - 3, y - 2.6), (x + 3, y - 3.4), (x + 3.4, y + 2.4), (x - 2.6, y + 3.2)]], '#f0d4a8', '#fff4e0', '#a8703a', hd=1, ld=2)
        for px_, py_ in cm:                                                                               # char from the fire, in stripes
            if (px_ + py_ + i) % 4 == 0 and ch.img.p[py_][px_] != col('#fff4e0'):
                ch.img.p[py_][px_] = col('#8a5224')
        if i % 2:
            ch.img.put(int(x), int(y), col('#5a9a3a'))                                                     # a bit of green
        ch.outline(OUT)
        ch.onto(s)
    st = layer()                                                                                          # the stone it leans on
    st.blob([E(40, 31, 6, 3.4)], '#8a8e86', '#b4b8ae', '#5c6058')
    st.outline(OUT)
    st.onto(s)
    _steam(s, ((20, 0), (30, 2)), 8, 6)
    return s


def _kebab(s, a, b, pieces, seed=0):
    """A long skewer from a to b (the stick showing past both ends), loaded with `pieces` along it: 'f' a chunk of
    fish, browned in stripes; 'r' red pepper; 'g' green pepper; 'o' onion, its rings showing."""
    (ax, ay), (bx, by) = a, b
    dx, dy = bx - ax, by - ay
    L = math.hypot(dx, dy)
    nx, ny = -dy / L * .75, dx / L * .75
    sk = layer()
    sk.blob([[(ax + nx, ay + ny), (bx + nx, by + ny), (bx - nx, by - ny), (ax - nx, ay - ny)]], '#8a6a40', '#b0905a', '#5a4020')
    sk.outline(OUT)
    sk.onto(s)
    n = len(pieces)
    for i, k in enumerate(pieces):
        t = .13 + .74 * i / max(1, n - 1)
        x, y = ax + dx * t, ay + dy * t
        ch = layer()
        if k == 'f':
            cm = ch.blob([[(x - 3.2, y - 2.8), (x + 3.2, y - 3.6), (x + 3.6, y + 2.6), (x - 2.8, y + 3.4)]], '#f0d4a8', '#fff4e0', '#a8703a', hd=1, ld=2)
            for px_, py_ in cm:
                if (px_ + py_ + i + seed) % 4 == 0 and ch.img.p[py_][px_] != col('#fff4e0'):
                    ch.img.p[py_][px_] = col('#8a5224')
        elif k == 'o':
            cm = ch.blob([E(x, y, 2.8, 3)], '#f4ecd4', '#ffffff', '#c0a878')
            for px_, py_ in cm:
                if abs(math.hypot(px_ + .5 - x, py_ + .5 - y) - 1.5) < .5:
                    ch.img.p[py_][px_] = col('#d8c090')
        else:
            c = ('#d8362e', '#ff8a6a', '#8a1a1a') if k == 'r' else ('#4a9a3a', '#8ad86a', '#2a6a2a')
            ch.blob([[(x - 2.4, y - 2.6), (x + 2.6, y - 2.4), (x + 2.4, y + 2.6), (x - 2.6, y + 2.4)]], *c)
        ch.outline(OUT)
        ch.onto(s)


def grand_skewer():
    """Superior: two long skewers over the campfire on forked sticks, heavy with fish, peppers and onion, glazed
    and shining: the Fish Skewer's big brother (three levels at once)."""
    s = _night(5, (24, 30))
    _logs(s, 24, 34, 10)
    _flames(s, 24, 32, 9, 7)
    for x in (4, 44):                                                                                     # forked sticks at the sides, two notches each
        st = layer()
        st.blob([[(x - .7, 34), (x + .7, 34), (x + .7, 9), (x - .7, 9)]], *WD)
        for y in (9.6, 19.6):
            st.blob([[(x - .5, y), (x - 3, y - 4.4), (x - 2, y - 4.8), (x + .5, y - 1.6)]], *WD)
            st.blob([[(x + .3, y), (x + 3, y - 4.4), (x + 2, y - 4.8), (x - .5, y - 1.6)]], *WD)
        st.outline(OUT)
        st.onto(s)
    _kebab(s, (1, 9), (47, 8), 'frfofgf', 1)
    _kebab(s, (1, 19), (47, 18), 'fgfofrf', 0)
    for x, y in ((9, 6), (22, 6), (36, 6), (15, 16), (29, 16)):                                         # the glaze shining
        s.put(x, y, '#ffffff')
    _steam(s, ((15, 0), (33, 1)), 0, 4)
    for x, y in ((18, 23), (27, 25), (24, 22)):                                                           # the glaze dripping into the fire
        s.put(x, y, '#e8a040')
    sparkle(s, 24, 1, hx('#ffffff'), hx('#ffd24a'))
    sparkle(s, 11, 25, hx('#fff6c8'), hx('#ffd24a'))
    sparkle(s, 38, 25, hx('#fff6c8'), hx('#ffd24a'))
    for x, y, k in ((14, 29, 'y'), (34, 28, 'n'), (20, 24, 'n'), (30, 23, 'y')):
        s.put(x, y, FIRE[k])
    return s

def grilled_dace():
    """Common: a little dace on a stick over a bed of coals."""
    s = _night(1, (24, 30))
    _coals(s, 24, 31.5, 15, 2.6)
    for x in (9, 39):                                                                                     # forked sticks at the ends, holding it
        st = layer()
        st.blob([[(x - .6, 31), (x + .6, 31), (x + .6, 16), (x - .6, 16)]], *WD)
        st.blob([[(x - .4, 16.6), (x - 3, 12), (x - 2, 11.6), (x + .4, 15)]], *WD)
        st.blob([[(x + .2, 16.6), (x + 3, 12), (x + 2, 11.6), (x - .4, 15)]], *WD)
        st.outline(OUT)
        st.onto(s)
    sk = layer()
    sk.blob([[(5, 14.4), (43, 14.4), (43, 15.8), (5, 15.8)]], '#8a6a40', '#b0905a', '#5a4020')
    sk.outline(OUT)
    sk.onto(s)
    f = layer()
    m, at = _fish(f, 24, 16, 26, 9, 0, back='#7a4a1e', side='#c8843a', belly='#f0c070', fin='#9a6a2e')
    for x, y in m:                                                                                        # grill marks across it
        if (x - y) % 5 == 0 and 14 < x < 34:
            f.img.p[y][x] = col('#5a2e14')
    f.outline(OUT)
    for x in range(14, 33):                                                                               # the stick through it
        if f.img.p[15][x] != col(OUT):
            f.img.put(x, 15, col(blend('#c8843a', '#5a2e14', .3)))
    f.onto(s)
    _steam(s, ((20, 0), (27, 3)), 1, 7, '#c8c4cc', '#8a8494')
    for x, y in ((14, 25), (33, 24), (24, 26), (8, 21)):
        s.put(x, y, FIRE['n'])
    return s


def herb_trout():
    """Uncommon: a trout baked with herbs and lemon on a plank, on a stump by the fire."""
    s = _night(2, (42, 22))
    s.rect(0, 27, 47, 35, '#6a4a2e')                                                                       # the stump's top: rings
    for x in range(48):
        s.put(x, 27, '#8a6a44')
    for y in range(28, 36):
        for x in range(48):
            d = math.hypot((x - 24) / 2.2, y - 40)
            if int(d) % 3 == 0:
                s.put(x, y, '#5a3e26')
    pl = layer()
    pl.blob([[(2, 19), (46, 19), (46, 31), (2, 31)]], '#7a4a2a', '#a8703e', '#4a2a14', hd=1, ld=2)          # the plank
    pl.blob([E(45, 25, 2.2, 1.6)], '#7a4a2a', '#a8703e', '#4a2a14')                                        # its handle
    pl.outline(OUT)
    for x0, y0, n in ((5, 22, 8), (30, 29, 10), (18, 21, 6)):
        pl.img.rect(x0, y0, x0 + n, y0, col('#5e3820'))
    pl.onto(s)
    f = layer()
    m, at = _fish(f, 22, 24, 34, 11, 0, back='#6a6a3e', side='#c8b080', belly='#fff0d0', fin='#8a7a4a', lo='#3a3420')
    for x, y in m:                                                                                        # its rosy stripe, its spots, the skin crisped brown
        u, v = (x + .5 - 22), (y + .5 - 24)
        if -1.4 <= v < .6 and -10 < u < 12 and f.img.p[y][x] == col('#c8b080'):
            f.img.p[y][x] = col('#e8907a')
        if v < -1.6 and (x * 3 + y * 5) % 7 == 0 and f.img.p[y][x] == col('#6a6a3e'):
            f.img.p[y][x] = col('#2a2418')
        if (x * 5 + y * 3) % 11 == 0 and f.img.p[y][x] == col('#c8b080'):
            f.img.p[y][x] = col('#a8703a')
    f.outline(OUT)
    f.onto(s)
    hb = layer()                                                                                          # sprigs of herbs laid across it
    for x0, y0 in ((13, 28), (21, 29), (29, 28)):
        for i in range(9):
            x, y = x0 + i // 2, y0 - i
            hb.img.put(x, y, col('#3a7a2a'))
            if i % 2 == 0 and i > 0:
                hb.img.put(x - 1, y, col('#7ad85a'))
                hb.img.put(x + 1, y + 1, col('#4aa03a'))
    hb.outline(OUT)
    hb.onto(s)
    lm = layer()                                                                                          # lemon slices
    for x, y in ((35.5, 21.5), (39.5, 26.5)):
        lm.blob([E(x, y, 2.4, 2.4)], '#f6e04a', '#fff8a0', '#c8a020')
        lm.blob([E(x, y, 1.3, 1.3)], '#fff4b0')
    lm.outline(OUT)
    lm.onto(s)
    for x, y in ((8, 27), (14, 29), (31, 28)):                                                            # peppercorns and salt
        s.put(x, y, '#3a2a1e')
    s.put(20, 29, '#ffffff')
    _steam(s, ((16, 0), (25, 2), (32, 1)), 4, 7)
    return s


def river_chowder():
    """Uncommon: a wooden bowl of creamy chowder, clams and onion in it, on a log by the river."""
    s = Img(48, 36)
    s.bands([(0, '#cfe4ee'), (4, '#b8dce6'), (8, '#9cccd8')])
    for x in range(48):                                                                                   # the far bank's woods
        hgt = 3 + int(2 * abs(math.sin(x * .6))) + (2 if x % 6 == 2 else 0)
        s.rect(x, 13 - hgt, x, 13, '#4a7a5a' if hgt < 5 else '#3a6a4a')
    s.rect(0, 14, 47, 24, '#5aa0bc')
    for y in range(18, 25):
        for x in range(48):
            if y > 18 or (x + y) % 2 == 0:
                s.put(x, y, '#4a90b0')
    for x in range(0, 48, 5):
        s.rect(x, 16 + x % 3, x + 2, 16 + x % 3, '#a9e1ee')
    s.rect(0, 25, 47, 35, '#7a5230')                                                                       # the log, near
    s.rect(0, 25, 47, 25, '#a8784a')
    for y in (28, 31, 34):
        for x in range(48):
            if (x * 3 + y) % 7 < 4:
                s.put(x, y, '#5a3a20')
    scenes.shadow(s, 24, 30, 14, '#4a2e18')
    bw = layer()
    bw.blob([E(24, 24, 16, 8.5)], '#a86a3a', '#d8975e', '#6a3e1e', hd=1, ld=2)                             # the bowl
    for x, y in bw.mask([E(24, 18, 17, 6)]):
        if y < 21:
            bw.img.p[y][x] = (0, 0, 0, 0)
    bw.blob([E(24, 20, 15.4, 4.6)], '#c8874a', '#e8b07a', '#8a5a2e')                                       # its rim
    bw.blob([E(24, 20.2, 13.4, 3.4)], '#f4ead0', '#fffaf0', '#d8c8a0')                                     # the chowder
    bw.outline(OUT)
    for x in range(12, 37, 5):
        bw.img.put(x, 26, col('#8a5228'))
    bw.onto(s)
    tp = layer()
    for x, y in ((16, 19), (29, 18.6)):                                                                    # clams, open
        tp.blob([E(x, y, 2.6, 1.8)], '#6a6a8a', '#a8a8c8', '#3a3a5a')
        tp.blob([E(x + .4, y + .3, 1.6, 1)], '#f0c0a0')
    tp.blob([E(23, 21, 1.8, 1.2)], '#f4f0c8', '#ffffff', '#c8c0a0')                                        # an onion ring
    tp.img.put(23, 21, col('#f4ead0'))
    tp.outline(OUT)
    tp.onto(s)
    for x, y, c in ((20, 19, '#f6a040'), (26, 21, '#f6a040'), (33, 20, '#5aa03a'), (19, 21, '#5aa03a'), (25, 19, '#5aa03a'),
                    (31, 21, '#f0d070'), (21, 20, '#3a2a1e')):
        s.put(x, y, c)                                                                                    # carrot, chives, potato, pepper
    sp_ = layer()                                                                                          # a wooden spoon in it
    sp_.blob([[(33, 19), (42, 9), (43.4, 10.2), (34.4, 20)]], *WD)
    sp_.outline(OUT)
    sp_.onto(s)
    _steam(s, ((18, 0), (24, 2), (29, 1)), 6, 9)
    return s


def smoked_fish():
    """Rare: golden smoked fish hanging by their tails from a pole in the smoke."""
    s = _night(3, (24, 34), 30)
    r = lcg(77)
    for _ in range(7):                                                                                     # smoke drifting up
        x0, y0, n = next(r) * 44, 4 + next(r) * 24, 10 + int(next(r) * 14)
        for i in range(n):
            x, y = int(x0 + i), int(y0 - i * .3 + math.sin(i * .5 + x0) * 1.6)
            if (x + y) % 2 == 0:
                s.put(x, y, '#5a5060')
            s.put(x, y + 1, '#40384a')
    _coals(s, 24, 32.6, 16, 2)
    for x in (2, 45):                                                                                      # the posts
        s.rect(x, 4, x + 1, 31, '#3a2418')
        s.rect(x, 4, x, 31, '#5a3820')
    pl = layer()
    pl.blob([[(1, 3.2), (47, 3.2), (47, 5), (1, 5)]], *WD)
    pl.outline(OUT)
    pl.onto(s)
    for i, (x, ln) in enumerate(((9, 22), (19, 24), (29, 22), (38.5, 20))):                               # the fish, head down
        f = layer()
        m, at = _fish(f, x, 6 + ln / 2, ln, 7.4, 90, back='#8a4a1a', side='#e0a040', belly='#ffd880', fin='#a8601e',
                      hi='#fff0b0', lo='#6a3410')
        for xx, yy in m:                                                                                  # its smoky ripples
            if (yy + i) % 4 == 0 and f.img.p[yy][xx] == col('#e0a040'):
                f.img.p[yy][xx] = col('#c8802e')
        f.outline(OUT)
        f.onto(s)
        s.rect(int(x), 4, int(x), 6, '#c8a870')                                                           # the twine
    for x, y in ((14, 20), (34, 18), (24, 14)):
        sparkle(s, x, y, hx('#fff6c8'), hx('#ffd24a'))
    for x, y in ((6, 29), (42, 28), (24, 29)):
        s.put(x, y, FIRE['n'])
    return s


def golden_pie():
    """Rare: a gleaming golden pie, fish heads peeping up through its lattice, berries on top, on a cloth."""
    s = Img(48, 36)
    s.bands([(0, '#3a2030'), (10, '#442638'), (20, '#4e2c3e')])                                          # a warm cabin, evening
    for rr, c in ((20, '#5a3440'), (14, '#6e4444'), (9, '#8a5a44')):
        scenes.halo(s, 24, 18, rr, c)
    s.rect(0, 25, 47, 35, '#c8342a')                                                                       # a checked cloth
    for y in range(25, 36):
        for x in range(48):
            if (x // 3 + y // 3) % 2 == 0:
                s.put(x, y, '#f4e8e0' if (x // 3) % 2 == 0 and (y // 3) % 2 == 0 else '#e07a70')
    scenes.shadow(s, 24, 32, 17, '#6a1a1a')
    pt = layer()
    pt.blob([E(24, 26.6, 18, 5.8)], '#b8c4d8', '#eef2f8', '#6a7896', hd=1, ld=2)                           # the tin dish
    pt.blob([E(24, 24, 17, 6.6), [(7, 24), (41, 24), (41, 27), (7, 27)]], '#d8901e', '#ffd24a', '#8a5a10', hd=1, ld=2)   # the pie's side
    pt.blob([E(24, 20.6, 16.4, 6)], '#f0b030', '#fff1a0', '#c8801a', hd=1, ld=1)                             # its top
    pt.outline(OUT)
    top = pt.mask([E(24, 20.6, 16.4, 6)])
    inner = pt.mask([E(24, 20.6, 14.4, 4.6)])
    for x, y in inner:                                                                                    # the lattice, berry filling between its strips
        a_, b_ = (x + y * 2) % 7, (x - y * 2) % 7
        if a_ in (0, 1) or b_ in (0, 1):
            c = '#fff1a0' if (a_ == 0 or b_ == 0) else '#f0b030'
        else:
            c = '#8a2248' if (x + 1, y + 1) in inner else '#5a1430'
        pt.img.p[y][x] = col(c)
    for x in range(8, 41):                                                                                # the crimped edge
        if pt.img.p[26][x] != col(OUT):
            pt.img.put(x, 26, col('#ffd24a' if x % 2 else '#c8801a'))
    pt.onto(s)
    f = layer()                                                                                           # a pastry fish laid on top
    _fish(f, 24, 18.6, 13, 5.4, 0, back='#e09a24', side='#ffd24a', belly='#ffe680', fin='#e0a020', hi='#fff6c8', lo='#a86a10')
    f.outline(OUT)
    for x in (21, 23, 25):
        f.img.put(x, 18, col('#c8801a'))                                                                  # its scales, scored with a knife
    f.onto(s)
    bb = layer()
    for x, y, c in ((12.5, 20.5, 'r'), (14.6, 22.6, 'b'), (34.6, 22.4, 'r'), (36.4, 20.2, 'b'), (33, 17.4, 'r'), (16, 17.6, 'b')):
        bb.blob([E(x, y, 1.3, 1.3)], *(('#d8262e', '#ff8a8a', '#7a1020') if c == 'r' else ('#4a4ab8', '#9a9aff', '#22226a')))
    bb.outline(OUT)
    bb.onto(s)
    for x, y in ((11, 17), (38, 18), (21, 16)):                                                           # the glaze shining
        s.put(x, y, '#ffffff')
    sparkle(s, 40, 10, hx('#ffffff'), hx('#ffd24a'))
    sparkle(s, 7, 12, hx('#fff6c8'), hx('#ffd24a'))
    sparkle(s, 26, 6, hx('#ffffff'), hx('#ffd24a'))
    _steam(s, ((20, 0), (29, 2)), 1, 7)
    return s


def hunters_stew():
    """Superior: a black iron pot on a tripod over the campfire, full of stew, mushrooms and herbs."""
    s = _night(4, (24, 28))
    for x0, x1 in ((6, 22), (42, 22)):                                                                    # the tripod's legs
        s.line(x0, 31, x1 + (-2 if x0 < 24 else 2), 2, '#3a2418')
        s.line(x0 + 1, 31, x1 + (-1 if x0 < 24 else 3), 2, '#5a3820')
    s.rect(22, 1, 26, 2, '#3a2418')
    for y in range(3, 11):                                                                                 # the chain
        s.put(24, y, '#8a95ab' if y % 2 else '#5a637a')
    _logs(s, 24, 33.5, 11)
    _flames(s, 24, 31, 10, 9)
    pot = layer()
    pot.blob([E(24, 20, 11, 8)], '#3a3a4a', '#6a6a80', '#16161e', hd=1, ld=2)
    for x, y in pot.mask([E(24, 13, 13, 4)]):
        if y < 15:
            pot.img.p[y][x] = (0, 0, 0, 0)
    pot.blob([E(24, 15.2, 11.6, 3.2)], '#4a4a5a', '#8a8aa0', '#22222e')                                    # the rim
    pot.blob([E(24, 15.4, 10, 2.2)], '#8a4a22', '#b86a32', '#5a2a12')                                      # the stew
    pot.outline(OUT)
    pot.img.line(13, 15, 24, 10, col('#5a637a'))                                                           # the bail
    pot.img.line(35, 15, 24, 10, col('#5a637a'))
    pot.onto(s)
    for x, y in ((17, 15), (28, 14), (22, 16), (31, 16)):                                                  # mushrooms in it
        s.rect(x, y, x + 1, y, '#e8d8c0')
        s.put(x, y + 1, '#c8b090')
    for x, y, c in ((20, 15, '#f6a040'), (26, 16, '#f6a040'), (19, 16, '#5aa03a'), (25, 14, '#5aa03a'), (30, 15, '#7ad85a'), (15, 16, '#5aa03a')):
        s.put(x, y, c)
    hb = layer()                                                                                           # a sprig of herbs over the rim
    for i in range(6):
        hb.img.put(32 + i, 13 - i // 2, col('#5aa03a' if i % 2 else '#8ae06a'))
        hb.img.put(32 + i, 12 - i // 2, col('#3a7a2a') if i % 2 == 0 else (0, 0, 0, 0))
    hb.outline(OUT)
    hb.onto(s)
    _steam(s, ((18, 0), (24, 2), (30, 1)), 1, 8)
    for x, y, k in ((10, 14, 'y'), (38, 10, 'n'), (6, 21, 'n'), (41, 19, 'y'), (13, 6, 'r')):
        s.put(x, y, FIRE[k])
    sparkle(s, 40, 5, hx('#fff6c8'), FIRE['y'])
    return s


def feast():
    """Epic: the Feast of the Run: a whole glazed fish on a silver platter, a glowing naiad's tear on it,
    candles and fruit about it on a laid table."""
    s = Img(48, 36)
    s.bands([(0, '#1a1030'), (8, '#22143a'), (16, '#2a1a44')])                                          # a hall at night
    for x in range(3, 48, 11):                                                                            # banners
        s.rect(x, 0, x + 4, 10, '#5a1a3a')
        s.rect(x, 0, x, 10, '#7a2a4a')
        s.dots(((x + 1, 11), (x + 3, 11), (x + 2, 12)), '#5a1a3a')
        s.put(x + 2, 4, '#ffd24a')
    for rr, c in ((22, '#2e2048'), (16, '#3a2a54'), (10, '#4a3a6a')):
        scenes.halo(s, 24, 20, rr, c)
    s.rect(0, 24, 47, 35, '#ece4d8')                                                                       # the cloth, a gold band on it
    s.rect(0, 24, 47, 24, '#ffffff')
    s.rect(0, 33, 47, 33, '#e0a820')
    for x in range(48):
        if x % 4 == 0:
            s.put(x, 34, '#e0a820')
    scenes.shadow(s, 24, 31, 19, '#c8bca8')
    for x0 in (4, 42):                                                                                    # candles, lit
        c = layer()
        c.blob([[(x0 - 1.5, 13), (x0 + 1.5, 13), (x0 + 1.5, 26), (x0 - 1.5, 26)]], '#f4ead0', '#ffffff', '#c8b890')
        c.blob([E(x0, 26.5, 3.2, 1.4)], *GOLD)
        c.outline(OUT)
        c.onto(s)
        scenes.halo(s, x0, 10, 4, '#6a4a5a')
        s.rect(x0, 10, x0, 12, FIRE['n'])
        s.put(x0, 9, FIRE['y'])
        s.put(x0, 11, FIRE['W'])
    pl = layer()
    pl.blob([E(24, 26.6, 18.4, 5.8)], '#c0c8d8', '#f4f8ff', '#5a637a', hd=1, ld=2)                          # the silver platter
    pl.blob([E(24, 26, 15.6, 4.2)], '#d8e0ec', '#a8b4c6', '#ffffff')
    pl.outline(OUT)
    pl.onto(s)
    gr = layer()                                                                                           # greens under the fish
    for x, y in ((11, 25), (15, 27.4), (33, 27.4), (37, 25), (24, 28.4)):
        gr.blob([E(x, y, 2.6, 1.4)], '#4a9a3a', '#8ad86a', '#2a6a2a')
    gr.outline(OUT)
    gr.onto(s)
    f = layer()
    m, at = _fish(f, 24, 22.6, 30, 9.4, 0, back='#9a4a1a', side='#e8802e', belly='#ffc870', fin='#c8601e',
                  hi='#fff0b0', lo='#6a2a10')
    for x, y in m:                                                                                        # the glaze: honey bands and a shine
        if (x + y) % 6 == 0 and 14 < x < 34:
            f.img.p[y][x] = col('#c85a1a')
    f.outline(OUT)
    f.onto(s)
    for x in range(15, 31):
        if x % 3:
            s.put(x, 19, '#ffffff' if x % 3 == 1 else '#fff0b0')
    fr = layer()                                                                                          # grapes and a lemon at its sides
    for x, y in ((8, 27), (10, 27.6), (9, 25.6), (7, 25.4)):
        fr.blob([E(x, y, 1.2, 1.2)], '#8a3ab8', '#d09aff', '#4a1a6a')
    fr.blob([E(40, 27, 2.4, 1.8)], '#f6e04a', '#fff8a0', '#c8a020')
    fr.outline(OUT)
    fr.onto(s)
    tx, ty = 27, 15.4                                                                                     # the naiad's tear on top, glowing
    scenes.halo(s, tx + .5, ty, 5, blend(s.p[int(ty)][tx], TEAR[0], .35))
    t = layer()
    t.blob([[(tx + .5, ty - 4.4), (tx + 2.6, ty), (tx + 2.4, ty + 1.6), (tx + .5, ty + 2.6), (tx - 1.4, ty + 1.6), (tx - 1.6, ty)]], *TEAR)
    t.outline(OUT)
    t.img.put(tx - 1, int(ty) - 1, col("#ffffff"))
    t.onto(s)
    for x, y in ((tx - 4, ty - 2), (tx + 5, ty - 1), (tx + .5, ty - 6)):
        s.put(int(x), int(y), '#a8e6ff')
    sparkle(s, 14, 12, hx('#ffffff'), hx('#ffd24a'))
    sparkle(s, 36, 13, hx('#ffffff'), hx('#a8e6ff'))
    sparkle(s, 20, 4, hx('#fff6c8'), hx('#ffd24a'))
    for x, y in ((30, 6), (10, 18), (44, 18), (16, 2)):
        s.put(x, y, '#ffe08a')
    return s


# ------------------------------------------------------------------- maps
def _torn(cx, cy, w, h, seed, sides=(1, 1, 1, 1), jag=1.8):
    """A rough rectangle of paper: its edges torn (jagged) where sides says so (top, right, bottom, left)."""
    r = lcg(seed)
    x0, x1, y0, y1 = cx - w / 2, cx + w / 2, cy - h / 2, cy + h / 2
    pts = []

    def edge(a, b, torn, n):
        for i in range(n):
            t = i / n
            x, y = a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t
            j = (next(r) - .5) * jag if torn and i else 0
            nx, ny = (b[1] - a[1]), -(b[0] - a[0])
            ln = math.hypot(nx, ny)
            pts.append((x + nx / ln * j, y + ny / ln * j))
    edge((x0, y0), (x1, y0), sides[0], 9)
    edge((x1, y0), (x1, y1), sides[1], 7)
    edge((x1, y1), (x0, y1), sides[2], 9)
    edge((x0, y1), (x0, y0), sides[3], 7)
    return pts


def _paper(sp, pts, wet=0.0):
    """Fill a piece of parchment: aged spots, its edges browned (and stained wet if wet)."""
    m = sp.blob([pts], *PARCH)
    r = lcg(len(m))
    for x, y in m:
        edge = min(k for k in range(1, 5) if any(q not in m for q in ((x + k, y), (x - k, y), (x, y + k), (x, y - k)))) if any(
            q not in m for q in ((x + 4, y), (x - 4, y), (x, y + 4), (x, y - 4))) else 9
        c = sp.img.p[y][x]
        if edge <= 1:
            c = col('#a88050') if (x + y) % 3 else col('#c8a068')
        elif edge <= 2:
            c = blend(c, '#c8a068', .5)
        if wet and edge <= 3 and next(r) < wet:
            c = blend(c, '#5a7890', .45)
        if next(r) < .04:
            c = blend(c, '#b8965a', .5)
        sp.img.p[y][x] = c
    return m


def map_piece():
    """Rare: a torn quarter of an old map, washed up wet on the river's gravel in the evening light: two
    straight edges and two torn ones, part of a dotted path running off the tear."""
    s = Img(48, 36)
    s.bands([(0, '#f4c98e'), (4, '#f6d8a4'), (8, '#f2e2b8')])                                            # an evening sky
    for x in range(48):
        hgt = int(3.4 + 1.8 * math.sin(x * .55) + 1.2 * math.sin(x * .21))
        s.rect(x, 12 - max(0, hgt), x, 13, '#6a6a4a')
    s.rect(0, 14, 47, 35, '#6aa0b0')
    for y0, c in ((17, '#5a90a6'), (21, '#4d809a')):
        for y in range(y0, 24):
            for x in range(48):
                if y > y0 or (x + y) % 2 == 0:
                    s.put(x, y, c)
    for x0, y0, n in ((3, 16, 5), (20, 18, 6), (36, 15, 4), (40, 20, 5), (11, 21, 4)):
        s.rect(x0, y0, x0 + n, y0, '#ffe0a8')
    s.rect(0, 24, 47, 35, '#b09272')                                                                       # the gravel bar
    for x in range(48):
        s.put(x, 23, '#8a7c6c' if (x * 3) % 5 < 3 else '#4d809a')
        s.put(x, 24, '#ccae86' if (x * 3) % 5 < 3 else '#8a6e56')
    r = lcg(31)
    for _ in range(30):
        x, y = int(next(r) * 48), 25 + int(next(r) * 11)
        c = ('#ccae86', '#8a6e56', '#8a7c6c')[int(next(r) * 3)]
        s.put(x, y, c)
        if next(r) < .4:
            s.put(x + 1, y, c)
    scenes.shadow(s, 25, 33, 15, '#8a6e56')
    p = layer()
    pts = _torn(24, 21, 27, 19, 5, (0, 1, 1, 0), 2.6)
    pts = _rot([(x - 24, y - 21) for x, y in pts], 24, 21, -9)
    m = _paper(p, pts)
    for x, y in m:                                                                                        # wet: soaked dark along its torn edges
        u, v = (x + .5 - 24), (y + .5 - 21)
        if u + v * 1.4 > 15 + math.sin(x * .9) * 1.5:
            p.img.p[y][x] = blend(p.img.p[y][x], '#5a6a78', .5 if u + v * 1.4 > 18 else .3)
    p.outline(OUT)
    ink = lambda pts_, c: [p.img.put(x, y, col(c)) for x, y in pts_ if (x, y) in m]
    ink([(13 + i, 14 + round(i * .5 + math.sin(i * .6))) for i in range(0, 22) if i % 3 != 2], '#a8241c')   # the dotted path, off the tear
    ink([(28, 10), (29, 11), (30, 11), (31, 12), (32, 12), (33, 13), (34, 14), (34, 15), (35, 16), (36, 17)], '#3a6aa8')   # a river's bank, in ink
    ink([(29, 12), (30, 13), (31, 13), (32, 14), (33, 15), (33, 16), (34, 17)], '#7ab0e0')
    for x0, y0 in ((15, 22), (19, 24), (12, 26)):                                                         # trees drawn on it
        ink([(x0, y0), (x0 - 1, y0 + 1), (x0, y0 + 1), (x0 + 1, y0 + 1)], '#3a6a3a')
        ink([(x0, y0 + 2)], '#6a4a2a')
    ink([(15, 9), (14, 10), (15, 10), (16, 10), (15, 11)], '#6a4a2a')                                     # a corner of a compass rose
    ink([(15, 8)], '#c8342a')
    p.onto(s)
    for x, y in ((31, 25), (36, 22), (20, 29), (9, 19)):                                                  # drops on it
        s.put(x, y, '#ffffff')
        s.put(x + 1, y + 1, '#7ab8d8')
    sparkle(s, 41, 6, hx('#ffffff'), hx('#ffe0a8'))
    sparkle(s, 6, 30, hx('#fff6c8'), hx('#ffe0a8'))
    return s


def treasure_map():
    """Epic: the whole map, its four torn quarters laid together on the table by candlelight: the river,
    the woods, the mill, a dotted path to a red X."""
    s = Img(48, 36)
    s.bands([(0, '#2a1a14'), (12, '#32201a'), (24, '#3a261e')])                                           # a dark table
    for y in range(36):
        for x in range(48):
            if (y * 7 + x // 9) % 5 == 0:
                s.put(x, y, '#24160f')
    for rr, c in ((22, '#3e2a1e'), (15, '#4e3424'), (9, '#5e402a')):
        scenes.halo(s, 24, 18, rr, c)
    cx, cy = 24, 18
    p = layer()
    for i, (dx, dy, sides) in enumerate(((-1, -1, (0, 1, 1, 0)), (1, -1, (0, 0, 1, 1)), (-1, 1, (1, 1, 0, 0)), (1, 1, (1, 0, 0, 1)))):
        qx, qy = cx + dx * 10.1, cy + dy * 7.6
        pts = _torn(qx, qy, 19.6, 14.4, 11 + i * 7, sides)
        _paper(p, pts)
    m = {(x, y) for y in range(36) for x in range(48) if p.img.p[y][x][3]}
    p.outline(OUT)
    for x in range(4, 44):                                                                                 # the river, winding down it
        y = round(cy + math.sin(x * .32) * 5 - (x - 24) * .1)
        for yy in (y, y + 1):
            if (x, yy) in m:
                p.img.put(x, yy, col('#3a7ac8' if yy == y else '#2a5a9a'))
    for x, y in ((7, 6), (11, 7), (9, 10), (14, 5), (37, 27), (41, 25), (39, 29), (34, 26), (6, 26), (10, 28)):    # the woods
        for dx, dy in ((0, 0), (-1, 1), (0, 1), (1, 1), (0, 2)):
            if (x + dx, y + dy) in m:
                p.img.put(x + dx, y + dy, col('#3a7a3a' if dy < 2 else '#6a4a2a'))
    for x, y in ((20, 7), (21, 7), (20, 8), (21, 8), (22, 8), (19, 8)):                                  # the mill
        if (x, y) in m:
            p.img.put(x, y, col('#8a5a3a'))
    p.img.put(20, 6, col('#c8342a'))
    p.img.put(21, 6, col('#c8342a'))
    path = [(10, 15), (12, 14), (14, 13), (17, 13), (20, 14), (23, 13), (26, 12), (29, 12), (31, 13), (32, 15), (32, 17),
            (31, 19), (31, 21), (32, 23), (34, 24)]
    for x, y in path:
        if (x, y) in m:
            p.img.put(x, y, col('#8a2a22'))
    for x, y in ((35, 20), (37, 22), (36, 21), (35, 22), (37, 20)):                                       # the X
        p.img.put(x, y, col('#e8212e'))
    for x, y in ((36, 20), (36, 22), (35, 21), (37, 21)):
        p.img.put(x, y, col('#a81a22'))
    p.img.put(36, 21, col('#ff5a5a'))
    for x, y in ((8, 21), (8, 20), (8, 22), (7, 21), (9, 21)):                                            # a compass rose
        p.img.put(x, y, col('#6a4a2a'))
    p.img.put(8, 19, col('#c8342a'))
    p.onto(s)
    sparkle(s, 36, 21, hx('#ffffff'), hx('#ff8a8a'))
    sparkle(s, 44, 4, hx('#fff6c8'), hx('#ffd24a'))
    sparkle(s, 3, 33, hx('#fff6c8'), hx('#ffd24a'))
    for x, y in ((2, 3), (46, 30), (24, 1), (24, 35)):
        s.put(x, y, '#ffe08a')
    return s


# ------------------------------------------------------ any River fish (what a campfire recipe takes)
def anyfish():
    """Any River fish of a rarity, for a recipe that takes whichever: three fish of different shapes swimming
    in clear river water, a question mark over them (the card's frame tells the rarity)."""
    s = Img(48, 36)
    s.bands([(0, '#3a8aa0'), (7, '#2e7a92'), (15, '#266a84'), (23, '#1e5a74'), (30, '#184c64')])
    for x in range(-14, 48, 7):
        for y in range(0, 28):
            xx = x + y // 3
            if 0 <= xx < 48 and (xx + y) % 2 == 0:
                s.put(xx, y, blend(s.p[y][xx], '#c8f0f0', .14 - y * .004))
    for x in range(48):
        top = 32 + round(math.sin(x * .6) * 1.1)
        s.rect(x, top, x, 35, '#2a4a52' if (x // 4) % 2 else '#335860')
        s.put(x, top, '#4a6e74')
    sp = layer()
    _fish(sp, 13, 26, 16, 6, deg=4, back='#4a5a3a', side='#9aa870', belly='#e0e4c0')                          # a chub
    _fish(sp, 34, 25, 18, 7, deg=-6, flip=True, back='#5a6a7a', side='#c0c8d4', belly='#eef2f6')            # a grayling
    _fish(sp, 24, 15, 13, 5, deg=-10, back='#6a5a3a', side='#c8a868', belly='#f0e4c0', dorsal=False)        # a dace
    sp.outline(OUT)
    sp.onto(s)
    q = layer()                                                                                           # the question mark
    pts = [(21, 2), (22, 2), (23, 2), (24, 2), (25, 3), (25, 4), (25, 5), (24, 6), (23, 7), (23, 8), (23, 10)]
    for x, y in pts:
        q.img.put(x, y, col('#ffffff'))
        q.img.put(x + 1, y, col('#e0f0ff'))
    q.img.put(20, 3, col('#ffffff'))
    q.outline(OUT)
    q.onto(s)
    for x, y in ((6, 8), (7, 5), (41, 9), (42, 6)):
        s.put(x, y, '#b8e6f4')
    return s


def _otter(skin):
    """A fisher otter (held, in the chest's Items): sitting on the bank with its rod out over the river, the
    otter's own picture from the River (river_props.otter_fish, its first frame) drawn twice as big."""
    import river_props as rp
    def draw():
        s = Img(48, 36)
        s.bands([(0, '#3a8aa0'), (8, '#2e7a92'), (16, '#266a84'), (22, '#1e5a74')])        # the river behind
        for x in range(-14, 48, 7):
            for y in range(0, 24):
                xx = x + y // 3
                if 0 <= xx < 48 and (xx + y) % 2 == 0:
                    s.put(xx, y, blend(s.p[y][xx], '#c8f0f0', .12))
        for x in range(48):                                                            # the bank it sits on
            top = 25 + round(math.sin(x * .35) * 1.2) + (1 if x > 30 else 0)
            for y in range(top, 36):
                s.put(x, y, '#5e8a3a' if y < top + 2 else '#7a5a34' if y < 33 else '#5a4024')
            s.put(x, top, '#86b24e')
        fish = rp.otter_fish(skin)
        frame = Img(24, 16)
        for y in range(16):
            for x in range(24):
                frame.p[y][x] = fish.p[y][x]
        for y in range(16):                                                            # twice as big, its feet on the bank
            for x in range(24):
                p = frame.p[y][x]
                if p[3]:
                    for dy in (0, 1):
                        for dx in (0, 1):
                            X, Y = x * 2 + dx, 2 + y * 2 + dy
                            k = p[3] / 255                                             # (a river spirit's glow: see-through)
                            s.p[Y][X] = tuple(round(s.p[Y][X][c] * (1 - k) + p[c] * k) for c in range(3)) + (255,)
        return s
    return draw


OTTER_SKINS = ['brown', 'sandy', 'grey', 'dark', 'spotted', 'straw_hat', 'albino', 'fisher_cap', 'golden', 'river_spirit']


IDS = ['gear-roe', 'gear-leaping', 'gear-blank', 'gear-reel', 'gear-line', 'gear-leapure',
       'gear-grilled_dace', 'gear-fish_skewer', 'gear-grand_skewer', 'gear-herb_trout', 'gear-river_chowder', 'gear-smoked_fish',
       'gear-golden_pie', 'gear-hunters_stew', 'gear-feast', 'gear-map_piece', 'gear-treasure_map', 'gear-anyfish'] + [f'gear-otter-{k}' for k in OTTER_SKINS]
CARDS = {'gear-roe': roe, 'gear-leaping': leaping, 'gear-blank': blank, 'gear-reel': reel, 'gear-line': line,
         'gear-leapure': leapure, 'gear-grilled_dace': grilled_dace, 'gear-fish_skewer': fish_skewer,
         'gear-grand_skewer': grand_skewer,
         'gear-herb_trout': herb_trout, 'gear-river_chowder': river_chowder, 'gear-smoked_fish': smoked_fish,
         'gear-golden_pie': golden_pie, 'gear-hunters_stew': hunters_stew, 'gear-feast': feast,
         'gear-map_piece': map_piece, 'gear-treasure_map': treasure_map, 'gear-anyfish': anyfish,
         **{f'gear-otter-{k}': _otter(k) for k in OTTER_SKINS}}
assert list(CARDS) == IDS
