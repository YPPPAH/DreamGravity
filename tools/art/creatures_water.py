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


def coral_axolotl():
    s = scenes.water(11, 'under')
    for y in range(31):                                                                                # clearer, greener water
        for x in range(48):
            s.p[y][x] = blend(s.p[y][x], '#35b8a4', .3)
    scenes.shadow(s, 22, 33, 13, '#b09c6c')
    for branches, c, cl in ((("40,34 40,30 38,28 38,26", "40,31 43,28 43,26", "43,28 45,27"), '#ff8a6a', '#c8503c'),
                            (("7,34 7,30 5,28 5,27", "7,31 9,29 9,27"), '#ffd06a', '#c89a3c')):
        for b in branches:                                                                             # little corals on the sand
            p = _pts(b)
            for a, q in zip(p, p[1:]):
                s.line(a[0] + 1, a[1], q[0] + 1, q[1], cl)
                s.line(a[0], a[1], q[0], q[1], c)
            s.put(int(p[-1][0]), int(p[-1][1]), '#ffffff')

    sp = Sprite(48, 36, 0, 0, 1)
    P, PH, PL = '#f4b6c4', '#ffdbe4', '#d07f98'
    FN, FNH, FNL = '#e2c2d0', '#f6e2ea', '#b892a8'
    BEL = '#fde8ec'

    sp.blob(["31,22.5 33,22.5 35,27 33.5,27.8"], PL)                                                   # far legs
    sp.blob(["17,22.5 19,22.5 21,27 19.5,27.8"], PL)
    sp.blob(["28,15.6 20,13.8 12,14.6 5,16.8 0.5,19.4 1.5,21.4 6,23 12,24.6 18,25.2"], FN, FNH, FNL)   # see-through fin
    sp.blob(["14,16.6 8,17.8 2,19.6 2,20.4 8,21.8 14,23.4"], P, PH, PL)                               # tapering tail
    sp.blob([E(21, 20, 10, 4.7)], P, PH, PL, hd=2)                                                     # body
    sp.blob([E(35, 18.2, 8.4, 6.4)], P, PH, PL, hd=2)                                                  # broad head
    mb = sp.mask([E(21, 20, 10, 4.7), E(35, 18.2, 8.4, 6.4)])
    for x, y in mb:                                                                                    # pale belly
        if y > 20 and x > 11 and ((x, y + 1) not in mb or (x, y + 2) not in mb):
            sp.img.p[y][x] = hx(BEL)
    sp.blob(["28.5,22 31.5,22 31.5,26 33.5,27 33.5,28 28.5,28"], P, PH, PL)                           # near front leg
    sp.blob(["14,22 17,22 17,26 19,27 19,28 14,28"], P, PH, PL)                                       # near hind leg
    sp.outline(OUT)
    for y, row in enumerate(sp.img.p):                                                                 # fin rays
        for x, q in enumerate(row):
            if q == hx(FN) and x % 3 == 0:
                row[x] = hx(FNL)

    gs = Sprite(48, 36, 0, 0, 1)                                                                       # gills on their own layer

    def frond(x0, y0, ang, L, stalk, mid, tip):
        a = math.radians(ang)
        dx, dy = math.cos(a), math.sin(a)
        nx, ny = -dy, dx
        for i in range(L + 1):
            x, y = x0 + dx * i, y0 + dy * i
            if i >= 1 and i % 2 == 1:
                fl = 2 if i < L - 1 else 1
                for side in (1, -1):
                    for k in range(1, fl + 1):
                        gs.img.put(round(x + nx * k * side), round(y + ny * k * side), hx(tip if k == fl else mid))
        for i in range(L + 1):
            gs.img.put(round(x0 + dx * i), round(y0 + dy * i), hx(stalk if i < L else mid))

    frond(34, 12, -70, 5, '#a8305a', '#c84470', '#e0668c')                                             # far-side frond
    frond(31, 12, -98, 7, '#e0406c', '#ff6a92', '#ffb0c6')                                             # three near fronds
    frond(29, 13, -135, 7, '#e0406c', '#ff6a92', '#ffb0c6')
    frond(28, 15, -168, 6, '#e0406c', '#ff6a92', '#ffb0c6')
    gs.outline(OUT)
    for y, row in enumerate(gs.img.p):
        for x, q in enumerate(row):
            if not q[3]:
                continue
            under = sp.img.get(x, y)
            if q == hx(OUT) and under[3] and under != hx(OUT):
                sp.img.p[y][x] = hx('#b03462')                                                         # soft crease over the body
            else:
                sp.img.p[y][x] = q

    sp.img.rect(38, 16, 39, 17, hx('#12090c'))                                                         # eye
    sp.img.put(38, 16, hx('#ffffff'))
    for x, y in ((42, 21), (41, 22), (40, 22), (39, 22), (38, 22), (37, 21)):                          # small smile
        sp.img.put(x, y, hx('#a8506a'))
    sp.img.put(40, 20, hx('#ff9fb4'))                                                                  # blush
    for x, y in ((20, 18), (24, 18), (16, 19), (13, 19), (35, 14)):                                    # speckles
        sp.img.put(x, y, hx(PL))
    for x in (29, 31, 33, 14, 16, 18):                                                                 # toes
        sp.img.put(x, 28, hx(PH))
    sp.onto(s, 0, 0)
    for bx, by in ((44, 10), (46, 7), (45, 4)):                                                        # bubbles
        s.put(bx, by, '#e6fbff')
    return s


def frost_penguin():
    s = scenes.water(11, 'shore')
    s.bands([(0, '#9cc6e2'), (5, '#bcdcee'), (10, '#d8eef8'), (14, '#2f6496'), (18, '#285685'), (24, '#1f4772')])
    for pts in ([(1, 14), (3, 10), (6, 9), (9, 11), (11, 14)], [(36, 14), (39, 11), (42, 10.4), (46, 12), (47, 14)]):
        scenes.poly(s, pts, '#eef8fd')                                                                # far icebergs
    scenes.poly(s, [(3, 10), (6, 9), (7, 14), (3, 14)], '#ffffff')
    scenes.poly(s, [(42, 10.4), (46, 12), (47, 14), (43, 14)], '#b9dbee')
    for x, y, n in ((4, 17, 3), (14, 16, 2), (39, 18, 3), (43, 21, 2), (3, 21, 2), (40, 15, 2), (2, 24, 3), (44, 16, 2)):
        s.rect(x, y, x + n, y, '#4f86b8')                                                             # ripples
    floe = [(0, 28), (6, 26.2), (20, 25.6), (40, 25.4), (48, 27), (48, 36), (0, 36)]
    scenes.poly(s, floe, '#e4f2fa')
    scenes.poly(s, [(0, 32.5), (48, 32.5), (48, 36), (0, 36)], '#9cc8e0')                             # front face of the ice
    for x in range(48):
        if x % 5 != 2:
            s.put(x, 32, '#c4e0ef')
    for x0, y0, x1, y1 in ((3, 29, 8, 30), (38, 28, 43, 29), (41, 30, 45, 31)):
        s.line(x0, y0, x1, y1, '#b8d8ea')                                                             # cracks
    for x in range(48):
        s.put(x, 26 if 8 <= x <= 40 else 27, '#ffffff')
    scenes.shadow(s, 24, 32, 10, '#b0cee2')

    K, KH, KL = '#1e2434', '#6c8ab4', '#0e111c'
    W, WH, WL = '#f4f8fc', '#ffffff', '#c0d0e2'
    Y, YH, YL = '#ffc23a', '#ffe68a', '#e08a1c'
    O, OH, OL = '#f08a2a', '#ffb45a', '#b85a18'

    back = Sprite(48, 36, 0, 0, 1)                                                                    # far flipper, its own outline
    back.blob(["16.6,12 12,18 9.2,24.8 10.8,25.6 17,20.4"], '#151a28', '#4a5f84', KL)
    back.outline(OUT)
    back.onto(s, 0, 0)

    sp = Sprite(48, 36, 0, 0, 1)
    sp.blob(["18.2,29.4 23,29.4 23.6,32 17.2,32", "25,29.4 29.6,29.4 31.2,32 24.6,32"], O, OH, OL)    # feet
    body = sp.blob([E(23, 19, 9, 12)], K, KH, KL)                                                     # black back
    bm = sp.mask([E(26.2, 20.2, 6, 10)])
    top = min(y for x, y in bm)
    for x, y in bm:                                                                                   # white belly, yellow at the top
        if (x, y) not in body:
            continue
        c = W
        if (x + 1, y) not in bm or (x + 1, y) not in body or (x, y + 1) not in body:
            c = WL
        elif (x - 1, y) not in bm or (x, y - 1) not in bm:
            c = WH
        if y < top + 3:
            c = YH if y == top + 2 else Y
        sp.img.p[y][x] = hx(c)
    sp.blob([E(25, 7.6, 6, 5.4)], K, KH, KL)                                                          # head
    sp.blob(["22.4,9.6 24.6,9 25.8,11.4 26.6,13.6 24.6,14 23,12.2"], Y, YH, YL)                       # yellow patch on the side of the neck
    sp.blob(["30,6.4 35.6,8.4 30,10.2"], '#2a2a32')                                                   # beak
    sp.blob(["31,13 35.6,18.6 37.8,24.4 36.2,25.2 30.8,20.6"], K, KH, KL)                             # near flipper, held out
    sp.outline(OUT)
    sp.img.put(31, 9, hx(O))                                                                          # orange on the lower beak
    sp.img.put(32, 9, hx(O))
    sp.img.rect(27, 5, 28, 6, hx('#ffffff'))                                                          # eye
    sp.img.put(28, 6, hx('#0a0a12'))
    for x in (20, 23, 27, 30):                                                                        # toes
        sp.img.put(x, 31, hx(OH))
    for x, y in ((22, 4), (16, 12), (33, 16)):                                                        # frost crystals
        sp.img.put(x, y, hx('#ffffff'))
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            if sp.img.get(x + dx, y + dy)[3]:
                sp.img.put(x + dx, y + dy, hx('#8fd8f8'))
    for x, y in ((26, 3), (19, 7), (15, 17), (35, 20), (18, 10)):
        sp.img.put(x, y, hx('#cfeefc'))
    sp.onto(s, 0, 0)
    for x, y in ((10, 4), (38, 5), (42, 2), (6, 7)):                                                  # drifting snow
        s.put(x, y, '#ffffff')
    return s


def storm_marlin():
    s = scenes.water(5, 'shore')
    s.bands([(0, '#262d42'), (6, '#323b54'), (12, '#414c66'), (18, '#515e78'), (23, '#5e6c86')])   # stormy sky
    for cx, cy, rx, ry, c in ((8, 3, 10, 3.4, '#1e2536'), (24, 1, 9, 2.4, '#222a3c'), (14, 6.5, 6, 2, '#2a3248')):
        scenes.ell(s, cx, cy, rx, ry, c)
    for x, y in ((7, 8), (6, 9), (6, 10), (5, 11), (6, 12), (5, 13), (4, 14), (4, 15)):            # lightning
        s.put(x, y, '#fff4b0')
    r = 7
    for i in range(16):                                                                            # rain
        r = (r * 1103515245 + 12345) & 0x7fffffff
        x, y = r % 48, (r // 48) % 24 + 2
        s.put(x, y, '#6f7d96')
        s.put(x - 1, y + 1, '#5f6d86')
    for x in range(48):                                                                            # dark heaving sea
        top = 27 + round(1.2 * math.sin(x * .5) + .8 * math.sin(x * .21 + 1))
        s.rect(x, top, x, 35, '#203656')
        s.rect(x, max(top + 1, 31), x, 35, '#172a46')
        s.put(x, top, '#9fb4c8' if (x * 3) % 5 else '#dfeaf2')
        if (x * 7) % 9 == 0:
            s.put(x, top + 3, '#3a5878')

    B, BH, BL = '#1d3f8a', '#3a6cc4', '#112458'
    SV, SVH, SVL = '#d8e2ee', '#ffffff', '#a2b2c6'
    SA, SAH, SAL = '#4a7cd4', '#86b0f0', '#2c56a8'

    fin = Sprite(48, 36, 0, 0, 1)                                                                  # tall sail fin, its own layer
    fin.blob(["32,10 31.6,5 30.4,1.6 28.4,1 26.4,2.4 24.4,3 22.4,5 20.6,6.4 18.8,9 17.2,11 16,14.6 20,15.6 26,12"], SA, SAH, SAL)
    fin.outline(OUT)
    for x0, y0, x1, y1 in ((30, 9, 29, 3), (27, 10, 27, 4), (24, 11, 24, 5), (21, 13, 21, 8), (18, 14, 18, 12)):
        fin.img.line(x0, y0, x1, y1, hx(SAL))                                                      # fin rays
    for x, y in ((28, 6), (25, 8), (22, 10), (29, 4), (26, 6), (23, 7), (20, 11)):
        fin.img.put(x, y, hx('#bfe0ff'))                                                           # bright spots
    fin.onto(s)

    sp = Sprite(48, 36, 0, 0, 1)
    sp.blob(["11,26.6 7,22.6 2.6,19.4 4.6,24.4 7,28.4 3.6,34 8.4,31.6 11.6,29"], B, BH, BL)        # forked tail
    sp.blob(["18,24 15,28 20.6,25.6"], B, BH, BL)                                                  # anal fin
    sp.blob(["38.6,10.2 47.9,5.8 47.9,6.9 40,12.4"], '#4f7cc8', '#8fb4ee', '#2c4f96')              # long spear bill
    body = _tube("9,28,1.2 13,25,2.4 18,20.8,3.7 24,16.6,4.4 30,13.4,4.0 35,11.8,3.3 39,11.2,2.1 41,10.8,1.2")
    m = sp.blob(body, B, BH, BL)
    for x, y in m:                                                                                 # wide silver belly
        k = next((k for k in range(1, 9) if (x + round(k * .6), y + round(k * .8)) not in m), 9)
        if k == 1:
            sp.img.p[y][x] = hx(SVL)
        elif k <= 4:
            sp.img.p[y][x] = hx(SVH) if k == 4 else hx(SV)
        elif k == 5:
            sp.img.p[y][x] = hx('#7f9cc8')
    for bx, by in ((16, 21), (20, 18), (24, 15.6), (28, 13)):                                      # pale flank stripes, across the body
        for t in range(3):
            p = (round(bx + t * .6), round(by + t * .8))
            if p in m and sp.img.p[p[1]][p[0]] == hx(B):
                sp.img.p[p[1]][p[0]] = hx('#6f9be8')
    sp.blob(["33.6,16 27.2,20.4 29,21.2 35.2,16.8"], B, BH, BL)                                    # swept-back pectoral fin
    sp.outline(OUT)
    for y in range(10, 15):                                                                        # gill line
        sp.img.put(34 + (1 if 11 <= y <= 13 else 0), y, hx(BL))
    sp.img.rect(37, 10, 38, 11, hx('#12090c'))                                                     # eye
    sp.img.put(37, 10, hx('#ffffff'))
    sp.img.put(39, 12, hx(BL))                                                                     # mouth
    sp.img.put(38, 13, hx(BL))
    sp.onto(s)
    scenes.ell(s, 8, 30.4, 4.4, 1.5, '#9fb4c8')                                                    # small splash at the tail
    scenes.ell(s, 8, 29.8, 3.2, .8, '#eef5fb')
    for x, y in ((5, 24), (13, 21), (18, 27), (2, 27), (21, 29), (11, 18), (16, 24), (3, 22), (23, 26)):  # spray
        s.put(x, y, '#ffffff')
    for x, y in ((6, 26), (14, 23), (19, 29), (10, 20)):
        s.put(x, y, '#bcd3e4')
    return s


def kelp_seadragon():
    s = scenes.water(11, 'under')
    s.bands([(0, '#2f6a52'), (7, '#285d48'), (14, '#1f4e3c'), (21, '#183f30'), (28, '#123226')])   # deep green water
    for y in range(32):                                                                                # slanting light
        for x in range(48):
            if (x + y * .6 + 3) % 14 < 3 and (x + y) % 2 == 0:
                s.put(x, y, blend(s.p[y][x], '#8fd8a8', .25 * (1 - y / 40)))
    for x in range(48):                                                                                # dark sea floor
        for y in range(34 - int(1 + 1.6 * abs(math.sin(x * .41 + 2))), 36):
            s.put(x, y, '#0d241a')
    for x0, top, ph in ((2, 3, 0), (8, 11, 2), (40, 5, 1), (45, 13, 3)):                               # kelp strands
        for y in range(top, 36):
            x = x0 + round(math.sin(y * .35 + ph) * 1.4)
            s.put(x, y, '#3a6a30')
            s.put(x + 1, y, '#2c5426')
            if (y + ph) % 5 == 0:
                sd = 1 if (y // 5) % 2 else -1
                bx = x + 2 if sd > 0 else x - 1
                s.put(bx, y - 1, '#3a6a30')
                s.put(bx + sd, y - 2, '#3a6a30')
    for x, y in ((37, 3), (39, 1), (12, 6), (30, 31), (20, 2)):
        s.put(x, y, '#cfeee0')

    sp = Sprite(48, 36, 0, 0, 1)
    Y, YH, YL = '#e39a3c', '#ffd08a', '#a25e22'
    G, GH, GL = '#5fae3e', '#9ad85e', '#356c26'
    K, KH, KL = '#a6c23a', '#d8ea72', '#62802a'

    def path(bx, by, tx, ty, bend, t):
        dx, dy = tx - bx, ty - by
        n = math.hypot(dx, dy)
        nx, ny = -dy / n, dx / n
        b = bend * math.sin(math.pi * t)
        return bx + dx * t + nx * b, by + dy * t + ny * b

    def frond(bx, by, tx, ty, w, bend):
        """A curved, lobed kelp frond: discs strung along a bent stalk with swelling and pinching radii."""
        pts = []
        for t, r in ((0, .6), (.22, w * .8), (.42, w), (.6, w * .6), (.78, w * .85), (1, .6)):
            x, y = path(bx, by, tx, ty, bend, t)
            pts.append("%.2f,%.2f,%.2f" % (x, y, r))
        return _tube(" ".join(pts), 6)

    fronds = [((19, 16, 13.5, 6, 2.2, 1.6), 0), ((24, 15, 24, 4.5, 2.3, -1.4), 1), ((22, 21, 19, 30.5, 2.2, 1.5), 0),
              ((26.5, 19, 31, 27.5, 2.0, -1.3), 1), ((17, 20, 12, 27.5, 1.8, -1.2), 1), ((12, 20, 9, 12.5, 1.7, -1.2), 0),
              ((7, 23.5, 1.5, 19, 1.5, 1.0), 1), ((7.5, 26.5, 12, 31.5, 1.4, -1.0), 0), ((28.5, 13, 26, 7.5, 1.3, 1.0), 0)]
    masks = []
    for (bx, by, tx, ty, w, bend), k in fronds:
        masks.append(sp.blob(frond(bx, by, tx, ty, w, bend), *((G, GH, GL) if k == 0 else (K, KH, KL))))
    sp.blob(_tube("17,19,2.2 12,20.5,1.7 8,22.5,1.3 5.5,25.5,1 6,28.5,.8 8,29.6,.7"), Y, YH, YL)      # curling tail
    m = sp.blob(_tube("27.5,15.5,2.2 24,17.4,3.4 20,18.5,3.2 16.5,19,2.3"), Y, YH, YL, hd=2)           # trunk
    for x, y in m:                                                                                     # pale bands
        if x in (18, 21, 24) and sp.img.p[y][x] == hx(Y):
            sp.img.p[y][x] = hx('#ffe2b0')
    sp.blob(_tube("27.5,15.5,1.6 29.2,13.2,1.35 30.2,11,1.35 31.8,9,1.6"), Y, YH, YL)                  # thin curved neck
    sp.blob([E(33.2, 8.4, 3.0, 2.5)], Y, YH, YL, hd=2)                                                 # head
    sp.blob(["33,7 43.4,8.8 43.4,10.6 33,10.4"], Y, YH, YL)                                            # long snout
    sp.blob([E(43.6, 9.7, 1.1, 1.3)], Y, YH, YL)
    sp.blob([E(31.6, 5.6, 1.3, 1.6), E(33.6, 4.8, 1.1, 1.4)], G, GH, GL)                               # leafy frill on the head
    sp.outline(OUT)
    _creases(sp, '#5a4020')
    for ((bx, by, tx, ty, w, bend), k), fm in zip(fronds, masks):                                     # faint midribs
        if w < 1.6:
            continue
        for t in (.3, .4, .5, .6, .7):
            x, y = path(bx, by, tx, ty, bend, t)
            px, py = int(x), int(y)
            if (px, py) in fm and sp.img.p[py][px] in (hx(G), hx(K)):
                sp.img.p[py][px] = hx(GL if k == 0 else KL)
    sp.img.rect(33, 7, 34, 8, hx('#12090c'))                                                           # eye
    sp.img.put(33, 7, hx('#ffffff'))
    sp.img.put(44, 9, hx('#5a3a18'))                                                                   # tiny mouth
    for x in (37, 40):                                                                                 # snout bands
        sp.img.put(x, 9, hx(YL))
    sp.onto(s, 0, 1)
    return s


def pearl_walrus():
    s = scenes.water(11, 'shore')
    s.bands([(0, '#e2f2fa'), (4, '#cbe6f3'), (9, '#9ccbe2'), (11, '#4f8fb8'), (17, '#3f7ca6'), (23, '#356c94')])  # cold sky and sea
    scenes.poly(s, [(2, 11), (5, 7), (9, 6), (12, 8), (15, 11)], '#e8f6fc')                      # far iceberg
    scenes.poly(s, [(9, 6), (12, 8), (15, 11), (10, 11)], '#b6d8ea')
    for x, y in ((20, 14), (26, 19), (6, 18), (42, 22), (14, 23)):                                 # ripples
        s.rect(x, y, x + 2, y, '#7ab4d4')
    ice = [(0, 27), (10, 26), (30, 26.4), (48, 27.4), (48, 36), (0, 36)]
    scenes.poly(s, ice, '#cfe8f4')
    scenes.poly(s, [(0, 27), (10, 26), (30, 26.4), (48, 27.4), (48, 28.4), (30, 27.4), (10, 27), (0, 28)], '#f4fcff')
    scenes.poly(s, [(0, 33), (16, 32.4), (34, 33), (48, 32.6), (48, 36), (0, 36)], '#a6cce2')    # ice front
    for x, y in ((6, 34), (22, 35), (40, 34)):
        s.rect(x, y, x + 3, y, '#86b4d0')
    scenes.shadow(s, 20, 30, 16, '#a8cde2')
    sp = Sprite(48, 36, 0, 0, 1)
    F, FH, FL = '#9a6440', '#c48a5c', '#6a3f28'
    M, MH, ML = '#c9956a', '#e6b88c', '#9a6a46'
    sp.blob(["8,24 3,25.6 0.6,29.6 4,30.6 9,28.6"], F, FH, FL)                                     # hind flippers
    sp.blob([E(19, 23, 14, 7), E(29, 19, 7.4, 8.4), E(35, 12, 6, 6)], F, FH, FL, hd=2, ld=2)      # body, chest, head
    sp.blob(["27,24 33,26.6 35.6,30.6 28,30.6 25.6,28"], F, FH, FL)                                # front flipper
    sp.blob([E(40.4, 15, 4.4, 3.4)], M, MH, ML)                                                    # whisker pad
    sp.blob(["37,17 39.4,17 39.2,26 38.4,29.4 37.4,26.6", "40.6,17 42.8,17 42.8,25 42,28.4 41.2,25.6"],
            '#f4f0e6', '#ffffff', '#c9c2d8')                                                       # pearly tusks
    sp.outline(OUT)
    for x0, y0, x1, y1 in ((30, 13, 32, 16), (28, 16, 31, 19), (27, 21, 30, 23), (12, 19, 13, 23),
                           (17, 17, 18, 21), (22, 18, 23, 22), (7, 22, 8, 25)):                    # wrinkled hide
        sp.img.line(x0, y0, x1, y1, hx(FL))
    for x, y in ((25, 16), (15, 20), (31, 21), (10, 26), (20, 25)):
        sp.img.put(x, y, hx(FH))
    sp.img.rect(35, 9, 36, 10, hx('#12090c'))                                                      # eye
    sp.img.put(35, 9, hx('#ffffff'))
    sp.img.line(34, 8, 37, 8, hx(FL))                                                              # heavy brow
    for x, y in ((39, 14), (41, 14), (43, 14), (40, 16), (42, 16), (38, 16)):                     # whisker pores
        sp.img.put(x, y, hx(ML))
    sp.img.put(43, 12, hx('#4a2a1a'))                                                              # nostril
    for y in range(19, 27, 2):                                                                     # pearl sheen on the tusks
        sp.img.put(38, y, hx('#ffe4f2') if y % 4 == 1 else hx('#e4f4ff'))
        sp.img.put(41, y + 1, hx('#ffe4f2') if y % 4 == 3 else hx('#e4f4ff'))
    for x in (29, 31, 33):
        sp.img.put(x, 30, hx(FL))
    sp.onto(s)
    for x0, y0, x1, y1 in ((45, 15, 46, 15), (45, 16, 47, 17), (44, 18, 46, 19)):                 # drooping whiskers
        s.line(x0, y0, x1, y1, '#fff5dc')
    s.put(44, 30, '#fff8fc')                                                                       # a pearl on the ice
    s.put(45, 30, '#e8d8f0')
    s.put(44, 31, '#d8c8e8')
    s.put(45, 31, '#c0b0d8')
    s.put(39, 30, '#ffffff')                                                                       # glint at a tusk tip
    return s


def lantern_angler():
    s = scenes.water(11, 'under')
    s.bands([(0, '#0a1029'), (8, '#080d22'), (16, '#060a1b'), (24, '#050815'), (30, '#030510')])   # black deep water
    LX, LY = 39.5, 4.5
    for r, c in ((17, '#0d1636'), (12.5, '#132048'), (8.5, '#1c2e5e'), (5.5, '#2c4678'), (3.8, '#4a6a96')):
        scenes.halo(s, LX, LY, r, c)                                                               # the lantern's glow
    for x, y, c in ((4, 4, '#3a5a8a'), (8, 30, '#2a4a7a'), (45, 28, '#3fd8d0'), (2, 20, '#2a4a7a'),
                    (45, 17, '#5f8fc8'), (14, 2, '#2a4a7a'), (30, 33, '#3fd8d0'), (22, 34, '#2a4a7a')):
        s.put(x, y, c)                                                                             # drifting specks

    sp = Sprite(48, 36, 0, 0, 1)
    K, KH, KL = '#3a2f6a', '#5e55a0', '#221a44'
    LIT, LIT2 = '#9c96de', '#7770c0'
    DK = '#2a2252'
    F, FH, FL = '#3e3272', '#5e54a0', '#241c48'
    sp.blob(["11,17 3.4,9.6 1.4,12.6 3.6,19 1.4,25.6 3.6,28.6 11,22"], F, FH, FL)                 # tail fin
    sp.blob(["14,9.6 10.6,5.6 13.4,5.2 18,7.6"], F, FH, FL)                                        # dorsal fin
    sp.blob(["17,29 14.6,33.4 18.6,32.6 21.6,30"], F, FH, FL)                                      # ventral fin
    body = [E(21, 19.5, 12.5, 11), "28,9 35,10.6 38.6,12.6 37.6,14.6 30,16.4",
            "26,24 34,19.6 41.4,17.4 42.4,19.6 40,24.6 34,29 25,30.6"]
    m = sp.blob(body, K, KH, KL, hd=2, ld=2)                                                       # round body, jutting jaw
    for x, y in m:                                                                                 # lit by the lantern, dark below
        d = math.hypot(x + .5 - LX, y + .5 - LY) + (1.6 if (x + y) % 2 else 0)                    # dithered steps
        c = sp.img.p[y][x]
        if d < 14:
            sp.img.p[y][x] = hx(LIT)
        elif d < 18.5:
            sp.img.p[y][x] = hx(LIT2)
        elif d < 23 and c != hx(KL):
            sp.img.p[y][x] = hx(KH)
        elif d > 30 and c != hx(KL):
            sp.img.p[y][x] = hx(DK)
    sp.blob(["38.2,14.2 31,16.6 29,19.4 31,22.6 41.8,19.6 42,16.8"], '#5a1430', None, '#2a0a1a')   # open mouth
    sp.blob(["23,19 17.4,23.4 19,26.4 24,23"], F, FH, FL)                                          # pectoral fin
    sp.disc(LX, LY, 3.0, '#f0a83a')                                                                # the lantern: orange rim ...
    sp.disc(LX - .2, LY - .2, 2.4, '#ffe27a')                                                      # ... yellow bulb ...
    sp.outline(OUT)
    sp.disc(LX - .3, LY - .3, 1.4, '#ffffff')                                                      # ... white-hot core
    for (x0, y0), (x1, y1) in zip(((25, 8), (27, 3), (30, 1), (34, 1)), ((27, 3), (30, 1), (34, 1), (37, 2))):
        sp.img.line(x0, y0, x1, y1, hx('#a49ce6'))                                                 # the stalk, catching the light
    for x in (32, 34, 36, 38):                                                                     # needle teeth, upper jaw
        y0 = int(16.6 - (x - 31) * 2.4 / 7.2)
        sp.img.put(x, y0, hx('#f4f0ff'))
        sp.img.put(x, y0 + 1, hx('#f4f0ff'))
    for x in (33, 35, 37, 39, 41):                                                                 # lower jaw
        y0 = int(22.4 - (x - 31) * 3 / 10.8)
        sp.img.put(x, y0 - 1, hx('#f4f0ff'))
        sp.img.put(x, y0 - 2, hx('#f4f0ff'))
    sp.disc(29, 11.5, 1.7, '#cfe6ff')                                                              # small pale eye
    sp.img.rect(28, 11, 29, 12, hx('#0a0614'))
    sp.img.put(28, 11, hx('#ffffff'))
    for x, y in ((15, 14), (18, 11), (13, 20), (22, 15), (16, 26), (25, 27), (20, 9)):              # warty skin
        sp.img.put(x, y, hx(KL))
    for y in (19, 22, 25):                                                                         # tail fin rays
        sp.img.put(5, y, hx(FL))
        sp.img.put(6, y, hx(FL))
    sp.onto(s, 0, 0)
    return s


def aurora_beluga():
    s = scenes.water(11, 'under')
    s.bands([(0, '#070a24'), (4, '#0c1236'), (8, '#111a48'), (10, '#0f2a56'), (16, '#0d244c'),
             (23, '#0a1d40'), (29, '#071532')])
    for x in range(48):                                                                                # aurora: violet crown, green ribbon, curtains
        yv = 1.4 + .9 * math.sin(x * .2 + 1.5)
        yg = 4.0 + 1.5 * math.sin(x * .28) + .5 * math.sin(x * .13 + 1)
        for y in range(0, 9):
            d = y - yg
            if abs(d) < .8:
                s.put(x, y, '#6ff0b0')
            elif -1.8 < d < 0 and (x + y) % 2 == 0:
                s.put(x, y, '#3aa88e')
            elif 0 < d < 3.5 and x % 3 != 1 and (x + y) % 2 == 0:
                s.put(x, y, '#2a8a7a' if d < 2 else '#1f5a66')
            elif abs(y - yv) < .7 and (x + y) % 2 == 0:
                s.put(x, y, '#9a6ee6')
    for x, y in ((6, 0), (17, 1), (29, 0), (41, 2), (12, 7)):
        s.put(x, y, '#e8f0ff')
    for x in range(48):                                                                                # the surface seen from below
        s.put(x, 9, '#3f7fb0' if (x * 3) % 7 < 4 else '#7fc0e0')
        if (x * 5) % 9 < 3:
            s.put(x, 10, '#2a5a8c')
    for y in range(11, 30):                                                                            # faint aurora light in the water
        for x in range(48):
            if (x - y * .5) % 15 < 2 and (x + y) % 2 == 0:
                s.put(x, y, blend(s.p[y][x], '#5fe0a0', .16 * (1 - (y - 11) / 20)))
    scenes.poly(s, [(0, 7.6), (5, 7.6), (7, 9.5), (5, 11.4), (0, 11.6)], '#7fa8c8')                     # ice floes at the edges
    scenes.poly(s, [(0, 7.6), (5, 7.6), (6.4, 9.2), (0, 9.2)], '#e4f2fa')
    scenes.poly(s, [(48, 7.6), (44, 7.6), (42, 9.5), (44, 11), (48, 11.2)], '#7fa8c8')
    scenes.poly(s, [(48, 7.6), (44, 7.6), (42.6, 9.2), (48, 9.2)], '#e4f2fa')
    for x, y in ((3, 32), (15, 34), (26, 33), (44, 31)):
        s.put(x, y, '#8fb8e8')

    sp = Sprite(48, 36, 0, 0, 1)
    W, WH, WL = '#eef4f6', '#ffffff', '#a9b8dc'
    sp.blob(["8.6,20 5,18.4 1.6,16 0.6,17 2.8,20.8 0.6,24.8 1.8,25.4 5,23.2 8.6,22.6"], W, WH, WL)     # flukes
    body = "8,20.4 12,18.2 18,16 24,15 29,15.4 32,16.8 33.6,18 34,28 27,29.8 20,29.2 14,27.2 10,24.6 7.6,22.2"
    parts = [body, E(38.8, 17.8, 6.6, 6.8), E(37, 24.4, 7.2, 4.4), E(44.4, 23.4, 3, 2)]                  # body, tall melon, throat, beak
    m = sp.blob(parts, W, WH, WL, hd=2, ld=2)
    ys = [y for _, y in m]
    y0, y1 = min(ys), max(ys)
    for x, y in m:                                                                                     # aurora tint: green back, violet belly
        t = (y - y0) / max(1, y1 - y0)
        c = sp.img.p[y][x]
        c = blend(c, '#7ff0b8', .38 * (1 - t) ** 1.4)
        c = blend(c, '#a88ef0', .42 * t ** 1.4)
        sp.img.p[y][x] = c
    sp.blob([E(30.6, 29.6, 2.6, 2.8), "32.6,25.6 34.6,27.4 32.4,30.4 28.2,29"], '#e4e8f8', WH, '#8a7ed8')   # broad paddle flipper
    sp.outline(OUT)
    for x, y in ((10, 22), (15, 24), (21, 26)):                                                        # soft body creases
        sp.img.put(x, y, hx('#b8b0e8'))
    sp.img.rect(38, 20, 39, 21, hx('#12090c'))                                                         # eye
    sp.img.put(38, 20, hx('#ffffff'))
    for x, y in ((40, 23), (41, 24), (42, 24), (43, 24), (44, 24), (45, 23)):                           # gentle smile
        sp.img.put(x, y, hx('#5a6a98'))
    sp.img.put(28, 16, hx('#5fb8a0'))                                                                  # blowhole
    for x, y in ((36, 13), (37, 12)):                                                                  # shine on the melon
        sp.img.put(x, y, hx('#ffffff'))
    sp.onto(s)
    for x, y in ((46, 18), (45, 15), (47, 13)):                                                        # bubbles
        s.put(x, y, '#d8f6ff')
    return s


def prism_shrimp():
    s = scenes.water(11, 'under')
    scenes.shadow(s, 24, 32, 17, '#a8946a')
    sp = Sprite(48, 36, 0, 0, 1)
    PAL = {'G': ('#3fcf5a', '#a4f590', '#22803a'), 'B': ('#3a7ee8', '#9cd0ff', '#22489e'),
           'R': ('#e6403c', '#ff9c84', '#9c2232'), 'O': ('#f7a12c', '#ffd77a', '#b4601a')}
    for x in (26, 30, 34):                                                       # walking legs
        sp.line(x, 23, x - 1, 29, PAL['O'][2])
        sp.line(x - 1, 29, x + 1, 30, PAL['O'][0])
    for x in (13, 17, 21):                                                       # swimmerets
        sp.blob([E(x, 25.6, 1.2, 1.8)], *PAL['R'])
    sp.blob(["9,22 4,16.6 2,18.6 4.4,22.6 1.2,25.6 3.4,29 9,25.6"], *PAL['B'])   # spread tail fan
    sp.blob(_tube("36.4,17,.9 35.6,12,.9"), PAL['G'][2])                         # far eye stalk
    sp.blob([E(35.4, 10.6, 2.1, 2.0)], '#2a9a92', '#5fd8c8', '#1a6a66')         # far eye
    body = _tube("7,24,2.8 11,21.6,4 17,19.8,4.9 23,19,5.2 29,19.2,5 34,19.8,4.4 39,20.6,3.4 43,21.4,2.2")
    m = sp.mask(body)
    bands = ((11, 'B'), (15, 'R'), (19, 'O'), (23, 'G'), (27, 'B'), (31, 'R'), (99, 'G'))

    def band(x):
        return next(c for b, c in bands if x < b)
    for x, y in m:                                                               # prism-banded shell
        base, hi, lo = PAL[band(x)]
        c = base
        if (x, y - 1) not in m:
            c = hi
        elif (x, y + 1) not in m or (x, y + 2) not in m:
            c = lo
        elif band(x + 1) != band(x):
            c = lo
        elif (x, y - 2) not in m:
            c = hi
        sp.img.p[y][x] = hx(c)
    for b, _ in bands[:-1]:                                                      # notches between segments
        ys = [y for (x, y) in m if x == b]
        if ys:
            sp.img.clear(b, min(ys))
    sp.blob(_tube("39,18,1 40,13,1"), *PAL['G'])                                 # near eye stalk
    sp.blob([E(40.4, 10.4, 2.5, 2.3)], '#4fd0c0', '#c8fff4', '#2a9a92')         # near eye, big and round
    sp.blob([E(44.2, 18.6, 1.8, 1)], *PAL['O'])                                  # antennal scale
    sp.blob(_tube("35,23,1.6 39.6,26,2"), *PAL['R'])                             # folded raptorial arm
    sp.blob([E(42.4, 25.4, 2.4, 2.2)], '#f05a6a', '#ffd0c0', PAL['R'][2], hd=2)  # the club
    sp.outline(OUT)
    sp.img.put(41, 24, hx('#ffffff'))
    for x in (39, 40, 41, 42):                                                   # eye midband
        sp.img.put(x, 11, hx('#2a7a8a'))
    sp.img.rect(40, 10, 41, 11, hx('#12090c'))
    sp.img.put(39, 9, hx('#ffffff'))
    sp.img.put(35, 11, hx('#12090c'))
    for pts, c in (([(44, 20), (46, 16), (47, 11)], '#ffd77a'), ([(44, 21), (46, 19), (47, 17)], '#ff9c84'),
                   ([(43, 19), (44, 14), (46, 9)], '#ffd77a')):                  # antennae
        for a, b in zip(pts, pts[1:]):
            sp.img.line(a[0], a[1], b[0], b[1], hx(c))
    for a, b in (((8, 23), (4, 18)), ((8, 24), (3, 25)), ((8, 25), (4, 28))):    # fan rays
        sp.img.line(a[0], a[1], b[0], b[1], hx('#22489e'))
    for x, y in ((3, 17), (2, 19), (2, 25), (3, 28)):
        sp.img.put(x, y, hx('#ffd77a'))
    for x, y in ((16, 17), (24, 16), (32, 17)):                                  # shell shine
        sp.img.put(x, y, hx('#ffffff'))
    sp.onto(s, 0, 1)
    for bx, by in ((44, 4), (46, 2), (29, 6)):
        s.put(bx, by, '#e6fbff')
    return s


def glacier_narwhal():
    s = scenes.water(11, 'under')
    s.bands([(0, '#4a8cc4'), (6, '#3a76b0'), (12, '#2c6098'), (18, '#214c82'), (24, '#18396a'), (30, '#102a54')])  # cold deep water
    for y in range(32):                                                                                # light through the ice
        for x in range(48):
            if (x + y * .6 + 3) % 13 < 3 and (x + y) % 2 == 0:
                s.put(x, y, blend(s.p[y][x], '#bfe8ff', .2 * (1 - y / 36)))
    scenes.poly(s, [(0, 0), (48, 0), (48, 4.4), (40, 5.4), (34, 7.4), (26, 6.6), (18, 7.6), (10, 6.2), (4, 6.8), (0, 5.4)], '#8cc4e2')  # submerged ice
    scenes.poly(s, [(0, 0), (48, 0), (48, 2.8), (38, 3.6), (30, 4.6), (20, 4.2), (12, 4.8), (4, 4), (0, 3.6)], '#e6f6ff')                # the floe
    for x in range(48):
        if x % 2 == 0:
            s.put(x, 0, '#ffffff')
    for x, y in ((8, 2), (9, 3), (22, 2), (23, 3), (36, 1), (41, 2)):
        s.put(x, y, '#bfe4f4')
    for x, y in ((14, 9), (15, 8), (43, 25), (6, 31), (44, 30), (12, 33)):                            # bubbles and specks
        s.put(x, y, '#d8f6ff')

    def tube(path, n=8):
        p = [tuple(float(v) for v in q.split(',')) for q in path.split()]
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

    sp = Sprite(48, 36, 0, 0, 1)
    B, BH, BL = '#8ea4bc', '#c4d4e4', '#5f7690'
    sp.blob(["7.4,15.4 3.6,10.2 0.6,9 1.6,12.2 4,14.8", "7.4,17.4 3.6,17 0.4,19.4 2.6,20.6 5.6,19.6"], B, BH, BL)  # two fluke lobes
    body = tube("5.6,15.8,1.5 8.6,16.8,2.4 12.6,18.8,4.2 17.6,20.2,6.4 23.4,20.4,7.4 29,20,6.8 33,19.8,5.2 35.8,20,3.6")
    m = sp.blob(body + [E(34, 19.2, 4.8, 4.4)], B, BH, BL, hd=2)                                       # arched body, round melon
    for x, y in m:                                                                                     # white belly along the underside
        if x >= 11 and (x, y + 1) in m:
            if (x, y + 2) not in m or (x, y + 3) not in m:
                sp.img.p[y][x] = hx('#eef4fa')
            elif (x, y + 4) not in m and x < 35:
                sp.img.p[y][x] = hx('#c8d6e4')
    for x, y in m:                                                                                     # dark mottling on the back
        if 7 < x < 31 and (x, y - 1) in m and all((x, y + k) in m for k in range(1, 6)):
            h = (x * 37 + y * 91 + x * y * 7) % 11
            if h == 0:
                sp.img.p[y][x] = hx('#4f6680')
            elif h == 4:
                sp.img.p[y][x] = hx('#6e86a0')
    sp.blob(["24,25.2 21.4,30.2 25.4,28.8 27.6,25.6"], B, BH, BL)                                     # flipper
    tusk = [(38 + i, 18 - i) for i in range(10)]
    for x, y in tusk:
        sp.img.put(x, y, hx('#eefaff'))
        sp.img.put(x - 1, y, hx('#eefaff'))
    sp.outline(OUT)
    for i, (x, y) in enumerate(tusk):                                                                  # clear ice with spiral grooves, bright tip
        groove = i % 3 == 2 and i < 8
        sp.img.put(x, y, hx('#ffffff' if i >= 7 else '#8cc8e8' if groove else '#e6f8ff'))
        sp.img.put(x - 1, y, hx('#ffffff' if i >= 7 else '#5f9cc8' if groove else '#b4e2f6'))
    sp.img.rect(31, 18, 32, 18, hx('#12090c'))                                                         # eye
    sp.img.put(31, 17, hx('#eef4fa'))
    for x in (34, 35, 36):                                                                             # mouth
        sp.img.put(x, 21, hx('#4f6680'))
    sp.onto(s, 0, 0)
    s.put(47, 7, '#ffffff')                                                                            # glint at the tip
    return s


def reed_duck():
    s = scenes.water(2)
    scenes._reed(s, 13, 6, 19)                                                     # extra reeds behind the duck
    scenes._reed(s, 24, 4, 17, head=False)
    sp = Sprite(48, 36, 0, 0, 1)
    GR, GRH, GRL = '#c4c5ca', '#ececf0', '#8e8f98'
    WG, WGH, WGL = '#93877a', '#b8ad9e', '#665c52'
    BR, BRH, BRL = '#8a4a2e', '#b46e46', '#5e2e1c'
    GN, GNH, GNL = '#2f8a4a', '#5cc06a', '#1d5a34'
    BL, BLH, BLL = '#f2c230', '#ffe07a', '#c08a1c'
    sp.blob(["10,15.6 3,13 1.4,15.6 4.6,20.6 10,21.6"], '#2a2a30', '#4a4a56', '#16161c')   # black tail
    sp.blob([E(21, 21.4, 15, 6.6), "8,17 14,14.6 22,14.4 22,20 8,22"], GR, GRH, GRL, hd=2, ld=2)  # grey body, back rising to the tail
    sp.blob(["29,16.6 20,14.8 12,15.2 5.6,17 10.6,20.4 21,21.4 28.6,19.8"], WG, WGH, WGL)  # folded wing
    sp.blob(["9,16.2 5.4,17 8.6,19.6 11,18.6"], '#4a4038')                         # dark wing tip
    sp.blob([E(33, 21, 5.6, 5.6)], BR, BRH, BRL)                                   # brown chest
    sp.blob(["30,10 37.5,10 38,16.6 30.6,16.6"], GN, GNH, GNL)                     # neck
    sp.blob([E(34, 9.2, 5.6, 4.9)], GN, GNH, GNL, hd=2)                            # glossy green head
    sp.blob(["38.4,8.8 43.8,9.8 45,11.6 43.2,12.8 38.6,12.6"], BL, BLH, BLL)       # yellow bill
    sp.erase("0,27.2 48,27.2 48,36 0,36")                                          # below the waterline
    sp.outline(OUT)
    for x in range(30, 39):                                                        # white neck ring
        q = sp.img.get(x, 16)
        if q[3] and q != hx(OUT):
            sp.img.put(x, 16, hx('#f4f4f0'))
    for x in range(19, 25):                                                        # blue speculum edged in white
        sp.img.put(x, 18, hx('#4f70e0'))
        sp.img.put(x, 19, hx('#f4f4f0'))
    for x0, y0, x1, y1 in ((14, 16, 17, 17), (25, 16, 27, 17), (13, 19, 17, 20)):  # feather lines on the wing
        sp.img.line(x0, y0, x1, y1, hx(WGL))
    for x, y in ((2, 16), (3, 17), (2, 15)):                                       # white tail tips
        sp.img.put(x, y, hx('#f0f0f0'))
    for x, y in ((8, 14), (7, 13), (7, 12), (8, 11), (9, 11), (10, 12)):           # curled drake feather
        sp.img.put(x, y, hx('#16161c'))
    sp.img.rect(35, 7, 36, 8, hx('#12090c'))                                       # eye
    sp.img.put(35, 7, hx('#ffffff'))
    sp.img.put(45, 11, hx('#5a3a14'))                                              # bill nail
    sp.img.put(41, 10, hx('#a07018'))                                              # nostril
    sp.onto(s)
    for x in range(7, 37):                                                         # its dark reflection
        s.put(x, 28, '#2f6d90' if x < 29 else '#4a4a5a')
        if 9 < x < 35 and x % 2:
            s.put(x, 29, '#2f6d90')
    for x in list(range(2, 7)) + list(range(38, 45)):                              # ripple rings at the waterline
        s.put(x, 27 + (x in (2, 3, 43, 44)), '#d4f2fa')
    for x in list(range(0, 6)) + list(range(41, 48)):
        s.put(x, 30, '#a9e1ee')
    s.rect(10, 31, 16, 31, '#a9e1ee')
    s.rect(26, 31, 33, 31, '#a9e1ee')
    s.rect(18, 33, 23, 33, '#a9e1ee')
    return s


def tide_starfish():
    s = scenes.water(11, 'under')
    s.bands([(0, '#a6e6d8'), (5, '#86d6cc'), (11, '#66c2c0'), (18, '#4fabb2'), (25, '#3f93a2'), (31, '#347e92')])  # shallow tide pool
    for y in range(30):                                                                                # rippling light on the pool floor
        for x in range(48):
            if (x + 3 * math.sin(y * .5) + y * .4) % 11 < 1.6 and (x + y) % 2 == 0:
                s.put(x, y, blend(s.p[y][x], '#e8fff8', .45))
    for x in range(48):                                                                                # a little foam at the top
        if (x * 3) % 5 < 3:
            s.put(x, 0, '#ffffff')
        if (x * 7) % 11 < 3:
            s.put(x, 1, '#e6fbf6')
    scenes.ell(s, 24, 35, 25, 10, '#3e4556')                                                           # the wet rock
    scenes.ell(s, 22, 33, 20, 7, '#535b6e')
    scenes.ell(s, 19, 30, 11, 3, '#6b7488')
    for x, y in ((8, 31), (12, 29), (36, 29), (40, 31), (30, 34), (15, 34)):                           # wet shine
        s.put(x, y, '#9fb0c4')
    for x0, hgt, ph in ((2, 12, 0), (4, 8, 2), (45, 13, 1), (43, 7, 3)):                               # seaweed
        for i in range(hgt):
            s.put(x0 + round(math.sin((i + ph) * .7)), 30 - i, '#2e8a5c' if i % 3 else '#49ad72')
    for bx, by in ((40, 6), (42, 3), (6, 8)):                                                          # bubbles
        s.put(bx, by, '#ffffff')
        s.put(bx + 1, by - 1, '#c8f2ec')

    sp = Sprite()
    R, RH, RL = '#e8582e', '#ff9a5e', '#a8322a'
    arms = ("0,-3,4.4 0,-8,3.5 .3,-11.6,2.5 0,-14,1.5",
            "-3,-1,4.4 -8,-2.6,3.5 -12,-3.8,2.5 -15.6,-4.8,1.5",
            "3,-1,4.4 8,-3,3.5 12,-6,2.7 14,-9.6,2.1 13.4,-12.6,1.6 11.8,-13.6,1.2 10.6,-13,.9",   # the waving arm, curled up
            "-2,2.4,4.4 -5,7,3.5 -7.4,10.6,2.5 -9.2,13.4,1.5",
            "2,2.4,4.4 5,7,3.5 7.4,10.6,2.5 9.2,13.4,1.5")
    shapes = []
    for a in arms:
        shapes += _tube(a)
    shapes.append(E(0, .3, 6.4, 6))
    sh = Sprite()                                                                                      # its wet shadow on the rock
    sh.fill({(x, y) for x, y in sh.mask(shapes) if y >= 24}, '#2e3444')
    sh.onto(s, 1, 1)
    sp.blob(shapes, R, RH, RL, hd=1, ld=2)
    sp.outline(OUT)
    _creases(sp, '#8a2a24')
    for a in arms:                                                                                     # rows of pale dots along each arm
        p = _pts(a)
        segs = [(o, q, math.hypot(q[0] - o[0], q[1] - o[1])) for o, q in zip(p, p[1:])]
        total = sum(L for _, _, L in segs)
        for k in range(12):
            d = 2.0 + k * 2.4
            if d >= total - 1.4:
                break
            acc = 0
            for o, q, L in segs:
                if acc + L >= d:
                    t = (d - acc) / L
                    sp.dot(o[0] + (q[0] - o[0]) * t, o[1] + (q[1] - o[1]) * t, '#ffe6c0')
                    break
                acc += L
    for x, y in ((24, 13), (19, 17), (29, 17)):
        sp.img.put(x, y, hx('#ffe6c0'))
    for x0 in (21, 25):                                                                                # eyes
        sp.img.rect(x0, 16, x0 + 1, 17, hx('#12090c'))
        sp.img.put(x0, 16, hx('#ffffff'))
    for x, y in ((22, 20), (23, 21), (24, 21), (25, 20)):                                              # smile
        sp.img.put(x, y, hx('#6a1a1a'))
    sp.onto(s, 0, 0)
    return s

# ---------------------------------------------------------------- the First Winter (event cards, drafted with tools/art/draft.mjs)

def frost_stag():
    s = scenes.water(11, 'under')
    s.bands([(0, '#070b26'), (6, '#0c1336'), (12, '#111b46'), (18, '#172456'), (24, '#1d2e64')])   # winter night
    for x in range(48):                                                                                # faint aurora band
        yg = 5.5 + 1.5 * math.sin(x * .25 + .5) + .6 * math.sin(x * .11)
        for y in range(0, 12):
            d = y - yg
            if abs(d) < .7:
                s.put(x, y, '#2f9a80' if (x + y) % 2 == 0 else '#22606a')
            elif 0 < d < 3 and x % 3 != 1 and (x + y) % 2 == 0:
                s.put(x, y, '#1a3a5c')
    for x, y in ((3, 1), (15, 3), (21, 0), (46, 8), (9, 13), (40, 17)):                                # stars
        s.put(x, y, '#c8d8ff')
    for x in range(48):                                                                                # far snowy hills
        h = int(26 - (2 + 1.5 * math.sin(x * .3) + math.sin(x * .13 + 1)))
        s.rect(x, h, x, 30, '#22346a')
        s.put(x, h, '#34487e')
    for px_, top in ((3, 15), (45, 18)):                                                               # dark pines
        scenes.poly(s, [(px_ + .5, top), (px_ - 3.5, 30), (px_ + 4.5, 30)], '#101a40')
        scenes.poly(s, [(px_ + .5, top), (px_ - 1, 22), (px_ + .5, 22)], '#1a2a58')
    s.rect(0, 30, 47, 35, '#3c5284')                                                                   # snow field
    for x in range(48):
        s.put(x, 30, '#5a72a6' if (x * 3) % 5 < 3 else '#4a6294')
        if (x * 7) % 11 < 2:
            s.put(x, 32 + (x % 3), '#5068a0')
    scenes.shadow(s, 21, 34, 12, '#2c3e6c')
    for x, y in ((6, 6), (13, 9), (20, 11), (2, 25), (44, 23), (22, 5), (9, 2), (38, 18)):              # falling snow
        s.put(x, y, '#ffffff')
    for x, y in ((6, 6), (2, 25)):
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            s.put(x + dx, y + dy, '#8aa4d4')

    sp = Sprite(48, 36, 0, 0, 1)
    C, CH, CL = '#9cc4e6', '#d6eefc', '#6488bc'
    A, AH, AL = '#bff0ff', '#ffffff', '#5aa8d8'
    sp.blob(["16,23 18,23 17.4,28 18,34 16.4,34 16,28", "29.6,22 31.4,22 31.2,28 31.8,34 30.2,34 29.8,28"],
            CL, None, '#4e6c9e')                                                                       # far legs
    for t in ("36.2,7,1 38,4.6,.9 40.6,2.8,.8 43.4,2.2,.65 45.6,3,.5",                                # far antler
              "38,4.6,.7 38.6,1.2,.5", "40.8,2.8,.6 42,.8,.45"):
        sp.blob(_tube(t), A, AH, AL)
    sp.blob(["9,16.6 6.8,15.8 7,18 8.8,18.6"], C, CH, CL)                                              # tail
    m = sp.blob([E(19.5, 19.5, 10.5, 5), E(12, 19.8, 4.2, 4.6), E(28, 19, 4.4, 5.2)], C, CH, CL, hd=2, ld=2)  # body
    for x, y in m:                                                                                     # white frost on the back
        if 7 <= x <= 28:
            if (x, y - 1) not in m:
                sp.img.p[y][x] = hx('#ffffff')
            elif (x, y - 2) not in m and (x + y) % 2 == 0:
                sp.img.p[y][x] = hx('#eef8ff')
    sp.blob(["10,20 14.6,21 13.6,25 12.4,28 12.8,34 11.2,34 10.8,28.4 10.4,25",
             "24.4,22 26.8,22 26.2,28 26.4,34 24.8,34 24.8,28"], C, CH, CL)                            # near legs
    sp.blob(["26,17 29.6,10.6 32.6,8 35.4,9.6 32.4,15 30.6,21"], C, CH, CL)                            # raised neck
    sp.blob(["33,7.6 29.8,6 30.6,8.8"], C, CH, CL)                                                     # ear
    sp.blob([E(35.4, 9.4, 3, 2.5)], C, CH, CL)                                                         # head
    sp.blob(["35.6,8 40.6,9.6 41,11.4 36,12"], '#c8e2f4', '#eef8ff', '#8aaed2')                        # tapered muzzle
    for t in ("34.6,7,1.1 33,4.4,1 30.4,2.4,.85 27,1.8,.7 24.4,2.6,.55",                              # near antler
              "33,4.2,.75 33.8,1,.5", "30.4,2.4,.65 29.6,.6,.5", "27.2,1.8,.55 26.4,.6,.45"):
        sp.blob(_tube(t), A, AH, AL)
    for y in (33, 34):                                                                                 # dark hooves
        for x in range(48):
            if sp.img.p[y][x][3]:
                sp.img.p[y][x] = hx('#2a3150')
    sp.outline(OUT)
    _creases(sp, '#4e6c9e')
    for x, y in ((30, 13), (31, 15), (30, 17)):                                                        # frosty throat ruff
        sp.img.put(x, y, hx('#ffffff'))
    sp.img.rect(35, 8, 36, 9, hx('#12090c'))                                                           # eye
    sp.img.put(35, 8, hx('#ffffff'))
    sp.img.put(40, 10, hx('#2a3048'))                                                                  # nose
    sp.img.put(38, 11, hx('#5a78a8'))                                                                  # mouth
    sp.img.put(39, 11, hx('#5a78a8'))
    for x, y in ((34, 1), (38, 1), (29, 1), (42, 1)):                                                  # glints on the ice antlers
        if sp.img.get(x, y)[3] and sp.img.get(x, y) != hx(OUT):
            sp.img.put(x, y, hx('#ffffff'))
    for x, y in ((32, 4), (40, 3), (28, 2)):
        sp.img.put(x, y, hx('#ffffff'))
    sp.onto(s)
    for cx, cy, rx, ry, c in ((44, 11.4, 1.6, 1.1, '#5e7cb2'), (46.4, 10.2, 1.6, 1.3, '#5e7cb2'),     # cold breath, a soft puff
                              (44.2, 11.2, 1, .7, '#a8c4e6'), (46.4, 10, 1, .8, '#a8c4e6')):
        scenes.ell(s, cx, cy, rx, ry, c)
    for x, y in ((44, 11), (46, 10), (42, 12)):
        s.put(x, y, '#e6f4ff')
    s.put(43, 12, '#7f9cc8')
    return s


def tide_leviathan():
    s = scenes.water(5, 'shore')
    s.bands([(0, '#090a1a'), (6, '#0e1128'), (12, '#151a36'), (18, '#1c2342'), (23, '#232b4c')])   # stormy night
    for cx, cy, rx, ry, c in ((10, 2, 11, 3.4, '#1a1f3c'), (34, 1, 12, 2.6, '#181d38'), (22, 5.5, 7, 1.8, '#20264a'),
                              (44, 6, 6, 1.6, '#1e2444')):
        scenes.ell(s, cx, cy, rx, ry, c)
    for x, y in ((11, 4), (10, 5), (10, 6), (9, 7), (10, 8), (9, 9), (8, 10), (8, 11)):            # lightning
        s.put(x, y, '#fff4b0')
    r = 11
    for i in range(18):                                                                            # rain
        r = (r * 1103515245 + 12345) & 0x7fffffff
        x, y = r % 48, (r // 48) % 22 + 2
        s.put(x, y, '#3a4668')
        s.put(x - 1, y + 1, '#2e3858')

    def top(x):
        return 26 + round(1.2 * math.sin(x * .6) + .7 * math.sin(x * .23 + 1))

    for x in range(48):                                                                            # rough dark sea
        t = top(x)
        s.rect(x, t, x, 35, '#14294a')
        s.rect(x, max(t + 1, 31), x, 35, '#0e1e3a')
        s.put(x, t, '#8fa8c4' if (x * 3) % 5 else '#dfeaf2')
        if (x * 7) % 9 == 0:
            s.put(x, t + 3, '#2c4a70')

    sp = Sprite(48, 36, 0, 0, 1)
    B, BH, BL = '#2a62c0', '#5a92e6', '#173a7c'
    T, TH, TL = '#6fe0d6', '#b8fff4', '#3aa6ae'
    FN, FNH, FNL = '#4fb8e8', '#a0e4fa', '#2a74b4'

    paths = ["8,31,2.2 7.4,25,1.9 5.6,20.4,1.5 3.8,17.8,1.1",
             "11,31,3 12,22,3.1 14.8,15,3.3 19.6,12.5,3.4 24.4,15,3.3 26.6,22,3.1 27,31,3.1",
             "34.6,31,3.4 35,23,3.2 35.6,16,3 37,11,2.8 39.6,8.6,2.7"]
    tubes = [[(e[1], e[2], e[3]) for e in _tube(p)] for p in paths]

    def tan(pts, i):
        a, b = pts[max(i - 1, 0)], pts[min(i + 1, len(pts) - 1)]
        tx, ty = b[0] - a[0], b[1] - a[1]
        n = math.hypot(tx, ty) or 1
        return tx / n, ty / n

    spikes = []                                                                                    # big fin crest along the back
    for k, pts in enumerate(tubes):
        if k == 0:
            continue
        for i in range(3, len(pts) - 1, 5):
            cx, cy, rr = pts[i]
            if cy > 21:
                continue
            tx, ty = tan(pts, i)
            nx, ny = ty, -tx
            b1 = (cx + nx * (rr - .6) + tx * 1.8, cy + ny * (rr - .6) + ty * 1.8)
            b2 = (cx + nx * (rr - .6) - tx * 1.8, cy + ny * (rr - .6) - ty * 1.8)
            tip = (cx + nx * (rr + 3.2) - tx * 2.0, cy + ny * (rr + 3.2) - ty * 2.0)
            spikes.append([b1, tip, b2])
    spikes += [_pts("38.4,6.4 33,1.6 35.8,7.6"), _pts("40.4,5 38.8,0.4 42.4,4.8")]                # head fins
    spikes.append(_pts("37.8,10.6 33.4,13.6 37.4,12.4"))                                           # gill fin
    spikes += [_pts("4.4,18.6 0.4,11.4 2.2,17.2"), _pts("4.2,18.8 0.2,22 2.8,19.6")]              # tail fluke
    sp.blob(spikes, FN, FNH, FNL)

    sp.blob(["41.4,8 47,8.6 46,11.4 41.4,11"], '#5a1430')                                         # open mouth
    head = [E(40.6, 8, 3.6, 3.1), "41.2,4.8 47.6,7 47.6,8.4 41.8,8.6"]
    lower = "41.4,10.4 46.4,11.4 46,12.8 41,12.4"
    shapes = [E(x, y, rr) for pts in tubes for x, y, rr in pts] + head + [lower]
    m = sp.blob(shapes, B, BH, BL)
    bel = []
    for pts in tubes:                                                                              # narrow pale belly on the inner side
        for i, (cx, cy, rr) in enumerate(pts):
            tx, ty = tan(pts, i)
            nx, ny = -ty, tx
            bel.append(E(cx + nx * rr * .75, cy + ny * rr * .75, max(rr * .42, .6)))
    bel.append(E(43.6, 12, 3.2, .9))
    bm = sp.mask(bel) & m
    for x, y in bm:
        c = T
        if (x, y + 1) not in m or (x + 1, y) not in m:
            c = TL
        elif (x - 1, y) not in bm and (x, y - 1) not in bm:
            c = TH
        sp.img.p[y][x] = hx(c)
    for x, y in m:                                                                                 # faint scale rows
        if sp.img.p[y][x] == hx(B) and (x + 2 * y) % 5 == 0:
            sp.img.p[y][x] = hx('#2456b0')
    for x in range(48):                                                                            # below the waves
        for y in range(top(x) + 1, 36):
            sp.img.clear(x, y)
    sp.outline(OUT)
    _creases(sp, '#173a7c')
    sp.img.line(40, 5, 43, 5, hx(BL))                                                              # brow
    sp.img.rect(41, 6, 42, 7, hx('#5ff8ff'))                                                       # glowing eye
    sp.img.put(42, 6, hx('#ffffff'))
    for x, y in ((43, 9), (45, 9), (47, 9), (44, 11), (46, 11)):                                   # fangs
        if sp.img.get(x, y)[3] and sp.img.get(x, y) != hx(OUT):
            sp.img.put(x, y, hx('#ffffff'))
    sp.img.put(46, 7, hx('#0c1838'))                                                               # nostril
    for x, y in ((15, 14), (19, 11), (36, 14), (38, 10)):                                          # wet shine
        if sp.img.get(x, y)[3] and sp.img.get(x, y) != hx(OUT):
            sp.img.put(x, y, hx('#a8d0ff'))
    sp.onto(s)
    s.put(43, 6, '#3fc8e0')                                                                        # eye glow
    s.put(43, 7, '#2a90b0')
    for x0 in (7.5, 11, 27, 34.6):                                                                 # foam where it breaks the surface
        t = top(int(x0))
        scenes.ell(s, x0, t + .4, 3.6, 1.3, '#8fa8c4')
        scenes.ell(s, x0, t, 2.4, .7, '#eef5fb')
    for x, y in ((5, 23), (2, 25), (9, 21), (18, 23), (21, 21), (24, 24), (31, 22), (30, 25), (40, 24), (43, 22), (14, 9)):
        if not sp.img.get(x, y)[3]:
            s.put(x, y, '#ffffff')                                                                 # spray
    for x, y in ((6, 25), (20, 25), (41, 25), (31, 19)):
        if not sp.img.get(x, y)[3]:
            s.put(x, y, '#bcd3e4')
    return s


def abyss_kraken():
    s = scenes.water(10, 'under')
    s.bands([(0, '#173262'), (6, '#132a54'), (12, '#0f2147'), (18, '#0b1939'), (24, '#08122c'), (30, '#060d22')])   # dark navy deep
    for y in range(36):                                                                                # faint rays from far above
        for x in range(48):
            t = (x + .5 - 20) / (y + 20)
            d = min((min(t - a, b - t) for a, b in ((-.5, -.36), (-.1, .08), (.36, .5)) if a <= t <= b), default=-1)
            if d > .02 or (d >= 0 and (x + y) % 2 == 0):
                s.put(x, y, blend(s.p[y][x], '#6aa8e0', .5 * (1 - y / 40)))
    for x in range(48):                                                                                # black rocks below
        for y in range(35 - int(1 + 2 * abs(math.sin(x * .43 + 2)) + (x * 5 % 7 == 0)), 36):
            s.put(x, y, '#050a1c')
    for x, y, c in ((6, 30, '#2a9aa8'), (40, 33, '#3fd8d0'), (18, 3, '#8fb8e8'), (3, 2, '#5f8fc8')):
        s.put(x, y, c)

    sp = Sprite(48, 36, 0, 0, 1)
    V, VH, VL = '#6a3a9c', '#9a6ad0', '#3e2068'
    D, DH, DL = '#563084', '#7a52ae', '#331a58'
    SK = '#d8b0e0'

    def tent(path, cols, suck=True):
        m = sp.blob(_tube(path), *cols)
        if suck:
            for x, y in m:
                if (x, y + 1) not in m and (x, y - 1) in m and x % 2 == 0:
                    sp.img.p[y][x] = hx(SK)
        return m

    tent("30.5,11.5,1.6 29.4,7,1.4 30.4,3.6,1.1 33,2.2,.8 34.6,3.2,.6", (D, DH, DL), False)          # far tentacles
    tent("30,20.5,1.8 29.2,25.4,1.6 30.8,29.6,1.3 34.2,31.8,1 37,31,.7", (D, DH, DL), False)
    sp.blob(["10,11 4.6,4.4 2,6.6 2.6,12.8", "10,18 4.6,24.6 2,22.4 2.6,16.2"], V, VH, VL)            # the fins at the tip
    mantle = "2,14.5 5.4,11.6 10,9.8 17,9 23,9.6 27.4,11.4 29,14.5 27.6,18.2 23,20 16,20.4 9.4,19.4 5,17.4"
    m = sp.blob([mantle], V, VH, VL, hd=2, ld=2)                                                       # long mantle
    for x, y in m:                                                                                     # darker ridge along the back, pale belly line
        if 6 <= x <= 26 and (x, y - 2) not in m and (x, y - 1) in m:
            sp.img.p[y][x] = hx('#56308a')
        elif 6 <= x <= 25 and (x, y + 3) not in m and (x, y + 2) in m and (x + y) % 2 == 0:
            sp.img.p[y][x] = hx('#8a5cc0')
    sp.blob([E(30.5, 15.5, 4, 4.4)], V, VH, VL, hd=2)                                                  # head
    tent("32,12,1.8 35,8,1.6 37.2,4.6,1.4 40,2.4,1.1 42.6,2.8,.9 43,5,.7 41.4,5.6,.6", (V, VH, VL))   # tentacles, curling forward and up
    tent("34,14.5,1.8 38.4,13,1.5 42,10.4,1.2 45,9,1 46.6,10.8,.8 45.4,12.2,.6", (V, VH, VL))
    tent("34,17.6,1.8 38.6,19,1.6 42.6,19,1.3 45.4,17.6,1 45.4,15.6,.7", (V, VH, VL))
    tent("32.6,20,1.8 35,24.6,1.6 39,27.6,1.3 43,27.8,1 44.8,25.6,.8 43.2,24,.6", (V, VH, VL))
    sp.outline(OUT)
    _creases(sp, '#2a1448')
    for x, y in ((7, 14), (11, 12), (15, 15), (19, 12), (13, 17), (21, 15), (24, 17), (25, 12),
                 (36, 7), (39, 13), (40, 19), (37, 25), (30, 6), (30, 25), (43, 10)):                  # glowing blue spots
        if sp.img.get(x, y)[3] and sp.img.get(x, y) != hx(OUT):
            sp.img.put(x, y, hx('#7ff4ff'))
            q = sp.img.get(x + 1, y)
            if q[3] and q != hx(OUT):
                sp.img.put(x + 1, y, hx('#3aa8e6'))
    sp.disc(29.6, 14.6, 2.6, '#ffe27a')                                                                # big eye
    for x, y in ((27, 13), (32, 13), (27, 16), (32, 16)):
        sp.img.put(x, y, hx('#e09a2a'))
    sp.img.rect(29, 13, 30, 16, hx('#0a0614'))
    sp.img.put(28, 13, hx('#ffffff'))
    for x in range(27, 33):                                                                            # heavy lid
        q = sp.img.get(x, 11)
        if q[3] and q != hx(OUT):
            sp.img.put(x, 11, hx(VL))
    sp.onto(s)
    for bx, by in ((22, 5), (24, 2), (12, 4), (47, 22), (20, 27)):                                     # bubbles
        s.put(bx, by, '#d8f6ff')
        s.put(bx - 1 if bx > 46 else bx + 1, by - 1, '#8fc8ea')
    return s


def coral_hippocamp():
    s = scenes.water(3, 'under')
    for branches, c, cl in ((("16,34 16,30 14,28 14,26", "16,31 18,29 18,27", "14,28 12,27"), '#ff8ab0', '#c8406a'),
                            (("43,34 43,30 41,28 41,26", "43,31 46,28 46,26"), '#ffb04a', '#c8702c'),
                            (("27,34 27,31 25,30", "27,32 29,30"), '#58d8c6', '#2f9d92')):
        for b in branches:                                                         # corals on the sand
            p = _pts(b)
            for a, q in zip(p, p[1:]):
                s.line(a[0] + 1, a[1], q[0] + 1, q[1], cl)
                s.line(a[0], a[1], q[0], q[1], c)
            s.put(int(p[-1][0]), int(p[-1][1]), '#ffffff')

    G, GH, GL = '#2fb8a0', '#7ae8c8', '#1a7a74'
    FN, FNH, FNL = '#ff7aa0', '#ffc0d2', '#c8406a'
    BEL = '#c8f4e0'

    back = Sprite(48, 36, 0, 0, 1)                                                  # far foreleg on its own layer
    back.blob(["39.2,16.4 43.4,15.8 43,20.8 39.6,20.4"], '#d85a84', '#f08aaa', '#9a2a52')   # far leg fin
    back.blob(_tube("31,19,1.8 35.6,19.4,1.5 39.6,18.6,1.2"), '#1f8a80', '#3fae9e', '#14605c')   # reaching forward
    back.outline(OUT)
    for x, y in ((41, 17), (41, 19)):
        back.img.put(x, y, hx('#9a2a52'))
    back.onto(s)

    sp = Sprite(48, 36, 0, 0, 1)
    sp.blob(["5.4,19.6 1.2,14.6 3.6,11.6 6.6,12.6 9.8,15.4 7,19.4"], FN, FNH, FNL)  # pink tail fin
    tail = _tube("20,18.4,4.6 14.6,21.4,3.8 10,24.6,3 6.4,26,2.4 3.8,24.4,1.8 3.4,21.2,1.4 5.2,18.8,1")
    tm = sp.blob(tail, G, GH, GL, hd=1, ld=2)                                       # curling fish tail
    body = [E(24.5, 17.6, 8, 5), E(31, 16.6, 4.6, 5.2)]
    m = sp.blob(body, G, GH, GL, hd=2, ld=2)                                        # torso and chest
    for x, y in m:                                                                  # pale belly
        if x > 17 and ((x, y + 1) not in m or (x, y + 2) not in m):
            sp.img.p[y][x] = hx(BEL)
    sp.blob(_tube("30.6,14.6,4.2 32.6,10.4,3.4 35,6.4,2.8"), G, GH, GL)             # arched neck
    sp.blob(["35,3.6 35.4,-0.6 38,2.8"], G, GH, GL)                                 # upright ear
    head = [E(37.4, 6.4, 3.4, 3.4), "34.6,3.2 37.6,2.2 41,5 44.6,9.6 45,12 42.6,13.4 39.6,12.2 36.2,9.6 34.4,6.6"]
    sp.blob(head, G, GH, GL, hd=2)                                                  # bowed horse head
    sp.blob(["42,9.6 44.6,9.6 45,12 42.6,13.4 41,12"], '#9ef0dc', '#d8fff2', '#4fb8a8')   # pale muzzle
    for (x0, y0, x1, y1) in ((32, 4, 29, 0), (30, 8, 26, 5), (28, 11, 23, 9)):       # coral branches in the mane
        sp.line(x0, y0, x1, y1, FN)
    sp.blob(_tube("34.6,2.6,1.6 32.4,4.6,2 30.4,8,2.2 28.2,11.4,2 25.4,13.2,1.4"), FN, FNH, FNL)   # coral mane
    sp.blob(["35.4,26 39.2,26.2 40,29.8 35.8,29.2"], FN, FNH, FNL)                  # near leg fin
    sp.blob(_tube("32.4,20,2.2 36.2,22.4,1.8 37,25.8,1.5"), G, GH, GL)              # near foreleg, bent under
    sp.outline(OUT)
    _creases(sp, '#14605c')
    for x, y in ((30, 2), (31, 3), (27, 6), (25, 7), (24, 10), (26, 10), (22, 12), (21, 11)):   # seaweed strands
        sp.img.put(x, y, hx('#4fae3f'))
    for x, y in ((29, 0), (26, 5), (23, 9)):                                        # coral tips
        sp.img.put(x, y, hx('#ffffff'))
    for x, y in tm:                                                                 # scales on the tail
        if x < 17 and (x + 2 * y) % 5 == 0 and sp.img.p[y][x] == hx(G):
            sp.img.p[y][x] = hx(GL)
    for x, y in ((3, 14), (5, 13), (7, 15), (37, 28), (39, 28)):                    # fin rays
        sp.img.put(x, y, hx(FNL))
    sp.img.rect(38, 5, 39, 6, hx('#12090c'))                                        # eye
    sp.img.put(38, 5, hx('#ffffff'))
    sp.img.put(44, 11, hx('#14605c'))                                               # nostril
    for x, y in ((41, 12), (42, 13)):                                               # mouth
        sp.img.put(x, y, hx('#2a7a70'))
    for x, y in ((22, 14), (26, 14), (36, 4)):                                      # shine
        sp.img.put(x, y, hx('#c8fff0'))
    sp.onto(s)
    for bx, by in ((46, 6), (45, 3), (47, 1), (12, 8), (14, 5)):                    # bubbles
        s.put(bx, by, '#e6fbff')
        s.put(bx + 1, by - 1, '#aee6f4')
    return s


def frost_wyvern():
    s = scenes.water(11, 'under')
    s.bands([(0, '#060a24'), (6, '#0a1232'), (12, '#0f1a44'), (18, '#152452')])   # deep blue night
    for x, y in ((3, 2), (12, 6), (44, 3), (41, 14), (20, 1), (46, 17), (7, 15)):
        s.put(x, y, '#c8d8ff')
    for pts in ([(0, 22), (2, 18.6), (6, 18), (9, 22)], [(38, 22), (41, 19.4), (45, 18.6), (48, 20), (48, 22)]):
        scenes.poly(s, pts, '#2c4672')                                                 # far icebergs
    scenes.poly(s, [(2, 18.6), (6, 18), (5, 22), (2, 22)], '#46628f')
    s.rect(0, 22, 47, 35, '#0a1834')                                                   # dark arctic water
    for x, y, n in ((3, 24, 3), (14, 23, 2), (36, 25, 3), (42, 23, 2), (28, 24, 2), (8, 26, 2)):
        s.rect(x, y, x + n, y, '#1b3460')
    floe = [(1, 30.4), (6, 28.4), (24, 28), (40, 28.4), (46, 30), (45, 33.4), (3, 33.6)]
    scenes.poly(s, floe, '#bcd8ec')
    scenes.poly(s, [(1, 31.4), (46, 31), (45, 33.4), (3, 33.6)], '#6f96bc')             # front face of the floe
    for x in range(4, 44):
        s.put(x, 28 if 8 <= x <= 38 else 29, '#e8f6ff')
    for x, y in ((6, 34), (20, 35), (36, 34), (12, 35)):
        s.rect(x, y, x + 3, y, '#1b3460')
    scenes.shadow(s, 21, 30, 10, '#8fb2d0')
    for x, y in ((10, 20), (2, 10), (44, 22), (30, 23), (41, 6), (16, 25), (33, 20), (46, 26)):
        s.put(x, y, '#ffffff')                                                         # falling snow
    for x, y in ((41, 6), (2, 10)):
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            s.put(x + dx, y + dy, '#7f9cd0')

    sp = Sprite(48, 36, 0, 0, 1)
    C, CH, CL = '#8cbfe6', '#d8f2ff', '#4a76b0'
    A, AH, AL = '#e6fbff', '#ffffff', '#7fc0e8'
    BE = '#dcf0fb'
    M, MH, ML = '#9fd0f2', '#c8ecff', '#6aa0d4'                                        # wing glass (recoloured later)
    FM, FMH, FML = '#7aaad8', '#9cc8ee', '#5482b8'

    sp.blob(["25,15 23.6,7 24.6,2 27.6,0.4 29.6,1.4 28.4,4 30.4,6.4 27.4,9 28.4,12.4"], FM, FMH, FML)   # far wing
    sp.blob(_tube("25.4,14,1.1 24.2,7,1 26,1.6,.8"), CL)
    sp.blob(_tube("16,21,2.8 11,24,2.2 7,26.4,1.7 3.6,26,1.3 2.2,23.4,1 3.4,21,.7"), C, CH, CL)   # long tail
    sp.blob(["26.4,24 29,24 29.8,29.6 26,29.6"], CL, None, '#36588a')                  # far leg
    for x, y in ((30.4, 12.6), (32.6, 10.2), (10, 22.4), (6, 24.6), (13.4, 20.6)):     # ice spikes on neck and tail
        sp.blob([[(x - 1.4, y + .9), (x + 1.2, y + .5), (x - 1.2, y - 2.8)]], A, AH, AL)
    m = sp.blob([E(21.5, 20.5, 7.6, 5), E(27, 18.4, 4, 4.6)], C, CH, CL, hd=1, ld=2)   # body and chest
    nk = sp.blob(_tube("27.5,17,2.6 30,13.8,2.1 32.6,11,1.8 35,9.2,1.8"), C, CH, CL)   # slim neck
    body = m | nk
    for x, y in body:                                                                  # ridged pale belly plates
        if x > 18 and ((x, y + 1) not in body or (x, y + 2) not in body or ((x - 1, y + 1) not in body and x > 27)):
            sp.img.p[y][x] = hx(BE if (y % 2 or x > 29) else '#b4d6ee')
    sp.blob(["22,17 18,8 16,4 10,1.5 5,0.6 3.6,3 7,5 5,9 9,9.5 9,13.5 13,12 14,16 17,14.6 19,18"], M, MH, ML)  # near wing
    sp.blob(_tube("22.4,16,1.6 19,9,1.3 16,4.4,1"), C, CH, CL)                        # wing arm
    sp.blob([E(20.4, 23.4, 4, 3.6)], C, CH, CL, hd=2)                                  # thigh
    sp.blob(["19.6,24 23.2,24 24.4,28.6 21,28.6"], C, CH, CL)                          # shin
    sp.blob(["19.6,27.8 26.6,27.8 27.2,29.6 19.4,29.6"], C, CH, CL)                    # foot
    sp.blob(["36.4,6.2 29.4,2.2 35.2,8", "38.6,5.4 35.2,0.4 37.2,5.8"], A, AH, AL)     # long swept-back ice horns
    sp.blob([E(38, 8.4, 3.9, 3.2)], C, CH, CL, hd=2)                                   # head
    sp.blob(["37.4,6.2 44.6,7.8 45.2,9.6 38,10.2"], C, CH, CL)                         # upper snout
    sp.blob(["37.6,10 44,10 43.4,11.4 37.6,11.8"], BE, '#ffffff', '#a6c8e4')           # pale lower jaw
    sp.outline(OUT)
    _creases(sp, '#36588a')
    for y in range(36):                                                                # frosted glass: the night shows through
        for x in range(48):
            q = sp.img.p[y][x]
            for c, k in ((M, .42), (MH, .6), (ML, .38), (FM, .32), (FMH, .45), (FML, .28)):
                if q == hx(c):
                    sp.img.p[y][x] = blend(s.p[y][x], c, k)
                    break
    for (x0, y0), (x1, y1) in (((16, 4), (5, 1)), ((16, 4), (6, 8)), ((16, 5), (9, 12)), ((17, 7), (13, 15))):
        sp.img.line(x0, y0, x1, y1, hx('#e8f8ff'))                                     # wing bones
    for x, y in ((8, 3), (11, 7), (12, 10), (7, 6)):
        sp.img.put(x, y, hx('#ffffff'))
    sp.img.rect(38, 7, 39, 8, hx('#7ff0ff'))                                           # glowing eye
    sp.img.put(39, 8, hx('#0a1430'))
    sp.img.put(38, 7, hx('#ffffff'))
    sp.img.line(37, 6, 40, 6, hx(CL))                                                  # brow
    for x in range(39, 45):                                                            # mouth line
        sp.img.put(x, 10, hx('#36588a'))
    sp.img.put(41, 11, hx('#ffffff'))                                                  # fangs
    sp.img.put(43, 11, hx('#ffffff'))
    sp.img.put(44, 8, hx('#36588a'))                                                   # nostril
    for x in (22, 24, 26):
        sp.img.put(x, 29, hx(AH))                                                      # claws
    sp.onto(s, 0, 0)
    for cx, cy, rx, ry, c in ((46.2, 10.6, 1.6, 1.2, '#4e6ca8'), (47.4, 9, 1.4, 1.4, '#4e6ca8'),
                              (46.2, 10.4, 1, .7, '#a8c4e6'), (47.4, 8.8, .9, .8, '#a8c4e6')):
        scenes.ell(s, cx, cy, rx, ry, c)                                               # breath of cold mist
    for x, y in ((46, 10), (47, 8), (46, 12)):
        s.put(x, y, '#e6f4ff')
    return s


def koi_dragon():
    s = scenes.water(3, 'under')
    s.bands([(0, '#3a7cb8'), (8, '#336fab'), (16, '#2c629c'), (24, '#26568c')])        # the face of the waterfall
    for x in range(48):                                                                 # falling streaks
        ph = (x * 37) % 11
        for y in range(36):
            k = (y + ph * 3) % 9
            if (x * 5) % 7 < 2 and k < 6:
                s.put(x, y, blend(s.p[y][x], '#6aa6d6', .6))
            elif (x * 5) % 7 == 3 and k < 3:
                s.put(x, y, '#86bce4')
    for x in range(48):                                                                 # the lip of the fall
        s.put(x, 0, '#cfeaf8' if x % 3 else '#ffffff')
        if x % 2:
            s.put(x, 1, '#9fd0f0')
    scenes.poly(s, [(0, 0), (5, 0), (4, 10), (6, 20), (4, 36), (0, 36)], '#1e2a40')    # dark wet rocks
    scenes.poly(s, [(0, 0), (2, 0), (2, 10), (3, 20), (2, 36), (0, 36)], '#2a3852')
    scenes.poly(s, [(48, 0), (43, 0), (44, 8), (42, 18), (44, 36), (48, 36)], '#1e2a40')
    scenes.poly(s, [(48, 0), (46, 0), (46, 8), (45, 18), (46, 36), (48, 36)], '#2a3852')
    for cx, cy, rx, ry in ((6, 36, 11, 6), (20, 37, 13, 6.4), (36, 36, 12, 6), (47, 35, 7, 5)):   # blue mist at the foot
        scenes.ell(s, cx, cy, rx, ry, '#5a96ca')
    for cx, cy, rx, ry in ((10, 37, 10, 4), (30, 37, 11, 4.2), (45, 37, 6, 3.4)):
        scenes.ell(s, cx, cy, rx, ry, '#84b8e2')
    for cx, cy, rx, ry in ((18, 37, 8, 2.4), (38, 37, 6, 2.2)):
        scenes.ell(s, cx, cy, rx, ry, '#acd4f0')

    sp = Sprite(48, 36, 0, 0, 1)
    W, WH, WL = '#f4f2ec', '#ffffff', '#b4c0d2'
    O, OH, OL = '#f27a22', '#ffa858', '#b44e16'
    R, RH, RL = '#dc3a2c', '#ff7a5a', '#9a2222'
    G, GH, GL = '#f0bc34', '#ffe680', '#b07c1a'
    sp.blob(["7,30 3,26.4 0.4,26 2,30 0.4,34.6 4,35.6 7.6,33"], G, GH, GL)             # flowing tail fin
    sp.blob(["10,29 9.4,27 7.6,24.2 13,25.6 12.6,22 16.4,23.6 14.6,19.4 18.6,20.6 16.6,16.4 20.6,16.8 "
             "19.6,12.6 23.6,13.4 23.4,9.2 26.4,10.6 27,6.4 30,9 30,14 25,20 20,26 14,28.4"], G, GH, GL)   # spiny dragon fin
    sp.blob(_tube("21,29,1.8 24.4,31.6,1.4 27.6,31.6,1.1"), W, WH, WL)                 # hind leg
    sp.blob(_tube("30,17,1.8 33.4,19.4,1.4 36.4,19.6,1.1"), W, WH, WL)                 # foreleg, reaching
    for t in ("32.4,6.4,.9 31.2,3.4,.75 30.4,1.2,.55", "31.2,3.6,.6 28.8,2.4,.5",       # small antlers
              "35,6,.9 35.8,3,.75 35.6,.8,.55", "35.8,3.2,.6 38,2,.5"):
        sp.blob(_tube(t), '#f6e0a0', '#fff6d8', '#c4a060')
    body = _tube("6,31,1.6 10,29.6,2.8 15,29,3.8 20,27,4.6 23,22.6,5 26,18,4.8 29,14,4.2 32,11,3.6")
    head = [E(35, 9.6, 5, 4.2), "38,6.6 44.4,8.4 45,10.4 41.4,11.2 38,11.4", "38,12 43,12.4 42.2,14 38,14"]
    m = sp.blob(body + head, W, WH, WL, hd=1, ld=2)
    for shape, (b, h, l) in ((E(14, 28.6, 3, 2.4), (O, OH, OL)), (E(22, 23, 3.6, 3), (R, RH, RL)),
                             (E(28.4, 15.6, 2.6, 3), (O, OH, OL)), (E(32.6, 7, 2.4, 1.5), (R, RH, RL)),
                             (E(18.6, 29.4, 1.8, 1.2), (O, OH, OL))):
        for x, y in sp.mask(shape) & m:                                                 # koi patches
            c = sp.img.p[y][x]
            sp.img.p[y][x] = hx(h if c == hx(WH) else l if c == hx(WL) else b)
    shade = {hx(W): hx('#d8dce6'), hx(O): hx('#e0601a'), hx(R): hx('#c02a26')}
    for x, y in m:                                                                      # scales
        if x < 31 and y % 2 == 0 and (x + y // 2) % 3 == 0 and sp.img.p[y][x] in shade:
            sp.img.p[y][x] = shade[sp.img.p[y][x]]
    sp.blob(["27.4,19.4 23.6,25.6 26.6,25 29.8,21.4"], G, GH, GL)                     # golden pectoral fin
    sp.outline(OUT)
    _creases(sp, '#8a6a4a')
    for x0, y0, x1, y1 in ((10, 26, 9, 25), (14, 24, 13, 23), (17, 21, 16, 19), (20, 17, 19, 15), (24, 13, 24, 11)):
        sp.img.line(x0, y0, x1, y1, hx(GL))                                             # fin rays
    for x0, y0, x1, y1 in ((5, 30, 2, 27), (5, 32, 2, 34)):
        sp.img.line(x0, y0, x1, y1, hx(GL))
    for x in range(39, 44):                                                             # open mouth
        sp.img.put(x, 11, hx('#7a1a26'))
    sp.img.put(40, 12, hx('#ffffff'))                                                   # a fang
    for x, y in ((36, 7), (37, 7), (38, 7), (35, 8), (39, 8), (35, 9), (39, 9), (36, 10), (37, 10), (38, 10)):
        sp.img.put(x, y, hx(G))                                                         # golden eye ring
    sp.img.rect(36, 8, 38, 9, hx('#12090c'))                                            # eye
    sp.img.put(36, 8, hx('#ffffff'))
    sp.img.put(43, 9, hx('#6a4a3a'))                                                    # nostril
    for pts in (((45, 10), (46, 12), (47, 15), (46, 18)), ((42, 14), (43, 17), (42, 20), (44, 23))):
        for a, b in zip(pts, pts[1:]):                                                  # long whiskers
            sp.img.line(a[0], a[1], b[0], b[1], hx('#ffe27a'))
    for x, y in ((37, 18), (38, 19), (37, 20), (28, 30), (29, 31), (28, 32)):          # claws
        sp.img.put(x, y, hx('#fff6d0'))
    sp.onto(s, 0, 0)
    for x, y in ((41, 3), (43, 5), (8, 16), (12, 12), (41, 27)):                        # spray
        s.put(x, y, '#ffffff')
    return s


def surf_dolphin():
    s = scenes.water(3, 'shore')
    s.bands([(0, '#8fd4f4'), (5, '#a8def7'), (10, '#c4eafa'), (15, '#def5fc'), (18, '#4fb0da'), (21, '#3b9ccf'), (26, '#2e86c0'), (31, '#236fa8')])
    for cx, cy, w in ((9, 5, 9), (41, 8, 7)):
        scenes.cloud(s, cx, cy, w, top='#ffffff', under='#e0f3fc')
    for x in range(48):                                                                                # glints on the sea
        if (x * 5) % 7 < 2:
            s.put(x, 19 + (x * 3) % 8, '#8fd0ec')
    sp = Sprite(48, 36, 0, 0, 1)
    B, BH, BL = '#56718e', '#86a2be', '#34495f'
    P, PL = '#eaf2f6', '#b4c4d4'
    sp.blob(["9.4,23.6 5.4,19 1.8,16.6 2.4,19.4 5.4,23.8 1.4,26.6 0.4,29 3.4,28.4 9,26.4"], B, BH, BL)   # tail flukes
    sp.blob(["25,9.4 20.6,4.4 17.2,2.6 18.8,5.8 18.6,10.6"], B, BH, BL)                                # dorsal fin, swept back
    body = _tube("7.6,25,1.2 10.6,21.4,2.1 14.6,16.8,3.4 19.6,13,4.5 25.4,11.2,5.0 31.2,11.6,5.0 36.2,13.4,4.4 40,16,3.3 42.8,18.4,2.1 45.8,20.2,1.1")
    m = sp.blob(body + [E(38.8, 14.4, 3.7, 3.3)], B, BH, BL, hd=1)
    for x, y in m:                                                                                     # pale belly
        if x > 9 and ((x, y + 1) not in m or (x, y + 2) not in m):
            sp.img.p[y][x] = hx(P)
        elif x > 12 and (x, y + 3) not in m:
            sp.img.p[y][x] = hx(PL)
    sp.blob(["34.6,17.8 30.6,23.6 28.8,23.8 32,18"], B, BH, BL)                                        # flipper
    sp.outline(OUT)
    sp.img.rect(39, 15, 40, 15, hx('#12090c'))                                                         # eye
    sp.img.put(39, 15, hx('#ffffff'))
    for x, y in ((42, 18), (43, 19), (44, 19), (45, 20)):                                              # mouth line
        sp.img.put(x, y, hx(PL))
    sp.img.put(24, 7, hx('#b4cce2'))                                                                   # wet shine on the back
    sp.img.put(25, 7, hx('#b4cce2'))
    sp.onto(s)
    wave = [(0, 28.4), (4, 27.2), (8, 27.6), (12, 29), (17, 30.4), (26, 31.2), (36, 31.4), (48, 30.6), (48, 36), (0, 36)]
    scenes.poly(s, wave, '#2a7fbc')                                                                    # the wave it leaps out of
    scenes.poly(s, [(x, y + 3) for x, y in wave[:8]] + [(48, 36), (0, 36)], '#1f68a0')
    for cx, cy, rx, ry in ((1.6, 27.4, 3.6, 1.9), (7, 27.2, 3.8, 1.9), (12.4, 28.8, 3.4, 1.6), (17.4, 30.2, 3, 1.3)):
        scenes.ell(s, cx, cy + .9, rx, ry, '#a8dcf2')                                                 # its foamy crest
    for cx, cy, rx, ry in ((1.6, 27.4, 3.6, 1.9), (7, 27.2, 3.8, 1.9), (12.4, 28.8, 3.4, 1.6), (17.4, 30.2, 3, 1.3)):
        scenes.ell(s, cx, cy, rx - .4, ry - .4, '#f4fcff')
    for x, y in ((24, 31), (30, 32), (38, 31), (44, 32), (5, 31), (11, 32)):
        s.put(x, y, '#9fd8f2')
        s.put(x + 1, y, '#9fd8f2')
    for x, y in ((1, 17), (0, 19), (3, 15), (5, 14), (2, 13), (7, 16), (10, 19), (12, 22), (4, 11), (0, 14), (13, 25)):   # spray trailing off the tail
        s.put(x, y, '#ffffff')
    for x, y in ((2, 16), (4, 13), (6, 17), (1, 12), (11, 20)):
        s.put(x, y, '#c8eefc')
    for x in range(0, 48, 3):
        s.put(x + (x // 3) % 2, 34, '#2f86bf')
    return s


def coral_sea_turtle():
    s = scenes.water(12, 'under')
    s.bands([(0, '#6cd0ec'), (6, '#52bce2'), (12, '#3ea6d6'), (18, '#3090c8'), (24, '#287ab6'), (30, '#2268a4')])   # clear blue water
    for y in range(36):                                                                                # light rays from the surface
        for x in range(48):
            t = (x + .5 - 30) / (y + 20)
            d = min((min(t - a, b - t) for a, b in ((-1.2, -1.0), (-.75, -.55), (-.3, -.18), (.1, .3), (.55, .7)) if a <= t <= b), default=-1)
            if d > .03 or (d >= 0 and (x + y) % 2 == 0):
                s.put(x, y, blend(s.p[y][x], '#e0f8ff', .4 * (1 - y / 44)))
    for x in range(48):                                                                                # the reef far below
        top = 32 + round(1.4 * math.sin(x * .45) + math.sin(x * .19 + 2))
        s.rect(x, top, x, 35, '#1d5c8e')
    for fx, fy, c, cl in ((40, 5, '#ffd84a', '#d89a1a'), (44, 9, '#ffd84a', '#d89a1a'), (3, 8, '#ff9a5a', '#c8602a')):   # a few small fish
        s.dots(((fx, fy), (fx + 1, fy), (fx + 2, fy), (fx + 3, fy), (fx + 1, fy - 1), (fx + 2, fy - 1)), c)
        s.dots(((fx + 1, fy + 1), (fx + 2, fy + 1), (fx - 1, fy - 1), (fx - 1, fy + 1)), cl)
        s.put(fx + 3, fy - 1, '#1a1020')
    sp = Sprite(48, 36, 0, 0, 1)
    G, GH, GL = '#8a9c48', '#b6c470', '#5a6a2a'
    SH, SHH, SHL = '#5e5a2a', '#8a8640', '#393718'
    sp.blob(["35,20 38.6,24 41.4,28.6 43.4,29.4 42.6,26.4 39.6,21.4 36.6,18.6"], GL)                  # far front flipper
    sp.blob(["11,20.6 6,22.6 2.6,25 3.6,26.4 8.6,25.4 13,23"], G, GH, GL)                             # hind flipper
    sp.blob(["33.4,15.6 37.6,15 38.4,21.4 34,22"], G, GH, GL)                                         # neck
    sp.blob([E(41, 17.6, 4.6, 3.6), "42,16 46.6,17.6 46,20.2 42,20.6"], G, GH, GL, hd=2)              # head and beak
    sp.blob(["9.6,21.6 35.4,20.4 33.6,23.8 13,24"], '#d8c98a', '#f0e6b4', '#a8985a')                  # pale underside
    shell = "8.4,21.6 9,17.4 11.4,13.6 15.6,10.6 21.6,9.2 27.6,9.6 32.4,12 35.2,15.8 36.2,20.6"
    sm = sp.blob([shell], SH, SHH, SHL, hd=2, ld=1)                                                    # the shell
    sp.blob(_tube("14.6,12,1.1 13.8,9,1 12.4,6.4,.9 11.6,4.4,.8") + _tube("14.8,10.4,1 16.8,7.6,.9 17.4,4.6,.8")
            + _tube("13.4,8.6,.8 10.6,7.4,.7") + ["13,11.6 19.4,10 19.4,11.6 14,12.6"], '#ff7fae', '#ffc0d8', '#c84a80')                     # pink branching coral
    sp.blob(["19,10.4 25.6,10.4 25.6,6.4 23.4,6.4 23.4,3.2 21.2,3.2 21.2,5.2 19,5.2"],
            '#ff9a3a', '#ffd07a', '#c8601c')                                                           # orange tube coral
    sp.blob([E(30, 6.4, 4.4, 3.8), "29.2,10.8 30.8,10.8 30.6,7 29.4,7"], '#9a5ad8', '#c89af0', '#6a34a8')          # purple sea fan
    sp.blob([E(33.6, 12.6, 1.7, 1.3), E(10.4, 15.6, 1.5, 1.2)], '#ff5a8a', '#ffb0c8', '#b8305c')      # small anemones
    sp.blob(["32.6,19 28.6,22.6 23.6,27.4 19,31.6 18.6,33.4 22,32.6 27.4,28.6 32.6,24.6 35.6,21.6"], G, GH, GL)   # near front flipper
    sp.outline(OUT)
    for x0, y0, x1, y1 in ((15, 13, 14, 20), (21, 11, 21, 20), (28, 11, 28, 20), (33, 15, 32, 20), (10, 18, 35, 18)):
        sp.img.line(x0, y0, x1, y1, hx(SHL))                                                           # scute lines
    for tx, ty in ((26, 4), (28, 3), (30, 3), (32, 3), (34, 4)):                                      # the fan's ribs
        sp.img.line(30, 9, tx, ty + 1, hx('#6a34a8'))
    for x, y in ((27, 5), (29, 4), (31, 5), (33, 5), (28, 7), (32, 7)):
        sp.img.put(x, y, hx('#e0c4ff'))
    for x in range(4, 11):                                                                             # seams between the tubes
        sp.img.put(21, x, hx('#c8601c')) if x >= 6 else None
        sp.img.put(23, x, hx('#c8601c')) if x >= 7 else None
    for x, y in ((19, 5), (20, 5), (21, 3), (22, 3), (24, 6), (25, 6), (23, 6)):                                # the tubes' open ends
        sp.img.put(x, y, hx('#8a3410'))
    for x, y in ((12, 4), (17, 4), (10, 7)):                                                           # polyps on the branch tips
        sp.img.put(x, y, hx('#ffe0ec'))
    for x, y in ((33, 10), (34, 10), (32, 11), (35, 11), (10, 13), (9, 14), (11, 14)):                 # anemone tentacles
        sp.img.put(x, y, hx('#ffd0e0'))
    sp.img.rect(41, 16, 42, 17, hx('#12090c'))                                                         # eye
    sp.img.put(41, 16, hx('#ffffff'))
    for x, y in ((43, 19), (44, 19), (45, 19)):                                                        # mouth
        sp.img.put(x, y, hx(GL))
    for x, y in ((38, 15), (40, 14), (39, 19), (30, 23), (26, 26), (22, 30), (28, 25)):                # pale scales
        sp.img.put(x, y, hx('#d4dc96'))
    sp.onto(s)
    for x, y in ((46, 13), (47, 11), (46, 15)):                                                        # bubbles
        s.put(x, y, '#e6fbff')
    return s


CARDS = {'tide_orca': tide_orca, 'river_otter': river_otter, 'reef_crab': reef_crab, 'snapping_turtle': snapping_turtle,
         'pond_frog': pond_frog, 'pike': pike, 'moon_jelly': moon_jelly, 'seahorse': seahorse, 'ink_octopus': ink_octopus,
         'manta_ray': manta_ray, 'abyss_shark': abyss_shark,
         'coral_axolotl': coral_axolotl,
         'frost_penguin': frost_penguin,
         'storm_marlin': storm_marlin,
         'kelp_seadragon': kelp_seadragon,
         'pearl_walrus': pearl_walrus,
         'lantern_angler': lantern_angler,
         'aurora_beluga': aurora_beluga,
         'prism_shrimp': prism_shrimp,
         'glacier_narwhal': glacier_narwhal,
         'reed_duck': reed_duck,
         'tide_starfish': tide_starfish,
         'frost_stag': frost_stag,
         'tide_leviathan': tide_leviathan,
         'abyss_kraken': abyss_kraken,
         'coral_hippocamp': coral_hippocamp,
         'frost_wyvern': frost_wyvern,
         'koi_dragon': koi_dragon,
         'surf_dolphin': surf_dolphin,
         'coral_sea_turtle': coral_sea_turtle}
