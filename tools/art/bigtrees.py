"""The Forest's bigger and other trees: an old oak, a birch, a tall pine, a willow (by the stream) and a dead tree.

Each is one picture, trunk and crown, its foot (where the trunk meets the ground) at the bottom middle, drawn
in the set's way: lit from the upper left, a dark outline. `snow`: the winter one (snow on its tops, the leaves
colder; the dead tree has none to lose).

    python3 tools/art/bigtrees.py      # a sheet of them, zoomed, in build/sheets/bigtrees.png
"""
import math
import os

import winter
from px import D, Img, blend, col, lcg, sheet
from world import (LEAF, LEAF_D, LEAF_DD, LEAF_L, LEAF_LL, WOOD, WOOD_D, WOOD_DD, WOOD_L, crown, dither, edge, ell, fit,
                   outline, paint, poly, rect, stroke)

KINDS = ('oak', 'birch', 'pine', 'willow', 'snag')


def _clumps(im, rnd, parts, cols, sun=2):
    """Leafy clumps lit from the upper left, back to front: (cx, cy, r). Returns the whole shape."""
    deep, low, mid, high, lit = (col(c) for c in cols)
    whole = set()
    for cx, cy, r in parts:
        body = ell(cx, cy, r)
        whole |= body
        paint(im, body, mid)
        paint(im, body & ell(cx - 1.5, cy - 1.8, r - 2.0), high)
        paint(im, edge(body, 1, 1) | edge(body, 0, 1) | edge(body, 1, 0), low)
        for _ in range(sun):
            a, d = next(rnd) * 1.4 + 3.4, next(rnd) * r * .5
            x, y = int(cx + math.cos(a) * d), int(cy + math.sin(a) * d)
            if (x, y) in body and (x + 1, y) in body:
                im.put(x, y, lit)
                im.put(x + 1, y, lit)
    dither(im, {(x, y) for x, y in whole if (x + 2, y + 2) not in whole or (x, y + 2) not in whole}, deep)
    paint(im, edge(whole, 0, 1) | edge(whole, 1, 0), deep)
    return whole


def _bark(im, body, base, light, dark, cx):
    paint(im, body, base)
    paint(im, {(x, y) for x, y in body if x < cx - 1}, light)
    paint(im, {(x, y) for x, y in body if x > cx + 1}, dark)


def oak(seed=1):
    """An old oak: a wide crown of many clumps on a thick, short trunk that spreads into roots."""
    rnd = lcg(seed)
    im = Img(64, 70)
    cx, foot = 32, 68
    # the trunk: thick, leaning a little, roots spreading at the foot, a knot
    lean = (next(rnd) - .5) * 2
    body = poly([(cx - 5, foot - 2), (cx - 4 + lean, foot - 26), (cx + 4 + lean, foot - 26), (cx + 5, foot - 2)])
    body |= poly([(cx - 10, foot), (cx - 5, foot - 7), (cx - 3, foot)]) | poly([(cx + 10, foot), (cx + 5, foot - 7), (cx + 3, foot)])
    body |= poly([(cx - 3, foot), (cx, foot - 4), (cx + 3, foot)]) | rect(cx - 5, foot - 3, cx + 5, foot)
    # two big limbs into the crown
    body |= stroke([(cx - 1 + lean, foot - 22), (cx - 9, foot - 33)], 1.6) | stroke([(cx + 1 + lean, foot - 22), (cx + 10, foot - 31)], 1.5)
    _bark(im, body, WOOD, WOOD_L, WOOD_D, cx + lean)
    paint(im, {(cx + 1, foot - 14), (cx + 2, foot - 14), (cx + 1, foot - 13), (cx - 2, foot - 20), (cx + 2, foot - 8), (cx - 3, foot - 6)}, WOOD_DD)
    paint(im, {(cx + 1, foot - 15), (cx + 2, foot - 15)}, WOOD_D)
    # the crown: a broad dome of clumps
    parts = []
    for dx, dy, r in ((-17, -40, 9.5), (17, -40, 9.5), (-9, -52, 10.5), (9, -52, 10.5), (0, -58, 9.5), (-21, -32, 7.5),
                      (21, -32, 7.5), (-10, -38, 10.5), (10, -38, 10.5), (0, -44, 11.5)):
        parts.append((cx + dx + (next(rnd) - .5) * 2, foot + dy + (next(rnd) - .5) * 2, r))
    _clumps(im, rnd, parts, (LEAF_DD, LEAF_D, LEAF, LEAF_L, LEAF_LL), sun=3)
    return fit(outline(im))[0]


BIRCH_LEAF = ('#3c6a2a', '#5a8f36', '#79b043', '#a5d05a', '#d4ec84')


def birch(seed=1):
    """A birch: a slim white trunk with black marks, a light, open crown of small clumps high up."""
    rnd = lcg(seed)
    im = Img(40, 64)
    cx, foot = 20, 62
    bend = (next(rnd) - .5) * 3
    body = set()
    for y in range(foot - 40, foot + 1):
        t = (foot - y) / 40
        x = cx + bend * t * t
        w = 2 if y < foot - 6 else 3
        body |= {(int(round(x + dx)), y) for dx in range(-w + 1, w)}
    paint(im, body, '#eeeae0')
    paint(im, {(x, y) for x, y in body if (x - 1, y) not in body}, '#ffffff')
    paint(im, {(x, y) for x, y in body if (x + 1, y) not in body}, '#bdb6a8')
    for y in range(foot - 38, foot, 4 + int(next(rnd) * 3)):                # the black marks, across
        row = sorted(x for x, yy in body if yy == y)
        if row:
            n = 2 if next(rnd) < .6 else 3
            start = row[0] if next(rnd) < .5 else row[-1] - n + 1
            paint(im, {(x, y) for x in range(start, start + n) if (x, y) in body}, '#2a2620')
    stroke_l = stroke([(cx + bend * .3, foot - 28), (cx - 7, foot - 36)], .6)
    stroke_r = stroke([(cx + bend * .5, foot - 32), (cx + 7, foot - 40)], .6)
    paint(im, stroke_l | stroke_r, '#d8d2c4')
    parts = []
    for dx, dy, r in ((-9, -36, 5), (9, -38, 5), (-12, -44, 4.5), (12, -46, 4.5), (-5, -42, 5.5), (5, -44, 5.5), (0, -50, 5.5),
                      (-6, -52, 4.5), (6, -54, 4.5), (0, -38, 4.5), (-2, -57, 3.5)):
        parts.append((cx + dx + (next(rnd) - .5) * 2, foot + dy + (next(rnd) - .5) * 2, r))
    _clumps(im, rnd, parts, BIRCH_LEAF, sun=1)
    return fit(outline(im))[0]


PINE = ('#1b4d34', '#2a6a45', '#3a8556', '#55a368', '#0f2f20')


def pine(seed=1, tall=68):
    """A tall pine: a long bare trunk, then narrow tiers of boughs, the top a thin spire."""
    rnd = lcg(seed)
    w = 30
    im = Img(w, tall + 3)
    cx, foot = w // 2, tall + 1
    body = rect(cx - 1, foot - 16, cx + 1, foot) | rect(cx - 2, foot - 2, cx + 2, foot)
    _bark(im, body, '#7a4a2a', '#a06a3c', '#4e2e18', cx)
    paint(im, {(cx, foot - 9), (cx + 1, foot - 5)}, '#3a2416')
    base, mid, light, hi, dark = (col(c) for c in (PINE[1], PINE[2], PINE[3], PINE[3], PINE[0]))
    tiers = 6
    whole = set()
    for k in range(tiers):
        t = k / (tiers - 1)
        bottom = foot - 13 - k * (tall - 22) / tiers
        top = bottom - (tall - 22) / tiers * 1.9
        half = 12.5 * (1 - t * .72) + (next(rnd) - .5)
        body = poly([(cx + .5, top), (cx - half, bottom), (cx - half * .5, bottom - 1.5), (cx + .5, bottom + .5), (cx + half * .5 + 1, bottom - 1.5), (cx + half + 1, bottom)])
        whole |= body
        paint(im, body, mid)
        paint(im, {(x, y) for x, y in body if x < cx - (y - top) * .18 and (x + y) % 2 == 0}, light)
        paint(im, {(x, y) for x, y in body if x > cx + 1 + (y - top) * .25}, base)
        paint(im, {(x, y) for x, y in body if (x, y + 1) not in body}, dark)
    paint(im, rect(cx, foot - tall + 1, cx, foot - tall + 4), mid)              # the spire
    return fit(outline(im))[0]


WILLOW = ('#3a6a2c', '#4f8a36', '#6aa844', '#8cc45a', '#b4de78')


def willow(seed=1):
    """A willow for the stream's bank: a short, bent trunk and a crown that hangs down in long strands."""
    rnd = lcg(seed)
    im = Img(60, 58)
    cx, foot = 30, 56
    body = poly([(cx - 3, foot), (cx - 3, foot - 16), (cx - 1, foot - 24), (cx + 3, foot - 24), (cx + 3, foot - 14), (cx + 4, foot)])
    body |= stroke([(cx, foot - 22), (cx - 8, foot - 30)], 1.2) | stroke([(cx + 1, foot - 22), (cx + 9, foot - 28)], 1.2)
    _bark(im, body, '#7f6040', '#a8845a', '#4f3a24', cx)
    paint(im, {(cx, foot - 10), (cx + 1, foot - 17)}, WOOD_DD)
    deep, low, mid, high, lit = (col(c) for c in WILLOW)
    dome = set()
    for dx, dy, rx, ry in ((0, -36, 18, 11), (-11, -32, 10, 8), (11, -32, 10, 8)):
        dome |= ell(cx + dx, foot + dy, rx, ry)
    paint(im, dome, mid)
    paint(im, {(x, y) for x, y in dome if (x + 2, y + 2) not in dome}, low)
    paint(im, dome & ell(cx - 4, foot - 40, 11, 6), high)
    # the strands: a curtain hanging from the dome almost to the ground, its foot ragged; each column a strand
    curtain = set()
    for x in range(cx - 25, cx + 26):
        top = min((y for (xx, y) in dome if xx == x), default=foot - 34) + 4
        drop = foot - 6 - int(abs(x - cx) * .35) - int(next(rnd) * 5) - (3 if x % 3 == 0 else 0)
        curtain |= {(x, y) for y in range(top, drop)}
    paint(im, curtain - dome, mid)
    for (x, y) in curtain - dome:
        c = low if x % 3 == 0 else high if (x % 3 == 1 and x < cx) else mid
        if x > cx + 8:
            c = low if x % 3 != 2 else mid
        if (x, y + 1) not in curtain:
            c = deep
        im.p[y][x] = c
    dither(im, {(x, y) for (x, y) in curtain - dome if x % 3 == 2 and (y + x) % 2 == 0 and x > cx}, deep)
    for _ in range(14):
        x, y = int(cx - 14 + next(rnd) * 28), int(foot - 44 + next(rnd) * 10)
        if (x, y) in dome and (x + 1, y) in dome:
            im.put(x, y, lit)
            im.put(x + 1, y, lit)
    return fit(outline(im))[0]


def snag(seed=1):
    """A dead tree: grey, bare, twisted branches; a hollow in its trunk."""
    rnd = lcg(seed)
    im = Img(44, 58)
    cx, foot = 22, 56
    body = poly([(cx - 4, foot), (cx - 3, foot - 6), (cx - 2, foot - 30), (cx + 2, foot - 32), (cx + 3, foot - 6), (cx + 5, foot)])
    limbs = [((cx, foot - 26), (cx - 9, foot - 36), (cx - 13, foot - 46)), ((cx + 1, foot - 30), (cx + 8, foot - 40), (cx + 9, foot - 52)),
             ((cx - 6, foot - 33), (cx - 15, foot - 35)), ((cx + 6, foot - 38), (cx + 14, foot - 41), (cx + 18, foot - 38)),
             ((cx, foot - 31), (cx + 1, foot - 44)), ((cx - 11, foot - 42), (cx - 8, foot - 51))]
    for line in limbs:
        body |= stroke(list(line), .9 if len(line) == 3 else .6)
    G, GL, GD, GDD = '#8a8178', '#b3aa9e', '#5e564f', '#3a342f'
    _bark(im, body, G, GL, GD, cx)
    paint(im, ell(cx, foot - 16, 1.6, 2.6), GDD)                                 # the hollow
    paint(im, {(cx - 1, foot - 19)}, GD)
    for y in range(foot - 28, foot - 2, 5):                                      # the grain, down the trunk
        im.put(cx + (1 if y % 2 else -1), y, col(GD))
    return fit(outline(im))[0]


def big_tree(kind, seed=1, snow=False):
    """One of these by its name; the winter one with snow on it."""
    im = {'oak': oak, 'birch': birch, 'pine': pine, 'willow': willow, 'snag': snag}[kind](seed)
    if not snow:
        return im
    if kind == 'pine':
        im = winter.recolour(im, grass=False)
        snowy = im.copy()
        for y in range(1, im.h):
            for x in range(im.w):
                c, up = im.p[y][x], im.p[y - 1][x]
                if c[3] and not up[3] and sum(c[:3]) < 3 * 120 and (x * 7 + y) % 5:
                    snowy.p[y][x] = col('#ffffff')
                    if y + 1 < im.h and im.p[y + 1][x][3] and (x + y) % 3:
                        snowy.p[y + 1][x] = col('#eef4fb')
        return snowy
    if kind == 'snag':
        return winter.caps(im, 1, rim=True)
    return winter.snowy(im, 3)


# ------------------------------------------------------------------ the Forest's bushes
# Four kinds: a round berry bush (red berries), a wide flowering shrub (pink or white flowers), a fern-like
# low bush with fronds, a holly-like bush (dark, spiky, red berries). Each about 18 to 22 wide.
BUSH_KINDS = 4
BUSH_COLS = (LEAF_DD, LEAF_D, LEAF, LEAF_L, LEAF_LL)


def forest_bush(k, snow=False):
    """The Forest's bush of kind `k` (0..3): its foot the bottom middle. `snow`: the winter one, snow on its tops,
    the berries still red, the flowers gone."""
    rnd = lcg(91 + k * 13)
    kind = k % BUSH_KINDS
    if kind == 0:                                           # round berry bush
        im = Img(18, 14)
        parts = [(5, 9, 4.2), (12.5, 9, 4.2), (9, 6, 4.6), (6.5, 5.5, 3.2), (12, 5.8, 3.2)]
        whole = _clumps(im, rnd, parts, BUSH_COLS, sun=1)
        dots = [(4, 7), (8, 4), (12, 6), (6, 10), (11, 10), (14, 8), (9, 8)]
        for x, y in dots:
            if (x, y) in whole:
                im.put(x, y, col('#c8243c'))
                if (x - 1, y - 1) in whole and not snow:
                    im.put(x - 1, y - 1, col('#ff8a96'))
    elif kind == 1:                                         # wide flowering shrub
        im = Img(22, 13)
        parts = [(4.5, 9, 3.8), (17, 9, 3.8), (8.5, 7, 4.4), (13.5, 7, 4.4), (11, 5, 3.8)]
        whole = _clumps(im, rnd, parts, BUSH_COLS, sun=1)
        petal = col('#ff9ac0' if k % 2 == 1 else '#fff4d6')
        for x, y in [(5, 6), (9, 4), (13, 3), (16, 6), (11, 8), (7, 9), (18, 8), (14, 9)]:
            if snow or (x, y) not in whole:
                continue
            for dx, dy in ((0, 0), (1, 0), (0, 1), (-1, 0), (0, -1)):
                if (x + dx, y + dy) in whole:
                    im.put(x + dx, y + dy, petal if (dx, dy) != (0, 0) else col('#ffd24a'))
    elif kind == 2:                                         # fern: fronds fanning out from the foot
        im = Img(22, 14)
        whole = set()
        for ang, ln in ((-2.75, 10), (-2.35, 11), (-1.95, 10), (-1.57, 9), (-1.2, 10), (-.8, 11), (-.4, 10)):
            fx, fy = 11, 13
            for t in range(ln):
                x, y = fx + math.cos(ang) * t * 1.1, fy + math.sin(ang) * t + t * t * .028 * abs(math.cos(ang))
                for side in (-1, 1):
                    leaf_len = max(0, 2.6 - t * .18)
                    for u in range(int(leaf_len) + 1):
                        lx, ly = int(round(x + math.cos(ang + side * 1.2) * u)), int(round(y + math.sin(ang + side * 1.2) * u))
                        if 0 <= lx < im.w and 0 <= ly < im.h:
                            whole.add((lx, ly))
                whole.add((int(round(x)), int(round(y))))
        paint(im, whole, LEAF)
        paint(im, {(x, y) for x, y in whole if (x, y - 1) not in whole}, LEAF_L)
        paint(im, {(x, y) for x, y in whole if (x, y + 1) not in whole and y < 12}, LEAF_D)
        paint(im, {(x, y) for x, y in whole if y >= 11}, LEAF_DD)
    else:                                                   # holly: dark, spiky, red berries in threes
        im = Img(18, 15)
        parts = [(5, 10, 4), (12.5, 10, 4), (9, 6.5, 4.8), (9, 3.5, 2.6)]
        cols = ('#123c26', '#1f5a34', '#2e7440', '#45924c', '#6cb35c')
        whole = _clumps(im, rnd, parts, cols, sun=1)
        for x, y in list(whole):                            # spikes: a pixel out here and there
            if (x * 5 + y * 3) % 7 == 0 and (x, y - 1) not in whole and y > 0:
                im.put(x, y - 1, col('#1f5a34'))
                whole.add((x, y - 1))
        for bx, by in ((6, 6), (12, 8), (9, 11)):
            for dx, dy in ((0, 0), (1, 0), (0, 1)):
                im.put(bx + dx, by + dy, col('#d82a36'))
            im.put(bx, by, col('#ff7a80'))
    im = outline(im)
    if snow:
        im = winter.caps(winter.recolour(im, grass=False), 2) if kind != 3 else winter.caps(im, 2)
    return im


if __name__ == '__main__':
    here = os.path.dirname(os.path.abspath(__file__))
    out = os.path.join(here, '..', '..', 'build', 'sheets')
    os.makedirs(out, exist_ok=True)
    ims, names = [], []
    for k in KINDS:
        for snow in (False, True):
            ims.append(big_tree(k, 3, snow))
            names.append(k + (' w' if snow else ''))
    for k in range(BUSH_KINDS):
        for snow in (False, True):
            ims.append(forest_bush(k, snow))
            names.append(f'bush {k}' + (' w' if snow else ''))
    sheet(ims, 6, pad=6, bg='#5aa84a', labels=names).save(os.path.join(out, 'bigtrees.png'), 4)
    print('ok', [(n, i.w, i.h) for n, i in zip(names, ims)])
