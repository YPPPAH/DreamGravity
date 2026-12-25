"""The world map the campfire opens: the land round the outpost, and the places on it.

`build()` draws the land (grass, forest, hills, the river and its pond, the shore, the paths) and one
small picture for each place, to be set on the land with its top left at `at`. The game puts a name plate
over each place, so nothing here has writing on it. Everything is in art pixels, (0, 0) at the top left of
the land; light comes from the upper left, and the colours and the helpers are the outpost's (world.py).

    python3 tools/art/worldmap.py      # build/preview/worldmap.png and worldmap-parts.png, to look at
"""
import math
import os
import sys

from px import D, FIRE, Img, blend, hx, lcg, sheet
from world import (crop, DIRT, DIRT_D, DIRT_L, FAR_LINE, GOLD_L, GRASS, GRASS_D, GRASS_DD, GRASS_L, LEAF, LEAF_D, LEAF_DD,
                   LEAF_L, LEAF_LL, ROCK, ROCK_D, ROCK_DD, ROCK_L, SAND, SAND_D, SAND_L, STONE, STONE_D, STONE_DD,
                   STONE_L, WATER, WATER_D, WATER_L, WOOD, WOOD_D, WOOD_DD, WOOD_L,
                   cast, darken, dither, edge, ell, fit, grid, lawn, outline, paint, poly, rect, shade, stroke)

W, H = 176, 128                 # the near land: the outpost and the places round it
WEST = 72                       # and the land beyond its left edge: the Forest
SHORE = 64                      # and beyond that, at the far left: the beach
EAST = 112                      # and the land beyond its right edge: the mountains and the river down from them
N0 = SHORE + WEST               # where the near land begins, in the whole land's pixels
E0 = N0 + W                     # where the east begins
WIDE = SHORE + WEST + W + EAST  # the whole land. Below, the near land's places are in its own pixels (0 at its left),
                                # the west's in its own (0 at its left: SHORE in the whole land's), the shore's in the whole land's

# ----------------------------------------------------------------- the layout
POND = (124, 38, 21, 11.5)                                           # the pond's water: its middle, its radii
STREAM = [(160, -2), (154, 6), (147, 12), (142, 18), (138, 24), (135, 29)]     # down from the hills into the pond
RIVER = [(118, 49), (113, 54), (106, 59), (100, 65), (97, 73), (99, 82), (100, 91), (102, 100), (100, 108), (99, 116), (98, 127)]
BRIDGE = (100, 91)
WAYS = (                                                              # the paths: each joins two places, clear of the name plates
    [(40, 50), (38, 57), (34, 64), (32, 73), (33, 82), (38, 89), (47, 92)],              # outpost - plaza
    [(46, 47), (56, 50), (66, 50), (76, 47), (86, 44), (95, 41), (103, 40)],             # outpost - the pond's pier
    [(128, 50), (121, 55), (113, 60), (107, 66), (105, 74), (107, 82), (112, 88), (120, 90)],   # pond - neighborhood, down the river
    [(84, 92), (93, 92), (100, 91), (107, 90), (117, 90), (130, 91), (146, 90), (158, 91), (166, 93), (178, 94)],     # plaza - neighborhood, over the bridge, on as its lane, and on east
    [(33, 76), (26, 73), (17, 72), (7, 73), (-3, 74)],                                   # off the left edge, to the Forest
)
WOODS = (                                                             # forest, as outlines
    [(-8, 0), (130, 0), (124, 7), (112, 11), (100, 14), (90, 12), (80, 15), (73, 22), (71, 32), (66, 38), (40, 40), (17, 52), (13, 62), (-8, 70)],
    [(184, 22), (166, 24), (158, 30), (155, 40), (157, 52), (153, 62), (160, 70), (184, 74)],
    [(-8, 87), (10, 85), (19, 89), (25, 97), (24, 105), (15, 110), (-8, 111)],
)
CLEARING = (40, 39, 26, 17)                                           # the outpost's, cut out of the forest
HILLS = ((85, 32, 10, 8), (16, 82, 9, 7), (168, 98, 8, 7))            # middle, foot, half as wide, high
PEAKS = ((136, 17, 16, 13), (170, 19, 18, 15), (152, 18, 20, 16))     # middle, foot, width, height: the back ones first
TREES = ((70, 37, 4.6), (90, 57, 4.2), (111, 104, 4.2), (91, 106, 4.4), (166, 110, 4.2), (24, 64, 4.2),
         (168, 82, 4.4), (150, 58, 4.2), (80, 20, 4.2), (99, 19, 4.0), (115, 15, 4.2), (160, 77, 4.2), (28, 101, 4.2))
# (no single rocks: at this size a pointed grey stone reads as an arrow, as if it marked something)
BITS = ((71, 62, 'shrub'), (27, 79, 'shrub'), (151, 70, 'shrub'), (47, 58, 'sign'), (62, 117, 'log'))


def coast(x):
    """Where the sea begins, in each column."""
    return 119.5 + 2.2 * math.sin(x * .05 + .6) + 1.1 * math.sin(x * .14 + 2)


# ------------------------------------------------------------------ the land
def grow(pts, n=1):
    """A shape with the pixels beside it."""
    out = set(pts)
    for _ in range(n):
        out |= {(x + dx, y + dy) for x, y in out for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))}
    return out


def woods(g, pts, seed):
    """Forest from above: the outpost's canopy at the map's size, one round top beside the next."""
    rnd = lcg(seed)
    tops = []
    xs, ys = [x for x, _ in pts], [y for _, y in pts]
    for row, cy in enumerate(range(min(ys) - 1, max(ys) + 3, 4)):
        for cx in range(min(xs) - 2 + (row % 2) * 3, max(xs) + 4, 6):
            x, y = cx + next(rnd) * 2.4 - 1.2, cy + next(rnd) * 2 - 1
            if (int(x), int(y)) in pts:
                tops.append((y, x, 3.1 + next(rnd) * .9))
    whole = set(pts)
    paint(g, pts, '#17402a')
    for y, x, r in sorted(tops):
        body = ell(x, y, r)
        whole |= body
        paint(g, body, '#215433')
        paint(g, body & ell(x - .7, y - .8, r - 1), '#2a6a3a')
        paint(g, body & ell(x - 1.2, y - 1.4, r - 2), '#357c40')
        paint(g, edge(body, 1, 1) | edge(body, 0, 1), '#143623')
    return whole


def tree(seed, r=4.5, dark=0.0, line=D, stem=2):
    """A small round tree, lit from the upper left, on a stub of trunk."""
    rnd = lcg(seed)
    w = int(r * 2) + 6
    im = Img(w, int(r * 2) + 6 + stem)
    cx, cy = w / 2, r + 2
    deep, low, mid, high, sun = [blend(c, '#143623', dark) for c in (LEAF_DD, LEAF_D, LEAF, LEAF_L, LEAF_LL)]
    whole = set()
    for dx, dy, rr in ((0, -.4, .62), (-.42, .1, .6), (.42, .14, .6), (0, .32, .64)):
        whole |= ell(cx + dx * r + (next(rnd) - .5) * .8, cy + dy * r + (next(rnd) - .5) * .6, rr * r)
    foot = max(y for _, y in whole)
    if stem:
        x0 = int(cx) - 1
        paint(im, rect(x0, foot, x0 + 1, foot + stem), WOOD)
        paint(im, rect(x0 + 1, foot, x0 + 1, foot + stem), WOOD_D)
    paint(im, whole, mid)
    paint(im, whole & ell(cx - r * .26, cy - r * .3, r * .62), high)
    paint(im, whole & ell(cx - r * .42, cy - r * .48, r * .24), sun)
    paint(im, edge(whole, 1, 1) | edge(whole, 0, 1) | edge(whole, 1, 0), low)
    dither(im, {(x, y) for x, y in whole if (x + 1, y + 2) not in whole}, deep)
    return fit(outline(im, line))[0]


def stand(g, im, x, y, shadow=True):
    """Sets a picture on the land with the middle of its foot at (x, y)."""
    if shadow:
        cast(g, x + 1, y, im.w * .42, im.w * .16, .26)
    g.paste(im, x - im.w // 2, y - im.h + 1)


def hill(g, cx, foot, rx, h):
    """A grassy knoll: a dome with the sun on its upper left, its far side in shade, and a dark line over its back."""
    dome = {(x, y) for x, y in ell(cx, foot, rx, h) if y <= foot} | ell(cx, foot, rx, h * .3)
    cast(g, cx + 2.5, foot + h * .3, rx + 1, 2.6, .24)
    paint(g, dome, GRASS_L)
    paint(g, dome & ell(cx - rx * .3, foot - h * .5, rx * .5, h * .34), LEAF_LL)
    paint(g, dome & ell(cx - rx * .4, foot - h * .62, rx * .22, h * .13), '#b9e88c')
    far = dome - ell(cx - rx * .4, foot - h * .55, rx * 1.02, h * 1.05)
    paint(g, far, GRASS_D)
    dither(g, (grow(far, 2) & dome) - far, GRASS)
    paint(g, {(x, y) for x, y in far if (x + 1, y + 1) not in dome or (x + 2, y + 1) not in dome}, GRASS_DD)
    rim = grow(dome) - dome
    paint(g, {(x, y) for x, y in rim if y <= foot}, LEAF_D)
    paint(g, {(x, y) for x, y in rim if y > foot}, GRASS_DD)
    for dx, dy in ((-.5, -.2), (.1, -.62), (.3, -.25)):                      # tufts
        x, y = int(cx + dx * rx), int(foot + dy * h)
        paint(g, {(x, y), (x + 1, y - 1)}, GRASS)


def track(g, pts, seed=5):
    """A dirt path, as the outpost's are, but thin: pale earth with a darker lower edge."""
    rnd = lcg(seed)
    paint(g, pts, DIRT)
    paint(g, edge(pts, 0, 1) | edge(pts, 1, 0), DIRT_D)
    for x, y in sorted(pts):
        if next(rnd) < .08 and {(x + 1, y), (x, y + 1), (x - 1, y), (x, y - 1)} <= pts:
            g.put(x, y, DIRT_L)


def peak(g, cx, foot, w, h, seed):
    """A rocky height: the left face in the light, the right in shade."""
    rnd = lcg(seed)
    body = poly([(cx - w / 2, foot), (cx - w * .3, foot - h * .45), (cx - w * .1, foot - h * .78), (cx, foot - h),
                 (cx + w * .16, foot - h * .7), (cx + w * .32, foot - h * .36), (cx + w / 2, foot)])
    paint(g, {(x, y) for x, y in grow(body) - body if y < foot}, ROCK_DD)
    for x, y in body:
        ridge = cx + (y - (foot - h)) * .22 + math.sin(y * 1.3 + seed) * .8       # the edge between the two faces
        c = ROCK_L if x < ridge - 2.5 - (foot - y) * .1 else ROCK if x < ridge else ROCK_D
        if y < foot - h * .72 and x < ridge:
            c = '#d9d5e2'                                                         # the top catches the sun
        g.put(x, y, c)
    for _ in range(int(w * h / 26)):
        x, y = int(cx - w / 2 + next(rnd) * w), int(foot - next(rnd) * h * .7)
        if (x, y) in body and (x + 1, y + 1) in body:
            g.put(x, y, ROCK_D)
            g.put(x + 1, y + 1, ROCK_DD)
    for x in range(int(cx - w / 2) - 1, int(cx + w / 2) + 2):                 # grass grown up its foot
        paint(g, rect(x, foot - (x * 7 + seed) % 3, x, foot), GRASS_D if (x + seed) % 3 else GRASS_DD)


def boulder(seed=0):
    im = Img(8, 7)
    shade(im, poly([(1, 5.5), (1.6, 3), (3.4, 1), (5.6, 1.6), (7, 4), (6.6, 6), (1.6, 6)]), ROCK, ROCK_L, ROCK_D)
    if seed % 2:
        im.put(4, 3, ROCK_D)
    return fit(outline(im))[0]


def shrub(seed=0):
    im = Img(8, 7)
    body = ell(3, 3.6, 2.2, 1.9) | ell(5, 3.8, 2.2, 1.9) | ell(4, 2.6, 2, 1.6)
    paint(im, body, LEAF)
    paint(im, body & ell(3.2, 2.6, 2, 1.3), LEAF_L)
    paint(im, edge(body, 0, 1) | edge(body, 1, 0), LEAF_D)
    im.put(3 + seed % 3, 3, ('#ff9ac0', '#fff4d6', '#ffd24a')[seed % 3])
    return fit(outline(im))[0]


def water(g, pts):
    """Water in the outpost pond's colours: dark under the far bank, lighter in the middle."""
    paint(g, pts, WATER)
    paint(g, {(x, y) for x, y in pts if all((x + dx, y + dy) in pts for dx, dy in ((2, 0), (-2, 0), (0, 2), (0, -2)))}, blend(WATER, WATER_L, .35))
    paint(g, edge(pts, 0, -1) | edge(pts, -1, 0), WATER_D)


def bridge(g, cx, cy, n=11):
    """A plank bridge over the river, from left to right."""
    x0, x1 = cx - n // 2, cx + n // 2
    deck = rect(x0, cy - 2, x1, cy + 2)
    paint(g, grow(deck), D)
    paint(g, deck, WOOD_L)
    paint(g, {(x, y) for x, y in deck if (x - x0) % 2}, WOOD)
    paint(g, rect(x0, cy - 2, x1, cy - 2), '#e8c692')
    paint(g, rect(x0, cy + 2, x1, cy + 2), WOOD_D)
    for x in (x0, x1):
        paint(g, {(x, cy - 3), (x, cy + 3)}, WOOD_DD)


def land():
    """The ground: everything but the places themselves."""
    g = Img(W, H, GRASS)
    lawn(g, rect(0, 0, W - 1, H - 1), 11)
    for cx, foot, rx, h in HILLS:
        hill(g, cx, foot, rx, h)

    beach(g, range(W), 0, 23)

    # the river: a stream out of the hills, the pond, and the river down to the sea
    px_, py_, pa, pb = POND
    still = ell(px_, py_, pa, pb) | ell(px_ + 9, py_ - 7, 8, 5)
    wet = stroke(STREAM, 1.5) | still | stroke(RIVER[:6], 2.1) | stroke(RIVER[5:], 2.7)
    sand = {(x, y) for x in range(W) for y in range(H) if g.p[y][x] in (hx(SAND), hx(SAND_D), hx(SAND_L))}
    paint(g, (grow(wet) | grow(still, 2)) - wet - sand, DIRT_D)
    dither(g, grow(still, 3) - grow(still, 2) - wet, DIRT_D)
    water(g, wet)
    for x, y in ((128, 30), (121, 47)):                                      # fish
        paint(g, {(x, y), (x + 1, y), (x + 2, y), (x + 3, y - 1), (x + 3, y + 1)}, blend(WATER, WATER_D, .8))
    sea(g, range(W), 0, 31, 46)                                              # (over the river's mouth)

    # the paths, and the bridge
    dirt = set()
    for way in WAYS:
        dirt |= stroke(way, 2)
    track(g, dirt - wet)
    bridge(g, *BRIDGE)

    # forest: the canopy, a dark line round it and its shade on the grass
    trees = set()
    clearing = ell(*CLEARING)
    for i, outline_ in enumerate(WOODS):
        trees |= woods(g, poly(outline_) - clearing - grow(dirt, 3), 40 + i)
    paint(g, grow(trees) - trees, FAR_LINE)
    shade_ = {(x + dx, y + dy) for x, y in trees for dx, dy in ((1, 2), (2, 3), (0, 3))} - grow(trees)
    darken(g, shade_, .2, '#123a2a')

    # the hills the stream comes from
    for i, (cx, foot, w, h) in enumerate(PEAKS):
        peak(g, cx, foot, w, h, i * 5 + 2)

    # single trees, shrubs and stones
    for i, (x, y, r) in enumerate(sorted(TREES, key=lambda t: t[1])):
        stand(g, tree(60 + i * 7, r), x, y)
    for i, (x, y, what) in enumerate(BITS):
        stand(g, {'rock': boulder(i), 'shrub': shrub(i), 'sign': SIGN, 'log': LOG}[what], x, y)

    pebbles(g, 0, W, 0, 77, 16)
    return g


def beach(g, xs, shift, seed, rise=lambda x: 0):
    """The sand along the bottom, in the columns xs of g; `shift` is where the near land begins in g. `rise`
    says how much higher than along the coast the sand begins in column x (the beach's wide sand)."""
    rnd = lcg(seed)
    for x in xs:
        top = int(coast(x - shift) - 5.5 - 1.5 * math.sin((x - shift) * .08 + 1) - rise(x))
        for y in range(top, H):
            v = next(rnd)
            g.put(x, y, SAND_D if v < .06 else SAND_L if v > .95 else SAND)
        if (x + top) % 2:
            g.put(x, top - 1, SAND)
        g.put(x, top, SAND_D if x % 3 else SAND)


def sea(g, xs, shift, seed, glints):
    """The sea over the sand, with its swell and glints on the water."""
    for x in xs:
        top = int(coast(x - shift))
        for y in range(top, H):
            d = y - top
            g.put(x, y, WATER_L if d < 2 and (x + y) % 2 else WATER if d < 6 or (d == 6 and (x + y) % 2) else WATER_D)
        g.put(x, top, '#eaf8ff' if (x * 7) % 11 < 8 else WATER_L)
        if (x * 5) % 17 < 5:
            g.put(x, top + 4 + (x // 17) % 3, WATER_L)                       # a line of swell
    rnd = lcg(seed)
    x0, span = xs[0], len(xs)
    for _ in range(glints):
        x, y = x0 + int(next(rnd) * span), int(next(rnd) * H)
        n = 1 + int(next(rnd) * 3)
        if all(g.get(x + i, y) in (hx(WATER), blend(WATER, WATER_L, .35)) for i in range(-1, n + 2)) and y < 112 and x + n < x0 + span:
            paint(g, rect(x, y, x + n, y), WATER_L)


def pebbles(g, x0, span, shift, seed, most):
    """Pebbles and shells lying flat on the sand, each two pixels wide with a line of shade under it."""
    sand = {hx(SAND), hx(SAND_L), hx(SAND_D)}
    rnd = lcg(seed)
    lying = []
    for _ in range(3000):
        x, y = x0 + int(next(rnd) * (span - 3)) + 1, int(next(rnd) * 26) + H - 28
        kind = next(rnd)
        free = all(g.get(x + dx, y + dy) in sand for dx in (-1, 0, 1, 2) for dy in (0, 1))
        if not free or y + 2 >= coast(x - shift) or any(abs(x - ox) < 7 for ox, oy in lying):
            continue
        lying.append((x, y))
        a, b = (STONE_L, STONE) if kind < .55 else ('#fff6ee', '#f2a79c') if kind < .85 else ('#ffd9a0', '#e98a4a')
        g.put(x, y, a)
        g.put(x + 1, y, b)
        g.put(x, y + 1, SAND_D)
        g.put(x + 1, y + 1, SAND_D)
        if len(lying) >= most:
            break


# the land beyond the near land's left edge, in its own pixels (0 at its left): deep woods with a glade in them,
# where the Forest is. At the edge it goes on as the near land ends there: trees above and below, grass between.
GLADE = (34, 80, 25, 15)                                               # the Forest's glade: middle, radii
WEST_WAY = [(WEST + 3, 74), (WEST - 6, 74), (WEST - 14, 76), (54, 79)]  # the path on, from the edge into the glade
LUMBER_AT = (16, 16)                                                   # the lumberyard, in a glade of its own above the Forest's
LUMBER_GLADE = (34, 29, 21, 12)
WEST_WAYS = (
    WEST_WAY,
    [(WEST - 8, 74), (61, 64), (57, 52), (51, 41)],                     # off the path, up to the lumberyard
    [(13, 81), (4, 81), (-3, 81)],                                      # out of the glade on the left, to the shore and the beach
)
WEST_WOODS = (
    [(-2, -2), (WEST + 8, -2), (WEST + 8, 66), (WEST - 4, 67), (WEST - 12, 66), (48, 62), (30, 61), (12, 63), (-2, 66)],
    [(-8, 92), (14, 96), (32, 97), (50, 94), (WEST - 12, 86), (WEST - 4, 84), (WEST + 8, 84), (WEST + 8, 112), (-8, 112)],
)


def west_land():
    """The west's picture, WEST + 8 by H (its trees go a little over the edge, under the near land): set at
    SHORE in the whole land (build)."""
    g = Img(WEST + 8, H, GRASS)
    lawn(g, rect(0, 0, WEST + 3, H - 1), 17)
    beach(g, range(WEST + 8), WEST, 29)
    sea(g, range(WEST + 8), WEST, 37, 20)
    pebbles(g, 0, WEST, WEST, 83, 5)
    dirt = set()
    for way in WEST_WAYS:
        dirt |= stroke(way, 2)
    track(g, dirt)
    trees = set()
    for i, outline_ in enumerate(WEST_WOODS):
        trees |= woods(g, poly(outline_) - ell(*GLADE) - ell(*LUMBER_GLADE) - grow(dirt, 3), 70 + i)
    paint(g, grow(trees) - trees, FAR_LINE)
    shade_ = {(x + dx, y + dy) for x, y in trees for dx, dy in ((1, 2), (2, 3), (0, 3))} - grow(trees)
    darken(g, shade_, .2, '#123a2a')
    return g


# the shore, at the far left of the whole land (in its pixels): the west's woods go on along the top and a little
# way along the bottom; between them a meadow, and the sand wide at the bottom: the beach, apart from the Forest.
SHORE_WOODS = (
    [(-2, -2), (SHORE + 2, -2), (SHORE + 2, 66), (50, 62), (34, 56), (18, 54), (6, 58), (-2, 62)],
    [(SHORE + 2, 90), (SHORE - 10, 94), (SHORE - 14, 104), (SHORE - 10, 112), (SHORE + 2, 112)],
)


SHORE_WAY = [(SHORE + 3, 81), (SHORE - 8, 81), (50, 84), (42, 89), (36, 95), (34, 100)]   # on from the Forest, down to the beach


def shore_rise(x):
    """How much higher than along the coast the sand begins in the shore's column x: wide at the beach."""
    return min(1, max(0, (SHORE - 12 - x) / 10)) * (13 + 2 * math.sin(x * .2))


def shore_land():
    """The shore's ground, SHORE by H: set at 0 in the whole land (build)."""
    g = Img(SHORE, H, GRASS)
    lawn(g, rect(0, 0, SHORE - 1, H - 1), 13)
    hill(g, 26, 84, 8, 6)
    beach(g, range(SHORE), N0, 41, shore_rise)
    sea(g, range(SHORE), N0, 43, 14)
    pebbles(g, 0, SHORE - 10, N0, 47, 4)
    sand = {(x, y) for x in range(SHORE) for y in range(H) if g.p[y][x] in (hx(SAND), hx(SAND_D), hx(SAND_L))}
    dirt = stroke(SHORE_WAY, 2)
    track(g, dirt - sand)
    trees = set()
    for i, outline_ in enumerate(SHORE_WOODS):
        trees |= woods(g, poly(outline_) - grow(sand, 1) - grow(dirt, 3), 110 + i)
    paint(g, grow(trees) - trees, FAR_LINE)
    shade_ = {(x + dx, y + dy) for x, y in trees for dx, dy in ((1, 2), (2, 3), (0, 3))} - grow(trees)
    darken(g, shade_, .2, '#123a2a')
    stand(g, tree(150, 4.2), 18, 72)
    stand(g, shrub(5), 10, 76)
    return g


# the land beyond the near land's right edge, in its own pixels (0 at its left; E0 in the whole land's): a range
# of snowy mountains along the top, a river down from them to the sea, woods on both sides. The near land's
# trees, peaks, sand and sea go on over the edge.
RIVER_E = [(66, 14), (65, 24), (62, 33), (59, 43), (57, 53), (55, 63), (56, 73), (54, 83), (51, 92), (49, 102), (48, 112), (48, 128)]
BRIDGE_E = (49, 98)
MOUNTS = ((96, 20, 30, 20), (72, 26, 30, 26), (104, 30, 26, 22), (88, 36, 22, 18))
# two more stand behind the Mountains place (east x 0-56), their feet hidden by its shoulders: its peak is the
# range's front, these rise behind it on either side (clear of the near land's hills, the woods and the river)
BEHIND = ((14, 32, 24, 23), (48, 31, 20, 21))
HOLLOW_E = (71, 94)                                                   # Giant's Hollow's top left, below the mill (in the east's pixels)
EAST_WAYS = (
    [(-3, 94), (6, 95), (14, 98), (20, 101)],                         # the lane, on from the neighborhood
    [(14, 98), (17, 90), (20, 82), (23, 72), (26, 63), (27, 55), (24, 48)],   # and up over the meadow to the mine's mouth
    [(20, 101), (32, 101), (42, 99), (56, 98), (66, 101)],            # over the bridge
    [(66, 101), (67, 92), (73, 82), (76, 76)],                        # and up to the mill (past Giant's Hollow)
)
EAST_WOODS = (
    [(-8, 20), (0, 26), (5, 36), (7, 48), (5, 60), (3, 70), (-8, 78)],    # (kept back from the mountain's foot: a meadow under it)
    [(EAST + 2, 36), (100, 38), (94, 46), (96, 56), (100, 64), (98, 76), (102, 86), (EAST + 2, 90)],
)


def sand_top(x):
    """Where the sand begins in the east's column x: as along the near land."""
    return int(coast(x + W) - 5.5 - 1.5 * math.sin((x + W) * .08 + 1))


def mount(g, cx, foot, w, h, seed):
    """A high mountain: rock lit on the left and shaded on the right, snow over its top third."""
    rnd = lcg(seed)
    body = poly([(cx - w / 2, foot), (cx - w * .3, foot - h * .42), (cx - w * .12, foot - h * .8), (cx, foot - h),
                 (cx + w * .14, foot - h * .74), (cx + w * .3, foot - h * .4), (cx + w / 2, foot)])
    paint(g, {(x, y) for x, y in grow(body) - body if y < foot}, ROCK_DD)
    line = foot - h * .62
    for x, y in body:
        ridge = cx + (y - (foot - h)) * .2 + math.sin(y * 1.1 + seed) * .8
        lit = x < ridge
        snow = y < line + math.sin(x * .9 + seed) * 1.6 + (x - cx) * .08
        if snow:
            c = '#f4f8ff' if lit and x < ridge - 1 else '#d8e2f2' if lit else '#aeb8d0'
        else:
            c = ROCK_L if lit and x < ridge - 2 - (foot - y) * .1 else ROCK if lit else ROCK_D
        g.put(x, y, c)
    for _ in range(int(w * h / 30)):
        x, y = int(cx - w / 2 + next(rnd) * w), int(foot - next(rnd) * h * .55)
        if (x, y) in body and (x + 1, y + 1) in body and g.get(x, y) in (hx(ROCK), hx(ROCK_L)):
            g.put(x, y, ROCK_D)
    for x in range(int(cx - w / 2) - 1, int(cx + w / 2) + 2):
        paint(g, rect(x, foot - (x * 7 + seed) % 3, x, foot), GRASS_D if (x + seed) % 3 else GRASS_DD)


def east_land():
    """The east's ground, EAST by H: set at E0 in the whole land (build)."""
    g = Img(EAST, H, GRASS)
    lawn(g, rect(0, 0, EAST - 1, H - 1), 19)
    # the sand along the coast
    rnd = lcg(53)
    for x in range(EAST):
        top = sand_top(x)
        for y in range(top, H):
            v = next(rnd)
            g.put(x, y, SAND_D if v < .06 else SAND_L if v > .95 else SAND)
        if (x + top) % 2:
            g.put(x, top - 1, SAND)
        g.put(x, top, SAND_D if x % 3 else SAND)
    # the river, down from the mountains
    wet = stroke(RIVER_E[:4], 1.6) | stroke(RIVER_E[3:8], 2.2) | stroke(RIVER_E[7:], 2.8)
    sand = {(x, y) for x in range(EAST) for y in range(H) if g.p[y][x] in (hx(SAND), hx(SAND_D), hx(SAND_L))}
    paint(g, grow(wet) - wet - sand, DIRT_D)
    water(g, wet)
    for x, y in ((57, 68), (52, 96)):                                        # fish
        paint(g, {(x, y), (x + 1, y), (x + 2, y), (x + 3, y - 1), (x + 3, y + 1)}, blend(WATER, WATER_D, .8))
    sea(g, range(EAST), -W, 59, 26)
    # the paths, and the bridge
    dirt = set()
    for way in EAST_WAYS:
        dirt |= stroke(way, 2)
    dirt -= wet
    track(g, dirt - {(x, y) for x, y in dirt if g.get(x, y) in (hx(SAND), hx(SAND_D), hx(SAND_L))})
    bridge(g, *BRIDGE_E)
    # the woods on both sides of the river
    trees = set()
    for i, outline_ in enumerate(EAST_WOODS):
        trees |= woods(g, poly(outline_) - grow(dirt, 3) - grow(wet, 2), 90 + i)
    paint(g, grow(trees) - trees, FAR_LINE)
    shade_ = {(x + dx, y + dy) for x, y in trees for dx, dy in ((1, 2), (2, 3), (0, 3))} - grow(trees)
    darken(g, shade_, .2, '#123a2a')
    # the near land's hills that stand over the edge go on here, drawn the same (the same seeds)
    for i, (cx, foot, w, h) in enumerate(PEAKS):
        if cx + w / 2 + 1 >= W:
            peak(g, cx - W, foot, w, h, i * 5 + 2)
    # the mountains, the far ones first (the river comes out from among them)
    ranges = [(m, i * 7 + 3) for i, m in enumerate(sorted(MOUNTS, key=lambda m: m[1]))] + [(m, 40 + i * 7) for i, m in enumerate(BEHIND)]
    for (cx, foot, w, h), seed in sorted(ranges, key=lambda r: r[0][1]):
        mount(g, cx, foot, w, h, seed)
    for i, (x, y, r) in enumerate(((98, 104, 3.8), (108, 96, 4.4), (7, 88, 4.2), (36, 86, 4.0))):
        stand(g, tree(140 + i * 7, r), x, y)
    stand(g, shrub(4), 44, 90)
    pebbles(g, 60, EAST - 60, -W, 91, 6)
    return g


# ----------------------------------------------------------------- the east's places (in the east's own pixels)


def mountains():
    """The mountains: one high peak at the front of the range, a mine dug into its foot, and a flag on its top. Low
    rocky shoulders on both its sides come down from the range behind, so the peak grows out of it."""
    im = Img(EAST, H)
    for pts, top in (([(1, 40), (6, 33), (11, 29), (15, 27), (20, 30), (26, 36), (28, 40)], 15),
                     ([(36, 40), (40, 34), (44, 30), (47, 29), (50, 32), (53, 37), (54, 40)], 47)):
        body = poly(pts)
        paint(im, {(x, y) for x, y in grow(body) - body if y < 40}, ROCK_DD)
        for x, y in body:
            lit = x < top + (y - 27) * .5
            c = ROCK if lit else ROCK_D
            if lit and (x, y - 1) not in body or (x - 1, y) not in body:
                c = ROCK_L
            elif (x * 5 + y * 3) % 11 == 0:
                c = ROCK_DD if not lit else ROCK_D
            im.put(x, y, c)
        for x in range(min(p[0] for p in pts), max(p[0] for p in pts) + 1):
            paint(im, rect(x, 40 - (x * 7 + 3) % 3, x, 40), GRASS_D if x % 3 else GRASS_DD)
    mount(im, 32, 40, 34, 26, 11)
    for x in range(14, 51):                                                   # (no grass under it: the land's is there)
        for y in range(38, 42):
            if im.get(x, y) in (hx(GRASS_D), hx(GRASS_DD)):
                im.clear(x, y)
    paint(im, rect(31, 11, 31, 15), WOOD_DD)                                  # the flag on the top
    paint(im, rect(32, 11, 34, 12), '#e0483a')
    im.put(35, 12, '#e0483a')
    m = rect(19, 33, 25, 39)                                                  # the mine: timbers round a dark mouth
    paint(im, m, WOOD)
    paint(im, rect(20, 35, 24, 39), '#1a1020')
    paint(im, rect(19, 33, 25, 33), WOOD_L)
    paint(im, rect(21, 36, 23, 39), '#2a1c2a')
    paint(im, rect(26, 39, 29, 39), STONE_D)                                  # rails out of it
    paint(im, rect(26, 37, 28, 38), '#8a8f9a')                                # and a cart
    im.put(26, 36, '#c9a66b')
    im.put(28, 36, '#c9a66b')
    for i, (x, y, r) in enumerate(((10, 44, 3.6), (48, 45, 3.8))):
        stand(im, tree(170 + i * 3, r), x, y, False)
    low = Img(EAST, H)                                                        # (set lower, for its name plate's room)
    low.paste(im, 0, 6)
    return low


def mill():
    """The river: a water mill on its bank, its wheel in the stream, and a raft tied up below it."""
    im = Img(EAST, H)
    stand(im, house(14, 'blue', tall=7, pitch=6, chimney=10, door=7), 78, 68, False)
    cx, cy, r = 64, 64, 5.4                                                   # the wheel, half in the water
    ring = ell(cx, cy, r, r) - ell(cx, cy, r - 1.6, r - 1.6)
    paint(im, grow(ring) | ell(cx, cy, r - 1.6, r - 1.6), D)
    for x, y in ell(cx, cy, r - 1.7, r - 1.7):
        im.clear(x, y)
    paint(im, ring, WOOD)
    paint(im, {(x, y) for x, y in ring if x < cx and y < cy}, WOOD_L)
    for a in range(8):                                                        # spokes, and paddles on the rim
        ang = a * math.pi / 4
        im.line(int(cx), int(cy), int(round(cx + math.cos(ang) * (r - 1))), int(round(cy + math.sin(ang) * (r - 1))), WOOD_D)
        im.put(int(round(cx + math.cos(ang) * (r + .6))), int(round(cy + math.sin(ang) * (r + .6))), WOOD_DD)
    paint(im, {(int(cx), int(cy))}, WOOD_DD)
    paint(im, {(cx - 4, cy + 6), (cx - 2, cy + 6), (cx + 1, cy + 6), (cx + 3, cy + 6)}, '#e8f8ff')       # foam where it turns
    raft = rect(60, 71, 68, 74)                                               # the raft
    paint(im, grow(raft), D)
    paint(im, raft, WOOD_L)
    paint(im, {(x, y) for x, y in raft if x % 2}, WOOD)
    paint(im, rect(60, 74, 68, 74), WOOD_D)
    im.line(69, 72, 72, 70, '#e8c692')
    stand(im, CRATE, 88, 70, False)
    on = Img(EAST, H)                                                         # (set left: the wheel and the raft in the river)
    on.paste(im, -3, 0)
    return on


def hollow_place():
    """Giant's Hollow, below the mill: a deep valley sunk in the grass, its back wall of grey rock with a stream
    falling down it into a pool, the Moss Giant standing on the mossy floor (in the east's pixels)."""
    im = Img(EAST, H)
    x0, y0 = HOLLOW_E
    cx, cy = x0 + 9.5, y0 + 8
    bowl = ell(cx, cy, 9.6, 7.2)
    paint(im, grow(bowl), D)
    paint(im, bowl, LEAF_D)
    back = {(x, y) for x, y in bowl if y < cy - 2 + .9 * math.sin(x * 1.3)}             # the far wall, its foot ragged
    for x, y in back:
        k = (x - cx) * -.35 + (y - cy) * -.5
        im.put(x, y, ROCK_L if k > 2.4 else ROCK if k > 0 else ROCK_D)
    paint(im, {(x, y) for x, y in back if (x, y - 1) not in bowl}, GRASS)        # the grass's lip over it
    paint(im, {(x, y) for x, y in back if (x, y + 1) not in back}, ROCK_DD)
    floor = bowl - back
    paint(im, {(x, y) for x, y in floor if (x + y) % 3 == 0}, LEAF)
    paint(im, {(x, y) for x, y in floor if (x, y + 1) not in bowl}, GRASS_D)     # the near lip
    for y in range(y0 + 2, int(cy) + 1):                                          # the stream falling in, its pool
        im.put(x0 + 4, y, WATER_L)
        im.put(x0 + 5, y, WATER)
    paint(im, {(x0 + 3, int(cy) + 1), (x0 + 4, int(cy) + 1), (x0 + 5, int(cy) + 1), (x0 + 6, int(cy) + 1), (x0 + 4, int(cy) + 2), (x0 + 5, int(cy) + 2)}, WATER)
    im.put(x0 + 4, int(cy) + 1, WATER_L)
    gx, gy = x0 + 12, int(cy) + 3                                                 # the Giant: grey, mossy shoulders, amber eyes
    body = rect(gx - 2, gy - 4, gx + 2, gy - 1) | rect(gx - 1, gy - 6, gx + 1, gy - 5) | {(gx - 1, gy), (gx + 1, gy)}
    paint(im, grow(body) - body, D)
    paint(im, body, STONE)
    paint(im, {(x, y) for x, y in body if x == gx - 2 or y == gy - 6}, STONE_L)
    paint(im, {(x, y) for x, y in body if x == gx + 2}, STONE_D)
    paint(im, {(gx - 2, gy - 4), (gx - 1, gy - 4), (gx + 1, gy - 4), (gx + 2, gy - 4), (gx, gy - 6)}, LEAF_L)
    paint(im, {(gx - 1, gy - 5), (gx + 1, gy - 5)}, '#ffb84a')
    for x, y in ((x0 + 15, int(cy) + 3), (x0 + 7, int(cy) + 4)):                 # bits of the ruins
        im.put(x, y, STONE_L)
        im.put(x + 1, y, STONE_D)
    return im


def lumberyard():
    """The lumberyard in its glade above the Forest's (in the west's pixels): an open shed with a saw, logs
    stacked by their ends, stumps and an axe."""
    im = Img(WEST, H)
    x0, y0 = LUMBER_AT
    track(im, ell(x0 + 18, y0 + 13, 15, 6), 9)                                # trodden ground, sawdust on it
    dither(im, ell(x0 + 18, y0 + 13, 9, 3), '#ecd096')
    shed = Img(20, 16)                                                        # the shed: a roof on four posts
    roof = poly([(0, 6), (3, 1), (17, 1), (20, 6)])
    paint(shed, roof, WOOD)
    paint(shed, {(x, y) for x, y in roof if y < 3}, WOOD_L)
    paint(shed, {(x, y) for x, y in roof if (x + y) % 4 == 0}, WOOD_D)
    paint(shed, rect(2, 7, 2, 14) | rect(17, 7, 17, 14), WOOD_D)
    paint(shed, rect(4, 11, 15, 12), WOOD_L)                                  # the saw bench and its blade
    paint(shed, ell(10, 10, 2.4, 2.4) - ell(10, 10, 1, 1), '#c8d0dc')
    shed.put(9, 9, '#ffffff')
    paint(shed, rect(4, 13, 15, 13), WOOD_DD)
    stand(im, fit(outline(shed))[0], x0 + 11, y0 + 15, False)
    pile = Img(15, 11)                                                        # logs by their ends: 4, 3, 2
    for row, n in enumerate((4, 3, 2)):
        for i in range(n):
            cx, cy = 2 + row * 1.6 + i * 3.4, 8 - row * 3
            end = ell(cx, cy, 1.8, 1.6)
            paint(pile, end, '#dcb983')
            pile.put(int(cx), int(cy), '#b98a56')
            paint(pile, edge(end, 1, 1), WOOD)
    stand(im, fit(outline(pile))[0], x0 + 30, y0 + 15, False)
    stump = lined([".ll.", "cwwc", "cwwc"], dict(l='#dcb983', c=WOOD_D, w=WOOD), 4)
    stand(im, stump, x0 + 24, y0 + 22, False)
    stand(im, stump, x0 + 4, y0 + 21, False)
    paint(im, {(x0 + 25, y0 + 17), (x0 + 26, y0 + 16), (x0 + 27, y0 + 15)}, WOOD_D)     # the axe in the stump
    paint(im, {(x0 + 26, y0 + 15), (x0 + 27, y0 + 14), (x0 + 28, y0 + 14)}, '#c8d0dc')
    stand(im, LOG, x0 + 13, y0 + 24, False)
    return im


def beach_place():
    """The beach, at the bottom of the shore (in the whole land's pixels): a little hut by the land's left
    edge, two umbrellas, towels and a sandcastle with a flag."""
    im = Img(SHORE, H)
    stand(im, house(9, 'teal', tall=5, gable=True, door=3), 10, 112, False)
    for cx, top, colour in ((44, 101, '#e0483a'), (26, 104, '#3f6fb8')):
        u = Img(13, 12)
        dome = {(x, y) for x, y in ell(6, 5, 6, 4) if y <= 5}
        for x, y in dome:
            u.put(x, y, colour if (x // 2) % 2 == 0 else '#fff4d6')
        paint(u, rect(6, 6, 6, 11), WOOD_D)
        stand(im, fit(outline(u))[0], cx, top + 12, False)
    for x0, y0, c in ((46, 113, '#ff9ac0'), (28, 115, '#ffd24a')):           # towels
        paint(im, rect(x0, y0, x0 + 6, y0 + 2), c)
        paint(im, rect(x0, y0 + 1, x0 + 6, y0 + 1), '#fff4d6')
    castle = lined(["....r", "....p", "s.s.p", "sssss", "sdsss"], dict(s=SAND_L, d=SAND_D, p=WOOD_DD, r='#e0483a'), 5)
    stand(im, castle, 18, 117, False)
    return im


# ----------------------------------------------------------------- the places
PLASTER, PLASTER_D = '#eadcb6', '#c9b68a'
ROOFS = {                                                             # tiles: main, lit, shaded, the eaves' edge
    'red': ('#c4563c', '#e3825a', '#963a2c', '#6b2420'), 'blue': ('#3f6fb8', '#6f9fe0', '#2a4a86', '#1b3160'),
    'teal': ('#2f8a8a', '#6fd0c8', '#1a5a62', '#123f46'), 'gold': ('#d9a52c', '#ffd76b', '#a8761c', '#6b4a12'),
    'purple': ('#7a4fb0', '#b08ae0', '#553580', '#3d2a6b'),
}


def lined(rows, palette, w):
    """A small picture from rows of letters, with the outline every standing thing has."""
    im = Img(w + 2, len(rows) + 2)
    im.paste(grid(rows, palette, w), 1, 1)
    return outline(im)


CAMPFIRE = lined([
    "...r...",
    "..rnr..",
    "..nyn..",
    ".rnynr.",
    ".rnynr.",
    "sbrnrbs",
    "SbbbbbS",
], dict(FIRE, b=WOOD, s=STONE_L, S=STONE), 7)
LOG = lined(["llllc", "wwwwc"], dict(l=WOOD_L, w=WOOD, c='#dcb983'), 5)
BARREL = lined(["ttt", "lwd", "hhh", "lwd"], dict(t='#d7a56b', l=WOOD_L, w=WOOD, d=WOOD_D, h=STONE_D), 3)
CRATE = lined(["tttt", "cwwc", "cccc"], dict(t='#dcb983', c='#b98a56', w=WOOD), 4)
LAMP = lined([".y.", "yWy", ".p.", ".p.", ".p.", ".p."], dict(y='#ffd24a', W='#fff6c8', p=WOOD_D), 3)
SIGN = lined(["bbbb.", "bbbbb", "bbbb.", "..p..", "..p..", "..p.."], dict(b='#e2c088', p=WOOD), 5)
BOAT = lined([
    "...rrrrrrrr....",
    "..riisiiisiir..",
    ".riiisiiisiiirr",
    "..rrrrrrrrrrr..",
    "...hhhhhhhhh...",
], dict(r='#e8c692', i=WOOD, s=WOOD_L, h=WOOD_D), 15)


def house(w, roof, tall=6, pitch=6, gable=False, chimney=None, door=2, smoke=False):
    """A small house from the front: plaster between two posts, a tiled roof, a door and a window.

    `w` is how wide the wall is; the eaves stand out a pixel on each side. With `gable` the roof's end faces us.
    """
    rf, rf_l, rf_d, rf_dd = ROOFS[roof]
    if gable:
        pitch = (w + 1) // 2
    im = Img(w + 4, pitch + tall + 10)
    x0, x1, ridge, top = 2, w + 1, 6, pitch + 7
    foot = top + tall - 1
    paint(im, rect(x0, top, x1, foot), PLASTER)
    paint(im, rect(x0, top, x1, top), PLASTER_D)                              # the eaves' shadow
    paint(im, rect(x0, top, x0, foot) | rect(x1, top, x1, foot), WOOD)        # corner posts
    paint(im, rect(x0, foot, x1, foot), STONE)
    dx = x0 + door                                                            # the door
    paint(im, rect(dx, foot - 3, dx + 2, foot), WOOD)
    paint(im, rect(dx, foot - 3, dx + 2, foot - 3), WOOD_DD)
    paint(im, rect(dx + 2, foot - 2, dx + 2, foot), WOOD_D)
    im.put(dx + 1, foot - 1, GOLD_L)
    wx = x1 - 4 if door < w // 2 else x0 + 1                                  # the window, on the other side
    paint(im, rect(wx, top + 1, wx + 3, top + 4), WOOD_DD)
    paint(im, rect(wx + 1, top + 2, wx + 2, top + 3), '#86c8e4')
    im.put(wx + 1, top + 2, '#e2f6ff')
    if chimney is not None:
        cx = x0 + chimney
        paint(im, rect(cx, ridge - 2, cx + 1, ridge + 2), STONE)
        paint(im, rect(cx, ridge - 2, cx, ridge + 2), STONE_L)
        paint(im, rect(cx, ridge - 2, cx + 1, ridge - 2), STONE_D)
    if gable:
        mid = (x0 + x1) / 2
        for y in range(ridge, top + 1):
            half = (y - ridge) + 1.5
            for x in range(x0 - 1, x1 + 2):
                d = abs(x - mid)
                if d <= half - 2 and y > ridge + 1:
                    im.put(x, y, PLASTER if y > ridge + 2 else PLASTER_D)
                elif d <= half:
                    im.put(x, y, rf_l if x < mid - .5 else rf_d if x > mid + .5 else rf)
        im.put(int(mid), top - 2, WOOD_DD)                                    # a window under the ridge
    else:
        for i, y in enumerate(range(ridge, top)):
            inset = 1 if i < pitch // 2 else 0
            for x in range(x0 - 1 + inset, x1 + 2 - inset):
                c = blend(rf_l, '#ffffff', .3) if i == 0 else rf_dd if y == top - 1 else rf_l if i % 2 else rf
                if c == rf and (x + i) % 3 == 0:
                    c = rf_d
                if c == rf_l and x > x1 - 2:
                    c = rf
                im.put(x, y, c)
    outline(im)
    if smoke and chimney is not None:
        paint(im, {(cx + 1, 2), (cx + 1, 1), (cx + 2, 1), (cx + 2, 0)}, '#eeeef5')
        im.put(cx + 1, 2, '#c9c9d8')
    return fit(im)[0]


def outpost():
    """The outpost in small: the cottage, the campfire, and trees round the clearing."""
    im = Img(W, H)
    x0, y0 = 18, 21
    track(im, ell(x0 + 22, y0 + 26, 12, 5), 7)                                # trodden earth round the fire
    dither(im, ell(x0 + 22, y0 + 26, 7, 3) - ell(x0 + 22, y0 + 26, 4, 1.6), '#ecd096')
    for i, (x, y, r) in enumerate(((7, 15, 5), (37, 16, 5.2), (16, 10, 4.5))):       # the trees behind
        stand(im, tree(11 + i * 5, r), x0 + x, y0 + y, False)
    stand(im, house(15, 'red', tall=7, pitch=7, chimney=10, door=2, smoke=True), x0 + 25, y0 + 21, False)
    stand(im, LOG, x0 + 13, y0 + 27, False)
    stand(im, CAMPFIRE, x0 + 22, y0 + 29, False)
    for i, (x, y, r) in enumerate(((4, 30, 4.5), (40, 31, 4.8))):                   # and those in front
        stand(im, tree(31 + i * 5, r), x0 + x, y0 + y, False)
    return im


def reeds(im, x, y, tall):
    """Bulrushes standing in the shallows at (x, y): one stalk for each height given."""
    for i, t in enumerate(tall):
        sx = x + i * 2
        paint(im, rect(sx, y - t, sx, y), LEAF_D)
        paint(im, rect(sx, y - t - 2, sx, y - t), WOOD_D)
        im.put(sx, y - t - 3, LEAF)
        if i % 2 == 0:
            paint(im, {(sx - 1, y - 2), (sx - 1, y - 3), (sx - 2, y - 4)}, LEAF)       # a blade bending away
    im.put(x + 1, y, LEAF_DD)


def pond():
    """What stands on the pond: a pier, a rowing boat, reeds along the bank. The water is the land's."""
    im = Img(W, H)
    reeds(im, 104, 35, (8, 10, 7))
    reeds(im, 139, 31, (9, 11, 8))
    reeds(im, 143, 41, (6, 8))
    for cx, cy, flower in ((112, 31, False), (135, 36, True), (118, 47, False)):      # lily pads
        paint(im, ell(cx, cy, 2.6, 1.6), LEAF_L)
        paint(im, {(int(cx), int(cy)), (int(cx) + 1, int(cy))}, LEAF)
        im.put(int(cx) + 1, int(cy) - 1, LEAF_D)
        if flower:
            im.put(int(cx) - 1, int(cy) - 1, '#ff9ac0')
    # the pier, out from the west bank on three pairs of posts
    deck = rect(100, 38, 118, 41)
    posts = set().union(*[rect(x, 42, x, 44) | rect(x, 35, x, 37) for x in (102, 110, 117)])
    paint(im, grow(deck | posts), D)
    paint(im, deck, WOOD_L)
    paint(im, {(x, y) for x, y in deck if x % 3 == 0}, WOOD)
    paint(im, rect(100, 38, 118, 38), '#e8c692')
    paint(im, rect(100, 41, 118, 41), WOOD_D)
    paint(im, posts, WOOD_D)
    paint(im, {(x, 35) for x in (102, 110, 117)}, WOOD_L)
    im.line(113, 37, 120, 29, WOOD_DD)                                        # a rod left leaning on the rail, its float out
    paint(im, rect(120, 30, 120, 34), '#e8f8ff')
    im.put(120, 35, '#e0483a')
    # the boat, moored off the pier's end, its oars shipped
    im.line(119, 41, 123, 42, '#e8c692')
    stand(im, BOAT, 131, 44, False)
    for side, y in ((-1, 37), (1, 45)):
        paint(im, {(130, y), (129, y + side)}, WOOD_DD)
        paint(im, {(128, y + side * 2), (127, y + side * 3)}, '#e8c692')
    return im


def fountain():
    im = Img(19, 18)
    cx, cy = 9.5, 11.5
    rim = ell(cx, cy, 8, 4)
    paint(im, {(x, y + d) for x, y in rim for d in (1, 2)}, STONE)                     # the basin's wall
    paint(im, {(x, y + 2) for x, y in edge(rim, 0, 1)}, STONE_D)
    paint(im, rim, STONE_L)
    paint(im, edge(rim, 0, 1), STONE)
    pool = ell(cx, cy, 6.2, 2.6)
    paint(im, pool, WATER)
    paint(im, edge(pool, 0, -1), WATER_D)
    paint(im, rect(9, 5, 10, 11), STONE)                                      # the column, and the bowl on it
    paint(im, rect(9, 5, 9, 11), STONE_L)
    paint(im, rect(7, 5, 12, 5), STONE_L)
    paint(im, rect(8, 6, 11, 6), STONE_D)
    outline(im)
    paint(im, {(9, 3), (10, 3), (9, 4), (10, 4), (9, 2)}, '#e8f8ff')                   # water leaping, and falling to both sides
    for sx in (-1, 1):
        for dx, y in ((3, 5), (4, 6), (5, 7), (5, 8), (5, 9)):
            im.put(int(cx + sx * dx - (.5 if sx > 0 else -.5)), y, '#e8f8ff')
        im.put(int(cx + sx * 4), 11, WATER_L)
        im.put(int(cx + sx * 3), 12, WATER_L)
    return im


def yule_tree():
    """The Plaza's tree in winter, small: a fir in three tiers under snow, coloured lights, a star on top."""
    im = Img(15, 22)
    green, dark, light = '#2f7a44', '#1d5232', '#4f9a5a'
    for top, foot, half in ((3, 9, 4), (7, 14, 5.5), (11, 19, 7)):         # three tiers, each wider
        for y in range(top, foot + 1):
            w = half * (y - top + 1) / (foot - top + 1)
            for x in range(int(7 - w), int(7 + w) + 1):
                im.put(x, y, dark if x > 7 + w * .3 else light if x < 7 - w * .5 and y < foot else green)
        for x in range(int(7 - half * .55), int(7 + half * .55) + 1):          # snow lying on the tier
            im.put(x, top + 1 + abs(x - 7) // 2, '#f4f8ff')
    paint(im, rect(6, 20, 8, 21), '#6a4428')                                    # the trunk
    for i, (x, y) in enumerate(((5, 8), (9, 7), (4, 13), (8, 12), (11, 14), (3, 18), (7, 17), (10, 18), (12, 19))):
        im.put(x, y, ('#ff4a4a', '#ffd24a', '#5fb4ff', '#ff8ad8')[i % 4])
    outline(im)
    paint(im, {(7, 0), (6, 1), (7, 1), (8, 1), (7, 2)}, '#ffd24a')             # the star
    return im


def stall(colour, shift=0):
    """A market stall: a counter of wares under a striped awning."""
    st = Img(15, 15)
    paint(st, rect(2, 4, 2, 12) | rect(12, 4, 12, 12), WOOD)
    paint(st, rect(2, 8, 12, 11), WOOD_L)
    paint(st, rect(2, 10, 12, 11), WOOD)
    for k, gx in enumerate((4, 6, 8, 10)):
        st.put(gx, 7, ('#e0483a', '#ffd24a', '#5fb04e', '#ff9ac0')[(k + shift) % 4])
    for x in range(1, 14):
        c = colour if ((x - 1) // 2) % 2 == 0 else '#fff4d6'
        paint(st, rect(x, 2, x, 4), c)
        if ((x - 1) // 2) % 2 == 0:
            st.put(x, 5, c)
    return fit(outline(st))[0]


PLAZA_MIDDLE = (44 + 21, 76 + 19 + 5)       # where the fountain stands (in winter, the tree), in the land's pixels


def plaza(fountain_=True):
    """A paved square: the fountain in the middle (none with fountain_=False), two market stalls behind it."""
    im = Img(W, H)
    x0, y0 = 44, 76
    cx, cy = x0 + 21, y0 + 19
    floor = rect(x0 + 2, y0 + 9, x0 + 39, y0 + 28) | rect(x0, y0 + 11, x0 + 41, y0 + 26)
    paint(im, floor, STONE_L)
    for x, y in floor:
        if (y - y0) % 4 == 1 or (x + ((y - y0) // 4) * 3) % 6 == 0:
            im.put(x, y, STONE)
    paint(im, floor & (ell(cx, cy + 1, 13, 7) - ell(cx, cy + 1, 11.4, 5.6)), STONE)    # a round of darker stones
    paint(im, edge(floor, 0, 1) | edge(floor, 1, 0), STONE_D)
    paint(im, grow(floor) - floor, STONE_DD)
    stand(im, stall('#e0483a'), x0 + 10, y0 + 14, False)
    stand(im, stall('#3f6fb8', 1), x0 + 32, y0 + 14, False)
    stand(im, CRATE, x0 + 4, y0 + 19, False)
    stand(im, BARREL, x0 + 38, y0 + 19, False)
    if fountain_:
        stand(im, fountain(), cx, cy + 5, False)
    stand(im, LAMP, x0 + 5, y0 + 27, False)
    stand(im, LAMP, x0 + 37, y0 + 27, False)
    return im


def forest():
    """The Forest: dark old trees round a mossy clearing, a ring of grey stones standing in it. Drawn in the
    west's pixels, in its glade beyond the near land."""
    im = Img(WIDE, H)
    cx, cy = GLADE[0], GLADE[1] + 2
    x0, y0 = cx - 19, cy - 17
    paint(im, ell(cx, cy, 14, 8), '#2f5e3a')                               # the clearing, in the trees' shade
    paint(im, ell(cx, cy, 11.5, 6.4), '#4b8a47')
    paint(im, ell(cx - 1, cy - 1, 7, 3.5), '#5ea052')
    for dx, dy, r, seed in ((3, 8, 4.4, 301), (12, 5, 4.8, 302), (23, 4, 4.6, 303), (34, 7, 4.4, 308)):
        stand(im, tree(seed, r, dark=.5), x0 + dx, y0 + dy, False)
    ring = sorted((int(round(cx + math.cos(a) * 8.5)), int(round(cy + math.sin(a) * 4.6))) for a in (math.pi * 2 * (i + .5) / 6 for i in range(6)))
    for x, y in sorted(ring, key=lambda q: q[1]):                          # the old stones, the far ones first
        paint(im, rect(x - 1, y - 4, x + 2, y + 1), D)
        paint(im, rect(x, y - 3, x + 1, y), STONE_L)
        paint(im, rect(x + 1, y - 3, x + 1, y), STONE)
    for dx, dy, r, seed in ((0, 22, 4.2, 304), (38, 22, 4.4, 305), (6, 31, 4.4, 306), (32, 31, 4.6, 307)):
        stand(im, tree(seed, r, dark=.42), x0 + dx, y0 + dy, False)
    return im


def neighborhood():
    """Five small houses along a lane, each with a roof of its own colour. The lane is the land's, like every path."""
    im = Img(W, H)
    x0, y0 = 116, 73
    stand(im, house(11, 'blue', gable=True), x0 + 9, y0 + 14, False)                     # the back row
    stand(im, tree(83, 4.6), x0 + 23, y0 + 13, False)
    stand(im, house(12, 'red', chimney=8), x0 + 37, y0 + 14, False)
    stand(im, house(11, 'gold', door=6), x0 + 6, y0 + 32, False)                         # and the front one
    stand(im, shrub(1), x0 + 14, y0 + 33, False)
    stand(im, house(11, 'purple', gable=True, door=6), x0 + 22, y0 + 33, False)
    stand(im, shrub(2), x0 + 30, y0 + 33, False)
    stand(im, house(11, 'teal', chimney=2), x0 + 38, y0 + 32, False)
    return im


# ------------------------------------------------------------------ the whole
def plate(pid, p):
    """About where the game sets a place's name plate, in map pixels: (left, top, right, bottom). Two lines,
    the name over a word or two; as wide as the longer at about 4 map pixels a letter."""
    mid = p['at'][0] + p['img'].w / 2
    wide = max(len(p['name']), len('Coming soon') if pid not in OPEN else len('Go there')) * 4 + 6
    return (mid - wide / 2, p['at'][1] - 16, mid + wide / 2, p['at'][1] - 1)


def check(places):
    """Stops if a place leaves no room for its name plate, or a plate would cover another plate or place."""
    for pid, p in places.items():
        (x, y), w, h = p['at'], p['img'].w, p['img'].h
        l, t, r, b = plate(pid, p)
        if x < 0 or x + w > WIDE or y + h > H or t < 0 or l < 0 or r > WIDE:
            sys.exit(f'world map: {pid} at {(x, y)}, {w}x{h}, leaves no room for its name plate')
        for other, q in places.items():
            if other == pid:
                continue
            ol, ot, orr, ob = plate(other, q)
            if other > pid and l < orr and ol < r and t < ob and ot < b:
                sys.exit(f'world map: the name plates of {pid} and {other} would overlap')
            qx, qy = q['at']
            # the middle of a place is what a finger presses: no plate may lie over it
            cx, cy = qx + q['img'].w / 2, qy + q['img'].h / 2
            if l - 2 <= cx <= r + 2 and t - 2 <= cy <= b + 2:
                sys.exit(f'world map: the name plate of {pid} would cover {other}')


OPEN = {'outpost', 'plaza', 'forest', 'lake', 'river', 'mountains', 'hollow'}          # the places that can be gone to: the rest say "Coming soon" (js/ui/screens/map.js)


def build():
    """The whole land and its places: {'size', 'ground', 'places': {id: {'name', 'img', 'at'}}}, all in the
    whole land's pixels."""
    places = {}
    for pid, name, draw in (('outpost', 'Outpost', outpost), ('lake', 'Lake', pond), ('plaza', 'Plaza', plaza),
                            ('neighborhood', 'Neighborhood', neighborhood)):
        img, (x, y) = fit(draw())
        places[pid] = {'name': name, 'img': img, 'at': (x + N0, y)}
        if pid == 'plaza':
            # in winter its fountain makes room for the tree: the square without it (to be snowed on), and
            # the tree to stand on it after, where the fountain stood (in the picture's own pixels)
            tree_ = yule_tree()
            mx, my = PLAZA_MIDDLE
            places[pid]['winter'] = {'bare': crop(plaza(False), x, y, x + img.w - 1, y + img.h - 1),
                                     'over': [(tree_, (mx - x - tree_.w // 2, my - y - tree_.h + 1))]}
    for pid, name, draw in (('forest', 'Forest', forest), ('lumberyard', 'Lumberyard', lumberyard)):
        img, (x, y) = fit(draw())
        places[pid] = {'name': name, 'img': img, 'at': (x + SHORE, y)}
    img, at = fit(beach_place())
    places['beach'] = {'name': 'Beach', 'img': img, 'at': at}
    for pid, name, draw in (('mountains', 'Mountains', mountains), ('river', 'River', mill), ('hollow', "Giant's Hollow", hollow_place)):
        img, (x, y) = fit(draw())
        places[pid] = {'name': name, 'img': img, 'at': (x + E0, y)}
    check(places)
    ground = Img(WIDE, H, GRASS)
    ground.paste(shore_land(), 0, 0)
    ground.paste(west_land(), SHORE, 0)
    ground.paste(land(), N0, 0)
    ground.paste(east_land(), E0, 0)
    return {'size': (WIDE, H), 'ground': ground, 'places': places}


if __name__ == '__main__':
    made = build()
    out = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'build', 'preview'))
    whole = made['ground'].copy()
    for pid, p in made['places'].items():
        whole.paste(p['img'], *p['at'])
        print(f"{pid}: at {p['at']}, {p['img'].w}x{p['img'].h}")
    whole.save(os.path.join(out, 'worldmap.png'), 4)
    sheet([p['img'] for p in made['places'].values()], 4, pad=4, bg='#7d8fa0', labels=list(made['places']), cell=(48, 36)).save(os.path.join(out, 'worldmap-parts.png'), 6)
    print('written to', out)
