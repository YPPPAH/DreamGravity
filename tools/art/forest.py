"""The Forest: a wide wood the player walks through, where wild creatures stand and a boss now and then.

Draws assets/forest/*.png and writes js/data/forest-scene.js. It is shown with the same code as the outpost
and the Plaza (js/ui/world.js) and is far larger than a screen: the view follows the character. About ten
times the Plaza's ground: three rings round a clearing with old standing stones in the middle (the boss's
place), stronger towards it; the Camp (a tent and a campfire) by the way in, at the bottom.

The trees are props, so a character walks in front of a trunk or behind a crown as they should. The
spots where wild creatures stand (`spots`, the outer ring first, as js/game/forest.js counts them) are
left clear of trees and can all be walked to.

    python3 tools/art/build.py      # draws everything, this included
"""
import json
import math
import os
import sys

import lamps
from world import lantern
import winter

from px import D, Img, blend, col, lcg, sheet
from world import (CELL, DIRT, DIRT_D, DIRT_DD, DIRT_L, GRASS, GRASS_D, GRASS_L, LEAF, LEAF_D, LEAF_L, ROCK, ROCK_D, ROCK_L,
                   STONE, STONE_D, STONE_DD, STONE_L, WOOD, WOOD_D, WOOD_DD, WOOD_L, campfire, canopy, chest, crop, crown, ell,
                   fit, hero_sheet, outline, over, paint, poly, rect, shade, shadow, trunk)
from world import bush, rock
from plaza import fir
from bigtrees import big_tree, forest_bush
from world import ROCK_DD

# the land round the old wood, so that wherever the player stands what is seen is land, never a pattern:
# a rocky rise to the north, a stream to the west, deep wood to the east and the south
OX, OY, OB = 112, 128, 96               # how much more land there is west and east, north, south
W, H = 1264 + 2 * OX, 1136 + OY + OB
MID = (632 + OX, 540 + OY)              # the middle of the boss's clearing
RX, RY = 584, 500                       # the wood's floor: this wide and high round the middle
SQUARE = 3.2                            # how far the floor reaches into its corners (2: an egg; more: squarer)
VIEW = (124, 200)                       # what a screen shows of it at least: the Plaza's scale
SPAWN = (632 + OX, 968 + OY)
INNER, MIDDLE = .38, .68                # where the rings meet, as far out
CLEAR = .17                             # the boss's clearing
STONES = 9                              # standing stones round it
CAMP = (528 + OX, 926 + OY)             # the tent's top left
FIRE = (690 + OX, 936 + OY)             # the campfire's top left
CHEST = (494 + OX, 934 + OY)            # the chest's top left: beside the tent, the same chest as the outpost's
PATH_W = 7                              # half a path's width
BUSHES, ROCKS = 100, 51                 # bushes and stones beside the paths, to be shaken (js/game/forage.js)
KINDS = 4                               # pictures of each


def reach(x, y):
    """How far out a point is: 1 on the floor's edge, which wobbles a little."""
    dx, dy = (x - MID[0]) / RX, (y - MID[1]) / RY
    a = math.atan2(dy, dx)
    return math.hypot(dx, dy) / (1 + .035 * math.sin(3 * a + .7) + .025 * math.sin(7 * a + 2.1))


def rim(x, y):
    """How far out a point is as the floor's edge goes: 1 on it. Squarer than `reach`, so the floor fills its corners."""
    dx, dy = (x - MID[0]) / RX, (y - MID[1]) / RY
    a = math.atan2(dy, dx)
    return (abs(dx) ** SQUARE + abs(dy) ** SQUARE) ** (1 / SQUARE) / (1 + .02 * math.sin(3 * a + .7) + .015 * math.sin(7 * a + 2.1))


def at(d, a):
    """The point that far out, at that angle (0: right, pi/2: down)."""
    return (MID[0] + math.cos(a) * d * RX, MID[1] + math.sin(a) * d * RY)


def stones():
    return [(int(at(CLEAR * .86, a)[0]), int(at(CLEAR * .86, a)[1])) for a in (math.pi * 2 * (i + .5) / STONES - math.pi / 2 for i in range(STONES))]


# ------------------------------------------------------------------ the paths
def ways():
    """The paths, as lines of points: the way in up to the stones, and a round in each ring."""
    lines = [[(SPAWN[0] + 4, H + 4), (SPAWN[0], H - 60 - OB), (SPAWN[0] - 6, 900 + OY), (SPAWN[0] + 8, 780 + OY), (SPAWN[0] - 4, 680 + OY), (MID[0], MID[1] + CLEAR * RY)]]
    for d in (MIDDLE - .02, INNER - .05):
        lines.append([at(d, math.pi * 2 * k / 48) for k in range(49)])
    for a in (-.4, math.pi + .4, -math.pi / 2 - .1):   # a way from each round in towards the middle
        lines.append([at(MIDDLE - .02, a), at(INNER - .05, a + .05), at(CLEAR + .02, a + .1)])
    return lines


def path_mask():
    """Which pixels are path: a bytearray, W per row, and the distance a pixel is from one."""
    mask = bytearray(W * H)
    for line in ways():
        for (x0, y0), (x1, y1) in zip(line, line[1:]):
            lo_x, hi_x = int(min(x0, x1)) - PATH_W - 2, int(max(x0, x1)) + PATH_W + 2
            lo_y, hi_y = int(min(y0, y1)) - PATH_W - 2, int(max(y0, y1)) + PATH_W + 2
            vx, vy = x1 - x0, y1 - y0
            ll = vx * vx + vy * vy or 1
            for y in range(max(0, lo_y), min(H, hi_y + 1)):
                for x in range(max(0, lo_x), min(W, hi_x + 1)):
                    t = max(0, min(1, ((x - x0) * vx + (y - y0) * vy) / ll))
                    wob = 1.2 * math.sin(x * .09 + y * .05)
                    if math.hypot(x - (x0 + t * vx), y - (y0 + t * vy)) <= PATH_W + wob:
                        mask[y * W + x] = 1
    return mask


# ------------------------------------------------------------------ the ground
def ground(paths, floor):
    """The floor: grass that grows darker and mossier towards the middle, the paths, the clearing."""
    tile = canopy()
    g = Img(W, H)
    outer, inner, moss = col(GRASS), col('#4f9447'), col('#3f7c48')
    light, dark = col(GRASS_L), col(GRASS_D)
    flower = [col(c) for c in ('#fff4d6', '#ffd24a', '#ff9ac0', '#cfe6ff')]
    dirt, dirt_l, dirt_d, dirt_dd = col(DIRT), col(DIRT_L), col(DIRT_D), col(DIRT_DD)
    stone, stone_l, stone_d = col(STONE), col(STONE_L), col(STONE_D)
    for y in range(H):
        row = g.p[y]
        trow = tile.p[y % 32]
        for x in range(W):
            i = y * W + x
            if not floor[i]:
                row[x] = trow[x % 32]
                continue
            d = reach(x, y)
            h = ((x * 73856093) ^ (y * 19349663) ^ ((x // 9) * 83492791)) & 1023
            if d < CLEAR:                                                    # the clearing: old flagstones in moss
                ring = (d / CLEAR)
                fx, fy = (x - MID[0]) // 7, (y - MID[1]) // 5
                edge_ = (x - MID[0]) % 7 == 0 or (y - MID[1]) % 5 == 0
                if ring > .86 or h < 120:
                    c = moss
                elif edge_:
                    c = stone_d
                else:
                    c = stone_l if ((fx * 31 + fy * 17) % 7) == 0 else stone
                row[x] = c
                continue
            if paths[i]:
                near = not (paths[i - 1] and paths[i + 1] and paths[i - W] and paths[i + W])
                row[x] = dirt_d if near and h & 1 else dirt_dd if h < 6 else dirt_l if h > 1010 else dirt
                continue
            k = max(0, min(1, (1 - d) / (1 - INNER)))
            c = blend(outer, inner, k * .8) if d > INNER else blend(inner, moss, min(1, (INNER - d) / (INNER - CLEAR)))
            blob = math.sin(x * .031 + math.sin(y * .02)) + math.sin(y * .043 + x * .011)
            if blob > 1.25:
                c = blend(c, light, .3)
            elif blob < -1.3:
                c = blend(c, dark, .35)
            if h < 18:
                c = dark
            elif h < 26:
                c = light
            elif h == 1000 and d > INNER:
                c = flower[(x + y) % 4]
            row[x] = c
    return g, tile


# ------------------------------------------------------------------- things
def tent():
    """The Camp's tent: canvas over a ridge pole, its door open."""
    im = Img(40, 30)
    body = poly([(3, 28), (20, 3), (37, 28)])
    shade(im, body, '#d9b77a', '#f0d6a0', '#b08a52', hd=2)
    door = poly([(15, 28), (20, 12), (25, 28)])
    paint(im, door, '#3a2a20')
    paint(im, poly([(20, 12), (25, 28), (27, 28)]), '#c8a066')
    paint(im, rect(19, 1, 20, 4), WOOD_D)
    for x, y in ((8, 22), (31, 22), (13, 15), (27, 15)):
        im.put(x, y, '#b08a52')
    paint(im, rect(0, 28, 39, 28), WOOD_D)
    paint(im, {(1, 29), (38, 29)}, WOOD_DD)
    return fit(outline(im))[0]


def stone(seed):
    """A standing stone, moss at its foot."""
    rnd = lcg(seed)
    tall = 17 + int(next(rnd) * 6)
    im = Img(12, tall + 2)
    lean = next(rnd) * 1.6 - .8
    body = poly([(2, tall), (2.5 + lean, 3), (5 + lean, 1), (8 + lean, 2), (9.5, tall)])
    shade(im, body, ROCK, ROCK_L, ROCK_D, hd=2)
    paint(im, {(x, y) for x, y in body if y >= tall - 2 and (x + y) % 2 == 0}, LEAF_D)
    for y in range(5, tall - 3, 4):
        im.put(5 + (y % 3), y, ROCK_D)
    return fit(outline(im))[0]


TREE_KINDS = 10


def tree(kind, snow=False):
    """One of the wood's trees, trunk and crown as one picture; the foot of the trunk at its bottom middle.
    In winter a fir carries snow on its boughs, a round tree on its crown."""
    if kind >= 6:
        return fir(900 + kind * 37, 30 + (kind - 6) * 5, snow)
    if snow:
        return winter.snowy(tree(kind), 3)
    c = crown(120 + kind * 13, 10 + kind % 3 * 2.2, dark=.1 + kind % 2 * .15)
    t = trunk(8 + kind % 3)
    im = Img(max(c.w, t.w) + 2, c.h + t.h - 4)
    im.paste(t, (im.w - t.w) // 2, im.h - t.h)
    im.paste(c, (im.w - c.w) // 2, 0)
    return fit(im)[0]


# ------------------------------------------------------------- putting it down
PLACES = (
    #   id     name         sprite    picture's top left            stands at                        faces
    ('camp', 'Camp', 'tent', CAMP, (CAMP[0] + 20, CAMP[1] + 36), 'up'),
    ('map', 'World map', 'campfire', FIRE, (FIRE[0] + 8, FIRE[1] + 26), 'up'),
    ('chest', 'Chest', 'chest', CHEST, (CHEST[0] + 14, CHEST[1] + 35), 'up'),
)
STRIPS = {'campfire': (4, 140)}


def layout(paths, floor):
    """Trees, stones and their feet: (props, solid cells as a set of (cx, cy))."""
    rnd = lcg(4242)
    kept = [p[4] for p in PLACES] + [SPAWN]
    props = []
    solid = set()

    def block(x0, y0, x1, y1):
        props[-1]['block'] = (x0, y0, x1, y1)
        for cy in range(y0 // CELL, y1 // CELL + 1):
            for cx in range(x0 // CELL, x1 // CELL + 1):
                solid.add((cx, cy))

    def clear_of(x, y):
        for sx, sy in kept:
            if math.hypot(x - sx, y - sy) < 30 or (abs(x - sx) < 28 and 0 <= y - sy <= 60):
                return False
        if CHEST[0] - 30 <= x <= FIRE[0] + 50 and CAMP[1] - 30 <= y <= H:
            return False
        return True

    trees = []
    step = 30
    for gy in range(40, H - 20, step):
        for gx in range(20 + (gy // step % 2) * step // 2, W - 20, step):
            x, y = int(gx + next(rnd) * 18 - 9), int(gy + next(rnd) * 14 - 7)
            if not (0 <= x < W and 0 <= y < H) or not floor[y * W + x]:
                continue
            d = reach(x, y)
            if d < CLEAR + .1 or rim(x, y) > .97:
                continue
            if any(paths[(y + dy) * W + x + dx] for dx in (-12, 0, 12) for dy in (-6, 0, 8) if 0 <= y + dy < H and 0 <= x + dx < W):
                continue
            if next(rnd) > (.62 if d > INNER else .5) or not clear_of(x, y):
                continue
            # now and then a bigger or another tree: an old oak (it wants room: no path nor creature near), a birch, a tall pine, a dead one
            roll, name = next(rnd), f'tree-{int(next(rnd) * TREE_KINDS)}'
            roomy = not any(paths[(y + dy) * W + x + dx] for dx in (-28, -14, 14, 28) for dy in (-30, -10, 4) if 0 <= y + dy < H and 0 <= x + dx < W) \
                and all(math.hypot(x - sx, y - sy) >= 48 for sx, sy in kept)
            if roll < .07 and roomy and d > INNER:
                name = f'big-oak-{int(next(rnd) * 2)}'
            elif roll < .14:
                name = f'big-birch-{int(next(rnd) * 2)}'
            elif roll < .2 and d > INNER - .1:
                name = f'big-pine-{int(next(rnd) * 2)}'
            elif roll < .212 and d > INNER:
                name = 'big-snag-0'
            trees.append((x, y, name))
    pictures = {f'tree-{k}': tree(k) for k in range(TREE_KINDS)}
    for x, y, name in trees:
        im = edge_pic(name, False)
        props.append({'sprite': name, 'img': im, 'at': (x - im.w // 2, y - im.h + 1), 'size': (im.w, im.h), 'base': y})
        block(x - (6 if 'oak' in name else 4), y - 3, x + (6 if 'oak' in name else 4), y + 1)
    # bushes and stones beside the paths, where a walker passes them: off the path, near it, apart from
    # each other and from the trees. Every tree, bush and stone here can be shaken ('shake').
    feet = [(x, y) for x, y, _ in trees]
    near = []
    for y in range(60, H - 40, 6):
        for x in range(20, W - 20, 6):
            if not floor[y * W + x] or rim(x, y) > .93 or reach(x, y) < CLEAR + .08 or paths[y * W + x]:
                continue
            if not any(paths[(y + dy) * W + x + dx] for dx in (-14, -8, 0, 8, 14) for dy in (-12, -6, 0, 6, 12) if 0 <= y + dy < H and 0 <= x + dx < W):
                continue
            if any(paths[(y + dy) * W + x + dx] for dx in (-5, 0, 5) for dy in (-4, 0, 4) if 0 <= y + dy < H and 0 <= x + dx < W):
                continue
            if not clear_of(x, y) or any(abs(x - fx) < 16 and abs(y - fy) < 12 for fx, fy in feet):
                continue
            near.append((x, y))
    order = sorted(near, key=lambda _: next(rnd))
    small = []
    for x, y in order:
        if len(small) >= BUSHES + ROCKS:
            break
        if all(math.hypot(x - ox, y - oy) >= 26 for ox, oy, _ in small):
            small.append((x, y, None))
    # every other one a stone, till there are enough of them (and some over: the tall grass may take a few), the rest bushes
    rocks = 0
    for i, (x, y, _) in enumerate(small):
        stone_ = i % 2 == 1 and rocks < ROCKS + 10
        rocks += stone_
        small[i] = (x, y, 'rock' if stone_ else 'bush')
    for i, (x, y, kind) in enumerate(small):
        k = i % KINDS
        im = forest_bush(k) if kind == 'bush' else rock(k + 1)
        props.append({'sprite': f'{kind}-{k}', 'img': im, 'at': (x - im.w // 2, y - im.h + 1), 'size': (im.w, im.h), 'base': y, 'shake': kind})
        block(x - im.w // 2 + 2, y - 3, x + im.w // 2 - 2, y + 1)
    for p in props:
        if p['sprite'].startswith(('tree-', 'big-')):
            p['shake'] = 'tree'
    for i, (x, y) in enumerate(stones()):
        im = stone(77 + i)
        props.append({'sprite': f'stone-{i % 4}', 'img': stone(77 + i % 4), 'at': (x - im.w // 2, y - im.h + 1), 'size': (im.w, im.h), 'base': y})
        block(x - 5, y - 3, x + 5, y + 1)
    # lamp posts along the paths, lit at night (js/ui/night.js): beside the way, by turns on each side
    post = lantern()
    taken = [(x, y) for x, y, _ in trees] + [(x, y) for x, y, _ in small] + list(stones())
    lit = []
    for k, line in enumerate(ways()):
        for x, y in (lamps.along(line, 120, PATH_W + 9) if k else [(614 + OX, 1004 + OY), (650 + OX, 1004 + OY), (648 + OX, 924 + OY)] + lamps.along(line, 90, PATH_W + 9, phase=.4)):   # (a pair at the way in)
            # (by the way in, the camp's own ground is no bar: only the creatures' spots and the places' are kept)
            room = clear_of(x, y) if k else all(math.hypot(x - sx, y - sy) >= 30 for sx, sy in kept)
            if not (20 <= x < W - 20 and 40 <= y < H - 30) or not floor[y * W + x] or not room:
                continue
            if any(paths[(y + dy) * W + x + dx] for dx in (-5, 0, 5) for dy in (-4, 0, 3)):
                continue
            if any(abs(x - fx) < 16 and abs(y - fy) < 12 for fx, fy in taken) or any(math.hypot(x - lx, y - ly) < (70 if k else 30) for lx, ly in lit):
                continue
            lit.append((x, y))
            props.append({'sprite': 'lantern', 'img': post, 'at': (x - lamps.FOOT[0], y - lamps.FOOT[1]), 'size': (post.w, post.h), 'base': y + 1})
            block(x - 2, y - 2, x + 2, y + 1)
    camp_fire = campfire()
    props_extra = {'campfire': camp_fire}
    return props, solid, pictures, props_extra


WOOD_IN = 1.07                          # how far into the wood round the floor one can walk (by `rim`): then it is too thick
BELT = 18                               # nor nearer than this to the world's edge, where the wood is thickest


def open_land(x, y, floor, edge, paths):
    """Whether a point can be walked on: the floor, and round it up to what stops a walker: the stream, the rise's
    face, the thick of the wood; and the way in, down through the wood to the map's foot."""
    if not (BELT <= x < W - BELT and BELT <= y < H - BELT):
        return False
    if floor[y * W + x] or (paths[y * W + x] and y > MID[1]):
        return True
    if x < stream_x(y) + 12:
        return False
    kind = edge.where(x, y, floor)
    if kind in ('water', 'bank', 'face', 'plateau'):
        return False
    if edge.face(x) and y < edge.foot[x] + 2:
        return False
    return kind == 'land' or rim(x, y) <= WOOD_IN


def walk_rows(floor, solid, edge, paths):
    rows = []
    tent_box = (CAMP[0] + 2, CAMP[1] + 18, CAMP[0] + 38, CAMP[1] + 30)
    fire_box = (FIRE[0] + 1, FIRE[1] + 10, FIRE[0] + 15, FIRE[1] + 18)
    chest_box = (CHEST[0] + 1, CHEST[1] + 17, CHEST[0] + 26, CHEST[1] + 25)
    for cy in range(H // CELL):
        row = []
        for cx in range(W // CELL):
            x0, y0 = cx * CELL, cy * CELL
            ok = (cx, cy) not in solid and all(open_land(x0 + dx, y0 + dy, floor, edge, paths) for dx in (-2, CELL + 1) for dy in (0, CELL - 1))
            for bx0, by0, bx1, by1 in (tent_box, fire_box, chest_box):
                if bx0 - 2 <= x0 + CELL and x0 - 2 <= bx1 and by0 <= y0 + CELL - 1 and y0 <= by1:
                    ok = False
            row.append('1' if ok else '0')
        rows.append(''.join(row))
    return rows


# ------------------------------------------------------------------ the land round the wood
# Outside the floor: a rocky rise to the north (its face toward the player, firs on top), a stream down the
# west with willows and birches on its banks, deep wood to the east and the south. Nothing of it can be
# walked on. The trees of it near where the player walks are props (so one stands in front of or behind
# the player as it should); the rest are painted into the ground (or, south of the floor, into the top
# layer, as they stand in front of everything north of them).
WOOD_FLOOR, WOOD_FLOOR_D, WOOD_FLOOR_L = '#2f5e36', '#244a2c', '#3c7040'
WATER, WATER_D, WATER_L, FOAM = '#3f8fd0', '#2f74b4', '#6cb4ea', '#d8f0ff'
BANK = '#6b5a3c'
FACE = 30                                 # how high the rise's face stands


def stream_x(y):
    """The middle of the stream at a height: down the west side, outside the floor."""
    return MID[0] - RX - 34 + 7 * math.sin(y / 97) + 3 * math.sin(y / 29 + 1)


class Edge:
    """Where the floor ends, column by column and row by row, and the rise's face along the north."""

    def __init__(self, floor):
        self.top = [next((y for y in range(H) if floor[y * W + x]), None) for x in range(W)]
        self.bottom = [next((y for y in range(H - 1, -1, -1) if floor[y * W + x]), None) for x in range(W)]
        mid_top = MID[1] - RY
        self.cliff_x0 = int(stream_x(mid_top) + 14)
        self.cliff_x1 = int(MID[0] + RX * .8)
        self.foot = {}
        for x in range(self.cliff_x0, self.cliff_x1 + 1):
            t = self.top[x] if self.top[x] is not None else H
            self.foot[x] = min(t - 1, int(mid_top + 16 + 5 * math.sin(x / 41) + 2 * math.sin(x / 13)))

    def face(self, x):
        """How high the face is in a column (0: no face there)."""
        if x not in self.foot:
            return 0
        h = FACE + 4 * math.sin(x / 23) + 2 * math.sin(x / 7)
        taper = min(1, (self.cliff_x1 - x) / 46, (x - self.cliff_x0) / 10)
        return int(h * max(0, taper))

    def where(self, x, y, floor):
        """What a point outside the floor is: 'water', 'bank' (the stream's edge), 'face', 'plateau', 'wood', 'land'."""
        sx = stream_x(y)
        if abs(x - sx) < 8:
            return 'water'
        if abs(x - sx) < 10:
            return 'bank'
        f = self.face(x)
        if f and self.foot[x] - f <= y <= self.foot[x]:
            return 'face'
        if f and y < self.foot[x] - f:
            return 'plateau'
        if x < sx:
            return 'wood'
        # beside the floor: land (the corners between the floor and the rise or the stream); else deep wood
        if x < MID[0] and y < MID[1] + RY * .6:
            return 'land'
        return 'wood'


def paint_land(g, floor, edge, paths):
    """The ground outside the floor, without its trees; the way in going on down through the wood."""
    rnd = lcg(311)
    dirt, dirt_l, dirt_d, dirt_dd = col(DIRT), col(DIRT_L), col(DIRT_D), col(DIRT_DD)
    for y in range(H):
        for x in range(W):
            i = y * W + x
            if floor[i]:
                continue
            kind = edge.where(x, y, floor)
            h = ((x * 73856093) ^ (y * 19349663)) & 1023
            if paths[i] and y > MID[1] and kind in ('land', 'wood'):
                near = not (paths[i - 1] and paths[i + 1] and paths[i - W] and (i + W >= W * H or paths[i + W]))
                g.p[y][x] = dirt_d if near and h & 1 else dirt_dd if h < 6 else dirt_l if h > 1010 else dirt
            elif kind == 'water':
                sx = stream_x(y)
                ripple = math.sin((y + 3 * math.sin(x * .7)) * .45 + x * .3)
                c = WATER_L if ripple > .82 else WATER_D if abs(x - sx) > 5.5 or ripple < -.86 else WATER
                if h < 6:
                    c = FOAM
                g.p[y][x] = col(c)
            elif kind == 'bank':
                g.p[y][x] = col(BANK if h & 3 else STONE_D)
            elif kind == 'face':
                g.p[y][x] = col(ROCK)                      # (the slabs are drawn over it below)
            elif kind == 'plateau':
                c = GRASS if h > 30 else GRASS_D if h > 12 else GRASS_L
                g.p[y][x] = col(c)
            elif kind == 'land':
                g.p[y][x] = col(GRASS_D) if h < 18 else col(GRASS_L) if h > 1000 else col(GRASS)
            elif rim(x, y) <= WOOD_IN + .03:
                c = col(GRASS)
                g.p[y][x] = col(GRASS_D) if h < 18 else col(GRASS_L) if h > 1000 else c
            else:
                c = WOOD_FLOOR_D if h < 160 else WOOD_FLOOR_L if h > 990 else WOOD_FLOOR
                g.p[y][x] = col(c)
    # the rise's face: upright slabs, each a stack of blocks, a lip of turf over the top, shade at the foot
    x = edge.cliff_x0
    while x <= edge.cliff_x1:
        end = min(edge.cliff_x1, x + 6 + int(next(rnd) * 9))
        tone = next(rnd)
        base = blend(ROCK, ROCK_L, .3) if tone > .64 else blend(ROCK, ROCK_D, .4) if tone < .3 else col(ROCK)
        cuts = []
        yy = 7 + int(next(rnd) * 8)
        while yy < FACE - 5:
            cuts.append(yy)
            yy += 8 + int(next(rnd) * 9)
        for cx in range(x, end + 1):
            f = edge.face(cx)
            if not f:
                continue
            foot = edge.foot[cx]
            t = foot - f
            for y in range(max(0, t), foot + 1):
                d = y - t
                c = base
                if d < 2:
                    c = col(ROCK_L)
                elif any(d == k for k in cuts):
                    c = col(ROCK_DD)
                elif any(d == k + 1 for k in cuts):
                    c = col(ROCK_L)
                if cx == x and d > 1:
                    c = col(ROCK_L)
                elif cx == end and d > 1:
                    c = col(ROCK_DD)
                elif cx == end - 1 and d > 2 and (y + cx) % 3:
                    c = col(ROCK_D)
                if foot - y < 5 and (cx + y) % 2 == 0:
                    c = col(ROCK_D)
                if foot - y < 1:
                    c = col(ROCK_DD)
                g.p[y][cx] = c
            for y in range(max(0, t - 3), max(0, t)):            # the turf hanging over the top
                g.p[y][cx] = col(GRASS_D if y == t - 1 or (cx + y) % 3 == 0 else GRASS)
            if t - 4 >= 0 and (cx * 5) % 7 < 3:
                g.p[t - 4][cx] = col(GRASS_L)
        x = end + 1


EDGE_PICS = {}


def edge_pic(name, snow):
    """A tree of the land round the wood, summer or winter: 'tree-<k>' (the wood's own), 'big-<kind>-<n>', 'bush-<n>'."""
    key = (name, snow)
    if key not in EDGE_PICS:
        if name.startswith('tree-'):
            im = tree(int(name[5:]), snow)
        elif name.startswith('big-'):
            _, kind, n = name.split('-')
            im = big_tree(kind, 40 + int(n) * 17, snow)
        else:
            im = forest_bush(int(name.split('-')[1]), snow)
        EDGE_PICS[key] = im
    return EDGE_PICS[key]


def edge_trees(floor, edge):
    """The trees (and bushes) of the land round the wood: [(name, (x, y) its foot)], in no order."""
    rnd = lcg(733)
    out = []

    def pick(weights):
        r, acc = next(rnd) * sum(w for _, w in weights), 0
        for name, w in weights:
            acc += w
            if r < acc:
                return name
        return weights[-1][0]

    WOOD_MIX = [('tree-0', 6), ('tree-1', 6), ('tree-2', 6), ('tree-3', 6), ('tree-4', 6), ('tree-5', 6), ('tree-6', 7), ('tree-7', 7), ('tree-8', 7),
                ('tree-9', 7), ('big-oak-0', 5), ('big-oak-1', 4), ('big-pine-0', 5), ('big-pine-1', 5), ('big-birch-0', 3), ('big-snag-0', 1)]
    TOP_MIX = [('tree-6', 6), ('tree-7', 6), ('tree-8', 6), ('tree-9', 6), ('big-pine-0', 7), ('big-pine-1', 7), ('big-snag-0', 1)]
    WEST_MIX = [('big-willow-0', 3), ('big-willow-1', 3), ('big-birch-0', 5), ('big-birch-1', 5), ('tree-0', 3), ('tree-2', 3), ('tree-4', 3), ('tree-7', 3)]
    LAND_MIX = [('bush-0', 4), ('bush-1', 4), ('bush-2', 4), ('bush-3', 4), ('big-birch-1', 2), ('tree-1', 2), ('tree-6', 2)]
    for gy in range(4, H + 40, 12):
        for gx in range(-6 + (gy // 12 % 2) * 8, W + 8, 17):
            x, y = gx + int(next(rnd) * 9) - 4, gy + int(next(rnd) * 7) - 3
            if not (0 <= x < W and 0 <= y < H) or floor[y * W + x]:
                continue
            kind = edge.where(x, y, floor)
            sx = stream_x(y)
            if kind in ('water', 'bank', 'face') or abs(x - sx) < 13:
                continue
            if kind == 'plateau':
                f = edge.face(x)
                if y > edge.foot[x] - f - 3 or next(rnd) < .35:
                    continue
                name = pick(TOP_MIX)
            elif x < sx:
                if next(rnd) < .3:
                    continue
                name = pick(WEST_MIX) if x > sx - 40 else pick(WOOD_MIX)
            elif kind == 'land':
                if next(rnd) < .82:
                    continue
                name = pick(LAND_MIX)
            else:
                if abs(x - SPAWN[0]) < 20 and y > MID[1] + RY * .8:            # the way in goes on down between the trees
                    continue
                r = rim(x, y)
                # where one walks among the trees: few; where it gets too thick to go on: a close row; behind: thinner
                if next(rnd) < (.85 if r <= WOOD_IN else .04 if r <= WOOD_IN + .045 else .35):
                    continue
                name = pick(WOOD_MIX)
            # nothing stands with its foot within reach of the floor's edge (a step off it would be inside it)
            if any(floor[yy * W + xx] for xx in (x - 5, x, x + 5) for yy in (y - 3, y + 2) if 0 <= xx < W and 0 <= yy < H):
                continue
            out.append((name, (x, y)))
    # willows along the stream's east bank too, by the floor
    for y in range(40, H - 40, 70):
        x = int(stream_x(y) + 22 + next(rnd) * 6)
        if 0 <= y < H and not floor[y * W + x] and edge.where(x, y, floor) in ('land', 'wood') and not any(floor[y * W + x + d] for d in (4, 8)):
            out.append((f'big-willow-{y // 70 % 2}', (x, y)))
    return out


def place_edge(trees, rows, floor):
    """Which trees of the land are props and which are painted: (props, ground [(name, at, base)], front)."""
    def walkable(x, y):
        cy, cx = y // CELL, x // CELL
        return 0 <= cy < len(rows) and 0 <= cx < len(rows[0]) and rows[cy][cx] == '1'

    near_rows = set()
    for cy, row in enumerate(rows):
        for cx, c in enumerate(row):
            if c == '1':
                near_rows.add((cx, cy))

    def stands(x0, x1, y0, y1):
        """Whether a player's feet can be anywhere in that box (art pixels; a player is 16 wide)."""
        for cy in range(max(0, y0 // CELL), min(len(rows), y1 // CELL + 1)):
            for cx in range(max(0, (x0 - 8) // CELL), min(len(rows[0]), (x1 + 8) // CELL + 1)):
                if (cx, cy) in near_rows:
                    return True
        return False

    props, ground, front = [], [], []
    for name, (x, y) in trees:
        im = edge_pic(name, False)
        at = (x - im.w // 2, y - im.h + 1)
        item = {'name': name, 'at': at, 'size': (im.w, im.h), 'base': y}
        behind = stands(at[0], at[0] + im.w, at[1], y - 1)           # a player there is hidden by it: it stands in front
        before = stands(at[0], at[0] + im.w, y, y + 27)               # a player there stands in front of it
        (props if behind and before else front if behind else ground).append(item)
    return props, ground, front


def paint_trees(img, items, snow):
    for i in sorted(items, key=lambda i: i['base']):
        img.paste(edge_pic(i['name'], snow), i['at'][0], i['at'][1])


# ------------------------------------------------------------------ tall grass
# Patches of tall grass off the paths, in each ring: walking through one, a wild creature may jump out
# (js/ui/forest.js, T.forest.grass). The stems stand in the top layer, so whoever walks in it is in it to the knees.
PATCHES = (19, 14, 9)                   # patches in each ring, from the edge in


def grass_patches(paths, floor, props):
    """[{ ring, px: set of (x, y) }] where the tall grass grows, and the props it takes the place of (a set of ids)."""
    rnd = lcg(2024)
    keep = [p[4] for p in PLACES] + [SPAWN, (MID[0], MID[1] + 4)]
    bands = ((MIDDLE + .04, .92), (INNER + .04, MIDDLE - .05), (CLEAR + .08, INNER - .04))
    out, taken, gone = [], [], set()
    for ring, (n, (d0, d1)) in enumerate(zip(PATCHES, bands)):
        tries = made = 0
        while made < n and tries < 20000:
            tries += 1
            a, d = next(rnd) * 2 * math.pi, d0 + next(rnd) * (d1 - d0)
            cx, cy = (int(v) for v in at(d, a))
            if any(math.hypot(cx - x, cy - y) < 70 for x, y in taken):
                continue
            if CHEST[0] - 60 <= cx <= FIRE[0] + 70 and cy > CAMP[1] - 70:
                continue
            blob = set()
            for _ in range(5):
                ex, ey = cx + (next(rnd) - .5) * 32, cy + (next(rnd) - .5) * 14
                rx, ry = 11 + next(rnd) * 9, 6 + next(rnd) * 5
                for y in range(int(ey - ry) - 1, int(ey + ry) + 2):
                    for x in range(int(ex - rx) - 1, int(ex + rx) + 2):
                        if ((x + .5 - ex) / rx) ** 2 + ((y + .5 - ey) / ry) ** 2 <= 1:
                            blob.add((x, y))
            if not all(0 <= x < W and 0 <= y < H and floor[y * W + x] and not paths[y * W + x] for x, y in blob):
                continue
            if any(paths[(y + dy) * W + x + dx] for x, y in blob for dx, dy in ((-6, 0), (6, 0), (0, -6), (0, 6)) if 0 <= y + dy < H and 0 <= x + dx < W):
                continue
            if not all(min(math.hypot(x - kx, y - ky) for x, y in blob) > 32 for kx, ky in keep):
                continue
            x0_, x1_ = min(x for x, _ in blob) - 4, max(x for x, _ in blob) + 4
            y0_, y1_ = min(y for _, y in blob) - 10, max(y for _, y in blob) + 3
            hit = [k for k, p in enumerate(props) if p['at'][0] <= x1_ and x0_ <= p['at'][0] + p['size'][0] and p['at'][1] <= y1_ and y0_ <= p['base']
                   and any(p['at'][0] - 4 <= x <= p['at'][0] + p['size'][0] + 4 and p['at'][1] - 10 <= y <= p['base'] + 3 for x, y in blob)]
            # what stands in it goes (a tree, a bush, a stone), a few at most; a lamp, a standing stone or the like keeps it away
            if len(hit) > 5 or any(not props[k].get('shake') for k in hit):
                continue
            gone.update(hit)
            out.append({'ring': ring, 'px': blob})
            taken.append((cx, cy))
            made += 1
    return out, gone


def grass_cells(patches, rows):
    """Each patch's cells: those that can be walked on, half of them grass at least."""
    for p in patches:
        cells = {(x // CELL, y // CELL) for x, y in p['px'] if rows[y // CELL][x // CELL] == '1'}
        p['cells'] = {c for c in cells if sum(1 for x in range(c[0] * CELL, c[0] * CELL + CELL) for y in range(c[1] * CELL, c[1] * CELL + CELL) if (x, y) in p['px']) >= CELL * CELL // 2}
    return [p for p in patches if len(p['cells']) >= 12]


# tufts of tall grass, each foot the bottom row: o outline, l lit, m the blade, s its shade, t a tip (snow in winter),
# f y a flower's petals and heart (summer; snow in winter). Tall ones inside a patch, short ones round its edge.
TUFTS = {
    'tall': ('....t.....',
             '.t..l...t.',
             '.l..lo.ol.',
             'olo.lmolmo',
             'olmolmomso',
             '.lmslmsmso',
             'olmsmmssmo',
             'ommssmsmso',
             '.oooooooo.'),
    'wide': ('..t....t....',
             '.tl..t.lo.t.',
             '.lmo.lolmolo',
             'olmolmolmsmo',
             'olmslmsmmsso',
             'olmssmsmssmo',
             'ommssmmsmsso',
             '.oooooooooo.'),
    'short': ('.t...t..',
              '.lo.olo.',
              'olmolmso',
              'olmsmmso',
              'omssmsmo',
              '.oooooo.'),
    'flower': ('...f.....',
               '..fyf..t.',
               '...f..lo.',
               '.t.lolmo.',
               'olmolmmso',
               'olmsmsmso',
               'omssmsmso',
               '.ooooooo.'),
}
TUFT_COLS = {False: {'o': '#1f4f2e', 'l': '#7ec862', 'm': '#4f9c44', 's': '#2f6e34', 't': '#a8dc74', 'f': '#ff9ac0', 'y': '#ffe14a'},
             True: {'o': '#6e5a36', 'l': '#e0cc94', 'm': '#c4a86c', 's': '#977c4c', 't': '#ffffff', 'f': '#ffffff', 'y': '#eef4fb'}}
FLOWERS = ('#ff9ac0', '#ffd24a', '#cfe6ff', '#ffffff')


def tuft(kind, snow, flower=0):
    rows = TUFTS[kind]
    im = Img(len(rows[0]), len(rows))
    cols = dict(TUFT_COLS[snow])
    if not snow:
        cols['f'] = FLOWERS[flower % len(FLOWERS)]
    for y, row in enumerate(rows):
        for x, c in enumerate(row):
            if c != '.':
                im.put(x, y, col(cols[c]))
    if snow:                                                      # snow on the blades' tops
        for x in range(im.w):
            for y in range(im.h):
                if im.p[y][x][3]:
                    if rows[y][x] in 'lm' and (y == 0 or rows[y - 1][x] in '.o'):
                        im.put(x, y, col('#eef4fb'))
                    break
    return im


def paint_grass(ground, patches, snow):
    """The patches: a dark bed on the ground, and tufts on it in rows, each row a little over the one behind it:
    tall and wide ones inside, short ones round the edge, now and then one in flower. On the ground, under whoever
    walks there: a player in the grass gets the strip of `grass_over` over their feet only (js/ui/world.js)."""
    bed = col('#3a7438' if not snow else '#c3cfdf')
    pics = {(k, f): tuft(k, snow, f) for k in TUFTS for f in range(len(FLOWERS))}
    for p in patches:
        px = p['px']
        for x, y in px:
            ground.p[y][x] = bed if (x * 3 + y) % 7 else blend(bed, '#1e3a24' if not snow else '#9fb2c9', .35)
        ys = [y for _, y in px]
        xs = [x for x, _ in px]
        for r, y in enumerate(range(min(ys) + 3, max(ys) + 2, 4)):
            x = min(xs) - 4 + (r % 2) * 4
            while x < max(xs) + 2:
                h_ = (x * 92821 + y * 68917) & 1023
                inner = all((x + 5 + dx, y + dy) in px for dx, dy in ((-7, 0), (7, 0), (0, 5), (0, -6)))
                kind = ('wide' if h_ < 240 else 'flower' if h_ < 330 else 'tall') if inner else 'short'
                one = pics[(kind, h_ % len(FLOWERS))]
                if (x + one.w // 2, y) in px:
                    ground.paste(one, x, y - one.h + 1)
                x += one.w - 2 + (h_ & 1)

OVER = (22, 10)                         # the strip over the feet of a player in the grass: as wide as a player's picture


def grass_over(snow):
    """Tufts in a strip, its bottom a pixel under a player's feet: over their legs while they stand in the grass."""
    im = Img(*OVER)
    for kind, xs, base in (('tall', (-3, 5, 13), OVER[1] - 2), ('short', (0, 8, 15), OVER[1] - 1)):
        for x in xs:
            one = tuft(kind, snow)
            im.paste(one, x, base - one.h + 1)
    return im

def check_layout(rows, places, sp, front):
    def is_open(x, y):
        return 0 <= y // CELL < len(rows) and 0 <= x // CELL < len(rows[0]) and rows[y // CELL][x // CELL] == '1'

    if not is_open(*SPAWN):
        sys.exit(f'forest: the start {SPAWN} is not on open ground')
    seen = {(SPAWN[0] // CELL, SPAWN[1] // CELL)}
    todo = list(seen)
    while todo:
        cx, cy = todo.pop()
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            q = (cx + dx, cy + dy)
            if q not in seen and is_open(q[0] * CELL, q[1] * CELL):
                seen.add(q)
                todo.append(q)
    for pid, p in places.items():
        sx, sy = p['spot']
        if (sx // CELL, sy // CELL) not in seen:
            sys.exit(f'forest: {pid} is used from {p["spot"]}, which cannot be walked to')
    for i, (x, y) in enumerate(sp):
        if (x // CELL, y // CELL) not in seen:
            sys.exit(f'forest: spot {i} at {(x, y)} cannot be walked to')
        if any(front.get(px_, py_)[3] for px_ in range(x - 10, x + 10) for py_ in range(y - 20, y + 1)):
            sys.exit(f'forest: spot {i} is under the trees in front')
        for j, (ox, oy) in enumerate(sp[:i]):
            if math.hypot(x - ox, y - oy) < 60:
                sys.exit(f'forest: spots {j} and {i} stand too close together')
    return len(seen)


def front_firs(snow):
    """The firs along the bottom, in front of everything."""
    front = Img(W, H)
    for k, x in enumerate(range(60, W - 40, 19)):
        y = int(MID[1] + RY * 1.0 + 30 + (k % 3) * 3)
        if y < H - 2 and not (SPAWN[0] - 40 < x < SPAWN[0] + 40):
            im = fir(1500 + k, 30 + (k * 7) % 9, snow)
            front.paste(im, x - im.w // 2, min(H - 1, y) - im.h)
    return front


def winter_scene(g, tile, props, places):
    """The wood in winter (tools/art/winter.py): (ground, front, tile, places, props), each picture its winter one.
    The floor is all snow, the paths trodden; the firs carry snow on their boughs, everything else on its top."""
    wtile = winter.caps(winter.recolour(tile, grass=False), 3, above=lambda x: tile.p[31][x % 32])
    wground = winter.recolour(g, grass='all')
    flowers = {tuple(col(c)) for c in ('#fff4d6', '#ffd24a', '#ff9ac0', '#cfe6ff')}       # (the ground's: under the snow)
    for y in range(H):
        for x in range(W):
            if g.p[y][x] == tile.p[y % 32][x % 32]:
                wground.p[y][x] = wtile.p[y % 32][x % 32]
            elif tuple(g.p[y][x]) in flowers:
                wground.p[y][x] = col(winter.SNOW)
    wprops = []
    for p in props:
        q = dict(p, sprite=f"{p['sprite']}-winter")
        if p['sprite'].startswith(('tree-', 'big-', 'bush-')):
            q['img'] = edge_pic(p['sprite'], True)
        else:
            q['img'] = winter.snowy(p['img'], 2)
        wprops.append(q)
    wplaces = {}
    for pid, p in places.items():
        q = dict(p)
        if p['sprite'] != 'campfire':
            q.update(sprite=f"{p['sprite']}-winter", img=winter.snowy(p['img'], 2))
            if 'open' in p:
                q.update(open=f"{p['open']}-winter", open_img=winter.snowy(p['open_img'], 2))
        wplaces[pid] = q
    return wground, Img(W, H), wtile, wplaces, wprops


HEADER = """\
// The Forest: a wide wood the player walks through, where wild creatures stand (js/game/forest.js). It is
// read like the outpost and the Plaza (js/data/outpost.js and js/data/plaza.js say what each part means),
// with these things more:
//
//   den       where the boss stands, [x, y], in the middle of the old stones
//   grass     patches of tall grass, where a creature may jump out (T.forest.grass): { ring, at: [cx, cy]
//             its box's top left cell, rows: one string a row of cells, '1' where the grass grows }
//   seasons   the wood in a season of its own (winter, by the date: js/game/season.js), read like the
//             outpost's: its ground, top layer, tile, places and props
//
// Written by tools/art/build.py (tools/art/forest.py), which also draws the pictures: change it there.
"""


def grass_entry(p):
    """A patch of tall grass as the data has it: its ring, its box's top left cell and its rows of cells ('1' is grass)."""
    xs, ys = [c[0] for c in p['cells']], [c[1] for c in p['cells']]
    x0, y0 = min(xs), min(ys)
    rows = [''.join('1' if (x, y) in p['cells'] else '0' for x in range(x0, max(xs) + 1)) for y in range(y0, max(ys) + 1)]
    return {'ring': p['ring'], 'at': [x0, y0], 'rows': rows}


def _flat(value):
    return json.dumps(value, separators=(', ', ': '))


def _prop(p):
    """A prop as the data has it; `shake`: what kind of thing to shake it is (js/data/shake-spots.js)."""
    entry = {'sprite': p['sprite'], 'at': list(p['at']), 'size': list(p['size']), 'base': p['base']}
    if p.get('shake'):
        entry['shake'] = p['shake']
    return entry


def build(root, sheets):
    """Draws everything, writes js/data/forest-scene.js, and returns one line saying what was made."""
    out_dir = os.path.join(root, 'assets', 'forest')
    os.makedirs(out_dir, exist_ok=True)
    floor = bytearray(W * H)
    for y in range(H):
        for x in range(W):
            if rim(x, y) <= 1:
                floor[y * W + x] = 1
    paths = path_mask()
    g, tile = ground(paths, floor)
    props, solid, pictures, extra = layout(paths, floor)
    patches, gone = grass_patches(paths, floor, props)                       # (the tall grass takes the place of a few)
    props = [p for k, p in enumerate(props) if k not in gone]
    for p in props:                                                            # each tree's shadow on the ground
        x, y = p['at'][0] + p['size'][0] // 2, p['base']
        r = p['size'][0] * .4
        for yy in range(int(y - 2), int(y + 3)):
            for xx in range(int(x - r + 2), int(x + r + 2)):
                if 0 <= xx < W and 0 <= yy < H and ((xx - x - 2) / r) ** 2 + ((yy - y) / 2.6) ** 2 <= 1 and floor[yy * W + xx]:
                    g.p[yy][xx] = blend(g.p[yy][xx], col('#141a2c'), .28)
    edge = Edge(floor)
    paint_land(g, floor, edge, paths)
    if not g.opaque():
        sys.exit('forest: the ground must be a full picture with no holes')
    places = {}
    draw = {'tent': tent(), 'campfire': extra['campfire'], 'chest': chest()}
    for pid, name, sprite, at_, spot, face in PLACES:
        img = draw[sprite]
        frames, ms = STRIPS.get(sprite, (1, 0))
        wide = img.w // frames
        top = next(y for y, r in enumerate(img.p) if any(c[3] for c in r))
        p = {'name': name, 'sprite': sprite, 'img': img, 'at': at_, 'size': (wide, img.h), 'base': at_[1] + img.h - 1, 'spot': spot, 'face': face,
             'label': (at_[0] + wide // 2, at_[1] + top - 1)}
        if frames > 1:
            p.update(frames=frames, ms=ms)
        if sprite == 'chest':
            p.update(open='chest-open', open_img=chest(True))
        places[pid] = p
    solid = set()
    for p in props:
        if 'block' in p:
            x0, y0, x1, y1 = p['block']
            solid |= {(cx, cy) for cy in range(y0 // CELL, y1 // CELL + 1) for cx in range(x0 // CELL, x1 // CELL + 1)}
    etrees = edge_trees(floor, edge)
    for name, (x, y) in etrees:
        half = 6 if 'oak' in name else 4
        for cy in range((y - 3) // CELL, (y + 1) // CELL + 1):
            for cx in range((x - half) // CELL, (x + half) // CELL + 1):
                solid.add((cx, cy))
    rows = walk_rows(floor, solid, edge, paths)
    eprops, eground, efront = place_edge(etrees, rows, floor)
    for i in eprops:                                                          # their shadows, where one walks
        x, y, r = i['at'][0] + i['size'][0] // 2, i['base'], i['size'][0] * .4
        for yy in range(int(y - 2), int(y + 3)):
            for xx in range(int(x - r + 2), int(x + r + 2)):
                if 0 <= xx < W and 0 <= yy < H and ((xx - x - 2) / r) ** 2 + ((yy - y) / 2.6) ** 2 <= 1 and edge.where(xx, yy, floor) not in ('water', 'bank', 'face'):
                    g.p[yy][xx] = blend(g.p[yy][xx], col('#141a2c'), .28)
    patches = grass_cells(patches, rows)
    bare = g.copy()                                    # (the winter ground is made from the ground before its trees)
    paint_trees(g, eground, False)
    front = Img(W, H)
    paint_trees(front, efront, False)
    paint_grass(g, patches, False)
    for i in eprops:
        props.append({'sprite': i['name'], 'img': edge_pic(i['name'], False), 'at': i['at'], 'size': i['size'], 'base': i['base']})
    reached = check_layout(rows, places, [], front)

    wanted = {'ground.png': g, 'front.png': front, 'tile.png': tile}
    for name, im in pictures.items():
        wanted[f'{name}.png'] = im
    for p in props:
        wanted[f'{p["sprite"]}.png'] = p['img']
    for p in places.values():
        wanted[f'{p["sprite"]}.png'] = p['img']
        if 'open' in p:
            wanted[f'{p["open"]}.png'] = p['open_img']
    wground, wfront, wtile, wplaces, wprops = winter_scene(bare, tile, props, places)
    paint_trees(wground, eground, True)
    paint_trees(wfront, efront, True)
    paint_grass(wground, patches, True)
    wanted.update({'grass-over.png': grass_over(False), 'grass-over-winter.png': grass_over(True),'ground-winter.png': wground, 'front-winter.png': wfront, 'tile-winter.png': wtile})
    for p in list(wplaces.values()) + wprops:
        wanted[f'{p["sprite"]}.png'] = p['img']
        if 'open' in p:
            wanted[f'{p["open"]}.png'] = p['open_img']
    for name, img in wanted.items():
        img.save(os.path.join(out_dir, name))
    for name in os.listdir(out_dir):
        if name.endswith('.png') and name not in wanted:
            os.remove(os.path.join(out_dir, name))

    def place_entry(p):
        e = {'name': p['name'], 'sprite': p['sprite'], 'at': list(p['at']), 'size': list(p['size']), 'base': p['base'],
             'spot': list(p['spot']), 'face': p['face'], 'label': list(p['label'])}
        if 'frames' in p:
            e.update(frames=p['frames'], ms=p['ms'])
        if 'open' in p:
            e['open'] = p['open']
        return e

    def props_list(ps):
        return '[\n' + ',\n'.join(f'            {_flat(_prop(p))}' for p in sorted(ps, key=lambda q: q['base'])) + '\n        ]'

    core = (int(MID[0] - RX), int(MID[1] - RY), int(MID[0] + RX), int(MID[1] + RY))
    lines = ['    "dir": "forest"', f'    "size": {_flat([W, H])}', f'    "core": {_flat(list(core))}', f'    "view": {_flat(list(VIEW))}',
             f'    "spawn": {_flat(list(SPAWN))}', f'    "cell": {CELL}', '    "ground": "ground"', '    "front": "front"', '    "tile": "tile"',
             f'    "den": {_flat([MID[0], MID[1] + 4])}',
             '    "grass": [\n' + ',\n'.join(f'        {_flat(grass_entry(p))}' for p in patches) + '\n    ]',
             '    "walk": [\n' + ',\n'.join(f'        {_flat(v)}' for v in rows) + '\n    ]',
             '    "places": {\n' + ',\n'.join(f'        {json.dumps(k)}: {_flat(place_entry(v))}' for k, v in places.items()) + '\n    }',
             '    "props": [\n' + ',\n'.join(f'        {_flat(_prop(p))}' for p in sorted(props, key=lambda q: q['base'])) + '\n    ]',
             '    "seasons": {\n        "winter": {\n            "ground": "ground-winter", "front": "front-winter", "tile": "tile-winter",\n'
             '            "places": {\n' + ',\n'.join(f'                {json.dumps(k)}: {_flat(place_entry(v))}' for k, v in wplaces.items()) + '\n            },\n'
             '            "props": ' + props_list(wprops) + '\n        }\n    }']
    with open(os.path.join(root, 'js', 'data', 'forest-scene.js'), 'w', encoding='utf-8', newline='\n') as f:
        f.write(HEADER + 'export const FOREST = {\n' + ',\n'.join(lines) + '\n};\n')

    # to look at: the whole wood with everything in it, and a few creatures standing in their spots
    whole = g.copy()
    todo = [(p['base'], 0, p['img'], p['at'], 1) for p in props] + [(p['base'], 1, p['img'], p['at'], p.get('frames', 1)) for p in places.values()]
    for _, _, img, at_, frames in sorted(todo, key=lambda t: t[:2]):
        if frames > 1:
            img = crop(img, 0, 0, img.w // frames - 1, img.h - 1)
        whole.paste(img, at_[0], at_[1])
    whole.paste(front)
    whole.save(os.path.join(sheets, 'forest.png'))
    cold = wground.copy()
    todo = [(p['base'], 0, p['img'], p['at'], 1) for p in wprops] + [(p['base'], 1, p['img'], p['at'], p.get('frames', 1)) for p in wplaces.values()]
    for _, _, img, at_, frames in sorted(todo, key=lambda t: t[:2]):
        if frames > 1:
            img = crop(img, 0, 0, img.w // frames - 1, img.h - 1)
        cold.paste(img, at_[0], at_[1])
    cold.paste(wfront)
    cold.save(os.path.join(sheets, 'forest-winter.png'))
    names = sorted(n[:-4] for n in wanted if not n.startswith(('ground', 'front', 'tile')) and 'winter' not in n)
    sheet([wanted[f'{n}.png'] for n in names], 8, pad=4, bg=GRASS, labels=[n[:10] for n in names]).save(os.path.join(sheets, 'forest-things.png'), 3)
    kinds = {k: sum(1 for p in props if p.get('shake') == k) for k in ('tree', 'bush', 'rock')}
    return f'forest {W}x{H}: {len(props)} trees and stones ({kinds}), {len(patches)} grass patches, {reached} open squares'


if __name__ == '__main__':
    here = os.path.dirname(os.path.abspath(__file__))
    root = os.path.normpath(os.path.join(here, '..', '..'))
    print(build(root, os.path.join(root, 'build', 'sheets')))
