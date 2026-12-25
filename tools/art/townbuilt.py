"""Town buildings built for good (js/game/townbuilt.js): a town project's finished building stands in town once a week of
it reached its last mark, for everybody. Its picture is the lot's last stage (tools/art/townlot.py) without the plot, the
rope and the board: the building alone on the paving, its shadow on the stones to its lower right (the light comes from
the upper left); in winter with snow on it. The lot itself keeps running each week's project.

Where each stands (the town hall on the lot's own plot, the top row's middle, where it was built (the owner's pick,
2026-12-25); the clock tower in the Plaza's left side lot, the garden below it), what it closes of the ground (nobody
walks through it, nor behind it where it would be drawn over them), what it covers (no gift is laid there:
js/game/event.js giftAt), and where the town hall is used from: all in js/data/townbuilt.js, which the page adds to the
Plaza while the building stands (js/ui/townbuilt.js). The town hall standing on the lot's plot, the lot goes on in the
right side lot (`lot`: where, on its smaller canvas, tools/art/townside.py).

A building added later (the tavern): its parts in PARTS, its place in BUILT. The checks below say whether it fits.

    python3 tools/art/townbuilt.py      writes assets/plaza/built-*.png, js/data/townbuilt.js and build/sheets/townbuilt.png
"""
import json
import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)

from px import Img, hx, load_png, sheet  # noqa: E402
from world import fit, over  # noqa: E402
import townlot  # noqa: E402
import townside  # noqa: E402
import winter  # noqa: E402

ROOT = os.path.normpath(os.path.join(HERE, '..', '..'))
SHADOW = (20, 26, 44)                 # (as world.darken's tint)


def parts(project):
    """The finished building's pieces on the lot's canvas (townlot.W x townlot.H), as its last stage has them."""
    pieces = townlot.BUILDS[project](3)
    return pieces if project == 'townhall' else [townlot.moved(im, townlot.OLD) for im in pieces]


def building(project, snow=False):
    """The building alone: its pieces laid one over the other (in winter snowed on), cut to them; and its foot's middle
    in the cut picture (where it meets the ground)."""
    im = townlot.lay(Img(townlot.W, townlot.H), *parts(project))
    if snow:
        im = winter.snowy(im, 2)
    cut, at = fit(im)
    return cut, at


def with_shadow(img, foot_y, depth=4, k=92):
    """The building over its shadow: the shape of its lowest rows thrown down and to the right on the paving, see-through
    (the page draws it over whatever lies there)."""
    out = Img(img.w + depth, img.h + depth)
    shade = hx('#%02x%02x%02x' % SHADOW, k)
    for y in range(img.h):
        for x in range(img.w):
            if img.p[y][x][3] and y >= foot_y - 6:
                for d in range(1, depth + 1):
                    nx, ny = x + d, y + (d + 1) // 2
                    if ny < out.h and nx < out.w and not out.p[ny][nx][3]:
                        out.p[ny][nx] = shade
    over(out, img)
    return out


# Where each building stands: the middle of its foot on the Plaza (x, y: the bottom of its picture's building), and
# for one that is used (the town hall: its door), the spot in front of it. `on_lot`: on the lot's plot, where its last
# stage stood (the lot then goes on with its middle and its plot's front at `lot`, x and y: in the right side lot, clear
# of the Jeweler, the street lamp and the planted firs, its front in line with the Jeweler's). The others in the
# Plaza's left side lot, clear of the lamps, the planted firs and the shops.
BUILT = {
    'townhall': {'scene': 'plaza', 'on_lot': True, 'lot': (564, 154), 'name': 'Town hall', 'use': 'townhall'},
    'clocktower': {'scene': 'plaza', 'foot': (116, 152), 'name': 'Clock tower'},
    'garden': {'scene': 'plaza', 'foot': (116, 300), 'name': 'Flower garden'},
}
BACK = 34                             # how far behind its front nobody walks (as the lot's: tools/art/plaza.py FEET 'town')


def entry(project):
    """What js/data/townbuilt.js says of one building, and its pictures: (data, { sprite name: Img })."""
    spec = BUILT[project]
    pics, at, size, foot_in = {}, None, None, None
    lot = plaza()['seasons']['normal']['places']['town']
    for snow in (False, True):
        img, cut_at = building(project, snow)
        # (its foot: the lowest opaque row's; the shadow makes the picture a little larger, down and to the right)
        foot = max(y for y in range(img.h) if any(img.p[y][x][3] for x in range(img.w)))
        pic = with_shadow(img, foot)
        name = f'built-{project}' + ('-snow' if snow else '')
        pics[name] = pic
        if not snow:
            # the building's middle on the lot is its own (the lot's CXN or the old canvas's middle moved)
            mid = (townlot.CXN if project == 'townhall' else townlot.CX + townlot.OLD[0]) - cut_at[0]
            if spec.get('on_lot'):          # (on the plot, where its last stage stood: its middle and foot there)
                spec = {**spec, 'foot': (lot['at'][0] + cut_at[0] + mid, lot['at'][1] + cut_at[1] + foot)}
            at = (spec['foot'][0] - mid, spec['foot'][1] - foot)
            size, foot_in = (pic.w, pic.h), foot
    x0, y0 = at
    w, h = size
    base = y0 + foot_in
    # what it closes: its front's width, from BACK above its foot down to its foot (nobody walks through it, nor behind
    # its walls); what it covers: all of its picture (no gift is laid where it would be hidden)
    img = pics[f'built-{project}']
    cols = [x for x in range(img.w) if any(img.p[y][x][3] == 255 for y in range(max(0, foot_in - 8), foot_in + 1))]
    block = (x0 + min(cols), max(y0, base - BACK), x0 + max(cols), base)
    data = {'scene': spec['scene'], 'name': spec['name'], 'sprite': f'built-{project}', 'at': list(at), 'size': list(size), 'base': base,
            'block': list(block), 'cover': [x0, y0, x0 + w - 1, y0 + h - 1]}
    if spec.get('use'):
        data['place'] = spec['use']
        data['spot'] = [spec['foot'][0], max(base + 6, lot['spot'][1]) if spec.get('on_lot') else base + 6]
        data['face'] = 'up'
        data['label'] = [spec['foot'][0], y0 + 6]
    if spec.get('lot'):
        # the lot, gone on in the side lot: its stages on the smaller canvas, used from in front of its board (as it
        # was there before 0.47.77), closed BACK behind its plot's front like the buildings
        lx, ly = spec['lot'][0] - townside.CX, spec['lot'][1] - townside.FOOT
        lb = ly + townside.H - 1
        data['lot'] = {'at': [lx, ly], 'size': [townside.W, townside.H], 'base': lb, 'spot': [lx + 12, lb + 11], 'face': 'up',
                       'label': [lx + 12, ly + 44], 'block': [lx + 1, lb - BACK, lx + townside.W - 2, lb],
                       'cover': [lx, ly, lx + townside.W - 1, lb], 'sprite': townside.sprite_name(None, 0), 'stages': townside.stages()}
        for snow in (False, True):
            pics.update(townside.pictures(snow))
    return data, pics


# ------------------------------------------------------------------ the checks: on the Plaza as it is (js/data/plaza.js)
def plaza():
    with open(os.path.join(ROOT, 'js', 'data', 'plaza.js')) as f:
        s = f.read()
    return json.loads(s[s.index('export const PLAZA = ') + len('export const PLAZA = '):].rstrip().rstrip(';'))


def spots(name, key, scene='plaza'):
    """A list of points of a spots file (js/data/<name>.js), [[x, y, ...], ...]."""
    with open(os.path.join(ROOT, 'js', 'data', f'{name}.js')) as f:
        s = f.read()
    i = s.index(key)
    i = s.index(f'{scene}:', i) if scene else i
    j = s.index('[', i)
    depth, k = 0, j
    while True:
        depth += {'[': 1, ']': -1}.get(s[k], 0)
        if depth == 0:
            break
        k += 1
    return json.loads(s[j:k + 1])


def check(entries):
    """Each building fits: on the paving, clear of every place, prop and lamp of the Plaza and of the others; its spot can
    be walked to with every building standing; the gifts it covers are not all of a slot's."""
    P = plaza()
    cell = P['cell']
    walk = [list(r) for r in P['walk']]
    # (what stands: each building, and the lot where it goes on once the town hall stands on its plot)
    stand = {**entries, **{f'{pid} lot': e['lot'] for pid, e in entries.items() if 'lot' in e}}
    for e in stand.values():
        x0, y0, x1, y1 = e['block']
        for cy in range(y0 // cell, y1 // cell + 1):
            for cx in range(x0 // cell, x1 // cell + 1):
                if 0 <= cy < len(walk) and 0 <= cx < len(walk[0]):
                    walk[cy][cx] = '0'
    for season, sc in P['seasons'].items():
        # (the lot is not among them: the town hall stands on its plot when it has gone to the side lot)
        things = [(k, v) for k, v in sc['places'].items() if k != 'town'] + [(p['sprite'], p) for p in sc['props'] if not p['sprite'].startswith(('wood-', 'backfir-'))]
        for pid, e in stand.items():
            ax0, ay0, ax1, ay1 = e['cover']
            for name, t in things:
                bx0, by0 = t['at']
                bx1, by1 = bx0 + t['size'][0] - 1, by0 + t['size'][1] - 1
                if ax0 <= bx1 and bx0 <= ax1 and ay0 <= by1 and by0 <= ay1:
                    sys.exit(f'townbuilt: the {pid} ({season}) would stand over {name}')
            for other, f in stand.items():
                if other < pid:
                    bx0, by0, bx1, by1 = f['cover']
                    if ax0 <= bx1 and bx0 <= ax1 and ay0 <= by1 and by0 <= ay1:
                        sys.exit(f'townbuilt: the {pid} and the {other} would stand one over the other')
    # the spot of a building that is used: open, reached from where everybody starts, in front of its foot
    seen, todo = set(), [(P['spawn'][0] // cell, P['spawn'][1] // cell)]
    while todo:
        cx, cy = todo.pop()
        if (cx, cy) in seen or not (0 <= cy < len(walk) and 0 <= cx < len(walk[0])) or walk[cy][cx] != '1':
            continue
        seen.add((cx, cy))
        todo += [(cx + 1, cy), (cx - 1, cy), (cx, cy + 1), (cx, cy - 1)]
    for pid, e in stand.items():
        if 'spot' in e:
            sx, sy = e['spot']
            if (sx // cell, sy // cell) not in seen:
                sys.exit(f'townbuilt: the {pid} is used from {e["spot"]}, which cannot be walked to')
    # every place of the Plaza can still be walked to
    for season, sc in P['seasons'].items():
        for name, p in sc['places'].items():
            sx, sy = p['spot']
            if (sx // cell, sy // cell) not in seen:
                sys.exit(f'townbuilt: with every building standing, {name} ({season}) cannot be walked to')
    # the lamps the moths go round: their stands stay open
    for lx, ly, sx, sy in spots('night-spots', 'MOTH_LAMPS'):
        if (sx // cell, sy // cell) not in seen:
            sys.exit(f'townbuilt: the lamp at {lx},{ly} cannot be stood by')
    gifts = spots('gift-spots', 'GIFT_SPOTS')
    covered = [g for g in gifts if any(e['cover'][0] <= g[0] <= e['cover'][2] and e['cover'][1] <= g[1] <= e['cover'][3] for e in stand.values())]
    return f'{len(covered)} of {len(gifts)} gift spots covered'


def write(entries):
    lines = [
        '// Town buildings built for good (js/game/townbuilt.js): where each stands when it is built, for the page to add',
        '// to its scene (js/ui/townbuilt.js), with its picture (assets/<the scene\'s dir>/<sprite>.png, `-snow` in winter):',
        '//   at, size, base   as a scene\'s place or prop (js/data/outpost.js)',
        '//   block    [x0, y0, x1, y1] the ground it closes: nobody walks through it, nor behind its walls',
        '//   cover    [x0, y0, x1, y1] all of its picture: no gift is laid there (js/game/event.js giftAt)',
        '//   place    for one that is used: the place it is (its window: js/ui/places.js), used from `spot`, facing `face`,',
        '//            its name plate at `label`',
        '//   lot      for one built on the town lot\'s plot (the town hall): where the lot goes on while it stands (the Plaza\'s',
        '//            `town` place moved there: at, size, base, spot, face, label, block, cover as above; its pictures',
        '//            `stages`, `-snow` in winter, drawn by tools/art/townside.py)',
        '//',
        '// Written by tools/art/townbuilt.py, which also draws the pictures: change it there.',
        'export const TOWN_BUILT = {',
    ]
    for pid, e in entries.items():
        lines.append(f'    {pid}: {json.dumps(e)},')
    lines.append('};')
    with open(os.path.join(ROOT, 'js', 'data', 'townbuilt.js'), 'w') as f:
        f.write('\n'.join(lines) + '\n')


def build(root=ROOT):
    entries, pics = {}, {}
    for pid in BUILT:
        e, p = entry(pid)
        entries[pid] = e
        pics.update(p)
    said = check(entries)
    folder = os.path.join(root, 'assets', 'plaza')
    for name, img in pics.items():
        img.save(os.path.join(folder, f'{name}.png'))
    write(entries)
    return entries, pics, f'townbuilt: {len(entries)} buildings, {said}'


if __name__ == '__main__':
    entries, pics, said = build()
    ground = load_png(os.path.join(ROOT, 'assets', 'plaza', 'ground.png'))
    items, labels = [], []
    for name, img in pics.items():
        if not name.startswith('built-'):
            continue                    # (the lot's pictures in the side lot: python3 tools/art/townside.py)
        e = entries[name.replace('built-', '').replace('-snow', '')]
        x0, y0 = e['at']
        g = Img(img.w + 16, img.h + 16)
        for y in range(g.h):
            for x in range(g.w):
                gx, gy = x0 - 8 + x, y0 - 8 + y
                if 0 <= gx < ground.w and 0 <= gy < ground.h:
                    g.p[y][x] = ground.p[gy][gx]
        over(g, img, 8, 8)
        items.append(g)
        labels.append(name.replace('built-', ''))
    out = os.path.join(ROOT, 'build', 'sheets', 'townbuilt.png')
    os.makedirs(os.path.dirname(out), exist_ok=True)
    sheet(items, 3, pad=4, labels=labels).save(out, 4)
    print(said)
    print(out)
