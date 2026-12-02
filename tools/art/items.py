"""Equipment (the object itself) and blessings (a glowing emblem inside a ring of light)."""
import math

import scenes
from px import FIRE, FLAME_ICON, hx, sparkle
from sprite import E, Sprite

OUT = '#1a1020'


def _pts(s):
    return [tuple(float(v) for v in q.split(',')) for q in s.split()]


def _ring(s, cx, cy, r, c):
    c = hx(c)
    for a in range(0, 360, 3):
        s.put(round(cx - .5 + r * math.cos(math.radians(a))), round(cy - .5 + r * math.sin(math.radians(a))), c)


def _aura(s, rings, ring, spark):
    """What every blessing shares: a soft disc of light, a thin bright ring and four sparkles."""
    s.glow(23.5, 17.5, rings)
    _ring(s, 24, 18, 15.5, ring)
    for x, y in ((6, 5), (41, 5), (5, 30), (42, 30)):
        sparkle(s, x, y, hx('#ffffff'), hx(spark))


# ---------------------------------------------------------------------- Torch
def torch():
    s = scenes.fire(5, volcano='left')
    scenes.halo(s, 28, 11, 12, '#7a2a3c')
    sp = Sprite(48, 36, 0, 0, 1)
    WD, WH, WL = '#8f5d36', '#bd8650', '#5a3820'
    sp.blob(["17.6,33.6 22.4,34.4 28.4,20 24,18.4"], WD, WH, WL)                                       # handle
    sp.blob(["22,20.6 29.6,23 31.6,17.4 24.4,15"], '#5d3b2c', '#84584a', '#35211a')                    # wrapped head
    sp.blob(["27,1.6 30.6,6 33.6,11 33.4,15.6 30.6,19 25.6,19 21.6,15.6 21.4,11 23.6,7.4 24.6,10.6 25.6,6"], FIRE['r'])   # flame
    sp.blob(["27.4,5.6 30.6,10.6 31.4,15 29.6,17.6 25.6,17.6 23.4,15 23.6,11.6 25.6,12 26.4,8.6"], FIRE['n'])
    sp.blob(["27.6,10 29.6,13.6 29,16.4 26,16.6 25,14.4 26,13.6"], FIRE['y'])
    sp.blob(["27,13.6 28.4,15.4 27,16.2 26.2,15.2"], FIRE['W'])
    sp.outline(OUT)
    for x0, y0, x1, y1 in ((23, 19, 30, 21), (23, 17, 31, 19)):                                        # binding
        sp.img.line(x0, y0, x1, y1, hx('#2a1812'))
    for x, y in ((20, 29), (21, 27), (23, 24)):                                                        # wood grain
        sp.img.put(x, y, hx(WL))
    sp.onto(s, -1, 0)
    for x, y, k in ((35, 5, 'y'), (37, 9, 'n'), (19, 6, 'y'), (17, 10, 'n'), (33, 2, 'r'), (21, 3, 'r')):
        s.put(x, y, FIRE[k])
    return s


# --------------------------------------------------------------- Coral Shield
def coral_shield():
    s = scenes.water(5, 'under')
    sp = Sprite()
    SH, SHH, SHL = '#f6dcc6', '#fff6ea', '#d8ad94'
    CO, COH, COL = '#ff7f9a', '#ffb3c4', '#c84a6e'
    sp.blob([E(0, 0, 13.4, 13.4)], CO, COH, COL, hd=2, ld=2)                                           # coral rim
    sp.blob([E(0, 0, 10.6, 10.6)], SH, SHH, SHL, hd=2, ld=2)                                           # the shell face
    for a in range(0, 360, 30):                                                                        # ribs fanning from the boss
        r0, r1 = 3.4, 10
        ca, sa = math.cos(math.radians(a + 15)), math.sin(math.radians(a + 15))
        sp.line(ca * r0, sa * r0, ca * r1, sa * r1, SHL)
    sp.blob([E(0, 0, 3.4, 3.4)], '#eaf4ff', '#ffffff', '#9fc0e0')                                      # pearl boss
    for a in range(15, 360, 45):                                                                       # coral knobs on the rim
        ca, sa = math.cos(math.radians(a)), math.sin(math.radians(a))
        sp.blob([E(ca * 12.6, sa * 12.6, 1.7, 1.7)], CO, COH, COL)
    sp.outline(OUT)
    sp.dot(-1.5, -1.5, '#ffffff')
    sp.dots(((-8, -6), (7, -7), (-6, 8)), '#ffffff')
    sp.onto(s, 0, -1)
    for x0, y0, sx in ((8, 9, 1), (39, 26, -1)):                                                       # sprigs of live coral on the rim
        for dx, dy in ((0, 0), (0, -1), (0, -2), (0, -3), (sx, -3), (sx * 2, -4), (-sx, -2), (-sx * 2, -3), (-sx * 2, -4)):
            s.put(x0 + dx, y0 + dy, '#ff5f86')
        s.put(x0 + sx * 2, y0 - 5, '#ffb3c4')
        s.put(x0 - sx * 2, y0 - 5, '#ffb3c4')
    for bx, by in ((6, 10), (42, 8), (8, 24), (41, 22)):
        s.put(bx, by, '#e6fbff')
    return s


# ------------------------------------------------------------------- Oak Club
def oak_club():
    s = scenes.earth(5, light=(25, 17, 15, '#5f8a48'))
    sp = Sprite(48, 36, 0, 0, 1)
    WD, WH, WL = '#8f5d36', '#bd8650', '#5a3820'
    sp.blob(["9,31.6 13,34 20,24 17,21"], '#4a3326', '#6e4e3a', '#2c1e16')                             # leather grip
    sp.blob(["17,21 20,24 27,17 37.6,12 40,7 36.6,2.6 31,2 25,6.6 21,14"], WD, WH, WL, hd=2, ld=2)     # the club
    sp.blob([E(38.6, 8, 2.2, 2.2), E(33, 3.4, 2.2, 2.0), E(27, 7.4, 1.9, 1.9), E(35, 12.6, 1.9, 1.9)], WD, WH, WL)   # knots
    sp.blob(["29,4 26,0 21,.6 20.6,4 24,6.6"], '#5fbf4a', '#a6ea7a', '#2f7f34')                        # an oak leaf still growing on it
    sp.blob([E(41.6, 14.6, 1.8, 2.2)], '#c9a26a', '#ecd0a0', '#8f6e40')                                # and an acorn
    sp.outline(OUT)
    sp.img.rect(40, 12, 42, 12, hx('#6e4e3a'))                                                         # acorn cap
    for x0, y0, x1, y1 in ((24, 15, 29, 10), (27, 16, 33, 11), (30, 6, 34, 8), (22, 19, 25, 16)):      # bark grain
        sp.img.line(x0, y0, x1, y1, hx(WL))
    for x0, y0, x1, y1 in ((11, 31, 14, 33), (13, 28, 16, 30), (15, 25, 18, 27)):                      # grip wrap
        sp.img.line(x0, y0, x1, y1, hx('#2c1e16'))
    sp.img.line(22, 2, 27, 5, hx('#2f7f34'))                                                           # leaf vein
    sp.onto(s, 0, 0)
    return s


# -------------------------------------------------------------- Feather Cloak
def feather_cloak():
    s = scenes.air(5, clouds=False, rock='left')
    scenes.cloud(s, 40, 5, 10)
    sp = Sprite()
    sp.blob(["-4,-11 4,-11 3,-5 6.6,16 -6.6,16 -3,-5"], '#27365f', '#3a4d80', '#182240')               # the lining, seen where it hangs open
    side = "1.4,-12 7,-12.6 11.6,-9 14.6,1 18,13 13.6,16.8 9.6,13.6 6.4,16.8 3,10 1,2"
    sp.blob([side], '#f3ead8', '#ffffff', '#c9bca4', both=True)
    m = sp.mask([side], both=True)
    tones = (('#fffaf0', '#cdbfa6'), ('#f6ecd8', '#bfad8f'), ('#ead9bb', '#a8916d'), ('#dcc39a', '#94794f'),
             ('#cbac7c', '#7f6339'), ('#b99466', '#6d5230'), ('#a98253', '#5f4527'))
    top = sp.px(0, -8)[1]
    for x, y in m:                                                                                     # rows of feathers, darker toward the hem
        if y < top:
            continue
        r = (y - top) // 4
        fill, edge = tones[min(r, len(tones) - 1)]
        u, v = (x + (2 if r % 2 else 0)) % 4, (y - top) % 4
        sp.img.p[y][x] = hx(edge if (v == 3 and u in (1, 2)) or (v == 2 and u in (0, 3)) else fill)
    sp.blob(["0.6,-13 7,-14 12.4,-9.6 9,-7 4.6,-8.6 1,-6.6"], '#8a623e', '#b98a5a', '#5a3d25', both=True)   # feathered collar
    sp.blob([E(0, -9.6, 2.3, 2.3)], '#ffd24a', '#fff2a8', '#c8861e')                                   # clasp
    sp.outline(OUT)
    sp.dot(-.5, -10, '#6fc3ff')
    sp.dot(-.5, -9, '#3f8cff')
    for x in (4, 7, 10):
        sp.dot(x, -10.4, '#5a3d25', both=True)
    sp.onto(s, 1, 0)
    for x0, y0, n in ((38, 15, 6), (40, 19, 5), (39, 23, 4)):                                          # the wind it catches
        s.rect(x0, y0, x0 + n, y0, '#ffffff')
    return s


# ------------------------------------------------------------ Hearth Blessing
def hearth_blessing():
    s = scenes.fire(6, volcano=None)
    _aura(s, [(8, '#ffd24a'), (12, '#f68a2c'), (15, '#b8402e')], '#ffe9a8', '#ffd24a')
    sp = Sprite(48, 36, 0, 0, 1)
    sp.blob(["13,27.6 35,27.6 33,31.6 15,31.6"], '#8a8090', '#b4aabc', '#57505e')                      # hearth stone
    sp.img.blit(FLAME_ICON, FIRE, 15, 4, scale=2)
    sp.outline(OUT)
    for x in (19, 25, 31):
        sp.img.put(x, 29, hx('#57505e'))
        sp.img.put(x, 30, hx('#57505e'))
    sp.onto(s, 0, 0)
    return s


# -------------------------------------------------------------- Tide Blessing
def tide_blessing():
    s = scenes.water(6, 'under')
    _aura(s, [(8, '#d8f6ff'), (12, '#7fd0f0'), (15, '#3f9fd8')], '#e9fbff', '#9fe6ff')
    sp = Sprite(48, 36, 0, 0, 1)
    W1, W2, W3 = '#2f7fd0', '#7fc4ff', '#1b4f96'
    sp.blob(["8,28 10.6,20 15,14 21,10 28,9 33,11.6 35.6,16 33.6,19.6 30,19.6 29,16.6 26,15 22.6,16.4 20.6,20 21.6,24.6 26,28"], W1, W2, W3, hd=2, ld=1)
    sp.blob(["7,27 41,27 41,30.6 7,30.6"], W1, W2, W3)                                                 # the sea it rises from
    for cx, cy, r in ((21.6, 9.6, 1.9), (25.6, 8, 2.0), (29.6, 8.4, 2.0), (33.4, 11, 1.9), (35.6, 14.6, 1.8), (34.6, 18.6, 1.7), (31, 20, 1.5)):
        sp.blob([E(cx, cy, r, r)], '#ffffff', '#ffffff', '#cfeeff')                                    # foam along the crest
    sp.outline(OUT)
    for x, y in ((14, 21), (16, 18), (13, 24), (18, 22), (12, 27), (30, 28), (36, 28), (22, 28)):
        sp.img.put(x, y, hx(W2))
        sp.img.put(x + 1, y, hx(W2))
    sp.onto(s, 0, 0)
    for x, y in ((38, 9), (40, 13), (37, 5)):
        s.put(x, y, '#ffffff')
    return s


# -------------------------------------------------------------- Root Blessing
def root_blessing():
    s = scenes.earth(6, light=None)
    _aura(s, [(8, '#f4ffc0'), (12, '#b6e06a'), (15, '#5f9a48')], '#f4ffd0', '#d8ff8a')
    sp = Sprite(48, 36, 0, 0, 1)
    L, LH, LL = '#4fae3f', '#9be36c', '#2a742c'
    R = '#c9a26a'
    for pts in ("24,21 24,30", "24,23 19,27 16,31", "24,23 29,27 32,31", "24,26 21,31", "24,26 27,31", "19,27 15,27", "29,27 33,27"):
        p = _pts(pts)                                                                                  # roots
        for a, b in zip(p, p[1:]):
            sp.line(a[0], a[1], b[0], b[1], R)
            sp.line(a[0] + 1, a[1], b[0] + 1, b[1], '#8f6e40')
    sp.blob(["23,21.6 25.4,21.6 25.4,10 23,10"], L, LH, LL)                                            # stem
    sp.blob(["24,15 19,9 14.6,9.6 14.6,13.6 18,16.6 23,17"], L, LH, LL, hd=2)                          # leaves
    sp.blob(["24.6,12.6 29,5.6 34,5.6 34.6,10 31,13.6 25.4,14.6"], L, LH, LL, hd=2)
    sp.blob([E(24.2, 21.8, 5, 1.8)], '#74543a', '#96724e', '#4a3424')                                  # the seed's mound
    sp.outline(OUT)
    sp.img.line(16, 11, 22, 16, hx(LL))                                                                # leaf veins
    sp.img.line(27, 12, 33, 7, hx(LL))
    sp.onto(s, 0, -1)
    return s


# -------------------------------------------------------------- Gale Blessing
def gale_blessing():
    s = scenes.air(6, clouds=False)
    _aura(s, [(8, '#a9d8ff'), (12, '#6fb0f0'), (15, '#4a8fdc')], '#ffffff', '#e0f4ff')
    sp = Sprite(48, 36, 0, 0, 1)
    for phase in (0, math.pi):                                                                         # two arms of a whirl
        prev = None
        for i in range(0, 40):
            t = i / 39
            a = phase + t * 2.5 * math.pi / 2 + .4
            r = 1.2 + 10.8 * t
            x, y = 24 + r * math.cos(a), 17.6 + r * .88 * math.sin(a)
            if prev:
                for dx, dy in ((0, 0), (1, 0), (0, 1)) if t < .75 else ((0, 0), (1, 0)):
                    sp.line(prev[0] + dx, prev[1] + dy, x + dx, y + dy, '#ffffff')
            prev = (x, y)
    m = {(x, y) for y in range(36) for x in range(48) if sp.img.p[y][x][3]}
    for x, y in m:                                                                                     # a soft blue underside
        if (x, y + 1) not in m:
            sp.img.p[y][x] = hx('#cfe8ff')
    sp.outline('#2f66b8')
    sp.onto(s, 0, 0)
    f = Sprite(48, 36, 0, 0, 1)
    f.blob(["31.6,30 33,26 37,22 41,20.6 42.6,21.6 41,25.6 37,29 33,30.6"], '#f3ead8', '#ffffff', '#c9bca4')   # a feather caught in it
    f.outline(OUT)
    f.img.line(32, 30, 41, 22, hx('#8f7a5a'))
    for x, y in ((35, 25), (37, 27), (38, 23), (40, 25)):
        f.img.put(x, y, hx('#c9bca4'))
    f.onto(s, 0, 0)
    return s


CARDS = {'torch': torch, 'hearth_blessing': hearth_blessing, 'coral_shield': coral_shield, 'tide_blessing': tide_blessing,
         'oak_club': oak_club, 'root_blessing': root_blessing, 'feather_cloak': feather_cloak, 'gale_blessing': gale_blessing}
