"""The Giant's relics (js/game/giantrelics.js; js/data/cards.js, source 'giant'): eight treasure cards the weekly Moss
Giant drops as it falls, drawn as the other treasures are (treasures.py, relics.py): one thing, outlined and shaded from
the upper left, on a backdrop, in its rarity's glow (Heroic coral, Epic violet, Elite silver: T.rarities). The backdrop
is the Giant's own: its Hollow's mossy stones and a floor of moss, in the Giant's colours (tools/art/giant.py).

    giant_tooth       Giant's Tooth (Heroic): a stone fang, point up, a teal rune glowing on it, its root in the moss
    moss_heart        Moss Heart (Heroic): a heart of moss over stone, a green light through a crack, a sprout on top
    earthshaker_club  Earthshaker Club (Heroic): a gnarled club studded with stones, smashed down: the ground cracks
    bramble_beard     Bramble Beard (Epic): a beard of thorny brambles hanging from a broken stone chin, red berries
    war_horn          War Horn (Epic): a curved ivory horn with gold bands and a strap, its call ringing out
    quake_drum        Quake Drum (Epic): a big hide drum, laced, the Giant's rune on its head, the ground shaking
    giant_fist        Giant's Fist (Epic): the Giant's own fist of stone, clenched, moss on its knuckles, a leather wrap
                      round its wrist, the swish of its swing (the Giant's Toenail till 2026-12-26, renamed and redrawn)
    giants_crown      Giant's Crown (Elite): a heavy gold crown of three rough peaks, teal stones, moss over its band

And the small gold crown over a holder's head on the maps (js/ui/world.js setCrown): assets/world/giant-crown.png, 10x7.

Rods (a tooth, a horn, a club) are drawn as round tubes along a line, lit as a cylinder; round things (the heart, the
crown's peaks) as a cushion; the rest by hand, pixel by pixel.

    python3 tools/art/giantrelics.py              a preview only: build/preview/giantrelics.png
    python3 tools/art/giantrelics.py big out.png  every card zoomed 8 times, to draw them by
    python3 tools/art/giantrelics.py write        these cards' pictures and silhouettes (assets/art, assets/sil: what
                                                  tools/art/build.py writes for every card) and the map's crown
(tools/art/build.py draws them with every other card, and the map's crown with them.)
"""
import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)

from px import Img, blend, check, col, hx, lcg, pal, sheet, sparkle  # noqa: E402
from sprite import Sprite  # noqa: E402

ROOT = os.path.normpath(os.path.join(HERE, '..', '..'))
O = hx('#1a1020')                                  # the set's outline

# the Giant's colours (tools/art/giant.py), and the darker stones of its Hollow behind
STONE = [hx(c) for c in ('#2e2934', '#47414c', '#5d5761', '#767076', '#908a8b', '#aca6a2', '#c9c3bb')]
SEAM = hx('#26212b')
MOSS = [hx(c) for c in ('#173a22', '#1f4a2a', '#316a32', '#4a8a38', '#6caa40', '#9cce52', '#c8ec7a')]
RUNE = [hx(c) for c in ('#1f6f66', '#3fc4a8', '#b6ffe6')]
BARK = [hx(c) for c in ('#24160e', '#3a2618', '#5e3c2a', '#7a5238', '#9a6e4c', '#c09068', '#dcb088')]
LEAF = [hx(c) for c in ('#2f7f4c', '#5aa847', '#9ad05a')]
GOLD = [hx(c) for c in ('#4a2e06', '#7a5410', '#a8801c', '#d9a52c', '#ffd24a', '#ffeb8a', '#fff8d0')]
WALL = [hx(c) for c in ('#1c1922', '#26222d', '#322d39', '#3e3846')]
FLOOR = [hx(c) for c in ('#173a22', '#1f4a2a', '#2a5a2e', '#3a7434', '#4a8a38')]
# the rarities' glows (their card frames: T.rarities)
HEROIC, EPIC, ELITE = '#ff6f5e', '#b67cf0', '#dfe6f6'
SPARK = {HEROIC: ('#fff1c8', '#ffb0a0'), EPIC: ('#ffffff', '#d8b0ff'), ELITE: ('#ffffff', '#c8d4f0')}

# toward the light: up and to the left, and out of the picture (a cylinder's middle catches it too)
_l = (-.55, -.62, .56)
LIGHT = tuple(c / math.sqrt(sum(v * v for v in _l)) for c in _l)


def _hash(x, y, seed):
    return ((x * 73856093) ^ (y * 19349663) ^ (seed * 83492791)) % 1000


def lit(n):
    """How much light a surface facing `n` (x, y, z: z out of the picture) catches, 0..1."""
    return max(0.0, n[0] * LIGHT[0] + n[1] * LIGHT[1] + n[2] * LIGHT[2])


def pick(ramp, v, x=0, y=0):
    """A ramp's colour (the darkest first) for a light of 0..1, half-way between two dithered."""
    lv = v * (len(ramp) - 1)
    n = math.floor(lv)
    f = lv - n
    if f > .66 or (f > .4 and (x + y) % 2 == 0):
        n += 1
    return ramp[max(0, min(len(ramp) - 1, n))]


def tube(pts, half, w=48, h=36):
    """A round rod along `pts` (pixel points), `half` its half-width at each: {(x, y): (light, along, across)} for the
    pixels it covers, `along` how far down the line (0 at its first point, 1 a point further...), `across` -1..1 from
    one side to the other (its left, going along). Lit as a cylinder from the upper left."""
    out = {}
    for py in range(h):
        for px_ in range(w):
            x, y = px_ + .5, py + .5
            best = None
            for i in range(len(pts) - 1):
                (ax, ay), (bx, by) = pts[i], pts[i + 1]
                dx, dy = bx - ax, by - ay
                ll = dx * dx + dy * dy
                t = max(0.0, min(1.0, ((x - ax) * dx + (y - ay) * dy) / ll)) if ll else 0.0
                qx, qy = ax + t * dx, ay + t * dy
                r = half[i] + t * (half[i + 1] - half[i])
                d = math.hypot(x - qx, y - qy)
                if d <= r and (best is None or d / r < best[0]):
                    side = 1 if (dx * (y - ay) - dy * (x - ax)) > 0 else -1
                    best = (d / r, (x - qx) / (d or 1), (y - qy) / (d or 1), i + t, side)
            if best:
                s, nx, ny, along, side = best
                out[(px_, py)] = (lit((nx * s, ny * s, math.sqrt(max(0.0, 1 - s * s)))), along, side * s)
    return out


def cushion(m, R=4.0):
    """How much light each pixel of a shape catches, as a cushion lit from the upper left: flat inside, its edge
    falling away over R pixels. {(x, y): 0..1}"""
    outside = set()
    for x, y in m:
        for dx in range(-int(R) - 2, int(R) + 3):
            for dy in range(-int(R) - 2, int(R) + 3):
                if (x + dx, y + dy) not in m:
                    outside.add((x + dx, y + dy))
    rim = [p for p in outside if any((p[0] + dx, p[1] + dy) in m for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)))]
    out = {}
    for x, y in m:
        bx, by = min(rim, key=lambda p: (p[0] - x) ** 2 + (p[1] - y) ** 2)
        d = math.hypot(x - bx, y - by)
        t = max(0.0, 1 - (d - .5) / R)
        gx, gy = (x - bx) / d, (y - by) / d                  # inward
        out[(x, y)] = lit((-gx * t, -gy * t, math.sqrt(max(0.0, 1 - t * t))))
    return out


def area(fn, w=48, h=36):
    """The pixels whose middles `fn(x, y)` takes in."""
    return {(x, y) for y in range(h) for x in range(w) if fn(x + .5, y + .5)}


def poly(pts):
    def inside(x, y):
        hit, j = False, len(pts) - 1
        for i in range(len(pts)):
            (xi, yi), (xj, yj) = pts[i], pts[j]
            if (yi > y) != (yj > y) and x < (xj - xi) * (y - yi) / (yj - yi) + xi:
                hit = not hit
            j = i
        return hit
    return area(inside)


def oval(cx, cy, rx, ry):
    return area(lambda x, y: ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1)


# ------------------------------------------------------------------ the backdrop: the Giant's Hollow

def hollow(seed, glow, floor=28, gx=24, gy=17, gr=23):
    """Big fitted stones of the Hollow's wall, moss on their tops and hanging from their seams, over a floor of moss;
    the rarity's glow round (gx, gy), dithered at its edge, and the corners in shadow."""
    s = Img(48, 36)
    r = lcg(seed)
    pts = [(cx * 11 + 1 + next(r) * 9, cy * 8 + next(r) * 7, next(r)) for cy in range(-1, 5) for cx in range(-1, 6)]
    rims = []
    for y in range(floor):
        for x in range(48):
            (d1, ax, ay, t), (d2, *_) = sorted((math.hypot((x + .5 - a) * .9, y + .5 - b), a, b, t) for a, b, t in pts)[:2]
            if d2 - d1 < 1.0:
                s.put(x, y, SEAM if _hash(x, y, seed) > 300 else WALL[0])
                continue
            toward = (ax - (x + .5)) + (ay - (y + .5))          # toward the stone's upper left
            k = 1 + (1 if t > .7 else 0) - (1 if t < .25 else 0)
            if d2 - d1 < 2.0:
                k += 1 if toward > 0 else -1
                if toward > 0 and ay > y + .5 + 1:
                    rims.append((x, y))                         # its top rim: where moss grows
            s.put(x, y, WALL[max(0, min(3, k))])
            if _hash(x, y, seed + 7) < 30:
                s.put(x, y, WALL[max(0, k - 1)])                # pits in the stone
    for x, y in rims:                                           # moss on the stones' tops
        if _hash(x, y, seed + 3) < 620:
            s.put(x, y, MOSS[1] if _hash(x, y, seed + 4) < 700 else MOSS[2])
    for x0 in range(2, 48, 1):                                  # and hanging from their seams, here and there
        if _hash(x0, 0, seed + 9) < 70:
            ys = [y for y in range(1, floor - 4) if s.p[y][x0] in (SEAM, WALL[0])]
            if ys:
                y0 = ys[_hash(x0, 1, seed) % len(ys)]
                for j in range(2 + _hash(x0, 2, seed) % 3):
                    s.put(x0, y0 + 1 + j, MOSS[1] if j < 2 else MOSS[0])
    for x in range(48):                                         # the floor: moss, a lighter edge, tufts on it
        for y in range(floor, 36):
            hh = _hash(x, y, seed + 1)
            c = FLOOR[3] if y == floor else FLOOR[2]
            if hh < 230:
                c = FLOOR[1]
            elif hh > 900:
                c = FLOOR[4] if y < floor + 3 else FLOOR[3]
            if y > 33 and hh < 500:
                c = FLOOR[1]
            s.put(x, y, c)
        s.put(x, floor - 1, blend(s.p[floor - 1][x], '#000000', .4))   # the wall's foot, in shadow
        if _hash(x, 5, seed + 2) < 160:
            s.put(x, floor - 1, FLOOR[3])                       # a blade of moss up against it
    # the rarity's glow, and the corners darker
    for y in range(36):
        for x in range(48):
            d = math.hypot((x + .5 - gx) * .85, y + .5 - gy) / gr
            if d < 1:
                k = .42 * (1 - d) ** 1.4
                if (x + y) % 2 and d > .66:
                    k *= .5
                s.p[y][x] = col(blend(s.p[y][x], glow, k))
            v = math.hypot((x + .5 - 24) / 24, (y + .5 - 18) / 18)
            if v > .92:
                s.p[y][x] = col(blend(s.p[y][x], '#0c0a10', min(.45, (v - .92) * 1.2)))
    return s


def shadow(s, cx, cy, rx, ry, k=.5):
    """A soft shadow on the floor under a thing."""
    for y in range(36):
        for x in range(48):
            d = ((x + .5 - cx) / rx) ** 2 + ((y + .5 - cy) / ry) ** 2
            if d <= 1:
                s.put(x, y, blend(s.p[y][x], '#08060c', k if d < .55 else k * .55))


def tufts(s, spots, seed=1):
    """Moss tufts standing up off the floor, in front of a thing (x, y: the tuft's foot)."""
    for i, (x, y) in enumerate(spots):
        hgt = 2 + (_hash(x, y, seed + i) % 2)
        s.put(x, y, MOSS[2])
        for j in range(1, hgt + 1):
            s.put(x + (1 if j == hgt and i % 2 else 0), y - j, MOSS[3] if j < hgt else MOSS[4])
        s.put(x - 1, y, MOSS[2])
        s.put(x + 1, y, MOSS[3])


def sparkles(s, glow, spots, dots=()):
    core, arm = SPARK[glow]
    for x, y in spots:
        sparkle(s, x, y, hx(core), hx(arm))
    for x, y in dots:
        s.put(x, y, blend(arm, '#ffffff', .4))


def paint(sp, cells, fn):
    """Puts fn(x, y, info) on a sprite for each of `cells` ({(x, y): info})."""
    for (x, y), info in cells.items():
        c = fn(x, y, info)
        if c is not None:
            sp.img.p[y][x] = col(c)


# ------------------------------------------------------------------ the eight

IVORY = [hx(c) for c in ('#3e3434', '#5e5452', '#83786e', '#a89c8a', '#c8bca6', '#e2d8c2', '#f6eedc', '#fffbf0')]


def tooth():
    """Giant's Tooth: a fang of the Giant's stone, ivory-pale, point up and leaning right, a teal rune glowing on it,
    a crack and a chip, its root in the moss."""
    s = hollow(5101, HEROIC, gx=25, gy=17)
    shadow(s, 24.5, 30.2, 9, 1.8)
    sp = Sprite(ox=0, oy=0)
    pts = [(23.6, 32.5), (23.2, 26), (23.6, 19.5), (25.0, 13), (27.2, 8), (29.4, 4.2)]
    half = [6.4, 6.3, 5.7, 4.4, 2.6, .7]
    cells = tube(pts, half)
    paint(sp, cells, lambda x, y, i: pick(IVORY, min(1, i[0] * 1.08) if y < 27 else i[0] * .8, x, y))
    # its enamel's shine down the lit side, and the root darker where the gum held it
    for (x, y), (v, along, across) in cells.items():
        if -.62 < across < -.38 and 1.1 < along < 4.0 and (x + y) % 3:
            sp.img.p[y][x] = IVORY[7]
        if y >= 27:
            sp.img.p[y][x] = col(blend(sp.img.p[y][x], '#3a4a2a', .3))
    # flecks in its stone, a crack from its right side, and a chip off the edge near its point
    for (x, y), (v, along, across) in cells.items():
        if y < 27 and _hash(x, y, 61) < 45:
            sp.img.p[y][x] = col(pick(IVORY, max(0, v - .22), x, y))
    for x, y in ((28, 14), (27, 15), (27, 16), (26, 17), (26, 18)):
        sp.img.p[y][x] = IVORY[1]
    for x, y in ((27, 14), (26, 16), (25, 17)):
        sp.img.p[y][x] = IVORY[3]
    sp.img.p[9][29] = (0, 0, 0, 0)
    sp.img.p[10][29] = IVORY[3]
    # the rune: carved, glowing teal (the Giant's runes): a stroke with two arms up and two down, the stone round it
    # lit by it
    rune = [(21, 15), (21, 16), (21, 17), (21, 18), (21, 19), (21, 20), (21, 21), (21, 22), (21, 23), (20, 16), (19, 15),
            (22, 16), (23, 15), (20, 21), (19, 22), (22, 21), (23, 22)]
    for x, y in rune:
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            p = (x + dx, y + dy)
            if p in cells and p not in rune:
                sp.img.p[p[1]][p[0]] = col(blend(sp.img.p[p[1]][p[0]], RUNE[1], .35))
    for x, y in rune:
        sp.img.p[y][x] = RUNE[1]
    for x, y in ((21, 17), (21, 18), (21, 19), (21, 20)):
        sp.img.p[y][x] = RUNE[2]
    sp.outline()
    sp.onto(s)
    tufts(s, [(17, 30), (19, 31), (28, 31), (30, 30), (22, 32), (26, 32)], seed=3)
    sparkles(s, HEROIC, [(33, 6), (12, 12), (38, 21)], [(16, 5), (36, 13), (9, 22), (41, 9)])
    return s


HEART = [hx(c) for c in ('#143320', '#1c4528', '#28592c', '#3a7434', '#4f8f3a', '#6dab42', '#93c94e', '#bfe46e')]


def heart():
    """Moss Heart: a heart of stone grown over with moss, lit from the upper left; a crack down it shows a green light
    within; a sprout with two leaves at its top, roots into the floor, stone showing where the moss is thin."""
    s = hollow(5203, HEROIC, gx=24, gy=17)
    shadow(s, 24, 30.4, 9.5, 1.7)
    sp = Sprite(ox=0, oy=0)
    m = oval(18.6, 14.2, 7.4, 7.0) | oval(29.4, 14.2, 7.4, 7.0) | poly([(11.4, 15.6), (36.6, 15.6), (24.6, 30.6), (23.4, 30.6)])
    light = cushion(m, R=5.5)
    for x, y in m:
        v = light[(x, y)]
        h = _hash(x // 2, y // 2, 11) % 100                    # clumps of moss: a step lighter or darker
        v += .09 if h > 70 else -.09 if h < 25 else 0
        sp.img.p[y][x] = col(pick(HEART, max(0, min(1, v)), x, y))
    # stone where the moss is thin: low on its right
    for x, y in ((31, 21), (32, 21), (30, 22), (31, 22), (29, 23), (30, 23), (33, 19), (32, 20)):
        if (x, y) in m:
            sp.img.p[y][x] = STONE[3] if (x + y) % 3 else STONE[2]
    sp.img.p[21][31] = STONE[4]
    # the crack and the light inside: a bright core, the moss beside it lit green
    crack = [(24, 9), (24, 10), (23, 11), (23, 12), (24, 13), (24, 14), (23, 15), (23, 16), (22, 17), (23, 18),
             (23, 19), (24, 20), (24, 21)]
    for x, y in crack:
        for dx in (-2, -1, 1, 2):
            p = (x + dx, y)
            if p in m and p not in crack:
                sp.img.p[y][p[0]] = col(blend(sp.img.p[y][p[0]], '#d8ff8a', .45 if abs(dx) == 1 else .2))
    for x, y in crack:
        sp.img.p[y][x] = hx('#f4ffc8') if 12 <= y <= 18 else hx('#c8f060')
    sp.outline()
    # its sprout: a stem from the notch, two leaves
    for x, y in ((24, 7), (24, 6), (25, 5), (25, 4)):
        sp.img.p[y][x] = LEAF[0]
    for x, y, c in ((22, 4, 1), (23, 4, 2), (21, 3, 1), (22, 3, 2), (26, 3, 1), (27, 3, 2), (27, 2, 1), (28, 2, 2), (26, 4, 0)):
        sp.img.p[y][x] = LEAF[c]
    for x, y in ((24, 8), (23, 7), (25, 7), (23, 6), (24, 5), (26, 5), (26, 6), (24, 4), (20, 3), (21, 2), (22, 2),
                 (23, 3), (20, 4), (21, 4), (23, 5), (22, 5), (26, 2), (27, 1), (28, 1), (29, 2), (29, 1), (28, 3), (27, 4)):
        if not sp.img.p[y][x][3]:
            sp.img.p[y][x] = O
    sp.onto(s)
    # roots down into the moss
    for x, y in ((22, 31), (21, 32), (26, 31), (27, 32), (24, 32), (20, 32)):
        s.put(x, y, BARK[1])
    tufts(s, [(16, 31), (32, 31), (19, 32), (29, 32)], seed=5)
    sparkles(s, HEROIC, [(37, 6), (10, 9), (41, 19)], [(14, 3), (34, 2), (6, 17), (44, 12), (31, 9)])
    return s


def club():
    """Earthshaker Club: a gnarled wooden club, its handle up to the left wrapped in leather, its head smashed down on
    the floor at the right, studded with stones and mossy on top: the floor cracks under it and stones fly."""
    s = hollow(5307, HEROIC, gx=29, gy=17, gr=21)
    # the floor cracked where it struck (dark lines, earth showing at their edges)
    cracks = [(33, 31), (32, 32), (31, 33), (30, 34), (29, 35), (36, 31), (37, 32), (39, 32), (40, 33), (42, 33),
              (43, 34), (34, 32), (35, 33), (35, 34), (36, 35), (28, 30), (27, 30), (25, 31), (24, 31), (22, 32),
              (40, 30), (42, 29), (44, 29), (45, 30)]
    for x, y in cracks:
        s.put(x, y, SEAM)
        s.put(x, y - 1, blend(s.p[y - 1][x], BARK[2], .5))
    shadow(s, 32, 30.3, 9, 1.8, .55)
    sp = Sprite(ox=0, oy=0)
    pts = [(8.0, 5.5), (13, 9.5), (18.5, 14), (23.5, 18), (28.0, 21.2), (32.5, 23.8)]
    half = [2.0, 2.1, 2.3, 3.0, 5.6, 6.8]
    cells = tube(pts, half)
    for bx, by, br in ((36.0, 19.5, 2.6), (29.5, 18.6, 2.2), (38.2, 25.0, 2.2)):     # knobs on its head
        for (x, y), info in tube([(bx, by), (bx + .1, by)], [br, br]).items():
            if (x, y) not in cells:
                cells[(x, y)] = (info[0], 4.6, info[2])
    WOOD = [hx(c) for c in ('#2a1a10', '#46301e', '#6a4a2e', '#8c6640', '#ac8454', '#c8a06a', '#e2c08a')]

    def wood(x, y, i):
        v, along, across = i
        grain = (math.sin(across * 7 + along * 1.3) + 1) / 2
        v = v + (-.12 if grain < .18 else 0)
        return pick(WOOD, min(1, v * 1.12), x, y)
    paint(sp, cells, wood)
    # the handle's leather wrap: bands across it, and a loose end
    for (x, y), (v, along, across) in cells.items():
        if along < 1.55 and (along * 4.3) % 1 < .42:
            sp.img.p[y][x] = col(pick([hx('#46200e'), hx('#6e3218'), hx('#9a4e26'), hx('#c4743e')], v, x, y))
    # knots in the wood
    for cx, cy in ((26, 17), (30, 26)):
        for x, y in ((cx, cy), (cx + 1, cy), (cx, cy + 1)):
            if (x, y) in cells:
                sp.img.p[y][x] = BARK[0]
        if (cx - 1, cy) in cells:
            sp.img.p[cy][cx - 1] = BARK[4]
    # stones driven into its head: grey, lit at their upper left, each in its dark
    for cx, cy in ((33, 19), (37, 24), (29, 23), (34, 28)):
        for x, y in ((cx, cy), (cx + 1, cy), (cx, cy + 1), (cx + 1, cy + 1)):
            if (x, y) in cells:
                sp.img.p[y][x] = STONE[5] if (x, y) == (cx, cy) else STONE[3] if (x - cx) + (y - cy) == 1 else STONE[2]
        for x, y in ((cx + 2, cy), (cx + 2, cy + 1), (cx, cy + 2), (cx + 1, cy + 2)):
            if (x, y) in cells:
                sp.img.p[y][x] = BARK[0]
    # moss on the head's top
    for (x, y), (v, along, across) in cells.items():
        if along > 3.6 and across < -.55 and _hash(x, y, 31) < 760:
            sp.img.p[y][x] = MOSS[3] if v > .7 else MOSS[2]
    sp.outline()
    sp.onto(s)
    # stones flung up by the blow, and dust
    for x, y, big in ((42, 22, 1), (45, 26, 0), (22, 27, 1), (19, 24, 0), (40, 17, 0)):
        if big:
            for dx, dy, c in ((0, 0, STONE[5]), (1, 0, STONE[3]), (0, 1, STONE[3]), (1, 1, STONE[2])):
                s.put(x + dx, y + dy, c)
            for dx, dy in ((-1, 0), (-1, 1), (0, -1), (1, -1), (2, 0), (2, 1), (0, 2), (1, 2)):
                s.put(x + dx, y + dy, O)
        else:
            s.put(x, y, STONE[4])
            for dx, dy in ((-1, 0), (1, 0), (0, -1), (0, 1)):
                s.put(x + dx, y + dy, O)
    for cx, cy, rr in ((24.5, 29.5, 1.6), (41.5, 29, 1.8), (44, 31, 1.2), (21.5, 31, 1.1)):
        for y in range(36):
            for x in range(48):
                d = math.hypot(x + .5 - cx, y + .5 - cy)
                if d <= rr:
                    s.put(x, y, blend(s.p[y][x], '#c8b8a0', .55 if d < rr - .6 else .3))
    # motion: two lines behind the handle's swing
    for x, y in ((4, 9), (5, 10), (6, 11), (3, 12), (4, 13)):
        s.put(x, y, blend(s.p[y][x], '#ffd8c8', .5))
    sparkles(s, HEROIC, [(14, 21), (38, 9)], [(10, 28), (31, 6), (44, 14), (6, 3)])
    return s


BRAMBLE = [hx(c) for c in ('#121c0e', '#1c2c14', '#2a421c', '#3a5a24', '#4e742c', '#668e36', '#84aa44')]
STEM = [hx(c) for c in ('#2a1a10', '#46301e', '#64462a', '#86623a')]


def beard():
    """Bramble Beard: a beard of brambles, as a false beard is drawn: a big mustache curling up at its ends, the hole
    where the mouth was under it, and the beard flowing down to a point; leafy strands, woody thorny stems showing
    through, red berries, pale thorns."""
    s = hollow(5401, EPIC, gx=24, gy=17)
    shadow(s, 24, 31.6, 6, 1.4)
    sp = Sprite(ox=0, oy=0)
    shape = poly([(14.0, 12.0), (34.0, 12.0), (36.4, 16.0), (34.6, 22.0), (29.4, 28.4), (24.0, 32.8), (18.6, 28.4),
                  (13.4, 22.0), (11.6, 16.0)])
    # strands: each a thin round lock, from the top of the shape down toward the point, laid over one another
    locks = []
    for k in range(13):
        f = k / 12
        x0 = 12.4 + f * 23.2
        x1 = 24 + (f - .5) * 4.0
        y1 = 31.6 - abs(f - .5) * 6
        pts = [(x0 + (x1 - x0) * t ** 1.4 + math.sin(t * 4 + k) * .7, 12.5 + (y1 - 12.5) * t) for t in (0, .25, .5, .75, 1)]
        locks.append(pts)
    for k in sorted(range(13), key=lambda k: (k % 3, k)):
        cells = tube(locks[k], [1.9, 1.8, 1.6, 1.2, .8])
        for (x, y), (v, along, across) in cells.items():
            if (x, y) in shape:
                sp.img.p[y][x] = col(pick(BRAMBLE, max(0, min(1, v * 1.15 - (.08 if k % 2 else 0))), x, y))
    for x, y in shape:                                         # anything the locks left
        if not sp.img.p[y][x][3]:
            sp.img.p[y][x] = BRAMBLE[2]
    # woody stems showing through, thorny
    for pts in (((16.5, 15), (19.0, 21), (21.5, 27)), ((31.5, 15), (29.0, 21), (26.5, 27))):
        cells = tube(list(pts), [.7, .7, .6])
        for (x, y), (v, along, across) in cells.items():
            if (x, y) in shape:
                sp.img.p[y][x] = col(pick(STEM, v, x, y))
    # the mouth's hole, under the mustache
    for x, y in oval(24, 14.8, 3.8, 1.6):
        sp.img.p[y][x] = (0, 0, 0, 0)
    # the mustache: thick in the middle, out over the mouth and curling up at its ends; its shadow on the beard
    mus = {}
    for sgn in (-1, 1):
        mus.update(tube([(24 + sgn * .4, 10.2), (24 + sgn * 4.6, 11.4), (24 + sgn * 8.8, 11.8), (24 + sgn * 11.8, 10.6),
                         (24 + sgn * 12.6, 8.6), (24 + sgn * 11.6, 7.2), (24 + sgn * 10.2, 7.6), (24 + sgn * 10.3, 8.8)],
                        [2.4, 2.4, 2.1, 1.6, 1.2, 1.0, .8, .6]))
    for (x, y) in mus:
        if (x, y + 1) not in mus and (x, y + 1) in shape and sp.img.p[y + 1][x][3]:
            sp.img.p[y + 1][x] = BRAMBLE[0]
    for (x, y), (v, along, across) in mus.items():
        sp.img.p[y][x] = col(pick(BRAMBLE[1:], min(1, v * 1.22), x, y))
    sp.outline()
    # thorns: pale points off the edges
    for x, y in ((10, 15), (38, 15), (11, 20), (37, 20), (13, 24), (35, 24), (17, 28), (31, 28), (21, 31), (27, 31),
                 (10, 6), (38, 6), (15, 8), (33, 8)):
        if sp.img.p[y][x] == O:
            sp.img.p[y][x] = hx('#efe4c4')
    for x, y in ((16, 18), (31, 19), (20, 23), (27, 22)):
        sp.img.p[y][x] = hx('#d8ccb0')
    # leaves
    for x, y in ((18, 18), (28, 17), (23, 22), (16, 23), (30, 24), (13, 16), (34, 16), (24, 27), (20, 9), (27, 9)):
        for dx, dy, c in ((0, 0, LEAF[2]), (1, 0, LEAF[1]), (0, 1, LEAF[1]), (1, 1, LEAF[0])):
            sp.img.p[y + dy][x + dx] = c
    # berries: red, lit at their top left
    for x, y in ((21, 19), (26, 20), (24, 24), (31, 21), (16, 20), (20, 26), (28, 26)):
        sp.img.p[y][x] = hx('#ff8a7a')
        sp.img.p[y][x + 1] = hx('#c8283a')
        sp.img.p[y + 1][x] = hx('#c8283a')
        sp.img.p[y + 1][x + 1] = hx('#6a0e1c')
    sp.onto(s)
    sparkles(s, EPIC, [(42, 7), (5, 9), (42, 26)], [(8, 26), (44, 18), (3, 17), (30, 33), (24, 3), (16, 3)])
    return s


HORN = [hx(c) for c in ('#46322a', '#6a5040', '#90745a', '#b49a76', '#d4bf98', '#ecdcb8', '#fbf2dc')]
HORN_TIP = [hx(c) for c in ('#24160e', '#3a2618', '#563826', '#744e34', '#8e6644')]
LEATHER = [hx(c) for c in ('#46200e', '#6e3218', '#9a4e26', '#c4743e')]


def horn():
    """War Horn: a curved horn, ivory going dark at its mouthpiece, three gold bands, a leather strap slung under it;
    its call rings out of the bell in violet rings."""
    s = hollow(5503, EPIC, gx=26, gy=17)
    shadow(s, 24, 31, 12, 1.6)
    sp = Sprite(ox=0, oy=0)
    pts = [(6.0, 22.5), (10.0, 25.6), (15.5, 26.6), (21.5, 25.2), (27.0, 21.6), (31.6, 16.8), (35.0, 11.5)]
    half = [1.2, 1.7, 2.4, 3.3, 4.2, 5.2, 6.1]
    # the strap first: it hangs under the horn, from the band by the mouthpiece to the one by the bell
    strap = tube([(11.5, 27.5), (15, 31.0), (21, 32.2), (27, 30.6), (30.5, 26.0)], [.9, 1.0, 1.0, 1.0, .9])
    for (x, y), (v, along, across) in strap.items():
        sp.img.p[y][x] = col(pick(LEATHER, v, x, y))
    for x, y in ((21, 32), (20, 32)):                          # its buckle
        sp.img.p[y][x] = GOLD[4]
    cells = tube(pts, half)

    def ivory(x, y, i):
        v, along, across = i
        if along < 1.25:
            return pick(HORN_TIP, v, x, y)
        if along < 1.7:
            return blend(pick(HORN_TIP, v, x, y), pick(HORN, v, x, y), (along - 1.25) / .45)
        rings = (math.sin(along * 9.5) + 1) / 2                 # the horn's growth rings
        return pick(HORN, max(0, min(1, v * 1.06 - (.07 if rings < .2 else 0))), x, y)
    paint(sp, cells, ivory)
    for at in (1.7, 3.55, 5.35):                               # the gold bands
        for (x, y), (v, along, across) in cells.items():
            if abs(along - at) < .2 + at * .02:
                sp.img.p[y][x] = col(pick(GOLD[1:], v, x, y))
    sp.outline()
    # the bell's mouth: an oval across the end, its rim gold and lit, the dark inside it
    cx, cy = 35.6, 10.8
    ang = math.atan2(-5.3, 3.4)
    ux, uy = math.cos(ang), math.sin(ang)                     # along the horn at its end
    for y in range(36):
        for x in range(48):
            px_, py_ = x + .5 - cx, y + .5 - cy
            a = px_ * ux + py_ * uy                           # along
            b = -px_ * uy + py_ * ux                          # across
            d = (a / 2.4) ** 2 + (b / 6.4) ** 2
            if d <= 1:
                inner = (a / 1.3) ** 2 + (b / 5.0) ** 2 <= 1
                sp.img.p[y][x] = (hx('#140c10') if b > 1 else hx('#2a1a1a')) if inner else (GOLD[5] if b < -1.5 else GOLD[3] if b < 2 else GOLD[2])
            elif d <= 1.45 and not sp.img.p[y][x][3]:
                sp.img.p[y][x] = O
    sp.onto(s)
    # its call: rings going out of the bell, broken and fading
    for rr, k in ((4.0, .9), (7.0, .7), (10.0, .45)):
        for t in range(-14, 15):
            a = ang + t * .07
            x, y = cx + 2 + math.cos(a) * rr, cy - 1 + math.sin(a) * rr
            if (t + int(rr)) % 5 != 0:
                xi, yi = int(x), int(y)
                if 0 <= xi < 48 and 0 <= yi < 36 and not (sp.img.p[yi][xi][3]):
                    s.put(xi, yi, blend(s.p[yi][xi], '#f6ecff', k))
    sparkles(s, EPIC, [(10, 6), (44, 22), (6, 16)], [(16, 3), (25, 7), (43, 30), (3, 27)])
    return s


HIDE = [hx(c) for c in ('#6a5a40', '#8e7c5a', '#b4a07a', '#d2c098', '#e8dab6', '#f8f0d8')]
ROPE = [hx(c) for c in ('#7a6440', '#b09868', '#dcc89a', '#f4e8c4')]


DRUM = [hx(c) for c in ('#2e1410', '#4a1e16', '#6a2a1c', '#8a3a24', '#a85232', '#c46e44')]
HOOP = [hx(c) for c in ('#1e120c', '#3a2618', '#5e3c2a', '#8a5e44')]


def drum():
    """Quake Drum: a big drum, its body of red-brown staves between two dark hoops, cream cords laced zigzag between
    them, its hide head lit at the upper left with the Giant's rune painted on it, a beater laid across it; the floor
    shakes round it, stones hopping."""
    s = hollow(5607, EPIC, gx=24, gy=17)
    for rx, ry, k in ((15.5, 3.0, .35), (19.5, 4.0, .22)):    # rings of shaken moss on the floor round it
        for y in range(27, 36):
            for x in range(48):
                d = math.hypot((x + .5 - 24) / rx, (y + .5 - 29.6) / ry)
                if abs(d - 1) < .09 and (x // 2) % 3:
                    s.put(x, y, blend(s.p[y][x], '#d8ffb0', k))
    shadow(s, 24, 30.3, 12.5, 2.0, .55)
    sp = Sprite(ox=0, oy=0)
    cx, top, bot, rx, ry = 24.0, 10.5, 26.0, 11.5, 4.0
    curve = lambda x: ry * math.sqrt(max(0, 1 - ((x - cx) / rx) ** 2))
    body = area(lambda x, y: abs(x - cx) <= rx and top <= y <= bot + curve(x))
    # how lit a column is, 0 (its shaded right) to 4 (its lit left side)
    level = lambda x: 4 if (x + .5 - cx) / rx < -.55 else 3 if (x + .5 - cx) / rx < -.1 else 2 if (x + .5 - cx) / rx < .35 else 1 if (x + .5 - cx) / rx < .75 else 0
    for x, y in body:
        n = level(x)
        dy = y + .5 - top - curve(x + .5)                     # below the head's front rim
        db = bot + curve(x + .5) - (y + .5)                   # above the bottom edge
        if dy < 2.8:                                          # the top hoop
            c = HOOP[min(3, n // 2 + (1 if 1.2 < dy < 2.0 else 0))]
        elif db < 2.6:                                        # the bottom hoop
            c = HOOP[min(3, n // 2 + (1 if 1.6 < db < 2.4 else 0))]
        else:
            c = DRUM[min(5, n + 1)]
            if x % 4 == 2:
                c = DRUM[max(0, n)]                           # the staves' joints
        sp.img.p[y][x] = col(c)
    # the cords: straight lines, top hoop to bottom hoop and back, lit on the left of the drum
    xs = [cx - rx + 1.2 + i * 5.3 for i in range(5)]
    for a in xs:
        for x0, x1, down in ((a, a + 2.65, True), (a + 2.65, a + 5.3, False)):
            y0 = top + curve(x0) + 3.2 if down else bot + curve(x0) - 3.0
            y1 = bot + curve(x1) - 3.0 if down else top + curve(x1) + 3.2
            n = int(abs(y1 - y0) * 2) + 1
            for j in range(n + 1):
                x, y = x0 + (x1 - x0) * j / n, y0 + (y1 - y0) * j / n
                xi, yi = int(x), int(y)
                if (xi, yi) in body and abs(xi + .5 - cx) < rx - .9:
                    sp.img.p[yi][xi] = col(ROPE[min(3, level(xi) * 3 // 4 + 1)] if level(xi) else ROPE[0])
    # the head: the top oval of hide, lit at its upper left, the rune painted on it
    head = oval(cx, top, rx - .4, ry - .3)
    for x, y in head:
        u, w = (x + .5 - cx) / rx, (y + .5 - top) / ry
        v = .78 - u * .32 - w * .25
        sp.img.p[y][x] = col(pick(HIDE, max(0, min(1, v)), x, y))
    for x, y in ((24, 8), (24, 9), (24, 10), (24, 11), (24, 12), (22, 8), (23, 9), (26, 8), (25, 9), (21, 10), (27, 10), (20, 11), (28, 11)):
        sp.img.p[y][x] = RUNE[1] if (x, y) not in ((24, 9), (24, 10)) else RUNE[2]
    sp.outline()
    for x in range(int(cx - rx) + 1, int(cx + rx)):           # the head's rim: a dark line round its front
        y = int(top + curve(x + .5) + .2)
        if (x, y) in body:
            sp.img.p[y][x] = HOOP[0]
    sp.onto(s)
    # a beater laid across the head: a stick, its knob wrapped in moss
    stick = tube([(31, 4.5), (25, 8.5), (19.5, 12.0)], [.9, .9, .9])
    knob = tube([(32.6, 3.4), (33.0, 3.2)], [2.0, 2.0])
    beater = Sprite(ox=0, oy=0)
    for (x, y), (v, along, across) in stick.items():
        beater.img.p[y][x] = col(pick(BARK[3:], v, x, y))
    for (x, y), (v, along, across) in knob.items():
        beater.img.p[y][x] = col(pick(MOSS[2:], v, x, y))
    beater.outline()
    beater.onto(s)
    # it shakes: strokes at its sides, and stones hopping off the floor
    for x, y in ((9, 14), (8, 15), (8, 16), (9, 17), (38, 14), (39, 15), (39, 16), (38, 17), (6, 20), (5, 21), (5, 22),
                 (41, 20), (42, 21), (42, 22)):
        s.put(x, y, blend(s.p[y][x], '#f4ecff', .8))
    for x, y in ((5, 27), (43, 26), (10, 25)):
        s.put(x, y, STONE[4])
        for dx, dy in ((-1, 0), (1, 0), (0, -1), (0, 1)):
            s.put(x + dx, y + dy, O)
        s.put(x, y + 3, blend(s.p[y + 3][x], '#000000', .4))
    sparkles(s, EPIC, [(42, 6), (5, 8)], [(14, 3), (36, 2), (45, 13), (2, 18)])
    return s


LEATHER = [hx(c) for c in ('#46200e', '#6e3218', '#9a4e26', '#c4743e', '#dc9a5c')]


def fist():
    """Giant's Fist (the Giant's Toenail till 2026-12-26: the owner asked for a new name and picture, and picked this of
    four): the Giant's own fist of stone, broken off as it fell, raised and clenched: four fingers curled,
    the thumb across them, moss grown on its knuckles; a leather wrap round its wrist, as a fighter's; a swish of its
    swing behind it."""
    s = hollow(6203, EPIC, gx=24, gy=16)
    shadow(s, 24, 30.8, 10, 1.7)
    sp = Sprite(ox=0, oy=0)
    put = lambda x, y, c: sp.img.p[y].__setitem__(x, col(c))
    # the wrist, then the palm's heel, the fingers over it, the thumb over them
    wrist = tube([(24.0, 21.0), (24.0, 31.2)], [6.2, 6.6])
    for (x, y), (v, along, across) in wrist.items():
        put(x, y, pick(STONE, min(1, v * 1.08), x, y))
    palm = poly([(13.4, 12.0), (34.8, 12.0), (34.4, 19.6), (32.0, 23.4), (16.0, 23.4), (13.2, 19.8)])
    pl = cushion(palm, R=3.5)
    for x, y in palm:
        put(x, y, pick(STONE, min(1, pl[(x, y)] * 1.1), x, y))
    fingers = [(16.3, 7.4), (21.1, 5.9), (25.9, 6.4), (30.7, 8.0)]
    fcells = {}
    for i, (fx, top) in enumerate(fingers):
        cells = tube([(fx, top + 2.4), (fx + .1, 15.4)], [2.55, 2.45])
        for (x, y), info in cells.items():
            fcells[(x, y)] = (i, info)
    for (x, y), (i, (v, along, across)) in fcells.items():
        put(x, y, pick(STONE, min(1, v * 1.12), x, y))
    # creases between the fingers, and across each at its joint
    for (x, y), (i, info) in fcells.items():
        r = fcells.get((x + 1, y))
        if r is not None and r[0] != i:
            put(x, y, STONE[0])
    for i, (fx, top) in enumerate(fingers):
        jy = int(top + 6.6)
        for (x, y), (j, (v, along, across)) in fcells.items():
            if j == i and y > jy:                          # the fingertips under the joint, curled away: darker
                put(x, y, pick(STONE, max(0, min(1, v * 1.12 - .16)), x, y))
        for x in range(int(fx - 1.5), int(fx + 1.6)):
            if fcells.get((x, jy), (None,))[0] == i:
                put(x, jy, STONE[1])
    # the thumb: across the first two fingers, its nail at its tip
    thumb = tube([(12.6, 19.6), (17.0, 17.8), (24.6, 16.4)], [2.6, 2.7, 2.3])
    for (x, y), (v, along, across) in thumb.items():
        put(x, y, pick(STONE, min(1, v * 1.15 + .04), x, y))
    for (x, y) in thumb:                                   # its shadow on the fingers under it
        if (x, y + 1) not in thumb and (x, y + 1) in fcells:
            put(x, y + 1, STONE[1])
    for x, y, c in ((23, 15, STONE[6]), (24, 15, STONE[5]), (22, 15, STONE[5]), (23, 16, STONE[5]), (24, 16, STONE[4]),
                    (25, 16, STONE[3]), (22, 16, STONE[4])):
        put(x, y, c)
    # the leather wrap round the wrist: bands, lit as the wrist is
    for (x, y), (v, along, across) in wrist.items():
        yy = y + .5 + across * 1.2
        if 24.0 < yy < 29.4:
            band = (yy - 24.0) % 1.8 < .45
            put(x, y, pick(LEATHER, max(0, min(1, v * 1.05 - (.28 if band else 0))), x, y))
    # cracks in the stone
    for x, y in ((31, 18), (30, 19), (30, 20), (29, 21), (17, 21), (18, 22)):
        put(x, y, STONE[1])
    # moss grown over two of its knuckles, in a clump, and in the creases by them
    clump = oval(22.4, 6.4, 4.6, 1.9) | oval(18.8, 8.0, 2.2, 1.4) | oval(26.8, 7.4, 2.2, 1.3)
    clump = {p for p in clump if p in fcells or (p[0], p[1] + 1) in fcells}
    cl = cushion(clump, R=1.6) if clump else {}
    for x, y in clump:
        v = cl[(x, y)] + (.1 if _hash(x, y, 47) > 700 else -.12 if _hash(x, y, 47) < 250 else 0)
        put(x, y, pick(MOSS[1:6], max(0, min(1, v)), x, y))
    for x, y in ((18, 9), (18, 10), (23, 9), (28, 9), (14, 21), (15, 21)):
        if sp.img.p[y][x][3]:
            put(x, y, MOSS[2] if y > 9 else MOSS[3])
    sp.outline()
    sp.onto(s)
    # the swish of its swing: short strokes round its upper left
    for rr, a0, a1, k in ((14.2, 196, 226, .9), (16.6, 200, 222, .7), (12.4, 236, 252, .55)):
        for t in range(0, 40):
            a = math.radians(a0 + (a1 - a0) * t / 39)
            xi, yi = int(25 + math.cos(a) * rr), int(17 + math.sin(a) * rr)
            if 0 <= xi < 48 and 0 <= yi < 28 and not sp.img.p[yi][xi][3]:
                s.put(xi, yi, blend(s.p[yi][xi], '#f6ecff', k))
    tufts(s, [(13, 31), (16, 32), (32, 32), (35, 31), (20, 33), (28, 33)], seed=19)
    sparkles(s, EPIC, [(41, 7), (42, 22)], [(44, 14), (37, 2), (4, 27), (40, 30)])
    return s



TEAL = [hx(c) for c in ('#0e3a3a', '#1f6f66', '#3fc4a8', '#b6ffe6')]


def crown():
    """Giant's Crown: a heavy crown of gold, three rough peaks like the Giant's stones (the middle one tallest) and two
    small ones between, teal stones set in them and along its band, moss hanging over the band's lower edge; in the
    silver light of an Elite thing, sitting on the moss."""
    s = hollow(5811, ELITE, gx=24, gy=17)
    shadow(s, 24, 30.4, 13, 1.8)
    sp = Sprite(ox=0, oy=0)
    peaks = poly([(10.6, 19.5), (11.2, 11.0), (13.6, 8.0), (16.2, 11.6), (17.4, 15.2), (19.2, 12.6), (20.6, 15.0),
                  (22.0, 6.4), (24.4, 2.8), (26.8, 6.8), (28.0, 15.0), (29.4, 12.6), (31.0, 15.2), (32.2, 11.4),
                  (34.6, 8.2), (37.0, 11.2), (37.4, 19.5)])
    band = area(lambda x, y: 10.4 <= x <= 37.6 and 18.5 <= y <= 26.6 + 2.2 * math.sqrt(max(0, 1 - ((x - 24) / 13.6) ** 2)))
    light = cushion(peaks, R=3.2)
    for x, y in peaks:
        sp.img.p[y][x] = col(pick(GOLD[1:], light[(x, y)], x, y))
    for x, y in band:
        u = (x + .5 - 24) / 13.8
        v = lit((u, -.2 if y < 21 else .1, math.sqrt(max(0, 1 - u * u))))
        sp.img.p[y][x] = col(pick(GOLD, min(1, v * 1.08), x, y))
    for x in range(11, 38):                                    # the band's top and bottom edges, a step darker
        sp.img.p[18][x] = GOLD[2] if sp.img.p[18][x][3] else sp.img.p[18][x]
        sp.img.p[19][x] = GOLD[5] if 13 <= x <= 22 else GOLD[4] if x < 31 else GOLD[3]
    # the stones: a big one in the middle peak, small ones in the others, a row along the band
    def gem(x, y, big=False):
        cells = [(x, y), (x + 1, y), (x, y + 1), (x + 1, y + 1)] + ([(x, y + 2), (x + 1, y + 2)] if big else [])
        for i, (gx_, gy_) in enumerate(cells):
            sp.img.p[gy_][gx_] = TEAL[3] if i == 0 else TEAL[2] if i in (1, 2) else TEAL[1]
        for gx_, gy_ in [(x - 1, y + j) for j in range(3 if big else 2)] + [(x + 2, y + j) for j in range(3 if big else 2)] + [(x, y - 1), (x + 1, y - 1), (x, y + (3 if big else 2)), (x + 1, y + (3 if big else 2))]:
            sp.img.p[gy_][gx_] = GOLD[1]
    gem(23, 9, big=True)
    gem(13, 12)
    gem(33, 12)
    for gx_ in (14, 20, 26, 32):
        gem(gx_, 22)
    # rough marks on the peaks: chips and seams, as the Giant's stones have
    for x, y in ((25, 6), (26, 8), (15, 10), (35, 10), (21, 14), (28, 14)):
        if sp.img.p[y][x][3]:
            sp.img.p[y][x] = GOLD[2]
    sp.outline()
    # moss over the band's lower edge, hanging in strands
    for x in range(11, 38):
        u = (x + .5 - 24) / 13.6
        yb = int(26.6 + 2.2 * math.sqrt(max(0, 1 - u * u)))
        hh = _hash(x, 0, 51)
        if hh < 640:
            sp.img.p[yb][x] = MOSS[3] if hh < 300 else MOSS[2]
            sp.img.p[yb - 1][x] = MOSS[4] if hh < 200 else sp.img.p[yb - 1][x]
            if hh < 120:
                sp.img.p[yb + 1][x] = MOSS[2]
                if not sp.img.p[yb + 2][x][3] or sp.img.p[yb + 2][x] == O:
                    sp.img.p[yb + 2][x] = O
    # ivy wound round the band: a stem in a wave, its leaves in pairs
    for x in range(11, 38):
        y = int(round(23.2 + 2.0 * math.sin((x - 11) / 26 * math.pi * 2.0 + .6)))
        if sp.img.p[y][x][3] and sp.img.p[y][x] != O:
            sp.img.p[y][x] = LEAF[0]
            if x % 5 == 1:
                for dx, dy, c in ((0, -1, LEAF[2]), (1, -1, LEAF[1]), (0, 1, LEAF[1]), (-1, 1, LEAF[0])):
                    if sp.img.p[y + dy][x + dx][3] and sp.img.p[y + dy][x + dx] != O:
                        sp.img.p[y + dy][x + dx] = c
    for x, y, c in ((12, 9, LEAF[1]), (11, 9, LEAF[2]), (12, 8, LEAF[0]), (36, 9, LEAF[1]), (37, 10, LEAF[2])):
        sp.img.p[y][x] = c
    sp.onto(s)
    sparkles(s, ELITE, [(24, 1), (7, 8), (41, 7), (43, 22)], [(4, 16), (19, 3), (31, 2), (6, 26), (44, 30)])
    return s


CARDS = {'giant_tooth': tooth, 'moss_heart': heart, 'earthshaker_club': club, 'bramble_beard': beard,
         'war_horn': horn, 'quake_drum': drum, 'giant_fist': fist, 'giants_crown': crown}


# ------------------------------------------------------------------ the crown over a holder's head on the maps

# o the outline; Y y g the gold, light to dark (lit from the left); t the teal stone in its middle
MAP_CROWN = check('map crown', [
    ".o..oo..o.",
    "oYooYyooyo",
    "oYyoYyyoyo",
    "oYyyyyyyyo",
    "oYyyttyygo",
    "oggggggggo",
    ".oooooooo.",
], 10)
MAP_COLOURS = pal(o='#1a1020', Y='#fff1a0', y='#ffd24a', g='#c98e1e', t='#3fc4a8')


def map_crown():
    img = Img(10, 7)
    img.blit(MAP_CROWN, MAP_COLOURS, 0, 0)
    return img


def save_crown(root=ROOT):
    path = os.path.join(root, 'assets', 'world', 'giant-crown.png')
    map_crown().save(path)
    return path


# ------------------------------------------------------------------ previews

def _zoom(img, k):
    out = Img(img.w * k, img.h * k)
    for y in range(img.h):
        for x in range(img.w):
            for dy in range(k):
                out.p[y * k + dy][x * k:(x + 1) * k] = [img.p[y][x]] * k
    return out


def big(path):
    """Every card zoomed 8 times, two a row, and the map's crown at 8 times under them."""
    pics = [fn() for fn in CARDS.values()]
    out = Img(48 * 8 * 2 + 12, (36 * 8 + 12) * 4 + 7 * 8 + 12, '#2a2a3a')
    for i, p in enumerate(pics):
        out.paste(_zoom(p, 8), (i % 2) * (48 * 8 + 12), (i // 2) * (36 * 8 + 12))
    out.paste(_zoom(map_crown(), 8), 0, (36 * 8 + 12) * 4)
    out.save(path)
    print(f'wrote {path}')


def write():
    """These cards' pictures and silhouettes, as tools/art/build.py writes them (its draw: the silhouette from what the
    picture's sprites cover), and the map's crown."""
    import build
    for cid, fn in CARDS.items():
        art, sil, _ = build.draw(cid, fn)
        art.save(os.path.join(ROOT, 'assets', 'art', f'{cid}.png'))
        sil.save(os.path.join(ROOT, 'assets', 'sil', f'{cid}.png'))
        print(f'wrote assets/art/{cid}.png, assets/sil/{cid}.png')
    print(f'wrote {os.path.relpath(save_crown(), ROOT)}')


def main():
    if len(sys.argv) > 2 and sys.argv[1] == 'big':
        big(sys.argv[2])
        return
    if len(sys.argv) > 1 and sys.argv[1] == 'write':
        write()
        return
    pics = []
    for cid, fn in CARDS.items():
        img = fn()
        if (img.w, img.h) != (48, 36) or not img.opaque():
            sys.exit(f'{cid}: picture must be 48x36 and fully opaque')
        pics.append(img)
    out = os.path.join(ROOT, 'build', 'preview', 'giantrelics.png')
    os.makedirs(os.path.dirname(out), exist_ok=True)
    sheet(pics, 4, labels=list(CARDS)).save(out, 6)
    print(f'preview {out} (the cards themselves: python3 tools/art/build.py, or python3 tools/art/giantrelics.py write)')


if __name__ == '__main__':
    main()
