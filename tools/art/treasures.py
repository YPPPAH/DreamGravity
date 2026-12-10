"""The Lake's treasures: one cast in a million fishes one up (T.fishing.treasureIn). Drafted with
tools/art/draft.mjs on 2026-12-07 as objects, so they are drawn with the names of items.py, and kept as drafted.
"""
import math  # noqa: F401 (the drawings use it)

import os

import items as _items
from px import Img, load_png

globals().update({k: v for k, v in vars(_items).items() if not k.startswith('__') and k != 'CARDS'})

def sunken_crown():
    s = scenes.water(4, 'under')
    for y in range(36):                                                                                  # murky green lake water
        for x in range(48):
            s.p[y][x] = scenes.blend(s.p[y][x], '#16403c', .5)
    for y in range(0, 27):                                                                               # light rays from above
        for x in range(48):
            if ((x - y * .45) % 15) < 3 and (x + y) % 2 == 0:
                s.put(x, y, scenes.blend(s.p[y][x], '#a8e8d0', .3 * (1 - y / 30)))
    scenes.halo(s, 24, 17, 15, '#24524c')
    for x in range(48):                                                                                  # the lake-bottom sand
        top = 28 + round(math.sin(x * .3) * .8)
        s.rect(x, top, x, 35, '#7d7a54')
        s.put(x, top, '#9a9668')
        if (x * 7) % 11 == 0:
            s.put(x, top + 3, '#625f40')
        if (x * 5) % 13 == 2:
            s.put(x, top + 5, '#8f8b5e')
    scenes.shadow(s, 24, 29, 15, '#55543a')

    cx, cy, k, deg = 24.0, 20.5, 1.1, 0.0                                                    # upright, whole
    ca, sa = math.cos(math.radians(deg)), math.sin(math.radians(deg))

    def T(x, y):
        return (cx + k * (x * ca - y * sa), cy + k * (x * sa + y * ca))

    def TP(pts):
        return [T(x, y) for x, y in pts]

    G = ('#d8a02e', '#fbe08a', '#8a5a1a')
    sp = Sprite(48, 36, 0, 0, 1)
    sp.blob([TP([(-12, -6.4), (12, -6.4), (12.6, -1), (-12.6, -1)])], '#6e4a1a', '#8a6024', '#4a3010')   # inside of the back band
    pts = [[(-3, -1), (0, -12), (3, -1)]]
    for sd in (-1, 1):
        pts.append([(sd * 3.4, -1), (sd * 6.6, -9.4), (sd * 9.8, -1)])
        pts.append([(sd * 9.6, -1), (sd * 12.4, -10), (sd * 13, -1)])
    sp.blob([TP(p) for p in pts], *G)                                                                    # the points
    balls = [E(*T(0, -12.6), 1.7, 1.7)]
    for sd in (-1, 1):
        balls.append(E(*T(sd * 6.6, -10), 1.4, 1.4))
        balls.append(E(*T(sd * 12.4, -10.6), 1.3, 1.3))
    sp.blob(balls, *G)
    sp.blob([TP([(-13, -2.5), (0, -1), (13, -2.5), (13, 4.5), (0, 6), (-13, 4.5)])], *G, hd=1, ld=2)     # the band
    sp.blob([E(*T(0, 2.0), 2.2, 2.0)], '#d02a3a', '#ff7a7a', '#7a1424')                                  # gems, in a row along the band
    for sd in (-1, 1):
        sp.blob([E(*T(sd * 5.6, 2.0), 1.3, 1.3)], '#3f6fe0', '#a8d0ff', '#1b3a8a')
        sp.blob([E(*T(sd * 10.2, 1.6), 1.2, 1.2)], '#2fa85a', '#9af0b0', '#17602e')
    sp.blob([E(*T(0, -5.6), 1.3, 1.3)], '#d02a3a', '#ff7a7a', '#7a1424')
    sp.outline(OUT)
    for a, b in (((-12, -1.0), (0, .5)), ((0, .5), (12, -1.0)), ((-12, 3.4), (0, 4.9)), ((0, 4.9), (12, 3.4))):
        p, q = T(*a), T(*b)
        sp.img.line(round(p[0]), round(p[1]), round(q[0]), round(q[1]), col(G[2]))                      # engraved trim
    gx, gy = T(-.8, 1.2)
    sp.img.put(int(gx), int(gy), col('#ffffff'))
    for x in range(int(T(-11, 0)[0]), int(T(-5, 0)[0])):                                                 # light along the band's top
        sp.img.put(x, int(T(0, -1.2)[1]) + (1 if x > 18 else 0), col('#fff2b0'))
    sp.onto(s, 0, 0)


    tx, ty = T(-12.4, -10.6)
    sparkle(s, round(tx) - 2, round(ty) - 2, hx('#ffffff'), hx('#fff0a0'))                              # a glint of shine on the gold
    sparkle(s, 33, 9, hx('#ffffff'), hx('#fff0a0'))
    for bx, by in ((7, 18), (6, 13), (8, 8), (40, 15), (41, 10)):                                       # bubbles rising
        s.dots(((bx, by - 1), (bx - 1, by), (bx + 1, by), (bx, by + 1)), '#bfe8e0')
        s.put(bx - 1, by - 1, '#ffffff')
    for x, y in ((9, 4), (39, 4), (42, 21), (5, 23)):
        s.put(x, y, '#d8f6ee')
    return s


def tide_pearl():
    s = scenes.water(4, 'under')
    for y in range(36):                                                                                  # dark, deep lake water
        for x in range(48):
            s.p[y][x] = scenes.blend(s.p[y][x], '#0b1838', .55 if y < 31 else .3)
    scenes.halo(s, 24, 18, 18, '#1f4a80')                                                                # the pearl's glow in the water
    scenes.halo(s, 24, 20, 11, '#2f6aa8')
    scenes.shadow(s, 24, 33, 17, '#6f6448')

    SHO = ('#7a6ab0', '#b0a0e0', '#3f3478')                                                              # outside of the shell
    HX, HY = 24, 27                                                                                      # the hinge

    def fan(rx, ry, a0, a1, up=True, bumps=0.0):
        pts = []
        for i in range(81):
            a = a0 + (a1 - a0) * i / 80
            f = 1 + bumps * math.cos(a * 26)                                                             # the scalloped edge, one bump a rib
            pts.append((HX + rx * f * math.cos(a), HY + (-1 if up else 1) * ry * f * math.sin(a)))
        pts.append((HX, HY))
        return pts

    # the upper valve, opened right back so its pearly inside faces us: a scallop's fan
    up = Sprite(48, 36, 0, 0, 1)
    um = up.blob([fan(19.5, 20.5, .1, math.pi - .1, bumps=.05)], *SHO, hd=1, ld=1)                     # its rim
    inner = up.mask([fan(17.6, 18.6, .18, math.pi - .18, bumps=.04)])
    for x, y in inner:                                                                                   # nacre: pale at the edge, deeper toward the hinge
        dx, dy = x + .5 - HX, HY - (y + .5)
        d = math.hypot(dx / 17.6, dy / 18.6)
        rib = int(math.atan2(max(dy, .01), dx) / (math.pi / 13)) % 2                                     # ridges fanning out from the hinge
        LIGHT = ('#f6eef8', '#e6d8f0', '#ccbae2', '#a690cc')
        DARK = ('#cfb8e4', '#b49cd8', '#957cc8', '#7660ac')
        band = 0 if d > .8 else 1 if d > .58 else 2 if d > .38 else 3
        up.img.p[y][x] = col((DARK if rib else LIGHT)[band])
    for x, y in ((12, 15), (13, 13), (15, 11), (17, 10)):                                                # the shine along its inside
        up.img.put(x, y, col('#ffffff'))
    up.outline(OUT)
    up.onto(s, 0, 0)


    # the lower valve, a shallow bowl in front
    lo = Sprite(48, 36, 0, 0, 1)
    lm = lo.blob([fan(18, 6.4, 0, math.pi, up=False, bumps=.03)], *SHO, hd=1, ld=2)
    lo.img.rect(7, 27, 41, 27, col('#d8c8ea'))                                                           # its pearly lip
    for k in range(1, 12):                                                                               # ribs
        a = math.pi * k / 12
        ca, sa = math.cos(a), math.sin(a)
        lo.img.line(round(HX - .5 + 9 * ca), round(HY + 2 + 2.5 * sa), round(HX - .5 + 16 * ca), round(HY + 6 * sa), col(SHO[2]))
    lo.outline(OUT)

    # the pearl, a shaded ball resting in the bowl, with a soft shadow on the nacre behind it
    PX, PY, R = 24, 21.2, 6.4
    for y in range(36):
        for x in range(48):
            if math.hypot(x + .5 - (PX + 2), y + .5 - (PY + 2)) < R + .6 and (x, y) in inner:
                s.p[y][x] = scenes.blend(s.p[y][x], '#5a4890', .45)
    pe = Sprite(48, 36, 0, 0, 1)
    RAMP = ('#7c72a8', '#a49cc8', '#cac4e2', '#e6e2f4', '#f8f6fd', '#ffffff')
    for y in range(36):
        for x in range(48):
            dx, dy = (x + .5 - PX) / R, (y + .5 - PY) / R
            r2 = dx * dx + dy * dy
            if r2 > 1:
                continue
            dz = math.sqrt(1 - r2)
            lit = max(0.0, -.55 * dx - .6 * dy + .58 * dz)                                               # light from above, a little left
            c = RAMP[min(5, int(lit * 6.2))]
            if dx > .25 and dy > .25 and r2 > .55:                                                       # a pink sheen thrown back from below
                c = '#e8c4dc' if (x + y) % 2 else c
            if dx < -.35 and dy > .35 and r2 > .5:                                                       # and blue from the water
                c = '#b8d8f4' if (x + y) % 2 else c
            pe.img.p[y][x] = col(c)
    pe.outline('#2a2050')
    pe.img.rect(20, 17, 21, 18, col('#ffffff'))                                                          # the gleam
    pe.img.put(22, 16, col('#ffffff'))
    pe.img.put(19, 19, col('#ffffff'))
    lo.onto(s, 0, 0)
    for x in range(19, 30):                                                                              # its shadow on the lip it rests on
        s.p[28][x] = scenes.blend(s.p[28][x], '#3f3478', .5)
    pe.onto(s, 0, 0)                                                                                     # resting in the bowl, in front of its back edge

    sparkle(s, 34, 13, hx('#ffffff'), hx('#bfe8ff'))
    sparkle(s, 15, 22, hx('#ffffff'), hx('#f8cce0'))
    for bx, by, r in ((5, 8, 1), (7, 3, 0), (42, 13, 1), (44, 6, 0), (40, 2, 0), (4, 16, 0)):            # bubbles
        if r:
            for q in ((bx, by - 1), (bx - 1, by), (bx + 1, by), (bx, by + 1)):
                s.put(q[0], q[1], '#9fd8f4')
            s.put(bx - 1, by - 1, '#ffffff')
        else:
            s.put(bx, by, '#d8f6ff')
    return s


def drowned_idol():
    s = scenes.water(4, 'under')
    for y in range(36):                                                                                  # greenish deep water
        for x in range(48):
            s.p[y][x] = scenes.blend(s.p[y][x], '#0e4440', .45)
    scenes.halo(s, 24, 15, 15, '#2d7f7a')
    scenes.halo(s, 24, 14, 9, '#3a908a')
    scenes.shadow(s, 24, 33, 12, '#4a5a44')

    G = ('#e0a42e', '#ffe08a', '#8a5418')
    G2 = ('#f2c040', '#fff2a8', '#a86a1c')

    def layer():
        return Sprite(48, 36, 0, 0, 1)

    f = layer()                                                                                          # crown of fins and cheek fins
    f.blob(["21.4,8.6 24,1.4 26.6,8.6", "17.6,10.4 15.4,3.6 21.8,7.6", "30.4,10.4 32.6,3.6 26.2,7.6"], *G2)
    f.blob(["17.4,11 12.2,8.8 13.2,15.6 17.4,15.4", "30.6,11 35.8,8.8 34.8,15.6 30.6,15.4"], *G2)
    f.outline(OUT)
    _lines(f, ((24, 3, 24, 7), (17, 5, 19, 8), (31, 5, 29, 8), (14, 11, 16, 13), (34, 11, 32, 13)), G2[2])
    f.onto(s, 0, 0)

    b = layer()                                                                                          # the squat body
    b.blob(["17.4,17 30.6,17 33,28.6 15,28.6"], *G, hd=2, ld=2)
    b.blob([E(24, 23.4, 3.8, 2.5)], G2[0], G2[1], G2[2])                                                 # clasped hands
    b.outline(OUT)
    _lines(b, ((19, 19, 21, 23), (29, 19, 27, 23), (23, 22, 23, 24), (25, 22, 25, 24)), G[2])
    b.onto(s, 0, 0)

    h = layer()                                                                                          # the round face
    h.blob([E(24, 12.6, 7.4, 6.4)], *G, hd=2, ld=2)
    for ex in (20.8, 27.2):
        h.blob([E(ex, 12.4, 2.3, 2.0)], '#4a2a0c')
        h.blob([E(ex, 12.4, 1.7, 1.4)], '#2fd07a', '#b8ffcc', '#127a44')                                 # emerald eyes
    h.outline(OUT)
    _lines(h, ((22, 17, 26, 17), (21, 16, 21, 16), (27, 16, 27, 16), (24, 14, 24, 15)), G[2])
    for x, y in ((20, 11), (26, 11)):
        h.img.put(x, y, col('#ffffff'))
    h.img.put(19, 8, col('#fff6d0'))
    h.onto(s, 0, 0)

    p = layer()                                                                                          # the plinth
    p.blob(["14.6,28 33.4,28 33.4,32.6 14.6,32.6"], *G)
    p.outline(OUT)
    _lines(p, ((16, 30, 32, 30),), G[2])
    for x, y in ((16, 31), (17, 32), (31, 29), (20, 32), (30, 31)):                                      # a little green patina
        p.img.put(x, y, col('#4fb8a0'))
    p.onto(s, 0, 0)

    for x, y in ((18, 12), (29, 12), (21, 10), (27, 10)):                                                # the eyes' glow
        s.put(x, y, '#9af0b8')

    for x0, hgt, ph in ((13, 9, 0), (15, 5, 2), (34, 8, 1), (36, 5, 3)):                                 # weed at its feet
        for i in range(hgt):
            x = x0 + round(math.sin((i + ph) * .8))
            s.put(x, 32 - i, '#2e8a5c' if i % 3 else '#49ad72')

    for bx, by in ((31, 5), (33, 2), (11, 9), (38, 14), (9, 18), (36, 20)):                             # bubbles
        s.put(bx, by, '#d8f6ff')
        s.put(bx + 1, by - 1, '#aee6f4')
    sparkle(s, 39, 7, hx('#ffffff'), hx('#ffe08a'))
    return s


# the treasures of the land, shaken out one time in a million (T.forage.treasureIn), drafted on 2026-12-08
def meteorite_fragment():
    s = scenes.earth(3, 'floor')
    for y in range(36):                                                    # night-dark forest floor
        for x in range(48):
            s.p[y][x] = scenes.blend(s.p[y][x], '#120e14', .7)
    scenes.halo(s, 25, 19, 20, '#2a1a18', ry=.75)                          # the heat's glow
    scenes.halo(s, 26, 20, 14, '#45221a', ry=.75)
    scenes.ell(s, 24, 27, 16, 3.6, '#1e120d')                              # scorched crater
    scenes.ell(s, 24, 27.6, 13, 2.4, '#100a08')

    pts = [(10, 20), (12, 14), (16, 10), (20, 9), (23, 5.5), (28, 6.5), (33, 9), (36.5, 12),
           (38.5, 17), (37, 22.5), (33, 25.5), (28, 27.5), (21, 27), (16, 25.5), (12, 23.5)]
    sp = Sprite(48, 36, 0, 0, 1)
    m = sp.blob([pts], '#3a3440', '#5e566a', '#241e2a', hd=1, ld=1)

    def facet(poly_, c):
        for x, y in sp.mask([poly_]) & m:
            sp.img.p[y][x] = col(c)

    def nb(x, y):
        return ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1))

    edge1 = {p for p in m if any(q not in m for q in nb(*p))}
    facet([(14, 9), (20, 8), (23, 4), (29, 5), (34, 8.5), (30.5, 13.5), (22, 14.5), (14.5, 13.5)], '#5a5266')
    facet([(9, 20), (11.5, 13), (14.5, 13.5), (22, 14.5), (19, 21), (11, 24)], '#47404f')
    facet([(30.5, 13.5), (37, 11), (40, 17), (38, 23), (33, 26), (28, 28.5), (25.5, 21)], '#2c2632')
    for x, y in edge1:                                                     # lit top rim
        if (x - 24) * .35 + (y - 18) * .8 < -5:
            sp.img.p[y][x] = col('#7e7690')

    edge2 = {p for p in m if p not in edge1 and any(q in edge1 for q in nb(*p))}
    for x, y in m:                                                         # still glowing hot at the rim
        h = (x - 24) * .35 + (y - 18) * .8
        if (x, y) in edge1:
            if h > 5:
                sp.img.p[y][x] = col('#ffd24a')
            elif h > 1:
                sp.img.p[y][x] = col('#ff7a2a')
            elif h > -3:
                sp.img.p[y][x] = col('#c8402a')
        elif (x, y) in edge2 and h > 2.5 and (x + y) % 2 == 0:
            sp.img.p[y][x] = col('#8a2a26')

    sp.img.line(15, 13, 22, 14, col('#7a7288'))                            # ridges between facets
    sp.img.line(22, 14, 30, 13, col('#7a7288'))
    sp.img.line(22, 15, 19, 20, col('#5a5266'))
    sp.img.line(30, 14, 26, 21, col('#1e1924'))

    pits = ((19, 11.5, 1.6, 1.2, False), (27, 9.5, 1.3, 1.0, False), (15.5, 18.5, 1.9, 1.4, False),
            (21, 22.5, 1.2, 1.0, False), (31.5, 19, 2.2, 1.6, True), (28, 24, 1.1, .9, False),
            (25, 17, 1.0, .9, False))
    for px_, py_, rx, ry, hot in pits:                                     # deep pits, lit on the far rim
        sp.blob([E(px_, py_, rx, ry)], '#141016', None, '#7a7288')
        if hot:
            sp.img.put(int(px_), int(py_), col('#ff7a2a'))
    sp.outline(OUT)

    sp.img.line(32, 22, 35, 23, col('#ff7a2a'))                            # a glowing crack
    sp.img.put(33, 22, col('#ffd24a'))
    for x, y in ((25, 7), (31, 10), (13, 16), (20, 25)):                   # iron glints
        sp.img.put(x, y, col('#a8a2b8'))
    sp.img.put(24, 6, col('#ffffff'))
    sp.img.put(17, 10, col('#e8e4f4'))

    for y in range(36):                                                    # heat bleeding past the outline
        for x in range(48):
            if sp.img.p[y][x][3]:
                continue
            if any(0 <= qx < 48 and 0 <= qy < 36 and sp.img.p[qy][qx][3] for qx, qy in nb(x, y)):
                h = (x - 24) * .35 + (y - 18) * .8
                if h > 3:
                    s.put(x, y, '#7a2a18')
                    if h > 6 and (x * 3 + y) % 5 == 0:
                        s.put(x, y, '#e0602a')
    sp.onto(s, 0, 0)

    for x, y in ((41, 25), (42, 15), (35, 30)):                            # sparks of heat
        s.put(x, y, '#ff9a3a')
    sparkle(s, 7, 7, hx('#ffffff'), hx('#ffe08a'))                         # tiny stars round it
    sparkle(s, 42, 5, hx('#ffffff'), hx('#bfd8ff'))
    sparkle(s, 44, 30, hx('#fff6c8'), hx('#ffb04a'))
    sparkle(s, 5, 28, hx('#ffffff'), hx('#ffe08a'))
    for x, y in ((14, 3), (34, 2), (3, 16), (46, 11), (24, 1), (39, 33), (11, 33)):
        s.put(x, y, '#fff6c8')
    return s


def ancient_coin():
    s = scenes.earth(3, 'floor')
    for y in range(36):                                                    # dark, damp earth
        for x in range(48):
            s.p[y][x] = scenes.blend(s.p[y][x], '#140c08', .6)
    scenes.halo(s, 24, 18, 19, '#33241a', ry=.8)                           # the coin's warm glow
    scenes.halo(s, 24, 18, 14, '#4a3422', ry=.8)
    scenes.ell(s, 25.6, 20.6, 13.6, 9.2, '#0e0805')                        # shadow under it

    G = ('#e0a42e', '#ffe08a', '#8a5418')
    cx, cy, rx, ry = 24, 17, 13, 9
    sp = Sprite(48, 36, 0, 0, 1)
    sp.blob([E(cx, cy + 2.2, rx, ry)], '#b0701e', '#d89030', '#6a3e10')    # the thick edge
    sp.blob([E(cx, cy, rx, ry)], *G)                                       # the face
    sp.blob([E(cx, cy, 10.2, 6.8)], '#b47c22', '#7a4a14', '#d8a03a')       # recessed field

    p = Sprite(48, 36, 0, 0, 1)                                            # the stamped bust, facing left
    p.blob([E(24.8, 14.6, 3.6, 3.5),
            "21.6,13.4 19.4,15.6 21.6,16.2",                               # nose
            "21.2,16.0 22.2,18.2 25,17.8",                                 # mouth and chin
            "23.2,17.4 26.6,17.4 27,20.4 23.6,20.4",                       # neck
            "21.4,20.2 28,20.2 29.6,22.6 19.8,22.6"],                      # shoulders
           '#f2c050', '#fff0a8', '#c08a2a')
    p.outline('#6a3e10')
    for x, y in ((26, 12), (27, 13), (26, 14), (27, 15), (28, 14), (26, 16)):   # curled hair
        p.img.put(x, y, '#c08a2a')
    p.img.put(25, 11, '#c08a2a')
    p.img.put(22, 14, '#6a3e10')                                           # eye
    p.img.put(21, 17, '#c08a2a')                                           # lips
    for x, y in ((24, 21), (25, 18), (28, 21)):                            # wear on the relief
        p.img.put(x, y, '#d8a03a')
    sp.img.paste(p.img)
    sp.outline(OUT)

    for i in range(0, 30, 2):                                              # beading round the rim
        a = 2 * math.pi * i / 30
        x = int(math.floor(cx + 11.6 * math.cos(a)))
        y = int(math.floor(cy + 7.9 * math.sin(a)))
        sp.img.put(x, y, '#a8681c')
    for x in range(12, 37, 2):                                             # reeded edge
        t = (x + .5 - cx) / rx
        if abs(t) < .93:
            yf = cy + ry * math.sqrt(1 - t * t)
            sp.img.put(x, int(yf) + 1, '#6a3e10')
    for x, y in ((16, 11), (17, 10), (18, 9), (19, 9)):                    # shine on the rim
        sp.img.put(x, y, '#fff6d0')
    for x, y in ((32, 24), (33, 23)):                                      # specks of earth
        sp.img.put(x, y, '#4a3424')
    sp.onto(s, 0, 0)

    sparkle(s, 16, 10, hx('#ffffff'), hx('#fff0a0'))                      # glints
    sparkle(s, 37, 6, hx('#ffffff'), hx('#ffe08a'))
    sparkle(s, 8, 24, hx('#fff6d0'), hx('#b88a40'))
    for x, y in ((31, 9), (6, 8), (42, 27)):
        s.put(x, y, '#ffe8a0')
    return s


def golden_acorn():
    s = scenes.earth(3, 'forest')
    for y in range(36):                                                    # dim the forest so the gold reads
        for x in range(48):
            s.p[y][x] = scenes.blend(s.p[y][x], '#0c1610', .4 if y < 28 else .25)
    ground = [row[:] for row in s.p[28:]]
    scenes.halo(s, 24, 17, 18, '#2a4426', ry=.85)                          # warm glow round the find
    scenes.halo(s, 24, 17, 13, '#4a6230', ry=.85)
    scenes.halo(s, 24, 17, 8, '#6f7a34', ry=.85)
    s.p[28:] = ground
    for x in range(14, 35):                                                # soft ground shadow
        d = abs(x - 24.5)
        if d < 8 or (x % 2 == 0 and d < 10):
            s.put(x, 31, '#1c130b')
        if d < 6 and (x + 32) % 2 == 0:
            s.put(x, 32, '#1c130b')
        if d < 5:
            s.put(x, 30, scenes.blend(s.p[30][x], '#1c130b', .6))
    for x in range(17, 32):                                                # gold light spilling on the earth
        if abs(x - 24.5) < 7 and x % 2 == 0:
            s.put(x, 29, scenes.blend(s.p[29][x], '#c8902a', .35))

    G = ('#e8b030', '#fff0a0', '#9a5c16')                                  # the gold nut
    C = ('#b07424', '#e4ac4c', '#5a3610')                                  # the bronze-gold cap
    sp = Sprite(48, 36, 0, 0, 1)
    sp.blob(["23,1.5 26,0.5 27.4,2.5 25.6,7 23,7"], C[0], C[1], C[2])      # stem
    nm = sp.blob([E(24, 20.5, 8.6, 9.6), "22.4,27 25.6,27 24,32.6"], *G, hd=2, ld=2)
    for x, y in nm:                                                        # rounded mid-tone on the shaded side
        if sp.img.p[y][x] == col(G[0]) and (x + .5 - 24) / 8.6 + (y + .5 - 20.5) / 30 > .38:
            sp.img.p[y][x] = col('#cc8e24')
    for x, y in nm:                                                        # reflected light just inside the dark rim
        if sp.img.p[y][x] == col('#cc8e24') and ((x + 2, y + 2) not in nm or (x + 2, y) not in nm) \
                and (x + 1, y + 1) in nm and y > 18:
            sp.img.p[y][x] = col('#f2c454')
    cm = sp.blob([E(24, 11, 11, 5.6)], *C, hd=1, ld=2)
    for x, y in cm:                                                        # scaly cap texture
        inner = all((x + dx, y + dy) in cm for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1), (1, 1), (-1, -1), (0, 2)))
        if not inner:
            continue
        off = 2 * ((y // 2) % 2)
        if y % 2 == 0 and (x + off) % 4 == 0:
            sp.img.p[y][x] = col('#7a4c14')
        elif y % 2 == 1 and (x + off + 3) % 4 == 0:
            sp.img.p[y][x] = col('#f0c468')
    for x, y in cm:                                                        # the cap's lip: lit rim over a dark edge
        if (x, y + 1) not in cm:
            sp.img.p[y][x] = col(C[2])
        elif (x, y + 2) not in cm and (x - 1, y) in cm and (x + 1, y) in cm:
            sp.img.p[y][x] = col('#f2c060')
    for x, y in nm:                                                        # the cap's shadow on the nut
        if (x, y - 1) in cm and (x, y) not in cm:
            sp.img.p[y][x] = col(G[2])
    sp.outline(OUT)
    for y in range(18, 25):                                                # a long gleam down the nut
        sp.img.put(19, y, col('#fff6d0'))
    for x, y in ((20, 18), (20, 26), (21, 27)):
        sp.img.put(x, y, col('#fff0a0'))
    sp.img.put(19, 19, col('#ffffff'))
    sp.img.put(19, 20, col('#ffffff'))
    sp.img.put(24, 31, col('#6a4212'))
    sp.onto(s, 0, 0)

    sparkle(s, 17, 8, hx('#ffffff'), hx('#fff0a0'))                        # glint on the cap's shoulder
    sparkle(s, 36, 6, hx('#ffffff'), hx('#ffe08a'))
    sparkle(s, 11, 14, hx('#ffffff'), hx('#ffe08a'))
    for x, y in ((14, 5), (33, 13), (38, 22), (9, 22), (30, 3)):
        s.put(x, y, '#ffe8a0')
    return s


def golden_apple():
    s = scenes.found('tree', 2)
    scenes.halo(s, 24, 18, 18, '#3a4a26')                                       # soft golden glow in the dark wood
    scenes.halo(s, 24, 18, 14, '#5a5e2a')
    scenes.halo(s, 24, 18, 11, '#76702e')
    scenes.shadow(s, 24, 30, 10, '#2e2014')

    G = ('#e0a42e', '#ffe08a', '#8a5418')
    LF = ('#c07a1a', '#ffd25a', '#6a3a0c')

    a = Sprite(48, 36, 0, 0, 1)
    body = [E(20.4, 19.8, 8.4, 9.8), E(27.6, 19.8, 8.4, 9.8), E(24, 22.4, 10.6, 7.4)]
    m = a.blob(body, *G, hd=2, ld=2)                                            # the round body, two lobes on top
    base = col(G[0])
    for x, y in m:                                                              # calm banded shading
        if a.img.p[y][x] != base:
            continue
        dx, dy = x + .5 - 24, y + .5 - 19.5
        t = dx * .55 + dy * .85
        if t > 7.5:
            a.img.p[y][x] = col('#b87a22')
        elif t > 6 and (x + y) % 2 == 0:
            a.img.p[y][x] = col('#b87a22')
        elif t < -6.5:
            a.img.p[y][x] = col('#f4c856')
        elif t < -5 and (x + y) % 2 == 0:
            a.img.p[y][x] = col('#f4c856')
    a.erase([E(24, 9.4, 2.2, 2.4)])                                             # the dimple at the top
    a.blob(["23.1,12 24.9,12 26.6,4.4 25,4"], '#7a4a14', '#b07a34', '#4a2a0c')  # the stem
    a.blob(["26.2,7.2 29.6,2.6 35.6,2.4 33.2,6.6 28.4,8.6"], *LF)               # one gold leaf
    a.outline(OUT)
    a.img.line(27, 7, 33, 3, col(LF[2]))                                        # leaf vein
    a.img.put(30, 3, col('#fff6d0'))
    a.img.put(31, 2, col('#fff6d0'))
    for x, y in ((22, 11), (26, 11), (22, 12), (26, 12), (23, 12)):             # depth in the dimple
        if a.img.p[y][x][3] and a.img.p[y][x] != col(OUT):
            a.img.p[y][x] = col('#a86a1c')
    a.img.rect(16, 13, 17, 15, col('#ffffff'))                                  # the bright highlight
    a.img.put(18, 12, col('#ffffff'))
    a.img.put(19, 11, col('#fff6d0'))
    a.img.put(15, 17, col('#fff6d0'))
    a.onto(s, 0, 0)

    sparkle(s, 12, 9, hx('#ffffff'), hx('#ffe08a'))
    sparkle(s, 38, 12, hx('#ffffff'), hx('#ffe08a'))
    sparkle(s, 37, 26, hx('#fff6d0'), hx('#d8a02e'))
    for x, y in ((9, 20), (40, 7), (8, 14), (41, 20)):
        s.put(x, y, '#ffe08a')
    return s


def moonbloom():
    s = scenes.air(2, 'storm')
    for x, y in ((9, 9), (8, 10), (8, 11), (9, 12), (8, 13), (7, 14), (7, 15), (8, 16)):      # no lightning tonight
        s.p[y][x] = s.p[y][x + 6]
    for y in range(36):                                                                         # a calm deep night
        for x in range(48):
            s.p[y][x] = scenes.blend(s.p[y][x], '#141a40', .3)
    for x, y in ((38, 3), (42, 9), (27, 1), (19, 4), (4, 15), (46, 14), (14, 1), (35, 8)):
        s.put(x, y, '#e8eeff')
    scenes.halo(s, 24, 14, 16, '#283872')                                                       # the bloom's silver light
    scenes.halo(s, 24, 14, 11, '#34488c')

    m = Sprite(48, 36, 0, 0, 1)                                                                 # a low rocky crest
    m.blob([[(2, 36), (10, 32.5), (19, 30.6), (28, 30.4), (37, 31.6), (46, 36)]], '#262b52', '#454c80', '#191d3a')
    m.onto(s, 0, 0)
    for x, y in ((13, 32), (16, 31), (32, 31), (35, 32), (20, 31)):
        s.put(x, y, '#7fa8a0')

    cx, cy = 24.0, 14.0

    def petal(ang, L, Wd):
        ca, sa = math.cos(math.radians(ang)), math.sin(math.radians(ang))
        side = []
        for i in range(17):
            t = i / 16
            side.append((L * t, Wd * math.sqrt(max(0.0, 1 - (2 * t - 1) ** 2)) * (1 - .15 * t)))
        pts = side + [(u, -v) for u, v in reversed(side)]
        return [(cx + u * ca - v * sa, cy + u * sa + v * ca) for u, v in pts]

    def ray(ang, r0, r1):
        ra = math.radians(ang)
        return (round(cx + r0 * math.cos(ra)), round(cy + r0 * math.sin(ra)),
                round(cx + r1 * math.cos(ra)), round(cy + r1 * math.sin(ra)))

    st = Sprite(48, 36, 0, 0, 1)                                                                # stem and leaves
    for y in range(20, 32):
        x = 24 + round(math.sin((y - 20) * .3) * .8)
        st.img.put(x, y, col('#6aac9a'))
        st.img.put(x - 1, y, col('#3f7a6e'))
    st.blob([[(23.5, 29.5), (15, 26.8), (18.5, 29.8)], [(24.5, 28.5), (33, 25.6), (30, 29.0)]],
            '#5a9a8a', '#9ad0c0', '#2f5e56')
    st.outline(OUT)
    st.line(23, 29, 18, 28, '#2f5e56')
    st.line(25, 28, 30, 27, '#2f5e56')
    st.onto(s, 0, 0)

    b = Sprite(48, 36, 0, 0, 1)                                                                 # slim back petals
    b.blob([petal(a, 12.6, 2.8) for a in range(-60, 300, 60)], '#7f98d8', '#b4c8f4', '#4e62a4')
    b.outline(OUT)
    b.onto(s, 0, 0)

    for k, a in enumerate((-90, 150, 30, -150, 90, -30)):                                       # broad front petals, overlapping
        p = Sprite(48, 36, 0, 0, 1)
        p.blob([petal(a, 11.4, 3.9)], '#e6efff', '#ffffff', '#9fb4e2', hd=1, ld=2)
        p.outline(OUT)
        x0, y0, x1, y1 = ray(a, 5.0, 9.0)
        p.img.line(x0, y0, x1, y1, col('#b8c9ee'))
        p.onto(s, 0, 0)

    c = Sprite(48, 36, 0, 0, 1)                                                                 # dark heart with a crescent moon
    c.blob([E(cx, cy, 3.7, 3.7)], '#232c66', '#33408a', '#181e4a')
    moon = c.mask([E(cx - .5, cy + .3, 3.0, 3.0)]) - c.mask([E(cx + 1.0, cy - .9, 2.5, 2.5)])
    for x, y in moon:
        c.img.p[y][x] = col('#fff0b8')
    c.outline(OUT)
    c.onto(s, 0, 0)
    for x, y in moon:                                                                           # lit edge of the moon
        if (x - 1, y) not in moon or (x, y + 1) not in moon:
            s.put(x, y, '#fffbe6')

    sparkle(s, 37, 5, hx('#ffffff'), hx('#bcd0ff'))
    sparkle(s, 10, 8, hx('#ffffff'), hx('#bcd0ff'))
    sparkle(s, 39, 21, hx('#ffffff'), hx('#bcd0ff'))
    for x, y in ((8, 19), (13, 4), (41, 15), (33, 1), (6, 25), (42, 27)):                      # floating motes of light
        s.put(x, y, '#cfe0ff')
    return s


def sunpetal():
    s = scenes.found('bush', 2)
    cx, cy = 24.0, 12.5
    scenes.halo(s, cx, cy, 20, '#d4e8ec', ry=.8)                       # the sun-glow over the meadow
    scenes.halo(s, cx, cy, 16, '#eeeccc', ry=.8)
    scenes.halo(s, cx, cy, 12, '#f8f0c8', ry=.8)
    for k in range(16):                                                # rays of light round it
        a = math.pi * 2 * k / 16 + math.pi / 16
        r1 = 18 if k % 2 == 0 else 15
        c = '#ffc83a' if k % 2 == 0 else '#ffe07a'
        x0, y0 = cx + math.cos(a) * 12.5, cy + math.sin(a) * 12.5
        x1, y1 = cx + math.cos(a) * r1, cy + math.sin(a) * r1
        s.line(round(x0), round(y0), round(x1), round(y1), c)
    scenes.shadow(s, 24, 30, 7, '#3f7430')

    st = Sprite(48, 36, 0, 0, 1)                                       # stem and two leaves
    GR = ('#4f9a3a', '#8fd066', '#2f6a24')
    st.blob(["23,17 25,17 25,31 23,31"], *GR)
    st.blob(["23.4,26.4 19.6,22.6 15.2,22.4 17.4,25.6 21.4,27.6"], *GR)
    st.blob(["24.6,24.4 28.4,20.4 32.8,19.8 30.8,23.2 26.6,25.6"], *GR)
    st.outline(OUT)
    st.img.line(22, 26, 18, 23, col('#2f6a24'))
    st.img.line(26, 24, 30, 21, col('#2f6a24'))
    st.onto(s, 0, 0)

    def petal(a, r0, r1, w, p=.7):
        ca, sa = math.cos(a), math.sin(a)
        side = []
        n = 14
        for i in range(n + 1):
            t = i / n
            r = r0 + (r1 - r0) * t
            hw = w * max(0.0, math.sin(math.pi * t ** p))
            side.append((r, hw))
        pts = [(cx + ca * r - sa * hw, cy + sa * r + ca * hw) for r, hw in side]
        pts += [(cx + ca * r + sa * hw, cy + sa * r - ca * hw) for r, hw in reversed(side)]
        return pts

    hd = Sprite(48, 36, 0, 0, 1)
    BACK = ('#d88a18', '#f2b838', '#9a5410')
    FRONT = ('#ffc42e', '#fff0a0', '#d8901c')
    hd.blob([petal(math.pi / 4 * (k + .5), 2, 9.6, 3.0, .8) for k in range(8)], *BACK)   # short back petals
    for k in range(8):                                                 # long pointed front petals, edged in amber
        p = Sprite(48, 36, 0, 0, 1)
        p.blob([petal(math.pi / 4 * k - math.pi / 2, 2, 12, 3.0, .6)], *FRONT)
        p.outline('#b0681a')
        for y in range(36):
            for x in range(48):
                c = p.img.p[y][x]
                if c[3]:
                    hd.img.p[y][x] = c
    for k in range(8):                                                 # a shine down each front petal
        a = math.pi / 4 * k - math.pi / 2
        hd.img.line(round(cx + math.cos(a) * 5 - .5), round(cy + math.sin(a) * 5 - .5),
                    round(cx + math.cos(a) * 7.5 - .5), round(cy + math.sin(a) * 7.5 - .5), col('#fff6c8'))
    hd.blob([E(cx, cy, 3.9, 3.9)], '#f07a1a', '#ffb04a', '#b04810')   # the warm heart
    hd.outline(OUT)
    for x, y in ((23, 12), (25, 13), (24, 14), (22, 14), (25, 11)):
        hd.img.put(x, y, col('#a83a0c'))
    hd.img.put(22, 11, col('#ffe07a'))
    hd.onto(s, 0, 0)

    sparkle(s, 38, 4, hx('#ffffff'), hx('#fff0a0'))
    sparkle(s, 9, 20, hx('#ffffff'), hx('#ffe07a'))
    for x, y in ((8, 8), (41, 16), (13, 3), (36, 24)):                 # drifting motes of light
        s.put(x, y, '#fff6c8')
    return s


def golden_reel():
    """The River's treasure: its picture is the bigger one (tools/art/hd/golden_reel.png, PixelLab, the user's pick);
    this is that picture made small (each pixel the average of its 8/3 x 8/3 square), for its shape where the small
    picture is used (its silhouette)."""
    big = load_png(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'hd', 'golden_reel.png'))
    s = Img(48, 36)
    k = big.w / 48
    for y in range(36):
        for x in range(48):
            px_ = [big.p[int(y * k + j)][int(x * k + i)] for j in range(3) for i in range(3) if int(y * k + j) < big.h and int(x * k + i) < big.w]
            s.p[y][x] = tuple(sum(p[c] for p in px_) // len(px_) for c in range(3)) + (255,)
    reel = Sprite(48, 36, 0, 0, 1)                                              # the reel itself (its shape: the silhouette)
    for y in range(36):
        for x in range(48):
            if ((x + .5 - 25.6) / 7.6) ** 2 + ((y + .5 - 18.4) / 5.6) ** 2 <= 1:
                reel.img.p[y][x] = s.p[y][x]
    reel.onto(s)
    return s


CARDS = {'golden_reel': golden_reel, 'sunken_crown': sunken_crown, 'tide_pearl': tide_pearl, 'drowned_idol': drowned_idol,
         'meteorite_fragment': meteorite_fragment, 'ancient_coin': ancient_coin, 'golden_acorn': golden_acorn, 'golden_apple': golden_apple, 'moonbloom': moonbloom, 'sunpetal': sunpetal}
