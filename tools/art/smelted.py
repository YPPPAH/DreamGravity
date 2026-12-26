"""The smelter's card pictures (48x36): seven metal ingots, a pane of glass and bricks, made from the mine's ore, coal, sand
and clay (js/data/cards.js, smelted()).

Drawn by hand, in code. An ingot is the classic cast bar: wider at the bottom than on top, seen from the front and a
little above, its top lit, its front in the middle tone, its right end in shade (the light from the top left, as on the
ore pictures in materials.py). The colours follow the ore each is smelted from: copper orange-red, tin pale silver-blue,
iron dark blue-grey, bronze (copper and tin) warm brown-gold, gold bright yellow; of the lower floor's ore (deepmine.py)
silver bright and white, mithril pale and sea-blue, glowing. Each lies on the smelter's stone bench, the furnace glowing
behind it.

tools/art/build.py draws them with the other cards (CARDS). On its own, for a look:
    python3 tools/art/smelted.py [sheet.png]     writes assets/art/<id>.png (and a contact sheet, if asked)
"""
import math
import os
import sys

import px
from px import blend, col, hx
from sprite import Sprite

W, H = 48, 36
OUT = os.path.join(os.path.dirname(__file__), '..', '..', 'assets', 'art')
LINE = '#1a1020'

# a metal's colours: deep (the outline's inside), end (in shade), front, top, shine
METALS = {
    'copper': ('#5e2410', '#94401a', '#cf6a2a', '#f29a52', '#ffdcae'),
    'tin': ('#434b5e', '#6e7a92', '#9eabc2', '#d2dbeb', '#ffffff'),
    'iron': ('#23272f', '#3c4252', '#5a6276', '#838da6', '#c6cee0'),
    'bronze': ('#47290f', '#76491f', '#a8743a', '#d4a45a', '#ffe7ac'),
    'gold': ('#6e4206', '#b0720e', '#e4a41c', '#ffd546', '#fffbe0'),
    # (of the ore dug up on the mine's lower floor only: deepmine.py)
    'silver': ('#3c3f4c', '#82879a', '#c6cad6', '#eef0f6', '#ffffff'),
    'mithril': ('#1e4654', '#4a8aa0', '#8ed2e2', '#d0f6fc', '#ffffff'),
    # (of each floor further down's own ore, 2026-12-26: deepfinds.py)
    'cobalt': ('#0e1a4a', '#1c3a96', '#2c5ee0', '#78a4ff', '#e0ecff'),
    'platinum': ('#34322f', '#6e6a64', '#a6a29a', '#d8d4cc', '#fdfcf8'),
    'orichalcum': ('#5a1e22', '#a04a40', '#e08066', '#ffbe9a', '#fff2e2'),
    'starmetal': ('#0c0e1e', '#1e2444', '#3a4676', '#7a8ac8', '#eef2ff'),
}
BRICK = ('#4a160e', '#7e2a18', '#b4482a', '#d8704a', '#f4a07a')
GLASS = ('#2e6a6a', '#5aa6a2', '#a6e2d8', '#e4fff8')      # edge, body, light, shine


def bench():
    """The smelter: a sooty brick wall, the furnace's glow behind the middle, a stone bench to lay things on (from y 27)."""
    img = px.Img(W, H)
    img.bands([(0, '#21151d'), (9, '#2a1a22'), (18, '#331f27')])
    img.glow(24, 16, [(8, '#55302b'), (14, '#432625')], ry=.75)
    for y in range(0, 27):                                    # the bricks of the wall, faint
        row = y // 4
        for x in range(W):
            mortar = y % 4 == 3 or (x + (row % 2) * 4) % 8 == 0
            if mortar:
                c = img.get(x, y)
                img.put(x, y, blend(c, hx('#120a10'), .35))
    img.rect(0, 27, W - 1, 31, '#5c5258')                     # the bench's top
    img.rect(0, 27, W - 1, 27, '#7e7278')
    img.rect(0, 32, W - 1, H - 1, '#3a3238')                  # its front
    img.rect(0, 32, W - 1, 32, '#2a2228')
    for x in range(0, W, 5):
        img.put(x + (x // 5) % 3, 29 + (x // 5) % 2, '#6a5f66')   # wear on the stone
        img.put(x + 2, 34, '#463c44')
    for x, y in ((6, 6), (40, 4), (44, 11), (3, 14)):          # embers drifting up from the furnace
        img.put(x, y, px.FIRE['n'] if (x + y) % 2 else px.FIRE['y'])
    return img


def shadow(img, cx, y, rx):
    for x in range(int(cx - rx), int(cx + rx) + 1):
        if abs(x - cx) < rx - 1.5 or (x + y) % 2 == 0:
            img.put(x, y, '#3e3540')
        if abs(x - cx) < rx - 3:
            img.put(x, y + 1, '#4a4048') if (x + y) % 2 else None


def bar(sp, x0, yb, L, D_, h, s, tones, mark=True, rough=0):
    """A bar on `sp`: L long, D_ deep, h high, its sides sloping in by s on top. Its front bottom left corner at (x0, yb).
    The depth goes up and to the right. Returns the pixels of each face."""
    deep, end, front, top, shine = tones
    kx, kz = .5, .7

    def p(x, y, z):
        return (x0 + x + z * kx, yb - y - z * kz)
    F = [p(0, 0, 0), p(L, 0, 0), p(L - s, h, s), p(s, h, s)]
    R = [p(L, 0, 0), p(L, 0, D_), p(L - s, h, D_ - s), p(L - s, h, s)]
    Lf = [p(0, 0, 0), p(s, h, s), p(s, h, D_ - s), p(0, 0, D_)]
    Tp = [p(s, h, s), p(L - s, h, s), p(L - s, h, D_ - s), p(s, h, D_ - s)]
    faces = {}
    for name, poly, c in (('left', Lf, blend(col(front), col(top), .5)), ('right', R, end), ('front', F, front), ('top', Tp, top)):
        m = sp.mask([poly])
        sp.fill(m, c)
        faces[name] = m
    for k in faces:                                           # (each pixel belongs to the face drawn last over it)
        for j in ('right', 'front', 'top'):
            if j != k and list(faces).index(j) > list(faces).index(k):
                faces[k] -= faces[j]
    top_m, front_m = faces['top'], faces['front']
    # the edges catch the light: the front's top edge, the top's left edge
    for x, y in front_m:
        if (x, y - 1) in top_m:
            sp.img.p[y][x] = col(top if rough else shine)
    for x, y in top_m:
        if (x - 1, y) not in top_m and (x, y) not in front_m:
            sp.img.p[y][x] = col(shine)
    for x, y in faces['right']:                               # the end's bottom darker
        if (x, y + 1) not in faces['right']:
            sp.img.p[y][x] = col(deep)
    foot = max(y for _, y in front_m)
    for x, y in front_m:                                      # the front's foot in shade, dithered up into it
        if y == foot or (y == foot - 1 and (x + y) % 2 == 0):
            sp.img.p[y][x] = col(end)
    if mark:                                                  # a stamp cast in the top: a small sunk square
        tx = sum(x for x, _ in top_m) / len(top_m)
        ty = sum(y for _, y in top_m) / len(top_m)
        cx, cy = round(tx), round(ty)
        for dx in range(-2, 2):
            sp.img.put(cx + dx, cy - 1, col(end))
            sp.img.put(cx + dx, cy, col(front))
        sp.img.put(cx + 1, cy, col(shine))
    if rough:                                                 # a brick's grain: specks over its faces
        for m in faces.values():
            for x, y in m:
                hsh = ((x * 73856093) ^ (y * 19349663)) % 97
                if hsh < 6 and (x, y) not in faces['right']:
                    sp.img.p[y][x] = col(end)
                elif hsh < 4:
                    sp.img.p[y][x] = col(deep)
    return faces


def ingot(metal):
    img = bench()
    t = METALS[metal]
    shadow(img, 25, 31, 17)
    sp = Sprite(48, 36, 0, 0, 1)
    f = bar(sp, 7, 30.5, 28, 12, 8, 3, t)
    sp.outline(LINE)
    for x, y in ((14, 17), (15, 17), (16, 17), (15, 16)):        # a glint on the top's left
        if (x, y) in f['top']:
            sp.img.put(x, y, col('#ffffff'))
    sp.onto(img)
    px.sparkle(img, 13, 17, hx('#ffffff'), hx(t[4]))
    px.sparkle(img, 41, 8, hx('#ffffff'), hx(t[3]))
    return img


def stack(metal, aura=None):
    """Three bars: two side by side on the bench, one across them on top. `aura`: a glow of the metal's own about them
    (mithril's)."""
    img = bench()
    t = METALS[metal]
    if aura:
        for y in range(H):
            for x in range(W):
                d = math.hypot(x + .5 - 24, (y + .5 - 20) * 1.3) / 19
                if d < 1:
                    k = round((1 - d) * .6 * 5 + (.5 if (x + y) % 2 else 0)) / 5
                    if k > 0:
                        img.put(x, y, blend(img.get(x, y), hx(aura), min(k, .6)))
    shadow(img, 24, 31, 20)
    back = Sprite(48, 36, 0, 0, 1)
    bar(back, 4, 31.5, 18, 10, 7, 2.2, t)
    bar(back, 22, 31.5, 18, 10, 7, 2.2, t)
    back.outline(LINE)
    back.onto(img)
    top = Sprite(48, 36, 0, 0, 1)
    f = bar(top, 12, 21.5, 22, 8, 7, 2.4, t)
    top.outline(LINE)
    for x, y in ((17, 11), (18, 11), (19, 11)):
        if (x, y) in f['top']:
            top.img.put(x, y, col('#ffffff'))
    top.onto(img)
    px.sparkle(img, 18, 10, hx('#ffffff'), hx(t[4]))
    px.sparkle(img, 7, 9, hx('#ffffff'), hx(t[3]))
    px.sparkle(img, 42, 13, hx('#ffffff'), hx(t[3]))
    if aura:                                                  # motes of its light about it
        for x, y in ((4, 16), (11, 4), (30, 3), (44, 7), (39, 20)):
            img.put(x, y, t[3] if (x + y) % 2 else t[2])
    return img


def stars(img, pts):
    """Specks of starlight on bars of starmetal."""
    for x, y in pts:
        img.put(x, y, '#ffffff')
    return img


def bricks():
    img = bench()
    shadow(img, 24, 31, 20)
    back = Sprite(48, 36, 0, 0, 1)
    bar(back, 3, 31.5, 18, 10, 7, 0, BRICK, mark=False, rough=1)
    bar(back, 22, 31.5, 18, 10, 7, 0, BRICK, mark=False, rough=1)
    back.outline(LINE)
    back.onto(img)
    top = Sprite(48, 36, 0, 0, 1)
    f = bar(top, 12, 21.5, 20, 8, 7, 0, BRICK, mark=False, rough=1)
    # the frog: the dent pressed in the top brick
    tx = sum(x for x, _ in f['top']) / len(f['top'])
    ty = sum(y for _, y in f['top']) / len(f['top'])
    for dx in range(-5, 5):
        for dy in (-1, 0):
            x, y = round(tx) + dx + (1 if dy < 0 else 0), round(ty) + dy
            if (x, y) in f['top']:
                top.img.put(x, y, col(BRICK[1] if dy < 0 else BRICK[2]))
    top.outline(LINE)
    top.onto(img)
    return img


def glass():
    """A pane standing on the bench, leaning back a little: the wall and the glow seen through it, greener at its edges."""
    img = bench()
    shadow(img, 25, 31, 15)
    edge, body, light, shine = GLASS
    sp = Sprite(48, 36, 0, 0, 1)
    pane = [(11, 30.5), (35, 30.5), (37, 7), (14, 5)]          # its face, leaning back to the right
    thick = [(35, 30.5), (37.6, 29.4), (39.6, 6.2), (37, 7)]     # its right edge, seen side on
    rim = [(11, 30.5), (35, 30.5), (37.6, 29.4), (13.6, 29.4)]
    fm = sp.mask([pane])
    tm = sp.mask([thick, rim]) - fm
    for x, y in fm:                                           # see-through: the bench and wall behind, tinted
        under = img.get(x, y)
        sp.img.p[y][x] = blend(under, hx(body), .55)
    for x, y in fm:                                           # a lighter rim inside the edge, where the glass is thicker
        if any((x + a, y + b) not in fm for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1), (2, 0), (-2, 0))):
            sp.img.p[y][x] = blend(sp.img.p[y][x], hx(light), .55)
    sp.fill(tm, edge)
    for x, y in tm:
        if (x, y - 1) not in tm and (x, y) in sp.mask([rim]):
            sp.img.p[y][x] = col(body)
    for x, y in fm:                                           # two bands of shine across it, slanting
        u = x + y * .55
        if 27 <= u < 30 or 33 <= u < 34:
            if 8 < y < 28 and (x, y) not in tm:
                sp.img.p[y][x] = blend(sp.img.p[y][x], hx(shine), .75 if 28 <= u < 29 or u >= 33 else .5)
    sp.outline(LINE)
    sp.onto(img)
    px.sparkle(img, 33, 9, hx('#ffffff'), hx(light))
    px.sparkle(img, 8, 12, hx('#ffffff'), hx(light))
    return img


PICTURES = {
    'copper_ingot': lambda: ingot('copper'),
    'tin_ingot': lambda: ingot('tin'),
    'iron_ingot': lambda: ingot('iron'),
    'bronze_ingot': lambda: stack('bronze'),
    'gold_ingot': lambda: stack('gold'),
    'silver_ingot': lambda: stack('silver'),
    'mithril_ingot': lambda: stack('mithril', aura='#2e7a8c'),
    'cobalt_ingot': lambda: stack('cobalt'),
    'platinum_ingot': lambda: stack('platinum'),
    'orichalcum_ingot': lambda: stack('orichalcum', aura='#8a3a30'),
    'starmetal_ingot': lambda: stars(stack('starmetal', aura='#2a3a86'), ((10, 26), (30, 27), (21, 14), (36, 24), (15, 23))),
    'glass': glass,
    'brick': bricks,
}
CARDS = PICTURES


def build(sheet_path=None):
    made = {}
    for name, draw in PICTURES.items():
        img = draw()
        assert img.w == W and img.h == H and img.opaque(), name
        img.save(os.path.join(OUT, f'{name}.png'))
        made[name] = img
    if sheet_path:
        px.sheet(list(made.values()), 4, labels=[n.replace('_', ' ')[:12] for n in made]).save(sheet_path, 4)
    print(f'smelted: {len(made)} card pictures')
    return made


if __name__ == '__main__':
    build(sys.argv[1] if len(sys.argv) > 1 else None)
