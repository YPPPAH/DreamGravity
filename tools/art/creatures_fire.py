"""Fire creatures: Ember Fox, Fire Salamander, Cinder Moth, Fire Ant, Lava Toad."""
import scenes
from px import FIRE, check, hx, mirror, pal
from sprite import E, Sprite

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


CARDS = {'sun_lion': sun_lion, 'ember_fox': ember_fox, 'fire_salamander': fire_salamander, 'cinder_moth': cinder_moth,
         'fire_ant': fire_ant, 'lava_toad': lava_toad}
