"""The deep floors' relics (js/data/tuning/relics.js; js/game/relics.js), drawn as cards like the Swift Boots (relics.py):
shaded from the upper left and outlined, on the mine's floor where the chest they lay in stood, a glow round them in
their rarity's colour (Epic violet, Heroic red).

    prospectors_pan  (floor 3, Epic) a prospector's gold pan: a shallow tin pan, wet gravel in it, gold flecks gathered
                     at its side, a drop of water spilling over its rim
    miners_helmet    (floor 3, Epic) a brass miner's helmet, its lamp lit, the beam reaching across the rock and the ore
                     in it glinting through
    titan_gloves     (floor 4, Epic) a pair of iron-plated gauntlets, the near one a fist, the rock cracked under it
    diamond_tip      (floor 4, Epic) a whole pickaxe standing, the last half of its right point diamond: the iron's curve
                     and taper carry on into it, a clean seam across the arm, no gold (the owner's pick, 2026-12-26:
                     "remove the yellow draw the full pick and make it feel like a natural pick end")
    deep_map         (floor 5, Heroic) an old map unrolled on the floor: the floors one under the other, the way down
                     dotted to a red cross, a stone on a corner
    guild_seal       (floor 5, Heroic) the miners' guild's seal: a brass stamp and its mark in red wax, crossed pickaxes,
                     two ribbons, on a paper's corner
    void_lens        (floor 6, Heroic) a brass-rimmed lens of black glass, a chest glowing gold in it, the dark curling
                     off it
    geode_charm      (floor 6, Heroic) a half geode in a silver frame on a leather cord, hung on a nail in the rock

    python3 tools/art/deeprelics.py [sheet.png]     a zoomed sheet (the cards themselves: python3 tools/art/build.py)
"""
import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)

from gear import OUT, layer                                            # noqa: E402
from mine_gear import FLOOR, cave, darken                              # noqa: E402
from minedeepkit import BRASS, PLAT, ROPE, disc, light, put, shade     # noqa: E402
from pickaxes import Axis, _head_shape, _shade_head                    # noqa: E402  (the Diamond Tip's pick: the tool shed's)
from px import Img, blend, col, hx, sheet, sparkle                     # noqa: E402
from sprite import E                                                   # noqa: E402
from world import WOOD, WOOD_D, WOOD_DD, WOOD_L                        # noqa: E402

EPIC = '#b67cf0'                                                       # the Epic violet (relics.py's GLOW)
HEROIC = '#ff6a5a'                                                     # the Heroic red (its card's bar, deeper)
TIN = ('#f4f6fa', '#c8ccd8', '#9a9eb0', '#6a6e80', '#3e4050')
GOLD = ('#fff6c8', '#ffe066', '#ffc22a', '#d98c10', '#8a5408')
IRON = ('#c8d0e0', '#8a92a8', '#5a6078', '#383c50', '#1e2030')
DIAMOND = ('#ffffff', '#e8faff', '#b0e8ff', '#70c0f0', '#3a80c0')
PAPER = ('#fbf0d4', '#efdcae', '#d8bc84', '#a8884e', '#6e5428')
WAX = ('#ff8a7a', '#e0303a', '#a8141e', '#6a0a12')
VOID = ('#d8b0ff', '#8a4ae0', '#4a1a8a', '#1e0a3a', '#0a0414')
AMETH = ('#f4e0ff', '#d0a0ff', '#a060e0', '#6a30b0', '#3a1870')
LEATHER = ('#c4743e', '#9a4e26', '#6e3218', '#46200e')


def _hash(x, y, s=0):
    return ((x * 73856093) ^ (y * 19349663) ^ (s * 83492791)) & 1023


def backdrop(seed, glow, gx=24, gy=19, k=.42, floor=29):
    """The mine's floor where the chest stood, the rarity's glow round the middle (dithered at its edge)."""
    s = cave(seed, floor)
    darken(s, .12)
    gr = 25
    for y in range(36):
        for x in range(48):
            d = math.hypot((x + .5 - gx) * .85, y + .5 - gy) / gr
            if d < 1:
                kk = k * (1 - d) ** 1.4
                if (x + y) % 2 and d > .66:
                    kk *= .5
                s.p[y][x] = col(blend(s.p[y][x], glow, kk))
    return s


def shadow(s, cx, cy, rx, ry=1.7, k=.5):
    for y in range(36):
        for x in range(48):
            if ((x + .5 - cx) / rx) ** 2 + ((y + .5 - cy) / ry) ** 2 <= 1:
                s.put(x, y, blend(s.p[y][x], '#08060c', k))


def glints(s, pts, core='#ffffff', arm='#d8b0ff'):
    for x, y in pts[:3]:
        sparkle(s, x, y, hx(core), hx(arm))
    for x, y in pts[3:]:
        s.put(x, y, blend(s.p[y][x], arm, .8))


# ------------------------------------------------------------------ floor 3
def prospectors_pan():
    s = backdrop(3301, EPIC)
    shadow(s, 24, 31, 17, 2.2)
    pn = layer()
    cx, cy, rx, ry = 24, 23, 17, 7.6
    # the pan, seen from a little above: its rim (tin, lit at the upper left), its sloping side, the flat bottom in it
    def rim(dx, dy):
        r = dx * dx + dy * dy
        if r > .78:
            return TIN[0] if dy < -.5 and dx < .2 else TIN[1] if dy < 0 else TIN[2] if dy < .55 else TIN[3]
        if r > .55:
            return TIN[3] if dy < 0 else TIN[2]                         # the far side inside, in shade; the near one lit
        return None
    disc(pn, cx, cy, rx, ry, rim)
    # in it: wet gravel and sand, water over it shining, the gold gathered at the near side (the heaviest sinks)
    def inside(dx, dy):
        if dx * dx + dy * dy > .55:
            return None
        h = _hash(int((dx + 1) * 40), int((dy + 1) * 40), 7)
        c = '#5a5048' if h < 300 else '#6e6458' if h < 700 else '#857a6a'
        if dy < -.25 and (h % 5 == 0):
            c = '#9ab0c8'                                               # the water's shine
        return c
    disc(pn, cx, cy, rx, ry, inside)
    # the rim's edge, a darker line under its lip at the front
    for x in range(int(cx - rx) + 2, int(cx + rx) - 1):
        dx = (x + .5 - cx) / rx
        y = round(cy + ry * math.sqrt(max(0, 1 - dx * dx)))
        put(pn, x, y - 1, TIN[3])
    pn.outline(OUT)
    pn.onto(s)
    # the gold: flecks and two nuggets, bright, at the near side of the bottom
    for x, y, c in ((19, 25, GOLD[1]), (21, 26, GOLD[2]), (24, 26, GOLD[1]), (26, 25, GOLD[2]), (28, 26, GOLD[1]), (22, 24, GOLD[2]),
                    (30, 24, GOLD[2]), (17, 24, GOLD[2]), (25, 24, GOLD[0]), (27, 27, GOLD[3])):
        s.put(x, y, c)
    for (nx, ny) in ((23, 25), (29, 25)):                               # two nuggets
        s.put(nx, ny, GOLD[0])
        s.put(nx + 1, ny, GOLD[2])
        s.put(nx, ny + 1, GOLD[2])
        s.put(nx + 1, ny + 1, GOLD[3])
    for x, y in ((14, 21), (15, 20), (33, 20), (32, 19)):              # the water's shine
        s.put(x, y, '#c8e0f4')
    # a drop spilling over the rim at the right, a little splash on the floor
    for x, y, c in ((41, 24, '#c8e0f4'), (42, 26, '#9ab0c8'), (42, 27, '#c8e0f4'), (41, 30, '#9ab0c8'), (43, 30, '#9ab0c8'), (42, 29, '#e8f4ff')):
        s.put(x, y, c)
    glints(s, [(25, 22), (38, 8), (8, 11), (30, 23), (19, 23), (44, 16), (5, 25), (33, 4)], '#fff6c8', '#ffd24a')
    return s


def miners_helmet():
    s = backdrop(3307, EPIC, gx=18, gy=20)
    # the lamp's beam across the rock to the right, the ore in it glinting (it shows through)
    for y in range(36):
        for x in range(24, 48):
            t = (x - 24) / 24
            half = 2 + t * 11
            if abs(y + .5 - (14 - t * 2)) <= half:
                k = .34 * (1 - t * .6)
                if (x + y) % 2 and abs(y + .5 - (14 - t * 2)) > half * .7:
                    k *= .5
                s.p[y][x] = col(blend(s.p[y][x], '#fff2c0', k))
    for x, y, c in ((36, 9, '#7ae8ff'), (37, 9, '#3ab0e0'), (36, 10, '#3ab0e0'), (42, 16, '#8ae89a'), (43, 16, '#3aa04a'), (42, 17, '#3aa04a'),
                    (40, 5, '#ff8a7a'), (41, 5, '#c83a3a'), (45, 11, '#ffd24a'), (33, 15, '#7ae8ff')):
        s.put(x, y, c)
    shadow(s, 18, 31, 13, 1.8)
    hm = layer()
    # the helmet: a dome, brass, lit at its upper left; a ridge over its top; its brim all round
    disc(hm, 18, 21, 11, 10, lambda dx, dy: shade(dx, dy, BRASS[:5], (-.5, -.55)) if dy < .55 else None)
    for x in range(5, 32):                                             # the brim, lit along its top
        for y in (26, 27, 28):
            dx = (x + .5 - 18) / 13.5
            if abs(dx) <= 1:
                put(hm, x, y, BRASS[1] if y == 26 else BRASS[3] if y == 28 else BRASS[2])
    for y in range(12, 26):                                            # the ridge, front to back
        put(hm, 18, y, BRASS[3] if y > 14 else BRASS[2])
        put(hm, 17, y, BRASS[1])
    # the lamp on its front: a steel ring, a glass lit white-gold
    disc(hm, 25, 18, 4, 4, lambda dx, dy: PLAT[2] if dx * dx + dy * dy > .55 else '#fff6c8' if dx + dy < -.2 else '#ffe066')
    for y in range(20, 24):                                            # its bracket down the helmet
        put(hm, 23, y, PLAT[3])
    hm.outline(OUT)
    hm.onto(s)
    s.put(24, 17, '#ffffff')
    s.put(25, 17, '#ffffff')
    for x, y in ((11, 15), (10, 17), (12, 14)):
        s.put(x, y, BRASS[0])
    glints(s, [(9, 6), (30, 3), (4, 22), (14, 4), (46, 26)], '#ffffff', '#d8b0ff')
    return s


# ------------------------------------------------------------------ floor 4
def gauntlet(ox, oy, iron, leather, band, flip=False):
    """An iron gauntlet standing up, its palm to us: four plated fingers (a joint every third pixel), the thumb out to the
    side, the palm, a leather cuff flaring under a brass band. Outlined; `flip`: its thumb on the right."""
    g = layer()
    w = 23
    def at(x, y, c):
        put(g, ox + (w - 1 - x if flip else x), oy + y, c)
    for x0, top in ((5, 3), (9, 1), (13, 2), (17, 5)):                  # the fingers, a gap between (the outline fills it)
        for y in range(top, 12):
            for x in range(x0, x0 + 3):
                k = x - x0
                c = iron[0] if k == 0 else iron[2] if k == 2 else iron[1]
                if (y - top) % 3 == 2:
                    c = iron[3] if k else iron[2]                       # a joint between its plates
                if y == top and k != 1:
                    continue                                            # (its tip rounded)
                at(x, y, c)
    for y in range(11, 18):                                             # the palm, a plate over its back
        for x in range(5, 20):
            c = iron[0] if x == 5 else iron[2] if x >= 18 else iron[1]
            if y == 11:
                c = iron[2]
            at(x, y, c)
    for i in range(7):                                                  # the thumb, out to the side and up
        for k in range(3):
            at(4 - i // 2 + k - 1, 16 - i, iron[0] if k == 0 else iron[1] if k == 1 else iron[2])
    at(1, 10, iron[0])
    for x in range(6, 19, 4):                                           # rivets on the back plate
        at(x, 14, iron[0])
    for y in range(18, 25):                                             # the cuff, flaring, under its brass band
        fl = (y - 18) // 2
        for x in range(5 - fl, 20 + fl):
            c = leather[0] if x < 9 else leather[1] if x < 16 else leather[2]
            if y == 18:
                c = band[0] if x < 14 else band[1]
            at(x, y, c)
    g.outline(OUT)
    return g


def titan_gloves():
    s = backdrop(4401, EPIC)
    shadow(s, 24, 32, 17, 1.9)
    # dust round their feet, the rock cracked under them
    for x, y in ((30, 31), (31, 32), (32, 32), (33, 33), (29, 32), (12, 33), (13, 32)):
        s.put(x, y, '#16121e')
    far = gauntlet(19, 3, (IRON[1], IRON[2], IRON[3], IRON[4]), (LEATHER[1], LEATHER[2], LEATHER[3]), (BRASS[2], BRASS[3]), flip=True)
    far.onto(s)
    near = gauntlet(3, 6, (IRON[0], IRON[1], IRON[2], IRON[3]), (LEATHER[0], LEATHER[1], LEATHER[2]), (BRASS[1], BRASS[2]))
    near.onto(s)
    for x, y in ((9, 8), (13, 6), (9, 9)):
        s.put(x, y, '#ffffff')                                          # a shine on its plates
    glints(s, [(44, 8), (4, 4), (45, 21), (36, 2), (2, 18)], '#ffffff', '#d8b0ff')
    return s


GRIP = ('#6a5248', '#46342c', '#2a1e1a')                               # dark leather (the iron pickaxe's grip)


def diamond_pick(base, top, span, droop, thick, seam, grip=(3.4, 11.4)):
    """The whole pick on a layer, outlined, as pickaxes.pick_big draws one: the handle from its rounded butt (`base`) up
    through the head's eye (`top`), its end showing over the head; the head across it, its arms drooping `droop`
    towards the butt `span` out each side, `thick` half thick at its middle and thinning to points; the head swelling
    round the eye, an iron ring round the handle under it, a leather grip near the butt. From `seam` (0 the eye .. 1 the
    point) on, the right arm is diamond. Returns (layer, axis, the point's (x, y))."""
    D0, D1, D2, D3, D4 = DIAMOND                                       # white .. the dark blue of its edges
    ax = Axis(base, top)
    sp = layer()
    sp.blob([ax.quad(1.2, ax.L + thick + 2.2, 1.3, 1.15)], WOOD, WOOD_L, WOOD_D)
    sp.blob([E(*ax.pt(1.5), 1.9, 1.9)], WOOD, WOOD_L, WOOD_D)          # the butt, rounded
    polys, mid, half = _head_shape(ax, span, droop, thick)
    head = sp.mask(polys)
    _shade_head(sp, head, ax, mid, half, span, IRON)
    sp.blob([ax.quad(ax.L - thick - .4, ax.L + thick + .3, 1.9, 1.9)], IRON[2], IRON[1], IRON[3])   # round the eye
    sp.blob([ax.quad(ax.L - thick - 2.9, ax.L - thick - 1.2, 1.55, 1.55)], IRON[2], IRON[1], IRON[3])  # the ring
    # the diamond end: past a seam straight across the arm, cut in long facets that follow its curve and its taper
    ws = seam * span
    slope = -2 * droop * ws / span ** 2                                # the arm's middle line's slope at the seam
    for x, y in head:
        t, w = ax.at(x, y)
        if (t - mid(ws)) * slope + (w - ws) <= 0:
            continue
        r = (t - mid(w)) / max(.5, half(w))                            # -1 its underside .. 1 its top edge
        k = (w - ws) / (span - ws)                                     # 0 at the seam .. 1 at the point
        step = .22 if int(k * 3) % 2 else 0.0                          # the facets' edges stepping along it
        c = D0 if r > .5 else D1 if r > -.05 + step else D2 if r > -.45 + step else D4 if r < -.62 else D3
        sp.img.p[y][x] = col(c)
    sp.outline(OUT)
    gl, gm, gd = GRIP
    for x, y in sp.mask([ax.quad(grip[0], grip[1], 1.7, 1.7)]):        # the grip, wound in bands
        if not sp.img.p[y][x][3] or sp.img.p[y][x] == col(OUT):
            continue
        t, w = ax.at(x, y)
        c = gl if w < -.45 else gd if w > .55 else gm
        if int((t - grip[0]) / 1.6) % 2 and c == gm:
            c = gl
        sp.img.p[y][x] = col(c)
    ex, ey = ax.pt(ax.L)
    sp.img.put(int(ex), int(ey), col(IRON[0]))                         # the wedge's head in the eye
    x, y = ax.pt(ax.L, 1.0)
    sp.img.put(int(x), int(y), col(IRON[4]))
    return sp, ax, ax.pt(mid(span), span)


def point_star(s, x, y):
    """The sparkle at the diamond's point: a white core, its arms two long, fading."""
    s.put(x, y, '#ffffff')
    for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        s.put(x + dx, y + dy, DIAMOND[1])
        if 0 <= x + 2 * dx < 48 and 0 <= y + 2 * dy < 36:
            s.put(x + 2 * dx, y + 2 * dy, blend(s.p[y + 2 * dy][x + 2 * dx], DIAMOND[2], .6))


def diamond_tip():
    s = backdrop(4409, EPIC, gx=33, gy=15)
    shadow(s, 23.5, 33.6, 7, 1.3, .55)
    sp, ax, (px_, py_) = diamond_pick((23.5, 33.6), (23.5, 11.0), 20.0, 6.4, 3.1, .5)
    sp.onto(s)
    point_star(s, int(px_), int(py_))                                  # at its point
    glints(s, [(44, 6), (5, 22), (36, 25), (14, 27), (30, 3), (8, 5)], '#ffffff', '#b0e8ff')
    return s


def deep_map():
    s = backdrop(5501, HEROIC, k=.38)
    shadow(s, 24, 31, 19, 1.8)
    mp = layer()
    # the paper, its ends rolled: flat in the middle, a roll at the left and the right
    for y in range(6, 30):
        for x in range(8, 40):
            h = _hash(x, y, 9)
            c = PAPER[1] if h > 160 else PAPER[2]
            if y in (6, 29):
                c = PAPER[3]
            put(mp, x, y, c)
    for xr in (5, 39):
        for y in range(5, 31):
            for k, c in enumerate((PAPER[0], PAPER[1], PAPER[2], PAPER[3])):
                put(mp, xr + k, y, c)
    mp.outline(OUT)
    mp.onto(s)
    # on it: the floors one under the other (lines across), the way down dotted from the top to a red cross
    ink, faint = '#4a2a14', '#a8884e'
    for y in (12, 19):                                                 # the floors, one under the other: their rock line
        for x in range(11, 37):
            s.put(x, y, faint)
            if x % 6 == 0:
                s.put(x, y + 1, faint)
    for x0, y0 in ((33, 12), (14, 19)):                                # each floor's way down, a little shaft in the line
        for dy in range(-1, 2):
            s.put(x0, y0 + dy, ink)
            s.put(x0 + 1, y0 + dy, ink)
    path = [(12, 9), (13, 9), (15, 9), (16, 10), (18, 10), (19, 10), (21, 10), (22, 10), (24, 10), (25, 11), (27, 11), (28, 11), (30, 11), (31, 11),
            (33, 10), (34, 14), (33, 15), (31, 15), (30, 16), (28, 16), (27, 16), (25, 16), (24, 17), (22, 17), (21, 17), (19, 17), (18, 17), (16, 17),
            (15, 22), (16, 23), (18, 23), (19, 24), (21, 24)]
    for k, (x, y) in enumerate(path):
        if k % 3 != 2:
            s.put(x, y, ink)
    for x, y in ((23, 23), (25, 25), (24, 24), (23, 25), (25, 23), (22, 22), (26, 26), (22, 26), (26, 22)):    # the cross where the way down is
        s.put(x, y, '#c8202a')
    # a stone keeping its corner down
    st = layer()
    disc(st, 36, 27, 3.4, 2.6, lambda dx, dy: shade(dx, dy, ('#aaa4b2', '#8d8796', '#6a6474', '#4a4458')))
    st.outline(OUT)
    st.onto(s)
    glints(s, [(44, 7), (3, 9), (46, 22), (21, 3), (2, 25)], '#ffffff', '#ffb0a0')
    return s


def guild_seal():
    s = backdrop(5507, HEROIC, k=.36)
    # a paper's corner under it
    pp = layer()
    for y in range(14, 33):
        for x in range(4, 44):
            if x - 4 < (y - 14) * 3 + 18:
                put(pp, x, y, PAPER[1] if _hash(x, y, 4) > 150 else PAPER[2])
    pp.outline(OUT)
    pp.onto(s)
    for y, x0, x1 in ((22, 12, 30), (25, 10, 26), (28, 14, 33)):        # writing on it
        for x in range(x0, x1):
            if (x * 3 + y) % 7 > 1:
                s.put(x, y, blend(s.p[y][x], '#6e5428', .5))
    # the ribbons hanging from the seal: red and gold, their ends cut in a V
    rb = layer()
    for (x0, c1, c2) in ((25, WAX[1], WAX[2]), (29, BRASS[1], BRASS[3])):
        for y in range(22, 34):
            lean = (y - 22) // 4 * (1 if x0 > 26 else -1)
            for k in range(3):
                put(rb, x0 + lean + k, y, c1 if k < 2 else c2)
        put(rb, x0 + (11 // 4) * (1 if x0 > 26 else -1) + 1, 33, (0, 0, 0, 0))
    rb.outline(OUT)
    rb.onto(s)
    # the wax seal: a round blob of red wax, a raised ring, crossed pickaxes pressed in it
    wx = layer()
    def wax(dx, dy):
        a = math.atan2(dy, dx)
        edge = 1 - .07 * (math.sin(a * 5) + math.sin(a * 3 + 1))     # (pressed out unevenly)
        d = math.hypot(dx, dy)
        if d > edge:
            return None
        if d > edge - .16:
            return WAX[0] if dx + dy < -.3 else WAX[2] if dx + dy > .3 else WAX[1]   # its rim, catching the light at the upper left
        return WAX[1]
    disc(wx, 27, 17, 9, 8.5, wax)
    wx.outline(OUT)
    wx.onto(s)
    for a in range(0, 360, 8):                                         # the stamp's ring pressed in it
        t = math.radians(a)
        x, y = round(27 + 5.6 * math.cos(t)), round(17 + 5.3 * math.sin(t))
        s.put(x, y, WAX[2] if math.sin(t) + math.cos(t) < 0 else WAX[0])
    for i in range(-3, 4):                                             # the crossed pickaxes: two handles
        s.put(27 + i, 17 + i, WAX[3])
        s.put(27 - i, 17 + i, WAX[3])
    for x, y in ((22, 13), (23, 12), (24, 12), (25, 13), (32, 13), (31, 12), (30, 12), (29, 13)):   # and their heads, arched over
        s.put(x, y, WAX[3])
    for x, y in ((23, 13), (31, 13), (26, 17), (28, 17)):
        s.put(x, y, WAX[0])
    # the brass stamp beside it: a turned wooden handle on a brass foot
    sp = layer()
    for y in range(6, 16):
        for x in range(9, 14):
            w = 2 if y < 8 else 1.5 if y < 12 else 2
            if abs(x + .5 - 11.5) <= w:
                put(sp, x, y, WOOD_L if x < 11 else WOOD if x < 13 else WOOD_D)
    for y in range(16, 21):
        for x in range(8, 16):
            put(sp, x, y, BRASS[1] if y == 16 else BRASS[3] if y == 20 else BRASS[2])
    sp.outline(OUT)
    sp.onto(s)
    s.put(9, 7, '#e3bf86')
    glints(s, [(41, 6), (35, 25), (4, 9), (44, 13), (20, 4)], '#ffffff', '#ffb0a0')
    return s


# ------------------------------------------------------------------ floor 6
def void_lens():
    s = backdrop(6601, HEROIC, gx=22, gy=15, k=.34)
    shadow(s, 26, 31, 13, 1.7)
    ln = layer()
    cx, cy, r = 20, 14, 9.5
    # the handle, down to the right: dark wood, a brass ferrule
    for i in range(14):
        x, y = 27 + i * .9, 21 + i * .75
        for k in range(3):
            put(ln, round(x) + k - 1, round(y) + (k == 2), WOOD_L if k == 0 else WOOD if k == 1 else WOOD_DD)
    for i in range(3):
        for k in range(3):
            put(ln, 26 + i + k - 1, 20 + i, BRASS[1] if k == 0 else BRASS[2])
    # the rim: brass, lit at its upper left; the glass: black, deep violet at its edge
    def lens(dx, dy):
        d = dx * dx + dy * dy
        if d > .72:
            return BRASS[0] if dx + dy < -.8 else BRASS[1] if dx + dy < 0 else BRASS[2] if dx + dy < .8 else BRASS[3]
        return VOID[4] if d < .3 else VOID[3] if d < .55 else VOID[2]
    disc(ln, cx, cy, r, r, lens)
    ln.outline(OUT)
    ln.onto(s)
    # in it: a chest, glowing gold, as if through the rock
    chest = [
        ".gggggg.",
        "gGGGGGGg",
        "gGGGGGGg",
        "gggyyggg",
        "gGGyyGGg",
        "gGGGGGGg",
        "gggggggg",
    ]
    for dy, row in enumerate(chest):
        for dx, ch in enumerate(row):
            if ch != '.':
                x, y = 16 + dx, 11 + dy
                s.put(x, y, {'g': '#d98c10', 'G': '#ffc22a', 'y': '#fff6c8'}[ch])
    for x, y in ((14, 9), (15, 8), (25, 9)):                           # the glass's shine
        s.put(x, y, '#e8d8ff')
    # the dark curling off it: wisps of violet up from the glass
    for x, y, c in ((24, 3, VOID[1]), (25, 2, VOID[2]), (27, 2, VOID[1]), (12, 3, VOID[2]), (11, 2, VOID[1]), (30, 5, VOID[2]), (29, 4, VOID[1]),
                    (9, 5, VOID[2]), (33, 7, VOID[1])):
        s.put(x, y, blend(s.p[y][x], c, .85))
    glints(s, [(40, 6), (6, 21), (43, 17), (36, 2), (3, 12)], '#ffffff', '#ffb0a0')
    return s


def geode_charm():
    s = backdrop(6607, HEROIC, gx=24, gy=17, k=.36)
    # the nail in the rock it hangs from, the cord's loop over it
    for x, y, c in ((24, 2, IRON[1]), (25, 2, IRON[3]), (24, 3, IRON[2]), (25, 3, IRON[3])):
        s.put(x, y, c)
    cd = layer()
    for i in range(10):                                                # the cord: two leather strands down to the frame
        put(cd, 23 - i // 3, 4 + i, LEATHER[1] if i % 2 else LEATHER[0])
        put(cd, 26 + i // 3, 4 + i, LEATHER[2] if i % 2 else LEATHER[1])
    put(cd, 24, 3, LEATHER[0])
    put(cd, 25, 3, LEATHER[1])
    cd.outline(OUT)
    cd.onto(s)
    gc = layer()
    cx, cy, r = 24.5, 21, 9
    # the silver frame round it, the geode's crust (brown, banded), the crystals in its hollow, a sparkle at the heart
    def charm(dx, dy):
        d = dx * dx + dy * dy
        if d > .8:
            return PLAT[0] if dx + dy < -.6 else PLAT[1] if dx + dy < .3 else PLAT[3]
        if d > .55:
            return '#8a6a4a' if dx + dy < 0 else '#5a4030'
        if d > .45:
            return '#d8c8b8'                                            # its white band of agate
        if d < .05:
            return AMETH[4]                                             # the hollow at its heart
        wedge = math.sin(math.atan2(dy, dx) * 7)                        # the crystals, points in, lit on one face
        return (AMETH[0] if d < .16 else AMETH[1]) if wedge > .25 else AMETH[2] if wedge > -.4 else AMETH[3]
    disc(gc, cx, cy, r, r, charm)
    # the bail the cord goes through, on top of the frame
    for y in range(11, 13):
        for x in range(23, 27):
            put(gc, x, y, PLAT[1] if y == 11 else PLAT[3])
    gc.outline(OUT)
    gc.onto(s)
    for x, y, c in ((24, 21, '#ffffff'), (25, 20, AMETH[0]), (23, 22, AMETH[0]), (22, 19, AMETH[0]), (27, 23, AMETH[0])):
        s.put(x, y, c)
    for x, y in ((18, 15), (17, 17)):
        s.put(x, y, '#ffffff')
    # it swings: two little arcs at its sides
    for x, y in ((12, 24), (11, 22), (12, 20), (37, 24), (38, 22), (37, 20)):
        s.put(x, y, blend(s.p[y][x], '#ffd0c8', .7))
    glints(s, [(40, 7), (8, 9), (42, 28), (33, 4), (4, 28)], '#ffffff', '#d0a0ff')
    return s


CARDS = {'prospectors_pan': prospectors_pan, 'miners_helmet': miners_helmet, 'titan_gloves': titan_gloves, 'diamond_tip': diamond_tip,
         'deep_map': deep_map, 'guild_seal': guild_seal, 'void_lens': void_lens, 'geode_charm': geode_charm}


if __name__ == '__main__':
    out = sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, '..', '..', 'build', 'preview', 'deeprelics.png')
    pics = []
    for cid, fn in CARDS.items():
        img = fn()
        if (img.w, img.h) != (48, 36) or not img.opaque():
            sys.exit(f'{cid}: picture must be 48x36 and fully opaque')
        pics.append(img)
    sheet(pics, 4, pad=4, labels=[c.replace('prospectors_', '').replace('miners_', '') for c in CARDS]).save(out, 6)
    print(f'wrote {out}')
