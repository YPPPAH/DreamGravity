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

# The floors further down (the second's is DEEP above), each a little bigger than the one above it and in its own rock:
# `size` its cells [columns, rows]; `rock` light to darkest as DEEP; `floor` its tunnels' grit (middle, light, dark,
# darkest, as DEEP_FLOOR); `lit` the light side of the stones in that grit; `speck` the flecks in its stone and hard rock
# (`specks`: how many in each top). Third: blue (cobalt-blue stone, cold glints). Fourth: rust red (iron-red stone,
# warm grit). Fifth: violet (amethyst-tinted stone, pale lilac glints). Sixth: black basalt and ash, glints of ember in it.
# (The owner's ask, 2026-12-26: a floor every 10 Mining levels, "a bit bigger than the actual ones"; colours and numbers mine.)
FLOORS = {
    3: {'size': (150, 146),
        'rock': {'dirt': ('#8e8ca4', '#6c6a84', '#4c4a62', '#272536'),
                 'stone': ('#82a0d4', '#5d78b2', '#41588c', '#28365c'),
                 'hard': ('#5269a6', '#3a4f84', '#283962', '#16203c'),
                 'wall': ('#2f3759', '#232a45', '#191e33', '#0e1120')},
        'floor': ('#333a4e', '#414a60', '#252a3a', '#181b27'), 'lit': '#6c7a98', 'speck': '#cfe6ff', 'specks': (14, 60)},
    4: {'size': (160, 156),
        'rock': {'dirt': ('#b27a5a', '#8e583e', '#653a28', '#341c13'),
                 'stone': ('#bc7e66', '#985a48', '#713f33', '#46241e'),
                 'hard': ('#8e4c3c', '#6c3529', '#4d251d', '#2c1410'),
                 'wall': ('#4b2b29', '#39201f', '#291717', '#190d0d')},
        'floor': ('#46342f', '#56403a', '#342621', '#231815'), 'lit': '#8c6c5e', 'speck': '#ffd4a6', 'specks': (12, 56)},
    5: {'size': (170, 166),
        'rock': {'dirt': ('#9a7ca2', '#7a5c84', '#573f60', '#2d1f33'),
                 'stone': ('#a48cce', '#8169ac', '#5e4a86', '#3b2d58'),
                 'hard': ('#6c4f9e', '#523b7d', '#3b2b5c', '#231837'),
                 'wall': ('#3b2d51', '#2d233f', '#21192f', '#130e1c')},
        'floor': ('#3c3248', '#4a3e58', '#2c2436', '#1e1826'), 'lit': '#806c98', 'speck': '#f4d8ff', 'specks': (16, 64)},
    6: {'size': (180, 176),
        'rock': {'dirt': ('#6c5c54', '#4f433d', '#37302a', '#1c1814'),
                 'stone': ('#5d595b', '#444042', '#2f2c2e', '#1a1819'),
                 'hard': ('#403c3e', '#2d2a2c', '#1f1c1e', '#100f10'),
                 'wall': ('#272325', '#1c191a', '#141213', '#0a0909')},
        'floor': ('#2a2626', '#373131', '#1e1a1a', '#141111'), 'lit': '#8a5a44', 'speck': '#ff8a3a', 'specks': (26, 84)},
}

# light, middle, dark (fluorite's two colours: each cube one of them)
DEEP_ORES = {
    'anthracite': ('#c4cde6', '#3a3f54', '#101219'),
    'silver': ('#ffffff', '#d2d8e6', '#7c849a'),
    'fluorite': (('#f0c8ff', '#a65ce6', '#4a1e82'), ('#c8ffe4', '#3ccf94', '#14684a')),
    'mithril': ('#f2ffff', '#86e4ec', '#23788f'),
}
# Each floor further down's own ore and rare gem (deepfinds.py draws their cards), as they show in a rock's top: light,
# middle, dark, and a fourth colour of their own (cobalt's pink bloom, moonstone's blue sheen, sunstone's glitter...).
# mine.py puts them on the sheet after everything else (so no piece moves).
FURTHER_ORES = {
    'cobalt': ('#a8c6ff', '#3366e6', '#142e80', '#ff8ac8'),
    'moonstone': ('#f4f8ff', '#c2cee4', '#7684aa', '#7ec4ff'),
    'platinum': ('#ffffff', '#c6c1b8', '#6c6862', '#e8e4dc'),
    'adamantite': ('#ffa0aa', '#d01c3c', '#560614', '#ffe0e4'),
    'orichalcum': ('#ffe4cc', '#f0926a', '#8a3424', '#fff4e4'),
    'sunstone': ('#ffe2a8', '#ff8a2a', '#9a3a0a', '#fff6d0'),
    'starmetal': ('#9aaaf0', '#2e3a6c', '#10142c', '#ffffff'),
    'void': ('#d89aff', '#3a1660', '#0c0414', '#f4d0ff'),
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
    elif kind in FURTHER_ORES:
        _further(im, kind, rnd)
    return outline(im, OUT)


def _octa(im, cx, cy, a, b, L, M, D, top=None):
    """A little faceted crystal seen from the front (an octahedron): its upper left facet lit, its lower right dark."""
    for y in range(int(cy - b) - 1, int(cy + b) + 2):
        for x in range(int(cx - a) - 1, int(cx + a) + 2):
            u, v = (x + .5 - cx) / a, (y + .5 - cy) / b
            if abs(u) + abs(v) <= 1 and 0 <= x < im.w and 0 <= y < im.h:
                im.put(x, y, (top or L) if u <= 0 and v <= 0 else M if u > 0 and v <= 0 or u <= 0 and v > 0 else D)


def _shard(im, x0, y0, h, lean, L, M, D):
    """A little pointed crystal standing in the rock: `h` tall, leaning `lean` a row, its left face lit."""
    for k in range(h):
        y = y0 - k
        cx = x0 + lean * k
        for dx in ((-1, 0, 1) if k < h * .6 else (-1, 0) if k < h - 1 else (0,)):
            x = int(round(cx + dx))
            if 0 <= x < im.w and 0 <= y < im.h:
                im.put(x, y, L if dx < 0 or k == h - 1 else M if dx == 0 else D)


def _further(im, kind, rnd):
    """A floor further down's own find in a rock's top (FURTHER_ORES)."""
    L, M, D, X = FURTHER_ORES[kind]
    if kind == 'cobalt':                                    # blue metal crystals, a speck of pink bloom by them
        for _ in range(3):
            cx, cy = 3 + next(rnd) * 10, 3 + next(rnd) * 4
            _octa(im, cx, cy, 1.9 + next(rnd) * .6, 2.3 + next(rnd) * .6, L, M, D, top=blend(L, '#ffffff', .4))
        for _ in range(2):
            x, y = 1 + int(next(rnd) * 14), 6 + int(next(rnd) * 3)
            if im.get(x, y)[3] == 0:
                im.put(x, y, X)
    elif kind == 'moonstone':                               # milky pebbles, a blue sheen on each
        for i in range(2 + int(next(rnd) * 2)):
            cx, cy = 3.5 + next(rnd) * 9, 3 + next(rnd) * 4
            r = 1.6 + next(rnd) * .8
            pts = ell(cx, cy, r + .4, r)
            _lump(im, pts, L, M, D)
            sx, sy = min(pts, key=lambda p: p[0] + p[1])
            for a, b in ((1, 1), (2, 1), (1, 2)):
                if (sx + a, sy + b) in pts:
                    im.put(sx + a, sy + b, X)
    elif kind == 'platinum':                                # chunky grey-white nuggets, a hard white shine on each
        for _ in range(3):
            cx, cy = 3 + next(rnd) * 10, 2.5 + next(rnd) * 5
            r = 1.4 + next(rnd) * .9
            pts = ell(cx, cy, r + .5, r)
            _lump(im, pts, X, M, D)
            gx, gy = min(pts, key=lambda p: p[0] + p[1])
            if (gx + 1, gy + 1) in pts:
                im.put(gx + 1, gy + 1, L)
    elif kind in ('adamantite', 'void', 'sunstone'):        # little crystals standing in the rock (sunstone's blunt, glittering)
        n = 3 if kind != 'sunstone' else 2
        for i in range(n):
            x0 = (3, 8, 12.5)[i] if n == 3 else (4.5, 10.5)[i]
            x0 += next(rnd) * 1.2 - .6
            h = (5 + int(next(rnd) * 4)) if kind != 'sunstone' else 4 + int(next(rnd) * 2)
            _shard(im, x0, 8, h, (next(rnd) - .5) * .4 + (i - (n - 1) / 2) * .25, L, M, D)
            if kind == 'sunstone':                          # (sunstone's blunt and broad: a second column beside)
                _shard(im, x0 + 2, 8, h - 1, 0, M, M, D)
        if kind == 'void':                                  # its edge alight, the rest black
            pts = {(x, y) for y in range(im.h) for x in range(im.w) if im.get(x, y)[3]}
            for x, y in pts:
                im.put(x, y, L if (x - 1, y) not in pts or (x, y - 1) not in pts else D)
            x, y = min(pts, key=lambda p: p[1])
            im.put(x, y, X)
        elif kind == 'sunstone':                            # its glitter
            for x, y in [(x, y) for y in range(im.h) for x in range(im.w) if im.get(x, y)[3]]:
                if (x * 7 + y * 5) % 5 == 0:
                    im.put(x, y, X)
        else:
            pts = [(x, y) for y in range(im.h) for x in range(im.w) if im.get(x, y)[3]]
            x, y = min(pts, key=lambda p: p[1] * 2 + p[0])
            im.put(x, y, X)
    elif kind == 'orichalcum':                              # rose-gold lumps, bright, a shine on each
        for _ in range(3):
            cx, cy = 3 + next(rnd) * 10, 2.5 + next(rnd) * 5
            r = 1.3 + next(rnd) * .8
            pts = ell(cx, cy, r + .3, r)
            _lump(im, pts, L, M, D)
            gx, gy = min(pts, key=lambda p: p[0] + p[1])
            if (gx + 1, gy) in pts:
                im.put(gx + 1, gy, X)
    elif kind == 'starmetal':                               # dark metal lumps, stars caught in them
        for _ in range(3):
            cx, cy = 3 + next(rnd) * 10, 2.5 + next(rnd) * 5
            r = 1.6 + next(rnd) * .8
            pts = ell(cx, cy, r + .4, r)
            _lump(im, pts, L, M, D)
            sx, sy = sorted(pts)[len(pts) // 2]
            im.put(sx, sy, X)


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
