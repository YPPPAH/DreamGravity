"""The loading screen's campfire in the Forest (css/loading-camp.css, the markup in tools/art/loading_camp.html).

A small clearing in the Forest at night: a campfire in the middle, its flames flickering and sparks going up, its light
on the ground; tall pines and oaks on both sides, the stars between them, an owl on a branch that blinks now and then.
The hero sits on a log by the fire and creatures of the game sit round it, warming up (their small pictures, the ones
the Forest shows: world.halve of their card's creature). At step 2 a hare hops in from the side and sits; at step 3
the fox curls up and goes to sleep.

Everything is drawn in the day's colours, as the world is, and then put in the night the way the game does it
(js/ui/night.js): multiplied by a deep blue, with the fire's warm light cut into it.

    python3 tools/art/loading_camp.py [--sheet DIR]     writes assets/loading/camp/*.png (and zoomed sheets to look at)
"""
import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)

from px import D, FIRE, Img, blend, check, col, hx, lcg  # noqa: E402
from world import (DIRT, DIRT_D, DIRT_DD, LEAF, LEAF_D, LEAF_DD, LEAF_L, LEAF_LL, STONE, STONE_D, STONE_L,  # noqa: E402
                   WOOD, WOOD_D, WOOD_DD, WOOD_L, edge, ell, fit, flip, outline, paint, poly, rect, shade, strip, stroke)

OUT = os.path.normpath(os.path.join(HERE, '..', '..', 'assets', 'loading', 'camp'))
LINE = col(D)


def _hash(x, y, s=0):
    return ((x * 73856093) ^ (y * 19349663) ^ (s * 83492791)) & 1023


# ------------------------------------------------------------------------------------------ the night's light
# As js/ui/night.js: the world multiplied by a deep blue, and round what burns a warm pool cut into it. Here the pool
# is in rings (dithered where they meet), from the fire's own warm white out to the night's blue.
DARK = hx('#343e80')                 # the night away from the fire (darker than the world's #4b58a3: the wood is deep)
RINGS = ((10, hx('#fff2d6')), (20, hx('#ffd8a0')), (31, hx('#f0b880')), (43, hx('#d29a78')), (56, hx('#a87e80')),
         (70, hx('#7a6e94')), (84, hx('#545890')))
DEPTH = 3.2                 # the ground is seen from a little above: a step towards or away from us is this many across


BAYER = ((0, 8, 2, 10), (12, 4, 14, 6), (3, 11, 1, 9), (15, 7, 13, 5))


def ramp(d, stops, x, y):
    """The colour `d` out along `stops` ((distance, colour), ...): between two stops one colour or the other in an
    ordered dither, more of the outer one the further out (a smooth fall, in pixels). Past the last, its colour."""
    inner = (0, stops[0][1])
    for r, c in stops:
        if d < r:
            t = (d - inner[0]) / (r - inner[0])
            return c if t * 16 > BAYER[y % 4][x % 4] + .5 else inner[1]
        inner = (r, c)
    return stops[-1][1]


def light_at(d, x=0, y=0):
    """The colour the day's colours are multiplied by, `d` (art pixels, as on the ground) from the fire."""
    return ramp(d, RINGS + ((RINGS[-1][0] + 16, DARK),), x, y)


def mul(c, m):
    return (c[0] * m[0] // 255, c[1] * m[1] // 255, c[2] * m[2] // 255, c[3])


def ground_d(x, y, fx, fy):
    """How far a point of the ground is from the fire at (fx, fy)."""
    return math.hypot(x + .5 - fx, (y + .5 - fy) * DEPTH)


def ring_of(d):
    return next((i for i, (r, _) in enumerate(RINGS) if d <= r), len(RINGS))


def ring_light(i):
    return RINGS[i][1] if 0 <= i < len(RINGS) else RINGS[0][1] if i < 0 else DARK


def night(im, light, keep=()):
    """The picture put in the night: each pixel multiplied by `light(x, y)`; the outline and the colours in `keep`
    (what gives light itself) stay as they are."""
    out = im.copy()
    keep = {col(c)[:3] for c in keep}
    for y in range(im.h):
        for x in range(im.w):
            c = im.p[y][x]
            if not c[3] or c[:3] == LINE[:3] or c[:3] in keep:
                continue
            out.p[y][x] = mul(c, light(x, y))
    return out


# ------------------------------------------------------------------------------------------------- the fire
FW, FH = 40, 42                       # a frame of the fire
FCX, FCY = 20, 35                     # the middle of its ring of stones, in the frame
EMBER, EMBER_L, ASH, ASH_D = '#e0402a', '#ff9a3a', '#4a4048', '#2e262e'
FRAMES = 6
# each frame's tongues of flame: (x off the middle, height, lean at the tip, half width at the foot)
TONGUES = (
    ((0, 25, -1.5, 7.0), (-5, 15, -3.0, 4.0), (5, 13, 2.5, 3.8), (-9, 8, -2, 2.4), (8, 9, 2, 2.4)),
    ((0, 27, 1.0, 6.6), (-5, 13, -2.0, 4.0), (5, 16, 3.0, 3.8), (-8, 9, -2, 2.4), (9, 7, 2, 2.2)),
    ((1, 24, 2.5, 7.0), (-6, 16, -3.5, 3.8), (5, 12, 2.0, 4.0), (-9, 7, -1, 2.2), (8, 10, 3, 2.4)),
    ((0, 26, -2.5, 6.8), (-5, 12, -2.5, 4.0), (6, 15, 3.5, 3.6), (-8, 10, -3, 2.4), (9, 8, 1, 2.2)),
    ((-1, 28, 0.5, 6.4), (-6, 15, -2.0, 3.8), (5, 14, 2.0, 4.0), (-9, 8, -2, 2.2), (8, 9, 2, 2.4)),
    ((0, 25, 2.0, 7.0), (-5, 14, -3.0, 4.2), (5, 15, 3.0, 3.6), (-8, 9, -1, 2.4), (9, 8, 3, 2.2)),
)


def _lit(im, pts, m):
    """Pixels already painted, multiplied by a light."""
    for x, y in pts:
        c = im.get(x, y)
        if c[3]:
            im.p[y][x] = mul(c, m)


RING_R = (14.0, 4.8)                      # the ring of stones: half its width and depth


def ring(part):
    """Part of the ring of stones round the fire: 'back' (behind the flames, their faces to the fire, lit), 'sides' (the
    logs' ends rest on them) or 'front' (only their tops catch the light; their faces, turned to us, are in the dark).
    Stones of a few sizes, each with its own outline, the nearer over the farther."""
    im = Img(FW, FH)
    back = part == 'back'
    sizes = (3.4, 4.0, 3.2, 3.8, 3.4, 4.2, 3.2, 3.8, 3.5, 3.9)
    n = len(sizes)
    stones = []
    for i, r in enumerate(sizes):
        a = math.pi * 2 * i / n + .3
        k = math.sin(a)
        if (part == 'back') != (k < -.05) or (part == 'front' and k < .5) or (part == 'sides' and k >= .5):
            continue
        stones.append((FCY + math.sin(a) * RING_R[1], FCX + math.cos(a) * RING_R[0], r, i))
    for sy, sx, r, i in sorted(stones):
        one = Img(FW, FH)
        st = ell(sx, sy - (0 if back else .3), r * (.85 if back else 1), r * (.55 if back else .62))
        shade(one, st, STONE, STONE_L, STONE_D, 1, 1)
        for x, y in st:
            if _hash(x, y, i) < 70:
                one.put(x, y, blend(STONE, STONE_D, .55))
        top = edge(st, 0, -1)
        if back:
            _lit(one, st - top, RINGS[0][1])
            _lit(one, top, RINGS[2][1])
        else:
            low = edge(st, 0, 1)
            _lit(one, top, RINGS[1][1])
            _lit(one, st - top - low, RINGS[2][1])
            _lit(one, low - top, RINGS[3][1])
        im.paste(outline(one))
    return im


def bed(frame):
    """Ash inside the ring, and the embers glowing in it (a few change from frame to frame)."""
    im = Img(FW, FH)
    for x, y in ell(FCX, FCY, RING_R[0] - 2, RING_R[1] - 1):
        im.put(x, y, mul(col(ASH if (x + y) % 3 else ASH_D), RINGS[1][1]))
    for x, y in ell(FCX, FCY - .3, 9, 2.6):
        v = _hash(x, y, frame // 2)
        im.put(x, y, FIRE['y'] if v < 120 else EMBER_L if v < 420 else EMBER if v < 800 else '#7a2418')
    return im


CROSS = (FCX, FCY - 3.0)                  # where the two logs cross, under the flames
LOGS = (((FCX + 13.5, FCY + 2.0), (FCX - 9, FCY - 6.5), 2), ((FCX - 13.5, FCY + 2.0), (FCX + 9, FCY - 6.5), 1))


def logs(front):
    """Two logs crossed in the ring, their near ends towards us on either side (a peak with the flames on it), as the
    world's campfire has them: bark, their tops lit by the flames over them, their faces to us in the dark; burnt black
    towards the middle with glowing cracks in the char; the cut ends showing their rings. `front`: their near halves,
    over the flames' foot; else their far halves, under them. The second log lies over the first."""
    im = Img(FW, FH)
    for a, b, seed in LOGS:
        one = Img(FW, FH)
        body = stroke([a, CROSS] if front else [CROSS, b], 1.7)
        if front:                                                           # (the flames' foot shows between them)
            body = {(x, y) for x, y in body if abs(x + .5 - CROSS[0]) > 4.5}
        for x, y in body:
            one.put(x, y, WOOD_D if _hash(x, y, seed) < 120 else WOOD)
        top = edge(body, 0, -1)
        under = edge(body, 0, 1)
        _lit(one, top, RINGS[0][1])
        paint(one, {(x, y + 1) for x, y in top if (x, y + 1) in body and (x, y + 1) not in under and _hash(x, y, seed) < 700}, mul(col(WOOD_L), RINGS[1][1]))
        _lit(one, body - top, RINGS[2][1] if front else RINGS[1][1])
        _lit(one, under - top, RINGS[3][1] if front else RINGS[2][1])
        for x, y in body:
            k = math.hypot(x + .5 - CROSS[0], (y + .5 - CROSS[1]) * 1.6) / 7
            if k < 1 and (k < .4 or _hash(x, y, seed + 3) < 800 * (1 - k)):    # (burnt towards the middle)
                one.put(x, y, '#2a1a18' if (x, y - 1) in body else '#4a3030')
                if _hash(x, y, seed + 5) < 520 * (1.2 - k):
                    one.put(x, y, FIRE['y'] if _hash(x, y, seed) < 160 else EMBER_L if _hash(x, y, seed) < 560 else EMBER)
        if front:
            ex = a[0] + (1 if a[0] < FCX else -1)
            end = ell(ex, a[1] + .2, 1.5, 1.9)
            paint(one, end, mul(col('#d8b080'), RINGS[2][1]))                # the cut end, its rings
            one.put(int(ex), int(a[1]), mul(col('#a87a4a'), RINGS[2][1]))
        im.paste(outline(one))
    return im


def flames(frame):
    """One body of fire, its tongues each with its own height and lean this frame. A pixel is as hot as the tongue it
    is deepest in; white at the heart, out to deep red at the edges and the tips."""
    im = Img(FW, FH)
    base = FCY - 1
    for y in range(base + 1):
        for x in range(FW):
            heat = 0
            for dx, h, lean, w in TONGUES[frame]:
                t = (base - y + .5) / h
                if t < 0 or t >= 1:
                    continue
                mid = FCX + dx + lean * t ** 1.5
                hw = w * (1 - t) ** .7
                d = abs(x + .5 - mid) / hw
                if d < 1:
                    heat = max(heat, (1 - d) ** .5 * (1 - t ** 1.3 * .85))
            if heat <= .05:
                continue
            c = 'W' if heat > .74 else 'y' if heat > .52 else 'n' if heat > .33 else 'r' if heat > .17 else 'R'
            im.put(x, y, FIRE[c])
    return im


# sparks just over the flames in each frame (the ones that rise far are a layer of their own: sparks())
NEAR_SPARKS = (((13, 11, 'y'), (27, 14, 'W')), ((26, 8, 'y'), (14, 15, 'n')), ((11, 13, 'W'), (29, 11, 'n')),
               ((16, 6, 'y'), (28, 16, 'y')), ((24, 5, 'n'), (12, 10, 'y')), ((29, 9, 'W'), (15, 12, 'n')))


def fire_frame(frame):
    """One frame of the fire, whole: the back stones, the bed of embers, the flames, the logs over their foot, the
    front stones, sparks. The flames and the embers give light; the stones and the logs are lit by them."""
    im = Img(FW, FH)
    im.paste(ring('back'))
    im.paste(outline(bed(frame)))
    im.paste(logs(False))
    im.paste(flames(frame))
    im.paste(ring('sides'))
    im.paste(logs(True))
    im.paste(ring('front'))
    for x, y, k in NEAR_SPARKS[frame]:
        im.put(x, y, FIRE[k])
    return im


def fire():
    """The fire's frames side by side."""
    return strip([fire_frame(f) for f in range(FRAMES)])


# ---------------------------------------------------------------------------------------------- the sparks
SPW, SPH, SPARK_FRAMES = 24, 48, 12        # the sparks' frames: over the flames, going up


def sparks():
    """Sparks going up off the fire and dying: each is born at the flames' tips, rises three or four pixels a frame
    swaying as it goes, from white to yellow to orange to red, and is gone. Four at a time, one after another."""
    frames = []
    trails = []
    for k, (x0, sway, rise, born) in enumerate(((11, 1.6, 3.4, 0), (14, -1.8, 3.8, 3), (9, -1.2, 3.0, 6), (15, 1.4, 3.6, 9))):
        trails.append((x0, sway, rise, born, k))
    for f in range(SPARK_FRAMES):
        im = Img(SPW, SPH)
        for x0, sway, rise, born, k in trails:
            age = (f - born) % SPARK_FRAMES
            if age > 10:
                continue
            y = SPH - 3 - age * rise
            x = x0 + math.sin(age * .8 + k) * sway
            c = 'W' if age < 3 else 'y' if age < 6 else 'n' if age < 9 else 'r'
            xi, yi = round(x), round(y)
            if yi < 1:
                continue
            im.put(xi, yi, FIRE[c])
            if age < 5:                                                    # (a short trail under it while it is hot)
                im.put(round(x0 + math.sin((age - .5) * .8 + k) * sway), yi + 1, FIRE['n' if age < 3 else 'r'])
        frames.append(im)
    return strip(frames)


# ----------------------------------------------------------------------------------------------- the stage
# Everything round the fire, in one picture as big as the clearing: where it all stands is in these numbers. The page
# puts the fire's ring's middle (FX, FY) on the ground line, in the middle of the screen.
SW, SH = 224, 96
FX, FY = 112, 72
HORIZON = FY - 32                           # where the wood stands, far behind: the ground's top
LOG = (FX - 50, FX - 14, FY - 10)           # the log the hero sits on: from x to x, its foot
HERO_AT = (FX - 36, FY - 38)                # the hero's frame's top left (20 x 28, sitting on the log)
FOX_AT = (FX - 47, FY + 3)                  # where the fox sits: the middle of its foot
FROG_AT = (FX + 27, FY - 8)                 # the stone the frog sits on: its foot
HOG_AT = (FX + 22, FY + 11)                 # the hedgehog's foot
HARE_AT = (FX + 46, FY + 3)                 # where the hare sits down (step 2)
LOOK = dict(hair='short', hairc='brown', skin='light', top='cream', pants='grey', cape='red')


def lit(im, ox, foot_y, keep=()):
    """An upright thing, its picture's top left at (ox, ...) on the stage and its foot at `foot_y`, lit by the fire:
    multiplied by the light where it stands, its edge towards the fire a ring nearer and its far edge a ring further.
    The outline and the colours in `keep` (eyes that catch the light) stay as they are."""
    keep = {col(c)[:3] for c in keep}
    xs = [x for row in im.p for x, p in enumerate(row) if p[3]]
    mid = ox + (min(xs) + max(xs) + 1) / 2
    base = ring_of(math.hypot(mid - FX, (foot_y - FY) * DEPTH))
    towards = 1 if FX > mid else -1
    out = im.copy()
    solid = lambda x, y: im.get(x, y)[3] and im.get(x, y)[:3] != LINE[:3]
    for y in range(im.h):
        for x in range(im.w):
            c = im.p[y][x]
            if not c[3] or c[:3] == LINE[:3] or c[:3] in keep:
                continue
            i = base
            if not solid(x + towards, y):
                i -= 1
            elif not solid(x - towards, y):
                i += 1
            out.p[y][x] = mul(c, ring_light(i))
    return out


def shadow(im, cx, cy, w, k=110):
    """A soft shadow on the ground under a thing standing at (cx, cy) `w` wide, thrown away from the fire: see-through
    dark pixels (over the grass or the dirt alike), dithered at its rim."""
    dx, dy = cx - FX, (cy - FY) * DEPTH
    n = math.hypot(dx, dy) or 1
    sx, sy = cx + dx / n * w * .32, cy + dy / n * w * .32 / DEPTH
    core, rim = ell(sx, sy, w * .42, max(1.6, w * .13)), ell(sx, sy, w * .52, max(2.2, w * .17))
    for x, y in rim:
        if (x, y) in core or (x + y) % 2 == 0:
            if 0 <= x < im.w and 0 <= y < im.h and im.p[y][x][3] < k:
                im.p[y][x] = (20, 26, 44, k)


# the creatures: their small pictures, as the Forest shows them (world.halve of the creature cut out of its card)
_CARDS = {}


def mini(cid):
    import build
    from world import cut_out, halve
    if not _CARDS:
        _CARDS.update(build.all_cards())
    art, _, subject = build.draw(cid, _CARDS[cid])
    return halve(cut_out(art, subject))


def hero():
    """The hero (the player's character as js/ui/hero.js draws it, in a plain look with a red cape) sitting on the log,
    facing us: the legs bent at the knees, the boots on the ground before the log. Without the outline."""
    import herodata
    fig = herodata.figure(**LOOK, view='down')
    for y in range(23, 28):
        for x in range(20):
            fig.p[y][x] = (0, 0, 0, 0)
    cloth = herodata.LOOKS['CLOTHS'][LOOK['pants']]
    colours = {'p': cloth[1], 'q': cloth[2], **herodata.boot_colours('leather')}
    for i, row in enumerate(('.....pppppppppp', '.....qqqq..qqqq', '......qq....qq', '.....fff....fff', '.....FFF....FFF')):
        for x, ch in enumerate(row):
            if ch in colours:
                fig.put(x, 23 + i, colours[ch])
    return fig


def seat_log(w):
    """The log the hero sits on: bark, lit along its top, a knot or two, moss on it; its cut end, the rings showing,
    turned to the fire."""
    im = Img(w + 4, 11)
    body = rect(2, 2, w, 8)
    paint(im, body, WOOD)
    paint(im, rect(2, 2, w, 3), WOOD_L)
    paint(im, rect(2, 8, w, 8), WOOD_D)
    paint(im, {(x, y) for x, y in rect(2, 4, w, 7) if _hash(x, y, 4) < 120}, WOOD_D)
    for x in range(6, w - 3, 7):                                            # the bark's ridges
        paint(im, {(x, 5), (x + 1, 5), (x + 3, 6)}, WOOD_DD)
    paint(im, rect(5, 1, 11, 2) | {(7, 0), (9, 0)}, LEAF)                    # moss along its top
    paint(im, {(6, 1), (8, 1)}, LEAF_L)
    end = ell(w + .5, 5, 1.8, 3.6)
    paint(im, end, '#dcb983')
    paint(im, ell(w + .5, 5, 1, 2) - {(w, 5)}, '#b98a56')
    paint(im, ell(2, 5, 1.2, 3.4), WOOD_D)
    return outline(im)


def stick():
    """A green stick held out to the fire, a marshmallow on its end, toasted brown on the side the fire is."""
    im = Img(16, 10)
    for x, y in ((0, 8), (1, 8), (2, 7), (3, 7), (4, 6), (5, 6), (6, 5), (7, 5), (8, 4), (9, 4), (10, 3), (11, 3)):
        im.put(x, y, '#8f6a3a' if x % 3 else '#6b4a26')
    paint(im, rect(12, 1, 14, 3), '#fff6e8')
    paint(im, {(14, 2), (14, 3), (13, 3)}, '#e0a860')
    im.put(12, 1, '#ffffff')
    return outline(im)


def frog_stone():
    """A low stone for the frog to sit on, moss over its top."""
    im = Img(20, 9)
    body = ell(9.5, 5.2, 8.6, 3.6)
    shade(im, body, STONE, STONE_L, STONE_D, 1, 1)
    for x, y in body:
        if _hash(x, y, 6) < 90:
            im.put(x, y, blend(STONE, STONE_D, .5))
    moss = {(x, y) for x, y in body if y <= 3 or (y == 4 and _hash(x, y, 7) < 500)}
    paint(im, moss, LEAF)
    paint(im, {(x, y) for x, y in moss if (x, y - 1) not in body}, LEAF_L)
    return outline(im)


CURLED = check('curled fox', [
    "...............kk.......",
    "..............khdk......",
    ".......kkkkkkkhddk......",
    ".....kkhhhhhhhhOOdk.....",
    "....khhhhhOOOOOhyOOk....",
    "...khhOOOOOOOOOOyOOOk...",
    "..khOOOOOOOOOOdOOkkOOk..",
    "..khOOOOOOOOOOdOOOOwwwkk",
    ".khOOOOOOOOOOOdOOwwwwwck",
    ".khOOOOOOOOOOddwwwwwcck.",
    "khOOOOOOOOOddkkkkkkkkrk.",
    "kOOOOOOdddddwwwwwwwwryrk",
    ".kdddddddddwwccccccrrrk.",
    "..kkkkkkkkkkkkkkkkkkkkk.",
], 24)


def curled_fox():
    """The Ember Fox asleep, in its small picture's colours (creatures_fire.FOX): curled up, its head down on its tail
    towards the fire, an ear up, the flame mark on its forehead, its eye shut; the tail round the front, its white end
    and the ember at its tip by its nose."""
    pal_ = {'k': D, 'O': '#e8762c', 'h': '#f39a52', 'd': '#b8501e', 'w': '#f6ecd8', 'c': '#d0bc9e', 'y': '#ffd24a', 'r': '#e0402a'}
    im = Img(24, len(CURLED))
    im.blit(CURLED, {k: col(v) for k, v in pal_.items()}, 0, 0)
    return im


def zzz():
    """'z's going up off the sleeping fox, one after another, fading."""
    frames = []
    Z = ('xxx', '..x', '.x.', 'x..', 'xxx')
    for f in range(6):
        im = Img(12, 18)
        for k in range(2):
            age = (f + k * 3) % 6
            x, y = 2 + k * 4 + (age // 2) % 2, 12 - age * 2
            c = '#fff1c8' if age < 3 else '#b4b9d8' if age < 5 else None
            if c is None:
                continue
            for j, row in enumerate(Z):
                for i, ch in enumerate(row):
                    if ch == 'x':
                        im.put(x + i, y + j, c)
        frames.append(im)
    return strip(frames)


HARE = dict(H='#d9944a', F='#f2bd72', K='#a8622e', L='#fbe6c0', O='#5a4c56')


def hare_leap(sit):
    """The hare in the air, out of its sitting picture: its own head and ears, forward and a little up, on a body
    stretched long, the hind leg kicked out behind and the front legs reaching forward."""
    im = Img(26, 17)
    body = ell(11, 10.5, 8.6, 3.6) | ell(16.5, 9.5, 4.2, 3.4)
    shade(im, body, HARE['H'], HARE['F'], HARE['K'], 2, 1)
    hind = stroke([(6, 11), (3, 13), (.8, 14.2)], 1.3) | ell(6.5, 11.5, 3, 2.4)
    shade(im, hind, HARE['H'], HARE['F'], HARE['K'])
    paint(im, stroke([(17, 12), (19.5, 14.5), (21.5, 15)], .9), HARE['K'])
    paint(im, stroke([(18, 12), (20.5, 13.8)], .7), HARE['H'])
    paint(im, ell(2.8, 8.8, 1.5, 1.3), HARE['O'])                            # the tail, a grey puff
    for y in range(0, 9):                                                   # the head and ears of the sitting one
        for x in range(5, 18):
            c = sit.p[y][x]
            if c[3] and c[:3] != LINE[:3] and not (x < 8 and y > 5):
                im.put(x + 6, y - 2, c)
    paint(im, ell(20.5, 8.8, 1.6, 1.2), HARE['L'])                          # the cream of its chest
    return outline(fit(im)[0])


def owl_blink(owl):
    """The owl with its eyes shut: the yellow and the pupils gone under a lid, the white round them left."""
    im = owl.copy()
    face, lid, white = hx('#5f86c9'), hx('#2f4f8f'), hx('#f2f6ff')
    for x0 in (5, 9):
        for x in range(x0, x0 + 3):
            im.p[5][x] = white
            im.p[6][x] = lid
            im.p[7][x] = face
    return im


# ------------------------------------------------------------------------------------------------- the trees
# The trees round the clearing, big and near: drawn as bigtrees.py draws the Forest's (lit from the upper left, a dark
# outline), only taller, then put in the night: the moon catching their upper left edges, the fire's light on the side
# of a trunk turned to it, low down.
PINE = ('#1b4d34', '#2a6a45', '#3a8556', '#55a368', '#0f2f20')
BARK = ('#7a4a2a', '#a06a3c', '#4e2e18')
TREE_NIGHT = hx('#26306a')          # darker than the ground's night: what stands against the sky
MOON = hx('#5664b0')                 # its upper left edges
WARM = hx('#8a6a7a')                 # the fire's light on a trunk's side, low down


def tall_pine(seed, tall, half):
    """A tall pine: a long trunk, then tiers of boughs narrowing to a thin spire. Its foot at the bottom middle."""
    rnd = lcg(seed)
    w = int(half * 2) + 8
    im = Img(w, tall + 3)
    cx, foot = w // 2, tall + 1
    body = rect(cx - 2, foot - 34, cx + 1, foot) | rect(cx - 3, foot - 3, cx + 2, foot) | {(cx - 4, foot), (cx + 3, foot)}
    paint(im, body, BARK[0])
    paint(im, {(x, y) for x, y in body if x < cx - 1}, BARK[1])
    paint(im, {(x, y) for x, y in body if x > cx}, BARK[2])
    for y in range(foot - 32, foot - 2, 5):                                  # the bark's grain
        im.put(cx - 1 + (y // 5) % 2, y, '#3a2416')
    tiers = max(4, int((tall - 28) / 13))
    for k in range(tiers):
        t = k / (tiers - 1)
        bottom = foot - 24 - k * (tall - 30) / tiers
        top = bottom - (tall - 30) / tiers * 2.0
        hw = half * (1 - t * .78) + (next(rnd) - .5) * 1.5
        body = poly([(cx + .5, top), (cx - hw, bottom), (cx - hw * .45, bottom - 2), (cx - hw * .2, bottom), (cx + .5, bottom - 1.5),
                     (cx + hw * .25 + 1, bottom), (cx + hw * .5 + 1, bottom - 2), (cx + hw + 1, bottom)])
        paint(im, body, PINE[2])
        paint(im, {(x, y) for x, y in body if x < cx - (y - top) * .16 and (x + y) % 2 == 0}, PINE[3])
        paint(im, {(x, y) for x, y in body if x > cx + 1 + (y - top) * .22}, PINE[1])
        paint(im, {(x, y) for x, y in body if (x, y + 1) not in body}, PINE[0])
        paint(im, {(x, y) for x, y in body if (x, y + 1) not in body and (x, y + 2) not in body and x > cx}, PINE[4])
    paint(im, rect(cx, foot - tall + 1, cx, foot - tall + 5), PINE[2])        # the spire
    return fit(outline(im))[0]


def big_oak(seed, k=1.5, limb=None):
    """An old oak as bigtrees.oak draws it, larger: a broad crown of clumps on a thick trunk spreading into roots.
    `limb` ('left' or 'right'): a long bough out to that side, low under the crown, for an owl to sit on; where on the
    picture the owl's perch is comes back with it."""
    import bigtrees
    rnd = lcg(seed)
    W_, H_ = int(64 * k) + 40, int(72 * k)
    im = Img(W_, H_)
    cx, foot = W_ // 2, H_ - 2
    s = lambda v: v * k
    lean = (next(rnd) - .5) * 2
    body = poly([(cx - s(5), foot - 2), (cx - s(4) + lean, foot - s(28)), (cx + s(4) + lean, foot - s(28)), (cx + s(5), foot - 2)])
    body |= poly([(cx - s(10), foot), (cx - s(5), foot - s(7)), (cx - s(3), foot)]) | poly([(cx + s(10), foot), (cx + s(5), foot - s(7)), (cx + s(3), foot)])
    body |= rect(int(cx - s(5)), foot - 3, int(cx + s(5)), foot)
    body |= stroke([(cx - 1 + lean, foot - s(24)), (cx - s(10), foot - s(35))], 1.6 * k) | stroke([(cx + 1 + lean, foot - s(24)), (cx + s(11), foot - s(33))], 1.5 * k)
    perch = None
    if limb:
        d = 1 if limb == 'right' else -1
        y0 = foot - s(22)
        pts = [(cx + lean, y0), (cx + d * s(12), y0 - s(3)), (cx + d * s(22), y0 - s(4)), (cx + d * s(30), y0 - s(7))]
        body |= stroke(pts[:2], 1.5 * k) | stroke(pts[1:3], 1.1 * k) | stroke(pts[2:], .8 * k)
        perch = (round(cx + d * s(19)), round(y0 - s(4) - 1.1 * k))
    for x, y in body:
        im.put(x, y, BARK[0] if abs(x + .5 - cx - lean) < s(1.5) or y < foot - s(29) else BARK[1] if x < cx + lean else BARK[2])
    paint(im, {(x, y) for x, y in body if (x, y + 1) not in body and y < foot - 4}, BARK[2])
    for x, y in body:                                                        # the bark's furrows
        if _hash(x, y // 3, seed) < 90 and abs(x - cx - lean) < s(4):
            im.put(x, y, '#4e2e18')
    paint(im, ell(cx + s(1), foot - s(15), 1.4, 2.0), '#3a2416')             # a hollow
    parts = []
    for dx, dy, r in ((-17, -40, 9.5), (17, -40, 9.5), (-9, -52, 10.5), (9, -52, 10.5), (0, -58, 9.5), (-21, -32, 7.5),
                      (21, -32, 7.5), (-10, -38, 10.5), (10, -38, 10.5), (0, -44, 11.5)):
        parts.append((cx + s(dx) + (next(rnd) - .5) * 2, foot + s(dy) - s(4) + (next(rnd) - .5) * 2, s(r)))
    if limb:
        d = 1 if limb == 'right' else -1
        for dx, dy, r in ((30, -31, 5.0), (34, -27, 3.8), (26, -34, 4.2)):
            parts.append((cx + d * s(dx), foot + s(dy), s(r)))
    bigtrees._clumps(im, rnd, parts, (LEAF_DD, LEAF_D, LEAF, LEAF_L, LEAF_LL), sun=4)
    im = outline(im)
    if perch:
        return im, perch
    return im, None


def at_night(im, warm_side=None, warm_from=0):
    """A tree put in the night: everything multiplied by the night against the sky, its upper left edges by the moon;
    with `warm_side` ('left' or 'right') the bark on that side below `warm_from` (rows) by the fire's light."""
    out = im.copy()
    for y in range(im.h):
        for x in range(im.w):
            c = im.p[y][x]
            if not c[3] or c[:3] == LINE[:3]:
                continue
            m = TREE_NIGHT
            if im.get(x - 1, y - 1)[:3] == LINE[:3] or im.get(x, y - 1)[:3] == LINE[:3] and (x + y) % 2 == 0:
                m = MOON
            if warm_side and y >= warm_from and c[:3] in {hx(b)[:3] for b in BARK}:
                side = im.get(x + (1 if warm_side == 'right' else -1), y)
                if side[:3] == LINE[:3] or not side[3]:
                    m = WARM
            out.p[y][x] = mul(c, m)
    return out


# the two groups of trees, each on a picture of this size with its feet on the bottom row; ANCHOR is the x of the trunk
# nearest the middle (the page puts it a set way off the middle of the screen, nearer on a narrow one); PERCH is where
# the owl's feet are on the left group's picture
GROUP = (176, 196)
ANCHOR = {'l': 118, 'r': 50}
PERCH = None


def group_left():
    """A tall pine at the back and an old oak in front of it, a long bough of the oak reaching in over the clearing."""
    global PERCH
    im = Img(*GROUP)
    pine = at_night(tall_pine(7, 188, 26), 'right', 150)
    im.paste(pine, 52 - pine.w // 2, GROUP[1] - pine.h)
    oak, perch = big_oak(5, 1.45, 'right')
    oak = at_night(oak, 'right', oak.h - 40)
    ox, oy = ANCHOR['l'] - oak.w // 2, GROUP[1] - oak.h
    im.paste(oak, ox, oy)
    PERCH = (ox + perch[0], oy + perch[1])
    undergrowth(im, ((0, 84), (2, 146), ('stump', 22), (1, 8)))
    return im


def undergrowth(im, items):
    """The Forest's own bushes (bigtrees.forest_bush) and a stump at the trees' feet, in the night."""
    import bigtrees
    from world import stump
    for kind, x in items:
        b = stump(1) if kind == 'stump' else bigtrees.forest_bush(kind)
        b = at_night(fit(b)[0])
        im.paste(b, x - b.w // 2, GROUP[1] - b.h)


def group_right():
    """A tall pine in front, another taller behind it further out, a young one between."""
    im = Img(*GROUP)
    back = at_night(tall_pine(23, 192, 27))
    im.paste(back, 118 - back.w // 2, GROUP[1] - back.h)
    young = at_night(tall_pine(41, 96, 15))
    im.paste(young, 92 - young.w // 2, GROUP[1] - young.h)
    front = at_night(tall_pine(11, 176, 24), 'left', 140)
    im.paste(front, ANCHOR['r'] - front.w // 2, GROUP[1] - front.h)
    undergrowth(im, ((3, 26), (2, 76), (1, 104), (0, 150)))
    return im


# --------------------------------------------------------------------------------------------- the far wood
def _silhouette(im, shapes, body, rim, low):
    """Flat shapes against the sky: one colour, a lighter edge where the moon catches their tops, a darker foot."""
    whole = set()
    for sh in shapes:
        whole |= sh
    paint(im, whole, body)
    paint(im, {(x, y) for x, y in whole if (x - 1, y - 1) not in whole or ((x, y - 1) not in whole and (x + y) % 2 == 0)}, rim)
    return whole


def _pine_shape(cx, foot, tall, half):
    shape = set()
    tiers = max(3, int(tall / 9))
    for k in range(tiers):
        t = k / (tiers - 1)
        bottom = foot - 4 - k * (tall - 6) / tiers
        top = bottom - (tall - 6) / tiers * 2.1
        hw = half * (1 - t * .75)
        shape |= poly([(cx + .5, top), (cx - hw, bottom), (cx + hw + 1, bottom)])
    return shape | rect(int(cx), foot - 5, int(cx), foot)


def _round_shape(cx, foot, tall, half, seed):
    """A broad-leaved tree far off: its crown, and under it the thicket down to the ground (no sky under a crown)."""
    rnd = lcg(seed)
    shape = set()
    for dx, dy, r in ((0, -.62, .55), (-.45, -.45, .45), (.45, -.45, .45), (-.2, -.8, .4), (.25, -.78, .38)):
        shape |= ell(cx + dx * half * 1.6 + (next(rnd) - .5) * 2, foot + dy * tall, r * half * 1.5)
    low = {}
    for x, y in shape:
        low[x] = max(low.get(x, y), y)
    for x, y0 in low.items():
        shape |= {(x, y) for y in range(y0, foot + 1)}
    return shape


def wood_strip(w, h, trees, body, rim, low, seed, under=6):
    """A row of the wood's trees as flat shapes, wrapping round its ends so the strip repeats without a seam; darker
    down towards their feet (dithered), where the moon does not reach."""
    im = Img(w, h)
    shapes = []
    for kind, x, tall, half in trees:
        for off in (-w, 0, w):
            sh = _pine_shape(x + off, h - 1, tall, half) if kind == 'p' else _round_shape(x + off, h - 1, tall, half, seed + x)
            shapes.append({(px_, py_) for px_, py_ in sh if 0 <= px_ < w and 0 <= py_ < h})
    whole = _silhouette(im, shapes, body, rim, low)
    top = min(y for _, y in whole)
    for x, y in whole:
        t = (y - top) / max(1, h - 1 - top)
        if t > .64 or (t > .5 and (x + y) % 2 == 0):                       # (the lower part dark, a checked band above)
            im.put(x, y, low)
    for x in range(w):                                                       # the undergrowth between the trees
        a = 2 * math.pi * x / w                                              # (its bumps wrap round, as the strip does)
        bush = under + 1.6 * math.sin(3 * a + seed) + 1.1 * math.sin(7 * a + 2 * seed) + .8 * math.sin(13 * a + seed / 3)
        for y in range(h - 1 - round(bush), h):
            if (x, y) not in whole and im.p[y][x][3] == 0:
                im.put(x, y, body if y == h - 1 - round(bush) else low)
    return im


def far_wood():
    trees = [('p', 6, 44, 8), ('r', 24, 32, 11), ('p', 40, 52, 9), ('p', 54, 38, 7), ('r', 71, 36, 12), ('p', 89, 48, 8),
             ('r', 107, 30, 10), ('p', 123, 54, 9), ('p', 138, 40, 7), ('r', 155, 34, 11), ('p', 173, 46, 8), ('p', 186, 34, 6)]
    return wood_strip(192, 74, trees, '#141c38', '#1e2850', '#0c1226', 3, under=6)


def mid_wood():
    trees = [('p', 10, 92, 15), ('r', 38, 66, 17), ('p', 62, 104, 16), ('r', 90, 72, 18), ('p', 116, 88, 14), ('p', 140, 98, 16)]
    return wood_strip(160, 108, trees, '#0e1529', '#18213f', '#080c1a', 9, under=8)


# -------------------------------------------------------------------------------------------- the ground and sky
GW, GH = 128, 200


FLOOR = ('#2f5e36', '#244a2c', '#3c7040', '#1f4f2e', '#4a7a3e')      # the wood's floor (woodland.floor's): grass in the shade


def ground():
    """The Forest's floor, in the day's colours (the page multiplies it by the night): the dark grass under the trees,
    broad faint patches, tufts, a few flowers and fallen leaves; darker still at its far edge. It repeats across."""
    base, low, high, tuft_d, tuft_l = FLOOR
    im = Img(GW, GH, base)
    rnd = lcg(77)
    for _ in range(46):
        cx, cy = next(rnd) * GW, next(rnd) * GH
        rx, ry = 6 + next(rnd) * 12, 2.5 + next(rnd) * 4
        c = blend(base, high, .5) if next(rnd) < .45 else blend(base, low, .6)
        for x, y in ell(cx, cy, rx, ry):
            if 0 <= y < GH:
                im.put(x % GW, y, c)
    for _ in range(560):
        x, y = int(next(rnd) * GW), int(next(rnd) * GH)
        c = tuft_d if next(rnd) < .6 else tuft_l
        for qx, qy in ((x, y), (x + 1, y - 1), (x + 2, y)):
            if 0 <= qy < GH:
                im.put(qx % GW, qy, c)
    for _ in range(36):
        x, y = int(next(rnd) * GW), int(next(rnd) * GH)
        c = ('#d89a3c', '#b8622c', '#8a6a3a')[int(next(rnd) * 3)]                 # (fallen leaves)
        im.put(x, y, c)
    for y in range(12):                                                     # the far edge, in the trees' shade
        for x in range(GW):
            if y < 5 or (x + y) % max(2, y - 3) == 0:
                im.p[y][x] = blend(im.p[y][x], '#0f2418', .75 - y * .04)
    return im


SKY = ('#0a0e24', '#0d1229', '#10162f', '#131a36', '#171f3e', '#1b2446', '#1f2a4f')


def sky():
    """The night sky above the wood, one column (it repeats across): deep blue at the top, a little lighter down
    towards the trees. Its foot is on the horizon."""
    im = Img(2, 168)
    im.bands([(i * 24, c) for i, c in enumerate(SKY)])
    return im


def stars(w, h, seed, n, bright=False):
    """Stars on a clear tile (it repeats both ways): most a single pixel, dim or bright, a few with a cross of light.
    `bright`: only crosses (the ones that twinkle)."""
    im = Img(w, h)
    rnd = lcg(seed)
    taken = []
    while len(taken) < n:
        x, y = int(next(rnd) * (w - 4)) + 2, int(next(rnd) * (h - 4)) + 2
        if any(abs(x - a) + abs(y - b) < 9 for a, b in taken):
            continue
        taken.append((x, y))
        kind = next(rnd)
        if bright or kind > .88:
            im.put(x, y, '#fffbe8')
            for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                im.put(x + dx, y + dy, '#7f8ad0' if not bright else '#b8c4ff')
        elif kind > .5:
            im.put(x, y, '#f4f0ff' if kind > .7 else '#ffeab8')
        else:
            im.put(x, y, '#7a86c8')
    return im


# ----------------------------------------------------------------------------------------- the fire's light
LW, LH = 208, 72                              # the light on the ground: its top on the horizon, the fire in its middle


def ground_light():
    """What the ground is multiplied by: the night's deep blue, and the fire's warm pool in rings round it (dithered
    where they meet). The page lays it over the grass and the clearing (multiply); past its edges, the same blue."""
    im = Img(LW, LH, DARK)
    fx, fy = LW / 2, FY - HORIZON
    for y in range(LH):
        for x in range(LW):
            im.p[y][x] = light_at(ground_d(x, y, fx, fy), x, y)
    return im


def glow():
    """The fire's own light, over everything round it (the page adds it, screen, and makes it flicker): a warm halo
    round the flames and a pool on the ground, faint at the edges. As big as the stage."""
    im = Img(SW, SH)
    stops = ((5, hx('#6a3410')), (14, hx('#4e260c')), (23, hx('#3a1c0a')), (34, hx('#281206')), (47, hx('#1a0c04')),
             (60, None))
    for y in range(SH):
        for x in range(SW):
            d = min(ground_d(x, y, FX, FY), math.hypot(x + .5 - FX, (y + .5 - (FY - 13)) * 1.3) * 1.2)
            c = ramp(d, stops, x, y)
            if c:
                im.put(x, y, c)
    return im


# ------------------------------------------------------------------------------------------ the clearing's floor
def floor(things):
    """The clearing round the fire, in the day's colours (the page multiplies it by the light): bare earth worn round
    the fire and where everybody sits, its edge ragged into the grass, pebbles, twigs and a few dry leaves on it; and
    the shadows of what stands on it, thrown away from the fire (see-through, over the earth or the grass). Clear
    elsewhere: the grass under it shows."""
    from world import noise
    im = Img(SW, SH)
    rnd = lcg(55)
    worn = ((FX, FY + 1, 40, 11.5), (FX - 30, FY - 9, 24, 5.5), (FX + 27, FY - 7, 12, 4.5), (FX - 47, FY + 3, 12, 4.5),
            (FX + 24, FY + 10, 14, 4), (FX + 38, FY + 3, 10, 4))

    def wear(x, y):
        """How worn the ground is: over 1 bare earth, between .8 and 1 earth and grass mixed."""
        k = max(1 - ((x + .5 - cx) / rx) ** 2 - ((y + .5 - cy) / ry) ** 2 for cx, cy, rx, ry in worn)
        return k + (noise(x, y, 5, 3) - .5) * .9
    patch = set()
    for y in range(SH):
        for x in range(SW):
            k = wear(x, y)
            if k > .25 or (k > .05 and _hash(x, y, 2) < 1023 * (k - .05) / .2):
                patch.add((x, y))
    for x, y in patch:
        h = _hash(x, y, 3)
        im.put(x, y, DIRT if h < 110 else DIRT_DD if h > 880 else DIRT_D)
    for _ in range(30):                                                      # paler, trodden patches
        cx, cy = FX + (next(rnd) - .5) * 80, FY + (next(rnd) - .5) * 22
        for x, y in ell(cx, cy, 2 + next(rnd) * 5, 1 + next(rnd) * 1.2) & patch:
            if wear(x, y) > .4:
                im.put(x, y, blend(DIRT_D, DIRT, .6))
    for _ in range(50):                                                      # pebbles
        x, y = int(FX + (next(rnd) - .5) * 100), int(FY + (next(rnd) - .5) * 30)
        if (x, y) in patch and (x + 1, y) in patch:
            im.put(x, y, STONE_L)
            im.put(x + 1, y, STONE_D)
    for _ in range(12):                                                      # twigs
        x, y = int(FX + (next(rnd) - .5) * 96), int(FY + (next(rnd) - .5) * 28)
        n, up = 3 + int(next(rnd) * 3), next(rnd) < .5
        for i in range(n):
            q = (x + i, y + (i // 2 if up else -(i // 2)))
            if q in patch:
                im.put(*q, WOOD_D)
    for _ in range(22):                                                      # fallen leaves
        x, y = int(FX + (next(rnd) - .5) * 110), int(FY + (next(rnd) - .5) * 30)
        if (x, y) in patch:
            im.put(x, y, ('#d89a3c', '#b8622c', '#e8c25a')[int(next(rnd) * 3)])
    for _ in range(90):                                                      # grass coming back at its edge
        x, y = int(FX + (next(rnd) - .5) * 120), int(FY + (next(rnd) - .5) * 34)
        k = wear(x, y)
        if .05 < k < .55:
            for qx, qy in ((x, y), (x + 1, y - 1), (x + 2, y)):
                im.put(qx, qy, FLOOR[3] if next(rnd) < .6 else FLOOR[4])
    for cx, cy, w in things:
        shadow(im, cx, cy, w)
    return im


# ----------------------------------------------------------------------------------------------- the stage's things
def placed(stage, im, ox, oy, foot=None, keep=()):
    """Paste a thing lit where it stands (its foot: the picture's bottom unless said)."""
    stage.paste(lit(im, ox, oy + im.h - 1 if foot is None else foot, keep), ox, oy)


def frog():
    return flip(mini('pond_frog'))


def stage_things():
    """The log with the hero on it, a stick held to the fire; the frog on its stone; the hedgehog. (The fox and the hare
    have pictures of their own: they change.)"""
    st = Img(SW, SH)
    lg = seat_log(LOG[1] - LOG[0])
    placed(st, lg, LOG[0] - 2, LOG[2] - lg.h + 1)
    stk = stick()
    hx0, hy0 = HERO_AT
    st.paste(night(stk, lambda x, y: RINGS[1][1]), hx0 + 14, hy0 + 21 - 9)
    man = Img(22, 30)
    man.paste(hero(), 1, 1)
    placed(st, outline(man), hx0 - 1, hy0 - 1, foot=LOG[2])
    ts = frog_stone()
    tx, ty = FROG_AT[0] - ts.w // 2, FROG_AT[1] - ts.h + 1
    placed(st, ts, tx, ty)
    fr = frog()
    placed(st, fr, FROG_AT[0] - fr.w // 2, ty - fr.h + 4, foot=FROG_AT[1], keep=('#ffcf3a',))
    hog = flip(mini('hedgehog'))
    placed(st, hog, HOG_AT[0] - hog.w // 2, HOG_AT[1] - hog.h + 1)
    return st


def bottom_strip(frames, foot):
    """Frames of a thing side by side, each as wide as the widest and as high as the highest, standing on their foot
    in the middle of the bottom row; lit where it stands."""
    w = max(f.w for f in frames)
    h = max(f.h for f in frames)
    out = []
    for f in frames:
        im = Img(w, h)
        im.paste(f, (w - f.w) // 2, h - f.h)
        out.append(im)
    return strip([lit(im, foot[0] - w // 2, foot[1]) for im in out]), (w, h)


def fox():
    sit = mini('ember_fox')
    return bottom_strip([sit, curled_fox()], FOX_AT)


HOP = 5                                       # how high the hare is in the air, between its hops (the page lifts it)


def hare():
    """The hare sitting and in the air, facing the fire, each frame with its shadow on the ground under it (in the air
    the page draws it HOP higher, so there its shadow is drawn that much lower)."""
    sit = mini('cinder_hare')
    frames = [flip(sit), flip(hare_leap(sit))]
    pics, (w, h) = bottom_strip(frames, HARE_AT)
    out = Img(pics.w, h + HOP + 1)
    for f in range(2):
        shade_ = Img(w, h + HOP + 1)
        for x, y in ell(w / 2 - .5 + (1 if f else 0), h - 1 + (HOP if f else 0), w * .42 if f else w * .36, 1.6):
            if 0 <= x < w and 0 <= y < shade_.h:
                shade_.p[y][x] = (20, 26, 44, 110)
        out.paste(shade_, f * w, 0)
    out.paste(pics, 0, 0)
    return out, (w, h)


def owl():
    """The owl on its bough, both frames, in the night (its eyes catch the light and stay bright)."""
    o = mini('storm_owl')
    keep = {hx(c)[:3] for c in ('#f2f6ff', '#ffd24a', '#131a2e')}
    frames = []
    for im in (o, owl_blink(o)):
        n = im.copy()
        for y in range(im.h):
            for x in range(im.w):
                c = im.p[y][x]
                if c[3] and c[:3] != LINE[:3] and c[:3] not in keep:
                    n.p[y][x] = mul(c, TREE_NIGHT if im.get(x - 1, y - 1)[3] and im.get(x - 1, y - 1)[:3] != LINE[:3] else MOON)
        frames.append(n)
    return strip(frames)


# --------------------------------------------------------------------------------------------- the foreground
FG = (72, 46)                                 # each bottom corner's plants: this big, standing on the screen's bottom


def _frond(cx, cy, ang, ln, curl):
    """A fern's frond: a spine arching out from (cx, cy), leaflets on both sides getting smaller to its tip."""
    pts = set()
    x, y, a = cx, cy, ang
    for t in range(ln):
        a += curl
        x, y = x + math.cos(a), y + math.sin(a)
        pts.add((round(x), round(y)))
        leaf = max(0, 3.4 * (1 - t / ln)) + .5
        if t % 2 == 0:
            for side in (-1, 1):
                for u in range(1, int(leaf) + 1):
                    pts.add((round(x + math.cos(a + side * 1.25) * u), round(y + math.sin(a + side * 1.25) * u + u * .3)))
    return pts


def foreground(side):
    """Plants close to us in a bottom corner, out of the fire's light: dark against the dark ground, the moon on their
    upper edges. A bush, ferns arching out of it, blades of grass. `side`: 'l' (they lean in to the right) or 'r'."""
    w, h = FG
    im = Img(w, h)
    rnd = lcg(61 if side == 'l' else 67)
    shape = set()
    for cx, cy, r in ((6, 38, 13), (20, 42, 10), (-2, 26, 11), (30, 47, 8)):             # the bush, in the corner
        shape |= ell(cx + (next(rnd) - .5) * 2, cy, r)
    for ang, ln, curl in ((-1.75, 30, .045), (-1.35, 34, .05), (-.95, 30, .06), (-.6, 27, .07), (-2.1, 22, .03)):
        shape |= _frond(14 + (next(rnd) - .5) * 4, h - 2, ang, ln, curl)
    for k in range(9):                                                                  # grass blades
        x0 = 30 + k * 4 + int(next(rnd) * 3)
        tall = 6 + int(next(rnd) * 9)
        lean = (next(rnd) - .2) * 3
        for i in range(tall):
            shape.add((round(x0 + lean * i / tall), h - 1 - i))
    shape = {(x, y) for x, y in shape if 0 <= x < w and 0 <= y < h}
    paint(im, shape, '#080d19')
    paint(im, {(x, y) for x, y in shape if _hash(x // 2, y // 2, 4) < 260}, '#0b1222')
    paint(im, {(x, y) for x, y in shape if (x - 1, y - 1) not in shape and (x, y - 1) not in shape}, '#1a2440')
    out = outline(im, '#05070f')
    return out if side == 'l' else flip(out)


# ---------------------------------------------------------------------------------------------------- the files
def pictures():
    things = [((LOG[0] + LOG[1]) / 2, LOG[2], LOG[1] - LOG[0] + 6), (FROG_AT[0], FROG_AT[1], 16), (HOG_AT[0], HOG_AT[1], 22),
              (FOX_AT[0], FOX_AT[1], 18)]
    fx, _ = fox()
    hr, _ = hare()
    return {
        'sky': sky(),
        'stars': stars(96, 64, 5, 16),
        'twinkle': stars(84, 76, 9, 4, bright=True),
        'far': far_wood(),
        'mid': mid_wood(),
        'trees-l': group_left(),
        'trees-r': group_right(),
        'ground': ground(),
        'floor': floor(things),
        'light': ground_light(),
        'stage': stage_things(),
        'fire': fire(),
        'sparks': sparks(),
        'glow': glow(),
        'fox': fx,
        'zzz': zzz(),
        'hare': hr,
        'owl': owl(),
        'fg-l': foreground('l'),
        'fg-r': foreground('r'),
    }


def build(sheet_dir=None):
    made = pictures()
    os.makedirs(OUT, exist_ok=True)
    for old in os.listdir(OUT):
        if old.endswith('.png') and old[:-4] not in made:
            os.remove(os.path.join(OUT, old))
    total = 0
    for name, im in made.items():
        path = im.save(os.path.join(OUT, f'{name}.png'))
        total += os.path.getsize(path)
    if sheet_dir:
        os.makedirs(sheet_dir, exist_ok=True)
        for name, im in made.items():
            big = Img(im.w + 8, im.h + 8, '#20243a')
            big.paste(im, 4, 4)
            big.save(os.path.join(sheet_dir, f'{name}.png'), 6 if max(im.w, im.h) < 120 else 4 if max(im.w, im.h) < 240 else 2)
    sizes = ', '.join(f'{n} {im.w}x{im.h}' for n, im in made.items())
    print(f'loading_camp: {len(made)} pictures, {total} bytes: {sizes}; perch {PERCH}')
    return made


if __name__ == '__main__':
    args = sys.argv[1:]
    build(args[args.index('--sheet') + 1] if '--sheet' in args else None)
