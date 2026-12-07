"""Fish, caught at the Lake: Minnow, Perch, Rainbow Trout, Carp, Catfish, Salmon, Sturgeon, Arapaima.

Real fish, each in water of its own: a clear stream bed, a weedy lake, a muddy river bottom, a river's
rapids for the salmon leaping out of them, the deep for the sturgeon, a flooded forest for the arapaima.
Drawn like the water creatures (creatures_water.py): a Sprite per fish, shaded from the upper left and
outlined, put on a backdrop from scenes.py.
"""
import math

import scenes
from px import blend, col, hx, lcg
from sprite import E, Sprite

OUT = '#1a1020'


def layer():
    return Sprite(48, 36, 0, 0, 1)


def body(sp, shape, stops, rim=.3, dith=True):
    """Fill a fish's body by height: `stops` are (how far down, 0 to 1, colour), back to belly; the top-left
    rim lit, the bottom-right rim shaded. Returns the body's pixels."""
    m = sp.mask(shape)
    top, bot = {}, {}
    for x, y in m:
        top[x] = min(top.get(x, y), y)
        bot[x] = max(bot.get(x, y), y)
    for x, y in m:
        t = (y + .5 - top[x]) / max(1, bot[x] + 1 - top[x])
        i = next((k for k, (edge, _) in enumerate(stops) if t <= edge), len(stops) - 1)
        if dith and i + 1 < len(stops) and t > stops[i][0] - .07 and (x + y) % 2:
            i += 1
        c = col(stops[i][1])
        if (x - 1, y - 1) not in m or (x, y - 1) not in m:
            c = blend(c, '#ffffff', rim)
        elif (x + 1, y + 1) not in m or (x, y + 1) not in m:
            c = blend(c, '#1a1020', rim)
        sp.img.p[y][x] = c
    return m


def eye(sp, x, y, ring='#e8eef2', big=False):
    sp.img.rect(x, y, x + 1, y + 1, hx(ring))
    sp.img.put(x + 1, y + 1, hx('#12090c'))
    if big:
        sp.img.put(x, y + 1, hx('#12090c'))
        sp.img.put(x + 1, y, hx('#12090c'))
        sp.img.put(x, y, hx('#ffffff'))


def gill(sp, x, y0, y1, c):
    for y in range(y0, y1 + 1):
        sp.img.put(x + (1 if (y - y0) in (1, 2) or (y1 - y) in (1, 2) else 0) - (1 if y0 < y < y1 and (y - y0) > 2 and (y1 - y) > 2 else 0), y, hx(c))


def bubbles(s, pts):
    for x, y in pts:
        s.put(x, y, '#e6fbff')
        s.put(x + 1, y - 1, '#aee6f4')


def tint(s, c, k, y0=0, y1=35):
    for y in range(y0, y1 + 1):
        for x in range(48):
            s.p[y][x] = blend(s.p[y][x], c, k)


# --------------------------------------------------------------------- Minnow
def minnow():
    s = scenes.water(1, 'under')
    for x, y, c in ((6, 33, '#9a8a6a'), (14, 32, '#b8a682'), (30, 33, '#8f7f60'), (38, 32, '#a8987a'), (24, 34, '#c8b892')):
        scenes.ell(s, x, y, 2.4, 1.2, c)                                                  # pebbles of the stream bed
    olive, silver, belly = '#7a8a5c', '#c8d4d8', '#f0f4f2'
    for ox, oy, k in ((-1, 7, .5), (21, 22, .45)):                                         # two more, further off
        far = layer()
        body(far, ["%s,%s %s,%s %s,%s %s,%s %s,%s %s,%s" % (ox + 14, oy + 2, ox + 10, oy + .6, ox + 5, oy + .8, ox + 3, oy + 2.2, ox + 5, oy + 3.4, ox + 10, oy + 3.6)],
             [(.4, blend(olive, '#4a9cb8', k)), (1, blend(silver, '#4a9cb8', k))], rim=.15, dith=False)
        far.blob(["%s,%s %s,%s %s,%s" % (ox + 3.4, oy + 2.2, ox, oy, ox, oy + 4.4)], blend(olive, '#4a9cb8', k))
        far.outline(blend('#1a1020', '#3f8fb0', .45))
        far.img.put(ox + 12, oy + 1, hx('#12090c'))
        far.onto(s)
    sp = layer()
    sp.blob(["12,18.4 5,13.4 6.6,18.4 5,23.6"], '#8a9a6a', '#b0bf8a', '#5a6a42')                     # tail
    sp.blob(["21,14.6 23,10.6 27,11.2 26.2,14.4"], '#8a9a6a', '#b0bf8a', '#5a6a42')                # dorsal fin
    sp.blob(["19,21.6 20.6,24.6 24,22"], '#d8c08a', '#f0dcae', '#a8905a')                            # belly fins
    shape = ["40,18 37.6,15.4 32,14 24,13.8 17,14.8 12.4,16.6 11.2,18.4 12.4,20 17,21.8 24,22.6 32,22.2 37.6,20.6"]
    m = body(sp, shape, [(.32, olive), (.6, silver), (1, belly)])
    for x in range(13, 33):                                                                      # the dark line along its side, blotched
        y = 18 if x < 28 else 17
        if (x, y) in m:
            sp.img.put(x, y, hx('#4a5850'))
            if x % 5 == 1 and x < 30:
                sp.img.put(x, y - 1, hx('#3d4a44'))
                sp.img.put(x + 1, y - 1, hx('#3d4a44'))
                sp.img.put(x + 1, y, hx('#3d4a44'))
    for x in range(16, 34, 2):
        if (x, 16) in m:
            sp.img.put(x, 16, hx('#d8c070'))                                                    # a gold line over it
    sp.blob(["31,19.6 28,22.6 31.6,21.8"], '#d8c08a', '#f0dcae', '#a8905a')                         # pectoral fin
    sp.outline(OUT)
    gill(sp, 33, 15, 20, '#8a9a8a')
    eye(sp, 35, 16, '#e8eef2')
    sp.img.put(39, 19, hx('#5a6658'))
    sp.onto(s)
    bubbles(s, ((42, 13), (44, 9), (41, 6)))
    return s


# ---------------------------------------------------------------------- Perch
def perch():
    s = scenes.water(3, 'under')
    tint(s, '#3a8a5a', .18, 0, 30)                                                               # a weedy green lake
    for x0, hgt, ph in ((8, 14, 1), (12, 9, 3), (36, 15, 0), (31, 10, 2)):
        for i in range(hgt):
            x = x0 + round(math.sin((i + ph) * .6) * 1.4)
            s.put(x, 31 - i, '#2e7a4c' if i % 3 else '#4fa064')
            if i % 4 == 1:
                s.put(x + 1, 31 - i, '#3f8f5a')
    G, GL, GD = '#8fa040', '#b8c460', '#5f6e28'
    R, RH, RL = '#e0582a', '#f88a4a', '#a03a1c'
    sp = layer()
    sp.blob(["10.6,19 4,13.4 6,19 4,25 10.6,21"], G, GL, GD)                                         # tail
    sp.blob(["14,13.4 15,7.6 17,9.4 18.6,6.8 20.6,9 22.4,6.6 24,9 25.6,7.4 26.6,12.4"], '#7a8a3a', '#a4b45a', '#4a5622')   # the spiny dorsal fin
    sp.blob(["12,14.6 12.6,10.6 15.6,12.4"], '#7a8a3a', '#a4b45a', '#4a5622')                       # its soft second fin
    sp.blob(["13,23.4 15,27.6 19,24.8"], R, RH, RL)                                                  # anal fin
    sp.blob(["24,24.6 25.6,29 29.4,25.6"], R, RH, RL)                                                # pelvic fin
    shape = ["41,19.4 38,15 32,11.6 24,10.6 17,12 12,15 9.6,18.6 9.6,21 12,23.4 18,25.4 26,25.6 34,24.4 39,22.4"]
    m = body(sp, shape, [(.3, '#6f8a30'), (.62, '#c8c050'), (1, '#f0e6b8')])
    for bx in (14, 19, 24, 29, 34):                                                              # the dark bars down its side
        for y in range(10, 24):
            for dx in (0, 1):
                x = bx + dx + (y - 10) // 7
                if (x, y) in m and (x, y + 3) in m and (x, y - 1) in m:
                    sp.img.p[y][x] = blend(sp.img.p[y][x], '#2a3a14', .55)
    sp.img.put(25, 8, hx('#1a1a28'))                                                             # the black spot on its fin
    sp.img.put(26, 9, hx('#1a1a28'))
    sp.blob(["33,20 29,23.6 33.6,22.6"], R, RH, RL)                                                  # pectoral fin
    sp.outline(OUT)
    gill(sp, 34, 13, 22, '#5f6e28')
    eye(sp, 37, 16, '#ffb040', big=False)
    sp.img.put(41, 20, hx('#5f6e28'))
    sp.img.put(40, 21, hx('#5f6e28'))
    sp.onto(s, 0, -1)
    bubbles(s, ((44, 14), (46, 10)))
    return s


# --------------------------------------------------------------- Rainbow Trout
def trout():
    s = scenes.water(2, 'under')
    for x, y, c in ((4, 33, '#8f8f9a'), (12, 32, '#b0aab8'), (20, 34, '#9a8a6a'), (35, 33, '#a8a2b0'), (44, 32, '#8a8494')):
        scenes.ell(s, x, y, 2.8, 1.4, c)                                                         # river stones
    sp = layer()
    T, TL, TD = '#7a8a58', '#a4b47a', '#4f5c36'
    sp.blob(["9,18.6 2.4,12.4 4.4,18.6 2.4,25 9,20.6"], T, TL, TD)                                   # tail, square-cut
    sp.blob(["19,12.6 21,8.4 25.6,8.8 25,12.2"], T, TL, TD)                                          # dorsal fin
    sp.blob(["11.4,13.6 12.6,11.6 14,13.2"], T, TL, TD)                                              # the little fin behind it
    sp.blob(["13,22.8 14.4,26.6 18,24.2"], '#e8a0a0', '#ffc8c8', '#b06a6a')                          # anal fin, pink
    sp.blob(["24,24 25.4,27.6 28.6,24.6"], '#e8a0a0', '#ffc8c8', '#b06a6a')
    shape = ["43,18.6 40,14.8 33,12.2 24,11.8 15,13.2 10.6,15.6 8.6,18.4 10.6,21.2 15,23.2 24,24.4 33,24 40,22"]
    m = body(sp, shape, [(.3, '#6f8250'), (.44, '#a8b48a'), (.66, '#e07888'), (1, '#eef0ee')])
    rnd = lcg(5)
    for _ in range(60):                                                                          # black speckles over the back, the stripe and the tail
        x, y = 4 + int(next(rnd) * 36), 9 + int(next(rnd) * 13)
        if (x, y) in m and (x + 1, y) in m and (x, y - 1) in m and (x, y + 2) in m:
            top = min(yy for xx, yy in m if xx == x)
            if (y - top) < 7:
                sp.img.p[y][x] = hx('#2a2a24')
    for x, y in ((4, 15), (5, 21), (6, 18), (3, 23), (7, 14)):
        sp.img.put(x, y, hx('#2a2a24'))
    sp.blob(["33,20 29.6,23.4 34,22.4"], '#e8a0a0', '#ffc8c8', '#b06a6a')                            # pectoral fin
    sp.outline(OUT)
    gill(sp, 36, 14, 21, '#c05868')
    for y in range(15, 21):                                                                      # the rosy gill cover
        if sp.img.get(37, y) != hx(OUT):
            sp.img.put(37, y, hx('#e88898'))
    eye(sp, 39, 16, '#f0d8a0')
    sp.img.put(42, 20, hx('#4f5c36'))
    sp.img.put(41, 20, hx('#4f5c36'))
    sp.onto(s, 0, -1)
    bubbles(s, ((45, 12), (43, 8)))
    return s


# ----------------------------------------------------------------------- Carp
def carp():
    s = scenes.water(6, 'under')
    tint(s, '#6a7a3a', .32, 0, 30)                                                               # a still, murky pond
    for x, w in ((4, 7), (22, 9), (38, 6)):                                                      # lily pads overhead, dark from below
        for xx in range(x, x + w):
            s.put(xx, 0, '#2a4a30')
            if xx not in (x, x + w - 1):
                s.put(xx, 1, '#2a4a30')
    B, BL, BD = '#c88a3a', '#e8b460', '#8a5a22'
    sp = layer()
    sp.blob(["9,19 2,11.6 4.8,19 2,26.6 9,21.6"], '#b0702e', '#d8964c', '#7a4a1c')                   # tail
    sp.blob(["15,13.4 18,7.4 22,6.8 33,9.8 34,12.4"], '#8a5420', '#b0763a', '#5a3410')                # the long dorsal fin
    for x in range(19, 33, 3):
        sp.img.line(x, 8 + (x - 19) // 5, x - 1, 12, hx('#5a3410'))                                    # its rays
    sp.blob(["13,24 14,28 18.6,25.4"], '#c0703a', '#e0965a', '#80461c')
    sp.blob(["25,26 26,29.6 30,26.4"], '#c0703a', '#e0965a', '#80461c')
    shape = ["43,19.6 40,15.2 34,12.2 26,11.4 18,12.6 12.6,15.4 9.6,19 11,22.6 16,25 25,26.2 34,25.4 40,23.4"]
    m = body(sp, shape, [(.28, '#9a6a2a'), (.66, B), (1, '#f0d290')], rim=.25)
    for x, y in m:                                                                               # big scales: a light rim on each, in rows
        row = y // 3
        if (x + (row % 2) * 2) % 4 == 0 and y % 3 == 0 and (x + 1, y + 1) in m and (x - 1, y - 1) in m and x < 36:
            sp.img.p[y][x] = blend(sp.img.p[y][x], '#ffe8a8', .55)
            sp.img.p[y + 1][x + 1] = blend(sp.img.p[y + 1][x + 1], '#ffe8a8', .3)
            sp.img.p[y + 1][x - 1] = blend(sp.img.p[y + 1][x - 1], '#5a3a14', .35)
    sp.blob(["33,21 29,24.6 34,23.6"], '#c0703a', '#e0965a', '#80461c')                             # pectoral fin
    sp.outline(OUT)
    gill(sp, 36, 14, 23, BD)
    eye(sp, 38, 16, '#f0c060')
    sp.img.put(43, 20, hx('#5a3a14'))                                                           # the mouth
    sp.img.put(42, 20, hx('#5a3a14'))
    sp.onto(s, 0, -1)
    for x, y in ((43, 21), (44, 22), (44, 23), (41, 22), (41, 23), (40, 24)):                     # the barbels at its mouth, bare
        s.put(x, y, '#e8b460')
    bubbles(s, ((45, 15), (44, 10), (46, 6)))
    return s


# -------------------------------------------------------------------- Catfish
def catfish():
    s = scenes.water(7, 'under')
    tint(s, '#3a3020', .45)                                                                      # a dark, muddy river bottom
    for x in range(48):
        for y in range(30, 36):
            s.put(x, y, blend(s.p[y][x], '#4a3a24', .5))
    scenes.poly(s, [(0, 26), (20, 24), (22, 27), (0, 30)], '#4a3424')                            # a sunken branch
    scenes.poly(s, [(0, 26), (20, 24), (20, 25), (0, 27)], '#6a4a30')
    sp = layer()
    D_, DL, DD = '#4a4a44', '#6a6a60', '#2a2a26'
    sp.blob(["8,18.6 2,13 3.4,18.6 2,24.6 8,21"], D_, DL, DD)                                         # rounded tail
    sp.blob(["9.4,24 30,24 28,27.4 11,26.6"], '#40403a', '#5a5a52', '#24241f')                       # the long fin under it
    sp.blob(["27,13 29,8.6 32.4,10 31.4,13"], D_, DL, DD)                                            # small dorsal fin
    shape = ["45,18.6 44,15 39,12.6 31,12.4 21,13.6 13,15.4 7.6,18 8.6,21.6 13,24 22,25.4 32,25.8 39,25 44,22.4"]
    m = body(sp, shape, [(.42, '#4a4840'), (.7, '#6a665a'), (1, '#c8c0a8')], rim=.22)
    rnd = lcg(9)
    for _ in range(40):                                                                          # mottled back
        x, y = 10 + int(next(rnd) * 32), 13 + int(next(rnd) * 6)
        if (x, y) in m and (x, y - 1) in m:
            sp.img.p[y][x] = hx('#36342e')
    sp.blob(["36,20.4 31.6,24.6 37,23.4"], D_, DL, DD)                                               # pectoral fin
    sp.outline(OUT)
    sp.img.put(40, 15, hx('#e0d8a0'))                                                            # a small eye, high on the flat head
    sp.img.put(41, 15, hx('#12090c'))
    for x in range(39, 46):                                                                      # the wide mouth
        sp.img.put(x, 20 + (1 if x < 41 else 0), hx('#24241f'))
    sp.onto(s, 0, -1)
    # the long whiskers, drawn bare over the water: two from the upper jaw sweeping back, four under the chin
    for pts in (((44, 18), (46, 16), (47, 13), (46, 10), (44, 8), (41, 7)), ((43, 18), (43, 15), (41, 12), (38, 10), (34, 9), (31, 9)),
                ((44, 21), (45, 24), (45, 27), (44, 30)), ((42, 22), (42, 25), (41, 28), (39, 31)),
                ((40, 22), (39, 25), (37, 27)), ((45, 20), (47, 21))):
        for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
            s.line(x0, y0 - 1, x1, y1 - 1, '#d8ccaa')
    return s


# --------------------------------------------------------------------- Salmon
def salmon():
    s = scenes.water(4, 'under')
    s.bands([(0, '#bfe4f4'), (5, '#a8d8ee'), (10, '#93cce6')])                                      # the sky over the river
    for x in range(48):                                                                          # the far bank: firs
        hgt = 3 + int(2.5 * abs(math.sin(x * .55))) + (2 if x % 7 == 3 else 0)
        s.rect(x, 17 - hgt, x, 18, '#3f7a54' if hgt < 6 else '#2f6644')
    s.rect(0, 19, 47, 35, '#3f9cc0')
    for y0, c in ((25, '#3a8cb0'), (30, '#2f7aa0')):
        for y in range(y0, 36):
            for x in range(48):
                if y > y0 or (x + y) % 2 == 0:
                    s.put(x, y, c)
    for x in range(48):                                                                          # white water, rushing
        y = 19 + (1 if (x * 3) % 7 < 3 else 0)
        s.put(x, y, '#ffffff')
        if (x * 5) % 9 < 4:
            s.put(x, y + 1, '#d8f2ff')
        if (x * 7) % 11 < 3:
            s.rect(x, 23 + (x % 3), x + 2, 23 + (x % 3), '#a9e1ee')
    sp = layer()
    S, SL, SD = '#b8c4cc', '#e8eef2', '#7a8894'
    sp.blob(["12.4,24 5,20.4 7.8,25.6 5.2,31 12.6,27.4"], '#8a98a4', '#b8c4cc', '#5a6874')            # the forked tail, low, still in the spray
    sp.blob(["24,11.4 23,6.6 28,7.6 28.4,11"], '#8a98a4', '#b8c4cc', '#5a6874')                      # dorsal fin
    shape = ["42,9.6 38,7.4 32,7.2 25,9.2 18,13.4 13,19 10.6,24.4 11.6,26.4 15,24 20,20.4 27,17.4 34,16 39,14.2"]
    m = body(sp, shape, [(.36, '#6a8090'), (.6, '#e0a0a8'), (1, '#f4f6f8')], rim=.25)
    top = {}
    for x, y in m:
        top[x] = min(top.get(x, y), y)
    for x in range(14, 38, 3):                                                                   # black spots on the back
        y = top[x] + 1 + (x // 3) % 2
        if (x, y) in m:
            sp.img.p[y][x] = hx('#2a3038')
    sp.blob(["30,15.6 27,20 31.6,17.4"], '#c8a0a8', '#e8c8cc', '#906870')                            # pectoral fin
    sp.outline(OUT)
    gill(sp, 36, 9, 14, '#7a6870')
    eye(sp, 39, 9, '#e8e0c0')
    sp.img.put(42, 10, hx('#5a6874'))                                                            # the hooked jaw
    sp.img.put(43, 11, hx(OUT))
    sp.img.put(42, 12, hx('#5a6874'))
    sp.onto(s)
    scenes.ell(s, 9, 32.4, 6.4, 1.8, '#a9e1ee')                                                  # where it broke the water
    scenes.ell(s, 9, 32, 4.6, 1, '#ffffff')
    for x, y in ((4, 24), (15, 22), (7, 20), (17, 26), (2, 27), (12, 18), (19, 24), (5, 17)):    # spray
        s.put(x, y, '#ffffff')
    for x, y in ((6, 22), (14, 20), (3, 25), (18, 21)):
        s.put(x, y, '#bfe8f4')
    return s


# ------------------------------------------------------------------- Sturgeon
def sturgeon():
    s = scenes.water(5, 'under')
    tint(s, '#16304a', .4, 0, 30)                                                                # the deep, dark river
    sp = layer()
    G, GL, GD = '#6a6a5e', '#8e8e80', '#40403a'
    sp.blob(["6,18 0,7 2.6,13.4 4.2,19 1.6,22.6 7,20.4"], G, GL, GD)                                 # the tail, its top lobe long, like a shark's
    sp.blob(["10,16 12,12.4 14.6,13 14.4,16"], G, GL, GD)                                            # dorsal fin, far back
    sp.blob(["10,21 12,24.6 15,22"], G, GL, GD)
    sp.blob(["24,22.6 25,25.6 28,23"], G, GL, GD)
    shape = ["47,18.6 42,16.6 36,15 28,14.4 18,15 10,16.4 5.6,17.8 5.6,19.4 10,21.2 18,22.8 28,23.4 36,23 41,21.6 44.4,20.2"]
    m = body(sp, shape, [(.45, '#4f5248'), (.72, '#767868'), (1, '#d8d4c4')], rim=.22)
    for x in range(10, 38, 4):                                                                    # rows of bony plates: along the back and the side
        for y in (min(yy for xx, yy in m if xx == x), 19):
            for p in ((x, y), (x + 1, y)):
                if p in m:
                    sp.img.p[p[1]][p[0]] = hx('#e8e4d4')
            if (x, y + 1) in m:
                sp.img.p[y + 1][x] = hx('#a8a494')
    sp.blob(["33,20.4 29,24 34,22.6"], G, GL, GD)                                                    # pectoral fin
    sp.outline(OUT)
    gill(sp, 36, 15, 22, GD)
    eye(sp, 39, 17, '#c8c4b0')
    for x, y in ((41, 21), (41, 22), (43, 21), (43, 22), (42, 23), (44, 23)):                     # the barbels under its snout
        sp.img.put(x, y, hx('#c8c0a8'))
    sp.onto(s, 0, -1)
    bubbles(s, ((44, 12), (42, 8)))
    return s


# ------------------------------------------------------------------- Arapaima
def arapaima():
    s = scenes.water(8, 'under')
    tint(s, '#5a6a2a', .4)                                                                       # the flooded forest's green-brown water
    for x0 in (3, 14, 40):                                                                       # roots coming down from above
        for y in range(0, 12 + x0 % 5):
            x = x0 + round(math.sin(y * .5 + x0) * 1.2)
            s.put(x, y, '#3a3020')
            s.put(x + 1, y, '#2a2418')
    for x in range(0, 48, 6):                                                                    # light coming down in shafts
        for y in range(0, 26):
            xx = x + y // 3
            if 0 <= xx < 48 and (xx + y) % 2 == 0:
                s.put(xx, y, blend(s.p[y][xx], '#e8f0b0', .18))
    sp = layer()
    sp.blob(["10,17 4,10.6 1.4,12.6 0,18.6 1.4,24.6 4,26.6 10,21"], '#c83a2a', '#e8604a', '#7a1a18', ld=2)   # the red tail, a fan
    sp.blob(["9,15 12,10 18,10.4 20,13.4"], '#8a3424', '#b0503a', '#5a1a14')                         # dorsal and anal fins, far back by the tail
    sp.blob(["9,22 12,27.4 18,26.8 20,23.6"], '#8a3424', '#b0503a', '#5a1a14')
    shape = ["47,17 44,13.4 38,11 28,10.4 18,11.6 10,14 6,17 6,21 10,24 18,26 28,26.4 38,25.4 44,22.6 47,20.6"]
    m = body(sp, shape, [(.4, '#4a5a48'), (.72, '#7a8670'), (1, '#c8c8b0')], rim=.2)
    for x, y in m:                                                                               # big scales, red at the edge, the more so toward the tail
        row = y // 3
        if (x + (row % 2) * 2) % 4 == 0 and y % 3 == 0 and (x - 1, y + 1) in m and (x + 1, y + 1) in m and x < 36:
            k = max(0, min(1, (34 - x) / 22))
            edge_c = blend('#9aa890', '#d83a2a', k)
            sp.img.p[y + 1][x - 1] = edge_c
            sp.img.p[y + 1][x + 1] = edge_c
            sp.img.p[y][x] = blend(edge_c, '#ffffff', .15)
    for x, y in m:                                                                               # the body reddens toward the tail
        if x < 22:
            sp.img.p[y][x] = blend(sp.img.p[y][x], '#c8402a', (22 - x) / 40)
    for k in range(5):                                                                           # rays in the tail
        sp.img.line(9, 19, 2, 12 + k * 3.4, hx('#9a2a1c'))
    sp.blob(["38,20 33,24 39,22.6"], '#6a7660', '#8a9680', '#40483a')                                # pectoral fin
    sp.outline(OUT)
    gill(sp, 38, 13, 23, '#2a3428')
    sp.img.line(10, 16, 10, 21, hx('#5a1a14'))                                                   # where the tail meets the body
    eye(sp, 42, 15, '#e0c860')
    for x in range(43, 48):                                                                      # the mouth, turned up
        sp.img.put(x, 18 - (1 if x > 45 else 0), hx('#2a3428'))
    sp.onto(s, 0, -1)
    bubbles(s, ((44, 8), (46, 4)))
    return s


CARDS = {'minnow': minnow, 'perch': perch, 'trout': trout, 'carp': carp, 'catfish': catfish, 'salmon': salmon,
         'sturgeon': sturgeon, 'arapaima': arapaima}
