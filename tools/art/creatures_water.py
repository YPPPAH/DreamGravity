"""Water creatures: River Otter, Reef Crab, Snapping Turtle, Pond Frog, Pike."""
import scenes
from px import hx
from sprite import E, Sprite

OUT = '#1a1020'


def _pts(s):
    return [tuple(float(v) for v in q.split(',')) for q in s.split()]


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


CARDS = {'tide_orca': tide_orca, 'river_otter': river_otter, 'reef_crab': reef_crab, 'snapping_turtle': snapping_turtle,
         'pond_frog': pond_frog, 'pike': pike}
