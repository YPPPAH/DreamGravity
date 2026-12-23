"""The mine under the Mountains: a room of the Mountains the player walks around in, and digs.

Its stone is not in its picture: which cells are rock, ore or dug changes every day and as players dig
(js/game/mine.js lays a day's mine out; js/ui/mine.js draws it). What is drawn here:
- the floor everywhere (ground.png), with the track coming in at the bottom, the start cavern's minecart, lanterns
  and a crate of picks, and the sign at the way out;
- the pieces the page draws the rock with (tiles.png): for each kind of rock a 64 x 64 top that repeats (each cell
  shows its quarter of it, by where it is, so a mass of rock has no seams), its face seen from the front, the dark
  of rock nobody has seen yet, ore in the rock, the hidden finds, cracks, and rubble on a dug floor.

Run on its own:  python3 mine.py [sheets dir]   (build.py runs it too)
"""
import json
import math
import os
import sys

import mineart
from lake import _flat, _prop
from px import Img, blend, lcg
from world import (GOLD, GOLD_D, GOLD_L, ROCK, ROCK_D, ROCK_DD, ROCK_L, STEEL_D, STEEL_L, WOOD, WOOD_D, WOOD_DD, WOOD_L, crop, ell, fit,
                   hero_sheet, lantern, outline, over, paint, poly, rect, shadow)

COLS, ROWS, CELL16 = 32, 26, 16
W, H = COLS * CELL16, ROWS * CELL16
CELL = 4                                              # the walk grid's squares (as every map's)
VIEW = (124, 200)
# the start cavern (open every day), in cells: its middle and half sizes; the way out at the bottom, under it
START = (16.0, 23.0, 4.4, 2.2)
EXIT = (15, 16)                                       # the bottom row's open cells
MIDX = (EXIT[0] + EXIT[1] + 1) * CELL16 // 2          # 256
SPAWN = (MIDX, H - 10)
CART = (MIDX - 13, 340)
RAIL_TOP = 358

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


def stones_top(base, seed, n, size=64, stretch=1.15, specks=0):
    """Rock seen from above: stones fitted together, each lit on its top left, a dark seam between them."""
    L, M, D, DD = BASES[base]
    pts = tor(seed, size, n)
    own = owners(pts, size, stretch)
    rnd = lcg(seed * 7 + 1)
    tone = [next(rnd) for _ in pts]
    im = Img(size, size)
    o = lambda x, y: own[y % size][x % size]
    for y in range(size):
        for x in range(size):
            i = o(x, y)
            seam = o(x + 1, y) != i or o(x, y + 1) != i
            if seam:
                im.put(x, y, DD)
                continue
            lit = o(x - 1, y) != i or o(x, y - 1) != i or o(x - 1, y - 1) != i
            dark = o(x + 2, y) != i or o(x, y + 2) != i
            t = tone[i]
            c = blend(M, D, .35) if t < .3 else blend(M, L, .22) if t > .72 else M
            if lit:
                c = blend(c, L, .7)
            elif dark:
                c = blend(c, D, .6)
            elif (x * 3 + y * 5 + i) % 11 == 0:
                c = blend(c, D, .3)
            im.put(x, y, c)
    for k in range(specks):                               # flecks of something lighter in it
        x, y = int(next(rnd) * size), int(next(rnd) * size)
        im.put(x, y, blend(L, '#ffffff', .25))
    return im


def dirt_top(seed, size=64):
    """Packed earth seen from above: soft patches, pebbles with their light side up, a few roots of dark."""
    L, M, D, DD = BASES['dirt']
    im = Img(size, size)
    for y in range(size):
        for x in range(size):
            v = pnoise(x, y, 8, size, seed) * .7 + pnoise(x, y, 16, size, seed + 3) * .3
            c = blend(M, D, .45) if v < .38 else blend(M, L, .25) if v > .66 else M
            if (x + y * 2) % 7 == 0 and v < .5:
                c = blend(c, D, .4)
            im.put(x, y, c)
    rnd = lcg(seed + 11)
    for _ in range(22):                                   # pebbles
        cx, cy = next(rnd) * size, next(rnd) * size
        r = 1.1 + next(rnd) * 1.3
        for x, y in ell(cx, cy, r, r * .8):
            im.put(x % size, y % size, ROCK_D)
        im.put(int(cx) % size, int(cy - r * .4) % size, ROCK_L)
        im.put(int(cx + r * .5) % size, int(cy + r * .6) % size, DD)
    return im


def fog_top(seed, size=64):
    """Rock nobody has seen yet: near black, only a hint of stones in it."""
    a, b, c = FOG
    pts = tor(seed, size, 14)
    own = owners(pts, size, 1.2)
    im = Img(size, size)
    for y in range(size):
        for x in range(size):
            i = own[y][x]
            seam = own[y][(x + 1) % size] != i or own[(y + 1) % size][x] != i
            im.put(x, y, c if seam else a if (own[(y - 1) % size][x] != i) else b)
    return im


def face(base, seed, size=64, h=8):
    """A rock's face seen from the front (where the cell below it is open): lit along its top, cracks running down,
    darker to its foot. It repeats across every 64 pixels."""
    L, M, D, DD = BASES[base]
    im = Img(size, h)
    rnd = lcg(seed)
    cracks = {int(next(rnd) * size): 2 + int(next(rnd) * (h - 3)) for _ in range(9)}
    for y in range(h):
        for x in range(size):
            v = pnoise(x, y * 3, 16, size, seed)
            c = L if y == 0 else blend(M, L, .2) if y == 1 else M if y < h - 3 else D if y < h - 1 else DD
            if 1 < y < h - 1 and v < .35:
                c = blend(c, D, .5)
            if base == 'dirt' and y in (3, 5) and (x // 3) % 3:
                c = blend(c, D, .55)                          # layers in the earth
            if x in cracks and 1 <= y <= cracks[x]:
                c = DD if y < cracks[x] else D
            if (x - 1) in cracks and 1 <= y < cracks[x - 1]:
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
    for x, y in ((9, 4), (10, 4), (9, 5), (10, 5), (9, 6), (10, 6), (7, 7), (8, 8), (9, 9), (10, 9), (11, 8), (12, 7)):
        im.put(x, y, '#3a2416')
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
    """The floor: trodden earth, darker in its hollows, grit and pebbles, the track running in at the bottom."""
    g = Img(W, H)
    for y in range(H):
        for x in range(W):
            v = pnoise(x, y, 24, W, 5) * .6 + pnoise(x, y, 64, W, 9) * .4
            c = FLOOR_D if v < .36 else FLOOR_L if v > .68 else FLOOR
            if (x * 7 + y * 13) % 29 == 0:
                c = FLOOR_DD
            elif (x * 11 + y * 3) % 41 == 0:
                c = FLOOR_L
            g.put(x, y, c)
    rnd = lcg(77)
    for _ in range(900):                                  # pebbles
        cx, cy = next(rnd) * W, next(rnd) * H
        r = .7 + next(rnd) * 1.1
        for x, y in ell(cx, cy, r + .2, r * .75):
            if 0 <= x < W and 0 <= y < H:
                g.put(x, y, FLOOR_DD)
        if 0 <= int(cx) < W and 0 <= int(cy - r * .5) < H:
            g.put(int(cx), int(cy - r * .5), '#7a6650')
    gauge = (MIDX - 9, MIDX + 8)
    mineart.track(g, RAIL_TOP, H - 1, gauge, gauge, seed=12)
    for x, y in rect(MIDX - 12, RAIL_TOP - 3, MIDX + 11, RAIL_TOP - 1):     # the buffer at the track's end
        g.put(x, y, WOOD_D if y == RAIL_TOP - 1 else WOOD)
    for x in (MIDX - 12, MIDX + 11):
        g.put(x, RAIL_TOP - 3, mineart.END_L)
    return g


def scene():
    """The places and props: the way out, and the start cavern's cart, lanterns and crate."""
    places, props = {}, []
    s = sign_out()
    at = (MIDX - 40, 372)
    places['out'] = {'name': 'Way out', 'sprite': 'out', 'img': s, 'at': at, 'size': (s.w, s.h), 'base': at[1] + s.h - 1,
                     'spot': SPAWN, 'face': 'down', 'label': (at[0] + s.w // 2, at[1] - 1), 'to': 'mountains'}

    def prop(sprite, img, at):
        img, at = fit(img, at)
        props.append({'sprite': sprite, 'img': img, 'at': at, 'size': (img.w, img.h), 'base': at[1] + img.h - 1})
    prop('minecart', mineart.minecart(True), CART)
    lamp = lantern()
    for x in (MIDX - 44, MIDX + 40):
        prop('lantern', lamp, (x - lamp.w // 2, 358 - lamp.h))
    prop('crate', crate(), (MIDX + 22, 378))
    return places, props


def walk_rows(places, props):
    """Where feet may be, as far as the picture goes: inside the border, off the things standing. (Rock is not in
    it: the page closes the rock that stands that day, js/ui/mine.js.)"""
    cols, rows = W // CELL, H // CELL
    grid = [[1] * cols for _ in range(rows)]
    for y in range(rows):
        for x in range(cols):
            px_, py_ = x * CELL + 2, y * CELL + 2
            cx, cy = px_ // CELL16, py_ // CELL16
            border = cx in (0, COLS - 1) or cy == 0 or (cy == ROWS - 1 and cx not in EXIT)
            if border:
                grid[y][x] = 0
    for p in list(places.values()) + props:
        x0, x1 = p['at'][0] + 1, p['at'][0] + p['size'][0] - 2
        y0, y1 = p['base'] - 5, p['base']
        for y in range(y0 // CELL, y1 // CELL + 1):
            for x in range(x0 // CELL, x1 // CELL + 1):
                if 0 <= y < rows and 0 <= x < cols:
                    grid[y][x] = 0
    return [''.join(str(v) for v in r) for r in grid]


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
    a = Atlas(256)
    a.add('top-dirt', dirt_top(3))
    a.add('top-stone', stones_top('stone', 5, 20))
    a.add('top-hard', stones_top('hard', 8, 30, stretch=1.0, specks=14))
    a.add('top-wall', stones_top('wall', 13, 11, stretch=1.3))
    a.add('fog', fog_top(17))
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
    return a


HEADER = """\
// The mine under the Mountains: a room the player walks around in and digs. Read like the Cave (js/data/cave.js),
// with these things more:
//
//   grid      the mine's cells: [columns, rows, a cell's size]: every day's mine is laid out on them (js/game/mine.js)
//   start     the start cavern, open every day: its middle and half sizes [cx, cy, rx, ry], in cells
//   exit      the bottom row's cells left open: the way out
//   tiles     where each piece the rock is drawn with is on tiles.png [x, y, w, h] (js/ui/mine.js)
//   colours   each rock's colours, light to darkest (its edges are drawn with them)
//
// The walk grid is only the picture's: the rock standing that day closes more (js/ui/mine.js).
//
// Written by tools/art/build.py (tools/art/mine.py), which also draws the pictures: change it there.
"""


def build(root, sheets):
    out_dir = os.path.join(root, 'assets', 'mine')
    os.makedirs(out_dir, exist_ok=True)
    ground = land()
    places, props = scene()
    rows = walk_rows(places, props)
    atlas = tiles()
    # round the mine on a wide screen: its border rock under the dark (js/ui/mine.js lays 92% of it over the mine)
    tile = crop(atlas.image(), *(lambda b: (b[0], b[1], b[0] + 63, b[1] + 63))(atlas.boxes['top-wall']))
    for y in range(tile.h):
        for x in range(tile.w):
            r, g_, b, _ = tile.p[y][x]
            tile.p[y][x] = (round(r * .08 + 6 * .92), round(g_ * .08 + 4 * .92), round(b * .08 + 12 * .92), 255)
    pick = Img(13, 18)
    mineart.pickaxe(pick, 6, 17)
    pick = outline(pick)
    pick, _ = fit(pick)
    wanted = {'ground.png': ground, 'front.png': Img(1, 1), 'tile.png': tile, 'tiles.png': atlas.image(), 'pick.png': pick}
    for p in list(places.values()) + props:
        wanted[f'{p["sprite"]}.png'] = p['img']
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
             '    "tiles": {\n' + ',\n'.join(f'        {json.dumps(k)}: {_flat(v)}' for k, v in atlas.boxes.items()) + '\n    }',
             f'    "colours": {_flat({k: list(v) for k, v in BASES.items()})}',
             '    "walk": [\n' + ',\n'.join(f'        {_flat(v)}' for v in rows) + '\n    ]',
             '    "places": {\n' + ',\n'.join(f'        {json.dumps(k)}: {_flat(place(v))}' for k, v in places.items()) + '\n    }',
             '    "props": [\n' + ',\n'.join(f'        {_flat(_prop(v))}' for v in props) + '\n    ]']
    with open(os.path.join(root, 'js', 'data', 'mine.js'), 'w', encoding='utf-8', newline='\n') as f:
        f.write(HEADER + 'export const MINE = {\n' + ',\n'.join(lines) + '\n};\n')
    return f'mine {W}x{H}: {COLS}x{ROWS} cells, {len(atlas.boxes)} tiles, {len(props)} props'


if __name__ == '__main__':
    here = os.path.dirname(os.path.abspath(__file__))
    root = os.path.normpath(os.path.join(here, '..', '..'))
    print(build(root, sys.argv[1] if len(sys.argv) > 1 else os.path.join(root, 'build', 'sheets')))
