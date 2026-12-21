"""The museum at the Plaza, inside: the GRAND HALL's drawings (tools/art/museum.py puts them in the game).

A bright marble hall under a glass vault. The whole back wall is an aquarium (the Lake's thirty fish left of the middle
column, the River's thirty right of it); under the skylight a dragon's skeleton, which gets another bone for every ten
finds given; left of it the stones and ores in a desk of glass, right of it the gems on lit steps; along the
runner to the door ten stands for the treasures. The keeper at her desk takes what is brought; visitors leave coins in the
glass box by the door. No menu: one walks up to a thing.

The treasure stands (plinth) are drawn but not in the room: the user had them taken out (2026-12-21).
"""
import math
import os
import sys

REPO = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
sys.path.insert(0, os.path.join(REPO, 'tools', 'art'))

from px import D, Img, blend, col, hx, lcg, load_png                                          # noqa: E402
from world import GOLD, GOLD_D, GOLD_L, cast, crop, edge, ell, fit, flip, outline, paint, poly, rect, shade, stroke   # noqa: E402
from library import door                                                                      # noqa: E402
import herodata                                                                               # noqa: E402
import scenes                                                                                 # noqa: E402
import sprite                                                                                 # noqa: E402
import fish, fish_epic, items, materials, river_fish, river_fish_big, treasures               # noqa: E402,E401

HERE = os.path.dirname(os.path.abspath(__file__))

W, H = 352, 566                                         # (0.47.32: taller, a lower gallery of five cases: museumplus.py)
MID = W // 2
ROOM = (24, 24, 327, 555)
WALL = 6
X0, X1 = ROOM[0] + WALL, ROOM[2] - WALL                 # the inside: 30 .. 321
BACK_TOP, BACK_FOOT = 28, 131
WATER = (40, 117)                                       # the aquarium's water, first and last row
DARK = '#12101a'

# marble of the walls, the floor's two marbles, dark wood, night-blue marble, plum cloth
MAR, MAR_L, MAR_D, MAR_DD = '#ddd3c2', '#f8f2e4', '#b4a893', '#85796a'
FLO, FLO_B, FLO_J, FLO_V = '#cfc2ab', '#bdae97', '#a3947e', '#dfd4c0'
WOO, WOO_L, WOO_D = '#6b3424', '#96523a', '#431e16'
NAV, NAV_L, NAV_D = '#2a3560', '#43528a', '#1a2142'
PLU, PLU_L, PLU_D = '#7c2446', '#a63c62', '#541530'
BONE, BONE_L, BONE_D, BONE_DD = '#e8d9b4', '#fff8e0', '#bfa878', '#8a7450'
LINEN, LINEN_L, LINEN_D = '#e9dfc8', '#fbf5e6', '#c0b196'

LAKE = ('minnow perch bluegill roach smelt', 'trout carp bass bream tench', 'catfish salmon eel zander koi',
        'sturgeon muskie mahseer golden_trout paddlefish', 'arapaima alligator_gar taimen tigerfish sawfish',
        'starlight_koi glacier_pike storm_eel abyss_angler sunscale_dragonfish')
RIVER = ('dace gudgeon bleak stone_loach ruffe', 'chub grayling barbel brook_trout nase', 'brown_trout ide burbot asp walleye',
         'steelhead huchen nile_perch peacock_bass golden_dorado', 'wels_catfish giant_snakehead mekong_catfish piraiba river_stingray',
         'rapids_serpent moonlit_salmon ember_trout mossback_pike crystal_gar')
# The five epics of each water, drawn by hand into their own place: fish: (middle x, middle y, how large against its card, turned round?). One hero in
# each tank, the others smaller; open water round every one of them. (The columns hide the first 9 px and the last 13 px of the left tank, mirrored on the right.)
SWIM_LAKE = {'abyss_angler': (98, 42, .9, 1), 'storm_eel': (104, 14, .62, 1), 'glacier_pike': (30, 15, .62, 0), 'starlight_koi': (28, 39, .62, 0),
             'sunscale_dragonfish': (50, 60, .66, 0)}
SWIM_RIVER = {'rapids_serpent': (37, 21, .86, 0), 'crystal_gar': (107, 13, .62, 1), 'ember_trout': (106, 37, .64, 1), 'mossback_pike': (102, 57, .66, 1),
              'moonlit_salmon': (33, 52, .82, 0)}
# The common fish swim in two schools a tank, all heads one way: each has its own place in the school, so that it can be found again.
# (middle x, middle y, across, down, heads to the right?, how far each row is set off, the fish from the front row to the last)
SHOALS_LAKE = ((49, 6, 9, 5.4, False, 3, 'minnow smelt roach . | perch bluegill trout carp | bass bream salmon zander | tench koi eel .'),
               (74, 63, 12.5, 5, True, 3, 'golden_trout mahseer taimen . | catfish muskie arapaima tigerfish'),
               (55, 34, 13, 6, False, -5, 'sturgeon | paddlefish alligator_gar | sawfish'))
SHOALS_RIVER = ((59, 6, 9, 5.4, True, 3, 'dace bleak . | gudgeon stone_loach ruffe | chub grayling nase | brook_trout barbel .'),
                (54, 42, 12, 5.8, False, 2, 'ide walleye peacock_bass | asp brown_trout golden_dorado | burbot steelhead . | huchen nile_perch . | . giant_snakehead'),
                (64, 28, 14.6, 4.8, False, -3, 'wels_catfish | piraiba mekong_catfish | river_stingray'))
# their shapes, heads to the left: # the back (in the light), o the belly, - the tail and the fins
SHAPES = {
    'slim': ('..###..-', '#######.', '..ooo..-'),
    'trout': ('...-.....', '..####..-', '########.', '..oooo..-'),
    'round': ('...##...', '.#####.-', '#######.', '.ooooo.-', '...oo...'),
    'bass': ('...---...', '.#####..-', '########.', '.ooooo..-', '...o.....'),
    'long': ('...#####....-', '############.', '..oooooo..-.-'),
    'eel': ('.##....###...', '######oo####-', '...oooo...oo.'),
    'saw': ('.......-......', '....#######..-', '############-.', '.....ooooo...-'),
    'whisker': ('....--.......', '..######....-', '###########-.', '.oooooo.....-', 'o............'),
    'ray': ('....###.....', '..#######...', '#########---', '..ooooo.....'),
}
KIN = {}
for _shape, _who in (('slim', 'minnow smelt roach dace bleak gudgeon stone_loach ruffe nase'), ('trout', 'trout salmon zander golden_trout taimen brook_trout chub grayling brown_trout steelhead asp ide walleye'),
                     ('round', 'bluegill bream carp koi perch'), ('bass', 'bass mahseer tench tigerfish nile_perch peacock_bass golden_dorado'),
                     ('long', 'muskie arapaima alligator_gar huchen giant_snakehead barbel'), ('eel', 'eel burbot'), ('saw', 'sawfish paddlefish'),
                     ('whisker', 'catfish sturgeon wels_catfish mekong_catfish piraiba'), ('ray', 'river_stingray')):
    KIN.update(dict.fromkeys(_who.split(), _shape))
STONES = ('cobblestone', 'pebble', 'gravel', 'sand', 'clay', 'flint', 'coal', 'lichen', 'copper_ore', 'iron_ore', 'tin_ore', 'salt_crystals')
GEMS = ('gold_nugget', 'fossil', 'geode', 'quartz', 'obsidian_shard', 'rune_stone', 'amethyst', 'ruby', 'sapphire', 'emerald')
TREASURES = ('sunken_crown', 'tide_pearl', 'drowned_idol', 'golden_reel', 'ancient_coin',
             'meteorite_fragment', 'golden_acorn', 'golden_apple', 'moonbloom', 'sunpetal')


def over(dst, src, ox=0, oy=0):
    """Paste, see-through pixels mixed in; where `dst` is clear they stay see-through (world.over makes them solid)."""
    for y in range(src.h):
        for x in range(src.w):
            c, px_, py = src.p[y][x], ox + x, oy + y
            if c[3] and 0 <= px_ < dst.w and 0 <= py < dst.h:
                under = dst.p[py][px_]
                dst.p[py][px_] = c if c[3] == 255 or not under[3] else blend(under, c, c[3] / 255)[:3] + (under[3],)


# ------------------------------------------------------------ the finds, cut out of their cards and made small
ART = {}
for _m in (items, fish, fish_epic, river_fish, river_fish_big, materials, treasures):
    ART.update(_m.CARDS)
ONE_LAYER = {'dace', 'bleak', 'chub', 'minnow', 'roach', 'smelt', 'catfish'}       # (other fish or a branch touch them on the card)
_cuts = {}


def reel():
    """The Golden Reel, drawn for the plinth (its card is a painting): the spool seen from the front, its foot, its crank."""
    im = Img(34, 36)
    paint(im, rect(15, 1, 18, 6) | rect(9, 0, 24, 2), GOLD)                           # the foot that sits on the rod
    paint(im, rect(9, 0, 24, 0), GOLD_L)
    shade(im, ell(19, 20, 14, 14), GOLD_D, GOLD, '#5c3d0a', 1, 2)                      # the far plate, showing to the right
    shade(im, ell(16, 19, 14, 14), GOLD, GOLD_L, GOLD_D, 2, 2)
    inner = ell(16, 19, 10.5, 10.5)
    paint(im, inner, '#6a4410')
    paint(im, ell(16, 19, 8, 8), '#8fd8d0')                                           # the line wound in it
    paint(im, {p for p in ell(16, 19, 8, 8) if (p[0] + p[1]) % 3 == 0}, '#58aeb0')
    for k in range(6):                                                                # the spokes
        t = k * math.pi / 3 + .3
        paint(im, stroke([(16, 19), (16 + math.cos(t) * 11, 19 + math.sin(t) * 11)], .9), GOLD)
    shade(im, ell(16, 19, 3.4, 3.4), '#3fb4e0', '#c4f4ff', '#1c6a9a')                  # the blue stone in its middle
    shade(im, stroke([(16, 24), (25, 30)], 1.2), GOLD_L, '#fff2b0', GOLD_D)            # the crank, a pale knob
    shade(im, ell(26, 31, 3, 3), '#f4ead0', '#ffffff', '#b8a888')
    return fit(outline(im))[0]


def subject(cid):
    """A find alone, out of its 48x36 card picture: what was drawn as a sprite after the backdrop."""
    if cid in _cuts:
        return _cuts[cid]
    if cid == 'golden_reel':
        _cuts[cid] = reel()
        return _cuts[cid]
    layers, keep, real = [], {}, sprite.Sprite.onto

    def onto(self, scene, dx=0, dy=0):
        if scene.w == 48:
            layers.append((scene, {(x + dx, y + dy) for y in range(self.img.h) for x in range(self.img.w)
                                   if self.img.p[y][x][3] and 0 <= x + dx < 48 and 0 <= y + dy < 36}))
        return real(self, scene, dx, dy)
    sprite.Sprite.onto = onto
    for n in ('found', 'water', 'earth', 'air', 'fire', 'neutral'):
        f = keep[n] = getattr(scenes, n)

        def fresh(*a, _f=f, **k):
            r = _f(*a, **k)
            layers.clear()
            return r
        setattr(scenes, n, fresh)
    try:
        img = ART[cid]()
    finally:
        sprite.Sprite.onto = real
        for n, f in keep.items():
            setattr(scenes, n, f)
    mine = [p for s, p in layers if s is img]
    pts = max(mine, key=len) if cid in ONE_LAYER else set().union(*mine)
    if cid == 'glacier_pike':
        pts = {(x, y) for x, y in pts if y > 5}                                     # (the ice over it stays on the card)
    if cid == 'ember_trout':
        pts = {(x, y) for x, y in pts if not (x < 12 and y > 21)}                       # (the hook stays on the card)
    if cid == 'meteorite_fragment':
        low = max(y for x, y in pts)
        pts = {(x, y) for x, y in pts if y < low - 4}                                  # (nor the pit it lies in)
    if cid == 'moonbloom':
        pts = {(x, y) for x, y in pts if y < 30 or 21 < x < 27}
    parts, todo = [], set(pts)
    while todo:
        st = [todo.pop()]
        c = set(st)
        while st:
            x, y = st.pop()
            for q in ((x + a, y + b) for a in (-1, 0, 1) for b in (-1, 0, 1)):
                if q in todo:
                    todo.discard(q)
                    c.add(q)
                    st.append(q)
        parts.append(c)
    most = max(len(c) for c in parts)
    im = Img(48, 36)
    for c in parts:
        if len(c) > (.35 if cid != 'moonbloom' else .02) * most:
            for x, y in c:
                im.p[y][x] = img.p[y][x]
    _cuts[cid] = fit(im)[0]
    return _cuts[cid]


def shrink(im, k, line=D):
    """`im` at `k` its size: every pixel the commonest colour of what it covers, its old rim left out, a new one drawn."""
    w, h = max(1, round(im.w * k)), max(1, round(im.h * k))
    dark, out = col(D), Img(w + 2, h + 2)
    for y in range(h):
        for x in range(w):
            ax, bx, ay, by = x / k, (x + 1) / k, y / k, (y + 1) / k
            count, all_, inked = {}, 0, 0
            for sy in range(int(ay), min(im.h, math.ceil(by))):
                for sx in range(int(ax), min(im.w, math.ceil(bx))):
                    a = (min(sx + 1, bx) - max(sx, ax)) * (min(sy + 1, by) - max(sy, ay))
                    if a <= 0:
                        continue
                    all_ += a
                    c = im.p[sy][sx]
                    if not c[3] or (c == dark and any(not im.get(sx + i, sy + j)[3] for i, j in ((1, 0), (-1, 0), (0, 1), (0, -1)))):
                        continue
                    inked += a
                    count[c] = count.get(c, 0) + a * (1.25 if c == dark else 1)
            if count and inked >= .42 * all_:
                out.p[y + 1][x + 1] = max(count, key=count.get)
    return fit(outline(out, line) if line else out)[0]


def small(cid, k=.5):
    return shrink(subject(cid), k)


def solid(im):
    return {(x, y) for y in range(im.h) for x in range(im.w) if im.p[y][x][3]}


def ghost(im, ink='#2a2c50', inside=60, rim=130):
    """The faint shape of a find that is not here yet."""
    pts = solid(im)
    out = Img(im.w, im.h)
    around = set().union(*(edge(pts, *d) for d in ((1, 0), (-1, 0), (0, 1), (0, -1))))
    for x, y in pts:
        out.p[y][x] = hx(ink, inside) if (x, y) not in around else hx(ink, rim)
    return out


def mixin(im, pts, c, k):
    for x, y in pts:
        if 0 <= x < im.w and 0 <= y < im.h and im.p[y][x][3]:
            im.p[y][x] = blend(im.p[y][x], c, k)


def pool(im, cx, cy, rx, ry, c, k, only=None):
    """Light lying on what is painted: strongest in the middle."""
    for x, y in ell(cx, cy, rx, ry):
        if 0 <= x < im.w and 0 <= y < im.h and im.p[y][x][3] and (only is None or (x, y) in only):
            d = math.sqrt(((x + .5 - cx) / rx) ** 2 + ((y + .5 - cy) / ry) ** 2)
            im.p[y][x] = blend(im.p[y][x], c, k * (1 - d * d))


# ------------------------------------------------------------------ the props, one function each
def tube(im, x0, x1, y0, y1, tones):
    """An upright round thing: tones from its left rim to its right."""
    n = x1 - x0 + 1
    for x in range(x0, x1 + 1):
        paint(im, rect(x, y0, x, y1), tones[min(len(tones) - 1, (x - x0) * len(tones) // n)])


def column(h=104):
    """A fluted marble column with a gilded capital, its round foot on a square slab."""
    im = Img(24, h + 4)
    c = (MAR_L, MAR_L, MAR, MAR_L, MAR, MAR, MAR_D, MAR, MAR_D, MAR_D, MAR_DD, MAR_D)
    top, foot = 15, h - 12
    for y in range(top, foot + 1):
        for i in range(12):
            im.put(6 + i, y, c[i])
    for i in (2, 5, 8):                                                             # the flutes: a dark line, round at both ends
        paint(im, rect(6 + i, top + 4, 6 + i, foot - 4), (MAR_D, MAR_D, MAR_DD)[(2, 5, 8).index(i)])
    for y in (top, top + 1):                                                       # the capital's shadow on the shaft
        mixin(im, rect(6, y, 17, y), '#5a4a3a', .35)
    # the capital: a collar, leaves, two scrolls, a slab
    paint(im, rect(6, 13, 17, 14), GOLD)
    paint(im, rect(6, 14, 17, 14), GOLD_D)
    shade(im, poly([(6, 13), (18, 13), (20, 7), (4, 7)]), MAR, MAR_L, MAR_D)
    for x in (8, 12, 15):
        paint(im, {(x, 12), (x, 11), (x - 1, 10), (x + 1, 10), (x, 9)}, GOLD_D)
        paint(im, {(x, 10), (x, 11)}, GOLD)
    for cx in (4, 20):
        shade(im, ell(cx, 8, 3, 3), GOLD, GOLD_L, GOLD_D)
        im.put(int(cx) - (cx > 10), 8, GOLD_D)
    shade(im, rect(2, 2, 21, 5), MAR, MAR_L, MAR_D)
    paint(im, rect(2, 5, 21, 5), MAR_DD)
    # the foot: two rings, a slab with its top showing
    shade(im, rect(5, foot + 1, 18, foot + 3), MAR, MAR_L, MAR_D)
    paint(im, rect(6, foot + 4, 17, foot + 4), MAR_DD)
    shade(im, rect(4, foot + 5, 19, foot + 7), MAR, MAR_L, MAR_D)
    paint(im, rect(2, foot + 8, 21, foot + 9), MAR_L)
    paint(im, rect(2, foot + 10, 21, foot + 13), MAR_D)
    paint(im, rect(2, foot + 10, 2, foot + 13), MAR)
    return outline(im)


def swimmers(river, w, h, tones):
    """The thirty fish of one half, the schools first: (fish, is it one of the large ones?, picture, left, top)."""
    out = []
    for x0, y0, across, down, right, skew, rows in (SHOALS_RIVER if river else SHOALS_LAKE):
        for r, row in enumerate(rows.split('|')):
            for c, cid in enumerate(row.split()):
                if cid == '.':
                    continue
                grid = SHAPES[KIN[cid]]
                y = round(y0 + r * down + (c % 2) * 1.6)
                x = round(x0 + c * across + (r * skew if skew < 0 else (r % 2) * skew))
                water = tones[max(0, min(len(tones) - 1, int(y / h * len(tones))))]
                hi, lo, fin = (blend(water, '#f4fffa', .72), blend(water, '#d8fff6', .38), blend(water, '#eafff8', .5)) if y > h * .3 else \
                              (blend(water, '#17406e', .74), blend(water, '#17406e', .5), blend(water, '#17406e', .6))
                pic = Img(len(grid[0]), len(grid))
                for j, line in enumerate(grid):
                    for i, ch in enumerate(line):
                        if ch != '.':
                            pic.put(i, j, {'#': hi, 'o': lo, '-': fin}[ch])
                out.append((cid, False, flip(pic) if right else pic, x, y - pic.h // 2))
    for cid, (cx, cy, k, turned) in (SWIM_RIVER if river else SWIM_LAKE).items():
        pic = shrink(subject(cid), k)
        pic = flip(pic) if turned else pic
        out.append((cid, True, pic, round(cx - pic.w / 2), round(cy - pic.h / 2)))
    return out


def tank(w, h, river=False, given=None, lit=False, seed=11):
    """One half of the aquarium: its water, what grows in it, the fish given and the faint shapes of those that are not."""
    im = Img(w, h)
    ids = ' '.join(RIVER if river else LAKE).split()
    gloom = 0 if lit else .2                                                          # (one light for any number of fish: each fish is its own picture in the game)
    tones = ('#8fe0e0', '#5cc4d2', '#3ca6c4', '#2d8ab4', '#24709e', '#1d5a88') if not river else \
            ('#a6ead2', '#74d0bc', '#50b4ac', '#3c9a9e', '#2f8090', '#26687e')
    if not lit:
        tones = [blend(c, '#16284e', gloom) for c in tones]
    for y in range(h):                                                              # the water, deeper and darker
        t = y / h * len(tones)
        i = int(t)
        for x in range(w):
            j = min(len(tones) - 1, i + (1 if (t - i) > .6 and (x + y) % 2 == 0 else 0))
            im.put(x, y, tones[j])
    r = lcg(seed)
    for _ in range(9):
        next(r)
    far = blend(tones[4], '#12264a', .32)
    heights = [0.0] * w
    for k in range(5):                                                              # rocks far off
        cx, rw, rh = w * (k + .3 + .5 * next(r)) / 5, 12 + next(r) * 14, 8 + next(r) * 20
        for x in range(w):
            d = abs(x - cx) / rw
            if d < 1:
                heights[x] = max(heights[x], rh * math.sqrt(1 - d * d))
    for x in range(w):
        for y in range(h - 6 - int(heights[x]), h):
            im.put(x, y, far if (x * 3 + y * 5) % 11 else blend(far, tones[3], .4))
    if lit:                                                                         # shafts of light from above
        for k, (sx, sw) in enumerate(((.12, 9), (.36, 6), (.6, 12), (.86, 7))):
            for y in range(h - 8):
                x = int(w * sx - y * .38)
                for i in range(sw + y // 12):
                    if 0 <= x + i < w:
                        im.p[y][x + i] = blend(im.p[y][x + i], '#f2ffe8', .24 * (1 - y / h))
    for x in range(w):                                                              # the bed
        top = h - 6 + round(math.sin(x * .13 + seed) * 1.4)
        sand, sand_l, sand_d = ('#d8c692', '#f0e2b4', '#b09c6a') if not river else ('#a8a48e', '#c8c4ac', '#7e7c6c')
        for y in range(top, h):
            c = sand_l if y == top else sand if (x * 7 + y * 3) % 9 else sand_d
            im.put(x, y, c if lit else blend(c, '#16284e', gloom))

    def dim(c):
        return c if lit else blend(c, '#16284e', gloom)
    if not river:                                                                   # weed in clumps, a sunken jar, a shell
        for cx, n, tall in ((12, 4, 20), (w - 18, 4, 14), (int(w * .56), 3, 13)):
            for k in range(n):
                x, t = cx + k * 3 - n, tall - (k * 11) % 13
                for j in range(t):
                    dx = round(math.sin(j * .28 + k) * 1.3)
                    im.put(x + dx, h - 4 - j, dim('#2f7c46'))
                    im.put(x + dx + 1, h - 4 - j, dim('#4da656' if j % 5 < 3 else '#74c86a'))
                    if j % 6 == 3 and j > 4:
                        im.put(x + dx + 2, h - 5 - j, dim('#74c86a'))
        jar = Img(22, 18)
        shade(jar, ell(10, 10, 7, 5.5), '#b06a3c', '#d8925c', '#7c4526', 2, 2)
        shade(jar, rect(16, 7, 18, 12), '#b06a3c', '#d8925c', '#7c4526')
        paint(jar, rect(19, 6, 19, 13), '#d8925c')
        paint(jar, rect(6, 8, 7, 12), '#e8c070')
        over(im, outline(_tint(jar, dim)), 16, h - 17)
    else:                                                                           # round river stones, a sunken branch, streaks of current
        for cx, rx, ry in ((12, 11, 7), (30, 7, 4.5), (w - 16, 13, 9), (w - 38, 7, 4), (int(w * .5), 9, 5)):
            s = Img(w, h)
            shade(s, {p for p in ell(cx, h - 4, rx, ry) if p[1] < h}, '#7c8a88', '#a8b6b0', '#56625f', 2, 2)
            paint(s, {(int(cx - rx * .3), int(h - 3 - ry * .7)), (int(cx - rx * .3) + 1, int(h - 3 - ry * .7))}, '#d4dcd2')
            mossy = {(x, y) for x, y in ell(cx, h - 4, rx, ry) if y < h - 3 - ry * .72 and (x * 3 + y) % 4}
            paint(s, mossy, '#6aa050')
            over(im, outline(_tint(s, dim)))
        log = Img(w, h)
        bx = int(w * .3)
        paint(log, stroke([(bx, h - 5), (bx + 14, h - 9), (bx + 25, h - 9)], 1.7), '#6e4a2c')
        paint(log, stroke([(bx + 14, h - 9), (bx + 18, h - 14)], 1.0), '#6e4a2c')
        paint(log, {(x, y) for x, y in edge(solid(log), 0, -1)}, '#9a7044')
        over(im, outline(_tint(log, dim)))
        for k in range(9):
            x, y, n = int(next(r) * (w - 24)), 8 + int(next(r) * (h - 30)), 8 + int(next(r) * 10)
            mixin(im, rect(x, y, x + n, y), '#ffffff', .2 if lit else .1)
    all_ = swimmers(river, w, h, tones)
    for cid, large, pic, x, y in all_:
        pts = {(a + x, b + y) for a, b in solid(pic)}
        if given is None or cid in given:
            if large:
                mixin(im, {(a + 2, b + 4) for a, b in pts}, '#123058', .16)
            over(im, pic, x, y)
        elif large:                                                                  # a large fish still missing: its shape, deep in the water
            mixin(im, pts, '#0e2450', .42)
            mixin(im, edge(pts, 0, -1) | edge(pts, -1, 0), '#bff0f4', .5)
            mixin(im, edge(pts, 0, 1) | edge(pts, 1, 0), '#bff0f4', .2)
    for x in range(w):                                                              # the surface, a bright line and its ripple
        paint(im, {(x, 0)}, dim('#f2fffa'))
        im.put(x, 1 + (1 if math.sin(x * .5) > .2 else 0), dim('#c4f4ee'))
    for bx, by in ((int(w * .16), 20), (int(w * .16) + 2, 13), (int(w * .16) - 1, 8), (int(w * .78), 30), (int(w * .78) + 1, 22), (int(w * .78) - 1, 12)):
        paint(im, {(bx, by)}, dim('#e4ffff'))
        paint(im, {(bx + 1, by + 1)}, dim('#9ae0ea'))
    return im


def _tint(im, fn):
    for row in im.p:
        for x, c in enumerate(row):
            if c[3]:
                row[x] = fn(c)
    return im


def glass(im, box):
    """The pane in front: slanting streaks of light."""
    x0, y0, x1, y1 = box
    for sx, sw, a in ((x0 + 18, 4, .2), (x0 + 25, 1, .26), (x1 - 40, 7, .15), (x1 - 30, 2, .24)):
        for y in range(y0 + 2, y1 - 5):
            for i in range(sw):
                x = sx + i - (y - y0) // 3
                if x0 <= x <= x1:
                    im.p[y][x] = blend(im.p[y][x], '#ffffff', a * (1 - (y - y0) / (y1 - y0)) + .02)


def aquarium(given=None, lit=(False, False)):
    """The back wall: a carved beam, the water behind glass, a marble ledge, columns before it. 292 wide, 104 high."""
    w, h = X1 - X0 + 1, BACK_FOOT - BACK_TOP + 1
    im = Img(w, h, MAR)
    wy0, wy1 = WATER[0] - BACK_TOP, WATER[1] - BACK_TOP
    # the beam over it: mouldings, a row of gold drops
    paint(im, rect(0, 0, w - 1, 1), MAR_L)
    paint(im, rect(0, 2, w - 1, 2), MAR_D)
    paint(im, rect(0, 3, w - 1, 7), MAR)
    for x in range(3, w, 7):
        paint(im, rect(x, 4, x + 3, 6), GOLD)
        paint(im, rect(x, 4, x + 3, 4) | rect(x, 4, x, 6), GOLD_L)
        paint(im, rect(x, 6, x + 3, 6), GOLD_D)
    paint(im, rect(0, 8, w - 1, 8), MAR_L)
    paint(im, rect(0, 9, w - 1, 9), MAR_D)
    paint(im, rect(0, 10, w - 1, 11), '#4a3a2c')
    paint(im, rect(0, 11, w - 1, 11), GOLD_D)
    mid = w // 2
    for river, a, b in ((False, 8, mid - 1), (True, mid, w - 9)):
        t = tank(b - a + 1, wy1 - wy0 + 1, river, given, lit[river], 11 if not river else 23)
        im.paste(t, a, wy0)
        glass(im, (a + (8 if river else 0), wy0, b - (0 if river else 8), wy1))
    paint(im, rect(0, wy1 + 1, w - 1, wy1 + 1), GOLD_L)                             # the bronze sill, the ledge, its face
    paint(im, rect(0, wy1 + 2, w - 1, wy1 + 2), GOLD_D)
    paint(im, rect(0, wy1 + 3, w - 1, wy1 + 5), MAR_L)
    paint(im, rect(0, wy1 + 6, w - 1, wy1 + 6), MAR_D)
    paint(im, rect(0, wy1 + 7, w - 1, h - 3), MAR)
    for x in range(14, w - 20, 30):                                                  # sunk panels in the face
        paint(im, rect(x, wy1 + 8, x + 23, h - 5), MAR_D)
        paint(im, rect(x + 1, wy1 + 9, x + 23, h - 5), MAR_L)
        paint(im, rect(x + 1, wy1 + 9, x + 22, h - 6), '#cfc4b0')
    paint(im, rect(0, h - 2, w - 1, h - 1), MAR_DD)
    for k, on in enumerate(lit):                                                     # a finished half throws its light on the ledge
        if on:
            mixin(im, rect(8 if not k else mid, wy1 + 3, mid - 1 if not k else w - 9, wy1 + 5), '#9ff0ea', .45)
    return im


def vault():
    """The glass roof seen over the wall's top: panes between gilded ribs, the sky in them."""
    w = ROOM[2] - ROOM[0] + 1
    im = Img(w, 26)

    def top(x):
        u = (x + .5 - w / 2) / (w / 2)
        return 21 - 19 * math.sqrt(max(0, 1 - u * u * .93)) + 2
    for x in range(w):
        t = top(x)
        for y in range(int(t), 25):
            k = (y - t) / 20
            c = blend('#7fc4ea', '#d6f0f6', min(1, k * 1.1))
            if math.sin(x * .07) * 3 + math.sin(x * .19) * 1.6 + 15 < y < 21:
                c = '#f8fcff'
            im.put(x, y, c)
    glassy = solid(im)
    for x in range(8, w, 1):                                                         # light caught by some panes
        for y in range(25):
            if (x, y) in glassy and (x + y) % 41 < 3:
                im.p[y][x] = blend(im.p[y][x], '#ffffff', .6)
    for k in range(-9, 10):                                                          # the ribs, fanning out
        a, b = w / 2 + k * 15.8, w / 2 + k * 17.6
        im_line = Img(w, 26)
        im_line.line(a, 0, b, 25, '#ffffff')
        for p in solid(im_line) & glassy:
            im.put(*p, GOLD_D)
            if (p[0] - 1, p[1]) in glassy:
                im.put(p[0] - 1, p[1], GOLD_L if k % 3 == 0 else GOLD)
    for x in range(w):                                                               # the hoop over it, a rail half way
        t = int(top(x))
        paint(im, {(x, t)}, GOLD_L)
        paint(im, {(x, t + 1)}, GOLD_D)
    return outline(im)


def _legs(im, xs, y0, y1):
    for x in xs:                                                                     # turned legs on brass feet
        shade(im, rect(x, y0, x + 4, y1 - 2), WOO, WOO_L, WOO_D)
        paint(im, rect(x - 1, y0 + 2, x + 5, y0 + 3), WOO_L)
        paint(im, rect(x - 1, y0 + 3, x + 5, y0 + 3), WOO_D)
        shade(im, rect(x, y1 - 1, x + 4, y1), GOLD, GOLD_L, GOLD_D)


SHELVES = (('pebble', 'sand', 'flint', 'clay', 'gravel'), ('cobblestone', 'lichen', 'coal', 'salt_crystals'), ('copper_ore', 'tin_ore', 'iron_ore'))
STONE_W = {'pebble': 11, 'flint': 12, 'gravel': 13, 'cobblestone': 13, 'lichen': 12, 'coal': 13, 'salt_crystals': 15, 'copper_ore': 17, 'tin_ore': 15, 'iron_ore': 17}


def dish(cid):
    """Sand or clay, heaped in a small round dish of glass."""
    im = Img(15, 13)                                                                   # (15 wide with its rim)
    c, l, d = ('#e2bc72', '#fbe6ae', '#b98c48') if cid == 'sand' else ('#b9593a', '#e08a62', '#7e3622')
    paint(im, ell(7.5, 8.2, 6.2, 3.6), '#8fb8c4')                                      # the glass, light through it at its foot
    paint(im, {p for p in ell(7.5, 8.2, 6.2, 3.6) if p[1] > 9}, '#b9dde2')
    paint(im, ell(7.5, 6.4, 6.2, 2.4), '#eafcff')
    paint(im, ell(7.5, 6.6, 5.2, 1.6), d)
    heap = poly([(3, 8), (6, 4), (8, 3), (9, 4), (12, 8)]) if cid == 'sand' else poly([(3, 8), (4, 5), (6, 3), (10, 3), (12, 6), (12, 8)])
    shade(im, heap, c, l, d, 2, 2)
    paint(im, {(3, 10), (4, 11)}, '#ffffff')
    return fit(outline(im, '#33241f'))[0]


def stone(cid):
    """One stone of the desk; the black ones get a blue-grey side to the light, so that they are more than a dark lump."""
    if cid in ('sand', 'clay'):
        return dish(cid)
    s = subject(cid)
    pic = shrink(s, (STONE_W[cid] - 2) / s.w)
    if cid in ('coal', 'flint', 'gravel'):
        pts = solid(pic)
        inner = {(x, y) for x, y in pts if all((x + a, y + b) in pts for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1)))}
        for x, y in inner:
            if (x - 1, y - 1) not in inner or (x, y - 1) not in inner:
                pic.put(x, y, '#a9b9d0')
            elif (x - 2, y - 2) not in inner:
                pic.put(x, y, '#6b7a94')
    return pic


def stone_desk(given=None, lit=False):
    """The stones and ores: a sloping case of glass and dark wood. In it three steps covered in cream felt, the stones standing on them,
    the largest in front; a shallow hollow in the felt where one is missing. Two brass lamps bent over it."""
    w, h = 82, 88
    im = Img(w, h)
    far, near = 15, 63
    mid = w / 2

    def half(y, a=32, b=39):                                                         # half as wide as the case at that row
        return a + (b - a) * (y - far) / (near - far)
    _legs(im, (5, w - 10), near + 10, h - 2)
    paint(im, rect(10, h - 8, w - 11, h - 7), WOO_D)                                  # a rail between the legs
    paint(im, rect(10, h - 9, w - 11, h - 9), WOO)
    shade(im, rect(2, near + 2, w - 3, near + 12), WOO, WOO_L, WOO_D)                  # the front board, its drawer, a brass pull
    paint(im, rect(2, near + 2, w - 3, near + 2), WOO_D)
    paint(im, rect(7, near + 4, w - 8, near + 10), WOO_D)
    paint(im, rect(8, near + 5, w - 8, near + 10), WOO_L)
    paint(im, rect(8, near + 5, w - 9, near + 9), '#7a3c29')
    shade(im, rect(w // 2 - 4, near + 5, w // 2 + 3, near + 8), GOLD, GOLD_L, GOLD_D)
    paint(im, rect(w // 2 - 2, near + 7, w // 2 + 1, near + 7), '#5c3d0a')
    case = {(x, y) for y in range(far, near) for x in range(w) if abs(x + .5 - mid) <= half(y)}
    bed = {(x, y) for x, y in case if far + 4 <= y <= near - 4 and abs(x + .5 - mid) <= half(y) - 4}
    paint(im, case, WOO)
    for x, y in case - bed:
        if y < far + 4:                                                              # the far rail, lit from above
            c = '#c98a62' if y == far else '#a8603f' if y < far + 3 else WOO_D
        elif y > near - 4:                                                           # the near rail
            c = '#a8603f' if y == near - 3 else WOO_L if y == near - 2 else WOO
        elif x < mid:                                                                # the left rail is light, the right one in shade
            e = x + .5 - (mid - half(y))
            c = '#b87050' if e < 1.3 else WOO_L if e < 3 else WOO_D
        else:
            e = mid + half(y) - x - .5
            c = WOO_D if e < 1.3 else '#58291c'
        im.put(x, y, c)
    F, F_L, F_D, F_DD = ('#f0e2c2', '#fffbea', '#c9b48c', '#8d7650') if lit else ('#d3c7b2', '#eee6d4', '#a89a84', '#73675a')
    paint(im, bed, F)
    lips = (far + 15, far + 29)                                                        # the rows where a step ends
    tops = (far + 4, lips[0] + 4, lips[1] + 4)
    for n, t in enumerate(tops):                                                      # each step lies in the shade of what is over it
        mixin(im, {p for p in bed if t <= p[1] < t + 2}, F_DD, .42)
        mixin(im, {p for p in bed if p[1] == t + 2 and sum(p) % 2}, F_DD, .3)
    for y in lips:                                                                    # the step's lit edge, its front
        paint(im, {p for p in bed if p[1] == y}, F_L)
        paint(im, {p for p in bed if p[1] == y + 1}, F_D)
        paint(im, {p for p in bed if p[1] in (y + 2, y + 3)}, F_DD)
    paint(im, {p for p in bed if (p[0] - 1, p[1]) not in bed}, F_D)                    # the left rail's shade
    if lit:
        for lx in (mid - 18, mid + 18):
            pool(im, lx, far + 12, 17, 17, '#ffe08c', .5, bed)
    feet = (lips[0] - 3, lips[1] - 3, near - 6)
    for n, row in enumerate(SHELVES):
        pics = [stone(c) for c in row]
        y = feet[n]
        room_w = 2 * (half(y) - 5)
        gap = (room_w - sum(p.w for p in pics)) / (len(pics))
        x = mid - room_w / 2 + gap / 2
        for k, (cid, pic) in enumerate(zip(row, pics)):
            low = y + (1 if k % 2 else 0) - (1 if n == 2 and k == 1 else 0)               # (not all on one line)
            cx = x + pic.w / 2
            if given is None or cid in given:
                mixin(im, ell(cx + 1.2, low + .6, pic.w / 2 + .6, 1.9) & bed, '#4a3a28', .6)
                over(im, pic, round(x), low - pic.h + 1)
            else:                                                                    # a hollow: its upper side dark, its lower rim in the light
                rx, ry = min(6, max(4.6, pic.w / 2 - .6)), 2.5
                hollow = ell(round(cx), low - 2, rx, ry)
                paint(im, {(a, b + 1) for a, b in edge(hollow, 0, 1)}, F_L)
                paint(im, hollow, F_D)
                paint(im, {p for p in hollow if p[1] <= low - 4 or (p[1] == low - 3 and p[0] < cx + rx - 3)}, F_DD)
            x += pic.w + gap
    for sx, sw, a in ((34, 4, .2), (41, 1, .3), (74, 3, .16)):                         # light on the glass
        for y in range(far + 4, near - 3):
            for i in range(sw):
                p = (sx + i - (y - far) // 2, y)
                if p in bed:
                    im.p[p[1]][p[0]] = blend(im.p[p[1]][p[0]], '#ffffff', a * (1 - (y - far) / 60))
    paint(im, {p for p in bed if p[1] == near - 4}, '#cdeef2')                         # the glass's near edge, a brass strip under it
    paint(im, rect(2, near, w - 3, near), GOLD_L)
    paint(im, rect(2, near + 1, w - 3, near + 1), GOLD_D)
    im = outline(im)
    for lx, d in ((14, 1), (w - 15, -1)):                                             # the lamps: a foot on the far rail, an arm bent forward, a shade
        lamp = Img(w, h)
        paint(lamp, rect(lx - 1, far, lx + 1, far + 1), GOLD_D)
        paint(lamp, stroke([(lx + .5, far), (lx + .5, 6), (lx + d * 2 + .5, 3), (lx + d * 6 + .5, 3), (lx + d * 8 + .5, 6)], .7), GOLD)
        paint(lamp, {(lx, y) for y in range(5, far)} | {(lx + d * k, 2) for k in range(3, 6)}, GOLD_L)
        sx = lx + d * 9
        shape = poly([(sx - 1.5, 6), (sx + 2.5, 6), (sx + 6, 12), (sx - 5, 12)])
        shade(lamp, shape, GOLD, GOLD_L, GOLD_D, 1, 2)
        paint(lamp, rect(sx - 4, 12, sx + 4, 12), '#fffbe0' if lit else '#7a683e')
        paint(lamp, rect(sx - 2, 13, sx + 2, 13), '#ffe27a' if lit else '#4a3a20')
        over(im, outline(lamp))
    return im


def gem_case(given=None, lit=False):
    """The gems: a tall glass case on night-blue marble. Through its glass top one sees its velvet back; three deep shelves,
    the cut stones the largest, in front."""
    w, h = 80, 84
    im = Img(w, h)
    top, foot = 12, 68                                                               # the glass top's near edge, the glass's foot
    V, V_L, V_D = ('#4a2c68', '#6d4590', '#2e1a46') if lit else ('#33254e', '#453464', '#221836')
    back = rect(4, 2, w - 5, foot - 1)
    roof = poly([(10, 2), (w - 10, 2), (w - 4, top), (4, top)])
    hole = rect(5, top, w - 6, foot - 1)                                             # what one looks into: a left and a right wall, the back between
    wall = rect(10, 4, w - 11, foot - 1)
    paint(im, roof | hole, V_D)
    paint(im, wall, V)
    paint(im, {(x, y) for x, y in wall if x % 10 == 0}, V_D)                          # velvet in folds
    paint(im, {(x, y) for x, y in wall if x % 10 == 1}, V_L if lit else V)
    paint(im, {(x, y) for x, y in hole if x < 10}, V_L)                               # the left wall catches the light, the right one is dark
    paint(im, {(9, y) for y in range(top, foot)}, V_D)
    paint(im, {(x, y) for x, y in hole if x > w - 11}, '#1d1030' if lit else '#181026')
    shelves = ((4, 25, 16), (3, 43, 22), (3, 64, 22))                                # how many stones, the row they stand on, how far apart
    T_, T_L, T_D = ('#9a72bc', '#c29ade', '#6f4a90') if lit else ('#5c4a7c', '#76649a', '#42325e')
    for n, (count, y, apart) in enumerate(shelves):
        tread = poly([(10, y - 2), (w - 10, y - 2), (w - 5, y + 2), (5, y + 2)])          # its top, 4 px deep
        paint(im, tread, T_)
        paint(im, {p for p in tread if p[1] == y - 2}, T_D)
        paint(im, {p for p in tread if p[1] == y + 1}, T_L)
        paint(im, rect(5, y + 2, w - 6, y + 2), GOLD_L if lit else '#a88838')            # its gold lip, the dark under it
        paint(im, rect(5, y + 3, w - 6, y + 3), GOLD_D if lit else '#5e4818')
        if n < 2:
            mixin(im, rect(5, y + 4, w - 6, y + 5), '#12081e', .5)
    if lit:
        for count, y, apart in shelves:                                              # a little lamp behind each stone
            for k in range(count):
                pool(im, w / 2 + (k - (count - 1) / 2) * apart, y - 7, 8, 8, '#ffcf8a', .42, wall)
    order = [GEMS[0:4], GEMS[4:7], GEMS[7:10]]
    for n, (count, y, apart) in enumerate(shelves):
        long_, tall = ((12.6, 10), (15, 12.5), (18, 14))[n]
        for k, cid in enumerate(order[n]):
            cx = w / 2 + (k - (count - 1) / 2) * apart
            pic = small(cid, min(long_ / subject(cid).w, tall / subject(cid).h))
            x, y0 = round(cx - pic.w / 2), y + 1 - pic.h
            if given is None or cid in given:
                mixin(im, ell(cx + 1, y + .2, pic.w / 2 + .5, 1.7), '#1a0e28', .62)
                over(im, pic, x, y0)
                if lit and n == 2:                                                    # the cut stones throw sparks
                    for a, b in ((x + 3, y0 + 2), (x + pic.w - 4, y0 + 4)):
                        im.put(a, b, '#ffffff')
            else:
                over(im, ghost(pic, '#c4aef0', 44, 120), x, y0)
    for sx, sw, a in ((26, 4, .2), (32, 1, .3), (70, 3, .14)):                         # the glass in front
        for y in range(top + 1, foot):
            for i in range(sw):
                p = (sx + i - (y - top) // 3, y)
                if p in hole:
                    im.p[p[1]][p[0]] = blend(im.p[p[1]][p[0]], '#ffffff', a * (1 - (y - top) / 80))
    mixin(im, roof, '#7fb4d4', .16)                                                    # the glass on top: see-through, one broken streak on it
    for y in range(4, top - 1):
        for x in range(w):
            u = x + (y - 4) * 1.6
            if (24 <= u < 33 and y != 7) or 36 <= u < 38:
                im.p[y][x] = blend(im.p[y][x], '#e8fbff', .62)
    paint(im, rect(10, 2, w - 11, 2), GOLD)                                             # gold: the far rail, the two that run towards us, the near one
    paint(im, rect(11, 3, w - 12, 3), GOLD_D)
    for y in range(3, top):
        x = 10 - round((y - 2) * 6 / (top - 2))
        paint(im, {(x, y), (x + 1, y)}, GOLD_L)
        paint(im, {(w - 1 - x, y), (w - 2 - x, y)}, GOLD_D)
    paint(im, rect(3, top, w - 4, top), '#fff0b0')
    paint(im, rect(3, top + 1, w - 4, top + 1), GOLD)
    paint(im, rect(4, top + 2, w - 5, top + 2), '#12081e')
    paint(im, rect(3, top + 1, 3, foot - 1), GOLD_L)
    paint(im, rect(4, top + 2, 4, foot - 1), GOLD)
    paint(im, rect(w - 5, top + 2, w - 5, foot - 1), GOLD)
    paint(im, rect(w - 4, top + 1, w - 4, foot - 1), GOLD_D)
    paint(im, rect(1, foot, w - 2, foot), GOLD_L)                                      # the base: a gold sill, blue marble, a step
    paint(im, rect(1, foot + 1, w - 2, foot + 1), GOLD_D)
    shade(im, rect(3, foot + 2, w - 4, h - 5), NAV, NAV_L, NAV_D)
    for x, y in ((9, foot + 5), (22, foot + 8), (54, foot + 4), (67, foot + 7)):        # veins in it
        paint(im, {(x, y), (x + 1, y), (x + 2, y + 1), (x + 3, y + 1), (x + 4, y + 2)}, NAV_L)
    shade(im, rect(w // 2 - 4, foot + 5, w // 2 + 3, foot + 8), GOLD, GOLD_L, GOLD_D)
    paint(im, rect(1, h - 4, w - 2, h - 4), NAV_L)
    paint(im, rect(1, h - 3, w - 2, h - 2), NAV_D)
    return outline(im)


BONES = ('legs', 'hips', 'tail', 'ribs', 'arms', 'neck', 'wings', 'skull')            # in the order the keeper puts them up


def skeleton(have=8):
    """A dragon's bones on a slab of white marble. What is not put up yet shows as the iron mount that will carry it: a bent rod, hoops for the ribs."""
    w, h = 122, 100
    DX, DY = 4, 8                                                                     # (the bones were drawn for a smaller picture)
    out = Img(w, h)
    slab = poly([(20, 72), (102, 72), (111, 80), (111, 89), (11, 89), (11, 80)])
    paint(out, slab, '#fffaf0')
    paint(out, edge(slab, 0, -1) | edge(slab, -1, -1), '#ffffff')
    bed = poly([(24, 75), (98, 75), (105, 81), (105, 86), (17, 86), (17, 81)])
    paint(out, {(x + 1, y + 1) for x, y in bed}, '#ffffff')
    paint(out, {(x - 1, y - 1) for x, y in bed} | {(x, y - 1) for x, y in bed}, MAR_D)
    paint(out, bed, '#c2a870')
    paint(out, {p for p in bed if (p[0] * 7 + p[1] * 11) % 13 == 0}, '#dcc690')
    paint(out, {p for p in bed if (p[0] * 5 + p[1] * 3) % 17 == 0}, '#a08450')
    paint(out, edge(bed, 0, -1) | edge(bed, -1, 0), '#8a7048')
    paint(out, {p for p in bed if (p[0], p[1] - 2) not in bed and (p[0], p[1] - 1) in bed and sum(p) % 2}, '#a08450')
    front = rect(11, 89, 110, 95)                                                     # its front a step darker, the right end in shade
    paint(out, front, '#d6cab6')
    paint(out, rect(11, 89, 110, 89), MAR_D)
    paint(out, rect(11, 90, 11, 95), MAR_L)
    paint(out, rect(108, 89, 110, 95), MAR_D)
    for x in (17, 79):                                                                # two sunk panels beside the plate
        paint(out, rect(x, 91, x + 25, 94), MAR_D)
        paint(out, rect(x + 1, 92, x + 25, 94), MAR_L)
        paint(out, rect(x + 1, 92, x + 24, 93), '#cbbfa9')
    shade(out, rect(52, 90, 69, 94), GOLD, GOLD_L, GOLD_D)
    paint(out, rect(55, 92, 66, 92), GOLD_D)
    paint(out, rect(8, 96, 113, 96), '#fffaf0')                                        # the step at its foot
    paint(out, rect(8, 97, 113, 98), MAR_D)
    paint(out, rect(8, 97, 9, 98), MAR)
    paint(out, rect(110, 97, 113, 98), MAR_DD)
    base = solid(out)
    out = outline(out)

    parts = {k: [] for k in BONES}                                                    # part -> [(pixels, how far behind: 0 near, 1, 2)]

    def at(p):
        return p[0] + DX, p[1] + DY

    def bone(part, pts, r=1.3, back=0):
        """A long bone, thicker at its ends."""
        pts = [at(p) for p in pts]
        s = stroke(pts, r)
        for p in (pts[0], pts[-1]):
            s |= ell(p[0] + .5, p[1] + .5, r + .7, r + .7)
        parts[part].append((s, back))

    def finger(pts, r0, r1, back=0):
        """A wing's finger: a bow that grows thinner, a knuckle in its middle."""
        s, (a, b, c) = set(), pts
        for i in range(61):
            t = i / 60
            x = (1 - t) ** 2 * a[0] + 2 * t * (1 - t) * b[0] + t * t * c[0]
            y = (1 - t) ** 2 * a[1] + 2 * t * (1 - t) * b[1] + t * t * c[1]
            r = r0 + (r1 - r0) * t + (.45 if abs(t - .46) < .03 else 0)
            s |= ell(x, y, r, r) or {(int(x), int(y))}
        parts['wings'].append((s, back))

    def spine(part, pts, r0, r1, every=4.0, up=2.5):
        """Vertebrae along a line, each with its little spike."""
        pts = [at(p) for p in pts]
        line = []
        for (ax, ay), (bx, by) in zip(pts, pts[1:]):
            n = max(1, int(math.hypot(bx - ax, by - ay) * 4))
            line += [(ax + (bx - ax) * i / n, ay + (by - ay) * i / n) for i in range(n)]
        line.append(pts[-1])
        last, total = None, len(line)
        for i, (x, y) in enumerate(line):
            if last is None or math.hypot(x - last[0], y - last[1]) >= every:
                r = r0 + (r1 - r0) * i / total
                nx, ny = line[min(total - 1, i + 3)]
                px_, py = line[max(0, i - 3)]
                d = math.hypot(nx - px_, ny - py) or 1
                ox, oy = (ny - py) / d, -(nx - px_) / d
                if oy > 0:
                    ox, oy = -ox, -oy
                parts[part].append((ell(x, y, r, r) | stroke([(x, y), (x + ox * (r + up * r / 2), y + oy * (r + up * r / 2))], .55), 0))
                last = (x, y)

    TAIL = [(43, 35), (34, 37), (25, 36), (16, 31), (9, 24), (4, 15)]
    BACK = [(58, 34), (66, 33), (74, 31), (80, 28)]
    NECK = [(82, 27), (87, 24), (91, 20), (95, 17)]
    bone('legs', [(49, 38), (43, 50)], 1.6, 1)                                         # the far leg, the near leg
    bone('legs', [(43, 50), (40, 60)], 1.2, 1)
    bone('legs', [(40, 60), (42, 69)], 1.0, 1)
    for t in ((48, 70), (46, 72)):
        bone('legs', [(42, 69), t], .6, 1)
    bone('legs', [(52, 39), (60, 51)], 2.0)
    bone('legs', [(60, 51), (53, 62)], 1.5)
    bone('legs', [(53, 62), (56, 71)], 1.2)
    for t in ((65, 72), (62, 74), (51, 73)):
        bone('legs', [(56, 71), t], .8)
    shape = poly([at(p) for p in ((43, 33), (50, 30), (58, 33), (57, 40), (52, 42), (49, 49), (46, 48), (47, 40), (42, 38))])
    parts['hips'].append((shape - ell(51.5 + DX, 37 + DY, 1.8, 1.6), 0))
    spine('tail', TAIL, 2.1, .9, 3.9)
    spine('ribs', BACK, 2.1, 2.1, 4.2)
    hoops = []
    for k, (x, deep) in enumerate(((61, 11), (66, 15), (71, 17), (76, 15))):           # the ribs, each a bow
        y = 34 - k * .7
        bow = [at(p) for p in ((x, y), (x - 3.2, y + deep * .35), (x - 2.6, y + deep * .7), (x + 1.6, y + deep))]
        hoops.append(bow)
        parts['ribs'].append((stroke(bow, .72), 0))
    parts['ribs'].append((stroke([at(p) for p in ((62, 46), (70, 50), (78, 46))], .8), 0))   # the breastbone
    bone('arms', [(79, 34), (84, 42)], 1.1)
    bone('arms', [(84, 42), (91, 41)], .9)
    for t in ((94, 43), (93, 45), (95, 40)):
        bone('arms', [(91, 41), t], .4)
    spine('neck', NECK, 2.0, 1.7, 3.9)
    # the wings, raised and spread: upper arm, elbow, forearm, a claw on the wrist, four long fingers. The near one to the left, the far one behind the neck to the right
    NEAR = [(78, 37), (64, 28), (72, 8)]
    FAR = [(85, 35), (79, 25), (84, 13)]
    for (s_, e, wr), tips, back in ((FAR, ((98, 1), (113, 3), (119, 12)), 2),
                                    (NEAR, ((40, 2), (24, 9), (21, 22), (37, 33)), 0)):
        for tip in tips:
            lift = 1.5 if back or tip[1] > 20 else 4
            finger((wr, ((wr[0] + tip[0]) / 2, (wr[1] + tip[1]) / 2 - lift), tip), 1.15 if not back else .95, .55, back)
        for a, b, r in ((s_, e, 1.75), (e, wr, 1.35)):
            s = stroke([a, b], r - (.45 if back else 0))
            for p in (a, b):
                s |= ell(p[0], p[1], r + .75 - (.4 if back else 0), r + .75 - (.4 if back else 0))
            parts['wings'].append((s, back))
        d = 1 if not back else -1
        parts['wings'].append((poly([(wr[0] - 1 * d, wr[1] - 1), (wr[0] + 5 * d, wr[1] - 5.5), (wr[0] + 2 * d, wr[1] + 2)]) if d > 0 else
                               poly([(wr[0] + 1, wr[1] - 1), (wr[0] - 4, wr[1] - 5), (wr[0] - 2, wr[1] + 2)]), back))
    hx_, hy = 8, 17                                                                   # the skull, held low and forward
    head = {(x + hx_, y + hy) for x, y in poly([(86, 7), (89, 3), (96, 2), (103, 5), (110, 9), (110, 13), (101, 13.6), (95, 14), (91, 14), (87, 12)])}
    eye = {(x + hx_, y + hy) for x, y in ell(94, 8, 2.1, 2.0) | {(105, 9), (104, 9), (90, 9)}}
    parts['skull'].append((head - eye, 0))
    parts['skull'].append((stroke([(x + hx_, y + hy) for x, y in ((89, 14), (94, 18), (101, 19.5), (107, 18))], 1.25), 0))
    parts['skull'].append((stroke([(x + hx_, y + hy) for x, y in ((89, 5), (84, 2), (80, 2.5))], 1.0), 0))
    teeth = {(x + hx_, y + hy) for x, y in {(x, 14) for x in (99, 102, 105, 108)} | {(108, 15), (102, 15)} | {(x, 17) for x in (100, 104, 106)}}

    # ---- the iron mount
    IR, IR_L, IR_D, INK = '#4d5268', '#a9b1c8', '#363a4c', '#1c1c28'

    def rod(lines, r=.95):
        one = Img(w, h)
        s = set().union(*(stroke(p, r) for p in lines))
        paint(one, s, IR)
        paint(one, edge(s, 0, -1) | edge(s, -1, 0), IR_L)
        paint(one, (edge(s, 0, 1) | edge(s, 1, 0)) - edge(s, 0, -1) - edge(s, -1, 0), IR_D)
        over(out, outline(one, INK))
    posts = (((35, 45), 'tail'), ((59, 46), 'hips'), ((79, 42), 'ribs'))
    for (x, y), k in posts:                                                           # three posts in the sand
        rod([[(x + .5, y), (x + .5, 82)]], .8)
        one = Img(w, h)
        shade(one, ell(x + .5, 82.5, 3, 1.5), IR, IR_L, IR_D)
        over(out, outline(one, INK))
    gone = set(BONES[have:])
    if 'wings' in gone:                                                                # one bent rod for each wing, a ring where its wrist will lie
        rod([FAR, [FAR[2], (98, 6), (112, 5)]], .7)
        rod([NEAR, [NEAR[2], (56, 4), (40, 3), (26, 8)]], .8)
    body = [at(p) for p in [(43, 35), (50, 34), (58, 34)]]
    rail = [([at(p) for p in TAIL], 'tail'), (body, 'hips'), ([at(p) for p in BACK], 'ribs'), ([at(p) for p in [BACK[-1]] + NECK], 'neck')]
    if 'ribs' in gone:
        rod(hoops, .6)
    for line, k in rail:
        if k in gone:
            rod([line], 1.05)
    if 'skull' in gone:                                                                # the bracket for the skull: a fork, open to the front
        rod([[(99, 25), (104, 23), (111, 24)], [(99, 25), (103, 30), (110, 31)]], .75)

    def brass(cx, cy, r=2.2):
        one = Img(w, h)
        shade(one, ell(cx + .5, cy + .5, r, r), GOLD, GOLD_L, GOLD_D)
        over(out, outline(one, '#33241f'))
    for k, spots in (('skull', ((99, 25),)), ('wings', (NEAR[2], NEAR[1], FAR[2]))):
        if k in gone:
            for p in spots:
                brass(*p, 1.9)
    for (x, y), k in posts:                                                           # the cradles, still open
        if k in gone:
            c = Img(w, h)
            paint(c, rect(x - 3, y - 3, x - 2, y - 1) | rect(x + 3, y - 3, x + 4, y - 1) | rect(x - 2, y, x + 3, y + 1) | rect(x, y + 2, x + 1, y + 3), GOLD)
            paint(c, rect(x - 3, y - 3, x - 3, y - 1) | rect(x + 3, y - 3, x + 3, y - 1) | {(x - 2, y), (x - 1, y)}, GOLD_L)
            paint(c, rect(x - 1, y + 1, x + 3, y + 1) | {(x + 1, y + 2), (x + 1, y + 3)}, GOLD_D)
            over(out, outline(c, '#33241f'))
    if not have:                                                                      # the first bones lie in the sand, waiting
        for (ax, ay), (bx, by), r in (((62, 84), (80, 78), 1.7), ((24, 80), (34, 84), 1.1)):
            one = Img(w, h)
            s = stroke([(ax, ay), (bx, by)], r)
            for px_, py in ((ax, ay), (bx, by)):
                s |= ell(px_ - 1, py - .8, r + .6, r + .5) | ell(px_ + 1.2, py + 1, r + .5, r + .5)
            mixin(out, {(x + 1, y + 2) for x, y in s} & bed, '#6a5434', .6)
            shade(one, s, BONE, BONE_L, BONE_D)
            over(out, outline(one, '#33241f'))
        one = Img(w, h)                                                               # and a great claw, half out of it
        claw = poly([(89, 85), (90, 78), (94, 74), (99, 72), (96, 77), (96, 85)])
        shade(one, claw, BONE, BONE_L, BONE_D, 1, 2)
        over(out, outline(one, '#33241f'))
        paint(out, rect(87, 85, 98, 86), '#c2a870')
        paint(out, {(88, 84), (89, 84), (97, 84), (91, 85), (94, 85), (98, 84)}, '#dcc690')
    for depth in (2, 1, 0):
        for k in ('legs', 'hips', 'tail', 'ribs', 'neck', 'wings', 'arms', 'skull'):
            if BONES.index(k) >= have:
                continue
            for s, b in parts[k]:
                if b != depth:
                    continue
                one = Img(w, h)
                shade(one, s, *((BONE, BONE_L, BONE_D), (BONE_D, BONE, BONE_DD), ('#9c8868', '#b8a480', '#6f5e48'))[b])
                over(out, outline(one, ('#33241f', '#3c302c', '#4a3e38')[b]))
    if have == 8:
        paint(out, {(x + hx_, y + hy) for x, y in ell(94, 8, 2.1, 2.0)}, '#33241f')
        paint(out, {(105 + hx_, 9 + hy), (104 + hx_, 9 + hy)}, '#5a4632')
        paint(out, teeth, BONE_L)
    return out


def _round_stand(im, cx, foot):
    """A taller round one: a disc, a fluted drum, two gold rings, a round step."""
    top = foot - 30
    paint(im, ell(cx, top + 6, 11, 4.2), MAR_D)
    paint(im, {p for p in ell(cx, top + 6, 11, 4.2) if p[0] < cx - 3}, MAR)
    shade(im, ell(cx, top + 4, 11, 4.2), '#fffaf0', '#ffffff', MAR_L)
    tones = (MAR_L, MAR_L, MAR, MAR_L, MAR_D, MAR_L, MAR, MAR_D, MAR, MAR_D, MAR_DD, MAR, MAR_D, MAR_DD, MAR_D, MAR_DD)
    low = foot - 5
    for k in range(16):
        x = cx - 8 + k
        sag = round(2 * math.sqrt(max(0, 1 - ((k - 7.5) / 8.5) ** 2)))                 # (round things end in a bow)
        paint(im, rect(x, top + 8 + sag, x, low + sag), tones[k])
        paint(im, {(x, top + 8 + sag)}, MAR_DD)
        for y in (top + 10 + sag, low - 2 + sag):
            paint(im, {(x, y)}, GOLD_L if k < 5 else GOLD if k < 11 else GOLD_D)
            paint(im, {(x, y + 1)}, GOLD_D)
    base = Img(im.w, im.h)
    paint(base, ell(cx, foot - 2.5, 11, 3.6), MAR_D)
    shade(base, ell(cx, foot - 4, 11, 3.4), MAR, MAR_L, MAR_D)
    for y in range(im.h):                                                             # the step lies behind the drum
        for x in range(im.w):
            if base.p[y][x][3] and not (im.p[y][x][3] and y <= low + round(2 * math.sqrt(max(0, 1 - ((x - cx + .5) / 8.5) ** 2)))):
                im.p[y][x] = base.p[y][x]
    return top + 4


# What will stand on a bare stand, bent out of brass wire: its lines. One plain contour, a stroke or two in it, no more.
WIRES = {
    'sunken_crown': [[(1, 4), (3, 13), (13, 13), (15, 4), (11, 8), (8, 1), (5, 8), (1, 4)]],
    'tide_pearl': [[(6, 14), (0, 8), (2, 3), (8, 0), (14, 3), (16, 8), (10, 14), (6, 14)], [(8, 13), (8, 4)], [(7, 13), (4, 6)], [(9, 13), (12, 6)]],
    'drowned_idol': [[(3, 0), (5, 3), (11, 3), (13, 0), (14, 8), (10, 14), (6, 14), (2, 8), (3, 0)], [(5, 7), (6, 7)], [(10, 7), (11, 7)], [(7, 11), (9, 11)]],
    'golden_reel': [[(6, 2), (10, 2), (14, 6), (14, 10), (10, 14), (6, 14), (2, 10), (2, 6), (6, 2)], [(8, 2), (8, 0)], [(5, 0), (11, 0)], [(8, 8), (13, 12)]],
    'ancient_coin': [[(6, 2), (10, 2), (13, 5), (13, 9), (10, 12), (6, 12), (3, 9), (3, 5), (6, 2)], [(8, 5), (8, 9)]],
    'meteorite_fragment': [[(3, 6), (7, 5), (10, 8), (10, 12), (7, 14), (3, 14), (0, 11), (3, 6)], [(9, 4), (13, 0)], [(13, 7), (16, 4)]],
    'golden_acorn': [[(2, 6), (4, 3), (8, 2), (12, 3), (14, 6), (2, 6)], [(3, 7), (5, 11), (8, 14), (11, 11), (13, 7)], [(8, 1), (8, 0)]],
    'golden_apple': [[(8, 5), (5, 4), (2, 6), (2, 10), (5, 14), (8, 13), (11, 14), (14, 10), (14, 6), (11, 4), (8, 5)], [(8, 4), (10, 0)]],
    'moonbloom': [[(8, 9), (3, 7), (2, 0), (6, 4), (8, 0), (10, 4), (14, 0), (13, 7), (8, 9)], [(8, 10), (8, 15)], [(8, 13), (12, 11)]],
    'sunpetal': [[(8, 0), (10, 3), (14, 4), (12, 7), (13, 11), (8, 9), (3, 11), (4, 7), (2, 4), (6, 3), (8, 0)], [(8, 10), (8, 15)]],
}


def wire(cid):
    """The find that is missing, as brass wire bent to its shape, like the rods that wait for the dragon."""
    im = Img(21, 20)
    for pts in WIRES[cid]:
        for (ax, ay), (bx, by) in zip(pts, pts[1:]):
            im.line(ax + 2, ay + 2, bx + 2, by + 2, '#ffffff')
    for x, y in solid(im):
        im.put(x, y, GOLD_L if x + y < 17 else GOLD)
    return fit(outline(im, '#5a3c10'))[0]


def crown():
    """The Sunken Crown, drawn for its stand (its card's is too fine to be made small): a ring seen a little from above, five points, three stones."""
    im = Img(23, 17)
    paint(im, poly([(4, 10), (7, 5), (9, 5), (11, 10)]) | poly([(12, 10), (14, 5), (16, 5), (19, 10)]), '#a06c16')   # the points behind
    paint(im, rect(7, 4, 8, 5) | rect(14, 4, 15, 5), GOLD)
    paint(im, ell(11.5, 10.5, 8, 2), '#6a4410')                                        # one looks into it
    paint(im, poly([(3, 15), (1, 5), (3, 5), (8, 12), (8, 15)]), GOLD)
    paint(im, poly([(20, 15), (22, 5), (20, 5), (15, 12), (15, 15)]), '#b98420')
    paint(im, poly([(6, 14), (10.5, 3), (12.5, 3), (17, 14)]), GOLD)
    paint(im, {(2, 7), (3, 8), (3, 9), (4, 10), (10, 5), (10, 6), (9, 7), (9, 8), (8, 9), (8, 10)}, GOLD_L)
    paint(im, {(14, 8), (14, 9), (15, 10), (15, 11), (13, 6), (13, 7)}, GOLD_D)
    paint(im, rect(3, 12, 19, 15) - {(3, 15), (19, 15)}, GOLD)
    paint(im, rect(3, 12, 17, 12), GOLD_L)
    paint(im, rect(4, 15, 18, 15) | rect(18, 12, 19, 14), GOLD_D)
    for x, y, c in ((1, 3, '#ffe9a0'), (10, 1, '#ffe9a0'), (20, 3, GOLD_L)):             # a ball on each point
        paint(im, rect(x, y, x + 1, y + 1) | ({(x + 1, y + 2)} if x == 1 else set()), c)
        im.put(x + 1, y + 1, GOLD)
    paint(im, rect(11, 8, 12, 10), '#d8304c')
    im.put(11, 8, '#ffb0bc')
    for x, c, l in ((5, '#2b62c8', '#9cc8ff'), (10, '#f4e8ff', '#ffffff'), (15, '#1f9a5c', '#8af0b8')):
        paint(im, rect(x, 13, x + 1, 14), c)
        im.put(x, 13, l)
    return outline_room(im)


ROUND, DOME, DARKS = {'sunken_crown', 'tide_pearl', 'drowned_idol', 'golden_reel'}, {'ancient_coin', 'golden_acorn', 'golden_apple', 'sunpetal'}, {'moonbloom', 'meteorite_fragment'}


def _low_stand(im, cx, foot):
    """A low, wide block of marble, its top showing: the one that carries a glass dome."""
    top = foot - 17
    slab = poly([(cx - 10, top), (cx + 10, top), (cx + 13, top + 8), (cx - 13, top + 8)])
    shade(im, slab, '#fffaf0', '#ffffff', MAR_L)
    paint(im, rect(cx - 13, top + 8, cx + 12, top + 8), '#ffffff')
    paint(im, rect(cx - 13, top + 9, cx + 12, top + 9), MAR_D)
    shade(im, rect(cx - 12, top + 10, cx + 11, foot - 3), '#d9cebb', MAR_L, MAR_D)
    paint(im, rect(cx + 9, top + 10, cx + 11, foot - 3), MAR_D)
    shade(im, rect(cx - 4, top + 11, cx + 3, top + 13), GOLD, GOLD_L, GOLD_D)
    paint(im, rect(cx - 13, foot - 2, cx + 12, foot - 2), MAR_L)
    paint(im, rect(cx - 13, foot - 1, cx + 12, foot), MAR_D)
    paint(im, rect(cx + 10, foot - 1, cx + 12, foot), MAR_DD)
    return top + 4


def _dark_stand(im, cx, foot):
    """A square pillar of night-blue marble with gold edges: for what is pale or black itself."""
    top = foot - 26
    slab = poly([(cx - 8, top), (cx + 8, top), (cx + 11, top + 7), (cx - 11, top + 7)])
    shade(im, slab, '#6474ac', '#8c9cd0', '#4c5a90')
    paint(im, rect(cx - 11, top + 7, cx + 10, top + 7), GOLD_L)
    paint(im, rect(cx - 11, top + 8, cx + 10, top + 8), GOLD_D)
    shade(im, rect(cx - 8, top + 9, cx + 7, foot - 5), NAV, NAV_L, NAV_D)
    paint(im, rect(cx - 8, top + 9, cx + 7, top + 10), NAV_D)
    paint(im, rect(cx + 5, top + 9, cx + 7, foot - 5), NAV_D)
    for x, y in ((cx - 6, top + 12), (cx, top + 15), (cx - 5, top + 17)):                # veins
        paint(im, {(x, y), (x + 1, y), (x + 2, y + 1), (x + 3, y + 2)}, NAV_L)
    paint(im, rect(cx - 10, foot - 4, cx + 9, foot - 4), GOLD_L)
    paint(im, rect(cx - 10, foot - 3, cx + 9, foot - 3), '#5c6ca4')
    shade(im, rect(cx - 10, foot - 2, cx + 9, foot), NAV, NAV_L, NAV_D)
    return top + 4


def _cushion(im, cx, at, cloth, bare, r=7, tassels=True):
    """A plump cushion seen from above, gold tassels at its corners; bare, it shows the hollow where the find will lie."""
    c, l, d, dd = cloth
    mixin(im, ell(cx + 1, at + 2.4, r + .8, 2.6), '#4a3c38', .5)
    one = Img(im.w, im.h)
    body = ell(cx, at - .4, r, 2.8) | ell(cx, at - 1.6, r - .6, 2.6)
    paint(one, body, c)
    paint(one, {p for p in body if p[1] >= at + 1}, d)                                  # its side, under the seam
    face = ell(cx, at - 1.4, r - .6, 2.5)
    paint(one, face, c)
    paint(one, edge(face, 0, -1) | (edge(face, -1, 0) - edge(face, 0, 1)), l)
    paint(one, {p for p in edge(face, 0, 1) if p[0] < cx}, l)
    if bare:
        dent = ell(cx, at - 1.2, r - 3.6, 1.3)
        paint(one, dent, dd)
        paint(one, {(x, y + 1) for x, y in edge(dent, 0, 1)} & face, l)
    one = outline(one, D if tassels else dd)
    for x in (round(cx - r) - 1, round(cx + r)) if tassels else ():
        paint(one, {(x, round(at)), (x, round(at) + 1)}, GOLD)
        one.put(x, round(at) + 2, GOLD_D)
    over(im, one)


BLUE, PLUM = ('#34437c', '#7486c4', '#222c58', '#141a38'), ('#92305a', '#d0688e', '#611a3c', '#3c0e24')


def plinth(cid=None, real=False, have=True):
    """A treasure's stand: a tall fluted one, a low one under a glass dome, or a dark one. `real`: the true find, in its golden light; else a gilt copy.
    Bare, its cushion shows a hollow, and a brass wire bent to the shape of what belongs there."""
    im = Img(34, 62)
    cx, foot = 17, 60
    dome = cid in DOME
    at = (_round_stand if cid in ROUND else _low_stand if dome else _dark_stand)(im, cx, foot)
    im = outline(im)
    if dome:                                                                          # the dome's foot: a ring of dark wood
        ring = Img(im.w, im.h)
        shade(ring, ell(cx, at + .6, 10.4, 3.6), WOO, WOO_L, WOO_D)
        over(im, outline(ring))
        paint(im, ell(cx, at, 9, 2.6), '#8a4a34')
    at = round(at) - 1
    _cushion(im, cx, at, PLUM if cid in DARKS or cid == 'sunpetal' else BLUE, not have, 6 if dome else 6.4, not dome)
    if cid:
        s = subject(cid)
        pic = wire(cid) if not have else crown() if cid == 'sunken_crown' else \
            small(cid, min((13 if dome else 19) / s.w, (15 if dome else 18) / s.h))
        x, y = round(cx - pic.w / 2), at - pic.h + (1 if have else -1)
        if have and real:                                                             # a fine golden light round it
            for p in {(px_ + x + a, py + y + b) for px_, py in solid(pic) for a in (-1, 0, 1) for b in (-1, 0, 1)}:
                if 0 <= p[0] < im.w and 0 <= p[1] < im.h and not im.p[p[1]][p[0]][3]:
                    im.p[p[1]][p[0]] = hx('#ffe27a', 200)
        over(im, pic, x, y)
        if have and real:
            for sx, sy in ((x + 1, y + 2), (x + pic.w - 1, y + pic.h // 2)):
                paint(im, {(sx, sy), (sx - 1, sy), (sx + 1, sy), (sx, sy - 1), (sx, sy + 1)}, '#fff6c0')
                im.put(sx, sy, '#ffffff')
    if dome:
        low = at + 1
        bell = ell(cx, low - 12, 9, 9) | rect(cx - 9, low - 12, cx + 8, low - 1) | ell(cx, low - .5, 9, 2.4)
        rim = set().union(*(edge(bell, *d) for d in ((1, 0), (-1, 0), (0, -1), (0, 1))))
        for x, y in bell:
            over_ = '#eafaff' if x < cx + 4 else '#a8ccdc'
            a = 34 if im.p[y][x][3] else 96
            im.p[y][x] = blend(im.p[y][x], over_, a / 255) if im.p[y][x][3] else hx(over_, a)
        for x, y in rim:
            c = '#ffffff' if x < cx - 2 and y < low - 1 else '#5c8496'
            im.p[y][x] = blend(im.p[y][x], c, .85) if im.p[y][x][3] else hx(c, 235)
        for x, y in {(x - 1, y) for x, y in edge(bell, -1, 0)} | {(x + 1, y) for x, y in edge(bell, 1, 0)} | {(x, y - 1) for x, y in edge(bell, 0, -1)}:
            if y < low - 1 and not im.p[y][x][3]:
                im.put(x, y, '#33465a')
        for y in range(low - 16, low - 5):                                            # two streaks on the glass, a brass knob
            for x in (cx - 7 + max(0, low - 14 - y), cx - 6 + max(0, low - 14 - y)):
                im.p[y][x] = blend(im.p[y][x] if im.p[y][x][3] else '#cfe6ee', '#ffffff', .75)
        for y in (low - 11, low - 10, low - 9):
            im.p[y][cx + 6] = blend(im.p[y][cx + 6] if im.p[y][cx + 6][3] else '#cfe6ee', '#ffffff', .6)
        knob = Img(im.w, im.h)
        shade(knob, ell(cx, low - 22.5, 1.9, 1.9) | rect(cx - 2, low - 21, cx + 1, low - 21), GOLD, GOLD_L, GOLD_D)
        over(im, outline(knob))
    return fit(im)[0]


KEEPER = dict(hair='buns', hairc='auburn', skin='fair', top='waistcoat', pants='black', face='roundglasses')


def keeper_desk(breathe=False):
    """The keeper at her desk: dark wood, a green lamp, the book of finds open, a pair of scales."""
    im = Img(74, 56)
    who = Img(20, 30)
    who.paste(herodata.figure(**KEEPER, view='down'), 0, 1 if breathe else 0)
    im.paste(outline(who), 27, 1)
    d = Img(74, 56)
    top = poly([(5, 24), (69, 24), (72, 33), (2, 33)])
    paint(d, top, WOO_L)
    paint(d, edge(top, 0, -1), '#b87050')
    leather = poly([(9, 26), (65, 26), (67, 32), (7, 32)])
    paint(d, leather, '#2f5a48')
    paint(d, edge(leather, 0, -1) | edge(leather, 0, 1), GOLD_D)
    paint(d, rect(2, 34, 71, 34), '#b87050')
    shade(d, rect(2, 35, 71, 53), WOO, WOO_L, WOO_D)
    for x in (6, 27, 51):                                                              # its panels, a gold shell in the middle one
        n = 17 if x != 27 else 20
        paint(d, rect(x, 38, x + n, 50), WOO_D)
        paint(d, rect(x + 1, 39, x + n, 50), WOO_L)
        paint(d, rect(x + 1, 39, x + n - 1, 49), WOO)
    for k in range(-3, 4):
        paint(d, stroke([(37, 47), (37 + k * 1.7, 41.5 + abs(k) * .7)], .5), GOLD if k % 2 else GOLD_L)
    paint(d, rect(36, 47, 38, 48), GOLD_D)
    paint(d, rect(1, 52, 72, 54), WOO_D)
    paint(d, rect(1, 52, 72, 52), GOLD_D)
    im.paste(outline(d), 0, 0)
    b = Img(74, 56)                                                                   # the book, open
    shade(b, poly([(27, 26), (36, 25), (36, 31), (26, 32)]), LINEN, LINEN_L, LINEN_D)
    shade(b, poly([(37, 25), (46, 26), (47, 32), (37, 31)]), LINEN, LINEN_L, LINEN_D)
    for y in (27, 29):
        paint(b, rect(29, y, 34, y) | rect(39, y, 44, y), '#9a8c74')
    im.paste(outline(b, '#3a2418'), 0, 0)
    lampi = Img(74, 56)                                                               # the lamp
    paint(lampi, rect(13, 18, 14, 27), GOLD)
    shade(lampi, rect(10, 28, 17, 29), GOLD, GOLD_L, GOLD_D)
    shade(lampi, poly([(9, 12), (19, 12), (21, 18), (7, 18)]), '#2f9a62', '#7adca0', '#1c6640')
    paint(lampi, rect(8, 18, 19, 18), '#fff4c0')
    im.paste(outline(lampi), 0, 0)
    pool(im, 14, 27, 9, 4, '#fff0a8', .3, solid(d))
    sc = Img(74, 56)                                                                  # the scales
    paint(sc, rect(59, 17, 59, 29), GOLD_D)
    paint(sc, rect(53, 17, 65, 17), GOLD_L)
    paint(sc, {(59, 16), (59, 15)}, GOLD_L)
    paint(sc, rect(56, 30, 62, 30), GOLD)
    for x, y in ((53, 23), (65, 25)):
        paint(sc, {(x, yy) for yy in range(18, y)}, GOLD_D)
        shade(sc, rect(x - 3, y, x + 3, y + 1), GOLD, GOLD_L, GOLD_D)
    paint(sc, {(52, 22), (53, 22), (53, 21)}, '#f0506a')
    im.paste(outline(sc), 0, 0)
    return im


def coin_box(level=3):
    """The visitors' box: glass on a turned stand, a slot in its brass lid, the coins lying in it (`level` 0 to 4)."""
    im = Img(28, 46)
    shade(im, rect(11, 27, 16, 39), WOO, WOO_L, WOO_D)                                 # the stand
    shade(im, rect(9, 31, 18, 33), WOO, WOO_L, WOO_D)
    shade(im, ell(14, 41.5, 10, 3.2), WOO, WOO_L, WOO_D)
    shade(im, rect(3, 24, 24, 27), WOO, WOO_L, WOO_D)
    box = rect(4, 8, 23, 23)
    paint(im, box, '#9cc4d2')
    paint(im, rect(5, 9, 22, 12), '#b6dae4')
    heaps = {1: ((8, 21), (15, 20), (20, 22), (12, 22)),                                # where each coin lies
             2: ((10, 17), (15, 19), (7, 19), (12, 20), (19, 21), (6, 22), (16, 22), (10, 23), (22, 23)),
             3: ((10, 13), (14, 15), (7, 16), (11, 17), (17, 18), (6, 19), (14, 19), (21, 20), (10, 20), (18, 21), (7, 22), (13, 22), (22, 23), (17, 23)),
             4: ((18, 10), (14, 12), (21, 13), (17, 13), (11, 15), (15, 16), (20, 16), (8, 17), (12, 18), (17, 18), (22, 19), (6, 20), (10, 20), (14, 21),
                 (19, 21), (7, 23), (12, 23), (17, 23), (22, 23))}
    if level:
        pile = Img(28, 46)
        for n, (cx, cy) in enumerate(sorted(heaps[level], key=lambda t: t[1])):          # each a disc seen aslant: a light upper edge, its face, a dark lower rim
            bright = n % 3 == 1
            paint(pile, rect(cx - 3, cy - 1, cx + 3, cy + 1) | rect(cx - 2, cy + 2, cx + 2, cy + 2) | rect(cx - 2, cy - 2, cx + 2, cy - 2), '#6a4410')
            paint(pile, rect(cx - 2, cy - 1, cx + 2, cy) | rect(cx - 1, cy + 1, cx + 1, cy + 1), '#f0bc3c' if bright else GOLD)
            paint(pile, rect(cx - 1, cy - 2, cx + 1, cy - 2) | {(cx - 2, cy - 1)}, '#fff2b0' if bright else GOLD_L)
            paint(pile, {(cx - 2, cy + 1), (cx + 2, cy + 1)}, GOLD_D)
            pile.put(cx, cy, GOLD_D)
        for cx, cy in {2: ((22, 18),), 3: ((21, 15), (5, 13)), 4: ((5, 15),)}.get(level, ()):   # a few on edge against the glass
            paint(pile, ell(cx + .5, cy + .5, 2, 3.4), '#6a4410')
            paint(pile, ell(cx + .5, cy + .5, 1.3, 2.6), GOLD)
            paint(pile, {(cx, cy - 1), (cx, cy), (cx, cy - 2)}, GOLD_L)
        for x in range(4, 24):                                                           # between the coins lie more of them, in the dark
            first = next((y for y in range(8, 24) if pile.p[y][x][3]), 24)
            paint(im, rect(x, first, x, 23), '#8a5f12')
        for x, y in box:
            if pile.p[y][x][3]:
                im.p[y][x] = pile.p[y][x]
        for x, y in {1: (), 2: ((10, 15),), 3: ((10, 11), (18, 17)), 4: ((18, 9), (8, 16))}[level]:
            paint(im, {(x, y), (x - 1, y), (x + 1, y), (x, y - 1), (x, y + 1)}, '#fff2b0')
            im.put(x, y, '#ffffff')
    for k in range(9):                                                                 # the light on the glass
        for i in range(3):
            im.p[10 + k][10 + i - k // 2] = blend(im.p[10 + k][10 + i - k // 2], '#ffffff', .55)
    paint(im, rect(4, 8, 4, 23), '#e4f8ff')
    paint(im, rect(23, 8, 23, 23), '#5c8c9e')
    shade(im, poly([(5, 3), (23, 3), (25, 7), (3, 7)]), GOLD, GOLD_L, GOLD_D)            # the lid, the slot in it
    paint(im, rect(10, 5, 17, 5), '#3a2410')
    paint(im, rect(3, 7, 24, 7), GOLD_D)
    return outline(im)


def bench():
    """A marble bench: a deep plum cushion with a rolled front, buttoned; under it the slab, two scrolled legs and the far two behind them."""
    w, h = 62, 36
    im = Img(w, h)

    near = ('LLLLLLLLL', 'LMMMMMMMD', 'LMXXMMMMD', 'LMXMMMMD.', '.LMMMMD..', '..LMMMD..', '..LMMD...', '..LMMD...', '.LMMMMD..', 'LMXXMMD..', 'LMXMMMD..', '.DMMMD...',
            'LLLLLLLLL', 'MMMMMMMDD')                                                   # a scroll under the slab, a waist, a scroll on the floor, its foot
    far_ = ('MMMMMMM', 'MMMMMMD', '.MMMMD.', '..MMD..', '..MMD..', '..MMD..', '.MMMMD.', '.MMMMD.', 'MMMMMMM', 'DDDDDDD')

    def leg(x, y, grid, tones, turned):
        one = Img(w, h)
        for j, row in enumerate(grid):
            for i, ch in enumerate(row[::-1] if turned else row):
                if ch != '.':
                    c = ch if not turned else {'L': 'M', 'D': 'd' if i else 'D'}.get(ch, ch) if j not in (0, 12) else ch
                    one.put(x + i, y + j, tones['M' if c == 'd' else c])
        over(im, outline(one))
    shady = {'M': '#8f8474', 'D': '#6c6254', 'L': '#8f8474', 'X': '#6c6254'}
    for x, turned in ((15, False), (40, True)):                                         # the far legs, in the slab's shade
        leg(x, 20, far_, shady, turned)
    for x, turned in ((5, False), (48, True)):
        leg(x, 20, near, {'L': '#fffaf0', 'M': MAR, 'D': MAR_D, 'X': MAR_DD}, turned)
    one = Img(w, h)                                                                    # the slab: its edge, a moulding, the dark under it
    shade(one, rect(2, 16, w - 3, 19), MAR, '#fffaf0', MAR_D)
    paint(one, rect(4, 20, w - 5, 20), MAR_DD)
    over(im, outline(one))
    mixin(im, {(x, y) for x in range(w) for y in (22, 23)}, '#3a3038', .38)
    one = Img(w, h)
    top = poly([(6, 2), (w - 6, 2), (w - 3, 11), (3, 11)])                              # the cushion seen from above
    paint(one, top, '#9a3560')
    paint(one, {p for p in top if p[1] <= 3}, '#c4618a')                                # its far edge in the light
    paint(one, {p for p in top if p[1] == 4 and p[0] % 2}, '#c4618a')
    roll = ell(6, 13, 4, 3.4) | ell(w - 6, 13, 4, 3.4) | rect(6, 10, w - 7, 15)           # the roll in front
    paint(one, roll, PLU)
    paint(one, {p for p in roll if p[1] <= 11}, '#b84a78')
    paint(one, {p for p in roll if p[1] == 12}, '#962f5a')
    paint(one, {p for p in roll if p[1] >= 15}, PLU_D)
    paint(one, {p for p in top | roll if p[0] >= w - 5}, PLU_D)
    paint(one, rect(4, 9, w - 6, 9), PLU_D)                                             # the seam between them
    paint(one, {(4, 10), (3, 12), (3, 11), (4, 11), (5, 10)}, '#d88aa8')
    for k, x in enumerate((13, 22, 31, 40, 49)):                                       # buttons, drawn deep into the cloth
        x = x - 1
        paint(one, ell(x + .5, 6.6, 2.6, 1.7), PLU_D)
        paint(one, {(x - 3, 8), (x - 2, 8), (x + 2, 8), (x + 3, 8)}, '#c4618a')
        paint(one, {(x, 6), (x + 1, 6)}, GOLD_L)
        im_ = {(x, 7), (x + 1, 7)}
        paint(one, im_, GOLD_D)
        for a in (-4, 4):                                                              # folds running from one to the next
            paint(one, {(x + a, 6), (x + a + (1 if a < 0 else -1), 6)}, '#7c2446')
    for x in (4, w - 5):                                                               # a gold cord end on each side of the roll
        paint(one, {(x, 13)}, GOLD)
    over(im, outline(one))
    return fit(im)[0]


def palm(second=False):
    """A parlour palm in a blue glazed pot: its dark leaves behind, the lit ones over them, short ones bending to us over the rim."""
    w, h = 44, 54
    im = Img(w, h)
    cx = 21
    back = Img(w, h)                                                                    # the pot: a round body, a thick rim, the soil in its mouth
    for y in range(40, 52):
        r = 8.6 - (y - 40) * .22
        for x in range(w):
            u = (x + .5 - cx) / r
            if abs(u) <= 1:
                back.put(x, y + round(1.6 * math.sqrt(1 - u * u)) - 1, NAV_L if u < -.55 else '#35427a' if u < -.15 else NAV if u < .5 else NAV_D)
    for k, u in enumerate((-.6, -.2, .22, .62)):                                         # a gold band round its belly
        back.put(round(cx + u * 8), 46 + (k in (1, 2)), GOLD)
    paint(back, ell(cx, 39.5, 10, 3.6), GOLD_D)
    shade(back, ell(cx, 38.5, 10, 3.4), GOLD, GOLD_L, GOLD_D)
    paint(back, ell(cx, 38.5, 8, 2.3), '#3a2418')
    paint(back, {p for p in ell(cx, 39, 7, 1.6) if (p[0] * 3 + p[1]) % 4}, '#5a3a26')
    im.paste(outline(back), 0, 0)
    G, GL, GD, GX = '#3c8a46', '#7cc862', '#256640', '#1b4a33'
    if not second:
        far = [((20, 38), (12, 22), (3, 22), 2.0), ((22, 38), (33, 24), (40, 27), 2.0), ((21, 38), (27, 14), (33, 10), 2.2)]
        mids = [((20, 38), (14, 14), (8, 8), 2.5), ((21, 38), (22, 14), (19, 2), 2.6), ((22, 38), (31, 18), (39, 17), 2.5), ((20, 38), (11, 28), (3, 33), 2.4)]
        near = [((22, 38), (30, 32), (36, 41), 2.5), ((20, 38), (12, 34), (10, 45), 2.3), ((21, 38), (24, 32), (26, 44), 2.2)]
    else:
        far = [((20, 38), (9, 26), (4, 28), 2.0), ((21, 38), (16, 18), (12, 13), 2.2), ((22, 38), (34, 28), (41, 33), 2.0)]
        mids = [((21, 38), (27, 18), (30, 7), 2.6), ((20, 38), (12, 20), (4, 18), 2.5), ((22, 38), (32, 24), (40, 22), 2.5)]
        near = [((20, 38), (13, 31), (6, 40), 2.5), ((22, 38), (30, 33), (33, 45), 2.4), ((21, 38), (19, 31), (17, 43), 2.1)]
    for tone, group in ((0, far), (1, mids), (2, near)):
        for a, b, c, fat in group:
            lf, spine = Img(w, h), []
            for i in range(41):                                                          # a leaf: a bow, narrow at both ends
                t = i / 40
                x = (1 - t) ** 2 * a[0] + 2 * t * (1 - t) * b[0] + t * t * c[0]
                y = (1 - t) ** 2 * a[1] + 2 * t * (1 - t) * b[1] + t * t * c[1]
                r = .5 + fat * math.sin(math.pi * min(1, t ** 1.15)) ** .8
                spine.append((x, y))
                paint(lf, ell(x, y, r, r), (GX, G, G)[tone])
            pts = solid(lf)
            if tone:                                                                    # folded along its middle: one half in the light, one in shade
                for x, y in pts:
                    sx, sy = min(spine, key=lambda p: (p[0] - x - .5) ** 2 + (p[1] - y - .5) ** 2)
                    if (x + .5 - sx) + (y + .5 - sy) * 1.3 > .5:
                        lf.put(x, y, GD if tone == 1 else '#2f7a42')
                paint(lf, edge(pts, 0, -1) | (edge(pts, -1, -1) & edge(pts, -1, 0)), GL if tone == 2 else '#5fae54')
                for x, y in spine[6:-4]:
                    lf.put(int(x), int(y), GX if tone == 1 else GD)
            else:
                paint(lf, edge(pts, 0, -1), GD)
            im.paste(outline(lf, '#12281c'), 0, 0)
    return fit(im)[0]


def ropes():
    """Two brass posts and the plum rope between them."""
    im = Img(44, 26)
    for x in (4, 38):
        tube(im, x, x + 1, 7, 21, (GOLD_L, GOLD_D))
        shade(im, ell(x + 1, 4.5, 2.6, 2.6), GOLD, GOLD_L, GOLD_D)
        shade(im, ell(x + 1, 22.5, 4, 1.9), GOLD, GOLD_L, GOLD_D)
    for x in range(6, 38):
        y = 9 + round(6 * (1 - ((x - 21.5) / 16) ** 2))
        im.put(x, y, PLU_L)
        im.put(x, y + 1, PLU)
        im.put(x, y + 2, PLU_D)
    return outline(im)


def bubble(cid):
    """A visitor's wish: the find they came for, in a bubble over their head."""
    pic = small(cid, min(.5, 20 / subject(cid).w))
    w, h = pic.w + 8, pic.h + 8
    im = Img(w + 2, h + 7)
    paint(im, rect(2, 1, w - 1, h) | rect(1, 2, w, h - 1), '#fffdf4')
    m = (w + 2) // 2
    paint(im, rect(m - 2, h + 1, m + 1, h + 1) | rect(m - 1, h + 2, m, h + 3), '#fffdf4')
    paint(im, rect(2, h, w - 1, h) - rect(m - 2, h, m + 1, h), '#d8cfb8')
    im = outline(im)
    over(im, pic, 1 + (w - pic.w) // 2, 1 + (h - pic.h) // 2)
    return im


# ------------------------------------------------------------------ the room
def ground(done=()):
    """The floor, the side walls, the glass vault over the back wall. `done`: the wings finished (their light on the floor)."""
    g = Img(W, H, DARK)
    x0, y0, x1, y1 = ROOM
    for y in range(BACK_FOOT + 1, y1 + 1):                                            # marble slabs, two tones, a few veins
        for x in range(X0, X1 + 1):
            i, j = (x - MID + 320) // 20, (y - BACK_FOOT - 1) // 18
            u, v = (x - MID + 320) % 20, (y - BACK_FOOT - 1) % 18
            c = FLO if (i + j) % 2 else FLO_B
            s = (i * 7 + j * 13) % 11
            if u == 0 or v == 0:
                c = blend(c, FLO_V, .6)
            elif u == 19 or v == 17:
                c = FLO_J
            elif s in (2, 5, 8) and (u + s) // 2 == (v * (2 if s == 5 else 1) // 2 + (u // 5) % 2) % 10:
                c = blend(c, FLO_V if s != 5 else FLO_J, .55)
            g.put(x, y, c)
    fx0, fx1, fy0, fy1 = X0, X1, BACK_FOOT - 8, y1 - WALL                     # a band of blue marble and gold round it
    ring = rect(fx0, fy0, fx1, fy1) - rect(fx0 + 4, fy0 + 4, fx1 - 4, fy1 - 4)
    paint(g, ring, NAV)
    paint(g, {p for p in ring if (p[0] + p[1]) % 9 == 0}, NAV_L)
    paint(g, (rect(fx0, fy0, fx1, fy1) - rect(fx0 + 1, fy0 + 1, fx1 - 1, fy1 - 1)) | (rect(fx0 + 3, fy0 + 3, fx1 - 3, fy1 - 3) - rect(fx0 + 4, fy0 + 4, fx1 - 4, fy1 - 4)), GOLD_D)

    cx, cy, rx, ry = MEDAL                                                              # the round of blue marble under the skylight: a gold star in it
    disc = ell(cx, cy, rx, ry)
    paint(g, ell(cx, cy, rx + 2, ry + 1.4), GOLD_D)
    paint(g, disc, NAV)
    paint(g, ell(cx, cy, rx - 15, ry - 8), '#243057')                                     # darker where the bones stand, one dithered step
    paint(g, {p for p in ell(cx, cy, rx - 12, ry - 6.4) - ell(cx, cy, rx - 15, ry - 8) if sum(p) % 2}, '#243057')
    for k in range(12):                                                                # a few gold stars round its rim
        a = (k + .5) * math.pi / 6
        x, y = round(cx + math.cos(a) * (rx - 8)), round(cy + math.sin(a) * (ry - 5))
        paint(g, {(x, y), (x - 1, y), (x + 1, y), (x, y - 1), (x, y + 1)}, GOLD)
        g.put(x, y, GOLD_L)
    paint(g, ell(cx, cy, rx - 2, ry - 1.5) - ell(cx, cy, rx - 3.4, ry - 2.4), GOLD)
    paint(g, rect(MID - 55, 239, MID + 56, 244) & disc, '#161c3a')                    # the marble base's shade on it
    paint(g, {p for p in rect(MID - 57, 238, MID + 58, 245) & disc if sum(p) % 2}, '#161c3a')
    for x0_, y0_, n, tall in [(226 + c * 26 + r * 12, 244 + r * 25, 23, 22) for r in (0, 1) for c in (0, 1, 2)]:   # the sun through the glass roof: its panes lie as light on the tiles, aslant
        for y in range(tall):
            for x in range(n):
                p = (x0_ + x + y // 2, y0_ + y)
                rim = x in (0, n - 1) or y in (0, tall - 1)
                if X0 + 6 <= p[0] <= X1 - 6 and p not in disc and (not rim or sum(p) % 2):
                    g.p[p[1]][p[0]] = blend(g.p[p[1]][p[0]], '#fff6d4', .48)

    rx0, rx1, ry0 = MID - 12, MID + 11, RUNNER                                         # the runner from the door
    paint(g, rect(rx0, ry0, rx1, y1 - WALL), PLU)
    for a, c in ((0, PLU_D), (1, GOLD), (2, GOLD_D)):
        paint(g, rect(rx0 + a, ry0, rx0 + a, y1 - WALL) | rect(rx1 - a, ry0, rx1 - a, y1 - WALL), c)
        paint(g, rect(rx0 + a, ry0 + a, rx1 - a, ry0 + a), c)
    for y in range(ry0 + 12, y1 - WALL - 14, 14):
        paint(g, ell(MID, y, 4, 4) - ell(MID, y, 2.6, 2.6), PLU_L)
        paint(g, {(MID - 1, y - 1), (MID, y - 1), (MID - 1, y), (MID, y)}, GOLD)
    for x in range(rx0 + 1, rx1, 2):                                                   # its fringe
        g.put(x, ry0 - 1, GOLD_L)
    for k, on in enumerate(('lake' in done, 'river' in done)):                        # the water's light, thrown on the floor
        if on:
            a, b = (X0, MID - 8) if not k else (MID + 8, X1)
            for y in range(BACK_FOOT + 1, BACK_FOOT + 26):
                for x in range(a, b + 1):
                    q = math.sin(x * .21 + math.sin(y * .4) * 1.6) + math.sin(x * .09 - y * .33)
                    g.p[y][x] = blend(g.p[y][x], '#8ff0ea', (.42 if q > .75 else .16) * (1 - (y - BACK_FOOT) / 27))
    for y in range(BACK_FOOT + 1, BACK_FOOT + 5):                                      # the wall's shadow
        for x in range(X0, X1 + 1):
            if y < BACK_FOOT + 3 or (x + y) % 2 == 0:
                g.p[y][x] = blend(g.p[y][x], '#3a3040', .3)

    top, top_l, top_d = '#e4dac8', '#fffaf0', MAR_D                                     # the walls' tops: cream marble, a gold line let into it, the edge to the room in the light
    for box in ((x0, BACK_TOP, x0 + WALL - 1, y1), (x1 - WALL + 1, BACK_TOP, x1, y1), (x0, y1 - WALL + 1, x1, y1)):
        paint(g, rect(*box), top)
    for y in range(BACK_TOP + 24, y1 - 12, 34):                                         # its blocks
        for a in (x0, x1 - WALL + 1):
            paint(g, rect(a, y, a + WALL - 1, y), MAR_D)
            paint(g, rect(a, y + 1, a + WALL - 1, y + 1), top_l)
    for x in range(x0 + 34, x1 - 20, 34):
        paint(g, rect(x, y1 - WALL + 1, x, y1), MAR_D)
        paint(g, rect(x + 1, y1 - WALL + 1, x + 1, y1), top_l)
    paint(g, rect(x0, BACK_TOP, x0, y1) | rect(x1, BACK_TOP, x1, y1) | rect(x0, y1, x1, y1), top_d)
    paint(g, rect(x0 + 2, BACK_TOP, x0 + 2, y1 - 2) | rect(x1 - 2, BACK_TOP, x1 - 2, y1 - 2) | rect(x0 + 2, y1 - 2, x1 - 2, y1 - 2), GOLD)
    paint(g, rect(x0 + 3, BACK_TOP, x0 + 3, y1 - 3) | rect(x1 - 3, BACK_TOP, x1 - 3, y1 - 2) | rect(x0 + 3, y1 - 3, x1 - 3, y1 - 3), '#c9a968')
    paint(g, rect(x0 + WALL - 1, BACK_TOP, x0 + WALL - 1, y1 - WALL) | rect(x1 - WALL + 1, BACK_TOP, x1 - WALL + 1, y1 - WALL) | rect(x0 + WALL - 1, y1 - WALL + 1, x1 - WALL + 1, y1 - WALL + 1), top_l)
    for y in range(BACK_FOOT + 1, y1 - WALL + 1):                                       # their shade on the floor: the light comes from the left
        for a in range(3):
            if a < 2 or y % 2:
                g.p[y][X0 + a] = blend(g.p[y][X0 + a], '#241c30', .34)
    v = vault()
    over(g, v, x0, BACK_TOP - v.h + 1)
    d0, d1 = MID - 11, MID + 10                                                        # the doorway
    paint(g, rect(d0, y1 - WALL + 1, d1, y1), '#f4e8c0')
    paint(g, rect(d0 - 2, y1 - WALL + 1, d0 - 1, y1) | rect(d1 + 1, y1 - WALL + 1, d1 + 2, y1), GOLD_D)
    for y in range(y1 + 1, y1 + 8):
        for x in range(d0 + 2 + (y - y1), d1 - 1 - (y - y1)):
            if y < y1 + 3 or (x + y) % 2 == 0:
                g.put(x, y, blend('#f4e8c0', DARK, (y - y1) / 9))
    return g


MEDAL = (MID, 225, 62, 31)
RUNNER = 256
# where each treasure's stand is, (from the middle, its foot): the tall ones along the runner, the dark ones and the glass domes outward, in calm rows
AVENUE = (('sunken_crown', -42, 290), ('tide_pearl', 42, 290), ('drowned_idol', -42, 341), ('golden_reel', 42, 341),
          ('moonbloom', -84, 341), ('meteorite_fragment', 84, 341), ('ancient_coin', -126, 341), ('golden_acorn', 126, 341),
          ('golden_apple', -84, 393), ('sunpetal', 84, 393))


def scene(given, bones, real=(), coins=0, people=(), wish=None, breathe=False):
    """The whole room with what was given so far. `given`: a set of finds; None: everything."""
    def has(cid):
        return given is None or cid in given

    def all_in(ids):
        return all(has(i) for i in ids)
    done = {k for k, ids in (('lake', ' '.join(LAKE).split()), ('river', ' '.join(RIVER).split()), ('stones', STONES), ('gems', GEMS)) if all_in(ids)}
    g = ground(done)
    over(g, aquarium(given, ('lake' in done, 'river' in done)), X0, BACK_TOP)
    things = []                                                                       # (foot, picture, left, top, shadow's half width)

    def put(pic, cx, foot, sh=None):
        things.append((foot, pic, round(cx - pic.w / 2), foot - pic.h + 1, sh if sh is not None else pic.w / 2))
    c = column(BACK_FOOT - BACK_TOP + 2)
    for x in (X0 + 4, MID, X1 - 3):
        put(c, x, BACK_FOOT + 4, 10)
    put(stone_desk(given, 'stones' in done), X0 + 41, 228, 38)
    put(gem_case(given, 'gems' in done), X1 - 40, 228, 38)
    put(skeleton(bones), MID, 242, 0)
    for t, dx, y in AVENUE:
        put(plinth(t, t in real, has(t)), MID + dx, y, 11)
    put(keeper_desk(breathe), X0 + 43, 286, 36)
    put(bench(), X1 - 41, 283, 28)
    put(coin_box(coins), MID + 36, 396, 10)
    put(palm(), X0 + 23, 396, 10)
    put(palm(True), X1 - 23, 396, 10)
    things.append((ROOM[3] - 18, door(), MID - 12, ROOM[3] - 18, 0))
    for look, view, x, y in people:
        put(outline_room(herodata.figure(**look, view=view)), x, y, 7)
    for foot, pic, x, y, sh in things:
        if sh:
            cast(g, x + pic.w / 2, foot + .5, sh + 1, 2.6, .3)
    for foot, pic, x, y, sh in sorted(things, key=lambda t: t[0]):
        over(g, pic, x, y)
    if wish:
        cid, x, y = wish
        b = bubble(cid)
        over(g, b, round(x - b.w / 2), y - b.h)
    return g


def outline_room(fig):
    im = Img(fig.w + 2, fig.h + 2)
    im.paste(fig, 1, 1)
    return fit(outline(im))[0]


HERO = dict(hair='pony', hairc='ginger', top='cream')
GUEST_A = dict(hair='short', hairc='black', skin='brown', top='teal', pants='grey')
GUEST_B = dict(hair='bob', hairc='blond', skin='fair', top='cardigan', pants='black')


def board(pics, width, bg=FLO):
    """Pictures side by side in rows, on one floor."""
    rows, row, x = [], [], 4
    for p in pics:
        if x + p.w + 4 > width:
            rows.append(row)
            row, x = [], 4
        row.append((p, x))
        x += p.w + 8
    rows.append(row)
    out = Img(width, 4 + sum(max(p.h for p, _ in r) + 8 for r in rows), bg)
    y = 4
    for r in rows:
        tall = max(p.h for p, _ in r)
        for p, x in r:
            cast(out, x + p.w / 2, y + tall - .5, p.w / 2 - 1, 2.6, .28)
            over(out, p, x, y + tall - p.h)
        y += tall + 8
    return out


def bigger(im, k):
    out = Img(im.w * k, im.h * k)
    out.p = [[c for c in im.p[y // k] for _ in range(k)] for y in range(im.h * k)]
    return out


PLAYER = (MID, 266)
