"""Earth creatures: Wild Boar, Stag Beetle, Burrow Mole, Badger, Hedgehog."""
import math

import scenes
from px import hx
from sprite import E, Sprite

OUT = '#1a1020'


def _pts(s):
    return [tuple(float(v) for v in q.split(',')) for q in s.split()]


def _both(s, ax):
    """A shape and its mirror image about the upright line x=ax."""
    p = _pts(s)
    return [p, [(2 * ax - x, y) for x, y in reversed(p)]]


def _turn(s, deg, ox, oy):
    """A shape drawn level around 0,0, turned upwards by `deg` degrees and moved to ox,oy."""
    c, n = math.cos(math.radians(deg)), math.sin(math.radians(deg))
    return [(ox + x * c + y * n, oy - x * n + y * c) for x, y in _pts(s)]


# ------------------------------------------------------------------ Wild Boar
def wild_boar():
    s = scenes.earth(0, light=(24, 19, 15, '#5f8a48'))
    scenes.shadow(s, 24, 31, 20, '#2c1e15')
    sp = Sprite(48, 36, 0, 0, 1)
    B, BH, BL = '#6a4a36', '#8f694d', '#432c20'
    DK = '#2c1d16'
    sp.blob(["31.6,25 34.6,25 34,30.6 32,30.6", "15,25 18,25 17.4,30.6 15.4,30.6"], DK)                # far legs
    sp.blob(["7,16 4,18 2.6,21.6 4,22.4 5.4,19.6 8,18.6"], B, BH, BL)                                  # tail
    sp.blob(["6.6,19.6 8.6,14 14,11.4 24,9.4 31,11.2 35,15.6 34.6,24 28,27 11,26.6 7,24"], B, BH, BL, hd=2, ld=2)  # body
    sp.blob(["12,11.8 15,8.6 17,10.4 19.6,7.6 22,9.6 24.6,6.8 27,9.4 29.6,7.4 31.6,11 24,10 14,12"], DK)  # bristled mane
    sp.blob(["30.6,12 37,12.6 43.6,18.4 46.4,22 46.4,24.6 40,25.6 34,24.6 31,20"], B, BH, BL, hd=2)    # head
    sp.blob(["31.4,12.6 32.6,7.4 35.6,11.6"], B, BH, BL)                                               # ear
    sp.blob(["43.6,20.4 46.8,21.4 46.8,24.8 43.6,25"], '#a37a68', '#c69c88', '#7a5648')                # snout
    sp.blob(["25.6,23 31.6,23 30.6,31.6 27.4,31.6", "8.6,22 15.6,23 14.4,31.6 10.8,31.6"], B, BH, BL)  # near legs
    sp.outline(OUT)
    for x0 in (27, 11):                                                                                # hooves
        sp.img.rect(x0, 30, x0 + 3, 31, hx(DK))
    sp.img.rect(38, 16, 39, 17, hx('#12090c'))                                                         # eye
    sp.img.put(38, 16, hx('#fff2d8'))
    for x, y in ((41, 24), (42, 23), (42, 22), (43, 21)):                                              # tusk
        sp.img.put(x, y, hx('#fff7e6'))
    sp.img.put(46, 23, hx('#3a2018'))                                                                  # nostril
    for x, y in ((11, 14), (12, 13), (13, 13), (16, 12), (17, 12), (18, 13), (21, 11), (22, 11), (10, 16), (15, 14)):
        sp.img.put(x, y, hx('#5fae4c'))                                                                # moss on its back
    for x, y in ((12, 14), (17, 13), (22, 12)):
        sp.img.put(x, y, hx('#8fd870'))
    sp.onto(s)
    scenes.mushroom(s, 2, 24)
    return s


# ---------------------------------------------------------------- Stag Beetle
def stag_beetle():
    s = scenes.earth(1, 'floor')
    scenes.poly(s, [(8, 30), (12, 13), (24, 7), (38, 12), (42, 28), (30, 34), (16, 34)], '#8fa24a')      # a big leaf to stand on
    scenes.poly(s, [(8, 30), (12, 13), (24, 7), (25, 9), (14, 15), (10, 30)], '#a9bd5a')
    s.line(24, 8, 26, 33, '#6c7f36')
    for y0, dx in ((14, 9), (20, 11), (26, 10)):
        s.line(25, y0, 25 - dx, y0 + 5, '#6c7f36')
        s.line(25, y0, 25 + dx, y0 + 4, '#6c7f36')
    sp = Sprite()
    K, KH, KL = '#3a2a26', '#6a524a', '#1e1412'
    EL, EH, ED = '#7a4026', '#b56a3c', '#431f14'
    legs = ("5.6,-3.6 10.6,-6.6 13,-10.6", "6.6,2 12,1.6 15,4.6", "5.6,8 10.6,10.6 12.6,15")
    for pts in legs:                                                                                   # legs with a joint
        p = _pts(pts)
        for a, b in zip(p, p[1:]):
            sp.line(a[0], a[1], b[0], b[1], K, both=True)
            sp.line(a[0], a[1] + 1, b[0], b[1] + 1, K, both=True)
    sp.blob(["1.6,-9 4.4,-9.6 8.6,-13 8.4,-17 6.4,-17.8 6.4,-14 4,-11.6 1.6,-11"], '#5a3220', '#99603a', '#2e170f', both=True)  # the "antlers"
    sp.blob(["4.4,-14.4 6.4,-15.6 5.4,-12.6"], '#99603a', both=True)                                   # inner tooth
    sp.blob([E(0, -7.4, 4.8, 2.7)], K, KH, KL)                                                         # head
    sp.blob([E(0, -3.4, 6.8, 3.1)], K, KH, KL)                                                         # pronotum
    sp.blob([E(0, 5.6, 7.6, 8.8)], EL, EH, ED, hd=2, ld=2)                                             # wing cases
    sp.outline(OUT)
    for y in range(-2, 14):
        sp.dot(-.5, y, ED)                                                                             # the seam
    for y in range(0, 9):
        sp.dot(-4.5, y, EH)                                                                            # a glossy streak
    sp.dots(((3, 3), (4, 7), (2, 10)), '#d98a4e')
    sp.dots(((-2.4, -7.6), (1.6, -7.6)), '#c9b8a8')                                                    # eyes
    sp.line(3, -9.4, 6.6, -8.4, K, both=True)                                                          # short antennae
    sp.onto(s, 0, 2)
    return s


# ---------------------------------------------------------------- Burrow Mole
def burrow_mole():
    s = scenes.earth(2, light=(24, 16, 14, '#5f8a48'))
    scenes.ell(s, 24, 31, 21, 8.4, '#5b3f29')                                                          # the molehill
    scenes.ell(s, 22, 29.6, 16, 5.4, '#74543a')
    for x, y, c in ((7, 30, '#3f2a1b'), (12, 27, '#8a6646'), (36, 27, '#3f2a1b'), (41, 30, '#8a6646'), (30, 33, '#3f2a1b'),
                    (16, 33, '#8a6646'), (9, 33, '#3f2a1b'), (39, 33, '#8a6646')):
        s.dots(((x, y), (x + 1, y)), c)
    for x, y, c1, c2 in ((6, 26, '#ffd76b', '#c98a1e'), (40, 25, '#8ff0c0', '#3fa880'), (44, 29, '#ffd76b', '#c98a1e')):
        s.dots(((x, y), (x, y - 1), (x + 1, y)), c1)                                                   # crystals turned up by the digging
        s.dots(((x + 1, y - 1),), '#ffffff')
        s.dots(((x + 1, y + 1), (x, y + 1)), c2)
    sp = Sprite()
    M, MH, ML = '#514c5a', '#77717f', '#2f2c36'
    PK, PH, PL = '#f2aca0', '#ffd3c8', '#c77b72'
    sp.blob([E(0, 3, 9.4, 10)], M, MH, ML, hd=2, ld=2)                                                 # body
    sp.blob(["7,3.6 13.6,2 16.6,5 16,9.6 11,11 7.6,8.6"], PK, PH, PL, both=True)                       # spade paws
    sp.blob([E(0, 1.6, 3.0, 2.5)], PK, PH, PL)                                                         # snout
    sp.outline(OUT)
    sp.dots(((-1, 0), (0, 0)), '#b8605a')                                                              # nose tip
    sp.dots(((-5, -3), (3, -3)), '#f4f1ff')                                                            # tiny eyes
    sp.dots(((-4, -3), (4, -3)), '#12090c')
    for x, y in ((14, 2), (16, 4), (17, 7), (15, 10)):                                                 # claws
        sp.dot(x, y, '#fff7e6', both=True)
    sp.dots(((-5, 2), (-6, 3), (4, 2), (5, 3)), MH)                                                    # whisker dots
    sp.dots(((-2, 4.6), (-1, 5), (0, 5), (1, 4.6)), '#3a1c22')                                         # mouth
    sp.onto(s, 0, 2)
    scenes.ell(s, 24, 33.6, 15, 3.2, '#5b3f29')                                                        # dirt in front of the belly
    for x, y, c in ((14, 32, '#8a6646'), (20, 34, '#3f2a1b'), (29, 32, '#8a6646'), (34, 34, '#3f2a1b'), (24, 33, '#74543a')):
        s.dots(((x, y), (x + 1, y)), c)
    return s


# --------------------------------------------------------------------- Badger
def badger():
    s = scenes.earth(3, light=(26, 20, 14, '#5f8a48'))
    scenes.shadow(s, 25, 31, 21, '#2c1e15')
    sp = Sprite(48, 36, 0, 0, 1)
    G, GH, GL = '#8e8e94', '#b9b9bf', '#5c5c66'
    K, KH = '#28242c', '#463f4c'
    W_, WL = '#f5f2ea', '#c9c4b8'
    sp.blob(["30.6,25 33.6,25 33,30.6 31,30.6", "14.6,25 17.6,25 17,30.6 15,30.6"], '#17141a')         # far legs
    sp.blob(["6.6,17 3,17.6 1.6,20.6 3,22.6 7,22"], G, GH, GL)                                         # tail
    sp.blob(["5,21 8,15 16,12.4 27,12.4 33,14.6 35,22 31,26.6 9,26.6 5.6,24.4"], G, GH, GL, hd=2, ld=2)  # body
    sp.blob(["7,23.4 33.6,22.6 31,26.6 9,26.6"], K, KH, '#17141a')                                     # dark underside
    sp.blob(["24.6,22 31.6,22 30.6,31.6 26.6,31.6", "8,22 15,22.6 13.6,31.6 9.8,31.6"], K, KH, '#17141a')  # near legs
    sp.blob(["30.6,13.6 36,11.6 42,15.4 46.8,20.4 46.4,23 40,25 33.6,24.6 30.6,20"], W_, '#ffffff', WL, hd=2)  # white head
    sp.blob(["45,19.6 41,16.2 37,13.6 34.6,13 34,15.6 38,18.6 42.6,21.4"], K)                          # the stripe through the eye
    sp.blob(["32.6,23.4 39,23.8 44,23.4 42,25.4 36,26 32.6,25.4"], K)                                  # dark throat
    sp.blob([E(34.4, 11.8, 2.3, 2.2)], K)                                                              # ear
    sp.outline(OUT)
    sp.img.put(34, 10, hx(W_))                                                                         # white ear tip
    sp.img.put(35, 10, hx(W_))
    sp.img.put(39, 17, hx('#ffffff'))                                                                  # eye glint
    sp.img.put(40, 17, hx('#12090c'))
    sp.img.rect(45, 20, 46, 21, hx('#12090c'))                                                         # nose
    for x in (27, 29, 10, 12):                                                                         # digging claws
        sp.img.put(x, 31, hx('#e8e2d2'))
    for x, y in ((12, 14), (17, 13), (22, 14), (27, 13), (10, 18), (15, 17), (20, 18), (25, 17), (30, 18)):
        sp.img.put(x, y, hx(GL))                                                                       # grizzled fur
    sp.onto(s)
    for x, y in ((41, 28), (43, 26), (45, 29), (39, 30)):                                              # earth thrown up by its digging
        s.dots(((x, y), (x + 1, y)), '#74543a')
    return s


# ------------------------------------------------------------------- Hedgehog
def hedgehog():
    import math
    s = scenes.earth(4, light=(22, 19, 14, '#5f8a48'))
    scenes.shadow(s, 24, 31, 19, '#2c1e15')
    sp = Sprite(48, 36, 0, 0, 1)
    SP, SPH, SPL = '#6f4d33', '#9a7450', '#44301f'
    F, FH, FL = '#dcbd91', '#f3dcb6', '#a98a62'
    dome = "5.6,28 33,28 32.6,22 29,16 22,13.4 14,14 8,18 5,23.6"
    spikes = []
    for i in range(11):                                                                                # big spines round the edge
        a = math.pi * (1.0 - i / 10 * .86)
        ex, ey = 18.6 + 16.4 * math.cos(a), 27 - 16 * math.sin(a)
        bx, by = 18.6 + 11.6 * math.cos(a), 27 - 11.4 * math.sin(a)
        nx, ny = -math.sin(a) * 2.3, -math.cos(a) * 2.3
        spikes.append([(bx - nx, by - ny), (ex, ey), (bx + nx, by + ny)])
    sp.blob([dome] + spikes, SP, SPH, SPL, hd=1, ld=2)
    m = sp.mask([dome])
    for gy in range(15, 28, 3):                                                                        # quills: short pale strokes
        for gx in range(7 + (gy % 2) * 2, 33, 4):
            if (gx, gy) in m and (gx + 1, gy - 1) in m and (gx + 2, gy + 1) in m:
                sp.img.p[gy][gx] = hx('#e6cb9a')
                sp.img.p[gy - 1][gx + 1] = hx('#e6cb9a')
                sp.img.p[gy][gx + 1] = hx(SPL)
                sp.img.p[gy + 1][gx + 1] = hx(SPL)
    sp.blob(["29.6,19.6 36,17.6 42.6,22 45.4,25 44,27 36,28 29.6,28"], F, FH, FL)                      # face
    sp.blob([E(32.6, 18.6, 2.0, 2.0)], '#c79a7a', '#e8c0a0', '#96705a')                                # ear
    sp.blob(["12,28 16,28 16,30.6 11,30.6", "22,28 26,28 26,30.6 21,30.6", "33,28 37,28 38,30.6 33,30.6"], F, FH, FL)  # feet
    sp.outline(OUT)
    sp.img.rect(44, 24, 45, 25, hx('#12090c'))                                                         # nose
    sp.img.rect(38, 21, 39, 22, hx('#12090c'))                                                         # eye
    sp.img.put(38, 21, hx('#ffffff'))
    sp.img.put(41, 26, hx('#8a6a4a'))                                                                  # mouth
    sp.img.put(42, 26, hx('#8a6a4a'))
    sp.onto(s)
    scenes.mushroom(s, 13, 8)                                                                          # a mushroom and a leaf caught on its spines
    for x, y in ((23, 8), (24, 7), (25, 8), (24, 9), (25, 9), (26, 8)):
        s.put(x, y, '#8fd870')
    s.put(24, 8, '#5fae4c')
    return s



# ------------------------------------------------------------------ Moss Bear
def moss_bear():
    s = scenes.earth(5, light=(22, 18, 16, '#5f8a48'))
    scenes.shadow(s, 24, 32, 21, '#2c1e15')
    sp = Sprite(48, 36, 0, 0, 1)
    B, BH, BL = '#7a5234', '#a67a50', '#4a2f1e'
    DK = '#3a2418'
    sp.blob(["29,24 34,24 33.6,31.6 29.6,31.6", "12,24 17,24 16.4,31.6 12.4,31.6"], DK)                # far legs
    sp.blob(["4.6,21 6,13 12,8 24,6.4 32,8.6 36.6,14 36.6,25 29,28.6 9,28.6 5,26"], B, BH, BL, hd=2, ld=2)  # body
    sp.blob(["32,10 38,8.6 43,11.4 46,16 46.6,20 43.6,22.6 37.6,23 33,19"], B, BH, BL, hd=2)           # head
    sp.blob([E(35.4, 8.6, 2.2, 2.2)], B, BH, BL)                                                       # ears
    sp.blob([E(41, 8.8, 1.8, 1.8)], B, BH, BL)
    sp.blob(["42,16.6 46.8,17 47,21 43,22.4"], '#c9a47c', '#e6c8a2', '#9a7652')                        # muzzle
    sp.blob(["23.6,22 31.6,22 31,32.6 25,32.6", "6.6,21 14.6,22 14,32.6 8,32.6"], B, BH, BL)           # near legs
    sp.blob(["8,12.6 12,8 24,6.4 31,8.2 29,10.6 23,9.6 17,11.6 12,11 9.6,14"], '#4f9a44', '#86d066', '#2f6a30')  # moss on its back
    sp.outline(OUT)
    for x0 in (25, 8):                                                                                 # claws
        for dx in (0, 2, 4):
            sp.img.put(x0 + dx, 32, hx('#e9dcc4'))
    sp.img.rect(40, 14, 41, 15, hx('#12090c'))                                                         # eye
    sp.img.put(40, 14, hx('#fff2d8'))
    sp.img.rect(46, 17, 47, 18, hx('#2a1812'))                                                         # nose
    for x, y in ((13, 12), (19, 10), (26, 9), (15, 9)):
        sp.img.put(x, y, hx('#b6ee8c'))
    sp.onto(s)
    for x, y, c in ((14, 5), (22, 3), (28, 5)) and (((14, 5, '#ffd24a'), (22, 3, '#ff9ab0'), (28, 5, '#ffffff'))):   # little flowers growing on it
        s.line(x, y + 1, x, y + 3, '#3f8a3a')
        s.put(x, y, c)
        s.put(x - 1, y + 2, '#6fc85a')
    scenes.mushroom(s, 1, 25)
    return s


# ------------------------------------------------------------------ Armadillo
def armadillo():
    s = scenes.earth(6, light=(21, 19, 14, '#5f8a48'))
    scenes.shadow(s, 23, 31, 19, '#2c1e15')
    sp = Sprite(48, 36, 0, 0, 1)
    A, AH, AL = '#9a7350', '#c9a274', '#684a32'
    K, KH, KL = '#c9a590', '#e8cdb8', '#93766a'
    DK = '#4a3528'
    sp.blob(["31,25 34.4,25 34,30.6 31.6,30.6", "16.6,25 20,25 19.6,30.6 17.2,30.6"], DK)              # far legs
    sp.blob(["10,21.6 6.6,23 3.6,26.4 1.4,30 2.6,31 5.6,28.6 8.4,26.4 10.6,25.4"], K, KH, KL)          # tail
    sp.blob(["33,18.6 37,17.6 41,19.4 46.6,23.6 46.8,25.4 44,26.4 38,26.6 33,26"], K, KH, KL)          # head
    sp.blob(["26.6,24 31,24 31.4,30.6 27.4,30.6", "11.6,24 16,24 16.4,30.6 12.4,30.6"], K, KH, KL)     # near legs
    sp.blob(["35,18.6 37.6,17.4 41,19.2 44,21.4 41,21.6 38,20.6 35,20.6"], A, AH, AL)                  # head plate
    dome = "8.6,26.6 8,22 10,17 14,13.4 19.6,11.4 25,11.2 30,13 33.4,16.6 35,21 35,26.6"
    m = sp.blob([dome], A, AH, AL, hd=2, ld=2)                                                         # shell
    for bx in range(15, 28, 3):                                                                        # the bands
        for y in range(36):
            if (bx, y) in m and (bx, y - 2) in m and (bx, y + 1) in m:
                sp.img.p[y][bx] = hx(AL)
                if (bx + 1, y - 2) in m:
                    sp.img.p[y][bx + 1] = hx(AH)
    for gy in range(14, 25, 2):                                                                        # scales on the two shields
        for gx in range(9 + gy // 2 % 2, 35, 2):
            if (gx < 15 or gx > 28) and sp.img.p[gy][gx] == hx(A):
                sp.img.p[gy][gx] = hx(AH)
    sp.blob(["33.8,17.6 33.6,13 35,11 36.4,13.6 36.4,17.6"], KL)                                       # far ear
    sp.blob(["36.6,19 36,13.6 37.6,10.6 39.6,13 39.6,18.6"], K, KH, KL)                                # near ear
    sp.outline(OUT)
    for y in range(13, 18):                                                                            # inside of the ear
        sp.img.put(38, y, hx('#b98478'))
    sp.img.rect(40, 22, 41, 23, hx('#12090c'))                                                         # eye
    sp.img.put(40, 22, hx('#ffffff'))
    sp.img.put(46, 24, hx('#12090c'))                                                                  # nose
    for x0 in (28, 13):                                                                                # claws
        for dx in (0, 2):
            sp.img.put(x0 + dx, 30, hx('#fff7e6'))
    for x, y in ((7, 24), (5, 26), (3, 28)):                                                           # rings on the tail
        sp.img.put(x, y, hx(KL))
    sp.onto(s)
    for y, x0, x1 in ((28, 43, 44), (29, 42, 45), (30, 41, 46), (31, 40, 47)):                         # an ant hill under its nose
        s.rect(x0, y, x1, y, '#74543a')
        s.put(x0, y, '#8a6646')
        s.put(x1, y, '#5b3f29')
    s.dots(((43, 30), (45, 31), (44, 27), (38, 32), (36, 33)), '#1a1020')                              # ants
    return s


# ------------------------------------------------------------------ Rock Goat
def rock_goat():
    s = scenes.earth(7, light=(25, 16, 14, '#5c8c56'))
    rk = Sprite(48, 36, 0, 0, 1)                                                                       # the rocks it stands on
    R, RH, RL = '#6f6979', '#918c9c', '#4f4a5d'
    rm = rk.blob(["1,36 3.6,33 7.6,31.6 22,31.4 26,33 28,36"], R, RH, RL, hd=2)
    rm |= rk.blob(["20,36 21.6,31.6 23.6,28.8 30,28.2 37.6,28.8 41.6,31.6 44.4,34 46,36"], R, RH, RL, hd=2, ld=3)
    for x, y in rm:
        if (x * 3 + y * 5) % 11 == 0 and rk.img.p[y][x] == hx(R):
            rk.img.p[y][x] = hx(RL)
    s.paste(rk.img)
    for x0, x1, y in ((12, 21, 32), (26, 34, 29)):                                                     # its shadow on the rock
        for x in range(x0, x1 + 1):
            s.put(x, y, R)
            if x % 2:
                s.put(x, y - 1, R)
    s.line(36, 31, 34, 35, RL)                                                                         # cracks
    s.line(10, 33, 12, 35, RL)
    for x, y in ((5, 32), (6, 32), (7, 31), (8, 31), (9, 32), (38, 29), (39, 30), (40, 30)):          # moss on the rock
        s.put(x, y, '#5fae4c')
    s.dots(((6, 31), (39, 29)), '#8fd870')
    sp = Sprite(48, 36, 0, 0, 1)
    C, CH, CL = '#d8d5d4', '#f8f6f2', '#9d97a4'
    FAR = '#77717f'
    H, HH, HL = '#a98a5e', '#d8bc8a', '#6e5438'
    sp.blob(["17.6,23 20,23 19.6,31.4 17.6,31.4", "31,21 33,20.6 32.6,28.4 30.6,28.4"], FAR)           # far legs
    sp.blob(["38.8,7.4 38.4,4.6 36,2.4 31.8,1.8 27.8,3 25.4,5.6 24.8,9.2 26.2,7.6 28.2,5.6 30.8,4.8 33.2,5.2 34.4,7.6"], HL)  # far horn
    sp.blob(["11.6,17 9.6,14.6 11,13.4 13.6,16"], C, CH, CL)                                           # tail
    sp.blob(["11.6,22 17,22.6 16.2,26 15.6,27.6 15.6,31.4 13.6,31.4 13.6,27.6 12.6,26",
             "26.6,21 30.4,21 29.6,24 29.6,28.4 27.6,28.4 27.6,24"], C, CH, CL)                        # near legs
    sp.blob(["9.6,20.6 10,17.6 12,15.8 18,14.4 24,12.8 27.6,12 31.6,14.6 32.8,18.6 31,22.4 28.6,23.6 26.6,22.6 24.6,24 22.6,22.8 "
             "20.6,24.2 18.6,23 16.6,24.4 14.6,23.2 12.6,24 10.6,22.6"], C, CH, CL, hd=2, ld=2)        # body with a shaggy belly
    sp.blob(["26,13.6 30,9 33.6,7.6 36,12 34.6,15.6 32.6,19 28.6,18"], C, CH, CL)                      # neck
    sp.blob(["37,13.6 40.4,13.6 39.4,16.6 38.4,18.6 37.4,16.6"], C, CH, CL)                            # beard
    sp.blob(["31.6,7.6 35.6,6.4 39.6,8.6 42.6,10.8 42.6,13.8 41,14.6 37,14.4 33.6,14.4 31.6,12"], C, CH, CL)  # head
    sp.blob(["32.6,9 29.6,8 28.4,9.6 31.6,11"], CL)                                                    # ear
    sp.blob(["36.6,7.8 36.2,5 33.8,2.8 29.6,2.2 25.6,3.4 23.2,6 22.6,9.6 24,8 26,6 28.6,5.2 31,5.6 32.2,8"], H, HH, HL)  # horn
    sp.outline(OUT)
    for x, y in ((25, 4), (28, 3), (31, 3), (34, 4), (35, 6)):                                         # ridges on the horn
        sp.img.put(x, y, hx(HL))
    sp.img.rect(36, 9, 37, 10, hx('#12090c'))                                                          # eye
    sp.img.put(36, 9, hx('#f2b632'))
    sp.img.put(42, 11, hx('#3a3440'))                                                                  # nose
    sp.img.put(41, 13, hx('#77717f'))                                                                  # mouth
    sp.img.put(40, 13, hx('#77717f'))
    for x0, y0 in ((14, 30), (18, 30), (28, 27), (31, 27)):                                            # hooves
        sp.img.rect(x0, y0, x0 + 1, y0, hx('#3a3440'))
    for x, y in ((14, 18), (15, 19), (19, 17), (20, 18), (24, 16), (25, 17), (17, 20), (22, 20), (28, 19)):
        sp.img.put(x, y, hx(CL))                                                                       # tufts in the coat
    sp.onto(s)
    return s


# ---------------------------------------------------------------- Timber Wolf
def timber_wolf():
    s = scenes.earth(8, light=(28, 13, 13, '#4f8468'))
    scenes.shadow(s, 21, 31, 15, '#2c1e15')
    sp = Sprite(48, 36, 0, 0, 1)
    G, GH, GL = '#7b808c', '#a7acb6', '#51545f'
    W_, WH, WL = '#d9d5cc', '#f4f1ea', '#a9a49c'
    DK = '#3d3f49'
    sp.blob(["17,22 22.6,22.4 23,25 20.6,27 20.8,29 21.6,31 18,31 18,28.6 16.6,27 18,24",
             "31.4,23 34,22.4 33.8,31 31.4,31"], DK)                                                   # far legs
    sp.blob(["13.6,15.6 10.6,16.6 8,19 6,22.6 4.8,26.4 5.2,27.6 6.6,27 7.6,25 8.6,25.4 9.4,23 10.4,23.2 11,21.2 12,21.4 12.8,19.6"],
            G, GH, GL)                                                                                 # bushy tail
    sp.blob(["11.6,19.6 18.6,20.6 19.4,24.6 16.4,27 16.6,29 17.4,30.6 17.4,31.6 13.6,31.6 13.6,28.6 12,27 13,23.6",
             "27,23 31,23 30.6,27.6 30.8,30.4 31.6,31.6 27.4,31.6 27.8,27.6"], G, GH, GL)              # near legs
    sp.blob(["11.6,21 12,17 14.6,15 20,14.4 26,13.8 29,13.4 33.4,18 33,23 30.6,25 26,24.6 22,23.4 19,22 14.6,23"],
            G, GH, GL, hd=2, ld=2)                                                                     # body
    sp.blob(["25.6,15 28.6,12.6 31,11.6 39,14 37.6,17.6 35.6,20.6 33.4,22.6 29,21.6"], G, GH, GL)      # neck
    sp.blob(["38.8,11.6 40,12.4 39.6,15 38,18 36,21.4 33.6,25 31,24.4 33,20.6 35,17 37,13.6"], W_, WH, WL)  # pale throat and chest
    sp.blob(["36,7 31.4,4.6 33.6,8.4"], GL)                                                            # far ear
    sp.blob(["35,7.6 28.8,6.2 32,11.4"], G, GH, GL)                                                    # ear, laid back
    sp.blob(["39.4,1.6 42.4,1.6 43,3.6 41,6.4 38.8,9.4 40,11.4 39,14.4 34,16 30.6,14 31.4,10.6 33.6,8 36,6.4 37.8,4"],
            G, GH, GL)                                                                                 # head, howling
    sp.blob(["38.8,9.4 44.6,5.8 45.6,7.4 41.6,10.4 40,12.4 39,14.4 36.4,15.4 35.4,13.4 37.4,10.8"], W_, WH, WL)  # lower jaw, pale cheek
    sp.outline(OUT)
    sp.img.put(41, 2, hx('#12090c'))                                                                   # nose
    sp.img.put(42, 3, hx('#12090c'))
    sp.img.put(36, 9, hx('#ffd24a'))                                                                   # eye
    sp.img.put(37, 9, hx('#12090c'))
    sp.img.put(41, 7, hx('#d0606a'))                                                                   # tongue
    sp.img.put(42, 5, hx('#ffffff'))                                                                   # fang
    for x, y in ((5, 26), (6, 26), (5, 25), (6, 25), (7, 24), (6, 24), (6, 23), (7, 23)):              # dark tip of the tail
        sp.img.put(x, y, hx(DK if y > 24 else GL))
    for x, y in ((16, 17), (20, 16), (24, 16), (18, 19), (22, 18), (26, 18), (14, 19), (10, 19), (8, 21)):
        sp.img.put(x, y, hx(GL))                                                                       # grizzled back
    sp.onto(s, -2, 0)
    return s


# --------------------------------------------------------------- Bramble Stag
def bramble_stag():
    s = scenes.earth(9, light=(20, 21, 14, '#74943f'))
    scenes.shadow(s, 20, 33, 16, '#2c1e15')
    sp = Sprite(48, 36, 0, 0, 1)
    B, BH, BL = '#8a5a36', '#b5804e', '#5a3822'
    M, MH, ML = '#5e3b24', '#7a4e2e', '#3a2418'
    C, CH, CL = '#e2cfa8', '#f6ead0', '#b09a74'
    A, AH, AL = '#cdb28a', '#f0deb8', '#8f7450'
    V, VH, VL = '#4f9a44', '#86d066', '#2f6a30'
    DK = '#3a2418'
    sp.blob(["11,24.6 14.6,25 14,28.4 14.2,32 12.2,32 12,28.6", "24.4,27 29.6,27 29.6,30 24.4,30"], DK)  # far hind leg, underside
    sp.blob(["6.6,19.6 4.6,20.6 4.6,23 6,22.6"], B, BH, BL)                                            # tail
    sp.blob(["6.6,22.6 11.6,23 12,26 10,28.4 10.2,30.4 10.4,32.6 8,32.6 8,30.4 7,28.4 6.6,26"], B, BH, BL)  # near hind leg
    sp.blob(["6,22.6 6.6,20 9,18.6 15,18.2 20,17.4 22,18 22,26.6 18,26.6 12,25.6 8,25 6.4,24"], B, BH, BL, hd=2, ld=2)  # flank
    sp.blob(_both("29.4,26.6 32.6,26.6 32.2,30 32,34 30,34 30,30", 27), B, BH, BL)                     # front legs
    sp.blob(["20,19.6 22.6,16 31.4,16 34,19.6 34.6,24.6 33,28 21,28 19.6,24.6"], M, MH, ML)            # shaggy neck and chest
    sp.blob(["24.4,25.6 29.6,25.6 30,27.6 28.6,29.6 25.4,29.6 24,27.6"], C, CH, CL)                    # pale chest
    sp.blob(_both("30.6,13.6 33,11.6 36.4,11.4 35.6,14 33,16 30.8,16", 27), B, BH, BL)                 # ears
    sp.blob(_both("27.8,12.4 28.2,10.6 30.4,8.4 33.4,6.6 36.8,5.2 39.6,4.2 41.4,2.6 42.2,2 43.2,2.4 42.6,4.2 40.6,6 37.4,7.2 34.2,8.6 31.6,10.4 29.8,12.4", 27) +
            _both("29.4,10 29.2,6 30.2,6 30.8,9", 27) + _both("33,7.6 33,3.4 34,3.4 34.4,7", 27) +
            _both("37,5.8 37.2,2.4 38.2,2.4 38.2,5.4", 27), A, AH, AL)                                 # antlers
    sp.blob(["42.6,4.6 44,3.6 45.6,4.6 45.4,6.6 43.6,6.8", "34.6,3.6 36.4,2.6 36.8,4.6 35,5.4", "9.6,5.6 11,6 10.4,8.6 9,10.6 7.4,9.6 8.4,7.6",
             "15,7.6 17.4,7 18,9 16,9.6", "19,1.6 21.6,2 21,3.8 19.4,3.6"], V, VH, VL)                 # bramble leaves
    sp.blob(["24.2,12 29.8,12 31,13.6 31,16.6 29.4,19 29,21.6 28.2,23.6 25.8,23.6 25,21.6 24.6,19 23,16.6 23,13.6"], B, BH, BL)  # head
    sp.outline(OUT)
    for x, y in ((25, 22), (28, 22), (25, 23), (26, 23), (27, 23), (28, 23)):
        sp.img.put(x, y, hx(C))                                                                        # pale chin
    sp.img.rect(26, 21, 27, 22, hx('#2a1812'))                                                         # nose
    for x, y in ((30, 33), (22, 33), (8, 32)):                                                         # hooves
        sp.img.rect(x, y, x + 1, y, hx('#241610'))
    for x in (23, 29):                                                                                 # eyes
        sp.img.rect(x, 15, x + 1, 16, hx('#12090c'))
        sp.img.put(x, 15, hx('#fff2d8'))
    for x, y in ((33, 13), (34, 13), (20, 13), (19, 13)):                                              # inside of the ears
        sp.img.put(x, y, hx(C))
    for x, y in ((30, 10), (31, 9), (34, 8), (35, 7), (38, 6), (39, 5), (23, 10), (22, 9), (19, 8), (18, 7), (15, 6), (14, 5)):
        sp.img.put(x, y, hx(V))                                                                        # the bramble winds round the antlers
    for x, y in ((31, 10), (35, 8), (39, 6), (22, 10), (18, 8), (14, 6)):
        sp.img.put(x, y, hx(VL))
    for x, y in ((25, 9), (28, 9), (26, 10), (27, 10)):                                                # ... and hangs between them
        sp.img.put(x, y, hx(VH))
    for x, y in ((44, 7), (17, 10), (20, 4), (10, 8), (27, 11), (36, 5), (41, 6)):                     # berries
        sp.img.put(x, y, hx('#e0483a'))
    for x, y in ((43, 7), (16, 10), (9, 9)):
        sp.img.put(x, y, hx('#9a2030'))
    sp.onto(s)
    return s


# -------------------------------------------------------------------- Mammoth
def mammoth():
    s = scenes.earth(10, light=(24, 17, 18, '#5f8a48'))
    scenes.halo(s, 27, 11, 12, '#7aa85a', ry=.8)                                                       # a brighter glow behind its head
    scenes.shadow(s, 21, 33, 20, '#2c1e15')
    sp = Sprite(48, 36, 0, 0, 1)
    B, BH, BL = '#7c4a2a', '#a66a3c', '#4e2c1a'
    R, RH, RL = '#6b3f24', '#8e5a34', '#44281a'
    D, DH, DL = '#5a3420', '#7c4a2a', '#38200f'
    T_, TH, TL = '#9a6e56', '#c0957a', '#684434'
    I, IH, IL = '#f2e6c8', '#fffaf0', '#c4ae84'
    FAR = '#2e1a10'
    sp.blob(["11,24.6 15,24.6 15,31.6 11.4,31.6", "25,25 31,25 31,31.6 25,31.6"], FAR)                 # far hind leg, underside
    sp.blob(["4,23 10.6,23 10.6,29.6 11,32.4 3.6,32.4 4,29.6"], R, RH, RL)                             # near hind leg
    sp.blob(["2.6,24 2.6,17 4.6,13.6 8.6,10 12.6,6.6 16,4.4 19.6,4 22,5.6 24,9 24,26 21.6,28.6 19.6,25.6 17.6,28.6 15.6,25.6 "
             "13.6,28.6 11.6,25.6 9.6,28.6 7.6,25.6 5.6,28 4,25.6"], R, RH, RL, hd=2, ld=2)            # the back, sloping away
    sp.blob(_both("31,24 37.4,24 37.4,31 38,33.6 30.4,33.6 31,31", 28), B, BH, BL)                     # front legs
    sp.blob(["18,14 38,14 39,22 38.4,27 36.4,25 34.6,28 32.6,25.6 31,27.6 25,27.6 23.4,25.6 21.4,28 19.6,25 17.6,27 17,22"], D, DH, DL)  # chest
    sp.blob(_both("33.4,16 35.2,19.8 37.6,22.2 40.2,22.8 42,21.6 42.8,19 42.4,15.6 41.6,12.6 43.6,14.6 44.8,17.4 45.2,20 44.2,23.6 "
                  "40.8,25.8 36.2,25 32.4,21 30.4,16.6", 28), I, IH, IL)                               # tusks
    sp.blob(_both("35.6,8.6 38,8 39,11 37.6,14 35.8,13.6", 28), D, DH, DL)                             # ears
    sp.blob(["20,12 20.6,7 23,3.6 26.6,2.2 29.4,2.2 33,3.6 35.4,7 36,12 35.6,16 34.4,19.4 33,17.4 31.6,20 30.4,18 25.6,18 24.4,20 "
             "23,17.4 21.6,19.4 20.4,16"], B, BH, BL, hd=2, ld=2)                                      # head
    sp.blob(["26.6,10.4 29.4,10.4 31,13 31.2,17 31,22 31,26 32,28.4 33.6,28.6 34.8,27.6 35.8,28.8 35,31.2 32.6,32.8 29.6,32.8 "
             "27.4,30.8 26.2,27 25.2,22 24.8,17 25,13"], T_, TH, TL)                                   # trunk
    sp.blob(["25,3.2 26.6,2.2 28,3 29.4,2.2 31,3.2 30,4.8 28,4 26,4.8"], D, DH, DL)                    # topknot
    for y in range(4, 29):                                                                             # strands of the woolly coat
        for x in range(3, 39):
            if x % 3 == 0 and (y + x * 7 % 5) % 5 < 2:
                c = sp.img.p[y][x]
                sp.img.p[y][x] = hx(RL) if c == hx(R) else hx(BL) if c == hx(B) else hx(DL) if c == hx(D) else c
    sp.outline(OUT)
    for x, y in ((21, 8), (22, 9), (23, 9), (24, 10), (34, 8), (33, 9), (32, 9), (31, 10)):            # heavy brows
        sp.img.put(x, y, hx(BL))
    for x in (22, 32):                                                                                 # eyes
        sp.img.rect(x, 10, x + 1, 11, hx('#12090c'))
        sp.img.put(x, 10, hx('#fff2d8'))
    for y in (15, 18, 21, 24, 27):                                                                     # folds of the trunk
        for x in range(26, 31):
            if sp.img.p[y][x] == hx(T_):
                sp.img.p[y][x] = hx(TL)
    for x0 in (19, 31):                                                                                # toenails
        for dx in (0, 2, 4):
            sp.img.put(x0 + dx, 33, hx('#e9dcc4'))
    sp.onto(s)
    scenes.mushroom(s, 42, 28)                                                                         # small things at its feet
    return s


def thorn_porcupine():
    import math
    s = scenes.earth(11, light=(22, 17, 15, '#5f8a48'))
    scenes.shadow(s, 23, 31, 19, '#2c1e15')
    for x, y, c1, c2 in ((3, 32, '#b9862f', '#8f6420'), (40, 33, '#a85b2b', '#7c3f1c'), (19, 34, '#6d8a3a', '#4f6a2a')):
        s.dots(((x, y), (x + 1, y), (x + 2, y + 1), (x + 1, y + 1), (x, y + 1), (x + 1, y - 1)), c1)  # fallen leaves
        s.dots(((x + 1, y), (x + 2, y + 1)), c2)
    sp = Sprite(48, 36, 0, 0, 1)
    F, FH, FL = '#3e2c20', '#5a4030', '#241810'
    Q, QH, QL = '#6a4428', '#9a6a40', '#3e2816'
    TIP, TIPL = '#f4e8c8', '#cdb88e'
    DK = '#1c120c'
    sp.blob(["28,25 31,25 31,31 28,31", "15,25 18,25 18,31 15,31"], DK)                                # far legs
    sp.blob(["6,27 8,22 13,19 21,18 29,19 34,21 37,24 37,28 32,29.6 10,29.6"], F, FH, FL, hd=1, ld=2)  # body
    cx, cy = 21, 28

    def spikes(n, a0, a1, rx, ry, lk, lv, w, jit):
        out = []
        for i in range(n):
            a = math.pi * (a0 - i / (n - 1) * (a0 - a1))
            L = lk + lv * math.sin(a) + jit[i % len(jit)]
            bx, by = cx + rx * math.cos(a), cy - ry * math.sin(a)
            d = a + .55
            ex, ey = bx + L * math.cos(d), by - L * math.sin(d)
            nx, ny = math.sin(d) * w, math.cos(d) * w
            out.append(((bx, by), (ex, ey), [(bx - nx, by - ny), (ex, ey), (bx + nx, by + ny)]))
        return out

    back = spikes(10, .88, .34, 10.5, 8.5, 7, 5, 1.2, (0, 1.2, -.6, .8))
    front = spikes(11, .92, .30, 12, 9.5, 7.5, 5.5, 1.3, (0, -1.2, 1, -.4, .6))
    sp.blob([p for _, _, p in back], QL)                                                               # quills behind
    coat = "6,26 8,22.4 13,19.4 21,18.4 28.6,19.4 33,21.6 33,24 27,25 20,25.6 12,26 7,27.4"
    sp.blob([coat] + [p for _, _, p in front], Q, QH, QL)                                              # quill coat
    sp.blob(["33,21.4 37.6,20.8 41.4,23 44.4,25.2 44,27.8 39,28.8 34,28.4 32.6,25"], '#5a4234', '#7a5a46', '#33231a')  # small dark face
    sp.blob([E(36, 21.2, 1.5, 1.4)], F, FH, FL)                                                        # ear
    sp.blob(["31,26 34.6,26 34.6,31.6 31.4,31.6", "10,26 13.6,26 13.4,31.6 10.4,31.6"], F, FH, FL)     # near legs
    sp.outline(OUT)
    O = hx(OUT)

    def paint(x, y, c):
        if 0 <= x < 48 and 0 <= y < 36:
            p = sp.img.p[y][x]
            if p[3] and p != O:
                sp.img.p[y][x] = hx(c)

    for group, sh, tp in ((back, Q, TIPL), (front, QH, TIP)):                                          # shafts and long pale tips
        for (bx, by), (ex, ey), _ in group:
            sx, sy = bx - (ex - bx) * .2, by - (ey - by) * .2
            for k in range(31):
                t = k / 30
                x, y = int(sx + (ex - sx) * t), int(sy + (ey - sy) * t)
                paint(x, y, tp if t > .6 else sh)
    m = sp.mask([coat])
    for gy in range(21, 26, 3):                                                                        # short quills lying on the coat
        for gx in range(11 + (gy % 2) * 2, 32, 5):
            if (gx, gy) in m and (gx - 2, gy - 1) in m:
                paint(gx, gy, QL)
                paint(gx - 1, gy, QH)
                paint(gx - 2, gy - 1, QH)
    for x, y in ((33, 22), (32, 23), (33, 24), (32, 25)):                                              # quills sweeping over the neck
        paint(x, y, QH)
    paint(34, 23, QL)
    sp.img.rect(38, 23, 39, 24, hx('#0e0709'))                                                         # eye
    sp.img.put(38, 23, hx('#fff2d8'))
    sp.img.rect(43, 25, 44, 26, hx('#0e0709'))                                                         # nose
    sp.img.put(41, 27, hx('#1a100c'))                                                                  # mouth
    for x0 in (31, 10):                                                                                # claws
        for dx in (0, 2):
            sp.img.put(x0 + dx, 31, hx('#e9dcc4'))
    sp.onto(s)
    scenes.mushroom(s, 43, 30)
    return s


def mud_hippo():
    import math
    s = scenes.earth(11, light=(24, 16, 16, '#5f8a48'))
    MUD, MH, MG = '#3e2c20', '#6e5038', '#a8865e'
    scenes.ell(s, 24, 32, 25, 5.5, MUD)                                                                # the mud pool
    for x, top in ((1, 9), (3, 13)):
        scenes._reed(s, x, top, 28, head=x != 3)                                                       # reeds on the bank
    sp = Sprite(48, 36, 0, 0, 1)
    H, HH, HL = '#8c7c72', '#b3a397', '#5c4e48'
    P, PH, PL = '#a08680', '#c6aca2', '#6e5650'
    FAR = '#4a3e3a'
    CM, CML = '#5a3e2a', '#3a261a'
    R, RH, RD = '#5fae4c', '#9fe07a', '#3f7a36'
    CT = '#7a5230'
    for x0, y0, x1, y1 in ((13, 10, 11, 1), (18, 9, 19, 0), (23, 10, 24, 3), (14, 10, 16, 5), (21, 10, 20, 6)):
        sp.line(x0, y0, x1, y1, R)                                                                     # reeds growing on its back
    for x, y in ((11, 1), (19, 0), (24, 3)):                                                           # cattails
        sp.img.rect(x, y + 1, x + 1, y + 3, hx(CT))
    sp.blob(["12,23 17,23 17,32 12,32", "28,23 33,23 33,32 28,32"], FAR)                               # far legs
    mb = sp.blob(["3,20 5,13 11,9.6 21,9 29,10.4 33,13 34,22 30,26.6 9,26.6 4,24"], H, HH, HL, hd=2, ld=2)  # body
    sp.blob(["28,13 32,10.6 36,10.4 39,11.6 39,24 34,25.4 30,23 28,18"], H, HH, HL, hd=2, ld=2)         # skull
    sp.blob([E(35.6, 10.2, 2.0, 1.6)], H, HH, HL)                                                      # eye bump
    sp.blob([E(31.8, 9.4, 1.3, 1.6)], H, HH, HL)                                                       # small ear
    sp.blob(["37,12.6 42,12 45.6,12.8 47.4,15 47.6,21.6 46,25 40,26.2 36,25 36,15"], P, PH, PL, hd=2, ld=2)  # big square muzzle
    sp.blob([E(45, 12.6, 1.8, 1.1)], P, PH, PL)                                                        # nostril bump
    lm = sp.mask(["8,22 14,22 14,32 8,32", "24,22 30,22 30,32 24,32"])
    sp.blob(["8,22 14,22 14,32 8,32", "24,22 30,22 30,32 24,32"], H, HH, HL)                           # near legs
    m = lm | mb
    for x, y in m:                                                                                     # wet mud caked on the lower hide
        thr = 20 + round(1.3 * math.sin(x * .9) + .9 * math.sin(x * .37 + 1))
        if y >= thr:
            sp.img.p[y][x] = hx(CML) if sp.img.p[y][x] == hx(HL) or y == thr + 7 else hx(CM)
    for cx, cy in ((9, 14), (19, 12), (26, 15), (15, 17)):                                             # splashes with drips
        for dx, dy in ((0, 0), (1, 0), (0, 1), (1, 1), (0, 2), (0, 3)):
            if (cx + dx, cy + dy) in m:
                sp.img.p[cy + dy][cx + dx] = hx(CM)
    sp.outline(OUT)
    for x, y in ((11, 2), (19, 1), (24, 4)):
        sp.img.put(x, y, hx('#a87a48'))                                                                # light on the cattails
    for x, y in ((12, 6), (18, 5), (23, 7), (15, 7)):
        sp.img.put(x, y, hx(RH))
    sp.img.rect(35, 10, 36, 11, hx('#12090c'))                                                         # eye
    sp.img.put(35, 10, hx('#fff2d8'))
    sp.img.put(31, 9, hx('#c48a7a'))                                                                   # inside of the ear
    sp.img.put(44, 12, hx('#2a1e1c'))                                                                  # nostrils
    sp.img.put(46, 12, hx('#2a1e1c'))
    for x, y in ((32, 12), (31, 14), (31, 15), (31, 17), (31, 18), (32, 20)):                          # fold of the neck
        sp.img.put(x, y, hx(HL))
    for x, y in ((46, 21), (45, 22), (44, 22), (43, 22), (42, 22), (41, 22), (40, 22), (39, 21), (38, 20)):
        sp.img.put(x, y, hx('#3e2a28'))                                                                # closed mouth
    for x, y in ((40, 16), (42, 15), (38, 17)):                                                        # whisker dots
        sp.img.put(x, y, hx(PL))
    for x, y in ((12, 22), (22, 23), (6, 22), (27, 25), (10, 15), (20, 13)):                           # wet glints on the mud
        if sp.img.p[y][x] in (hx(CM), hx(CML)):
            sp.img.put(x, y, hx(MG))
    sp.onto(s)
    for x in range(48):                                                                                # mud in front of the legs
        top = 30 if (x + 2) % 9 < 5 else 31
        for y in range(top, 36):
            s.put(x, y, MUD)
        s.put(x, top, MH if x % 3 else MUD)
    for x0, x1, y in ((6, 16, 30), (22, 32, 30), (4, 8, 32), (18, 22, 33), (34, 40, 32), (10, 14, 34)):  # ripples round the legs
        s.rect(x0, y, x1, y, MH)
    for x, y in ((9, 30), (26, 30), (36, 33), (20, 34), (3, 34)):
        s.put(x, y, MG)
    return s


def granite_rhino():
    s = scenes.earth(11)

    def bands(stops, y_end):
        for i, (y0, c) in enumerate(stops):
            y1 = stops[i + 1][0] - 1 if i + 1 < len(stops) else y_end
            for y in range(y0, y1 + 1):
                for x in range(48):
                    cc = c
                    if i + 1 < len(stops) and y == y1 and (x + y) % 2 == 0:
                        cc = stops[i + 1][1]
                    s.put(x, y, cc)
    bands([(0, '#b86a4a'), (5, '#d08856'), (10, '#e4a866'), (15, '#f0c884'), (19, '#f6dca4')], 21)
    scenes.halo(s, 9, 15, 5, '#fff0c8')
    for x in range(48):                                                    # far hills
        h = int(1.5 + 1.2 * math.sin(x * .3) + .8 * math.sin(x * .13 + 1))
        s.rect(x, 20 - max(0, h), x, 21, '#b8906a')
    bands([(22, '#b09a58'), (26, '#9a8448'), (31, '#7e6a3a')], 35)
    for x in range(0, 48, 3):                                              # dry grass strokes
        y = 23 + (x * 7) % 12
        s.put(x, y, '#cdb872')
        s.put(x + 1, y - 1, '#cdb872')
        s.put(x + 1, y + 1, '#6e5c30')
    scenes.shadow(s, 23, 32, 20, '#5e4c2a')

    sp = Sprite(48, 36, 0, 0, 1)
    G, GH, GL = '#8c8a8e', '#b6b4b6', '#5e5c64'
    FAR = '#45434c'
    HN, HNH, HNL = '#d9cdb0', '#f4ead2', '#a8987a'
    MOSS, MOSSH = '#5fae4c', '#8fd870'

    sp.blob(["13,22 17,22 16.8,31.6 13.4,31.6", "28,21 32,21 31.8,31.6 28.4,31.6"], FAR)                 # far legs
    sp.blob(["4.6,14.6 2.4,16.6 1.8,20.6 3.2,21 4.4,17.6"], G, GH, GL)                                 # tail
    sp.blob(["3,19 4,14.6 8,11.4 15,10 21,9 25,8.4 29,10 32,14 32.6,21 29,25 24,25.4 10,25.4 5,24.4 3,22"],
            G, GH, GL, hd=2, ld=2)                                                                     # body with shoulder hump
    sp.blob(["6,21 12.6,21.6 12.4,32 6.6,32", "21,21 27.6,21 27.4,32 21.4,32"], G, GH, GL)             # near legs
    sp.blob(["27,12 32,12.4 36,15 39.6,19 42.6,22.6 43.4,25.6 42,27.6 37,27.4 32,25 28,21"],
            G, GH, GL, hd=2)                                                                           # lowered head
    sp.blob(["30,13 30.6,7.4 34,12.2"], G, GH, GL)                                                     # ear
    sp.blob(["38.6,22.8 41.4,17 43.2,12.6 44.8,11.6 44.6,14.6 43.8,19 42.8,23.6"], HN, HNH, HNL)       # big horn
    sp.blob(["37.4,20.4 38.6,16.4 40.2,20.4"], HN, HNH, HNL)                                           # small horn
    sp.outline(OUT)

    p = sp.img
    cracks = [((22, 10), (21, 15)), ((21, 15), (23, 20)), ((23, 20), (22, 24)),
              ((9, 12), (8, 17)), ((8, 17), (10, 23)),
              ((9, 16), (15, 14)), ((15, 14), (21, 15)), ((23, 17), (29, 15)),
              ((12, 21), (19, 22)), ((29, 13), (30, 19))]
    for (x0, y0), (x1, y1) in cracks:
        p.line(x0, y0, x1, y1, hx(GL))
    for x, y in ((21, 14), (22, 18), (21, 15), (8, 15), (9, 21), (14, 14), (25, 16), (16, 21)):
        p.put(x, y, hx(MOSS))
    for x, y in ((21, 13), (13, 14), (26, 16), (8, 16)):
        p.put(x, y, hx(MOSSH))
    for x, y in ((14, 12), (18, 11), (6, 18), (27, 13), (16, 18), (25, 23), (34, 22), (24, 28), (9, 28)):  # flecks in the stone
        p.put(x, y, hx(GH))
    p.rect(1, 20, 2, 21, hx('#3a3440'))                                                                # tail tuft
    p.rect(33, 17, 34, 18, hx('#12090c'))                                                              # eye
    p.put(33, 17, hx('#fff2d8'))
    p.put(42, 25, hx('#2a2430'))                                                                       # nostril
    p.put(39, 27, hx(GL))                                                                              # mouth
    p.put(40, 27, hx(GL))
    for x0 in (7, 22):                                                                                 # toenails
        for dx in (0, 2, 4):
            p.put(x0 + dx, 31, hx('#d9cdb0'))
    sp.onto(s, 1, 0)

    def rock(x, y, w):
        scenes.ell(s, x, y, w, w * .6, '#6e6670')
        scenes.ell(s, x - .6, y - .6, w * .6, w * .3, '#9a929c')
    rock(2.5, 31, 2.4)
    rock(45, 31, 2.2)
    rock(40, 34, 1.6)
    return s


def jade_mantis():
    s = scenes.earth(11)
    for cx, cy, rx, ry in ((6, 6, 6, 3), (14, 3, 5, 2.4), (44, 9, 4, 2.2), (4, 15, 4, 2)):
        scenes.ell(s, cx, cy, rx, ry, '#1a321e')                                               # dark foliage
        scenes.ell(s, cx - 1, cy - .6, rx * .6, ry * .4, '#22402a')
    s.rect(0, 25, 47, 35, '#18291b')                                                           # leafy depths below the branch
    for cx, cy, rx, ry, c in ((5, 33, 6, 2.6, '#22402a'), (20, 34, 7, 2.4, '#1f3a24'), (37, 32, 6, 2.6, '#22402a'),
                              (44, 28, 4, 2, '#1f3a24'), (12, 29, 4, 1.8, '#1f3a24'), (29, 30, 4, 1.8, '#203c25')):
        scenes.ell(s, cx, cy, rx, ry, c)
        scenes.ell(s, cx - 1, cy - .5, rx * .5, ry * .35, '#2b5030')
    # the branch
    scenes.poly(s, [(0, 26.4), (47, 22.4), (47, 26.6), (0, 30.6)], '#6a4630')
    s.line(0, 27, 47, 23, '#9a6e48')
    s.line(0, 30, 47, 26, '#3a2618')
    for x in (6, 17, 27, 39):
        s.put(x, 28 - x * 4 // 47, '#4a3020')
    s.line(41, 23, 45, 18, '#6a4630')                                                          # twig with a leaf
    scenes.poly(s, [(45, 18), (46.4, 13), (47.6, 15), (46.6, 18.4)], '#3f7a3a')
    s.put(46, 16, '#5fae4c')

    sp = Sprite(48, 36, 0, 0, 1)
    J, JH, JL = '#3fae7a', '#9ae8bc', '#1f6e4c'
    WG, WH, WL = '#7fd8a4', '#d2fae2', '#3f9a6c'
    # walking legs, long and thin
    for pts in (((24, 15), (29, 18), (31, 24)), ((21, 16), (15, 19), (12, 25)), ((22, 16), (20, 20), (19, 25))):
        for a, b in zip(pts, pts[1:]):
            sp.img.line(a[0], a[1], b[0], b[1], hx(J))
    # abdomen and folded wings
    sp.blob(["2,15 5,12.6 11,11.6 18,11.4 24,12.4 25,15.6 22,17.6 14,18.4 7,18 3,17"], J, JH, JL, ld=2)
    sp.blob(["4,13.6 8,12 14,10.8 21,10.4 25.4,11.6 24,14 15,14.8 8,15"], WG, WH, WL)
    # prothorax
    sp.blob(["21,13 24,11 28.4,7 31,5 33,6.4 31,9 27.4,13.6 25,16.4 22,16.4"], J, JH, JL)
    # triangular head
    sp.blob(["30.6,4 33,1.4 36,0.8 38.6,2.4 41.4,7 40,8.4 36.8,7.4 33,7 31,6.4"], J, JH, JL)
    # the raptorial foreleg as one solid folded claw, raised in front of the face
    sp.blob(["27.6,9 30.6,6.6 32.6,11.6 38.4,7.8 41,8.6 40.6,10.4 37.6,13.8 34,16.8 32.4,16.8 30.2,15.6 28.4,13.4"],
            J, JH, JL)
    sp.outline(OUT)
    # details
    sp.img.line(33, 15, 39, 10, hx(OUT))                                                       # the fold between femur and tibia
    for x, y in ((34, 16), (36, 15), (38, 13)):
        sp.img.put(x, y, hx(WH))                                                               # pale tibia edge
    for x, y in ((34, 12), (36, 11)):
        sp.img.put(x, y, hx('#e8fff0'))                                                        # spines on the femur
    sp.img.line(5, 15, 24, 14, hx(WL))                                                         # wing seam
    sp.img.line(9, 13, 21, 12, hx(WH))                                                         # wing vein shine
    for x in (7, 10, 13, 16, 19):
        sp.img.put(x, 17, hx(JL))                                                              # abdomen segments
    sp.img.rect(34, 2, 35, 3, hx('#12090c'))                                                   # eye
    sp.img.put(34, 2, hx('#e8fff0'))
    sp.img.put(40, 7, hx('#1f4a36'))                                                           # mouth
    sp.img.line(37, 1, 44, 0, hx(JH))                                                          # antennae
    sp.img.line(38, 2, 47, 3, hx(JH))
    sp.img.put(29, 7, hx('#e8fff0'))                                                           # polished glints
    sp.img.put(6, 14, hx('#e8fff0'))
    sp.onto(s, 0, 2)
    return s


def oak_gorilla():
    s = scenes.earth(11, light=(22, 15, 17, '#5f8a48'))
    scenes.shadow(s, 25, 31, 20, '#2c1e15')
    sp = Sprite(48, 36, 0, 0, 1)
    G, GH, GL = '#4a4553', '#716a7e', '#2a2732'
    D, DH, DL = '#3a3542', '#57505f', '#211e28'
    F, FH, FL = '#7a6466', '#9a8284', '#4e3e44'
    BK, BKH, BKL = '#7a5a3a', '#a07a50', '#4e3622'
    V, VH, VL = '#4f9a44', '#86d066', '#2f6a30'
    O = hx(OUT)

    def leaf(cx, cy, w=2.2, h=1.5):
        return f"{cx - w},{cy} {cx - w * .4},{cy - h} {cx + w},{cy - h * .4} {cx + w * .4},{cy + h}"

    sp.blob(["8.6,31 7.6,25 8.6,17 12.6,9.6 18.6,5.4 27,4.2 32,7 36,12 36,24 33,31"], G, GH, GL, hd=2, ld=2)  # rounded hump
    sp.blob([E(13.4, 26.4, 6.4, 4.8)], G, GH, GL, hd=2)                                                # haunch
    sp.img.line(8, 31, 20, 31, hx(GL))
    bark = sp.blob(["8.6,20 9.4,14 13,9 19,5.6 26.6,4.6 31,6.6 28,9.4 22,10 16.4,12.6 12.6,16.6 11,21.6"], BK, BKH, BKL)  # bark plates on the back
    bark |= sp.blob(["17.6,13 23.6,12 24.6,15 19.6,16.6"], BK, BKH, BKL)
    for x, y in bark:
        if (x + y * 2) % 4 == 0 and sp.img.p[y][x] == hx(BK):
            sp.img.p[y][x] = hx(BKL)
    mf = sp.blob(["17.6,15 24,13.6 27,20 27.6,31.6 19.6,31.6 20.4,24 17.6,19"], D, DH, DL)             # far arm
    sp.blob([E(30.4, 30.4, 3.8, 1.8)], D, DH, DL)                                                      # foot between the arms
    mn = sp.blob(["31,10 37.6,9 41.6,13 42.6,21 43.4,27 44.8,31.8 35,31.8 35.4,27 35,21 32.6,16"], G, GH, GL, hd=2)  # near arm
    mb = sp.blob(["37.6,9.6 41.6,13 42.4,19.6 39.6,18.6 37.6,14"], BK, BKH, BKL)                       # bark on the arm
    for m in (mf, mn | mb):                                                                            # dark seams so the arms read
        for x, y in m:
            for dx in (-1, 1):
                q = (x + dx, y)
                if q not in m and sp.img.p[y][x + dx][3] and q not in mn and q not in mb:
                    sp.img.p[y][x + dx] = O
    sp.blob(["24,12.6 24.6,7.4 28.6,3.2 33,2.4 37,4.6 39.4,9 39.8,14 37.6,18 33,20 27,19.4 24.6,16.6"], G, GH, GL)  # head with crest
    sp.blob(["26,10.6 36.6,10 38.6,13 37.6,17.6 33.6,19.4 28,18.8 26,15.6"], F, FH, FL)                 # face
    sp.blob([E(32.4, 15.4, 3.8, 2.6)], F, FH, FL)                                                      # muzzle
    sp.blob([leaf(10.6, 13), leaf(13.6, 10.6), leaf(17, 7.4), leaf(21, 8.4, 2, 1.3), leaf(24.6, 6.2), leaf(9.4, 18, 1.8, 1.3),
             leaf(20.6, 13.6, 1.8, 1.2), leaf(40, 12, 1.8, 1.3), leaf(41, 17, 1.8, 1.2)], V, VH, VL)    # oak leaves
    sp.outline(OUT)
    sp.img.line(26, 10, 37, 10, hx(GL))                                                                # heavy brow
    for x in (29, 34):                                                                                 # eyes
        sp.img.rect(x, 11, x + 1, 12, hx('#12090c'))
        sp.img.put(x + 1, 11, hx('#f2b632'))
    sp.img.put(31, 14, hx('#1a1020'))                                                                  # nostrils
    sp.img.put(34, 14, hx('#1a1020'))
    sp.img.line(30, 17, 35, 17, hx(FL))                                                                # mouth
    for x in (36, 38, 40, 42):                                                                         # knuckles
        sp.img.put(x, 30, hx(GL))
    for x in (21, 23, 25):
        sp.img.put(x, 30, hx(DL))
    for x, y in ((10, 13), (13, 10), (17, 7), (24, 6), (40, 12)):                                      # leaf veins
        sp.img.put(x, y, hx(VL))
    for x, y in ((14, 21), (11, 25), (15, 25), (9, 24)):
        sp.img.put(x, y, hx(GH))                                                                       # sheen in the fur
    sp.onto(s)
    for x, y in ((3, 30), (46, 33)):                                                                   # acorns
        s.put(x, y, '#5a3a22')
        s.put(x, y + 1, '#b9862f')
        s.put(x + 1, y + 1, '#8f6420')
    return s


def geode_tortoise():
    s = scenes.earth(11, light=(22, 14, 15, '#5f8a48'))
    for cx, cy, rx, ry in ((3, 30, 3.4, 2.2), (44, 31, 3.6, 2.4), (39, 34, 2.4, 1.6), (6, 34, 2.2, 1.4)):   # rocky ground
        scenes.ell(s, cx, cy, rx, ry, '#4f4a5d')
        scenes.ell(s, cx - .6, cy - .6, rx * .6, ry * .5, '#6f6979')
    scenes.shadow(s, 22, 32, 19, '#2c1e15')
    sp = Sprite(48, 36, 0, 0, 1)
    S, SH, SL = '#8a8590', '#b4afba', '#5a5562'
    K, KH, KL = '#8a7a62', '#b3a282', '#5a4c3a'
    DK = '#3e342a'
    sp.blob(["30.6,23 34.6,23 33.6,30.6 29.4,30.6", "16,23 20,23 21,30.6 17,30.6"], DK)                # far legs, mid-stride
    sp.blob(["8,21.6 3.6,24.4 8,25"], K, KH, KL)                                                       # tail
    sp.blob(["30,17.6 35,14.2 38.6,13 40.4,18 37.6,20 32.6,23.4"], K, KH, KL)                          # neck, stretched out
    sp.blob(["37,13.4 40.4,10.8 44.4,10.8 46.8,13 47,16.4 44.6,18.4 39.6,19 37.2,17"], K, KH, KL, hd=2)  # head
    shell = "6,25 6.6,19 9.6,13.4 14.6,9.8 21,8.6 27,9.6 31.6,13 34,18.6 34.8,25"
    m = sp.blob([shell], S, SH, SL, hd=2, ld=2)                                                        # stone dome
    for x, y in m:                                                                                     # darker lower stone
        if y >= 20 and sp.img.p[y][x] == hx(S):
            sp.img.p[y][x] = hx('#77727f')
    sp.blob(["5.4,22.6 35.4,22.6 35,26.2 6,26.2"], '#5e5868', '#8a8496', '#3e3a48')                    # rim of the shell
    sp.blob(["11.4,13.4 16,8 25,7.2 31,10.8 29.4,15.6 21,16.8 13.6,16"], '#c9bcd8', '#ece4f6', '#8f84a2')  # geode rind
    sp.blob(["13,13.4 16.8,9.6 25,9 29.6,11.6 28.2,14.8 21,15.6 14.6,15"], '#2a1636')                  # hollow inside
    A, B, C = '#7a3cc0', '#9a58dc', '#b878f0'
    for x0, top, w, c in ((13.4, 10, 3.4, A), (16.4, 6.2, 3.8, B), (19.8, 3.4, 4.0, C), (23.4, 5.4, 3.8, B), (26.6, 8.8, 3.2, A)):
        sp.blob([[(x0, 15.4), (x0, top + 2), (x0 + w / 2, top), (x0 + w, top + 2), (x0 + w, 15.4)]],
                c, '#e2bcff', '#4e2480')                                                               # chunky crystal prisms
    sp.blob(["27,22 32,22 34.4,30 35,31.8 28.6,31.8 28.6,28"], K, KH, KL)                              # near front leg, stepping
    sp.blob(["9.6,22 14.6,22 13.6,28 13,31.8 6.6,31.8 7.6,29"], K, KH, KL)                             # near hind leg, pushing
    sp.outline(OUT)
    for pts in (((10, 21), (12, 18), (11, 16)), ((19, 18), (21, 20), (20, 24)), ((32, 16), (30, 18), (31, 21)), ((25, 18), (26, 21)),
                ((15, 19), (16, 22))):
        for a, b in zip(pts, pts[1:]):                                                                 # cracks in the stone
            sp.img.line(a[0], a[1], b[0], b[1], hx('#3e3a48'))
    for x, y in ((13, 18), (23, 19), (8, 19), (29, 19)):
        sp.img.put(x, y, hx(SH))
    for x, y in ((21, 5), (17, 9), (24, 8)):                                                           # glints
        sp.img.put(x, y, hx('#ffffff'))
    for x in (33, 35, 37):                                                                             # neck wrinkles
        for y in range(14, 21):
            if sp.img.p[y][x] == hx(K):
                sp.img.p[y][x] = hx(KL)
    for x, y in ((10, 25), (11, 27), (29, 25), (31, 27), (30, 29), (10, 29)):                          # scaly legs
        sp.img.put(x, y, hx(KL))
    sp.img.rect(41, 13, 42, 14, hx('#12090c'))                                                         # eye
    sp.img.put(41, 13, hx('#fff2d8'))
    sp.img.line(43, 16, 46, 16, hx(KL))                                                                # beak line
    sp.img.put(46, 13, hx('#2a1812'))                                                                  # nostril
    for x in (29, 31, 33, 7, 9, 11):                                                                   # toenails
        sp.img.put(x, 31, hx('#e9dcc4'))
    sp.onto(s, 0, 0)
    return s


def bloom_chameleon():
    s = scenes.earth(11, light=(26, 15, 15, '#4a7a40'))
    for cx, cy, rx, ry, c in ((4, 4, 8, 5.5, '#20402a'), (44, 3, 9, 5.5, '#20402a'), (22, 0, 7, 3, '#1c3824'),
                              (5, 3, 5, 3, '#2f5a31'), (43, 2, 5.5, 3, '#2f5a31'), (21, 0, 4, 1.6, '#2a5030')):
        scenes.ell(s, cx, cy, rx, ry, c)                                                               # leafy canopy
    for x, y in ((9, 7), (10, 8), (37, 6), (38, 7), (14, 2), (30, 3), (31, 4)):
        s.put(x, y, '#3f7239')

    br = Sprite(48, 36, 0, 0, 1)                                                                       # the branch
    BR, BRH, BRL = '#6b4a2c', '#8f694d', '#432c20'
    br.blob(["0,25.4 20,24.8 34,24.2 47.9,23.6 47.9,27.6 34,27.8 20,28.4 0,29.4"], BR, BRH, BRL)
    br.blob(["38,24.4 42,20 43.2,20.8 40,24.4"], BR, BRH, BRL)
    br.blob([E(44.6, 18.6, 2.4, 1.3)], '#4f9a44', '#86d066', '#2f6a30')
    br.blob([E(41, 17.6, 1.4, 2.0)], '#4f9a44', '#86d066', '#2f6a30')
    br.outline(OUT)
    for x0, y in ((3, 27), (24, 26), (40, 25)):
        br.img.rect(x0, y, x0 + 2, y, hx(BRL))
    br.onto(s)

    sp = Sprite(48, 36, 0, 0, 1)
    G, GH, GL = '#7cc44a', '#b0e66a', '#4a8a30'
    F, FH, FL = '#5c9a3a', '#72b046', '#3c6e28'
    P, PL, Y = '#ff7aa8', '#ffc0dc', '#ffd24a'
    sp.blob(["19,18 21,18.6 22.6,22.4 21.6,24.6 20,24.6 20.6,22.4",
             "31,18 33,18 35.6,22 35.4,24.2 33.8,24.2 33.4,21.4"], F, FH, FL)                         # far legs
    sp.blob([E(21.4, 24.8, 1.6, 0.9), E(34.8, 24.2, 1.6, 0.9)], F, FH, FL)                            # far feet
    path = []
    for i in range(10):                                                                                # tail, down from the hip ...
        k = i / 9
        path.append((12.5 - 4.5 * k, 19.5 + 3.5 * k, 2.2 - .5 * k))
    for i in range(60):                                                                                # ... and curled into a spiral
        t = 7.0 * i / 59
        a = -math.pi / 2 - t
        r = 6 - .6 * t
        path.append((8 + r * math.cos(a), 29 + r * math.sin(a), 1.7 - .13 * t))
    sp.blob([E(x, y, w, w) for x, y, w in path], G, GH, GL)
    sp.blob(["15.4,17 19.6,18.4 16.4,22 17.8,24.4 15.2,24.6 13,22.2",                                 # hind leg with a knee
             "27.6,17 31.4,17 31.6,20.4 33.8,23.6 31.2,24.4 29.6,21.6 27.6,20"], G, GH, GL)            # foreleg with an elbow
    sp.blob([E(16.2, 24.8, 2.0, 1.1), E(32.4, 24.2, 2.0, 1.1)], G, GH, GL)                            # gripping feet
    sp.blob(["12,19 12.6,14 16,10 22,7.6 28,7.6 32,9.6 34.6,13 35,17 33,19.6 28,21 20,21.4 14.6,20.6"], G, GH, GL, hd=2, ld=2)  # body
    sp.blob(["31,12 33,7 35,3.6 37,5 40,8 43,11 45.6,14.6 45.4,17 42,19 37,19.6 33,18"], G, GH, GL, hd=2)  # head with casque
    em = sp.blob([E(39, 12, 2.8, 2.5)], G, GH, GL)                                                     # turret eye
    for x, y in em:
        if any((x + dx, y + dy) not in em for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))):
            sp.img.p[y][x] = hx(GL)

    def rosette(x, y, arm, mid):
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            sp.img.put(x + dx, y + dy, hx(arm))
        sp.img.put(x, y, hx(mid))

    for x, y, a, m in ((19, 13, P, Y), (25, 11, Y, P), (29, 15, P, Y), (22, 17, PL, Y), (15, 16, Y, P)):
        rosette(x, y, a, m)                                                                            # petal pattern on the flank
    for x, y, a in ((16, 8, P), (21, 6, PL), (26, 6, P), (31, 7, Y)):
        rosette(x, y, a, Y if a != Y else P)                                                           # flowers blooming on the back
    for i in range(4, 40, 6):                                                                          # petal bands on the tail
        x, y, w = path[i]
        sp.img.put(int(x), int(y), hx(P if i % 4 else Y))
    sp.outline(OUT)
    sp.img.rect(39, 11, 40, 12, hx('#12090c'))                                                         # pupil
    sp.img.put(39, 11, hx('#fff2d8'))
    sp.line(37, 17, 45, 15.6, GL)                                                                      # mouth
    sp.img.put(44, 14, hx('#2a4a1e'))                                                                  # nostril
    for x, y in ((16, 25), (32, 24)):                                                                  # split toes
        sp.img.put(x, y, hx(OUT))
    sp.onto(s)
    for x, y in ((45, 22), ):                                                                          # a blossom on the branch
        s.dots(((x, y), (x - 1, y + 1), (x + 1, y + 1)), '#ffc0dc')
        s.put(x, y + 1, '#ffe07a')
    return s


def crystal_pangolin():
    s = scenes.earth(11, light=(24, 17, 15, '#5f8a48'))
    scenes.shadow(s, 24, 31, 22, '#2c1e15')
    sp = Sprite(48, 36, 0, 0, 1)
    B, BH, BL, BD = '#8a6040', '#b88a5a', '#5a3a24', '#3e2616'
    F, FH, FL = '#c49a78', '#e6c2a0', '#8e6a50'
    V, VH, VL = '#4fd08a', '#c4ffe0', '#21805a'
    DK = '#3a2418'
    dark = {hx(B): hx(BL), hx(BH): hx(B), hx(BL): hx(BD)}
    light = {hx(B): hx(BH), hx(BL): hx(B)}

    def scales(m):
        ys = [y for _, y in m]
        for r, cy in enumerate(range(min(ys) - 1, max(ys) + 1, 3)):
            for cx in range(-2 + (r % 2) * 2, 50, 4):
                for x, y in ((cx - 2, cy), (cx - 1, cy + 1), (cx, cy + 2), (cx + 1, cy + 1), (cx + 2, cy)):
                    if (x, y) in m:
                        c = sp.img.p[y][x]
                        sp.img.p[y][x] = dark.get(c, c)
                if (cx, cy + 1) in m:
                    c = sp.img.p[cy + 1][cx]
                    sp.img.p[cy + 1][cx] = light.get(c, c)

    sp.blob(["26,25 29.6,25 29.6,31.6 26.4,31.6", "19.6,25 23,25 23,31.6 20,31.6"], DK)               # far legs
    tm = sp.blob(["15,16.6 10,19.6 5.6,23.6 1.4,28.4 1.4,30.8 5,30.6 10,28.6 15.6,27"], B, BH, BL)     # thick tail along the ground
    scales(tm)
    body = "12.6,25 12,19 14.6,14 19,10.6 24.6,9 30,9.6 34.6,12.4 37.6,16.6 38.6,21.6 36.6,26 30,27.6 18,27.6"
    bm = sp.blob([body], B, BH, BL, hd=2, ld=2)
    scales(bm)
    for x, y in bm:                                                                                    # seam where body overlaps tail
        if (x - 1, y) in tm and (x - 1, y) not in bm:
            sp.img.p[y][x] = hx(BD)
    shards = []
    for x, h in ((17, 3), (21, 4.2), (25, 5), (29, 4.2), (33, 3.2)):                                   # crystal row on the back
        t = min(y for (xx, y) in bm if xx == x)
        w = 1.6
        shards.append([(x - w, t + 2), (x - w - .6, t - h + 1.5), (x - .8, t - h), (x + w - .4, t - h + 1.5), (x + w, t + 2)])
    sp.blob(shards, V, VH, VL)
    sp.blob(["33,15 37,15.4 40.4,18 43.6,21.6 47.4,25.4 47.4,26.8 43,27 38,26.4 34,24.4"], F, FH, FL)  # head and long low snout
    sp.blob(["30.6,23 35.6,23 36,28 38,30.4 38,31.6 31.4,31.6 31,28",
             "14.6,23 20.6,23.6 20.4,28.4 22,30.4 22,31.6 15.6,31.6 15.4,28"], B, BH, BL)              # near legs, short and thick
    sp.outline(OUT)
    sp.img.rect(37, 19, 38, 20, hx('#12090c'))                                                         # eye
    sp.img.put(37, 19, hx('#fff2d8'))
    sp.img.put(47, 25, hx('#3a2018'))                                                                  # nostril
    for x in (41, 42, 43):                                                                             # mouth line
        sp.img.put(x, 26, hx(FL))
    for x in (34, 36, 38, 18, 20, 22):                                                                 # claws
        sp.img.put(x, 31, hx('#fff7e6'))
    for x, h in ((17, 3), (21, 4), (25, 5), (29, 4), (33, 3)):                                         # facet glints
        t = min(y for (xx, y) in bm if xx == x)
        sp.img.put(x - 2, t - h + 2, hx(VH))
        sp.img.put(x - 2, t - h + 3, hx(VH))
    sp.onto(s)
    for x, y in ((42, 32), (26, 34)):                                                                  # small crystals on the floor
        s.dots(((x, y), (x, y - 1), (x + 1, y)), V)
        s.put(x + 1, y - 1, VH)
        s.dots(((x, y + 1), (x + 1, y + 1)), VL)
    s.put(23, 2, '#ffffff')                                                                            # a glint above the crystals
    for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        s.put(23 + dx, 2 + dy, '#c4ffe0')
    return s


def dust_meerkat():
    s = scenes.earth(11, light=(23, 15, 16, '#7f7a42'))
    scenes.halo(s, 23, 10, 10, '#94884e', ry=.9)                                                       # warm dusty glow
    scenes.ell(s, 23, 34, 19, 6.4, '#7a5a3a')                                                          # the mound
    scenes.ell(s, 21, 32.6, 14, 4.2, '#9a7650')
    for x, y, c in ((9, 34, '#5b3f29'), (35, 31, '#5b3f29'), (13, 35, '#b89068'), (31, 34, '#5b3f29'), (39, 33, '#b89068')):
        s.dots(((x, y), (x + 1, y)), c)
    scenes.shadow(s, 22, 31, 9, '#5b3f29')
    sp = Sprite(48, 36, 0, 0, 1)
    S, SH, SL = '#c9a26a', '#e6c48c', '#94723f'
    P, PH, PL = '#ecd9b0', '#fbf0d6', '#c4aa80'
    DK = '#2e1c14'
    tail = sp.blob(["18,27.6 14,29 10,30.4 7,30.6 4.6,29.4 3.2,27.6 2,28.4 2.6,30.6 4.6,32 7,32.6 11,32.4 15,31.6 19,30.4"],
                   S, SH, SL)                                                                          # tail, tip curled up
    sp.blob(["15,30 21,30 21.4,32.6 14,32.6", "24,30 29,30 31.4,32.6 24,32.6"], S, SH, SL)              # hind feet
    body = sp.blob(["20,10.6 25.4,10.6 27.4,14 28.6,19 30,24 30.4,28 27.6,31.4 17.4,31.4 14.8,28 15,23 16.4,18 17.8,14"],
                   S, SH, SL, hd=2, ld=2)                                                              # body
    sp.blob(["22,18.6 26.4,18.6 27.6,22 28,26.4 26.4,30.4 21,30.4 19.6,26.4 20.4,22"], P, PH, PL)      # pale belly
    sp.blob([E(23.6, 6.4, 5.2, 4.4)], S, SH, SL, hd=2)                                                 # head
    sp.blob(["26,4.2 31,6.2 33.6,7.6 33.6,9 30,10 26.6,10.8"], S, SH, SL)                              # snout
    sp.blob([E(19.8, 5.6, 1.6, 1.8)], '#6a4a2c')                                                       # ear
    arm = sp.blob(["21.6,12.4 25,12.2 27.6,14.4 29.6,15.2 30,17 28,17.6 25,16.6 21.6,15.4"], S, SH, SL)  # arm held to the chest
    arm |= sp.blob(["27.6,16 30.4,16 30.8,19.6 29,20.2 27.6,18.8"], S, SH, SL)                         # paws hanging down
    sp.outline(OUT)
    for x, y in body:                                                                                  # crease under the arm
        if (x, y) not in arm and (x, y - 1) in arm:
            sp.img.put(x, y, hx(OUT))
    for x, y in tail:                                                                                  # dark tail tip
        if x <= 5:
            sp.img.put(x, y, hx(DK))
    sp.img.rect(25, 5, 28, 7, hx(DK))                                                                  # eye patch
    sp.img.rect(26, 5, 27, 6, hx('#0c0608'))                                                           # eye
    sp.img.put(26, 5, hx('#fff2d8'))
    sp.img.rect(32, 7, 33, 8, hx('#12090c'))                                                           # nose
    sp.img.put(30, 9, hx(SL))                                                                          # mouth
    sp.img.put(29, 9, hx(SL))
    for x, y in ((28, 19), (30, 19)):                                                                  # claw tips
        sp.img.put(x, y, hx(SL))
    for x, y in ((17, 20), (16, 25), (18, 27), (29, 24), (19, 13), (22, 3), (21, 9)):                  # fur texture
        sp.img.put(x, y, hx(SL))
    sp.onto(s)
    return s


def leaf_ladybug():
    s = scenes.earth(11, light=(26, 17, 16, '#3f6a3c'))
    lf = Sprite(48, 36, 0, 0, 1)
    L, LH, LL = '#8fb84a', '#b6d86a', '#5f8a30'
    leaf = [(-1, 31), (5, 28), (16, 26.5), (30, 26.5), (40, 27), (47.6, 28.6), (42, 31.4), (33, 35), (28, 37), (-1, 37)]
    lf.blob([leaf], L, LH, LL, hd=1, ld=2)
    lf.outline('#2a4a22')
    s.paste(lf.img)
    for x in range(1, 47):                                   # midrib
        s.put(x, round(35 - (x - 1) * 6.5 / 45), '#6c8f36')
    for x0, dx in ((6, 6), (16, 7), (28, 6), (38, 5)):       # veins
        y0 = round(35 - (x0 - 1) * 6.5 / 45)
        s.line(x0, y0, x0 + dx, y0 - 4, '#6c8f36')
        s.line(x0, y0, x0 + dx - 1, y0 + 3, '#6c8f36')
    for x in range(8, 40):                                   # shadow under the bug
        s.put(x, 28, LL)
        if x % 2:
            s.put(x, 29, LL)

    sp = Sprite(48, 36, 0, 0, 1)
    LEG = '#3a3040'
    for pts in (((11, 24), (9, 27), (8, 30)), ((18, 25), (18, 28), (16, 30)), ((26, 25), (28, 28), (27, 30)),
                ((33, 25), (36, 27), (38, 30))):              # jointed legs
        for a, b in zip(pts, pts[1:]):
            sp.line(a[0], a[1], b[0], b[1], LEG)
    sp.blob([E(39.6, 23, 3.6, 3.2)], '#2a2230', '#4a4258', '#141018')   # head
    sp.blob([E(34.4, 20.6, 4.6, 5)], '#2a2230', '#4a4258', '#141018')   # pronotum
    G, GH, GL = '#2fae55', '#7fe68a', '#1a6a36'
    cx, cy = 20, 21.5
    dome = [(cx + 13.6 * math.cos(math.radians(a)), cy - 14.5 * math.sin(math.radians(a))) for a in range(0, 181, 6)]
    dome += [(6.2, 23.5), (8, 25.6), (12, 26.4), (28, 26.4), (32, 25.6), (33.8, 23.5)]
    sp.blob([dome], G, GH, GL, hd=2, ld=2)                   # shell
    sp.outline(OUT)
    I = sp.img
    for x in range(8, 33):                                   # dark rim at the bottom
        for y in (23, 24):
            if I.p[y][x] == hx(G) and (y == 24 or (x + y) % 2 == 0):
                I.p[y][x] = hx(GL)
    K = hx(OUT)
    for x, y in ((12, 13), (20, 11), (26, 15), (15, 19), (22, 19)):   # round spots: .XX. / XXXX / .XX.
        I.rect(x, y, x + 3, y, K)
        I.rect(x + 1, y - 1, x + 2, y + 1, K)
    for x, y in ((8, 21), (29, 21), (17, 9)):                # smaller spots near the rim
        I.rect(x, y, x + 1, y + 1, K)
    for x, y in ((11, 10), (12, 9), (13, 9), (10, 11), (14, 8)):   # glossy glint
        I.put(x, y, hx('#f4fff0'))
    for x, y in ((33, 17), (34, 17), (33, 18), (36, 18), (37, 18), (37, 19)):  # two white marks
        I.put(x, y, hx('#ffffff'))
    I.put(41, 22, hx('#fff2d8'))                             # eye glint
    FE = '#7a7088'
    for x, y in ((41, 19), (42, 18), (42, 17), (43, 16), (43, 20), (44, 19), (45, 18)):  # feelers
        I.put(x, y, hx(FE))
    I.put(44, 15, hx('#2a2230'))
    I.put(46, 17, hx('#2a2230'))
    sp.onto(s, 0, 0)
    return s

# ---------------------------------------------------------------- the First Winter (event cards, drafted with tools/art/draft.mjs)

def ginger_golem():
    s = scenes.earth(4, 'floor')
    WALL, MORT = '#3a2218', '#28150e'
    for y in range(28):                                                    # brick hearth wall
        for x in range(48):
            s.put(x, y, WALL)
    for y in range(0, 28, 4):
        s.rect(0, y, 47, y, MORT)
        for x in range((y // 4 % 2) * 4, 48, 8):
            s.rect(x, y + 1, x, y + 3, MORT)
    for y in range(28):                                                    # soft orange glow from the fire
        for x in range(48):
            d = math.hypot(x + .5 - 24, (y + .5 - 15) / .85)
            k = max(0.0, 1 - d / 24) * .62
            k = round(k / .12) * .12 + (.06 if (x + y) % 2 else -.06) * (k > 0)
            if k > 0:
                s.p[y][x] = scenes.blend(s.p[y][x], '#e8803a', min(k, .7))
    s.rect(0, 28, 47, 35, '#4e3020')                                       # hearth stones
    s.rect(0, 28, 47, 28, '#6e4630')
    for y, off in ((31, 0), (34, 5)):
        s.rect(0, y, 47, y, '#3a2216')
        for x in range(off, 48, 10):
            s.rect(x, y - 2, x, y - 1, '#3a2216')
    scenes.shadow(s, 24, 33, 18, '#2e1a10')

    sp = Sprite()
    B, BH, BL = '#b8743a', '#dc9e5c', '#7a4622'
    sp.blob(["2.4,8 9.6,8 10,13.6 2.4,13.6"], B, BH, BL, both=True)                     # legs
    sp.blob([E(6.4, 13.4, 4.2, 2.4)], B, BH, BL, both=True)                            # feet
    am = sp.blob(["8,-4.6 12,-4.2 15.6,0.6 17.4,6 13.6,7.6 11,3 8.6,1.6"], B, BH, BL, both=True)  # arms
    am |= sp.blob([E(15.6, 8.8, 3.6, 3.2)], B, BH, BL, both=True)                      # big fists
    tm = sp.blob(["-9,-5.4 9,-5.4 10.6,3 9,9.6 -9,9.6 -10.6,3"], B, BH, BL, hd=2, ld=2)  # chunky torso
    hm = sp.blob([E(0, -10.6, 7.8, 6.8)], B, BH, BL, hd=2, ld=2)                       # head
    sp.erase([E(4.6, -17.6, 2.2, 2.2), E(7.6, -15.0, 2.2, 2.2)])                      # two bites out of the head
    for x, y in list(hm):                                                              # bitten edge shows the darker crumb
        if sp.img.p[y][x][3] and any(not sp.img.p[y + dy][x + dx][3] for dx, dy in ((1, 0), (-1, 0), (0, -1), (0, 1))
                                     if 0 <= x + dx < 48 and 0 <= y + dy < 36) and x >= 26 and y <= 5:
            sp.img.p[y][x] = hx('#e8b070')
    sp.outline(OUT)
    I = sp.img
    O = hx(OUT)
    for x, y in tm:                                                                    # seam where the arms meet the torso
        if (x, y) not in hm and I.p[y][x][3] and I.p[y][x] != O:
            if ((x - 1, y) in am and (x - 1, y) not in tm) or ((x + 1, y) in am and (x + 1, y) not in tm):
                I.p[y][x] = O
    ICE, ICEL = hx('#fff6ea'), hx('#e6d4c0')

    def both(x, y, c):
        I.put(x, y, c)
        I.put(47 - x, y, c)

    for x, y in ((35, 21), (36, 22), (37, 21), (38, 22), (39, 21), (40, 22)):          # icing cuffs at the wrists
        both(x, y, ICE)
    for x, y in ((33, 14), (34, 15), (35, 16), (36, 17), (37, 18)):                    # icing piped along the arms
        both(x, y, ICE if (x + y) % 2 else ICEL)
    for x in (37, 39, 41):                                                             # knuckle creases
        both(x, 27, O)
        both(x, 26, hx(BL))
    for x, y in ((26, 27), (27, 28), (28, 27), (29, 28), (30, 27), (31, 28), (32, 27)):  # icing at the ankles
        both(x, y, ICE)
    for x, y in ((18, 5), (19, 4), (20, 4), (21, 5)):                                  # icing brows
        both(x, y, ICE)
    for x, y in ((18, 2), (20, 1), (22, 1)):                                           # dashed icing along the crown
        I.put(x, y, ICE)
    I.rect(19, 6, 20, 8, hx('#2a140c'))                                                # eyes
    I.rect(27, 6, 28, 8, hx('#2a140c'))
    I.put(19, 6, ICE)
    I.put(27, 6, ICE)
    for x, y in ((19, 10), (20, 11), (21, 12), (22, 12), (23, 12), (24, 12), (25, 12), (26, 12), (27, 11), (28, 10)):
        I.put(x, y, ICE)                                                               # icing smile
    I.put(17, 10, hx('#e0806a'))                                                       # rosy cheeks
    I.put(30, 10, hx('#e0806a'))

    def gumdrop(y, c, ch, cl):
        I.rect(23, y, 24, y, hx(c))
        I.rect(22, y + 1, 25, y + 1, hx(c))
        I.rect(22, y + 2, 25, y + 2, hx(cl))
        I.put(23, y, hx(ch))
        I.put(22, y + 1, hx(ch))

    gumdrop(15, '#e0303a', '#ff9a9a', '#8e1622')
    gumdrop(19, '#3fbf4a', '#a8f49a', '#1f7a2a')
    gumdrop(23, '#e0303a', '#ff9a9a', '#8e1622')
    for a, b in (((30, 15), (28, 18)), ((28, 18), (30, 20)), ((28, 5), (27, 7))):      # cracks, one running from the bite
        I.line(a[0], a[1], b[0], b[1], hx(BL))
    for x, y in ((17, 19), (29, 24), (16, 14)):                                        # baked speckles
        I.put(x, y, hx(BL))
    sp.onto(s, 0, 0)
    for x, y in ((34, 4), (36, 7), (33, 9)):                                           # crumbs tumbling from the bite
        s.put(x, y, '#e8b070')
        s.put(x + 1, y, '#b8743a')
    for x, y in ((6, 6), (41, 11), (9, 15), (44, 18), (3, 22), (12, 2)):               # crumbs falling
        s.put(x, y, '#dc9e5c')
        s.put(x, y + 1, '#7a4622')
    for x, y in ((12, 32), (35, 33), (40, 30)):                                        # crumbs on the hearth
        s.put(x, y, '#b8743a')
    return s


def grove_treant():
    s = scenes.earth(5, light=(24, 16, 16, '#3f6a3c'))
    scenes.shadow(s, 23, 32, 17, '#2c1e15')
    sp = Sprite(48, 36, 0, 0, 1)
    B, BH, BL = '#7a5234', '#a67a50', '#4a2f1e'
    FB, FBH, FBL = '#5e3b24', '#7a4e2e', '#3a2418'
    V, VH, VL = '#4f9a44', '#86d066', '#2f6a30'
    sp.blob(["17,23 21.4,24 19,27.4 15.4,30.4 15.6,32 7.6,32 9.6,30 13.6,27"], FB, FBH, FBL)          # far root leg, pushing back
    sp.img.line(7, 31, 5, 32, hx(FB))                                                                # root toes
    sp.blob(["17,14 12,12 8,9.6 5.6,7 4.6,5 6.4,5 8,7.4 11,9 14.6,10.4 18,11.4"], FB, FBH, FBL)       # far branch arm
    sp.blob([E(4.4, 4.2, 3.6, 2.8)], V, VH, VL)                                                      # leafy tuft on the far hand
    sp.blob(["17,26 17.4,20 17,13 18.6,8 29,8 30.4,13 30.6,20 30,24.6 28,26.6 20,26.8"], B, BH, BL, hd=2, ld=2)  # trunk
    sp.blob(["23,23.4 29.4,23.4 33.6,24.6 36.2,26.4 35.6,29.4 38.6,30.6 39,32 31.4,32 32.4,29.4 31.4,27.8 27.6,27.2 24,27"],
            B, BH, BL)                                                                               # near root leg, knee forward
    sp.img.line(39, 31, 41, 32, hx(B))                                                               # root toes
    sp.blob([E(17, 21.6, 2.4, 1.2)], '#d98a4e', '#f6c880', '#9a5a2a')                                # shelf fungus
    sp.blob(["30,13 34,12 38,12.6 42,12 45,10 46.4,11 44,14 40,15.4 35,15.2 30.6,17"], B, BH, BL)     # near branch arm
    for a, b in (((45, 11), (47, 8)), ((45, 13), (47, 15)), ((43, 14), (44, 17))):                   # twig fingers
        sp.img.line(a[0], a[1], b[0], b[1], hx(B))
    clumps = [E(22, 5, 11, 5), E(12, 8, 5, 3.6), E(32, 7, 5, 3.6), E(16, 2.6, 5, 3), E(27, 2.6, 5, 3),
              E(21, 10, 6, 2.6), E(9, 11.4, 2.6, 2), E(33.4, 10, 3, 2.2)]
    cm = sp.blob(clumps, V, VH, VL, hd=2, ld=2)                                                      # crown of leaf clumps
    for c in clumps[1:]:                                                                             # shade under each clump
        m = sp.mask([c])
        for x, y in m:
            if (x, y + 1) not in m and (x, y + 1) in cm and sp.img.p[y][x] != hx(VH):
                sp.img.p[y][x] = hx(VL)
    for x, y in cm:                                                                                  # leaf texture
        if sp.img.p[y][x] == hx(V) and (x * 5 + y * 3) % 11 == 0:
            sp.img.p[y][x] = hx(VH)
    sp.blob(["35.4,10 41,10 40,12.4 36.4,12.4"], '#8f694d', '#b5895a', '#5e4228')                     # nest on the arm
    sp.blob([E(38.4, 9, 1.6, 1.1), E(39.4, 8, 1.0, 1.0)], '#4a7ad0', '#8ab4f0', '#2a4a90')            # little bird
    sp.outline(OUT)
    I = sp.img
    for x, y in ((37, 11), (39, 11), (36, 10)):                                                      # weave of the nest
        I.put(x, y, hx('#4a2f1e'))
    I.put(41, 7, hx('#ffd24a'))                                                                      # beak
    I.put(40, 7, hx('#12090c'))                                                                      # bird eye
    for x0 in (19, 21):                                                                              # bark grooves
        for y in range(13, 26):
            if (y + x0) % 5 and I.p[y][x0] in (hx(B), hx(BH)):
                I.put(x0, y, hx(BL))
    for x, y in ((33, 26), (34, 27)):                                                                # knee crease
        if I.p[y][x] == hx(B):
            I.put(x, y, hx(BL))
    for x in (23, 27):                                                                               # kind eyes
        I.rect(x, 15, x + 1, 16, hx('#12090c'))
        I.put(x, 15, hx('#fff2d8'))
        I.put(x, 14, hx(BL))
        I.put(x + 1, 13, hx(BL))
    I.put(29, 18, hx(BL))                                                                            # knot of a nose
    for x, y in ((23, 20), (24, 21), (25, 21), (26, 21), (27, 21), (28, 20)):                        # smile
        I.put(x, y, hx('#2a1812'))
    I.put(22, 19, hx('#c98a6a'))                                                                     # rosy cheeks
    I.put(29, 19, hx('#c98a6a'))
    for x, y in ((18, 14), (18, 16), (29, 23), (24, 25), (35, 28), (11, 30), (33, 14)):              # moss
        if I.p[y][x] != hx(OUT):
            I.put(x, y, hx('#5fae4c'))
    for x, y in ((18, 13), (25, 25), (34, 28)):
        if I.p[y][x] != hx(OUT):
            I.put(x, y, hx('#8fd870'))
    for x, y in ((14, 6), (26, 2), (32, 7), (20, 10), (9, 11)):                                      # white blossoms
        I.put(x, y, hx('#ffe07a'))
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            I.put(x + dx, y + dy, hx('#ffffff'))
    sp.onto(s)
    scenes.mushroom(s, 43, 28)
    scenes.mushroom(s, 1, 26)
    return s


def jade_qilin():
    s = scenes.earth(11)

    def bands(stops, y_end):
        for i, (y0, c) in enumerate(stops):
            y1 = stops[i + 1][0] - 1 if i + 1 < len(stops) else y_end
            for y in range(y0, y1 + 1):
                for x in range(48):
                    cc = c
                    if i + 1 < len(stops) and y == y1 and (x + y) % 2 == 0:
                        cc = stops[i + 1][1]
                    s.put(x, y, cc)
    bands([(0, '#f8ecc4'), (6, '#f3e2aa'), (12, '#ecd594'), (17, '#e2c682')], 22)              # pale gold sky
    scenes.halo(s, 10, 7, 5, '#fff6dc')
    scenes.cloud(s, 32, 4, 10, top='#fffaf0', under='#f0e0b8')
    for x in range(48):                                                                        # far hills
        h = int(4 + 2 * math.sin(x * .25) + 1.5 * math.sin(x * .11 + 1))
        s.rect(x, 21 - h, x, 22, '#b4c08c')
    for x in range(48):                                                                        # nearer hills
        h = int(3 + 2 * math.sin(x * .19 + 2) + math.sin(x * .4))
        s.rect(x, 25 - h, x, 26, '#8fa86c')
    bands([(27, '#7a9a5a'), (30, '#6a8a4c'), (33, '#5c7c42')], 35)
    for x, y in ((3, 29), (24, 34), (41, 34), (45, 29)):
        s.dots(((x, y), (x + 1, y - 1), (x + 2, y)), '#4c6c38')

    sp = Sprite(48, 36, 0, 0, 1)
    J, JH, JL = '#3fae7a', '#8ee0b0', '#1f6e4c'
    FJ, FJH, FJL = '#2a8460', '#4aa07a', '#16523a'
    G, GH, GL = '#e0a83a', '#ffe08a', '#a06a1e'
    L, LH, LL = '#8cc43a', '#c4ec6a', '#5a8a26'

    sp.blob(["17.6,20.6 20.6,20.6 20.4,25 21.4,30.4 18.6,30.4 18.2,25",
             "26.4,20.6 29.4,20.6 29,25 29.6,30.4 26.8,30.4 26.8,25"], FJ, FJH, FJL)                 # far legs
    tail = [(10, 18.4), (8, 17.6), (6.5, 16.2), (5.4, 14.4), (5, 12.5), (5.4, 10.5)]
    sp.blob([E(x, y, 1.3, 1.3) for x, y in tail], J, JH, JL)                                    # tail
    tuft = [(5, 8.4, 2.4), (7.6, 7.2, 1.8), (3, 10, 1.6)]
    sp.blob([E(x, y, r, r * .85) for x, y, r in tuft], G, GH, GL)                               # golden tuft

    def leaf(cx, cy, w=2.0, h=1.3):
        return f"{cx - w},{cy} {cx - w * .4},{cy - h} {cx + w},{cy - h * .4} {cx + w * .4},{cy + h}"
    sp.blob([leaf(2.6, 6.4), leaf(8.6, 4.8), leaf(4.8, 4.6, 1.6, 1.2)], L, LH, LL)              # leaves in the tuft
    sp.blob(["11,12.6 12.6,10.6 13.6,13", "15.6,11.6 17.2,9.6 18.2,12.6", "20.4,11.2 22,9.4 23,12.4",
             "25,11.4 26.8,9.8 27.6,12.8"], G, GH, GL)                                          # golden spines along the back
    sp.blob(["10,17.6 13,14.6 20,13.6 28,13.6 33,15 35,18.6 34,21.6 30,23.6 14,23.6 10,21.6"], J, JH, JL, hd=2, ld=2)
    sp.blob(["11,20 15.6,20.6 14.4,24.6 12.8,27.6 12.8,30.4 9.6,30.4 9.8,27.4 11.2,24.4",
             "29.6,20.6 33,20.6 33.4,24.4 35.8,27.6 35.8,30.4 33,30.4 32.8,28.4 30.6,24.6"], J, JH, JL)  # near legs, walking
    sp.blob(["29,16 31,11 35,8 39,10 38,15 35,19"], J, JH, JL)                                  # neck
    sp.blob(["36.6,6 33,3.6 34,6.4 30,6.2 32.2,8.6 28.4,9.6 31,11.4 27,13 30,14.6 27.4,16.6 31,17.4 30,19.6 "
             "33.4,17 35,12 37.6,8.6"], G, GH, GL)                                               # flowing flame mane
    sp.blob(["35,8 38,6 42,6.2 45,8.4 47.4,11 47.4,13.4 44.6,15 39.6,15 36,13"], J, JH, JL, hd=2)  # head
    sp.blob(["36.4,8 34.6,4.4 38.4,6.6"], J, JH, JL)                                            # ear
    sp.blob(["38.6,7 39.2,3.4 40.6,1 41.4,1.6 41,4 40.8,7"], G, GH, GL)                         # single horn
    sp.blob(["39,14 44.6,14.4 44,16 42.8,19 41.8,16.8 40.4,19.4 39.6,16.4"], G, GH, GL)         # pointed beard
    I = sp.img
    for gy in range(16, 22, 3):                                                                 # jade scales
        for gx in range(14 + (gy // 3 % 2) * 3, 33, 6):
            if all(I.p[y][x] == hx(J) for x, y in ((gx - 1, gy), (gx + 1, gy), (gx, gy + 1), (gx, gy - 1))):
                for x, y in ((gx - 1, gy), (gx + 1, gy), (gx, gy + 1)):
                    I.p[y][x] = hx(JL)
                I.p[gy - 1][gx] = hx(JH)
    sp.outline(OUT)
    for x, y in ((33, 5), (31, 8), (30, 11), (29, 14), (30, 17)):                               # curls in the mane
        I.put(x, y, hx(GL))
        I.put(x + 1, y, hx(GH))
    for x, y, r in tuft:
        I.put(int(x), int(y), hx(GL))
    for x, y in ((41, 16), (41, 17), (43, 16)):                                                 # strands of the beard
        I.put(x, y, hx(GL))
    for x, y in ((40, 5), (40, 3)):                                                             # ridges on the horn
        I.put(x, y, hx(GL))
    for x0, x1 in ((10, 12), (19, 21), (27, 29), (33, 35)):                                     # golden hooves
        I.rect(x0, 29, x1, 30, hx(G))
        I.rect(x0, 30, x1, 30, hx(GL))
        I.put(x0, 29, hx(GH))
    I.rect(41, 9, 42, 10, hx('#12090c'))                                                        # eye
    I.put(41, 9, hx('#fff2d8'))
    I.line(39, 8, 42, 7, hx(JL))                                                                # brow
    I.put(46, 11, hx('#12302a'))                                                                # nostril
    I.line(42, 13, 46, 13, hx(JL))                                                              # mouth
    I.put(45, 14, hx('#ffffff'))                                                                # fang
    sp.onto(s, 0, 0)

    cl = Sprite(48, 36, 0, 0, 1)                                                                # small clouds under the hooves
    puffs = []
    for cx in (15.5, 31.5):
        puffs += [E(cx, 33.6, 6.4, 1.5), E(cx - 3.4, 32.6, 2.2, 1.3), E(cx, 32.2, 2.6, 1.5), E(cx + 3.8, 32.8, 2.0, 1.2)]
    cl.blob(puffs, '#fff8ea', '#ffffff', '#dccfb0')
    cl.outline('#9a8460')
    for cx in (15, 31):                                                                         # swirls in the clouds
        cl.img.dots(((cx - 2, 33), (cx - 1, 34), (cx, 34), (cx + 1, 33)), hx('#d8c8a4'))
        cl.img.dots(((cx + 4, 34), (cx + 5, 33)), hx('#d8c8a4'))
    cl.onto(s)
    return s


def sand_basilisk():
    s = scenes.earth(11)
    s.bands([(0, '#eccf98'), (5, '#f3ddb0'), (11, '#f9ebcc'), (16, '#fcf3de')])     # hot pale sky
    scenes.halo(s, 10, 6, 5, '#fff9ea')                                              # the glaring sun
    for x in range(48):                                                              # far dunes
        h = int(3 + 2 * math.sin(x * .16 + 1) + 1.2 * math.sin(x * .41))
        s.rect(x, 20 - h, x, 22, '#e3c58e')
        s.put(x, 20 - h, '#efd6a2')
    for x in range(48):                                                              # near dunes
        h = int(1.5 + 1.5 * math.sin(x * .12 + 3))
        s.rect(x, 24 - h, x, 35, '#e9cf98')
        s.put(x, 24 - h, '#f3dcaa')
    for y in (27, 30, 33):                                                           # wind ripples in the sand
        for x in range(48):
            if (x + y * 3) % 9 < 5:
                s.put(x, y + (x // 6) % 2, '#d6b67c')
    scenes.shadow(s, 22, 31, 21, '#c49c62')

    sp = Sprite(48, 36, 0, 0, 1)
    S, SH, SL = '#c8923e', '#e8bc66', '#8a5a26'
    DK = '#6a4220'
    ST = '#5a3418'
    R, RH, RL = '#d0302a', '#f6764e', '#7a1418'
    for x in (15, 25, 34):                                                           # far legs, splayed
        sp.blob([f"{x},24 {x + 3.4},24 {x + 3.8},27 {x + 5.6},29 {x + 5.6},30.4 {x},30.4 {x + .2},28"], DK)
    tm = sp.blob(["11,19.6 6,21.4 3,24 1.2,27 0.4,29.6 1.8,30 3.4,28 6.4,26.4 11,26"], S, SH, SL)  # tapering tail
    bm = sp.blob(["6,23 10,20 18,18.2 27,18 33,19 37,21.6 37,25.4 32,27 12,27 7,26"], S, SH, SL, hd=2, ld=2)  # long low body
    nm = sp.blob(["31,20.6 33,15.6 36,11.6 40,10.4 41,14 38.6,17.6 37,23"], S, SH, SL)  # curved neck
    spikes = []
    for x in range(9, 34, 3):                                                        # ridge of spines along the back
        top = min((y for (xx, y) in bm | nm | tm if xx == x), default=None)
        if top is not None:
            spikes.append([(x - 1.3, top + 1.2), (x + .2, top - 1.8), (x + 1.4, top + 1.2)])
    sp.blob(spikes, DK, SL)
    sp.blob(["35.4,9.6 33.6,4.4 36.4,6.4 37.2,2.2 39,5.6 40.8,2.4 41.6,6.8"], R, RH, RL)  # crown crest sweeping back
    sp.blob(["40,11 47.6,10.6 46.6,16.4 40,14.8"], '#8e1622')                        # open mouth
    sp.blob(["35,12 36,8.4 39,6.4 43,6.6 46.6,8.6 47.8,10 47.6,11 41,11.6 38.6,13.6"], S, SH, SL)  # upper jaw, wedge head
    sp.blob(["38.6,13.6 41.4,13.4 46.4,15.6 46,17.2 41,17.2 37.6,16"], S, SH, SL)     # dropped lower jaw
    lm = set()
    for x in (10, 20, 29):                                                           # near legs, bent and splayed
        lm |= sp.blob([f"{x},22.6 {x + 4},22.6 {x + 4.4},26.6 {x + 6.8},28.6 {x + 7},30.8 {x + .4},30.8 {x - .4},27"], S, SH, SL)
    I = sp.img
    body = bm | nm
    for bx in (12, 17, 22, 27, 32):                                                 # dark saddles on the back
        for y in range(16, 22):
            for xx in ((bx, bx + 1) if y < 20 else (bx,)):
                if (xx, y) in body and (xx, y) not in lm and I.p[y][xx] in (hx(S), hx(SH)):
                    I.p[y][xx] = hx(ST)
    for bx in (3, 6, 9):                                                             # bands on the tail
        for y in range(19, 26):
            if (bx, y) in tm and I.p[y][bx] in (hx(S), hx(SH)):
                I.p[y][bx] = hx(ST)
    for y in range(20, 26, 2):                                                       # scale flecks
        for x in range(11 + y % 4, 36, 4):
            if (x, y) in bm and (x, y) not in lm and I.p[y][x] == hx(S):
                I.p[y][x] = hx(SH)
    sp.outline(OUT)
    O = hx(OUT)
    for x, y in lm:                                                                  # seams so the legs read
        if y >= 24:
            for dx in (-1, 1):
                q = (x + dx, y)
                if q not in lm and q in bm:
                    I.p[y][x + dx] = O
    I.rect(40, 8, 42, 9, hx('#2fd050'))                                              # piercing green eye
    I.rect(41, 8, 41, 9, hx('#0c1a0c'))
    I.put(40, 8, hx('#c8ffc8'))
    I.rect(39, 7, 42, 7, hx(SL))                                                     # heavy brow
    for x, y in ((42, 11), (44, 11), (46, 10), (43, 14), (45, 15)):                  # fangs
        I.put(x, y, hx('#fff7e6'))
    I.put(47, 9, hx('#3a2018'))                                                      # nostril
    for x in (13, 15, 23, 25, 32, 34):                                               # claws
        I.put(x, 30, hx('#fff7e6'))
    sp.onto(s, 0, 0)
    for x, y in ((44, 31), (2, 32), (39, 33)):                                       # little sand puffs
        s.dots(((x, y), (x + 1, y)), '#f6e4bc')
    return s


def spore_behemoth():
    s = scenes.earth(5, light=(22, 14, 15, '#3f6a3c'))
    scenes.shadow(s, 24, 32, 18, '#2c1e15')
    sp = Sprite(48, 36, 3, 5.1, .85)
    K, KH, KL = '#8a6a48', '#b08a60', '#5a4230'
    M, MH, ML = '#6fa03c', '#a6d462', '#3f6a2a'
    R, RH, RL = '#c9342a', '#ff6a50', '#7e1a1a'
    BR, BRH, BRL = '#8a5a32', '#b8824a', '#5a3820'
    ST, STH, STL = '#efe3cb', '#fffaf0', '#b8a888'
    DK = '#3e2c1e'

    def cap(cx, cy, rx, ry):
        return [(cx + rx * math.cos(math.radians(a)), cy - ry * math.sin(math.radians(a))) for a in range(0, 181, 15)] + \
               [(cx - rx * .8, cy + 1), (cx + rx * .8, cy + 1)]

    def d(x, y, c):
        sp.dot(x + .5, y + .5, c)

    sp.blob(["13,24 17,24 16.6,31 13.4,31", "28,24 32,24 31.6,31 28.4,31"], DK)                         # far legs
    sp.blob(["5,24 7,18 14,15 26,14 34,16 38,20 38,27 32,30 10,30 5,28"], K, KH, KL, hd=2, ld=2)       # body skin
    sp.blob(["3,24 4,18 8,12 15,8.6 23,8 30,9.6 35,13 37.6,18 38,22 33,23.6 20,24.4 8,24.4"], M, MH, ML, hd=2, ld=2)  # mossy dome
    sp.blob(["33,15 38,13 43,14 46.6,17.6 47.4,21 46,25 41,27 35,27 32,24"], K, KH, KL, hd=2, ld=2)    # wide toad head
    sp.blob([E(39.4, 13, 3.2, 2.6)], K, KH, KL)                                                        # eye bump
    sp.blob(["35,22.6 45.6,21.6 43,25.6 37,26.4 34.6,25"], '#c9a87a', '#e6c8a0', '#9a7a52')            # pale throat
    legs = ["8,24 15,24 15.4,31.6 7.4,31.6", "25,24 32,24 32.6,31.6 24.6,31.6"]
    lm = sp.blob(legs, K, KH, KL)                                                                      # stumpy near legs
    sp.blob(["19,3 22,3 22.6,10 18.4,10", "10,7.6 12.4,7.6 12.8,12.6 9.8,12.6", "29,6.4 31.2,6.4 31.4,11 28.8,11",
             "4.8,15 6.6,15 6.8,18 4.6,18"], ST, STH, STL)                                             # mushroom stems
    sp.blob([cap(20, 3.6, 6.4, 4.6), cap(30, 6.4, 4.4, 3.4), cap(5.6, 15, 2.4, 1.8)], R, RH, RL)      # red caps
    sp.blob([cap(11, 7.6, 4.0, 3.0)], BR, BRH, BRL)                                                    # brown cap
    sp.outline(OUT)
    I = sp.img
    O = hx(OUT)
    for x, y in lm:                                                                                    # soft seams so the legs read
        if y < 27:
            continue
        for dx in (-1, 1):
            q = x + dx
            if (q, y) not in lm and 0 <= q < 48 and I.p[y][q][3] and I.p[y][q] != O and I.p[y][q] != hx(DK):
                I.p[y][q] = hx(KL)
    for x, y in ((17, 1), (21, 0), (24, 2.6), (15, 3.2), (28, 4.5), (32, 5.8), (5, 14)):              # white spots on red caps
        sp.dot(x + .5, y + .5, '#fff3e2')
    for x, y in ((9.5, 6.5), (12.5, 5.5)):                                                             # flecks on the brown cap
        d(x, y, '#d8a868')
    for x, y in ((9, 24), (14, 25), (19, 24), (22, 25), (30, 24), (12, 24), (35, 23)):                # moss hanging over the rim
        d(x, y, ML)
    for x, y in ((8, 17), (15, 13), (25, 13), (32, 15), (17, 19), (26, 19), (11, 21), (34, 19), (21, 16)):  # moss texture
        d(x, y, MH)
    for x, y in ((10, 19), (17, 15), (28, 17), (22, 21), (6, 21), (30, 21)):
        d(x, y, ML)
    ex, ey = sp.px(39.5, 12.6)                                                                         # eye
    I.rect(ex - 1, ey, ex + 1, ey + 1, hx('#f2b632'))
    I.rect(ex, ey, ex + 1, ey + 1, hx('#12090c'))
    I.put(ex - 1, ey, hx('#fff2d8'))
    sp.line(34.5, 22, 46.5, 21, OUT)                                                                   # wide mouth
    d(34, 21, OUT)
    sp.line(37, 23.2, 44, 22.4, '#e6c8a0')                                                             # lip
    d(46, 17, '#2a1812')                                                                               # nostril
    for x, y in ((36, 18), (42, 16.6), (11, 27), (20, 28), (35, 25.6)):                               # warts
        d(x, y, KL)
    for x, y in ((37, 17), (41, 15.6), (17, 27)):
        d(x, y, KH)
    for x in (8, 11, 13.6, 25, 28, 30.6):                                                              # toes
        d(x, 31, '#e9dcc4')
    sp.onto(s, 0, 0)

    def free(x, y):
        return 0 <= x < 48 and 0 <= y < 36 and not I.p[y][x][3]

    for x, y in ((12, 3), (30, 1), (38, 5), (5, 9), (43, 9)):                                          # glowing spores
        if free(x, y):
            s.put(x, y, '#f4ffb0')
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            if free(x + dx, y + dy):
                s.put(x + dx, y + dy, '#8ac060')
    for x, y in ((18, 1), (24, 0), (27, 3), (9, 6), (34, 2), (45, 5), (3, 13), (21, 2)):
        if free(x, y):
            s.put(x, y, '#d8f890')
    return s


def clay_beaver():
    s = scenes.earth(2, light=(28, 14, 13, '#4f7a44'))
    for y in range(19, 28):                                                            # the river behind
        for x in range(48):
            s.put(x, y, '#3f6f78' if y > 20 or (x + y) % 2 else '#4f8590')
    for x, y in ((20, 22), (31, 24), (38, 21), (26, 26), (43, 25)):
        s.rect(x, y, x + 2, y, '#6aa0a8')
    dam = Sprite(48, 36, 0, 0, 1)                                                      # the dam: clay packed round a pile of sticks
    dam.blob(["0,28.5 0,16 4,14.6 9,15.6 13,18.6 15.6,23 16.6,28.5"], '#6a5442', '#86705a', '#4a3a2e', hd=1, ld=2)
    for x0, y0, x1, y1 in ((-1, 15, 12, 12), (0, 19, 16, 16), (-1, 23, 18, 20), (2, 27, 18, 25), (4, 13, 8, 24), (10, 15, 14, 27),
                           (1, 17, 3, 10), (6, 22, 13, 11)):
        dam.line(x0, y0, x1, y1, '#a07444')
        dam.line(x0, y0 + 1, x1, y1 + 1, '#5a3a22')
    dam.outline(OUT)
    for x, y in ((3, 21), (8, 18), (12, 24), (5, 26), (2, 18)):
        dam.img.put(x, y, hx('#86705a'))
    dam.onto(s)
    s.rect(0, 28, 47, 35, '#5a4230')                                                   # muddy bank
    for x in range(48):
        if (x * 3) % 5 < 3:
            s.put(x, 28, '#74563c')
    for x, y in ((35, 33), (41, 31), (6, 34), (13, 35)):
        s.rect(x, y, x + 3, y, '#3e2e22')
        s.put(x + 1, y - 1, '#7a5c40')
    for x, top in ((42, 15), (44, 11), (46, 16), (40, 19)):                            # reeds
        s.rect(x, top, x, 29, '#4f8a3a')
        s.put(x + 1, top + 6, '#6fae4a')
        s.rect(x, top - 2, x, top + 1, '#6b4a2c')
    scenes.shadow(s, 22, 32, 15, '#2c1e15')

    sp = Sprite(48, 36, 0, 0, 1)
    B, BH, BL = '#8a5634', '#b07a4a', '#5a3420'
    C, CH, CL = '#b08458', '#cfa676', '#86603c'
    T_, TH, TL = '#4a3a3a', '#6a5656', '#2e2224'
    W, WL = '#c8a26a', '#7a5a34'
    MUD = '#4a3424'
    sp.blob(["1,30 5,28 12,28 18,29.4 18,32 12,33.2 5,33.2 1,32"], T_, TH, TL)                     # flat tail on the ground
    sp.blob(["13.6,31 13,25 14,19 17,14 22,11.4 27,11 31,13.6 33,18.6 33,24 31.6,29 27,31.4 17,31.4"], B, BH, BL, hd=2, ld=2)  # body
    sp.blob(["29,15 31.6,17 33,21 32.6,26 30.6,29.6 29,27 29.6,22"], '#9a6a42', '#b8885a', BL)       # paler front
    sp.blob([E(21, 25.4, 6.4, 4.8)], B, BH, BL, hd=2)                                              # haunch
    sp.blob(["17,29.6 28,29.6 31,31 31,32.8 17,32.8"], '#4a3424', '#6a4a30', '#2a1a12')            # big hind foot, muddy
    sp.blob(["23.6,9.6 25.6,6 30,4 35,4 38.6,6 41.6,8.6 43,11 42.4,13.4 39,14.6 34,15.6 29,15.2 25.6,13.4"], B, BH, BL, hd=2)  # head
    sp.blob([E(27.6, 5, 1.8, 1.6)], B, BH, BL)                                                     # ear
    sp.blob(["37.6,10.4 41.6,9 43.4,11.4 42.6,13.6 38.6,14"], C, CH, CL)                           # muzzle
    sp.outline(OUT)
    sp.img.rect(40, 14, 41, 15, hx('#f07a1a'))                                                     # orange teeth
    sp.img.put(40, 14, hx('#ffb45a'))
    sp.img.put(40, 15, hx('#ffb45a'))
    sp.img.rect(35, 8, 36, 9, hx('#12090c'))                                                       # eye
    sp.img.put(35, 8, hx('#fff2d8'))
    sp.img.rect(42, 10, 43, 10, hx('#2a1812'))                                                     # nose
    sp.img.put(39, 12, hx(CL))
    for x in range(3, 18, 3):                                                                      # cross-hatched tail
        for y in (29, 31):
            sp.img.put(x + (y % 2) + (1 if y == 31 else 0), y, hx(TL))
    for x, y in ((27, 12), (28, 12)):                                                              # line of the cheek
        sp.img.put(x, y, hx(BL))
    for x, y in ((18, 17), (16, 21), (21, 15), (24, 18), (19, 21), (25, 14)):                     # fur strokes
        sp.img.put(x, y, hx(BL))
        sp.img.put(x + 1, y - 1, hx(BH))
    for x, y in ((18, 29), (23, 30), (26, 29), (17, 27)):                                          # mud splashed on its legs
        sp.img.put(x, y, hx(MUD))
    sp.onto(s)
    st = Sprite(48, 36, 0, 0, 1)                                                                   # a peeled stick held across its chest
    st.blob(["20,20.4 20.6,18.6 47.6,15 48,17"], '#e2cc94', '#f6e6bc', '#a8905e')
    st.outline(OUT)
    for x, y in ((24, 19), (25, 19), (44, 16), (45, 16)):                                          # bits of bark left on it
        st.img.put(x, y, hx('#7a5232'))
    st.onto(s)
    ar = Sprite(48, 36, 0, 0, 1)                                                                   # short arms, muddy paws gripping it
    ar.blob(["28,14.6 32,14.6 35.4,16.6 35,19.6 31.6,19.6 28.6,17.6"], B, BH, BL)
    ar.blob([E(35.4, 17.8, 1.9, 2.0), E(39.6, 17.2, 1.7, 1.8)], MUD, '#6a4a30', '#2a1a12')
    ar.outline(OUT)
    ar.img.line(30, 18, 33, 19, hx(BL))
    ar.img.put(36, 19, hx('#2a1a12'))
    ar.img.put(40, 18, hx('#2a1a12'))
    ar.img.put(35, 17, hx('#6a4a30'))
    ar.img.put(39, 16, hx('#6a4a30'))
    ar.onto(s)
    return s


def opal_anteater():
    s = scenes.earth(3)
    s.bands([(0, '#e6c890'), (6, '#ecd4a0'), (12, '#f2e0b4'), (18, '#f6eac6')])        # pale hazy sky
    for x in range(48):                                                                # far low hills
        h = int(1.5 + 1.2 * math.sin(x * .25 + 1) + .8 * math.sin(x * .11))
        s.rect(x, 21 - max(0, h), x, 22, '#cdb486')
    s.rect(37, 10, 45, 10, '#b8a272')                                                  # a far acacia
    s.rect(36, 11, 46, 11, '#a8925e')
    s.rect(38, 12, 44, 12, '#a8925e')
    s.line(41, 13, 40, 20, '#a8925e')
    s.line(42, 13, 43, 15, '#a8925e')
    for y in range(22, 36):                                                            # dry grassland
        for x in range(48):
            c = '#c4a45e' if y < 26 else '#b0904e' if y < 31 else '#987a40'
            if y in (25, 30) and (x + y) % 2 == 0:
                c = '#b0904e' if y == 25 else '#987a40'
            s.put(x, y, c)
    for x in range(0, 48, 3):                                                          # grass strokes
        y = 23 + (x * 7) % 12
        s.put(x, y, '#e0c47a')
        s.put(x + 1, y - 1, '#e0c47a')
        s.put(x + 1, y + 1, '#7e6434')
    scenes.shadow(s, 24, 32, 20, '#7e6434')

    sp = Sprite(48, 36, 0, 0, 1)
    G, GH, GL = '#8a7a68', '#ab9c88', '#5a4c40'
    FAR = '#4a4036'
    Wt, WtH, WtL = '#e8e2d4', '#ffffff', '#b8b0a0'
    K = '#1e1a1c'
    O, OH, OL = '#c4cedc', '#e4eaf4', '#8e94b0'                                        # opal: milky base
    sp.blob(["17.6,23 20.6,23 21.4,32.6 19,32.6", "25.4,23 28,23 26.6,32.6 24.4,32.6"], FAR)                         # far legs
    tail = sp.blob(["13.6,15 10,12 6,10.4 2.4,10.6 0,12.6 -0.6,16 -0.6,22 0.6,26.6 2,24.6 3,28.4 4.6,25.4 6,29 7.4,25.6 9,28.6 10,25 11.6,26.6 12.4,22.6 14,20"],
                   O, OH, OL, hd=1, ld=2)                                                                       # the great brush of a tail
    body = sp.blob(["10.6,18 13,14.6 18,12.6 24,12.4 29,13.4 33,15.6 35.4,19 34.6,23.4 30,25 27,25.8 24.6,25 22,26 19.6,25 17,25.8 14,24.8 11,23"], G, GH, GL, hd=2, ld=2)  # body
    sp.blob(["11.6,16.4 13,14.4 18,12.4 24,12.2 28,13 31,14.6 26,15.4 20,17 14,18.6"], O, OH, OL)                         # opal back
    sp.blob(["34.6,16.6 26,13.2 22,12.6 23.4,14.4 30,17.6 34,21"], Wt, WtH, WtL)                               # white edge of the stripe
    sp.blob(["35.4,20 34,23.6 30,21.4 24.6,17 20,14.6 22,14.2 26,15.4 31,18"], K)                              # black shoulder stripe
    sp.blob(["32,16.4 35.6,16.4 38.6,18.6 41.6,21.6 44.6,24.8 47,27.2 46.6,28.8 45,28.8 42,26.6 38.6,24.6 35,23.6 33.6,21"],
            G, GH, GL, hd=1)                                                                                    # long tube of a snout, pointing down
    sp.blob(["35.6,17.4 36.4,15.2 37.6,17.6"], G, GH, GL)                                                     # small ear
    sp.blob(["11.6,20 17.6,20 17.4,26 16.4,30.6 17.8,32.6 12,32.6 12.6,28"], G, GH, GL)                                                  # near hind leg
    sp.blob(["27.6,21.6 32.4,21.6 32.6,27 32.8,29.4 35,30.4 35,32.6 28.4,32.6 28.4,29"], Wt, WtH, WtL)               # near front leg, pale, walking on its knuckles
    sp.outline(OUT)
    p = sp.img
    play = {0: '#eeb0d2', 1: '#eeb0d2', 3: '#9ce6c4', 4: '#9ce6c4', 6: '#9cc8f2', 7: '#9cc8f2', 9: '#c8b0ee'}
    for y in range(36):                                                                                        # the opal's play of colour, in flecks of fur
        for x in range(48):
            if p.p[y][x] in (hx(O), hx(OH)):
                c = play.get((x * 37 + (y // 2) * 53 + (x * y) % 5) % 11)
                if c:
                    p.p[y][x] = hx(c)
    for y in range(21, 30):                                                                                    # the tail's underside, in shade
        for x in range(0, 16):
            c = p.p[y][x]
            if c[3] and c != hx(OUT) and (x, y) in tail and (y > 23 or (x + y) % 2):
                p.p[y][x] = tuple(round(c[i] * .72 + (90, 92, 130)[i] * .28) for i in range(3)) + (255,)
    for x in range(1, 13, 2):                                                                                  # long hairs hanging from it
        for y in range(23 + x % 3, 28):
            if (x, y) in tail and (x, y + 1) in tail:
                p.p[y][x] = hx(OL)
    for x, y in ((6, 13), (3, 19), (10, 16), (17, 14), (23, 13), (7, 22), (1, 15)):
        p.put(x, y, hx('#ffffff'))
    p.rect(28, 28, 32, 28, hx(K))                                                                              # black wrist band
    for x in (31, 33):                                                                                         # the big curled claws
        p.put(x, 31, hx(WtL))
    p.put(16, 31, hx(GL))
    p.line(37, 23, 44, 27, hx(GL))                                                                             # underside of the snout
    p.put(38, 19, hx('#12090c'))                                                                               # tiny eye
    p.put(46, 28, hx('#1a1010'))                                                                               # nose tip
    for x, y in ((14, 19), (20, 20), (25, 22), (16, 23)):                                                     # coarse fur
        p.put(x, y, hx(GL))
    sp.onto(s)
    return s


def geode_golem():
    s = scenes.earth(11)
    s.bands([(0, '#8a5e44'), (6, '#a8744e'), (12, '#c08a5c'), (18, '#d4a272')])        # dusty sky
    for x, y in ((14, 3), (34, 2), (22, 16), (6, 14), (44, 15), (40, 6)):
        s.put(x, y, '#e8c494')
    scenes.halo(s, 19, 5, 11, '#c89082')                                               # the crystals light the dust
    scenes.halo(s, 19, 5, 6, '#d8a49a')
    for x in range(48):                                                                # far mesa
        h = int(3 + 1.5 * math.sin(x * .3) + math.sin(x * .11 + 1))
        s.rect(x, 22 - h, x, 27, '#9a6a48')
        s.put(x, 22 - h, '#b07c54')
    w = Sprite(48, 36, 0, 0, 1)                                                        # canyon walls
    m = w.blob(["0,0 6,0 8,6 6,12 8,18 6,24 8,28.5 0,28.5", "48,0 44,0 42,5 45,10 43,16 46,22 44,28.5 48,28.5"],
               '#5e3c2a', '#7a5038', '#432a1e', hd=2, ld=2)
    for x, y in m:
        if y % 5 == 0 and (x + y) % 3 and w.img.p[y][x] == hx('#5e3c2a'):
            w.img.p[y][x] = hx('#4a2e20')
    w.onto(s)
    s.rect(0, 28, 47, 35, '#5a3c28')                                                   # canyon floor
    for x in range(48):
        if (x * 3) % 5 < 3:
            s.put(x, 28, '#74503a')
    for x, y in ((3, 31), (11, 35), (41, 34), (44, 31), (2, 34)):
        s.dots(((x, y), (x + 1, y)), '#7a5a40')
        s.put(x, y + 1, '#3e2818')
    scenes.shadow(s, 23, 34, 20, '#3a2618')

    S, SH, SL = '#9a96a2', '#c4c0cc', '#605a6c'
    F, FH, FL = '#6a6672', '#837e8c', '#45414e'
    N, NH, NL = '#a8a4b0', '#d2cfd8', '#686274'
    MOSS, MOSSH = '#5fae4c', '#8fd870'

    def part(shapes, c, hi, lo, hd=1, ld=1, dy=2):
        sp = Sprite(48, 36, 0, dy, 1)
        m = sp.blob(shapes, c, hi, lo, hd=hd, ld=ld)
        sp.outline(OUT)
        return sp, m

    def crack(sp, pts, c=SL):
        for a, b in zip(pts, pts[1:]):
            sp.img.line(a[0], a[1], b[0], b[1], hx(c))

    leg_far, _ = part(["8,21 13.6,21 12,27 10,33.4 3.6,33.4 4.6,30 7.6,27.6"], F, FH, FL, dy=0)                     # far leg, pushing off behind
    torso, _ = part(["8,19 8,13 11,8.6 16,6 23,5.4 29,6.6 33,9.6 34.6,14 33,19 30.6,22 28,23.4 25,22.6 22,23.8 18.6,23 14,23.6 10.6,22"], S, SH, SL, hd=2, ld=2)  # the boulder of a body
    crack(torso, ((18, 16), (20, 19), (24, 20), (27, 24)))                            # seams between the boulders
    crack(torso, ((10, 19), (13, 18), (16, 20)))
    crack(torso, ((20, 19), (19, 24)))
    for x, y in ((14, 16), (22, 15), (11, 21), (25, 22)):
        torso.img.put(x, y, hx(SH))
    P1, P1H, P1L = '#8a46d0', '#c08af4', '#4e2480'
    P2, P2H, P2L = '#e070b8', '#ffb4e0', '#9a3a7a'
    crys = []
    for bx, by, ln, wd, deg, (c, hi, lo) in ((12, 15.4, 6.4, 1.6, 168, (P2, P2H, P2L)), (27.6, 9, 6, 1.7, 58, (P2, P2H, P2L)),
                                             (13.6, 12.8, 9, 2.1, 142, (P1, P1H, P1L)), (24.4, 8.2, 8.6, 2.1, 76, (P1, P1H, P1L)),
                                             (16.6, 10.4, 10.4, 2.4, 118, (P2, P2H, P2L)), (20.6, 9, 10.4, 2.5, 96, (P1, P1H, P1L))):
        cr = Sprite(48, 36, 0, 2, 1)                                                   # crystals bursting out of the back, each its own prism
        cr.blob([_turn(f"0,-{wd} {ln - wd * 1.3},-{wd} {ln},0 {ln - wd * 1.3},{wd} 0,{wd}", deg, bx, by)], c, hi, lo)
        cs, sn = math.cos(math.radians(deg)), math.sin(math.radians(deg))
        cr.line(bx - sn * .6, by - cs * .6, bx + (ln - wd * 1.3) * cs - sn * .6, by - (ln - wd * 1.3) * sn - cs * .6, hi)   # the lit facet
        cr.outline(OUT)
        cr.dot(bx + (ln - 1.4) * cs, by - (ln - 1.4) * sn, '#ffffff')
        crys.append(cr)
    rind = Sprite(48, 36, 0, 2, 1)                                                     # the lip of the split, pale as a geode's rind
    rind.blob(["9.6,17.6 11,14.6 14,12.4 17,10.6 21,9.4 25,9 29,9.2 31.6,10.6 29,11.6 25,11 21,11.4 17,12.8 13.6,15 11,18.6"],
              '#dcd0ea', '#f6f0fc', '#a090b6')
    rind.outline(OUT)
    hip, _ = part([E(15.6, 21.6, 5.4, 3.6)], S, SH, SL)                                                        # hip
    leg_near, _ = part(["14.6,22 21,21.6 22.6,26.6 24.6,30 25.4,33.4 16.6,33.4 17.4,29 15.4,26"], S, SH, SL, dy=0)   # near leg, stepping forward
    up, _ = part(["27.6,14.6 33,14 35.4,20.6 33.6,22.6 29.4,21.6"], N, NH, NL)                                 # upper arm
    sh, _ = part([E(30.4, 11.6, 4.8, 4.2)], N, NH, NL, hd=2)                                                   # the shoulder boulder           # near shoulder and upper arm
    fore, _ = part(["31.4,20 36.4,19.4 39.6,25 38.2,27.6 33.4,27.6 31.4,24"], N, NH, NL, dy=1)                # forearm, hanging forward
    fist, _ = part(["32.6,26 40.6,25.4 43.6,28 43.6,32 41.6,33.4 33.6,33.4 32.4,30"], N, NH, NL, hd=2, dy=0)   # the heavy fist, knuckles on the ground
    head, _ = part(["34.6,8 38.6,5.6 42.6,6 45,8.6 45,12.6 43,15 38.6,15.4 35.6,13.4"], S, SH, SL)            # small head, thrust forward
    for layer in [leg_far, torso] + crys + [rind, hip, leg_near, up, fore, fist, sh, head]:
        layer.onto(s)
    s.line(37, 10, 44, 10, SL)                                                                                # heavy brow
    s.rect(41, 11, 43, 12, '#ffb43a')                                                                         # glowing amber eye
    s.put(42, 11, '#fff0b0')
    s.put(44, 12, '#ffd070')
    s.put(40, 12, '#c87a2a')
    s.line(39, 15, 43, 15, SL)                                                                                # mouth crack
    s.put(38, 16, SL)
    for x, y in ((29, 10), (30, 10), (28, 11)):                                                               # light on the shoulder
        s.put(x, y, NH)
    for x in (36, 39):                                                                                        # fingers
        s.line(x, 28, x, 32, NL)
    s.line(33, 29, 35, 29, NL)
    for x, y, c in ((17, 33, MOSS), (18, 33, MOSSH), (20, 33, MOSS), (21, 33, MOSS), (23, 33, MOSSH), (24, 33, MOSS), (19, 32, MOSS),
                    (22, 32, MOSS), (4, 33, MOSS), (5, 33, MOSSH), (7, 33, MOSS), (8, 33, MOSS), (6, 32, MOSS), (9, 32, MOSSH)):
        s.put(x, y, c)                                                                                        # moss on its feet
    return s


def sequoia_moose():
    s = scenes.earth(5)
    s.bands([(0, '#46584a'), (8, '#526650'), (16, '#5e7456'), (22, '#6a7e5c')])      # misty forest air
    for x0, w_, c, cl, cd in ((2, 3, '#6a4a40', '#7a5a4c', '#5a3c34'), (13, 2, '#6a4a40', '#7a5a4c', '#5a3c34'),
                              (30, 3, '#6a4a40', '#7a5a4c', '#5a3c34'), (37, 2, '#6a4a40', '#7a5a4c', '#5a3c34'),
                              (-2, 7, '#8a4632', '#a85e42', '#62301f'), (20, 6, '#8a4632', '#a85e42', '#62301f'),
                              (41, 8, '#8a4632', '#a85e42', '#62301f')):
        s.rect(x0, 0, x0 + w_ - 1, 28, c)                                              # tall red trunks
        s.rect(x0, 0, x0, 28, cl)
        for gx in range(x0 + 2, x0 + w_ - 1, 2):
            for y in range(0, 28):
                if (y + gx * 3) % 7 < 5:
                    s.put(gx, y, cd)
        if w_ > 4:
            s.rect(x0 - 1, 25, x0 + w_, 28, c)                                         # flared base
            s.put(x0 - 1, 25, cl)
    s.rect(0, 28, 47, 35, '#3e3024')                                                   # forest floor
    for x in range(48):
        if (x * 3) % 5 < 3:
            s.put(x, 28, '#56442e')
    for x, y in ((3, 31), (12, 34), (40, 32), (45, 35), (24, 35)):
        s.dots(((x, y), (x + 1, y - 1), (x + 2, y)), '#4f7a3a')                        # ferns
    scenes.shadow(s, 22, 34, 14, '#2a2018')

    sp = Sprite(48, 36, 4, 5, .85)                                                     # drawn a little smaller, so the antlers fit
    F, FH, FL = '#4a3022', '#6a4632', '#2e1c14'
    N, NH, NL = '#3a2418', '#5a3a28', '#22140c'
    L, LH, LL = '#7a6c5c', '#9a8a76', '#4e4238'
    FAR = '#2a1c14'
    A, AH, AL = '#b8946a', '#e0c08e', '#74563a'
    B, BH, BL = '#9c7e5a', '#c0a07a', '#5e4630'
    V, VH, VL = '#4f9a44', '#86d066', '#2f6a30'
    sp.blob(["14.6,22 17,22 16.6,33.6 14.8,33.6", "30.4,21 32.6,21 32.2,33.6 30.6,33.6"], FAR)                  # far legs
    sp.blob(["8,16.4 6.4,17.4 6.2,19.8 7.6,19.4"], F, FH, FL)                                                     # tail
    sp.blob(["7,19 8.4,16 12,15 17,14 21,11.4 25,9.6 29,10.4 32.6,14 33.6,19 32,23 28,24.4 14,24.4 9,23.6 7,21.6"],
            F, FH, FL, hd=2, ld=2)                                                                                # body, high at the shoulder
    sp.blob(["9.4,24 13.2,24 11.6,28 12.4,33.6 10,33.6 9.4,28", "26.6,23.6 29.6,23.6 29.4,26 29.4,33.6 27.2,33.6 27,26"],
            L, LH, LL)                                                                                            # near legs, long and pale
    sp.blob([E(11.4, 20.4, 4.4, 4.6), "25.6,18 30.4,18 30,24.4 26.6,24.4"], F, FH, FL, hd=2)                     # thigh and upper foreleg
    sp.blob(["27,12 31,9.6 34.6,8 37.4,9 38,13 36,17 33,19"], N, NH, NL)                                          # neck
    sp.blob(["35,9.6 37.6,7.6 41,8 44,9.6 46.4,11.6 47.6,13.6 47.4,16 46,17 43.6,16.6 40.6,15.6 37.6,14.4 35.6,12.6"],
            N, NH, NL, hd=2)                                                                                      # long head, held high
    sp.blob(["43.6,11 46.6,12 47.8,14 47.4,16.2 46,17 43.4,16.4"], '#5e4232', '#7e5e48', '#3a281c')               # the big overhanging muzzle
    sp.blob(["36,14.6 38,15 37.8,19 36.8,21.4 36,19"], N, NH, NL)                                                 # the bell under the throat
    sp.blob(["36.4,9 33.6,7 33,8.4 35,10"], N, NH, NL)                                                            # ear
    sp.blob(["41,8.8 42.4,6 43.8,3.4 44.6,-1 46.4,2 48,-2.4 49.4,1.2 51,-1 51.4,2.6 49.6,5.4 46,7.6 42,9.4"], B, BH, BL)  # far antler palm, reaching forward
    sp.blob(["38.6,8.6 37,9 33,8.6 28.6,7.6 25,5.6 22.6,2.6 21,-1.6 24.4,1.4 25.4,-3.2 27.8,1.2 29.4,-3.8 31.4,1.2 33.4,-3.6 "
             "34.8,1.6 37,-2.8 38,3 39.4,7.4"], A, AH, AL)                                              # near antler palm, sweeping back
    sp.outline(OUT)
    p = sp.img

    def put(ux, uy, c):
        x, y = sp.px(ux, uy)
        p.put(x, y, hx(c))

    for ux, uy in ((25, 4), (27, 5), (29, 4.4), (31, 5.6), (33, 4.6), (35, 6), (37, 5), (24, 2.4), (45, 4), (47, 3), (49, 2.4), (46, 5.6)):
        put(ux, uy, V)                                                                                           # moss on the palms
    for ux, uy in ((27.4, 4), (33.4, 4), (47.4, 2), (30, 6.6)):
        put(ux, uy, VH)
    for ux, uy in ((26.6, 6.4), (34, 7.4), (44.4, 6.4)):
        put(ux, uy, VL)
    for ux, uy in ((25.6, -1.4), (29.6, -2), (33.6, -1.8), (37.2, -1), (44.8, 0.4), (48.2, -0.6)):
        put(ux, uy, AH if ux < 40 else BH)                                                                      # the tines, lit
    ex, ey = sp.px(40.4, 10.4)                                                                                   # eye
    p.rect(ex, ey, ex + 1, ey + 1, hx('#12090c'))
    p.put(ex, ey, hx('#fff2d8'))
    put(46.4, 14.4, '#100808')                                                                                   # nostril
    for ux in (44, 45.2, 46.4):
        put(ux, 16.4, '#3a281c')                                                                                 # mouth
    for ux, uy in ((14, 17), (18, 15), (22, 13), (17, 20), (21, 18), (26, 15), (12, 18), (29, 17)):            # shaggy fur
        put(ux, uy, FL)
    for ux, uy in ((29, 11), (31, 10), (33, 9)):                                                                 # the dark mane
        put(ux, uy, NL)
    for ux0 in (10, 27.4):                                                                                       # hooves
        x, y = sp.px(ux0, 33.2)
        p.rect(x, y, x + 1, y, hx('#1e1410'))
    for ux0 in (15, 30.8):
        x, y = sp.px(ux0, 33.2)
        p.put(x, y, hx('#1e1410'))
    sp.onto(s)
    for ux, uy, c in ((21, -2.6, '#6fc85a'), (20, -1.4, '#3f8a3a'), (25.4, -4.4, '#6fc85a'), (26.6, -4, '#3f8a3a'),
                      (29.4, -5, '#6fc85a'), (33.4, -4.8, '#6fc85a'), (32.2, -4.6, '#3f8a3a'), (37, -4, '#6fc85a'), (38.2, -3.8, '#3f8a3a'),
                      (44.6, -2.2, '#6fc85a'), (45.8, -2, '#3f8a3a'), (48, -3.6, '#6fc85a'),
                      (51.2, -2.2, '#6fc85a'), (52, -1, '#3f8a3a')):                                              # leaves sprouting from the tines
        x, y = sp.px(ux, uy)
        s.put(x, y, c)
    return s


CARDS = {'moss_bear': moss_bear, 'wild_boar': wild_boar, 'stag_beetle': stag_beetle, 'burrow_mole': burrow_mole,
         'badger': badger, 'hedgehog': hedgehog, 'armadillo': armadillo, 'rock_goat': rock_goat, 'timber_wolf': timber_wolf,
         'bramble_stag': bramble_stag, 'mammoth': mammoth,
         'thorn_porcupine': thorn_porcupine,
         'mud_hippo': mud_hippo,
         'granite_rhino': granite_rhino,
         'jade_mantis': jade_mantis,
         'oak_gorilla': oak_gorilla,
         'geode_tortoise': geode_tortoise,
         'bloom_chameleon': bloom_chameleon,
         'crystal_pangolin': crystal_pangolin,
         'dust_meerkat': dust_meerkat,
         'leaf_ladybug': leaf_ladybug,
         'ginger_golem': ginger_golem,
         'grove_treant': grove_treant,
         'jade_qilin': jade_qilin,
         'sand_basilisk': sand_basilisk,
         'spore_behemoth': spore_behemoth,
         'clay_beaver': clay_beaver,
         'opal_anteater': opal_anteater,
         'geode_golem': geode_golem,
         'sequoia_moose': sequoia_moose}
