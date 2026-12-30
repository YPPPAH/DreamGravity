"""A loading screen (css/loading-forest.css, tools/art/loading_forest.html): the Forest's tall grass at twilight.

The last light of the day low behind the far wood; two big old oaks frame the view, their crowns over the top corners.
A meadow of tall grass (the Forest's own tufts) runs to the dark wood, and a path goes on into the dark between its
trees. The hero walks up through the grass, in it to the knees; fireflies drift over it, the grass close to us sways.
At the second step the grass ahead rustles and a pair of eyes shines in it; at the third a wild creature (the Forest's
Timber Wolf) springs out at the hero, who turns to it, a "!" over their head (the game's mark, icons.py).

Drawn at 1x into assets/loading/forest/; the page scales it up by whole numbers. Wide layers (the sky, the woods, the
meadow, the grass in front, the fireflies) are tiles that repeat across; the rest are props placed from the middle of
the screen and the hero's ground line. The hero is the game's (herodata.py, the look a new player is given, as the
Road's), the tufts are forest.py's, the firs plaza.py's, the round trees world.py's crowns, the oaks drawn as
bigtrees.py draws its old oak, the fireflies nightlife.py's, the wolf in its card's colours (creatures_earth.py). The
dusk is the world's colours multiplied by a violet blue, as js/ui/night.js does at night, less deep.

    python3 tools/art/loading_forest.py [--preview DIR]      (DIR: zoomed contact sheets to look at)
"""
import math
import os
import random
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)

import forest  # noqa: E402
import herodata  # noqa: E402
import icons  # noqa: E402
import nightlife  # noqa: E402
import plaza  # noqa: E402
from px import D, Img, blend, col, hx, sheet  # noqa: E402
from world import (DIRT, DIRT_D, DIRT_DD, DIRT_L, LEAF, LEAF_D, LEAF_DD, LEAF_L, LEAF_LL, WOOD, WOOD_D, WOOD_DD,  # noqa: E402
                   WOOD_L, crop, crown, edge, ell, flip, outline, paint, poly, rect, shade, strip, stroke)

ROOT = os.path.join(HERE, '..', '..')
LINE = col(D)


# ------------------------------------------------------------------ the dusk's light
DUSK = hx('#8c84c4')                    # what the world is multiplied by at dusk (js/ui/night.js's #4b58a3, not so deep)
GLOW_RIM = hx('#f0a888')                # the last light of the day on an edge turned to it (up, toward the far glow)
SKY_RIM = hx('#9aa0e0')                 # the sky's light on an edge


def dusk(img, k=.75, keep=(), to=DUSK):
    """The picture as the dusk shows it: multiplied by the dusk's blue, `k` of the way. Colours in `keep` stay."""
    keep = {col(c)[:3] for c in keep}
    out = img.copy()
    for y in range(img.h):
        for x in range(img.w):
            c = img.p[y][x]
            if not c[3] or c[:3] in keep:
                continue
            m = tuple(round(c[i] * to[i] / 255) for i in range(3))
            out.p[y][x] = tuple(round(c[i] + (m[i] - c[i]) * k) for i in range(3)) + (c[3],)
    return out


def rim(img, k=.35, c=GLOW_RIM, dirs=((0, -1),), keep=()):
    """Light along the edges that face it (by default: up): those pixels lightened toward its colour."""
    keep = {col(x)[:3] for x in keep}
    out = img.copy()
    for y in range(img.h):
        for x in range(img.w):
            p = img.p[y][x]
            if not p[3] or p[:3] == LINE[:3] or p[:3] in keep:
                continue
            if any(not img.get(x + dx, y + dy)[3] or img.get(x + dx, y + dy)[:3] == LINE[:3] for dx, dy in dirs):
                out.p[y][x] = blend(p, c, k)[:3] + (p[3],)
    return out


def recolour_line(img, c):
    """The dark outline in another colour (things far off: a softer line)."""
    c = col(c)
    out = img.copy()
    for y in range(img.h):
        for x in range(img.w):
            if img.p[y][x][:3] == LINE[:3] and img.p[y][x][3]:
                out.p[y][x] = c[:3] + (img.p[y][x][3],)
    return out


BAYER = ((0, 8, 2, 10), (12, 4, 14, 6), (3, 11, 1, 9), (15, 7, 13, 5))


def wrap_put(im, x, y, c):
    im.put(x % im.w, y, c)


def paste_wrap(dst, src, x, y):
    for dx in (-dst.w, 0, dst.w):
        dst.paste(src, x + dx, y)


# ------------------------------------------------------------------ the hero
# the look a new player is given (as loading_road.py's): short brown hair, a cream top, grey trousers, the teal cape
LOOK = dict(hair='short', hairc='brown', skin='light', top='cream', pants='grey', cape='teal', boots='leather')
HF = (22, 32)                            # a frame of the hero (js/data/hero.js HERO.frame): the feet on row FEET_Y
FEET_Y = 31


def hero_fig(view, legs, dip):
    """One frame of the hero as js/ui/hero.js draws it (the legs from `lift` down, the rest dipping with the step),
    outlined; `view`: 'up' (from behind) or 'side' (facing right)."""
    data, looks = herodata.HERO, herodata.LOOKS
    meta = data['HERO']
    (fw, fh), (padx, pady), lift = meta['frame'], meta['pad'], meta['lift']
    cloth = looks['CLOTHS']
    flesh = {**herodata.tones('sSo', looks['SKINS'][LOOK['skin']]), 'e': D}
    clothes = {**flesh, **herodata.tones('utT', cloth[LOOK['top']]), 'p': cloth[LOOK['pants']][1], 'q': cloth[LOOK['pants']][2],
               **herodata.boot_colours(LOOK['boots']), 'b': '#6b4424', 'g': '#ffd24a'}
    locks = {**herodata.tones('hHd', looks['HAIR_COLOURS'][LOOK['hairc']]), 'r': '#e0455a', 's': flesh['s']}
    body = Img(fw, fh)
    up = dip + lift
    herodata.lay(body, (data['LEGS'].get(view) or data['LEGS']['down'])[legs], clothes, lift)
    herodata.lay(body, data['TORSO'][view], clothes, up)
    herodata.lay(body, data['CAPE'][view], {**herodata.tones('cCD', cloth[LOOK['cape']]), 'g': '#ffd24a'}, up)
    herodata.lay(body, data['HEAD'][view], flesh, up)
    herodata.lay(body, data['HAIR'][LOOK['hair']][view], locks, up)
    fig = Img(fw, fh)
    fig.paste(body, padx, pady)
    return outline(fig)


def hero_lit(fig):
    """The hero in the dusk: a little darker and bluer, the last light along the top of the head and the shoulders."""
    return rim(dusk(fig, .42), .3, GLOW_RIM)


def hero_walk():
    """The hero from behind, walking up into the meadow: js/ui/hero.js's four walking frames, side by side."""
    meta = herodata.HERO['HERO']
    steps = [meta['steps'][i] for i in meta['walk']]
    return strip([hero_lit(hero_fig('up', legs, dip)) for legs, dip in steps])


def hero_turned():
    """The hero turned to the right (to the creature), standing: two frames, breathing (js/ui/hero.js's idle)."""
    meta = herodata.HERO['HERO']
    return strip([hero_lit(hero_fig('side', *meta['steps'][i])) for i in meta['idle']])


def alert():
    """The game's "!" (icons.py's map mark: golden, hopping), its four frames side by side."""
    return icons._alert()


# ------------------------------------------------------------------ the wolf
# The Forest's Timber Wolf (creatures_earth.py timber_wolf: its colours), as the Forest shows a creature: small, from
# the side. Drawn here facing right out of shapes in its own frame, turned for the leap, then flipped to face the hero.
WOLF = dict(G='#7b808c', H='#a7acb6', L='#51545f', W='#d9d5cc', WH='#f4f1ea', WL='#a9a49c', K='#3d3f49')
EYE, EYE_HI = '#ffd24a', '#fff6c8'
NOSE = '#12090c'
MOUTH = '#5a1820'
FANG = '#ffffff'


def _ring(cx, cy, rx, ry, n=20):
    return [(cx + rx * math.cos(2 * math.pi * k / n), cy + ry * math.sin(2 * math.pi * k / n)) for k in range(n)]


def _tf(pts, ang, pivot, move):
    """Points turned by `ang` (radians, down is positive) round `pivot`, then moved."""
    ca, sa = math.cos(ang), math.sin(ang)
    px_, py_ = pivot
    return [(px_ + (x - px_) * ca - (y - py_) * sa + move[0], py_ + (x - px_) * sa + (y - py_) * ca + move[1]) for x, y in pts]


def _limb(pts, r):
    """A leg or a tail as a polygon: the line through the points, `r` wide each side (r may be a list, one per point)."""
    rs = r if isinstance(r, (list, tuple)) else [r] * len(pts)
    left, right = [], []
    for i, (x, y) in enumerate(pts):
        a = pts[max(0, i - 1)]
        b = pts[min(len(pts) - 1, i + 1)]
        dx, dy = b[0] - a[0], b[1] - a[1]
        n = math.hypot(dx, dy) or 1
        nx, ny = -dy / n, dx / n
        left.append((x + nx * rs[i], y + ny * rs[i]))
        right.append((x - nx * rs[i], y - ny * rs[i]))
    return left + right[::-1]


def wolf_parts(pose, gape=0.0):
    """The wolf's parts for a pose, facing right, in its own frame (its paws on row 19 when it stands): [(name, points,
    kind)] back to front; kind: 'far' (the legs and ear beyond: dark), 'fur' (one body, shaded as one), 'pale' (its
    throat and jaw), 'leg' (a near leg: shaded on its own). Poses: 'crouch' (landed, snarling at the hero: head low,
    hackles up, legs braced), 'burst' (out of the grass, rising: forelegs tucked, hind legs pushing off), 'fly'
    (stretched out in the air), 'fall' (coming down: forelegs reaching for the ground, hind legs trailing)."""
    legs = {
        #           far hind (hip, stifle, hock, paw)                     near hind
        'crouch': ([(11.4, 9.6), (13.0, 13.0), (11.0, 15.8), (12.0, 19)], [(8.4, 9.4), (10.2, 13.2), (7.6, 15.8), (8.4, 19)],
                   #  far fore                          near fore
                   [(19.6, 12), (19.2, 15.6), (18.8, 19)], [(22.0, 12), (22.6, 15.6), (23.6, 19)]),
        'burst': ([(10, 11), (7.4, 14), (5.6, 17), (3.4, 18.6)], [(8, 11), (5.4, 13.6), (3.6, 16.4), (1.4, 17.6)],
                  [(19.6, 11.6), (22.6, 14.4), (25.4, 13.6)], [(21.8, 11.6), (24.8, 14.2), (27.8, 12.8)]),
        'fly': ([(10, 10.6), (6.4, 13.4), (3.4, 15.0), (.8, 15.6)], [(8, 10.6), (4.4, 13.2), (1.2, 14.4), (-1.4, 14.6)],
                [(19.6, 11.4), (23.4, 14.2), (26.8, 16.0)], [(21.8, 11.4), (25.8, 14.0), (29.6, 15.4)]),
        'fall': ([(10, 10.6), (6.8, 13.0), (3.8, 14.0), (1.2, 13.8)], [(8, 10.6), (4.8, 12.6), (1.8, 13.0), (-.8, 12.4)],
                 [(19.6, 11.6), (21.0, 15.4), (21.8, 19.0)], [(21.8, 11.6), (23.8, 15.2), (25.2, 18.6)]),
    }[pose]
    tail = {'crouch': [(4.6, 7.2), (1.6, 9.0), (-1.2, 12.0), (-2.4, 14.4)], 'burst': [(4.6, 7.4), (1.2, 8.8), (-1.6, 11.0), (-3.0, 13.0)],
            'fly': [(4.6, 7.2), (1.2, 6.8), (-2.2, 7.0), (-4.6, 7.8)], 'fall': [(4.6, 7.0), (1.4, 5.8), (-1.6, 5.0), (-4.2, 4.8)]}[pose]
    low = pose == 'crouch'                                             # (the head held low, level with the back)
    hy = 8.6 if low else 6.6
    return [
        ('far hind', _limb(legs[0], [1.8, 1.2, .9, .9]), 'far'),
        ('far fore', _limb(legs[2], [1.2, 1.0, .9]), 'far'),
        ('far ear', [(27.4, hy - 2.6), (29.8, hy - 6.6), (30.6, hy - 2.2)], 'far'),
        ('tail', _limb(tail, [1.2, 2.0, 1.9, .9]), 'fur'),
        ('haunch', _ring(8.4, 8.6, 4.8, 4.2), 'fur'),
        ('body', _ring(14.2, 8.0, 8.0, 3.8), 'fur'),
        ('chest', _ring(20.6, 8.8, 4.2, 4.4), 'fur'),
        ('neck', [(17.6, 4.0), (22.6, 3.4), (26.6, hy - 2.0), (26.0, hy + 3.2), (21.0, 12.0)], 'fur'),
        ('hackles', [(14.6, 5.0), (15.6, 3.2), (16.8, 4.4), (17.8, 2.4), (19.0, 4.0), (20.2, 2.2), (21.4, 4.0), (22.6, 3.4),
                     (23.4, 5.0), (19.0, 6.0)] if low else [(16.6, 4.4), (19.0, 3.2), (22.6, 3.0), (24.0, 4.6), (20.0, 5.4)], 'fur'),
        ('head', _ring(27.6, hy, 4.0, 3.3), 'fur'),
        ('muzzle', [(29.4, hy - 1.8), (35.8, hy + .2), (36.2, hy + 1.8), (29.6, hy + 2.2)], 'fur'),
        ('jaw', [(29.2, hy + 2.8), (34.4, hy + 3.6 + gape), (33.8, hy + 4.8 + gape), (29.0, hy + 4.6)], 'pale'),
        ('throat', [(24.0, hy + 1.4), (26.8, hy + 2.6), (25.6, hy + 4.6), (23.6, 12.6), (22.0, 12.8), (22.4, 10.0)], 'pale'),
        ('ear', [(24.8, hy - 2.4), (26.4, hy - 7.0), (28.8, hy - 2.8)], 'fur'),
        ('hind leg', _limb(legs[1], [2.4, 1.5, 1.1, 1.0]), 'leg'),
        ('fore leg', _limb(legs[3], [1.5, 1.2, 1.1]), 'leg'),
    ], hy


def wolf_draw(pose, ang=0.0, size=(44, 26), move=(5, 3), gape=0.0):
    """The wolf in a pose, turned by `ang` (radians, down is positive) round its middle, outlined; the body shaded as
    one (lit along its back from the upper left, dark along its belly), the near legs each on its own, the face: the
    eye shining, the nose, the open mouth and a fang. Facing right."""
    G, H, L, W_, WH, WL, K = (WOLF[k] for k in ('G', 'H', 'L', 'W', 'WH', 'WL', 'K'))
    im = Img(*size)
    parts, hy = wolf_parts(pose, gape)
    pivot = (16, 9)
    spots, fur, pale = {}, set(), set()
    for name, pts, kind in parts:
        body = poly(_tf(pts, ang, pivot, move))
        spots[name] = body
        if kind == 'far':
            shade(im, body, K, L, K)
        elif kind == 'fur':
            paint(im, body, G)
            fur |= body
            pale -= body
        elif kind == 'pale':
            paint(im, body, W_)
            pale |= body
    for x, y in fur - pale:                                             # the body's roundness
        if (x, y - 1) not in fur:
            im.put(x, y, H)
        elif (x - 1, y) not in fur and (x, y - 2) not in fur:
            im.put(x, y, H)
        elif (x, y - 2) not in fur and (x + y) % 2 == 0:
            im.put(x, y, H)
        elif (x, y + 1) not in fur and (x, y + 1) not in pale:
            im.put(x, y, L)
        elif (x, y + 2) not in fur and (x, y + 2) not in pale and (x + y) % 2 == 0:
            im.put(x, y, L)
    for x, y in pale:
        im.put(x, y, WH if (x, y - 1) not in pale and (x, y - 1) not in fur else WL if (x, y + 1) not in pale else W_)
    for x, y in sorted(edge(spots['body'], 0, -1)):                      # the grizzled back: darker flecks along it
        if x % 3 == 1 and (x, y + 1) in spots['body'] and (x, y + 1) not in pale:
            im.put(x, y + 1, L)
    tail = parts[3][1]
    tip = _tf([tail[len(tail) // 2 - 1], tail[len(tail) // 2]], ang, pivot, move)
    tx, ty = (tip[0][0] + tip[1][0]) / 2, (tip[0][1] + tip[1][1]) / 2
    for x, y in spots['tail']:                                          # the tail's dark tip
        if math.hypot(x + .5 - tx, y + .5 - ty) < 2.4:
            im.put(x, y, K if math.hypot(x + .5 - tx, y + .5 - ty) < 1.6 else L)
    for name in ('hind leg', 'fore leg'):                               # the near legs, over the body
        body = spots[name]
        for x, y in body:
            im.put(x, y, H if (x - 1, y) not in body else L if (x + 1, y) not in body else G)
        bottom = max(y for _, y in body)
        for x, y in body:                                               # a line where its back edge crosses the body
            if (x + 1, y) not in body and (x + 1, y) in fur and y < bottom - 1:
                im.put(x + 1, y, K)
        for x, y in body:                                               # the paw
            if y >= bottom - 0 and (x, y) in body:
                im.put(x, y, K)
    out = outline(im)
    at = lambda p: tuple(int(math.floor(v)) for v in _tf([p], ang, pivot, move)[0])
    ex, ey = at((27.8, hy - 1.0))
    out.put(ex, ey, EYE)
    out.put(ex + 1, ey, EYE_HI)
    out.put(ex - 1, ey - 1, D)                                          # a brow, lowered: it means it
    out.put(ex, ey - 1, D)
    for k in range(6):                                                  # the mouth open, between the jaws
        for g in range(1 + int(gape)):
            x, y = at((29.6 + k, hy + 2.6 + k * (.14 + gape * .12) + g))
            if out.get(x, y)[3] and out.get(x, y)[:3] != LINE[:3]:
                out.put(x, y, MOUTH)
    nx, ny = at((35.4, hy + .6))
    for dx, dy in ((0, 0), (-1, 0), (0, 1)):                          # the nose, at the snout's tip
        out.put(nx + dx, ny + dy, NOSE)
    fx, fy = at((33.6, hy + 2.6))                                       # the fangs: one down from the upper jaw, one up
    out.put(fx, fy, FANG)
    fx, fy = at((31.4, hy + 3.2 + gape * .6))
    out.put(fx, fy, FANG)
    return out


def wolf_frames():
    """The wolf's frames, facing left (to the hero): crouched and snarling (two: the jaws opening wider), the leap's three
    (out of the grass rising, stretched out in the air, coming down)."""
    crouch = wolf_draw('crouch')
    crouch2 = wolf_draw('crouch', gape=1.0)
    burst = wolf_draw('burst', -.5, move=(5, 5))
    fly = wolf_draw('fly', -.06, move=(5, 4))
    fall = wolf_draw('fall', .34, move=(5, 2))
    return [flip(f) for f in (crouch, crouch2, burst, fly, fall)]


# ------------------------------------------------------------------ the tall grass
# The Forest's tufts (forest.py TUFTS: blades a pixel or two wide, lit on the left, shaded on the right, a light tip,
# a dark green line round them and between them), drawn here blade by blade so that they can be any size and lean.
TUFT = {k: col(v) for k, v in forest.TUFT_COLS[False].items()}


def tuft_img(h, n, seed, sway=0.0, wide=None, flower=None, thick=None, cols=None):
    """A tuft of tall grass `h` high with `n` blades fanning out of one foot, as the Forest's are; `sway`: how far
    the tips are blown to the right (left if less than 0), in pixels; `flower`: a colour, a flower over it on its own
    stem; `cols`: its colours (o l m s t, as forest.py's; by default the day's). Its foot is the bottom row, its
    middle the middle column."""
    T_ = {k: col(v) for k, v in cols.items()} if cols else TUFT
    rnd = random.Random(seed)
    wide = wide or max(4, int(h * .9))
    thick = thick or (2 if h >= 7 else 1)
    w = wide + 2 * int(abs(sway) + 3) + 6
    im = Img(w, h + 4)
    cx, foot = w // 2, h + 2
    blades = []
    for i in range(n):
        t = (i / (n - 1)) * 2 - 1 if n > 1 else 0                       # -1: the leftmost blade .. 1: the rightmost
        bh = h * (1 - .3 * abs(t) ** 1.5) * rnd.uniform(.75, 1.0)
        x0 = cx + t * wide * .38
        lean = t * wide * .16 + rnd.uniform(-.8, .8)
        blades.append((x0, bh, lean, rnd.random()))
    blades.sort(key=lambda b: -b[1])                                    # the tallest first: the short ones in front
    for x0, bh, lean, r in blades:
        top = int(round(bh))
        pts = []
        for j in range(top + 1):
            k = j / max(1, top)
            x = x0 + lean * k ** 2.2 + sway * k ** 2
            pts.append((int(round(x)), foot - j))
        for j, (x, y) in enumerate(pts):
            k = j / max(1, top)
            im.put(x, y, T_['t'] if j == top else T_['l'] if k > .15 else T_['m'])
            if thick > 1 and k < .7:
                im.put(x + 1, y, T_['s'] if k < .3 else T_['m'])
            elif thick > 1 and k < .85 and r < .5:
                im.put(x + 1, y, T_['m'])
    if flower:
        fx_, fy_ = cx + int(round(sway * .6)), foot - h - 2
        for j in range(h + 1):
            k = j / h
            im.put(int(round(cx + 1 + sway * k * k * .6)), foot - j, T_['m'] if k < .8 else T_['l'])
        for dx, dy in ((0, -1), (-1, 0), (1, 0), (0, 1)):
            im.put(fx_ + 1 + dx, fy_ + dy, flower)
        im.put(fx_ + 1, fy_, blend(flower, '#ffe14a', .5))
    return outline(im, T_['o'])


# ------------------------------------------------------------------ the sky
SKY = ('#151938', '#1a1e44', '#212450', '#2a295a', '#352e62', '#433467', '#553a6b', '#6c416b', '#874866', '#a25262',
       '#bd5f5c', '#d27459', '#e08c5c')
SKY_TOPS = (0, 14, 28, 40, 51, 61, 70, 78, 86, 94, 102, 111, 121)
SKY_H = 140                              # the tile's height: its last row on the horizon (the page's colour above: the first)


def blend_rows(im, y0, above):
    """The first rows of a band dithered into the band above it (an ordered dither, fading over four rows)."""
    for k, share in enumerate((.75, .5, .25, .12)):
        y = y0 + k
        if y >= im.h:
            break
        for x in range(im.w):
            if BAYER[y % 4][x % 4] < share * 16:
                im.p[y][x] = hx(above)


def sky():
    """8 wide: the dusk from the night's blue high up through violet and rose to the last of the day's amber on the
    horizon, a band of each, the rows between dithered."""
    im = Img(8, SKY_H)
    for i, y0 in enumerate(SKY_TOPS):
        y1 = SKY_TOPS[i + 1] if i + 1 < len(SKY_TOPS) else SKY_H
        for y in range(y0, y1):
            for x in range(8):
                im.p[y][x] = hx(SKY[i])
        if i:
            blend_rows(im, y0, SKY[i - 1])
    return im


ST_W, ST_H = 157, 96                     # the first stars' tile (it repeats; its foot some way over the horizon)


def stars():
    """The first stars of the evening: few, small, dim, high up only (none low, where the sky is still light); one
    bright: the evening star."""
    im = Img(ST_W, ST_H)
    rnd = random.Random(17)
    placed = []
    for _ in range(3000):
        if len(placed) >= 16:
            break
        x, y = rnd.randrange(ST_W), rnd.randrange(ST_H - 30)
        if rnd.random() < (y / (ST_H - 30)) * .9:
            continue
        if any(math.hypot(min(abs(x - a), ST_W - abs(x - a)), y - b) < 14 for a, b in placed):
            continue
        placed.append((x, y))
        r = rnd.random()
        wrap_put(im, x, y, hx('#8a8ccc' if r < .6 else '#c8c8f0' if r < .9 else '#fff1c8'))
    return im


EVE = 13                                 # the evening star's picture: a small cross of light, four looks in turn


def evening_star():
    """The evening star, low in the west: a bright point with short arms, twinkling (four frames side by side)."""
    im = Img(EVE * 4, EVE)
    c = EVE // 2
    for f, arm in enumerate((3, 2, 4, 2)):
        ox = f * EVE
        for d in range(1, arm + 1):
            a = '#fff6c8' if d == 1 else '#c8b8e8' if d < arm else '#8a7ab8'
            for dx, dy in ((d, 0), (-d, 0), (0, d), (0, -d)):
                im.put(ox + c + dx, c + dy, a)
        im.put(ox + c, c, '#ffffff')
        if arm >= 3:
            for dx, dy in ((1, 1), (-1, 1), (1, -1), (-1, -1)):
                im.put(ox + c + dx, c + dy, hx('#e8d8f8', 150))
    return im


# ------------------------------------------------------------------ the woods on the horizon
FAR_W, FAR_H = 192, 44                   # the far wood (repeats): its foot on the horizon, its last row
FAR = '#3a2c58'                          # against the glow: a deep violet; its tops lit a little
FAR_TOP = '#5a3c66'


def silhouette(im, shape, body, top=None, side=None):
    for x, y in shape:
        if 0 <= y < im.h:
            c = body
            if top and (x, y - 1) not in shape:
                c = top
            elif side and ((x - 1) % im.w, y) not in shape and ((x, y - 2) not in shape or (x + y) % 2 == 0):
                c = side
            im.p[y][x % im.w] = hx(c)


def fir_shape(cx, foot, tall, seed):
    """A fir's outline (plaza.py's: skirts of boughs one over another), as a set of pixels."""
    f = plaza.fir(seed, tall)
    return {(cx - f.w // 2 + x, foot - f.h + 1 + y) for y in range(f.h) for x in range(f.w) if f.p[y][x][3]}


def round_shape(cx, foot, r, seed):
    """A round tree's outline (world.py's crown on a trunk)."""
    c = crown(seed, r)
    pts = {(cx - c.w // 2 + x, foot - 4 - c.h + y) for y in range(c.h) for x in range(c.w) if c.p[y][x][3]}
    return pts | {(cx + dx, y) for dx in (-1, 0, 1) for y in range(foot - 5, foot + 1)}


def far_wood():
    """The far wood along the horizon, a soft violet against the glow (it repeats): firs and round trees of the
    game's, their tops lit a little by the last light."""
    im = Img(FAR_W, FAR_H)
    rnd = random.Random(8)
    foot = FAR_H - 1
    shape = set()
    x = 2
    while x < FAR_W:
        if rnd.random() < .6:
            shape |= fir_shape(x, foot, rnd.choice((22, 26, 30, 34, 38)), rnd.randint(1, 999))
            x += rnd.randint(7, 12)
        else:
            shape |= round_shape(x, foot, rnd.uniform(8, 11), rnd.randint(1, 999))
            x += rnd.randint(12, 17)
    shape = {(x % FAR_W, y) for x, y in shape if 0 <= y < FAR_H}
    for x in range(FAR_W):                                              # the wood's floor, a band at its foot
        for y in range(FAR_H - 9, FAR_H):
            shape.add((x, y))
    silhouette(im, shape, FAR, FAR_TOP)
    return im


NEAR_W, NEAR_H = 384, 46                 # the near wood (centred, repeating far apart): the way into it in the middle
GATE = 8                                 # half the dark's width where the path goes in, at its foot
NEAR, NEAR_TOP, NEAR_SIDE = '#1d1934', '#3a2a4a', '#2a2240'
DARK_IN, TRUNK_IN = '#07060e', '#13101f' # the dark under the trees where the path goes; trunks in it, further in


def near_wood():
    """The wood the path goes into, dark against the far one: round trees and firs close together, their crowns
    over the way too; under them, where the path goes in, the dark, a trunk or two just seen in it, bushes either
    side."""
    im = Img(NEAR_W, NEAR_H)
    rnd = random.Random(23)
    foot = NEAR_H - 1
    mid = NEAR_W // 2
    shape = set()
    x = mid + 15
    trees = []
    while x < mid + NEAR_W // 2 + 12:                                   # (the right half, then the left, out from the middle)
        trees.append(x)
        x += rnd.randint(9, 16)
    for x in trees + [2 * mid - t for t in trees]:
        tall = rnd.choice((24, 28, 30, 34, 38))
        if rnd.random() < .5:
            shape |= fir_shape(x, foot, tall, rnd.randint(1, 999))
        else:
            shape |= round_shape(x, foot - 2, rnd.uniform(9, 13), rnd.randint(1, 999))
    # over the way: two big round crowns, high, on trunks either side of it
    for cx, cy, r in ((mid - 8, foot - 30, 12), (mid + 9, foot - 28, 11), (mid, foot - 36, 9), (mid, foot - 24, 10)):
        shape |= ell(cx, cy, r, r * .85)
    for side in (-1, 1):
        for y in range(foot - 26, foot + 1):
            for dx in range(-2, 2):
                shape.add((mid + side * (GATE + 2) + dx, y))
    for x in range(mid - 22, mid + 23):                                 # (no far wood through it under the crowns)
        for y in range(foot - 20, foot + 1):
            shape.add((x, y))
    shape = {(x % NEAR_W, y) for x, y in shape if 0 <= y < NEAR_H}
    silhouette(im, shape, NEAR, NEAR_TOP, NEAR_SIDE)
    for x in range(NEAR_W):                                             # undergrowth along its foot, in the trees' shade
        h = 9 + int(2 * math.sin(x * .3) + 1.5 * math.sin(x * .71 + 1))
        d = abs(x + .5 - mid)
        if d < GATE + 7:
            h = 10 + int(3 * (1 - d / (GATE + 7)))                      # (bushes either side of the way)
        for y in range(foot - h, foot + 1):
            im.p[y][x] = hx(NEAR if y > foot - h or (x + y) % 3 else NEAR_SIDE)
    # the way in: the dark under the crowns, its top round, its sides ragged with leaves; the path going on into it
    dark = set()
    tall = 15
    for y in range(foot - tall, foot + 1):
        k = (foot - y) / tall
        hw = GATE * math.sqrt(max(0.0, 1 - k ** 2.2)) + (1 if y > foot - 3 else 0)
        hw += (.8 if (y * 5) % 7 == 0 else 0) - (.8 if (y * 3) % 5 == 0 and y < foot - 4 else 0)
        for x in range(int(mid - hw - 1), int(mid + hw + 2)):
            if abs(x + .5 - mid) <= hw:
                dark.add((x, y))
    for x, y in dark:
        im.p[y][x] = hx(DARK_IN)
    for y in range(foot - 11, foot + 1):                                # a trunk further in, just seen
        if (mid + 4, y) in dark:
            im.p[y][mid + 4] = hx(TRUNK_IN)
    for y in range(foot - 4, foot + 1):                                 # the path, going in, lost in the dark
        w = 1 + (y - (foot - 4)) * .5
        for x in range(int(mid - w), int(mid + w) + 1):
            if (x, y) in dark and (x + y) % (2 if y > foot - 2 else 3) == 0:
                im.p[y][x] = hx('#1c1620')
    for x, y in dark:                                                   # leaves hanging over its edge
        if (x, y - 1) not in dark and (x * 3) % 4 == 0:
            im.p[y][x] = hx(NEAR)
        if ((x - 1, y) not in dark or (x + 1, y) not in dark) and (y * 3 + x) % 4 == 0:
            im.p[y][x] = hx(NEAR)
    return im


# ------------------------------------------------------------------ the meadow and the path
MW, MH = 384, 124                        # the meadow (centred, repeating): from the horizon down; the path in it
GY = 44                                  # the hero's ground line: rows under the horizon
HERO_X = -9                              # where the hero walks: art pixels from the middle
# the tall grass at dusk, by how far off it is (rows under the horizon): the Forest's tufts' parts (o the line round
# them, s m l their blades from shade to light, t the tips) and the ground between them. Far off it sinks into the
# violet air; close to us it is nearly dark; the light left is on the tips, from the sky.
GRASS_AT = (
    (0, dict(o='#2e2648', s='#32294e', m='#362c52', l='#3c3056', t='#46385c', g='#2c2446')),
    (14, dict(o='#1e2036', s='#232840', m='#2a3246', l='#344250', t='#4c5a60', g='#1c1e32')),
    (30, dict(o='#162028', s='#1b2a30', m='#223836', l='#344e44', t='#587658', g='#141b24')),
    (GY, dict(o='#121b22', s='#17262a', m='#1e3432', l='#2e4a3e', t='#557454', g='#10171e')),
    (80, dict(o='#0d141a', s='#111d20', m='#172a28', l='#233c34', t='#3e5c46', g='#0b1116')),
    (MH, dict(o='#0a0f14', s='#0d161a', m='#122020', l='#1a2e2a', t='#2e4838', g='#090d11')),
)
FLOWERS_DUSK = ('#b0708e', '#b8a258', '#9ea4c8', '#c8c8dc')   # forest.py's flowers in the dusk
PATH = ('#5e4c52', '#6e5a5c', '#4c3e48', '#3a3040')          # the path: its middle, worn light, its sides, its edge


def grass_at(r):
    """The grass's colours `r` rows under the horizon (between the ones given)."""
    for (r0, a), (r1, b) in zip(GRASS_AT, GRASS_AT[1:]):
        if r0 <= r <= r1:
            k = (r - r0) / (r1 - r0)
            return {key: '#%02x%02x%02x' % blend(a[key], b[key], k)[:3] for key in a}
    return dict(GRASS_AT[-1][1])


def tuft_h(r):
    """How tall the grass is `r` rows under the horizon (smaller the further off)."""
    return 1.2 + r * .215


def path_at(r):
    """The path's middle and half width `r` rows under the horizon: from the dark in the wood to the hero, bending."""
    k = r / GY
    return MW // 2 + HERO_X * k ** 1.4 + 2.2 * math.sin(k * math.pi) * (1 - k), .9 + r * .17


def meadow():
    """The meadow from the horizon down to us (it repeats across): the Forest's tall grass in rows, small far off and
    taller close to us, a flower here and there; the path in the middle coming out of the wood's dark, worn bare,
    the grass growing over it toward the hero (who walks in it to the knees)."""
    im = Img(MW, MH)
    rnd = random.Random(4)
    for y in range(MH):                                                 # the ground, darker toward us
        g = grass_at(y)['g']
        for x in range(MW):
            im.p[y][x] = hx(g)
    for r in range(0, GY + 6):                                          # the path, worn into the ground
        cx, hw = path_at(r)
        for x in range(int(cx - hw - 2), int(cx + hw + 3)):
            d = abs(x + .5 - cx) / hw
            if d > 1.0 + (.25 if (x * 5 + r * 3) % 4 == 0 else 0):
                continue
            c = PATH[1] if d < .3 else PATH[0] if d < .6 else PATH[2] if d < .9 else PATH[3]
            if r < 6:
                c = blend(c, '#1a1528', .6 - r * .1)                    # (out of the dark)
            im.put(x % MW, r, c)
    # the grass, row by row from far to near: each row over the one behind it
    r = 1.0
    row = 0
    while r < MH + 8:
        h = tuft_h(r)
        y = int(r)
        cols = grass_at(min(MH, y))
        step = max(2.2, h * 1.05)
        x = rnd.uniform(0, step) + (row % 2) * step * .5
        while x < MW + step:
            cx_, hw = path_at(y)
            on_path = y < GY + 6 and abs(x - cx_) < hw + 1.5
            if on_path and y < GY - 8:
                x += step * .6
                continue
            if rnd.random() < .12:                                      # (a gap: the ground shows)
                x += step
                continue
            hh = h * rnd.uniform(.8, 1.15)
            if on_path:
                hh *= .7
            if hh < 3.2:                                                # far off: blades as strokes
                top = int(round(hh))
                for k in range(top + 1):
                    im.put(int(x) % MW, y - k, hx(cols['l'] if k == top else cols['m']))
                if top > 1:
                    im.put((int(x) + 2) % MW, y - top + 1, hx(cols['l']))
                    im.put((int(x) + 2) % MW, y, hx(cols['m']))
            else:
                n = max(3, min(9, int(hh * .5)))
                fl = None
                if 4 < hh < 12 and rnd.random() < .06:
                    fl = blend(rnd.choice(FLOWERS_DUSK), cols['m'], max(0.0, .5 - y / 80))
                t = tuft_img(int(round(hh)), n, rnd.randint(1, 99999), rnd.uniform(-.6, .6), flower=fl, cols=cols)
                paste_wrap(im, t, int(x) - t.w // 2, y + 2 - t.h + 1)
            x += step * rnd.uniform(.8, 1.25)
        r += max(1.2, h * .5)
        row += 1
    return im


# ------------------------------------------------------------------ the creature's patch: rustling, eyes in it
CLUMP = (34, GY - 12)                    # its foot's middle: from the middle of the screen, rows under the horizon
CW, CH = 40, 26
CF = 21                                  # its foot's row in its picture
CLUMP_TUFTS = ((-12, 0, 11), (12, 0, 11), (-6, 1, 15), (6, 1, 14), (0, 2, 16), (-15, 2, 9), (15, 2, 10), (-9, 3, 12),
               (9, 3, 12), (0, 3, 11))


def clump(sway, part=0.0, seed=71, only=None):
    """The patch of taller grass ahead, to the right of the path: tufts close together, each leaning by `sway`
    (rustling); `part`: the tufts in its middle pushed apart (the creature came out through it); `only`: just the
    tufts in front (dy at least that)."""
    im = Img(CW, CH)
    for dx, dy, h in CLUMP_TUFTS:
        if only is not None and dy < only:
            continue
        lean = sway * (1 if dx >= 0 else .8) + (part * (1 if dx > 0 else -1 if dx < 0 else 0))
        cols = dict(grass_at(CLUMP[1] + dy))                            # (its tips catching the last light: it stands up)
        cols['t'] = '#%02x%02x%02x' % blend(cols['t'], GLOW_RIM, .22)[:3]
        cols['l'] = '#%02x%02x%02x' % blend(cols['l'], cols['t'], .35)[:3]
        t = tuft_img(h, max(4, h // 2 + 1), seed * 31 + dx * 7 + dy, lean, cols=cols)
        im.paste(t, CW // 2 + dx - t.w // 2, CF + dy - (t.h - 2))
    return im


def clump_frames():
    """Still (step 1), rustling (three frames, step 2), pushed apart (step 3: the creature is out)."""
    return strip([clump(0), clump(-1.6), clump(1.8), clump(-.6), clump(0, 2.6)])


EYES_W, EYES_H = 17, 9


def eyes():
    """A pair of eyes shining in the grass, narrowed (a predator's, looking at the hero): yellow, white-hot in their
    middles, a glow round them; and shut (a blink)."""
    im = Img(EYES_W * 2, EYES_H)
    shapes = (((0, 0), (1, 0), (1, 1), (2, 1)), ((0, 1), (1, 1), (1, 0), (2, 0)))
    for x0, eye in zip((4, 10), shapes):
        pts = {(x0 + x, 4 + y) for x, y in eye}
        for x, y in pts:                                                # the glow: near and far
            for dx in range(-3, 4):
                for dy in range(-3, 4):
                    d = abs(dx) + abs(dy)
                    q = (x + dx, y + dy)
                    if q in pts or not (0 <= q[0] < EYES_W and 0 <= q[1] < EYES_H):
                        continue
                    a = 110 if d == 1 else 55 if d == 2 and (q[0] + q[1]) % 2 == 0 else 0
                    if a and im.get(*q)[3] < a:
                        im.put(q[0], q[1], hx('#ffd24a', a))
        for k, (x, y) in enumerate(sorted(pts)):
            im.put(x, y, '#fff6c8' if k in (1, 2) else '#ffd24a')
    for x0 in (4, 10):                                                  # shut: a slit
        for x in range(3):
            im.put(EYES_W + x0 + x, 5, hx('#c89a3a', 220))
    return im


# ------------------------------------------------------------------ grass in front of the hero and the creature
SW, SH = 76, 8                           # the strip over their legs (forest.py grass_over, wider): from the hero to it


def grass_strip(sway, seed=5):
    """Tufts in a row over the hero's and the creature's legs, as the game puts its strip over a player's feet."""
    im = Img(SW, SH)
    rnd = random.Random(seed)
    x = 2
    while x < SW - 2:
        h = rnd.choice((5, 6, 6, 7))
        t = tuft_img(h, 4, rnd.randint(1, 9999), sway * rnd.uniform(.7, 1.2), cols=grass_at(GY + 1))
        im.paste(t, x - t.w // 2, SH - t.h + 1)
        x += rnd.randint(5, 7)
    return im


def strip_frames():
    return strip([grass_strip(s) for s in (0, .8, 0, -.8)])


# ------------------------------------------------------------------ the big old trees on either side
# Two old oaks close to us frame the view: drawn as bigtrees.py draws its old oak (a wide crown of leafy clumps lit from
# the upper left, a thick trunk spreading into roots, a dark outline), far bigger, then put in the dusk: almost dark, the
# last light along the edges turned to the middle. Each is three pictures: the crown hanging from the top of the
# screen, the trunk (a tile repeating down: screens are taller or shorter) and its foot, standing in the meadow in
# front of the hero.
TW = 26                                  # the trunk's width (its outline included)
TH = 40                                  # the bark's tile, repeating down
CRW, CRH = 184, 124                      # the crown's picture: the trunk comes out of its foot at TRUNK_AT
TRUNK_AT = 58                            # the trunk's left column in it (the left tree's: the right one is its mirror)
RW_, RH_ = 84, 32                        # the foot's picture: the trunk's foot, roots, grass; the trunk at TRUNK_AT_R
TRUNK_AT_R = 29
ROOTS_Y = 28                             # the row of the foot's picture standing on the meadow's ROOT_ROW
ROOT_ROW = GY + 27                       # (rows under the horizon: in front of the hero)
TREE_DUSK = hx('#3c3c72')
TREE_RIM = hx('#a87890')                 # the glow's light on an edge turned to the middle
SKY_LIT = hx('#7a80c0')                  # the sky's on an edge turned up
BARK = ('#7a5434', '#5a3c24', '#3e2818', '#2a1a10', '#9a6c44')    # ridge, bark, furrow, deep furrow, lit ridge


def bark_at(x, y):
    """The bark's colour at column x (0: the trunk's left edge), row y (repeating every TH): ridges and furrows running
    down it, wandering a little, broken now and then."""
    yy = y % TH
    wav = math.sin(2 * math.pi * yy / TH + x * .9) * .9 + math.sin(4 * math.pi * yy / TH + x * 1.7) * .5
    k = (x + wav) % 5
    if k < 1.0:
        return BARK[3] if (yy + x * 3) % 7 else BARK[2]
    if k < 1.8:
        return BARK[2]
    if k < 3.6:
        return BARK[0] if (yy * 5 + x) % 9 else BARK[1]
    return BARK[1]


def bark_shaded(x, y, w=TW):
    """The bark on a round trunk `w` wide: its sides in shadow."""
    c = bark_at(x, y)
    if x <= 3:
        c = blend(c, BARK[3], .5)
    elif x >= w - 5:
        c = blend(c, BARK[3], .35)
    return c


def ivy(im, x0, y0, y1, phase=0.0):
    """Ivy climbing a trunk: its stem wandering up, a leaf every few rows."""
    for y in range(y0, y1):
        x = x0 + int(round(2 * math.sin(y * .25 + phase)))
        im.put(x, y, LEAF_D)
        if y % 4 == 0:
            for dx, dy in ((1, 0), (2, 0), (1, -1)):
                im.put(x + dx, y + dy, LEAF if dy else LEAF_L)
        elif y % 4 == 2:
            im.put(x - 1, y, LEAF)


def tree_dusk(im, sky=True):
    """A big tree at dusk, drawn as the left one (the right one is it flipped): multiplied by a deep blue, the glow's
    light on its edges toward the middle (its right) and, `sky`, the sky's on its upper edges."""
    out = dusk(im, .94, to=TREE_DUSK)
    out = rim(out, .55, TREE_RIM, dirs=((1, 0),))
    return rim(out, .3, SKY_LIT, dirs=((0, -1),)) if sky else out


def limb(im, pts, r0, r1):
    """A great limb along the points (a curve), `r0` thick at its start, `r1` at its end: bark, lit on its upper side."""
    body = set()
    n = len(pts) - 1
    for i in range(n):
        (x0, y0), (x1, y1) = pts[i], pts[i + 1]
        steps = max(1, int(math.hypot(x1 - x0, y1 - y0) * 2))
        for k in range(steps + 1):
            t = (i + k / steps) / n
            body |= ell(x0 + (x1 - x0) * k / steps, y0 + (y1 - y0) * k / steps, r0 + (r1 - r0) * t)
    for x, y in body:
        c = bark_at(x, y + x // 2)
        if (x, y - 1) not in body or (x, y - 2) not in body:
            c = BARK[4] if (x, y - 1) not in body else BARK[0]
        elif (x, y + 1) not in body or (x, y + 2) not in body:
            c = BARK[3]
        im.put(x, y, c)
    return body


def oak_crown(seed, inner=1):
    """The crown of a big old oak and the top of its trunk, for the left side (`inner` 1: the middle is to its
    right; -1: mirrored, for the right side): great limbs out of the trunk curving up and out, lost in a broad mass of
    leafy clumps that hangs lower at the outer side and reaches in over the sky, leaves hanging from its edge; a
    hollow in the trunk, ivy up it."""
    rnd = random.Random(seed)
    im = Img(CRW, CRH)
    tx = TRUNK_AT + TW // 2                                             # the trunk's middle
    for y in range(64, CRH):                                            # the trunk's top (its outline as the tile's)
        for x in range(1, TW - 1):
            im.put(TRUNK_AT + x, y, bark_shaded(x, y - CRH))
    # the limbs: out of the trunk, curving up and out (in toward the middle the longest)
    limb(im, [(tx + 2, 82), (tx + 16, 66), (tx + 34, 56), (tx + 58, 50), (tx + 80, 48)], 6.5, 2.4)
    limb(im, [(tx - 3, 80), (tx - 14, 66), (tx - 28, 56), (tx - 44, 52)], 6.0, 2.6)
    limb(im, [(tx + 1, 76), (tx + 2, 60), (tx + 6, 44)], 6.0, 3.6)
    limb(im, [(tx + 30, 57), (tx + 40, 44), (tx + 44, 34)], 2.6, 1.6)
    # the hollow and its rim, the ivy
    hollow = ell(tx + 4, 100, 2.8, 4.6)
    for x, y in edge(ell(tx + 4, 100, 4.0, 5.8), 0, -1) | edge(ell(tx + 4, 100, 4.0, 5.8), -1, 0):
        im.put(x, y, BARK[4])
    for x, y in edge(ell(tx + 4, 100, 4.0, 5.8), 0, 1) | edge(ell(tx + 4, 100, 4.0, 5.8), 1, 0):
        im.put(x, y, BARK[2])
    for x, y in hollow:
        im.put(x, y, '#120c10')
    ivy(im, TRUNK_AT + 3, 70, CRH)
    # the leaves: clumps back to front (top to bottom); the mass lower outside, rising toward the middle
    def lower(x):
        d = (x - tx) / 100                                              # 0 at the trunk, 1 a hundred in
        return 64 - 30 * max(0.0, d) ** 1.1 + 18 * min(1.0, max(0.0, -d * 2.5))
    clumps = []
    for _ in range(110):
        x = rnd.uniform(tx - 62, tx + 118)
        low = lower(x)
        y = rnd.uniform(-4, low - 5)
        r = rnd.uniform(7, 12) * (1 - .4 * max(0.0, (x - tx - 60) / 60))
        clumps.append((x, y, r))
    clumps += [(tx + 104, lower(tx + 104) - 2, 6.5), (tx + 114, lower(tx + 114) - 5, 5), (tx + 72, lower(tx + 72), 7.5),
               (tx - 30, lower(tx - 30) - 2, 9), (tx - 50, lower(tx - 50) - 3, 8)]
    clumps += [(tx + 44, 55, 6.5), (tx + 50, 58, 5.0), (tx + 26, 64, 5.5), (tx + 66, 50, 6.0), (tx - 18, 70, 6.5)]
    clumps = [(x, y, r) for x, y, r in clumps if 2 < x - r and x + r < CRW - 3]
    clumps.sort(key=lambda c: c[1])
    whole = set()
    for cx, cy, r in clumps:
        body = ell(cx, cy, r, r * .8)
        whole |= body
        for x, y in body:
            im.put(x, y, LEAF)
        for x, y in body & ell(cx - 1.6, cy - 1.8, r - 2.2, r * .8 - 2.2):
            im.put(x, y, LEAF_L)
        for x, y in edge(body, 1, 1) | edge(body, 0, 1) | edge(body, 1, 0):
            im.put(x, y, LEAF_D)
        for _ in range(3):                                              # leaves catching the light
            a, d = rnd.uniform(3.4, 4.8), rnd.uniform(0, r * .5)
            x, y = int(cx + math.cos(a) * d), int(cy + math.sin(a) * d)
            if (x, y) in body and (x + 1, y) in body:
                im.put(x, y, LEAF_LL)
                im.put(x + 1, y, LEAF_LL)
    for x, y in whole:                                                  # the shade deep under it
        if (x, y + 3) not in whole or ((x, y + 5) not in whole and (x + y) % 2 == 0):
            if im.get(x, y)[:3] != col(LEAF_LL)[:3]:
                im.put(x, y, LEAF_DD)
    # leaves hanging down from its edge here and there, toward the middle
    for x0 in (tx + 14, tx + 38, tx + 55, tx + 71, tx + 90, tx + 109, tx - 22):
        base = max((y for (x, y) in whole if x == x0), default=None)
        if base is None:
            continue
        n = rnd.randint(5, 12)
        for k in range(n):
            x = x0 + int(round(math.sin(k * .7) * 1.2))
            im.put(x, base + k, LEAF_D)
            if k % 2 == 0:
                im.put(x + 1, base + k, LEAF)
            if k % 3 == 1:
                im.put(x - 1, base + k, LEAF_D)
    out = tree_dusk(outline(im))
    return out if inner == 1 else flip(out)


def oak_trunk(inner=1):
    """The trunk under the crown, a tile repeating down (no light along its top: it goes on), the ivy on up it."""
    im = Img(TW, TH)
    for y in range(TH):
        for x in range(1, TW - 1):
            im.put(x, y, bark_shaded(x, y))
    ivy(im, 3, 0, TH)
    for y in range(TH):                                                 # its outline both sides (lit on the inner one)
        im.put(0, y, D)
        im.put(TW - 1, y, D)
    out = tree_dusk(im, sky=False)
    return out if inner == 1 else flip(out)


def oak_foot(seed, inner=1):
    """The trunk's foot: it spreads, and great roots go out from it over the ground and down into it, lit along their
    tops, moss on them; tall grass (the meadow's, there) between them. The trunk goes on above it at TRUNK_AT_R."""
    rnd = random.Random(seed)
    im = Img(RW_, RH_)
    cx = TRUNK_AT_R + TW / 2
    trunk = set()
    for y in range(ROOTS_Y + 1):
        k = max(0.0, (y - 8) / (ROOTS_Y - 8))
        half = TW / 2 - 1 + 7 * k ** 1.8
        for x in range(int(cx - half - 1), int(cx + half + 2)):
            if abs(x + .5 - cx) <= half:
                trunk.add((x, y))
    for x, y in trunk:
        im.put(x, y, bark_shaded(x - TRUNK_AT_R, y) if TRUNK_AT_R < x < TRUNK_AT_R + TW - 1 else bark_at(x, y))
    roots = set()
    for pts, r0, r1 in (([(cx - 9, 15), (cx - 18, 19), (cx - 27, 24), (cx - 34, 29)], 5.0, 1.4),
                        ([(cx - 5, 22), (cx - 12, 25), (cx - 19, 29)], 3.4, 1.0),
                        ([(cx + 9, 14), (cx + 19, 18), (cx + 29, 23), (cx + 38, 29)], 5.4, 1.4),
                        ([(cx + 6, 22), (cx + 13, 26), (cx + 18, 30)], 3.2, 1.0),
                        ([(cx + 1, 24), (cx + 2, 30)], 3.0, 1.6)):
        roots |= limb(im, pts, r0, r1)
    for x, y in roots:                                                  # moss along the roots' tops
        if (x, y - 1) not in roots and (x, y - 1) not in trunk and (x * 5 + y * 3) % 4:
            im.put(x, y, LEAF_D)
            if (x * 3 + y) % 3 == 0:
                im.put(x, y - 1, LEAF_DD)
    ivy(im, TRUNK_AT_R + 3, 0, 14)
    for y in range(RH_):                                                # under the ground: nothing
        if y > ROOTS_Y + 1:
            for x in range(RW_):
                if (x * 7 + y) % 3 or y > ROOTS_Y + 2:
                    im.p[y][x] = (0, 0, 0, 0)
    out = outline(im)
    for y in range(9):                                                  # its top goes on into the trunk: the tile's edges
        for x in range(RW_):
            if not (TRUNK_AT_R <= x < TRUNK_AT_R + TW):
                if out.p[y][x][:3] == LINE[:3] and y < 2:
                    out.p[y][x] = (0, 0, 0, 0)
        out.put(TRUNK_AT_R, y, D)
        out.put(TRUNK_AT_R + TW - 1, y, D)
    out = tree_dusk(out, sky=True)
    tile = oak_trunk(1)
    for y in range(2):                                                  # (its top as the trunk's tile: the trunk goes on)
        for x in range(TW):
            out.p[y][TRUNK_AT_R + x] = tile.p[y][x]
    for x0, h in ((5, 8), (12, 10), (21, 7), (40, 6), (62, 7), (71, 10), (78, 8)):    # the grass between the roots
        t = tuft_img(h, 4, seed * 13 + x0, rnd.uniform(-.6, .6), cols=grass_at(ROOT_ROW))
        out.paste(t, x0 - t.w // 2, ROOTS_Y + 3 - t.h + 1)
    return out if inner == 1 else flip(out)


# ------------------------------------------------------------------ fireflies
FLY_W, FLY_H = 206, 19                   # the fireflies' tile (it repeats across), four frames one under another
SWARMS = ((63, 0, 0), (165, 0, 2))       # where a swarm is in the tile and its turn (centred: left of the hero, right of the patch)


def fireflies():
    """The game's fireflies (nightlife.py: four drifting, one dimming in turn), two swarms along a tile that repeats
    across, each at its own turn, the frames one under another (the page shows them in turn); their light round them
    soft, see-through."""
    ff = nightlife.fireflies()
    im = Img(FLY_W, FLY_H * 4)
    for f in range(4):
        for x, y, turn in SWARMS:
            k = (f + turn) % 4
            for yy in range(nightlife.FH):
                for xx in range(nightlife.FW):
                    c = ff.p[yy][k * nightlife.FW + xx]
                    if not c[3]:
                        continue
                    if c[3] < 255:
                        if ((xx - 11) / 11.5) ** 2 + ((yy - 9) / 9.5) ** 2 > .45:
                            continue
                        c = c[:3] + (46,)
                    im.p[f * FLY_H + y + yy][(x + xx) % FLY_W] = c
    return im


# ------------------------------------------------------------------ the grass close to us
FG_W, FG_H = 180, 48                     # the tall grass in front (it repeats across, its foot on the screen's foot)
FG_C = ('#091012', '#0d1718', '#18302c', '#2a4a3e')   # in the dusk, close: almost dark; its blades' lit edges, tips


def fg_blades(sway):
    """Long blades of the tall grass right in front of us, in clumps, arching outward and swaying by `sway` (one
    frame): nearly black against the meadow, the sky's light along their upper edges; seed heads on a few."""
    im = Img(FG_W, FG_H)
    rnd = random.Random(52)
    shape, lit = set(), set()
    for cx in range(4, FG_W, 15):
        cx += rnd.randint(-4, 4)
        n = rnd.randint(4, 7)
        for i in range(n):
            t = (i / (n - 1)) * 2 - 1
            h = rnd.uniform(16, 44) * (1 - .35 * abs(t))
            lean = t * rnd.uniform(6, 14)
            ph = rnd.uniform(0, 6.3)
            w0 = rnd.choice((1.6, 2.0, 2.4))
            for j in range(int(h) + 1):
                k = j / h
                x = cx + t * 2 + lean * k ** 1.8 + sway * math.sin(ph) * k ** 2 * 2.2 + sway * k ** 2 * 1.6
                ww = max(.5, w0 * (1 - k))
                y = FG_H - 1 - j
                for d in range(int(-ww), int(ww) + 1):
                    shape.add((int(round(x + d)) % FG_W, y))
                lit.add((int(round(x - ww)) % FG_W, y))
            if rnd.random() < .18 and h > 30:                          # a seed head at its tip
                x = cx + t * 2 + lean + sway * 3.8
                for j in range(5):
                    shape.add((int(round(x + (j % 2))) % FG_W, FG_H - 1 - int(h) - j))
                    lit.add((int(round(x - 1 + (j % 2))) % FG_W, FG_H - 1 - int(h) - j))
    for x, y in shape:
        if 0 <= y < FG_H:
            c = FG_C[0] if (x * 3 + y) % 5 else FG_C[1]
            if (x, y) in lit or ((x - 1) % FG_W, y) not in shape:
                c = FG_C[2] if y > FG_H - 30 else FG_C[3]
            im.p[y][x] = hx(c)
    return im


def foreground():
    """Four frames of it, one under another: the blades swaying."""
    im = Img(FG_W, FG_H * 4)
    for f, sw in enumerate((0, 1.0, 0, -1.0)):
        im.paste(fg_blades(sw), 0, f * FG_H)
    return im


# ------------------------------------------------------------------ build
def pictures():
    return {
        'sky': sky(),
        'stars': stars(),
        'eve': evening_star(),
        'far': far_wood(),
        'near': near_wood(),
        'meadow': meadow(),
        'clump': clump_frames(),
        'eyes': eyes(),
        'hero': hero_walk(),
        'turn': hero_turned(),
        'mark': alert(),
        'wolf': strip(wolf_lit()),
        'grass': strip_frames(),
        'crown-l': oak_crown(11, 1),
        'crown-r': oak_crown(29, -1),
        'trunk-l': oak_trunk(1),
        'trunk-r': oak_trunk(-1),
        'foot-l': oak_foot(5, 1),
        'foot-r': oak_foot(9, -1),
        'flies': fireflies(),
        'fore': foreground(),
    }


BURST_AT = (10, -8)                      # the rising frame's place, from the landed one (css/loading-forest.css lf-leap 0%)


def wolf_lit():
    """The wolf's frames in the dusk: a little darker and bluer, its eyes still shining. In the rising one it comes
    up out of the patch: the patch's front tufts over its lower half, nothing of it under their foot."""
    frames = [rim(dusk(f, .38, keep=(EYE, EYE_HI, FANG)), .28, GLOW_RIM, keep=(EYE, EYE_HI, FANG)) for f in wolf_frames()]
    burst = frames[2]
    # the patch's picture in this frame's pixels: the frame's top left is (2 + BURST_AT[0], GY - 22 + BURST_AT[1]) from
    # the middle and the horizon; the patch's is (CLUMP[0] - CW // 2, CLUMP[1] - CF)
    ox = (CLUMP[0] - CW // 2) - (2 + BURST_AT[0])
    oy = (CLUMP[1] - CF) - (GY - 22 + BURST_AT[1])
    foot = oy + CF + 1
    for y in range(max(0, foot), burst.h):
        for x in range(burst.w):
            burst.p[y][x] = (0, 0, 0, 0)
    burst.paste(clump(0, 2.6, only=2), ox, oy)
    for y in range(max(0, foot + 1), burst.h):                          # (only the tufts that are over the wolf's body)
        for x in range(burst.w):
            burst.p[y][x] = (0, 0, 0, 0)
    return frames


def build(root=ROOT):
    out = os.path.join(root, 'assets', 'loading', 'forest')
    os.makedirs(out, exist_ok=True)
    pics = pictures()
    for old in os.listdir(out):
        if old.endswith('.png') and old[:-4] not in pics:
            os.remove(os.path.join(out, old))
    for name, im in pics.items():
        im.save(os.path.join(out, f'{name}.png'))
    total = sum(os.path.getsize(os.path.join(out, f'{n}.png')) for n in pics)
    sizes = ', '.join(f'{n} {im.w}x{im.h}' for n, im in pics.items())
    return f'loading/forest: {len(pics)} pictures, {total} bytes ({sizes})', pics


# ------------------------------------------------------------------ preview
def frame(im, n, w, h, down=False):
    """Frame n of a strip (side by side, or one under another)."""
    return crop(im, 0, n * h, w - 1, n * h + h - 1) if down else crop(im, n * w, 0, n * w + w - 1, h - 1)


def compose(pics, w, h, step, gy=.69, tx=None):
    """The scene put together as css/loading-forest.css does, w x h art pixels, at a step (1-3; step 3 with the wolf
    landed): to look at it whole without a browser."""
    from world import over
    im = Img(w, h, '#151938')
    mid = w // 2
    g = int(h * gy)
    hz = g - GY
    tx = tx if tx is not None else max(52, min(260, mid - 22))
    ct = -24

    def tile(pic, top, off=0, rows=None):
        for y in range(pic.h if rows is None else rows):
            if 0 <= top + y < h:
                for x in range(w):
                    c = pic.p[y][(x - mid + pic.w // 2 + off) % pic.w]
                    if c[3]:
                        im.p[top + y][x] = blend(im.p[top + y][x], c, c[3] / 255)
    for y in range(max(0, hz - 140), max(0, hz)):
        for x in range(w):
            im.p[y][x] = pics['sky'].p[y - (hz - 140)][x % 8]
    tile(pics['stars'], 0, rows=min(pics['stars'].h, max(0, hz - 34)))
    over(im, frame(pics['eve'], 0, 13, 13), mid - 40 - 6, hz - 60 - 6)
    tile(pics['far'], hz - 43)
    tile(pics['near'], hz - 45)
    tile(pics['meadow'], hz)
    for y in range(hz + pics['meadow'].h, h):
        for x in range(w):
            im.p[y][x] = hx('#10141f')
    over(im, frame(pics['clump'], {1: 0, 2: 1, 3: 4}[step], CW, CH), mid + 14, g - 33)
    if step == 2:
        over(im, frame(pics['eyes'], 0, EYES_W, EYES_H), mid + 26, g - 25)
    over(im, frame(pics['hero'] if step < 3 else pics['turn'], 0, *HF), mid - 20, g - 31)
    if step == 3:
        over(im, frame(pics['mark'], 0, 9, 16), mid - 13, g - 40)
        over(im, frame(pics['wolf'], 0, 44, 26), mid + 2, g - 22)
    over(im, frame(pics['grass'], 0, SW, SH), mid - 21, g - 6)
    tile(frame(pics['flies'], 0, FLY_W, FLY_H, True), hz + 4)
    tile(frame(pics['flies'], 0, FLY_W, FLY_H, True), g + 16, off=-FLY_W // 2)
    for side, cx, tx_off, fx in (('l', mid - tx - 84, mid - tx - 26, mid - tx - 55), ('r', mid + tx - 100, mid + tx, mid + tx - 29)):
        for y in range(ct + 124, g - 1):
            for x in range(TW):
                if 0 <= y < h and 0 <= tx_off + x < w:
                    im.p[y][tx_off + x] = pics['trunk-' + side].p[(y - ct - 124) % TH][x]
        over(im, pics['foot-' + side], fx, g - 1)
        over(im, pics['crown-' + side], cx, ct)
    tile(frame(pics['fore'], 0, FG_W, FG_H, True), h - FG_H)
    return im


def preview(out_dir, pics):
    """Contact sheets, zoomed: the props, the oaks put together, the backdrop, and the scene at each step on a
    phone upright, a phone on its side and a computer's screen."""
    from world import over
    os.makedirs(out_dir, exist_ok=True)
    bg = '#4a5a6a'
    def lay(items, cols, bg='#3a3f58'):                                 # a sheet, each on its colour, see-through mixed
        laid = []
        for it in items:
            on = Img(it.w, it.h, bg)
            over(on, it)
            laid.append(on)
        return sheet(laid, cols, bg=bg)
    props = [frame(pics['wolf'], n, 44, 26) for n in range(5)]
    props += [frame(pics['hero'], n, *HF) for n in range(4)] + [frame(pics['turn'], n, *HF) for n in range(2)]
    props += [frame(pics['mark'], n, 9, 16) for n in range(4)] + [frame(pics['eyes'], n, EYES_W, EYES_H) for n in range(2)]
    lay(props, 6, bg=bg).save(os.path.join(out_dir, 'props.png'), 6)
    lay([frame(pics['clump'], n, CW, CH) for n in range(5)] + [frame(pics['grass'], n, SW, SH) for n in range(4)],
          5, bg=hx(grass_at(CLUMP[1])['g'])).save(os.path.join(out_dir, 'grass.png'), 6)
    ts = [tuft_img(hh, n, hh * 7 + n, sw) for hh, n in ((5, 3), (8, 5), (12, 6), (16, 7), (24, 9)) for sw in (-1.5, 0, 1.5)]
    lay(ts, 9, bg='#3a7438').save(os.path.join(out_dir, 'tufts.png'), 6)
    lay([pics['crown-l'], pics['crown-r'], pics['foot-l'], pics['foot-r'], pics['trunk-l'], pics['trunk-r']], 2,
          bg='#151938').save(os.path.join(out_dir, 'oaks.png'), 3)
    lay([frame(pics['fore'], n, FG_W, FG_H, True) for n in range(4)] + [frame(pics['flies'], n, FLY_W, FLY_H, True) for n in range(4)],
          2, bg='#10141f').save(os.path.join(out_dir, 'fore.png'), 3)
    for name, w, h, gy in (('phone', 130, 281, .69), ('land', 422, 195, .74), ('desk', 320, 200, .71)):
        lay([compose(pics, w, h, st, gy) for st in (1, 2, 3)], 3, bg='#000000').save(
            os.path.join(out_dir, 'scene-%s.png' % name), 2)


if __name__ == '__main__':
    said, pics = build()
    print(said)
    if '--preview' in sys.argv:
        preview(sys.argv[sys.argv.index('--preview') + 1], pics)
