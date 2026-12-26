"""The mine's supplies: what players craft and put down on a dug floor cell (a timber support, a lantern, track), and the
blast of a stick of dynamite.

Drawn to match the mine (mine.py, mineart.py): its timber (WOOD with sawn ends), the start cavern's lanterns, the track's
gravel bed, sleepers and iron rails. The mine is seen from above at a slant, on a 16 px cell grid.

- icons for the page's buttons, 24 x 24, clear round them: kit-support, kit-lantern, kit-rail, kit-dynamite;
- put-support (16 x 26) and put-lantern (16 x 22): stand on one cell, their feet on the picture's bottom row, in the
  middle (x 8); the page draws them with their bottom row on the cell's bottom row, so they rise over the cell above
  (a 16 x 16 try was liked less: the user, 2026-12-24);
- track that lies flat on the floor, a 16 x 16 tile a cell, joining cell to cell: rail-h, rail-v, the four bends named by
  the two sides they leave through (rail-ne joins the top side to the right side), and rail-x where two lines cross.
  The rails run 3-4 and 11-12 px in from a side, the sleepers every 4 px, so any two tiles meet;
- blast-1 .. blast-4: 48 x 48 frames of the dynamite going off (flash, fire ball, smoke and stones, dust), its middle at
  (24, 24): over the cell blown up and round it;
- furnace-0 (cold), furnace-1..3 (burning, a flicker loop), furnace-hot (the moment something is smelted): the Smelter
  window's big furnace, 120 x 104, drawn in furnace.py.

    python3 tools/art/minekit.py [sheet.png]     writes assets/mine/<name>.png (and a contact sheet, if asked)
(mine.py's build writes them too, with the rest of the mine.)
"""
import math
import os
import sys

from px import D, FIRE, Img, blend, col, hx, lcg, sheet
from world import (GOLD, GOLD_D, GOLD_L, STEEL, STEEL_D, STEEL_L, WOOD, WOOD_D, WOOD_DD, WOOD_L, ell, fit, outline, paint, poly,
                   rect)

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'assets', 'mine')
END, END_L, END_D = '#c99a5e', '#e3bf86', '#8a6236'              # a log's sawn end (as mineart's)
BED, BED_L, BED_D = '#8d8796', '#aaa4b2', '#6a6474'              # the track's gravel (as mineart's)
LIT, LIT_L, LIT_W = '#ffb43a', '#ffd24a', '#fff6c8'              # a lantern's flame, light to white
RED, RED_L, RED_D = '#c8382a', '#f0704a', '#8a2424'              # dynamite's paper


def _hash(x, y, s=0):
    return ((x * 73856093) ^ (y * 19349663) ^ (s * 83492791)) & 1023


# ----------------------------------------------------------------------------------------------- timber
def post(im, x0, y0, y1, w=3):
    """An upright log x0..x0+w-1 from y0 down to y1: lit on its left, in shade on its right, a few rings of bark."""
    for y in range(y0, y1 + 1):
        for x in range(x0, x0 + w):
            c = WOOD_L if x == x0 else WOOD_D if x == x0 + w - 1 else WOOD
            if x != x0 and _hash(x, y, 3) < 90:
                c = WOOD_D
            im.put(x, y, c)


def beam(im, x0, x1, y0, h=3, ends=True):
    """A log lying across from x0 to x1: its top lit, its underside dark, its two ends sawn."""
    for x in range(x0, x1 + 1):
        for y in range(y0, y0 + h):
            c = WOOD_L if y == y0 else WOOD_D if y == y0 + h - 1 else WOOD
            if y == y0 + 1 and _hash(x, y, 5) < 120:
                c = WOOD_D
            im.put(x, y, c)
    if ends:
        for x in (x0, x1):
            for y in range(y0, y0 + h):
                im.put(x, y, END_L if y == y0 else END if y < y0 + h - 1 else END_D)


def brace(im, pts, c=WOOD, cl=WOOD_L):
    """A thin diagonal brace: a 2 px line, its upper pixels lit."""
    for (x, y) in pts:
        im.put(x, y, c)
        im.put(x, y - 1, cl)


def support(w=16, h=26):
    """A timber prop: two posts, a beam across them, braces in the corners; stone pads under the posts."""
    im = Img(w, h)
    top = 1
    post(im, 2, top + 3, h - 3)
    post(im, w - 5, top + 3, h - 3)
    beam(im, 0, w - 1, top, 4)
    brace(im, [(5, top + 6), (6, top + 5), (7, top + 4)])          # knee braces under the beam
    brace(im, [(w - 6, top + 6), (w - 7, top + 5), (w - 8, top + 4)])
    for x0 in (1, w - 6):                                        # the posts' stone pads
        paint(im, rect(x0, h - 2, x0 + 4, h - 1), '#6a6474')
        paint(im, rect(x0, h - 2, x0 + 4, h - 2), '#8d8796')
    return outline(im)


# ----------------------------------------------------------------------------------------------- lantern
def lamp(im, cx, y0, big=False):
    """A miner's lantern hanging from y0: a wire loop, a cap, a cage of bars round lit glass, a base. cx is its middle."""
    hw = 3 if big else 2                                          # half the glass's width
    gh = 7 if big else 5                                          # the glass's height
    # the loop of wire on top
    paint(im, {(cx - 1, y0), (cx, y0), (cx + 1, y0) if big else (cx, y0)}, STEEL_L)
    im.put(cx - 2 if big else cx - 1, y0 + 1, STEEL_D)
    im.put(cx + 2 if big else cx + 1, y0 + 1, STEEL_D)
    # the cap: a little roof
    cy = y0 + 2
    paint(im, rect(cx - hw + 1, cy, cx + hw - 1, cy), STEEL_L)
    paint(im, rect(cx - hw, cy + 1, cx + hw, cy + 1), STEEL)
    im.put(cx + hw, cy + 1, STEEL_D)
    # the glass, lit: white at the flame, yellow, warm at the edges
    gy = cy + 2
    for y in range(gy, gy + gh):
        for x in range(cx - hw, cx + hw + 1):
            d = math.hypot((x - cx) / (hw + .5), (y - (gy + gh * .55)) / (gh * .55))
            im.put(x, y, LIT_W if d < .35 else LIT_L if d < .75 else LIT)
    for x in (cx - hw, cx + hw):                                  # the cage's side bars
        for y in range(gy, gy + gh):
            im.put(x, y, STEEL_D if x > cx else STEEL)
    if big:
        for y in range(gy, gy + gh):                              # and its middle bar, in front of the flame
            if y % 2 == 0:
                im.put(cx, y, '#c88a2a')
    # the base
    paint(im, rect(cx - hw, gy + gh, cx + hw, gy + gh), STEEL)
    paint(im, rect(cx - hw + 1, gy + gh + 1, cx + hw - 1, gy + gh + 1), STEEL_D)
    im.put(cx - hw, gy + gh, STEEL_L)
    return gy + gh + 1                                            # the bottom row


def lantern_post(w=16, h=22):
    """A short post with an arm, the lantern hanging from it; a stone at its foot."""
    im = Img(w, h)
    px_ = 5
    post(im, px_, 3, h - 3, 2)
    paint(im, rect(px_, 2, px_ + 7, 3), WOOD)                     # the arm
    paint(im, rect(px_, 2, px_ + 7, 2), WOOD_L)
    im.put(px_ + 7, 2, END_L)
    im.put(px_ + 7, 3, END)
    im.put(px_ + 2, 4, WOOD_D)                                    # a peg under the arm
    lamp(im, px_ + 6, 4)
    paint(im, rect(px_ - 2, h - 2, px_ + 3, h - 1), '#6a6474')    # the stone it is wedged in
    paint(im, rect(px_ - 1, h - 2, px_ + 2, h - 2), '#8d8796')
    return outline(im)


# ----------------------------------------------------------------------------------------------- track
A, B = 3, 11                                                       # the rails' first columns (each rail 2 px: lit, dark)


def _bed_px(im, x, y, s=0):
    h = _hash(x, y, s)
    im.put(x, y, BED_D if h < 260 else BED_L if h > 900 else BED)


def rail_v():
    im = Img(16, 16)
    for y in range(16):
        for x in range(1, 15):
            if x in (1, 14) and _hash(x, y, 9) & 1:
                continue
            _bed_px(im, x, y)
    for y in range(16):
        if y % 4 == 1:                                             # a sleeper: lit on top, dark under
            for x in range(1, 15):
                im.put(x, y, WOOD_L if (x + y) % 5 else WOOD)
                im.put(x, y + 1, WOOD_D)
        for x, c in ((A, STEEL_L), (A + 1, STEEL_D), (B, STEEL_L), (B + 1, STEEL_D)):
            im.put(x, y, c)
    return im


def rail_h():
    """The same track turned: sleepers lit on their left, rails lit on top."""
    im = Img(16, 16)
    for x in range(16):
        for y in range(1, 15):
            if y in (1, 14) and _hash(x, y, 9) & 1:
                continue
            _bed_px(im, x, y)
    for x in range(16):
        if x % 4 == 1:
            for y in range(1, 15):
                im.put(x, y, WOOD_L if (x + y) % 5 else WOOD)
                im.put(x + 1, y, WOOD_D)
        for y, c in ((A, STEEL_L), (A + 1, STEEL_D), (B, STEEL_L), (B + 1, STEEL_D)):
            im.put(x, y, c)
    return im


def rail_bend(sides):
    """A quarter turn round the corner between the two sides it leaves through: its rails arcs about that corner, at the
    straight track's distances from the side, so it meets rail-h and rail-v."""
    cx = 16 if 'e' in sides else 0
    cy = 0 if 'n' in sides else 16
    im = Img(16, 16)
    for y in range(16):
        for x in range(16):
            dx, dy = x + .5 - cx, y + .5 - cy
            r = math.hypot(dx, dy)
            if 1 <= r < 15:
                edge = r < 2 or r >= 14
                if not (edge and _hash(x, y, 9) & 1):
                    _bed_px(im, x, y)
    # sleepers: across the bend, every quarter of its length at the middle radius, as on the straight
    mid = 8.0
    length = math.pi / 2 * mid
    ends = []
    for s in sides:                                                # where the middle of the track meets each side
        ex, ey = {'n': (8, 0), 's': (8, 16), 'e': (16, 8), 'w': (0, 8)}[s]
        ends.append(math.atan2(ey - cy, ex - cx))
    t0, t1 = ends
    if abs(t1 - t0) > math.pi:
        t1 += 2 * math.pi if t1 < t0 else -2 * math.pi
    for s in (2.0, length / 2, length - 2.0):                      # three sleepers: 2 px in from each side, and the middle
        t = t0 + (t1 - t0) * s / length
        ux, uy = math.cos(t), math.sin(t)                          # the sleeper runs out from the corner along (ux, uy)
        for y in range(16):
            for x in range(16):
                dx, dy = x + .5 - cx, y + .5 - cy
                along = dx * ux + dy * uy
                across = -dx * uy + dy * ux
                if 1.5 <= along < 14.5 and -1 <= across < 1:
                    # lit on the side towards the light: the upper side of a sleeper that lies across, the left of one that stands
                    nx, ny = -uy, ux
                    lit = across * ny < 0 if abs(ux) > abs(uy) else across * nx < 0
                    im.put(x, y, (WOOD_L if (x + y) % 5 else WOOD) if lit else WOOD_D)
    for y in range(16):                                            # the rails: arcs at the straight track's distances
        for x in range(16):
            dx, dy = x + .5 - cx, y + .5 - cy
            r = math.hypot(dx, dy)
            # lit as the straight track is: where the track runs up and down its left pixel, where it runs across its top
            outer_lit = dx < 0 if abs(dx) > abs(dy) else dy < 0
            for lo in (16 - B - 2, 16 - A - 2):                     # (each rail 2 px: r in [lo, lo + 2))
                if lo <= r < lo + 2:
                    outer = r >= lo + 1
                    im.put(x, y, STEEL_L if outer == outer_lit else STEEL_D)
    return im


def rail_x():
    """Two lines crossing: the gravel of both, the outer sleepers of each, the four rails over all."""
    im = Img(16, 16)
    for y in range(16):
        for x in range(16):
            if 1 <= x < 15 or 1 <= y < 15:
                if ((x in (0, 15) and not 1 <= y < 15) or (y in (0, 15) and not 1 <= x < 15)):
                    continue
                if ((x in (1, 14) and not 1 <= y < 15) or (y in (1, 14) and not 1 <= x < 15)) and _hash(x, y, 9) & 1:
                    continue
                _bed_px(im, x, y)
    for y in (1, 13):                                              # the vertical line's sleepers at its ends
        for x in range(1, 15):
            im.put(x, y, WOOD_L if (x + y) % 5 else WOOD)
            im.put(x, y + 1, WOOD_D)
    for x in (1, 13):                                              # the level line's, at its ends
        for y in range(3, 13):
            im.put(x, y, WOOD_L if (x + y) % 5 else WOOD)
            im.put(x + 1, y, WOOD_D)
    for y in range(16):
        for x, c in ((A, STEEL_L), (A + 1, STEEL_D), (B, STEEL_L), (B + 1, STEEL_D)):
            im.put(x, y, c)
    for x in range(16):
        for y, c in ((A, STEEL_L), (A + 1, STEEL_D), (B, STEEL_L), (B + 1, STEEL_D)):
            if x in (A + 1, B + 1) and y in (A, B):
                continue                                           # (where they cross, the level rail's light stays on top)
            im.put(x, y, c)
    return im


# ----------------------------------------------------------------------------------------------- icons
def icon_support():
    im = Img(24, 24)
    top = 3
    post(im, 4, top + 4, 20, 3)
    post(im, 17, top + 4, 20, 3)
    beam(im, 1, 22, top, 4)
    for i in range(4):                                             # knee braces, post to beam
        for d in (0, 1):
            im.put(7 + i + d, top + 7 - i, WOOD if d else WOOD_L)
            im.put(16 - i - d, top + 7 - i, WOOD_D if d else WOOD)
    for x0 in (3, 16):
        paint(im, rect(x0, 21, x0 + 4, 22), '#6a6474')
        paint(im, rect(x0, 21, x0 + 4, 21), '#8d8796')
    return outline(im)


def icon_lantern():
    im = Img(24, 24)
    # the loop
    for x, y in ((10, 2), (11, 1), (12, 1), (13, 2)):
        im.put(x, y, STEEL_L)
    im.put(9, 3, STEEL_D)
    im.put(14, 3, STEEL_D)
    # the cap: a roof, its top lit
    paint(im, rect(9, 4, 14, 4), STEEL_L)
    paint(im, rect(7, 5, 16, 5), STEEL)
    paint(im, rect(6, 6, 17, 6), STEEL_D)
    paint(im, rect(7, 5, 9, 5), STEEL_L)
    # the glass, lit from the flame inside
    for y in range(7, 17):
        for x in range(7, 17):
            d = math.hypot((x + .5 - 12) / 4.6, (y + .5 - 12.5) / 5.2)
            im.put(x, y, LIT_W if d < .32 else LIT_L if d < .7 else LIT)
    im.put(11, 14, '#c86a1a')                                     # the wick
    im.put(12, 14, '#c86a1a')
    for x in (7, 16):                                              # the cage
        paint(im, rect(x, 7, x, 16), STEEL_D if x == 16 else STEEL)
    for x in (10, 13):
        for y in range(7, 17):
            if y % 3 != 0:
                im.put(x, y, '#d89a3a')
    paint(im, rect(7, 7, 16, 7), STEEL)
    im.put(8, 8, '#ffffff')                                        # a glint on the glass
    im.put(8, 9, LIT_W)
    # the base
    paint(im, rect(6, 17, 17, 17), STEEL_L)
    paint(im, rect(6, 18, 17, 19), STEEL)
    paint(im, rect(7, 20, 16, 20), STEEL_D)
    return outline(im)


def icon_rail():
    """A short piece of track running across, seen from above at a slant: three sleepers, two rails cut off square."""
    im = Img(24, 24)
    for x0 in (3, 10, 17):                                         # the sleepers: lit tops, their fronts in shade
        paint(im, rect(x0, 6, x0 + 3, 17), WOOD)
        paint(im, rect(x0, 6, x0, 17), WOOD_L)
        paint(im, rect(x0 + 3, 6, x0 + 3, 17), WOOD_D)
        paint(im, rect(x0, 18, x0 + 3, 19), WOOD_DD)
        paint(im, rect(x0, 18, x0, 18), WOOD_D)
        im.put(x0 + 1, 7 + x0 % 5, WOOD_D)                       # the grain
        im.put(x0 + 2, 13 - x0 % 3, WOOD_D)
    for y0 in (7, 14):                                             # the rails: a lit top, an iron side, a dark foot
        paint(im, rect(1, y0, 22, y0), STEEL_L)
        paint(im, rect(1, y0 + 1, 22, y0 + 1), STEEL)
        paint(im, rect(1, y0 + 2, 22, y0 + 2), STEEL_D)
        im.put(22, y0, STEEL)                                      # the cut ends
        im.put(22, y0 + 1, STEEL_D)
        im.put(1, y0, '#c8d0e0')
    return outline(im)


def icon_dynamite():
    """Three red sticks tied with cord, a fuse from the middle one, a spark at its end."""
    im = Img(24, 24)
    for x0, y0 in ((4, 8), (14, 8), (9, 6)):                       # the two at the sides, then the middle one in front
        stick = Img(24, 24)
        w, y1 = 5, 20
        for y in range(y0 + 1, y1 + 1):
            for x in range(x0, x0 + w):
                k = x - x0
                stick.put(x, y, RED_L if k == 1 else RED_D if k == w - 1 else RED_D if y == y1 else RED)
        paint(stick, rect(x0, y0, x0 + w - 1, y0), '#e8d4b0')     # its end: the paper rolled over, pale
        paint(stick, rect(x0 + 1, y0 + 1, x0 + w - 2, y0 + 1), '#c8b08a')
        stick.put(x0 + 1, y0, '#fff4dc')
        outline(stick)
        im.paste(stick)
    for y in (11, 16):                                             # the cord round them
        paint(im, rect(3, y, 19, y), '#5a3820')
        paint(im, rect(4, y + 1, 18, y + 1), '#bd8650')
    for x, y in ((11, 5), (11, 4), (12, 3), (13, 3), (14, 2), (15, 2)):   # the fuse, curling up to the right
        im.put(x, y, '#d8d0b0' if (x + y) % 2 else '#a89c78')
    im = outline(im)
    for x, y, c in ((16, 1, FIRE['y']), (17, 1, FIRE['n']), (16, 0, FIRE['n']), (17, 2, FIRE['r']), (18, 0, FIRE['y']),
                    (19, 2, FIRE['n']), (16, 2, FIRE['W'])):
        im.put(x, y, c)                                            # the spark (no outline: it glows)
    return im


# ----------------------------------------------------------------------------------------------- the blast
def _rim(t, seed, k=.16):
    """How far out the edge of a puff reaches at angle t: 1, give or take a lumpy k."""
    return 1 + k * (math.sin(t * 5 + seed) * .6 + math.sin(t * 9 + seed * 2.3) * .4)


def blast(frame):
    """Frame 1..4 of a dynamite blast, 48 x 48, its middle at (24, 24)."""
    im = Img(48, 48)
    cx, cy = 24, 24
    rnd = lcg(40 + frame)
    if frame == 1:                                                 # the flash: a white star, sparks thrown out
        for y in range(48):
            for x in range(48):
                dx, dy = x + .5 - cx, y + .5 - cy
                r = math.hypot(dx, dy)
                t = math.atan2(dy, dx)
                ray = abs(math.cos(t * 4)) ** 8                    # eight rays
                reach = 6 + 13 * ray
                if r < 5:
                    im.put(x, y, FIRE['W'])
                elif r < 7.5 and (x + y) % 2 == 0 or r < 6.5:
                    im.put(x, y, FIRE['y'])
                elif r < reach * .55:
                    im.put(x, y, FIRE['W'] if ray > .5 else FIRE['y'])
                elif r < reach:
                    im.put(x, y, FIRE['y'] if r < reach * .8 else FIRE['n'])
                elif r < 9 and (x + y) % 2 == 0:
                    im.put(x, y, FIRE['n'])
        for _ in range(14):                                        # sparks
            t = next(rnd) * math.tau
            r = 12 + next(rnd) * 9
            x, y = round(cx + math.cos(t) * r), round(cy + math.sin(t) * r)
            im.put(x, y, FIRE['y'])
            im.put(x - round(math.cos(t)), y - round(math.sin(t)), FIRE['n'])
        return im
    if frame == 2:                                                 # the fire ball
        R = 15
        for y in range(48):
            for x in range(48):
                dx, dy = x + .5 - cx, (y + .5 - cy) * 1.05
                r = math.hypot(dx, dy)
                t = math.atan2(dy, dx)
                e = R * _rim(t, 1.3, .14)
                if r >= e:
                    continue
                k = r / e
                lit = (-dx - dy) / (r + 1e-6) * .12                # brighter towards the top left
                k -= lit
                c = FIRE['W'] if k < .3 else FIRE['y'] if k < .55 else FIRE['n'] if k < .8 else FIRE['r'] if k < .93 else FIRE['R']
                im.put(x, y, c)
        for _ in range(18):                                        # bits of rock thrown out
            t = next(rnd) * math.tau
            r = 17 + next(rnd) * 6
            x, y = round(cx + math.cos(t) * r), round(cy + math.sin(t) * r)
            im.put(x, y, '#3d384c')
            if next(rnd) < .5:
                im.put(x + 1, y, '#5a546a')
        return im
    if frame == 3:                                                 # smoke rolling out, fire dying in it, stones flying
        SM = ('#8a8494', '#625c70', '#454053', '#2e2a38')           # light, middle, shade, rim
        puffs = [(cx + math.cos(a) * 11, cy + 1 + math.sin(a) * 9, 6.5 + (i % 3) * 1.2)
                 for i, a in enumerate(k * math.tau / 7 + .3 for k in range(7))]
        puffs.sort(key=lambda p: p[1])                             # (back to front: the lower puffs over the upper)
        puffs.insert(0, (cx, cy - 1, 8.5))
        for px_, py_, pr in puffs:                                 # each puff its own billow, its edge in shade, over the last
            puff = Img(48, 48)
            for x, y in ell(px_, py_, pr, pr * .9):
                if 0 <= x < 48 and 0 <= y < 48:
                    lit = (px_ - (x + .5)) + (py_ - (y + .5))
                    puff.put(x, y, SM[0] if lit > pr * .45 else SM[2] if lit < -pr * .6 else SM[1])
            for y in range(48):
                for x in range(48):
                    if puff.p[y][x][3] and any(not puff.get(x + a, y + b)[3] for a, b in ((1, 0), (0, 1), (1, 1))):
                        puff.put(x, y, SM[2])                      # (the lower right rim of a billow)
            im.paste(puff)
        im = outline(im, SM[3])
        rnd2 = lcg(7)
        for y in range(48):                                        # the fire still glowing at the heart of it
            for x in range(48):
                r = math.hypot(x + .5 - cx, (y + .5 - cy) * 1.15)
                n = next(rnd2)
                if r < 2.5:
                    im.put(x, y, FIRE['y'])
                elif r < 4.5 + n * 1.5:
                    im.put(x, y, FIRE['n'])
                elif r < 6.5 + n * 2 and n > .35:
                    im.put(x, y, FIRE['r'] if n > .6 else '#7a3a3c')
        for _ in range(12):                                        # stones flying out
            t = next(rnd) * math.tau
            r = 19 + next(rnd) * 4
            x, y = round(cx + math.cos(t) * r), round(cy + math.sin(t) * r)
            if 1 <= x < 46 and 1 <= y < 46:
                paint(im, {(x, y), (x + 1, y), (x, y + 1)}, '#5a546a')
                im.put(x, y, '#a19bae')
                im.put(x + 1, y + 1, D)
        return im
    # frame 4: the dust settling: a wide cloud, thinner to its edge (see-through), a few puffs of smoke left over it
    for y in range(48):
        for x in range(48):
            dx, dy = x + .5 - cx, (y + .5 - cy - 2) / .8
            r = math.hypot(dx, dy)
            t = math.atan2(dy, dx)
            e = 21 * _rim(t, 4.1, .12)
            if r >= e:
                continue
            k = r / e
            grain = _hash(x, y, 4) / 1023
            a = (1 - k * k) * 170 + grain * 30 - 15
            if a < 25:
                continue
            c = '#a89a88' if grain > .8 else '#7a6e62' if grain < .15 else '#8f8272'
            im.put(x, y, hx(c, max(0, min(255, round(a * .85)))))
    for (px_, py_, pr) in ((18, 19, 4), (29, 17, 3.5), (25, 24, 3)):      # last puffs of smoke
        for x, y in ell(px_, py_, pr, pr * .85):
            d = math.hypot(x + .5 - px_, (y + .5 - py_) / .85) / pr
            lit = (px_ - x) + (py_ - y) > 0
            im.put(x, y, hx('#8a8494' if lit else '#6a6474', round(150 - d * 90)))
    return im


# ----------------------------------------------------------------------------------------------- all of it

def kit_bar():
    """The supplies' bar in the mine, 18 x 18, cut in nine (6 a side) for a CSS border-image: a timber frame (the mine's
    supports' wood) with its corners notched and an iron plate on each, dark rock between."""
    im = Img(18, 18)
    line = '#140f18'
    for y in range(18):
        for x in range(18):
            if x in (0, 17) and y in (0, 17):
                continue
            if x in (0, 17) or y in (0, 17):
                im.put(x, y, line)
            elif y in (1, 2, 3, 14, 15, 16) or x in (1, 2, 3, 14, 15, 16):
                c = WOOD
                if y == 1 or x == 1:
                    c = WOOD_L
                elif y == 16 or x == 16:
                    c = WOOD_DD
                elif y == 3 and 3 <= x <= 14 or x == 3 and 3 <= y <= 14:
                    c = WOOD_D
                im.put(x, y, c)
            else:
                im.put(x, y, '#231d2c' if (x * 7 + y * 3) % 11 else '#2c2536')
    for cx, cy in ((2, 2), (15, 2), (2, 15), (15, 15)):
        im.put(cx, cy, STEEL_L)
    return im


def kit_slot(on=False):
    """A slot in that bar, 12 x 12, cut in nine (4 a side): sunk into the rock (dark at its top and left, lit along its
    foot and right); picked, framed in gold."""
    im = Img(12, 12)
    edge, lo, hi, mid = ('#8a5f12', '#d9a52c', '#ffd76b', '#3a3020') if on else ('#0e0b12', '#120e18', '#4a4258', '#1b1622')
    for y in range(12):
        for x in range(12):
            if x in (0, 11) and y in (0, 11):
                continue
            if x in (0, 11) or y in (0, 11):
                im.put(x, y, edge)
            elif x == 1 or y == 1:
                im.put(x, y, lo)
            elif x == 10 or y == 10:
                im.put(x, y, hi)
            else:
                im.put(x, y, mid)
    return im

def pictures():
    """Every picture, by its file name in assets/mine/."""
    out = {
        'kit-bar.png': kit_bar(),
        'kit-slot.png': kit_slot(),
        'kit-slot-on.png': kit_slot(True),
        'kit-support.png': icon_support(),
        'kit-lantern.png': icon_lantern(),
        'kit-rail.png': icon_rail(),
        'kit-dynamite.png': icon_dynamite(),
        'put-support.png': support(),
        'put-lantern.png': lantern_post(),
        'rail-h.png': rail_h(),
        'rail-v.png': rail_v(),
        'rail-x.png': rail_x(),
    }
    for sides in ('ne', 'nw', 'se', 'sw'):
        out[f'rail-{sides}.png'] = rail_bend(sides)
    for f in range(1, 5):
        out[f'blast-{f}.png'] = blast(f)
    import furnace                                                 # (the Smelter window's furnace: a file of its own)
    out.update(furnace.pictures())
    import workbench                                               # (the Tool shed window's bench, wall and board)
    out.update(workbench.pictures())
    import geodecut                                                # (the Geode cutter window's stone, geode and wall)
    out.update(geodecut.pictures())
    import boardui                                                 # (the Order board window's pieces)
    out.update(boardui.pictures())
    import minevein                                                # (the crystal veins glowing in the mine at night)
    out.update(minevein.pictures())
    import minedeepkit                                             # (the deep floors' items' icons, the way down's marks)
    out.update(minedeepkit.icons())
    return out


def build(sheet_path=None):
    os.makedirs(OUT, exist_ok=True)
    made = pictures()
    for name, img in made.items():
        img.save(os.path.join(OUT, name))
    if sheet_path:
        sheet(list(made.values()), 6, pad=4, labels=[n[:-4] for n in made], cell=(48, 48)).save(sheet_path, 4)
    print(f'mine kit: {len(made)} pictures')
    return made


if __name__ == '__main__':
    build(sys.argv[1] if len(sys.argv) > 1 else None)
