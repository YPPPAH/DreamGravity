"""A loading screen (css/loading-river.css, tools/art/loading_river.html): the River at dusk.

We stand downstream and look up the River into the sunset. The sun has just gone down behind the far hills, where
the River comes out of its valley; the sky glows from gold over the hills to a deep violet, long clouds lit from
under, a thin new moon and the first stars. The River widens into the beavers' pond there, its water holding the
sky; across its near end the beavers' dam, the water spilling over it in thin falls, the lodge behind it and a
beaver on it gnawing a stick. From the dam the River runs down toward us between its banks, stones and reeds along
them. On the left bank the old fisher's hut, the window lit, smoke going up from its chimney, the old fisher at
his door with his pipe, his rowing boat pulled up on the bank below (where the screen is wide enough); on the right
bank the hero, watching the otters playing in the pool under the dam, a
willow hanging over the water. At the second step an otter comes up holding a fish; at the third a salmon leaps
the dam, now and again.

Drawn at 1x into assets/loading/river/; the page scales it up by whole numbers. Wide layers (the sky, the clouds,
the stars, the valley with the pond, the banks) are tiles that repeat across; the rest are props placed from the
middle of the screen (x) and from the line where the far shore meets the pond (y). Everything is drawn in the day's
colours, as the world is, then put in the dusk's light (multiplied by a lilac, the edges facing the afterglow lit
warm). The hero is the game's (herodata.py, the new player's look, from the side), the hut, the fisher, the beaver
and the otters are the River's (river_props.py), the chimney's smoke the River's (river.py), the boat the Lake's
(loading_lake.py), the trees the game's (bigtrees.py, river.py).

    python3 tools/art/loading_river.py [--preview DIR]      (DIR: zoomed contact sheets to look at)
"""
import math
import os
import random
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)

import bigtrees  # noqa: E402
import herodata  # noqa: E402
import loading_lake  # noqa: E402
import river  # noqa: E402
import river_props as rp  # noqa: E402
from px import D, Img, blend, col, hx, sheet  # noqa: E402
from world import (WOOD, WOOD_D, WOOD_L, crop, ell, fit, flip, outline, paint, poly, rect, shade, strip)  # noqa: E402

ROOT = os.path.join(HERE, '..', '..')
OUT = os.path.join(ROOT, 'assets', 'loading', 'river')
LINE = col(D)[:3]

BAYER = ((0, 8, 2, 10), (12, 4, 14, 6), (3, 11, 1, 9), (15, 7, 13, 5))


# ------------------------------------------------------------------ the dusk's light
DUSK = hx('#c49cc4')                    # what the world is multiplied by at dusk: a lilac, the sun gone down
AFTERGLOW = '#ffbf86'                   # the sky's warm light on the edges that face it (up, toward the sunset)
HAZE = '#b66a86'                        # the air far off, toward the glow


def dusk(img, k=.6, keep=()):
    """The picture as the dusk shows it: multiplied by the dusk's lilac, `k` of the way. Colours in `keep` (a lit
    window, a pipe's glow) stay as they are; the outline too."""
    keep = {col(c)[:3] for c in keep} | {LINE}
    out = img.copy()
    for y in range(img.h):
        for x in range(img.w):
            c = img.p[y][x]
            if not c[3] or c[:3] in keep:
                continue
            m = tuple(round(c[i] * DUSK[i] / 255) for i in range(3))
            out.p[y][x] = tuple(round(c[i] + (m[i] - c[i]) * k) for i in range(3)) + (c[3],)
    return out


def afterglow(img, k=.4, dirs=((0, -1),), keep=()):
    """The afterglow along the edges that face up to the sky: those pixels warmed toward its colour."""
    keep = {col(c)[:3] for c in keep} | {LINE}
    out = img.copy()
    for y in range(img.h):
        for x in range(img.w):
            c = img.p[y][x]
            if not c[3] or c[:3] in keep:
                continue
            if any(not img.get(x + dx, y + dy)[3] or img.get(x + dx, y + dy)[:3] == LINE for dx, dy in dirs):
                out.p[y][x] = blend(c, AFTERGLOW, k)[:3] + (c[3],)
    return out


def lit(img, k=.55, glow=.38, keep=()):
    """In the dusk: darkened to the lilac, the tops warm."""
    return dusk(afterglow(img, glow, keep=keep), k, keep)


def hazy(img, k):
    """Further off: mixed toward the air's colour."""
    out = img.copy()
    for y in range(img.h):
        for x in range(img.w):
            c = img.p[y][x]
            if c[3]:
                out.p[y][x] = blend(c, HAZE, k)[:3] + (c[3],)
    return out


# ------------------------------------------------------------------ the hero
# the look a new player is given (js/game/profile.js madeLook, as the road's scene has it): the one free hair, short;
# a cream top, grey trousers, the old cloak's cape in teal
LOOK = dict(hair='short', hairc='brown', skin='light', top='cream', pants='grey', cape='teal', boots='leather')
HERO_W, HERO_H = 24, 33                  # a frame: the hero (22 x 30 with the outline) standing on the bank, facing left
HERO_FOOT = (12, 30)                     # the middle of the feet's row in it


def hero_figure(dip=0, flap=0):
    """The hero from the side, facing right (flipped after), drawn as js/ui/hero.js draws it: everything over the
    legs `dip` lower (the idle's breath); the cape's hem lifting in the evening breeze (`flap` 0 or 1)."""
    data, looks = herodata.HERO, herodata.LOOKS
    cloth = looks['CLOTHS']
    flesh = {**herodata.tones('sSo', looks['SKINS'][LOOK['skin']]), 'e': D}
    clothes = herodata.top_colours(LOOK['top'], {**flesh, 'p': cloth[LOOK['pants']][1], 'q': cloth[LOOK['pants']][2],
                                                 **herodata.boot_colours(LOOK['boots']), 'b': '#6b4424', 'g': '#ffd24a'})
    locks = {**herodata.tones('hHd', looks['HAIR_COLOURS'][LOOK['hairc']]), 'r': '#e0455a', 's': flesh['s']}
    cape = {**herodata.tones('cCD', cloth[LOOK['cape']]), 'g': '#ffd24a'}
    body = Img(*herodata.FRAME)
    up = dip
    herodata.lay(body, data['LEGS']['side']['stand'], clothes, 0)
    herodata.lay(body, data['TORSO']['side'], clothes, up)
    cp = Img(*herodata.FRAME)
    herodata.lay(cp, data['CAPE']['side'], cape, up)
    if flap:                              # the hem lifted back by the breeze: its lowest rows a pixel out behind
        rows = sorted({y for y in range(cp.h) for x in range(cp.w) if cp.p[y][x][3]})
        low = rows[-4:]
        moved = Img(cp.w, cp.h)
        for y in range(cp.h):
            for x in range(cp.w):
                c = cp.p[y][x]
                if c[3]:
                    k = (low.index(y) + 1) if y in low else 0
                    moved.put(x - (1 if k >= 2 else 0), y, c)
        cp = moved
    body.paste(cp)
    herodata.lay(body, data['HEAD']['side'], flesh, up)
    herodata.lay(body, data['HAIR'][LOOK['hair']]['side'], locks, up)
    return body


HERO_BEATS = ((0, 0), (0, 1), (1, 1), (1, 0))     # (dip, flap) per frame: the game's idle breath, the cape stirring


def hero_frame(dip=0, flap=0):
    """One frame: the hero facing left (toward the River), outlined, in the dusk; the afterglow on the hair and the
    shoulders (the sunset is behind, up the River); a soft shadow at the feet."""
    fig = Img(22, 30)
    fig.paste(hero_figure(dip, flap), 1, 1)
    fig = outline(flip(fig))
    fig = lit(fig, .38, .42, keep=())
    im = Img(HERO_W, HERO_H)
    fx, fy = HERO_FOOT
    for x, y in ell(fx + .5, fy + 1.0, 7.5, 1.6):
        im.put(x, y, (40, 26, 52, 90 if (x, y) in ell(fx + .5, fy + 1.0, 5.5, 1.1) else 50))
    im.paste(fig, fx - 11, fy - 29)
    return im


def hero():
    return strip([hero_frame(d, f) for d, f in HERO_BEATS])


# ------------------------------------------------------------------ the hut, the fisher, the smoke
HUT_W, HUT_H = 52, 46                    # river_props.hut(): its foot (the stone before the door) on row 45
WINDOW = ('#ffe9a0', '#fff6c8', '#3a2416')   # the lit window's glass, its glint, its frame (kept bright at dusk)


def hut():
    """The old fisher's log cabin (the River's own, river_props.hut), turned to face the River (its door on the
    right, by the water; the drying rack on its left), in the dusk: the window lit, the roof's ridge and the
    chimney's top catching the afterglow."""
    return lit(flip(rp.hut()), .5, .42, keep=WINDOW[:2])


WIN_GLOW = (51 - 29, 30)                 # the middle of the lit window, in the hut's picture
GL_W, GL_H = 28, 24


def window_glow():
    """The lamp's light from the window, warm, in dithered rings round it, fainter out (the page flickers it)."""
    im = Img(GL_W, GL_H)
    cx, cy = GL_W / 2, GL_H / 2
    for y in range(GL_H):
        for x in range(GL_W):
            d = math.hypot((x + .5 - cx) * .8, y + .5 - cy)
            if d <= 6 and (x + y) % 2 == 0:
                im.p[y][x] = hx('#ffd27a', 90)
            elif d <= 11 and x % 2 == 0 and y % 2 == 0:
                im.p[y][x] = hx('#ffb860', 60)
    return im


def fisher():
    """The old fisher at his door (river_props.fisher: two frames, breathing in, the pipe's smoke drifting), in the
    dusk, the pipe's bowl glowing."""
    return lit(rp.fisher(), .45, .4, keep=('#ff8a3a',))


SM_W, SM_H, SM_N = 14, 26, 6            # the chimney's smoke: a frame, how many


def smoke():
    """The chimney's smoke, as the River's (river.py smoke: puffs rising, growing, drifting off with the air), in the
    dusk's colours: lilac grey, their tops pink in the last light, fading out as they rise (see-through, not
    dithered, against the glow)."""
    frames = []
    for f in range(SM_N):
        im = Img(SM_W, SM_H)
        for k in range(3):
            t = (k + f / SM_N) / 3                                       # how far up this puff is, 0..1
            cx, cy, r = 3.5 + t * 6 + math.sin(t * 5) * .8, SM_H - 3 - t * (SM_H - 7), 1.3 + t * 2.4
            a = round(255 - 150 * t)
            puff = {(x, y) for x, y in ell(cx, cy, r, r * .85) if 0 <= x < SM_W and 0 <= y < SM_H}
            for x, y in puff:
                c = '#8a7a9e'                                            # the puff's body: a cool grey against the glow
                if (x, y - 1) not in puff or (x - 1, y - 1) not in puff and (x, y - 2) not in puff:
                    c = '#e8c4c4'                                        # its top catching the last light
                elif (x, y + 1) not in puff or (x + 1, y) not in puff:
                    c = '#6a5a80'
                im.put(x, y, hx(c, a))
        frames.append(im)
    return strip(frames)


def beaver():
    """The beaver on the dam, gnawing a stick (river_props.beaver: four frames, chips flying), in the dusk."""
    return lit(rp.beaver(), .5, .45)


# ------------------------------------------------------------------ the fisher's boat
BOAT_W, BOAT_H = 50, 22                  # the old fisher's rowing boat, pulled up on the bank: its picture, its foot row last


def boat():
    """The old fisher's rowing boat pulled up on the bank below his hut, its bow toward the River (the Lake's own
    boat, loading_lake.boat_hull: its planks, its gunwale), an oar laid across it, a rope from its bow to a stake;
    in the dusk, a soft shadow under it."""
    far_, near, hull = loading_lake.boat_hull()
    both = Img(far_.w, far_.h)
    both.paste(far_)
    both.paste(near)
    for x in range(14, 44):                                              # an oar across it, its blade over the side
        y = loading_lake.top_row(x) - 3 + (x - 14) // 10
        both.put(x, y, WOOD_L if x < 38 else '#c8a070')
        if x >= 38:
            both.put(x, y + 1, '#a8845a')
    both, _ = fit(outline(both))
    im = Img(BOAT_W, BOAT_H)
    ox, oy = 2, BOAT_H - 2 - both.h
    for x, y in ell(ox + both.w / 2, BOAT_H - 2.5, both.w / 2 + 2, 2.2):   # its shadow on the grass
        im.put(x, y, (24, 20, 36, 90))
    im.paste(both, ox, oy)
    sx = BOAT_W - 3                                                      # the stake, the rope to it
    for y in range(BOAT_H - 9, BOAT_H - 1):
        im.put(sx, y, WOOD if y > BOAT_H - 8 else WOOD_L)
        im.put(sx + 1, y, WOOD_D)
    bow = (ox + both.w - 3, oy + 2)
    for k, x in enumerate(range(bow[0], sx)):
        im.put(x, bow[1] + 1 + round(k * (BOAT_H - 8 - bow[1]) / max(1, sx - bow[0]) + math.sin(k / max(1, sx - bow[0]) * math.pi) * 1.5),
               '#d8c08a')
    return lit(outline(im), .5, .4)


# ------------------------------------------------------------------ the sky
# from high up to the far hills (the page's colour above the tile is the first): violet, then the afterglow
SKY = ('#1d1b42', '#262150', '#31275c', '#3f2d66', '#51336d', '#673a72', '#7f4072', '#9a4a70', '#b4566c', '#cc6466',
       '#e07a5e', '#ee955a', '#f7b062', '#fcc870')
SKY_TOPS = (0, 16, 30, 44, 58, 70, 82, 93, 104, 115, 125, 135, 144, 152)
SKY_H = 160                              # the tile's height: its last row is the line where the far shore meets the pond


def blend_rows(im, y0, above, rows=(.75, .5, .25, .12)):
    """The first rows of a band dithered into the band above it (an ordered dither, fading over four rows)."""
    for k, share in enumerate(rows):
        y = y0 + k
        if y >= im.h:
            break
        for x in range(im.w):
            if BAYER[y % 4][x % 4] < share * 16:
                im.p[y][x] = hx(above)


def sky():
    """8 wide, a band of each colour, the rows between them dithered; the top band the page's own colour."""
    im = Img(8, SKY_H)
    for i, y0 in enumerate(SKY_TOPS):
        y1 = SKY_TOPS[i + 1] if i + 1 < len(SKY_TOPS) else SKY_H
        for y in range(y0, y1):
            for x in range(8):
                im.p[y][x] = hx(SKY[i])
        if i:
            blend_rows(im, y0, SKY[i - 1])
    return im


def sky_at(y):
    """The sky's colour `y` rows over the far shore (y < 0)."""
    row = SKY_H + y
    i = max(k for k, t in enumerate(SKY_TOPS) if t <= max(0, row))
    return SKY[i]


ST_W, ST_H = 150, 64                     # the stars' tile: only high up (its foot well over the glow)


def wrap_put(im, x, y, c):
    im.put(x % im.w, y, c)


def stars_tile():
    """The first stars out, high in the violet (the tile repeats both ways; its last rows nearly bare: under it the
    sky is too light for them yet)."""
    im = Img(ST_W, ST_H)
    rnd = random.Random(17)
    placed = []
    for _ in range(3000):
        if len(placed) >= 16:
            break
        x, y = rnd.randrange(ST_W), rnd.randrange(ST_H - 4)
        if rnd.random() < (y / ST_H) ** 1.5:
            continue
        if any(math.hypot(min(abs(x - a), ST_W - abs(x - a)), y - b) < 13 for a, b in placed):
            continue
        placed.append((x, y))
        r = rnd.random()
        if r < .55:
            wrap_put(im, x, y, hx('#8a7ab8'))
        elif r < .88:
            wrap_put(im, x, y, hx('#c8bce8'))
        else:
            wrap_put(im, x, y, hx('#fff6e0'))
            for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                wrap_put(im, x + dx, y + dy, hx('#6a5a98'))
    return im


TW_W, TW_H = 211, ST_H                   # a few brighter stars twinkling: four frames one under another
TWINKLE = ((30, 14, 0), (118, 30, 2), (176, 8, 1), (74, 46, 3))


def twinkle():
    im = Img(TW_W, TW_H * 4)
    looks = (
        {(0, 0): '#ffffff', (1, 0): '#fff1d0', (-1, 0): '#fff1d0', (0, 1): '#fff1d0', (0, -1): '#fff1d0'},
        {(0, 0): '#fff1d0', (1, 0): '#9a8ac8', (-1, 0): '#9a8ac8', (0, 1): '#9a8ac8', (0, -1): '#9a8ac8'},
        {(0, 0): '#c8bce8'},
        {(0, 0): '#fff1d0', (1, 0): '#9a8ac8', (-1, 0): '#9a8ac8', (0, 1): '#9a8ac8', (0, -1): '#9a8ac8'},
    )
    for f in range(4):
        for x, y, phase in TWINKLE:
            for (dx, dy), c in looks[(f + phase) % 4].items():
                wrap_put(im, x + dx, f * TW_H + y + dy, hx(c))
    return im


MOON_W, MOON_H = 20, 20


def moon():
    """A thin new moon, low in the violet: a bright crescent lit from the sunset's side (down and to the left), the
    rest of its disc faintly there (earthshine), a faint light round it."""
    im = Img(MOON_W, MOON_H)
    c = MOON_W / 2
    r = 5.6
    for y in range(MOON_H):
        for x in range(MOON_W):
            d = math.hypot(x + .5 - c, y + .5 - c)
            if r + .5 < d <= r + 3.2 and (x + y) % 2 == 0:
                im.p[y][x] = hx('#ffe8c0', 34)
    disc = ell(c, c, r)
    dark = ell(c + 2.3, c - 1.6, r * .96)                                  # the part in shadow (the sun is down to the left)
    for x, y in disc:
        im.put(x, y, hx('#5a4a86', 150))                                  # (earthshine: the dark side faintly there)
    lit_ = disc - dark
    paint(im, lit_, '#fff1c8')
    paint(im, {(x, y) for x, y in lit_ if (x - 1, y + 1) not in lit_ or (x - 1, y) not in lit_}, '#ffffff')
    paint(im, {(x, y) for x, y in lit_ if (x + 1, y) in dark}, '#f2d8a0')
    return im


# the clouds: long thin streaks, lit from under by the sun that has gone down
CL_W, CL_H = 256, 70                     # the tile (it repeats across); its foot 30 rows over the far shore
CL_FOOT = -30


def cloud_streak(im, x0, y, n, rnd, under, top, mid):
    """One long cloud: a few rows thick in its middle, thinning to its ends; lit under, darker on top."""
    rows = []
    thick = 2 if n < 30 else 3
    for k in range(n):
        u = k / max(1, n - 1)
        h = thick * math.sin(math.pi * u) ** .6
        rows.append(max(0, round(h)))
    for k, h in enumerate(rows):
        x = x0 + k
        if h == 0:
            if (k + y) % 2 == 0:                                           # its ends dithered away
                wrap_put(im, x, y, hx(mid, 200))
            continue
        for j in range(h):
            yy = y - j
            c = under if j == 0 else top if j == h - 1 else mid
            wrap_put(im, x, yy, hx(c))
        if h >= 2 and rnd.random() < .25:
            wrap_put(im, x, y - h, hx(top, 170))


def clouds():
    """Long clouds over the hills (the tile repeats across): the low ones gold under, rose over; higher up rose
    under and violet over, fewer and thinner."""
    im = Img(CL_W, CL_H)
    rnd = random.Random(23)
    # (row of its foot from the tile's top, its colours: under, top, middle)
    layers = ((60, ('#ffd890', '#d0707a', '#f4a874'), 5, (26, 70)),
              (48, ('#ffb080', '#a85478', '#e08078'), 4, (22, 56)),
              (30, ('#f08a8a', '#7a3c70', '#b85a78'), 3, (18, 44)),
              (12, ('#c86a88', '#4e2e66', '#86406e'), 3, (14, 36)))
    for foot, cols, n, (lo, hi) in layers:
        x = rnd.randrange(CL_W)
        for _ in range(n):
            ln = rnd.randint(lo, hi)
            cloud_streak(im, x, foot + rnd.randint(-4, 4), ln, rnd, *cols)
            x += ln + rnd.randint(18, 50)
    return im


SUN_W, SUN_H = 56, 30                    # the sun gone down behind the hills: its top showing in the valley
SUN_C = (28, 22)                         # its middle in the picture


def sun():
    """The last of the sun: a glowing disc whose lower part the hills hide (the page lays them over it), and its
    light round it in dithered rings, fainter out."""
    im = Img(SUN_W, SUN_H)
    cx, cy = SUN_C
    r = 9.5
    for y in range(SUN_H):
        for x in range(SUN_W):
            d = math.hypot((x + .5 - cx) * .8, y + .5 - cy)
            if d <= r:
                continue
            if d <= r + 3 and (x + y) % 2 == 0 or d <= r + 1.5:
                im.p[y][x] = hx('#fff0b0', 120)
            elif d <= r + 8 and (x + y) % 2 == 0:
                im.p[y][x] = hx('#ffe0a0', 70)
            elif d <= r + 15 and x % 2 == 0 and y % 2 == 0:
                im.p[y][x] = hx('#ffd890', 60)
    disc = ell(cx, cy, r)
    paint(im, disc, '#fff4cc')
    paint(im, disc - ell(cx, cy - .5, r - 1.6), '#ffe08a')
    paint(im, ell(cx - 2.5, cy - 3.5, 4.2, 3.2) & disc, '#fffbe8')
    return im


# ------------------------------------------------------------------ the far side: hills, the shore, the pond
FAR_W = 640                              # the tile (it repeats across, its middle in the screen's middle: the valley)
FAR_TOP = -48                            # its first row, over the far shore
POND = 16                                # the pond's rows from the far shore toward us; the near bank from there
FAR_H = POND - FAR_TOP
VALLEY = 0                               # the valley's middle, from the screen's middle (where the River comes in)
FIR_DUSK = {'#1a1020': '#2a1636', '#143f28': '#2e1a3e', '#1f5f3a': '#341d44', '#2f7f4c': '#3c2149',
            '#4aa35f': '#4a2752', '#8f5d36': '#2e1a3e', '#5a3820': '#2a1636'}


def _wave(x, terms):
    t = x / FAR_W * 2 * math.pi
    return sum(a * math.sin(k * t + p) for a, k, p in terms)


def far_hills_line(x, base, terms, dip, width):
    """A range's skyline at tile x: wavy, dipping into the valley at the middle."""
    u = (x - FAR_W / 2 - VALLEY) / width
    v = math.exp(-u * u * 2.2)
    return base + _wave(x, terms) + dip * v


def fir_dusk(seed, tall, haze=0.0):
    """One of the game's firs (plaza.py) against the glow: dark plum, the lit side a little lighter."""
    from plaza import fir
    f = fir(seed, tall)
    out = Img(f.w, f.h)
    for y in range(f.h):
        for x in range(f.w):
            c = f.p[y][x]
            if c[3]:
                n = FIR_DUSK.get('#%02x%02x%02x' % c[:3], '#321c42')
                out.p[y][x] = blend(n, HAZE, haze)
    return out


def round_dusk(seed, r, haze=0.0):
    """A round leafy tree against the glow: a crown of clumps on a short trunk, dark plum."""
    rnd = random.Random(seed)
    w, h = int(r * 2 + 6), int(r * 2 + 8)
    im = Img(w, h)
    cx = w / 2
    paint(im, rect(int(cx) - 1, h - 6, int(cx), h - 1), '#2a1636')
    body = set()
    for _ in range(5):
        body |= ell(cx + rnd.uniform(-r * .5, r * .5), r + 1 + rnd.uniform(-r * .3, r * .3), r * rnd.uniform(.55, .75))
    paint(im, body, blend('#3a2048', HAZE, haze))
    paint(im, {(x, y) for x, y in body if (x - 1, y - 1) not in body}, blend('#4c2852', HAZE, haze))
    return im


def far():
    """The far side (the tile repeats across, the valley in its middle): two ranges of hills in the haze, lighter
    the further; the far shore's trees dark against the glow, their tops warm, a gap where the River comes in
    through the valley; and under the shore the pond holding it all upside down, broken by ripples, the sky's gold
    in it where the valley is."""
    im = Img(FAR_W, FAR_H)
    oy = -FAR_TOP                                                        # row of the far shore (y 0)
    mid = FAR_W // 2 + VALLEY
    # the hills: the far range, then the nearer
    ranges = ((-30, ((3, 1, .4), (2.5, 3, 1.7), (1.4, 7, .3)), 20, 70, '#b0607a', '#e2907e'),
              (-19, ((2.5, 2, 2.2), (1.8, 5, .9), (1.0, 11, 2.0)), 11, 48, '#7a4268', '#b4687a'))
    for base, terms, dip, width, body, rim in ranges:
        for x in range(FAR_W):
            top = round(far_hills_line(x, base, terms, dip, width))
            for y in range(max(0, top + oy), oy + 1):
                im.p[y][x] = hx(body)
            if 0 <= top + oy < FAR_H:
                im.p[top + oy][x] = hx(rim)
                if (x + top) % 3 == 0 and top + oy + 1 < FAR_H:
                    im.p[top + oy + 1][x] = blend(body, rim, .5)
    # the trees on the far shore: a row of firs and round trees, smaller toward the valley, none in its gap
    rnd = random.Random(8)
    x = 0
    trees = []
    while x < FAR_W:
        u = abs(x - mid)
        if u > 16:
            near = min(1.0, (u - 16) / 60)
            if rnd.random() < .7:
                tall = int(rnd.choice((14, 16, 18, 20, 22, 24, 26)) * (.55 + .45 * near))
                trees.append(('fir', x, max(9, tall), rnd.randint(1, 999)))
            else:
                trees.append(('round', x, (4.5 + rnd.random() * 3) * (.6 + .4 * near), rnd.randint(1, 999)))
        x += rnd.randint(5, 11)
    for kind, x, size, seed in trees:
        t = fir_dusk(seed, size) if kind == 'fir' else round_dusk(seed, size)
        for dx in (-FAR_W, 0, FAR_W):
            im.paste(t, x - t.w // 2 + dx, oy + 1 - t.h)
    # the bank under them: a dark line of low bushes at the water
    for x in range(FAR_W):
        u = abs(x - mid)
        if u < 13:
            continue
        top = -2 - round(1 + math.sin(x * .21) + .7 * math.sin(x * .53 + 1))
        for y in range(top, 1):
            im.p[y + oy][x] = hx('#2a1636')
    # the tops facing the glow: warm
    rim = im.copy()
    for y in range(1, oy):
        for x in range(FAR_W):
            c = im.p[y][x]
            if c[3] and c[:3] in {hx(v)[:3] for v in FIR_DUSK.values()} | {hx('#3a2048')[:3], hx('#4c2852')[:3], hx('#2a1636')[:3]}:
                if not im.p[y - 1][x][3] or im.p[y - 1][x][:3] in (hx('#7a4268')[:3], hx('#b4687a')[:3], hx('#b0607a')[:3]):
                    rim.p[y][x] = hx('#a8506a')
    im = rim
    # the pond: the far side upside down in it, darker, broken by ripples; the sky's colours where nothing stands
    for k in range(1, POND + 1):
        y = oy + k - 1
        if y >= FAR_H:
            break
        for x in range(FAR_W):
            src = im.p[oy - k][x] if oy - k >= 0 else (0, 0, 0, 0)
            sky_c = hx(sky_at(-k))
            c = src if src[3] else sky_c
            im.p[y][x] = blend(c, '#3a2450', .28 + k * .022)
    rnd = random.Random(4)
    for y in range(oy + 1, FAR_H):                                       # ripples: lines of the sky's light across it
        k = y - oy
        for x in range(FAR_W):
            if k % 3 == 1 and (x // 6 + k) % 4 == 0:
                im.p[y][x] = blend(im.p[y][x], '#f0a070', .35)
    for _ in range(60):
        x, y = rnd.randrange(FAR_W), rnd.randrange(oy + 2, FAR_H)
        for dx in range(rnd.randint(2, 6)):
            im.p[y][(x + dx) % FAR_W] = blend(im.p[y][(x + dx) % FAR_W], '#ffc890', .45)
    return im


def sun_path():
    """The sun's light on the pond under it: four frames of short gold lines in a column, shimmering (they slide
    a little and change length)."""
    w, h, n = 20, POND, 4
    out = Img(w * n, h)
    rnd = random.Random(14)
    rows = []
    for y in range(1, h, 2):
        hw_ = 2 + y * .35
        rows.append((y, hw_, [(rnd.uniform(-1, 1), rnd.randint(2, 5), rnd.uniform(0, 6.3)) for _ in range(2)]))
    for f in range(n):
        for y, hw_, segs in rows:
            for u, ln, ph in segs:
                x0 = w / 2 + u * hw_ + 1.4 * math.sin(f * math.pi / 2 + ph) - ln / 2
                for k in range(ln + round(math.sin(f * math.pi / 2 + ph * 2))):
                    x = int(round(x0 + k))
                    if 0 <= x < w:
                        side = abs(x + .5 - w / 2) / hw_
                        c = '#fff4c8' if side < .4 else '#ffd27a'
                        out.p[y][f * w + x] = hx(c, 255 if y < 8 else 200)
    return out


# ------------------------------------------------------------------ the near banks and the River's run to us
DAM_FOOT = 28                            # where the water falls from the dam into the pool (rows under the far shore)
LAND_W, LAND_H = 160, 200                # the banks' tile (it repeats across), from the pond's near shore down


def half_width(y):
    """Half the River's width `y` rows under the far shore, below the dam: wider as it comes toward us, swelling a
    little here and there."""
    return 27 + (y - POND) * .55 + 2.0 * math.sin(y * .07 + 1)


def bend(y):
    """Where the River's middle is `y` rows under the far shore, from the screen's middle: a slow bend toward us."""
    t = max(0, y - DAM_FOOT)
    return 6 * math.sin(t * .03) * min(1, t / 30)


GRASS_DUSK = ('#6e6c58', '#5e624e', '#505846', '#454e42', '#3b443e', '#333b3a', '#2c3236')   # far to near
GRASS_TOPS = (0, 10, 24, 42, 64, 92, 128)


def land():
    """The banks either side of the River (the tile repeats across; the River is laid over its middle): the pond's
    near shore along its top, wet; the grass going from hazy and warm far off to dusk-dark near us, in tufts, the
    tips of the near ones catching the last light; a few flowers shut for the night, pebbles."""
    im = Img(LAND_W, LAND_H)
    for i, y0 in enumerate(GRASS_TOPS):
        y1 = GRASS_TOPS[i + 1] if i + 1 < len(GRASS_TOPS) else LAND_H
        for y in range(y0, y1):
            for x in range(LAND_W):
                im.p[y][x] = hx(GRASS_DUSK[i])
        if i:
            blend_rows(im, y0, GRASS_DUSK[i - 1])
    rnd = random.Random(6)
    # the shore: its edge wet and dark, a line of the pond's light lapping at it
    for x in range(LAND_W):
        w = 1 + (1 if math.sin(x * .37) + math.sin(x * .13 + 2) > .6 else 0)
        for y in range(0, w + 1):
            im.p[y][x] = hx('#3a3044' if y < w else '#4e5244')
        if (x // 3) % 3 != 1:
            im.p[0][x] = hx('#c88078')
    # tufts of grass: small far off, bigger near; their tips lit warm, their feet dark
    for _ in range(380):
        y = int(rnd.random() ** .8 * (LAND_H - 8)) + 5
        x = rnd.randrange(LAND_W)
        i = max(k for k, t in enumerate(GRASS_TOPS) if t <= y)
        base = GRASS_DUSK[i]
        size = 1 + int(y / 45)
        tip = blend(base, '#e0a878', .32 if y < 60 else .2)
        dark = blend(base, '#1a1a2a', .3)
        for dx in (-1, 0, 1):
            tall = size + (1 if dx == 0 else 0) + rnd.randint(0, 1)
            for j in range(tall):
                xx = x + dx * (1 + j // 3) if dx else x
                wrap_put(im, xx, y - j, tip if j == tall - 1 else blend(base, tip, .25))
        wrap_put(im, x, y + 1, dark)
        wrap_put(im, x - 1, y + 1, dark)
    for _ in range(16):                                                   # flowers, shut and dim
        x, y = rnd.randrange(LAND_W), rnd.randint(30, LAND_H - 10)
        c = rnd.choice(('#d8a0c0', '#e8d8a0', '#c0a0e0', '#f0c0b0'))
        wrap_put(im, x, y, blend(c, '#5a4a6a', .35))
        wrap_put(im, x, y + 1, '#34443a')
    for _ in range(12):                                                   # pebbles
        x, y = rnd.randrange(LAND_W), rnd.randint(20, LAND_H - 6)
        wrap_put(im, x, y, '#7a6c80')
        wrap_put(im, x + 1, y, '#5a4e64')
        wrap_put(im, x, y - 1, '#a88c98')
    return im


CH_TOP = POND                            # the River's picture: from the pond's near shore ...
CH_H = 190                               # ... this many rows down (past the foot of the tallest screen)
CH_W = 2 * int(max(half_width(CH_TOP + r) + abs(bend(CH_TOP + r)) for r in range(CH_H)) + 12)
WATER_NEAR = ('#7a4470', '#6c3e6c', '#5e386a', '#523466', '#463062', '#3c2c5c', '#342856', '#2e2450')
WATER_TOPS = (0, 6, 14, 26, 42, 62, 90, 124)
EARTH, EARTH_D, EARTH_DD = '#5a3e4c', '#43303e', '#30222e'
LIP, LIP_L = '#56604a', '#8a8462'


def water_colour(y, x=0):
    """The River's water `y` rows under the dam's foot: holding the sky, warm near the dam, the violet overhead
    toward us (dithered between)."""
    i = max(k for k, t in enumerate(WATER_TOPS) if t <= max(0, y))
    if i and y - WATER_TOPS[i] < 4 and BAYER[y % 4][x % 4] < (1 - (y - WATER_TOPS[i]) / 4) * 12:
        return WATER_NEAR[i - 1]
    return WATER_NEAR[i]


def banks_at(r):
    """The River's two edges (the water between them) and how wide its banks' earth faces show, row r of its picture."""
    y = CH_TOP + r
    hw_, c = half_width(y), CH_W / 2 + bend(y)
    wob = math.sin(y * .23) * .7 + math.sin(y * .071 + 1) * 1.0
    wob2 = math.sin(y * .19 + 2) * .7 + math.sin(y * .083 + 3) * 1.0
    return c - hw_ + wob, c + hw_ + wob2, 1.2 + r * .03


STONES = ((-20, 84, 'big'), (-30, 88, 'small'), (21, 124, 'big'), (-8, 160, 'mid'), (36, 174, 'mid'), (-46, 142, 'mid'),
          (12, 128, 'small'))      # in the run: x from the River's middle, y, which stone
ROCKS = {                                # stones standing out of the water, drawn by hand: their waterline is the last row
    'big': (
        "....LLL.L.....",
        "..LLhhhLhL....",
        ".LhhhmmmmhdD..",
        ".hhmmmmmmmddD.",
        "Lhmmmmmmmdddd.",
        "hmmmmmmmddddDD",
        "mmmmmmmdddddDD",
    ),
    'mid': (
        "...LLL....",
        ".LLhhhLd..",
        "Lhhmmmmdd.",
        "hmmmmmddDD",
        "mmmmmdddDD",
    ),
    'small': (
        ".LLL..",
        "Lhhmd.",
        "hmmddD",
    ),
}
ROCK_PAL = {'L': '#c4948e', 'h': '#7a6880', 'm': '#56486a', 'd': '#3e3450', 'D': '#2c2438'}


def boulder(im, x0, r, kind):
    """A stone standing in the run (ROCKS: its back out of the water, the glow on its top edge, its far side in the
    shade); the water white in a broken collar round its foot, a dark eddy under it, its wake opening out in a V
    toward us. (x0, r): the middle of its waterline."""
    rows = ROCKS[kind]
    w = len(rows[0])
    left, top = int(round(x0 - w / 2)), r - len(rows) + 1
    for y, row in enumerate(rows):
        for x, ch in enumerate(row):
            if ch != '.':
                im.put(left + x, top + y, ROCK_PAL[ch])
    out_l, out_r = left - 1, left + w
    for x in range(out_l, out_r + 1):                                    # the collar of white round its foot, broken
        if (x * 7 + r) % 5 != 2 and im.get(x, r + 1)[3]:
            im.put(x, r + 1, '#f4dcdc' if (x + r) % 3 else '#d4b0c4')
    im.put(out_l, r, '#f4dcdc')
    im.put(out_r, r, '#e8c8d0')
    for x in range(left + 1, left + w - 1):                              # the eddy behind it, dark
        if im.get(x, r + 2)[3] and (x + r) % 4:
            im.put(x, r + 2, '#241c34')
    for k, (gap, ln, c) in enumerate(((0, 2, '#d8b8cc'), (1, 3, '#b890b8'), (3, 3, '#9a78a0'))):   # its wake, in lines
        y = r + 2 + k * 2                                                # opening out toward us
        for side, x_ in ((-1, out_l), (1, out_r)):
            for j in range(ln):
                x = x_ + side * (gap + j)
                if im.get(x, y)[3]:
                    im.put(x, y, c)


def channel():
    """The River from the dam down toward us, between its banks (laid over the banks' tile, in the middle; see-
    through beyond its banks): the water holding the violet sky overhead, the dam's dark reflection under it broken
    by the foam, white trails from its falls, the glow of the sunset down its middle in bright ripples, darker along
    the banks where it holds them; stones standing in the run with the water white round them; along each bank its
    earth face under a ragged lip of grass, stones at the waterline, reeds."""
    im = Img(CH_W, CH_H)
    rnd = random.Random(31)
    rows = [banks_at(r) for r in range(CH_H)]
    cx = CH_W // 2
    lips = [(rnd.random(), rnd.random()) for _ in range(CH_H)]
    for r, (lx, rx, face) in enumerate(rows):
        y = CH_TOP + r
        dd = y - DAM_FOOT
        fl, fr = face * (.6 + .8 * lips[r][0]), face * (.6 + .8 * lips[r][1])
        for x in range(CH_W):
            xc = x + .5
            if lx - fl - 1.3 <= xc < lx - fl:
                im.p[r][x] = hx(LIP)                                     # the lip of the grass
            elif lx - fl <= xc < lx:
                k = (lx - xc) / fl
                im.p[r][x] = hx(EARTH if k > .55 else EARTH_D if k > .2 else EARTH_DD)   # the left bank's face
            elif rx < xc <= rx + fr:
                k = (xc - rx) / fr
                im.p[r][x] = hx(EARTH if k > .55 else EARTH_D if k > .2 else EARTH_DD)
            elif rx + fr < xc <= rx + fr + 1.3:
                im.p[r][x] = hx(LIP)
            elif lx <= xc <= rx:
                c = hx(water_colour(dd, x) if dd >= 0 else WATER_NEAR[0])
                if 0 <= dd < 12 and abs(xc - cx) < 34 - dd * .3:            # the dam held upside down under it, broken
                    if not (dd % 3 == 2 and (x // 3 + dd) % 2) and (dd < 8 or (x + dd) % 2):
                        c = blend(c, '#24162a', .5 - dd * .025)
                d = min(xc - lx, rx - xc)
                near = 2.5 + r * .06                                     # the banks held in it, dark, along them
                if d < near:
                    c = blend(c, '#1e1830', .42 if d < near * .55 else .25 if (x + r) % 2 else .42)
                im.p[r][x] = c
    for r, (lx, rx, face) in enumerate(rows):                            # the grass hanging over the lips, lit
        for side, edge_x in ((-1, lx - face * (.6 + .8 * lips[r][0]) - 1.3), (1, rx + face * (.6 + .8 * lips[r][1]) + 1.3)):
            xx = int(edge_x) + (0 if side < 0 else 0)
            if 0 <= xx < CH_W and r % 3:
                im.p[r][xx] = blend(LIP, LIP_L, .45)
            if rnd.random() < .18 and r > 6:                             # a tuft leaning out over the face
                for j in range(1 + r // 50):
                    im.put(xx - side * (j + 1), r + j, LIP if j else blend(LIP, LIP_L, .45))
    # the ripples: short lines across, longer and fewer near us; bright gold and rose down the middle, where the
    # glow is held, lilac elsewhere; dark troughs
    for _ in range(520):
        r = int(rnd.random() ** 1.25 * (CH_H - 6)) + DAM_FOOT - CH_TOP + 4
        if r >= CH_H - 1:
            continue
        lx, rx, _ = rows[r]
        mid, half = (lx + rx) / 2, (rx - lx) / 2
        x = rnd.uniform(lx + 3, rx - 4)
        dd = CH_TOP + r - DAM_FOOT
        g = math.exp(-((x - mid) / (half * .34)) ** 2) * max(0.0, 1 - dd / 170)
        ln = rnd.randint(2, 3 + r // 20)
        base = hx(water_colour(dd))
        kind = rnd.random()
        if g > .45 and kind < .8:
            c = blend(base, '#ffd8a8' if dd < 50 else '#f0b0a8', .62 * g + .1)
        elif kind < .55:
            c = blend(base, '#e8b8d8', .26)
        else:
            c = blend(base, '#140e22', .32)
        for k in range(ln):
            xx = int(x + k - ln / 2)
            if lx + 2 < xx < rx - 2:
                im.p[r][xx] = c
    # the falls' white trails, drifting down from the dam's foot and breaking up
    for sx, w in SPILLS:
        for dd in range(3, 30):
            r = DAM_FOOT + dd - CH_TOP
            spread = w + 1 + dd * .22
            for _ in range(3 if dd < 12 else 1):
                if rnd.random() < dd / 34:
                    continue
                x = int(round(cx + sx + rnd.uniform(-spread, spread)))
                ln = rnd.randint(1, 3)
                for k in range(ln):
                    if im.get(x + k, r)[3]:
                        im.put(x + k, r, '#f4dce0' if dd < 10 else '#c8a0c0')
    for sx, sy, kind in STONES:
        r = sy - CH_TOP
        boulder(im, rows[r][0] + (rows[r][1] - rows[r][0]) / 2 + sx, r, kind)
    # stones along the waterline of both banks, reeds at their lips
    for r in range(3, CH_H - 1):
        lx, rx, face = rows[r]
        for side, x_edge in ((-1, lx), (1, rx)):
            if rnd.random() < .16 and math.sin(r * .21 + side) + math.sin(r * .067 + 2 * side) > .7:
                w_ = 1.3 + r * .02 + rnd.random() * 1.4
                x0 = x_edge - side * rnd.uniform(-.3, 1.0)
                st = {(x, y) for x, y in ell(x0, r, w_, w_ * .6) if 0 <= y < CH_H}
                shade(im, st, '#6a5a72', '#9a8296', '#463a54')
                paint(im, {(x, y) for x, y in st if (x, y - 1) not in st}, '#c09a98')
                paint(im, {(x, y) for x, y in st if (x, y + 1) not in st}, '#30283c')
                if r > 20:
                    for x in range(int(x0 - w_), int(x0 + w_ + 1)):          # the water lapping at it
                        if im.get(x, r + 1)[3] and (x + r) % 3:
                            im.put(x, r + 1, '#b890b0')
            if rnd.random() < .07 and r > 14:
                x0 = x_edge + side * (face + 1.0)
                tall = 3 + int(r / 24) + rnd.randint(0, 2)
                for lean in (-1, 0, 1):
                    h_ = tall - abs(lean) - (1 if lean == side else 0)
                    for j in range(h_):
                        im.put(int(round(x0 + lean * (j / 2.5))), r - j, '#8a8a60' if j == h_ - 1 else '#4a5a44')
    return im


def flow():
    """Four frames of the run's ripples moving down toward us (laid over the River's picture): short lines of the
    sky's light, longer near us, each a little further down every frame (they repeat, so it never stops)."""
    n, period = 4, 12
    out = Img(CH_W * n, CH_H)
    rnd = random.Random(52)
    marks = [(rnd.uniform(-.88, .88), rnd.uniform(0, period), rnd.random()) for _ in range(64)]
    for f in range(n):
        for u, v0, lot in marks:
            for lane in range(0, 20):
                if (lane + int(lot * 7)) % 3:
                    continue
                v = v0 + lane * period + f * period / n
                r = int(DAM_FOOT - CH_TOP + 6 + v * (1 + v / 110))
                if not 0 <= r < CH_H:
                    continue
                lx, rx, _ = banks_at(r)
                x0 = (lx + rx) / 2 + u * ((rx - lx) / 2 - 4)
                y = CH_TOP + r
                ln = 2 + int(r / 34) + (1 if lot > .6 else 0)
                c = blend(water_colour(y - DAM_FOOT), '#ffe0c8', .45 if r < 50 else .32)
                for k in range(ln):
                    out.put(f * CH_W + int(x0 + k - ln / 2), r, c)
    return out


# ------------------------------------------------------------------ the dam
DAM_W, DAM_H = 88, 40                    # the beavers' dam across the River and their lodge behind it
DAM_TOP = -8                             # its first row (the lodge's top), from the far shore
DAM_CREST = 13                           # the crest's row, where the pond spills over (the water's level)
DAM_HALF = 39                            # how far the crest runs either way from the middle (into the banks)
MUD, MUD_L, MUD_D, MUD_DD = '#5e4630', '#76583c', '#3e2c1c', '#2a1e14'
STICKS = (('#8a6440', '#b08458'), ('#7a5634', '#9c7448'), ('#6a4a2c', '#8a6640'), ('#c8a878', '#e8cca0'))   # body, lit top; the last peeled
LODGE_X = -22                            # the lodge's middle, from the screen's middle
SPILLS = ((-6, 1), (8, 2), (21, 1))      # where the pond spills over the crest (x from the middle, half its width)


def dam_face_foot(x):
    """The row where the dam's face meets the pool (or the bank, at its ends) at x from the middle."""
    u = abs(x)
    return DAM_FOOT if u <= 33 else DAM_FOOT - (u - 33) * 1.7


def crest(x):
    """The crest's top row at x from the middle (its ends going down into the banks)."""
    u = abs(x)
    return DAM_CREST + round(.5 * math.sin(x * .7) + .4 * math.sin(x * 1.9 + 1) + max(0, u - 33) * .75)


def dam():
    """The dam from downstream: a long mound of sticks and mud across the River, a tangle of them laid mostly along it,
    some askew, two logs, the peeled ones pale; its face in the shade (the glow is behind it), mud dark between;
    its crest a band of sticks along the top, lit warm, their ends poking up against the pond; behind it the lodge,
    a low dome of sticks standing in the pond, its top catching the glow."""
    im = Img(DAM_W, DAM_H)
    cx = DAM_W // 2
    oy = -DAM_TOP                                                        # row of the far shore
    rnd = random.Random(73)
    # the lodge, behind the dam, standing up out of the pond: a low dome of sticks heaped every way, mud between,
    # their ends sticking out of its top
    lx = cx + LODGE_X
    foot_y = oy + DAM_CREST + 1
    lodge = {(x, y) for x, y in ell(lx, foot_y, 14.5, 10.5) if y < foot_y}
    shade(im, lodge, MUD_D, MUD, MUD_DD, hd=1, ld=2)
    pts = sorted(lodge)
    for _ in range(46):
        x, y = pts[int(rnd.random() * len(pts))]
        a = math.atan2(y - foot_y, (x - lx) * .9) + math.pi / 2 + rnd.uniform(-.7, .7)   # (lying along its curve)
        body, top = STICKS[3] if rnd.random() < .08 else rnd.choice(STICKS[:3])
        line = []
        for k in range(rnd.randint(4, 8)):
            q = (int(round(x + math.cos(a) * k)), int(round(y + math.sin(a) * k)))
            if q in lodge and q not in line:
                line.append(q)
        for qx, qy in line:
            if (qx, qy + 1) not in line and (qx, qy + 1) in lodge:
                im.put(qx, qy + 1, MUD_DD)
        for j, q in enumerate(line):
            im.put(*q, top if j == len(line) - 1 else body)
    for x, y in lodge:                                                   # sticks poking out of its top, every way
        if (x, y - 1) not in lodge and (x * 7) % 3 == 0:
            n = 1 + (x * 5) % 3
            lean = (-1, 0, 1)[(x * 11) % 3] if abs(x - lx) < 6 else (1 if x > lx else -1)
            for k in range(1, n + 1):
                im.put(x + (lean * k) // 2, y - k, STICKS[(x + k) % 3][1])
    for x, y in lodge:                                                   # its top in the glow
        if (x, y - 1) not in lodge and im.get(x, y)[:3] != col(D)[:3]:
            im.put(x, y, blend(im.get(x, y), '#d0946a', .5))
    # the dam's face: from the crest down to the pool, its ends into the banks
    face = set()
    for x in range(-DAM_HALF - 2, DAM_HALF + 3):
        for y in range(int(crest(x)), int(dam_face_foot(x)) + 1):
            face.add((x + cx, y + oy))
    paint(im, face, MUD_DD)
    # the sticks: a tangle of them laid mostly along it, some askew, some steep, mud packed between; each a line
    # of wood with its cut end pale and a shadow under it; a few peeled pale by the beavers
    for x, y in face:                                                    # the mud: a little lighter in lumps
        if (x * 13 + y * 7) % 17 < 3:
            im.put(x, y, MUD)
    area = sorted(face)
    for i in range(78):
        x, y = area[int(rnd.random() * len(area))]
        r_ = rnd.random()
        a = rnd.uniform(-.3, .3) if r_ < .7 else rnd.uniform(-1.1, 1.1)
        if rnd.random() < .5:
            a += math.pi
        body, top = STICKS[3] if rnd.random() < .1 else rnd.choice(STICKS[:3])
        line = []
        for k in range(rnd.randint(5, 12)):
            q = (int(round(x + math.cos(a) * k)), int(round(y + math.sin(a) * k)))
            if q in face and q not in line:
                line.append(q)
        for qx, qy in line:
            if (qx, qy + 1) not in line and (qx, qy + 1) in face:
                im.put(qx, qy + 1, MUD_DD)
        for j, q in enumerate(line):
            im.put(*q, top if j == 0 else body if j % 4 else blend(body, top, .5))
    for y0, xa, xb in ((DAM_CREST + 7, -26, -9), (DAM_CREST + 10, 6, 24)):   # two logs laid along it
        y0 += oy
        xa += cx
        xb += cx
        paint(im, rect(xa, y0, xb, y0 + 1), WOOD)
        paint(im, rect(xa, y0, xb, y0), WOOD_L)
        paint(im, rect(xa, y0 + 2, xb, y0 + 2), MUD_DD)
        for x in range(xa + 3, xb, 6):
            im.put(x, y0 + 1, WOOD_D)
        paint(im, rect(xb + 1, y0, xb + 1, y0 + 1), '#e0c090')            # its cut end, the rings
        im.put(xb + 1, y0 + 1, STICKS[3][0])
    # the foot: mud and stones at the water
    for x, y in face:
        if (x, y + 1) not in face:
            im.put(x, y, MUD_D)
            if (x * 5) % 7 == 0:
                im.put(x, y - 1, '#6a5a64')
    # the crest: a band of sticks laid along its top, lit by the glow; their ends poking up every way
    for x, y in face:
        if (x, y - 1) not in face:
            im.put(x, y, '#d0946a' if (x * 5) % 7 else '#a8704a')
            if (x, y + 1) in face:
                im.put(x, y + 1, '#8a5a3a' if (x * 3) % 5 else MUD_DD)
            if (x, y + 2) in face and (x // 4) % 3 == 0:
                im.put(x, y + 2, '#7a5634')
    for x in range(-DAM_HALF + 1, DAM_HALF):
        if any(abs(x - sx) <= w + 1 for sx, w in SPILLS) or (x * 5) % 3:
            continue
        y = crest(x) + oy
        lean = (-1, 1, 0, 1, -1, 0, 1, 0, -1)[(x * 7) % 9]
        n = 1 + (x * 11) % 3
        for k in range(1, n + 1):
            im.put(x + cx + (lean * k) // 2, y - k, '#e8b888' if k == n else '#b07a50')
    for sx, w in SPILLS:                                                 # where the pond spills over: low notches
        for dx in range(-w, w + 1):
            im.put(sx + cx + dx, crest(sx + dx) + oy, MUD_DD)
    out = lit(outline(im), .42, .0, keep=('#d0946a', '#e8b888'))
    rnd = random.Random(12)
    for side in (-1, 1):                                                 # reeds standing at its ends, in the banks
        for k in range(4):
            x0 = cx + side * (31 + k * 2)
            foot_ = int(dam_face_foot(side * (31 + k * 2))) + oy + 1
            tall = (7, 10, 6, 8)[k]
            lean = side * (k % 2)
            for j in range(tall):
                out.put(x0 + (lean * j) // 4, foot_ - j, '#8a8a60' if j == tall - 1 else '#4e5a44' if j % 3 else '#5e6a4e')
    for x in range(lx - 16, lx + 17):                                    # the pond lapping round the lodge's foot
        if not out.get(x, foot_y)[3] and (x // 2) % 3:
            out.put(x, foot_y, '#d88c88')
    return out


SP_W, SP_H = DAM_W, 24                   # the falls over the dam and the white water at its foot: four frames
SP_TOP = DAM_CREST - 2                   # its first row, from the far shore
FALL = ('#fff6f0', '#f0ccd4', '#c89cbc', '#9a74a0')   # falling water at dusk: white, pink-white, lilac, its shade


def spills():
    """Four frames: the pond pouring over the crest's notches, glassy over the lip, then falling in streaks down the
    dam's face (the streaks running down), and the white water where it lands in the pool, churning; drops
    trickling through the sticks between; the line of foam along the dam's foot."""
    n = 4
    out = Img(SP_W * n, SP_H)
    cx = SP_W // 2
    rnd = random.Random(9)
    seeps = [(rnd.randint(-26, 26), rnd.randint(5, 12)) for _ in range(7)]
    foot = DAM_FOOT - SP_TOP
    for f in range(n):
        im = Img(SP_W, SP_H)
        for x0, w in SPILLS:
            top = crest(x0) - SP_TOP
            for dx in range(-w - 1, w + 2):                              # the lip: glassy, bulging over
                if abs(dx) <= w:
                    im.put(x0 + cx + dx, top - 1, '#f0c4b8')
                im.put(x0 + cx + dx, top, FALL[1] if abs(dx) <= w else FALL[3])
            for y in range(top + 1, foot + 1):
                for dx in range(-w, w + 1):
                    s = (y - f + (5, 2, 7, 3, 6)[(dx + x0) % 5]) % 4     # streaks running down, each column its own
                    edge_ = abs(dx) == w and w
                    if y < top + 3:
                        c = FALL[1] if not edge_ else FALL[2]            # (smooth just under the lip)
                    else:
                        c = FALL[(0, 0, 1, 2)[s]] if not edge_ else FALL[(2, 3, 3, 2)[s]]
                    im.put(x0 + cx + dx, y, c)
                if (y + f) % 3 == 0:                                     # spray off its sides
                    im.put(x0 + cx + (w + 1) * (1 if (y + f) % 2 else -1), y, FALL[2])
            # its foot: the water churning white, spreading out over the pool
            for k in range(14 + 4 * w):
                a = rnd.uniform(0, math.pi)
                d = rnd.uniform(0, w + 4.5)
                x = int(round(x0 + cx + math.cos(a) * d))
                y = foot + int(round(math.sin(a) * 2.2))
                im.put(x, y, FALL[0] if d < w + 2 else FALL[2])
            for dx in range(-w - 2, w + 3):
                if (dx + f) % 4:
                    im.put(x0 + cx + dx, foot, FALL[0])
            for k in (1, 2):                                             # drops thrown up
                im.put(x0 + cx + (w + 2 + k) * (1 if (f + k) % 2 else -1), foot - 1 - (f + k) % 3, FALL[1])
        for x0, y0 in seeps:                                             # trickles through the sticks
            y = y0 + (f + x0) % 4
            if y + 1 < foot:
                im.put(x0 + cx, y, FALL[2])
                im.put(x0 + cx, y + 1, FALL[3])
        for x in range(-28, 29):                                         # the foam along the dam's foot
            if (x + f * 3) % 5 < 2 or (x * 7 + f) % 9 == 0:
                im.put(x + cx, foot + 1, '#f0d0d4')
            if (x + f * 2) % 7 == 0:
                im.put(x + cx, foot + 2, '#c8a0bc')
        out.paste(im, f * SP_W, 0)
    return out


# ------------------------------------------------------------------ the otters
OT_SKIN = 'brown'                        # the River's own otters (river_props.py): the common brown one ...
OT_SKIN2 = 'sandy'                       # ... and a sandy one
WAKE, WAKE_D = '#f4dcdc', '#b890b0'      # broken water at dusk, and its shade


def wake_dusk(im):
    """The River's white wake (river_props WAKE) in the dusk's pinks."""
    out = im.copy()
    for y in range(im.h):
        for x in range(im.w):
            c = im.p[y][x]
            if c[3] and c[:3] == col(rp.WAKE)[:3]:
                out.p[y][x] = hx(WAKE)
            elif c[3] and c[:3] == col(rp.WAKE_D)[:3]:
                out.p[y][x] = hx(WAKE_D)
    return out


def otter_swim():
    """An otter swimming at the surface, facing right (river_props.otter_swim, four frames of 16 x 14: its head and
    back out of the water, its wake), in the dusk."""
    return lit(wake_dusk(rp.otter_swim(OT_SKIN)), .4, .42, keep=(WAKE, WAKE_D))


FL_W, FL_H, FL_SEA = 22, 12, 9           # an otter floating on its back: a frame, the water's row in it
_FLOAT = (
    "................DLL...",
    "...............LBBBL..",
    "..PP..........LBBBEBN.",
    "..PDP....PP...BBBBCCC.",
    "...DCCCCCPPCCCBBBCc...",
    "..BCCCCCCCCCCBBBB.....",
    "LLBBBBBBBBBBBBBB......",
    ".LBBBBBBBBBBBBB.......",
)


def otter_float(skin=OT_SKIN2):
    """Four frames, 22 x 12: an otter floating on its back, belly up, its head raised looking along it, its paws on
    its chest, its hind feet and tail up out of the water; bobbing, a foot wiggling, rings round it."""
    p = rp._pal(skin)
    frames = []
    for f in range(4):
        im = Img(FL_W, FL_H)
        bob = (0, 0, 1, 1)[f]
        for y, row in enumerate(_FLOAT):
            for x, ch in enumerate(row):
                if ch == '.':
                    continue
                if f == 2 and ch in 'PD' and x <= 4 and y <= 3:          # a hind foot wiggling
                    im.put(x + (1 if y < 2 else 0), y + 2 + bob - (1 if y < 2 else 0), p[ch])
                    continue
                im.put(x, y + 2 + bob, p[ch])
        for x in range(FL_W):
            for y in range(FL_SEA, FL_H):
                im.clear(x, y)
        out = outline(im, rp._fur(skin)[6])
        for x in range(FL_W):
            for y in range(FL_SEA, FL_H):
                out.clear(x, y)
        out = lit(out, .4, .42)
        for x in range(1, FL_W - 3):                                     # the water lapping along it, rings going out
            if (x + f) % 4:
                out.put(x, FL_SEA, WAKE)
        for k in range(3):
            out.put((0, 19, 2, 17)[(f + k) % 4], FL_SEA + 1, WAKE_D)
        out.put((f * 5) % FL_W, FL_SEA + 2, WAKE_D)
        frames.append(out)
    return strip(frames)


CT_W, CT_H, CT_SEA = 22, 17, 14          # the catch (step 2): a frame, the water's row in it
TROUT = ('#6a7a5a', '#b8c0a0', '#eee8d8', '#e08a8a', '#4a5a40')   # a brown trout: back, side, belly, its rosy band, fins


def catch_fish(im, cx, cy, flap):
    """A trout held across: its head to the left, its tail to the right flapping (`flap` -1, 0, 1)."""
    back, side_, belly, band, fin = TROUT
    body = ell(cx, cy, 6.2, 1.9)
    for x, y in body:
        v = y + .5 - cy
        im.put(x, y, back if v < -.7 else belly if v > .8 else side_)
    for x in range(int(cx - 4), int(cx + 5)):
        im.put(x, int(cy), band)
    for x, y in ((cx - 2, cy - 2), (cx + 1, cy - 2), (cx + 3, cy - 1.5)):     # spots on its back
        im.put(int(x), int(y), '#3a4430')
    tx = int(cx + 6)                                                     # the tail
    for k in range(3):
        im.put(tx + k, int(cy) - 1 - k + (flap if k else 0), fin)
        im.put(tx + k, int(cy) + 1 + k - (-flap if k else 0), fin)
    im.put(tx, int(cy), fin)
    im.put(int(cx - 5), int(cy) - 1, '#1a1020')                           # its eye


def otter_head(im, cx, top, skin, mouth_fish=None, blink=False):
    """An otter's head and shoulders out of the water, looking at us (river_props.otter_face, smaller): a broad flat
    head, small ears low on its sides, a pale muzzle, a big dark nose; `mouth_fish`: the trout's tail's flap, held
    across in its jaws."""
    base, light, dark, cream, nose, eye, line = rp._fur(skin)
    hy = top + 4.5
    shoulders = ell(cx, top + 12.5, 6.8, 4.2)
    shade(im, shoulders, base, light, dark)
    paint(im, ell(cx, top + 12, 3, 3) & shoulders, cream)
    ears = ell(cx - 5.2, hy - 1.6, 1.3, 1.3) | ell(cx + 5.2, hy - 1.6, 1.3, 1.3)
    head = ell(cx, hy, 5.6, 4.2)
    shade(im, head | ears, base, light, dark)
    paint(im, {(int(cx - 5.2), int(hy - 1.6)), (int(cx + 5.2), int(hy - 1.6))}, dark)
    pads = ell(cx - 1.4, hy + 2, 2.0, 1.4) | ell(cx + 1.4, hy + 2, 2.0, 1.4)
    paint(im, pads, cream)
    paint(im, rect(int(cx) - 1, int(hy), int(cx), int(hy)), nose)        # the nose
    im.put(int(cx) - 1, int(hy), blend(nose, '#ffffff', .35))
    for ex in (int(cx - 3), int(cx + 2)):                                 # the eyes (shut: a line), a glint
        if blink:
            im.put(ex, int(hy - 1), dark)
            im.put(ex + 1, int(hy - 1), dark)
        else:
            im.put(ex, int(hy - 1), eye)
            im.put(ex + 1, int(hy - 1), eye)
            im.put(ex, int(hy - 2), '#ffffff')
    paint(im, rect(int(cx - 2), top, int(cx + 1), top), light)            # the light on its brow
    if mouth_fish is not None:
        catch_fish(im, cx, hy + 3.5, mouth_fish)


def catch():
    """Step 2, frames of 22 x 17: the floating otter rolls under (a splash, the rings), then comes up through the
    water holding a trout across its jaws, drops flying; then holds it up, bobbing, the trout's tail flapping.
    Frames 0-3 play once, 4-5 over and over."""
    skin = OT_SKIN2
    frames = []
    fl = frames_of(otter_float(skin), FL_W)
    for f in range(6):
        im = Img(CT_W, CT_H)
        sea = CT_SEA
        if f == 0:                                                       # rolling under: its back and tail, a splash
            hump = Img(CT_W, CT_H)
            p = rp._pal(skin)
            for x, y in ell(11, sea + 1, 6, 3):
                if y < sea:
                    hump.put(x, y, p['B'] if y < sea - 1 else p['D'])
            for x, y in ((4, sea - 1), (3, sea - 2), (2, sea - 3), (3, sea - 1)):
                hump.put(x, y, p['B'])
            for x in range(CT_W):
                for y in range(sea, CT_H):
                    hump.clear(x, y)
            im.paste(lit(outline(hump, rp._fur(skin)[6]), .4, .42))
            for x in range(CT_W):
                for y in range(sea, CT_H):
                    im.clear(x, y)
            for x, y in ((2, sea - 4), (17, sea - 3), (19, sea - 1), (1, sea - 1), (15, sea - 5)):
                im.put(x, y, WAKE)
            for x in range(3, 20):
                if x % 3:
                    im.put(x, sea, WAKE)
        elif f in (1, 2):                                                # under: rings on the water, bubbles
            r = (4, 7)[f - 1]
            for x in range(11 - r, 12 + r):
                if abs(x - 11) >= r - 2:
                    im.put(x, sea + (0 if f == 1 else 1), WAKE if f == 1 else WAKE_D)
            for x, y in ((10, sea - 1), (12, sea - 2)) if f == 1 else ((11, sea - 1),):
                im.put(x, y, WAKE)
        else:
            up = (0, 1, 0)[f - 3]
            head = Img(CT_W, CT_H)
            otter_head(head, 11, 1 + up + (2 if f == 3 else 0), skin, mouth_fish=(1, -1, 1)[f - 3])
            for x in range(CT_W):
                for y in range(sea, CT_H):
                    head.clear(x, y)
            head = lit(outline(head, rp._fur(skin)[6]), .36, .4)
            for x in range(CT_W):
                for y in range(sea, CT_H):
                    head.clear(x, y)
            im.paste(head)
            for x in range(3, 20):                                       # the water round it
                if (x + f) % 4:
                    im.put(x, sea, WAKE)
            im.put(2, sea + 1, WAKE_D)
            im.put(20, sea + 1, WAKE_D)
            if f == 3:                                                   # drops flying as it breaks through
                for x, y in ((1, 6), (20, 5), (3, 2), (18, 1), (0, 10), (21, 9)):
                    im.put(x, y, WAKE)
        frames.append(im)
    return strip(frames)


# ------------------------------------------------------------------ the salmon's leap (step 3)
SA_W, SA_H = 40, 44                      # a frame of the leap: over the dam, from the pool's foam into the pond
SA_X0, SA_Y0 = -4, -12                   # its top left, in the scene (x from the middle, y from the far shore)
SALMON = ('#5a6a80', '#c8a8a8', '#f4e4dc', '#e08a8a', '#8a6a7a')     # back, side, belly, its rosy band, fins
SA_PATH = (None, None, (12, 34, -1.35), (13, 22, -1.2), (14.5, 11.5, -.8), (17, 6.5, -.1), (19.5, 8, .6),
           (21, 13.5, 1.15), None, None, None)
SA_LAND = (22, 6)                        # where it goes back in, on the pond behind the crest (in the frame: x; in the scene: y)


def salmon_at(im, cx, cy, ang, cut=None):
    """A salmon from the side, its middle at (cx, cy), turned `ang` from facing right (down is positive): a long body,
    blue-grey back spotted dark, pink-silver sides with its rosy band, a pale belly, a forked tail; outlined.
    `cut`: nothing of it from that row down (the water it is still in)."""
    back, side_, belly, band, fin = SALMON
    a, b = 7.2, 2.5
    ca, sa = math.cos(ang), math.sin(ang)
    fish = Img(im.w, im.h)
    for y in range(int(cy - a - 5), int(cy + a + 6)):
        for x in range(int(cx - a - 5), int(cx + a + 6)):
            dx, dy = x + .5 - cx, y + .5 - cy
            u, v = dx * ca + dy * sa, -dx * sa + dy * ca                 # along it, across it (v < 0: its back)
            if (u / a) ** 2 + (v / (b * (1 - .25 * (u < 0) * (-u / a)))) ** 2 <= 1:
                c = back if v < -b * .35 else belly if v > b * .5 else band if abs(v + .2) < .5 and -a * .6 < u < a * .5 else side_
                fish.put(x, y, c)
            elif -a - 3.2 <= u <= -a + .6 and abs(v) <= (-a + .6 - u) * .8 + .2 and not (u < -a - 1.8 and abs(v) < .9):
                fish.put(x, y, fin)
            elif -1.5 <= u <= 1.5 and -b - 1.6 <= v < -b + .4:              # its back fin
                fish.put(x, y, fin)
    for k, (su, sv) in enumerate(((-2.5, -1.2), (.5, -1.5), (3, -1.1), (-4.5, -.8))):   # spots on its back
        fish.put(int(cx + su * ca - sv * sa), int(cy + su * sa + sv * ca), '#2e3442')
    ex, ey = cx + ca * a * .66 - sa * -.5, cy + sa * a * .66 + ca * -.5
    fish.put(int(ex), int(ey), '#1a1020')
    if cut is not None:
        for y in range(cut, im.h):
            for x in range(im.w):
                fish.clear(x, y)
    fish = lit(outline(fish), .3, .45)
    if cut is not None:
        for y in range(cut, im.h):
            for x in range(im.w):
                fish.clear(x, y)
    im.paste(fish)


def salmon():
    """Step 3, eleven frames of 40 x 44: the salmon bursts out of the white water at the dam's foot, up over the
    crest in an arc and into the pond behind it head first; the splash there, the rings; then nothing for a while
    (the page holds the first frame)."""
    pool = DAM_FOOT - SA_Y0                                              # the pool's row in the frame
    pond = SA_LAND[1] - SA_Y0                                            # the pond's row where it goes back in
    lx = SA_LAND[0]
    out = Img(SA_W * len(SA_PATH), SA_H)
    for f, at in enumerate(SA_PATH):
        im = Img(SA_W, SA_H)
        if at:
            x, y, ang = at
            salmon_at(im, x, y, ang, cut=pool + 1 if f <= 3 else None)
        if f == 1:                                                       # the water breaking white
            for x, y in ((10, pool), (11, pool - 1), (13, pool - 2), (14, pool), (9, pool - 1), (12, pool - 3), (15, pool - 1)):
                im.put(x, y, WAKE)
        elif f == 2:
            for x, y in ((7, pool - 2), (18, pool - 3), (8, pool - 5), (17, pool - 6), (6, pool), (19, pool)):
                im.put(x, y, WAKE)
        elif f == 3:
            for x, y in ((5, pool - 4), (20, pool - 6), (6, pool - 8)):
                im.put(x, y, WAKE_D)
        elif f == 7:                                                     # in, head first: the pond breaking
            for x in range(lx - 4, lx + 4):
                if x % 2:
                    im.put(x, pond, WAKE)
        elif f == 8:                                                     # the splash on the pond
            for dx, dy in ((-1, 0), (0, 0), (1, 0), (-2, -1), (2, -1), (0, -2), (-3, -3), (3, -3), (0, -4), (-4, 0), (4, 0)):
                im.put(lx + dx, pond + dy, WAKE)
        elif f == 9:                                                     # rings going out
            for dx in (-5, -4, 4, 5):
                im.put(lx + dx, pond, WAKE)
            for dx in (-3, 3):
                im.put(lx + dx, pond + 1, WAKE_D)
            im.put(lx, pond - 1, WAKE)
        elif f == 10:
            for dx in (-7, -6, 6, 7):
                im.put(lx + dx, pond, WAKE_D)
        out.paste(im, f * SA_W, 0)
    return out


# ------------------------------------------------------------------ the trees on the banks
TREE_DUSK = hx('#6e5890')               # what the trees are multiplied by: darker than the open (they stand against the glow)


TREE_GREY = (1.1, .8, 1.2)               # the grey the trees' greens go toward in the failing light (a plum grey)


def at_dusk_tree(im, k=.85, grey=.38):
    """A tree of the game's in the dusk: its greens dulled toward a plum grey (the colour going out of things), darker
    than what stands in the open, the crowns' tops lit warm."""
    keep = {LINE}
    dull = Img(im.w, im.h)
    for y in range(im.h):
        for x in range(im.w):
            c = im.p[y][x]
            if c[3] and c[:3] not in keep:
                g = c[0] * .3 + c[1] * .59 + c[2] * .11
                c = tuple(round(c[i] + (min(255, g * TREE_GREY[i]) - c[i]) * grey) for i in range(3)) + (c[3],)
            dull.p[y][x] = c
    out = afterglow(dull, .5)
    for y in range(out.h):
        for x in range(out.w):
            c = out.p[y][x]
            if c[3] and c[:3] not in keep:
                m = tuple(round(c[i] * TREE_DUSK[i] / 255) for i in range(3))
                out.p[y][x] = tuple(round(c[i] + (m[i] - c[i]) * k) for i in range(3)) + (c[3],)
    return out


def willow():
    """The willow on the right bank (bigtrees.willow, the Forest's stream willow), its curtain hanging toward the
    water."""
    return at_dusk_tree(bigtrees.big_tree('willow', 2), .8)


TL_W, TL_H = 150, 76                     # the trees on the left bank, behind the hut: a picture, its foot row at TL_H - 1
TR_W, TR_H = 150, 76                     # and those on the right, past the willow


def grove(spec, w, h):
    """Trees of the game's stood in a row (`spec`: (picture, x of its foot's middle, how far its foot is over the
    picture's foot)), back to front."""
    im = Img(w, h)
    for pic, x, up in spec:
        im.paste(pic, x - pic.w // 2, h - up - pic.h)
    return im


def trees_left():
    """Behind the hut and off to the left: an oak, a birch, firs, round trees (bigtrees.py, river.py), in the dusk;
    its right end (nearest the River) at the picture's right."""
    oak = bigtrees.big_tree('oak', 3)
    birch = bigtrees.big_tree('birch', 2)
    spec = [(river.tree(6, False), 136, 10), (river.tree(2, False), 118, 6), (river.tree(8, False), 100, 9), (oak, 72, 4),
            (birch, 30, 2), (river.tree(7, False), 10, 6), (river.tree(1, False), 52, 0)]
    return at_dusk_tree(grove(spec, TL_W, TL_H))


def trees_right():
    """Past the willow on the right bank: firs and round trees, an oak, in the dusk; its left end at the picture's left."""
    oak = bigtrees.big_tree('oak', 5)
    spec = [(river.tree(9, False), 14, 9), (river.tree(3, False), 34, 4), (river.tree(5, False), 58, 8), (oak, 90, 2),
            (river.tree(6, False), 130, 6), (river.tree(0, False), 116, 0)]
    return at_dusk_tree(grove(spec, TR_W, TR_H))


# ------------------------------------------------------------------ the near bank: reeds and stones
FG_W, FG_H = 96, 46                      # a corner of the near bank (the left one; the right one is another)
REED, REED_L, REED_D = '#3e5040', '#7a7a56', '#2a3632'
CATTAIL, CATTAIL_L, CATTAIL_D = '#5a3a30', '#8a5a40', '#3a2420'


def leaf(cx, base, tall, lean, curl, wide):
    """A reed's leaf as pixels: from its foot up, leaning, bending over more toward its tip, narrowing to a point."""
    x, y = cx, float(base)
    left, right = [], []
    n = max(4, tall * 2)
    for i in range(n + 1):
        t = i / n
        ang = lean + curl * t * t
        w = wide * (1 - t) ** .75 + .35
        nx, ny = math.cos(ang), math.sin(ang)
        left.append((x - nx * w, y - ny * w))
        right.append((x + nx * w, y + ny * w))
        x += math.sin(ang) * tall / n
        y -= math.cos(ang) * tall / n
    return poly(left + right[::-1])


def corner(seed, flip_=False):
    """A corner of the near bank, at the foot of the screen: a mound of dark earth with stones, reeds in clumps on it
    and cattails standing up, lit along their edges facing the glow (up the River); outlined."""
    im = Img(FG_W, FG_H)
    rnd = random.Random(seed)
    floor = FG_H - 1
    # the bank: a mound rising from the picture's left edge, low by its right (toward the River)
    mound = set()
    for x in range(FG_W):
        t = x / FG_W
        top = floor - 13 + t * 9 + math.sin(x * .3) * 1.2
        mound |= {(x, y) for y in range(int(top), FG_H)}
    shade(im, mound, '#2e2836', '#4a3e4a', '#221c2a')
    for x, y in mound:
        if (x, y - 1) not in mound:
            im.put(x, y, '#5a5048')
            im.put(x, y + 1, '#3a3a3a')
    # stones on it
    for sx, sw in ((60, 6.5), (74, 4.5), (40, 3.5), (84, 3)):
        sy = min(y for x, y in mound if x == sx) + 2
        st = {(x, y) for x, y in ell(sx, sy, sw, sw * .7) if y <= sy + 2}
        shade(im, st, '#5a4c62', '#8a7488', '#3a3048', hd=1, ld=2)
        paint(im, {(x, y) for x, y in st if (x, y - 1) not in st}, '#b8908e')
    # reeds in clumps, cattails
    for cx_, n, size in ((10, 9, 1.0), (28, 7, .8), (50, 6, .6), (88, 5, .55)):
        base = min(y for x, y in mound if x == min(FG_W - 1, cx_)) + 2
        for i in range(n):
            side = (i / (n - 1)) * 2 - 1
            tall = int((14 + rnd.random() * 18) * size * (1 - .3 * abs(side))) + 4
            pts = leaf(cx_ + side * 3 + rnd.uniform(-1, 1), base, tall, side * .35 + rnd.uniform(-.1, .1),
                       side * rnd.uniform(.2, .8), rnd.choice((.9, 1.1, 1.3)))
            for x, y in pts:
                if 0 <= x < FG_W and 0 <= y < FG_H:
                    c = REED
                    if (x - 1, y) not in pts or (x, y - 1) not in pts:
                        c = REED_L
                    elif (x + 1, y) not in pts:
                        c = REED_D
                    im.put(x, y, c)
        if size >= .8:
            for k in range(2):
                x0, tall = cx_ + (k * 5 - 2), int(30 * size) + k * 5 - 4
                head0 = tall - 12
                for j in range(min(tall, base)):
                    x = x0 + (j // 9) * (1 if k else -1)
                    y = base - j
                    if head0 <= j < head0 + 7:
                        for d, cc in ((-1, CATTAIL_L), (0, CATTAIL), (1, CATTAIL_D)):
                            if not ((j == head0 or j == head0 + 6) and d):
                                im.put(x + d, y, cc)
                    else:
                        im.put(x, y, REED_D if j < head0 else '#6a5a48')
    out = outline(im, '#120c1a')
    return flip(out) if flip_ else out


# ------------------------------------------------------------------ bats
BT_W, BT_H, BT_N = 120, 40, 12           # the bats' picture: frames of their flight over the pond, side by side
BATS = ((22, 14, 9, 5, 0.0, 1.0), (70, 22, 14, 7, 2.1, -1.0), (98, 10, 8, 6, 4.0, 1.0))   # middle, size of its loop, phase, way


def bats():
    """A few bats out at dusk, flitting in loops over the pond: twelve frames, their wings up and down."""
    out = Img(BT_W * BT_N, BT_H)
    up = ((-3, -1), (-2, 0), (-1, 0), (0, 0), (1, 0), (2, 0), (3, -1), (-2, -1), (2, -1))
    down = ((-3, 1), (-2, 0), (-1, 0), (0, 0), (1, 0), (2, 0), (3, 1), (-2, 1), (2, 1))
    for f in range(BT_N):
        for i, (mx, my, rx, ry, ph, way) in enumerate(BATS):
            t = f / BT_N * 2 * math.pi * way + ph
            x = int(round(mx + rx * math.sin(t) + 2 * math.sin(3 * t)))
            y = int(round(my + ry * math.sin(2 * t) * .8 + math.cos(5 * t)))
            for dx, dy in (up if (f + i) % 2 else down):
                out.put(f * BT_W + x + dx, y + dy, '#2a1a34')
            out.put(f * BT_W + x, y - 1, '#2a1a34')                      # its ears
    return out


# ------------------------------------------------------------------ build and look
def pictures():
    """Every picture of the scene, by its file's name."""
    return {
        'sky.png': sky(),
        'stars.png': stars_tile(),
        'twinkle.png': twinkle(),
        'moon.png': moon(),
        'clouds.png': clouds(),
        'sun.png': sun(),
        'far.png': far(),
        'glint.png': sun_path(),
        'bats.png': bats(),
        'land.png': land(),
        'river.png': channel(),
        'flow.png': flow(),
        'dam.png': dam(),
        'spill.png': spills(),
        'beaver.png': beaver(),
        'trees-l.png': trees_left(),
        'trees-r.png': trees_right(),
        'willow.png': willow(),
        'hut.png': hut(),
        'boat.png': boat(),
        'window.png': window_glow(),
        'smoke.png': smoke(),
        'fisher.png': fisher(),
        'swim.png': otter_swim(),
        'float.png': otter_float(),
        'catch.png': catch(),
        'salmon.png': salmon(),
        'hero.png': hero(),
        'fg-l.png': corner(5),
        'fg-r.png': corner(8, True),
    }


def build(root=ROOT):
    """Draws every picture of the scene into assets/loading/river/."""
    out = os.path.join(root, 'assets', 'loading', 'river')
    os.makedirs(out, exist_ok=True)
    pics = pictures()
    for name, im in pics.items():
        im.save(os.path.join(out, name))
    total = sum(os.path.getsize(os.path.join(out, n)) for n in pics)
    return f'loading/river: {len(pics)} pictures, {total} bytes', pics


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
    out = Img(w or pic.w, h or pic.h, bg)
    return onto(out, pic)


def frames_of(im, w):
    return [crop(im, i * w, 0, i * w + w - 1, im.h - 1) for i in range(im.w // w)]


FRAMES = {   # the strips' frame widths, to cut them up for the sheets (the style sheet steps through them)
    'glint.png': 20, 'bats.png': 120, 'flow.png': CH_W, 'spill.png': SP_W, 'beaver.png': 14, 'smoke.png': SM_W,
    'fisher.png': 16, 'swim.png': 16, 'float.png': 22, 'catch.png': 22, 'salmon.png': SA_W, 'hero.png': HERO_W,
}
SHEETS = {   # the preview's sheets: the pictures on each (on the colour they stand on in the scene), how far zoomed
    'sky': (('moon.png', 'sun.png', 'glint.png', 'stars.png'), SKY[3], 5),
    'bats': (('bats.png',), SKY[5], 3),
    'far': (('far.png', 'clouds.png'), SKY[9], 2),
    'dam': (('dam.png', 'spill.png', 'beaver.png'), WATER_NEAR[1], 6),
    'river': (('river.png', 'flow.png'), GRASS_DUSK[2], 2),
    'otters': (('swim.png', 'float.png', 'catch.png'), WATER_NEAR[3], 8),
    'salmon': (('salmon.png',), WATER_NEAR[0], 5),
    'hut': (('hut.png', 'window.png', 'smoke.png', 'fisher.png', 'boat.png'), GRASS_DUSK[1], 6),
    'hero': (('hero.png',), GRASS_DUSK[1], 10),
    'trees': (('trees-l.png', 'trees-r.png', 'willow.png'), SKY[9], 3),
    'land': (('land.png', 'fg-l.png', 'fg-r.png'), SKY[1], 3),
}


def preview(out_dir, pics=None):
    """Zoomed contact sheets of every picture of the scene, the strips cut into their frames, each on the colour it
    stands on in the scene, into out_dir (one sheet a group: sky, bats, far, dam, river, otters, salmon, hut, hero,
    trees, land). The whole scene is looked at in the browser (?scene=river)."""
    pics = pics or pictures()
    os.makedirs(out_dir, exist_ok=True)
    for name, (files, bg, zoom) in SHEETS.items():
        ims = []
        for f in files:
            im = pics[f]
            ims += [on(bg, fr) for fr in frames_of(im, FRAMES[f])] if f in FRAMES else [on(bg, im)]
        sheet(ims, 4, bg='#3a3f58').save(os.path.join(out_dir, f'{name}.png'), scale=zoom)
    return sorted(f'{n}.png' for n in SHEETS)


if __name__ == '__main__':
    said, pics = build()
    print(said)
    if '--preview' in sys.argv:
        where = sys.argv[sys.argv.index('--preview') + 1]
        print(f'preview: {", ".join(preview(where, pics))} in {where}')
