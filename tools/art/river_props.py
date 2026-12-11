"""The River's small life and things: the fisher otters (ten skins), a fish basket, a bottle with a letter,
a leaping fish, the old fisher's hut in the woods with the fisher himself and his cooking fire, a beaver dam
with its beaver, and a dig spot (marked with an X, then dug).

Drawn like river.py, with the outpost's tools (world.py): a dark outline, light from the upper left, the same
colours. Every function returns an Img with a clear background; a strip is its frames side by side, all as
wide as each other. Snow (`snow=True`) is laid on with winter.snowy, as river.py does.

    python3 tools/art/river_props.py        # a preview of everything: build/preview/river-props.png
"""
import math
import os

import winter
from px import D, FIRE, Img, blend, col, lcg, sheet
from world import (DIRT, DIRT_D, DIRT_DD, DIRT_L, GOLD, GOLD_D, GOLD_L, LEAF, LEAF_D, LEAF_L, STEEL, STEEL_D, STEEL_L,
                   STONE, STONE_D, STONE_DD, STONE_L, WATER_L, WOOD, WOOD_D, WOOD_DD, WOOD_L, _flame, crop, ell, grid, hero_sheet,
                   outline, paint, poly, rect, shade, strip)

WAKE, WAKE_D = '#f2fbff', '#a8dcf0'          # the white of broken water, and its shadow

# ------------------------------------------------------------------ the otters
SKINS = ['brown', 'sandy', 'grey', 'dark', 'spotted', 'straw_hat', 'albino', 'fisher_cap', 'golden', 'river_spirit']
# skin: fur, its light, its dark, belly and muzzle, nose, eye, outline
FUR = {
    'brown':        ('#8a5a34', '#b07a48', '#5e3a20', '#d8b48a', '#2a1a14', D, D),
    'sandy':        ('#c49a5e', '#dcb87a', '#94703e', '#f2e0b8', '#3a2418', D, D),
    'grey':         ('#7c7a84', '#a4a2ac', '#56545e', '#d6d2da', '#26242c', D, D),
    'dark':         ('#4e3628', '#6e5038', '#30201a', '#a8886a', '#140c0a', D, D),
    'spotted':      ('#a6784a', '#c8965e', '#74502e', '#ecd4aa', '#2a1a14', D, D),
    'straw_hat':    ('#8a5a34', '#b07a48', '#5e3a20', '#d8b48a', '#2a1a14', D, D),
    'albino':       ('#ece6e0', '#ffffff', '#c4b8b4', '#ffffff', '#f08aa0', '#c0304a', '#4a3440'),
    'fisher_cap':   ('#6e5a46', '#927a60', '#4a3a2c', '#cfbea0', '#1e1612', D, D),
    'golden':       (GOLD, GOLD_L, GOLD_D, '#fff0a8', '#6a4208', '#4a2a06', '#4a2a06'),
    'river_spirit': ('#74d0ee', '#d0f8ff', '#3a8ec4', '#f0fdff', '#1a4a7a', '#ffffff', '#123a62'),
}
SPOT = '#4e2e16'
STRAW, STRAW_L, STRAW_D, BAND = '#e0b84a', '#f4d878', '#a8862e', '#c8382a'
CAP, CAP_L, CAP_D = '#2f4a78', '#4a6aa0', '#1a2a48'
GLOW = ('#8fe8ff', '#4fb8e0')


def _fur(skin):
    return FUR[skin]


def _finish(im, skin, seed=0):
    """The outline in the skin's colour; a golden otter's glints, a river spirit's glow."""
    out = outline(im, _fur(skin)[6])
    if skin == 'golden':
        body = [(x, y) for y in range(out.h) for x in range(out.w) if out.p[y][x][3] and out.p[y][x][:3] == col(GOLD_L)[:3]]
        rnd = lcg(5 + seed)
        for _ in range(2):
            if body:
                x, y = body[int(next(rnd) * len(body))]
                out.put(x, y, '#ffffff')
    if skin == 'river_spirit':
        out = _glow(out, seed)
    return out


def _glow(im, seed=0):
    """A soft blue light round a shape: a see-through ring outside its outline, motes drifting near it."""
    out = Img(im.w, im.h)
    solid = {(x, y) for y in range(im.h) for x in range(im.w) if im.p[y][x][3]}
    for y in range(im.h):
        for x in range(im.w):
            if (x, y) in solid:
                continue
            near = min((abs(x - sx) + abs(y - sy) for sx, sy in solid if abs(x - sx) <= 2 and abs(y - sy) <= 2), default=9)
            if near == 1:
                out.p[y][x] = col(GLOW[0])[:3] + (90,)
    out.paste(im)
    rnd = lcg(31 + seed * 7)
    for _ in range(2):                                                   # a mote or two of light drifting up off it
        x, y = int(next(rnd) * im.w), int(next(rnd) * im.h * .5)
        if (x, y) not in solid and not out.p[y][x][3]:
            out.p[y][x] = col('#e0faff')[:3] + (220,)
    return out


def _hat_side(im, skin, hx, hy):
    """A hat on a head seen from the side, facing right; (hx, hy) is the top of the head."""
    if skin == 'straw_hat':
        paint(im, rect(hx - 3, hy, hx + 3, hy), STRAW_D)                 # the brim
        paint(im, rect(hx - 3, hy - 1, hx + 3, hy - 1), STRAW)
        paint(im, rect(hx - 1, hy - 3, hx + 1, hy - 2), STRAW)           # the crown
        im.put(hx - 1, hy - 3, STRAW_L)
        paint(im, rect(hx - 1, hy - 2, hx + 1, hy - 2), BAND)
    elif skin == 'fisher_cap':
        paint(im, rect(hx - 2, hy - 1, hx + 1, hy), CAP)
        paint(im, rect(hx - 1, hy - 2, hx, hy - 2), CAP_L)
        im.put(hx - 2, hy - 1, CAP_L)
        paint(im, rect(hx + 2, hy, hx + 3, hy), CAP_D)                   # the short peak, forward


def _pal(skin):
    base, light, dark, cream, nose, eye, line = _fur(skin)
    return {'B': col(base), 'L': col(light), 'D': col(dark), 'C': col(cream), 'c': blend(cream, dark, .35), 'N': col(nose),
            'E': col(eye), 'P': blend(dark, line, .35), 'S': col(SPOT)}


def _draw(im, rows, pal_, ox=0, oy=0):
    for y, row in enumerate(rows):
        for x, ch in enumerate(row):
            if ch != '.':
                im.put(ox + x, oy + y, pal_[ch])


# The walking otter, facing right, 22 x 14: long and low, its head up past a dip at the neck, a pale muzzle and
# throat, the thick tail tapering back to the left (the body seven rows, laid at y 4, a row higher in the air),
# and short legs under it: a lolloping walk.
_WALK_BODY = (
    "................DLL...",
    ".......LLLLLLLLLBBBBL.",
    ".....LLBBBBBBBBBBBEBBN",
    "...LLBBBBBBBBBBBBBCCCc",
    "LLLBBBBBBBBBBBBBBCCc..",
    ".DDDDDBBBBBBBBBBCCC...",
    "......DDcccccccDDc....",
)
_WALK_LEGS = (
    (0, (".....BD.......DB......", "....PP.......PP.......")),
    (-1, ("....DB.........BD.....", "...PP...........PP....")),
    (0, ("......DB.....BD.......", "......PP.....PP.......")),
    (0, (".....DBB....DBB.......", ".....PP.....PP........")),
)
_WALK_SPOTS = ((9, 2), (10, 2), (13, 3), (7, 4), (8, 4), (11, 5), (14, 4))


def _otter_side(skin, f):
    """One walking frame, 22 x 14: the otter facing right, its feet on y 12."""
    p = _pal(skin)
    im = Img(22, 14)
    lift, legs = _WALK_LEGS[f]
    top = 4 + lift
    _draw(im, legs, p, 0, top + 7)
    _draw(im, _WALK_BODY, p, 0, top)
    if skin == 'spotted':
        for x, y in _WALK_SPOTS:
            im.put(x, top + y, SPOT)
    _hat_side(im, skin, 17, top)
    return _finish(im, skin, f)


def otter_walk(skin):
    """4 frames, 22 x 14: walking along on land, facing right."""
    return strip([_otter_side(skin, f) for f in range(4)])


_SWIM = (
    "...........DLL..",
    "..........LBBBL.",
    ".........LBBBEBN",
    "....LLL..BBBBCCC",
    ".LL.BBBBBBBBBCC.",
)


def otter_swim(skin):
    """4 frames, 16 x 14: swimming at the surface, facing right: head and back above the water (on y 10), a white
    wake round it and trailing behind."""
    p = _pal(skin)
    frames = []
    sea = 10
    for f in range(4):
        im = Img(16, 14)
        bob = (0, 0, 1, 1)[f]
        _draw(im, _SWIM, p, 0, 5 + bob)
        if skin == 'spotted':
            for x, y in ((5, 9), (6, 9), (9, 9)):
                im.put(x, y + bob, SPOT)
        _hat_side(im, skin, 12, 5 + bob)
        for x in range(16):
            for y in range(sea, 14):
                im.clear(x, y)
        out = outline(im, _fur(skin)[6])
        for x in range(16):                                              # under the water: nothing, not even the outline
            for y in range(sea, 14):
                out.clear(x, y)
        # the wake: white where it breaks the water, a ripple before its nose, two lines trailing back
        for x in range(2, 15):
            if (x + f) % 5:
                out.put(x, sea, WAKE)
        out.put(15, sea - (1 if f % 2 else 0), WAKE_D)
        for k in range(5):
            out.put(3 - k * 2 + f % 2, sea + 1, WAKE if k < 2 else WAKE_D)
        for k in range(3):
            out.put(12 - k * 4 - (f % 2) * 2, sea + 1, WAKE_D)
        out.put(1 - f % 2, sea + 2, WAKE_D)
        if skin == 'river_spirit':
            out = _glow(out, f)
        elif skin == 'golden':
            out.put((6, 7, 8, 7)[f], 8 + bob, '#ffffff')
        frames.append(out)
    return strip(frames)


_SIT = (
    "................",
    "......DD........",
    ".....LLLLD......",
    "....LLBBBBB.....",
    "....LBBBBEBB....",
    "....BBBBBBBCN...",
    ".....BBBBBCCC...",
    "......BBBCCc....",
    ".....LBBBCCC....",
    "....LBBBBCCCC...",
    "....BBBBBBCCC...",
    "....BBBBBBCCC...",
    "...LBBBBBBBCB...",
    ".LLBBBBBBBBBD...",
    "LBDD.DBBBBBDPP..",
    ".D....DDDD......",
)


def otter_fish(skin):
    """4 frames, 24 x 16: sitting up on the bank, holding a rod out to the right, the line going down off the right
    edge. Frames 3-4: a tug: the rod bent down, the line taut, the otter leaning back."""
    p = _pal(skin)
    frames = []
    for f in range(4):
        im = Img(24, 16)
        tug = f >= 2
        lean = -1 if tug else 0
        for y, row in enumerate(_SIT):                                   # leaning back: the top half a pixel left
            dx = lean if y <= 8 else 0
            for x, ch in enumerate(row):
                if ch != '.':
                    im.put(x + dx, y, p[ch])
        if skin == 'spotted':
            for x, y in ((6, 9), (7, 9), (5, 11), (7, 11), (6, 4)):
                im.put(x, y, SPOT)
        _hat_side(im, skin, 9 + lean, 2)
        # the rod: its butt against the belly, through the paws, the tip out over the water (bent by a bite)
        paws = (12 + lean, 9)
        tip = (21, 9) if tug else (21, 3)
        bend = (19, 2) if tug else (16.5, 6)
        rod = _line((9, 12), paws)[:-1] + _curve(paws, bend, tip)
        for i, (x, y) in enumerate(rod):
            im.put(x, y, WOOD_D if i < 7 else '#a8703e')
        paint(im, {(paws[0], paws[1] - 1), (paws[0] + 1, paws[1] - 1), (paws[0], paws[1] + 1)}, p['P'])   # the paws round it
        im.put(paws[0] - 1, paws[1], p['P'])
        out = _finish(im, skin, f)
        out.put(*tip, '#e0483a')
        tx, ty = tip
        for y in range(ty + 1, 16):                                      # the line: slack and bowed, or taut and straight
            t = (y - ty) / (16 - ty)
            x = tx + t * 2 if tug else tx + 2.6 * t * t + .4
            out.put(min(23, int(round(x))), y, '#e8eef4')
        frames.append(out)
    return strip(frames)


def _line(a, b):
    (x0, y0), (x1, y1) = a, b
    n = max(abs(x1 - x0), abs(y1 - y0), 1)
    return [(int(round(x0 + (x1 - x0) * i / n)), int(round(y0 + (y1 - y0) * i / n))) for i in range(n + 1)]


def _curve(a, c, b):
    """The pixels of a curve from a to b, pulled towards c (a quadratic Bezier), each once, in order."""
    out = []
    for i in range(41):
        t = i / 40
        q = (int(round((1 - t) ** 2 * a[0] + 2 * t * (1 - t) * c[0] + t * t * b[0])),
             int(round((1 - t) ** 2 * a[1] + 2 * t * (1 - t) * c[1] + t * t * b[1])))
        if q not in out:
            out.append(q)
    return out


def otter_face(skin):
    """20 x 20: head and shoulders, looking out, for menus: a broad flat head, small ears low on its sides, a pale
    muzzle with whisker pads and a big dark nose."""
    base, light, dark, cream, nose, eye, line = _fur(skin)
    im = Img(20, 20)
    shoulders = {(x, y) for x, y in ell(10, 21, 8.6, 5.6) if y < 20}
    shade(im, shoulders, base, light, dark)
    paint(im, {(x, y) for x, y in ell(10, 20.5, 3.8, 3.6) if y < 20}, cream)      # the throat
    ears = ell(3.4, 7.2, 1.6, 1.6) | ell(16.6, 7.2, 1.6, 1.6)
    head = ell(10, 9.4, 7.3, 5.6)
    shade(im, head | ears, base, light, dark)
    paint(im, {(3, 7), (16, 7)}, dark)                                   # inside the ears
    pads = ell(7.9, 12.1, 2.7, 2) | ell(12.1, 12.1, 2.7, 2) | ell(10, 14, 2, 1.1)
    paint(im, pads, cream)
    paint(im, {(x, y) for x, y in pads if (x, y + 1) not in pads}, blend(cream, dark, .3))
    for x, y in ((6, 12), (8, 13), (7, 11), (13, 12), (11, 13), (12, 11)):
        im.put(x, y, blend(cream, dark, .45))                            # the whiskers' roots
    paint(im, rect(8, 10, 11, 10) | rect(9, 11, 10, 11), nose)            # the nose
    im.put(8, 10, blend(nose, '#ffffff', .4))
    paint(im, {(9, 12), (10, 12)}, blend(nose, cream, .5))
    for ex in (5, 13):                                                   # the eyes, a glint in each
        paint(im, rect(ex, 7, ex + 1, 8), eye)
        im.put(ex, 7, '#ffffff' if skin != 'river_spirit' else '#a8ecff')
    paint(im, rect(7, 4, 12, 4), light)                                  # the light on its brow
    for x, y in ((3, 12), (2, 13), (16, 12), (17, 13)):                  # whiskers, out past the cheeks
        im.put(x, y, blend(cream, '#ffffff', .5))
    if skin == 'spotted':
        paint(im, {(13, 4), (14, 4), (14, 5), (4, 5), (5, 16), (6, 17), (15, 17), (14, 18)}, SPOT)
    if skin == 'straw_hat':
        paint(im, rect(1, 4, 18, 4), STRAW)
        paint(im, rect(2, 5, 17, 5), STRAW_D)
        paint(im, rect(5, 1, 14, 3), STRAW)
        paint(im, rect(6, 0, 13, 0), STRAW_L)
        paint(im, rect(5, 3, 14, 3), BAND)
        paint(im, {(6, 1), (7, 1), (6, 2)}, STRAW_L)
    if skin == 'fisher_cap':
        cap = {(x, y) for x, y in ell(10, 5.6, 6.6, 4.4) if y <= 5}
        paint(im, cap, CAP)
        paint(im, {(x, y) for x, y in cap if x < 9 and y < 4}, CAP_L)
        paint(im, rect(4, 5, 16, 5), CAP_D)                              # the band
        paint(im, rect(6, 6, 14, 6), '#141c30')                          # the peak, over the eyes
        im.put(10, 1, CAP_L)
    out = _finish(im, skin, 2)
    if skin == 'golden':
        for x, y in ((16, 2), (2, 15)):
            out.put(x, y, '#fff6c8')
            for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                if not out.get(x + dx, y + dy)[3]:
                    out.put(x + dx, y + dy, GOLD_L)
    return out


# ------------------------------------------------------------- by the mill
def basket(fill=0):
    """16 x 14: a woven fish basket. fill 0 empty, 1 a few fish, 2 full, tails sticking out over the rim."""
    im = Img(16, 14)
    reed, reed_l, reed_d = '#c89a5a', '#e0b878', '#94683a'
    body = poly([(1.5, 5), (14.5, 5), (13, 13), (3, 13)])
    for x, y in body:                                                    # the weave: brick-like rows
        k = (x + (y // 2) % 2 * 2) % 4
        c = reed_l if k == 0 else reed if k in (1, 2) else reed_d
        if y % 2 == 1:
            c = reed_d if k == 3 else reed
        im.put(x, y, c)
    paint(im, {(x, y) for x, y in body if (x, y + 1) not in body or (x + 1, y) not in body}, reed_d)
    paint(im, {(x, y) for x, y in body if (x - 1, y) not in body}, reed_l)
    mouth = ell(8, 5, 6.5, 1.9)
    paint(im, mouth, '#5a3a20')                                          # the opening, dark inside
    rim = mouth - ell(8, 5.1, 5.2, 1.2)
    paint(im, rim, reed_l)
    paint(im, {(x, y) for x, y in rim if y >= 5}, reed)
    fish = (('#9ab0c0', '#d8e4ec'), ('#e0907a', '#f4c0a8'), ('#c0d070', '#e0ecaa'))
    if fill >= 1:
        for x, (c, l) in zip((5, 10), fish):
            paint(im, ell(x, 4.8, 2, 1), c)
            im.put(x - 1, 4, l)
            im.put(x + 1, 5, '#1a1020')
    if fill >= 2:
        for x, (c, l) in zip((4, 8, 12), fish):                          # a heap over the rim
            paint(im, ell(x, 3.6, 2.2, 1.2), c)
            im.put(x - 1, 3, l)
        im.put(9, 4, '#1a1020')
        for x, (c, _) in ((4, fish[0]), (8, fish[2]), (12, fish[1])):     # tails up, forked
            paint(im, {(x, 2), (x, 3), (x - 1, 1), (x + 1, 1), (x - 1, 0), (x + 1, 0)}, blend(c, '#5a3820', .2))
            im.put(x - 1, 0, c)
    out = outline(im)
    return out


def bottle():
    """4 frames, 10 x 8: a corked glass bottle with a rolled letter inside, bobbing on the water (its line on y 5,
    under which nothing shows), a ripple round it. It rises and sinks a pixel and rocks its neck up and down."""
    frames = []
    sea = 5
    glass, glass_l, glass_d = '#8ed0b8', '#d4f4e8', '#4e9a86'
    for f in range(4):
        im = Img(10, 8)
        t = 1 + (0, 0, 1, 1)[f]                                          # its top row
        rock = (0, 1, 1, 0)[f]                                           # the neck tipped up a pixel
        body = rect(1, t, 5, t + 3) - {(1, t), (1, t + 3)}
        neck = {(6, t + 1), (6, t + 2), (7, t + 1 + (0 if rock else 1) - 0)}
        shade(im, body | neck, glass, glass_l, glass_d)
        paint(im, rect(2, t + 1, 4, t + 2), '#f4e8c8')                   # the letter, rolled, tied with red
        paint(im, {(4, t + 1), (4, t + 2)}, '#d8c8a0')
        paint(im, {(3, t + 1), (3, t + 2)}, '#c8382a')
        im.put(8, t + 1 + (0 if rock else 1), '#c88a4a')                 # the cork
        im.put(2, t, '#ffffff')
        for x in range(10):
            for y in range(sea + 1, 8):
                im.clear(x, y)
        out = outline(im)
        for x in range(10):
            for y in range(sea + 1, 8):
                out.clear(x, y)
        for x in range(10):                                              # the ripple: white along the waterline, broken
            if (x + f) % 4 != 3:
                out.put(x, sea + 1, WAKE if 1 <= x <= 8 else WAKE_D)
        for x in ((0, 9) if f % 2 else (1, 8)):
            out.put(x, sea + 2, WAKE_D)
        frames.append(out)
    return strip(frames)


FISH_BACK, FISH, FISH_BELLY, FISH_FIN = '#5a7486', '#d88a78', '#f6dccf', '#b8604e'


def _fish(im, cx, cy, ang, a=3.8, b=1.7, cut=None):
    """A salmon seen from the side, its middle at (cx, cy), turned `ang` radians from facing right (down is positive).
    `cut`: a waterline: nothing of it under that row."""
    ca, sa = math.cos(ang), math.sin(ang)
    pts = {}
    for y in range(int(cy - a - 4), int(cy + a + 5)):
        for x in range(int(cx - a - 4), int(cx + a + 5)):
            dx, dy = x + .5 - cx, y + .5 - cy
            u, v = dx * ca + dy * sa, -dx * sa + dy * ca                 # along the fish, across it (v < 0: its back)
            if (u / a) ** 2 + (v / b) ** 2 <= 1:
                pts[(x, y)] = FISH_BACK if v < -b * .35 else FISH_BELLY if v > b * .45 else FISH
            elif -a - 2.2 <= u <= -a + .6 and abs(v) <= (-a + .6 - u) * .65 + .3:
                pts[(x, y)] = FISH_FIN
    for (x, y), c in pts.items():
        if cut is None or y < cut:
            im.put(x, y, c)
    ex, ey = cx + ca * a * .55 - (-sa) * (-b * .25), cy + sa * a * .55 + ca * (-b * .25)
    if cut is None or ey < cut:
        im.put(int(ex), int(ey), '#1a1020')
    return pts


def _drops(im, pts):
    for x, y in pts:
        im.put(x, y, WAKE)


def leap():
    """6 frames, 16 x 16: a fish leaping out of the water in an arc and diving back in; drops fly on the first and last."""
    sea = 14
    frames = []
    # (middle x, y, angle) of the fish in each frame, None where only the splash shows
    path = ((3.5, 13.5, -1.2), (5, 8, -.75), (8, 4.8, 0), (11, 7.6, .8), (12.6, 12.8, 1.2), None)
    for f, at in enumerate(path):
        im = Img(16, 16)
        if at:
            _fish(im, *at, cut=sea)
        out = outline(im)
        for x in range(16):
            for y in range(sea, 16):
                out.clear(x, y)
        if f == 0:                                                       # it breaks the surface: a ring and drops
            paint(out, rect(1, sea, 6, sea), WAKE)
            _drops(out, ((0, 12), (6, 11), (7, 9), (1, 10)))
            paint(out, {(0, sea + 1), (7, sea + 1)}, WAKE_D)
        elif f == 1:
            _drops(out, ((2, 13), (1, 12)))
            paint(out, rect(2, sea, 5, sea), WAKE_D)
        elif f == 4:
            paint(out, rect(10, sea, 15, sea), WAKE)
            _drops(out, ((9, 13), (15, 12)))
        elif f == 5:                                                     # gone under: the splash
            paint(out, rect(9, sea, 15, sea), WAKE)
            paint(out, {(8, sea + 1), (15, sea + 1)}, WAKE_D)
            _drops(out, ((10, 11), (12, 10), (14, 11), (13, 8), (9, 13), (15, 13), (11, 12)))
            out.put(12, 12, WAKE_D)
        frames.append(out)
    return strip(frames)


# ----------------------------------------------------- the fisher in the woods
def _window(im, x, y, w=6, h=6, lit='#ffe9a0'):
    paint(im, rect(x, y, x + w - 1, y + h - 1), '#3a2416')
    paint(im, rect(x + 1, y + 1, x + w - 2, y + h - 2), lit)
    paint(im, rect(x + w // 2, y + 1, x + w // 2, y + h - 2) | rect(x + 1, y + h // 2, x + w - 2, y + h // 2), '#3a2416')
    im.put(x + 1, y + 1, '#fff6c8')


def hut(snow=False):
    """52 x 46: the old fisher's log cabin in the woods: a mossy roof and a stone chimney, log walls with their
    ends crossing at the corners, a plank door, a lit window, a net hung on the wall, a chair by the door, and a
    rack of fish drying beside it."""
    W_, H_ = 52, 46
    im = Img(W_, H_)
    x0, x1, top, base = 5, 38, 21, 42                                    # the walls
    # the chimney, behind the roof's right end
    paint(im, rect(29, 1, 34, 14), STONE)
    for y in range(1, 15):
        for x in range(29, 35):
            if y % 3 == 0 or (x + (y // 3) * 2) % 4 == 0:
                im.put(x, y, STONE_D)
    paint(im, rect(29, 1, 29, 14), STONE_L)
    paint(im, rect(28, 0, 35, 1), STONE_DD)
    paint(im, rect(29, 0, 34, 0), STONE_L)
    # the roof: bark shingles under moss, wider than the walls, its eave over the logs
    roof = poly([(1, top + 2), (42, top + 2), (37, 6), (6, 6)])
    shingle, shingle_d, shingle_l = '#6a5a44', '#4a3e30', '#8a7658'
    for x, y in roof:
        c = shingle
        if y % 3 == 2:
            c = shingle_d
        elif (x + (y // 3) * 3) % 6 == 0:
            c = shingle_d
        elif y % 3 == 0:
            c = shingle_l
        im.put(x, y, c)
    rnd = lcg(17)
    for _ in range(9):                                                   # moss lying on it in patches
        cx, cy = 6 + next(rnd) * 32, 8 + next(rnd) * 13
        r = 2.2 + next(rnd) * 2.4
        patch = ell(cx, cy, r * 1.4, r * .8) & roof
        paint(im, patch, blend(LEAF, '#6a7a3a', .3))
        paint(im, {(x, y) for x, y in patch if (x * 5 + y * 3) % 7 == 0}, LEAF_D)
        paint(im, {(x, y) for x, y in patch if (x - 1, y - 1) not in patch}, blend(LEAF_L, '#a8a050', .25))
        paint(im, {(x, y) for x, y in patch if (x + 1, y + 1) not in patch}, LEAF_D)
    paint(im, {(x, 6) for x in range(6, 38)}, '#9a8866')                 # the ridge
    if snow:                                                             # in winter: snow lying deep on it, a ragged edge
        for x, y in roof:
            edge_ = top - 1 + (x * 7 % 5 == 0) - (x * 3 % 7 == 0)
            if y <= edge_:
                c = winter.SNOW_L if y <= 7 else winter.SNOW if y < edge_ - 1 else winter.SNOW_D
                if (x, y) in roof and ((x + 1, y) not in roof or (x + 2, y) not in roof or (y % 5 == 1 and (x + y) % 2 and 8 < y < edge_ - 1)):
                    c = winter.SNOW_D                                    # its shaded east end, and drifts across it
                im.put(x, y, c)
    paint(im, {(x, top + 2) for x in range(1, 43)}, '#3a2e22')           # the eave's edge
    for x in range(3, 41, 3):                                            # moss hanging over it
        if (x * 7) % 5 < 3:
            paint(im, {(x, top + 3), (x, top + 4 if x % 2 else top + 3)}, LEAF_D)
    # the walls: logs lying one on another
    for i, y in enumerate(range(top + 3, base, 3)):
        paint(im, rect(x0, y, x1, y), WOOD_L)
        paint(im, rect(x0, y + 1, x1, y + 1), WOOD)
        paint(im, rect(x0, y + 2, x1, y + 2), WOOD_D)
        for x in range(x0 + 3 + (i * 5) % 7, x1, 9):
            im.put(x, y + 1, WOOD_D)                                     # knots and cracks
        for ex in (x0 - 2, x1 + 1):                                      # the log ends, crossing at the corners
            paint(im, rect(ex, y, ex + 1, y + 2), '#c8a070')
            im.put(ex, y, '#e0c090')
            im.put(ex + 1, y + 2, WOOD)
            im.put(ex + (1 if ex < x0 else 0), y + 1, WOOD_D)
    paint(im, rect(x0 - 1, base, x1 + 1, base + 2), STONE)               # a stone foot
    for x in range(x0, x1 + 1, 4):
        paint(im, rect(x, base, x, base + 2), STONE_D)
    paint(im, rect(x0 - 1, base, x1 + 1, base), STONE_L)
    # the door: planks in a dark frame, a latch; a flat stone before it
    dx0, dx1 = 13, 20
    paint(im, rect(dx0 - 1, top + 6, dx1 + 1, base + 2), WOOD_DD)
    paint(im, rect(dx0, top + 7, dx1, base + 2), '#7a4a28')
    for x in (dx0 + 2, dx0 + 5):
        paint(im, rect(x, top + 7, x, base + 2), '#5a3418')
    paint(im, rect(dx0, top + 12, dx1, top + 12) | rect(dx0, base - 2, dx1, base - 2), '#5a3418')
    paint(im, {(dx1 - 1, top + 15), (dx1 - 1, top + 16)}, STEEL_L)
    paint(im, rect(dx0 - 2, base + 3, dx1 + 2, base + 3), STONE_L)
    # the window, lit, with shutters
    _window(im, 26, top + 7, 7, 6)
    paint(im, rect(24, top + 7, 25, top + 12) | rect(33, top + 7, 34, top + 12), '#4a6a3a')
    paint(im, {(24, top + 9), (34, top + 9)}, '#2f4a2a')
    paint(im, rect(25, top + 13, 33, top + 13), WOOD_DD)                 # its sill
    # the net, hung on the wall left of the door, a red float on it
    for y in range(top + 5, top + 14):
        for x in range(x0 + 1, dx0 - 2):
            if ((x + y) % 3 == 0 or (x - y) % 3 == 0) and y < top + 14 - abs(x - 8) // 2:
                im.put(x, y, '#d9c9a0')
    paint(im, rect(x0, top + 4, dx0 - 2, top + 4), WOOD_DD)
    paint(im, {(7, top + 9), (8, top + 9), (7, top + 10), (8, top + 10)}, '#e0483a')
    # the drying rack beside the hut: two poles, a bar, fish hanging by their tails
    for x in (41, 50):
        paint(im, rect(x, top + 2, x, base + 2), WOOD_D)
    paint(im, rect(40, top + 3, 51, top + 3), WOOD)
    paint(im, rect(40, top + 3, 51, top + 3) & rect(0, 0, 45, 99), WOOD_L)
    for x, c in ((43, '#9ab0c0'), (46, '#e0907a'), (48, '#c0d070')):
        im.put(x, top + 4, '#d9c9a0')
        paint(im, {(x - 1, top + 5), (x + 1, top + 5), (x, top + 6)}, blend(c, '#5a3820', .3))
        paint(im, ell(x + .5, top + 9.5, 1.3, 3), c)
        im.put(x, top + 11, '#1a1020')
    out = outline(im)
    # the chair by the door, standing out from the wall: a ladder back, a plank seat, four legs
    chair = Img(9, 12)
    paint(chair, rect(1, 0, 2, 11), WOOD_D)                              # the back's posts
    paint(chair, rect(1, 0, 1, 7), WOOD)
    paint(chair, rect(1, 1, 6, 1) | rect(1, 4, 6, 4), WOOD)              # its rungs
    paint(chair, rect(1, 1, 6, 1), WOOD_L)
    paint(chair, rect(5, 1, 6, 5), WOOD_D)
    paint(chair, rect(0, 6, 7, 7), WOOD_L)                               # the seat
    paint(chair, rect(0, 7, 7, 7), WOOD)
    paint(chair, rect(6, 8, 7, 11) | rect(0, 8, 1, 11), WOOD_D)
    out.paste(outline(chair), 21, base - 8)
    if snow:
        out = winter.snowy(out, 3)
    return out


_FISHER = [
    "................",
    "......hhhh......",
    ".....hHHHHh.....",
    ".....nnnnnn.....",
    "..hhhhhhhhhhhh..",
    ".HHHHHHHHHHHHHH.",
    "....SSSSSSSS....",
    "....sesssses....",
    "....wssSSssw....",
    "....wwwwwwbbbo..",
    "...wwwwwwwwwbb..",
    "..cgwwwwwwwwgc..",
    "..cggwwwwwwggc..",
    "..cgggWwwWgggc..",
    "..cgggmWWmgggc..",
    "..sggggccggggs..",
    "...kggmccmggk...",
]
_FISHER_LEGS = [
    "....pppppppp....",
    "....ppp..ppP....",
    "....pPP..pPP....",
    "....fff..fff....",
    "................",
]


def fisher(snow=False):
    """2 frames, 16 x 22: the old fisher, standing: a wide straw hat, a white beard, a pipe, a green waistcoat. The
    second frame breathes in (the top half a pixel lower), and the pipe's smoke drifts."""
    P = {'h': '#9a7a48', 'H': '#7a5c34', 'n': '#4a6a3a', 's': '#f0c8a0', 'S': '#d0a07a', 'e': '#1a1020',
         'w': '#f4f4f0', 'W': '#c8ccd8', 'b': '#6a3c20', 'o': '#ff8a3a', 'g': '#4a8a3a', 'G': '#6aae4a',
         'k': '#2f5f2a', 'c': '#e8dcc0', 'm': GOLD_L, 'p': '#4a4a5e', 'P': '#34344a', 'f': '#4a2f18'}
    top, legs = grid(_FISHER, P, 16), grid(_FISHER_LEGS, P, 16)
    paint(top, {(x, 4) for x in range(3, 13)}, '#b89a60')                # the brim's lit top edge
    paint(top, {(x, y) for x, y in rect(3, 11, 3, 15) if top.get(x, y)[3]} | {(4, 12), (4, 13)}, P['G'])
    frames = []
    for f in range(2):
        im = Img(16, 22)
        im.paste(legs, 0, 17)
        im.paste(top, 0, f)
        out = outline(im)
        for x, y in (((14, 7), (15, 5)), ((14, 6), (13, 4)))[f]:        # the pipe's smoke, bare (no outline)
            out.put(x, y + f, '#d8dce6')
        if snow:                                                         # snow on his hat's brim and crown
            out = winter.snowy(out, 1, where=lambda x, y, f=f: y <= 5 + f)
        frames.append(out)
    return strip(frames)


def campfire(snow=False):
    """4 frames, 24 x 24: a cooking fire ringed with stones, a pot hanging over it from a tripod of poles, the
    flames licking up round the pot, steam rising from it."""
    frames = []
    for f, (h, lean, w) in enumerate(((8.5, -1.0, 4.6), (9.5, .6, 4.2), (8.0, 1.0, 4.8), (10.0, -.4, 4.0))):
        back = Img(24, 24)
        for a, b in (((12, 2), (3, 21)), ((12, 2), (21, 21))):           # the tripod's poles
            for x, y in _line(a, b):
                paint(back, {(x, y)}, WOOD_D)
                back.put(x - 1 if b[0] < 12 else x + 1, y, WOOD if y > 3 else WOOD_D)
        paint(back, {(11, 1), (12, 1), (13, 1), (12, 2)}, WOOD_DD)       # tied at the top
        paint(back, rect(6, 18, 17, 19), WOOD)                           # logs, crossed
        paint(back, {(x, 17 + (x - 6) // 4) for x in range(6, 18)}, WOOD_D)
        paint(back, {(6, 18), (17, 19)}, '#d7a56b')
        back = outline(back)
        if snow:
            back = winter.snowy(back, 1)
        im = Img(24, 24)
        im.paste(back)
        _flame(im, 12, 19.5, h, lean, w)
        paint(im, {(12, y) for y in range(3, 8) if y % 2}, STEEL)       # the chain
        paint(im, {(12, y) for y in range(3, 8) if y % 2 == 0}, STEEL_D)
        pot = ell(12, 11, 3.6, 2.7) | rect(9, 8, 15, 9)
        shade(im, pot, '#3e3e4a', '#6a6a7a', '#24242e')
        paint(im, rect(8, 8, 16, 8), '#5a5a6a')                          # its rim
        paint(im, rect(9, 9, 15, 9), '#a8662a')                          # the stew inside
        im.put(11, 9, '#d89a4a')
        paint(im, {(7, 9), (17, 9)}, '#24242e')                          # its ears
        stones = Img(24, 24)
        for i in range(9):                                               # the ring of stones, its front half over the fire
            a = math.pi * (.05 + i / 8 * .9)
            sx, sy = 12 + math.cos(a) * 9, 19.5 + math.sin(a) * 2.6
            st = ell(sx, sy, 1.8, 1.3)
            shade(stones, st, STONE, STONE_L, STONE_D)
        for sx in (2.5, 21.5):
            shade(stones, ell(sx, 18.6, 1.8, 1.3), STONE, STONE_L, STONE_D)
        stones = outline(stones)
        if snow:
            stones = winter.snowy(stones, 1)
        im = outline(im)
        im.paste(stones)
        for x, y in (((10, 6), (14, 4)), ((14, 6), (10, 3)), ((10, 4), (15, 5)), ((14, 3), (9, 5)))[f]:
            im.put(x, y, '#eef2f8')                                      # steam, bare
        for x, y in (((5, 10), (19, 8)), ((18, 11), (6, 7)), ((4, 8), (20, 12)), ((19, 6), (5, 12)))[f]:
            im.put(x, y, FIRE['y'])                                      # sparks
        frames.append(im)
    return strip(frames)


# ------------------------------------------------------------- the beavers
def dam(snow=False):
    """64 x 30: a beaver dam of crossed sticks, logs and mud across the stream, the lodge's mound behind it."""
    W_, H_ = 64, 30
    im = Img(W_, H_)
    mud, mud_l, mud_d = '#5e4630', '#76583c', '#3e2c1c'
    rnd = lcg(73)

    def sticks(area, n, out_by=0):
        """Sticks lying every which way on the mud, each with a shadow under it; `out_by`: how far one may poke out."""
        pts = sorted(area)
        for _ in range(n):
            x, y = pts[int(next(rnd) * len(pts))]
            a = (next(rnd) - .5) * 1.6 + (math.pi / 2.6 if next(rnd) < .3 else 0)
            ln = 4 + int(next(rnd) * 7)
            c = (WOOD_L, WOOD, '#a8845a', '#c8a070', WOOD)[int(next(rnd) * 5)]
            line = []
            for k in range(ln):
                q = (int(round(x + math.cos(a) * k)), int(round(y + math.sin(a) * k * .7)))
                if q not in line and any((q[0], q[1] + d) in area for d in range(out_by + 1)):
                    line.append(q)
            for qx, qy in line:
                if (qx, qy + 1) not in line:
                    im.put(qx, qy + 1, mud_d)
            for i, q in enumerate(line):
                im.put(*q, '#e0c090' if i == len(line) - 1 and c != WOOD_L else c)

    lodge = {(x, y) for x, y in ell(42, 17, 19, 15.5) if y <= 20}
    shade(im, lodge, blend(mud, mud_d, .45), mud, mud_d, hd=2, ld=2)        # the lodge behind, in the dam's shade
    sticks(lodge, 34, 2)
    front = poly([(1, 29), (1.5, 20), (6, 16), (20, 15.5), (40, 17), (56, 16), (62, 18.5), (63, 29)])
    shade(im, front, mud, mud_l, mud_d, hd=2, ld=2)
    sticks(front, 56, 0)
    rim = {(x, y) for x, y in front if (x, y - 1) not in front}
    paint(im, {(x, y - 1) for x, y in rim if (x, y - 1) in lodge}, '#2a1e14')   # where the dam stands before the lodge
    for x in range(3, 62, 4):                                            # sticks poking up out of its top, every way
        y = min(yy for xx, yy in front if xx == x)
        lean = (-1, 1, 0, 1, -1)[x % 5]
        for k in range(1, 3 + x % 3):
            im.put(x + (lean * k) // 2, y - k + 1, WOOD_L if k == 1 else '#c8a070')
    for y0, xa, xb in ((24, 4, 30), (21, 34, 58)):                       # two logs laid along it
        paint(im, rect(xa, y0, xb, y0 + 2), WOOD)
        paint(im, rect(xa, y0, xb, y0), WOOD_L)
        paint(im, rect(xa, y0 + 2, xb, y0 + 2), WOOD_D)
        for x in range(xa + 3, xb, 7):
            im.put(x, y0 + 1, WOOD_D)
        paint(im, rect(xb + 1, y0, xb + 2, y0 + 2), '#dcb983')           # its cut end, the rings
        im.put(xb + 1, y0 + 1, '#a8845a')
        im.put(xb + 2, y0 + 2, WOOD_D)
    for x, y in ((10, 27), (14, 26), (47, 27), (36, 26), (54, 25), (25, 28)):   # mud packed into the gaps
        paint(im, {(x, y), (x + 1, y), (x, y - 1)}, mud_d)
    for x in (9, 22, 41, 52):                                            # water trickling through the gaps at its foot
        paint(im, {(x, 27), (x, 28)}, '#4fa3d6')
        paint(im, {(x - 1, 29), (x, 29), (x + 1, 29)}, WATER_L)
    out = outline(im)
    if snow:
        out = winter.snowy(out, 2)
    return out


_BEAVER = (
    "..............",
    "....LLLL......",
    "...LBBBBL.D...",
    "..LBBBBBDLLL..",
    "..BBBBBBDBEBB.",
    "..BBBBBBBDBBN.",
    "..BBBBBBBBDO..",
    ".TBBBBwWPWPWw.",
    ".TtTDDBBDD....",
    "..............",
)


def beaver():
    """4 frames, 14 x 10: a beaver sitting hunched, gnawing a stick held in its paws, facing right, its flat tail on
    the ground behind; its head nods as it gnaws, chips fly."""
    P = {'B': '#7a4a28', 'L': '#9a6438', 'D': '#4e2e18', 'T': '#3a2e2a', 't': '#5a4a40', 'E': '#1a1020', 'N': '#1a1020',
         'O': '#f0a040', 'W': '#e0c090', 'w': WOOD, 'P': '#5a3418'}
    frames = []
    for f in range(4):
        im = Img(14, 10)
        nod = f % 2
        for y, row in enumerate(_BEAVER):
            for x, ch in enumerate(row):
                if ch == '.':
                    continue
                head = x >= 9 and y <= 6
                if not (nod and head and y == 6 and ch == 'D'):
                    im.put(x, y + (nod if head else 0), P[ch])
        out = outline(im)
        for x, y in (((12, 3),), ((13, 4), (12, 1)), ((11, 0),), ((13, 2), (13, 7)))[f]:
            if not out.get(x, y)[3] or out.get(x, y)[:3] == col(D)[:3]:
                out.put(x, y, '#e0c090')                                 # chips
        frames.append(out)
    return strip(frames)


_LUMBERJACK = [
    "................",
    "......cccc......",
    ".....cCCCCc.....",
    ".....KKKKKK.....",
    "....ssssssss....",
    "....ssessess....",
    "....bbsSSsbb....",
    "....bbbbbbbb....",
    "...rRbbbbbbRr...",
    "..rRrRbbbbRrRr..",
    "..RrRrRrRrRrRR..",
    "..rRrRrRrRrRrr..",
    "..RRrRrRrRrRRR..",
    "...RrRrLLrRrR...",
    "...jjjjjjjjjj...",
]
_LUMBERJACK_LEGS = [
    "...jjjj..jjjj...",
    "...jjJj..jJjj...",
    "...ffff..ffff...",
]


def lumberjack(snow=False):
    """6 frames, 26 x 24: the woodcutter by the drying shed's stump (to his left), chopping: a red knit cap, a
    bushy brown beard, a red and black check shirt, jeans and boots; the axe on his shoulder, up over his head,
    swung down and bitten into the wood on the stump (chips flying), and held there a moment."""
    P = {'c': '#d03a34', 'C': '#a82a28', 'K': '#f0e8d8', 's': '#f0c8a0', 'S': '#d0a07a', 'e': '#1a1020',
         'b': '#7a4a28', 'r': '#c8343a', 'R': '#3a1a24', 'L': '#4a2f18', 'j': '#3a5a8a', 'J': '#2a4068', 'f': '#3a2418'}
    top, legs = grid(_LUMBERJACK, P, 16), grid(_LUMBERJACK_LEGS, P, 16)
    ox, oy = 9, 6
    WOODH, HEAD, HEAD_L = '#a87a4a', STEEL, STEEL_L
    # each pose: the hands (where the handle is held), the handle's far end, the axe head's box (its edge's side)
    poses = {
        'rest': ((22, 18), (22, 7), (20, 3, 23, 6)),           # (upright by his shoulder, its head clear of his cap)
        'up': ((23, 7), (16, 1), (13, 0, 16, 3)),
        'mid': ((13, 14), (8, 7), (5, 4, 8, 7)),
        'down': ((12, 18), (6, 12), (2, 9, 5, 12)),
    }
    order = ['rest', 'rest', 'up', 'mid', 'down', 'down']
    frames = []
    for f, pose in enumerate(order):
        im = Img(26, 24)
        im.paste(legs, ox, oy + 15)
        im.paste(top, ox, oy)
        hand, end, (hx0, hy0, hx1, hy1) = poses[pose]
        for x, y in _line(hand, end):
            im.put(x, y, WOODH)
        paint(im, rect(hx0, hy0, hx1, hy1), HEAD)
        paint(im, rect(hx0, hy0, hx1, hy0), HEAD_L)
        # the arms: from each shoulder to the hands, in the shirt's check
        for sh in ((ox + 12, oy + 9),) if pose == 'up' else ((ox + 3, oy + 9), (ox + 12, oy + 9)):   # (raised: the near arm only, by his side)
            for k, (x, y) in enumerate(_line(sh, hand)[:-1]):
                im.put(x, y, P['r'] if k % 2 else P['R'])
        paint(im, rect(hand[0] - 1, hand[1] - 1, hand[0], hand[1]), P['s'])
        out = outline(im)
        if f == 4:                                                       # the bite: chips flying off the stump
            for x, y in ((0, 7), (3, 5), (7, 8), (1, 4)):
                out.put(x, y, '#e0c090')
        if snow:
            out = winter.snowy(out, 1, where=lambda x, y: y <= oy + 2)
        frames.append(out)
    return strip(frames)


_BEAVER_P = {'B': '#7a4a28', 'L': '#9a6438', 'D': '#4e2e18', 'T': '#3a2e2a', 't': '#5a4a40', 'E': '#1a1020', 'N': '#1a1020',
             'O': '#f0a040', 'P': '#5a3418'}
# walking, facing right, 16 x 10: a round brown body low to the ground, the small head with an ear, the eye and an
# orange tooth, the flat scaly tail trailing on the ground behind; short legs under it
_BEAVER_WALK = (
    "...........DL...",
    "....LLLLL.LBBL..",
    "...LBBBBBBLBBBEB",
    "..LBBBBBBBBBBBBN",
    "TTBBBBBBBBBBBBO.",
    "TtDBBBBBBBBBBD..",
    "TT..DDBBBBBDD...",
)
_BEAVER_LEGS = (
    (0, ("....PP....PP....", "...PP....PP.....")),
    (-1, ("...PP......PP...", "..PP........PP..")),
    (0, (".....PP..PP.....", ".....PP..PP.....")),
    (0, ("....PP...PP.....", "....PP...PP.....")),
)


def beaver_walk():
    """4 frames, 16 x 10: a beaver waddling along on land, facing right (its feet on y 9)."""
    frames = []
    for f in range(4):
        im = Img(16, 10)
        lift, legs = _BEAVER_LEGS[f]
        top = 1 + lift
        for rows, oy in ((legs, top + 7), (_BEAVER_WALK, top)):
            for y, row in enumerate(rows):
                for x, ch in enumerate(row):
                    if ch != '.' and 0 <= oy + y < 10:
                        im.put(x, oy + y, _BEAVER_P[ch])
        frames.append(outline(im))
    return strip(frames)


_BEAVER_SWIM = (
    "...........DL...",
    "....LLL...LBBBEB",
    "...LBBBBBBBBBBBN",
    "TT.BBBBBBBBBBBO.",
)


def beaver_swim():
    """4 frames, 16 x 10: a beaver swimming at the surface (on y 7), facing right: its head and the hump of its
    back out of the water, the flat tail lying on it behind, a wake round it."""
    frames = []
    sea = 7
    for f in range(4):
        im = Img(16, 10)
        bob = (0, 0, 1, 1)[f]
        for y, row in enumerate(_BEAVER_SWIM):
            for x, ch in enumerate(row):
                if ch != '.':
                    im.put(x, 3 + bob + y, _BEAVER_P[ch])  # (rows from y 3: the last one just over the water)
        for x in range(16):
            for y in range(sea, 10):
                im.clear(x, y)
        out = outline(im)
        for x in range(16):
            for y in range(sea, 10):
                out.clear(x, y)
        for x in range(0, 3):                                            # the tail, flat on the water
            out.put(x, sea, '#3a2e2a' if (x + f) % 3 else '#5a4a40')
        for x in range(3, 15):
            if (x + f) % 4:
                out.put(x, sea, WAKE)
        out.put(15, sea - (1 if f % 2 else 0), WAKE_D)
        for k in range(4):
            out.put(12 - k * 3 - (f % 2), sea + 1, WAKE_D)
        frames.append(out)
    return strip(frames)


# ------------------------------------------------------------- the river's birds (only for the eye)
_DUCK = (
    "......gg..",
    ".....gGEg.",
    ".....gggYY",
    "B....Wbb..",
    "BBBBBBbbb.",
    ".BBwwBBbb.",
)
_DUCKLING = (
    "...yy.",
    "..yyEo",
    "yyyyy.",
    ".yyyy.",
)


def _swimming(rows, P, w, h, sea, f):
    im = Img(w, h)
    bob = f % 2
    for y, row in enumerate(rows):
        for x, ch in enumerate(row):
            if ch != '.':
                im.put(x, y + bob, P[ch])
    for x in range(w):
        for y in range(sea, h):
            im.clear(x, y)
    out = outline(im)
    for x in range(w):
        for y in range(sea, h):
            out.clear(x, y)
    for x in range(0, w - 1):                                           # the little wake round it
        if (x + f) % 3:
            out.put(x, sea, WAKE)
    out.put(0, sea + 1 - bob, WAKE_D)
    return out


def duck():
    """2 frames, 10 x 8: a mallard drake swimming, facing right: a green head, a yellow bill, the white neck ring,
    a brown breast and grey body, the blue wing patch, bobbing on the water (on y 6)."""
    P = {'g': '#2a7a4a', 'G': '#4aa86a', 'E': '#1a1020', 'Y': '#f0c030', 'b': '#7a5a3a', 'B': '#a8a8a0',
         'w': '#3a6ac8', 'W': '#f4f4f0'}
    return strip([_swimming(_DUCK, P, 10, 8, 6, f) for f in range(2)])


def duckling():
    """2 frames, 6 x 6: a yellow duckling paddling behind, facing right (the water on y 4)."""
    P = {'y': '#f4d040', 'E': '#1a1020', 'o': '#f08a30'}
    return strip([_swimming(_DUCKLING, P, 6, 6, 4, f) for f in range(2)])


_HERON = (
    "..........",
    ".....WWWW.",
    "..kkkkEWYYY",
    "......WG..",
    "......GW..",
    ".....GW...",
    "....GW....",
    "...GGGW...",
    "..GGGGGW..",
    ".GGDGGGGW.",
    "GGDDGGGGW.",
    ".DDGGGGG..",
    "..DGGGG...",
    "....LL....",
    "....L.L...",
    "....L.L...",
)


def heron():
    """6 frames, 14 x 20: a grey heron standing in the shallows, facing right, a black plume back from its eye, a
    long yellow bill, long legs in the water (it stands on y 19). Still a long while, then its neck thrown
    forward and down at a fish."""
    P = {'k': '#1a1a24', 'G': '#9aa4b4', 'D': '#5a6478', 'W': '#e8ecf0', 'E': '#1a1020', 'Y': '#e8b830', 'L': '#c8a050'}
    frames = []
    for f in range(6):
        im = Img(14, 20)
        strike = f == 4
        for y, row in enumerate(_HERON):
            for x, ch in enumerate(row):
                if ch == '.':
                    continue
                if strike and y <= 6:                                    # the head and neck thrown forward and down
                    im.put(x + 3, y + 7, P[ch])
                else:
                    im.put(x, y + 3, P[ch])
        out = outline(im)
        for x in range(2, 12):                                           # where its legs go in, a ripple
            if x % 3:
                out.put(x, 19, WAKE)
        if strike:
            for x, y in ((13, 16), (12, 14), (11, 17)):
                out.put(x, y, WAKE)
        frames.append(out)
    return strip(frames)


def bird():
    """2 frames, 7 x 4: a small dark bird flying, seen from above: wings up, wings down."""
    frames = []
    for f in range(2):
        im = Img(7, 4)
        rows = ("D.....D", ".D.D.D.", "..DDD..", "...D...") if f == 0 else (".......", "DDDDDDD", "..DDD..", "...D...")
        for y, row in enumerate(rows):
            for x, ch in enumerate(row):
                if ch == 'D':
                    im.put(x, y, '#2a2a36')
        frames.append(im)
    return strip(frames)


# ------------------------------------------------------------- the dig spot
def dig(state='x'):
    """16 x 12. 'x': a patch of turned earth with a red X painted on it, a little marker stick beside it.
    'dug': a hole, the earth heaped beside it."""
    im = Img(16, 12)
    if state == 'x':
        patch = ell(7, 8.2, 6.2, 2.9)
        shade(im, patch, DIRT, DIRT_L, DIRT_D)
        for x, y in ((2, 8), (6, 10), (11, 8), (8, 6)):
            im.put(x, y, DIRT_DD)
        paint(im, {(3, 7), (4, 7), (9, 7), (10, 7), (5, 8), (6, 8), (7, 8), (8, 8), (3, 9), (4, 9), (9, 9), (10, 9)}, '#d8282a')
        paint(im, {(3, 7), (9, 7)}, '#ff5a4a')                           # the X, painted red
        paint(im, rect(13, 3, 13, 9), WOOD)                              # the stick, a red rag tied on
        im.put(13, 3, WOOD_L)
        paint(im, {(14, 3), (14, 4), (15, 4)}, '#d0302a')
    else:
        rim = ell(6, 8, 5, 2.8)
        shade(im, rim, DIRT_D, DIRT, DIRT_DD)
        hole = ell(6, 8.2, 3.6, 1.8)
        paint(im, hole, '#3a2416')
        paint(im, {(x, y) for x, y in hole if y >= 8 and abs(x + .5 - 6) < 2.6}, '#22140c')
        mound = ell(12.6, 7.4, 2.8, 2.6) | ell(11, 9, 2.4, 1.6)
        shade(im, mound, DIRT, DIRT_L, DIRT_D)
        for x, y in ((12, 6), (13, 8), (11, 9)):
            im.put(x, y, DIRT_DD)
        im.put(12, 5, STONE_L)
        paint(im, {(1, 4), (4, 4), (9, 4)}, DIRT_D)                      # clods thrown out
    return outline(im)


# ------------------------------------------------------------------ preview
def _stack(images, gap=4, bg='#3a3f58'):
    out = Img(max(i.w for i in images), sum(i.h for i in images) + gap * (len(images) - 1), bg)
    y = 0
    for i in images:
        out.paste(i, 0, y)
        y += i.h + gap
    return out


def _row(images, gap=3, bg=None):
    h = max(i.h for i in images)
    out = Img(sum(i.w for i in images) + gap * (len(images) - 1), h, bg or (0, 0, 0, 0))
    x = 0
    for i in images:
        out.paste(i, x, h - i.h)
        x += i.w + gap
    return out


def otter_house(snow=False):
    """44 x 38: the fisher otters' house by the mill: a little plank lodge with a reed-thatched roof, a round
    otter-sized door with a ramp down to the grass, a round window, a fish-shaped sign over the door, and a row
    of tiny rods leaning on the wall."""
    W_, H_ = 44, 38
    im = Img(W_, H_)
    x0, x1, top, base = 6, 33, 17, 34
    # the walls: upright planks, a stone foot
    walls = rect(x0, top, x1, base)
    for x, y in walls:
        c = '#a87a4a' if (x - x0) % 4 else '#7a5230'
        if (x - x0) % 4 == 1:
            c = '#c09060'
        if y in (top + 6, top + 12) and (x * 3 + y) % 5 == 0:
            c = '#7a5230'
        im.put(x, y, c)
    paint(im, rect(x0, base - 1, x1, base + 1), STONE)
    for x in range(x0, x1 + 1, 3):
        im.put(x, base, STONE_D)
    paint(im, rect(x0, base - 1, x1, base - 1), STONE_L)
    # the thatch: a steep reed roof over the eaves, its ridge bound
    roof = poly([(1, top + 2), (38, top + 2), (24, 2), (15, 2)])
    for x, y in roof:
        c = '#c8a85a'
        if (x + y * 2) % 5 == 0:
            c = '#a88a40'
        elif (x * 2 + y) % 7 == 0:
            c = '#e0c478'
        im.put(x, y, c)
    paint(im, {(x, top + 2) for x in range(1, 39)} | {(x, top + 1) for x in range(1, 39) if x % 2}, '#8a6e30')
    paint(im, rect(15, 2, 24, 3), '#7a5e28')
    paint(im, {(x, 3) for x in range(16, 24, 2)}, '#a88a40')
    if snow:
        for x, y in roof:
            if y <= top - 2 - (x * 5 % 3 == 0):
                im.put(x, y, winter.SNOW_L if y < 7 else winter.SNOW if (x + 1, y) in roof else winter.SNOW_D)
    # the round window, lit
    win = ell(27.5, top + 6.5, 2.6)
    paint(im, ell(27.5, top + 6.5, 3.6), WOOD_DD)
    paint(im, win, '#ffe9a0')
    im.put(26, top + 5, '#fff6c8')
    paint(im, rect(27, top + 4, 27, top + 9) | rect(25, top + 6, 30, top + 6), WOOD_DD)
    # the round door, low, otter-sized; a ramp of planks down from it
    door = {(x, y) for x, y in ell(15, top + 11, 4.6, 6.2) if y <= base - 1}
    paint(im, {(x, y) for x, y in ell(15, top + 11, 5.6, 7.2) if y <= base - 1}, WOOD_DD)
    paint(im, door, '#3a2416')
    paint(im, {(x, y) for x, y in door if (x - 1, y - 1) not in door}, '#5a3a22')
    ramp = poly([(10, base - 1), (20, base - 1), (22, base + 3), (8, base + 3)])
    shade(im, ramp, WOOD, WOOD_L, WOOD_D)
    for y in range(base, base + 4, 2):
        paint(im, {(x, y) for x, y_ in ramp if y_ == y for x in [x]}, WOOD_D)
    # the sign over the door: a little wooden fish on the wall
    fish = ell(14, top + 2.5, 3.4, 1.4) | poly([(17, top + 2), (20, top), (20, top + 5)])
    paint(im, fish, D)
    shade(im, {(x, y) for x, y in fish if (x - 1, y) in fish and (x + 1, y) in fish}, '#5aa0c8', '#8ad0f0', '#2f6a94')
    im.put(12, top + 2, D)
    # two tiny rods leaning on the east wall, their red floats hanging
    for x, c, cl in ((35, '#8a5a30', '#b07a48'), (39, '#9a9a3a', '#c4c460')):
        for k in range(15):
            im.put(x + k // 4, base - k, cl if k % 4 == 0 else c)
        tip = (x + 3, base - 14)
        im.put(tip[0] + 1, tip[1] + 1, '#e8f0f4')
        im.put(tip[0] + 1, tip[1] + 2, '#e8f0f4')
        im.put(tip[0] + 1, tip[1] + 3, '#e0483a')
    out = outline(im)
    return winter.snowy(out, 2) if snow else out


def workshop(snow=False):
    """40 x 34: the rod workshop by the mill's yard: an open shed on two posts under a plank roof, a workbench
    with a vise holding a rod blank being made, a silver reel and a coil of line on it, tools hung on the back
    wall, a lantern, and a finished rod leaning by the post."""
    W_, H_ = 40, 34
    im = Img(W_, H_)
    top, bench, base = 9, 22, 31
    # the back wall: planks
    back = rect(4, top, 35, base - 1)
    for x, y in back:
        c = '#5a3a20' if (x - 4) % 5 else '#40281a'                       # (in the shed's shade)
        if (x - 4) % 5 == 1:
            c = '#6e4a2a'
        im.put(x, y, c)
    # tools hung on it: a saw, a hammer, a coil of line
    paint(im, rect(8, top + 3, 15, top + 5), STEEL)
    paint(im, rect(8, top + 5, 15, top + 5), STEEL_D)
    paint(im, rect(16, top + 3, 17, top + 5), WOOD_D)
    paint(im, rect(21, top + 2, 21, top + 8), WOOD_L)
    paint(im, rect(19, top + 2, 23, top + 3), STEEL_D)
    paint(im, ell(29, top + 5, 2.6) - ell(29, top + 5, 1.2), '#e8f0f4')
    # the roof: planks sloping down to the front, on two posts
    roof = poly([(1, top + 1), (38, top + 1), (36, 3), (3, 3)])
    shade(im, roof, '#8a6a44', '#a8845a', '#5e4428')
    for x in range(4, 37, 4):
        paint(im, rect(x, 4, x, top), '#5e4428')
    paint(im, rect(1, top + 1, 38, top + 1), '#4a3420')
    # a sign hung from the roof's edge: a reel on a board
    paint(im, rect(14, top + 2, 14, top + 3) | rect(25, top + 2, 25, top + 3), STEEL_D)
    paint(im, rect(12, top + 4, 27, top + 9), '#e8d2a0')
    paint(im, rect(12, top + 4, 27, top + 4), '#fff0c8')
    paint(im, rect(12, top + 9, 27, top + 9), '#b89a68')
    for x in range(14, 26):
        im.put(x, top + 7 - (x > 21), '#3a2a1e')
    paint(im, ell(21, top + 6.5, 1.6), STEEL)
    im.put(21, top + 6, STEEL_L)
    if snow:
        paint(im, {(x, y) for x, y in roof if y <= 5 + (x * 3 % 4 == 0)}, winter.SNOW_L)
        paint(im, {(x, 3) for x in range(3, 37)}, winter.SNOW)
    for x in (3, 35):
        paint(im, rect(x, top + 2, x + 1, base), WOOD)
        paint(im, rect(x, top + 2, x, base), WOOD_L)
    # the lantern hanging under the roof
    paint(im, rect(31, top + 2, 31, top + 3), STEEL_D)
    paint(im, rect(30, top + 4, 32, top + 6), '#ffd84a')
    im.put(30, top + 4, '#fff6c8')
    # the workbench: a thick top on legs
    paint(im, rect(6, bench, 33, bench + 1), '#a87a4a')
    paint(im, rect(6, bench, 33, bench), '#c8986a')
    paint(im, rect(6, bench + 2, 33, bench + 2), WOOD_D)
    for x in (8, 30):
        paint(im, rect(x, bench + 3, x + 1, base), WOOD_D)
    paint(im, rect(10, bench + 3, 29, base - 1), '#2e1e12')            # dark under the bench
    paint(im, rect(9, base - 3, 30, base - 3), WOOD_D)
    paint(im, rect(13, base - 6, 18, base - 4), '#8a6a44')                 # a crate of blanks under it
    paint(im, rect(13, base - 6, 18, base - 6), '#a8845a')
    # the vise and the rod blank in it, running along the bench
    paint(im, rect(10, bench - 4, 13, bench - 1), STEEL)
    paint(im, rect(10, bench - 4, 13, bench - 4), STEEL_L)
    paint(im, rect(14, bench - 3, 15, bench - 2), STEEL_D)
    for x in range(8, 30):
        im.put(x, bench - 3 - (x > 22), '#3a2a1e' if x % 6 else '#c8a040')
    # the silver reel and a spool on the bench
    paint(im, ell(25, bench - 2, 2.2), STEEL_L)
    im.put(25, bench - 2, STEEL_D)
    paint(im, rect(19, bench - 2, 21, bench - 1), '#f0f0f0')
    paint(im, rect(19, bench - 2, 19, bench - 1), WOOD_D)
    # a finished rod leaning on the post, its float hanging
    for k in range(20):
        im.put(37 + k // 10, base - k, '#3a2a1e' if k % 5 else '#c8a040')
    im.put(39, base - 19, '#ff9ab0')
    paint(im, rect(1, base, 38, base + 1), STONE)                         # a flagstone floor's front edge
    paint(im, rect(1, base, 38, base), STONE_L)
    out = outline(im)
    return winter.snowy(out, 2) if snow else out


def shed(snow=False):
    """58 x 44: the drying shed in the woodcutter's corner: a board roof on four posts over an open front, a plank back
    wall, two racks of split wood drying on it (log ends showing rings, a bundle of twigs), a lantern hung from
    the beam, and by its side the chopping stump with the axe bitten in and a log waiting."""
    W_, H_ = 58, 44
    im = Img(W_, H_)
    x0, x1, eave, base = 3, 44, 15, 41                                    # the shed's width, its eave and its floor
    # the back wall: upright planks in shadow, under the roof
    wall = rect(x0 + 2, eave, x1 - 2, base - 1)
    for x, y in wall:
        im.put(x, y, WOOD_DD if (x - x0) % 5 == 0 else blend(WOOD_D, WOOD_DD, .45 if (x * 7 + y) % 11 else .7))
    paint(im, rect(x0 + 2, eave + 1, x1 - 2, eave + 2), '#2a1a12')                # the roof's shadow on it
    # the racks: two rails across, wood drying on each
    END = (".bbb.", "bfffb", "bfrfb", "bfffd", ".bdd.")                 # a log's end: bark round, rings, the light from the top left
    END_C = {'b': '#7a4a2a', 'd': '#4a2a16', 'f': '#d8b080', 'r': '#a87a4a'}

    def logs(y, n, x_from):
        for i in range(n):
            lx = x_from + i * 5
            for j, row in enumerate(END):
                for k, ch in enumerate(row):
                    if ch != '.':
                        im.put(lx + k, y - 2 + j, END_C[ch])
            im.put(lx + 1, y - 1, '#f0d0a0')
    for ry, n, xf in ((26, 6, 7), (36, 4, 7)):
        paint(im, rect(x0 + 2, ry + 3, x1 - 2, ry + 4), WOOD_L)
        paint(im, rect(x0 + 2, ry + 4, x1 - 2, ry + 4), WOOD_D)
        logs(ry, n, xf)
    for k in range(9):                                                    # a bundle of twigs on the lower rack, tied
        y = 36 + (k % 3) - 1
        paint(im, rect(31, y, 41, y), '#9a6a3a' if k % 2 else '#7a5030')
    paint(im, rect(31, 34, 41, 34), '#b07a44')
    paint(im, rect(35, 34, 36, 38), '#d8c070')
    # the posts: the two in front over the open side
    for px_ in (x0, x1 - 1):
        paint(im, rect(px_, eave, px_ + 1, base), WOOD)
        paint(im, rect(px_, eave, px_, base), WOOD_L)
    paint(im, rect(x0, base, x1, base + 1), WOOD_D)                       # the floor's front board
    paint(im, rect(x0, base, x1, base), WOOD)
    # the roof: boards in rows, an overhang, its front edge a beam
    roof = poly([(0, eave), (x1 + 3, eave), (x1 - 1, 1), (4, 1)])
    # (wooden shingles in overlapping rows: each row's lower edge dark, the shingles 4 wide and staggered, a little
    # lighter to the left where the light comes from)
    for x, y in roof:
        row, k = (y - 1) // 3, (y - 1) % 3
        sx = (x + row * 2) % 4
        c = ('#9a6640', '#86563a', '#5e3a24')[k]
        if sx == 0 and k < 2:
            c = '#5e3a24'
        elif sx == 1 and k == 0:
            c = '#b07a4c'
        if x > x1 - 8 and k < 2 and c != '#5e3a24':
            c = blend(c, '#5e3a24', .3)
        im.put(x, y, c)
    paint(im, rect(4, 1, x1 - 1, 1), '#a87048')                           # the ridge
    paint(im, rect(0, eave, x1 + 3, eave + 1), WOOD_D)                    # the beam
    paint(im, rect(0, eave, x1 + 3, eave), WOOD)
    if snow:
        for x, y in roof:
            if y <= eave - 3 + (x * 7 % 5 == 0) - (x * 3 % 7 == 0):
                im.put(x, y, winter.SNOW_L if (x + y) % 6 else winter.SNOW)
    # a bow saw hung on the back wall
    paint(im, rect(8, eave + 4, 16, eave + 4), '#8a5a30')
    for k in range(4):
        im.put(8 + k, eave + 4 + k, '#8a5a30'); im.put(16 - k, eave + 4 + k, '#8a5a30')
    paint(im, rect(10, eave + 7, 14, eave + 7), STEEL_L)
    im.put(12, eave + 3, STEEL_D)
    # a lantern hung from the beam
    paint(im, rect(22, eave + 2, 22, eave + 3), STEEL_D)
    paint(im, rect(21, eave + 4, 23, eave + 7), STEEL_D)
    paint(im, rect(22, eave + 5, 22, eave + 6), GOLD_L)
    # the chopping stump by its side, the axe in it; a log waiting in front
    stump = rect(47, 33, 55, 40)
    shade(im, stump, WOOD, WOOD_L, WOOD_D)
    for x in range(48, 55, 3):
        paint(im, rect(x, 34, x, 39), WOOD_D)
    top = ell(51, 33, 4.6, 1.7)
    paint(im, top, '#d8b080')
    paint(im, ell(51, 33, 2.4, .8) - ell(51, 33, 1.1, .4), '#b08a58')
    paint(im, rect(49, 29, 53, 32), '#c8a070')                            # a chunk on it, waiting to be split
    paint(im, rect(49, 29, 53, 29), '#e0c090')
    paint(im, rect(53, 30, 53, 32), WOOD_D)
    if snow:
        paint(im, {(x, y) for x, y in top if y <= 33}, winter.SNOW_L)
    log = rect(46, 40, 56, 42)
    shade(im, log, WOOD, WOOD_L, WOOD_D)
    paint(im, ell(56, 41, 1.2, 1.5), '#c8a070')
    return outline(im)


def preview():
    hero = crop(hero_sheet('teal'), 0, 44, 15, 65)                       # facing the side, standing
    rows = []
    for skin in SKINS:
        rows.append(_row([hero, otter_walk(skin), otter_swim(skin), otter_fish(skin), otter_face(skin)], 4))
    otters = sheet(rows, 1, pad=3, labels=SKINS)
    props = sheet([basket(0), basket(1), basket(2), bottle(), leap(), dig('x'), dig('dug'), beaver(), fisher(), fisher(True)], 5, pad=4,
                  labels=['basket0', 'basket1', 'basket2', 'bottle', 'leap', 'dig x', 'dig dug', 'beaver', 'fisher', 'fisher snow'])
    big = sheet([otter_house(), otter_house(True), hut(), hut(True), campfire(), campfire(True), dam(), dam(True)], 2, pad=4,
                labels=['otters', 'otters snow', 'hut', 'hut snow', 'campfire', 'campfire snow', 'dam', 'dam snow'])
    # the otters beside the old fisher and the hero, at game size, on grass and water
    scene = Img(120, 40, '#62b04e')
    paint(scene, rect(60, 0, 119, 39), '#3f9cc0')
    scene.paste(crop(hero_sheet('teal'), 0, 0, 15, 21), 4, 12)
    scene.paste(crop(fisher(), 0, 0, 15, 21), 22, 12)
    scene.paste(crop(otter_walk('brown'), 0, 0, 15, 13), 40, 20)
    scene.paste(crop(otter_fish('straw_hat'), 0, 0, 23, 15), 44, 4)
    scene.paste(crop(otter_swim('river_spirit'), 16, 0, 31, 13), 74, 10)
    scene.paste(crop(bottle(), 0, 0, 9, 7), 96, 28)
    scene.paste(crop(leap(), 32, 0, 47, 15), 96, 6)
    scene.paste(basket(2), 4, 0)
    return _stack([otters, props, big, scene])


if __name__ == '__main__':
    here = os.path.dirname(os.path.abspath(__file__))
    root = os.path.normpath(os.path.join(here, '..', '..'))
    path = os.path.join(root, 'build', 'preview', 'river-props.png')
    preview().save(path, 4)
    print(path)


# The otter asleep, its basket full: lying curled, facing right, its head down on its paws, eyes shut, its tail
# round its side. Two breaths: the back a pixel higher on the second.
_SLEEP = (
    "....LLLLL.........",
    "..LLBBBBBLL.......",
    ".LBBBBBBBBBL..DL..",
    "LBBBBBBBBBBBLLBBL.",
    "BBBBBBBBBBBBBBBBBL",
    "BBBBBBBBBBBBBPPBCN",
    "BBBBBBBBBBBBBBCCc.",
    "DBBBBBBBBBBBBCCcLL",
    ".LLLLLLLLLLLLLLLLD",
    "..DDDDDDDDDDDDDDD.",
)
_SLEEP_SPOTS = ((5, 1), (6, 1), (8, 3), (4, 4), (9, 5), (3, 6))


def otter_sleep(skin):
    """2 frames, 18 x 12: asleep on the ground, curled, facing right: its head down past a dip at the neck, the eye
    shut, its tail along its front (a breath: the back a pixel higher on the second)."""
    p = _pal(skin)
    frames = []
    for f in range(2):
        im = Img(18, 12)
        top = 2
        if f:
            _draw(im, _SLEEP[:2], p, 0, top - 1)
        _draw(im, _SLEEP, p, 0, top)
        if skin == 'spotted':
            for x, y in _SLEEP_SPOTS:
                im.put(x, top + y, SPOT)
        _hat_side(im, skin, 15, top + 3)
        frames.append(_finish(im, skin, f))
    return strip(frames)


def zee():
    """A sleeper's z, 7 x 7: white, a dark shadow down and right of it."""
    im = Img(7, 7)
    z = {(0, 0), (1, 0), (2, 0), (3, 0), (4, 0), (3, 1), (2, 2), (1, 3), (0, 4), (1, 4), (2, 4), (3, 4), (4, 4)}
    paint(im, {(x + 1, y + 1) for x, y in z}, '#2a2440')
    paint(im, {(x + 1, y + 1) for x, y in z} & {(x, y) for x, y in z}, '#2a2440')
    paint(im, z, '#f4f8ff')
    return im


def letter_paper():
    """The letter from the bottle, 24 x 24, to be stretched round the note (the page cuts it in nine at 8 pixels):
    old paper, its edge darker and nibbled, a stain or two, a pixel or two of light."""
    im = Img(24, 24)
    paper, paper_l, paper_d, edge = '#f1e3c0', '#fbf1d8', '#d8c094', '#b8945a'
    paint(im, rect(1, 1, 22, 22), paper)
    for (x, y) in ((0, 3), (0, 4), (0, 12), (0, 13), (0, 19), (23, 6), (23, 7), (23, 15), (23, 16), (5, 0), (6, 0), (14, 0), (15, 0),
                   (9, 23), (10, 23), (18, 23)):
        im.put(x, y, paper)                                               # (its edge not quite straight)
    for (x, y) in ((1, 1), (22, 1), (1, 22), (22, 22), (11, 1), (1, 8), (22, 19), (16, 22)):
        im.clear(x, y)                                                    # (nibbled)
    out = outline(im, '#7a5a32')
    for y in range(24):
        for x in range(24):
            if out.p[y][x][3] and out.p[y][x][:3] == col(paper)[:3]:
                near = any(not out.p[y + dy][x + dx][3] or out.p[y + dy][x + dx][:3] == col('#7a5a32')[:3]
                           for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)) if 0 <= x + dx < 24 and 0 <= y + dy < 24)
                if near:
                    out.put(x, y, edge)
                elif x in (2, 3) or y in (2, 3) or x in (20, 21) or y in (20, 21):
                    out.put(x, y, paper_d)
    for (x, y) in ((4, 4), (5, 4), (19, 4)):
        out.put(x, y, paper_l)
    return out


def bottle_open():
    """The bottle out of the water, 26 x 14: lying on its side, its cork out beside it, the letter half out of its neck,
    tied with red."""
    im = Img(26, 14)
    glass, glass_l, glass_d = '#8ed0b8', '#d4f4e8', '#4e9a86'
    body = rect(1, 3, 13, 11) - {(1, 3), (1, 11), (13, 3), (13, 11)}
    neck = rect(14, 5, 17, 9)
    shade(im, body | neck, glass, glass_l, glass_d)
    paint(im, {(18, 5), (18, 9)}, glass_d)
    paint(im, rect(3, 4, 11, 4), glass_l)                                # the light along its top
    paint(im, rect(6, 6, 16, 8), '#e6d6ae')                              # the letter inside, rolled, seen through the glass
    paint(im, rect(16, 5, 22, 9), '#f4e8c8')                             # ... and half out of the neck
    paint(im, {(22, 5), (22, 9)}, '#d8c8a0')
    paint(im, rect(18, 5, 18, 9), '#c8382a')                             # tied with red
    paint(im, {(19, 10), (20, 11)}, '#c8382a')
    paint(im, rect(22, 11, 24, 12), '#c88a4a')                           # the cork, beside it
    im.put(22, 11, '#e0aa6a')
    return outline(im)
