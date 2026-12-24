"""The Old fisher's hut window's picture: the River map's hut (river_props.py hut(), fisher()) seen up close: the old
fisher standing at his open door, as furnace.py draws the Mountains' smelter.

The front of the log cabin: a mossy bark roof with its stone chimney, log walls with their ends crossing at the
corner, the door open on the dark inside (a lamp lit in there), the lit window with green shutters, a net hung on the
wall with a red float. Beside it the drying rack: two poles and a bar, hooks for fish. Before the door, the old fisher:
a wide straw hat with a green band, a white beard, a pipe, a green waistcoat over his shirt.

    fisherhut-1..3       the day's fish wanted: the rack's hooks bare, the pipe's smoke drifting up (a loop)
    fisherhut-hot        the moment the fish are given: he holds one up, the rack full, sparks of light
    fisherhut-done-1..3  the fish brought: three on the rack, the smoke drifting

All 120 x 104, clear round them, drawn in the same place so they swap. And for the window:

    fisherhut-wall    a 32 x 32 tile: the cabin's wall of round logs lying one on another, moss in the gaps
    fisherhut-plate   an 18 x 18 board, cut in nine (6 a side) for a CSS border-image: grey weathered planks, rope at
                      the corners

    python3 tools/art/fisherhut.py [sheet.png]     writes assets/river/<name>.png (river.py's extras() has them too)
"""
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)

from px import Img, blend, lcg, sheet  # noqa: E402
from world import (GOLD_L, LEAF, LEAF_D, LEAF_L, STEEL_L, STONE, STONE_D, STONE_DD, STONE_L, WOOD, WOOD_D, WOOD_DD,  # noqa: E402
                   WOOD_L, ell, outline, paint, poly, rect, shade)

W, H = 120, 104
X0, X1 = 6, 84                    # the cabin's walls
EAVE = 29                         # the roof's lower edge
BASE = 94                         # the foot of the logs
DOOR = (16, 37, 41)               # the door's opening: from x, to x, its top
# the fisher's colours (river_props.py fisher())
HAT, HAT_L, HAT_D, BAND = '#9a7a48', '#b89a60', '#7a5c34', '#4a6a3a'
SKIN, SKIN_D, NOSE = '#f0c8a0', '#d0a07a', '#e0a888'
BEARD, BEARD_D = '#f4f4f0', '#c8ccd8'
VEST, VEST_L, VEST_D = '#4a8a3a', '#6aae4a', '#2f5f2a'
SHIRT, SHIRT_D = '#e8dcc0', '#c8b898'
TROUSERS, TROUSERS_D = '#4a4a5e', '#34344a'
BOOT, BOOT_L = '#4a2f18', '#6a4828'
PIPE, EMBER = '#6a3c20', '#ff8a3a'
SMOKE, SMOKE_D = '#e8ecf2', '#c4cad6'
EYE = '#1a1020'
FISH = (('#9ab0c0', '#c8d8e4', '#6a8094'), ('#e0907a', '#f4b8a4', '#a85a4a'), ('#c0d070', '#dce89a', '#8a9a40'))
LIT, LIT_L = '#ffe9a0', '#fff6c8'


def _hash(x, y, s=0):
    return ((x * 73856093) ^ (y * 19349663) ^ (s * 83492791)) & 1023


def chimney(im):
    paint(im, rect(64, 3, 73, 20), STONE)
    for y in range(3, 21):
        for x in range(64, 74):
            if y % 4 == 0 or (x + (y // 4) * 3) % 5 == 0:
                im.put(x, y, STONE_D)
    paint(im, rect(64, 3, 64, 20), STONE_L)
    paint(im, rect(73, 3, 73, 20), STONE_DD)
    paint(im, rect(63, 1, 74, 3), STONE_DD)
    paint(im, rect(63, 1, 74, 1), STONE_L)


def roof(im):
    """Bark shingles under moss, wider than the walls, its eave over the logs, moss hanging off it."""
    r = poly([(0, EAVE + 1), (92, EAVE + 1), (84, 8), (8, 8)])
    sh, sh_d, sh_l = '#6a5a44', '#4a3e30', '#8a7658'
    for x, y in r:
        c = sh
        if y % 4 == 3:
            c = sh_d
        elif (x + (y // 4) * 4) % 8 == 0:
            c = sh_d
        elif y % 4 == 0:
            c = sh_l
        im.put(x, y, c)
    rnd = lcg(23)
    for _ in range(11):                                                  # moss lying on it in patches
        cx, cy = 8 + next(rnd) * 76, 10 + next(rnd) * 17
        rr = 3 + next(rnd) * 3.5
        patch = ell(cx, cy, rr * 1.5, rr * .8) & r
        paint(im, patch, blend(LEAF, '#6a7a3a', .3))
        paint(im, {(x, y) for x, y in patch if (x * 5 + y * 3) % 7 == 0}, LEAF_D)
        paint(im, {(x, y) for x, y in patch if (x - 1, y - 1) not in patch}, blend(LEAF_L, '#a8a050', .25))
        paint(im, {(x, y) for x, y in patch if (x + 1, y + 1) not in patch}, LEAF_D)
    paint(im, rect(8, 8, 84, 8), '#9a8866')                              # the ridge
    paint(im, rect(0, EAVE + 1, 92, EAVE + 1), '#3a2e22')                # the eave's edge
    for x in range(3, 90, 3):                                            # moss hanging over it
        if (x * 7) % 5 < 3:
            paint(im, rect(x, EAVE + 2, x, EAVE + 2 + (x % 3 == 0) + (x % 4 == 0)), LEAF_D)


def walls(im):
    """Logs lying one on another, 4 high, their ends crossing at the corner; a stone foot."""
    for i, y in enumerate(range(EAVE + 2, BASE, 4)):
        paint(im, rect(X0, y, X1, y), WOOD_L)
        paint(im, rect(X0, y + 1, X1, y + 1), blend(WOOD_L, WOOD, .5))
        paint(im, rect(X0, y + 2, X1, y + 2), WOOD)
        paint(im, rect(X0, y + 3, X1, y + 3), WOOD_D)
        for x in range(X0 + 3 + (i * 7) % 11, X1, 13):
            im.put(x, y + 1, WOOD_D)                                     # knots and cracks
            im.put(x + 1, y + 2, WOOD_D)
        for ex in (X0 - 4, X1 + 1):                                      # the log ends, crossing at the corners
            end = rect(ex, y, ex + 3, y + 3)
            paint(im, end, '#c8a070')
            paint(im, {(ex + 1, y + 1), (ex + 2, y + 2)}, '#a87a4a')      # its rings
            im.put(ex, y, '#e0c090')
            im.put(ex + 3, y + 3, WOOD)
    paint(im, rect(X0 - 3, BASE, X1 + 3, BASE + 4), STONE)               # a stone foot
    for x in range(X0 - 1, X1 + 3, 6):
        paint(im, rect(x, BASE, x, BASE + 4), STONE_D)
    paint(im, rect(X0 - 3, BASE, X1 + 3, BASE), STONE_L)
    paint(im, rect(X0 - 3, BASE + 4, X1 + 3, BASE + 4), STONE_D)


def door(im):
    """The door's opening, dark, a lamp lit far inside; the door leaf swung in at its left; a lintel log over it."""
    dx0, dx1, top = DOOR
    paint(im, rect(dx0 - 2, top - 2, dx1 + 2, BASE + 4), WOOD_DD)       # the frame
    paint(im, rect(dx0 - 2, top - 3, dx1 + 2, top - 2), WOOD)
    paint(im, rect(dx0 - 2, top - 3, dx1 + 2, top - 3), WOOD_L)
    inside = rect(dx0, top, dx1, BASE + 4)
    paint(im, inside, '#24160e')
    for x, y in inside:                                                  # the lamp's warm light on the inside
        d = ((x - 31) / 9) ** 2 + ((y - 56) / 14) ** 2
        if d < 1 and _hash(x, y) & 1:
            im.put(x, y, '#3e2614')
    paint(im, rect(29, 50, 33, 52), '#a86a2a')                           # the lamp in there
    paint(im, rect(30, 49, 32, 53), '#ffd84a')
    im.put(31, 50, '#fff6c8')
    paint(im, rect(dx0, top, dx0 + 4, BASE + 4), '#6a4024')              # the door leaf, swung in, its planks edge on
    paint(im, rect(dx0 + 4, top, dx0 + 4, BASE + 4), '#4a2a14')
    paint(im, rect(dx0, top, dx0, BASE + 4), '#8a5a34')
    paint(im, rect(dx0 + 1, top + 8, dx0 + 3, top + 8) | rect(dx0 + 1, BASE - 4, dx0 + 3, BASE - 4), '#4a2a14')
    paint(im, rect(dx0 - 4, BASE + 5, dx1 + 4, BASE + 6), STONE)          # the flat stone before it
    paint(im, rect(dx0 - 4, BASE + 5, dx1 + 4, BASE + 5), STONE_L)


def window(im):
    """The window, lit, two panes by two, green shutters open, a sill under it."""
    x0, y0, w, h = 52, 47, 17, 15
    paint(im, rect(x0, y0, x0 + w - 1, y0 + h - 1), '#3a2416')
    paint(im, rect(x0 + 1, y0 + 1, x0 + w - 2, y0 + h - 2), LIT)
    paint(im, rect(x0 + 1, y0 + 1, x0 + 4, y0 + 2), LIT_L)
    paint(im, rect(x0 + w // 2, y0 + 1, x0 + w // 2, y0 + h - 2) | rect(x0 + 1, y0 + h // 2, x0 + w - 2, y0 + h // 2), '#3a2416')
    paint(im, rect(x0 + 10, y0 + 9, x0 + 14, y0 + 12), '#ffd27a')        # the light's warmer foot
    for sx in (x0 - 5, x0 + w + 1):
        sh = rect(sx, y0, sx + 3, y0 + h - 1)
        shade(im, sh, '#4a6a3a', '#5e8448', '#2f4a2a')
        paint(im, rect(sx, y0 + 4, sx + 3, y0 + 4) | rect(sx, y0 + 10, sx + 3, y0 + 10), '#2f4a2a')
    paint(im, rect(x0 - 2, y0 + h, x0 + w + 1, y0 + h + 1), WOOD)        # its sill
    paint(im, rect(x0 - 2, y0 + h, x0 + w + 1, y0 + h), WOOD_L)


def net(im):
    """A net hung on the wall right of the window, from two pegs, a red float in it."""
    top = 40
    for y in range(top, top + 22):
        for x in range(73, 84):
            sag = abs(x - 78.5) // 2
            if y < top + 22 - sag and ((x + y) % 3 == 0 or (x - y) % 3 == 0):
                im.put(x, y, '#d9c9a0')
    paint(im, rect(72, top - 1, 84, top - 1), WOOD_DD)
    for x in (72, 84):
        paint(im, rect(x, top - 2, x, top), '#2a1a10')
    paint(im, ell(78.5, top + 10.5, 1.8), '#e0483a')
    im.put(78, top + 10, '#ff8a6a')


def rack(im, fish):
    """The drying rack beside the hut: two poles, a bar with hooks; `fish`: three fish hung on them by their tails."""
    for x in (95, 115):
        paint(im, rect(x, 34, x + 1, 100), WOOD_D)
        paint(im, rect(x, 34, x, 100), WOOD)
    paint(im, rect(92, 36, 119, 37), WOOD)
    paint(im, rect(92, 36, 119, 36), WOOD_L)
    paint(im, rect(93, 99, 98, 100) | rect(112, 99, 118, 100), STONE)    # stones round their feet
    paint(im, rect(93, 99, 98, 99) | rect(112, 99, 118, 99), STONE_L)
    for k, x in enumerate((100, 105, 110)):
        paint(im, rect(x, 38, x, 40), '#d9c9a0')                         # the string, a hook
        im.put(x + 1, 41, STEEL_L)
        if not fish:
            continue
        c, cl, cd = FISH[k]
        paint(im, {(x - 1, 41), (x + 1, 41), (x - 2, 42), (x + 2, 42), (x, 42)}, cd)    # the tail, up
        body = ell(x + .5, 49, 2.6, 6.5)
        shade(im, body, c, cl, cd)
        paint(im, rect(x, 45, x, 53), cl)
        im.put(x + 1, 53, EYE)                                           # its eye, near the head (down)
        im.put(x, 55, cd)


# ------------------------------------------------------------------ the old fisher
def fisher(frame, hold=False):
    """The old fisher, 30 x 57, standing, facing out: a wide straw hat, bushy white brows, a big white beard, a pipe in
    the right of his mouth (his left), a green waistcoat over a shirt with its sleeves rolled, his hands at his sides;
    `hold`: his right hand (our left) up, holding a fish by the tail."""
    im = Img(42, 58)
    ox = 10                                                             # (room for the fish held up at his side)
    P = lambda pts: {(x + ox, y) for x, y in pts}                       # noqa: E731
    # boots and trousers
    for bx in (8, 16):
        paint(im, P(rect(bx, 52, bx + 6, 56)), BOOT)
        paint(im, P(rect(bx, 52, bx + 6, 52)), BOOT_L)
        paint(im, P(rect(bx - 1, 56, bx + 6, 56)), BOOT)
    paint(im, P(rect(9, 41, 21, 51)), TROUSERS)
    paint(im, P(rect(15, 46, 15, 51)), TROUSERS_D)
    paint(im, P(rect(18, 42, 21, 51)), TROUSERS_D)
    paint(im, P(rect(9, 46, 9, 51)), blend(TROUSERS, '#ffffff', .1))
    # the body: shirt in the middle, the waistcoat over it
    body = rect(7, 21, 23, 40)
    paint(im, P(body), VEST)
    paint(im, P(rect(7, 21, 8, 40)), VEST_L)
    paint(im, P(rect(21, 21, 23, 40)), VEST_D)
    paint(im, P(rect(13, 21, 17, 40)), SHIRT)
    paint(im, P(rect(17, 21, 17, 40)), SHIRT_D)
    for y in (33, 36, 39):                                              # the waistcoat's buttons
        im.put(12 + ox, y, GOLD_L)
        im.put(18 + ox, y, GOLD_L)
    paint(im, P(rect(7, 40, 23, 41)), '#5a3418')                        # the belt, its buckle
    paint(im, P(rect(14, 40, 16, 41)), GOLD_L)
    # the arms: rolled sleeves, then bare forearms and hands
    sides = ((3, 6), (24, 27))
    for k, (a, b) in enumerate(sides):
        if hold and k == 0:
            continue
        paint(im, P(rect(a, 22, b, 31)), SHIRT if k == 0 else SHIRT_D)
        paint(im, P(rect(a, 22, a, 31)) if k == 0 else set(), blend(SHIRT, '#ffffff', .4))
        paint(im, P(rect(a, 31, b, 31)), SHIRT_D)                       # the roll
        paint(im, P(rect(a, 32, b, 37)), SKIN)
        paint(im, P(rect(b, 32, b, 37)), SKIN_D)
        paint(im, P(rect(a, 38, b, 40)), SKIN)
        paint(im, P(rect(a, 40, b, 40)), SKIN_D)
    if hold:
        # his right arm (our left) out and up: the sleeve out to the elbow, the fist up past his hat's brim, a trout
        # hanging from it by the tail, in front of the forearm
        paint(im, P(rect(0, 21, 7, 25)), SHIRT)
        paint(im, P(rect(0, 21, 7, 21)), blend(SHIRT, '#ffffff', .4))
        paint(im, P(rect(0, 21, 0, 25)), SHIRT_D)                       # the roll
        paint(im, P(rect(-4, 19, -1, 25)), SKIN)                        # the elbow, the forearm going up
        paint(im, P(rect(-4, 25, -1, 25)), SKIN_D)
        paint(im, P(rect(-5, 2, 0, 6)), SKIN)                           # the fist
        paint(im, P(rect(-5, 6, 0, 6) | rect(0, 2, 0, 6)), SKIN_D)
        paint(im, P({(-4, 4), (-3, 4), (-2, 4)}), SKIN_D)               # (its fingers)
        c, cl, cd = '#9ab0c0', '#dce8f0', '#5a7088'                    # a trout: silver, a pink stripe, spots
        paint(im, P({(-6, 0), (-6, 1), (-5, 1), (1, 0), (1, 1), (0, 1)}), cd)   # the tail's fork, over the fist
        paint(im, P(rect(-4, 7, -1, 8)), cd)                            # the narrow of the tail, under it
        body = P(ell(-2.5, 15.5, 3.8, 7.5))
        shade(im, body, c, cl, cd)
        paint(im, {(x, y) for x, y in body if x == ox - 3 and 9 < y < 21}, '#e890a8')
        paint(im, {(x, y) for x, y in body if x == ox - 2 and 9 < y < 21}, '#f4b8c8')
        for x, y in ((-4, 11), (-1, 13), (-4, 16)):
            im.put(x + ox, y, cd)
        paint(im, P({(1, 16), (2, 17), (1, 17)}), cd)                   # a fin
        im.put(ox - 2, 20, EYE)
        paint(im, P({(-3, 23), (-2, 23)}), cd)                          # its mouth, at the bottom
    # the head: the face under the brim
    face = rect(9, 10, 20, 19)
    paint(im, P(face), SKIN)
    paint(im, P(rect(9, 10, 20, 10)), SKIN_D)                           # the brim's shadow
    paint(im, P(rect(20, 11, 20, 19)), SKIN_D)
    paint(im, P(rect(10, 12, 12, 12) | rect(17, 12, 19, 12)), BEARD)     # bushy brows
    paint(im, P(rect(11, 13, 11, 14) | rect(18, 13, 18, 14)), EYE)       # the eyes
    paint(im, P(rect(14, 13, 15, 16)), NOSE)                            # the nose
    paint(im, P(rect(15, 14, 15, 16) | rect(14, 16, 15, 16)), SKIN_D)
    paint(im, P({(9, 14), (20, 14)}), '#e8a890')                        # his ears, ruddy
    # the beard: a moustache, then the beard spread over his chest and coming to a point
    beard = poly([(8, 16), (22, 16), (23, 22), (21, 28), (17, 33), (13, 33), (9, 28), (7, 22)])
    paint(im, P(beard), BEARD)
    paint(im, P({(x, y) for x, y in beard if (x + 1, y + 1) not in beard or (x + 2, y + 2) not in beard and x > 15}), BEARD_D)
    for x, y0 in ((11, 20), (14, 22), (17, 21), (19, 19), (12, 26), (16, 27)):    # strands
        paint(im, P(rect(x, y0, x, y0 + 2)) & P(beard), BEARD_D)
    paint(im, P(rect(10, 17, 19, 17)), BEARD)                           # the moustache over the mouth
    paint(im, P(rect(12, 18, 17, 18)), BEARD_D)
    # the pipe: out of the right of his moustache (our right), its bowl up, the ember on top
    paint(im, P(rect(19, 18, 24, 18)), PIPE)
    paint(im, P(rect(24, 14, 26, 18)), PIPE)
    paint(im, P(rect(24, 14, 24, 18)), '#8a5430')
    paint(im, P(rect(24, 13, 26, 13)), '#3a2010')
    im.put(25 + ox, 13, EMBER)
    # the hat: a crown with a green band, the wide brim
    crown = rect(10, 1, 20, 8) - {(10, 1), (20, 1)}
    shade(im, P(crown), HAT, HAT_L, HAT_D)
    paint(im, P(rect(11, 0, 19, 0)), HAT_D)
    paint(im, P(rect(14, 1, 16, 1)), HAT_D)                             # its dent
    paint(im, P(rect(10, 6, 20, 7)), BAND)
    paint(im, P(rect(10, 6, 20, 6)), '#5e8448')
    brim = ell(15, 9.5, 15, 2.2)
    paint(im, P(brim), HAT)
    paint(im, P({(x, y) for x, y in brim if y <= 8}), HAT_L)
    paint(im, P({(x, y) for x, y in brim if y >= 10}), HAT_D)
    for x in range(1, 30, 3):                                           # the straw's weave on the brim
        im.put(x + ox, 9, blend(HAT, HAT_D, .5))
    out = outline(im)
    # the pipe's smoke: puffs rising and drifting, bare (no outline), each frame a step further up
    for k in range(3):
        y = 11 - ((frame + k) % 3) * 4 - k
        x = 26 + ox + ((frame + k) % 3) + (k % 2)
        if y >= 0:
            out.put(x, y, SMOKE)
            out.put(x + 1, y, SMOKE_D if k else SMOKE)
            if (frame + k) % 3 < 2:
                out.put(x, y - 1, SMOKE_D)
    return out


def sparks(im):
    for x, y, big in ((10, 38, True), (46, 40, False), (22, 34, False), (52, 70, True), (88, 50, False), (6, 60, False), (104, 30, True)):
        im.put(x, y, '#ffffff')
        arm = '#fff2a0'
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            im.put(x + dx, y + dy, arm)
        if big:
            for dx, dy in ((2, 0), (-2, 0), (0, 2), (0, -2)):
                im.put(x + dx, y + dy, '#ffd24a')


def hut(frame=1, state='want'):
    """state: 'want' (the rack bare), 'hot' (he holds a fish up), 'done' (fish on the rack)."""
    im = Img(W, H)
    chimney(im)
    roof(im)
    walls(im)
    door(im)
    window(im)
    net(im)
    rack(im, state != 'want')
    out = outline(im)
    man = fisher(frame, hold=state == 'hot')
    out.paste(man, 6, 43)
    if state == 'hot':
        sparks(out)
    return out


def wall():
    """The cabin's wall, a 32 x 32 tile: round logs lying one on another, 8 high, a lit top, a dark underside, moss and
    clay in the gaps between, knots; their ends never in the tile (it runs on and on)."""
    im = Img(32, 32)
    tones = ['#6a4426', '#704828', '#664022', '#6c4626']
    for row in range(4):
        y0 = row * 8
        tone = tones[row]
        for y in range(y0, y0 + 8):
            for x in range(32):
                v = _hash(x // 4, y, row) / 1023
                dy = y - y0
                c = (blend(tone, '#e0b080', .3), blend(tone, '#e0b080', .15), tone, tone, tone, blend(tone, '#140a04', .25), blend(tone, '#140a04', .45), '#3a3a1e')[dy]
                if dy == 7:
                    c = '#4a5a28' if _hash(x, y, 9) & 3 else '#2a2a14'          # moss and clay in the gap
                elif 1 < dy < 5 and v > .9:
                    c = blend(tone, '#140a04', .3)
                im.put(x, y, c)
        kx = (7, 23, 15, 29)[row]                                        # a knot
        paint(im, {(kx, y0 + 3), (kx + 1, y0 + 3), (kx, y0 + 4)}, blend(tone, '#140a04', .45))
        im.put(kx + 1, y0 + 4, blend(tone, '#e0b080', .2))
    return im


def plate():
    """The window's board, 18 x 18, cut in nine (6 a side) for a CSS border-image: a dark frame with its corners
    notched, grey weathered planks lying across, rope bound round each corner."""
    im = Img(18, 18)
    line = '#1e1a14'
    for y in range(18):
        for x in range(18):
            if x in (0, 17) and y in (0, 17):
                continue
            if x in (0, 17) or y in (0, 17):
                im.put(x, y, line)
                continue
            row = (y - 1) % 8
            c = '#7a705e' if row else '#a09480'
            if row == 7:
                c = '#4a4234'
            elif _hash(x, y, 4) & 15 == 0:
                c = '#625a4a'
            if x == 1:
                c = blend(c, '#ffffff', .12)
            elif x == 16:
                c = blend(c, '#000000', .25)
            im.put(x, y, c)
    for cx, cy in ((1, 1), (12, 1), (1, 12), (12, 12)):                  # rope round the corners: diagonal turns
        for k in range(5):
            for j in range(5):
                if (k + j) % 2 == 0 and (k + j) % 4 == 0:
                    im.put(cx + k, cy + j, '#e0c890')
                elif (k + j) % 4 == 2:
                    im.put(cx + k, cy + j, '#b89a60')
    return im


def pictures():
    """By file name in assets/river/."""
    out = {f'fisherhut-{f}.png': hut(f) for f in (1, 2, 3)}
    out['fisherhut-hot.png'] = hut(2, 'hot')
    for f in (1, 2, 3):
        out[f'fisherhut-done-{f}.png'] = hut(f, 'done')
    out['fisherhut-wall.png'] = wall()
    out['fisherhut-plate.png'] = plate()
    return out


def build(sheet_path=None):
    made = pictures()
    root = os.path.normpath(os.path.join(HERE, '..', '..', 'assets', 'river'))
    for name, img in made.items():
        img.save(os.path.join(root, name))
    if sheet_path:
        sheet(list(made.values()), 3, pad=6, labels=[n[:-4] for n in made]).save(sheet_path, 3)
    print(f'fisherhut: {len(made)} pictures')
    return made


if __name__ == '__main__':
    build(sys.argv[1] if len(sys.argv) > 1 else None)
