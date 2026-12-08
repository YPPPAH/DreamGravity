"""Backdrops: one per element, 48x36, with small variations per card.

fire  = volcanic field at dusk      water = pond, shallows or under water
earth = forest floor                air   = sky with clouds and cliff tops
Backdrops stay darker or paler than the subjects so the subject reads first.
"""
import math

from px import Img, blend, col, hx, lcg, sparkle
from sprite import E, Sprite

W, H = 48, 36


def _layer():
    return Sprite(W, H, 0, 0, 1)


def poly(img, pts, c):
    sp = _layer()
    sp.poly(pts, c)
    sp.onto(img)


def ell(img, cx, cy, rx, ry, c):
    sp = _layer()
    sp.disc(cx, cy, rx, c, ry)
    sp.onto(img)


def dith(img, x0, y0, x1, y1, c, phase=0):
    c = col(c)
    for y in range(y0, y1 + 1):
        for x in range(x0, x1 + 1):
            if (x + y + phase) % 2 == 0:
                img.put(x, y, c)


def shadow(img, cx, y, rx, c):
    """A soft ground shadow under a creature: a solid row with dithered ends and a dithered row below."""
    c = col(c)
    for x in range(int(cx - rx), int(cx + rx) + 1):
        edge = abs(x - cx) > rx - 2
        if not edge or (x + y) % 2 == 0:
            img.put(x, y, c)
        if abs(x - cx) < rx - 2 and (x + y) % 2 == 1:
            img.put(x, y + 1, c)


def halo(img, cx, cy, r, c, ry=1.0):
    """A dithered disc of light behind a subject (keeps what is outside the radius)."""
    c = col(c)
    for y in range(H):
        for x in range(W):
            d = math.hypot(x + .5 - cx, (y + .5 - cy) / ry)
            if d <= r - 2 or (d <= r and (x + y) % 2 == 0):
                img.put(x, y, c)


# ------------------------------------------------------------------------ fire
def fire(v=0, volcano='right', glow=None, ground='#20131e', edge='#4a2430', sun=None):
    s = Img(W, H)
    s.bands([(0, '#23123a'), (6, '#3a1644'), (12, '#5c1d48'), (17, '#8b2c44'), (21, '#bf4a36'), (24, '#e8763a')])
    r = lcg(40 + v * 7)
    for _ in range(8):
        s.put(int(next(r) * W), int(next(r) * 13), '#f6c9a0')
    if volcano:
        vx = 36 if volcano == 'right' else 11
        for cx, cy, rr, c in ((vx - 5, 5, 3.2, '#4a2a52'), (vx - 1, 7, 3.4, '#553260'), (vx - 8, 3, 2.4, '#3f2448'), (vx + 1, 10, 2.2, '#5f3a66')):
            ell(s, cx, cy, rr, rr * .8, c)
        poly(s, [(vx - 15, 28), (vx - 4, 12), (vx + 3, 12), (vx + 14, 28)], '#2a1430')
        poly(s, [(vx - 15, 28), (vx - 4, 12), (vx - 1, 12), (vx - 6, 28)], '#371a3c')
        s.rect(vx - 3, 11, vx + 2, 11, '#ff9a3a')
        s.rect(vx - 2, 12, vx + 1, 12, '#ffd24a')
        for i, (dx, dy) in enumerate(((1, 13), (1, 14), (2, 15), (2, 16), (3, 17), (3, 18), (4, 19), (4, 20), (5, 21), (5, 22), (6, 23))):
            s.put(vx + dx, dy, '#ffd24a' if i < 3 else '#ff7a2a' if i < 8 else '#c8402a')
    if sun:
        cx, cy, rr, c = sun
        s.disc(cx, cy, rr, c, stripe_from=21)
    for x in range(W):                                      # far ridge
        hgt = int(1.6 + 1.4 * math.sin(x * .45 + v) + 1.0 * math.sin(x * .17 + 2 * v))
        s.rect(x, 26 - max(0, hgt), x, 27, '#2a1228')
    if glow:
        cx, cy, rr, c = glow
        halo(s, cx, cy, rr, c)
    s.rect(0, 28, W - 1, H - 1, ground)
    for x in range(W):
        if (x * 5 + v) % 7 < 4:
            s.put(x, 28, edge)
    cr = lcg(90 + v * 13)
    for _ in range(3):                                      # glowing cracks in the basalt
        x, y = int(next(cr) * 40) + 2, 30 + int(next(cr) * 4)
        for i in range(4 + int(next(cr) * 4)):
            s.put(x + i, y + (i // 2) % 2, '#ffd24a' if i in (1, 2) else '#ff7a2a')
    for _ in range(5):
        s.put(int(next(cr) * W), 29 + int(next(cr) * 6), '#3a2230')
    for _ in range(5):                                      # embers in the air
        s.put(int(next(r) * W), 6 + int(next(r) * 20), '#ffb04a' if next(r) < .5 else '#ff7a2a')
    return s


# ----------------------------------------------------------------------- water
def _reed(s, x, top, base, head=True, c='#3d7f52'):
    s.rect(x, top, x, base, c)
    if head:
        s.rect(x, top - 1, x, top + 2, '#6b4a2c')
        s.put(x, top - 2, '#3d7f52')


def _pad(s, cx, cy, rx, flower=False):
    ell(s, cx, cy, rx, rx * .42, '#3f9a55')
    ell(s, cx - .6, cy - .5, rx * .7, rx * .22, '#62bf6a')
    s.put(int(cx), int(cy), '#2f7a44')
    s.put(int(cx) + 1, int(cy), '#2f7a44')
    if flower:
        x, y = int(cx) + 2, int(cy) - 2
        s.dots(((x, y), (x - 1, y + 1), (x + 1, y + 1)), '#ffc0dc')
        s.put(x, y + 1, '#ffe07a')


def water(v=0, mode='pond'):
    s = Img(W, H)
    r = lcg(60 + v * 11)
    if mode == 'under':
        s.bands([(0, '#56b8cc'), (6, '#3f9fbb'), (13, '#2f87a8'), (20, '#246e92'), (27, '#1b587a')])
        for y in range(0, 26):
            for x in range(W):
                if ((x + y * .6 + v * 5) % 13) < 3 and (x + y) % 2 == 0:
                    s.put(x, y, blend(s.p[y][x], '#d8f6ff', .35))
        s.rect(0, 31, W - 1, H - 1, '#c9b787')
        for x in range(W):
            s.put(x, 31, '#e3d4a4' if (x * 3 + v) % 5 else '#c9b787')
            if (x * 7 + v) % 11 == 0:
                s.put(x, 33, '#a8946a')
        for x0, hgt, ph in ((2, 16, 0), (5, 11, 2), (43, 18, 1), (46, 12, 3), (40, 8, 4)):
            for i in range(hgt):
                x = x0 + round(math.sin((i + ph) * .7) * 1.2)
                s.put(x, 31 - i, '#2e8a5c' if i % 3 else '#49ad72')
        for bx, by in ((9, 8), (11, 3), (38, 5), (36, 12), (12, 16)):
            s.put(bx, by, '#d8f6ff')
            s.put(bx + 1, by - 1, '#aee6f4')
        return s
    if mode == 'shore':
        s.bands([(0, '#c9ecf4'), (4, '#a6dbe9'), (7, '#5fb4d0'), (11, '#3f9cc0'), (15, '#56b0cc')])
        for x in range(W):
            if (x * 5 + v) % 9 < 3:
                s.put(x, 8 + (x * 3) % 6, '#a6dbe9')
        s.rect(0, 19, W - 1, H - 1, '#e2cf9c')
        s.rect(0, 27, W - 1, H - 1, '#d1bb84')
        for x in range(W):                                   # foam line where the water meets the sand
            y = 18 + (1 if (x + v) % 9 < 4 else 0)
            s.put(x, y, '#ffffff')
            if (x + v) % 3 == 0:
                s.put(x, y + 1, '#f4fbff')
            if (x * 3 + v) % 4 == 0:
                s.put(x, 27, '#e2cf9c')
        for _ in range(9):
            s.put(int(next(r) * W), 22 + int(next(r) * 13), '#b89f6c')
        for x, y in ((5, 31), (41, 24)):                     # a shell and a pebble
            s.dots(((x, y), (x + 1, y), (x + 2, y), (x + 1, y - 1)), '#fff3e2')
            s.put(x + 1, y, '#f0b8a0')
        return s
    s.bands([(0, '#cfeee0'), (4, '#b3e0d4'), (8, '#93cdc8')])
    for x in range(W):                                       # far bank
        hgt = int(2 + 1.5 * math.sin(x * .5 + v) + math.sin(x * .23))
        s.rect(x, 12 - max(0, hgt), x, 13, '#5f9f8c')
    s.rect(0, 14, W - 1, H - 1, '#5aaec4')
    for y0, c in ((18, '#4a9cb8'), (23, '#3d8aaa'), (29, '#33799c')):
        for y in range(y0, H):
            for x in range(W):
                if y > y0 or (x + y) % 2 == 0:
                    s.put(x, y, c)
    for _ in range(16):                                      # ripples
        x, y = int(next(r) * 44), 15 + int(next(r) * 20)
        n = 2 + int(next(r) * 3)
        s.rect(x, y, x + n, y, '#a9e1ee' if next(r) < .6 else '#2f6d90')
    for x, top in ((1, 6), (3, 3), (5, 8), (44, 4), (46, 7), (42, 9)):
        _reed(s, x, top, 20 + (x % 3), head=x % 2 == 1)
    return s


def pads(s, items):
    for cx, cy, rx, fl in items:
        _pad(s, cx, cy, rx, fl)


# ----------------------------------------------------------------------- earth
def earth(v=0, mode='forest', light=None):
    s = Img(W, H)
    r = lcg(70 + v * 17)
    if mode == 'floor':
        s.rect(0, 0, W - 1, H - 1, '#6b5338')
        for _ in range(26):
            cx, cy = next(r) * W, next(r) * H
            ell(s, cx, cy, 2 + next(r) * 3, 1.5 + next(r) * 2, '#5d4830' if next(r) < .6 else '#75603f')
        for _ in range(14):                                  # fallen leaves
            x, y = int(next(r) * 44) + 1, int(next(r) * 32) + 1
            c1, c2 = (('#b9862f', '#8f6420'), ('#a85b2b', '#7c3f1c'), ('#6d8a3a', '#4f6a2a'))[int(next(r) * 3)]
            s.dots(((x, y), (x + 1, y), (x + 2, y + 1), (x + 1, y + 1), (x, y + 1), (x + 1, y - 1)), c1)
            s.dots(((x + 1, y), (x + 2, y + 1)), c2)
        for _ in range(5):                                   # twigs and pebbles
            x, y = int(next(r) * 40), int(next(r) * 34)
            s.line(x, y, x + 3 + int(next(r) * 4), y + int(next(r) * 3) - 1, '#3b2a1b')
        for _ in range(6):
            x, y = int(next(r) * 46), int(next(r) * 34)
            s.dots(((x, y), (x + 1, y)), '#9a968a')
        return s
    s.bands([(0, '#142619'), (7, '#1b3421'), (14, '#25452a'), (21, '#30562f')])
    for y in range(0, 27):                                   # shafts of light
        for x in range(W):
            if ((x - y * .7 + v * 4) % 17) < 4 and (x + y) % 2 == 0:
                s.put(x, y, '#3f6a3c')
    for x0, w_, c1, c2 in ((0, 5, '#2b1d15', '#3d2b1d'), (41, 6, '#2b1d15', '#3d2b1d'), (9, 2, '#182a1c', '#1f3523'), (35, 2, '#182a1c', '#1f3523')):
        x0 = x0 + (v % 2 if w_ < 3 else 0)
        s.rect(x0, 0, x0 + w_ - 1, 27, c1)
        s.rect(x0, 0, x0, 27, c2)
        if w_ >= 3:
            for y in range(3, 26, 5):
                s.put(x0 + 2 + (y % 2), y, '#20140e')
    for cx, cy, rr in ((3, 26, 4.5), (44, 26, 5), (12, 27, 3), (33, 27, 3.2)):
        ell(s, cx, cy, rr, rr * .7, '#2f5a31')
        ell(s, cx - 1, cy - 1, rr * .55, rr * .35, '#3f7239')
    if light:
        cx, cy, rr, c = light
        halo(s, cx, cy, rr, c, ry=.75)
    s.rect(0, 28, W - 1, H - 1, '#4a3424')
    for x in range(W):
        if (x * 3 + v) % 5 < 3:
            s.put(x, 28, '#62492f')
    for _ in range(12):
        s.put(int(next(r) * W), 29 + int(next(r) * 7), ('#8f6420', '#a85b2b', '#5f7a34', '#35251a')[int(next(r) * 4)])
    for x in (2, 7, 39, 45):                                 # grass tufts
        s.dots(((x, 27), (x + 1, 26), (x + 2, 27), (x + 1, 27)), '#4f8a3a')
    return s


def mushroom(s, x, y):
    s.rect(x + 1, y + 2, x + 2, y + 3, '#efe3cb')
    s.rect(x, y + 1, x + 3, y + 1, '#c9342a')
    s.rect(x + 1, y, x + 2, y, '#e0483a')
    s.put(x + 1, y + 1, '#fff3e2')
    s.put(x + 3, y + 1, '#fff3e2')


# ------------------------------------------------------------------------- air
def cloud(s, cx, cy, w, top='#ffffff', under='#cfe0f4'):
    for dx, r in ((-w * .45, w * .22), (-w * .15, w * .32), (w * .2, w * .26), (w * .48, w * .18)):
        ell(s, cx + dx, cy + 1, r, r * .8, under)
    for dx, r in ((-w * .45, w * .2), (-w * .15, w * .3), (w * .2, w * .24), (w * .48, w * .16)):
        ell(s, cx + dx, cy - .5, r, r * .7, top)
    s.rect(int(cx - w * .6), int(cy + 2), int(cx + w * .6), int(cy + 2), under)


def cliff(s, side='left', c=('#6f6979', '#918c9c', '#4f4a5d'), grass='#5aa84a', top=26):
    pts = [(0, top), (9, top - 1), (14, top + 1), (17, top + 5), (15, H), (0, H)]
    if side == 'right':
        pts = [(W - x, y) for x, y in pts]
    poly(s, pts, c[0])
    sp = _layer()
    m = sp.mask([pts])
    for x, y in m:
        if (x, y - 1) not in m:
            s.put(x, y, c[1])
        elif side == 'left' and (x + 1, y) not in m or side == 'right' and (x - 1, y) not in m:
            s.put(x, y, c[2])
        elif (x * 3 + y * 5) % 11 == 0:
            s.put(x, y, c[2])
    if grass:
        xs = (2, 6, 10) if side == 'left' else (W - 3, W - 7, W - 11)
        for x in xs:
            s.dots(((x, top - 2), (x - 1, top - 1), (x + 1, top - 1)), grass)


def air(v=0, mode='day', rock=None, clouds=True):
    s = Img(W, H)
    r = lcg(80 + v * 19)
    if mode == 'dusk':
        s.bands([(0, '#251b4f'), (7, '#3f2868'), (13, '#6b3776'), (19, '#a44b79'), (24, '#dd7a6c'), (29, '#f5ad6e')])
        for _ in range(9):
            s.put(int(next(r) * W), int(next(r) * 12), '#f1e6ff')
        cloud(s, 9 + v * 2, 24, 13, top='#7d4a82', under='#5c3470')
        cloud(s, 40, 28, 12, top='#8a5486', under='#5c3470')
        if rock:
            cliff(s, rock, c=('#2a1d3c', '#44305a', '#1b1229'), grass=None)
        return s
    if mode == 'storm':
        s.bands([(0, '#10163a'), (9, '#18245a'), (18, '#243a80'), (27, '#3052a0')])
        for x, y in ((3, 13), (22, 2), (30, 15), (45, 18), (2, 20), (44, 26), (9, 26), (33, 1)):
            s.put(x, y, '#f2f6ff')
        for cx, cy, rr in ((6, 4, 4.4), (11, 3, 5.2), (16, 5, 4), (2, 6, 3.5)):
            ell(s, cx, cy, rr, rr * .8, '#2c386e')
        for cx, cy, rr in ((7, 3, 2.6), (12, 2, 3)):
            ell(s, cx, cy, rr, rr * .6, '#3a4884')
        for x, y in ((9, 9), (8, 10), (8, 11), (9, 12), (8, 13), (7, 14), (7, 15), (8, 16)):
            s.put(x, y, '#ffe14a')
        if rock:
            cliff(s, rock, c=('#2a2f55', '#434a7a', '#1b1f3c'), grass=None)
        return s
    s.bands([(0, '#3f7fd8'), (7, '#5896e3'), (14, '#79b2ee'), (21, '#a2cdf6'), (28, '#cfe6ff')])
    if clouds:
        cloud(s, 10 + (v * 5) % 9, 7 + v % 3, 13)
        cloud(s, 38 - (v * 3) % 7, 14 + v % 4, 11)
    cloud(s, 24, 31, 20, top='#eef6ff', under='#c5daf2')
    if rock:
        cliff(s, rock)
    return s


# --------------------------------------------------------------- neutral scene
def neutral():
    """A plain grey picture with a small slime, for showing frames."""
    s = Img(W, H)
    s.bands([(0, '#7d8fa0'), (20, '#93a3ae')])
    s.rect(0, 31, 47, 35, '#566b4a')
    for x in range(W):
        if x % 6 == 1:
            s.put(x, 30, '#566b4a')
        if x % 9 == 4:
            s.put(x, 33, '#465a3c')
    sp = Sprite(W, H, 24, 23, .17)
    ring = [(0, -44), (34, -36), (58, -12), (72, 22), (70, 52), (40, 62), (0, 64), (-40, 62), (-70, 52), (-72, 22), (-58, -12), (-34, -36)]
    tones = ['#8fdc66', '#7ccf58', '#6abf4b', '#58aa40', '#489536', '#3f8a31',
             '#489536', '#58aa40', '#6abf4b', '#8fdc66', '#a2e676', '#b6f08a']
    for i, c in enumerate(tones):
        sp.poly([(0, 12), ring[i], ring[(i + 1) % 12]], c)
    sp.disc(36, -10, 8, '#357a2c')
    sp.disc(-46, 26, 7, '#357a2c')
    sp.poly("0,-56 -18,-72 -34,-56 -14,-50", '#6abf4b')
    sp.poly("0,-56 16,-76 36,-66 14,-52", '#8fdc66')
    sp.poly("-3,-58 3,-58 3,-40 -3,-40", '#357a2c')
    sp.outline('#14200f')
    for ux in (-22, 22):
        sp.dot(ux, 2, '#14200f')
        sp.dot(ux, 2, '#14200f', dy=1)
    sp.dot(-4, 26, '#14200f')
    sp.dot(4, 26, '#14200f')
    sp.dot(-36, -16, '#f2ffe0')
    sp.dot(-30, -24, '#f2ffe0')
    sp.onto(s)
    return s


# ------------------------------------------------------- where a material is found
def found(source, v=0):
    """The backdrop of a material, by where it is found (js/game/forage.js): 'rock' a stony slope, 'tree'
    the forest, 'bush' a meadow, 'water' the Lake's bank. The ground starts at y 28, as in earth() and fire()."""
    if source == 'tree':
        return earth(v)
    s = Img(W, H)
    r = lcg(110 + v * 23)
    if source == 'rock':
        s.bands([(0, '#9fb0c2'), (7, '#b2c0cd'), (14, '#c3ccd5')])
        for x in range(W):                                   # the far slope, then nearer boulders
            hgt = int(9 + 3 * math.sin(x * .19 + v) + 1.5 * math.sin(x * .53 + 2 * v))
            s.rect(x, 27 - hgt, x, 27, '#8a8f9c')
        for cx, cy, rr in ((4, 24, 6), (15, 26, 4), (34, 25, 5), (45, 23, 6.5)):
            ell(s, cx, cy, rr, rr * .75, '#767b89')
            ell(s, cx - 1, cy - rr * .35, rr * .55, rr * .3, '#8e93a0')
        s.rect(0, 28, W - 1, H - 1, '#6f6a66')
        for x in range(W):
            if (x * 3 + v) % 5 < 3:
                s.put(x, 28, '#857f78')
        for _ in range(16):                                  # gravel
            s.put(int(next(r) * W), 29 + int(next(r) * 7), ('#5c5754', '#8c867e', '#9a958c')[int(next(r) * 3)])
        return s
    if source == 'bush':
        s.bands([(0, '#8cc4ea'), (7, '#a6d2ef'), (14, '#c4e2f4')])
        cloud(s, 10 + (v * 5) % 9, 6, 11, top='#f4f9ff', under='#d6e8f6')
        for cx, cy, rr in ((2, 25, 6), (10, 24, 5), (20, 26, 4), (30, 25, 5), (39, 24, 6), (47, 26, 5)):
            ell(s, cx, cy, rr, rr * .8, '#5f9460')                 # the hedgerow behind
            ell(s, cx - 1, cy - rr * .35, rr * .55, rr * .35, '#74a86f')
        s.rect(0, 28, W - 1, H - 1, '#4f8a3a')
        for x in range(W):
            if (x * 3 + v) % 4 < 2:
                s.put(x, 27, '#4f8a3a')
        for _ in range(14):
            s.put(int(next(r) * W), 29 + int(next(r) * 7), '#3f7430' if next(r) < .7 else '#66a24a')
        for x, y, c in ((5, 31, '#f4f0e0'), (41, 33, '#f6d34a'), (27, 34, '#f4f0e0')):   # a few flowers
            s.put(x, y, c)
        return s
    # 'water': the Lake's bank, with the water behind and reeds at the sides
    s.bands([(0, '#cfeee0'), (4, '#b3e0d4'), (8, '#93cdc8')])
    for x in range(W):                                       # far bank
        hgt = int(2 + 1.5 * math.sin(x * .5 + v) + math.sin(x * .23))
        s.rect(x, 12 - max(0, hgt), x, 13, '#5f9f8c')
    s.rect(0, 14, W - 1, 27, '#5aaec4')
    for y in range(20, 28):
        for x in range(W):
            if y > 20 or (x + y) % 2 == 0:
                s.put(x, y, '#4a9cb8')
    for _ in range(10):                                      # ripples
        x, y = int(next(r) * 44), 15 + int(next(r) * 11)
        s.rect(x, y, x + 2 + int(next(r) * 3), y, '#a9e1ee')
    s.rect(0, 28, W - 1, H - 1, '#9a8458')
    for x in range(W):
        s.put(x, 28, '#b39d6c' if (x * 3 + v) % 5 < 3 else '#8a7650')
    for _ in range(12):
        s.put(int(next(r) * W), 29 + int(next(r) * 7), ('#7f6c48', '#b8a274', '#6f6040')[int(next(r) * 3)])
    for x, top in ((1, 8), (3, 5), (45, 6), (47, 9)):
        _reed(s, x, top, 28, head=x % 2 == 1)
    return s
