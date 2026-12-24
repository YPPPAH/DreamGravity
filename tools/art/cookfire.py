"""The Campfire window's fire: the River map's campfire (river_props.py campfire()) drawn large, as furnace.py draws the
Mountains' smelter.

A cooking fire in a ring of river stones, two logs crossed in it; a tripod of three poles tied at the top over it, an
iron pot hanging from a chain under the knot, stew in it and a wooden ladle leaning out; the flames licking up round
the pot's belly, steam off the stew, sparks.

    campfire-1..3  burning: three frames of fire for a flicker loop (flames, sparks, steam)
    campfire-hot   the moment a dish goes on: the fire blazing up round the pot, the stew boiling, a cloud of steam

All 120 x 104, clear round them, drawn in the same place so they swap. And for the window:

    campfire-wall   a 32 x 32 tile: the woods behind the fire at night, leaves in clumps, dark
    campfire-plate  an 18 x 18 plate, cut in nine (6 a side) for a CSS border-image: a ring of river stones round ash

    python3 tools/art/cookfire.py [sheet.png]     writes assets/riverwork/<name>.png
"""
import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)

from px import D, FIRE, Img, blend, col, sheet  # noqa: E402
from world import (STEEL, STEEL_D, STEEL_L, STONE, STONE_D, STONE_DD, STONE_L, WOOD, WOOD_D, WOOD_DD, WOOD_L,  # noqa: E402
                   ell, outline, paint, poly, rect, shade, stroke)

W, H = 120, 104
CX = 60                                       # the fire's middle
GROUND = 92                                   # the ring's middle line
APEX = (60, 9)                                # where the poles are tied
IRON, IRON_L, IRON_D, IRON_DD = '#3e3e4a', '#6a6a7a', '#2c2c36', '#1e1e26'
STEW, STEW_L, STEW_D = '#b0702e', '#d89a4a', '#7a4618'
ASH, ASH_D = '#4a4048', '#2e262e'
EMBER, EMBER_L = '#e0402a', '#ff9a3a'
STEAM, STEAM_D = '#eef2f8', '#b8c0d0'
ROPE, ROPE_D = '#d8b878', '#9a7a48'


def _hash(x, y, s=0):
    return ((x * 73856093) ^ (y * 19349663) ^ (s * 83492791)) & 1023


def _line(a, b):
    (x0, y0), (x1, y1) = a, b
    n = max(abs(x1 - x0), abs(y1 - y0), 1)
    return [(round(x0 + (x1 - x0) * i / n), round(y0 + (y1 - y0) * i / n)) for i in range(n + 1)]


# ------------------------------------------------------------------------------------------- the poles
def pole(im, a, b, back=False):
    """A pole 3 wide from a to b: bark, lit on its left, a knot now and then."""
    lo, mid, hi = (WOOD_DD, WOOD_D, WOOD) if back else (WOOD_D, WOOD, WOOD_L)
    pts = _line(a, b)
    for i, (x, y) in enumerate(pts):
        im.put(x - 1, y, hi)
        im.put(x, y, mid)
        im.put(x + 1, y, lo)
        if _hash(i, 3, a[0]) < 40 and 6 < i < len(pts) - 6:
            im.put(x, y, lo)                                  # a knot
            im.put(x - 1, y, mid)


def tripod_back(im):
    """The third pole, behind the fire, its foot hidden in the ring."""
    pole(im, (APEX[0] + 1, APEX[1] + 2), (70, 84), back=True)


def tripod_front(im):
    """The two poles in front, wide apart, their tops crossing over the knot; a rope wound round where they cross."""
    pole(im, (APEX[0] + 6, APEX[1] - 7), (14, 97))
    pole(im, (APEX[0] - 6, APEX[1] - 7), (106, 97))
    for k, y in enumerate(range(APEX[1] - 2, APEX[1] + 3)):              # the rope, round and round
        for x in range(APEX[0] - 3, APEX[0] + 4):
            im.put(x, y, ROPE if (x + k) % 3 else ROPE_D)
    im.put(APEX[0] + 4, APEX[1] + 3, ROPE)                            # its end hanging
    im.put(APEX[0] + 4, APEX[1] + 4, ROPE_D)


# ------------------------------------------------------------------------------------------- the pot
POT = (60, 52, 18, 13)                         # the belly's middle, its half width and half height
RIM_Y = 40


def chain(im):
    """Links from the knot down to the hook, then the pot's handle up to it."""
    for y in range(APEX[1] + 4, 27):
        k = (y - APEX[1]) % 4
        if k in (0, 1):
            im.put(CX, y, STEEL_L if k == 0 else STEEL)
        else:
            im.put(CX - 1, y, STEEL_D)
            im.put(CX + 1, y, STEEL)
    paint(im, {(CX, 27), (CX - 1, 28), (CX + 1, 28), (CX + 1, 29)}, STEEL_L)          # the hook


def handle(im):
    """The pot's handle: a wire arc from its ears to the hook."""
    for t in range(0, 61):
        a = math.pi * t / 60
        x = CX - math.cos(a) * 19
        y = RIM_Y + 1 - math.sin(a) * 11
        im.put(round(x), round(y), STEEL_L if a < math.pi / 2 else STEEL)


def pot(im, hot):
    """The iron pot: a round belly, a thick rim, two ears; stew in it (boiling when hot), a ladle leaning out of it,
    its underside lit by the fire."""
    cx, cy, rx, ry = POT
    belly = ell(cx, cy, rx, ry) - {(x, y) for x in range(0, W) for y in range(0, RIM_Y + 1)}
    for x, y in belly:
        # light from the upper left, a round belly: a highlight band, the fire's red on the underside
        nx, ny = (x + .5 - cx) / rx, (y + .5 - cy) / ry
        v = -nx * .6 - ny * .5
        c = IRON_L if v > .55 else IRON if v > -.2 else IRON_D if v > -.75 else IRON_DD
        if ny > .55:
            c = blend(c, EMBER, .45 if hot else .3)
        if ny > .78:
            c = blend(c, EMBER_L, .4)
        im.put(x, y, c)
    for x, y in ((cx - 12, cy - 6), (cx - 11, cy - 7), (cx - 13, cy - 4), (cx - 10, cy - 8)):
        im.put(x, y, '#9a9aac')                                          # a shine
    # the rim: a thick ring seen from a little above, the stew inside it
    outer = ell(cx, RIM_Y, rx + 2, 4.2)
    inner = ell(cx, RIM_Y, rx - 1, 2.6)
    for x, y in outer - inner:
        im.put(x, y, IRON_L if y < RIM_Y else IRON if y == RIM_Y else IRON_D)
    for x, y in inner:
        im.put(x, y, STEW_L if (y < RIM_Y and _hash(x, y) < 300) else STEW if (x + y) % 5 else STEW_D)
    for x, y in ((cx - 6, RIM_Y), (cx - 5, RIM_Y), (cx + 4, RIM_Y - 1), (cx + 5, RIM_Y - 1)):
        im.put(x, y, '#f0dcc0')                                          # pieces of fish
    for x, y in ((cx - 1, RIM_Y + 1), (cx + 9, RIM_Y), (cx - 11, RIM_Y)):
        im.put(x, y, '#5fb04e')                                          # herbs
    if hot:
        for x, y in ((cx - 9, RIM_Y - 1), (cx + 1, RIM_Y), (cx + 10, RIM_Y - 1), (cx - 3, RIM_Y - 1)):
            paint(im, {(x, y), (x + 1, y)}, STEW_L)
            im.put(x, y - 1, '#f4c070')                                 # bubbles
        paint(im, {(cx + rx + 1, RIM_Y + 2), (cx + rx + 1, RIM_Y + 3), (cx + rx, RIM_Y + 4)}, STEW)    # boiling over
    for ex in (cx - rx - 2, cx + rx + 1):                                # the ears
        paint(im, rect(ex, RIM_Y + 1, ex + 1, RIM_Y + 2), IRON_D)
    # the ladle: its handle leaning out to the right over the rim
    for i, (x, y) in enumerate(_line((cx + 6, RIM_Y), (cx + 17, RIM_Y - 16))):
        im.put(x, y, WOOD_L)
        im.put(x + 1, y, WOOD_D)
    paint(im, {(cx + 17, RIM_Y - 17), (cx + 18, RIM_Y - 17)}, WOOD_D)


# ------------------------------------------------------------------------------------------- the fire
RING = [(i, math.pi * (i / 10)) for i in range(11)]           # (the stones round the ring's front, then its back)


def _stone(im, sx, sy, rx, ry, seed):
    st = ell(sx, sy, rx, ry)
    shade(im, st, STONE, STONE_L, STONE_D, 1, 2)
    for x, y in st:
        if _hash(x, y, seed) < 60:
            im.put(x, y, blend(STONE, STONE_D, .6))
    return st


def stones(back):
    """Half the ring of stones: the back half (behind the fire) or the front half (over its foot)."""
    im = Img(W, H)
    n = 9
    for i in range(n + 1):
        a = math.pi * i / n
        sx, sy = CX + math.cos(a) * 46, GROUND + (-1 if back else 1) * math.sin(a) * 7
        if back and 1 <= i <= n - 1:
            _stone(im, sx, sy - 1, 6.2, 3.6, i + 9)
        elif not back:
            st = _stone(im, sx, sy, 6.6 + (i % 2), 4.2, i)
            if abs(sx - CX) < 34:                                          # (their tops lit by the fire)
                for x, y in st:
                    if (x, y - 1) not in st and (x, y - 2) in st or (x, y - 1) not in st:
                        im.put(x, y, blend(STONE_L, FIRE['n'], .35))
    return outline(im)


def bed(im, frame, hot):
    """The ash in the ring and the embers in it, glowing."""
    for x, y in ell(CX, GROUND, 42, 6):
        im.put(x, y, ASH if (x + y) % 3 else ASH_D)
    for x, y in ell(CX, GROUND - 1, 26, 4):
        v = _hash(x, y, frame + (7 if hot else 0))
        im.put(x, y, FIRE['y'] if v < 90 else EMBER_L if v < 330 else EMBER if v < 700 else '#7a2418')


def logs(im):
    """Two logs crossed in the fire, low: bark, lit on top; burnt black where the fire is, a glowing crack or two in
    the char; their cut ends to the sides showing rings."""
    for a, b, seed in (((30, 97), (86, 84), 1), ((34, 84), (90, 97), 2)):
        body = stroke([a, b], 2.2)
        shade(im, body, WOOD_D, WOOD, WOOD_DD)
        for x, y in body:
            if _hash(x, y, seed) < 90:
                im.put(x, y, WOOD_DD)
            if abs(x + .5 - CX) < 13:                                   # (the burning middle)
                im.put(x, y, '#2a1a18' if (x, y - 1) in body else '#4a3430')
                if _hash(x // 3, y, seed + 5) < 160:
                    im.put(x, y, EMBER_L if _hash(x, y, seed) < 500 else EMBER)
        end = a
        paint(im, ell(end[0], end[1], 2.2, 2.6), '#d8b080')
        im.put(end[0], end[1], '#a87a4a')
        im.put(end[0] - 1, end[1] - 1, '#f0d0a0')


def flames(im, frame, hot):
    """The fire: one body of flame on the logs, its tongues licking up round the pot's belly, each its own lean and
    height each frame. Every pixel is as hot as the tongue it is deepest in; the colours go from white at the heart
    out to deep red at the edges and the tips. Hot: taller and wider, up past the pot's sides."""
    k = 1.4 if hot else 1.0
    sets = {
        1: [(CX, 40, 1, 15), (CX - 14, 28, -4, 10), (CX + 13, 30, 3, 10), (CX - 26, 15, -3, 6), (CX + 25, 17, 4, 6), (CX + 5, 33, 3, 9)],
        2: [(CX, 43, 3, 14), (CX - 13, 31, -2, 10), (CX + 14, 25, 5, 10), (CX - 27, 18, -5, 6), (CX + 26, 13, 2, 6), (CX - 6, 35, -3, 9)],
        3: [(CX, 38, -2, 15), (CX - 15, 25, -5, 10), (CX + 12, 32, 2, 11), (CX - 25, 13, -2, 6), (CX + 27, 19, 5, 6), (CX + 7, 30, 4, 8)],
    }[frame]
    base = GROUND
    for y in range(0, base + 1):
        for x in range(W):
            heat = 0
            for cx, h, lean, w in sets:
                h, w = h * k, w * (1.2 if hot else 1)
                t = (base - y + .5) / h
                if t < 0 or t >= 1:
                    continue
                mid = cx + lean * t ** 1.4
                hw = w * (1 - t) ** .75
                d = abs(x + .5 - mid) / hw
                if d < 1:
                    heat = max(heat, (1 - d) ** .6 * (1 - t * .75))
            if heat <= 0:
                continue
            c = 'W' if heat > .87 else 'y' if heat > .6 else 'n' if heat > .4 else 'r' if heat > .2 else 'R'
            im.put(x, y, FIRE[c])


def sparks(im, frame, hot):
    pts = {
        1: [(38, 50, 'y'), (82, 44, 'W'), (46, 30, 'n'), (90, 60, 'y')],
        2: [(34, 40, 'W'), (86, 52, 'y'), (76, 28, 'n'), (30, 62, 'y')],
        3: [(42, 36, 'y'), (80, 36, 'n'), (88, 46, 'W'), (36, 56, 'n')],
    }[frame]
    if hot:
        pts = pts + [(28, 46, 'W'), (94, 40, 'y'), (40, 22, 'y'), (84, 20, 'W'), (24, 34, 'n'), (98, 30, 'n'), (50, 16, 'W'), (72, 14, 'y')]
    for x, y, c in pts:
        im.put(x, y, FIRE[c])


def steam(im, frame, hot):
    """Wisps off the stew, curling up past the chain; a cloud of it when hot."""
    if hot:
        puff = Img(W, H)
        cloud = set()
        for cx, cy, rx, ry in ((60, 34, 15, 4), (51, 30, 7, 5.5), (61, 28, 8, 6), (70, 31, 6.5, 5), (55, 21, 6.5, 5.5), (65, 20, 6, 5), (72, 24, 4.5, 4)):
            cloud |= ell(cx, cy, rx, ry)
        shade(puff, cloud, STEAM_D, STEAM, '#8e98ac', 2, 2)
        puff = outline(puff, '#5e6880')
        for x in range(W):
            for y in range(H):
                c = puff.get(x, y)
                if c[3]:
                    im.put(x, y, c)
        return
    for x0, y0, ph in ((52, 34, 0), (67, 33, 2)):
        for i in range(10):
            y = y0 - i * 2
            x = x0 + round(math.sin((i + frame * 1.3 + ph) * .9) * 1.6)
            if i < 8 and (i + frame) % 4 != 3:
                im.put(x, y, STEAM if i < 5 else STEAM_D)
                if i % 2:
                    im.put(x, y - 1, STEAM_D)


def campfire(frame=1, hot=False):
    back = Img(W, H)
    tripod_back(back)
    back = outline(back)
    im = Img(W, H)
    im.paste(back)
    im.paste(stones(back=True))
    fire = Img(W, H)
    bed(fire, frame, hot)
    im.paste(outline(fire))
    fl = Img(W, H)
    flames(fl, frame, hot)
    im.paste(fl)
    wood = Img(W, H)
    logs(wood)
    im.paste(outline(wood))
    front = Img(W, H)
    handle(front)
    chain(front)
    pot(front, hot)
    front = outline(front)
    im.paste(front)
    steam(im, frame, hot)
    poles = Img(W, H)
    tripod_front(poles)
    im.paste(outline(poles))
    im.paste(stones(back=False))
    sparks(im, frame, hot)
    return im


# ------------------------------------------------------------------------------------------- the window
LEAVES = ('#0e1a18', '#14261f', '#1b3226', '#22402c', '#2c5236')


def wall():
    """The woods behind the fire at night, a 32 x 32 tile: clumps of leaves, each lit a little on its upper left, the
    dark between them; the clumps wrap round the tile's edges so it tiles."""
    im = Img(32, 32, LEAVES[0])
    clumps = ((6, 7, 7.5), (22, 4, 7), (29, 19, 7.5), (14, 20, 8), (3, 28, 6.5), (20, 31, 6), (12, 10, 4))
    for y in range(32):
        for x in range(32):
            best = None
            for k, (cx, cy, r) in enumerate(clumps):
                for ox in (-32, 0, 32):
                    for oy in (-32, 0, 32):
                        dx, dy = x + .5 - (cx + ox), y + .5 - (cy + oy)
                        d = math.hypot(dx, dy) / r
                        if d < 1 and (best is None or cy + oy > best[1]):
                            best = (k, cy + oy, dx / r, dy / r, d)
            if best is None:
                continue
            _, _, nx, ny, d = best
            v = -nx * .7 - ny * .7 + (_hash(x // 2, y // 2, 5) % 5 - 2) * .18
            tone = 3 if v > .55 else 2 if v > -.15 else 1
            if d > .86:
                tone = 1 if tone > 1 else 0
            im.put(x, y, LEAVES[tone])
            if tone >= 2 and _hash(x, y, 9) < 70:
                im.put(x, y, LEAVES[tone + 1])                             # a leaf catching the light
    return im


def plate():
    """The plate under how many and Cook, 18 x 18, cut in nine (6 a side): river stones round its edge, a dark line
    round them, the ash of the fire inside."""
    im = Img(18, 18)
    fill = rect(3, 3, 14, 14)
    for x, y in fill:
        im.put(x, y, ASH_D if (x + y) % 4 else ASH)
    # stones: a big one in each corner, one in the middle of each side (the corners and sides are each a 6 x 6 cut)
    for sx, sy, rx, ry in ((2.6, 2.6, 2.6, 2.4), (15.4, 2.6, 2.6, 2.4), (2.6, 15.4, 2.6, 2.4), (15.4, 15.4, 2.6, 2.4),
                           (9, 1.9, 3.0, 1.8), (9, 16.1, 3.0, 1.8), (1.9, 9, 1.8, 3.0), (16.1, 9, 1.8, 3.0)):
        st = ell(sx, sy, rx, ry)
        shade(im, st, STONE, STONE_L, STONE_D)
    return outline(im)


def pictures():
    """By file name in assets/riverwork/."""
    out = {f'campfire-{f}.png': campfire(f) for f in (1, 2, 3)}
    out['campfire-hot.png'] = campfire(2, hot=True)
    out['campfire-wall.png'] = wall()
    out['campfire-plate.png'] = plate()
    return out


def build(sheet_path=None):
    made = pictures()
    root = os.path.normpath(os.path.join(HERE, '..', '..', 'assets', 'riverwork'))
    os.makedirs(root, exist_ok=True)
    for name, img in made.items():
        img.save(os.path.join(root, name))
    if sheet_path:
        sheet(list(made.values()), 3, pad=6, labels=[n[:-4] for n in made]).save(sheet_path, 3)
    print(f'cookfire: {len(made)} pictures')
    return made


if __name__ == '__main__':
    build(sys.argv[1] if len(sys.argv) > 1 else None)
