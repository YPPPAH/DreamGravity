"""What can be shaken on each map (foraging: js/game/forage.js): every tree, bush and stone a scene marks
with `shake` that a player can walk up to, and where they stand to shake it.

It reads what the scenes' builds wrote (js/data/outpost.js, plaza.js, forest-scene.js, lake.js) and writes
js/data/shake-spots.js. build.py runs it after the scenes; it can also run alone:

    python3 tools/art/shakespots.py
"""
import json
import math
import os
import sys

from giftspots import load, reachable

# scene: (data file, its export, how far (pixels) the nearest open ground may be from a thing's foot). The
# outpost's trees stand past its clearing, so they are shaken from the nearest ground.
SCENES = {
    'forest': ('forest-scene.js', 'FOREST', 12),
    'lake': ('lake.js', 'LAKE', 14),
    'river': ('river.js', 'RIVER', 14),
    'outpost': ('outpost.js', 'OUTPOST', 34),
    'plaza': ('plaza.js', 'PLAZA', 28),
    'mountains': ('mountains.js', 'MOUNTAINS', 16),           # (the corner clump's back firs stand behind the paving's edge)
}
KINDS = ('tree', 'bush', 'rock')
# how many of each kind there must be at least: the slots of T.forage (js/data/tuning.js) need that many
LEAST = {'forest': {'tree': 60, 'bush': 60, 'rock': 51}, 'lake': {'tree': 8, 'bush': 5, 'rock': 4}, 'river': {'tree': 20, 'bush': 8, 'rock': 4},
         'outpost': {'tree': 6, 'bush': 4}, 'plaza': {'tree': 6}, 'mountains': {'tree': 6, 'bush': 4, 'rock': 4}}


def spots_for(sid, data):
    _, _, far = SCENES[sid]
    cell = data['cell']
    seen = reachable(data['walk'], cell, data['spawn'])
    out = {k: [] for k in KINDS}
    for p in data.get('props') or data['seasons']['normal']['props']:          # (the Lake and the Plaza keep theirs by season)
        kind = p.get('shake')
        if not kind:
            continue
        fx, fy = p['at'][0] + p['size'][0] // 2, p['base']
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
            out[kind].append((fx, fy, best[1], best[2]))
    for kind, least in LEAST[sid].items():
        if len(out[kind]) < least:
            sys.exit(f'shake spots: {sid} has {len(out[kind])} {kind}s to shake, {least} at least were wanted')
    # in order across the map, top to bottom, so each slot (every n-th one) spreads over all of it
    return {k: sorted(v, key=lambda q: (q[1] // 40, q[0])) for k, v in out.items() if v}


HEADER = """\
// What can be shaken on each map (foraging: js/game/forage.js): for each kind (tree, bush, rock), every one
// a player can walk up to, as [x, y, standX, standY]: its foot (where it meets the ground: the prop of that
// kind whose middle of the bottom that is) and the open ground a player shakes it from.
//
// Written by tools/art/shakespots.py from the scenes' data: change it there, not here.
"""


def build(root):
    made = {sid: spots_for(sid, load(root, name, export)) for sid, (name, export, _) in SCENES.items()}
    body = ',\n'.join(f'    {sid}: {{\n' + ',\n'.join(f'        {k}: {json.dumps([list(q) for q in v], separators=(",", ":"))}' for k, v in kinds.items()) + ',\n    }'
                      for sid, kinds in made.items())
    with open(os.path.join(root, 'js', 'data', 'shake-spots.js'), 'w', encoding='utf-8', newline='\n') as f:
        f.write(HEADER + 'export const SHAKE_SPOTS = {\n' + body + ',\n};\n')
    return 'shake spots: ' + ', '.join(f'{sid} ' + ' '.join(f'{len(v)} {k}' for k, v in kinds.items()) for sid, kinds in made.items())


if __name__ == '__main__':
    here = os.path.dirname(os.path.abspath(__file__))
    print(build(os.path.normpath(os.path.join(here, '..', '..'))))
