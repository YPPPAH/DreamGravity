"""Where the winter event's gifts may lie: for each scene a list of spots on open ground that can be walked
to from the start, clear of every place, picture and Forest creature, and apart from each other. The game
puts each gift on one of them (giftAt in js/game/event.js), the same for every player and the server.

It reads what the scenes' builds wrote (js/data/outpost.js, plaza.js, forest-scene.js, lake.js) and writes
js/data/gift-spots.js. build.py runs it after the scenes; it can also run alone:

    python3 tools/art/giftspots.py
"""
import json
import math
import os
import sys

from px import lcg

# scene: (data file, its export, how many spots, how far apart at least, how far from a place's spot,
# how far round every picture). The outpost is small and full: its gifts lie closer to things.
SCENES = {
    'outpost': ('outpost.js', 'OUTPOST', 15, 16, 14, 2),
    'plaza': ('plaza.js', 'PLAZA', 40, 26, 24, 6),
    'forest': ('forest-scene.js', 'FOREST', 150, 44, 30, 6),
    'lake': ('lake.js', 'LAKE', 30, 26, 24, 6),
    'river': ('river.js', 'RIVER', 36, 26, 24, 6),
    'mountains': ('mountains.js', 'MOUNTAINS', 24, 26, 24, 6),
}


def load(root, name, export):
    text = open(os.path.join(root, 'js', 'data', name), encoding='utf-8').read()
    head = f'export const {export} = '
    return json.loads(text[text.index(head) + len(head):].rstrip().rstrip(';'))


def boxes_of(things, margin):
    """The pictures of places and props as boxes (x0, y0, x1, y1), `margin` larger than they are."""
    out = []
    for p in things:
        if 'at' in p and 'size' in p:
            (x, y), (w, h) = p['at'], p['size']
            out.append((x - margin, y - margin, x + w + margin, y + h + margin))
    return out


def reachable(walk, cell, start):
    """The open squares that can be walked to from `start` (x, y in pixels), as a set of (col, row)."""
    rows, cols = len(walk), len(walk[0])
    open_ = lambda c, r: 0 <= r < rows and 0 <= c < cols and walk[r][c] == '1'
    s = (int(start[0] // cell), int(start[1] // cell))
    if not open_(*s):
        sys.exit(f'gift spots: the start {start} is not on open ground')
    seen, todo = {s}, [s]
    while todo:
        c, r = todo.pop()
        for dc, dr in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            n = (c + dc, r + dr)
            if n not in seen and open_(*n):
                seen.add(n)
                todo.append(n)
    return seen


def spots_for(sid, data):
    _, _, want, apart, clear, margin = SCENES[sid]
    cell = data['cell']
    looks = [data, *data.get('seasons', {}).values()]            # what stands there in any season
    places = [p for s in looks for p in s.get('places', {}).values()]
    props = [p for s in looks for p in s.get('props', [])]
    boxes = boxes_of(places + props, margin)
    near = [tuple(p['spot']) for p in places if 'spot' in p]
    near += [tuple(data['spawn'])]
    keep_off = [(x, y, clear) for x, y in near]
    if sid == 'forest':                      # the tall grass (a gift in it is not seen) and the boss's middle stay clear
        keep_off += [((g['at'][0] + len(g['rows'][0]) / 2) * cell, (g['at'][1] + len(g['rows']) / 2) * cell, max(len(g['rows'][0]), len(g['rows'])) * cell / 2 + 14) for g in data.get('grass', [])] + [(data['den'][0], data['den'][1], 70)]
    core = data.get('core', [0, 0, data['size'][0], data['size'][1]])
    cells = sorted(reachable(data['walk'], cell, data['spawn']))
    if sid == 'outpost':                     # (its way south, past the core: no gift lies there, and it leaves the spots be)
        cells = [(c, r) for c, r in cells if r * cell + cell // 2 <= core[3] - 8]
    rnd = lcg(sum(map(ord, sid)) * 31 + 7)
    order = sorted(cells, key=lambda _: next(rnd))
    out = []
    for c, r in order:
        x, y = c * cell + cell // 2, r * cell + cell // 2
        if not (core[0] + 8 <= x <= core[2] - 8 and core[1] + 8 <= y <= core[3] - 8):
            continue
        # the gift stands on a square whose neighbours are open too, so it is never squeezed against a wall
        if any(data['walk'][r + dr][c + dc] != '1' for dc in (-1, 0, 1) for dr in (-1, 0, 1)
               if 0 <= r + dr < len(data['walk']) and 0 <= c + dc < len(data['walk'][0])):
            continue
        if any(x0 <= x <= x1 and y0 <= y <= y1 for x0, y0, x1, y1 in boxes):
            continue
        if any(math.hypot(x - px_, y - py_) < d for px_, py_, d in keep_off):
            continue
        if any(math.hypot(x - ox, y - oy) < apart for ox, oy in out):
            continue
        out.append((x, y))
        if len(out) >= want:
            break
    if len(out) < want * 0.6:
        sys.exit(f'gift spots: {sid} has room for {len(out)} only, {want} were wanted')
    # in order across the scene, top to bottom, so the slots (every n-th spot) each spread over all of it
    return sorted(out, key=lambda q: (q[1] // 40, q[0]))


HEADER = """\
// Where the winter event's gifts may lie, in each scene: spots on open ground that can be walked to, clear
// of every place and picture (and in the Forest of the wild creatures and the boss), apart from each other.
// giftAt in js/game/event.js puts each gift on one of them.
//
// Written by tools/art/giftspots.py from the scenes' data: change it there, not here.
"""


def build(root):
    made = {}
    for sid, (name, export, *_rest) in SCENES.items():
        made[sid] = spots_for(sid, load(root, name, export))
    body = ',\n'.join(f'    {sid}: {json.dumps([list(p) for p in pts], separators=(",", ":"))}' for sid, pts in made.items())
    with open(os.path.join(root, 'js', 'data', 'gift-spots.js'), 'w', encoding='utf-8', newline='\n') as f:
        f.write(HEADER + 'export const GIFT_SPOTS = {\n' + body + ',\n};\n')
    return 'gift spots: ' + ', '.join(f'{sid} {len(p)}' for sid, p in made.items())


if __name__ == '__main__':
    print(build(os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))))
