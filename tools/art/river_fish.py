"""Fish caught at the River (none of them live in the Lake): the smaller ones, by rarity:
    common    Dace, Gudgeon, Bleak, Stone Loach, Ruffe
    basic     Chub, Grayling, Barbel, Brook Trout, Nase
    uncommon  Brown Trout, Ide, Burbot, Asp, Walleye
(the bigger ones are in river_fish_big.py).

Real river fish, each in water of its own: a quick, clear stream over gravel for the dace, a sunlit sandy
shallow for the gudgeon, the bright surface for the bleak, a pebble bed for the stone loach, a slow, murky
margin for the ruffe, the roots of a willow on a bend for the chub, a cold clear grayling stream, a fast gravel
run for the barbel, a shaded mountain brook for the brook trout, algae-furred stones for the nase to scrape;
then a chalk stream with water crowfoot for the brown trout, a lowland river in the evening for the ide, a
pool under the winter ice for the burbot, the surface broken by the asp's strike, and a dim, turbid river at
dusk for the walleye. The rarer, the bigger the fish and the grander its water.
Drawn like the Lake's fish, with fish.py's own helpers: a Sprite per fish, shaded from the upper left and
outlined, put on a backdrop from scenes.py. What is painted straight onto the backdrop (stones, weed, roots,
barbels) stays out of the card's silhouette.
"""
import math

import scenes
from fish import OUT, body, bubbles, eye, gill, ground, layer, scales, shafts, speckle, stone, tint, weed
from px import blend, hx, lcg, sparkle


# ------------------------------------------------------------------ small helpers of this file
def shoal(s, items, back, side, fin, water='#3f8fb0', n=14):
    """More of the same fish, further off and paler: (x, y, how much of the water's colour) each."""
    for ox, oy, k in items:
        far = layer()
        body(far, ["%s,%s %s,%s %s,%s %s,%s %s,%s %s,%s" % (ox + n, oy + 2, ox + n * .7, oy + .6, ox + 5, oy + .8, ox + 3, oy + 2.2,
                                                       ox + 5, oy + 3.4, ox + n * .7, oy + 3.6)],
             [(.4, blend(back, water, k)), (1, blend(side, water, k))], rim=.15, dith=False)
        far.blob(["%s,%s %s,%s %s,%s" % (ox + 3.4, oy + 2.2, ox, oy, ox, oy + 4.4)], blend(fin, water, k))
        far.outline(blend(OUT, water, .45))
        far.img.put(ox + n - 2, oy + 1, hx('#12090c'))
        far.onto(s)


def gravel(s, seed, y0, y1, cols_, rx=(2, 3.2), ry=(1.2, 1.8), step=5, lit=.25, shade=.3):
    """A bed of rounded stones, the back rows first."""
    rnd = lcg(seed)
    for y in range(y0, y1 + 1, 2):
        x = -2 + int(next(rnd) * 3)
        while x < 50:
            stone(s, x, y + next(rnd), rx[0] + next(rnd) * (rx[1] - rx[0]), ry[0] + next(rnd) * (ry[1] - ry[0]),
                  cols_[int(next(rnd) * len(cols_))], lit, shade)
            x += step + int(next(rnd) * 3)


def front_edge(sp, m, edge='#ffffff', under='#1a1020'):
    """The leading edge of a lower fin, white, with a dark line behind it (as a trout's)."""
    for x, y in m:
        if (x + 1, y) not in m:
            sp.img.p[y][x] = hx(edge)
            if (x - 1, y) in m:
                sp.img.p[y][x - 1] = hx(under)


def fin_spots(sp, m, c, every=3, k=1):
    for x, y in m:
        if (x + 2 * y) % every == 0 and y % 2 == 0 and (x, y - 1) in m and (x, y + 1) in m:
            sp.img.p[y][x] = blend(sp.img.p[y][x], c, k)


def whiskers(s, lines, c):
    """Barbels, drawn bare over the water."""
    for pts in lines:
        for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
            s.line(x0, y0, x1, y1, c)


def surface(s, y=1, c=('#e8f8ff', '#bfeaf4'), seed=0):
    """The underside of the water's surface, catching the light."""
    for x in range(48):
        for yy in range(0, y + 1):
            s.put(x, yy, c[0] if (x * 5 + yy + seed) % 7 < 4 else c[1])
        if (x * 3 + seed) % 8 < 3:
            s.put(x, y + 1, c[1])


# ------------------------------------------------------------------------- Dace
def dace():
    s = scenes.water(31, 'under')
    tint(s, '#5ab4c8', .12, 0, 30)                                                               # a quick, clear stream
    shafts(s, .14, '#ffffff', 7)
    gravel(s, 31, 30, 34, ('#a89a7a', '#8a8a90', '#c0b08a', '#9a9282', '#b0a68e'), rx=(2, 2.8), ry=(1.1, 1.5))
    for y in (9, 22):                                                                            # the current, streaming past
        for x in range(2, 46, 9):
            s.line(x, y + x % 3, x + 3, y + x % 3, blend(s.p[y][x], '#e8f8ff', .4))
    shoal(s, ((0, 5, .5), (29, 3, .55), (28, 25, .45)), '#5a6a7a', '#d4dce4', '#c8c090')
    F, FL, FD = '#d8c070', '#f0dc98', '#9a8440'                                                  # its fins, a pale yellow
    sp = layer()
    sp.blob(["12,18.4 4.6,12.4 6.8,18.4 4.6,24.6 12,19.6"], '#9aa0a0', '#c4c8c4', '#5e6466')        # forked tail
    sp.blob(["22,14.4 23.4,9.6 25.6,9.8 26.6,14.2"], '#8a9298', '#b0b8bc', '#566066')               # dorsal fin, edge hollowed
    sp.blob(["15.2,21.2 16,25.6 21.6,22.2"], F, FL, FD)                                              # anal fin
    sp.blob(["23.6,22.2 24.4,26.4 29,22.6"], F, FL, FD)                                              # pelvic fin
    shape = ["41,18.6 38.6,16 32,14.4 24,14 17,14.8 12.6,16.6 11.2,18.4 12.6,20.2 17,21.8 24,22.6 32,22.2 38.6,20.8"]
    m = body(sp, shape, [(.3, '#566878'), (.48, '#a8b8c4'), (.74, '#dce4ea'), (1, '#f6f8fa')])
    scales(sp, m, '#ffffff', '#7a8a98', 34, k=(.35, .2, .2))
    for x in range(14, 36):                                                                      # the lateral line, faint
        y = 18 if x < 30 else 17
        if (x, y) in m and x % 2:
            sp.img.p[y][x] = blend(sp.img.p[y][x], '#6a7888', .45)
    sp.blob(["32,19.6 28.6,22.4 33,21.6"], F, FL, FD)                                                # pectoral fin
    sp.outline(OUT)
    gill(sp, 34, 15, 21, '#8a98a4')
    eye(sp, 36, 16, '#f0e090')
    sp.img.put(40, 19, hx('#4a5866'))
    sp.img.put(39, 19, hx('#4a5866'))
    sp.onto(s, 0, -1)
    bubbles(s, ((44, 12), (45, 8)))
    return s


# ---------------------------------------------------------------------- Gudgeon
def gudgeon():
    s = scenes.water(32, 'under')
    tint(s, '#8aa06a', .2, 0, 30)                                                                # a sunlit, sandy shallow
    shafts(s, .14, '#f8f0c0', 6)
    for y in range(29, 36):                                                                      # the sand, rippled
        for x in range(48):
            s.put(x, y, '#d0bc8a' if y > 29 else '#e0cc9c')
            if (x + (y - 29) * 2) % 8 < 2 and y > 29:
                s.put(x, y, '#e8d8aa')
            if (x + (y - 29) * 2) % 8 == 3 and y > 29:
                s.put(x, y, '#b8a272')
    for cx, cy, rx, ry, c in ((4, 31, 2.6, 1.4, '#9a8a6a'), (44, 31.4, 3, 1.6, '#8a8a90'), (30, 33.4, 2, 1.1, '#a89878')):
        stone(s, cx, cy, rx, ry, c)
    for x in range(12, 40):                                                                      # its shadow on the sand
        s.put(x, 30, blend(s.p[30][x], '#4a3e28', .35 if 14 < x < 37 else .18))
    for x0, hgt, ph in ((2, 12, 0), (44, 9, 2)):
        weed(s, x0, hgt, ph, base=29)
    sp = layer()
    F, FL, FD = '#b8a878', '#d8c898', '#7a6a48'
    tail = sp.blob(["11.4,24.4 4.4,19.4 6.6,24.6 4.4,29.6 11.4,25.6"], F, FL, FD)                    # forked tail
    dors = sp.blob(["20,20.6 21.6,15.4 24.4,15.6 25.6,20.4"], F, FL, FD)                              # dorsal fin
    sp.blob(["15,27.4 16,30 19.4,28"], F, FL, FD)                                                    # anal fin
    sp.blob(["23,28.2 24,30.6 27,28.4"], F, FL, FD)                                                  # pelvic fin
    for fm in (tail, dors):
        fin_spots(sp, fm, '#4a3e28', 3)                                                          # rows of dots on its fins
    shape = ["41,25.8 39.6,22.8 35,20.8 28,20.2 20,20.8 14,22.6 11.2,24.6 13,26.6 18,28 26,29 34,29 38.6,28"]
    m = body(sp, shape, [(.34, '#6a6648'), (.62, '#b8b08a'), (1, '#ece4cc')], rim=.25)
    for cx in (14.6, 18.6, 22.6, 26.6, 30.6):                                                    # the row of dark blotches along its side
        for x, y in m:
            if ((x + .5 - cx) / 1.6) ** 2 + ((y + .5 - 25) / 1.1) ** 2 <= 1:
                sp.img.p[y][x] = blend(sp.img.p[y][x], '#3e3a28', .6)
    speckle(sp, m, 32, 40, '#4a4430', ok=lambda x, y, t, b: y - t < 3)                           # and freckles on its back
    sp.blob(["33.4,25.2 28.4,28.6 34,27.6"], '#a89466', '#c8b486', '#6a5a3a')                     # pectoral fin, broad
    sp.outline(OUT)
    gill(sp, 34, 21, 28, '#7a7258')
    eye(sp, 36, 22, '#d8c890')                                                                   # its eye, high on the head
    sp.img.put(40, 27, hx('#4a3e28'))                                                            # the mouth, underneath
    sp.img.put(39, 27, hx('#4a3e28'))
    sp.onto(s, 0, -2)
    whiskers(s, (((39, 26), (38, 28)), ((40, 26), (41, 28))), '#f0e0b8')                        # a barbel at each corner of its mouth
    bubbles(s, ((44, 17), (43, 13)))
    return s


# ------------------------------------------------------------------------ Bleak
def bleak():
    s = scenes.water(33, 'under')
    tint(s, '#6acce0', .16, 0, 30)                                                               # the bright water just under the surface
    surface(s, 1, seed=3)
    for x, y in ((35, 0), (36, 0), (37, 0)):                                                     # a fly come down on the surface
        s.put(x, y, '#2a2620')
    s.put(36, 1, '#2a2620')
    for x, y in ((32, 2), (33, 3), (40, 2), (39, 3), (34, 3), (38, 3)):                          # and the rings round it
        s.put(x, y, '#ffffff')
    shafts(s, .2, '#ffffff', 6)
    shoal(s, ((1, 3, .45), (3, 24, .55), (24, 26, .5), (31, 19, .6)), '#4a7a8a', '#e8f2f6', '#b8c8cc', n=11)
    sp = layer()
    G, GL, GD = '#a8b8c0', '#d0dce0', '#6a7c86'
    sp.blob(["14,12.2 7.4,7.2 9.6,12.2 7.4,17.4 14,13.2"], G, GL, GD)                                 # forked tail
    sp.blob(["21.4,9.2 22.4,5.6 24.4,5.8 25,9"], G, GL, GD)                                          # dorsal fin, set well back
    sp.blob(["15.6,15 16.6,18.2 23.4,16.2"], G, GL, GD)                                              # the long anal fin
    shape = ["38.6,10.4 37,9.4 31,8.4 24,8.2 18,9 14.6,10.8 13.4,12.2 14.6,13.6 18,15 24,16 31,15.6 36,14 38,12.4"]
    m = body(sp, shape, [(.26, '#3e7488'), (.4, '#b8dce4'), (.7, '#f0f8fc'), (1, '#ffffff')], rim=.2)
    for x in range(15, 35):                                                                      # a mirror down its side
        if (x, 12) in m and x % 3:
            sp.img.p[12][x] = hx('#ffffff')
        if (x, 11) in m and x % 4 == 1:
            sp.img.p[11][x] = hx('#d8f0ff')
    sp.blob(["31,12.6 28,15 32,14.2"], G, GL, GD)                                                    # pectoral fin
    sp.outline(OUT)
    gill(sp, 33, 9, 14, '#8ab0bc')
    eye(sp, 34, 10, '#e8eef2', big=True)
    for x, y in ((38, 10), (37, 11), (36, 12)):                                                  # the mouth, turned up to the surface
        sp.img.put(x, y, hx('#2e4450'))
    sp.img.put(39, 9, hx(OUT))                                                                   # its lower jaw jutting past the upper
    sp.img.put(39, 10, hx('#e8f4f8'))
    sp.img.put(40, 10, hx(OUT))
    sp.onto(s, 0, 1)
    for x, y in ((25, 10), (31, 12)):
        sparkle(s, x, y, hx('#ffffff'), hx('#d8f4ff'))
    return s


# ------------------------------------------------------------------ Stone Loach
def stone_loach():
    s = scenes.water(34, 'under')
    tint(s, '#3a8a8a', .18)                                                                      # a shallow, stony brook
    shafts(s, .12, '#ffffff', 7)
    gravel(s, 34, 27, 35, ('#8a8a90', '#a8987a', '#7a7068', '#b0a690', '#9a8a8a', '#c0b09a'), rx=(2.4, 3.8), ry=(1.6, 2.4), step=5)
    sp = layer()
    F, FL, FD = '#b8a060', '#d8c080', '#7a6838'
    tail = sp.blob(["9.6,22.6 4.6,19.6 2.8,22.8 4.6,26.2 9.6,23.8"], F, FL, FD)                       # tail, nearly square
    dors = sp.blob(["21,19.8 22.6,16.4 25.4,16.6 26.2,19.6"], F, FL, FD)                              # dorsal fin
    sp.blob(["14,25.4 15,27.8 18.4,25.8"], F, FL, FD)
    sp.blob(["22.6,26.4 23.6,28.6 26.6,26.6"], F, FL, FD)
    for fm in (tail, dors):
        fin_spots(sp, fm, '#4a3a1e', 3, .8)
    shape = ["41.6,23.2 40.4,21 37,19.8 30,19.4 20,19.8 13,20.8 9,22.4 9,24 13,25.4 20,26.2 30,26.8 37,26.6 40.6,25.2"]
    m = body(sp, shape, [(.36, '#7a6a3a'), (.7, '#c4ac6a'), (1, '#e8dcb8')], rim=.25)
    rnd = lcg(34)
    for _ in range(26):                                                                          # mottled all over, in dark blotches
        x, y = 10 + int(next(rnd) * 30), 19 + int(next(rnd) * 6)
        for q in ((x, y), (x + 1, y), (x, y + 1) if next(rnd) < .5 else (x - 1, y)):
            if q in m and q[1] < 25:
                sp.img.p[q[1]][q[0]] = blend(sp.img.p[q[1]][q[0]], '#3a2e16', .65)
    sp.blob(["35,24.4 31,27 36,26"], F, FL, FD)                                                      # pectoral fin
    sp.outline(OUT)
    sp.img.put(37, 21, hx('#e0d8a0'))                                                            # a small eye, high on its head
    sp.img.put(38, 21, hx('#12090c'))
    sp.img.put(41, 24, hx('#4a3a1e'))                                                            # the mouth, underneath
    sp.img.put(40, 25, hx('#4a3a1e'))
    sp.onto(s)
    whiskers(s, (((42, 23), (44, 22)), ((42, 24), (45, 25)), ((41, 25), (43, 27))), '#f4e8c0')    # six short barbels round its mouth
    bubbles(s, ((44, 15), (42, 11)))
    return s


# ------------------------------------------------------------------------ Ruffe
def ruffe():
    s = scenes.water(35, 'under')
    tint(s, '#6a7040', .32)                                                                      # a slow, murky margin
    ground(s, '#5a4e30', speck='#7a6a48')
    for x, top in ((2, 11), (5, 15), (44, 9), (41, 13)):                                         # reed stems coming down
        for y in range(0, top):
            s.put(x + (y // 5) % 2, y, '#4a5a30')
    for x0, hgt, ph in ((8, 9, 1), (36, 7, 2), (46, 12, 0)):
        weed(s, x0, hgt, ph, ('#3a6a3a', '#5a8a4a', '#4a7a42'))
    rnd = lcg(35)
    for _ in range(12):                                                                          # silt in the water
        s.put(int(next(rnd) * 48), int(next(rnd) * 30), '#a8a070')
    F, FL, FD = '#8a8040', '#b0a45a', '#5a5222'
    sp = layer()
    tail = sp.blob(["11,19 4.6,13.6 6.6,19 4.6,24.4 11,20.2"], F, FL, FD)                             # tail
    dors = sp.blob(["34,13.6 33.4,7.6 31.6,9 30.4,6.2 28.6,8.4 27.2,5.8 25.4,8 24,6.2 22.4,8.4 20.6,8 17.4,9.4 14.6,11 13,14.4"],
                   F, FL, FD)                                                                    # one big dorsal fin, all spines in front
    for x in range(23, 34, 2):
        sp.img.line(x, 7 if x % 4 == 1 else 8, x - 1, 13, hx('#5a5222'))                              # its spines
    anal = sp.blob(["14,23 15,27 19.6,24.4"], F, FL, FD)
    sp.blob(["26,24.6 27,28.4 30.4,25"], F, FL, FD)
    for fm in (tail, dors, anal):
        fin_spots(sp, fm, '#2a2614', 3)                                                          # spotted fins
    shape = ["40.6,19.6 38.6,15.6 33,13 25,12.4 18,13.4 13,15.6 10.6,19 13,22.4 18,24.4 26,25 33,24 38.4,22"]
    m = body(sp, shape, [(.3, '#6a6430'), (.62, '#b8a860'), (1, '#ece2b8')], rim=.22)
    speckle(sp, m, 35, 90, '#3a3418', ok=lambda x, y, t, b: b - y > 2)                           # dark spots all over
    for x, y in m:                                                                               # its slimy sheen
        if (x * 3 + y * 5) % 19 == 0 and y < 18:
            sp.img.p[y][x] = blend(sp.img.p[y][x], '#e8f0b0', .4)
    sp.blob(["33,20 29.4,23.4 34,22.4"], F, FL, FD)                                                  # pectoral fin
    sp.outline(OUT)
    gill(sp, 33, 14, 22, '#5a5222')
    sp.img.put(34, 21, hx(OUT))                                                                  # the spine on its gill cover
    eye(sp, 35, 15, '#9a8ad8', big=True)                                                         # a big eye, blue-violet
    sp.img.put(40, 20, hx('#4a4420'))
    sp.onto(s, 0, -1)
    bubbles(s, ((44, 14), (45, 10)))
    return s


# ------------------------------------------------------------------------- Chub
def chub():
    s = scenes.water(36, 'under')
    tint(s, '#3a7a5a', .24, 0, 30)                                                               # a river bend, under a willow
    scenes.poly(s, [(0, 0), (12, 0), (9, 6), (4, 12), (0, 15)], '#3a2e20')                       # the undercut bank
    scenes.poly(s, [(0, 0), (12, 0), (11, 2), (0, 3)], '#5a4a30')
    for x0, y1 in ((3, 20), (7, 14), (10, 9)):                                                   # its roots trailing in the water
        for y in range(4, y1):
            s.put(x0 + round(math.sin(y * .5 + x0) * 1.1), y, '#4a3a26')
    for x0 in (22, 30, 37, 44):                                                                  # willow fronds coming down from above
        for y in range(0, 6 + x0 % 5):
            x = x0 + y // 3
            s.put(x, y, '#3a7a3a' if y % 2 else '#5a9a48')
            if y % 3 == 1:
                s.put(x + 1, y, '#6aaa52')
    for cx, cy, rx, ry, c in ((8, 32, 4, 2.4, '#7a7a70'), (24, 33, 3, 1.8, '#8a8270'), (40, 32.4, 5, 2.6, '#6e6e66')):
        stone(s, cx, cy, rx, ry, c)
    R, RH, RL = '#d8643a', '#f0905a', '#984020'
    D_, DL, DD = '#4a4a46', '#6a6a64', '#2a2a28'
    sp = layer()
    sp.blob(["10,18.6 2.6,11.4 5.4,18.6 2.6,26 10,20.4"], D_, DL, DD)                               # dark tail
    sp.blob(["22,11.6 22.6,6.8 25.6,6.8 28.6,11.2"], D_, DL, DD)                                    # dorsal fin, rounded
    sp.blob(["14,23.4 14.6,28 20,24.6"], R, RH, RL)                                                  # anal fin, red, rounded
    sp.blob(["26,25 26.6,29 30,25.4"], R, RH, RL)                                                    # pelvic fin
    shape = ["43.6,19.4 42.8,15.4 39.4,12.6 33,11 25,10.8 18,12 12.6,14.8 9.6,18.6 12,22.4 18,24.8 26,25.8 34,25.4 40,23.6 43,21.6"]
    m = body(sp, shape, [(.26, '#3e4a40'), (.52, '#9a9a7a'), (.8, '#d4d0b4'), (1, '#f0ece0')], rim=.22)
    for x, y in m:                                                                               # big scales, each edged dark: a net
        row = y // 3
        if (x + (row % 2) * 2) % 4 == 0 and y % 3 == 0 and (x + 1, y + 1) in m and (x - 1, y - 1) in m and x < 37:
            sp.img.p[y][x] = blend(sp.img.p[y][x], '#f8f4e0', .4)
            for q in ((x - 1, y + 1), (x + 1, y + 1)):
                sp.img.p[q[1]][q[0]] = blend(sp.img.p[q[1]][q[0]], '#1e221c', .5)
    sp.blob(["34,20.6 30.4,24 35,23"], '#d89a6a', '#f0bc8a', '#985a30')                             # pectoral fin, orange
    sp.outline(OUT)
    gill(sp, 36, 13, 24, '#3e4a40')
    eye(sp, 39, 15, '#e8d8a0')
    for x in range(39, 44):                                                                      # the big mouth of its broad head
        sp.img.put(x, 20, hx('#2a2e24'))
    sp.onto(s, 0, -1)
    bubbles(s, ((46, 14), (45, 10)))
    return s


# --------------------------------------------------------------------- Grayling
def grayling():
    s = scenes.water(37, 'under')
    tint(s, '#4a8ab8', .2, 0, 30)                                                                # a cold, clear stream
    shafts(s, .14, '#ffffff', 7)
    gravel(s, 37, 30, 34, ('#9a98a8', '#b0a890', '#8a8a98', '#a8a0a0', '#c0b8a8'), rx=(2, 3), ry=(1.2, 1.6))
    P_, PL, PD = '#7a4a6e', '#a8708e', '#4a2a44'
    sp = layer()
    sp.blob(["11,18.6 3.6,11.6 6.4,18.6 3.6,25.6 11,19.8"], '#7a6a84', '#a898ac', '#4a3e54')        # forked tail
    sail = sp.blob(["30.4,12.6 29.6,6.6 27,3.6 22,1.6 17,1.2 14.6,3.6 13.6,13"], P_, PL, PD)         # the great sail of a dorsal fin
    top = {}
    for x, y in sail:
        top[x] = min(top.get(x, y), y)
    for x, y in sail:
        if y == top[x] or (x, y - 1) not in sail:
            sp.img.p[y][x] = hx('#e8503a')                                                       # edged red
        elif y == top[x] + 1:
            sp.img.p[y][x] = hx('#5ab0a0' if x % 2 else '#4a2a44')
        elif (x + y * 2) % 4 == 0 and y < 12 and (x + 1, y) in sail and x > 14:
            sp.img.p[y][x] = hx('#24142a')                                                       # in rows of dark spots
    sp.blob(["11.4,14.4 12.4,12.4 14,14"], '#7a6a84', '#a898ac', '#4a3e54')                         # the little fin behind it
    sp.blob(["14,22.6 15,26.4 19.4,23.6"], P_, PL, PD)
    pel = sp.blob(["25,24 26,28 29.6,24.4"], P_, PL, PD)
    for x, y in pel:
        if (x + y) % 3 == 0:
            sp.img.p[y][x] = hx('#e8a050')                                                       # its pelvic fins striped
    shape = ["43,18.6 40.6,15.6 34,13.4 25,12.8 17,13.6 12,15.6 10,18.4 12,21.2 17,23 25,24.2 34,23.6 40.6,21.6"]
    m = body(sp, shape, [(.28, '#4a5466'), (.52, '#a8a8c4'), (.8, '#d8d8e6'), (1, '#f4f4f8')], rim=.22)
    for x, y in m:                                                                               # thin dark lines along it and a violet sheen
        if y in (16, 18, 20) and x < 36 and (x, y - 1) in m and (x, y + 1) in m:
            sp.img.p[y][x] = blend(sp.img.p[y][x], '#4a4a68', .3)
        elif y in (17, 19) and (x + y) % 3 == 0:
            sp.img.p[y][x] = blend(sp.img.p[y][x], '#b890e0', .35)
    for x, y in ((29, 17), (31, 15), (33, 18), (32, 20), (28, 19), (35, 16), (30, 21)):          # a few black spots up front
        if (x, y) in m:
            sp.img.p[y][x] = hx('#1e1a24')
    sp.blob(["33,19.6 29.6,22.6 34,21.8"], P_, PL, PD)                                               # pectoral fin
    sp.outline(OUT)
    gill(sp, 35, 14, 22, '#6a6a80')
    eye(sp, 38, 16, '#e8d0a0')
    sp.img.put(42, 19, hx('#3a3a48'))                                                            # the small mouth
    sp.onto(s, 0, 0)
    bubbles(s, ((45, 13), (44, 9)))
    return s


# ----------------------------------------------------------------------- Barbel
def barbel():
    s = scenes.water(38, 'under')
    tint(s, '#6a8a5a', .2)                                                                       # a fast gravel run
    for y in (4, 9, 14):                                                                         # the current streaking past
        for x in range((y * 3) % 7, 48, 8):
            s.line(x, y + x % 2, x + 4, y + x % 2, blend(s.p[y][x], '#e0f4f0', .45))
    gravel(s, 38, 29, 35, ('#a8987a', '#8a8070', '#b8a888', '#7a7a74', '#c0b090', '#9a8060'), rx=(1.8, 2.8), ry=(1, 1.5), step=4)
    B, BL, BD = '#a8683a', '#c88a5a', '#6a3a1e'
    sp = layer()
    sp.blob(["9,21.6 1.6,14.4 4.6,21.4 1.6,28.8 9,23"], B, BL, BD)                                  # forked tail, its lower lobe red
    sp.blob(["21.6,17 23.6,10.4 25.8,10.8 27.4,16.8"], '#7a6a3a', '#a08a52', '#4a3e1e')             # tall dorsal fin
    sp.blob(["13,25.6 14,29.4 18,26.6"], '#c8703a', '#e8945a', '#884020')
    sp.blob(["24,27.4 25,30.4 28.6,27.6"], '#c8703a', '#e8945a', '#884020')
    shape = ["45.6,25.4 43,21.6 37,18.8 30,17.2 22,16.8 15,17.8 10.6,20.2 8.6,22.6 10.6,25 15,26.8 24,28 34,28.2 40,27.8 43.6,26.8"]
    m = body(sp, shape, [(.28, '#5a4a22'), (.56, '#b08a3e'), (.8, '#d8b868'), (1, '#f0e2b8')], rim=.25)
    scales(sp, m, '#f8e0a0', '#4a3a18', 38, k=(.35, .2, .25))
    sp.blob(["34,26 30.4,29 35.4,28"], '#c8703a', '#e8945a', '#884020')                             # pectoral fin
    sp.outline(OUT)
    gill(sp, 36, 19, 27, '#6a5222')
    eye(sp, 39, 21, '#e0c070')
    sp.img.put(42, 27, hx('#4a3418'))                                                            # the mouth, under its long snout
    sp.img.put(41, 27, hx('#4a3418'))
    sp.onto(s)
    whiskers(s, (((45, 26), (46, 28), (46, 30)), ((44, 27), (44, 30)), ((42, 28), (42, 31)), ((40, 28), (39, 30))), '#f0d098')   # its four barbels
    bubbles(s, ((44, 15), (46, 11)))
    return s


# ------------------------------------------------------------------ Brook Trout
def brook_trout():
    s = scenes.water(39, 'under')
    tint(s, '#1e4a3e', .34)                                                                      # a shaded mountain brook
    for x in range(48):                                                                          # spruce shadow on the surface
        for y in range(0, 2 + (x * 7) % 5 // 3):
            s.put(x, y, '#1e3a2e' if (x + y) % 3 else '#2e5a42')
    shafts(s, .1, '#d0f0c0', 9)
    for cx, cy, rx, ry, c in ((3, 28, 7, 7, '#5a6064'), (45, 29, 6, 6, '#4e5458'), (16, 33, 4, 2.4, '#6a6e70'), (30, 33.4, 5, 2.2, '#5e6266')):
        pts = stone(s, cx, cy, rx, ry, c, lit=.18)                                               # boulders, mossy on top
        for x, y in pts:
            if (x, y - 1) not in pts or (x, y - 2) not in pts:
                s.put(x, y, '#5a8a3a' if (x + y) % 3 else '#7aaa4a')
    sp = layer()
    T, TL, TD = '#4a5a2e', '#6a7a42', '#2e3a1a'
    tail = sp.blob(["9,18.8 2.4,12.6 4.2,18.8 2.4,25 9,20.6"], T, TL, TD)                           # tail, nearly square
    dors = sp.blob(["19,12.8 21,8.6 25.6,9 25,12.4"], T, TL, TD)                                    # dorsal fin
    for fm in (tail, dors):
        fin_spots(sp, fm, '#1a2410', 3)                                                          # barred dark
    sp.blob(["11.4,13.8 12.6,11.8 14,13.4"], T, TL, TD)
    O, OL, OD = '#e0502a', '#f87848', '#982a14'
    for pts in (["13,22.8 14.4,26.8 18,24.2"], ["24,24 25.4,27.8 28.6,24.6"], ["33,20.4 29.6,23.8 34,22.6"]):
        front_edge(sp, sp.blob(pts, O, OL, OD))                                                 # orange fins, edged white then black
    shape = ["43,18.6 40,14.8 33,12.2 24,11.8 15,13.2 10.6,15.6 8.6,18.4 10.6,21.2 15,23.2 24,24.4 33,24 40,22"]
    m = body(sp, shape, [(.4, '#344428'), (.66, '#5e6e38'), (.84, '#e0703a'), (1, '#f4dcc0')], rim=.22)
    top = {}
    for x, y in m:
        top[x] = min(top.get(x, y), y)
    for x, y in m:                                                                               # the worm-like marbling over its back
        if y - top[x] < 5 and x < 37 and math.sin(x * 1.1 + math.sin(y * 1.4) * 2.2) > .55 and (x, y - 1) in m:
            sp.img.p[y][x] = hx('#a8b468')
    for x, y in ((14, 18), (19, 20), (23, 17), (27, 19), (31, 17), (17, 21), (29, 21), (35, 19), (21, 18)):
        if (x, y) in m:
            sp.img.p[y][x] = hx('#d8d070')                                                       # pale yellow spots
    for x, y in ((16, 19), (22, 20), (27, 18), (32, 20), (12, 19)):                              # red spots, each in a blue halo
        sp.img.p[y][x] = hx('#e8302a')
        for q in ((x - 1, y), (x + 1, y)):
            sp.img.p[q[1]][q[0]] = hx('#5a7ad8')
    sp.outline(OUT)
    gill(sp, 36, 14, 21, '#2e3a1a')
    eye(sp, 39, 16, '#e8d8a0')
    sp.img.put(42, 20, hx('#2e3a1a'))
    sp.img.put(41, 20, hx('#2e3a1a'))
    sp.onto(s, 0, -1)
    bubbles(s, ((45, 13), (44, 9)))
    return s


# ------------------------------------------------------------------------- Nase
def nase():
    s = scenes.water(40, 'under')
    tint(s, '#4a90a0', .14)                                                                      # a stony river, its stones furred with the algae it scrapes
    shafts(s, .12, '#ffffff', 8)
    for cx, cy, rx, ry, c in ((4, 31, 6, 3.6, '#8a8478'), (18, 33, 6, 2.8, '#9a9080'), (33, 32, 7, 3.4, '#7e7a70'), (45, 32.6, 5, 3, '#908a7e')):
        pts = stone(s, cx, cy, rx, ry, c)
        for x, y in pts:                                                                         # the algae on their tops
            if (x, y - 1) not in pts or (x, y - 2) not in pts:
                s.put(x, y, '#6a7a3a' if (x * 3 + y) % 4 else '#8a9a4a')
    for x in range(30, 37, 2):                                                                   # where it has scraped
        s.put(x, 29, '#c8c0a8')
    sp = layer()
    R, RH, RL = '#e0583a', '#f88a5a', '#983620'
    tail = sp.blob(["11,18.6 3.6,11.6 6.4,18.6 3.6,25.6 11,19.8"], '#6a6a72', '#9a9aa2', '#3e3e46')  # forked tail, grey above, red below
    for x, y in tail:
        if y > 19:
            sp.img.p[y][x] = blend(sp.img.p[y][x], R, .55)
    sp.blob(["22,12.6 23.4,7.6 26,8 28.4,12.4"], '#6a6a72', '#9a9aa2', '#3e3e46')                   # dorsal fin
    sp.blob(["14,22.6 15,26.6 20,23.6"], R, RH, RL)                                                  # red lower fins
    sp.blob(["25,24 26,28 29.6,24.4"], R, RH, RL)
    shape = ["43.4,19.2 42.8,16.6 39.6,14.2 33,12.6 25,12 17,12.8 12.4,15.2 10.4,18.6 12.4,21.6 17,23.6 25,24.6 33,24.2 37,23.4 40,22.6 42.4,21.4"]
    m = body(sp, shape, [(.28, '#3e4e60'), (.52, '#b0bcc8'), (.8, '#e0e6ec'), (1, '#f6f8fa')])
    scales(sp, m, '#ffffff', '#6a7a8c', 35, k=(.4, .2, .25))
    sp.blob(["34,19.2 29,23.2 34.6,22.2"], R, RH, RL)                                                # pectoral fin
    sp.outline(OUT)
    gill(sp, 35, 14, 22, '#6a7a8c')
    eye(sp, 37, 16, '#e8e0c0')
    for x in range(37, 42):                                                                      # the hard, straight lip under its snout
        sp.img.put(x, 22, hx('#1e1a1e'))
        sp.img.put(x, 23, hx('#f0e8d0' if x < 41 else OUT))
        if x < 41:
            sp.img.put(x, 24, hx(OUT))
    sp.img.put(42, 22, hx(OUT))
    for x, y in ((41, 16), (42, 17)):                                                            # the blunt nose over it, dark-tipped
        sp.img.put(x, y, hx('#4a5a6a'))
    sp.onto(s, 0, -1)
    bubbles(s, ((45, 13), (44, 9)))
    return s


# ------------------------------------------------------------------ Brown Trout
def brown_trout():
    s = scenes.water(41, 'under')
    tint(s, '#5aa080', .18, 0, 30)                                                               # a chalk stream, clear over pale gravel
    shafts(s, .16, '#f8f8d0', 6)
    s.rect(0, 30, 47, 35, '#d8ccaa')
    gravel(s, 41, 31, 35, ('#e0d4b4', '#c8bc9c', '#b8ae96', '#d0c0a0'), rx=(1.8, 2.6), ry=(1, 1.4), lit=.3, shade=.2)
    for y0, x0, n in ((26, 0, 18), (28, 30, 18), (24, 34, 13)):                                  # water crowfoot, streaming with the current
        for i in range(n):
            x, y = x0 + i, y0 + round(math.sin(i * .5 + x0) * 1.2) + (i * 2) // n
            s.put(x, y, '#3a8a3a' if i % 3 else '#5aaa4a')
            s.put(x, y + 1, '#2e7a34')
            if i % 4 == 2:
                s.put(x, y - 1, '#6aba5a')
    for x in (6, 15, 40):                                                                        # and its white flowers on the surface
        s.put(x, 0, '#ffffff')
        s.put(x + 1, 0, '#ffffff')
        s.put(x, 1, '#f0e060')
    sp = layer()
    B, BL, BD = '#8a7038', '#b09050', '#5a4420'
    tail = sp.blob(["8,18.6 1,11 3.6,18.6 1,26.2 8,20.6"], B, BL, BD)                               # broad tail, nearly square
    dors = sp.blob(["18.6,12 20.6,6.8 26,7.2 25.6,11.6"], B, BL, BD)                                 # dorsal fin
    fin_spots(sp, dors, '#2a1e10', 4)
    adip = sp.blob(["10.4,13.4 11.4,10.8 13.6,12.6"], B, BL, BD)                                    # the little fin behind it, tipped red
    for x, y in adip:
        sp.img.p[y][x] = hx('#d84a2a') if y < 12 else sp.img.p[y][x]
    for pts in (["12,23.4 13.4,27.6 17.4,24.8"], ["24,25 25,29 28.6,25.4"]):
        front_edge(sp, sp.blob(pts, '#c89a50', '#e8ba70', '#8a6430'), '#f8f0d8', '#8a6430')
    shape = ["44.6,18.6 41.6,14.2 34,11.2 24,10.6 15,12 10,14.8 7.6,18.4 10,21.8 15,24 24,25.6 34,25.2 41,22.8"]
    m = body(sp, shape, [(.3, '#5a4a22'), (.54, '#b08a3a'), (.8, '#e0c070'), (1, '#f4e8c4')], rim=.22)
    rnd = lcg(41)
    for _ in range(46):                                                                          # black spots over its back and gill cover
        x, y = 10 + int(next(rnd) * 30), 11 + int(next(rnd) * 9)
        if (x, y) in m and (x + 1, y) in m and (x, y - 1) in m and (x, y + 2) in m and (x + y) % 3:
            sp.img.p[y][x] = hx('#1e1a14')
    for x, y in ((14, 19), (19, 20), (24, 19), (29, 20), (33, 18), (17, 22), (27, 22), (22, 17)):  # red spots, ringed pale
        if (x, y) in m:
            for q in ((x - 1, y), (x + 1, y), (x, y - 1), (x, y + 1)):
                if q in m:
                    sp.img.p[q[1]][q[0]] = blend(sp.img.p[q[1]][q[0]], '#fff4dc', .6)
            sp.img.p[y][x] = hx('#d8302a')
    sp.blob(["34,21 30,24.4 35,23.4"], '#c89a50', '#e8ba70', '#8a6430')                             # pectoral fin
    sp.outline(OUT)
    gill(sp, 36, 13, 23, '#6a5222')
    eye(sp, 39, 15, '#e8c870')
    for x in range(37, 44):                                                                      # the big mouth, back past its eye
        sp.img.put(x, 19 + (1 if x < 40 else 0), hx('#3a2a14'))
    sp.onto(s, 0, -1)
    bubbles(s, ((46, 12), (45, 8)))
    return s


# -------------------------------------------------------------------------- Ide
def ide():
    s = scenes.water(42, 'under')
    tint(s, '#8a7a40', .26, 0, 30)                                                               # a broad lowland river in the evening
    shafts(s, .2, '#ffd890', 6)
    ground(s, '#6a5a3a', speck='#8a7a52')
    for x, top in ((2, 14), (5, 9), (8, 18), (43, 12), (46, 16)):                                # reed stems coming down
        for y in range(0, top):
            s.put(x + (y // 6) % 2, y, '#3a4a28')
    for x in range(48):                                                                          # the sunset on the surface
        s.put(x, 0, '#ffd890' if (x * 5) % 7 < 3 else '#f0b060')
    R, RH, RL = '#e8502a', '#ff8a5a', '#a02e18'
    sp = layer()
    sp.blob(["9,18.6 1.4,10.4 4.6,18.6 1.4,26.8 9,20.6"], R, RH, RL)                                # the red tail
    sp.blob(["20.6,11.8 21.4,6.2 24.4,6.4 27.6,11.4"], R, RH, RL)                                    # dorsal fin
    sp.blob(["13,23.4 14,28 19.6,25"], R, RH, RL)
    sp.blob(["25,25.6 26,29.6 29.6,26"], R, RH, RL)
    shape = ["43,19.2 40.8,15.2 35,11.8 27,10.6 19,11.6 13,14.4 9.6,18.6 12.4,22.6 18,25.2 26,26.4 34,25.8 40.4,23.4"]
    m = body(sp, shape, [(.24, '#3a4650'), (.46, '#a8a884'), (.74, '#e8d898'), (1, '#f8f0dc')], rim=.24)
    scales(sp, m, '#fff4c8', '#6a5a30', 36, k=(.45, .25, .3))
    sp.blob(["33,21 29,24.6 34,23.6"], R, RH, RL)                                                    # pectoral fin
    sp.outline(OUT)
    gill(sp, 35, 13, 23, '#6a6a50')
    eye(sp, 38, 16, '#f0d070')
    sp.img.put(42, 19, hx('#3a3a30'))                                                            # the small mouth
    sp.img.put(41, 19, hx('#3a3a30'))
    sp.onto(s, 0, -1)
    for x, y in ((24, 13), (31, 15)):
        sparkle(s, x, y, hx('#ffffff'), hx('#ffe8a0'))                                           # gold catching the low sun
    bubbles(s, ((45, 13), (44, 9)))
    return s


# ----------------------------------------------------------------------- Burbot
def burbot():
    s = scenes.water(43, 'under')
    tint(s, '#0a1428', .66)                                                                      # a deep river pool in winter, under the ice
    for x in range(48):
        edge = 2 + (1 if (x * 5) % 9 < 4 else 0)
        for y in range(0, edge):
            s.put(x, y, '#a8c4d8' if y < edge - 1 else '#6a8aa4')
    for x, y in ((9, 1), (10, 0), (11, 1), (33, 1), (34, 0)):
        s.put(x, y, '#5a7a94')
    for x0 in (14, 34):                                                                          # faint light through the ice
        for y in range(3, 24):
            xx = x0 + y // 4
            if (xx + y) % 2 == 0:
                s.put(xx, y, blend(s.p[y][xx], '#a8c8e0', .1))
    ground(s, '#1e2230', top=30, speck='#3a4050')
    for cx, cy, rx, ry, c in ((3, 30, 6, 5, '#3a4050'), (46, 30.6, 5, 4.4, '#363c4a'), (25, 33, 5, 2.4, '#40465a')):
        stone(s, cx, cy, rx, ry, c, lit=.15, shade=.35)
    F, FL, FD = '#5a5a30', '#7a7a44', '#34341a'
    sp = layer()
    fins = []
    fins.append(sp.blob(["6.6,20.6 2.4,17.2 0.6,20.8 2.4,24.4 6.6,22"], F, FL, FD))                 # the rounded tail
    fins.append(sp.blob(["27,16 26,13.8 18,14.2 10,16.2 5,19.6 6,21"], F, FL, FD))                    # the long second dorsal fin
    fins.append(sp.blob(["32,15.4 31.4,12.8 28.6,13.2 27.8,15.6"], F, FL, FD))                         # the short first one
    fins.append(sp.blob(["25,25.4 24,27.6 14,26.8 8,24.6 5,22 6,21.4"], F, FL, FD))                    # the long anal fin
    sp.blob(["38,25.2 38.4,28.4 40,25.6"], F, FL, FD)                                                # its pelvic fins, under the throat
    shape = ["45.4,21 44.4,18 41,15.8 34,15 26,15.2 17,16.6 10,18.6 5.6,20.2 5.6,21.6 10,23.6 17,25 26,25.8 34,25.8 40.6,25 44.4,23.4"]
    m = body(sp, shape, [(.42, '#4a4a26'), (.72, '#7a7038'), (1, '#d0c490')], rim=.2)
    rnd = lcg(43)
    for fm in [m] + fins:                                                                        # marbled all over, dark and pale
        pts = sorted(fm)
        for x, y in pts:
            v = math.sin(x * .9 + math.sin(y * 1.1 + x * .3) * 2.4) + math.sin(y * 1.3 - x * .4)
            if v > 1.1:
                sp.img.p[y][x] = blend(sp.img.p[y][x], '#1e1e0e', .55)
            elif v < -1.3 and (x, y) in m and next(rnd) < .7:
                sp.img.p[y][x] = blend(sp.img.p[y][x], '#d8c870', .35)
    sp.blob(["36,21.6 32,25 37,24"], F, FL, FD)                                                      # pectoral fin, rounded
    sp.outline(OUT)
    gill(sp, 37, 17, 24, '#2a2a14')
    eye(sp, 40, 17, '#d8c890')
    for x in range(40, 46):                                                                      # the wide mouth of its flat head
        sp.img.put(x, 21 + (1 if x < 42 else 0), hx('#1e1a0e'))
    sp.onto(s, 0, -1)
    whiskers(s, (((42, 23), (42, 25), (41, 27)), ((45, 19), (46, 18))), '#d8c898')               # the one barbel on its chin
    bubbles(s, ((46, 12), (45, 8)))
    return s


# -------------------------------------------------------------------------- Asp
def asp():
    s = scenes.water(44, 'under')
    tint(s, '#4a9ab0', .14)                                                                      # a big river, at the surface
    surface(s, 1, seed=5)
    for x in range(36, 48):                                                                      # the surface broken where it strikes
        for y in range(0, 3 + (x * 3) % 3):
            s.put(x, y, '#ffffff' if (x + y) % 3 else '#c8ecf8')
    shafts(s, .14, '#ffffff', 7)
    gravel(s, 44, 31, 35, ('#9a9282', '#8a8a90', '#b0a68e'), rx=(2.4, 3.4), ry=(1.2, 1.6))
    for x, y, dx in ((40, 7, 1), (44, 10, 1), (32, 5, -1), (36, 9, -1)):                       # the little fish it hunts, scattering
        for i in range(3):
            s.put(x + i * dx, y, '#f0f8fc')
            s.put(x + i * dx, y - 1, '#3e6478' if i < 2 else '#6a8a9a')
        s.put(x + 2 * dx, y, '#12090c')
        s.put(x - dx, y - 2, '#9ab8c8')
        s.put(x - dx, y + 1, '#9ab8c8')
    for x, y in ((38, 8), (46, 7), (41, 3)):
        s.put(x, y, '#aee6f4')
    sp = layer()
    G, GL, GD = '#6a7a8a', '#9aaab8', '#3e4a56'
    sp.blob(["9,13.6 0.6,5.4 4.2,13.6 0.6,21.8 9,15.2"], G, GL, GD)                                 # deep-forked tail
    sp.blob(["20.6,9.6 21.6,4.4 24.6,4.8 26.4,9.2"], G, GL, GD)                                     # tall, pointed dorsal fin
    sp.blob(["13,17.8 14.2,22.4 21,19.6"], '#b88a80', '#d8aaa0', '#7a5450')                          # the lower fins, faintly red
    sp.blob(["26,19.8 27,23.2 30.4,20"], '#b88a80', '#d8aaa0', '#7a5450')
    shape = ["46.6,12.2 44,10.4 38,8.8 30,8.2 21,8.6 13,10.6 8.6,13.6 11,16 16,18 24,19.6 33,19.4 40,17.8 45,15.2 47.4,13.4"]
    m = body(sp, shape, [(.26, '#2e4a5a'), (.48, '#a8bccc'), (.76, '#e8eef4'), (1, '#ffffff')], rim=.25)
    scales(sp, m, '#ffffff', '#6a7a8a', 37, k=(.35, .2, .2))
    sp.blob(["35,15.4 31,18.6 36,17.6"], G, GL, GD)                                                  # pectoral fin
    sp.outline(OUT)
    gill(sp, 37, 10, 17, '#5a6a78')
    eye(sp, 41, 11, '#e8e8d0')
    for x in range(39, 47):                                                                      # the big mouth, back under its eye, its lower jaw jutting
        sp.img.put(x, 13 + (1 if x < 42 else 0), hx('#1e2430'))
    sp.img.put(39, 13, hx('#1e2430'))
    sp.img.put(47, 13, hx('#e8eef4'))
    sp.img.put(47, 12, hx(OUT))
    sp.onto(s, 0, 3)
    bubbles(s, ((31, 7), (29, 10)))
    return s


# ---------------------------------------------------------------------- Walleye
def walleye():
    s = scenes.water(45, 'under')
    tint(s, '#3a3420', .48)                                                                      # a big river at dusk, turbid and dim
    for x in range(48):                                                                          # the last of the light on its surface
        s.put(x, 0, '#e8a050' if (x * 5) % 7 < 3 else '#b8783a')
        if (x * 3) % 5 == 0:
            s.put(x, 1, '#8a6a3a')
    ground(s, '#3a3424', speck='#5a5038')
    for cx, cy, rx, ry, c in ((4, 29, 7, 6, '#4a4a44'), (44, 30, 6, 5, '#44443e'), (13, 33, 4, 2.4, '#52524a'), (33, 33, 5, 2.6, '#4a4a42')):
        stone(s, cx, cy, rx, ry, c, lit=.18, shade=.32)                                          # broken rock of the bank
    rnd = lcg(45)
    for _ in range(16):                                                                          # silt in the water
        s.put(int(next(rnd) * 48), 3 + int(next(rnd) * 26), '#8a8058')
    G, GL, GD = '#8a7a3a', '#b0a058', '#5a4a1e'
    sp = layer()
    tail = sp.blob(["10.4,18.4 2.6,11.4 5.2,18.4 2.6,25.6 10.4,19.8"], G, GL, GD)                     # forked tail, its lower tip white
    for x, y in tail:
        if y >= 24:
            sp.img.p[y][x] = hx('#f8f4e8')
    sp.blob(["35,13.6 33.6,7.8 31,7.4 28.6,8.2 26.6,9 24.6,13"], G, GL, GD)                          # the spiny dorsal fin
    for x in range(27, 35, 2):
        sp.img.line(x, 8, x - 1, 12, hx('#6a5a26'))
    for x, y in ((25, 12), (26, 12), (26, 11), (27, 12)):                                       # the black spot at its back
        sp.img.put(x, y, hx('#1a1410'))
    sp.blob(["23.6,13 22.4,9.6 18,9.6 14.6,14.6"], G, GL, GD)                                         # and the soft one behind it
    sp.blob(["14,22.6 15,26.6 20,24"], G, GL, GD)
    pel = sp.blob(["27,23.6 28,27.4 31.6,24"], G, GL, GD)
    for x, y in pel:
        if y >= 26:
            sp.img.p[y][x] = hx('#f8f4e8')                                                       # tipped white
    shape = ["45.4,18.6 42,15.4 36,13 27,12.2 18,13 12.4,15.4 9.6,18.4 12.4,21.2 18,23.4 27,24.4 36,23.8 42,21.6"]
    m = body(sp, shape, [(.3, '#5a5224'), (.6, '#c8b058'), (1, '#f0e8c8')], rim=.22)
    for cx in (14, 20, 26, 32):                                                                  # dark saddles over its back
        for x, y in m:
            if ((x + .5 - cx) / 2.2) ** 2 + ((y + .5 - 13) / 4) ** 2 <= 1:
                sp.img.p[y][x] = blend(sp.img.p[y][x], '#2e2a14', .45)
    speckle(sp, m, 45, 30, '#f0d070', ok=lambda x, y, t, b: 2 < y - t < 7)                       # gold flecks
    sp.blob(["35,20 31,23 36,22.4"], G, GL, GD)                                                      # pectoral fin
    sp.outline(OUT)
    gill(sp, 37, 14, 22, '#5a4a1e')
    sp.img.rect(39, 14, 41, 16, hx('#d8ecd0'))                                                   # the big glassy eye, shining in the dark
    sp.img.put(40, 15, hx('#7a9a80'))
    sp.img.put(41, 16, hx('#4a6a58'))
    sp.img.put(39, 14, hx('#ffffff'))
    for x in range(38, 46):
        sp.img.put(x, 19, hx('#2a2414'))                                                         # the mouth
    sp.onto(s, 0, -1)
    s.put(44, 18, '#ffffff')                                                                     # fangs
    s.put(41, 18, '#ffffff')
    sparkle(s, 42, 12, hx('#ffffff'), hx('#c8f0c0'))                                             # its eye catching what light there is
    return s


IDS = ['dace', 'gudgeon', 'bleak', 'stone_loach', 'ruffe', 'chub', 'grayling', 'barbel', 'brook_trout', 'nase',
       'brown_trout', 'ide', 'burbot', 'asp', 'walleye']
CARDS = {'dace': dace, 'gudgeon': gudgeon, 'bleak': bleak, 'stone_loach': stone_loach, 'ruffe': ruffe,
         'chub': chub, 'grayling': grayling, 'barbel': barbel, 'brook_trout': brook_trout, 'nase': nase,
         'brown_trout': brown_trout, 'ide': ide, 'burbot': burbot, 'asp': asp, 'walleye': walleye}
