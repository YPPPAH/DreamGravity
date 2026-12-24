"""Where night life's own things are (js/game/nightlife.js, T.night.life): the moonleaf that may grow in the Forest
at night, and the lamps the moths go round on the Plaza and in the outpost.

It reads what the scenes' builds wrote (js/data/forest-scene.js, plaza.js, outpost.js) and writes
js/data/night-spots.js. build.py runs it after the scenes; it can also run alone:

    python3 tools/art/nightspots.py
"""
import json
import math
import os
import sys

from giftspots import load, reachable, boxes_of
from px import lcg

# moonleaf: how many spots, how far apart at least (art pixels), how far round every picture they keep
LEAF = {'want': 30, 'apart': 90, 'margin': 4}
# the lamps the moths go round, by scene: (data file, its export, the lamps' pictures (without -snow, -winter), how far
# (pixels) the nearest open ground may be from a lamp's foot)
LAMPS = {
    'plaza': ('plaza.js', 'PLAZA', 'streetlamp', 24),
    'outpost': ('outpost.js', 'OUTPOST', 'lantern', 30),
}
# where in a lamp's picture its light is (parts of its width and height): the moths' middle
GLASS = {'streetlamp': (0.5, 0.27), 'lantern': (0.72, 0.25)}
LEAST = {'plaza': 8, 'outpost': 4}
plain = lambda sprite: sprite.replace('-snow', '').replace('-winter', '')


def leaf_spots(data):
    """Open ground in the Forest anyone can walk to, clear of every picture, the tall grass (a plant in it is not
    seen), the boss's stones and where the player comes in; apart from each other, spread over the whole wood."""
    cell = data['cell']
    looks = [data, *data.get('seasons', {}).values()]
    places = [p for s in looks for p in s.get('places', {}).values()]
    props = [p for s in looks for p in s.get('props', [])]
    boxes = boxes_of(places + props, LEAF['margin'])
    keep_off = [(p['spot'][0], p['spot'][1], 30) for p in places if 'spot' in p] + [(data['spawn'][0], data['spawn'][1], 40)]
    keep_off += [((g['at'][0] + len(g['rows'][0]) / 2) * cell, (g['at'][1] + len(g['rows']) / 2) * cell, max(len(g['rows'][0]), len(g['rows'])) * cell / 2 + 10)
                 for g in data.get('grass', [])] + [(data['den'][0], data['den'][1], 80)]
    core = data['core']
    walk = data['walk']
    rnd = lcg(sum(map(ord, 'moonleaf')) * 31 + 7)
    out = []
    for c, r in sorted(sorted(reachable(walk, cell, data['spawn'])), key=lambda _: next(rnd)):
        x, y = c * cell + cell // 2, r * cell + cell // 2
        if not (core[0] + 12 <= x <= core[2] - 12 and core[1] + 12 <= y <= core[3] - 12):
            continue
        # (on a square whose neighbours two deep are open too: never squeezed against a trunk or a wall)
        if any(walk[r + dr][c + dc] != '1' for dc in range(-2, 3) for dr in range(-2, 3)
               if 0 <= r + dr < len(walk) and 0 <= c + dc < len(walk[0])):
            continue
        if any(x0 <= x <= x1 and y0 <= y <= y1 for x0, y0, x1, y1 in boxes):
            continue
        if any(math.hypot(x - px_, y - py_) < d for px_, py_, d in keep_off):
            continue
        if any(math.hypot(x - ox, y - oy) < LEAF['apart'] for ox, oy in out):
            continue
        out.append((x, y))
        if len(out) >= LEAF['want']:
            break
    if len(out) < LEAF['want'] * 0.6:
        sys.exit(f'night spots: the Forest has room for {len(out)} moonleaf only, {LEAF["want"]} were wanted')
    # in order across the wood, top to bottom, so tonight's (every n-th spot: js/game/nightlife.js) spread over all of it
    return sorted(out, key=lambda q: (q[1] // 80, q[0]))


def lamp_spots(sid, data):
    """Each lamp of a scene (in any season: the same places), as [x, y, standX, standY]: its light, where the moths go
    round, and the open ground by its foot where the player stands to catch one."""
    _, _, sprite, far = LAMPS[sid]
    cell = data['cell']
    seen = reachable(data['walk'], cell, data['spawn'])
    looks = [data, *data.get('seasons', {}).values()]
    lamps = {}
    for s in looks:
        for p in s.get('props', []):
            if plain(p.get('sprite', '')) == sprite:
                lamps[tuple(p['at'])] = p
    out = []
    for p in lamps.values():
        gx, gy = GLASS[sprite]
        x, y = round(p['at'][0] + p['size'][0] * gx), round(p['at'][1] + p['size'][1] * gy)
        fx, fy = p['at'][0] + p['size'][0] / 2, p['base']
        best = None
        for c, r in seen:
            sx, sy = c * cell + cell // 2, r * cell + cell // 2
            d = math.hypot(sx - fx, sy - fy)
            if d > far:
                continue
            score = d + (6 if sy < fy - 2 else 0)       # in front of it, if that is about as near
            if best is None or score < best[0]:
                best = (score, sx, sy)
        if best:
            out.append((x, y, best[1], best[2]))
    if len(out) < LEAST[sid]:
        sys.exit(f'night spots: {sid} has {len(out)} lamps to reach, {LEAST[sid]} at least were wanted')
    return sorted(out, key=lambda q: (q[1] // 40, q[0]))


HEADER = """\
// Where night life's own things are (js/game/nightlife.js, T.night.life), the same for every player:
//   MOONLEAF_SPOTS   where moonleaf may grow in the Forest at night, [x, y]: open ground anyone can walk to, clear of
//                    every picture, the tall grass and the boss's stones, far apart, in order top to bottom
//   MOTH_LAMPS       the lamps the moths go round, by map, [x, y, standX, standY]: the lamp's light (the moths' middle)
//                    and the open ground by its foot where the player stands to catch one
//
// Written by tools/art/nightspots.py from the scenes' data: change it there, not here.
"""


def build(root):
    leaves = leaf_spots(load(root, 'forest-scene.js', 'FOREST'))
    lamps = {sid: lamp_spots(sid, load(root, name, export)) for sid, (name, export, *_rest) in LAMPS.items()}
    flat = lambda pts: json.dumps([list(p) for p in pts], separators=(',', ':'))
    body = ('export const MOONLEAF_SPOTS = {\n    forest: ' + flat(leaves) + ',\n};\n'
            + 'export const MOTH_LAMPS = {\n' + ''.join(f'    {sid}: {flat(pts)},\n' for sid, pts in lamps.items()) + '};\n')
    with open(os.path.join(root, 'js', 'data', 'night-spots.js'), 'w', encoding='utf-8', newline='\n') as f:
        f.write(HEADER + body)
    return f'night spots: forest {len(leaves)} moonleaf, ' + ', '.join(f'{sid} {len(p)} lamps' for sid, p in lamps.items())


if __name__ == '__main__':
    print(build(os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))))
