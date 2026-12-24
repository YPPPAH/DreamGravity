"""The outpost: the small world the player walks around in.

A forest clearing at the foot of a cliff, seen slightly from above: the ground from above, things with
their front face showing. `build()` draws every picture under assets/world/, cuts the creatures out of
their card pictures for the training ring, and writes js/data/outpost.js, which tells the game where
everything stands and where the character may walk.

Everything is in art pixels, (0, 0) at the top left of the world. Light comes from the upper left.
"""
import json
import math
import os
import sys

from px import D, FIRE, T, Img, blend, check, col, hx, lcg, pal, sheet, text
import winter

W, H = 240, 260
CORE = (58, 30, 182, 230)
CELL = 4

# ------------------------------------------------------------------ colours
GRASS, GRASS_L, GRASS_D, GRASS_DD = '#62b04e', '#7ec862', '#509c46', '#3f8540'
DIRT, DIRT_L, DIRT_D, DIRT_DD = '#c9a56f', '#dcbd8a', '#a88454', '#86683f'
ROCK, ROCK_L, ROCK_D, ROCK_DD = '#7b7488', '#a19bae', '#5a546a', '#3d384c'
LEAF, LEAF_L, LEAF_LL, LEAF_D, LEAF_DD = '#3f8f42', '#5fb04e', '#8fd066', '#2c6b38', '#1f4f2e'
WOOD, WOOD_L, WOOD_D, WOOD_DD = '#8f5d36', '#bd8650', '#5a3820', '#3a2416'
STONE, STONE_L, STONE_D, STONE_DD = '#8a8494', '#b0aabb', '#625c70', '#454053'
SAND, SAND_L, SAND_D = '#e6cf9a', '#f3e2b6', '#cdb47c'
GOLD, GOLD_L, GOLD_D = '#d9a52c', '#ffd76b', '#8a5f12'
STEEL, STEEL_L, STEEL_D = '#5f677d', '#9aa4bc', '#353b4c'
WATER, WATER_L, WATER_D = '#3f9cc0', '#8fd3e6', '#2c7aa3'


# ------------------------------------------------------------------- shapes
# Sets of pixels. A pixel's centre is at +.5, so a shape given in whole numbers has clean edges.
def ell(cx, cy, rx, ry=None):
    ry = rx if ry is None else ry
    out = set()
    for y in range(int(math.floor(cy - ry)) - 1, int(math.ceil(cy + ry)) + 2):
        for x in range(int(math.floor(cx - rx)) - 1, int(math.ceil(cx + rx)) + 2):
            if ((x + .5 - cx) / rx) ** 2 + ((y + .5 - cy) / ry) ** 2 <= 1:
                out.add((x, y))
    return out


def poly(pts):
    out = set()
    ys = [p[1] for p in pts]
    for y in range(int(math.floor(min(ys))), int(math.ceil(max(ys))) + 1):
        yc = y + .5
        xs = []
        for i in range(len(pts)):
            (x0, y0), (x1, y1) = pts[i], pts[(i + 1) % len(pts)]
            if (y0 > yc) != (y1 > yc):
                xs.append(x0 + (yc - y0) * (x1 - x0) / (y1 - y0))
        xs.sort()
        for a, b in zip(xs[::2], xs[1::2]):
            for x in range(int(math.ceil(a - .5)), int(math.floor(b - .5)) + 1):
                out.add((x, y))
    return out


def rect(x0, y0, x1, y1):
    return {(x, y) for y in range(y0, y1 + 1) for x in range(x0, x1 + 1)}


def stroke(pts, r):
    """A thick line through the points: a disc of radius r dragged along it."""
    out = set()
    for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
        n = max(1, int(math.hypot(x1 - x0, y1 - y0)))
        for i in range(n + 1):
            out |= ell(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, r)
    return out


def paint(img, pts, c):
    c = col(c)
    for x, y in pts:
        img.put(x, y, c)


def dither(img, pts, c, phase=0):
    c = col(c)
    for x, y in pts:
        if (x + y + phase) % 2 == 0:
            img.put(x, y, c)


def shade(img, pts, base, hi=None, lo=None, hd=1, ld=1):
    """Fill with `base`, lighten the top-left rim and darken the bottom-right rim (as Sprite.blob does)."""
    base, hi, lo = col(base), (col(hi) if hi else None), (col(lo) if lo else None)
    for x, y in pts:
        c = base
        dl = next((k for k in range(1, hd + 1) if (x - k, y - k) not in pts), 0) if hi else 0
        dd = next((k for k in range(1, ld + 1) if (x + k, y + k) not in pts), 0) if lo else 0
        if dl and dd:
            c = hi if dl < dd else lo if dd < dl else base
        elif dl:
            c = hi
        elif dd:
            c = lo
        img.put(x, y, c)
    return pts


def edge(pts, dx, dy):
    """The pixels of a shape whose neighbour in that direction is outside it."""
    return {(x, y) for x, y in pts if (x + dx, y + dy) not in pts}


def outline(img, c=D, diag=False):
    c = col(c)
    src = [row[:] for row in img.p]
    near = ((1, 0), (-1, 0), (0, 1), (0, -1)) + (((1, 1), (-1, -1), (1, -1), (-1, 1)) if diag else ())
    for y in range(img.h):
        for x in range(img.w):
            if src[y][x][3]:
                continue
            for dx, dy in near:
                nx, ny = x + dx, y + dy
                if 0 <= nx < img.w and 0 <= ny < img.h and src[ny][nx][3]:
                    img.p[y][x] = c
                    break
    return img


def grid(rows, palette, w):
    """A small picture from rows of letters ('.' is clear)."""
    check('grid', rows, w)
    img = Img(w, len(rows))
    for y, row in enumerate(rows):
        for x, ch in enumerate(row):
            if ch != '.':
                img.p[y][x] = col(palette[ch])
    return img


def strip(frames):
    """Frames side by side, for an animated prop."""
    out = Img(sum(f.w for f in frames), max(f.h for f in frames))
    x = 0
    for f in frames:
        out.paste(f, x, 0)
        x += f.w
    return out


def crop(img, x0, y0, x1, y1):
    out = Img(x1 - x0 + 1, y1 - y0 + 1)
    for y in range(y0, y1 + 1):
        for x in range(x0, x1 + 1):
            out.p[y - y0][x - x0] = img.get(x, y)
    return out


def flip(img):
    out = Img(img.w, img.h)
    out.p = [row[::-1] for row in img.p]
    return out


def fit(img, at=(0, 0)):
    """Cut a picture's empty margin away. Returns it and where its top left now goes."""
    xs = [x for row in img.p for x, p in enumerate(row) if p[3]]
    ys = [y for y, row in enumerate(img.p) if any(p[3] for p in row)]
    if not xs:
        return Img(1, 1), at
    x0, y0 = min(xs), min(ys)
    return crop(img, x0, y0, max(xs), max(ys)), (at[0] + x0, at[1] + y0)


def over(dst, src, ox=0, oy=0, opacity=1.0):
    """Paste with see-through pixels mixed in, the way the page draws one picture over another."""
    for y in range(src.h):
        for x in range(src.w):
            r, g, b, a = src.p[y][x]
            px_, py_ = ox + x, oy + y
            if not a or not (0 <= px_ < dst.w and 0 <= py_ < dst.h):
                continue
            k = a / 255 * opacity
            under = dst.p[py_][px_]
            dst.p[py_][px_] = (r, g, b, 255) if k >= 1 or not under[3] else tuple(round(under[i] + ((r, g, b)[i] - under[i]) * k) for i in range(3)) + (255,)


def darken(img, pts, k=.3, tint='#141a2c'):
    """A shadow lying on whatever is already painted there."""
    for x, y in pts:
        if 0 <= x < img.w and 0 <= y < img.h and img.p[y][x][3]:
            img.p[y][x] = blend(img.p[y][x], tint, k)


def cast(img, cx, cy, rx, ry, k=.3):
    """A soft shadow on the ground: solid in the middle, dithered at the rim."""
    core = ell(cx, cy, max(1, rx - 2), max(.8, ry - 1))
    darken(img, core, k)
    darken(img, {(x, y) for x, y in ell(cx, cy, rx, ry) - core if (x + y) % 2 == 0}, k)


# ------------------------------------------------------------------- forest
# The tile that fills the page around the world, and the forest inside the picture, are the same
# pattern anchored at the world's top left, so the picture's edge runs into the page without a seam.
_CLUMPS = ((5, 6, 7.2), (19, 3, 6.6), (28, 11, 7.0), (11, 17, 7.6), (25, 23, 7.2), (4, 27, 6.6), (16, 30, 6.2))
FAR_LINE = '#10291c'           # the outline of trees deep in the forest


def canopy():
    img = Img(32, 32, '#17402a')
    for cx, cy, r in _CLUMPS:                     # back to front is top to bottom
        for ox in (-32, 0, 32):
            for oy in (-32, 0, 32):
                body = ell(cx + ox, cy + oy, r)
                paint(img, body, '#215433')
                paint(img, body & ell(cx + ox - 1.2, cy + oy - 1.4, r - 1.6), '#2a6a3a')
                paint(img, body & ell(cx + ox - 2.4, cy + oy - 2.8, r - 4.2), '#357c40')
                paint(img, edge(body, 1, 1) | edge(body, 0, 1), '#143623')
    return img


def crown(seed, r=13.0, dark=0.0, line=D):
    """A round tree top, lit from the upper left. `dark` sinks it into the forest behind."""
    rnd = lcg(seed)
    k = r / 11.0
    w, h = int(r * 2) + 8, int(r * 2) + 6
    im = Img(w, h)
    cx, cy = w / 2, r + 2.5
    deep, low, mid, high, sun = [blend(c, '#143623', dark) for c in (LEAF_DD, LEAF_D, LEAF, LEAF_L, LEAF_LL)]
    whole = set()
    for dx, dy, rr in ((0, -5.2, 6.4), (-5.8, -1.4, 6.0), (5.8, -1.2, 6.0), (-4.2, 4.2, 6.2), (4.4, 4.4, 6.0), (0, 0.6, 6.8)):
        dx, dy, rr = dx * k + (next(rnd) - .5) * 1.6, dy * k + (next(rnd) - .5) * 1.2, rr * k
        body = ell(cx + dx, cy + dy, rr)
        whole |= body
        paint(im, body, mid)
        paint(im, body & ell(cx + dx - 1.4, cy + dy - 1.6, rr - 1.8), high)
        paint(im, edge(body, 1, 1) | edge(body, 0, 1) | edge(body, 1, 0), low)
        for _ in range(2):                                         # a few sunlit leaves
            a, d = next(rnd) * 1.4 + 3.4, next(rnd) * rr * .45
            x, y = int(cx + dx + math.cos(a) * d), int(cy + dy + math.sin(a) * d)
            if (x, y) in body and (x + 1, y) in body:
                im.put(x, y, sun)
                im.put(x + 1, y, sun)
    dither(im, {(x, y) for x, y in whole if (x + 2, y + 2) not in whole or (x, y + 2) not in whole}, deep)
    paint(im, edge(whole, 0, 1) | edge(whole, 1, 0), deep)
    return fit(outline(im, line))[0]


def trunk(tall=9):
    im = Img(9, tall + 2)
    body = rect(2, 1, 6, tall - 2) | rect(1, tall - 1, 7, tall)           # it spreads at the foot
    paint(im, body, WOOD)
    paint(im, {(x, y) for x, y in body if x <= 2}, WOOD_L)
    paint(im, {(x, y) for x, y in body if x >= 5}, WOOD_D)
    paint(im, {(3, 3), (4, 5), (3, tall - 3)}, WOOD_D)
    return outline(im)


def plant(ground, top, x, y, seed, r=13.0, dark=0.0, line=D, stem=5):
    """A tree whose trunk meets the ground at (x, y): trunk and shadow on `ground`, crown on `top`.

    With no `stem` only the crown is drawn, ending at y: a tree whose trunk is hidden by what stands before it.
    """
    c = crown(seed, r, dark, line)
    if stem:
        cast(ground, x + 2, y, r * .82, r * .3)
        t = trunk()
        ground.paste(t, x - 4, y - t.h + 2)
    top.paste(c, x - c.w // 2, y - stem - c.h + 1)


# ------------------------------------------------------------------- things
# Each is drawn on a roomy canvas with a one-pixel outline; `fit` trims it when it is placed.
def cottage():
    """The shop: plaster walls, a tiled roof, and a sign hanging over the door."""
    im = Img(50, 58)
    PL, PL_D = '#eadcb6', '#c9b68a'
    RF, RF_L, RF_D, RF_DD = '#c4563c', '#e3825a', '#963a2c', '#6b2420'
    paint(im, rect(5, 29, 44, 54), PL)
    paint(im, rect(5, 29, 44, 31), PL_D)                                   # the roof's shadow on the wall
    dither(im, rect(5, 32, 44, 32), PL_D)
    dither(im, rect(40, 33, 42, 50), PL_D, 1)
    for x in (5, 43):                                                      # corner posts
        paint(im, rect(x, 29, x + 1, 54), WOOD_D)
        paint(im, rect(x, 32, x, 54), WOOD)
    paint(im, rect(25, 32, 26, 50), WOOD_D)
    paint(im, rect(25, 32, 25, 50), WOOD)
    paint(im, rect(4, 51, 45, 55), STONE)                                  # foundation
    paint(im, rect(4, 51, 45, 51), STONE_L)
    paint(im, rect(4, 55, 45, 55), STONE_D)
    for x in range(4, 46):
        if x % 7 == 3:
            paint(im, {(x, 52), (x, 53)}, STONE_D)
        if x % 7 == 0:
            im.put(x, 54, STONE_D)
    # door
    paint(im, rect(8, 37, 22, 54), WOOD_DD)
    paint(im, rect(9, 38, 21, 54), WOOD)
    paint(im, rect(9, 39, 9, 54), WOOD_L)
    for x in (13, 17):
        paint(im, rect(x, 39, x, 54), WOOD_D)
    paint(im, rect(9, 38, 21, 38), WOOD_D)
    paint(im, {(19, 46), (19, 47), (20, 46)}, GOLD_L)
    paint(im, rect(6, 55, 24, 55), STONE_L)                                # doorstep
    paint(im, rect(6, 56, 24, 56), STONE)
    # window with a flower box
    paint(im, rect(29, 35, 41, 46), WOOD_DD)
    paint(im, rect(30, 36, 40, 45), '#86c8e4')
    paint(im, rect(35, 36, 35, 45), WOOD_DD)
    paint(im, rect(30, 40, 40, 40), WOOD_DD)
    for x0, y0 in ((30, 36), (36, 36), (30, 41), (36, 41)):
        paint(im, {(x0, y0), (x0 + 1, y0), (x0, y0 + 1)}, '#e2f6ff')
    paint(im, rect(31, 44, 34, 45) | rect(37, 44, 40, 45), '#5fa9cf')
    paint(im, rect(28, 47, 42, 47), WOOD_L)
    paint(im, rect(29, 48, 41, 50), WOOD)
    paint(im, rect(29, 50, 41, 50), WOOD_D)
    for x, c in zip(range(29, 42), (LEAF_L, '#e0483a', LEAF, '#ffd24a', LEAF_L, '#ff9ac0', LEAF, '#e0483a', LEAF_L, '#ffd24a', LEAF, '#ff9ac0', LEAF_L)):
        im.put(x, 47, c)
        if c in (LEAF, LEAF_L):
            im.put(x, 46, LEAF if c == LEAF_L else LEAF_L)
    # roof
    roof = poly([(1.5, 30), (48.5, 30), (44.5, 6), (5.5, 6)])
    for x, y in roof:
        row, dy = (y - 6) // 4, (y - 6) % 4
        c = RF_L if dy == 0 else RF_D if dy == 3 else RF
        if dy and (x + (row % 2) * 3) % 6 == 0:
            c = RF_D
        if c == RF and (x + y) % 2 == 0:
            if x - 2 < (30 - y) * .45 + 6:
                c = RF_L                                                    # the sunlit end
            elif x > 40:
                c = RF_D
        im.put(x, y, c)
    paint(im, {(x, y) for x, y in roof if y >= 28}, RF_DD)                  # the thick edge of the eaves
    paint(im, rect(5, 4, 44, 4), '#f0a67c')                                 # ridge
    paint(im, rect(5, 5, 44, 5), RF_L)
    # chimney
    shade(im, rect(35, 3, 41, 13), STONE, STONE_L, STONE_D)
    paint(im, rect(34, 1, 42, 3), STONE_D)
    paint(im, rect(34, 1, 42, 1), STONE_L)
    paint(im, rect(36, 2, 40, 2), '#2a2434')
    paint(im, {(37, 7), (38, 7), (39, 10), (36, 10)}, STONE_D)
    # the sign, hanging from the eaves over the door
    paint(im, rect(6, 28, 24, 36), WOOD_DD)
    paint(im, rect(7, 29, 23, 35), '#f6e2ae')
    paint(im, rect(7, 35, 23, 35), '#dcc084')
    text(im, 8, 30, 'SHOP', '#3a2416')
    return outline(im)


def forge():
    """A stone furnace with a glowing mouth, and an anvil on a stump."""
    im = Img(36, 33)
    body = rect(16, 12, 34, 30)
    paint(im, body, STONE)
    for x, y in body:
        row = (y - 12) // 5
        if (y - 12) % 5 == 4 or (x + row * 4) % 8 == 0:
            im.put(x, y, STONE_D)
    paint(im, rect(16, 12, 16, 30), STONE_L)
    paint(im, rect(33, 13, 34, 30), STONE_D)
    top = poly([(16, 13), (35, 13), (33, 8), (18, 8)])
    paint(im, top, STONE_L)
    paint(im, edge(top, 0, 1), STONE)
    shade(im, rect(23, 2, 30, 9), STONE, STONE_L, STONE_D)                   # chimney
    paint(im, rect(22, 1, 31, 2), STONE_DD)
    paint(im, rect(22, 1, 31, 1), STONE_D)
    paint(im, {(25, 5), (26, 5), (28, 7), (27, 7)}, STONE_D)
    below = rect(0, 29, 40, 40)
    mouth = (ell(25.5, 22.5, 5.5, 5) | rect(20, 22, 30, 28)) - below
    arch = (ell(25.5, 22.5, 7.4, 7) | rect(18, 22, 32, 28)) - below
    paint(im, arch, STONE_L)
    paint(im, edge(arch, 1, 0) | edge(arch, 0, 1), STONE_D)
    for x, y in arch - mouth:                                                # the joints between the arch's stones
        if y < 22 and int((math.atan2(y - 22.5, x - 25.5) + math.pi) / (math.pi / 5) + .5) % 2 == 0 and abs(((math.atan2(y - 22.5, x - 25.5) + math.pi) / (math.pi / 5) + .5) % 1) < .22:
            im.put(x, y, STONE_D)
    paint(im, mouth, '#26101a')
    paint(im, {(x, y) for x, y in mouth if y >= 26}, '#e0402a')
    paint(im, {(x, y) for x, y in mouth if y >= 27 and x % 2 == 0}, '#ff9a3a')
    paint(im, {(x, y) for x, y in mouth if y == 25 and x % 3 == 0}, '#8a1c2a')
    paint(im, rect(18, 29, 32, 30), STONE_L)                                 # the hearth's lip
    paint(im, rect(18, 30, 32, 30), STONE_D)
    # stump
    paint(im, rect(3, 25, 11, 30), WOOD)
    paint(im, rect(3, 25, 4, 30), WOOD_L)
    paint(im, rect(10, 25, 11, 30), WOOD_D)
    paint(im, {(6, 27), (6, 28), (8, 26), (8, 29)}, WOOD_D)
    stump_top = ell(7.5, 24.5, 4.6, 2.2)
    paint(im, stump_top, '#d7a56b')
    paint(im, stump_top & ell(7.5, 24.5, 2.4, 1.0), WOOD_L)
    # anvil: the horn points left
    paint(im, rect(3, 17, 12, 17), '#d6deee')
    paint(im, rect(1, 18, 12, 18), STEEL_L)
    paint(im, rect(3, 19, 12, 19), STEEL)
    paint(im, rect(6, 20, 10, 21), STEEL_D)
    paint(im, rect(4, 22, 11, 23), STEEL)
    paint(im, rect(4, 23, 11, 23), STEEL_D)
    return outline(im)


def signpost():
    """Two arrow boards on a post."""
    im = Img(16, 27)
    paint(im, rect(7, 3, 8, 24), WOOD)
    paint(im, rect(7, 3, 7, 24), WOOD_L)
    paint(im, rect(7, 2, 8, 2), WOOD_L)
    for y0, right in ((4, True), (11, False)):
        board = rect(3, y0, 12, y0 + 4)
        tip = {(13, y0 + 1), (13, y0 + 2), (13, y0 + 3), (14, y0 + 2)} if right else {(2, y0 + 1), (2, y0 + 2), (2, y0 + 3), (1, y0 + 2)}
        paint(im, board | tip, '#e2c088')
        paint(im, rect(3, y0 + 4, 12, y0 + 4), '#b98a56')
        paint(im, rect(3, y0, 12, y0), '#f3dcae')
        for x in (5, 6, 9, 10) if right else (4, 5, 6, 10, 11):               # scribbles for the place names
            im.put(x, y0 + 2, WOOD_D)
        im.put(7, y0 + 1, STEEL_D)                                           # the nail
    paint(im, rect(6, 24, 9, 24), WOOD_D)
    return outline(im)


def lectern():
    """An open book on a reading stand."""
    im = Img(20, 28)
    page, page_d, ink = '#fff4d6', '#e4d09c', '#a8915f'
    paint(im, rect(2, 4, 9, 11), page)
    paint(im, rect(10, 4, 17, 11), page)
    paint(im, rect(9, 4, 10, 11), page_d)                                    # the fold
    paint(im, rect(2, 11, 17, 11), page_d)
    for y in (5, 7, 9):
        paint(im, rect(3, y, 7 if y != 9 else 5, y), ink)
        paint(im, rect(12, y, 16 if y != 7 else 14, y), ink)
    paint(im, rect(1, 12, 18, 13), '#a8323f')                                # the cover showing under the pages
    paint(im, rect(1, 12, 18, 12), '#cf5258')
    paint(im, rect(1, 14, 18, 15), WOOD_L)                                   # the desk's edge
    paint(im, rect(1, 15, 18, 15), WOOD)
    paint(im, {(15, 12), (15, 13), (15, 14), (15, 15), (15, 16)}, '#ffd24a')  # ribbon
    paint(im, rect(7, 16, 12, 17), WOOD_D)
    shade(im, rect(8, 18, 11, 23), WOOD, WOOD_L, WOOD_D)
    paint(im, rect(6, 24, 13, 24), WOOD)
    paint(im, rect(4, 25, 15, 26), WOOD_D)
    paint(im, rect(4, 25, 15, 25), WOOD)
    paint(im, rect(4, 25, 5, 25), WOOD_L)
    return outline(im)


MAIL_FRAMES, MAIL_W = 4, 22


def mailbox(state='shut'):
    """A letter box on a post, as a strip of MAIL_FRAMES frames. 'shut': nothing in it, its flag down (it
    stands still). 'full': letters came: its door hangs open, envelopes stuffed in it bob up one by one and
    the flag, up, waves. 'open': being read: the door open, one letter left in it, the flag down."""
    im = Img(MAIL_W * MAIL_FRAMES, 28)
    blue, blue_l, blue_d = '#3f6fb8', '#6f9be0', '#274a82'
    paper, paper_d, seal = '#fff4d6', '#d8c8a0', '#e0402a'
    for i in range(MAIL_FRAMES):
        o = i * MAIL_W
        paint(im, rect(o + 9, 15, o + 11, 25), WOOD)                         # the post
        paint(im, rect(o + 9, 15, o + 9, 25), WOOD_L)
        paint(im, rect(o + 11, 15, o + 11, 25), WOOD_D)
        paint(im, rect(o + 7, 26, o + 13, 26), WOOD_D)
        box = rect(o + 4, 7, o + 15, 14) | rect(o + 5, 5, o + 14, 6) | rect(o + 6, 4, o + 13, 4)     # round-topped
        shade(im, box, blue, blue_l, blue_d)
        paint(im, rect(o + 4, 14, o + 15, 14), blue_d)
        if state == 'shut':
            paint(im, rect(o + 6, 9, o + 13, 9), '#16213a')                  # the slot
            paint(im, rect(o + 6, 10, o + 13, 10), blue_l)
        else:
            paint(im, rect(o + 5, 8, o + 14, 13), '#16213a')                 # its inside, the door down in front
            paint(im, rect(o + 4, 15, o + 15, 17), blue)
            paint(im, rect(o + 4, 15, o + 15, 15), blue_l)
            paint(im, rect(o + 4, 17, o + 15, 17), blue_d)
        if state == 'full':
            # three envelopes stuffed in, sticking up out of it: each in turn bobs up a pixel
            for k, (x, y) in enumerate(((3, 6), (8, 3), (11, 7))):     # (back to front, each over the last)
                y -= 1 if (i + 3 - k) % MAIL_FRAMES == 0 else 0
                paint(im, rect(o + x, y, o + x + 6, y + 5), '#8a6a4a')           # its edge
                paint(im, rect(o + x + 1, y + 1, o + x + 5, y + 4), paper)
                paint(im, {(o + x + 1, y + 1), (o + x + 2, y + 2), (o + x + 3, y + 3), (o + x + 4, y + 2), (o + x + 5, y + 1)}, paper_d)
                im.put(o + x + 3, y + 3, seal)
            paint(im, rect(o + 16, 2, o + 16, 11), STEEL_L)                  # the flag, up, waving
            wave = rect(o + 17, 2, o + 19, 4) if i % 2 == 0 else rect(o + 17, 3, o + 19, 4) | {(o + 19, 2)}
            paint(im, wave, '#e0402a')
            im.put(o + 17, 2 if i % 2 == 0 else 3, '#ff8a6a')
        else:
            if state == 'open':
                paint(im, rect(o + 7, 10, o + 12, 13), paper)                # one letter left in it
                paint(im, {(o + 7, 10), (o + 8, 11), (o + 9, 12), (o + 10, 12), (o + 11, 11), (o + 12, 10)}, paper_d)
            paint(im, rect(o + 16, 9, o + 16, 13), STEEL_L)                  # the flag, down
            paint(im, rect(o + 17, 11, o + 19, 13), '#e0402a')
    return outline(im)


def _chest_body(im):
    paint(im, rect(1, 14, 26, 23), WOOD)
    paint(im, rect(1, 14, 26, 14), WOOD_D)
    paint(im, rect(1, 19, 26, 19), WOOD_D)                                   # planks
    paint(im, rect(1, 23, 26, 24), WOOD_DD)
    paint(im, rect(1, 15, 1, 22), WOOD_L)
    for x0 in (2, 23):                                                       # corner bands
        paint(im, rect(x0, 14, x0 + 2, 24), GOLD)
        paint(im, rect(x0, 14, x0, 24), GOLD_L)
        paint(im, rect(x0 + 2, 14, x0 + 2, 24), GOLD_D)
    paint(im, rect(12, 13, 15, 18), GOLD)                                    # lock
    paint(im, rect(12, 13, 12, 18), GOLD_L)
    paint(im, rect(15, 13, 15, 18), GOLD_D)
    paint(im, {(13, 15), (14, 15), (13, 16), (14, 16), (13, 17)}, WOOD_DD)


def chest(open_=False):
    """A big banded chest; open, the lid stands up and the gold shows."""
    im = Img(28, 26)
    if open_:
        lid = poly([(2, 1), (26, 1), (27, 11), (1, 11)])                     # the inside of the lid
        paint(im, lid, '#6b4424')
        paint(im, edge(lid, 0, -1), WOOD_L)
        paint(im, {(x, y) for x, y in lid if x in (3, 4, 23, 24)}, GOLD_D)
        paint(im, {(x, y) for x, y in lid if y == 6}, WOOD_DD)
        paint(im, rect(1, 11, 26, 13), '#2a1a12')                            # the dark inside
        heap = ell(14, 13, 10.5, 3.2) - rect(0, 14, 30, 30)
        paint(im, heap, GOLD)
        paint(im, {(x, y) for x, y in heap if (x * 3 + y * 5) % 7 == 0}, GOLD_L)
        paint(im, {(x, y) for x, y in heap if (x * 5 + y * 3) % 11 == 0}, GOLD_D)
        paint(im, {(8, 10), (19, 9), (14, 9)}, '#fff6c8')                    # glints
        _chest_body(im)
    else:
        top = poly([(3, 7), (25, 7), (27, 12), (1, 12)])
        paint(im, top, WOOD_L)
        paint(im, {(x, y) for x, y in top if y == 9}, WOOD)
        for x0 in (4, 22):
            paint(im, {(x, y) for x, y in top if x0 <= x <= x0 + 2}, GOLD)
            paint(im, {(x, y) for x, y in top if x == x0}, GOLD_L)
        paint(im, {(x, y) for x, y in top if 12 <= x <= 15}, GOLD)
        paint(im, {(x, y) for x, y in top if x == 12}, GOLD_L)
        paint(im, rect(1, 12, 26, 13), WOOD)                                 # the lid's front edge
        paint(im, rect(1, 13, 26, 13), WOOD_D)
        for x0 in (2, 23):
            paint(im, rect(x0, 12, x0 + 2, 13), GOLD)
        _chest_body(im)
    return outline(im)


def cave():
    """The cave mouth: a dark arch rimmed with stones."""
    im = Img(40, 36)
    rim = (ell(20, 19, 18.5, 17.5) | rect(2, 19, 38, 34))
    hole = (ell(20, 20.5, 13.5, 13.5) | rect(7, 20, 33, 34))
    paint(im, rim, ROCK_L)
    for x, y in rim - hole:                                                  # the stones of the arch
        t = (math.atan2(y - 21, x - 20) + math.pi) / (math.pi / 7)
        if y > 22:
            if (y - 22) % 5 == 4:
                im.put(x, y, ROCK_D)
        elif t % 1 < .16:
            im.put(x, y, ROCK_D)
        elif int(t) % 2:
            im.put(x, y, ROCK)
    paint(im, (edge(rim, 1, 0) | edge(rim, 0, 1)) - hole, ROCK_D)
    for x, y in hole:                                                        # darkness, a little lighter at the lip
        d = math.hypot(x - 20, (y - 18) * .9)
        im.put(x, y, '#090a14' if d < 8 else '#12101f' if d < 11 or (x + y) % 2 else '#1d1a2e')
    floor = {(x, y) for x, y in hole if y >= 31}
    paint(im, floor, '#4a3a2c')
    dither(im, {(x, y) for x, y in hole if y == 30}, '#4a3a2c')
    paint(im, {(x, y) for x, y in floor if y >= 33 and (x * 3 + y) % 5 == 0}, '#6b5338')
    for x0, n in ((12, 3), (17, 5), (23, 4), (27, 2)):                       # teeth of rock at the top
        for i in range(n):
            im.put(x0, 8 + i + (abs(x0 - 20) // 3), '#2b2540')
    paint(im, edge(hole, -1, 0) & {(x, y) for x, y in hole if y > 12}, '#2b2540')
    return outline(im)


RING_A, RING_B = 35.0, 23.0          # the training ring's sand, as radii


def ring():
    """The training ring: a round of sand inside a rail fence, with a gate at the bottom."""
    im = Img(80, 62)
    cx, cy, a, b = 40.0, 35.0, RING_A, RING_B
    sand = ell(cx, cy, a, b)
    paint(im, ell(cx, cy, a + 1.6, b + 1.4), DIRT_D)                         # trodden earth under the fence
    paint(im, sand, SAND)
    rnd = lcg(77)
    for x, y in sorted(sand):
        v = next(rnd)
        if v < .05:
            im.put(x, y, SAND_D)
        elif v > .965:
            im.put(x, y, SAND_L)
    paint(im, {(x, y) for x, y in sand if (x, y - 2) not in sand}, SAND_D)   # the far fence's shadow
    dither(im, {(x, y) for x, y in sand if (x, y - 3) not in sand and (x, y - 2) in sand}, SAND_D)
    dither(im, ell(cx, cy + 1, 9, 5.5) - ell(cx, cy + 1, 7.6, 4.2), '#fff8e2')  # a chalk circle

    def at(deg):
        t = math.radians(deg)
        return int(cx + (a + .6) * math.cos(t)), int(cy + (b + .6) * math.sin(t))

    def rails(deg0, deg1):
        line = {at(deg0 + i / 3) for i in range(int((deg1 - deg0) * 3) + 1)}
        for up in (6, 3):
            paint(im, {(x, y - up) for x, y in line}, WOOD_L)
            paint(im, {(x, y - up + 1) for x, y in line}, WOOD_D)

    def post(deg, tall=8):
        x, y = at(deg)
        paint(im, rect(x - 1, y - tall, x + 2, y + 1), D)
        paint(im, rect(x, y - tall + 1, x, y), WOOD_L)
        paint(im, rect(x + 1, y - tall + 1, x + 1, y), WOOD_D)
        im.put(x, y - tall + 1, '#e8c692')

    rails(180, 360)                                                          # the far half first
    for deg in (202, 222, 244, 262, 278, 296, 318, 338):
        post(deg)
    rails(0, 74)
    rails(106, 180)
    for deg in (0, 180, 22, 158, 42, 138, 58, 122):
        post(deg)
    x0, y0 = at(106)
    x1, _ = at(74)
    gate = rect(x0 + 2, y0 - 7, x1 - 1, y0 - 1)                              # the gate: two leaves of planks
    paint(im, rect(x0 + 1, y0 - 8, x1, y0), D)
    paint(im, gate, WOOD_L)
    paint(im, {(x, y) for x, y in gate if (x - x0) % 3 == 1}, WOOD)
    paint(im, {(x, y) for x, y in gate if y == y0 - 7}, '#e8c692')
    paint(im, {(x, y) for x, y in gate if y in (y0 - 5, y0 - 2)}, WOOD_D)
    mid = (x0 + x1) // 2
    paint(im, {(x, y) for x, y in gate if x in (mid, mid + 1)}, D)
    paint(im, {(mid - 1, y0 - 4), (mid + 2, y0 - 4)}, STEEL_L)               # latches
    post(106, 11)
    post(74, 11)
    return outline(im)


def dummy():
    """A straw dummy on a post, to hit while the Farm is off."""
    im = Img(14, 22)
    straw, straw_l, straw_d = '#e0b84a', '#f6da80', '#a9852c'
    paint(im, rect(6, 14, 7, 19), WOOD)                                      # the post, and its foot
    paint(im, rect(6, 14, 6, 19), WOOD_L)
    paint(im, rect(4, 19, 9, 20), WOOD_D)
    paint(im, rect(4, 19, 9, 19), WOOD)
    paint(im, rect(1, 9, 12, 10), straw)                                     # the arms: straw bound on a pole
    paint(im, rect(1, 9, 12, 9), straw_l)
    paint(im, {(3, 9), (3, 10), (10, 9), (10, 10)}, WOOD_D)
    paint(im, {(1, 8), (1, 11), (12, 8), (12, 11)}, straw_l)                 # loose ends
    shade(im, ell(7, 12, 3.6, 4.6), '#d9c08c', '#f0dcae', '#a88e5c')         # a sack for a body
    paint(im, {(6, 11), (7, 11), (5, 12), (8, 12), (6, 13), (7, 13)}, '#e0483a')   # with a target painted on
    paint(im, {(6, 12), (7, 12)}, '#fff4d6')
    shade(im, ell(7, 5, 3, 3), straw, straw_l, straw_d)                      # the head
    paint(im, {(6, 5), (8, 5)}, WOOD_DD)
    paint(im, rect(5, 7, 9, 7), WOOD_D)                                      # tied at the neck
    paint(im, {(6, 1), (8, 1), (7, 1)}, straw_l)
    return outline(im)


def barrel():
    im = Img(10, 13)
    body = rect(2, 2, 7, 11) | rect(1, 4, 8, 9)
    shade(im, body, WOOD, WOOD_L, WOOD_D)
    paint(im, rect(2, 1, 7, 2), '#d7a56b')
    paint(im, rect(3, 1, 6, 1), WOOD_L)
    for y in (4, 9):
        paint(im, {(x, y) for x in range(10) if (x, y) in body}, STEEL)
    paint(im, {(4, 6), (4, 7), (6, 5)}, WOOD_D)
    return outline(im)


def crate(w=12, h=11):
    im = Img(w, h)
    paint(im, rect(1, 3, w - 2, h - 2), '#b98a56')
    paint(im, rect(1, 1, w - 2, 3), '#dcb983')                                # top face
    paint(im, rect(1, 3, w - 2, 3), WOOD)
    paint(im, rect(1, 4, 1, h - 2) | rect(w - 2, 4, w - 2, h - 2), WOOD)
    for i in range(h - 6):                                                   # a cross brace
        im.put(2 + i * (w - 5) // max(1, h - 7), 4 + i, WOOD)
    paint(im, rect(1, h - 2, w - 2, h - 2), WOOD_D)
    return outline(im)


def sack():
    im = Img(9, 10)
    shade(im, ell(4.5, 6, 3.5, 3.2) | rect(3, 2, 5, 4), '#d9c08c', '#f0dcae', '#a88e5c')
    paint(im, rect(3, 3, 5, 3), WOOD_D)
    paint(im, {(3, 1), (5, 1), (4, 1)}, '#f0dcae')
    return outline(im)


def lantern():
    """A post with a lit lantern."""
    im = Img(10, 24)
    paint(im, rect(3, 5, 4, 21), WOOD)
    paint(im, rect(3, 5, 3, 21), WOOD_L)
    paint(im, rect(3, 3, 7, 4), WOOD)                                        # the arm
    paint(im, rect(3, 3, 7, 3), WOOD_L)
    paint(im, rect(2, 21, 5, 22), WOOD_D)
    paint(im, rect(5, 5, 8, 5), STEEL_D)                                     # the lantern
    paint(im, rect(5, 6, 8, 9), '#ffd24a')
    paint(im, {(6, 7), (7, 7), (6, 8)}, '#fff6c8')
    paint(im, rect(5, 10, 8, 10), STEEL_D)
    return outline(im)


def banner():
    """A pole with a pennant: the squad's colours beside the chest."""
    im = Img(13, 31)
    paint(im, rect(3, 3, 4, 28), WOOD)
    paint(im, rect(3, 3, 3, 28), WOOD_L)
    paint(im, rect(2, 28, 5, 29), WOOD_D)
    paint(im, {(3, 1), (4, 1), (3, 2), (4, 2)}, GOLD_L)
    cloth = poly([(5, 4), (12, 4), (12, 15), (8.5, 12.5), (5, 15)])
    paint(im, cloth, '#c8382a')
    paint(im, {(x, y) for x, y in cloth if x >= 10}, '#8a2424')
    paint(im, {(x, y) for x, y in cloth if y == 4}, '#f0704a')
    paint(im, {(8, 7), (7, 8), (8, 8), (9, 8), (8, 9)}, GOLD_L)              # the emblem
    return outline(im)


def log():
    """A log to sit on by the fire."""
    im = Img(16, 9)
    body = rect(2, 2, 13, 6)
    paint(im, body, WOOD)
    paint(im, rect(2, 2, 13, 2), WOOD_L)
    paint(im, rect(2, 6, 13, 6), WOOD_D)
    paint(im, {(5, 4), (6, 4), (9, 3), (10, 5)}, WOOD_D)
    end = ell(13.5, 4.5, 1.6, 2.6)
    paint(im, end, '#dcb983')
    paint(im, {(13, 4)}, WOOD)
    paint(im, ell(2.3, 4.5, 1.2, 2.6), WOOD_D)
    return outline(im)


def stump(seed=0):
    """An old stump: its cut top with the rings, bark down the sides, roots into the ground, moss on one."""
    im = Img(17, 13)
    side = rect(4, 5, 12, 10)
    paint(im, side, WOOD)
    paint(im, rect(4, 5, 5, 10), WOOD_L)
    paint(im, rect(11, 5, 12, 10), WOOD_D)
    paint(im, {(7, 7), (7, 8), (9, 6), (9, 9), (10, 8)}, WOOD_D)
    for x, y in ((2, 10), (3, 9), (13, 10), (14, 11), (1, 11), (15, 11)):                # roots
        paint(im, {(x, y)}, WOOD_D if x > 8 else WOOD)
    top = ell(8, 4.5, 4.6, 2.2)
    paint(im, top, '#dcb983')
    paint(im, ell(8, 4.5, 3, 1.3) - ell(8, 4.5, 2.2, .8), '#b98a56')
    paint(im, {(8, 4)}, '#b98a56')
    if seed % 2:
        paint(im, {(4, 8), (4, 9), (5, 10), (4, 10), (3, 10)}, LEAF)
        paint(im, {(5, 9)}, LEAF_L)
    else:
        paint(im, {(12, 9), (13, 9), (12, 10)}, '#e85a3c')                          # (a little toadstool at its foot)
        paint(im, {(12, 10)}, '#fff1c8')
    return outline(im)


def fallen_log(seed=0):
    """A fallen trunk lying on the ground, its broken end to one side, moss and a branch stub on it."""
    w = 30 if seed % 2 == 0 else 24
    im = Img(w + 4, 11)
    body = rect(3, 3, w - 1, 8)
    paint(im, body, WOOD)
    paint(im, rect(3, 3, w - 1, 4), WOOD_L)
    paint(im, rect(3, 8, w - 1, 8), WOOD_D)
    for x in range(6, w - 2, 5):
        paint(im, {(x, 5 + (x // 5) % 2), (x + 1, 5 + (x // 5) % 2)}, WOOD_D)
    end = ell(w - .5, 5.5, 1.8, 3)
    paint(im, end, '#dcb983')
    paint(im, {(w - 1, 5), (w - 1, 6)}, '#b98a56')
    paint(im, {(2, 3), (1, 4), (2, 5), (1, 6), (2, 7), (2, 8)}, WOOD_D)                  # the broken end
    paint(im, rect(8, 2, 15, 3) | {(9, 1), (12, 1)}, LEAF)                                 # moss along its top
    paint(im, {(10, 2), (13, 2)}, LEAF_L)
    paint(im, {(w // 2 + 4, 2), (w // 2 + 5, 1), (w // 2 + 6, 0)}, WOOD_D)               # a branch's stub
    return outline(im)


def bush(seed=1):
    im = Img(16, 11)
    rnd = lcg(seed)
    whole = set()
    for cx, cy, r in ((5, 6, 3.8), (10.5, 6, 3.8), (7.8, 4.4, 3.6)):
        body = ell(cx + (next(rnd) - .5), cy, r)
        whole |= body
        paint(im, body, LEAF)
        paint(im, body & ell(cx - 1, cy - 1.2, r - 1.4), LEAF_L)
    paint(im, edge(whole, 0, 1) | edge(whole, 1, 0), LEAF_D)
    paint(im, {(4, 4), (9, 3), (11, 6)}, '#ff9ac0' if seed % 2 else '#fff4d6')
    return outline(im)


def rock(seed=1):
    im = Img(11, 8)
    body = poly([(1, 6.5), (2.5, 3), (5, 1), (8, 2), (10, 5), (9.5, 7), (2, 7)])
    shade(im, body, ROCK, ROCK_L, ROCK_D, hd=2)
    if seed % 2:
        paint(im, {(6, 4), (7, 5)}, ROCK_D)
    return outline(im)


# ----------------------------------------------------------- animated props
def _flame(im, cx, base, h, lean, w):
    """A flame standing on `base`: three tongues of colour, one inside the other."""
    for k, (c, kw, kh) in enumerate(((FIRE['r'], 1.0, 1.0), (FIRE['n'], .68, .74), (FIRE['y'], .4, .46), (FIRE['W'], .16, .2))):
        pts = poly([(cx - w * kw, base), (cx - w * kw * .9, base - h * kh * .45), (cx + lean * kh, base - h * kh),
                    (cx + w * kw * .9, base - h * kh * .4), (cx + w * kw, base)])
        paint(im, pts, c)


def campfire():
    frames = []
    for f, (h, lean, w) in enumerate(((10.5, -1.0, 4.4), (11.5, 0.6, 4.0), (10.0, 1.2, 4.6), (12.0, -0.4, 3.8))):
        im = Img(16, 18)
        for x0, x1, y in ((2, 13, 14), (3, 12, 15)):                         # two logs, crossed
            paint(im, rect(x0, y, x1, y), WOOD)
        paint(im, {(x, 13 + (x - 3) // 4) for x in range(3, 13)} | {(x, 16 - (x - 3) // 4) for x in range(3, 13)}, WOOD)
        paint(im, {(2, 14), (13, 13), (3, 16), (12, 16)}, '#d7a56b')
        _flame(im, 8, 14.5, h, lean, w)
        for x, y in ((1, 15), (4, 16), (7, 16), (10, 16), (13, 15)):         # stones round it
            paint(im, {(x, y), (x + 1, y), (x, y - 1), (x + 1, y - 1)}, STONE)
            im.put(x, y - 1, STONE_L)
            im.put(x + 1, y, STONE_D)
        outline(im)
        for x, y in (((4, 3), (11, 6)), ((12, 2), (5, 5)), ((9, 1), (3, 6)), ((6, 2), (12, 5)))[f]:
            im.put(x, y, FIRE['y'])                                          # sparks, after the outline so they stay bare
        frames.append(im)
    return strip(frames)


def torch():
    frames = []
    for h, lean, w in ((6.0, -.6, 2.2), (6.8, .4, 2.0), (5.6, .8, 2.3)):
        im = Img(7, 13)
        paint(im, rect(3, 8, 3, 11), WOOD)
        paint(im, rect(2, 7, 4, 8), STEEL_D)
        _flame(im, 3.5, 7, h, lean, w)
        frames.append(outline(im))
    return strip(frames)


def forge_glow():
    frames = []
    for f in range(3):
        im = Img(11, 7)
        coals = rect(0, 4, 10, 6)
        paint(im, coals, '#e0402a')
        for x in range(11):
            if (x + f) % 3 == 0:
                paint(im, {(x, 5), (x, 6)}, '#ffb347')
            if (x + f * 2) % 4 == 0:
                im.put(x, 4, '#ffd24a')
        for x0, hgt in (((1, 2), (5, 4), (8, 3)), ((2, 3), (5, 3), (9, 2)), ((1, 3), (4, 2), (7, 4)))[f]:
            for i in range(hgt):                                             # tongues of flame over the coals
                im.put(x0 + (i // 2) % 2, 3 - i, '#ff9a3a' if i < hgt - 1 else '#ffd24a')
                if i < hgt - 1:
                    im.put(x0 + 1 - (i // 2) % 2, 3 - i, '#e0402a')
        frames.append(im)
    return strip(frames)


def smoke():
    frames = []
    for f in range(4):
        im = Img(10, 16)
        for k in range(3):                                                   # three puffs following one another up
            t = (f + k * 4 / 3) % 4
            puff = ell(4.5 + math.sin(t * 1.4 + k) * 1.5, 14 - t * 3.2, 1.2 + t * .5, (1.2 + t * .5) * .85)
            if t < 2.8:
                paint(im, puff, '#eeeef5')
                paint(im, edge(puff, 0, 1), '#c9c9d8')
            else:
                dither(im, puff, '#eeeef5')                                  # thinning out at the top
        frames.append(im)
    return strip(frames)


# --------------------------------------------------------------------- hero
# The hooded figure: the people of the world (the casino's dealers, the merchants). The players themselves are
# drawn by the page, out of layers (js/data/hero.js, js/ui/hero.js).
# Drawn without an outline (it is added afterwards) in three views. The top of the body and the legs
# are separate, so a step is a pair of legs and the body one pixel lower.
_HERO_TOP = {
    'down': [
        "................",
        "................",
        "......hhhh......",
        "....hhhhHHHH....",
        "...hhHHHHHHHH...",
        "...hHHHHHHHHH...",
        "...HHkkkkkkHH...",
        "...HHsessesHd...",
        "...HHssssssHd...",
        "...HHdsSSsdHd...",
        "...hHHdggdHHd...",
        "..hHHHttttHHHd..",
        "..hHHHttttHHHd..",
        "..hHHsbbbbsHHd..",
        "..hHHHttttHHHd..",
        "..HHHHttttHHdd..",
        "...HHHdttdHHd...",
    ],
    'up': [
        "................",
        "................",
        "......hhhh......",
        "....hhhhHHHH....",
        "...hhHHHHHHHH...",
        "...hHHHHHHHHH...",
        "...hHHHHHHHHd...",
        "...HHHHHHHHHd...",
        "...HHHHHHHHdd...",
        "...HHHHHHHHdd...",
        "...hHrrrrrrHd...",
        "..hHHrRRRRRHHd..",
        "..hHHbbbbbbHHd..",
        "..hHHbBggBbHHd..",
        "..hHHbbbbbbHHd..",
        "..HHHBBBBBBHdd..",
        "...HHHHHHHHHd...",
    ],
    'side': [
        "................",
        "................",
        ".....hhhhh......",
        "...hhhhHHHHH....",
        "..hhHHHHHHHHH...",
        "..hHHHHHHHHHH...",
        "..hHHHHHHkkss...",
        "..HHHHHHHsses...",
        "..dHHHHHHssss...",
        "...dHHHHHdSs....",
        "...rrHHHHHd.....",
        "..bbbhHHHHHd....",
        ".bBbbhHHHHHHd...",
        ".bBbbHHHHsHHd...",
        ".bBBbHHHHHHHd...",
        "..bbbHHHHHHdd...",
        "....dHHHHHdd....",
    ],
}
_HERO_LEGS = {
    'down': {
        'stand': [".....pp..pp.....", ".....pp..pp.....", ".....ff..ff.....", ".....ff..ff.....", "................"],
        'left': [".....pp..pp.....", ".....pp..ff.....", ".....ff.........", ".....ff.........", "................"],
        'right': [".....pp..pp.....", ".....ff..pp.....", ".........ff.....", ".........ff.....", "................"],
    },
    'side': {
        'stand': ["......qpp.......", "......qpp.......", "......eff.......", "......efff......", "................"],
        'left': [".....qq.pp......", "....qq...pp.....", "....ee...ff.....", "...ee....fff....", "................"],
        'right': [".....pp.qq......", "....pp...qq.....", "....ff...ee.....", "...ff....eee....", "................"],
    },
}
_HERO_LEGS['up'] = _HERO_LEGS['down']
# a look is the cloak's three tones
LOOKS = {
    'teal': ('#2f8a8a', '#6fd0c8', '#1a5a62'), 'red': ('#c8382a', '#f0704a', '#7a1c1c'), 'blue': ('#2f6fc8', '#6fb0ff', '#1b3f86'),
    'green': ('#4a9a3a', '#8fd066', '#245c2a'), 'purple': ('#7a4fb0', '#b08ae0', '#3d2a6b'), 'gold': ('#d9a52c', '#ffd76b', '#8a5f12'),
}


def hero_sheet(look):
    """6 frames (stand, stand low, four steps) by 3 views (down, up, side): 96 x 66."""
    main, light, dark = LOOKS[look]
    P = pal(H=main, h=light, d=dark, s='#f4cfa6', S='#dba67c', e='#1a1020', k='#5a3820', g='#ffd24a', t='#e9dcb8',
            b='#8f5d36', B='#5a3820', r='#dcb983', R='#b98a56', p='#3d3a52', q='#2b2940', f='#6b4424', E='#4a2f18')
    P['e'] = hx('#1a1020')
    legs_pal = dict(P)
    legs_pal['e'] = hx('#4a2f18')              # in the leg rows 'e' is the far boot
    sheet_ = Img(96, 66)
    frames = (('stand', 0), ('stand', 1), ('left', 1), ('stand', 0), ('right', 1), ('stand', 0))
    for row, view in enumerate(('down', 'up', 'side')):
        top = grid(_HERO_TOP[view], P, 16)
        for colm, (legs, dip) in enumerate(frames):
            im = Img(16, 22)
            im.paste(grid(_HERO_LEGS[view][legs], legs_pal, 16), 0, 17)
            im.paste(top, 0, dip)
            sheet_.paste(outline(im), colm * 16, row * 22)
    return sheet_


def shadow():
    """The soft patch under a walker's feet. The page shows it see-through; the rim is fainter still."""
    im = Img(12, 5)
    for x, y in ell(6, 2.5, 6, 2.5):
        im.p[y][x] = hx('#10251a', 255 if (x, y) in ell(6, 2.5, 4.4, 1.6) else 140)
    return im


# ------------------------------------------------- creatures for the ring
def cut_out(art, subject):
    """The creature alone, out of its 48x36 card picture: the pixels its sprite was pasted on."""
    im = Img(48, 36)
    for y in range(36):
        for x in range(48):
            if subject[y][x]:
                im.p[y][x] = art.p[y][x]
    return fit(im)[0]


def halve(im):
    """A creature at half size, for the training ring.

    Each 2x2 block becomes one pixel: clear if fewer than two of its pixels are solid, otherwise its
    commonest colour, the outline colour winning a tie (which keeps eyes and inner lines). Blocks on the
    rim leave the old outline out, because half a line cannot be kept: a new one is drawn round the result.
    """
    dark = col(D)
    w2, h2 = (im.w + 1) // 2, (im.h + 1) // 2
    out = Img(w2 + 2, h2 + 2)
    for y in range(h2):
        for x in range(w2):
            block = [(x * 2 + dx, y * 2 + dy) for dy in (0, 1) for dx in (0, 1)]
            solid = [im.get(*q) for q in block if im.get(*q)[3]]
            if len(solid) < 2:
                continue
            rim = len(solid) < 4 or any(not im.get(qx + ex, qy + ey)[3] for qx, qy in block for ex, ey in ((1, 0), (-1, 0), (0, 1), (0, -1)))
            pool = ([c for c in solid if c != dark] or solid) if rim else solid
            counts = {}
            for c in pool:
                counts[c] = counts.get(c, 0) + 1
            top = [c for c in pool if counts[c] == max(counts.values())]
            out.p[y + 1][x + 1] = dark if dark in top else top[0]
    out = fit(outline(out))[0]
    if out.w % 2:                                    # an even width, so its middle lands on a whole pixel
        wide = Img(out.w + 1, out.h)
        wide.paste(out)
        out = wide
    return out


# --------------------------------------------------------------- the layout
# Where everything stands. A picture's position is the top left of the canvas it was drawn on; `fit`
# trims the canvas and moves the corner to match, so the numbers here stay easy to read.
SPAWN = (126, 158)
HUB = (120, 135)                       # the middle of the clearing: the campfire's patch of dirt
RING = (97, 189)                       # the middle of the training ring's sand
POND = (198, 168, 15.0, 9.0)
CLIFF = (20, 220)                      # the cliff runs from x to x ...
CLIFF_TOP, CLIFF_FOOT = 36, 78         # ... between these two lines
STEPS = (112, 127)                     # the gap in it, with the steps north

#        id       name     sprite      canvas at   stands at   faces
PLACES = (
    ('cave', 'Cave', 'cave', (60, 42), (80, 87), 'up'),
    ('trips', 'Expeditions', 'signpost', (97, 79), (105, 112), 'up'),
    ('shop', 'Shop', 'cottage', (132, 30), (147, 96), 'up'),
    ('forge', 'Forge', 'forge', (146, 110), (160, 150), 'up'),
    ('mail', 'Mailbox', 'mailbox', (61, 106), (72, 142), 'up'),
    ('farm', 'Farm', 'ring', (RING[0] - 40, RING[1] - 35), (97, 222), 'up'),
    ('chest', 'Chest', 'chest', (150, 184), (164, 219), 'up'),
    ('map', 'World map', 'campfire', (HUB[0] - 8, HUB[1] - 16), (135, 134), 'left'),     # stood at from beside it, so the fire stays in view
)
SOON = set()                # drawn, and it can be walked to, but it opens nothing yet
LABEL_X = {'shop': 147}    # a name plate sits over the middle of its picture unless said here
# A place with a dark opening that words can be written in: the middle of that opening, counted from
# the picture's top left corner. The cave's next stage stands there, in the black of its mouth.
INSIDE = {'cave': (19.5, 18.5)}
TO = {'cave': 'cave'}         # a place that leads to another place to walk around in (the Cave is a room: tools/art/cave.py)
STRIPS = {'campfire': (4, 140), 'mailbox': (MAIL_FRAMES, 240)}        # a place whose picture moves: its frames side by side, each shown this long (ms)
# a strip place's other pictures, of the same frames: shown while its menu is open ('open'), and others the page swaps in ('alt')
STRIP_MORE = {'mailbox': {'open': 'mailbox-open', 'alt': {'mailbox-full': lambda: mailbox('full')}, 'open_img': lambda: mailbox('open')}}
# Three against three is a heap in a ring this size, so the game shows one of the squad sparring with
# one of the stage, and changes the pair every few seconds.
FARM = {
    'duel': [[84, 192], [110, 192]],                    # ours, theirs: face to face, a lunge apart
    'dummy': [97, 193],
}

# What may not be stepped on, as boxes (x0, y0, x1, y1) on the ground. Tall things only block where
# they stand, so the character can walk behind them.
FEET = {
    'cottage': (133, 78, 181, 89), 'signpost': (103, 101, 106, 104), 'forge': (147, 132, 181, 141),
    'mailbox': (68, 128, 75, 133), 'chest': (151, 201, 176, 209), 'campfire': (114, 129, 125, 135),
    'log': (98, 127, 112, 131), 'lantern': (129, 88, 132, 91), 'crate': (176, 201, 187, 207),
    'sack': (170, 212, 178, 217),
}
# lamp posts along the paths (where their feet are), lit at night (js/ui/night.js)
PATH_LAMPS = ((88, 113), (150, 166), (158, 124))
for _i, (_x, _y) in enumerate(PATH_LAMPS):
    FEET[f'lamp-{_i}'] = (_x - 1, _y - 2, _x + 2, _y + 1)
# trees that stand in the clearing's edge: where the trunk meets the ground, the crown's radius
EDGE_TREES = ((50, 104, 13), (48, 164, 12), (47, 238, 13), (196, 106, 13), (200, 148, 12), (197, 224, 13))
# bushes in the clearing, to be shaken (js/game/forage.js): where each stands on the ground, which picture
CLEARING_BUSHES = ((170, 100, 1), (72, 224, 2), (162, 174, 3), (72, 147, 4))
# the path that goes on south from the Farm, between the near trees, down to the forest at the picture's foot (walked to its end)
SOUTH_WAY = ((124, 224), (122, 236), (120, 248), (121, H - 9))     # (its end goes in under the trees: the rim stays forest)
MEADOW = ((46, 74), (202, 74), (207, 100), (206, 126), (214, 146), (221, 168), (215, 190), (206, 206), (208, 230), (202, 247),
          (150, 250), (100, 250), (48, 247), (42, 222), (45, 182), (41, 142), (44, 104))


def scene():
    """Everything that stands in the clearing. Returns (places, props): each entry has its trimmed picture."""
    pictures = {'cave': cave(), 'signpost': signpost(), 'cottage': cottage(), 'forge': forge(), 'mailbox': mailbox('shut'), 'ring': ring(), 'campfire': campfire()}
    places = {}
    for pid, name, sprite, at, spot, face in PLACES:
        if sprite in STRIPS:                        # a strip keeps its canvas: every frame is the same box
            frames, ms = STRIPS[sprite]
            img = pictures[sprite]
            places[pid] = {'name': name, 'sprite': sprite, 'img': img, 'at': at, 'frames': frames, 'ms': ms}
            more = STRIP_MORE.get(sprite)
            if more:
                places[pid].update(open=more['open'], open_img=more['open_img'](), alt={k: f() for k, f in more['alt'].items()})
        elif sprite == 'chest':                     # shut and open share one box, so one can stand in for the other
            img, at2 = fit(chest(True), at)
            dx, dy = at2[0] - at[0], at2[1] - at[1]
            places[pid] = {'name': name, 'sprite': sprite, 'img': crop(chest(False), dx, dy, dx + img.w - 1, dy + img.h - 1), 'at': at2,
                           'open': 'chest-open', 'open_img': img}
        else:
            img, at2 = fit(pictures[sprite], at)
            places[pid] = {'name': name, 'sprite': sprite, 'img': img, 'at': at2}
        p = places[pid]
        top = next(y for y, row in enumerate(p['img'].p) if any(c[3] for c in row))     # the shut chest starts lower in its box
        wide = p['img'].w // p.get('frames', 1)
        p.update(size=(wide, p['img'].h), base=p['at'][1] + p['img'].h - 1, spot=spot, face=face,
                 label=(LABEL_X.get(pid, p['at'][0] + wide // 2), p['at'][1] + top - 1))

    props = []

    def prop(sprite, img, at, base=None, frames=1, ms=0):
        """A strip keeps its canvas (every frame the same box); a still picture is trimmed."""
        if frames == 1:
            img, at = fit(img, at)
        entry = {'sprite': sprite, 'img': img, 'at': at, 'size': (img.w // frames, img.h), 'base': at[1] + img.h - 1 if base is None else base}
        if frames > 1:
            entry.update(frames=frames, ms=ms)
        props.append(entry)

    # The moving parts of a place are props drawn one line in front of it. They are placed on its canvas:
    # the torches on the cave's two pillars, the smoke on the chimney, the glow in the furnace's mouth.
    canvas = {pid: at for pid, _, _, at, _, _ in PLACES}
    for dx in (1, 32):
        prop('torch', torch(), (canvas['cave'][0] + dx, canvas['cave'][1] + 11), base=places['cave']['base'] + 1, frames=3, ms=160)
    prop('smoke', smoke(), (canvas['shop'][0] + 33, canvas['shop'][1] - 15), base=places['shop']['base'] + 1, frames=4, ms=260)
    prop('forgeglow', forge_glow(), (canvas['forge'][0] + 20, canvas['forge'][1] + 22), base=places['forge']['base'] + 1, frames=3, ms=180)
    prop('barrel', barrel(), (171, 77))
    prop('lantern', lantern(), (126, 69))
    for x, y in PATH_LAMPS:
        prop('lantern', lantern(), (x - 4, y - 22))
    prop('log', log(), (97, 125))
    prop('banner', banner(), (173, 172))
    prop('crate', crate(), (176, 197))
    prop('sack', sack(), (170, 208))
    # what can be shaken (js/game/forage.js): the trees at the clearing's edge (shaken from the nearest
    # ground: they stand past it) and a few bushes in it
    for i, (x, y, r) in enumerate(EDGE_TREES):
        im = edge_tree(700 + i * 13, r)
        prop(f'edgetree-{i}', im, (x - im.w // 2, y - im.h + 2), base=y)
        props[-1]['shake'] = 'tree'
    for x, y, seed in CLEARING_BUSHES:
        im = bush(seed)
        prop(f'bush-{seed}', im, (x - im.w // 2, y - im.h + 1))
        props[-1]['shake'] = 'bush'
    return places, props


def edge_tree(seed, r):
    """A tree of the clearing's edge as one picture (trunk and crown, as plant draws them); its foot two
    rows above the bottom."""
    c = crown(seed, r, 0.0, D)
    t = trunk()
    im = Img(max(c.w, t.w) + 4, c.h + t.h + 8)
    foot, cx = im.h - 3, im.w // 2
    im.paste(t, cx - 4, foot - t.h + 2)
    im.paste(c, cx - c.w // 2, foot - 5 - c.h + 1)
    return im


# ---------------------------------------------------------------- the land
def lawn(img, pts, seed=5):
    paint(img, pts, GRASS)
    rnd = lcg(seed)
    xs, ys = [x for x, _ in pts], [y for _, y in pts]
    x0, x1, y0, y1 = min(xs), max(xs), min(ys), max(ys)
    for _ in range(40):                                                      # broad, faint patches
        cx, cy = x0 + next(rnd) * (x1 - x0), y0 + next(rnd) * (y1 - y0)
        blob = ell(cx, cy, 7 + next(rnd) * 11, 3 + next(rnd) * 5) & pts
        paint(img, blob, blend(GRASS, GRASS_L, .4) if next(rnd) < .5 else blend(GRASS, GRASS_D, .45))
    for _ in range(360):                                                     # tufts
        x, y = int(x0 + next(rnd) * (x1 - x0)), int(y0 + next(rnd) * (y1 - y0))
        c = GRASS_D if next(rnd) < .62 else GRASS_L
        for q in ((x, y), (x + 1, y - 1), (x + 2, y)):
            if q in pts:
                img.put(q[0], q[1], c)
    for _ in range(54):                                                      # flowers
        x, y = int(x0 + next(rnd) * (x1 - x0)), int(y0 + next(rnd) * (y1 - y0))
        c = ('#fff4d6', '#ffd24a', '#ff9ac0', '#cfe6ff')[int(next(rnd) * 4)]
        if (x, y) in pts and (x, y + 1) in pts:
            img.put(x, y, c)
            img.put(x, y + 1, GRASS_D)


def rock_wall(img, x0, x1, seed):
    """The cliff's face between two x: upright slabs of rock, each a stack of blocks, with turf hanging over the top."""
    rnd = lcg(seed)
    x = x0
    while x <= x1:
        end = min(x1, x + 6 + int(next(rnd) * 9))
        if x1 - end < 6:
            end = x1
        yt, yb = CLIFF_TOP - (int(next(rnd) * 4) - 1), CLIFF_FOOT
        cuts = [yt]                                                           # where one block ends and the next begins
        y = yt + 8 + int(next(rnd) * 9)
        while y < yb - 7:
            cuts.append(y)
            y += 9 + int(next(rnd) * 11)
        cuts.append(yb + 1)
        for b, (top, below) in enumerate(zip(cuts, cuts[1:])):
            tone, slope = next(rnd), int(next(rnd) * 3) - 1
            base = blend(ROCK, ROCK_L, .32) if tone > .64 else blend(ROCK, ROCK_D, .42) if tone < .3 else ROCK
            last = below == yb + 1
            for cx in range(x, end + 1):
                lean = (cx - x) * slope // 5 if b else 0                      # a break rarely runs level
                t0 = top + lean + (1 if cx in (x, end) and not b else 0)
                t1 = below - 1 if last else below - 1 + ((cx - x) * (int(tone * 7) % 3 - 1)) // 5
                for y in range(t0, min(t1, yb) + 1):
                    c = base
                    if y - t0 < (2 if b == 0 else 1):
                        c = ROCK_L                                           # the top of a block catches the light
                    elif not last and t1 - y < 1:
                        c = ROCK_DD                                          # the crack under it
                    elif not last and t1 - y < 3:
                        c = ROCK_D
                    elif yb - y < 9 and (cx + y) % 2 == 0:
                        c = ROCK_D                                           # the foot stands in shade
                    if cx == x and y - t0 >= 1 and tone > .3:
                        c = ROCK_L
                    if cx == end and y - t0 >= 1:
                        c = ROCK_DD
                    elif cx == end - 1 and y - t0 >= 2 and (y + cx) % 3:
                        c = ROCK_D
                    if yb - y < 2:
                        c = ROCK_DD
                    img.put(cx, y, c)
            if next(rnd) < .5 and end - x > 6:                               # a short crack across the block
                cx, cy = x + 2 + int(next(rnd) * (end - x - 5)), top + 3 + int(next(rnd) * max(1, below - top - 6))
                for i in range(3):
                    if cy + i < yb - 2:
                        img.put(cx + i, cy + i, ROCK_D)
        for cx in range(x, end + 1):
            top = yt + (1 if cx in (x, end) else 0)
            img.put(cx, top - 1, GRASS_L)                                    # turf on top
            img.put(cx, top - 2, GRASS_L if (cx * 7 + seed) % 5 else GRASS)
            if (cx * 5 + seed) % 7 == 0:
                img.put(cx, top, GRASS_D)                                    # a blade hanging over
            if (cx * 3 + seed) % 11 == 0:
                img.put(cx, top, GRASS)
                img.put(cx, top + 1, GRASS_D)
            img.put(cx, yb + 1, D)
        if next(rnd) < .45:                                                  # moss, or a vine, down from the turf
            cx, n = x + 1 + int(next(rnd) * max(1, end - x - 2)), 3 + int(next(rnd) * 7)
            for i in range(n):
                img.put(cx + (1 if i % 4 == 3 else 0), yt + 1 + i, LEAF_D if i % 3 else LEAF)
            img.put(cx + 1, yt + 2, LEAF_D)
            img.put(cx - 1, yt + 1, LEAF)
        x = end + 1


def path(img, pts, seed=3):
    rnd = lcg(seed)
    paint(img, pts, DIRT)
    rim = edge(pts, 1, 0) | edge(pts, -1, 0) | edge(pts, 0, 1) | edge(pts, 0, -1)
    paint(img, edge(pts, 0, 1) | edge(pts, 1, 0), DIRT_D)
    dither(img, rim, DIRT_D)
    for x, y in sorted(pts):
        v = next(rnd)
        if (x, y) in rim:
            continue
        if v < .035:
            img.put(x, y, DIRT_L)
            if (x + 1, y) in pts and (x + 1, y) not in rim:
                img.put(x + 1, y, DIRT_L)
        elif v > .985:
            img.put(x, y, DIRT_DD)


def flagstones(img, pts, seed=9):
    rnd = lcg(seed)
    paint(img, pts, STONE)
    for x, y in sorted(pts):
        row = y // 5
        if y % 5 == 4 or (x + (row * 5) % 9) % 9 == 0:
            img.put(x, y, STONE_D)
        elif y % 5 == 0 and next(rnd) < .7:
            img.put(x, y, STONE_L)
    paint(img, edge(pts, 0, 1) | edge(pts, 1, 0), STONE_DD)
    dither(img, edge(pts, 0, -1) | edge(pts, -1, 0), GRASS_D)


def land(places):
    """The ground (everything that lies flat or stands where nobody walks) and the layer that goes over the walkers."""
    g = Img(W, H)
    tile = canopy()
    for y in range(H):
        for x in range(W):
            g.p[y][x] = tile.p[y % 32][x % 32]
    front = Img(W, H)
    meadow = poly(MEADOW)
    lawn(g, meadow)
    # (no shade on the clearing's rim: the grass goes on into the open wood round it, `widen`)

    # the shelf behind the cliff's edge, and the trail going north over it
    shelf = rect(CLIFF[0], 21, CLIFF[1], CLIFF_TOP + 2)
    paint(g, shelf, blend(GRASS, GRASS_DD, .5))
    rnd = lcg(41)
    for _ in range(90):
        x, y = int(CLIFF[0] + next(rnd) * (CLIFF[1] - CLIFF[0])), int(22 + next(rnd) * 14)
        g.put(x, y, GRASS_D if next(rnd) < .5 else GRASS)
    trail = poly([(STEPS[0], CLIFF_TOP + 3), (STEPS[1] + 1, CLIFF_TOP + 3), (STEPS[1], 26), (STEPS[1] + 1, 15), (STEPS[0] + 5, 15), (STEPS[0] + 2, 26)])
    path(g, trail, 8)

    # the cliff, the steps through it
    rock_wall(g, CLIFF[0], STEPS[0] - 1, 21)
    rock_wall(g, STEPS[1] + 1, CLIFF[1], 33)
    for y in range(CLIFF_TOP - 1, CLIFF_FOOT + 1):                           # the cut's two walls
        paint(g, {(STEPS[0] - 1, y), (STEPS[0] - 2, y)}, ROCK_DD)
        paint(g, {(STEPS[1] + 1, y)}, ROCK_L)
    for i, y in enumerate(range(CLIFF_FOOT - 3, CLIFF_TOP - 2, -4)):         # each step: a lit tread, a dark riser
        paint(g, rect(STEPS[0], y, STEPS[1], y + 1), STONE_L)
        paint(g, rect(STEPS[0], y + 2, STEPS[1], y + 3), STONE_D)
        for x in range(STEPS[0], STEPS[1] + 1):
            if (x + i * 3) % 6 == 0:
                g.put(x, y + 1, STONE)
        paint(g, {(STEPS[0], y), (STEPS[0], y + 1)}, STONE)
    darken(g, {(x, CLIFF_FOOT + 2) for x in range(CLIFF[0], CLIFF[1] + 1)} & meadow, .3)
    darken(g, {(x, y) for x in range(CLIFF[0], CLIFF[1] + 1) for y in (CLIFF_FOOT + 3, CLIFF_FOOT + 4) if (x + y) % 2 == 0} & meadow, .3)

    # the pond
    px_, py_, pa, pb = POND
    paint(g, ell(px_, py_, pa + 3, pb + 2.6), DIRT_D)
    dither(g, ell(px_, py_, pa + 4.4, pb + 3.8) - ell(px_, py_, pa + 3, pb + 2.6), DIRT_D)
    water = ell(px_, py_, pa, pb)
    paint(g, water, WATER)
    paint(g, water & ell(px_ - 2, py_ - 2, pa - 3, pb - 3), blend(WATER, WATER_L, .35))
    paint(g, edge(water, 0, -1) | edge(water, -1, 0), WATER_D)
    for x, y, n in ((px_ - 9, py_ - 4, 4), (px_ + 2, py_ + 1, 5), (px_ - 4, py_ + 5, 3), (px_ + 6, py_ - 5, 3)):
        paint(g, rect(int(x), int(y), int(x) + n, int(y)), WATER_L)
    for cx, cy in ((px_ + 7, py_ + 4), (px_ - 9, py_ + 2)):                  # lily pads
        paint(g, ell(cx, cy, 2.6, 1.6), LEAF_L)
        g.put(int(cx), int(cy), LEAF_D)
    g.put(int(px_ + 8), int(py_ + 3), '#ff9ac0')
    for x, top in ((px_ - 14, py_ - 14), (px_ - 12, py_ - 17), (px_ + 13, py_ - 13), (px_ + 15, py_ - 16)):   # reeds
        paint(g, rect(int(x), int(top), int(x), int(top) + 9), LEAF_D)
        paint(g, rect(int(x), int(top) - 1, int(x), int(top) + 1), WOOD_D)

    # dirt: a patch round the fire, a path from it to every place
    spot = {pid: p['spot'] for pid, p in places.items()}
    ways = [
        [HUB, (104, 117), (89, 99), spot['cave']],
        [HUB, (120, 110), (120, CLIFF_FOOT + 1)],
        [(118, 104), spot['trips']],
        [HUB, (135, 116), (146, 100), (147, 88)],
        [HUB, (141, 147), spot['forge']],
        [HUB, (97, 143), spot['mail']],
        [HUB, (126, 152), (140, 176), (143, 210)],
        [(143, 208), (124, 224), spot['farm']],
        [(143, 208), (152, 219), spot['chest']],
    ]
    dirt = ell(HUB[0], HUB[1], 17, 11)
    for way in ways:
        dirt |= stroke(way, 4.6)
    dirt |= ell(spot['cave'][0], spot['cave'][1] - 3, 16, 5) | ell(spot['trips'][0], spot['trips'][1] - 3, 8, 5) | ell(spot['farm'][0], spot['farm'][1], 13, 5)
    dirt |= stroke(SOUTH_WAY, 4.6)
    path(g, dirt & (meadow | rect(STEPS[0], CLIFF_FOOT - 2, STEPS[1], CLIFF_FOOT + 2) | stroke(SOUTH_WAY, 4.6)))
    dither(g, ell(HUB[0], HUB[1] - 1, 12, 7.5) - ell(HUB[0], HUB[1] - 1, 8, 4.5), '#ecd096')   # firelight on the dirt

    # floors: flagstones at the forge, a stone round under the book, boards and a rug under the chest
    flagstones(g, ell(164, 143, 24, 10.5))
    flagstones(g, ell(72, 135, 15, 9.5), 4)
    cx, cy = spot['chest'][0], 211
    deck = rect(cx - 21, cy - 15, cx + 21, cy + 14)
    paint(g, deck, '#b98a56')
    for x, y in deck:
        if (y - cy) % 5 == 4 or (x + ((y - cy + 15) // 5) * 9) % 16 == 0:
            g.put(x, y, WOOD)
    paint(g, edge(deck, 0, -1) | edge(deck, -1, 0), '#dcb983')
    paint(g, {(x, y + 1) for x, y in edge(deck, 0, 1)} | {(x, y + 2) for x, y in edge(deck, 0, 1)}, WOOD_DD)
    paint(g, edge(deck, 0, 1) | edge(deck, 1, 0), WOOD_D)
    rug = rect(cx - 17, cy - 9, cx + 17, cy + 11)
    paint(g, rug, '#b33a3a')
    dither(g, rect(cx - 14, cy - 6, cx + 14, cy + 8), '#c95248')
    for k_, c in ((0, GOLD), (2, GOLD_D)):
        box = rect(cx - 17 + k_, cy - 9 + k_, cx + 17 - k_, cy + 11 - k_)
        paint(g, box - rect(cx - 16 + k_, cy - 8 + k_, cx + 16 - k_, cy + 10 - k_), c)
    for x in range(cx - 17, cx + 18, 2):                                     # fringe
        g.put(x, cy + 12, GOLD_L)

    # the ring's worn edge, then a shadow under everything that stands
    paint(g, ell(RING[0], RING[1], RING_A + 4.5, RING_B + 4), DIRT_D)
    dither(g, ell(RING[0], RING[1], RING_A + 6, RING_B + 5.5) - ell(RING[0], RING[1], RING_A + 4.5, RING_B + 4), DIRT_D)
    cast(g, RING[0] + 2, RING[1] + 2, RING_A + 5, RING_B + 4, .22)
    for name, (x0, y0, x1, y1) in FEET.items():
        if name not in ('campfire',):
            cast(g, (x0 + x1) / 2 + 1.5, y1 + .5, (x1 - x0) / 2 + 3, 2.6 if x1 - x0 < 20 else 3.6)

    # rubble at the cliff's foot (the wood round the clearing, its bushes and stones: `widen`)
    for seed, (x, y) in enumerate(((184, 73), (46, 74), (192, 76))):
        g.paste(rock(seed), x, y)

    # a row of trees on the shelf
    for i, x in enumerate(range(CLIFF[0] + 8, CLIFF[1] - 4, 17)):                # the back row on the shelf
        if abs(x - 120) > 14:
            plant(g, g, x, 25 + (i * 7) % 3, 300 + i, 9.5, .4, FAR_LINE, stem=0)
    for i, x in enumerate((30, 52, 75, 97, 143, 165, 188, 210)):                  # the front row, with trunks
        plant(g, g, x + (i * 5) % 3 - 1, CLIFF_TOP - 4, 500 + i, 10.5 + (i * 3) % 2, .1, stem=3)
    plant(g, g, 123, 24, 77, 8.5, .42, FAR_LINE, stem=0)                          # the trail goes in under the trees

    # the trees at the clearing's edge are props (scene: they can be shaken); only their shadows are here
    for x, y, r in EDGE_TREES:
        cast(g, x + 2, y, r * .82, r * .3)
    return g, front


# ------------------------------------------------------------ the wood round the clearing
# The clearing is drawn as it always was (W x H, the numbers above), then set in a larger picture with an open wood
# round it: grass one walks on among a few trees and bushes, then a thick row where it gets too dense to go on, and
# the forest's tile past that. One walks to those natural limits: the cliff, the thick of the wood, the pond.
# As wide as the widest screens show (2560 x 1440 at the largest zoom: 430; an ultrawide one: about 570): the
# page's own forest tile past the picture is never seen. (Every map is seen at the same size: no zooming in instead.)
OX, OE, OB = 160, 240, 48               # the wood added west (whole tiles: the forest tile keeps its place), east, south
WW, WH = W + OX + OE, H + OB            # the picture as the game has it
OPEN = (OX - 14, CLIFF_FOOT + 4, OX + W + 29, WH - 22, 26)   # the open wood: a box with round corners (x0, y0, x1, y1, corner)
WAY_X = 121 + OX                        # the way south, on through the wood to the picture's foot
SPAWN_W = (SPAWN[0] + OX, SPAWN[1])     # the start and the core, in the wide picture
CORE_W = (CORE[0] + OX, CORE[1], CORE[2] + OX, CORE[3])
WOOD_MIX = (('tree-0', 6), ('tree-1', 6), ('tree-2', 6), ('tree-3', 5), ('tree-4', 5), ('tree-6', 7), ('tree-7', 7), ('tree-8', 6),
            ('tree-9', 6), ('big-oak-0', 5), ('big-oak-1', 4), ('big-pine-0', 5), ('big-pine-1', 5), ('big-birch-0', 3), ('big-snag-0', 1))
OPEN_MIX = (('bush-0', 3), ('bush-1', 3), ('bush-2', 3), ('bush-3', 3), ('big-birch-1', 2), ('big-oak-0', 2), ('tree-1', 2), ('tree-7', 2),
            ('big-pine-1', 2), ('tree-3', 1), ('rock', 2), ('stump-0', 2), ('stump-1', 2), ('log-0', 2), ('log-1', 2))


def noise(x, y, size, seed=0):
    """Smooth value noise in [0, 1]: a random value at every `size` pixels, eased between them."""
    def at(i, j):
        return ((i * 73856093) ^ (j * 19349663) ^ (seed * 83492791)) % 1009 / 1008
    gx, gy = x / size, y / size
    i, j = math.floor(gx), math.floor(gy)
    fx, fy = gx - i, gy - j
    fx, fy = fx * fx * (3 - 2 * fx), fy * fy * (3 - 2 * fy)
    top = at(i, j) + (at(i + 1, j) - at(i, j)) * fx
    bot = at(i, j + 1) + (at(i + 1, j + 1) - at(i, j + 1)) * fx
    return top + (bot - top) * fy


def depth(x, y):
    """How far a point is into the thick of the wood, past the open wood's edge (0 or less: in the open). The edge
    wanders in and out, as a wood's does."""
    x0, y0, x1, y1, r = OPEN
    dx = max(x0 + r - x, 0, x - (x1 - r))
    dy = max(y0 + r - y, 0, y - (y1 - r))
    return math.hypot(dx, dy) - r + (noise(x, y, 41, 3) - .5) * 22


def clearing_sets():
    """Where the clearing lets one walk and what stands in it, as sets of points in the clearing's own numbers."""
    ground = {(x, y) for x, y in poly(MEADOW) if y > CLIFF_FOOT + 1}
    solid = set()
    for x0, y0, x1, y1 in FEET.values():
        solid |= rect(x0, y0, x1, y1)
    solid |= ell(RING[0], RING[1], RING_A + 3, RING_B + 3)
    solid |= ell(POND[0], POND[1], POND[2] + 3, POND[3] + 3)
    for x, y, _ in EDGE_TREES:
        solid |= rect(x - 3, y - 4, x + 3, y)
    for x, y, _ in CLEARING_BUSHES:
        solid |= rect(x - 6, y - 3, x + 6, y)
    return ground, solid


SHELF_Y = 21                            # the shelf over the cliff starts here: above it, the wood (`widen`)
SMALL_MIX = (('bush-0', 3), ('bush-1', 3), ('bush-2', 2), ('bush-3', 2), ('stump-0', 2), ('stump-1', 2), ('log-0', 2), ('log-1', 2), ('rock', 2))


def kept_part():
    """The clearing's pixels the wide picture keeps (its own numbers): the meadow, the cliff and its shelf, the way south
    (and over the shelf, the crowns of its back row: `widen` keeps those of the pixels above SHELF_Y that are not the tile)."""
    return poly(MEADOW) | rect(CLIFF[0], SHELF_Y, CLIFF[1], CLIFF_FOOT + 3) | stroke(SOUTH_WAY, 4.6)


def lawn_of(ground):
    """The clearing's plain grass (its own numbers): where small things may lie or stand, off its paths, floors and sand."""
    out = set()
    for x, y in poly(MEADOW):
        if 0 <= x < W and CLIFF_FOOT + 6 < y < H:
            r, g, b = ground.p[y][x][:3]
            if g > r + 12 and g > b + 8:
                out.add((x, y))
    return out


def over_shelf(ground, tile):
    """What the clearing drew above the shelf (its back row's crowns, the trail): its own numbers."""
    return {(x, y) for y in range(SHELF_Y) for x in range(CLIFF[0], CLIFF[1] + 1) if ground.p[y][x] != tile.p[y % 32][x % 32]}


def wood_trees(kept, lawn, places):
    """The trees, bushes and stones of the wood round the clearing, and a few small things in the clearing's grass:
    [(name, (x, y) its foot)] in the wide picture."""
    rnd = lcg(919)

    def pick(weights):
        r, acc = next(rnd) * sum(w for _, w in weights), 0
        for name, w in weights:
            acc += w
            if r < acc:
                return name
        return weights[-1][0]

    out = []
    # what already stands, (x, y of its foot, width, height, its trunk's height): the clearing's own trees, then each one
    # placed. No trunk may rise into another's leaves, and no two feet stand closer than a stride.
    stood = [(x + OX, y, 2 * r + 6, 2 * r + 16, 8) for x, y, r in EDGE_TREES]
    spots = [(sp[0] + OX, sp[1]) for _, _, _, _, sp, _ in PLACES] + [SPAWN_W]

    def trunk(name, h):
        return 0 if name.startswith(('bush', 'stump', 'log')) or name == 'rock' else max(8, int(h * .32))

    def fits(x, y, w, h, t):
        for sx, sy in spots:                                   # (nobody at a place hidden behind it)
            if abs(sx - x) < w / 2 + 4 and y - h < sy - 6 < y:
                return False
        for ox, oy, ow, oh, ot in stood:
            dx = abs(x - ox)
            if math.hypot(dx, (y - oy) * 1.4) < 10:
                return False
            if dx >= (w + ow) / 2 * .8:
                continue
            (fy, fh_, ft), (by, bw, bh) = ((y, h, t), (oy, ow, oh)) if y >= oy else ((oy, oh, ot), (y, w, h))
            if ft and dx < bw * .45 and fy - ft < by - bh * .22:    # the front one's trunk in the back one's leaves
                return False
        return True

    for gy in range(2, WH + 30, 11):
        for gx in range(-4 + (gy // 11 % 2) * 7, WW + 8, 15):
            x, y = gx + int(next(rnd) * 11) - 5, gy + int(next(rnd) * 7) - 3
            clump = noise(x, y, 46, 7)                                    # (trees stand in clumps, with gaps between)
            if not (0 <= x < WW and 0 <= y < WH):
                continue
            over = y < SHELF_Y + 4 and CLIFF[0] + OX + 4 <= x <= CLIFF[1] + OX - 4     # (behind the shelf: hidden from the foot up)
            if not over and any((x - OX + dx, y + dy) in kept for dx, dy in ((0, 0), (-12, 0), (12, 0), (0, -6), (0, 9), (-9, 6), (9, 6), (-9, -4), (9, -4))):
                continue
            if over and abs(x - OX - 120) < 12:                            # (the trail goes in there)
                continue
            if math.hypot((x - OX - POND[0]) / 1.6, y - POND[1]) < 34:            # (the pond stays in the open)
                continue
            if abs(x - WAY_X) < (18 if depth(x, y) > 0 else 13) and y > 200:     # (the way south goes out between them)
                continue
            d = depth(x, y)
            if over:                                                       # behind the shelf: close, so its top is wood
                name = pick(WOOD_MIX)
            elif d <= 0:
                if next(rnd) > .05 + .14 * clump:                           # the open wood: a few, to walk among
                    continue
                name = pick(OPEN_MIX)
            elif d <= 15:
                if next(rnd) < .04:                                        # where it gets too thick to go on: a close row
                    continue
                name = pick(WOOD_MIX)
            else:
                if next(rnd) > .15 + .5 * clump ** 1.5:                     # behind: the deep wood, close in clumps, the floor between
                    continue
                name = pick(WOOD_MIX)
            im = wood_pic(name, False)
            t = trunk(name, im.h)
            if not fits(x, y, im.w, im.h, t):
                continue
            stood.append((x, y, im.w, im.h, t))
            out.append((name, (x, y)))
    # the clearing's grass: here and there a bush, a stump, a fallen log or a stone, clear of the paths and the places
    boxes = [(p['at'][0] - 6, p['at'][1] - 6, p['at'][0] + p['size'][0] + 6, p['base'] + 8) for p in places.values()]
    boxes += [(x0 + OX - 6, y0 - 8, x1 + OX + 6, y1 + 6) for x0, y0, x1, y1 in FEET.values()]
    for gy in range(CLIFF_FOOT + 14, H, 12):
        for gx in range(OX + (gy // 12 % 2) * 8, OX + W, 16):
            x, y = gx + int(next(rnd) * 9) - 4, gy + int(next(rnd) * 7) - 3
            if next(rnd) > .2 + .5 * noise(x, y, 40, 13):
                continue
            name = pick(SMALL_MIX)
            im = wood_pic(name, False)
            half = im.w // 2
            if not all((x - OX + dx, y + dy) in lawn for dx in range(-half - 3, half + 4, 3) for dy in (-5, -2, 0, 3)):
                continue
            if any(x0 <= x + dx <= x1 and y0 <= y + dy <= y1 for x0, y0, x1, y1 in boxes for dx in (-half, 0, half) for dy in (-im.h + 2, 0)):
                continue
            if any(math.hypot(x - sx, y - sy) < 22 for sx, sy in spots):
                continue
            if not fits(x, y, im.w, im.h, 0):
                continue
            stood.append((x, y, im.w, im.h, 0))
            out.append((name, (x, y)))
    return out


def walk_rows(trees):
    """The grid of squares the character's feet may be on, in the wide picture.

    Open ground is the clearing's grass, paths and floors below the cliff, the open wood round it and the way south.
    Closed is the foot of everything that stands (FEET, the trees and bushes), the ring and the pond.
    """
    ground, solid = clearing_sets()
    ground = {(x + OX, y) for x, y in ground}
    solid = {(x + OX, y) for x, y in solid}
    for name, (x, y) in trees:
        half = 6 if 'oak' in name or name.startswith('bush') else 2 if name == 'rock' else 5 if name.startswith('stump') else 4
        if name.startswith('log'):
            half = wood_pic(name, False).w // 2 - 2
        solid |= rect(x - half, y - 3, x + half, y + 1)
    cliff = rect(CLIFF[0] + OX, 0, CLIFF[1] + OX, CLIFF_FOOT + 1)
    way = {(x, y) for x, y in stroke([(SOUTH_WAY[0][0] + OX, SOUTH_WAY[0][1])] + [(x + OX, y) for x, y in SOUTH_WAY[1:-1]] + [(WAY_X, WH - 6)], 6)}

    def open_(x, y):
        return (x, y) in ground or (x, y) in way or (depth(x, y) <= 0 and (x, y) not in cliff)

    rows = []
    for cy in range(WH // CELL):
        row = ''
        for cx in range(WW // CELL):
            x0, y0 = cx * CELL, cy * CELL
            # the feet are about six pixels wide, so a square needs clear ground a little to each side
            box = rect(x0 - 2, y0, x0 + CELL + 1, y0 + CELL - 1)
            ok = 2 <= x0 - 2 and x0 + CELL + 1 < WW - 2 and y0 + CELL - 1 < WH - 4 and all(open_(x, y) for x, y in box) and not (box & solid)
            row += '1' if ok else '0'
        rows.append(row)
    return rows


def wood_pic(name, snow):
    """A picture of the wood: the Forest's own trees and bushes (tools/art/forest.py), and a stone."""
    import forest                                                           # (here: it imports this file)
    if name == 'rock':
        return winter.snowy(rock(5)) if snow else rock(5)
    if name.startswith(('stump', 'log')):
        kind, n = name.split('-')
        im = (stump if kind == 'stump' else fallen_log)(int(n))
        return winter.snowy(im) if snow else im
    return forest.edge_pic(name, snow)


def place_wood(trees, rows):
    """Which of the wood is a prop (a player may stand both behind and in front of it) and which is painted: in the
    top layer (one may stand only behind it) or on the ground. Returns (props, ground, front): [{name, at, size, base}]."""
    on = {(cx, cy) for cy, row in enumerate(rows) for cx, c in enumerate(row) if c == '1'}

    def stands(x0, x1, y0, y1):
        return any((cx, cy) in on for cy in range(max(0, y0 // CELL), y1 // CELL + 1) for cx in range(max(0, (x0 - 8) // CELL), (x1 + 8) // CELL + 1))

    props, ground, front = [], [], []
    for name, (x, y) in trees:
        im = wood_pic(name, False)
        at = (x - im.w // 2, y - im.h + 1)
        item = {'name': name, 'at': at, 'size': (im.w, im.h), 'base': y}
        if y < SHELF_Y + 4 and CLIFF[0] + OX - 14 <= x <= CLIFF[1] + OX + 14:
            ground.append(item)             # (behind the cliff's shelf, where nobody goes: under its back row, `plant_wood`)
        else:
            props.append(item)              # (every one stands with the players, in the order of its foot: none clips another)
    return props, ground, front


def widen(ground, front, tile, painted, shelf_top):
    """The clearing's picture (and its top layer) set in the wide one, the open wood's grass round it, the forest's
    tile past the thick of the wood, the way south and the trees' shadows: (ground, front), with no trees yet
    (`plant_wood` paints them, in summer or winter: winter is made from this, as the clearing's is)."""
    kept = kept_part()
    g = Img(WW, WH)
    f = Img(WW, WH)
    for y in range(WH):
        for x in range(WW):
            if (x - OX, y) in kept or (x - OX, y) in shelf_top:
                g.p[y][x] = ground.p[y][x - OX]
                f.p[y][x] = front.p[y][x - OX]
                continue
            d = depth(x, y)
            h = ((x * 73856093) ^ (y * 19349663)) & 1023
            if d > 4:                                                      # the wood's floor: moss, darker the deeper in
                c = '#244a2c' if h < 170 else '#3c7040' if h > 985 else '#2f5e36'
                g.p[y][x] = blend(blend(GRASS, '#123a2a', .32), c, min(1, (d - 4) / 14))
            else:
                c = blend(GRASS, GRASS_D, .55) if h < 22 else blend(GRASS, GRASS_L, .5) if h > 1006 else col(GRASS)
                g.p[y][x] = blend(c, '#123a2a', min(.32, max(0, (d + 16) / 20 * .32)))       # (darker towards the thick of it)
    if True:                                                               # a few flowers and tufts in the open wood
        rnd = lcg(77)
        for _ in range(900):
            x, y = int(next(rnd) * WW), int(next(rnd) * WH)
            if depth(x, y) > -3 or (x - OX, y) in kept:
                continue
            if next(rnd) < .12:
                g.put(x, y, ('#fff4d6', '#ffd24a', '#ff9ac0', '#cfe6ff')[int(next(rnd) * 4)])
            else:
                for q in ((x, y), (x + 1, y - 1), (x + 2, y)):
                    g.put(q[0], q[1], GRASS_D)
    # the way south, on through the wood to the foot
    way = stroke([(WAY_X, H - 14), (WAY_X - 1, H + 14), (WAY_X, WH - 8)], 4.6) - {(x + OX, y) for x, y in kept}
    path(g, way, 9)
    # the trees' shadows, then the trees, back to front
    for item in painted['props'] + painted['ground'] + painted['front']:
        x, y, r = item['at'][0] + item['size'][0] // 2, item['base'], item['size'][0] * .38
        if depth(x, y) < 8:
            cast(g, x + 2, y, r, r * .32, .25)
    return g, f


def snow_floor(g, shelf_top):
    """In winter the wood's floor lies under snow too, in the trees' shade the deeper in."""
    kept = kept_part() | shelf_top
    for y in range(WH):
        for x in range(WW):
            d = depth(x, y)
            if d > 4 and (x - OX, y) not in kept:
                h = ((x * 73856093) ^ (y * 19349663)) & 1023
                c = '#c9d3e2' if h < 150 else '#f2f6fb' if h > 1000 else '#dde5ef'
                g.p[y][x] = blend(c, '#8fa0b8', min(.45, (d - 4) / 40))


def dress_ground(g, snow, lawn):
    """The open wood's ground, the small things one walks over, in clusters: flowers, toadstools, pebbles, tall tufts
    and a few fallen leaves; in winter dry grass through the snow, twigs, pebbles with snow on, little drifts."""
    kept = kept_part()
    rnd = lcg(4242)

    def free(x, y):
        if (x - OX, y) in lawn:
            return True
        return 2 < x < WW - 3 and 2 < y < WH - 3 and depth(x, y) <= -2 and (x - OX, y) not in kept and abs(x - WAY_X) > 7

    flowers = (('#fff4d6', '#ffd24a'), ('#ff9ac0', '#fff4d6'), ('#cfe6ff', '#fff4d6'), ('#ffd24a', '#e8913a'), ('#c89bff', '#fff4d6'))
    for _ in range(1100):
        cx, cy = next(rnd) * WW, next(rnd) * WH
        if not free(int(cx), int(cy)) or next(rnd) > .25 + .75 * noise(cx, cy, 30, 11):
            continue
        kind = next(rnd)
        if snow:
            if kind < .45:                                                 # dry grass through the snow
                for _ in range(3 + int(next(rnd) * 4)):
                    x, y = int(cx + next(rnd) * 10 - 5), int(cy + next(rnd) * 6 - 3)
                    if free(x, y):
                        for k in range(2 + int(next(rnd) * 2)):
                            g.put(x + (k % 2) * (1 if next(rnd) < .5 else -1), y - k, '#c8a86a' if k else '#9c7d48')
            elif kind < .65:                                               # twigs
                x, y = int(cx), int(cy)
                for k in range(4 + int(next(rnd) * 3)):
                    if free(x + k, y - k // 3):
                        g.put(x + k, y - k // 3, '#5a3820')
                g.put(x + 2, y - 2, '#5a3820')
            elif kind < .82:                                               # pebbles, snow on them
                for _ in range(2 + int(next(rnd) * 3)):
                    x, y = int(cx + next(rnd) * 8 - 4), int(cy + next(rnd) * 5 - 2)
                    if free(x, y) and free(x + 1, y):
                        g.put(x, y, '#7d8597'); g.put(x + 1, y, '#5d6577'); g.put(x, y - 1, '#ffffff')
            else:                                                          # a little drift: shade under its lip
                for x in range(int(cx) - 6, int(cx) + 7):
                    y = int(cy + ((x - cx) / 6) ** 2 * 2)
                    if free(x, y):
                        g.put(x, y, '#b8c4d8'); g.put(x, y - 1, '#ffffff')
            continue
        if kind < .4:                                                      # a cluster of flowers, two colours
            a, b = flowers[int(next(rnd) * len(flowers))]
            for _ in range(8 + int(next(rnd) * 9)):
                x, y = int(cx + next(rnd) * 14 - 7), int(cy + next(rnd) * 8 - 4)
                if free(x, y) and free(x, y + 1):
                    g.put(x, y + 1, LEAF_D)
                    g.put(x, y, a if next(rnd) < .7 else b)
        elif kind < .6:                                                    # tall tufts
            for _ in range(3 + int(next(rnd) * 4)):
                x, y = int(cx + next(rnd) * 12 - 6), int(cy + next(rnd) * 6 - 3)
                for dx, dy in ((0, 0), (0, -1), (0, -2), (-1, -1), (1, -1), (1, -3)):
                    if free(x + dx, y + dy):
                        g.put(x + dx, y + dy, LEAF_D if dy > -2 else LEAF)
        elif kind < .72:                                                   # toadstools
            for _ in range(2 + int(next(rnd) * 3)):
                x, y = int(cx + next(rnd) * 8 - 4), int(cy + next(rnd) * 5 - 2)
                if free(x - 1, y - 2) and free(x + 1, y):
                    g.put(x, y, '#fff1c8'); g.put(x, y - 1, '#fff1c8')
                    for dx in (-1, 0, 1):
                        g.put(x + dx, y - 2, '#d8402c')
                    g.put(x, y - 3, '#d8402c'); g.put(x - 1, y - 2, '#ffffff')
        elif kind < .86:                                                   # pebbles
            for _ in range(2 + int(next(rnd) * 4)):
                x, y = int(cx + next(rnd) * 10 - 5), int(cy + next(rnd) * 6 - 3)
                if free(x, y) and free(x + 1, y):
                    g.put(x, y, '#9aa3b5'); g.put(x + 1, y, '#6b7385'); g.put(x, y - 1, '#c3cad8')
        else:                                                              # a few fallen leaves
            for _ in range(4 + int(next(rnd) * 5)):
                x, y = int(cx + next(rnd) * 14 - 7), int(cy + next(rnd) * 8 - 4)
                if free(x, y):
                    g.put(x, y, ('#d89a3c', '#b8622c', '#e8c25a')[int(next(rnd) * 3)])


def plant_wood(g, f, painted, snow, tile, shelf_top):
    """The wood's trees that are not props, painted on the ground (behind the shelf's back row) or in the top layer;
    the rim kept the tile."""
    shelf = shelf_top | rect(CLIFF[0], SHELF_Y, CLIFF[1], CLIFF_TOP + 2)
    under = {(x + OX, y): g.p[y][x + OX] for x, y in shelf}
    for i in sorted(painted['ground'], key=lambda i: i['base']):
        g.paste(wood_pic(i['name'], snow), *i['at'])
    for (x, y), c in under.items():
        g.p[y][x] = c
    for i in sorted(painted['front'], key=lambda i: i['base']):
        f.paste(wood_pic(i['name'], snow), *i['at'])
    for x in range(WW):                                                    # the rim is the forest's tile itself
        for y in (0, WH - 1):
            g.p[y][x] = tile.p[y % 32][x % 32]
            f.p[y][x] = col(T)
    for y in range(WH):
        for x in (0, WW - 1):
            g.p[y][x] = tile.p[y % 32][x % 32]
            f.p[y][x] = col(T)
    return g, f


def check_layout(rows, places, front):
    """Stops the build if a place cannot be used: every spot must be open, in the clear, apart from the
    others, and reachable from the start."""
    def is_open(x, y):
        return 0 <= y // CELL < len(rows) and 0 <= x // CELL < len(rows[0]) and rows[y // CELL][x // CELL] == '1'

    def hidden(x, y):
        return any(front.get(px_, py_)[3] for px_ in range(x - 8, x + 8) for py_ in range(y - 21, y + 1))

    if not is_open(*SPAWN_W) or hidden(*SPAWN_W):
        sys.exit(f'outpost: the start {SPAWN_W} is not on open ground in plain view')
    seen = {(SPAWN_W[0] // CELL, SPAWN_W[1] // CELL)}
    todo = list(seen)
    while todo:
        cx, cy = todo.pop()
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            q = (cx + dx, cy + dy)
            if q not in seen and is_open(q[0] * CELL, q[1] * CELL):
                seen.add(q)
                todo.append(q)
    x0, y0, x1, y1 = CORE_W
    ids = list(places)
    for pid in ids:
        p = places[pid]
        sx, sy = p['spot']
        if not is_open(sx, sy):
            sys.exit(f'outpost: {pid} is used from {p["spot"]}, which is not open ground')
        if (sx // CELL, sy // CELL) not in seen:
            sys.exit(f'outpost: {pid} cannot be walked to from the start')
        if hidden(sx, sy):
            sys.exit(f'outpost: a tree top would cover the character standing at {pid}')
        if sy < p['base'] - 2:
            sys.exit(f'outpost: {pid} would be used from behind')
        corners = (p['spot'], p['label'], p['at'], (p['at'][0] + p['size'][0], p['at'][1] + p['size'][1]))
        if not all(x0 - 2 <= x <= x1 + 2 and y0 - 12 <= y <= y1 + 2 for x, y in corners):
            sys.exit(f'outpost: {pid} does not fit inside the core {CORE_W}: {corners}')
        for other in ids:
            if other == pid:
                continue
            q = places[other]
            if q['at'][0] <= sx < q['at'][0] + q['size'][0] and q['at'][1] <= sy < q['at'][1] + q['size'][1]:
                sys.exit(f'outpost: the spot of {pid} is inside the picture of {other}')
            if other > pid:
                if math.hypot(sx - q['spot'][0], sy - q['spot'][1]) < 16:
                    sys.exit(f'outpost: {pid} and {other} are used from the same spot')
                if abs(p['label'][0] - q['label'][0]) < 34 and abs(p['label'][1] - q['label'][1]) < 14:
                    sys.exit(f'outpost: the name plates of {pid} and {other} would overlap')
    for x, y in FARM['duel']:
        if ((x - RING[0]) / (RING_A - 4)) ** 2 + ((y - RING[1]) / (RING_B - 2)) ** 2 > 1:
            sys.exit(f'outpost: a creature at {(x, y)} would stand outside the ring')
    return len(seen)


# ------------------------------------------------------------- the data file
# The comment at the top of js/data/outpost.js. The game reads the file; this says what each part means.
HEADER = """\
// The outpost: the small world the player walks around in. Everything is in art pixels, with (0, 0)
// at the top left of the world picture.
//
// Written by tools/art/build.py (tools/art/world.py), which also draws the pictures: change the layout
// there, not here.
//
//   size     the world picture, [width, height]
//   core     [x0, y0, x1, y1]: the part with every place in it; screens are scaled to show all of it
//   spawn    where the character first stands (its feet)
//   cell     the size of one square of `walk`
//   walk     the squares the character's feet may be on: one string per row, '1' = open
//   places   what can be visited, by id. `sprite` is assets/world/<sprite>.png, drawn with its top left
//            at `at`; `base` is the y of its foot line (what is lower on the screen is drawn in front);
//            `spot` is where the character stands to use it and `face` the way it then looks ('up',
//            'down', 'left' or 'right'); `label` is where the name plate sits (centre x, bottom y);
//            `inside`, if there, is the middle of a dark opening in the picture that words fit in;
//            `open`, if there, is the sprite shown while its menu is open
//   props    scenery drawn in the same depth order
//   A place or a prop whose picture moves is a strip of `frames` pictures side by side, each shown for
//   `ms`; its `size` is the size of one frame.
//   farm     the training ring: `duel` is where the two creatures seen sparring stand (their feet; one of
//            the squad, then one of the stage) and `dummy` where the dummy stands while the Farm is off
//   minis    the small creature pictures (assets/mini/<id>.png), cut out of the card pictures,
//            [width, height] each
//   seasons  the outpost in a season of its own (winter, by the date: js/game/season.js): its ground,
//            top layer and tile (what fills the screen round it), and its places and props, which name
//            pictures of their own (the same places, at the same spots)
//
// `farm.dummySize` is the size of the dummy's picture
// (assets/world/dummy.png); the dummy and the creatures stand with the middle of their bottom edge on
// their position. Every creature looks right or straight out of the picture, so one mirrored looks left.
"""


def _flat(value):
    return json.dumps(value, separators=(', ', ': '))


def write_data(path, data):
    lines = []
    for key, value in data.items():
        if isinstance(value, dict):
            body = ',\n'.join(f'        {json.dumps(k)}: {_flat(v)}' for k, v in value.items())
            lines.append(f'    {json.dumps(key)}: {{\n{body}\n    }}')
        elif isinstance(value, list) and value and isinstance(value[0], (str, dict)):
            body = ',\n'.join(f'        {_flat(v)}' for v in value)
            lines.append(f'    {json.dumps(key)}: [\n{body}\n    ]')
        else:
            lines.append(f'    {json.dumps(key)}: {_flat(value)}')
    with open(path, 'w', encoding='utf-8', newline='\n') as f:
        f.write(HEADER + 'export const OUTPOST = {\n' + ',\n'.join(lines) + '\n};\n')


# ------------------------------------------------------------------ winter
# The clearing in winter (tools/art/winter.py): under snow, the pond frozen, coloured lights blinking on the
# shop's eaves and round the deck under the chest, and a snowman by the pond. What moves (the fire, the
# torches, the smoke, the furnace's glow) is the same in both seasons.
NO_SNOW = {'campfire', 'torch', 'smoke', 'forgeglow'}
DEEP = {'cottage': 5, 'forge': 3, 'cave': 3}          # snow on a roof lies deeper than on a post
FLOORS = {'ring'}                                     # a picture whose sand is under the snow too
SNOWMAN = (199, 181)
BULBS = ('#ff4a4a', '#ffd24a', '#5ae06a', '#4aa8ff')


def roof_snow(img, rows=7):
    """A thick cover of snow on a roof of red tiles: its top `rows` rows, with a wavy edge below."""
    out = img.copy()
    tile = lambda c: c[3] and c[0] > 130 and c[0] > c[1] * 1.4 and c[2] < 110
    for x in range(img.w):
        top = next((y for y in range(img.h) if tile(img.p[y][x])), None)
        if top is None:
            continue
        n = rows + round(1.2 * math.sin(x * .7) + .8 * math.sin(x * 1.9 + 1))
        for k in range(n):
            if top + k < img.h and tile(img.p[top + k][x]):
                out.p[top + k][x] = hx(winter.SNOW_L if k < 2 else winter.SNOW if k < n - 1 else winter.SNOW_D)
    return out


def snowman():
    im = Img(18, 24)
    for cx, cy, r in ((9, 17.5, 6.4), (9, 10, 4.9), (9, 4.2, 3.6)):
        body = ell(cx, cy, r, r * .92)
        paint(im, body, winter.SNOW)
        paint(im, {(x, y) for x, y in body if x > cx + r * .35 or y > cy + r * .45}, winter.SNOW_D)
        paint(im, {(x, y) for x, y in body if x < cx - r * .2 and y < cy - r * .2}, winter.SNOW_L)
    paint(im, {(8, 3), (10, 3)}, D)                                   # coal eyes, a carrot nose
    paint(im, {(9, 5), (10, 5), (11, 5)}, '#f08a2a')
    paint(im, rect(5, 7, 13, 7), '#d8303a')                           # a scarf
    paint(im, {(11, 8), (11, 9), (12, 9)}, '#a8202a')
    for y in (10, 12, 16):                                            # buttons
        im.put(9, y, hx(D))
    for x, y in ((3, 9), (2, 8), (1, 7), (1, 6), (15, 9), (16, 8), (17, 7)):   # stick arms
        im.put(x, y, hx(WOOD_D))
    paint(im, rect(6, 0, 12, 0), D)                                   # a hat
    return outline(im)


def lights(pts, spacing=3, sag=1.5, hook=9):
    """A string of bulbs along `pts` (a polyline in the strip's own pixels), sagging between its hooks:
    two frames, the bulbs lit by turns."""
    wire = []
    for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
        n = max(1, int(max(abs(x1 - x0), abs(y1 - y0))))
        for i in range(n):
            t = i / n
            x, y = x0 + (x1 - x0) * t, y0 + (y1 - y0) * t
            along = len(wire)
            y += sag * math.sin(math.pi * (along % hook) / hook) if y0 == y1 else 0
            wire.append((round(x), round(y)))
    wire.append(pts[-1])
    w = max(x for x, _ in wire) + 2
    h = max(y for _, y in wire) + 3
    strip = Img(w * 2, h)
    for f in (0, 1):
        for x, y in wire:
            strip.put(f * w + x, y, hx('#2a2030'))
        for k, (x, y) in enumerate(wire[1::spacing]):
            c = hx(BULBS[k % len(BULBS)])
            lit = (k + f) % 2 == 0
            strip.put(f * w + x, y + 1, c if lit else blend(c, hx('#202030'), .55))
            if lit:
                strip.put(f * w + x, y + 2, blend(c, hx('#ffffff'), .5))
    return strip, w


def winter_scene(places, props, ground, front, tile):
    """The clearing in winter: (ground, front, tile, places, props), with every picture its winter one
    (a picture that does not change keeps its name)."""
    wtile = winter.recolour(tile, grass=False)
    wtile = winter.caps(wtile, 3, above=lambda x: wtile.p[31][x % 32])
    wground = winter.caps(winter.recolour(ground), 3, above=lambda x: wtile.p[31][x % 32])
    wfront = winter.caps(winter.recolour(front, grass=False), 3)
    for x in range(WW):                               # the rim is the tile itself, as in summer
        for y in (0, WH - 1):
            wground.p[y][x] = wtile.p[y % 32][x % 32]
    for y in range(WH):
        for x in (0, WW - 1):
            wground.p[y][x] = wtile.p[y % 32][x % 32]
    wplaces = {}
    for pid, p in places.items():
        q = dict(p)
        if p['sprite'] not in NO_SNOW:
            img = winter.snowy(p['img'], DEEP.get(p['sprite'], 2), dirt=p['sprite'] in FLOORS)
            q.update(sprite=f"{p['sprite']}-winter", img=roof_snow(img) if p['sprite'] == 'cottage' else img)
            if 'open' in p:
                q.update(open=f"{p['open']}-winter", open_img=winter.snowy(p['open_img']))
            if 'alt' in p:
                q['alt'] = {f'{k}-winter': winter.snowy(v) for k, v in p['alt'].items()}
        wplaces[pid] = q
    wprops = []
    for p in props:
        q = dict(p)
        if p['sprite'] not in NO_SNOW:
            q.update(sprite=f"{p['sprite']}-winter", img=winter.snowy(p['img']))
        wprops.append(q)
    # the lights: on the shop's eaves (under the roof's last row of tiles), round the deck under the chest
    shop = places['shop']
    roof = [y for y, row in enumerate(shop['img'].p) if sum(1 for c in row if c[3] and c[0] > 150 and c[1] < 120 and c[2] < 100) > shop['img'].w // 2]
    cols = [x for x in range(shop['img'].w) if any(shop['img'].p[y][x][3] for y in range(shop['img'].h))]
    x0, x1, ey = cols[0] + 2, cols[-1] - 2, roof[-1] + 1
    strip, w = lights([(0, 0), (x1 - x0, 0)])
    wprops.append({'sprite': 'lights-eaves', 'img': strip, 'at': (shop['at'][0] + x0, shop['at'][1] + ey), 'size': (w, strip.h),
                   'base': shop['base'] + 1, 'frames': 2, 'ms': 700})
    import xmas                                                             # (here: it imports this file)
    wprops += xmas.eaves(wplaces, {'forge': [(17, 32, 8)]})                  # (and on the forge, as on every map's houses)
    cx, cy = places['chest']['spot'][0], 211
    box = [(0, 0), (42, 0), (42, 29), (0, 29), (0, 1)]
    strip, w = lights(box, spacing=4, sag=0)
    wprops.append({'sprite': 'lights-deck', 'img': strip, 'at': (cx - 21, cy - 16), 'size': (w, strip.h),
                   'base': cy - 15, 'frames': 2, 'ms': 900})
    man = snowman()
    sx, sy = SNOWMAN[0] + OX, SNOWMAN[1]
    cast(wground, sx + 7, sy + 18, 6, 1.8, .2)
    wprops.append({'sprite': 'snowman', 'img': man, 'at': (sx, sy), 'size': (man.w, man.h), 'base': sy + man.h - 1})
    return wground, wfront, wtile, wplaces, wprops


# ---------------------------------------------------------- looking at it
def compose(g, front, places, props, hero, shade, ring_life):
    """The outpost as the page shows it: the ground, everything standing on it from the back to the front
    (the order of `base`; things on the same line in the order the page makes them), then the top layer."""
    out = g.copy()
    todo = []
    for p in places.values():
        todo.append((p['base'], len(todo), p['img'], p['at'], p.get('frames', 1)))
    for p in props:
        todo.append((p['base'], len(todo), p['img'], p['at'], p.get('frames', 1)))
    stand = crop(hero, 0, 0, 15, 21)
    todo.append((SPAWN_W[1], len(todo), stand, (SPAWN_W[0] - 8, SPAWN_W[1] - 21), 'hero'))
    for img, (x, y), mirrored in ring_life:
        todo.append((places['farm']['base'] + 1, len(todo), flip(img) if mirrored else img, (x - img.w // 2, y - img.h), 1))
    for _, _, img, at, frames in sorted(todo, key=lambda t: t[:2]):
        if frames == 'hero':
            over(out, shade, at[0] + 2, at[1] + 22 + 2 - shade.h, .45)
        elif frames > 1:
            img = crop(img, 0, 0, img.w // frames - 1, img.h - 1)
        out.paste(img, at[0], at[1])
    out.paste(front)
    return out


def checked(picture, rows, places):
    """The same picture with the closed squares hatched, the standing spots crossed and the name plates boxed."""
    out = picture.copy()
    red, white, plate = hx('#ff3a4a'), hx('#ffffff'), hx('#0d0f1f')
    for cy, row in enumerate(rows):
        for cx, ch in enumerate(row):
            if ch == '0':
                for i in range(CELL):
                    out.put(cx * CELL + i, cy * CELL + i, red)
    for pid, p in places.items():
        x, y = p['spot']
        for d in range(-2, 3):
            out.put(x + d, y, white)
            out.put(x, y + d, white)
        x, y = p['label']
        half = 2 * len(p['name']) + 2
        out.rect(x - half, y - 8, x + half, y, plate)
        text(out, x - half + 2, y - 6, p['name'], '#fff1c8')
    x, y = SPAWN_W
    for d in range(-2, 3):
        out.put(x + d, y + d, white)
        out.put(x + d, y - d, white)
    return out


def build(root, sheets, arts, subjects):
    """Draws everything, writes js/data/outpost.js, and returns one line saying what was made."""
    assets = os.path.join(root, 'assets')

    def save(img, *path):
        img.save(os.path.join(assets, *path))
        return img

    # ---- the clearing
    places, props = scene()
    ground, front = land(places)
    if not ground.opaque() or (ground.w, ground.h) != (W, H):
        sys.exit('outpost: the ground must be a full picture with no holes')
    tile = canopy()
    # ---- set in the wide picture, with the wood round it: everything moves OX east
    for p in places.values():
        p['at'], p['spot'], p['label'] = (p['at'][0] + OX, p['at'][1]), (p['spot'][0] + OX, p['spot'][1]), (p['label'][0] + OX, p['label'][1])
    for p in props:
        p['at'] = (p['at'][0] + OX, p['at'][1])
    lawn = lawn_of(ground)
    shelf_top = over_shelf(ground, tile)
    trees = wood_trees(kept_part(), lawn, places)
    rows = walk_rows(trees)
    wp, wg, wf = place_wood(trees, rows)
    painted = {'props': wp, 'ground': wg, 'front': wf}
    bare, bare_front = widen(ground, front, tile, painted, shelf_top)
    ground, front = bare.copy(), bare_front.copy()
    dress_ground(ground, False, lawn)
    plant_wood(ground, front, painted, False, tile, shelf_top)
    wood = [{'sprite': f"wood-{i['name']}", 'img': wood_pic(i['name'], False), 'at': i['at'], 'size': i['size'], 'base': i['base'], 'name': i['name']} for i in wp]
    W_, H_ = WW, WH
    for x in range(W_):                              # the picture's rim must be the forest tile itself
        for y in (0, H_ - 1):
            if ground.p[y][x] != tile.p[y % 32][x % 32] or front.p[y][x][3]:
                sys.exit(f'outpost: something reaches the edge of the world at ({x}, {y}); the forest must close round it')
    for y in range(H_):
        for x in (0, W_ - 1):
            if ground.p[y][x] != tile.p[y % 32][x % 32] or front.p[y][x][3]:
                sys.exit(f'outpost: something reaches the edge of the world at ({x}, {y}); the forest must close round it')
    reached = check_layout(rows, places, front)
    save(ground, 'world', 'ground.png')
    save(front, 'world', 'front.png')
    save(tile, 'world', 'canopy.png')
    things = {}
    for p in places.values():
        things[p['sprite']] = save(p['img'], 'world', f'{p["sprite"]}.png')
        if 'open' in p:
            things[p['open']] = save(p['open_img'], 'world', f'{p["open"]}.png')
        for k, v in p.get('alt', {}).items():
            things[k] = save(v, 'world', f'{k}.png')
    straw = things['dummy'] = save(dummy(), 'world', 'dummy.png')
    for p in props + wood:
        things[p['sprite']] = save(p['img'], 'world', f'{p["sprite"]}.png')
    shade = things['shadow'] = save(shadow(), 'world', 'shadow.png')
    heroes = {look: hero_sheet(look) for look in LOOKS}      # (for the contact sheets only: the page draws the players)

    # ---- the creatures, cut out of their cards
    minis = {}
    for cid, art in arts.items():
        whole_size = cut_out(art, subjects[cid])
        if whole_size.w < 8 or whole_size.h < 8:
            sys.exit(f'outpost: no creature found in the picture of {cid}')
        minis[cid] = save(halve(whole_size), 'mini', f'{cid}.png')

    # ---- what the game reads
    data = {
        'size': [WW, WH], 'core': list(CORE_W), 'spawn': list(SPAWN_W), 'cell': CELL, 'walk': rows,
        'places': {},
        'props': [],
        'farm': {'duel': [[x + OX, y] for x, y in FARM['duel']], 'dummy': [FARM['dummy'][0] + OX, FARM['dummy'][1]], 'dummySize': [straw.w, straw.h]},
        'minis': {cid: [m.w, m.h] for cid, m in minis.items()},
    }
    for pid, p in places.items():
        entry = {'name': p['name'], 'sprite': p['sprite'], 'at': list(p['at']), 'size': list(p['size']), 'base': p['base'],
                 'spot': list(p['spot']), 'face': p['face'], 'label': list(p['label'])}
        if pid in SOON:
            entry['soon'] = True
        if pid in TO:
            entry['to'] = TO[pid]
        if pid in INSIDE:
            entry['inside'] = [p['at'][0] + INSIDE[pid][0], p['at'][1] + INSIDE[pid][1]]
        if 'open' in p:
            entry['open'] = p['open']
        if 'frames' in p:
            entry.update(frames=p['frames'], ms=p['ms'])
        data['places'][pid] = entry
    for p in props + wood:
        entry = {'sprite': p['sprite'], 'at': list(p['at']), 'size': list(p['size']), 'base': p['base'], **({'shake': p['shake']} if p.get('shake') else {})}
        if 'frames' in p:
            entry.update(frames=p['frames'], ms=p['ms'])
        data['props'].append(entry)

    # ---- winter: its own pictures, and what changes in the data (the places' pictures, the props)
    wground, wfront, wtile, wplaces, wprops = winter_scene(places, props, bare, bare_front, tile)
    snow_floor(wground, shelf_top)
    dress_ground(wground, True, lawn)
    plant_wood(wground, wfront, painted, True, wtile, shelf_top)
    wprops += [dict(p, sprite=f"{p['sprite']}-winter", img=wood_pic(p['name'], True)) for p in wood]
    save(wground, 'world', 'ground-winter.png')
    save(wfront, 'world', 'front-winter.png')
    save(wtile, 'world', 'canopy-winter.png')
    for p in list(wplaces.values()) + wprops:
        if p['sprite'] not in things:
            things[p['sprite']] = save(p['img'], 'world', f'{p["sprite"]}.png')
        if 'open' in p and p['open'] not in things:
            things[p['open']] = save(p['open_img'], 'world', f'{p["open"]}.png')
        for k, v in p.get('alt', {}).items():
            things[k] = save(v, 'world', f'{k}.png')
    cold = {'ground': 'ground-winter', 'front': 'front-winter', 'tile': 'canopy-winter',
            'places': {pid: dict(data['places'][pid], sprite=p['sprite'], **({'open': p['open']} if 'open' in p else {})) for pid, p in wplaces.items()},
            'props': []}
    for p in wprops:
        entry = {'sprite': p['sprite'], 'at': list(p['at']), 'size': list(p['size']), 'base': p['base'], **({'shake': p['shake']} if p.get('shake') else {})}
        if 'frames' in p:
            entry.update(frames=p['frames'], ms=p['ms'])
        cold['props'].append(entry)
    data['seasons'] = {'winter': cold}
    write_data(os.path.join(root, 'js', 'data', 'outpost.js'), data)

    # ---- contact sheets
    whole = compose(ground, front, places, props + wood, heroes['teal'], shade, [(straw, (FARM['dummy'][0] + OX, FARM['dummy'][1]), False)])
    whole.save(os.path.join(sheets, 'world.png'), 3)
    compose(wground, wfront, wplaces, wprops, heroes['teal'], shade, [(straw, (FARM['dummy'][0] + OX, FARM['dummy'][1]), False)]).save(os.path.join(sheets, 'world-winter.png'), 3)
    x0, y0, x1, y1 = CORE_W
    crop(whole, x0 - 3, y0 - 3, x1 + 3, y1 + 3).save(os.path.join(sheets, 'world-phone.png'), 3)
    checked(whole, rows, places).save(os.path.join(sheets, 'world-check.png'), 3)
    wide = Img(WW + 96, WH + 64)                       # with the page's forest round it, to see that the edge does not show
    for y in range(wide.h):
        for x in range(wide.w):
            wide.p[y][x] = tile.p[(y - 32) % 32][(x - 48) % 32]
    wide.paste(whole, 48, 32)
    wide.save(os.path.join(sheets, 'world-wide.png'), 2)
    ids = list(arts)
    fx, fy = places['farm']['at']
    fw, fh = places['farm']['size']
    demos = []
    for mine, foe in ((ids[0], ids[13]), (ids[7], ids[23]), (ids[18], ids[10]), (ids[5], ids[17]), (ids[20], ids[4]), (ids[9], ids[21])):
        life = [(minis[mine], (FARM['duel'][0][0] + OX, FARM['duel'][0][1]), False), (minis[foe], (FARM['duel'][1][0] + OX, FARM['duel'][1][1]), True)]
        busy = compose(ground, front, places, props + wood, heroes['teal'], shade, life)
        demos.append(crop(busy, fx - 5, fy - 10, fx + fw + 4, fy + fh + 3))

    names = list(things)
    sheet([things[n] for n in names], 6, pad=4, bg=GRASS, labels=names).save(os.path.join(sheets, 'things.png'), 4)
    table = sheet([minis[c] for c in ids], 6, pad=4, bg=SAND, labels=[c[:7] for c in ids], cell=(28, 20))
    lineups = sheet(demos, 3, pad=4, bg=SAND)
    page = Img(max(table.w, lineups.w), table.h + lineups.h, SAND)
    page.paste(table)
    page.paste(lineups, 0, table.h)
    page.save(os.path.join(sheets, 'minis.png'), 4)
    return (f'outpost {WW}x{WH}: {len(places)} places, {len(props)} props, {len(wood)} trees and bushes to walk round, {reached} open squares, '
            f'{len(minis)} creatures cut out for the ring')
