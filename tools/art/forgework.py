"""The Forge window's big picture: the outpost map's forge (world.py forge()) drawn large, as furnace.py draws the
Mountains' smelter.

On the right the forge itself: a tall block of dressed stone under a sloped hood and a chimney, an arched mouth of
wedge stones with the fire in it on a bed of coals, an iron bar heating in them, its end out over the hearth's lip. On
the left, as on the map, the anvil on its stump, its horn to the left, the hammer lying on its face; tongs leant
against the stump.

    forge-1..3  a flicker loop: the flames, the coals, the fire's light on the stones, a puff of smoke rising
    forge-hot   the moment something is made (or upgraded): the hammer up and coming down on the red-hot bar on the
                anvil, sparks flying, the fire roaring

All 120 x 104, clear round them, drawn in the same place so they swap. And for the window:

    forge-wall   a 32 x 32 tile: the smithy's wall of rough fieldstone, dark, in black mortar
    forge-plate  an 18 x 18 plate, cut in nine (6 a side) for a CSS border-image: blued anvil steel, a bolt a corner

    python3 tools/art/forgework.py [sheet.png]     writes assets/forge/<name>.png
"""
import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)

from px import D, FIRE, Img, blend, col, lcg, sheet  # noqa: E402
from world import (STEEL, STEEL_D, STEEL_L, STONE, STONE_D, STONE_DD, STONE_L, WOOD, WOOD_D, WOOD_DD, WOOD_L,  # noqa: E402
                   ell, outline, paint, poly, rect, shade)

W, H = 120, 104
BODY = (58, 112, 42, 92)                      # the forge's block: x0, x1, top, the hearth's level
HOOD = 32                                     # the hood's top (it slopes from the block's top up to here)
STACK = (77, 93, 19)                          # the chimney: x0, x1, its top (under the cap)
MOUTH = (85, 72, 12)                          # the arch's middle, its springing line, the opening's radius
RING = 5                                      # the wedge stones' depth
FLOOR = 101                                   # where everything stands
EMBER, EMBER_L, EMBER_D, FIRE_IN = '#ff9a3a', '#ffd76b', '#e0402a', '#26101a'
COAL, COAL_L, COAL_D = '#2a2630', '#5a5468', '#16131c'
TONES = [STONE_DD, blend(STONE_DD, STONE_D, .5), STONE_D, blend(STONE_D, STONE, .5), STONE, blend(STONE, STONE_L, .5), STONE_L]
FACE_HI = '#d6deee'                           # the anvil's face, polished (the map's)
HOT_BAR = ('#a82a1e', '#e8521c', '#ff9a3a', '#ffd76b', '#fff6c8')


def _hash(x, y, s=0):
    return ((x * 73856093) ^ (y * 19349663) ^ (s * 83492791)) & 1023


def _tone(v):
    return TONES[max(0, min(len(TONES) - 1, int(round(v))))]


# ------------------------------------------------------------------------------------------- the stone
def _block(im, pts, x0, x1, y0, course, lengths, light, seed):
    """Dressed stone in courses `course` rows high from y0, blocks of the given lengths in turn (each course moved on),
    lit by light(x, y) (a tone 0..6), each block a little lighter or darker than the next; joints, lit top edges."""
    for x, y in pts:
        k = (y - y0) // course
        r = (y - y0) % course
        off = (k * 7) % 13
        pos, i, b = x - x0 + off, 0, 0
        while pos >= lengths[i % len(lengths)]:
            pos -= lengths[i % len(lengths)]
            i += 1
        b = i
        v = light(x, y)
        n = _hash(b, k, seed)
        if n < 230:
            v -= .7
        elif n > 860:
            v += .6
        c = _tone(v)
        if r == course - 1:
            c = _tone(min(v - 2.4, 1.4))                     # the mortar under the course
        elif pos == 0 and x > x0:
            c = _tone(min(v - 2.2, 1.4))                     # the joint between two blocks
        elif r == 0:
            c = _tone(v + 1)                                 # the block's top edge, catching the light
        elif pos == 1 and x > x0 + 1:
            c = _tone(v + .5)
        elif r == course - 2:
            c = _tone(v - .5)
        if 0 < r < course - 1 and pos > 0 and _hash(x, y, seed + 5) < 20:
            c = _tone(v - 1.2)                               # chips and pits
        im.put(x, y, c)


def _light_body(x, y):
    x0, x1, y0, y1 = BODY
    t = (x - x0) / (x1 - x0)
    return 4.6 - 2.6 * t - .6 * (y - y0) / (y1 - y0)


def stack():
    """The chimney: smaller stones, lit on the left, a cap slab overhanging, the flue's mouth dark."""
    im = Img(W, H)
    x0, x1, top = STACK
    pts = rect(x0, top, x1, HOOD + 2)
    _block(im, pts, x0, x1, top, 4, (7, 5, 6), lambda x, y: 4.8 if x == x0 else 4 if x < x0 + 4 else 3 if x < x1 - 3 else 1.8, 41)
    for x in range(x0 - 2, x1 + 3):                          # the cap
        for y in range(top - 4, top):
            v = 5.6 if y == top - 4 else 4.2 if x < x1 - 1 else 2.2
            if y == top - 1:
                v = 1.6
            elif x == x0 - 2:
                v = 6
            im.put(x, y, _tone(v))
    flue = (x0 + 2, x1 - 2, top - 4)
    for x in range(flue[0], flue[1] + 1):                    # the flue's mouth, seen over the cap's back edge
        im.put(x, top - 5, '#1c141a')
    paint(im, rect(flue[0] - 1, top - 6, flue[1] + 1, top - 6), _tone(4))
    outline(im)
    return im, flue


def body():
    """The block and its hood: dressed stone, lit from the left; the hood sloping up to the chimney."""
    im = Img(W, H)
    x0, x1, y0, y1 = BODY
    _block(im, rect(x0, y0, x1, y1 - 1), x0, x1, y0, 6, (12, 9, 14, 10), _light_body, 17)
    hood = poly([(x0 - 1, y0 + .5), (x1 + 2, y0 + .5), (x1 - 8, HOOD), (x0 + 9, HOOD)])
    for x, y in hood:                                        # the hood: long slabs, its slope catching the light
        t = (x - x0) / (x1 - x0)
        v = 5.2 - 2.8 * t
        k = (y - HOOD) // 3
        c = _tone(v)
        if (y - HOOD) % 3 == 2:
            c = _tone(min(v - 2, 1.6))
        elif (x + k * 5) % 15 == 0:
            c = _tone(min(v - 2, 1.6))
        elif y == HOOD:
            c = _tone(v + 1)
        im.put(x, y, c)
    for x in range(x0 - 1, x1 + 3):                          # the drip edge where hood meets block: a lit lip, its shadow
        im.put(x, y0, _tone(5.5 - 3 * (x - x0) / (x1 - x0)))
        im.put(x, y0 + 1, _tone(1.2))
    return im


def mouth_sets():
    mx, my, r = MOUTH
    floor_y = BODY[3] - 1
    hole = {(x, y) for x, y in ell(mx, my, r, r) if y < my} | rect(mx - r, my, mx + r - 1, floor_y)
    ring = {(x, y) for x, y in ell(mx, my, r + RING, r + RING) if y < my} | rect(mx - r - RING, my, mx + r + RING - 1, floor_y)
    return hole, ring - hole


def arch(im):
    """The wedge stones round the mouth and a keystone; dressed jambs under them, long and short blocks in turn."""
    mx, my, r = MOUTH
    hole, ring = mouth_sets()
    n = 9
    seg = math.pi / n
    key = rect(mx - 3, my - r - RING - 2, mx + 2, my - r - 1)
    for x, y in ring | key:
        dx, dy = x + .5 - mx, y + .5 - my
        d = math.hypot(dx, dy)
        v = 4.9 - (dx / (r + RING)) * 1.6
        if (x, y) in key:
            c = _tone(v + .6)
            if x == mx - 3 or y == my - r - RING - 2:
                c = _tone(6)
            elif x == mx + 2:
                c = _tone(2.6)
            im.put(x, y, c)
            continue
        if y < my:
            c = _tone(v)
            if d >= r + RING - 1:
                c = _tone(1.2)
            elif d < r + 1.3:
                c = _tone(v - .9)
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
                continue
            c = _tone(v)
            if rr == 4 or abs(x - inner) == reach - 1:
                c = _tone(1.4)
            elif rr == 0:
                c = _tone(v + 1)
            elif x == inner:
                c = _tone(v - 1 if left else v - 1.6)
            im.put(x, y, c)
    for k in range(1, n):
        if k in (n // 2, n // 2 + 1):
            continue
        a = k * seg
        for t in range(r * 4, (r + RING - 1) * 4):
            x, y = mx + math.cos(a) * t / 4 - .5, my - math.sin(a) * t / 4 - .5
            if (round(x), round(y)) in ring:
                im.put(round(x), round(y), _tone(1.6))
    for x in (mx - 4, mx + 3):
        for y in range(my - r - RING - 1, my - r):
            im.put(x, y, _tone(1.2))
    return hole


def soot(im):
    """Black soot licked up the stones over the mouth, thinning out towards the hood."""
    mx, my, r = MOUTH
    top = my - r - RING
    for y in range(top - 18, top + 2):
        for x in range(mx - 14, mx + 14):
            if not im.get(x, y)[3]:
                continue
            h = (top + 2 - y) / 20
            w = 8 * (1 - h) + 2 + 2 * math.sin(y * .9 + x * .2)
            if abs(x + .5 - mx) < w and _hash(x, y, 77) > 300 + h * 620:
                im.put(x, y, blend(im.get(x, y), COAL, .45))


def hearth(im):
    """The hearth's lip, a slab standing out under the mouth, and the footing: long slabs wider than the block."""
    x0, x1, y0 = BODY[0], BODY[1], BODY[3]
    for x in range(x0 - 3, x1 + 4):                          # the footing
        for y in range(y0 + 3, FLOOR + 1):
            bx = (x - x0 + 5) % 19
            v = 4.2 - (x - x0) / (x1 - x0) * 2.2
            c = _tone(v)
            if y == y0 + 3:
                c = _tone(v + 1.4)
            elif y == FLOOR:
                c = _tone(min(v - 2.4, 1))
            elif bx == 0:
                c = _tone(min(v - 2.4, 1.3))
            elif _hash(x, y, 9) < 30:
                c = _tone(v - 1.2)
            if x == x0 - 3:
                c = _tone(v + 1)
            elif x == x1 + 3:
                c = _tone(1)
            im.put(x, y, c)
    mx, _, r = MOUTH
    for x in range(mx - r - RING - 3, mx + r + RING + 3):     # the lip: a thick slab under the mouth, its top lit
        for y in range(y0, y0 + 4):
            v = 5 - (x - (mx - r)) / (2 * r) * 1.8
            c = _tone(v)
            if y == y0:
                c = _tone(v + 1.2)
            elif y == y0 + 3:
                c = _tone(min(v - 2.2, 1.2))
            if x == mx - r - RING - 3:
                c = _tone(6)
            elif x == mx + r + RING + 2:
                c = _tone(1.4)
            im.put(x, y, c)


# ------------------------------------------------------------------------------------------- the fire
def _coals(hole, frame, hot):
    mx, my, r = MOUTH
    floor_y = BODY[3] - 1
    im = Img(W, H)
    rnd = lcg(7)
    lumps = []
    for i in range(20):
        lx = mx - r + .5 + next(rnd) * (2 * r - 1)
        side = abs(lx - mx) > 6
        ly = floor_y - .5 - next(rnd) * (3 if side else 1.6) - (2 if side else 0)
        lumps.append((lx, ly, 1.8 + next(rnd) * 1.2, i))
    lumps.sort(key=lambda p: p[1])
    for lx, ly, lr, i in lumps:
        lump = {(x, y) for x, y in ell(lx, ly, lr, lr * .8) if (x, y) in hole}
        g = (i * 7 + frame * 3) % 5
        core = EMBER_L if hot or g == 0 else EMBER
        shade(im, lump, EMBER_D if g < 3 else '#b0301e', core, '#5a1414')
        for x, y in lump:
            if _hash(x, y, i + frame * 11) < (200 if not hot else 90):
                im.put(x, y, COAL)
            elif hot and _hash(x, y, i + 3) < 200:
                im.put(x, y, FIRE['W'])
    return im


def _fire(hole, frame, hot):
    """Tongues of flame rising from the coals, swaying, merged where they meet, white at the heart to deep red."""
    mx, my, r = MOUTH
    root = BODY[3] - 3
    ph = (0, 0, 2.1, 4.2)[frame % 4] if not hot else 1.3
    xs = (-9, -5.5, -2, 1.5, 5, 8.5)
    tongues = []
    for i, dx in enumerate(xs):
        h = 9 + 3 * math.sin(i * 1.9 + ph) + 2.5 * math.sin(i * .7 + ph * 1.7)
        if 1 <= i <= 4:
            h += 4
        if hot:
            h = h * 1.3 + 7
        sway = 2 * math.sin(i * 2.3 + ph * 1.3)
        tongues.append((mx + dx, h, 2.6 + (i % 2) * .7 + (1 if hot else 0), sway))
    im = Img(W, H)
    for y in range(H):
        for x in range(W):
            if (x, y) not in hole:
                continue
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
            c = FIRE['W'] if heat > .8 else FIRE['y'] if heat > .58 else FIRE['n'] if heat > .36 else FIRE['r'] if heat > .15 else FIRE['R']
            im.put(x, y, c)
    return im


def inside(im, hole, frame, hot):
    """The back of the forge (firebrick reddening down to the coals), the coals, the fire; the bar heating in them."""
    mx, my, r = MOUTH
    floor_y = BODY[3] - 1
    for x, y in hole:
        t = max(0, (y - (my - r)) / (floor_y - (my - r)))
        c = blend(FIRE_IN, '#8a2a1a' if not hot else '#d8501e', t ** 1.3)
        if (y - my) % 4 == 3 or (x + ((y - my) // 4) * 3) % 8 == 0:
            c = blend(c, '#0a060c', .3)
        im.put(x, y, c)
    for x, y in hole:                                        # the soffit's shadow
        if (x, y - 1) not in hole or ((x, y - 2) not in hole and y < my):
            im.put(x, y, '#0e0a12')
    im.paste(_fire(hole, frame, hot))
    im.paste(_coals(hole, frame, hot))
    if not hot:                                              # the bar: in the coals at its tip, out over the lip to the right
        y = floor_y - 3
        for x in range(mx - 4, mx + r + RING + 7):
            if x < mx + 2:
                c = HOT_BAR[3] if x < mx - 1 else HOT_BAR[2]
                c2 = HOT_BAR[2] if x < mx - 1 else HOT_BAR[1]
            elif x < mx + 7:
                c, c2 = HOT_BAR[1] if x < mx + 4 else HOT_BAR[0], '#5a1414'
            else:
                c, c2 = STEEL_L, STEEL_D
            im.put(x, y, c)
            im.put(x, y + 1, c2)
        end = mx + r + RING + 7
        for (x, y2, c) in ((end, y - 1, STEEL_D), (end, y, STEEL), (end, y + 1, STEEL_D), (end + 1, y, D), (end + 1, y + 1, D),
                           (end, y + 2, D), (end - 1, y + 2, D), (end + 1, y - 1, D), (end, y - 2, D)):
            im.put(x, y2, c)
        for x in range(mx + r + 1, end):
            im.put(x, y - 1, D)
            im.put(x, y + 2, D)


def warm(im, keep, strength, reach):
    """The fire's light on the stone round the mouth (not on the outline, nor inside the mouth)."""
    mx, my, r = MOUTH
    e = col(EMBER)
    for y in range(H):
        for x in range(W):
            p = im.p[y][x]
            if not p[3] or p[:3] == col(D)[:3] or (x, y) in keep:
                continue
            d = math.hypot((x + .5 - mx) / 1.2, y + .5 - (my + 10))
            if d >= reach:
                continue
            k = strength * (1 - d / reach) ** 1.4
            if (x + y) % 2 and d > reach * .7:
                k *= .5
            im.p[y][x] = (int(p[0] + (e[0] - p[0]) * k), int(p[1] + (e[1] - p[1]) * k), int(p[2] + (e[2] - p[2]) * k), 255)


def smoke(im, flue, frame, hot):
    """Puffs out of the flue, rising and drifting left, moved on a third of a puff each frame. Hard pixels."""
    fx0, fx1, fy = flue
    x, y = (fx0 + fx1) / 2, fy - 3
    shift = ((frame - 1) % 3) / 3 if not hot else .5
    for i in range(3):
        t = i + shift
        px_, py_ = x - t * 3.6, y - 1.8 - t * 4.2
        rr = (2.2 + t * .7) * (1.15 if hot else 1)
        pts = ell(px_, py_, rr, rr * .82)
        for qx, qy in pts:
            if 0 <= qx < W and 0 <= qy < H and not im.p[qy][qx][3]:
                if t > 2.2 and (qx + qy) % 2:
                    continue                                 # thinning out at the top: every other pixel
                lit = (qx + .5 - px_) * .8 + (qy + .5 - py_) < -rr * .2
                im.put(qx, qy, ('#d8d4e0' if lit else '#a8a2b4') if not hot else ('#aea6b2' if lit else '#7c7486'))


# ------------------------------------------------------------------------------------------- the anvil
ANV_FACE = 50                                 # the anvil's face (its top)
STUMP = (26, 76, 15)                          # the stump's top middle, its top's level, its half width


def stump(im):
    """A thick round of oak, its bark in vertical ridges, lit on the left, its cut top showing rings, roots at its foot."""
    cx, ty, rx = STUMP
    pts = rect(cx - rx, ty, cx + rx - 1, FLOOR - 1)
    for x in (cx - rx - 1, cx - rx - 2, cx + rx, cx + rx + 1):  # the roots flaring at the foot
        for y in range(FLOOR - (3 if abs(x - cx) > rx else 2), FLOOR):
            pts.add((x, y))
    for x, y in pts:
        u = (x + .5 - cx) / (rx + 1)
        base = WOOD_L if u < -.7 else WOOD if u < .3 else WOOD_D if u < .8 else WOOD_DD
        c = base
        if (x * 3 + (y // 5)) % 5 == 0:
            c = blend(base, '#1a0e08', .35)                  # the bark's furrows
        elif _hash(x, y, 3) < 60:
            c = blend(base, '#ffe0b0', .15)
        im.put(x, y, c)
    top = ell(cx - .5, ty, rx + .2, 3.2)
    for x, y in top:                                         # the cut top: rings, pale wood, darker to its back
        d = math.hypot((x + .5 - cx + .5) / (rx + .2), (y + .5 - ty) / 3.2)
        c = '#e4b67a' if d < .35 else '#d7a56b' if d < .7 else '#c08a52'
        if .45 < d < .55 or .78 < d < .86:
            c = '#b07a46'
        if y < ty - 1 and d > .85:
            c = '#9a6a3c'
        im.put(x, y, c)
    return pts | top


def anvil(im):
    """The anvil, side on, its horn to the left: a polished face, the heel with the hardy hole at the right, a narrow
    waist, wide feet standing on the stump."""
    f = ANV_FACE
    face = rect(9, f, 46, f + 5)
    horn = poly([(-.5, f + 1.5), (9.5, f - .5), (9.5, f + 5.5), (5, f + 4.5)])
    waist = poly([(14, f + 6), (40, f + 6), (36, f + 13), (18, f + 13)])
    feet = poly([(15, f + 13), (39, f + 13), (42, f + 18), (44, f + 21), (10, f + 21), (12, f + 18)])
    for pts, kind in ((feet, 'feet'), (waist, 'waist'), (face | horn, 'face')):
        for x, y in pts:
            u = (x - 10) / 34
            c = STEEL_L if u < .05 else STEEL if u < .75 else STEEL_D
            if kind == 'face':
                if y == f:
                    c = FACE_HI if 3 < x < 44 else STEEL_L
                elif y == f + 1:
                    c = STEEL_L
                elif y >= f + 4:
                    c = STEEL_D
            elif kind == 'waist':
                c = STEEL_D if y < f + 8 else (STEEL if u < .5 else STEEL_D)
                if x <= 15 + (y - f - 6) * .6 + 1:
                    c = STEEL
            else:
                if y == f + 13 or y == f + 18:
                    c = STEEL_L if u < .6 else STEEL
                if y >= f + 20:
                    c = STEEL_D
            im.put(x, y, c)
    im.put(42, f + 2, '#1c1a26')                             # the hardy hole and the pritchel hole in the heel
    im.put(43, f + 2, '#1c1a26')
    im.put(38, f + 2, '#1c1a26')
    for x in range(1, 9):                                    # the horn's lit top
        im.put(x, round(f + 1.5 - x * .2), STEEL_L)
    return face | horn | waist | feet


def hammer_down(im):
    """The hammer lying on the anvil's face, on its side: its handle out to the left over the horn, the head at the heel."""
    f = ANV_FACE
    for x in range(10, 31):                                  # the handle
        im.put(x, f - 2, WOOD_L if x < 26 else WOOD)
        im.put(x, f - 1, WOOD_D)
    head = rect(30, f - 4, 39, f - 1)
    shade(im, head, STEEL, STEEL_L, STEEL_D)
    paint(im, rect(31, f - 4, 38, f - 4), STEEL_L)
    paint(im, rect(39, f - 4, 39, f - 1), FACE_HI)          # its striking face, polished
    paint(im, rect(30, f - 3, 30, f - 2), STEEL_D)          # the peen's narrow end


def hammer_up(im):
    """The hammer coming down: the head just over the bar, the handle up and back to the right (the smith's hand off the
    picture)."""
    f = ANV_FACE
    hx, hy = 22, f - 6                                       # the head's lower left: just over the bar
    for i in range(0, 26):                                   # the handle: from the head up to the right
        x = hx + 6 + i
        y = round(hy - 2 - i * .62)
        im.put(x, y, WOOD_L)
        im.put(x, y + 1, WOOD if i < 22 else WOOD_D)
    head = rect(hx, hy - 4, hx + 7, hy + 3)
    shade(im, head, STEEL, STEEL_L, STEEL_D)
    paint(im, rect(hx, hy + 3, hx + 7, hy + 3), FACE_HI)    # its striking face


def tongs(im):
    """Tongs leant against the stump's right side: two straight arms crossing at a rivet, the jaws on the ground."""
    top, foot = FLOOR - 29, FLOOR
    for y in range(top, foot + 1):
        i = foot - y
        x = 45 - (1 if i > 19 else 0)
        if i < 9:                                            # the jaws: apart, bowed out
            spread = 1 + (1 if 2 < i < 7 else 0)
            im.put(x - spread + 1, y, STEEL_L)
            im.put(x + spread + 1, y, STEEL)
        elif i < 12:                                         # where they cross
            im.put(x, y, STEEL_L)
            im.put(x + 1, y, STEEL)
            im.put(x + 2, y, STEEL_D)
        else:                                                # the handles, side by side
            im.put(x, y, STEEL_L)
            im.put(x + 2, y, STEEL)
    im.put(45 - 1, foot - 10, '#c8d0e0')                     # the rivet


def hot_bar(im):
    """The bar on the anvil's face, red hot, a white-hot spot where the hammer meets it."""
    f = ANV_FACE
    for x in range(14, 34):
        c = HOT_BAR[4] if 22 <= x <= 28 else HOT_BAR[3] if 19 <= x <= 31 else HOT_BAR[2] if x > 16 else HOT_BAR[1]
        im.put(x, f - 2, c)
        im.put(x, f - 1, HOT_BAR[2] if 19 <= x <= 31 else HOT_BAR[1])
    for x in range(34, 40):                                  # its cool end, out to the right
        im.put(x, f - 2, STEEL_L if x < 39 else STEEL)
        im.put(x, f - 1, STEEL_D)


def strike_sparks(im):
    """Sparks spraying out from where the hammer meets the bar: short streaks, yellow and white, a few red."""
    f = ANV_FACE
    ox, oy = 25, f - 2
    rnd = lcg(31)
    for i in range(18):
        a = math.pi * (1.05 + next(rnd) * .9)                  # upward and outward, over the face
        if i % 5 == 4:
            a = math.pi * (.1 + next(rnd) * .15) * (-1 if i % 2 else 1) + (math.pi if i % 2 else 0)
        d = 6 + next(rnd) * 16
        x, y = ox + math.cos(a) * d, oy + math.sin(a) * d * .8
        c = FIRE['W'] if i % 3 == 0 else FIRE['y'] if i % 3 == 1 else FIRE['n']
        x, y = round(x), round(y)
        if not im.get(x, y)[3]:
            im.put(x, y, c)
            bx, by = round(x - math.cos(a) * 1.4), round(y - math.sin(a) * 1.1)
            if not im.get(bx, by)[3]:
                im.put(bx, by, FIRE['n'] if c != FIRE['n'] else FIRE['r'])
    for x, y in ((ox - 1, oy - 1), (ox + 1, oy - 1), (ox, oy - 2)):    # the flash right at the strike
        im.put(x, y, FIRE['W'])


def mouth_sparks(im, frame, hot):
    rnd = lcg(90 + frame)
    mx, my, r = MOUTH
    for _ in range(6 if hot else 2):
        x, y = mx - 10 + next(rnd) * 20, my - r - RING - 3 - next(rnd) * (10 if hot else 5)
        x, y = int(x), int(y)
        if 0 <= x < W and 0 <= y < H and not im.p[y][x][3]:
            im.put(x, y, FIRE['y'] if next(rnd) < .5 else FIRE['n'])


# ------------------------------------------------------------------------------------------- the whole
def forge(frame=1, hot=False):
    chim, flue = stack()
    im = Img(W, H)
    im.paste(chim)
    blk = body()
    soot(blk)
    hearth(blk)
    hole = arch(blk)
    outline(blk)
    im.paste(blk)
    inside(im, hole, frame, hot)
    warm(im, hole, .58 if hot else .3 + .04 * (frame % 3), 44 if hot else 32 + 2 * (frame % 3))
    left = Img(W, H)
    stump(left)
    tongs(left)
    anvil(left)
    if hot:
        hot_bar(left)
    else:
        hammer_down(left)
    outline(left)
    im.paste(left)
    if hot:
        up = Img(W, H)
        hammer_up(up)
        outline(up)
        im.paste(up)
        strike_sparks(im)
    smoke(im, flue, frame, hot)
    mouth_sparks(im, frame, hot)
    return im


def wall():
    """The Forge window's wall, a 32 x 32 tile: rough fieldstone, stones of every size fitted together (cells round
    scattered middles, the pattern wrapping round the tile's edges), each its own dark shade, lit along its top left
    edge and shaded along its foot, in black mortar."""
    im = Img(32, 32)
    seeds = [(4, 5), (15, 3), (26, 6), (9, 14), (21, 13), (30, 17), (3, 23), (13, 24), (24, 25), (17, 31 - 1)]
    tones = ['#3b3540', '#433b44', '#3e3a48', '#47404a', '#3a3440', '#443c40', '#3f3946', '#4a4248', '#393440', '#423a46']
    mortar = '#16121a'

    def near(x, y):
        best = []
        for i, (sx, sy) in enumerate(seeds):
            dx = min(abs(x - sx), 32 - abs(x - sx))
            dy = min(abs(y - sy), 32 - abs(y - sy)) * 1.25            # (stones wider than tall)
            best.append((math.hypot(dx, dy), i))
        best.sort()
        return best[0][1], best[1][0] - best[0][0]

    cell = {}
    for y in range(32):
        for x in range(32):
            cell[(x, y)] = near(x, y)
    for y in range(32):
        for x in range(32):
            i, gap = cell[(x, y)]
            if gap < 1.3:
                im.put(x, y, mortar)
                continue
            tone = tones[i]
            up = cell[((x), (y - 1) % 32)]
            lf = cell[((x - 1) % 32, y)]
            dn = cell[(x, (y + 1) % 32)]
            rt = cell[((x + 1) % 32, y)]
            c = tone
            if up[1] < 1.3 or lf[1] < 1.3:
                c = blend(tone, '#8a6a5a', .35)              # its top left edge, catching the fire's light
            elif dn[1] < 1.3 or rt[1] < 1.3:
                c = blend(tone, '#0c080e', .4)
            elif _hash(x, y, 5) > 960:
                c = blend(tone, '#0c080e', .3)
            elif _hash(x, y, 6) < 30:
                c = blend(tone, '#8a6a5a', .15)
            im.put(x, y, c)
    return im


def plate():
    """The Forge window's plate, 18 x 18, cut in nine (6 a side) for a CSS border-image: blued anvil steel with a dark
    outline (corners notched), a polished top edge, a shaded foot, a square bolt head in each corner."""
    im = Img(18, 18)
    line, lit, polish, mid, shade_, deep = '#14121c', STEEL_L, FACE_HI, '#4a5266', STEEL_D, '#2a2e3c'
    for y in range(18):
        for x in range(18):
            if x in (0, 17) and y in (0, 17):
                continue
            if x in (0, 17) or y in (0, 17):
                im.put(x, y, line)
            elif y == 1:
                im.put(x, y, polish if 1 < x < 16 else lit)
            elif x == 1 or y == 2:
                im.put(x, y, lit if x == 1 else STEEL)
            elif y == 16 or x == 16:
                im.put(x, y, deep)
            elif y == 15:
                im.put(x, y, shade_)
            else:
                im.put(x, y, mid)
    for (bx, by) in ((3, 4), (13, 4), (3, 12), (13, 12)):    # the bolts: a square head, lit at its top left
        im.put(bx, by, STEEL_L)
        im.put(bx + 1, by, STEEL)
        im.put(bx, by + 1, STEEL)
        im.put(bx + 1, by + 1, line)
    return im


def pictures():
    """By file name in assets/forge/."""
    out = {f'forge-{f}.png': forge(f) for f in (1, 2, 3)}
    out['forge-hot.png'] = forge(2, hot=True)
    out['forge-wall.png'] = wall()
    out['forge-plate.png'] = plate()
    return out


def build(sheet_path=None):
    made = pictures()
    root = os.path.normpath(os.path.join(HERE, '..', '..', 'assets', 'forge'))
    os.makedirs(root, exist_ok=True)
    for name, img in made.items():
        img.save(os.path.join(root, name))
    if sheet_path:
        sheet(list(made.values()), 3, pad=6, labels=[n[:-4] for n in made]).save(sheet_path, 3)
    print(f'forgework: {len(made)} pictures')
    return made


if __name__ == '__main__':
    build(sys.argv[1] if len(sys.argv) > 1 else None)
