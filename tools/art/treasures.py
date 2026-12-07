"""The Lake's treasures: one cast in a million fishes one up (T.fishing.treasureIn). Drafted with
tools/art/draft.mjs on 2026-12-07 as objects, so they are drawn with the names of items.py, and kept as drafted.
"""
import math  # noqa: F401 (the drawings use it)

import items as _items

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

    cx, cy, k, deg = 24.0, 21.0, 1.1, -7.0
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
    sp.blob([E(*T(0, 1.9), 2.4, 2.1)], '#d02a3a', '#ff7a7a', '#7a1424')                                  # gems
    for sd in (-1, 1):
        sp.blob([E(*T(sd * 7, 1.3), 1.7, 1.7)], '#3f6fe0', '#a8d0ff', '#1b3a8a')
    sp.blob([E(*T(0, -5.6), 1.3, 1.3)], '#d02a3a', '#ff7a7a', '#7a1424')
    BA = ('#cfc8b0', '#f4f0e0', '#857e68')
    barn = [(-11.4, 4.0, 1.4), (-9.0, 5.0, 1.0), (10.6, -2.6, 1.2), (4.2, 4.6, .9)]
    sp.blob([E(*T(bx, by), r, r) for bx, by, r in barn], *BA)                                           # barnacles
    sp.outline(OUT)
    for a, b in (((-12, -1.0), (0, .5)), ((0, .5), (12, -1.0)), ((-12, 3.4), (0, 4.9)), ((0, 4.9), (12, 3.4))):
        p, q = T(*a), T(*b)
        sp.img.line(round(p[0]), round(p[1]), round(q[0]), round(q[1]), col(G[2]))                      # engraved trim
    for bx, by, r in barn:
        x, y = T(bx, by)
        sp.img.put(int(x), int(y), col('#3a3428'))
    gx, gy = T(-.8, 1.2)
    sp.img.put(int(gx), int(gy), col('#ffffff'))
    sp.onto(s, 0, 0)

    w = Sprite(48, 36, 0, 0, 1)                                                                          # a strand of weed draped over it
    path = TP([(6.6, -8.8), (8.2, -4.5), (8.8, -.5), (10.4, 3.6), (12.8, 6.6), (15.6, 8.2), (18.4, 9.2)])
    for (x0, y0), (x1, y1) in zip(path, path[1:]):
        for dx in (0, 1):
            w.img.line(round(x0) + dx, round(y0), round(x1) + dx, round(y1), col('#3f8a3a'))
    fx, fy = path[2]
    w.blob([[(fx + 1, fy), (fx + 4.4, fy - 2.2), (fx + 2, fy + 1.2)]], '#4fae3f', '#8fe08a', '#2a6a2c')  # a frond
    w.outline(OUT)
    for (x0, y0) in path[1:-1]:
        w.img.put(round(x0), round(y0), col('#8fe08a'))
    w.onto(s, 0, 0)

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
    scenes.halo(s, 24, 17, 17, '#1f4a80')                                                                # the pearl's glow in the water
    scenes.halo(s, 24, 17, 12, '#2f6aa8')
    scenes.shadow(s, 24, 32, 17, '#6f6448')

    SHO = ('#7a6ab0', '#b0a0e0', '#3f3478')                                                              # outside of the shell
    NAC = ('#ead8ee', '#fff6fc', '#b49ccc')                                                              # the nacre inside

    def fan(rx, ry, cy, up=True, k=.07):
        pts = []
        for i in range(61):
            a = math.pi * i / 60
            f = 1 - k * abs(math.sin(a * 9))
            pts.append((24 + rx * f * math.cos(a), cy + (-1 if up else 1) * ry * f * math.sin(a)))
        return pts

    sh = Sprite(48, 36, 0, 0, 1)
    sh.blob([fan(15.4, 14.4, 23)], *SHO)                                                                 # upper valve, opened up behind
    sh.blob([fan(13.2, 12.2, 23, k=.05)], *NAC, hd=2)                                                    # its pearly inside
    sh.blob([fan(16.4, 8.4, 23, up=False)], *SHO, hd=1, ld=2)                                            # lower valve
    sh.blob([E(24, 23, 14, 2.2)], '#c8b4d8', None, '#9a84b8')                                            # inside of the lower bowl
    sh.outline(OUT)
    for k in range(1, 9):                                                                                # ribs fanning from the hinge
        a = math.pi * k / 9
        ca, sa = math.cos(a), math.sin(a)
        sh.img.line(round(24 + 3 * ca), round(23 - 3 * sa), round(24 + 11.6 * ca), round(23 - 10.8 * sa), col('#c8b4d8'))
        sh.img.line(round(24 + 8 * ca), round(26 + 2 * sa), round(24 + 14.6 * ca), round(23 + 7 * sa), col(SHO[2]))
    for x, y in ((14, 14), (15, 12), (17, 11)):
        sh.img.put(x, y, col('#ffffff'))
    sh.onto(s, 0, 0)

    pe = Sprite(48, 36, 0, 0, 1)
    pm = pe.blob([E(24, 18, 6.4, 6.4)], '#f2eef8', '#ffffff', '#b8b0d4', hd=2, ld=2)                     # the great pearl
    for x, y in pm:                                                                                      # pink and blue sheen
        dx, dy = x + .5 - 24, y + .5 - 18
        if 2.5 < dx + dy < 7 and math.hypot(dx, dy) < 5.6 and (x + y) % 2 == 0:
            pe.img.p[y][x] = col('#f8cce0')
        elif dx < -1.5 and dy > 1 and math.hypot(dx, dy) < 5.6 and (x + y) % 2 == 0:
            pe.img.p[y][x] = col('#c4e2ff')
    pe.outline(OUT)
    pe.img.rect(20, 14, 21, 15, col('#ffffff'))
    pe.img.put(22, 13, col('#ffffff'))
    pe.onto(s, 0, 0)

    for y in range(25, 36):                                                                              # the lip of the lower valve in front of it
        for x in range(48):
            c = sh.img.p[y][x]
            if c[3]:
                s.p[y][x] = c

    sparkle(s, 33, 10, hx('#ffffff'), hx('#bfe8ff'))
    sparkle(s, 13, 20, hx('#ffffff'), hx('#f8cce0'))
    for bx, by, r in ((6, 8, 1), (8, 3, 0), (41, 12, 1), (43, 6, 0), (39, 2, 0), (5, 16, 0)):            # bubbles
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


CARDS = {'sunken_crown': sunken_crown, 'tide_pearl': tide_pearl, 'drowned_idol': drowned_idol}
