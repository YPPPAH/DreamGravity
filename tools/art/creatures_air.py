"""Air creatures: Gale Hawk, Storm Owl, Dragonfly, Dusk Bat, Cloud Swift."""
import scenes
from px import hx
from sprite import E, Sprite

OUT = '#1a1020'


def _pts(s):
    return [tuple(float(v) for v in q.split(',')) for q in s.split()]


def _recolour(sp, shapes, frm, to, both=False):
    frm = [hx(c) for c in (frm if isinstance(frm, (list, tuple)) else [frm])]
    for x, y in sp.mask(shapes, both):
        if sp.img.p[y][x] in frm:
            sp.img.p[y][x] = hx(to)


# ------------------------------------------------------------------ Gale Hawk
def gale_hawk():
    s = scenes.air(0)
    sp = Sprite()
    BR, BRH, BRL = '#7b5337', '#a87c55', '#4d3122'
    CR, CRH, CRL = '#f1e3c5', '#fffaf0', '#cbb58d'
    wing = "3,-3 8,-10 15,-15 21,-16.8 23.6,-14 22.6,-8 20,-2 16,3 10,6 4,5"
    sp.blob(["-2.6,9 2.6,9 5.4,17 -5.4,17"], CR, CRH, CRL)                                             # tail fan
    sp.blob([wing], CR, CRH, CRL, hd=1, ld=1, both=True)                                               # wings, pale underneath
    _recolour(sp, ["3,-3 8,-10 15,-15 21,-16.8 22,-14.6 16,-12.6 10,-7.6 5,-1"], [CR, CRH, CRL], BR, both=True)   # brown leading edge
    _recolour(sp, ["19,-16 23.8,-15 23,-8 20.6,-3 19,-5 21,-10"], [CR, CRH, CRL], BRL, both=True)      # dark wing tips
    for x0, y0, x1, y1 in ((8, -4, 6, 5), (11, -6, 10, 5), (14, -8, 14, 3), (17, -9, 18, 0)):          # bars on the flight feathers
        m = sp.mask([wing], both=True)
        for t in range(0, 20):
            x = x0 + (x1 - x0) * t / 19
            y = y0 + (y1 - y0) * t / 19
            for sx in (1, -1):
                px_, py_ = sp.px(sx * x, y)
                if sx < 0:
                    px_ -= 1
                if (px_, py_) in m and sp.img.p[py_][px_] in (hx(CR), hx(CRH), hx(CRL)):
                    sp.img.p[py_][px_] = hx(BRH)
    sp.blob([E(0, 4, 5.2, 8)], CR, CRH, CRL, hd=2)                                                     # body
    for x, y in ((-3, 1), (-1, 2), (1, 1), (3, 2), (-2, 5), (0, 6), (2, 5), (-3, 8), (-1, 9), (1, 8), (3, 9)):
        sp.dot(x, y, BR)                                                                               # streaked chest
    sp.blob([E(0, -6.2, 4.2, 3.9)], BR, BRH, BRL)                                                      # head
    _recolour(sp, [E(0, -3.6, 3.4, 2.4)], [BR, BRH, BRL], CR)                                          # pale throat
    sp.blob(["-3.6,10.6 -1,10.6 -1,13 -3.6,13"], '#f2c230', both=True)                                 # feet
    sp.outline(OUT)
    sp.dots(((-3, -7), (-2, -7), (1, -7), (2, -7)), '#ffd83a')                                         # fierce eyes
    sp.dots(((-2, -7), (1, -7)), '#12090c')
    sp.dots(((-4, -8), (-3, -8), (2, -8), (3, -8)), BRL)
    sp.dots(((-1, -5.4), (0, -5.4)), '#f2c230')                                                        # hooked beak
    sp.dots(((-1, -4.4), (0, -4.4), (-1, -3.4)), '#2a1c18')
    sp.dots(((-4, 13), (-2, 13), (1, 13), (3, 13)), '#2a1c18')                                         # talons
    for x in range(-5, 5):                                                                             # dark band near the tail tip
        sp.dot(x + .5, 14.5, BRL)
    sp.dots(((-2.5, 15.5), (.5, 15.5), (-2.5, 13.5), (.5, 13.5)), CRL)
    sp.onto(s, 0, 0)
    for x0, y0, n in ((2, 20, 6), (40, 22, 6), (4, 25, 4), (41, 27, 4)):                               # wind streaks
        s.rect(x0, y0, x0 + n, y0, '#ffffff')
    return s


# ------------------------------------------------------------------ Storm Owl
def owl_sprite(w=48, h=36, ox=24, oy=18, s=.165):
    sp = Sprite(w, h, ox, oy, s)
    sp.poly("-88,76 88,74 90,86 -86,88", '#5a3a22')
    sp.poly("0,-62 16,-70 40,-92 46,-60 58,-36 60,-6 66,30 52,62 30,74 0,78", '#5f86c9', both=True)
    sp.poly("0,-62 16,-70 40,-92 46,-60 0,-42", '#2f4f8f', both=True)
    sp.poly("0,-6 60,-6 38,10 0,24", '#dfe9fb', both=True)
    sp.poly("0,24 38,10 34,50 0,56", '#c5d5f2', both=True)
    sp.poly("0,56 34,50 52,62 30,74 0,78", '#9fb7e4', both=True)
    sp.poly("60,-6 66,30 52,62 34,50 38,10", '#3b62a8', both=True)
    for sx in (-1, 1):
        sp.disc(sx * 24, -30, 20, '#f2f6ff')
        sp.disc(sx * 24, -30, 12.5, '#ffd24a')
        sp.disc(sx * 24, -30, 6.5, '#131a2e')
    sp.poly("0,-20 8,-10 0,6 -8,-10", '#f5a623')
    sp.poly("6,12 -9,38 1,38 -6,60 11,31 1,31", '#ffe14a')
    sp.outline('#0f1428')
    return sp


def storm_owl():
    s = scenes.air(1, 'storm')
    s.disc(40.5, 8.5, 5, hx('#f2f6ff'))                                                               # crescent moon
    s.disc(42.5, 7.5, 4.3, hx('#10163a'))
    s.rect(0, 31, 47, 32, '#5a3a22')                                                                  # the branch
    s.rect(0, 33, 47, 33, '#3c2616')
    for x, y in ((3, 29), (4, 30), (2, 30), (44, 29), (45, 30), (43, 30)):
        s.put(x, y, '#2f8a4a')
    s.rect(0, 34, 47, 35, '#1c2a60')
    owl_sprite().onto(s)
    return s


# ------------------------------------------------------------------ Dragonfly
def dragonfly():
    s = scenes.air(2, clouds=False)
    scenes.cloud(s, 8, 5, 10)
    scenes.cloud(s, 41, 26, 10)
    wings = Sprite()
    shapes = ["2,-7 9,-12 20,-13.6 23.6,-11.6 22,-8.6 9,-5.6 2,-4.6", "2,-3 9,-2.6 21,.4 23,3.4 20,5.4 8,2.6 2,-1"]
    m = wings.mask(shapes, both=True)
    for x, y in m:                                                                                     # see-through wings: every other pixel
        if (x + y) % 2 == 0:
            wings.img.p[y][x] = hx('#e9fbff')
    for x0, y0, x1, y1 in ((3, -6, 21, -12), (3, -2, 21, 2.6)):                                        # the strong front vein of each wing
        wings.line(x0, y0, x1, y1, '#ffffff', both=True)
    for x, y in m:                                                                                     # a firm rim
        if any((x + dx, y + dy) not in m for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))):
            wings.img.p[y][x] = hx('#4f7fb5')
    wings.dots(((19, -12.4), (20, -12.4), (19, 2.4), (20, 2.4)), '#2f4f8a', both=True)                 # dark wing marks
    wings.onto(s, 0, 1)
    sp = Sprite()
    B, BH, BL = '#2f57cf', '#6fa0ff', '#1b2f86'
    for i in range(8):                                                                                 # long segmented tail
        y = 0 + i * 1.9
        w = 1.6 if i < 5 else 1.1
        sp.blob([[(-w, y), (w, y), (w, y + 1.9), (-w, y + 1.9)]], '#4f97ff' if i % 2 == 0 else B)
    sp.blob([E(0, -4.4, 3.5, 4.2)], B, BH, BL)                                                         # thorax
    sp.blob([E(-2.3, -10.2, 2.6, 2.4), E(2.3, -10.2, 2.6, 2.4)], '#34c79a', '#9af0cf', '#1c7e68')      # big eyes
    sp.outline(OUT)
    sp.dots(((-2, -6), (-1, -6), (0, -6), (1, -6), (-2, -3), (-1, -3), (0, -3), (1, -3)), '#ffe14a')   # yellow stripes
    sp.dots(((-4, -11.4), (1, -11.4)), '#ffffff')
    sp.dots(((-1, -8.4), (0, -8.4)), '#12090c')
    sp.onto(s, 0, 1)
    return s


# ------------------------------------------------------------------- Dusk Bat
def dusk_bat():
    s = scenes.air(3, 'dusk')
    s.disc(38.5, 6.5, 5.2, hx('#fff0c4'))                                                              # the rising moon
    for x, y in ((37, 5), (40, 8), (36, 8)):
        s.put(x, y, '#e8d39a')
    sp = Sprite()
    M, MH, ML = '#5a3a70', '#83589f', '#34204a'
    F, FH, FL = '#6d4a5a', '#9b6f84', '#432b39'
    wing = "3,-4 9,-11 19.6,-13.6 23.6,-10 22.6,-3 20,3 17,-1 14,5 11,0 8,7 4,3"
    sp.blob([wing], M, MH, ML, hd=1, ld=1, both=True)                                                  # wing membranes
    for x1, y1 in ((20, 3), (14, 5), (8, 7), (23, -9)):                                                # finger bones
        sp.line(9, -11, x1, y1, '#b98fd0', both=True)
    sp.line(3, -4, 9, -11, '#b98fd0', both=True)
    sp.blob(["1,-8 3.6,-14.6 5.6,-8"], F, FH, FL, both=True)                                           # ears
    sp.blob([E(0, 2, 4.2, 6.4)], F, FH, FL, hd=2)                                                      # furry body
    sp.blob([E(0, -6, 3.9, 3.5)], F, FH, FL)                                                           # head
    sp.blob(["-2.6,8 -.6,8 -1,11 -3,11"], FL, both=True)                                               # feet
    sp.outline(OUT)
    sp.dots(((2, -12.6), (2, -11.6), (3, -10.6)), '#f2a7b8', both=True)                                # inside of the ears
    sp.dots(((-3, -7), (-2, -7), (1, -7), (2, -7)), '#ffd83a')                                         # eyes
    sp.dots(((-2, -7), (1, -7)), '#12090c')
    sp.dots(((-1, -5), (0, -5)), '#2a1820')                                                            # nose
    sp.dots(((-2, -3.6), (1, -3.6)), '#ffffff')                                                        # little fangs
    sp.onto(s, 0, 1)
    return s


# ---------------------------------------------------------------- Cloud Swift
def cloud_swift():
    s = scenes.air(4)
    scenes.cloud(s, 9, 29, 12)
    scenes.cloud(s, 39, 30, 11)
    for x0, y0, n in ((3, 20, 7), (38, 21, 7), (6, 24, 4), (38, 25, 4)):                              # slipstream
        s.rect(x0, y0, x0 + n, y0, '#ffffff')
    sp = Sprite()
    K, KH, KL = '#4b4a5c', '#7d7c92', '#2c2b38'
    sp.blob(["2,-4 8,-9 16,-10.6 22,-8 23.8,-2 21.6,-3.6 15,-6 8,-4 3,1"], K, KH, KL, hd=1, ld=1, both=True)   # sickle wings
    sp.blob(["0,7 -1.2,7 -4.6,15.6 -1.6,12"], K, KH, KL, both=True)                                    # forked tail
    sp.blob([E(0, 1, 3.4, 8)], K, KH, KL, hd=2)                                                        # body
    sp.blob([E(0, -7.6, 3.0, 2.9)], K, KH, KL)                                                         # head
    sp.blob([E(0, -4.6, 2.2, 1.5)], '#f3f1ea', '#ffffff', '#c8c4ba')                                   # pale throat
    sp.outline(OUT)
    sp.dots(((-2, -8.6), (1, -8.6)), '#12090c')                                                        # eyes
    sp.dots(((-3, -8.6), (2, -8.6)), '#ffffff')
    sp.dots(((-1, -11), (0, -11)), '#2a1c18')                                                          # beak
    sp.dots(((-1, -1), (0, 0), (-1, 2), (0, 3)), KH)                                                   # breast feathers
    sp.onto(s, 0, 0)
    for sx in (1, -1):                                                                                 # wisps of cloud torn off by its wingtips
        for dx, dy in ((20, 0), (21, 1), (22, 2), (19, 2), (21, 3), (18, 4), (20, 5), (22, 5), (17, 0), (16, 2)):
            s.put(24 + sx * dx - (1 if sx < 0 else 0), 18 + dy, '#ffffff')
    return s



# -------------------------------------------------------------- Thunder Eagle
def thunder_eagle():
    s = scenes.air(5, 'storm')
    sp = Sprite()
    D, DH, DL = '#3c3654', '#655e86', '#221e34'
    sp.blob(["2,-3 8,-9.6 16,-13.6 23.4,-12 22.6,-7 23.6,-4 20.6,-2.6 20.4,1 17,0.6 16,4 12.6,2.6 10.6,6 7.6,4 4,7"], D, DH, DL, hd=2, both=True)  # wings
    sp.blob(["-4,7 -5.6,14.6 -2.6,13 0,15.6 2.6,13 5.6,14.6 4,7"], D, DH, DL)                          # tail
    sp.blob([E(0, 3, 5.2, 7)], D, DH, DL, hd=2)                                                        # body
    sp.blob([E(0, -5.6, 4.2, 4)], '#f4f4fa', '#ffffff', '#c6c8dc')                                     # white head
    sp.blob(["-1.6,-4.6 1.6,-4.6 0.6,-0.6 -0.6,-0.6"], '#ffc93c', '#ffe58a', '#d0902a')                # beak
    sp.blob(["1.6,9.4 4.4,9.4 4.6,12 1.4,12"], '#ffc93c', '#ffe58a', '#d0902a', both=True)             # talons
    sp.outline(OUT)
    sp.dots(((-2.5, -6), (1.5, -6)), '#1a1020')                                                        # eyes
    sp.dots(((-3.5, -7), (-2.5, -7), (1.5, -7), (2.5, -7)), '#8a8ca6')                                 # stern brow
    for x in (9, 12, 15, 18):                                                                          # feather lines
        sp.line(x, -6, x + 1.4, -1, DL, both=True)
    sp.dots(((7, -7), (11, -10), (16, -11.6), (20, -10)), '#8f88b4', both=True)
    sp.onto(s, 0, 1)
    for x0, y0 in ((6, 23), (38, 22)):                                                                 # lightning
        for (ax, ay), (bx, by) in (((3, 0), (0, 5)), ((0, 5), (3, 5)), ((3, 5), (1, 11))):
            s.line(x0 + ax, y0 + ay, x0 + bx, y0 + by, '#ffe85a')
        s.put(x0 + 2, y0 + 1, '#ffffff')
    return s


CARDS = {'thunder_eagle': thunder_eagle, 'gale_hawk': gale_hawk, 'storm_owl': storm_owl, 'dragonfly': dragonfly,
         'dusk_bat': dusk_bat, 'cloud_swift': cloud_swift}
