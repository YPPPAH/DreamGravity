"""The Drying shed window's shed: the River map's drying shed (river_props.py shed()) drawn large, as furnace.py draws the
Mountains' smelter.

A roof of wooden shingles on two posts over an open front, a back wall of dark upright planks; two racks across it, wood
drying on them, its cut ends to the front (bark round, rings, the pith); a bundle of twigs tied on the lower rack; a bow
saw hung on the wall and a lantern hung from the beam, lighting the wood. Outside on the right, the chopping stump with
the axe bitten in and a chunk waiting on it.

    dryshed-1..3   a flicker loop: the lantern's flame and the light it throws on the wall and the wood
    dryshed-hot    the moment wood goes on a rack: the axe through the chunk on the stump, its halves flying, chips

All 120 x 104, clear round them, drawn in the same place so they swap. And for the window:

    dryshed-wall   a 32 x 32 tile: a woodpile seen end on, log ends stacked in rows, in the shade
    dryshed-plate  an 18 x 18 board, cut in nine (6 a side) for a CSS border-image: round logs framing it, their cut
                   ends at the corners, planks inside

    python3 tools/art/dryshed.py [sheet.png]     writes assets/riverwork/<name>.png
"""
import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)

from px import Img, blend, sheet  # noqa: E402
from world import STEEL, STEEL_D, STEEL_L, WOOD, WOOD_D, WOOD_DD, WOOD_L, ell, outline, paint, poly, rect, shade  # noqa: E402

W, H = 120, 104
X0, X1 = 2, 90                                # the shed's posts: the left one's left side, the right one's right side
EAVE, FLOOR = 22, 98                          # the beam's top, the floor's top
RACKS = (54, 84)                              # the racks' top rails
LIT, LIT_L, LIT_W = '#ffb347', '#ffd77a', '#fff6d0'
BARK, BARK_D = '#6a4026', '#4a2a16'
SAP, SAP_L, RING, PITH = '#d8b080', '#f0d0a0', '#b08a58', '#8a6238'
LAMP = (44, EAVE + 4)                         # where the lantern hangs from


def _hash(x, y, s=0):
    return ((x * 73856093) ^ (y * 19349663) ^ (s * 83492791)) & 1023


# ------------------------------------------------------------------------------------------- the shed
def back_wall(im):
    """Upright planks 7 wide in the shade under the roof: each its own tone, a dark gap between, streaks of grain."""
    tones = ['#4e3220', '#563824', '#4a2f1d', '#5a3a24', '#50341f']
    for x in range(X0 + 5, X1 - 5):
        b = (x - X0 - 5) // 7
        tone = tones[b % len(tones)]
        for y in range(EAVE + 2, FLOOR):
            c = tone
            k = (x - X0 - 5) % 7
            if k == 0:
                c = '#24150c'
            elif k == 1:
                c = blend(tone, '#c08050', .12)
            elif _hash(x, y // 4, b) > 900:
                c = blend(tone, '#120a06', .3)
            if y < EAVE + 7:
                c = blend(c, '#120a06', .5 - (y - EAVE) * .07)                # the roof's shadow
            im.put(x, y, c)


def posts(im):
    """The two posts in front, lit on their left, and the floor's front board."""
    for x0 in (X0, X1 - 5):
        pts = rect(x0, EAVE + 2, x0 + 5, FLOOR + 3)
        for x, y in pts:
            c = WOOD_L if x == x0 else WOOD_D if x == x0 + 5 else WOOD
            if _hash(x, y // 3, 4) > 960:
                c = WOOD_D
            im.put(x, y, c)
    paint(im, rect(X0, FLOOR, X1, FLOOR + 3), WOOD)
    paint(im, rect(X0, FLOOR, X1, FLOOR), WOOD_L)
    paint(im, rect(X0, FLOOR + 3, X1, FLOOR + 3), WOOD_D)


def roof(im):
    """Wooden shingles in staggered rows, each row's foot in shadow, lighter to the left; the ridge; the beam."""
    shape = poly([(0, EAVE), (X1 + 5, EAVE), (X1, 1), (4, 1)])
    for x, y in shape:
        row, k = (y - 1) // 4, (y - 1) % 4
        sx = (x + row * 3) % 6
        c = ('#a8724a', '#9a6640', '#86563a', '#5e3a24')[k]
        if sx == 0 and k < 3:
            c = '#5e3a24'
        elif sx == 1 and k == 0:
            c = '#c08a58'
        if x > X1 - 14 and c != '#5e3a24':
            c = blend(c, '#5e3a24', .25)
        im.put(x, y, c)
    paint(im, rect(4, 1, X1, 1), '#b07a4c')                               # the ridge
    paint(im, rect(0, EAVE, X1 + 5, EAVE + 2), WOOD_D)                    # the beam
    paint(im, rect(0, EAVE, X1 + 5, EAVE), WOOD)


def _end(im, cx, cy, r, seed):
    """A log's cut end: bark round it, the pale wood, a ring or two, the pith; lit from the upper left."""
    for x, y in ell(cx, cy, r, r):
        d = math.hypot(x + .5 - cx, y + .5 - cy) / r
        c = SAP
        if d > .78:
            c = BARK if (x + .5 - cx) + (y + .5 - cy) < 0 else BARK_D
        elif abs(d - .5) < .1 or abs(d - .25) < .07 and r > 4:
            c = RING
        elif d < .12:
            c = PITH
        elif (x + .5 - cx) + (y + .5 - cy) < -r * .6:
            c = SAP_L
        im.put(x, y, c)
    if _hash(seed, 7) < 400:                                              # a crack from the pith
        for i in range(1, int(r * .7)):
            im.put(int(cx) + i // 2, int(cy) + i, RING)


def rack(im, y):
    """A rail across the wall, on pegs."""
    paint(im, rect(X0 + 6, y, X1 - 6, y + 2), WOOD)
    paint(im, rect(X0 + 6, y, X1 - 6, y), WOOD_L)
    paint(im, rect(X0 + 6, y + 2, X1 - 6, y + 2), WOOD_D)
    paint(im, rect(X0 + 6, y + 3, X1 - 6, y + 3), '#24150c')              # its shadow on the wall


def wood(hot):
    """What dries on the racks: on the upper one logs in two rows, on the lower one logs and a bundle of twigs."""
    im = Img(W, H)
    r = 4.5
    top = RACKS[0]
    for i in range(8):                                                    # the upper rack: a row of eight...
        _end(im, 13 + i * 9.5, top - r, r, i)
    for i in range(3):                                                    # ...and three on them at its right
        _end(im, 17.75 + (i + 4) * 9.5, top - r * 2.6, r, i + 20)
    low = RACKS[1]
    for i in range(4):
        _end(im, 13 + i * 9.5, low - r, r, i + 40)
    for i in range(3):
        _end(im, 17.75 + i * 9.5, low - r * 2.6, r, i + 50)
    # the bundle of twigs, lying along the rail, tied in the middle
    bx0, bx1 = 52, 82
    for k in range(8):
        yy = low - 2 - k
        for x in range(bx0 + (k % 3), bx1 - (k * 2 % 5)):
            im.put(x, yy, '#9a6a3a' if (k + x // 7) % 2 else '#7a5030')
        im.put(bx1 - (k * 2 % 5), yy, '#c8a070')                          # their cut ends
    paint(im, rect(bx0 + 2, low - 10, bx1 - 3, low - 10), '#b07a44')
    paint(im, rect(66, low - 10, 68, low - 1), '#e0c878')                 # the string
    paint(im, rect(68, low - 10, 68, low - 1), '#a8904a')
    return outline(im)


def saw(im):
    """A bow saw hung on the wall between the beam and the upper rack: a bent wooden frame, the blade along its foot."""
    cx, y0 = 22, EAVE + 7
    for t in range(0, 41):
        a = math.pi * t / 40
        x, y = round(cx - math.cos(a) * 13), round(y0 + 9 - math.sin(a) * 8)
        im.put(x, y, WOOD_L)
        im.put(x, y + 1, WOOD_D)
    paint(im, rect(cx - 13, y0 + 9, cx + 13, y0 + 9), STEEL_L)
    for x in range(cx - 12, cx + 13, 2):
        im.put(x, y0 + 10, STEEL_D)
    paint(im, {(cx, y0 - 1), (cx, y0)}, STEEL_D)                          # the nail


def lantern(im, frame):
    """The lantern hung from the beam: a hook, a cap, lit glass in a cage, a base; its light on the wall round it."""
    cx, y0 = LAMP
    r = (16, 19, 17)[frame - 1] if frame else 17
    for x in range(cx - r - 2, cx + r + 3):                               # (the light first, on what is behind it)
        for y in range(EAVE + 3, RACKS[0] + 6):
            d = ((x - cx) / r) ** 2 + ((y - y0 - 9) / (r * .8)) ** 2
            if d < 1 and im.get(x, y)[3] and _hash(x, y, frame) & 3:
                im.put(x, y, blend('#%02x%02x%02x' % im.get(x, y)[:3], LIT_L, .32 * (1 - d)))
    paint(im, rect(cx, y0 - 1, cx, y0 + 1), STEEL_D)                      # the hook
    paint(im, rect(cx - 3, y0 + 2, cx + 3, y0 + 3), STEEL)                # the cap
    paint(im, rect(cx - 2, y0 + 2, cx + 2, y0 + 2), STEEL_L)
    flame = ((0, 0), (1, 0), (0, 1))[frame - 1] if frame else (0, 0)
    for y in range(y0 + 4, y0 + 12):
        for x in range(cx - 3, cx + 4):
            d = abs(x - cx - flame[0] * .5) + abs(y - y0 - 8 - flame[1]) * .7
            im.put(x, y, LIT_W if d < 1.6 else LIT_L if d < 3.2 else LIT)
    for x in (cx - 3, cx + 3):
        paint(im, rect(x, y0 + 4, x, y0 + 11), STEEL_D if x > cx else STEEL)
    paint(im, rect(cx - 4, y0 + 12, cx + 4, y0 + 13), STEEL)
    paint(im, rect(cx - 4, y0 + 12, cx + 4, y0 + 12), STEEL_L)


# ------------------------------------------------------------------------------------------- the stump
SX, STOP = 103, 84                            # the stump's middle and its top


def stump(hot):
    """The chopping stump outside the shed: bark, its cut top showing rings; the axe bitten into it; a chunk on it
    waiting to be split, or (hot) split: its halves flying apart, chips."""
    im = Img(W, H)
    body = rect(SX - 8, STOP, SX + 8, FLOOR + 3) | ell(SX, FLOOR + 3, 9, 1.5)
    shade(im, body, WOOD, WOOD_L, WOOD_D)
    for x in range(SX - 6, SX + 8, 3):
        paint(im, {(x, y) for y in range(STOP + 2, FLOOR + 3) if _hash(x, y // 3, 2) < 800}, WOOD_D)
    top = ell(SX, STOP, 8.6, 2.6)
    paint(im, top, SAP)
    paint(im, ell(SX, STOP, 5, 1.5) - ell(SX, STOP, 3, .9), RING)
    im.put(SX, STOP, PITH)
    if not hot:
        chunk = rect(SX - 5, STOP - 11, SX + 4, STOP - 2)                   # a short log standing on it: bark round...
        shade(im, chunk, '#8a5a34', '#a8744a', BARK_D)
        for x in (SX - 3, SX, SX + 2):
            paint(im, {(x, y) for y in range(STOP - 9, STOP - 2) if _hash(x, y // 2, 6) < 700}, BARK)
        cut = ell(SX - .5, STOP - 11, 5.2, 1.8)                             # ...its cut top, rings on it
        paint(im, cut, SAP)
        paint(im, {(x, y) for x, y in cut if (x + .5 - SX) + (y + .5 - STOP + 11) * 2 < -3}, SAP_L)
        paint(im, {(SX - 2, STOP - 11), (SX - 1, STOP - 11), (SX + 1, STOP - 11)}, RING)
        # the axe: bitten into the stump's top at its right, its handle leaning out and up
        for i in range(10):
            x, y = SX + 6 + i, STOP - 3 - i * 2
            paint(im, {(x, y), (x, y + 1)}, WOOD_L)
            paint(im, {(x + 1, y), (x + 1, y + 1)}, WOOD_D)
        head = rect(SX + 3, STOP - 2, SX + 8, STOP + 1)
        shade(im, head, STEEL, STEEL_L, STEEL_D)
        return outline(im)
    # split: the axe's head down where the chunk stood, its handle up; the two halves tipping away
    for i in range(14):
        x, y = SX + 1 + i // 3, STOP - 6 - i * 2
        paint(im, {(x, y), (x, y + 1)}, WOOD_L)
        im.put(x + 1, y, WOOD_D)
        im.put(x + 1, y + 1, WOOD_D)
    head = rect(SX - 3, STOP - 7, SX + 3, STOP - 2)
    shade(im, head, STEEL, STEEL_L, STEEL_D)
    paint(im, rect(SX - 2, STOP - 2, SX + 2, STOP - 1), '#c8ccd8')          # its edge, shining
    # the halves, tipping away: bark on their outer side, the split face pale
    left = poly([(SX - 13, STOP - 17), (SX - 8, STOP - 20), (SX - 4, STOP - 9), (SX - 9, STOP - 6)])
    right = poly([(SX + 7, STOP - 18), (SX + 11, STOP - 15), (SX + 11, STOP - 4), (SX + 6, STOP - 4)])
    for half, bark_left in ((left, True), (right, False)):
        xs = {}
        for x, y in half:
            xs.setdefault(y, []).append(x)
        for x, y in half:
            outer = x <= min(xs[y]) + 1 if bark_left else x >= max(xs[y]) - 1
            im.put(x, y, BARK if outer else SAP_L if (x + y) % 7 == 0 else SAP)
    out = outline(im)
    for x, y in ((SX - 16, STOP - 22), (SX - 12, STOP - 25), (SX - 3, STOP - 26), (SX + 4, STOP - 24), (SX + 12, STOP - 22),
                 (SX - 18, STOP - 12), (SX + 7, STOP - 28), (SX - 8, STOP - 29)):
        paint(out, {(x, y), (x + 1, y)}, SAP_L)                           # chips
        out.put(x, y + 1, RING)
    return out


def shed(frame=1, hot=False):
    im = Img(W, H)
    back_wall(im)
    for y in RACKS:
        rack(im, y)
    saw(im)
    im.paste(wood(hot))
    lantern(im, frame)
    posts(im)
    roof(im)
    im = outline(im)
    im.paste(stump(hot))
    return im


# ------------------------------------------------------------------------------------------- the window
def wall():
    """A woodpile seen end on, a 32 x 32 tile: two rows of log ends, the second moved along half a log, each log its own
    size and tone; bark round each end, its rings and pith, lit from the upper left; dark between them. In shade (the
    window darkens it further under the cards)."""
    im = Img(32, 32, '#140c08')
    logs = ((8, 8, 7.9, 0), (24.5, 7.5, 7.5, 1), (0, 24, 7.7, 2), (16, 24.5, 8.0, 3))
    tones = (('#6e4c30', '#5e3e26', '#86603c'), ('#74512f', '#62432a', '#8c6640'), ('#684628', '#583a22', '#7e5a38'))
    for cx, cy, r, k in logs:
        wood, ring, lit = tones[k % 3]
        for oy in (-32, 0, 32):
            for ox in (-32, 0, 32):
                for x, y in ell(cx + ox, cy + oy, r, r):
                    if not (0 <= x < 32 and 0 <= y < 32):
                        continue
                    dx, dy = x + .5 - cx - ox, y + .5 - cy - oy
                    d = math.hypot(dx, dy) / r
                    c = wood
                    if d > .78:
                        c = '#3e2616' if dx + dy < 0 else '#2a180e'               # the bark
                    elif abs(d - .55) < .07 or abs(d - .32) < .06:
                        c = ring
                    elif d < .14:
                        c = ring
                    elif dx + dy < -r * .75:
                        c = lit
                    im.put(x, y, c)
        if k % 2 == 1:                                                    # a crack in some
            for i in range(1, 6):
                im.put(int(cx + i) % 32, int(cy + i // 2) % 32, ring)
    return im


def plate():
    """The board under how many and Dry, 18 x 18, cut in nine (6 a side): round logs along its edges, their cut ends
    in the corners; planks inside."""
    im = Img(18, 18)
    for y in range(4, 14):
        for x in range(4, 14):
            k = (y - 4) % 5
            im.put(x, y, WOOD_L if k == 0 else WOOD_D if k == 4 else WOOD)
    for x in range(3, 15):                                                # the logs, top and foot
        for y, c in ((1, BARK), (2, '#8a5a34'), (3, BARK_D), (14, BARK), (15, '#8a5a34'), (16, BARK_D)):
            im.put(x, y, c if _hash(x, y) < 900 else BARK_D)
    for y in range(3, 15):                                                # and the sides
        for x, c in ((1, BARK), (2, '#8a5a34'), (3, BARK_D), (14, BARK), (15, '#8a5a34'), (16, BARK_D)):
            im.put(x, y, c if _hash(x, y, 3) < 900 else BARK_D)
    for cx, cy in ((2.5, 2.5), (15.5, 2.5), (2.5, 15.5), (15.5, 15.5)):   # their ends, crossed at the corners
        for x, y in ell(cx, cy, 2.6, 2.6):
            d = math.hypot(x + .5 - cx, y + .5 - cy) / 2.6
            im.put(x, y, BARK_D if d > .8 else RING if d < .3 else SAP)
    return outline(im)


def pictures():
    """By file name in assets/riverwork/."""
    out = {f'dryshed-{f}.png': shed(f) for f in (1, 2, 3)}
    out['dryshed-hot.png'] = shed(2, hot=True)
    out['dryshed-wall.png'] = wall()
    out['dryshed-plate.png'] = plate()
    return out


def build(sheet_path=None):
    made = pictures()
    root = os.path.normpath(os.path.join(HERE, '..', '..', 'assets', 'riverwork'))
    os.makedirs(root, exist_ok=True)
    for name, img in made.items():
        img.save(os.path.join(root, name))
    if sheet_path:
        sheet(list(made.values()), 3, pad=6, labels=[n[:-4] for n in made]).save(sheet_path, 3)
    print(f'dryshed: {len(made)} pictures')
    return made


if __name__ == '__main__':
    build(sys.argv[1] if len(sys.argv) > 1 else None)
