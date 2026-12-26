"""The deep floors' items (js/game/mineitems.js), drawn as the mine's supplies are (mine_gear.py, minekit.py):

- their cards (assets/art/gear-*.png, 48 x 36): Sprites shaded from the upper left and outlined, on the mine's own wall
  of dark stones over a trodden floor, each in a light of its own;
- their icons for the bar in the mine (assets/mine/kit-*.png, 24 x 24, clear round them);
- the way down marked (a Flare lit, the Deep Map held): mark-down (16 x 16, over the way down's rock) and mark-arrow
  (24 x 24, pointing right: the page turns it to point at the mark from the view's edge).

    flare    a red signal flare stuck in the rubble, burning pink-white, sparks and a plume of smoke; the wall lit red
    ladder   a rope ladder hung from a beam down a dark shaft, a coil of spare rope beside it
    drill    a hand-cranked auger, its platinum bit boring into the rock face, chips flying
    tonic    a round flask of glowing amber tonic (the Sunstone's), corked, a sprig of herbs by it
    bell     a platinum handbell ringing, its echo in rings, a chest and a geode showing through the rock
    brew     a squat bottle of milky moonstone brew, a mushroom for its stopper, luck sparkling round it
    warp     a smooth cobalt stone hovering over the floor, a spiral rune glowing on it, light swirling round
    charge   a powder keg bound in starmetal hoops, a star on its staves, its fuse lit

    python3 tools/art/minedeepkit.py [sheet.png]     a zoomed sheet of all of them (the files: gear.py and minekit.py)
"""
import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)

import scenes                                                          # noqa: E402
from gear import OUT, layer                                            # noqa: E402
from mine_gear import FLOOR, cave, darken                              # noqa: E402
from px import FIRE, Img, blend, col, hx, sheet, sparkle               # noqa: E402
from world import WOOD, WOOD_D, WOOD_DD, WOOD_L, outline              # noqa: E402

D = '#1a1020'
# the items' own colours
RED = ('#ffa0aa', '#f0506a', '#c8283a', '#8a1426', '#560a18')         # the flare's paper, light to dark
PINK = ('#ffffff', '#ffe0ec', '#ff9ab8', '#ff5a80', '#e02a50')         # its fire, white to red
ROPE = ('#f0d49a', '#d2ac6a', '#a8803e', '#6e5024')                    # rope, light to dark
PLAT = ('#fdfcf8', '#d8d4cc', '#a6a29a', '#6e6a64', '#34322f')         # platinum (smelted.py's)
BRASS = ('#fff1a0', '#ffd24a', '#d9a52c', '#9a6a10', '#5a3a08')
AMBER = ('#fff6c8', '#ffd24a', '#f68a2c', '#c85a1a', '#7a2a0a')        # the tonic (sunstone)
GLASS = ('#ffffff', '#e8f4ff', '#b8d4ea', '#7890b0')                   # glass edges and shine
MOON = ('#f4f8ff', '#c8daff', '#9ab4f0', '#7080d0', '#4a4aa0')         # the brew (moonstone)
CAP = ('#ff8a7a', '#e03a3a', '#a01e2a', '#fff4e8')                     # a mushroom's cap and its spots
COB = ('#e0ecff', '#78a4ff', '#2c5ee0', '#1c3a96', '#0e1a4a')          # cobalt (smelted.py's)
CYAN = ('#ffffff', '#c8fbff', '#7ae8ff', '#3ab0e0')                    # a warp's light, an echo
STAR = ('#eef2ff', '#7a8ac8', '#3a4676', '#1e2444', '#0c0e1e')         # starmetal (smelted.py's)
HERB = ('#b8f07a', '#6ac03a', '#3a8020', '#1e4a14')


def _hash(x, y, s=0):
    return ((x * 73856093) ^ (y * 19349663) ^ (s * 83492791)) & 1023


def light(s, gx, gy, gr, c, k):
    """A light of colour c at (gx, gy) reaching gr, k its strength at the middle, dithered to its edge."""
    for y in range(s.h):
        for x in range(s.w):
            d = math.hypot(x + .5 - gx, y + .5 - gy) / gr
            if d < 1:
                kk = k * (1 - d) ** 1.4
                if (x + y) % 2 and d > .66:
                    kk *= .5
                s.p[y][x] = col(blend(s.p[y][x], c, kk))


def put(sp, x, y, c):
    sp.img.put(x, y, col(c))


def disc(sp, cx, cy, rx, ry, fn):
    """Each pixel of an ellipse, its colour by fn(dx, dy) (-1..1 across it), or None to leave it."""
    for y in range(int(cy - ry) - 1, int(cy + ry) + 2):
        for x in range(int(cx - rx) - 1, int(cx + rx) + 2):
            dx, dy = (x + .5 - cx) / rx, (y + .5 - cy) / ry
            if dx * dx + dy * dy <= 1:
                c = fn(dx, dy)
                if c:
                    put(sp, x, y, c)


def shade(dx, dy, tones, hi=(-.45, -.45)):
    """A ball's colour at (dx, dy): lit at its upper left (hi), dark to its lower right; tones light to dark."""
    lit = math.hypot(dx - hi[0], dy - hi[1])
    k = min(len(tones) - 1, int(lit * len(tones) / 1.7))
    return tones[k]


# ================================================================== the cards
def flare():
    s = cave(611, 29)
    darken(s, .1)
    light(s, 20, 8, 30, '#ff3a6a', .55)                                # its fire lights the wall red
    scenes.shadow(s, 21, 32, 9, FLOOR[0])
    # the rubble it is stuck in
    rb = layer()
    for x0, y0, w, c in ((14, 29, 5, '#6a6474'), (23, 30, 5, '#5a5464'), (18, 31, 6, '#8d8796'), (12, 32, 4, '#5a5464'), (26, 32, 4, '#8d8796')):
        for x in range(x0, x0 + w):
            for y in range(y0, y0 + 2):
                put(rb, x, y, c if y == y0 else blend(c, '#000000', .3))
    rb.outline(OUT)
    rb.onto(s)
    # one lying by it, not lit: its cap at the right end
    ly = layer()
    for x in range(30, 43):
        y = 30 - (x - 30) // 5
        for k, c in enumerate((RED[1], RED[2], RED[3])):
            put(ly, x, y + k, c)
        if x in (34, 35):
            for k in range(3):
                put(ly, x, y + k, '#f4ead8' if k < 2 else '#c8b8a0')
    for k, c in enumerate(('#6a5a5a', '#4a3a3a', '#3a2a2a')):
        put(ly, 43, 28 + k, c)
    ly.outline(OUT)
    ly.onto(s)
    # the flare: a red paper stick, a white band, its foot in the rubble; its top burning
    st = layer()
    x0, top, foot = 19, 13, 30
    for y in range(top, foot + 1):
        for k, c in enumerate((RED[0], RED[1], RED[2], RED[2], RED[3])):
            put(st, x0 + k, y, c)
        if top + 3 <= y <= top + 4:
            for k, c in enumerate(('#fffaf0', '#f4ead8', '#f4ead8', '#d8c8b0', '#b8a890')):
                put(st, x0 + k, y, c)
        if y in (top + 9, top + 13):
            put(st, x0 + 2, y, RED[3])                                 # the paper's wraps
    for k, c in enumerate(('#7a6a6a', '#5a4a4a', '#5a4a4a', '#4a3a3a', '#3a2a2a')):
        put(st, x0 + k, top, c)                                        # its striker end, burnt
    st.outline(OUT)
    st.onto(s)
    # the fire: a white heart, pink round it, red tongues licking up; then sparks and smoke
    fire = [
        "....r....",
        "...rr..r.",
        "...rpr...",
        "..rppr...",
        "..rpwpr..",
        ".rpwwpr..",
        ".rpwWwpr.",
        "rpwWWWwpr",
        "rpwWWWwpr",
        ".rpwwwpr.",
        "..rpppr..",
    ]
    pal_ = {'r': PINK[4], 'p': PINK[2], 'w': PINK[1], 'W': PINK[0]}
    for dy, row in enumerate(fire):
        for dx, ch in enumerate(row):
            if ch in pal_:
                s.put(x0 - 2 + dx, top - 11 + dy, pal_[ch])
    for x, y, c in ((15, 4, PINK[2]), (27, 3, PINK[1]), (13, 9, PINK[3]), (28, 8, '#ffd24a'), (25, 1, PINK[3]), (16, 1, '#ffd24a'),
                    (30, 5, PINK[3]), (11, 6, PINK[4]), (29, 11, PINK[2])):
        s.put(x, y, c)
    sparkle(s, 31, 2, hx('#ffffff'), hx(PINK[2]))
    sparkle(s, 12, 2, hx('#ffffff'), hx(PINK[3]))
    for (cx, cy, r, k) in ((25.5, 1.5, 2.2, .42), (29.5, .5, 2.6, .32), (34, 1, 2.4, .22), (38, 2.5, 1.8, .14)):   # the smoke drifting off to the right
        for y in range(0, 6):
            for x in range(20, 42):
                d = math.hypot(x + .5 - cx, y + .5 - cy) / r
                if d < 1:
                    s.p[y][x] = col(blend(s.p[y][x], '#f0d4e0', k * (1 - d * d)))
    return s


def _rope_v(sp, x, y0, y1, phase=0):
    """A hanging rope two pixels wide, its twist in light and dark steps."""
    for y in range(y0, y1 + 1):
        t = (y + phase) % 3
        put(sp, x, y, ROPE[0] if t == 0 else ROPE[1])
        put(sp, x + 1, y, ROPE[2] if t != 2 else ROPE[3])


def ladder():
    s = cave(1717, 27)
    darken(s, .08)
    # the shaft in the floor: a dark mouth, its far rim lit, its near edge in shade, black further down
    for y in range(24, 36):
        for x in range(8, 41):
            d = ((x + .5 - 24) / 15.5) ** 2 + ((y + .5 - 31) / 6.2) ** 2
            if d <= 1:
                s.put(x, y, '#060408' if d < .6 else '#100c16' if d < .85 else '#1c1624')
    for x in range(10, 39):                                            # its far rim, lit; stones round its mouth
        y = round(31 - 6.2 * math.sqrt(max(0, 1 - ((x + .5 - 24) / 15.5) ** 2)))
        s.put(x, y, '#aaa4b2' if x % 5 else '#8d8796')
        s.put(x, y + 1, '#5a5464')
        s.put(x, y + 2, '#2a2432')
    # the beam across the top the ladder hangs from, sawn ends, an iron cleat on it
    bm = layer()
    for x in range(6, 42):
        for y in range(2, 7):
            k = y - 2
            put(bm, x, y, WOOD_L if k == 0 else WOOD_D if k == 4 else WOOD)
            if 0 < k < 4 and _hash(x // 4, y, 5) < 200:
                put(bm, x, y, WOOD_D)
    for xe in (6, 41):
        for y in range(2, 7):
            put(bm, xe, y, '#e3bf86' if y == 2 else '#8a6236' if y == 6 else '#c99a5e')
    bm.outline(OUT)
    bm.onto(s)
    # the ladder: two ropes, wooden rungs between, down into the dark (the lower rungs in shade)
    ld = layer()
    L, R = 17, 29
    _rope_v(ld, L, 6, 33)
    _rope_v(ld, R, 6, 33, 1)
    for y in range(9, 34, 5):
        k = max(0, (y - 22) / 11)                                      # (lit down to the shaft, then into its dark)
        for x in range(L + 2, R):
            c = WOOD_L if x < L + 4 else WOOD
            put(ld, x, y, blend(c, '#060408', k * .85))
            put(ld, x, y + 1, blend(WOOD_DD, '#060408', k * .85))
        put(ld, L + 1, y, ROPE[3])                                     # the rope's knot round each end
        put(ld, R - 1 + 1, y + 1, ROPE[3])
    for y in range(25, 34):                                            # the ropes in the shaft's shadow too
        for x in (L, L + 1, R, R + 1):
            c = ld.img.p[y][x]
            if c[3]:
                ld.img.p[y][x] = col(blend(c, '#060408', min(.85, (y - 24) / 10)))
    ld.outline(OUT)
    for y in range(29, 36):                                            # (no outline down in the dark)
        for x in range(10, 38):
            if ld.img.p[y][x] == col(OUT) and ((x + .5 - 24) / 15.5) ** 2 + ((y + .5 - 31) / 6.2) ** 2 <= .6:
                ld.img.p[y][x] = (0, 0, 0, 0)
    ld.onto(s)
    for x, y in ((L, 5), (L + 1, 5), (R, 5), (R + 1, 5), (L, 7), (R + 1, 7)):
        s.put(x, y, ROPE[3])                                           # tied round the beam
    for x in (L - 1, R + 2):
        s.put(x, 4, ROPE[2])
        s.put(x, 6, ROPE[3])
    # a coil of spare rope on the floor at the right: three loops stacked, each lit along its top, its loose end trailing
    cl = layer()
    for k, cy in enumerate((31.5, 29.8, 28.1)):
        for a in range(0, 360, 4):
            t = math.radians(a)
            x, y = 43 + 4.2 * math.cos(t), cy + 1.5 * math.sin(t)
            put(cl, int(x), int(y), ROPE[0] if math.sin(t) < -.3 else ROPE[1] if math.sin(t) < .4 else ROPE[2])
        for x in range(40, 47):
            if cl.img.p[int(cy)][x][3] == 0:
                put(cl, x, int(cy), '#1c1624')                          # the hole in its middle
    for x, y in ((38, 32), (37, 33), (36, 33), (35, 34)):
        put(cl, x, y, ROPE[1])
    cl.outline(OUT)
    cl.onto(s)
    return s


def drill():
    s = cave(2903, 30)
    darken(s, .12)
    light(s, 40, 16, 16, '#ffd8a0', .3)
    scenes.shadow(s, 20, 33, 13, FLOOR[0])
    # the rock face at the right it bores into: a crack where the bit goes in
    for y in range(4, 30):
        for x in range(40, 48):
            if x >= 41 + (1 if (y * 7) % 5 == 0 else 0):
                c = ('#504868', '#433c58', '#36304a')[(_hash(x, y, 2) >> 4) % 3]
                s.put(x, y, c)
        s.put(40 + (1 if (y * 7) % 5 == 0 else 0), y, '#16121e')
    for x, y in ((41, 14), (42, 13), (42, 19), (43, 20), (41, 17)):
        s.put(x, y, '#08060c')
    dr = layer()
    # the bit: a spiral auger narrowing to its point, its flutes in light and shade (platinum)
    cx, cy = 26, 16
    for x in range(26, 42):
        r = 3.6 * (1 - (x - 26) / 17) + .4
        for y in range(int(cy - r - 1), int(cy + r + 2)):
            dy = (y + .5 - cy) / max(.5, r)
            if abs(dy) <= 1:
                band = ((x * 2 + round(dy * r * 1.6)) // 3) % 2
                t = 1 if dy < -.35 else 3 if dy > .45 else 2
                put(dr, x, y, PLAT[max(0, t - 1)] if band else PLAT[min(4, t + 1)])
    # the collar, then the gearbox: a brass drum with a gear wheel showing
    for x in range(22, 26):
        for y in range(11, 22):
            k = (y - 11) / 10
            put(dr, x, y, PLAT[1] if k < .2 else PLAT[3] if k > .75 else PLAT[2])
    for x in range(12, 22):
        for y in range(9, 24):
            k = (y - 9) / 14
            put(dr, x, y, BRASS[1] if k < .15 else BRASS[3] if k > .8 else BRASS[2])
    for a in range(0, 360, 30):                                        # the gear wheel's teeth, its hub
        t = math.radians(a)
        put(dr, round(17 + 3.4 * math.cos(t)), round(16 + 3.4 * math.sin(t)), BRASS[4])
    disc(dr, 17, 16, 2.4, 2.4, lambda dx, dy: BRASS[3] if dx * dx + dy * dy > .4 else BRASS[0])
    for y in range(9, 24):
        put(dr, 12, y, BRASS[1])
    # the crank: an iron arm up from the drum, a wooden knob to turn it by
    for y in range(4, 10):
        put(dr, 13, y, PLAT[3])
        put(dr, 14, y, PLAT[4])
    for x in range(8, 14):
        put(dr, x, 4, PLAT[2])
        put(dr, x, 5, PLAT[4])
    for y in range(1, 5):
        for x in (7, 8, 9):
            put(dr, x, y, WOOD_L if x == 7 else WOOD if x == 8 else WOOD_D)
    # the stock: a wooden handle back to the left, a pad at its end
    for x in range(2, 12):
        for y in range(14, 19):
            k = y - 14
            put(dr, x, y, WOOD_L if k == 0 else WOOD_DD if k == 4 else WOOD)
    for y in range(12, 21):
        put(dr, 2, y, '#8a6236')
        put(dr, 3, y, '#c99a5e')
    dr.outline(OUT)
    dr.onto(s)
    for x, y, c in ((26, 9, PLAT[0]), (29, 13, '#ffffff'), (15, 10, BRASS[0]), (33, 15, '#ffffff')):
        s.put(x, y, c)                                                 # glints
    # chips flying off where it bites
    for x, y, c in ((38, 9, '#8d8796'), (36, 7, '#6a6474'), (39, 23, '#8d8796'), (35, 24, '#5a5464'), (37, 5, '#aaa4b2'), (34, 26, '#6a6474'),
                    (39, 11, '#aaa4b2'), (38, 21, '#aaa4b2')):
        s.put(x, y, c)
    sparkle(s, 33, 4, hx('#ffffff'), hx('#ffd8a0'))
    return s


def tonic():
    s = cave(3371, 30)
    darken(s, .12)
    light(s, 24, 21, 24, '#ffa030', .45)
    scenes.shadow(s, 24, 33, 10, FLOOR[0])
    # herbs by it, a sprig on the floor at the left
    hb = layer()
    for x, y, c in ((6, 31, HERB[2]), (7, 30, HERB[1]), (8, 29, HERB[1]), (9, 30, HERB[2]), (8, 31, HERB[2]), (10, 29, HERB[0]), (11, 28, HERB[1]),
                    (5, 30, HERB[1]), (4, 29, HERB[0]), (9, 28, HERB[0]), (12, 29, HERB[2]), (7, 32, HERB[3]), (10, 31, HERB[3]), (11, 30, HERB[1])):
        put(hb, x, y, c)
    hb.outline(OUT)
    hb.onto(s)
    fl = layer()
    cx, cy, r = 24, 23, 8.5
    # the bulb: glass, the tonic glowing in it up to a line, light at its upper left
    def bulb(dx, dy):
        if dy > -.18:                                                  # the tonic
            k = math.hypot(dx + .1, dy - .35)
            return AMBER[0] if k < .25 else AMBER[1] if k < .55 else AMBER[2] if k < .85 else AMBER[3]
        return GLASS[2] if dx * dx + dy * dy > .8 else '#3a3040'
    disc(fl, cx, cy, r, r, bulb)
    for x in range(int(cx - r) + 1, int(cx + r)):                     # the tonic's top, lit
        dx = (x + .5 - cx) / r
        if abs(dx) < .95:
            put(fl, x, round(cy - .18 * r), AMBER[0] if abs(dx) < .6 else AMBER[1])
    # the neck and its lip, the cork
    for y in range(9, 16):
        for x in range(22, 27):
            put(fl, x, y, GLASS[1] if x == 22 else GLASS[3] if x == 26 else '#3a3040')
    for x in range(21, 28):
        put(fl, x, 9, GLASS[1])
        put(fl, x, 10, GLASS[2])
    for y in range(5, 9):
        for x in range(22, 27):
            put(fl, x, y, '#d8a060' if x == 22 else '#8a5a2a' if x == 26 else '#b87a40')
    put(fl, 23, 5, '#f0c890')
    # a string round the neck, a paper tag on it with a little sun
    for x in range(21, 28):
        put(fl, x, 12, '#e8d8b0')
    fl.outline(OUT)
    fl.onto(s)
    tag = layer()
    for y in range(13, 18):
        for x in range(28, 33):
            put(tag, x, y, '#f4ead8' if y < 17 else '#c8b8a0')
    for x, y in ((30, 15), (29, 15), (31, 15), (30, 14), (30, 16)):
        put(tag, x, y, AMBER[2])
    put(tag, 30, 15, AMBER[1])
    tag.outline(OUT)
    tag.onto(s)
    s.put(27, 12, '#e8d8b0')
    for x, y in ((18, 18), (18, 19), (19, 17)):                         # the glass's shine
        s.put(x, y, '#ffffff')
    for x, y in ((21, 25), (26, 27), (24, 23), (28, 24)):               # bubbles in it
        s.put(x, y, AMBER[0])
    sparkle(s, 36, 8, hx('#fff6c8'), hx('#ffd24a'))
    sparkle(s, 12, 12, hx('#fff6c8'), hx('#f68a2c'))
    for x, y in ((40, 18), (8, 20), (33, 4)):
        s.put(x, y, '#ffd24a')
    return s


def bell():
    s = cave(4127, 30)
    darken(s, .2)
    # through the rock: a chest at the upper left and a geode at the upper right, seen as pale outlines
    ghost = '#7ae8ff'
    chest = [
        ".oooooooo.",
        "o........o",
        "o........o",
        "oooooooooo",
        "o...oo...o",
        "o...oo...o",
        "o........o",
        "oooooooooo",
    ]
    for dy, row in enumerate(chest):
        for dx, ch in enumerate(row):
            x, y = 3 + dx, 4 + dy
            if ch == 'o':
                s.put(x, y, blend(s.p[y][x], ghost, .62))
            else:
                s.put(x, y, blend(s.p[y][x], ghost, .14))
    geode = [
        "..oooo..",
        ".o.vv.o.",
        "o.vVVv.o",
        "o.vVVv.o",
        ".o.vv.o.",
        "..oooo..",
    ]
    for dy, row in enumerate(geode):
        for dx, ch in enumerate(row):
            x, y = 36 + dx, 5 + dy
            c = {'o': (ghost, .62), 'v': ('#c8a0ff', .55), 'V': ('#e8d0ff', .7), '.': (ghost, .12)}[ch]
            s.put(x, y, blend(s.p[y][x], c[0], c[1]))
    light(s, 24, 18, 22, '#c8f4ff', .25)
    # the echo: rings either side, fading out
    for r, k in ((12, .85), (15, .55), (18, .3)):
        for a in range(-50, 51, 4):
            t = math.radians(a)
            for side in (1, -1):
                x, y = round(24 + side * r * math.cos(t)), round(19 + r * .9 * math.sin(t))
                if 0 <= x < 48 and 0 <= y < 36:
                    s.put(x, y, blend(s.p[y][x], CYAN[1], k))
    scenes.shadow(s, 24, 33, 9, FLOOR[0])
    bl = layer()
    # the handle: a turned wooden grip, a knob on top
    for y in range(3, 11):
        for x in range(22, 27):
            w = 2 if y in (3, 4) else 1 if y in (7, 8) else 2
            if abs(x + .5 - 24.5) <= w:
                put(bl, x, y, WOOD_L if x < 24 else WOOD if x == 24 else WOOD_D)
    # the bell: a dome flaring to its lip, platinum, lit at its upper left
    for y in range(11, 29):
        t = (y - 11) / 17
        half = 3.2 + 4.2 * t ** .8 + (3.0 * (t - .8) / .2 if t > .8 else 0)
        for x in range(int(24.5 - half), int(24.5 + half) + 1):
            dx = (x + .5 - 24.5) / half
            c = PLAT[0] if dx < -.55 and t < .85 else PLAT[1] if dx < -.1 else PLAT[2] if dx < .5 else PLAT[3]
            put(bl, x, y, c)
    for x in range(14, 36):                                            # its lip: a lit rim, the dark inside under it
        if bl.img.p[28][x][3]:
            put(bl, x, 28, PLAT[1] if x < 25 else PLAT[2])
            put(bl, x, 27, PLAT[3])
    for y in (17, 18):                                                 # a band round it
        for x in range(14, 36):
            if bl.img.p[y][x][3]:
                put(bl, x, y, PLAT[3] if y == 18 else PLAT[1])
    for x in range(21, 29):
        put(bl, x, 29, PLAT[4])
    disc(bl, 24.5, 30.5, 2, 1.8, lambda dx, dy: PLAT[1] if dx + dy < -.4 else PLAT[3])   # the clapper swinging out
    bl.outline(OUT)
    bl.onto(s)
    for x, y in ((19, 14), (19, 15), (18, 21)):
        s.put(x, y, '#ffffff')
    sparkle(s, 31, 6, hx('#ffffff'), hx(CYAN[2]))
    return s


def brew():
    s = cave(5209, 30)
    darken(s, .16)
    light(s, 24, 21, 24, '#9ab4ff', .45)
    scenes.shadow(s, 24, 33, 11, FLOOR[0])
    bt = layer()
    cx, cy, rx, ry = 24, 24, 10, 8.5
    def body(dx, dy):
        if dy > -.35:                                                  # the brew: milky moonstone, swirling
            k = math.hypot(dx + .2, dy - .2)
            sw = math.sin(dx * 6 + dy * 4)
            base = MOON[1] if k < .4 else MOON[2] if k < .75 else MOON[3]
            return MOON[0] if sw > .85 and k < .7 else base
        return GLASS[2] if dx * dx + dy * dy > .78 else '#2a2838'
    disc(bt, cx, cy, rx, ry, body)
    for x in range(int(cx - rx) + 1, int(cx + rx)):
        dx = (x + .5 - cx) / rx
        if abs(dx) < .92:
            put(bt, x, round(cy - .35 * ry), MOON[0] if abs(dx) < .5 else MOON[1])
    for y in range(11, 17):                                            # a short wide neck
        for x in range(21, 28):
            put(bt, x, y, GLASS[1] if x == 21 else GLASS[3] if x == 27 else '#2a2838')
    for x in range(20, 29):
        put(bt, x, 11, GLASS[1])
    # the stopper: a mushroom, its red cap with white spots, its stalk in the neck
    for y in range(8, 12):
        for x in range(23, 26):
            put(bt, x, y, '#f4ead8' if x < 25 else '#c8b8a0')
    for y in range(2, 9):
        half = [2.5, 4.5, 5.5, 6.5, 6.5, 6.5, 6][y - 2]
        for x in range(int(24.5 - half), int(24.5 + half) + 1):
            dx = (x + .5 - 24.5) / half
            put(bt, x, y, CAP[0] if dx < -.4 and y < 6 else CAP[1] if dx < .45 else CAP[2])
    for x in range(18, 31):
        if bt.img.p[8][x][3]:
            put(bt, x, 8, '#e8d4c0' if x < 25 else '#c8b4a0')           # its gills under the cap
    for x, y in ((21, 4), (26, 3), (28, 6), (23, 6), (19, 6)):
        put(bt, x, y, CAP[3])
    bt.outline(OUT)
    bt.onto(s)
    for x, y in ((17, 20), (17, 21), (18, 19)):
        s.put(x, y, '#ffffff')
    # luck sparkling round it: gold glints
    sparkle(s, 37, 9, hx('#fff6c8'), hx('#ffd24a'))
    sparkle(s, 9, 14, hx('#fff6c8'), hx('#ffd24a'))
    sparkle(s, 40, 25, hx('#ffffff'), hx('#c8daff'))
    for x, y in ((33, 4), (12, 6), (6, 24), (42, 15), (35, 17)):
        s.put(x, y, '#ffd24a')
    return s


def warp():
    s = cave(6173, 30)
    darken(s, .22)
    light(s, 24, 16, 24, '#5ac8ff', .5)
    # its shadow on the floor, under it (it hovers)
    for y in range(30, 34):
        for x in range(48):
            if ((x + .5 - 24) / 9) ** 2 + ((y + .5 - 31.8) / 1.6) ** 2 <= 1:
                s.put(x, y, blend(s.p[y][x], '#08060c', .55))
    st = layer()
    cx, cy, rx, ry = 24, 16, 10.5, 7.5
    disc(st, cx, cy, rx, ry, lambda dx, dy: shade(dx, dy, COB[:4], (-.5, -.6)))
    st.outline(OUT)
    # the rune: a spiral cut in it, glowing
    pts = []
    for i in range(0, 200):
        t = i / 200 * 2.6 * math.pi
        rr = .6 + t * 1.05
        pts.append((round(cx + rr * math.cos(t) * 1.1), round(cy + rr * math.sin(t) * .72)))
    for x, y in pts:
        if st.img.p[y][x][3] and st.img.p[y][x] != col(OUT):
            put(st, x, y, CYAN[1])
    put(st, cx, cy, CYAN[0])
    st.onto(s)
    for x, y in ((18, 11), (17, 12), (19, 10)):
        s.put(x, y, COB[0])                                            # its polish, a shine
    # the light swirling round it: a ring of dots, brighter in front
    for a in range(0, 360, 12):
        t = math.radians(a)
        x, y = round(24 + 15 * math.cos(t)), round(17 + 5 * math.sin(t))
        front = math.sin(t) > 0
        if 0 <= x < 48 and 0 <= y < 36:
            if front:
                s.put(x, y, CYAN[1] if a % 24 == 0 else CYAN[2])
            elif not st.img.p[y][x][3]:
                s.put(x, y, blend(s.p[y][x], CYAN[2], .6))
    sparkle(s, 38, 6, hx('#ffffff'), hx(CYAN[2]))
    sparkle(s, 8, 9, hx('#ffffff'), hx(CYAN[3]))
    sparkle(s, 41, 27, hx('#ffffff'), hx(CYAN[2]))
    return s


def charge():
    s = cave(7307, 30)
    darken(s, .18)
    light(s, 30, 4, 22, '#ff8a3a', .45)
    scenes.shadow(s, 22, 33, 12, FLOOR[0])
    # black powder spilled at its foot
    for x, y in ((33, 31), (34, 32), (35, 31), (36, 32), (32, 32), (37, 31), (34, 30), (38, 32)):
        s.put(x, y, '#141018')
    kg = layer()
    # the keg: staves bulging out, lit down the left, two starmetal hoops, a lid on top
    top, foot = 10, 31
    for y in range(top, foot + 1):
        t = (y - top) / (foot - top)
        half = 8 + 2.2 * math.sin(t * math.pi)
        for x in range(int(22 - half), int(22 + half) + 1):
            dx = (x + .5 - 22) / half
            stave = int((dx + 1) * 3.5)
            c = WOOD_L if dx < -.6 else WOOD if dx < .45 else WOOD_D
            if (x + 1) % 4 == 0 and abs(dx) < .9:
                c = WOOD_DD                                            # the joins between staves
            put(kg, x, y, c)
    for y0 in (13, 26):                                                # the hoops: starmetal, star rivets
        for y in (y0, y0 + 1, y0 + 2):
            for x in range(8, 37):
                if kg.img.p[y][x][3]:
                    dx = (x + .5 - 22) / 10
                    put(kg, x, y, STAR[1] if y == y0 else STAR[3] if y == y0 + 2 else STAR[2])
        for x in (15, 22, 29):
            put(kg, x, y0 + 1, STAR[0])
    for x in range(14, 31):                                            # the lid, seen a little from above
        put(kg, x, top, WOOD_L)
        put(kg, x, top - 1, '#e3bf86' if x < 26 else '#c99a5e')
    # a star painted on its staves, white
    for x, y in ((22, 17), (21, 18), (22, 18), (23, 18), (19, 19), (20, 19), (21, 19), (22, 19), (23, 19), (24, 19), (25, 19),
                 (21, 20), (22, 20), (23, 20), (20, 21), (21, 21), (23, 21), (24, 21), (20, 22), (24, 22)):
        put(kg, x, y, '#f4ead8')
    kg.outline(OUT)
    kg.onto(s)
    # the fuse out of its lid, curling up to the right, its end alight
    for x, y in ((24, 8), (25, 7), (26, 6), (27, 6), (28, 5), (29, 4), (30, 4)):
        s.put(x, y, '#d8d0b0' if (x + y) % 2 else '#a89c78')
    s.put(23, 8, D)
    for x, y, c in ((31, 3, FIRE['W']), (32, 3, FIRE['y']), (31, 2, FIRE['y']), (30, 2, FIRE['n']), (32, 4, FIRE['n']), (33, 2, FIRE['r']),
                    (31, 4, FIRE['r']), (34, 1, FIRE['y']), (35, 3, FIRE['n']), (29, 1, FIRE['r']), (33, 0, FIRE['n'])):
        s.put(x, y, c)
    sparkle(s, 38, 6, hx('#fff6c8'), FIRE['n'])
    for x, y in ((12, 6), (41, 14), (6, 20)):
        s.put(x, y, '#ffb05a')
    return s


CARDS = {'gear-flare': flare, 'gear-ladder': ladder, 'gear-drill': drill, 'gear-tonic': tonic,
         'gear-bell': bell, 'gear-brew': brew, 'gear-warp': warp, 'gear-charge': charge}


# ================================================================== the icons (24 x 24)
def _icon_from(card, box, k=None):
    """Not used: the icons are drawn on their own (a card cut down reads badly at 24 px)."""
    raise NotImplementedError


def grid(rows, pal_):
    im = Img(len(rows[0]), len(rows))
    for y, row in enumerate(rows):
        for x, ch in enumerate(row):
            if ch in pal_:
                im.put(x, y, pal_[ch])
    return im


def icon_flare():
    im = Img(24, 24)
    # the stick, leaning up to the right: red paper, a white band, its foot dark
    for i in range(13):
        x, y = 6 + i * .55, 21 - i
        for k, c in enumerate((RED[1], RED[2], RED[3])):
            im.put(round(x) + k, round(y), c)
        if i in (8, 9):
            for k, c in enumerate(('#fffaf0', '#f4ead8', '#c8b8a0')):
                im.put(round(x) + k, round(y), c)
    for k, c in enumerate(('#4a3a3a', '#3a2a2a', '#2a1a1a')):
        im.put(6 + k, 22, c)
    im = outline(im)
    fire = [
        "...r...",
        "..rr.r.",
        "..rpr..",
        ".rppr..",
        ".rpwpr.",
        "rpwWwpr",
        "rpwWwpr",
        ".rpwpr.",
    ]
    pal_ = {'r': PINK[4], 'p': PINK[2], 'w': PINK[1], 'W': PINK[0]}
    for dy, row in enumerate(fire):
        for dx, ch in enumerate(row):
            if ch in pal_:
                im.put(10 + dx, 1 + dy, pal_[ch])
    for x, y, c in ((19, 3, PINK[2]), (8, 2, PINK[3]), (18, 8, '#ffd24a'), (20, 6, PINK[1])):
        im.put(x, y, c)
    return im


def icon_ladder():
    im = Img(24, 24)
    for y in range(1, 23):
        t = y % 3
        for x0 in (5, 16):
            im.put(x0, y, ROPE[0] if t == 0 else ROPE[1])
            im.put(x0 + 1, y, ROPE[2] if t != 2 else ROPE[3])
    for y in (4, 9, 14, 19):
        for x in range(7, 16):
            im.put(x, y, WOOD_L if x < 9 else WOOD)
            im.put(x, y + 1, WOOD_DD)
    return outline(im)


def icon_drill():
    im = Img(24, 24)
    cy = 12
    for x in range(12, 23):                                            # the bit
        r = 3.2 * (1 - (x - 12) / 11.5) + .3
        for y in range(int(cy - r - 1), int(cy + r + 2)):
            dy = (y + .5 - cy) / max(.5, r)
            if abs(dy) <= 1:
                band = ((x * 2 + round(dy * r * 1.6)) // 3) % 2
                t = 1 if dy < -.35 else 3 if dy > .45 else 2
                im.put(x, y, PLAT[max(0, t - 1)] if band else PLAT[min(4, t + 1)])
    for x in range(5, 12):                                             # the drum
        for y in range(7, 18):
            k = (y - 7) / 10
            im.put(x, y, BRASS[1] if k < .2 else BRASS[3] if k > .75 else BRASS[2])
    im.put(8, 12, BRASS[4])
    im.put(8, 11, BRASS[0])
    for y in range(3, 7):                                              # the crank and its knob
        im.put(6, y, PLAT[3])
    for x in range(2, 7):
        im.put(x, 3, PLAT[2])
    for y in range(1, 4):
        im.put(2, y, WOOD_L)
        im.put(3, y, WOOD_D)
    for x in range(1, 5):                                              # the stock
        for y in range(10, 15):
            im.put(x, y, WOOD_L if y == 10 else WOOD_DD if y == 14 else WOOD)
    return outline(im)


def icon_tonic():
    im = Img(24, 24)
    cx, cy, r = 12, 15, 6.6
    for y in range(24):
        for x in range(24):
            dx, dy = (x + .5 - cx) / r, (y + .5 - cy) / r
            if dx * dx + dy * dy <= 1:
                if dy > -.2:
                    k = math.hypot(dx + .1, dy - .35)
                    im.put(x, y, AMBER[0] if k < .3 else AMBER[1] if k < .6 else AMBER[2] if k < .9 else AMBER[3])
                else:
                    im.put(x, y, GLASS[2] if dx * dx + dy * dy > .7 else '#3a3040')
    for x in range(7, 18):
        if im.p[14][x][3]:
            im.put(x, 14, AMBER[0] if 9 <= x <= 15 else AMBER[1])
    for y in range(5, 9):
        for x in range(10, 14):
            im.put(x, y, GLASS[1] if x == 10 else GLASS[3] if x == 13 else '#3a3040')
    for y in range(1, 5):
        for x in range(10, 14):
            im.put(x, y, '#d8a060' if x == 10 else '#8a5a2a' if x == 13 else '#b87a40')
    im = outline(im)
    im.put(8, 11, '#ffffff')
    im.put(8, 12, '#ffffff')
    return im


def icon_bell():
    im = Img(24, 24)
    for y in range(1, 6):
        for x in range(10, 14):
            im.put(x, y, WOOD_L if x < 12 else WOOD_D)
    for y in range(6, 19):
        t = (y - 6) / 12
        half = 2.6 + 3.4 * t ** .8 + (2.2 * (t - .8) / .2 if t > .8 else 0)
        for x in range(int(12 - half), int(12 + half) + 1):
            dx = (x + .5 - 12) / half
            im.put(x, y, PLAT[0] if dx < -.5 and t < .85 else PLAT[1] if dx < -.1 else PLAT[2] if dx < .5 else PLAT[3])
    for x in range(4, 21):
        if im.p[18][x][3]:
            im.put(x, 18, PLAT[3])
    for x in (11, 12):
        im.put(x, 19, PLAT[2])
        im.put(x, 20, PLAT[3])
    im = outline(im)
    for x, y in ((2, 9), (1, 11), (2, 13), (21, 9), (22, 11), (21, 13)):
        im.put(x, y, CYAN[2])                                           # its ring
    return im


def icon_brew():
    im = Img(24, 24)
    cx, cy, rx, ry = 12, 16, 7.5, 6.2
    for y in range(24):
        for x in range(24):
            dx, dy = (x + .5 - cx) / rx, (y + .5 - cy) / ry
            if dx * dx + dy * dy <= 1:
                if dy > -.35:
                    k = math.hypot(dx + .2, dy - .2)
                    im.put(x, y, MOON[1] if k < .45 else MOON[2] if k < .8 else MOON[3])
                else:
                    im.put(x, y, GLASS[2] if dx * dx + dy * dy > .7 else '#2a2838')
    for y in range(8, 11):
        for x in range(9, 15):
            im.put(x, y, GLASS[1] if x == 9 else GLASS[3] if x == 14 else '#2a2838')
    for y in range(1, 7):
        half = [2, 3.5, 4.5, 5, 5, 4.5][y - 1]
        for x in range(int(12 - half), int(12 + half) + 1):
            dx = (x + .5 - 12) / half
            im.put(x, y, CAP[0] if dx < -.4 and y < 4 else CAP[1] if dx < .45 else CAP[2])
    for y in (7,):
        for x in range(10, 14):
            im.put(x, y, '#f4ead8')
    im = outline(im)
    for x, y in ((10, 2), (14, 3), (8, 4)):
        im.put(x, y, CAP[3])
    im.put(7, 14, '#ffffff')
    return im


def icon_warp():
    im = Img(24, 24)
    cx, cy, rx, ry = 12, 11, 8.2, 6.0
    for y in range(24):
        for x in range(24):
            dx, dy = (x + .5 - cx) / rx, (y + .5 - cy) / ry
            if dx * dx + dy * dy <= 1:
                im.put(x, y, shade(dx, dy, COB[:4], (-.5, -.6)))
    for i in range(0, 120):
        t = i / 120 * 2.4 * math.pi
        rr = .5 + t * .82
        x, y = round(cx + rr * math.cos(t) * 1.1), round(cy + rr * math.sin(t) * .72)
        if im.p[y][x][3]:
            im.put(x, y, CYAN[1])
    im.put(cx, cy, CYAN[0])
    im = outline(im)
    for x, y in ((2, 7), (21, 15), (20, 4)):
        im.put(x, y, CYAN[2])
    return im


def icon_charge():
    im = Img(24, 24)
    top, foot = 7, 21
    for y in range(top, foot + 1):
        t = (y - top) / (foot - top)
        half = 6 + 1.5 * math.sin(t * math.pi)
        for x in range(int(11 - half), int(11 + half) + 1):
            dx = (x + .5 - 11) / half
            c = WOOD_L if dx < -.55 else WOOD if dx < .45 else WOOD_D
            if (x + 1) % 4 == 0 and abs(dx) < .85:
                c = WOOD_DD
            im.put(x, y, c)
    for y0 in (9, 17):
        for y in (y0, y0 + 1):
            for x in range(24):
                if im.p[y][x][3]:
                    im.put(x, y, STAR[1] if y == y0 else STAR[3])
    for x, y in ((11, 12), (10, 13), (11, 13), (12, 13), (11, 14), (10, 15), (12, 15)):
        im.put(x, y, '#f4ead8')
    im = outline(im)
    for x, y in ((13, 6), (14, 5), (15, 4), (16, 3)):
        im.put(x, y, '#d8d0b0' if (x + y) % 2 else '#a89c78')
    for x, y, c in ((17, 2, FIRE['W']), (18, 2, FIRE['y']), (17, 1, FIRE['y']), (18, 1, FIRE['n']), (19, 3, FIRE['n']), (16, 1, FIRE['r']), (19, 0, FIRE['r'])):
        im.put(x, y, c)
    return im


def mark_down():
    """The way down marked: a glowing pink chevron pointing down over a little ring (16 x 16)."""
    rows = [
        "................",
        ".....oooooo.....",
        "....oWppppWo....",
        "....opWppWpo....",
        "....oppWWppo....",
        ".ooooppppppoooo.",
        ".oWppppppppppWo.",
        "..oWppppppppWo..",
        "...oWppppppWo...",
        "....oWppppWo....",
        ".....oWppWo.....",
        "......oWWo......",
        ".......oo.......",
        "..o.........o...",
        "...oo.....oo....",
        ".....ooooo......",
    ]
    im = grid(rows, {'o': D, 'W': PINK[1], 'p': PINK[3]})
    for x, y in ((3, 13), (4, 14), (5, 14), (10, 14), (11, 14), (12, 13), (6, 15), (7, 15), (8, 15), (9, 15)):
        im.put(x, y, PINK[2])
    return im


def mark_arrow():
    """An arrow pointing right, pink with a white edge, outlined (24 x 24): turned by the page to point at the mark."""
    rows = [
        "........................",
        "........................",
        "........................",
        "..............o.........",
        "..............oo........",
        "..............oWo.......",
        "..............oWpo......",
        "..............oWppo.....",
        "...ooooooooooooWpppo....",
        "...oWWWWWWWWWWWWppppo...",
        "...oWppppppppppppppppo..",
        "...oppppppppppppppppppo.",
        "...oppppppppppppppppppo.",
        "...oRRRRRRRRRRRRpppppo..",
        "...ooooooooooooRppppo...",
        "..............oRRpo.....",
        "..............oRRo......",
        "..............oRo.......",
        "..............oo........",
        "..............o.........",
        "........................",
        "........................",
        "........................",
        "........................",
    ]
    return grid(rows, {'o': D, 'W': PINK[1], 'p': PINK[3], 'R': PINK[4]})


def icons():
    """Every picture for assets/mine/, by its file name (minekit.py writes them with the rest of the mine)."""
    return {'kit-flare.png': icon_flare(), 'kit-ladder.png': icon_ladder(), 'kit-drill.png': icon_drill(), 'kit-tonic.png': icon_tonic(),
            'kit-bell.png': icon_bell(), 'kit-brew.png': icon_brew(), 'kit-warp.png': icon_warp(), 'kit-charge.png': icon_charge(),
            'mark-down.png': mark_down(), 'mark-arrow.png': mark_arrow()}


def _zoom(img, k):
    out = Img(img.w * k, img.h * k)
    for y in range(img.h):
        for x in range(img.w):
            for dy in range(k):
                out.p[y * k + dy][x * k:(x + 1) * k] = [img.p[y][x]] * k
    return out


if __name__ == '__main__':
    out = sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, '..', '..', 'build', 'preview', 'minedeepkit.png')
    cards = [f() for f in CARDS.values()]
    for cid, img in zip(CARDS, cards):
        if (img.w, img.h) != (48, 36) or not img.opaque():
            sys.exit(f'{cid}: picture must be 48x36 and fully opaque')
    ics = icons()
    pics = cards + list(ics.values())
    sheet(pics, 4, pad=4, labels=[c[5:] for c in CARDS] + [n[:-4] for n in ics], cell=(48, 36)).save(out, 6)
    print(f'wrote {out}')
