"""The Rod workshop window's bench: the River map's rod workshop (river_props.py workshop()) seen up close, its bench
drawn large, as furnace.py draws the Mountains' smelter.

A bench of honey-coloured wood on two legs, a crate of blanks on the stretcher under it. At its left end an iron vise
holds the Ironwood Blank by its cork grip, the blank running along the bench to a wooden rest at the other end, gold
wraps round it. On the bench the rod's three other parts: the Silver Reel, the spool of Silk Line, the Leaping Lure.
At the right end a post, a lantern hung from a bracket on it.

    rodbench-1..3   a flicker loop: the lantern's flame and the light it throws on the post and the bench
    rodbench-hot    the moment the rod is built: the reel on the grip, the line run up through the guides to the tip,
                    the lure hanging from it, sparks of light round it
    rodbench-done   the rod built (once owned): as the moment, without the sparks

All 120 x 104, clear round them, drawn in the same place so they swap. And for the window:

    rodshop-wall    a 32 x 32 tile: the workshop's back wall of cedar boards lying across, butt joints nailed
    rodshop-plate   an 18 x 18 board, cut in nine (6 a side) for a CSS border-image: cedar in a dark frame, brass corners

    python3 tools/art/rodbench.py [sheet.png]     writes assets/river/<name>.png (river.py's extras() has them too)
"""
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)

from px import Img, blend, sheet  # noqa: E402
from world import GOLD, GOLD_D, GOLD_L, STEEL, STEEL_D, STEEL_L, WOOD, WOOD_D, WOOD_DD, WOOD_L, ell, outline, paint, rect, shade  # noqa: E402

W, H = 120, 104
TOP = 54                                      # the bench top's back edge
FRONT = 60                                    # where its top face meets its front edge
UNDER = 67                                    # the underside of the top
FLOOR = 101                                   # the legs' feet
# the bench's wood: lighter than the outpost's (the map's workshop bench, #c8986a on #a87a4a)
B, B_L, B_LL, B_D, B_DD = '#a87a4a', '#c8986a', '#e0b888', '#7a5432', '#4a3020'
BLANK, BLANK_L, BLANK_D = '#4a3426', '#6e5038', '#2a1c14'      # the ironwood
CORK, CORK_L, CORK_D = '#d8b070', '#f0d098', '#a88048'
LINE = '#f4f0e0'
PINK, PINK_L, PINK_D = '#e890a8', '#ffc0d0', '#b05a78'         # the Leaping Lure: a little pink salmon
LIT, LIT_L, LIT_W = '#ffb347', '#ffd77a', '#fff6d0'
TEAL_L = '#bff4f0'

ROD_Y = 35                                    # the blank's line over the bench (it rises a pixel every RISE)
RISE = 30
GRIP = (12, 28)                               # the cork grip's ends
TIP_X = 100
GUIDES = (52, 70, 86, TIP_X)


def _hash(x, y, s=0):
    return ((x * 73856093) ^ (y * 19349663) ^ (s * 83492791)) & 1023


def _grain(im, pts, base, seed, dark=B_DD, light='#fff0d0'):
    for x, y in pts:
        v = _hash(x, y // 2, seed) / 1023                       # (streaks along the wood)
        im.put(x, y, blend(base, dark, .25) if v > .92 else blend(base, light, .16) if v < .05 else base)


def rod_y(x):
    return ROD_Y - (x - GRIP[0]) // RISE


def legs(im):
    """Two legs at the ends, a stretcher between them low down, a crate of blanks standing on it."""
    for x0 in (10, 92):
        leg = rect(x0, UNDER + 1, x0 + 7, FLOOR)
        _grain(im, leg, B_D, 3 + x0)
        paint(im, rect(x0, UNDER + 1, x0, FLOOR), B)
        paint(im, rect(x0 + 7, UNDER + 1, x0 + 7, FLOOR), B_DD)
        paint(im, rect(x0, FLOOR - 1, x0 + 7, FLOOR), B_DD)
    st = rect(18, 88, 91, 91)
    _grain(im, st, B_D, 7)
    paint(im, rect(18, 88, 91, 88), B)
    paint(im, rect(18, 91, 91, 91), B_DD)
    # the crate on it: boards, a dark gap, blanks poking up out of it
    for k, x in enumerate(range(30, 60, 3)):                       # the blanks, standing in it (behind its front)
        y0 = 70 + (k * 5) % 4
        paint(im, rect(x, y0, x + 1, 80), BLANK if k % 2 else BLANK_L)
        im.put(x, y0, CORK)
        im.put(x + 1, y0, CORK_D)
    crate = rect(26, 76, 62, 87)
    shade(im, crate, WOOD, WOOD_L, WOOD_DD)
    paint(im, rect(26, 81, 62, 81), WOOD_D)
    paint(im, rect(26, 76, 62, 76), WOOD_L)
    for x in (26, 62):
        paint(im, rect(x, 76, x + 1, 87), WOOD_D)
    paint(im, rect(40, 78, 48, 79), '#e3cf9a')                     # a paper label, a line of ink on it
    paint(im, rect(42, 78, 46, 78), '#3a2a1e')
    # a coil of spare line hung on the right leg's peg
    paint(im, ell(84, 80, 4.5, 4) - ell(84, 80, 2.5, 2), '#e8e0c8')
    paint(im, {(x, y) for x, y in ell(84, 80, 4.5, 4) - ell(84, 80, 2.5, 2) if x + y > 166}, '#b8b098')
    paint(im, rect(88, 74, 91, 75), B_DD)


def top(im):
    """The top: two wide planks seen from above, then its thick front edge and the shadow under it."""
    for k, (y0, y1) in enumerate(((TOP, TOP + 2), (TOP + 3, FRONT - 1))):
        _grain(im, rect(6, y0, 113, y1), (B_L, blend(B_L, B, .3))[k], 10 + k)
    paint(im, rect(6, TOP + 2, 113, TOP + 2), blend(B, B_D, .2))     # the seam
    for x in (6, 113):
        paint(im, rect(x, TOP, x, FRONT - 1), B)
    edge = rect(4, FRONT, 115, UNDER - 1)
    _grain(im, edge, B, 14)
    paint(im, rect(4, FRONT, 115, FRONT), B_LL)                      # the lit corner
    paint(im, rect(4, UNDER - 1, 115, UNDER - 1), B_D)
    paint(im, rect(10, UNDER, 99, UNDER), B_DD)                      # its shadow on the legs
    for x in (24, 58, 96):                                           # pegs through the edge
        im.put(x, FRONT + 3, B_DD)
        im.put(x, FRONT + 4, B_D)


def vise(im):
    """An iron vise on a pillar bolted to the left end: a base plate, the pillar, two jaws round the blank's grip, a
    screw out of the front jaw with a bar through it."""
    base = rect(8, TOP - 3, 28, TOP + 1)
    shade(im, base, STEEL, STEEL_L, STEEL_D)
    for x in (10, 26):
        im.put(x, TOP - 2, STEEL_D)                                   # its bolts
    pil = rect(16, ROD_Y + 6, 20, TOP - 4)
    shade(im, pil, STEEL, STEEL_L, STEEL_D)
    for x0 in (13, 21):                                             # the two jaws, round the grip
        jaw = rect(x0, ROD_Y - 3, x0 + 2, ROD_Y + 5)
        shade(im, jaw, STEEL, STEEL_L, STEEL_D)
        paint(im, rect(x0, ROD_Y - 3, x0 + 2, ROD_Y - 3), blend(STEEL_L, '#ffffff', .35))
    paint(im, rect(13, ROD_Y + 5, 23, ROD_Y + 6), STEEL_D)           # the jaws' slide
    paint(im, rect(12, ROD_Y + 9, 15, ROD_Y + 10), STEEL_L)           # the screw out of it, a bar across
    paint(im, rect(11, ROD_Y + 6, 12, ROD_Y + 13), STEEL)
    paint(im, rect(11, ROD_Y + 6, 11, ROD_Y + 13), STEEL_L)


def blank(im, built=False):
    """The Ironwood Blank along the bench: the cork grip in the vise, gold wraps, its tip on a wooden rest; built, a
    reel seat on the grip and guides along it."""
    for x in range(GRIP[0] - 4, TIP_X + 1):
        y = rod_y(x)
        thick = 4 if x <= GRIP[1] else 3 if x < 64 else 2
        for t in range(thick):
            c = BLANK_L if t == 0 else BLANK_D if t == thick - 1 else BLANK
            if x <= GRIP[1]:
                c = CORK_L if t == 0 else CORK_D if t == thick - 1 else CORK
                if x % 4 == 0 and 0 < t < thick - 1:
                    c = CORK_D                                        # (the cork's rings)
            im.put(x, y + t, c)
    for x in (GRIP[1] + 1, GRIP[1] + 2, 44, 45, 62, 63, 80, 81, 94):    # the gold wraps (a ferrule by the grip)
        y = rod_y(x)
        thick = 4 if x <= GRIP[1] + 2 else 3 if x < 64 else 2
        for t in range(thick):
            im.put(x, y + t, GOLD_L if t == 0 else GOLD_D if t == thick - 1 else GOLD)
    paint(im, rect(GRIP[0] - 5, rod_y(GRIP[0]) , GRIP[0] - 5, rod_y(GRIP[0]) + 2), GOLD_D)   # the butt cap
    # the rest under the tip: a little V of wood
    rx = 90
    paint(im, rect(rx, rod_y(rx) + 3, rx + 2, TOP - 2), B_D)
    paint(im, rect(rx, rod_y(rx) + 3, rx, TOP - 2), B)
    paint(im, rect(rx - 2, rod_y(rx) - 1, rx - 1, rod_y(rx) + 2) | rect(rx + 3, rod_y(rx) - 1, rx + 4, rod_y(rx) + 2), B_D)
    paint(im, rect(rx - 3, TOP - 2, rx + 5, TOP), B)
    paint(im, rect(rx - 3, TOP - 2, rx + 5, TOP - 2), B_L)
    if built:
        for x in GUIDES:                                             # guides: small rings standing on the rod
            y = rod_y(x)
            im.put(x, y - 1, STEEL_L)
            im.put(x, y - 2, STEEL_L if x < TIP_X else GOLD_L)
            im.put(x + 1, y - 2, STEEL_D)


def reel(im, x, y, seated=False):
    """The Silver Reel, seen from its side: a round frame, the spool inside (bare, or the line wound on it once built),
    a hub, a handle arm with its knob; standing on its foot, or (`seated`) hung under the rod's grip."""
    disc = ell(x, y, 7, 7)
    shade(im, disc, STEEL_L, '#e4eaf4', STEEL, 2, 2)
    inner = ell(x, y, 4.6, 4.6)
    paint(im, inner, STEEL)
    paint(im, {(a, b) for a, b in inner if (a - x) + (b - y) > 2}, STEEL_D)
    if seated:
        paint(im, inner - ell(x, y, 2.6, 2.6), LINE)
        paint(im, {(a, b) for a, b in inner - ell(x, y, 2.6, 2.6) if (a - x) + (b - y) > 2}, '#c8c0a8')
    for a, b in ((x - 4, y), (x + 3, y), (x, y - 4), (x, y + 3)):    # the spokes
        im.put(int(a), int(b), STEEL_D)
    paint(im, rect(int(x) - 1, int(y) - 1, int(x), int(y)), '#e4eaf4')               # the hub
    paint(im, rect(int(x) + 1, int(y) - 1, int(x) + 6, int(y) - 1), STEEL_D)         # the handle's arm, its knob
    paint(im, rect(int(x) + 6, int(y) - 4, int(x) + 8, int(y) - 1), B_D)
    paint(im, rect(int(x) + 6, int(y) - 4, int(x) + 7, int(y) - 4), B_L)
    if not seated:
        paint(im, rect(int(x) - 4, int(y) + 7, int(x) + 3, int(y) + 8), STEEL_D)     # its foot on the bench
        paint(im, rect(int(x) - 4, int(y) + 7, int(x) + 3, int(y) + 7), STEEL)


def spool(im, x0, y0):
    """The spool of Silk Line, lying on its side: two wooden flanges, the line wound between, its end loose."""
    for x in (x0, x0 + 15):
        fl = rect(x, y0, x + 2, y0 + 11)
        shade(im, fl, WOOD, WOOD_L, WOOD_DD)
        im.put(x + 1, y0 + 5, WOOD_DD)
    paint(im, rect(x0 + 3, y0 + 1, x0 + 14, y0 + 10), '#ece4cc')
    paint(im, rect(x0 + 3, y0 + 1, x0 + 14, y0 + 3), LINE)
    paint(im, rect(x0 + 3, y0 + 8, x0 + 14, y0 + 10), '#c8bea0')
    for x in range(x0 + 4, x0 + 14, 2):
        im.put(x, y0 + 5, '#d8d0b4')
        im.put(x + 1, y0 + 7, '#d8d0b4')
    for k in range(10):                                              # the loose end, along the bench
        im.put(x0 + 18 + k, y0 + 10 + (k > 4), LINE)


def lure(im, x, y, hanging=False):
    """The Leaping Lure: a small pink salmon, a dark eye, a gold hook under it; lying on the bench, or hanging by its
    nose from the line (`hanging`)."""
    if hanging:
        body = ell(x + .5, y + 5, 2.6, 5)
        shade(im, body, PINK, PINK_L, PINK_D)
        paint(im, {(x - 1, y + 11), (x + 2, y + 11), (x, y + 10), (x + 1, y + 10), (x - 2, y + 12), (x + 3, y + 12)}, PINK_D)   # the tail, down
        im.put(x + 1, y + 2, '#1a1020')
        paint(im, {(x + 3, y + 6), (x + 4, y + 7), (x + 4, y + 8), (x + 3, y + 9)}, GOLD_L)   # the hook
        return
    body = ell(x, y, 6, 2.8)
    shade(im, body, PINK, PINK_L, PINK_D)
    paint(im, {(x - 7, y - 3), (x - 7, y - 2), (x - 7, y + 1), (x - 7, y + 2), (x - 6, y - 1), (x - 6, y), (x - 6, y - 2), (x - 6, y + 1)}, PINK_D)   # its tail
    im.put(x + 3, y - 1, '#1a1020')
    paint(im, {(x + 1, y + 3), (x + 1, y + 4), (x + 2, y + 4), (x + 3, y + 3)}, GOLD_L)
    paint(im, rect(x - 3, y - 2, x, y - 2), PINK_L)


def post(im, frame):
    """At the right end, a post, a lantern hung from an iron bracket on it."""
    p = rect(110, 6, 115, FLOOR)
    _grain(im, p, B_D, 30)
    paint(im, rect(110, 6, 110, FLOOR), B)
    paint(im, rect(115, 6, 115, FLOOR), B_DD)
    paint(im, rect(110, 6, 115, 7), B_L)
    paint(im, rect(98, 14, 110, 15), STEEL_D)                        # the bracket, its hook down
    paint(im, rect(98, 14, 110, 14), STEEL)
    paint(im, rect(108, 16, 109, 17), STEEL_D)
    paint(im, rect(99, 16, 99, 18), STEEL_D)
    # the lantern: a cap, a cage round lit glass, a base
    cx, ty = 99, 19
    paint(im, rect(cx - 3, ty, cx + 3, ty + 1), STEEL)
    paint(im, rect(cx - 2, ty, cx + 2, ty), STEEL_L)
    flame = ((0, 0), (1, 0), (0, 1))[frame - 1] if frame else (0, 0)
    for y in range(ty + 2, ty + 10):
        for x in range(cx - 3, cx + 4):
            d = abs(x - cx - flame[0] * .5) + abs(y - ty - 6 - flame[1]) * .7
            im.put(x, y, LIT_W if d < 1.6 else LIT_L if d < 3.2 else LIT)
    for x in (cx - 3, cx + 3):
        paint(im, rect(x, ty + 2, x, ty + 9), STEEL_D if x > cx else STEEL)
    im.put(cx, ty + 4, '#c88a2a')
    paint(im, rect(cx - 4, ty + 10, cx + 4, ty + 11), STEEL)
    paint(im, rect(cx - 4, ty + 10, cx + 4, ty + 10), STEEL_L)


def light(im, frame):
    """The lantern's light on the post and the bench's right end: a warm patch, breathing with the flame."""
    cx, cy = 99, 25
    r = (11, 13, 12)[frame - 1] if frame else 12
    for y in range(cy - r, FRONT + 4):
        for x in range(cx - r - 14, 116):
            if 95 <= x <= 103 and 18 <= y <= 31:
                continue                                              # (not on the lantern itself)
            d = ((x - cx) / (r + 6)) ** 2 + ((y - cy) / (r + 18)) ** 2
            px_ = im.get(x, y)
            if d < 1 and px_[3] and _hash(x, y, frame) & 3 != 0:
                im.put(x, y, blend('#%02x%02x%02x' % px_[:3], LIT_L, .4 * (1 - d)))


def sparks(im):
    """Sparks of light round the built rod: white and teal, four-armed."""
    for x, y, big in ((44, 22, True), (66, 26, False), (84, 20, True), (30, 26, False), (108, 52, False), (58, 44, False), (76, 42, True), (96, 30, False)):
        im.put(x, y, '#ffffff')
        if big:
            for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                im.put(x + dx, y + dy, TEAL_L)
            for dx, dy in ((2, 0), (-2, 0), (0, 2), (0, -2)):
                im.put(x + dx, y + dy, '#6ad8d0')
        else:
            for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                im.put(x + dx, y + dy, '#6ad8d0')


def bench(frame=1, state='idle'):
    """state: 'idle' (the parts on the bench), 'hot' (built, sparks), 'done' (built)."""
    built = state != 'idle'
    im = Img(W, H)
    legs(im)
    top(im)
    vise(im)
    if not built:
        reel(im, 40, TOP - 9)
        spool(im, 54, TOP - 12)
        lure(im, 92, TOP - 4)
    blank(im, built)
    if built:
        rx, ry = 36, rod_y(36) + 12
        paint(im, rect(rx - 1, rod_y(rx) + 4, rx + 1, ry - 7), STEEL_D)          # its foot on the reel seat
        reel(im, rx, ry, seated=True)
        # the line: from the reel up to the first guide, along the rod over the guides, down from the tip to the lure
        x0, y0, x1, y1 = rx + 3, ry - 5, GUIDES[0], rod_y(GUIDES[0]) - 2
        for x in range(x0, x1 + 1):
            im.put(x, y0 + (x - x0) * (y1 - y0) // (x1 - x0), LINE)
        for x in range(GUIDES[0], TIP_X + 1):
            if x not in GUIDES:
                im.put(x, rod_y(x) - 2, LINE)
        for y in range(rod_y(TIP_X) - 1, rod_y(TIP_X) + 10):
            im.put(TIP_X + 1, y, LINE)
        lure(im, TIP_X, rod_y(TIP_X) + 10, hanging=True)
    post(im, frame)
    out = outline(im)
    light(out, frame)
    if state == 'hot':
        sparks(out)
    return out


def wall():
    """The workshop's back wall, a 32 x 32 tile: cedar boards lying across, 8 high, each its own shade, a lit top edge,
    a dark gap under; their butt joints in a different place on each, two nails at each joint."""
    im = Img(32, 32)
    tones = ['#6a4028', '#74482c', '#6e4430', '#653c26']
    for row in range(4):
        y0 = row * 8
        tone = tones[row]
        joint = (5, 21, 13, 27)[row]
        for y in range(y0, y0 + 8):
            for x in range(32):
                v = _hash(x // 3, y, row) / 1023                      # (streaks along the board)
                c = tone
                if y == y0 + 7:
                    c = '#2a160c'                                     # the gap under the board
                elif y == y0:
                    c = blend(tone, '#e0a070', .22)                   # its lit top edge
                elif y == y0 + 6:
                    c = blend(tone, '#1a0c06', .3)
                elif x == joint:
                    c = '#2a160c'
                elif x == joint + 1:
                    c = blend(tone, '#e0a070', .15)
                elif v > .88:
                    c = blend(tone, '#1a0c06', .22)
                elif v < .07:
                    c = blend(tone, '#e0a070', .12)
                im.put(x, y, c)
        for nx in (joint - 2, joint + 3):                             # the nails by the joint
            im.put(nx % 32, y0 + 2, '#a8a2a0')
            im.put(nx % 32, y0 + 3, '#2a160c')
    return im


def plate():
    """The window's board, 18 x 18, cut in nine (6 a side) for a CSS border-image: a dark frame with its corners
    notched, cedar boards lying across inside it, a brass plate on each corner with a screw."""
    im = Img(18, 18)
    line = '#2a160c'
    for y in range(18):
        for x in range(18):
            if x in (0, 17) and y in (0, 17):
                continue
            if x in (0, 17) or y in (0, 17):
                im.put(x, y, line)
                continue
            row = (y - 1) % 8
            c = '#8a5636' if row else '#b07650'
            if row == 7:
                c = '#4a2a18'
            if x == 1:
                c = blend(c, '#ffffff', .12)
            elif x == 16:
                c = blend(c, '#000000', .25)
            im.put(x, y, c)
    for cx, cy in ((1, 1), (13, 1), (1, 13), (13, 13)):              # brass corner plates, 4 x 4, a screw in each
        paint(im, rect(cx, cy, cx + 3, cy + 3), GOLD)
        paint(im, rect(cx, cy, cx + 3, cy), GOLD_L)
        paint(im, rect(cx, cy + 3, cx + 3, cy + 3), GOLD_D)
        im.put(cx + 1 + (cx > 6), cy + 1 + (cy > 6), GOLD_D)
    return im


def pictures():
    """By file name in assets/river/."""
    out = {f'rodbench-{f}.png': bench(f) for f in (1, 2, 3)}
    out['rodbench-hot.png'] = bench(2, 'hot')
    out['rodbench-done.png'] = bench(1, 'done')
    out['rodshop-wall.png'] = wall()
    out['rodshop-plate.png'] = plate()
    return out


def build(sheet_path=None):
    made = pictures()
    root = os.path.normpath(os.path.join(HERE, '..', '..', 'assets', 'river'))
    for name, img in made.items():
        img.save(os.path.join(root, name))
    if sheet_path:
        sheet(list(made.values()), 3, pad=6, labels=[n[:-4] for n in made]).save(sheet_path, 3)
    print(f'rodbench: {len(made)} pictures')
    return made


if __name__ == '__main__':
    build(sys.argv[1] if len(sys.argv) > 1 else None)
