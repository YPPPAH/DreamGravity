"""Giant's Hollow: the Giant's own map, a mossy valley of giant ruins below the River.

Draws assets/hollow/*.png and writes js/data/hollow.js. It is built like the Lake and the River (lake.py, river.py)
with the outpost's tools (world.py); the page shows it with the same code (js/ui/world.js). It is larger than a
phone's screen: the view follows the character there.

One comes down into it from the River by old stone stairs at its foot (`river`), next to the way out (`map`: the
world map). The valley runs up north between mossy walls of rock, past the ruins of a people of giants: a stone
hand reaching up out of the moss, another lying open with rain in its palm, a crown tipped on its side, broken
pillars. At its far end, wide broken steps climb to a dais under the back cliff, where the River comes down in a
waterfall: there the Moss Giant stands (the page draws it at `giant`; nothing is drawn there). Below and left of
the steps the friends build their catapult (`catapult`: its picture grows by `stages`; `fire` when it throws,
its boulder leaving from `sling`).

The stone of the ruins is the Giant's own (tools/art/giant.py): warm moss-grey blocks, parted by dark seams, moss
on every top. Winter: the same valley under snow (winter.py), the waterfall frozen still.

    python3 tools/art/hollow.py          # draws it (build.py does too), sheets in build/sheets/hollow-*.png
    python3 tools/art/hollow.py props    # each prop zoomed, to look at (build/preview/hollow-*.png)
"""
import json
import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)

import winter                                                               # noqa: E402
from px import D, Img, blend, col, hx, lcg, sheet                         # noqa: E402
from world import (CELL, DIRT, DIRT_D, DIRT_DD, DIRT_L, FAR_LINE, GRASS, LEAF, LEAF_D, LEAF_DD, LEAF_L, WATER, WATER_D,   # noqa: E402
                   WATER_L, WOOD, WOOD_D, WOOD_DD, WOOD_L, cast, crop, darken, dither, edge, ell, fit, flip, hero_sheet,
                   lantern, noise, outline, over, paint, poly, rect, shadow, strip, stroke, torch)
from plaza import SNOW_D, SNOW_L, snowfield                                 # noqa: E402
from world import path as world_path, _flame                               # noqa: E402
from giant import STONE, SEAM, MOSS, RUNE                                  # noqa: E402

# --------------------------------------------------------------------------------------------- colours
ROPE, ROPE_L, ROPE_D = hx('#b89a5e'), hx('#dcc58a'), hx('#7d6436')
VINE, VINE_L = hx('#3c7a34'), hx('#6caa40')
MUD, MUD_D = hx('#4a3a2c'), hx('#33281f')
FERN, FERN_L, FERN_D = hx('#3d8a3e'), hx('#6cb04a'), hx('#24572c')
CAP, CAP_L, CAP_D = hx('#d04a3a'), hx('#f07a5e'), hx('#8a2a22')
STEM = hx('#ece2cc')


def ramp(k):
    """The Giant's stone, by how light (0 the darkest .. 6)."""
    return STONE[max(0, min(len(STONE) - 1, k))]


# ------------------------------------------------------------------------------------- stone, as the Giant's
def blocks(w, h, parts, clip=None):
    """Blocks of stone, drawn as the Giant is (giant.py draw_giant): each lit along its top and left edges, darker
    along its bottom and right ones and low down, parted from the next by a dark seam. `parts`: [(polygon, light)],
    back to front (light: +1 a step lighter, -1 darker). Returns (picture, owner: pixel -> part, masks)."""
    img = Img(w, h)
    owner, masks = {}, []
    for i, (pts, _) in enumerate(parts):
        m = {(x, y) for x, y in poly(pts) if 0 <= x < w and 0 <= y < h and (clip is None or (x, y) in clip)}
        masks.append(m)
        for p in m:
            owner[p] = i

    def run(m, x, y, dx, dy, cap=3):
        n = 0
        while n < cap and (x + dx * (n + 1), y + dy * (n + 1)) in m:
            n += 1
        return n

    for i, (_, light) in enumerate(parts):
        m = masks[i]
        if not m:
            continue
        y0, y1 = min(y for _, y in m), max(y for _, y in m)
        for x, y in m:
            if owner[(x, y)] != i:
                continue
            up, left, down, right = run(m, x, y, 0, -1), run(m, x, y, -1, 0), run(m, x, y, 0, 1), run(m, x, y, 1, 0)
            k = 3 + light
            if up == 0 and left == 0:
                k += 3
            elif up == 0 or left == 0:
                k += 2
            elif up == 1 or left == 1:
                k += 1
            if down == 0 and right == 0:
                k -= 2
            elif down == 0 or right == 0:
                k -= 1
            if y > y0 + (y1 - y0) * .7 and up > 1 and left > 1:
                k -= 1
            if (x * 7 + y * 13) % 31 == 0 and min(up, left, down, right) > 1:
                k -= 1                                                      # (a pock in the face of the stone)
            img.put(x, y, ramp(k))
    for (x, y), i in owner.items():
        for nx, ny in ((x + 1, y), (x, y + 1)):
            j = owner.get((nx, ny))
            if j is not None and j != i:
                img.put(x, y, SEAM)
    return img, owner, masks


def moss_top(img, m, depth=2, seed=1, tufts=True, where=None):
    """Moss over the top of a shape (a set of pixels): `depth` deep in each column (a number, or a function of x),
    lit along its top, tufts poking up now and then."""
    cols = {}
    for x, y in m:
        if where and not where(x, y):
            continue
        cols[x] = min(cols.get(x, y), y)
    for x, top in sorted(cols.items()):
        d = depth(x) if callable(depth) else depth
        d = max(1, d + ((x * 7 + seed * 3) % 3) - 1)
        for j in range(d):
            if (x, top + j) not in m:
                break
            k = 3 if j == 0 else 2 if j < d - 1 else 1
            if j == 0 and (x + seed) % 3 == 0:
                k = 4
            img.put(x, top + j, MOSS[k])
        if tufts and (x * 5 + seed) % 4 == 0 and top > 0 and not img.get(x, top - 1)[3]:
            img.put(x, top - 1, MOSS[3] if (x + seed) % 2 else MOSS[2])
            if (x * 3 + seed) % 7 == 0 and top > 1:
                img.put(x, top - 2, MOSS[4])


def drip(img, x, y, n, seed=0):
    """A strand of moss hanging down from (x, y), `n` long."""
    for j in range(n):
        img.put(x, y + j, MOSS[1] if j < n - 1 else MOSS[0])
        if j < n - 2 and (x + j + seed) % 3 == 0:
            img.put(x + 1, y + j, MOSS[2])


def crack(img, pts, m, lit=True):
    """A crack across a stone face: a seam along the points, lit on its upper left side."""
    pts = [(round(x), round(y)) for x, y in pts]
    for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
        n = max(abs(x1 - x0), abs(y1 - y0), 1)
        for i in range(n + 1):
            x, y = round(x0 + (x1 - x0) * i / n), round(y0 + (y1 - y0) * i / n)
            if (x, y) in m:
                img.put(x, y, SEAM)
                if lit and (x - 1, y - 1) in m and img.get(x - 1, y - 1) != SEAM:
                    img.put(x - 1, y - 1, STONE[5])


def mound(img, cx, cy, rx, ry, seed=0):
    """A hump of moss that a ruin is sunk in: lit moss on top, the floor's own greens at its foot (no outline: it
    goes into the floor), its rim ragged."""
    m = {(x, y) for x, y in ell(cx, cy, rx, ry) if noise(x, y, 3, seed) * 3 + ((x + .5 - cx) / rx) ** 2 * 2.4 + ((y + .5 - cy) / ry) ** 2 * 2.4 < 4.4}
    for x, y in m:
        if not (0 <= x < img.w and 0 <= y < img.h):
            continue
        d = (y + .5 - (cy - ry)) / (2 * ry)
        c = MOSS[3] if d < .2 else MOSS[2] if d < .45 else FLOOR_L if d < .65 else FLOOR
        if d < .45 and noise(x, y, 4, seed + 1) > .7:
            c = MOSS[4] if d < .2 else MOSS[3]
        if d >= .65 and (x + y) % 2 and d < .75:
            c = FLOOR_L
        img.put(x, y, c)
    return m


def shroom(img, x, y, big=False):
    """A red toadstool, its foot at (x, y)."""
    img.put(x, y, STEM)
    if big:
        img.put(x, y - 1, STEM)
        for dx, c in ((-2, CAP_D), (-1, CAP), (0, CAP_L), (1, CAP), (2, CAP_D)):
            img.put(x + dx, y - 2, c)
        for dx, c in ((-1, CAP), (0, hx('#ffe8d8')), (1, CAP_D)):
            img.put(x + dx, y - 3, c)
    else:
        for dx, c in ((-1, CAP), (0, CAP_L), (1, CAP_D)):
            img.put(x + dx, y - 1, c)
        img.put(x, y - 2, CAP)


def fern(img, x, y, seed=0, size=1.0):
    """A fern, its fronds arching out from (x, y)."""
    rnd = lcg(seed + 11)
    for side in (-1, 1):
        for k in range(2):
            n = int((4 + next(rnd) * 3) * size)
            lift = 1.2 + k * .9
            for i in range(n):
                fx = x + side * (i + 1)
                fy = y - round(lift * i - .18 * i * i)
                img.put(fx, fy, FERN_L if i < n // 2 and k == 0 else FERN)
                if i % 2 == 0 and i < n - 1:
                    img.put(fx, fy + 1, FERN_D)
    img.put(x, y, FERN_D)
    img.put(x, y - 1, FERN)
    img.put(x, y - 2, FERN_L)


# --------------------------------------------------------------------------------------------- the ruins
def rot(pts, deg, cx, cy):
    """Points turned by `deg` (clockwise on the screen) round (cx, cy)."""
    a = math.radians(deg)
    c, s = math.cos(a), math.sin(a)
    return [(cx + (x - cx) * c - (y - cy) * s, cy + (x - cx) * s + (y - cy) * c) for x, y in pts]


def sunk(thing, w, h, at, hump, seed=0, lip=3):
    """A ruin (`thing`, outlined) set at `at` in a picture w x h, sunk in a hump of moss (cx, cy, rx, ry): the hump
    under it, outlined, and its front lip over the ruin's foot, `lip` pixels high."""
    full = Img(w, h)
    base = Img(w, h)
    m = mound(base, *hump, seed=seed)
    full.paste(base)
    full.paste(thing, *at)
    cx, cy, rx, ry = hump
    for x, y in m:
        if 0 <= x < w and 0 <= y < h and y >= cy + ry - lip - 1 - abs(x + .5 - cx) / rx * 2 and thing.get(x - at[0], y - at[1])[3]:
            full.put(x, y, MOSS[2] if (x * 3 + y) % 4 else MOSS[3])
    return full


def tufts(img, pts, seed=0):
    """Ferns and toadstools at the foot of a ruin (drawn last: no outline, light)."""
    for i, (x, y, kind) in enumerate(pts):
        if kind == 'fern':
            fern(img, x, y, seed + i, .8)
        elif kind == 'shroom':
            shroom(img, x, y, True)
        else:
            shroom(img, x, y)


def reaching_hand():
    """A giant's stone hand reaching up out of the moss, palm to us, fingers spread, two of them broken off."""
    w, h = 44, 60
    parts = [
        ([(13, 59), (31, 59), (30, 46), (14, 46)], -1),                       # the forearm, out of the ground
        ([(9, 33), (12, 28), (34, 27), (36, 33), (33, 44), (29, 47), (15, 47), (11, 44)], 0),     # the palm
        ([(4, 31), (10, 30), (12, 38), (9, 42), (5, 39)], 0),                 # the thumb, out to the left ...
        ([(0, 22), (5, 20), (9, 29), (4, 31), (1, 28)], 1),                    # ... and up
        ([(10, 28), (15, 28), (15, 20), (10, 20)], 0),                         # the forefinger: one joint, broken off
        ([(10, 20), (15, 20), (15, 15), (13, 13), (11, 15), (10, 14)], 1),
        ([(17, 27), (22, 27), (22, 17), (17, 17)], 0),                         # the middle finger, whole: the tallest
        ([(17, 17), (22, 17), (22, 9), (17, 9)], 0),
        ([(17, 9), (22, 9), (22, 4), (20, 2), (18, 3), (17, 5)], 1),
        ([(24, 27), (29, 27), (29, 18), (24, 18)], 0),                         # the ring finger
        ([(24, 18), (29, 18), (29, 11), (27, 9), (24, 11)], 1),
        ([(31, 29), (35, 29), (38, 21), (34, 19)], 0),                         # the little finger, leaning out, its tip gone
        ([(34, 19), (38, 21), (39, 18), (37, 15), (35, 17)], 1),
    ]
    img, owner, masks = blocks(w, h, parts)
    palm = masks[1]
    crack(img, [(15, 33), (19, 37), (24, 36), (27, 41)], palm)
    crack(img, [(25, 29), (27, 32)], palm)
    crack(img, [(19, 53), (22, 56)], masks[0])
    for i in (5, 8, 10, 12, 3):
        moss_top(img, masks[i], 2, seed=i)
    moss_top(img, palm, 2, seed=3, where=lambda x, y: y < 30)
    moss_top(img, masks[2], 1, seed=6)
    drip(img, 12, 16, 4, 1)
    drip(img, 27, 13, 5, 2)
    drip(img, 6, 32, 3, 3)
    drip(img, 33, 30, 4, 4)
    outline(img)
    full = sunk(img, w + 8, h + 2, (4, 0), (26, 58, 21, 5), seed=3)
    tufts(full, [(9, 59, 'fern'), (41, 59, 'fern'), (37, 60, 'shroom'), (7, 61, 'small')])
    return fit(full)[0]


def palm_hand():
    """A giant's hand lying open on its back, its fingers to the east, rain standing in its palm."""
    w, h = 64, 36
    parts = [
        ([(0, 17), (12, 14), (13, 31), (1, 33)], -1),                          # the wrist, sunk in the moss
        ([(10, 14), (27, 10), (38, 12), (40, 31), (30, 34), (12, 32), (8, 24)], 0),     # the palm, its hollow up
        ([(27, 10), (33, 3), (38, 0), (42, 2), (39, 8), (36, 12)], 1),        # the thumb, its tip up
        ([(38, 12), (47, 11), (47, 16), (38, 16)], 1),                         # the forefinger ...
        ([(47, 11), (54, 10), (57, 12), (55, 15), (47, 16)], 1),
        ([(39, 18), (49, 17), (49, 22), (39, 22)], 0),                         # the middle finger
        ([(49, 17), (57, 17), (60, 19), (58, 22), (49, 22)], 0),
        ([(39, 24), (50, 24), (50, 28), (39, 28)], 0),                         # the ring finger, its tip broken off
        ([(50, 24), (53, 23), (54, 27), (50, 28)], -1),
        ([(38, 30), (47, 30), (49, 32), (47, 34), (37, 33)], -1),              # the little finger
    ]
    img, owner, masks = blocks(w, h, parts)
    palm = masks[1]
    pool = ell(24, 22, 10.5, 5.2) & palm
    for x, y in pool:
        d = ((x + .5 - 24) / 10.5) ** 2 + ((y + .5 - 22) / 5.2) ** 2
        img.put(x, y, WATER_D if d > .72 else WATER if d > .28 else blend(WATER, WATER_L, .4))
    for x, y in ((19, 20), (20, 20), (21, 20), (27, 24)):
        img.put(x, y, WATER_L)
    for x, y in ((26, 19), (27, 19), (28, 19), (26, 20), (28, 20), (27, 21)):
        img.put(x, y, LEAF_L if y == 19 else LEAF)
    for x, y in edge(pool, 0, -1):
        if (x, y - 1) in palm:
            img.put(x, y - 1, STONE[2])
    for x, y in edge(pool, 0, 1):
        if (x, y + 1) in palm:
            img.put(x, y + 1, STONE[5])
    crack(img, [(33, 14), (35, 19), (34, 23)], palm)
    for i in (2, 4, 6, 3):
        moss_top(img, masks[i], 1, seed=i)
    moss_top(img, masks[0], 3, seed=9)
    outline(img)
    full = sunk(img, w + 2, h + 3, (0, 0), (7, 31, 9, 4), seed=7, lip=2)
    # the broken fingertip, lying beside the hand
    tip = Img(8, 6)
    paint(tip, poly([(0, 1), (5, 0), (7, 3), (5, 5), (1, 5)]), ramp(3))
    paint(tip, {(1, 1), (2, 1), (3, 1), (1, 2)}, ramp(5))
    paint(tip, {(5, 4), (4, 4), (6, 3)}, ramp(1))
    outline(tip)
    full.paste(tip, 56, 27)
    tufts(full, [(3, 34, 'fern'), (61, 34, 'small'), (13, 35, 'small')])
    return fit(full)[0]


def crown():
    """A giant's stone crown, fallen: tilted over and half sunk in the moss, its points still up, one gem left in it,
    cracked, still glowing as the Giant's runes do."""
    w, h = 62, 48
    cx, cy, deg = 30, 26, 16
    # untilted: the band's front face (curved), the inside of the back seen over it, five points with a ball on each
    band = [(9, 26), (20, 28), (30, 29), (40, 28), (51, 26), (51, 37), (40, 40), (30, 41), (20, 40), (9, 37)]
    back = [(10, 25), (20, 22), (30, 21), (40, 22), (50, 25), (40, 27), (30, 28), (20, 27)]
    points = [[(9, 27), (11, 13), (16, 27)], [(15, 28), (20, 9), (25, 29)], [(24, 29), (30, 4), (36, 29)],
              [(35, 29), (40, 9), (45, 28)], [(44, 27), (49, 13), (51, 26)]]
    parts = [(rot(back, deg, cx, cy), -2)] + [(rot(p, deg, cx, cy), 0 if i != 2 else 1) for i, p in enumerate(points)]
    parts += [(rot(band[:3] + [(30, 41), (20, 40), (9, 37)], deg, cx, cy), 0), (rot(band[2:8], deg, cx, cy), -1)]
    img, owner, masks = blocks(w, h, parts)
    inside = masks[0]
    for x, y in inside:
        if owner.get((x, y)) == 0:
            img.put(x, y, ramp(0) if (x + y) % 2 else ramp(1))
    # a ball at each point's tip
    for p in points:
        bx, by = rot([p[1]], deg, cx, cy)[0]
        for x, y in ell(bx, by - .5, 2.2):
            if 0 <= x < w and 0 <= y < h:
                img.put(x, y, ramp(6) if (x + .5 - bx) + (y + .5 - by) < -1 else ramp(4) if (x + .5 - bx) + (y + .5 - by) < 1 else ramp(2))
    # the band's rims: a raised line along its top and its foot
    for i in range(0, 41):
        t = i / 40
        for (a, b), shade_ in (((band[0], band[4]), 5), ((band[9], band[5]), 1)):
            x = a[0] + (b[0] - a[0]) * t
            y = a[1] + (b[1] - a[1]) * t + (2 if shade_ == 5 else 3) * math.sin(t * math.pi)
            (px_, py_), = rot([(x, y + (1 if shade_ == 5 else -1))], deg, cx, cy)
            if (round(px_), round(py_)) in owner:
                img.put(round(px_), round(py_), ramp(shade_))
    # its gems: the middle one cracked and glowing, the others' sockets empty
    for gx, gy, kind in ((30, 34.5, 'rune'), (19, 33.5, 'none'), (41, 33.5, 'amber')):
        (x0, y0), = rot([(gx, gy)], deg, cx, cy)
        for x, y in ell(x0, y0, 2.6 if kind == 'rune' else 2, 2.2 if kind == 'rune' else 1.8):
            if kind == 'rune':
                img.put(x, y, RUNE[2] if (x + .5 - x0) + (y + .5 - y0) < -1.2 else RUNE[1] if (x + .5 - x0) + (y + .5 - y0) < 1 else RUNE[0])
            elif kind == 'amber':
                img.put(x, y, hx('#ffb84a') if (x + .5 - x0) + (y + .5 - y0) < 0 else hx('#a8561a'))
            else:
                img.put(x, y, ramp(0))
        if kind == 'rune':
            img.put(round(x0) + 1, round(y0) - 1, SEAM)
            img.put(round(x0), round(y0), SEAM)
            img.put(round(x0) - 1, round(y0) + 1, SEAM)
    crack(img, [rot([(46, 30)], deg, cx, cy)[0], rot([(48, 34)], deg, cx, cy)[0], rot([(47, 37)], deg, cx, cy)[0]], owner)
    for i in (1, 2, 3, 4, 5):
        moss_top(img, masks[i], 2, seed=i)
    (dx_, dy_), = rot([(14, 29)], deg, cx, cy)
    drip(img, round(dx_), round(dy_), 4, 1)
    (dx_, dy_), = rot([(37, 30)], deg, cx, cy)
    drip(img, round(dx_), round(dy_), 3, 2)
    outline(img)
    full = sunk(img, w, h + 2, (0, 0), (31, 45, 28, 6), seed=5, lip=6)
    tufts(full, [(6, 46, 'fern'), (55, 45, 'fern'), (49, 47, 'shroom')])
    return fit(full)[0]


def head():
    """A giant's stone head, fallen from its statue and sunk to its chin in the moss, leaning: eyes shut under a heavy
    brow, a broad nose, its mouth a crack; moss over its crown, a toadstool on its brow."""
    w, h = 52, 50
    deg, cx0, cy0 = 14, 24, 26                                           # (drawn upright, then leant over)

    def at_(x, y):
        (px_, py_), = rot([(x, y)], deg, cx0, cy0)
        return round(px_ + 2), round(py_ + 1)

    def shape(pts):
        return [at_(x, y) for x, y in pts]
    skull = [(8, 12), (13, 5), (24, 2), (35, 5), (40, 12), (42, 24), (40, 36), (36, 44), (12, 44), (8, 36), (6, 24)]
    parts = [(shape(skull), 0), (shape([(3, 20), (7, 19), (8, 31), (4, 29)]), -1), (shape([(41, 19), (45, 20), (44, 29), (40, 31)]), 0)]
    img, owner, masks = blocks(w, h, parts)
    face = masks[0]
    # the brow: a lit ridge with its shade under it; the sockets dark, the lids shut in them
    for i in range(8, 41):
        for dy, c in ((16, STONE[5]), (17, STONE[4]), (18, STONE[4]), (19, STONE[2])):
            x, y = at_(i, dy + (1 if 22 <= i <= 26 else 0))
            if (x, y) in face:
                img.put(x, y, c)
    for ex in (11, 28):
        for i in range(9):
            for j in range(3):
                x, y = at_(ex + i, 20 + j)
                if (x, y) in face:
                    img.put(x, y, STONE[1] if j < 2 else STONE[2])
        for i in range(1, 8):
            x, y = at_(ex + i, 22)
            img.put(x, y, SEAM)
        for i in range(2, 7):
            x, y = at_(ex + i, 21)
            img.put(x, y, STONE[3])
    # the nose: lit on its left, its right side in shade, its foot dark
    for j in range(19, 31):
        wd = 2 + (j - 19) // 4
        for i in range(-wd, wd + 1):
            x, y = at_(24 + i, j)
            img.put(x, y, STONE[5] if i < 0 else STONE[3] if i == 0 else STONE[2])
    for i in range(-4, 5):
        x, y = at_(24 + i, 31)
        img.put(x, y, SEAM if abs(i) < 4 else STONE[2])
    # cheeks, a shade lighter; the mouth a crack, down at its ends
    for ccx in (14, 34):
        for x, y in ell(ccx, 30, 4, 2.6):
            px_, py_ = at_(x, y)
            if (px_, py_) in face and img.get(px_, py_) not in (SEAM,):
                img.put(px_, py_, STONE[4] if ccx < 24 else STONE[3])
    for i in range(14):
        x, y = at_(17 + i, 36 + (1 if i in (0, 13) else 0))
        img.put(x, y, SEAM)
        lx, ly = at_(17 + i, 37 + (1 if i in (0, 13) else 0))
        if (lx, ly) in face:
            img.put(lx, ly, STONE[4])
    crack(img, [at_(31, 4), at_(29, 9), at_(32, 13)], face)
    crack(img, [at_(38, 26), at_(37, 33), at_(39, 37)], face)
    moss_top(img, face | masks[1] | masks[2], 4, seed=5)
    for i, n in ((10, 6), (17, 3), (33, 5), (39, 4)):
        x, y = at_(i, 6 if 12 < i < 36 else 10)
        drip(img, x, y + 2, n, i)
    sx, sy = at_(32, 14)
    shroom(img, sx, sy, True)
    outline(img)
    full = sunk(img, w + 8, h + 2, (4, 0), (30, 47, 27, 6), seed=11, lip=6)
    tufts(full, [(7, 49, 'fern'), (54, 49, 'fern'), (47, 51, 'small')])
    return fit(full)[0]


def pillar(seed=0, tall=36):
    """A broken pillar: a fluted round shaft on a square foot, its top snapped off, moss on the break."""
    w, h = 18, tall + 6
    img = Img(w, h)
    rnd = lcg(seed + 21)
    x0, x1 = 3, 14
    top = [6 + round(next(rnd) * 5) for _ in range(x1 - x0 + 1)]             # the break, jagged
    top = [t if i % 3 else t - 2 for i, t in enumerate(top)]
    m = set()
    for i, x in enumerate(range(x0, x1 + 1)):
        for y in range(top[i], h - 5):
            m.add((x, y))
    for x, y in m:
        k = 4 if x <= x0 + 1 else 3 if x <= 7 else 2 if x <= 11 else 1
        if x in (6, 10):
            k -= 1                                                          # the flutes
        if x in (5, 9):
            k += 1
        img.put(x, y, ramp(k))
    for x in range(x0 - 2, x1 + 3):                                          # the foot
        for y in range(h - 5, h):
            k = 5 if y == h - 5 else 4 if x <= 4 else 3 if x <= 10 else 2
            if y == h - 1:
                k = 1
            img.put(x, y, ramp(k))
    for x in range(x0, x1 + 1):
        img.put(x, h - 6, ramp(1))
    crack(img, [(8, 16), (10, 20), (9, 24)], m)
    moss_top(img, m, 2, seed=seed)
    drip(img, 5, top[2] + 2, 5 + seed % 3, seed)
    drip(img, 12, top[9] + 2, 3, seed + 1)
    for x in range(x0 - 2, x1 + 3):
        if (x + seed) % 3:
            img.put(x, h - 5, MOSS[3] if x % 2 else MOSS[2])
    return fit(outline(img))[0]


def drum(seed=0):
    """A pillar's drum fallen on its side: its round end toward us, its flutes along it, moss on its back."""
    w, h = 32, 18
    img = Img(w, h)
    body = rect(9, 3, 29, 14)
    for x, y in body:
        k = 4 if y <= 5 else 3 if y <= 9 else 2 if y <= 12 else 1
        if y in (7, 11):
            k -= 1
        img.put(x, y, ramp(k))
    end = ell(8, 8.5, 6.5, 6.5)
    for x, y in end:
        d = math.hypot(x + .5 - 8, y + .5 - 8.5)
        k = 4 if d < 3 else 3 if d < 5 else 5 if (x - 8) + (y - 8.5) < 0 else 2
        img.put(x, y, ramp(k))
    for x, y in edge(end, 0, -1):
        img.put(x, y, ramp(5))
    img.put(8, 8, ramp(1))
    img.put(7, 8, ramp(2))
    crack(img, [(18, 4), (21, 8), (20, 12)], body)
    moss_top(img, body, 3, seed=seed, where=lambda x, y: x > 12)
    return fit(outline(img))[0]


# --------------------------------------------------------------------------------------------- the catapult
# Seen from its side, throwing to the right (the Giant stands up and to the right of it). Every stage is drawn on one
# canvas, CAT_W x CAT_H, its wheels on the bottom row, so the page swaps one picture for the next in place.
CAT_W, CAT_H = 54, 46
CAT_GROUND = CAT_H - 2
PIVOT = (24, 22)                        # the arm's axle, in the canvas
CUP_REST = (6, 27)                      # the cup at the arm's end, loaded (the boulder sits in it)
CUP_UP = (27, 3)                        # ... thrown up against the crossbar
IRON, IRON_L, IRON_D = hx('#5f677d'), hx('#9aa4bc'), hx('#353b4c')


def beam(img, a, b, r, far=False, lit=True):
    """A squared timber from a to b, `r` thick: lit along its top, dark along its foot, grain along it; the far
    side's darker. Returns its pixels."""
    m = stroke([a, b], r / 2) if r > 2 else stroke([a, b], 1)
    (x0, y0), (x1, y1) = a, b
    ln = math.hypot(x1 - x0, y1 - y0) or 1
    nx, ny = -(y1 - y0) / ln, (x1 - x0) / ln
    if ny < 0:
        nx, ny = -nx, -ny
    for x, y in m:
        d = (x + .5 - x0) * nx + (y + .5 - y0) * ny                      # across: negative at the top
        k = WOOD_L if d < -r / 2 + 1.2 and lit else WOOD_D if d > r / 2 - 1.2 else WOOD
        if (x + y * 3) % 7 == 0 and k == WOOD:
            k = blend(WOOD, WOOD_D, .5)                                   # (the grain)
        if far:
            k = blend(k, '#1a1020', .38)
        img.put(x, y, k)
    return m


def wheel(img, cx, cy, r=5, far=False):
    """A wooden wheel seen from the side: rim, four spokes, an iron hub."""
    rim = ell(cx, cy, r) - ell(cx, cy, r - 1.6)
    k = (lambda c: blend(c, '#1a1020', .38)) if far else (lambda c: c)
    for x, y in rim:
        a = (x + .5 - cx) + (y + .5 - cy)
        img.put(x, y, k(WOOD_L if a < -2 else WOOD_D if a > 2 else WOOD))
    for i in range(-r + 2, r - 1):
        img.put(cx + i, cy, k(WOOD_D))
        img.put(cx, cy + i, k(WOOD_D))
    paint(img, {(cx, cy), (cx - 1, cy), (cx, cy - 1), (cx - 1, cy - 1)}, k(IRON))
    img.put(cx - 1, cy - 1, k(IRON_L))


def logs(img, x, y, n=3):
    """A pile of logs seen end on: round ends, ring marks, bark."""
    spots = [(0, 0), (6, 0), (12, 0), (3, -5), (9, -5), (6, -10)][:n]
    for dx, dy in sorted(spots, key=lambda p: p[1]):
        cx, cy = x + dx + 2.5, y + dy + 2.5
        for px_, py_ in ell(cx, cy, 3, 3):
            d = math.hypot(px_ + .5 - cx, py_ + .5 - cy)
            img.put(px_, py_, WOOD_D if d > 2.3 else '#dcb983' if d > 1 else '#b98a56')
        img.put(round(cx) - 1, round(cy) - 1, '#efd4a0')


def rope_coil(img, x, y):
    """A coil of vine rope lying on the ground."""
    for r, c in ((4, ROPE_D), (3, ROPE), (2, ROPE_L), (1, ROPE_D)):
        for px_, py_ in ell(x, y, r + .4, r * .55 + .4) - ell(x, y, r - .6, r * .55 - .2):
            img.put(px_, py_, c if (px_ + py_) % 3 else ROPE_D)
    img.put(x + 4, y + 1, VINE)
    img.put(x + 5, y + 1, VINE_L)


def stake(img, x, y, tall=6):
    paint(img, rect(x, y - tall, x, y), WOOD_D)
    img.put(x, y - tall, WOOD_L)


def boulder_at(img, cx, cy, turn=0):
    """A mossy rock, its middle at (cx, cy): lit on its top left, moss on its top (on its side when turned)."""
    m = ell(cx, cy, 4, 3.6)
    for x, y in m:
        a = (x + .5 - cx) + (y + .5 - cy)
        img.put(x, y, ramp(5) if a < -3 else ramp(4) if a < -.5 else ramp(3) if a < 2.5 else ramp(2))
    tops = {(x, y) for x, y in m if (x, y - 1) not in m} if not turn else {(x, y) for x, y in m if (x + 1, y) not in m}
    for x, y in tops:
        img.put(x, y, MOSS[3] if (x + y) % 2 else MOSS[2])
        if not turn and (x, y + 1) in m and x % 2:
            img.put(x, y + 1, MOSS[2])
        if turn and (x - 1, y) in m and y % 2:
            img.put(x - 1, y, MOSS[2])
    img.put(round(cx) + (1 if turn else -1), round(cy) + 1, SEAM)
    return m


def catapult(stage, fired=False):
    """The catapult as built so far (stage 0..3): 0 the build site, 1 its frame on wheels, 2 the uprights and the arm,
    3 whole, roped, a boulder in its cup. `fired`: whole, the arm thrown up against the crossbar, the cup empty."""
    img = Img(CAT_W, CAT_H)
    g = CAT_GROUND
    if stage == 0:
        for x, y in ((4, g), (48, g), (6, g - 8), (46, g - 8)):
            stake(img, x, y, 6)
        for x0, x1, y in ((4, 48, g - 5), (6, 46, g - 13)):                 # the string between the stakes
            for x in range(x0 + 1, x1):
                if (x + y) % 3:
                    img.put(x, y + (1 if abs(x - (x0 + x1) / 2) < (x1 - x0) * .25 else 0), ROPE_L)
        logs(img, 13, g - 6, 6)
        rope_coil(img, 35, g - 3)
        boulder_at(img, 42, g - 10)
        boulder_at(img, 29, g - 2)
        return outline(img)
    far = (2, -4)
    # the frame: two long beams on four wheels (the far ones behind), cross-pieces seen from above between them
    fy = g - 10                                                             # the near beam's middle
    wheel(img, 12 + far[0], g - 6 + far[1], 6, far=True)
    wheel(img, 40 + far[0], g - 6 + far[1], 6, far=True)
    beam(img, (4 + far[0], fy + far[1]), (48 + far[0], fy + far[1]), 4, far=True)
    for x in (5, 24, 46):
        for i in range(0, 4):
            for w_ in range(0, 4):
                img.put(x + w_ + round(i * far[0] / 4), fy - 1 - i, WOOD_L if i == 3 or w_ == 0 else WOOD)
    beam(img, (3, fy), (48, fy), 4)
    for x in (5, 46):                                                       # the beams' ends, cut square
        paint(img, rect(x - 2 if x < 10 else x + 1, fy - 1, x - 2 if x < 10 else x + 1, fy + 1), WOOD_DD)
    wheel(img, 12, g - 6, 6)
    wheel(img, 40, g - 6, 6)
    if stage == 1:
        logs(img, 19, g - 13, 3)
        rope_coil(img, 47, g - 1)
        return outline(img)
    px_, py_ = PIVOT
    # the uprights: an A-frame each side holding the axle, and the two front posts with the crossbar
    for dx, dy, fr in ((far[0], far[1], True), (0, 0, False)):
        beam(img, (px_ - 8 + dx, fy - 2 + dy), (px_ + dx, py_ + dy), 3, far=fr)
        beam(img, (px_ + 8 + dx, fy - 2 + dy), (px_ + dx, py_ + dy), 3, far=fr)
        beam(img, (33 + dx, fy - 2 + dy), (33 + dx, 10 + dy), 4, far=fr)
        beam(img, (41 + dx, fy - 2 + dy), (34 + dx, 16 + dy), 2, far=fr)
    for x, y in rect(30, 6, 36, 10):                                      # the crossbar, end on, padded with rope
        img.put(x + 1, y - 1, blend(WOOD, '#1a1020', .38))
    paint(img, rect(30, 7, 36, 11), WOOD)
    paint(img, rect(30, 7, 36, 7), WOOD_L)
    paint(img, rect(36, 8, 36, 11), WOOD_D)
    if stage >= 3:
        for y in (8, 10):
            paint(img, rect(30, y, 35, y), ROPE)
        img.put(31, 9, ROPE_L)
    # the arm: at rest it lies back along the frame; loaded, back and down to the cup; thrown, up against the crossbar
    if fired:
        cup = CUP_UP
        beam(img, (px_ + 1, py_ + 3), cup, 3)
    elif stage == 2:
        cup = (7, fy - 4)
        beam(img, (px_ + 3, py_ - 1), cup, 3)
    else:
        cup = CUP_REST
        beam(img, (px_ + 3, py_ - 1), cup, 3)
    if stage >= 3:
        # the cup at its end, the boulder in it (none once thrown)
        bx, by = cup
        bowl = ell(bx, by + (1 if not fired else 0), 4.2, 2.6) - ell(bx, by - 1.6, 3.2, 2.2)
        for x, y in bowl:
            img.put(x, y, WOOD_D if y > by + 1 else WOOD)
        if not fired:
            boulder_at(img, bx, by - 3)
        # the twisted rope round the axle, and the winch rope pulling the arm down (loaded)
        for x, y in ell(px_, py_, 3.4, 4.2):
            img.put(x, y, ROPE_L if (x - px_) + (y - py_) < -2 else ROPE_D if (y - py_) > 2 else ROPE)
        for y in range(py_ - 3, py_ + 4, 2):
            img.put(px_ - 2, y, ROPE_D)
            img.put(px_ + 1, y + 1, ROPE_D)
        paint(img, rect(6, fy - 5, 10, fy - 2), WOOD_D)                     # the winch at the back, its crank
        paint(img, rect(7, fy - 4, 9, fy - 3), ROPE)
        img.put(11, fy - 4, IRON)
        img.put(12, fy - 5, IRON_L)
        if not fired:
            for i in range(0, 4):
                img.put(8 + i // 2, fy - 6 - i, ROPE_D)
    paint(img, {(px_, py_), (px_ - 1, py_), (px_, py_ - 1), (px_ - 1, py_ - 1)}, IRON)
    img.put(px_ - 1, py_ - 1, IRON_L)
    if stage == 2:
        rope_coil(img, 48, g - 1)
    return outline(img)


def boulder(turn=0):
    """The boulder in flight (8 x 8): `turn` 1 for a quarter turned (it tumbles)."""
    img = Img(10, 10)
    boulder_at(img, 5, 5, turn)
    return fit(outline(img))[0]


# ============================================================================================ the map
W, H = 480, 560
VIEW = (124, 200)                       # what a screen shows of it at least: the Plaza's scale (the River's)
CORE = (24, 40, W - 24, H - 12)         # every place is in here
GIANT = (240, 172)                      # the Moss Giant's feet: the page draws it there (84 x 96, centred on x)
DAIS = (146, 130, 336, 200)             # the dais's top: x0, y0, x1, y1 (its face under it, FACE high)
FACE = 12
STAIRS = (190, 290)                     # the wide steps down from it: x0, x1 (a cheek wall outside each)
CHEEK = 8
STEP, STEPS = 9, 4                      # each a tread 6 deep and a riser 3 high
FOOT_Y = DAIS[3] + 1 + STEP * STEPS     # the floor at the steps' foot
POOL = (90, 150, 44, 19)                # the waterfall's pool: its middle and radii
FALL = (72, 94)                         # the waterfall: from x0 to x1, from the rim down to the pool
NICHE = (240, 92, 50, 38)               # the arch in the back cliff behind the Giant: middle of its round top, outer and inner radius
WAY = ((240, FOOT_Y), (240, 300), (238, 380), (241, 450), (240, 516))      # the old paved way, the steps to the River's stairs
UP = (212, 268, 520)                    # the stairs up to the River: x0, x1, and where they start (on to the picture's foot)
SIDE = tuple((round((1 - t) ** 2 * 236 + 2 * (1 - t) * t * 138 + t * t * 122), round((1 - t) ** 2 * 470 + 2 * (1 - t) * t * 474 + t * t * 504)) for t in (i / 10 for i in range(11))) + ((122, 530), (122, H))      # the path to the way out
MAT_AT = (110, 512)                     # the way out, on it
SPAWN = (240, 504)

FLOOR, FLOOR_L, FLOOR_LL, FLOOR_D, FLOOR_DD = hx('#3d7a39'), hx('#478a3e'), hx('#5c9e44'), hx('#356d36'), hx('#28562c')
POOL_C = (blend(WATER, '#1f4a2a', .22), blend(WATER_D, '#173a24', .3), blend(WATER_L, WATER, .35))


def top_rim(x):
    """The back cliff's top: where the wood above ends."""
    return round(34 + 3 * math.sin(x / 23 + 1) + 2 * math.sin(x / 7.3))


def left_rim(y):
    return round(20 + 4 * math.sin(y / 41) + 2 * math.sin(y / 13 + 2))


def right_rim(y):
    return round(W - 21 - 4 * math.sin(y / 37 + 1) - 2 * math.sin(y / 11))


def bottom_rim(x):
    return round(H - 16 + 2 * math.sin(x / 19) + 1.5 * math.sin(x / 7))


def back_foot(x):
    """Where the back cliff meets the valley's floor (the dais's back, the pool)."""
    return round(124 + 3 * math.sin(x / 29) + 2 * math.sin(x / 9 + 1))


def left_foot(y):
    """The left wall's foot: the floor starts east of it."""
    return left_rim(y) + round(26 + 7 * math.sin(y / 53 + 1) + 3 * math.sin(y / 17))


def right_foot(y):
    return right_rim(y) - round(26 + 7 * math.sin(y / 47) + 3 * math.sin(y / 19 + 1))


def hole():
    """Everything inside the valley's rim: cliffs and floor."""
    return {(x, y) for y in range(H) for x in range(W)
            if left_rim(y) <= x <= right_rim(y) and top_rim(x) <= y <= bottom_rim(x)}


def back_face():
    return {(x, y) for x, y in hole() if y <= back_foot(x)}


def walls():
    """The two side walls' faces: (left, right)."""
    h_ = hole()
    left = {(x, y) for x, y in h_ if x <= left_foot(y)}
    right = {(x, y) for x, y in h_ if x >= right_foot(y)}
    return left, right


def valley_floor():
    """The floor between the walls and under the back cliff (the dais and the pool are on it)."""
    left, right = walls()
    return hole() - back_face() - left - right


def dais_top():
    x0, y0, x1, y1 = DAIS
    return poly([(x0 + 3, y0 - 6), (x1 - 3, y0 - 6), (x1 + 1, y0 + 6), (x1 + 1, y1), (x0 - 1, y1), (x0 - 1, y0 + 6)])


def dais_face():
    x0, _, x1, y1 = DAIS
    return rect(x0 - 1, y1 + 1, x1 + 1, y1 + FACE) - rect(STAIRS[0] - CHEEK, y1 + 1, STAIRS[1] + CHEEK, y1 + FACE)


def stairs():
    return rect(STAIRS[0], DAIS[3] + 1, STAIRS[1], FOOT_Y - 1)


def cheeks():
    """The cheek walls each side of the steps: (left, right)."""
    y0 = DAIS[3] - 3
    return (rect(STAIRS[0] - CHEEK, y0, STAIRS[0] - 1, FOOT_Y + 1), rect(STAIRS[1] + 1, y0, STAIRS[1] + CHEEK, FOOT_Y + 1))


def pool():
    cx, cy, rx, ry = POOL
    return ell(cx, cy, rx, ry)


def masonry(region, seed, course=(14, 22), width=(20, 44), light=lambda y: 0, jag=3.0):
    """Big blocks of stone filling `region`, laid in rough courses: [(polygon, light)] for blocks()."""
    rnd = lcg(seed)
    xs, ys = [x for x, _ in region], [y for _, y in region]
    x0, x1, y0, y1 = min(xs), max(xs), min(ys), max(ys)
    parts = []
    y = y0 - 6
    while y <= y1:
        h_ = course[0] + int(next(rnd) * (course[1] - course[0] + 1))
        x = x0 - int(next(rnd) * width[1])
        while x <= x1:
            w_ = width[0] + int(next(rnd) * (width[1] - width[0] + 1))
            j = [(next(rnd) - .5) * jag for _ in range(8)]
            pts = [(x + j[0], y + j[1]), (x + w_ * .5, y + j[2] * .6), (x + w_ + j[3], y + j[4]), (x + w_ + j[5], y + h_ + j[6]), (x + j[7], y + h_ + j[0] * .5)]
            parts.append((pts, light(y + h_ / 2)))
            x += w_
        y += h_
    return parts


def columns(region, seed, width=(10, 26), cut=(14, 34), light=lambda y: 0, jag=2.4):
    """Rock in tall columns, as the outpost's cliff (world.py rock_wall): each column split across here and there by
    a slanting crack: [(polygon, light)] for blocks()."""
    rnd = lcg(seed)
    xs, ys = [x for x, _ in region], [y for _, y in region]
    x0, x1, y0, y1 = min(xs), max(xs), min(ys), max(ys)
    parts = []
    x = x0 - 3
    while x <= x1:
        w_ = width[0] + int(next(rnd) * (width[1] - width[0] + 1))
        y = y0 - 6 + int(next(rnd) * 8)
        tilt = (next(rnd) - .5) * 6
        while y <= y1:
            h_ = cut[0] + int(next(rnd) * (cut[1] - cut[0] + 1))
            t2 = (next(rnd) - .5) * 6
            j = [(next(rnd) - .5) * jag for _ in range(4)]
            pts = [(x + j[0], y - tilt / 2), (x + w_ + j[1], y + tilt / 2), (x + w_ + j[2], y + h_ + t2 / 2), (x + j[3], y + h_ - t2 / 2)]
            parts.append((pts, light(y + h_ / 2)))
            y += h_
            tilt = t2
        x += w_
    return parts


def boulder_shape(cx, cy, rx, ry, seed):
    """A rough rounded rock: an egg with its bottom flattened and its rim knocked about."""
    rnd = lcg(seed)
    pts = []
    for i in range(14):
        a = i / 14 * math.tau
        r = 1 + (next(rnd) - .5) * .22
        x, y = cx + math.cos(a) * rx * r, cy + math.sin(a) * ry * r
        pts.append((x, min(y, cy + ry * .72)))
    return poly(pts)


def rock_mass(img, m, cx, cy, rx, ry, light=0, moss=.45, seed=0):
    """A boulder's pixels painted: lit toward the top left, dark to the bottom right; moss over its top."""
    for x, y in m:
        nx, ny = (x + .5 - cx) / rx, (y + .5 - cy) / ry
        v = -(nx * .55 + ny * .85)
        k = 3 + light + (2 if v > .55 else 1 if v > .15 else 0 if v > -.35 else -1)
        if (x * 7 + y * 13) % 29 == 0:
            k -= 1
        img.put(x, y, ramp(k))
    tops = {}
    for x, y in m:
        tops[x] = min(tops.get(x, y), y)
    for x, t in tops.items():
        nx = (x + .5 - cx) / rx
        d = round((1 - nx * nx) * ry * moss * (1.2 if nx < .3 else .8) + noise(x, cy, 5, seed) * 2)
        for j in range(max(0, d)):
            if (x, t + j) in m:
                img.put(x, t + j, MOSS[3] if j == 0 and (x + seed) % 3 else MOSS[4] if j == 0 else MOSS[2] if j < d - 1 else MOSS[1])
        if d > 1 and (x * 3 + seed) % 7 == 0:
            drip(img, x, t + d, 2 + (x + seed) % 4, seed)
    for x, y in edge(m, 0, 1) | edge(m, 1, 0):
        img.put(x, y, SEAM)


def vine(img, x, y, n, seed=0, clip=None):
    """A vine hanging down from (x, y), `n` long: a dark stem, leaves either side, lit on the left."""
    rnd = lcg(seed + 77)
    sway = 0
    for j in range(n):
        if next(rnd) < .25:
            sway += 1 if next(rnd) < .5 else -1
            sway = max(-1, min(1, sway))
        px_ = x + sway
        if clip is not None and (px_, y + j) not in clip:
            break
        img.put(px_, y + j, LEAF_DD)
        if j % 3 == 1:
            img.put(px_ - 1, y + j, LEAF_L)
            img.put(px_ - 1, y + j - 1, LEAF)
        elif j % 3 == 2 and next(rnd) < .7:
            img.put(px_ + 1, y + j, LEAF)
            img.put(px_ + 1, y + j + 1, LEAF_D)
    img.put(x + sway, y + n, LEAF)


def root(img, x, y, n, seed=0):
    """A root hanging over the cliff's edge: brown, thinning."""
    rnd = lcg(seed + 31)
    for j in range(n):
        if next(rnd) < .3:
            x += 1 if next(rnd) < .5 else -1
        img.put(x, y + j, WOOD_D if j < n * .6 else WOOD_DD)
        if j < n // 3:
            img.put(x + 1, y + j, WOOD_DD)


def floor_paint(g, region, seed=3):
    """The valley's floor: deep moss, lighter cushions of it, darker hollows; small tufts, clover and flowers."""
    rnd = lcg(seed)
    for x, y in region:
        n, m = noise(x, y, 31, seed), noise(x, y, 8, seed + 1)
        v = n * .75 + m * .25
        c = FLOOR
        if v > .7:
            c = FLOOR_L
        elif v > .66:
            c = FLOOR_L if (x + y) % 2 == 0 else FLOOR
        elif v < .27:
            c = FLOOR_D
        elif v < .31:
            c = FLOOR_D if (x + y) % 2 == 0 else FLOOR
        g.put(x, y, c)
    for x, y in sorted(region):
        r = next(rnd)
        if r < .012 and (x, y - 1) in region and (x, y + 1) in region:          # a tuft
            g.put(x, y, FLOOR_LL)
            g.put(x, y - 1, MOSS[4] if r < .004 else FLOOR_LL)
            g.put(x + 1, y, FLOOR_DD)
        elif r < .016:                                                       # clover
            g.put(x, y, FLOOR_L)
            g.put(x + 1, y, FLOOR_L)
            g.put(x, y + 1, FLOOR_D)
        elif r < .0175:                                                      # a flower: white, yellow or pink
            g.put(x, y, hx(('#f8f0f0', '#ffe07a', '#f0a0d8')[int(next(rnd) * 3)]))
            g.put(x, y + 1, FLOOR_DD)
        elif r < .0185:
            g.put(x, y, FLOOR_DD)                                            # a dark speck


def near(region, d):
    """How far each pixel of a region is from its edge, up to d: {pixel: distance}."""
    out = {}
    front = {p for p in region if any((p[0] + dx, p[1] + dy) not in region for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)))}
    for p in front:
        out[p] = 1
    k = 1
    while front and k < d:
        k += 1
        nxt = set()
        for x, y in front:
            for q in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
                if q in region and q not in out:
                    out[q] = k
                    nxt.add(q)
        front = nxt
    return out


def slabs(g, region, size=(22, 12), seed=4, light=4, moss=.35, lose=(), stagger=True):
    """Big paving slabs lying over a region, a giant's paving, seen from above: each a flat stone (a shade lighter
    or darker than the next), thin dark joints, worn here and there; moss in the joints and over corners, as cushions;
    `lose`: slabs gone (the earth under them). Returns (owner: pixel -> slab, the slabs gone)."""
    rnd = lcg(seed)
    xs, ys = [x for x, _ in region], [y for _, y in region]
    x0, y0 = min(xs), min(ys)
    owner = {}
    for x, y in region:
        row = (y - y0) // size[1]
        off = ((row * 7) % size[0] + (row % 2) * size[0] // 2) % size[0] if stagger else 0
        col_ = (x - x0 + off) // size[0]
        owner[(x, y)] = (row, col_)
    ids = sorted(set(owner.values()))
    tone = {i: light + (1 if next(rnd) < (.22 if stagger else .1) else -1 if next(rnd) < (.3 if stagger else .14) else 0) for i in ids}
    gone = {ids[int(k * len(ids)) % len(ids)] for k in lose}
    for (x, y), i in owner.items():
        if i in gone:
            continue
        k = tone[i]
        right, down = owner.get((x + 1, y)) not in (i, None), owner.get((x, y + 1)) not in (i, None)
        left, up = owner.get((x - 1, y)) not in (i, None), owner.get((x, y - 1)) not in (i, None)
        if right or down:
            g.put(x, y, ramp(k - 2) if stagger is False and (x + y) % 2 else ramp(k - 3) if stagger else ramp(k - 1))
            continue
        if (left or up) and (x + y) % 3 == 0:
            k += 1                                                         # (a worn edge catching the light)
        if (x * 7 + y * 13) % 37 == 0:
            k -= 1
        elif (x * 11 + y * 5) % 41 == 0:
            k += 1
        g.put(x, y, ramp(k))
    for (x, y), i in owner.items():
        if i in gone:
            continue
        joint = any(owner.get(q) not in (i, None) for q in ((x + 1, y), (x, y + 1), (x - 1, y), (x, y - 1)))
        r = noise(x, y, 13, seed + 3) * .75 + noise(x, y, 4, seed + 4) * .25
        if r < moss * .55:
            g.put(x, y, MOSS[3] if r < moss * .25 and (x + y) % 2 else MOSS[2] if r < moss * .45 else MOSS[1])
        elif joint and r < moss + .12:
            g.put(x, y, MOSS[2] if (x + y) % 2 else MOSS[1])
    return owner, gone


def stone_steps(g, x0, x1, y0, n, step, tread, seed=6):
    """Steps going down toward us: each a lit tread, its nosing lit brighter, and a riser under it in shade."""
    rnd = lcg(seed)
    for i in range(n):
        ty = y0 + i * step
        for x in range(x0, x1 + 1):
            joint = (x - x0 + i * 9) % 26 == 0
            for y in range(ty, ty + tread):
                k = 5 if y == ty else 4
                if joint:
                    k = 1
                elif (x * 5 + y * 3) % 23 == 0:
                    k -= 1
                g.put(x, y, ramp(k))
            for y in range(ty + tread, ty + step):
                k = 2 if y < ty + step - 1 else 0
                if joint:
                    k = 0
                g.put(x, y, ramp(k) if y < ty + step - 1 else SEAM)
        # wear: the middle of each tread a shade lighter, chips out of the nosing, moss in the corners
        for x in range(x0 + 6, x1 - 5):
            if noise(x, ty, 7, seed + i) > .62:
                g.put(x, ty + 2, ramp(5))
        for _ in range(3):
            cx = x0 + 4 + int(next(rnd) * (x1 - x0 - 8))
            for dx in range(int(2 + next(rnd) * 3)):
                g.put(cx + dx, ty, ramp(2))
                g.put(cx + dx, ty + 1, ramp(3))
        for x in list(range(x0, x0 + 3 + i % 3)) + list(range(x1 - 2 - (i + 1) % 3, x1 + 1)):
            for y in range(ty, ty + tread - 1):
                if (x + y) % 2 == 0 or x in (x0, x1):
                    g.put(x, y, MOSS[2] if y > ty else MOSS[3])


def niche(g):
    """The arch cut in the back cliff behind the Giant: a frame of wedge stones round a dark recess, a rune on its
    keystone and down its jambs, moss over it."""
    cx, cy, ro, ri = NICHE
    foot = DAIS[1] - 2

    def arch(r):
        return {(x, y) for x, y in ell(cx, cy, r) if y <= cy} | rect(round(cx - r), cy, round(cx + r) - 1, foot)
    outer, inner = arch(ro), arch(ri)
    ring = outer - inner
    parts = []
    n = 9
    for i in range(n):                                                   # the wedges round the top
        a0, a1 = math.pi + i * math.pi / n, math.pi + (i + 1) * math.pi / n
        pts = [(cx + math.cos(a0) * (ri - 1), cy + math.sin(a0) * (ri - 1)), (cx + math.cos(a0) * (ro + 1), cy + math.sin(a0) * (ro + 1)),
               (cx + math.cos((a0 + a1) / 2) * (ro + 1.5), cy + math.sin((a0 + a1) / 2) * (ro + 1.5)),
               (cx + math.cos(a1) * (ro + 1), cy + math.sin(a1) * (ro + 1)), (cx + math.cos(a1) * (ri - 1), cy + math.sin(a1) * (ri - 1))]
        parts.append((pts, 1 if i == n // 2 else 0))
    for side in (-1, 1):                                                  # the jambs, in blocks
        xa, xb = (cx - ro - 1, cx - ri + 1) if side < 0 else (cx + ri - 1, cx + ro + 1)
        y = cy
        for hh in (11, 13, 10, 14):
            parts.append(([(xa, y), (xb, y), (xb, y + hh), (xa, y + hh)], 0))
            y += hh
    face, owner, masks = blocks(g.w, g.h, parts, clip=ring)
    for x, y in ring:
        if face.get(x, y)[3]:
            g.put(x, y, face.get(x, y))
    # the recess: dark, its back wall of blocks just seen
    for x, y in inner:
        row = (y - (cy - ri)) // 12
        seam = (y - (cy - ri)) % 12 == 0 or (x - cx + row * 9) % 23 == 0
        depth = (y - (cy - ri)) / (foot - (cy - ri))                     # (darker up under the arch, as deep as it goes)
        k = 0 if depth < .25 else 1
        if .25 <= depth < .4 and (x + y) % 2:
            k = 0
        g.put(x, y, SEAM if seam and k else ramp(k))
    for x, y in edge(inner, 0, -1) | edge(inner, -1, 0):
        g.put(x, y, SEAM)
    # runes: one on the keystone, a line down each jamb (the Giant's teal)
    kx, ky = cx, cy - (ri + ro) / 2
    glyph = [(0, -3), (0, -2), (-1, -1), (1, -1), (0, -1), (-2, 0), (2, 0), (0, 0), (0, 1), (-1, 2), (1, 2)]
    for dx, dy in glyph:
        g.put(round(kx) + dx, round(ky) + dy + 1, RUNE[2] if (dx, dy) in ((0, -1), (0, 0)) else RUNE[1])
    for side in (-1, 1):
        x = cx + side * (ri + ro) / 2
        for y in range(cy + 4, foot - 4, 7):
            for dx, dy in ((0, 0), (0, 1), (-1, 2), (1, 2), (0, 3)):
                g.put(round(x) + dx, y + dy, RUNE[1] if dy != 1 else RUNE[2])
    for i, m in enumerate(masks[:n]):
        if m:
            moss_top(g, m, 2 if i in (3, 4, 5) else 1, seed=i + 90)
    for x, dl in ((cx - 30, 6), (cx - 12, 9), (cx + 6, 5), (cx + 24, 8)):
        drip(g, x, cy - round(math.sqrt(max(0, ri * ri - (x - cx) ** 2))) + 1, dl, x)
    return outer


def groove(g):
    """Where the waterfall comes down the cliff: the rock dark and wet, the moss bright beside it."""
    x0, x1 = FALL
    for x in range(x0 - 3, x1 + 4):
        for y in range(top_rim(x) - 1, back_foot(x) + 2):
            inside = x0 <= x <= x1
            if inside:
                g.put(x, y, blend(g.get(x, y), '#16232e', .55))
            elif (x + y) % 2 == 0:
                g.put(x, y, MOSS[3] if y % 3 else MOSS[2])


def water(g, m, seed=1):
    """Still water: deep in the middle, lighter toward its rim, the sky's light glinting."""
    deep, mid, lit = POOL_C
    rim = near(m, 4)
    for x, y in m:
        d = rim.get((x, y), 5)
        c = mid if d >= 4 else blend(mid, deep, .0) if d >= 2 else deep
        if d >= 4 and noise(x, y, 9, seed) > .64:
            c = blend(mid, lit, .35) if (x + y) % 2 else mid
        g.put(x, y, c)
    for x, y in edge(m, 0, -1):                                           # the far bank's shade on the water
        for k in range(1, 3):
            if (x, y + k) in m:
                g.put(x, y + k, deep)


def pool_and_rim(g):
    m = pool()
    water(g, m)
    cx, cy, rx, ry = POOL
    # lily pads and a glint or two
    for px_, py_, r in ((cx + 22, cy + 6, 2.6), (cx + 28, cy + 2, 2.0), (cx - 20, cy + 8, 2.2)):
        pad = ell(px_, py_, r, r * .7)
        paint(g, pad, LEAF)
        paint(g, edge(pad, 0, 1), LEAF_D)
        g.put(round(px_) - 1, round(py_) - 1, LEAF_L)
        g.put(round(px_), round(py_), POOL_C[1])
    for x, y in ((cx - 6, cy + 3), (cx - 5, cy + 3), (cx + 8, cy + 9), (cx + 9, cy + 9), (cx + 14, cy - 2)):
        g.put(x, y, POOL_C[2])
    # mossy stones along its near rim
    rnd = lcg(9)
    for a in range(10, 171, 14):
        t = math.radians(a)
        sx, sy = cx + math.cos(t) * (rx + 1), cy + math.sin(t) * (ry + 1)
        r = 2.4 + next(rnd) * 1.6
        st = boulder_shape(sx, sy, r * 1.3, r, a)
        rock_mass(g, st, sx, sy, r * 1.3, r, light=0, moss=.5, seed=a)
        BLOCKED.update(st)
    for x, y, s in ((cx - rx + 2, cy + 6, 7), (cx + rx - 4, cy + 10, 8), (cx - rx + 14, cy + ry + 3, 4)):
        fern(g, round(x), round(y), s, .9)


def dais(g):
    """The Giant's dais: big slabs, a ring of runes under its feet, its face of blocks, the wide steps down."""
    x0, y0, x1, y1 = DAIS
    top = dais_top()
    slabs(g, top, size=(19, 15), seed=4, light=4, moss=.42, lose=(.31, .73), stagger=False)
    # the ring of runes round the Giant's feet (half hidden by the Giant)
    gx, gy = GIANT
    ring = ell(gx, gy - 4, 36, 14) - ell(gx, gy - 4, 33.5, 12)
    for i, (x, y) in enumerate(sorted(ring)):
        a = math.degrees(math.atan2(y - gy + 4, x - gx)) % 360
        if int(a / 15) % 4 == 3:
            continue
        g.put(x, y, RUNE[1] if (x + y) % 3 else RUNE[0])
    for a in range(0, 360, 45):
        t = math.radians(a + 20)
        x, y = round(gx + math.cos(t) * 38.5), round(gy - 4 + math.sin(t) * 15.5)
        for dx, dy, c in ((0, -1, RUNE[1]), (-1, 0, RUNE[1]), (0, 0, RUNE[2]), (1, 0, RUNE[1]), (0, 1, RUNE[0])):
            g.put(x + dx, y + dy, c)
    # its edges: a dark line round the top's sides, the face under its front
    for x, y in edge(top, -1, 0) | edge(top, 1, 0):
        g.put(x, y, SEAM)
    face = dais_face()
    parts = []
    x = x0 - 1
    rnd = lcg(14)
    while x <= x1 + 1:
        w_ = 14 + int(next(rnd) * 12)
        parts.append(([(x, y1 + 1), (x + w_, y1 + 1), (x + w_, y1 + FACE), (x, y1 + FACE)], 0))
        x += w_
    img, _, masks = blocks(g.w, g.h, parts, clip=face)
    for p in face:
        if img.get(*p)[3]:
            g.put(*p, img.get(*p))
    for x, y in edge(top, 0, 1):
        if (x, y + 1) in face or (x, y + 2) in face:
            g.put(x, y, ramp(6) if x % 5 else ramp(5))
    for x in range(x0 - 1, x1 + 2):
        if (x, y1 + 1) in face:
            g.put(x, y1 + FACE + 1, SEAM)
            if noise(x, 0, 6, 5) > .55:
                g.put(x, y1 + 1, MOSS[3])
                g.put(x, y1 + 2, MOSS[2])
                if x % 7 == 0:
                    drip(g, x, y1 + 3, 3 + x % 4, x)
    # the steps, and a cheek wall each side, stepping down with them
    stone_steps(g, STAIRS[0], STAIRS[1], y1 + 1, STEPS, STEP, 6)
    for cheek, sx in zip(cheeks(), (STAIRS[0] - CHEEK, STAIRS[1] + 1)):
        parts = []
        for i in range(STEPS + 1):
            yt = y1 - 3 + i * STEP
            parts.append(([(sx, yt), (sx + CHEEK, yt), (sx + CHEEK, yt + STEP), (sx, yt + STEP)], 1 if i == 0 else 0))
        img, _, masks = blocks(g.w, g.h, parts, clip=cheek)
        for p in cheek:
            if img.get(*p)[3]:
                g.put(*p, img.get(*p))
        for i, m in enumerate(masks):
            if m:
                ys = min(y for _, y in m)
                for x in range(sx, sx + CHEEK):
                    g.put(x, ys, ramp(6))
                    g.put(x, ys + 1, ramp(5))
                    if (x + i) % 3 == 0:
                        g.put(x, ys, MOSS[3])
        for x in range(sx, sx + CHEEK):
            g.put(x, FOOT_Y + 2, SEAM)
    # the right cheek's top block broken off along a slant: the dais's paving where it stood, bare stone under the break
    sx = STAIRS[1] + 1
    for x in range(sx, sx + CHEEK):
        for y in range(y1 - 3, y1 + 2 + (x - sx) // 2):
            g.put(x, y, ramp(4) if y > y1 else g.get(x - 20, y))
    return top


def paved_way(g):
    """The old paved way down the valley: small slabs, many lost, moss between, the moss taking it at its sides."""
    m = stroke(WAY, 17)
    m = {(x, y) for x, y in m if FOOT_Y + 1 <= y < UP[2] - 1 and noise(x, y, 6, 31) * 9 + abs(x - 240) < 19}
    owner, gone = slabs(g, m, size=(15, 10), seed=21, light=3, moss=.45, lose=(.05, .13, .2, .31, .38, .47, .55, .61, .72, .79, .88, .95))
    for (x, y), i in owner.items():
        if i in gone:
            r = noise(x, y, 4, 7)
            g.put(x, y, MUD_D if r < .12 else MUD if r < .2 else FLOOR_D if r < .5 else FLOOR if r < .8 else FLOOR_L)
    for (x, y), i in owner.items():
        if i in gone and (x, y - 1) in owner and owner[(x, y - 1)] not in gone:
            g.put(x, y, SEAM)
    return m


def river_stairs(g):
    """The stairs up to the River: going up south out of the valley between two mossy cheek walls, into the wood
    (each tread a little lighter than the one below it: higher, nearer the light; the wood's shade over the last)."""
    x0, x1, y0 = UP
    n = 0
    y = y0
    rnd = lcg(17)
    while y < H - 1:
        for t in range(6):
            yy = y + t
            if yy >= H - 1:
                break
            for x in range(x0 + 6, x1 - 5):
                k = 5 if t == 0 else 4 if t < 4 else 3
                if (x - x0 + n * 11) % 19 == 0 and t:
                    k = 2
                if t == 5:
                    k = 2
                c = ramp(min(6, k + (1 if n >= 2 and t == 0 else 0)))
                if noise(x, yy, 5, 40 + n) < .22 and t:
                    c = MOSS[2] if (x + yy) % 2 else MOSS[1]
                g.put(x, yy, c)
        y += 6
        n += 1
    for side in (0, 1):                                                   # the cheek walls: blocks, moss on them
        sx = x0 if side == 0 else x1 - 5
        y = y0 - 4
        while y < H - 1:
            hh = 7 + int(next(rnd) * 6)
            for yy in range(y, min(H - 1, y + hh)):
                for x in range(sx, sx + 6):
                    k = 5 if yy == y else 4 if x == sx else 3 if x < sx + 4 else 2
                    if yy == y + hh - 1:
                        k = 1
                    g.put(x, yy, ramp(k))
            for x in range(sx, sx + 6):
                if (x + y) % 3:
                    g.put(x, y, MOSS[3])
                if (x + y) % 4 == 0:
                    g.put(x, y + 1, MOSS[2])
            y += hh
        for yy in range(y0 - 4, H - 1):
            g.put(sx - 1 if side == 0 else sx + 6, yy, SEAM)
    for x in range(x0 + 6, x1 - 5):                                       # the valley's floor runs up to its first step
        g.put(x, y0 - 1, SEAM if x % 9 else MOSS[1])
    for yy in range(bottom_rim(240) - 6, H - 1):                          # the wood's shade over its top
        for x in range(x0, x1 + 1):
            k = (yy - (bottom_rim(240) - 6)) / 10
            if (x + yy) % 2 == 0 or k > .5:
                g.put(x, yy, blend(g.get(x, yy), '#10291c', min(.75, .25 + k * .5)))


def dress(g, free, seed=8, snow=False):
    """Small things on the valley's floor, where nothing else is: ferns, toadstools in twos and threes, bits of
    broken stone with moss on them, puddles of rain with the sky in them."""
    rnd = lcg(seed)
    pts = sorted(free)
    taken = set()

    def room(x, y, r):
        return all((x + dx, y + dy) in free and (x + dx, y + dy) not in taken for dx in (-r, 0, r) for dy in (-r, 0, r))

    def mark(x, y, r):
        taken.update((x + dx, y + dy) for dx in range(-r, r + 1) for dy in range(-r, r + 1))

    def some(n, r, draw):
        tries = 0
        while n and tries < 4000:
            tries += 1
            x, y = pts[int(next(rnd) * len(pts))]
            if room(x, y, r):
                draw(x, y)
                mark(x, y, r + 3)
                n -= 1

    def puddle(x, y):
        rx, ry = 5 + next(rnd) * 4, 2.2 + next(rnd) * 1.2
        m = ell(x, y, rx, ry)
        for px_, py_ in m:
            g.put(px_, py_, POOL_C[0] if (px_, py_ - 1) in m else POOL_C[1])
        for px_, py_ in edge(m, 0, 1):
            g.put(px_, py_ + 1, FLOOR_L)
        g.put(x - 2, y, POOL_C[2])
        g.put(x - 1, y, POOL_C[2])
        g.put(x + 2, y + 1, blend(POOL_C[2], POOL_C[0], .4))

    def rubble(x, y):
        r = 1.6 + next(rnd) * 1.8
        m = boulder_shape(x, y, r * 1.3, r, x * 7 + y)
        rock_mass(g, m, x, y, r * 1.3, r, light=0, moss=.6, seed=x)

    def shrooms(x, y):
        shroom(g, x, y, next(rnd) < .5)
        shroom(g, x + 3, y + 1)
        if next(rnd) < .5:
            shroom(g, x - 3, y + 2)

    some(5, 7, puddle)
    some(26, 3, rubble)
    if snow:                                       # (the same draws, so the same stones lie in the same places)
        some(46, 5, lambda x, y: next(rnd))
        some(14, 3, lambda x, y: (next(rnd), next(rnd)))
        return
    some(46, 5, lambda x, y: fern(g, x, y, x * 3 + y, .7 + next(rnd) * .6))
    some(14, 3, shrooms)


BEYOND_STONE = dict(width=(8, 18), cut=(10, 24), light=lambda y: -1)      # the rock round the valley: columns as the back cliff's, narrower, a step darker
BEYOND = set()                          # that rock's pixels, as land() paints it


def rock_tile(snow):
    """What fills the page past the picture (a screen wider than the valley): the dark of the seams between that
    rock's blocks, plain, so no pattern shows; the picture's outermost pixels are that too (land()), so the two meet
    with no line between them."""
    tile = Img(32, 32)
    for ty in range(32):
        tile.p[ty] = [SEAM] * 32
    return tile


def land(snow):
    """The ground and the layer that goes over the walkers, in one season. Returns them and the tile."""
    tile = rock_tile(snow)
    g, front = Img(W, H), Img(W, H)
    for y in range(H):
        for x in range(W):
            g.p[y][x] = tile.p[y % 32][x % 32]
    h_ = hole()
    floor = valley_floor()
    back = back_face()
    lwall, rwall = walls()
    BLOCKED.clear()

    if snow:
        snowfield(g, floor, 7)
    else:
        floor_paint(g, floor, 3)
    # (the walls' foot too, under their boulders: where none lies, the floor shows between them, never the wood; on
    # its own, so the floor's tufts and flowers stay where they were)
    walls_foot = (lwall | rwall) - back - floor
    if snow:
        snowfield(g, walls_foot, 8)
    else:
        floor_paint(g, walls_foot, 4)
    # beyond the rim: the rock the valley is cut into, the Giant's stone as in the back cliff, so nothing of a wood (or
    # of the page's tile) shows round it (the owner, 2026-12-30: "on the hollow i can still see the background"). The
    # stairs up to the River and the path out keep their ground down to the picture's foot.
    out_ground = {(x, y) for x, y in stroke_set(set(stroke(SIDE, 5)), 4) | rect(UP[0] - 6, UP[2], UP[1] + 6, H - 1)
                  if 0 <= x < W and 0 <= y < H and (x, y) not in h_}
    if snow:
        snowfield(g, out_ground, 9)
    else:
        floor_paint(g, out_ground, 5)
    BEYOND.clear()
    BEYOND.update((x, y) for y in range(H) for x in range(W) if (x, y) not in h_ and (x, y) not in out_ground)
    face, _, masks = blocks(W, H, columns(BEYOND, 37, **BEYOND_STONE), clip=BEYOND)
    g.paste(face)
    rnd = lcg(19)
    for i, m in enumerate(masks):
        if m and next(rnd) < .4:
            moss_top(g, m, 1 + int(next(rnd) * 2), seed=i + 50)
    # the back cliff: tall columns of the Giant's stone, lighter up where the sky reaches, darker down at its foot
    parts = columns(back, 11, width=(10, 24), cut=(16, 40), light=lambda y: 1 if y < 58 else 0 if y < 96 else -1)
    face, owner, masks = blocks(W, H, parts, clip=back)
    g.paste(face)
    rnd = lcg(12)
    for i, m in enumerate(masks):
        if m and next(rnd) < .55:
            moss_top(g, m, 1 + int(next(rnd) * 3), seed=i)
    for x, y in back:
        f = back_foot(x)
        if y > f - 20 and (x + y) % 2 == 0 or y > f - 7:
            c = g.get(x, y)
            g.put(x, y, blend(c, '#1a1020', .28 if y > f - 7 else .18))
    # the side banks: mossy boulders piled one before the other, down each side. Each whole, never cut: past the rim
    # one lies over the wood's edge, and the pile ends above the valley's foot (the last one flatter to fit). Each
    # one's pixels and base are kept (BOULDERS): nobody may stand where one in front of them would be under them.
    BOULDERS.clear()
    for side, region in (('l', lwall), ('r', rwall)):
        rnd = lcg(23 if side == 'l' else 29)
        y = 40
        while y < H - 10:
            big = next(rnd)
            ry = 7 + next(rnd) * 5 + (7 if big > .7 else 0)
            rx = 11 + next(rnd) * 8 + (9 if big > .7 else 0)
            if side == 'l':
                cx = left_foot(int(y)) - rx * .55 + (next(rnd) - .5) * 6
            else:
                cx = right_foot(int(y)) + rx * .55 + (next(rnd) - .5) * 6
            cx = max(cx, rx * 1.12 + 3) if side == 'l' else min(cx, W - 4 - rx * 1.12)      # (whole inside the picture)
            room = min(bottom_rim(x) for x in range(int(cx - rx), int(cx + rx) + 1)) - 2 - y
            if room < ry * .72:
                ry = room / .72
                if ry < 5:
                    break
            m = boulder_shape(cx, y, rx, ry, int(y * 7 + (side == 'r')))
            m = {(x, yy) for x, yy in m if 0 <= x < W and 0 <= yy < H and yy >= top_rim(x)}
            rock_mass(g, m, cx, y, rx, ry, light=-1 if side == 'l' else 0, seed=int(y))
            BLOCKED.update(m)
            BOULDERS.append((m, max(yy for _, yy in m)))
            y += ry * (1.1 + next(rnd) * .5)
    bank = set().union(*(m for m, _ in BOULDERS))
    # (one past the rim: outlined against the wood, as the rim is)
    for x, y in bank - h_:
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            q = (x + dx, y + dy)
            if q not in bank and q not in h_ and 0 <= q[0] < W and 0 <= q[1] < H:
                g.put(q[0], q[1], FAR_LINE)
    # the cliffs' feet: the floor darker against them
    dist = near(floor, 9)
    for (x, y), d in dist.items():
        if d < 9:
            g.put(x, y, blend(g.get(x, y), hx(winter.SNOW_DD) if snow else FLOOR_DD, (9 - d) / 9 * (.5 if snow else .6)))
    # the rim: a dark line where the wood stops, its leaves spilling over
    rim = {(x, y) for x, y in h_ if any((x + dx, y + dy) not in h_ for dx, dy in ((0, -1), (-1, 0), (1, 0)))} - bank
    paint(g, rim, FAR_LINE)
    before = Img(W, H)
    before.paste(g)
    # (no leaves spill over the back cliff's top: rock lies above it, as round the rest of the valley)
    leaf_px = [(x, y) for y in range(0, 60) for x in range(W) if g.p[y][x] != before.p[y][x]]
    niche(g)
    groove(g)
    pool_and_rim(g)
    dais(g)
    paved = paved_way(g)
    path_m = {(x, y) for x, y in stroke(SIDE, 5) if y < H - 2 and (x, y) not in paved}
    world_path(g, path_m)
    for x, y in path_m:
        g.put(x, y, blend(g.get(x, y), '#2a2418', .3))
    river_stairs(g)
    free = floor - stroke_set(set(paved) | path_m | stairs() | dais_top() | dais_face() | pool() | set(BLOCKED), 3)
    free -= rect(UP[0] - 4, UP[2] - 6, UP[1] + 4, H)
    free = {(x, y) for x, y in free if y < bottom_rim(x) - 6}
    dress(g, free, snow=snow)
    if snow:
        runes = set(RUNE)
        valley = h_ | path_m | rect(UP[0], UP[2], UP[1], H - 2) | out_ground
        rock = back | set(BLOCKED) | BEYOND
        g = winter.recolour(g, where=lambda x, y: (x, y) in valley and (x, y) not in rock and g.p[y][x] not in runes, grass='all')
        g = winter.recolour(g, where=lambda x, y: (x, y) in rock and g.p[y][x] not in runes)
        swap = {hx('#357c40'): hx('#f6f9fd'), hx('#2a6a3a'): hx('#d3deec'), hx('#215433'): hx('#7f9ab0')}
        for y in range(H):
            for x in range(W):
                c = g.p[y][x]
                if c in swap and (x, y) in valley | set():
                    g.p[y][x] = swap[c]
        for x, y in leaf_px:
            c = g.p[y][x]
            if c in swap:
                g.p[y][x] = swap[c]
    # (the outermost pixels: the tile's dark, as the seams between the rock's blocks)
    for x in range(W):
        g.p[0][x] = g.p[H - 1][x] = tile.p[0][x % 32]
    for y in range(H):
        g.p[y][0] = g.p[y][W - 1] = tile.p[y % 32][0]
    return g, front, tile


def _preview_land():
    g, front, tile = land(False)
    out = os.path.normpath(os.path.join(HERE, '..', '..', 'build', 'preview'))
    g.save(os.path.join(out, 'hollow-land.png'), 2)
    return os.path.join(out, 'hollow-land.png')


# ============================================================================== what stands in it
CAT_AT = (86, 196)                      # the catapult's canvas, top left (every stage the same size)
SLING = (CAT_AT[0] + CUP_UP[0], CAT_AT[1] + CUP_UP[1])          # where the boulder leaves the arm, thrown
LOAD = (CAT_AT[0] + CUP_REST[0], CAT_AT[1] + CUP_REST[1] - 3)   # the boulder's middle, loaded
RIVER_AT = (UP[0] - 1, UP[2] - 4)       # the stairs' foot, cut from the ground: the way up to the River
PLACES = (
    # id, name, sprite, at, spot, face
    ('catapult', 'Catapult', 'catapult-0', CAT_AT, (114, 250), 'up'),
    ('river', 'To the River', 'stairs', RIVER_AT, (240, 526), 'down'),
    ('map', 'Way out', 'exitmat', MAT_AT, (MAT_AT[0] + 12, MAT_AT[1] + 7), 'down'),
)
UNDER = {'river', 'map'}                # what lies on the ground: walkers are drawn over it
# the ruins and the trees: (sprite, the foot's middle (x, y)); their feet are solid
RUINS = (('hand', (96, 350)), ('palm', (374, 436)), ('crown', (386, 250)), ('pillar-0', (182, 300)), ('pillar-1', (300, 294)),
         ('pillar-2', (304, 404)), ('drum', (180, 412)), ('head', (352, 514)))
TREES = (('oak-0', 'big-oak-0', (70, 470)), ('oak-1', 'big-oak-1', (416, 340)), ('tree-0', 'tree-5', (420, 514)),
         ('tree-1', 'tree-2', (64, 254)), ('tree-2', 'tree-4', (420, 186)))
BUSHES = ((132, 286, 0), (346, 304, 3), (58, 400, 1), (424, 420, 2), (150, 470, 3), (284, 478, 0))
LAMPS = ((205, 514), (276, 514))        # a lantern each side of the stairs' foot (their feet)
TORCHES = ((150, 199), (331, 199))      # a fire bowl on each front corner of the dais (their feet)
SQUAD = ((-62, -14), (-72, 2), (-60, 18))       # where the squad stands to fight the Giant, from its feet
APPROACH = ((-58, 1), (58, 1))          # where the hero walks up to it, from its feet


def waterfall(frame, snow=False):
    """The River falling into the valley over the back cliff, foaming in the pool: four frames (one, frozen)."""
    x0, x1 = FALL
    top = min(top_rim(x) for x in range(x0, x1 + 1)) - 2
    bottom = POOL[1] - POOL[3] + 9
    w, h = x1 - x0 + 1 + 8, bottom - top + 1
    img = Img(w, h)
    # white, foam, light, water, deep
    cols = [hx('#f4fcff'), hx('#c8ecf8'), hx('#7cc8e4'), hx('#3f9cc0'), hx('#2a6f96')]
    if snow:
        cols = [hx('#ffffff'), hx('#e4f6ff'), hx('#b4def2'), hx('#86bfdc'), hx('#5f98bc')]
    rnd = lcg(5)
    phase = [int(next(rnd) * 16) for _ in range(w)]
    span = x1 - x0
    for x in range(4, w - 4):
        X = x0 + x - 4
        t = top_rim(X) - top
        a = (x - 4) / span                                                # 0 at its left edge, 1 at its right
        base = 3 if a < .1 or a > .86 else 2 if a < .3 or .55 < a < .7 else 3 if a > .7 else 2
        if a > .92:
            base = 4
        for y in range(t, h - 5):
            k = base
            if snow:
                if ((X * 5) % 7 + y // 11) % 5 == 0:
                    k -= 1
            else:
                ph = (y - frame * 4 + phase[x]) % 16
                if ph < 2:
                    k -= 2 if base == 2 else 1                            # a streak of foam, running down
                elif ph < 4:
                    k -= 1
                elif ph in (10, 11) and base < 4:
                    k += 1
            if y < t + 3:
                k = 1 if y == t else 2 if y == t + 1 else min(k, 2)       # the water bulging over the lip
            img.put(x, y, cols[max(0, min(4, k))])
    if snow:
        for i, x in enumerate(range(4, w - 4, 3)):                        # icicles hanging off its foot
            n = 3 + (x * 7) % 6
            for j in range(n):
                img.put(x, h - 5 + j - 2, cols[1] if j < n - 1 else cols[2])
        return outline(img, hx('#3c5e78'))
    rnd = lcg(31 + frame * 7)
    for _ in range(30):                                                    # the foam where it lands, churning
        fx = 1 + next(rnd) * (w - 2)
        fy = h - 9 + next(rnd) * 7
        r = 1 + next(rnd) * 2.4
        for px_, py_ in ell(fx, fy, r, r * .75):
            if 0 <= px_ < w and 0 <= py_ < h:
                img.put(px_, py_, cols[0] if (px_ * 3 + py_ + frame) % 4 else cols[1])
    for i in range(7):                                                     # spray thrown up off it
        sx = 1 + (i * 5 + frame * 3) % (w - 2)
        sy = h - 11 - (frame * 2 + i * 3) % 6
        img.put(sx, sy, cols[1])
    return outline(img, hx('#1d4a66'))


def brazier(frame=0, snow=False):
    """A fire bowl on a stone post: lights the dais at night (named a torch: js/ui/night.js lights and flickers it)."""
    im = Img(11, 24)
    post = rect(2, 11, 8, 23)
    for x, y in post:
        k = 5 if x == 2 else 4 if x < 5 else 3 if x < 8 else 2
        im.put(x, y, ramp(k))
    for x in range(1, 10):
        im.put(x, 23, ramp(2) if 1 < x < 9 else ramp(1))
        im.put(x, 22, ramp(3) if 1 < x < 9 else ramp(2))
    paint(im, rect(1, 22, 9, 23), ramp(3))
    im.put(1, 22, ramp(5))
    for x in range(2, 9):
        im.put(x, 11, ramp(5))
    paint(im, {(4, 15), (5, 16), (6, 15), (5, 14)}, RUNE[1])               # a rune cut in it
    im.put(5, 15, RUNE[2])
    paint(im, rect(0, 8, 10, 10), IRON_D)                                 # the bowl
    paint(im, rect(1, 8, 9, 8), IRON)
    im.put(1, 8, IRON_L)
    im.put(2, 8, IRON_L)
    if snow:
        for x in range(2, 9):
            im.put(x, 11, hx(SNOW_L))
    else:
        for x in range(3, 8, 2):
            im.put(x, 12, MOSS[3])
            im.put(x, 13, MOSS[2])
    h_, lean, w_ = ((6.4, -.6, 3.4), (7.4, .5, 3.0), (6.0, .9, 3.6))[frame]
    _flame(im, 5.5, 8, h_, lean, w_)
    return outline(im)


def torch_strip(snow=False):
    return strip([brazier(f, snow) for f in range(3)])


def mossy_tree(name, snow=False):
    """A tree of the Forest, old: moss hanging from its leaves' rim and up its trunk's shaded side."""
    import forest
    im = forest.edge_pic(name, snow).copy()
    if snow:
        return im
    rnd = lcg(sum(map(ord, name)))
    for x in range(im.w):
        col_ = [y for y in range(im.h) if im.p[y][x][3]]
        if not col_:
            continue
        # the bottom of the leaves in this column: the last leaf pixel above the trunk's height
        leaves = [y for y in col_ if winter.is_green(im.p[y][x])]
        if not leaves or next(rnd) > .34:
            continue
        y = max(leaves) + 1
        if y < im.h - 6:
            n = 2 + int(next(rnd) * 5)
            for j in range(n):
                if im.p[min(im.h - 1, y + j)][x][3] and not winter.is_green(im.p[min(im.h - 1, y + j)][x]) and j == 0:
                    pass
                im.put(x, y + j, MOSS[1] if j < n - 1 else MOSS[0])
    return im


def scene(snow, ground):
    """One season's places and props. In winter every picture has a name of its own ('<name>-winter')."""
    tag = '-winter' if snow else ''
    cold = (lambda im: winter.snowy(im, 2)) if snow else (lambda im: im)
    places = {}
    for pid, name, sprite, at, spot, face in PLACES:
        if pid == 'catapult':
            img = cold(catapult(0))
            fired = cold(catapult(3, True))
            top = next(y for y, r in enumerate(fired.p) if any(c[3] for c in r))
            p = {'name': name, 'sprite': sprite + tag, 'img': img, 'at': at, 'size': (img.w, img.h), 'base': at[1] + img.h - 1,
                 'spot': spot, 'face': face, 'label': (at[0] + img.w // 2, at[1] + top - 1),
                 'stages': [f'catapult-{i}{tag}' for i in range(4)], 'fire': f'catapult-fire{tag}',
                 'stage_imgs': [cold(catapult(i)) for i in range(4)], 'fire_img': fired}
        elif pid == 'river':
            img = crop(ground, at[0], at[1], UP[1] + 1, at[1] + 21)
            p = {'name': name, 'sprite': sprite + tag, 'img': img, 'at': at, 'size': (img.w, img.h), 'base': at[1], 'spot': spot,
                 'face': face, 'label': (at[0] + img.w // 2, at[1] - 1), 'to': 'river'}
        else:
            img = exitmat(ground, snow)
            p = {'name': name, 'sprite': sprite + tag, 'img': img, 'at': at, 'size': (img.w, img.h), 'base': at[1], 'spot': spot,
                 'face': face, 'label': (at[0] + img.w // 2, at[1] - 1)}
        places[pid] = p
    props = []

    def prop(sprite, img, at, frames=1, ms=0, foot=None):
        if frames == 1:
            img, at = fit(img, at)
        w = img.w // frames
        item = {'sprite': sprite + tag, 'img': img, 'at': at, 'size': (w, img.h), 'base': at[1] + img.h - 1 if foot is None else foot}
        if frames > 1:
            item.update(frames=frames, ms=ms)
        props.append(item)
        return item

    draw = {'hand': reaching_hand, 'palm': palm_hand, 'crown': crown, 'head': head, 'pillar-0': lambda: pillar(0, 36), 'pillar-1': lambda: pillar(1, 22),
            'pillar-2': lambda: pillar(2, 30), 'drum': lambda: drum(1)}
    for name, (x, y) in RUINS:
        im = draw[name]()
        im = winter.caps(winter.recolour(im, grass='all'), 2, rim=True) if snow else im
        prop(name, im, (x - im.w // 2, y - im.h + 1))
    for name, kind, (x, y) in TREES:
        im = mossy_tree(kind, snow)
        prop(name, im, (x - im.w // 2, y - im.h + 1))
    import forest
    for x, y, seed in BUSHES:
        im = forest.edge_pic(f'bush-{seed}', snow)
        prop(f'bush-{seed}', im, (x - im.w // 2, y - im.h + 1))
    for i, (x, y) in enumerate(LAMPS):
        im = lantern() if i == 0 else flip(lantern())
        prop('lantern' if i == 0 else 'lantern-r', cold(im), (x - im.w // 2, y - im.h + 1))
    for i, (x, y) in enumerate(TORCHES):
        im = torch_strip(snow)
        it = prop('torch', im, (x - im.w // 6, y - im.h + 1), frames=3, ms=170)
        if snow:
            it['sprite'] = 'torch-winter'
    fall = strip([waterfall(f) for f in range(4)]) if not snow else waterfall(0, True)
    x0 = FALL[0] - 4
    top = min(top_rim(x) for x in range(FALL[0], FALL[1] + 1)) - 2
    prop('waterfall', fall, (x0, top), frames=1 if snow else 4, ms=0 if snow else 140, foot=POOL[1] - POOL[3] + 4)
    return places, props


def exitmat(ground, snow):
    """The way out: the path itself where it leaves the valley, a few stones round it and an arrow cut in it,
    pointing out (as the Lake's). Cut from the ground it lies on, so it is the path to the pixel."""
    ax, ay = MAT_AT
    im = crop(ground, ax, ay, ax + 23, ay + 11)
    cut, lit, rim_ = (winter.SNOW_DD, SNOW_L, SNOW_D) if snow else (hx('#5a4630'), hx('#c8ad80'), DIRT_D)
    dither(im, rect(0, 0, 23, 11) - rect(1, 1, 22, 10), rim_)
    arrow = rect(11, 1, 12, 5) | {(x, y) for y, (a, b) in enumerate(((7, 16), (8, 15), (9, 14), (10, 13), (11, 12)), 5) for x in range(a, b + 1)}
    for x, y in arrow:
        if (x, y + 1) not in arrow:
            im.put(x, y + 1, lit)
    paint(im, arrow, cut)
    for x, y in ((0, 0), (22, 0), (0, 10), (22, 10)):                    # a stone at each corner
        paint(im, rect(x, y, x + 1, y + 1), ramp(3))
        im.put(x, y, hx(SNOW_L) if snow else ramp(5))
        im.put(x + 1, y + 1, ramp(1))
    return im


def shadows(g, places, props):
    """What stands in the valley throws a little shadow on its floor."""
    for p in list(places.values()) + props:
        s = p['sprite']
        if s.startswith(('exitmat', 'stairs', 'waterfall')):
            continue
        w = p['size'][0]
        if s.startswith(('oak', 'tree')):
            w = 16
        cast(g, p['at'][0] + p['size'][0] / 2 + 1.5, p['base'] + .5, w / 2 + 1, 2.6, .26)


def solid_feet(places, props):
    """Where nobody can stand: the foot of every thing standing, and the catapult."""
    solid = set()
    for p in props:
        s = p['sprite']
        if s.startswith('waterfall'):
            continue
        if s.startswith(('oak', 'tree')):
            cx = p['at'][0] + p['size'][0] // 2
            solid |= rect(cx - 5, p['base'] - 3, cx + 5, p['base'])
        elif s.startswith(('hand', 'palm', 'crown', 'head')):
            solid |= rect(p['at'][0] + 3, p['base'] - 7, p['at'][0] + p['size'][0] - 4, p['base'])
        else:
            solid |= rect(p['at'][0] + 1, p['base'] - 4, p['at'][0] + p['size'][0] - 2, p['base'])
    c = places['catapult']
    solid |= rect(c['at'][0] + 2, c['base'] - 9, c['at'][0] + c['size'][0] - 3, c['base'])
    return solid


def walkable():
    """Where feet may be: the valley's floor (not its pool, nor at its walls' rocks), the dais and its steps, the stairs'
    foot and the path to the way out."""
    floor = valley_floor()
    blocked = set(BLOCKED)
    ground = {p for p in floor if p not in blocked}
    ground -= {(x, y) for x, y in ground if y > bottom_rim(x) - 5}
    ground -= stroke_set(pool(), 4)
    ground -= dais_face() | cheeks()[0] | cheeks()[1]
    x0, y0, x1, y1 = DAIS
    ground -= rect(x0 - 2, y0 - 8, x1 + 2, y1)                           # (the dais's top: only inside its rim)
    ground |= {(x, y) for x, y in dais_top() if x0 + 1 <= x <= x1 - 1 and y0 - 2 <= y <= y1}
    ground |= stairs() | rect(STAIRS[0], DAIS[3], STAIRS[1], DAIS[3])
    ground |= rect(UP[0] + 6, UP[2] - 2, UP[1] - 6, UP[2] + 14)
    ground |= {(x, y) for x, y in stroke(SIDE, 5) if y <= MAT_AT[1] + 11}
    return ground


def stroke_set(m, r):
    """A set grown by r pixels all round."""
    out = set(m)
    for _ in range(r):
        out |= {(x + dx, y + dy) for x, y in out for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))}
    return out


BLOCKED = set()                         # the rocks along the walls and round the pool, as land() paints them
BOULDERS = []                           # the walls' boulders, as land() paints them: (pixels, base), north to south


FIGURE = (7, 21)                        # a walker's figure from its feet: this far either side, this high (the hero's, 14 x 21)


def bank_fronts():
    """The squares where a walker's figure would be drawn over a wall's boulder that stands in front of it (its base
    further down than the feet): the ground is always under the walkers, so they would seem to stand on it. Nobody
    stands there. (A boulder behind the feet may be overlapped: the walker stands in front of it.)"""
    out = set()
    half, tall = FIGURE
    for m, base in BOULDERS:
        spans = {}
        for x, y in m:
            a, b = spans.get(y, (x, x))
            spans[y] = (min(a, x), max(b, x))
        for y, (a, b) in spans.items():
            last = min(y + tall, base - 4)              # (feet up to 3 above its base: as good as level with it)
            for cy in range(y // CELL, last // CELL + 1):
                for cx in range((a - half) // CELL, (b + half) // CELL + 1):
                    out.add((cx, cy))
    return out


def walk_rows(places, props):
    ground = walkable()
    solid = solid_feet(places, props)
    fronts = bank_fronts()
    rows = []
    for cy in range(H // CELL):
        row = ''
        for cx in range(W // CELL):
            x0, y0 = cx * CELL, cy * CELL
            box = rect(x0 - 2, y0, x0 + CELL + 1, y0 + CELL - 1)
            ok = box <= ground and not (box & solid) and (cx, cy) not in fronts
            row += '1' if ok else '0'
        rows.append(row)
    return rows


def check_layout(rows, places, front):
    def is_open(x, y):
        return 0 <= y // CELL < len(rows) and 0 <= x // CELL < len(rows[0]) and rows[y // CELL][x // CELL] == '1'

    def hidden(x, y):
        return any(front.get(px_, py_)[3] for px_ in range(x - 8, x + 8) for py_ in range(y - 21, y + 1))

    if not is_open(*SPAWN) or hidden(*SPAWN):
        sys.exit(f'hollow: the start {SPAWN} is not on open ground in plain view')
    seen = {(SPAWN[0] // CELL, SPAWN[1] // CELL)}
    todo = list(seen)
    while todo:
        cx, cy = todo.pop()
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            q = (cx + dx, cy + dy)
            if q not in seen and is_open(q[0] * CELL, q[1] * CELL):
                seen.add(q)
                todo.append(q)

    def reach(x, y):
        return is_open(x, y) and (x // CELL, y // CELL) in seen

    gx, gy = GIANT
    for dx, dy in SQUAD + APPROACH:
        if not reach(gx + dx, gy + dy) or hidden(gx + dx, gy + dy):
            sys.exit(f'hollow: the Giant is fought from {(gx + dx, gy + dy)}, which cannot be walked to')
    x0, y0, x1, y1 = CORE
    ids = list(places)
    for pid in ids:
        p = places[pid]
        sx, sy = p['spot']
        if not reach(sx, sy):
            sys.exit(f'hollow: {pid} is used from {p["spot"]}, which cannot be walked to')
        if hidden(sx, sy):
            sys.exit(f'hollow: something would cover the character standing at {pid}')
        if sy < p['base'] - 2:
            sys.exit(f'hollow: {pid} would be used from behind')
        corners = (p['spot'], p['label'], p['at'], (p['at'][0] + p['size'][0], p['at'][1] + p['size'][1]))
        if not all(x0 - 2 <= x <= x1 + 2 and y0 - 12 <= y <= y1 + 4 for x, y in corners):
            sys.exit(f'hollow: {pid} does not fit inside the core {CORE}: {corners}')
        for other in ids:
            q = places[other]
            if other == pid:
                continue
            if q['at'][0] <= sx < q['at'][0] + q['size'][0] and q['at'][1] <= sy < q['at'][1] + q['size'][1]:
                sys.exit(f'hollow: the spot of {pid} is inside the picture of {other}')
            if other > pid:
                if math.hypot(sx - q['spot'][0], sy - q['spot'][1]) < 16:
                    sys.exit(f'hollow: {pid} and {other} are used from the same spot')
                if abs(p['label'][0] - q['label'][0]) < 34 and abs(p['label'][1] - q['label'][1]) < 14:
                    sys.exit(f'hollow: the name plates of {pid} and {other} would overlap')
    return len(seen)


HEADER = """\
// Giant's Hollow: the Moss Giant's own map, a mossy valley of giant ruins under the River (one comes down to it by
// the stairs at the River's foot). It is read like the River (js/data/river.js): `dir`, `view` (the view follows
// the character), and `seasons` (by the date: js/game/season.js), each with its own ground, top layer, tile,
// places and props. The places: `catapult` (the friends' catapult: its picture grows through `stages`, 0 a build
// site to 3 loaded; `fire` is it thrown, its arm up), `river` (the stairs up to the River) and `map` (the way out:
// it opens the world map). `giant`: where the Moss Giant's feet are (the page draws it there, 84 x 96 centred on
// x; nothing else stands there), on its dais at the valley's far end. `sling`: where a thrown boulder leaves the
// catapult's arm; `load`: the middle of the boulder lying loaded in it. In winter the valley is under snow and the
// waterfall frozen.
//
// Written by tools/art/build.py (tools/art/hollow.py), which also draws the pictures: change it there.
"""


def _flat(value):
    return json.dumps(value, separators=(', ', ': '))


def _place(p):
    entry = {'name': p['name'], 'sprite': p['sprite'], 'at': list(p['at']), 'size': list(p['size']), 'base': p['base'],
             'spot': list(p['spot']), 'face': p['face'], 'label': list(p['label'])}
    for k in ('stages', 'fire', 'to'):
        if p.get(k):
            entry[k] = p[k]
    return entry


def _prop(p):
    entry = {'sprite': p['sprite'], 'at': list(p['at']), 'size': list(p['size']), 'base': p['base']}
    if 'frames' in p:
        entry.update(frames=p['frames'], ms=p['ms'])
    return entry


def compose(ground, front, places, props, hero, shade_, giant_img=None, stage=3):
    """The whole scene to look at: a character at the start, the Giant on its dais, the catapult built."""
    out = ground.copy()
    todo = []
    for i, p in enumerate(list(places.values()) + list(props)):
        img = p['img']
        if p.get('stage_imgs'):
            img = p['stage_imgs'][stage]
        todo.append((p['base'], i, img, p['at'], p.get('frames', 1)))
    hx_, hy_ = SPAWN
    todo.append((hy_, len(todo), crop(hero, 0, 0, 15, 21), (hx_ - 8, hy_ - 21), 'hero'))
    gx, gy = GIANT
    for dx, dy in SQUAD:
        todo.append((gy + dy, len(todo), crop(hero, 0, 0, 15, 21), (gx + dx - 8, gy + dy - 21), 'hero'))
    if giant_img is not None:
        todo.append((gy, len(todo), giant_img, (gx - giant_img.w // 2, gy - giant_img.h), 1))
    for _, _, img, at, frames in sorted(todo, key=lambda t: t[:2]):
        if frames == 'hero':
            over(out, shade_, at[0] + 2, at[1] + 22 + 2 - shade_.h, .45)
        elif frames > 1:
            img = crop(img, 0, 0, img.w // frames - 1, img.h - 1)
        out.paste(img, at[0], at[1])
    out.paste(front)
    return out


def build(root, sheets):
    """Draws everything, writes js/data/hollow.js, and returns one line saying what was made."""
    out_dir = os.path.join(root, 'assets', 'hollow')
    os.makedirs(out_dir, exist_ok=True)
    hero, shade_ = hero_sheet('teal'), shadow()
    from px import load_png
    gpath = os.path.join(root, 'assets', 'mini', 'moss_giant.png')
    giant_img = load_png(gpath) if os.path.exists(gpath) else None
    wanted, seasons, reached, rows = {}, {}, 0, None
    for sid, snow in (('normal', False), ('winter', True)):
        tag = '-winter' if snow else ''
        ground, front, tile = land(snow)
        places, props = scene(snow, ground)
        shadows(ground, places, props)
        if not ground.opaque():
            sys.exit('hollow: the ground must be a full picture with no holes')
        rim = [(x, y) for x in range(W) for y in (0, H - 1)] + [(x, y) for y in range(H) for x in (0, W - 1)]
        for x, y in rim:
            if ground.p[y][x] != tile.p[y % 32][x % 32] or front.p[y][x][3]:
                sys.exit(f'hollow: something reaches the edge of the world at ({x}, {y})')
        season_rows = walk_rows(places, props)
        reached = check_layout(season_rows, places, front)
        if rows is not None and season_rows != rows:
            sys.exit('hollow: the two seasons must leave the same ground to walk on')
        rows = season_rows
        wanted[f'ground{tag}.png'], wanted[f'front{tag}.png'], wanted[f'tile{tag}.png'] = ground, front, tile
        for p in list(places.values()) + props:
            wanted[f'{p["sprite"]}.png'] = p['img']
            for name, img in zip(p.get('stages', ()), p.get('stage_imgs', ())):
                wanted[f'{name}.png'] = img
            if p.get('fire'):
                wanted[f'{p["fire"]}.png'] = p['fire_img']
        seasons[sid] = {'ground': f'ground{tag}', 'front': f'front{tag}', 'tile': f'tile{tag}', 'places': places, 'props': props}
        compose(ground, front, places, props, hero, shade_, giant_img).save(os.path.join(sheets, f'hollow-{sid}.png'), 2)
    wanted['boulder.png'], wanted['boulder-2.png'] = boulder(), boulder(1)
    for name, img in wanted.items():
        img.save(os.path.join(out_dir, name))
    for name in os.listdir(out_dir):                        # a picture nothing uses any more
        if name.endswith('.png') and name not in wanted:
            os.remove(os.path.join(out_dir, name))

    lines = ['    "dir": "hollow"', f'    "size": {_flat([W, H])}', f'    "core": {_flat(list(CORE))}', f'    "view": {_flat(list(VIEW))}',
             f'    "spawn": {_flat(list(SPAWN))}', f'    "cell": {CELL}', f'    "giant": {_flat(list(GIANT))}',
             f'    "sling": {_flat(list(SLING))}', f'    "load": {_flat(list(LOAD))}',
             '    "walk": [\n' + ',\n'.join(f'        {_flat(v)}' for v in rows) + '\n    ]']
    parts = []
    for sid, s in seasons.items():
        inner = [f'            "ground": {json.dumps(s["ground"])}', f'            "front": {json.dumps(s["front"])}', f'            "tile": {json.dumps(s["tile"])}',
                 '            "places": {\n' + ',\n'.join(f'                {json.dumps(k)}: {_flat(_place(v))}' for k, v in s['places'].items()) + '\n            }',
                 '            "props": [\n' + ',\n'.join(f'                {_flat(_prop(v))}' for v in s['props']) + '\n            ]']
        parts.append(f'        {json.dumps(sid)}: {{\n' + ',\n'.join(inner) + '\n        }')
    lines.append('    "seasons": {\n' + ',\n'.join(parts) + '\n    }')
    with open(os.path.join(root, 'js', 'data', 'hollow.js'), 'w', encoding='utf-8', newline='\n') as f:
        f.write(HEADER + 'export const HOLLOW = {\n' + ',\n'.join(lines) + '\n};\n')

    names = sorted({n[:-4] for n in wanted if not n.startswith(('ground', 'front', 'tile'))})
    sheet([wanted[f'{n}.png'] for n in names], 8, pad=4, bg=GRASS, labels=[n[:12] for n in names]).save(os.path.join(sheets, 'hollow-things.png'), 3)
    return f'hollow {W}x{H}: {len(seasons["normal"]["places"])} places, {len(seasons)} seasons, {reached} open squares'


# ============================================================================== the way down, at the River
def gate(snow=False):
    """The way down to the Hollow, on the River's shore (tools/art/river.py): an arch of the Giant's mossy stone in a
    grassy hump, stone steps going down into its dark mouth, a rune glowing on its keystone."""
    from world import GRASS_D, GRASS_DD, GRASS_L
    w, h = 46, 38
    img = Img(w, h)
    cx = 23
    hump = {(x, y) for x, y in ell(cx, 22, 22, 16) if y <= 31}
    for x, y in hump:
        d = (x + .5 - cx) * -.5 + (y + .5 - 22) * -.9
        img.put(x, y, hx(GRASS_L) if d > 8 else hx(GRASS) if d > -2 else hx(GRASS_D) if d > -9 else hx(GRASS_DD))
    for x, y in hump:
        if noise(x, y, 3, 2) > .72:
            img.put(x, y, hx(GRASS_L) if (x + y) % 2 else hx(GRASS))
    # the arch: wedge stones round a dark mouth, two jambs
    ro, ri, top = 12, 8, 17
    outer = {(x, y) for x, y in ell(cx, top, ro) if y <= top} | rect(cx - ro, top, cx + ro - 1, 33)
    inner = {(x, y) for x, y in ell(cx, top, ri) if y <= top} | rect(cx - ri, top, cx + ri - 1, 33)
    parts = []
    n = 5
    for i in range(n):
        a0, a1 = math.pi + i * math.pi / n, math.pi + (i + 1) * math.pi / n
        parts.append(([(cx + math.cos(a0) * (ri - 1), top + math.sin(a0) * (ri - 1)), (cx + math.cos(a0) * (ro + 1), top + math.sin(a0) * (ro + 1)),
                       (cx + math.cos(a1) * (ro + 1), top + math.sin(a1) * (ro + 1)), (cx + math.cos(a1) * (ri - 1), top + math.sin(a1) * (ri - 1))], 1 if i == 2 else 0))
    for xa, xb in ((cx - ro - 1, cx - ri + 1), (cx + ri - 1, cx + ro + 1)):
        y = top
        for hh in (6, 6, 5):
            parts.append(([(xa, y), (xb, y), (xb, y + hh), (xa, y + hh)], 0))
            y += hh
    face, owner, masks = blocks(w, h, parts, clip=outer - inner)
    img.paste(face)
    # the mouth: dark, the steps going down into it, each further one darker and narrower
    for x, y in inner:
        img.put(x, y, hx('#120c18'))
    for i, (y0, x0, x1, k) in enumerate(((31, cx - 7, cx + 6, 4), (28, cx - 6, cx + 5, 2), (25, cx - 5, cx + 4, 1), (23, cx - 4, cx + 3, 0))):
        for x in range(x0, x1 + 1):
            img.put(x, y0, ramp(k + 1))
            img.put(x, y0 + 1, ramp(k))
    # the top steps, out in front of it, a cheek stone each side
    for y0, x0, x1 in ((34, cx - 9, cx + 8), (36, cx - 10, cx + 9)):
        for x in range(x0, x1 + 1):
            img.put(x, y0, ramp(5))
            img.put(x, y0 + 1, ramp(3) if x % 7 else ramp(2))
    for sx in (cx - 12, cx + 10):
        for x in range(sx, sx + 3):
            for y in range(32, 38):
                img.put(x, y, ramp(5) if y == 32 else ramp(4) if x == sx else ramp(2))
    # the rune on the keystone; moss over the arch, a strand hanging in the mouth
    kx, ky = cx, top - ro + 2
    for dx, dy, c in ((0, -1, RUNE[1]), (-1, 0, RUNE[1]), (0, 0, RUNE[2]), (1, 0, RUNE[1]), (0, 1, RUNE[1])):
        img.put(kx + dx - 1, ky + dy, c)
    for i, m in enumerate(masks[:n]):
        if m:
            moss_top(img, m, 2 if i in (1, 2, 3) else 1, seed=i + 3)
    drip(img, cx - 4, top - ri + 1, 4, 1)
    drip(img, cx + 3, top - ri + 2, 3, 2)
    fern(img, 5, 31, 3, .8)
    fern(img, 41, 31, 9, .8)
    shroom(img, 38, 33)
    img = outline(img)
    if snow:
        img = winter.caps(winter.recolour(img, grass='all'), 2, rim=True)
    return fit(img)[0]


# --------------------------------------------------------------------------------------------- previews
def _preview(name, img, zoom=6, bg='#5a8a48'):
    out = os.path.normpath(os.path.join(HERE, '..', '..', 'build', 'preview'))
    os.makedirs(out, exist_ok=True)
    pad = 4
    im = Img(img.w + pad * 2, img.h + pad * 2, col(bg))
    over(im, img, pad, pad)
    im.save(os.path.join(out, f'hollow-{name}.png'), zoom)
    return os.path.join(out, f'hollow-{name}.png')


PROPS = {
    'gate': gate,
    'gate-w': lambda: gate(True),
    'head': head,
    'hand': reaching_hand,
    'palm': palm_hand,
    'crown': crown,
    'pillar': lambda: pillar(0),
    'drum': lambda: drum(1),
    'cat0': lambda: catapult(0), 'cat1': lambda: catapult(1), 'cat2': lambda: catapult(2), 'cat3': lambda: catapult(3),
    'catfire': lambda: catapult(3, True), 'boulder': boulder, 'boulder2': lambda: boulder(1),
}

if __name__ == '__main__' and len(sys.argv) == 1:
    root = os.path.normpath(os.path.join(HERE, '..', '..'))
    print(build(root, os.path.join(root, 'build', 'sheets')))

if __name__ == '__main__':
    if len(sys.argv) > 1 and sys.argv[1] == 'land':
        print(_preview_land())
    if len(sys.argv) > 1 and sys.argv[1] == 'props':
        names = sys.argv[2:] or list(PROPS)
        for n in names:
            print(_preview(n, PROPS[n]()))
