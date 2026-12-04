"""Air creatures: Gale Hawk, Storm Owl, Dragonfly, Dusk Bat, Cloud Swift, Thunder Eagle,
Sky Squirrel, Swallowtail, Mist Crane, Storm Raven, Tempest Condor."""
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


CARDS = {'thunder_eagle': thunder_eagle, 'gale_hawk': gale_hawk, 'storm_owl': storm_owl, 'dragonfly': dragonfly,
         'dusk_bat': dusk_bat, 'cloud_swift': cloud_swift, 'sky_squirrel': sky_squirrel, 'swallowtail': swallowtail,
         'mist_crane': mist_crane, 'storm_raven': storm_raven, 'tempest_condor': tempest_condor}
