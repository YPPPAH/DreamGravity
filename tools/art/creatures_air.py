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
         'squall_gull': squall_gull}
