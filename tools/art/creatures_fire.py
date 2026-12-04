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


CARDS = {'sun_lion': sun_lion, 'ember_fox': ember_fox, 'fire_salamander': fire_salamander, 'cinder_moth': cinder_moth,
         'fire_ant': fire_ant, 'lava_toad': lava_toad, 'coal_scorpion': coal_scorpion, 'lava_snail': lava_snail,
         'ash_viper': ash_viper, 'cinder_bull': cinder_bull, 'flame_falcon': flame_falcon}
