"""The mine's floors below the first (mine.py draws the first): their rock, their own ores, the way down and the rope.

- DEEP: the rock of a floor below, light to darkest (as mine.py BASES): colder and darker than the first floor's,
  slate and basalt; mine.py draws its tops and faces with these (tiles.png: top-*-deep, face-*-deep).
- deep_nuggets(): the lower floor's ores as they show in the top of a rock (16 x 10, as mine.py nuggets): anthracite
  in glossy black lumps, native silver in wires, fluorite in little cubes (purple and green), mithril in pale lumps
  with a cold shine.
- shaft(): the way down, once its rock is broken (the hidden gate in the first floor's top part): a hole framed in
  timber, a ladder leaning in it, its top over the far plank.
- rope(): the way back up from a floor below, in the middle of its start cavern: a rope hanging from the dark above,
  knotted, its end coiled on the floor by a stake.
Each drawn zoomed first (python3 tools/art/minedeep.py [sheet.png]).
"""
import os
import sys

from px import Img, blend, lcg
from world import STEEL_L, WOOD, WOOD_D, WOOD_DD, WOOD_L, ell, outline, poly, rect

# the rock of a floor below, light to darkest
DEEP = {
    'dirt': ('#a8845e', '#866444', '#5e4430', '#30221a'),
    'stone': ('#8f96ab', '#6c7389', '#4f556a', '#33384b'),
    'hard': ('#61697f', '#474d61', '#33384a', '#1d202c'),
    'wall': ('#3c3a4c', '#2d2b3b', '#211f2c', '#14131c'),
}
# the floor of a tunnel down there: grey grit, a little colder than the first floor's earth
DEEP_FLOOR = ('#3e3b40', '#4c484c', '#2e2b30', '#1f1d22')       # middle, light, dark, darkest
OUT = '#141018'

# light, middle, dark (fluorite's two colours: each cube one of them)
DEEP_ORES = {
    'anthracite': ('#c4cde6', '#3a3f54', '#101219'),
    'silver': ('#ffffff', '#d2d8e6', '#7c849a'),
    'fluorite': (('#f0c8ff', '#a65ce6', '#4a1e82'), ('#c8ffe4', '#3ccf94', '#14684a')),
    'mithril': ('#f2ffff', '#86e4ec', '#23788f'),
}


def _lump(im, pts, L, M, D):
    """Fills a lump, lit on its top left edges, dark on its bottom right ones (as mine.py nuggets)."""
    for x, y in pts:
        if 0 <= x < im.w and 0 <= y < im.h:
            im.put(x, y, M)
    for x, y in pts:
        if not (0 <= x < im.w and 0 <= y < im.h):
            continue
        if (x - 1, y) not in pts and (x, y - 1) not in pts:
            im.put(x, y, L)
        elif (x + 1, y) not in pts or (x, y + 1) not in pts:
            im.put(x, y, D)


def deep_nuggets(kind, seed):
    """A lower floor's ore in the top of a rock, 16 x 10."""
    im = Img(16, 10)
    rnd = lcg(seed)
    if kind == 'anthracite':                                # glossy black lumps, angular, a hard white glint on each
        L, M, D = DEEP_ORES[kind]
        for _ in range(3):
            cx, cy = 3 + next(rnd) * 10, 2.5 + next(rnd) * 5
            r = 1.8 + next(rnd) * .8
            pts = poly([(cx - r, cy + r * .7), (cx - r * .6, cy - r), (cx + r * .7, cy - r * .7), (cx + r, cy + r * .6)])
            _lump(im, pts, blend(M, L, .4), M, D)
            gx, gy = min(pts, key=lambda p: p[0] + p[1])
            for a, b in ((1, 1), (2, 1)):
                if 0 <= gx + a < 16 and 0 <= gy + b < 10 and (gx + a, gy + b) in pts:
                    im.put(gx + a, gy + b, L)
    elif kind == 'silver':                                  # native silver: thin wires, curling, lit along their tops
        L, M, D = DEEP_ORES[kind]
        for _ in range(3):
            x, y = 2 + next(rnd) * 12, 2 + next(rnd) * 6
            dx = 1 if next(rnd) < .5 else -1
            for k in range(6):
                px_, py_ = int(x), int(y)
                if 0 <= px_ < 16 and 0 <= py_ < 10:
                    im.put(px_, py_, L if k % 3 == 0 else M)
                    if 0 <= py_ + 1 < 10 and im.get(px_, py_ + 1)[3] == 0:
                        im.put(px_, py_ + 1, D)
                x += dx * (.6 + next(rnd) * .7)
                y += (next(rnd) - .55) * 1.6
    elif kind == 'fluorite':                                # little cubes, purple and green, lit on their top left
        for i in range(4):
            L, M, D = DEEP_ORES[kind][(i + seed) % 2]
            s = 2 + int(next(rnd) * 2)
            x0, y0 = 1 + int(next(rnd) * (14 - s)), 1 + int(next(rnd) * (8 - s))
            for y in range(y0, y0 + s + 1):
                for x in range(x0, x0 + s + 1):
                    im.put(x, y, L if (x == x0 or y == y0) and not (x == x0 + s or y == y0 + s) else D if x == x0 + s or y == y0 + s else M)
    elif kind == 'mithril':                                 # pale lumps with a cold shine, a white star on one
        L, M, D = DEEP_ORES[kind]
        for i in range(3):
            cx, cy = 3 + next(rnd) * 10, 2.5 + next(rnd) * 5
            r = 1.2 + next(rnd) * .8
            _lump(im, ell(cx, cy, r + .3, r), L, M, D)
        x, y = 4 + int(next(rnd) * 8), 2 + int(next(rnd) * 5)
        for a, b in ((0, 0), (1, 0), (-1, 0), (0, 1), (0, -1)):
            if 0 <= x + a < 16 and 0 <= y + b < 10 and im.get(x + a, y + b)[3]:
                im.put(x + a, y + b, '#ffffff' if (a, b) == (0, 0) else L)
    return outline(im, OUT)


def shaft():
    """The way down, 16 x 20 (the hole fills its cell, rows 4 to 19; the ladder's top stands up over the far plank)."""
    im = Img(16, 20)
    # the hole: the far wall seen inside it, lit at its lip, then the dark going down
    for y in range(7, 17):
        for x in range(3, 13):
            if y == 7:
                c = '#5c6174'
            elif y == 8:
                c = '#444858'
            elif y == 9:
                c = '#2b2e3b' if x % 3 else '#383c4a'
            elif y < 12:
                c = '#14121a' if (x + y) % 2 else '#1c1a24'
            else:
                c = '#07060a'
            im.put(x, y, c)
    # the ladder leaning on the far wall: two rails, rungs between them, darker the deeper they go
    def wood(y, c):
        k = max(0.0, min(1.0, (y - 8) / 7))
        return blend(c, '#07060a', k * .85)
    for y in range(0, 16):
        for x, c in ((5, WOOD_L), (10, WOOD)):
            im.put(x, y, wood(y, c))
        im.put(6, y, wood(y, WOOD_D)) if y < 4 else None
        im.put(11, y, wood(y, WOOD_DD)) if y < 4 else None
    for y in (1, 9, 12, 15):
        for x in range(6, 10):
            im.put(x, y, wood(y, WOOD_L if y < 5 else WOOD))
    # the timber collar round it: the far plank first (the ladder's top in front of it), then the sides and the near one
    for x, y in rect(0, 4, 15, 6):
        if x in (5, 10) or (x in (6, 11) and y < 6):
            continue
        im.put(x, y, WOOD_L if y == 4 else WOOD if y == 5 else WOOD_D)
    for x, y in rect(0, 7, 2, 16) | rect(13, 7, 15, 16):
        im.put(x, y, WOOD_L if x in (0, 13) else WOOD if x in (1, 14) else WOOD_D)
    for x, y in rect(0, 17, 15, 19):
        im.put(x, y, WOOD_L if y == 17 else WOOD if y == 18 else WOOD_DD)
    for x in (2, 13):                                         # the joints: a dark gap, a nail head
        im.put(x, 17, WOOD_DD)
    for x, y in ((1, 5), (14, 5), (1, 18), (14, 18)):
        im.put(x, y, STEEL_L)
    for x, y in ((2, 7), (12, 7)):
        im.put(x, y, WOOD_DD)
    return outline(im, OUT)


def rope():
    """The way back up, 20 x 56: a rope down from the dark above (the top of the picture), two knots on it, its end
    lying coiled on the floor. Its foot is the bottom row."""
    im = Img(20, 56)
    R, RL, RD = '#b08850', '#dcb878', '#6e5230'
    # the coil first (the rope comes down in front of its back): two loops lying flat, seen from above and the front
    for cx, cy, rx, ry in ((10, 50.5, 7.2, 3.4), (10, 50.2, 4.4, 2.0)):
        ring = ell(cx, cy, rx, ry) - ell(cx, cy, rx - 1.7, ry - 1.3)
        for x, y in ring:
            if 0 <= x < 20 and 0 <= y < 56:
                c = RL if y < cy - ry * .35 else RD if y > cy + ry * .4 else R
                im.put(x, y, RD if (x + y) % 3 == 0 and c == R else c)
    for y in range(0, 50):                                    # the rope: twisted, lit on its left, swaying a little
        x = 9 + (1 if 20 <= y < 36 else 0)
        twist = (y // 2) % 2
        im.put(x, y, RL if twist else R)
        im.put(x + 1, y, R if twist else RD)
    for ky in (22, 36):                                       # knots: something to hold, something to stand on
        x = 9 + (1 if 20 <= ky < 36 else 0)
        for dx, dy, c in ((-1, 0, R), (0, -1, RL), (1, -1, R), (2, 0, RD), (-1, 1, RD), (0, 1, R), (1, 1, R), (2, 1, RD), (0, 0, RL), (1, 0, R)):
            im.put(x + dx, ky + dy, c)
    return outline(im, OUT)


if __name__ == '__main__':
    from px import sheet
    pics = [deep_nuggets(k, 100 + v * 31 + len(k) * 7) for k in DEEP_ORES for v in range(2)] + [shaft(), rope()]
    path = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(__file__), '..', '..', 'build', 'sheets', 'minedeep.png')
    os.makedirs(os.path.dirname(path), exist_ok=True)
    sheet(pics, 5, labels=[f'{k}-{v}' for k in DEEP_ORES for v in range(2)] + ['shaft', 'rope'], cell=(24, 60), bg='#2a2633').save(path, 8)
    print('wrote', path)
