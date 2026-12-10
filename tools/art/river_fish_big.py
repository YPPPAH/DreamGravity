"""Fish caught at the River: the bigger ones, by rarity:
    rare      Steelhead, Huchen, Nile Perch, Peacock Bass, Golden Dorado
    superior  Wels Catfish, Giant Snakehead, Mekong Catfish, Piraiba, River Stingray
    epic      (fish of fantasy) Rapids Serpent, Moonlit Salmon, Ember Trout, Mossback Pike, Crystal Gar

The real ones are drawn like the Lake's fish (fish.py, whose helpers they use), each in water of its own:
a fast coastal river, a cold green Danube stream in winter, the Nile among papyrus, the Amazon's blackwater,
rapids under the jungle for the dorado's leap; for the giants a river bed at night, a flooded jungle, the
murky Mekong under a long-tailed boat, the Amazon's milky-coffee water, a sunlit sandy bed seen from above
for the stingray. The rarer, the bigger the fish and the grander its water.
The Epic ones are drawn like the Lake's Epic fish (fish_epic.py): glowing, in painted settings: a serpent
riding the white water of a gorge, a salmon leaping across the full moon, a trout of embers steaming where
it meets the water, an old pike grown over with moss under the roots of a pool, a gar of crystal facets in a
cave river. Fish that leap are drawn level and laid along a bent line (Pose). What is painted straight onto
the backdrop (stones, roots, foam, whiskers) stays out of the card's silhouette.
"""
import math

import scenes
from creatures_water import _creases, _tube
from fish import OUT, bars, body, bubbles, cols, eye, gill, ground, layer, scales, shafts, speckle, stone, tint, weed
from px import blend, col, hx, lcg, sparkle
from sprite import E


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
    paint(s, [E(8, 33, 9, 2.2)], '#c8eef0')                                                     # where it broke the water
    paint(s, [E(8, 32.6, 6, 1.1)], '#ffffff')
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
    paint(s, [[(22, 0), (47, 0), (45, 1.6), (40, 2.6), (27, 2.6)]], '#2a2218')              # a long boat passing overhead
    for x in range(24, 46, 4):
        s.put(x, 0, '#4a3a26')
    lines(s, ((24, 2), (21, 5), (19, 6)), '#3a3022')                                            # its long-tailed propeller
    s.dots(((18, 6), (18, 7), (19, 7)), '#d8d0a8')
    G, GL, GD = '#76726c', '#9a968e', '#4a4642'
    sp = layer()
    sp.blob(["8.6,19.4 1,9.6 4,19.6 0.6,29.6 8.6,21.4"], G, GL, GD)                                  # the deep forked tail
    sp.blob(["24,13.4 27.6,6 29.6,6.4 31,13"], G, GL, GD)                                            # a tall dorsal fin, like a shark's
    sp.blob(["13,15.8 14.4,13.6 16.4,15.2"], G, GL, GD)                                              # the little fin behind it
    sp.blob(["11,22.8 12,27 17.6,25"], G, GL, GD)                                                    # anal fin
    sp.blob(["24,26 25,29.4 28.6,26.4"], G, GL, GD)                                                  # pelvic fin
    shape = ["47.8,21.6 47.6,18 46,15.2 41,13.4 34,12.4 26,12.4 18,13.4 12,15.4 7.6,17.8 7,20 8,21.8 12,23.6 19,26 28,27.8 37,28 43.6,26.8 47.4,24.4"]
    m = body(sp, shape, [(.34, '#5e5c58'), (.56, '#8e8c86'), (.74, '#c8c6bc'), (1, '#eceae0')], rim=.24)
    for x, y in m:                                                                              # its broad, flat head, a little paler
        if x > 40 and (x + y) % 2 and sp.img.p[y][x][0] < 150:
            sp.img.p[y][x] = blend(sp.img.p[y][x], '#aaa8a0', .25)
    sp.blob(["40,23.4 33,28.6 34.6,29.4 41,25.6"], G, GL, GD)                                        # pectoral fin, its spine stiff
    sp.outline(OUT)
    gill(sp, 38, 14, 26, '#5e5c58')
    for x in range(40, 48):                                                                     # the wide mouth, plain, no whiskers
        sp.img.put(x, 21 + (1 if x < 42 else 0), hx('#2e2c2a'))
    sp.img.rect(42, 23, 43, 24, hx('#e8e4d0'))                                                  # the eye, set low, under its mouth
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
    sp.blob(["8.6,19.4 4.6,13 1.4,5.4 0.2,5 1.8,11 4.6,19.4 2.2,26.6 0.6,28.6 8.6,21.2"], G, GL, GD)             # the forked tail, its top lobe running out long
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


# ================================================================ Epic fish
def paint(s, shapes, base, hi=None, lo=None, hd=1, ld=1):
    """Shapes painted straight onto the backdrop (shaded like a sprite), so they stay out of the silhouette."""
    sp = layer()
    m = sp.blob(shapes, base, hi, lo, hd, ld)
    s.paste(sp.img)
    return m


def streaks(s, cx, y0, y1, w0, grow, near, far, seed):
    """Light reflected on water: short dashes, in a path that widens toward the viewer."""
    rnd = lcg(seed)
    for y in range(y0, y1 + 1):
        w = w0 + grow * (y - y0)
        for x in range(round(cx - w) + (y * 3) % 4, round(cx + w), 4):
            if next(rnd) < .75:
                for xx in range(x, x + (2 if next(rnd) < .6 else 1)):
                    s.put(xx, y, near if y < (y0 + y1) / 2 else far)


def voronoi(seed, n, box):
    rnd = lcg(seed)
    return [(box[0] + next(rnd) * (box[2] - box[0]), box[1] + next(rnd) * (box[3] - box[1])) for _ in range(n)]


def cell(pts, u, v):
    """The nearest point's index, and how far the second nearest lies beyond it (small on the cracks between)."""
    d = sorted((math.hypot(u - x, (v - y) * 1.3), i) for i, (x, y) in enumerate(pts))
    return d[0][1], d[1][0] - d[0][0]


# ------------------------------------------------------------- Rapids Serpent
def rapids_serpent():
    s = scenes.water(51, 'under')
    s.bands([(0, '#d8eef2'), (3, '#c4e4ec'), (7, '#aed8e4')])                                     # mist over the gorge
    for x in range(14, 34):                                                                     # a waterfall at its head, far off
        for y in range(5, 21):
            if (x * 7 + y) % 5 < 3:
                s.put(x, y, '#e8f8fa' if (x + y) % 3 else '#c0e4ec')
    for side in (-1, 1):                                                                        # the gorge's walls
        for x in range(48):
            d = (13 - x) if side < 0 else (x - 34)
            if d < -2:
                continue
            top = max(0, 1 + round(math.sin(x * 1.1) * 1.4) - min(d, 3))
            for y in range(top + (0 if d > 0 else 3 - d * 3), 21):
                c = '#3a5660' if (x * 3 + y * 2) % 9 else '#4a6872'
                if d <= 0 or (side < 0 and x == 13) or (side > 0 and x == 34):
                    c = '#6a8a94'                                                               # the edges, lit by the spray
                s.put(x, y, c)
    s.rect(0, 20, 47, 35, '#166a7e')                                                            # the river, fast and deep
    for y0, c in ((25, '#125c72'), (30, '#0e4e64')):
        for y in range(y0, 36):
            for x in range(48):
                if y > y0 or (x + y) % 2 == 0:
                    s.put(x, y, c)
    for y in range(20, 36):                                                                     # white water, churning in bands
        for x in range(48):
            w = math.sin(x * .45 + y * 1.3) + math.sin(x * .17 - y * .6)
            if w > 1.2:
                s.put(x, y, '#ffffff' if w > 1.6 else '#b8e8ee')
    for x in range(48):
        s.put(x, 20, '#ffffff' if (x * 3) % 4 else '#c8f0f4')
    sp = layer()
    T, TH, TL = '#1aa49c', '#7ae8d8', '#0c5a64'
    W, WH, WL = '#e0faff', '#ffffff', '#7ac8d8'
    path = "1,32,1.2 4.6,25,2 9,18.4,2.8 14,15.4,3.2 19,18,3.4 23,24,3.6 28,27,3.6 33,24,3.6 36.4,18,3.5 38.4,12.6,3.4"
    tube = _tube(path)
    top = []
    for i in range(4, len(tube) - 1):                                                           # a frill of fin all down its back, spiky like spray
        _, cx, cy, r, _ = tube[i]
        dx, dy = tube[i + 1][1] - tube[i - 1][1], tube[i + 1][2] - tube[i - 1][2]
        L = math.hypot(dx, dy) or 1
        nx, ny = dy / L, -dx / L
        if ny > 0:
            nx, ny = -nx, -ny
        h = r + (3.4 if i % 4 == 0 else 1.2)
        top.append((cx + nx * h, cy + ny * h))
    spine = [(e[1], e[2]) for e in tube[4:len(tube) - 1]]
    fin = sp.blob([top + spine[::-1]], W, WH, WL)
    m = sp.blob(tube, T, TH, TL, hd=2)
    for x, y in m:                                                                              # a white belly, scales of teal
        if (x, y + 1) not in m or (x, y + 2) not in m:
            sp.img.p[y][x] = hx('#e0fcf6')
        elif (x + y * 2) % 4 == 0 and y % 2 == 0 and sp.img.p[y][x] == hx(T):
            sp.img.p[y][x] = hx('#36c4b8')
    sp.blob(["37,8.6 33.6,2.4 36.6,4 37.4,0.4 39.6,4.4 40.6,1.6 41.6,7.6"], W, WH, WL)                 # a crest like a breaking wave
    sp.blob([E(41, 10.4, 5.2, 3.8), "41,7.6 46.4,9.2 47.8,11 46.6,12.4 41,13.4"], T, TH, TL, hd=2)    # the head, a dragon-fish's
    sp.blob(["42,12.8 44.6,13.4 47.6,15.8 43,15.2"], '#0a4a54')                                   # the jaw, open
    sp.blob(["36,12.4 33,15.6 37,14.4"], W, WH, WL)                                              # a fin at its cheek
    sp.outline(OUT)
    _creases(sp, '#0c4a56')
    sp.img.rect(42, 9, 43, 10, hx('#ffffff'))                                                   # the eye, glowing
    sp.img.put(43, 10, hx('#0a3a44'))
    for x, y in ((41, 9), (44, 9), (42, 8), (43, 8), (41, 10), (44, 10)):
        if sp.img.get(x, y) != hx(OUT):
            sp.img.put(x, y, hx('#8af8f0'))
    for x in (44, 46):                                                                          # fangs
        sp.img.put(x, 13, hx('#ffffff'))
    for pts in (((46, 12), (47, 15), (46, 18)), ((44, 15), (43, 18), (41, 20))):                # whiskers
        lines(sp.img, pts, '#c8f8f8')
    sp.onto(s)
    for x0, y0, w in ((0, 31, 6), (16, 24, 13), (30, 28, 8)):                                   # foam where its coils break the water
        for x in range(x0, x0 + w):
            s.put(x, y0, '#ffffff')
            if (x + y0) % 2:
                s.put(x, y0 - 1, '#e8fcff')
            if 0 < x - x0 < w - 1:
                s.put(x, y0 + 1, '#c8f0f2')
    rnd = lcg(51)
    for _ in range(26):                                                                         # spray thrown up
        x, y = int(next(rnd) * 48), 6 + int(next(rnd) * 22)
        if s.p[y][x] != hx(OUT) and not (35 < x and y < 18):
            s.put(x, y, '#ffffff' if next(rnd) < .6 else '#c8f4f8')
    for x, y in ((8, 11), (29, 13), (23, 8)):
        sparkle(s, x, y, hx('#ffffff'), hx('#a8f0f0'))
    return s


# ------------------------------------------------------------- Moonlit Salmon
def moonlit_salmon():
    s = scenes.water(52, 'under')
    s.bands([(0, '#0a1230'), (6, '#0e1a40'), (12, '#13224e'), (18, '#182a5a')])                    # the night sky
    MX, MY = 27, 12
    for r, c in ((19, '#1c2e62'), (15.5, '#243a72'), (12.6, '#34508a')):
        scenes.halo(s, MX, MY, r, c)                                                            # the moon's halo
    rnd = lcg(52)
    for _ in range(30):                                                                         # stars
        x, y = int(next(rnd) * 48), int(next(rnd) * 21)
        if math.hypot(x - MX, y - MY) > 13:
            s.put(x, y, '#ffffff' if next(rnd) < .4 else '#a8b8e8')
    for y in range(36):                                                                         # the full moon
        for x in range(48):
            d = math.hypot(x + .5 - MX, y + .5 - MY)
            if d <= 10.4:
                c = '#fff8dc' if d < 9.4 else '#ece6c4'
                if ((x - 23) ** 2 + (y - 8) ** 2) < 6 or ((x - 31) ** 2 + (y - 15) ** 2) < 4 or ((x - 30) ** 2 + (y - 6) ** 2) < 2:
                    c = '#ebe3c2'                                                               # its seas
                s.put(x, y, c)
    for x in range(48):                                                                         # firs on the far bank
        h = 2 + int(2.2 * abs(math.sin(x * .6))) + (2 if x % 7 == 2 else 0)
        s.rect(x, 23 - h, x, 24, '#0a1424' if h < 5 else '#08101e')
    s.rect(0, 25, 47, 35, '#142a52')                                                            # the river
    for y0, c in ((29, '#10224a'), (33, '#0c1a3c')):
        for y in range(y0, 36):
            for x in range(48):
                if y > y0 or (x + y) % 2 == 0:
                    s.put(x, y, c)
    streaks(s, MX, 26, 35, 3, .9, '#e8e0b8', '#8a96b8', 52)                                     # the moon's path on the water
    P = Pose(26, 13.6, -14, .014)
    sp = layer()
    F, FH, FL = '#7090c8', '#b0c8f0', '#34487a'
    sp.blob([P.shape("15,18 8.4,12.4 10.6,18.4 8.4,24 15,19.4")], F, FH, FL)                             # the tail
    sp.blob([P.shape("24.6,14.2 26,10 28.6,10.4 29.6,14")], F, FH, FL)                                  # dorsal fin
    sp.blob([P.shape("18.4,21 19,23.4 21.6,21.8")], F, FH, FL)
    sp.blob([P.shape("28,22.2 28.6,24.4 30.8,22.6")], F, FH, FL)
    shape = "43,18 40.6,15.6 35,13.8 27,13.4 20,14.2 16,16 14.6,18 16,20 20,21.6 27,22.8 35,22.6 40.6,20.8 43,19.4"
    m = body(sp, [P.shape(shape)], [(.3, '#2a4682'), (.5, '#7a9ad0'), (.75, '#c8d8f2'), (1, '#f4f8ff')], rim=.3)
    for x, y in m:                                                                              # its scales, catching the light
        u, v = P.local(x, y)
        if (round(u) + 2 * (round(v) // 2)) % 4 == 0 and round(v) % 2 == 0 and 17 < u < 37:
            sp.img.p[y][x] = blend(sp.img.p[y][x], '#ffffff', .35)
    sp.blob([P.shape("35,19 32,21.6 36,21")], F, FH, FL)                                                # pectoral fin
    sp.outline(OUT)
    for k in range(6):                                                                          # gill cover
        sp.img.put(*P.px(36.6 + (1 if 1 <= k <= 4 else 0), 15.2 + k), hx('#4a6aa0'))
    eye(sp, *P.px(39, 16.2), '#e8f0ff')
    sp.img.put(*P.px(42.6, 19), hx(OUT))                                                        # the hooked jaw
    for u, v in ((19, 16.4), (22, 19), (25, 15.4), (29, 19.6), (32, 16), (21, 21), (27, 17.6), (34, 19.4), (30, 14.6)):
        x, y = P.px(u, v)                                                                       # starlight glittering in its scales
        if (x, y) in m:
            sp.img.put(x, y, hx('#ffffff' if (u + v) % 2 else '#fff2b0'))
    sp.onto(s)
    for u, v in ((24, 16.6), (31, 18.4)):                                                       # two brighter stars on it
        sparkle(s, *P.px(u, v), hx('#ffffff'), hx('#c8d8ff'))
    for x, y in ((9, 27), (11, 25), (8, 23), (12, 22), (13, 28), (10, 20)):                     # drops falling off its tail, lit by the moon
        s.put(x, y, '#e8f0ff')
    for x in range(5, 17):                                                                      # rings where it left the water
        s.put(x, 30 + (1 if x in (5, 16) else 0), '#c8d4f0' if x % 2 else '#8aa0d0')
    for x, y in ((42, 3), (6, 5), (45, 18), (3, 14)):
        sparkle(s, x, y, hx('#ffffff'), hx('#6a80c0'))
    return s


# ---------------------------------------------------------------- Ember Trout
def ember_trout():
    s = scenes.water(53, 'under')
    s.bands([(0, '#0c0e22'), (6, '#10122a'), (12, '#161630'), (18, '#1e1a36'), (23, '#2a1e38')])  # a still night
    for x in range(48):                                                                         # hills on the far bank
        h = 3 + round(1.6 * math.sin(x * .19 + 1) + math.sin(x * .5))
        s.rect(x, 25 - h, x, 25, '#141024')
    scenes.halo(s, 26, 15, 17, '#2a1a30', ry=.75)                                               # the warm air round it
    scenes.halo(s, 26, 15, 12, '#3a1e2c', ry=.75)
    s.rect(0, 26, 47, 35, '#0e1228')                                                            # dark water under it
    streaks(s, 26, 27, 35, 8, 1.2, '#e8682a', '#7a3018', 53)                                    # its fire reflected
    for x in range(48):
        s.put(x, 26, '#2a2a48' if (x * 3) % 5 else '#8a4a2a')
    P = Pose(27, 15, -12, .01)
    sp = layer()
    FR, FY, FD = '#e8501e', '#ffc040', '#8a1e12'

    def flame(pts):
        fm = sp.blob([P.shape(pts)], FR, FY, FD)
        for x, y in fm:                                                                         # yellow at the tips, red at the root
            u, v = P.local(x, y)
            if (x, y - 2) not in fm and (x - 1, y - 1) not in fm or (u < 6 and (x - 2, y) not in fm):
                sp.img.p[y][x] = hx('#ffe07a')
        return fm
    flame("11,18.2 6,13.4 3.2,10 6.6,12 5.4,8 9,13.4 7.6,18.6 9,23.6 5.4,28.6 6.6,25 3.2,27 6,23.6 11,19.6")   # a tail of flame
    flame("21.6,12.4 20.6,7 23,8.6 23.6,4 26,7.6 27.6,5.4 29.4,11.8")                                      # dorsal fin, flickering back
    flame("14.6,22.4 13.6,26.6 16,25.4 17,27.6 19.6,23.4")
    flame("26.6,24 26.6,28 28.6,26.4 30,28.4 31.4,24.2")
    shape = "45,18 42,14.4 35,12 26,11.6 17,12.8 11.4,15.2 9.4,18 11.4,20.8 17,22.8 26,24.4 35,24 42,21.8 45,19.6"
    m = body(sp, [P.shape(shape)], [(.35, '#4e1c16'), (.75, '#5e2218'), (1, '#6e2a1a')], rim=0, dith=False)
    seeds = voronoi(53, 10, (10, 11, 44, 25))
    for x, y in m:                                                                              # cracks of fire all over its dark crust
        u, v = P.local(x, y)
        i, gap = cell(seeds, u, v)
        if gap < .45:
            sp.img.p[y][x] = hx('#ffd24a' if gap < .2 else '#ff8a2a')
        elif gap < 1.1:
            sp.img.p[y][x] = hx('#c03e18' if gap < .75 else '#8a2a16')
        elif (x, y - 1) not in m or (x - 1, y) not in m:
            sp.img.p[y][x] = hx('#a84a28')                                                      # its rim, a little lit
        elif (i * 3 + x + y) % 7 == 0:
            sp.img.p[y][x] = hx('#2a100e')                                                      # ash on the cooler plates
    flame("35,19.6 31,23.6 33,22.4 32.6,25 36,22.2")                                                       # pectoral fin
    sp.outline(OUT)
    for k in range(9):                                                                          # gill cover, a glowing seam
        sp.img.put(*P.px(36.6 + (1 if 2 <= k <= 6 else 0), 13.6 + k), hx('#ff8a2a' if k % 3 else '#ffd24a'))
    ex, ey = P.px(39.6, 15.4)
    sp.img.rect(ex - 1, ey - 1, ex + 2, ey + 2, hx('#ff8a2a'))                                  # a white-hot eye
    sp.img.rect(ex, ey, ex + 1, ey + 1, hx('#fff6c8'))
    sp.img.put(ex + 1, ey + 1, hx('#ffb020'))
    for k in range(6):
        sp.img.put(*P.px(40 + k, 19.4), hx('#ff8a2a' if k % 2 else '#ffd24a'))                  # the mouth
    for y in range(27, 36):                                                                     # what is under the water, dimmed
        for x in range(48):
            if sp.img.p[y][x][3]:
                sp.img.p[y][x] = blend(sp.img.p[y][x], '#0e1228', .5)
    sp.onto(s)
    for cx, cy, r in ((2, 24.6, 3), (14, 25, 2.6), (0, 20, 2), (16, 21.4, 1.8), (1, 16, 1.4)):
        for y in range(36):                                                                     # steam rising where it meets the water
            for x in range(48):
                d = math.hypot(x + .5 - cx, (y + .5 - cy) * 1.2)
                if d < r - .8 or (d < r and (x + y) % 2):
                    s.put(x, y, blend(s.p[y][x], '#d8d8e8', .5 if d < r - 1.5 else .3))
    for x in range(0, 16):                                                                      # the water boiling round its tail
        if (x * 3) % 4:
            s.put(x, 26, '#ffffff' if x % 3 else '#d8c8c8')
    for x, y in ((38, 5), (42, 9), (33, 3), (45, 4), (19, 4), (14, 8), (28, 2), (46, 13), (23, 1)):     # embers flying off
        s.put(x, y, '#ffb040' if (x + y) % 2 else '#ff6a20')
    for x, y in ((40, 2), (17, 2)):
        sparkle(s, x, y, hx('#fff6c8'), hx('#ff8a2a'))
    return s


# ------------------------------------------------------------- Mossback Pike
def mossback_pike():
    s = scenes.water(54, 'under')
    s.bands([(0, '#2a5a3a'), (7, '#22503a'), (14, '#1c4432'), (21, '#16382a'), (28, '#102c22')])  # a deep green pool in the woods
    for y in range(31):                                                                         # light coming down between the roots
        for x in range(48):
            t = x - 20 - y * .4
            if (0 < t < 3 or 9 < t < 11) and (x + y) % 2 == 0:
                s.put(x, y, blend(s.p[y][x], '#d8f0a0', .2 * (1 - y / 34)))
    for x in range(48):                                                                         # the muddy bottom
        for y in range(33 - int(1 + 1.4 * abs(math.sin(x * .37))), 36):
            s.put(x, y, '#1e2a16' if (x + y) % 4 else '#2a3a1e')
    R, RH, RL = '#4a3624', '#6a5034', '#2a1e14'
    for path in ("0,2,3 6,4,2.4 9,7,1.8 10,11,1.2 10.4,14,.8", "6,0,2.4 9,2,1.8 15,3,1.4 18,6,1 19,9,.7",       # roots of the tree above, reaching down
                 "48,1,3.4 44,3,2.6 41,6,2 40,10,1.4 41,13,.9", "36,0,2 34,2,1.4 32,4,1 31,7,.7", "48,8,2 46,11,1.4 47,15,.9"):
        paint(s, _tube(path), R, RH, RL)
    rnd = lcg(54)
    for _ in range(14):                                                                         # spores glowing in the water
        x, y = int(next(rnd) * 48), int(next(rnd) * 31)
        s.put(x, y, '#c8f080' if next(rnd) < .5 else '#e8ffb0')
    FN, FH, FL = '#8a5a2a', '#b07a40', '#523418'
    M, MH, ML = '#5aa02e', '#9ad450', '#2e6a1e'
    sp = layer()
    sp.blob(["6.4,20.6 0.6,13.4 2.6,20.8 0.6,28.2 6.4,22"], FN, FH, FL)                              # tail
    sp.blob(["15.6,17 12.6,11.6 8.6,12 7.4,18"], FN, FH, FL)                                        # dorsal and anal fins, far back
    sp.blob(["15.6,25 12.6,29.6 8.6,29 7.4,23.4"], FN, FH, FL)
    sp.blob(["28,25.8 28.6,29.6 32,26.2"], FN, FH, FL)
    for x, y, d in ((25, 15.6, 0), (30.6, 15.8, 1)):                                            # ferns sprouting from its back
        stem = _tube("%s,%s,.6 %s,%s,.55 %s,%s,.5" % (x, y, x - 1 + d * 2, y - 4.6, x - 2.6 + d * 4, y - 8.4))
        sp.blob(stem, '#3a8a2a')
        for k in range(1, 4):
            ly = y - k * 2.4
            lx = x - (k * .7 if not d else -k * .9)
            sp.blob([E(lx - 1.6, ly, 1.5, .8), E(lx + 1.6, ly - .6, 1.5, .8)], M, MH, ML)
    sp.blob([E(35.6, 13.6, 2.2, 1.4)], '#e0402a', '#ff7a5a', '#8a1e14')                         # a tiny mushroom, red, spotted white
    sp.blob(["35,14.6 36.4,14.6 36.4,16 35,16"], '#f0e8d0')
    shape = "47.8,21.4 44,18.8 38,16.8 28,15.8 17,16.2 9.4,17.8 5,19.8 5,22.4 9.4,24.2 17,26 28,26.8 38,26.2 44,24.2 47.8,22.6"
    m = body(sp, [shape], [(.3, '#34502a'), (.6, '#6a8040'), (1, '#dcd8a4')], rim=.22)
    for x, y in m:                                                                              # the pale bean-shaped spots of a pike
        if (x + (y // 2) * 2) % 5 == 0 and y % 2 == 0 and 19 <= y <= 23 and 9 < x < 38 and (x, y + 1) in m:
            sp.img.p[y][x] = hx('#c8d090')
            if (x + 1, y) in m:
                sp.img.p[y][x + 1] = hx('#b0bc7a')
    top, _ = cols(m)
    for x in range(11, 41):                                                                     # moss grown over its back, in patches
        h = 2 if math.sin(x * 1.1) + math.sin(x * .37) > .2 else 1 if math.sin(x * .9 + 2) > -.6 else 0
        for y in range(top[x] - h, top[x] + 2):
            c = (M, MH, ML, '#7ac03a')[(x * 3 + y * 5) % 4] if y < top[x] or (x + y) % 2 else '#4a8a2a'
            sp.img.p[y][x] = hx(c)
    for x, y in ((40, 18), (42, 19), (44, 19), (12, 19)):                                       # lichen on its old head
        if (x, y) in m:
            sp.img.p[y][x] = hx('#a8b890')
    sp.blob(["38,22.6 33.6,26.2 39,24.8"], FN, FH, FL)                                              # pectoral fin
    sp.outline(OUT)
    _creases(sp, '#2a4a1a')
    for x, y in ((35, 12), (37, 13), (34, 13)):
        sp.img.put(x, y, hx('#fff4e0'))
    gill(sp, 39, 18, 25, '#2a3e1a')
    eye(sp, 42, 19, '#f0c040', big=True)                                                       # an old, gold eye
    for x in range(38, 48):                                                                     # the long mouth, the duck's bill
        sp.img.put(x, 22, hx('#1e2a12'))
    for x in (40, 42, 44, 46):
        sp.img.put(x, 21, hx('#f0ecd0'))
    sp.onto(s)
    for x, y in ((45, 27), (44, 30), (46, 32)):                                                 # moss trailing from its chin
        s.put(x, y - 3, '#5aa02e')
    for x, y in ((21, 4), (38, 6), (14, 9)):
        sparkle(s, x, y, hx('#f0ffc0'), hx('#8ac84a'))
    bubbles(s, ((47, 15),))
    return s


# ---------------------------------------------------------------- Crystal Gar
def crystal_gar():
    s = scenes.water(55, 'under')
    s.bands([(0, '#140c2a'), (6, '#180f34'), (13, '#1a1440'), (20, '#16173e'), (27, '#101432')])  # a river in a cave
    for cx, cy, c, r in ((5, 32, '#2e2460', 11), (42, 31, '#1e3266', 12), (24, 36, '#24245a', 8)):
        scenes.halo(s, cx, cy, r, c)                                                            # the glow of the crystals
    for x0, h in ((3, 6), (9, 3), (16, 8), (24, 4), (31, 7), (38, 3), (44, 6)):                 # stalactites
        for y in range(h):
            w = max(0, (h - y) // 2)
            for x in range(x0 - w, x0 + w + 1):
                s.put(x, y, '#2e2648' if x <= x0 else '#201a34')
        s.put(x0, h, '#8ae8ff')                                                                 # light dripping off them
    for x in range(48):
        s.put(x, 0, '#2e2648')
    for x in range(48):                                                                         # the cave floor
        for y in range(34 - int(1 + 1.2 * abs(math.sin(x * .41))), 36):
            s.put(x, y, '#120e22')
    for x0, y0, hgt, c, ch in ((2, 34, 6, '#c070f0', '#f0c8ff'), (5, 34, 9, '#a050e0', '#e0b0ff'), (8, 34, 4, '#c070f0', '#f0c8ff'),
                               (39, 34, 7, '#40c8f0', '#c8f8ff'), (42, 34, 11, '#30a8e8', '#b8f0ff'), (45, 34, 6, '#40c8f0', '#c8f8ff'),
                               (23, 35, 4, '#8a7af0', '#d8d0ff'), (26, 35, 3, '#8a7af0', '#d8d0ff')):
        for i in range(hgt):                                                                    # crystals growing up from it
            w = 1 if i < hgt - 1 else 0
            for x in range(x0 - w, x0 + w + 1):
                s.put(x, y0 - i, ch if x < x0 else c if x == x0 else blend(c, '#1a1040', .4))
        s.put(x0, y0 - hgt, '#ffffff')
    sp = layer()
    C, CH, CL = '#5ab8f0', '#d0f6ff', '#2a68b8'
    sp.blob(["7,19 2.4,13.6 3,16.4 0.4,15 1.4,19.4 0.4,24 3,22.6 2.4,25.4 7,20.4"], C, CH, CL)          # a tail of shards
    sp.blob(["15,16 13.6,9.6 12,12.4 10,9 9.4,12.6 7.6,16.6"], C, CH, CL)                            # dorsal and anal fins, far back, in shards
    sp.blob(["15,22.4 13.6,28.6 12,26 10,29.4 9.4,26 7.6,21.4"], C, CH, CL)
    sp.blob(["24,23.2 23.6,27.6 27.6,23.4"], C, CH, CL)
    shape = "35,16.4 30,15 22,14.4 14,15 9,16.2 6,17.8 6,20.2 9,21.8 14,23 22,23.6 30,23 35,21.6 39,20.6 47.8,19.8 47.8,18.6 43,18 39,17.2"
    m = sp.mask([shape])
    top, bot = cols(m)
    seeds = voronoi(55, 14, (5, 13, 48, 25))
    ramp_ = ('#24509e', '#3474c8', '#4c96e2', '#78bcf2', '#b4e4fc')
    owner = {}
    for x, y in m:                                                                              # facets of clear blue crystal, lit from above
        i, gap = cell(seeds, x + .5, y + .5)
        owner[(x, y)] = i
        h = (y - top[x]) / max(1, bot[x] - top[x])
        k = max(0, min(4, round((i * 37 % 11) / 11 * 3 + (1 - h) * 2 - .6)))
        sp.img.p[y][x] = hx(ramp_[k])
    for (x, y), i in owner.items():                                                             # each facet's edges: lit at the top left, dark at the bottom right
        if owner.get((x - 1, y), i) != i or owner.get((x, y - 1), i) != i:
            sp.img.p[y][x] = hx('#e8fcff')
        elif owner.get((x + 1, y), i) != i or owner.get((x, y + 1), i) != i:
            sp.img.p[y][x] = hx('#1e3c88')
    sp.blob(["31,21 27,25 32,22.8"], C, CH, CL)                                                      # pectoral fin
    sp.outline('#0e1a4a')
    sp.img.rect(35, 17, 36, 18, hx('#ffffff'))                                                  # a bright eye
    sp.img.put(36, 18, hx('#3a2a9a'))
    for x in range(37, 48):                                                                     # the long jaws
        sp.img.put(x, 19, hx('#1a3a8a'))
    for x in range(38, 48, 2):
        sp.img.put(x, 18, hx('#ffffff'))
    for x, y, c in ((19, 16, '#ff8aa0'), (20, 16, '#ffe07a'), (21, 16, '#9af08a'), (22, 16, '#8ae8ff'), (23, 16, '#b08aff')):
        sp.img.put(x, y, hx(c))                                                                 # light split into colours inside it
    sp.onto(s)
    for (x1, y1), c in (((14, 2), '#ff7a9a'), ((17, 1), '#ffe07a'), ((20, 1), '#8af08a'), ((23, 2), '#7ae0ff'), ((26, 3), '#b08aff')):
        x0, y0 = 21, 15                                                                         # a fan of coloured light thrown off it
        for i in range(2, 13):
            x, y = round(x0 + (x1 - x0) * i / 12), round(y0 + (y1 - y0) * i / 12)
            s.put(x, y, blend(s.p[y][x], c, .6 - i * .03))
    for x, y in ((21, 15), (33, 21), (10, 18)):
        sparkle(s, x, y, hx('#ffffff'), hx('#8ae8ff'))
    return s


IDS = ['steelhead', 'huchen', 'nile_perch', 'peacock_bass', 'golden_dorado',
       'wels_catfish', 'giant_snakehead', 'mekong_catfish', 'piraiba', 'river_stingray']
EPIC = ['rapids_serpent', 'moonlit_salmon', 'ember_trout', 'mossback_pike', 'crystal_gar']
CARDS = {'steelhead': steelhead, 'huchen': huchen, 'nile_perch': nile_perch, 'peacock_bass': peacock_bass,
         'golden_dorado': golden_dorado, 'wels_catfish': wels_catfish, 'giant_snakehead': giant_snakehead,
         'mekong_catfish': mekong_catfish, 'piraiba': piraiba, 'river_stingray': river_stingray,
         'rapids_serpent': rapids_serpent, 'moonlit_salmon': moonlit_salmon, 'ember_trout': ember_trout,
         'mossback_pike': mossback_pike, 'crystal_gar': crystal_gar}
