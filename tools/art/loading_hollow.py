"""A loading screen (css/loading-hollow.css, tools/art/loading_hollow.html): the Giant's Hollow at dusk.

The Moss Giant looms over the far end of the hollow, huge, its shoulders against the last light of the day, its
lower half sunk in the mist that fills the valley; rocky walls on both sides, dead trees, a giant's stone hand
reaching up out of the moss. In front, on the near rise, the players' catapult stands loaded with a boulder, the
hero small beside it. At the second step the Giant stirs: its eyes and the runes on its chest light up, it rises
and stones fall from its shoulders, the crows on the dead tree fly off. At the third the catapult throws: the arm
swings up, the boulder flies to the Giant trailing dust, and bursts on it in a puff.

Drawn at 1x into assets/loading/hollow/; the page scales it up by whole numbers. Wide layers (the sky, the far
walls, the mist, the floor, the ground) are tiles that repeat across; the rest are props placed from the middle of
the screen and from two lines: where the mist lies (the Giant) and the near ground (the catapult). The Giant is
the game's (giant.py, filled at twice its grid), the catapult and its boulder are the Hollow's (hollow.py), the
hand is the Hollow's ruin (hollow.py reaching_hand), the hero is the game's (herodata.py, from the side). The dusk is
put on them as the Lake puts the night (loading_lake.py): multiplied by a dark teal, hazed toward the mist far off,
lit along the edges that face the light behind the Giant.

    python3 tools/art/loading_hollow.py [--preview DIR]      (DIR: zoomed contact sheets to look at)
"""
import math
import os
import random
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)

import giant  # noqa: E402
import herodata  # noqa: E402
import hollow  # noqa: E402
from px import D, Img, blend, col, hx, sheet  # noqa: E402
from world import crop, ell, fit, noise, outline, paint, poly, rect, strip, stroke  # noqa: E402

ROOT = os.path.join(HERE, '..', '..')
LINE = col(D)[:3]

# ------------------------------------------------------------------ the dusk
SKY = ('#0e141d', '#111923', '#141e29', '#182330', '#1c2936', '#21303d', '#273744', '#2e3f4b', '#364852', '#40525a',
       '#4b5d62', '#57686a')                                    # the sky from high up to where the mist lies
SKY_TOPS = (0, 14, 28, 41, 53, 64, 74, 83, 91, 98, 104, 109)
SKY_H = 114
DUSK = hx('#5c7a86')                    # what things are multiplied by at dusk (a dark teal)
HAZE = hx('#4f6366')                    # far off, things go toward this (the sky low down, through the mist)
MIST = hx('#9fb9b2')                    # the mist
RIM = hx('#b8d6c6')                     # the last light, on the edges that face it (behind the Giant)
GLOW = hx('#c8e0c4')                    # the light low in the sky behind the Giant


def dusk(img, k=.55, haze=0.0, keep=()):
    """The picture at dusk: multiplied by DUSK `k` of the way, then `haze` of the way toward the far air. Colours
    in `keep` stay as they are, and so does the outline (it is the dark itself)."""
    keep = {col(c)[:3] for c in keep}
    out = img.copy()
    for y in range(img.h):
        for x in range(img.w):
            c = img.p[y][x]
            if not c[3] or c[:3] in keep:
                continue
            m = tuple(round(c[i] * DUSK[i] / 255) for i in range(3))
            d = tuple(round(c[i] + (m[i] - c[i]) * k) for i in range(3))
            if haze and c[:3] != LINE:
                d = tuple(round(d[i] + (HAZE[i] - d[i]) * haze) for i in range(3))
            elif c[:3] == LINE and haze:
                d = tuple(round(c[i] + (HAZE[i] - c[i]) * haze * .6) for i in range(3))
            out.p[y][x] = d + (c[3],)
    return out


def rim(img, k=.4, dirs=((0, -1), (1, 0)), c=RIM, keep=()):
    """The light along the edges that face it: those pixels (next to nothing, or to the outline, that way) lightened
    toward its colour."""
    keep = {col(x)[:3] for x in keep}
    out = img.copy()
    for y in range(img.h):
        for x in range(img.w):
            p = img.p[y][x]
            if not p[3] or p[:3] == LINE or p[:3] in keep:
                continue
            if any(not img.get(x + dx, y + dy)[3] or img.get(x + dx, y + dy)[:3] == LINE for dx, dy in dirs):
                out.p[y][x] = blend(p, c, k)[:3] + (p[3],)
    return out


# ------------------------------------------------------------------ the Giant
GS = 2                                   # the Giant is filled at twice its grid: 112 x 128 (GW_ across)
GW_ = round(giant.GW * GS)
G_CUT = 84                               # its rows shown (the rest is deep in the mist, never seen)
G_MIST = 70                              # the row where the mist lies thickest on it (the scene's mist line)
EYES = [c[:3] for c in giant.EYE]
RUNES = [c[:3] for c in giant.RUNE]
EYE_DIM = ('#3a2414', '#5e3418', '#7a4418')     # its eyes shut, an ember's glow in them (dark .. light)
RUNE_DIM = ('#1c2e30', '#22403e', '#2a4a46')     # its runes, unlit


def giant_raw():
    """The game's Giant, filled at GS, as giant.py draws it."""
    giant.at_scale(GS)
    try:
        return giant.giant()
    finally:
        giant.at_scale(1.5)


def lit_spots(raw):
    """Where its eyes and its runes are: {(x, y): index in its ramp}, one dict each."""
    eyes, runes = {}, {}
    for y in range(raw.h):
        for x in range(raw.w):
            p = raw.p[y][x][:3]
            if p in EYES:
                eyes[(x, y)] = EYES.index(p)
            elif p in RUNES:
                runes[(x, y)] = RUNES.index(p)
    return eyes, runes


def smooth_pocks(img):
    """The pocks giant.py puts in the faces of the stone (one pixel a step darker than all four round it) smoothed
    away: filled at twice its grid they stand in rows, like stitches."""
    out = img.copy()
    stone = {c[:3] for c in giant.STONE}
    for y in range(1, img.h - 1):
        for x in range(1, img.w - 1):
            p = img.p[y][x][:3]
            if p not in stone:
                continue
            near = {img.p[y + dy][x + dx][:3] for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))}
            if len(near) == 1 and (q := near.pop()) in stone and q != p:
                out.p[y][x] = q + (255,)
    return out


def giant_pic():
    """The Giant at dusk, its top part (G_CUT rows): darkened, hazed by the distance and more so toward the mist,
    its outer edges lit by the light behind it, its eyes shut (embers) and its runes dark."""
    raw = giant_raw()
    eyes, runes = lit_spots(raw)
    im = smooth_pocks(raw)
    for (x, y), k in eyes.items():
        im.p[y][x] = hx(EYE_DIM[k])
    for (x, y), k in runes.items():
        im.p[y][x] = hx(RUNE_DIM[k])
    keep = EYE_DIM + RUNE_DIM
    im = dusk(im, .97, .1, keep=keep)
    im = rim(im, .5, dirs=((0, -1),), keep=keep)
    im = rim(im, .3, dirs=((-1, 0), (1, 0)), keep=keep)
    out = Img(GW_, G_CUT)
    for y in range(G_CUT):
        f = max(0.0, (y - (G_MIST - 16)) / 16)                       # toward the mist: fading into it
        for x in range(GW_):
            p = im.p[y][x]
            if not p[3]:
                continue
            if f and p[:3] not in {hx(c)[:3] for c in keep}:
                p = blend(p, HAZE, min(.8, f * .6))[:3] + (255,)
            out.p[y][x] = p
    return out


# ------------------------------------------------------------------ the sky
BAYER = ((0, 8, 2, 10), (12, 4, 14, 6), (3, 11, 1, 9), (15, 7, 13, 5))


def blend_rows(im, y0, above, x0=0, x1=None):
    """The first rows of a band dithered into the band above it (an ordered dither, fading over four rows)."""
    for k, share in enumerate((.75, .5, .25, .12)):
        y = y0 + k
        if y >= im.h:
            break
        for x in range(x0, im.w if x1 is None else x1):
            if BAYER[y % 4][x % 4] < share * 16:
                im.p[y][x] = hx(above)


def sky():
    """8 wide, a band of each colour from high up to the mist, the rows between them dithered; the top band the
    page's own colour."""
    im = Img(8, SKY_H)
    for i, y0 in enumerate(SKY_TOPS):
        y1 = SKY_TOPS[i + 1] if i + 1 < len(SKY_TOPS) else SKY_H
        for y in range(y0, y1):
            for x in range(8):
                im.p[y][x] = hx(SKY[i])
        if i:
            blend_rows(im, y0, SKY[i - 1])
    return im


def wrap_put(im, x, y, c):
    im.put(x % im.w, y, c)


ST_W, ST_H = 157, 72                     # the stars' tile, high in the sky (it repeats across)


def stars():
    """The first stars of the evening, few and faint, thinner down toward the light; a couple brighter."""
    im = Img(ST_W, ST_H)
    rnd = random.Random(17)
    placed = []
    for _ in range(3000):
        if len(placed) >= 16:
            break
        x, y = rnd.randrange(ST_W), rnd.randrange(ST_H - 4)
        if rnd.random() < (y / ST_H) ** 1.5:
            continue
        if any(math.hypot(min(abs(x - a), ST_W - abs(x - a)), y - b) < 16 for a, b in placed):
            continue
        placed.append((x, y))
        r = rnd.random()
        if r < .6:
            wrap_put(im, x, y, hx('#3e5462'))
        elif r < .9:
            wrap_put(im, x, y, hx('#6f8a92'))
        else:
            wrap_put(im, x, y, hx('#c8dcd4'))
            for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                wrap_put(im, x + dx, y + dy, hx('#3a5060'))
    return im


GL_W, GL_H = 296, 96                     # the light low in the sky behind the Giant; its middle on its bottom row
GL_LEVELS = (0, 24, 50, 80, 112, 146, 180)   # how much of it shows: from none out there to the most behind the Giant


def dither_level(v, x, y, levels):
    """`v` (0..1) as one of the levels, the ones between dithered (ordered): a smooth fall-off in a few steps."""
    f = max(0.0, min(.999, v)) * (len(levels) - 1)
    i = int(f)
    return levels[i + 1] if BAYER[y % 4][x % 4] < (f - i) * 16 else levels[i]


def glow():
    """The last light of the day, low behind the Giant: a wide soft glow, strongest at its foot in the middle,
    falling off upward and to the sides in a few dithered steps, so that the Giant stands dark against it."""
    im = Img(GL_W, GL_H)
    cx, cy = GL_W / 2, GL_H
    for y in range(GL_H):
        for x in range(GL_W):
            u, v = (x + .5 - cx) / (GL_W / 2), (cy - y - .5) / GL_H
            a = dither_level(math.exp(-(u * u * 3.4 + v * v * 3.6)) * 1.04 - .05, x, y, GL_LEVELS)
            if a:
                im.p[y][x] = GLOW[:3] + (a,)
    return im


CL_W, CL_H = 256, 26                     # the clouds' tile (it repeats across): long thin wisps in front of the light


def wisp(im, cx, cy, w, h, seed):
    """A long thin cloud, its underside nearly flat and lit by the light low behind the Giant, its top dark and
    ragged, its ends drawn out thin (dithered away)."""
    rnd = random.Random(seed)
    for i in range(int(w)):
        u = i / w
        t = h * math.sin(math.pi * u) ** .9 * (.75 + .5 * noise(i, seed, 7, seed))
        x = round(cx - w / 2 + i)
        bot = cy + round(t * .35)
        top = cy - round(t * .9)
        for y in range(top, bot + 1):
            if t < 1.2 and (x + y) % 2:
                continue                                                 # (its thin ends, dithered)
            if y == bot:
                c = '#6f8783' if t > 1.5 else '#566c6c'
            elif y == bot - 1 and t > 2.5 and (x + rnd.randint(0, 2)) % 3:
                c = '#4a6062'
            elif y <= top + 1 and t > 2:
                c = '#24323c'
            else:
                c = '#2c3c45'
            wrap_put(im, x, y, hx(c))


def clouds():
    im = Img(CL_W, CL_H)
    for cx, cy, w, h, seed in ((52, 17, 92, 4.2, 1), (168, 9, 118, 5.0, 2), (238, 21, 46, 2.6, 3), (110, 23, 36, 2.0, 4)):
        wisp(im, cx, cy, w, h, seed)
    return im


# ------------------------------------------------------------------ the far walls
FAR_W, FAR_H = 224, 58                   # the hollow's far end (a tile that repeats across); FAR_FOOT on the mist line
FAR_FOOT = 50
BACK_C = ('#3b4d54', '#55696b', '#34464d')                 # the farthest crags: body, lit top, shade
FRONT_C = ('#2c3c43', '#4d6365', '#243238', '#314a3e', '#3e5c48')   # the nearer rocks: body, lit, seam, moss, lit moss


def wrap_paint(im, pts, c):
    for x, y in pts:
        if 0 <= y < im.h:
            im.p[y][x % im.w] = hx(c) if isinstance(c, str) else c


def crag(cx, w, tall, seed, foot=FAR_FOOT, h=FAR_H, sharp=.7):
    """A rocky outcrop's pixels: a ragged top rising from its sides to a few peaks, down to the picture's foot."""
    r = random.Random(seed)
    pts = [(cx - w / 2, h)]
    n = max(4, int(w / 3))
    for i in range(n + 1):
        u = i / n
        hgt = tall * math.sin(math.pi * (.06 + .88 * u)) ** sharp * r.uniform(.72, 1.06)
        pts.append((cx - w / 2 + u * w, foot - hgt))
    pts.append((cx + w / 2, h))
    return poly(pts)


def far_walls():
    """The far end of the hollow behind the Giant (it repeats across), in the haze: a line of crags far off, and
    nearer, rocky outcrops and the broken pillars of the giants' ruins, moss on their tops, lit along their tops by
    the light low behind them; their feet in the mist."""
    im = Img(FAR_W, FAR_H)
    rnd = random.Random(8)
    # the far crags
    for x in range(FAR_W):
        t = x / FAR_W * 2 * math.pi
        top = round(25 + 4 * math.sin(t + .5) + 3 * math.sin(3 * t + 1.1) + 5 * (noise(x, 0, 5, 3) - .5))
        for y in range(top, FAR_H):
            im.p[y][x] = hx(BACK_C[0])
        im.p[top][x] = hx(BACK_C[1])
        if (x * 7) % 5 == 0:
            im.p[top + 1][x] = hx(BACK_C[2])
    body, lit, seam, moss_, moss_l = FRONT_C
    shapes = set()
    # rocky outcrops, their faces in strata
    for cx, w, tall, seed in ((22, 40, 22, 4), (76, 26, 15, 5), (128, 34, 19, 6), (184, 44, 26, 7), (222, 18, 12, 9)):
        pts = crag(cx, w, tall, seed)
        shapes |= {(x % FAR_W, y) for x, y in pts}
        wrap_paint(im, pts, body)
        for x, y in pts:
            if (x, y - 1) not in pts:
                wrap_paint(im, {(x, y)}, lit)
            elif (x - 1, y) not in pts and (x, y - 2) in pts:
                wrap_paint(im, {(x, y)}, blend(body, lit, .3))
            elif (x + 1, y) not in pts:
                wrap_paint(im, {(x, y)}, seam)
            elif (x * 5 + y * 11) % 23 == 0 and (x + 1, y) in pts and (x - 1, y) in pts and (x, y - 1) in pts:
                wrap_paint(im, {(x, y), (x + 1, y)}, seam)               # (a crack in the rock)
    # broken pillars of the giants, drums one over another, two leaning
    for cx, w, top, lean in ((52, 7, 16, 0), (104, 8, 20, 0), (110, 6, 31, 0), (158, 7, 24, 1), (200, 6, 14, 0)):
        pts = set()
        for y in range(top, FAR_H):
            dx = round((FAR_H - y) * .12) * lean
            for x in range(w):
                if y == top and x in (0, w - 1, w // 2 + 1):
                    continue
                if y == top + 1 and x == w // 2 + 1:
                    continue
                pts.add((cx + x + dx, y))
        shapes |= {(x % FAR_W, y) for x, y in pts}
        wrap_paint(im, pts, body)
        for x, y in pts:
            if (x, y - 1) not in pts:
                wrap_paint(im, {(x, y)}, lit)
            elif (x - 1, y) not in pts:
                wrap_paint(im, {(x, y)}, blend(body, lit, .4))
            elif (x + 1, y) not in pts:
                wrap_paint(im, {(x, y)}, seam)
            elif (y - top) % 8 == 7:
                wrap_paint(im, {(x, y)}, seam)
    # moss over every top, a tuft now and then
    tops = {}
    for x, y in shapes:
        tops[x] = min(tops.get(x, y), y)
    for x, top in tops.items():
        if rnd.random() < .65:
            wrap_paint(im, {(x, top)}, moss_l)
            if rnd.random() < .6:
                wrap_paint(im, {(x, top + 1)}, moss_)
            if rnd.random() < .12:
                wrap_paint(im, {(x, top - 1)}, moss_)
    return im


# ------------------------------------------------------------------ the mist
MIST_LEVELS = (0, 46, 92, 140, 186, 226)
MA_W, MA_H, MA_CORE = 256, 30, 20        # the mist round the Giant's middle (it repeats across): thickest at MA_CORE
MB_W, MB_H = 208, 16                     # wisps lying lower, over the floor of the hollow


def billows(w, seed, base, amp, size):
    """The top of a bank of mist along a tile w across: rolls of it, round, one after another (wrapping round)."""
    r = random.Random(seed)
    tops = [base] * w
    x = 0
    while x < w + size:
        rr = r.uniform(size * .6, size * 1.2)
        hgt = r.uniform(.3, 1.0) * amp
        for dx in range(-int(rr), int(rr) + 1):
            k = 1 - (dx / rr) ** 2
            if k > 0:
                xx = (x + dx) % w
                tops[xx] = min(tops[xx], base - hgt * math.sqrt(k))
        x += int(rr * r.uniform(.9, 1.5))
    return tops


def mist_bank():
    """The mist filling the hollow round the Giant's middle (it repeats across): rolls of it along its top, lit on
    their tops by the light behind, thick in some places and thinner in others, thickest along its core and thinning
    again under it (the floor's far edge is misty too)."""
    im = Img(MA_W, MA_H)
    tops = billows(MA_W, 5, MA_CORE - 4, 11, 12)
    for x in range(MA_W):
        top = tops[x]
        dense = .62 + .38 * noise(x, 0, 23, 6)                           # (thicker here, thinner there)
        for y in range(MA_H):
            if y < top:
                continue
            d = (y - top) / max(1.0, MA_CORE + 1 - top)                  # 0 at its top .. 1 at its core
            v = (.4 + .6 * min(1.0, d)) * dense if y <= MA_CORE + 1 else dense * max(.2, 1 - (y - MA_CORE - 1) / 8)
            v *= .8 + .2 * noise(x, y, 4, 2)
            a = dither_level(v, x, y, MIST_LEVELS)
            if not a:
                continue
            c = MIST if y - top > 1.2 else blend(MIST, RIM, .55)
            im.p[y][x] = c[:3] + (a,)
    return im


def mist_low():
    """Long wisps of mist lying low over the floor of the hollow (it repeats across), see-through."""
    im = Img(MB_W, MB_H)
    rnd = random.Random(23)
    for _ in range(7):
        y = rnd.randint(3, MB_H - 5)
        x0, n = rnd.randrange(MB_W), rnd.randint(30, 70)
        for k in range(n):
            u = k / (n - 1)
            th = 3.2 * math.sin(math.pi * u) ** .8
            for dy in range(-int(th), int(th * .5) + 1):
                v = (1 - abs(dy) / (th + 1)) * math.sin(math.pi * u) ** .5
                a = dither_level(v * .8, x0 + k, y + dy, (0, 40, 70, 100))
                if a:
                    x = (x0 + k) % MB_W
                    old = im.p[y + dy][x][3]
                    im.p[y + dy][x] = MIST[:3] + (max(a, old),)
    return im


# ------------------------------------------------------------------ the floor of the hollow
FL_W, FL_H = 192, 120                    # from the mist line toward us (the page's colour under it: its last row's)
FLOOR = ('#5d7472', '#4a605f', '#3b504f', '#30433f', '#283934', '#21302c', '#1b2824')
FLOOR_TOPS = (0, 6, 14, 26, 42, 64, 90)


def floor():
    """The floor of the hollow from the mist toward us (it repeats across): pale in the mist far off, darker as it
    comes, moss and grass on it, stones lying about, darker and bigger nearer."""
    im = Img(FL_W, FL_H)
    for i, y0 in enumerate(FLOOR_TOPS):
        y1 = FLOOR_TOPS[i + 1] if i + 1 < len(FLOOR_TOPS) else FL_H
        for y in range(y0, y1):
            for x in range(FL_W):
                im.p[y][x] = hx(FLOOR[i])
        if i:
            blend_rows(im, y0, FLOOR[i - 1])
    rnd = random.Random(31)
    band = lambda y: max(k for k, t in enumerate(FLOOR_TOPS) if t <= y)
    # patches of moss, a shade lighter, and darker hollows
    for _ in range(46):
        y = int(rnd.random() ** .8 * (FL_H - 8)) + 4
        i = band(y)
        x, n = rnd.randrange(FL_W), rnd.randint(4, 14) + y // 8
        c = blend(FLOOR[i], '#5a8a58', .22) if rnd.random() < .6 else blend(FLOOR[i], '#101818', .25)
        for k in range(n):
            if min(k, n - 1 - k) == 0 and (k + y) % 2:
                continue
            wrap_put(im, x + k, y, c)
            if y > 30 and n > 8 and 2 < k < n - 3:
                wrap_put(im, x + k, y + 1, c)
    # stones lying about: a lit top, a shade under
    for _ in range(26):
        y = int(rnd.random() ** .7 * (FL_H - 10)) + 8
        i = band(y)
        s = 1 + y // 28
        x = rnd.randrange(FL_W)
        body = blend(FLOOR[i], '#0e1616', .3)
        for dx in range(-s, s + 1):
            for dy in range(-max(1, s // 2 + 1), 1):
                if abs(dx) == s and dy == -max(1, s // 2 + 1):
                    continue
                wrap_put(im, x + dx, y + dy, body)
        for dx in range(-s + 1, s + 1):
            wrap_put(im, x + dx, y - max(1, s // 2 + 1), blend(FLOOR[i], RIM, .28))
        for dx in range(-s - 1, s + 2):
            wrap_put(im, x + dx, y + 1, blend(FLOOR[i], '#0e1616', .45))
    # grass tufts, nearer ones taller
    for _ in range(60):
        y = int(rnd.random() ** .6 * (FL_H - 6)) + 6
        i = band(y)
        x = rnd.randrange(FL_W)
        n = 1 + y // 30
        c = blend(FLOOR[i], '#0e1616', .35)
        for dx, t in ((-1, n - 1), (0, n), (1, n - 1)):
            for k in range(t):
                wrap_put(im, x + dx + (k if dx and k > 1 else 0) * dx, y - k, c)
    return im


# ------------------------------------------------------------------ dead trees
BARK = ('#3a322e', '#6a5c52', '#26201e')                  # a dead tree's bark: body, lit, shade (before the dusk)


def line_px(a, b):
    (x0, y0), (x1, y1) = a, b
    n = max(1, round(max(abs(x1 - x0), abs(y1 - y0)) * 2))
    out = []
    for i in range(n + 1):
        p = (round(x0 + (x1 - x0) * i / n), round(y0 + (y1 - y0) * i / n))
        if not out or out[-1] != p:
            out.append(p)
    return out


def branch(segs, x, y, ang, ln, r, depth, rnd, spread):
    """A limb from (x, y) at `ang` (0: straight up, positive: to the right), `ln` long, `r` thick at its foot: it
    bends as it goes and splits in two (now and then three) at its end, each thinner and shorter, and the limbs
    lean out more the higher they are; a short twig off it now and then."""
    steps = max(2, int(ln / 3))
    for i in range(steps):
        ang += rnd.uniform(-.22, .22)
        nx, ny = x + math.sin(ang) * ln / steps, y - math.cos(ang) * ln / steps
        rr = r * (1 - .3 * (i + 1) / steps)
        segs.append(((x, y), (nx, ny), rr))
        x, y = nx, ny
        if depth < 3 and i == steps // 2 and rnd.random() < .6:          # a short side twig
            side = rnd.choice((-1, 1))
            branch(segs, x, y, ang + side * rnd.uniform(.8, 1.2), ln * .3, .4, 0, rnd, spread)
    if depth <= 0:
        return
    n = 3 if depth == 2 and rnd.random() < .35 else 2
    for k in range(n):
        u = (k / (n - 1)) * 2 - 1
        branch(segs, x, y, ang + u * spread * rnd.uniform(.75, 1.2), ln * rnd.uniform(.62, .85), r * .58, depth - 1, rnd,
               spread * 1.08)


def dead_tree(seed, tall, lean=0.0, spread=.55, light=-1, lined=False, depth=3):
    """A dead tree, bare and gnarled: a twisted trunk flaring into roots, its limbs reaching out and up and splitting
    into thin twigs. Dark, lit along the side toward `light` (-1: from the left) and on its tops; `lined`: with the
    set's dark outline round it (near things), else a silhouette (in the mist)."""
    rnd = random.Random(seed)
    segs = []
    w, h = tall * 2 + 8, tall + 8
    cx, foot = w // 2, tall + 5
    branch(segs, cx, foot, lean, tall * .4, 1.6 + tall / 30, depth, rnd, spread)
    for side, k in ((-1, 1.0), (1, .8)):                                    # the roots, gripping the ground
        segs.append(((cx, foot - 3), (cx + side * 4 * k, foot), 1.1))
        segs.append(((cx + side * 3 * k, foot - 1), (cx + side * 8 * k, foot + 1), .4))
    pts = set()
    for a, b, r in segs:
        pts |= stroke([a, b], r * .8) if r >= 1.0 else set(line_px(a, b))
    im = Img(w, h)
    body, lit, shade = BARK
    for x, y in pts:
        thin = (x - 1, y) not in pts and (x + 1, y) not in pts or (x, y - 1) not in pts and (x, y + 1) not in pts
        if thin:
            c = body if (x + y) % 4 else blend(body, lit, .5)             # (a twig: dark, a glint on it now and then)
        elif (x + light, y) not in pts or ((x, y - 1) not in pts and (x + light, y - 1) not in pts):
            c = lit
        elif (x - light, y) not in pts:
            c = shade
        else:
            c = body if (x * 3 + y * 5) % 11 else shade                   # (a crack in the bark)
        im.put(x, y, c)
    if lined:
        im = outline(im)
    return fit(im)[0]


# ------------------------------------------------------------------ the middle of the hollow: rocks, trees, the hand
def rocks(w, h, spec, seed=0):
    """Mossy boulders as the Hollow's (hollow.py boulder_shape, rock_mass), outlined: spec [(cx, cy, rx, ry, light)],
    back to front."""
    im = Img(w, h)
    for i, (cx, cy, rx, ry, light) in enumerate(spec):
        m = hollow.boulder_shape(cx, cy, rx, ry, seed + i * 7)
        layer = Img(w, h)
        hollow.rock_mass(layer, m, cx, cy, rx, ry, light, .4, seed + i)
        im.paste(outline(layer))
    return im


def middle(im, k=.7, haze=.3, light=(1, 0)):
    """A thing in the middle of the hollow at dusk: darkened, hazed, its edges toward the light (behind the Giant,
    `light` the way to it) lit."""
    out = dusk(im, k, haze)
    out = rim(out, .4, dirs=((0, -1),))
    return rim(out, .3, dirs=(light,))


HAND_HAZE = .5


def hand():
    """The Hollow's ruin: a giant's stone hand reaching up out of the moss (hollow.py reaching_hand), in the mist."""
    return middle(hollow.reaching_hand(), .8, HAND_HAZE, (1, 0))


SR_W, SR_H = 120, 78                     # the right side's group: rocks, a dead tree on them, the crows' limb
SR_FOOT = 72                             # its foot (the floor it stands on)
TREE_R = (74, 0)                         # (the dead tree's trunk, across)
CROWS_AT = ((56, 26), (80, 21))          # the crows' frames (top left) on its limbs, in the right side's picture
SL_W, SL_H = 110, 70                     # the left side's group
SL_FOOT = 64


def side_right():
    """The right side of the hollow, in the middle: a heap of mossy boulders and a dead tree growing out of it, its
    long limb reaching in toward the Giant (the crows sit on it)."""
    im = Img(SR_W, SR_H)
    t = dusk(dead_tree(7, 60, .1, light=-1), .74, .26)
    im.paste(t, TREE_R[0] - t.w // 2, SR_FOOT - 8 - t.h + 2)
    im.paste(middle(rocks(SR_W, SR_H, ((84, SR_FOOT - 10, 16, 11, 0), (104, SR_FOOT - 6, 14, 9, -1), (64, SR_FOOT - 4, 10, 6, 0)), 3),
                    .74, .26, (-1, 0)))
    return im


def side_left():
    """The left side of the hollow, in the middle: boulders, a dead tree leaning out over them toward the Giant."""
    im = Img(SL_W, SL_H)
    t = dusk(dead_tree(5, 52, 0, light=1), .74, .26)
    im.paste(t, 38 - t.w // 2, SL_FOOT - 6 - t.h + 2)
    im.paste(middle(rocks(SL_W, SL_H, ((22, SL_FOOT - 9, 15, 10, 0), (44, SL_FOOT - 5, 11, 7, 1), (6, SL_FOOT - 4, 9, 6, -1)), 11),
                    .74, .26, (1, 0)))
    return im


# ------------------------------------------------------------------ the catapult and the hero
ST_W_, ST_H_ = 96, 50                    # a frame of the near group: the spare boulders, the catapult, the hero
ST_FOOT = 47                             # where they stand (the near ground's line)
CAT_AT = (12, ST_FOOT - hollow.CAT_GROUND - 1)   # the catapult's canvas in it
HERO_AT = (68, ST_FOOT - 28)             # the hero's frame (22 x 30, outlined) in it, feet on the ground's line
CUP_MID = (12, 8)                        # the cup half way up its swing (the catapult's own canvas)
LOOK = dict(hair='short', hairc='brown', skin='light', top='cream', pants='grey', cape='red', boots='leather')


def catapult(state):
    """The Hollow's catapult (hollow.py catapult, whole): 'loaded' a boulder in its cup, the winch rope taut;
    'swing' its arm half way up, the boulder leaving the cup; 'fired' the arm up against the crossbar."""
    if state == 'loaded':
        return hollow.catapult(3)
    if state == 'fired':
        return hollow.catapult(3, fired=True)
    keep = hollow.CUP_UP
    hollow.CUP_UP = CUP_MID                                              # (its arm drawn as thrown, to half way)
    try:
        im = hollow.catapult(3, fired=True)
    finally:
        hollow.CUP_UP = keep
    stone = Img(im.w, im.h)
    hollow.boulder_at(stone, CUP_MID[0] - 1, CUP_MID[1] - 4, 1)
    im.paste(outline(stone))
    return im


def hero_cut():
    """The game's hero from the side, facing right (to the Giant), outlined: a red cape on (the camp's hero)."""
    f = herodata.figure(view='side', **LOOK)
    im = Img(22, 30)
    im.paste(f, 1, 1)
    return outline(im)


def spare_boulders():
    """The next shots, heaped by the catapult: three of the Hollow's boulders (hollow.py boulder_at)."""
    im = Img(22, 14)
    for cx, cy, turn in ((6, 9, 0), (15, 9, 1), (10, 4, 0)):
        layer = Img(22, 14)
        hollow.boulder_at(layer, cx, cy, turn)
        im.paste(outline(layer))
    return im


def near(im, k=.5):
    """A near thing at dusk: darkened less than far ones, no haze; the light behind the Giant (ahead of it, up and
    to the right) on its tops and its right-hand edges."""
    out = dusk(im, k)
    out = rim(out, .42, dirs=((0, -1),))
    return rim(out, .3, dirs=((1, 0),))


def stage(state):
    """One frame of the near group: the spare boulders, the catapult (`state`), the hero beside it looking up at
    the Giant; a soft shadow under each."""
    im = Img(ST_W_, ST_H_)
    shade = Img(ST_W_, ST_H_)
    for cx, rx in ((CAT_AT[0] + 26, 27), (HERO_AT[0] + 10, 7), (9, 8)):
        for x, y in ell(cx, ST_FOOT - .5, rx, 2.2):
            if (x + y) % 2 == 0 or (x, y) in ell(cx, ST_FOOT - .5, rx - 3, 1.4):
                shade.put(x, y, hx('#0c1412', 150))
    im.paste(shade)
    sb = spare_boulders()
    im.paste(near(sb), 0, ST_FOOT - sb.h + 1)
    im.paste(near(catapult(state)), *CAT_AT)
    im.paste(near(hero_cut(), .42), *HERO_AT)
    return im


# ------------------------------------------------------------------ the near ground
GR_W, GR_H = 176, 60                     # the near rise the catapult stands on (it repeats across); GR_TOP its line
GR_TOP = 8
GROUND = ('#2c3d36', '#22322c', '#1a2723', '#141e1b')        # its top in the light, then down into the dark
GROUND_LIT = '#4f6a5c'
GRASS_C = ('#1e2e27', '#2c4236', '#46604f')                  # grass: dark, mid, lit tips


def ground():
    """The near rise (it repeats across): its top a gentle wave, lit along it by the light ahead; moss and grass on
    it, tufts standing up along its edge against the mist, stones in it; darker downward to the page's bottom."""
    im = Img(GR_W, GR_H)
    tops = []
    for x in range(GR_W):
        t = x / GR_W * 2 * math.pi
        tops.append(GR_TOP + round(1.6 * math.sin(t * 2 + .3) + 1.1 * math.sin(t * 5 + 1.9) + .8 * math.sin(t * 9)))
    for x in range(GR_W):
        for y in range(tops[x], GR_H):
            d = y - tops[x]
            c = GROUND[0] if d < 3 else GROUND[1] if d < 12 else GROUND[2] if d < 30 else GROUND[3]
            if 2 <= d < 5 and BAYER[y % 4][x % 4] < 6:
                c = GROUND[1]
            if 10 <= d < 14 and BAYER[y % 4][x % 4] < (14 - d) * 3:
                c = GROUND[1]
            if 28 <= d < 32 and BAYER[y % 4][x % 4] < (32 - d) * 3:
                c = GROUND[2]
            im.p[y][x] = hx(c)
        im.p[tops[x]][x] = hx(GROUND_LIT)
    rnd = random.Random(41)
    for _ in range(18):                                                  # stones in it
        x, y = rnd.randrange(GR_W), rnd.randint(GR_TOP + 6, GR_H - 6)
        s_ = rnd.choice((1, 1, 2))
        for dx in range(-s_, s_ + 1):
            wrap_put(im, x + dx, y, hx('#1b2522'))
            wrap_put(im, x + dx, y - 1, hx('#33453f') if dx < s_ else hx('#26332f'))
        wrap_put(im, x - s_ - 1, y, hx('#101816'))
    for _ in range(40):                                                  # moss, a shade lighter
        x, y = rnd.randrange(GR_W), rnd.randint(GR_TOP + 3, GR_TOP + 20)
        for k in range(rnd.randint(3, 8)):
            if im.get(x + k, y)[3]:
                wrap_put(im, x + k, y, hx('#26382f'))
    x = 0
    while x < GR_W:                                                      # tufts along the edge, lit at their tips
        top = tops[x % GR_W]
        n = rnd.randint(2, 6)
        for dx, lean in ((-1, -1), (0, 0), (1, 1), (2, 1)):
            if rnd.random() < .25:
                continue
            for k in range(n - abs(dx)):
                xx = x + dx + (lean if k > n // 2 else 0)
                c = GRASS_C[2] if k == n - abs(dx) - 1 else GRASS_C[1] if k > 0 else GRASS_C[0]
                wrap_put(im, xx, top - 1 - k, hx(c))
        x += rnd.randint(4, 11)
    return im


# ------------------------------------------------------------------ the near corners
FG_W, FG_H = 84, 64                      # each bottom corner: a dead stump and roots, rocks, ferns gone brown


def corner(side):
    """A bottom corner, nearest of all, nearly black: a broken dead stump, its roots over a rock, dry ferns; lit
    along their edges toward the middle (the stump's twigs dark: they are thin). `side`: 'l' or 'r' (the right one
    its own, not the left turned round)."""
    rnd = random.Random(1 if side == 'l' else 2)
    light = (1, 0) if side == 'l' else (-1, 0)
    stones = Img(FG_W, FG_H)
    if side == 'l':
        stump = dead_tree(21, 44, .18, .7, light=1, depth=2)
        at = (18 - stump.w // 2 + 6, FG_H - stump.h + 4)
        stones.paste(rocks(FG_W, FG_H, ((14, FG_H - 8, 15, 11, 0), (40, FG_H - 3, 13, 8, 0)), 21))
    else:
        stump = dead_tree(33, 36, -.2, .8, light=-1, depth=2)
        at = (60 - stump.w // 2, FG_H - stump.h - 10)
        stones.paste(rocks(FG_W, FG_H, ((70, FG_H - 10, 17, 13, 0), (46, FG_H - 3, 12, 7, 0)), 31))
    for k in range(5):                                                   # dry ferns among the stones
        x = rnd.randint(4, FG_W - 4)
        y = FG_H - rnd.randint(1, 4)
        hollow.fern(stones, x, y, seed=k + (0 if side == 'l' else 9), size=rnd.uniform(.9, 1.4))
    stones = rim(rim(dusk(stones, .92), .32, dirs=((0, -1),)), .25, dirs=(light,))
    im = Img(FG_W, FG_H)
    if side == 'l':
        im.paste(dusk(stump, .92), *at)                                  # (the stump behind its rocks)
        im.paste(stones)
    else:
        im.paste(stones)
        im.paste(dusk(stump, .92), *at)                                  # (the stump grows from the rock's top)
    return im


# ------------------------------------------------------------------ the middle of the hollow: rocks, trees, the hand
def rocks(w, h, spec, seed=0):
    """Mossy boulders as the Hollow's (hollow.py boulder_shape, rock_mass), outlined: spec [(cx, cy, rx, ry, light)],
    back to front."""
    im = Img(w, h)
    for i, (cx, cy, rx, ry, light) in enumerate(spec):
        m = hollow.boulder_shape(cx, cy, rx, ry, seed + i * 7)
        layer = Img(w, h)
        hollow.rock_mass(layer, m, cx, cy, rx, ry, light, .4, seed + i)
        im.paste(outline(layer))
    return im


def middle(im, k=.7, haze=.3, light=(1, 0)):
    """A thing in the middle of the hollow at dusk: darkened, hazed, its edges toward the light (behind the Giant,
    `light` the way to it) lit."""
    out = dusk(im, k, haze)
    out = rim(out, .4, dirs=((0, -1),))
    return rim(out, .3, dirs=(light,))


HAND_HAZE = .5


def hand():
    """The Hollow's ruin: a giant's stone hand reaching up out of the moss (hollow.py reaching_hand), in the mist."""
    return middle(hollow.reaching_hand(), .8, HAND_HAZE, (1, 0))


SR_W, SR_H = 120, 78                     # the right side's group: rocks, a dead tree on them, the crows' limb
SR_FOOT = 72                             # its foot (the floor it stands on)
TREE_R = (74, 0)                         # (the dead tree's trunk, across)
CROWS_AT = ((56, 26), (80, 21))          # the crows' frames (top left) on its limbs, in the right side's picture
SL_W, SL_H = 110, 70                     # the left side's group
SL_FOOT = 64


def side_right():
    """The right side of the hollow, in the middle: a heap of mossy boulders and a dead tree growing out of it, its
    long limb reaching in toward the Giant (the crows sit on it)."""
    im = Img(SR_W, SR_H)
    t = dusk(dead_tree(7, 60, .1, light=-1), .74, .26)
    im.paste(t, TREE_R[0] - t.w // 2, SR_FOOT - 8 - t.h + 2)
    im.paste(middle(rocks(SR_W, SR_H, ((84, SR_FOOT - 10, 16, 11, 0), (104, SR_FOOT - 6, 14, 9, -1), (64, SR_FOOT - 4, 10, 6, 0)), 3),
                    .74, .26, (-1, 0)))
    return im


def side_left():
    """The left side of the hollow, in the middle: boulders, a dead tree leaning out over them toward the Giant."""
    im = Img(SL_W, SL_H)
    t = dusk(dead_tree(5, 52, 0, light=1), .74, .26)
    im.paste(t, 38 - t.w // 2, SL_FOOT - 6 - t.h + 2)
    im.paste(middle(rocks(SL_W, SL_H, ((22, SL_FOOT - 9, 15, 10, 0), (44, SL_FOOT - 5, 11, 7, 1), (6, SL_FOOT - 4, 9, 6, -1)), 11),
                    .74, .26, (1, 0)))
    return im


# ------------------------------------------------------------------ the catapult and the hero
ST_W_, ST_H_ = 96, 50                    # a frame of the near group: the spare boulders, the catapult, the hero
ST_FOOT = 47                             # where they stand (the near ground's line)
CAT_AT = (12, ST_FOOT - hollow.CAT_GROUND - 1)   # the catapult's canvas in it
HERO_AT = (68, ST_FOOT - 28)             # the hero's frame (22 x 30, outlined) in it, feet on the ground's line
CUP_MID = (12, 8)                        # the cup half way up its swing (the catapult's own canvas)
LOOK = dict(hair='short', hairc='brown', skin='light', top='cream', pants='grey', cape='red', boots='leather')


def catapult(state):
    """The Hollow's catapult (hollow.py catapult, whole): 'loaded' a boulder in its cup, the winch rope taut;
    'swing' its arm half way up, the boulder leaving the cup; 'fired' the arm up against the crossbar."""
    if state == 'loaded':
        return hollow.catapult(3)
    if state == 'fired':
        return hollow.catapult(3, fired=True)
    keep = hollow.CUP_UP
    hollow.CUP_UP = CUP_MID                                              # (its arm drawn as thrown, to half way)
    try:
        im = hollow.catapult(3, fired=True)
    finally:
        hollow.CUP_UP = keep
    stone = Img(im.w, im.h)
    hollow.boulder_at(stone, CUP_MID[0] - 1, CUP_MID[1] - 4, 1)
    im.paste(outline(stone))
    return im


def hero_cut():
    """The game's hero from the side, facing right (to the Giant), outlined: a red cape on (the camp's hero)."""
    f = herodata.figure(view='side', **LOOK)
    im = Img(22, 30)
    im.paste(f, 1, 1)
    return outline(im)


def spare_boulders():
    """The next shots, heaped by the catapult: three of the Hollow's boulders (hollow.py boulder_at)."""
    im = Img(22, 14)
    for cx, cy, turn in ((6, 9, 0), (15, 9, 1), (10, 4, 0)):
        layer = Img(22, 14)
        hollow.boulder_at(layer, cx, cy, turn)
        im.paste(outline(layer))
    return im


def near(im, k=.5):
    """A near thing at dusk: darkened less than far ones, no haze; the light behind the Giant (ahead of it, up and
    to the right) on its tops and its right-hand edges."""
    out = dusk(im, k)
    out = rim(out, .42, dirs=((0, -1),))
    return rim(out, .3, dirs=((1, 0),))


def stage(state):
    """One frame of the near group: the spare boulders, the catapult (`state`), the hero beside it looking up at
    the Giant; a soft shadow under each."""
    im = Img(ST_W_, ST_H_)
    shade = Img(ST_W_, ST_H_)
    for cx, rx in ((CAT_AT[0] + 26, 27), (HERO_AT[0] + 10, 7), (9, 8)):
        for x, y in ell(cx, ST_FOOT - .5, rx, 2.2):
            if (x + y) % 2 == 0 or (x, y) in ell(cx, ST_FOOT - .5, rx - 3, 1.4):
                shade.put(x, y, hx('#0c1412', 150))
    im.paste(shade)
    sb = spare_boulders()
    im.paste(near(sb), 0, ST_FOOT - sb.h + 1)
    im.paste(near(catapult(state)), *CAT_AT)
    im.paste(near(hero_cut(), .42), *HERO_AT)
    return im


# ------------------------------------------------------------------ the near ground
GR_W, GR_H = 176, 60                     # the near rise the catapult stands on (it repeats across); GR_TOP its line
GR_TOP = 8
GROUND = ('#2c3d36', '#22322c', '#1a2723', '#141e1b')        # its top in the light, then down into the dark
GROUND_LIT = '#4f6a5c'
GRASS_C = ('#1e2e27', '#2c4236', '#46604f')                  # grass: dark, mid, lit tips


def ground():
    """The near rise (it repeats across): its top a gentle wave, lit along it by the light ahead; moss and grass on
    it, tufts standing up along its edge against the mist, stones in it; darker downward to the page's bottom."""
    im = Img(GR_W, GR_H)
    tops = []
    for x in range(GR_W):
        t = x / GR_W * 2 * math.pi
        tops.append(GR_TOP + round(1.6 * math.sin(t * 2 + .3) + 1.1 * math.sin(t * 5 + 1.9) + .8 * math.sin(t * 9)))
    for x in range(GR_W):
        for y in range(tops[x], GR_H):
            d = y - tops[x]
            c = GROUND[0] if d < 3 else GROUND[1] if d < 12 else GROUND[2] if d < 30 else GROUND[3]
            if 2 <= d < 5 and BAYER[y % 4][x % 4] < 6:
                c = GROUND[1]
            if 10 <= d < 14 and BAYER[y % 4][x % 4] < (14 - d) * 3:
                c = GROUND[1]
            if 28 <= d < 32 and BAYER[y % 4][x % 4] < (32 - d) * 3:
                c = GROUND[2]
            im.p[y][x] = hx(c)
        im.p[tops[x]][x] = hx(GROUND_LIT)
    rnd = random.Random(41)
    for _ in range(18):                                                  # stones in it
        x, y = rnd.randrange(GR_W), rnd.randint(GR_TOP + 6, GR_H - 6)
        s_ = rnd.choice((1, 1, 2))
        for dx in range(-s_, s_ + 1):
            wrap_put(im, x + dx, y, hx('#1b2522'))
            wrap_put(im, x + dx, y - 1, hx('#33453f') if dx < s_ else hx('#26332f'))
        wrap_put(im, x - s_ - 1, y, hx('#101816'))
    for _ in range(40):                                                  # moss, a shade lighter
        x, y = rnd.randrange(GR_W), rnd.randint(GR_TOP + 3, GR_TOP + 20)
        for k in range(rnd.randint(3, 8)):
            if im.get(x + k, y)[3]:
                wrap_put(im, x + k, y, hx('#26382f'))
    x = 0
    while x < GR_W:                                                      # tufts along the edge, lit at their tips
        top = tops[x % GR_W]
        n = rnd.randint(2, 6)
        for dx, lean in ((-1, -1), (0, 0), (1, 1), (2, 1)):
            if rnd.random() < .25:
                continue
            for k in range(n - abs(dx)):
                xx = x + dx + (lean if k > n // 2 else 0)
                c = GRASS_C[2] if k == n - abs(dx) - 1 else GRASS_C[1] if k > 0 else GRASS_C[0]
                wrap_put(im, xx, top - 1 - k, hx(c))
        x += rnd.randint(4, 11)
    return im


# ------------------------------------------------------------------ the near corners
FG_W, FG_H = 84, 64                      # each bottom corner: a dead stump and roots, rocks, ferns gone brown


def corner(side):
    """A bottom corner, nearest of all, nearly black: a broken dead stump, its roots over a rock, dry ferns; lit
    along its edges toward the middle. `side`: 'l' or 'r' (the right one its own, not the left turned round)."""
    im = Img(FG_W, FG_H)
    rnd = random.Random(1 if side == 'l' else 2)
    if side == 'l':
        stump = dead_tree(21, 44, .18, .7, light=1, depth=2)
        im.paste(stump, 18 - stump.w // 2 + 6, FG_H - stump.h + 4)
        im.paste(rocks(FG_W, FG_H, ((14, FG_H - 8, 15, 11, 0), (40, FG_H - 3, 13, 8, 0)), 21))
    else:
        im.paste(rocks(FG_W, FG_H, ((70, FG_H - 10, 17, 13, 0), (46, FG_H - 3, 12, 7, 0)), 31))
        stump = dead_tree(33, 36, -.2, .8, light=-1, depth=2)
        im.paste(stump, 60 - stump.w // 2, FG_H - stump.h - 10)
    for k in range(5):                                                   # dry ferns
        x = rnd.randint(4, FG_W - 4)
        y = FG_H - rnd.randint(1, 4)
        hollow.fern(im, x, y, seed=k + (0 if side == 'l' else 9), size=rnd.uniform(.9, 1.4))
    out = dusk(im, .92, 0)
    out = rim(out, .32, dirs=((0, -1),))
    out = rim(out, .25, dirs=((1, 0) if side == 'l' else (-1, 0),))
    return out


# ------------------------------------------------------------------ the Giant wakes (step 2)
WAKE_BOX = (26, 26, 88, 72)              # the part of the Giant the waking light is drawn in (x0, y0, x1, y1)
EYE_GLOW = ('#ffb84a', '#ff9a3a')        # the light round its eyes: near, out
RUNE_GLOW = '#3fc4a8'


def wake_frame(eyes, runes, f):
    """The Giant's eyes and runes lighting up, frame `f` (in the Giant's picture's own place, cut to WAKE_BOX):
    0 its eyes opening (dull embers brighter), 1 its eyes open and the light round them, the runes beginning from
    the shoulders, 2 the runes all lit to the spark at its heart, 3 as 2 with the light round them stronger (the
    page swaps 2 and 3, a slow pulse)."""
    x0, y0, x1, y1 = WAKE_BOX
    im = Img(x1 - x0, y1 - y0)
    halo = {}
    def ring(cx, cy, r, a, c):
        for y in range(int(cy - r) - 1, int(cy + r) + 2):
            for x in range(int(cx - r) - 1, int(cx + r) + 2):
                d = math.hypot(x + .5 - cx, (y + .5 - cy) * 1.3)
                if d <= r and (x + y) % 2 == 0 or d <= r * .55:
                    if halo.get((x, y), (0,))[0] < a:
                        halo[(x, y)] = (a, c)
    ecx = sum(x for x, _ in eyes) / len(eyes)
    if f >= 1:
        for cx in (min(x for x, _ in eyes) + 1.5, max(x for x, _ in eyes) - 1.5):
            cy = sum(y for _, y in eyes) / len(eyes) + .5
            ring(cx, cy, 6.5 if f == 3 else 5.5, 90 if f == 3 else 70, EYE_GLOW[1])
            ring(cx, cy, 3.6, 150 if f == 3 else 120, EYE_GLOW[0])
    lit_runes = {}
    if f >= 1:
        top = min(y for _, y in runes)
        reach = 6 if f == 1 else 99
        lit_runes = {p: k for p, k in runes.items() if p[1] - top <= reach}
        for (x, y) in lit_runes:
            ring(x + .5, y + .5, 2.2 if f == 3 else 1.6, 80 if f == 3 else 60, RUNE_GLOW)
    for (x, y), (a, c) in halo.items():
        im.put(x - x0, y - y0, hx(c, a))
    for (x, y), k in eyes.items():
        c = (('#8a4a18', '#c8782a', '#e89a3a') if f == 0 else ('#ffb84a', '#fff1a8', '#ffffff'))[k]
        im.put(x - x0, y - y0, hx(c))
    for (x, y), k in lit_runes.items():
        im.put(x - x0, y - y0, hx(('#2fa08c', '#5fe4c4', '#d8fff0')[k]))
    return im


def wake():
    raw = giant_raw()
    eyes, runes = lit_spots(raw)
    return strip([wake_frame(eyes, runes, f) for f in range(4)])


PB_BOX = (-14, 14, GW_ + 14, 84)        # where stones fall from its shoulders (in the Giant's picture's place)
PB_F = 7


def pebbles():
    """Stones and clods of moss shaken off the Giant's shoulders as it stirs, tumbling off their outer edges and
    falling into the mist, dust puffing up where they broke away: PB_F frames, the last empty (the page holds it)."""
    x0, y0, x1, y1 = PB_BOX
    fw = x1 - x0
    out = Img(fw * PB_F, y1 - y0)
    # (where on the shoulders, how fast out, how big, a frame late or not, moss on it)
    stones = ((6, 22, -1.0, 3, 0, True), (14, 17, -.8, 2, 1, False), (3, 30, -1.2, 2, 2, False), (22, 14, -.6, 2, 2, True),
              (106, 22, 1.0, 3, 1, True), (98, 17, .9, 2, 0, False), (109, 31, 1.2, 2, 2, True), (90, 14, .6, 2, 1, False))
    for f in range(PB_F - 1):
        im = Img(fw, y1 - y0)
        for sx, sy, vx, size, late, mossy in stones:
            t = f - late
            if t < 0:
                continue
            if t <= 2:                                                   # dust where it broke away
                for k, (dx, dy) in enumerate(((-1, -1), (1, -2), (0, -3), (2, -1), (-2, -2))[:2 + t]):
                    for ex, ey in ((0, 0), (1, 0), (0, 1)):
                        im.put(sx + dx * 2 + ex - x0 + (t if vx > 0 else -t), sy + dy * 2 + ey - y0 - t, hx('#a8bcb4', 170 - t * 45))
            x, y = sx + vx * t * 2.2, sy + 1.4 * t * t + t
            if y >= y1 - 4:
                continue
            for dx in range(size):                                       # a dark chunk, its top lit
                for dy in range(size):
                    c = '#7a8a86' if dy == 0 and dx < size - 1 else '#262c30' if dx == size - 1 or dy == size - 1 else '#3a4246'
                    if mossy and dy == 0 and dx == 0:
                        c = '#5a8a50'
                    im.put(round(x) - x0 + dx, round(y) - y0 + dy, hx(c))
            if t >= 1:                                                   # a streak of dust behind it
                for k in (2, 4):
                    im.put(round(x - vx * k * .5) - x0 + size // 2, round(y) - k - y0, hx('#9fb9b2', 120 - k * 20))
        out.paste(im, f * fw, 0)
    return out


# ------------------------------------------------------------------ the crows
CR_W, CR_H = 13, 9                       # a frame of a crow; frames: perched, perched looking round, flying x3
CROW = ('#1c1a22', '#2e2c38', '#4e5060')  # body, wing, the light on it


def crow(f):
    """A crow, from the side facing left. f 0: perched; 1: perched, its head turned (looking round); 2..4 flying
    off, its wings up, level, down."""
    im = Img(CR_W, CR_H)
    if f < 2:
        rows = ("...........",
                "...bb......",
                "..bbbb.....",
                ".kbebb.....",
                "...bbbbb...",
                "...bbwwwbb.",
                "....bwwwbbb",
                ".....bbb...",
                ".....l.l...")
        if f == 1:
            rows = rows[:2] + ("..bbbb.....", "..bbebk....") + rows[4:]
    else:
        rows = (("w.........w", ".ww.....ww.", "..wwbbbww..", ".kbebbbbbb.", "...bbbbb...", "...........", "...........",
                 "...........", "..........."),
                ("...........", "...........", "...bbbb....", ".kbebbbbbb.", "wwwwbbbwwww", "...bbbb....", "...........",
                 "...........", "..........."),
                ("...........", "...........", "...bbbb....", ".kbebbbbbb.", "..wwbbbww..", ".ww.....ww.", "w.........w",
                 "...........", "..........."))[f - 2]
    pal = {'b': CROW[0], 'w': CROW[1], 'e': '#c8a040', 'k': '#3a3440', 'l': '#2a2630'}
    for y, row in enumerate(rows):
        for x, ch in enumerate(row):
            if ch in pal:
                im.put(x + 1, y, pal[ch])
    for y in range(CR_H):                                                # its back catching the light
        for x in range(CR_W):
            if im.p[y][x][3] and not im.get(x, y - 1)[3] and im.p[y][x][:3] == hx(CROW[0])[:3]:
                im.put(x, y, CROW[2])
    return im


def crows():
    return strip([crow(f) for f in range(5)])


# ------------------------------------------------------------------ the shot (step 3)
def boulder_flying():
    """The boulder in flight (hollow.py boulder), two frames, tumbling; a little of the dusk on it."""
    return strip([near(hollow.boulder(t), .45) for t in (0, 1)])


def dust_trail():
    """The dust the boulder trails: three puffs, smaller and fainter one after another (the page sends them after
    it along its path, each a moment later)."""
    out = Img(18, 6)
    for i, (r, a) in enumerate(((2.8, 210), (2.2, 160), (1.6, 110))):
        cx = 3 + i * 6
        for x, y in ell(cx, 3, r, r):
            if (x + y) % 2 == 0 or (x, y) in ell(cx, 3, r * .55):
                out.put(x, y, hx('#b8c8bc' if y < 3 else '#8a9e96', a))
    return out


PF_W, PF_H, PF_F = 30, 26, 6             # a frame of the boulder bursting on the Giant: frames side by side


def puff():
    """The boulder bursting on the Giant: a flash, then a cloud of dust spreading and thinning, chips of rock flying
    out and falling; the last frame empty."""
    out = Img(PF_W * PF_F, PF_H)
    cx, cy = PF_W / 2, PF_H / 2
    rnd = random.Random(9)
    chips = [(rnd.uniform(-1, 1), rnd.uniform(-1.4, .2), rnd.choice((1, 2))) for _ in range(7)]
    for f in range(PF_F - 1):
        im = Img(PF_W, PF_H)
        r = (3.5, 6.5, 8.5, 10, 11)[f]
        a = (230, 210, 160, 110, 60)[f]
        rnd2 = random.Random(f)
        blobs = [(cx, cy, r)] + [(cx + math.cos(k * 1.3 + f) * r * .6, cy + math.sin(k * 1.3 + f) * r * .45 - f * .4, r * .55)
                                for k in range(5)]
        for bx, by, br in blobs:
            for x, y in ell(bx, by, br, br * .85):
                d = math.hypot(x + .5 - bx, (y + .5 - by) / .85) / br
                if d > .7 and (x + y) % 2 and f > 1:
                    continue
                lit = (x + .5 - bx) + (y + .5 - by) < -br * .3
                c = '#e8f0e0' if f == 0 else '#c8d6c8' if lit else '#8fa49a'
                if im.get(x, y)[3] < a:
                    im.put(x, y, hx(c, a))
        if f == 0:
            for x, y in ell(cx, cy, 2.2):
                im.put(x, y, hx('#ffffff'))
        for vx, vy, size in chips:
            t = f + 1
            x, y = round(cx + vx * t * 3.2), round(cy + vy * t * 3 + .7 * t * t)
            for dx in range(size):
                for dy in range(size):
                    im.put(x + dx, y + dy, hx('#4a4450' if (dx + dy) else '#7a747c'))
        out.paste(im, f * PF_W, 0)
    return out


def mark():
    """"!": the hero has seen the Giant stir (the Lake's mark, for a bite)."""
    m = Img(5, 9)
    paint(m, rect(1, 1, 2, 4), '#fff6c8')
    paint(m, rect(1, 6, 2, 7), '#fff6c8')
    return outline(m)


# ------------------------------------------------------------------ all of it
def build(root=ROOT):
    """Draws every picture of the scene into assets/loading/hollow/."""
    out = os.path.join(root, 'assets', 'loading', 'hollow')
    os.makedirs(out, exist_ok=True)
    pics = {
        'sky.png': sky(),
        'stars.png': stars(),
        'glow.png': glow(),
        'clouds.png': clouds(),
        'far.png': far_walls(),
        'giant.png': giant_pic(),
        'wake.png': wake(),
        'pebbles.png': pebbles(),
        'floor.png': floor(),
        'mist.png': mist_bank(),
        'hand.png': hand(),
        'side-l.png': side_left(),
        'side-r.png': side_right(),
        'crows.png': crows(),
        'mist-low.png': mist_low(),
        'ground.png': ground(),
        'stage.png': strip([stage(s) for s in ('loaded', 'swing', 'fired')]),
        'mark.png': mark(),
        'boulder.png': boulder_flying(),
        'trail.png': dust_trail(),
        'puff.png': puff(),
        'corner-l.png': corner('l'),
        'corner-r.png': corner('r'),
    }
    for name, im in pics.items():
        im.save(os.path.join(out, name))
    total = sum(os.path.getsize(os.path.join(out, n)) for n in pics)
    sizes = ', '.join(f'{n} {im.w}x{im.h}' for n, im in pics.items())
    return f'loading/hollow: {len(pics)} pictures, {total} bytes ({sizes})'


def onto(dst, src, ox=0, oy=0):
    """Paste with see-through pixels mixed in (as the page shows them)."""
    for y in range(src.h):
        for x in range(src.w):
            r, g, b, a = src.p[y][x]
            X, Y = ox + x, oy + y
            if not a or not (0 <= X < dst.w and 0 <= Y < dst.h):
                continue
            u = dst.p[Y][X]
            k = a / 255
            dst.p[Y][X] = tuple(round(u[i] + ((r, g, b)[i] - u[i]) * k) for i in range(3)) + (255,)
    return dst


def on(bg, pic, w=None, h=None):
    """A picture on a plain ground, to look at."""
    return onto(Img(w or pic.w, h or pic.h, bg), pic)


def frames_of(im, n):
    w = im.w // n
    return [crop(im, f * w, 0, f * w + w - 1, im.h - 1) for f in range(n)]


def preview(out_dir):
    """Zoomed sheets of the props, each on the colours it stands on, into out_dir."""
    os.makedirs(out_dir, exist_ok=True)
    g = giant_pic()
    x0, y0, x1, y1 = WAKE_BOX
    woke = []
    for fr in frames_of(wake(), 4):
        im = on(SKY[-1], g)
        onto(im, fr, x0, y0)
        woke.append(crop(im, 18, 8, 94, 78))
    sheet([on(SKY[-1], g)] + woke, 5, bg='#22302c').save(os.path.join(out_dir, 'giant.png'), scale=5)
    px0, py0, px1, py1 = PB_BOX
    falls = []
    for fr in frames_of(pebbles(), PB_F):
        im = Img(px1 - px0, py1 - py0, SKY[-2])
        onto(im, crop(g, px0, py0, px1 - 1, py1 - 1))
        onto(im, fr)
        falls.append(im)
    sheet(falls, 4, bg='#22302c').save(os.path.join(out_dir, 'pebbles.png'), scale=3)
    sheet([on(FLOOR[1], hand()), on(FLOOR[1], side_left()), on(FLOOR[1], side_right())], 3, bg='#22302c').save(
        os.path.join(out_dir, 'middle.png'), scale=4)
    sheet([on(FLOOR[2], fr) for fr in frames_of(crows(), 5)], 5, bg='#22302c').save(os.path.join(out_dir, 'crows.png'), scale=10)
    sheet([on(GROUND[1], stage(s)) for s in ('loaded', 'swing', 'fired')] + [on(GROUND[1], mark())], 4,
          bg='#22302c').save(os.path.join(out_dir, 'stage.png'), scale=5)
    sheet([on(SKY[-3], fr) for fr in frames_of(puff(), PF_F)] + [on(SKY[-3], b) for b in frames_of(boulder_flying(), 2)]
          + [on(SKY[-3], dust_trail())], 6, bg='#22302c').save(os.path.join(out_dir, 'shot.png'), scale=7)
    sheet([on(FLOOR[2], ground()), on(FLOOR[3], corner('l')), on(FLOOR[3], corner('r'))], 3, bg='#22302c').save(
        os.path.join(out_dir, 'near.png'), scale=4)
    wide = Img(FAR_W * 2, SKY_H + 20)
    sk = sky()
    for y in range(SKY_H):
        for x in range(wide.w):
            wide.p[y][x] = sk.p[y][x % 8]
    for y in range(SKY_H, wide.h):
        for x in range(wide.w):
            wide.p[y][x] = hx(FLOOR[0])
    onto(wide, stars(), 0, 0)
    onto(wide, stars(), ST_W, 0)
    onto(wide, glow(), FAR_W - GL_W // 2, SKY_H - GL_H)
    onto(wide, clouds(), 0, SKY_H - 84)
    onto(wide, clouds(), CL_W, SKY_H - 84)
    onto(wide, far_walls(), 0, SKY_H - FAR_FOOT)
    onto(wide, far_walls(), FAR_W, SKY_H - FAR_FOOT)
    onto(wide, mist_bank(), 0, SKY_H - MA_CORE)
    onto(wide, mist_bank(), MA_W, SKY_H - MA_CORE)
    wide.save(os.path.join(out_dir, 'sky-far.png'), scale=3)


if __name__ == '__main__':
    print(build())
    if '--preview' in sys.argv:
        preview(sys.argv[sys.argv.index('--preview') + 1])
