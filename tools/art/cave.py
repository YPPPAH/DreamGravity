"""The inside of the Cave: a room of the Outpost the player walks around in, read like the Library.

One cave seen from above and a little from the front: a back wall of rock with a dark tunnel going
deeper and a torch either side, a floor of packed earth, and the way out in the wall nearest to us. In
the middle is the arena, a ring of sand: the monsters of the player's next stage wait at its back, and
fights are played on it (js/ui/cave.js). At the side the Daily Hunt's rune circle glows; at the other
side stands the stone tablet with the Cave's menu.

build() draws the pictures into assets/cave/, writes js/data/cave.js and a picture of the whole room
into build/sheets/.
"""
import json
import math
import os
import sys

from px import Img, blend, lcg
from world import (CELL, GOLD_L, ROCK, ROCK_D, ROCK_DD, ROCK_L, STONE, STONE_D, STONE_L, cast, crop, dither, edge, ell, fit,
                   hero_sheet, outline, over, paint, poly, rect, shade, shadow, strip, torch)

W, H = 208, 288
ROOM = (40, 28, 167, 259)              # the walls' outer edge: x0, y0, x1, y1
WALL = 6                               # how thick a wall's top is
BACK_TOP, BACK_FOOT = 32, 70           # the back wall, seen from the front
CORE = (ROOM[0], ROOM[1], ROOM[2] + 1, ROOM[3] + 1)
FLOOR = (52, 80, 158, 251)             # the character's feet stay inside this box
DOOR = (93, 114)                       # the gap in the wall nearest to us
SPAWN = (104, 238)                     # just inside the way out
DARK = '#0c0a14'                       # what is outside the cave

# The arena: the middle of its ring, and how far the ring reaches each way (an oval, as the floor is
# seen a little from the front). While a fight is on the player keeps inside it (js/ui/world.js fence).
ARENA = (104, 134)
RING = (56, 46)
SAND = (50, 39)                        # the sand drawn on the floor, a little inside the ring
FOES = ((72, 102), (104, 98), (136, 102))      # where the three monsters stand (their feet), left to right
MINE = ((72, 150), (104, 154), (136, 150))     # where the player's three creatures stand in a fight
HERO = (104, 176)                      # where the player stands to fight, behind the squad
HUNT_AT = (137, 207)                   # the middle of the Daily Hunt's rune circle
HUNTERS = ((125, 210), (137, 204), (149, 210))  # where today's hunt waits

#          id          name           sprite     canvas at    stands at   faces
PLACES = (
    ('cave', 'Stages', 'tablet', (51, 180), (62, 214), 'up'),        # (the Cave's menu: its id is the Outpost cave's, js/ui/places.js)
    ('hunt', 'Daily Hunt', 'runes', (121, 199), (128, 228), 'up'),
    ('door', 'Way out', 'door', (92, 241), (104, 248), 'down'),
)
TO = {'door': 'outpost'}               # a place that leads to another place to walk around in
UNDER = {'door', 'hunt'}               # places that lie on the floor: walkers are drawn over them
STRIPS = {'runes': (3, 380), 'torch': (3, 150), 'crystals': (2, 700)}
TORCHES = ((62, 46), (139, 46))
CRYSTALS = ((146, 74), (48, 214))
BOULDERS = ((48, 80), (151, 230))

# What may not be stepped on, as boxes on the floor: the foot of each place (a prop's foot is worked
# out by walk_rows from its picture).
FEET = {'tablet': (52, 196, 66, 201)}
PROP_FOOT = 5

EARTH, EARTH_L, EARTH_D, EARTH_DD = '#5b4a3e', '#6e5b4b', '#47392f', '#33281f'
SANDC, SANDC_L, SANDC_D = '#9a8060', '#b09370', '#7c6549'
CAVE, CAVE_L, CAVE_D, CAVE_DD = '#4a4258', '#625a74', '#342e42', '#221d2e'
RUNE, RUNE_L = '#7a5cff', '#c8b6ff'


# ------------------------------------------------------------------ the room
def rock_face(g, x0, x1, top, foot, seed):
    """Rough blocks of rock between two x: the back wall."""
    rnd = lcg(seed)
    x = x0
    while x <= x1:
        end = min(x1, x + 5 + int(next(rnd) * 8))
        if x1 - end < 5:
            end = x1
        y = top
        while y <= foot:
            below = min(foot, y + 6 + int(next(rnd) * 8))
            tone = next(rnd)
            base = CAVE_L if tone > .7 else CAVE_D if tone < .25 else CAVE
            for cx in range(x, end + 1):
                for cy in range(y, below + 1):
                    c = base
                    if cy == y:
                        c = blend(base, CAVE_L, .6)
                    elif cy == below or cx == end:
                        c = CAVE_DD
                    elif cx == x and tone > .3:
                        c = blend(base, CAVE_L, .4)
                    g.put(cx, cy, c)
            y = below + 1
        x = end + 1


def land():
    """The floor and the walls: one full picture. Nothing in this room goes over the walkers."""
    g = Img(W, H, DARK)
    x0, y0, x1, y1 = ROOM
    # the floor: packed earth with stones in it and cracks across
    rnd = lcg(23)
    for y in range(BACK_FOOT + 1, y1 + 1):
        for x in range(x0, x1 + 1):
            g.put(x, y, EARTH if (x * 7 + y * 3) % 11 else blend(EARTH, EARTH_L, .5))
    for _ in range(70):                                                      # pebbles
        x, y = x0 + 8 + int(next(rnd) * (x1 - x0 - 16)), BACK_FOOT + 4 + int(next(rnd) * (y1 - BACK_FOOT - 12))
        g.put(x, y, EARTH_L)
        g.put(x + 1, y, EARTH_D)
    for _ in range(9):                                                       # cracks
        x, y = x0 + 10 + int(next(rnd) * (x1 - x0 - 20)), BACK_FOOT + 8 + int(next(rnd) * (y1 - BACK_FOOT - 20))
        for i in range(4 + int(next(rnd) * 5)):
            g.put(x + i, y + (i // 2) * (1 if next(rnd) < .5 else -1), EARTH_DD)
    # the arena: an oval of sand with worn stones round it
    ax, ay = ARENA
    sand = ell(ax, ay, SAND[0], SAND[1])
    paint(g, sand, SANDC)
    dither(g, sand - ell(ax, ay, SAND[0] - 3, SAND[1] - 3), SANDC_D)
    for x, y in sand:
        if (x * 5 + y * 3) % 17 == 0:
            g.put(x, y, SANDC_L)
    for a in range(0, 360, 20):                                              # stones set round the sand
        sx, sy = round(ax + (SAND[0] + 3) * math.cos(math.radians(a))), round(ay + (SAND[1] + 3) * math.sin(math.radians(a)))
        paint(g, {(sx, sy), (sx + 1, sy), (sx, sy + 1), (sx + 1, sy + 1)}, STONE_D)
        g.put(sx, sy, STONE)
    # a soft shadow under the back wall
    for y in range(BACK_FOOT + 1, BACK_FOOT + 6):
        for x in range(x0 + WALL, x1 - WALL + 1):
            if y < BACK_FOOT + 3 or (x + y) % 2 == 0:
                g.p[y][x] = blend(g.p[y][x], '#0c0a14', .4)
    # the back wall: rock, and in the middle the tunnel going deeper into the dark
    rock_face(g, x0, x1, BACK_TOP, BACK_FOOT, 7)
    mouth = ell(104, 60, 16, 22) & {(x, y) for x in range(W) for y in range(BACK_TOP + 6, BACK_FOOT + 1)}
    for x, y in mouth:
        d = math.hypot(x - 104, (y - 66) * .8)
        g.put(x, y, '#05040a' if d < 10 else '#0f0c18' if d < 13 or (x + y) % 2 else '#1a1626')
    paint(g, edge(mouth, 0, -1) - mouth, CAVE_L)
    for x in range(91, 118, 4):                                              # teeth of rock over it
        for i in range(2 + (x % 3)):
            g.put(x, BACK_TOP + 7 + i + abs(x - 104) // 4, CAVE_DD)
    paint(g, rect(x0, BACK_FOOT - 1, x1, BACK_FOOT), CAVE_DD)
    # the walls' tops: rock, lit along the inner edge
    for box in ((x0, y0, x1, BACK_TOP - 1), (x0, y0, x0 + WALL - 1, y1), (x1 - WALL + 1, y0, x1, y1), (x0, y1 - WALL + 1, x1, y1)):
        paint(g, rect(*box), ROCK_D)
    paint(g, rect(x0, y0, x1, y0), ROCK)
    paint(g, rect(x0, y0, x0, y1), ROCK)
    paint(g, rect(x0 + WALL - 1, BACK_TOP, x0 + WALL - 1, y1 - WALL), ROCK_DD)
    paint(g, rect(x1 - WALL + 1, BACK_TOP, x1 - WALL + 1, y1 - WALL), ROCK)
    paint(g, rect(x1, y0, x1, y1), ROCK_DD)
    paint(g, rect(x0, y1, x1, y1), ROCK_DD)
    paint(g, rect(x0 + WALL, y1 - WALL + 1, x1 - WALL, y1 - WALL + 1), ROCK)
    paint(g, rect(x0, BACK_TOP - 1, x1, BACK_TOP - 1), ROCK_DD)
    for x in range(x0 + 7, x1, 11):                                          # cracks in the rock
        paint(g, rect(x, y0 + 1, x, BACK_TOP - 2), ROCK_DD)
        paint(g, rect(x + 4, y1 - WALL + 2, x + 4, y1 - 1), ROCK_DD)
    for y in range(BACK_TOP + 8, y1 - WALL, 13):
        paint(g, rect(x0 + 1, y, x0 + WALL - 2, y), ROCK_DD)
        paint(g, rect(x1 - WALL + 2, y + 5, x1 - 1, y + 5), ROCK_DD)
    # the way out: the wall is open, and daylight lies on the step
    paint(g, rect(DOOR[0], y1 - WALL + 1, DOOR[1], y1), '#e9d9a8')
    paint(g, rect(DOOR[0], y1 - WALL + 1, DOOR[0] + 1, y1), ROCK_DD)
    paint(g, rect(DOOR[1] - 1, y1 - WALL + 1, DOOR[1], y1), ROCK_DD)
    paint(g, rect(DOOR[0] + 2, y1 - 1, DOOR[1] - 2, y1), '#cdb47c')
    for y in range(y1 + 1, y1 + 7):
        for x in range(DOOR[0] + 2 + (y - y1), DOOR[1] - 1 - (y - y1)):
            if y < y1 + 3 or (x + y) % 2 == 0:
                g.put(x, y, blend('#e9d9a8', DARK, (y - y1) / 8))
    return g, Img(W, H)


# ------------------------------------------------------------- what stands in it
def tablet():
    """A slab of stone standing up, with the stages carved on it in rows."""
    im = Img(16, 22)
    body = poly([(1.5, 21), (1.5, 4), (4, 1), (12, 1), (14.5, 4), (14.5, 21)])
    shade(im, body, STONE, STONE_L, STONE_D, hd=2)
    for y in range(6, 17, 3):                                                # rows of carving
        paint(im, rect(4, y, 4 + (5 + (y * 3) % 5), y), STONE_D)
    paint(im, {(11, 6), (12, 6), (11, 7), (12, 7)}, GOLD_L)                  # the stage you are on, marked
    paint(im, rect(0, 20, 15, 21), ROCK_D)
    return outline(im)


def runes_frame(i):
    """The Daily Hunt's circle: runes on the floor that glow and fade."""
    im = Img(32, 16)
    glow = (.75, .9, 1.0)[i]
    ring = ell(16, 8, 15, 7.4) - ell(16, 8, 13.4, 6.0)
    paint(im, ring, blend('#3a2a70', RUNE, glow))
    inner = ell(16, 8, 11.6, 5.0) - ell(16, 8, 10.6, 4.3)
    paint(im, inner, blend('#3a2a70', RUNE_L, glow * .8))
    for a in range(0, 360, 45):                                              # the runes
        rx, ry = round(16 + 14.2 * math.cos(math.radians(a + i * 15))), round(8 + 6.7 * math.sin(math.radians(a + i * 15)))
        im.put(rx, ry, blend(RUNE, '#ffffff', glow * .7))
    for x, y in ell(16, 8, 9.6, 3.6):
        if (x + y + i) % 3 == 0:
            im.put(x, y, blend('#1a1430', RUNE, glow * .35))
    return im


def runes():
    return strip([runes_frame(i) for i in range(3)])


def door():
    """The way out: a stone step in front of the opening, with an arrow pointing out."""
    im = Img(24, 12)
    step = rect(1, 1, 22, 10)
    shade(im, step, STONE_D, STONE, ROCK_DD)
    paint(im, rect(11, 2, 12, 5), GOLD_L)
    for y, (a, b) in enumerate(((8, 15), (9, 14), (10, 13), (11, 12)), 6):
        paint(im, rect(a, y, b, y), GOLD_L)
    return outline(im, '#1a1626')


def crystals_frame(i):
    """A cluster of glowing crystals growing out of the rock."""
    im = Img(16, 18)
    lit = (.0, .35)[i]
    for (bx, top, w), c in (((3, 5, 2.4), '#7fd8ff'), ((8, 1, 2.8), '#a9e8ff'), ((12, 7, 2.0), '#5fb8e6')):
        body = poly([(bx - w, 16), (bx - w * .7, top + 3), (bx, top), (bx + w * .7, top + 3), (bx + w, 16)])
        shade(im, body, blend(c, '#ffffff', lit * .5), blend(c, '#ffffff', .5), blend(c, '#1a4a70', .45))
    paint(im, rect(1, 15, 14, 17), ROCK_D)
    paint(im, rect(2, 15, 13, 15), ROCK)
    return outline(im, '#12223a')


def crystals():
    return strip([crystals_frame(i) for i in range(2)])


def boulder(seed):
    rnd = lcg(seed)
    im = Img(14, 12)
    body = poly([(1, 11), (2, 5), (5, 2), (9, 1.5), (12.5, 4), (13, 11)])
    shade(im, body, CAVE, CAVE_L, CAVE_D, hd=2)
    for _ in range(3):
        x, y = 3 + int(next(rnd) * 8), 4 + int(next(rnd) * 5)
        im.put(x, y, CAVE_D)
    return fit(outline(im))[0]


def scene():
    """Everything that stands in the room. Returns (places, props): each entry has its trimmed picture."""
    draw = {'tablet': tablet, 'runes': runes, 'door': door}
    places = {}
    for pid, name, sprite, at, spot, face in PLACES:
        img = draw[sprite]()
        frames, ms = STRIPS.get(sprite, (1, 0))
        if frames == 1:
            img, at = fit(img, at)
        wide = img.w // frames
        top = next(y for y, r in enumerate(img.p) if any(c[3] for c in r))
        p = {'name': name, 'sprite': sprite, 'img': img, 'at': at, 'size': (wide, img.h), 'base': at[1] if pid in UNDER else at[1] + img.h - 1,
             'spot': spot, 'face': face, 'label': (at[0] + wide // 2, at[1] + top - 1)}
        if frames > 1:
            p.update(frames=frames, ms=ms)
        if pid in TO:
            p['to'] = TO[pid]
        places[pid] = p
    props = []

    def prop(sprite, img, at, frames=1, ms=0, foot=True):
        if frames == 1:
            img, at = fit(img, at)
        entry = {'sprite': sprite, 'img': img, 'at': at, 'size': (img.w // frames, img.h), 'base': at[1] + img.h - 1, 'foot': foot}
        if frames > 1:
            entry.update(frames=frames, ms=ms)
        props.append(entry)

    for at in TORCHES:                                                       # on the wall: nothing to trip on
        prop('torch', torch(), at, *STRIPS['torch'], foot=False)
    for at in CRYSTALS:
        prop('crystals', crystals(), at, *STRIPS['crystals'])
    for i, at in enumerate(BOULDERS):
        prop(f'boulder-{i}', boulder(5 + i * 4), at)
    return places, props


# ------------------------------------------------------------ where to walk
def walk_rows(props):
    solid = set()
    for x0, y0, x1, y1 in FEET.values():
        solid |= rect(x0, y0, x1, y1)
    for p in props:
        if p['foot']:
            solid |= rect(p['at'][0] + 1, p['base'] - PROP_FOOT + 1, p['at'][0] + p['size'][0] - 2, p['base'])
    fx0, fy0, fx1, fy1 = FLOOR
    rows = []
    for cy in range(H // CELL):
        row = ''
        for cx in range(W // CELL):
            x0, y0 = cx * CELL, cy * CELL
            box = rect(x0 - 2, y0, x0 + CELL + 1, y0 + CELL - 1)
            ok = x0 - 2 >= fx0 and x0 + CELL + 1 <= fx1 and y0 >= fy0 and y0 + CELL - 1 <= fy1 and not (box & solid)
            row += '1' if ok else '0'
        rows.append(row)
    return rows


def check_layout(rows, places):
    def is_open(x, y):
        return 0 <= y // CELL < len(rows) and 0 <= x // CELL < len(rows[0]) and rows[y // CELL][x // CELL] == '1'

    if not is_open(*SPAWN):
        sys.exit(f'cave: the start {SPAWN} is not on open floor')
    seen = {(SPAWN[0] // CELL, SPAWN[1] // CELL)}
    todo = list(seen)
    while todo:
        cx, cy = todo.pop()
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            q = (cx + dx, cy + dy)
            if q not in seen and is_open(q[0] * CELL, q[1] * CELL):
                seen.add(q)
                todo.append(q)
    reach = lambda x, y: is_open(x, y) and (x // CELL, y // CELL) in seen
    x0, y0, x1, y1 = CORE
    ids = list(places)
    for pid in ids:
        p = places[pid]
        sx, sy = p['spot']
        if not reach(sx, sy):
            sys.exit(f'cave: {pid} is used from {p["spot"]}, which cannot be walked to')
        if pid not in UNDER and sy < p['base'] - 2:
            sys.exit(f'cave: {pid} would be used from behind')
        corners = (p['spot'], p['at'], (p['at'][0] + p['size'][0], p['at'][1] + p['size'][1]))
        if not all(x0 <= x <= x1 and y0 <= y <= y1 for x, y in corners):
            sys.exit(f'cave: {pid} does not fit inside the room {CORE}: {corners}')
        for other in ids:
            q = places[other]
            if other == pid or other in UNDER:
                continue
            if q['at'][0] <= sx < q['at'][0] + q['size'][0] and q['at'][1] <= sy < q['at'][1] + q['size'][1]:
                sys.exit(f'cave: the spot of {pid} is inside the picture of {other}')
            if other > pid and math.hypot(sx - q['spot'][0], sy - q['spot'][1]) < 16:
                sys.exit(f'cave: {pid} and {other} are used from the same spot')
    # the fight: where the player stands is open and reachable, and inside the ring; so is the ring's middle
    inside = lambda x, y: ((x - ARENA[0]) / RING[0]) ** 2 + ((y - ARENA[1]) / RING[1]) ** 2 <= 1
    for x, y in (HERO, ARENA):
        if not reach(x, y) or not inside(x, y):
            sys.exit(f'cave: {(x, y)} must be open floor inside the ring')
    for x, y in FOES + MINE:
        if not inside(x, y):
            sys.exit(f'cave: a fighter at {(x, y)} stands outside the ring')
    for spot in (p['spot'] for p in places.values()):
        if inside(*spot):
            sys.exit(f'cave: the place used from {spot} is inside the ring, so it could be used in a fight')
    return len(seen)


HEADER = """\
// The inside of the Cave: a room of the Outpost the player walks around in, read like the Library
// (js/data/library.js says what each part means), with these things more:
//
//   arena     the fight's ring: its middle `at` and how far it reaches each way `r` (an oval); `foes`
//             and `mine` are where the monsters and the player's squad stand (feet), left to right;
//             `hero` is where the player stands to fight. While a fight is on, the player keeps
//             inside the ring.
//   hunt      the middle of the Daily Hunt's rune circle, and where today's hunt waits (`at`, feet)
//
// The monsters are not in this file: they are the player's next stage (js/game/stages.js), drawn by
// js/ui/cave.js.
//
// Written by tools/art/build.py (tools/art/cave.py), which also draws the pictures: change it there.
"""


def _flat(value):
    return json.dumps(value, separators=(', ', ': '))


def _place(p):
    entry = {'name': p['name'], 'sprite': p['sprite'], 'at': list(p['at']), 'size': list(p['size']), 'base': p['base'],
             'spot': list(p['spot']), 'face': p['face'], 'label': list(p['label'])}
    if 'frames' in p:
        entry.update(frames=p['frames'], ms=p['ms'])
    if p.get('to'):
        entry['to'] = p['to']
    return entry


def _prop(p):
    entry = {'sprite': p['sprite'], 'at': list(p['at']), 'size': list(p['size']), 'base': p['base']}
    if 'frames' in p:
        entry.update(frames=p['frames'], ms=p['ms'])
    return entry


def compose(ground, places, props, hero, shade_):
    out = ground.copy()
    todo = [(p['base'], i, p['img'], p['at'], p.get('frames', 1)) for i, p in enumerate(list(places.values()) + list(props))]
    todo.append((SPAWN[1], len(todo), crop(hero, 0, 0, 15, 21), (SPAWN[0] - 8, SPAWN[1] - 21), 'hero'))
    for _, _, img, at, frames in sorted(todo, key=lambda t: t[:2]):
        if frames == 'hero':
            over(out, shade_, at[0] + 2, at[1] + 22 + 2 - shade_.h, .45)
        elif frames > 1:
            img = crop(img, 0, 0, img.w // frames - 1, img.h - 1)
        out.paste(img, at[0], at[1])
    return out


def build(root, sheets):
    """Draws everything, writes js/data/cave.js, and returns one line saying what was made."""
    out_dir = os.path.join(root, 'assets', 'cave')
    os.makedirs(out_dir, exist_ok=True)
    places, props = scene()
    rows = walk_rows(props)
    ground, front = land()
    for p in list(places.values()) + props:                 # what stands on the floor throws a little shadow on it
        if p['sprite'] not in ('door', 'runes', 'torch'):
            cast(ground, p['at'][0] + p['size'][0] / 2, p['base'] + .5, p['size'][0] / 2 + 1, 2.4, .3)
    if not ground.opaque() or (ground.w, ground.h) != (W, H):
        sys.exit('cave: the floor must be a full picture with no holes')
    tile = Img(32, 32, DARK)
    rim = [(x, y) for x in range(W) for y in (0, H - 1)] + [(x, y) for y in range(H) for x in (0, W - 1)]
    for x, y in rim:
        if ground.p[y][x] != tile.p[y % 32][x % 32]:
            sys.exit(f'cave: something reaches the edge of the picture at ({x}, {y})')
    reached = check_layout(rows, places)
    wanted = {'ground.png': ground, 'front.png': front, 'tile.png': tile}
    for p in list(places.values()) + props:
        wanted[f'{p["sprite"]}.png'] = p['img']
    for name, img in wanted.items():
        img.save(os.path.join(out_dir, name))
    for name in os.listdir(out_dir):                        # a picture nothing uses any more
        if name.endswith('.png') and name not in wanted:
            os.remove(os.path.join(out_dir, name))
    compose(ground, places, props, hero_sheet('teal'), shadow()).save(os.path.join(sheets, 'cave.png'), 3)

    arena = {'at': list(ARENA), 'r': list(RING), 'foes': [list(p) for p in FOES], 'mine': [list(p) for p in MINE], 'hero': list(HERO)}
    hunt = {'at': list(HUNT_AT), 'stand': [list(p) for p in HUNTERS]}
    lines = ['    "dir": "cave"', f'    "size": {_flat([W, H])}', f'    "core": {_flat(list(CORE))}', f'    "spawn": {_flat(list(SPAWN))}',
             f'    "cell": {CELL}', '    "ground": "ground"', '    "front": "front"', '    "tile": "tile"',
             f'    "arena": {_flat(arena)}', f'    "hunt": {_flat(hunt)}',
             '    "walk": [\n' + ',\n'.join(f'        {_flat(v)}' for v in rows) + '\n    ]',
             '    "places": {\n' + ',\n'.join(f'        {json.dumps(k)}: {_flat(_place(v))}' for k, v in places.items()) + '\n    }',
             '    "props": [\n' + ',\n'.join(f'        {_flat(_prop(v))}' for v in props) + '\n    ]']
    with open(os.path.join(root, 'js', 'data', 'cave.js'), 'w', encoding='utf-8', newline='\n') as f:
        f.write(HEADER + 'export const CAVE = {\n' + ',\n'.join(lines) + '\n};\n')
    return f'cave {W}x{H}: {len(places)} places, {len(props)} props, {reached} squares to walk on'
