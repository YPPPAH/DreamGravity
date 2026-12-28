"""The materials shaken out of stones, trees and bushes and fished up at the Lake (js/game/forage.js), a
place at a time: Material, Uncommon, Rare, Epic. Drafted with tools/art/draft.mjs on 2026-12-08 and kept as
drafted, each on the backdrop of the place it is found (scenes.found), with the names of items.py at hand.
"""
import math  # noqa: F401 (the drawings use it)

import items as _items

globals().update({k: v for k, v in vars(_items).items() if not k.startswith('__') and k != 'CARDS'})


def cobblestone():
    s = scenes.found('rock', 0)
    s.disc(24, 32.4, 19, '#35251a', ry=2.6)                                                             # the dent they rest in
    for x, y in ((6, 31), (41, 32), (44, 30), (3, 33)):
        s.dots(((x, y), (x + 1, y)), '#9a968a')                                                          # grit chipped off them

    GREY = ('#e2dee8', '#c4c0ca', '#9c98a4', '#6e6a78', '#57525f')       # worn lip, top, face, side, shade
    BLUE = ('#dadeea', '#b8bccc', '#8e93a4', '#626778', '#4b4f5f')
    WARM = ('#e6e0da', '#c8c0b8', '#a29a92', '#736b66', '#5a534f')

    def block(x0, y0, w, h, d, T, crack=()):
        sp = Sprite(48, 36, 0, 0, 1)
        top = [(x0 + .6, y0 + d), (x0 + d, y0 + .3), (x0 + w + d - .6, y0 + .3), (x0 + w, y0 + d)]
        sp.poly(top, T[1])                                                                               # the flat top
        sp.poly([(x0 + w, y0 + d), (x0 + w + d, y0 + .6), (x0 + w + d, y0 + h - .6), (x0 + w, y0 + d + h)], T[3])   # the side in shade
        c = 1.4
        front = [(x0 + c, y0 + d), (x0 + w - c, y0 + d), (x0 + w, y0 + d + c), (x0 + w, y0 + d + h - c),
                 (x0 + w - c, y0 + d + h), (x0 + c, y0 + d + h), (x0, y0 + d + h - c), (x0, y0 + d + c)]
        fm = sp.blob([front], T[2], None, T[4])
        tm = sp.mask([top])
        ymid = y0 + d - 1
        for x, y in tm:                                                                                  # worn smooth: a pale front lip
            if y == ymid:
                sp.img.p[y][x] = hx(T[0])
        sp.outline(OUT)
        for x, y in fm:                                                                                  # a few pits in the cut face
            if sp.img.p[y][x] == hx(T[2]) and (x * 7 + y * 5) % 23 == 0:
                sp.img.p[y][x] = hx(T[3])
        _lines(sp, crack, T[4])
        gx, gy = int(x0 + d + 2), int(y0 + 1)
        sp.img.put(gx, gy, hx('#ffffff'))                                                                # a glint on the polished top
        sp.img.put(gx + 1, gy, hx(T[0]))
        sp.onto(s, 0, 0)
        return sp

    block(24, 21, 12, 8, 3, BLUE)                                                                        # bottom right, behind
    block(9, 20, 13, 9, 3, WARM)                                                                         # bottom left
    top = block(15, 9, 13, 9, 3, GREY, crack=((24, 15, 25, 17),))                                        # the one stacked on top
    shade = {hx(T[i]): hx(T[3]) for T in (WARM, BLUE) for i in (0, 1, 2)}
    lowest = {}
    for y in range(36):
        for x in range(48):
            if top.img.p[y][x][3]:
                lowest[x] = y
    for x, y in lowest.items():                                                                          # where the top stone rests, a thin shadow
        c = s.get(x, y + 1)
        if c in shade:
            s.put(x, y + 1, shade[c])
    return s


def gravel():
    s = scenes.found('rock', 1)
    scenes.shadow(s, 24, 33, 17, '#33241a')
    r = scenes.lcg(321)
    GREY = ('#a8a4ae', '#d2ced8', '#6a6573')
    SLATE = ('#6f6c7a', '#9895a6', '#45424f')
    TAN = ('#c8ac86', '#ecd8b6', '#8a7254')
    BROWN = ('#94704f', '#bf9670', '#5f4430')
    TONES = (GREY, TAN, SLATE, BROWN, GREY, TAN, SLATE)
    CREV = '#2a2630'

    stones = []
    cx, base, H_, W_ = 24.0, 32.0, 17.0, 16.5
    for row in range(8):                                                           # rows of stones up the heap
        y = base - 1.6 - row * 2.6
        if y <= base - H_ + 1.5:
            break
        k = (base - y) / H_
        hw = W_ * (1 - k) ** 0.7
        x = cx - hw + 1.6 + (row % 2) * 1.6
        for _ in range(14):
            if x >= cx + hw - 1.2:
                break
            rad = 2.0 + next(r) * 1.0
            stones.append((x + next(r) * .8, y + next(r) * .8 - .4, rad, TONES[int(next(r) * len(TONES))]))
            x += 3.4 + next(r) * 1.1
    stones.append((cx + .3, base - H_ + 2.2, 2.2, TAN))                            # the stone on top
    stones.sort(key=lambda st: st[1])                                              # back rows first

    def poly_for(sx, sy, rad):
        n = 5 + int(next(r) * 2)
        a0 = next(r) * math.pi * 2
        pts = []
        for j in range(n):
            a = a0 + j * 2 * math.pi / n + (next(r) - .5) * .5
            rr = rad * (.75 + .35 * next(r))
            pts.append((sx + rr * math.cos(a), sy + rr * .8 * math.sin(a)))
        return pts

    sp = Sprite(48, 36, 0, 0, 1)
    owner = {}
    for i, (sx, sy, rad, t) in enumerate(stones):
        for q in sp.mask([poly_for(sx, sy, rad)]):
            owner[q] = i

    for _ in range(2):                                                             # close the little gaps inside the heap
        add = []
        for yy in range(36):
            for xx in range(48):
                if (xx, yy) in owner:
                    continue
                nb = [owner.get(q) for q in ((xx + 1, yy), (xx - 1, yy), (xx, yy + 1), (xx, yy - 1))]
                if sum(v is not None and v >= 0 for v in nb) >= 3:
                    add.append((xx, yy))
        for q in add:
            owner[q] = -1

    for (x, y), k in owner.items():
        if k < 0:
            sp.img.p[y][x] = col(CREV)
            continue
        base_, hi, lo = stones[k][3]
        right, below = owner.get((x + 1, y)), owner.get((x, y + 1))
        if (below is not None and below != k) or (right is not None and right != k):
            c = CREV                                                               # a dark crack between every two stones
        elif owner.get((x - 1, y - 1)) != k:
            c = hi
        elif owner.get((x + 1, y + 1)) != k:
            c = lo
        else:
            c = base_
        sp.img.p[y][x] = col(c)
    sp.outline(OUT)
    sp.onto(s, 0, 0)

    for lx, ly, lr, t in ((4.6, 32.8, 1.7, SLATE), (43.4, 33.0, 1.8, TAN), (39.6, 34.6, 1.3, GREY), (9.0, 34.6, 1.3, BROWN)):
        st = Sprite(48, 36, 0, 0, 1)                                               # a few spilled in front
        st.blob([poly_for(lx, ly, lr)], *t)
        st.outline(OUT)
        st.onto(s, 0, 0)
    return s


def sand():
    s = scenes.found('rock', 2)
    scenes.shadow(s, 24, 33, 21, '#2e2016')
    S, SH, SL, SM = '#e8c47c', '#fbe6b0', '#a07838', '#c99c55'
    sp = Sprite(48, 36, 0, 0, 1)
    pts = []
    for i in range(41):                                                              # rounded top, flaring foot
        x = 4 + i
        t = min(1.0, abs(x - 24) / 20.4)
        h = 17.6 * max(0.0, 1 - t ** 1.3) ** 1.4
        pts.append((x, 33.4 - h))
    m = sp.blob([pts], S, SH, SL, hd=2, ld=2)
    for x, y in m:                                                                   # the far slope in shade
        if sp.img.p[y][x] == col(S) and x + .5 > 25.5 + (y - 15) * .5:
            sp.img.p[y][x] = col(SM)
    for x, y in m:                                                                   # grains catching the light
        c = sp.img.p[y][x]
        if (x * 7 + y * 13) % 11 == 0:
            if c == col(S):
                sp.img.p[y][x] = col(SH)
            elif c == col(SM):
                sp.img.p[y][x] = col(SL)
        elif (x * 5 + y * 3) % 17 == 0 and c == col(S):
            sp.img.p[y][x] = col(SM)
    sp.outline(OUT)
    for x, y in ((23, 16), (24, 16), (22, 17), (21, 17), (19, 19)):                  # the lit crest
        sp.img.put(x, y, col('#fff6d8'))
    for x0, y0, x1, y1 in ((29, 20, 32, 25), (34, 26, 37, 30), (15, 24, 13, 27)):    # little slides down the slope
        sp.img.line(x0, y0, x1, y1, col(SL if x0 > 20 else SM))
    sp.onto(s, 0, 0)
    for x, y in ((1, 34), (45, 34), (9, 35), (38, 35), (2, 30)):                     # grains scattered round it
        s.put(x, y, SH)
        s.put(x + 1, y, SM)
    for x, y, c in ((46, 31, S), (17, 35, S), (30, 35, SH), (5, 35, SM), (42, 35, S)):
        s.put(x, y, c)
    return s


def clay():
    s = scenes.found('rock', 3)
    scenes.ell(s, 24, 31, 19, 3.6, '#cbb27e')                                                         # sand darkened by the wet clay
    scenes.ell(s, 24, 31.4, 15.5, 2.2, '#a88c5a')                                                     # its shadow
    sp = Sprite(48, 36, 0, 0, 1)
    CL = ('#a8553a', '#d0805e', '#6c3024')
    body = [E(24, 25.6, 15, 5.8), E(23, 21, 11.4, 7.6), E(30, 22.6, 7.6, 5.6)]
    m = sp.mask(body)
    sp.blob(body, *CL, hd=2, ld=2)                                                                    # the slumped lump
    for x, y in list(m):                                                                              # it sags flat where it sits
        if y > 30:
            sp.img.clear(x, y)
    m = {(x, y) for x, y in m if y <= 30}
    for x in range(48):
        if (x, 30) in m and (x, 29) in m:
            sp.img.p[30][x] = col(CL[2])
    sp.outline(OUT)

    cx, cy, rx, ry = 29.5, 21.6, 4.4, 3.2                                                             # the thumb print, pressed in
    tm = sp.mask([E(cx, cy, rx, ry)])
    for x, y in tm:
        d = math.hypot((x + .5 - cx) / rx, (y + .5 - cy) / ry)
        if (x, y - 1) not in tm or (x - 1, y - 1) not in tm:
            c = '#6a2e20'                                                                             # shaded upper lip of the dent
        elif (x, y + 1) not in tm or (x + 1, y + 1) not in tm:
            c = '#e8a080'                                                                             # lit lower lip
        elif abs(d - .5) < .16:
            c = '#c26c4c'                                                                             # a ridge of the print
        else:
            c = '#8a402c'
        sp.img.p[y][x] = col(c)

    for a in range(195, 262, 6):                                                                      # a wet sheen curving over the dome
        ca, sa = math.cos(math.radians(a)), math.sin(math.radians(a))
        x, y = int(23 + 8.6 * ca), int(21 + 5.4 * sa)
        sp.img.put(x, y, col('#f0c2a8'))
        sp.img.put(x + 1, y + 1, col('#e09a7c'))
    for x, y in ((17, 17), (18, 16), (19, 16)):
        sp.img.put(x, y, col('#ffffff'))
    for x, y in ((12, 25), (12, 26), (13, 24)):                                                       # gloss low on the left
        sp.img.put(x, y, col('#e8a888'))
    for x, y in ((33, 27), (34, 27), (35, 26)):                                                       # reflected light on the shaded side
        sp.img.put(x, y, col('#b8603f'))
    sp.onto(s, 0, 0)
    return s


def flint():
    s = scenes.found('rock', 3)
    scenes.shadow(s, 22, 32, 14, '#57524f')                                                   # its shadow on the gravel
    sp = Sprite(48, 36, 0, 0, 1)
    body = "8,31 5,25 11,17 21,11 33,6 43,3 38,13 31,21 22,27 13,32"
    sp.blob([body], '#2e2c38', '#8a94b2', '#15131b')                                           # the knapped blank
    sp.erase([E(17.6, 30.0, 1.2, 1.1), E(34.8, 17.4, 1.1, 1.2), E(15.6, 14.4, 1.1, 1.0)])     # chips knocked from the edges
    m = {(x, y) for y in range(36) for x in range(48) if sp.img.p[y][x][3]}
    A = (8.0, 28.0)
    L = math.hypot(34, 24)
    u = (34 / L, -24 / L)
    n = (-u[1], u[0])                                                                          # points down-right

    def tw(x, y):
        dx, dy = x + .5 - A[0], y + .5 - A[1]
        return dx * u[0] + dy * u[1], dx * n[0] + dy * n[1]

    def at(t, w):
        return int(A[0] + u[0] * t + n[0] * w), int(A[1] + u[1] * t + n[1] * w)

    UP = ((-99, 12, '#3c3c50'), (12, 25, '#4c4e64'), (25, 99, '#3a3a4e'))                       # lit facets above the ridge
    LO = ((-99, 8, '#28262f'), (8, 21, '#1e1c26'), (21, 99, '#2a2834'))                        # shaded facets below it
    near = ((1, 0), (-1, 0), (0, 1), (0, -1))
    inner = {(x, y) for x, y in m if all((x + dx, y + dy) in m for dx, dy in near)}
    for x, y in inner:
        t, w = tw(x, y)
        if abs(w) < .55:
            c = '#9aaccc'                                                                      # the sharp ridge
        else:
            c = next(cc for t0, t1, cc in (UP if w < 0 else LO) if t0 <= t < t1)
        sp.img.p[y][x] = hx(c)
    sp.outline(OUT)

    for tc, wc, hot, soft in ((5.5, -2.8, '#ffffff', '#bcd4f4'), (18.5, -3.0, '#ffffff', '#bcd4f4'), (30.5, -1.8, '#ffffff', '#bcd4f4'),
                              (2.5, 3.0, '#8fa8d0', '#5f7090'), (14.5, 3.6, '#8fa8d0', '#5f7090'), (26.5, 2.6, '#8fa8d0', '#5f7090')):
        for k in (-2, -1, 0, 1, 2):                                                            # a curved glint on each shell-shaped facet
            x, y = at(tc + k, wc + .25 * k * k)
            if (x, y) in inner:
                sp.img.put(x, y, hx(hot if k == 0 else soft))
    sp.onto(s, 0, 0)
    gx, gy = at(18.5, -3.0)
    sparkle(s, gx, gy, hx('#ffffff'), hx('#bcd4f4'))                                           # the brightest facet glitters
    return s


def coal():
    s = scenes.found('rock', 0)
    s.disc(24, 32, 22, '#4a3f50', ry=5)                                                                # the ash it lies in
    s.disc(23, 31.4, 17, '#5e5468', ry=3.4)
    for x in range(30, 48):                                                                            # the ember's glow on the ash
        for y in range(28, 36):
            d = ((x - 41) / 6.5) ** 2 + ((y - 31.5) / 3) ** 2
            if d <= .45 or (d <= 1 and (x + y) % 2 == 0):
                s.put(x, y, '#8a4a52')
    K0, K1, K2, K3 = '#100d14', '#1a171f', '#2b2733', '#4a4654'
    RIDGE, GLINT = '#7c778c', '#c4c0d4'
    lumps = (
        ("17,25 16,18 21,11 28,10 33,14 34,20 30,26 23,27", "16,18 21,11 28,10 25,15 18,19", "28,10 33,14 34,20 30,26 27,20 25,15",
         ((18, 18, 24, 15), (25, 15, 27, 20), (25, 14, 27, 11)), ((20, 13), (21, 12), (22, 12)), ((19, 21, 23, 25),), ()),
        ("6,29 7,23 11,19 17,20 19,25 17,30 11,31", "7,23 11,19 17,20 13,23", "13,23 17,20 19,25 17,30 15,26",
         ((8, 23, 12, 22), (13, 23, 15, 26)), ((10, 20), (9, 21)), ((8, 26, 12, 29),), ()),
        ("30,29 31,22 36,18 42,19 44,25 41,30 35,31", "31,22 36,18 42,19 38,23", "38,23 42,19 44,25 41,30 39,26",
         ((32, 22, 37, 22), (38, 23, 39, 26)), ((35, 19), (36, 19), (34, 20)), ((32, 25, 36, 29),),
         ((40, 27, 'r'), (41, 27, 'n'), (40, 28, 'n'), (41, 28, 'y'), (39, 29, 'r'), (40, 29, 'n'))),
        ("19,34 20,29 24,26 29,27 31,31 28,34.5", "20,29 24,26 29,27 25,29", "25,29 29,27 31,31 28,34.5 26,31",
         ((21, 29, 24, 28), (25, 29, 26, 31)), ((23, 27), (24, 27)), (), ()),
    )
    for body, top, side, ridges, glints, splits, hot in lumps:
        sp = Sprite(48, 36, 0, 0, 1)
        sp.blob([body], K2)
        sp.poly(side, K1)
        sp.poly(top, K3)
        sp.outline(OUT)
        _lines(sp, splits, K1)                                                                         # a soft facet split on the front face
        _lines(sp, ridges, RIDGE)                                                                      # the edges between facets catch the light
        for x, y in glints:                                                                            # glossy glints on the lit faces
            sp.img.put(x, y, col(GLINT))
        for x, y, k in hot:                                                                            # an ember still alive in one corner
            sp.img.put(x, y, FIRE[k])
        for x, y, k in hot:
            for q in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
                c = sp.img.get(*q)
                if c in (col(K1), col(K2), col(K3), col(RIDGE)):
                    sp.img.put(q[0], q[1], '#6a1c2c')
                elif c == col(OUT):
                    sp.img.put(q[0], q[1], FIRE['R'])
        sp.onto(s, 0, 0)
    for x, y, k in ((44, 21, 'n'), (46, 16, 'r'), (43, 13, 'y')):                                      # a few sparks
        s.put(x, y, FIRE[k])
    return s


def copper_ore():
    s = scenes.found('rock', 1)
    s.disc(24, 31.6, 18, '#3a2a1c', ry=2.8)                                                              # the ground it was dug from
    s.disc(23, 31.2, 13, '#2e2016', ry=1.5)
    sp = Sprite(48, 36, 0, 0, 1)
    R = ('#7a7080', '#a89eaa', '#4a424f')
    CU = ('#e8822e', '#ffd08a', '#9a4a1e')
    VG = ('#3fae86', '#8ee6c0', '#23705a')
    body = "10.6,29 11,22 13.6,16.6 17,14.6 19,11 23.6,10.4 26,7.6 31,8.6 33.4,11.4 36.4,12.6 38.6,19 37,22.4 38,26 34,30.4 27,31.6 23,30.6 16,31.6"
    m = sp.blob([body], *R, hd=1, ld=2)                                                                  # the broken lump

    def inlay(shapes, *tones, **kw):
        t = Sprite(48, 36, 0, 0, 1)
        mm = t.blob(shapes, *tones, **kw) & m
        for x, y in mm:
            sp.img.p[y][x] = t.img.p[y][x]
        return mm

    inlay(["12,18 17,14 19,10.6 23.6,10 26,7 31.4,8.2 34,11.4 29.6,16.4 21,17.6"], '#9a909e', '#c4bac6', None)   # lit top facet
    inlay(["29.6,16.4 34,11.4 37,12.4 39.2,19 37.4,22.4 38.6,26 34.4,31 31,24"], '#5c5462', None, '#433b48')     # shaded flank
    inlay(["10,30 11,22 12,18 21,17.6 29.6,16.4 31,24 34.4,31 27,32 16,32"], '#7a7080', None, '#4e4654')       # front face
    _lines(sp, ((13, 18, 21, 17), (21, 17, 29, 16), (30, 16, 31, 23), (31, 24, 33, 29)), '#b8aec0')       # ridges between the faces
    _lines(sp, ((30, 15, 33, 12),), '#c4bac6')

    v = Sprite(48, 36, 0, 0, 1)                                                                          # bold copper veins, one seam
    for a, b, c, d in ((13, 25, 19, 22), (19, 22, 25, 23), (25, 23, 30, 20), (24, 22, 23, 18), (26, 27, 31, 29)):
        v.img.line(a, b, c, d, col(CU[0]))
        v.img.line(a, b + 1, c, d + 1, col(CU[0]))
    _lines(v, ((23, 18, 25, 13),), CU[0])
    vein = {(x, y) for y in range(36) for x in range(48) if v.img.p[y][x][3] and (x, y) in m}
    for x, y in vein:
        top = (x, y - 1) not in vein
        sp.img.p[y][x] = col(CU[1] if top and (x % 3 == 0) else CU[0] if top else CU[2])

    for e in (E(15.6, 27.4, 2.6, 1.8), E(34.4, 22.4, 2.0, 2.2), E(28.6, 12.2, 2.2, 1.4)):
        pm = inlay([e], *VG)                                                                             # verdigris patches
        for x, y in pm:
            if (x * 3 + y) % 5 == 0:
                sp.img.p[y][x] = col(VG[1])

    for e in (E(24.4, 23.2, 2.8, 2.2), E(18.4, 21.8, 1.9, 1.7), E(30.6, 19.6, 1.9, 1.7)):
        inlay([e], *CU)                                                                                  # bulging copper nodules

    sp.blob([E(42, 30.4, 2.4, 1.7)], *R)                                                                 # a chipped-off fragment
    sp.outline(OUT)
    sp.img.put(42, 30, col(CU[0]))
    sp.img.put(41, 30, col(CU[1]))
    for x, y in ((17, 21), (30, 19), (17, 16), (22, 12)):                                               # glints
        sp.img.put(x, y, col('#ffffff'))
    sp.onto(s, 0, 0)
    sparkle(s, 24, 22, hx('#ffffff'), hx('#ffd08a'))
    sparkle(s, 41, 9, hx('#ffffff'), hx('#ffd08a'))
    return s


def iron_ore():
    s = scenes.found('rock', 2)
    scenes.shadow(s, 24, 32, 14, '#2e2018')
    R0, R1, R2, R3, R4 = '#34160f', '#5e281c', '#83402a', '#a95c3c', '#cf8a62'      # crack, shade, body, lit, edge
    M0, M1, M2 = '#2e2c38', '#5e5c70', '#b8b6cc'                                     # the iron: dark, mid, shine
    ROCK = "10,28 12,19 17,13 23,12 27,8 33,10 37,16 39,24 35,30 24,31.5 15,31"
    TOP = "12,19 17,13 23,12 27,8 33,10 29,15 21,17"
    SIDE = "29,15 33,10 37,16 39,24 35,30 31,23"
    sp = Sprite(48, 36, 0, 0, 1)
    body = sp.blob([ROCK], R2, None, R1, ld=1)
    sp.blob([SIDE], R1, None, '#4a1f16')                                             # the shaded flank
    sp.blob([TOP], R3, R4, None)                                                     # the lit top
    sp.outline(OUT)
    inner = {(x, y) for x, y in body
             if all(q in body for q in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)))}
    _lines(sp, ((21, 17, 29, 15),), R4)                                              # the ridge where top meets face

    met = Sprite(48, 36, 0, 0, 1)
    met.blob(["15,22 19,20 22,21 21,24 17,25 14,24.5", "24,22 28,20.6 30,23 28,26 24,26.4 22.6,24.4",
              "19,13 23,12.6 24.6,14.6 21,16 18,15.6", "33,17 36,18.6 36.4,22 33.6,21.4",
              "17,27.6 21,27 22,29.4 18,30"], M1, M2, M0)                            # patches of metal in the stone
    for a, b in (((21, 23), (24, 24)), ((28, 22), (33, 19)), ((22, 15), (26, 12)),
                 ((18, 25), (19, 27)), ((28, 25), (31, 28)), ((14, 23), (12, 22))):  # jagged veins joining them
        met.img.line(a[0], a[1], b[0], b[1], col(M0))
    for y in range(36):
        for x in range(48):
            if met.img.p[y][x][3] and (x, y) in inner:
                sp.img.p[y][x] = met.img.p[y][x]
    _lines(sp, ((13, 20, 14, 22), (36, 25, 34, 27)), R0)                             # cracks in the rock
    for x, y in ((16, 21), (25, 22), (20, 13), (34, 18)):                           # metal catching the light
        sp.img.put(x, y, col('#ffffff'))
    sp.onto(s, 0, 0)
    sparkle(s, 25, 21, hx('#ffffff'), hx('#b8b6cc'))
    sparkle(s, 9, 9, hx('#e8f0e0'), hx('#7a9a6a'))
    return s


def tin_ore():
    s = scenes.found('rock', 1)
    s.disc(24, 31.6, 18, '#3a2a1c', ry=2.8)                                                              # the ground it was dug from
    s.disc(23, 31.2, 13, '#2e2016', ry=1.5)
    sp = Sprite(48, 36, 0, 0, 1)
    R = ('#6a5e58', '#94867c', '#40362f')
    CU = ('#d4d9e4', '#ffffff', '#7d8496')
    VG = ('#a7b6c6', '#e4eef8', '#5f6e80')
    body = "10.6,29 11,22 13.6,16.6 17,14.6 19,11 23.6,10.4 26,7.6 31,8.6 33.4,11.4 36.4,12.6 38.6,19 37,22.4 38,26 34,30.4 27,31.6 23,30.6 16,31.6"
    m = sp.blob([body], *R, hd=1, ld=2)                                                                  # the broken lump

    def inlay(shapes, *tones, **kw):
        t = Sprite(48, 36, 0, 0, 1)
        mm = t.blob(shapes, *tones, **kw) & m
        for x, y in mm:
            sp.img.p[y][x] = t.img.p[y][x]
        return mm

    inlay(["12,18 17,14 19,10.6 23.6,10 26,7 31.4,8.2 34,11.4 29.6,16.4 21,17.6"], '#857668', '#ab9c8e', None)   # lit top facet
    inlay(["29.6,16.4 34,11.4 37,12.4 39.2,19 37.4,22.4 38.6,26 34.4,31 31,24"], '#4e433c', None, '#372e28')     # shaded flank
    inlay(["10,30 11,22 12,18 21,17.6 29.6,16.4 31,24 34.4,31 27,32 16,32"], '#6a5e58', None, '#443a33')       # front face
    _lines(sp, ((13, 18, 21, 17), (21, 17, 29, 16), (30, 16, 31, 23), (31, 24, 33, 29)), '#a09284')       # ridges between the faces
    _lines(sp, ((30, 15, 33, 12),), '#ab9c8e')

    v = Sprite(48, 36, 0, 0, 1)                                                                          # bold copper veins, one seam
    for a, b, c, d in ((13, 25, 19, 22), (19, 22, 25, 23), (25, 23, 30, 20), (24, 22, 23, 18), (26, 27, 31, 29)):
        v.img.line(a, b, c, d, col(CU[0]))
        v.img.line(a, b + 1, c, d + 1, col(CU[0]))
    _lines(v, ((23, 18, 25, 13),), CU[0])
    vein = {(x, y) for y in range(36) for x in range(48) if v.img.p[y][x][3] and (x, y) in m}
    for x, y in vein:
        top = (x, y - 1) not in vein
        sp.img.p[y][x] = col(CU[1] if top and (x % 3 == 0) else CU[0] if top else CU[2])

    for e in (E(15.6, 27.4, 2.6, 1.8), E(34.4, 22.4, 2.0, 2.2), E(28.6, 12.2, 2.2, 1.4)):
        pm = inlay([e], *VG)                                                                             # verdigris patches
        for x, y in pm:
            if (x * 3 + y) % 5 == 0:
                sp.img.p[y][x] = col(VG[1])

    for e in (E(24.4, 23.2, 2.8, 2.2), E(18.4, 21.8, 1.9, 1.7), E(30.6, 19.6, 1.9, 1.7)):
        inlay([e], *CU)                                                                                  # bulging copper nodules

    sp.blob([E(42, 30.4, 2.4, 1.7)], *R)                                                                 # a chipped-off fragment
    sp.outline(OUT)
    sp.img.put(42, 30, col(CU[0]))
    sp.img.put(41, 30, col(CU[1]))
    for x, y in ((17, 21), (30, 19), (17, 16), (22, 12)):                                               # glints
        sp.img.put(x, y, col('#ffffff'))
    sp.onto(s, 0, 0)
    sparkle(s, 24, 22, hx('#ffffff'), hx('#e4eef8'))
    sparkle(s, 41, 9, hx('#ffffff'), hx('#e4eef8'))
    return s


def salt_crystals():
    s = scenes.found('rock', 4)
    scenes.dith(s, 9, 32, 41, 33, '#9c8a62')                                                             # where it rests on the sand

    PALE = ('#ffffff', '#ead6e2', '#a8809a')
    PINK = ('#fff0f6', '#f2bcd0', '#b06a8c')
    bad = hx(OUT)[:3]

    def cube(x, y, u, w, v, tones=PALE, hopper=False):
        p0 = (x, y)
        pu = (x + u[0], y + u[1])
        pw = (x + w[0], y + w[1])
        pf = (x + u[0] + w[0], y + u[1] + w[1])

        def d(p):
            return (p[0], p[1] + v)

        sp = Sprite(48, 36, 0, 0, 1)
        sp.poly([p0, pu, d(pu), d(pf), d(pw), pw], tones[1])                                            # lit left face
        sp.poly([pu, pf, d(pf), d(pu)], tones[2])                                                        # shaded right face
        sp.poly([p0, pu, pf, pw], tones[0])                                                              # bright top
        sp.outline(OUT)

        def L(a, b, c):
            x0, y0, x1, y1 = round(a[0] - .5), round(a[1] - .5), round(b[0] - .5), round(b[1] - .5)
            n = max(abs(x1 - x0), abs(y1 - y0), 1)
            for i in range(n + 1):
                px_, py_ = round(x0 + (x1 - x0) * i / n), round(y0 + (y1 - y0) * i / n)
                cur = sp.img.get(px_, py_)
                if cur[3] and cur[:3] != bad:
                    sp.img.put(px_, py_, col(c))

        L((pf[0] - .3, pf[1] + .8), (pf[0] - .3, pf[1] + v - .8), '#ffffff')                          # the sharp front edge catches light
        if hopper:                                                                                       # the stepped hollow of a salt cube's face
            cx, cy = (p0[0] + pf[0]) / 2, (p0[1] + pf[1]) / 2
            k = .45
            q = [(cx + (p[0] - cx) * k, cy + (p[1] - cy) * k) for p in (p0, pu, pf, pw)]
            for a, b in zip(q, q[1:] + q[:1]):
                L(a, b, tones[1])
        return sp, y + u[1] + w[1] + v

    dy = 4
    items = [
        cube(30, 6 + dy, (4, 2), (-4.5, 2.2), 9, PINK, True),           # tall column at the back
        cube(18, 10 + dy, (4.5, 2.2), (-4.5, 2.2), 5.5),                # back left
        cube(24, 12 + dy, (6.5, 3.2), (-6.5, 3.2), 7.5, PALE, True),    # the big one
        cube(34, 17 + dy, (4.5, 1.8), (-3.5, 2.6), 6, PINK),            # front right, tipped
        cube(15, 18 + dy, (4.5, 2.3), (-4, 2.2), 6),                    # front left
        cube(6, 29, (2.6, 1.3), (-2.6, 1.3), 3, PINK),                  # loose cubes on the sand
        cube(42, 29, (3, 1), (-2.2, 1.8), 3),
        cube(24.5, 32, (1.8, .9), (-1.8, .9), 2),
    ]
    for sp, _ in sorted(items, key=lambda t: t[1]):
        sp.onto(s, 0, 0)

    sparkle(s, 30, 10, hx('#ffffff'), hx('#ffd8e6'))
    sparkle(s, 12, 23, hx('#ffffff'), hx('#ffd8e6'))
    for x, y in ((6, 8), (41, 6), (43, 16), (5, 17), (20, 5)):
        s.put(x, y, '#e6fbff')
    return s


def lichen():
    s = scenes.found('rock', 0)
    for x in range(48):                                                                                  # the cliff top it rests on
        top = 29 + (round(math.sin(x * .5) * .8) if (x < 8 or x > 40) else 0)
        s.rect(x, top, x, 35, '#5f5a6c')
        s.put(x, top, '#7d7890')
        for y in range(top + 2, 36):
            if (x * 3 + y * 5) % 11 == 0:
                s.put(x, y, '#46415a')
    for x in (3, 7, 42, 45):
        s.dots(((x, 28), (x - 1, 29), (x + 1, 29)), '#5aa84a')

    sp = Sprite(48, 36, 0, 0, 1)
    S, SH_, SL = '#8e8a98', '#bcb8c6', '#585466'
    m = sp.blob([E(22, 20.4, 13.4, 8.6), E(29, 17.6, 9.4, 7.4), E(15, 22.4, 7, 6)], S, SH_, SL, hd=2, ld=2)   # a lumpy stone
    for x, y in list(m):                                                                                 # flat where it sits
        if y >= 29:
            sp.img.clear(x, y)
            m.discard((x, y))
    for x, y in m:
        if (x, y + 1) not in m:
            sp.img.p[y][x] = hx(SL)
    GREEN = ('#a8c87a', '#dcf2b4', '#6a8e4a')
    YELLOW = ('#e2c84a', '#fbeea0', '#a8862a')
    patches = ((17.5, 16.4, 4.8, GREEN, 0.3), (30.4, 13.8, 3.8, YELLOW, 1.7), (32, 22.8, 4.4, GREEN, 2.9),
               (20.4, 24.2, 3.4, YELLOW, 4.1), (10.6, 22, 2.6, YELLOW, 5.3), (25.6, 19.4, 2.0, GREEN, 0.9),
               (37.6, 17.4, 2.2, GREEN, 3.3))
    lo = hx(SL)
    for cx, cy, r, (b, l, dk), ph in patches:                                                            # round crusty patches
        for x, y in m:
            dx, dy = x + .5 - cx, y + .5 - cy
            dist = math.hypot(dx, dy)
            a = math.atan2(dy, dx)
            rr = r * (1 + .07 * math.sin(a * 3 + ph) + .05 * math.sin(a * 5 + 2 * ph))
            if dist > rr:
                continue
            was = sp.img.p[y][x]
            if dist > rr - 1.0:
                c = l                                                                                    # pale growing margin
            elif (x * 5 + y * 3) % 9 == 0:
                c = dk                                                                                   # granular crust
            elif (x * 7 + y * 2) % 11 == 0:
                c = l
            else:
                c = b
            if was == lo and c != l:
                c = dk
            sp.img.p[y][x] = hx(c)
    sp.outline(OUT)
    sp.img.line(36, 26, 31, 27, hx(SL))                                                                  # a hairline crack
    sp.img.put(14, 15, hx('#ffffff'))
    sp.img.put(15, 14, hx('#ffffff'))
    sp.onto(s, 0, 0)
    scenes.shadow(s, 24, 30, 13, '#46415a')
    sparkle(s, 43, 21, hx('#ffffff'), hx('#e0f4b0'))
    sparkle(s, 4, 19, hx('#ffffff'), hx('#e0f4b0'))
    return s


def gold_nugget():
    s = scenes.found('rock', 1)
    scenes.shadow(s, 25, 30, 14, '#22160e')
    sp = Sprite(48, 36, 0, 0, 1)
    body = "9,25 10,19.6 13.6,14.4 17,11.4 21,10.6 24.4,12 27,10 31.6,10.6 35.6,13.6 38.6,18 39.6,23 37.6,27.4 32,29.6 24,30.2 15,29.8 10.6,28"
    m = sp.mask([body])
    domes = [(19.6, 15.4, 6, 5), (30.6, 14.6, 6, 4.6), (24.4, 22.4, 8, 5.6), (14, 23.6, 5.2, 4.6), (34.4, 23.6, 5.4, 5)]
    TONES = ('#fffbe0', '#ffe066', '#f4b82a', '#d48c1c', '#9a5a14')
    for x, y in m:                                                                                      # shallow domes of metal
        px_, py_ = x + .5, y + .5
        qs = sorted((((px_ - cx) / rx) ** 2 + ((py_ - cy) / ry) ** 2, cx, cy, rx, ry) for cx, cy, rx, ry in domes)
        q, cx, cy, rx, ry = qs[0]
        nx, ny = (px_ - cx) / rx, (py_ - cy) / ry
        if q > 1:
            nx, ny = nx / math.sqrt(q), ny / math.sqrt(q)
        nz = math.sqrt(max(0.0, 1 - q))
        l = -.55 * nx - .65 * ny + .45 * nz
        k = 0 if l > .9 else 1 if l > .55 else 2 if l > .15 else 3 if l > -.3 else 4
        if qs[1][0] - q < .25 and k < 3:                                                                # creases between the lumps
            k = 3
        sp.img.p[y][x] = col(TONES[k])
    edge = {(x, y) for x, y in m if (x + 1, y) not in m or (x, y + 1) not in m}
    for x, y in edge:                                                                                   # heavy shade along the base and right
        sp.img.p[y][x] = col(TONES[4])
    for cx, cy, rx, ry in ((27, 20, 1.5, 1.1), (17, 25, 1.3, 1), (33, 17, 1.2, .9)):                    # pits in the metal
        pit = sp.mask([E(cx, cy, rx, ry)]) & m
        for x, y in pit:
            sp.img.p[y][x] = col('#8a5012' if (x, y - 1) not in pit else '#ffe066' if (x, y + 1) not in pit else '#b87418')
    sp.outline(OUT)
    sp.onto(s, 0, 0)
    x, y = 17, 13                                                                                       # the star glint on its top lump
    s.put(x, y, '#ffffff')
    for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        s.put(x + dx, y + dy, '#ffffff')
        s.put(x + 2 * dx, y + 2 * dy, '#fff2a8')
    for x, y in ((28, 12), (21, 19), (12, 21)):
        s.put(x, y, '#ffffff')
    sparkle(s, 41, 7, hx('#ffffff'), hx('#ffd24a'))
    sparkle(s, 7, 12, hx('#fff6c8'), hx('#e0a42e'))
    for x, y in ((6, 32), (42, 32), (38, 34)):                                                          # specks of gold in the dirt
        s.put(x, y, '#ffd24a')
    return s


def quartz():
    s = scenes.found('rock', 3)
    scenes.shadow(s, 23, 34, 15, '#57524f')                                                          # the lump's shadow on the ground

    rk = Sprite(48, 36, 0, 0, 1)
    rk.blob(["9,31 9.6,27 12.6,23.4 17,21.4 23,21 28.4,22 32,24 35,26 37.4,28.4 37.6,31.4 34,33.2 22,33.8 12,33.2"],
            '#55515e', '#7e7989', '#34303d', hd=2, ld=2)                                              # the grey rock lump
    rk.outline(OUT)
    _lines(rk, ((13, 29, 16, 30), (16, 30, 18, 30), (30, 31, 33, 29), (21, 31, 24, 31)), '#34303d')  # cracks
    for x, y in ((12, 27), (19, 29), (34, 29), (27, 32), (22, 28)):
        rk.img.put(x, y, col('#9893a3'))
    rk.onto(s, 0, 0)

    def crystal(bx, by, ang, L, w, t):
        a = math.radians(ang)
        ux, uy = math.sin(a), -math.cos(a)                                                           # along the point, toward the tip
        px_, py_ = math.cos(a), math.sin(a)                                                          # across it, toward the right

        def P(u, v):
            return (bx + ux * u + px_ * v, by + uy * u + py_ * v)

        sp = Sprite(48, 36, 0, 0, 1)
        pts = [P(-2, -w), P(L, -w), P(L + t, 0), P(L, w), P(-2, w)]
        m = sp.mask([pts])
        CLEAR = ('#f6f4fb', '#d8d3e4', '#9f97b4')
        MILK = ('#e2deea', '#c6bfd4', '#8f87a5')
        TIP = ('#ffffff', '#e4e0ef', '#aaa2bf')
        for x, y in m:
            dx, dy = x + .5 - bx, y + .5 - by
            u, v = dx * ux + dy * uy, dx * px_ + dy * py_
            if u > L:                                                                                # the faces of the termination close to the apex
                v = v / max(.15, (L + t - u) / t)
                tones = TIP
            else:
                tones = MILK if u < L * .4 else CLEAR
            sp.img.p[y][x] = col(tones[0] if v < -w / 3 else tones[2] if v > w / 3 else tones[1])
        sp.outline(OUT)

        def edge(p0, p1, c):
            tmp = Sprite(48, 36, 0, 0, 1)
            tmp.img.line(round(p0[0] - .5), round(p0[1] - .5), round(p1[0] - .5), round(p1[1] - .5), col(c))
            for yy in range(36):
                for xx in range(48):
                    if tmp.img.p[yy][xx][3] and (xx, yy) in m and sp.img.p[yy][xx] != hx(OUT):
                        sp.img.p[yy][xx] = col(c)

        if w >= 2:
            edge(P(0, w / 3), P(L, w / 3), '#837b99')                                                # the ridge between two faces
            edge(P(L, w / 3), P(L + t - .6, 0), '#837b99')
            edge(P(L * .4, -w * .6), P(L * .95, -w * .6), '#ffffff')                                  # a glint down the lit face
        return sp, P(L + t, 0)

    tips = []
    for args in ((19.6, 24.5, -36, 8, 2.1, 3.8),                                                     # back left
                 (31, 25.6, 40, 8.5, 2.2, 3.8),                                                      # back right
                 (25, 24, 8, 12, 2.7, 4.6),                                                          # the main point
                 (29.4, 26.6, 66, 4.6, 1.8, 3),                                                      # small ones in front
                 (15.6, 25.6, -62, 4.4, 1.8, 3)):
        sp, tip = crystal(*args)
        sp.onto(s, 0, 0)
        tips.append(tip)

    tx, ty = tips[2]
    sparkle(s, int(tx), int(ty) + 1, hx('#ffffff'), hx('#e6dcff'))                                   # a rare one catches the light
    tx, ty = tips[1]
    s.put(int(tx) - 1, int(ty) + 1, '#ffffff')
    return s


def obsidian_shard():
    s = scenes.found('rock', 3)
    s.disc(25, 32, 19, '#3a1a26', ry=3.8)                                            # a faint red glow on the ground
    B, D, F, L1, L2, HI = '#1a1424', '#0a0810', '#282038', '#3a2c5a', '#7a58b4', '#d8c4ff'
    RIM = '#6a2a4c'

    def rim(sp, m, ytop):
        for x, y in m:                                                               # red light from behind on the right edges
            if y > ytop and (x + 1, y) not in m and (x - 1, y) in m:
                sp.img.p[y][x] = hx(RIM)

    for body, lit, ridge, glint in (("8,34.6 9,30.4 12.6,28 14,34.6", "8,34.6 9,30.4 12.6,28 10.6,34.6", None, None),
                                    ("32,34.6 34,28.6 39.6,22 42.4,27.6 41,34.6", "32,34.6 34,28.6 39.6,22 37.4,28.6 35.4,34.6",
                                     (38, 24, 35, 30), (41, 28))):
        b = Sprite(48, 36, 0, 0, 1)
        m = b.blob([body], B, None, D, ld=2)
        for x, y in b.mask([lit]) & m:
            b.img.p[y][x] = hx(L1)
        rim(b, m, 23)
        b.outline(OUT)
        if ridge:
            b.img.line(*ridge, hx(L2))
            b.img.put(ridge[0], ridge[1], hx(HI))
        if glint:
            b.img.put(glint[0], glint[1], hx('#ff7a5a'))
        b.onto(s, 0, 0)

    # the main shard: a slim tilted spike of black glass
    sp = Sprite(48, 36, 0, 0, 1)
    main = "15,34.6 14,27 19,15 30,1 31,12 33,24 31,34.6"
    m = sp.blob([main], B, None, D, ld=2)
    for x, y in sp.mask(["14,27 19,15 30,1 26,16 22,28 15,34.6"]) & m:               # lit face, violet
        sp.img.p[y][x] = hx(L1)
    for x, y in sp.mask(["30,1 31,12 28,20 26,16"]) & m:                              # a narrow middle facet
        sp.img.p[y][x] = hx(F)
    rim(sp, m, 6)
    sp.outline(OUT)
    sp.img.line(29, 3, 20, 16, hx(L2))                                                # purple sheen along the ridge
    sp.img.line(19, 17, 16, 26, hx(L2))
    sp.img.line(28, 5, 23, 12, hx(HI))                                                # the glossy streak
    sp.img.put(17, 22, hx(HI))
    sp.img.line(26, 16, 22, 28, hx(D))                                                # facet edges
    sp.img.line(28, 20, 26, 16, hx(D))
    sp.img.line(29, 18, 27, 27, hx('#3a2c50'))                                        # a faint sheen on the dark face
    for pts in (((24, 25), (26, 23), (29, 23), (31, 25)), ((23, 31), (25, 29), (28, 29), (30, 31))):   # conchoidal ripples
        for p, q in zip(pts, pts[1:]):
            sp.img.line(p[0], p[1], q[0], q[1], hx(F))
    for x, y, c in ((31, 14, '#e0402a'), (31, 15, '#ffd24a'), (31, 16, '#e0402a'), (30, 15, '#ff7a5a')):   # the red glint
        sp.img.put(x, y, hx(c))
    sp.onto(s, 0, 0)
    s.put(32, 15, '#ff7a5a')

    sparkle(s, 30, 2, hx('#ffffff'), hx('#c8b0f4'))
    sparkle(s, 40, 11, hx('#ffffff'), FIRE['n'])
    for x, y, k in ((8, 10, 'n'), (43, 4, 'y'), (6, 20, 'r'), (44, 17, 'r'), (12, 4, 'y')):
        s.put(x, y, FIRE[k])
    return s


def fossil():
    s = scenes.found('rock', 4)
    scenes.shadow(s, 24, 29, 15, '#2c2016')
    sp = Sprite(48, 36, 0, 0, 1)
    ST = ('#cbb894', '#ebdcbc', '#8f7b5c')
    SIDE = ('#97835f', '#b09b76', '#5f4f3a')
    face = _pts("8.6,15 11.6,9.6 17.6,6.6 25,5.4 32.6,6.6 38.4,9.4 40.6,14.4 39,19.8 33,23.4 24.6,24.6 15.6,23.6 10.4,19.8")
    side = [(x, y + 4.2) for x, y in face]
    sp.blob([side], *SIDE)                                                                               # the slab's thickness
    m = sp.blob([face], *ST, hd=2, ld=1)                                                                 # its flat face
    sp.outline(OUT)
    for x in range(11, 39):                                                                              # strata along the edge
        col_ys = [y for y in range(36) if sp.img.p[y][x] == col(SIDE[0])]
        if col_ys and x % 4:
            sp.img.put(x, (min(col_ys) + max(col_ys)) // 2, col(SIDE[2]))
    # the ammonite pressed into the face
    fx, fy, R, sq = 24.6, 15.0, 7.6, .9
    K = .66
    GROOVE, SHADE, BASE, LIGHT = '#4e321e', '#94643a', '#c0904f', '#ecc888'
    for x, y in m:
        dx = x + .5 - fx
        dy = (y + .5 - fy) / sq
        r = math.hypot(dx, dy)
        if r > R + 1:
            continue
        if r > R:                                                                                        # the hollow's rim, lit bottom-right
            sp.img.p[y][x] = col('#76604a' if dx + dy < 0 else '#f6ecd2')
            continue
        if r < 1.0:
            sp.img.p[y][x] = col(GROOVE)
            continue
        a = math.atan2(dy, dx) % (2 * math.pi)
        u = (r / K - a) / (2 * math.pi)
        p = u - math.floor(u)
        if p < .2 or p > .9:
            c = GROOVE
        elif p < .42:
            c = SHADE
        elif p > .68:
            c = LIGHT
        else:
            c = BASE
        if r > 5.4 and c in (BASE, LIGHT) and (math.degrees(a) % 36) < 6:                              # faint ribs on the outer whorl
            c = SHADE
        sp.img.p[y][x] = col(c)
    for x, y in ((13, 12), (35, 20), (12, 18), (36, 9), (30, 23)):                                      # specks in the stone
        if (x, y) in m and sp.img.p[y][x] in (col(ST[0]), col(ST[1])):
            sp.img.put(x, y, col(ST[2]))
    _lines(sp, ((34, 8, 37, 11), (37, 11, 37, 13), (12, 20, 15, 21)), ST[2])                             # hairline cracks
    for x, y in ((19, 10), (20, 9), (19, 11)):                                                           # a glint on the shell
        if sp.img.p[y][x] not in (col(GROOVE), col(OUT)):
            sp.img.put(x, y, col('#fff6dc'))
    sp.onto(s, 0, 1)
    sparkle(s, 6, 5, hx('#ffffff'), hx('#ffe9a8'))
    sparkle(s, 42, 24, hx('#ffffff'), hx('#ffe9a8'))
    s.put(42, 5, '#fff6c8')
    return s


def geode():
    s = scenes.found('rock', 0)
    scenes.shadow(s, 24, 31, 14, '#33241a')
    cx, cy = 24.0, 17.0

    def lumpy(ox, oy, rx, ry, k=1.0, ph=0.0):
        pts = []
        for i in range(32):
            a = i * 2 * math.pi / 32
            r = 1 + k * (.06 * math.sin(3 * a + 1 + ph) + .04 * math.sin(5 * a + 2 * ph) + .02 * math.sin(7 * a))
            pts.append((ox + rx * r * math.cos(a), oy + ry * r * math.sin(a)))
        return pts

    sp = Sprite(48, 36, 0, 0, 1)
    sp.blob([lumpy(cx, cy + 1.6, 13.6, 12.0)], '#5e5864', '#7a7482', '#3a3644', hd=1, ld=2)    # the shell's outside, its thickness below
    sp.blob([lumpy(cx, cy, 13.0, 11.0)], '#8e8794', '#b2acb8', '#625c6a', hd=2, ld=1)         # the broken face of the rind
    sp.blob([lumpy(cx, cy - .3, 10.4, 8.7, .8, 2)], '#d2c6e2')                              # thin agate band
    hrx, hry, hcy = 9.4, 7.8, cy - .3
    hol = sp.mask([lumpy(cx, hcy, hrx, hry, .8, 2)])

    seeds = []                                                                                # big crystal points round the wall
    for i in range(9):
        a = i * 2 * math.pi / 9 + .25 * math.sin(i * 2.7) + .2
        rr = .7 + .06 * math.sin(i * 1.9)
        seeds.append((cx + hrx * rr * math.cos(a), hcy + hry * rr * math.sin(a)))
    for i in range(3):                                                                        # and smaller ones deep inside
        a = i * 2 * math.pi / 3 + 1.0
        seeds.append((cx + 2.6 * math.cos(a), hcy + 2.2 * math.sin(a)))
    for x, y in hol:
        fx, fy = x + .5, y + .5
        ds = sorted((math.hypot(fx - sx, fy - sy), sx, sy) for sx, sy in seeds)
        d0, sx, sy = ds[0]
        rn = math.hypot((fx - cx) / hrx, (fy - hcy) / hry)
        deep = rn < .45
        if ds[1][0] - d0 < .6:
            c = '#2a1044' if deep else '#4a2274'                                              # seams between crystals
        else:
            dot = (fx - sx) * -.7 + (fy - sy) * -.7
            if d0 < .7 and not deep:
                c = '#f8ecff'
            elif dot > 0:
                c = '#8a5ac4' if deep else '#d4a4fa'
            elif dot > -1.4:
                c = '#5e2e98' if deep else '#9a5ad8'
            else:
                c = '#3e1a6a' if deep else '#6a2ea8'
        sp.img.p[y][x] = col(c)
    sp.outline(OUT)
    for x, y in ((14, 9), (34, 25), (12, 22), (37, 12), (18, 27), (31, 7)):                   # speckles in the rind
        if sp.img.get(x, y) == col('#8e8794'):
            sp.img.put(x, y, col('#6e6878'))
    sp.onto(s, 0, 0)
    sparkle(s, 41, 6, hx('#ffffff'), hx('#c8a0f0'))
    sparkle(s, 6, 12, hx('#f4e8ff'), hx('#a880d0'))
    return s


def ruby():
    s = scenes.found('rock', 1)
    for y in range(28, 36):                                                                              # its red light thrown on the ground
        for x in range(8, 41):
            d = ((x - 24) / 13) ** 2 + ((y - 32) / 3) ** 2
            if d <= .4 or (d <= 1 and (x + y) % 2 == 0):
                s.put(x, y, '#5a1828' if d > .4 else '#7a2030')
    sp = Sprite(48, 36, 0, 0, 1)
    facets = (
        ("17,6 31,6 29,9 19,9", '#ffa0aa'),                                                              # table
        ("10,14 17,6 19,9 15,14", '#ff5a6a'),                                                            # crown
        ("15,14 19,9 24,14", '#e0283c'),
        ("19,9 29,9 24,14", '#ff7484'),
        ("24,14 29,9 33,14", '#b81830'),
        ("33,14 29,9 31,6 38,14", '#8a1028'),
        ("9.6,14 38.4,14 38.4,15 9.6,15", '#ff8a94'),                                                    # girdle
        ("10,15 17,15 24,31", '#c41a32'),                                                                # pavilion
        ("17,15 24,15 24,31", '#f24a5c'),
        ("24,15 31,15 24,31", '#a41430'),
        ("31,15 38,15 24,31", '#6e0a20'),
    )
    for pts, c in facets:
        sp.poly(_pts(pts), c)
    sp.outline(OUT)
    sp.img.line(20, 17, 23, 25, col('#ff8a98'))                                                          # the fire inside, one clean streak
    sp.img.put(20, 16, col('#ffc0c8'))
    sp.img.put(21, 18, col('#ffc0c8'))
    for x, y in ((19, 7), (20, 7), (21, 7), (19, 8), (13, 12), (12, 13)):                              # glints
        sp.img.put(x, y, col('#ffffff'))
    sp.onto(s, 0, 0)
    sparkle(s, 17, 5, hx('#ffffff'), hx('#ff9aa6'))
    sparkle(s, 41, 9, hx('#ffffff'), hx('#ff7a88'))
    sparkle(s, 6, 20, hx('#ffffff'), hx('#ff7a88'))
    return s


def sapphire():
    s = scenes.found('rock', 2)
    for x in range(17, 32):                                                                              # a soft shadow on the sand
        if abs(x - 24) < 5 or (x + 33) % 2 == 0:
            s.put(x, 33, '#3a3a3e')

    sp = Sprite(48, 36, 0, 0, 1)
    gem = [(16, 7), (32, 7), (39, 15), (24, 31.5), (9, 15)]
    sp.poly(gem, '#2650c0')                                                                              # the whole stone first
    facets = (
        ([(9, 15), (16, 7), (17, 15)], '#3a6ee0'),                                                       # crown, lit from the top left
        ([(16, 7), (22, 7), (17, 15)], '#7ab4ff'),
        ([(22, 7), (24, 15), (17, 15)], '#4a80ec'),
        ([(22, 7), (26, 7), (24, 15)], '#a8d8ff'),
        ([(26, 7), (31, 15), (24, 15)], '#2a5ad0'),
        ([(26, 7), (32, 7), (31, 15)], '#2248b4'),
        ([(32, 7), (39, 15), (31, 15)], '#1a3a9e'),
        ([(9, 15), (17, 15), (24, 31.5)], '#2246b0'),                                                    # pavilion
        ([(17, 15), (24, 15), (24, 31.5)], '#3a6ee0'),
        ([(24, 15), (31, 15), (24, 31.5)], '#2a54c4'),
        ([(31, 15), (39, 15), (24, 31.5)], '#16308a'),
        ([(17, 15), (21, 15), (24, 31.5)], '#5a92f4'),                                                   # a bright sliver deep inside
    )
    for pts, c in facets:
        sp.poly(pts, c)
    sp.outline(OUT)
    EDGE = hx('#9ccaff')
    for x0, y0, x1, y1 in ((16, 8, 11, 14), (16, 8, 17, 14), (22, 8, 18, 14), (22, 8, 24, 14),
                           (26, 8, 24, 14), (26, 8, 30, 14)):                                            # the crown's cut
        sp.img.line(x0, y0, x1, y1, EDGE)
    for x0, y0, x1, y1 in ((32, 8, 31, 14), (32, 8, 37, 14)):                                            # on the shaded side, darker
        sp.img.line(x0, y0, x1, y1, hx('#3a6ee0'))
    sp.img.line(10, 15, 38, 15, hx('#4a80ec'))                                                           # the girdle, quiet
    sp.img.line(10, 16, 38, 16, hx('#1a3a9e'))
    sp.img.line(24, 17, 24, 29, hx('#1a3a9e'))                                                           # the keel of the pavilion
    sp.img.line(17, 8, 25, 8, hx('#c8e8ff'))                                                             # the table's lit edge
    for x, y in ((19, 9), (20, 10)):                                                                     # one clean glint
        sp.img.put(x, y, hx('#ffffff'))
    for x, y in ((20, 21), (21, 23), (22, 25)):
        sp.img.put(x, y, hx('#a8d8ff'))
    sp.onto(s, 0, 0)

    sparkle(s, 19, 8, hx('#ffffff'), hx('#e0f4ff'))                                                      # the star on the stone
    sparkle(s, 40, 8, hx('#ffffff'), hx('#8ac4ff'))
    sparkle(s, 8, 24, hx('#ffffff'), hx('#8ac4ff'))
    for x, y in ((6, 6), (42, 22), (11, 11), (44, 3)):
        s.put(x, y, '#bfe6ff')
    return s


def emerald():
    s = scenes.found('rock', 3)
    scenes.shadow(s, 24, 28, 13, '#2a1c14')
    sp = Sprite(48, 36, 0, 0, 1)
    cx, cy, a, b, c = 24.0, 17.6, 13.0, 9.0, 4.0
    FACET = {'T': ('#a8f4bc', '#6ee092'), 'TL': ('#d4ffe0', '#8aeca6'), 'L': ('#62d888', '#3cbc6a'),
             'TR': ('#78e298', '#46c672'), 'BL': ('#2e9e58', '#27904e'), 'R': ('#208a48', '#2c9c56'),
             'BR': ('#12603a', '#1a7646'), 'B': ('#0e4c2e', '#17683e')}
    lab, cols = {}, {}
    for y in range(36):                                                                                # the step cut: two bands of facets round a table
        for x in range(48):
            px_, py_ = x + .5 - cx, y + .5 - cy
            dx, dy = abs(px_), abs(py_)
            es, et, ec = a - dx, b - dy, (a + b - c - dx - dy) / 1.414
            d = min(es, et, ec)
            if d <= 0:
                continue
            if d >= 4.4:
                k = px_ - py_ * 1.3
                f = 'tab'
                cc = '#7ae6a0' if -3.6 < k < -2.2 else '#1a8a4a' if k > 5 and py_ > 0 else '#22a056'
            else:
                ring = 0 if d < 2.2 else 1
                if d == et:
                    f = 'T' if py_ < 0 else 'B'
                elif d == es:
                    f = 'L' if px_ < 0 else 'R'
                else:
                    f = ('T' if py_ < 0 else 'B') + ('L' if px_ < 0 else 'R')
                cc = FACET[f][ring]
                f = f + str(ring)
            lab[(x, y)] = f
            cols[(x, y)] = cc
    for (x, y), cc in cols.items():                                                                     # crisp seams where one facet meets the next
        seam = any(q in lab and lab[q] != lab[(x, y)] for q in ((x + 1, y), (x, y + 1)))
        sp.img.p[y][x] = scenes.blend(cc, '#0a2e1c', .45) if seam else col(cc)
    sp.outline(OUT)
    for x, y in ((14, 12), (15, 11), (16, 10), (15, 12)):                                              # glints on the lit corner
        sp.img.put(x, y, col('#ffffff'))
    sp.img.put(20, 14, col('#e8fff0'))
    sp.onto(s, 0, 0)
    sparkle(s, 13, 10, hx('#ffffff'), hx('#b4f8c4'))
    sparkle(s, 39, 6, hx('#ffffff'), hx('#9af0b0'))
    sparkle(s, 7, 19, hx('#e0ffe8'), hx('#5fd884'))
    for x, y in ((33, 3), (43, 15), (6, 8), (41, 24)):
        s.put(x, y, '#b4f8c4')
    return s


def amethyst():
    s = scenes.found('rock', 4)
    for x, y in ((9, 9), (8, 10), (8, 11), (9, 12), (8, 13), (7, 14), (7, 15), (8, 16)):     # no lightning: a quiet night sky
        s.put(x, y, s.get(x - 4, y))
    scenes.shadow(s, 24, 34, 14, '#141a40')

    ROCK = ('#6f6979', '#a29dae', '#45404f')
    dy = -2.2
    rk = Sprite(48, 36, 0, 0, 1)
    rk.blob([E(24, 29.4 + dy + 1, 11.6, 4.8), E(15, 30.8 + dy + 1, 5.6, 3.6), E(33, 30.8 + dy + 1, 6, 3.6)], *ROCK, hd=2, ld=2)   # the rock
    rk.outline(OUT)
    rk.onto(s, 0, 0)

    FRONT = ('#d8a8ff', '#9a5ae0', '#5a2a9a', '#f6e6ff')
    BACK = ('#b48ae8', '#7444b8', '#3f1e72', '#d8b8ff')

    def shard(cx, cy, ang, L, w, tones, ridge=True):
        lit, base, dark, rid = tones
        cy += dy
        ux, uy = math.cos(math.radians(ang)), math.sin(math.radians(ang))
        pxv, pyv = -uy, ux
        sh = L * .72
        pts = [(cx + pxv * w, cy + pyv * w), (cx + ux * sh + pxv * w, cy + uy * sh + pyv * w),
               (cx + ux * L, cy + uy * L),
               (cx + ux * sh - pxv * w, cy + uy * sh - pyv * w), (cx - pxv * w, cy - pyv * w)]
        c = Sprite(48, 36, 0, 0, 1)
        m = c.mask([pts])
        sgn = 1 if (pxv + pyv) > 0 else -1
        for x, y in m:                                                                       # a lit facet and a shaded one
            d = ((x + .5 - cx) * pxv + (y + .5 - cy) * pyv) * sgn
            c.img.p[y][x] = hx(dark if d > w * .3 else lit if d < -w * .35 else base)
        if ridge:
            c.line(cx + ux * 1.5, cy + uy * 1.5, cx + ux * (sh - .5), cy + uy * (sh - .5), rid)
        c.outline(OUT)
        if ridge and L > 8:                                                                  # the point's facet seam
            a = (cx + ux * sh + pxv * w * sgn * .8, cy + uy * sh + pyv * w * sgn * .8)
            c.line(a[0], a[1], cx + ux * (L - 1), cy + uy * (L - 1), dark)
        c.onto(s, 0, 0)
        return (cx + ux * (L - 1.2), cy + uy * (L - 1.2))

    for cx, cy, ang, L, w in ((20, 28, -112, 15, 2.5), (28.6, 28, -66, 14, 2.5)):          # crystals behind
        shard(cx, cy, ang, L, w, BACK, ridge=False)
    tips = []
    for cx, cy, ang, L, w in ((24, 29, -90, 20.5, 3.3), (16.6, 29.4, -128, 11.5, 2.6),
                              (31.6, 29.4, -52, 11.5, 2.6), (20.4, 30, -102, 9, 2.1),
                              (11.6, 31, -150, 6, 1.8), (36.6, 31, -30, 6, 1.8)):           # and in front
        tips.append(shard(cx, cy, ang, L, w, FRONT))

    lip = Sprite(48, 36, 0, 0, 1)
    lp = lip.blob(["10.6,31.6 14,30.2 20,30.8 26,30.4 31,30.8 36,30 38.4,31.4 37.6,33.4 33,34.4 24,34.8 15,34.4 10.4,33.2"],
                  *ROCK, hd=1, ld=1)                                                        # front of the rock, over the roots
    lip.outline(OUT)
    for x, y in lp:                                                                          # the crystals' glow on the stone
        if (x, y - 1) not in lp and (x + y) % 2 == 0:
            lip.img.p[y][x] = col('#b8a8d8')
    _lines(lip, ((19, 32, 21, 33), (21, 33, 23, 33), (31, 32, 33, 33)), ROCK[2])            # a crack, a seam
    lip.img.put(28, 33, col(ROCK[2]))
    lip.onto(s, 0, 0)

    for tx, ty in tips[:3]:                                                                  # bright points
        s.put(int(tx), int(ty), '#ffffff')
    sparkle(s, 37, 7, hx('#ffffff'), hx('#c8a0ff'))
    sparkle(s, 11, 11, hx('#ffffff'), hx('#c8a0ff'))
    for x, y in ((31, 3), (17, 5), (40, 16), (7, 21)):
        s.put(x, y, '#d8b8ff')
    return s


def rune_stone():
    s = scenes.earth(7, light=(24, 19, 16, '#2f5a38'))
    for (cx, cy), (c0, c1, c2) in (((6, 6), ('#5a2a34', '#d0503a', '#ffc8a8')),          # four faint lights round it
                                   ((42, 6), ('#2a3e6a', '#5f98e8', '#d8f0ff')),
                                   ((6, 24), ('#2a5a30', '#6fcf5a', '#e0ffc8')),
                                   ((42, 24), ('#5a6a70', '#c8d4e0', '#ffffff'))):
        scenes.halo(s, cx + .5, cy + .5, 4, c0)
        scenes.halo(s, cx + .5, cy + .5, 2.4, c1)
        sparkle(s, cx, cy, hx(c2), hx(c1))
    scenes.shadow(s, 25, 28, 13, '#2a1c14')

    sp = Sprite(48, 36, 0, 0, 1)
    side = sp.blob([_oval(24, 21.4, 13.6, 7.4, -5)], '#56526a', None, '#383446')          # the stone's edge, a slab's thickness
    top = sp.blob([_oval(24, 18.6, 13.6, 7.2, -5)], '#8a8798', '#b4b1c2', '#6a667a', hd=2, ld=1)   # its smooth flat face
    sp.outline(OUT)
    for x, y in side - top:                                                                 # the rim where face meets edge
        if (x, y - 1) in top:
            sp.img.p[y][x] = col('#403c50')
    for x, y in ((15, 21), (31, 22), (34, 15), (17, 23), (30, 24)):                        # a few specks in the stone
        if (x, y) in top:
            sp.img.put(x, y, col('#77738a'))
    tmp = Sprite(48, 36, 0, 0, 1)
    for x0, y0, x1, y1 in ((24, 13, 24, 23), (24, 18, 19, 13), (24, 18, 29, 13), (22, 23, 26, 23)):   # the carved rune
        tmp.img.line(x0, y0, x1, y1, col('#ffffff'))
    rune = {(x, y) for y in range(36) for x in range(48) if tmp.img.p[y][x][3]}
    for x, y in rune:                                                                       # a soft glow only where it touches the cut
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            q = (x + dx, y + dy)
            if q in top and q not in rune:
                sp.img.put(q[0], q[1], col('#78aaa2'))
    for x, y in rune:
        sp.img.put(x, y, col('#b8ffe0'))
    for x, y in ((24, 18), (24, 17), (19, 13), (29, 13), (24, 13)):
        sp.img.put(x, y, col('#ffffff'))
    for x, y in ((14, 15), (15, 14), (16, 14)):                                             # a soft shine on the worn face
        sp.img.put(x, y, col('#dedcea'))
    sp.onto(s, 0, 0)
    for x, y in ((22, 8), (26, 6), (24, 4)):                                                # motes of rune-light rising
        s.put(x, y, '#9affd0')
    return s


def wood_log():
    s = scenes.found('tree', 1)
    scenes.shadow(s, 26, 31, 17, '#33241a')
    sp = Sprite(48, 36, 0, 0, 1)
    BK = ('#6e4a2c', '#9a6c42', '#432a18')
    sp.blob(["11,15.4 38,15.4 38,30.6 11,30.6", E(38, 23, 4, 7.6)], *BK, hd=2, ld=2)        # the bark
    sp.blob([E(11, 23, 5.6, 7.6)], '#5a3a22', None, '#3a2414')                              # the bark rim of the cut end
    face = sp.mask([E(11, 23, 4.6, 6.7)])
    sp.fill(face, '#dcb87e')                                                               # the cut face, flat and pale
    for x, y in face:                                                                      # a little light on its upper left
        if (x - 1, y - 1) not in face:
            sp.img.p[y][x] = col('#f0d6a0')
    RING = col('#9a7040')
    for k in (.38, .7):                                                                    # clean growth rings
        m = sp.mask([E(11, 23, 4.6 * k, 6.7 * k)])
        for x, y in m:
            if any(q not in m for q in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1))):
                sp.img.p[y][x] = RING
    sp.img.rect(10, 22, 11, 23, col('#7a5230'))                                            # the pith
    sp.outline(OUT)
    _lines(sp, ((16, 18, 22, 18), (25, 17, 31, 17), (33, 19, 37, 19),                      # staggered bark furrows
                (18, 21, 24, 21), (27, 21, 35, 21),
                (16, 24, 21, 24), (24, 25, 31, 25), (34, 24, 38, 24),
                (19, 28, 26, 28), (29, 28, 36, 28)), BK[2])
    _lines(sp, ((17, 17, 21, 17), (26, 16, 30, 16), (19, 20, 23, 20), (28, 20, 33, 20), (25, 24, 29, 24)), BK[1])
    _lines(sp, ((12, 20, 14, 17),), '#5a3a22')                                             # a drying crack
    for x, y, c in ((26, 15, '#4f8a3a'), (27, 15, '#7fbf5a'), (28, 15, '#4f8a3a'), (27, 16, '#4f8a3a'),
                    (28, 16, '#2f5a28'), (29, 16, '#4f8a3a'), (25, 16, '#2f5a28'), (27, 14, '#4f8a3a')):   # a tuft of moss
        sp.img.put(x, y, col(c))
    sp.onto(s, 0, 0)
    return s


def sticks():
    s = scenes.found('tree', 3)
    scenes.shadow(s, 24, 33, 18, '#33241a')
    DARK = ('#7a4c2c', '#a36e42', '#4a2e1a')
    LIGHT = ('#946338', '#c08c58', '#5e3c22')
    END = '#dcc29a'

    def bar(x0, y0, x1, y1, w0, w1=None):
        w1 = w0 if w1 is None else w1
        L = math.hypot(x1 - x0, y1 - y0)
        nx, ny = -(y1 - y0) / L, (x1 - x0) / L
        return [(x0 + nx * w0, y0 + ny * w0), (x1 + nx * w1, y1 + ny * w1),
                (x1 - nx * w1, y1 - ny * w1), (x0 - nx * w0, y0 - ny * w0)]

    # (main twig, forks, broken ends, tones), back to front
    twigs = [
        ((8, 20, 40, 31.4, 1.05, .7), [(17, 23.2, 12.6, 17.4, .7, .5)], (0,), DARK),
        ((30.6, 31.6, 44.4, 17.4, 1.0, .7), [(38.4, 23.4, 44.6, 24.4, .65, .5)], (0,), LIGHT),
        ((15.6, 32, 31, 13.4, 1.05, .7), [(21, 25.2, 13.6, 21.6, .7, .5)], (0,), DARK),
        ((4, 26.6, 23, 31.6, .95, .75), [], (0, 1), LIGHT),
        ((6, 31.4, 42, 22, 1.15, .8), [(29.6, 25.6, 37.6, 18.6, .75, .5)], (0, 1), LIGHT),
    ]
    for main, forks, ends, B in twigs:
        body = {hx(c) for c in B}
        sp = Sprite(48, 36, 0, 0, 1)
        sp.blob([bar(*main)] + [bar(*f) for f in forks], *B)
        sp.outline(OUT)
        x0, y0, x1, y1 = main[:4]
        L = math.hypot(x1 - x0, y1 - y0)
        ux, uy = (x1 - x0) / L, (y1 - y0) / L
        for e in ends:                                                     # pale broken ends
            ex, ey = ((x0 + ux * 1.0, y0 + uy * 1.0) if e == 0 else (x1 - ux * 1.0, y1 - uy * 1.0))
            for k in (0, 1):
                px_, py_ = int(ex + (ux if e == 0 else -ux) * k), int(ey + (uy if e == 0 else -uy) * k)
                if sp.img.get(px_, py_) in body:
                    sp.img.put(px_, py_, hx(END))
                    break
        for t in (.4, .7):                                                 # bark nicks
            px_, py_ = int(x0 + (x1 - x0) * t), int(y0 + (y1 - y0) * t)
            if sp.img.get(px_, py_) in body:
                sp.img.put(px_, py_, hx(B[2]))
        sp.onto(s, 0, 0)
    return s


def leaves():
    s = scenes.found('tree', 3)
    scenes.shadow(s, 24, 32, 15, '#33241a')                                                            # where the pile rests on the cloud

    G1 = ('#5fbf4a', '#a6ea7a', '#2f7f34')
    G2 = ('#3f9a3a', '#7fd05a', '#226a2a')
    YE = ('#e8c23a', '#fff09a', '#a8801c')
    OR = ('#e0962c', '#ffcf7a', '#9a5418')

    under = Sprite(48, 36, 0, 0, 1)                                                                     # the leaves deeper in the heap
    under.blob([E(24, 25, 12.5, 6.2)], '#2f7a34', '#3f9a3a', '#1f5a2a')
    under.outline(OUT)
    for x, y in ((18, 23), (22, 26), (27, 23), (30, 27), (16, 27), (25, 21)):
        under.img.put(x, y, col('#1f5a2a'))
    under.onto(s, 0, 0)

    def onleaf(sp, m, a, b, c):
        tmp = scenes.Img(48, 36)
        tmp.line(round(a[0]), round(a[1]), round(b[0]), round(b[1]), c)
        for y in range(36):
            for x in range(48):
                if tmp.p[y][x][3] and (x, y) in m:
                    sp.img.p[y][x] = col(c)

    def leaf(cx, cy, deg, tones, L=7.0, w=4.0, veins=True):
        ca, sa = math.cos(math.radians(deg)), math.sin(math.radians(deg))

        def P(u, v):
            return (cx + u * ca - v * sa, cy + u * sa + v * ca)

        top, bot = [], []
        for i in range(15):
            t = i / 14
            v = w * math.sin(math.pi * t) ** .7 * (1.15 - .55 * t)                                     # broad near the stalk, pointed at the tip
            top.append(P(-L + 2 * L * t, v))
            bot.append(P(-L + 2 * L * t, -v))
        pts = top + bot[-2:0:-1]
        sp = Sprite(48, 36, 0, 0, 1)
        m = sp.blob([pts], *tones)
        sp.outline(OUT)
        vein = scenes.blend(tones[0], tones[2], .5)
        if veins:
            for u in (-3.2, -0.6, 2.0):                                                                 # side veins
                for sd in (-1, 1):
                    onleaf(sp, m, P(u, 0), P(u + 1.8, sd * 2.0), vein)
        onleaf(sp, m, P(-L + .8, 0), P(L - 1.6, 0), hx(tones[1]))                                       # a pale midrib
        st, e = P(-L - 1.8, 0), P(-L + .4, 0)
        sp.img.line(round(st[0]), round(st[1]), round(e[0]), round(e[1]), col('#5a3a20'))              # stalk
        sp.onto(s, 0, 0)

    for cx, cy, deg, tones in ((24, 16.5, -85, G2),                                                     # back, top
                               (17, 20, 210, G1), (31, 19.5, -30, OR),
                               (14, 27, 190, G2), (34, 27, -10, G1),
                               (28, 24, -55, YE), (19.5, 25, 235, G1),
                               (23, 29.5, 172, YE)):                                                    # the front
        leaf(cx, cy, deg, tones)

    leaf(39, 9, -40, YE, L=4.4, w=2.6, veins=False)                                                     # one the wind has lifted
    return s


def bark():
    s = scenes.found('tree', 5)
    sp = Sprite(48, 36, 0, 0, 1)
    xa, xb = 6.0, 42.0

    def cen(x):
        t = min(1.0, max(0.0, (x - xa) / (xb - xa)))
        return 24.4 - 4.6 * t - 1.4 * math.sin(math.pi * t)

    def top(x):
        return cen(x) - 6.0

    def bot(x):
        return cen(x) + 6.2

    m = {}
    for y in range(36):
        for x in range(48):
            fx, fy = x + .5, y + .5
            if fx < xa or fx > xb + 1.5:
                continue
            tp, bt, c = top(fx), bot(fx), cen(fx)
            if not (tp <= fy <= bt):
                continue
            ce, ry = (top(xa + 3) + bot(xa + 3)) / 2, (bot(xa + 3) - top(xa + 3)) / 2
            if fx < xa + 3 and ((fx - xa - 3) / 3) ** 2 + ((fy - ce) / ry) ** 2 > 1:
                continue
            ce2, ry2 = (top(xb - 3) + bot(xb - 3)) / 2, (bot(xb - 3) - top(xb - 3)) / 2
            rx2 = 3.2 + .9 * math.sin(fy * 2.3)                                # a torn end
            if fx > xb - 3 and ((fx - xb + 3) / rx2) ** 2 + ((fy - ce2) / ry2) ** 2 > 1:
                continue
            if fx < xa + 4.4:                                                   # the cut end: a curled crescent
                ic, iry = ce - 2.2, ry - 1.9
                if ((fx - xa - 4.2) / 2.5) ** 2 + ((fy - ic) / iry) ** 2 > 1:
                    m[(x, y)] = '#d09a5e' if fy < ce + 1 else '#a86e3e'
                    continue
                if fy > c - .5:
                    m[(x, y)] = '#7a5a3a'                                       # looking into the curl
                    continue
            if fy < c - .5:                                                     # the hollow, pale inner side
                d = fy - tp
                if d < 1:
                    cc = '#5a3a24'                                              # back rim: outer bark on its edge
                elif d < 2:
                    cc = '#c08850'                                              # its cut thickness
                elif d < 3:
                    cc = '#9c7650'                                              # shadow under the rim
                elif fy > c - 2.0:
                    cc = '#f2dcb2'                                              # lit floor by the front lip
                else:
                    cc = '#d6b484'
                if d >= 3 and fy <= c - 2.0 and (x * 5) % 11 < 3:
                    cc = '#c4a074'                                              # fibres
                m[(x, y)] = cc
            elif fy < c + .6:
                m[(x, y)] = '#a86e3e'                                           # the front lip
            else:                                                               # dark rough outer bark, deep grooves
                k = x % 3
                if fy > bt - 1.1:
                    cc = '#3a2416'
                elif k == 0 and fy > c + 1.2 and (x * 7 + y) % 11 != 0:
                    cc = '#1e1008'
                elif k == 1:
                    cc = '#86583a'
                else:
                    cc = '#5e3a24'
                m[(x, y)] = cc
    for (x, y), c in m.items():
        sp.img.put(x, y, hx(c))
    bt_ = {}
    for x, y in m:
        bt_[x] = max(bt_.get(x, 0), y)
    for x, yb in bt_.items():                                                    # its shadow on the floor
        for dx in (0, 1, 2):
            for yy in (yb + 2, yb + 3):
                if yy >= 28 and (yy == yb + 2 or (x + dx + yy) % 2 == 0):
                    s.put(x + dx, yy, '#2e2016')
    sp.outline(OUT)
    sp.onto(s, 0, 0)
    return s


def sapling():
    s = scenes.found('tree', 3)
    scenes.shadow(s, 24, 33, 9, '#2a1c14')                                                           # its shadow on the floor
    sp = Sprite(48, 36, 0, 0, 1)
    SO = ('#7e5834', '#a87e4c', '#4e361f')                                                           # fresh, warm soil
    ST = ('#8a9a42', '#b8cc6a', '#55652a')                                                           # young stem
    L, LH, LL = '#7ccf4a', '#c8f48c', '#3f8a2c'                                                      # fresh spring leaves
    sp.blob(["23,22 25.2,22 25.6,15 24.8,7.6 23.6,7.6 24.2,15"], *ST)                              # the thin stem
    sp.blob([_oval(20.2, 17.4, 3.9, 1.9, 25), _oval(20.8, 11.2, 3.4, 1.7, 30)], L, LH, LL)          # leaves on the left
    sp.blob([_oval(28.4, 14.2, 3.9, 1.9, -25), _oval(27.8, 8.4, 3.2, 1.6, -35)], L, LH, LL)         # and on the right
    sp.blob([E(24.3, 5.2, 1.7, 2.7)], L, LH, LL)                                                     # the topmost leaf
    sp.blob([E(24.2, 25.6, 6.9, 4.9)], *SO, hd=2, ld=2)                                              # the clump of soil
    sp.outline(OUT)
    _lines(sp, ((17, 19, 22, 18), (18, 11, 23, 12), (26, 15, 31, 13), (26, 9, 30, 7)), LL)           # leaf veins
    sp.img.put(24, 4, col(LH))
    for x, y in ((21, 24), (26, 23), (27, 27), (22, 27), (29, 25)):                                  # crumbs in the soil
        sp.img.put(x, y, col(SO[2]))
    sp.img.put(22, 22, col('#b4b0a4'))                                                               # a little pebble caught in it
    sp.img.put(25, 25, col('#dcbc84'))
    RT, RL = '#dcbc84', '#a07a48'
    roots = (((21, 30), (20, 31), (19, 32), (18, 32), (17, 33)),                                     # fine roots trailing from it
             ((24, 31), (24, 32), (25, 33), (25, 34), (24, 35)),
             ((27, 30), (28, 31), (29, 31), (30, 32), (31, 33)),
             ((22, 31), (22, 32), (21, 33), (21, 34)),
             ((26, 31), (27, 32), (27, 33)),
             ((17, 27), (16, 28), (15, 28)),
             ((31, 27), (32, 28), (33, 28)))
    for r in roots:
        for i, (x, y) in enumerate(r):
            sp.img.put(x, y, col(RT if i % 3 != 2 else RL))
    sp.onto(s, 0, 0)
    return s


def wild_apple():
    s = scenes.found('tree', 1)
    sp = Sprite(48, 36, 0, 0, 1)
    R = ('#c8342e', '#ff6a5a', '#7a1a22')
    G = ('#8fbf3a', '#c8e86a', '#4f7a22')
    body = [E(19.6, 20, 7.4, 8.6), E(28.4, 20, 7.4, 8.6), E(24, 22.5, 10, 8)]
    m = sp.blob(body, *G, hd=2, ld=2)                                                                    # the apple, green underneath
    remap = {hx(G[i]): hx(R[i]) for i in range(3)}

    def redden(x, y):
        c = sp.img.p[y][x]
        if c in remap:
            sp.img.p[y][x] = remap[c]

    for x, y in m:                                                                                       # a red blush from the sunny side
        d = math.hypot((x + .5 - 31) * .95, y + .5 - 14)
        if d < 11 or (d < 12.5 and (x + y) % 2 == 0):
            redden(x, y)
    for x0, y0, n in ((19, 16, 4), (21, 20, 4), (23, 23, 4), (26, 25, 3)):                              # a few streaks into the green
        for y in range(y0, y0 + n):
            if (x0, y) in m:
                redden(x0, y)
    sp.erase([E(24, 12.6, 2.2, 1.3)])                                                                    # the dip at the stem
    sp.blob(["23.4,14 24.8,14 26.2,7 25.2,6.6"], '#6b4a2c', '#9a7048', '#3e2a18')                        # stem
    sp.blob([_oval(30.2, 7.6, 4.4, 2.0, -25)], '#4fae3f', '#9be36c', '#2a742c')                          # leaf
    sp.outline(OUT)
    sp.img.line(27, 9, 33, 6, hx('#2a742c'))                                                             # leaf vein
    for x, y in ((22, 14), (25, 14)):
        if sp.img.get(x, y)[3]:
            sp.img.put(x, y, hx('#7a1a22'))
    for x, y in ((17, 15), (18, 14), (16, 16)):                                                          # shine
        sp.img.put(x, y, hx('#ffffff'))
    for x, y in ((28, 18), (31, 22), (32, 16), (35, 19), (27, 14)):                                      # speckles
        if sp.img.get(x, y) in (hx(R[0]), hx(R[2])):
            sp.img.put(x, y, hx('#ffb090'))
    for x, y in ((16, 24), (15, 21)):
        sp.img.put(x, y, hx('#e8f0a0'))
    sp.onto(s, 0, 0)
    sparkle(s, 38, 13, hx('#ffffff'), hx('#d8f6ff'))
    s.put(11, 9, '#ffffff')
    return s


def acorn():
    s = scenes.found('tree', 2)
    scenes.shadow(s, 27, 32, 16, '#33241a')
    N = ('#c98a3e', '#eab46a', '#8a5426')
    C = ('#7a5a34', '#a8824e', '#4a3420')

    def scales(sp, m):
        for x, y in m:                                                       # the cap's knobbly scales
            if sp.img.p[y][x] == col(C[0]) and ((x + y) % 4 == 0 or (x - y) % 4 == 0):
                sp.img.p[y][x] = col(C[2])

    def lip(sp, cm, nm):
        for x, y in cm:
            if (x, y + 1) not in cm and (x, y + 1) in nm:
                sp.img.put(x, y, col(C[1]))                                  # the lit lip of the cap
                sp.img.put(x, y + 1, col(N[2]))                              # and its shadow on the nut

    # the one lying beside it
    b = Sprite(48, 36, 0, 0, 1)
    bn = b.blob([_oval(37.4, 28.2, 6, 4.2, -8), "42,25.8 45.4,26.8 42.8,30"], *N, hd=2)
    cm = b.blob([_oval(31.4, 28.8, 3, 4.6, -8)], *C)
    b.blob(["29.4,24.8 30.6,25 30,22 28.8,21.4"], *C)                        # its stalk, sticking up
    b.outline(OUT)
    scales(b, cm)
    for x, y in cm:
        if (x + 1, y) not in cm and (x + 1, y) in bn:
            b.img.put(x, y, col(C[1]))
            b.img.put(x + 1, y, col(N[2]))
    b.img.put(44, 27, col('#5a3820'))
    b.img.put(35, 26, col('#fff0c8'))
    b.img.put(36, 26, col('#fff0c8'))
    b.onto(s, 0, 0)

    # the upright acorn
    sp = Sprite(48, 36, 0, 0, 1)
    nm = sp.blob([E(19, 20.4, 7.4, 7.6),
                  "11.7,21 26.3,21 25.8,24 24.4,27 22.4,29.6 20.4,31.6 19,33 17.6,31.6 15.6,29.6 13.6,27 12.2,24"],
                 *N, hd=2, ld=2)
    sp.blob(["18,9.6 20,9.6 20.8,5.4 22.8,3.8 21.8,2.8 18.8,5"], *C)        # stalk
    cm = sp.blob(["10,16.4 10.6,12.4 13.6,9.8 19,8.6 24.4,9.8 27.4,12.4 28,16.4 24.4,17.8 19,18.4 13.6,17.8"], *C, hd=1, ld=2)
    sp.outline(OUT)
    scales(sp, cm)
    lip(sp, cm, nm)
    for x, y in ((13, 21), (13, 22), (13, 23), (14, 20), (14, 25), (15, 27)):   # a glossy shine
        sp.img.put(x, y, col('#fff0c8'))
    sp.img.put(18, 32, col('#5a3820'))
    sp.img.put(18, 31, col('#5a3820'))
    sp.img.put(14, 11, col('#c8a26a'))
    sp.img.put(15, 10, col('#c8a26a'))
    sp.onto(s, 0, 0)

    sparkle(s, 7, 9, hx('#ffffff'), hx('#d8ff8a'))
    sparkle(s, 39, 13, hx('#ffffff'), hx('#d8ff8a'))
    return s


def pine_cone():
    s = scenes.found('tree', 3)
    scenes.shadow(s, 21, 32, 7, '#120a12')

    LT = ('#b07840', '#ecc07e', '#7a4a24')
    MD = ('#8e5c30', '#d49e5e', '#5e3a1c')
    DK = ('#6a4224', '#a8763e', '#462a14')
    GAP = '#2a160e'
    yt, yb = 5.0, 31.5

    def cx(y):
        return 24.5 - .18 * (y - 18)

    def w(y):
        t = (y - yt) / (yb - yt)
        if t <= 0 or t >= 1:
            return 0.0
        return 9.4 * math.sin(math.pi * t ** .75) ** .75

    sp = Sprite(48, 36, 0, 0, 1)
    for x0, y0, x1, y1 in ((27, 3, 34, 0), (27, 3, 36, 3), (27, 3, 34, 6), (26, 3, 20, 0), (26, 3, 19, 3)):
        sp.img.line(x0, y0, x1, y1, hx('#4f9a3a'))                                        # a sprig of needles
    sp.blob([[(25.6, 1.0), (27.6, 1.0), (27.8, 7.0), (25.4, 7.0)]], *WOOD)                # the stalk
    for y in range(36):                                                                   # the cone, scale by scale
        for x in range(48):
            yy = y + .5
            ww = w(yy)
            if ww <= 0:
                continue
            dx = x + .5 - cx(yy)
            if abs(dx) > ww + 1.6:
                continue
            sn = max(-1.0, min(1.0, dx / ww))
            ang = math.asin(sn)
            U, V = ang * 2.3, (yy - yt) / 4.2
            fa, fb = (V + U) % 1, (V - U) % 1
            sm, df = fa + fb, fa - fb
            if abs(dx) > ww and sm < 1.25:                                                # only the scale tips stick out
                continue
            T = LT if sn < -.35 else DK if sn > .45 else MD
            if sm < .5:
                c = GAP
            elif sm > 1.4:
                c = T[1]
            elif df > .35:
                c = T[2]
            else:
                c = T[0]
            sp.img.put(x, y, hx(c))
    sp.outline(OUT)
    for x, y in ((35, 2), (33, 5), (20, 1)):
        sp.img.put(x, y, hx('#8fd06a'))
    sp.onto(s, 0, 0)

    for x, y, k in ((9, 10, 'y'), (40, 10, 'n'), (40, 20, 'r'), (8, 20, 'n'), (13, 4, 'r')):
        s.put(x, y, FIRE[k])
    sparkle(s, 39, 15, hx('#fff6c8'), FIRE['y'])
    return s


def resin():
    s = scenes.found('tree', 4)
    scenes.shadow(s, 25, 34, 17, '#33241a')                                                          # the heap's shadow on the floor
    DEEP, BASE, GLOW = '#c8641a', '#e8901e', '#ffc04a'
    RIM_HI, RIM_LO = '#ffd46a', '#8a3a10'
    BK = ('#4e2e20', '#7a4c32', '#24140e')                                                           # dark pine bark

    def bead(sp, cx, cy, rx, ry):
        """Shade one round bead of resin: glowing inside, dark rim below, lit rim above."""
        m = sp.mask([E(cx, cy, rx, ry)])
        for x, y in m:
            u, v = (x + .5 - cx) / rx, (y + .5 - cy) / ry
            d = math.hypot(u, v)
            if d > .74 and u + v > .1:
                c = RIM_LO
            elif d > .74 and u + v < -.5:
                c = RIM_HI
            elif d < .7 and v > .1 and u > -.55:
                c = GLOW
            elif v < -.25:
                c = DEEP
            else:
                c = BASE
            sp.img.p[y][x] = col(c)
        return m

    def shine(sp, pts):
        for i, (x, y) in enumerate(pts):
            sp.img.put(x, y, col('#ffffff' if i < 2 else '#fff4c8'))

    # an angled plate of pine bark from the tree above, and the long drip off its edge
    b = Sprite(48, 36, 0, 0, 1)
    b.blob(["0,0 31,0 29.6,2.4 26,4 23,5.6 18,6.4 13,7.6 8,7.8 3,9.4 0,9.6"], *BK)
    dm = b.mask(["20.8,5 23.2,5 23.4,9 24,12 24.8,15 25.2,17.4 24.2,19.6 21.8,19.8 20.6,17.8 20.8,15 21.2,12 21,9"])
    for x, y in dm:
        b.img.p[y][x] = col(BASE)
    bead(b, 22.9, 17.6, 2.5, 2.4)
    for x, y in dm:
        if y < 15:
            b.img.p[y][x] = col(RIM_LO if (x + 1, y) not in dm else BASE)
    b.outline(OUT)
    for x0, y0, x1, y1 in ((4, 3, 2, 8), (9, 1, 8, 6), (15, 0, 14, 5), (20, 0, 20, 4), (26, 0, 26, 2)):   # fissures
        b.img.line(x0, y0, x1, y1, col(BK[2]))
    for x0, y0, x1, y1 in ((5, 2, 7, 2), (10, 3, 13, 3), (16, 1, 19, 1), (21, 2, 24, 2), (1, 5, 2, 4)):   # lit plate edges
        b.img.line(x0, y0, x1, y1, col(BK[1]))
    shine(b, ((22, 16), (22, 17), (22, 9)))
    b.onto(s, 0, 0)

    def lump(beads, pts, specks=()):
        sp = Sprite(48, 36, 0, 0, 1)
        for cx, cy, rx, ry in beads:
            bead(sp, cx, cy, rx, ry)
        sp.outline(OUT)
        for x, y in specks:                                                                          # bits caught in the resin
            sp.img.put(x, y, col('#7a3410'))
        shine(sp, pts)
        sp.onto(s, 0, 0)

    lump(((41, 32.4, 2.4, 1.8), (36.6, 30, 5, 3.6)), ((34, 28), (35, 28), (33, 29)))
    lump(((28.6, 26.4, 4.6, 4), (14.6, 30.4, 4.4, 3), (21, 28, 7, 5.2)),
         ((17, 25), (18, 25), (16, 26), (27, 24), (28, 23), (12, 29), (13, 29)), specks=((24, 27),))
    lump(((7.6, 32, 2.6, 2),), ((6, 31), (7, 31)))
    return s


def vine():
    s = scenes.found('tree', 0)
    scenes.shadow(s, 24, 31, 15, '#2a1d14')
    V = ('#8fae3e', '#d2e676', '#4e6a24')
    L = ('#4fc84a', '#b4f07c', '#2a7a30')
    cx, cy, a0 = 23.5, 17.6, .6
    path = []
    for i in range(201):                                                         # the coil, two turns lying flat
        t = i / 200
        a = a0 + t * 4 * math.pi
        r = 4.2 + 10 * t
        path.append((cx + r * math.cos(a), cy + .84 * r * math.sin(a), a))
    shapes = [E(x, y, 1.3, 1.3) for x, y, _ in path]
    ex, ey = path[-1][0], path[-1][1]
    P0, P1, P2 = (ex, ey), (39.5, 29), (41.5, 25)
    for i in range(1, 21):                                                       # the loose end, tapering
        u = i / 20
        x = (1 - u) ** 2 * P0[0] + 2 * (1 - u) * u * P1[0] + u * u * P2[0]
        y = (1 - u) ** 2 * P0[1] + 2 * (1 - u) * u * P1[1] + u * u * P2[1]
        r = 1.3 - .45 * u
        shapes.append(E(x, y, r, r))
    for i in range(26):                                                          # into a curled tendril
        a = math.pi + i * .28
        r = 2.8 - i * .08
        shapes.append(E(P2[0] + 2.8 + r * math.cos(a), P2[1] - 1 + r * math.sin(a) * .9, .7, .7))
    sp = Sprite(48, 36, 0, 0, 1)
    sp.blob(shapes, *V)
    sp.outline(OUT)
    for i in range(8, 201, 16):                                                  # nodes along the stem
        x, y, _ = path[i]
        sp.img.put(int(x), int(y), col(V[2]))
    sp.onto(s, 0, 0)

    def leaf(bx, by, d, ln=5.6, w=2.0):
        ca, sa = math.cos(d), math.sin(d)
        prof = ((0, 0), (.22, .75), (.5, 1.0), (.8, .6), (1, 0))
        pts = [(u * ln, v * w) for u, v in prof] + [(u * ln, -v * w) for u, v in prof[-2:0:-1]]
        return [(bx + u * ca - v * sa, by + u * sa + v * ca) for u, v in pts]

    lf = Sprite(48, 36, 0, 0, 1)
    leaves, ribs = [], []
    for t, out in ((.08, 0), (.3, 0), (.52, 1), (.64, 1), (.76, 1), (.88, 1), (.98, 1)):
        x, y, a = path[round(t * 200)]
        d = a + .5 if out else a + math.pi / 2 + .3                              # outer leaves fan out, inner ones lie along
        bx, by = x + math.cos(d) * .8, y + math.sin(d) * .8
        leaves.append(leaf(bx, by, d))
        ribs.append((bx, by, d))
    lx, ly = 37.6, 29.4
    leaves.append(leaf(lx, ly, -2.2, 5.0, 1.8))                                  # one on the loose end
    ribs.append((lx, ly, -2.2))
    lf.blob(leaves, *L)
    lf.outline(OUT)
    for bx, by, d in ribs:                                                       # stalk and midrib
        ca, sa = math.cos(d), math.sin(d)
        lf.img.line(round(bx + ca * 1.0), round(by + sa * 1.0), round(bx + ca * 4.0), round(by + sa * 4.0), col(L[2]))
    lf.onto(s, 0, 0)
    for x, y in ((14, 10), (31, 12)):                                            # dew
        s.put(x, y, '#ffffff')
    sparkle(s, 41, 6, hx('#ffffff'), hx('#c8f0a0'))
    sparkle(s, 6, 25, hx('#ffffff'), hx('#c8f0a0'))
    return s


def mushroom():
    s = scenes.found('tree', 1)
    sp = Sprite(48, 36, 0, 0, 1)
    R, RH, RL = '#d8302c', '#ff6a5a', '#8a1820'
    ST = ('#f2ead8', '#ffffff', '#c8b89a')
    GI = ('#d8c8a8', '#efe2c4', '#a8946e')

    def cap(cx, cy, rx, ry):
        top = [(cx + rx * math.cos(math.pi * i / 14), cy - ry * math.sin(math.pi * i / 14)) for i in range(15)]
        rim = [(cx - rx * .85, cy + 1.6), (cx, cy + 2.4), (cx + rx * .85, cy + 1.6)]
        return top + rim

    # big mushroom
    sp.blob([cap(20, 14, 10.5, 8.5)], R, RH, RL, hd=2, ld=2)
    sp.blob([E(20, 15.4, 8.2, 1.5)], *GI)
    sp.blob(["17.6,15.6 22.4,15.6 23.4,30 16.4,30"], *ST, hd=1, ld=2)
    # small mushroom
    sp.blob([cap(33.4, 22, 6.4, 5.2)], R, RH, RL, hd=1, ld=2)
    sp.blob([E(33.4, 23.2, 5, 1.1)], *GI)
    sp.blob(["31.8,23.4 35,23.4 35.6,30.4 31.2,30.4"], *ST)
    # the moss they grow from: a soft domed tuft
    sp.blob([E(25, 34, 14, 3.6), E(21, 31.6, 7.6, 3.2), E(31, 32, 6.6, 2.8), E(25.6, 30.8, 4.4, 2.2)],
            '#3f8a3a', '#6fb052', '#2a5f2c', hd=1, ld=1)
    # white spots
    sp.blob([E(14.6, 10, 1.7, 1.3), E(21, 7.6, 1.6, 1.2), E(26, 10.6, 1.6, 1.3), E(19, 12.4, 1.1, .9),
             E(11.6, 13.4, 1, .8), E(28.4, 13.6, 1, .8),
             E(31, 19.4, 1.2, 1), E(35, 18.6, 1.1, .9), E(37.2, 21.6, .9, .8)],
            '#fff6ea', '#ffffff', '#e8d8c8')
    sp.outline(OUT)
    for x, y in ((15, 6), (14, 7), (30, 18)):                               # shine on the caps
        sp.img.put(x, y, col('#ff9a8a'))
    for x0, y0, x1, y1 in ((20, 17, 20, 28), (33, 25, 33, 29)):            # stem shade line
        sp.img.line(x0, y0, x1, y1, col(ST[2]))
    for x, y in ((15, 31), (25, 29), (28, 31), (36, 32), (19, 33), (31, 34), (13, 34)):   # moss tufts
        sp.img.put(x, y, col('#8fd06a'))
    for x, y in ((17, 34), (26, 34), (34, 34), (22, 35)):
        sp.img.put(x, y, col('#2a5f2c'))
    sp.onto(s, 0, 0)
    sparkle(s, 8, 5, hx('#ffffff'), hx('#d8f6ff'))
    return s


def honeycomb():
    s = scenes.found('tree', 2)
    sp = Sprite(48, 36, 0, 0, 1)
    W, WH, WL = '#f6c446', '#fff0a0', '#a8661c'
    body = "8,11 11,8 15,9.4 18,7 22,8.4 26,6 30,8 34,6.8 38,9 40,13.6 39.4,20 37,24.4 28,25.6 18,25.8 11,25 8,20"
    m = sp.blob([body], W, WH, WL, hd=1, ld=2)                                                          # the slab of wax
    inner = {(x, y) for x, y in m if sp.img.p[y][x] == hx(W)}
    cells = []
    for j in range(-1, 8):
        for i in range(-1, 10):
            cx, cy = 5 + 6 * i + (3 if j % 2 else 0), 5.5 + 5.2 * j
            hexa = [(cx + 3.05 * math.cos(math.radians(90 + 60 * k)), cy + 3.05 * math.sin(math.radians(90 + 60 * k))) for k in range(6)]
            cm = sp.mask([hexa]) & inner
            if len(cm) >= 5:
                cells.append((cx, cy, cm))
    for n, (cx, cy, cm) in enumerate(cells):
        empty = n % 6 == 2
        for x, y in cm:                                                                                 # each cell sunk into the comb
            if (x, y - 1) not in cm or (x - 1, y - 1) not in cm:
                c = '#5a2410' if empty else '#8a3a10'
            elif (x + 1, y + 1) not in cm or (x, y + 1) not in cm:
                c = '#a05420' if empty else '#ffb040'
            else:
                c = '#6e3014' if empty else '#e8881a'
            sp.img.p[y][x] = hx(c)
        if not empty:                                                                                   # the honey's gloss
            gx, gy = int(cx) - 1, int(cy)
            if (gx, gy) in cm:
                sp.img.p[gy][gx] = hx('#fff0b0')
    HN, HNH, HNL = '#f0a020', '#ffd24a', '#b8621a'
    sp.blob(["14.6,23 19.6,23 18.4,26 18,29 16.4,29 16,26", E(17.2, 30.4, 1.9, 2.0)], HN, HNH, HNL)   # honey running over the edge
    sp.blob(["29.6,23 34,23 32.6,26 31.4,26", E(32, 27.2, 1.5, 1.6)], HN, HNH, HNL)
    sp.outline(OUT)
    for x, y in ((16, 25), (16, 27), (31, 25)):                                                         # shine down the drips
        sp.img.put(x, y, hx('#fff2a8'))
    sp.img.put(16, 30, hx('#ffffff'))
    sp.onto(s, 0, 0)
    d = Sprite(48, 36, 0, 0, 1)
    d.blob(["16.8,33 17.6,33", E(17.2, 34.4, 1.1, 1.2)], HN, HNH, HNL)                                 # a falling drop
    d.outline(OUT)
    d.onto(s, 0, 0)
    for x, y in ((10, 9), (11, 8), (26, 7)):                                                            # glint on the wax
        s.put(x, y, '#ffffff')
    sparkle(s, 43, 5, hx('#ffffff'), FIRE['y'])
    sparkle(s, 5, 28, hx('#ffffff'), FIRE['y'])
    for x, y, k in ((44, 16, 'n'), (4, 6, 'y'), (43, 28, 'r')):
        s.put(x, y, FIRE[k])
    return s


def bird_egg():
    s = scenes.found('tree', 3)

    # the branch the nest sits in
    br = Sprite(48, 36, 0, 0, 1)
    br.blob(["0,29.6 20,29 34,28.4 48,27.6 48,31 34,31.6 20,32.4 0,33"], '#6a4630', '#8f6646', '#43281a')
    br.blob(["38,28.6 42,24 44,24.6 41,29"], '#6a4630', '#8f6646', '#43281a')          # a side shoot
    br.blob([E(43.6, 23.2, 1.8, 1.2)], '#5fbf4a', '#a6ea7a', '#2f7f34')                # with a leaf
    br.outline(OUT)
    br.img.line(4, 31, 12, 31, hx('#43281a'))
    br.img.line(26, 30, 33, 30, hx('#43281a'))
    br.onto(s, 0, 0)

    N, NH, NL = '#8a6038', '#b88a54', '#5a3a20'

    # back of the nest and its hollow
    nb = Sprite(48, 36, 0, 0, 1)
    nb.blob([E(24, 24, 15.5, 5)], N, NH, NL)
    nb.blob([E(24, 22.6, 11.5, 3)], '#3a2616', None, '#2a1a10')
    nb.outline(OUT)
    nb.onto(s, 0, 0)

    # the egg
    eg = Sprite(48, 36, 0, 0, 1)
    cx, cy, rx, ry = 24.0, 18.0, 6.8, 8.6
    pts = []
    for i in range(32):
        t = i * 2 * math.pi / 32
        w = rx * (1 - 0.13 * math.cos(t))
        pts.append((cx + w * math.sin(t), cy - ry * math.cos(t)))
    em = eg.blob([pts], '#a6dcee', '#e2f8fd', '#6aa8cc', hd=2, ld=2)
    SP, SP2 = '#5a3e30', '#8a6a52'
    for x, y, c in ((22, 13, SP), (26, 12, SP2), (27, 16, SP), (22, 19, SP2),
                    (25, 21, SP), (20, 22, SP), (28, 21, SP2), (24, 16, SP2)):
        if (x, y) in em:
            eg.img.put(x, y, hx(c))
    for x, y in ((27, 17), (25, 22), (21, 22)):                                         # a few speckles two pixels long
        if (x, y) in em:
            eg.img.put(x, y, hx(SP))
    eg.outline(OUT)
    for x, y in ((21, 11), (20, 12), (21, 12), (20, 14)):
        eg.img.put(x, y, hx('#ffffff'))
    eg.onto(s, 0, 0)

    # front rim of the nest, woven twigs
    nf = Sprite(48, 36, 0, 0, 1)
    nf.blob([E(24, 26.5, 16.5, 5.5)], N, NH, NL)
    nf.erase([E(24, 21, 12.5, 3)])
    fm = {(x, y) for y in range(36) for x in range(48) if nf.img.p[y][x][3]}
    twigs = ((9, 26, 4, 23), (39, 25, 45, 22), (13, 30, 8, 32), (34, 30, 39, 33), (16, 23, 12, 21))
    for x0, y0, x1, y1 in twigs:
        nf.img.line(x0, y0, x1, y1, hx(N))                                             # stray twigs
    nf.outline(OUT)
    for x0, y0, x1, y1 in twigs:
        nf.img.put(x1, y1, hx('#d8b07a'))                                              # their pale broken ends
    for rr, c in ((15.0, NL), (13.4, NH), (11.8, '#4a2e18'), (10.2, NH), (8.6, NL)):   # strands following the curve
        for a in range(8, 173, 2):
            ca, sa = math.cos(math.radians(a)), math.sin(math.radians(a))
            x, y = int(24 + rr * ca), int(25.6 + rr * .34 * sa + 1.2)
            if (x, y) in fm and all(q in fm for q in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1))):
                if (x + int(rr)) % 6 != 0:
                    nf.img.put(x, y, hx(c))
    nf.onto(s, 0, 0)

    sparkle(s, 36, 9, hx('#ffffff'), hx('#d8f4ff'))
    sparkle(s, 12, 15, hx('#ffffff'), hx('#d8f4ff'))
    s.put(33, 14, '#ffffff')
    return s


def hardwood():
    s = scenes.found('tree', 4)
    scenes.shadow(s, 24, 31, 17, '#1e140c')
    sp = Sprite(48, 36, 0, 0, 1)
    front = "8,18 33,18 33,30 8,30"
    top = "8,18 14,12 39,12 33,18"
    end = "33,18 39,12 39,24 33,30"
    tm = sp.mask([top])
    em = sp.mask([end])
    fm = sp.mask([front])
    sp.fill(tm, '#6a3622')
    sp.fill(fm, '#46220f')
    sp.fill(em, '#74422a')
    tm = tm - fm - em
    em = em - fm

    def put_in(m, x, y, c):
        if (x, y) in m:
            sp.img.p[y][x] = col(c)

    # tight grain down the long face, straight with the odd gentle kink
    for y0, kinks in ((20, (14, 22)), (22, (18,)), (24, (11, 25)), (26, (20,)), (28, (15, 27))):
        dy = 0
        for x in range(8, 33):
            if x in kinks:
                dy = 1 - dy
            put_in(fm, x, y0 + dy, '#2c150a')
    # and along the top
    for y0, kink in ((13, 26), (15, 21)):
        for x in range(8, 40):
            put_in(tm, x, y0 + (1 if kink <= x < kink + 6 else 0), '#4e2716')
    # growth rings on the end grain
    for x, y in em:
        d = math.hypot((x + .5 - 36.2) * 1.3, (y + .5 - 21) * .8)
        if d % 2.0 < .8:
            sp.img.p[y][x] = col('#4a2614')
    sp.outline(OUT)
    sp.img.put(36, 21, col('#2a140a'))                                  # pith
    for x in range(9, 33):                                              # polished front edge of the top
        put_in(tm, x, 17, '#a8683c')
    for y in range(18, 30):                                             # polished corner
        put_in(em, 33, y, '#9a5c36')
    for x in range(34, 39):                                             # lit top edge of the end
        y = 18 - (x - 33)
        put_in(tm | em, x, y, '#a8683c')
    for x in range(10, 22):                                             # sheen on the front
        if x % 3:
            put_in(fm, x, 19, '#62341c')
    for x in range(18, 26):                                             # sheen on the top
        put_in(tm, x, 14, '#b87a4a')
    sp.onto(s, 0, 0)
    sparkle(s, 17, 14, hx('#ffffff'), hx('#f0d8b0'))
    sparkle(s, 42, 7, hx('#fff6e0'), hx('#c8e090'))
    return s


def finewood():
    """A small stack of planed boards of pale, fine-grained wood, their ends staggered: the Uncommon step between a
    Log and Hardwood (dried from Logs at the River's shed, now and then shaken from trees)."""
    s = scenes.found('tree', 2)
    scenes.shadow(s, 24, 32, 19, '#1e140c')

    def board(x0, x1, yb, h, d, tint, kinks, ring_at):
        FRONT, TOP, END = tint
        sp = Sprite(48, 36, 0, 0, 1)
        fp = [(x0, yb - h), (x1, yb - h), (x1, yb), (x0, yb)]
        tp = [(x0, yb - h), (x0 + d, yb - h - d), (x1 + d, yb - h - d), (x1, yb - h)]
        ep = [(x1, yb - h), (x1 + d, yb - h - d), (x1 + d, yb - d), (x1, yb)]
        tm, fm, em = sp.mask([tp]), sp.mask([fp]), sp.mask([ep])
        sp.fill(tm, TOP)
        sp.fill(fm, FRONT)
        sp.fill(em, END)
        tm, em = tm - fm - em, em - fm

        def put_in(m, x, y, c):
            if (x, y) in m:
                sp.img.p[y][x] = col(c)

        for row, ks in ((yb - 2, kinks), (yb - 4, tuple(k + 6 for k in kinks))):   # the fine grain down the face, nearly straight
            for x in range(x0, x1):
                put_in(fm, x, row + (1 if any(k <= x < k + 3 for k in ks) else 0), '#a87a43' if row == yb - 2 else '#b4874d')
        for x in range(x0, x1 + d):                                         # and along the top, paler
            put_in(tm, x, yb - h - 2, '#d0a66c')
            if (x * 5) % 11 < 7:
                put_in(tm, x + 1, yb - h - 4, '#d6ad74')
        for x, y in em:                                                     # the end: rings, sawn clean
            r = math.hypot((x + .5 - ring_at[0]) * 1.15, (y + .5 - ring_at[1]) * .85)
            if r % 1.5 < .55:
                sp.img.p[y][x] = col('#b98850')
        sp.outline(OUT)
        for x in range(x0 + 1, x1):                                         # the planed front edge of the top, lit
            put_in(tm, x, yb - h - 1, '#f6dfb0')
        for y in range(yb - h, yb):                                         # and the corner
            put_in(em, x1, y, '#f6dfb0')
        sp.onto(s, 0, 0)

    PALE = ('#cc9e61', '#e6c28a', '#f0d39e')
    WARM = ('#c39257', '#ddb57b', '#ebc98f')
    board(7, 34, 31, 5, 4, WARM, (13, 25), (40, 33))                        # the bottom one
    board(11, 38, 26, 5, 4, PALE, (17, 29), (44, 28))                       # on it, further out to the right
    board(5, 30, 21, 5, 4, WARM, (10, 21), (36, 23))                        # the top one, further back to the left
    return s


def amber():
    s = scenes.found('tree', 0)
    scenes.shadow(s, 24, 30, 13, '#120a12')
    sp = Sprite(48, 36, 0, 0, 1)
    body = "9,23 10.6,16.4 14.6,11.4 20,8.4 27,7.8 32.6,9.4 36.6,13.4 38.6,19.6 36.6,25.4 30,29.2 19,29.6 12.4,27.6"
    m = sp.mask([body])
    cx, cy = 24.5, 18.5
    for x, y in m:                                                                                      # translucent: hot heart, deep rim
        d = math.hypot((x + .5 - cx) / 1.3, y + .5 - cy)
        dith = (x + y) % 2 == 0
        if d < 3.4 or (d < 4.2 and dith):
            c = '#ffc454'
        elif d < 6.2 or (d < 7 and dith):
            c = '#ffa236'
        elif d < 8.6 or (d < 9.4 and dith):
            c = '#ec8424'
        else:
            c = '#d0621c'
        sp.img.p[y][x] = hx(c)
    facet = sp.mask(["13,15 16,11.4 21,9 27,8.6 24,11.4 17,14"])                                        # a polished face catching the light
    for x, y in facet & m:
        sp.img.p[y][x] = hx('#ffcc66' if (x + y) % 2 else '#ffb84a')
    for x, y in m:                                                                                      # rim light and shade
        if (x - 1, y - 1) not in m or (x - 1, y) not in m and (x, y - 1) not in m:
            sp.img.p[y][x] = hx('#ffc860')
        elif (x + 1, y + 1) not in m or (x + 2, y + 2) not in m:
            sp.img.p[y][x] = hx('#9a3c14')
    sp.outline(OUT)
    _lines(sp, ((13, 16, 16, 12), (17, 11, 21, 9)), '#fff4c8')                                          # glassy shine
    sp.img.put(23, 9, col('#ffe8a0'))
    _lines(sp, ((31, 27, 35, 24),), '#c05218')                                                          # a facet edge low on it
    BUG, LEG, WING, WE = '#3a1608', '#5a2410', '#ffeccc', '#9a4a18'
    wings = ((21, 16), (20, 17), (21, 17), (19, 18), (20, 18), (21, 18), (19, 19), (20, 19),
             (26, 16), (27, 17), (26, 17), (28, 18), (27, 18), (26, 18), (28, 19), (27, 19))
    ws = set(wings)
    for x, y in wings:
        for q in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
            if q not in ws and not (23 <= q[0] <= 24):
                sp.img.put(q[0], q[1], col(WE))                                                         # dark wing edges
    for x, y in wings:
        sp.img.put(x, y, col(WING))
    for x, y in ((20, 18), (27, 18)):                                                                    # a vein in each wing
        sp.img.put(x, y, col('#d8a868'))
    for x, y in ((22, 12), (21, 11), (25, 12), (26, 11),                                                 # antennae
                 (22, 14), (21, 13), (25, 14), (26, 13),                                                 # legs
                 (22, 21), (21, 22), (25, 21), (26, 22)):
        sp.img.put(x, y, col(LEG))
    for x, y in ((23, 13), (24, 13), (23, 14), (24, 14),                                                 # head
                 (23, 15), (24, 15), (23, 16), (24, 16),                                                 # thorax
                 (23, 17), (24, 17), (23, 18), (24, 18), (23, 19), (24, 19), (23, 20), (24, 20), (23, 21)):   # abdomen
        sp.img.put(x, y, col(BUG))
    sp.img.put(24, 21, col('#7a3412'))
    sp.img.put(23, 13, col('#a8501c'))                                                                  # its eyes catch the light
    sp.img.put(24, 13, col('#a8501c'))
    for x, y in ((31, 13), (16, 24), (31, 22)):                                                          # tiny trapped bubbles
        sp.img.put(x, y, col('#fff0b0'))
    sp.onto(s, 0, 0)
    sparkle(s, 40, 7, hx('#ffffff'), FIRE['y'])
    sparkle(s, 7, 12, hx('#fff6c8'), FIRE['n'])
    for x, y, k in ((43, 17, 'n'), (5, 22, 'y'), (33, 3, 'r'), (14, 4, 'n')):
        s.put(x, y, FIRE[k])
    return s


def silk():
    s = scenes.found('tree', 3)
    SK = ('#f4f2f8', '#ffffff', '#c6c0d6')

    tw = Sprite(48, 36, 0, 0, 1)                                                                     # the twig it hangs from
    tw.blob(["7,2.6 30,3.6 40,5.6 40,7.6 30,5.8 7,4.8"], *WOOD)
    tw.blob(["30,4.4 34,0.6 35.6,1.4 32,5.4"], *WOOD)
    tw.blob([_oval(38.6, 2.2, 2.8, 1.3, -25)], '#5fbf4a', '#a6ea7a', '#2f7f34')                     # a leaf
    tw.outline(OUT)
    tw.img.line(12, 4, 22, 4, col(WOOD[2]))
    tw.onto(s, 0, 0)

    sp = Sprite(48, 36, 0, 0, 1)
    cx, cy, rx, ry = 21.0, 14.6, 7.2, 9.4
    m = sp.blob([E(cx, cy, rx, ry), "19.8,3.8 22.2,3.8 23.6,6.8 18.4,6.8"], *SK, hd=2, ld=2)        # the cocoon
    for r in (7.6, 10.4, 13.2, 16.0, 18.8, 21.4):                                                    # long slanted wraps of silk
        for x in range(int(cx - rx), int(cx + rx) + 1):
            k = (x + .5 - cx) / rx
            y = int(r + 1.6 * (1 - k * k) + 1.4 * k)
            if (x, y) in m and sp.img.p[y][x] in (hx(SK[0]), hx(SK[2])):
                sp.img.p[y][x] = hx('#dedaea' if sp.img.p[y][x] == hx(SK[0]) else '#b4aec6')
    sp.outline(OUT)
    sp.img.line(16, 10, 16, 16, hx('#ffffff'))                                                       # its sheen
    sp.img.put(17, 8, hx('#ffffff'))
    sp.onto(s, 0, 0)

    sparkle(s, 31, 12, hx('#ffffff'), hx('#fff2c0'))                                                # its shine
    sparkle(s, 12, 20, hx('#ffffff'), hx('#fff2c0'))
    return s


def heartwood():
    s = scenes.found('tree', 2)
    scenes.shadow(s, 24, 30, 14, '#2a1c14')
    cx, cy, RX, RY = 24.0, 15.6, 14.0, 9.4
    sp = Sprite(48, 36, 0, 0, 1)
    BARK = ('#5a3a22', '#7a5232', '#33200f')
    side = sp.blob([E(cx, cy + 3.4, RX, RY)], *BARK)                                   # the thickness of the slice
    face = sp.mask([E(cx, cy, RX, RY)])
    for x, y in side - face:                                                             # bark furrows
        if x % 3 == 0 and (x, y + 1) in side:
            sp.img.p[y][x] = col('#2a1a0c')
    sp.blob([E(cx, cy, RX, RY)], '#6a4428', '#9a6a3e', '#3e2614')                      # the bark rim on the face
    wr, wry = RX - 1.6, RY - 1.3
    wood = sp.mask([E(cx, cy, wr, wry)])
    radii = (.2, .38, .55, .69, .77, .86, .94, 1.01)
    zc = ('#fff6c8', '#ffd24a', '#f68a2c', '#d0402a', '#ffc04a', '#e8bc80', '#d4a268', '#e6b678')

    def zone(x, y):
        d = math.hypot((x + .5 - cx) / wr, (y + .5 - cy) / wry)
        return next((k for k, r in enumerate(radii) if d <= r), len(radii))

    near = ((1, 0), (-1, 0), (0, 1), (0, -1))
    for x, y in wood:
        k = zone(x, y)
        c = zc[min(k, 7)]
        if k in (5, 6) and any(zone(x + dx, y + dy) == k + 1 for dx, dy in near):
            c = '#a8703f'                                                                # growth rings in the sapwood
        sp.img.p[y][x] = col(c)
    sp.poly([(37.8, 14.6), (37.8, 17.4), (30.4, 16.4)], '#3a1810')                     # a check split in from the rim
    sp.outline(OUT)
    for x, y in ((23, 15), (24, 15), (24, 16)):                                         # the white-hot heart
        sp.img.put(x, y, col('#ffffff'))
    for x, y in ((14, 12), (15, 11), (16, 10), (18, 9)):                                # light on the pale outer wood
        if (x, y) in wood and sp.img.p[y][x] != col('#a8703f'):
            sp.img.put(x, y, col('#fff0c8'))
    sp.onto(s, 0, 0)
    for x, y in ((8, 8), (40, 6), (6, 21), (42, 22), (30, 2)):                          # golden motes
        s.put(x, y, '#ffd24a')
    sparkle(s, 40, 12, hx('#ffffff'), hx('#ffd24a'))
    sparkle(s, 8, 14, hx('#fff6c8'), hx('#f68a2c'))
    return s


def dryad_seed():
    s = scenes.earth(8, light=None)
    scenes.halo(s, 24, 19, 16, '#2c5a44')
    scenes.halo(s, 24, 19, 12, '#3f7450')
    scenes.halo(s, 24, 19, 8.5, '#5a9a5c')
    scenes.halo(s, 31, 13, 6, '#7ab868')                                                              # light pouring from the split
    RAIN = ('#f0e070', '#b8f070', '#70e890', '#60d8d0', '#80b0f0', '#c0a0f0', '#f0a0c8', '#f8c080')
    for y in range(36):                                                                              # a soft rainbow ring of light
        for x in range(48):
            d = math.hypot(x + .5 - 24, (y + .5 - 19) / .9)
            if 13.4 < d < 16 and (x + y) % 2 == 0:
                a = (math.atan2(y + .5 - 19, x + .5 - 24) + math.pi) / (2 * math.pi)
                c = RAIN[int(a * len(RAIN)) % len(RAIN)]
                s.put(x, y, scenes.blend(s.p[y][x], c, .6))
    scenes.shadow(s, 21, 32, 11, '#2a1c12')

    cx, cy, rx, ry, deg = 22, 22, 12.6, 9, -35
    ca, sa = math.cos(math.radians(deg)), math.sin(math.radians(deg))

    def at(u, v):
        return (cx + u * ca - v * sa, cy + u * sa + v * ca)

    almond = []
    for i in range(32):
        t = i * 2 * math.pi / 32
        almond.append(at(rx * math.cos(t), ry * math.sin(t) * (.74 - .26 * math.cos(t))))

    sp = Sprite(48, 36, 0, 0, 1)
    L, LH, LL = '#5fcf4a', '#b8f488', '#2f8a34'
    tip = at(rx - .8, 0)
    sp.line(tip[0], tip[1], 33, 8, '#4fae3f')                                                         # the sprout
    sp.line(tip[0] + 1, tip[1], 34, 8, LL)
    sp.blob(["33.6,8.6 36,4.8 40.6,3.6 41,5.2 38.6,7.8 35,9.6"], L, LH, LL)                           # its two first leaves
    sp.blob(["33,8.8 30.6,5.4 27,4.6 27,6.2 29.6,8.6 32.6,9.8"], L, LH, LL)
    seed = sp.blob([almond], '#9a6a3a', '#d6a466', '#5a3a1e', hd=2, ld=2)                           # the seed's husk
    sp.outline(OUT)
    for x, y in seed:                                                                                # green light from the split on its upper rim
        if (x, y - 1) not in seed and x > cx - 2:
            sp.img.put(x, y, hx('#b8e07a'))
    for k in range(-10, 7):                                                                          # a ridge along its length
        x, y = at(k, 2.4 - .02 * k * k)
        if (int(x), int(y)) in seed:
            sp.img.put(int(x), int(y), hx('#7a522c'))
    for k in range(3, 12):                                                                           # the tip split open, glowing green
        x, y = at(k, 0)
        x, y = int(x), int(y)
        sp.img.put(x, y, hx('#f0ffc0' if k > 7 else '#c8ff88'))
        for q in ((x + 1, y), (x, y + 1)):
            if q in seed:
                sp.img.put(q[0], q[1], hx('#7ad85a'))
    for u, v in ((-7.6, -4.6), (-6.2, -5.2), (-9, -3.6)):                                            # shine
        x, y = at(u, v)
        sp.img.put(int(x), int(y), hx('#f6dcae'))
    sp.img.line(36, 6, 39, 5, hx(LL))                                                                # leaf veins
    sp.img.line(29, 6, 32, 8, hx(LL))
    sp.onto(s, 0, 0)

    for (x, y), c in (((8, 7), '#c0f080'), ((41, 14), '#80e0e0'), ((6, 24), '#f0e070'), ((42, 25), '#c0a0f0')):
        sparkle(s, x, y, hx('#ffffff'), hx(c))
    for x, y, c in ((14, 4, '#f0a0c8'), (24, 2, '#70e890'), (12, 15, '#80b0f0'), (38, 20, '#f8c080')):
        s.put(x, y, c)
    return s


def petrified_wood():
    s = scenes.found('tree', 4)
    scenes.shadow(s, 26, 30, 15, '#33241a')
    sp = Sprite(48, 36, 0, 0, 1)
    BK = ('#867672', '#b4a49a', '#4f4440')
    body = "15,12.2 33,11.8 37.4,13.2 39.6,17 39.4,22 37.6,26 33,28.4 15,28.4"
    bm = sp.blob([body], *BK, hd=2, ld=2)                                                              # the stony bark side
    cx, cy, rx, ry = 14.6, 20.3, 7.4, 8.8
    fm = sp.mask([E(cx, cy, rx, ry)])
    RINGS = ['#5a2a22', '#e8c49a', '#a8483a', '#f0d6ae', '#7a6f78', '#e0a878', '#b05a40', '#c8b8ae']
    for x, y in fm:                                                                                    # the polished cut end, ringed
        dx, dy = (x + .5 - cx) / rx, (y + .5 - cy) / ry
        a = math.atan2(dy, dx)
        d = math.hypot(dx, dy) + .035 * math.sin(3 * a + 1) + .025 * math.sin(5 * a)
        c = '#5f504c' if d > .86 else RINGS[min(7, int(d / .86 * 8))]
        sp.img.p[y][x] = col(c)
    for x, y in fm:                                                                                    # the face's rim against the bark
        if (x + 1, y) not in fm and (x + 1, y) in bm:
            sp.img.p[y][x] = col('#3a2e2c')
    sp.outline(OUT)

    side = bm - fm

    def inner(x, y):
        return all(q in bm for q in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)))

    for y0, ph, c in ((14, 0, '#5a4c48'), (16, 2, '#9a5a48'), (19, 1, '#5a4c48'), (21, 3, '#c49a84'),
                      (23, 4, '#5a4c48'), (25, 2, '#9a5a48')):                                          # long wavy grain, with mineral streaks
        for x in range(20, 40):
            y = y0 + round(math.sin(x * .3 + ph) * .8)
            if (x, y) in side and inner(x, y):
                sp.img.p[y][x] = col(c)
    for i, y in enumerate(range(11, 30)):                                                              # one jagged fracture across the log
        x = 30 + (0, 1, 1, 0, -1, 0)[i % 6]
        if (x, y) in side and inner(x, y):
            sp.img.p[y][x] = col('#3a302e')
            if (x + 1, y) in side and inner(x + 1, y):
                sp.img.p[y][x + 1] = col('#c8bab0')
    for x, y in ((10, 16), (11, 15), (12, 14)):                                                        # a polish streak on the face
        sp.img.put(x, y, col('#fff8ee'))
    for x, y in ((23, 12), (24, 12), (25, 12), (34, 13)):                                              # and a glint along the top
        sp.img.put(x, y, col('#e8ded6'))
    sp.onto(s, 0, 0)
    sparkle(s, 9, 9, hx('#ffffff'), hx('#ffd8b0'))
    sparkle(s, 41, 7, hx('#ffffff'), hx('#ffd8b0'))
    return s


def plant_fiber():
    s = scenes.found('bush', 0)
    sp = Sprite(48, 36, 0, 0, 1)
    C = (24.0, 19.0)
    U = (.978, -.208)
    N = (.208, .978)

    def P(t, w):
        return (C[0] + U[0] * t + N[0] * w, C[1] + U[1] * t + N[1] * w)

    def hw(t):
        return 2.8 + 3.4 * (abs(t) / 16) ** 1.4

    def seg(img, a, b, c):
        img.line(round(a[0]), round(a[1]), round(b[0]), round(b[1]), col(c))

    F, FH, FL = '#b8d88a', '#e4f4b8', '#7fa85a'
    E0 = 16.0
    he = hw(E0)
    top = [P(t, -hw(t)) for t in range(-16, 17)]
    ws = [-he + i * (2 * he) / 8 for i in range(9)]
    rz = [(E0 + (.8 if i % 2 else -.4), w) for i, w in enumerate(ws)]
    bottom = [P(t, hw(t)) for t in range(16, -17, -1)]
    lz = [(-E0 - (.8 if i % 2 else -.4), w) for i, w in enumerate(reversed(ws))]
    body = top + [P(*q) for q in rz] + bottom + [P(*q) for q in lz]
    sp.blob([body], F, FH, FL)                                                       # the sheaf of fibres
    for r, c in ((-.7, FL), (-.3, FH), (.1, FL), (.5, FH), (.78, FL)):               # long strands down its length
        for sg in (-1, 1):
            pts = [P(sg * t, r * hw(t)) for t in (3, 9, 15)]
            for a, b in zip(pts, pts[1:]):
                seg(sp.img, a, b, c)
    T, TH, TL = '#5f8a3a', '#8fb85a', '#3a5a24'
    sp.blob([[P(-2.2, -3.8), P(2.2, -3.8), P(2.2, 3.8), P(-2.2, 3.8)]], T, TH, TL)   # the tie
    sp.blob([[P(-.4, 3.4), P(1, 3.4), P(-1.8, 8.8), P(-3, 8.2)], [P(.4, 3.4), P(1.6, 3.4), P(3.6, 8), P(2.4, 8.4)]], T, TH, TL)   # its loose ends
    sp.outline(OUT)
    for w in (-2.8, -1, .8, 2.6):                                                    # turns of the cord
        seg(sp.img, P(-1.8, w + .6), P(1.8, w - .6), TL)
    sp.onto(s, 0, 0)
    for sg, lens in ((1, (2.5, 4, 1.5, 3.5, 2, 4.5)), (-1, (3.5, 2, 4.5, 1.5, 3, 2.5))):   # stray fibres poking out the ends
        for k, L in enumerate(lens):
            r = -.75 + 1.5 * k / (len(lens) - 1)
            a, b = P(sg * (E0 + 1.2), r * he), P(sg * (E0 + 1.2 + L), r * he * 1.2)
            seg(s, a, b, '#6f9a4a' if k % 2 else '#4f7a34')
    return s


def seeds():
    s = scenes.found('bush', 3)
    for cx, y, rx in ((5, 32, 4), (16, 33, 5), (27, 32, 4), (38, 33, 5)):                  # shadows under the front seeds
        scenes.shadow(s, cx, y, rx, '#3f7430')

    def tear(cx, cy, rx, ry, deg, sharp=.3):
        ca, sa = math.cos(math.radians(deg)), math.sin(math.radians(deg))
        pts = []
        for i in range(28):
            t = i * math.pi / 14
            f = sharp + (1 - sharp) * ((1 + math.cos(t)) / 2) ** .5
            u, v = rx * math.cos(t), ry * math.sin(t) * f
            pts.append((cx + u * ca - v * sa, cy + u * sa + v * ca))
        return pts

    def local(x, y, cx, cy, deg):
        ca, sa = math.cos(math.radians(deg)), math.sin(math.radians(deg))
        dx, dy = x - cx, y - cy
        return dx * ca + dy * sa, -dx * sa + dy * ca

    SF = ('#3e3846', '#6a6274', '#221e28')
    STRIPE = '#e8e2d2'
    for cx, cy, rx, ry, deg in ((9, 19, 5.4, 3.1, -10), (34, 20, 5.4, 3.1, 12), (16, 30.4, 5.4, 3.1, 6), (38, 29.6, 5.4, 3.1, -9)):
        sp = Sprite(48, 36, 0, 0, 1)
        m = sp.blob([tear(cx, cy, rx, ry, deg)], *SF)                                     # a striped sunflower seed
        for x, y in m:
            u, v = local(x + .5, y + .5, cx, cy, deg)
            if sp.img.p[y][x] != hx(SF[2]) and .6 < abs(v) < 1.6 and u > -rx + 1.2:
                sp.img.p[y][x] = hx(STRIPE)
        sp.outline(OUT)
        sp.onto(s, 0, 0)

    BR = ('#8a5a34', '#c08a56', '#553418')
    for cx, cy, r in ((5, 29.4, 3.2), (27, 28.6, 3.3), (44, 20.4, 3)):                     # round brown seeds
        sp = Sprite(48, 36, 0, 0, 1)
        sp.blob([E(cx, cy, r, r * .88)], *BR, hd=1, ld=1)
        sp.outline(OUT)
        sp.img.put(int(cx) - 1, int(cy) - 1, hx('#e0b07a'))
        sp.img.put(int(cx) + 1, int(cy) + 1, hx('#3a2210'))
        sp.onto(s, 0, 0)

    PL = ('#ecdcb4', '#fffaf0', '#b8a278')
    cx, cy, deg = 21.6, 17, 100                                                            # one pale teardrop seed, point up
    sp = Sprite(48, 36, 0, 0, 1)
    sp.blob([tear(cx, cy, 4.6, 3.3, deg, sharp=.2)], *PL, hd=1, ld=2)
    sp.outline(OUT)
    sp.img.put(int(cx) - 1, int(cy) - 1, hx('#fffaf0'))
    sp.img.put(int(cx) - 1, int(cy), hx('#fffaf0'))
    sp.onto(s, 0, 0)
    return s


def herbs():
    s = scenes.found('bush', 2)
    scenes.shadow(s, 22, 32, 14, '#bfa670')
    B = (6.0, 32.0)
    d = (.809, -.588)
    n = (.588, .809)

    def P(t, w=0.0):
        return (B[0] + d[0] * t + n[0] * w, B[1] + d[1] * t + n[1] * w)

    STEM = ('#8cc860', '#c4ee96', '#4a8a34')
    L1 = ('#4fae3f', '#9be36c', '#2a742c')
    L2 = ('#3f9a52', '#8fe08a', '#1f5a34')
    TW = ('#c8503a', '#f08a6a', '#7a2a20')

    base = math.degrees(math.atan2(d[1], d[0]))
    order = ((-62, 13, L2), (58, 12, L2), (-31, 15, L1), (29, 14, L1), (0, 16, L2))
    for i, (rel, ln, tones) in enumerate(order):                                           # each sprig on its own
        a = math.radians(base + rel)
        u = (math.cos(a), math.sin(a))
        pp = (-u[1], u[0])
        st = P(17.5, rel / 60 * .8)
        en = (st[0] + u[0] * ln, st[1] + u[1] * ln)
        sp = Sprite(48, 36, 0, 0, 1)
        sp.line(st[0], st[1], en[0], en[1], STEM[0])
        leaves = []
        for f in (.5, .76):
            cx0, cy0 = st[0] + u[0] * ln * f, st[1] + u[1] * ln * f
            for side in (-1, 1):
                leaves.append(_oval(cx0 + pp[0] * side * 1.7, cy0 + pp[1] * side * 1.7, 2.0, 1.1, base + rel + side * 50))
        leaves.append(_oval(en[0] + u[0] * .4, en[1] + u[1] * .4, 2.4, 1.3, base + rel))   # tip leaf
        sp.blob(leaves, *tones)
        sp.outline(OUT)
        sp.img.line(round(st[0] + u[0] * ln * .45), round(st[1] + u[1] * ln * .45),
                    round(en[0]), round(en[1]), col(tones[2]))                             # the midrib
        sp.onto(s, 0, 0)

    st_ = Sprite(48, 36, 0, 0, 1)                                                          # the bundle of stems, in front
    st_.blob([[P(0, -2.3), P(18.5, -1.0), P(18.5, 1.0), P(0, 2.3)]], *STEM)
    st_.outline(OUT)
    for w in (-.9, .9):
        a_, b_ = P(.8, w), P(17, w * .4)
        st_.img.line(round(a_[0]), round(a_[1]), round(b_[0]), round(b_[1]), col(STEM[2]))
    for w in (-1.6, 0, 1.6):                                                               # pale cut ends
        x, y = P(.4, w)
        st_.img.put(int(x), int(y), col('#e4f6c4'))
    st_.onto(s, 0, 0)

    tw = Sprite(48, 36, 0, 0, 1)                                                           # red kitchen twine round the stems
    tw.blob([[P(8.6, -2.6), P(10.4, -2.5), P(10.4, 2.5), P(8.6, 2.6)]], *TW)
    kx, ky = P(9.5, 2.6)
    tw.line(kx, ky, kx - 2, ky + 3, TW[0])
    tw.line(kx, ky, kx + 2.5, ky + 2.5, TW[0])
    tw.outline(OUT)
    tw.onto(s, 0, 0)
    return s


def grass_tuft():
    s = scenes.found('bush', 3)

    def bez(b, c, t, u):
        return ((1 - u) ** 2 * b[0] + 2 * (1 - u) * u * c[0] + u * u * t[0],
                (1 - u) ** 2 * b[1] + 2 * (1 - u) * u * c[1] + u * u * t[1])

    def blade(b, c, t, w):
        L, R = [], []
        for i in range(17):
            u = i / 16
            x, y = bez(b, c, t, u)
            dx = 2 * (1 - u) * (c[0] - b[0]) + 2 * u * (t[0] - c[0])
            dy = 2 * (1 - u) * (c[1] - b[1]) + 2 * u * (t[1] - c[1])
            l = math.hypot(dx, dy) or 1
            nx, ny = -dy / l, dx / l
            hw = w * (1 - u ** 3) + .1
            L.append((x + nx * hw, y + ny * hw))
            R.append((x - nx * hw, y - ny * hw))
        return L + R[::-1]

    DARK = ('#3f8a34', '#6fbf4e', '#235a24')
    MID = ('#4fa03a', '#86d25e', '#2a6a2a')
    LIGHT = ('#66b845', '#aee87c', '#327430')

    def draw(b, c, t, w, tones):
        sp = Sprite(48, 36, 0, 0, 1)
        sp.blob([blade(b, c, t, w)], *tones)
        sp.outline(OUT)
        sp.onto(s, 0, 0)

    for b, c, t in (((20, 32), (10, 23), (2, 21)), ((28, 32), (38, 21), (46, 19)), ((23, 32), (19, 16), (14, 4))):
        draw(b, c, t, 1.2, DARK)                                                                         # the blades at the back

    for x0, y0, x1, y1 in ((23, 30, 11, 9), (24, 30, 29, 7), (26, 30, 38, 11)):                          # seed stalks
        s.line(x0, y0, x1, y1, '#4f5f24')
    hd = Sprite(48, 36, 0, 0, 1)
    SEED = ('#d8be78', '#f6e6b0', '#9a7c42')
    hd.blob([_oval(10, 6.6, 1.1, 3.0, -25), _oval(29.4, 4.2, 1.1, 3.2, 8), _oval(39.4, 8.2, 1.1, 2.8, 35)], *SEED)
    hd.outline(OUT)
    for x, y in ((10, 7), (29, 5), (39, 9)):                                                             # spikelets
        hd.img.put(x, y, col(SEED[2]))
    hd.onto(s, 0, 0)

    for b, c, t, tones in (((22, 32), (13, 25), (4, 31), MID),                                          # the front blades, some drooping
                           ((27, 32), (38, 20), (45, 29), MID),
                           ((21, 32), (16, 20), (8, 10), LIGHT),
                           ((26, 32), (31, 18), (35, 5), LIGHT),
                           ((24, 32), (25, 16), (22, 2), MID)):
        draw(b, c, t, 1.3, tones)

    cl = Sprite(48, 36, 0, 0, 1)
    cl.blob([E(24, 33, 6.4, 2.3)], '#7a5536', '#a07650', '#4a3222')                                     # the clod of earth at its roots
    cl.outline(OUT)
    for x, y in ((20, 33), (26, 34), (23, 33)):
        cl.img.put(x, y, col('#4a3222'))
    cl.onto(s, 0, 0)
    return s


def thistle():
    s = scenes.found('bush', 4)
    sp = Sprite(48, 36, 0, 0, 1)
    G, GH, GL = '#4f8a3a', '#8ac25a', '#2a5a24'
    PU, PUH, PUL = '#b04ec0', '#f0a0f4', '#6e2a86'
    SPINE = '#e6ecb0'
    LEFT = "23.5,30 19,29.6 17,31 16.4,28.4 13,28 14,26.4 10,23.4 14.6,23.8 15.6,21.6 18.6,24.2 20,22 21.6,25.2 23.5,25.6"
    RIGHT = "25,27 29,27.2 31,28.4 31.6,25.6 35,25 34,23.4 38.4,20.4 33.6,20.8 32.6,18.6 29.6,21.2 28,19 26.6,22.4 25,22.6"

    sp.blob(["23,21 25.4,21 25.4,36 23,36"], G, GH, GL)                                                  # stem
    sp.blob([LEFT], G, GH, GL)                                                                           # spiky leaves
    sp.blob([RIGHT], G, GH, GL)
    tuft = "17,14 14,8 15.6,8.4 14.6,3.6 18.2,7.4 18.6,2 21,7 22,1.2 24,6.6 26,1.2 27,7 29.4,2 29.8,7.4 33.4,3.6 32.4,8.4 34,8 31,14"
    tm = sp.blob([tuft], PU, PUH, PUL)                                                                   # the purple tuft
    tops = {}
    for x, y in tm:
        tops[x] = min(tops.get(x, 99), y)
    for x, y in tm:                                                                                      # bristles fanning from the bulb
        a = math.atan2(x + .5 - 24, 15 - (y + .5))
        k = int((a + 2) * 6) % 2
        if y - tops[x] < 2:
            c = PUH
        elif y >= 12:
            c = PUL
        elif k:
            c = PUL
        else:
            c = PU
        sp.img.p[y][x] = hx(c)
    bm = sp.blob([E(24, 17.6, 6, 5)], G, GH, GL)                                                         # the spiny bulb
    for x, y in bm:                                                                                      # overlapping bracts
        if ((x + 2 * y) % 4 == 0 or (x - 2 * y) % 4 == 0) and sp.img.p[y][x] == hx(G):
            sp.img.p[y][x] = hx(GL)
    sp.outline(OUT)
    for x0, y0, x1, y1 in ((18, 15, 15, 14), (18, 18, 15, 18), (19, 21, 17, 23), (29, 15, 32, 14),
                           (29, 18, 32, 18), (28, 21, 30, 23)):                                          # spines on the bulb
        sp.img.line(x0, y0, x1, y1, hx(SPINE))
    for vx, vy in ((10, 23.4), (13, 28), (15.6, 21.6), (17, 31), (20, 22),
                   (38.4, 20.4), (35, 25), (32.6, 18.6), (31, 28.4), (28, 19)):                         # a spine on every leaf point
        sp.img.put(int(vx), int(vy), hx(SPINE))
    sp.img.put(20, 15, hx(GH))
    sp.img.put(21, 14, hx(GH))
    sp.onto(s, 0, 0)
    return s


def wild_berries():
    s = scenes.found('bush', 0)
    scenes.shadow(s, 24, 32, 17, '#b89f6c')
    scenes.shadow(s, 24, 33, 12, '#a88f5e')

    L = ('#4fae3f', '#9be36c', '#2a742c')
    lf = Sprite(48, 36, 0, 0, 1)
    lf.blob(["17,20 13,19.4 8.6,17 5.4,12.6 4.6,9.4 9,10.4 13,12.6 16.4,16"], *L)            # two pointed leaves
    lf.blob(["31,19 35,18.4 39.4,16 42.6,11.6 43.4,8.4 39,9.4 35,11.6 31.6,15"], *L)
    lf.outline(OUT)
    lf.img.line(6, 11, 15, 18, col(L[2]))                                                     # veins
    lf.img.line(42, 10, 33, 17, col(L[2]))
    lf.onto(s, 0, 0)

    BLUE = ('#3c4896', '#7184cc', '#1f2560')
    RED = ('#d62c3c', '#ff737a', '#8a1426')
    berries = ((20.5, 16.5, 3.4, 'r'), (27.5, 16.5, 3.4, 'b'),
               (14.5, 21.5, 3.4, 'b'), (22.5, 22.5, 3.6, 'b'), (30.5, 21.5, 3.4, 'r'), (36.5, 24.5, 3.2, 'b'),
               (11.5, 27.5, 3.4, 'r'), (18.5, 28.5, 3.6, 'r'), (26.5, 28.5, 3.6, 'b'), (33.5, 29.5, 3.2, 'r'),
               (40.5, 31.5, 2.6, 'b'), (6.5, 31.5, 2.4, 'r'))
    for cx, cy, r, k in berries:
        tones = BLUE if k == 'b' else RED
        b = Sprite(48, 36, 0, 0, 1)
        b.blob([E(cx, cy, r, r)], *tones)
        b.outline(OUT)
        ix, iy = int(cx), int(cy)
        b.img.put(ix - 2, iy - 1, col('#ffffff'))                                             # a wet shine
        b.img.put(ix - 1, iy - 2, col('#ffffff' if r > 3 else tones[1]))
        if k == 'b':                                                                          # the blueberry's little crown
            for q in ((ix, iy), (ix + 2, iy), (ix + 1, iy + 1)):
                b.img.put(q[0], q[1], col('#16183e'))
        elif r > 3:                                                                           # seeds on the red ones
            for q in ((ix + 1, iy + 1), (ix - 1, iy + 2), (ix + 2, iy - 1)):
                b.img.put(q[0], q[1], col('#ffc0a0'))
        b.onto(s, 0, 0)

    sparkle(s, 41, 4, hx('#ffffff'), hx('#ffd0d8'))
    sparkle(s, 5, 4, hx('#ffffff'), hx('#c8d4ff'))
    return s


def dye_flowers():
    s = scenes.found('bush', 1)
    ORANGE = ('#f68a2c', '#ffc070', '#c0502a')
    YELLOW = ('#ffd24a', '#fff2a8', '#d08a1c')
    DEEP = ('#e8582a', '#ff9a5a', '#9a2a1c')
    heads = ((14.5, 12.5, 6.0, ORANGE, 6, .3), (30.5, 9.0, 5.8, YELLOW, 7, .1),
             (35.5, 20.5, 5.0, DEEP, 6, .5), (21.5, 21.0, 5.4, YELLOW, 6, 0.0))

    st = Sprite(48, 36, 0, 0, 1)                                                                        # stems gathered into a bunch
    G, GL = '#4f9a3a', '#2f6a2a'
    gx, gy = 25.0, 29.5
    for cx, cy, r, _, _, _ in heads:
        st.line(cx, cy, gx - .5, gy, G)
        st.line(cx + 1, cy, gx + .5, gy, GL)
    for ex in (22.5, 25, 27.5):
        st.line(gx, gy, ex, 35, G)
        st.line(gx + 1, gy, ex + 1, 35, GL)
    st.blob([_oval(18.6, 27, 3.8, 1.5, -30), _oval(31.4, 26.4, 3.8, 1.5, 30)], '#5fae3f', '#9be36c', '#2f7f34')   # leaves
    st.outline(OUT)
    st.img.line(16, 28, 21, 26, col('#2f7f34'))
    st.img.line(29, 26, 34, 28, col('#2f7f34'))
    for y, c in ((29, '#ecd08e'), (30, '#a8844a')):                                                     # the twine band that ties them
        for x in range(20, 32):
            if st.img.get(x, y)[3]:
                st.img.put(x, y, col(c))
    st.onto(s, 0, 0)

    for cx, cy, r, tones, n, rot in heads:
        f = Sprite(48, 36, 0, 0, 1)
        petals = [E(cx, cy, r * .5, r * .5)]
        for k in range(n):
            a = rot + k * 2 * math.pi / n
            petals.append(_oval(cx + r * .52 * math.cos(a), cy + r * .52 * math.sin(a), r * .5, r * .36, math.degrees(a)))
        m = f.blob(petals, *tones)
        for x, y in m:                                                                                  # small notches between petals at the rim
            dx, dy = x + .5 - cx, y + .5 - cy
            d = math.hypot(dx, dy)
            if d < r * .72:
                continue
            ph = ((math.atan2(dy, dx) - rot) / (2 * math.pi / n)) % 1
            if abs(ph - .5) < .5 / d / (2 * math.pi / n) + .02:
                f.img.clear(x, y)
        for k in range(n):                                                                              # creases along the petal seams
            a = rot + (k + .5) * 2 * math.pi / n
            for rr in (r * .42, r * .58, r * .72):
                x, y = int(math.floor(cx + rr * math.cos(a))), int(math.floor(cy + rr * math.sin(a)))
                if (x, y) in m and f.img.get(x, y)[3]:
                    f.img.put(x, y, col(tones[2]))
            a = rot + k * 2 * math.pi / n                                                               # and a lit fleck on each petal
            x, y = int(math.floor(cx + r * .62 * math.cos(a))), int(math.floor(cy + r * .62 * math.sin(a)))
            if (x, y) in m and f.img.get(x, y) == col(tones[0]):
                f.img.put(x, y, col(tones[1]))
        f.blob([E(cx, cy, r * .3, r * .3)], '#7a3a1c', '#b8642a', '#4a2010')                            # seed heart
        f.outline(OUT)
        f.img.put(int(cx), int(cy), col('#ffd24a'))
        f.onto(s, 0, 0)

    for x, y in ((9, 22), (40, 12), (26, 3), (42, 27)):                                                 # a little pollen in the warm air
        s.put(x, y, '#ffe07a')
    sparkle(s, 41, 5, hx('#ffffff'), FIRE['y'])
    return s


def mint():
    s = scenes.found('bush', 2)

    def P(bx, by, deg, L, t, h):
        ca, sa = math.cos(math.radians(deg)), math.sin(math.radians(deg))
        return (bx + ca * t * L - sa * h, by + sa * t * L + ca * h)

    def leaf_pts(bx, by, deg, L, w, teeth=True):
        n = 14
        side = []
        for i in range(n + 1):
            t = i / n
            h = w * math.sin(math.pi * t ** 0.7)
            if teeth and 0 < i < n and i % 2 == 1 and t > .2:
                h += .4                                                  # saw-toothed edge
            side.append((t, h))
        pts = [P(bx, by, deg, L, t, h) for t, h in side]
        pts += [P(bx, by, deg, L, t, -h) for t, h in reversed(side)]
        return pts

    def vein(sp, bx, by, deg, L, w, c, sides=True):
        a, b = P(bx, by, deg, L, .12, 0), P(bx, by, deg, L, .8, 0)
        sp.img.line(round(a[0]), round(a[1]), round(b[0]), round(b[1]), col(c))
        if sides:
            for t in (.3, .55):
                for sg in (-1, 1):
                    a, b = P(bx, by, deg, L, t, 0), P(bx, by, deg, L, t + .18, sg * w * .7)
                    sp.img.line(round(a[0]), round(a[1]), round(b[0]), round(b[1]), col(c))

    st = Sprite(48, 36, 0, 0, 1)
    st.blob(["23,35.5 25,35.5 25,9 23,9"], '#3d9a4a', '#6ccf6a', '#1f6a34')   # square stem
    st.outline(OUT)
    st.onto(s, 0, 0)

    OLD = ('#45b552', '#94e682', '#1f7a44')
    MID = ('#52c45a', '#a2f08e', '#23804a')
    YOUNG = ('#6ad66a', '#c4ffa8', '#2f9a48')
    for bx, by, deg, L, w, tones in ((24, 29.5, 205, 12.5, 3.8, OLD), (24, 29.5, -25, 12.5, 3.8, OLD),
                                     (24, 19.5, 220, 10, 3.2, MID), (24, 19.5, -40, 10, 3.2, MID)):
        sp = Sprite(48, 36, 0, 0, 1)
        sp.blob([leaf_pts(bx, by, deg, L, w)], *tones)
        sp.outline(OUT)
        vein(sp, bx, by, deg, L, w, tones[2])
        sp.onto(s, 0, 0)

    top = [(24, 12, 238, 6.4, 2.2), (24, 12, -58, 6.4, 2.2), (24, 11, -90, 5.0, 1.8)]
    tp = Sprite(48, 36, 0, 0, 1)                                         # the young tuft, one clean shape
    tp.blob([leaf_pts(*lf, teeth=False) for lf in top], *YOUNG)
    tp.outline(OUT)
    for bx, by, deg, L, w in top:
        vein(tp, bx, by, deg, L, w, YOUNG[2], sides=False)
    tp.onto(s, 0, 0)

    for bx, by, deg, L, w, t, h in ((24, 29.5, 205, 12.5, 3.8, .5, -1.9), (24, 29.5, -25, 12.5, 3.8, .62, 1.6),
                                    (24, 19.5, -40, 10, 3.2, .5, -1.5)):              # dewdrops
        x, y = P(bx, by, deg, L, t, h)
        x, y = int(x), int(y)
        s.put(x, y, '#ffffff')
        s.put(x + 1, y, '#bfe8ff')
        s.put(x, y + 1, '#bfe8ff')
        s.put(x + 1, y + 1, '#5aaec4')
    sparkle(s, 36, 7, hx('#ffffff'), hx('#c8ffd8'))
    sparkle(s, 12, 13, hx('#ffffff'), hx('#c8ffd8'))
    return s


def wild_onion():
    s = scenes.found('bush', 3)
    sp = Sprite(48, 36, 0, 0, 1)
    G = ('#6fd04f', '#b8f08a', '#2f7f34')
    SO = ('#6b4a2c', '#8f6a44', '#3e2a1a')
    sp.blob([E(24, 31.6, 6.2, 2.4)], *SO)                                                               # a clump of soil at the roots
    sp.blob(["21.6,14 24,13 19,6 14,0.6 16,6.4",                                                        # green shoots
             "23,13 26,13 26.2,4 24.6,-0.6 23,4",
             "24.4,13.8 26.6,14 31.6,8 36.6,2.4 29.6,6.4"], *G)
    sp.blob(["22,16 26,16 25.6,10.6 22.4,10.6"], '#a8d878', '#e0f4c0', '#6f9e4a')                       # pale neck
    BU = ('#e6c4da', '#fff2f8', '#a46c96')
    bulb = sp.blob(["22.4,14 25.6,14 27.6,16.6 31,18.6 32.8,22 32,25.6 29,28 24,28.8 19,28 16,25.6 15.2,22 17,18.6 20.4,16.6"],
                   *BU, hd=2, ld=2)                                                                     # the bulb
    sp.blob([E(24, 28.4, 2.8, 1.1)], '#c9a26a', '#e6c890', '#8f6e40')                                   # root plate
    sp.outline(OUT)
    STR = col('#b47ca6')
    for pts in (((22.5, 16), (19, 19), (17.6, 23), (19, 27)), ((25.5, 16), (29, 19), (30.4, 23), (29, 27)),
                ((23.2, 17), (21.6, 21), (21.6, 25), (22.4, 28)), ((24.8, 17), (26.4, 21), (26.4, 25), (25.6, 28))):
        for a, b in zip(pts, pts[1:]):                                                                  # papery stripes
            sp.img.line(round(a[0]), round(a[1]), round(b[0]), round(b[1]), STR)
    for x, y in bulb:                                                                                   # purple blush near the neck
        if y <= 17 and sp.img.p[y][x] == col(BU[0]):
            sp.img.p[y][x] = col('#c890b8')
    _lines(sp, ((17, 5, 22, 11), (24, 3, 24, 10), (33, 5, 27, 11)), G[2])                               # shoot ribs
    for x, y in ((18, 20), (19, 19), (18, 21), (19, 18)):
        sp.img.put(x, y, col('#ffffff'))
    ROOT, ROOTL = col('#efe2c8'), col('#b8a888')
    for x0, x1, y1 in ((22, 17, 34), (23, 21, 35), (24, 24, 35), (25, 28, 35), (26, 31, 34)):           # fine hair-roots through the soil
        sp.img.line(x0, 29, x1, y1, ROOT)
        sp.img.put(x1, y1, ROOTL)
    sp.onto(s, 0, 0)
    sparkle(s, 37, 16, hx('#ffffff'), hx('#d8ff8a'))
    s.put(12, 11, '#d8ff8a')
    return s


def thorns():
    s = scenes.found('bush', 4)
    sp = Sprite(48, 36, 0, 0, 1)
    ST = ('#7a3e28', '#a86a42', '#45200f')
    TH = ('#c8743e', '#f0b070', '#7a3218')

    def curve(p0, p1, p2):
        def at(t):
            a, b, c = (1 - t) ** 2, 2 * t * (1 - t), t * t
            return (a * p0[0] + b * p1[0] + c * p2[0], a * p0[1] + b * p1[1] + c * p2[1])

        def frame(t):
            dx = 2 * (1 - t) * (p1[0] - p0[0]) + 2 * t * (p2[0] - p1[0])
            dy = 2 * (1 - t) * (p1[1] - p0[1]) + 2 * t * (p2[1] - p1[1])
            L = math.hypot(dx, dy) or 1
            tg = (dx / L, dy / L)
            return tg, (-tg[1], tg[0])
        return at, frame

    def band(at, frame, wf):
        a, b = [], []
        for i in range(25):
            t = i / 24
            p = at(t)
            _, n = frame(t)
            w = wf(t)
            a.append((p[0] + n[0] * w, p[1] + n[1] * w))
            b.append((p[0] - n[0] * w, p[1] - n[1] * w))
        return a + b[::-1]

    def thorn_list(at, frame, wf, ts, size, bl, first=1):
        polys, tips = [], []
        for i, t in enumerate(ts):
            side = first if i % 2 == 0 else -first
            p = at(t)
            tg, n = frame(t)
            w = wf(t) - .5
            b1 = (p[0] + n[0] * side * w - tg[0] * bl, p[1] + n[1] * side * w - tg[1] * bl)
            b2 = (p[0] + n[0] * side * w + tg[0] * bl, p[1] + n[1] * side * w + tg[1] * bl)
            tip = (p[0] + n[0] * side * (w + size) - tg[0] * .9, p[1] + n[1] * side * (w + size) - tg[1] * .9)
            polys.append([b1, b2, tip])
            tips.append((p[0] + n[0] * side * (w + size - .9) - tg[0] * .8,
                         p[1] + n[1] * side * (w + size - .9) - tg[1] * .8))
        return polys, tips

    mat, mfr = curve((5, 30), (22, 26.5), (43, 6))
    mw = lambda t: 2.4 - 1.1 * t
    bp = mat(.5)
    bat, bfr = curve(bp, (21, 17), (19, 11))
    bw = lambda t: 1.5 - .6 * t

    mth, mtips = thorn_list(mat, mfr, mw, [.12, .21, .3, .39, .6, .69, .78, .87], 4.2, 1.4)
    bth, btips = thorn_list(bat, bfr, bw, [.5, .85], 3.4, 1.2, first=-1)
    sp.blob(mth + bth, *TH)                                                   # sharp, slightly hooked thorns
    sp.blob([band(bat, bfr, bw)], *ST)                                        # a short side shoot
    sp.blob([band(mat, mfr, mw)], *ST, hd=1, ld=2)                            # the bramble stem
    c0 = mat(0)
    sp.blob([E(c0[0], c0[1], 2.2, 2.4)], '#c89a6a', '#e8c49a', '#8a5a36')     # the cut end
    sp.outline(OUT)
    sp.img.put(int(c0[0]), int(c0[1]), col('#7a4a2a'))
    thorn_cols = {col(c) for c in TH}
    for tx, ty in mtips + btips:                                              # pale needle points
        x, y = int(tx), int(ty)
        if sp.img.get(x, y) in thorn_cols:
            sp.img.put(x, y, col('#fff0d0'))
    for t in (.2, .45, .66):                                                  # bark grain
        p = mat(t)
        sp.img.put(int(p[0]), int(p[1]), col(ST[2]))
    sp.onto(s, 0, 0)
    for x, y, k in ((38, 18, 'n'), (30, 4, 'y'), (8, 12, 'r'), (43, 25, 'y'), (14, 5, 'n')):
        s.put(x, y, FIRE[k])
    return s


def cotton():
    s = scenes.found('bush', 0)

    cx, cy = 24.0, 15.0
    pod = Sprite(48, 36, 0, 0, 1)
    POD = ('#6e3f22', '#a0663a', '#3e2212')
    pod.blob(["23,24 25.2,24 26.4,34 24.2,34"], '#6a5a2e', '#8f7a40', '#3f3418')                     # stem
    angles = ((-128, 15.4), (-52, 15.4), (158, 14.6), (22, 14.6))
    shapes = []
    for deg, L in angles:                                                                             # the split pod, its carpels curled back
        ux, uy = math.cos(math.radians(deg)), math.sin(math.radians(deg))
        px_, py_ = -uy, ux
        shapes.append([(cx + ux * 2 + px_ * 4.4, cy + uy * 2 + py_ * 4.4),
                       (cx + ux * 9 + px_ * 4.0, cy + uy * 9 + py_ * 4.0),
                       (cx + ux * L, cy + uy * L),
                       (cx + ux * 9 - px_ * 4.0, cy + uy * 9 - py_ * 4.0),
                       (cx + ux * 2 - px_ * 4.4, cy + uy * 2 - py_ * 4.4)])
    pod.blob(shapes, *POD)
    pod.blob([E(24, 23.6, 8.4, 3.2)], *POD)                                                           # the cup beneath
    pod.blob([_oval(18.8, 26, 3, 1.4, -25), _oval(29.2, 26, 3, 1.4, 25)], '#6f7a34', '#9aa64a', '#454c1e')   # dry calyx leaves
    pod.outline(OUT)
    for deg, L in angles:                                                                             # dark inner groove of each carpel
        ux, uy = math.cos(math.radians(deg)), math.sin(math.radians(deg))
        pod.img.line(round(cx + ux * 8), round(cy + uy * 8), round(cx + ux * (L - 2.5)), round(cy + uy * (L - 2.5)), col('#3e2212'))
    for x in range(18, 31, 3):                                                                        # ribs on the cup
        pod.img.put(x, 25, col('#3e2212'))
    pod.onto(s, 0, 0)

    ct = Sprite(48, 36, 0, 0, 1)
    WH = ('#f2f4fa', '#ffffff', '#b4c0d8')
    CREASE = col('#9aa8c4')
    puffs = (E(18.8, 10.2, 5.4, 4.8), E(29.2, 10.2, 5.4, 4.8), E(24, 8.6, 4.6, 4.2), E(16.4, 16.6, 5, 4.4),
             E(31.6, 16.6, 5, 4.4), E(24, 13.8, 4.8, 4.8), E(24, 19.4, 5.6, 4.2))
    have = set()
    for e in puffs:                                                                                   # locks of lint, back to front
        m = ct.mask([e])
        ct.blob([e], *WH, ld=2)
        for x, y in m:
            for q in ((x - 1, y), (x, y - 1), (x + 1, y), (x, y + 1)):
                if q in have and q not in m:
                    ct.img.p[q[1]][q[0]] = CREASE
        have |= m
    ct.outline(OUT)
    for x, y in ((16, 8), (28, 8), (22, 6), (14, 15), (22, 11), (21, 18), (30, 15)):                 # soft sheen on each lock
        ct.img.put(x, y, col('#ffffff'))
        ct.img.put(x + 1, y, col('#ffffff'))
    for x, y in ((20, 12), (31, 12), (18, 18), (33, 18), (26, 15), (27, 21)):                        # fibrous dimples
        ct.img.put(x, y, col('#d0d8e8'))
    ct.onto(s, 0, 0)

    sparkle(s, 9, 4, hx('#ffffff'), hx('#d8ecff'))
    sparkle(s, 42, 16, hx('#ffffff'), hx('#d8ecff'))
    return s


def moonleaf():
    s = scenes.water(4, 'pond')
    for y in range(36):                                                                                  # the pond at night
        for x in range(48):
            s.p[y][x] = scenes.blend(s.p[y][x], '#0a1430', .62)
    s.disc(7, 5, 3, '#dfe8f6')                                                                           # the moon it drinks from
    s.disc(8, 4, 2.2, '#f4f8ff')
    scenes.halo(s, 26, 17, 18, '#1a2e58')
    scenes.halo(s, 26, 17, 13, '#25427a')
    scenes.halo(s, 26, 17, 8, '#305894')

    ax, ay, bx, by = 12.0, 27.0, 41.0, 7.0
    L = math.hypot(bx - ax, by - ay)
    ux, uy = (bx - ax) / L, (by - ay) / L
    nx, ny = -uy, ux                                                                                     # points down-right

    def bend(t):
        return 1.8 * math.sin(math.pi * max(0.0, min(1.0, t / L)))

    def P(t, w=0.0):
        w = w + bend(t)
        return (ax + ux * t + nx * w, ay + uy * t + ny * w)

    def TW(x, y):
        dx, dy = x + .5 - ax, y + .5 - ay
        t = dx * ux + dy * uy
        return t, dx * nx + dy * ny - bend(t)

    def width(u):
        return 7.6 * math.sin(math.pi * u ** .75) ** .9

    def path(w, c, t0=.5, t1=None):
        t1 = L - 3.5 if t1 is None else t1
        prev = None
        for i in range(25):
            x, y = P(t0 + (t1 - t0) * i / 24, w)
            if prev:
                sp.img.line(round(prev[0]), round(prev[1]), round(x), round(y), hx(c))
            prev = (x, y)

    B, BH, BL = '#a8c4e6', '#e8f4ff', '#6684b4'
    LIT = '#c6dbf2'
    sp = Sprite(48, 36, 0, 0, 1)
    side_a = [P(L * i / 24, width(i / 24)) for i in range(25)]
    side_b = [P(L * i / 24, -width(i / 24)) for i in range(24, -1, -1)]
    m = sp.blob([side_a + side_b], B, BH, BL, hd=1, ld=2)                                                 # the leaf
    for x, y in m:                                                                                       # the half facing the moon is paler
        t, w = TW(x, y)
        if w < -.6 and sp.img.p[y][x] == hx(B):
            sp.img.p[y][x] = hx(LIT)
    sp.img.line(12, 27, 6, 32, hx('#b4ceec'))                                                            # a thin curving stalk
    sp.img.line(12, 28, 6, 33, hx('#5c78a8'))
    sp.img.put(5, 33, hx('#5c78a8'))
    sp.outline(OUT)
    for t in (6, 10.5, 15, 19.5, 24):                                                                    # veins, swept toward the tip
        for sd in (-1, 1):
            a = P(t + .6, sd * .8)
            b = P(t + 4.5, sd * width(min(1, (t + 4.5) / L)) * .72)
            sp.img.line(round(a[0]), round(a[1]), round(b[0]), round(b[1]), hx('#6f8cbc'))
    path(1, '#6f8cbc', 1, L - 5)                                                                         # the midrib's shadowed side
    path(0, '#ffffff')                                                                                   # the glowing midrib
    for t in (5, 13, 21):
        x, y = P(t, -3.4)
        sp.img.put(round(x), round(y), hx('#ffffff'))
    mask = {(x, y) for y in range(36) for x in range(48) if sp.img.p[y][x][3]}
    for x, y in mask:                                                                                    # a soft moonlit rim just outside it
        for q in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
            if q not in mask and (q[0] + q[1]) % 2 == 0:
                s.put(q[0], q[1], '#5c88c8')
    sp.onto(s, 0, 0)

    sparkle(s, 43, 20, hx('#ffffff'), hx('#bfe0ff'))
    sparkle(s, 16, 10, hx('#ffffff'), hx('#bfe0ff'))
    sparkle(s, 34, 30, hx('#ffffff'), hx('#9fc8f0'))
    for x, y in ((22, 5), (44, 11), (6, 21), (27, 33), (38, 3)):                                         # motes of moonlight
        s.put(x, y, '#cfe4ff')
    return s


def rare_petals():
    s = scenes.found('bush', 2)

    PINK = ('#f7a8c4', '#ffd6e6', '#d0708f', '#e47c9e')
    DEEP = ('#f08ab0', '#ffc4da', '#b8507a', '#d0608a')
    LIGHT = ('#fbd0e0', '#fff0f6', '#d896b2', '#f0a6c2')
    WHITE = ('#fbeef4', '#ffffff', '#ccaabf', '#f4c0d6')

    SHAPE = ((-1, 0), (-.72, .3), (-.35, .62), (.15, .9), (.55, .95), (.86, .72), (1.0, .36), (.95, .12),
             (.7, 0), (.95, -.12), (1.0, -.36), (.86, -.72), (.55, -.95), (.15, -.9), (-.35, -.62), (-.72, -.3))

    def petal_pts(cx, cy, L, W, deg):
        ca, sa = math.cos(math.radians(deg)), math.sin(math.radians(deg))
        return [(cx + u * L * ca - v * W * sa, cy + u * L * sa + v * W * ca) for u, v in SHAPE]

    petals = ((13, 10, 7.4, 4.8, -30, PINK), (34, 9, 7.0, 4.6, 18, WHITE), (23, 21, 8.0, 5.2, -12, DEEP),
              (39, 26, 6.6, 4.4, 58, LIGHT), (9, 26, 6.4, 4.2, -64, PINK))
    for cx, cy, L, W, deg, (B, HI, LO, BL) in petals:
        sp = Sprite(48, 36, 0, 0, 1)
        m = sp.blob([petal_pts(cx, cy, L, W, deg)], B, HI, LO, hd=1)
        ca, sa = math.cos(math.radians(deg)), math.sin(math.radians(deg))
        for x, y in m:                                         # a solid blush at the base, where it joined the flower
            u = (x + .5 - cx) * ca + (y + .5 - cy) * sa
            if u < -.45 * L and sp.img.p[y][x] == hx(B):
                sp.img.p[y][x] = hx(BL)
        sp.outline(OUT)
        for k in (-.5, -.3, -.1, .1, .3):                      # a faint fold down the middle
            x, y = int(cx + L * k * ca), int(cy + L * k * sa)
            if sp.img.get(x, y) in (hx(B), hx(BL)):
                sp.img.put(x, y, hx(BL) if k > -.4 else hx(LO))
        gx, gy = cx + L * .3 * ca + W * .45 * sa, cy + L * .3 * sa - W * .45 * ca
        sp.img.put(int(gx), int(gy), hx('#ffffff'))            # a glint
        sp.onto(s, 0, 0)

    for x, y in ((24, 4), (44, 17), (4, 17), (30, 32)):
        sparkle(s, x, y, hx('#ffffff'), hx('#ffd6e6'))
    for x, y in ((22, 13), (6, 3), (46, 33), (29, 3), (17, 33)):
        s.put(x, y, '#fff0f6')
    return s


def nectar():
    s = scenes.found('bush', 3)
    keep = s.copy()
    s.disc(21, 32.6, 10, '#120a12', ry=1.6)                                                              # a solid shadow at its foot
    s.disc(36.5, 32.4, 4, '#120a12', ry=1.0)

    sp = Sprite(48, 36, 0, 0, 1)
    GL = ('#d8b0b8', '#fff4f0', '#8a5a6a')
    # the flower beside it
    sp.blob(["36.2,19 37.6,19 36.8,32 35.4,32"], '#4fae3f', '#9be36c', '#2a742c')                       # stem
    sp.blob(["36.4,27 39,24 42.6,24 40.2,27.4"], '#4fae3f', '#9be36c', '#2a742c')                        # leaves
    sp.blob(["35.6,29 33,26.6 32,27.4 34,29.6"], '#4fae3f', '#9be36c', '#2a742c')
    fc = (37.0, 15.5)
    petals = []
    for k in range(5):
        a = math.radians(-90 + 72 * k)
        petals.append(E(fc[0] + 3.4 * math.cos(a), fc[1] + 3.4 * math.sin(a), 2.3, 2.3))
    sp.blob(petals, '#e8487a', '#ff9ac0', '#a02050')
    sp.blob([E(fc[0], fc[1], 1.7, 1.7)], '#ffd24a', '#fff2a8', '#c8861e')                               # its golden heart

    # the vial
    sp.blob(["17.6,2 22.4,2 22,7 18,7"], '#a8703f', '#d89a5a', '#6a3c1e')                               # cork
    sp.blob([E(20, 23.4, 9, 8.6), "17,8 23,8 23,17 17,17"], *GL)                                         # glass
    sp.blob(["15.6,6.6 24.4,6.6 24.4,9 15.6,9"], *GL)                                                    # lip
    inner = sp.mask([E(20, 23.4, 7.4, 7.0), "18.4,9 21.6,9 21.6,17.4 18.4,17.4"])
    nect = {(x, y) for x, y in inner if y >= 19}
    for x, y in inner - nect:                                                                            # the empty glass above
        sp.img.p[y][x] = col('#4a2038')
    for x, y in nect:                                                                                    # golden nectar, glowing within
        d = math.hypot(x + .5 - 20, y + .5 - 25.5)
        if (x, y - 1) not in nect:
            c = '#fff2a8'
        elif d < 2.4:
            c = '#fff6c8'
        elif d < 4.2 and (x + y) % 2 == 0:
            c = '#ffe07a'
        elif (x + 1, y + 1) not in nect or (x, y + 2) not in nect:
            c = '#d07a1a'
        elif (x - 1, y - 1) not in nect or (x - 1, y) not in nect:
            c = '#ffd860'
        else:
            c = '#ffb830'
        sp.img.p[y][x] = col(c)
    sp.outline(OUT)
    pink = {col('#e8487a'), col('#ff9ac0'), col('#a02050')}
    for k in range(5):                                                                                   # seams parting the petals
        a = math.radians(-90 + 72 * k + 36)
        for r in (2.2, 3.0, 3.8, 4.6):
            x, y = int(fc[0] + r * math.cos(a)), int(fc[1] + r * math.sin(a))
            if sp.img.get(x, y) in pink:
                sp.img.put(x, y, col('#7a1840'))
    for x, y in ((12, 20), (12, 21), (12, 22), (13, 18), (17, 10), (17, 11), (17, 12), (17, 13), (16, 7)):   # shine on the glass
        sp.img.put(x, y, col('#ffffff'))
    for x, y in ((23, 27), (24, 23), (16, 25)):                                                          # tiny bubbles
        sp.img.put(x, y, col('#fff6c8'))
    for x, y in ((19, 3), (18, 5), (21, 4)):                                                             # cork grain
        sp.img.put(x, y, col('#6a3c1e'))
    sp.img.line(37, 26, 40, 25, col('#2a742c'))                                                          # leaf veins
    sp.img.line(35, 28, 33, 27, col('#2a742c'))
    sp.img.put(36, 15, col('#ffffff'))
    sp.onto(s, 0, 0)

    sparkle(s, 9, 9, hx('#ffffff'), hx('#ffd24a'))
    sparkle(s, 30, 5, hx('#ffffff'), hx('#ffd24a'))
    for x, y, k in ((7, 17, 'y'), (31, 22, 'n'), (12, 4, 'n'), (44, 9, 'y')):
        s.put(x, y, FIRE[k])
    dx, dy = int(fc[0] + 3.4 * math.cos(math.radians(54))), int(fc[1] + 3.4 * math.sin(math.radians(54)))
    s.put(dx, dy, '#ffd24a')                                                                             # a bead of nectar on a petal
    s.put(dx, dy - 1, '#fff2a8')
    return s


def nightshade():
    s = scenes.found('bush', 4)
    sp = Sprite(48, 36, 0, 0, 1)
    ST = ('#3a5a32', '#5f8a48', '#1f3a1c')
    LF = ('#2f5a34', '#5a8a4a', '#173020')
    PU = ('#8a42b4', '#c48ae8', '#4e1a76')
    sp.blob([_oval(12.5, 23.5, 5.8, 2.8, 30)], *LF)                                                   # leaves
    sp.blob([_oval(33.5, 15.5, 6.4, 3.0, 22)], *LF)
    sp.blob([_oval(26.5, 7.0, 4.6, 2.3, 35)], *LF)
    for pts in ("11,35 15,28 20,22 25,16 30,11 35,8", "19,23 15,18 12,15"):                           # the stem and a side branch
        p = _pts(pts)
        for a, b in zip(p, p[1:]):
            for dx in (0, 1):
                sp.img.line(a[0] + dx, a[1], b[0] + dx, b[1], col(ST[0]))
    for x0, y0, x1, y1 in ((24, 17, 20, 23), (24, 17, 26, 21), (25, 17, 23, 27), (26, 16, 29, 26)):    # stalks the berries hang by
        sp.img.line(x0, y0, x1, y1, col(ST[1]))
    sp.blob([_star(36.5, 6.5, 5, 5.0, 2.8, -math.pi / 2)], *PU)                                       # purple star flowers, fuller petals
    sp.blob([_star(11.5, 12.5, 5, 4.4, 2.5, -math.pi / 2 + .3)], *PU)
    sp.outline(OUT)
    _lines(sp, ((8, 21, 16, 25), (29, 14, 38, 17), (23, 5, 29, 9)), LF[2])                            # midribs
    for x, y in ((36, 6), (11, 12)):                                                                   # yellow cones at their hearts
        sp.img.put(x, y, FIRE['y'])
        sp.img.put(x, y + 1, FIRE['n'])
    sp.onto(s, 0, 0)
    for bx, by, r in ((20.5, 25.8, 2.6), (26.6, 23.6, 2.6), (23.6, 30.4, 2.7), (29.8, 29.2, 2.6)):     # glossy black berries
        b = Sprite(48, 36, 0, 0, 1)
        b.blob([E(bx, by, r, r)], '#1c1424', '#3e3452', '#08050c')
        b.outline(OUT)
        b.img.put(int(bx) - 1, int(by) - 1, col('#ffffff'))
        b.img.put(int(bx), int(by) - 1, col('#b8a8d8'))
        b.img.put(int(bx) - 1, int(by), col('#6a5a8a'))
        top = int(by - r)                                                                              # a green calyx where it hangs
        for dx in (-1, 0, 1):
            b.img.put(int(bx) + dx, top, col(ST[1] if dx == 0 else ST[0]))
        b.onto(s, 0, 0)
    for x, y in ((42, 13), (5, 5), (43, 26), (16, 32), (30, 1)):                                       # a faint poisonous shimmer
        s.put(x, y, '#c07ae0')
    sparkle(s, 41, 20, hx('#e8c8ff'), hx('#8a4ab0'))
    return s


def ancient_seed():
    s = scenes.earth(7, light=(24, 18, 15, '#355e34'))
    scenes.halo(s, 24, 18, 10, '#447a3e')
    scenes.shadow(s, 24, 31, 11, '#2a1d14')
    sp = Sprite(48, 36, 0, 0, 1)
    SH = ('#8c7c64', '#bcac8e', '#56483a')
    L = ('#7fd85a', '#c8ff8a', '#3f9a3a')
    body = "25,6.4 28,8.8 31.6,13 33.6,18.4 33.4,24 31,28.6 27,31 22,31 17.8,28.8 15.2,24.6 15,19 16.8,13.6 19.6,9.8 22.6,7.6"
    m = sp.blob([body], *SH, hd=2, ld=2)                                                     # the stony shell
    for x, y in m:                                                                           # weathered pits
        if (x * 7 + y * 13) % 23 == 0 and sp.img.p[y][x] == hx(SH[0]):
            sp.img.p[y][x] = hx('#6e604c')
    sp.blob(["24.2,7.6 25.8,7.6 25.8,3 24.4,3"], *L)                                         # a sprout waking at the tip
    sp.blob(["24.8,4.2 22.4,1.6 19.4,1.8 20.6,4 23.8,5"], *L)
    sp.blob(["25.4,3.6 27.8,1 31.2,1.2 30,3.6 26.4,4.6"], *L)
    sp.outline(OUT)
    sp.img.line(21, 3, 24, 4, hx(L[2]))                                                      # leaf veins
    sp.img.line(27, 3, 30, 2, hx(L[2]))
    sp.img.line(24, 21, 24, 29, hx('#4e4232'))                                               # the seam on its lower half
    sp.img.line(23, 22, 23, 29, hx(SH[1]))
    tmp = Sprite(48, 36, 0, 0, 1)
    for x0, y0, x1, y1 in ((25, 8, 24, 12), (24, 12, 25, 16), (25, 16, 24, 21),             # the crack along the seam
                           (24, 12, 20, 14), (20, 14, 18, 18),
                           (25, 16, 29, 18), (29, 18, 31, 22),
                           (24, 21, 20, 25)):
        tmp.img.line(x0, y0, x1, y1, hx('#ffffff'))
    hot = {(x, y) for x, y in m if tmp.img.p[y][x][3]}
    for x, y in hot:                                                                         # the light spills onto the stone
        for q in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
            if q in m and q not in hot:
                sp.img.p[q[1]][q[0]] = hx('#829a62')
    for x, y in hot:
        sp.img.p[y][x] = hx('#a8f060')
    for x, y in ((24, 12), (25, 16), (29, 18)):                                              # brightest where the cracks meet
        sp.img.p[y][x] = hx('#f0ffc0')
    for x, y in ((19, 11), (18, 12), (17, 15), (17, 16)):                                    # old polish on the lit side
        if (x, y) in m:
            sp.img.p[y][x] = hx('#e0d6bc')
    sp.onto(s, 0, 0)
    for x, y in ((10, 9), (8, 20), (40, 22), (13, 4), (39, 6)):                              # motes of green light
        s.put(x, y, '#c8ff8a')
    sparkle(s, 38, 14, hx('#ffffff'), hx('#a8f060'))
    sparkle(s, 10, 14, hx('#ffffff'), hx('#a8f060'))
    return s


def fairy_dust():
    s = scenes.air(7, 'dusk')
    for y in range(36):                                                                                  # deepen the dusk to twilight
        for x in range(48):
            s.p[y][x] = scenes.blend(s.p[y][x], '#140f30', .45)
    scenes.halo(s, 30, 21, 16, '#2a2150')
    scenes.halo(s, 30, 21, 10, '#382c66')
    scenes.halo(s, 29, 22, 6, '#46387a')
    s.rect(0, 32, 47, 35, '#33285a')
    scenes.cloud(s, 24, 32, 22, top='#4a3a72', under='#33285a')

    PAST = ('#ffc4e4', '#c4f0ff', '#d8c8ff', '#fff2a8', '#c8ffd8', '#ffffff')
    r = scenes.lcg(321)
    U, N = (.92, -.38), (.38, .92)

    def P(t, w, o=(14.5, 24.5)):
        return (o[0] + U[0] * t + N[0] * w, o[1] + U[1] * t + N[1] * w)

    # ------------------------------------------------------------ the pouch, tipped on its side
    sp = Sprite(48, 36, 0, 0, 1)
    CL = ('#3f9aa8', '#7fd4d8', '#22606e')
    FR = ('#5ab8c2', '#b4f0f0', '#2c7482')
    GD = ('#ffd24a', '#fff2a8', '#c8861e')
    sp.blob([_oval(14.5, 24.5, 8, 7, -22), [P(2, -6.4), P(8, -2.6), P(8, 2.6), P(2, 6.6)]], *CL, hd=2, ld=2)   # pear-shaped sack
    sp.blob([[P(7.4, -2.6), P(10, -2.2), P(10, 2.2), P(7.4, 2.6)]], *CL)                                 # gathered neck
    sp.blob([[P(9.4, -2.6), P(11.8, -6), P(14, -4), P(13.4, -1.4), P(14, 1.4), P(13.4, 4), P(11.8, 6), P(9.4, 2.6)]], *FR)   # wide frilled mouth
    mo = P(12.6, 0)
    op = sp.blob([_oval(mo[0], mo[1], 4.4, 1.9, 67.6)], '#fff0fa', '#ffffff', '#d8c0ec')                 # glowing dust inside
    l1, l2 = P(6.2, -4.2), P(9, -4.4)
    sp.blob([E(l1[0], l1[1], 1.4, 1.3), E(l2[0], l2[1], 1.4, 1.3)], *GD)                                 # a little gold bow
    sp.outline(OUT)
    for x, y in op:
        if sp.img.p[y][x] == hx('#fff0fa') and next(r) < .45:
            sp.img.p[y][x] = hx(PAST[int(next(r) * 5)])
    a, b = P(8.6, -2.9), P(8.6, 2.9)                                                                     # the drawstring
    sp.img.line(round(a[0]), round(a[1]), round(b[0]), round(b[1]), hx(GD[0]))
    k = P(7.6, -3.4)
    sp.img.put(round(k[0]), round(k[1]), hx(GD[2]))
    for q in (l1, l2):
        sp.img.put(int(q[0]), int(q[1]), hx(GD[2]))
    for a, b in ((P(6.4, -1.6), P(-3, -4.2)), (P(6.4, 1.6), P(-2, 4.6)), (P(5.8, 0), P(-4, .2))):       # folds of the cloth
        sp.img.line(round(a[0]), round(a[1]), round(b[0]), round(b[1]), hx(CL[2]))
    c = P(.5, -1)                                                                                        # an embroidered star
    sparkle(sp.img, round(c[0]), round(c[1]), hx('#fff6c8'), hx('#ffd24a'))
    for x, y in ((9, 20), (10, 19), (8, 22)):                                                            # sheen on the cloth
        sp.img.put(x, y, hx('#a8ecee'))
    sp.onto(s, 0, 0)

    # ------------------------------------------------------------ the heap it spills into
    hp = Sprite(48, 36, 0, 0, 1)
    m = hp.blob(["28,32.6 30.4,29.6 33.6,27.6 37.4,27 41,28.2 43.6,30.6 44.8,32.6"], '#e8d8ff', '#ffffff', '#a898d0')
    for x, y in m:
        if hp.img.p[y][x] == hx('#e8d8ff'):
            hp.img.p[y][x] = hx(PAST[int(next(r) * 5)])
    hp.outline(OUT)
    hp.onto(s, 0, 0)

    # ------------------------------------------------------------ the glittering stream
    sx, sy = mo[0] + 1.2, mo[1] - .4
    d = Sprite(48, 36, 0, 0, 1)
    for i in range(140):
        t = i / 139
        x = sx + (37 - sx) * t
        y = sy - 3 * t + (26.6 - sy + 3) * t * t
        w = .7 + 1.7 * t
        d.img.put(int(x + (next(r) * 2 - 1) * w), int(y + (next(r) * 2 - 1) * w), hx(PAST[int(next(r) * 6)]))
    d.onto(s, 0, 0)
    for t, ck in ((.35, '#ffc4e4'), (.75, '#c4f0ff')):
        x = sx + (37 - sx) * t
        y = sy - 3 * t + (26.6 - sy + 3) * t * t
        sparkle(s, int(x) + 1, int(y) - 1, hx('#ffffff'), hx(ck))
    for x, y, ck in ((33, 8, '#ffc4e4'), (41, 14, '#c4f0ff'), (8, 8, '#d8c8ff'), (44, 23, '#fff2a8'),
                     (21, 6, '#c8ffd8'), (4, 15, '#ffc4e4'), (28, 12, '#fff2a8')):                      # dust drifting on the air
        sparkle(s, x, y, hx('#ffffff'), hx(ck))
    for x, y, ck in ((37, 10, '#fff2a8'), (29, 4, '#c4f0ff'), (46, 17, '#ffc4e4'), (14, 4, '#d8c8ff'),
                     (40, 20, '#c8ffd8'), (25, 9, '#ffffff'), (46, 8, '#d8c8ff'), (33, 17, '#ffffff')):
        s.put(x, y, ck)
    return s


def seaweed():
    s = scenes.found('water', 2)
    s.disc(24, 28.5, 22, '#cdb57c', ry=6)                                                               # sand darkened by the dripping water
    s.disc(24, 29, 17, '#bfa66c', ry=4)
    GR = ('#56682a', '#8a9c44', '#2f3c18')                                                              # green-brown
    BR = ('#6a5826', '#9a8440', '#3c3016')                                                              # olive-brown
    DK = ('#4a5222', '#6f7a34', '#28301a')
    BL = ('#a8984a', '#e0d07a', '#6a5a24')                                                              # bladders

    def path(pts, n):
        L = [0.0]
        for a, b in zip(pts, pts[1:]):
            L.append(L[-1] + math.hypot(b[0] - a[0], b[1] - a[1]))
        out = []
        for i in range(n + 1):
            d = L[-1] * i / n
            k = max(j for j in range(len(pts) - 1) if L[j] <= d + 1e-9) if d < L[-1] else len(pts) - 2
            a, b = pts[k], pts[k + 1]
            u = (d - L[k]) / ((L[k + 1] - L[k]) or 1)
            out.append((a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, (b[0] - a[0]) / ((L[k + 1] - L[k]) or 1), (b[1] - a[1]) / ((L[k + 1] - L[k]) or 1)))
        return out

    def ribbon(pts, w0, w1, wob=.6, ph=0.0):
        sm = path(pts, 40)
        left, right = [], []
        for i, (x, y, tx, ty) in enumerate(sm):
            t = i / 40
            w = w0 + (w1 - w0) * t
            wl = w + wob * math.sin(t * 15 + ph) * (1 - .6 * t)
            wr = w + wob * math.sin(t * 15 + ph + 2.1) * (1 - .6 * t)
            left.append((x - ty * wl, y + tx * wl))
            right.append((x + ty * wr, y - tx * wr))
        return left + right[::-1], sm

    def strand(pts, w0, w1, tones, ph=0.0, bladders=()):
        sp = Sprite(48, 36, 0, 0, 1)
        poly_, sm = ribbon(pts, w0, w1, ph=ph)
        sp.blob([poly_], *tones)
        for t in bladders:
            x, y = sm[int(t * 40)][:2]
            sp.blob([E(x, y, 1.4, 1.2)], *BL)
        sp.outline(OUT)
        for i in range(4, 34, 3):                                                                       # the midrib, broken
            x, y = sm[i][:2]
            if sp.img.get(int(x), int(y)) in (col(tones[0]), col(tones[1])):
                sp.img.put(int(x), int(y), col(tones[2]))
        sp.onto(s, 0, 0)

    # back strands, sprawled out over the sand
    strand([(23, 24), (17, 21), (11, 21), (7, 24)], 2.6, .5, DK, 0.5, (.55,))
    strand([(25, 24), (31, 20), (37, 19), (41, 22)], 2.6, .5, DK, 1.7, (.5,))
    strand([(24, 25), (16, 25), (9, 27), (3, 30)], 3.0, .6, BR, 0.0, (.7,))
    strand([(25, 25), (33, 24), (40, 26), (45, 30)], 3.0, .6, BR, 2.4, (.45, .8))
    # the knot in the middle
    k = Sprite(48, 36, 0, 0, 1)
    k.blob([E(24, 25.6, 7.4, 4.4), E(20.6, 24, 3.4, 3), E(27.6, 24.4, 3.6, 3)], *GR, hd=2, ld=2)
    k.blob([E(25.6, 23, 1.4, 1.2), E(21, 26.4, 1.3, 1.1)], *BL)
    k.outline(OUT)
    _lines(k, ((19, 26, 23, 24), (25, 25, 29, 27), (22, 28, 27, 28)), GR[2])
    k.onto(s, 0, 0)
    # front strands flopped over toward us
    strand([(22, 27), (16, 30), (11, 32), (6, 32)], 2.6, .5, GR, 1.0, (.6,))
    strand([(26, 27), (32, 30), (38, 32), (43, 33)], 2.6, .5, GR, 3.0, ())
    strand([(24, 27), (23, 31), (25, 34)], 2.2, .8, BR, 0.3, ())
    for x, y in ((20, 22), (27, 22), (14, 23), (33, 22), (11, 30), (36, 30), (24, 25), (8, 26), (40, 25)):   # wet glints
        if s.get(x, y) != col(OUT):
            s.put(x, y, '#eafff0')
    for x, y in ((5, 34), (44, 34), (14, 35), (34, 35)):                                                 # drips on the sand
        s.put(x, y, '#e8f4f0')
    return s


def reed():
    s = scenes.found('water', 3)
    scenes.shadow(s, 24, 34, 10, '#a9c2e2')
    sp = Sprite(48, 36, 0, 0, 1)
    G = ('#5a9a3a', '#8fcf5a', '#2f6a24')
    L = ('#6fb84a', '#a6e07a', '#3a7a2a')
    BR = ('#7a4a2a', '#a8703f', '#4a2c18')
    CORD = ('#b08a52', '#d8b67a', '#6e5030')

    def bez(p0, p1, p2, t):
        a, b, c = (1 - t) ** 2, 2 * (1 - t) * t, t * t
        return (a * p0[0] + b * p1[0] + c * p2[0], a * p0[1] + b * p1[1] + c * p2[1])

    def tang(p0, p1, p2, t):
        dx = 2 * (1 - t) * (p1[0] - p0[0]) + 2 * t * (p2[0] - p1[0])
        dy = 2 * (1 - t) * (p1[1] - p0[1]) + 2 * t * (p2[1] - p1[1])
        l = math.hypot(dx, dy) or 1
        return dx / l, dy / l

    def strip(p0, p1, p2, w0, w1, n=16):
        left, right = [], []
        for i in range(n + 1):
            t = i / n
            x, y = bez(p0, p1, p2, t)
            tx, ty = tang(p0, p1, p2, t)
            w = w0 + (w1 - w0) * t
            left.append((x - ty * w, y + tx * w))
            right.append((x + ty * w, y - tx * w))
        return left + right[::-1]

    # long leaves arching out and drooping, behind the stems
    sp.blob([strip((21, 28), (12, 15), (4, 22), 1.4, 0.15)], *L)
    sp.blob([strip((28, 28), (38, 16), (45, 23), 1.3, 0.15)], *L)

    stems = (((19.5, 33), (19, 22), (12, 15)),
             ((22.5, 33), (23, 21), (20, 12)),
             ((25.5, 33), (26.5, 21), (29, 12)),
             ((28.5, 33), (30.5, 24), (37, 16)))
    sm = sp.blob([strip(a, b, c, 1.0, 0.85) for a, b, c in stems], *G)

    xs = [x for x, y in sm if y in (24, 25)]                            # the cord that ties the bundle
    x0, x1 = min(xs), max(xs) + 1
    sp.blob([f"{x0},24 {x1},24 {x1},26 {x0},26"], *CORD)

    heads = []
    for p0, p1, p2 in stems:
        tx, ty = tang(p0, p1, p2, 1.0)
        cx, cy = p2[0] + tx * 4.2, p2[1] + ty * 4.2
        deg = math.degrees(math.atan2(ty, tx))
        heads.append((cx, cy, tx, ty, deg))
    sp.blob([_oval(cx, cy, 4.6, 1.9, deg) for cx, cy, tx, ty, deg in heads], *BR)
    for cx, cy, tx, ty, deg in heads:                                   # the thin spike above each head
        sp.line(cx + tx * 4.6, cy + ty * 4.6, cx + tx * 6.8, cy + ty * 6.8, '#6a5a34')
    sp.outline(OUT)

    for x in range(x0 + 1, x1, 3):                                      # turns of the cord
        sp.img.put(x, 24, col(CORD[2]))
        sp.img.put(x + 1, 25, col(CORD[2]))
    for cx, cy, tx, ty, deg in heads:                                   # a soft sheen on the velvet heads
        sp.img.put(int(cx - ty * 0.8 - tx), int(cy + tx * 0.8 - ty), col('#c08a52'))
    for x in range(48):                                                 # pale cut ends at the foot
        if sp.img.p[32][x][3] and sp.img.p[32][x] != col(OUT) and sp.img.p[33][x] == col(OUT):
            sp.img.put(x, 32, col('#cfe6a0'))
    sp.onto(s, 0, 0)
    return s


def snail_shell():
    s = scenes.found('water', 4)
    s.disc(24, 31.6, 20, '#3f7239', ry=3.2)                                                              # moss it lies on
    s.disc(23, 30.8, 15, '#5a9a44', ry=1.7)
    s.dots(((5, 31), (10, 33), (17, 34), (37, 33), (42, 31), (29, 34)), '#7fbf5a')
    scenes.shadow(s, 25, 31, 12, '#2f5a31')

    sp = Sprite(48, 36, 0, 0, 1)
    cx, cy, R = 21.0, 17.2, 11.0
    CR = ('#ecd6a8', '#fff2d0', '#b89a6a')
    BR = ('#8a5530', '#b07440', '#5a3418')
    body = [E(cx, cy, R, R * .97), "24,25 31,20.5 35.6,24 33,29.4 26,29"]
    m = sp.blob(body, CR[0])                                                                             # the coiled whorl
    k = math.log(2.3) / (2 * math.pi)                                                                    # each turn 2.3x wider
    ap = .75
    phase = -(math.log(R) / (2 * math.pi * k) - ap / (2 * math.pi))
    for x, y in m:
        dx, dy = x + .5 - cx, y + .5 - cy
        r = max(.4, math.hypot(dx, dy))
        a = math.atan2(dy, dx)
        f = (math.log(r) / (2 * math.pi * k) - a / (2 * math.pi) + phase) % 1
        light = (-dx - dy) / (R * 1.414)
        t = 1 if light > .45 else 2 if light < -.35 else 0
        if (x - 1, y - 1) not in m:
            t = 1
        elif (x + 1, y + 1) not in m:
            t = 2
        if f < .12:
            c = '#3a2414'                                                                                # the seam between turns
        elif .42 < f < .7:
            c = BR[t]                                                                                    # a brown band
        else:
            c = CR[t]
        if r < 1.5:
            c = '#5a3418'                                                                                # the apex
        sp.img.p[y][x] = hx(c)
    sp.blob([_oval(30.4, 25.4, 5.2, 3.9, -25)], '#f4e4c0', '#fff8e4', '#c4a676')                         # the flared lip
    sp.blob([_oval(30.9, 25.8, 3.4, 2.4, -25)], '#2a1810', None, '#1a0e08')                              # empty inside
    sp.outline(OUT)
    for x, y in ((14, 10), (15, 9), (13, 12), (16, 8)):                                                  # a glossy glint
        sp.img.put(x, y, hx('#fff8e8'))
    sp.img.put(27, 22, hx('#fffaf0'))
    sp.onto(s, 0, 0)
    return s


def river_mud():
    s = scenes.found('water', 0)
    scenes.ell(s, 25, 32.4, 22, 2.8, '#3a3a2c')                                                          # a puddle of muddy water round its foot
    scenes.ell(s, 25, 32.8, 19, 1.6, '#48503e')
    for x0, y0, n in ((5, 32, 1), (42, 32, 1), (12, 34, 2), (35, 34, 2), (24, 35, 1)):
        s.rect(x0, y0, x0 + n, y0, '#8fae86')
    M, MH, ML = '#3a2a1f', '#5a4230', '#1f150f'
    blobs = [E(24, 27.4, 17.4, 5.2), E(17.6, 22.6, 7.4, 5.2), E(29, 20.4, 7.6, 5.8), E(36.4, 25, 6.2, 4.6), E(11, 26.4, 5.4, 4)]
    sp = Sprite(48, 36, 0, 0, 1)
    m = sp.blob(blobs, M, MH, ML, hd=2, ld=2)                                                            # soft slumped dollops of mud
    sp.outline(OUT)
    for cx, cy, rx, ry in ((17.6, 22.6, 7.4, 5.2), (11, 26.4, 5.4, 4), (36.4, 25, 6.2, 4.6)):             # creases where a dollop sags over the one below
        for a in range(25, 156, 6):
            x = int(cx + rx * .92 * math.cos(math.radians(a)))
            y = int(cy + ry * .92 * math.sin(math.radians(a)))
            if (x, y) in m and (x, y + 1) in m:
                sp.img.put(x, y, col(ML))
                sp.img.put(x, y - 1, col('#4a3628'))
    for x, y in ((21, 30), (27, 30), (16, 31)):
        sp.img.put(x, y, col(ML))                                                                        # a few wet pits
    for pts, c in ((((24, 17), (25, 16), (26, 16), (27, 16), (28, 16)), '#8fa2a8'),
                   (((13, 20), (14, 19), (15, 19), (16, 19)), '#8fa2a8'),
                   (((34, 22), (35, 21), (36, 21)), '#8fa2a8'),
                   (((8, 25), (9, 24)), '#8fa2a8'),
                   (((19, 27), (20, 27)), '#7a8a8e'),
                   (((26, 16), (14, 19), (35, 21)), '#f2fbff')):                                         # the wet sheen on each crown
        for x, y in pts:
            sp.img.put(x, y, col(c))
    sp.onto(s, 0, 0)
    pb = Sprite(48, 36, 0, 0, 1)
    pb.blob([_oval(31.4, 23.4, 3.6, 2.6, -15)], '#a19da8', '#cbc7d1', '#66616f', hd=2)                  # the pebble stuck in it
    pb.outline(OUT)
    pb.img.put(29, 22, col('#ffffff'))
    pb.onto(s, 0, 0)
    lip = Sprite(48, 36, 0, 0, 1)
    lip.blob([E(31.4, 27.2, 5.2, 2.0)], M, '#4a3628', ML)                                                # mud slumped over its lower half
    lip.img.put(29, 26, col('#8fa2a8'))
    lip.img.put(30, 26, col('#8fa2a8'))
    lip.onto(s, 0, 0)
    return s


def sea_glass():
    s = scenes.found('water', 1)

    def smooth(pts, n=1):
        for _ in range(n):
            out = []
            for i in range(len(pts)):
                (ax, ay), (bx, by) = pts[i], pts[(i + 1) % len(pts)]
                out += [(.75 * ax + .25 * bx, .75 * ay + .25 * by), (.25 * ax + .75 * bx, .25 * ay + .75 * by)]
            pts = out
        return pts

    near = ((1, 0), (-1, 0), (0, 1), (0, -1))
    GLASS = (                                                                                          # corners, (rim, base, core, shade), glint
        ("17.6,8.6 27,5.4 33.4,9.6 28.4,16.6 19.4,15.8", ('#f6fafc', '#dde6ec', '#c0ccd8', '#94a4b4'), ((21, 10), (24, 9))),
        ("6.6,21.6 15,15.6 25.6,18.6 24,27.6 12.6,29.8 7.4,27", ('#d4f6de', '#9edcb4', '#66b88a', '#468e68'), ((11, 21), (14, 19))),
        ("25.4,20.6 36,15.6 42.4,21 37.4,29.6 26,27.6", ('#d8f6fc', '#96dcee', '#5cb8d8', '#3e88ae'), ((29, 21), (32, 19))),
    )
    for corners, (RIM, BASE, CORE, SHADE), (g0, g1) in GLASS:
        sp = Sprite(48, 36, 0, 0, 1)
        m = sp.mask([smooth(_pts(corners))])
        edge = {p for p in m if any((p[0] + dx, p[1] + dy) not in m for dx, dy in near)}
        m2 = m - edge
        mid = {p for p in m2 if any((p[0] + dx, p[1] + dy) not in m2 for dx, dy in near)}
        for x, y in m:
            if (x, y) in edge:
                c = SHADE if ((x + 1, y + 1) not in m and (x - 1, y - 1) in m) else RIM                # frosted rim, darker underside
            elif (x, y) in mid:
                c = SHADE if (x + 1, y + 1) not in m2 and (x - 1, y - 1) in m2 else BASE
            else:
                h = (x * 7919 + y * 104729 + x * y * 31) % 13
                c = BASE if h < 2 else RIM if h == 2 else CORE                                          # the deep middle, frosted at random
            sp.img.p[y][x] = col(c)
        sp.outline(OUT)
        for x, y in ((g0[0], g0[1]), (g0[0] + 1, g0[1]), (g1[0] - 1, g1[1]), (g1[0], g1[1])):          # a glint streak
            if (x, y) in m2:
                sp.img.p[y][x] = col('#ffffff')
        sp.onto(s, 0, 0)

    sparkle(s, 9, 8, hx('#ffffff'), hx('#d8f0ff'))
    sparkle(s, 40, 9, hx('#ffffff'), hx('#d8fbe8'))
    return s


def fish_bone():
    s = scenes.found('water', 2)
    sp = Sprite(48, 36, 0, 0, 1)
    B, BH, BL = '#ece4d4', '#ffffff', '#b4a48c'
    sp.poly("2.6,19.4 6,14 10.6,10.4 15,10 17.6,13.6 17.6,23.4 15,27 10.6,26.4 6,23.4", B)        # the skull, snout pointed
    sp.poly("17,17.2 39,17.6 39,19.8 17,20.4", B)                                                   # the spine
    sp.poly("38,18.6 44.6,10.6 46.8,12.2 43.4,18.6 46.8,25 44.6,26.6", B)                           # forked tail
    m = {(x, y) for y in range(36) for x in range(48) if sp.img.p[y][x][3]}
    for x, y in m:                                                                                  # light top-left, shade bottom-right
        if (x - 1, y - 1) not in m:
            sp.img.p[y][x] = hx(BH)
        elif (x + 1, y + 1) not in m:
            sp.img.p[y][x] = hx(BL)
    RIB = '#e4dac6'
    for i, x in enumerate((20, 24, 28, 32, 36)):                                                    # ribs sweeping back toward the tail
        h = 9 - i * 1.4
        sp.line(x, 16, x + 1, 17 - h * .55, RIB)
        sp.line(x + 1, 17 - h * .55, x + 3, 17 - h, RIB)
        sp.line(x, 21, x + 1, 20 + h * .55, RIB)
        sp.line(x + 1, 20 + h * .55, x + 3, 20 + h, RIB)
    sp.img.rect(8, 14, 10, 16, hx('#2a1820'))                                                       # eye socket
    sp.img.put(8, 14, hx('#5a4048'))
    sp.img.line(3, 19, 10, 21, hx('#7a6a58'))                                                       # the jaw
    sp.img.line(15, 12, 14, 17, hx(BL))                                                             # gill plate
    sp.img.line(14, 17, 15, 25, hx(BL))
    for x in range(19, 39, 4):                                                                      # vertebrae
        sp.img.put(x, 18, hx(BL))
        sp.img.put(x, 19, hx(BL))
    sp.img.line(40, 17, 44, 13, hx(BL))                                                             # tail rays
    sp.img.line(40, 20, 44, 24, hx(BL))
    sp.outline(OUT)
    sp.onto(s, 0, 0)
    sparkle(s, 13, 6, hx('#ffffff'), FIRE['y'])
    for x, y, k in ((30, 5, 'n'), (40, 4, 'y'), (6, 30, 'r'), (36, 31, 'n')):
        s.put(x, y, FIRE[k])
    return s


def river_clam():
    s = scenes.found('water', 3)
    scenes.shadow(s, 24, 32, 14, '#7f6c48')
    K, AX, AY = .84, 24.0, 31.0

    def T(x, y):
        return (AX + (x - AX) * K, AY + (y - AY) * K)

    def TP(st):
        return [T(x, y) for x, y in _pts(st)]

    HX, HY = T(24, 25)                                                                 # the hinge

    # the upper shell, standing open behind: a fan with its pearly inside towards us
    up = Sprite(48, 36, 0, 0, 1)
    outer = TP("21.6,26 26.4,26 33,20.6 37,14 37.6,9 34.6,5 29.6,3 24,2.4 18.4,3 13.4,5 10.4,9 11,14 15,20.6")
    inner = TP("22.4,24.8 25.6,24.8 32,20 35.6,14 36.2,9.4 33.6,6.2 29.2,4.4 24,3.8 18.8,4.4 14.4,6.2 11.8,9.4 12.4,14 16,20")
    om = up.blob([outer], '#e2cc9e', '#f8ecc8', '#a8885a')                             # the shell's edge, cream and sand
    im = up.blob([inner], '#f6dce4', '#ffffff', '#d2a2b4', hd=2, ld=1)                 # mother-of-pearl
    for a in range(205, 340, 15):                                                      # ridges fanning from the hinge
        ca, sa = math.cos(math.radians(a)), math.sin(math.radians(a))
        x1, y1 = HX + 24 * ca, HY + 24 * sa
        tmp = scenes.Img(48, 36)
        tmp.line(round(HX), round(HY), round(x1), round(y1), '#ffffff')
        for y in range(36):
            for x in range(48):
                if tmp.p[y][x][3]:
                    if (x, y) in im and math.hypot(x - HX, y - HY) > 3:
                        up.img.p[y][x] = hx('#dfb2c4')
                    elif (x, y) in om and (x, y) not in im:
                        up.img.p[y][x] = hx('#b8986a')
    for x, y in im:                                                                    # a rosy deep near the hinge
        if math.hypot(x + .5 - HX, y + .5 - HY) < 4.5 and (x + y) % 2 == 0:
            up.img.p[y][x] = hx('#d8a4b8')
    up.outline(OUT)
    for x, y in ((16, 11), (17, 10), (16, 12)):                                        # pearly sheen
        up.img.put(x, y, hx('#ffffff'))
    up.onto(s, 0, 0)

    # the lower shell, a shallow bowl in front
    lo = Sprite(48, 36, 0, 0, 1)
    pts = [T(24 + 16 * math.cos(math.pi * i / 20), 23 - 3 * math.sin(math.pi * i / 20)) for i in range(21)]
    pts += [T(24 + 16 * math.cos(math.pi * i / 20), 23 + 8.2 * math.sin(math.pi * i / 20)) for i in range(20, -1, -1)]
    lm = lo.blob([pts], '#ead8b2', '#fff4dc', '#b08e60', hd=1, ld=2)
    cx0, cy0 = T(24, 22.8)
    pm = lo.mask([E(cx0, cy0, 14.2 * K, 2.2 * K + .3)])
    bx, by = T(24, 20)
    for x, y in lm - pm:                                                               # one growth band of sandy brown
        d = math.hypot((x + .5 - bx) / (16 * K), (y + .5 - by) / (10 * K))
        if .62 < d < .78 and lo.img.p[y][x] == hx('#ead8b2'):
            lo.img.p[y][x] = hx('#d4b484')
    for a in range(30, 160, 20):                                                       # clean ridges fanning down
        ca, sa = math.cos(math.radians(a)), math.sin(math.radians(a))
        tmp = scenes.Img(48, 36)
        tmp.line(round(bx), round(by), round(bx + 16 * ca * 1.5), round(by + 12 * sa), '#ffffff')
        for y in range(36):
            for x in range(48):
                if tmp.p[y][x][3] and (x, y) in lm and (x, y) not in pm and lo.img.p[y][x] != hx('#fff4dc'):
                    lo.img.p[y][x] = hx('#b8966a')
    for x, y in pm:                                                                    # the bowl's pink inside
        lo.img.p[y][x] = hx('#ecc6d0' if (x, y - 1) in pm else '#d4a2b4')
    lo.outline(OUT)
    lo.onto(s, 0, 0)

    # the pearl in the bowl
    px_, py_ = T(24, 21)
    pe = Sprite(48, 36, 0, 0, 1)
    pe.blob([E(px_, py_ - .4, 2.9, 2.9)], '#eeeaf4', '#ffffff', '#aca6c0', hd=1, ld=2)
    pe.outline(OUT)
    pe.img.put(int(px_) - 2, int(py_) - 2, hx('#ffffff'))
    pe.img.put(int(px_) - 1, int(py_) - 2, hx('#ffffff'))
    pe.img.put(int(px_) + 1, int(py_) + 1, hx('#f0d4e2'))
    pe.onto(s, 0, 0)
    sparkle(s, 31, 12, hx('#ffffff'), hx('#f8d8e4'))
    return s


def coral():
    s = scenes.found('water', 4)
    sp = Sprite(48, 36, 0, 0, 1)
    sp.blob([E(24, 31.6, 8.4, 3.0)], '#3a2a3a', '#5a4858', '#20141e')                                  # the basalt it grew on
    branches = (
        ([(24, 31), (24, 25.6)], 2.5, 2.1),                                                            # short thick stem
        ([(24, 25.6), (19.6, 21.6), (16, 17.4)], 1.9, 1.5),                                            # left arm
        ([(16, 17.4), (11.4, 15.2), (8.4, 10.6)], 1.4, 1.1),
        ([(11.4, 15.2), (6.4, 16.4)], 1.1, .9),
        ([(16, 17.4), (16.2, 11.4), (13.4, 6.4)], 1.4, 1.1),
        ([(16.2, 11.4), (19.8, 7.6)], 1.1, .9),
        ([(24, 25.6), (28.6, 20.6), (31.4, 16.4)], 1.9, 1.5),                                          # right arm
        ([(31.4, 16.4), (36.6, 14), (40, 9.4)], 1.4, 1.1),
        ([(36.6, 14), (41.8, 15.4)], 1.1, .9),
        ([(31.4, 16.4), (30.6, 10.6), (32.6, 5.6)], 1.3, 1.0),
        ([(30.6, 10.6), (26.6, 7.4)], 1.0, .9),
        ([(13.4, 16.4), (12.6, 19.2)], 1.0, .9),                                                       # little nubs
        ([(25, 27.6), (27.4, 26.4)], 1.1, 1.0),
    )
    shapes, tips = [], []
    for pts, r0, r1 in branches:
        segs = list(zip(pts, pts[1:]))
        total = sum(math.hypot(b[0] - a[0], b[1] - a[1]) for a, b in segs)
        run = 0.0
        for a, b in segs:
            L = math.hypot(b[0] - a[0], b[1] - a[1])
            n = max(1, int(L / .5))
            for i in range(n + 1):
                t = i / n
                r = r0 + (r1 - r0) * (run + L * t) / total
                shapes.append(E(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, r, r))
            run += L
        tips.append(pts[-1])
    for tx, ty in tips[1:]:                                                                            # knobbed tips
        shapes.append(E(tx, ty, 1.5, 1.5))
    m = sp.blob(shapes, '#f0502e', '#ff9a6a', '#a82a24')
    sp.outline(OUT)
    for x, y in m:                                                                                     # a few polyp pores
        inner = all(q in m for q in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)))
        if inner and (x * 5 + y * 7) % 13 == 0 and sp.img.p[y][x] == hx('#f0502e'):
            sp.img.p[y][x] = hx('#c83a2a')
    for tx, ty in tips[1:]:                                                                            # pale living tips
        if (int(tx), int(ty)) in m:
            sp.img.put(int(tx) - 1, int(ty) - 1, hx('#ffd8b8'))
    for y in range(36):                                                                                # a faint warm rim of light round it
        for x in range(48):
            if not sp.img.p[y][x][3] and (x + y) % 2 == 0 and y < 29:
                if any(sp.img.get(x + dx, y + dy) == hx(OUT) for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))):
                    s.put(x, y, '#7a2a44')
    sp.onto(s, 0, 0)
    sparkle(s, 43, 4, hx('#ffffff'), hx('#ffb88a'))
    sparkle(s, 5, 24, hx('#ffffff'), hx('#ffb88a'))
    for x, y, k in ((23, 4, 'y'), (10, 3, 'n'), (44, 21, 'n')):
        s.put(x, y, FIRE[k])
    return s


def ammonite():
    s = scenes.found('water', 0)
    scenes.shadow(s, 24, 31, 13, '#2a1c14')
    sp = Sprite(48, 36, 0, 0, 1)
    cx, cy, R, g = 23.4, 17.2, 14.2, 1.62
    LG = math.log(g)
    rot = math.radians(35)                                            # the mouth faces lower right
    LO, BASE, HI, RIB, SUT = '#8a7660', '#cbb898', '#f0e4ce', '#8f7b62', '#4a3a2c'
    info = {}
    for y in range(36):
        for x in range(48):
            dx, dy = x + .5 - cx, y + .5 - cy
            r = math.hypot(dx, dy)
            th = (math.atan2(dy, dx) - rot) % (2 * math.pi)
            t = th / (2 * math.pi)
            if r < 1.0:
                info[(x, y)] = None
                continue
            c = -math.log(r / R) / LG - t
            if c < 0:
                continue                                               # outside the last whorl
            n = math.floor(c)
            rb = R * g ** -(n + t)
            rb2 = rb / g
            info[(x, y)] = (dx, dy, r, t, (r - rb2) / (rb - rb2), r - rb2, rb - rb2)
    for (x, y), v in info.items():
        if v is None:
            sp.img.put(x, y, col(SUT))
            continue
        dx, dy, r, t, sw, din, w = v
        if din < min(.8, .3 * w):
            sp.img.put(x, y, col(SUT))                                 # the suture between whorls
            continue
        lv = (2 * sw - 1) * (-(dx + dy) / (r * 1.414)) + .35 * (1 - abs(2 * sw - 1)) - .1
        tone = 2 if lv > .3 else 0 if lv < -.3 else 1
        if w < 3.2:
            tone = max(1, tone)                                        # the small inner coils stay pale
        cc = (LO, BASE, HI)[tone]
        if w > 3.2 and ((t * 14 + .9 * sw) % 1) < .2 and .15 < sw < .95:
            cc = RIB if tone else '#6e5c48'                            # the ribs
        elif tone == 2 and (x * 3 + y) % 9 == 0:
            cc = '#f4d2e4'                                             # a pearly shimmer
        elif tone == 2 and (x * 3 + y) % 9 == 4:
            cc = '#cdeee6'
        sp.img.put(x, y, col(cc))
    sp.outline(OUT)
    for x, y in ((14, 10), (15, 9), (16, 8)):                         # glint on the shell
        if sp.img.get(x, y)[3] and sp.img.get(x, y) != col(OUT):
            sp.img.put(x, y, col('#ffffff'))
    sp.onto(s, 0, 0)
    sparkle(s, 41, 6, hx('#ffffff'), hx('#f4d2e4'))
    sparkle(s, 7, 8, hx('#ffffff'), hx('#cdeee6'))
    return s


def mermaid_scale():
    s = scenes.water(4, 'under')
    for y in range(36):                                                                                  # deep, dim water so the scale shines
        for x in range(48):
            s.p[y][x] = scenes.blend(s.p[y][x], '#0b2244', .5)
    scenes.halo(s, 24, 18, 17, '#1d5486')
    scenes.halo(s, 24, 18, 12, '#2a72a4')

    CX, CY, A = 24.0, 18.0, math.radians(-14)
    ca, sa = math.cos(A), math.sin(A)

    def R(x, y):                                                                                         # local -> picture (tilted)
        dx, dy = x - CX, y - CY
        return (CX + dx * ca - dy * sa, CY + dx * sa + dy * ca)

    def L(x, y):                                                                                         # picture -> local
        dx, dy = x - CX, y - CY
        return (CX + dx * ca + dy * sa, CY - dx * sa + dy * ca)

    pts = [R(15.5 + 17 * i / 8, 6.6 - 1.2 * math.sin(math.pi * i / 8)) for i in range(9)]              # the flat embedded edge
    for i in range(1, 30):                                                                               # the round free edge
        t = math.radians(-35 + 250 * i / 30)
        pts.append(R(24 + 12 * math.cos(t), 17 + 14.5 * math.sin(t)))

    sp = Sprite(48, 36, 0, 0, 1)
    BASE = '#3fb8d0'
    m = sp.blob([pts], BASE, '#d8fff8', '#22407e', hd=1, ld=2)
    IRI = ['#7cf0d8', '#4fd8c8', '#3fbcd8', '#4a94e8', '#6c80e8', '#9a7ce4']
    FX, FY = 24.0, 10.5
    for x, y in m:
        if sp.img.p[y][x] != hx(BASE):
            continue
        u, v = L(x + .5, y + .5)
        d = math.hypot(u - FX, v - FY)
        if v < FY - .5:                                                                                  # the pale part that sat in the skin
            c = hx('#bfeee8') if (x + y) % 2 else hx('#a6e4e0')
        else:
            k = (u - 13) / 22 * 4 + (v - 10) / 20 * 2
            c = hx(IRI[max(0, min(5, int(k)))])
            a = math.degrees(math.atan2(v - FY, u - FX))
            for g in (35, 62, 90, 118, 145):                                                             # grooves fanning from the focus
                if d > 3 and abs(math.radians(a - g)) * d < .55:
                    c = scenes.blend(c, '#163870', .5)
            for r in (7, 13):                                                                            # growth rings
                if abs(d - r) < .5:
                    c = scenes.blend(c, '#ffffff', .4)
            if d > 17.2 and (x + y) % 2 == 0:                                                            # rosy shimmer at the free edge
                c = hx('#e0a0ec')
        sp.img.p[y][x] = c
    sp.outline(OUT)
    for lx, ly in ((16.5, 12), (16, 14), (16, 16), (16.5, 18), (17, 20)):                                # a streak of shine
        x, y = R(lx, ly)
        sp.img.put(int(x), int(y), hx('#ffffff'))
    x, y = R(FX, FY)
    sp.img.put(int(x), int(y), hx('#ffffff'))
    sp.onto(s, 0, 0)
    for x, y in ((8, 7), (41, 9), (40, 28), (8, 27)):
        sparkle(s, x, y, hx('#ffffff'), hx('#9ff0e8'))
    for x, y in ((12, 15), (37, 18), (14, 32), (33, 34), (43, 3), (5, 19)):
        s.put(x, y, '#c8f4ff')
    return s


CARDS = {'cobblestone': cobblestone, 'gravel': gravel, 'sand': sand, 'clay': clay, 'flint': flint, 'coal': coal, 'copper_ore': copper_ore, 'iron_ore': iron_ore, 'tin_ore': tin_ore, 'salt_crystals': salt_crystals, 'lichen': lichen, 'gold_nugget': gold_nugget, 'quartz': quartz, 'obsidian_shard': obsidian_shard, 'fossil': fossil, 'geode': geode, 'ruby': ruby, 'sapphire': sapphire, 'emerald': emerald, 'amethyst': amethyst, 'rune_stone': rune_stone, 'wood_log': wood_log, 'sticks': sticks, 'leaves': leaves, 'bark': bark, 'sapling': sapling, 'wild_apple': wild_apple, 'acorn': acorn, 'pine_cone': pine_cone, 'resin': resin, 'vine': vine, 'mushroom': mushroom, 'honeycomb': honeycomb, 'bird_egg': bird_egg, 'hardwood': hardwood, 'finewood': finewood, 'amber': amber, 'silk': silk, 'heartwood': heartwood, 'dryad_seed': dryad_seed, 'petrified_wood': petrified_wood, 'plant_fiber': plant_fiber, 'seeds': seeds, 'herbs': herbs, 'grass_tuft': grass_tuft, 'thistle': thistle, 'wild_berries': wild_berries, 'dye_flowers': dye_flowers, 'mint': mint, 'wild_onion': wild_onion, 'thorns': thorns, 'cotton': cotton, 'moonleaf': moonleaf, 'rare_petals': rare_petals, 'nectar': nectar, 'nightshade': nightshade, 'ancient_seed': ancient_seed, 'fairy_dust': fairy_dust, 'seaweed': seaweed, 'reed': reed, 'snail_shell': snail_shell, 'river_mud': river_mud, 'sea_glass': sea_glass, 'fish_bone': fish_bone, 'river_clam': river_clam, 'coral': coral, 'ammonite': ammonite, 'mermaid_scale': mermaid_scale}
