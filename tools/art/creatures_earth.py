"""Earth creatures: Wild Boar, Stag Beetle, Burrow Mole, Badger, Hedgehog."""
import scenes
from px import hx
from sprite import E, Sprite

OUT = '#1a1020'


def _pts(s):
    return [tuple(float(v) for v in q.split(',')) for q in s.split()]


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


CARDS = {'moss_bear': moss_bear, 'wild_boar': wild_boar, 'stag_beetle': stag_beetle, 'burrow_mole': burrow_mole,
         'badger': badger, 'hedgehog': hedgehog}
