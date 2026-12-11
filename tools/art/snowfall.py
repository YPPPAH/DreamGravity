"""The snow falling over the world in winter (css/forest.css .snowfall): three see-through tiles, far, middle
and near, each with flakes strewn at random (never two too close, across the tile's edges too), so that the
three, of sizes that do not divide each other, falling at their own speeds, never line up as a grid.

    python3 tools/art/snowfall.py      (writes assets/world/snowfall-1.png, -2, -3)
"""
import math
import os
import random

from px import Img

# far to near: the tile's size (css pixels), how many flakes, their looks (drawn at random), the seed
LAYERS = (
    ((223, 241), 26, ('dot', 'dot', 'small'), 11),
    ((283, 307), 18, ('small', 'small', 'cross'), 23),
    ((353, 379), 11, ('cross', 'big'), 37),
)
WHITE, BLUE = (255, 255, 255), (232, 242, 255)
# each look: pixels (dx, dy, alpha 0..255)
LOOKS = {
    'dot': [(0, 0, 200)],
    'small': [(0, 0, 235), (1, 0, 235), (0, 1, 235), (1, 1, 235)],
    'cross': [(1, 0, 190), (0, 1, 190), (1, 1, 255), (2, 1, 190), (1, 2, 190)],
    'big': [(1, 0, 230), (2, 0, 230), (0, 1, 230), (1, 1, 255), (2, 1, 255), (3, 1, 230),
            (0, 2, 230), (1, 2, 255), (2, 2, 255), (3, 2, 230), (1, 3, 230), (2, 3, 230)],
}


def strew(w, h, n, rnd):
    """`n` points in a w x h tile, at random, each at least so far from the others (measured round the edges)."""
    gap = math.sqrt(w * h / n) * .55
    out = []
    for _ in range(n * 400):
        if len(out) == n:
            break
        x, y = rnd.randrange(w), rnd.randrange(h)
        if all(math.hypot(min(abs(x - a), w - abs(x - a)), min(abs(y - b), h - abs(y - b))) >= gap for a, b in out):
            out.append((x, y))
    return out


def tile(size, n, looks, seed):
    w, h = size
    rnd = random.Random(seed)
    im = Img(w, h)
    for x, y in strew(w, h, n, rnd):
        look = LOOKS[rnd.choice(looks)]
        c = BLUE if rnd.random() < .3 else WHITE
        for dx, dy, a in look:
            im.p[(y + dy) % h][(x + dx) % w] = (*c, a)          # (wrapped: a flake on an edge goes on over it)
    return im


def build(root):
    out = os.path.join(root, 'assets', 'world')
    for i, (size, n, looks, seed) in enumerate(LAYERS, 1):
        tile(size, n, looks, seed).save(os.path.join(out, f'snowfall-{i}.png'))
    return f'snowfall: {len(LAYERS)} tiles'


if __name__ == '__main__':
    print(build(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))))
