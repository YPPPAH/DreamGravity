"""Water creatures: River Otter, Reef Crab, Snapping Turtle, Pond Frog, Pike, Tide Orca,
Moon Jelly, Seahorse, Ink Octopus, Manta Ray, Abyss Shark."""
import math

import scenes
from px import blend, hx
from sprite import E, Sprite

OUT = '#1a1020'


def _pts(s):
    return [tuple(float(v) for v in q.split(',')) for q in s.split()]


def _tube(path, n=8):
    """Discs strung along a smooth curve through "x,y,radius" points: a tail, an arm, a tentacle."""
    p = _pts(path)
    p = [p[0]] + p + [p[-1]]
    out = []
    for i in range(len(p) - 3):
        a, b, c, d = p[i:i + 4]
        for k in range(n + (i == len(p) - 4)):
            t = k / n
            x, y, r = (.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t
                             + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3) for j in range(3))
            out.append(E(x, y, max(r, .5)))
    return out


def _creases(sp, c):
    """After sp.outline(): outline pixels shut in between limbs become a softer line of colour `c`."""
    for y, row in enumerate(sp.img.p):
        for x, q in enumerate(row):
            if q == hx(OUT) and all(sp.img.get(x + i, y + j)[3] for i, j in ((1, 0), (-1, 0), (0, 1), (0, -1))):
                row[x] = hx(c)


# ---------------------------------------------------------------- River Otter
def river_otter():
    s = scenes.water(0)
    scenes.poly(s, [(0, 30), (8, 28.4), (30, 28), (47, 29.4), (48, 36), (0, 36)], '#6d5a3c')         # muddy bank
    scenes.poly(s, [(0, 30), (8, 28.4), (30, 28), (47, 29.4), (47, 30.4), (30, 29.2), (8, 29.6), (0, 31)], '#8c7850')
    for x in (4, 12, 40, 45):
        s.dots(((x, 28), (x + 1, 27), (x + 2, 28)), '#4f9a4a')
    sp = Sprite(48, 36, 0, 0, 1)
    F, FH, FL = '#8f5e3c', '#b9835a', '#5f3b27'
    C, CL = '#f0dfbd', '#cdb48c'
    sp.blob(["27,26.5 36,25.6 43,27.6 46.6,30.4 44.6,31.8 36,31 27,31.6"], F, FH, FL)                 # tail
    sp.blob([E(21.5, 23.2, 7.0, 8.8), "16.4,11 26.6,11 28,19 15,19"], F, FH, FL, hd=2, ld=2)          # long body and neck
    sp.blob(["18.6,13 24.4,13 26,19.6 25.6,28.6 17.4,28.6 17,19.6"], C, '#fff5dc', CL)                # pale throat and chest
    sp.blob(["15.4,30 20.4,30 20.8,32.4 14.4,32.4", "22.6,30 27.6,30 28.6,32.4 22.2,32.4"], FL)       # hind feet
    sp.blob([E(15.2, 7.4, 1.7, 1.7), E(27.8, 7.4, 1.7, 1.7)], F, FH, FL)                              # small ears, low on the head
    sp.blob([E(21.5, 8.4, 6.6, 5.4)], F, FH, FL, hd=2)                                                # flat, wide head
    sp.blob([E(21.5, 10.8, 4.8, 3.1)], C, '#fff5dc', CL)                                              # muzzle
    sp.blob(["14.8,17 17.6,16 21.4,20 21.4,22.4 18.6,22.4"], F, FH, FL)                               # arms
    sp.blob(["28.2,17 25.4,16 21.6,20 21.6,22.4 24.4,22.4"], F, FH, FL)
    sp.blob([E(21.5, 22, 2.5, 2.1)], '#6fc3e6', '#c9f0ff', '#3f8fb8')                                 # the river stone it holds
    sp.outline(OUT)
    sp.img.rect(20, 8, 22, 9, hx('#2a1a16'))                                                          # broad nose
    sp.img.put(21, 10, hx('#2a1a16'))
    for x in (17, 25):                                                                                # eyes
        sp.img.put(x, 6, hx('#1a1020'))
        sp.img.put(x, 7, hx('#1a1020'))
    sp.img.put(17, 6, hx('#ffffff'))
    sp.img.put(25, 6, hx('#ffffff'))
    sp.img.put(20, 12, hx('#8a6a4a'))                                                                 # mouth
    sp.img.put(21, 12, hx('#8a6a4a'))
    sp.img.put(22, 12, hx('#8a6a4a'))
    for x, y in ((14, 10), (13, 11), (29, 10), (30, 11), (14, 12), (29, 12)):                         # whiskers
        sp.img.put(x, y, hx('#fff5dc'))
    for x in (15, 18, 24, 27):
        sp.img.put(x, 31, hx(F))
    sp.onto(s)
    for x, y in ((34, 12), (36, 9), (9, 15)):                                                         # drops flicked off
        s.put(x, y, '#d9f6ff')
        s.put(x, y + 1, '#8fd3ea')
    return s


# ------------------------------------------------------------------ Reef Crab
def reef_crab():
    s = scenes.water(1, 'shore')
    scenes.shadow(s, 24, 32, 17, '#b39a66')
    sp = Sprite()
    R, RH, RL = '#dc5330', '#f98a5d', '#9d2d23'
    for x0, y0, x1, y1, x2, y2 in ((9, 6, 15, 8, 18, 13), (8, 8, 13, 11, 14, 15), (6, 9, 9, 13, 9, 15)):  # legs
        sp.blob([[(x0, y0 - 1), (x1, y1 - 1), (x1 + 1, y1 + 1), (x0, y0 + 1)], [(x1, y1 - 1), (x1 + 1.6, y1), (x2 + .8, y2), (x2 - .6, y2)]], R, RH, RL, both=True)
    sp.blob(["9,1 13,-3 16,-4 17,-2 13,1 11,4"], R, RH, RL, both=True)                                 # arms
    sp.blob([E(17.4, -8, 4.8, 4.4)], R, RH, RL, hd=2, both=True)                                       # claws
    sp.blob(["13.4,-9.6 17.4,-8.2 13.6,-7"], '#5e1414', both=True)                                     # the gap of the pincer
    sp.blob([E(0, 3.4, 12.4, 7.6)], R, RH, RL, hd=2, ld=2)                                             # carapace
    sp.blob([E(0, 7.4, 8.4, 3.2)], '#f4c6a0', '#ffe6cc', '#cf9670')                                    # pale underside
    sp.blob(["3.6,-9 5.6,-9 5.6,-3 3.6,-3"], R, RH, RL, both=True)                                     # eye stalks
    sp.outline(OUT)
    sp.dots(((3.6, -9.6), (4.6, -9.6), (3.6, -8.6), (4.6, -8.6)), '#12090c', both=True)                # eyes
    sp.dot(3.6, -9.6, '#ffffff', both=True)
    sp.dots(((-2, 6), (-1, 7), (0, 7), (1, 6)), '#7a231c')                                             # mouth
    for x, y in ((-7, 1), (-3, -1), (4, 0), (8, 2), (0, 2)):                                           # shell speckles
        sp.dot(x, y, RH)
    coral = (("-8,-2 -8,-6", "-8,-4 -10,-6", "-8,-5 -6,-7"), '#ff9ac0'), (("7,-2 7,-7", "7,-4 9,-6", "7,-6 5,-8"), '#58d8c6')
    for branches, c in coral:                                                                          # coral growing on the shell
        for b in branches:
            p = _pts(b)
            sp.line(p[0][0], p[0][1], p[1][0], p[1][1], c)
    sp.dots(((-10, -7), (-6, -8), (9, -7), (5, -9)), '#ffffff')
    sp.onto(s, 0, 4)
    return s


# ------------------------------------------------------------ Snapping Turtle
def snapping_turtle():
    s = scenes.water(2)
    scenes.poly(s, [(0, 31), (6, 29), (42, 29), (48, 31), (48, 36), (0, 36)], '#5c4a34')               # mud bank
    scenes.poly(s, [(0, 31), (6, 29), (42, 29), (48, 31), (48, 32), (42, 30), (6, 30), (0, 32)], '#7b6646')
    sp = Sprite(48, 36, 0, 0, 1)
    SK, SH, SL = '#7d7f5c', '#a3a57c', '#55563d'
    SHL, SHH, SHD = '#6c6a3a', '#959653', '#434426'
    sp.blob(["29.5,23 34.5,23 35.5,29.6 36.8,31 30,31 29,27"], SL)                                     # far front leg
    sp.blob(["9.6,22 4,26 1.4,29.6 2.6,30.6 7,28.4 11.6,26"], SK, SH, SL)                              # tail
    for x in (4, 6, 8):
        sp.blob([[(x, 27.6 - (x - 4) * .9), (x + 1, 25.4 - (x - 4) * .9), (x + 2, 27 - (x - 4) * .9)]], SH)
    sp.blob(["34,17 39,15.4 39,23 34,25.6"], SK, SH, SL)                                               # neck
    sp.blob([E(41.6, 18.2, 5.0, 4.5)], SK, SH, SL, hd=2)                                               # head
    sp.blob(["44.4,17.6 47.8,19.2 46.6,23.4 44.2,21.8"], SK, SH, SL)                                   # hooked beak
    sp.blob(["8.4,24.4 10.6,17 16,12.4 25,10.6 32,12.6 36,18 37,24.6"], SHL, SHH, SHD, hd=2, ld=2)     # shell
    for x in (14, 21, 28):                                                                             # the three keels
        sp.blob([[(x - 2.5, 13.4 - (0 if x != 21 else 1.4)), (x, 9.4 - (0 if x != 21 else 1.2)), (x + 2.5, 13.4 - (0 if x != 21 else 1.4))]], SHL, SHH, SHD)
    sp.blob(["9,24 37,24 36,26.6 10,26.6"], '#c0aa6e', '#dcc88e', '#96824e')                           # underside
    sp.blob(["27,24 32.4,24 33.6,29.6 35,31 28,31 27,28"], SK, SH, SL)                                 # near front leg
    sp.blob(["11,24 16.4,24 16.6,28 15.4,31 9.4,31 10.4,28"], SK, SH, SL)                              # near hind leg
    sp.outline(OUT)
    for x0, y0, x1, y1 in ((17, 13, 15, 23), (25, 12, 25, 23), (32, 14, 33, 23), (11, 19, 36, 19)):    # scute lines
        sp.img.line(x0, y0, x1, y1, hx(SHD))
    for x, y in ((13, 15), (14, 14), (19, 12), (20, 12), (27, 13), (30, 15), (12, 17), (22, 15), (23, 15)):
        sp.img.put(x, y, hx('#5fae4c'))                                                                # algae
    sp.img.rect(42, 17, 43, 18, hx('#ffd24a'))                                                         # eye
    sp.img.put(43, 18, hx('#12090c'))
    for x in (43, 44, 45):                                                                             # mouth
        sp.img.put(x, 21, hx('#3a3a28'))
    for x in (28, 30, 32, 34):                                                                         # claws
        sp.img.put(x, 31, hx('#efe6c8'))
    for x in (10, 12, 14):
        sp.img.put(x, 31, hx('#efe6c8'))
    sp.onto(s)
    return s


# ------------------------------------------------------------------ Pond Frog
def pond_frog():
    s = scenes.water(3)
    scenes.pads(s, ((23, 30, 19, False), (5, 22, 5, True), (43, 21, 4, False)))
    sp = Sprite(48, 36, 0, 0, 1)
    G, GH, GL = '#4fae3f', '#8adb62', '#2f7a30'
    C, CH, CL = '#eeecc0', '#ffffe4', '#c3c08c'
    sp.blob(["30,22 33,22 35.6,28 38,29.4 38,30.6 31,30.6 31,27"], GL)                                 # far front leg
    sp.blob(["11,27.4 11.6,20.4 16.4,15 24.6,12.4 31,13.4 34.6,17 35,23.6 31,27.8 15,28.4"], G, GH, GL, hd=2, ld=2)  # body
    sp.blob(["26.4,21.4 35.2,19.6 35,23.6 31,27.8 23.6,28"], C, CH, CL)                                # throat and belly
    sp.blob([E(29.4, 11.8, 3.5, 3.3)], G, GH, GL)                                                      # eye bump
    sp.blob([E(15.6, 23.6, 6.4, 5.0)], G, GH, GL, hd=2)                                                # thigh
    sp.blob(["10.4,27.6 24.6,28.2 27.6,30.6 10.4,30.6"], G, GH, GL)                                    # long hind foot
    sp.blob(["26.6,22.6 29.6,22.6 31.6,28 34.6,29.4 34.6,30.6 27.6,30.6 27.6,27"], G, GH, GL)          # near front leg
    sp.outline(OUT)
    sp.disc(29.6, 11.8, 2.2, '#ffcf3a')                                                               # eye
    sp.img.rect(29, 11, 30, 12, hx('#12090c'))
    sp.img.put(29, 11, hx('#ffffff'))
    for x in range(27, 36):                                                                            # mouth
        sp.img.put(x, 20 if x > 30 else 21, hx('#1f4a22'))
    sp.img.put(34, 16, hx('#1f4a22'))                                                                  # nostril
    for x, y in ((15, 18), (19, 16), (22, 19), (13, 22), (18, 22), (25, 15)):                          # spots
        sp.img.put(x, y, hx(GL))
        sp.img.put(x + 1, y, hx(GL))
    for x in (29, 31, 33, 12, 15, 18):                                                                 # toes
        sp.img.put(x, 30, hx(GH))
    sp.onto(s)
    for x, y in ((38, 9), (40, 12), (8, 13)):
        s.put(x, y, '#d9f6ff')
        s.put(x, y + 1, '#8fd3ea')
    return s


# ----------------------------------------------------------------------- Pike
def pike():
    s = scenes.water(4, 'under')
    sp = Sprite(48, 36, 0, 0, 1)
    G, GH, GL = '#5c7e3c', '#86a556', '#3d5628'
    FN, FH, FL = '#b4582f', '#dc8450', '#7b351e'
    sp.blob(["6.4,17 1.6,11.6 3,18.2 1.6,24.6 6.4,19.8"], FN, FH, FL)                                  # tail fin
    sp.blob(["11,14.6 13.6,9.6 18.6,10.4 17.6,14.4"], FN, FH, FL)                                      # dorsal fin
    sp.blob(["11,22.4 13.6,26.8 18.4,25.6 16.6,23.4"], FN, FH, FL)                                     # anal fin
    sp.blob(["25,23.8 26.8,27.6 30.4,26.6 29.4,23.8"], FN, FH, FL)                                     # pelvic fin
    body = "46.6,18.6 38,14.4 28,13 14,14 8,16 5.6,17.6 5.6,19.4 9,21.6 16,23.6 28,24.2 38,22.6 44,21"
    sp.blob([body], G, GH, GL, hd=2, ld=1)
    m = sp.mask([body])
    for x, y in m:                                                                                     # pale flanks and white belly
        if (x, y + 2) not in m or (x, y + 1) not in m:
            sp.img.p[y][x] = hx('#efeccb')
        elif (x, y + 4) not in m:
            sp.img.p[y][x] = hx('#a9bd6c')
    for x, y in ((10, 17), (13, 16), (16, 18), (19, 16), (22, 18), (25, 16), (28, 18), (31, 16), (34, 18), (15, 20), (21, 20), (27, 20), (33, 20)):
        if (x, y) in m:                                                                                # rows of pale spots
            sp.img.p[y][x] = hx('#e3e39a')
            sp.img.p[y][x + 1] = hx('#e3e39a')
    sp.blob(["34.6,22.4 35.6,25.8 39,24.8 38,22.4"], FN, FH, FL)                                       # pectoral fin
    sp.outline(OUT)
    for y in range(15, 23):                                                                            # gill cover
        sp.img.put(36 + (1 if 17 <= y <= 20 else 0), y, hx(GL))
    sp.img.rect(40, 16, 41, 17, hx('#ffd24a'))                                                         # eye
    sp.img.put(41, 17, hx('#12090c'))
    for x in range(39, 47):                                                                            # the long mouth
        sp.img.put(x, 20 if x < 44 else 19, hx('#2a3a1c'))
    for x in (41, 43, 45):
        sp.img.put(x, 19 if x < 44 else 18, hx('#ffffff'))                                             # teeth
    sp.onto(s, 0, 1)
    for bx, by in ((44, 12), (46, 9), (43, 6)):
        s.put(bx, by, '#e6fbff')
    return s



# ------------------------------------------------------------------ Tide Orca
def tide_orca():
    s = scenes.water(5, 'shore')
    s.bands([(0, '#8fd6ee'), (8, '#6cc0e4'), (16, '#49a3d4'), (23, '#2f84bd'), (29, '#1f649c')])       # open sea
    for x, y in ((5, 4), (40, 22), (9, 17), (44, 6)):
        s.put(x, y, '#e8fbff')
    sp = Sprite(48, 36, 0, 0, 1)
    K, KH, KL = '#1c2233', '#3c4a66', '#0d101c'
    sp.blob(["20.6,13 17,3.6 26.6,9.4"], K, KH, KL)                                                    # dorsal fin
    sp.blob(["41.6,8.6 36,4.6 27,7.4 19,14 13,23 9.6,34 21,34 25,26 31.6,19.4 38.6,13.6"], K, KH, KL, hd=2)  # body, leaping
    sp.blob(["41,9.6 38.6,13.6 31.6,19.4 25,26 21,34 16.6,34 21,25 28,18 35.6,12"], '#f4f8fc', '#ffffff', '#c3d2e2')  # white belly
    sp.blob(["27.6,20.6 34.6,27.6 30.4,19"], K, KH, KL)                                                # flipper
    sp.blob([E(34.6, 8.6, 2.1, 1.1)], '#f4f8fc')                                                       # eye patch
    sp.outline(OUT)
    sp.img.put(37, 9, hx('#0d101c'))
    sp.img.put(38, 11, hx('#c3d2e2'))                                                                  # mouth line
    sp.img.put(37, 12, hx('#c3d2e2'))
    sp.onto(s)
    for cx, cy, rx, ry in ((7, 32, 7, 3.4), (17, 33, 8, 3.6), (27, 33.4, 7, 3), (36, 34, 9, 2.6)):     # the wave it breaks through
        scenes.ell(s, cx, cy, rx, ry, '#2f84bd')
        scenes.ell(s, cx, cy - 1.4, rx - 1, ry - 1.2, '#dff6ff')
    for x, y in ((6, 26), (9, 23), (24, 29), (28, 27), (4, 29), (30, 30), (13, 27), (33, 24)):         # spray
        s.put(x, y, '#ffffff')
    for x, y in ((7, 27), (27, 28), (12, 25)):
        s.put(x, y, '#bfe9ff')
    return s


# ----------------------------------------------------------------- Moon Jelly
def moon_jelly():
    s = scenes.water(6, 'under')
    s.bands([(0, '#2a5a9c'), (7, '#234c8a'), (14, '#1c3e76'), (21, '#163162'), (28, '#112650')])       # open water at night
    s.glow(24, 13, [(9, '#4f84c6'), (14, '#3c6cb0'), (19, '#2c5898')])                                 # its soft glow
    for x, y in ((4, 6), (43, 9), (7, 27), (40, 30), (45, 21), (2, 17), (36, 3)):                      # drifting plankton
        s.put(x, y, '#bfe9ff')
    sp = Sprite()
    B, BH, BL = '#bcdcff', '#f2fbff', '#9aa2ea'
    A, AH, AL = '#dcbcff', '#f6e9ff', '#a884e0'
    for path in ("-4.5,0,1.9 -6.5,4,1.7 -6,8,1.5 -8.5,12,1.2 -8,14.6,.8", "-1.5,0,2 -2.6,5,1.8 -1.4,9.5,1.6 -3.4,13.6,1.3 -2.6,16.4,.8",
                 "1.5,0,2 2.4,4.6,1.8 1.6,9,1.6 3.6,12.6,1.3 3,15.4,.8", "4.5,0,1.9 6.6,4,1.7 5.6,8,1.4 8,11.6,1.1 7.6,13.6,.8"):
        sp.blob(_tube(path), A, AH, AL)                                                                # four frilly mouth arms
    bell = "-14,0 -14.4,-2.6 -13.6,-6.6 -11,-10.4 -6.4,-13.4 0,-14.5 6.4,-13.4 11,-10.4 13.6,-6.6 14.4,-2.6 14,0"
    m = sp.blob([bell] + [E(i * 3.6 - 12.6, .4, 2.1, 1.5) for i in range(8)], B, BH, BL, hd=2)         # the bell and its scalloped rim
    for x, y in m:                                                                                     # the water shows through its middle
        if all((x + i, y + j) in m for i, j in ((-2, 0), (2, 0), (0, -2), (0, 2), (-1, -1), (1, 1), (1, -1), (-1, 1))):
            sp.img.p[y][x] = blend(s.p[y - 1][x], B, .5)
    for cx, cy in ((-6, -11), (1, -11), (-6, -6), (1, -6)):                                            # the four rings
        for dx, dy in ((1, 0), (2, 0), (3, 0), (0, 1), (4, 1), (0, 2), (4, 2), (1, 3), (2, 3), (3, 3)):
            sp.dot(cx + dx, cy + dy, '#c77df0')
    sp.outline(OUT)
    _creases(sp, '#7a5cc0')
    for x, n in ((-13, 4), (-11, 7), (-9, 5), (8, 6), (10, 8), (12, 4)):                               # fine tentacles on the rim
        for k in range(n):
            sp.dot(x - (k > 3) - (k > 5), 3 + k, '#d4ecff')
    sp.onto(s, 0, -1)
    return s


# ------------------------------------------------------------------- Seahorse
def seahorse():
    s = scenes.water(7, 'under')
    for branches, c, cl in ((("8,31 8,25 5,21 5,17", "8,27 11,23 11,19", "8,25 8,20 9,16", "5,21 3,19", "11,23 13,22"), '#ff9fc2', '#d95a8c'),
                            (("39,31 39,26 36,22 36,19", "39,28 42,25 42,21", "39,26 39,22"), '#58d8c6', '#2f9d92')):
        for b in branches:                                                                             # branching corals
            p = _pts(b)
            for a, q in zip(p, p[1:]):
                s.line(a[0] + 1, a[1], q[0] + 1, q[1], cl)
                s.line(a[0], a[1], q[0], q[1], c)
            s.put(int(p[-1][0]), int(p[-1][1]), '#ffffff')
    sp = Sprite(48, 36, 0, 0, 1)
    Y, YH, YL = '#f5a82a', '#ffdc72', '#c66f1c'
    F, FH, FL = '#ffe9a0', '#fff8d8', '#e0b458'
    sp.blob(["18.6,17.2 14,15.8 11.8,19.4 12.8,23.8 18.6,25", "19.6,10.4 16.4,9.8 15.8,12.4 17.8,13.6 20,12.6"], F, FH, FL)   # back fin, ear fin
    tail = _tube("21.4,25,3 21,27,2.5 22,29.2,2.1 24.6,30.9,1.9 28,31.2,1.7 31.2,30,1.5 32.4,27.6,1.4 31,25.6,1.3 28.6,25.4,1.2 "
                 "27.2,27.2,1.1 28.4,28.2,1")
    sp.blob(tail + [E(18.6, 12.4, 1), E(18, 15.2, 1), E(19, 27.6, 1)], Y, YH, YL)                      # curled tail, bony knobs on the back
    trunk = _tube("21,11,2.2 20.8,13.4,2.1 21.2,15.4,2.8 22.8,18.4,4.8 23.2,21,4.8 22,24,3.7 21.4,26,2.9")
    m = sp.blob(trunk, Y, YH, YL, hd=2)                                                                # neck, chest and belly
    for x, y in m:                                                                                     # pale belly plates
        if 15 <= y <= 25 and ((x + 1, y) not in m or (x + 2, y) not in m):
            sp.img.p[y][x] = hx(F)
        elif y in (15, 18, 21, 24) and (x - 2, y) in m:                                                # bony rings
            sp.img.p[y][x] = hx(YL)
    sp.blob(["21,7 20.6,3.4 23,4.8 24.4,2.6 26.4,6"], Y, YH, YL)                                       # coronet
    head = "19.6,10 19.8,6.6 21.8,4.4 24.6,4.2 27,5.6 29,8 32.6,9.4 36,10.2 36.4,13.2 33,12.4 29.6,11.6 27.6,11.9 25,12 22,11.6"
    sp.blob([head], Y, YH, YL, hd=2)                                                                   # head and long snout
    sp.outline(OUT)
    sp.img.rect(25, 7, 26, 8, hx('#12090c'))                                                           # eye
    sp.img.put(25, 7, hx('#ffffff'))
    for y in (18, 20, 22):                                                                             # rays of the back fin
        sp.img.put(15, y, hx(FL))
        sp.img.put(16, y, hx(FL))
    sp.onto(s)
    for x, y in ((39, 7), (41, 4)):                                                                    # bubbles
        s.put(x, y, '#e6fbff')
    return s


# ---------------------------------------------------------------- Ink Octopus
def ink_octopus():
    s = scenes.water(8, 'under')
    ink = ((7, 9, 5.5), (12, 5, 3.4), (3, 4, 3), (3, 15, 3.6), (11, 14, 3.2), (15, 18, 2.2))
    for cx, cy, r in ink:                                                                              # the ink cloud: a soft rim ...
        scenes.halo(s, cx + .5, cy + .5, r + 1.6, '#33265a')
    for d, c in ((0, '#33265a'), (1, '#1e1436')):                                                      # ... and billowing puffs, darker inside
        for cx, cy, r in ink:
            s.disc(cx + d, cy + d, r - d * 1.3, c)
    for x, y in ((1, 21), (8, 20), (16, 1), (6, 22)):                                                  # stray drops
        s.put(x, y, '#33265a')
    s.dots(((3, 31), (1, 32), (2, 32), (3, 32), (4, 32), (5, 32), (2, 33), (3, 33), (4, 33), (2, 34), (4, 34), (1, 35), (5, 35)), '#ef7f3a')
    s.dots(((3, 32), (3, 33)), '#ffc27a')                                                              # a starfish on the sand
    sp = Sprite(48, 36, 0, 0, 1)
    V, VH, VL = '#8d52c9', '#b98cf0', '#5a3294'
    for arm in ("34,16.6,2.5 38.4,15.6,2.3 41.8,13,2 43.2,9.6,1.7 42.2,6.6,1.4 40,5.8,1.15 39,7.4,1",             # curling arms, back to front
                "32.6,19,2.6 36.6,21.4,2.4 40.2,22.4,2.1 43,21.6,1.7 44.4,19.6,1.3",
                "21.4,19,2.6 17.4,21.4,2.4 13.8,22.4,2.1 11,21.6,1.7 9.6,19.6,1.3",
                "31.4,21,2.6 34,25.6,2.4 37.4,29,2.1 41,30.4,1.7 43.6,29.4,1.3",
                "22.6,21,2.6 20,25.6,2.4 16.6,29,2.1 13,30.4,1.7 10.4,29.4,1.3",
                "28.6,21.6,2.5 29,26.4,2.3 30,30,1.9 32,32,1.5", "25.4,21.6,2.5 25,26.4,2.3 24,30,1.9 22,32,1.5"):
        sp.blob(_tube(arm), V, VH, VL)
    sp.blob([E(27, 11, 8.6, 8), E(27, 9.4, 9, 6.2)], V, VH, VL, hd=2, ld=2)                            # the big head
    sp.outline(OUT)
    _creases(sp, '#3d2068')
    for cx in (23, 31):                                                                                # big eyes, looking right
        sp.disc(cx + .5, 15.5, 2.4, '#fff6d8')
        sp.img.rect(cx, 14, cx + 1, 16, hx('#12090c'))
        sp.img.put(cx, 14, hx('#ffffff'))
    for x, y in ((25, 6), (29, 8), (22, 10), (32, 6), (26, 11)):                                       # speckled skin
        sp.img.put(x, y, hx(VH))
    sp.img.put(21, 6, hx('#f0e2ff'))                                                                   # wet shine
    sp.img.put(20, 7, hx('#f0e2ff'))
    for x, y in ((41, 9), (41, 11), (40, 13), (39, 7), (10, 21), (12, 22), (43, 21), (41, 22)):        # suckers
        sp.img.put(x, y, hx('#ffd3ee'))
    sp.onto(s, -1, 0)
    return s


# ------------------------------------------------------------------ Manta Ray
def manta_ray():
    s = scenes.water(9, 'under')
    s.bands([(0, '#7fd0ea'), (6, '#5fbde2'), (12, '#44a4d6'), (18, '#3189c4'), (24, '#256fae'), (30, '#1c5a94')])   # open blue water
    for y in range(30):                                                                                # slanting light, as in scenes.water
        for x in range(48):
            if (x + y * .6 + 6) % 13 < 3 and (x + y) % 2 == 0:
                s.put(x, y, blend(s.p[y][x], '#d8f6ff', .4))
    for x, y in ((38, 27), (41, 30), (44, 25), (36, 32), (45, 33), (4, 28), (9, 32), (42, 19)):        # the plankton it feeds on
        s.put(x, y, '#d8f6ff')
    sp = Sprite(48, 36, 0, 0, 1)
    N, NH, NL = '#2c4a94', '#5a82d2', '#182a60'
    W, WL = '#eef5ff', '#b4c6ea'
    ca, sa = math.cos(1.4), math.sin(1.4)                                                              # it banks a little to the right

    def turn(pts, side=1):
        """From the ray's own axes (nose along +x, a wing along +y) to the picture; side=-1 is the other wing."""
        return [(25.5 + x * ca - side * y * sa, 16 + x * sa + side * y * ca) for x, y in _pts(pts)]

    tail = _pts("23.6,6.2 22.6,4.2 20,3 16.4,3 12.6,4 9.6,6.2")
    for (x0, y0), (x1, y1) in zip(tail, tail[1:]):
        sp.line(x0, y0, x1, y1, N)                                                                     # long thin tail
    fin = "7.4,4.8 7.4,8 10.6,9 13.6,7.8 15.6,5 16,2.4 14,4 12.6,5.4 10.4,6 8.6,5"
    sp.blob([turn(fin), turn(fin, -1)], N, NH, NL)                                                     # the two head fins
    mouth, jaw = "8.6,-.5 8.6,4.4 10.6,3.9 10.6,-.5", "10.4,-.5 10.4,3.9 11.6,3.2 11.6,-.5"
    sp.blob([turn(mouth), turn(mouth, -1)], '#101830')                                                 # open mouth
    sp.blob([turn(jaw), turn(jaw, -1)], W, '#ffffff', WL)                                              # white lower jaw
    wing = ("-10,-.5 -10,.8 -8.6,3 -5.6,5.4 -3.6,8.6 -3,12 -4,15.6 -6.2,18.6 -9.6,20.8 -6.4,20.6 -2.4,18.8 1.6,15.6 4.6,11.8 "
            "6.4,8 7.4,5.6 8.9,4.8 8.9,-.5")
    m = sp.blob([turn(wing), turn(wing, -1)], N, NH, NL, hd=2, ld=2)                                   # wide wings and back
    ridge, mark = "-8,.6 -4,2.4 2,2.6 6,1 2,.4 -4,.4", "4.4,2.4 3.6,6 1.6,9.6 -.4,11 .6,7.6 1.8,4.6 2.4,2.4"
    sp.blob([turn(ridge)], '#3c60b0')                                                                  # the rounded back
    sp.blob([turn(ridge, -1)], '#223c80')
    sp.blob([turn(mark), turn(mark, -1)], '#8fb0ea')                                                   # pale shoulder marks
    for x, y in m:                                                                                     # the white underside shows along the front edge
        if (x, y + 1) not in m:
            sp.img.p[y][x] = hx(W)
        elif (x, y + 2) not in m:
            sp.img.p[y][x] = hx(WL)
    sp.outline(OUT)
    for (x, y) in turn("5.2,6.4") + turn("5.2,6.4", -1):                                               # eyes
        sp.dot(x, y, '#ffe9a0')
    sp.onto(s)
    return s


# ---------------------------------------------------------------- Abyss Shark
def abyss_shark():
    s = scenes.water(10, 'under')
    s.bands([(0, '#1d4c88'), (6, '#19427c'), (12, '#15386e'), (18, '#112e5e'), (24, '#0d244e'), (30, '#0a1b3e')])   # the deep
    for y in range(36):                                                                                # shafts of light from far above
        for x in range(48):
            t = (x + .5 - 14) / (y + 24)
            d = min((min(t - a, b - t) for a, b in ((-.3, -.12), (.02, .3), (.44, .6), (.8, 1)) if a <= t <= b), default=-1)
            if d > .025 or (d >= 0 and (x + y) % 2 == 0):
                s.put(x, y, blend(s.p[y][x], '#7cc0ee', .7 * (1 - y / 46)))
    for x in range(48):                                                                                # black rocks of the sea floor
        for y in range(35 - int(1.6 + 2.4 * abs(math.sin(x * .47 + 1)) + (x * 7 % 5 == 0)), 36):
            s.put(x, y, '#070d22')
    for x, y, c in ((3, 31, '#3fd8d0'), (44, 32, '#3fd8d0'), (17, 33, '#2a9aa8'), (30, 33, '#2a9aa8'),
                    (5, 27, '#5f8fc8'), (45, 6, '#8fb8e8'), (13, 29, '#5f8fc8'), (41, 29, '#5f8fc8'), (9, 3, '#8fb8e8'), (33, 4, '#8fb8e8')):
        s.put(x, y, c)                                                                                 # glimmers and drifting specks
    sp = Sprite(48, 36, 0, 0, 1)
    K, KH, KL = '#2a3152', '#56669a', '#141829'
    sp.blob(["10.6,12.6 8.6,8.6 6,4.6 3,1.4 2.8,6 4.2,10.6 6.2,14.6 5,19.6 3.8,24.6 7.8,21.4 10.6,16.4"], K, KH, KL)   # tail fin
    sp.blob(["30,7.8 25.6,3.4 22,1.2 20.6,1.6 21.4,5 20.2,7.6 18.4,9.4"], K, KH, KL)                   # dorsal fin
    sp.blob(["15.4,10.4 13.4,7.6 12.4,8 12.8,10.6 11.8,11.8"], K, KH, KL)                              # second dorsal fin
    sp.blob(["18.6,19.6 15.4,19.4 13.6,23.4 16.6,22.4 19,20.8", "12.4,17.4 11,20.4 13.6,19.4 14.2,18"], K, KH, KL)   # pelvic and anal fins
    sp.blob(["34,20 42.8,16.2 41.8,25.8"], '#8a1f38')                                                  # inside of the mouth
    body = ("45.6,13.4 43.6,11.2 40.4,9.4 36,8 30,7.4 24,7.8 18.6,9.4 14.6,11.2 11.4,12.6 9.6,13 9,14.4 9.6,15.8 12,16.6 16,18.4 "
            "20.6,20.4 26,21.8 31,22.6 33,25.6 36,27.4 39.6,27.2 41.4,25.6 40.2,24.2 37,23 34.4,20.2 36,18.6 39,17.2 42.4,16.6 44,15.6 45.6,14.4")
    m = sp.blob([body], K, KH, KL, hd=2)                                                               # body, head and jaws
    for x, y in m:                                                                                     # dim paler belly
        if (x < 34 or y > 22) and ((x, y + 1) not in m or (x, y + 2) not in m):
            sp.img.p[y][x] = hx('#5d6a94')
        elif (x < 34 or y > 22) and (x, y + 3) not in m:
            sp.img.p[y][x] = hx('#3a4369')
    sp.blob(["32.6,19.6 27.6,20.4 24,24.6 21.4,30 24.6,28.6 29,25 33,22"], K, KH, KL)                  # near pectoral fin
    sp.outline(OUT)
    for x, y in ((42, 17), (40, 17), (40, 18), (38, 18), (38, 19), (36, 19), (41, 25), (41, 24), (39, 23), (39, 22), (37, 22)):
        sp.img.put(x, y, hx('#ffffff'))                                                                # teeth
    for x, y in ((35, 19), (35, 20), (36, 20), (36, 21)):                                              # dark throat
        sp.img.put(x, y, hx('#4a0f22'))
    sp.img.rect(38, 11, 41, 14, hx('#4f8fb0'))                                                         # pale glowing eye
    sp.img.rect(39, 12, 40, 13, hx('#e8ffff'))
    for x, y in ((38, 11), (39, 11), (40, 11), (41, 11), (41, 12), (38, 14), (43, 13)):                # heavy brow, nostril
        sp.img.put(x, y, hx(KL))
    for x in (29, 31, 33):                                                                             # gill slits
        for y in range(12, 17):
            sp.img.put(x + (1 if 13 <= y <= 15 else 0), y, hx(KL))
    for i, x in enumerate(range(14, 28, 3)):                                                           # glowing spots along the flank
        sp.img.put(x, 14 - (i > 1), hx('#9ff5f0' if i % 2 else '#59d8e0'))
    sp.onto(s, 0, 2)
    return s


CARDS = {'tide_orca': tide_orca, 'river_otter': river_otter, 'reef_crab': reef_crab, 'snapping_turtle': snapping_turtle,
         'pond_frog': pond_frog, 'pike': pike, 'moon_jelly': moon_jelly, 'seahorse': seahorse, 'ink_octopus': ink_octopus,
         'manta_ray': manta_ray, 'abyss_shark': abyss_shark}
