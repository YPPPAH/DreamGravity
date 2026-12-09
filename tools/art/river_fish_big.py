"""Fish caught at the River: the bigger ones, by rarity:
    rare      Steelhead, Huchen, Nile Perch, Peacock Bass, Golden Dorado
    superior  Wels Catfish, Giant Snakehead, Mekong Catfish, Piraiba, River Stingray
    epic      (fish of fantasy) Rapids Serpent, Moonlit Salmon, Ember Trout, Mossback Pike, Crystal Gar
Drawn like fish.py and fish_epic.py. PLACEHOLDERS until drawn.
"""
import math

import fish
import fish_epic
import scenes
from creatures_water import _creases, _tube
from fish import OUT, bars, body, bubbles, cols, eye, gill, ground, layer, scales, shafts, speckle, stone, tint, weed
from px import blend, col, hx, lcg, sparkle
from sprite import E, Sprite


class Pose:
    """Lays a fish drawn level (head to the right) along a bent, turned line: bend it by `k` (its ends drop
    by k * (u - uc)^2, so k > 0 arches the back), then turn it by `a` degrees about (cx, cy)."""

    def __init__(self, cx, cy, a, k=0.0, uc=None):
        self.cx, self.cy, self.k, self.uc = cx, cy, k, cx if uc is None else uc
        self.c, self.s = math.cos(math.radians(a)), math.sin(math.radians(a))

    def at(self, u, v):
        v = v + self.k * (u - self.uc) ** 2
        du, dv = u - self.cx, v - self.cy
        return self.cx + du * self.c - dv * self.s, self.cy + du * self.s + dv * self.c

    def shape(self, pts):
        """A point string, laid out."""
        return [self.at(*(float(q) for q in p.split(','))) for p in pts.split()]

    def px(self, u, v):
        x, y = self.at(u, v)
        return math.floor(x), math.floor(y)

    def local(self, x, y):
        """Where pixel (x, y) lies on the fish drawn level."""
        fx, fy = x + .5 - self.cx, y + .5 - self.cy
        u, v = self.cx + fx * self.c + fy * self.s, self.cy - fx * self.s + fy * self.c
        return u, v - self.k * (u - self.uc) ** 2


def lines(img, pts, c):
    for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
        img.line(x0, y0, x1, y1, col(c))


# ------------------------------------------------------------------ Steelhead
def steelhead():
    s = scenes.water(31, 'under')
    tint(s, '#2a86a8', .18)                                                                     # a cold coastal river, running fast
    for x in range(48):                                                                         # white water rushing overhead
        for y in range(0, 2 + (x * 5) % 7 // 3):
            s.put(x, y, '#f0faff' if (x + y) % 3 else '#a8dcee')
    rnd = lcg(31)
    for _ in range(26):                                                                         # the current, streaking past
        x, y, n = int(next(rnd) * 48), 4 + int(next(rnd) * 25), 3 + int(next(rnd) * 6)
        for xx in range(x, min(48, x + n)):
            s.put(xx, y, blend(s.p[y][xx], '#e8f8ff', .4))
    for cx, cy, rx, ry, c in ((3, 30, 7, 6, '#5a6a74'), (45, 31, 6, 5, '#4e5e6a'), (17, 33.4, 5, 2.4, '#6a7884'),
                              (30, 33, 6, 2.8, '#5e6c78'), (39, 34, 3.4, 1.8, '#7a8692')):
        stone(s, cx, cy, rx, ry, c)
    sp = layer()
    F, FL, FD = '#6a7e88', '#98aab2', '#3e4e58'
    sp.blob(["9.6,18.6 1.6,11 3.6,18.6 1.6,26.4 9.6,20.4"], F, FL, FD)                                # the broad tail, square-cut
    sp.blob(["20.4,12 23.4,6.6 26,6.8 28,11.4"], F, FL, FD)                                         # dorsal fin
    sp.blob(["12,13.4 13.2,11 14.8,13"], F, FL, FD)                                                 # the little fin behind it
    sp.blob(["13.6,23.4 15,27.6 19,24.8"], '#c8b4bc', '#ece0e4', '#8a7880')                          # anal fin
    sp.blob(["26,24.8 27.4,28.6 30.8,25.2"], '#c8b4bc', '#ece0e4', '#8a7880')                        # pelvic fin
    shape = ["45.6,18.4 42.6,14.2 35,11.4 25,10.8 15,12.2 10,15 8,18.4 10,21.8 15,24 25,25.4 35,25 42.4,22.6"]
    m = body(sp, shape, [(.26, '#3a6272'), (.4, '#a8bcc6'), (.5, '#e0a4b4'), (.58, '#d8e0e6'), (1, '#f6f8fa')], rim=.28)
    for x, y in m:                                                                              # a chrome sheen on the flank
        if 13 < x < 37 and (x * 2 + y * 3) % 13 == 0 and sp.img.p[y][x][2] > 180:
            sp.img.p[y][x] = hx('#ffffff')
    speckle(sp, m, 31, 50, '#1e2a30', ok=lambda x, y, t, b: y - t < 4 and x < 40)               # fine black spots over the back
    for x, y in ((3, 14), (5, 20), (6, 16), (4, 23), (7, 13), (6, 24), (24, 8), (26, 9)):
        sp.img.put(x, y, hx('#24303a'))                                                         # and over the tail and fin
    sp.blob(["34,20.4 30.4,23.8 35,22.8"], '#c8b4bc', '#ece0e4', '#8a7880')                           # pectoral fin
    sp.outline(OUT)
    gill(sp, 37, 13, 22, '#8a98a4')
    for y in range(15, 21):                                                                     # a rosy blush on the gill cover
        if sp.img.get(38, y) != hx(OUT):
            sp.img.put(38, y, hx('#e8b0bc'))
    eye(sp, 40, 15, '#e8e8e0')
    sp.img.put(44, 19, hx('#3a4a54'))
    sp.img.put(43, 19, hx('#3a4a54'))
    sp.onto(s, 0, -1)
    for x, y in ((30, 13), (19, 15)):
        sparkle(s, x, y, hx('#ffffff'), hx('#d8f0ff'))
    bubbles(s, ((46, 12), (44, 8)))
    return s


# --------------------------------------------------------------------- Huchen
def huchen():
    s = scenes.water(32, 'under')
    tint(s, '#3a8a6a', .34)                                                                     # a cold green river in winter
    shafts(s, .14, '#e0fff0', 7)
    for x in range(48):                                                                         # the surface, and snow on the far stones
        s.put(x, 0, '#b8e8d8' if (x * 3) % 5 else '#e8fff8')
    ground(s, '#4a5a48', top=31, speck='#7a8a72')
    for cx, cy, rx, ry, c in ((5, 31, 6, 4, '#5a6a62'), (42, 31.4, 7, 4.2, '#52625c'), (22, 33.6, 4.4, 2.2, '#6a7a70'),
                              (31, 34, 3.6, 1.8, '#5e6e66')):
        pts = stone(s, cx, cy, rx, ry, c, lit=.2)
        for x, y in pts:                                                                        # moss on the stones
            if (x, y - 1) not in pts and (x + y) % 2 == 0:
                s.put(x, y, '#6a9a5a')
    for x0, hgt, ph in ((14, 9, 0), (35, 7, 2)):
        weed(s, x0, hgt, ph, ('#2e6a4a', '#4a8a5a', '#3a7a52'))
    sp = layer()
    R, RL, RD = '#a85a40', '#d0805e', '#6a3020'
    sp.blob(["7.4,18.6 1.2,11.6 3.4,18.6 1.2,25.6 7.4,19.8"], R, RL, RD)                             # tail, forked a little
    sp.blob(["17.4,14.2 20.4,9.2 23,8.8 25,13.6"], R, RL, RD)                                       # dorsal fin
    sp.blob(["10.6,15.4 11.4,12.6 13.2,15"], R, RL, RD)                                             # the little fin behind it
    sp.blob(["11,22 12,25.4 15.6,23.2"], '#c88a74', '#e8b09a', '#8a5440')                            # anal fin
    sp.blob(["24,23.4 25,26.6 28.4,23.6"], '#c88a74', '#e8b09a', '#8a5440')                          # pelvic fin
    shape = ["47.6,18.6 44.6,15.6 39,14 30,13.4 20,13.6 12,14.8 6.4,17.2 5.6,18.6 6.4,20.2 12,22 20,23.2 30,23.6 39,23 44.6,21.4"]
    m = body(sp, shape, [(.28, '#5a3e34'), (.52, '#b4603e'), (.74, '#d8a088'), (1, '#f0e2da')], rim=.24)
    for x, y in m:                                                                              # copper, deepest along the back
        if (x * 5 + y * 3) % 11 == 0 and y < 19:
            sp.img.p[y][x] = blend(sp.img.p[y][x], '#e88a5a', .45)
    speckle(sp, m, 32, 70, '#2a1a16', ok=lambda x, y, t, b: y - t < 5 and 8 < x < 42)            # small dark spots, all over the back
    sp.blob(["36,19.6 32.6,22.6 37,22"], '#c88a74', '#e8b09a', '#8a5440')                            # pectoral fin
    sp.outline(OUT)
    gill(sp, 38, 14, 22, '#5a3a2e')
    eye(sp, 41, 16, '#e8d8b0')
    for x in range(39, 47):                                                                     # the long mouth of a hunter
        sp.img.put(x, 19 + (1 if x < 42 else 0), hx('#3a2420'))
    sp.onto(s, 0, 0)
    bubbles(s, ((45, 11), (46, 7)))
    return s


# ----------------------------------------------------------------- Nile Perch
def nile_perch():
    s = scenes.water(33, 'under')
    tint(s, '#6a6a24', .42)                                                                     # the Nile, warm and green-brown
    shafts(s, .16, '#f8f0b0', 6)
    ground(s, '#6a5a34', speck='#9a8a5a')
    for x0, top in ((1, 15), (4, 10), (7, 13), (44, 12), (46, 17)):                             # papyrus stems coming down
        for y in range(0, top):
            s.put(x0 + (y // 7) % 2, y, '#4a5a24')
        for dx, dy in ((-1, 0), (1, 1), (0, 1), (2, 0)):                                         # and their roots
            s.put(x0 + dx, top + dy, '#3a3a1a')
    sp = layer()
    F, FL, FD = '#7a8a94', '#a4b2ba', '#4a5660'
    sp.blob(["10,18.4 4,11.6 1.2,13.6 0.2,18.6 1.2,23.6 4,25.6 10,21"], F, FL, FD, ld=2)            # the round tail
    sp.blob(["34,9.6 32,3 30,4 28,2.4 26.4,4.6 24.4,4 23,9.6"], '#6a7a86', '#94a4ae', '#404c56')      # the spiny dorsal fin on its hump
    sp.blob(["22.6,9.2 21.6,5.4 16.6,6.4 13.4,12"], '#6a7a86', '#94a4ae', '#404c56')                 # and the soft one behind it
    sp.blob(["13.6,24.6 13.6,29.4 19.6,28.4 21,26"], F, FL, FD)                                     # anal fin
    sp.blob(["29,28.4 29.6,32 33,29"], F, FL, FD)                                                   # pelvic fin
    shape = ["45.6,20 44.6,16.6 42.4,14.6 39.4,12.4 35,9 29,7.4 22,7.8 16,10 11.4,14 9,17 9,21.4 12,24.6 19,27.6 27,29.2 35,28.4 41,25.6 44.6,22.4"]
    m = body(sp, shape, [(.24, '#5a6e7c'), (.5, '#b8c6ce'), (.8, '#e4eaee'), (1, '#f8fafa')], rim=.28)
    scales(sp, m, '#ffffff', '#5a6a78', 37, k=(.45, .25, .3))
    sp.blob(["35,21.4 30.4,25 36,24"], F, FL, FD)                                                   # pectoral fin
    sp.outline(OUT)
    gill(sp, 36, 12, 26, '#6a7884')
    for x, y in ((38, 13), (39, 12), (40, 12), (41, 13), (37, 14), (42, 14), (37, 15), (42, 15), (38, 16), (41, 16)):
        sp.img.put(x, y, blend(sp.img.get(x, y), '#ffc040', .55))                              # the glow round its eye
    sp.img.rect(38, 13, 41, 15, hx('#ffb020'))                                                  # the great amber eye it is known by
    sp.img.rect(39, 14, 40, 15, hx('#12090c'))
    sp.img.put(38, 13, hx('#fff0a0'))
    sp.img.put(41, 13, hx('#ffd870'))
    for x in range(40, 46):                                                                     # the wide mouth, the jaw jutting
        sp.img.put(x, 20, hx('#3a4450'))
    sp.img.put(45, 21, hx(OUT))
    sp.onto(s, 0, 0)
    for x, y in ((37, 11), (43, 13)):
        s.put(x, y, '#ffe08a')
    bubbles(s, ((46, 10), (45, 6)))
    return s


# --------------------------------------------------------------- Peacock Bass
def peacock_bass():
    s = scenes.water(34, 'under')
    tint(s, '#2a1408', .58)                                                                     # the Amazon's blackwater, dark as tea
    shafts(s, .14, '#f0b060', 6)
    ground(s, '#3a2412', speck='#6a3e1a')
    rnd = lcg(34)
    for _ in range(16):                                                                         # fallen leaves on the bottom
        x, y = int(next(rnd) * 47), 31 + int(next(rnd) * 4)
        c = ('#8a4a1a', '#a86a2a', '#6a3a16')[int(next(rnd) * 3)]
        s.put(x, y, c)
        s.put(x + 1, y, c)
    for y in range(26, 32):                                                                     # a drowned branch
        s.line(0, y - 4, 16, y - 6, '#2a1a0e' if y > 26 else '#4a301c')
    lines(s, ((10, 20), (13, 14), (12, 9)), '#3a2414')
    lines(s, ((38, 0), (40, 6), (39, 12)), '#2a1a0e')                                           # roots hanging from above
    lines(s, ((44, 0), (43, 7), (45, 10)), '#2a1a0e')
    G, GL, GD = '#7a8a2a', '#a8b44a', '#4a5418'
    O, OL, OD = '#e8582a', '#ff8a4a', '#9a3014'
    sp = layer()
    tail = sp.blob(["10.6,18.6 2.6,11.6 4.6,18.6 2.6,25.6 10.6,20.6"], G, GL, GD)                    # tail
    for x, y in tail:
        if y > 21:
            sp.img.p[y][x] = hx(O if (x + 1, y + 1) in tail else OD)                             # its lower lobe red
    sp.blob(["34,11.6 32.6,6.4 30.6,6.8 29,5.6 27,6.6 25,6.6 23,9.6 22,11"], '#5a6a22', '#84944a', '#384014')   # spiny dorsal fin
    sp.blob(["22.4,11 21.4,6 17,6.6 12.6,13"], '#5a6a22', '#84944a', '#384014')                       # the soft one behind its notch
    sp.blob(["13,23 14,28 20,25.4"], O, OL, OD)                                                     # anal fin, red
    sp.blob(["26.6,25 27.6,29.6 31.4,25.6"], O, OL, OD)                                             # pelvic fin, red
    shape = ["43.4,18 41,14 35,10.8 27,10.2 19,11.4 13,14 9.6,17.6 10,20.6 13,23.4 20,26 28,26.6 35,25.6 40.4,23.4 43.6,20.6"]
    m = body(sp, shape, [(.26, '#5a7a22'), (.56, '#d8d03a'), (.8, '#f0e070'), (1, '#f4e8b8')], rim=.22)
    for x, y in m:                                                                              # an orange flush along the belly
        if y > 23 and 18 < x < 38:
            sp.img.p[y][x] = blend(sp.img.p[y][x], '#f08a3a', .45)
    bars(sp, m, (16, 23, 30), '#1e2410', .78, w=3, slant=99, y0=9, y1=23)                       # the three dark bars
    sp.blob(["34,20.4 30,23.6 35,22.6"], O, OL, OD)                                                 # pectoral fin
    sp.outline(OUT)
    for x, y in ((6, 16), (7, 16), (5, 17), (8, 17), (5, 18), (8, 18), (6, 19), (7, 19)):         # the eyespot on its tail, ringed gold
        sp.img.put(x, y, hx('#ffd040'))
    sp.img.rect(6, 17, 7, 18, hx('#14100c'))
    gill(sp, 35, 13, 23, '#4a5418')
    sp.img.rect(37, 14, 38, 15, hx('#e8302a'))                                                  # the red eye
    sp.img.put(38, 15, hx('#12090c'))
    sp.img.put(37, 14, hx('#ff9a7a'))
    for x in range(35, 45):                                                                     # the big mouth, back past the eye
        sp.img.put(x, 19 + (1 if x < 38 else 0), hx('#2a3010'))
    sp.img.put(44, 18, hx(OUT))
    sp.onto(s, 0, -1)
    bubbles(s, ((46, 12), (45, 8)))
    return s


# -------------------------------------------------------------- Golden Dorado
def golden_dorado():
    s = scenes.water(35, 'under')
    s.bands([(0, '#a8dcf0'), (4, '#bfe6f4'), (8, '#d4eef6')])                                     # a bright sky over the jungle
    for x in range(48):                                                                         # the jungle on the far bank
        h = 5 + round(2.2 * math.sin(x * .7) + 1.6 * math.sin(x * .29 + 1))
        for y in range(15 - h, 16):
            s.put(x, y, '#2f6a3a' if y > 15 - h + 1 or (x + y) % 3 else '#4a8a4a')
        if x % 6 == 2:
            s.put(x, 14 - h, '#4a8a4a')
    s.rect(0, 16, 47, 35, '#5a9a8a')                                                            # the river, green and fast
    for y0, c in ((22, '#4a8a80'), (28, '#3a7a74')):
        for y in range(y0, 36):
            for x in range(48):
                if y > y0 or (x + y) % 2 == 0:
                    s.put(x, y, c)
    for cx, cy, rx, ry, c in ((41, 25, 6, 3.4, '#4a4a48'), (47, 30, 4, 4, '#3a3a3a'), (24, 34, 5, 2, '#4a4a48')):
        stone(s, cx, cy, rx, ry, c, lit=.25)                                                    # black rocks in the rapids
    for x in range(48):                                                                         # white water tumbling over them
        y = 16 + (1 if (x * 3) % 7 < 3 else 0)
        s.put(x, y, '#ffffff')
        if (x * 5) % 9 < 5:
            s.put(x, y + 1, '#d8f2f4')
        for k, yy in enumerate((21, 26, 31)):
            if (x * (7 + k) + yy) % 11 < 4:
                s.rect(x, yy + (x % 3), x + 1, yy + (x % 3), '#e8fafc' if k else '#c8eef0')
    for x in range(34, 48):                                                                     # foam spilling off the rocks
        s.put(x, 21 + (x % 2), '#ffffff')
        s.put(x, 28 + (x % 3) // 2, '#f0fcff')
    sp = layer()
    P = Pose(25, 15.6, -24, .008)
    T_, TL, TD = '#e8702a', '#ff9a4a', '#9a3a14'
    sp.blob([P.shape("10,18 1.4,8.6 4.4,18 1.4,27.4 10,19.2")], T_, TL, TD)                             # the forked tail, orange
    sp.blob([P.shape("22.6,12.2 24.6,6.2 27.4,6.6 29.6,11.8")], '#d89a2a', '#f8c050', '#8a5a14')        # dorsal fin
    sp.blob([P.shape("13.6,13.4 14.8,10.8 16.8,12.8")], '#d89a2a', '#f8c050', '#8a5a14')                # the little fin behind it
    sp.blob([P.shape("14,22.4 15,26.4 19.6,23.6")], '#e88a2a', '#ffb050', '#9a4a14')                    # anal fin
    sp.blob([P.shape("26,24.2 27.4,28 30.6,24.4")], '#e88a2a', '#ffb050', '#9a4a14')                    # pelvic fin
    shape = "46,18 43.4,14.6 36,12 26,11.6 16,12.8 11,15.2 9,18 11,20.8 16,23 26,24.6 36,24.2 42.6,21.8 46,19.6"
    m = body(sp, [P.shape(shape)], [(.22, '#a8701a'), (.5, '#f0b828'), (.8, '#ffd858'), (1, '#fff0b8')], rim=.3)
    for x, y in m:                                                                              # rows of dark lines along its scales
        u, v = P.local(x, y)
        if 11 < u < 37 and v < 22 and (v - 11.6) % 2.6 < .9 and (x + y) % 3:
            sp.img.p[y][x] = blend(sp.img.p[y][x], '#6a4210', .5)
    sp.blob([P.shape("36,20.2 32,23.8 37,22.8")], '#e88a2a', '#ffb050', '#9a4a14')                      # pectoral fin
    sp.outline(OUT)
    for u in range(3, 10):                                                                      # the black streak through its tail
        sp.img.put(*P.px(u, 18.4), hx('#2a1a10'))
    for k in range(10):                                                                         # gill cover
        sp.img.put(*P.px(37.4 + (1 if 2 <= k <= 7 else 0), 13.4 + k), hx('#b07818'))
    eye(sp, *P.px(40, 15.4), '#f8e8a0')
    for u in range(37, 46):                                                                     # the great jaw
        sp.img.put(*P.px(u + .5, 19.5), hx('#4a2a0c'))
    sp.onto(s)
    scenes.ell(s, 8, 33, 9, 2.2, '#c8eef0')                                                     # where it broke the water
    scenes.ell(s, 8, 32.6, 6, 1.1, '#ffffff')
    for x, y in ((2, 24), (6, 21), (15, 28), (18, 31), (1, 29), (11, 25), (21, 33), (13, 22), (17, 25), (3, 19)):
        s.put(x, y, '#ffffff')                                                                  # spray
    for x, y in ((4, 23), (16, 29), (9, 22), (19, 27)):
        s.put(x, y, '#c8eef4')
    for x, y in ((33, 9), (20, 16)):
        sparkle(s, x, y, hx('#ffffff'), hx('#fff0a0'))
    return s


# --------------------------------------------------------------- Wels Catfish
def wels_catfish():
    s = scenes.water(41, 'under')
    tint(s, '#0a1226', .66)                                                                     # a river bottom at night
    for x0 in (8, 26, 40):                                                                      # moonlight, faint, from above
        for y in range(0, 26):
            xx = x0 + y // 4
            if 0 <= xx < 48 and (xx + y) % 2 == 0:
                s.put(xx, y, blend(s.p[y][xx], '#a8c8f0', .1 * (1 - y / 30)))
    for x, y in ((5, 1), (14, 0), (23, 2), (33, 1), (44, 0), (38, 3)):                          # moonlight glinting off the surface
        s.put(x, y, '#8ab0d8')
        s.put(x + 1, y, '#5a7aa8')
    ground(s, '#1a1a1e', top=32, speck='#2e3038')
    for cx, cy, rx, ry, c in ((3, 33, 5, 2.6, '#2a2e3a'), (18, 34, 4, 2, '#30343e'), (31, 33.6, 6, 2.6, '#282c38'), (45, 33, 4, 2.6, '#2e323c')):
        stone(s, cx, cy, rx, ry, c, lit=.16, shade=.3)
    D_, DL, DD = '#2e3426', '#4a5240', '#181c14'
    sp = layer()
    sp.blob(["6.4,19 2.4,14.6 1,16.6 1,23.4 2.4,25.4 6.4,21.6"], D_, DL, DD)                          # the small round tail
    sp.blob(["6,21.6 30,26.2 28.6,30 18,29.4 8.6,26"], '#2a3024', '#444c3a', '#161a12')               # the long fin under it, down to the tail
    sp.blob(["28.6,12.4 29.6,9 32.6,9.4 32.6,12.4"], D_, DL, DD)                                     # a tiny dorsal fin
    shape = ["47.8,20.4 47.4,16.6 44.6,13.4 38,11.6 30,12 22,13.6 14,15.8 8,17.6 5,18.8 5,21.2 8,22.6 14,24.4 22,26 30,27 38,26.8 44,25.6 47.4,23.4"]
    m = body(sp, shape, [(.36, '#303826'), (.62, '#4e5640'), (.8, '#7a7c64'), (1, '#b4b29a')], rim=.2)
    rnd = lcg(41)
    for _ in range(46):                                                                         # marbled all over, dark and pale
        x, y = 5 + int(next(rnd) * 40), 12 + int(next(rnd) * 13)
        c = '#1c2216' if next(rnd) < .6 else '#5e684a'
        for q in ((x, y), (x + 1, y), (x, y + 1)):
            if q in m and (q[0], q[1] - 1) in m and (q[0], q[1] + 2) in m:
                sp.img.p[q[1]][q[0]] = blend(sp.img.p[q[1]][q[0]], c, .7)
    for x, y in m:                                                                              # the moon catching its back
        if (x, y - 1) not in m and 10 < x < 44 and x % 2:
            sp.img.p[y][x] = hx('#6e8a8a')
    sp.blob(["39,22.6 33.6,28 35,28.6 40.6,25.4"], D_, DL, DD)                                       # pectoral fin
    sp.outline(OUT)
    sp.img.put(42, 15, hx('#d8c870'))                                                           # a tiny eye on the broad flat head
    sp.img.put(43, 15, hx('#12090c'))
    for x in range(37, 48):                                                                     # the huge mouth
        sp.img.put(x, 20 + (1 if x < 41 else 0), hx('#12140e'))
    sp.img.put(47, 21, hx('#e8e0c0'))                                                           # little teeth, pads of them
    sp.img.put(45, 21, hx('#c8c0a0'))
    sp.onto(s, 0, -1)
    # the two long whiskers from its upper jaw, one swept back over its head, one trailing under it; four short ones under the chin
    for pts in (((45, 18), (46, 14), (45, 10), (42, 7), (37, 5), (31, 5), (26, 7)),
                ((44, 20), (46, 23), (47, 27), (45, 31), (40, 33), (34, 33)),
                ((43, 23), (43, 26), (42, 28)), ((41, 23), (40, 26), (39, 27)), ((45, 22), (46, 25))):
        lines(s, pts, '#c8c098')
    bubbles(s, ((46, 4),))
    return s


# ------------------------------------------------------------ Giant Snakehead
def giant_snakehead():
    s = scenes.water(42, 'under')
    tint(s, '#24401a', .52)                                                                     # a flooded jungle, green and dim
    shafts(s, .14, '#e0f0a0', 7)
    ground(s, '#2a2414', speck='#4a3a20')
    for x0, w in ((3, 4), (42, 5)):                                                             # drowned tree trunks
        for y in range(36):
            for x in range(x0, x0 + w + (2 if y > 30 else 0)):
                s.put(x, y, '#3a2e1e' if x == x0 else '#2a2014' if x < x0 + w - 1 else '#1e170e')
        for y in range(4, 32, 7):
            s.put(x0 + 1, y, '#4a3a26')
    for x0 in (14, 28, 35):                                                                     # roots hanging from above
        for y in range(0, 6 + x0 % 7):
            s.put(x0 + round(math.sin(y * .6 + x0) * 1.1), y, '#2a2014')
    for x, w in ((9, 3), (20, 2), (31, 4)):                                                     # leaves floating on the surface, dark from below
        s.rect(x, 0, x + w, 0, '#1a2a12')
    G, GL, GD = '#5a4a3a', '#7a6a52', '#32281e'
    sp = layer()
    sp.blob(["7.6,18.6 2.6,13.4 0.6,15.6 0.6,22 2.6,24.2 7.6,19.8"], G, GL, GD, ld=2)                  # the round tail
    sp.blob(["8.6,16.6 10.4,11.6 35,11 38,14.6"], G, GL, GD)                                          # the long fin all down its back
    sp.blob(["8.6,20.4 10.6,25.4 30,26 32,22.4"], G, GL, GD)                                          # and under it
    for x in range(11, 37, 3):
        sp.img.line(x + 1, 12, x, 14, hx('#3e3226'))                                            # rays
    for x in range(12, 30, 3):
        sp.img.line(x + 1, 25, x, 22, hx('#3e3226'))
    for x, y in ((2, 16), (3, 21), (4, 18), (14, 12), (22, 12), (30, 12), (18, 24), (26, 25)):
        sp.img.put(x, y, hx('#c8a870'))                                                         # pale flecks on the fins
    shape = ["47.4,19.6 46.4,17.8 43,16.2 37,15 26,14.2 16,15 9,16.6 6.4,18.6 9,20.6 16,22.2 26,23.2 36,23.4 42,22.6 46,21.2"]
    m = body(sp, shape, [(.3, '#2a3222'), (.56, '#5e6444'), (.8, '#a8a274'), (1, '#e4dcb4')], rim=.22)
    bars(sp, m, (10, 15, 20, 25, 30), '#10140c', .72, w=2, slant=-3, y0=14, y1=19)              # dark bands, chevrons down its side
    for x in range(8, 41):                                                                      # and a dark band from its eye to its tail
        for y in (18, 19):
            if (x, y) in m and (x + (y == 19)) % 5 != 0:
                sp.img.p[y][x] = blend(sp.img.p[y][x], '#10140c', .6)
    for x, y in m:                                                                              # big scales on its head, like a snake's
        if x > 38 and y < 18 and (x, y - 1) in m and ((x + 2 * (y % 2)) % 4 == 0):
            sp.img.p[y][x] = blend(sp.img.p[y][x], '#b8b88a', .35)
    sp.blob(["37,19.6 33.6,23 38,22"], '#4a4c30', '#6a6c48', '#2a2c1c')                              # pectoral fin
    sp.outline(OUT)
    gill(sp, 37, 14, 22, '#22261a')
    eye(sp, 42, 15, '#e0a040')
    for x in range(38, 48):                                                                     # the wide, toothy mouth
        sp.img.put(x, 19 + (1 if x < 41 else 0), hx('#141810'))
    for x in (42, 44, 46):
        sp.img.put(x, 18, hx('#f0ecd8'))
    sp.onto(s, 0, -1)
    bubbles(s, ((46, 13), (44, 9)))
    return s


# ------------------------------------------------------------- Mekong Catfish
def mekong_catfish():
    s = scenes.water(43, 'under')
    tint(s, '#7a6a3a', .52)                                                                     # the Mekong, huge and murky
    shafts(s, .1, '#f0e0a0', 8, 20)
    ground(s, '#5a4a2e', speck='#7a6a48')
    rnd = lcg(43)
    for _ in range(46):                                                                         # silt hanging in the water
        s.put(int(next(rnd) * 48), int(next(rnd) * 31), '#a89a6a' if next(rnd) < .7 else '#8a7a52')
    scenes.poly(s, [(22, 0), (47, 0), (45, 1.6), (40, 2.6), (27, 2.6)], '#2a2218')              # a long boat passing overhead
    for x in range(24, 46, 4):
        s.put(x, 0, '#4a3a26')
    lines(s, ((24, 2), (21, 5), (19, 6)), '#3a3022')                                            # its long-tailed propeller
    s.dots(((18, 6), (18, 7), (19, 7)), '#d8d0a8')
    G, GL, GD = '#6a7078', '#8e949c', '#40464e'
    sp = layer()
    sp.blob(["8.6,19.4 1,9.6 4,19.6 0.6,29.6 8.6,21.4"], G, GL, GD)                                  # the deep forked tail
    sp.blob(["24,13.4 27.6,5 29.6,5.4 31,13"], G, GL, GD)                                            # a tall dorsal fin, like a shark's
    sp.blob(["13,15.8 14.4,13.6 16.4,15.2"], G, GL, GD)                                              # the little fin behind it
    sp.blob(["11,22.8 12,27 17.6,25"], G, GL, GD)                                                    # anal fin
    sp.blob(["24,26 25,29.4 28.6,26.4"], G, GL, GD)                                                  # pelvic fin
    shape = ["47.8,21.4 47.4,18.4 45.6,16.2 41,14.6 34,13.2 26,13 18,13.8 12,15.6 7.6,17.8 7,20 8,21.8 12,23.4 19,25.4 28,26.8 37,26.8 43.6,25.6 47.4,23.8"]
    m = body(sp, shape, [(.36, '#565c66'), (.58, '#8a9098'), (.76, '#c8c8c0'), (1, '#ecebe2')], rim=.24)
    for x, y in m:                                                                              # its broad, flat head, a little paler
        if x > 40 and (x + y) % 2 and sp.img.p[y][x][0] < 150:
            sp.img.p[y][x] = blend(sp.img.p[y][x], '#a8aeb4', .25)
    sp.blob(["40,23 33,28 34.6,28.8 41,25.2"], G, GL, GD)                                            # pectoral fin, its spine stiff
    sp.outline(OUT)
    gill(sp, 38, 15, 25, '#565c66')
    for x in range(40, 48):                                                                     # the wide mouth, plain, no whiskers
        sp.img.put(x, 21 + (1 if x < 42 else 0), hx('#2a2e34'))
    sp.img.rect(42, 23, 43, 24, hx('#d8dcd0'))                                                  # the eye, set low, under its mouth
    sp.img.put(43, 24, hx('#12090c'))
    sp.onto(s, 0, -1)
    bubbles(s, ((46, 11), (44, 7)))
    return s


# -------------------------------------------------------------------- Piraiba
def piraiba():
    s = scenes.water(44, 'under')
    tint(s, '#9a6a34', .48)                                                                     # the Amazon, the colour of milky coffee
    shafts(s, .14, '#ffe8b0', 6)
    ground(s, '#8a6a40', speck='#b0905a')
    for y in range(28, 33):                                                                     # a sunken log
        for x in range(0, 14 - (y - 28)):
            s.put(x, y, '#4a3420' if y > 28 else '#6a4a2c')
    G, GL, GD = '#4e5e74', '#7484a0', '#2e3a4a'
    sp = layer()
    sp.blob(["8.6,19.4 1.4,9.6 0,4 3,8.6 4.8,19.4 2.4,26.6 0.6,28.4 8.6,21.2"], G, GL, GD)             # the forked tail, its top lobe running out long
    sp.blob(["25,14.8 26.4,10 28.4,10.4 29.6,14.6"], G, GL, GD)                                      # a small dorsal fin
    sp.blob(["10.4,16.4 11.6,13.8 19.6,14.2 19.6,15.6"], G, GL, GD)                                   # its long fatty fin
    sp.blob(["10.4,22.6 11.6,26.4 17.6,24.4"], G, GL, GD)
    sp.blob(["24.6,25 25.6,28.4 29,25.2"], G, GL, GD)
    shape = ["47.8,21.4 47,19 44.6,17.2 39,15.6 31,14.8 22,14.8 14,15.8 8.6,17.8 7.6,20.6 11.6,22.6 18,24.4 27,25.6 36,25.6 42.6,24.6 46.8,23.2"]
    body(sp, shape, [(.34, '#3e4e68'), (.56, '#7a8aa4'), (.68, '#d8dce4'), (1, '#f4f4f6')], rim=.24)
    sp.blob(["38.6,22.4 33.6,27 39.6,24.8"], G, GL, GD)                                              # pectoral fin
    sp.outline(OUT)
    gill(sp, 37, 16, 24, '#3a4a60')
    eye(sp, 42, 18, '#d8dce0')
    for x in range(40, 48):                                                                     # the wide mouth
        sp.img.put(x, 21 + (1 if x < 42 else 0), hx('#20283a'))
    sp.onto(s, 0, -1)
    for pts in (((46, 20), (44, 24), (40, 27), (34, 29), (27, 30), (21, 29), (17, 27)),          # the long whiskers it is known by, trailing back
                ((45, 20), (42, 23), (37, 25), (32, 26)),
                ((44, 22), (43, 25), (41, 27)), ((46, 22), (46, 25), (45, 27))):
        lines(s, pts, '#ece4d4')
    bubbles(s, ((46, 13), (44, 9)))
    return s


# ------------------------------------------------------------- River Stingray
def river_stingray():
    s = scenes.water(45, 'under')
    s.bands([(0, '#c8b48a'), (8, '#d2c096'), (18, '#dccaa0'), (28, '#e2d2aa')])                    # the sandy bed of a clear river, seen from above
    for y in range(36):                                                                         # the water over it, deeper at the top
        for x in range(48):
            s.put(x, y, blend(s.p[y][x], '#4a9aa8', max(0, .34 - y * .008)))
    for y in range(36):                                                                         # ripples in the sand
        for x in range(48):
            if (x * .5 + y + math.sin(x * .3) * 1.5) % 6 < 1 and (x + y) % 2 == 0:
                s.put(x, y, blend(s.p[y][x], '#9a8460', .35))
    for y in range(36):                                                                         # sunlight, caught in a net on the sand
        for x in range(48):
            v = math.sin(x * .55 + math.sin(y * .4) * 2) + math.sin(y * .7 + math.sin(x * .3) * 2)
            if v > 1.55:
                s.put(x, y, blend(s.p[y][x], '#fffbe0', .5))
    for x, y, c in ((40, 5, '#8a5a2a'), (5, 30, '#6a7a3a'), (44, 31, '#a86a2a')):               # fallen leaves
        s.rect(x, y, x + 2, y, c)
        s.put(x + 1, y - 1, c)
    for x, y in ((3, 4), (12, 33), (36, 33), (46, 19)):
        stone(s, x, y, 1.6, 1.1, '#9a8e7a')
    for x in range(10, 40):                                                                     # its shadow on the sand
        for y in range(22, 33):
            if ((x + .5 - 26) / 14.6) ** 2 + ((y + .5 - 23.4) / 9) ** 2 <= 1 and (x + y) % 2 == 0:
                s.put(x, y, blend(s.p[y][x], '#5a4a34', .5))
    sp = layer()
    sp.blob(_tube("10,17.6,2.2 6,18.6,1.4 2.6,20.6,.9 0,23,.6"), '#5a3e28', '#7a5a3a', '#3a2818')       # the tail, with its sting
    sp.img.put(5, 18, hx('#f0a040'))
    sp.img.line(4, 18, 1, 19, hx('#d8c8a8'))
    sp.blob(["9,13.6 6,14.6 6,17 9,16.4", "9,21.6 6,20.4 6,22.6 9,22.8"], '#5a3e28', '#7a5a3a', '#3a2818')   # little pelvic fins
    m = sp.blob([E(23.6, 18, 15.6, 10.6)], '#6a4a30', '#8a6a46', '#3e2a1a', hd=2, ld=2)               # the round disc
    for x, y in m:                                                                              # a little paler toward the middle
        if ((x + .5 - 22) / 10) ** 2 + ((y + .5 - 16.6) / 6) ** 2 <= 1 and (x + y) % 2 == 0:
            sp.img.p[y][x] = hx('#7a5838')
    for cx, cy in ((14, 12), (19, 9.6), (25, 9), (31, 10.4), (35, 14), (12, 18), (17, 15), (23, 13.6), (29, 15),
                   (35.6, 20.6), (14, 23.4), (19, 21), (25, 22.4), (30.6, 24.4), (20, 26.4), (26, 26.8), (9.6, 15.6)):
        for x, y in m:                                                                          # the orange eyespots, ringed in black
            d = math.hypot((x + .5 - cx), (y + .5 - cy) * 1.2)
            if d <= 1.3:
                sp.img.p[y][x] = hx('#f8a030' if d < .9 else '#e8802a')
            elif d <= 2.1:
                sp.img.p[y][x] = hx('#1e140c')
    sp.outline(OUT)
    for x, y in ((31, 15), (31, 20)):                                                           # its eyes, raised on top, and the holes it breathes through behind
        sp.img.rect(x, y, x + 1, y, hx('#e8d8a0'))
        sp.img.put(x + 1, y, hx('#12090c'))
        sp.img.put(x - 2, y + (1 if y > 17 else -1), hx('#2a1a10'))
    sp.onto(s)
    return s


IDS = ['steelhead', 'huchen', 'nile_perch', 'peacock_bass', 'golden_dorado',
       'wels_catfish', 'giant_snakehead', 'mekong_catfish', 'piraiba', 'river_stingray']
EPIC = ['rapids_serpent', 'moonlit_salmon', 'ember_trout', 'mossback_pike', 'crystal_gar']
CARDS = {**{i: fish.sturgeon for i in IDS}, **{i: fish_epic.CARDS['starlight_koi'] for i in EPIC},
         'steelhead': steelhead, 'huchen': huchen, 'nile_perch': nile_perch, 'peacock_bass': peacock_bass,
         'golden_dorado': golden_dorado, 'wels_catfish': wels_catfish, 'giant_snakehead': giant_snakehead,
         'mekong_catfish': mekong_catfish, 'piraiba': piraiba, 'river_stingray': river_stingray}
