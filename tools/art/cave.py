"""The inside of the Cave: a room of the Outpost the player walks around in, read like the Library.

A wide cave seen from above: rock walls round it, a tunnel going deeper at the back with a torch either
side, a floor of earth, and the way out in the wall nearest to us. In the middle is the arena, an oval
of sand: the monsters of the player's next stage wait at its back, and fights are played on it
(js/ui/cave.js). On the right the Daily Hunt's rune circle glows; on the left stands the stone tablet
with the Cave's menu. The room is a picture drawn with PixelLab (cave-room.png); the tablet, the circle
and the step at the way out are drawn here, over it.

build() draws the pictures into assets/cave/, writes js/data/cave.js and a picture of the whole room
into build/sheets/.
"""
import json
import math
import os
import sys

from px import Img, blend, load_png
from world import (CELL, GOLD_L, ROCK_D, ROCK_DD, STONE, STONE_D, STONE_L, crop, edge, ell, fit,
                   hero_sheet, outline, over, paint, poly, rect, shade, shadow, strip)

# The room itself is a picture drawn with PixelLab (tools/art/cave-room.png, 320x240, chosen by the
# player of the game on 2026-12-09): its walls, floor, torches, crystals and the arena's oval are in it.
# What is walked on is read from it (the floor is brown, the rock blue-grey); the places stand on it.
SRC = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'cave-room.png')
W, H = 320, 240
CORE = (40, 24, 284, 240)              # the room's inside, walls' foot to walls' foot
SPAWN = (161, 220)                     # just inside the way out
EDGE = '#1d202b'                       # the rock at the picture's edge: what is drawn round it

# The arena: the middle of its ring, and how far the ring reaches each way (an oval, as the floor is
# seen a little from the front). While a fight is on the player keeps inside it (js/ui/world.js fence).
ARENA = (162, 146)                     # (the oval drawn in the picture: 116..207 x 106..174; the ring reaches back to the player)
RING = (64, 60)
FOES = ((130, 124), (162, 120), (194, 124))     # where the three monsters stand (their feet), left to right
MINE = ((130, 166), (162, 170), (194, 166))     # where the player's three creatures stand in a fight
HERO = (162, 203)                      # where the player stands to fight, behind the squad (clear of its plates)
HUNT_AT = (248, 160)                   # the middle of the Daily Hunt's rune circle
HUNTERS = ((230, 167), (248, 160), (266, 167))  # where today's hunt waits

#          id          name           sprite     canvas at    stands at   faces
PLACES = (
    ('cave', 'Stages', 'stone', (56, 136), (70, 168), 'up'),         # (the Cave's menu: its id is the Outpost cave's, js/ui/places.js)
    ('hunt', 'Daily Hunt', 'sign', (231, 106), (250, 184), 'up'),     # (a sign behind the circle the hunt's monsters wait in)
    ('door', 'Way out', 'door', (145, 222), (161, 230), 'down'),
)
TO = {'door': 'outpost'}               # a place that leads to another place to walk around in
UNDER = {'door'}                       # places that lie on the floor: walkers are drawn over them
STRIPS = {'runes': (3, 380)}
RUNES_AT = (232, 152)                  # the Daily Hunt's circle on the floor, round HUNT_AT
# where words are written on a place's picture (js/ui/world.js, an `inside` plate): the stage on the
# stone's face, "Daily Hunt" on the sign's board; from the picture's top left
INSIDE = {'stone': (14, 11), 'sign': (17, 9)}

# What may not be stepped on, as boxes on the floor: the foot of each place.
FEET = {'stone': (57, 153, 83, 157), 'sign': (233, 132, 263, 136)}

RUNE, RUNE_L = '#7a5cff', '#c8b6ff'


# ------------------------------------------------------------------ the room
def is_floor(c):
    """Earth, sand or the lit arena: warm. Rock, crystals and the dark are cool."""
    r, g, b, a = c
    return a and r >= b + 18 and r >= g


def land():
    """The room's picture, as it was drawn; nothing in this room goes over the walkers."""
    g = load_png(SRC)
    if (g.w, g.h) != (W, H):
        sys.exit(f'cave: {SRC} must be {W}x{H} (it is {g.w}x{g.h})')
    return g, Img(W, H)


# ------------------------------------------------------------- what stands in it
# the room's own colours (cave-room.png): its rock, its earth, and the daylight at the way out
ROCK_C, ROCK_CL, ROCK_CD, ROCK_CO = '#3a3e52', '#565b74', '#262a38', '#12131c'
EARTH_C, EARTH_CL = '#6b4029', '#8c5a38'
DAY, DAY_L = '#d8b47a', '#f2dcaa'


def stone():
    """A rough standing rock, like the ones in the walls, with a flat face the stage is cut into."""
    im = Img(28, 22)
    body = poly([(1, 21), (1.5, 10), (4, 4), (10, 1), (18, 1), (24, 4), (27, 10), (27, 21)])
    shade(im, body, ROCK_C, ROCK_CL, ROCK_CD, hd=2)
    face = poly([(6, 17), (6, 7), (9, 4), (19, 4), (22, 7), (22, 17)])         # smoothed where the number is cut
    paint(im, face, blend(ROCK_C, ROCK_CL, .35))
    paint(im, edge(face, 0, 1) - face, ROCK_CD)
    paint(im, {(3, 15), (24, 13), (25, 13)}, ROCK_CD)
    return outline(im, ROCK_CO)


def sign():
    """A wooden sign on two posts, its board wide enough for two words painted on it."""
    im = Img(34, 31)
    wood, wood_l, wood_d = '#8a5a34', '#b07a48', '#56351f'
    for x in (6, 26):                                                          # the posts
        paint(im, rect(x, 14, x + 1, 30), wood_d)
        paint(im, rect(x, 14, x, 29), wood)
    paint(im, rect(1, 1, 32, 17), wood)
    for y in (6, 12):                                                          # the planks
        paint(im, rect(2, y, 31, y), blend(wood, wood_d, .5))
    paint(im, rect(1, 1, 32, 1), wood_l)
    paint(im, rect(1, 17, 32, 17), wood_d)
    paint(im, {(3, 3), (30, 3), (3, 15), (30, 15)}, '#3a2414')                  # the nails
    return outline(im, ROCK_CO)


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
    """The way out: daylight lying on the earth in the gap, and a chevron pointing out of the room."""
    im = Img(32, 16)
    for y in range(16):
        for x in range(32):
            d = abs(x - 15.5) / 16 + (15 - y) / 22
            if d < .55:
                im.put(x, y, blend(DAY, EARTH_C, d / .55) if (x + y) % 2 or d < .4 else EARTH_CL)
    for i in range(5):                                                         # v: down, toward the way out
        for t in (0, 1):
            im.put(11 + i, 6 + i + t, DAY_L)
            im.put(20 - i, 6 + i + t, DAY_L)
    return im


def scene():
    """Everything that stands in the room. Returns (places, props): each entry has its trimmed picture."""
    draw = {'stone': stone, 'sign': sign, 'door': door}
    places = {}
    for pid, name, sprite, at, spot, face in PLACES:
        drawn_at = at                                   # (where the untrimmed picture's corner goes: INSIDE counts from it)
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
        if sprite in INSIDE:
            p['inside'] = [drawn_at[0] + INSIDE[sprite][0], drawn_at[1] + INSIDE[sprite][1]]
        places[pid] = p
    props = []

    def prop(sprite, img, at, frames=1, ms=0, foot=True, flat=False):
        if frames == 1:
            img, at = fit(img, at)
        entry = {'sprite': sprite, 'img': img, 'at': at, 'size': (img.w // frames, img.h), 'base': at[1] if flat else at[1] + img.h - 1, 'foot': foot}
        if frames > 1:
            entry.update(frames=frames, ms=ms)
        props.append(entry)

    prop('runes', runes(), RUNES_AT, *STRIPS['runes'], foot=False, flat=True)     # (on the floor: everybody stands over it)
    return places, props


# ------------------------------------------------------------ where to walk
def walk_rows(ground):
    """A square is walked on when the floor shows all over it (and a little to each side) and nothing
    stands there; then only the squares that can be reached from the way in are kept."""
    solid = set()
    for x0, y0, x1, y1 in FEET.values():
        solid |= rect(x0, y0, x1, y1)
    cols, nrows = W // CELL, H // CELL
    ok = set()
    for cy in range(nrows):
        for cx in range(cols):
            x0, y0 = cx * CELL, cy * CELL
            box = rect(x0 - 2, y0, x0 + CELL + 1, y0 + CELL - 1)
            if y0 + CELL > H - 4 or box & solid:
                continue
            if all(0 <= x < W and is_floor(ground.p[y][x]) for x, y in box):
                ok.add((cx, cy))
    start = (SPAWN[0] // CELL, SPAWN[1] // CELL)
    seen, todo = {start} & ok, [start]
    while todo:
        cx, cy = todo.pop()
        for q in ((cx + 1, cy), (cx - 1, cy), (cx, cy + 1), (cx, cy - 1)):
            if q in ok and q not in seen:
                seen.add(q)
                todo.append(q)
    return [''.join('1' if (cx, cy) in seen else '0' for cx in range(cols)) for cy in range(nrows)]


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
    if p.get('inside'):
        entry['inside'] = p['inside']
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
    ground, front = land()
    rows = walk_rows(ground)
    tile = Img(32, 32, EDGE)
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
