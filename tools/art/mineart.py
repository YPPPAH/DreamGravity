"""The Mountains' things, each drawn on its own (tools/art/mountains.py sets them out): the old wooden mine
entrance, the minecart on its rails, big rocks and boulders, the tool shed and the boards, the smelter, the order
board and the mole's scrap cart.

Run on its own it lays them all out, big, on a sheet to look at:  python3 mineart.py <out.png>
"""
import math
import sys

from px import Img, blend, col, lcg, sheet, text
from world import (D, STONE, STONE_D, STONE_DD, STONE_L, GOLD, GOLD_D, GOLD_L, GRASS, GRASS_D, GRASS_L, LEAF, LEAF_D, LEAF_L, ROCK, ROCK_D, ROCK_DD, ROCK_L, STEEL,
                   STEEL_D, STEEL_L, WOOD, WOOD_D, WOOD_DD, WOOD_L, dither, edge, ell, outline, paint, poly, rect, shade)

DARK, DARK_2, DARK_3 = '#07070f', '#110e1a', '#1f1826'          # the tunnel, from deep in to its lip
FLOOR, FLOOR_D = '#4a3a2c', '#33271d'                            # the mine's trodden floor
END, END_L, END_D = '#c99a5e', '#e3bf86', '#8a6236'              # a log's sawn end
RUST, RUST_D = '#8a4a2a', '#5e2f1c'
LAMP, LAMP_L = '#ffb43a', '#fff0a8'


def log_v(im, x0, x1, y0, y1, seed=1, dark=0.0):
    """An upright log (a post): lit on its left, its grain running down, a knot or two."""
    rnd = lcg(seed)
    base, lo, hi, dd = (blend(c, '#140c08', dark) for c in (WOOD, WOOD_D, WOOD_L, WOOD_DD))
    for y in range(y0, y1 + 1):
        for x in range(x0, x1 + 1):
            c = base
            if x == x0:
                c = hi
            elif x == x1:
                c = dd
            elif x == x1 - 1:
                c = lo
            im.put(x, y, c)
    for gx in range(x0 + 1, x1 - 1):                       # the grain: broken lines down the log
        y = y0 + int(next(rnd) * 4)
        while y < y1:
            n = 2 + int(next(rnd) * 5)
            for i in range(n):
                if y + i <= y1 and (gx - x0) % 2 == 1:
                    im.put(gx, y + i, lo)
            y += n + 2 + int(next(rnd) * 4)
    for _ in range(2):                                     # knots
        ky = y0 + 4 + int(next(rnd) * max(1, y1 - y0 - 8))
        kx = x0 + 1 + int(next(rnd) * max(1, x1 - x0 - 2))
        im.put(kx, ky, dd)
        im.put(kx + 1, ky, lo)
        im.put(kx, ky - 1, lo)


def log_h(im, x0, x1, y0, y1, seed=2, ends=True):
    """A lying log (a beam): lit on top, its grain along it, its two sawn ends showing their rings."""
    rnd = lcg(seed)
    for x in range(x0, x1 + 1):
        for y in range(y0, y1 + 1):
            c = WOOD
            if y == y0:
                c = WOOD_L
            elif y == y1:
                c = WOOD_DD
            elif y == y1 - 1:
                c = WOOD_D
            im.put(x, y, c)
    for gy in range(y0 + 2, y1 - 1, 2):
        x = x0 + int(next(rnd) * 5)
        while x < x1:
            n = 3 + int(next(rnd) * 7)
            for i in range(n):
                if x + i <= x1:
                    im.put(x + i, gy, WOOD_D)
            x += n + 3 + int(next(rnd) * 5)
    if ends:
        h = y1 - y0 + 1
        for ex in (x0, x1 - 3):
            face = ell(ex + 2, y0 + h / 2, 2.2, h / 2)
            paint(im, face, END)
            paint(im, {(x, y) for x, y in face if (x - ex - 2) ** 2 / 2 + (y - y0 - h / 2) ** 2 / 2 < 1.4}, END_D)
            paint(im, {(x, y) for x, y in face if y == y0}, END_L)


def lantern_hung(im, x, y, chain=5):
    """A lantern hanging from a hook: its chain, a little iron cap, a glowing glass."""
    for i in range(chain):
        im.put(x, y + i, STEEL_D if i % 2 else STEEL)
    y += chain
    paint(im, rect(x - 2, y, x + 2, y), STEEL_D)
    paint(im, rect(x - 2, y + 1, x + 2, y + 5), LAMP)
    paint(im, rect(x - 1, y + 2, x, y + 3), LAMP_L)
    for yy in (y + 1, y + 5):
        im.put(x - 2, yy, STEEL_D)
        im.put(x + 2, yy, STEEL_D)
    paint(im, rect(x - 1, y + 6, x + 1, y + 6), STEEL_D)


def rails(im, top, bottom, left_top, right_top, left_bot, right_bot, sleeper=WOOD_D, every=4, dark=0.0):
    """Two rails from (left_top, right_top) at `top` widening to (left_bot, right_bot) at `bottom`, on sleepers."""
    for y in range(top, bottom + 1):
        k = (y - top) / max(1, bottom - top)
        lx = round(left_top + (left_bot - left_top) * k)
        rx = round(right_top + (right_bot - right_top) * k)
        if (y - top) % every == every - 1:
            for x in range(lx - 2, rx + 3):
                im.put(x, y, blend(sleeper, '#000000', dark))
        for x, c in ((lx, STEEL_L), (lx + 1, STEEL_D), (rx, STEEL_L), (rx + 1, STEEL_D)):
            im.put(x, y, blend(col(c)[:3] and c, '#000000', dark) if dark else c)


BED, BED_L, BED_D = '#8d8796', '#aaa4b2', '#6a6474'       # the track's gravel


def track(im, top, bottom, gauge_top, gauge_bot, seed=1, every=4, edge_in=None):
    """A railway track from `top` down to `bottom`: its gravel bed (ragged at the sides), wooden sleepers with lit
    tops, two iron rails each lit on its left. The gauge (left rail x, right rail x) goes from `gauge_top` to `gauge_bot`."""
    rnd = lcg(seed)
    for y in range(top, bottom + 1):
        k = (y - top) / max(1, bottom - top)
        lx = round(gauge_top[0] + (gauge_bot[0] - gauge_top[0]) * k)
        rx = round(gauge_top[1] + (gauge_bot[1] - gauge_top[1]) * k)
        a, b = lx - 3 - int(next(rnd) * 3), rx + 4 + int(next(rnd) * 3)
        for x in range(a, b + 1):
            hsh = ((x * 73856093) ^ (y * 19349663)) & 1023
            if (x in (a, b)) and hsh & 1:
                continue
            im.put(x, y, BED_D if hsh < 260 else BED_L if hsh > 900 else BED)
        if (y - bottom) % every == 0:                     # a sleeper: lit on top, dark under
            for x in range(lx - 2, rx + 4):
                im.put(x, y, WOOD_L if (x + y) % 5 else WOOD)
            for x in range(lx - 2, rx + 4):
                im.put(x, y + 1, WOOD_D) if y + 1 <= bottom else None
        for x, c in ((lx, STEEL_L), (lx + 1, STEEL_D), (rx, STEEL_L), (rx + 1, STEEL_D)):
            im.put(x, y, c)


def mine_entrance():
    """The old wooden mine entrance: a tunnel into the mountain held up by a frame of logs (two posts, a beam across,
    knee braces), a second frame deeper in, rails coming out of the dark, a lantern on a chain and the MINE board."""
    w, h = 66, 62
    im = Img(w, h)
    # the hole in the rock, and the dark in it: deepest at the back, a little lighter near the lip
    hole = rect(13, 14, w - 14, h - 1)
    for x, y in hole:
        dx = abs(x - w / 2) / 18
        dy = (h - 1 - y) / 40
        d = max(dx, 1 - dy * 1.4)
        im.put(x, y, DARK if d < .45 else DARK_2 if d < .7 else DARK_3)
    # the floor going in (trodden dirt), darker the deeper
    for y in range(36, h):
        k = (y - 36) / (h - 36)
        span = 9 + k * 9
        for x in range(round(w / 2 - span), round(w / 2 + span) + 1):
            if (x, y) in hole:
                im.put(x, y, blend(FLOOR_D, FLOOR, k) if (x + y) % 3 else blend(DARK_3, FLOOR_D, k))
    # the frame deeper in: dim posts and beam
    for x0 in (20, w - 24):
        log_v(im, x0, x0 + 3, 23, 44, seed=x0, dark=.62)
    log_h(im, 19, w - 20, 20, 23, seed=7, ends=False)
    paint(im, rect(19, 20, w - 20, 23), None) if False else None
    for x, y in rect(19, 20, w - 20, 23):
        r, g, b, a = im.p[y][x]
        im.p[y][x] = (int(r * .4), int(g * .36), int(b * .4), 255)
    # the track going in: a gravel bed with ragged edges, sleepers, the rails a little closer the deeper they go
    # (only a little: the tunnel runs straight in), all of it sinking into the dark
    top = 26
    track(im, top, h - 1, (w // 2 - 9, w // 2 + 8), (w // 2 - 11, w // 2 + 10), seed=3)
    for y in range(top, h):                                # (deep in, it fades into the dark)
        k = min(1, max(.0, (y - top) / 22)) ** 1.3
        for x in range(14, w - 14):
            r, g, b, a = im.p[y][x]
            if a and (x, y) in hole:
                im.p[y][x] = (int(r * (.12 + .88 * k)), int(g * (.12 + .88 * k)), int(b * (.14 + .86 * k)), 255)
    # the front frame: two posts, the beam across them, the braces in the corners
    log_v(im, 8, 14, 13, h - 1, seed=3)
    log_v(im, w - 15, w - 9, 13, h - 1, seed=5)
    for i in range(8):                                     # knee braces, from the posts up to the beam
        for t in range(3):
            im.put(15 + i, 22 - i + t, WOOD if t == 1 else WOOD_L if t == 0 else WOOD_D)
            im.put(w - 16 - i, 22 - i + t, WOOD if t == 1 else WOOD_L if t == 0 else WOOD_D)
    log_h(im, 3, w - 4, 6, 13, seed=11)
    for x in (16, w - 17):                                 # iron bands where the braces meet the beam
        paint(im, rect(x - 1, 14, x + 1, 15), STEEL_D)
    # the MINE board nailed on the beam, a little askew
    board = poly([(21, 1), (w - 21, 2), (w - 21, 8), (21, 7)])
    paint(im, board, '#d9b77a')
    paint(im, {(x, y) for x, y in board if y >= 6 or (x, y + 1) not in board}, '#b08a52')
    paint(im, {(x, y) for x, y in board if (x, y - 1) not in board}, '#ecd3a0')
    text(im, w // 2 - 7, 2, 'MINE', '#4a2a16')
    for x, y in ((22, 3), (w - 22, 4)):
        im.put(x, y, STEEL_D)
    # a lantern on a chain from the beam, at one side of the way in
    lantern_hung(im, w - 22, 14, chain=4)
    # stones at the posts' feet
    for cx, cy, r in ((7, h - 3, 3.2), (11, h - 2, 2.4), (w - 7, h - 3, 3.0), (w - 12, h - 2, 2.2)):
        st = ell(cx, cy, r, r * .75)
        shade(im, st, ROCK, ROCK_L, ROCK_D)
    return outline(im)


def minecart(full=True):
    """A minecart on its wheels, heaped with ore (copper, a little gold)."""
    im = Img(26, 20)
    body = poly([(2, 6), (24, 6), (22, 16), (4, 16)])
    paint(im, body, RUST)
    paint(im, {(x, y) for x, y in body if y >= 14}, RUST_D)
    paint(im, rect(2, 6, 24, 7), STEEL_L)                  # its iron rim
    paint(im, rect(3, 8, 23, 8), STEEL_D)
    for x in (7, 13, 19):                                  # rivets and ribs
        for y in range(9, 15):
            im.put(x, y, RUST_D if y % 2 else '#a85e36')
    for x in (4, 22):
        paint(im, rect(x - 1, 9, x, 15), STEEL_D)
    if full:
        heap = ell(13, 6, 10.5, 4.2)
        heap = {(x, y) for x, y in heap if y <= 6}
        shade(im, heap, ROCK, ROCK_L, ROCK_D)
        for x, y, c in ((7, 4, '#d9822b'), (8, 4, '#f0a24a'), (15, 3, '#d9822b'), (12, 5, GOLD_L), (18, 4, GOLD), (10, 3, '#d9822b'),
                        (20, 5, '#d9822b'), (14, 5, ROCK_DD)):
            im.put(x, y, c)
    for cx in (7, 19):                                     # wheels
        wheel = ell(cx, 17, 2.6, 2.6)
        paint(im, wheel, STEEL_D)
        im.put(cx, 17, STEEL_L)
    return outline(im)


def _stone(im, cx, cy, rx, ry, seed, flat_foot=True, moss=True, ore=None, lumps=11):
    """One faceted stone into `im`: a lumpy outline, its faces lit from the top left in four tones, crisp ridges
    between the faces, moss on its top, maybe a vein glinting in it. Returns its pixels."""
    rnd = lcg(seed)
    pts = []
    for i in range(lumps):
        a = math.pi * 2 * i / lumps
        k = .84 + next(rnd) * .18
        x, y = cx + math.cos(a) * rx * k, cy + math.sin(a) * ry * k
        if flat_foot and math.sin(a) > .35:
            y = min(cy + ry, y + ry * .25)
        pts.append((x, y))
    body = poly(pts)
    if not body:
        return body
    sectors = 5 + int(next(rnd) * 3)
    turn = next(rnd) * math.pi
    offs = [(next(rnd) - .5) * .5 for _ in range(sectors)]
    tones = (ROCK_L, blend(ROCK_L, ROCK, .55), ROCK, ROCK_D, ROCK_DD)
    face = {}
    for x, y in body:
        nx, ny = (x + .5 - cx) / rx, (y + .5 - cy) / ry
        r = min(1, math.hypot(nx, ny))
        sec = int(((math.atan2(ny, nx) + turn) % (2 * math.pi)) / (2 * math.pi) * sectors) if r > .38 else -1
        face[(x, y)] = sec
        v = .5 + nx * .55 + ny * .7 + (offs[sec] if sec >= 0 else -.25) * r
        im.put(x, y, tones[max(0, min(4, int(v * 2.2 + 1.2)))])
    for (x, y), sec in face.items():                     # ridges: where two faces meet, a light line on the lit side
        if (x + 1, y) in face and face[(x + 1, y)] != sec or (x, y + 1) in face and face[(x, y + 1)] != sec:
            r, g, b, _ = im.p[y][x]
            im.put(x, y, blend('#%02x%02x%02x' % (r, g, b), ROCK_L if (x - cx) + (y - cy) < 0 else ROCK_DD, .5))
    top = min(y for _, y in body)
    bottom = max(y for _, y in body)
    for x, y in body:                                    # the foot stands in its own shade
        if bottom - y < 2 and (x, y + 1) not in body:
            im.put(x, y, ROCK_DD)
    if ore:
        c, cl = ore
        x0, y0 = int(cx - rx * .3 + next(rnd) * rx * .3), int(cy - ry * .1)
        for i in range(7):
            p = (x0 + i, y0 + (i * 2) // 3)
            if p in body:
                im.put(*p, c)
                if i % 2 == 0 and (p[0], p[1] - 1) in body:
                    im.put(p[0], p[1] - 1, cl)
    if moss:
        for x, y in body:
            lim = 2 + ((x * 7 + seed) % 3)
            if y - top < lim + 1 and x < cx + rx * .45 and (x, y - lim) not in body:
                im.put(x, y, LEAF if (x + y) % 3 else LEAF_D)
        for x, y in body:
            if (x, y - 1) not in body and x < cx + rx * .45:
                im.put(x, y, LEAF_L)
    return body


def boulder(seed=1, w=30, h=22, moss=True, ore=None):
    """A big rock, faceted, lit from the top left."""
    im = Img(w + 2, h + 2)
    _stone(im, (w + 2) / 2, (h + 2) / 2, w / 2, h / 2, seed, moss=moss, ore=ore)
    return outline(im)


def rock_cluster(seed=1, w=60, h=40, moss=True):
    """A heap of big rocks leant together: a tall one at the back, smaller ones round its foot."""
    rnd = lcg(seed + 50)
    im = Img(w + 2, h + 2)
    parts = [(w * .5, h * .42, w * .27, h * .4), (w * .25, h * .62, w * .2, h * .3), (w * .74, h * .64, w * .22, h * .3),
             (w * .5 + (next(rnd) - .5) * 6, h * .8, w * .16, h * .18)]
    for i, (cx, cy, rx, ry) in enumerate(parts):
        b = _stone(im, cx + 1, cy + 1, rx, ry, seed * 7 + i, moss=moss and i < 3)
        sub = Img(w + 2, h + 2)
        for x, y in b:                                   # each stone outlined against the ones behind it
            sub.p[y][x] = im.p[y][x]
        outline(sub)
        for y in range(h + 2):
            for x in range(w + 2):
                if sub.p[y][x][3] and (x, y) not in b:
                    im.p[y][x] = sub.p[y][x]
    return outline(im)


def standing_stone(seed=1, w=16, h=34):
    """A tall upright crag: narrow, faceted, a little moss at its top."""
    im = Img(w + 2, h + 2)
    _stone(im, (w + 2) / 2, (h + 2) / 2, w / 2, h / 2, seed, lumps=9)
    return outline(im)


def scree(seed=1):
    """A little heap of broken stones, for the foot of the cliff and the rocks."""
    rnd = lcg(seed)
    im = Img(20, 10)
    for _ in range(8):
        cx, cy = 3 + next(rnd) * 14, 4 + next(rnd) * 4
        r = 1.6 + next(rnd) * 1.8
        st = ell(cx, cy, r, r * .8)
        shade(im, st, ROCK, ROCK_L, ROCK_D)
    return outline(im)


ORE = {'copper': ('#d9822b', '#f0a24a'), 'gold': (GOLD, GOLD_L), 'gem': ('#5ec8e8', '#c8f4ff'), 'ruby': ('#d8262e', '#ff8a8a'),
       'coal': ('#2a2630', '#5a5468'), 'iron': ('#b0705a', '#d8a08a')}
PAGE, PAGE_D, INK = '#f4ead2', '#cdbf9c', '#5a4a3a'


PICK = ("..aSSSa..",
        ".aS.w.Sa.",
        "a...w...a",
        "a...w...a",
        "....h....",
        "....w....",
        "....w....",
        "....h....",
        "....w....",
        "....w....",
        "....d....")


def pickaxe(im, x, y, flip=False, head=STEEL, handle=WOOD_L):
    """A pickaxe standing up, its foot at (x, y): a curved iron head over a long handle."""
    hi = blend(head, '#ffffff', .45)
    lo = blend(head, '#000000', .35)
    cols = {'S': hi, 'a': lo, 'w': handle, 'h': WOOD, 'd': WOOD_D}
    top = y - len(PICK) + 1
    for j, row in enumerate(PICK):
        for i, ch in enumerate(row):
            if ch in cols:
                im.put(x - 4 + i, top + j, cols[ch])
    im.put(x, top, head)                                    # the eye the handle goes through
    im.put(x - 1, top, hi)


def shovel(im, x, y):
    for i in range(10):
        im.put(x, y - i, WOOD_L if i % 3 else WOOD)
    paint(im, rect(x - 2, y - 14, x + 2, y - 10), STEEL)
    paint(im, rect(x - 2, y - 14, x - 1, y - 11), STEEL_L)
    im.put(x, y - 15, STEEL_D)
    paint(im, rect(x - 2, y + 1 - 0, x + 2, y + 1) & set(), STEEL)


def ore_lump(im, cx, cy, kind, r=2.2):
    c, cl = ORE[kind]
    st = ell(cx, cy, r, r * .8)
    shade(im, st, ROCK, ROCK_L, ROCK_D)
    im.put(int(cx), int(cy), c)
    im.put(int(cx) - 1, int(cy) - 1 if r > 2 else int(cy), cl)
    if r > 2.4:
        im.put(int(cx) + 1, int(cy), c)


def toolshed(snow=False):
    """The tool shed: an open-fronted lean-to of planks with a sloping roof, pickaxes and shovels hung on its back
    wall, a grindstone at its side, a crate of ore at its front and a board with a crossed pick over it."""
    im = Img(52, 48)
    # the back wall of planks, in its shade
    wall = rect(4, 13, 47, 37)
    paint(im, wall, WOOD_D)
    for x in range(6, 47, 5):
        paint(im, rect(x, 13, x, 37), WOOD_DD)
    paint(im, rect(4, 13, 47, 15), WOOD_DD)
    # tools hung on the wall
    for i, x in enumerate((11, 20, 33, 41)):
        pickaxe(im, x, 31, head=(STEEL, '#c08a4a', STEEL, '#8fd3e6')[i])
    shovel(im, 26, 32)
    # the posts at its front corners and the roof sloping down to the front
    for x in (2, 47):
        paint(im, rect(x, 10, x + 2, 44), WOOD)
        paint(im, rect(x, 10, x, 44), WOOD_L)
        paint(im, rect(x + 2, 10, x + 2, 44), WOOD_DD)
    roof = poly([(0, 6), (52, 6), (52, 13), (0, 13)])
    for x, y in roof:
        im.put(x, y, WOOD_L if (x // 6) % 2 == 0 else WOOD)
    for x in range(0, 52, 6):
        paint(im, rect(x, 6, x, 13), WOOD_D)
    paint(im, rect(0, 13, 51, 13), WOOD_DD)
    paint(im, rect(0, 5, 51, 5), WOOD_DD)
    # the board over the roof: a crossed pick and shovel
    sign = rect(17, 0, 34, 6)
    shade(im, sign, '#e3bf86', '#f2d8a8', '#b08a52')
    im.line(20, 5, 31, 1, STEEL_D)
    im.line(20, 1, 31, 5, WOOD_D)
    paint(im, {(29, 0), (30, 1), (31, 2), (32, 1)} & sign, STEEL)
    # the counter at the front: a plank bench with an anvil-ish block, ore samples
    bench = rect(6, 34, 45, 44)
    shade(im, bench, WOOD, WOOD_L, WOOD_DD)
    for x in (16, 26, 36):
        paint(im, rect(x, 37, x, 44), WOOD_D)
    paint(im, rect(6, 34, 45, 34), WOOD_L)
    for cx, kind in ((11, 'copper'), (15, 'iron'), (40, 'gold')):
        ore_lump(im, cx, 32.5, kind, 2.0)
    anvil = rect(23, 29, 32, 31) | rect(26, 32, 29, 33) | rect(21, 29, 22, 30)
    shade(im, anvil, STEEL, STEEL_L, STEEL_D)
    out = outline(im)
    return _snowy(out, snow)


def _snowy(im, snow):
    if not snow:
        return im
    import winter
    return winter.snowy(im, 2)


def picks_crate(snow=False):
    """The Mining level: a crate full of ore with three pickaxes standing in it, a lamp hung on one, a pile of
    stones at its side."""
    im = Img(28, 32)
    for (x, y, head) in ((7, 19, '#c08a4a'), (13, 17, STEEL), (19, 20, '#8fd3e6')):
        pickaxe(im, x, y, head=head)
    crate = rect(4, 18, 22, 30)
    shade(im, crate, WOOD, WOOD_L, WOOD_DD)
    paint(im, rect(4, 18, 22, 18), WOOD_DD)
    for y in (22, 26):
        paint(im, rect(4, y, 22, y), WOOD_D)
    im.line(5, 29, 21, 19, WOOD_D)
    for cx, kind in ((8, 'copper'), (12, 'coal'), (17, 'gold')):
        ore_lump(im, cx, 18, kind, 2.4)
    for cx, cy, kind in ((24, 28, 'gem'), (25.5, 30, 'copper')):
        ore_lump(im, cx, cy, kind, 2.0)
    lantern_hung(im, 21, 6, chain=2)
    out = outline(im)
    return _snowy(out, snow)


def minelog(snow=False):
    """The Mine log: a notice board under a little roof, what was found pinned to it, a pickaxe over the peak."""
    im = Img(34, 38)
    for x in (5, 27):
        paint(im, rect(x, 10, x + 1, 35), WOOD)
        paint(im, rect(x, 10, x, 35), WOOD_L)
    paint(im, rect(4, 35, 7, 36) | rect(26, 35, 29, 36), WOOD_D)
    roof = poly([(1, 11), (17, 4), (33, 11)])
    shade(im, roof, WOOD, WOOD_L, WOOD_D)
    paint(im, rect(2, 11, 31, 11), WOOD_DD)
    paint(im, rect(4, 13, 29, 29), WOOD_DD)
    paint(im, rect(5, 14, 28, 28), '#c9a56f')
    for (a, b, c, d), tone in (((6, 15, 16, 22), PAGE), ((18, 15, 27, 20), '#e8f2ff'), ((18, 22, 26, 27), PAGE), ((7, 24, 15, 27), '#ffe9b0')):
        paint(im, rect(a, b, c, d), tone)
        paint(im, rect(a, d, c, d), PAGE_D)
        im.put((a + c) // 2, b, '#e0483a')
    ore_lump(im, 11, 18.5, 'gem', 2.6)                     # a gem drawn on the biggest paper
    for y in (17, 19):
        paint(im, rect(19, y, 26 - (y % 3), y), INK)
    for y in (24, 26):
        paint(im, rect(19, y, 25 - (y % 2), y), INK)
    paint(im, rect(8, 25, 14, 25), INK)
    pick = Img(34, 38)
    pickaxe(pick, 17, 10, head=STEEL)
    for y in range(0, 5):
        for x in range(34):
            if pick.p[y][x][3]:
                im.p[y][x] = pick.p[y][x]
    out = outline(im)
    return _snowy(out, snow)


EMBER, EMBER_L, EMBER_D, FIRE_IN = '#ff9a3a', '#ffd76b', '#e0402a', '#26101a'     # the furnace's fire
COAL, COAL_L, COAL_D = '#2a2630', '#5a5468', '#16131c'
COPPER, COPPER_L, COPPER_D = '#d9822b', '#f0a24a', '#8a4a1c'


def _smoke(im, x, y):
    """A wisp of smoke out of a chimney's top at (x, y): grey puffs drifting up and to the right, fading."""
    for i, (dx, dy, r, a) in enumerate(((0, -2, 1.6, 200), (2, -5, 2.0, 170), (4, -8, 2.2, 130), (7, -10, 1.8, 90))):
        for px_, py_ in ell(x + dx, y + dy, r, r * .8):
            if 0 <= px_ < im.w and 0 <= py_ < im.h and not im.p[py_][px_][3]:
                lit = (px_ - x - dx) + (py_ - y - dy) < 0
                c = col('#e4e2ea' if lit else '#b4b0c0')
                im.p[py_][px_] = (c[0], c[1], c[2], a)


def smelter(snow=False):
    """The Smelter: a squat stone furnace built of courses of stones, a beehive top and a chimney at its back with
    a wisp of smoke, an arched mouth glowing with fire (the stones round it warm in its light), a heap of coal with
    a shovel in it on its left, ingots cooling in their mould on a stone at its right."""
    w, h = 54, 50
    im = Img(w, h)
    cx = 26
    # the chimney at the back, right of the top: a stack of stones, its cap a darker slab
    stack = rect(31, 4, 37, 22)
    for x, y in stack:
        row = (y - 4) // 3
        c = STONE_L if x == 31 else STONE_D if x >= 36 else STONE
        if (y - 4) % 3 == 2 or (x + row * 3) % 6 == 0 and 31 < x < 36:
            c = STONE_DD if x >= 35 else STONE_D
        im.put(x, y, c)
    paint(im, rect(30, 2, 38, 4), STONE_D)
    paint(im, rect(30, 2, 37, 2), STONE_L)
    paint(im, rect(32, 3, 36, 3), COAL)                     # the flue's dark
    # the body: straight sides, a beehive dome on top
    body = rect(11, 24, 41, 45) | {(x, y) for x, y in ell(cx, 25, 16.2, 13.5) if y <= 25}
    mouth = (ell(cx, 36, 6.5, 6) | rect(cx - 6, 36, cx + 6, 43)) & rect(0, 0, w, 43)
    arch = (ell(cx, 36, 9.5, 9) | rect(cx - 9, 36, cx + 9, 43)) & rect(0, 0, w, 43)
    for x, y in body:
        # courses of stones, each course 4 high, the joints staggered; lit on the left and on top, dark on the right
        course = (y - 13) // 4
        bx = (x + course * 4) % 8
        nx, ny = (x - cx) / 16, (y - 30) / 16
        v = .55 - nx * .6 - ny * .35
        c = STONE_L if v > .85 else STONE if v > .3 else STONE_D
        if (y - 13) % 4 == 3 or bx == 0:
            c = STONE_D if v > .3 else STONE_DD
        elif (y - 13) % 4 == 0 and bx != 0 and v > .3:
            c = blend(c, STONE_L, .5)                       # each stone's lit top edge
        im.put(x, y, c)
    for x, y in body:                                        # the body's rim: lit left side, dark right side
        if (x - 1, y) not in body:
            im.put(x, y, STONE_L)
        elif (x + 1, y) not in body:
            im.put(x, y, STONE_DD)
    # the mouth's arch of wedge stones, warm in the fire's light
    for x, y in arch - mouth:
        a = math.atan2(y - 36, x - cx)
        seg = (a + math.pi) / (math.pi / 6)
        c = blend(STONE_L, EMBER, .25)
        if y < 36 and abs(seg - round(seg)) < .16:
            c = STONE_D
        elif x - cx > 4:
            c = blend(STONE, EMBER, .25)
        im.put(x, y, c)
    paint(im, {(x, y) for x, y in arch - mouth if (x, y - 1) not in arch}, STONE_L)
    paint(im, mouth, FIRE_IN)
    paint(im, {(x, y) for x, y in mouth if y >= 39}, EMBER_D)
    paint(im, {(x, y) for x, y in mouth if y >= 40 and (x + y) % 2 == 0}, EMBER)
    paint(im, {(x, y) for x, y in mouth if y >= 42 and x % 3 != 0}, EMBER_L)
    for x, y in ((cx - 2, 38), (cx + 1, 37), (cx + 3, 38), (cx - 4, 39), (cx, 36)):   # flames licking up
        im.put(x, y, EMBER_D if y < 38 else EMBER)
    im.put(cx + 1, 38, EMBER_L)
    # the light on the stones round the arch and on the ground before it
    for x, y in body - arch:
        d = math.hypot((x - cx) / 1.1, y - 38)
        if d < 13.5:
            r, g, b, a = im.p[y][x]
            k = .3 * (1 - d / 13.5)
            e = col(EMBER)
            im.p[y][x] = (int(r + (e[0] - r) * k), int(g + (e[1] - g) * k), int(b + (e[2] - b) * k), 255)
    paint(im, rect(cx - 10, 44, cx + 10, 45), STONE_L)          # the hearth's lip
    paint(im, rect(cx - 10, 45, cx + 10, 45), STONE_D)
    paint(im, rect(cx - 6, 44, cx + 6, 44), blend(STONE_L, EMBER_L, .35))
    # an iron door hung open on the mouth's right, a band round the dome
    paint(im, rect(cx + 9, 32, cx + 11, 42), STEEL)
    paint(im, rect(cx + 9, 32, cx + 9, 42), STEEL_L)
    paint(im, rect(cx + 11, 32, cx + 11, 42), STEEL_D)
    for y in (34, 40):
        im.put(cx + 8, y, STEEL_D)
    for x in range(11, 42):
        if (x, 24) in body and (x + 1, 24) in body:
            im.put(x, 24, STEEL_D if x > 30 else STEEL)
        elif (x, 24) in body:
            im.put(x, 24, STEEL_D)
    for x in range(12, 41, 5):
        im.put(x, 24, STEEL_L)
    # the heap of coal on the left, a shovel stuck in it
    for i in range(12):                                       # the shovel's handle, leant on the furnace
        im.put(14 - i // 3, 28 + i, WOOD_L if i % 3 else WOOD)
        im.put(15 - i // 3, 28 + i, WOOD_D)
    paint(im, rect(13, 27, 16, 27), WOOD)
    paint(im, rect(13, 27, 16, 27) & {(13, 27)}, WOOD_L)
    blade = rect(8, 38, 12, 41) | {(9, 42), (10, 42), (11, 42)}
    shade(im, blade, STEEL, STEEL_L, STEEL_D)
    for i, (hx, hy, r) in enumerate(((5, 44.5, 4.2), (10, 45.5, 3.4), (3.5, 46, 3.0), (6.5, 42, 2.8), (12.5, 46.5, 2.2))):
        lump = ell(hx, hy, r, r * .75)
        shade(im, lump, COAL, COAL_L, COAL_D)
        for x, y in lump:
            if (x * 5 + y * 3 + i) % 7 == 0:
                im.put(x, y, '#7a7490')                     # a glint on a lump
    # ingots in their mould, on a flat stone at the right
    slab = rect(42, 43, 53, 47)
    shade(im, slab, STONE, STONE_L, STONE_D)
    paint(im, rect(42, 47, 53, 47), STONE_DD)
    for (x0, y0, c, cl, cd) in ((43, 40, COPPER, COPPER_L, COPPER_D), (49, 40, GOLD, GOLD_L, GOLD_D), (46, 36, STEEL_L, '#e6ecf5', STEEL)):
        bar = rect(x0 + 1, y0, x0 + 3, y0) | rect(x0, y0 + 1, x0 + 4, y0 + 2)       # a bar: narrower on top
        paint(im, bar, c)
        paint(im, rect(x0 + 1, y0, x0 + 3, y0), cl)
        paint(im, rect(x0, y0 + 2, x0 + 4, y0 + 2), cd)
        im.put(x0, y0 + 1, cl)
    out = outline(im)
    out = _snowy(out, snow)
    tall = Img(w, h + 11)                                    # room over the chimney for its smoke
    tall.paste(out, 0, 11)
    _smoke(tall, 34, 12)
    return tall


def orders_board(snow=False):
    """The Order board: a wide board between two posts under a little roof of slate, an ORDERS plank across its
    top, three order papers pinned to it, each with a wax seal (an ingot drawn on the middle one)."""
    w, h = 42, 42
    im = Img(w, h)
    for x in (3, 36):                                         # the posts, sunk in the ground
        paint(im, rect(x, 8, x + 2, h - 2), WOOD)
        paint(im, rect(x, 8, x, h - 2), WOOD_L)
        paint(im, rect(x + 2, 8, x + 2, h - 2), WOOD_DD)
        paint(im, rect(x - 1, h - 2, x + 3, h - 1), WOOD_D)
    # the roof: two slopes of slate, a ridge beam, eaves overhanging the posts
    roof = poly([(0, 11), (8, 3), (34, 3), (42, 11)])
    for x, y in roof:
        row = (y - 3) // 2
        c = '#5f677d' if (x + row * 2) % 5 else '#4a5266'
        if (y - 3) % 2 == 1:
            c = blend(c, '#353b4c', .4)
        if x < 9 and (y - 3) * 1 + x < 14:
            c = blend(c, '#9aa4bc', .3)
        im.put(x, y, c)
    paint(im, rect(7, 2, 35, 3), WOOD)                        # the ridge beam
    paint(im, rect(7, 2, 35, 2), WOOD_L)
    paint(im, rect(0, 11, 41, 11), WOOD_DD)                   # the eaves' shadow line
    paint(im, rect(1, 10, 40, 10), '#7a83a0')
    # the board: planks laid across
    board = rect(2, 14, 39, 35)
    for x, y in board:
        c = WOOD_D if (y - 14) % 5 == 4 else WOOD
        if (y - 14) % 5 == 0:
            c = blend(WOOD, WOOD_L, .5)
        im.put(x, y, c)
    for x, y in ((9, 20), (22, 25), (31, 30), (15, 33)):     # knots
        im.put(x, y, WOOD_DD)
    paint(im, rect(2, 14, 2, 35), WOOD_L)
    paint(im, rect(39, 14, 39, 35), WOOD_DD)
    paint(im, rect(2, 35, 39, 35), WOOD_DD)
    # the ORDERS plank across the top
    plank = rect(7, 12, 34, 18)
    shade(im, plank, '#d9b77a', '#ecd3a0', '#b08a52')
    text(im, 9, 13, 'ORDERS', '#4a2a16')
    for x in (8, 33):
        im.put(x, 15, STEEL_D)
    # three order papers, each its own size and tilt of ink, pinned at the top, a wax seal at the foot
    for (a, b, c, d), tone, seal in (((4, 20, 13, 33), PAGE, '#c0303a'), ((16, 21, 25, 32), '#fff4dc', '#c0303a'), ((28, 20, 37, 34), PAGE, '#7a3a9a')):
        paint(im, rect(a, b, c, d), tone)
        paint(im, rect(c, b + 1, c, d), PAGE_D)
        paint(im, rect(a, d, c, d), PAGE_D)
        im.put(c, b, blend(tone, PAGE_D, .5))
        for i, y in enumerate(range(b + 3, d - 3, 2)):          # lines of ink
            if not (a == 16 and 23 <= y <= 27):
                paint(im, rect(a + 2, y, c - 2 - (i * 3 % 4), y), INK)
        paint(im, rect(a + 3, d - 3, a + 4, d - 2), seal)      # the wax seal
        im.put(a + 3, d - 3, blend(seal, '#ffffff', .45))
        im.put(a + 5, d - 2, seal)
        im.put(a + 2, d - 2, blend(seal, '#000000', .3))
        im.put((a + c) // 2, b, STEEL_D)                      # the pin
        im.put((a + c) // 2, b - 1, '#e0483a')
    # an ore lump drawn on the middle paper (what is wanted)
    paint(im, rect(19, 24, 22, 24), COPPER_L)
    paint(im, rect(18, 25, 23, 26), COPPER)
    paint(im, rect(18, 26, 23, 26), COPPER_D)
    out = outline(im)
    return _snowy(out, snow)


def scrap_cart(snow=False):
    """The Scrap cart: the mole's old wooden hand cart on big spoked wheels, its shafts down on the grass, heaped
    with scrap (stones, a broken pickaxe, a copper pan, a bent length of rail), its side plain planks (no lettering)."""
    w, h = 50, 42
    im = Img(w, h)
    # the far wheel, its rim showing behind the near one
    far = ell(42, 33, 6.6, 6.6)
    paint(im, far, WOOD_DD)
    # the shafts, down to the ground on the left
    for i, x in enumerate(range(0, 14)):
        y = 33 - (x * 9) // 13
        paint(im, rect(x, y, x, y + 1), WOOD if i % 4 else WOOD_L)
        im.put(x, y + 2, WOOD_DD)
    paint(im, rect(0, 33, 1, 35), WOOD_D)
    # the scrap heaped in it (drawn first: the bed's side covers its foot)
    heap = {(x, y) for x, y in ell(27, 21, 16, 7.5) if y <= 22}
    shade(im, heap, '#6c6458', '#8a8070', '#4a4338')
    # a bent length of rail sticking up out of the back
    for i in range(9):
        im.put(37 + i // 3, 15 - i, STEEL_L)
        im.put(38 + i // 3, 15 - i, STEEL_D)
    paint(im, rect(40, 6, 45, 6), STEEL_L)
    paint(im, rect(40, 7, 45, 7), STEEL_D)
    paint(im, rect(45, 6, 45, 7), STEEL)
    # a broken pickaxe: its head, the snapped handle sticking up out of the heap
    for i in range(7):
        im.put(21 - i // 3, 15 - i, WOOD_L if i % 3 else WOOD)
    im.put(19, 8, '#e3bf86')
    paint(im, rect(13, 13, 24, 14), STEEL)
    paint(im, rect(14, 12, 23, 12), STEEL_L)
    im.put(12, 14, STEEL)
    im.put(25, 14, STEEL)
    paint(im, {(12, 15), (25, 15)}, STEEL_D)
    for hx, hy, r in ((17, 18, 2.6), (34, 16.5, 2.8), (26, 17.5, 2.2), (40, 19, 2.0), (22, 20, 2.0), (30, 20, 1.8)):   # stones
        shade(im, ell(hx, hy, r, r * .8), ROCK, ROCK_L, ROCK_D)
    # a copper pan tipped up on the heap: its rim, its hollow, a glint
    pan = ell(29, 13.5, 4.2, 2.8)
    paint(im, pan, COPPER)
    paint(im, ell(29.3, 13.8, 2.8, 1.6), COPPER_D)
    paint(im, {(x, y) for x, y in pan if (x, y - 1) not in pan}, COPPER_L)
    im.put(27, 13, COPPER_L)
    # the cart's bed: a box of planks, iron corners
    bed = rect(9, 20, 44, 30)
    for x, y in bed:
        c = WOOD if (y - 20) % 4 else WOOD_L
        if (y - 20) % 4 == 3:
            c = WOOD_D
        im.put(x, y, c)
    paint(im, rect(9, 20, 44, 20), WOOD_L)
    paint(im, rect(9, 30, 44, 30), WOOD_DD)
    for x in (9, 43):
        paint(im, rect(x, 20, x + 1, 30), STEEL_D)
        im.put(x, 21, STEEL_L)
        im.put(x, 28, STEEL_L)
    # plain planks, no lettering: staggered butt joints, a nail each side of a joint, a knot in the wood
    for y0, y1, xs in ((21, 22, (25,)), (24, 26, (17, 34)), (28, 29, (23,))):
        for jx in xs:
            paint(im, rect(jx, y0, jx, y1), WOOD_DD)
            im.put(jx + 1, y0, WOOD_L)
            im.put(jx - 2, y0 + (1 if y1 - y0 > 1 else 0), STEEL_D)
            im.put(jx + 2, y0 + (1 if y1 - y0 > 1 else 0), STEEL_D)
    paint(im, {(29, 25), (30, 25)}, WOOD_D)                     # the knot, a darker ring with a pale eye
    im.put(28, 25, blend(WOOD, WOOD_D, .5))
    im.put(31, 25, blend(WOOD, WOOD_D, .5))
    paint(im, rect(12, 25, 15, 25), blend(WOOD, WOOD_L, .5))      # a bit of grain
    paint(im, rect(27, 21, 31, 21), blend(WOOD, WOOD_L, .5))
    # the near wheel: an iron tyre, a wooden felloe, eight spokes, a hub; dark under the cart through the spokes
    cx, cy = 35, 33
    rim, hole = ell(cx, cy, 7.6, 7.6), ell(cx, cy, 5.6, 5.6)
    for x, y in hole:
        if y > 30:
            im.put(x, y, '#2a1c14' if (x, y) not in far or (x - cx) < 3 else WOOD_DD)
        elif (x, y) not in bed:
            im.put(x, y, '#2a1c14')
    paint(im, rim - hole, WOOD)
    paint(im, {(x, y) for x, y in rim - hole if (x - cx) + (y - cy) < -4}, WOOD_L)
    paint(im, {(x, y) for x, y in rim - hole if (x - cx) + (y - cy) > 4}, WOOD_D)
    paint(im, {(x, y) for x, y in rim if (x, y + 1) not in rim or (x + 1, y) not in rim and y > cy}, STEEL_D)   # the tyre
    for k in range(8):
        a = k * math.pi / 4
        for r in (1.6, 2.6, 3.6, 4.6):
            im.put(round(cx + math.cos(a) * r), round(cy + math.sin(a) * r), WOOD_L if math.cos(a) + math.sin(a) < 0 else WOOD)
    paint(im, rect(cx - 1, cy - 1, cx + 1, cy + 1), STEEL)
    im.put(cx - 1, cy - 1, STEEL_L)
    im.put(cx + 1, cy + 1, STEEL_D)
    out = outline(im)
    return _snowy(out, snow)


if __name__ == '__main__':
    items = [mine_entrance(), minecart(), minecart(False), boulder(1), boulder(2, 40, 28), boulder(3, 22, 16, ore=('#d9822b', '#f0a24a')),
             boulder(4, 34, 24, moss=False, ore=('#5ec8e8', '#c8f4ff')), scree(1), scree(2), rock_cluster(1), rock_cluster(2, 48, 34), standing_stone(1), toolshed(), picks_crate(), minelog(), toolshed(True), picks_crate(True), minelog(True),
             smelter(), orders_board(), scrap_cart(), smelter(True), orders_board(True), scrap_cart(True)]
    sheet(items, 6, pad=6, bg=GRASS, labels=['entrance', 'cart', 'cart-empty', 'boulder', 'big', 'copper', 'gem', 'scree', 'scree', 'cluster', 'cluster2', 'crag', 'shed', 'level', 'log', 'shed-w', 'level-w', 'log-w',
                                                       'smelter', 'orders', 'scrap', 'smelt-w', 'order-w', 'scrap-w']).save(sys.argv[1], 5)


def _geode(im, cx, cy, r=3.2, split=False):
    """A geode: a round grey stone in a dark rim; split, its face shows a pale rind round purple crystals, a white glint."""
    paint(im, ell(cx, cy, r + .7, r * .85 + .7), '#2a2434')            # (a dark rim: each stone apart from the next)
    st = ell(cx, cy, r, r * .85)
    shade(im, st, '#7a7484', '#a49eb0', '#4a4556')
    if split:
        paint(im, ell(cx, cy, r - 1, (r - 1) * .85), '#e6e0ee')            # the rind, pale
        core = ell(cx, cy, r - 1.9, (r - 1.9) * .85)
        shade(im, core, '#8a4fc8', '#c89af0', '#4a2a7a')
        im.put(int(cx) - 1, int(cy) - 1, '#ffffff')
        im.put(int(cx) + 1, int(cy), '#c89af0')


def geode_cutter(snow=False):
    """The geode cutter: a miner in a yellow hard hat with its lamp, standing behind a block of stone on a stump; on the
    block a geode split open (purple crystals) beside a whole one, the hammer; a chisel stood up; a basket of whole
    geodes at the front; a little board on a stick with a split geode painted on it."""
    import merchants
    from world import crop, hero_sheet
    hero = crop(hero_sheet('red'), 0, 0, 15, 21)
    hero = merchants._lower(hero)
    for x, y in rect(2, 0, 13, 4):                                   # (the hood's top goes under the hat)
        hero.put(x, y, (0, 0, 0, 0))
    paint(hero, ell(7.5, 4, 5, 3.2) - rect(0, 5, 15, 9), GOLD)       # the hard hat's dome
    paint(hero, rect(4, 1, 7, 1), GOLD_L)
    paint(hero, rect(2, 5, 13, 5), GOLD_D)                            # its brim
    paint(hero, rect(6, 2, 8, 3), '#fff6c8')                         # the lamp on its front
    hero.put(7, 2, '#ffffff')
    hero = outline(hero)
    im = Img(48, 34)
    im.paste(hero, 15, 0)
    # the stump and the block on it, in front of the miner's legs
    stump = rect(16, 25, 31, 32)
    shade(im, stump, WOOD, WOOD_L, WOOD_DD)
    paint(im, rect(16, 25, 31, 25), '#d8a868')
    for x in (20, 26):
        paint(im, rect(x, 27, x, 32), WOOD_D)
    block = rect(12, 19, 35, 24)
    shade(im, block, STONE, STONE_L, STONE_D)
    paint(im, rect(12, 19, 35, 19), STONE_L)
    _geode(im, 19, 16.5, 4.6, split=True)                             # split open on the block
    _geode(im, 27, 17, 3.2)                                           # and a whole one
    # the hammer lying on the block's right end
    paint(im, rect(30, 17, 35, 18), WOOD_L)
    paint(im, rect(33, 14, 35, 18), STEEL)
    paint(im, rect(33, 14, 35, 14), STEEL_L)
    # the chisel stood up at its left
    paint(im, rect(10, 12, 10, 17), STEEL_L)
    paint(im, rect(10, 18, 10, 21), WOOD)
    # the basket of whole geodes at the front left
    basket = rect(1, 26, 13, 32)
    shade(im, basket, '#a8703e', '#d09a5e', '#5a3820')
    for y in (28, 30):
        paint(im, rect(1, y, 13, y), '#7a4a2c')
    for cx, cy in ((4, 24.5), (10, 24.5), (7, 22)):
        _geode(im, cx, cy, 2.4)
    # the board on its stick at the right, a split geode painted on it
    paint(im, rect(42, 19, 43, 33), WOOD_D)
    sign = rect(37, 7, 47, 18)
    shade(im, sign, WOOD_L, '#e3bf86', WOOD)
    _geode(im, 42, 12.5, 3.6, split=True)
    out = outline(im)
    return _snowy(out, snow)
