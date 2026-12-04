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


CARDS = {'torch': torch, 'hearth_blessing': hearth_blessing, 'coral_shield': coral_shield, 'tide_blessing': tide_blessing,
         'oak_club': oak_club, 'root_blessing': root_blessing, 'feather_cloak': feather_cloak, 'gale_blessing': gale_blessing,
         'coal_gauntlet': coal_gauntlet, 'ash_cloak': ash_cloak, 'phoenix_plume': phoenix_plume, 'fury_blessing': fury_blessing,
         'cinder_blessing': cinder_blessing, 'shell_blade': shell_blade, 'kelp_wrap': kelp_wrap, 'tidal_trident': tidal_trident,
         'feast_blessing': feast_blessing, 'mend_blessing': mend_blessing, 'stone_helm': stone_helm, 'thorn_whip': thorn_whip,
         'ironbark_shield': ironbark_shield, 'thorn_blessing': thorn_blessing, 'stone_blessing': stone_blessing,
         'talon_blade': talon_blade, 'cloud_charm': cloud_charm, 'storm_crown': storm_crown, 'rally_blessing': rally_blessing,
         'finish_blessing': finish_blessing,
         'charcoal': charcoal, 'driftwood': driftwood, 'pebble': pebble, 'feather': feather,
         'elemental_totem': elemental_totem}
