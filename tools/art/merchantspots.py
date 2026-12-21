"""Where a travelling merchant stands (js/game/merchant.js), in each scene: one spot on open ground that can be
walked to, near where the player arrives (not on it), with room for the merchant's picture (39x26, the
feet at its x + 8 and bottom: assets/merchant, tools/art/merchants.py) clear of every place and picture,
of the places' spots, of what goes over the walkers (a tree's top) and in the Forest of the wild creatures
and the boss.

It reads what the scenes' builds wrote (as giftspots.py does) and writes js/data/merchant-spots.js. build.py
runs it after the scenes; it can also run alone:

    python3 tools/art/merchantspots.py
"""
import json
import math
import os
import sys

from giftspots import SCENES as GIFT_SCENES, boxes_of, load, reachable
from px import load_png

W, H, FOOT = 39, 26, 8                   # the merchant's picture, and where in it the feet are (from the left)
# the scenes a merchant comes to (the Outpost is too full for a cart), and how far from where the player
# arrives its spot is at least
SCENES = ('plaza', 'forest', 'lake', 'river')
FROM_ARRIVAL = 36


def spots_for(root, sid, data):
    cell = data['cell']
    looks = [data, *data.get('seasons', {}).values()]
    places = [p for s in looks for p in s.get('places', {}).values()]
    props = [p for s in looks for p in s.get('props', [])]
    boxes = boxes_of(places + props, 3)
    keep_off = [(x, y, 10) for x, y in [tuple(p['spot']) for p in places if 'spot' in p] + [tuple(data['spawn'])]]
    if sid == 'forest':
        keep_off += [((g['at'][0] + len(g['rows'][0]) / 2) * cell, (g['at'][1] + len(g['rows']) / 2) * cell, max(len(g['rows'][0]), len(g['rows'])) * cell / 2 + 14) for g in data.get('grass', [])] + [(data['den'][0], data['den'][1], 80)]
    fronts = []
    for s in looks:
        name = s.get('front')
        if name:
            fronts.append(load_png(os.path.join(root, 'assets', data.get('dir', 'world'), f'{name}.png')))
    walk = data['walk']
    is_open = lambda x, y: 0 <= y // cell < len(walk) and 0 <= x // cell < len(walk[0]) and walk[y // cell][x // cell] == '1'
    core = data.get('core', [0, 0, data['size'][0], data['size'][1]])
    cells = sorted(reachable(walk, cell, data['spawn']))
    sx, sy = data['spawn']
    out = []
    for c, r in cells:
        x, y = c * cell + cell // 2, r * cell + cell // 2
        x0, y0, x1, y1 = x - FOOT, y - H + 1, x - FOOT + W - 1, y
        if not (core[0] + 4 <= x0 and x1 <= core[2] - 4 and core[1] <= y0 and y1 <= core[3]):
            continue
        if not all(is_open(px_, py_) for px_ in range(x0, x1 + 1, 2) for py_ in (y - 3, y)):     # the cart's wheels on open ground
            continue
        if any(a0 < x1 and x0 < a1 and b0 < y1 and y0 < b1 for a0, b0, a1, b1 in boxes):
            continue
        if any(math.hypot(min(max(px_, x0), x1) - px_, min(max(py_, y0), y1) - py_) < d for px_, py_, d in keep_off):
            continue
        if any(f.p[py_][px_][3] for f in fronts for px_ in range(x0, x1 + 1) for py_ in range(y0, y1 + 1) if 0 <= px_ < f.w and 0 <= py_ < f.h):
            continue
        if math.hypot(x - sx, y - sy) < FROM_ARRIVAL:
            continue
        out.append((x, y))
    if not out:
        sys.exit(f'merchant spots: {sid} has no room for a merchant')
    return [min(out, key=lambda q: (math.hypot(q[0] - sx, q[1] - sy), q))]


HEADER = """\
// Where a travelling merchant stands, in each scene: one spot on open ground near where the player arrives,
// with room for its picture clear of every place and picture (js/game/merchant.js).
//
// Written by tools/art/merchantspots.py from the scenes' data: change it there, not here.
"""


def build(root):
    made = {sid: spots_for(root, sid, load(root, GIFT_SCENES[sid][0], GIFT_SCENES[sid][1])) for sid in SCENES}
    body = ',\n'.join(f'    {sid}: {json.dumps([list(p) for p in pts], separators=(",", ":"))}' for sid, pts in made.items())
    with open(os.path.join(root, 'js', 'data', 'merchant-spots.js'), 'w', encoding='utf-8', newline='\n') as f:
        f.write(HEADER + 'export const MERCHANT_SPOTS = {\n' + body + ',\n};\n')
    return 'merchant spots: ' + ', '.join(f'{sid} {len(p)}' for sid, p in made.items())


if __name__ == '__main__':
    print(build(os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))))
