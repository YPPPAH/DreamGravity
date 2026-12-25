"""The Magic shop's three work panels (js/ui/magictables.js), each with its table seen up close, as smithwork.py draws
the blacksmith's: the room's sprites (magicroom.py altar_frame, cauldron_frame, font_frame) drawn large, in the room's
palette.

    altar-1..4        the Star altar: a carved pedestal on two steps, its column fluted round a panel of runes that
                      glow, a gold dish on top; over it a big gold star, faceted, bobbing, sparks turning round it;
                      a candle burning on each side of the lower step
    altar-hot-1..3    a star laid: the star flares white, rays out of it, light pouring down onto the dish
    cauldron-1..4     the Cauldron: a black iron pot, a hoop of rivets round its belly, ear rings, on three legs
                      over a fire of logs in a ring of stones; the lilac brew bubbling, a ladle in it, sparkles rising
    cauldron-hot-1..3 the brew boiling up: a dome of it over the rim, big bubbles, a puff of Stardust rising
    font-1..4         the Blessing font: a wide stone basin, a band of carved leaves round it, on a turned stem and
                      two slabs; its water glowing cyan, a shimmer passing over it, rings, motes of light lifting off
    font-hot-1..3     a blessing dipped: the water leaps up in a spout of light, rings spreading, drops falling
    wall              a 24 x 18 tile: the tower room's wall of purple-grey stone (magicroom.py land())
    plate             an 18 x 18 plate cut in nine (6 a side) for a CSS border-image: deep purple, gold stars

All but the tile and the plate 120 x 104, clear round them, drawn in the same place so they swap.

    python3 tools/art/magicwork.py [sheet.png]     writes assets/magicroom/work/<name>.png
(a folder of its own: magicroom.py's build() writes only its own pictures into assets/magicroom/)
"""
import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)

from px import Img, blend, sheet  # noqa: E402
from world import GOLD, GOLD_D, GOLD_L, WOOD, WOOD_D, WOOD_L, ell, outline, paint, poly, rect, shade, stroke  # noqa: E402

W, H = 120, 104
FLOOR = 101
# (magicroom.py's colours)
PU_DD, PU_D, PU, PU_L, PU_LL = '#24163f', '#3b2566', '#563a8f', '#7a5cb8', '#a98ae0'
CY, CY_L, CY_D = '#7fe8ff', '#dcfbff', '#3aa6d0'
MG, MG_L, MG_D = '#e070ff', '#f6c4ff', '#9a3ac8'
STAR, STAR_L, STAR_W = '#ffd24a', '#fff3a0', '#fffbe6'
STAR_D, STAR_DD = '#e0a020', '#b87414'
ST, ST_L, ST_D, ST_DD = '#8c82a6', '#aaa0c2', '#6c6288', '#4e4668'
ST_LL = '#c6bedc'
IRON, IRON_L, IRON_D = '#3a3648', '#5c5870', '#211e2c'
IRON_S = '#8a86a0'
BREW, BREW_L, BREW_D = '#c49cff', '#eedcff', '#8a5ad8'
WAX, WAX_L, WAX_D = '#efe4c8', '#fff8e6', '#c8b890'
LINE = '#1a1426'
FLAME = ('#fff6c8', '#ffd24a', '#f68a2c', '#e0402a')


def _hash(x, y, s=0):
    return ((x * 73856093) ^ (y * 19349663) ^ (s * 83492791)) & 1023


def twinkle(im, x, y, big=False, core=STAR_W, arm=STAR):
    """A four-pointed spark: a core, arms one (or two) long."""
    im.put(x, y, core)
    for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        im.put(x + dx, y + dy, arm)
        if big:
            im.put(x + 2 * dx, y + 2 * dy, blend(arm, '#000000', .1))


def flame(im, x, y, tall, lean=0):
    """A small flame standing on (x, y): a teardrop, white-gold in its heart, red at its edge."""
    for k in range(tall):
        yy = y - k
        half = max(0, round((1 - k / tall) * 1.6 + (.6 if k < tall * .5 else 0)) - (1 if k > tall * .75 else 0))
        cx = x + (lean if k > tall * .5 else 0)
        for dx in range(-half, half + 1):
            edge = abs(dx) == half and half > 0
            c = FLAME[3] if edge and k < tall * .4 else FLAME[2] if edge else FLAME[1] if k > tall * .45 else FLAME[0]
            im.put(cx + dx, yy, c)


# ------------------------------------------------------------------ the Star altar
STAR_C = (60, 18)


def star_facets(cx, cy, r_out, r_in):
    """A five-pointed star in ten facets: [(pixels, how lit: -1 to 1)], lit from the upper left."""
    out = []
    light = math.radians(-135)
    for k in range(5):
        ta = -math.pi / 2 + k * 2 * math.pi / 5
        tip = (cx + r_out * math.cos(ta), cy + r_out * math.sin(ta))
        for side in (-1, 1):
            ia = ta + side * math.pi / 5
            inner = (cx + r_in * math.cos(ia), cy + r_in * math.sin(ia))
            tri = poly([(cx, cy), tip, inner])
            mid = ta + side * math.pi / 10
            out.append((tri, math.cos(mid - light)))
    return out


def gold_star(im, cx, cy, r_out, r_in, white=0.0):
    """The altar's star, faceted: each facet a gold by how it faces the light (`white`: how much it flares)."""
    shape = set()
    for tri, lit in star_facets(cx, cy, r_out, r_in):
        c = STAR_L if lit > .55 else STAR if lit > -.1 else STAR_D if lit > -.75 else STAR_DD
        if white:
            c = blend(c, STAR_W, white)
        paint(im, tri, c)
        shape |= tri
    # (the ridge of each arm a shade apart, and a glint at the heart)
    im.put(round(cx) - 2, round(cy) - 2, STAR_W)
    im.put(round(cx) - 1, round(cy) - 2, STAR_W)
    im.put(round(cx) - 2, round(cy) - 1, STAR_W)
    return shape


def candle(im, x, foot, frame):
    """A candle on a little gold dish, its flame flickering by `frame`."""
    paint(im, rect(x - 4, foot - 1, x + 4, foot), GOLD_D)
    paint(im, rect(x - 4, foot - 1, x + 3, foot - 1), GOLD)
    im.put(x - 4, foot - 1, GOLD_L)
    top = foot - 12
    paint(im, rect(x - 2, top, x + 2, foot - 2), WAX)
    paint(im, rect(x - 2, top, x - 2, foot - 2), WAX_L)
    paint(im, rect(x + 2, top, x + 2, foot - 2), WAX_D)
    paint(im, {(x + 1, top + 1), (x + 1, top + 2), (x + 1, top + 3)}, WAX_L)       # a drip down its front
    im.put(x + 1, top + 4, WAX_L)
    im.put(x, top - 1, LINE)                                                    # the wick
    flame(im, x, top - 2, (5, 6, 5, 6)[frame % 4], (0, 0, 1, -1)[frame % 4] if frame % 2 else 0)


def pedestal(im, glow):
    """The altar's stone: two steps, the column's foot, its fluted shaft round a panel of runes, its head, the slab."""
    # the steps
    for (x0, y0, x1, y1) in ((18, 93, 101, 100), (28, 86, 91, 92)):
        paint(im, rect(x0, y0, x1, y1), ST)
        paint(im, rect(x0, y0, x1, y0 + 1), ST_L)
        paint(im, rect(x0, y0, x1, y0), ST_LL)
        paint(im, rect(x1 - 1, y0 + 2, x1, y1), ST_D)
        paint(im, rect(x0, y1, x1, y1), ST_DD)
        for x in range(x0 + 9, x1 - 4, 17 if y0 > 90 else 14):                 # the joints between its stones
            paint(im, rect(x, y0 + 2, x, y1 - 1), ST_D)
            im.put(x + 1, y0 + 2, ST_L)
    # the column's foot, a round moulding
    paint(im, rect(36, 80, 83, 85), ST)
    paint(im, rect(36, 80, 83, 80), ST_LL)
    paint(im, rect(36, 81, 83, 81), ST_L)
    paint(im, rect(36, 84, 83, 85), ST_D)
    paint(im, rect(82, 81, 83, 85), ST_D)
    # the shaft: flutes, lit on its left
    paint(im, rect(40, 50, 79, 79), ST)
    for x in range(40, 80):
        if x <= 41:
            c = ST_L
        elif x >= 77:
            c = ST_D
        else:
            c = None
        if c:
            paint(im, rect(x, 50, x, 79), c)
    for x in (45, 72):                                                          # the flutes either side of the panel
        paint(im, rect(x, 51, x, 78), ST_D)
        paint(im, rect(x - 1, 51, x - 1, 78), ST_L)
    for x in (48, 69):
        paint(im, rect(x, 51, x, 78), ST_D)
    # the panel of runes, sunk in the shaft
    paint(im, rect(51, 54, 68, 76), ST_DD)
    paint(im, rect(52, 55, 67, 75), PU_DD)
    paint(im, rect(51, 76, 68, 76), ST_L)                                       # its sill catches the light
    paint(im, rect(68, 55, 68, 76), ST_L)
    rune = CY_L if glow else CY
    halo = CY if glow else CY_D
    glyphs = (
        {(57, 58), (58, 58), (59, 58), (60, 58), (58, 59), (59, 60), (60, 61), (58, 61), (57, 62)},        # a hooked mark
        {(59, 64), (59, 65), (59, 66), (59, 67), (58, 65), (60, 65), (57, 66), (61, 66)},                  # a branching mark
        {(57, 70), (58, 71), (59, 72), (60, 71), (61, 70), (59, 70), (59, 69)},                           # a cup
    )
    for g in glyphs:
        for x, y in g:
            for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                if (x + dx, y + dy) not in g and 52 <= x + dx <= 67 and 55 <= y + dy <= 75:
                    im.put(x + dx, y + dy, blend(PU_DD, halo, .35))
        paint(im, g, rune)
    # the shaft's head: a band of beads under a moulding, then the slab
    paint(im, rect(36, 44, 83, 49), ST)
    paint(im, rect(36, 44, 83, 44), ST_L)
    paint(im, rect(36, 47, 83, 47), ST_D)
    for x in range(38, 82, 4):
        im.put(x, 48, ST_L)
        im.put(x + 1, 48, ST_L)
        im.put(x + 1, 49, ST_D)
    paint(im, rect(82, 45, 83, 49), ST_D)
    paint(im, rect(31, 39, 88, 43), ST)
    paint(im, rect(31, 39, 88, 39), ST_LL)
    paint(im, rect(31, 40, 88, 40), ST_L)
    paint(im, rect(31, 43, 88, 43), ST_DD)
    paint(im, rect(87, 40, 88, 43), ST_D)


def dish(im, lit):
    """The gold dish on the slab: a shallow bowl, its inside lit by the star (`lit` 0 to 1)."""
    body = poly([(40, 35), (80, 35), (76, 39), (44, 39)])
    paint(im, body, GOLD)
    paint(im, {(x, y) for x, y in body if y == 38}, GOLD_D)
    paint(im, {(x, y) for x, y in body if x <= 45}, GOLD_L)
    rim = ell(60, 35, 21, 2.6)
    paint(im, rim, GOLD_D)
    paint(im, {(x, y) for x, y in rim if y <= 34}, GOLD_L)
    inner = ell(60, 35.2, 17, 1.6)
    paint(im, inner, blend(GOLD_D, STAR_W, .3 + .5 * lit))
    paint(im, {(x, y) for x, y in inner if abs(x - 59.5) < 6}, blend(STAR_L, STAR_W, lit))


def altar(frame=1, hot=0):
    """`frame` 1..4 the star bobbing; `hot` 1..3 the moment a star is laid (0: none)."""
    im = Img(W, H)
    i = frame - 1
    bob = (0, -1, -2, -1)[i] if not hot else -2
    glow = (i % 2 == 0) or hot
    pedestal(im, glow)
    dish(im, 1 if hot else (.35, .55, .75, .55)[i])
    cx, cy = STAR_C[0], STAR_C[1] + bob
    r_out = 17 + (0, 1, 2, 2)[hot]
    shape = gold_star(im, cx, cy, r_out, 7.2 + .4 * hot, white=(0, .35, .55, .4)[hot])
    out = outline(im, LINE)
    # (the star's own outline warm, not the stone's)
    for x, y in {(x + dx, y + dy) for x, y in shape for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))} - shape:
        if out.get(x, y)[:3] == (0x1a, 0x14, 0x26):
            out.put(x, y, '#3a2a10')
    # the candles, after the outline (their flames are loose light)
    for x in (23, 96):
        c = Img(W, H)
        candle(c, x, 92, frame + (2 if x > 60 else 0))
        out.paste(outline(c, LINE))
    # light falling from the star onto the dish
    foot = cy + round(r_out * math.cos(math.pi / 5)) + 2
    for y in range(foot, 34):
        for x in range(57, 63):
            if hot or (x + y + i) % 2 == 0:
                if out.get(x, y)[3] == 0:
                    out.put(x, y, STAR_W if hot and abs(x - 59.5) < 1.5 else STAR_L)
    # sparks turning round it
    for n in range(7):
        a = math.radians(n * 360 / 7 + i * 13)
        rx, ry = 27 + (n % 2) * 4, 15 + (n % 3) * 2
        x, y = round(cx + rx * math.cos(a)), round(cy + ry * math.sin(a))
        if (n + i) % 3 == 0:
            twinkle(out, x, y, big=n % 2 == 0)
        elif (n + i) % 3 == 1:
            out.put(x, y, STAR_L)
    if hot:
        # rays out of the star between its arms, longer by the frame, and sparks flung outward
        reach = (0, 7, 13, 18)[hot]
        for k in range(5):
            a = -math.pi / 2 + math.pi / 5 + k * 2 * math.pi / 5
            for d in range(9, 9 + reach + 8):
                x, y = round(cx + d * math.cos(a)), round(cy + d * math.sin(a))
                if out.get(x, y)[3] == 0:
                    out.put(x, y, STAR_W if d < 9 + reach * .6 else STAR_L)
        for n in range(10):
            a = math.radians(n * 36 + 18 * hot)
            d = r_out + 6 + hot * 6 + (n % 3) * 3
            x, y = round(cx + d * math.cos(a)), round(cy + d * math.sin(a) * .75)
            twinkle(out, x, y, big=(n + hot) % 2 == 0, core=STAR_W, arm=STAR_L)
    # Stardust glinting on the lower step
    for n, (x, y) in enumerate(((34, 90), (47, 89), (74, 90), (85, 89), (40, 97), (79, 97))):
        if (n + i) % 3 != 2:
            out.put(x, y, PU_LL if (n + i) % 2 else STAR_L)
    return out


# ------------------------------------------------------------------ the Cauldron
POT = (60, 60, 40, 28)              # the belly: middle x, y, half width, half height
RIM_Y = 40


def stones(im):
    """A ring of stones round the fire, its front half (the back is under the pot)."""
    for n, a in enumerate(range(200, -21, -20)):
        r = math.radians(a)
        x, y = 60 + 38 * math.cos(r), 95 + 5.5 * math.sin(r)
        if y < 91:
            continue
        s = ell(x, y, 4.4, 2.8)
        shade(im, s, ST if n % 3 else ST_D, ST_L, ST_DD, hd=1, ld=1)


def logs(im):
    """Two logs crossed under the pot, their cut ends to us."""
    for (x0, y0, x1, y1) in ((36, 94, 82, 88), (40, 88, 86, 94)):
        s = stroke([(x0, y0), (x1, y1)], 2.2)
        paint(im, s, WOOD)
        paint(im, {(x, y) for x, y in s if (x, y - 1) not in s}, WOOD_L)
        paint(im, {(x, y) for x, y in s if (x, y + 1) not in s}, WOOD_D)
    for cx, cy in ((36, 94), (86, 94)):
        end = ell(cx, cy, 2.6, 2.6)
        paint(im, end, '#c8945a')
        im.put(cx, cy, WOOD_D)


def fire(im, frame, roar=False):
    """The fire under the pot, in front of its bottom: one body of flame, tongues licking up out of it by the frame,
    white-gold at its heart, orange, then red at the tips; embers in the bed."""
    x0, x1, bed = 36, 84, 91
    for x in range(x0, x1 + 1):
        t = (x - x0) / (x1 - x0)
        body = 5 + 5 * math.sin(math.pi * t)                                      # (higher in the middle)
        tongue = max(0, math.sin(x * .55 + frame * 1.9)) ** 3 * (9 if not roar else 15)
        tongue += max(0, math.sin(x * .23 - frame * 1.3)) ** 4 * (4 if not roar else 8)
        h = round((body + tongue) * (1.35 if roar else 1))
        for k in range(h):
            f = k / max(1, h)
            mid = abs(t - .5) < .3
            c = (FLAME[0] if mid and f < .3 else FLAME[1]) if f < .45 else FLAME[2] if f < .75 else FLAME[3]
            im.put(x, bed - k, c)
        if h > 3 and (x + frame) % 7 == 0:                                        # a spark lifted off a tongue
            im.put(x, bed - h - 2 - (frame % 2), FLAME[1])
    for x in range(x0 + 2, x1 - 1, 3):                                            # embers in the bed
        if (x + frame) % 2 == 0:
            im.put(x, bed + 1, '#ff8a3a')


def belly(im, heat):
    cx, cy, rx, ry = POT
    body = ell(cx, cy, rx, ry) - rect(0, 0, W, RIM_Y - 1)
    shade(im, body, IRON, IRON_L, IRON_D, hd=3, ld=3)
    # the fire's light on its bottom, stronger nearer the flames
    for x, y in body:
        d = math.hypot((x - cx) / rx, (y - (cy + ry)) / 12)
        if d < 1.4 and y > cy + 6:
            k = max(0, 1 - d / 1.4) * (.55 + .25 * heat)
            im.put(x, y, blend(im.get(x, y), '#c0582a', k))
    # a hoop of iron round it, riveted
    hoop = {(x, y) for x, y in body if abs((y - 52) - .0035 * (x - cx) ** 2) < 1.2}
    paint(im, hoop, IRON_D)
    paint(im, {(x, y - 1) for x, y in hoop if (x, y - 1) not in hoop and (x, y - 1) in body}, IRON_L)
    for x in range(cx - 32, cx + 33, 8):
        y = round(52 + .0035 * (x - cx) ** 2)
        if (x, y) in body:
            im.put(x, y, IRON_S)
    # a shine on its upper left
    for t in range(200, 236, 2):
        a = math.radians(t)
        im.put(round(cx + (rx - 7) * math.cos(a)), round(cy + (ry - 6) * math.sin(a)), IRON_S)
    im.put(round(cx + (rx - 9) * math.cos(math.radians(214))), round(cy + (ry - 8) * math.sin(math.radians(214))), '#c8c4dc')
    return body


def legs(im):
    for (x0, x1, top) in ((28, 33, 80), (86, 91, 80), (57, 62, 86)):
        paint(im, rect(x0, top, x1, 93), IRON_D)
        paint(im, rect(x0, top, x0, 93), IRON)
        paint(im, rect(x0 - 1, 92, x1 + 1, 93), IRON_D)
        im.put(x0 - 1, 92, IRON)


def ears(im):
    for cx in (17, 103):
        ring = ell(cx, 49, 5.5, 5) - ell(cx, 49, 3.2, 2.8)
        paint(im, ring, IRON_D)
        paint(im, {(x, y) for x, y in ring if y < 48 and x < cx + 2}, IRON_L)
        lug = rect(min(cx, 120 - cx) + 4 if cx < 60 else cx - 7, 46, (cx + 7) if cx < 60 else cx - 4, 48)
        paint(im, lug, IRON)


def rim_and_brew(im, frame, boil=0):
    """The rim, a thick lip seen from a little above; the brew in it; its bubbles by the frame."""
    outer = ell(60, RIM_Y, 42, 8.5)
    inner = ell(60, RIM_Y + .6, 35, 5.6)
    ring = outer - inner
    paint(im, ring, IRON)
    paint(im, {(x, y) for x, y in ring if y < RIM_Y}, IRON_D)                    # the far side, inside: in shade
    paint(im, {(x, y) for x, y in ring if (x, y - 1) not in outer}, IRON_L)     # its top edge catches the light
    paint(im, {(x, y) for x, y in ring if (x, y + 1) not in outer}, IRON_D)
    paint(im, {(x, y) for x, y in ring if y >= RIM_Y + 2 and (x, y - 1) in inner}, IRON_S)   # the near lip's top
    paint(im, inner, BREW)
    top = min(y for _, y in inner)
    paint(im, {(x, y) for x, y in inner if y <= top + 1}, BREW_D)               # under the far rim
    # swirls on the brew
    for n, (x, y, w) in enumerate(((40, 41, 6), (63, 43, 8), (75, 40, 5), (50, 44, 4))):
        sh = (frame + n) % 4 - 1
        for k in range(w):
            if (x + k + sh, y) in inner:
                im.put(x + k + sh, y, BREW_L if k not in (0, w - 1) else blend(BREW, BREW_L, .5))
    # bubbles: each grows, then pops, its own time
    for n, (x, y) in enumerate(((36, 42), (52, 40), (66, 42), (80, 41), (58, 44))):
        ph = (frame + n * 3) % 4
        if ph == 0:
            im.put(x, y, BREW_L)
        elif ph == 1:
            paint(im, ell(x, y, 1.6, 1.3), BREW_L)
            im.put(x - 1, y - 1, '#ffffff')
        elif ph == 2:
            b = ell(x, y - .5, 2.4, 1.9)
            paint(im, b, BREW_L)
            paint(im, {(xx, yy) for xx, yy in b if yy == max(v for _, v in b)}, BREW_D)
            im.put(x - 1, y - 2, '#ffffff')
        else:
            for dx, dy in ((-2, 0), (2, 0), (0, -1), (-1, -1), (1, -1)):
                im.put(x + dx, y + dy, BREW_L)
    return outer, inner


def ladle(im):
    """A wooden ladle standing in the brew, its handle over the far rim to the right."""
    s = stroke([(76, 40), (97, 13)], 1.2)
    paint(im, s, WOOD)
    paint(im, {(x, y) for x, y in s if (x - 1, y) not in s}, WOOD_L)
    paint(im, {(x, y) for x, y in s if (x + 1, y) not in s}, WOOD_D)
    paint(im, ell(97.5, 12, 1.8, 1.8), WOOD_D)


def cauldron(frame=1, hot=0):
    """`frame` 1..4 the brew bubbling; `hot` 1..3 the brew boiling up as creatures go in (0: none)."""
    im = Img(W, H)
    i = frame - 1
    logs(im)
    legs(im)
    belly(im, 1 if hot else .5)
    ears(im)
    rim_and_brew(im, frame if not hot else hot + 4)
    ladle(im)
    if hot:
        # a dome of brew heaving up over the rim, bubbling
        dome = ell(60, RIM_Y - 1 - hot, 28 + hot, 4 + hot * 2) - rect(0, RIM_Y + 1, W, H)
        paint(im, dome, BREW)
        paint(im, {(x, y) for x, y in dome if (x - 1, y - 1) not in dome}, BREW_L)
        for n, (x, y) in enumerate(((46, RIM_Y - 3), (60, RIM_Y - 5), (72, RIM_Y - 3), (54, RIM_Y - 1))):
            b = ell(x, y - hot, 2.2 + (n + hot) % 2, 1.8 + (n + hot) % 2)
            paint(im, b & dome, BREW_L)
    fire(im, frame, roar=bool(hot))
    stones(im)
    out = outline(im, LINE)
    # steam and sparkles rising off it (loose, after the outline)
    rise = ((44, 30), (56, 24), (68, 28), (50, 16), (74, 18), (62, 10))
    for n, (x, y) in enumerate(rise):
        yy = y - ((i + n) % 4) * 3
        c = (BREW_L, '#ffffff', MG_L, PU_LL)[(n + i) % 4]
        if (n + i) % 3 == 0:
            twinkle(out, x, yy, core=c, arm=BREW)
        else:
            out.put(x, yy, c)
    for n, (x, y) in enumerate(((52, 34), (66, 33))):                              # wisps of steam
        for k in range(5):
            out.put(x + round(1.5 * math.sin((k + i + n) * 1.2)), y - k - (i % 2), '#d8c8f0' if k % 2 else '#eee4fa')
    if hot:
        # a puff of Stardust: stars flung up out of the brew, higher by the frame
        for n in range(9):
            x = 60 + round((n - 4) * (4 + hot * 2.2))
            y = RIM_Y - 10 - hot * 7 - (n % 3) * 5 + abs(n - 4) * 2
            twinkle(out, x, y, big=(n + hot) % 2 == 0, core='#ffffff', arm=(MG_L, STAR_L, PU_LL)[n % 3])
    return out


# ------------------------------------------------------------------ the Blessing font
WATER_Y = 41


def font_base(im):
    for (x0, y0, x1, y1) in ((30, 94, 89, 100), (38, 88, 81, 93)):
        paint(im, rect(x0, y0, x1, y1), ST)
        paint(im, rect(x0, y0, x1, y0), ST_LL)
        paint(im, rect(x0, y0 + 1, x1, y0 + 1), ST_L)
        paint(im, rect(x1 - 1, y0 + 2, x1, y1), ST_D)
        paint(im, rect(x0, y1, x1, y1), ST_DD)
    for x in (47, 72):
        paint(im, rect(x, 96, x, 99), ST_D)


def font_stem(im):
    """A turned stem: a collar under the bowl, a waist, a ring carved round it, a flared foot."""
    widths = {}
    for y in range(60, 88):
        if y < 64:
            hw = 13
        elif y < 70:
            hw = 9
        elif y < 73:
            hw = 11
        elif y < 82:
            hw = 8
        else:
            hw = 8 + (y - 81)
        widths[y] = hw
    stem = {(x, y) for y, hw in widths.items() for x in range(60 - hw, 60 + hw)}
    paint(im, stem, ST)
    for y, hw in widths.items():
        paint(im, rect(60 - hw, y, 60 - hw + 1, y), ST_L)
        paint(im, rect(60 + hw - 3, y, 60 + hw - 1, y), ST_D)
    for y in (63, 69, 73):
        paint(im, {(x, yy) for x, yy in stem if yy == y}, ST_D)
    for y in (64, 70):
        paint(im, {(x, yy) for x, yy in stem if yy == y}, ST_L)
    # a rune on the collar, glowing faintly
    paint(im, {(59, 66), (60, 66), (59, 67), (60, 68), (61, 67)}, CY_D)


def font_bowl(im):
    """The basin: the lower half of a wide oval, shaded, a band of carved leaves round it."""
    bowl = ell(60, WATER_Y + 1, 52, 21) - rect(0, 0, W, WATER_Y)
    shade(im, bowl, ST, ST_L, ST_D, hd=2, ld=3)
    paint(im, {(x, y) for x, y in bowl if (x, y + 1) not in bowl}, ST_DD)
    # the band of leaves: almonds along the curve, lit on their upper left
    for n, x in enumerate(range(16, 106, 9)):
        y = round(WATER_Y + 13 - 6 * ((x - 60) / 52) ** 2)
        leaf = {(x, y), (x + 1, y - 1), (x + 2, y - 1), (x + 3, y - 1), (x + 4, y), (x + 1, y), (x + 2, y), (x + 3, y),
                (x + 1, y + 1), (x + 2, y + 1), (x + 3, y + 1)}
        leaf &= bowl
        paint(im, leaf, ST_L if x < 60 else ST)
        paint(im, {(xx, yy) for xx, yy in leaf if yy == y + 1}, ST_D)
        im.put(x + 2, y, ST_D if x >= 60 else ST)                              # its vein
        if (x + 5, y + 1) in bowl:
            im.put(x + 5, y + 1, ST_D)                                          # the stalk to the next
    # a groove under the lip, and one under the leaves
    for yoff in (4, 19):
        for x in range(10, 111):
            y = round(WATER_Y + yoff - (yoff * .55) * ((x - 60) / 52) ** 2)
            if (x, y) in bowl:
                im.put(x, y, ST_D)
                if (x, y - 1) in bowl:
                    im.put(x, y - 1, ST_L)
    return bowl


def font_lip(im, frame, surge=0):
    outer = ell(60, WATER_Y, 54, 8)
    water = ell(60, WATER_Y + .5, 46.5, 5.4)
    ring = outer - water
    paint(im, ring, ST_L)
    paint(im, {(x, y) for x, y in ring if (x, y - 1) not in outer}, ST_LL)
    paint(im, {(x, y) for x, y in ring if y > WATER_Y + 2}, ST)
    paint(im, {(x, y) for x, y in ring if (x, y + 1) not in outer}, ST_D)
    paint(im, {(x, y) for x, y in ring if y < WATER_Y - 1 and (x, y + 1) in water}, ST_D)   # the far lip's inner side
    paint(im, water, CY)
    top = min(y for _, y in water)
    paint(im, {(x, y) for x, y in water if y <= top + 1}, CY_D)
    # rings spreading from the middle
    for k, r in enumerate(((frame % 4) * 6 + 8, (frame % 4) * 6 + 20)):
        if r + surge * 6 > 44:
            continue
        arc = ell(60, WATER_Y + .6, r + surge * 6, (r + surge * 6) * .12) - ell(60, WATER_Y + .6, r - 1 + surge * 6, (r - 1 + surge * 6) * .12)
        paint(im, {(x, y) for x, y in arc if (x, y) in water and y > top + 1}, CY_L)
    # the shimmer: a slanted band of light passing over
    sx = 22 + (frame - 1) * 18
    for x, y in water:
        d = (x - sx) + (y - WATER_Y) * 2
        if 0 <= d <= 3 and y > top + 1:
            im.put(x, y, CY_L if d else '#ffffff')
    return outer, water


def font(frame=1, hot=0):
    """`frame` 1..4 the water shimmering; `hot` 1..3 a blessing dipped: the water leaping up in light (0: none)."""
    im = Img(W, H)
    i = frame - 1
    font_base(im)
    font_stem(im)
    font_bowl(im)
    font_lip(im, frame if not hot else hot + 1, surge=hot)
    out = outline(im, LINE)
    # motes of light lifting off the water (loose)
    for n, (x, y) in enumerate(((24, 34), (40, 28), (58, 31), (76, 27), (92, 33), (50, 22), (70, 20))):
        yy = y - ((i + n * 2) % 4) * 3
        c = (CY_L, '#ffffff', CY, CY_L)[(i + n) % 4]
        if (n + i) % 3 == 0:
            twinkle(out, x, yy, core='#ffffff', arm=CY)
        else:
            out.put(x, yy, c)
    if hot:
        # the spout: a column of water and light leaping up from the middle, drops falling round it
        tall = (0, 14, 26, 22)[hot]
        for k in range(tall):
            y = WATER_Y - 2 - k
            hw = 3 if k < tall - 4 else 2 if k < tall - 1 else 1
            for dx in range(-hw, hw + 1):
                out.put(60 + dx, y, '#ffffff' if abs(dx) < 1 or k > tall - 3 else CY_L if abs(dx) < hw else CY)
        for n in range(8):
            a = math.radians(n * 45 + hot * 10)
            d = 6 + hot * 6
            x, y = round(60 + d * math.cos(a) * 1.6), round(WATER_Y - tall * .6 + d * math.sin(a) * .9)
            out.put(x, y, CY_L)
            out.put(x, y + 1, CY)
        for n in range(6):
            twinkle(out, 60 + (n - 3) * (6 + hot * 3) + 3, WATER_Y - 6 - hot * 5 - (n % 2) * 6, big=hot == 2, core='#ffffff', arm=CY_L)
    return out


# ------------------------------------------------------------------ the panel's wall and plate
def wall():
    """The panels' wall, a 24 x 18 tile: the tower's stone inside (magicroom.py land()): blocks 12 x 6 in courses,
    every other course moved on by 6, a lit top row, a few darker; dark joints."""
    im = Img(24, 18)
    for y in range(18):
        row = y // 6
        for x in range(24):
            xx = (x + (row % 2) * 6) % 24
            b = xx // 12
            c = ST_D if (b + row) % 3 else blend(ST_D, ST_DD, .5)
            if y % 6 == 5 or xx % 12 == 0:
                c = '#3a3450'
            elif y % 6 == 0:
                c = blend(ST_D, ST, .6)
            elif _hash(x, y, row) > 990:
                c = blend(c, '#141020', .35)
            im.put(x, y, c)
    return im


def plate():
    """The panels' plate, 18 x 18, cut in nine (6 a side) for a CSS border-image: deep purple, a dark outline with its
    corners notched, lit top and left, shaded foot and right, a thin gold line, a gold star in each corner."""
    im = Img(18, 18)
    for y in range(18):
        for x in range(18):
            if x in (0, 17) and y in (0, 17):
                continue
            if x in (0, 17) or y in (0, 17):
                c = LINE
            elif y == 1 or x == 1:
                c = PU_L
            elif y == 16 or x == 16:
                c = PU_DD
            elif y == 15:
                c = blend(PU_D, PU_DD, .5)
            elif x in (2, 15) or y in (2, 14):
                c = GOLD_D
            else:
                c = PU_D
            im.put(x, y, c)
    for rx, ry in ((4, 4), (13, 4), (4, 12), (13, 12)):
        im.put(rx, ry, STAR_W)
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            im.put(rx + dx, ry + dy, GOLD)
    return im


# ------------------------------------------------------------------ the sheet
def pictures():
    """By file name in assets/magicroom/work/."""
    out = {}
    for name, draw in (('altar', altar), ('cauldron', cauldron), ('font', font)):
        out.update({f'{name}-{f}.png': draw(f) for f in (1, 2, 3, 4)})
        out.update({f'{name}-hot-{k}.png': draw(1 + k % 4, k) for k in (1, 2, 3)})
    out['wall.png'] = wall()
    out['plate.png'] = plate()
    return out


def build(sheet_path=None):
    made = pictures()
    root = os.path.normpath(os.path.join(HERE, '..', '..', 'assets', 'magicroom', 'work'))
    os.makedirs(root, exist_ok=True)
    for name, img in made.items():
        img.save(os.path.join(root, name))
    if sheet_path:
        sheet(list(made.values()), 7, pad=6, labels=[n[:-4] for n in made]).save(sheet_path, 3)
    print(f'magicwork: {len(made)} pictures')
    return made


if __name__ == '__main__':
    build(sys.argv[1] if len(sys.argv) > 1 else None)
