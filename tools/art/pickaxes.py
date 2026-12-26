"""The pickaxes made at the Mountains' tool shed (js/game/pickaxes.js, T.pickaxes): Wooden, Copper, Bronze, Iron, Gold,
Obsidian. Each the same tool, its head of its own stuff, its handle better dressed the further up it is:

    wooden    a head carved of hardwood (its grain), lashed to a plain stick with twine
    copper    a head of copper (a green spot of patina by the eye), a leather grip
    bronze    a bronze head and a bronze ring round the handle under it, a leather grip
    iron      a grey steel head, an iron ring, darker wood, a dark leather grip
    gold      a gold head and ring, a red leather grip on dark red wood
    obsidian  a head of black volcanic glass glinting violet, dark wood, a violet grip, a crystal set in its butt
    adamantite  a crimson head, bigger, a gold spike out of its top and a ruby in its eye, gold bands on a charcoal handle
    orichalcum  an orange-gold head inlaid with a bright line, a steel spike, a sunstone in its eye, steel bands, a red grip
(and, for later, a Legendary one of starmetal: white and pale blue, gold inlaid, a violet stone in its eye)

What is drawn of each:
- its card, 48 x 36 (assets/art/gear-pick_<id>.png): the pickaxe big, across the card from its butt at the bottom left to
  its head at the top right, over the mine (mine_gear.py's wall of stones and trodden floor), the mine grander the
  better the pickaxe: a bare wall; copper in the stones; a lantern's warm light; iron in the rock; a vein of gold
  glittering; the deep dark round the glow of the pickaxe (no crystals: the owner, 2026-12-26); then each over its own
  floor's rock, glowing: the Adamantite one in the fourth floor's rust red with molten cracks and embers, the Orichalcum
  one in the fifth's violet with gold rays (the Legendary one, for later, in the sixth's black with a gold halo);
- its swing in the mine (assets/mine/pick-<id>.png): the little pickaxe the hero swings (mineart.pickaxe, its head of
  the pickaxe's colours), 13 x 18 before it is cut to size;
- its mark in the mine's top line (assets/mine/pickaxe-<id>.png): 16 x 16, slanting, outlined;
- and the padlock of a Mining level (assets/icon/lock-mine.png, drawn by locks.py): a pickaxe on a stone-grey body.

    python3 tools/art/pickaxes.py [sheet.png]    writes all of them (and a contact sheet of the cards, if asked)
    python3 tools/art/pickaxes.py big out.png    the six pickaxes alone, zoomed (to draw them by)
(gear.py draws the cards with the other gear, mine.py the swings and marks with the rest of the mine.)
"""
import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)

import mineart                                   # noqa: E402
from mine_gear import cave, darken                # noqa: E402
from px import Img, blend, col, hx, sparkle       # noqa: E402
from sprite import E, Sprite                     # noqa: E402
from world import STEEL, STEEL_D, STEEL_L, WOOD, WOOD_D, WOOD_L, fit, outline  # noqa: E402

OUT = '#1a1020'
ROOT = os.path.normpath(os.path.join(HERE, '..', '..'))

# each pickaxe: its head's colours (lightest, light, middle, dark, darkest), its handle's wood (light, middle, dark), its
# grip (light, middle, dark, or None: the bare stick) and its fittings' (collar and butt cap; None: twine lashing)
TIERS = {
    'wooden': {'head': ('#f8e0b0', '#e0bc84', '#c49a60', '#8e6a3a', '#5a4020'), 'wood': (WOOD_L, WOOD, WOOD_D), 'grip': None, 'fit': None},
    'copper': {'head': ('#ffe2c0', '#ffb070', '#e07a38', '#a8501e', '#5e2a0e'), 'wood': (WOOD_L, WOOD, WOOD_D),
               'grip': ('#a8704a', '#7a4a2a', '#4a2a16'), 'fit': None},
    'bronze': {'head': ('#fae4a8', '#dcae5c', '#b07c34', '#74501c', '#40280a'), 'wood': (WOOD_L, WOOD, WOOD_D),
               'grip': ('#a8704a', '#7a4a2a', '#4a2a16'), 'fit': ('#dcae5c', '#b07c34', '#74501c')},
    'iron': {'head': ('#f2f6ff', '#c4ccdc', '#8c96ae', '#5a6278', '#323848'), 'wood': ('#a8703e', '#7a4a26', '#4a2a14'),
             'grip': ('#6a5248', '#46342c', '#2a1e1a'), 'fit': (STEEL_L, STEEL, STEEL_D)},
    'gold': {'head': ('#ffffff', '#fff1a0', '#ffd24a', '#d9a52c', '#8a5f12'), 'wood': ('#9a4a30', '#6e2e1c', '#42180e'),
             'grip': ('#e0584a', '#b02a2a', '#6a1414'), 'fit': ('#fff1a0', '#ffd24a', '#b07a1a')},
    'obsidian': {'head': ('#e8d8ff', '#a07ad8', '#4a3270', '#24173a', '#0e0818'), 'small': ('#f4e8ff', '#c8a8f0', '#9470d0', '#5e3e98', '#321e58'),
                 'wood': ('#5a4658', '#3a2a3a', '#1e141e'),
                 'grip': ('#b080f0', '#7a48c0', '#40206e'), 'fit': ('#c8b0e8', '#7a6a90', '#3a3048')},
    # (the deeper floors', 2026-12-26: drawn grander, the owner: "could be a bit more epic")
    'adamantite': {'head': ('#ffe4e4', '#ff6a6a', '#d01e2e', '#7a0a16', '#36040a'), 'wood': ('#4a4048', '#2a2228', '#141014'),
                   'grip': ('#ff7a6a', '#c02a2a', '#5a0c0c'), 'fit': ('#fff1a0', '#ffd24a', '#b07a1a')},
    'orichalcum': {'head': ('#fffbe0', '#ffd27a', '#f0902a', '#a84e12', '#4e1e06'), 'wood': ('#4e4e60', '#30303e', '#16161e'),
                   'grip': ('#ff7a7a', '#d02a2a', '#6a1010'), 'fit': ('#e6ecf8', '#9aa6c0', '#4a5266')},
    # (for later: a Legendary one of starmetal, the sixth floor's metal, drawn at the owner's ask "for later", 2026-12-26;
    # not a pickaxe of the game yet, so nothing of it is written: `python3 tools/art/pickaxes.py later out.png` draws its card)
    'starmetal': {'head': ('#ffffff', '#e6f0ff', '#a8c2f0', '#5a74b8', '#26346a'), 'wood': ('#4a4668', '#2a2844', '#141224'),
                  'grip': ('#fff1a0', '#ffd24a', '#a8701a'), 'fit': ('#fff6c0', '#ffd24a', '#b07a1a')},
}
LATER = ('starmetal',)
IDS = [t for t in TIERS if t not in LATER]


# ------------------------------------------------------------------ the pickaxe, big
class Axis:
    """The handle's line, from its butt (`base`) up to the head (`top`): a point is how far up it (t) and how far off it (w,
    positive to its right as it points up the card)."""

    def __init__(self, base, top):
        self.B = base
        self.L = math.hypot(top[0] - base[0], top[1] - base[1])
        self.d = ((top[0] - base[0]) / self.L, (top[1] - base[1]) / self.L)
        self.n = (-self.d[1], self.d[0])

    def pt(self, t, w=0.0):
        return (self.B[0] + self.d[0] * t + self.n[0] * w, self.B[1] + self.d[1] * t + self.n[1] * w)

    def quad(self, t0, t1, w0, w1=None):
        w1 = w0 if w1 is None else w1
        return [self.pt(t0, -w0), self.pt(t1, -w1), self.pt(t1, w1), self.pt(t0, w0)]

    def at(self, x, y):
        vx, vy = x + .5 - self.B[0], y + .5 - self.B[1]
        return vx * self.d[0] + vy * self.d[1], vx * self.n[0] + vy * self.n[1]


def _layer():
    return Sprite(48, 36, 0, 0, 1)


def _head_shape(ax, span, droop, thick, tip=.5, t0=None):
    """The head: a bar across the handle's top, its two ends drooping towards the butt, thinning to points at the very
    ends. Its middle line at w (across) lies at t = t0 - droop * (w / span) ** 2; its half thickness `thick`, `tip` at the
    ends. Returns (polygons, mid(w), half(w))."""
    t0 = ax.L if t0 is None else t0

    def half(w):
        u = min(1.0, abs(w) / span)
        return tip + (thick - tip) * (1 - u ** 3.2)

    def mid(w):
        return t0 - droop * (w / span) ** 2
    polys = []
    steps = 40
    for k in range(steps):
        w0 = -span + 2 * span * k / steps
        w1 = -span + 2 * span * (k + 1) / steps
        polys.append([ax.pt(mid(w0) - half(w0), w0), ax.pt(mid(w1) - half(w1), w1), ax.pt(mid(w1) + half(w1), w1), ax.pt(mid(w0) + half(w0), w0)])
    return polys, mid, half


def _shade_head(sp, m, ax, mid, half, span, tones, glass=False):
    """Shades the head as a round bar lit from the upper left: along its outer (upper) side a lit edge with a bright streak
    under it on the half towards the light, its inner side a dark edge, the end away from the light darker still."""
    LL, L, M, D, DD = tones
    for x, y in m:
        t, w = ax.at(x, y)
        r = (t - mid(w)) / max(.5, half(w))                                         # -1 inner edge .. 1 outer edge
        u = w / span                                                                 # -1 the end up to the left .. 1 the other
        c = M
        if r > .55:
            c = L if u < .35 else M if u < .7 else D
        elif r > .1 and -.85 < u < .2:
            c = LL if not glass or (x + y) % 3 else L                              # the bright streak
        elif r < -.45:
            c = D if u < .45 else DD
        elif u > .72:
            c = D
        sp.img.p[y][x] = col(c)


def pick_big(tier, base=(7.5, 34.5), top=(32.0, 9.0), span=13.0, droop=5.0, thick=2.3):
    """The pickaxe on a transparent 48 x 36 layer, outlined; returns (sprite, axis)."""
    T_ = TIERS[tier]
    LL, L, M, D, DD = T_['head']
    ax = Axis(base, top)
    sp = _layer()
    # the handle: a stick up through the head (its end showing over it), a little wider at its butt
    wl, wm, wd = T_['wood']
    sp.blob([ax.quad(1.2, ax.L + thick + 2.2, 1.3, 1.15)], wm, wl, wd)
    sp.blob([E(*ax.pt(1.5), 1.9, 1.9)], wm, wl, wd)                                  # the butt, rounded
    # the head over it, shaded as round
    polys, mid, half = _head_shape(ax, span, droop, thick)
    head = sp.mask(polys)
    _shade_head(sp, head, ax, mid, half, span, T_['head'], glass=tier == 'obsidian')
    if T_['fit']:
        # the eye the handle goes through: the head swelling round it a little; a ring of the fittings round the handle
        # under it
        fl, fm, fd = T_['fit']
        sp.blob([ax.quad(ax.L - thick - .4, ax.L + thick + .3, 1.9, 1.9)], M, L, D)
        sp.blob([ax.quad(ax.L - thick - 2.9, ax.L - thick - 1.2, 1.55, 1.55)], fm, fl, fd)
    sp.outline(OUT)
    if not T_['fit']:
        # the twine: wound round the handle under the head, and crossed over the head's middle
        for t in (ax.L - thick - .6, ax.L - thick - 1.7):
            for w in (-1.2, -.2, .8):
                x, y = ax.pt(t, w)
                sp.img.put(int(x), int(y), col('#f4e6bc' if w < -1 else '#d0b078' if w < 0 else '#9a7840'))
        for k in range(-2, 3):
            for t, w in ((ax.L + k * .8, k * .8 - .4), (ax.L - k * .8, k * .8 + .4)):
                x, y = ax.pt(t, w)
                if (int(x), int(y)) in head:
                    sp.img.put(int(x), int(y), col('#e8d09a' if k < 0 else '#b8945a'))
    # the grip near the butt: wrapped in bands, lit on its upper left
    if T_['grip']:
        gl, gm, gd = T_['grip']
        for x, y in sp.mask([ax.quad(3.4, 11.4, 1.7, 1.7)]):
            if not sp.img.p[y][x][3] or sp.img.p[y][x] == col(OUT):
                continue
            t, w = ax.at(x, y)
            c = gl if w < -.45 else gd if w > .55 else gm
            if int((t - 3.4) / 1.6) % 2 and c == gm:
                c = gl
            sp.img.p[y][x] = col(c)
    return sp, ax


def _details(sp, tier, ax):
    """Each pickaxe's own touches, over its outline: patina, rivets, glints, a crystal."""
    T_ = TIERS[tier]
    LL, L, M, D, DD = T_['head']
    eye = ax.pt(ax.L)
    if tier == 'wooden':
        for t, w in ((ax.L + .2, -9.0), (ax.L - .6, -6.0), (ax.L + .4, -2.5), (ax.L + .3, 3.5), (ax.L - .7, 6.5), (ax.L - 2.0, 9.5)):
            x, y = ax.pt(t, w)
            if sp.img.p[int(y)][int(x)] not in (col(OUT), col(LL)):
                sp.img.put(int(x), int(y), col(D))                                   # the grain of the carved wood
    if tier == 'copper':
        for t, w, c in ((ax.L - .9, 3.0, '#5ec8a0'), (ax.L - .9, 4.0, '#3a9a7a')):
            x, y = ax.pt(t, w)
            sp.img.put(int(x), int(y), col(c))                                       # a green bloom of patina
    if tier in ('bronze', 'iron', 'gold'):
        sp.img.put(int(eye[0]), int(eye[1]), col(LL))                                 # the wedge's head in the eye
        x, y = ax.pt(ax.L, 1.0)
        sp.img.put(int(x), int(y), col(DD))
    if tier == 'obsidian':
        for t, w in ((ax.L + 1.0, -9.0), (ax.L + .2, -5.0), (ax.L + .4, 4.0), (ax.L - 1.2, 8.5)):
            x, y = ax.pt(t, w)
            sp.img.put(int(x), int(y), col(LL))                                      # glints on the glass's facets
        bx, by = ax.pt(.2)
        sp.blob([E(bx - .3, by + .3, 1.6, 1.6)], '#b080f0', '#e8d8ff', '#40206e')    # a crystal set in the butt
        sp.img.put(int(bx) - 1, int(by), col('#ffffff'))


def pick_alone(tier):
    """The pickaxe, finished: drawn, outlined, its touches on it."""
    sp, ax = pick_big(tier)
    _details(sp, tier, ax)
    return sp, ax


def _nuggets(s, spots, tones, seed=1):
    """Ore showing in the wall's stones: a few pixels each, lit at their upper left, a dark one under."""
    hi, mid_, lo = tones
    for i, (x, y) in enumerate(spots):
        for dx, dy, c in ((0, 0, hi), (1, 0, mid_), (0, 1, mid_), (1, 1, lo)):
            s.put(x + dx, y + dy, c)
        if (i + seed) % 3 == 0:
            s.put(x + 2, y + 1, mid_)
            s.put(x + 2, y + 2, lo)


# ------------------------------------------------------------------ the grander ones (the deeper floors', and one for later)
def _tint(s, c, k):
    for y in range(36):
        for x in range(48):
            s.p[y][x] = col(blend(s.p[y][x], c, k))


def _glow(s, gx, gy, gr, c, k):
    for y in range(36):
        for x in range(48):
            d = math.hypot(x + .5 - gx, y + .5 - gy) / gr
            if d < 1:
                kk = k * (1 - d) ** 1.4
                if (x + y) % 2 and d > .7:
                    kk *= .5                                                   # dithered to its edge
                s.p[y][x] = col(blend(s.p[y][x], c, kk))


def _rays(s, cx, cy, n, reach, c, k, far, fade):
    """Rays of light from (cx, cy): every other of 2n wedges lit, fading out to `reach`, dithered past `far`."""
    for y in range(36):
        for x in range(48):
            a = math.atan2(y + .5 - cy, x + .5 - cx)
            d = math.hypot(x + .5 - cx, y + .5 - cy)
            if int((a + math.pi) / (math.pi / n)) % 2 == 0 and d < reach:
                kk = k * (1 - d / reach) ** fade
                if (x + y) % 2 and d > far:
                    kk *= .4
                s.p[y][x] = col(blend(s.p[y][x], c, kk))


def _line(pts):
    out = []
    for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
        n = max(abs(x1 - x0), abs(y1 - y0), 1)
        for k in range(n + 1):
            out.append((round(x0 + (x1 - x0) * k / n), round(y0 + (y1 - y0) * k / n)))
    return out


def _aura(s, sp, c, k1, k2):
    """A glow hugging the pickaxe: the scene's pixels one away from it pulled towards `c`, every other one two away."""
    on = {(x, y) for y in range(36) for x in range(48) if sp.img.p[y][x][3]}
    for y in range(36):
        for x in range(48):
            if (x, y) in on:
                continue
            near = min((max(abs(x - a), abs(y - b)) for a in range(x - 2, x + 3) for b in range(y - 2, y + 3) if (a, b) in on), default=9)
            if near == 1:
                s.p[y][x] = col(blend(s.p[y][x], c, k1))
            elif near == 2 and (x + y) % 2 == 0:
                s.p[y][x] = col(blend(s.p[y][x], c, k2))


def _grand(tier, stone, bands, inlay=None, span=14.6, droop=5.6, thick=2.75):
    """pick_big, bigger: a spike out of the head's top (beyond the handle's end), a stone set in its eye, bands round the
    handle, a bright inlay along the head's middle, white-hot tips."""
    T_ = TIERS[tier]
    LL = T_['head'][0]
    fl, fm, fd = T_['fit']
    sp, ax = pick_big(tier, span=span, droop=droop, thick=thick)
    spike = sp.mask([[ax.pt(ax.L + thick - .4, -1.9), ax.pt(ax.L + thick + 4.2, 0), ax.pt(ax.L + thick - .4, 1.9)]])
    for x, y in spike:
        t, w = ax.at(x, y)
        sp.img.p[y][x] = col(fl if w < -.3 else fd if w > .6 else fm)
    for x, y in spike:
        for a, b in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
            if 0 <= a < 48 and 0 <= b < 36 and not sp.img.p[b][a][3]:
                sp.img.p[b][a] = col(OUT)
    if inlay:
        hi, lo = inlay
        for k in range(-int(span * .72), int(span * .72) + 1):
            x, y = ax.pt(ax.L - droop * (k / span) ** 2, k)
            x, y = int(x), int(y)
            if 0 <= x < 48 and 0 <= y < 36 and sp.img.p[y][x][3] and sp.img.p[y][x] != col(OUT):
                sp.img.p[y][x] = col(hi if k % 3 else lo)
    for t in bands:
        for w, c in ((-1.4, fl), (-.5, fl), (.4, fm), (1.3, fd)):
            x, y = ax.pt(t, w)
            if sp.img.p[int(y)][int(x)][3] and sp.img.p[int(y)][int(x)] != col(OUT):
                sp.img.put(int(x), int(y), col(c))
    sl, sm, sd = stone
    ex, ey = (int(v) for v in ax.pt(ax.L - .2))
    for (a, b), c in (((0, 0), sl), ((1, 0), sm), ((0, 1), sm), ((1, 1), sd), ((-1, 0), OUT), ((2, 0), OUT), ((0, -1), OUT),
                      ((1, -1), OUT), ((-1, 1), OUT), ((2, 1), OUT), ((0, 2), OUT), ((1, 2), OUT)):
        sp.img.put(ex + a, ey + b, col(c))
    for wt in (-span + .6, span - .6):
        x, y = ax.pt(ax.L - droop * (wt / span) ** 2, wt)
        if sp.img.p[int(y)][int(x)][3]:
            sp.img.put(int(x), int(y), col(LL))
    return sp


def _floor_shadow(s):
    for x in range(4, 12):
        if (x + 34) % 2 == 0 or 5 < x < 10:
            s.put(x, 35, blend(s.p[35][x], '#000000', .45))


def _card_adamantite():
    """The fourth floor's rust-red rock, dark, molten cracks glowing through it, embers; the pickaxe in an orange glow."""
    s = cave(3361, 29)
    _tint(s, '#5a1a10', .36)
    darken(s, .52)
    for crack in ([(0, 6), (4, 8), (7, 7), (11, 10), (14, 9)], [(36, 27), (39, 24), (43, 25), (47, 21)], [(2, 22), (6, 20), (9, 22)],
                  [(40, 3), (43, 6), (47, 5)]):
        ps = _line(crack)
        for x, y in ps:
            for a, b in ((x, y - 1), (x, y + 1), (x - 1, y), (x + 1, y)):
                if 0 <= a < 48 and 0 <= b < 36:
                    s.p[b][a] = col(blend(s.p[b][a], '#ff4a1a', .4))
        for i, (x, y) in enumerate(ps):
            s.put(x, y, '#ffd27a' if i % 3 == 1 else '#ff8a2a')
    _glow(s, 29, 12, 17, '#ff7a2a', .42)
    _floor_shadow(s)
    sp = _grand('adamantite', ('#ffffff', '#ff4a5a', '#8a0a14'), (13.5, 17.5))
    _aura(s, sp, '#ffb04a', .5, .18)
    sp.onto(s)
    for x, y in ((14, 3), (44, 15), (25, 31), (6, 14)):
        s.put(x, y, '#ffb040')
    for x, y in ((19, 6), (39, 30)):
        s.put(x, y, '#ffd27a')
        s.put(x, y + 1, '#ff6a2a')
    for x, y in ((10, 4), (37, 32), (45, 9)):
        sparkle(s, x, y, hx('#ffffff'), hx('#ff6a6a'))
    return s


def _card_orichalcum():
    """The fifth floor's violet rock, dark, gold rays from behind the head; the pickaxe in a gold glow, motes about it."""
    s = cave(3371, 29)
    _tint(s, '#3a1a6a', .4)
    darken(s, .4)
    _rays(s, 31, 11, 9, 30, '#ffc85a', .34, 18, .9)
    _glow(s, 31, 11, 15, '#ffe08a', .55)
    _floor_shadow(s)
    sp = _grand('orichalcum', ('#ffffff', '#fff1a0', '#e0901a'), (13.5, 17.5), inlay=('#fff1a0', '#ffffff'))
    _aura(s, sp, '#ffd27a', .55, .3)
    sp.onto(s)
    for x, y in ((12, 4), (43, 28), (5, 18), (22, 30)):
        sparkle(s, x, y, hx('#ffffff'), hx('#ffd27a'))
    for x, y in ((17, 9), (40, 22), (8, 27), (27, 2)):
        s.put(x, y, '#fff1a0')
    return s


def _card_starmetal():
    """(For later.) The sixth floor's black rock and its embers, white-gold rays and a gold halo behind the head."""
    s = cave(3389, 29)
    _tint(s, '#0a0a12', .5)
    darken(s, .35)
    for x, y in ((3, 4), (9, 21), (14, 27), (41, 6), (45, 18), (38, 26), (21, 2), (6, 12), (33, 31), (46, 30)):
        s.put(x, y, '#ff8a2a' if (x + y) % 3 else '#ffd27a')
    _rays(s, 30, 11, 10, 34, '#fff0b0', .3, 20, .8)
    _glow(s, 30, 11, 16, '#fff4c0', .6)
    for i in range(72):
        a = 2 * math.pi * i / 72
        x, y = 30 + 12.5 * math.cos(a), 11 + 10.5 * math.sin(a)
        s.put(int(x), int(y), '#fff1a0' if math.sin(a - 2.3) > .2 else '#ffd24a' if math.sin(a - 2.3) > -.5 else '#c8861e')
    _floor_shadow(s)
    sp = _grand('starmetal', ('#f4e0ff', '#a050ff', '#4a1a8a'), (12.5, 15.5, 18.5), inlay=('#ffd24a', '#fff1a0'), span=15.2, droop=5.8, thick=2.9)
    _aura(s, sp, '#fff4c0', .6, .32)
    sp.onto(s)
    for x, y in ((11, 3), (44, 27), (4, 17), (24, 31), (42, 3)):
        sparkle(s, x, y, hx('#ffffff'), hx('#ffd24a'))
    for x, y in ((17, 8), (39, 21), (8, 26), (29, 26), (36, 1)):
        s.put(x, y, '#ffffff')
    return s


GRAND = {'adamantite': _card_adamantite, 'orichalcum': _card_orichalcum, 'starmetal': _card_starmetal}


def card(tier):
    """The pickaxe's card: the pickaxe over the mine, the mine grander the better the pickaxe."""
    if tier in GRAND:
        return GRAND[tier]()
    if tier == 'wooden':
        s = cave(3301, 29, glow=(12, 6, 24, .18))
        darken(s, .1)
    elif tier == 'copper':
        s = cave(3307, 29, glow=(10, 4, 26, .26))
        _nuggets(s, ((4, 4), (9, 14), (40, 7), (44, 24), (14, 23), (37, 2)), ('#ffc890', '#e07a38', '#7a3a16'))
    elif tier == 'bronze':
        s = cave(3313, 29, glow=(42, 6, 30, .5))                                 # a lantern's light off to the right
        _nuggets(s, ((5, 5), (12, 19), (41, 25)), ('#ffc890', '#e07a38', '#7a3a16'), 2)
        _nuggets(s, ((3, 15), (16, 6), (44, 12)), ('#f4f8ff', '#a3acb9', '#5e6775'), 1)
    elif tier == 'iron':
        s = cave(3319, 29, glow=(6, 4, 26, .3))
        for y in range(36):                                                    # a cooler, harder rock
            for x in range(48):
                if y < 29:
                    s.p[y][x] = col(blend(s.p[y][x], '#3a4a6a', .22))
        _nuggets(s, ((3, 5), (6, 18), (13, 11), (41, 3), (44, 16), (38, 25), (16, 24)), ('#f0bca0', '#a8644c', '#5a3022'))
    elif tier == 'gold':
        s = cave(3329, 29, glow=(24, 10, 34, .42))
        for y in range(36):
            for x in range(48):
                if y < 29:
                    s.p[y][x] = col(blend(s.p[y][x], '#5a3a1a', .2))
        for vein in ([(0, 18), (3, 16), (6, 15), (9, 12), (12, 10), (14, 7)],          # veins of gold in the wall, clear of the pickaxe
                     [(27, 28), (31, 26), (35, 26), (39, 23), (43, 22), (47, 19)]):
            for (x0, y0), (x1, y1) in zip(vein, vein[1:]):
                n = max(abs(x1 - x0), abs(y1 - y0))
                for k in range(n + 1):
                    x, y = round(x0 + (x1 - x0) * k / n), round(y0 + (y1 - y0) * k / n)
                    s.put(x, y, '#ffd24a' if (x + y) % 3 else '#fff1a0')
                    s.put(x, y + 1, '#b07a1a')
        _nuggets(s, ((4, 6), (42, 12), (19, 25), (2, 24)), ('#fff1a0', '#ffd24a', '#8a5f12'))
    else:                                                                      # obsidian: the deep, dark, the pickaxe glowing
        s = cave(3343, 29, glow=(36, 14, 30, .0))
        darken(s, .45)
        # (no crystals in the rock any more, nor their light: the owner, 2026-12-26)
        for gx, gy, gr in ((28, 13, 17),):                                     # the pickaxe's glow
            for y in range(36):
                for x in range(48):
                    d = math.hypot(x + .5 - gx, y + .5 - gy) / gr
                    if d < 1:
                        k = .55 * (1 - d) ** 1.4
                        if (x + y) % 2 and d > .7:
                            k *= .5
                        s.p[y][x] = col(blend(s.p[y][x], '#9a5af0', k))
    # the pickaxe, leaning, its butt on the floor: a shadow there
    for x in range(4, 12):
        if (x + 34) % 2 == 0 or 5 < x < 10:
            s.put(x, 35, blend(s.p[35][x], '#000000', .45))
    sp, ax = pick_alone(tier)
    sp.onto(s)
    if tier == 'gold':
        for x, y in ((14, 4), (44, 8), (27, 25), (6, 30)):
            sparkle(s, x, y, hx('#ffffff'), hx('#ffd24a'))
    elif tier == 'obsidian':
        for x, y in ((12, 4), (36, 32), (3, 3)):
            sparkle(s, x, y, hx('#ffffff'), hx('#b080f0'))
    elif tier == 'iron':
        sparkle(s, 21, 4, hx('#ffffff'), hx('#c4ccdc'))
    elif tier in ('copper', 'bronze'):
        sparkle(s, 20, 3, hx('#fff6c8'), hx(TIERS[tier]['head'][2]))
    return s


CARDS = {f'gear-pick_{t}': (lambda t=t: card(t)) for t in IDS}


# ------------------------------------------------------------------ in the mine
def swing(tier):
    """The little pickaxe the hero swings (mine.py's, its head of this one's colours), cut to size."""
    T_ = TIERS[tier]
    im = Img(13, 18)
    mineart.pickaxe(im, 6, 17, head=T_.get('small', T_['head'])[2], handle=T_['wood'][0] if tier != 'obsidian' else '#7a6478')
    im = outline(im)
    im, _ = fit(im)
    return im


def mark(tier):
    """The pickaxe in the mine's top line: 16 x 16, slanting (its head at the top right), outlined."""
    T_ = TIERS[tier]
    tones = T_.get('small', T_['head'])                                                  # (the dark glass a shade lighter, drawn small)
    wl, wm, wd = T_['wood']
    sp = Sprite(16, 16, 0, 0, 1)
    ax = Axis((2.0, 14.5), (10.6, 5.6))
    sp.blob([ax.quad(.6, ax.L + 2.6, .75, .7)], wm, wl, wd)
    polys, mid, half = _head_shape(ax, 6.6, 2.6, 1.25, tip=.35)
    head = sp.mask(polys)
    _shade_head(sp, head, ax, mid, half, 6.6, tones, glass=False)
    sp.outline(OUT)
    if T_['grip']:
        for x, y in sp.mask([ax.quad(1.4, 4.4, 1.0, 1.0)]):
            if sp.img.p[y][x][3] and sp.img.p[y][x] != col(OUT):
                sp.img.p[y][x] = col(T_['grip'][1] if (x + y) % 2 else T_['grip'][0])
    return sp.img


def pictures():
    """The mine's own: the swing and the top line's mark of each pickaxe (mine.py writes them with the rest)."""
    out = {}
    for t in IDS:
        out[f'pick-{t}.png'] = swing(t)
        out[f'pickaxe-{t}.png'] = mark(t)
    return out


def show_big():
    """The pickaxes alone, on a plain ground, side by side (to look at them zoomed)."""
    out = Img(48 * 3 + 8, 38 * -(-len(IDS) // 3) + 2, '#3a3f58')
    for i, tier in enumerate(IDS):
        sp, _ = pick_alone(tier)
        sp.onto(out, 2 + (i % 3) * 50, 2 + (i // 3) * 38)
    return out


def build(root=ROOT):
    """Writes every picture: the cards to assets/art, the swings and marks to assets/mine, the padlock to assets/icon."""
    for cid, fn in CARDS.items():
        img = fn()
        if (img.w, img.h) != (48, 36) or not img.opaque():
            sys.exit(f'{cid}: picture must be 48x36 and fully opaque')
        img.save(os.path.join(root, 'assets', 'art', f'{cid}.png'))
    for name, img in pictures().items():
        img.save(os.path.join(root, 'assets', 'mine', name))
    import locks
    locks.picture('mine').save(os.path.join(root, 'assets', 'icon', 'lock-mine.png'))
    return f'{len(CARDS)} pickaxe cards, {len(IDS)} swings and marks, the Mining padlock'


if __name__ == '__main__':
    if len(sys.argv) > 1 and sys.argv[1] == 'big':
        show_big().save(sys.argv[2], 8)
    elif len(sys.argv) > 1 and sys.argv[1] == 'later':             # the ones drawn for later, their cards side by side
        from px import sheet
        sheet([GRAND[t]() for t in LATER], 3, labels=list(LATER)).save(sys.argv[2], 6)
    else:
        print(build())
        if len(sys.argv) > 1:
            from px import sheet
            sheet([f() for f in CARDS.values()], 3, labels=[c[10:] for c in CARDS]).save(sys.argv[1], 6)
