"""Fish, caught at the Lake, by rarity:
    common    Minnow, Perch, Bluegill, Roach, Smelt
    basic     Rainbow Trout, Carp, Largemouth Bass, Bream, Tench
    uncommon  Catfish, Salmon, Eel, Zander, Koi
    rare      Sturgeon, Muskellunge, Mahseer, Golden Trout, Paddlefish
    superior  Arapaima, Alligator Gar, Taimen, Goliath Tigerfish, Sawfish

Real fish, each in water of its own: a clear stream bed, a weedy lake, a muddy river bottom, a river's
rapids for the salmon leaping out of them, the deep for the sturgeon, a flooded forest for the arapaima,
a garden pond for the koi, a mountain stream for the golden trout, a bayou, a river under ice, the Congo's
rapids, a mangrove estuary. The rarer, the bigger the fish and the grander its water.
Drawn like the water creatures (creatures_water.py): a Sprite per fish, shaded from the upper left and
outlined, put on a backdrop from scenes.py. What is painted straight onto the backdrop (stones, weed, roots)
stays out of the card's silhouette.
"""
import math

import scenes
from px import blend, col, hx, lcg, sparkle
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


# --------------------------------------------------------- backdrop helpers
# (painted straight on the backdrop, not pasted as sprites, so they stay out of the card's silhouette)
def stone(s, cx, cy, rx, ry, c, lit=.28, shade=.32):
    """A rounded stone or boulder: lit along its top, shaded along its foot."""
    pts = {(x, y) for y in range(36) for x in range(48) if ((x + .5 - cx) / rx) ** 2 + ((y + .5 - cy) / ry) ** 2 <= 1}
    for x, y in pts:
        c_ = col(c)
        if (x, y - 1) not in pts or ((x - 1, y) not in pts and (x - 1, y - 1) not in pts):
            c_ = blend(c_, '#ffffff', lit)
        elif (x, y + 1) not in pts or (x + 1, y) not in pts:
            c_ = blend(c_, '#101018', shade)
        s.p[y][x] = c_
    return pts


def weed(s, x0, hgt, ph, c=('#2e7a4c', '#4fa064', '#3f8f5a'), base=31, sway=1.4):
    for i in range(hgt):
        x = x0 + round(math.sin((i + ph) * .6) * sway)
        s.put(x, base - i, c[0] if i % 3 else c[1])
        if i % 4 == 1:
            s.put(x + 1, base - i, c[2])


def shafts(s, k=.18, c='#e8f0b0', step=6, y1=26):
    """Light coming down through the water in slanting shafts."""
    for x in range(-12, 48, step):
        for y in range(0, y1):
            xx = x + y // 3
            if 0 <= xx < 48 and (xx + y) % 2 == 0:
                s.put(xx, y, blend(s.p[y][xx], c, k))


def pads(s, items, c='#2a4a30'):
    """Lily pads on the surface, dark seen from below, and their stems down to the bottom."""
    for x, w, stem in items:
        for xx in range(x, x + w):
            s.put(xx, 0, c)
            if xx not in (x, x + w - 1):
                s.put(xx, 1, c)
        if stem:
            for y in range(2, 31):
                s.put(x + w // 2 + round(math.sin(y * .3 + x) * .8), y, blend(c, '#4a8a5a', .4))


def ground(s, c, top=31, speck=None):
    for y in range(top, 36):
        for x in range(48):
            s.put(x, y, blend(s.p[y][x], c, .6 if y > top else .4))
    if speck:
        for x in range(48):
            if (x * 7) % 5 == 0:
                s.put(x, top + 1 + (x % 3), speck)


def cols(m):
    top, bot = {}, {}
    for x, y in m:
        top[x] = min(top.get(x, y), y)
        bot[x] = max(bot.get(x, y), y)
    return top, bot


def scales(sp, m, hi, lo, xmax, k=(.55, .3, .35), step=4):
    """Rows of scales: a light rim on each, a dark edge under it."""
    for x, y in m:
        row = y // 3
        if (x + (row % 2) * (step // 2)) % step == 0 and y % 3 == 0 and (x + 1, y + 1) in m and (x - 1, y - 1) in m and x < xmax:
            sp.img.p[y][x] = blend(sp.img.p[y][x], hi, k[0])
            sp.img.p[y + 1][x + 1] = blend(sp.img.p[y + 1][x + 1], hi, k[1])
            sp.img.p[y + 1][x - 1] = blend(sp.img.p[y + 1][x - 1], lo, k[2])


def bars(sp, m, xs, c, k, w=2, slant=7, y0=0, y1=36):
    """Dark bars down a fish's side."""
    for bx in xs:
        for y in range(y0, y1):
            for dx in range(w):
                x = bx + dx + (y - y0) // slant
                if (x, y) in m and (x, y + 2) in m and (x, y - 1) in m:
                    sp.img.p[y][x] = blend(sp.img.p[y][x], c, k)


def speckle(sp, m, seed, n, c, ok=lambda x, y, t, b: True, box=(0, 0, 48, 36)):
    top, bot = cols(m)
    rnd = lcg(seed)
    for _ in range(n):
        x, y = box[0] + int(next(rnd) * (box[2] - box[0])), box[1] + int(next(rnd) * (box[3] - box[1]))
        if (x, y) in m and (x + 1, y) in m and (x, y - 1) in m and (x, y + 1) in m and ok(x, y, top[x], bot[x]):
            sp.img.p[y][x] = hx(c) if isinstance(c, str) else c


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


# ------------------------------------------------------------------- Bluegill
def bluegill():
    s = scenes.water(9, 'under')
    tint(s, '#4a9a5a', .16, 0, 30)                                                               # a warm, shallow pond
    pads(s, ((3, 8, True), (20, 10, False), (36, 9, True)))
    for x0, hgt, ph in ((10, 8, 1), (30, 6, 2)):
        weed(s, x0, hgt, ph)
    sp = layer()
    F, FL, FD = '#6a7a5a', '#94a47a', '#3f4a36'
    sp.blob(["12,18.6 4.6,12.6 6.6,18.6 4.6,24.8 12,19.8"], F, FL, FD)                               # tail
    sp.blob(["33,10.6 31.6,6.6 29.6,6.2 27,5.6 24,5.2 20,5.4 16.6,7.2 13.4,11.6 14,13.6"], F, FL, FD)    # one long dorsal fin, spiny in front
    for x in range(18, 32, 2):
        sp.img.put(x, 5 + (1 if x > 27 else 0), hx('#9aaa80'))                                        # its spines
    sp.blob(["14,24 15.6,28.6 21,29.6 26,26.4"], F, FL, FD)                                           # anal fin
    shape = ["40.6,18.4 38.6,14.4 34.6,11.2 28,9.4 21,9.6 15.4,11.8 12,15.2 11,18.6 12,22 15.4,25 21,27.2 28,27.6 34.6,25.6 38.6,22.4"]
    m = body(sp, shape, [(.3, '#4f6a5e'), (.6, '#7e9a72'), (1, '#d8c070')], rim=.25)
    for x, y in m:                                                                               # an orange breast
        if y > 21 and x > 24:
            sp.img.p[y][x] = blend(sp.img.p[y][x], '#f08a30', min(.7, (y - 21) * .12 + (x - 24) * .02))
    bars(sp, m, (15, 19, 23, 27, 31), '#2e4038', .3, w=2, slant=99, y0=8, y1=24)
    sp.blob(["33,20 29.6,23 34,22.4"], '#c8b070', '#e8d498', '#8a7448')                             # pectoral fin
    sp.outline(OUT)
    gill(sp, 34, 13, 23, '#3f4a36')
    for x, y in ((33, 16), (34, 16), (33, 17), (34, 17), (33, 18), (32, 17)):                     # the black ear flap
        sp.img.put(x, y, hx('#14101a'))
    for x, y in ((36, 21), (37, 21), (38, 20), (35, 22), (37, 22), (38, 22)):                     # the blue lines on its cheek and chin
        sp.img.put(x, y, hx('#5a9ad8'))
    eye(sp, 37, 15, '#d8c070')
    sp.img.put(40, 18, hx('#3f4a36'))
    sp.onto(s, 0, -1)
    bubbles(s, ((44, 12), (45, 7)))
    return s


# ---------------------------------------------------------------------- Roach
def roach():
    s = scenes.water(10, 'under')
    for x, y, c in ((5, 33, '#a8986e'), (16, 32, '#8f8a7a'), (27, 33, '#b0a282'), (39, 33, '#9a9282'), (46, 32, '#a8a090')):
        stone(s, x, y, 2.6, 1.3, c)                                                              # the gravel of a slow river
    for ox, oy in ((2, 6), (28, 27)):                                                             # more of the shoal, further off
        far = layer()
        body(far, ["%s,%s %s,%s %s,%s %s,%s %s,%s %s,%s" % (ox + 14, oy + 2, ox + 10, oy + .4, ox + 5, oy + .6, ox + 3, oy + 2, ox + 5, oy + 3.6, ox + 10, oy + 3.8)],
             [(.4, '#3f8fae'), (1, '#7ab8cc')], rim=.12, dith=False)
        far.blob(["%s,%s %s,%s %s,%s" % (ox + 3.4, oy + 2, ox, oy - .4, ox, oy + 4.4)], '#6a9aa8')
        far.outline(blend('#1a1020', '#3f8fb0', .45))
        far.img.put(ox + 12, oy + 1, hx('#c8402a'))
        far.onto(s)
    R, RH, RL = '#d85a36', '#f08a5a', '#983a22'
    sp = layer()
    sp.blob(["11,18.6 3.6,12 6,18.6 3.6,25.2 11,19.8"], '#9a7a6a', '#c09a88', '#6a4a40')                # tail, forked, reddish grey
    sp.blob(["22.6,12.4 23.6,8.4 26,8 29,12"], '#8a7468', '#b09488', '#5a4a44')                           # dorsal fin
    sp.blob(["15,22.6 15.6,27.2 20,23.4"], R, RH, RL)                                                # anal fin, red
    sp.blob(["24,24 25,27.8 28.4,24.4"], R, RH, RL)                                                  # pelvic fin, red
    shape = ["41,18.6 38.4,15 33,12.4 25,11.6 17,12.8 12.4,15.4 10.4,18.4 12,21.4 17,23.6 25,24.8 33,24 38.4,21.8"]
    m = body(sp, shape, [(.3, '#4a5a72'), (.62, '#c4ccd8'), (1, '#f4f6f8')])
    scales(sp, m, '#ffffff', '#6a7a90', 34, k=(.4, .2, .25))
    sp.blob(["33,19.6 29.4,22.8 34,22"], R, RH, RL)                                                  # pectoral fin
    sp.outline(OUT)
    gill(sp, 34, 13, 22, '#6a7a90')
    sp.img.rect(36, 15, 38, 17, hx('#e0402a'))                                                   # the red eye it is known by
    sp.img.put(37, 16, hx('#12090c'))
    sp.img.put(37, 15, hx('#ff9a7a'))
    sp.img.put(41, 19, hx('#4a5a72'))
    sp.onto(s, 0, -1)
    bubbles(s, ((44, 13), (45, 9)))
    return s


# ---------------------------------------------------------------------- Smelt
def smelt():
    s = scenes.water(11, 'under')
    tint(s, '#4a7ac0', .22, 0, 30)                                                               # a cold, clear lake
    for x, y, c in ((7, 33, '#8a96a8'), (21, 33, '#9aa4b4'), (34, 32, '#7e8a9c'), (44, 33, '#a0a8b8')):
        stone(s, x, y, 2.8, 1.4, c)
    for ox, oy, k in ((1, 4, .55), (25, 5, .5), (4, 26, .5), (30, 27, .45)):                     # the shoal it swims in
        far = layer()
        body(far, ["%s,%s %s,%s %s,%s %s,%s %s,%s" % (ox + 15, oy + 1.6, ox + 11, oy + .4, ox + 4, oy + .8, ox + 4, oy + 2.6, ox + 11, oy + 3)],
             [(.45, blend('#6a9a90', '#3f7ab0', k)), (1, blend('#e0f0f4', '#3f7ab0', k))], rim=.1, dith=False)
        far.blob(["%s,%s %s,%s %s,%s" % (ox + 4.4, oy + 1.7, ox + 1, oy, ox + 1, oy + 3.4)], blend('#6a9a90', '#3f7ab0', k))
        far.outline(blend('#1a1020', '#3f7ab0', .45))
        far.img.put(ox + 13, oy + 1, hx('#12090c'))
        far.onto(s)
    sp = layer()
    T_, TL, TD = '#8aaaa0', '#b8d4cc', '#5a7a72'
    sp.blob(["11,18.4 4,13.4 6.4,18.4 4,23.6 11,19.4"], T_, TL, TD)                                   # forked tail
    sp.blob(["21,15.4 22.6,11.6 25.4,12 25,15.2"], T_, TL, TD)                                       # dorsal fin
    sp.blob(["13.4,15.8 14.2,13.8 15.6,15.6"], T_, TL, TD)                                           # the little fin behind it
    sp.blob(["16,21.4 17,24.4 21,21.8"], T_, TL, TD)
    shape = ["42,17.4 39.4,15.6 33,14.4 24,14.2 16,15.2 11.6,17 10.4,18.4 11.6,19.8 16,21.6 24,22.6 33,22.2 39.4,20.4 42.4,19"]
    m = body(sp, shape, [(.34, '#6a9a8a'), (.46, '#cfe8ea'), (.6, '#a8d0f0'), (1, '#f4fafc')], rim=.22)
    for x in range(12, 38):                                                                      # the silver band, shining violet
        if (x, 18) in m:
            sp.img.put(x, 18, hx('#f8ffff' if x % 3 else '#d8c8f0'))
    speckle(sp, m, 4, 24, '#4a6a62', ok=lambda x, y, t, b: y - t < 2)
    sp.outline(OUT)
    gill(sp, 35, 15, 21, '#6a8a90')
    eye(sp, 38, 16, '#e8eef2', big=True)
    for x in range(39, 44):                                                                      # the big mouth, its jaw jutting
        sp.img.put(x, 19, hx('#3a4a50'))
    sp.img.put(43, 20, hx(OUT))
    sp.onto(s, 0, -1)
    bubbles(s, ((45, 13), (43, 10)))
    return s


# ------------------------------------------------------------ Largemouth Bass
def bass():
    s = scenes.water(12, 'under')
    tint(s, '#4a8a4a', .22, 0, 30)                                                               # a weedy summer lake
    pads(s, ((0, 7, False), (14, 9, True), (33, 8, False)))
    for y in range(26, 31):                                                                      # a sunken log
        for x in range(0, 22 - (y - 26)):
            s.put(x, y, '#4a3a28' if y > 26 else '#6a5236')
    for x in range(2, 20, 5):
        s.put(x, 28, '#3a2c1e')
    for x0, hgt, ph in ((28, 14, 0), (32, 9, 2), (44, 16, 1), (39, 11, 3)):
        weed(s, x0, hgt, ph)
    G, GL, GD = '#5a7a3a', '#84a45a', '#34481e'
    sp = layer()
    sp.blob(["10.6,18.4 2.6,11.6 5,18.6 2.6,25.6 10.6,20.6"], G, GL, GD)                               # tail
    sp.blob(["33.6,12 32,7.2 30.4,7.4 29,6.8 27.4,7.6 25.6,8 24,9.4 22.4,12"], G, GL, GD)           # the spiny dorsal fin
    sp.blob(["22.6,12 21.6,7.6 18,7.2 13.6,13.2"], G, GL, GD)                                        # and the soft one behind its notch
    sp.blob(["13,23 14.6,27.6 19.6,24.6"], G, GL, GD)                                                # anal fin
    sp.blob(["26,25 27,29 30.4,25.4"], G, GL, GD)                                                    # pelvic fin
    shape = ["43.4,16.6 41,13.4 35,11.2 27,11 19,12 13,14.6 9.6,17.8 10,20.6 13,23 20,25.4 28,26 35,25.2 40,23 43.6,21"]
    m = body(sp, shape, [(.32, '#3f6a2a'), (.6, '#8aa850'), (1, '#ecead0')], rim=.22)
    rnd = lcg(12)
    for x in range(11, 37):                                                                      # the dark, ragged band along its side
        y0 = 18 + (1 if x < 20 else 0)
        h = 2 + (1 if next(rnd) < .5 else 0)
        for y in range(y0 - h // 2, y0 + h - h // 2):
            if (x, y) in m:
                sp.img.p[y][x] = blend(sp.img.p[y][x], '#1e2a12', .7)
    sp.blob(["33,20.6 29,24 34,23"], '#7a8a4a', '#a4b46a', '#4a5622')                                 # pectoral fin
    sp.outline(OUT)
    gill(sp, 34, 13, 23, GD)
    eye(sp, 37, 14, '#d8a040')
    for x in range(35, 45):                                                                      # the big mouth, back past the eye
        sp.img.put(x, 19 + (1 if x < 38 else 0), hx('#1e2a12'))
    sp.img.put(44, 18, hx(OUT))
    sp.img.put(35, 18, hx('#1e2a12'))
    sp.onto(s, 0, -1)
    bubbles(s, ((46, 12), (45, 8)))
    return s


# ---------------------------------------------------------------------- Bream
def bream():
    s = scenes.water(13, 'under')
    tint(s, '#7a7040', .36)                                                                      # a slow, silty river
    ground(s, '#6a5a3a', speck='#8a7a52')
    for x, top in ((3, 10), (6, 14), (44, 12), (41, 16)):                                        # reed stems coming down
        for y in range(0, top):
            s.put(x + (y // 6) % 2, y, '#4a5a30')
    rnd = lcg(13)
    for _ in range(14):                                                                          # silt in the water
        s.put(int(next(rnd) * 48), int(next(rnd) * 30), '#a8a070')
    B, BL, BD = '#5a5448', '#7a7464', '#36322a'
    sp = layer()
    sp.blob(["11.6,18.4 2.4,8.6 6.2,18.4 1.6,29 11.6,20.6"], B, BL, BD)                               # deep-forked tail, its low lobe longer
    sp.blob(["26,7.6 22.6,1.6 20.4,2.4 18.6,9.6"], B, BL, BD)                                        # tall dorsal fin
    sp.blob(["13,23.4 15.6,30.4 24,32 28.6,28.6"], B, BL, BD)                                        # the long anal fin
    sp.blob(["30,27.4 30.4,31.6 33.6,28"], B, BL, BD)
    shape = ["40.4,18.4 38.4,14.4 34,10.4 28,7.4 22,6.8 17,8.6 13,12.6 10.6,17.6 11.6,20.8 15,24.6 20,28 26,29.6 32,28.6 37,24.6 40,21"]
    m = body(sp, shape, [(.25, '#5a5438'), (.6, '#b89a58'), (1, '#e8d8a8')], rim=.22)
    scales(sp, m, '#f0d898', '#5a4a28', 36, k=(.4, .25, .3))
    sp.blob(["34,21 30.6,25 35,23.6"], B, BL, BD)                                                    # pectoral fin
    sp.outline(OUT)
    gill(sp, 34, 12, 25, '#6a5a38')
    eye(sp, 36, 15, '#d8c8a0')
    sp.img.put(41, 19, hx('#4a3a20'))                                                            # the small mouth, pointing down
    sp.img.put(41, 20, hx(OUT))
    sp.onto(s, 0, -1)
    bubbles(s, ((45, 10), (44, 6)))
    return s


# ---------------------------------------------------------------------- Tench
def tench():
    s = scenes.water(14, 'under')
    tint(s, '#2a4a24', .42)                                                                      # a dark, weedy pond
    ground(s, '#3a3020', speck='#5a4a30')
    pads(s, ((5, 9, True), (30, 10, True)), '#1e3a22')
    for x0, hgt, ph in ((1, 20, 0), (4, 14, 2), (44, 22, 1), (47, 15, 3), (40, 12, 4), (22, 6, 1)):
        weed(s, x0, hgt, ph, ('#2a5a30', '#3f7a3a', '#33683a'))
    G, GL, GD = '#3a5a2a', '#5a7a3a', '#1e3218'
    sp = layer()
    sp.blob(["11,19 4.6,12 2.6,14.6 2,19 2.6,23.4 4.6,26 11,20.4"], G, GL, GD, ld=2)                  # the broad, rounded tail
    sp.blob(["25,12.6 23.6,7.4 20,7 17,12.8"], G, GL, GD)                                            # rounded dorsal fin
    sp.blob(["14,23 14.6,27.6 19.6,25.6 20,23.6"], G, GL, GD)                                        # anal fin
    sp.blob(["25.6,24.6 25,29.4 29.6,28.4 30,25"], G, GL, GD)                                        # the big pelvic fin
    shape = ["42.4,19 40.4,15.6 34,13 26,12.4 18,13.4 13,16 10.6,19 13,22.6 18,24.6 26,25.6 34,24.8 40.4,22.6"]
    m = body(sp, shape, [(.3, '#2e4a22'), (.62, '#5e7e30'), (1, '#c8b450')], rim=.2)
    for x, y in m:                                                                               # its slimy sheen
        if (x * 3 + y * 5) % 17 == 0 and y < 19:
            sp.img.p[y][x] = blend(sp.img.p[y][x], '#c8e090', .4)
    sp.blob(["34,20.6 30.4,24 35,23"], G, GL, GD)                                                    # pectoral fin
    sp.outline(OUT)
    gill(sp, 35, 14, 23, GD)
    sp.img.rect(37, 16, 38, 17, hx('#e05a2a'))                                                   # the small red eye
    sp.img.put(38, 17, hx('#12090c'))
    sp.img.put(42, 19, hx(GD))
    sp.img.put(41, 20, hx(GD))
    sp.onto(s, 0, -1)
    s.put(41, 20, '#c8b060')                                                                     # a little barbel at the corner of its mouth
    s.put(41, 21, '#c8b060')
    bubbles(s, ((45, 13), (44, 9), (46, 5)))
    return s


# ------------------------------------------------------------------------ Eel
def eel():
    s = scenes.water(15, 'under')
    tint(s, '#14203a', .5)                                                                       # a river bed at night
    for x, y in ((6, 3), (19, 6), (33, 2), (42, 8), (27, 9)):                                    # moonlight glinting off the surface
        s.put(x, y, '#8ab0d0')
    for cx, cy, rx, ry, c in ((4, 32, 6, 3.4, '#4a5060'), (17, 33, 5, 2.6, '#3e4454'), (30, 32.6, 6.6, 3.2, '#525868'),
                              (43, 31.6, 5.4, 3.8, '#464c5c'), (11, 30.6, 3, 2, '#5a6070')):
        stone(s, cx, cy, rx, ry, c, lit=.2, shade=.35)                                           # stones to hide among
    # its body is laid along a wavy line: each pixel is coloured by how far it lies from that line, and on which side
    env = lambda x: 1 if x < 30 else max(.3, 1 - (x - 30) / 20)
    line = [(x, 18 + 6 * math.sin((x - 4) * .2) * env(x)) for x in (4 + i * .25 for i in range(161))]
    thick = lambda x: .9 + 2.3 * min(1, (x - 4) / 32) if x <= 41 else 3.2 - (x - 41) * .7
    sp = layer()
    fin = {}
    for py in range(36):
        for px_ in range(48):
            fx, fy = px_ + .5, py + .5
            i = min(range(len(line)), key=lambda k: (fx - line[k][0]) ** 2 + (fy - line[k][1]) ** 2)
            (x, y), (x2, y2) = line[i], line[min(i + 1, len(line) - 1)] if i + 1 < len(line) else line[i - 1]
            d = math.hypot(fx - x, fy - y)
            if i + 1 >= len(line):
                x2, y2 = 2 * x - x2, 2 * y - y2
            w = ((fx - x) * (y2 - y) - (fy - y) * (x2 - x)) / (math.hypot(x2 - x, y2 - y) or 1)     # which side: > 0 its back
            t = thick(x)
            if d <= t:
                k = w / t
                c = '#e0d070' if k < -.4 else '#7a7a34' if k < .1 else '#3e4020' if k < .7 else '#2a2c16'
                sp.img.p[py][px_] = hx(c)
                if k > .75 and (px_ + py) % 2 == 0:
                    sp.img.p[py][px_] = hx('#5a5c30')                                             # light along its back
            elif d <= t + 1.5 and x < 31 and i > 2:
                fin[(px_, py)] = True
    for (x, y) in fin:                                                                           # one fin all round its back half
        sp.img.p[y][x] = hx('#4a5a48' if (x + y) % 3 else '#6a7a5e')
    yh = 18 + 6 * math.sin(40 * .2) * env(44)
    sp.blob(["39,%s 36.4,%s 39.6,%s" % (yh + 1.4, yh + 4.6, yh + 3.4)], '#7a7448', '#9a9460', '#4a4628')   # pectoral fin
    sp.outline(OUT)
    yh = round(yh)
    eye(sp, 41, yh - 2, '#e0d8a0')                                                               # a small eye
    for x in range(42, 47):
        sp.img.put(x, yh, hx('#24200f'))                                                         # the mouth
    sp.onto(s, 0, 0)
    bubbles(s, ((46, 15), (45, 11)))
    return s


# --------------------------------------------------------------------- Zander
def zander():
    s = scenes.water(16, 'under')
    tint(s, '#3a5248', .38)                                                                      # a deep, dim lake
    ground(s, '#4a4a3a', speck='#6a6a58')
    for dy in (0, 1, 2):                                                                         # a sunken branch behind it
        s.line(27, 30 + dy // 2, 47, 22 + dy, '#3a2e24' if dy else '#4e3e30')
    for x, y in ((38, 25), (34, 27), (42, 22)):
        s.line(x, y, x - 2, y - 4, '#3a2e24')
    for x0, hgt, ph in ((3, 13, 0), (7, 8, 2)):
        weed(s, x0, hgt, ph, ('#2a5a44', '#3a7a5a', '#336a4e'))
    G, GL, GD = '#7a8c80', '#a4b4a8', '#4a5a50'
    sp = layer()
    sp.blob(["10.4,18.4 3,11.6 5.4,18.4 3,25.4 10.4,19.8"], G, GL, GD)                                # forked tail
    sp.blob(["35,13.6 33.6,8.4 31,8 28.6,8.6 26.6,9.4 24.6,13"], G, GL, GD)                          # the spiny dorsal fin
    sp.blob(["23.6,13 22.4,9.6 18,9.6 14.6,14.6"], G, GL, GD)                                        # and the soft one behind it
    sp.blob(["14,22.6 15,26.6 20,24"], G, GL, GD)
    sp.blob(["27,23.6 28,27.4 31.6,24"], G, GL, GD)
    for x in range(26, 35, 2):
        sp.img.line(x, 9, x - 1, 13, hx('#566a5c'))                                               # its spines
    for x, y in ((27, 11), (29, 10), (31, 11), (33, 10), (30, 12), (25, 12), (20, 11), (17, 12), (22, 12), (5, 15), (6, 21), (7, 18), (4, 13), (4, 23)):
        sp.img.put(x, y, hx('#1e2218'))                                                         # rows of black spots on the fins
    shape = ["45.4,18.6 42,15.6 36,13.4 27,12.6 18,13.4 12.4,15.6 9.6,18.4 12.4,21 18,23 27,24 36,23.4 42,21.4"]
    m = body(sp, shape, [(.3, '#4f5e4e'), (.6, '#a8b4a4'), (1, '#eef0e8')], rim=.22)
    bars(sp, m, (13, 17, 21, 25, 29, 33), '#2e382c', .32, w=2, slant=99, y0=12, y1=20)
    sp.blob(["35,20 31,23 36,22.4"], G, GL, GD)                                                      # pectoral fin
    sp.outline(OUT)
    gill(sp, 37, 14, 22, '#566256')
    eye(sp, 40, 15, '#f0f4e0', big=True)                                                         # the big glassy eye it hunts by at dusk
    sp.img.put(42, 15, hx('#c8d8c0'))
    for x in range(38, 46):
        sp.img.put(x, 19, hx('#2a2e24'))                                                         # the mouth
    sp.onto(s, 0, -1)
    for x, y in ((44, 19), (41, 19)):                                                            # fangs
        s.put(x, y, '#ffffff')
    bubbles(s, ((46, 11),))
    return s


# ------------------------------------------------------------------------ Koi
def koi():
    s = scenes.water(17, 'under')
    tint(s, '#38b0a0', .2, 0, 30)                                                                # a clear garden pond
    s.rect(0, 30, 47, 35, '#8a8a84')
    for cx, cy, rx, ry, c in ((3, 32, 4, 2.6, '#9a9890'), (11, 33, 4.4, 2.4, '#7a7872'), (20, 32.4, 4, 2.6, '#a4a098'),
                              (28, 33, 4.6, 2.4, '#8a8880'), (37, 32.2, 4.2, 2.8, '#9c988e'), (45, 33, 4, 2.4, '#7e7c76')):
        stone(s, cx, cy, rx, ry, c)                                                              # round stones laid on its floor
    pads(s, ((1, 9, False), (34, 11, True)), '#2a5a3a')
    for x, y in ((5, 0), (4, 0), (6, 0), (5, 1)):                                                # a lotus on a pad, pink through the water
        s.put(x, y, '#f0a0c0')
    sp = layer()
    W_, WL, WD = '#e8e6e0', '#ffffff', '#b0aea8'
    sp.blob(["11,19 2,11 1,15 2.4,19 1,23 2,27 11,21"], W_, WL, WD)                                  # its long tail
    sp.blob(["16,13.6 18,8.4 24,7.6 31,10 32,12.4"], W_, WL, WD)                                     # dorsal fin
    sp.blob(["13,23.6 13.6,27.6 18,25"], W_, WL, WD)
    sp.blob(["26,25.4 26.4,29.6 30,26"], W_, WL, WD)
    for x, y in ((3, 13), (3, 25), (4, 16), (4, 22), (6, 15), (6, 23)):
        sp.img.put(x, y, hx('#f8c8a0'))                                                         # an orange blush in the tail
    shape = ["43,19.4 40.6,15.6 35,12.6 27,11.6 19,12.6 13,15.4 10,19 12,22.4 17,24.6 26,26 34,25.4 40.4,23"]
    m = body(sp, shape, [(.5, '#f6f4ee'), (1, '#e4e0d6')], rim=.18)
    top, _ = cols(m)
    for cx, cy, rx, ry in ((36.6, 14, 3.6, 2.8), (25, 14, 6.4, 3.6), (15, 17.6, 3, 2.6), (30, 21, 2.6, 1.6)):     # red patches (kohaku)
        for x, y in m:
            if ((x + .5 - cx) / rx) ** 2 + ((y + .5 - cy) / ry) ** 2 <= 1:
                sp.img.p[y][x] = hx('#e8461e' if y > top[x] else '#ff7a4a')
    for cx, cy in ((28, 17), (20, 13), (33, 15)):                                                # and a few black ones (sanke)
        for x, y in ((cx, cy), (cx + 1, cy), (cx, cy + 1)):
            if (x, y) in m:
                sp.img.p[y][x] = hx('#1e1a1e')
    sp.blob(["33,20.4 29,24.6 34,23"], W_, WL, WD)                                                   # pectoral fin
    sp.outline(OUT)
    gill(sp, 35, 14, 23, '#c8c4bc')
    eye(sp, 38, 16, '#e8d8b0')
    sp.img.put(42, 20, hx('#a87a6a'))                                                            # the mouth
    sp.img.put(43, 20, hx('#a87a6a'))
    sp.onto(s, 0, -1)
    for x, y in ((43, 21), (44, 22), (41, 22), (41, 23)):                                       # barbels
        s.put(x, y, '#f0e0c8')
    bubbles(s, ((45, 14), (44, 9), (46, 5)))
    return s


# ---------------------------------------------------------------- Muskellunge
def muskie():
    s = scenes.water(18, 'under')
    tint(s, '#3a7a6a', .2, 0, 30)                                                                # a clear northern lake
    shafts(s, .16, '#e8f8e0', 7)
    for cx, cy, rx, ry, c in ((6, 31, 7, 4.4, '#7a7a80'), (40, 31.4, 8, 4, '#6a6a74'), (24, 33, 5, 2.4, '#8a8890')):
        stone(s, cx, cy, rx, ry, c)                                                              # granite boulders
    for x0, hgt, ph in ((15, 15, 0), (30, 12, 2), (33, 17, 1)):                                  # cabbage weed, broad-leaved
        weed(s, x0, hgt, ph, ('#3a8a4a', '#5aaa5a', '#4a9a52'))
        for i in range(2, hgt, 4):
            x = x0 + round(math.sin((i + ph) * .6) * 1.4)
            s.put(x - 1, 31 - i, '#5aaa5a')
            s.put(x + 2, 30 - i, '#4a9a52')
    F, FL, FD = '#9a6a3a', '#c08a52', '#643e1e'
    sp = layer()
    sp.blob(["6,18.8 0,11 2.2,18.8 0,26.6 6,20"], F, FL, FD)                                          # tail, its lobes pointed
    sp.blob(["15.4,15.2 12,10 9,10.6 7.6,16.4"], F, FL, FD)                                          # dorsal and anal fins, far back
    sp.blob(["15,22.6 12,27.6 9,27 7.6,21.6"], F, FL, FD)
    sp.blob(["27,23 27.6,26.6 31,23.4"], F, FL, FD)
    for x, y in ((10, 12), (12, 13), (11, 25), (13, 24), (3, 15), (2, 22), (4, 18)):
        sp.img.put(x, y, hx('#3a2412'))                                                         # dark spots on the fins
    shape = ["47.6,18.6 44,17.4 39,15.8 33,14.6 24,14.2 14,14.8 8,16.2 5,17.6 5,20 8,21.6 14,23 24,23.8 33,23.4 39,22.2 44,20.6 47.6,19.6"]
    m = body(sp, shape, [(.32, '#5a6a3a'), (.66, '#b8b47a'), (1, '#f0ecd8')], rim=.22)
    for bx in range(8, 36, 3):                                                                   # the tiger bars it is named for
        for y in range(14, 23):
            x = bx + (1 if (y + bx) % 4 < 2 else 0)
            if (x, y) in m and (x, y - 1) in m and (x, y + 2) in m:
                sp.img.p[y][x] = blend(sp.img.p[y][x], '#2e3a1a', .6)
    sp.blob(["35,20.6 31,24 36,22.6"], F, FL, FD)                                                    # pectoral fin
    sp.outline(OUT)
    gill(sp, 36, 15, 22, '#3a4422')
    eye(sp, 40, 16, '#e8d070')
    for x in range(36, 48):                                                                      # the long mouth, the duck's bill
        sp.img.put(x, 19, hx('#2e3a1a'))
    sp.onto(s, 0, -1)
    for x in range(38, 47, 2):                                                                   # and its teeth
        s.put(x, 17, '#ffffff')
    bubbles(s, ((45, 10), (43, 6)))
    return s


# -------------------------------------------------------------------- Mahseer
def mahseer():
    s = scenes.water(19, 'under')
    tint(s, '#2a8aa0', .2)                                                                       # a Himalayan river, clear and fast
    for x in range(48):                                                                          # white water rushing overhead
        for y in range(0, 3 + (x * 3) % 4 // 2):
            s.put(x, y, '#e8f8ff' if (x + y) % 3 else '#a8e0f0')
        if (x * 7) % 9 < 3:
            s.rect(x, 4 + x % 3, x + 2, 4 + x % 3, '#c8f0fa')
    shafts(s, .12, '#ffffff', 5)
    for cx, cy, rx, ry, c in ((-1, 26, 8, 9, '#5a6a78'), (47, 24, 7, 10, '#4e5e6c'), (14, 32, 6, 3.4, '#6a7a88'),
                              (33, 32.6, 7, 3.2, '#5e6e7c'), (24, 34, 4, 2, '#7a8896')):
        stone(s, cx, cy, rx, ry, c)                                                              # boulders the river has rolled round
    G, GL, GD = '#d8782a', '#f8a050', '#904818'
    sp = layer()
    sp.blob(["10,19 1,8.4 4.6,19 1,29.6 10,21"], G, GL, GD)                                          # the great forked tail
    sp.blob(["26,11 25,4.6 22.6,4.4 19,11.6"], '#a8702a', '#d09a48', '#6a4418')                       # dorsal fin
    sp.blob(["13,23.6 13.6,28.6 18.6,25"], G, GL, GD)
    sp.blob(["25,25.6 25.6,30 29.6,26"], G, GL, GD)
    shape = ["44,19.4 41,15 34,11.6 26,10.6 18,11.8 12.6,15 9.6,18.8 12,22.6 17,25 25,26.4 34,25.8 40.4,23.4"]
    m = body(sp, shape, [(.26, '#6a7040'), (.5, '#e0b040'), (.78, '#f0cc60'), (1, '#f8e8b0')], rim=.25)
    for x, y in m:                                                                               # the big scales it is known for, each rimmed
        row = y // 4
        if (x + (row % 2) * 3) % 6 == 0 and y % 4 == 0 and x < 36:
            for q, k, c in (((x, y), .5, '#fff4c0'), ((x - 1, y + 1), .45, '#7a5418'), ((x + 1, y + 1), .45, '#7a5418'),
                            ((x - 2, y + 2), .3, '#7a5418'), ((x + 2, y + 2), .3, '#7a5418')):
                if q in m:
                    sp.img.p[q[1]][q[0]] = blend(sp.img.p[q[1]][q[0]], c, k)
    sp.blob(["33,21 29,24.6 34,23.4"], G, GL, GD)                                                    # pectoral fin
    sp.outline(OUT)
    gill(sp, 35, 13, 23, '#8a6420')
    eye(sp, 38, 15, '#f0d070')
    sp.img.rect(42, 20, 44, 21, hx('#e8a878'))                                                   # its thick, fleshy lips
    sp.img.put(44, 19, hx('#e8a878'))
    sp.img.put(43, 20, hx('#7a3a20'))
    sp.onto(s, 0, -1)
    for x, y in ((42, 21), (42, 22), (41, 23), (44, 21), (45, 22)):                             # barbels
        s.put(x, y, '#f0c898')
    for x, y in ((36, 9), (20, 13), (29, 12)):                                                   # gold catching the light
        sparkle(s, x, y, hx('#ffffff'), hx('#ffe8a0'))
    return s


# --------------------------------------------------------------- Golden Trout
def golden_trout():
    s = scenes.water(20, 'under')
    s.bands([(0, '#9ad0f0'), (3, '#b4dcf4'), (6, '#c8e6f6')])                                      # a high mountain sky
    for x in range(48):                                                                          # granite peaks with snow
        h, lit = max((hp - abs(x - px_) * .8, x <= px_) for px_, hp in ((7, 8), (20, 6.4), (32, 9.6), (44, 7)))
        top = 11 - round(h)
        s.rect(x, top, x, 10, '#9a98b0' if lit else '#7a7890')
        s.rect(x, top, x, top + (2 if h > 6 else 0), '#ffffff' if lit else '#d8e0ee')
    s.rect(0, 11, 47, 35, '#4ab0c8')
    for y0, c in ((18, '#3aa0bc'), (24, '#2e8eae'), (29, '#287ea0')):
        for y in range(y0, 36):
            for x in range(48):
                if y > y0 or (x + y) % 2 == 0:
                    s.put(x, y, c)
    for x in range(48):                                                                          # the stream's surface
        s.put(x, 11, '#ffffff' if (x * 5) % 7 < 3 else '#bfeaf4')
    for cx, cy, rx, ry, c in ((4, 34, 4, 2.6, '#b07a6a'), (13, 34.4, 3.6, 2.4, '#8a8aa0'), (22, 34, 4, 2.6, '#c8a070'),
                              (31, 34.6, 3.6, 2.2, '#9a7a8a'), (39, 34, 4, 2.6, '#a0a0b0'), (46, 34.4, 3, 2.4, '#c08a6a')):
        stone(s, cx, cy, rx, ry, c, lit=.2, shade=.25)                                           # a bed of bright pebbles
    sp = layer()
    O, OL, OD = '#e86a2a', '#ff9a50', '#a04018'
    sp.blob(["9,21.6 2,15.4 4,21.6 2,27.6 9,23"], '#c8a040', '#e8c060', '#8a6a20')                    # tail, square-cut
    sp.blob(["20,16 21.4,11.8 25.6,12 25.4,15.6"], '#b8a040', '#d8c060', '#7a6a20')                     # dorsal fin, spotted
    sp.blob(["13,25 14,28.8 18,26.6"], O, OL, OD)
    sp.blob(["24,26.4 25,30 28.6,26.6"], O, OL, OD)
    for x, y in ((14, 27), (25, 28)):                                                            # the lower fins tipped white, edged black
        sp.img.put(x, y, hx('#ffffff'))
    for x, y in ((15, 27), (26, 28), (22, 13), (24, 14)):
        sp.img.put(x, y, hx('#1a1020'))
    shape = ["44,21 40.6,17.6 33,15.4 24,15 15,16.2 10.6,18.4 8.6,21.2 10.6,23.8 15,25.8 24,26.8 33,26.4 40.6,24.4"]
    m = body(sp, shape, [(.22, '#8a9440'), (.44, '#f8d040'), (.58, '#e8482c'), (.78, '#f8d040'), (1, '#ff6a30')], rim=.25, dith=False)
    for cx in range(13, 36, 4):                                                                  # dusky parr marks along its side
        for x, y in m:
            if ((x + .5 - cx) / 1.3) ** 2 + ((y + .5 - 21) / 2.4) ** 2 <= 1:
                sp.img.p[y][x] = blend(sp.img.p[y][x], '#6a6a3a', .35)
    speckle(sp, m, 20, 40, '#2a2a20', ok=lambda x, y, t, b: y - t < 3 and x < 36)
    for x, y in ((3, 18), (5, 24), (6, 20), (4, 22)):
        sp.img.put(x, y, hx('#2a2a20'))
    sp.blob(["33,22.6 29.6,25.6 34,24.6"], O, OL, OD)                                                # pectoral fin
    sp.outline(OUT)
    gill(sp, 36, 16, 23, '#c04828')
    eye(sp, 39, 18, '#f8e0a0')
    sp.img.put(43, 22, hx('#6a5a20'))
    sp.img.put(42, 22, hx('#6a5a20'))
    sp.onto(s, 0, 1)
    sparkle(s, 17, 17, hx('#ffffff'), hx('#ffe890'))
    bubbles(s, ((46, 17),))
    return s


# ----------------------------------------------------------------- Paddlefish
def paddlefish():
    s = scenes.water(21, 'under')
    tint(s, '#6a5a32', .42)                                                                      # a big, muddy river
    ground(s, '#5a4a30', speck='#7a6a48')
    rnd = lcg(21)
    for _ in range(40):                                                                          # the plankton it sieves from the water
        x, y = int(next(rnd) * 48), int(next(rnd) * 30)
        s.put(x, y, '#c8c090' if next(rnd) < .6 else '#a8b878')
    G, GL, GD = '#5a6a7a', '#7a8a9a', '#38424e'
    sp = layer()
    sp.blob(["7,17.6 0,6.6 2,13.4 3.4,18.6 1,25 7.6,20"], G, GL, GD)                                 # the tail, its top lobe long
    sp.blob(["16.6,14 15,8.6 12.6,9.2 12,14.6"], G, GL, GD)                                          # dorsal fin
    sp.blob(["16,22.6 14.6,27.4 12,26.6 11.6,22"], G, GL, GD)                                        # anal fin
    sp.blob(["33.4,17.4 41,17 45,16 47.8,16.8 47.8,19.6 45,20.4 41,19.4 33.4,19.6"], '#6a7a88', '#8e9eac', '#444e5a')   # the long paddle
    shape = ["35,18 32,15 26,13.2 18,13.4 11.4,15 7,17.2 6.4,19.4 9.4,21.2 15,23.2 24,24.6 31,23.8 34.6,21.4"]
    body(sp, shape, [(.42, '#4a5a6a'), (.68, '#8a98a4'), (1, '#d8dce0')], rim=.22)
    sp.blob(["29,21.4 24.6,25.4 30,23.6"], G, GL, GD)                                                # pectoral fin
    sp.outline(OUT)
    for x, y in ((36, 17), (39, 18), (42, 17), (45, 18), (38, 19), (44, 19), (41, 19)):          # the pores on its paddle that feel for food
        sp.img.put(x, y, hx('#38424e'))
    for x, y in ((30, 14), (29, 15), (28, 16), (27, 17), (26, 18), (26, 19), (27, 20), (28, 21), (29, 22)):   # the long, pointed gill cover
        sp.img.put(x, y, hx('#38424e'))
    eye(sp, 32, 16, '#c8ccd0')
    for x in range(29, 35):                                                                      # the wide mouth under it
        sp.img.put(x, 20 + (1 if x < 31 else 0), hx('#24202a'))
    sp.onto(s, 0, -1)
    bubbles(s, ((44, 11), (46, 7)))
    return s


# -------------------------------------------------------------- Alligator Gar
def alligator_gar():
    s = scenes.water(22, 'under')
    tint(s, '#5a4a1e', .45)                                                                      # a bayou's tea-brown water
    shafts(s, .16, '#f0e0a0', 6)
    ground(s, '#3a2e1c', speck='#5a4a30')
    for x0, w, top in ((3, 4, 20), (38, 5, 16), (44, 3, 24), (12, 2, 27)):                        # cypress knees and roots
        for y in range(top, 32):
            for x in range(x0 - (y - top) // 5, x0 + w + (y - top) // 5):
                s.put(x, y, '#3a2a18' if x > x0 else '#5a4228')
    for x0 in (8, 24, 33):                                                                       # roots hanging from above
        for y in range(0, 7 + x0 % 6):
            x = x0 + round(math.sin(y * .5 + x0) * 1.2)
            s.put(x, y, '#3a2a18')
            s.put(x + 1, y, '#2a1e10')
    F, FL, FD = '#6a5a30', '#8a7a4a', '#40361c'
    sp = layer()
    sp.blob(["7,18.6 2.6,13 0,15 0,22.6 2.6,25 7,20.4"], F, FL, FD)                                  # the rounded tail
    sp.blob(["13.6,15 11,10.6 8.4,11.4 7.4,16.4"], F, FL, FD)                                        # dorsal and anal fins, far back
    sp.blob(["13.6,22.6 11,27 8.4,26.4 7.4,21.4"], F, FL, FD)
    sp.blob(["24,23.4 23.6,27 27.4,23.6"], F, FL, FD)
    for x, y in ((2, 16), (3, 21), (1, 19), (10, 12), (10, 25), (9, 14), (4, 23)):
        sp.img.put(x, y, hx('#241c0e'))                                                         # spots on the fins
    shape = ["36,16.4 31,14.6 24,14 15,14.4 9,15.6 6,17.4 6,20.6 9,22.4 15,23.6 24,24 31,23.4 35,21.8 47.8,20.4 47.8,17.8 43,17 38,16.6"]
    m = body(sp, shape, [(.36, '#4a4a26'), (.66, '#8a7a4a'), (1, '#d8cca0')], rim=.22)
    for x, y in m:                                                                               # armour of diamond scales
        if x < 34 and ((x + y) % 4 == 0 or (x - y) % 4 == 0):
            sp.img.p[y][x] = blend(sp.img.p[y][x], '#2a2410', .35)
    speckle(sp, m, 22, 18, '#241c0e', box=(6, 13, 20, 25))
    sp.blob(["31,20.6 27,24.4 32,23"], F, FL, FD)                                                    # pectoral fin
    sp.outline(OUT)
    gill(sp, 33, 15, 22, '#2a2410')
    eye(sp, 36, 16, '#e0c060')
    for x in range(36, 48):                                                                      # the long jaws, an alligator's
        sp.img.put(x, 19, hx('#2a2010'))
    for x in range(37, 48, 2):                                                                   # set with teeth
        sp.img.put(x, 18, hx('#ffffff'))
        sp.img.put(x + 1, 20, hx('#f0ecd8'))
    sp.onto(s, 0, -1)
    bubbles(s, ((44, 12), (46, 8)))
    return s


# --------------------------------------------------------------------- Taimen
def taimen():
    s = scenes.water(23, 'under')
    tint(s, '#16304a', .35)                                                                      # a Siberian river in winter, under the ice
    for x in range(48):
        edge = 3 + (1 if (x * 5) % 9 < 4 else 0) + (1 if x % 13 == 4 else 0)
        for y in range(0, edge):
            s.put(x, y, '#e8f4fa' if y < edge - 1 else '#a8d0e4')
    for x, y in ((6, 1), (7, 2), (8, 1), (29, 2), (30, 1), (31, 2), (32, 1)):                    # cracks in it
        s.put(x, y, '#8ab4cc')
    for x0 in (10, 22, 38):                                                                      # cold light through the ice
        for y in range(5, 28):
            xx = x0 + y // 4
            if 0 <= xx < 48 and (xx + y) % 2 == 0:
                s.put(xx, y, blend(s.p[y][xx], '#d8f0ff', .16))
                s.put(xx + 1, y, blend(s.p[y][xx + 1], '#d8f0ff', .1))
    for cx, cy, rx, ry, c in ((6, 33, 5, 2.6, '#5a6478'), (19, 33.6, 4, 2.2, '#6a7284'), (32, 33, 6, 2.8, '#525c70'), (44, 33.4, 4.4, 2.4, '#626c80')):
        stone(s, cx, cy, rx, ry, c, lit=.2)
    R, RL, RD = '#c8402a', '#e86a4a', '#7a2018'
    sp = layer()
    sp.blob(["9,19 1,10.6 3.6,19 1,27.4 9,21"], R, RL, RD)                                           # the red tail
    sp.blob(["26,12.4 25,6.6 21.6,6.6 19,13"], '#6a5a48', '#8a7a64', '#40362a')                       # dorsal fin
    sp.blob(["13.6,14.2 14,11.2 16,13.6"], R, RL, RD)                                                # the little fin behind it
    sp.blob(["12.6,23 13.6,27.6 18,24.6"], R, RL, RD)                                                # anal fin
    sp.blob(["26,25.4 27,29.4 30.6,25.6"], R, RL, RD)                                                # pelvic fin
    shape = ["46,18.6 43,14.8 37,12.4 28,11.8 19,12.6 12.6,14.8 8.6,18.4 10,21.4 14,23.6 22,25.2 31,25.4 38,24 43,21.8"]
    m = body(sp, shape, [(.3, '#3e4a3a'), (.62, '#9a8a6a'), (1, '#ecdcca')], rim=.22)
    for x, y in m:                                                                               # it reddens toward the tail
        if x < 24:
            sp.img.p[y][x] = blend(sp.img.p[y][x], '#c8402a', (24 - x) / 34)
    rnd = lcg(23)
    for _ in range(70):                                                                          # small black crosses all over it
        x, y = 11 + int(next(rnd) * 30), 12 + int(next(rnd) * 10)
        if all(q in m for q in ((x, y), (x - 1, y - 1), (x + 1, y + 1), (x + 1, y - 1), (x - 1, y + 1))) and (x + y) % 2 == 0:
            for q in ((x, y), (x - 1, y - 1), (x + 1, y + 1), (x + 1, y - 1), (x - 1, y + 1)):
                if (x * 7 + y * 3) % 3:
                    sp.img.p[q[1]][q[0]] = hx('#1e1a1a') if q == (x, y) else blend(sp.img.p[q[1]][q[0]], '#1e1a1a', .5)
    sp.blob(["35,20.4 31,24 36,22.6"], R, RL, RD)                                                    # pectoral fin
    sp.outline(OUT)
    gill(sp, 37, 13, 23, '#3a3428')
    eye(sp, 40, 15, '#e8d8a0', big=True)
    for x in range(38, 47):                                                                      # the wide mouth of a hunter
        sp.img.put(x, 19 + (1 if x < 41 else 0), hx('#2a2420'))
    sp.onto(s, 0, 0)
    bubbles(s, ((45, 9), (44, 6)))
    return s


# ------------------------------------------------------------------ Tigerfish
def tigerfish():
    s = scenes.water(24, 'under')
    tint(s, '#4a3a1a', .5)                                                                       # the Congo, dark as tea
    for x in range(48):                                                                          # rapids churning overhead
        for y in range(0, 2 + (x * 3) % 5 // 2):
            s.put(x, y, '#e8f0e8' if (x + y) % 3 else '#a8c0b0')
        if (x * 7) % 11 < 3:
            s.rect(x, 4 + x % 4, x + 2, 4 + x % 4, '#8aa098')
    for cx, cy, rx, ry, c in ((2, 22, 6, 14, '#2a2622'), (46, 26, 6, 10, '#302a24'), (16, 33, 7, 3.4, '#3a342c'), (33, 33.4, 6, 3, '#36302a')):
        stone(s, cx, cy, rx, ry, c, lit=.18, shade=.3)                                           # black rocks of the river
    for x, y in ((12, 10), (30, 8), (22, 28), (40, 12), (8, 26)):
        s.put(x, y, '#c8d0b8')
    O, OL, OD = '#e8502a', '#ff8050', '#982a14'
    sp = layer()
    sp.blob(["10,18.6 1,8.6 3.2,9 5.6,18.6 3.2,28.4 1,28.6 10,20.6"], O, OL, OD)                     # the forked tail, edged black
    sp.img.line(1, 9, 4, 18, hx('#1e1414'))
    sp.img.line(1, 28, 4, 20, hx('#1e1414'))
    sp.blob(["27,11.6 25,5 22.6,5.4 21,11.8"], O, OL, OD)                                            # dorsal fin
    sp.blob(["13.6,13.6 14,10.6 16,13"], O, OL, OD)                                                  # the little fin behind it
    sp.blob(["12.6,22.8 13.6,27.6 18.4,24.6"], O, OL, OD)
    sp.blob(["26,25.2 27,29 30.6,25.6"], O, OL, OD)
    shape = ["44,17 41,13.6 34,11.4 26,11.2 18,12.4 12.4,15 9.6,18.4 12.4,21.4 18,23.8 26,25 34,24.6 40,22.6 44,20.4"]
    m = body(sp, shape, [(.28, '#3e4a5a'), (.6, '#c8d0d8'), (1, '#f4f6f8')], rim=.25)
    for yy in (14, 17, 20):                                                                      # the dark stripes it is named for
        for x in range(12, 36):
            y = yy + (1 if x < 20 and yy > 14 else 0)
            if (x, y) in m and (x, y - 1) in m and (x, y + 1) in m:
                sp.img.p[y][x] = hx('#2a2e38')
    sp.blob(["34,20 30,23.4 35,22.4"], O, OL, OD)                                                    # pectoral fin
    sp.outline(OUT)
    gill(sp, 36, 13, 22, '#4a5260')
    eye(sp, 38, 14, '#f0c040', big=True)
    for x in range(36, 45):
        sp.img.put(x, 18, hx('#5a1a1a'))                                                         # the mouth, red inside
    sp.onto(s, 0, -1)
    for x in (37, 40, 43):                                                                       # and the fangs, too long to close over
        s.put(x, 15, '#ffffff')
        s.put(x, 16, '#ffffff')
        s.put(x + 1, 18, '#ffffff')
        s.put(x + 1, 19, '#e8e4d8')
    s.put(45, 16, '#ffffff')
    bubbles(s, ((46, 10), (44, 7)))
    return s


# -------------------------------------------------------------------- Sawfish
def sawfish():
    s = scenes.water(25, 'under')
    tint(s, '#3ac0b0', .2)                                                                       # a warm estuary in the tropics
    shafts(s, .2, '#ffffff', 6)
    s.rect(0, 30, 47, 35, '#e0cc98')
    for x in range(48):
        s.put(x, 30, '#f0e0b0' if (x * 3) % 5 else '#d0bc88')
        if (x * 7) % 11 == 0:
            s.put(x, 32 + x % 3, '#c0aa78')
    for x0, y0 in ((0, 0), (5, 0), (11, 0)):                                                     # mangrove roots arching down
        for i in range(30):
            x, y = x0 + i * .45, y0 + i - (i * i) * .012
            if y < 31:
                s.put(round(x), round(y), '#4a3a2a')
                s.put(round(x) + 1, round(y), '#6a5238')
    for x0, hgt, ph in ((30, 8, 0), (33, 6, 2), (40, 9, 1), (44, 7, 3), (25, 5, 2)):            # seagrass
        weed(s, x0, hgt, ph, ('#4a9a48', '#6aba5a', '#5aaa50'), base=30, sway=.8)
    G, GL, GD = '#8a7a5a', '#aa9a7a', '#5a4e38'
    sp = layer()
    sp.blob(["6,18 0,8.6 1.6,14.6 2.4,19 0.6,23 6,19.8"], G, GL, GD)                                 # a shark's tail
    sp.blob(["22,15 19.4,7.4 17.4,7.6 15.6,15"], G, GL, GD)                                          # two tall dorsal fins
    sp.blob(["11,16.2 9.6,11 8,11.2 7.4,16.6"], G, GL, GD)
    sp.blob(["27,21.6 22,27.6 18.6,27.6 20.6,22.6"], G, GL, GD)                                      # its broad pectoral fin, a wing
    sp.blob(["13,22 11.6,25.6 9,25 9.4,21.6"], G, GL, GD)
    sp.blob(["29,18.4 46,18.2 47.8,18.8 47.8,20.6 46,21 29,21.4"], '#9a8a6a', '#c0b090', '#6a5c44')      # the saw
    shape = ["31,18.6 28,16 22,14.6 14,14.6 8,16 4,17.8 4,19.6 8,21 14,22.6 22,23.6 28,23 31,21.4"]
    body(sp, shape, [(.42, '#7a6a4a'), (.66, '#a8987a'), (1, '#f0ece0')], rim=.22)
    sp.outline(OUT)
    for x in range(31, 48, 2):                                                                   # its teeth, both edges of the saw
        sp.img.put(x, 17, hx('#ffffff'))
        sp.img.put(x, 22, hx('#ffffff'))
        sp.img.put(x, 18, hx('#e8e0d0'))
        sp.img.put(x, 21, hx('#e8e0d0'))
    eye(sp, 27, 16, '#d8d0b0')
    sp.onto(s, 0, -1)
    for x, y in ((40, 7), (42, 9), (44, 6), (39, 10), (43, 12)):                                 # a shoal of little fish keeping clear
        s.put(x, y, '#e0f4f0')
        s.put(x - 1, y, '#a8d8d0')
    return s


CARDS = {'minnow': minnow, 'perch': perch, 'bluegill': bluegill, 'roach': roach, 'smelt': smelt,
         'trout': trout, 'carp': carp, 'bass': bass, 'bream': bream, 'tench': tench,
         'catfish': catfish, 'salmon': salmon, 'eel': eel, 'zander': zander, 'koi': koi,
         'sturgeon': sturgeon, 'muskie': muskie, 'mahseer': mahseer, 'golden_trout': golden_trout, 'paddlefish': paddlefish,
         'arapaima': arapaima, 'alligator_gar': alligator_gar, 'taimen': taimen, 'tigerfish': tigerfish, 'sawfish': sawfish}
