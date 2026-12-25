"""The Mountains: a meadow at the foot of a mountain, where the old wooden mine goes in.

Draws assets/mountains/*.png and writes js/data/mountains.js. It is built like the Lake (lake.py) with the same
tools, and the page shows it with the same code (js/ui/world.js). Not a big map (the user's word): the mountain
along the top (a high plateau, a face of rock, a grassy ledge with pines, a lower face with the mine's
entrance in it), the meadow below with big rocks and the stands, and the wood round the sides and the foot.

Everything follows the season: in winter snow lies on the meadow, the ledge, the plateau and the things on them.
"""
import json
import math
import os
import sys

import mineart
import winter
import woodland
from lake import _flat, _prop, fishboard
from lake import _place as _lake_place
from plaza import SNOW, SNOW_D, SNOW_L, fir, forest_tile, snowfield
from px import Img, blend, col, lcg, sheet
from world import (CELL, DIRT, DIRT_D, DIRT_DD, DIRT_L, GRASS, GRASS_D, GRASS_L, LEAF, LEAF_D, LEAF_L, ROCK, ROCK_D, ROCK_DD,
                   ROCK_L, STEEL_D, STEEL_L, STONE, STONE_D, STONE_L, WOOD, WOOD_D, WOOD_DD, WOOD_L, cast, chest, crop, dither,
                   ell, fit, hero_sheet, lantern, noise, outline, over, paint, path, poly, rect, shadow, wood_pic)

W, H = 544, 416
VIEW = (124, 200)
MID = W // 2
ENTRANCE_FOOT = 160                    # the mine's mouth meets the meadow here
RAIL_X = (MID - 11, MID + 10)          # its rails, coming out of the dark
RAIL_END = 204                         # ... to a buffer here
SPAWN = (MID, H - 46)
MAT_AT = (MID - 12, H - 34)
PATH = ((MID, H - 1), (MID + 2, H - 60), (MID - 10, 316), (MID - 24, 280), (MID - 14, 240), (MID - 2, 214), (MID, ENTRANCE_FOOT + 2))
SIDE_PATHS = (((MID - 22, 268), (MID - 60, 262), (MID - 92, 254)),          # to the tool shed
              ((MID - 6, 226), (MID + 40, 228), (MID + 76, 236), (MID + 112, 262), (MID + 150, 278), (MID + 190, 286)))   # to the Mining level, the board and the geode cutter
OPEN = (40, 120, W - 40, H - 24, 30)   # the meadow: a box with round corners; past it the wood
DEPTH = woodland.depth_fn(OPEN, 17)

#        id          name            sprite       canvas at            stands at              faces
PLACES = (
    ('mine', 'Mine', 'entrance', (MID - 33, ENTRANCE_FOOT - 61), (MID, ENTRANCE_FOOT + 8), 'up'),
    ('toolshed', 'Tool shed', 'toolshed', (MID - 140, 206), (MID - 114, 262), 'up'),
    ('picks', 'Mining level', 'picks', (MID + 56, 196), (MID + 70, 236), 'up'),
    ('minelog', 'Mine log', 'minelog', (MID - 86, 172), (MID - 69, 218), 'up'),
    ('mineboard', 'Leaderboard', 'mineboard', (MID + 104, 222), (MID + 118, 268), 'up'),
    ('smelter', 'Smelter', 'smelter', (MID + 86, 136), (MID + 112, 206), 'up'),
    ('orders', 'Order board', 'orderboard', (MID + 46, 250), (MID + 67, 299), 'up'),
    ('cart', 'Cart', 'scrapcart', (MID - 96, 266), (MID - 71, 315), 'up'),
    ('chest', 'Chest', 'chest', (MID + 30, 300), (MID + 44, 330), 'up'),
    ('geodes', 'Geode cutter', 'geodecutter', (MID + 168, 238), (MID + 190, 284), 'up'),
    ('map', 'Way out', 'exitmat', MAT_AT, (MID, H - 30), 'down'),
)
UNDER = {'map'}
SHAKE_ROCKS = {'boulder', 'big', 'copper', 'gem'}      # the big rocks that can be shaken (the clusters and crags not)
SOON = {'picks'}                                         # drawn and walked to, opening nothing yet (the next steps)
TO = {'mine': 'mine'}                                   # a place that leads into a room (the mine: tools/art/mine.py)
CART = (MID - 13, RAIL_END - 28)                       # the minecart on the rails, near the buffer
# big rocks round the meadow: (kind, x of its middle, y of its foot, seed)
ROCKS = (('cluster', 74, 214, 1), ('cluster', W - 78, 226, 2), ('big', 128, 330, 3), ('boulder', W - 132, 316, 4),
         ('crag', 112, 178, 5), ('crag', W - 106, 182, 6), ('copper', MID + 100, 318, 7), ('boulder', MID - 118, 336, 8),
         ('gem', MID + 150, 170, 9), ('boulder', MID - 130, 180, 10), ('scree', MID - 44, 176, 1), ('scree', MID + 40, 170, 2),
         ('scree', 156, 162, 3), ('scree', W - 168, 166, 4))
LAMPS = ((MID - 22, 196), (MID + 30, 196), (MID - 24, 300), (MID + 22, 352))
LEDGE_PINES = tuple((x, 0, 22 + (i * 7) % 9) for i, x in enumerate(range(18, W, 23)))      # (y set by the ledge)
PLATEAU_PINES = tuple((x, 26 + (i * 11) % 14, 18 + (i * 5) % 8) for i, x in enumerate(range(8, W, 19)) if (i * 7) % 5 != 1)


# ------------------------------------------------------------------ the mountain's lines
def foot(x):
    """Where the lower face of rock meets the meadow."""
    if abs(x - MID) < 40:
        return ENTRANCE_FOOT
    k = min(1, (abs(x - MID) - 40) / 20)
    return round(ENTRANCE_FOOT + k * (-8 + 6 * math.sin(x / 37) + 4 * math.sin(x / 13 + 1)))


def face_top(x):
    """Where the lower face begins (under the ledge)."""
    return round(98 + 5 * math.sin(x / 29 + 2) + 3 * math.sin(x / 11))


def ledge_top(x):
    """Where the ledge begins (under the upper face)."""
    return face_top(x) - 15 - round(3 * math.sin(x / 19 + 1))


def plateau(x):
    """Where the upper face begins (under the high ground)."""
    return round(42 + 8 * math.sin(x / 45 + 1) + 4 * math.sin(x / 17))


def mountain_part(x, y):
    """'plateau', 'upper', 'ledge', 'lower', or None (the meadow)."""
    if y >= foot(x):
        return None
    if y >= face_top(x):
        return 'lower'
    if y >= ledge_top(x):
        return 'ledge'
    if y >= plateau(x):
        return 'upper'
    return 'plateau'


# ------------------------------------------------------------------ drawing the rock
def rock_face(g, x0, x1, top, bottom, seed, snow):
    """A face of rock between two lines: upright slabs, each a stack of blocks lit on top and on the left, cracks
    between, the foot in shade. `top(x)`, `bottom(x)`: its lines."""
    rnd = lcg(seed)
    x = x0
    while x <= x1:
        end = min(x1, x + 7 + int(next(rnd) * 12))
        if x1 - end < 7:
            end = x1
        mid = (x + end) // 2
        yt, yb = top(mid) + int(next(rnd) * 3) - 1, bottom(mid)
        cuts = [yt]
        y = yt + 8 + int(next(rnd) * 10)
        while y < yb - 7:
            cuts.append(y)
            y += 9 + int(next(rnd) * 12)
        cuts.append(yb + 1)
        for b, (t0_, below) in enumerate(zip(cuts, cuts[1:])):
            tone, slope = next(rnd), int(next(rnd) * 3) - 1
            base = blend(ROCK, ROCK_L, .3) if tone > .66 else blend(ROCK, ROCK_D, .45) if tone < .3 else ROCK
            last = below == yb + 1
            for cx in range(x, end + 1):
                bt, bb = top(cx), bottom(cx)
                lean = (cx - x) * slope // 5 if b else 0
                t0 = max(bt, t0_ + lean + (1 if cx in (x, end) and not b else 0))
                t1 = min(bb, below - 1 if last else below - 1 + ((cx - x) * (int(tone * 7) % 3 - 1)) // 5)
                for yy in range(t0, t1 + 1):
                    c = base
                    if yy - t0 < (2 if b == 0 else 1):
                        c = ROCK_L
                    elif not last and t1 - yy < 1:
                        c = ROCK_DD
                    elif not last and t1 - yy < 3:
                        c = ROCK_D
                    elif bb - yy < 8 and (cx + yy) % 2 == 0:
                        c = ROCK_D
                    if cx == x and yy - t0 >= 1 and tone > .3:
                        c = ROCK_L
                    if cx == end and yy - t0 >= 1:
                        c = ROCK_DD
                    elif cx == end - 1 and yy - t0 >= 2 and (yy + cx) % 3:
                        c = ROCK_D
                    if bb - yy < 2:
                        c = ROCK_DD
                    if snow and yy - t0 < 2 and b == 0:
                        c = SNOW_L if yy == t0 else SNOW
                    g.put(cx, yy, c)
            if next(rnd) < .5 and end - x > 6:
                cx, cy = x + 2 + int(next(rnd) * (end - x - 5)), t0_ + 3 + int(next(rnd) * max(1, below - t0_ - 6))
                for i in range(3):
                    if cy + i < bottom(cx + i) - 2:
                        g.put(cx + i, cy + i, ROCK_D)
        if next(rnd) < .35 and not snow:                   # moss, or a vine, down from the top
            cx, n = x + 1 + int(next(rnd) * max(1, end - x - 2)), 3 + int(next(rnd) * 8)
            for i in range(n):
                if top(cx) + 1 + i < bottom(cx) - 2:
                    g.put(cx + (1 if i % 4 == 3 else 0), top(cx) + 1 + i, LEAF_D if i % 3 else LEAF)
        x = end + 1


def high_ground(g, snow):
    """The plateau over the upper face: rock and thin grass, snow lying in its hollows (in winter, all over)."""
    for x in range(W):
        for y in range(0, plateau(x)):
            n = noise(x, y, 23, 31)
            hsh = ((x * 73856093) ^ (y * 19349663)) & 1023
            if snow or n < .3 + .25 * (1 - y / 50):
                c = SNOW_L if hsh > 980 else SNOW if hsh > 120 else SNOW_D
            elif n < .62:
                c = GRASS_D if hsh > 300 else blend(GRASS_D, ROCK, .3)
            else:
                c = ROCK if hsh > 200 else ROCK_D
            g.p[y][x] = col(c)
        for y in (plateau(x) - 1, plateau(x) - 2):          # its rim, catching the light
            if y >= 0:
                g.p[y][x] = col(SNOW_L if snow else blend(GRASS_L, ROCK_L, .4))


def ledge(g, snow):
    """The ledge between the faces: turf, a few stones; snow in winter."""
    for x in range(W):
        for y in range(ledge_top(x), face_top(x)):
            hsh = ((x * 73856093) ^ (y * 19349663)) & 1023
            if snow:
                c = SNOW_L if hsh > 990 else SNOW if hsh > 100 else SNOW_D
            else:
                c = GRASS if hsh > 400 else GRASS_D if hsh > 80 else GRASS_L
                if y - ledge_top(x) < 2:
                    c = GRASS_D
            g.p[y][x] = col(c)
        g.put(x, face_top(x) - 1, SNOW_L if snow else GRASS_L)
        if not snow and (x * 7) % 11 == 0:
            g.put(x, face_top(x), GRASS_D)                  # a blade over the edge


def scree_foot(g, snow):
    """Broken stones along the foot of the lower face, thinning out into the meadow."""
    rnd = lcg(77)
    for x in range(W):
        f = foot(x)
        for k in range(10):
            y = f + k
            if next(rnd) < .5 - k * .05:
                c = (STONE_L, STONE, STONE_D)[int(next(rnd) * 3)]
                g.put(x, y, c)
                if next(rnd) < .3:
                    g.put(x, y - 1, STONE_L if not snow else SNOW_L)
        g.put(x, f, ROCK_DD)
        g.put(x, f + 1, blend(ROCK_D, GRASS_D, .5) if not snow else SNOW_D)


def lay_rails(g, snow):
    """The track out of the mine onto the meadow (the same as inside: tools/art/mineart.py track), its sleepers on
    the same beat, to a buffer: a log across its end, held by two stakes, a heap of gravel behind it."""
    x0, x1 = RAIL_X
    mineart.track(g, ENTRANCE_FOOT, RAIL_END, (x0, x1), (x0, x1), seed=9)
    if snow:                                               # snow lies on the bed between the sleepers, not on the rails
        for y in range(ENTRANCE_FOOT, RAIL_END + 1):
            for x in range(x0 - 6, x1 + 8):
                c = g.p[y][x]
                if c[:3] in (col(mineart.BED)[:3], col(mineart.BED_L)[:3]) and ((x * 7 + y * 3) % 5):
                    g.put(x, y, SNOW if (x + y) % 3 else SNOW_L)
    by = RAIL_END + 1
    for cx, cy, r in ((x0 - 1, by + 4, 3.0), (x1 + 2, by + 5, 2.6), ((x0 + x1) // 2, by + 6, 3.4)):
        paint(g, ell(cx, cy, r + 1.5, r), STONE_D)
        paint(g, ell(cx - .5, cy - .6, r, r * .7), SNOW if snow else STONE)
    for x in (x0 - 2, x1 + 3):                             # the stakes
        paint(g, rect(x - 1, by - 2, x, by + 3), WOOD_D)
        g.put(x - 1, by - 2, WOOD_L)
    paint(g, rect(x0 - 4, by, x1 + 5, by + 2), WOOD)         # the log across
    paint(g, rect(x0 - 4, by, x1 + 5, by), SNOW_L if snow else WOOD_L)
    paint(g, rect(x0 - 4, by + 2, x1 + 5, by + 2), WOOD_DD)
    for ex in (x0 - 4, x1 + 5):
        paint(g, rect(ex, by, ex, by + 2), mineart.END)
        g.put(ex, by + 1, mineart.END_D)


def exitmat(ground, snow):
    ax, ay = MAT_AT
    im = crop(ground, ax, ay, ax + 23, ay + 11)
    cut, lit, rim = (winter.SNOW_DD, SNOW_L, SNOW_D) if snow else (DIRT_DD, DIRT_L, DIRT_D)
    dither(im, rect(0, 0, 23, 11) - rect(1, 1, 22, 10), rim)
    arrow = rect(11, 1, 12, 5) | {(x, y) for y, (a, b) in enumerate(((7, 16), (8, 15), (9, 14), (10, 13), (11, 12)), 5) for x in range(a, b + 1)}
    for x, y in arrow:
        if (x, y + 1) not in arrow:
            im.put(x, y + 1, lit)
    paint(im, arrow, cut)
    for x, y in ((0, 0), (22, 0), (0, 10), (22, 10)):
        paint(im, rect(x, y, x + 1, y + 1), STONE)
        im.put(x, y, SNOW_L if snow else STONE_L)
        im.put(x + 1, y + 1, STONE_D)
    return im


def rock_pic(kind, seed, snow):
    im = {'cluster': lambda: mineart.rock_cluster(seed, 58 if seed % 2 else 50, 40 if seed % 2 else 34),
          'big': lambda: mineart.boulder(seed, 40, 28), 'boulder': lambda: mineart.boulder(seed, 30, 22),
          'crag': lambda: mineart.standing_stone(seed), 'copper': lambda: mineart.boulder(seed, 22, 16, ore=mineart.ORE['copper']),
          'gem': lambda: mineart.boulder(seed, 26, 19, moss=False, ore=mineart.ORE['gem']), 'scree': lambda: mineart.scree(seed)}[kind]()
    return winter.snowy(im, 2) if snow else im


# ------------------------------------------------------------------ the ground
def trail():
    pts = set()
    for line in (PATH,) + SIDE_PATHS:
        for (x0, y0), (x1, y1) in zip(line, line[1:]):
            n = int(max(abs(x1 - x0), abs(y1 - y0))) + 1
            for i in range(n + 1):
                cx, cy = x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n
                w = 5 if line is PATH else 4
                for dx in range(-w, w + 1):
                    for dy in range(-3, 4):
                        if dx * dx / (w * w) + dy * dy / 9 <= 1 + noise(cx + dx, cy + dy, 7, 3) * .35:
                            pts.add((round(cx + dx), round(cy + dy)))
    return {(x, y) for x, y in pts if 0 <= x < W and 0 <= y < H and y > foot(x)}


def land(snow):
    tile = forest_tile(snow)
    g = Img(W, H)
    for y in range(H):
        for x in range(W):
            g.p[y][x] = tile.p[y % 32][x % 32]
    front = Img(W, H)
    grass = woodland.floor(g, DEPTH, lambda x, y: y < foot(x), snow, 53)
    high_ground(g, snow)
    rock_face(g, 0, W - 1, plateau, lambda x: ledge_top(x) - 1, 401, snow)
    ledge(g, snow)
    rock_face(g, 0, W - 1, face_top, lambda x: foot(x) - 1, 409, snow)
    scree_foot(g, snow)
    way = trail()
    if snow:
        for x, y in way:
            h = ((x * 73856093) ^ (y * 19349663)) & 1023
            g.put(x, y, '#b9c4d6' if h < 160 else '#e6ecf5' if h > 960 else '#cdd6e4')
    else:
        path(g, way, 21)
    lay_rails(g, snow)
    near = {(x, y) for x, y in grass if y - foot(x) < 26 and (x, y) not in way}
    if not snow:                                           # gravel washed down from the mountain, in the grass by its foot
        rnd = lcg(5)
        for x, y in sorted(near):
            if next(rnd) < .1 * (1 - (y - foot(x)) / 26):
                g.put(x, y, (STONE, STONE_L, STONE_D)[int(next(rnd) * 3)])
    woodland.dress(g, {p for p in grass if p not in way and DEPTH(*p) <= -2 and p[1] - foot(p[0]) > 12}, snow, 911)
    for x in range(W):                                      # the rim: the page's tile goes on from it
        for y in (0, H - 1):
            g.p[y][x] = tile.p[y % 32][x % 32]
    for y in range(H):
        for x in (0, W - 1):
            g.p[y][x] = tile.p[y % 32][x % 32]
    return g, front, tile, way


# ------------------------------------------------------------------ what stands
def _place(p):
    return {**_lake_place(p), **({'soon': True} if p.get('soon') else {}), **({'to': p['to']} if p.get('to') else {})}


def placed(row, img):
    pid, name, sprite, at, spot, face = row
    img, at = fit(img, at)
    top = next(y for y, r in enumerate(img.p) if any(c[3] for c in r))
    return {'name': name, 'sprite': sprite, 'img': img, 'at': at, 'size': (img.w, img.h), 'base': at[1] if pid in UNDER else at[1] + img.h - 1,
            'spot': spot, 'face': face, 'label': (at[0] + img.w // 2, at[1] + top - 1), 'soon': pid in SOON, 'to': TO.get(pid)}


_WOOD = []


def wood():
    """The wood round the meadow (both seasons the same)."""
    if _WOOD:
        return _WOOD
    spots = [row[4] for row in PLACES] + [SPAWN]
    way = trail()
    boxes = [(at[0] - 6, at[1] - 4, at[0] + 70, at[1] + 70) for _, _, _, at, _, _ in PLACES if _ != 'map']
    boxes += [(x - 34, y - 44, x + 34, y + 6) for _, x, y, _ in ROCKS]
    boxes += [(MID - 44, ENTRANCE_FOOT, MID + 44, RAIL_END + 26)]                 # the rails and the cart: clear round them
    rnd = iter([((i * 2654435761) % 1000) / 1000 for i in range(1, 100000)])

    def off(x, y, name, im):
        if y < foot(x) + 14 or any(abs(x - a) < 7 and abs(y - b) < 7 for a, b in way):
            return True
        if DEPTH(x, y) <= 0 and next(rnd) < .4:                                  # the open meadow: fewer things on it
            return True
        return any(a <= x <= c and b <= y <= d for a, b, c, d in boxes)

    _WOOD.extend(woodland.plant(W, H, DEPTH, off, spots, seed=1221))
    return _WOOD


def scene(snow, ground):
    tag = '-winter' if snow else ''
    cold = (lambda im: winter.snowy(im, 2)) if snow else (lambda im: im)
    draw = {'entrance': lambda: cold(mineart.mine_entrance()), 'toolshed': lambda: mineart.toolshed(snow), 'picks': lambda: mineart.picks_crate(snow),
            'minelog': lambda: mineart.minelog(snow), 'smelter': lambda: mineart.smelter(snow),
            'orderboard': lambda: mineart.orders_board(snow), 'scrapcart': lambda: mineart.scrap_cart(snow), 'mineboard': lambda: fishboard(snow), 'chest': lambda: cold(chest()), 'geodecutter': lambda: mineart.geode_cutter(snow), 'exitmat': lambda: exitmat(ground, snow)}
    places = {}
    for row in PLACES:
        pid, name, sprite, at, spot, face = row
        places[pid] = placed((pid, name, sprite + tag, at, spot, face), draw[sprite]())
    places['chest'].update(open=f'chest-open{tag}', open_img=cold(chest(True)))
    props = []

    def prop(sprite, img, at, shake=None):
        img, at = fit(img, at)
        props.append({'sprite': sprite + tag, 'img': img, 'at': at, 'size': (img.w, img.h), 'base': at[1] + img.h - 1, **({'shake': shake} if shake else {})})

    prop('minecart', cold(mineart.minecart()), CART)
    for kind, x, y, seed in ROCKS:
        im = rock_pic(kind, seed, snow)
        prop(f'{kind}-{seed}', im, (x - im.w // 2, y - im.h + 1), 'rock' if kind in SHAKE_ROCKS else None)      # (foraging: js/game/forage.js)
    for x, y in LAMPS:
        prop('lantern', cold(lantern()), (x - 3, y - 22))
    for x, _, tall in LEDGE_PINES:                          # pines on the ledge and on the plateau, out of reach
        y = face_top(x) - 2
        if abs(x - MID) < 36:
            continue
        im = fir(700 + x, tall, snow)
        prop(f'pine-{x}', im, (x - im.w // 2, y - im.h + 1))
    for x, y, tall in PLATEAU_PINES:
        y = min(y, plateau(x) - 3)
        im = fir(900 + x, tall, snow)
        prop(f'hpine-{x}', im, (x - im.w // 2, y - im.h + 1))
    for name, (x, y) in wood():
        im = wood_pic(name, snow)
        shake = ('bush' if name.startswith('bush') else 'tree' if name.startswith(('tree', 'big-')) else None) if DEPTH(x, y) <= 8 else None
        props.append({'sprite': f'wood-{name}{tag}', 'img': im, 'at': (x - im.w // 2, y - im.h + 1), 'size': (im.w, im.h), 'base': y, **({'shake': shake} if shake else {})})
    return places, props


def shadows(g, places, props):
    for p in list(places.values()) + props:
        s = p['sprite']
        if s.startswith(('exitmat', 'pine-', 'hpine-', 'wood-', 'scree')):
            continue
        w = p['size'][0]
        cast(g, p['at'][0] + w / 2 + 1.5, p['base'] + .5, w / 2 + 1, 2.6, .24)
    woodland.shade(g, wood(), DEPTH)


def solid_feet(places, props):
    solid = set()
    for pid, p in places.items():
        if pid in UNDER or pid == 'mine':
            continue
        solid |= rect(p['at'][0] + 2, p['base'] - 6, p['at'][0] + p['size'][0] - 3, p['base'])
    for p in props:
        s = p['sprite']
        if s.startswith(('wood-', 'pine-', 'hpine-')):
            continue
        if s.startswith('lantern'):
            cx = p['at'][0] + 3
            solid |= rect(cx - 2, p['base'] - 2, cx + 2, p['base'])
        elif s.startswith('scree'):
            continue
        else:
            deep = 10 if s.startswith('cluster') else 6
            solid |= rect(p['at'][0] + 2, p['base'] - deep, p['at'][0] + p['size'][0] - 3, p['base'])
    return solid | woodland.feet(wood())


def walk_rows(places, props):
    """Where feet may be: the meadow under the mountain's foot (and the mine's mouth), not in the thick of the wood."""
    ground = {(x, y) for y in range(H) for x in range(W) if y >= foot(x) + 3 and DEPTH(x, y) <= 0}
    ground |= rect(MID - 14, ENTRANCE_FOOT - 2, MID + 14, ENTRANCE_FOOT + 4)
    solid = solid_feet(places, props)
    rows = []
    for cy in range(H // CELL):
        row = ''
        for cx in range(W // CELL):
            x0, y0 = cx * CELL, cy * CELL
            box = rect(x0 - 2, y0, x0 + CELL + 1, y0 + CELL - 1)
            ok = 4 <= x0 - 2 and x0 + CELL + 1 < W - 4 and y0 + CELL - 1 < H - 4 and box <= ground and not (box & solid)
            row += '1' if ok else '0'
        rows.append(row)
    return rows


def reached(rows):
    """The cells one can walk to from the start."""
    start = (SPAWN[0] // CELL, SPAWN[1] // CELL)
    seen, todo = {start}, [start]
    while todo:
        x, y = todo.pop()
        for nx, ny in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
            if 0 <= ny < len(rows) and 0 <= nx < len(rows[0]) and rows[ny][nx] == '1' and (nx, ny) not in seen:
                seen.add((nx, ny))
                todo.append((nx, ny))
    return seen


def compose(ground, front, places, props, hero, shade_):
    out = ground.copy()
    todo = [(p['base'], i, p['img'], p['at']) for i, p in enumerate(list(places.values()) + list(props))]
    hx_, hy_ = SPAWN
    todo.append((hy_, len(todo), crop(hero, 0, 0, 15, 21), (hx_ - 8, hy_ - 21)))
    sx, sy = places['mine']['spot']
    todo.append((sy, len(todo), crop(hero, 0, 22, 15, 43), (sx - 8, sy - 21)))
    for _, _, img, at in sorted(todo, key=lambda t: t[:2]):
        if img.h == 22 and img.w == 16:
            over(out, shade_, at[0] + 2, at[1] + 22 + 2 - shade_.h, .45)
        out.paste(img, at[0], at[1])
    out.paste(front)
    return out


HEADER = """\
// The Mountains: a meadow at the foot of a mountain, where the old wooden mine goes in. It is read like the
// Lake (js/data/lake.js): `dir`, `view` (the view follows the character), and `seasons`, each with its own
// ground, top layer, tile, places and props. The places: `mine` (the mine's entrance), `toolshed` (supplies),
// `picks` (the Mining level), `minelog` (the Mine log board), `mineboard` (the leaderboard), `smelter` (the stone
// furnace), `orders` (the Order board), `cart` (the mole's Cart), `chest` and `map` (the way out, on the
// path at the bottom).
//
// Written by tools/art/build.py (tools/art/mountains.py), which also draws the pictures: change it there.
"""


def build(root, sheets):
    out_dir = os.path.join(root, 'assets', 'mountains')
    os.makedirs(out_dir, exist_ok=True)
    hero, shade_ = hero_sheet('teal'), shadow()
    wanted, seasons, rows = {}, {}, None
    for sid, snow in (('normal', False), ('winter', True)):
        tag = '-winter' if snow else ''
        ground, front, tile, _ = land(snow)
        places, props = scene(snow, ground)
        shadows(ground, places, props)
        if not ground.opaque():
            sys.exit('mountains: the ground must be a full picture with no holes')
        season_rows = walk_rows(places, props)
        if rows is not None and season_rows != rows:
            sys.exit('mountains: the two seasons must leave the same ground to walk on')
        rows = season_rows
        got = reached(rows)
        for pid, p in places.items():
            sx, sy = p['spot']
            if (sx // CELL, sy // CELL) not in got:
                sys.exit(f'mountains: {pid} cannot be walked to (its spot {p["spot"]})')
        wanted[f'ground{tag}.png'], wanted[f'front{tag}.png'], wanted[f'tile{tag}.png'] = ground, front, tile
        for p in list(places.values()) + props:
            wanted[f'{p["sprite"]}.png'] = p['img']
            if p.get('open'):
                wanted[f'{p["open"]}.png'] = p['open_img']
        seasons[sid] = {'ground': f'ground{tag}', 'front': f'front{tag}', 'tile': f'tile{tag}', 'places': places, 'props': props}
        compose(ground, front, places, props, hero, shade_).save(os.path.join(sheets, f'mountains-{sid}.png'), 2)
    for name, img in wanted.items():
        img.save(os.path.join(out_dir, name))
    for name in os.listdir(out_dir):
        if name.endswith('.png') and name not in wanted:
            os.remove(os.path.join(out_dir, name))
    core = [OPEN[0], 40, OPEN[2], OPEN[3]]
    lines = ['    "dir": "mountains"', f'    "size": {_flat([W, H])}', f'    "core": {_flat(core)}', f'    "view": {_flat(list(VIEW))}',
             f'    "spawn": {_flat(list(SPAWN))}', f'    "cell": {CELL}',
             '    "walk": [\n' + ',\n'.join(f'        {_flat(v)}' for v in rows) + '\n    ]']
    parts = []
    for sid, s in seasons.items():
        inner = [f'            "ground": {json.dumps(s["ground"])}', f'            "front": {json.dumps(s["front"])}', f'            "tile": {json.dumps(s["tile"])}',
                 '            "places": {\n' + ',\n'.join(f'                {json.dumps(k)}: {_flat(_place(v))}' for k, v in s['places'].items()) + '\n            }',
                 '            "props": [\n' + ',\n'.join(f'                {_flat(_prop(v))}' for v in s['props']) + '\n            ]']
        parts.append(f'        {json.dumps(sid)}: {{\n' + ',\n'.join(inner) + '\n        }')
    lines.append('    "seasons": {\n' + ',\n'.join(parts) + '\n    }')
    with open(os.path.join(root, 'js', 'data', 'mountains.js'), 'w', encoding='utf-8', newline='\n') as f:
        f.write(HEADER + 'export const MOUNTAINS = {\n' + ',\n'.join(lines) + '\n};\n')
    return f'mountains {W}x{H}: {len(seasons["normal"]["places"])} places, {len(seasons["normal"]["props"])} props, {sum(r.count("1") for r in rows)} open squares'


if __name__ == '__main__':
    here = os.path.dirname(os.path.abspath(__file__))
    root = os.path.normpath(os.path.join(here, '..', '..'))
    print(build(root, sys.argv[1] if len(sys.argv) > 1 else os.path.join(root, 'build', 'sheets')))
