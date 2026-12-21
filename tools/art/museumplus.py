"""The museum's lower gallery (tools/art/museum.py puts it in the room): five glass cases in the Grand Hall's style
(museumart.gem_case), one for each kind that has no tank or desk of its own: creatures, equipment, blessings, the
finds of woods, bushes and water (nature), and the things to use up (curios). A case does not show each thing given:
it fills as more of its kind is given, `shown` of its own pictures standing in it, the rest faint shapes.
"""
import os

from px import Img, blend, hx, load_png
from world import GOLD, GOLD_D, GOLD_L, ell, fit, outline, paint, poly, rect, shade
import museumart as A
import river_finds
import river_gear
import items, items_air, items_earth, items_fire, items_water   # noqa: E401

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
A.ART.update(river_finds.CARDS)
for _d in ('grilled_dace', 'fish_skewer', 'herb_trout', 'river_chowder', 'smoked_fish', 'golden_pie', 'hunters_stew', 'feast'):
    A.ART[_d] = getattr(river_gear, _d)
GEAR = set().union(*(m.CARDS for m in (items, items_air, items_earth, items_fire, items_water)))     # equipment and blessings

# what stands in each case (its pictures), shelf by shelf, front shelf last; and its colours: velvet, shelf, base
CASES = {
    'creatures': {'name': 'Creatures', 'rows': (('ember_fox', 'gale_hawk', 'reef_crab', 'badger'), ('moss_bear', 'storm_owl', 'snapping_turtle', 'rock_goat'),
                                               ('blaze_tiger', 'abyss_kraken', 'mammoth', 'bramble_stag')),
                  'velvet': ('#2c5238', '#3e6e4a', '#1c3826'), 'shelf': ('#7aa860', '#a2cc80', '#557a44'), 'base': 'wood'},
    'equipment': {'name': 'Equipment', 'rows': None, 'velvet': ('#6a2434', '#8c3448', '#481622'), 'shelf': ('#b86a5a', '#dc9480', '#8a4a3e'), 'base': 'plum'},
    'blessings': {'name': 'Blessings', 'rows': None, 'velvet': ('#253a6c', '#34508e', '#16244a'), 'shelf': ('#7a9ad8', '#a6c2f0', '#5470a8'), 'base': 'marble'},
    'nature': {'name': 'Nature', 'rows': (('leaves', 'mushroom', 'wild_berries', 'honeycomb'), ('wood_log', 'nectar', 'watercress', 'fairy_dust'),
                                          ('willow_twig', 'dryad_seed', 'feather', 'acorn')),
               'velvet': ('#5a4a26', '#76643a', '#3c3018'), 'shelf': ('#b89a5a', '#dcc080', '#8a7040'), 'base': 'wood'},
    'curios': {'name': 'Curios', 'rows': (('cocoa', 'fury', 'luck', 'study'), ('grilled_dace', 'fish_skewer', 'herb_trout', 'river_chowder'),
                                          ('smoked_fish', 'golden_pie', 'hunters_stew', 'feast')),
               'velvet': ('#4a2a5a', '#663c78', '#30183c'), 'shelf': ('#a07ab8', '#c8a2dc', '#74528a'), 'base': 'plum'},
}
LEVELS = 4                                     # how full a case can look: 1..4 quarters of its pictures


def _rows(kind):
    """Its pictures, three shelves of four. Equipment and blessings: twelve with a small picture, spread through the list."""
    c = CASES[kind]
    if c['rows']:
        return c['rows']
    have = sorted(f[:-4] for f in os.listdir(os.path.join(ROOT, 'assets', 'mini')) if f.endswith('.png'))
    ids = [i for i in have if i in GEAR and i.endswith('_blessing') == (kind == 'blessings')]
    ids = ids[::max(1, len(ids) // 12)][:12]
    return tuple(tuple(ids[r * 4:r * 4 + 4]) for r in range(3))


def picture(kind, cid):
    """A thing's own picture, as it stands in a case."""
    if kind in ('creatures', 'equipment', 'blessings'):
        return fit(load_png(os.path.join(ROOT, 'assets', 'mini', f'{cid}.png')))[0]
    if kind == 'curios':
        path = os.path.join(ROOT, 'assets', 'icon', f'{cid}.png')
        if os.path.exists(path):                                                    # (a boost's icon: small, drawn twice as large)
            ic = fit(load_png(path))[0]
            big = Img(ic.w * 2, ic.h * 2)
            big.p = [[c for c in ic.p[y // 2] for _ in range(2)] for y in range(ic.h * 2)]
            return big
    return A.subject(cid)


def case(kind, shown=0):
    """A glass case on its base: three velvet shelves, `shown` of its pictures in it (in order), the rest faint."""
    c = CASES[kind]
    w, h = 84, 80
    im = Img(w, h)
    top, foot = 12, 64
    V, V_L, V_D = c['velvet']
    back = rect(4, 2, w - 5, foot - 1)
    roof = poly([(10, 2), (w - 10, 2), (w - 4, top), (4, top)])
    hole = rect(5, top, w - 6, foot - 1)
    wall = rect(10, 4, w - 11, foot - 1)
    paint(im, roof | hole, V_D)
    paint(im, wall, V)
    paint(im, {(x, y) for x, y in wall if x % 10 == 0}, V_D)                          # velvet in folds
    paint(im, {(x, y) for x, y in hole if x < 10}, V_L)                               # the left wall catches the light
    paint(im, {(9, y) for y in range(top, foot)}, V_D)
    paint(im, {(x, y) for x, y in hole if x > w - 11}, blend(V_D, '#000000', .3))
    shelves = (24, 41, 60)
    S, S_L, S_D = c['shelf']
    for n, y in enumerate(shelves):
        tread = poly([(10, y - 2), (w - 10, y - 2), (w - 5, y + 2), (5, y + 2)])
        paint(im, tread, S)
        paint(im, {p for p in tread if p[1] == y - 2}, S_D)
        paint(im, {p for p in tread if p[1] == y + 1}, S_L)
        paint(im, rect(5, y + 2, w - 6, y + 2), '#a88838')
        paint(im, rect(5, y + 3, w - 6, y + 3), '#5e4818')
        if n < 2:
            A.mixin(im, rect(5, y + 4, w - 6, y + 5), '#12081e', .5)
    rows = _rows(kind)
    order = [cid for row in rows for cid in row]
    for n, (row, y) in enumerate(zip(rows, shelves)):
        long_, tall = ((13, 12), (15, 13), (17, 15))[n]
        apart = (w - 22) / max(1, len(row))
        for i, cid in enumerate(row):
            src = picture(kind, cid)
            pic = A.shrink(src, min(long_ / src.w, tall / src.h, 1))
            cx = 11 + apart * (i + .5)
            x, y0 = round(cx - pic.w / 2), y + 1 - pic.h
            if order.index(cid) < shown:
                A.mixin(im, ell(cx + 1, y + .2, pic.w / 2 + .5, 1.7), '#1a0e28', .62)
                A.over(im, pic, x, y0)
            else:
                A.over(im, A.ghost(pic, '#%02x%02x%02x' % blend(V_L, '#ffffff', .45)[:3], 44, 120), x, y0)
    for sx, sw, a in ((26, 4, .2), (32, 1, .3), (72, 3, .14)):                         # the glass in front
        for y in range(top + 1, foot):
            for i in range(sw):
                p = (sx + i - (y - top) // 3, y)
                if p in hole:
                    im.p[p[1]][p[0]] = blend(im.p[p[1]][p[0]], '#ffffff', a * (1 - (y - top) / 80))
    A.mixin(im, roof, '#7fb4d4', .16)
    for y in range(4, top - 1):
        for x in range(w):
            u = x + (y - 4) * 1.6
            if (24 <= u < 33 and y != 7) or 36 <= u < 38:
                im.p[y][x] = blend(im.p[y][x], '#e8fbff', .62)
    paint(im, rect(10, 2, w - 11, 2), GOLD)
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
    paint(im, rect(1, foot, w - 2, foot), GOLD_L)
    paint(im, rect(1, foot + 1, w - 2, foot + 1), GOLD_D)
    if c['base'] == 'wood':                                                          # a cabinet of dark wood, two drawers
        shade(im, rect(3, foot + 2, w - 4, h - 5), A.WOO, A.WOO_L, A.WOO_D)
        for dx in (8, w // 2 + 2):
            paint(im, rect(dx, foot + 4, dx + w // 2 - 12, foot + 10), A.WOO_D)
            paint(im, rect(dx + 1, foot + 5, dx + w // 2 - 13, foot + 9), A.WOO_L)
            paint(im, rect(dx + 1, foot + 6, dx + w // 2 - 13, foot + 9), A.WOO)
            shade(im, rect(dx + w // 4 - 8, foot + 6, dx + w // 4 - 5, foot + 7), GOLD, GOLD_L, GOLD_D)
        paint(im, rect(1, h - 4, w - 2, h - 4), A.WOO_L)
        paint(im, rect(1, h - 3, w - 2, h - 2), A.WOO_D)
    else:                                                                            # marble: plum or cream, a gold plate
        M, M_L, M_D = (A.PLU, A.PLU_L, A.PLU_D) if c['base'] == 'plum' else (A.MAR, A.MAR_L, A.MAR_D)
        shade(im, rect(3, foot + 2, w - 4, h - 5), M, M_L, M_D)
        for x, y in ((9, foot + 5), (22, foot + 8), (58, foot + 4), (70, foot + 7)):
            paint(im, {(x, y), (x + 1, y), (x + 2, y + 1), (x + 3, y + 1), (x + 4, y + 2)}, M_L)
        shade(im, rect(w // 2 - 6, foot + 5, w // 2 + 5, foot + 9), GOLD, GOLD_L, GOLD_D)
        paint(im, rect(1, h - 4, w - 2, h - 4), M_L)
        paint(im, rect(1, h - 3, w - 2, h - 2), M_D)
    return outline(im)


def count(kind):
    return sum(len(r) for r in _rows(kind))


def level_shown(kind, level):
    """How many pictures stand in a case at a fill level (0..LEVELS)."""
    return round(count(kind) * level / LEVELS)
