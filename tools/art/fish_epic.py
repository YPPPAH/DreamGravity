"""The Epic fish: fish of fantasy, caught at the Lake (js/data/cards.js). Drafted with tools/art/draft.mjs
on 2026-12-07 as water pictures, so they are drawn with the names of creatures_water.py (its helpers,
scenes, Sprite), and kept as drafted.
"""
import math  # noqa: F401 (the drawings use it)

import creatures_water as _water

globals().update({k: v for k, v in vars(_water).items() if not k.startswith('__') and k != 'CARDS'})

def starlight_koi():
    s = scenes.water(11, 'under')
    s.bands([(0, '#0e1a3a'), (7, '#0c1734'), (14, '#0a132c'), (21, '#081024'), (28, '#060c1c')])   # night pond
    scenes.halo(s, 22, 18, 21, '#0f1d42', ry=.7)                                                     # its faint glow in the water
    for x, y, n in ((3, 31, 4), (36, 31, 5), (16, 33, 3), (43, 25, 3), (2, 12, 3), (44, 9, 3)):       # ripples
        s.rect(x, y, x + n, y, '#1a2c5a')
    for cx, cy, rx in ((7, .8, 7), (27, 0, 5), (42, 1.2, 6)):                                         # lily pads at the top edge
        scenes.ell(s, cx, cy, rx, rx * .42, '#173e32')
        scenes.ell(s, cx - .6, cy - .5, rx * .7, rx * .22, '#22583e')
        s.put(int(cx), int(cy) + 1, '#0e2a22')
    s.dots(((44, 3), (43, 4), (45, 4)), '#f4d8f0')                                                    # a pale night lily
    s.put(44, 4, '#ffe9a0')
    for x, y in ((3, 20), (11, 30), (45, 15), (38, 33), (22, 34), (30, 6), (46, 29), (6, 6)):         # reflected stars
        s.put(x, y, '#c8d8ff')
    for x, y in ((40, 8), (5, 33)):
        s.put(x, y, '#ffffff')
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            s.put(x + dx, y + dy, '#5a6ea8')

    N, NH, NL = '#203c96', '#4e74d4', '#121f5a'
    fins = ["11,16.5 8,13 4.5,9 1,6.5 0.4,10 2,14.6 3.6,18 1.4,22.4 0.4,27.6 3.4,26.6 6.4,23.6 9,20.6 11,19.6",   # veil tail
            "30,12.6 27,8.6 22,5.6 16,4.4 12,5.4 15,7.6 18,10.4 19,12.6",                                       # dorsal veil
            "34,21.5 31,25 27.6,29.4 27,32.4 30.4,32.6 33.6,30 35.6,26.6 37,22.6",                              # pectoral fan
            "21,22.6 17,24.6 13.2,27.6 15.6,28.4 19.6,26.8 23.4,23.6"]                                          # trailing pelvic
    body = _tube("9,18,1.8 13,17.6,3.6 19,17.2,6 26,17.4,6.6 32,18,6.2 36.5,18.6,5.4 40,19.2,4 41.6,19.4,2.6")

    fs = Sprite(48, 36, 0, 0, 1)                                                       # fins on their own layer
    fm = fs.mask(fins)
    bm = fs.mask(body)
    dist = {p: 0 for p in bm}
    frontier = list(bm)
    for d in range(1, 30):                                                             # how far each fin pixel is from the body
        nxt = []
        for x, y in frontier:
            for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                q = (x + dx, y + dy)
                if q in fm and q not in dist:
                    dist[q] = d
                    nxt.append(q)
        frontier = nxt
        if not frontier:
            break
    ramp_ = ((1.5, '#3a5cbc'), (3.5, '#5580d4'), (5.5, '#80a8ea'), (7.5, '#b8d4fa'), (9.5, '#e4f0ff'), (99, '#fff0bc'))
    for (x, y) in fm:                                                                  # veils fade into light at the tips
        k = dist.get((x, y), 12) + (.9 if (x + y) % 2 else 0)
        fs.img.p[y][x] = hx(next(c for lim, c in ramp_ if k < lim))
    for (x0, y0), (x1, y1) in (((10, 17), (1, 8)), ((10, 18), (2, 15)), ((10, 19), (1, 26)), ((10, 19), (4, 22)),
                               ((26, 11), (19, 5)), ((22, 11), (15, 5)), ((29, 12), (24, 7)),
                               ((34, 23), (28, 31)), ((35, 23), (32, 31)), ((21, 23), (15, 27))):   # fin rays
        for i in range(21):
            t = i / 20
            p = (round(x0 + (x1 - x0) * t), round(y0 + (y1 - y0) * t))
            if p in fm and p not in bm and 2 <= dist.get(p, 0) <= 6:
                fs.img.p[p[1]][p[0]] = hx('#3456b4')
    fs.outline(OUT)
    light = (hx('#fff0bc'), hx('#e4f0ff'))
    for y, row in enumerate(fs.img.p):                                                 # soft edge where the veils glow
        for x, q in enumerate(row):
            if q == hx(OUT) and any(fs.img.get(x + i, y + j) in light for i, j in ((1, 0), (-1, 0), (0, 1), (0, -1))):
                row[x] = hx('#34508e')

    sp = Sprite(48, 36, 0, 0, 1)
    sp.blob(body, N, NH, NL, hd=2, ld=2)                                               # night-blue body
    for x, y in bm:                                                                    # scale texture
        if all((x + i, y + j) in bm for i, j in ((2, 0), (-2, 0), (0, 2), (0, -2))):
            if y % 3 == 0 and (x + (y // 3) * 2) % 4 == 0:
                sp.img.p[y][x] = hx('#2a4aa8')
    sp.outline(OUT)
    for y, row in enumerate(sp.img.p):                                                 # body laid over the fins, soft crease
        for x, q in enumerate(row):
            if not q[3]:
                continue
            under = fs.img.get(x, y)
            if q == hx(OUT) and under[3] and under != hx(OUT):
                fs.img.p[y][x] = hx('#16245e')
            else:
                fs.img.p[y][x] = q
    img = fs.img
    for x, y in ((16, 16), (20, 13), (23, 20), (27, 15), (30, 20), (19, 20), (25, 12), (33, 14), (13, 18), (28, 18), (35, 21), (16, 19)):
        if (x, y) in bm:                                                               # star spots
            img.p[y][x] = hx('#fff6d0' if (x + y) % 3 else '#ffd66a')
    for x, y in ((23, 16), (29, 13)):                                                  # two brighter stars
        img.p[y][x] = hx('#ffffff')
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            img.p[y + dy][x + dx] = hx('#9ec0ff')
    for y in range(14, 24):                                                            # gill line
        img.put(34 + (1 if 16 <= y <= 21 else 0), y, hx(NL))
    for x, y in ((37, 15), (38, 15), (36, 16), (39, 16), (36, 17), (39, 17), (37, 18), (38, 18)):
        img.put(x, y, hx('#6fb4f0'))                                                   # glow ring round the eye
    img.rect(37, 16, 38, 17, hx('#cff8ff'))                                            # pale glowing eye
    img.put(37, 16, hx('#ffffff'))
    img.put(38, 17, hx('#5a9ae6'))
    img.put(43, 19, hx('#0e1638'))                                                     # mouth
    img.put(42, 20, hx('#0e1638'))
    img.line(42, 21, 44, 23, hx('#9ab8f0'))                                            # barbel
    fs.onto(s)
    for x, y in ((1, 5), (0, 30), (13, 3), (25, 34), (3, 24)):                         # motes of light off the fin tips
        s.put(x, y, '#fff0bc')
    return s


def glacier_pike():
    s = scenes.water(3, 'under')
    s.bands([(0, '#3a78b0'), (7, '#2c629a'), (13, '#224f84'), (19, '#1a3f6e'), (25, '#132f58'), (31, '#0c2244')])
    for y in range(34):                                                                                # light through the ice
        for x in range(48):
            if (x + y * .6 + 5) % 12 < 3 and (x + y) % 2 == 0:
                s.put(x, y, blend(s.p[y][x], '#bfe8ff', .22 * (1 - y / 38)))
    scenes.poly(s, [(0, 0), (48, 0), (48, 5.4), (40, 4.6), (32, 6.2), (24, 5.2), (16, 6.4), (8, 5), (0, 5.8)], '#8cc4e2')
    scenes.poly(s, [(0, 0), (48, 0), (48, 3.4), (38, 3), (28, 4.2), (18, 3.6), (10, 4.4), (0, 3.6)], '#e2f4fd')
    for x0, y0, x1, y1 in ((5, 0, 8, 3), (8, 3, 11, 2), (26, 1, 29, 3), (38, 0, 36, 2), (36, 2, 40, 3)):
        s.line(x0, y0, x1, y1, '#a8d4ec')                                                              # cracks in the ice
    for x in range(48):
        if x % 3 == 0:
            s.put(x, 0, '#ffffff')
    for x in range(48):                                                                                # dark lake bed
        for y in range(35 - int(1 + 1.8 * abs(math.sin(x * .43 + 1))), 36):
            s.put(x, y, '#081a36')
    for x, y in ((20, 7), (21, 8), (44, 8), (6, 9), (3, 30), (45, 31), (27, 32)):                       # bubbles under the ice
        s.put(x, y, '#d8f6ff')

    sp = Sprite(48, 36, 0, 0, 1)
    B, BH, BL = '#a8daf0', '#e8f8ff', '#6aa8d0'
    F, FH, FL = '#cfeeff', '#ffffff', '#7ab8dc'
    sp.blob(["29.6,13 32.4,5.6 34,9.4 36.4,6.2 37.2,10.6 39.6,8.6 39.4,14.4"], F, FH, FL)             # shard dorsal fin
    sp.blob(["29.6,24.4 31.6,30.6 33.6,27.4 36,31 37,26.6 39.4,28.4 39.4,22"], F, FH, FL)             # shard anal fin
    sp.blob(["40,17 46.8,8.6 45.4,14.6 47.8,16.6 47.8,20.4 45.4,22.4 47,29.4 40,21"], F, FH, FL)      # forked tail of shards
    sp.blob(["21,24.6 19.6,30.6 22.4,28.4 24.6,31 25.8,25"], F, FH, FL)                                # pelvic fin
    body = ("0.6,18.4 5,16.8 10,15 15.6,13.2 22,12.2 32,12.6 38,14.4 41.6,16.8 41.6,19.6 38,22.4 30,24.6 20,25.4 "
            "12,24.4 7,22.8 3,21.6 0.6,20.8")
    m = sp.blob([body], B, BH, BL, hd=2)
    for x, y in m:                                                                                     # deeper blue back, frosted belly
        if (x, y + 1) not in m or (x, y + 2) not in m:
            sp.img.p[y][x] = hx('#f2fbff')
        elif (x, y + 3) not in m:
            sp.img.p[y][x] = hx('#d0eefa')
        elif x > 12 and (x, y - 2) in m and (x, y - 5) not in m:
            sp.img.p[y][x] = hx('#86bfe2' if (x, y - 4) in m else '#9ccfec')
    for x, y in m:                                                                                     # light crystal facets
        if 20 <= y <= 23 and (x - y) in (3, 4, 13, 14) and sp.img.p[y][x] == hx(B):
            sp.img.p[y][x] = hx('#c8ecfa')
    sp.blob(["12.4,21.6 10,28.6 12.8,26.6 14.8,29.4 16.6,22.4"], F, FH, FL)                           # pectoral fin
    sp.blob(["0.6,19.2 12,19.2 12,21 5,21 0.6,20.4"], '#12304e')                                      # open jaw
    sp.outline(OUT)
    for x0, y0, x1, y1 in ((34, 12, 33, 7), (36, 13, 36, 8), (38, 13, 39, 10), (33, 25, 32, 29),
                           (36, 24, 36, 29), (42, 17, 45, 11), (42, 20, 45, 27), (43, 18, 46, 18),
                           (13, 23, 12, 27), (15, 23, 14, 28), (22, 26, 21, 29), (24, 26, 24, 29)):
        sp.img.line(x0, y0, x1, y1, hx(FL))                                                            # fin rays
    for x in range(17, 40, 2):                                                                         # lateral line
        sp.img.put(x, 19, hx('#7ab8dc'))
    for pts in (((18, 14), (20, 16), (19, 18)), ((27, 20), (29, 18), (32, 19)), ((23, 21), (25, 23))):
        for a, b in zip(pts, pts[1:]):                                                                 # a few frost cracks
            sp.img.line(a[0], a[1], b[0], b[1], hx('#ffffff'))
    for y in range(14, 23):                                                                            # gill cover
        sp.img.put(14 + (1 if 16 <= y <= 20 else 0), y, hx(BL))
    for x in (3, 6, 9):                                                                                # needle teeth, upper jaw
        sp.img.put(x, 19, hx('#ffffff'))
    for x in (5, 8, 11):                                                                               # lower jaw
        sp.img.put(x, 20, hx('#ffffff'))
    sp.img.rect(8, 15, 10, 17, hx('#3ff0ff'))                                                          # cold cyan eye
    sp.img.rect(9, 16, 10, 17, hx('#0a2a40'))
    sp.img.put(8, 15, hx('#ffffff'))
    sp.img.put(2, 18, hx('#5a90c0'))                                                                   # nostril at the bill tip
    for x, y in ((22, 13), (31, 13), (5, 17)):                                                         # glints
        sp.img.put(x, y, hx('#ffffff'))
    sp.onto(s, 0, 0)
    return s


def storm_eel():
    s = scenes.water(11, 'under')
    s.bands([(0, '#3a4c78'), (3, '#24345a'), (8, '#1b2848'), (15, '#15203c'), (22, '#101830'), (29, '#0b1124')])  # dark stormy sea
    scenes.halo(s, 30, 0, 17, '#22325a')                                                              # the flash lighting the water
    scenes.halo(s, 30, 0, 11, '#334a7c')
    scenes.halo(s, 30, 0, 6, '#5a74ac')
    for y in range(5, 32):                                                                             # faint shafts from the flash
        for x in range(48):
            t = (x + .5 - 30) / (y + 6)
            if any(a <= t <= b for a, b in ((-.9, -.75), (-.35, -.25), (.2, .32), (.7, .85))) and (x + y) % 2 == 0:
                s.put(x, y, blend(s.p[y][x], '#8fb0e8', .3 * (1 - y / 34)))
    for x in range(48):                                                                                # the surface seen from below
        y = 3 + round(math.sin(x * .5) * .8)
        near = abs(x - 30) < 9
        s.put(x, y, '#e8f2ff' if near and (x % 3) else '#7f98c8' if not near else '#b8ccf0')
        if (x * 5) % 7 < 2:
            s.put(x, y + 1, '#2c3e68')
    for x, y in ((31, 0), (30, 1), (29, 2), (30, 2), (31, 3)):                                         # the bolt striking the surface
        s.put(x, y, '#fff6c0')
    for x in range(48):                                                                                # black rocks on the floor
        for y in range(35 - int(1.2 + 1.8 * abs(math.sin(x * .43 + 2))), 36):
            s.put(x, y, '#070b1a')
    for x, y in ((3, 30), (44, 31), (12, 33), (40, 6), (6, 5), (20, 31)):
        s.put(x, y, '#5f78a8')

    sp = Sprite(48, 36, 0, 0, 1)
    B, BH, BL = '#4f4a70', '#7a74a4', '#2c2846'
    BEL = '#8a84ac'
    Y = '#ffe65a'
    path = "3,21,1 6,17,2 9.6,12.4,2.9 13,10.6,3.3 17,13,3.5 21,19,3.6 25,24.6,3.6 30,26.4,3.6 34.6,23.4,3.5 36.6,18.6,3.4 37.6,15,3.3"
    body = _tube(path)
    sp.blob(["4.6,20 1.4,14.6 0.2,19 0.4,25.6 3.6,23.6"], '#3c3860', BH, BL)                        # pointed tail fin
    sp.blob(["35,10.6 33.4,5.6 36.2,8 37.4,4.6 38.8,8 41,6.4 40.6,10.4"], '#6a62a0', '#a49cd8', BL)  # spiky crest
    m = sp.blob(body, B, BH, BL, hd=1, ld=2)                                                           # the long coiled body
    for x, y in m:                                                                                     # paler belly
        if (x, y + 1) in m and (x, y + 2) not in m and x > 4:
            sp.img.p[y][x] = hx(BEL)
    sp.blob([E(38.6, 14.2, 4.8, 4.2)], B, BH, BL, hd=2)                                                # big head
    sp.blob(["37,9.6 42,9.4 46.6,11 47.6,12.6 42,13.4 37,14"], B, BH, BL)                             # upper jaw
    sp.blob(["37,16.8 42,17.2 46.4,20.2 45.8,21.6 40.6,21 36.6,19.2"], B, BH, BL)                     # lower jaw
    mouth = "40.6,15.2 47.8,13 47.8,13.6 46,19.8 42,17.6"
    sp.poly(mouth, '#7a1830')                                                                          # the open mouth
    mm = sp.mask([mouth])
    sp.outline(OUT)

    tmp = Sprite(48, 36, 0, 0, 1)                                                                      # lightning along the back
    pts = []
    for i in range(0, len(body) - 1, 2):
        _, cx, cy, r, _ = body[i]
        _, nx_, ny_, _, _ = body[min(i + 1, len(body) - 1)]
        dx, dy = nx_ - cx, ny_ - cy
        L = math.hypot(dx, dy) or 1
        nx, ny = dy / L, -dx / L
        k = r * (.55 if (i // 2) % 2 else .1)
        pts.append((cx + nx * k, cy + ny * k))
    for (x0, y0), (x1, y1) in zip(pts[1:], pts[2:]):
        tmp.img.line(round(x0), round(y0), round(x1), round(y1), hx(Y))
    for x0, y0 in pts[1::2]:
        tmp.img.put(round(x0), round(y0), hx('#ffffff'))
    for y, row in enumerate(tmp.img.p):
        for x, q in enumerate(row):
            if q[3] and (x, y) in m and sp.img.p[y][x] != hx(OUT):
                sp.img.p[y][x] = q

    for x, y in mm:                                                                                    # dark throat at the hinge
        if x <= 42:
            sp.img.p[y][x] = hx('#3a0818')
    for x in range(42, 48):                                                                            # rows of fangs on both jaws
        ys = sorted(y for xx, y in mm if xx == x)
        if not ys:
            continue
        if x % 2 == 1:
            sp.img.put(x, ys[0], hx('#ffffff'))
        elif len(ys) > 1:
            sp.img.put(x, ys[-1], hx('#f0eaff'))
    sp.img.rect(36, 11, 39, 12, hx(Y))                                                                 # wide glowing eye
    sp.img.put(38, 11, hx('#12090c'))
    sp.img.put(38, 12, hx('#12090c'))
    sp.img.put(36, 11, hx('#ffffff'))
    for x, y in ((34, 15), (35, 14), (36, 15)):                                                        # charge on the head
        if sp.img.get(x, y)[3] and sp.img.get(x, y) != hx(OUT):
            sp.img.put(x, y, hx(Y))
    for x, y in ((36, 7), (39, 6)):                                                                    # charged crest tips
        sp.img.put(x, y, hx(Y))
    for x, y in ((1, 16), (1, 23)):
        sp.img.put(x, y, hx(Y))
    sp.onto(s)

    for zig in (((5, 11), (6, 10), (7, 11), (8, 10)), ((22, 9), (23, 8), (23, 7), (24, 6)),           # crackling sparks off the body
                ((15, 27), (16, 28), (15, 29), (16, 30)), ((40, 25), (41, 26), (42, 25), (43, 26)),
                ((28, 32), (29, 31), (30, 32))):
        for i, (x, y) in enumerate(zig):
            s.put(x, y, '#ffffff' if i == 1 else '#ffe65a')
    for x, y in ((10, 20), (27, 17), (33, 31)):
        s.put(x, y, '#fff2a0')
    return s


def abyss_angler():
    s = scenes.water(12, 'under')
    s.bands([(0, '#070c1e'), (8, '#050a1a'), (16, '#040715'), (24, '#030511'), (30, '#02040c')])   # the black abyss
    LX, LY = 40.5, 5.5
    for r, c in ((16, '#08182a'), (11.5, '#0b2234'), (8, '#103244'), (5.4, '#1a4a5a'), (3.8, '#2a6c78')):
        scenes.halo(s, LX, LY, r, c)                                                               # the lure's teal glow
    for x, y, c in ((4, 5, '#1f4a6a'), (9, 32, '#1a3a5a'), (45, 27, '#3fd8d0'), (2, 21, '#1a3a5a'),
                    (46, 18, '#2f6a8a'), (15, 1, '#1a3a5a'), (31, 34, '#3fd8d0'), (21, 34, '#1a3a5a')):
        s.put(x, y, c)                                                                             # faint drifting specks

    sp = Sprite(48, 36, 0, 0, 1)
    K, KH, KL = '#28325a', '#40507e', '#151b36'
    LIT, LIT2 = '#5aa2ac', '#3a7486'
    DK = '#1f2848'
    F, FH, FL = '#24425e', '#3f6c8a', '#132636'
    sp.blob(["10,18 3,11 1,13.6 3.4,19.6 1,26 3.4,28.6 10,23"], F, FH, FL)                         # tail fin
    sp.blob(["12.6,11 9,4.6 12,6 14.4,3.6 16,7 18.4,5.4 19,9"], F, FH, FL)                         # spiky dorsal fin
    sp.blob(["16,28.6 13.6,33 18,32.4 21,29.6"], F, FH, FL)                                        # ventral fin
    sp.blob(_tube("37,27,.8 38,30,.7 37.4,32.6,.6"), '#2a8a92', '#5fc8c8', '#1a5a62')             # glowing chin barbel
    body = [E(21, 19.5, 12, 10.5), "27,9.5 34,10.6 38.4,12.6 37.4,15 30,16.6",
            "25,24 34,19.6 42,16.6 43.4,19 41,24.6 34,29.4 24,30.6"]
    m = sp.blob(body, K, KH, KL, hd=2, ld=2)                                                       # round body, huge jutting jaw
    for x, y in m:                                                                                 # lit by the lure, dark below
        d = math.hypot(x + .5 - LX, y + .5 - LY) + (1.6 if (x + y) % 2 else 0)
        c = sp.img.p[y][x]
        if d < 13:
            sp.img.p[y][x] = hx(LIT)
        elif d < 17.5:
            sp.img.p[y][x] = hx(LIT2)
        elif d < 22 and c != hx(KL):
            sp.img.p[y][x] = hx(KH)
        elif d > 28 and c != hx(KL):
            sp.img.p[y][x] = hx(DK)
    for x, y in m:                                                                                 # faint teal rim along the back
        if (x, y - 1) not in m and 12 <= x <= 30 and sp.img.p[y][x] not in (hx(LIT), hx(LIT2)):
            sp.img.p[y][x] = hx('#4f8a9e')
    sp.blob(["38,14.6 31,16.8 29,19.6 31,22.8 42.4,18.8 42.6,16.6"], '#3a0f2a', None, '#1e0716')  # gaping mouth
    sp.blob(["22,19 16.4,23.4 18,26.4 23,23"], F, FH, FL)                                          # pectoral fin
    sp.blob(_tube("25.5,9.5,.8 27,4.6,.75 30,2.2,.7 34,1.4,.65 37.4,3,.6"), '#7fc8cc')             # the stalk
    sp.disc(LX, LY, 3.0, '#2fb8b0')                                                                # the lure: teal rim ...
    sp.disc(LX - .2, LY - .2, 2.4, '#9ff5ea')                                                      # ... pale bulb
    sp.outline(OUT)
    sp.disc(LX - .3, LY - .3, 1.4, '#ffffff')                                                      # ... white-hot core
    for i, x in enumerate((32, 34, 36, 38)):                                                       # needle teeth, upper jaw
        y0 = int(14.6 + (38 - x) * 2.2 / 7)
        for k in range(2 + (i % 2)):
            sp.img.put(x, y0 + k, hx('#eef8ff'))
    for i, x in enumerate((33, 35, 37, 39, 41)):                                                   # lower jaw
        y0 = int(22.8 - (x - 31) * 4 / 11.4)
        for k in range(1, 3 + (i % 2 == 0)):
            sp.img.put(x, y0 - k, hx('#eef8ff'))
    sp.disc(29.5, 12.5, 1.7, '#bff4f0')                                                            # small glowing eye
    sp.img.rect(29, 12, 30, 13, hx('#06101a'))
    sp.img.put(29, 12, hx('#ffffff'))
    spots = ((9, 23), (12, 25), (15, 27), (19, 28), (23, 28), (27, 27), (12, 15), (15, 13), (19, 12))
    for i, (x, y) in enumerate(spots):                                                             # rows of glowing spots
        sp.img.put(x, y, hx('#9ff8ee' if i % 2 == 0 else '#3fd0d0'))
    for x, y in ((15, 27), (23, 28)):
        for dx, dy in ((1, 0), (-1, 0)):
            if sp.img.get(x + dx, y + dy)[3] and sp.img.get(x + dx, y + dy) != hx(OUT):
                sp.img.put(x + dx, y + dy, hx('#2a8a92'))
    sp.img.put(37, 33, hx('#9ff8ee'))                                                              # barbel's glowing tip
    for x, y in ((9, 4), (14, 3), (18, 5)):                                                        # glowing tips on the dorsal spines
        sp.img.put(x, y, hx('#7ff0e6'))
    for x, y in ((15, 17), (11, 20), (24, 25), (20, 15)):                                          # rough skin
        if sp.img.get(x, y) in (hx(K), hx(KH), hx(DK)):
            sp.img.put(x, y, hx(KL))
    sp.onto(s, 0, 0)
    return s


def sunscale_dragonfish():
    s = scenes.water(3, 'under')
    s.bands([(0, '#9ae0f2'), (6, '#80d2ec'), (12, '#68c0e2'), (18, '#54acd6'), (24, '#4698ca'), (30, '#3c8abe')])  # bright shallows
    for y in range(31):                                                                                # sun rays fanning down
        for x in range(48):
            t = (x + .5 - 30) / (y + 12)
            d = min((min(t - a, b - t) for a, b in ((-1.6, -1.3), (-.95, -.75), (-.45, -.2), (.1, .25), (.5, .7)) if a <= t <= b), default=-1)
            if d > .03 or (d >= 0 and (x + y) % 2 == 0):
                s.put(x, y, blend(s.p[y][x], '#fff6c8', .4 * (1 - y / 40)))
    s.rect(0, 31, 47, 35, '#e8d8a8')                                                                   # sunny sand
    for x in range(48):
        s.put(x, 31, '#f6ecc4' if (x * 3) % 5 else '#e8d8a8')
        if (x * 7) % 11 == 0:
            s.put(x, 33, '#c8b47e')
    for branches, c, cl in ((("8,35 8,30 6,27 6,25", "8,31 11,28 11,25", "6,27 4,26", "11,28 13,27"), '#ff7fa8', '#c84a78'),
                            (("43,35 43,30 41,28 41,26", "43,31 45,29 45,26", "45,29 47,28"), '#b878e0', '#7a48a8')):
        for b in branches:                                                                             # branching corals
            p = _pts(b)
            for a, q in zip(p, p[1:]):
                s.line(a[0] + 1, a[1], q[0] + 1, q[1], cl)
                s.line(a[0], a[1], q[0], q[1], c)
            s.put(int(p[-1][0]), int(p[-1][1]), '#ffffff')
    scenes.ell(s, 24, 34, 4, 2.2, '#d0703a')                                                           # brain coral
    scenes.ell(s, 23.5, 33.5, 3, 1.3, '#f09a5a')
    for x, y in ((22, 33), (25, 34), (24, 32)):
        s.put(x, y, '#a84a2a')

    def spline(path, n=8):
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

    sp = Sprite(48, 36, 0, 0, 1)
    T_, TH, TL = '#1fb8a8', '#72ead2', '#126c78'
    G, GH, GL = '#f2b63a', '#ffe486', '#b8741e'
    F, FH, FL = '#ee5a2a', '#ffb84a', '#a42a22'

    spine = spline("7,17.4,1.9 11,20.4,2.4 16,22.2,2.9 21.6,20.6,3.1 27,16.8,3.2 32,15.2,3.1 36.5,16.4,3")
    sp.blob(["9,16 4.4,9.8 2,10.4 3.4,16.6 2,22.8 4.4,24.6 9,19"], F, FH, FL)                          # fan tail
    top, bot = [], []
    for x, y, r in spine:
        if 9 <= x <= 35:                                                                               # swept-back scalloped crest
            env = .55 + .45 * math.sin(math.pi * (x - 9) / 26)
            h = 1.2 + 3.4 * (1 - ((x - 9) / 4.2) % 1)
            top.append((x, y - r - h * env + .6))
        if 11 <= x <= 26:                                                                              # belly frill
            h = .8 + 2.2 * (1 - ((x - 11) / 4) % 1)
            bot.append((x, y + r + h - .4))
    sp.blob([top + [(x, y) for x, y, r in reversed(spine) if 9 <= x <= 35]], F, FH, FL)
    sp.blob([bot + [(x, y) for x, y, r in reversed(spine) if 11 <= x <= 26]], F, FH, FL)
    m = sp.blob([E(x, y, r) for x, y, r in spine], T_, TH, TL, hd=2)                                   # slender serpent body
    for x, y in m:                                                                                     # thin gold belly, scale texture
        k = next((k for k in range(1, 3) if (x, y + k) not in m), 3)
        if x >= 9 and k <= 2:
            sp.img.p[y][x] = hx(GL if k == 1 else G)
        elif sp.img.p[y][x] == hx(T_):
            if y % 2 == 0 and (x + 2 * ((y // 2) % 2)) % 4 == 0:
                sp.img.p[y][x] = hx('#4fd8c0')
            elif (x + y * 3) % 11 == 0 and (x, y + 3) not in m:
                sp.img.p[y][x] = hx(GH)
    sp.blob(["38.8,13.4 33.6,7.6 31.4,7.4 34.6,12.4 36.4,14.8", "41,13.2 40.4,8.6 38.8,8.8 39,13.8"], G, GH, GL)  # golden horns
    sp.blob([E(39.4, 16.8, 4.4, 3.6), "41,14.6 45.6,15.8 46.6,18 45.4,19.8 41,20.4"], T_, TH, TL, hd=2)  # dragon head
    sp.blob([E(40.4, 19.2, 2.6, 1.2)], G, GH, GL)                                                      # gold cheek
    sp.blob(["34.4,18 30.6,21.6 28.6,24.2 30.6,24 34,21.6 36,19"], F, FH, FL)                          # pectoral fin
    sp.outline(OUT)
    _creases(sp, '#0e4a56')
    for a, b in (((7, 16), (4, 11)), ((7, 17), (3, 17)), ((7, 18), (4, 23))):                          # tail rays
        sp.img.line(a[0], a[1], b[0], b[1], hx(FL))
    for x, y in ((39, 15), (39, 16), (42, 15), (42, 16), (40, 14), (41, 14), (40, 17), (41, 17)):     # golden eye ring
        sp.img.put(x, y, hx('#ffd24a'))
    sp.img.rect(40, 15, 41, 16, hx('#12090c'))
    sp.img.put(40, 15, hx('#ffffff'))
    sp.img.line(46, 18, 43, 19, hx(TL))                                                                # mouth
    sp.img.put(45, 16, hx(TL))                                                                         # nostril
    for pts in ([(46, 19), (47, 22), (46, 25), (44, 26), (43, 25)], [(44, 21), (42, 24), (39, 26), (36, 27), (34, 26)]):
        for a, b in zip(pts, pts[1:]):                                                                 # long pale-gold whiskers
            sp.img.line(a[0], a[1], b[0], b[1], hx('#fff2a8'))
    sp.onto(s)
    for bx, by in ((44, 6), (46, 3), (20, 4)):                                                         # bubbles
        s.put(bx, by, '#ffffff')
    return s


CARDS = {'starlight_koi': starlight_koi, 'glacier_pike': glacier_pike, 'storm_eel': storm_eel, 'abyss_angler': abyss_angler, 'sunscale_dragonfish': sunscale_dragonfish}
