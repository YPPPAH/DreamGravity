"""Air creatures: Gale Hawk, Storm Owl, Dragonfly, Dusk Bat, Cloud Swift, Thunder Eagle,
Sky Squirrel, Swallowtail, Mist Crane, Storm Raven, Tempest Condor."""
import math

import scenes
from px import blend, hx
from sprite import E, Sprite

OUT = '#1a1020'


def _pts(s):
    return [tuple(float(v) for v in q.split(',')) for q in s.split()]


def _recolour(sp, shapes, frm, to, both=False):
    frm = [hx(c) for c in (frm if isinstance(frm, (list, tuple)) else [frm])]
    for x, y in sp.mask(shapes, both):
        if sp.img.p[y][x] in frm:
            sp.img.p[y][x] = hx(to)


def _paint(s, shapes, c):
    """Scenery painted straight on the backdrop: no sprite is pasted, so it stays out of the silhouette."""
    for x, y in Sprite(48, 36, 0, 0, 1).mask(shapes):
        s.put(x, y, c)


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


# --------------------------------------------------------------- Sky Squirrel
def sky_squirrel():
    s = scenes.air(6, clouds=False)
    for cx, top in ((2, 20), (8, 25), (45, 19), (39, 25)):                                             # pine tops far below
        for d in range(36 - top):
            hw = d // 3 + d % 3
            s.rect(cx - hw, top + d, cx + hw, top + d, '#2c6a50')
            s.put(cx - hw, top + d, '#4c9068')
    sp = Sprite()
    F, FH, FL = '#8b7565', '#b39a84', '#5b4940'
    M, MH, ML = '#c9b199', '#e2cdb4', '#a08973'
    C, CH, CL = '#f4e6c6', '#fffaf0', '#cdb68c'
    PK = '#f2aca0'
    flap = "0,-8 6,-8.6 12,-10.6 16.6,-12.6 18.4,-11.4 17.6,-8.6 14.6,-4.4 13.6,-0.6 14.4,3.4 16.6,6.6 17,8.6 15,9.4 9.6,7.4 4,7 0,7.6"
    sp.blob(["-2.4,6.6 2.4,6.6 4.4,9.6 5,12.6 4.4,15 2.4,16 -0.4,15.4 -2.6,12.6 -3.4,9.6"], F, FH, FL)  # bushy tail
    m = sp.blob([flap], M, MH, ML, both=True)                                                          # stretched skin flaps
    for x, y in m:                                                                                     # their furry rim
        if any(not sp.img.p[y + dy][x + dx][3] for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))):
            sp.img.p[y][x] = hx(F)
    sp.blob(["2,-8.6 6,-10 12,-11.6 17,-13 18.6,-11 16.6,-10.6 12,-9 6,-6.6 2,-5.6"], F, FH, FL, both=True)   # arms
    sp.blob(["2,3.6 8,4.6 15.6,7 17.6,8.6 16.6,10 12,8.8 7,8 2,8"], F, FH, FL, both=True)              # legs
    sp.blob(["17,-13.4 19.4,-13.6 19.6,-11 17.6,-10.6"], PK, both=True)                                # front paws
    sp.blob(["16.6,7.6 19,8 19,10.4 16.6,10.4"], PK, both=True)                                        # hind paws
    sp.blob([E(0, 0, 6, 8.6)], F, FH, FL)                                                              # body
    sp.blob([E(0, 0.6, 4, 6.6)], C, CH, CL)                                                            # cream belly
    sp.blob([E(5, -13.6, 2.2, 2.4)], F, FH, FL, both=True)                                             # ears
    sp.blob([E(0, -9.4, 6.4, 5.2)], F, FH, FL)                                                         # head
    sp.blob([E(0, -6.4, 4.4, 2.6)], C, CH, CL)                                                         # cream muzzle
    sp.outline(OUT)
    for x0 in (-5, 2):                                                                                 # big dark eyes
        for dx in range(3):
            for dy in range(3):
                sp.dot(x0 + dx, -11 + dy, '#12090c')
        sp.dot(x0, -11, '#ffffff')
    sp.dots(((-1, -8), (0, -8)), '#d8777a')                                                            # nose
    sp.dot(5, -14, PK, both=True)                                                                      # inside of the ears
    sp.dots(((0, 9), (1, 11), (0, 12), (1, 14)), FH)                                                   # fluff of the tail
    sp.onto(s, 0, 0)
    return s


# ---------------------------------------------------------------- Swallowtail
def swallowtail():
    import math
    s = scenes.air(7, clouds=False)
    for x in range(48):                                                                                # a cliff top in flower
        top = 30 + round(1.3 * math.sin(x * .28 + 1.2))
        s.rect(x, top, x, 35, '#4f9a44')
        s.put(x, top, '#86d066')
    for x, y, c in ((3, 27, '#ff9ab0'), (9, 29, '#ffffff'), (21, 30, '#c9a2f5'), (28, 29, '#ff9ab0'), (38, 28, '#ffffff'), (44, 27, '#c9a2f5')):
        s.rect(x, y + 1, x, y + 3, '#2f6a30')
        s.dots(((x - 1, y), (x + 1, y), (x, y - 1), (x, y + 1)), c)
        s.put(x, y, '#ffe07a')
    sp = Sprite(48, 36, 24, 14)
    Y, YH, YL = '#ffd83a', '#fff3a0', '#e3a51f'
    K = '#241a2c'
    fore = "0.6,-5 4,-8 9,-10.6 14.6,-12 19,-12.4 20.6,-11 20,-7.6 18,-3.6 15.6,-0.6 9,0.6 0.6,0.6"
    hind = "0.6,-1.4 12.6,-1 15,1.6 15,5 13.6,7 11.8,8.4 11.6,12.2 9.4,12.2 9.2,8.6 7.4,9.2 5,9 2.6,7.4 0.6,4"
    sp.blob([hind], K, both=True)                                                                      # hindwings with their tails
    sp.blob(["2.6,-0.6 11,-0.4 12.6,1.6 12.4,4 11,5.6 8,6.6 5,6.4 3,5 2.6,2"], Y, YH, YL, both=True)
    sp.blob([fore], K, both=True)                                                                      # forewings
    sp.blob(["3,-5.6 6,-8 10,-10 14.6,-11 17.4,-11 18,-9.6 17,-6 15,-2.6 13.6,-1 9,-0.4 3,-0.4"], Y, YH, YL, both=True)
    for x0, y0, x1, y1 in ((3, -3, 18, -9.6), (3, -2.4, 16.6, -5), (3, -1.6, 14.6, -2)):               # black veins
        sp.line(x0, y0, x1, y1, K, both=True)
    for x0, y0, x1, y1 in ((3, 1, 12, 2.6), (3, 2, 10, 5.6)):
        sp.line(x0, y0, x1, y1, K, both=True)
    sp.blob([E(0, 3, 1.4, 5), E(0, -3, 1.9, 3), E(0, -6.6, 1.5, 1.4)], '#3a2e2a', '#6a5a48', '#1f1616')  # body
    sp.outline(OUT)
    sp.dots(((18.6, -9), (18.2, -7), (17.4, -5), (16.4, -3), (15, -1.6)), Y, both=True)                # yellow spots in the dark edge
    sp.dots(((13.4, 2), (13.4, 4.4), (12, 6.4), (9.6, 7.6), (6.6, 8)), '#4f97ff', both=True)           # blue spots
    sp.dots(((3.6, 7), (4.6, 7)), '#e0402a', both=True)                                                # red spot by the tail
    sp.line(0.6, -8, 3.6, -11.6, OUT, both=True)                                                       # antennae
    sp.dot(4, -12, OUT, both=True)
    sp.onto(s, 0, 0)
    return s


# ----------------------------------------------------------------- Mist Crane
def mist_crane():
    s = scenes.air(30, 'dusk')
    for row in s.p:                                                                                    # dawn seen through the mist, the stars gone
        for x, c in enumerate(row):
            star = c == hx('#f1e6ff')
            row[x] = row[x - 1] if star and x else blend(row[1] if star else c, '#b4c0d4', .6)
    MI, ML = '#e9e4ec', '#d2c9d8'
    s.glow(5.5, 7.5, [(4.4, '#f8eed9')])                                                               # a pale sun
    for x0, y, n in ((28, 5, 13), (0, 16, 8), (33, 21, 13), (0, 26, 9)):                               # drifting mist
        s.rect(x0, y, x0 + n, y, ML)
        scenes.dith(s, x0 + 2, y + 1, x0 + n - 3, y + 1, ML)
    for cx, cy, r, c in ((7, 35, 9, ML), (22, 36, 10, ML), (36, 35, 9, ML), (46, 36, 7, ML), (9, 36, 8, MI), (25, 37, 10, MI), (40, 36.6, 9, MI)):
        s.disc(cx, cy, r, c, ry=r * .42)
    sp = Sprite(48, 36, 0, 0, 1)
    W_, WH, WL = '#f2f1f7', '#ffffff', '#bfc3d8'
    K, KH, KL = '#2a2632', '#4d485c', '#17141c'
    up = "27,16.6 26.2,11.6 24.4,7.4 22.4,4.4 20.6,2.2 18.4,2.2 18.2,3.6 16.2,3.4 16,5 14,4.8 13.8,6.4 11.8,6.2 11.6,8 9.8,8 10.6,10 12.6,12 14.6,13.6 17.6,16 19.6,17.2"
    down = "27.6,19.4 27,24 25,28.6 23,31.4 21.6,33.6 19.4,33.6 19.2,32.2 17.2,32.4 17,30.8 15,31 14.8,29.4 12.8,29.6 12.6,27.8 10.8,27.8 11.6,26 13.4,24 15.4,22.4 17.4,21 19,20"
    sp.blob([up], W_, WH, WL)                                                                          # far wing
    for frm, to in ((W_, K), (WH, KH), (WL, KL)):                                                      # its black tip
        _recolour(sp, ["8,0 26,0 26,5.4 23.6,6.6 12,12.2 8,12.2"], frm, to)
    quills = ["18,3.6 19,3.6 21.5,8 20.5,8", "16,5 17,5 19.5,9.4 18.5,9.4", "13.8,6.4 14.8,6.4 17.3,10.8 16.3,10.8", "11.6,8 12.6,8 15,12 14,12",
              "20.6,11 20.6,12 13.7,15.4 13.7,14.4", "19,15.4 27,15 27,16 19,16.4"]
    _recolour(sp, quills, W_, WL)                                                                      # feather lines
    _recolour(sp, quills, K, KH)
    sp.blob(["15.6,17.6 12,18.4 11.6,20 15,21.6"], W_, WH, WL)                                         # tail
    sp.blob(["14,20 16,18 21,16.6 26,16.2 29.6,16.6 30.8,18 29,20.4 22,22.2 17,22.2"], W_, WH, WL, hd=2)  # body
    sp.blob(["27,16.4 29.6,16.6 38,12.2 38.8,14.2 30.4,18.6 27,19"], W_, WH, WL)                       # neck
    sp.blob([E(39.4, 12.6, 2.1, 1.9)], W_, WH, WL)                                                     # head
    sp.blob(["41,11.4 47.4,12.6 41,14.4"], '#d9c37a', '#f0e0a0', '#a8904a')                            # beak
    _recolour(sp, ["33,16 38.4,13.2 38.8,14.4 33.4,17.2"], [W_, WH, WL], K)                            # black throat
    sp.blob([down], W_, WH, WL)                                                                        # near wing
    for frm, to in ((W_, K), (WH, KH), (WL, KL)):
        _recolour(sp, ["8,36 27,36 27,30.4 24.6,29.4 12.6,24 8,24"], frm, to)
    quills = ["19,32.4 20,32.4 22.4,28 21.4,28", "16.8,31 17.8,31 20.2,26.6 19.2,26.6", "14.6,29.6 15.6,29.6 18,25.2 17,25.2", "12.4,27.8 13.4,27.8 15.8,23.6 14.8,23.6",
              "21.4,24 21.4,25 14.2,21.8 14.2,20.8", "19,20.4 27.6,19.6 27.6,20.6 19,21.4"]
    _recolour(sp, quills, [W_, WH], WL)
    _recolour(sp, quills, K, KH)
    sp.outline(OUT)
    sp.img.rect(38, 10, 40, 10, hx('#e0342a'))                                                         # red crown
    sp.img.put(39, 12, hx('#12090c'))                                                                  # eye
    sp.img.line(14, 21, 4, 24, hx(K))                                                                  # long legs trailing behind
    sp.img.line(14, 22, 6, 24, hx(K))
    sp.onto(s, -1, 0)
    return s


# ---------------------------------------------------------------- Storm Raven
def storm_raven():
    s = scenes.air(9, 'storm')
    for cx, cy, r, c in ((30, 16, 13, '#3c4a86'), (44, 20, 9, '#3c4a86'), (14, 21, 11, '#3c4a86'),
                         (29, 13.6, 11, '#5a6aa8'), (43, 18, 7, '#5a6aa8'), (13, 19, 8, '#5a6aa8'),
                         (31, 11, 8, '#7d8cc6'), (40, 14.6, 5, '#7d8cc6')):
        s.disc(cx, cy, r, c, ry=r * .6)                                                                # thunderheads, lit from inside
    for (ax, ay), (bx, by) in (((41, 17), (38, 23)), ((38, 23), (41, 23)), ((41, 23), (39, 31))):      # lightning
        s.line(ax, ay, bx, by, '#ffe85a')
    _paint(s, ["13,36 16.6,31.6 21,30.6 32,30.6 35.6,32 38.6,36"], '#2a2f55')                          # the crag it stands on
    _paint(s, ["13,36 16.6,31.6 21,30.6 32,30.6 33,31.6 22,31.6 18.6,33 16,36"], '#434a7a')
    sp = Sprite(48, 36, 0, 0, 1)
    R, RH, RL, RG = '#282540', '#403e80', '#17141f', '#6466c0'
    sp.blob(["17,24.6 13,25.6 8,29.6 6.2,32 7.6,33.4 11.6,32.6 16,30 19.6,27"], R, RH, RL)             # wedge tail
    sp.blob(["29,12 33.4,13.6 35.4,17.6 34.4,22 31,25.6 25.6,27.6 20,27 16,25 15,22.6 17.6,19 22,15.6 26,13"], R, RH, RL)   # body
    sp.blob(["24.6,26.6 28.6,26.6 28,30 25.6,30", "28.6,26 31.4,25 31,29.6 29.4,29.6"], R, RH, RL)     # legs
    sp.blob(["31,12.6 35.6,13.6 36.6,15.6 34.6,15.2 34.6,17.4 32.6,16.4 32,18.6 30.4,16"], R, RH, RL)  # shaggy throat
    sp.blob([E(33, 9.6, 4.4, 4.2)], R, RH, RL)                                                         # head
    sp.blob(["36.6,7.6 40.6,7.8 43.4,9.4 44.8,11.6 43.4,12 40.6,12.8 36.8,13"], '#33303f', '#6a6786', '#16131c')   # heavy beak
    wing = "28.6,13.6 31.6,16.6 31,20 26.6,23.4 19,26.6 12.6,29.6 9,29.6 10.6,27.4 14.6,24.6 18,21 22.6,16.6"
    sp.blob([wing], R, RH, RL)                                                                         # folded wing
    quills = ["25,17.4 25,18.4 11.6,28.6 11.6,27.6", "27.6,19.4 27.6,20.4 14,29.6 14,28.6"]
    _recolour(sp, quills, [R, RH], RL)                                                                 # its long feathers
    _recolour(sp, ["25,16.4 25,17.4 11.6,27.6 11.6,26.6", "27.6,18.4 27.6,19.4 14,28.6 14,27.6"], R, RH)
    sp.outline(OUT)
    sp.img.put(34, 9, hx('#f4f1ff'))                                                                   # eye
    for x, y in ((31, 6), (32, 6), (27, 15), (28, 15), (23, 18), (19, 22)):                            # blue-purple sheen
        sp.img.put(x, y, hx(RG))
    sp.img.rect(38, 11, 43, 11, hx(OUT))                                                               # mouth line
    for x0 in (24, 28):                                                                                # toes
        sp.img.rect(x0, 30, x0 + 3, 30, hx('#55516a'))
    sp.onto(s, 0, 0)
    return s


# ------------------------------------------------------------- Tempest Condor
def tempest_condor():
    s = scenes.air(clouds=False)
    bank = [(x, y, c) for y, row in enumerate(s.p) for x, c in enumerate(row) if c in (hx('#eef6ff'), hx('#c5daf2'))]   # the cloud bank along the bottom
    s.bands([(0, '#8297ba'), (7, '#91a5c3'), (14, '#a2b3cb'), (21, '#b4c2d3'), (28, '#c9d1dc')])       # daylight under a pale storm sky
    G0, G1, G2, G3 = '#66718b', '#8791a8', '#aab2c4', '#c6cdd9'
    for cx, cy, r, c in ((4, 4, 9, G0), (13, 3, 7, G0), (3, 2.4, 8, G1), (12, 1.4, 6, G1), (2, .6, 6, G2), (11, -.4, 4, G2)):
        s.disc(cx, cy, r, c, ry=r * .5)                                                                # heavy cloud
    _paint(s, ["32.44,36 43,23 44,23 48,27.44 48,36"], '#6f7a96')                                      # a mountain peak far below
    _paint(s, ["43.6,23 44,23 48,27.44 48,36 45.64,36 45.4,34 46.6,31 44.6,28.6 45.2,26.4"], '#56607c')   # its shaded face
    _paint(s, ["43,23 44,23 47.6,27.2 46.4,27.6 45.6,26.6 44.6,28.4 43.4,27 42.4,28.8 41.4,27.2 40.4,28 39.9,27.1"], '#f2f5fa')   # its snow cap
    _paint(s, ["43.6,23 44,23 47.6,27.2 46.4,27.6 45.6,26.6 45.2,26.4"], G3)
    for cx, cy, r, c in ((46, 33.8, 6, G2), (45, 33, 4, G3)):                                          # cloud round its foot
        s.disc(cx, cy, r, c, ry=r * .4)
    for x, y, c in bank:                                                                               # the cloud bank lies in front of it
        s.put(x, y, blend(c, '#c9ccd4', .45))
    for x0, y0, n in ((26, 1, 8), (29, 3, 4), (1, 8, 5), (4, 10, 3)):                                  # wind streaks
        s.rect(x0, y0, x0 + n, y0, '#eef1f6')
    sp = Sprite(48, 36, 0, 0, 1)
    K, KH, KL = '#2a2830', '#4e4a56', '#17151c'
    W_, WH, WL = '#f4f3f0', '#ffffff', '#c9c7cf'
    wing = "2.4,-6 6,-6.8 11,-7 14.4,-6.6 16,-6 19.6,-10 22.2,-7.6 23.6,-4.2 24,-.6 23.4,3 21.8,5.8 19.6,7.6 16.4,5.6 12,5.2 8,4.8 4,4.4 2.4,4"

    def at(pts, f=1, k=1):                              # seen from above, banking: u runs along a wing (f: which one, k: its size), v towards the head
        return [(25.9 + (.951 * f * u + .278 * v) * k, 15 + (-.309 * f * u + .856 * v) * k) for u, v in _pts(pts)]

    sp.blob([at("-2.2,-5 2.2,-5 3.6,-8.8 -3.6,-8.8")], K, KH, KL)                                      # short tail, half hidden behind the body
    for q in ("-1,-6.6 -1.6,-8.6", "1,-6.6 1.6,-8.6"):                                                 # two feather lines on it
        (x0, y0), (x1, y1) = at(q)
        sp.line(x0, y0, x1, y1, KH)
    for f, k in ((1, .89), (-1, 1.02)):                                                                # the far wing, then the near one
        sp.blob([at(wing, f, k)], K, KH, KL)                                                           # long and broad, out to the feather tips
        sp.blob([at("4.4,-5.8 7,-6.4 11,-6.6 14.4,-6.2 15.6,-5.4 15.2,-1.6 10,-1 4.8,-1.2", f, k)], W_, WH, WL)   # white panel on its upper side
        for u in (7, 10, 13):                                                                          # feather lines in the panel
            _recolour(sp, [at(f"{u - .5},-6.6 {u + .5},-6.6 {u + .5},-2 {u - .5},-2", f, k)], [W_, WH], WL)
    sp.blob([at("-3.2,-5.6 0,-6.4 3.2,-5.6 4,0 3.2,4.6 0,5.4 -3.2,4.6 -4,0")], K, KH, KL)              # body
    sp.blob([at("-3.6,5.6 -2.6,4.4 0,4 2.6,4.4 3.6,5.6 2.8,7.4 0,7.8 -2.8,7.4")], W_, WH, WL)          # white ruff
    skin = {'h': '#dbb4b0', 'p': '#bf9296', 's': '#8e6670', 'e': '#2a1c18', 'B': '#fff8e2', 'b': '#f2e6c4', 'd': '#c9b88a'}
    sp.img.blit([".hhh", "hhpppBBb", "hppepbbbb", "sppps..bd", ".sss"], skin, 26, 20)                  # bald head with its eye, pale hooked beak
    sp.outline(OUT)
    for x0, y0, x1, y1 in ((1, 15, 8, 15), (2, 14, 4, 14), (1, 18, 8, 18), (1, 19, 4, 19), (5, 21, 8, 21), (2, 22, 6, 22), (2, 23, 4, 23), (7, 24, 8, 24), (5, 25, 6, 25),
                           (40, 4, 40, 5), (41, 3, 41, 4), (42, 2, 42, 3), (42, 6, 42, 6), (43, 5, 44, 5), (44, 4, 44, 4), (41, 9, 43, 9), (43, 8, 46, 8), (45, 7, 46, 7),
                           (41, 12, 46, 12), (44, 11, 46, 11)):
        sp.erase([[(x0, y0), (x1 + 1, y0), (x1 + 1, y1 + 1), (x0, y1 + 1)]])                           # slits between the "fingers": the spread primaries
    sp.onto(s, 0, 0)
    return s


def zip_hummingbird():
    s = scenes.air(8, clouds=False)
    scenes.cloud(s, 6, 21, 9)
    scenes.cloud(s, 42, 4, 9)
    for x0, y0, n in ((1, 26, 6), (3, 30, 4), (39, 21, 8), (41, 26, 6), (38, 31, 6)):     # thin wind lines
        s.rect(x0, y0, x0 + n, y0, '#ffffff')

    def ghost(shape, k, c='#ffffff'):                                                      # a wing seen as a soft blur
        for x, y in Sprite(48, 36, 0, 0, 1).mask([shape]):
            s.p[y][x] = blend(s.p[y][x], c, k)

    ghost("25,14 6,6 5,3 12,0.6 20,-1 30,-1 37,0 38,2 29,14", .3)                          # the whole sweep
    ghost("25,14 8,4.6 10,1.6 18,2.6 27,12", .5, '#dfe8f6')                                # wing at the back of the stroke
    ghost("26,13 30,3 33.6,-1 37,0.4 33.6,8 28,14", .5, '#dfe8f6')                         # wing at the front of the stroke
    wings = Sprite(48, 36, 0, 0, 1)
    wings.blob(["24.4,13.8 18.6,5.6 13.4,-0.6 19,-0.6 25.4,3.6 29.4,11.6"], '#cbd8ec', '#f4f8ff', '#97acd0')
    for x0, y0, x1, y1 in ((25, 11, 18, 2), (26, 9, 22, 1), (24, 12, 16, 3)):              # feather lines
        wings.img.line(x0, y0, x1, y1, '#97acd0')
    wings.outline('#3e5486')
    wings.onto(s)

    sp = Sprite(48, 36, 0, 0, 1)
    G, GH, GL = '#36b865', '#8ff0a6', '#1d7448'
    T, TH, TL = '#1f6a4c', '#2f8a5e', '#123a2c'
    R, RH, RL = '#d42a4a', '#ff7088', '#8a1430'
    P, PL = '#eef0e6', '#c3cbbd'
    tail = "20.4,24 23.6,26.8 21.4,31 19.4,34.6 16.8,34.6 15,33.4 12.4,33.6 11.6,31.4 14,29.4 17.4,25.4"
    sp.blob([tail], T, TH, TL)                                                             # short fanned tail
    body = "27,7.6 33.4,10.6 36.4,16 35,21.6 30.6,25.6 25.6,27.4 22,26.6 20.6,23.4 22,17.6 24.4,12.6"
    sp.blob([body], G, GH, GL, hd=2)                                                       # plump shining body
    sp.blob([E(31.4, 10, 4.9, 4.4)], G, GH, GL)                                            # head
    _recolour(sp, ["30.6,12.4 36.6,11.6 36.4,16.4 32.8,20 29,17.8"], [G, GH, GL], R)       # ruby gorget
    _recolour(sp, ["28.4,18.4 34,16.8 35.4,19.4 30.6,23 27.4,21.6"], [G, GH, GL], P)       # pale collar
    _recolour(sp, ["27.6,22 31,22.8 26,27 24,26.4"], [G, GH, GL], PL)
    sp.outline(OUT)
    for x0, y0, x1, y1 in ((20, 27, 16, 33), (21, 27, 19, 33)):                            # tail feather lines
        sp.img.line(x0, y0, x1, y1, TL)
    for x, y in ((14, 32), (12, 32), (18, 34)):
        sp.img.put(x, y, hx('#ffffff'))                                                    # white tail tips
    for x, y in ((33, 13), (32, 14), (34, 13), (35, 12)):
        sp.img.put(x, y, hx(RH))                                                           # gorget shine
    for x, y in ((32, 17), (33, 16), (35, 15)):
        sp.img.put(x, y, hx(RL))
    for x, y in ((24, 16), (23, 20), (26, 14), (22, 23), (27, 8)):
        sp.img.put(x, y, hx(GH))                                                           # glints on the back
    for x, y in ((32, 8), (33, 8), (32, 9), (33, 9)):
        sp.img.put(x, y, hx('#12090c'))                                                    # eye
    sp.img.put(33, 8, hx('#ffffff'))
    sp.img.put(30, 10, hx('#ffffff'))                                                      # white spot behind the eye
    sp.img.line(37, 11, 47, 12, '#2a2228')                                                 # long thin beak
    sp.img.line(37, 10, 40, 10, '#2a2228')
    sp.img.put(26, 28, hx('#2a2228'))                                                      # tiny tucked feet
    sp.img.put(27, 28, hx('#2a2228'))
    sp.onto(s, 0, 0)
    return s


def drift_pelican():
    s = scenes.air(10, clouds=False)
    for x0, y0, n in ((28, 4, 7), (31, 6, 4), (38, 9, 6)):                                           # high thin wisps
        s.rect(x0, y0, x0 + n, y0, '#8fbcf0')
    scenes.cloud(s, 8, 30, 14)
    scenes.cloud(s, 40, 30, 14)
    scenes.cloud(s, 24, 33, 18, top='#f4f9ff', under='#c5daf2')
    sp = Sprite(48, 36, 0, 0, 1)
    W_, WH, WL = '#f4f3f0', '#ffffff', '#c3c1cc'
    K, KH, KL = '#2a2830', '#4e4a56', '#17151c'
    BI, BIH, BIL = '#f6c23a', '#ffe27a', '#c98a22'
    PO, POH, POL = '#f2964a', '#f8b878', '#c0602a'

    far = "28,15.5 22,10 14,6 8,3 4,2 2.6,3 5,4.2 3.4,4.8 6,5.8 4.6,6.6 7.6,7.4 13,10.6 18,14 20,16.5"
    sp.blob([far], W_, WH, WL)                                                                       # far wing, raised behind
    for frm, to in ((W_, K), (WH, KH), (WL, KL)):
        _recolour(sp, ["0,0 11,0 13,9 8,9 0,9"], frm, to)                                            # black tip
        _recolour(sp, ["7.6,7.4 13,10.6 18,14 20,16.5 21.4,15 18.8,12.2 13.8,8.8 9,6"], frm, to)     # black trailing feathers
    _recolour(sp, ["16,8 17,8 20,11.4 19,11.4", "20,10.4 21,10.4 23,12.6 22,12.6"], W_, WL)        # feather lines

    sp.blob(["17,17 12,16.2 11,18.4 12,20 17,20.6"], W_, WH, WL)                                     # short tail
    sp.blob([E(24, 18.4, 9, 4)], W_, WH, WL, hd=2, ld=2)                                             # body
    sp.blob(["27,15.4 29.6,11.4 33,10.8 34,14 32,17 29,19"], W_, WH, WL)                             # neck pulled back
    sp.blob([E(32, 12.4, 2.8, 2.4)], W_, WH, WL)                                                     # head on the shoulders

    near = "28,18 22,18.6 14,20.4 8,22.4 3,23.6 1,24.6 3.6,25.2 2,26 5,26.4 4,27.4 8,27 9,26 15,25 20,23.6 25,22.4"
    sp.blob([near], W_, WH, WL)                                                                      # near wing, sweeping down
    for frm, to in ((W_, K), (WH, KH), (WL, KL)):
        _recolour(sp, ["0,20 10,20 11,30 0,30"], frm, to)
        _recolour(sp, ["9,26 15,25 20,23.6 25,22.4 24.6,21 19.6,22.2 14.6,23.6 9,24.6"], frm, to)    # black trailing feathers
    _recolour(sp, ["15,21.4 16,21.4 16.6,23 15.6,23", "19,20.4 20,20.4 20.6,22 19.6,22"], W_, WL)

    sp.blob(["33.6,15.2 44,18.8 41,20.4 36,20.2 32.8,17.6"], PO, POH, POL)                           # slim throat pouch
    sp.blob(["32.6,11 46.8,17.4 46.4,19.2 33.2,15"], BI, BIH, BIL)                                   # long flat upper bill
    sp.outline(OUT)
    sp.img.line(28, 18, 21, 19, hx('#9c9aa8'))                                                       # crease where the near wing crosses the body
    sp.img.line(20, 19, 14, 20, hx('#9c9aa8'))
    sp.img.put(46, 18, hx('#d0402a'))                                                                # hooked tip
    sp.img.put(47, 18, hx(OUT))
    sp.img.put(31, 12, hx('#12090c'))                                                                # eye
    sp.img.put(30, 12, hx('#ffe07a'))
    sp.img.put(30, 11, hx('#f4e6a0'))                                                                # pale yellow crown
    sp.img.put(29, 11, hx('#f4e6a0'))
    sp.img.line(34, 14, 45, 18, hx(BIL))                                                             # bill seam
    sp.onto(s, 0, 0)
    return s


def zephyr_peacock():
    s = scenes.air(11, clouds=False)
    scenes.cloud(s, 43, 27, 9)
    for x in range(48):                                                     # grassy hilltop
        top = 31 + round(0.8 * math.sin(x * .3 + .5))
        s.rect(x, top, x, 35, '#4f9a44')
        s.put(x, top, '#86d066')
    for x0, y0, n in ((41, 13, 6), (42, 17, 5), (40, 4, 6), (2, 27, 6), (6, 29, 4)):   # wind streaks
        s.rect(x0, y0, x0 + n, y0, '#ffffff')
    sp = Sprite(48, 36, 0, 0, 1)
    G, GH, GL = '#2f9a5a', '#6fd07a', '#1d6040'
    B, BH, BL = '#2f7ae0', '#6fb4ff', '#1b3f9a'
    WG, WGH, WGL = '#2a8a8a', '#4fb8b0', '#1a5a60'
    GOLD = '#e8c040'
    tail = "30,18 22,11 15,7.4 9,5.6 3,4.6 0,5.2 2,7.6 0,9.6 3,11.4 0,13.8 3,15.4 0,17.8 5,19 10,21 16,23.6 22,25.6 30,25.6"
    sp.blob([tail], G, GH, GL)                                              # the lifted train
    sp.erase(["-1,7.6 4,8.6 -1,9.6", "-1,11.4 5,12.6 -1,13.8", "-1,15.4 5,16.6 -1,17.8"])   # separate streaming feather tips
    for (x0, y0), (x1, y1) in (((28, 18), (2, 7)), ((28, 21), (2, 12)), ((28, 24), (2, 17))):
        sp.line(x0, y0, x1, y1, GL)                                         # feather shafts
    for (x0, y0), (x1, y1) in (((28, 19), (4, 9)), ((28, 23), (4, 15))):
        sp.line(x0, y0, x1, y1, '#b8a83a')                                  # golden sheen
    sp.blob([E(31, 22, 6, 4.6)], B, BH, BL, hd=2)                          # body
    sp.blob(["31,20 33,15 34,11 38,11 38,16 37,22"], B, BH, BL)             # neck
    sp.blob([E(36.4, 9.6, 2.6, 2.3)], B, BH, BL)                            # head
    sp.blob(["38.6,8.6 41.4,9.8 38.6,11"], '#b89a74', '#e0c8a0', '#7a6248') # beak
    sp.blob(["25,19.6 30,18.6 34,20.6 33,23.6 27,24.6 23.6,22.6"], WG, WGH, WGL)   # folded wing
    sp.outline(OUT)
    for x, y in ((27, 20), (29, 20), (31, 21), (26, 22), (28, 22), (30, 23)):   # tan bars on the wing
        sp.img.put(x, y, hx('#d8b07a'))
    for x, y in ((6, 7), (10, 9), (16, 11), (8, 13), (13, 15), (20, 15), (10, 18), (17, 20), (23, 18)):   # eye spots
        for dx, dy in ((-1, -1), (1, -1), (-1, 1), (1, 1)):
            sp.img.put(x + dx, y + dy, hx(GOLD))
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            sp.img.put(x + dx, y + dy, hx('#2fb5c8'))
        sp.img.put(x, y, hx('#1b2f86'))
    for (x0, y0), (x1, y1) in (((35, 7), (34, 4)), ((36, 7), (36, 4)), ((37, 7), (38, 4))):     # crest
        sp.img.line(x0, y0, x1, y1, hx(BL))
    for x, y in ((34, 4), (36, 4), (38, 4)):
        sp.img.put(x, y, hx(BH))
        sp.img.put(x, y - 1, hx(OUT))
    sp.img.put(37, 9, hx('#12090c'))                                        # eye
    sp.img.put(36, 9, hx('#ffffff'))
    sp.img.put(38, 10, hx('#ffffff'))
    for x0, x1 in ((29, 29), (33, 34)):                                     # legs and toes
        sp.img.line(x0, 27, x1, 30, hx('#7a6a5a'))
        sp.img.rect(x1 - 1, 31, x1 + 1, 31, hx('#5a4a3a'))
    sp.onto(s, 0, 0)
    for x, y in ((1, 9), (0, 9), (1, 13), (0, 14), (2, 17), (1, 17)):      # wisps blown off the feather tips
        s.put(x, y, '#e9f4ff')
    return s


def storm_petrel():
    s = scenes.air(3, 'storm')
    for cx, cy, r, c in ((30, 14, 14, '#2c3a74'), (12, 21, 10, '#2c3a74'), (29, 12, 11, '#3c4a86'),
                         (13, 19, 7, '#3c4a86'), (31, 10, 7, '#4e5e9c')):
        s.disc(cx, cy, r, c, ry=r * .6)                                                                # thunderheads lit from inside
    puffs = ((3, 34.2, 7), (13, 33.6, 7.5), (24, 34.4, 7), (34, 33.8, 7.5), (45, 34.2, 7))
    for cx, cy, r in puffs:                                                                            # the dark cloud it skims over
        s.disc(cx, cy, r, '#5a6494', ry=r * .5)
    for cx, cy, r in puffs:
        s.disc(cx - 1, cy - 1.6, r * .55, '#8590bc', ry=r * .2)
    for cx, cy, r in puffs:
        s.disc(cx + 1, cy + 2, r, '#353d6a', ry=r * .4)

    sp = Sprite(48, 36, 0, 0, 1)
    K, KH, KL = '#3b3540', '#655c6e', '#231f28'
    W_, WL = '#f4f4fa', '#c6c8dc'
    far = "33,17 34.6,11 34,7 29,4 22,1.4 25.6,4.4 28.4,8 29.6,13 30.4,17"
    sp.blob([far], KL, K, '#141118')                                                                   # far wing, raised
    sp.blob(["19,18.4 11,18.8 10,21 11,23.2 19,23.8"], K, KH, KL)                                      # short square tail
    sp.blob([E(26, 21, 8.5, 3.6)], K, KH, KL, hd=2)                                                    # compact body
    sp.blob([E(36, 18.4, 3.6, 3.3)], K, KH, KL)                                                        # round head
    _recolour(sp, ["16,17 21,17.4 22,21 21.4,24.8 16,24.8 15.4,21"], [K, KH, KL], W_)                  # white rump band
    _recolour(sp, ["14,23.6 23,23.6 23,26 14,26"], W_, WL)
    near = "24,21.6 31,20.6 32,17 30.4,12 28,9.6 20,7 12,4.6 4.6,3.4 10,6.6 16,10.4 21,14.4 23,18"
    sp.blob([near], K, KH, KL)                                                                         # near wing, long and pointed
    sp.line(29, 13, 19, 8, '#857c8e')                                                                  # pale bar on the coverts
    sp.blob(["39,17.4 41.4,18.2 41.8,19.8 39,20"], '#2a2430')                                          # small tube-nosed beak
    sp.outline(OUT)
    sp.img.put(36, 17, hx('#0a0610'))                                                                  # eye
    sp.img.put(37, 17, hx('#0a0610'))
    sp.img.put(37, 16, hx('#ffffff'))
    sp.img.put(40, 17, hx('#5a5260'))                                                                  # nostril tube
    sp.img.put(42, 20, hx(OUT))                                                                        # hook tip
    sp.img.line(25, 26, 21, 29, hx('#1a1020'))                                                         # legs trailing back
    sp.img.line(28, 26, 25, 29, hx('#1a1020'))
    for x, y in ((19, 30), (20, 30), (21, 30), (23, 30), (24, 30), (25, 30)):                          # webbed feet pattering the cloud
        sp.img.put(x, y, hx('#e8c84a'))
    sp.onto(s, 0, 0)

    def zap(x, y):
        s.line(x, y, x - 2, y + 2, '#ffe85a')
        s.line(x - 2, y + 2, x, y + 3, '#ffe85a')
        s.line(x, y + 3, x - 2, y + 5, '#ffe85a')
        s.put(x - 1, y + 1, '#ffffff')

    zap(43, 3)                                                                                         # flickers round the wings
    zap(43, 21)
    zap(5, 22)
    return s


def gale_frigatebird():
    s = scenes.air(11, clouds=False)
    s.bands([(0, '#7d8fb4'), (8, '#93a6c6'), (15, '#aebfd6'), (22, '#c4d0e0'), (29, '#d6deea')])   # pale storm daylight
    scenes.halo(s, 25, 16, 14, '#dde5f0', ry=.7)                                                     # light where the wind parts the clouds
    G0, G1, G2 = '#5f6a86', '#77819c', '#959eb4'
    for cx, cy, r, c in ((2, 5, 10, G0), (9, 1, 8, G0), (0, 15, 7, G0), (46, 4, 10, G0), (39, 0, 8, G0), (48, 14, 7, G0),
                         (1, 3.6, 8, G1), (8, 0, 6, G1), (46, 2.6, 8, G1), (40, -1, 6, G1),
                         (0, 2, 5, G2), (47, 1, 5, G2)):
        s.disc(cx, cy, r, c, ry=r * .55)                                                             # storm clouds pushed aside
    for cx, cy, r, c in ((5, 35, 10, G1), (42, 35.5, 11, G1), (6, 36, 8, G2), (42, 36.5, 9, G2)):
        s.disc(cx, cy, r, c, ry=r * .45)
    for x0, y0, n in ((38, 26, 8), (40, 28, 5), (12, 30, 8), (16, 32, 4), (38, 12, 6)):              # wind streaks
        s.rect(x0, y0, x0 + n, y0, '#eef2f8')

    far = Sprite(48, 36, 0, 0, 1)                                                                    # far wing on its own layer, so an outline parts the two wings
    far.blob(["27,19.4 33.4,11 34.6,7.6 31,4.4 22,2 11,0.6 16.6,3 24.6,6 30,10"], '#3a3647', '#5a556a', '#24212d')
    far.line(32, 7, 22, 3.4, '#5a556a')
    far.outline(OUT)
    far.onto(s, 0, 0)

    sp = Sprite(48, 36, 0, 0, 1)
    K, KH, KL = '#26232e', '#4c4859', '#15131b'
    R, RH, RL = '#e8303a', '#ff7f6a', '#a3142a'
    sp.blob(["17,20.6 17,22.6 10,20.6 1,16.6 1.6,15.2 10,18.6"], K, KH, KL)                          # forked tail: upper prong
    sp.blob(["17,22.4 17,24.4 10,26.6 2,32.4 1.2,30.8 9.6,24.4"], K, KH, KL)                         # lower prong
    sp.blob([E(24, 22, 8.5, 3.4)], K, KH, KL, hd=2)                                                  # slim body
    sp.blob(["19,20.6 28,20 32,12.6 32.6,9.6 29.4,6.8 21,4.6 6,3 11,5.8 18,8.2 25,11 23,15.6"], K, KH, KL)   # near wing, crooked at the wrist
    sp.blob([E(34.5, 19.6, 3.2, 2.8)], K, KH, KL)                                                    # head
    sp.blob(["37,18.6 44.6,19.6 46,21 45.6,23 44.6,22.4 37,21.4"], '#8a8c9a', '#b8bac8', '#5a5c6a')   # long hooked beak
    sp.blob([E(32.6, 26.4, 5, 4.6), E(35, 23.4, 2.4, 2)], R, RH, RL, hd=2)                           # big puffed red throat pouch
    sp.outline(OUT)
    sp.line(28, 18, 31, 11, KH)                                                                      # paler bar along the arm
    sp.line(30, 8, 20, 5.4, KH)
    sp.dots(((45, 22), (45, 23)), '#3a3c48')                                                         # hook of the beak
    sp.line(38, 20, 44, 20.6, '#5a5c6a')                                                             # mouth line
    sp.dots(((34, 18.6), (36, 18.6), (35, 17.6), (35, 19.6)), '#8a86a0')                             # pale eye ring
    sp.dot(35, 18.6, '#ffffff')
    sp.dots(((30, 24), (31, 24), (29, 25), (30, 25)), '#ffc4b4')                                     # shine on the pouch
    sp.dots(((20, 20), (23, 19.6), (26, 19.6), (21, 23)), '#5a4f7a')                                 # purple gloss on the back
    sp.onto(s, 0, 0)
    return s


def paradise_bird():
    s = scenes.air(12, clouds=False)
    scenes.cloud(s, 41, 6, 9)
    scenes.halo(s, 18, 14, 17, '#a9d2f7')                                                             # soft halo of light
    scenes.halo(s, 18, 14, 11, '#cde6fc')
    for x in range(48):                                                                                # the thin branch
        y = round(29 - 3 * x / 47)
        s.put(x, y - 1, '#2a1a12')
        s.put(x, y, '#8a5a34')
        s.put(x, y + 1, '#5a3a22')
        s.put(x, y + 2, '#2a1a12')
    for x, y in ((41, 24), (42, 23), (43, 23), (42, 24), (45, 24), (46, 25), (46, 24)):
        s.put(x, y, '#3d8a4a')
    s.put(42, 22, '#5aae5a')

    G = ('#ffc23a', '#fff0a0', '#e08a20')
    O = ('#f5932a', '#ffc870', '#c45a1a')

    def strand(p0, p1, p2, r0, r1, c):
        sp = Sprite(48, 36, 0, 0, 1)
        shapes = []
        for i in range(31):
            t = i / 30
            x = (1 - t) ** 2 * p0[0] + 2 * (1 - t) * t * p1[0] + t * t * p2[0]
            y = (1 - t) ** 2 * p0[1] + 2 * (1 - t) * t * p1[1] + t * t * p2[1]
            r = r0 + (r1 - r0) * t
            shapes.append(E(x, y, r, r))
        sp.blob(shapes, c[0], c[1], c[2])
        tx, ty = p2[0] - p1[0], p2[1] - p1[1]                                                          # lacy filaments past the tip
        n = math.hypot(tx, ty)
        ux, uy = tx / n, ty / n
        ex, ey = p2[0] + ux * 3, p2[1] + uy * 3
        sp.img.line(round(p2[0]), round(p2[1]), round(ex), round(ey), hx(c[1]))
        sp.img.line(round(p2[0]), round(p2[1]), round(ex - uy * 1.6), round(ey + ux * 1.6), hx(c[0]))
        sp.outline(OUT)
        sp.onto(s, 0, 0)

    strand((23, 23), (8, 6), (3, 32), 1.4, .8, O)                                                     # the fountain of plumes, outer first
    strand((24, 21), (12, -1), (3, 22), 1.4, .8, G)
    strand((24, 19), (18, -4), (7, 13), 1.4, .8, O)
    strand((25, 18), (26, -6), (14, 6), 1.3, .8, G)

    sp = Sprite(48, 36, 0, 0, 1)
    BR, BRH, BRL = '#7a4a2a', '#a8703f', '#4a2a18'
    WG, WGH, WGL = '#5e3420', '#8a5532', '#3a1e12'
    sp.blob(["24,21 21.6,27.6 23.6,28 26.4,23"], WG, WGH, WGL)                                         # short tail
    sp.img.line(27, 23, 27, 25, hx('#6a7a9a'))                                                         # legs gripping the branch
    sp.img.line(30, 23, 30, 25, hx('#6a7a9a'))
    sp.img.rect(26, 26, 28, 26, hx('#6a7a9a'))
    sp.img.rect(29, 25, 31, 25, hx('#6a7a9a'))
    sp.blob([E(28.5, 18, 4.6, 5.6)], BR, BRH, BRL, hd=2)                                               # upright body
    sp.blob(["29,15 30.6,10.6 33.8,11 33.6,16 31,19"], BR, BRH, BRL)                                   # neck
    sp.blob([E(27, 18.5, 3.8, 4.4)], WG, WGH, WGL)                                                     # brown wing
    sp.blob([E(31.8, 10.8, 2.7, 2.5)], '#f2cf4a', '#fff2a0', '#c99a2a')                                # small yellow crown
    sp.blob(["30.6,14.6 33,12.4 35,13 34.8,15.2 32.6,16.6 30.6,16.4"], '#2fbf7a', '#7ff0b0', '#1a7f55')   # emerald gorget
    sp.blob(["34,9.8 37.8,11.4 34,12.4"], '#c4d2e2', '#eef4fa', '#8a9ab0')                             # pale beak
    sp.outline(OUT)
    for x, y in ((33, 11), (34, 11), (34, 12), (33, 12)):                                              # dark velvet face mask
        sp.img.put(x, y, hx('#1f3a2c'))
    sp.img.put(32, 10, hx('#12090c'))                                                                  # eye
    sp.img.put(31, 9, hx('#ffffff'))
    sp.img.line(35, 11, 36, 11, hx('#5a6a80'))                                                         # beak line
    sp.img.line(24, 17, 28, 20, hx(WGL))                                                               # wing feathers
    sp.img.line(24, 19, 27, 22, hx(WGL))
    sp.img.put(26, 15, hx(WGH))
    sp.img.put(32, 14, hx('#a8ffd0'))                                                                  # gorget sheen
    sp.img.put(33, 15, hx('#a8ffd0'))
    sp.onto(s, 0, 0)
    return s


def gale_quetzal():
    import math
    s = scenes.air(11)
    s.rect(26, 23, 47, 23, OUT)                                          # thin branch painted on the backdrop
    s.rect(26, 24, 47, 24, '#7a5234')
    s.rect(26, 25, 47, 25, '#4e3220')
    s.rect(26, 26, 47, 26, OUT)
    s.rect(25, 24, 25, 25, OUT)
    s.put(44, 22, '#4e3220')                                             # a small twig
    s.put(45, 21, '#4e3220')
    s.put(46, 20, '#3f8f4a')
    for x0, y0, n in ((2, 5, 7), (9, 8, 4), (40, 15, 6), (41, 19, 5), (14, 2, 5)):   # wind streaks
        s.rect(x0, y0, x0 + n, y0, '#ffffff')

    sp = Sprite(48, 36, 0, 0, 1)
    G, GH, GL = '#2fb86a', '#7ee8a4', '#17784a'
    T_, TH, TL = '#3fd8a0', '#a6ffd8', '#1a8a6a'
    WG, WGH, WGL = '#1f9a5a', '#5fd890', '#0f5a38'
    R, RH, RL = '#d8303a', '#ff6a5a', '#8e1a2a'
    WH_, WHH, WHL = '#f4f3f0', '#ffffff', '#c9c7cf'

    def streamer(x0, y0, x1, y1, amp, ph, w):
        top, bot = [], []
        n = 30
        for i in range(n + 1):
            t = i / n
            x = x0 + (x1 - x0) * t
            y = y0 + (y1 - y0) * t + amp * math.sin(t * math.pi * 1.8 + ph) * t
            hw = w * (1 + .25 * math.sin(t * math.pi))
            top.append((x, y - hw))
            bot.append((x, y + hw))
        return top + bot[::-1]

    sp.blob([streamer(26, 19.6, 0, 12.5, 2.4, 0, 1.0)], T_, TH, TL)       # long tail streamers fanning in the wind
    sp.blob([streamer(25, 21.6, 1, 29, 2.0, 1.0, 1.0)], T_, TH, TL)
    sp.blob(["27.6,19.6 21.4,21.6 21.6,25.4 24,25.8 28,22.6"], WH_, WHH, WHL)   # white undertail
    sp.blob([E(31, 15.5, 6.4, 7)], G, GH, GL, hd=2)                       # body
    _recolour(sp, [E(34.4, 19.4, 5, 5.2)], [G, GH, GL], R)                # red belly
    _recolour(sp, [E(36, 19.6, 1.6, 2.6)], R, RH)
    sp.blob(["33,10 29,9.6 25.4,12.4 24,17 23.4,22 27,21.4 31,18.4 33,14"], WG, WGH, WGL)   # folded wing
    sp.blob([E(34, 8, 4.6, 4.3)], G, GH, GL)                              # head
    sp.blob(["29.6,5.4 31,1.6 34.4,0.6 37.4,2 38.6,5 36,4.2 33,4.6"], G, GH, GL)   # rounded crest
    sp.blob(["38.2,7.4 40.8,8.6 38.2,9.8"], '#f2c230', '#ffe58a', '#c8901f')       # small beak
    sp.img.rect(31, 23, 32, 23, hx('#6a5a4a'))                            # feet gripping the branch
    sp.img.rect(34, 23, 35, 23, hx('#6a5a4a'))
    sp.outline(OUT)
    sp.img.rect(35, 6, 36, 7, hx('#12090c'))                              # eye
    sp.img.put(35, 6, hx('#ffffff'))
    for x0, y0, x1, y1 in ((29, 12, 26, 18), (31, 13, 27, 20), (32, 15, 29, 19)):   # long feather lines on the wing
        sp.img.line(x0, y0, x1, y1, hx(WGL))
    for x, y in ((22, 23), (23, 22), (23, 24), (24, 23)):                 # bars on the undertail
        if sp.img.get(x, y)[3]:
            sp.img.put(x, y, hx(WHL))
    sp.onto(s, 0, 0)
    return s


def aurora_swan():
    import math
    s = scenes.air(10, 'storm')
    s.bands([(0, '#080c26'), (7, '#0e1638'), (14, '#142047'), (20, '#192a55')])   # clear night sky
    for x, y in ((3, 13), (11, 15), (19, 1), (26, 13), (44, 15), (46, 2), (8, 19), (40, 19), (29, 0)):
        s.put(x, y, '#e8eeff')
    for x in range(48):                                                             # green aurora curtain, high in the sky
        yc = 3 + 2.0 * math.sin(x * .21 + .6) + x * .09
        streak = x % 3 == 0
        for d in range(6):
            y = int(yc + d)
            c = '#3fb88c' if d == 1 else '#2a8a74' if d < 3 else '#1e5c62' if d < 5 else '#173a56'
            if streak and d < 4:
                c = blend(c, '#8af0c0', .25)
            if d in (0, 5) and (x + y) % 2:
                continue
            s.put(x, y, c)
    for x in range(0, 30):                                                          # violet ribbon above it on the left
        yc = 0.5 + 1.2 * math.sin(x * .32)
        for d in range(3):
            y = int(yc + d)
            if d != 1 and (x + y) % 2:
                continue
            s.put(x, y, '#6a4ea8' if d == 1 else '#45367a')
    for x in range(48):                                                             # far shore
        hgt = 1 + int(1.2 + math.sin(x * .4) + .6 * math.sin(x * .13))
        s.rect(x, 25 - hgt, x, 25, '#070b1c')
    s.rect(0, 26, 47, 35, '#0b1834')                                                # calm dark water
    scenes.dith(s, 0, 31, 47, 35, '#091428')
    for x0, y0, n, c in ((1, 29, 5, '#1f5f5a'), (39, 30, 6, '#1f5f5a'), (4, 34, 4, '#3a2f6a'), (41, 34, 5, '#3a2f6a')):
        s.rect(x0, y0, x0 + n, y0, c)

    sp = Sprite(48, 36, 0, 0, 1)
    W_, WH, WL = '#f2f4fa', '#ffffff', '#bcc4dc'
    sp.blob(["12,22.4 6.4,18.4 8,17.6 11,18.6 14,20"], W_, WH, WL)                  # short pointed tail
    sp.blob([E(22, 22, 13, 5)], W_, WH, WL, hd=2)                                   # body
    sp.blob(["12,20 11.6,14 15,10 20,8.6 26,8.8 30,10.8 32,14 31.4,18 27,21 17,22",
             "13,13.4 8,9.4 6.6,10.2 7.4,12.4 11,17"], W_, WH, WL)                  # arched, raised wings
    sp.line(13, 21, 21, 22.4, WL)                                                   # lower edge of the wing
    sp.line(21, 22.4, 30, 20, WL)
    for x0, y0, x1, y1 in ((14, 14, 26, 11.4), (14, 17, 28, 14.6), (16, 19.6, 29, 17.6)):   # feather lines
        sp.line(x0, y0, x1, y1, WL)
    ctrl = [(33, 22), (36, 18.4), (36, 14.6), (33.6, 11.4), (32.8, 8.4), (34, 5.6)]
    neck = []
    for i, ((ax, ay), (bx, by)) in enumerate(zip(ctrl, ctrl[1:])):
        for t in range(4):
            k = t / 4
            r = 1.9 if i < 2 else 1.6
            neck.append(E(ax + (bx - ax) * k, ay + (by - ay) * k, r))
    neck.append(E(34, 5.6, 1.6))
    sp.blob(neck, W_, WH, WL)                                                       # S-curved neck
    sp.blob([E(35.8, 5.2, 2.5, 2)], W_, WH, WL)                                     # head
    sp.blob(["37.6,4 42.6,6.4 42,7.4 37.6,7"], '#f08a2a', '#ffb860', '#c0601e')     # beak
    sp.erase(["0,27 48,27 48,36 0,36"])                                             # waterline
    green, violet = hx('#6fe8b0'), hx('#b08cf4')
    for y, row in enumerate(sp.img.p):                                              # aurora colours fading into the wing tips and tail
        for x, c in enumerate(row):
            if c[3] and x < 18:
                k = min(.85, (18 - x) / 9)
                t = blend(green, violet, max(0, min(1, (y - 11) / 8)))
                row[x] = blend(c, t, k)
    sp.outline(OUT)
    sp.img.put(35, 5, hx('#12090c'))                                                # eye
    sp.img.put(37, 5, hx(OUT))                                                      # black knob
    sp.img.put(38, 5, hx(OUT))
    sp.img.put(37, 6, hx(OUT))

    for y in range(27):                                                             # rippled reflection
        for x in range(48):
            c = sp.img.p[y][x]
            if not c[3]:
                continue
            ry = 27 + (26 - y)
            if ry > 35 or ry % 3 == 2:
                continue
            dx = 1 if (ry // 2) % 2 else 0
            s.put(x + dx, ry, blend(c, '#0b1834', .55))
    sp.onto(s, 0, 0)
    s.rect(1, 27, 6, 27, '#4a6a9a')                                                 # ripples at the waterline
    s.rect(39, 27, 45, 27, '#4a6a9a')
    return s


def breeze_sparrow():
    s = scenes.air(11, clouds=False)
    scenes.cloud(s, 20, 4, 9)
    scenes.cloud(s, 8, 27, 9)
    # a thin twig across the bottom, painted on the backdrop
    s.line(0, 31, 47, 29, '#5a3a22')
    s.line(0, 32, 47, 30, '#3c2616')
    s.line(40, 29, 44, 26, '#5a3a22')
    s.dots(((44, 25), (45, 25), (45, 26)), '#5aa84a')
    s.dots(((4, 30), (5, 29), (6, 29)), '#5aa84a')
    sp = Sprite(48, 36, 0, 0, 1)
    BR, BRH, BRL = '#8a5a34', '#b07a48', '#5a3820'
    CH, CHH, CHL = '#a8582c', '#cc7a44', '#743a1c'
    G, GH, GL = '#8e929c', '#b4b8c2', '#666a76'
    PL, PLH, PLL = '#e6dcc6', '#f8f2e4', '#c2b498'
    CO = '#c4bab0'                                                                # grey-buff collar and breast
    DK = '#3a2418'
    BIB = '#2a2228'
    sp.blob(["13,15 5,4 2,5.5 3,8.5 10,19.5"], BR, BRH, BRL)                     # cocked tail
    sp.blob(["15,13.4 16,10.4 18.4,13", "19,12.4 21,9.6 22.4,12.4", "11,15 11.4,12 14,14"], BR, BRH, BRL)  # ruffled feathers
    sp.blob([E(21, 20, 12, 8.5)], BR, BRH, BRL, hd=2)                             # round body
    _recolour(sp, [E(25, 25, 11, 6)], [BR, BRH, BRL], PL)                         # pale belly
    _recolour(sp, [E(25, 27.5, 9, 2.6)], PL, PLL)
    _recolour(sp, [E(31, 21.5, 3.5, 3)], [BR, BRH, BRL, PL], CO)                  # grey breast under the bib
    sp.blob(["14,15 22,13 29,15 31,19 26,23 16,23 9,21"], CH, CHH, CHL)           # chestnut wing
    for x0, y0, x1, y1 in ((14, 17, 22, 15), (15, 20, 25, 18), (11, 21, 17, 21)):  # dark streaks
        sp.line(x0, y0, x1, y1, DK)
    sp.line(17, 19, 26, 17, '#f2ead6')                                            # white wing bar
    sp.blob([E(32, 12, 6.5, 6)], CH, CHH, CHL)                                    # head, chestnut sides
    _recolour(sp, [E(32.5, 8, 5.6, 3.4)], [CH, CHH, CHL], G)                      # grey crown
    _recolour(sp, [E(31, 6.6, 4, 1.4)], G, GH)
    _recolour(sp, [E(28.4, 16.6, 3, 2.2)], [CH, CHH, CHL], CO)                    # grey-buff collar at the neck
    _recolour(sp, [E(31.5, 15.4, 3, 1.8)], [CH, CHH, CHL], PLH)                   # small pale cheek
    _recolour(sp, [E(36.4, 16.6, 2.2, 2.4), E(34.6, 19, 2.2, 1.4)], [CH, CHH, CHL, PLH, PL, BR, BRH, BRL, CO], BIB)  # black bib
    sp.blob(["37.5,11 42.4,13 37.5,15"], '#4a3c34', '#7a6a5c', '#2a201c')        # short conical beak
    sp.outline(OUT)
    sp.img.rect(34, 11, 35, 12, hx('#12090c'))                                    # eye
    sp.img.put(34, 11, hx('#ffffff'))
    sp.img.put(36, 12, hx(BIB))                                                   # dark lore to the beak
    sp.dots(((29, 13), (30, 13), (28, 14)), CHL)                                  # eye stripe shade behind the eye
    for x in (22, 26):                                                            # legs and toes on the twig
        sp.line(x, 28, x, 29, '#9a7466')
        sp.dots(((x - 1, 30), (x + 1, 30)), '#9a7466')
    sp.onto(s, 0, 0)
    for x0, y0, n in ((40, 4, 6), (42, 7, 4), (1, 22, 6), (38, 24, 7)):           # wind lines
        s.rect(x0, y0, x0 + n, y0, '#ffffff')
    s.dots(((44, 17), (45, 16), (46, 16)), '#b07a48')                             # a feather blown away
    return s


def squall_gull():
    s = scenes.air(11, clouds=False)
    s.bands([(0, '#46557a'), (7, '#55668a'), (14, '#66789a'), (21, '#7889a8'), (28, '#8a9ab4')])     # grey-blue squall sky
    for x0, y0, n in ((2, 3, 14), (30, 1, 12), (0, 10, 9), (38, 14, 9), (2, 27, 10), (36, 25, 11), (12, 33, 3)):
        s.rect(x0, y0, x0 + n, y0, '#9aa8c0')                                                          # streaks of cloud
        scenes.dith(s, x0 + 2, y0 + 1, x0 + n - 2, y0 + 1, '#8696b0')
    for x0, y0, n in ((6, 6, 5), (40, 18, 5), (1, 24, 4), (40, 30, 4)):                                # wind gusts
        s.rect(x0, y0, x0 + n, y0, '#d4dcea')

    sp = Sprite(48, 36, 0, 0, 1)
    WO, WOH, WOL = '#8a6440', '#b08a5c', '#5e4128'
    W_, WH, WL = '#f2f3f6', '#ffffff', '#c4c9d6'
    G, GH, GL = '#a3adbe', '#c6cdd8', '#788398'
    K = '#24202a'
    sp.blob(["17,28 30,28 30,36 17,36"], WO, WOH, WOL)                                                 # wooden post
    sp.blob(["13,15.4 5,17.4 5,20.4 13,21"], W_, WH, WL)                                               # white tail
    sp.blob([E(22, 17, 10.5, 5.6)], W_, WH, WL, hd=2, ld=2)                                            # body
    sp.blob(["25,15 29,8 37,9 35.6,17.4"], W_, WH, WL)                                                 # neck
    sp.blob([E(34, 7.6, 4.8, 4.4)], W_, WH, WL)                                                        # head, held up
    sp.blob(["31,13 26,11.6 18,11.8 12,13 6,15 2,16.8 2.6,18 10,17.6 18,18.4 26,18 31,16"], G, GH, GL)  # folded grey wing on the back
    _recolour(sp, ["0,10 10.5,10 10.5,26 0,26"], [G, GH, GL], K)                                       # slim black wingtip
    sp.blob(["37.6,6 44.8,3 45.4,4.4 39,8.4"], '#ffd23a', '#fff09a', '#d49a20')                        # upper beak
    sp.blob(["39,9.6 45,8 44.6,9.4 38,11.4"], '#ffd23a', '#fff09a', '#d49a20')                         # lower beak, open in a call
    sp.img.rect(21, 23, 21, 26, hx('#e8999a'))                                                         # pink legs
    sp.img.rect(25, 23, 25, 26, hx('#e8999a'))
    sp.img.rect(19, 27, 22, 27, hx('#f0aeae'))                                                         # webbed feet on the post
    sp.img.rect(24, 27, 27, 27, hx('#f0aeae'))
    sp.outline(OUT)
    for x, y in ((14, 15), (18, 14), (22, 14), (26, 14), (15, 17), (20, 16), (24, 16), (28, 15)):     # feather lines on the wing
        sp.img.put(x, y, hx(GL))
    sp.img.rect(34, 5, 34, 6, hx('#12090c'))                                                           # eye
    sp.img.put(35, 6, hx('#ffe07a'))
    sp.img.put(33, 7, hx(WL))                                                                          # soft streak behind the eye
    sp.img.put(43, 9, hx('#e0402a'))                                                                   # red spot on the lower beak
    for y in range(31, 36, 2):                                                                         # wood grain
        sp.img.put(20 + (y % 3), y, hx(WOL))
        sp.img.put(27 - (y % 2), y + 1, hx(WOL))
    sp.img.rect(18, 29, 29, 29, hx(WOH))                                                               # weathered top of the post
    sp.img.rect(18, 30, 29, 30, hx(WOL))
    sp.onto(s, 0, 0)
    return s


def storm_griffin():
    s = scenes.air(5, 'storm')
    for cx, cy, r, c in ((40, 9, 10, '#2c386e'), (47, 15, 7, '#2c386e'), (40, 7, 6.5, '#3a4884'), (46, 12, 4, '#3a4884')):
        s.disc(cx, cy, r, c, ry=r * .6)                                                                # thunderheads on the right
    for (ax, ay), (bx, by) in (((44, 12), (41, 18)), ((41, 18), (44, 18)), ((44, 18), (41, 25))):      # lightning bolt
        s.line(ax, ay, bx, by, '#ffe85a')
    s.put(43, 13, '#ffffff')
    _paint(s, ["3,36 10,31 17,29.4 24,29 33,29.2 38,31 45,36"], '#2a2f55')                             # the rocky peak
    _paint(s, ["3,36 10,31 17,29.4 24,29 33,29.2 34,30.2 24,30.1 18,30.8 12,32.6 8,36"], '#434a7a')
    for x, y in ((20, 33), (28, 32), (33, 34), (15, 34)):
        s.put(x, y, '#1b1f3c')

    W_, WH, WL = '#eef0f6', '#ffffff', '#b4bacd'
    G, GH, GL = '#8a93a8', '#b0b8ca', '#5e667c'
    L, LH, LL = '#c8903c', '#e8b860', '#8e5e24'
    Y, YH, YL = '#f2c230', '#ffe58a', '#c8901f'

    far = Sprite(48, 36, 0, 0, 1)                                                                      # far wing, raised behind the shoulder
    far.blob(["21,17 23,11 25,6 27,2 30,0 29.4,2.6 31.4,3 29,5.4 30.4,6.4 27.6,9.4 26.6,17"], G, GH, GL)
    far.outline(OUT)
    far.onto(s, 0, 0)

    sp = Sprite(48, 36, 0, 0, 1)
    tail = []
    for i in range(18):                                                                                # thick lion tail sweeping low and back
        t = i / 17
        x = (1 - t) ** 2 * 13 + 2 * (1 - t) * t * 4 + t * t * 3
        y = (1 - t) ** 2 * 22 + 2 * (1 - t) * t * 28 + t * t * 19
        tail.append(E(x, y, 1.15))
    sp.blob(tail, L, LH, LL)
    sp.blob([E(3.4, 17.6, 2.1, 2.5)], '#6e4420', '#8e5e24', '#4a2c14')                                 # tail tuft
    sp.blob(["19,23 21.4,23 21.4,27 22.4,29 19,29"], LL)                                               # far hind leg
    sp.blob(["25.4,23 27.2,23 27.2,29 25,29"], YL)                                                     # far front leg
    sp.blob([E(21, 21.4, 8.5, 4.2)], L, LH, LL, hd=2)                                                  # lion body
    sp.blob([E(14.6, 21.4, 4.4, 4.6)], L, LH, LL)                                                      # haunch
    sp.blob(["11.6,22 17,22 17.4,25 15.8,27 17,28 18.6,29 13,29 13.4,27 12.2,25"], L, LH, LL)          # near hind leg with its hock
    sp.blob(["27,17 29.6,12 33,10 37,12 34,18 31.6,21.4 28,20"], W_, WH, WL)                           # neck
    sp.blob([E(29.4, 19.4, 3.4, 3.6)], W_, WH, WL)                                                     # feathered chest
    sp.blob(["31.6,8 28,7.4 29.4,9 28,10.8 31.6,11.8"], G, GH, GL)                                     # swept-back crest
    sp.blob([E(34.6, 10, 3.7, 3.3)], W_, WH, WL)                                                       # eagle head
    sp.blob(["37.6,8.4 40.6,9 42,11 41.6,13 40.6,12 37.6,12"], Y, YH, YL)                              # hooked beak
    wing = "19,19 25,18 27,14 25,9 20,5 13,2 5,0 1,1 5,2.5 1,4 6,5 2,7 7,8 4,10 9,11 7,13.5 12,14 15,17"
    sp.blob([wing], W_, WH, WL)                                                                        # near wing, spread up
    _recolour(sp, ["0,0 10,0 11,15 0,15"], [W_, WH, WL], G)                                            # grey primaries
    _recolour(sp, ["27,14 25,9 20,5 13,2 10,1.2 10,2.6 13,3.6 19.4,6.6 23.6,10.4 25.4,14.6"], [W_, WH], GH)  # grey leading edge
    sp.blob([E(29, 23, 2.4, 2.4)], W_, WH, WL)                                                         # feathered thigh
    sp.blob(["28,23.6 30,23.6 30,29 28,29"], Y, YH, YL)                                                # scaly front leg
    sp.blob(["30,20.6 33,19.8 36,18.4 37.6,19.4 34,22.4 31,23.6"], Y, YH, YL)                          # raised front claw
    sp.outline(OUT)
    for x0, y0, x1, y1 in ((24, 15, 5, 3), (23, 16, 4, 7), (21, 17, 7, 11)):                           # feather lines
        sp.img.line(x0, y0, x1, y1, hx(WL))
    for x0, y0, x1, y1 in ((10, 6, 4, 3), (10, 9, 5, 7)):
        sp.img.line(x0, y0, x1, y1, hx(GL))
    sp.img.rect(33, 7, 36, 7, hx(GL))                                                                  # stern brow
    sp.img.rect(35, 8, 36, 9, hx('#ffd83a'))                                                           # fierce eye
    sp.img.put(36, 9, hx('#12090c'))
    sp.img.put(36, 8, hx('#12090c'))
    sp.img.line(38, 11, 40, 11, hx(OUT))                                                               # beak line
    for x, y in ((31, 28), (32, 28), (31, 27), (38, 18), (38, 20), (37, 21)):                          # talons
        sp.img.put(x, y, hx('#2a1c18'))
    for x, y in ((14, 28), (16, 28), (20, 28)):                                                        # toes on the lion paws
        sp.img.put(x, y, hx(OUT))
    sp.img.line(18, 25, 26, 25, hx(LL))                                                                # belly line
    sp.img.line(16, 23, 18, 20, hx(LL))                                                                # haunch muscle
    for x, y in ((15, 18), (12, 19), (5, 16), (4, 18)):                                                # light on the fur
        if sp.img.get(x, y)[3] and sp.img.get(x, y) != hx(OUT):
            sp.img.put(x, y, hx(LH))

    def spark(x, y):                                                                                   # lightning zigzags on the feathers
        for dx, dy in ((0, 0), (-1, 1), (-2, 2), (-1, 2), (0, 2), (-1, 3), (-2, 4)):
            sp.img.put(x + dx, y + dy, hx('#ffe85a'))
        sp.img.put(x - 1, y + 2, hx('#ffffff'))

    spark(17, 5)
    spark(23, 10)
    spark(9, 8)
    sp.onto(s, 0, 0)
    return s


def cloud_pegasus():
    s = scenes.air(13, clouds=False)
    s.bands([(0, '#2f6cc8'), (8, '#3f7fd8'), (16, '#5290e0'), (24, '#6fa8ea')])
    scenes.cloud(s, 8, 32, 14)
    scenes.cloud(s, 40, 32, 14)
    scenes.cloud(s, 24, 34, 18, top='#f4f9ff', under='#c5daf2')
    for x0, y0, n in ((39, 15, 7), (41, 18, 5), (38, 25, 6), (1, 26, 4)):        # wind streaks
        s.rect(x0, y0, x0 + n, y0, '#d8ecff')

    W_, WH, WL = '#f4f6fb', '#ffffff', '#b9c4dc'
    SH, SHH, SHL = '#d6deec', '#e8eef8', '#a3afca'                               # far limbs, in shade
    B, BH, BL = '#6fb4f0', '#b8e0ff', '#3f7fc8'
    PB = '#cfe8fb'
    CL, CLH, CLL = '#e4eefb', '#ffffff', '#a9c0e4'                               # soft cloud
    GO, GOH, GOL = '#f2c230', '#ffe58a', '#c8901f'

    def layer(draw):
        sp = Sprite(48, 36, 0, 0, 1)
        draw(sp)
        sp.outline(OUT)
        sp.onto(s, 0, 0)
        return sp

    def far_wing(sp):
        sp.blob(["24,14 28,9 31,4 31.4,0.4 29,-0.4 27,1 27.6,3 25,3.6 26,5.6 23,7"], SH, SHH, SHL)
        _recolour(sp, [E(30, -1, 5, 5)], [SH, SHH], B)
        _recolour(sp, [E(30, -1, 5, 5)], SHL, BL)
    layer(far_wing)

    def tail(sp):
        puffs = [E(11.6, 16.8, 2.6, 2.3), E(8.2, 17.6, 2.9, 2.5), E(4.8, 19, 2.7, 2.3), E(2.2, 21.4, 2.2, 2), E(7.2, 20.8, 2.2, 1.8)]
        sp.blob(puffs, CL, CLH, CLL, hd=1, ld=2)
        for x, y in ((9, 18), (5, 20), (12, 17)):
            sp.img.put(x, y, hx(CLH))
        for x, y in ((7, 18), (3, 21), (10, 18)):
            sp.img.put(x, y, hx(CLL))
    layer(tail)

    def far_legs(sp):
        sp.blob(["29.4,19.4 32,18.8 35,21.6 33.4,23.2"], SH, SHH, SHL)          # foreleg reaching forward
        sp.blob(["15,21 17.4,21 18.4,25.4 16.6,26"], SH, SHH, SHL)              # hind leg
        sp.blob([E(34.6, 23, 1.2, 1), E(17.4, 26.4, 1.2, 1)], GO, GOH, GOL)
    layer(far_legs)

    def body(sp):
        sp.blob([E(22, 18, 8.5, 4.4)], W_, WH, WL, hd=2)
        sp.blob(["26,16 29,11 32,7.5 36,8 35,13 31,20"], W_, WH, WL)
        sp.blob(["33,6 33.6,2.6 35.4,5.6"], W_, WH, WL)
        sp.blob([E(35, 8.5, 2.8, 2.6), "34,6.5 39,8.6 41.6,10.6 41,12.6 37.6,12.6 33.6,10.6"], W_, WH, WL)
    layer(body)

    def near_legs(sp):
        sp.blob(["27,20 30,20 31.6,23.6 29.6,24.4", "29.6,23.4 31.6,24.2 30.2,27 28.4,26.4"], W_, WH, WL)   # foreleg folded
        sp.blob(["14.6,18 20,19 20,22.6 17.6,23.6 15,22.4", "16.6,22 18.6,22 22.6,25.2 21.4,26.4"], W_, WH, WL)  # hind leg tucked
        sp.blob([E(29.2, 27.2, 1.3, 1.1), E(22.4, 26.2, 1.3, 1.1)], GO, GOH, GOL)
    layer(near_legs)

    def mane(sp):
        puffs = [E(32.6, 5.4, 1.9, 1.7), E(30.4, 7.8, 2.2, 2), E(28.2, 10.8, 2.3, 2), E(26.2, 13.6, 2.2, 1.9), E(36.6, 5.6, 1.4, 1.1)]
        sp.blob(puffs, CL, CLH, CLL, hd=1, ld=2)
    layer(mane)

    def near_wing(sp):
        wing = "17,16 26,16 27.6,12 27,7 24,3 19,0.6 13,0 8,0.4 4,1.4 8,3 3,4.4 8,5.8 4,7.4 9,8.8 6,10.6 11,11.6 10,13.6 14,14.4"
        sp.blob([wing], W_, WH, WL)
        for x0, y0, x1, y1 in ((19, 13, 7, 6.8), (20, 10.6, 5, 3.8), (22, 7.6, 8, 1.6), (17, 15, 10, 11.8)):
            sp.line(x0, y0, x1, y1, WL)                                           # feather lines
        sp.line(25, 6, 16, 2.4, WL)                                               # row of coverts
        _recolour(sp, ["10,-1 14,-1 16,16 12,16"], [W_, WH], PB)                  # fading to sky blue
        _recolour(sp, ["0,-1 10,-1 12,16 0,16"], [W_, WH, PB], B)
        _recolour(sp, ["0,-1 10,-1 12,16 0,16"], WL, BL)
        sp.dots(((5, 1.5), (4, 4.5), (5, 7.6)), BH)
    layer(near_wing)

    s.put(36, 8, hx('#12090c'))                                                   # eye
    s.put(37, 8, hx('#12090c'))
    s.put(36, 7, hx('#ffffff'))
    s.put(40, 11, hx(WL))                                                         # nostril
    s.rect(38, 12, 40, 12, hx(WL))                                                # mouth
    return s


def sky_serpent():
    s = scenes.air(13, clouds=False)
    s.bands([(0, '#5d6aa6'), (7, '#7a78b4'), (13, '#a084b4'), (19, '#cf92a8'), (25, '#eaaa98'), (30, '#f4c8a2')])
    scenes.halo(s, 8, 27, 9, '#f6c0a0')                                            # dawn glow
    s.disc(8, 27, 3.6, hx('#fff0c8'))                                              # the rising sun
    for x0, y0, n in ((28, 3, 9), (31, 5, 5), (2, 6, 7)):
        s.rect(x0, y0, x0 + n, y0, '#9a90c4')
    scenes.cloud(s, 40, 31, 13, top='#f6dcd4', under='#d6a6b4')
    scenes.cloud(s, 6, 32, 12, top='#f6dcd4', under='#d6a6b4')
    scenes.halo(s, 41, 23, 5.5, '#f0c4c8')                                         # light round the pearl

    sp = Sprite(48, 36, 0, 0, 1)
    S, SH, SL = '#a9bfdc', '#e4eefa', '#6d85ad'
    HS, HSH, HSL = '#9cb2d4', '#d4e2f4', '#5c7299'
    LG, LGH, LGL = '#7d93bc', '#a9bfdc', '#4f6290'
    M, MH, ML = '#f4f6fb', '#ffffff', '#c4cad8'
    BE, BEL = '#ece2c6', '#c4b48e'
    A = '#e0b45a'

    nodes = [(1, 22, .9), (3, 18, 1.3), (6, 13.5, 1.8), (10, 10.5, 2.3), (14, 10, 2.7), (17.5, 12.5, 3.0),
             (20.5, 17, 3.2), (23.5, 22, 3.4), (27, 25, 3.5), (31, 24.5, 3.5), (34, 21, 3.3), (36, 16, 3.0), (37.5, 12, 2.8)]
    pts = []
    for (x0, y0, r0), (x1, y1, r1) in zip(nodes, nodes[1:]):
        for k in range(4):
            t = k / 4
            pts.append((x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, r0 + (r1 - r0) * t))
    pts.append(nodes[-1])

    def frame(i):
        a, b = pts[max(0, i - 1)], pts[min(len(pts) - 1, i + 1)]
        dx, dy = b[0] - a[0], b[1] - a[1]
        L = math.hypot(dx, dy) or 1
        dx, dy = dx / L, dy / L
        return dx, dy, dy, -dx

    tufts = []                                                                     # flowing white mane along the back
    for i in range(5, len(pts) - 2, 3):
        x, y, r = pts[i]
        dx, dy, nx, ny = frame(i)
        tufts.append([(x + nx * r * .4 + dx * 1.4, y + ny * r * .4 + dy * 1.4),
                      (x + nx * (r + 2.8) - dx * 2.6, y + ny * (r + 2.8) - dy * 2.6),
                      (x + nx * r * .4 - dx * 1.6, y + ny * r * .4 - dy * 1.6)])
    sp.blob(tufts, M, MH, ML)
    sp.blob(["2.4,19.6 -1,21 -1,26.6 1.4,23.6 2.6,25"], M, MH, ML)                  # tail tuft

    def limb(i, reach, fwd):
        x, y, r = pts[i]
        dx, dy, nx, ny = frame(i)
        rx, ry = x - nx * r * .3, y - ny * r * .3
        fx, fy = x - nx * (r + reach) + dx * fwd, y - ny * (r + reach) + dy * fwd
        ux, uy = fx - rx, fy - ry
        L = math.hypot(ux, uy)
        px_, py_ = -uy / L * 1.2, ux / L * 1.2
        sp.blob([[(rx + px_, ry + py_), (fx + px_, fy + py_), (fx - px_, fy - py_), (rx - px_, ry - py_)], E(fx, fy, 1.4)], LG, LGH, LGL)
        return fx, fy, ux / L, uy / L

    feet = [limb(15, 4.4, 2.4), limb(21, 4, 2.4), limb(37, 3.6, 1.6)]
    pf = limb(41, 4.2, .5)

    sp.blob([E(x, y, r) for x, y, r in pts], S, SH, SL, hd=1, ld=1)                # the long body
    for y, row in enumerate(sp.img.p):                                             # scale pattern
        for x, c in enumerate(row):
            if c == hx(S) and (x + 2 * y) % 5 == 0:
                row[x] = hx('#93abcc')
    belly = []
    for i, (x, y, r) in enumerate(pts):
        if r > 1.5:
            dx, dy, nx, ny = frame(i)
            belly.append(E(x - nx * r * .65, y - ny * r * .65, r * .45))
    _recolour(sp, belly, [S, SH, '#93abcc'], BE)
    _recolour(sp, belly, SL, BEL)
    for i in range(10, len(pts) - 3, 3):                                           # belly plates
        x, y, r = pts[i]
        dx, dy, nx, ny = frame(i)
        for k in (.4, .7, 1.0):
            qx, qy = sp.px(x - nx * r * k, y - ny * r * k)
            if sp.img.get(qx, qy) == hx(BE):
                sp.img.put(qx, qy, hx(BEL))

    # head
    sp.blob(["37,7.6 33.4,7 31.6,9 34,9.6 33,11.4 36.4,11"], M, MH, ML)           # mane tuft behind the head
    sp.line(38, 8, 35, 2, A)                                                       # antler rooted in the skull
    sp.line(36, 4, 38, 2, A)
    sp.blob([E(39.5, 9.6, 3.6, 3.2)], HS, HSH, HSL, ld=2)                          # skull
    sp.blob(["40,7.6 44.6,8 46.4,8.6 46.4,11.2 41,11.8"], HS, HSH, HSL)            # snout
    sp.blob([E(45.4, 9.4, 1.6, 1.5)], HS, HSH, HSL)                                # rounded nose
    sp.blob(["40,11.8 45.2,12 44,13.8 40,13.6"], HS, HSH, HSL)                     # jaw
    sp.blob(["40.4,13.2 42.6,13.6 41.4,15.8 39.6,14.6"], M, MH, ML)                # little beard

    fx, fy, ux, uy = pf                                                            # the pearl in the front claw
    px0, py0 = fx + ux * 2.2 + 1, fy + uy * 2.2 - .6
    sp.blob([E(px0, py0, 2.5)], '#e4ecfc', '#ffffff', '#a89cd8')
    sp.outline(OUT)

    sp.img.rect(40, 7, 43, 7, hx(OUT))                                             # stern brow
    sp.img.rect(41, 8, 42, 9, hx('#ffd84a'))                                       # eye
    sp.img.rect(42, 8, 42, 9, hx('#12090c'))
    sp.img.put(46, 9, hx(OUT))                                                     # nostril
    sp.img.line(41, 12, 45, 12, hx('#7a2a3a'))                                     # mouth
    sp.img.line(46, 8, 45, 5, hx('#f4d070'))                                       # long whiskers
    sp.img.line(45, 5, 47, 2, hx('#f4d070'))
    sp.img.line(46, 12, 45, 15, hx('#f4d070'))
    sp.img.line(45, 15, 42, 17, hx('#f4d070'))
    for fx2, fy2, ux2, uy2 in feet:                                                # spread gold claws
        cx, cy = round(fx2 + ux2 * 1.8), round(fy2 + uy2 * 1.8)
        sp.img.put(cx - 1, cy, hx(A))
        sp.img.put(cx + 1, cy, hx(A))
        sp.img.put(cx, cy + 1, hx(A))
    pcx, pcy = round(px0), round(py0)
    sp.img.put(pcx - 1, pcy - 1, hx('#ffffff'))                                    # pearl shine
    sp.img.put(pcx + 1, pcy + 1, hx('#f0b8d0'))
    sp.img.put(round(fx), round(fy) + 1, hx(A))
    sp.onto(s, -1, 0)
    scenes.cloud(s, 22, 29, 8, top='#f6dcd4', under='#d6a6b4')                     # a wisp it flies through
    return s


def gale_kitsune():
    s = scenes.air(5, 'dusk')
    for x0, y0, n in ((2, 4, 6), (36, 3, 8), (40, 6, 4), (0, 13, 5)):                    # wind streaks
        s.rect(x0, y0, x0 + n, y0, '#b48ac8')
    for x, y, c1, c2 in ((29, 3, '#f0a040', '#b8602a'), (45, 17, '#9ad06a', '#5a8a3a'), (29, 31, '#f0a040', '#b8602a'), (23, 6, '#e8c050', '#a8802a')):
        s.dots(((x, y), (x + 1, y - 1)), c1)                                              # spinning leaves
        s.put(x + 1, y, c2)
        s.put(x - 1, y + 1, c2)

    W_, WH, WL = '#f4f0fa', '#ffffff', '#c8b8e0'
    LV, LVH, LVL = '#d8c8f0', '#efe6ff', '#a894cc'
    BL, BLH, BLL = '#7ac8f4', '#bfe8ff', '#3f8ad0'

    def tail(p0, p1, p2, c):
        t_sp = Sprite(48, 36, 0, 0, 1)
        allp, tip = [], []
        for i in range(25):
            t = i / 24
            x = (1 - t) ** 2 * p0[0] + 2 * (1 - t) * t * p1[0] + t * t * p2[0]
            y = (1 - t) ** 2 * p0[1] + 2 * (1 - t) * t * p1[1] + t * t * p2[1]
            r = 0.8 + 1.7 * math.sin(math.pi * t * .85)
            allp.append(E(x, y, r, r))
            if t >= .76:
                tip.append(E(x, y, r + .4, r + .4))
        dx, dy = p2[0] - p1[0], p2[1] - p1[1]
        n = math.hypot(dx, dy)
        ex, ey = p2[0] + dx / n * 2.0, p2[1] + dy / n * 2.0
        allp.append(E(ex, ey, .9, .9))
        tip.append(E(ex, ey, 1.3, 1.3))
        t_sp.blob(allp, c[0], c[1], c[2])
        for frm, to in ((c[0], BL), (c[1], BLH), (c[2], BLL)):
            _recolour(t_sp, tip, frm, to)
        t_sp.outline(OUT)
        t_sp.onto(s, 0, 0)

    W3 = (W_, WH, WL)
    L3 = (LV, LVH, LVL)
    tail((21, 19), (17, 28), (12, 31), L3)                                               # outer tails first
    tail((21, 14), (19, 5), (11, 3), L3)
    tail((20, 18), (12, 23), (6, 26), W3)
    tail((20, 15), (13, 7), (6, 8), W3)
    tail((20, 17), (11, 18), (5, 20), L3)
    tail((20, 16), (12, 12), (5, 14), W3)

    sp = Sprite(48, 36, 0, 0, 1)
    sp.blob(["24,18 27,19.5 23.5,24 19.5,27.5 18,26.4 21,22.5"], LV, LVH, LVL)            # far hind leg
    sp.blob(["30,17 33,18 39,23 40,25 38.5,25.5 31,20"], LV, LVH, LVL)                   # far front leg
    sp.blob(["19,17.5 21.5,13 27,11 32,9.6 36,11.6 37,16 34,19.6 28,20.8 22,21 19.4,20"], W_, WH, WL, hd=2)   # arched leaping body
    _recolour(sp, ["21,19.6 28,19.6 33,18.6 33,22 21,22"], [W_, WH], WL)                 # lavender belly
    sp.blob(["21.5,17 25,19 20,24 15.5,27 14,26 17.5,22"], W_, WH, WL)                   # near hind leg kicked back
    sp.blob(["32,16 35,17 42,21 43.5,23 42,24 40,22.5 33,19.5"], W_, WH, WL)             # near front leg reaching
    sp.blob(["31,11 34,7 39,8 38,15.5 33,15"], W_, WH, WL)                               # neck
    sp.blob(["33.8,14 37.6,14.4 38.6,17.8 37,17 36.6,19.6 35,18.2 33.6,19.6 33.4,17"], LV, LVH, LVL)   # fluffy chest ruff
    sp.blob(["34.2,8 34.2,2 37.6,6.4", "37,7 39.6,1.6 40.8,7.6"], W_, WH, WL)            # ears
    sp.blob([E(38.2, 10, 4.2, 3.7)], W_, WH, WL)                                         # head
    sp.blob(["39.4,8.8 44.8,11.4 44.4,13.2 39.4,13.8"], W_, WH, WL)                      # snout
    _recolour(sp, [E(36, 13.4, 2.4, 1.3)], [W_, WH], LV)                                 # cheek ruff
    sp.outline(OUT)
    for x, y in ((35, 4), (35, 5), (39, 4), (39, 5)):
        sp.img.put(x, y, hx('#c890d8'))                                                  # inside of the ears
    sp.img.put(39, 10, hx('#12090c'))                                                    # narrow fox eye
    sp.img.put(40, 10, hx('#12090c'))
    sp.img.put(40, 9, hx('#3f8ad0'))
    sp.img.put(44, 11, hx(OUT))                                                          # nose
    sp.img.put(44, 12, hx(OUT))
    sp.img.line(41, 13, 43, 13, hx(LVL))                                                 # mouth line
    sp.img.put(37, 7, hx('#ffffff'))                                                     # glowing forehead mark
    for dx, dy in ((1, 0), (-1, 0), (0, -1), (0, 1)):
        sp.img.put(37 + dx, 7 + dy, hx('#7ae8ff'))
    for x, y in ((25, 13), (29, 12), (22, 15)):                                          # fur tufts along the back
        sp.img.put(x, y, hx(LV))
    for x, y in ((43, 23), (42, 23), (39, 25), (14, 26), (15, 26), (18, 27), (19, 27)):  # blue-tipped paws
        if sp.img.get(x, y)[3] and sp.img.get(x, y) != hx(OUT):
            sp.img.put(x, y, hx(BL))
    sp.onto(s, 0, 0)

    curl = [".###.",
            "#...#",
            "#.#.#",
            "#..#.",
            ".#..."]

    def swirl(x0, y0, n, c):                                                             # a little curl of wind with a trailing streak
        for gy, row in enumerate(curl):
            for gx, ch in enumerate(row):
                if ch == '#':
                    s.put(x0 + gx, y0 + gy, c)
        s.rect(x0 - n, y0 + 4, x0, y0 + 4, c)

    swirl(41, 26, 6, '#eef6ff')                                                          # wind round the front paws
    swirl(15, 29, 4, '#eef6ff')                                                          # and the hind paws
    return s


def hover_kestrel():
    s = scenes.air(11)
    sp = Sprite(48, 36, 0, 0, 1)
    R, RH, RL = '#b8602e', '#d8834a', '#7f3c1c'
    K, KH, KL = '#3a2a26', '#5c4840', '#1f1614'
    G, GH, GL = '#8a93a8', '#b3bccc', '#5f677c'
    C, CH, CL = '#f3dfb8', '#fff4dc', '#d0b488'
    Y = '#f2c230'
    far = "27,13 22,8 16,4 10,1.5 5,0.6 4,2 7,3.4 6,5 9,6.2 9,8 13,10 17,13.4 22,17"
    sp.blob([far], C, CH, CL)                                                                          # far wing, pale underside
    _recolour(sp, ["0,0 11,0 12,10 0,10"], [C, CH, CL], '#bfae96')                                    # greyer tip
    for x0, y0, x1, y1 in ((12, 4, 11, 8), (15, 5, 14, 10), (18, 7, 17, 12), (21, 9, 20, 14)):        # bars under the wing
        sp.line(x0, y0, x1, y1, CL)
    tail = "22,19.5 19,21 14,23 9.6,24.6 6.4,27 5.6,29.6 7.6,32.2 11,33.2 14.4,32.4 18,28.6 22.6,24"
    m = sp.blob([tail], G, GH, GL)                                                                     # fanned tail
    for x, y in m:
        d = math.hypot(x + .5 - 21, y + .5 - 23)
        if d >= 13.6:
            sp.img.p[y][x] = hx('#f4f4f8')                                                             # white tip
        elif d >= 11.6:
            sp.img.p[y][x] = hx(K)                                                                     # black band
    for a in (-.35, .05, .45):                                                                         # feather lines
        sp.line(21, 23, 21 - 11 * math.cos(a + .55), 23 + 11 * math.sin(a + .55), GL)
    sp.blob(["33,12 35,15 33,20 28,23 23,24 20,22 21,18 25,15 29,13"], C, CH, CL, hd=2)            # body
    _recolour(sp, ["20,16 27,12 25,18 21,22"], [C, CH, CL], R)                                        # rusty back
    for f in ("23,1.4 15,0.2 11,0.4 12.6,1.6 20,3.6", "21,3 14,2.8 11,3.6 13,4.8 20.4,5.8",
              "20.6,5.2 15,5.8 13,7 15,7.8 21,7.8", "21,7.4 17,8.6 15.6,9.8 18,10.2 22,9.6"):
        sp.blob([f], K, KH, KL)                                                                        # long dark primaries, fanned
    near = "31,13 31,9 29,5 26,2.4 22.4,1.4 20.4,3.6 20.6,6 21,8.4 21.6,10.4 21,11.6 23,14.4 25,17"
    sp.blob([near], R, RH, RL)                                                                         # near wing, raised: rusty coverts
    _recolour(sp, ["21,9 23,8.6 25.4,13.6 24,16 21,12"], [R, RH, RL], RL)                              # shade on the trailing feathers
    sp.blob([E(34.6, 10.4, 4, 3.6)], G, GH, GL)                                                       # grey head
    _recolour(sp, ["35,11 38.6,11 38,14 35,14"], [G, GH, GL], '#f4ecdc')                              # pale cheek
    sp.blob(["37.6,8.6 39.6,9.2 40.6,10.6 40.4,12.6 38.6,11.6 37.6,11.6"], '#3f4a5c', '#6a7488', '#2a3040')   # hooked beak
    sp.blob(["28.6,22 30.6,22 30.6,25 28.6,25"], Y)                                                    # legs
    sp.outline(OUT)
    for x, y in ((22, 3), (25, 5), (23, 7), (27, 8), (25, 10), (28, 11), (22, 13)):                   # black spots on the back
        sp.img.put(x, y, hx(K))
    for x, y in ((31, 15), (29, 17), (32, 18), (27, 19), (30, 20), (25, 21), (33, 15)):               # spotted chest
        sp.img.put(x, y, hx('#6b3a20'))
    for (x0, y0), (x1, y1) in (((19, 3), (13, 2)), ((19, 5), (13, 4)), ((19, 7), (15, 7)), ((20, 9), (17, 9))):
        sp.img.line(x0, y0, x1, y1, hx(KL))                                                            # gaps between the primaries
    sp.img.put(36, 9, hx(Y))                                                                           # eye with its yellow ring
    sp.img.put(37, 9, hx('#12090c'))
    sp.img.put(37, 8, hx(Y))
    sp.img.line(36, 11, 36, 13, hx(K))                                                                 # moustache stripe
    sp.img.put(38, 9, hx(Y))                                                                           # yellow cere
    sp.img.put(40, 12, hx(OUT))
    sp.onto(s, 0, 1)
    for x0, y0, n in ((41, 17, 6), (43, 20, 4), (0, 14, 4), (36, 28, 8), (1, 20, 3), (39, 4, 6)):      # wind lines
        s.rect(x0, y0, x0 + n, y0, '#ffffff')
    return s


def cyclone_harrier():
    s = scenes.air(12, clouds=False)
    s.bands([(0, '#4a5f82'), (7, '#566c8e'), (14, '#64799a'), (21, '#7388a6')])                     # a windy grey-blue sky
    for x0, y0, n in ((28, 3, 9), (31, 5, 5), (2, 10, 6), (38, 9, 7), (20, 26, 5), (1, 22, 4)):         # wind streaks
        s.rect(x0, y0, x0 + n, y0, '#8fa2bc')
    for x in range(48):                                                                                # grass bending in the wind
        top = 29 + round(math.sin(x * .7) * .8)
        s.rect(x, top, x, 35, '#4c7438')
        if x % 3 == 0:
            s.put(x + 1, top - 1, '#6a9446')
            s.put(x + 2, top - 2, '#6a9446')
        if x % 4 == 1:
            s.put(x, 32 + x % 3, '#3a5a2c')
    for i, (cy, rx) in enumerate(((31, 1.5), (28.6, 2.4), (26.2, 3.4), (23.8, 4.4), (21.4, 5.4))):   # the little whirlwind: rings widening upwards
        cx = 36 + (.6 if i % 2 else -.4)
        for t in range(60):
            a_ = t / 60 * 6.283
            x, y = cx + math.cos(a_) * rx, cy + math.sin(a_) * rx * .32
            if math.sin(a_) > 0:
                s.put(int(x), int(round(y)), '#dbe5f0')
            elif t % 3 == 0:
                s.put(int(x), int(round(y)), '#9fb2c8')
    for x, y, c in ((31, 21, '#e0b84a'), (41, 21, '#7fb04a'), (32, 24, '#a8642a'), (40, 24, '#e0b84a'), (34, 27, '#7fb04a'),
                    (37, 29, '#a8642a'), (29, 19, '#7fb04a'), (42, 19, '#a8642a'), (38, 26, '#e0b84a'), (35, 22, '#a8642a')):
        s.put(x, y, c)                                                                                 # leaves caught in it
        s.put(x + 1, y - 1 if x % 2 else y, c)
    for x, y in ((41, 20), (42, 19), (43, 18), (43, 17), (42, 16), (41, 16)):                         # a gust curling up from it
        s.put(x, y, '#dbe5f0')
    sp = Sprite(48, 36, 0, 0, 1)
    G, GH, GL = '#aeb6c4', '#e2e7ee', '#7a8496'
    W_, WH, WL = '#eef0f4', '#ffffff', '#c2c8d4'
    K, KH, KL = '#24222c', '#45424f', '#141218'
    far = "27,13 22,9 16,5.5 10,3 5,2 2,2.4 4,3.6 2.6,4.6 5.6,5.6 4.6,6.6 8,7.6 13,10 18,12.6 22,14.6"
    sp.blob([far], G, GH, GL)                                                                          # far wing, raised
    _recolour(sp, ["0,0 9,0 10,9 0,9"], [G, GH, GL], K)                                                # black tip
    tail = "18,12.6 18,16.4 12,17.4 6,18.4 3.6,17.4 3,14.6 4.6,12 12,12.2"
    sp.blob([tail], '#8a92a2', '#b4bbc8', '#5f6676')                                                   # long barred tail
    _recolour(sp, ["16,10 19,10 19,19 16,19"], [G, GH, GL], W_)                                       # white rump
    sp.blob([E(24, 15.6, 8, 3.6)], G, GH, GL, hd=2)                                                    # body
    _recolour(sp, ["16,16.6 31,16 31,20 16,20"], [G, GH, GL], W_)                                     # white belly
    sp.blob([E(33, 12.8, 3.6, 3.3)], G, GH, GL)                                                        # head
    sp.blob(["35.6,11.4 37.8,12.4 37.6,15 35.6,14"], '#3a3a48', '#62647a', '#20202a')                  # hooked beak
    _recolour(sp, ["8,7.6 13,10 18,12.6 22,14.6 22.4,12.8 18,10.8 13,8.2 8.6,6"], [G, GH, GL], '#6c7486')   # dark trailing edge
    near = "29,16 24,20 18,24 12,27 7,29 3,30 5,28.4 2.6,27.6 5.6,26.4 4,25.4 8,24 13,20.4 18,17 23,15"
    sp.blob([near], G, GH, GL)                                                                         # near wing, dipped low
    _recolour(sp, ["0,22 10,22 10,32 0,32"], [G, GH, GL], K)                                           # black tip
    _recolour(sp, ["8,24 13,20.4 18,17 23,15 23.6,16.4 18.6,18.6 13.6,21.8 8.6,25.4"], [G, GH, GL], '#6c7486')
    sp.erase(["0,3.4 6.4,3.6 6.4,4.4 0,4.2", "0,26.6 6.4,26.8 6.4,27.6 0,27.4"])                       # gaps between the long finger feathers
    sp.outline(OUT)
    sp.img.put(34, 12, hx('#ffd83a'))                                                                  # yellow eye
    sp.img.put(35, 12, hx('#12090c'))
    sp.img.put(35, 11, hx('#f2c230'))                                                                  # cere
    sp.img.put(37, 15, hx(OUT))
    for x0, y0, x1, y1 in ((12, 8, 10, 10), (15, 9, 13, 11), (18, 11, 16, 13)):                       # feather lines
        sp.img.line(x0, y0, x1, y1, hx(GL))
    for x0, y0, x1, y1 in ((12, 23, 11, 25), (15, 21, 14, 23), (18, 19, 17, 21)):
        sp.img.line(x0, y0, x1, y1, hx(GL))
    for x, y in ((31, 11), (32, 10), (32, 14), (33, 15)):                                            # pale facial ruff
        sp.img.put(x, y, hx(GH))
    for x in (6, 9, 12):                                                                               # bars on the tail
        sp.img.line(x, 13, x - 1, 17, hx('#5f6676'))
    for x, y in ((31, 13), (32, 13), (31, 14)):                                                        # the rim of the owl-like face
        sp.img.put(x, y, hx(GL))
    sp.onto(s, 0, 0)
    return s


def harpy_eagle():
    s = scenes.air(13, clouds=False)
    s.bands([(0, '#8fa8a2'), (8, '#9fb5ae'), (16, '#b0c3bb'), (24, '#c0d0c8')])                       # a high misty cloud forest
    for cx, cy, r, c in ((4, 14, 7, '#7d9890'), (15, 12, 5, '#7d9890'), (40, 11, 7, '#7d9890'), (47, 14, 5, '#7d9890'),
                         (2, 22, 8, '#6a877d'), (12, 23, 6, '#6a877d'), (38, 21, 7, '#6a877d'), (47, 23, 6, '#6a877d')):
        s.disc(cx, cy, r, c, ry=r * .7)                                                                # rows of tree crowns in the mist
    for x0, y0, n in ((0, 17, 14), (30, 16, 18), (0, 26, 20), (34, 26, 14)):                           # mist lying between them
        s.rect(x0, y0, x0 + n, y0 + 1, '#c9d8d2')
        scenes.dith(s, x0 + 1, y0 + 2, x0 + n - 1, y0 + 2, '#c9d8d2')
    for x0, y0, n in ((36, 4, 7), (39, 6, 4), (2, 6, 5)):                                              # wind
        s.rect(x0, y0, x0 + n, y0, '#e4eeea')
    _paint(s, ["0,29 20,28.4 48,29.6 48,33 20,32 0,32.6"], '#5a3f2c')                                  # the branch
    _paint(s, ["0,29 20,28.4 48,29.6 48,30.4 20,29.4 0,30"], '#7a5a3e')
    _paint(s, ["0,32 20,31.4 48,32.4 48,33 20,32 0,32.6"], '#3c2a1e')
    s.rect(0, 33, 47, 35, '#8fa89c')
    for x, y in ((2, 28), (3, 28), (8, 28), (40, 29), (41, 28), (45, 29), (14, 28)):                   # moss
        s.put(x, y, '#6f9a4a')
    sp = Sprite(48, 36, 0, 0, 1)
    D, DH, DL = '#353845', '#575c6e', '#1e2028'
    G, GH, GL = '#7c8293', '#a8aebd', '#555a68'
    W_, WH, WL = '#eeeef0', '#ffffff', '#c2c4cc'
    Y, YH, YL = '#f2c230', '#ffe27a', '#c08a1e'
    sp.blob(["17,21 21,23 16,33 11.4,33 12,28"], D, DH, DL)                                            # long tail
    sp.blob(["27,10 31,13 32,17 31,22 28,26 23,27 18,24 17,18 19,12 23,10"], W_, WH, WL, hd=2)      # body
    _recolour(sp, ["17,9 33,9 33,15.4 17,16"], [W_, WH, WL], D)                                       # black chest band
    sp.blob(["23,22 28,21.6 29.6,26.6 24,27.6"], W_, WH, WL)                                           # feathered thigh
    sp.blob(["26.4,25 30,25 30.6,28.4 26.8,28.4"], Y, YH, YL)                                                # bare yellow leg
    sp.blob(["28,27.4 34.6,27.6 35,29.6 28,29.6", "28,29 31,29.6 33,31 32,32.4 28,31", "28.6,27.4 28.6,29.6 23.4,29.8 23,27.8"], Y, YH, YL)                                                # huge toes on the branch
    wing = "24,12 20,7 15,5 10,5.6 7,9 5,15 4,21 5.6,26 8,23 9,27 11.6,22 13.6,25.6 15,20 18,20 22,17"
    sp.blob([wing], D, DH, DL)                                                                         # near wing, half raised
    sp.blob(["22.6,6.4 19.6,1.2 21.8,1 25.4,4.2", "25.4,4.6 24.8,0.8 27,0.6 28.4,4.6"], G, GH, GL)                               # split crest
    sp.blob([E(29, 8, 5, 4.2)], G, GH, GL)                                                             # big slate grey head
    sp.blob(["32.6,6 36,6.6 38,9 37.6,12 36,10.6 33,10.6"], '#2a2a32', '#4e4e5c', '#16161c')           # heavy hooked beak
    sp.outline(OUT)
    for x0, y0, x1, y1 in ((10, 9, 8, 20), (13, 8, 11, 19), (16, 8, 14, 18)):                         # grey bars on the wing
        sp.img.line(x0, y0, x1, y1, hx(G))
    for x, y in ((24, 23), (26, 23), (25, 25), (27, 24)):                                              # bars on the thigh
        sp.img.put(x, y, hx(D))
    for x, y in ((35, 28), (36, 29), (36, 30), (35, 31), (33, 32), (33, 33), (32, 34), (22, 29), (21, 30), (21, 31)):
        sp.img.put(x, y, hx('#16161c'))                                                                # long black talons hooked round the branch
    sp.img.line(29, 29, 31, 30, hx(YL))                                                                # the toes apart
    for x, y in ((31, 28), (33, 28), (25, 28)):                                                        # scales
        sp.img.put(x, y, hx(YL))
    sp.img.line(21, 2, 23, 5, hx(GL))                                                                  # a dark line in each crest feather
    sp.img.line(26, 2, 26, 4, hx(GL))
    for x, y in ((6, 8), (5, 9), (4, 11)):                                                             # feathers lifted by the wind
        sp.img.put(x, y, hx(DH))
    for x, y in ((30, 6), (31, 5), (32, 5), (30, 8), (31, 9), (32, 9)):                                # pale facial disc round the eye
        sp.img.put(x, y, hx(GH))
    sp.img.put(31, 7, hx('#12090c'))                                                                   # dark fierce eye
    sp.img.put(32, 7, hx('#12090c'))
    sp.img.put(31, 6, hx(DL))
    sp.img.put(32, 6, hx(DL))
    sp.img.put(32, 7, hx('#f4f1ff'))
    for x, y in ((31, 20), (32, 18), (30, 23), (17, 13)):                                              # feathers ruffled by the wind
        sp.img.put(x + 1, y, hx(W_ if x > 20 else D))
    sp.onto(s, 0, 0)
    return s


def thunderbird():
    s = scenes.air(5, 'storm')
    s.bands([(0, '#4a5278'), (8, '#545d84'), (16, '#5e6890'), (24, '#68729a'), (31, '#727ca2')])   # slate rain sky
    for cx, cy, r, c in ((42, 3, 12, '#3a4166'), (30, 0, 8, '#3a4166'), (6, 34, 12, '#3a4166'), (44, 34, 11, '#3a4166'),
                         (43, 1.6, 9, '#2e3456'), (45, 35, 8, '#2e3456'), (5, 35, 8, '#2e3456')):
        s.disc(cx, cy, r, c, ry=r * .55)                                                # dark rain clouds
    for x0, y0 in ((44, 13), (40, 19), (46, 23), (36, 26), (3, 22), (30, 4)):           # slanting rain
        for i in range(3):
            s.put(x0 - i, y0 + i * 2, '#7e88ae')
    Y = '#ffe14a'
    K, KH, KL = '#2a2846', '#55528a', '#18162c'
    B, BH, BL = '#3a62cc', '#6c96f0', '#22388a'
    N, NH, NL = '#22306e', '#3a4c9a', '#141c48'
    FB, FBH, FBL = '#2a4596', '#4566c0', '#18296a'

    sp = Sprite(48, 36, 0, 0, 1)
    far = "27,13 22,8 17,4 11,1 5,0 8,2.6 4,3 9,5 6,6.6 12,8 18,12 20,14"
    sp.blob([far], FB, FBH, FBL)                                                        # far wing raised behind
    _recolour(sp, ["0,-1 11,-1 11,9.5 0,9.5"], [FB, FBH, FBL], K)                       # its dark tip
    for a, b in (((24, 12), (19, 9)), ((19, 9), (20, 8)), ((20, 8), (14, 5)), ((14, 5), (15, 4)), ((15, 4), (12, 3))):
        sp.line(a[0], a[1], b[0], b[1], Y)
    sp.blob(["13,15 3,12 1,14 2,17 1,20 4,21 13,19"], K, KH, KL)                         # fanned tail
    sp.line(12, 16, 3, 14, Y)
    sp.line(12, 18, 3, 19, Y)
    sp.blob([E(23, 16, 10, 4.5)], N, NH, NL, hd=2)                                      # body
    sp.blob(["30,13 34,10 38,12 36,18 30,19"], K, KH, KL)                               # neck
    sp.blob(["33,10 29,7 32,8.6 31,5.6 35,9"], K, KH, KL)                               # swept crest
    sp.blob([E(36, 12.6, 4.6, 4.1)], K, KH, KL)                                         # head
    sp.blob(["39.5,10.6 44,11.4 46,13.4 46,16 44.6,14.6 42.6,14.2 39.5,15"], '#d4d0e2', '#f6f4fc', '#8a86a0')   # hooked beak
    sp.outline(OUT)
    sp.img.rect(37, 11, 38, 12, hx(Y))                                                  # glowing eye
    sp.img.put(38, 11, hx('#ffffff'))
    sp.img.put(36, 12, hx('#ffb03a'))
    sp.img.rect(36, 10, 38, 10, hx(OUT))                                                # fierce brow
    sp.img.line(40, 13, 44, 13, hx('#8a86a0'))                                          # beak seam
    sp.onto(s, 0, 0)

    wg = Sprite(48, 36, 0, 0, 1)
    near = "21,15 31,15 33,18 30,23 25,28 19,32 13,35 10,34.6 12,32.6 8,33 11,30.6 7,30.6 12,27 17,22 19,18"
    wg.blob([near], B, BH, BL, hd=2)                                                    # near wing sweeping down
    _recolour(wg, ["0,27.5 24,27.5 24,36 0,36"], [B, BH, BL], K)                        # dark flight feathers
    for a, b in (((29, 17), (24, 21)), ((24, 21), (27, 22)), ((27, 22), (20, 26)), ((20, 26), (23, 27)), ((23, 27), (16, 31))):
        wg.line(a[0], a[1], b[0], b[1], Y)                                              # lightning zigzag
    wg.outline(OUT)
    wg.onto(s, 0, 0)

    def bolt(pts):
        for (ax, ay), (bx, by) in zip(pts, pts[1:]):
            s.line(ax, ay, bx, by, '#ffe85a')
        s.put(pts[1][0], pts[1][1], '#ffffff')

    bolt([(6, 31), (4, 32), (5, 33), (1, 35)])                                          # crackling off the wing tips
    bolt([(4, 1), (2, 3), (3, 4), (0, 7)])
    return s


def holly_robin():
    s = scenes.air(14, clouds=False)
    s.bands([(0, '#0b1030'), (5, '#121a42'), (10, '#1a2654'), (15, '#26386a'), (20, '#34497e')])   # winter evening
    for x in range(48):                                                                                # faint aurora
        yg = 4.2 + 1.4 * math.sin(x * .22 + 2) + .5 * math.sin(x * .1)
        for y in range(0, 11):
            d = y - yg
            if abs(d) < .7:
                s.put(x, y, '#2f9a80' if (x + y) % 2 == 0 else '#22606a')
            elif 0 < d < 3 and x % 3 != 1 and (x + y) % 2 == 0:
                s.put(x, y, '#1a3a5c')
    scenes.halo(s, 12, 11, 8.4, '#2c3e70')                                                            # moon glow
    scenes.ell(s, 12, 11, 5.4, 5.4, '#e8eef8')                                                         # full moon
    for x, y in ((10, 9), (13, 12), (14, 8)):
        s.put(x, y, '#c8d2e6')
    for x, y in ((3, 2), (23, 1), (40, 1), (45, 12), (34, 5), (2, 17), (21, 7)):                       # stars
        s.put(x, y, '#c8d8ff')
    for px_, top in ((3, 15), (8, 18), (38, 17), (44, 14)):                                            # far firs, snow on their boughs
        scenes.poly(s, [(px_ + .5, top), (px_ - 3.5, 26), (px_ + 4.5, 26)], '#18275a')
        for dy, dx in ((3, 0), (6, -1), (6, 2), (9, -2), (9, 1)):
            s.put(px_ + dx, top + dy, '#6a82b8')
    for x in range(48):                                                                                # snowy hills, pale so the holly stands out
        h = int(25 - 1.6 * math.sin(x * .19 + .6) - .8 * math.sin(x * .41))
        s.rect(x, h, x, 35, '#9cb2da')
        s.put(x, h, '#d8e4f6')
        if (x * 5) % 7 < 3:
            s.put(x, h + 1, '#c0d0ec')
        if (x * 7) % 11 < 2:
            s.put(x, h + 4 + x % 3, '#86a0cc')

    def stamp(sp):
        for y in range(36):
            for x in range(48):
                if sp.img.p[y][x][3]:
                    s.put(x, y, sp.img.p[y][x])

    L, LD, LL, LS = '#1f6e3e', '#2e8a4c', '#0f3c22', '#a8eab4'

    def leaf(sp, x0, y0, x1, y1, w=1.0):
        """A spiky holly leaf from its stalk (x0, y0) to its tip (x1, y1): three points a side."""
        dx, dy = x1 - x0, y1 - y0
        n = math.hypot(dx, dy)
        nx, ny = -dy / n, dx / n
        prof = ((.12, 1.0), (.26, 2.5), (.40, 1.3), (.56, 2.7), (.70, 1.3), (.84, 2.1), (.93, .8))
        pts = [(x0, y0)] + [(x0 + dx * t + nx * v * w, y0 + dy * t + ny * v * w) for t, v in prof] + [(x1, y1)]
        pts += [(x0 + dx * t - nx * v * w, y0 + dy * t - ny * v * w) for t, v in reversed(prof)]
        m = sp.blob([pts], L, None, LL)
        up = 1 if ny < 0 else -1                                                                       # the half facing the sky is lit
        for x, y in m:
            if ((x + .5 - x0) * nx + (y + .5 - y0) * ny) * up > .4 and sp.img.p[y][x] == hx(L):
                sp.img.p[y][x] = hx(LD)
        sp.line(x0 + dx * .1, y0 + dy * .1, x0 + dx * .85, y0 + dy * .85, LL)
        sx, sy = x0 + dx * .42 + nx * up * 1.3, y0 + dy * .42 + ny * up * 1.3                          # glossy shine
        sp.img.put(int(sx), int(sy), hx(LS))
        sp.img.put(int(sx + dx / n), int(sy + dy / n), hx(LS))

    def berries(sp, pts):
        for x, y in pts:
            sp.disc(x, y, 1.5, '#c81826')
        for x, y in pts:
            sp.img.put(int(x) + 1, int(y) + 1, hx('#8a0c1c'))
            sp.img.put(int(x) - 1, int(y) - 1, hx('#ffb0b0'))
            sp.img.put(int(x), int(y) - 1, hx('#f04048'))

    def snow(y0, x0, x1, lumps):
        """Snow lying on the branch: a white cap with a bluish underside."""
        for x in range(x0, x1):
            y = round(y0(x))
            k = 1 if x % 7 in lumps else 0
            s.rect(x, y - 1 - k, x, y, '#ffffff')
            s.put(x, y + 1, '#c4d4ee')
            s.put(x, y - 2 - k, '#0a0c1c')

    def top(x):
        return 32.4 - x * (3 / 48)

    back = Sprite(48, 36, 0, 0, 1)                                                                     # holly behind the bird
    back.poly(_pts("0,32.6 48,29.6 48,32.6 0,35.8"), '#5a3a24')                                        # the branch
    back.poly(_pts("0,34.6 48,31.6 48,32.6 0,35.8"), '#3a2416')
    back.poly(_pts("37,30 42,25 44,25.4 39.4,30.2"), '#5a3a24')                                        # a twig rising at the right
    leaf(back, 42, 26, 46.6, 17.4)
    leaf(back, 40.4, 27.4, 34.6, 21.6, .9)
    leaf(back, 44, 29.4, 50, 26)
    leaf(back, 6, 32.4, 0, 27.4, .9)
    leaf(back, 9, 33, 4, 37, .85)
    berries(back, ((40, 26.6), (42.6, 27.6), (39.4, 29.4), (45.4, 24.6)))
    back.outline('#0a0c1c')
    stamp(back)
    snow(top, 0, 48, (1, 2, 3))

    sp = Sprite(48, 36, 0, 0, 1)
    O, OH, OL = '#7c6a42', '#a48e5e', '#4e4228'                                                       # olive-brown back
    R, RH, RL = '#ee5c24', '#ff9452', '#b43816'                                                       # orange-red breast
    W_, WL = '#f2eadc', '#c8bca6'                                                                     # pale belly
    G = '#8e9ab4'                                                                                     # the grey-blue band round the red
    sp.blob(["11.6,18.4 4.6,12.8 2.4,14.6 2.8,17 10.6,23.6"], '#6a5a38', '#8e7a50', '#40361f')           # tail, cocked up
    body = sp.blob([E(21.4, 19, 12.4, 9), E(30.4, 10.6, 7, 6.4), E(30, 17.6, 7, 7.8)], O, OH, OL, hd=1, ld=2)   # plump body, big head

    def edge(v):                                                                                       # where the red ends towards the back
        pts = ((3, 40), (5, 36.4), (6.6, 32.6), (8, 29.4), (10, 26.6), (13, 24.8), (16, 24.2), (19, 24.4), (22, 25.4), (25, 27.6), (28, 31))
        for (v0, u0), (v1, u1) in zip(pts, pts[1:]):
            if v0 <= v <= v1:
                return u0 + (u1 - u0) * (v - v0) / (v1 - v0)
        return 99
    for x, y in body:
        u, v = x + .5, y + .5
        if u > edge(v):
            sp.img.p[y][x] = hx(R)                                                                     # orange face and breast
        elif v > 22.4 - (u - 16) * .1 and u > 14.6:
            sp.img.p[y][x] = hx(W_ if v < 26.6 else WL)                                                # pale belly
    for x, y in body:                                                                                  # light and shade on the red
        if sp.img.p[y][x] == hx(R):
            if (x - 1, y - 1) not in body or (x, y - 1) not in body or (x - 1, y - 2) not in body:
                sp.img.p[y][x] = hx(RH)
            elif (x + 1, y + 1) not in body or (x + 1, y) not in body or (y >= 21 and (x + y) % 2 == 0):
                sp.img.p[y][x] = hx(RL)
    for x, y in body:                                                                                  # grey-blue edge where red meets brown
        if sp.img.p[y][x] in (hx(O), hx(OH), hx(OL)) and sp.img.get(x + 1, y) in (hx(R), hx(RH), hx(RL)) and y < 16:
            sp.img.p[y][x] = hx(G)
            if y < 13 and sp.img.get(x - 1, y) in (hx(O), hx(OH)) and y % 2:
                sp.img.p[y][x - 1] = hx(G)
    sp.blob(["10.6,15.4 16,12.4 21.6,13 24.4,15.4 25,19 22.6,23 14,24.4 10,21.6"], O, OH, OL)         # folded wing, its shoulder on the breast
    sp.blob(["36.6,10 40.6,11.4 36.6,12.4"], '#2a2024')                                                   # thin beak
    sp.outline(OUT)
    sp.img.rect(32, 8, 33, 9, hx('#120a10'))                                                         # eye
    sp.img.put(32, 8, hx('#ffffff'))
    sp.img.put(31, 10, hx(RH))
    for x, y in ((15, 15), (17, 14), (19, 14), (21, 15), (14, 17), (23, 17)):                        # scalloped coverts
        sp.img.put(x, y, hx(OL))
    for x in range(14, 23):                                                                            # the edge of the coverts, buff-tipped
        y = 18 + (1 if x in (14, 22) else 0)
        sp.img.put(x, y, hx(OL))
        if x % 2 == 0:
            sp.img.put(x, y - 1, hx('#b8a272'))
    for x0, y0, x1, y1 in ((12, 20, 20, 21), (12, 22, 19, 23)):                                        # long flight feathers
        sp.img.line(x0, y0, x1, y1, hx(OL))
        sp.img.line(x0 + 1, y0 - 1, x1 - 1, y1 - 1, hx(OH))
    for x, y in ((20, 28), (20, 29), (26, 28), (26, 29)):                                              # thin dark legs
        sp.img.put(x, y, hx('#2a2024'))
    for x, y in ((27, 23), (29, 24), (24, 24), (31, 22)):                                             # soft shade where the breast turns under
        if sp.img.get(x, y) == hx(R):
            sp.img.put(x, y, hx(RL))
    for x, y in ((18, 25), (22, 25), (20, 26), (24, 26), (27, 25)):
        if sp.img.get(x, y) == hx(W_):
            sp.img.put(x, y, hx(WL))
    for x, y in ((27, 5), (28, 4), (17, 12)):                                      # snowflakes settled on its head and back
        if sp.img.get(x, y)[3] and sp.img.get(x, y) != hx(OUT):
            sp.img.put(x, y, hx('#ffffff'))
    sp.onto(s)
    snow(top, 17, 30, ())                                                                              # the feet sink into the snow
    for x in (20, 26):                                                                                 # legs down into the snow
        s.put(x, round(top(x)) - 2, '#2a2024')
    for x in (19, 21, 25, 27):                                                                         # toes gripping under the snow
        s.put(x, round(top(x)) - 1, '#c4d4ee')

    front = Sprite(48, 36, 0, 0, 1)                                                                    # holly in front
    leaf(front, 17, 33, 9.6, 37, .85)
    leaf(front, 30, 32, 37, 36.6, .85)
    berries(front, ((22.4, 33.6), (25, 34.2)))
    front.outline('#0a0c1c')
    stamp(front)
    for x, y in ((42, 4), (44, 9), (5, 20), (39, 17), (20, 2), (30, 1), (2, 9), (16, 4), (46, 15), (35, 25),
                 (8, 26), (44, 2), (1, 23), (25, 3)):                                                  # falling snow on a light breeze
        s.put(x, y, '#ffffff')
    for x, y in ((44, 9), (5, 20), (16, 4)):
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            s.put(x + dx, y + dy, '#a8c0e8')
    return s


CARDS = {'thunder_eagle': thunder_eagle, 'gale_hawk': gale_hawk, 'storm_owl': storm_owl, 'dragonfly': dragonfly,
         'dusk_bat': dusk_bat, 'cloud_swift': cloud_swift, 'sky_squirrel': sky_squirrel, 'swallowtail': swallowtail,
         'mist_crane': mist_crane, 'storm_raven': storm_raven, 'tempest_condor': tempest_condor,
         'zip_hummingbird': zip_hummingbird,
         'drift_pelican': drift_pelican,
         'zephyr_peacock': zephyr_peacock,
         'storm_petrel': storm_petrel,
         'gale_frigatebird': gale_frigatebird,
         'paradise_bird': paradise_bird,
         'gale_quetzal': gale_quetzal,
         'aurora_swan': aurora_swan,
         'breeze_sparrow': breeze_sparrow,
         'squall_gull': squall_gull,
         'storm_griffin': storm_griffin,
         'cloud_pegasus': cloud_pegasus,
         'sky_serpent': sky_serpent,
         'gale_kitsune': gale_kitsune,
         'hover_kestrel': hover_kestrel,
         'cyclone_harrier': cyclone_harrier,
         'harpy_eagle': harpy_eagle,
         'thunderbird': thunderbird,
         'holly_robin': holly_robin}
