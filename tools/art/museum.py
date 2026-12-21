"""The museum on the Plaza, inside: the Grand Hall (the drawings: museumart.py; the user's pick, 2026-12-21, with the
treasure stands taken out). A bright marble hall under a glass vault: the back wall is an aquarium, the Lake's fish left of
the middle column and the River's right of it; under the skylight a dragon's skeleton that gets a bone for every ten finds
given; the stones in a glass desk on the left, the gems on lit shelves on the right; the keeper at her desk; the Hall of
Firsts, a board of who gave each find first of everybody; a visitor who wants one find a day; a coin box by the door.

What was given is not in the room's picture: each find has its own small picture (`when`: 'm:<id>'), cut out of the
thing that holds it as it looks with that find in it, and shown over it once given (js/ui/museum.js); so do a wing
finished ('m:lake'...: its light), the dragon's bones ('m:bones<n>') and the coins in the box ('m:coins<n>').

build() draws the pictures into assets/museum/, writes js/data/museum.js and a picture of the whole room into build/sheets/.
"""
import json
import math
import os
import sys

from px import Img, blend
from world import CELL, GOLD, GOLD_D, GOLD_L, cast, crop, ell, fit, hero_sheet, outline, paint, poly, rect, shade, shadow
import herodata
import museumart as A
import museumplus as P

W, H = A.W, A.H
ROOM, WALL, MID = A.ROOM, A.WALL, A.MID
X0, X1, BACK_TOP, BACK_FOOT = A.X0, A.X1, A.BACK_TOP, A.BACK_FOOT
CORE = (ROOM[0], ROOM[1], ROOM[2] + 1, ROOM[3] + 1)
FLOOR = (X0 + 2, BACK_FOOT + 6, X1 - 2, ROOM[3] - WALL)
SPAWN = (MID, ROOM[3] - 18)
LAKE = ' '.join(A.LAKE).split()
RIVER = ' '.join(A.RIVER).split()
STONES, GEMS = list(A.STONES), list(A.GEMS)
BONES = 8                                     # the dragon's bones: one for every ten finds
COIN_LEVELS = 4                               # how full the coin box can look
PROP_FOOT = 5

# where each thing stands: its middle across, and its foot (as museumart.scene puts them)
BOTTOM = ROOM[3] - 9
AT = {
    'stones': (X0 + 41, 228), 'gems': (X1 - 40, 228), 'dragon': (MID, 242), 'keeper': (X0 + 43, 286),
    'nature': (X1 - 44, 318), 'creatures': (X0 + 46, 380), 'equipment': (X1 - 44, 408), 'blessings': (X0 + 46, 470), 'curios': (X1 - 44, 498),
    'firsts': (X0 + 72, BOTTOM - 12), 'visitor': (X1 - 64, BOTTOM - 16), 'coinbox': (MID + 36, BOTTOM),
    'palm': (X0 + 23, BOTTOM), 'palm2': (X1 - 23, BOTTOM),
    # (along the runner, between the ways to the cases: busts and jars on stands)
    'bust': (MID - 34, 350), 'amphora': (MID - 34, 440), 'amphora2': (MID + 35, 375), 'bust2': (MID + 35, 465),
}
CASES = tuple(P.CASES)                         # the lower gallery's cases: nature, creatures, equipment, blessings, curios
#          id         name              stands at                 faces
PLACES = (
    ('lake_tank', 'Lake fish', (MID - 74, BACK_FOOT + 9), 'up'),
    ('river_tank', 'River fish', (MID + 74, BACK_FOOT + 9), 'up'),
    ('stone_desk', 'Stones', (AT['stones'][0], 232), 'up'),
    ('gem_case', 'Gems', (AT['gems'][0], 232), 'up'),
    ('dragon', 'The dragon', (MID, 252), 'up'),
    *((f'{k}_case', P.CASES[k]['name'], (AT[k][0], AT[k][1] + 8), 'up') for k in P.CASES),
    ('curator', 'Curator', (AT['keeper'][0], 294), 'up'),
    ('hall_firsts', 'Hall of Firsts', (AT['firsts'][0], AT['firsts'][1] + 8), 'up'),
    ('visitor', 'Visitor', (AT['visitor'][0], AT['visitor'][1] + 8), 'up'),
    ('coin_box', 'Coin box', (AT['coinbox'][0] + 18, BOTTOM), 'left'),
    ('door', 'Door', (MID, ROOM[3] - 10), 'down'),
)
TO = {'door': 'plaza'}
UNDER = {'door'}
STRIPS = {'curator': (2, 900)}
TANKS = ('lake_tank', 'river_tank')


def firsts_board():
    """The Hall of Firsts: a tall board of dark wood on a marble foot, gold lines of names, a star at the top."""
    im = Img(56, 50)
    shade(im, rect(4, 44, 51, 49), A.MAR, A.MAR_L, A.MAR_D, 1, 1)                     # the marble foot
    shade(im, rect(0, 6, 55, 43), GOLD, GOLD_L, GOLD_D, 1, 1)                          # the gilt frame
    paint(im, rect(3, 9, 52, 40), '#3a2418')
    paint(im, rect(13, 11, 42, 15), GOLD_D)
    paint(im, rect(14, 12, 41, 14), GOLD_L)                                            # its title band
    for r in range(7):                                                                 # names, each with a gold dot for its find
        y = 18 + r * 3
        im.put(6, y, '#8fd8ff' if r % 2 else '#f0b84a')
        paint(im, rect(9, y, 9 + (13 + (r * 11) % 17), y), '#efe3c6')
        paint(im, rect(44, y, 49, y), GOLD)
    for k in range(5):                                                                 # the star
        t = math.radians(-90 + k * 72)
        paint(im, {(round(28 + 4 * math.cos(t)), round(4 + 4 * math.sin(t)))}, GOLD_L)
    paint(im, rect(27, 2, 29, 6), GOLD_L)
    paint(im, rect(26, 3, 30, 5), GOLD)
    return fit(outline(im))[0]


def door_mat():
    """The way out: a mat of the runner's plum, gold at its ends, a gold arrow pointing out (like the Magic room's)."""
    im = Img(24, 12)
    shade(im, rect(1, 1, 22, 10), A.PLU, A.PLU_L, A.PLU_D)
    paint(im, rect(2, 2, 2, 9), GOLD_D)
    paint(im, rect(21, 2, 21, 9), GOLD_D)
    paint(im, rect(11, 2, 12, 5), GOLD_L)                                    # the arrow's shaft, then its head
    for y, (a, b) in enumerate(((8, 15), (9, 14), (10, 13), (11, 12)), 6):
        paint(im, rect(a, y, b, y), GOLD_L)
    return outline(im, '#2e0a1a')


def visitor():
    """A visitor in a teal coat, come to see the museum (and to ask for one find a day)."""
    fig = herodata.figure(hair='short', hairc='black', skin='brown', top='teal', pants='grey', view='down')
    im = Img(fig.w + 2, fig.h + 2)
    im.paste(fig, 1, 1)
    return fit(outline(im))[0]


def placed(pic, cx, foot):
    return (round(cx - pic.w / 2), foot - pic.h + 1)


LOST = []                                     # (what was drawn before and is clear now: an overlay cannot take it away)


def diff(new, old, at):
    """What `new` draws that `old` does not (both the same size, at `at`): a small picture and where it goes, or None."""
    LOST.extend(at for y in range(new.h) for x in range(new.w) if old.p[y][x][3] and not new.p[y][x][3])
    pts = [(x, y) for y in range(new.h) for x in range(new.w) if new.p[y][x][3] and new.p[y][x] != old.p[y][x]]
    if not pts:
        return None
    x0, y0 = min(p[0] for p in pts), min(p[1] for p in pts)
    x1, y1 = max(p[0] for p in pts), max(p[1] for p in pts)
    im = Img(x1 - x0 + 1, y1 - y0 + 1)
    for x, y in pts:
        im.p[y - y0][x - x0] = new.p[y][x]
    return im, (at[0] + x0, at[1] + y0)


def scene():
    """(places, props, overlays): what stands in the room, and what shows over it as finds are given."""
    tank = A.aquarium(set())
    half = MID - X0                                                                    # (the tanks meet behind the middle column)
    pics = {
        'lake_tank': (crop(tank, 0, 0, half - 1, tank.h - 1), (X0, BACK_TOP)),
        'river_tank': (crop(tank, half, 0, tank.w - 1, tank.h - 1), (X0 + half, BACK_TOP)),
    }
    bones = [A.skeleton(n) for n in range(BONES + 1)]
    common = Img(bones[0].w, bones[0].h)                                              # the dragon: what all its states share
    for y in range(common.h):
        for x in range(common.w):
            if all(b.p[y][x] == bones[0].p[y][x] for b in bones):
                common.p[y][x] = bones[0].p[y][x]
    for pid, key, pic in (('stone_desk', 'stones', A.stone_desk(set())), ('gem_case', 'gems', A.gem_case(set())), ('dragon', 'dragon', common),
                          ('hall_firsts', 'firsts', firsts_board()), ('visitor', 'visitor', visitor()), ('coin_box', 'coinbox', A.coin_box(0))):
        pics[pid] = (pic, placed(pic, *AT[key]))
    for k in P.CASES:
        pics[f'{k}_case'] = (P.case(k, 0), placed(P.case(k, 0), *AT[k]))
    k0, k1 = A.keeper_desk(), A.keeper_desk(True)
    strip_ = Img(k0.w * 2, k0.h)
    strip_.paste(k0, 0, 0)
    strip_.paste(k1, k0.w, 0)
    pics['curator'] = (strip_, placed(k0, *AT['keeper']))
    door = door_mat()
    pics['door'] = (door, (MID - door.w // 2, ROOM[3] - door.h - 6))
    places = {}
    for pid, name, spot, face in PLACES:
        img, at = pics[pid]
        frames, ms = STRIPS.get(pid, (1, 0))
        wide = img.w // frames
        top = next(y for y, r in enumerate(img.p) if any(c[3] for c in r))
        base = at[1] if pid in UNDER else BACK_FOOT if pid in TANKS else at[1] + img.h - 1
        p = {'name': name, 'sprite': pid, 'img': img, 'at': at, 'size': (wide, img.h), 'base': base, 'spot': spot, 'face': face,
             'label': (at[0] + wide // 2, at[1] + top - 1 if pid not in TANKS else BACK_FOOT - 10)}
        if frames > 1:
            p.update(frames=frames, ms=ms)
        if pid in TO:
            p['to'] = TO[pid]
        places[pid] = p
    props = []
    col = A.column(BACK_FOOT - BACK_TOP + 2)
    for i, x in enumerate((X0 + 4, MID, X1 - 3)):
        props.append({'sprite': 'column', 'img': col, 'at': placed(col, x, BACK_FOOT + 4), 'size': (col.w, col.h), 'base': BACK_FOOT + 4})
    for sprite, pic, key in (('palm', A.palm(), 'palm'), ('palm2', A.palm(True), 'palm2'), ('bust', P.bust(), 'bust'), ('bust', P.bust(), 'bust2'),
                             ('amphora', P.amphora(), 'amphora'), ('amphora', P.amphora(), 'amphora2')):
        props.append({'sprite': sprite, 'img': pic, 'at': placed(pic, *AT[key]), 'size': (pic.w, pic.h), 'base': AT[key][1]})

    # what shows once given: each find, cut out of its tank, desk or case as it looks with that find in it
    over = []

    def add(key, got, base):
        if got:
            img, at = got
            over.append({'sprite': f'm-{key}', 'img': img, 'at': at, 'size': (img.w, img.h), 'base': base, 'when': f'm:{key}'})
    tank_at = (X0, BACK_TOP)
    for fid in LAKE + RIVER:
        add(fid, diff(A.aquarium({fid}), tank, tank_at), BACK_FOOT)
    full = set(LAKE + RIVER)
    for k, wing in enumerate(('lake', 'river')):
        lit = (k == 0, k == 1)
        add(wing, diff(A.aquarium(full, lit), A.aquarium(full), tank_at), BACK_FOOT)
        add(f'{wing}-floor', diff(A.ground({wing}), A.ground(), (0, 0)), BACK_FOOT + 1)
    for key, pid, draw, ids in (('stones', 'stone_desk', A.stone_desk, STONES), ('gems', 'gem_case', A.gem_case, GEMS)):
        base_pic, at = pics[pid]
        for fid in ids:
            add(fid, diff(draw({fid}), base_pic, at), places[pid]['base'])
        add(key, diff(draw(set(ids), True), draw(set(ids)), at), places[pid]['base'])
    for k in P.CASES:                                                                   # a case fills by quarters
        empty_, at = pics[f'{k}_case']
        for lv in range(1, P.LEVELS + 1):
            add(f'{k}-{lv}', diff(P.case(k, P.level_shown(k, lv)), empty_, at), places[f'{k}_case']['base'])
    for n in range(BONES + 1):                                                          # one of these shows: the dragon's bones so far
        add(f'bones{n}', diff(bones[n], common, pics['dragon'][1]), places['dragon']['base'])
    for n in range(1, COIN_LEVELS + 1):
        add(f'coins{n}', diff(A.coin_box(n), pics['coin_box'][0], pics['coin_box'][1]), places['coin_box']['base'])
    return places, props, over


def _foot(p):
    x0, w = p['at'][0], p['size'][0]
    return rect(x0 + 1, p['base'] - PROP_FOOT + 1, x0 + w - 2, p['base'])


def walk_rows(places, props):
    solid = set()
    for pid, p in places.items():
        if pid not in UNDER and pid not in TANKS:
            solid |= _foot(p)
    for p in props:
        solid |= _foot(p)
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
        sys.exit(f'museum: the start {SPAWN} is not on open floor')
    seen = {(SPAWN[0] // CELL, SPAWN[1] // CELL)}
    todo = list(seen)
    while todo:
        cx, cy = todo.pop()
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            q = (cx + dx, cy + dy)
            if q not in seen and is_open(q[0] * CELL, q[1] * CELL):
                seen.add(q)
                todo.append(q)
    x0, y0, x1, y1 = CORE
    ids = list(places)
    for pid in ids:
        p = places[pid]
        sx, sy = p['spot']
        if not is_open(sx, sy) or (sx // CELL, sy // CELL) not in seen:
            sys.exit(f'museum: {pid} is used from {p["spot"]}, which cannot be walked to')
        if pid not in UNDER and sy < p['base'] - 2:
            sys.exit(f'museum: {pid} would be used from behind')
        corners = (p['spot'], p['at'], (p['at'][0] + p['size'][0], p['at'][1] + p['size'][1]))
        if not all(x0 <= x <= x1 and y0 <= y <= y1 for x, y in corners):
            sys.exit(f'museum: {pid} does not fit inside the room {CORE}: {corners}')
        for other in ids:
            q = places[other]
            if other == pid or other in UNDER:
                continue
            ix, iy = sx - q['at'][0], sy - q['at'][1]                                  # (the clear corners of a picture are floor)
            if 0 <= ix < q['size'][0] and 0 <= iy < q['size'][1] and q['img'].p[iy][ix][3] and other not in TANKS:
                sys.exit(f'museum: the spot of {pid} is on the picture of {other}')
            if other > pid and math.hypot(sx - q['spot'][0], sy - q['spot'][1]) < 16:
                sys.exit(f'museum: {pid} and {other} are used from the same spot')
    return len(seen)


HEADER = """\
// The inside of the museum on the Plaza: the Grand Hall, a room the player walks around in (read like the Library's:
// js/data/library.js says what each part means). Each find given shows over the thing that holds it: a prop whose
// `when` is 'm:<find>' is drawn only once that find is in the player's museum (js/ui/museum.js).
//
// Written by tools/art/build.py (tools/art/museum.py), which also draws the pictures: change it there.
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
    if p.get('when'):
        entry['when'] = p['when']
    return entry


def compose(ground, places, props, over, shown, hero, shade_):
    """The whole room, with the overlays in `shown` (a set of 'm:..' keys, or None for all)."""
    out = ground.copy()
    todo = [(p['base'], i, p['img'], p['at'], p.get('frames', 1)) for i, p in enumerate(list(places.values()) + list(props))]
    todo += [(p['base'], 10000 + i, p['img'], p['at'], 1) for i, p in enumerate(over) if shown is None or p['when'] in shown]
    todo.append((SPAWN[1], 99999, crop(hero, 0, 0, 15, 21), (SPAWN[0] - 8, SPAWN[1] - 21), 'hero'))
    for _, _, img, at, frames in sorted(todo, key=lambda t: t[:2]):
        if frames == 'hero':
            A.over(out, shade_, at[0] + 2, at[1] + 22 + 2 - shade_.h)
        elif frames > 1:
            img = crop(img, 0, 0, img.w // frames - 1, img.h - 1)
        A.over(out, img, at[0], at[1])
    return out


def draw_all():
    places, props, over = scene()
    rows = walk_rows(places, props)
    ground = A.ground()
    for p in list(places.values()) + props:
        if p['sprite'] not in ('door', 'column') + TANKS:
            cast(ground, p['at'][0] + p['size'][0] / 2, p['base'] + .5, p['size'][0] / 2 + 1, 2.6, .3)
    if not ground.opaque() or (ground.w, ground.h) != (W, H):
        sys.exit('museum: the floor must be a full picture with no holes')
    tile = Img(32, 32, A.DARK)
    reached = check_layout(rows, places)
    if LOST:
        sys.exit(f'museum: {len(LOST)} pixels would have to be taken away by a find (at {LOST[0]})')
    return ground, tile, places, props, over, rows, reached


def build(root, sheets):
    """Draws everything, writes js/data/museum.js, and returns one line saying what was made."""
    ground, tile, places, props, over, rows, reached = draw_all()
    out_dir = os.path.join(root, 'assets', 'museum')
    os.makedirs(out_dir, exist_ok=True)
    wanted = {'ground.png': ground, 'front.png': Img(W, H), 'tile.png': tile}
    for p in list(places.values()) + props + over:
        wanted[f'{p["sprite"]}.png'] = p['img']
    for name, img in wanted.items():
        img.save(os.path.join(out_dir, name))
    for name in os.listdir(out_dir):
        if name.endswith('.png') and name not in wanted:
            os.remove(os.path.join(out_dir, name))
    every = {p['when'] for p in over} - {'m:coins1', 'm:coins2', 'm:coins3'} - {f'm:bones{n}' for n in range(BONES)} - {f'm:{k}-{lv}' for k in P.CASES for lv in range(1, P.LEVELS)}
    compose(ground, places, props, over, every, hero_sheet('teal'), shadow()).save(os.path.join(sheets, 'museum.png'), 2)
    compose(ground, places, props, over, {'m:bones0'}, hero_sheet('teal'), shadow()).save(os.path.join(sheets, 'museum-empty.png'), 2)

    lines = ['    "dir": "museum"', f'    "size": {_flat([W, H])}', f'    "core": {_flat(list(CORE))}', f'    "spawn": {_flat(list(SPAWN))}',
             f'    "cell": {CELL}', '    "ground": "ground"', '    "front": "front"', '    "tile": "tile"',
             '    "walk": [\n' + ',\n'.join(f'        {_flat(v)}' for v in rows) + '\n    ]',
             '    "places": {\n' + ',\n'.join(f'        {json.dumps(k)}: {_flat(_place(v))}' for k, v in places.items()) + '\n    }',
             '    "props": [\n' + ',\n'.join(f'        {_flat(_prop(v))}' for v in props + over) + '\n    ]']
    finds = {'lake': LAKE, 'river': RIVER, 'stones': STONES, 'gems': GEMS}           # (what the tanks and the two front cases draw, one by one)
    with open(os.path.join(root, 'js', 'data', 'museum.js'), 'w', encoding='utf-8', newline='\n') as f:
        f.write(HEADER + 'export const MUSEUM = {\n' + ',\n'.join(lines) + '\n};\n'
                + '\n// The finds the tanks and the two front cases draw one by one (each its own picture: m:<id>)\n'
                + f'export const MUSEUM_DRAWN = {json.dumps(finds)};\n'
                + f'// the lower gallery\'s cases (their wing: its place is <wing>_case), and how many quarters each can fill\n'
                + f'export const MUSEUM_CASES = {json.dumps(list(P.CASES))};\nexport const MUSEUM_LEVELS = {P.LEVELS};\n'
                + f'export const MUSEUM_BONES = {BONES};\n')
    return f'museum {W}x{H}: {len(places)} places, {len(props)} props, {len(over)} finds and lights over them, {reached} squares to walk on'
