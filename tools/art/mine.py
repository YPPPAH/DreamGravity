"""The mine under the Mountains: a room of the Mountains the player walks around in, and digs.

Its stone is not in its picture: which cells are rock, ore or dug changes every day and as players dig
(js/game/mine.js lays a day's mine out; js/ui/mine.js draws it). What is drawn here:
- the floor everywhere (ground.png), with the track coming in at the bottom, the start cavern's minecart, lanterns
  and a crate of picks, and the sign at the way out;
- the pieces the page draws the rock with (tiles.png): for each kind of rock a 64 x 64 top that repeats (each cell
  shows its quarter of it, by where it is, so a mass of rock has no seams), its face seen from the front, the dark
  of rock nobody has seen yet, ore in the rock, the hidden finds, cracks, and rubble on a dug floor.

The floors below the first (minedeep.py draws their own pieces): a bigger room, js/data/mine-deep.js, the same tiles in
colder, darker rock (top-*-deep, face-*-deep, floor-deep: mine-deep.js names them as the first floor's), the lower floor's
ores, the rope in the middle of its start cavern; and the shaft that shows where the first floor's hidden way down was
broken (shaft.png).

Run on its own:  python3 mine.py [sheets dir]   (build.py runs it too)
"""
import json
import math
import os
import sys

import mineart
import minedeep
from lake import _flat, _prop
from px import Img, blend, lcg
from world import (GOLD, GOLD_D, GOLD_L, ROCK, ROCK_D, ROCK_DD, ROCK_L, STEEL_D, STEEL_L, WOOD, WOOD_D, WOOD_DD, WOOD_L, crop, ell, fit,
                   hero_sheet, lantern, outline, over, paint, poly, rect, shadow)

COLS, ROWS, CELL16 = 100, 96, 16
TEX = 128                                             # the rock's tops, faces and the floor repeat every 128 pixels (8 cells)
W, H = COLS * CELL16, ROWS * CELL16
CELL = 4                                              # the walk grid's squares (as every map's)
VIEW = (124, 200)
# the start cavern (open every day), in cells: its middle and half sizes; the way out at the bottom, under it
START = (COLS / 2, ROWS - 3.0, 4.4, 2.2)
EXIT = (COLS // 2 - 1, COLS // 2)                     # the bottom row's open cells
MIDX = COLS // 2 * CELL16
SPAWN = (MIDX, H - 10)
CART = (MIDX - 13, H - 76)
RAIL_TOP = H - 58
# the floors below: about twice the first floor's room, reached in the middle (the rope's cell), no way out at the bottom
COLS2, ROWS2 = 140, 136
W2, H2 = COLS2 * CELL16, ROWS2 * CELL16
START2 = (COLS2 / 2, ROWS2 / 2, 4.6, 3.4)
ROPE = (int(START2[0]) * CELL16 + 8, int(START2[1]) * CELL16 + 10)      # the rope's foot: the middle of its cell, low in it
SPAWN2 = (ROPE[0], ROPE[1] + 18)

# each rock's colours, light to darkest: what its top, its face and its edges are drawn with
BASES = {
    'dirt': ('#d0a468', '#ac8050', '#7e5636', '#3e2818'),
    'stone': (ROCK_L, ROCK, ROCK_D, ROCK_DD),
    'hard': ('#7c8296', '#5c6174', '#444858', '#2b2e3b'),
    'wall': ('#4a4458', '#383344', '#2a2633', '#1a1722'),
}
FOG = ('#16131d', '#0f0d15', '#0a0910')
FLOOR, FLOOR_L, FLOOR_D, FLOOR_DD = '#4a3c32', '#5a4a3e', '#382d26', '#271f1a'
ORES = {                                               # light, middle, dark
    'coal': ('#5a5468', '#26222c', '#0e0c12'),
    'copper': ('#f2a650', '#cc732c', '#7a3e16'),
    'tin': ('#e6ecf2', '#a3acb9', '#5e6775'),
    'iron': ('#e0aa90', '#a8644c', '#5a3022'),
    'gold': (GOLD_L, GOLD, GOLD_D),
    'quartz': ('#ffffff', '#e2dcf2', '#9c94b8'),
    'obsidian': ('#8a6ab8', '#3a2a50', '#140c1e'),
    'gem': None,                                       # (each nugget its own stone: red, blue, green, purple)
}
GEMS = (('#ff8a8a', '#d8262e', '#7a0e14'), ('#9ad0ff', '#2f6fd8', '#12306e'), ('#9af0a8', '#22a84a', '#0e5424'), ('#e0b0ff', '#9a4ad8', '#4a1a6e'))


def tor(seed, size, n):
    """Seed points in a square that repeats."""
    rnd = lcg(seed)
    return [(next(rnd) * size, next(rnd) * size) for _ in range(n)]


def wrapd(a, b, size):
    d = abs(a - b) % size
    return min(d, size - d)


def owners(pts, size, stretch=1.0):
    """Which seed each pixel of a repeating square is nearest to (its stone)."""
    return [[min(range(len(pts)), key=lambda i: wrapd(x + .5, pts[i][0], size) ** 2 + (wrapd(y + .5, pts[i][1], size) * stretch) ** 2)
             for x in range(size)] for y in range(size)]


def pnoise(x, y, cells, size, seed):
    """Smooth value noise that repeats every `size` pixels (`cells` values across)."""
    def at(i, j):
        i, j = i % cells, j % cells
        return ((i * 73856093) ^ (j * 19349663) ^ (seed * 83492791)) % 1009 / 1008
    gx, gy = x / size * cells, y / size * cells
    i, j = math.floor(gx), math.floor(gy)
    fx, fy = gx - i, gy - j
    fx, fy = fx * fx * (3 - 2 * fx), fy * fy * (3 - 2 * fy)
    top = at(i, j) + (at(i + 1, j) - at(i, j)) * fx
    bot = at(i, j + 1) + (at(i + 1, j + 1) - at(i, j + 1)) * fx
    return top + (bot - top) * fy


def relief(seed, size, octaves):
    """Lumpy ground for a rock's top: repeating noise, lit from the top left (each pixel against the one up and left
    of it), so it reads as bumps and hollows. Values about 0 to 1."""
    v = [[sum(pnoise(x, y, cells, size, seed + k) * w for k, (cells, w) in enumerate(octaves)) for x in range(size)] for y in range(size)]
    return [[v[y][x] + (v[y][x] - v[(y - 2) % size][(x - 2) % size]) * 2.6 for x in range(size)] for y in range(size)]


BAYER = ((0, 8, 2, 10), (12, 4, 14, 6), (3, 11, 1, 9), (15, 7, 13, 5))


def toned(im, field, tones, lo=.2, hi=.85):
    """Paints a field of values in a few tones, dithered where one gives way to the next."""
    n = len(tones) - 1
    for y, row in enumerate(field):
        for x, v in enumerate(row):
            t = max(0, min(n - 1e-6, (v - lo) / (hi - lo) * n))
            k = int(t)
            im.put(x, y, tones[min(n, k + 1)] if t - k > (BAYER[y % 4][x % 4] + .5) / 16 else tones[k])


def cracks(im, seed, size, n, dark, light, steps=(5, 14)):
    """Thin cracks wandering through rock, a lit lip under each."""
    rnd = lcg(seed)
    for _ in range(n):
        x, y = next(rnd) * size, next(rnd) * size
        a = next(rnd) * math.pi * 2
        for _ in range(int(steps[0] + next(rnd) * (steps[1] - steps[0]))):
            a += (next(rnd) - .5) * 1.1
            x, y = x + math.cos(a), y + math.sin(a) * .8
            px_, py_ = int(x) % size, int(y) % size
            im.put(px_, py_, dark)
            if im.get(px_, (py_ + 1) % size)[:3] != tuple(int(dark[i:i + 2], 16) for i in (1, 3, 5)):
                im.put(px_, (py_ + 1) % size, light)


def rock_top(base, seed, size=TEX, n=26, specks=0, stretch=1.25, pal=BASES, speck=None):
    """Rock seen from above, as the boulders outside are drawn: chunks of stone of many sizes, each a little dome lit
    from the top left (lighter on its upper left, darker on its lower right); a dark seam only where one chunk sits
    lower than the next, a lit ridge where it sits higher; a few cracks and pits; flecks of quartz in hard rock."""
    L, M, D, DD = pal[base]
    rnd = lcg(seed)
    pts = tor(seed, size, n)
    own = owners(pts, size, stretch)
    height = [next(rnd) for _ in pts]
    tone = [(next(rnd) - .5) * .28 for _ in pts]
    reach = [0.0] * n                                      # each chunk's size: how far its pixels lie from its middle
    for y in range(size):
        for x in range(size):
            i = own[y][x]
            reach[i] = max(reach[i], math.hypot(wrapd(x + .5, pts[i][0], size), wrapd(y + .5, pts[i][1], size) * stretch))
    tones = (blend(M, DD, .55), blend(M, D, .6), M, blend(M, L, .45), blend(M, L, .85))
    field = []
    for y in range(size):
        row = []
        for x in range(size):
            i = own[y][x]
            dx = ((x + .5 - pts[i][0] + size / 2) % size - size / 2) / max(3, reach[i])
            dy = ((y + .5 - pts[i][1] + size / 2) % size - size / 2) / max(3, reach[i])
            row.append(.55 - dx * .32 - dy * .42 + tone[i] + (pnoise(x, y, 16, size, seed) - .5) * .18)
        field.append(row)
    im = Img(size, size)
    toned(im, field, tones, .1, 1.0)
    o = lambda x, y: own[y % size][x % size]
    for y in range(size):
        for x in range(size):
            i = o(x, y)
            for j in (o(x + 1, y), o(x, y + 1)):
                if j != i and abs(height[i] - height[j]) > .25:
                    im.put(x, y, DD if height[i] < height[j] else D)
                    break
            else:
                j = o(x - 1, y) if o(x - 1, y) != i else o(x, y - 1)
                if j != i and height[i] > height[j] + .25:
                    im.put(x, y, blend(M, L, .9))
    cracks(im, seed + 5, size, 7, DD, blend(M, L, .5), steps=(4, 9))
    for _ in range(30):                                   # pits: a dark pixel, lit under
        x, y = int(next(rnd) * size), int(next(rnd) * size)
        im.put(x, y, D)
        im.put((x + 1) % size, (y + 1) % size, blend(M, L, .5))
    for _ in range(specks):                               # flecks of quartz in it (or of the floor's own glints: `speck`)
        x, y = int(next(rnd) * size), int(next(rnd) * size)
        im.put(x, y, speck or blend(L, '#ffffff', .45))
    return im


def dirt_top(seed, size=TEX, pal=BASES):
    """Packed earth seen from above: soft patches, pebbles with their light side up, a few roots of dark."""
    L, M, D, DD = pal['dirt']
    im = Img(size, size)
    for y in range(size):
        for x in range(size):
            v = pnoise(x, y, 8, size, seed) * .7 + pnoise(x, y, 16, size, seed + 3) * .3
            c = blend(M, D, .45) if v < .38 else blend(M, L, .25) if v > .66 else M
            if (x + y * 2) % 7 == 0 and v < .5:
                c = blend(c, D, .4)
            im.put(x, y, c)
    rnd = lcg(seed + 11)
    for _ in range(80):                                   # pebbles
        cx, cy = next(rnd) * size, next(rnd) * size
        r = 1.1 + next(rnd) * 1.3
        for x, y in ell(cx, cy, r, r * .8):
            im.put(x % size, y % size, ROCK_D)
        im.put(int(cx) % size, int(cy - r * .4) % size, ROCK_L)
        im.put(int(cx + r * .5) % size, int(cy + r * .6) % size, DD)
    return im


def fog_top(seed, size=TEX):
    """Rock nobody has seen yet: near black, only a hint of its bumps in it."""
    a, b, c = FOG
    im = Img(size, size)
    toned(im, relief(seed, size, ((4, .6), (8, .4))), (c, b, a), .25, .85)
    return im


def floor_tex(seed, size=TEX, tones=None, lit='#7a6650'):
    """The trodden floor of a tunnel: earth in patches, grit, small stones lit on top."""
    im = Img(size, size)
    field = [[pnoise(x, y, 6, size, seed) * .65 + pnoise(x, y, 16, size, seed + 1) * .35 for x in range(size)] for y in range(size)]
    tones = tones or (FLOOR_DD, FLOOR_D, FLOOR, FLOOR_L)
    toned(im, field, tones, .2, .8)
    rnd = lcg(seed + 3)
    for _ in range(70):
        cx, cy = next(rnd) * size, next(rnd) * size
        r = .7 + next(rnd) * 1.1
        for x, y in ell(cx, cy, r + .2, r * .75):
            im.put(x % size, y % size, tones[0])
        im.put(int(cx) % size, int(cy - r * .5) % size, lit)
    return im


def face(base, seed, size=TEX, h=8, pal=BASES):
    """A rock's face seen from the front (where the cell below it is open): lit along its top, cracks running down,
    darker to its foot. It repeats across every 64 pixels."""
    L, M, D, DD = pal[base]
    im = Img(size, h)
    rnd = lcg(seed)
    splits = {int(next(rnd) * size): 2 + int(next(rnd) * (h - 3)) for _ in range(18)}
    for y in range(h):
        for x in range(size):
            v = pnoise(x, y * 3, 16, size, seed)
            c = L if y == 0 else blend(M, L, .2) if y == 1 else M if y < h - 3 else D if y < h - 1 else DD
            if 1 < y < h - 1 and v < .35:
                c = blend(c, D, .5)
            if base == 'dirt':                                # earth: darker than its top, clods and small stones in it
                c = blend(c, D, .45)
                if pnoise(x, y * 2, 32, size, seed + 4) > .62 and y < h - 2:
                    c = blend(c, DD, .4)
                if (x * 7 + y * 3) % 23 == 0 and 1 < y < h - 2:
                    c = '#6a6478'
            if x in splits and 1 <= y <= splits[x] and base != 'dirt':
                c = DD if y < splits[x] else D
            if (x - 1) in splits and 1 <= y < splits[x - 1] and base != 'dirt':
                c = blend(c, L, .35)
            im.put(x, y, c)
    return im


def nuggets(kind, seed):
    """Ore showing in the top of a rock: a few lumps, each outlined, lit on one corner."""
    im = Img(16, 10)
    rnd = lcg(seed)
    n = 4 if kind != 'gold' else 3
    for i in range(n):
        cx, cy = 2.5 + next(rnd) * 11, 2 + next(rnd) * 6
        L, M, D = ORES[kind] if ORES[kind] else GEMS[int(next(rnd) * 4)]
        r = 1.0 + next(rnd) * .9 + (.4 if kind in ('coal', 'iron') else 0)
        lump = ell(cx, cy, r + .3, r)
        if kind in ('quartz', 'gem', 'obsidian'):          # crystals stand up in points
            lump = poly([(cx - r, cy + r), (cx - r * .4, cy - r * 1.6), (cx + r * .5, cy - r * 1.2), (cx + r, cy + r)])
        for x, y in lump:
            if 0 <= x < 16 and 0 <= y < 10:
                im.put(x, y, M)
        for x, y in lump:
            if 0 <= x < 16 and 0 <= y < 10 and (x - 1, y) not in lump and (x, y - 1) not in lump:
                im.put(x, y, L)
            elif 0 <= x < 16 and 0 <= y < 10 and ((x + 1, y) not in lump or (x, y + 1) not in lump):
                im.put(x, y, D)
    return outline(im, '#141018')


def find_pic(kind):
    """The hidden finds, as they show in the rock once it is seen: a geode, a fossil, a buried chest, crystals."""
    im = Img(16, 14)
    if kind == 'geode':
        body = ell(8, 7, 6, 5)
        paint(im, body, '#8a7a6a')
        for x, y in body:
            if (x - 1, y) not in body or (x, y - 1) not in body:
                im.put(x, y, '#b0a090')
        inside = ell(9, 7, 3.6, 3)
        for x, y in inside:
            im.put(x, y, '#9a4ad8' if (x + y) % 2 else '#e0b0ff')
        paint(im, ell(9, 7, 1.4, 1.2), '#ffffff')
        for x, y in ell(9, 7, 4.2, 3.6) - inside:
            if (x, y) in body:
                im.put(x, y, '#5a4a3e')
    elif kind == 'fossil':
        paint(im, ell(8, 7, 6.2, 5.4), '#c8b48c')
        for x, y in ell(8, 7, 6.2, 5.4):
            if (x + 1, y) not in ell(8, 7, 6.2, 5.4) or (x, y + 1) not in ell(8, 7, 6.2, 5.4):
                im.put(x, y, '#8a7656')
        a, r = 0.0, 4.6
        while r > .6:                                      # the shell's spiral
            im.put(round(8 + math.cos(a) * r), round(7 + math.sin(a) * r * .85), '#6a5638')
            a += .45
            r -= .13
        for i in range(0, 12, 2):
            a = i * .52
            im.put(round(8 + math.cos(a) * 3), round(7 + math.sin(a) * 2.6), '#efe2c0')
    elif kind == 'chest':
        box = rect(2, 5, 13, 12)
        paint(im, box, WOOD)
        paint(im, rect(2, 4, 13, 6), WOOD_L)
        paint(im, rect(2, 2, 13, 3), WOOD_D)
        paint(im, rect(3, 1, 12, 1), WOOD_L)
        for x in (4, 11):
            paint(im, rect(x, 1, x, 12), STEEL_D)
        paint(im, rect(7, 5, 8, 7), GOLD)
        im.put(7, 5, GOLD_L)
        for x in range(2, 14):
            im.put(x, 12, WOOD_DD)
        for x in range(1, 15):                             # earth over its foot: it is still half buried
            if (x * 5) % 3:
                im.put(x, 13, '#634630')
    elif kind == 'bigchest':
        # the boosted chest beside the way down (2026-12-30): a chest of red-stained wood bound in gold, a blue gem for
        # its lock, a glint on its lid; set on the floor, not buried
        RED, RED_L, RED_D, RED_DD = '#9a3a2a', '#c45a3e', '#6e2418', '#4a160e'
        paint(im, rect(1, 6, 14, 12), RED)
        paint(im, rect(1, 3, 14, 5), RED_L)
        paint(im, rect(2, 2, 13, 2), RED_L)
        paint(im, rect(3, 1, 12, 1), blend(RED_L, '#ffffff', .25))
        for x in range(1, 15):
            im.put(x, 12, RED_DD)
            im.put(x, 6, RED_D)                            # the lid's shadow on the box
        for x in (3, 12):                                  # gold bands over lid and box
            paint(im, rect(x, 1, x, 12), GOLD)
            im.put(x, 1, GOLD_L)
            im.put(x, 3, GOLD_L)
            im.put(x, 11, GOLD_D)
            im.put(x, 12, GOLD_D)
        paint(im, rect(1, 5, 14, 5), GOLD)                 # the gold rim where the lid shuts
        for x in range(1, 15, 3):
            im.put(x, 5, GOLD_L)
        for x, y in ((1, 3), (14, 3), (1, 11), (14, 11)):  # gold corners
            im.put(x, y, GOLD)
        paint(im, rect(6, 4, 9, 8), GOLD)                  # the lock plate, its blue gem
        paint(im, rect(6, 8, 9, 8), GOLD_D)
        paint(im, rect(7, 5, 8, 6), '#3aa8ff')
        im.put(7, 5, '#c8f0ff')
        im.put(8, 6, '#1a5aa8')
        im.put(5, 2, '#fff6c8')                            # a glint on the lid
        im.put(10, 3, '#fff6c8')
        for x in range(2, 14):                             # its shadow on the floor
            im.put(x, 13, '#2a1a14')
    elif kind == 'crystal':
        for cx, top, w, c in ((5, 2, 2, ('#c8f4ff', '#5ec8e8', '#1f6a8a')), (10, 0, 2.4, ('#e6fbff', '#7ad8f0', '#2a7a9a')),
                              (8, 5, 1.8, ('#c8f4ff', '#5ec8e8', '#1f6a8a')), (13, 6, 1.5, ('#c8f4ff', '#5ec8e8', '#1f6a8a'))):
            L, M, D = c
            shard = poly([(cx - w, 13), (cx - w * .6, top + 2), (cx, top), (cx + w * .6, top + 2), (cx + w, 13)])
            paint(im, shard, M)
            for x, y in shard:
                if x < cx:
                    im.put(x, y, L if (x - 1, y) not in shard else blend(L, M, .5))
                elif (x + 1, y) not in shard:
                    im.put(x, y, D)
    return outline(im, '#141018')


def crack(stage):
    """A rock's cracks as it is hit: more and longer the closer it is to giving way."""
    im = Img(16, 16)
    rnd = lcg(40 + stage)
    arms = (3, 5, 7)[stage]
    for i in range(arms):
        a = i / arms * math.pi * 2 + next(rnd) * .7
        x, y = 8.0, 6.5
        for k in range(3 + stage * 2):
            a += (next(rnd) - .5) * .9
            x, y = x + math.cos(a) * 1.2, y + math.sin(a) * 1.0
            px_, py_ = round(x), round(y)
            if 1 <= px_ < 15 and 1 <= py_ < 13:
                im.put(px_, py_, '#0c0a10')
                if im.get(px_ + 1, py_ + 1)[3] == 0 and px_ + 1 < 16 and py_ + 1 < 16:
                    im.put(px_ + 1, py_ + 1, '#c8c0d8')
    return im


def rubble(seed):
    """What is left on the floor where rock was dug: a few loose stones and grit."""
    im = Img(16, 16)
    rnd = lcg(seed)
    for _ in range(5):
        cx, cy = 2 + next(rnd) * 12, 3 + next(rnd) * 11
        r = .8 + next(rnd) * 1.2
        st = ell(cx, cy, r + .3, r * .8)
        for x, y in st:
            if 0 <= x < 16 and 0 <= y < 16:
                im.put(x, y, ROCK_D)
        if 0 <= int(cx) < 16 and 0 <= int(cy - r * .5) < 16:
            im.put(int(cx), int(cy - r * .5), ROCK_L)
    for _ in range(9):
        x, y = int(next(rnd) * 16), int(next(rnd) * 16)
        im.put(x, y, FLOOR_L if (x + y) % 2 else FLOOR_DD)
    return im


def sign_out():
    """The way out: a post with a board, an arrow down on it, and LIGHT painted the way the miners do."""
    im = Img(20, 26)
    paint(im, rect(9, 8, 10, 25), WOOD_D)
    paint(im, rect(9, 8, 9, 25), WOOD)
    board = rect(1, 2, 18, 12)
    paint(im, board, WOOD_L)
    paint(im, rect(1, 11, 18, 12), WOOD)
    paint(im, rect(1, 2, 18, 2), '#d8a868')
    # a bold arrow down, burnt in dark brown: a thick shaft and a wide head, its right side darker (the user's colour)
    arrow = rect(8, 3, 11, 5) | rect(5, 6, 14, 6) | rect(6, 7, 13, 7) | rect(7, 8, 12, 8) | rect(8, 9, 11, 9) | rect(9, 10, 10, 10)
    for x, y in arrow:
        im.put(x, y, '#24130a' if (x + 1, y) not in arrow else '#5a3418' if (x - 1, y) not in arrow else '#3c2010')
    for x in (3, 16):
        im.put(x, 4, STEEL_L)
    return outline(im)


def crate():
    """A crate of old picks by the cart."""
    im = Img(18, 16)
    paint(im, rect(1, 6, 16, 15), WOOD)
    paint(im, rect(1, 6, 16, 7), WOOD_L)
    for y in (10, 14):
        paint(im, rect(1, y, 16, y), WOOD_D)
    for x, top in ((4, 0), (9, 1), (13, 0)):
        paint(im, rect(x, top + 2, x, 6), WOOD_L)
        paint(im, rect(x - 2, top + 1, x + 2, top + 2), STEEL_L if x != 9 else STEEL_D)
        im.put(x - 2, top + 3, STEEL_D)
        im.put(x + 2, top + 3, STEEL_D)
    return outline(im)


def land():
    """The floor under everything: one flat colour (the page draws the floor with the rock, from tiles.png: only
    where it has been reached)."""
    return Img(W, H, FLOOR_D)


def track():
    """The track coming in at the bottom, from the way out up to a log buffer (drawn under everything)."""
    w, h = 26, H - RAIL_TOP + 4
    im = Img(w, h)
    mid = w // 2
    mineart.track(im, 4, h - 1, (mid - 9, mid + 8), (mid - 9, mid + 8), seed=12)
    for x, y in rect(mid - 12, 1, mid + 11, 3):              # the buffer at its end, a log across
        im.put(x, y, WOOD_D if y == 3 else WOOD)
    for x in (mid - 12, mid + 11):
        im.put(x, 1, mineart.END_L)
        im.put(x, 2, mineart.END)
    return im, (MIDX - mid, RAIL_TOP - 4)


def scene():
    """The places and props: the way out, the track, and the start cavern's cart, lanterns and crate."""
    places, props = {}, []
    s = sign_out()
    at = (MIDX - 40, H - 44)
    places['out'] = {'name': 'Way out', 'sprite': 'out', 'img': s, 'at': at, 'size': (s.w, s.h), 'base': at[1] + s.h - 1,
                     'spot': SPAWN, 'face': 'down', 'label': (at[0] + s.w // 2, at[1] - 1), 'to': 'mountains'}

    def prop(sprite, img, at, flat=False):
        img, at = fit(img, at)
        props.append({'sprite': sprite, 'img': img, 'at': at, 'size': (img.w, img.h), 'base': at[1] if flat else at[1] + img.h - 1, 'flat': flat})
    img, at = track()
    prop('track', img, at, flat=True)
    prop('minecart', mineart.minecart(True), CART)
    lamp = lantern()
    for x in (MIDX - 44, MIDX + 40):
        prop('lantern', lamp, (x - lamp.w // 2, H - 58 - lamp.h))
    prop('crate', crate(), (MIDX + 22, H - 38))
    return places, props


def blocks(places, props):
    """The feet of what stands in the mine, [x0, y0, x1, y1]: no walking there (the page closes them, js/game/mine.js
    mineWalk, with the border; the rock it closes as it stands that day)."""
    return [[p['at'][0] + 1, p['base'] - 5, p['at'][0] + p['size'][0] - 2, p['base']] for p in list(places.values()) + props if not p.get('flat')]


class Atlas:
    """The pieces on one sheet: each put in the next free place of its row, its box kept by name."""
    def __init__(self, w):
        self.w, self.parts, self.boxes, self.x, self.y, self.row_h = w, [], {}, 0, 0, 0

    def add(self, name, img):
        if self.x + img.w > self.w:
            self.x, self.y, self.row_h = 0, self.y + self.row_h, 0
        self.parts.append((img, self.x, self.y))
        self.boxes[name] = [self.x, self.y, img.w, img.h]
        self.x += img.w
        self.row_h = max(self.row_h, img.h)

    def image(self):
        out = Img(self.w, self.y + self.row_h)
        for img, x, y in self.parts:
            out.paste(img, x, y)
        return out


def tiles():
    a = Atlas(4 * TEX)
    a.add('top-dirt', dirt_top(3))
    a.add('top-stone', rock_top('stone', 5, n=22))
    a.add('top-hard', rock_top('hard', 8, n=34, specks=40, stretch=1.0))
    a.add('top-wall', rock_top('wall', 13, n=14, stretch=1.4))
    a.add('fog', fog_top(17))
    a.add('floor', floor_tex(23))
    for base in BASES:
        a.add(f'face-{base}', face(base, 21 + len(a.boxes)))
    for kind in ORES:
        for v in range(2):
            a.add(f'ore-{kind}-{v}', nuggets(kind, 100 + v * 31 + len(kind) * 7))
    for kind in ('geode', 'fossil', 'chest', 'crystal'):
        a.add(f'find-{kind}', find_pic(kind))
    for s in range(3):
        a.add(f'crack-{s}', crack(s))
    for v in range(3):
        a.add(f'rubble-{v}', rubble(60 + v * 13))
    # the floors below (minedeep.py): their own ores, then their rock in its colder colours (named for the first floor's
    # pieces with -deep after: js/data/mine-deep.js reads them under the first floor's names)
    for kind in minedeep.DEEP_ORES:
        for v in range(2):
            a.add(f'ore-{kind}-{v}', minedeep.deep_nuggets(kind, 100 + v * 31 + len(kind) * 7))
    D = minedeep.DEEP
    a.add('top-dirt-deep', dirt_top(31, pal=D))
    a.add('top-stone-deep', rock_top('stone', 35, n=24, specks=10, pal=D))
    a.add('top-hard-deep', rock_top('hard', 38, n=36, specks=60, stretch=1.0, pal=D))
    a.add('top-wall-deep', rock_top('wall', 43, n=14, stretch=1.4, pal=D))
    fm, fl, fd, fdd = minedeep.DEEP_FLOOR
    a.add('floor-deep', floor_tex(53, tones=(fdd, fd, fm, fl), lit='#6e6a72'))
    for base in BASES:
        a.add(f'face-{base}-deep', face(base, 61 + len(base), pal=D))
    # the floors further down (minedeep.FLOORS): each its own rock and tunnel floor, named with -f<floor> after (after
    # all the rest, so that no piece above moves on the sheet)
    for f, look in minedeep.FLOORS.items():
        P = look['rock']
        a.add(f'top-dirt-f{f}', dirt_top(31 + f * 100, pal=P))
        a.add(f'top-stone-f{f}', rock_top('stone', 35 + f * 100, n=24, specks=look['specks'][0], pal=P, speck=look['speck']))
        a.add(f'top-hard-f{f}', rock_top('hard', 38 + f * 100, n=36, specks=look['specks'][1], stretch=1.0, pal=P, speck=look['speck']))
        a.add(f'top-wall-f{f}', rock_top('wall', 43 + f * 100, n=14, stretch=1.4, pal=P))
        fm, fl, fd, fdd = look['floor']
        a.add(f'floor-f{f}', floor_tex(53 + f * 100, tones=(fdd, fd, fm, fl), lit=look['lit']))
        for base in BASES:
            a.add(f'face-{base}-f{f}', face(base, 61 + len(base) + f * 100, pal=P))
    # each floor further down's own ore and rare gem (minedeep.FURTHER_ORES, 2026-12-26): last of all, so no piece moves
    for kind in minedeep.FURTHER_ORES:
        for v in range(2):
            a.add(f'ore-{kind}-{v}', minedeep.deep_nuggets(kind, 100 + v * 31 + len(kind) * 7))
    # the boosted chest beside the way down (2026-12-30): after all the rest, so that no piece moves
    a.add('find-bigchest', find_pic('bigchest'))
    return a


def own_piece(name):
    """Whether a piece on the sheet is one floor's own (a floor below's rock: -deep, -f3...): the floors name theirs
    as the first floor's."""
    return name.endswith('-deep') or (len(name) > 3 and name[-3:-1] == '-f' and name[-1].isdigit())


HEADER2 = """\
// The mine's floors below the first (js/game/mine.js: floor 2 and deeper), each a picture of its own, read as
// js/data/mine.js is: MINE2 a room twice the first floor's, MINE3 to MINE6 each a little bigger than the one above.
// None has a way out at the bottom: the player arrives in the start cavern in its middle (`start`), where the rope
// hangs (the place `out`, back up and out to the Mountains). Their `tiles` are the first floor's pieces under the same
// names, their rock in the floor's own colours (the second's colder and darker; the third blue, the fourth rust red, the
// fifth violet, the sixth black with ember in it).
//
// Written by tools/art/build.py (tools/art/mine.py, tools/art/minedeep.py), which also draws the pictures: change it there.
"""


def deep_scene(rope=None, spawn=None):
    """A floor below: the rope in the middle of the start cavern, a lantern either side, a crate of picks. (`rope`: the
    rope's foot, `spawn` where the player arrives: the second floor's when not given.)"""
    rope, spawn = rope or ROPE, spawn or SPAWN2
    places, props = {}, []
    r = minedeep.rope()
    at = (rope[0] - 10, rope[1] - r.h + 1)
    places['out'] = {'name': 'Way out', 'sprite': 'rope', 'img': r, 'at': at, 'size': (r.w, r.h), 'base': rope[1],
                     'spot': spawn, 'face': 'up', 'label': (rope[0], at[1] + 24), 'to': 'mountains'}

    def prop(sprite, img, at):
        img, at = fit(img, at)
        props.append({'sprite': sprite, 'img': img, 'at': at, 'size': (img.w, img.h), 'base': at[1] + img.h - 1, 'flat': False})
    lamp = lantern()
    for x in (rope[0] - 52, rope[0] + 48):
        prop('lantern', lamp, (x - lamp.w // 2, rope[1] - 6 - lamp.h))
    prop('crate', crate(), (rope[0] + 26, rope[1] + 6))
    return places, props


def floor_geo(f):
    """A floor further down (minedeep.FLOORS): its cells, its picture's size, its start cavern (in its middle), the
    rope's foot and where the player arrives, as the second floor's (COLS2 ... SPAWN2) are made."""
    cols, rows = minedeep.FLOORS[f]['size']
    start = (cols / 2, rows / 2, 4.6, 3.4)
    rope = (int(start[0]) * CELL16 + 8, int(start[1]) * CELL16 + 10)
    return {'cols': cols, 'rows': rows, 'w': cols * CELL16, 'h': rows * CELL16, 'start': start, 'rope': rope, 'spawn': (rope[0], rope[1] + 18)}


HEADER = """\
// The mine under the Mountains: a room the player walks around in and digs. Read like the Cave (js/data/cave.js),
// with these things more:
//
//   grid      the mine's cells: [columns, rows, a cell's size]: every day's mine is laid out on them (js/game/mine.js)
//   period    the rock's tops, faces and the floor repeat every so many cells (each cell shows its part)
//   blocks    the feet of what stands in it [x0, y0, x1, y1]: the walk grid is made from them and the border
//             (js/game/mine.js mineWalk)
//   start     the start cavern, open every day: its middle and half sizes [cx, cy, rx, ry], in cells
//   exit      the bottom row's cells left open: the way out
//   tiles     where each piece the rock is drawn with is on tiles.png [x, y, w, h] (js/ui/mine.js)
//   colours   each rock's colours, light to darkest (its edges are drawn with them)
//
// The walk grid closes only the border and the things standing: the rock standing that day closes more (js/ui/mine.js).
//
// Written by tools/art/build.py (tools/art/mine.py), which also draws the pictures: change it there.
"""


def build(root, sheets):
    out_dir = os.path.join(root, 'assets', 'mine')
    os.makedirs(out_dir, exist_ok=True)
    ground = land()
    places, props = scene()
    atlas = tiles()
    # round the mine on a wide screen: its border rock under the dark (js/ui/mine.js lays 92% of it over the mine)
    tile = crop(atlas.image(), *(lambda b: (b[0], b[1], b[0] + 63, b[1] + 63))(atlas.boxes['top-wall']))
    for y in range(tile.h):
        for x in range(tile.w):
            r, g_, b, _ = tile.p[y][x]
            tile.p[y][x] = (round(r * .08 + 6 * .92), round(g_ * .08 + 4 * .92), round(b * .08 + 12 * .92), 255)
    places2, props2 = deep_scene()
    wanted = {'ground.png': ground, 'front.png': Img(1, 1), 'tile.png': tile, 'tiles.png': atlas.image(),
              'ground2.png': Img(W2, H2, minedeep.DEEP_FLOOR[2]), 'shaft.png': minedeep.shaft()}
    # the floors further down: each its ground in its own grit's colour (as the second's), its rope, lanterns and crate
    deeper = {}
    for f in minedeep.FLOORS:
        geo = floor_geo(f)
        deeper[f] = (geo, *deep_scene(geo['rope'], geo['spawn']))
        wanted[f'ground{f}.png'] = Img(geo['w'], geo['h'], minedeep.FLOORS[f]['floor'][2])
    import pickaxes
    wanted.update(pickaxes.pictures())               # the hero's swing (pick-*) and the top line's mark (pickaxe-*) of each pickaxe
    for p in list(places.values()) + props + list(places2.values()) + props2:
        wanted[f'{p["sprite"]}.png'] = p['img']
    import minekit
    wanted.update(minekit.pictures())                 # the supplies players put down (kit-*, put-*, rail-*) and the blast (blast-*)
    for name, img in wanted.items():
        img.save(os.path.join(out_dir, name))
    for name in os.listdir(out_dir):
        if name.endswith('.png') and name not in wanted:
            os.remove(os.path.join(out_dir, name))
    os.makedirs(sheets, exist_ok=True)
    atlas.image().save(os.path.join(sheets, 'mine-tiles.png'), 4)
    look = ground.copy()
    for p in list(places.values()) + props:
        over(look, p['img'], *p['at'])
    look.save(os.path.join(sheets, 'mine-floor.png'), 2)

    def place(p):
        return {'name': p['name'], 'sprite': p['sprite'], 'at': list(p['at']), 'size': list(p['size']), 'base': p['base'],
                'spot': list(p['spot']), 'face': p['face'], 'label': list(p['label']), 'to': p['to']}
    lines = ['    "dir": "mine"', f'    "size": {_flat([W, H])}', f'    "core": {_flat([0, 0, W, H])}', f'    "view": {_flat(list(VIEW))}',
             f'    "spawn": {_flat(list(SPAWN))}', f'    "cell": {CELL}', '    "ground": "ground"', '    "front": "front"', '    "tile": "tile"',
             f'    "grid": {_flat([COLS, ROWS, CELL16])}', f'    "start": {_flat(list(START))}', f'    "exit": {_flat(list(EXIT))}',
             # (the first floor's own and the second's -deep pieces, as always: the floors further down's are in their own lists)
             '    "tiles": {\n' + ',\n'.join(f'        {json.dumps(k)}: {_flat(v)}' for k, v in atlas.boxes.items() if k.endswith('-deep') or not own_piece(k)) + '\n    }',
             f'    "colours": {_flat({k: list(v) for k, v in BASES.items()})}',
             f'    "period": {TEX // CELL16}', f'    "blocks": {_flat(blocks(places, props))}',
             '    "places": {\n' + ',\n'.join(f'        {json.dumps(k)}: {_flat(place(v))}' for k, v in places.items()) + '\n    }',
             '    "props": [\n' + ',\n'.join(f'        {_flat(_prop(v))}' for v in props) + '\n    ]']
    with open(os.path.join(root, 'js', 'data', 'mine.js'), 'w', encoding='utf-8', newline='\n') as f:
        f.write(HEADER + 'export const MINE = {\n' + ',\n'.join(lines) + '\n};\n')
    # the floors below: the first floor's pieces under their names, the floor's own rock in place of the first floor's
    def floor_lines(w, h, spawn, ground, cols, rows, start, suffix, colours, places_, props_):
        boxes = {k: atlas.boxes.get(f'{k}-{suffix}', v) for k, v in atlas.boxes.items() if not own_piece(k)}
        return ['    "dir": "mine"', f'    "size": {_flat([w, h])}', f'    "core": {_flat([0, 0, w, h])}', f'    "view": {_flat(list(VIEW))}',
                f'    "spawn": {_flat(list(spawn))}', f'    "cell": {CELL}', f'    "ground": "{ground}"', '    "front": "front"', '    "tile": "tile"',
                f'    "grid": {_flat([cols, rows, CELL16])}', f'    "start": {_flat(list(start))}',
                '    "tiles": {\n' + ',\n'.join(f'        {json.dumps(k)}: {_flat(v)}' for k, v in boxes.items()) + '\n    }',
                f'    "colours": {_flat({k: list(v) for k, v in colours.items()})}',
                f'    "period": {TEX // CELL16}', f'    "blocks": {_flat(blocks(places_, props_))}',
                '    "places": {\n' + ',\n'.join(f'        {json.dumps(k)}: {_flat(place(v))}' for k, v in places_.items()) + '\n    }',
                '    "props": [\n' + ',\n'.join(f'        {_flat(_prop(v))}' for v in props_) + '\n    ]']
    lines2 = floor_lines(W2, H2, SPAWN2, 'ground2', COLS2, ROWS2, START2, 'deep', minedeep.DEEP, places2, props2)
    text = HEADER2 + 'export const MINE2 = {\n' + ',\n'.join(lines2) + '\n};\n'
    for f, (geo, places_, props_) in deeper.items():
        lines_ = floor_lines(geo['w'], geo['h'], geo['spawn'], f'ground{f}', geo['cols'], geo['rows'], geo['start'], f'f{f}', minedeep.FLOORS[f]['rock'], places_, props_)
        text += f'export const MINE{f} = {{\n' + ',\n'.join(lines_) + '\n};\n'
    with open(os.path.join(root, 'js', 'data', 'mine-deep.js'), 'w', encoding='utf-8', newline='\n') as f:
        f.write(text)
    look2 = Img(W2 // 4, H2 // 4, minedeep.DEEP_FLOOR[2])
    for p in list(places2.values()) + props2:
        over(look2, p['img'], p['at'][0] - W2 * 3 // 8, p['at'][1] - H2 * 3 // 8)
    look2.save(os.path.join(sheets, 'mine2-middle.png'), 4)
    sizes = ', '.join(f'{f}: {geo["cols"]}x{geo["rows"]}' for f, (geo, _, _) in deeper.items())
    return f'mine {W}x{H}: {COLS}x{ROWS} cells, {len(atlas.boxes)} tiles, {len(props)} props; floors below {W2}x{H2}: {COLS2}x{ROWS2} cells; further down {sizes}'


if __name__ == '__main__':
    here = os.path.dirname(os.path.abspath(__file__))
    root = os.path.normpath(os.path.join(here, '..', '..'))
    print(build(root, sys.argv[1] if len(sys.argv) > 1 else os.path.join(root, 'build', 'sheets')))
