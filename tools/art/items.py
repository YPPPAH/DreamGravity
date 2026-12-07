"""Equipment (the object itself) and blessings (a glowing emblem inside a ring of light)."""
import math

import scenes
from px import FIRE, FLAME_ICON, col, hx, sparkle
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


# =====================================================================================================
# The second batch: two more equipment and two more blessings per element, and one Rare equipment each.
IRON = ('#4a4656', '#7a7590', '#2a2733')
WOOD = ('#8f5d36', '#bd8650', '#5a3820')
GOLD = ('#ffd24a', '#fff2a8', '#c8861e')


def _lines(sp, segs, c):
    for x0, y0, x1, y1 in segs:
        sp.img.line(x0, y0, x1, y1, col(c))


# -------------------------------------------------------------- Coal Gauntlet
def coal_gauntlet():
    s = scenes.fire(5, volcano='right')
    scenes.halo(s, 24, 12, 11, '#7a2a3c')
    sp = Sprite(48, 36, 0, 0, 1)
    sp.blob(["14,24 32,22 35,33 13,34"], '#5d3b2c', '#84584a', '#35211a')                               # leather cuff
    sp.blob(["15,12 32,11 33,24 14,25"], *IRON, hd=2)                                                    # back of the hand
    sp.blob(["32,15 37,12 40,15 35,22 32,22"], *IRON)                                                    # thumb
    for x in (15, 19.6, 24.2, 28.8):                                                                     # fingers
        sp.blob([f"{x},5 {x+3.6},4 {x+3.6},12 {x},12"], *IRON)
    for x in (17, 21.6, 26.2, 30.8):                                                                     # coals on the knuckles
        sp.blob([E(x, 12.6, 2, 2)], FIRE['n'], FIRE['y'], FIRE['r'])
    sp.outline(OUT)
    _lines(sp, ((15, 8, 32, 7), (16, 18, 32, 17), (14, 28, 34, 27)), IRON[2])
    for x in (17, 21, 26, 30):
        sp.img.put(x, 12, FIRE['W'])
    for x in (17, 23, 29):
        sp.img.put(x, 30, col('#c8861e'))
    sp.onto(s, 0, 0)
    for x, y, k in ((16, 2, 'y'), (22, 1, 'n'), (28, 2, 'y'), (33, 3, 'r'), (12, 6, 'n')):
        s.put(x, y, FIRE[k])
    return s


# ------------------------------------------------------------------ Ash Cloak
def ash_cloak():
    s = scenes.fire(5, volcano=None)
    sp = Sprite()
    G, GH, GL = '#8d8794', '#b9b3c0', '#57525f'
    sp.blob(["-7,-6 7,-6 13,13 9,16 4,13 0,16 -4,13 -9,16 -13,13"], G, GH, GL, hd=2, ld=2)             # the cloak
    sp.blob([E(0, -8.6, 7.4, 7.2)], G, GH, GL, hd=2)                                                     # hood
    sp.blob([E(0, -7.6, 4.6, 5)], '#1d1822', None, None)                                                 # nobody inside
    sp.outline(OUT)
    for x, y in sp.mask(["-7,-6 7,-6 13,13 9,16 4,13 0,16 -4,13 -9,16 -13,13"]):                        # the hem still smoulders
        if y >= 29:
            sp.img.p[y][x] = col(FIRE['y'] if y >= 32 and (x + y) % 2 else FIRE['n'] if y >= 30 else FIRE['r'])
    _lines(sp, ((20, 16, 17, 27), (28, 16, 31, 27), (24, 15, 24, 27)), GL)
    sp.blob([E(0, -1.4, 1.6, 1.6)], FIRE['n'], FIRE['y'], FIRE['r'])                                     # ember clasp
    sp.onto(s, 0, 0)
    for x, y, k in ((11, 30, 'y'), (37, 29, 'n'), (14, 25, 'r'), (35, 24, 'y'), (9, 20, 'n')):
        s.put(x, y, FIRE[k])
    return s


# -------------------------------------------------------------- Phoenix Plume
def phoenix_plume():
    s = scenes.fire(6, volcano=None)
    scenes.halo(s, 26, 15, 15, '#b8402e')
    scenes.halo(s, 26, 15, 9, '#f68a2c')
    sp = Sprite(48, 36, 0, 0, 1)
    sp.blob(["12,33 14,25 19,15 27,7 37,2 40,5 38,13 32,21 23,29"], FIRE['r'], FIRE['n'], FIRE['R'], hd=2)   # the vane
    sp.blob(["16,29 19,20 26,11 35,6 36,10 31,18 24,25"], FIRE['n'], FIRE['y'], FIRE['r'])
    sp.blob(["21,24 25,16 31,10 33,12 28,18"], FIRE['y'], FIRE['W'], FIRE['n'])
    sp.blob([E(34.6, 7.4, 2.6, 2.6)], '#3fd0c8', '#c8fff6', '#1b8a8a')                                   # the eye of the feather
    sp.outline(OUT)
    sp.img.line(9, 35, 35, 7, col(GOLD[1]))                                                               # quill
    sp.img.line(9, 34, 13, 30, col(GOLD[0]))
    _lines(sp, ((17, 27, 16, 22), (21, 23, 19, 17), (25, 19, 24, 13), (22, 24, 27, 25), (26, 20, 31, 20), (30, 15, 35, 15)), FIRE['R'])
    sp.onto(s, 0, 0)
    for x, y, k in ((42, 9, 'y'), (10, 12, 'y'), (14, 8, 'n'), (40, 20, 'n'), (36, 26, 'y'), (20, 5, 'W'), (43, 2, 'W')):
        s.put(x, y, FIRE[k])
    sparkle(s, 8, 6, col('#ffffff'), FIRE['y'])
    sparkle(s, 40, 29, col('#ffffff'), FIRE['y'])
    return s


def _star(cx, cy, n, r0, r1, rot=0.0, ky=1.0):
    pts = []
    for i in range(n * 2):
        a = rot + i * math.pi / n
        r = r0 if i % 2 == 0 else r1
        pts.append((cx + r * math.cos(a), cy + r * ky * math.sin(a)))
    return pts


# -------------------------------------------------------------- Fury Blessing
def fury_blessing():
    s = scenes.fire(6, volcano=None)
    _aura(s, [(8, '#ff9a6a'), (12, '#e0402a'), (15, '#8a1c2a')], '#ffd0b0', '#ff8a5a')
    sp = Sprite(48, 36, 0, 0, 1)
    sp.blob([_star(24, 18, 8, 12.4, 6, -math.pi / 2)], FIRE['r'], '#ff7a5a', FIRE['R'])                  # a burst of rage
    sp.blob([_star(24, 18, 8, 8, 4, -math.pi / 2 + math.pi / 8)], FIRE['n'], FIRE['y'], FIRE['r'])
    sp.blob(["17,13 23,16 23,18 18,17", "31,13 25,16 25,18 30,17"], '#1a1020')                           # glaring eyes
    sp.blob(["19,22 22,21 24,23 26,21 29,22 27,25 24,24 21,25"], '#1a1020')                              # bared teeth
    sp.outline(OUT)
    for x in (21, 24, 27):
        sp.img.put(x, 23, col('#ffffff'))
    sp.img.put(20, 16, FIRE['W'])
    sp.img.put(28, 16, FIRE['W'])
    sp.onto(s, 0, 0)
    return s


# ------------------------------------------------------------ Cinder Blessing
def cinder_blessing():
    s = scenes.fire(6, volcano=None)
    _aura(s, [(8, '#ffb066'), (12, '#c85a2a'), (15, '#6a2a2e')], '#ffe0b0', '#ffb347')
    sp = Sprite(48, 36, 0, 0, 1)
    sp.blob(["14,25 15,17 20,12 28,11 34,15 35,22 31,28 20,29"], '#3a2c34', '#5c4852', '#1f161c', hd=2, ld=2)   # the coal
    sp.outline(OUT)
    for segs, c in ((((17, 20, 21, 17), (21, 17, 24, 21), (24, 21, 29, 17), (29, 17, 32, 21), (24, 21, 23, 26), (19, 24, 23, 26), (28, 24, 31, 25)), FIRE['n']),
                    (((20, 18, 21, 17), (24, 21, 24, 22), (29, 17, 30, 18), (23, 25, 23, 26)), FIRE['y'])):
        _lines(sp, segs, c)
    sp.img.put(24, 21, FIRE['W'])
    sp.onto(s, 0, 0)
    for x, y, k in ((19, 8, 'y'), (24, 5, 'W'), (29, 8, 'n'), (22, 3, 'n'), (27, 3, 'y'), (33, 9, 'r'), (16, 10, 'r')):   # sparks
        s.put(x, y, FIRE[k])
    s.put(24, 6, FIRE['y'])
    return s


# ---------------------------------------------------------------- Shell Blade
def shell_blade():
    s = scenes.water(5, 'under')
    sp = Sprite(48, 36, 0, 0, 1)
    SH, SHH, SHL = '#ffd9d0', '#fff6f0', '#e09a9a'
    sp.blob(["16,27 19,20 25,12 33,6 40,3 40,9 36,17 29,24 21,30"], SH, SHH, SHL, hd=2, ld=2)           # a blade ground from a great shell
    sp.blob(["13,25 23,31 22,33 12,27"], '#c8861e', '#ffd24a', '#8f5a12')                                # guard
    sp.blob(["8,33 11,35 17,30 14,27"], '#1f6f7a', '#3fb0b8', '#124a52')                                 # grip
    sp.blob([E(8.6, 34, 1.8, 1.8)], '#eaf4ff', '#ffffff', '#9fc0e0')                                     # pearl pommel
    sp.outline(OUT)
    _lines(sp, ((20, 26, 24, 28), (23, 21, 28, 24), (26, 16, 32, 20), (30, 11, 36, 15), (34, 7, 39, 10)), SHL)   # growth ridges
    _lines(sp, ((11, 32, 13, 34), (13, 30, 15, 32)), '#124a52')
    sp.onto(s, 0, 0)
    for bx, by in ((8, 8), (11, 14), (42, 22), (6, 20)):
        s.put(bx, by, '#e6fbff')
    return s


# ------------------------------------------------------------------ Kelp Wrap
def kelp_wrap():
    s = scenes.water(5, 'under')
    sp = Sprite(48, 36, 0, 0, 1)
    K, KH, KL = '#3f9a52', '#8fe08a', '#1f5a34'
    body = "15,9 33,9 31,30 17,30"
    sp.blob(["29,26 36,28 41,34 36,34 31,31"], K, KH, KL)                                                # the loose end
    sp.blob([body], K, KH, KL, hd=2, ld=2)                                                               # a bracer of wound kelp
    sp.blob([E(24, 9, 9, 3.2)], '#123a2a', None, None)                                                   # the opening for the arm
    sp.outline(OUT)
    m = sp.mask([body])
    for x, y in m:                                                                                       # the turns of the wrap
        if y < 13:
            continue
        k = (y + x // 4) % 6
        if k == 0:
            sp.img.p[y][x] = col(KL)
        elif k == 1:
            sp.img.p[y][x] = col(KH)
    sh = Sprite(48, 36, 0, 0, 1)
    sh.blob([E(24, 21, 3.4, 3.4)], '#ffd9d0', '#fff6f0', '#e09a9a')                                      # shell clasp
    sh.outline(OUT)
    sh.img.line(23, 19, 23, 23, col('#e09a9a'))
    sh.img.line(25, 19, 25, 23, col('#e09a9a'))
    sp.onto(s, 0, 0)
    sh.onto(s, 0, 0)
    for bx, by in ((40, 8), (42, 14), (8, 22), (38, 4), (9, 10)):
        s.put(bx, by, '#e6fbff')
    return s


# -------------------------------------------------------------- Tidal Trident
def tidal_trident():
    s = scenes.water(6, 'under')
    scenes.halo(s, 24, 10, 13, '#7fd0f0')
    sp = Sprite()
    B, BH, BL = '#3f8cff', '#a8dcff', '#1b4f96'
    sp.blob(["-1.4,-4 1.4,-4 1.4,17 -1.4,17"], *GOLD)                                                    # shaft
    sp.blob(["0,-7 9,-7 9,-4 0,-4"], B, BH, BL, both=True)                                               # cross bar
    sp.blob(["6,-6 7,-14 9,-17 11,-13 10.4,-6"], B, BH, BL, both=True)                                   # outer prongs
    sp.blob(["-1.8,-6 0,-18 1.8,-6"], B, BH, BL)                                                         # middle prong
    sp.blob(["-2.4,-4.6 2.4,-4.6 2.4,-2 -2.4,-2", "-2.4,8 2.4,8 2.4,10 -2.4,10"], *GOLD)                # collars
    sp.blob([E(0, -5.6, 1.6, 1.6)], '#eaf4ff', '#ffffff', '#9fc0e0')                                     # pearl
    sp.outline(OUT)
    sp.dot(0, 14, GOLD[2])
    sp.dot(0, 4, GOLD[2])
    sp.onto(s, 0, 1)
    for x, y in ((9, 6), (39, 6), (6, 14), (42, 15)):
        s.put(x, y, '#ffffff')
    sparkle(s, 12, 26, col('#ffffff'), col('#9fe6ff'))
    sparkle(s, 37, 24, col('#ffffff'), col('#9fe6ff'))
    return s


# ------------------------------------------------------------- Feast Blessing
def feast_blessing():
    s = scenes.water(6, 'under')
    _aura(s, [(8, '#fff0c8'), (12, '#8fd8e8'), (15, '#3f9fd8')], '#fff6e0', '#ffe9a8')
    sp = Sprite(48, 36, 0, 0, 1)
    F, FH, FL = '#ff9a4a', '#ffd08a', '#c85a2a'
    sp.blob(["32,18 39,11 40,18 39,25"], F, FH, FL)                                                      # tail
    sp.blob(["20,11 26,7 28,12", "21,25 26,28 27,24"], F, FH, FL)                                        # fins
    sp.blob([E(22.6, 18, 10.6, 6.6)], F, FH, FL, hd=2, ld=2)                                             # a fat fish
    sp.blob(["13,20 24,20.6 31,19 28,23.6 19,24.6"], '#fff0d8', '#ffffff', '#f0c8a0')                   # belly
    sp.outline(OUT)
    sp.img.rect(15, 15, 16, 16, col('#1a1020'))                                                           # eye
    sp.img.put(15, 15, col('#ffffff'))
    _lines(sp, ((20, 13, 20, 19), (25, 13, 26, 19), (34, 16, 38, 13), (34, 20, 38, 23)), FL)
    sp.onto(s, 0, 0)
    for x, y in ((9, 13), (8, 16), (10, 10)):
        s.put(x, y, '#ffffff')
    return s


# -------------------------------------------------------------- Mend Blessing
def mend_blessing():
    s = scenes.water(6, 'under')
    _aura(s, [(8, '#e8fff0'), (12, '#8fe8c8'), (15, '#3fb8a8')], '#f0fff8', '#b8ffe0')
    sp = Sprite(48, 36, 0, 0, 1)
    B, BH, BL = '#3fa8e8', '#a8e4ff', '#1b5fa6'
    sp.blob(["24,4 29,12 32.6,19 32,24 28.6,28.6 19.4,28.6 16,24 15.4,19 19,12"], B, BH, BL, hd=2, ld=2)   # a drop
    sp.blob(["22,14 26,14 26,17.6 29.6,17.6 29.6,21.6 26,21.6 26,25.4 22,25.4 22,21.6 18.4,21.6 18.4,17.6 22,17.6"], '#ffffff', None, '#d8f0e8')   # the healer's cross
    sp.outline(OUT)
    sp.img.put(20, 12, col('#ffffff'))
    sp.img.put(20, 13, col('#ffffff'))
    sp.onto(s, 0, 0)
    return s


# ----------------------------------------------------------------- Stone Helm
def stone_helm():
    s = scenes.earth(5, light=(24, 16, 15, '#5f8a48'))
    sp = Sprite()
    S, SH_, SL = '#9a96a0', '#c6c2cc', '#5f5a68'
    sp.blob(["0,-13 6,-11.6 10.6,-6 12,3 0,3"], S, SH_, SL, hd=2, ld=2, both=True)                      # dome
    sp.blob(["6,3 12,3 11,12 7.4,13"], S, SH_, SL, both=True)                                            # cheek guards
    sp.blob(["-1.6,-1 1.6,-1 1.6,10 -1.6,10"], S, SH_, SL)                                               # nose guard
    sp.blob(["0,-2 12.6,-1 12.6,3 0,3"], '#7a7582', '#a09aa8', '#4a4654', both=True)                     # brow band
    sp.blob(["-1.4,-16 1.4,-16 2,-12 -2,-12"], S, SH_, SL)                                               # crest
    sp.outline(OUT)
    _lines(sp, ((19, 8, 21, 12), (21, 12, 19, 15), (30, 7, 31, 11)), SL)                                 # cracks
    for x in (15, 19, 29, 33):
        sp.img.put(x, 19, col('#c6c2cc'))
    for x, y in ((14, 10), (15, 9), (15, 11), (33, 13), (34, 12)):                                       # moss
        sp.img.put(x, y, col('#5fbf4a'))
    sp.onto(s, 0, 1)
    return s


# ----------------------------------------------------------------- Thorn Whip
def thorn_whip():
    s = scenes.earth(5, light=(25, 16, 16, '#9ac86a'))
    sp = Sprite(48, 36, 0, 0, 1)
    V, VL = '#9be36c', '#2f7f34'
    prev = None
    pts = []
    for i in range(0, 60):                                                                               # a coiled vine
        t = i / 59
        a = 2.0 + t * 2.6 * math.pi
        r = 3 + 10 * t
        x, y = 25 + r * math.cos(a), 15 + r * .92 * math.sin(a)
        if prev:
            for dx, dy in ((0, 0), (1, 0), (0, 1), (1, 1)):
                sp.line(prev[0] + dx, prev[1] + dy, x + dx, y + dy, V)
        pts.append((x, y, a))
        prev = (x, y)
    m = {(x, y) for y in range(36) for x in range(48) if sp.img.p[y][x][3]}
    for x, y in m:
        if (x + 1, y + 1) not in m:
            sp.img.p[y][x] = col('#4fae3f')
    for x, y, a in pts[4::5]:                                                                            # thorns
        for k in (2.6, 3.6):
            sp.img.put(round(x + .5 + k * math.cos(a)), round(y + .5 + k * .92 * math.sin(a)), col('#fff0c0'))
    ex, ey = prev
    sp.blob([f"{ex-1.6},{ey-1} {ex+2.6},{ey} {ex+6},{ey+11} {ex+1.6},{ey+12}"], *WOOD, hd=2)            # handle
    sp.outline(OUT)
    sp.onto(s, 0, 0)
    return s


# ------------------------------------------------------------ Ironbark Shield
def ironbark_shield():
    s = scenes.earth(6, light=None)
    scenes.halo(s, 24, 17, 15, '#8fb06a')
    sp = Sprite()
    sp.blob(["0,-14 12,-13 12.6,-1 8,9 0,15.6"], '#8a8898', '#c8c6d4', '#4e4c5a', hd=2, ld=2, both=True)   # iron rim
    sp.blob(["0,-11 9.4,-10.4 9.8,-1.6 6,6.6 0,11.8"], '#7a5232', '#a87848', '#4a2f1c', both=True)     # bark face
    sp.outline(OUT)
    _lines(sp, ((18, 9, 18, 22), (21, 8, 21, 26), (27, 8, 27, 26), (30, 9, 30, 22), (24, 20, 24, 28)), '#4a2f1c')   # grain
    _lines(sp, ((19, 12, 20, 15), (28, 18, 29, 21)), '#a87848')
    sp.blob([E(0, -2, 3.6, 3.6)], '#8a8898', '#e6e4f0', '#4e4c5a')                                       # boss
    sp.blob([E(0, -2, 1.5, 1.5)], '#7fd85a', '#d8ffc0', '#2f8a3a')                                       # a living bud in it
    for x, y in ((13, 6), (34, 6), (13, 16), (34, 16), (24, 32), (18, 26), (29, 26)):                    # rivets
        sp.img.put(x, y, col('#ffffff'))
    sp.blob(["9,-15 13,-18 15,-15 12,-13"], '#5fbf4a', '#a6ea7a', '#2f7f34')                             # a leaf that never fell
    sp.onto(s, 0, 0)
    sparkle(s, 7, 8, col('#ffffff'), col('#d8ff8a'))
    sparkle(s, 41, 27, col('#ffffff'), col('#d8ff8a'))
    return s


# ------------------------------------------------------------- Thorn Blessing
def thorn_blessing():
    s = scenes.earth(6, light=None)
    _aura(s, [(8, '#e8f0b0'), (12, '#9ab85a'), (15, '#4f7a3a')], '#f0f8c8', '#c8e87a')
    sp = Sprite(48, 36, 0, 0, 1)
    B, BL = '#8a5a34', '#4a2f1c'
    for r, c in ((9.6, B), (8.6, B), (7.6, BL)):                                                         # a woven ring
        for a in range(0, 360, 2):
            sp.img.put(round(23.5 + r * math.cos(math.radians(a))), round(17.5 + r * .95 * math.sin(math.radians(a))), col(c))
    for a in range(0, 360, 36):                                                                          # thorns pointing out
        ca, sa = math.cos(math.radians(a)), math.sin(math.radians(a))
        cb, sb = math.cos(math.radians(a + 22)), math.sin(math.radians(a + 22))
        sp.blob([[(23.5 + 9 * cb - 1.6 * sb, 17.5 + 8.6 * sb + 1.6 * cb), (23.5 + 14 * ca, 17.5 + 13 * sa), (23.5 + 9 * ca + 1.2 * sa, 17.5 + 8.6 * sa - 1.2 * ca)]], '#f4e2b0', '#ffffff', '#b89a60')
    for a in (20, 140, 260):                                                                             # a few leaves
        ca, sa = math.cos(math.radians(a)), math.sin(math.radians(a))
        sp.blob([E(23.5 + 8.6 * ca, 17.5 + 8.2 * sa, 2.2, 1.6)], '#5fbf4a', '#a6ea7a', '#2f7f34')
    sp.outline(OUT)
    sp.onto(s, 0, 0)
    return s


# ------------------------------------------------------------- Stone Blessing
def stone_blessing():
    s = scenes.earth(6, light=None)
    _aura(s, [(8, '#e0f8f0'), (12, '#9ac8a8'), (15, '#4f7a5a')], '#f0fff8', '#b8ffd8')
    sp = Sprite(48, 36, 0, 0, 1)
    S, SH_, SL = '#9a96a0', '#c6c2cc', '#5f5a68'
    sp.blob(["17,29 18,14 21,7 26,5 30,9 31,18 32,29"], S, SH_, SL, hd=2, ld=2)                         # a standing stone
    sp.blob(["12,28 36,28 34,31 14,31"], '#4fae3f', '#9be36c', '#2a742c')                                # turf
    sp.outline(OUT)
    for segs in (((22, 12, 27, 12), (27, 12, 27, 16), (27, 16, 22, 16), (22, 16, 22, 20), (22, 20, 27, 20)), ((24, 23, 24, 26), (22, 24, 26, 24))):
        _lines(sp, segs, '#7dffc8')                                                                      # runes
    sp.img.put(20, 9, col('#ffffff'))
    sp.onto(s, 0, 0)
    return s


# ---------------------------------------------------------------- Talon Blade
def talon_blade():
    s = scenes.air(5, clouds=False, rock='right')
    scenes.cloud(s, 9, 6, 10)
    sp = Sprite(48, 36, 0, 0, 1)
    I, IH, IL = '#f0ead8', '#ffffff', '#b8ac90'
    sp.blob(["28,11 33,14 31,22 25,29 16,33 10,33 17,28 22,22 25,16"], I, IH, IL, hd=2, ld=2)           # a hooked claw of a blade
    sp.blob(["26,8 35,13 34,15.6 25,10.6"], *GOLD)                                                       # guard
    sp.blob(["31,3 36,5.6 33,12 28.6,9.6"], '#27365f', '#4a62a0', '#182240')                             # grip
    sp.blob([E(35, 3.4, 2, 2)], *GOLD)                                                                   # pommel
    sp.outline(OUT)
    _lines(sp, ((27, 14, 23, 23), (23, 23, 15, 31)), IL)
    _lines(sp, ((30, 6, 33, 8), (31, 4, 34, 6)), '#182240')
    sp.onto(s, 1, 0)
    for x0, y0, n in ((4, 20, 6), (6, 24, 5), (36, 28, 6)):
        s.rect(x0, y0, x0 + n, y0, '#ffffff')
    return s


# ---------------------------------------------------------------- Cloud Charm
def cloud_charm():
    s = scenes.air(6, clouds=False)
    scenes.halo(s, 24, 22, 14, '#3f6fc0')
    sp = Sprite(48, 36, 0, 0, 1)
    for x0, x1 in ((10, 23), (38, 25)):                                                                  # the cord
        sp.img.line(x0, 0, x1, 11, col('#e0483c'))
        sp.img.line(x0 + 1, 0, x1 + 1, 11, col('#a02a2a'))
    sp.blob([E(24, 12, 2.8, 2.8)], *GOLD)                                                                # ring
    sp.blob([E(15.6, 24, 5.6, 4.8), E(24, 20.6, 7, 6.4), E(32.4, 24, 5.6, 4.8), E(24, 26.6, 10, 4)], '#ffffff', '#ffffff', '#9fbce8', ld=2)   # the cloud
    sp.blob([E(24, 23.6, 2.6, 2.6)], '#3f8cff', '#a8dcff', '#1b4f96')                                    # sky stone
    sp.outline(OUT)
    sp.img.put(24, 12, col('#4a6fc0'))
    sp.img.put(23, 22, col('#ffffff'))
    sp.onto(s, 0, 1)
    return s


# ---------------------------------------------------------------- Storm Crown
def storm_crown():
    s = scenes.air(6, clouds=False)
    scenes.halo(s, 24, 16, 15, '#6f8fd8')
    sp = Sprite()
    S, SH_, SL = '#c8d0e0', '#ffffff', '#7a84a0'
    sp.blob(["0,3 12,3 11,10 0,11"], S, SH_, SL, hd=2, both=True)                                       # band
    sp.blob(["-2.6,3 0,-9 2.6,3"], S, SH_, SL)                                                           # points
    sp.blob(["3,3 6.4,-5 8.6,3", "8.6,3 12.6,-6 12,3"], S, SH_, SL, both=True)
    sp.blob([E(0, 7, 2, 2)], '#3f8cff', '#a8dcff', '#1b4f96')                                            # gems
    sp.blob([E(7.6, 7, 1.5, 1.5)], '#ffd24a', '#fff2a8', '#c8861e', both=True)
    sp.outline(OUT)
    sp.onto(s, 0, 4)
    b = Sprite(48, 36, 0, 0, 1)
    b.blob(["26,0 21,8 24.4,8 20.6,15 28,6.6 24.6,6.6 28.6,0"], '#ffe07a', '#ffffff', '#f6a82c')        # lightning strikes the middle point
    b.outline('#5a3a9a')
    b.onto(s, 0, 0)
    for x, y in ((10, 9), (38, 8), (7, 16), (41, 15)):
        s.put(x, y, '#ffffff')
    sparkle(s, 9, 28, col('#ffffff'), col('#e0f4ff'))
    sparkle(s, 40, 27, col('#ffffff'), col('#e0f4ff'))
    return s


# ------------------------------------------------------------- Rally Blessing
def rally_blessing():
    s = scenes.air(6, clouds=False)
    _aura(s, [(8, '#fff0c8'), (12, '#8fc0f0'), (15, '#4a8fdc')], '#ffffff', '#ffe9a8')
    sp = Sprite(48, 36, 0, 0, 1)
    sp.blob(["15,6 17.6,6 17.6,31 15,31"], *WOOD)                                                        # pole
    sp.blob(["17.6,7 35,9 30.6,14 35,19.6 17.6,20"], '#e0483c', '#ff8a70', '#a02a2a', hd=2)             # a banner in the wind
    sp.blob([E(16.3, 5, 2, 2)], *GOLD)                                                                   # finial
    sp.blob([_star(24.6, 13.6, 5, 3.6, 1.6, -math.pi / 2)], *GOLD)                                       # its star
    sp.outline(OUT)
    sp.onto(s, 0, 0)
    return s


# ------------------------------------------------------------ Finish Blessing
def finish_blessing():
    s = scenes.air(6, clouds=False)
    _aura(s, [(8, '#e8e0ff'), (12, '#9a8fe8', ), (15, '#5a5ac0')], '#ffffff', '#d8d0ff')
    sp = Sprite(48, 36, 0, 0, 1)
    sp.blob(["20.6,4 27.4,4 27.4,17 34,17 24,30.6 14,17 20.6,17"], '#ffd24a', '#fff2a8', '#e08a1c', hd=2, ld=2)   # the blow that ends it
    sp.outline(OUT)
    sp.img.line(23, 6, 23, 18, col('#ffffff'))
    sp.onto(s, 0, 0)
    for x, y0, y1 in ((12, 6, 12), (36, 6, 12), (9, 12, 16), (39, 12, 16)):                              # speed lines
        s.rect(x, y0, x, y1, '#ffffff')
    return s


# =====================================================================================================
# Crafting materials (the Junk tier): one humble thing per element, lying where it was found.
COAL = ('#0f0c14', '#1f1b27', '#2e2a37', '#474254', '#6f697d')          # crack, shade, body, lit face, edge


def _oval(cx, cy, rx, ry, deg=0.0):
    """A tilted ellipse, as points for `blob`."""
    ca, sa = math.cos(math.radians(deg)), math.sin(math.radians(deg))
    return [(cx + rx * math.cos(t) * ca - ry * math.sin(t) * sa, cy + rx * math.cos(t) * sa + ry * math.sin(t) * ca)
            for t in (i * math.pi / 10 for i in range(20))]


# ------------------------------------------------------------------- Charcoal
def charcoal():
    s = scenes.fire(7, volcano=None)
    s.disc(24, 31, 21, '#5a4f60', ry=5.4)                                                                # a heap of ash
    s.disc(23, 30, 17, '#7d7284', ry=3.6)
    for x in range(9, 38):                                                                               # the last glow on it
        for y in range(27, 36):
            d = ((x - 23.5) / 12) ** 2 + ((y - 32) / 3.4) ** 2
            if d <= .5 or (d <= 1 and (x + y) % 2 == 0):
                s.put(x, y, '#96545a')
    K0, K1, K2, K3, K4 = COAL
    for body, top, side, grain, cracks, hot in (
            ("7,27 8,20 13,15 24,11 28,13 29,19 25,25 15,30 9,30", "8,20 13,15 24,11 28,13 24,17 13,21", "24,17 28,13 29,19 25,25",
             ((9, 24, 23, 19), (10, 27, 23, 22)), ((13, 22, 13, 24), (18, 21, 18, 23), (15, 25, 15, 29), (21, 22, 21, 26), (17, 14, 19, 18)), ()),
            ("31,30 31,24 34,19 39,18 42,22 42,28 38,31", "31,24 34,19 39,18 42,22 38,23 34,25", "38,23 42,22 42,28 38,31",
             ((32, 28, 37, 26),), ((35, 25, 35, 29), (36, 19, 37, 22)), ()),
            ("15,34 16,29 20,26 27,25 31,28 32,32 30,35 20,35.4", "16,29 20,26 27,25 31,28 27,29.6 21,30.4", "27,29.6 31,28 32,32 30,35 26,35.4 27,32",
             (), (), ((17, 32, 20, 31), (20, 31, 23, 33), (23, 33, 26, 32), (20, 31, 19, 34), (26, 32, 29, 33), (24, 27, 25, 30)))):
        sp = Sprite(48, 36, 0, 0, 1)
        sp.blob([body], K2)
        sp.poly(side, K1)
        sp.blob([top], K3, K4, None)
        sp.outline(OUT)
        _lines(sp, grain, K1)                                                                            # split along the grain and across it
        _lines(sp, cracks, K0)
        _lines(sp, hot, FIRE['n'])
        for x, y in [(x, y) for y in range(36) for x in range(48) if sp.img.p[y][x] == FIRE['n']]:      # a hot crack warms the lump round it
            for q in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
                if sp.img.get(*q) in (col(K1), col(K2), col(K3)):
                    sp.img.put(q[0], q[1], '#6a1c2c')
        sp.onto(s, 0, -1)
    for x, y, k in ((20, 30, 'y'), (23, 32, 'y'), (17, 31, 'r'), (29, 32, 'r'), (19, 33, 'r'), (24, 26, 'r'),   # the crack's hot heart and cool ends
                    (30, 21, 'y'), (33, 15, 'n'), (29, 9, 'r'), (12, 31, 'n'), (37, 32, 'r')):           # sparks, and embers in the ash
        s.put(x, y, FIRE[k])
    return s


# ------------------------------------------------------------------ Driftwood
def driftwood():
    s = scenes.water(7, 'shore')
    for x in range(12, 48):                                                                              # the last wave still runs back round it
        edge = min(35, int(20.5 + (x - 12) * .5 + math.sin(x * .7) * .8))
        s.rect(x, 20, x, edge - 1, '#a8d2cc')
        for y in range(20, edge - 1):
            if (x * 3 + y * 5) % 11 == 0:
                s.put(x, y, '#c4e4de')
        s.put(x, edge, '#ffffff' if x % 6 else '#a8d2cc')
        if x % 2 == 0 and edge > 21:
            s.put(x, edge - 1, '#eaf8f6')
    scenes.shadow(s, 18, 33, 13, '#bfa670')
    sp = Sprite(48, 36, 0, 0, 1)
    DW = ('#d2c7b4', '#f1eadb', '#a39078')
    sp.blob(["19,22.4 22.6,17.6 26.6,13.6 30,9.6 32.2,9 32.6,10.8 29.6,15.6 26.6,19.6 25,22", "36,21.2 37,18 38.6,18.2 38.4,21.4"], *DW)   # broken branches
    sp.blob(["5,22.6 10,22 16,22.6 22,22 28,21 34,21 40,21.6 44.6,23 45.4,24.2 44,25.4 39,26.4 33,27.6 26,29 18,30 10,30.4 5.6,30", E(5.6, 26.3, 2.6, 4)],
            *DW, hd=2, ld=2)
    sp.blob([E(5.6, 26.3, 2.4, 3.8)], '#e6dcc8', '#f8f2e6', '#b8a98f')                                   # the broken end, gone hollow
    sp.blob([E(5.8, 26.6, 1.2, 2)], '#5a4a40')
    sp.blob([E(31, 24.4, 3, 2.2)], DW[2], None, DW[1])                                                   # the knot hole
    sp.blob([E(31, 24.4, 1.8, 1.2)], '#4a3c34')
    sp.outline(OUT)
    _lines(sp, ((9, 25, 17, 25), (12, 28, 22, 27), (20, 24, 26, 23), (35, 23, 42, 23), (35, 25, 39, 25), (24, 17, 28, 12), (10, 23, 14, 23), (22, 26, 27, 25)), '#9a8468')   # grain
    sp.img.put(31, 24, col('#2c211c'))
    sp.onto(s, 0, 2)
    return s


# --------------------------------------------------------------------- Pebble
def pebble():
    s = scenes.earth(7, light=(24, 18, 15, '#5f8a48'))
    s.disc(24, 31.5, 20, '#3f7239', ry=3.4)                                                              # moss
    s.disc(22, 30.6, 16, '#5a9a44', ry=1.8)
    s.dots(((4, 30), (9, 32), (16, 33), (28, 34), (38, 32), (42, 31), (19, 34)), '#7fbf5a')
    GREY, SLATE, BROWN, TAN = ('#a19da8', '#cbc7d1', '#66616f'), ('#73707f', '#9c99a9', '#484552'), ('#9a7354', '#c49c78', '#664832'), ('#c2a98a', '#e6d5ba', '#8a7458')
    for cx, cy, rx, ry, deg, tones in ((25, 15.6, 4.8, 3.4, -10, TAN), (17.6, 21.2, 5.6, 3.9, 14, SLATE), (30.4, 21.6, 6, 4, -12, BROWN),
                                       (11.6, 28, 5.2, 3.7, -8, BROWN), (35.8, 28.2, 5.4, 3.7, 10, SLATE), (23.6, 28.2, 6.8, 4.4, 0, GREY),
                                       (31, 32.2, 2.6, 1.8, 0, TAN), (6, 31.4, 2.2, 1.6, 0, GREY)):
        sp = Sprite(48, 36, 0, 0, 1)
        sp.blob([_oval(cx, cy, rx, ry, deg)], *tones, hd=2)
        sp.outline(OUT)
        sp.img.put(int(cx - rx * .45), int(cy - ry * .5), col('#ffffff'))                                # each one worn smooth
        sp.onto(s, 0, 0)
    return s


# -------------------------------------------------------------------- Feather
def feather():
    s = scenes.air(7, clouds=False)
    sp = Sprite(48, 36, 0, 0, 1)
    sp.blob(["6,25 13,25 13,26 6,26"], '#e4e8f0', None, None)                                            # quill
    sp.blob([E(13.4, 23.6, 1.3, 1.1), E(15.6, 28.2, 1.5, 1.2), E(12.8, 27, 1.2, 1)], '#f4f6fa')         # down at its foot
    up = sp.blob(["14.1,22 19.5,19 25.6,16 32.6,12.1 38.1,9.1 42.5,7.5 39.5,10.6 34.9,14.8 27.9,19.8 21.1,23.2 14.5,25 12.8,25.2"], '#f4f6fa', '#ffffff', '#cdd4e0')
    low = sp.blob(["12.8,25.2 14.5,25 21.1,23.2 27.9,19.8 34.9,14.8 39.5,10.6 42.5,7.5 41.6,12.7 38.1,18.6 31.1,24.9 23.1,28.4 14.9,28.4"], '#dfe4ee', '#f4f6fa', '#a9b3c6')
    for x, y in up | low:                                                                                # grey toward the tip
        t = (x - 13) * .76 - (y - 25) * .65
        if t > 26 or (t > 22 and (x + y) % 2 == 0):
            sp.img.p[y][x] = col('#aab4c8' if (x, y) in low else '#c6cedc')
    split = sp.mask(["34,23.4 35.4,21.8 31,20.4", "26.6,14 28.4,13 27.4,18.4", "24.6,28.6 26.2,27.6 22.6,25"])   # where the vane has parted
    for x, y in split:
        sp.img.clear(x, y)
    sp.outline(OUT)
    for x, y in up - low - split:                                                                        # barbs
        if x % 3 == 0:
            sp.img.p[y][x] = col('#cdd4e0')
    for x, y in low - split:
        if (x - 2 * y) % 6 == 0:
            sp.img.p[y][x] = col('#b9c2d2')
    p = _pts("12.8,25.2 14.5,25 21.1,23.2 27.9,19.8 34.9,14.8 39.5,10.6 42.5,7.5")
    for a, b in zip(p, p[1:]):
        sp.img.line(a[0], a[1], b[0], b[1], col('#8792a8'))                                              # shaft
    sp.onto(s, 0, -5)
    for x0, y0, n in ((4, 9, 6), (7, 13, 4), (36, 21, 6)):                                               # the wind it rides
        s.rect(x0, y0, x0 + n, y0, '#ffffff')
    return s


# ------------------------------------------------------------ Elemental Totem
def elemental_totem():
    """What the Forge makes of the four materials: a driftwood post with a pebble for a head, charcoal
    eyes that glow and a feather on top. The four elements light the dark behind it, one a corner."""
    s = scenes.Img(48, 36)
    s.bands([(0, '#1c1830'), (14, '#241d3a'), (26, '#2c2440')])
    for cx, cy, c in ((4, 4, '#7a2a3c'), (44, 4, '#234a80'), (4, 32, '#2c5a38'), (44, 32, '#5a6688')):
        scenes.halo(s, cx, cy, 15, c)
    for cx, cy, c in ((3, 3, '#c8482e'), (45, 3, '#3f86d0'), (3, 33, '#4f9a48'), (45, 33, '#b8c8e8')):
        scenes.halo(s, cx, cy, 7, c)
    s.rect(0, 33, 47, 35, '#15121f')
    scenes.halo(s, 24, 17, 12, '#3a3054')
    sp = Sprite(48, 36, 0, 0, 1)
    DW = ('#a58a6a', '#cdb690', '#6f5a44')
    sp.blob(["17,33 31,33 30,35 18,35"], '#4a4656', '#7a7590', '#2a2733')                                # iron foot
    sp.blob(["19.6,17 28.4,17 29.4,33 18.6,33"], *DW, hd=2)                                              # the driftwood post
    sp.blob(["12,21 19.6,19.6 19.6,23.6 12.6,24.6"], *DW)                                                # its arms
    sp.blob(["28.4,19.6 36,21 35.4,24.6 28.4,23.6"], *DW)
    sp.blob([_oval(24, 11.6, 8.2, 6.4, 0)], '#a19da8', '#cbc7d1', '#66616f', hd=2)                       # the pebble head
    sp.blob(["23,1 26.4,0.4 27.6,3.4 26,7 23.6,7.4"], '#f4f6fa', '#ffffff', '#aab4c8')                   # the feather
    sp.outline(OUT)
    _lines(sp, ((20, 21, 28, 21), (20, 26, 28, 26), (21, 30, 27, 30)), DW[2])                            # carved rings
    sp.img.line(25, 1, 25, 7, col('#8f97ac'))
    for x in (20, 26):                                                                                   # charcoal eyes, lit from inside
        sp.img.rect(x, 10, x + 2, 12, col('#1a1020'))
        sp.img.put(x + 1, 11, FIRE['y'])
        sp.img.put(x + 1, 12, FIRE['n'])
    sp.img.rect(22, 15, 26, 15, col('#484552'))                                                          # a set mouth
    for (x, y), c in (((16, 22), '#e0402a'), ((32, 22), '#6fc3ff'), ((24, 24), '#7fd85a'), ((24, 28), '#ffffff')):   # a gem of each element
        sp.img.put(x, y, col(c))
    sp.onto(s, 0, 0)
    for x, y in ((9, 12), (39, 13), (11, 28), (37, 27)):
        sparkle(s, x, y, hx('#ffffff'), hx('#b8a8e8'))
    return s

# ---------------------------------------------------------------- the Basic and Uncommon items
# (drafted with tools/art/draft.mjs)
def ember_dagger():
    s = scenes.fire(8, volcano=None)
    scenes.halo(s, 27, 15, 14, '#7a2a3c')
    sp = Sprite(48, 36, 0, 0, 1)

    def P(t, w):
        return (10 + .743 * t + .669 * w, 31 - .669 * t + .743 * w)

    def T(x, y):
        return (x + .5 - 10) * .743 - (y + .5 - 31) * .669

    def L(a, b, c):
        sp.img.line(round(a[0]), round(a[1]), round(b[0]), round(b[1]), col(c))

    BL = ('#5a5668', '#8a8598', '#34303f')
    BR = ('#9a6630', '#d89a4a', '#5a3216')
    blade = [P(14, -4.1), P(28, -3.5), P(40.5, 0), P(28, 3.5), P(14, 4.1)]
    guard = [P(12.3, -6.8), P(14.5, -6.8), P(14.5, 6.8), P(12.3, 6.8)]
    grip = [P(2, -2.4), P(12.4, -2.4), P(12.4, 2.4), P(2, 2.4)]
    sp.blob([blade], *BL, hd=1, ld=1)                                                                    # iron blade
    gm = sp.blob([guard, E(*P(13.4, -6.8), 1.6, 1.6), E(*P(13.4, 6.8), 1.6, 1.6)], *BR)                 # slim bronze guard
    pm = sp.blob([grip], '#5d3b2c', '#84584a', '#35211a')                                                # leather grip
    for x, y in pm:                                                                                      # the wrap, in even bands
        if int(T(x, y)) % 3 == 0:
            sp.img.p[y][x] = col('#35211a')
    sp.blob([E(*P(.2, 0), 3.0, 3.0)], '#4a4656', '#8a8598', '#2a2733')                                   # round pommel
    bm = sp.mask([blade])
    near = ((1, 0), (-1, 0), (0, 1), (0, -1))
    edge = {(x, y) for x, y in bm - gm if any((x + dx, y + dy) not in bm and (x + dx, y + dy) not in gm for dx, dy in near)}
    for x, y in bm - gm - edge:                                                                          # heat bleeding inward
        if any((x + dx, y + dy) in edge for dx, dy in near) and (x + y) % 2 == 0:
            sp.img.p[y][x] = col(FIRE['R'])
    for x, y in edge:                                                                                    # the ember edge
        hot = T(x, y) > 34 or (x * 2 + y) % 5 == 0
        sp.img.p[y][x] = col(FIRE['y'] if hot else FIRE['n'])
    sp.outline(OUT)
    L(P(16.5, 0), P(32, 0), BL[2])                                                                       # fuller
    L(P(17, -1.4), P(31, -1.2), BL[1])
    gx, gy = P(13.4, 0)
    sp.img.put(round(gx), round(gy), FIRE['n'])                                                          # an ember set in the guard
    px_, py_ = P(.2, 0)
    sp.img.put(int(px_) - 1, int(py_) - 1, col('#c8c4d4'))                                              # glint on the pommel
    sp.onto(s, 0, 0)
    for x, y, k in ((43, 9, 'y'), (36, 1, 'n'), (44, 4, 'W'), (33, 4, 'r'), (41, 15, 'n'), (12, 14, 'y'), (8, 20, 'r')):
        s.put(x, y, FIRE[k])
    sparkle(s, 44, 12, col('#ffffff'), FIRE['y'])
    return s


def magma_plate():
    s = scenes.fire(5, volcano=None)
    scenes.halo(s, 24, 17, 16, '#7a2a40')
    scenes.halo(s, 24, 17, 11, '#9a3446')
    sc = .86
    sp = Sprite(48, 36, 24, 18, sc)
    K0, K1, K2, K3, K4 = COAL
    torso = "0,-10 5,-10 9,-7 9.6,-1 8.6,6 7.6,11 5,14 0,15"
    paul = "6,-10.6 11.6,-11.4 15.8,-8.6 16.6,-3.4 13,-2.4 8,-4"
    collar = "0,-14 3.2,-14.6 6.4,-12.8 6.4,-9 0,-8.4"
    sp.blob([torso], K2, K3, K1, hd=2, ld=2, both=True)                                                  # the breastplate
    sp.blob([paul], K2, K4, K1, hd=1, ld=2, both=True)                                                   # wide shoulders
    sp.blob([collar], K2, K4, K1, both=True)                                                             # raised collar
    sp.blob([E(0, -11.6, 3, 1.6)], '#120c14')                                                            # the neck opening
    sp.outline(OUT)
    body = {col(K1), col(K2), col(K3), col(K4)}
    g = Sprite(48, 36, 24, 18, sc)
    for seg in ("0,-8 0,14", "0,-1 3.5,1.2 8.6,-2", "0,6.4 3,7.6 7.6,5", "3.5,1.2 4.6,4",
                "6.6,-9.6 8.4,-3.8", "0,-8.6 5.6,-8.6"):
        p = _pts(seg)
        for a, b in zip(p, p[1:]):
            g.line(a[0], a[1], b[0], b[1], FIRE['n'], both=True)
    hot = [(x, y) for y in range(36) for x in range(48) if g.img.p[y][x][3] and sp.img.p[y][x] in body]
    for x, y in hot:                                                                                     # magma in the seams
        sp.img.p[y][x] = FIRE['n']
    for x, y in hot:
        if (x * 3 + y) % 5 == 0:
            sp.img.put(x, y, FIRE['y'])
    for x, y in hot:                                                                                     # the seam's lower lip glows faintly
        if sp.img.get(x, y + 1) in body:
            sp.img.put(x, y + 1, '#5a1c2c')
    sp.onto(s, 0, 0)
    for x, y, k in ((6, 8, 'y'), (41, 6, 'n'), (8, 20, 'r'), (40, 19, 'y'), (19, 2, 'n'), (30, 1, 'r'), (43, 13, 'r')):
        s.put(x, y, FIRE[k])
    return s


def kindle_blessing():
    s = scenes.fire(6, volcano=None)
    _aura(s, [(8, '#f08a4a'), (12, '#b8402e'), (15, '#6a2234')], '#ffe9a8', '#ffb347')
    sp = Sprite(48, 36, 0, 0, 1)
    WD, WH, WL = WOOD
    sp.blob(["13.6,30.6 33.4,21.6 34.6,23.8 14.8,32.8"], WD, WH, WL)                                    # two crossed sticks
    sp.blob(["34.4,30.6 14.6,21.6 13.4,23.8 33.2,32.8"], WD, WH, WL)
    sp.blob(["24,7 27,11 29.4,15 30,19 28.6,22.6 25.6,24.6 22.4,24.6 19.4,22.6 18,19 18.6,15 20.4,12 21.6,14.4 22.6,10"],
            FIRE['r'], '#ff7a5a', FIRE['R'])                                                            # the small flame they feed
    sp.blob(["24,11.4 26.4,15 27.6,18.4 27,21.6 25,23.2 23,23.2 21,21.6 20.4,18.6 21.6,16.4 22.6,17.4 23,14"], FIRE['n'])
    sp.blob(["24,16 25.8,18.8 26,21.2 24.8,22.6 23.2,22.6 22,21.2 22.2,18.8"], FIRE['y'])
    sp.blob([E(24, 21.2, 1, 1.2)], FIRE['W'])
    sp.outline(OUT)
    for x, y in ((14, 31), (33, 31), (33, 22), (14, 22)):                                               # pale cut ends
        sp.img.put(x, y, col('#e0b880'))
    sp.onto(s, 0, 0)
    for x, y, k in ((20, 6, 'y'), (28, 4, 'n'), (17, 10, 'r'), (31, 9, 'y'), (24, 3, 'W')):             # sparks
        s.put(x, y, FIRE[k])
    return s


def flame_lash():
    s = scenes.fire(3, volcano='left')
    scenes.halo(s, 25, 17, 16, '#3a1840')
    BANDS = (('#e0402a', '#ff7a3a', '#8a1c2a'), ('#f6602a', '#ffa040', '#a82a2a'),
             ('#f68a2c', '#ffd24a', '#c0402a'), ('#ffd24a', '#fff6c8', '#e0702a'))

    def lash(path, tongue_every=0):
        sp = Sprite(48, 36, 0, 0, 1)
        tmap = {}
        for i, (x, y, t) in enumerate(path):
            if t < .3:
                offs = ((0, 0), (1, 0), (0, 1), (1, 1), (-1, 0), (0, -1))
            elif t < .92:
                offs = ((0, 0), (1, 0), (0, 1), (1, 1))
            else:
                offs = ((0, 0), (1, 0)) if t < .97 else ((0, 0),)
            bx, by = int(math.floor(x)), int(math.floor(y))
            for dx, dy in offs:
                tmap[(bx + dx, by + dy)] = t
            if tongue_every and i % tongue_every == 12 and t < .55:       # a few flames licking up
                tmap[(bx, by - 2)] = min(1, t + .3)
                tmap[(bx, by - 3)] = min(1, t + .4)
        m = set(tmap)
        for (x, y), t in tmap.items():
            base, hi, lo = BANDS[min(3, int(t * 4))]
            dl = (x - 1, y - 1) not in m
            dd = (x + 1, y + 1) not in m
            c = base if (dl and dd) else hi if dl else lo if dd else base
            sp.img.put(x, y, hx(c))
        sp.outline(OUT)
        return sp

    coil = []
    for i in range(301):                                                   # the loose coil, spiralling inward
        u = i / 300
        a = math.radians(150 - 490 * u)
        r = 13.5 - 10 * u
        coil.append((23 + 1.1 * r * math.cos(a), 18.5 + .78 * r * math.sin(a), .7 * u))
    x0, y0 = coil[-1][0], coil[-1][1]
    P = ((x0, y0), (x0 + 1.4, y0 - 3.8), (40, 15), (43, 4))
    tail = []
    for i in range(1, 101):                                                # the tail flicking up and out
        v = i / 100
        b = ((1 - v) ** 3, 3 * (1 - v) ** 2 * v, 3 * (1 - v) * v * v, v ** 3)
        tail.append((sum(b[k] * P[k][0] for k in range(4)), sum(b[k] * P[k][1] for k in range(4)), .7 + .3 * v))

    lash(coil, tongue_every=34).onto(s, 0, 0)

    h = Sprite(48, 36, 0, 0, 1)
    h.blob(["1.2,32.2 3.8,34.8 11.8,26.8 9.2,24.2"], '#5d3b2c', '#84584a', '#35211a')   # leather handle
    h.blob(["8.2,25.4 10.4,23.2 12.6,25.4 10.4,27.6"], *GOLD)                              # brass ring
    h.blob([E(2.2, 34, 1.5, 1.5)], *GOLD)                                                  # pommel
    h.outline(OUT)
    h.img.line(9, 27, 12, 24, col('#c8861e'))
    _lines(h, ((3, 30, 5, 32), (5, 28, 7, 30)), '#35211a')
    h.onto(s, 0, 0)

    lash(tail).onto(s, 0, 0)

    sparkle(s, 44, 2, hx('#ffffff'), FIRE['y'])
    for x, y, k in ((40, 7, 'n'), (46, 6, 'y'), (38, 3, 'r'), (36, 8, 'y'), (8, 12, 'n'), (20, 5, 'r')):
        s.put(x, y, FIRE[k])
    return s


def pyre_blessing():
    s = scenes.fire(6, volcano=None)
    _aura(s, [(8, '#f0a060'), (12, '#9a3040'), (15, '#561830')], '#ffd8a0', '#ffb347')
    fl = Sprite(48, 36, 0, 0, 1)
    fl.blob(["18.4,27 16.2,24.4 15.6,21 16,17.6 15.4,13.6 14.8,9.6 17.6,12.4 20.4,15.4 21,11.6 22.6,7.4 24,3.4 25.4,7.4 27,11.6 27.6,15.4 30.4,12.4 33.2,9.6 32.6,13.6 32,17.6 32.4,21 31.8,24.4 29.6,27"],
            FIRE['r'], '#ff6a4a', FIRE['R'])                                                             # three-tongued flame
    fl.blob(["19.8,27 18.2,24 18,20.6 18.4,17.4 21,19.4 22.4,14.6 24,9 25.6,14.6 27,19.4 29.6,17.4 30,20.6 29.8,24 28.2,27"],
            FIRE['n'], FIRE['y'], FIRE['r'])
    fl.blob(["21.4,27 20.6,23.6 22.4,19.6 24,15 25.6,19.6 27.4,23.6 26.6,27"], FIRE['y'], FIRE['W'], FIRE['n'])
    fl.blob([E(24, 24, 1.6, 2)], FIRE['W'])                                                              # white-hot heart
    fl.outline(OUT)
    fl.onto(s, 0, 0)
    BARK = ('#7a4a2a', '#a8703f', '#4a2c18')
    END = ('#e6c08a', '#fff0c8', '#b07c48')
    for x0, x1, y0, y1 in ((18, 30, 24.4, 28.4), (15, 33, 28.2, 32.2)):                                  # upper log, then the lower one in front
        lg = Sprite(48, 36, 0, 0, 1)
        lg.blob([f"{x0},{y0} {x1},{y0} {x1},{y1} {x0},{y1}"], *BARK)
        cy = (y0 + y1) / 2
        for cx in (x0 - .6, x1 + .6):
            lg.blob([E(cx, cy, 2.1, 2.1)], *END)                                                         # round cut ends
        lg.outline(OUT)
        yy = int(cy)
        lg.img.line(int(x0) + 3, yy, int(x1) - 3, yy, col(BARK[2]))                                      # bark grain
        for cx in (x0 - .6, x1 + .6):
            lg.img.put(int(cx), yy, col('#6a3c1e'))                                                      # heart of the wood
        lg.onto(s, 0, 0)
    for x, y, k in ((19, 5, 'y'), (29, 4, 'n'), (21, 2, 'r'), (27, 6, 'y'), (13, 7, 'n'), (35, 7, 'r')):  # sparks
        s.put(x, y, FIRE[k])
    return s


def blaze_blessing():
    s = scenes.fire(6, volcano=None)
    _aura(s, [(8, '#7a2a3c'), (12, '#5c1d48'), (15, '#3a1644')], '#ffc890', '#ffb04a')
    sp = Sprite(48, 36, 0, 0, 1)
    sp.blob(["27,7.4 22,9.6 16.6,12.6 19.4,13.8 12.6,17.6 16.4,18.8 10,24.6 14,24.6 10,29.4 16,26.6 18.6,27.2 21.4,24 25,22 30,18.6 34.8,14.4"],
            FIRE['r'], '#ff6a4a', FIRE['R'], hd=1, ld=2)                                              # the tail: three tongues of flame
    sp.blob(["28,8.6 23,11.6 19,15.4 21.4,15.8 15.4,22 19.6,20.8 17,25 22,21.6 27,19 32,16"],
            FIRE['n'], FIRE['y'], FIRE['r'])                                                          # its hotter core
    sp.blob(["29,9.8 25,12.6 21.6,17 26,16.4 30.4,15"], FIRE['y'], FIRE['W'], FIRE['n'])
    sp.blob([E(30.4, 12, 4.8, 4.8)], FIRE['y'], FIRE['W'], FIRE['n'], hd=2, ld=1)                     # the blazing head
    sp.blob([E(29.8, 11.4, 2.6, 2.6)], FIRE['W'], '#ffffff', FIRE['W'])
    sp.outline(OUT)
    sp.img.put(29, 10, hx('#ffffff'))
    sp.img.put(28, 11, hx('#ffffff'))
    sp.onto(s, 1, 1)
    for x, y, k in ((12, 22, 'n'), (14, 30, 'y'), (37, 10, 'y'), (38, 18, 'n'), (20, 11, 'y')):
        s.put(x, y, FIRE[k])
    return s


def pearl_ring():
    s = scenes.water(4, 'under')
    scenes.halo(s, 24, 15, 14, '#2a7aa0')
    scenes.shadow(s, 24, 33, 10, '#a8946a')
    sp = Sprite(48, 36, 0, 0, 1)
    AG, AGH, AGL = '#b8c0d0', '#eef2fa', '#6e7690'
    sp.blob([E(24, 24, 11.6, 9.4)], AG, AGH, AGL, hd=2, ld=1)                                          # the band
    sp.blob([E(24, 24.4, 9, 7)], '#7e86a0', None, None)                                                # its inside, seen from above
    sp.erase([E(24, 23.4, 8.2, 5.8)])                                                                  # the hole
    sp.blob(["20,12.6 28,12.6 26.8,16.4 21.2,16.4"], '#8a92a8', '#c8cede', '#575e74')                  # the cup of the setting
    sp.outline(OUT)
    for x, y in ((15, 20), (14, 22), (16, 19)):                                                         # shine on the band
        sp.img.put(x, y, col('#ffffff'))
    sp.onto(s, 0, 0)
    pe = Sprite(48, 36, 0, 0, 1)
    pe.blob([E(24, 7.6, 5.8, 5.8)], '#ece8f0', '#ffffff', '#b4aac4', hd=2, ld=2)                       # the pearl
    pe.outline(OUT)
    for x, y in ((26, 10), (27, 9), (25, 11)):                                                          # a pink sheen low on it
        pe.img.put(x, y, col('#f0d4e2'))
    for x, y in ((21, 4), (22, 4), (21, 5)):                                                            # soft highlight
        pe.img.put(x, y, col('#ffffff'))
    pe.onto(s, 0, 0)
    for x, y in ((19, 12), (28, 12)):                                                                   # claws over its sides
        s.put(x, y, '#c8cede')
        s.put(x, y - 1, '#8a92a8')
    sparkle(s, 37, 14, col('#ffffff'), col('#d8f6ff'))
    for bx, by in ((9, 7), (11, 3), (39, 5), (41, 9), (8, 20)):
        s.put(bx, by, '#e6fbff')
    return s


def wave_buckler():
    s = scenes.water(5, 'under')
    sp = Sprite()
    R, RH, RL = '#5878a8', '#9ab8e0', '#2c4470'
    sp.blob([E(0, 0, 12.6, 12.6)], R, RH, RL, hd=2, ld=2)                                              # blue steel rim
    face = sp.blob([E(0, 0, 9.8, 9.8)], '#163a78', '#1f4a90', '#0f2a5a', hd=1, ld=1)                   # deep blue face
    base = _pts("-11,2 -11,-1 -9,-5 -6,-7.6 -2,-7.8 1.4,-6 2.4,-3.4 0.8,-1.8 -0.4,-3.6 -2.6,-3.8 -4.4,-2.6 "
                "-4.8,-0.6 -3.8,1.6 -1,3 3,3 8,1.2 11,0 11,11 -11,11")
    WAVE = [(x - 1, y - 1) for x, y in base]
    wave = sp.mask([WAVE]) & face
    for x, y in wave:                                                                                  # blue water under a white crest
        if (x, y - 1) not in wave or (x, y - 2) not in wave:
            c = '#ffffff'
        elif (x, y - 3) not in wave:
            c = '#a8d0f8'
        elif (x + 1, y + 1) not in wave:
            c = '#2a5aa8'
        else:
            c = '#3a72c4'
        sp.img.p[y][x] = hx(c)
    sp.outline(OUT)
    for x, y in sp.mask([E(0, 0, 10.4, 10.4)]) - sp.mask([E(0, 0, 9.8, 9.8)]):                         # groove between rim and face
        sp.img.p[y][x] = hx('#1c2c4c')
    for a in range(0, 360, 45):                                                                        # rivets on the rim
        ca, sa = math.cos(math.radians(a + 22.5)), math.sin(math.radians(a + 22.5))
        sp.dot(11.5 * ca, 11.5 * sa, '#e8f4ff')
    _lines(sp, ((15, 26, 19, 25), (21, 27, 26, 26), (28, 25, 32, 23)), '#7aa8e8')                     # swells in the water
    sp.dots(((-2.4, -2.8), (-1.4, -2)), '#ffffff')                                                    # foam claw at the tip
    sp.onto(s, 0, 0)
    b = Sprite()
    b.blob([E(2.4, 1.4, 3.2, 3.2)], '#9ab0d0', '#eef6ff', '#40587e')                                   # the boss
    b.outline(OUT)
    b.dot(1.2, 0.2, '#ffffff')
    b.onto(s, 0, 0)
    for bx, by in ((6, 8), (41, 6), (8, 26), (40, 24), (42, 14)):
        s.put(bx, by, '#e6fbff')
    return s


def spring_blessing():
    s = scenes.water(6, 'under')
    _aura(s, [(8, '#b8e6f8'), (12, '#6fc0e8'), (15, '#2f86c8')], '#e9fbff', '#9fe6ff')
    sp = Sprite(48, 36, 0, 0, 1)
    W1, W2, W3 = '#2f8fdc', '#a8e4ff', '#1b5fa6'
    ARC = '#3f9fe8'
    sp.blob([E(24, 28.4, 10, 2.6)], W1, W2, W3)                                                         # the pool it falls into
    for sd in (-1, 1):                                                                                   # the jet curling over to both sides
        prev = None
        for i in range(28):
            t = i / 27
            x, y = 23.5 + sd * (1 + 9 * t), 7.6 - 4 * t + 12 * t * t
            if prev:
                if t < .6:
                    offs = ((0, 0), (1, 0), (0, 1), (1, 1), (0, 2), (1, 2))
                elif t < .9:
                    offs = ((0, 0), (1, 0), (0, 1), (1, 1))
                else:
                    offs = ((0, 0), (1, 0), (0, 1))
                for dx, dy in offs:
                    sp.line(prev[0] + dx, prev[1] + dy, x + dx, y + dy, ARC)
            prev = (x, y)
    arc = {(x, y) for y in range(36) for x in range(48) if sp.img.p[y][x] == hx(ARC)}
    for x, y in arc:                                                                                     # white crest on top, shade beneath
        if (x, y - 1) not in arc:
            sp.img.p[y][x] = hx('#ffffff')
        elif (x, y + 1) not in arc:
            sp.img.p[y][x] = hx(W3)
    sp.blob(["22.2,27 25.8,27 25.2,8 22.8,8"], ARC, '#ffffff', W3)                                      # the rising jet
    sp.blob([E(24, 7, 3.2, 2.2)], '#ffffff', '#ffffff', '#bfe8ff')                                      # its crown of foam
    sp.blob([E(14, 19.6, 1, 1.3), E(34, 19.6, 1, 1.3),
             E(14.4, 23, .8, 1), E(33.6, 23, .8, 1)], W2, '#ffffff', W1)                                # drops falling
    sp.outline(OUT)
    for x, y in ((13, 26), (16, 26), (14, 25), (32, 26), (35, 26), (34, 25)):                            # where they splash
        sp.img.put(x, y, hx('#ffffff'))
    for a in range(25, 156, 8):                                                                          # a ripple spreading
        ca, sa = math.cos(math.radians(a)), math.sin(math.radians(a))
        sp.img.put(round(23.5 + 6.8 * ca), round(28.4 + 1.5 * sa), hx(W2))
    sp.img.put(23, 13, hx('#ffffff'))
    sp.img.put(23, 18, hx('#ffffff'))
    sp.onto(s, 0, 0)
    return s


def frost_spear():
    s = scenes.water(6, 'under')
    for y in range(36):                                                                                  # sink it into cold deep water
        for x in range(48):
            s.p[y][x] = scenes.blend(s.p[y][x], '#0b1838', .58)
    scenes.halo(s, 35, 11, 13, '#1f3f74')
    scenes.halo(s, 36, 10, 7, '#2a5594')

    sx, sy, ex, ey = 3.5, 33.5, 45.0, 2.5
    L = math.hypot(ex - sx, ey - sy)
    dx, dy = (ex - sx) / L, (ey - sy) / L
    nx, ny = -dy, dx                                                                                     # perpendicular (points down-right)

    def P(t, w=0.0):
        return (sx + dx * t + nx * w, sy + dy * t + ny * w)

    def band(t0, t1, w):
        return [P(t0, -w), P(t1, -w), P(t1, w), P(t0, w)]

    def seg(t0, w0, t1, w1, c):
        a, b = P(t0, w0), P(t1, w1)
        sp.img.line(round(a[0]), round(a[1]), round(b[0]), round(b[1]), col(c))

    sp = Sprite(48, 36, 0, 0, 1)
    WD = ('#d8c49a', '#f4e8cc', '#a08a62')
    CORD = ('#4f9cf0', '#b8e2ff', '#2058b0')
    ICE = ('#5fb4ec', '#c8f0ff', '#2a6cb8')
    sp.blob([band(0, 31, 1.9)], *WD)                                                                     # pale shaft
    sp.blob([band(0, 2.6, 2.2)], '#9fc8e8', '#e4f8ff', '#4f7fae')                                        # ice-capped butt
    head = [P(29.6, 0), P(32.4, -3.0), P(36, -5.0), P(41, -4.6), P(46, -3.0), P(50, -1.3), P(53, 0),
            P(50, 1.3), P(46, 3.0), P(41, 4.6), P(36, 5.0), P(32.4, 3.0)]
    sp.blob([head], *ICE, hd=1, ld=2)                                                                    # long leaf-shaped head of ice
    sp.blob([[P(32.6, -1.1), P(36, -3.6), P(41, -3.4), P(46, -2.0), P(51, -.3), P(41, -1.1), P(36, -1.1)]], '#b4e6ff', '#eafaff', None)   # lit facet
    sp.blob([band(21, 28.4, 2.3)], *CORD)                                                                # cord binding under the head
    sp.blob([band(9, 13.5, 2.3)], *CORD)                                                                 # grip wrap
    spikes = []
    for t, w in ((28.6, -5.6), (31.2, -6.4), (33.4, -5.0), (28.6, 5.6), (31.2, 6.4), (33.4, 5.0)):      # frost crystals at the socket
        side = -1 if w < 0 else 1
        spikes.append([P(t - .8, side * 1.2), P(t, w), P(t + .8, side * 1.2)])
    sp.blob(spikes, '#e8fbff', '#ffffff', '#9fd0ee')
    sp.blob([E(*P(30.4), 1.9, 1.9)], '#e8fbff', '#ffffff', '#9fd0ee')
    sp.outline(OUT)
    for t in (22.5, 24.5, 26.5, 10.5, 12.5):                                                             # turns of the cord
        seg(t, -1.8, t, 1.8, CORD[2])
    seg(3, .5, 8.5, .5, WD[2])                                                                           # wood grain
    seg(14.5, .5, 20.4, .5, WD[2])
    seg(35, .5, 50.4, .2, '#3f88cc')                                                                     # the ridge down the blade
    seg(36, -2, 44, -2, '#ffffff')
    sp.onto(s, 0, 0)
    for x, y in ((8, 7), (15, 4), (6, 16), (42, 22), (36, 28), (22, 9)):                                # drifting frost flecks
        s.put(x, y, '#e6fbff')
    sparkle(s, 26, 5, hx('#ffffff'), hx('#9fe6ff'))
    sparkle(s, 43, 17, hx('#ffffff'), hx('#9fe6ff'))
    return s


def frost_blessing():
    s = scenes.water(6, 'under')
    _aura(s, [(8, '#8fcdee'), (12, '#62ade2'), (15, '#3a7fc0')], '#e9fbff', '#bfeeff')
    sp = Sprite(48, 36, 0, 0, 1)
    cx, cy = 24.0, 18.0

    def bar(a, r0, r1, w, ox=cx, oy=cy):
        ca, sa = math.cos(a), math.sin(a)
        nx, ny = -sa * w, ca * w
        x0, y0 = ox + ca * r0, oy + sa * r0
        x1, y1 = ox + ca * r1, oy + sa * r1
        return [(x0 + nx, y0 + ny), (x1 + nx, y1 + ny), (x1 - nx, y1 - ny), (x0 - nx, y0 - ny)]

    def tip(a, r0, r1, w):
        ca, sa = math.cos(a), math.sin(a)
        nx, ny = -sa * w, ca * w
        m = r0 + (r1 - r0) * .4
        return [(cx + ca * r0, cy + sa * r0), (cx + ca * m + nx, cy + sa * m + ny),
                (cx + ca * r1, cy + sa * r1), (cx + ca * m - nx, cy + sa * m - ny)]

    shapes = []
    for k in range(6):
        a = -math.pi / 2 + k * math.pi / 3
        shapes.append(bar(a, 0, 10.6, 1.05))                                       # the arm
        shapes.append(tip(a, 10.0, 13.0, 1.5))                                     # a slim pointed tip
        bx, by = cx + math.cos(a) * 5.8, cy + math.sin(a) * 5.8
        for d in (-1, 1):                                                          # short side branches
            shapes.append(bar(a + d * math.pi / 4, 0, 3.4, .8, bx, by))
    sp.blob(shapes, '#d8f0ff', '#ffffff', '#7fb8e8')
    hexagon = [(cx + 3.4 * math.cos(math.pi / 6 + i * math.pi / 3), cy + 3.4 * math.sin(math.pi / 6 + i * math.pi / 3)) for i in range(6)]
    sp.blob([hexagon], '#5fb4ea', '#b8e6ff', '#2f74c0')                            # the ice heart
    sp.outline(OUT)
    sp.img.rect(23, 17, 24, 18, col('#ffffff'))
    sp.onto(s, 0, 0)
    for x, y in ((10, 12), (38, 11), (11, 24), (37, 25)):
        s.put(x, y, '#ffffff')
    return s


def rain_blessing():
    s = scenes.water(6, 'under')
    _aura(s, [(8, '#c8eeff'), (12, '#7fd0f0'), (15, '#3f9fd8')], '#e9fbff', '#9fe6ff')
    sp = Sprite(48, 36, 0, 0, 1)
    C, CH, CL = '#ffffff', '#ffffff', '#a8c8e8'
    sp.blob([E(17.6, 13.2, 3.8, 3.4), E(23.6, 10.2, 4.8, 4.4), E(30, 11.8, 4.2, 3.8), E(24, 14.6, 9.8, 2.4)], C, CH, CL, ld=2)   # a cloud of three puffs
    sp.outline(OUT)
    sp.img.line(18, 12, 19, 11, col('#ffffff'))
    sp.img.put(21, 8, col('#ffffff'))
    sp.img.put(28, 10, col('#ffffff'))
    sp.onto(s, 0, 0)

    for x, y0, y1 in ((20, 20, 23), (28, 21, 24), (13, 21, 23), (35, 21, 23)):                          # rain streaks
        s.rect(x, y0, x, y1, '#ffffff')

    B, BH, BL = '#3f8cff', '#a8dcff', '#1b4f96'
    d = Sprite(48, 36, 0, 0, 1)
    spots = ((16.6, 21), (24.2, 22.6), (31.8, 21))
    for cx, top in spots:
        d.blob([[(cx, top), (cx + 2.2, top + 4), (cx - 2.2, top + 4)], E(cx, top + 5, 2.9, 2.7)], B, BH, BL)   # round-bottomed raindrops
    d.outline(OUT)
    for cx, top in spots:
        d.img.put(int(cx) - 1, int(top) + 4, col('#ffffff'))
        d.img.put(int(cx) - 1, int(top) + 5, col('#ffffff'))
    d.onto(s, 0, 0)
    return s


def flint_axe():
    s = scenes.earth(5, 'floor')
    sp = Sprite(48, 36, 0, 0, 1)
    J = (27.0, 10.0)                                  # where head meets handle
    U = (0.62, -0.78)                                 # along the handle, toward the top
    N = (0.78, 0.62)                                  # across it, toward the cutting edge

    def P(a, b):
        return (J[0] + a * U[0] + b * N[0], J[1] + a * U[1] + b * N[1])

    def ab(x, y):
        dx, dy = x + .5 - J[0], y + .5 - J[1]
        return dx * U[0] + dy * U[1], dx * N[0] + dy * N[1]

    def seg(a0, b0, a1, b1, c, keep=None):
        x0, y0 = P(a0, b0)
        x1, y1 = P(a1, b1)
        tmp = Sprite(48, 36, 0, 0, 1)
        tmp.img.line(x0, y0, x1, y1, col(c))
        for y in range(36):
            for x in range(48):
                if tmp.img.p[y][x][3]:
                    cur = sp.img.p[y][x]
                    if cur[3] and cur != hx(OUT) and (keep is None or (x, y) in keep):
                        sp.img.p[y][x] = col(c)

    # handle
    handle = [P(-30, -2.2), P(9, -2.2), P(9, 2.2), P(-30, 2.2)]
    hm = sp.blob([handle, E(*P(-30, 0), 2.6, 2.6)], *WOOD, hd=1, ld=1)
    # flint head
    head = [P(a, b) for a, b in ((0, -5), (3.5, -3.5), (4.5, 0), (6, 5), (8.5, 11), (8, 13.5), (4, 15.2), (0, 15.8),
                                 (-4, 15.2), (-8, 13.5), (-8.5, 11), (-6, 5), (-4.5, 0), (-3.5, -3.5))]
    F, FH, FL = '#6e6a7a', '#a29db0', '#403c4c'
    m = sp.blob([head], F, FH, FL, hd=1, ld=1)
    # knapped flake scars: each a shallow dish, shaded on its far side, with light ridges between
    seeds = [((-5, 3), '#76727f'), ((1, 1), '#686474'), ((5, 6), '#7c7888'), ((-6, 10), '#646070'),
             ((0, 8), '#74707f'), ((5, 11.5), '#6a6676'), ((-2, 13), '#7a7686')]
    for x, y in m:
        if sp.img.p[y][x] != hx(F):
            continue
        a, b = ab(x, y)
        d = sorted((math.hypot(a - sa, b - sb), c, sa, sb) for (sa, sb), c in seeds)
        if d[1][0] - d[0][0] < .55:
            sp.img.p[y][x] = hx('#aaa6b8')
        elif (a - d[0][2]) * -.3 + (b - d[0][3]) * .95 > 1.6:
            sp.img.p[y][x] = hx('#55515f')
        else:
            sp.img.p[y][x] = hx(d[0][1])
    for x, y in m:                                    # the pale knapped edge, scalloped
        a, b = ab(x, y)
        lim = 12.4 + 1.0 * math.sin(a * 1.6)
        if b > lim + 2.0:
            sp.img.p[y][x] = hx('#f4f2f8')
        elif b > lim:
            sp.img.p[y][x] = hx('#cfcbd8')
        elif b < -3.6 + 0.6 * math.sin(a * 2):
            sp.img.p[y][x] = hx('#bdb8c6')
    for a in (-6.5, -2, 2.5, 7):                      # chips knocked out of the edge
        cx, cy = P(a, 15.9 - abs(a) * .22)
        for x, y in sp.mask([E(cx, cy, 1.0, 1.0)]):
            if (x, y) in m:
                sp.img.clear(x, y)
    sp.outline(OUT)
    # wood grain
    for a0, a1, b in ((-27, -19, -.6), (-17, -12, .8), (-24, -20, 1)):
        seg(a0, b, a1, b, WOOD[2], hm)
    # crossed sinew cord, on the handle below the head and wrapped round the stub above it
    CORD, CORDL = '#ead7aa', '#a8885a'
    bare = hm - m
    seg(-11, -2.4, -5, 2.4, CORD, bare)
    seg(-11, 2.4, -5, -2.4, CORD, bare)
    seg(-11.5, -2.4, -11.5, 2.4, CORDL, bare)
    seg(-4.8, -2.4, -4.8, 2.4, CORDL, bare)
    for a, c in ((5.6, CORD), (6.8, CORDL), (8.0, CORD)):
        seg(a, -2.4, a, 2.4, c, bare)
    # drop shadow on the floor
    for y in range(36):
        for x in range(48):
            if sp.img.p[y][x][3]:
                s.put(x + 1, y + 2, '#3e2e1e')
    sp.onto(s, 0, 0)
    return s


def bark_vest():
    s = scenes.earth(4, light=(24, 17, 16, '#5f8a48'))
    scenes.shadow(s, 24, 33, 12, '#33241a')
    sp = Sprite()
    B, BH, BL = '#7a5232', '#a87848', '#4a2f1c'
    V, VH, VL = '#4fae3f', '#9be36c', '#2a742c'
    sp.blob(["-4.8,-12.8 -2,-11.4 2,-11.4 4.8,-12.8 2.4,-1 -2.4,-1"], '#3e2717', None, '#2a1a10')   # the inside back, seen through the neck
    half = "1,-1 1.6,-4 4,-13.4 8.6,-12.4 8.8,-9 9.8,-5.6 11.8,-3.4 11.2,5 11.6,12.6 7,13.4 1,13.8"
    sp.blob([half], B, BH, BL, hd=1, ld=2, both=True)                                                 # the vest
    m = sp.mask([half], both=True)
    for x, y in m:                                                                                     # overlapping rows of bark plates
        inner = all(q in m for q in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)))
        if not inner:
            continue
        if y < 15:                                                                                     # shoulder straps: long grain
            if x in (18, 30) or (x * 7 + y * 13) % 17 == 0:
                sp.img.p[y][x] = col(BL)
            continue
        r, v = (y - 15) // 4, (y - 15) % 4
        off = 2 if r % 2 else 0
        if v == 3:
            sp.img.p[y][x] = col(BL)
        elif v == 0:
            sp.img.p[y][x] = col(BH)
        elif (x + off) % 5 == 0:
            sp.img.p[y][x] = col(BL)
        elif (x * 7 + y * 13) % 19 == 0:
            sp.img.p[y][x] = col('#5f3f26')
    sp.outline(OUT)
    for y in (17, 21, 25, 29):                                                                         # vine lacing across the opening
        sp.img.line(22, y, 25, y + 2, col(V))
        sp.img.line(25, y, 22, y + 2, col(V))
        sp.img.put(22, y, col(VH))
        sp.img.put(25, y, col(VH))
    for x, y, c in ((26, 15, V), (27, 14, VH), (27, 15, V), (21, 31, V), (20, 32, VH)):                # little leaves on the vine
        sp.img.put(x, y, col(c))
    for x, y, c in ((16, 5, '#5fbf4a'), (17, 5, '#a6ea7a'), (18, 5, '#5fbf4a'),
                    (16, 6, '#3f8a3a'), (17, 6, '#5fbf4a'), (15, 6, '#5fbf4a'), (16, 7, '#5fbf4a')):  # moss on one shoulder
        sp.img.put(x, y, col(c))
    sp.onto(s, 0, 0)
    return s


def boulder_blessing():
    s = scenes.earth(6, light=None)
    _aura(s, [(8, '#f4ecc8'), (12, '#c0b07a'), (15, '#6a7a48')], '#fff6d8', '#e8dc90')
    sp = Sprite(48, 36, 0, 0, 1)
    S, SH_, SL = '#9a96a0', '#c6c2cc', '#5f5a68'
    body = "16,25.4 15.4,21 16.6,17 19.6,14.2 24,13 28.6,13.6 31.6,16.2 33,20.4 32.6,24.6 29.8,26.6 19,26.8"
    sp.blob([body], S, SH_, SL, hd=2, ld=3)                                                              # the boulder
    sp.blob([E(24, 27, 10.4, 1.4)], '#4fae3f', '#9be36c', '#2a742c')                                     # the grass it sits in
    sp.blob(["19.6,14.6 18.6,10.4 20.6,12.4 21.6,8.4 23,12.2 25,9.4 24.8,14"], '#5fbf4a', '#a6ea7a', '#2f7f34')   # a tuft on top
    sp.outline(OUT)
    _lines(sp, ((25, 15, 24, 18), (24, 18, 26, 21), (26, 21, 25, 24), (26, 21, 28, 23)), '#2a2733')    # the crack
    _lines(sp, ((24, 15, 23, 18), (25, 21, 24, 24)), SH_)                                                # its lit lip
    for x, y in ((19, 17), (20, 16), (18, 19)):
        sp.img.put(x, y, col('#e6e2ec'))
    sp.onto(s, 0, 0)
    return s


def crystal_mace():
    s = scenes.earth(8, mode='floor')
    wall = scenes.Img(48, 36)
    wall.bands([(0, '#1c130e'), (7, '#271a12'), (14, '#332317'), (21, '#3e2c1d')])
    for y in range(36):
        for x in range(48):
            s.p[y][x] = wall.p[y][x]
    scenes.halo(s, 32, 13, 14, '#4a3322')
    scenes.halo(s, 32, 13, 8, '#583d27')
    for x0, w, h in ((1, 5, 8), (9, 3, 4), (17, 4, 6), (39, 3, 4), (43, 5, 9)):      # stalactites
        scenes.poly(s, [(x0, 0), (x0 + w, 0), (x0 + w / 2, h)], '#150e0a')
        s.line(x0 + 1, 0, int(x0 + w / 2), h - 1, '#3a2818')
    s.rect(0, 28, 47, 35, '#4a3424')                                                 # bare stone floor
    s.rect(0, 27, 47, 27, '#2a1c14')
    scenes.dith(s, 0, 28, 47, 28, '#5e4430')
    for cx_, cy_, rx in ((6, 32, 3), (38, 33, 4), (22, 34, 2.5)):
        scenes.ell(s, cx_, cy_, rx, rx * .45, '#5a4029')
    for x, y in ((14, 31), (30, 30), (44, 31), (3, 34)):
        s.dots(((x, y), (x + 1, y)), '#33241a')
    for x, y in ((6, 18), (42, 24), (12, 12)):                                       # glints in the rock
        s.put(x, y, '#5fdc8a')

    WD = ('#5a3a24', '#7d5636', '#33200f')
    BR = ('#b87a3a', '#e8b066', '#74461a')

    def bar(x0, y0, x1, y1, w):
        L = math.hypot(x1 - x0, y1 - y0)
        px_, py_ = -(y1 - y0) / L * w, (x1 - x0) / L * w
        return [(x0 + px_, y0 + py_), (x1 + px_, y1 + py_), (x1 - px_, y1 - py_), (x0 - px_, y0 - py_)]

    X0, Y0, X1, Y1 = 8.0, 33.0, 29.0, 15.6

    def at(t):
        return X0 + (X1 - X0) * t, Y0 + (Y1 - Y0) * t

    sp = Sprite(48, 36, 0, 0, 1)
    sp.blob([bar(X0, Y0, X1, Y1, 1.5)], *WD)                                         # shaft
    c0, c1 = at(.86), at(1.02)
    sp.blob([bar(c0[0], c0[1], c1[0], c1[1], 2.5)], *BR)                             # bronze collar
    b0, b1 = at(.62), at(.68)
    sp.blob([bar(b0[0], b0[1], b1[0], b1[1], 2.0)], *BR)                             # bronze band
    g0, g1 = at(.08), at(.13)
    sp.blob([bar(g0[0], g0[1], g1[0], g1[1], 1.9)], *BR)
    sp.blob([E(7.4, 33.6, 1.8, 1.8)], *BR)                                           # pommel
    sp.outline(OUT)
    for t in (.25, .38, .5):                                                         # wood grain
        x, y = at(t)
        sp.img.put(int(x), int(y), hx(WD[2]))
    sp.onto(s, 0, 0)

    cx, cy = 32.0, 13.5
    LIT, BASE, DARK, RIDGE = '#9af5b0', '#3fcf74', '#1f8a4c', '#e4fff0'
    LIT2, BASE2, DARK2 = '#7fe0b6', '#2fae80', '#16664a'
    shards = [(-130, 8, 2.4, 2), (-55, 9, 2.4, 2), (100, 8, 2.4, 2),
              (-90, 10.5, 2.8, 1), (-22, 11, 2.8, 1), (25, 10.5, 2.8, 1), (68, 8.5, 2.6, 1)]
    tips = []
    for ang, L, w, tone in shards:
        lit, base, dark = (LIT, BASE, DARK) if tone == 1 else (LIT2, BASE2, DARK2)
        ux, uy = math.cos(math.radians(ang)), math.sin(math.radians(ang))
        pxv, pyv = -uy, ux
        bx, by = cx - ux * 1.5, cy - uy * 1.5
        mx, my = cx + ux * L * .68, cy + uy * L * .68
        pts = [(bx + pxv * w, by + pyv * w), (mx + pxv * w, my + pyv * w), (cx + ux * L, cy + uy * L),
               (mx - pxv * w, my - pyv * w), (bx - pxv * w, by - pyv * w)]
        c = Sprite(48, 36, 0, 0, 1)
        m = c.mask([pts])
        sgn = 1 if (pxv + pyv) > 0 else -1
        for x, y in m:                                                               # two facets: one lit, one in shade
            d = (x + .5 - cx) * pxv + (y + .5 - cy) * pyv
            c.img.p[y][x] = hx(dark if d * sgn > .2 else lit if d * sgn < -1.2 else base)
        c.line(cx + ux * 2, cy + uy * 2, cx + ux * (L - 1.2), cy + uy * (L - 1.2), RIDGE if tone == 1 else LIT2)
        c.outline(OUT)
        c.onto(s, 0, 0)
        tips.append((cx + ux * (L - 1), cy + uy * (L - 1), tone))

    for tx, ty, tone in tips:
        if tone == 1:
            s.put(int(tx), int(ty), '#ffffff')
    sparkle(s, 44, 5, hx('#ffffff'), hx('#b4f8c4'))
    sparkle(s, 24, 4, hx('#ffffff'), hx('#b4f8c4'))
    return s


def quake_blessing():
    s = scenes.earth(6, light=None)
    _aura(s, [(8, '#f4e4b0'), (12, '#c8a060'), (15, '#6f5232')], '#fff0c8', '#ffd88a')
    sp = Sprite(48, 36, 0, 0, 1)
    B = ('#8a5a34', '#a8703f', '#4a2f1c')
    O = ('#d8a03a', '#f6d27a', '#9a6a22')
    left = "10.4,19.4 23,19 20.5,21.5 23.5,24 20.5,26.5 22.5,29.6 17.6,29.2 13,25"
    right = "27,16 37.8,16.4 35.4,22 30.4,26.4 26.5,26.6 24.6,23.5 27.5,21 24.5,18.5"
    ms = []
    for h in (left, right):                                                                              # the ground, torn in two
        m = sp.blob([h], *B, hd=1, ld=2)
        ms.append(m)
        tops = {}
        for x, y in m:
            tops[x] = min(tops.get(x, 99), y)
        for x, y in m:                                                                                   # ochre topsoil
            d = y - tops[x]
            if d == 0:
                sp.img.p[y][x] = col(O[1])
            elif d == 1:
                sp.img.p[y][x] = col(O[0])
            elif d == 2:
                sp.img.p[y][x] = col(O[2])
    ST = ('#a08a70', '#d4c2a4', '#62503e')
    for pts in ("21.6,8.6 25,7.4 27.6,9.4 26.6,12.4 22.6,12.8 21,10.6",                                 # stones thrown up
                "16.6,13.4 19,12.6 20.4,14.6 18.6,16.2 16.4,15.4",
                "30.4,10 33,9.4 34.4,11.6 32.6,13.2 30.2,12.4",
                "28,4.4 29.6,4 30.2,5.6 28.6,6.4"):
        sp.blob([pts], *ST)
    sp.outline(OUT)
    lm, rm = ms
    for y in range(36):                                                                                  # the dark split between them
        lx = [x for x, yy in lm if yy == y]
        rx = [x for x, yy in rm if yy == y]
        if lx and rx:
            for x in range(max(lx) + 1, min(rx)):
                sp.img.put(x, y, col('#2a1812'))
    _lines(sp, ((13, 23, 19, 23), (15, 26, 19, 26), (29, 20, 34, 20), (28, 23, 31, 23)), B[2])           # strata
    _lines(sp, ((20, 22, 17, 21), (25, 19, 28, 18)), '#2a1812')                                          # hairline cracks
    sp.onto(s, 0, 0)
    for x, y0, y1 in ((18, 18, 19), (24, 14, 16), (32, 14, 15)):                                         # the leap
        s.rect(x, y0, x, y1, '#fff6d8')
    for x, y in ((22, 17), (27, 14), (14, 17), (36, 14)):                                               # dust thrown up
        s.put(x, y, '#e6d5ba')
    return s


def bastion_blessing():
    s = scenes.earth(6, light=None)
    _aura(s, [(8, '#eef0d0'), (12, '#a8c080'), (15, '#5f7a4a')], '#f8ffe0', '#e0f0a0')
    sp = Sprite(48, 36, 0, 0, 1)
    S, SH_, SL = '#8a8692', '#bcb8c4', '#55505e'
    L, LH, LL = '#4fae3f', '#9be36c', '#2a742c'
    sp.blob(["19,13 29,13 29.6,28 18.4,28"], S, SH_, SL, hd=2, ld=2)                 # the tower
    sp.blob(["17.6,10.6 30.4,10.6 30.4,13.6 17.6,13.6"], S, SH_, SL)                 # parapet
    for x in (17.6, 22.5, 27.4):                                                     # three battlements
        sp.blob([f"{x},7 {x+3},7 {x+3},11 {x},11"], S, SH_, SL)
    sp.blob(["22.2,23 25.8,23 25.8,28 22.2,28", E(24, 23, 1.8, 2.4)], '#2e2028')     # arched door
    sp.blob(["16,27.6 32,27.6 31,30 17,30"], '#3f8a3a', '#6fb052', '#2a5f2c')        # turf
    sp.line(19, 27, 20, 14, LL)                                                      # ivy stem
    for cx, cy in ((19.2, 14.8), (20.6, 17.2), (19, 19.8), (20.4, 22.6), (19.2, 25.2)):
        sp.blob([E(cx, cy, 1.4, 1.1)], L, LH, LL)                                    # ivy leaves
    sp.outline(OUT)
    _lines(sp, ((22, 17, 28, 17), (23, 18, 23, 20), (27, 18, 27, 20),
                (27, 22, 28, 22), (27, 25, 28, 25)), '#45404e')                      # mortar
    sp.img.rect(24, 14, 24, 15, col('#2e2028'))                                      # arrow slit
    sp.onto(s, 0, 0)
    return s


def sky_bow():
    s = scenes.air(4, clouds=False)
    scenes.cloud(s, 9, 6, 9)
    scenes.halo(s, 26, 19, 18, '#3f6fc0')

    M = (21.0, 17.5)
    d = (0.15, -0.988)          # along the bow, bottom to top
    n = (0.988, 0.15)           # the side it bulges to
    L, B = 16.8, 10.5

    def c(t):
        k = (1 - t * t) * B
        return (M[0] + t * L * d[0] + k * n[0], M[1] + t * L * d[1] + k * n[1])

    def nrm(t):
        dx = L * d[0] - 2 * t * B * n[0]
        dy = L * d[1] - 2 * t * B * n[1]
        l = math.hypot(dx, dy)
        return (-dy / l, dx / l)

    def w(t):
        return 0.9 + 1.0 * (1 - t * t)

    ts = [i / 20 - 1 for i in range(41)]
    outer = [(c(t)[0] + w(t) * nrm(t)[0], c(t)[1] + w(t) * nrm(t)[1]) for t in ts]
    inner = [(c(t)[0] - w(t) * nrm(t)[0], c(t)[1] - w(t) * nrm(t)[1]) for t in reversed(ts)]

    WD = ('#e6cf9c', '#fff2cc', '#b08e5e')
    CL = ('#8fd0f4', '#dcf4ff', '#4f98c8')
    sp = Sprite(48, 36, 0, 0, 1)
    sp.blob(["32.5,20.6 36,22.4 39,21.6 37.4,24 33.4,24"], *CL)                         # ribbon tail at the grip
    m = sp.blob([outer + inner], *WD)                                                    # the bow
    remap = {hx(WD[i]): hx(CL[i]) for i in range(3)}
    for x, y in m:                                                                       # cloth wraps
        u = abs(((x + .5 - M[0]) * d[0] + (y + .5 - M[1]) * d[1]) / L)
        if u < .16 or .42 < u < .5 or .62 < u < .69:
            cc = sp.img.p[y][x]
            if cc in remap:
                sp.img.p[y][x] = remap[cc]
    sp.outline(OUT)
    top, bot = c(1), c(-1)
    sp.img.line(int(top[0]), int(top[1]) + 1, int(bot[0]), int(bot[1]) - 1, hx('#f4f8ff'))   # string
    sp.onto(s, 0, 0)

    a = (0.894, -0.447)
    p = (0.447, 0.894)
    N = (18.8, 23.7)

    def P(k, o=0.0):
        return (N[0] + k * a[0] + o * p[0], N[1] + k * a[1] + o * p[1])

    ar = Sprite(48, 36, 0, 0, 1)
    ar.blob([[P(.2), P(1.4, -2.4), P(6.5, -1.4), P(7.6)], [P(.2), P(1.4, 2.4), P(6.5, 1.4), P(7.6)]],
            '#ffffff', '#ffffff', '#c4d2ea')                                             # fletching
    s0, s1 = P(0), P(24.5)
    ar.img.line(int(s0[0]), int(s0[1]), int(s1[0]), int(s1[1]), hx('#c8a070'))           # shaft
    ar.blob([[P(29.5), P(23.5, -2.6), P(24.8), P(23.5, 2.6)]], '#dfe6f0', '#ffffff', '#8a94aa')   # head
    ar.outline(OUT)
    nx, ny = P(0)
    ar.img.put(int(nx), int(ny), hx('#4f98c8'))
    ar.onto(s, 0, 0)

    for x0, y0, nn in ((2, 15, 5), (3, 19, 4), (41, 29, 5)):                             # wind
        s.rect(x0, y0, x0 + nn, y0, '#ffffff')
    return s


def cloud_cape():
    s = scenes.air(4, clouds=False)
    scenes.halo(s, 26, 15, 15, '#3f6fc0')
    sp = Sprite(48, 36, 0, 0, 1)
    C, CH, CL = '#eaf1fb', '#ffffff', '#a3b8da'
    LN = ('#5f86c8', '#8fabd8', '#3f62a0')
    body = "15,9 18,6 28,6 31,9 34,15 38,19 43,21 40,24 33,25 28,27 22,29 16,29 12,27 13,20"
    sp.blob([body], C, CH, CL, hd=2, ld=1)                                                           # the cape
    sp.blob(["31,9.6 34,15 38,19 43,21 40,22.6 35,20 31.6,15"], *LN)                                 # lining, turned by the wind
    sp.blob(["22,10 24.6,10 27,18 29,26 25,27.6 20.6,27 21,18"], *LN)                                # the front opening
    puffs = [E(13.6, 27, 2.6, 2.2), E(19, 28.4, 3, 2.2), E(25, 27.8, 3, 2.2), E(31, 26, 3, 2),
             E(36.6, 23.8, 2.6, 2), E(41.6, 21.8, 2, 1.8)]
    sp.blob(puffs, '#d6e4f6', '#ffffff', '#93aad0')                                                  # cloud at the hem
    sp.blob(["17,5 29,5 28.4,9 17.6,9"], '#d6e4f6', '#ffffff', '#93aad0')                            # standing collar
    sp.outline(OUT)
    for x0, y0, x1, y1 in ((19, 11, 16, 26), (27, 11, 31, 23)):                                      # folds
        sp.img.line(x0, y0, x1, y1, col(CL))
    sp.onto(s, 0, -2)
    c = Sprite(48, 36, 0, 0, 1)
    c.blob([E(23.4, 7.4, 3, 3)], '#c8d0e0', '#ffffff', '#6f7896')                                    # round silver clasp
    c.outline(OUT)
    c.img.put(23, 7, col('#3f8cff'))
    c.img.put(22, 6, col('#ffffff'))
    c.onto(s, 0, 0)
    for x0, y0, n in ((2, 10, 6), (4, 15, 4), (1, 20, 5), (40, 9, 5), (42, 14, 4)):                  # the wind
        s.rect(x0, y0, x0 + n, y0, '#ffffff')
    return s


def updraft_blessing():
    s = scenes.air(6, clouds=False)
    _aura(s, [(8, '#a9d8ff'), (12, '#6fb0f0'), (15, '#4a8fdc')], '#ffffff', '#e0f4ff')
    sp = Sprite(48, 36, 0, 0, 1)
    for cx, top, bot, bend, base, lo in ((14, 10, 29, -3.5, '#d8eeff', '#6fa8e4'),
                                         (24, 4, 30, 0.0, '#ffffff', '#8fc4f4'),
                                         (34, 10, 29, 3.5, '#d8eeff', '#6fa8e4')):
        y0 = top + 4.5
        left, right = [], []
        for i in range(13):                                                                              # the stream, curling in from below
            t = i / 12
            y = y0 + (bot - y0) * t
            x = cx + .5 + bend * t * t + (1.2 * math.sin(t * math.pi) if bend == 0 else 0)
            left.append((x - 1.5, y))
            right.append((x + 1.5, y))
        shaft = left + right[::-1]
        head = [(cx + .5 - 4.6, top + 6), (cx + .5, top), (cx + .5 + 4.6, top + 6)]                      # a broad arrowhead
        sp.blob([shaft, head], base, '#ffffff', lo)
    sp.outline(OUT)
    sp.onto(s, 0, 0)
    for x0, y0, n in ((3, 14, 3), (42, 16, 3), (4, 22, 2), (42, 22, 2)):                                 # little lifts of air
        s.rect(x0, y0, x0 + n, y0, '#ffffff')
    return s


def lightning_rod():
    s = scenes.air(5, 'storm')
    scenes.halo(s, 29, 10, 9, '#3a4a90')
    sp = Sprite(48, 36, 0, 0, 1)
    Bx, By = 10.0, 36.5
    L = math.hypot(17.5, 26)
    dx, dy = 17.5 / L, -26 / L
    nx, ny = 26 / L, 17.5 / L

    def pt(t, w):
        return (Bx + dx * t + nx * w, By + dy * t + ny * w)

    def quad(t0, t1, w0, w1):
        return [pt(t0, -w0), pt(t1, -w1), pt(t1, w1), pt(t0, w0)]

    CU = ('#d2783c', '#f6b27a', '#8a4422')
    ST = ('#8a8898', '#d4d2e0', '#4e4c5a')
    sp.blob([quad(8, 23, 1.6, 1.6)], *ST)                                                 # bright iron shaft
    sp.blob([quad(1, 8, 3.0, 3.0)], '#3a2a3e', '#5a4660', '#211726')                      # leather grip
    sp.blob([E(*pt(0.8, 0), 2.7, 2.7)], *CU)                                              # pommel
    sp.blob([quad(8, 9.8, 3.6, 3.6)], *CU)                                                # collar
    sp.blob([E(*pt(16.4, 0), 3.4, 3.4)], *CU, hd=2)                                       # the ball
    sp.blob([quad(21.4, 22.6, 2.4, 2.4)], *CU)                                            # spike socket
    sp.blob([[pt(22.6, -2.2), pt(31.4, 0), pt(22.6, 2.2)]], *CU)                          # sharp copper spike
    sp.outline(OUT)
    for t in (2.0, 4.2, 6.4):                                                             # copper wire twisted round the grip
        a, b = pt(t, -2.6), pt(t + 1.4, 2.6)
        sp.img.line(round(a[0]), round(a[1]), round(b[0]), round(b[1]), col(CU[0]))
    hx_, hy_ = pt(17.6, -1.6)
    sp.img.put(int(hx_), int(hy_), col('#ffffff'))
    sp.onto(s, 0, 0)

    tx, ty = pt(31.4, 0)
    b = Sprite(48, 36, 0, 0, 1)
    path = [(47, -1), (35, 3), (42, 6), (tx + .5, ty)]
    for (x0, y0), (x1, y1) in zip(path, path[1:]):
        for ox, oy in ((0, 0), (0, 1), (1, 0), (1, 1)):
            b.line(x0 + ox - .5, y0 + oy - .5, x1 + ox - .5, y1 + oy - .5, '#ffe07a')
    for (x0, y0), (x1, y1) in zip(path, path[1:]):
        b.line(x0, y0, x1, y1, '#ffffff')
    b.outline('#5a3a9a')
    b.onto(s, 0, 0)
    sparkle(s, int(tx), int(ty), col('#ffffff'), col('#ffe07a'))
    for x, y in ((int(tx) - 4, int(ty) - 1), (int(tx) + 2, int(ty) + 4), (int(tx) - 3, int(ty) - 4), (int(tx) - 4, int(ty) + 3)):
        s.put(x, y, '#fff2a8')
    return s


def storm_blessing():
    s = scenes.air(6, mode='storm')
    _aura(s, [(8, '#d8d0f8'), (12, '#8a80d0'), (15, '#4a4a9a')], '#e8e0ff', '#ffe14a')
    sp = Sprite(48, 36, 0, 0, 1)
    Y, YH, YL = '#ffe14a', '#fff8c0', '#e0a020'
    sp.blob(["23,13 27.6,13 24.6,20 29.4,20 20.6,32.6 22.8,24 18.8,24"], Y, YH, YL)                    # the bolt
    sp.blob(["26.6,22.4 28.4,21 34,28"], Y, YH, YL)                                                     # its fork, a tapering spike
    C, CH, CL = '#6c6490', '#a49cc8', '#3a3458'
    sp.blob([E(16.6, 11.4, 3.8, 3.2), E(21, 8.2, 4.4, 4), E(27.4, 7.4, 4.8, 4.4), E(32, 10.8, 3.8, 3.2), E(24, 12.4, 10, 2.8)],
            C, CH, CL, hd=2, ld=2)                                                                       # the storm cloud
    sp.outline(OUT)
    _lines(sp, ((17, 14, 31, 14),), CL)                                                                 # the cloud's heavy underside
    sp.img.put(23, 16, col('#ffffff'))
    sp.img.put(22, 18, col('#ffffff'))
    sp.onto(s, 0, 0)
    for x, y in ((15, 18), (16, 20), (14, 22), (34, 17), (35, 19)):                                     # a few drops of rain
        s.put(x, y, '#a8c0f0')
    return s


def squall_blessing():
    s = scenes.air(6, clouds=False)
    _aura(s, [(8, '#a9d8ff'), (12, '#6fb0f0'), (15, '#4a8fdc')], '#ffffff', '#e0f4ff')
    sp = Sprite(48, 36, 0, 0, 1)
    n = 8
    bands = []
    for i in range(n):                                                                                   # the funnel, band by band
        t = i / (n - 1)
        cy = 9 + t * 17
        rx = 9.0 - 6.8 * t
        cx = 24 + 1.6 * math.sin(t * 3.4)
        ry = 2.0 - .6 * t
        bands.append((cx, cy, rx, ry))
        sp.blob([E(cx, cy, rx, ry)], '#ffffff' if i % 2 == 0 else '#e4f2ff', '#ffffff', '#b8d6f4')
    lx, ly = bands[-1][0], bands[-1][1]
    sp.blob([E(lx + .4, ly + 1.4, 1.5, 1.5)], '#e4f2ff', '#ffffff', '#b8d6f4')                          # the tip, joined on
    cx, cy, rx, ry = bands[0]
    sp.blob([E(cx, cy - .2, rx - 2.2, ry - .9)], '#b8d6f4', None, '#e4f2ff')                            # the open mouth at the top
    sp.outline(OUT, diag=True)
    for i, (cx, cy, rx, ry) in enumerate(bands[:-1]):                                                    # spiral strokes round each band
        x0, x1 = int(cx - rx + 1.5), int(cx + rx * .55)
        for x in range(x0, x1 + 1):
            k = max(0.0, 1 - ((x + .5 - cx) / rx) ** 2)
            y = int(cy + ry * .7 * math.sqrt(k))
            sp.img.put(x, y, col('#7fb0e8' if i % 2 == 0 else '#5f94d8'))
    sp.onto(s, 0, 0)
    lf = Sprite(48, 36, 0, 0, 1)
    L = ('#5fbf4a', '#a6ea7a', '#2f7f34')
    lf.blob(["11.6,10 14,7.6 17.6,7.4 15.8,10.4 12.8,11.2"], *L)                                        # two leaves caught in it
    lf.blob(["30,21 32.6,18.6 36.2,19 34.4,22 31.2,22.6"], *L)
    lf.outline(OUT)
    lf.img.line(13, 10, 16, 8, col('#2f7f34'))
    lf.img.line(31, 21, 34, 19, col('#2f7f34'))
    lf.onto(s, 0, 0)
    for x0, y0, nn in ((5, 15, 4), (39, 13, 4), (8, 24, 3)):                                            # gusts
        s.rect(x0, y0, x0 + nn, y0, '#ffffff')
    return s

# ---------------------------------------------------------------- the First Winter (event cards, drafted with tools/art/draft.mjs)

def peppermint_blade():
    s = scenes.water(3, 'under')
    for y in range(36):                                                                                  # cold, deep winter blue
        for x in range(48):
            s.p[y][x] = scenes.blend(s.p[y][x], '#16305e', .5)
    scenes.halo(s, 27, 15, 16, '#244c88')
    scenes.halo(s, 28, 12, 10, '#2c5a9c')
    for x in range(48):                                                                                  # a snowbank
        top = 30 + round(math.sin(x * .41 + 1) * 1.0)
        s.rect(x, top, x, 35, '#dceaf6')
        s.put(x, top, '#ffffff')
        for y in range(top + 2, 36):
            if (x + y) % 2 == 0:
                s.put(x, y, '#b4cce4')

    O = (5.0, 29.5)
    U = (.743, -.669)
    N = (.669, .743)

    def P(t, w=0.0):
        return (O[0] + U[0] * t + N[0] * w, O[1] + U[1] * t + N[1] * w)

    def TW(x, y):
        dx, dy = x + .5 - O[0], y + .5 - O[1]
        return dx * U[0] + dy * U[1], dx * N[0] + dy * N[1]

    WH = ('#f4f6fa', '#ffffff', '#b8c4d8')
    RD = ('#e0283c', '#ff6a78', '#9a1428')
    SH = ('#f0f0f0', '#fefefe', '#c0c0c0')                                                               # placeholders for shading

    def shade_idx(c):
        return 1 if c == hx(SH[1]) else 2 if c == hx(SH[2]) else 0

    sp = Sprite(48, 36, 0, 0, 1)
    blade = [P(17, -3.0), P(38, -3.0), P(44.5, 0), P(38, 3.0), P(17, 3.0)]
    bm = sp.blob([blade], *SH)
    for x, y in bm:                                                                                      # candy stripes
        t, w = TW(x, y)
        k = int((t + w * .9 + 20) / 2.6) % 2
        sp.img.p[y][x] = hx((RD if k else WH)[shade_idx(sp.img.p[y][x])])

    grip = [P(2, -2.0), P(13, -2.0), P(13, 2.0), P(2, 2.0)]
    gm = sp.blob([grip], '#3fae5a', '#8fe08a', '#1f6a3a')                                                # green ribbon grip
    for x, y in gm:
        t, w = TW(x, y)
        if int(t + w * .8 + 10) % 3 == 0:
            sp.img.p[y][x] = hx('#1f6a3a')
    pc = P(0.6)
    sp.blob([E(pc[0], pc[1], 2.5, 2.5)], *RD)                                                            # pommel
    sp.outline(OUT)
    sp.img.put(int(pc[0]) - 1, int(pc[1]) - 1, hx('#ffffff'))
    tip = P(41.5, -1)
    sp.img.put(round(tip[0]), round(tip[1]), hx('#ffffff'))
    for t in (20, 26, 32, 37):                                                                           # shine down the lit side
        a = P(t, -1.6)
        sp.img.put(round(a[0]), round(a[1]), hx('#ffffff'))
    sp.onto(s, 0, 0)

    g = Sprite(48, 36, 0, 0, 1)
    gc = P(15.5)
    R = 5.2
    dm = g.blob([E(gc[0], gc[1], R, R)], *SH, hd=1, ld=2)                                                # peppermint-swirl guard
    for x, y in dm:
        dx, dy = x + .5 - gc[0], y + .5 - gc[1]
        r = math.hypot(dx, dy)
        a = math.atan2(dy, dx)
        k = 0 if r < 1.3 else int(((a + r * .75) / (2 * math.pi)) * 6 + 30) % 2
        g.img.p[y][x] = hx((RD if k else WH)[shade_idx(g.img.p[y][x])])
    g.outline(OUT)
    g.img.put(int(gc[0]) - 3, int(gc[1]) - 3, hx('#ffffff'))
    g.onto(s, 0, 0)

    for x, y in ((7, 7), (17, 4), (42, 21), (44, 11), (5, 16), (33, 25)):                                # snowflakes
        sparkle(s, x, y, hx('#ffffff'), hx('#a8d4f4'))
    for x, y in ((12, 12), (26, 3), (39, 27), (22, 25), (46, 4), (3, 23), (36, 16)):
        s.put(x, y, '#e6f4ff')
    return s


def yule_blessing():
    s = scenes.water(6, 'under')
    for y in range(36):                                                                                  # a winter night over the water
        for x in range(48):
            s.p[y][x] = scenes.blend(s.p[y][x], '#0c1636', .62)
    s.rect(0, 30, 47, 35, '#b8c6e4')                                                                     # a snowbank below
    s.rect(0, 30, 47, 30, '#dfe8f8')
    scenes.dith(s, 0, 31, 47, 32, '#dfe8f8')
    scenes.dith(s, 0, 34, 47, 35, '#98a8d0', 1)
    _aura(s, [(8, '#ffd890'), (12, '#5e4c7e'), (15, '#36386c')], '#ffe9a8', '#ffd24a')
    for i in range(46):                                                                                  # gentle snowfall
        x, y = (i * 17 + 5) % 48, (i * 11 + 3 + (i // 7) * 5) % 30
        s.put(x, y, '#ffffff' if i % 3 else '#c8d8f0')

    def holly(lx, ly, deg, L=4.1, w=2.2):
        ca, sa = math.cos(math.radians(deg)), math.sin(math.radians(deg))
        loc = [(L, 0), (L * .55, w), (L * .28, w * .5), (0, w), (-L * .28, w * .5), (-L * .55, w), (-L, 0),
               (-L * .55, -w), (-L * .28, -w * .5), (0, -w), (L * .28, -w * .5), (L * .55, -w)]
        return [(lx + u * ca - v * sa, ly + u * sa + v * ca) for u, v in loc]

    sp = Sprite(48, 36, 0, 0, 1)
    cx, cy, R = 24.0, 17.6, 8.6
    centres = []
    for parity, tones in ((0, ('#2a6a3a', '#4f9a52', '#163e24')), (1, ('#367a44', '#5fae5e', '#1a4426'))):
        leaves = []
        for k in range(8):                                                                               # spiky holly leaves round the wreath
            if k % 2 != parity:
                continue
            a = k * 45 + 22.5
            lx, ly = cx + R * math.cos(math.radians(a)), cy + R * math.sin(math.radians(a))
            leaves.append(holly(lx, ly, a + 90))
            centres.append((lx, ly, a + 90))
        sp.blob(leaves, *tones)
    sp.erase([E(cx, cy, 5.6, 5.4)])                                                                      # the open middle

    sp.blob(["24,11.6 26.2,14.6 27.8,17.8 27.6,20.8 25.8,23 22.2,23 20.4,20.8 20.2,17.8 21.8,15.2 22.8,17 23.2,14.2"],
            FIRE['n'], FIRE['y'], FIRE['r'])                                                            # the little hearth flame
    sp.blob(["24,15.4 25.9,18.6 25.8,21.4 24.2,22.4 22.8,22.2 22,21.2 22.2,18.8"], FIRE['y'], FIRE['W'], FIRE['n'])
    sp.blob([E(24, 20.8, 1.1, 1.3)], FIRE['W'])
    sp.outline(OUT)
    for lx, ly, deg in centres:                                                                          # leaf veins
        ca, sa = math.cos(math.radians(deg)), math.sin(math.radians(deg))
        for u in (-2.2, -1, 0, 1, 2.2):
            x, y = int(lx + u * ca), int(ly + u * sa)
            c = sp.img.get(x, y)
            if c[3] and c in (hx('#2a6a3a'), hx('#367a44'), hx('#4f9a52'), hx('#5fae5e')):
                sp.img.put(x, y, col('#1a4426'))
    sp.onto(s, 0, 0)

    for bx, by in ((21.0, 27.6), (27.0, 27.6), (24.0, 25.4)):                                            # three round red berries, each its own
        b = Sprite(48, 36, 0, 0, 1)
        b.blob([E(bx, by, 1.6, 1.6)], '#d02a3a', '#ff6a6a', '#8a1424')
        b.outline(OUT)
        b.img.put(int(bx) - 1, int(by) - 1, col('#ffffff'))
        b.onto(s, 0, 0)
    return s


def candy_cane():
    s = scenes.water(3, 'under')
    s.bands([(0, '#a4c2da'), (12, '#b4cee2'), (24, '#c4daea')])                    # pale winter sky
    s.rect(0, 30, 47, 35, '#e2ecf4')                                                # snow
    scenes.dith(s, 0, 29, 47, 29, '#e2ecf4')
    for x in range(48):
        if (x * 5) % 11 < 3:
            s.put(x, 32 + (x % 3), '#cfdeea')
    scenes.shadow(s, 30, 33, 7, '#b2c6d8')
    for x, y in ((6, 5), (12, 14), (40, 7), (44, 18), (8, 23), (37, 25), (16, 4), (42, 2), (4, 15)):
        s.put(x, y, '#ffffff')

    samples = []
    acc = [0.0, None]

    def add(x, y):
        if acc[1]:
            acc[0] += math.hypot(x - acc[1][0], y - acc[1][1])
        samples.append((x, y, acc[0]))
        acc[1] = (x, y)

    cx, cy, r = 23.5, 11.0, 6.5
    sx = cx + r
    for k in range(84):
        add(sx, 32.0 - k * .25)
    for i in range(81):
        t = math.pi * i / 80
        add(cx + r * math.cos(t), cy - r * math.sin(t))
    for k in range(1, 25):
        add(cx - r, cy + k * .25)

    tang = []
    for i in range(len(samples)):
        a = samples[max(0, i - 1)]
        b = samples[min(len(samples) - 1, i + 1)]
        L = math.hypot(b[0] - a[0], b[1] - a[1]) or 1
        tang.append(((b[0] - a[0]) / L, (b[1] - a[1]) / L))

    info = {}
    for py in range(36):
        for px_ in range(48):
            fx, fy = px_ + .5, py + .5
            best = None
            for i, (x, y, ss) in enumerate(samples):
                d = (fx - x) ** 2 + (fy - y) ** 2
                if best is None or d < best[0]:
                    best = (d, i)
            if best[0] <= 3.1 ** 2:
                i = best[1]
                x, y, ss = samples[i]
                tx, ty = tang[i]
                w = (fx - x) * ty - (fy - y) * tx
                info[(px_, py)] = (ss, w)

    sp = Sprite(48, 36, 0, 0, 1)
    WHT = ('#f2f2f8', '#ffffff', '#c4c8da')
    RED = ('#e02a3c', '#ff6e6e', '#961426')
    m = set(info)
    for (x, y), (ss, w) in info.items():
        red = (ss + 1.0 * w) % 7 < 3
        tones = RED if red else WHT
        c = tones[0]
        if (x - 1, y - 1) not in m:
            c = tones[1]
        elif (x + 1, y + 1) not in m:
            c = tones[2]
        sp.img.put(x, y, hx(c))
    sp.outline(OUT)
    for y in range(22, 31):                                                         # one glossy streak down the stem
        sp.img.put(28, y, hx('#ffffff'))
    for i in range(14, 62, 3):                                                      # and round the hook
        t = math.pi * i / 80
        sp.img.put(int(cx + (r + 1.3) * math.cos(t)), int(cy - (r + 1.3) * math.sin(t)), hx('#ffffff'))
    sp.onto(s, 0, 0)

    b = Sprite(48, 36, 0, 0, 1)
    G = ('#3fae4a', '#8fe08a', '#1f6a34')
    b.blob(["29.6,22 27,26.4 28.8,26.6 30.6,22.6", "31.4,22 34,26.4 32.2,26.6 30.4,22.6"], *G)   # ribbon tails
    b.blob([_oval(26.6, 18.6, 3.4, 2.4, -20), _oval(34.4, 18.6, 3.4, 2.4, 20)], *G)    # bow loops
    b.blob([E(30.5, 19.6, 1.7, 1.7)], '#4fc05a', '#a6ec8a', '#1f6a34')               # knot
    b.outline(OUT)
    b.img.put(26, 19, hx('#1f6a34'))                                                 # the holes in the loops
    b.img.put(27, 19, hx('#1f6a34'))
    b.img.put(34, 19, hx('#1f6a34'))
    b.img.put(35, 19, hx('#1f6a34'))
    b.img.put(25, 17, hx('#c8f8b8'))
    b.img.put(30, 19, hx('#c8f8b8'))
    b.onto(s, 0, 0)
    sparkle(s, 37, 8, hx('#ffffff'), hx('#d8ecff'))
    return s


# ---------------------------------------------------------------- Forge Charm
_ANVIL = ["OOOOOOOO...", "OOOOOOOOOOO", ".OOOOOOO...", "...OOO.....", "..OOOOO....", ".OOOOOOO..."]


def forge_charm():
    """A charm the smiths hang over the anvil for luck: a gold amulet with an anvil struck on its ember
    stone, glowing in the dark of the Forge. It raises the chance of an upgrade there."""
    s = scenes.Img(48, 36)
    s.bands([(0, '#1c1220'), (12, '#261824'), (24, '#321c22')])
    scenes.halo(s, 24, 38, 24, '#4a2022')                                                            # the coals' light from below
    scenes.halo(s, 24, 38, 15, '#6a2a20')
    scenes.halo(s, 24, 19, 15, '#3e2228')                                                            # and the charm's own
    scenes.halo(s, 24, 19, 12, '#5a2c26')
    for y in range(0, 31):                                                                           # the Forge's brick wall, dim
        for x in range(48):
            if y % 5 == 4 or (x + ((y // 5) % 2) * 5) % 10 == 0:
                s.put(x, y, scenes.blend(s.p[y][x], '#0c0810', .5))
    s.rect(0, 31, 47, 35, '#1a0e12')                                                                 # the bed of coals
    for x in range(48):
        s.put(x, 31 + (x * 7) % 3 // 2, '#2c161a')
        if (x * 5) % 7 < 2:
            s.put(x, 32 + (x % 3), FIRE['R'])
        if (x * 11) % 13 == 0:
            s.put(x, 33, FIRE['n'])
            s.put(x + 1, 33, FIRE['r'])
    sp = Sprite(48, 36, 0, 0, 1)
    GOLD = ('#e0a42e', '#fff0a0', '#8a5418')
    sp.blob([E(24, 7.6, 2.4, 2.2)], *GOLD)                                                           # the bail it hangs by
    sp.blob([E(24, 19, 9.4, 9.4)], *GOLD, hd=2, ld=2)                                                # the gold setting
    stone = sp.mask([E(24, 19, 7, 7)])
    for x, y in stone:                                                                               # the ember stone, glowing
        d = math.hypot(x + .5 - 24, y + .5 - 19)
        sp.img.p[y][x] = col('#c8341e') if d < 3.4 or (d < 4.6 and (x + y) % 2) else FIRE['R'] if d > 6.2 else col('#a02420')
    for x, y in stone:
        if (x + 1, y + 1) not in stone or (x, y + 1) not in stone:
            sp.img.p[y][x] = FIRE['R']
    sp.outline(OUT)
    sp.img.put(24, 7, col(OUT))                                                                      # the hole in the bail
    for a in range(0, 360, 45):                                                                      # rivets round the setting
        x, y = round(23.5 + 7.9 * math.cos(math.radians(a))), round(18.5 + 7.9 * math.sin(math.radians(a)))
        sp.img.put(x, y, col('#8a5418'))
        sp.img.put(x - 1, y - 1, col('#fff0a0'))
    anvil = {(18 + gx, 16 + gy - 1) for gy, row in enumerate(_ANVIL) for gx, ch in enumerate(row) if ch == 'O'}
    for x, y in anvil:                                                                               # a gold anvil set in the stone
        for q in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
            if q not in anvil and q in stone:
                sp.img.put(q[0], q[1], col('#4a140e'))
    for x, y in anvil:
        sp.img.put(x, y, col('#fff0a0' if (x, y - 1) not in anvil else '#b07024' if (x + 1, y) not in anvil or (x, y + 1) not in anvil else '#ffd24a'))
    sp.img.put(17, 14, col('#ffffff'))                                                               # a glint on the gold
    sp.img.put(18, 13, col('#ffffff'))
    sp.onto(s, 0, 0)
    for i in range(9):                                                                               # the chain, up out of the picture
        for side in (-1, 1):
            x, y = 24 + side * (2 + i * .9), 5 - i * .6
            s.put(round(x), round(y), '#ffe08a' if i % 2 else '#b07a24')
    for x, y, k in ((10, 24, 'n'), (37, 26, 'y'), (12, 12, 'r'), (38, 10, 'n'), (35, 18, 'y'), (8, 18, 'r'), (41, 21, 'n')):   # embers rising
        s.put(x, y, FIRE[k])
    sparkle(s, 36, 13, hx('#ffffff'), hx('#ffd24a'))
    sparkle(s, 11, 7, hx('#fff6c8'), hx('#f68a2c'))
    return s


CARDS = {'torch': torch, 'hearth_blessing': hearth_blessing, 'coral_shield': coral_shield, 'tide_blessing': tide_blessing,
         'oak_club': oak_club, 'root_blessing': root_blessing, 'feather_cloak': feather_cloak, 'gale_blessing': gale_blessing,
         'coal_gauntlet': coal_gauntlet, 'ash_cloak': ash_cloak, 'phoenix_plume': phoenix_plume, 'fury_blessing': fury_blessing,
         'cinder_blessing': cinder_blessing, 'shell_blade': shell_blade, 'kelp_wrap': kelp_wrap, 'tidal_trident': tidal_trident,
         'feast_blessing': feast_blessing, 'mend_blessing': mend_blessing, 'stone_helm': stone_helm, 'thorn_whip': thorn_whip,
         'ironbark_shield': ironbark_shield, 'thorn_blessing': thorn_blessing, 'stone_blessing': stone_blessing,
         'talon_blade': talon_blade, 'cloud_charm': cloud_charm, 'storm_crown': storm_crown, 'rally_blessing': rally_blessing,
         'finish_blessing': finish_blessing,
         'charcoal': charcoal, 'driftwood': driftwood, 'pebble': pebble, 'feather': feather,
         'elemental_totem': elemental_totem,
         'ember_dagger': ember_dagger,
         'magma_plate': magma_plate,
         'kindle_blessing': kindle_blessing,
         'flame_lash': flame_lash,
         'pyre_blessing': pyre_blessing,
         'blaze_blessing': blaze_blessing,
         'pearl_ring': pearl_ring,
         'wave_buckler': wave_buckler,
         'spring_blessing': spring_blessing,
         'frost_spear': frost_spear,
         'frost_blessing': frost_blessing,
         'rain_blessing': rain_blessing,
         'flint_axe': flint_axe,
         'bark_vest': bark_vest,
         'boulder_blessing': boulder_blessing,
         'crystal_mace': crystal_mace,
         'quake_blessing': quake_blessing,
         'bastion_blessing': bastion_blessing,
         'sky_bow': sky_bow,
         'cloud_cape': cloud_cape,
         'updraft_blessing': updraft_blessing,
         'lightning_rod': lightning_rod,
         'storm_blessing': storm_blessing,
         'squall_blessing': squall_blessing,
         'peppermint_blade': peppermint_blade,
         'yule_blessing': yule_blessing,
         'candy_cane': candy_cane,
         'forge_charm': forge_charm}
