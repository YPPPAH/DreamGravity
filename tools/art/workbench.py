"""The Tool shed window's workbench: the Mountains map's tool shed (mineart.py toolshed()) seen from inside, its bench drawn
large, as furnace.py draws the smelter's furnace.

A heavy bench of planks on four legs, a shelf under it; a vise at its left end holding a plank upright; on its top a
small anvil block, a saw and the hammer; a lantern standing at its right end, lighting it. On the shelf, track (iron
bars) and a crate of dynamite sticks: what the shed makes.

    bench-1..3   a flicker loop: the lantern's flame and the light it throws on the bench
    bench-hot    the moment something is made: the hammer up and coming down on a red-hot piece on the anvil, sparks

All 120 x 104, clear round them, drawn in the same place so they swap. And for the window:

    shed-wall    a 32 x 32 tile: the shed's back wall of dark upright planks, nailed
    shed-plate   an 18 x 18 board, cut in nine (6 a side) for a CSS border-image: planks in a dark frame, a nail a corner

    python3 tools/art/workbench.py [sheet.png]     writes assets/mine/<name>.png (minekit.py's pictures() has them too)
"""
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)

from px import Img, blend, sheet  # noqa: E402
from world import STEEL, STEEL_D, STEEL_L, WOOD, WOOD_D, WOOD_DD, WOOD_L, outline, paint, rect, shade  # noqa: E402

W, H = 120, 104
TOP = 50                                      # the bench top's back edge
FRONT = 58                                    # where its top face meets its front edge
UNDER = 66                                    # the underside of the top
FLOOR = 101                                   # the legs' feet
LIT, LIT_L, LIT_W = '#ffb347', '#ffd77a', '#fff6d0'
HOT, HOT_L = '#e8521c', '#ffa040'


def _hash(x, y, s=0):
    return ((x * 73856093) ^ (y * 19349663) ^ (s * 83492791)) & 1023


def _grain(im, pts, base, seed):
    """Wood: each pixel its plank's colour, a darker fleck now and then, a lighter one less often."""
    for x, y in pts:
        v = _hash(x, y, seed) / 1023
        im.put(x, y, blend(base, '#1a0e08', .22) if v > .93 else blend(base, '#ffe0b0', .14) if v < .04 else base)


def legs(im):
    """Four legs (the back two in shade, half hidden), and the shelf between them."""
    for x0 in (24, 91):                                            # the back legs
        _grain(im, rect(x0, UNDER + 1, x0 + 4, FLOOR - 5), WOOD_D, 3)
    shelf = rect(14, 84, 105, 88)
    _grain(im, shelf, WOOD, 4)
    paint(im, rect(14, 84, 105, 84), WOOD_L)
    paint(im, rect(14, 88, 105, 88), WOOD_DD)
    for x0 in (10, 101):                                           # the front legs: thick, lit on the left
        leg = rect(x0, UNDER + 1, x0 + 8, FLOOR)
        _grain(im, leg, WOOD, 5)
        paint(im, rect(x0, UNDER + 1, x0, FLOOR), WOOD_L)
        paint(im, rect(x0 + 8, UNDER + 1, x0 + 8, FLOOR), WOOD_DD)
        paint(im, rect(x0, FLOOR - 1, x0 + 8, FLOOR), WOOD_D)       # (their feet, worn dark)


def top(im):
    """The top: three planks seen from above, lengthwise, then its thick front edge and the shadow under it."""
    for k, (y0, y1) in enumerate(((TOP, TOP + 2), (TOP + 3, TOP + 5), (TOP + 6, FRONT - 1))):
        _grain(im, rect(6, y0, 113, y1), (WOOD_L, blend(WOOD_L, WOOD, .35), WOOD_L)[k], 10 + k)
        paint(im, rect(6, y1, 113, y1) if k < 2 else set(), blend(WOOD, WOOD_D, .3))       # the seams
    for x in (6, 113):
        paint(im, rect(x, TOP, x, FRONT - 1), WOOD)
    edge = rect(4, FRONT, 115, UNDER - 1)
    _grain(im, edge, WOOD, 14)
    paint(im, rect(4, FRONT, 115, FRONT), blend(WOOD_L, '#ffffff', .15))          # the lit corner
    paint(im, rect(4, UNDER - 1, 115, UNDER - 1), WOOD_D)
    paint(im, rect(10, UNDER, 109, UNDER), WOOD_DD)                                # its shadow on the legs
    for x in (30, 60, 90):                                                         # the ends of the planks, pegged
        im.put(x, FRONT + 3, WOOD_DD)
        im.put(x, FRONT + 4, WOOD_D)


def vise(im):
    """At the left end: a wooden jaw against the front edge, an iron screw with a bar through it, a plank held up."""
    plank = rect(4, 30, 9, FRONT - 1)
    _grain(im, plank, blend(WOOD_L, '#f0d0a0', .25), 20)
    paint(im, rect(4, 30, 9, 30), '#f0d8b0')
    paint(im, rect(9, 31, 9, FRONT - 1), WOOD)
    jaw = rect(0, FRONT - 3, 9, UNDER + 6)
    shade(im, jaw, WOOD_D, WOOD, WOOD_DD)
    screw = rect(2, UNDER + 1, 4, UNDER + 3)
    paint(im, screw, STEEL)
    paint(im, rect(0, UNDER + 2, 6, UNDER + 2), STEEL_L)                           # the bar through the screw
    im.put(0, UNDER + 1, STEEL_D)
    im.put(6, UNDER + 3, STEEL_D)


def anvil(im, hot=False):
    """A small anvil block on the bench, its horn to the left; when making, a red-hot piece on it."""
    body = rect(52, 43, 66, 46) | rect(47, 43, 51, 44) | rect(55, 47, 63, 49) | rect(53, 50, 65, 51)
    shade(im, body, STEEL, STEEL_L, STEEL_D)
    paint(im, rect(52, 43, 66, 43), blend(STEEL_L, '#ffffff', .3))                 # its face, polished
    if hot:
        paint(im, rect(53, 41, 64, 42), HOT)
        paint(im, rect(55, 41, 62, 41), HOT_L)


def saw(im):
    """A saw lying at the back of the bench: its blade with teeth, its wooden grip."""
    blade = {(x, y) for x in range(18, 41) for y in range(TOP - 1, TOP + 2) if y - TOP + 1 <= (x - 18) * 3 // 22}
    paint(im, blade, STEEL_L)
    for x in range(19, 41, 2):
        im.put(x, TOP + 2, STEEL_D)                                                # the teeth
    grip = rect(41, TOP - 2, 46, TOP + 2)
    shade(im, grip, WOOD_D, WOOD, WOOD_DD)
    paint(im, rect(43, TOP - 1, 44, TOP), WOOD_DD)                                 # the hole for the hand


def hammer(im, up=False):
    """The hammer: lying on the bench by the anvil, or up over it, its head coming down."""
    if not up:
        for x in range(72, 88):
            im.put(x, TOP + 4, WOOD_L if x % 4 else '#d8a46a')
            im.put(x, TOP + 5, WOOD)
        head = rect(88, TOP + 1, 91, TOP + 7) | rect(92, TOP + 3, 93, TOP + 5)
        shade(im, head, STEEL, STEEL_L, STEEL_D)
        return
    # (the handle up and to the right, the head just over the red-hot piece)
    for i in range(20):
        x, y = 66 + i, 33 - i * 3 // 4
        im.put(x, y, WOOD_L if i % 4 else WOOD)
        im.put(x, y + 1, WOOD)
    head = rect(58, 31, 67, 36)
    shade(im, head, STEEL, STEEL_L, STEEL_D)


def sparks(im):
    """Sparks off the strike: white and yellow, flung up and out from the anvil's face."""
    for x, y, c in ((50, 38, LIT_W), (48, 35, LIT_L), (45, 33, LIT), (52, 34, LIT_W), (70, 37, LIT_W), (73, 34, LIT_L),
                    (76, 38, LIT), (68, 31, LIT_L), (44, 40, LIT), (79, 35, LIT), (55, 28, LIT_L), (61, 27, LIT)):
        im.put(x, y, c)
    for x, y in ((49, 37), (71, 36), (74, 33)):
        im.put(x, y, LIT_L)


def lantern(im, frame):
    """A lantern standing at the right end: a wire loop, a cap, a cage round lit glass, a base. Its flame and the light
    it throws on the bench change a little each frame."""
    cx, dy = 104, 12                                                         # (standing on the bench's top)
    paint(im, {(cx - 1, 26 + dy), (cx, 25 + dy), (cx + 1, 26 + dy)}, STEEL_L)                     # the loop
    paint(im, rect(cx - 3, 27 + dy, cx + 3, 28 + dy), STEEL)                                 # the cap
    paint(im, rect(cx - 2, 27 + dy, cx + 2, 27 + dy), STEEL_L)
    flame = ((0, 0), (1, 0), (0, 1))[frame - 1] if frame else (0, 0)
    for y in range(29 + dy, 38 + dy):
        for x in range(cx - 3, cx + 4):
            d = abs(x - cx - flame[0] * .5) + abs(y - 33 - dy - flame[1]) * .7
            im.put(x, y, LIT_W if d < 1.6 else LIT_L if d < 3.2 else LIT)
    for x in (cx - 3, cx + 3):                                                     # the cage's bars
        paint(im, rect(x, 29 + dy, x, 37 + dy), STEEL_D if x > cx else STEEL)
    for y in (31, 35):
        im.put(cx, y + dy, '#c88a2a')
    paint(im, rect(cx - 4, 38 + dy, cx + 4, 39 + dy), STEEL)                                 # the base
    paint(im, rect(cx - 4, 38 + dy, cx + 4, 38 + dy), STEEL_L)
    # the light on the bench round its foot: a warm patch on the planks, its size breathing with the flame
    r = (9, 11, 10)[frame - 1] if frame else 10
    for x in range(cx - r - 8, min(114, cx + r)):
        for y in range(TOP, FRONT):
            if 38 + dy >= y >= 25 + dy and abs(x - cx) <= 4:
                continue                                                   # (not on the lantern itself)
            d = ((x - cx) / (r + 3)) ** 2 + ((y - 53) / 5) ** 2
            if d < 1 and im.get(x, y)[3] and _hash(x, y, frame) & 3 != 0:
                im.put(x, y, blend('#%02x%02x%02x' % im.get(x, y)[:3], LIT_L, .45 * (1 - d)))


def shelf_things(im):
    """On the shelf: track (iron bars, sleepers between) at the left, a crate of dynamite at the right."""
    for k in range(3):                                                             # three bars, stacked
        y = 81 - k * 2
        paint(im, rect(22 + k * 2, y, 54 - k, y), STEEL_L)
        paint(im, rect(22 + k * 2, y + 1, 54 - k, y + 1), STEEL_D)
    for x in (26, 38, 50):                                                         # sleepers under them
        paint(im, rect(x, 82, x + 3, 83), WOOD)
    crate = rect(62, 71, 92, 83)
    shade(im, crate, WOOD, WOOD_L, WOOD_DD)
    paint(im, rect(62, 76, 92, 76), WOOD_D)
    paint(im, rect(62, 71, 92, 71), WOOD_DD)
    for k, x in enumerate(range(65, 90, 4)):                                       # the sticks, red, wicks up
        paint(im, rect(x, 66 + (k % 2), x + 2, 70), '#c8382c')
        paint(im, rect(x, 66 + (k % 2), x, 70), '#e8604a')
        paint(im, rect(x + 2, 66 + (k % 2), x + 2, 70), '#7a1e18')
        im.put(x + 1, 65 + (k % 2), '#e6dcc8')
    paint(im, rect(70, 78, 84, 80), '#e3bf86')                                     # its label
    paint(im, rect(72, 79, 82, 79), '#c8382c')


def bench(frame=1, hot=False):
    im = Img(W, H)
    legs(im)
    shelf_things(im)
    top(im)
    vise(im)
    saw(im)
    anvil(im, hot)
    hammer(im, up=hot)
    lantern(im, frame)
    out = outline(im)
    if hot:
        sparks(out)
    return out


def wall():
    """The shed's back wall, a 32 x 32 tile: four upright planks, 8 wide, each its own shade of dark wood, a dark gap
    between them, the grain in streaks down them, a nail near the top and the foot of each."""
    im = Img(32, 32)
    tones = ['#4a2e1a', '#55361f', '#4e311c', '#5a3a22']
    for b in range(4):
        x0 = b * 8
        tone = tones[b]
        for y in range(32):
            for x in range(x0, x0 + 8):
                if x == x0:
                    im.put(x, y, '#24150c')                                        # the gap
                    continue
                v = _hash(x, y // 3, b) / 1023                                     # (streaks down the plank)
                c = tone
                if x == x0 + 1:
                    c = blend(tone, '#c08050', .18)                                # its lit edge
                elif x == x0 + 7:
                    c = blend(tone, '#120a06', .3)
                elif v > .86:
                    c = blend(tone, '#120a06', .25)
                elif v < .08:
                    c = blend(tone, '#c08050', .12)
                im.put(x, y, c)
        for ny in ((4 + b * 5) % 32, (20 + b * 5) % 32):                           # the nails
            im.put(x0 + 4, ny, '#8a8e9c')
            im.put(x0 + 5, ny + 1, '#24150c')
    return im


def plate():
    """The window's board, 18 x 18, cut in nine (6 a side) for a CSS border-image: a dark frame with its corners notched,
    planks lying across inside it (a lit top, a dark seam), a nail in each corner."""
    im = Img(18, 18)
    line = '#24150c'
    for y in range(18):
        for x in range(18):
            edge = x in (0, 17) or y in (0, 17)
            if x in (0, 17) and y in (0, 17):
                continue
            if edge:
                im.put(x, y, line)
                continue
            row = (y - 1) % 6
            c = WOOD if row else WOOD_L
            if row == 5:
                c = WOOD_D
            if x == 1:
                c = blend(c, '#ffffff', .12)
            elif x == 16:
                c = blend(c, '#000000', .25)
            im.put(x, y, c)
    for (nx, ny) in ((3, 3), (14, 3), (3, 14), (14, 14)):
        im.put(nx, ny, '#a2a6b4')
        im.put(nx + 1, ny + 1, line)
    return im


def pictures():
    """By file name in assets/mine/."""
    out = {f'bench-{f}.png': bench(f) for f in (1, 2, 3)}
    out['bench-hot.png'] = bench(2, hot=True)
    out['shed-wall.png'] = wall()
    out['shed-plate.png'] = plate()
    return out


def build(sheet_path=None):
    made = pictures()
    root = os.path.normpath(os.path.join(HERE, '..', '..', 'assets', 'mine'))
    for name, img in made.items():
        img.save(os.path.join(root, name))
    if sheet_path:
        sheet(list(made.values()), 3, pad=6, labels=[n[:-4] for n in made]).save(sheet_path, 3)
    print(f'workbench: {len(made)} pictures')
    return made


if __name__ == '__main__':
    build(sys.argv[1] if len(sys.argv) > 1 else None)
