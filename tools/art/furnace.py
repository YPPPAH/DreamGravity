"""The big furnace of the Smelter window: the Mountains map's smelter stand (mineart.py smelter()) drawn large.

A beehive furnace of dressed stone on a plinth, an iron hoop round the foot of its dome, a chimney at its back right; an
arched mouth of wedge stones with an iron door hung open beside it; inside, a crucible sitting in the coals. At its
foot, as the map's stand has, a heap of coal with a shovel in it on the left, and on the right an iron ingot mould,
fed by a runner cut in the hearth stone from the mouth.

    furnace-0    cold: dark coals, the crucible dull, no smoke
    furnace-1..3 burning: three frames of fire for a flicker loop (coals, flames, the light on the stones, smoke)
    furnace-hot  blazing, the moment something is smelted: the crucible white hot, molten metal running out down
                 the runner into the mould, sparks from the chimney

All 120 x 104, clear round them, drawn in the same place so they swap.

    python3 tools/art/furnace.py [sheet.png]     writes assets/mine/furnace-*.png (minekit.py's pictures() has them too)
"""
import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)

from px import D, FIRE, Img, blend, col, lcg, sheet  # noqa: E402
from world import (STEEL, STEEL_D, STEEL_L, STONE, STONE_D, STONE_DD, STONE_L, WOOD, WOOD_D, WOOD_L,  # noqa: E402
                   ell, outline, paint, poly, rect, shade)

W, H = 120, 104
CX = 56                                       # the furnace's middle
BASE = 50                                     # where the dome sits on the straight body
BODY = (16, 96, 50, 92)                       # the body's x0, x1, y0, y1 (the hearth's level)
DOME_RY = 30
MOUTH = (CX, 73, 14)                          # the arch's middle, its springing line, the opening's radius
RING = 6                                      # the wedge stones' depth
EMBER, EMBER_L, EMBER_D, FIRE_IN = '#ff9a3a', '#ffd76b', '#e0402a', '#26101a'     # (mineart's)
COAL, COAL_L, COAL_D = '#2a2630', '#5a5468', '#16131c'
CLAY = ('#857065', '#ad9584', '#5a463e', '#3e2e2a')                               # the crucible: middle, lit, shade, dark
MOLTEN = ('#ff9a3a', '#ffd76b', '#fff6c8', '#ffffff')
TONES = [STONE_DD, blend(STONE_DD, STONE_D, .5), STONE_D, blend(STONE_D, STONE, .5), STONE, blend(STONE, STONE_L, .5), STONE_L]


def _hash(x, y, s=0):
    return ((x * 73856093) ^ (y * 19349663) ^ (s * 83492791)) & 1023


def _tone(v):
    return TONES[max(0, min(len(TONES) - 1, int(round(v))))]


# ------------------------------------------------------------------------------------------- the stone
def _masonry(im, pts, cx, half, row0, course, per, light, seed, ring=False):
    """Fill pts with courses of dressed stone. A course is `course` rows high counted from row0 (going down, or up for
    the dome: course < 0); within a course the stones are cut by angle round the furnace (half(y) its half width at
    row y), `per` stones to a half turn, so they narrow towards its sides. light(x, y) gives the stone's tone, 0..6."""
    step = math.pi / per
    for x, y in pts:
        k = (y - row0) // course if course > 0 else (row0 - 1 - y) // -course
        r = (y - row0) % course if course > 0 else (-course - 1 - (row0 - 1 - y) % -course)
        hw = half(y)
        u = math.asin(max(-1, min(1, (x + .5 - cx) / hw))) if hw > 0 else 0
        u2 = math.asin(max(-1, min(1, (x + 1.5 - cx) / hw))) if hw > 0 else 0
        off = .5 * (k % 2)
        a, b = math.floor(u / step + off), math.floor(u2 / step + off)
        v = light(x, y)
        n = _hash(a, k, seed)
        if n < 200:
            v -= .8                                          # some stones darker than others
        elif n > 880:
            v += .6
        c = _tone(v)
        if r == abs(course) - 1:
            c = _tone(min(v - 2.4, 1.5))                     # the mortar under the course
        elif a != b:
            c = _tone(min(v - 2.2, 1.5))                     # the joint between two stones
        elif r == 0:
            c = _tone(v + 1)                                 # each stone's top edge, catching the light
        elif r == abs(course) - 2:
            c = _tone(v - .6)
        if r not in (0, abs(course) - 1) and a == b and _hash(x, y, seed + 5) < 22:
            c = _tone(v - 1.2)                               # chips and pits
        im.put(x, y, c)


def _light_cyl(x, y):
    """Body: lit from the upper left and the front, a cylinder."""
    nx = (x + .5 - CX) / ((BODY[1] - BODY[0] + 1) / 2)
    nz = math.sqrt(max(0, 1 - nx * nx))
    return 1.7 + 3.6 * max(0, -.55 * nx + .7 * nz) - .7 * (y - BODY[2]) / (BODY[3] - BODY[2])   # (grimier lower down)


def _dome_half(y):
    t = (BASE - (y + .5)) / DOME_RY
    return ((BODY[1] - BODY[0] + 1) / 2) * math.sqrt(max(0, 1 - t * t))


def _light_dome(x, y):
    rx = (BODY[1] - BODY[0] + 1) / 2
    nx, ny = (x + .5 - CX) / rx, (y + .5 - BASE) / DOME_RY
    nz = math.sqrt(max(0, 1 - nx * nx - ny * ny))
    return 1.4 + 4.4 * max(0, -.5 * nx - .55 * ny + .62 * nz)


def body_and_dome():
    """The furnace's stone: its dome, its body. Returns the image and the set of its pixels."""
    im = Img(W, H)
    x0, x1, y0, y1 = BODY
    rx = (x1 - x0 + 1) / 2
    dome = {(x, y) for x, y in ell(CX, BASE, rx, DOME_RY) if y < BASE}
    body = rect(x0, y0, x1, y1 - 1)
    _masonry(im, dome, CX, _dome_half, BASE, -5, 9, _light_dome, 31)
    _masonry(im, body, CX, lambda y: rx, BASE, 7, 10, _light_cyl, 17)
    top = min(y for _, y in dome)
    for x, y in dome:                                        # the capstone on the very top
        if y <= top + 1:
            im.put(x, y, STONE_L if x < CX + 2 else STONE)
    return im, dome | body


def chimney():
    """The stack at the back right: smaller stones in courses of 3, lit on the left; a cap slab, the flue."""
    im = Img(W, H)
    x0, x1, y0, y1 = 75, 88, 16, 40
    for x in range(x0, x1 + 1):
        for y in range(y0, y1 + 1):
            k = (y - y0) // 3
            r = (y - y0) % 3
            v = 5.2 if x == x0 else 4 if x < x0 + 4 else 3 if x < x1 - 2 else 1.6
            bx = (x - x0 + (k % 2) * 3) % 6
            c = _tone(v)
            if r == 2:
                c = _tone(min(v - 2.4, 1.2))
            elif bx == 0 and x0 < x < x1:
                c = _tone(min(v - 2.2, 1.2))
            elif r == 0:
                c = _tone(v + .8)
            im.put(x, y, c)
    for x in range(x0 - 2, x1 + 3):                          # the cap: a slab overhanging, lit on top
        for y in range(y0 - 4, y0):
            v = 5.5 if y == y0 - 4 else 4 if x < x1 else 2
            if y == y0 - 1:
                v = 1
            if x == x0 - 2:
                v += 1
            if x == x1 + 2:
                v -= 2
            im.put(x, y, _tone(v))
    for x in range(x0 + 1, x1):                              # the flue's dark mouth, seen from just below
        im.put(x, y0 - 4, COAL if x0 + 1 < x < x1 - 1 else STONE_D)
    return im, (x0, x1, y0)


def band(im, solid):
    """The iron hoop round the foot of the dome, riveted."""
    x0, x1 = BODY[0], BODY[1]
    rx = (x1 - x0 + 1) / 2
    for x in range(x0, x1 + 1):
        nx = (x + .5 - CX) / rx
        lit = nx < -.2
        for y, c in ((BASE - 2, STEEL_L if lit else STEEL), (BASE - 1, STEEL), (BASE, STEEL_D), (BASE + 1, '#232736')):
            if (x, y) in solid:
                im.put(x, y, c)
        u = math.asin(max(-1, min(1, nx)))
        if int((u + 10) / (math.pi / 12) * 2) % 2 == 0 and int((u + 10) / (math.pi / 12) * 2) != int((math.asin(max(-1, min(1, (x - .5 - CX) / rx))) + 10) / (math.pi / 12) * 2):
            im.put(x, BASE - 1, '#c8d0e0' if lit else STEEL_L)   # a rivet


# ------------------------------------------------------------------------------------------- the mouth
def mouth_sets():
    mx, my, r = MOUTH
    hole = {(x, y) for x, y in ell(mx, my, r, r) if y < my} | rect(mx - r, my, mx + r - 1, BODY[3] - 1)
    ring = {(x, y) for x, y in ell(mx, my, r + RING, r + RING) if y < my} | rect(mx - r - RING, my, mx + r + RING - 1, BODY[3] - 1)
    return hole, ring - hole


def arch(im):
    """The wedge stones round the mouth, a keystone standing proud at the top, and dressed jambs under them, long and
    short blocks in turn. Smoother, paler stone than the wall's, a mortar line all round it."""
    mx, my, r = MOUTH
    hole, ring = mouth_sets()
    n = 9                                                    # wedges over the half circle (the middle one the keystone)
    seg = math.pi / n

    key = rect(mx - 3, my - r - RING - 2, mx + 2, my - r - 1)
    for x, y in ring | key:
        dx, dy = x + .5 - mx, y + .5 - my
        d = math.hypot(dx, dy)
        v = 4.8 - (dx / (r + RING)) * 1.8
        if (x, y) in key:
            c = _tone(v + .6)
            if x == mx - 3 or y == my - r - RING - 2:
                c = _tone(6)
            elif x == mx + 2:
                c = _tone(2.6)
            elif y == my - r - 1:
                c = _tone(3)
            im.put(x, y, c)
            continue
        if y < my:
            c = _tone(v)
            if d >= r + RING - 1:
                c = _tone(1.2)                               # the mortar round its back
            elif d < r + 1.3:
                c = _tone(v - .8)                            # the soffit's edge, turned away from the light
            elif d >= r + RING - 2:
                c = _tone(v + .8)
            im.put(x, y, c)
        else:
            k = (y - my) // 5
            rr = (y - my) % 5
            left = x < mx
            inner = (mx - r - 1) if left else (mx + r)
            reach = RING if k % 2 == 0 else RING - 2
            if abs(x - inner) >= reach:
                continue                                     # (a short block leaves the wall's own stone showing)
            c = _tone(v)
            if rr == 4 or abs(x - inner) == reach - 1:
                c = _tone(1.4)
            elif rr == 0:
                c = _tone(v + 1)
            elif x == inner:
                c = _tone(v - 1 if left else v - 1.6)        # the jamb's inner face, turned to the fire
            im.put(x, y, c)
    for k in range(1, n):                                    # the joints between the wedges: radial lines
        a = k * seg
        if k in (n // 2, n // 2 + 1):
            continue                                         # (the keystone's own, drawn below)
        for t in range(r * 4, (r + RING - 1) * 4):
            x, y = mx + math.cos(a) * t / 4 - .5, my - math.sin(a) * t / 4 - .5
            if (round(x), round(y)) in ring:
                im.put(round(x), round(y), _tone(1.6))
    for x in (mx - 4, mx + 3):                               # the keystone's joints
        for y in range(my - r - RING - 1, my - r):
            im.put(x, y, _tone(1.2))
    return hole


def soot(im, solid):
    """Black soot licked up the stones over the mouth."""
    mx, my, r = MOUTH
    for x, y in solid:
        dx = x + .5 - mx
        top = my - r - RING
        if top - 16 <= y < top + 2:
            h = (top + 2 - y) / 18
            w = 9 * (1 - h) + 2 + 2 * math.sin(y * .9 + x * .2)
            if abs(dx) < w and _hash(x, y, 77) > 300 + h * 600:
                im.put(x, y, blend(im.get(x, y), COAL, .45))


def plinth(im):
    """The footing: a course of long slabs wider than the body, its top a ledge, a runner cut in it to the right."""
    x0, x1, y0, y1 = 12, 100, BODY[3], 100
    for x in range(x0, x1 + 1):
        for y in range(y0, y1 + 1):
            bx = (x - x0 + 7) % 22
            v = 4.4 - (x - x0) / (x1 - x0) * 2.2
            c = _tone(v)
            if y == y0:
                c = _tone(v + 1.6)                           # the ledge's lit top
            elif y == y0 + 1:
                c = _tone(v + .6)
            elif y == y1:
                c = _tone(min(v - 2.4, 1))
            elif bx == 0:
                c = _tone(min(v - 2.4, 1.3))
            elif _hash(x, y, 9) < 30:
                c = _tone(v - 1.2)
            if x == x0:
                c = _tone(v + 1)
            elif x == x1:
                c = _tone(1)
            im.put(x, y, c)
    return rect(x0, y0, x1, y1)


RUNNER = [(x, BODY[3] + 1) for x in range(69, 93)] + [(93, BODY[3] + 2), (94, BODY[3] + 2), (95, BODY[3] + 2)]   # the groove in the ledge, from the mouth to the mould's spout


def runner(im, hot):
    for i, (x, y) in enumerate(RUNNER):
        if hot:
            im.put(x, y, MOLTEN[3] if i < 6 else MOLTEN[2] if i % 5 else MOLTEN[1])
            im.put(x, y - 1, MOLTEN[1] if i % 3 else MOLTEN[0])
        else:
            im.put(x, y, COAL)
            im.put(x, y - 1, STONE_DD)


# ------------------------------------------------------------------------------------------- the iron door
def door(im):
    """Hung open on the mouth's right: seen nearly edge on, a tall narrow plate with straps and a ring handle."""
    mx, my, r = MOUTH
    x0 = mx + r + RING + 1
    plate = poly([(x0, my - 13), (x0 + 6, my - 16), (x0 + 6, BODY[3] - 4), (x0, BODY[3] - 1)])
    shade(im, plate, STEEL, STEEL_L, STEEL_D)
    for x, y in plate:
        if x == x0 + 5 or x == x0 + 6:
            im.put(x, y, STEEL_D)
    for yy in (my - 8, BODY[3] - 9):                         # the straps and their hinges on the stone
        for x in range(x0 - 2, x0 + 7):
            if (x, yy) in plate or x < x0:
                im.put(x, yy, '#3a3f50')
                im.put(x, yy + 1, STEEL_L if x < x0 + 2 else STEEL)
    for x, y in ((x0 + 3, my + 2), (x0 + 4, my + 1), (x0 + 4, my + 3), (x0 + 5, my + 2)):
        im.put(x, y, STEEL_L)                                # the ring
    return plate


# ------------------------------------------------------------------------------------------- inside the mouth
def _coal_bed(hole, state, frame, front):
    """The coals: lumps heaped across the mouth's floor, higher at the sides. front: only the lumps before the crucible."""
    mx, my, r = MOUTH
    floor_y = BODY[3] - 1
    burn = state != 'cold'
    hot = state == 'hot'
    im = Img(W, H)
    rnd = lcg(5)
    lumps = []
    for i in range(22):
        lx = mx - r + .5 + next(rnd) * (2 * r - 1)
        side = abs(lx - mx) > 6
        ly = floor_y - .5 - next(rnd) * (4.5 if side else 2) - (2 if side else 0)
        lumps.append((lx, ly, 1.8 + next(rnd) * 1.3, i))
    lumps.sort(key=lambda p: p[1])
    for lx, ly, lr, i in lumps:
        if front and ly < floor_y - 2.6:
            continue
        lump = {(x, y) for x, y in ell(lx, ly, lr, lr * .8) if (x, y) in hole}
        if not burn:
            shade(im, lump, COAL, COAL_L, COAL_D)
            for x, y in lump:
                if _hash(x, y, i) < 70:
                    im.put(x, y, '#8a8494')                  # grey ash
        else:
            g = (i * 7 + frame * 3) % 5
            core = EMBER_L if hot or g == 0 else EMBER
            shade(im, lump, EMBER_D if g < 3 else '#b0301e', core, '#5a1414')
            for x, y in lump:
                if _hash(x, y, i + frame * 11) < (190 if not hot else 80):
                    im.put(x, y, COAL)                       # the black of the coal not yet alight
                elif hot and _hash(x, y, i + 3) < 200:
                    im.put(x, y, MOLTEN[2])
    return im


def _fire(hole, frame, hot):
    """The flames as a field of heat: tongues rising from the coals, each tapering and swaying, merged where they
    meet; coloured by heat, white at the heart to deep red at the edge. In the hot frame they burst out of the mouth."""
    mx, my, r = MOUTH
    root = BODY[3] - 3
    ph = (0, 0, 2.1, 4.2)[frame % 4] if not hot else 1.3
    xs = (-11.5, -8.5, -5, -1.5, 2, 5.5, 9, 12)
    tongues = []
    for i, dx in enumerate(xs):
        h = 17 + 4 * math.sin(i * 1.9 + ph) + 3 * math.sin(i * .7 + ph * 1.7)
        if 2 <= i <= 5:
            h += 10                                          # (the ones behind the crucible, to show over it)
        if hot:
            h = h * 1.2 + 9
        sway = 2.2 * math.sin(i * 2.3 + ph * 1.3)
        tongues.append((mx + dx, h, 2.8 + (i % 2) * .8 + (1 if hot else 0), sway))
    im = Img(W, H)
    for y in range(H):
        for x in range(W):
            if (x, y) not in hole and not (hot and y < my - r + 3 and abs(x + .5 - mx) < r - 3):
                continue                                     # (hot: they lick out over the arch, up the front)
            heat = 0
            for fx, h, w, sway in tongues:
                t = (root - (y + .5)) / h
                if not 0 <= t < 1:
                    continue
                half = w * (1 - t) ** .75 * (1 + .35 * math.sin(math.pi * min(1, t * 1.6)))
                cx = fx + sway * t * t * 2
                k = 1 - abs(x + .5 - cx) / half if half > 0 else 0
                if k > 0:
                    heat = max(heat, k * (1 - .75 * t) + .15 * (1 - t))
            if heat <= 0:
                continue
            c = FIRE['W'] if heat > .78 else FIRE['y'] if heat > .56 else FIRE['n'] if heat > .34 else FIRE['r'] if heat > .14 else FIRE['R']
            im.put(x, y, c)
    return im


def inside(im, hole, state, frame):
    """The back of the oven, the coals, the crucible sitting in them, and the fire."""
    mx, my, r = MOUTH
    burn = state != 'cold'
    hot = state == 'hot'
    floor_y = BODY[3] - 1
    for x, y in hole:                                        # the back wall: firebrick, dark, reddening down to the coals
        t = max(0, (y - (my - r)) / (floor_y - (my - r)))
        if not burn:
            c = blend('#14101a', '#2a2026', t)
        else:
            c = blend(FIRE_IN, '#8a2a1a' if not hot else '#d8501e', t ** 1.3)
        if (y - my) % 4 == 3 or (x + ((y - my) // 4) * 3) % 8 == 0:
            c = blend(c, '#0a060c', .45 if not burn else .3)
        im.put(x, y, c)
    for x, y in hole:                                        # the soffit's shadow at the top of the opening
        if (x, y - 1) not in hole or (x, y - 2) not in hole and y < my:
            im.put(x, y, '#0e0a12')
    im.paste(_coal_bed(hole, state, frame, False))
    if burn:
        fire = _fire(hole, frame, hot)
        im.paste(fire)
    # the crucible: a squat graphite pot, round bellied, with a lip and a pouring spout at its right
    cy0, cy1 = my - 1, floor_y - 2
    pot = Img(W, H)
    belly = ell(mx, cy1 - 6, 6.6, 7) | poly([(mx - 5.8, cy0 + 2), (mx + 5.8, cy0 + 2), (mx + 6.6, cy1 - 6), (mx - 6.6, cy1 - 6)])
    belly = {(x, y) for x, y in belly if y <= cy1}
    lip = rect(mx - 7, cy0, mx + 6, cy0 + 1) | {(mx + 7, cy0), (mx + 8, cy0 - 1)}
    if hot:
        pal_ = ('#f07a2a', '#ffc860', '#c8481c', '#8a2a18')
    elif burn:
        pal_ = ('#6a5058', '#8a6a70', '#4a3a42', '#2e2228')
    else:
        pal_ = ('#5e5660', '#7e7682', '#3e3842', '#2a2630')
    for x, y in belly:                                       # round: lit at the left, dark at the right, by its curve
        u = (x + .5 - mx) / 6.6
        v = (y - cy0) / (cy1 - cy0)
        c = pal_[1] if u < -.55 else pal_[0] if u < .35 else pal_[2] if u < .75 else pal_[3]
        if burn and not hot and v > .55:                     # its foot glowing red from the coals
            c = blend(c, '#e0402a', (v - .55) * 1.6)
        if hot and u < -.2 and v < .7:
            c = pal_[1]
        pot.put(x, y, c)
    for x, y in lip:
        pot.put(x, y, pal_[1] if y == cy0 - 1 or (y == cy0 and x < mx + 4) else pal_[0])
    for x in range(mx - 6, mx + 6):                          # the metal in it, its surface just showing over the lip
        if hot:
            c = MOLTEN[3] if abs(x + .5 - mx) < 4 else MOLTEN[2]
        elif burn:
            c = MOLTEN[1] if abs(x + .5 - mx) < 3 else MOLTEN[0]
        else:
            c = '#6a6474' if x != mx - 4 else '#8d8796'
        pot.put(x, cy0 - 1, c)
    pot.put(mx - 4, cy0 + 3, pal_[1] if not hot else MOLTEN[3])   # a glint on its shoulder
    pot.put(mx - 5, cy0 + 4, pal_[1] if not hot else MOLTEN[2])
    outline(pot)
    im.paste(pot)
    if burn:                                                 # the flames at its sides, in front of it
        for y in range(H):
            for x in range(W):
                if fire.p[y][x][3] and (abs(x + .5 - mx) > 7.8 or y > cy1 - 3):
                    im.put(x, y, fire.p[y][x])
    im.paste(_coal_bed(hole, state, frame, True))
    if hot:                                                  # it brims over: metal running down from the spout
        for y in range(cy0 - 1, cy1 - 2):
            im.put(mx + 8 + (1 if y > cy0 + 3 else 0), y + 1, MOLTEN[2] if y < cy0 + 5 else MOLTEN[1])


# ------------------------------------------------------------------------------------------- at its foot
def coal_heap(im):
    """A heap of coal on the left, as the map's stand has, a shovel stuck in it and its handle leant on the furnace."""
    sh = Img(W, H)
    for y in range(66, 90):                                  # the handle: two pixels wide, lit on its left
        x = round(25.4 - (y - 66) * .42)
        sh.put(x, y, WOOD_L)
        sh.put(x + 1, y, WOOD if y % 5 else WOOD_D)
    paint(sh, rect(23, 64, 28, 65), WOOD)                    # its grip, a crosspiece
    paint(sh, rect(23, 64, 27, 64), WOOD_L)
    paint(sh, rect(24, 66, 26, 66), WOOD_D)
    paint(sh, rect(14, 89, 17, 90), STEEL_D)                 # the socket, and the blade going into the coal
    blade = poly([(11.5, 90.5), (19.5, 90.5), (19.5, 96), (15.5, 98.5), (11.5, 96)])
    shade(sh, blade, STEEL, STEEL_L, STEEL_D)
    outline(sh)
    im.paste(sh)
    heap = Img(W, H)
    mound = {(x, y) for x in range(0, 32) for y in range(80, 102)
             if y >= 101.5 - 15.5 * math.exp(-((x + .5 - 11) / 10.5) ** 2)}
    paint(heap, mound, COAL_D)
    rnd = lcg(12)
    lumps = []
    for i in range(44):
        x = next(rnd) * 31
        top = 101.5 - 15.5 * math.exp(-((x - 11) / 10.5) ** 2)
        y = top + 1 + next(rnd) * (101 - top - 1)
        lumps.append((x, y, 2 + next(rnd) * 1.4, i))
    lumps.sort(key=lambda p: p[1])
    for x0, y0, rr, i in lumps:
        lump = {(x, y) for x, y in ell(x0, y0, rr, rr * .8) if 0 <= x < W and y <= 101}
        for x, y in lump:                                    # each lump: black, its top left edge catching the light
            up, left = (x, y - 1) not in lump, (x - 1, y) not in lump
            down, right = (x, y + 1) not in lump, (x + 1, y) not in lump
            heap.put(x, y, COAL_L if up and not right else COAL_D if down or right else COAL)
        gx, gy = round(x0 - rr * .4), round(y0 - rr * .35)
        if (gx, gy) in lump and i % 3 == 0:
            heap.put(gx, gy, '#8a84a0')                      # a glint
    outline(heap)
    im.paste(heap)


def mould(im, state):
    """An iron ingot mould on a flat stone at the right, in front of the ledge and a little lower, two hollows in its
    top; the runner from the mouth spills into the first. In the hot frame they are filling with glowing metal."""
    st = Img(W, H)
    slab = rect(89, 100, 119, 102)
    shade(st, slab, STONE, STONE_L, STONE_D)
    outline(st)
    im.paste(st)
    m = Img(W, H)
    x0, x1, t0 = 92, 116, 92
    for x, y in rect(x0, t0, x1, t0 + 4):                    # its top
        m.put(x, y, STEEL_L if y == t0 or x == x0 else STEEL)
    for x, y in rect(x0, t0 + 5, x1, t0 + 7):                # its front
        m.put(x, y, STEEL_D if y == t0 + 7 or x == x1 else STEEL)
    m.put(x0, t0 + 5, '#c8d0e0')
    for hx0 in (x0 + 3, x0 + 13):                            # the two hollows, ingot-shaped: wider at their top
        for y in range(t0 + 1, t0 + 4):
            inset = y - t0 - 1
            for x in range(hx0 + (inset + 1) // 2, hx0 + 9 - (inset + 1) // 2):
                if state == 'hot':
                    c = MOLTEN[3] if y == t0 + 2 and hx0 == x0 + 3 else MOLTEN[2] if y < t0 + 3 else MOLTEN[1]
                else:
                    c = '#232736' if y == t0 + 1 else STEEL_D if y == t0 + 2 else STEEL
                m.put(x, y, c)
    for x in (x0 - 2, x0 - 1, x1 + 1, x1 + 2):               # its handles, iron lugs at the ends
        m.put(x, t0 + 5, STEEL if x < x0 else STEEL_D)
        m.put(x, t0 + 6, STEEL_D)
    outline(m)
    im.paste(m)


# ------------------------------------------------------------------------------------------- light, smoke, sparks
def warm(im, keep, strength, reach):
    """The fire's light on the stone round the mouth (not on the outline, nor the inside of the mouth)."""
    mx, my, r = MOUTH
    e = col(EMBER)
    for y in range(H):
        for x in range(W):
            p = im.p[y][x]
            if not p[3] or p[:3] == col(D)[:3] or (x, y) in keep:
                continue
            d = math.hypot((x + .5 - mx) / 1.15, y + .5 - (my + 8))
            if d >= reach:
                continue
            k = strength * (1 - d / reach) ** 1.4
            if (x + y) % 2 and d > reach * .75:
                k *= .5
            im.p[y][x] = (int(p[0] + (e[0] - p[0]) * k), int(p[1] + (e[1] - p[1]) * k), int(p[2] + (e[2] - p[2]) * k), 255)


def smoke(im, top, frame, hot):
    """Puffs out of the flue, rising and drifting right, growing and thinning; moved on a third of a puff each frame."""
    fx0, fx1, fy = top
    x, y = (fx0 + fx1) / 2, fy - 4
    shift = ((frame - 1) % 3) / 3 if not hot else .5
    for i in range(3):
        t = i + shift
        px_, py_ = x + .5 + t * 3.8, y - 1.6 - t * 4.4
        rr = (1.9 + t * .55) * (1.15 if hot else 1)
        a = int(230 - t * 55)
        for qx, qy in ell(px_, py_, rr, rr * .82):
            if 0 <= qx < W and 0 <= qy < H and not im.p[qy][qx][3]:
                lit = (qx + .5 - px_) * .8 + (qy + .5 - py_) < -rr * .2
                c = col('#dcd8e4' if lit else '#aaa4b6') if not hot else col('#aea6b2' if lit else '#7c7486')
                im.p[qy][qx] = (c[0], c[1], c[2], a)


def sparks(im, hot, frame):
    rnd = lcg(90 + frame)
    mx, my, r = MOUTH
    n = 14 if hot else 3
    for _ in range(n):
        if hot and next(rnd) < .5:                          # out of the chimney
            x, y = 80 + next(rnd) * 10, next(rnd) * 9
        else:                                                # out of the mouth
            x, y = mx - 14 + next(rnd) * 28, my - r - RING - 4 - next(rnd) * (14 if hot else 6)
        x, y = int(x), int(y)
        if 0 <= x < W and 0 <= y < H and not im.p[y][x][3]:
            im.put(x, y, FIRE['y'] if next(rnd) < .5 else FIRE['n'])
            if hot and next(rnd) < .5 and y + 1 < H and not im.p[y + 1][x][3]:
                im.put(x, y + 1, FIRE['r'])


# ------------------------------------------------------------------------------------------- the whole
def furnace(state='cold', frame=0):
    """state: 'cold', 'burn' (frame 1..3) or 'hot'."""
    burn = state != 'cold'
    hot = state == 'hot'
    stack, flue = chimney()
    outline(stack)
    im, solid = body_and_dome()
    band(im, solid)
    soot(im, solid)
    hole = arch(im)
    pl = plinth(im)
    runner(im, False)
    outline(im)
    full = Img(W, H)
    full.paste(stack)
    full.paste(im)
    if burn:                                                 # the flue glows
        for x in range(flue[0] + 3, flue[1] - 2):
            full.put(x, flue[2] - 4, '#4a1a16' if not hot else '#8a2a1a')
    inside(full, hole, state, frame)
    dr = Img(W, H)
    door(dr)
    outline(dr)
    full.paste(dr)
    coal_heap(full)
    mould(full, state)
    if burn:
        warm(full, hole, .62 if hot else .34 + .04 * (frame % 3), 52 if hot else 36 + 2 * (frame % 3))
    if hot:
        runner(full, True)
        for x in range(MOUTH[0] + 8, MOUTH[0] + 14):         # metal spilling over the hearth's lip into the runner
            full.put(x, BODY[3] - 1, MOLTEN[2])
    if burn:
        smoke(full, flue, frame, hot)
        sparks(full, hot, frame)
    return full


def wall():
    """The Smelter window's wall, a 32 x 32 tile: soot-dark bricks in courses of 8 (16 long, every other course moved
    on by half a brick), each its own shade, lit along its top edge and shaded along its foot, in dark mortar."""
    im = Img(32, 32)
    mortar = '#1b1412'
    tones = ['#3c2520', '#44291f', '#4a2e24', '#40271f', '#4e3127', '#3a231d']
    for y in range(32):
        for x in range(32):
            im.put(x, y, mortar)
    for row in range(4):
        y0 = row * 8
        off = 8 if row % 2 else 0
        for b in range(3):
            x0 = b * 16 - off
            tone = tones[(row * 3 + b * 5 + (row * b)) % len(tones)]
            for y in range(y0, y0 + 7):
                for x in range(x0, x0 + 15):
                    xx = x % 32
                    v = _hash(xx, y, row * 7 + b) / 1023
                    c = tone
                    if y == y0:
                        c = blend(tone, '#7a4a36', .45)                 # the top edge, catching the fire's light
                    elif y == y0 + 6:
                        c = blend(tone, '#120c0a', .45)                 # its foot
                    elif v > .9:
                        c = blend(tone, '#120c0a', .3)                  # soot, pits
                    elif v < .06:
                        c = blend(tone, '#7a4a36', .2)
                    im.put(xx, y, c)
    return im


def plate():
    """The Smelter window's iron plate, 18 x 18, cut in nine (6 a side) for a CSS border-image: a dark outline with its
    corners notched, a lit top and left edge, a shaded foot and right, a rivet in each corner, flat iron between."""
    im = Img(18, 18)
    line, lit, mid, shade, deep = '#1a1214', '#7a7276', '#463f43', '#2e282b', '#221d20'
    for y in range(18):
        for x in range(18):
            edge = x in (0, 17) or y in (0, 17)
            corner = (x in (0, 17)) and (y in (0, 17))
            if corner:
                continue                                        # notched: the corner pixel left clear
            if edge:
                im.put(x, y, line)
            elif y == 1 or x == 1:
                im.put(x, y, lit)
            elif y == 16 or x == 16:
                im.put(x, y, shade)
            elif y == 15:
                im.put(x, y, deep if x > 1 else mid)
            else:
                im.put(x, y, mid)
    for (rx, ry) in ((3, 3), (13, 3), (3, 13), (13, 13)):       # rivets: a lit pixel, its body, a shadow
        im.put(rx, ry, '#a29aa0')
        im.put(rx + 1, ry, '#6a6266')
        im.put(rx, ry + 1, '#6a6266')
        im.put(rx + 1, ry + 1, line)
    return im


def pictures():
    """By file name in assets/mine/."""
    out = {'furnace-0.png': furnace('cold'), 'smelter-wall.png': wall(), 'smelter-plate.png': plate()}
    for f in (1, 2, 3):
        out[f'furnace-{f}.png'] = furnace('burn', f)
    out['furnace-hot.png'] = furnace('hot', 2)
    return out


def build(sheet_path=None):
    made = pictures()
    root = os.path.normpath(os.path.join(HERE, '..', '..', 'assets', 'mine'))
    for name, img in made.items():
        img.save(os.path.join(root, name))
    if sheet_path:
        sheet(list(made.values()), 5, pad=6, labels=[n[:-4] for n in made]).save(sheet_path, 3)
    print(f'furnace: {len(made)} pictures')
    return made


if __name__ == '__main__':
    build(sys.argv[1] if len(sys.argv) > 1 else None)
