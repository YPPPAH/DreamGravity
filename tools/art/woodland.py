"""The wood round a map: grass, then trees to walk among, then the thick of it, out to the picture's edge.

A map that sits in the middle of a wider picture (the Lake: lake.py) asks this for its wood. The outpost (world.py)
and the Plaza (plaza.py) have their own, made the same way first; this is the same, for any map.

  depth_fn(box)                  how far a point is into the wood, past the grass's wandering edge (0 or less: grass)
  plant(...)                     where its trees, bushes, stumps and stones stand: [(name, (x, y) its foot)]
  floor(g, depth, kept, snow)    paints the grass and the wood's floor where the map's own picture is not kept
  dress(g, free, snow)           small things on the grass: flowers, tufts, toadstools, pebbles; dry grass, twigs
  feet(trees)                    where nobody can stand: the foot of every tree, bush and stone
  shade(g, trees, depth)         their shadows on the ground
"""
import math

from px import blend, col, lcg
from world import GRASS, OPEN_MIX, WOOD_MIX, cast, lawn, noise, rect, wood_pic

SMALL = ('bush', 'stump', 'log')


def depth_fn(box, seed=5):
    x0, y0, x1, y1, r = box

    def depth(x, y):
        dx = max(x0 + r - x, 0, x - (x1 - r))
        dy = max(y0 + r - y, 0, y - (y1 - r))
        return math.hypot(dx, dy) - r + (noise(x, y, 41, seed) - .5) * 22
    return depth


def trunk(name, h):
    """How high a tree's trunk shows (0 for what has none): no other tree's leaves may come down onto it."""
    return 0 if name.startswith(SMALL) or name == 'rock' else max(8, int(h * .32))


def plant(w, h, depth, off, spots, stood=(), seed=919, close=None):
    """The wood's trees and things: none where `off(x, y, name, picture)` says, nobody at a spot in `spots` hidden
    behind one, no trunk in another's leaves, no two feet closer than a stride. `stood`: what stands there already,
    (x, y of its foot, width, height, trunk)."""
    rnd = lcg(seed)

    def pick(weights):
        r, acc = next(rnd) * sum(wt for _, wt in weights), 0
        for name, wt in weights:
            acc += wt
            if r < acc:
                return name
        return weights[-1][0]

    stood = list(stood)

    def fits(x, y, w_, h_, t):
        for sx, sy in spots:
            if abs(sx - x) < w_ / 2 + 4 and y - h_ < sy - 6 < y:
                return False
        for ox, oy, ow, oh, ot in stood:
            dx = abs(x - ox)
            if math.hypot(dx, (y - oy) * 1.4) < 10:
                return False
            if dx >= (w_ + ow) / 2 * .8:
                continue
            (fy, ft), (bw, bh, by) = ((y, t), (ow, oh, oy)) if y >= oy else ((oy, ot), (w_, h_, y))
            if ft and dx < bw * .45 and fy - ft < by - bh * .22:
                return False
        return True

    out = []
    for gy in range(2, h + 30, 11):
        for gx in range(-4 + (gy // 11 % 2) * 7, w + 8, 15):
            x, y = gx + int(next(rnd) * 11) - 5, gy + int(next(rnd) * 7) - 3
            if not (0 <= x < w and 0 <= y < h):
                continue
            d, clump = depth(x, y), noise(x, y, 46, 7)
            if close and close(x, y):
                d = max(d, 1)
            if d <= 0:
                if next(rnd) > .06 + .16 * clump:                           # the grass: a few things, to walk among
                    continue
                name = pick(OPEN_MIX)
            elif d <= 15:
                if next(rnd) < .04:                                        # where it gets too thick to go on: a close row
                    continue
                name = pick(WOOD_MIX)
            else:
                if next(rnd) > .15 + .5 * clump ** 1.5:                     # behind: close in clumps, the floor between
                    continue
                name = pick(WOOD_MIX)
            im = wood_pic(name, False)
            if off(x, y, name, im):
                continue
            t = trunk(name, im.h)
            if not fits(x, y, im.w, im.h, t):
                continue
            stood.append((x, y, im.w, im.h, t))
            out.append((name, (x, y)))
    return out


def floor(g, depth, kept, snow, seed=23):
    """The grass (darker towards the wood) and the wood's floor (moss, or snow in the trees' shade), wherever
    `kept(x, y)` is false. Returns the grass's points."""
    grass = set()
    for y in range(g.h):
        for x in range(g.w):
            if kept(x, y):
                continue
            d = depth(x, y)
            hsh = ((x * 73856093) ^ (y * 19349663)) & 1023
            if d <= 4:
                grass.add((x, y))
            elif snow:
                g.p[y][x] = blend(col('#c9d3e2' if hsh < 150 else '#f2f6fb' if hsh > 1000 else '#dde5ef'), col('#8fa0b8'), min(.45, (d - 4) / 40))
            else:
                g.p[y][x] = blend(blend(col(GRASS), col('#123a2a'), .32), col('#244a2c' if hsh < 170 else '#3c7040' if hsh > 985 else '#2f5e36'), min(1, (d - 4) / 14))
    if snow:
        import plaza                                                       # (its snow: deep, nearly one colour)
        plaza.snowfield(g, grass, seed)
    else:
        lawn(g, grass, seed)
    for x, y in grass:                                                     # (darker towards the wood)
        d = depth(x, y)
        if d > -16:
            g.p[y][x] = blend(g.p[y][x], col('#2c4a52' if snow else '#123a2a'), min(.3, max(0, (d + 16) / 20 * .3)))
    return grass


def dress(g, free, snow, seed=4243):
    """Small things on the grass, in clusters: flowers, tufts, toadstools, pebbles, leaves; in winter dry grass, twigs."""
    rnd = lcg(seed)
    flowers = (('#fff4d6', '#ffd24a'), ('#ff9ac0', '#fff4d6'), ('#cfe6ff', '#fff4d6'), ('#ffd24a', '#e8913a'), ('#c89bff', '#fff4d6'))
    for _ in range(int(len(free) / 90) + 1):
        cx, cy = next(rnd) * g.w, next(rnd) * g.h
        if (int(cx), int(cy)) not in free or next(rnd) > .25 + .75 * noise(cx, cy, 30, 12):
            continue
        kind = next(rnd)
        for _ in range(4 + int(next(rnd) * 8)):
            x, y = int(cx + next(rnd) * 14 - 7), int(cy + next(rnd) * 8 - 4)
            if (x, y) not in free or (x, y - 2) not in free:
                continue
            if snow:
                if kind < .55:
                    g.put(x, y, '#9c7d48'); g.put(x, y - 1, '#c8a86a')
                elif kind < .8:
                    g.put(x, y, '#5a3820'); g.put(x + 1, y, '#5a3820')
                else:
                    g.put(x, y, '#7d8597'); g.put(x, y - 1, '#ffffff')
            elif kind < .4:
                a, b = flowers[int(cx) % len(flowers)]
                g.put(x, y + 1, '#2c6b38'); g.put(x, y, a if next(rnd) < .7 else b)
            elif kind < .62:
                for dx, dy in ((0, 0), (0, -1), (-1, -1), (1, -1), (0, -2)):
                    g.put(x + dx, y + dy, '#2c6b38' if dy > -2 else '#3f8f42')
            elif kind < .72:
                g.put(x, y, '#fff1c8')
                for dx in (-1, 0, 1):
                    g.put(x + dx, y - 1, '#d8402c')
                g.put(x - 1, y - 1, '#ffffff')
            elif kind < .86:
                g.put(x, y, '#9aa3b5'); g.put(x + 1, y, '#6b7385'); g.put(x, y - 1, '#c3cad8')
            else:
                g.put(x, y, ('#d89a3c', '#b8622c', '#e8c25a')[int(next(rnd) * 3)])


def feet(trees):
    solid = set()
    for name, (x, y) in trees:
        half = 6 if 'oak' in name or name.startswith('bush') else 2 if name == 'rock' else 5 if name.startswith('stump') else 4
        if name.startswith('log'):
            half = wood_pic(name, False).w // 2 - 2
        solid |= rect(x - half, y - 3, x + half, y + 1)
    return solid


def shade(g, trees, depth):
    for name, (x, y) in trees:
        if depth(x, y) < 8:
            r = wood_pic(name, False).w * .38
            cast(g, x + 2, y, r, r * .32, .25)
