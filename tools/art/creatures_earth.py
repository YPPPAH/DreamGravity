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


CARDS = {'moss_bear': moss_bear, 'wild_boar': wild_boar, 'stag_beetle': stag_beetle, 'burrow_mole': burrow_mole,
         'badger': badger, 'hedgehog': hedgehog, 'armadillo': armadillo, 'rock_goat': rock_goat, 'timber_wolf': timber_wolf,
         'bramble_stag': bramble_stag, 'mammoth': mammoth}
