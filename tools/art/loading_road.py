"""The loading screen's "Dawn on the road" (css/loading-road.css, its markup tools/art/loading_road.html): the hero
walks a dirt road toward the Outpost at dawn, on the spot, while the land slides by behind in layers.

Drawn at 1x like the world (world.py's colours and helpers, a dark outline, light from the upper left: the low sun
is up there); the page scales every picture up by a whole number. The wide ones repeat across: each is drawn three
times side by side and the middle kept, so its two ends meet without a seam.

  sky.png          the dawn sky in bands of colour, each dithered into the next, a few last stars high up
  sky-day.png      the same sky a touch brighter and without the stars: laid over it at steps 2 and 3
  sun.png          the sun in a dithered glow (it rises a little at each step)
  clouds.png       soft clouds, tinted by the sky behind them and lit from below by the low sun, no outline
  birds.png        a small flock (the River's bird), two frames: wings up, wings down
  mountains.png    the far mountains in the morning haze, a little snow on the peaks
  outpost.png      the Outpost on its hill, far ahead: palisade, gate towers, the shop's roof, a banner on a pole;
                   4 frames (the banner waves, smoke curls from the chimney)
  gate-open.png    its gate opened (step 3)
  hills.png        the middle hills (the world map's) with round trees
  near.png         the road, the grass either side, a wooden fence, a signpost, a lantern and bushes (the world's)
  fore.png         tall grass in shade right in front, at the screen's foot (it slides fastest)
  hero.png         the hero walking, from the side, 4 frames: js/ui/hero.js's layers in the look a new player is
                   given (short brown hair, a cream top, grey trousers, the teal cape)

Heights below are Y: art pixels above the road's front edge (the page puts that edge at --g from the screen's foot).
A wide picture's <NAME>_TOP and <NAME>_FOOT are the Y of its top and bottom rows: the page sets it --g + <NAME>_FOOT
art pixels up from the screen's foot (css/loading-road.css).

    python3 tools/art/loading_road.py [--preview DIR]     (writes assets/loading/road/; DIR: zoomed sheets to look at)
"""
import math
import os
import sys

import herodata
from px import D, Img, blend, col, lcg, sheet
from river_props import bird
from world import (DIRT, DIRT_D, DIRT_DD, DIRT_L, GRASS, GRASS_D, GRASS_DD, GRASS_L, STONE, STONE_D, STONE_L, WOOD, WOOD_D,
                   WOOD_DD, WOOD_L, bush, crop, ell, lantern, outline, paint, poly, rect, rock, signpost, stump)
from worldmap import grow, hill, tree

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
OUT = os.path.join(ROOT, 'assets', 'loading', 'road')

HAZE = '#9c90c2'            # the morning air: the farther away a thing, the more of it in its colours
FAR_LINE = '#3a3460'        # the outline of far things (a dark violet: the near ones keep the world's)


# ------------------------------------------------------------------ helpers
def hazed(img, k, to=HAZE):
    """A picture sunk into the morning air by k (0..1)."""
    out = img.copy()
    for y in range(out.h):
        for x in range(out.w):
            p = out.p[y][x]
            if p[3]:
                out.p[y][x] = blend(p, to, k)[:3] + (p[3],)
    return out


def recolour(img, frm, to):
    out = img.copy()
    frm, to = col(frm)[:3], col(to)
    for y in range(out.h):
        for x in range(out.w):
            if out.p[y][x][3] and out.p[y][x][:3] == frm:
                out.p[y][x] = to
    return out


class Wide:
    """A picture that repeats across, `w` wide: drawn three times side by side and the middle kept."""

    def __init__(self, w, h):
        self.w, self.h = w, h
        self.img = Img(w * 3, h)

    def paste(self, im, x, y):
        for k in range(-1, 3):
            self.img.paste(im, x + k * self.w, y)

    def put(self, x, y, c):
        for k in range(3):
            self.img.put(x % self.w + k * self.w, y, c)

    def get(self, x, y):
        return self.img.get(x % self.w + self.w, y)

    def done(self):
        return crop(self.img, self.w, 0, 2 * self.w - 1, self.h - 1)


def quarter(x, y):
    return (x + 2 * (y % 2)) % 4 == 0


def bands(w, h, stops, top):
    """Bands of colour across, from the top down: stops are (Y of the band's top, colour); the picture's top row is
    Y `top`. Each band goes over into the next in three dithered rows (a quarter, a half, three quarters)."""
    im = Img(w, h)
    ys = [top - Y for Y, _ in stops] + [h]
    for i, (_, c) in enumerate(stops):
        prev = stops[i - 1][1] if i else None
        nxt = stops[i + 1][1] if i + 1 < len(stops) else None
        for y in range(max(0, ys[i]), min(h, ys[i + 1])):
            for x in range(w):
                cc = c
                if nxt and y == ys[i + 1] - 1 and (x + y) % 2 == 0:
                    cc = nxt
                elif nxt and y == ys[i + 1] - 2 and quarter(x, y):
                    cc = nxt
                elif prev and y == ys[i] and quarter(x, y):
                    cc = prev
                im.p[y][x] = col(cc)
    return im


# ------------------------------------------------------------------ the sky
SKY_W, SKY_TOP, SKY_FOOT = 480, 246, 21          # the sky picture: from Y 246 down to Y 21 (behind the hills)
DAWN = [(246, '#2a2d5e'), (204, '#31366e'), (182, '#3b427d'), (162, '#475089'), (144, '#575d96'), (128, '#6a69a1'),
        (114, '#8174a9'), (102, '#9a7fac'), (92, '#b489aa'), (83, '#cc95a6'), (75, '#dfa29f'),
        (68, '#ecb29b'), (61, '#f4c49a'), (54, '#f9d6a2'), (47, '#fbe4b2')]
DAY = [(246, '#36427c'), (204, '#3e4c88'), (182, '#495a95'), (162, '#5768a0'), (144, '#6876aa'), (128, '#7d83b2'),
       (114, '#958fb6'), (102, '#ad99b6'), (92, '#c4a3b4'), (83, '#d8adb0'), (75, '#e8b9aa'),
       (68, '#f2c7a6'), (61, '#f8d5a8'), (54, '#fbe2b0'), (47, '#fdedc2')]
TOP_DAWN, TOP_DAY = DAWN[0][1], DAY[0][1]          # (the page's colour over the picture's top, on a tall screen)


def sky_at(Y, stops=DAWN):
    """The sky's colour at height Y (the last band whose top is over it)."""
    return [c for top, c in stops if Y <= top][-1]


def sky(stops, stars):
    im = bands(SKY_W, SKY_TOP - SKY_FOOT + 1, stops, SKY_TOP)
    if stars:
        rnd = lcg(29)
        placed = []
        while len(placed) < 22:
            x, Y = int(next(rnd) * SKY_W), int(146 + next(rnd) * 98)
            if any(abs(x - a) < 22 and abs(Y - b) < 14 for a, b in placed):
                continue
            placed.append((x, Y))
            y = SKY_TOP - Y
            hi = Y > 186
            im.put(x, y, '#fbf6ff' if hi and len(placed) % 3 else '#c9c4ec')
            if len(placed) in (4, 13):                  # two brighter ones, with a small cross of light
                for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                    im.put((x + dx) % SKY_W, y + dy, '#8e8cc8')
                im.put(x, y, '#ffffff')
    return im


def sun():
    """The sun low over the mountains, 31 x 31: a warm disc in two dithered rings of glow (see-through between)."""
    im = Img(31, 31)
    for y in range(31):
        for x in range(31):
            d = math.hypot(x - 15, y - 15)
            if d <= 3.2:
                c = '#fffbe8'
            elif d <= 5.2:
                c = '#fff0bc'
            elif d <= 6.5:
                c = '#ffdc8e'
            elif d <= 9.4:
                c = '#ffe6b0' if (x + y) % 2 == 0 else None
            elif d <= 13.2:
                c = '#ffdcb0' if quarter(x, y) else None
            else:
                c = None
            if c:
                im.put(x, y, c)
    for x, y in ((12, 13), (13, 12), (12, 12)):         # the bright side, up to the left
        im.put(x, y, '#ffffff')
    return im


# ------------------------------------------------------------------ the clouds
CLOUD_W, CLOUD_TOP, CLOUD_FOOT = 520, 206, 95


def cloud(wide, cx, foot_Y, w, h, seed):
    """A soft cloud on a flat underside, round puffs on top, bigger toward the middle. Its colours are the sky's
    behind it, lightened: lit from below and from the left by the low sun, in shade up to the right."""
    rnd = lcg(seed)
    sky_ = sky_at(foot_Y + h // 2)
    tones = [blend(sky_, '#e9e2ff', .16), blend(sky_, '#f3c9d4', .38), blend(sky_, '#ffcfb4', .62), blend(sky_, '#ffe8cc', .84)]
    body = set()
    if h < 4:                                             # a streak: one long thin body, a little thicker left of middle
        body |= {(px_, py_) for px_, py_ in ell(cx, 0, w / 2, h) if py_ < 0}
        body |= {(px_, py_) for px_, py_ in ell(cx - w * .12, 0, w * .26, h + 1.2) if py_ < 0}
    n = max(2, round(w / 9)) if h >= 4 else 0
    for i in range(n):
        t = (i + .5) / n
        r = h * (.5 + .5 * math.sin(math.pi * min(1.0, t * 1.1))) * (.8 + next(rnd) * .35)
        x = cx - w / 2 + t * w + (next(rnd) - .5) * 3
        body |= {(px_, py_) for px_, py_ in ell(x, 0, max(1.6, r * 1.35), max(1.0, r)) if py_ < 0}
    if not body:
        return
    top = min(y for _, y in body)
    for x, y in body:
        u = (y - top) / max(1, -1 - top)                  # 0 at the top .. 1 on the underside
        u += (cx - x) / w * .5                            # the end toward the sun lighter
        if (x + 1, y - 1) not in body or (x + 2, y - 1) not in body:
            u -= .35                                      # the rim up to the right, in shade
        if (x, y + 1) not in body:
            u = 1.2                                       # the underside, lit
        v = max(0, min(3, u * 3.2))
        i = int(v)
        c = tones[i]
        if i < 3 and v - i > .6 and (x + y) % 2 == 0:
            c = tones[i + 1]
        wide.put(x, CLOUD_TOP - foot_Y + y, c)


def clouds():
    w = Wide(CLOUD_W, CLOUD_TOP - CLOUD_FOOT + 1)
    for cx, foot, cw, ch, seed in ((150, 99, 60, 3.2, 3), (198, 117, 44, 7.5, 7), (232, 111, 18, 3.5, 9), (356, 140, 26, 5, 11),
                                   (450, 125, 48, 3, 13), (300, 176, 38, 2.6, 17), (98, 159, 30, 6, 19), (18, 196, 34, 3, 23),
                                   (410, 188, 24, 2.4, 29)):
        cloud(w, cx, foot, cw, ch, seed)
    return w.done()


# ------------------------------------------------------------------ the birds
def birds():
    """A flock of five in a loose wedge, flying right: two frames, each bird a beat out of step with the next."""
    b = bird()                                           # 2 frames of 7 x 4
    frames = [crop(b, 0, 0, 6, 3), crop(b, 7, 0, 13, 3)]
    ink = '#3b3150'
    at = ((20, 5), (12, 1), (12, 10), (4, 0), (3, 12))
    out = Img(2 * 28, 16)
    for f in range(2):
        for i, (x, y) in enumerate(at):
            out.paste(recolour(frames[(f + i) % 2], '#2a2a36', ink), f * 28 + x, y)
    return out


# ------------------------------------------------------------------ the mountains
MTN_W, MTN_TOP, MTN_FOOT = 320, 80, 23
ROCK_HI, ROCK_LIT, ROCK_MID, ROCK_SH, ROCK_DEEP = '#b8aad2', '#a495c2', '#857aac', '#675f94', '#575184'
SNOW_LIT, SNOW_MID, SNOW_SH = '#fff3f0', '#f4d9e3', '#c5bce0'
BACK = ('#b9a2c6', '#aa95bd', '#9a8bb5', '#e8d6e6')  # the farther range: lit, mid, shade, a little snow
# (middle x, summit Y, half-width left, half-width right, seed); the front range drawn tallest first
BACK_PEAKS = ((58, 63, 40, 44, 6), (130, 60, 36, 40, 7), (196, 57, 30, 38, 8), (256, 65, 44, 40, 9), (318, 58, 30, 34, 10))
FRONT_PEAKS = ((160, 71, 48, 42, 3), (284, 68, 38, 30, 5), (26, 65, 36, 30, 1), (226, 59, 30, 36, 4), (94, 55, 26, 34, 2))


def peak(cx, top_Y, wl, wr, seed):
    """A peak as a set of pixels: crooked flanks with a shoulder on the left and a notch on the right."""
    rnd = lcg(seed * 31 + 7)
    j = lambda a: (next(rnd) - .5) * a
    y0, yf = MTN_TOP - top_Y, MTN_TOP - MTN_FOOT + 3                  # (the foot a little under the picture)
    h = yf - y0
    pts = [(cx - wl, yf), (cx - wl * .74 + j(3), yf - h * .28 + j(2)), (cx - wl * .52 + j(2), yf - h * .4 + j(2)),
           (cx - wl * .38 + j(2), yf - h * .47), (cx - wl * .15 + j(1), yf - h * .8 + j(1)), (cx, y0),
           (cx + wr * .1, yf - h * .9 + j(1)), (cx + wr * .27 + j(2), yf - h * .66 + j(2)), (cx + wr * .4 + j(2), yf - h * .61),
           (cx + wr * .6 + j(3), yf - h * .4 + j(2)), (cx + wr, yf)]
    return poly(pts), y0, h


def mountains():
    wide = Wide(MTN_W, MTN_TOP - MTN_FOOT + 1)
    for cx, top_Y, wl, wr, seed in BACK_PEAKS:            # the farther range: soft, a hint of snow
        body, y0, h = peak(cx, top_Y, wl, wr, seed)
        for x, y in body:
            ridge = cx + (y - y0) * .3
            snow = y < y0 + h * .12 + math.sin(x * 1.3 + seed) * 1.1
            c = BACK[3] if snow and x < ridge + 2 else BACK[0] if x < ridge - 2 else BACK[1] if x < ridge + 1 else BACK[2]
            wide.put(x, y, c)
        for x, y in grow(body) - body:
            if (x, y + 1) in body and wide.get(x, y)[3] == 0:
                wide.put(x, y, blend(BACK[2], FAR_LINE, .3))
    for cx, top_Y, wl, wr, seed in FRONT_PEAKS:
        body, y0, h = peak(cx, top_Y, wl, wr, seed)
        rnd = lcg(seed * 5 + 1)
        ridge = {y: cx + (y - y0) * .32 + math.sin(y * .7 + seed) * 1.1 for y in range(y0 - 2, MTN_TOP + 4)}
        snowline = lambda x: y0 + h * (.22 if top_Y >= 64 else .15) + math.sin(x * .9 + seed) * 1.5 + (x - cx) * .05
        split = lambda y: ridge[y] - 2.5 - (y - y0) * .22 - 2.2 * abs(math.sin((y - y0) * .42 + seed))   # the lit face's spur
        streaks = set()                                   # snow run down into the gullies under the cap, a few short streaks
        for g in range(4):
            x = int(cx - wl * .5 + next(rnd) * (wl * .5 + wr * .7))
            y = int(snowline(x)) + 1
            for i in range(2 + int(next(rnd) * 4)):
                streaks.add((x - (i // 3), y + i))
        for x, y in body:
            r = ridge[y]
            lit = x < r
            if y < snowline(x) or (x, y) in streaks:
                c = SNOW_LIT if lit and x < r - 1 else SNOW_MID if lit else SNOW_SH
            elif lit:
                c = ROCK_LIT if x < split(y) else ROCK_MID
                if x < split(y) and x >= split(y) - 1 and (x + y) % 2 == 0:
                    c = ROCK_HI                           # (the spur's sunny edge, a dotted line)
            else:
                c = ROCK_SH
                if x - r > 5 + (y - y0) * .22:
                    c = ROCK_DEEP if (x + y) % 2 else ROCK_SH
            wide.put(x, y, c)
        for _ in range(int((wl + wr) * h / 90)):         # a few lit ledges on the shaded face, snow lying on some
            x, y = int(cx + 2 + next(rnd) * wr * .8), int(y0 + h * .25 + next(rnd) * h * .6)
            if all((x + d, y) in body and x + d > ridge[y] + 1 for d in range(3)):
                for d in range(3):
                    wide.put(x + d, y, SNOW_SH if y < snowline(x) + 7 else ROCK_MID)
        for x, y in grow(body) - body:                    # the dark line along its ridge, over whatever is behind
            if (x, y + 1) in body:
                wide.put(x, y, FAR_LINE)
    return wide.done()


# ------------------------------------------------------------------ the middle hills
HILL_W, HILL_TOP, HILL_FOOT = 256, 56, 11
HILL_HAZE = .3
BACK_GREEN = [blend(c, HAZE, .5) for c in (GRASS_L, GRASS, GRASS_D)]
DOMES = ((10, 26, 15), (52, 30, 19), (96, 22, 13), (134, 34, 17), (178, 24, 14), (214, 30, 19), (246, 20, 12))
DOME_FOOT = 15                               # (Y of the domes' feet: their lower halves behind the near land)
BACK_TREES = ((34, 4.0), (118, 3.6), (160, 4.4), (196, 3.4))        # crowns behind a dome's top
FRONT_TREES = ((6, 4.4, 2), (16, 3.6, 3), (64, 5.2, 3), (75, 4.0, 4), (108, 3.6, 2), (146, 4.8, 4), (155, 4.0, 5),
               (163, 3.4, 4), (222, 5.0, 4), (233, 3.8, 5), (250, 4.2, 2))


def hills():
    H = HILL_TOP - HILL_FOOT + 1
    wide = Wide(HILL_W, H)
    foot = HILL_TOP - DOME_FOOT
    for x in range(HILL_W):                               # the farther row: one long rolling ridge
        top = 36 + 2.6 * math.sin(2 * math.pi * 2 * x / HILL_W + .4) + 1.4 * math.sin(2 * math.pi * 5 * x / HILL_W + 2.1)
        y_top = HILL_TOP - int(round(top))
        for y in range(y_top, H):
            c = BACK_GREEN[0] if y <= y_top + 1 else BACK_GREEN[1]
            if y > y_top + 1 and math.sin(2 * math.pi * 2 * x / HILL_W + .4 + .9) > .55:
                c = BACK_GREEN[2] if (x + y) % 2 else BACK_GREEN[1]
            wide.put(x, y, c)
        wide.put(x, y_top - 1, blend(BACK_GREEN[2], FAR_LINE, .35))
    near = Img(HILL_W * 3, H)
    for i, (x, r) in enumerate(BACK_TREES):               # trees standing behind the domes' tops
        t = tree(400 + i * 3, r, stem=0)
        for k in range(-1, 3):
            near.paste(t, x - t.w // 2 + k * HILL_W, HILL_TOP - 31 - t.h)
    for cx, rx, h in DOMES:
        for k in range(-1, 3):
            hill(near, cx + k * HILL_W, foot, rx, h)
    tops = {}
    for x in range(HILL_W):
        tops[x] = next((y for y in range(H) if near.get(x + HILL_W, y)[3]), H)
    for i, (x, r, sink) in enumerate(FRONT_TREES):        # and trees on the near slopes
        t = tree(300 + i * 7, r)
        for k in range(-1, 3):
            near.paste(t, x - t.w // 2 + k * HILL_W, tops[x % HILL_W] + sink - t.h + 1)
    near = hazed(near, HILL_HAZE)
    for y in range(H):
        for x in range(HILL_W * 3):
            if near.p[y][x][3]:
                wide.img.p[y][x] = near.p[y][x]
    return wide.done()


# ------------------------------------------------------------------ the outpost
OUT_W, OUT_H = 56, 38
KG = [blend(c, HAZE, .26) for c in (GRASS_L, GRASS, GRASS_D, GRASS_DD)]
RF, RF_L, RF_D, RF_DD = '#c4563c', '#e3825a', '#963a2c', '#6b2420'      # the shop's tiles (world.cottage)
FLAG, FLAG_L, FLAG_D, GOLD = '#c8382a', '#f0704a', '#8a2424', '#ffd76b'  # the banner (world.banner)


def pennant(im, x0, y0, f):
    """The banner's cloth from the pole at x0: 7 long, waving in four frames."""
    rows = [
        ["oooooo.", "FFFFFFo", "FFyFFFF", "FyyyFF.", "FFyFF..", "fFF....", "f......"],
        ["ooooo..", "FFFFFoo", "FFyFFFF", "FyyyFFF", "FFyFFf.", "fFFf...", "f......"],
        ["oooooo.", "FFFFFF.", "FFyFFFo", "FyyyFFF", "FFyFFFf", "fFFF...", "f......"],
        ["ooooo..", "FFFFFo.", "FFyFFFo", "FyyyFFf", "FFyFFf.", "fFFf...", "f......"],
    ][f]
    pal_ = {'o': FLAG_L, 'F': FLAG, 'f': FLAG_D, 'y': GOLD}
    for dy, row in enumerate(rows):
        for dx, ch in enumerate(row):
            if ch != '.':
                im.put(x0 + dx, y0 + dy, pal_[ch])


def smoke(im, x, y, f):
    """A thin curl of smoke from the chimney top at (x, y), going up and drifting right (laid on after the outline)."""
    puffs = [((0, -1), (0, -2), (1, -3), (1, -4), (2, -6)), ((0, -1), (1, -2), (1, -3), (2, -5), (3, -6)),
             ((0, -1), (0, -2), (1, -3), (2, -4), (2, -5)), ((0, -1), (1, -2), (1, -4), (2, -5), (3, -7))][f]
    for i, (dx, dy) in enumerate(puffs):
        im.put(x + dx, y + dy, '#f1e8f2' if i < 2 else '#d8cde6' if i < 4 else '#bfb4d6')


# the gatehouse, x 17..38, y 8..30: two log towers under pointed roofs (a lamp still lit in the left one's window),
# a walkway between them, and under it the gate's two doors with iron bands
GATEHOUSE = [
    "...rR............rR...",
    "..rrRs..........rrRs..",
    ".rrRRss........rrRRss.",
    "rrrRRsss......rrrRRsss",
    "eeeeeeee......eeeeeeee",
    ".LWWWWd........LWWWWd.",
    ".LWWWWd........LWWWWd.",
    ".LkYkWdLLLLLLLLLkkkWd.",
    ".LkkkWdWWWWWWWWLkkkWd.",
    ".LWWWWdddddddddLWWWWd.",
    ".LWWWWdkkkkkkkkLWWWWd.",
    ".LWWWWddWLkWLWdLWWWWd.",
    ".LWWWWddWLkWLWdLWWWWd.",
    ".LddddnnnnknnnnLddddd.",
    ".LWWWWddWLkWLWdLWWWWd.",
    ".LWWWWddWLkWLWdLWWWWd.",
    ".LWWWWddWLkWLWdLWWWWd.",
    ".LWWWWddWLkWLWdLWWWWd.",
    ".LWWWWddWLkWLWdLWWWWd.",
    ".LddddnnnnknnnnLddddd.",
    ".LWWWWddWLkWLWdLWWWWd.",
    ".LWWWWddWLkWLWdLWWWWd.",
    ".LWWWWddWLkWLWdLWWWWd.",
]
GATE_AT = (17, 8)
GATE_DOORS = (24, 18, 31, 30)               # the doors' box (x0, y0, x1, y1): where gate-open.png goes


def outpost(f=0):
    """The Outpost far off on its hill, 56 x 38: frame f of 4 (the banner waves, the smoke curls)."""
    im = Img(OUT_W, OUT_H)
    # the hill (its foot goes down behind the middle hills)
    for x, y in ell(28, 40, 30, 13):
        if 0 <= y < OUT_H:
            k = (x - 28) / 30
            c = KG[0] if k < -.3 and y < 31 else KG[1]
            if k > .35:
                c = KG[2] if (x + y) % 2 or k > .55 else KG[1]
            im.put(x, y, c)
    # trees in the clearing behind the wall
    for i, (x, y, r) in enumerate(((46, 23, 4.8), (52, 25, 3.6), (40, 24, 3.4), (3, 25, 3.4))):
        t = hazed(tree(500 + i * 5, r, stem=0), .24)
        im.paste(t, x - t.w // 2, y - t.h + 1)
    # the shop's tiled roof behind the left wall (world.cottage's tiles), its stone chimney
    roof = poly([(3.5, 21), (6.5, 13.5), (16.5, 13.5), (18.5, 21)])
    for x, y in roof:
        row_top = (y - 14) % 2 == 0
        c = RF_L if row_top else RF
        if not row_top and (x + (y // 2) * 2) % 4 == 0:
            c = RF_D
        if x >= 15:
            c = RF if row_top else RF_D
        im.put(x, y, blend(c, HAZE, .12))
    paint(im, rect(7, 13, 16, 13), blend('#f0a67c', HAZE, .12))
    paint(im, rect(12, 9, 13, 12), blend(STONE, HAZE, .12))
    paint(im, rect(11, 9, 14, 9), blend(STONE_L, HAZE, .12))
    im.put(13, 11, blend(STONE_D, HAZE, .12))
    # the palisade: pointed stakes, lit on the left, a rail across
    for x in list(range(3, 17, 2)) + list(range(39, 53, 2)):
        top = 20 + (x // 2) % 2
        paint(im, rect(x, top + 1, x, 30), WOOD_L)
        paint(im, rect(x + 1, top + 1, x + 1, 30), WOOD)
        im.put(x, top, WOOD_L)
        paint(im, rect(x + 1, 28, x + 1, 30), WOOD_D)
    paint(im, rect(3, 25, 16, 25) | rect(39, 25, 52, 25), WOOD_D)
    # the gatehouse
    pal_ = {'r': RF_L, 'R': RF, 's': RF_D, 'e': RF_DD, 'L': WOOD_L, 'W': WOOD, 'd': WOOD_D, 'k': WOOD_DD,
            'n': '#4a4458', 'Y': '#ffd86a'}
    gx, gy = GATE_AT
    for dy, row in enumerate(GATEHOUSE):
        for dx, ch in enumerate(row):
            if ch != '.':
                im.put(gx + dx, gy + dy, pal_[ch])
    # the pole on the right tower's roof, the banner on it
    paint(im, rect(35, 1, 35, 7), WOOD_L)
    im.put(35, 0, GOLD)
    pennant(im, 36, 1, f)
    im = outline(im, FAR_LINE)
    smoke(im, 12, 8, f)
    return im


def gate_open():
    """The gate swung open (step 3), over GATE_DOORS: the doors folded back to either side, the Outpost's warm light
    between them, the path going in."""
    x0, y0, x1, y1 = GATE_DOORS
    im = Img(x1 - x0 + 1, y1 - y0 + 1)
    w, h = im.w, im.h
    paint(im, rect(0, 0, w - 1, h - 1), '#f4c870')
    paint(im, rect(0, 0, w - 1, 1), '#c48a3c')                  # the shadow under the walkway
    paint(im, rect(2, 2, w - 3, 3), '#ffdf94')
    paint(im, rect(1, h - 4, w - 2, h - 1), blend(DIRT_L, '#ffe6a0', .4))     # the path in, lit
    paint(im, rect(2, h - 2, w - 3, h - 1), DIRT_L)
    for x in (0, w - 1):                                         # the doors, folded back: their edges
        paint(im, rect(x, 0, x, h - 1), WOOD_D)
    paint(im, rect(1, 0, 1, h - 1), WOOD_DD)
    paint(im, rect(w - 2, 0, w - 2, h - 1), WOOD_DD)
    return im


# ------------------------------------------------------------------ the near land: road, verges, fence, signpost
NEAR_W, NEAR_TOP, NEAR_FOOT = 360, 42, -46
FENCE_RUNS = ((-10, 98), (146, 242), (290, 326))   # where the fence stands (x from .. to), a post every POST px
POST = 12
SIGN_X = 120                                 # the signpost, in a gap of the fence
LAMP_X = 266                                 # a lantern on its post (the outpost's), still lit at dawn
BY_FENCE = ((40, 'bush', 1), (70, 'tall', 0), (138, 'stone', 1), (176, 'tall', 0), (212, 'bush', 3), (230, 'stump', 1),
            (282, 'bush', 2), (308, 'tall', 0), (340, 'tall', 0))
VERGE = [GRASS, '#58a149', GRASS_D, '#47903f', '#3f823a', '#3a7637']         # the near grass, lit at the road .. dark at the foot
VERGE_AT = (2, 8, 18, 28, 38)               # the depth (rows under the road) where each next tone begins
FILL = VERGE[-1]                             # (the page's colour under the picture)
SHADE = '#1f3a2e'


def near():
    H = NEAR_TOP - NEAR_FOOT + 1
    wide = Wide(NEAR_W, H)
    y_of = lambda Y: NEAR_TOP - Y
    rnd = lcg(77)
    # the far verge, Y 12..19: grass, its top ragged with tufts and a dark line along it
    for x in range(NEAR_W):
        top = 19 + (1 if (x * 5) % 7 == 0 else 0) + (1 if (x * 3) % 11 == 0 else 0)
        for Y in range(12, top + 1):
            c = GRASS_L if Y >= top - 1 else GRASS
            if Y <= 13:
                c = GRASS_D
            wide.put(x, y_of(Y), c)
        wide.put(x, y_of(top + 1), blend(GRASS_DD, '#2a2238', .3))
    for _ in range(50):                                      # tufts in it
        x, Y = int(next(rnd) * NEAR_W), 14 + int(next(rnd) * 4)
        for dx, dy in ((0, 0), (1, 1), (2, 0)):
            wide.put(x + dx, y_of(Y + dy), GRASS_D)
    # the fence, outlined on its own, then laid on
    fence = Img(NEAR_W * 3, H)
    for x0, x1 in FENCE_RUNS:
        for k in range(4):                                  # (in each of the three copies and a fourth: a run that starts
                                                            # left of 0 shows again at the far right)
            X0, X1 = x0 + k * NEAR_W, x1 + k * NEAR_W
            for X in range(X0, X1 + 2):
                for Y, c in ((24, WOOD_L), (23, WOOD), (19, WOOD_L), (18, WOOD)):
                    fence.put(X, y_of(Y), c)
            for X in range(X0, X1 + 1, POST):
                paint(fence, rect(X, y_of(27), X + 1, y_of(14)), WOOD)
                paint(fence, rect(X, y_of(27), X, y_of(14)), WOOD_L)
                paint(fence, rect(X + 1, y_of(25), X + 1, y_of(14)), WOOD_D)
                fence.put(X, y_of(28), '#e0b07a')
                fence.put(X + 1, y_of(28), WOOD)
    outline(fence)
    for y in range(H):
        for x in range(NEAR_W * 3):
            if fence.p[y][x][3]:
                wide.img.p[y][x] = fence.p[y][x]
    for x0, x1 in FENCE_RUNS:                                # the posts' short shadows, to the right on the verge
        for x in range(x0, x1 + 1, POST):
            for dx in range(3, 7):
                wide.put(x + dx, y_of(13), blend(GRASS_D, SHADE, .35))
            wide.put(x + 3, y_of(14), blend(GRASS_D, SHADE, .25))
    # by the fence: the signpost (the world's) in a gap, a lantern in another, bushes, a stump, a stone, tall grass
    for pic, x in ((signpost(), SIGN_X), (lantern(), LAMP_X)):
        wide.paste(pic, x - pic.w // 2, y_of(13) - pic.h + 1)
        for dx in range(2, 8):
            wide.put(x + dx, y_of(12), blend(GRASS_D, SHADE, .4))
    for x, kind, seed in BY_FENCE:
        if kind == 'tall':                                  # a clump of tall grass
            for dx, hgt in ((-2, 4), (-1, 6), (0, 8), (1, 5), (2, 7), (3, 3)):
                for Y in range(13, 13 + hgt):
                    wide.put(x + dx, y_of(Y), GRASS_L if dx < 0 else GRASS if dx < 2 else GRASS_D)
                wide.put(x + dx, y_of(13 + hgt), blend(GRASS_DD, '#2a2238', .3))
            continue
        pic = bush(seed) if kind == 'bush' else rock(seed) if kind == 'stone' else stump(seed)
        wide.paste(pic, x - pic.w // 2, y_of(12) - pic.h + 1)
    # the road, Y 0..11: two wheel ruts (dark, lit on their near side), grass between them in places, a few stones
    for x in range(NEAR_W):
        for Y in range(0, 12):
            c = DIRT
            if Y in (3, 8) and (x * 7 + Y) % 17 > 2:
                c = DIRT_D
            elif Y in (2, 7) and (x * 5 + Y) % 13 > 5:
                c = DIRT_L
            elif Y == 5 and (x // 4) % 5 == 1:
                c = DIRT_L
            if Y == 11:
                c = DIRT_D
            if Y == 0:
                c = DIRT_DD
            wide.put(x, y_of(Y), c)
        if (x * 7) % 5 == 0:                                 # the far verge's grass leaning over the road
            wide.put(x, y_of(11), GRASS_D)
            if (x * 3) % 4 == 0:
                wide.put(x, y_of(10), GRASS_D)
    for x0 in (24, 92, 150, 233, 300):                       # grass between the ruts
        for dx, dy in ((0, 0), (1, 1), (2, 0), (4, 0), (5, 1), (6, 0)):
            if (x0 + dx) % 3 or dx < 3:
                wide.put(x0 + dx, y_of(5 + dy), GRASS_D if dy else blend(GRASS_D, DIRT_D, .3))
    for _ in range(30):                                      # stones lit on top, little dark bits
        x, Y = int(next(rnd) * NEAR_W), 1 + int(next(rnd) * 9)
        if next(rnd) < .4:
            wide.put(x, y_of(Y), STONE_L)
            wide.put(x + 1, y_of(Y), STONE_D)
        else:
            wide.put(x, y_of(Y), DIRT_DD)
    # the near verge, Y -1 down: grass darkening toward the screen's foot, in dithered steps
    for x in range(NEAR_W):
        lip = (1 if (x * 3) % 7 == 0 else 0) + (1 if (x * 11) % 13 == 0 else 0)
        for Y in range(NEAR_FOOT, lip + 1):
            d = -Y
            i = sum(d >= a for a in VERGE_AT)
            c = VERGE[i]
            if i + 1 < len(VERGE) and d == VERGE_AT[i] - 1 and (x + Y) % 2:
                c = VERGE[i + 1]
            if i + 1 < len(VERGE) and d == VERGE_AT[i] - 2 and quarter(x, Y):
                c = VERGE[i + 1]
            if Y > 0:
                c = GRASS_L
            wide.put(x, y_of(Y), c)
    for _ in range(200):                                     # tufts, as the world's lawn has, fewer toward the foot
        x, d = int(next(rnd) * NEAR_W), 3 + int(next(rnd) ** 1.6 * 40)
        i = sum(d >= a for a in VERGE_AT)
        dark = blend(VERGE[i], '#1f4f2e', .4)
        light = blend(VERGE[i], GRASS_L, .5)
        c = dark if next(rnd) < .7 else light
        for dx, dy in ((0, 0), (1, -1), (2, 0)):
            wide.put(x + dx, y_of(-d) + dy, c)
    for _ in range(9):                                       # wild flowers in small clusters (under the say line's band)
        x, d = int(next(rnd) * NEAR_W), 17 + int(next(rnd) * 10)
        c = ('#fff4d6', '#ffd24a', '#ff9ac0', '#cfe6ff')[int(next(rnd) * 4)]
        for dx, dy in ((0, 0), (2, 1), (-1, 2), (1, 3)):
            wide.put(x + dx, y_of(-d - dy), c)
            wide.put(x + dx, y_of(-d - dy) + 1, GRASS_D)
    for _ in range(30):                                      # and one by one
        x, d = int(next(rnd) * NEAR_W), 3 + int(next(rnd) * 16)
        wide.put(x, y_of(-d), ('#fff4d6', '#ffd24a', '#ff9ac0', '#cfe6ff')[int(next(rnd) * 4)])
        wide.put(x, y_of(-d) + 1, GRASS_D)
    for _ in range(18):                                      # flowers on the far verge
        x = int(next(rnd) * NEAR_W)
        wide.put(x, y_of(15 + int(next(rnd) * 3)), ('#fff4d6', '#ffd24a', '#ff9ac0')[int(next(rnd) * 3)])
    return wide.done()


# ------------------------------------------------------------------ the foreground
FORE_W, FORE_H = 300, 22
FORE = ('#2a5230', '#356638', '#478045')     # tall grass right in front, in the morning's shade: foot, middle, tips


def fore():
    """Tall grass right in front of us, at the screen's foot, darker (in shade) and moving fastest: tufts of a few long
    blades fanning out from one root and bending outward toward their tips, a dim flower on a stem in some."""
    wide = Wide(FORE_W, FORE_H)
    rnd = lcg(91)
    foot = FORE_H - 3
    for x in range(FORE_W):                                  # the ground at the very foot, its top ragged
        top = foot - ((x * 7) % 5 == 0) - ((x * 3) % 7 == 0)
        for y in range(top, FORE_H):
            wide.put(x, y, FORE[0])
    for cx, h, n, bloom in ((12, 10, 5, None), (44, 17, 7, '#d8b45a'), (60, 8, 4, None), (98, 7, 4, None), (124, 14, 6, '#c47a9a'),
                            (152, 8, 5, None), (180, 10, 5, None), (208, 18, 7, None), (226, 11, 5, '#d8b45a'), (258, 13, 6, None),
                            (284, 7, 4, None)):
        tops = []
        for i in range(n):
            t = i / (n - 1) * 2 - 1                          # -1 at the left .. 1 at the right
            bh = h * (1 - .45 * abs(t)) * (.85 + next(rnd) * .3)
            spread = t * (2.4 + h * .22)
            for j in range(int(bh) + 1):
                k = j / max(1.0, bh)
                x = int(round(cx + t * 1.2 + spread * k ** 1.7))
                c = FORE[0] if k < .35 else FORE[1] if (k < .85 or t > .3) else FORE[2]
                if i % 2 and k > .35:
                    c = blend(c, FORE[0], .35)               # (every other blade a shade darker, so they part)
                wide.put(x, foot - j, c)
            tops.append(foot - int(bh))
        if bloom:                                            # a flower on its own stem, over the tuft
            x, y = cx, min(tops) - 3
            for j in range(foot - y):
                wide.put(x, foot - j, FORE[1] if j < (foot - y) * .7 else FORE[2])
            for dx, dy in ((-1, 0), (1, 0), (0, -1), (0, 1)):
                wide.put(x + dx, y + dy, bloom)
            wide.put(x, y, blend(bloom, '#fff4d6', .5))
    return wide.done()


# ------------------------------------------------------------------ the hero
# the look a new player is given (js/game/profile.js madeLook): the one free hair, short; a cream top, grey trousers,
# the old cloak's cape (here the teal of PLAIN_LOOK)
LOOK = dict(hair='short', hairc='brown', skin='light', top='cream', pants='grey', cape='teal', boots='leather')
HERO_FRAME = (22, 34)                                     # js/data/hero.js's frame, two rows more for the shadow


def walker(legs, dip):
    """One frame of the hero from the side (facing right), drawn as js/ui/hero.js draws it; its shadow under it."""
    data, looks = herodata.HERO, herodata.LOOKS
    meta = data['HERO']
    (fw, fh), (padx, pady), lift = meta['frame'], meta['pad'], meta['lift']
    cloth = looks['CLOTHS']
    flesh = {**herodata.tones('sSo', looks['SKINS'][LOOK['skin']]), 'e': D}
    clothes = {**flesh, **herodata.tones('utT', cloth[LOOK['top']]), 'p': cloth[LOOK['pants']][1], 'q': cloth[LOOK['pants']][2],
               **herodata.boot_colours(LOOK['boots']), 'b': '#6b4424', 'g': '#ffd24a'}
    locks = {**herodata.tones('hHd', looks['HAIR_COLOURS'][LOOK['hairc']]), 'r': '#e0455a', 's': flesh['s']}
    body = Img(fw, fh)
    up = dip + lift                                       # (a body of the usual height: everything above the legs dips)
    herodata.lay(body, data['LEGS']['side'][legs], clothes, lift)
    herodata.lay(body, data['TORSO']['side'], clothes, up)
    herodata.lay(body, data['CAPE']['side'], {**herodata.tones('cCD', cloth[LOOK['cape']]), 'g': '#ffd24a'}, up)
    herodata.lay(body, data['HEAD']['side'], flesh, up)
    herodata.lay(body, data['HAIR'][LOOK['hair']]['side'], locks, up)
    fig = Img(fw, fh)
    fig.paste(body, padx, pady)
    fig = outline(fig)
    im = Img(*HERO_FRAME)
    for x, y in ell(13.5, 31.5, 8.5, 1.8):                # the shadow, long to the right (the sun is low on the left)
        im.put(x, y, (26, 30, 52, 110 if (x, y) in ell(13.5, 31.5, 6.5, 1.2) else 60))
    im.paste(fig, 0, 0)
    return im


def hero():
    meta = herodata.HERO['HERO']
    steps = [meta['steps'][i] for i in meta['walk']]
    out = Img(HERO_FRAME[0] * len(steps), HERO_FRAME[1])
    for i, (legs, dip) in enumerate(steps):
        out.paste(walker(legs, dip), i * HERO_FRAME[0], 0)
    return out


# ------------------------------------------------------------------ build
def build():
    os.makedirs(OUT, exist_ok=True)
    pics = {
        'sky': sky(DAWN, True), 'sky-day': sky(DAY, False), 'sun': sun(), 'clouds': clouds(), 'birds': birds(),
        'mountains': mountains(), 'hills': hills(), 'near': near(), 'fore': fore(), 'hero': hero(), 'gate-open': gate_open(),
    }
    strip_ = Img(OUT_W * 4, OUT_H)
    for f in range(4):
        strip_.paste(outpost(f), f * OUT_W, 0)
    pics['outpost'] = strip_
    for name, im in pics.items():
        im.save(os.path.join(OUT, f'{name}.png'))
    return pics


if __name__ == '__main__':
    pics = build()
    total = sum(os.path.getsize(os.path.join(OUT, f'{n}.png')) for n in pics)
    print(f'loading_road: {len(pics)} pictures, {total} bytes')
    if '--preview' in sys.argv:
        out = sys.argv[sys.argv.index('--preview') + 1]
        os.makedirs(out, exist_ok=True)
        sheet([pics['hero'], pics['outpost'], pics['birds'], pics['sun'], pics['gate-open']], 1, pad=4).save(os.path.join(out, 'road-props.png'), 6)
        for n in ('mountains', 'hills', 'near', 'clouds', 'fore'):
            pics[n].save(os.path.join(out, f'road-{n}.png'), 3)
