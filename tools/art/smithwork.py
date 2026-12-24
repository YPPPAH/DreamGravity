"""The blacksmith's three work panels (js/ui/smithy.js), each with its thing seen up close, as furnace.py draws the
Mountains smelter's furnace: the room's sprites (smithy.py smith_frame, grind_frame, furnace_frame) drawn large, in the
room's palette.

    anvil-1, anvil-2   the anvil on its stump, a bar on its face glowing (two frames: the glow breathing), tongs
                       lying on the face, the smith's hammer leant against the stump, a horseshoe on the floor
    anvil-up, anvil-hit  the strike: the hammer raised over the bar, then down on it, white hot, sparks flying
    grind-0            the grindstone still: a sandstone wheel in an A-frame over a water trough, its crank, a rest
    grind-1..4         turning (the crank round, the marks on the wheel with it), a blade on the rest, sparks off it
    forge-1..3         the forge: a hearth of dressed stone with an arched mouth, its fire alive, an iron hood and
                       flue; the great bellows beside it on a trestle
    forge-blow-1..3    the bellows pumped hard: the fire roaring up into the hood, sparks
    wall               a 22 x 20 tile: the room's back wall of red-brown brick (11 x 5 bricks, as smithy.py land())
    plate              an 18 x 18 iron plate, cut in nine (6 a side) for a CSS border-image: blue-grey iron, gold rivets

All but the tile and the plate 120 x 104, clear round them, drawn in the same place so they swap.

    python3 tools/art/smithwork.py [sheet.png]     writes assets/smithy/work/<name>.png
(a folder of its own: smithy.py's build() clears assets/smithy/ of every picture it does not draw itself)
"""
import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)

from px import Img, blend, lcg, sheet  # noqa: E402
from world import GOLD, GOLD_D, GOLD_L, WOOD, WOOD_D, WOOD_DD, WOOD_L, ell, outline, paint, poly, rect, shade, stroke  # noqa: E402

W, H = 120, 104
# (smithy.py's colours: the room's iron, stone, brick, fire)
IRON, IRON_L, IRON_D = '#5f6070', '#9aa0b4', '#33343f'
IRON_W, IRON_DD = '#c8ccdc', '#24252e'
STONE, STONE_B, STONE_L, STONE_D = '#7c7a86', '#6e6c78', '#97949f', '#4e4c58'
BRICK, BRICK_B, BRICK_L, MORTAR = '#5a3a34', '#4c302c', '#74504a', '#2e2024'
FIRE = ('#ffe48a', '#ffb43a', '#f0662a', '#b8321e')
HOT_W = '#fff6d0'
BARK, BARK_D = '#4a2e1c', '#2e1c10'
SAND, SAND_L, SAND_D, SAND_DD = '#b9b4a8', '#dcd8cc', '#86827a', '#6e6a62'
WATER, WATER_L, WATER_D = '#4a86a8', '#8fd0ea', '#2e5a78'
LEATHER, LEATHER_L, LEATHER_D = '#64301c', '#9a5434', '#3e1c10'


def _hash(x, y, s=0):
    return ((x * 73856093) ^ (y * 19349663) ^ (s * 83492791)) & 1023


def _grain(im, pts, base, seed, dark=.22, light=.14):
    """Wood: each pixel its piece's colour, a darker fleck now and then, a lighter one less often."""
    for x, y in pts:
        v = _hash(x, y // 2, seed) / 1023
        im.put(x, y, blend(base, '#1a0e08', dark) if v > .92 else blend(base, '#ffe0b0', light) if v < .05 else base)


# ------------------------------------------------------------------ the anvil
FLOOR = 101
STUMP_TOP = 68                  # the middle of the stump's top face
FACE = 37                       # the anvil's face: its top surface's first row


def stump(im):
    """A thick round of oak the anvil stands on: its top face cut flat (rings), bark down its sides, two iron bands."""
    cx = 60
    body = rect(36, STUMP_TOP, 84, FLOOR - 1) | ell(cx, FLOOR - 2, 25, 3)
    for x, y in body:                                                       # bark: streaks down it, lit on the left
        v = _hash(x, (y + x * 7) // 11, 5) / 1023                         # (long ridges of bark, down it)
        c = BARK
        if x < 40:
            c = blend(BARK, '#a8784a', .35)
        elif x > 79:
            c = BARK_D
        if v > .72 or x % 5 == 0:
            c = blend(c, '#120a06', .4)
        elif v < .15:
            c = blend(c, '#c09060', .2)
        im.put(x, y, c)
    for y0 in (76, 92):                                                     # the bands, riveted
        band = {(x, y) for x, y in body if y0 <= y <= y0 + 2}
        paint(im, band, IRON)
        paint(im, {(x, y) for x, y in band if y == y0}, IRON_L)
        paint(im, {(x, y) for x, y in band if y == y0 + 2}, IRON_D)
        for x in (44, 60, 76):
            im.put(x, y0 + 1, IRON_W)
    top = ell(cx, STUMP_TOP, 25, 4.5)
    paint(im, top, '#c8a070')
    for r in (19, 13, 7):                                                   # its rings
        paint(im, ell(cx, STUMP_TOP, r + .5, r * .18 + .6) - ell(cx, STUMP_TOP, r - .5, r * .18 - .2), '#a07a4e')
    paint(im, {(x, y) for x, y in top if y >= STUMP_TOP + 3}, '#8a6038')       # its near edge, in shade
    paint(im, {(x, y) for x, y in top if y <= STUMP_TOP - 4}, '#e0bc8a')       # its far edge, lit
    for k in range(5):                                                      # a crack across it
        im.put(66 + k, STUMP_TOP - 1 + k // 2, '#7a5430')


def anvil_body(im):
    """The anvil, a London pattern seen from the side: horn to the left, a step down to the table, the face, the heel with
    its two holes to the right, a narrow waist and wide feet. Dark iron, lit from the top left; its face polished."""
    table = FACE + 2                                                        # (the step between the horn and the face)
    horn = poly([(8, table + 1), (16, table), (30, table), (30, FACE + 10), (24, FACE + 9), (17, FACE + 7), (11, FACE + 5)])
    body = rect(30, table, 35, FACE + 10) | rect(36, FACE, 96, FACE + 7) | rect(36, FACE + 8, 86, FACE + 9) | rect(36, FACE + 10, 82, FACE + 10)
    waist = poly([(42, FACE + 11), (79, FACE + 11), (72, FACE + 15), (70, FACE + 20), (51, FACE + 20), (49, FACE + 15)])
    feet = poly([(37, STUMP_TOP + 1), (45, FACE + 21), (76, FACE + 21), (84, STUMP_TOP + 1)]) - (ell(60.5, STUMP_TOP + 2, 7, 4))
    def body_tone(x, y, top, bot):
        k = (y - top) / max(1, bot - top)
        return IRON_L if k < .15 else blend(IRON_L, IRON, .5) if k < .3 else IRON if k < .75 else blend(IRON, IRON_D, .5)
    for x, y in horn | body:
        bot = FACE + 10 if x < 36 else FACE + 10
        top = table if x < 36 else FACE
        im.put(x, y, body_tone(x, y, top, bot))
    for part in (horn | body, ):
        paint(im, {(x, y) for x, y in part if (x, y + 1) not in part}, IRON_D)   # their undersides
    shade(im, waist, IRON, blend(IRON, IRON_L, .6), IRON_D, 2, 3)
    shade(im, feet, IRON, blend(IRON, IRON_L, .6), IRON_D, 2, 2)
    paint(im, edge_rows(feet, 0), IRON_L)
    # the horn: a bright line along its top, a glint near its tip
    paint(im, {(x, y) for x, y in horn if (x, y - 1) not in horn}, IRON_W)
    # the face: its top seen a little from above, polished, its edge catching the light
    paint(im, rect(36, FACE - 2, 96, FACE - 1), IRON_L)
    paint(im, rect(37, FACE - 2, 95, FACE - 2), IRON_W)
    paint(im, rect(30, table - 1, 35, table - 1), IRON_L)                   # the table's top
    paint(im, rect(36, FACE, 96, FACE), IRON_D)                             # the face's thick steel plate, its seam
    paint(im, rect(96, FACE, 96, FACE + 7), IRON_D)
    # the hardy and pritchel holes in the heel
    paint(im, rect(86, FACE - 2, 88, FACE - 1), IRON_DD)
    paint(im, rect(80, FACE - 2, 80, FACE - 1), IRON_DD)
    # the waist's shadow under the body, the feet's under the waist
    paint(im, rect(44, FACE + 11, 77, FACE + 11), IRON_DD)
    paint(im, rect(48, FACE + 21, 73, FACE + 21), IRON_D)
    # a maker's mark on the body: three dots
    for x in (56, 59, 62):
        im.put(x, FACE + 5, IRON_D)


def edge_rows(pts, row):
    """The top pixel of each column of a shape (row 0), or the one under it."""
    top = {}
    for x, y in pts:
        top[x] = min(top.get(x, 999), y)
    return {(x, y + row) for x, y in top.items()}


def bar(im, heat):
    """The bar on the face: iron worked hot. `heat` 0 (dull red), 1 (orange), 2 (yellow), 3 (white)."""
    b = rect(40, FACE - 5, 66, FACE - 3)
    tones = (('#8a2a1e', '#b8402a', '#5a1a14'), ('#e0602a', '#ffa040', '#a8321e'), ('#ffb43a', '#ffe48a', '#e0602a'),
             ('#ffe48a', HOT_W, '#ffb43a'))[heat]
    paint(im, b, tones[0])
    paint(im, rect(41, FACE - 5, 66, FACE - 5), tones[1])
    paint(im, rect(40, FACE - 3, 66, FACE - 3), tones[2])
    paint(im, rect(40, FACE - 5, 40, FACE - 3), tones[2])                    # its end, cooler
    paint(im, rect(36, FACE - 4, 39, FACE - 3), blend(tones[2], IRON_D, .5))  # tapering to a point (being drawn out)


def tongs(im):
    """Tongs lying along the face: their jaws on the bar's right end, the long reins out over the heel."""
    paint(im, rect(64, FACE - 6, 69, FACE - 6), IRON_D)                      # the jaws, over and under its end
    paint(im, rect(64, FACE - 2, 69, FACE - 2) - rect(66, FACE - 2, 69, FACE - 2), IRON_D)
    paint(im, rect(69, FACE - 6, 71, FACE - 3), IRON)                       # the rivet joint
    im.put(70, FACE - 5, IRON_W)
    for k, x in enumerate(range(72, 98)):                                   # the reins, the upper one rising a little
        y = FACE - 5 + (1 if k < 6 else 0) - (1 if k > 18 else 0)
        im.put(x, y, IRON_L)
        im.put(x, FACE - 3, IRON)


def _handle(im, x0, y0, x1, y1, thick=2):
    """A hammer's ash handle from (x0, y0) to (x1, y1), two pixels thick, lit on top; a leather grip at its far end."""
    n = max(abs(x1 - x0), abs(y1 - y0))
    for k in range(n + 1):
        x, y = round(x0 + (x1 - x0) * k / n), round(y0 + (y1 - y0) * k / n)
        grip = k > n - 7
        im.put(x, y, ('#7a4a2a' if k % 2 else '#9a6038') if grip else WOOD_L)
        im.put(x, y + 1, '#4e2c18' if grip else WOOD)
        if thick > 2:
            im.put(x + 1, y, '#4e2c18' if grip else WOOD_D)


def _head(im, x, y, face_down=True):
    """A hammer's head, 14 x 10: lit top and left, its striking face dark (down, or to the right)."""
    head = rect(x, y, x + 13, y + 9)
    shade(im, head, IRON, IRON_L, IRON_D)
    paint(im, rect(x + 1, y, x + 12, y), IRON_W)
    paint(im, rect(x, y + 9, x + 13, y + 9) if face_down else rect(x + 13, y + 1, x + 13, y + 9), IRON_DD)
    paint(im, rect(x + 5, y + 3, x + 8, y + 5), IRON_D)                      # the wedge through the eye


def hammer_leant(im):
    """The smith's hammer leant against the stump: its head on the floor, its handle up to the stump's edge."""
    _handle(im, 84, 63, 93, 90, 3)
    head = rect(87, 91, 100, 99)
    shade(im, head, IRON, IRON_L, IRON_D)
    paint(im, rect(88, 91, 99, 91), IRON_W)
    paint(im, rect(87, 99, 100, 99), IRON_DD)


def _arc(im, cx, cy, r, a0, a1, colour, every=1):
    """Streaks of the swing: a piece of a circle round the smith's hands (angles in degrees, y down)."""
    n = int(abs(a1 - a0) * r / 40) + 2
    for k in range(n):
        if k % every:
            continue
        a = math.radians(a0 + (a1 - a0) * k / (n - 1))
        im.put(round(cx + r * math.cos(a)), round(cy + r * math.sin(a)), colour)


def hammer_air(im, pose):
    """The hammer in the swing: 'up' raised high over the bar, 'hit' down on it. Its handle runs back up and right,
    to the smith's hands (out of the picture), the streaks of the swing curving round them."""
    if pose == 'up':
        _head(im, 44, 2)
        _handle(im, 57, 6, 84, 14)
        return
    _head(im, 46, FACE - 15)
    _handle(im, 59, FACE - 11, 86, FACE - 24)
    for x, y0, n in ((47, 9, 7), (52, 6, 9), (57, 9, 7)):                      # the way it came down: streaks over it
        paint(im, {(x, y0 + k) for k in range(n)}, '#e8ecf4')
        paint(im, {(x, y0 + k) for k in range(0, n, 3)}, '#9aa0b4')


def strike_sparks(im):
    """Sparks off the strike: flung out low and wide from under the hammer's face, white at the heart."""
    hearts = ((40, 28), (38, 26), (63, 29), (65, 27))
    for x, y in hearts:
        im.put(x, y, HOT_W)
    rnd = lcg(11)
    for side in (-1, 1):
        ox = 42 if side < 0 else 60
        for k in range(9):
            a = math.radians(15 + next(rnd) * 55)
            r = 5 + next(rnd) * 20
            x, y = round(ox + side * math.cos(a) * r), round(FACE - 6 - math.sin(a) * r * .8)
            c = HOT_W if r < 10 else FIRE[0] if r < 17 else FIRE[1]
            im.put(x, y, c)
            if r > 12:                                                      # a tail back to where it came from
                im.put(round(x - side * math.cos(a) * 1.5), round(y + math.sin(a) * 1.2), FIRE[1] if r < 17 else FIRE[2])


def glow_on(im, cx, cy, rx, ry, colour, k):
    """The light of something hot on what is near it (only on what is drawn, in hard steps)."""
    for y in range(int(cy - ry), int(cy + ry) + 1):
        for x in range(int(cx - rx), int(cx + rx) + 1):
            p = im.get(x, y)
            if not p[3]:
                continue
            d = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2
            if d < 1:
                step = .66 if d < .3 else .33
                im.put(x, y, blend('#%02x%02x%02x' % p[:3], colour, k * step))


def horseshoe(im):
    """A horseshoe lying on the floor by the stump, its open end to us."""
    pts = (ell(22, 96, 7, 4) - ell(22, 96, 4, 2)) - rect(16, 97, 28, 101)
    pts |= rect(15, 96, 17, 98) | rect(27, 96, 29, 98)
    shade(im, pts, IRON, IRON_L, IRON_D)
    for x in (18, 22, 26):
        im.put(x, 93, IRON_DD)


def anvil(state='rest', frame=1):
    """`state`: 'rest' (frame 1 or 2: the bar's glow breathing), 'up', 'hit'."""
    im = Img(W, H)
    stump(im)
    anvil_body(im)
    tongs(im)
    bar(im, {'rest': (0, 1)[frame - 1], 'up': 2, 'hit': 3}[state])
    if state == 'rest':
        hammer_leant(im)
    horseshoe(im)
    out = outline(im)
    hot = {'rest': 0, 'up': .3, 'hit': .5}[state]
    if hot:
        glow_on(out, 53, FACE - 1, 24, 3, '#ffb43a', hot)
    if state == 'rest' and frame == 2:
        glow_on(out, 53, FACE - 1, 18, 2.5, '#f0662a', .3)
    if state != 'rest':
        hammer = Img(W, H)
        hammer_air(hammer, state)
        hammer = outline(hammer)
        out.paste(hammer)
    if state == 'hit':
        strike_sparks(out)
    return out


# ------------------------------------------------------------------ the grindstone
GX, GY, GR = 62, 40, 31          # the wheel's middle and its radius
TROUGH = 63                      # the water's top in the trough


def wheel(im, turn):
    """The sandstone wheel face on: grain in it, a wet dark rim, wear marks that go round with it (`turn` 0..3 of a
    quarter turn), an iron hub."""
    disc = ell(GX, GY, GR, GR)
    for x, y in disc:
        d = math.hypot(x + .5 - GX, y + .5 - GY) / GR
        v = _hash(x, y, 9) / 1023
        c = SAND if d < .86 else SAND_D if d < .95 else SAND_DD
        if d < .86 and (x - GX) + (y - GY) < -GR * .55:
            c = SAND_L                                                      # lit at the top left
        elif d < .86 and (x - GX) + (y - GY) > GR * .75:
            c = blend(SAND, SAND_D, .6)
        if v > .96:
            c = blend(c, '#5a564e', .3)
        im.put(x, y, c)
    for r in (.62, .38):                                                    # rings worn into its face
        paint(im, ell(GX, GY, GR * r + .5) - ell(GX, GY, GR * r - .5), blend(SAND, SAND_D, .45))
    for k in range(6):                                                      # the marks: streaks across it, going round
        a = (k / 6 + turn / 24) * 2 * math.pi
        for t in range(5):
            rr = GR * (.45 + t * .08)
            x, y = round(GX + rr * math.cos(a + t * .05)), round(GY + rr * math.sin(a + t * .05))
            im.put(x, y, SAND_DD if k % 2 else SAND_D)
    hub = ell(GX, GY, 5, 5)
    shade(im, hub, IRON, IRON_L, IRON_D)
    paint(im, ell(GX, GY, 2, 2), IRON_DD)


def frame_legs(im):
    """The A-frame on the near side: two posts from the hub down to the trough, a cross bar."""
    for sx in (-1, 1):
        for k in range(26):
            x, y = round(GX + sx * (4 + k * .72)), GY + 4 + k
            for t in range(3):
                im.put(x + sx * t, y, (WOOD_L, WOOD, WOOD_D)[t] if sx < 0 else (WOOD_D, WOOD, WOOD_L)[2 - t])
    paint(im, rect(GX - 16, GY + 17, GX + 16, GY + 18), WOOD)
    paint(im, rect(GX - 16, GY + 17, GX + 16, GY + 17), WOOD_L)


def crank(im, turn):
    """The crank on the axle's end: an iron arm round from the hub, a wooden grip at its end (`turn`: a quarter each)."""
    a = math.radians(-45 + turn * 90)
    ex, ey = GX + 15 * math.cos(a), GY + 15 * math.sin(a)
    arm = stroke([(GX, GY), (ex, ey)], 1.3)
    paint(im, arm, IRON_L)
    grip = ell(ex, ey, 2.6, 2.6)
    shade(im, grip, WOOD_L, '#e0b47a', WOOD_D)
    paint(im, ell(GX, GY, 3, 3), IRON)
    im.put(GX - 1, GY - 1, IRON_W)


def trough_box(im):
    """The trough of water under the wheel: its far rim, the water the wheel dips into, its front of planks, legs."""
    paint(im, rect(16, TROUGH - 2, 105, TROUGH - 1), WOOD_D)                 # the far rim
    for x in (20, 99):                                                       # the legs, splayed a little
        leg = poly([(x - 1, 80), (x + 5, 80), (x + 6 + (2 if x > 60 else -3), FLOOR), (x + (2 if x > 60 else -3), FLOOR)])
        shade(im, leg, WOOD, WOOD_L, WOOD_D)
    paint(im, rect(22, 92, 100, 94), WOOD_D)                                 # the stretcher
    paint(im, rect(22, 92, 100, 92), WOOD)


def trough_front(im, turn, spin):
    """Drawn over the wheel's foot: the water, a ripple where it turns in it, then the trough's front planks."""
    paint(im, rect(16, TROUGH, 105, TROUGH + 2), WATER)
    paint(im, rect(16, TROUGH, 105, TROUGH), WATER_L)
    if spin:                                                                  # water thrown up where the wheel comes out
        for x, y in ((GX + GR - 6, TROUGH - 2), (GX + GR - 3, TROUGH - 3), (GX + GR, TROUGH - 1), (GX + GR - 9, TROUGH - 1)):
            im.put(x + (turn % 2), y, WATER_L)
    front = rect(14, TROUGH + 3, 107, 82)
    _grain(im, front, WOOD, 21)
    paint(im, rect(14, TROUGH + 3, 107, TROUGH + 3), WOOD_L)
    paint(im, rect(14, 72, 107, 72), WOOD_D)
    paint(im, rect(14, 82, 107, 82), WOOD_DD)
    for x in (14, 107):
        paint(im, rect(x, TROUGH + 3, x, 82), WOOD_D if x > 60 else WOOD_L)
    for x in (18, 103):                                                       # iron corners, nailed
        paint(im, rect(x - 2, TROUGH + 4, x + 1, 81), IRON)
        paint(im, rect(x - 2, TROUGH + 4, x - 2, 81), IRON_L)
        for y in (TROUGH + 6, 79):
            im.put(x, y, IRON_W)


def rest_bar(im):
    """The tool rest at the wheel's left: an iron bar held out to its rim on a brace from the trough."""
    paint(im, rect(10, 36, 30, 37), IRON)
    paint(im, rect(10, 36, 30, 36), IRON_L)
    for k in range(24):                                                      # the brace down to the trough's end
        im.put(13 + k // 6, 38 + k, IRON_D)
        im.put(14 + k // 6, 38 + k, IRON)


def blade(im):
    """A blade laid on the rest, its edge to the wheel: steel, a fuller down it, a guard and grip to the left."""
    paint(im, rect(6, 33, 31, 35), '#c8ccd8')
    paint(im, rect(6, 33, 31, 33), '#eef0f6')
    paint(im, rect(8, 34, 28, 34), '#9aa0b4')                                 # the fuller
    paint(im, {(31, 34), (32, 34)}, '#eef0f6')                                # (its edge on the stone)
    paint(im, rect(3, 30, 5, 38), GOLD)                                      # the guard
    paint(im, rect(3, 30, 3, 38), GOLD_L)
    paint(im, rect(0, 33, 2, 35), '#5a3a26')                                 # the grip


def grind_sparks(im, turn):
    """Sparks off the edge on the stone, flung up and out to the left the way the rim turns: short streaks."""
    rnd = lcg(40 + turn * 7)
    sx, sy = 32, 33
    for k in range(13):
        a = math.radians(196 + next(rnd) * 62)
        r = 4 + next(rnd) * 24
        x, y = sx + math.cos(a) * r, sy + math.sin(a) * r * .8
        c = HOT_W if r < 10 else FIRE[0] if r < 18 else FIRE[1]
        im.put(round(x), round(y), c)
        im.put(round(x - math.cos(a) * 1.4), round(y - math.sin(a) * 1.1), FIRE[1] if r < 18 else FIRE[2])
    for x, y in ((sx, sy), (sx - 1, sy - 1), (sx + 1, sy - 1)):
        im.put(x, y, HOT_W)


def grindstone(turn=0, spin=False):
    im = Img(W, H)
    trough_box(im)
    wheel(im, turn)
    frame_legs(im)
    crank(im, turn if spin else 0)
    rest_bar(im)
    trough_front(im, turn, spin)
    if spin:
        blade(im)
    out = outline(im)
    if spin:
        grind_sparks(out, turn)
    return out


# ------------------------------------------------------------------ the forge and its bellows
FX = 44                          # the forge's middle
HEARTH = (6, 82, 44, 95)         # the hearth's stones: x0, x1, y0, y1
MCY, MR = 68, 15                 # the mouth: its arch's middle (the springing line) and its opening's radius
COALS = 79                       # the coal bed's top
SILL = 82


def _block(im, x0, y0, x1, y1, base, warm):
    """One dressed stone block: lit on its top and left, dark at its foot and right, warmed by the fire near it."""
    for y in range(y0, y1 + 1):
        for x in range(x0, x1 + 1):
            c = STONE_L if y == y0 or x == x0 else STONE_D if y == y1 or x == x1 else base
            if base != STONE and _hash(x, y, 3) > 1000:
                c = STONE_D
            im.put(x, y, blend(c, '#ff8a3a', warm(x, y)))


def hearth(im, heat):
    """The hearth: courses of big dressed stones, staggered, on a plinth; the arch's wedge stones round its mouth, a
    keystone; the mouth dark inside. `heat` how much the fire warms the stones near it."""
    x0, x1, y0, y1 = HEARTH
    def warm(x, y):
        return 0                                                            # (only the arch's stones take the fire's light)
    paint(im, rect(x0, y0, x1, y1), MORTAR)
    for row, y in enumerate(range(y0, y1, 9)):
        xs = [x0] + list(range(x0 + (10 if row % 2 else 20), x1, 20)) + [x1 + 1]
        for a, b in zip(xs, xs[1:]):
            if b - a > 3:
                _block(im, a, y, b - 2, min(y + 7, y1), STONE if (a // 20 + row) % 3 else STONE_B, warm)
    paint(im, rect(x0 - 2, y1 + 1, x1 + 2, FLOOR), STONE_D)                  # the plinth
    paint(im, rect(x0 - 2, y1 + 1, x1 + 2, y1 + 1), STONE)
    paint(im, rect(x0 - 2, FLOOR, x1 + 2, FLOOR), '#3a3844')
    mouth = (ell(FX, MCY, MR, MR) & rect(0, 0, W, MCY)) | rect(FX - MR, MCY, FX + MR - 1, SILL - 1)
    ring = ((ell(FX, MCY, MR + 6, MR + 6) & rect(0, 0, W, MCY)) | rect(FX - MR - 6, MCY, FX + MR + 5, SILL - 1)) - mouth
    for x, y in ring:                                                         # the wedge stones, alternating
        if y < MCY:
            k = int((math.atan2(y + .5 - MCY, x + .5 - FX) + math.pi) / math.pi * 11)
        else:
            k = (y - MCY) // 5 + 30
        c = '#b8b4c0' if k % 2 else '#a29eac'
        im.put(x, y, blend(c, '#ff9a4a', .2 + heat * .15))
    for x, y in ring:                                                         # their joints
        if y < MCY:
            a = (math.atan2(y + .5 - MCY, x + .5 - FX) + math.pi) / math.pi * 11
            if a % 1 < .1:
                im.put(x, y, MORTAR)
        elif (y - MCY) % 5 == 4:
            im.put(x, y, MORTAR)
    paint(im, {(x, y) for x, y in ring if (x, y - 1) not in ring and (x, y - 1) not in mouth and y < MCY}, '#dcd8e2')
    key = rect(FX - 3, MCY - MR - 7, FX + 2, MCY - MR - 1)                    # the keystone, standing proud
    paint(im, key, '#c4c0cc')
    paint(im, rect(FX - 3, MCY - MR - 7, FX + 2, MCY - MR - 7), '#e4e0ea')
    paint(im, rect(FX + 2, MCY - MR - 6, FX + 2, MCY - MR - 1), '#8a8694')
    paint(im, mouth, '#1a0a0c')
    return mouth


def fire(im, mouth, frame, roar):
    """The fire in the mouth: a bed of coals, flames licking up the back of the arch (`frame` 1..3), taller and
    whiter when the bellows roar."""
    rnd = lcg(31 + frame * 17 + (50 if roar else 0))
    for x, y in sorted(mouth):
        lick = math.sin(x * .7 + frame * 2.1) * 3 + math.sin(x * .29 - frame * 1.3) * 2.5
        h = COALS - y
        reach = (27 if roar else 16) + lick - abs(x + .5 - FX) * (.35 if roar else .55)
        if h < reach:
            f = h / max(reach, 1) + next(rnd) * .16
            im.put(x, y, (HOT_W if roar and f < .18 else FIRE[0]) if f < .3 else FIRE[1] if f < .55 else FIRE[2] if f < .8 else FIRE[3])
    for x in range(FX - MR, FX + MR):                                          # the bed of coals
        for y in range(COALS, SILL):
            v = (x * 7 + y * 3 + frame * 5) % 9
            if y >= COALS + 1 or v < 6:
                im.put(x, y, '#ffe48a' if v == 0 else '#ff8a2a' if v < 3 else '#b8321e' if v < 6 else '#5a1a14')


def sill(im, heat):
    """The thick stone sill in front of the mouth, its top lit by the fire."""
    paint(im, rect(FX - MR - 8, SILL, FX + MR + 7, SILL + 1), blend(STONE_L, '#ffb45a', .3 + heat * .2))
    paint(im, rect(FX - MR - 8, SILL, FX + MR + 7, SILL), blend('#c8c4d0', '#ffd08a', .35 + heat * .2))
    paint(im, rect(FX - MR - 8, SILL + 2, FX + MR + 7, SILL + 5), STONE_D)
    paint(im, rect(FX - MR - 8, SILL + 6, FX + MR + 7, SILL + 6), '#3a3844')


def hood(im):
    """The hood over the hearth: riveted iron plates widening down, a rail along its foot; its flue going up, banded."""
    top, foot = 14, HEARTH[2] - 1
    body = poly([(FX - 12, top), (FX + 12, top), (HEARTH[1] + 3, foot - 3), (HEARTH[0] - 3, foot - 3)])
    for x, y in body:
        seam = (x - FX + 60) % 13 == 0
        c = '#3a3844' if seam else '#4a4856'
        if x < FX - 8 and (x - FX) * 1.0 + (y - top) * .3 < -14:
            c = '#55536a' if not seam else c
        im.put(x, y, c)
    paint(im, {(x, y) for x, y in body if (x - 1, y) not in body or (x, y - 1) not in body}, '#6a6878')
    paint(im, {(x, y) for x, y in body if (x + 1, y) not in body}, '#2e2c38')
    for y in range(top + 5, foot - 4, 6):                                       # rivets down the seams
        for x, yy in body:
            if yy == y and (x - FX + 60) % 13 == 1:
                im.put(x, y, IRON_L)
    rail = rect(HEARTH[0] - 4, foot - 3, HEARTH[1] + 4, foot)
    paint(im, rail, '#2e2c38')
    paint(im, rect(HEARTH[0] - 4, foot - 3, HEARTH[1] + 4, foot - 3), '#6a6878')
    for x in range(HEARTH[0], HEARTH[1] + 1, 8):
        im.put(x, foot - 2, IRON_L)
    flue = rect(FX - 8, 0, FX + 7, top - 1)
    paint(im, flue, '#3e3c4a')
    paint(im, rect(FX - 8, 0, FX - 7, top - 1), '#5a5868')
    paint(im, rect(FX + 6, 0, FX + 7, top - 1), '#2a2834')
    for y in (2, 9):
        paint(im, rect(FX - 9, y, FX + 8, y + 1), '#5a5868')
        paint(im, rect(FX - 9, y, FX + 8, y), '#7a7888')
        for x in (FX - 6, FX, FX + 6):
            im.put(x, y + 1, IRON_L)


def bellows(im, pump):
    """The great bellows on its trestle by the hearth, from the side: two paddle boards hinged at the brass nozzle (in
    the hearth's side, on the left), pleated leather between them, folds to the nozzle. `pump` 0 (open, full of air)
    to 2 (pressed down, blowing)."""
    nx, ny = 84, 70                                                            # the hinge, by the nozzle
    rise = (16, 11, 6)[pump]                                                   # how far the top board's end is up
    L = 30
    top_y = lambda x: ny - 1 - (x - nx) * rise / L
    bot_y = lambda x: ny + 2 + (x - nx) * 6 / L
    for x in range(nx + 1, nx + L):                                           # the leather, its pleats
        t, b = round(top_y(x)) + 1, round(bot_y(x)) - 1
        for y in range(t, b + 1):
            fold = (x - nx - abs(y - (t + b) / 2) * .8) % 6
            im.put(x, y, LEATHER_L if fold < 1.2 else LEATHER_D if fold < 2.4 else LEATHER)
    for x in range(nx, nx + L + 1):                                           # the boards: paddles, three thick
        ty, by = round(top_y(x)), round(bot_y(x))
        paint(im, {(x, ty - 2)}, '#e0b47a')
        paint(im, {(x, ty - 1), (x, ty)}, WOOD_L)
        paint(im, {(x, by), (x, by + 1)}, WOOD)
        paint(im, {(x, by + 2)}, WOOD_D)
    hx = nx + L + 1                                                            # the handles off the boards' ends
    ty = round(top_y(nx + L))
    paint(im, rect(hx, ty - 2, hx + 5, ty - 1), WOOD_D)
    paint(im, rect(hx + 4, ty - 4, hx + 6, ty), WOOD)
    paint(im, rect(nx - 4, ny - 1, nx, ny + 2), GOLD_D)                          # the nozzle, into the hearth's side
    paint(im, rect(nx - 4, ny - 1, nx, ny - 1), GOLD_L)
    paint(im, rect(nx - 1, ny - 3, nx + 1, ny + 4), IRON)                         # its iron collar, the hinge pin
    im.put(nx, ny, IRON_W)
    for x in (nx + 8, nx + 22):                                                # the trestle
        y0 = round(bot_y(x)) + 3
        leg = rect(x, y0, x + 2, FLOOR)
        shade(im, leg, WOOD, WOOD_L, WOOD_D)
    paint(im, rect(nx + 8, 92, nx + 24, 93), WOOD_D)


def forge_sparks(im, frame, roar):
    """Sparks going up out of the fire into the hood: a few, more when it roars."""
    pts = ((FX - 4, 56), (FX + 5, 52), (FX - 1, 47), (FX + 2, 60), (FX - 7, 50))
    more = ((FX + 8, 46), (FX - 10, 44), (FX + 3, 42), (FX - 3, 52), (FX + 10, 54), (FX - 6, 41))
    for k, (x, y) in enumerate(pts + (more if roar else ())):
        if roar or (k + frame) % 2 == 0:
            yy = y - (frame * 3) % 7
            im.put(x + frame % 2, yy, HOT_W if k % 3 == 0 else FIRE[0])
            if roar:
                im.put(x + frame % 2, yy + 1, FIRE[1])


def forge(frame=1, roar=False):
    im = Img(W, H)
    hood(im)
    heat = 1 if roar else .6
    mouth = hearth(im, heat)
    fire(im, mouth, frame, roar)
    sill(im, heat)
    bellows(im, (2, 1, 2)[frame - 1] if roar else 0)
    out = outline(im)
    forge_sparks(out, frame, roar)
    return out


# ------------------------------------------------------------------ the panel's wall and plate
def wall():
    """The panels' wall, a 22 x 20 tile: the room's back wall (smithy.py land()): red-brown bricks 11 x 5 with a lit top
    row, every other course moved on by 5, a few darker; dark mortar."""
    im = Img(22, 20)
    for y in range(20):
        row = y // 5
        for x in range(22):
            xx = (x + (row % 2) * 5) % 22
            b = xx // 11
            c = BRICK if (b + row) % 3 else BRICK_B
            if y % 5 == 4 or xx % 11 == 0:
                c = MORTAR
            elif y % 5 == 0:
                c = BRICK_L
            elif _hash(x, y, row) > 985:
                c = blend(c, '#1a1012', .35)
            im.put(x, y, c)
    return im


def plate():
    """The panels' plate, 18 x 18, cut in nine (6 a side) for a CSS border-image: the anvil's blue-grey iron, a dark
    outline with its corners notched, lit top and left, shaded foot and right, a gold rivet in each corner."""
    im = Img(18, 18)
    line = '#14141c'
    for y in range(18):
        for x in range(18):
            if x in (0, 17) and y in (0, 17):
                continue
            if x in (0, 17) or y in (0, 17):
                c = line
            elif y == 1 or x == 1:
                c = IRON_L
            elif y == 16 or x == 16:
                c = IRON_D
            elif y == 15:
                c = blend(IRON, IRON_D, .5)
            else:
                c = IRON
            im.put(x, y, c)
    for rx, ry in ((3, 3), (13, 3), (3, 13), (13, 13)):
        im.put(rx, ry, GOLD_L)
        im.put(rx + 1, ry, GOLD)
        im.put(rx, ry + 1, GOLD)
        im.put(rx + 1, ry + 1, GOLD_D)
    return im


# ------------------------------------------------------------------ the sheet
def pictures():
    """By file name in assets/smithy/work/."""
    out = {f'forge-{f}.png': forge(f) for f in (1, 2, 3)}
    out.update({f'forge-blow-{f}.png': forge(f, True) for f in (1, 2, 3)})
    out['grind-0.png'] = grindstone()
    out.update({f'grind-{k + 1}.png': grindstone(k, True) for k in range(4)})
    out.update({'anvil-1.png': anvil('rest', 1), 'anvil-2.png': anvil('rest', 2), 'anvil-up.png': anvil('up'), 'anvil-hit.png': anvil('hit')})
    out['wall.png'] = wall()
    out['plate.png'] = plate()
    return out


def build(sheet_path=None):
    made = pictures()
    root = os.path.normpath(os.path.join(HERE, '..', '..', 'assets', 'smithy', 'work'))
    os.makedirs(root, exist_ok=True)
    for name, img in made.items():
        img.save(os.path.join(root, name))
    if sheet_path:
        sheet(list(made.values()), 4, pad=6, labels=[n[:-4] for n in made]).save(sheet_path, 4)
    print(f'smithwork: {len(made)} pictures')
    return made


if __name__ == '__main__':
    build(sys.argv[1] if len(sys.argv) > 1 else None)
