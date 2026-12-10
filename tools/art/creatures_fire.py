"""Fire creatures: Ember Fox, Fire Salamander, Cinder Moth, Fire Ant, Lava Toad, Sun Lion,
Coal Scorpion, Lava Snail, Ash Viper, Cinder Bull, Flame Falcon."""
import math

import scenes
from px import FIRE, check, hx, mirror, pal
from sprite import E, P, Sprite

OUT = '#1a1020'

# ------------------------------------------------------------------ Ember Fox
FOX = pal(o=OUT, O='#e8762c', d='#b8501e', w='#f6ecd8', c='#d0bc9e', k='#1a1020', y='#ffd24a', r='#e0402a')

FOX_HEAD = mirror(check('fox head', [
    "....o........",
    "...oOo.......",
    "...oOOo......",
    "..oOdOo......",
    "..oOddOo.....",
    "..oOddOOo....",
    "..oOdddOOoooo",
    "..oOOOOOOOOOO",
    "..odOOOOOOOOy",
    ".odOOOOOOOOyy",
    ".odOOOOOOOOOy",
    ".odOOOOkkOOOO",
    "odOOOOOkkOOOO",
    "odOOwwOOOOOOO",
    "owwwwwwwOOOOO",
    ".owwwwwwwwOOO",
    "..oocwwwwwOOO",
    "....ocwwwwOOO",
    ".....ocwwwOOO",
    "......oocwwOO",
    "........ocwOO",
    ".........owkk",
    "..........okk",
    "...........ok",
    "............o",
], 13))

FOX_BODY = mirror(check('fox body', [
    ".......oddddd",
    "......oOddddd",
    ".....oOOddddd",
    "....oOOOddddd",
    "...oOOOOdddww",
    "...oOOOOddwww",
    "..oOOOOOdwwww",
    "..oOOOOdwwwww",
    ".oOOOOOdwwwww",
    ".oOOOOOOdwwww",
    ".oOOOOOdwwwww",
    ".oOOOOOOdwwww",
    ".oOOOOOdwwwww",
], 13))

FOX_TAIL = check('fox tail', [
    ".........r....",
    "........ryr...",
    "........ryyr..",
    ".......ryyyr..",
    ".......ryyyyr.",
    "......oyyyyyro",
    "......owwyywwo",
    ".....owwwwwwwo",
    ".....owwwwwwwo",
    ".....oOwwwwwOo",
    ".....oOOOwwOOo",
    "....oOOOOOOOOo",
    "....oOOOOOOOdo",
    "...oOOOOOOOOdo",
    "...oOOOOOOOddo",
    "..oOOOOOOOOdo.",
    "..oOOOOOOOddo.",
    ".oOOOOOOOddo..",
    ".oOOOOOOddo...",
    "oOOOOOdddo....",
    "oOOOddddo.....",
    ".oooooo.......",
], 14)


def ember_fox():
    s = scenes.fire(0, volcano=None, sun=(17.5, 17, 17, '#ffcf5a'))
    s.blit(FOX_TAIL, FOX, 29, 12)
    s.blit(FOX_BODY, FOX, 5, 23)
    s.blit(FOX_HEAD, FOX, 5, 3)
    s.put(12, 14, FOX['w'])
    s.put(22, 14, FOX['w'])
    for x, y, k in ((41, 8, 'y'), (44, 11, 'r'), (39, 5, 'r'), (45, 6, 'y')):
        s.put(x, y, FOX[k])
    return s


# ------------------------------------------------------------ Fire Salamander
def fire_salamander():
    s = scenes.fire(1, volcano='left', ground='#231520')
    scenes.poly(s, [(3, 28), (9, 25.5), (41, 25.5), (46, 28), (47, 33), (1, 33)], '#8f4c38')
    scenes.poly(s, [(4, 27.6), (9, 25.5), (41, 25.5), (45, 27.6), (40, 27), (10, 27)], '#bd6a41')
    for x, y in ((6, 30), (12, 31), (30, 31), (41, 30), (22, 32), (36, 32)):
        s.put(x, y, '#6f3628')
    sp = Sprite(48, 36, 0, 0, 1)
    BK, HI, LO = '#262531', '#52526e', '#100f17'
    Y1, Y2 = '#ffd21f', '#e39a12'
    sp.blob(["35,21 38.5,21 42.5,25.5 44.6,26.6 44.6,27.6 39,27.6 37.5,24.5"], LO)        # far front leg
    sp.blob(["19,23.5 22.5,23.5 24.5,26.6 23,27.6 18.5,27.6"], LO)                          # far hind leg
    sp.blob(["16,17.6 11,16.8 7,14 5.2,10.4 3.4,11 4.2,15.2 7.6,20 13,24.2 17,24.4"], BK, HI, LO)  # tail
    sp.blob([E(24, 21, 11.5, 4.7), "31,16.6 37,15.6 37,23.6 31,25"], BK, HI, LO)            # body and neck
    sp.blob([E(38.6, 19.2, 6.0, 4.4)], BK, HI, LO)                                          # head
    sp.blob(["28.5,23 32,23 35.5,27 38.6,28.4 38.6,29.6 33,29.6 31,26.4"], BK, HI, LO)      # near front leg
    sp.blob(["14,22.6 18.4,23.6 17.4,27 14.6,29.6 9.4,29.6 9.4,28.4 12.6,27"], BK, HI, LO)  # near hind leg
    for blob_, c in (([E(20, 19.6, 2.3, 1.5)], Y1), ([E(26.5, 18.8, 2.6, 1.6)], Y1), ([E(31.5, 18.6, 1.6, 1.3)], Y1),
                     ([E(15.5, 20.4, 1.5, 1.2)], Y1), ([E(23, 23.6, 1.9, 1.1)], Y1), ([E(29, 22.6, 1.5, 1.0)], Y1),
                     ([E(10.4, 17.8, 1.5, 1.1)], Y1), ([E(6.6, 14.6, 1.1, 1.3)], Y1),
                     ([E(36.4, 17.2, 1.7, 1.2)], Y1),
                     ([E(33.2, 26.6, 1.1, .9)], Y1), ([E(14.6, 26.4, 1.2, .9)], Y1)):
        m = sp.mask(blob_)
        for x, y in m:
            if sp.img.p[y][x][3]:
                sp.img.p[y][x] = hx(c if (x + 1, y + 1) in m else Y2)
    sp.outline(OUT)
    sp.img.rect(40, 18, 41, 19, hx('#000000'))                                              # eye with a glint
    sp.img.put(40, 18, hx('#f4f1ff'))
    for x in (41, 42, 43, 44):                                                              # mouth line
        sp.img.put(x, 21, hx('#5a5a78'))
    sp.onto(s)
    s.blit(["..r..", ".rnr.", ".rnr.", "rnynr", "rnyyr", ".ryr."], FIRE, 2, 4)                # a little flame on the tail tip
    for x, y, k in ((8, 6, 'y'), (10, 9, 'n'), (1, 3, 'n')):
        s.put(x, y, FIRE[k])
    return s


# ---------------------------------------------------------------- Cinder Moth
def cinder_moth():
    s = scenes.fire(2, volcano='right')
    sp = Sprite()
    WG, WH, WL = '#7a6862', '#a8958b', '#4c3e3f'
    sp.blob(["1,1 12,1 16,5 15,10 9,13 3,11 1,7"], '#8f5d47', '#bd8560', '#5c3a32', both=True)       # hindwings
    sp.blob(["1,-6 8,-12 18,-15 21,-12 20,-5 15,0 6,3 1,2"], WG, WH, WL, both=True)                  # forewings
    for pts in ("6,-9 16,-13 17,-11 7,-7", "4,-1 14,-3 15,-1 5,1"):                                  # pale wing bands
        for x, y in sp.mask([pts], both=True):
            if sp.img.p[y][x] == hx(WG):
                sp.img.p[y][x] = hx(WH)
    for cx, cy in ((13, -7), (10, 7)):                                                               # ember eye spots
        sp.disc(cx, cy, 2.6, '#ff8a2c', both=True)
        sp.disc(cx, cy, 1.5, '#ffd24a', both=True)
        sp.dot(cx, cy, '#2a1618', both=True)
    sp.blob([E(0, 5.5, 2.3, 6.6)], '#3d2b2e', '#5b4446', '#231619')                                  # abdomen
    for y in (2, 5, 8):
        sp.dots(((-2, y), (-1, y), (0, y), (1, y)), '#ff8a2c')
    sp.blob([E(0, -3.6, 3.1, 3.9)], '#dbcab0', '#f6ead6', '#a9977f')                                 # furry thorax
    sp.blob([E(0, -8.2, 2.3, 1.9)], '#5b4a49', '#7d6a66', '#3a2c2e')                                 # head
    sp.outline(OUT)
    for x0, y0, x1, y1 in ((1, -10, 4, -14), (4, -14, 8, -16)):                                       # feathered antennae
        sp.line(x0, y0, x1, y1, '#d9c8ac', both=True)
    sp.dots(((3, -14), (5, -16), (7, -17), (6, -14)), '#a9977f', both=True)
    sp.dots(((-1.5, -8.6), (.5, -8.6)), '#ffb04a')
    m = sp.mask(["1,-6 8,-12 18,-15 21,-12 20,-5 15,0 6,3 1,2", "1,1 12,1 16,5 15,10 9,13 3,11 1,7"], both=True)
    for x, y in m:                                                                                   # smouldering wing edges
        if abs(x + .5 - 24) > 5 and ((x + 1, y) not in m or (x - 1, y) not in m or (x, y + 1) not in m) and (x + y) % 3 != 0:
            sp.img.p[y][x] = hx('#ff7a2a' if (x + y) % 2 else '#ffd24a')
    sp.onto(s, 0, -1)
    for x, y, k in ((6, 24, 'y'), (9, 27, 'n'), (40, 25, 'y'), (43, 22, 'n'), (37, 28, 'r'), (12, 22, 'r')):
        s.put(x, y, FIRE[k])
    return s


# ------------------------------------------------------------------- Fire Ant
def _legs(sp, specs, c, thick=None):
    for pts in specs:
        p = [tuple(float(v) for v in q.split(',')) for q in pts.split()]
        for a, b in zip(p, p[1:]):
            sp.line(a[0], a[1], b[0], b[1], c)
            if thick:
                sp.line(a[0] + 1, a[1], b[0] + 1, b[1], thick)


def fire_ant():
    s = scenes.fire(3, volcano=None)
    scenes.shadow(s, 28, 31, 18, '#120a12')
    for pts in ("28,22 25,25 22,30", "31,22 33,26 32,30", "34,21.5 40,24 43,30"):                     # far legs, straight onto the scene
        p = [tuple(float(v) for v in q.split(',')) for q in pts.split()]
        for a, b in zip(p, p[1:]):
            s.line(a[0], a[1], b[0], b[1], '#7a1a18')
    sp = Sprite(48, 36, 0, 0, 1)
    R, RH, RL, DK = '#d8452a', '#ff7f52', '#8f1f1c', '#5e1414'
    sp.blob(["20,20.6 17,15 10.5,13.2 5,15.4 2.2,20 4.6,24.2 10,26.4 16.6,25.2"], '#a52a1c', '#d8502a', '#6a1614', hd=2, ld=2)  # abdomen
    for x0 in (13, 8):                                                                                # glowing seams
        for y in range(13, 27):
            x = x0 + (1 if abs(y - 20) > 3 else 0)
            if sp.img.p[y][x][3]:
                sp.img.p[y][x] = hx('#ffd24a' if abs(y - 20) < 2 else '#ff9a3a')
    for x, y in ((3, 19), (3, 20), (3, 21), (4, 20)):                                                 # hot tip
        sp.img.p[y][x] = hx('#ffe07a')
    sp.blob([E(21.4, 21, 1.7, 1.9), E(24.2, 20.6, 1.6, 1.8)], R, RH, RL)                               # waist
    sp.blob([E(30, 18.8, 5.6, 3.7)], R, RH, RL)                                                        # thorax
    sp.blob([E(39, 16.4, 5.2, 4.8)], R, RH, RL)                                                        # head
    sp.blob(["42.4,19 46.6,20.4 45.8,22.6 42.2,21.4"], DK)                                             # mandibles
    sp.outline(OUT)
    for x0, y0, x1, y1 in ((41, 12, 43, 7), (43, 7, 47, 9), (39, 12, 40, 6), (40, 6, 44, 4)):          # antennae
        sp.img.line(x0, y0, x1, y1, hx(OUT))
    sp.img.rect(40, 15, 41, 16, hx('#1a0c10'))                                                         # eye
    sp.img.put(40, 15, hx('#ffe9d0'))
    sp.onto(s)
    for pts in ("27,22 22,24 17,31", "30,22.5 29,27 27,31", "33,22 36,25 38,31"):                     # near legs on top
        p = [tuple(float(v) for v in q.split(',')) for q in pts.split()]
        for a, b in zip(p, p[1:]):
            s.line(a[0] + 1, a[1], b[0] + 1, b[1], OUT)
            s.line(a[0], a[1], b[0], b[1], '#e8502e')
        kx, ky = p[1]
        s.put(int(kx), int(ky), '#ff8a5a')
    for x, y, k in ((1, 14, 'y'), (3, 11, 'n'), (0, 9, 'r'), (6, 9, 'y')):
        s.put(x, y, FIRE[k])
    return s


# ------------------------------------------------------------------ Lava Toad
def lava_toad():
    s = scenes.fire(4, volcano=None, glow=(24, 26, 15, '#d8562e'))
    scenes.shadow(s, 24, 32, 19, '#120a12')
    sp = Sprite()
    B, H, L = '#4a3539', '#6d5257', '#281a1f'
    sp.blob([E(15.5, 8, 5.4, 5.6)], B, H, L, both=True)                                               # hind legs
    sp.blob(["12,12.6 21,12.6 21.6,14.6 11,14.6"], '#5a4146', H, L, both=True)                         # hind feet
    sp.blob([E(0, 5, 15, 9.6), E(0, -3, 11.6, 7.4)], B, H, L, hd=2, ld=2)                              # body and head
    sp.blob([E(0, 8.5, 9, 5.4)], '#6a4a3c', '#8a6450', '#4a3028')                                      # paler belly
    sp.blob([E(7.4, -9.4, 3.9, 3.7)], B, H, L, both=True)                                             # eye bumps
    sp.blob(["7,7 11.6,7 12.6,12.6 13.6,14.6 6,14.6 7,12"], B, H, L, both=True)                        # front legs
    sp.outline(OUT)
    sp.disc(7.4, -9.4, 2.4, '#ffb52e', both=True)                                                     # eyes
    sp.dots(((6, -9.4), (7, -9.4), (8, -9.4)), '#1a0c10', both=True)
    sp.dot(6.6, -10.6, '#fff3c4', both=True)
    for x in range(-10, 10):                                                                          # wide mouth
        sp.dot(x + .5, -1 + (1 if abs(x + .5) > 7 else 0), '#1a0c10')
    sp.dots(((-2, -5.4), (1.4, -5.4)), '#1a0c10')                                                     # nostrils
    cracks = ("-11,2 -8,4 -9,7 -6,9", "9,1 11,4 8,6 10,9", "-3,-13 -1,-10 -3,-8", "3,2 1,5 3,8", "-14,7 -16,10", "14,6 16,9")
    for pts in cracks:                                                                                # lava cracks
        p = [tuple(float(v) for v in q.split(',')) for q in pts.split()]
        for a, b in zip(p, p[1:]):
            sp.line(a[0], a[1], b[0], b[1], '#ff7a2a')
        for a in p[1:-1]:
            sp.dot(a[0], a[1], '#ffd24a')
    sp.dots(((-5, 12), (5, 11), (0, 13)), '#ffb04a')
    sp.dots(((-6, -6), (4, -7), (-12, -1), (12, -2), (13, 3)), H)                                      # warts
    sp.onto(s, 0, 1)
    return s



# ------------------------------------------------------------------- Sun Lion
def sun_lion():
    import math
    s = scenes.fire(5, volcano=None, glow=(24, 15, 17, '#e8763a'))
    scenes.shadow(s, 24, 33, 15, '#120a12')
    sp = Sprite()
    F, FH, FL = '#dba55c', '#f3cc86', '#a9733a'
    sp.blob(["9,8 13,5 15,7 12.6,10.6 10,11.6"], F, FH, FL)                                            # tail
    sp.blob(["13,2.6 15.4,-0.6 17.6,3 16.6,7 13.6,7"], FIRE['n'], FIRE['y'], FIRE['r'])                # its flame tuft
    sp.blob(["-8.6,3 -10,14.6 10,14.6 8.6,3"], F, FH, FL, hd=2, ld=2)                                  # seated body
    sp.blob(["1.6,6 6.4,6 6.6,15 1.4,15"], F, FH, FL, both=True)                                       # front legs
    ray = []
    for i in range(28):                                                                                # the mane: a sun
        a = math.pi * 2 * i / 28
        r = 13.2 if i % 2 == 0 else 9.6
        ray.append((r * math.sin(a), -4 - r * .92 * math.cos(a)))
    sp.blob([ray], FIRE['n'], FIRE['y'], FIRE['r'], hd=2)
    sp.blob([E(0, -4, 9, 8.4)], FIRE['r'], FIRE['n'], FIRE['R'], hd=2, ld=2)
    sp.blob([E(4.6, -9.4, 2, 2)], F, FH, FL, both=True)                                                # ears
    sp.blob([E(0, -3.6, 6, 5.6)], F, FH, FL, hd=2)                                                     # face
    sp.blob([E(0, -0.6, 3.1, 2.3)], '#fff0d0', '#ffffff', '#e2c79a')                                   # muzzle
    sp.outline(OUT)
    sp.dots(((-3.5, -5), (2.5, -5)), '#1a1020')                                                        # eyes
    sp.dots(((-3.5, -6), (2.5, -6)), '#ffd24a')
    sp.dots(((-1.5, -2.4), (-0.5, -2.4), (0.5, -2.4)), '#5a2a1c')                                      # nose
    sp.dots(((-0.5, -1.4), (-1.5, -0.2), (0.5, -0.2)), '#8a5a3a')
    sp.dots(((-4.5, 14), (-2.5, 14), (2.5, 14), (4.5, 14)), FL)                                        # toes
    sp.onto(s, 0, 1)
    for x, y, k in ((4, 6, 'y'), (43, 4, 'n'), (6, 20, 'n'), (44, 22, 'y')):
        s.put(x, y, FIRE[k])
    return s


# -------------------------------------------------------------- Coal Scorpion
def _glow_px(sp, pts, c):
    """Recolour sprite pixels that are already filled (cracks and seams never grow the shape)."""
    for x, y in pts:
        x, y = int(x), int(y)
        if 0 <= x < sp.img.w and 0 <= y < sp.img.h and sp.img.p[y][x][3]:
            sp.img.p[y][x] = hx(c)


def coal_scorpion():
    s = scenes.fire(6, volcano=None)
    s.disc(22, 30.5, 20, hx('#8a2a20'), ry=4.6)                                                        # a bed of embers to stand on
    s.disc(22, 30.5, 16, hx('#c8502a'), ry=3.2)
    for x, y, c in ((6, 31, '#f68a2c'), (11, 33, '#ffd24a'), (20, 32, '#f68a2c'), (29, 33, '#ffd24a'), (36, 31, '#f68a2c'),
                    (14, 29, '#f68a2c'), (21, 29, '#ffd24a'), (28, 29, '#f68a2c'), (4, 30, '#3a1a1e'), (39, 30, '#3a1a1e'),
                    (17, 34, '#3a1a1e'), (25, 34, '#3a1a1e')):
        s.put(x, y, c)
    C, CH, CL = '#37323d', '#625c6c', '#1e1a24'
    far = Sprite(48, 36, 0, 0, 1)
    far.blob(["29,20.6 32,20.6 32.6,13.6 30,13.2"], '#2a2630', '#4a4552', CL)                          # far arm
    far.blob([E(31.4, 10.6, 2.8, 3.2), "29,9 29.8,5 32,2.6 33.4,2.4 35,2.8 35,4 33.6,4.2 32.2,5.6 31.8,8.6",
              "32.4,9.4 34.4,7.8 35.8,6.2 36.6,6.8 36.4,9 34.8,11.6 33,12.4"], '#2a2630', '#4a4552', CL)  # far pincer
    far.outline(OUT)
    far.onto(s, -1, 0)
    sp = Sprite(48, 36, 0, 0, 1)
    _legs(sp, ("15.5,24.6 12.6,27 10.6,31", "19.5,25 17.6,28 16.6,31", "24.5,25 26,28 26.6,31",
               "28.5,24.6 31.4,27 33.6,31"), C)                                                        # near legs
    tail = [(10.6, 19.8), (7.2, 16), (5.6, 11.4), (7.4, 6.8), (11.8, 4.2), (17, 4.4)]
    sp.blob(["18.6,2.4 21.6,3.4 23.6,6.2 24.2,9.8 22.2,7.4 19.6,6.4"], '#ff9a3a', '#ffd24a', '#e0402a')  # ember sting
    for i, (cx, cy) in enumerate(tail):                                                                # tail, bead by bead
        sp.blob([E(cx, cy, 2.7 if i == 5 else 2.5)], C, CH, CL)
    sp.blob(["12,22 14,19.2 19,17.8 26,17.8 31,19.2 33,21.6 32,24.2 28,25.6 16,25.6 12.6,24.4"], C, CH, '#6a3028')  # body, lit from below
    sp.blob(["30.6,21.4 35.6,20.6 37.6,22 36.6,24.6 31,25"], C, CH, CL)                                # near upper arm
    sp.blob(["35,21.6 37.6,17 40.6,18.6 38.4,24"], C, CH, CL)                                          # near forearm
    sp.blob([E(40.4, 16.2, 3.4, 3.8), "37.4,14 38.6,10 41.4,6.6 43.4,5 45.2,5.2 45.4,6.6 43.6,7 42.4,8.6 41.2,11 41,13.6",
             "42,14.4 43.6,12 45.4,10.4 46.6,9.4 47,10.6 46.4,13 45,16 42.8,18.4"], C, CH, CL)         # near pincer
    for (ax, ay), (bx, by) in zip(tail, tail[1:]):                                                     # glowing tail joints
        mx, my, d = (ax + bx) / 2, (ay + by) / 2, math.hypot(bx - ax, by - ay)
        nx, ny = -(by - ay) / d, (bx - ax) / d
        _glow_px(sp, [(mx + nx * t, my + ny * t) for t in (-2, -1, 1, 2)], '#ff7a2a')
        _glow_px(sp, [(mx, my)], '#ffd24a')
    for x0 in (16, 20, 24):                                                                            # seams between the back plates
        _glow_px(sp, [(x0 + (1 if y > 21 else 0), y) for y in range(19, 25)], '#ff7a2a')
        _glow_px(sp, [(x0, 20), (x0 + 1, 22)], '#ffd24a')
    _glow_px(sp, [(36, 21), (36, 22), (37, 23)], '#ff7a2a')                                            # elbow
    _glow_px(sp, [(38, 18), (39, 19), (40, 19)], '#ff7a2a')                                            # wrist
    sp.outline(OUT)
    for x, y in ((12, 27), (17, 28), (26, 28), (31, 27)):                                              # knees
        sp.img.put(x, y, hx('#ff7a2a'))
    sp.img.put(30, 20, hx('#fff6c8'))                                                                  # eye
    sp.img.put(29, 20, hx('#ffd24a'))
    sp.onto(s, -1, 0)
    for x, y, k in ((25, 7, 'y'), (26, 11, 'n'), (24, 13, 'r'), (20, 12, 'y')):                        # sparks off the sting
        s.put(x, y, FIRE[k])
    return s


# ----------------------------------------------------------------- Lava Snail
def lava_snail():
    s = scenes.fire(7, volcano=None, ground='#241620', edge='#5a2a30')
    scenes.shadow(s, 26, 32, 19, '#120a12')
    for x, y, c in ((0, 31, '#8a2a20'), (1, 31, '#c8402a'), (2, 30, '#c8402a'), (3, 31, '#ff7a2a'), (4, 30, '#ff7a2a'),
                    (5, 31, '#ffd24a'), (6, 31, '#ffd24a'), (0, 33, '#8a2a20'), (2, 32, '#8a2a20'), (4, 32, '#c8402a')):
        s.put(x, y, c)                                                                                 # the glowing trail it leaves
    sp = Sprite(48, 36, 0, 0, 1)
    B, BH, BL = '#e8622c', '#ff9a55', '#b03a22'
    R, RH, RL = '#463c46', '#6e6270', '#261e28'
    sp.blob(["36.4,16 36.2,9.6 37.8,9.6 38.4,16"], BL)                                                 # far eye stalk
    sp.blob(["40,16 41.2,8.6 42.8,8.6 42.6,16"], B, BH, BL)                                            # near eye stalk
    sp.blob(["7.6,31.4 9,29 14,26.6 31,26 34,24 35.4,20 36,16.6 38.6,14.6 42,14.8 44.2,17.4 44.4,21 43.4,24.6 41.6,28.6 38.6,31.4"],
            B, BH, BL, hd=1, ld=2)                                                                     # foot, neck and head
    m = sp.blob([E(19, 16.6, 11, 10.6)], R, RH, RL, hd=2, ld=2)                                        # shell of cooled rock
    line = Sprite(48, 36, 0, 0, 1)
    pts = []
    for i in range(61):                                                                                # the lava spiral, hottest inside
        t = i / 60
        r, a = 1 + 6.4 * t + 3.4 * t ** 8, .9 - (1 - t) * 4 * math.pi
        pts.append((18.6 + r * math.cos(a), 16.4 + r * .97 * math.sin(a)))
    for i, (a, b) in enumerate(zip(pts, pts[1:])):
        line.line(a[0], a[1], b[0], b[1], '#ffd24a' if i < 20 else '#ff9a3a' if i < 40 else '#ff7a2a')
    for x, y in m:
        if line.img.p[y][x][3]:
            sp.img.p[y][x] = line.img.p[y][x]
    for x, y in ((20, 11), (21, 12), (14, 21), (15, 22), (11, 16), (11, 17), (24, 16)):                # cracks and glints in the rock
        sp.img.put(x, y, hx(RL))
    for x, y in ((18, 11), (19, 22), (24, 14), (22, 21)):
        sp.img.put(x, y, hx(RH))
    for x, y in ((15, 28), (21, 28), (27, 28), (33, 27), (37, 23), (39, 26), (38, 19)):                # freckles
        sp.img.put(x, y, hx('#cf4f26'))
    sp.blob([E(36.6, 8.2, 1.8), E(42.4, 7.0, 2.2)], '#fff6c8')                                         # eyes
    sp.outline(OUT)
    sp.img.put(36, 8, hx('#1a1020'))
    sp.img.rect(42, 6, 42, 7, hx('#1a1020'))
    for x in (41, 42, 43):                                                                             # mouth
        sp.img.put(x, 22, hx('#8a2a1c'))
    sp.onto(s)
    return s


# ------------------------------------------------------------------ Ash Viper
def _path(pts, step=.5, smooth=2):
    """Points every `step` along a polyline whose corners are rounded off first."""
    p = [tuple(float(v) for v in q.split(',')) for q in pts.split()]
    for _ in range(smooth):
        q = [p[0]]
        for a, b in zip(p, p[1:]):
            q += [(a[0] * .75 + b[0] * .25, a[1] * .75 + b[1] * .25), (a[0] * .25 + b[0] * .75, a[1] * .25 + b[1] * .75)]
        p = q + [p[-1]]
    out = []
    for a, b in zip(p, p[1:]):
        n = max(1, int(math.hypot(b[0] - a[0], b[1] - a[1]) / step))
        out += [(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n) for i in range(n)]
    return out + [p[-1]]


def _tube(pts, r0, r1=None, dx=0, dy=0):
    """Discs along a path: a thick rounded stroke for `blob` and `mask`, r0 wide at its start and r1 at its end."""
    path = _path(pts)
    r1 = r0 if r1 is None else r1
    return [E(x + dx, y + dy, r0 + (r1 - r0) * i / (len(path) - 1)) for i, (x, y) in enumerate(path)]


def _edge(sp, m):
    """A dark line round the pixels `m` where they lie over what is already drawn."""
    for x, y in m:
        for nx, ny in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
            if (nx, ny) not in m and 0 <= nx < sp.img.w and 0 <= ny < sp.img.h and sp.img.p[ny][nx][3]:
                sp.img.p[ny][nx] = hx(OUT)
    return m


def _part(sp, shapes, base, hi=None, lo=None, **kw):
    """A blob that keeps a dark line between itself and what is already drawn."""
    _edge(sp, sp.mask(shapes, kw.get('both', False)))
    return sp.blob(shapes, base, hi, lo, **kw)


def ash_viper():
    s = scenes.fire(8, volcano=None, ground='#2e2830', edge='#5c525c', sun=(40.5, 20.5, 5.6, '#ffb04a'))
    scenes.shadow(s, 23, 32, 19, '#120a12')
    for x, y in ((10, 15), (9, 14), (9, 13), (10, 12), (11, 11), (11, 10), (10, 9), (9, 8), (9, 7), (10, 6),
                 (38, 16), (37, 15), (37, 14), (38, 13), (14, 4), (15, 3), (15, 2)):                   # wisps of ash
        s.put(x, y, '#8a7a8c' if (x + y) % 3 else '#b0a4b2')
    sp = Sprite(48, 36, 0, 0, 1)
    G, GH, GL = '#8d8891', '#bdb8c0', '#5c5762'
    O, OL = '#f0862e', '#b8521e'

    def coil(pts, r0, r1=None, bx=0, by=4.6, gap=5.5, first=3, spot=2.2, tone=(G, GH, GL)):
        """A stretch of the body: the belly lies towards (bx, by), the saddles on the other side."""
        m = _part(sp, _tube(pts, r0, r1), *tone)
        belly = sp.mask(_tube(pts, r0, r1, bx, by)) & m
        for x, y in belly:                                                                             # ember belly
            sp.img.p[y][x] = hx(OL if (x + 1, y + 1) not in m else O)
        path, k = _path(pts), math.hypot(bx, by)
        for cx, cy in path[int(first * 2)::int(gap * 2)]:                                              # ember saddles over the back
            for x, y in (sp.mask([E(cx - bx / k * (r0 - .6), cy - by / k * (r0 - .6), spot)]) & m) - belly:
                sp.img.p[y][x] = hx('#e8622c')
        return m

    neck = "24,21 21,17 19.5,12.5 21.5,8.5 26,6.2 30,6.4"
    coil("9,26.6 6,25.6 3.6,22.6 4,18.6 6,16.6", 2.2, .9, by=3.6, gap=99, first=99)                    # tail tip
    coil("8,27.2 14,28.4 22,28.8 30,28.4 36,27.2", 3.3, gap=27, first=1.5)                             # bottom coil
    coil("14,19 22,17.8 31,19", 2.3, by=9, gap=6, first=2.5, spot=1.7, tone=('#6f6a74', G, GL))        # far side of the upper coil
    coil(neck, 2.9, 2.4, bx=3.2, by=3.2, gap=6, first=6, spot=1.9)                                     # neck
    coil("12,21.6 17,22.6 22.5,23 28,22.6 33,21.6", 3.2, by=5.8, first=2)                              # upper coil
    sp.blob(_tube(neck, 2.9, 2.4)[-8:] + [E(31.4, 5.6, 3.3), E(34.6, 5.4, 3.2), E(38, 5.8, 2.6), E(40.4, 6.2, 1.9)],
            G, GH, GL)                                                                                 # head, grown out of the neck
    sp.blob(["31,8.4 41.4,7.4 39.4,11.8 32,11"], '#6a1422')                                            # inside of the mouth
    sp.blob(["29.4,9 38.8,11.8 37.6,13.4 31.4,12.8 28.4,11"], G, GH, O)                                # lower jaw
    sp.outline(OUT)
    sp.img.rect(34, 3, 37, 3, hx(GL))                                                                  # a slit eye under a heavy brow
    sp.img.rect(35, 4, 37, 4, hx('#ffd24a'))
    sp.img.put(36, 4, hx('#1a1020'))
    sp.img.put(40, 5, hx(GL))                                                                          # nostril
    for x, y in ((39, 8), (39, 9), (37, 8)):                                                           # fangs
        sp.img.put(x, y, hx('#fff6e0'))
    for x, y in ((40, 10), (41, 10), (42, 10), (43, 9), (44, 8), (43, 11), (44, 12)):                  # forked tongue
        sp.img.put(x, y, hx('#ff5a3a'))
    sp.onto(s, 1, 0)
    return s


# ---------------------------------------------------------------- Cinder Bull
def _flame(sp, shapes, both=False):
    """Fill the shapes like a flame: a red rim, orange inside it and a yellow heart."""
    m = sp.mask(shapes, both)
    rim = {q for q in m if any(n not in m for n in ((q[0] + 1, q[1]), (q[0] - 1, q[1]), (q[0], q[1] + 1), (q[0], q[1] - 1)))}
    mid = {q for q in m - rim if any(n in rim for n in ((q[0] + 1, q[1]), (q[0] - 1, q[1]), (q[0], q[1] + 1), (q[0], q[1] - 1)))}
    for x, y in m:
        sp.img.p[y][x] = FIRE['r' if (x, y) in rim else 'n' if (x, y) in mid else 'y']
    return m


def cinder_bull():
    s = scenes.fire(9, volcano=None, glow=(24, 27, 17.5, '#c8502e'), ground='#2a1418', edge='#6a2a2a')
    s.disc(23.5, 32, 17, hx('#5a1e1c'), ry=2.6)                                                        # the ground glows where it stands
    s.disc(23.5, 32, 11, hx('#8a2a20'), ry=1.4)
    sp = Sprite()
    B, BH, BL = '#40302f', '#7a5040', '#241820'
    HD, HH, HL = '#5a3d3c', '#8a5e52', '#35242a'
    sp.blob(["11.6,4 15,4 14.6,11.6 12,11.6"], BL, B, both=True)                                       # hind legs, further back
    sp.blob(["0,-12 5,-11.6 9,-9 11.6,-5 13.6,-2 15.8,1 15.8,4 14.2,7 12,8.6 0,8.8"], B, BH, BL, hd=2, ld=2,
            both=True)                                                                                 # hump and shoulders
    _part(sp, ["4.6,5 11.4,5 10.8,14.4 5.4,14.4"], B, BH, BL, both=True)                               # front legs
    _flame(sp, ["-10.6,-5 -11.6,-9 -11.4,-13 -9,-10.6 -7.4,-16.6 -4.6,-12 -1.6,-17.8 .8,-13 3.6,-16.2 5.6,-11.6 8.4,-14.2 "
                "9.4,-10.4 11.2,-11.6 11.2,-8 10.6,-5"])                                               # the mane: a crest of flames
    horn = "5.6,-8.2 10,-8.6 14,-9.6 17,-12 19.4,-15 20.4,-17 20.6,-13.6 19,-9.6 16,-6.4 11.6,-4.2 6.4,-3.4"
    for x, y in _part(sp, [horn], '#d9cbb2', '#f6ecd8', '#9a8a70', both=True):                         # horns, glowing at the tips
        d = math.hypot(abs(x + .5 - 24) - 20.4, y + .5 - 18 + 17)
        if d < 8:
            sp.img.p[y][x] = hx('#fff6c8' if d < 2.8 else '#ffd24a' if d < 5.4 else '#ff9a3a')
    _part(sp, ["6.6,-4 10.6,-5 12.6,-3.6 11,-1.6 7,-1.4"], HD, HH, HL, both=True)                      # ears
    _part(sp, ["0,-7.6 4.6,-8 7,-6 7.4,-2.6 6.4,.6 5.4,2.6 5.2,5.4 3.8,7.2 0,7.6"], HD, HH, HL, both=True)  # head
    sp.blob(["0,1.4 4.6,1.2 5.4,2.8 5.2,5.4 3.8,7.2 0,7.6"], '#a47c6c', '#c9a08c', '#74544c', both=True)  # muzzle
    sp.outline(OUT)
    sp.dots(((-6, -5), (-5, -5), (-4, -4), (-3, -4), (-2, -3)), HL, both=True)                         # scowling brows
    sp.dots(((-5, -3),), '#ff9a3a', both=True)                                                         # eyes like coals
    sp.dots(((-4, -3),), '#ffd24a', both=True)
    sp.dots(((-3, 3),), '#1a1020', both=True)                                                          # nostrils
    sp.dots(((-2, 5), (-2, 6), (-1, 7)), '#ffd24a', both=True)                                         # nose ring
    sp.dots(((-11, 13), (-10, 13), (-9, 13), (-8, 13), (-7, 13), (-6, 13)), '#ff7a2a', both=True)      # hooves like hot coals
    sp.dots(((-14, 10), (-13, 10)), '#c8402a', both=True)
    sp.dots(((-7, 3), (-8, 3), (-9, 4)), '#ffd24a', both=True)                                         # a snort of fire from each nostril
    sp.dots(((-9, 3), (-10, 3), (-8, 4), (-10, 4), (-11, 4), (-10, 5)), '#f68a2c', both=True)
    sp.dots(((-10, 2), (-11, 3), (-12, 4), (-9, 5), (-11, 5), (-13, 6)), '#e0402a', both=True)
    sp.onto(s, 0, 1)
    return s


# --------------------------------------------------------------- Flame Falcon
FALCON = pal(H='#262a3c', h='#565d7c', c='#f1e3c5', s='#cbb58d', Y='#f2c230', B='#aab2cc', T='#3a3448', E='#ffd83a', e='#f68a2c')

FALCON_HEAD = check('falcon head', [
    "....hhhhH.....",
    "..hhhHHHHH....",
    ".hhHHHHHHHH...",
    ".hHHHHHHHHH...",
    "hHHHHHHHHHH...",
    "hHHHHHHeEHH...",
    ".HHcHHHHHHHY..",
    ".HHcccHHHHYYB.",
    ".HHcccHHccYBB.",
    "..HcccHHccc.B.",
    "...sccHcccc.T.",
    "....ssccc.....",
], 14)


def flame_falcon():
    s = scenes.fire(370, volcano=None)
    sp = Sprite(48, 36, 0, 0, 1)
    C, CH, CL = '#f1e3c5', '#fffaf0', '#cbb58d'
    R, N, Y = '#e0402a', '#f68a2c', '#ffd24a'

    def dist(x, y, line):
        """How far a point is from a bent line."""
        best = 99
        for (ax, ay), (bx, by) in zip(line, line[1:]):
            ln = math.hypot(bx - ax, by - ay)
            t = max(0, min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / ln ** 2))
            best = min(best, math.hypot(x - ax - t * (bx - ax), y - ay - t * (by - ay)))
        return best

    def feathers(lead, trail, quills, base, hi, lo, fire=(.8, 1.6, 2.3), lining=0):
        """A wing or the tail, swept back: `lead` is its front edge out to the tip, `trail` its burning rear edge."""
        lead, trail, quills = P(lead), P(trail), P(quills)
        lines = Sprite(48, 36, 0, 0, 1)
        for (x0, y0), (x1, y1) in zip(quills[::2], quills[1::2]):                                      # the gaps between the feathers
            lines.line(x0, y0, x1, y1, lo)
        for x, y in _edge(sp, sp.mask([lead + trail])):
            a, b = dist(x + .5, y + .5, lead), dist(x + .5, y + .5, lead[-1:] + trail)
            sp.img.p[y][x] = hx(Y if b < fire[0] else N if b < fire[1] else R if b < fire[2] else hi if a < 1 else
                                ('#c9c6c2' if (x + 2 * y - 1) % 5 else '#8a8794') if a < lining else   # pale, flecked wing lining
                                lo if lines.img.p[y][x][3] else base)

    feathers("30.5,10 32.6,4.9 27.9,1.7 18.5,1.5", "22,3.3 19.2,4.3 23.8,5.8 21.1,6.9 25.2,8.3 23.5,9.2 25.3,11.1",
             "30.2,5 22,3.3 30.9,6.6 23.8,5.8 30.6,8.1 25.2,8.3", '#4d5470', '#7a84a6', '#2c3046', (.7, 1.3, 1.9))  # far wing, swept back
    feathers("16.8,9.6 18.6,5.6 8.6,0.6", "6.4,0 7.4,1.6 3.4,0.6 6.8,3 3,3.8 6.6,4.6",
             "15.2,8.6 17.6,3.6 11.8,7 14.2,2", '#5d6688', '#8f99ba', '#343a54', (1, 2, 2.9))          # barred tail, burning at its tip
    body = sp.blob(["31.5,12.5 27,9 22,6.6 18.5,5.6 17,10.5 20.5,14.5 25,18 28,20.5 31,21.6"], C, CH, CL)  # pale body
    bars = Sprite(48, 36, 0, 0, 1)
    for x0, y0 in P("18.5,11.5 21,13.5 23.5,15.5 26,17.5"):                                            # fine bars across the belly
        bars.line(x0, y0, x0 + 5, y0 - 10, '#9c8672')
    for x, y in body:
        if bars.img.p[y][x][3] and sp.img.p[y][x] == hx(C) and (x + 2 * y) % 5:
            sp.img.p[y][x] = bars.img.p[y][x]
    feathers("27.5,18 22.5,24.5 14,25.8 4,25.5",                                                       # near wing, over the body
             "8.6,23.4 6.6,20.8 11.6,21 9.8,18 14.4,18.4 12.8,15.2 16.8,15.6 15.6,12.6 19,13",
             "21,23 8.6,23.4 21.5,22 11.6,21 22,21 14.4,18.4 22.5,20 16.8,15.6", '#6a7396', '#e4dccb', '#3f4560', lining=3.2)
    sp.img.blit(FALCON_HEAD, FALCON, 30, 11)                                                           # dark hood, moustache, hooked beak
    feet = {(25, 21): 0, (26, 21): 0, (25, 22): 0, (26, 22): 0, (27, 22): 0, (25, 23): 1, (27, 23): 1,
            (29, 22): 0, (30, 22): 0, (29, 23): 0, (30, 23): 0, (31, 23): 0, (29, 24): 1, (31, 24): 1}
    for (x, y), toe in _edge(sp, feet).items():                                                        # yellow feet, talons out
        sp.img.put(x, y, hx('#d89a20' if toe else '#f2c230'))
    sp.outline(OUT)
    sp.onto(s)
    for x, y, k in ((0, 5, 'n'), (16, 1, 'r'), (10, 10, 'y'), (6, 9, 'n'), (3, 12, 'r'),
                    (7, 14, 'n'), (4, 17, 'y'), (1, 20, 'n'), (0, 15, 'r')):
        s.put(x, y, FIRE[k])                                                                           # the embers it trails
    return s


def spark_gecko():
    s = scenes.fire(11, volcano=None)

    # ---- a low hot rock the gecko sprawls over
    rk = Sprite(48, 36, 0, 0, 1)
    rk.blob(["7,33 5,25 8,17.5 14,13.5 24,12 34,12.6 41,16 43.5,23 41,33 30,35 18,35"], '#2f1d28', '#4d3242', hd=1)
    for pts, c in (("6,27 12,24 16,30 12,35 8,34", '#25161f'), ("34,29 43,25 41,33 32,34.6", '#25161f'),
                   ("26,13 35,13.6 32,16.5 25,15.5", '#3c2634')):
        rk.poly(pts, c)
    rk.outline(OUT)
    rk.onto(s)
    for pts in (((36, 28), (39, 30), (40, 33)), ((19, 32), (24, 34), (29, 33))):
        for a, b in zip(pts, pts[1:]):
            s.line(a[0], a[1], b[0], b[1], '#ff7a2a')
        for p in pts[1:-1]:
            s.put(p[0], p[1], '#ffd24a')

    # ---- the gecko
    sp = Sprite(48, 36, 0, 0, 1)
    O, OH, OL = '#e8762c', '#ffa34a', '#a8441c'

    def tube(pts, r0, r1):
        out = []
        segs = list(zip(pts, pts[1:]))
        total = sum(math.hypot(b[0] - a[0], b[1] - a[1]) for a, b in segs)
        d = 0
        for a, b in segs:
            L = math.hypot(b[0] - a[0], b[1] - a[1])
            n = max(1, int(L / .5))
            for i in range(n):
                t = i / n
                k = (d + L * t) / total
                out.append(E(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, r0 + (r1 - r0) * k))
            d += L
        out.append(E(pts[-1][0], pts[-1][1], r1))
        return out

    legs = (((29, 15), (31, 10.5), (34, 8.6)), ((29, 21), (31, 25.5), (34, 27.4)),
            ((19, 15), (17.6, 10.6), (14.4, 9)), ((19, 21), (17.4, 25.4), (15.6, 28.4)))
    feet = []
    for hip, knee, foot in legs:
        sp.blob(tube([hip, knee, foot], 1.9, 1.3), O, OH, OL)
        feet.append((knee, foot))
    for knee, foot in feet:
        a = math.atan2(foot[1] - knee[1], foot[0] - knee[0])
        for da in (-1.05, -.35, .35, 1.05):                         # spread toes
            ex, ey = foot[0] + math.cos(a + da) * 3.0, foot[1] + math.sin(a + da) * 3.0
            sp.line(foot[0], foot[1], ex, ey, O)
            sp.dot(ex, ey, OH)

    tail = [(17, 18.5), (13, 19.4), (9, 21.2), (5.6, 23.8), (4.6, 27.2), (6.6, 30.2), (9.8, 30.2),
            (11.2, 27.6), (9.6, 25.6), (7.8, 26.6)]
    sp.blob(tube(tail, 3.0, .9), O, OH, OL)                          # curled tail
    sp.blob([E(24, 18, 8.2, 4.3)], O, OH, OL)                        # body
    sp.blob([E(31.8, 17.8, 2.9, 3.1)], O, OH, OL)                    # neck
    sp.blob([E(37, 17.4, 4.8, 4.1), "38.5,14.2 43.4,15.8 44.6,17.8 43.4,19.8 38.5,21"], O, OH, OL)  # head, snout
    sp.outline(OUT)

    out = hx(OUT)

    def put(x, y, c):
        p = sp.img.p[y][x]
        if p[3] and p != out:
            sp.img.p[y][x] = hx(c)

    for x, y, big in ((20, 17, 1), (25, 16, 1), (23, 20, 1), (28, 19, 1),
                      (17, 19, 0), (13, 19, 0), (9, 21, 0), (6, 24, 0), (5, 28, 0), (8, 30, 0), (10, 27, 0),
                      (35, 20, 0), (32, 17, 0), (31, 12, 0), (31, 24, 0), (18, 12, 0), (18, 24, 0)):
        put(x, y, '#fff2a8')                                         # spark spots
        if big:
            for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                put(x + dx, y + dy, '#ffd24a')

    for x, y, c in ((37, 15, '#ffd24a'), (38, 15, '#1a1020'), (39, 15, '#ffd24a'),
                    (37, 16, '#e0a020'), (38, 16, '#1a1020'), (39, 16, '#e0a020')):
        sp.img.put(x, y, hx(c))                                      # gold eye, slit pupil
    sp.img.put(37, 14, hx(OL))                                       # brow
    sp.img.put(38, 14, hx(OL))
    sp.img.put(43, 17, hx(OL))                                       # nostril

    for y in range(36):                                              # drop shadow on the rock
        for x in range(48):
            if sp.img.p[y][x][3]:
                s.put(x + 1, y + 1, '#140a12')
    sp.onto(s, 0, 0)

    for x, y, k in ((3, 3, 'y'), (12, 1, 'n'), (21, 2, 'r'), (44, 4, 'y'), (46, 9, 'n'),
                    (1, 9, 'r'), (45, 20, 'y'), (2, 16, 'n')):
        s.put(x, y, FIRE[k])
    return s


def flare_hornet():
    def mix(a, b, k):
        a, b = (hx(a) if isinstance(a, str) else a), (hx(b) if isinstance(b, str) else b)
        return tuple(round(a[i] * (1 - k) + b[i] * k) for i in range(3)) + (255,)

    S, OX, OY = 1.1, -1.5, -2.2

    def layer():
        return Sprite(48, 36, OX, OY, S)

    s = scenes.fire(11, volcano=None, ground='#24141a', edge='#4a2228')
    for y in range(36):                                                                                # a dim red-brown sky
        for x in range(48):
            s.p[y][x] = mix(s.p[y][x], '#2a1218', .45)
    scenes.halo(s, 3, 22, 7, '#5a2420')                                                                # the hot tip lights the air
    sp = layer()
    O, OH, OL = '#e8701e', '#ffa040', '#a8441a'
    K, KH, KL = '#2a2028', '#4a3c48', '#140c14'
    T, TH, TL = '#5a2a24', '#8e4e36', '#2a141a'
    for pts in (((26, 21), (24, 24), (26, 26)), ((29, 21), (29, 25), (31, 26)), ((32, 20), (34, 23), (36, 24))):  # tucked legs
        for a, b in zip(pts, pts[1:]):
            sp.line(a[0], a[1], b[0], b[1], '#6a3a30')
        sp.dot(pts[-1][0], pts[-1][1], '#c8602a')
    abd = sp.blob(["24,18 22,14.5 16,13.5 10,14.5 5.5,17.5 3,21.5 6,24 12,25.5 19,24.5 23,21.5"], O, OH, OL, hd=1, ld=2)
    swap = {hx(O): hx(K), hx(OH): hx(KH), hx(OL): hx(KL)}
    for x, y in abd:
        ux, uy = (x + .5 - OX) / S, (y + .5 - OY) / S
        f = ux + .35 * (uy - 19)
        if (f - 1) % 5 < 2 or ux > 20.5:                                                               # black bands
            c = sp.img.p[y][x]
            sp.img.p[y][x] = swap.get(c, c)
        d = math.hypot(ux - 3.5, uy - 22)                                                              # the tip glows like a coal
        if d < 6.2:
            sp.img.p[y][x] = hx('#fff6c8' if d < 2.2 else '#ffd24a' if d < 3.6 else '#f68a2c' if d < 5 else '#e0402a')
    sp.blob([E(24.2, 19, 1.8, 1.6)], T, TH, TL)                                                        # waist
    sp.blob([E(28.5, 17, 5.5, 4.8)], T, TH, TL, hd=2)                                                  # brown thorax
    sp.blob([E(29.5, 14.2, 1.8, 1)], O, OH, OL)                                                        # orange marks
    sp.blob([E(31.5, 20, 1.4, .9)], O, OH, OL)
    sp.blob(["38.6,20.6 41.8,21 41.2,22.8 38.6,22.6"], '#7a3a1c')                                      # mandible
    sp.blob([E(37.2, 17.5, 4.2, 5)], '#f2a52a', '#ffd060', '#b86a1a')                                  # yellow face
    sp.blob([E(36.8, 13.4, 3, 1.6)], '#a8501e', '#d07030', '#7a3a1c')                                  # brown crown
    sp.blob(["34,13.6 35.6,12.6 37,13.6 37.4,17 36.6,20.4 35,21 33.6,18"], '#3a1c1c', '#7a3a2a', '#1a0c10')  # crescent eye
    sp.outline(OUT)
    sp.dot(35.6, 14.2, '#ffe9d0')                                                                      # eye glint
    sp.dot(40.6, 18, '#b86a1a')                                                                        # face groove
    for a, b in (((37, 12.4), (39, 8)), ((39, 8), (43, 6.4)), ((38.6, 12.6), (41, 9.4)), ((41, 9.4), (44.6, 8.6))):  # antennae
        sp.line(a[0], a[1], b[0], b[1], OUT)
    sp.onto(s)
    w = layer()
    for x, y in w.mask(["25,14 20,7 13,4 7,4 6,6 11,9 18,13 23,15.5"]):                                # the blur of the beat
        s.p[y][x] = mix(s.p[y][x], '#f6e6d6', .22)
    for pts in ("25,14 19,10 13,9 11,10.5 15,13 22,15", "27,13 22,6 15,3 9,3 8,5 13,8 20,12 25,14.5"):
        m = w.mask([pts])
        for x, y in m:
            edge = any(n not in m for n in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)))
            s.p[y][x] = mix(s.p[y][x], '#fff4e4', .8 if edge else .5)
    vein = layer()
    vein.line(26, 13, 11, 4, '#000000')
    vein.line(23, 14, 13, 10, '#000000')
    for y in range(36):
        for x in range(48):
            if vein.img.p[y][x][3]:
                s.p[y][x] = mix(s.p[y][x], '#c89a80', .5)
    for x, y, k in ((1, 28, 'n'), (6, 30, 'y'), (0, 17, 'r'), (9, 28, 'r'), (45, 3, 'n'), (42, 28, 'y'),
                    (31, 3, 'r'), (46, 15, 'n'), (19, 31, 'n')):
        s.put(x, y, FIRE[k])
    return s


def blaze_tiger():
    s = scenes.fire(11, volcano=None, ground='#2a1418', edge='#5a2a2a')
    for x, y in ((3, 33), (4, 33), (40, 34), (41, 34), (42, 33), (20, 35), (30, 34)):
        s.put(x, y, '#120a10')                                                                     # scorch marks
    scenes.shadow(s, 23, 31, 19, '#120a12')
    sp = Sprite(48, 36, 0, 0, 1)
    O, OH, OL = '#e8762c', '#ffa552', '#a8461c'
    FO, FOL = '#a8501e', '#6e2c14'
    W, WL = '#f6e6c8', '#cdb593'
    K = OUT

    sp.blob(["28,20 32,20 31.5,26 30.6,30.6 26.4,30.6 26.8,29.4 28,25.6"], FO, None, FOL)        # far front leg, stepping back
    sp.blob(["15,19 19.5,19 20,25 20.8,30.6 16.4,30.6 16.6,29.4 16,25"], FO, None, FOL)          # far hind leg, stepping forward
    tail = sp.blob(_tube("11,14 7.6,12.6 5.6,9.6 5.8,6.8 7.6,5", 1.8, 1.2), O, OH, OL)            # tail held up
    body = sp.blob([E(21, 17, 12.5, 6), E(12, 16.5, 5.5, 6), E(29, 16, 5.5, 6.5), "31,12 37,14 38,20 33,22.5",
                    E(39, 18.5, 5.5, 5), E(44, 20, 2.8, 2.6), E(36.8, 13.8, 1.8, 2)], O, OH, OL, ld=2)  # body, low head
    sp.blob(["31,19 35.4,19 36.4,25 38,29.4 38.2,30.6 33.4,30.6 33,26"], O, None, OL)            # near front leg, reaching
    sp.blob(["9,17 15.6,18 14.4,23 12.4,26.6 12,30.6 7.4,30.6 7.8,29.4 9,26"], O, None, OL)      # near hind leg

    # pale belly and muzzle
    for x, y in sp.mask([E(21, 23.5, 10, 2.8)]) & body:
        sp.img.p[y][x] = hx(WL if (x, y + 1) not in body else W)
    for x, y in sp.mask([E(43.5, 21.2, 3.4, 2.0)]) & body:
        sp.img.p[y][x] = hx(W)

    # tail rings
    for ry in (6, 9, 12):
        for x, y in tail - body:
            if y == ry:
                sp.img.p[y][x] = hx(K)

    # stripes down the flanks, burning where they meet the back
    tops = {}
    for x, y in body:
        if x not in tops or y < tops[x]:
            tops[x] = y
    F1 = [".r.", ".n.", "rnr", "nyn"]
    F2 = [".r.", ".r.", "rnr", "nyn", "nyn"]
    for n, (x0, L) in enumerate(((12, 5), (16, 6), (20, 7), (24, 6), (28, 6), (32, 4))):
        t = tops[x0]
        for i in range(L):
            for x in ((x0 + i // 3, x0 + i // 3 + 1) if i < 2 else (x0 + i // 3,)):
                y = t + i
                if (x, y) in body and sp.img.p[y][x] != hx(W):
                    sp.img.p[y][x] = hx(K)
        if n % 2:
            sp.img.blit(F2, FIRE, x0 - 1, t - 4)
        else:
            sp.img.blit(F1, FIRE, x0 - 1, t - 3)
    for x, y in ((13, 21), (14, 21), (12, 23), (13, 23), (34, 22), (35, 22), (34, 24), (35, 24),
                 (38, 14), (38, 15), (40, 14), (36, 19), (37, 20), (36, 21)):
        if sp.img.p[y][x][3]:
            sp.img.p[y][x] = hx(K)
    sp.img.blit(F2, FIRE, 6, 0)                                                                  # flame on the tail tip

    sp.outline(OUT)
    sp.img.put(40, 17, hx('#ffd24a'))                                                            # eye
    sp.img.put(41, 17, hx(K))
    sp.img.put(39, 16, hx(K))
    sp.img.put(46, 19, hx(K))                                                                    # nose
    sp.img.put(45, 19, hx('#5a2028'))
    for x, y in ((43, 22), (44, 22), (45, 21)):                                                  # mouth
        sp.img.put(x, y, hx('#5a2028'))
    for x, y in ((9, 30), (35, 30), (36, 30)):                                                   # toes
        sp.img.put(x, y, hx(OL))
    sp.onto(s, 0, 0)
    for x, y, k in ((14, 5, 'y'), (22, 3, 'n'), (30, 4, 'r'), (3, 2, 'n'), (26, 6, 'y')):
        s.put(x, y, FIRE[k])
    return s


def scarlet_ibis():
    s = scenes.fire(11, volcano=None, ground='#1e1219', edge='#3a2030', sun=(31, 25, 9, '#ffb04a'))
    s.disc(37, 32, 10, hx('#8a2a20'), ry=1.8)                                                          # a lava pool on the shore
    s.disc(37, 32, 6.5, hx('#e0602a'), ry=1.0)
    for x, y in ((34, 32), (38, 32), (41, 31)):
        s.put(x, y, '#ffd24a')
    scenes.shadow(s, 20, 32, 7, '#120a12')
    sp = Sprite(48, 36, 0, 0, 1)
    R, RH, RL = '#f2442e', '#ff8a64', '#b02024'
    W, WH, WL = '#d42a2a', '#ff5a48', '#7e1220'
    LEG, LEGL = '#ff8a6a', '#c04a3a'
    sp.line(20, 19, 20, 31, LEG)                                                                       # standing leg
    sp.line(21, 19, 21, 30, LEGL)
    sp.line(17, 31, 25, 31, LEG)                                                                       # toes
    sp.line(22, 19, 26, 23, LEG)                                                                       # tucked leg
    sp.line(26, 23, 23, 25, LEG)
    _flame(sp, ["11,13 6,9 7,12.5 2,11.5 4.5,14.5 0.5,15.5 4.5,17 2,19.5 7,18 11,17.5"])               # wing tips burning
    sp.blob(["12,14 5,17 6,19 13,19"], R, RH, RL)                                                      # tail
    sp.blob([E(19, 15, 8.5, 5), E(25, 13, 4.6, 4.6)], R, RH, RL, hd=2, ld=2)                           # rounded body, deep chest
    sp.blob(_tube("27,11 29.5,8.5 30.5,5.5 32.5,3.8", 2.4, 2.0), R, RH, RL)                            # S-curved neck
    sp.blob([E(34, 4.6, 2.9, 2.6)], R, RH, RL)                                                         # head
    sp.blob(_tube("36.6,5.2 39,6.6 41.5,9 43.6,13 44.5,16", 1.1, .6), '#e8a07a', '#ffd0b0', '#a85a40') # long curved beak
    _part(sp, ["25,12.5 20,11.6 14,12.4 10,14.5 8,16.5 12,18 20,18.4 24.5,16.6"], W, WH, WL)           # folded wing along the back
    for x0, y0, x1, y1 in ((11, 16, 21, 16), (13, 14, 22, 13.5)):                                       # rows of feathers
        for x in range(x0, x1 + 1, 2):
            y = round(y0 + (y1 - y0) * (x - x0) / max(1, x1 - x0))
            if sp.img.p[y][x] == hx(W):
                sp.img.p[y][x] = hx(WL)
    sp.outline(OUT)
    sp.img.put(34, 4, hx('#1a1020'))                                                                   # eye with a glint
    sp.img.put(34, 3, hx('#ffe9d0'))
    sp.img.put(36, 5, hx('#ffb0a0'))                                                                   # bare face
    sp.onto(s, 0, 0)
    for x, y, k in ((2, 7, 'y'), (5, 5, 'n'), (1, 3, 'r'), (8, 6, 'n')):
        s.put(x, y, FIRE[k])                                                                           # embers off the wing
    return s


def smoke_panther():
    def mixc(a, b, k):
        a, b = (hx(a) if isinstance(a, str) else a), (hx(b) if isinstance(b, str) else b)
        return tuple(round(a[i] * (1 - k) + b[i] * k) for i in range(3)) + (255,)

    s = scenes.fire(11, volcano=None, glow=(28, 20, 15, '#d8562e'), ground='#1c1218', edge='#4a2430')
    scenes.shadow(s, 25, 31, 19, '#0e080c')
    sp = Sprite(48, 36, 0, 0, 1)
    B, BH, BL = '#2b2731', '#615b7c', '#3a2026'          # coal coat, cool rim light, faint warm underside
    FB, FH = '#18151c', '#36324a'
    sp.blob(["15,20 18.5,21 18,25.5 19.4,28.4 19.4,29.6 15.6,29.6 16,25.5"], FB, FH)           # far hind leg
    sp.blob(["29,21 32,21 31.4,26 32.6,29.6 28.4,29.6 29,26"], FB, FH)                           # far front leg
    sp.blob(["37.4,13.4 38.8,10.2 40.8,13.6"], FB, FH)                                           # far ear
    sp.blob(_tube("9,17.5 5,20 3,23 3.4,26 6,27.2", 1.8, 1.3), B, BH, BL)                        # tail, low with an upturned tip
    sp.blob([E(22, 18.4, 10, 3.6), E(13, 18.6, 5, 4.8), E(31, 19.2, 4.4, 4.6),
             "31,15 36,13.6 38,20 33,23"], B, BH, BL)                                              # body, haunch, chest, neck
    sp.blob([E(38.2, 16.8, 4.4, 3.9), E(42.4, 18.6, 2.2, 1.9), E(40, 20, 3, 1.5)], B, BH, BL)     # round cat head, short muzzle
    sp.blob(["34.6,14 35.4,10.4 38,13"], B, BH, BL)                                               # near ear
    sp.blob(["9,18 15.5,19.5 14.4,24.5 13.6,27.6 15.6,28.6 15.6,29.6 10,29.6 10.6,26 9.4,23"], B, BH, BL)  # near hind leg
    sp.blob(["31,19 34.6,20.6 37,24.6 39.4,27.4 42.6,28.4 42.6,29.6 36.4,29.6 34.4,27 31.4,24"], B, BH, BL)  # near front paw forward
    sp.outline(OUT)
    sp.img.put(35, 12, hx('#7a3434'))                                                             # inner ear
    sp.img.put(39, 15, hx('#120c12'))                                                             # brow
    sp.img.put(40, 15, hx('#120c12'))
    sp.img.put(39, 16, hx('#ffd24a'))                                                             # ember eye
    sp.img.put(40, 16, hx('#ff7a2a'))
    sp.img.put(44, 18, hx('#0a070c'))                                                             # nose
    for x in (41, 42, 43):                                                                        # mouth line
        sp.img.put(x, 20, hx('#120c12'))
    sp.img.put(44, 19, hx('#120c12'))
    for x, y in ((41, 29), (39, 29), (14, 29), (31, 29)):                                         # claws catching ember light
        sp.img.put(x, y, hx('#ff9a3a'))
    sp.onto(s)
    for x0, y0, top, ph in ((19, 14, 3, 0), (26, 14, 5, 2.2), (6, 18, 9, 1)):                     # soft smoke drifting back
        for y in range(y0, top, -1):
            k = y0 - y
            x = round(x0 - k * .35 + math.sin(k * .5 + ph) * 1.6)
            if k > 6 and (x + y) % 2:
                continue
            a = .75 if k < 4 else .55 if k < 8 else .4
            for dx in ((0, 1) if 2 < k < 8 else (0,)):
                if 0 <= x + dx < 48 and 0 <= y < 36 and not sp.img.get(x + dx, y)[3]:
                    s.put(x + dx, y, mixc(s.get(x + dx, y), '#bdb2c0', a))
    for x, y, k in ((44, 31, 'y'), (46, 33, 'n'), (2, 32, 'n'), (6, 34, 'y'), (22, 33, 'r'), (45, 25, 'r'), (1, 21, 'y')):
        s.put(x, y, FIRE[k])
    return s


def inferno_ram():
    s = scenes.fire(11, volcano='left')
    rock = [(4, 36), (6, 32), (11, 30.5), (37, 30.5), (42, 32), (45, 36)]
    scenes.poly(s, rock, '#4a2c32')
    scenes.poly(s, [(6, 32), (11, 30.5), (37, 30.5), (42, 32), (37, 31.8), (11, 31.8)], '#8a4a3a')
    for x, y in ((10, 34), (17, 33), (26, 34), (33, 33), (38, 35), (21, 35)):
        s.put(x, y, '#2e1a22')
    for x, y in ((14, 32), (29, 32), (35, 32)):
        s.put(x, y, '#b8603e')

    sp = Sprite(48, 36, 0, 0, 1)
    B, BH, BL = '#7a4e34', '#a87250', '#4a2c22'
    M, MH, ML = '#e2cfae', '#fbf0d8', '#ad9572'
    HN, HNH, HNL = '#d8b07a', '#f6dca6', '#94643a'

    # far legs, in shade
    sp.blob(["30.4,20.5 32.6,20.5 32.4,29.6 30.8,29.6"], BL)
    sp.blob(["16,21 18.4,21 18.4,29.6 16.8,29.6"], BL)
    # tongues of fire streaming back off the horn
    for t in ("25,8 22.2,5 22.4,1.6 24.6,3.6 26.6,5.4",
              "26.8,4.4 25.6,1.2 27,-0.6 29.4,1.6 30.2,3",
              "30.4,2.6 30.6,-0.8 32.8,-1 33.6,1.4 34.6,3.2",
              "34.6,3.6 36.2,1.2 38,0.4 37.6,3.4 36.6,5.6"):
        _flame(sp, [t])
    # body, chest and neck
    sp.blob([E(20, 18, 10.4, 5.4), E(11.6, 18, 3.6, 4.6), E(27, 18.6, 4, 4.6),
             "27,14 31,8 36,8 36.5,12 34,17 30,21.5 26,21"], B, BH, BL, hd=1, ld=2)
    # near legs
    _part(sp, ["10.5,19 15.5,19 14.6,24 14.4,29.6 12.6,29.6 12.4,24.5 11,22"], B, BH, BL)
    _part(sp, ["26,20.5 30,20.5 29.4,24 29.6,29.6 27.8,29.6 27.4,24"], B, BH, BL)
    # head, raised, with a long pale muzzle
    sp.blob([E(37.5, 8.2, 3.4, 3), "37,6 41,7.2 43.4,9.8 43,12 39.5,12.6 37,11.6"], B, BH, BL)
    sp.blob([E(41.2, 10.4, 2.2, 1.9)], M, MH, ML)
    # small pale rump patch and belly
    for x, y in sp.mask([E(9.6, 18.6, 1.6, 2.6)]):
        if sp.img.p[y][x][3]:
            sp.img.p[y][x] = hx(M)
    for x in range(15, 26):
        if sp.img.p[23][x][3]:
            sp.img.p[23][x] = hx('#a07c5c')
    # lower legs paler, dark hooves
    for x in range(10, 34):
        for y in range(26, 29):
            if sp.img.p[y][x][3] and sp.img.p[y][x] != hx(BL):
                sp.img.p[y][x] = hx('#a88464')
        if sp.img.p[29][x][3]:
            sp.img.p[29][x] = hx('#1e1416')
    # the great curled horn: a real spiral, burning along its outer curve
    cx, cy = 30.4, 8.6
    path = "35.6,5 32.6,3 28.6,3.4 26,6.6 26,10.6 28.6,13.6 32,14 34.2,11.6 33.4,9.2"
    horn = _part(sp, _tube(path, 2.5, 1.0), HN, HNH, HNL)
    groove = Sprite(48, 36, 0, 0, 1)
    pts = [tuple(float(v) for v in q.split(',')) for q in path.split()]
    for a, b in zip(pts[1:], pts[2:-1]):
        groove.line(a[0] + (cx - a[0]) * .18, a[1] + (cy - a[1]) * .18,
                    b[0] + (cx - b[0]) * .18, b[1] + (cy - b[1]) * .18, HNL)
    for x, y in horn:
        d = math.hypot(x + .5 - cx, y + .5 - cy)
        if d > 4.8 and y < 10:
            sp.img.p[y][x] = hx('#ffd24a' if d > 5.6 else '#f68a2c')
        elif groove.img.p[y][x][3]:
            sp.img.p[y][x] = hx(HNL)
    for x, y in ((30, 8), (31, 8), (30, 9), (31, 9)):                                  # the hole of the curl
        if (x, y) not in horn:
            sp.img.p[y][x] = hx(BL)
    sp.outline(OUT)
    sp.img.put(38, 8, hx('#1a1020'))                                                    # eye
    sp.img.put(39, 8, hx('#ffb04a'))
    sp.img.put(38, 7, hx(BL))
    sp.img.put(39, 7, hx(BL))
    sp.img.put(43, 9, hx('#5a3a2a'))                                                    # nostril
    sp.img.put(41, 12, hx('#7a5a44'))                                                   # mouth
    sp.img.put(42, 12, hx('#7a5a44'))
    sp.onto(s, 0, 1)
    for x, y, k in ((19, 3, 'y'), (20, 7, 'n'), (17, 5, 'r'), (41, 3, 'n')):
        s.put(x, y, FIRE[k])
    return s


def solar_scarab():
    s = scenes.fire(11, volcano=None, ground='#b06a3a', edge='#c87e48')
    scenes.poly(s, [(0, 27), (8, 24.5), (18, 26), (30, 23.5), (42, 25.5), (48, 24.5), (48, 29), (0, 29)], '#7a3e2e')
    scenes.poly(s, [(0, 28), (10, 26.8), (22, 27.6), (34, 26.4), (48, 27.4), (48, 29), (0, 29)], '#94502f')
    s.rect(0, 28, 47, 35, '#b06a3a')
    for x in range(48):
        if (x * 5) % 7 < 4:
            s.put(x, 28, '#c87e48')
    scenes.dith(s, 0, 31, 47, 31, '#9a5a34')
    s.rect(0, 32, 47, 35, '#9a5a34')
    scenes.dith(s, 0, 34, 47, 34, '#86492e', 1)
    for x, y, n in ((3, 30, 3), (14, 33, 4), (30, 30, 3), (38, 33, 4), (24, 35, 3), (6, 34, 2)):
        s.rect(x, y, x + n, y, '#cf8a50')
    scenes.shadow(s, 21, 29, 16, '#6a3424')
    scenes.shadow(s, 40, 28, 6, '#7a3a26')

    sp = Sprite(48, 36, 0, 0, 1)
    for x, y in sp.mask([E(40.5, 21, 6.2)]):                                    # the little sun it rolls
        d = math.hypot(x + .5 - 39.4, y + .5 - 19.8)
        sp.img.p[y][x] = hx('#fff6c8' if d < 2 else '#ffd24a' if d < 3.8 else '#f68a2c' if d < 5.4 else '#e0402a')
    LG, LS = '#7a6470', '#3a2a34'
    legs = ((((27, 22), (31, 18.6), (35, 17.6)), LS),        # far foreleg up on the ball
            (((12, 24), (9, 27), (8, 29)), LS),
            (((21, 25), (23, 27.4), (24, 29)), LS),
            (((14, 25), (9, 26.6), (5, 29)), LG),
            (((19, 25), (17, 27.4), (17, 29)), LG),
            (((27, 24), (31, 27), (35.4, 25.4)), LG))         # near foreleg pushing the ball
    for pts, c in legs:
        for a, b in zip(pts, pts[1:]):
            sp.line(a[0], a[1], b[0], b[1], c)
            if c == LG:
                sp.line(a[0], a[1] + 1, b[0], b[1] + 1, LS)
    SH, GH, SL = '#2c2434', '#d0962c', '#120c16'
    ely = _part(sp, [E(16, 19, 11, 7.6)], SH, GH, SL, hd=1, ld=2)               # wing cases
    pro = _part(sp, [E(27.4, 20.4, 4.6, 4.8)], SH, GH, SL, hd=1, ld=1)          # pronotum
    head = _part(sp, ["30,21.6 33,20.8 35.4,22 36,24.2 34.4,25.8 30,25.8"], '#3a3044', '#a07028', SL)
    for x, y in ely:                                                            # curved gold sheen on the dome
        u, v = (x + .5 - 16) / 11, (y + .5 - 19) / 7.6
        r = math.hypot(u, v)
        if sp.img.p[y][x] == hx(SH):
            if v < -.15 and u < .6:
                if .62 < r < .8:
                    sp.img.p[y][x] = hx('#8a6424')
                elif .5 < r <= .62:
                    sp.img.p[y][x] = hx('#4a3a2c')
            elif v > .35 and .72 < r < .86:                                     # edge of the wing case
                sp.img.p[y][x] = hx('#5a4634')
    for x, y in pro:
        u, v = (x + .5 - 27.4) / 4.6, (y + .5 - 20.4) / 4.8
        if sp.img.p[y][x] == hx(SH) and v < -.2 and .5 < math.hypot(u, v) < .8:
            sp.img.p[y][x] = hx('#8a6424')
    for x, y in ely:
        if sp.img.p[y][x] == hx(SH) and (y == 20 and 8 < x < 24):
            sp.img.p[y][x] = hx('#3a2e40')
    for x, y in ely | pro:                                                      # sunlit rim facing open sky
        if not sp.img.get(x + 1, y)[3] and y < 25:
            sp.img.p[y][x] = hx('#ffb04a')
    for x, y in ((9, 15), (10, 14), (11, 13), (12, 13), (13, 12), (14, 12), (26, 17), (27, 17)):
        sp.img.put(x, y, hx('#ffe07a'))
    sp.img.put(12, 13, hx('#fff6c8'))
    sp.img.put(27, 17, hx('#fff6c8'))
    sp.outline(OUT)
    for x, y in head:                                                           # gold rake front of the head
        if not sp.img.get(x + 1, y)[3] or sp.img.get(x + 1, y) == hx(OUT) or (x + 1, y) not in head:
            if (x + 1, y) not in head and x > 32:
                sp.img.p[y][x] = hx('#ffd24a')
    for y in (22, 24):                                                          # rake teeth
        sp.img.put(36, y, hx(OUT))
    sp.img.put(36, 23, hx('#d0962c'))
    sp.img.rect(31, 22, 32, 23, hx('#ff9a3a'))                                  # glowing eye
    sp.img.put(31, 22, hx('#fff6c8'))
    sp.img.put(32, 23, hx('#c8402a'))
    for x, y in ((9, 27), (17, 27), (31, 27)):                                  # gold knees
        sp.img.put(x, y, hx('#d0962c'))
    for x, y in ((33, 25), (29, 24), (7, 27)):
        sp.img.put(x, y + 1, hx(LG))
    sp.onto(s, 0, 0)
    scenes.sparkle(s, 45, 12, '#fff6c8', '#ffd24a')
    for x, y, k in ((36, 12, 'y'), (47, 18, 'n'), (33, 14, 'n'), (44, 9, 'r')):
        s.put(x, y, FIRE[k])
    return s


def lava_crocodile():
    s = scenes.fire(11, volcano=None)
    rock = [(0, 24), (5, 22.5), (10, 24), (16, 23), (22, 24.5), (30, 23.5), (36, 24.5), (42, 22.5), (48, 23.5),
            (48, 28), (0, 28)]
    scenes.poly(s, rock, '#1c1218')                                                                   # black rock behind the pool
    rm = scenes._layer().mask([rock])
    for x, y in rm:
        if (x, y - 1) not in rm:
            s.put(x, y, '#3a2430')
    for y in range(27, 36):                                                                           # the lava pool
        c = '#ffb04a' if y == 27 else '#f68a2c' if y < 30 else '#e0402a' if y < 33 else '#b8321e'
        s.rect(0, y, 47, y, c)
        if y in (29, 32):
            for x in range(48):
                if (x + y) % 2 == 0:
                    s.put(x, y, '#e0402a' if y == 29 else '#b8321e')
    for x, y, n in ((3, 30, 3), (14, 33, 4), (28, 31, 3), (38, 34, 4), (42, 30, 2), (20, 29, 2)):
        s.rect(x, y, x + n, y, '#ffd24a')

    sp = Sprite(48, 36, 0, 0, 1)
    B, BH, BL = '#57484c', '#86737a', '#2a1f25'
    LJ, LJH = '#73594f', '#9a7c6a'
    MC = '#c8402a'

    def top(x):
        return 23 - 6 * math.sqrt(max(0, 1 - ((x - 16) / 15) ** 2))

    def edge(shapes):
        m = sp.mask(shapes)
        for x, y in m:
            for nx, ny in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
                if (nx, ny) not in m and 0 <= nx < 48 and 0 <= ny < 36 and sp.img.p[ny][nx][3] \
                        and sp.img.p[ny][nx] != hx(MC):
                    sp.img.p[ny][nx] = hx(OUT)

    sp.blob(["6,20.6 2,21.8 0,23 0,27 6,27", E(16, 23, 15, 6), "24,18 29,14.8 32,27 24,27"],
            B, BH, BL, hd=2, ld=2)                                                                    # tail, hull, neck
    for x in range(3, 29, 3):                                                                         # ridge of scutes
        sp.blob([E(x, top(x) + .2 if x > 1 else 21.4, 1.3, 1.2)], B, BH, BL)
    sp.blob([E(27, 16.8, 1.2, 1.1)], B, BH, BL)
    sp.poly("28,20.5 47,18 47,24.4 28,22.4", MC)                                                      # inside of the mouth
    sp.blob(["27,16.5 30,14 34,13.4 38,14.6 44,15.4 46.6,15.8 47.4,17.4 46.8,18.6 29,21.2",
             E(31.6, 13.4, 2.2, 1.6), E(45, 15.4, 1.2, 1.0)], B, BH, BL)                              # skull, long snout, eye and nostril bumps
    jaw = ["29,22 46.4,23.4 46.6,24.8 40,25.8 31,26.4 28,24.6"]
    edge(jaw)
    sp.blob(jaw, LJ, LJH, BL)                                                                         # lower jaw
    foot = ["19.5,22.6 24,22.6 26.6,26.6 18.6,26.6"]
    edge(foot)
    sp.blob(foot, B, BH, BL)                                                                          # forefoot on the surface

    def glow(pts, c):
        for x, y in pts:
            if 0 <= x < 48 and 0 <= y < 36 and sp.img.p[y][x][3] and sp.img.p[y][x] not in (hx(MC), hx(OUT)):
                sp.img.p[y][x] = hx(c)

    glow([(x, 21) for x in range(3, 18)], '#e0602a')                                                  # seam between the plate rows
    for x0 in (6, 10, 14):                                                                            # upper plates
        glow([(x0, y) for y in range(int(top(x0)) + 2, 21)], '#ff7a2a')
        glow([(x0, 21)], '#ffd24a')
    glow([(18, y) for y in range(int(top(18)) + 2, 22)], '#ff7a2a')
    glow([(22, y) for y in range(int(top(22)) + 2, 22)], '#ff7a2a')
    for x0 in (8, 12, 16):                                                                            # lower plates, staggered
        glow([(x0, y) for y in range(22, 27)], '#ff7a2a')
        glow([(x0, 21)], '#ffd24a')
    glow([(2, 23), (3, 24), (3, 25)], '#ff7a2a')                                                      # tail seam
    glow([(26, 18), (27, 19), (27, 20)], '#ff7a2a')                                                   # neck seam
    glow([(36, 15), (37, 15), (38, 16), (41, 16), (42, 16)], '#ff7a2a')                               # cracks on the snout
    sp.outline(OUT)
    for y in range(27, 36):                                                                           # sunk in the lava
        for x in range(48):
            sp.img.p[y][x] = (0, 0, 0, 0)
    mp = {(x, y) for y in range(36) for x in range(48) if sp.img.p[y][x] == hx(MC)}
    for x, y in mp:
        if x < 32:
            sp.img.p[y][x] = hx('#6a1420')
    for x in range(33, 47, 2):                                                                        # teeth
        ys = [y for xx, y in mp if xx == x]
        if ys:
            sp.img.p[min(ys)][x] = hx('#fff6e0')
    for x in range(34, 47, 3):
        ys = [y for xx, y in mp if xx == x]
        if len(ys) > 1:
            sp.img.p[max(ys)][x] = hx('#fff6e0')
    for x in (19, 21, 23, 25):                                                                        # claws
        sp.img.put(x, 26, hx('#d9cbb2'))
    sp.img.put(31, 13, hx('#ffd24a'))                                                                 # eye
    sp.img.put(32, 13, hx('#1a1020'))
    sp.img.put(30, 12, hx('#1a1020'))
    sp.img.put(45, 15, hx('#1a1020'))                                                                 # nostril
    sp.onto(s, 0, 0)
    for x in range(48):                                                                               # glow where it meets the lava
        if sp.img.p[26][x][3]:
            s.put(x, 27, '#ffd24a')
            if x % 2 == 0:
                s.put(x, 28, '#ffb04a')
    for x, y, k in ((40, 6, 'y'), (44, 9, 'n'), (6, 8, 'r'), (12, 5, 'n'), (24, 7, 'y')):
        s.put(x, y, FIRE[k])
    return s


def magma_komodo():
    s = scenes.fire(11, volcano=None, ground='#22141c', edge='#4e2630', sun=(37.5, 14, 7.5, '#ffb04a'))
    scenes.shadow(s, 21, 30, 22, '#120a12')
    sp = Sprite(48, 36, 0, 0, 1)
    B, BH, BL = '#3a3540', '#6e6878', '#1f1b25'
    BELLY = '#6a3028'
    FAR, FARH = '#2a2630', '#46414e'

    # far legs, behind the body
    sp.blob(["16.6,21 20,21 21,25 23.4,28.4 23.4,29.4 18,29.4 19,26.6"], FAR, FARH, BL)
    sp.blob(["31,20 34.4,19.6 35,24.6 37.8,28.4 37.8,29.4 32.6,29.4 33.4,26.4"], FAR, FARH, BL)
    # long tapering tail lying on the ground
    tail = _tube("11,20.6 7,23.6 3.5,26 0,27.4", 4.0, 1.1)
    sp.blob(tail, B, BH, BELLY)
    # long, low body
    body = [E(20, 20, 12.5, 5.6)]
    sp.blob(body, B, BH, BELLY, hd=1, ld=2)
    # neck and raised head, one piece
    neck = ["27,15.6 33.5,12.2 37,18.6 31,25"]
    head = [E(37, 14.4, 4, 3.4), "37,11.4 41.5,12.8 44.8,14.4 44.8,16.2 37,18"]
    sp.blob(neck + head, B, BH, BL)
    for x, y in sp.mask(neck):                                   # neck underside lit like the belly
        if (x + 1, y + 1) not in sp.mask(neck + head + body) and sp.img.p[y][x] == hx(BL):
            sp.img.p[y][x] = hx(BELLY)

    # lava running under the skin of the back and tail
    m = sp.mask(tail + body + neck)
    cr = Sprite(48, 36, 0, 0, 1)
    cracks = ("9,18.6 12,16.8 15,16.4 18,15.8 21,16.6 24,15.8 27,16.6 31,15 34,13.6",
              "12,16.8 11.6,19.6", "18,15.8 18.4,18.6", "24,15.8 23.6,18.6", "27,16.6 28,19", "31,15 32,17.6",
              "1,26.6 4,25.2 6,25 8,22.8 10,21.4 9,18.6", "6,25 6.4,27")
    nodes = []
    for pts in cracks:
        p = P(pts)
        for a, b in zip(p, p[1:]):
            cr.line(a[0], a[1], b[0], b[1], '#ff7a2a')
        nodes += p[1:-1]
    for x, y in m:
        if cr.img.p[y][x][3] and sp.img.p[y][x][3]:
            sp.img.p[y][x] = hx('#ff7a2a')
    for nx, ny in nodes:
        x, y = int(nx), int(ny)
        if (x, y) in m:
            sp.img.p[y][x] = hx('#ffd24a')
    for x, y in m:                                               # scaly speckle
        if sp.img.p[y][x] == hx(B) and (x * 3 + y * 5) % 9 == 0:
            sp.img.p[y][x] = hx('#4a4552')

    # near legs, sprawled with a bent elbow
    _part(sp, ["9.6,20.6 15,21 15.4,24 18.4,28.2 18.4,29.6 11.4,29.6 12.6,27.4 10.6,24.6"], B, BH, BL)
    _part(sp, ["26.4,21 31.2,20.4 31.4,24 34.8,28.2 34.8,29.6 27.8,29.6 29,27.4 27,24.6"], B, BH, BL)
    sp.outline(OUT)

    # face
    sp.img.rect(37, 12, 39, 12, hx(BL))                           # heavy brow
    sp.img.put(38, 13, hx('#ffd24a'))                             # eye like a coal
    sp.img.put(39, 13, hx('#1a1020'))
    sp.img.put(43, 14, hx('#1a1020'))                             # nostril
    sp.img.line(36, 17, 44, 16, hx(BL))                           # long mouth line
    for x, y in ((44, 16), (45, 16), (46, 16), (47, 15), (47, 17)):   # forked tongue
        sp.img.put(x, y, hx('#ff3a4a'))
    for x, y in ((19, 29), (19, 28), (35, 29), (35, 28), (24, 29), (38, 29)):   # dark claws
        sp.img.put(x, y, hx('#8a7a6a'))
    sp.onto(s, 0, 0)
    for x, y, k in ((6, 10, 'y'), (12, 7, 'n'), (44, 5, 'r'), (24, 9, 'y')):
        s.put(x, y, FIRE[k])
    return s


def cinder_hare():
    s = scenes.fire(11, volcano=None, ground='#3a2219', edge='#7a4a2c')
    scenes.shadow(s, 22, 33, 14, '#160c10')
    sp = Sprite(48, 36, 0, 2, 1)
    F, FH, FL = '#d9944a', '#f2bd72', '#a8622e'
    DF, DH, DL = '#b0703a', '#cf8a4c', '#7e4a24'
    CH, CHH, CHL = '#3a3038', '#5a4c56', '#1e1820'
    far_ear = "25.4,9.6 28.4,8.8 28.2,4 27.4,0.4 24.6,-1.6 20.4,-0.8 19.8,0.8 23.4,1.4 25.2,4.4"
    near_ear = "28.2,9.4 32.2,8.8 32.4,3 31.4,-0.6 29.8,-2 28,-1 27.6,3.6"

    def char(m, test):
        for x, y in m:
            if test(x, y):
                sp.img.p[y][x] = hx(CHL if (x + 1, y + 1) not in m else CH)

    def on(x, y, c):
        if sp.img.p[y][x][3]:
            sp.img.p[y][x] = hx(c)

    fm = sp.blob([far_ear], DF, DH, DL)                                     # far ear, folded back
    char(fm, lambda x, y: x <= 22)
    sp.blob(["17,28 16,20 18.6,13.6 23.6,9.4 28,9.6 31,14.6 31.6,22 30.4,28.4"], F, FH, FL, hd=2, ld=2)  # upright body
    sp.blob(["10,28 24,28 25.6,30.6 9.6,30.6"], F, FH, FL)                   # long hind foot
    _part(sp, [E(18, 23.6, 7.6, 6.2)], F, FH, FL, hd=2, ld=2)                # haunch
    _part(sp, [E(11.4, 22.6, 2.2, 2.2)], CH, CHH, CHL)                       # small charcoal tail
    nm = sp.blob([near_ear], F, FH, FL)                                      # near ear
    sp.blob([E(31, 12, 5.6, 4.6), E(35.6, 13.2, 2.5, 2.4)], F, FH, FL, hd=2)  # head and snout
    for y in range(5, 11):                                                   # inside of the near ear
        on(30, y, '#c06a48')
    char(nm, lambda x, y: y <= 4)
    sp.blob([E(29.4, 19.6, 2.3, 4.6)], '#f0d2a0', '#fbe6c0', '#d4ae7a')      # pale chest
    sp.blob(["27.6,23 31.4,23 31.8,28.6 34,28.8 34,30.6 27.4,30.6"], F, FH, FL)  # front leg and paw
    for y in range(26, 32):                                                  # back of the front leg
        on(27, y, FL)
    sp.outline(OUT)
    sp.img.rect(32, 12, 33, 13, hx('#2a1418'))                               # eye
    sp.img.put(32, 12, hx('#fff3d0'))
    sp.img.put(38, 14, hx('#8a3a2a'))                                        # nose
    sp.img.put(37, 16, hx('#8a4a30'))                                        # mouth
    for x, y in ((14, 26), (15, 24), (13, 31), (19, 31)):                    # fur creases
        on(x, y, FL)
    for x, y, c in ((29, 1, '#ff7a2a'), (30, 2, '#ffd24a'), (21, 2, '#ff7a2a'), (11, 24, '#ffd24a'), (12, 25, '#ff7a2a')):
        on(x, y, c)                                                          # embers in the charcoal
    sp.onto(s, 0, 0)
    for x, y, k in ((35, 3, 'y'), (37, 6, 'n'), (16, 4, 'r'), (5, 17, 'n')):
        s.put(x, y, FIRE[k])
    return s


def ember_firefly():
    s = scenes.fire(11, volcano=None)
    scenes.halo(s, 7, 19, 12, '#a3383e')                                                               # the light it throws
    scenes.halo(s, 7, 19, 7.5, '#d05a38')
    for x in range(48):                                                                                # a lit dry stalk
        y = round(32 - x * 7 / 47)
        s.put(x, y - 1, '#b0664a')
        s.put(x, y, '#7a4436')
        s.put(x, y + 1, OUT)
    sp = Sprite(48, 36, 0, 0, 1)
    B, BH, BL = '#5a3424', '#83563a', '#36201a'
    MARGIN = '#d8a85a'
    hw = sp.blob(["31,10.6 21,2 9,0 3,1.6 7,4.6 18,9"], '#a8939f', '#d0c0cc', '#6e5a6a')                 # hind wing, spread
    vein = Sprite(48, 36, 0, 0, 1)
    vein.line(30, 9.6, 8, 2, '#6e5a6a')
    vein.line(26, 8, 14, 5, '#6e5a6a')
    for x, y in hw:
        if vein.img.p[y][x][3]:
            sp.img.p[y][x] = vein.img.p[y][x]
    fe = sp.blob(["33,10.6 24,4 14,2.4 8,3.4 11,6 22,9.8"], '#4a2c20', '#6e4a34', '#2a1810')            # far wing case, lifted high
    for x, y in fe:                                                                                     # its pale margin
        if (x, y - 1) not in fe and x < 30:
            sp.img.p[y][x] = hx('#b88a4a')
    ab = sp.blob([E(17, 17.6, 12.5, 5.2)], '#3e2620', '#5a3a2a', '#9a4a2c', hd=1, ld=2)                 # abdomen, lit from the tip
    for x, y in ab:                                                                                     # the ember lantern
        if x <= 11:
            rim = any(n not in ab for n in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)))
            sp.img.p[y][x] = FIRE['n'] if rim or x >= 11 else FIRE['W'] if x <= 7 else FIRE['y']
    for x0 in (15, 19, 23, 27):                                                                         # belly segments
        for y in range(19, 24):
            if (x0, y) in ab:
                sp.img.p[y][x0] = hx('#26160f')
    sp.blob([E(34, 19, 5, 2.4)], '#3e261c', '#62402c', '#26160f')                                       # underside of the thorax
    el = sp.blob(["34,12 22,9.6 11,9.4 6,11.6 9,14 22,15.8 33,16.6"], B, BH, BL)                         # near wing case, lowered: open V
    for x, y in el:
        if (x, y + 1) not in el or (x, y - 1) not in el and x < 20:
            sp.img.p[y][x] = hx(MARGIN)
    sp.blob([E(42, 18.6, 3, 2.6)], '#4a3026', '#6e4a38', '#2a1a14')                                     # head
    sh = sp.blob(["30,11.4 33,9.6 39,9.6 43,12 44.8,15.6 42.6,16.6 33,16.8 30,15.4"],
                 '#e0502a', '#ff8a4a', '#a83020', hd=1, ld=1)                                           # flat head shield
    for x, y in sh:                                                                                     # pale front rim
        if (x + 1, y) not in sh and y > 11:
            sp.img.p[y][x] = hx('#ffc070')
    for x, y in ((36, 12), (37, 12), (38, 12), (37, 13), (38, 13)):
        sp.img.put(x, y, hx('#5a1e1c'))
    sp.outline(OUT)
    sp.img.rect(43, 17, 44, 18, hx('#000000'))                                                          # big eye with a glint
    sp.img.put(43, 17, hx('#fff6e0'))
    sp.onto(s, 0, 2)
    for (a, b), c in ((((44, 17), (46, 12)), '#c8784a'), (((46, 12), (47, 8)), '#c8784a'),
                      (((43, 16), (44, 11)), '#8a5038'), (((44, 11), (45, 7)), '#8a5038')):              # antennae
        s.line(a[0], a[1], b[0], b[1], c)
    for pts in ("26,24 24,26.5 23,27.5", "33,22 34,24.5 33,26", "39,21.5 41,23.5 42,24.7"):             # legs gripping the stalk
        p = [tuple(float(v) for v in q.split(',')) for q in pts.split()]
        for a, b in zip(p, p[1:]):
            s.line(a[0] + 1, a[1], b[0] + 1, b[1], OUT)
            s.line(a[0], a[1], b[0], b[1], '#9a5a3a')
    for x, y, k in ((30, 2, 'y'), (38, 4, 'n'), (2, 8, 'y'), (12, 33, 'n'), (19, 31, 'r'), (44, 29, 'y')):
        s.put(x, y, FIRE[k])
    return s


def ember_drake():
    def mixc(a, b, k):
        a = hx(a) if isinstance(a, str) else a
        b = hx(b) if isinstance(b, str) else b
        return tuple(round(a[i] * (1 - k) + b[i] * k) for i in range(3)) + (255,)

    s = scenes.fire(12, volcano=None, ground='#1a1216', edge='#3a2a30')
    for y in range(28):                                                          # a dark smoky red sky
        for x in range(48):
            s.p[y][x] = mixc(s.p[y][x], '#2a0e14', .5 if y < 16 else .68)
    for cx, cy, rx, ry in ((8, 9, 9, 2.4), (40, 4, 9, 2), (30, 22, 14, 1.8)):    # banks of smoke
        for y in range(36):
            for x in range(48):
                if ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1 and (x + y) % 2 == 0:
                    s.p[y][x] = mixc(s.p[y][x], '#4a3038', .35)
    for a, b in (((3, 31), (8, 33)), ((8, 33), (11, 32)), ((36, 30), (40, 32)), ((40, 32), (45, 31)), ((26, 33), (30, 35))):
        s.line(a[0], a[1], b[0], b[1], '#08050a')                                 # cracks in the black rock
    scenes.shadow(s, 24, 31, 16, '#0a0608')

    sp = Sprite(48, 36, 0, 0, 1)
    R, RH, RL = '#b82a2a', '#e8573a', '#6a1420'
    FR, FRH = '#7a1a22', '#962a2a'
    WM, WMH, WML = '#d8603a', '#f08a50', '#a03a2a'
    BEL, BELL = '#f68a2c', '#c0581e'
    BN, BNH, BNL = '#d9cbb2', '#f6ecd8', '#9a8a70'

    # far wing, peeking up behind
    sp.blob(["26.5,14 26.6,6 24.6,0.4 27,2.6 29,2 29.6,7 31.4,6.6 30,14"], '#9a3a2a', '#b84a32', '#6a2020')
    # far legs
    sp.blob(["19.4,22 22.6,22 23,27 24.6,28.6 24.6,30 20.6,30 21,27"], FR, FRH, RL)
    sp.blob(["31,21 34,21 35,26 37.4,28.6 37.4,30 33.6,30 33,26"], FR, FRH, RL)
    # far horn
    sp.blob(_tube("38.4,6.6 36.6,4.4 34.6,2.6 33,1.6", 1.1, .5), BNL, BN, '#6a5a48')
    # long tail curling behind
    tail_sh = _tube("13,21 8.6,23 5,25.6 3,28.6 4.6,31.4 8,31.6 9.6,29.4 8,27.6", 3.2, .9)
    tm = sp.blob(tail_sh, R, RH, RL)
    # body
    body = sp.blob([E(21, 20, 9.5, 5)], R, RH, RL, ld=2)
    # neck and head
    neck = "27,18 31,14 34.5,11"
    neck_sh = _tube(neck, 3.4, 2.4)
    head_sh = [E(37.5, 9.6, 3.8, 3.2), "37,7 42,8 45.6,9.8 45.6,12 41,13 36,13"]
    nh = sp.blob(neck_sh + head_sh, R, RH, RL)
    # orange belly plates
    for x, y in sp.mask([E(21.5, 23.6, 9, 2.6)]) & body:
        sp.img.p[y][x] = hx(BELL if x % 3 == 0 or (x, y + 1) not in body else BEL)
    nm = sp.mask(neck_sh)
    up = sp.mask(_tube(neck, 3.4, 2.4, -1.5, -1.5))
    for x, y in nm - up:
        if y >= 12 and x <= 35:
            sp.img.p[y][x] = hx(BELL if (x + y) % 3 == 0 else BEL)
    # near horn: a thin curve swept back off the skull
    _part(sp, _tube("36.4,7.6 34,5.6 31.6,4.2 29.4,3.6", 1.4, .5), BN, BNH, BNL)
    # flames along the spine
    allm = body | nh | tm
    F = [".r.", ".n.", "rnr", "nyn"]
    for x0 in (9, 12, 15, 18, 28):
        ys = [y for (x, y) in allm if x == x0]
        if ys:
            sp.img.blit(F, FIRE, x0 - 1, min(ys) - 3)
    # near legs, grown out of the body
    sp.blob([E(16.4, 20.6, 4, 3.8), "14.8,22 18.8,22 18,27.6 20.6,28.4 20.6,30 14.6,30 15.4,26"], R, RH, RL)
    sp.blob([E(28.6, 20.6, 3, 3.2), "26.8,21.6 30.6,21.6 30.8,28 33.6,28.6 33.6,30 27.6,30 28,26"], R, RH, RL)
    for x, y in ((19, 24), (19, 25), (18, 26), (26, 24), (26, 25), (27, 26)):    # creases where the legs meet the belly
        sp.img.put(x, y, hx(RL))
    # near wing, half spread: glowing membrane on dark bones, scalloped between the fingers
    _part(sp, ["25,15.5 23,9 21,3.6 14,1.4 5.4,0.6 10.4,3.8 7.6,7 12.4,7.4 12.6,10.6 17,10.2 18,13.6 22,15"],
          WM, WMH, WML)
    for a, b in (((24, 14), (21, 4)), ((21, 4), (6, 1)), ((21, 4), (8, 6)), ((21, 4), (13, 10)), ((21, 4), (18, 13))):
        sp.line(a[0], a[1], b[0], b[1], RL)
    sp.outline(OUT)
    # face
    sp.img.rect(37, 7, 40, 7, hx(RL))                                            # heavy brow
    sp.img.rect(38, 8, 39, 9, hx('#ffd24a'))                                     # glowing eye
    sp.img.put(39, 8, hx('#fff6c8'))
    sp.img.put(38, 9, hx('#f68a2c'))
    sp.img.put(44, 10, hx(OUT))                                                  # nostril
    sp.img.line(39, 12, 45, 11, hx(RL))                                          # mouth
    sp.img.put(42, 12, hx('#fff6e0'))                                            # fang
    sp.img.put(21, 3, hx(BN))                                                    # wing claw
    for x, y in ((20, 29), (33, 29), (24, 29), (37, 29)):                        # claws
        sp.img.put(x, y, hx(BN))
    sp.onto(s, 0, 0)
    for x, y, k in ((46, 9, 'y'), (47, 8, 'n'), (46, 7, 'n'), (47, 6, 'r'), (46, 5, 'r')):
        s.put(x, y, FIRE[k])                                                     # flames from the nostrils
    for x, y, k in ((3, 14, 'y'), (1, 10, 'n'), (42, 2, 'r'), (44, 20, 'y'), (2, 20, 'n')):
        s.put(x, y, FIRE[k])
    return s


def sunfire_phoenix():
    def mixc(a, b, k):
        a, b = (hx(a) if isinstance(a, str) else a), (hx(b) if isinstance(b, str) else b)
        return tuple(round(a[i] * (1 - k) + b[i] * k) for i in range(3)) + (255,)

    s = scenes.fire(12, volcano=None, ground='#1e0e14', edge='#4a1a24')
    for y in range(36):                                                    # deep crimson sky
        for x in range(48):
            s.p[y][x] = mixc(s.p[y][x], '#3a0a1a', .45)

    sp = Sprite(48, 36, 0, 0, 1)
    G, GH, GL = '#f2c230', '#fff0a0', '#c8841c'
    O, OH, OL = '#f07c26', '#ffb050', '#b0441a'
    R, RH, RL = '#d8302a', '#ff6448', '#8a1622'
    FW, FWH, FWL = '#c03a2a', '#e8683a', '#6e1620'
    tiers = {hx(G): 0, hx(GH): 1, hx(GL): 2}
    sets = [(G, GH, GL), (O, OH, OL), (R, RH, RL)]
    darker = {hx(G): hx(GL), hx(GH): hx(GL), hx(O): hx(OL), hx(OH): hx(OL), hx(R): hx(RL), hx(RH): hx(RL),
              hx(FW): hx(FWL), hx(FWH): hx(FWL), FIRE['n']: FIRE['r'], FIRE['y']: FIRE['n']}

    def grade(m, cx, cy, b1, b2, b3, b4):
        for x, y in m:
            t = tiers.get(sp.img.p[y][x])
            if t is None:
                continue
            d = math.hypot(x + .5 - cx, y + .5 - cy)
            if d < b1:
                continue
            if d < b2:
                sp.img.p[y][x] = hx(sets[1][t])
            elif d < b3:
                sp.img.p[y][x] = hx(sets[2][t])
            else:
                rim = any(n not in m for n in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)))
                sp.img.p[y][x] = FIRE[('r' if rim else 'n') if d < b4 else ('n' if rim else 'y')]

    def grooves(m, segs):
        ln = Sprite(48, 36, 0, 0, 1)
        for a, b, c, d in segs:
            ln.line(a, b, c, d, '#000000')
        for x, y in m:
            if ln.img.p[y][x][3] and sp.img.p[y][x] in darker:
                sp.img.p[y][x] = darker[sp.img.p[y][x]]

    def tongue(x0, y0, x1, y1, w):
        dx, dy = x1 - x0, y1 - y0
        L = math.hypot(dx, dy)
        nx, ny = -dy / L, dx / L
        f = lambda a, b: (x0 + dx * a + nx * w * b, y0 + dy * a + ny * w * b)
        return [f(0, 1), f(.45, .8), f(.7, .15), (x1, y1), f(.6, -.5), f(.3, -.9), f(0, -1)]

    # flames off the outer wing tips and the plume ends
    for t in (tongue(15, 1.5, 7, 0, 2), tongue(13.5, 5, 5, 4, 2.1), tongue(13, 9.6, 7, 9.2, 1.6),
              tongue(7.5, 22, 0, 20.6, 1.8), tongue(9, 27.2, 1, 28.6, 2), tongue(12, 31.2, 4, 34.6, 2)):
        _flame(sp, [t])

    # far wing, raised behind: three crimson feathers burning at their tips
    fw = sp.blob(["30,15.5 33.4,10 34.6,5.5 34.4,1.6 33.2,3.8 32.4,0.2 31.2,2.8 29.8,0.2 29.2,3.2 27.6,1.4 27.4,4.4 26.5,5"],
                 FW, FWH, FWL)
    for x, y in fw:
        if y < 3:
            sp.img.p[y][x] = FIRE['y' if y < 1 else 'n']
        elif y == 3:
            sp.img.p[y][x] = FIRE['r']
    grooves(fw, ((31, 13, 33.2, 4), (30.4, 13, 31.2, 3), (29.6, 12, 29.2, 3.4)))

    # tail: a root fan and three long plumes fanning down and back
    tail = sp.blob(["22,18 16.5,19.5 16,23.5 22,23.5"], G, GH, GL)
    for pts in ("20,20.5 14,21.5 10,22 7.5,22", "20,21.5 15,24 11,26.5 8.6,27.2", "21,22.5 18,26.5 14.5,29.8 12,31.2"):
        tail |= sp.blob(_tube(pts, 1.9, 1.2), G, GH, GL)
    grade(tail, 21, 21, 4, 8.5, 12, 14)

    # body, chest and neck
    sp.blob([E(25.5, 19.5, 7.5, 3.6), E(31.5, 18, 3.8, 3.8), "30,15.5 35,12 38.5,14 36.5,18.5 31.5,21.5"],
            G, GH, GL, hd=1, ld=2)
    for x, y in sp.mask([E(26, 22, 6, 1.4)]):                              # orange belly
        if sp.img.p[y][x] in (hx(G), hx(GL)):
            sp.img.p[y][x] = hx(OL if sp.img.p[y][x] == hx(GL) else O)

    # crest of flame, then the head over its base
    _flame(sp, ["36.4,11 35.6,7.6 36,4.4 37.4,7 38.4,2.6 39.8,7.2 41.8,5 41.2,10 40,11"])
    _part(sp, [E(38.4, 13.2, 3.5, 3.1)], G, GH, GL)
    _part(sp, ["41,11.8 44.8,13 46,14.8 45.2,15.8 44,15.2 41.4,16"], '#f6d070', '#fff0b8', '#a86a1c')  # hooked beak

    # near wing, raised high and swept back
    wing = ["29,16 29.5,10 27.5,5 23,1.5 17,0 13,1.5 17,3.5 11.5,5 16.5,7.5 11,10 17,11.5 14,14.5 20,14.5 18.5,17.5 24,17"]
    wm = _part(sp, wing, G, GH, GL)
    grade(wm, 28, 16, 9, 12.5, 15.5, 17.5)
    grooves(wm, ((27, 13, 17, 3.5), (27, 13.5, 16.5, 7.5), (27, 14, 17, 11.5), (27, 15, 20, 14.5),
                 (28.5, 11, 21.5, 4)))

    sp.outline(OUT)
    sp.img.rect(39, 12, 40, 13, hx('#1a1020'))                             # eye with a glint
    sp.img.put(39, 12, hx('#fff6c8'))
    sp.img.put(41, 14, hx(R))                                              # red face mark
    sp.img.put(42, 14, hx(R))
    sp.img.put(43, 15, hx('#a86a1c'))                                      # beak line
    sp.onto(s, 0, 0)

    for x, y in ((44, 4), (44, 24), (24, 31)):
        scenes.sparkle(s, x, y, '#fff6c8', '#ffd24a')
    for x, y, k in ((46, 9, 'n'), (40, 29, 'r'), (18, 34, 'y'), (31, 27, 'n'), (36, 32, 'y'),
                    (3, 2, 'r'), (46, 19, 'r'), (24, 0, 'n'), (2, 12, 'y')):
        s.put(x, y, FIRE[k])
    return s


def lava_wyrm():
    s = scenes.fire(12, volcano=None, ground='#1c1218', edge='#3a2430')

    def mixc(a, b, k):
        a, b = (hx(a) if isinstance(a, str) else a), (hx(b) if isinstance(b, str) else b)
        return tuple(round(a[i] * (1 - k) + b[i] * k) for i in range(3)) + (255,)

    for y in range(29):                                                         # a dark cave, lit from the pool below
        k = max(.1, .74 - y * .026)
        for x in range(48):
            s.p[y][x] = mixc(s.p[y][x], '#1e0c16', k)
            d = math.hypot(x - 24, (y - 14) * 1.2)
            if d < 18:                                                          # warm glow in the cave behind the wyrm
                s.p[y][x] = mixc(s.p[y][x], '#8a3a34', .38 * (1 - d / 18))

    def rock(pts, c, lit):
        scenes.poly(s, pts, c)
        m = scenes._layer().mask([pts])
        for x, y in m:
            if any(n not in m for n in ((x + 1, y), (x - 1, y), (x, y + 1))) and 0 < x < 47:
                s.put(x, y, lit)

    rock([(0, 0), (48, 0), (48, 2), (44, 3), (42, 7), (40, 3), (34, 2), (32, 5), (30, 2), (22, 2), (20, 4),
          (18, 1.5), (12, 2.5), (10, 6), (8, 2.5), (0, 3)], '#150a12', '#3a1a24')          # ceiling, stalactites
    rock([(0, 0), (8, 0), (6, 5), (4, 12), (5, 19), (3, 26), (0, 27)], '#150a12', '#5a2428')   # left wall
    rock([(48, 0), (41, 0), (43, 6), (46, 13), (45, 20), (48, 26)], '#150a12', '#5a2428')      # right wall
    rock([(0, 26), (6, 25), (12, 26.5), (20, 25.5), (30, 26.5), (38, 25), (48, 26), (48, 29), (0, 29)],
         '#24141c', '#7a3a30')                                                  # ledge behind the pool
    for y in range(29, 36):                                                     # the lava pool
        c = '#ffb04a' if y == 29 else '#f68a2c' if y < 32 else '#e0402a' if y < 34 else '#b8321e'
        s.rect(0, y, 47, y, c)
        if y in (31, 33):
            for x in range(48):
                if (x + y) % 2 == 0:
                    s.put(x, y, '#e0402a' if y == 31 else '#b8321e')
    for x, y, n in ((2, 32, 3), (22, 34, 4), (28, 31, 2), (16, 33, 2), (41, 34, 3)):
        s.rect(x, y, x + n, y, '#ffd24a')

    sp = Sprite(48, 36, 0, 0, 1)
    B, BH, BW = '#2e2a34', '#7a7086', '#5a2a28'
    MC = '#7a1424'

    def hot(x, y, c, m):
        x, y = int(x), int(y)
        if (x, y) in m and sp.img.p[y][x] != hx(OUT):
            sp.img.p[y][x] = hx(c)

    def cracks(pts, r0, r1, m):
        path = _path(pts)
        n = len(path)
        for i in range(1, n - 1):
            (ax, ay), (bx, by) = path[i - 1], path[i + 1]
            d = math.hypot(bx - ax, by - ay) or 1
            nx, ny = -(by - ay) / d, (bx - ax) / d
            r = r0 + (r1 - r0) * i / (n - 1)
            cx, cy = path[i]
            off = math.sin(i * .5) * r * .45
            if (i // 6) % 3 == 0:                                               # broken seams, not a continuous line
                hot(cx + nx * off, cy + ny * off, '#ff7a2a', m)
            if i % 16 == 8:
                for t in range(-int(r) + 2, 0):
                    hot(cx + nx * t, cy + ny * t, '#e0602a', m)
                hot(cx + nx * off, cy + ny * off, '#ffd24a', m)

    # tail arching out of the lava
    tail_path = "33,34 35,28.5 39,25.4 43,26 45.6,30 46.6,35"
    tm = _part(sp, _tube(tail_path, 2.8, 1.6), B, BH, BW)
    cracks(tail_path, 2.8, 1.6, tm)
    # the S-curved body
    body_path = "8,35 12,30.5 17,27 18.6,22.6 15.6,18.4 12.6,14.6 14,10 19,7.6 25,8.6"
    bm = _part(sp, _tube(body_path, 4.2, 2.6), B, BH, BW, ld=2)
    cracks(body_path, 4.2, 2.6, bm)
    # a fan of flames behind the head, deeply notched
    frill = ["31,8 27,7 23,7.6 20,8.6 16.6,6.4 20.6,5.4 17.6,1.8 22.6,4 23,-0.4 26.4,3.4 28.6,-0.2 "
             "30.2,3.6 34,1.4 33.8,5.6 32,8"]
    _edge(sp, sp.mask(frill))
    _flame(sp, frill)
    # open mouth, skull and upper jaw, lower jaw
    sp.poly("31,10.6 45,10.4 44,14.6 36,15.6 30,14", MC)
    _part(sp, [E(29.5, 10, 4.2, 3.6), "27,6.6 34,6.4 40,7.6 44.6,9.4 45,11 36,11.2 30,12"], B, BH, '#1a1620')
    _part(sp, ["29,13 36,14.6 42,15.6 45,16.4 44.4,18 36,18.6 29.4,17"], B, BH, BW)
    sp.outline(OUT)

    mp = {(x, y) for y in range(36) for x in range(48) if sp.img.p[y][x] == hx(MC)}
    for x, y in mp:                                                             # glowing throat
        if x < 34:
            sp.img.p[y][x] = hx('#ffd24a')
        elif x < 37:
            sp.img.p[y][x] = hx('#f68a2c')
    for x in range(36, 45, 2):                                                  # upper fangs
        ys = sorted(y for xx, y in mp if xx == x)
        if ys:
            sp.img.p[ys[0]][x] = hx('#fff6e0')
            if x in (38, 42) and len(ys) > 2:
                sp.img.p[ys[1]][x] = hx('#fff6e0')
    for x in range(37, 44, 3):                                                  # lower fangs
        ys = sorted(y for xx, y in mp if xx == x)
        if len(ys) > 1:
            sp.img.p[ys[-1]][x] = hx('#fff6e0')
    for x in range(30, 35):                                                     # heavy brow
        sp.img.put(x, 7, hx(OUT))
    sp.img.rect(31, 8, 33, 9, hx('#ffd24a'))                                    # big burning eye
    sp.img.put(31, 8, hx('#fff6c8'))
    sp.img.put(33, 8, hx('#1a1020'))
    sp.img.put(33, 9, hx('#1a1020'))
    sp.img.put(43, 9, hx('#1a1020'))                                            # nostril
    for x, y in ((36, 8), (37, 9), (39, 8), (34, 17), (35, 17)):                # cracks on the head
        if sp.img.p[y][x][3] and sp.img.p[y][x] != hx(OUT):
            sp.img.p[y][x] = hx('#ff7a2a')
    for y in range(29, 36):                                                     # sunk in the lava
        for x in range(48):
            sp.img.p[y][x] = (0, 0, 0, 0)
    sp.onto(s, 0, 0)
    for x in range(48):                                                         # glow where it leaves the lava
        if sp.img.p[28][x][3]:
            s.put(x, 29, '#fff6c8' if x % 3 else '#ffd24a')
            if x % 2 == 0:
                s.put(x, 30, '#ffd24a')
    for x, y, c in ((40, 20, '#ff7a2a'), (40, 21, '#ffd24a'), (36, 22, '#ffb04a'),
                    (24, 25, '#ff7a2a'), (24, 26, '#ffd24a'), (25, 28, '#ffb04a')):
        s.put(x, y, c)                                                          # drops of lava falling
    for x, y, k in ((14, 1, 'y'), (37, 1, 'n'), (12, 6, 'r'), (37, 5, 'y')):
        s.put(x, y, FIRE[k])
    return s


def ember_lynx():
    s = scenes.fire(14, volcano=None, ground='#2a1a1c', edge='#5a3434')
    # ---- the rock it crouches on
    rk = Sprite(48, 36, 0, 0, 1)
    rk.blob(["1,36 2,31 6,27.4 18,26.6 34,26.6 43,27.6 46.6,32 47,36"], '#4a3034', '#6e4a48', '#2e1c22', hd=1, ld=1)
    for pts, c in (("4,32 11,30 15,34 9,36 4,36", '#3a2428'), ("35,31 43,29.6 45,35 37,36", '#3a2428'),
                   ("20,27 29,27 26,28.4 21,28.4", '#5e3e3e'), ("24,32 28,31 30,34 25,34", '#3a2428')):
        rk.poly(pts, c)
    rk.outline(OUT)
    rk.onto(s)

    sp = Sprite(48, 36, 0, 0, 1)
    O, OH, OL = '#d88c48', '#f4b670', '#9c5628'
    FO, FH, FOL = '#a8622e', '#c47a3c', '#6e3818'
    W, WL = '#f4e4c4', '#cdb08a'
    SP = '#7e4020'
    sp.blob(_tube("33,18 33.6,23 36.6,25.4 40.6,25.6", 2.0, 1.7), FO, FH, FOL)                           # far foreleg
    sp.blob(["33.2,9.6 33.6,3.6 36.8,8.6"], FO, FH, FOL)                                                    # far ear
    sp.blob(_tube("7,13.6 4.6,15 3.2,17", 2.1, 1.7), O, OH, OL)                                          # short bobtail
    body = sp.blob([E(12.6, 17.6, 6.6, 6.6), E(21, 18.8, 9.6, 5.0), E(29.6, 16.8, 5.4, 5.8), E(30, 13.6, 4.2, 2.8),
                    "28,12 34,11 38.6,15 37,20 32,22.6"], O, OH, OL, ld=2)                              # haunch, body, shoulder, neck
    for x, y in sp.mask([E(21, 23.4, 10, 1.8), E(31, 21.4, 3.4, 1.8)]) & body:                           # pale belly
        sp.img.p[y][x] = hx(WL if (x, y + 1) not in body else W)
    for x, y in ((10, 15), (14, 13), (15, 17), (11, 19), (18, 16), (21, 18), (24, 16), (19, 20), (26, 19),
                 (28, 15), (31, 14), (23, 21), (16, 21), (13, 22), (27, 22), (33, 17), (8, 17)):          # dark spots
        if (x, y) in body and sp.img.p[y][x] not in (hx(W), hx(WL)):
            sp.img.p[y][x] = hx(SP)
    hind = _part(sp, ["6,19 9.4,22.4 16,23.2 19.4,24.6 19.6,26.6 7,26.6 5.2,23.6"], O, OH, OL)            # hind leg folded under
    fore = _part(sp, _tube("30.6,18 29.4,23.4 32,25.4 37.4,25.6", 2.3, 1.9), O, OH, OL)                  # near foreleg, paw forward
    ruff = sp.mask(["34.6,12.6 40.6,15.6 42.4,18.4 40.8,18.8 41.4,22 39.2,20.2 38.2,23.4 36.8,20.6 35,23 34.6,19.8 32.2,21 32.6,17.6 31.8,15.4"])
    _edge(sp, ruff)
    head = _part(sp, [E(38.8, 12.4, 5.6, 5.0), E(43.6, 14.6, 3.0, 2.5)], O, OH, OL)                     # broad head, short muzzle
    for x, y in ruff - head:                                                                             # cheek ruff, burning at its tips
        d = next(k for k in range(1, 9) if (x, y + k) not in ruff)
        sp.img.p[y][x] = hx('#e0402a' if d == 1 and y > 20 else '#f68a2c' if d == 1 else '#ffd24a' if d == 2 else W)
    for x, y in ruff & head:
        if y >= 15:
            sp.img.p[y][x] = hx(W)
    for x, y in ((35, 17), (36, 17), (37, 18), (38, 18)):                                                # the dark bar in the ruff
        if (x, y) in ruff:
            sp.img.p[y][x] = hx(SP)
    _part(sp, ["35.2,9 37.2,2.6 40.4,8.2"], O, OH, OL)                                                   # near ear
    for x, y in sp.mask([E(43.8, 15.8, 2.8, 1.5)]) & head:                                               # pale muzzle and chin
        sp.img.p[y][x] = hx(W)
    for x, y in ((35, 10), (37, 10), (35, 12), (34, 11)):
        if (x, y) in head:
            sp.img.p[y][x] = hx(SP)
    for x, y in ((3, 16), (3, 17), (4, 17), (2, 17)):                                                    # black tail tip
        sp.img.put(x, y, hx(OUT))
    sp.outline(OUT)
    sp.img.put(37, 6, hx('#6a2a1c'))                                                                     # inner ear
    sp.img.put(37, 7, hx('#6a2a1c'))
    sp.img.put(38, 7, hx('#6a2a1c'))
    sp.img.rect(39, 10, 42, 10, hx(OUT))                                                                 # amber eye, dark rim
    sp.img.put(40, 11, hx('#ffd24a'))
    sp.img.put(41, 11, hx(OUT))
    sp.img.put(42, 11, hx('#ffd24a'))
    sp.img.put(39, 11, hx(OUT))
    sp.img.rect(40, 12, 42, 12, hx(W))
    sp.img.put(46, 13, hx(OUT))                                                                          # nose
    sp.img.put(45, 13, hx('#a04a3a'))
    for x, y in ((44, 15), (45, 15), (43, 16)):                                                          # mouth
        sp.img.put(x, y, hx('#5a2a1c'))
    for x, y in ((38, 25), (36, 25), (18, 25), (16, 25)):                                                # toes
        sp.img.put(x, y, hx(OL))
    sp.onto(s, 0, 1)
    for x, y0, top in ((37, 3, 0), (33, 4, 1)):                                                          # ember ear tufts, outlined
        for y in range(top, y0):
            s.put(x - 1, y, OUT)
            s.put(x + 1, y, OUT)
            s.put(x, y, FIRE['y' if y == top else 'n' if y == top + 1 else 'r'])
    for x, y, k in ((28, 6, 'n'), (44, 4, 'r'), (46, 8, 'y'), (25, 2, 'r'), (3, 6, 'n'), (19, 8, 'y'),
                    (12, 4, 'n')):
        s.put(x, y, FIRE[k])
    return s


def flare_cassowary():
    def mixc(a, b, k):
        a, b = (hx(a) if isinstance(a, str) else a), (hx(b) if isinstance(b, str) else b)
        return tuple(round(a[i] * (1 - k) + b[i] * k) for i in range(3)) + (255,)

    def paint(layer):
        """Lay a backdrop layer straight onto the scene (not part of the creature)."""
        for y in range(36):
            for x in range(48):
                if layer.img.p[y][x][3]:
                    s.p[y][x] = layer.img.p[y][x]

    # ---- a dark jungle, lit red from below
    s = scenes.fire(15, volcano=None, ground='#1c0e12', edge='#4a1a20')
    for y in range(28):
        for x in range(48):
            s.p[y][x] = mixc(s.p[y][x], '#24081a', max(.05, .7 - y * .03))
    scenes.halo(s, 22, 16, 13, '#4a1a2c')
    bg = Sprite(48, 36, 0, 0, 1)
    for x0, x1, c in ((1, 4, '#160810'), (42, 45, '#160810')):                                           # trunks
        bg.poly([(x0, 0), (x1, 0), (x1 + .8, 28), (x0 - .8, 28)], c)
    for pts in ("0,0 13,0 10,3 6,5.6 2,9.6 0,11", "48,0 37,0 40,2.6 44,5 47,9 48,10",
                "0,22 3,19 6,20 4,24 0,26", "48,21 45,19 42,21 45,24 48,25"):                             # palm leaves
        bg.poly(pts, '#1e0a14')
    for pts in ("1,7 5,3.6 9,1.6", "46,6 43,3 39,1", "2,22 5,20.4", "46,22 43.4,20.6"):                   # their midribs, lit red
        p = P(pts)
        for a, b in zip(p, p[1:]):
            bg.line(a[0], a[1], b[0], b[1], '#4a1622')
    for x in range(48):                                                                                  # undergrowth along the ground
        h = 1.6 + 1.2 * math.sin(x * .9) + .8 * math.sin(x * 2.3)
        for y in range(int(28 - max(0, h)), 28):
            bg.img.put(x, y, hx('#2a0e18' if y < 27 else '#3a1420'))
    paint(bg)
    scenes.halo(s, 35, 3, 7, '#5a1a2a')

    sp = Sprite(48, 36, 0, 0, 1)
    K, KS, KH, KL = '#2a2432', '#3e3548', '#5a4e6a', '#6a1e2a'
    G, GH, GL = '#8e8a78', '#bcb6a2', '#56524a'
    FG, FGL = '#5a5650', '#3a3632'
    B, BH, BL = '#2a86da', '#7ccbf8', '#1a5098'
    R, RH, RL = '#e02c2c', '#ff6a52', '#8a1424'

    sp.blob(_tube("15.6,19 13.6,25.4 12,29.8", 2.3, 1.6), FG, None, FGL)                                # far leg, pushing off
    sp.blob(["11.2,28.8 13.2,30 10.6,31.8 7.6,31.8"], FG, None, FGL)                                     # its toes
    sp.blob(_tube("21.4,18 24.4,24.6 26.6,29.8", 3.2, 1.9), G, GH, GL)                                   # near leg, striding forward
    sp.blob(["24.6,28.4 31,29.6 34.6,31 34.6,31.8 24.2,31.8"], G, GH, GL)                                # its big toes
    shape = ("2.4,19.4 3.6,15 7,11.8 12,10.4 17.6,10.4 22,11.8 25.4,14.2 27.8,17.2 28.4,19.2 27,20.2 26,21.9 24.6,20.4 "
             "23.4,22.6 21.8,20.5 20.4,22.9 18.8,20.9 17.2,23.1 15.6,21.0 13.8,22.7 12.4,20.7 10.6,21.9 9.4,20.2 7.4,21.0 "
             "6.4,19.7 4,20.5 3.6,19.5 1.4,20.2")
    body = sp.blob([shape], K, KH, KL, hd=1, ld=2)                                                       # mound of shaggy black feathers
    for x, y in body:                                                                                    # long hair-like plumes hanging down
        if sp.img.p[y][x] == hx(K):
            k = (x * 7 + (y // 3) * 3) % 5
            sp.img.p[y][x] = hx(KS if k == 0 else '#1c1822' if k == 3 else K)
    _part(sp, _tube("25.8,17.8 28,15.8 30,13.8 31.6,11.6", 2.6, 2.0), B, BH, BL)                                 # base of the blue neck
    head = check('cassowary head', [
        ".....WWy.........",
        "....WWyyn........",
        "....Wyyynr.......",
        "...yyyynnr.......",
        "...yyynnnrr......",
        "...nnnnnrrr......",
        "...nnnrrrrr......",
        "...bbbbbbbbb.....",
        "..bBBBBeoBBBggg..",
        "..bBBBBeeBBkgggg.",
        ".bBBBBBBBBBkkkkkk",
        ".bBBBBBBBBRoo....",
        "..bBBBd..RRhR....",
        "..bBBd...RRRR....",
        "..........RhR....",
        "..........RR.R...",
        ".................",
    ], 17)
    sp.img.blit(head, pal(W='#fff6c8', y='#ffd24a', n='#f68a2c', r='#c8402a', b=BH, B=B, d=BL, e='#ffd24a', o=OUT,
                          g='#8a8094', k='#4a4252', R=R, h=RH), 29, 0)                                    # blue head, casque of hot metal, wattles
    sp.outline(OUT)
    sp.img.put(37, 9, hx('#ffd24a'))                                                                     # eye
    sp.img.put(38, 9, hx(OUT))
    sp.img.put(37, 8, hx(BL))
    sp.img.put(42, 10, hx('#2a2430'))                                                                     # nostril
    for x, y in ((24, 23), (25, 25), (26, 27)):                                                          # scaly shin
        sp.img.put(x, y, hx(GL))
    for x, y in ((28, 30), (30, 30), (32, 31)):                                                          # toe joints
        sp.img.put(x, y, hx(GL))
    sp.img.put(35, 31, hx('#e8e0c8'))                                                                    # claw
    sp.onto(s)
    for x0, top, bot, ph in ((30, 0, 7, 0), (40, 0, 6, 1.5), (42.5, 1, 7, 3), (28, 2, 8, 2)):          # heat shimmer round the casque
        for y in range(top, bot):
            x = round(x0 + math.sin(y * 1.1 + ph) * 1.2)
            if 0 <= x < 48 and not sp.img.p[y][x][3]:
                s.p[y][x] = mixc(s.p[y][x], '#ff9a5a', .55 if (y - top) % 4 else .3)
    for x, y, k in ((38, 13, 'n'), (24, 4, 'n'), (44, 15, 'r'), (20, 3, 'n'), (38, 13, 'y'), (2, 14, 'r')):
        s.put(x, y, FIRE[k])
    return s


def cinder_kirin():
    s = scenes.fire(12, volcano=None, glow=(28, 13, 17, '#6e2236'), ground='#1e1218', edge='#4a2430')
    scenes.shadow(s, 20, 32, 14, '#120a12')
    for x, y in ((4, 22), (9, 3), (15, 6), (20, 2), (44, 15), (45, 21), (44, 3), (6, 25), (40, 25), (13, 9)):
        s.put(x, y, '#8a7e8a' if (x + y) % 2 else '#b0a4b0')                                    # drifting ash
    sp = Sprite(48, 36, 0, 0, 1)
    B, BH, BL, WL = '#3a3540', '#6e6878', '#1f1b25', '#4a2228'
    FB, FH = '#25212b', '#433d4c'
    G, GH, GL = '#e8b030', '#ffe07a', '#a8701a'

    _flame(sp, ["9,13.5 7,11 6.6,7 4.4,9 2.6,5 2,10 0.4,11 2.4,14 0.6,17 4.2,16.8 5,19.4 8,17"])  # tail of fire
    _flame(sp, ["32,4 30.8,1.4 29.6,3.2 27.8,1.2 27.2,4.6 24.8,3.6 25.2,7.4 22.2,7.6 23.4,10.4 "
                "20.6,11.2 22.6,13.4 26,14 29.5,6 32,5"])                                           # mane of fire
    sp.blob(["14.2,19 16.8,19 16.4,25 17.2,29.6 14.8,29.6 14.6,25"], FB, FH, BL)                  # far hind leg
    sp.blob(["25.2,19 27.6,19 27.8,29.6 25.4,29.6"], FB, FH, BL)                                  # far front leg
    body = sp.blob([E(19.5, 16.5, 9.5, 4.6), E(11.5, 16, 4.2, 4.6), E(27.5, 16, 4.2, 4.4),
                    "25.5,15 29.5,5 34.5,4.5 34,10 30.5,18 27,19.5"], B, BH, WL, hd=1, ld=2)      # body, upright neck
    _edge(sp, sp.mask(["32,4 34,2 37,1.8 40,3.2 44,5.2 45.6,6.6 45.6,8.4 43,9 40,10.6 35,10.6 32,8.6"]))
    face = check('kirin head', [
        "..bbbb........",
        ".bBBBBbb......",
        "bBBBkkkBbb....",
        "BBBBeWkBBBbb..",
        "BBbBBdBBBBBBbb",
        "BBBbBBBBBBBBkB",
        "dBBBbBBBmmmmmd",
        ".dBBBbBBBBBdd.",
        "..ddBBBBdd....",
    ], 14)
    sp.img.blit(face, pal(b=BH, B=B, d=BL, k=OUT, e='#ffd24a', W='#fff6c8', m=BL), 32, 2)                                                # noble head: high brow, long tapering muzzle
    _part(sp, ["4.6,17 14.2,18 13.4,22 12.2,24.6 13,29.6 10.6,29.6 10.4,24.6 9.6,22"][0:0] +
          ["8.6,17 14.2,18 13.4,22 12.2,24.6 13,29.6 10.6,29.6 10.4,24.6 9.6,22"], B, BH, BL)    # near hind leg
    raised = _part(sp, _tube("28.5,18.5 33,21.5 31.6,25.4", 1.4, 1.1), B, BH, BL)                  # near foreleg, lifted

    cr = Sprite(48, 36, 0, 0, 1)                                                                  # glowing cracks between scales
    nodes = []
    for pts in ("8.5,15 11.5,17.6 15,15.4 19,17.2 23,14.8 27,16.6 29.5,12 31.5,7.6",
                "15,15.4 14.6,13", "23,14.8 23.4,12.6", "19,17.2 18.6,20.6"):
        p = P(pts)
        for a, b in zip(p, p[1:]):
            cr.line(a[0], a[1], b[0], b[1], '#ff7a2a')
        nodes += p[1:-1]
    for x, y in body:
        if cr.img.p[y][x][3]:
            sp.img.p[y][x] = hx('#ff7a2a')
        elif sp.img.p[y][x] == hx(B) and (x * 3 + y * 5) % 7 == 0:
            sp.img.p[y][x] = hx('#4a4552')
    for nx, ny in nodes:
        if (int(nx), int(ny)) in body:
            sp.img.p[int(ny)][int(nx)] = hx('#ffd24a')

    for y in (28, 29):                                                                            # golden cloven hooves
        for x in range(8, 30):
            if sp.img.p[y][x][3]:
                sp.img.p[y][x] = hx(G if y == 28 else GL)
    for x, y in raised:
        if math.hypot(x + .5 - 31.6, y + .5 - 25.4) < 1.6:
            sp.img.p[y][x] = hx(G)
    sp.outline(OUT)
    for x, y in ((11, 29), (15, 29), (26, 29)):                                                   # the cleft
        sp.img.put(x, y, hx(OUT))
    sp.img.put(38, 10, hx(WL))                                                                    # ember light under the jaw
    sp.img.put(39, 10, hx(WL))
    for x, y in ((12, 23), (15, 24), (33, 21)):                                                   # glowing joints
        sp.img.put(x, y, hx('#ff7a2a'))
    sp.onto(s, 0, 2)
    hr = Sprite(48, 36, 0, 0, 1)                                                                  # ear and two small golden horns, swept back
    hr.blob(_tube("34.2,6 32.4,4.6 30.8,4", 1.2, .6), B, BH, BL)
    hr.blob(_tube("35.6,5.4 34.8,3.4 33.4,1.8 32.2,1.2", 1.0, .55), GL, G)
    hr.blob(_tube("38.2,5.4 37.6,3.2 36.4,1.4 35.2,.6", 1.1, .6), G, GH, GL)
    hr.outline(OUT)
    for y in range(36):
        for x in range(48):
            if hr.img.p[y][x] == hx(OUT) and y >= 2 and sp.img.p[y - 2][x][3]:
                hr.img.p[y][x] = (0, 0, 0, 0)
    hr.onto(s)
    for x, y, k in ((22, 5, 'y'), (25, 2, 'n'), (19, 8, 'r'), (2, 3, 'n'), (6, 4, 'y')):
        s.put(x, y, FIRE[k])
    return s


def flame_chimera():
    def mixc(a, b, k):
        a, b = (hx(a) if isinstance(a, str) else a), (hx(b) if isinstance(b, str) else b)
        return tuple(round(a[i] * (1 - k) + b[i] * k) for i in range(3)) + (255,)

    # ---- a dark red sky over cracked volcanic ground
    s = scenes.fire(16, volcano=None, ground='#1c1016', edge='#4a2026')
    for y in range(28):
        for x in range(48):
            s.p[y][x] = mixc(s.p[y][x], '#3a0c16', .5)
    for pts in ("2,31 6,30 9,32 13,31", "18,34 22,33 25,34 29,33.6", "33,30.6 37,31.6 40,30.6 44,32", "0,34 3,35"):
        p = P(pts)
        for a, b in zip(p, p[1:]):
            s.line(int(a[0]), int(a[1]), int(b[0]), int(b[1]), '#ff7a2a')
        for a in p[1:-1]:
            s.put(int(a[0]), int(a[1]), '#ffd24a')
    scenes.shadow(s, 22, 32, 17, '#0e080c')

    sp = Sprite(48, 36, 0, 0, 1)
    O, OH, OL = '#d8a05a', '#f2c47e', '#a0662e'
    FO, FOL = '#a8743c', '#6e4222'
    W, WL = '#f4e2bc', '#cfb48a'
    S, SH, SL = '#4aa848', '#8ad46a', '#256a2e'
    M, MH, ML = '#c25a46', '#e8846a', '#5a1a1e'

    # far legs, in shade
    sp.blob(["29.4,21 32.6,21 32.4,26 33.4,29.4 34.4,30 34.4,31.6 30,31.6 30.4,26"], FO, None, FOL)       # far foreleg
    sp.blob(["14.4,20 18,20 17.4,24 16.4,27 17.4,30 18.4,30.6 18.4,31.6 13.8,31.6 14.2,27 13.6,24"], FO, None, FOL)  # far hind leg
    # snake tail rising from the rump
    tail = sp.blob(_tube("7,15 4.2,12.6 2.8,9 3.4,5.8 5.6,3.8", 1.7, 1.3), S, SH, SL)
    for x, y in sp.mask(_tube("7.6,15.4 6,14.4", 1.8)):                                                   # a tuft where fur meets scales
        sp.img.p[y][x] = hx(O)
    _part(sp, [E(7.8, 3.4, 2.8, 2.0), "8.8,1.8 12.6,3 12.8,4.2 8.8,5.2"], S, SH, SL)                  # snake head, looking forward
    # small leathery wings on the back, the far one peeking out
    wing = "15,.6 18.6,3.4 14.6,6.4 19,7.8 17.6,11.4 22,11.2 26.8,12.8 27.2,6 26.6,.2"
    _part(sp, [wing], M)
    for x, y in sp.mask([wing]):                                                                         # lit near the wrist
        if math.hypot(x + .5 - 26, y + .5 - 1) < 4.4:
            sp.img.p[y][x] = hx(MH)
    for pts in ("26.8,12.4 26.4,1", "26,.8 15.6,1", "26,1.2 15.4,6.2", "26.2,1.6 18.4,11"):              # its bones
        p = P(pts)
        for a, b in zip(p, p[1:]):
            sp.line(a[0], a[1], b[0], b[1], '#8a2e2e')
    # the lion: haunch, body, chest
    body = _part(sp, [E(12.2, 16.6, 6.2, 6.4), E(20.6, 18.2, 9.4, 4.6), E(29, 16.4, 6.2, 7.0)], O, OH, OL, ld=2)
    for x, y in ((16, 13), (17, 14), (17, 15), (17, 16), (17, 17), (16, 18), (24, 14), (24, 15), (25, 16)):  # thigh and shoulder muscles
        sp.img.p[y][x] = hx(OL)
    _part(sp, ["7.6,18 15.6,19 14.8,23.6 13.2,26.4 13.6,29.4 16,30.2 16,31.6 9.4,31.6 9.8,29 10,26.4 8.4,23.4"], O, OH, OL)  # near hind leg, hock bent back
    _part(sp, ["26.2,19 32,19.6 31.2,25 30.8,28.4 33.8,29.4 34.6,31.6 27.4,31.6 27.6,28.4 27.2,25"], O, OH, OL)   # near foreleg, big paw
    # mane of red flames round the head and over the chest
    ray = []
    for i in range(26):
        a = math.pi * 2 * i / 26
        r = 10.4 if i % 2 == 0 else 6.8
        ray.append((36 + r * math.cos(a) * .86 - (1.4 if math.sin(a) < 0 else 0), 13 + r * math.sin(a) * .95))
    mane = sp.mask([ray])
    _edge(sp, mane)
    for x, y in mane:
        d = math.hypot(x + .5 - 37.6, y + .5 - 13.2)
        sp.img.p[y][x] = FIRE['y' if d < 4 else 'n' if d < 6 else 'r' if d < 8.4 else 'R']
    head = _part(sp, ["35.6,10 37.6,8.2 41,7.8 44,9.2 46.4,11.2 47,13.4 46.4,15.2 46.4,16.4 44.6,18 40.6,18.2 37,17.2 35.2,14"],
                 O, OH, OL)                                                                              # square lion head, deep muzzle
    for x, y in sp.mask([E(44.6, 15.8, 2.8, 2.0)]) & head:                                               # pale muzzle and chin
        sp.img.p[y][x] = hx(W)
    for x, y in ((42, 9), (43, 10), (44, 10), (45, 11)):                                                 # light down the nose bridge
        sp.img.put(x, y, hx(OH))
    _part(sp, ["37,9.4 37.6,6.4 39.8,8.4"], O, OH, OL)                                                     # ear
    sp.outline(OUT)
    sp.img.put(41, 11, hx('#ffd24a'))                                                                    # eye under a heavy brow
    sp.img.put(42, 11, hx(OUT))
    sp.img.rect(40, 10, 42, 10, hx(OL))
    sp.img.rect(45, 12, 46, 12, hx('#5a2a24'))                                                           # nose
    sp.img.put(46, 13, hx('#3a1a1a'))
    for x, y in ((42, 16), (43, 16), (44, 15), (45, 15), (46, 15)):                                                          # mouth
        sp.img.put(x, y, hx('#5a2a24'))
    sp.img.put(27, 0, hx('#f4e2bc'))                                                                     # claw at the wing's wrist
    sp.img.put(8, 3, hx('#ff2a2a'))                                                                     # the snake's red eye
    for x, y, c in ((13, 4, '#ff5a6a'), (14, 4, '#ff5a6a')):   # its forked tongue
        sp.img.put(x, y, hx(c))
    for x, y in ((4, 11), (3, 8), (4, 6)):                                                               # scales
        sp.img.put(x, y, hx(SL))
    for x, y in ((11, 31), (13, 31), (29, 31), (31, 31), (15, 31), (17, 31)):                            # toes
        if sp.img.p[y][x][3]:
            sp.img.put(x, y, hx(OL))
    sp.onto(s)
    for x, y, k in ((31, 1, 'y'), (34, 0, 'n'), (44, 3, 'r'), (2, 18, 'n'), (46, 22, 'y')):
        s.put(x, y, FIRE[k])
    return s


def yule_boar():
    s = scenes.fire(3, volcano=None)
    s.bands([(0, '#070b26'), (6, '#0c1336'), (12, '#111b46'), (18, '#172456'), (24, '#1d2e64')])   # winter night
    for x, y in ((3, 1), (15, 3), (21, 0), (46, 8), (30, 2), (40, 1)):                                 # stars
        s.put(x, y, '#c8d8ff')
    for x in range(48):                                                                                # far snowy hills
        h = int(26 - (2 + 1.5 * math.sin(x * .3) + math.sin(x * .13 + 1)))
        s.rect(x, h, x, 29, '#22346a')
        s.put(x, h, '#34487e')
    scenes.poly(s, [(44.5, 12), (40, 29), (49, 29)], '#101a40')                                        # a dark pine
    scenes.poly(s, [(44.5, 12), (43, 20), (44.5, 20)], '#1a2a58')
    s.rect(0, 29, 47, 35, '#3c5284')                                                                   # snow field
    for x in range(48):
        s.put(x, 29, '#6a82b6' if (x * 3) % 5 < 3 else '#4a6294')
        if (x * 7) % 11 < 2:
            s.put(x, 32 + (x % 3), '#5068a0')
    for y in range(36):                                                                                # warm firelight from the left
        for x in range(48):
            d = math.hypot(x + .5 - 4, (y + .5 - 25) / .9)
            k = max(0.0, 1 - d / 24) * .6
            k = round(k / .12) * .12 + (.06 if (x + y) % 2 else -.06) * (k > 0)
            if k > 0:
                s.p[y][x] = scenes.blend(s.p[y][x], '#e8803a', min(k, .62))
    scenes.shadow(s, 28, 32, 14, '#2a2c4a')
    scenes.poly(s, [(-1, 27), (9, 25.6), (10.6, 30.6), (-1, 31.6)], OUT)                                # the yule log
    scenes.poly(s, [(-1, 27.6), (8.6, 26.4), (9.6, 30), (-1, 30.8)], '#6a4228')
    scenes.poly(s, [(-1, 27.6), (8.6, 26.4), (8.8, 27.6), (-1, 28.8)], '#8e5c36')
    scenes.ell(s, 9.2, 28.3, 1.4, 2.1, '#c89a64')                                                     # cut end with rings
    s.put(9, 28, '#8e5c36')
    for x, y in ((2, 29), (5, 30), (7, 29)):
        s.put(x, y, '#4a2c1c')
    flames = "-1,27.4 0,21 1.6,24 2.6,15.6 4.6,22 6,17.4 7.6,23.6 9,21 9.4,26.4"
    fl = Sprite(48, 36, 0, 0, 1)
    for x, y in _flame(fl, [flames]):                                                                  # crackling flames
        s.put(x, y, fl.img.p[y][x])

    sp = Sprite(48, 36, 0, 0, 1)
    I = sp.img
    B, BH, BL = '#5e3624', '#b06a3a', '#34201a'
    D, DH, DL = '#3c2418', '#7a4628', '#22140e'
    F, FH, FL = '#6a3c26', '#b06e40', '#3a2218'                                                        # the face, lit by its tusks
    sp.blob(["18,23 21,23 20.4,28 20.6,31 18.4,31 18.6,28", "32.4,23 35.2,23 34.6,28 34.8,31 32.6,31 32.8,28"],
            D, DH, DL)                                                                                 # far legs
    body = ("10.4,22 10.4,17.6 13,14.6 19,12.4 25,9.4 29,8.2 32.4,8.8 34,10 31,26.8 24,26.6 17,25.2 12,24.4")
    bm = sp.blob([body, E(29, 19, 6, 8)], B, BH, BL, hd=2, ld=2)                                       # low rump, high shoulders
    hm = sp.blob(["30.6,10 33,7.4 37.6,8 42,11.4 45,15 47.6,17.2 47.6,24.8 44,25.8 40.6,27.2 "
                  "34,27.4 30.6,24"], F, FH, FL)                                                     # long wedge head
    for x, y in hm:                                                                                    # the neck keeps the body's coat
        if x <= 33 and I.p[y][x] in (hx(F), hx(FH)):
            I.p[y][x] = hx(B if (x - 1, y) in bm and (x - 1, y) not in hm or I.p[y][x] == hx(F) else BH)
        elif x <= 33 and I.p[y][x] == hx(FL):
            I.p[y][x] = hx(BL)
        elif x == 34 and I.p[y][x] == hx(F) and y % 2:
            I.p[y][x] = hx(B)
    sp.blob(["33,9.4 33.8,2.6 37,8.4"], '#7a4628', '#b87444', BL)                                      # ear, pricked up
    _part(sp, ["28.2,22 31.8,22 31,28 31.4,31 28.8,31 29,28", "13.6,21.4 18.4,21.4 17.4,27 17.8,31 15.2,31 15.4,27"],
          B, BH, BL)                                                                                   # near legs
    sp.blob(["10.8,18.6 8.6,17 7.8,20 10.4,21"], B, BH, BL)                                            # tail
    _part(sp, ["31.6,10 26,9.2 26.6,7.6 27.8,8 28,6.4 29.6,7.2 30.2,6 32,8.4"], '#2e8a3a', '#5ad064', '#1a5a26')
    _part(sp, ["32.6,9.4 29.4,5.6 29.8,4.4 30.8,4.8 31,3.2 32.2,4.4 33.4,4 33.6,8.6"], '#3a9a44', '#6ae074', '#1a5a26')       # a sprig of holly behind the ear
    sn = _part(sp, [E(46.6, 21.4, 1.3, 2.8)], '#b07a62', '#e0a890', '#7a4a3a')                         # snout disc
    tm = sp.blob(["40.4,27.2 42.6,26.8 44,24.6 44.2,21.4 43.2,18.2 41.6,15.6 42.2,18.6 42.4,21.4 41.8,23.8 40.4,25.4"], '#ffd24a')  # tusk
    sp.outline(OUT)
    for x, y in ((14, 19), (15, 20), (18, 16), (19, 17), (22, 14), (23, 15), (17, 22), (18, 23), (25, 17),
                 (26, 18), (21, 20), (22, 21), (27, 22), (28, 23)):                                    # strokes of coarse hair
        if I.p[y][x] == hx(B):
            I.p[y][x] = hx(BL)
    for x, y in bm - hm:                                                                               # firelight on the near flank, cold shade on the far side
        if I.p[y][x] == hx(B):
            v = (x - 4) + (y - 18) * .6 + ((x + y) % 2) * 1.2
            I.p[y][x] = hx('#a85e34' if v < 10 else '#84482a' if v < 15.5 else B if v < 23 else '#4a2a1e')
    for x, y in ((12, 17), (11, 19), (12, 21), (15, 16)):                                              # firelit flecks
        if I.p[y][x] in (hx(B), hx(BH)):
            I.p[y][x] = hx('#d08048')
    for y in (30,):                                                                                    # hooves
        for x in range(48):
            if I.p[y][x][3] and I.p[y][x] != hx(OUT):
                I.p[y][x] = hx('#1e1210')
    for x, y in ((28, 8), (29, 8), (31, 6), (31, 7)):                                                  # leaf veins
        I.put(x, y, hx('#1a5a26'))
    for x, y in ((30, 7), (31, 7), (31, 8), (32, 8), (33, 8)):                                       # dark stalks between the berries
        I.put(x, y, hx('#5a1018'))
    for x, y in ((30, 8), (32, 7), (31, 9), (33, 9)):                                                # four red berries where the leaves meet
        I.put(x, y, hx('#f0303a'))
    I.put(32, 7, hx('#ff6a6a'))
    I.put(34, 5, hx('#c86a5a'))                                                                        # inner ear
    I.put(34, 6, hx('#c86a5a'))
    I.put(35, 7, hx('#a04a3a'))
    I.rect(36, 11, 39, 11, hx('#d8955a'))                                                              # brow lit warm above the eye
    I.rect(37, 12, 38, 13, hx(OUT))                                                                    # small dark eye
    I.put(38, 12, hx('#fff6d8'))                                                                       # with a bright glint
    I.put(37, 12, hx('#ffd24a'))
    I.rect(37, 14, 39, 14, hx(FH))
    for x, y in ((35, 17), (35, 18), (36, 19), (36, 20), (37, 21)):                                    # jowl line
        I.put(x, y, hx(FL))
    I.put(46, 20, hx(OUT))                                                                             # nostrils
    I.put(46, 22, hx(OUT))
    for x, y in ((36, 25), (37, 25), (38, 25), (39, 25), (40, 25)):                                    # mouth line
        I.put(x, y, hx(FL))
    for x, y in tm:                                                                                    # an ember-red rim where it lies on the face
        for nx, ny in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
            if (nx, ny) not in tm and (nx, ny) not in sn and I.get(nx, ny)[3] and I.get(nx, ny) != hx(OUT):
                I.p[ny][nx] = scenes.blend(I.p[ny][nx], '#a8302a', .5)
    for x, y in tm:                                                                                    # the tusk glows: hot at the root, white at the tip
        edge = (x + 1, y) not in tm or (x - 1, y) not in tm
        I.p[y][x] = hx('#e0402a' if y >= 26 else '#ff7a2a' if y >= 24 else '#ffb04a' if y >= 22 and edge else
                       '#ffd24a' if y >= 20 or edge and y >= 17 else '#fff6c8')
    for y in range(36):                                                                                # ember light on the cheek beside it
        for x in range(38, 48):
            c = I.p[y][x]
            if c[3] and (x, y) not in tm | sn and c not in (hx(OUT), hx('#7a2418')):
                d = min(math.hypot(x - tx, y - ty) for tx, ty in tm)
                if d <= 2.2:
                    I.p[y][x] = scenes.blend(c, '#ff8a3a', .3 if d <= 1.5 else .18)
    crest = {}
    for x in range(11, 32):                                                                            # the bristle crest: tufts swept back
        y = next(y for y in range(36) if I.p[y][x][3])
        crest[x] = y
    for i, x in enumerate(range(12, 28, 2)):
        y = crest[x]
        h = (2, 3, 2, 3)[i % 4] + (1 if 16 <= x <= 26 else 0)
        pts = [(x - round(k * .45), y - k) for k in range(h)]
        for k, (px_, py) in enumerate(pts):                                                            # a dark edge on the side away from the fire
            if not I.get(px_ + 1, py)[3]:
                I.put(px_ + 1, py, hx(OUT))
            if k == h - 1 and not I.get(px_, py - 1)[3]:
                I.put(px_, py - 1, hx(OUT))
        for k, (px_, py) in enumerate(pts):
            I.put(px_, py, hx(('#e89050' if x < 20 else '#b06a3a') if k >= h - 2 else D))
    for x in range(22, 46):                                                                            # snow settled on the back and brow, away from the fire
        y = next((y for y in range(36) if I.p[y][x][3] and I.p[y][x] != hx(OUT)), None)
        if y is not None and I.p[y][x] in (hx(B), hx(BH), hx(F), hx(FH), hx(D), hx('#b06a3a'), hx('#9a5e38'), hx('#4a2a1e')):
            I.p[y][x] = hx('#eef4ff' if (x * 3) % 4 else '#b8c8e8')
    sp.onto(s, -1, 0)
    for x, y in ((44, 15), (45, 16), (43, 14), (41, 14), (42, 13), (45, 17), (40, 15)):               # a halo round the tusk tip
        if s.get(x, y) != hx(OUT):
            s.p[y][x] = scenes.blend(s.p[y][x], '#ff9a3a', .45)
    for x, y, c in ((45, 12, '#ffd24a'), (43, 11, '#ff9a3a'), (47, 14, '#ff7a2a'), (44, 9, '#ffb04a')):                    # sparks off the tusk
        s.put(x, y, c)
    for x, y, c in ((12, 6, '#ffd24a'), (7, 11, '#ff7a2a'), (15, 3, '#ffb04a'), (4, 13, '#ffd24a'),
                    (9, 4, '#ff7a2a')):                                                                # sparks from the fire
        s.put(x, y, c)
    for x, y in ((19, 2), (37, 2), (40, 9), (25, 0), (46, 24), (2, 6), (35, 4)):                       # falling snow
        s.put(x, y, '#ffffff')
    return s


CARDS = {'sun_lion': sun_lion, 'ember_fox': ember_fox, 'fire_salamander': fire_salamander, 'cinder_moth': cinder_moth,
         'fire_ant': fire_ant, 'lava_toad': lava_toad, 'coal_scorpion': coal_scorpion, 'lava_snail': lava_snail,
         'ash_viper': ash_viper, 'cinder_bull': cinder_bull, 'flame_falcon': flame_falcon,
         'spark_gecko': spark_gecko,
         'flare_hornet': flare_hornet,
         'blaze_tiger': blaze_tiger,
         'scarlet_ibis': scarlet_ibis,
         'smoke_panther': smoke_panther,
         'inferno_ram': inferno_ram,
         'solar_scarab': solar_scarab,
         'lava_crocodile': lava_crocodile,
         'magma_komodo': magma_komodo,
         'cinder_hare': cinder_hare,
         'ember_firefly': ember_firefly,
         'ember_drake': ember_drake,
         'sunfire_phoenix': sunfire_phoenix,
         'lava_wyrm': lava_wyrm,
         'ember_lynx': ember_lynx,
         'flare_cassowary': flare_cassowary,
         'cinder_kirin': cinder_kirin,
         'flame_chimera': flame_chimera,
         'yule_boar': yule_boar}
