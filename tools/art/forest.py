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

W, H = 1264, 1136
MID = (632, 540)                        # the middle of the boss's clearing
RX, RY = 584, 500                       # the wood's floor: an egg this wide and high round the middle
VIEW = (124, 200)                       # what a screen shows of it at least: the Plaza's scale
SPAWN = (632, 968)
RINGS = (14, 10, 6)                     # spots in each ring, from the edge in (T.forest.rings in js/data/tuning.js)
RING_AT = (.82, .53, .27)               # how far out each ring's spots stand, 1 being the floor's edge
INNER, MIDDLE = .38, .68                # where the rings meet, as far out
CLEAR = .17                             # the boss's clearing
STONES = 9                              # standing stones round it
CAMP = (528, 926)                       # the tent's top left
FIRE = (690, 936)                       # the campfire's top left
CHEST = (494, 934)                      # the chest's top left: beside the tent, the same chest as the outpost's
GATE = ((592, 905), (676, 902))         # two of the outer ring's spots stand by the way in, in sight of whoever arrives
PATH_W = 7                              # half a path's width
BUSHES, ROCKS = 60, 51                  # bushes and stones beside the paths, to be shaken (js/game/forage.js)
KINDS = 4                               # pictures of each


def reach(x, y):
    """How far out a point is: 1 on the floor's edge, which wobbles a little."""
    dx, dy = (x - MID[0]) / RX, (y - MID[1]) / RY
    a = math.atan2(dy, dx)
    return math.hypot(dx, dy) / (1 + .035 * math.sin(3 * a + .7) + .025 * math.sin(7 * a + 2.1))


def at(d, a):
    """The point that far out, at that angle (0: right, pi/2: down)."""
    return (MID[0] + math.cos(a) * d * RX, MID[1] + math.sin(a) * d * RY)


def spots():
    """Where the wild creatures stand: the outer ring first, each ring round from the left."""
    out = []
    for ring, (n, d) in enumerate(zip(RINGS, RING_AT)):
        gap = 1.1 if ring == 0 else 0       # the outer ring leaves the way in to the two by the gate
        if ring == 0:
            out.append(GATE[0])
            n -= 2
        for i in range(n):
            a = math.pi / 2 + gap / 2 + (2 * math.pi - gap) * (i + .5) / n + ring * .31
            x, y = at(d * (1 + .05 * math.sin(i * 2.3 + ring)), a)
            out.append((int(round(x / CELL)) * CELL + 2, int(round(y / CELL)) * CELL + 3))
        if ring == 0:
            out.append(GATE[1])
    return out


def stones():
    return [(int(at(CLEAR * .86, a)[0]), int(at(CLEAR * .86, a)[1])) for a in (math.pi * 2 * (i + .5) / STONES - math.pi / 2 for i in range(STONES))]


# ------------------------------------------------------------------ the paths
def ways():
    """The paths, as lines of points: the way in up to the stones, and a round in each ring."""
    lines = [[(SPAWN[0], H - 60), (SPAWN[0] - 6, 900), (SPAWN[0] + 8, 780), (SPAWN[0] - 4, 680), (MID[0], MID[1] + CLEAR * RY)]]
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
    # the floor's edge sinks into the trees round it
    for y in range(H):
        for x in range(W):
            i = y * W + x
            if floor[i] and not all(floor[j] for j in (i - 6, i + 6, i - 6 * W, i + 6 * W) if 0 <= j < W * H):
                g.p[y][x] = blend(g.p[y][x], col('#123a2a'), .3)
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
    ('map', 'Campfire', 'campfire', FIRE, (FIRE[0] + 8, FIRE[1] + 26), 'up'),
    ('chest', 'Chest', 'chest', CHEST, (CHEST[0] + 14, CHEST[1] + 35), 'up'),
)
STRIPS = {'campfire': (4, 140)}


def layout(paths, floor):
    """Trees, stones and their feet: (props, solid cells as a set of (cx, cy))."""
    rnd = lcg(4242)
    sp = spots()
    kept = [(s[0], s[1]) for s in sp] + [p[4] for p in PLACES] + [SPAWN]
    props = []
    solid = set()

    def block(x0, y0, x1, y1):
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
            if d < CLEAR + .1 or d > .97:
                continue
            if any(paths[(y + dy) * W + x + dx] for dx in (-12, 0, 12) for dy in (-6, 0, 8) if 0 <= y + dy < H and 0 <= x + dx < W):
                continue
            if next(rnd) > (.62 if d > INNER else .5) or not clear_of(x, y):
                continue
            trees.append((x, y, int(next(rnd) * TREE_KINDS)))
    pictures = {f'tree-{k}': tree(k) for k in range(TREE_KINDS)}
    for x, y, k in trees:
        im = pictures[f'tree-{k}']
        props.append({'sprite': f'tree-{k}', 'img': im, 'at': (x - im.w // 2, y - im.h + 1), 'size': (im.w, im.h), 'base': y})
        block(x - 4, y - 3, x + 4, y + 1)
    # bushes and stones beside the paths, where a walker passes them: off the path, near it, apart from
    # each other and from the trees. Every tree, bush and stone here can be shaken ('shake').
    feet = [(x, y) for x, y, _ in trees]
    near = []
    for y in range(60, H - 40, 6):
        for x in range(20, W - 20, 6):
            if not floor[y * W + x] or reach(x, y) > .93 or reach(x, y) < CLEAR + .08 or paths[y * W + x]:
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
            small.append((x, y, 'bush' if len(small) % 9 < 5 and sum(1 for s in small if s[2] == 'bush') < BUSHES else 'rock'))
    small = [(x, y, k if k == 'bush' or sum(1 for s in small if s[2] == 'rock') <= ROCKS else 'bush') for x, y, k in small]
    for i, (x, y, kind) in enumerate(small):
        k = i % KINDS
        im = bush(k + 1) if kind == 'bush' else rock(k + 1)
        props.append({'sprite': f'{kind}-{k}', 'img': im, 'at': (x - im.w // 2, y - im.h + 1), 'size': (im.w, im.h), 'base': y, 'shake': kind})
        block(x - im.w // 2 + 2, y - 3, x + im.w // 2 - 2, y + 1)
    for p in props:
        if p['sprite'].startswith('tree-'):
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
        for x, y in (lamps.along(line, 200, PATH_W + 9) if k else [(614, 1004), (650, 1004), (648, 924)] + lamps.along(line, 150, PATH_W + 9, phase=.4)):   # (a pair at the way in)
            # (by the way in, the camp's own ground is no bar: only the creatures' spots and the places' are kept)
            room = clear_of(x, y) if k else all(math.hypot(x - sx, y - sy) >= 30 for sx, sy in kept)
            if not (20 <= x < W - 20 and 40 <= y < H - 30) or not floor[y * W + x] or not room:
                continue
            if any(paths[(y + dy) * W + x + dx] for dx in (-5, 0, 5) for dy in (-4, 0, 3)):
                continue
            if any(abs(x - fx) < 16 and abs(y - fy) < 12 for fx, fy in taken) or any(math.hypot(x - lx, y - ly) < (120 if k else 30) for lx, ly in lit):
                continue
            lit.append((x, y))
            props.append({'sprite': 'lantern', 'img': post, 'at': (x - lamps.FOOT[0], y - lamps.FOOT[1]), 'size': (post.w, post.h), 'base': y + 1})
            block(x - 2, y - 2, x + 2, y + 1)
    camp_fire = campfire()
    props_extra = {'campfire': camp_fire}
    return props, solid, pictures, props_extra


def walk_rows(floor, solid):
    rows = []
    tent_box = (CAMP[0] + 2, CAMP[1] + 18, CAMP[0] + 38, CAMP[1] + 30)
    fire_box = (FIRE[0] + 1, FIRE[1] + 10, FIRE[0] + 15, FIRE[1] + 18)
    chest_box = (CHEST[0] + 1, CHEST[1] + 17, CHEST[0] + 26, CHEST[1] + 25)
    for cy in range(H // CELL):
        row = []
        for cx in range(W // CELL):
            x0, y0 = cx * CELL, cy * CELL
            ok = (cx, cy) not in solid and all(floor[(y0 + dy) * W + x0 + dx] and reach(x0 + dx, y0 + dy) < .95 for dx in (-2, CELL + 1) for dy in (0, CELL - 1) if 0 <= x0 + dx < W)
            for bx0, by0, bx1, by1 in (tent_box, fire_box, chest_box):
                if bx0 - 2 <= x0 + CELL and x0 - 2 <= bx1 and by0 <= y0 + CELL - 1 and y0 <= by1:
                    ok = False
            row.append('1' if ok else '0')
        rows.append(''.join(row))
    return rows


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
            if x in (0, W - 1) or y in (0, H - 1) or g.p[y][x] == tile.p[y % 32][x % 32]:
                wground.p[y][x] = wtile.p[y % 32][x % 32]
            elif tuple(g.p[y][x]) in flowers:
                wground.p[y][x] = col(winter.SNOW)
    wprops = []
    for p in props:
        q = dict(p, sprite=f"{p['sprite']}-winter")
        if p['sprite'].startswith('tree-'):
            q['img'] = tree(int(p['sprite'][5:]), True)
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
    return wground, front_firs(True), wtile, wplaces, wprops


HEADER = """\
// The Forest: a wide wood the player walks through, where wild creatures stand (js/game/forest.js). It is
// read like the outpost and the Plaza (js/data/outpost.js and js/data/plaza.js say what each part means),
// with these things more:
//
//   spots     where the wild creatures stand, [x, y] where their feet are; spot 0 first, as the rules
//             count them (the outer ring first)
//   den       where the boss stands, [x, y], in the middle of the old stones
//   seasons   the wood in a season of its own (winter, by the date: js/game/season.js), read like the
//             outpost's: its ground, top layer, tile, places and props
//
// Written by tools/art/build.py (tools/art/forest.py), which also draws the pictures: change it there.
"""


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
            if reach(x, y) <= 1:
                floor[y * W + x] = 1
    paths = path_mask()
    g, tile = ground(paths, floor)
    props, solid, pictures, extra = layout(paths, floor)
    front = front_firs(False)
    for p in props:                                                            # each tree's shadow on the ground
        x, y = p['at'][0] + p['size'][0] // 2, p['base']
        r = p['size'][0] * .4
        for yy in range(int(y - 2), int(y + 3)):
            for xx in range(int(x - r + 2), int(x + r + 2)):
                if 0 <= xx < W and 0 <= yy < H and ((xx - x - 2) / r) ** 2 + ((yy - y) / 2.6) ** 2 <= 1 and floor[yy * W + xx]:
                    g.p[yy][xx] = blend(g.p[yy][xx], col('#141a2c'), .28)
    if not g.opaque():
        sys.exit('forest: the ground must be a full picture with no holes')
    for x, y in [(x, y) for x in range(W) for y in (0, H - 1)] + [(x, y) for y in range(H) for x in (0, W - 1)]:
        if g.p[y][x] != tile.p[y % 32][x % 32]:
            sys.exit(f'forest: something reaches the edge of the world at ({x}, {y})')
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
    rows = walk_rows(floor, solid)
    sp = spots()
    reached = check_layout(rows, places, sp, front)

    wanted = {'ground.png': g, 'front.png': front, 'tile.png': tile}
    for name, im in pictures.items():
        wanted[f'{name}.png'] = im
    for p in props:
        wanted[f'{p["sprite"]}.png'] = p['img']
    for p in places.values():
        wanted[f'{p["sprite"]}.png'] = p['img']
        if 'open' in p:
            wanted[f'{p["open"]}.png'] = p['open_img']
    wground, wfront, wtile, wplaces, wprops = winter_scene(g, tile, props, places)
    wanted.update({'ground-winter.png': wground, 'front-winter.png': wfront, 'tile-winter.png': wtile})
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
             f'    "spots": {_flat([list(s) for s in sp])}',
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
    marker = Img(5, 5, '#ff3355')
    for x, y in sp:
        todo.append((y, 2, marker, (x - 2, y - 4), 1))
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
    return f'forest {W}x{H}: {len(props)} trees and stones ({kinds}), {len(sp)} spots, {reached} open squares'


if __name__ == '__main__':
    here = os.path.dirname(os.path.abspath(__file__))
    root = os.path.normpath(os.path.join(here, '..', '..'))
    print(build(root, os.path.join(root, 'build', 'sheets')))
