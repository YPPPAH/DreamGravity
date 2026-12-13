"""The jeweler's card pictures (48x36): six polished gems and seven pieces of jewellery, each on the jeweler's velvet.

Drawn by hand, in code: a gem is a shape (round, oval, cushion, step cut, pear, a smooth cabochon) shaded facet by facet
with the light from the top left; jewellery is gold bands, chains and settings round them. Each thing is drawn on its own
layer and given a dark outline, as the other card pictures have.

tools/art/build.py draws them with the other cards (CARDS). On its own, for a look:
    python3 tools/art/jewels.py [sheet.png]      writes assets/art/<id>.png (and a contact sheet, if asked)
"""
import math
import os
import sys

import px
from sprite import Sprite

W, H = 48, 36
OUT = os.path.join(os.path.dirname(__file__), '..', '..', 'assets', 'art')
LINE = '#1a0e1c'

# a gem's colours, darkest to lightest: shadow facet, facet, light facet, shine
GEMS = {
    'quartz': ('#8a8aa6', '#c4c4da', '#e8e8f6', '#ffffff'),
    'amber': ('#a8500c', '#e08a1c', '#ffbe4a', '#fff0b8'),
    'ruby': ('#8a1028', '#c8203c', '#f0506a', '#ffd6de'),
    'sapphire': ('#16308c', '#2c5ad0', '#5a90f4', '#e0ecff'),
    'emerald': ('#0c6a32', '#1aa04e', '#4ad884', '#dcffe8'),
    'amethyst': ('#4a2088', '#7a44c4', '#aa7ef0', '#f0e4ff'),
}
GOLD = ('#8a5a10', '#c8901e', '#f0c040', '#fff4c0')


def velvet():
    """The jeweler's velvet: dark plum, a soft light from above, a cushion to set the thing on."""
    img = px.Img(W, H)
    img.bands([(0, '#24142e'), (8, '#2e1a3a'), (18, '#382046')])
    img.glow(24, 14, [(8, '#4a2c5a'), (14, '#422652')], ry=0.8)
    img.disc(24, 31, 21, '#5c2e68', ry=6)
    img.disc(24, 30, 20, '#74407e', ry=5)
    for x in range(8, 40, 3):
        img.put(x, 27 + (x % 2), '#8a5494')        # the nap of the velvet
    return img


def inside(shape, dx, dy):
    """How far a point is from the middle of a shape of half-size 1 (1 is the edge)."""
    if shape == 'cushion':
        return (abs(dx) ** 4 + abs(dy) ** 4) ** 0.25
    if shape == 'step':
        return max(abs(dx), abs(dy), (abs(dx) + abs(dy)) / 1.45)
    if shape == 'pear':                       # round below, to a point above
        k = 1 + max(0.0, -dy) * 0.9
        return math.hypot(dx * k, dy)
    return math.hypot(dx, dy)


def gem(layer, cx, cy, rx, ry, colours, shape='round', cut='facet'):
    """A polished gem on `layer`: facets (eight round the table), steps (an emerald cut) or smooth (a cabochon)."""
    dark, mid, light, shine = colours
    for y in range(int(cy - ry) - 1, int(cy + ry) + 2):
        for x in range(int(cx - rx) - 1, int(cx + rx) + 2):
            dx, dy = (x + 0.5 - cx) / rx, (y + 0.5 - cy) / ry
            d = inside(shape, dx, dy)
            if d > 1:
                continue
            lit = -(dx + dy * 1.2)            # the light from the top left
            if cut == 'smooth':
                c = shine if (d < 0.35 and lit > 0.15) else light if lit > 0.1 - d * 0.3 else mid if lit > -0.55 else dark
            elif cut == 'step':
                ring = int(d * 3.2)
                c = [light, mid, light, dark][min(ring, 3)] if lit > -0.2 else [mid, dark, mid, dark][min(ring, 3)]
                if ring == 0:
                    c = light if lit > -0.3 else mid
            else:
                if d < 0.42:                  # the table, flat on top
                    c = light if lit > -0.35 else mid
                else:
                    sector = int((math.atan2(dy, dx) + math.pi) / (math.pi / 4)) % 8
                    c = (light if sector % 2 else mid) if lit > 0 else (mid if sector % 2 else dark)
            layer.put(x, y, c)
    # the shine: a glint on the table's top left
    sx, sy = round(cx - rx * 0.35), round(cy - ry * 0.4)
    layer.put(sx, sy, shine)
    if rx >= 6:
        layer.put(sx + 1, sy, shine)
        layer.put(sx, sy + 1, light)


def band(layer, cx, cy, rx, ry, thick, colours=GOLD):
    """A ring's band, seen from a little above: its back darker, behind what sits on it."""
    dark, mid, light, shine = colours
    for y in range(int(cy - ry) - 1, int(cy + ry) + 2):
        for x in range(int(cx - rx) - 1, int(cx + rx) + 2):
            dx, dy = (x + 0.5 - cx) / rx, (y + 0.5 - cy) / ry
            ix, iy = (x + 0.5 - cx) / (rx - thick), (y + 0.5 - cy + 0.6) / (ry - thick * 0.7)
            if dx * dx + dy * dy > 1 or ix * ix + iy * iy < 1:
                continue
            front = dy > 0
            c = (light if dx < -0.2 else mid if dx < 0.5 else dark) if front else (mid if dx < 0 else dark)
            if front and -0.55 < dx < -0.3 and dy > 0.6:
                c = shine
            layer.put(x, y, c)


def chain(layer, pts):
    """A gold chain through points: links of light and dark gold."""
    n = 0
    for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
        steps = max(abs(x1 - x0), abs(y1 - y0), 1)
        for i in range(steps):
            x, y = round(x0 + (x1 - x0) * i / steps), round(y0 + (y1 - y0) * i / steps)
            layer.put(x, y, GOLD[2] if n % 2 else GOLD[1])
            n += 1


def ball(layer, x, y, colours=GOLD):
    layer.put(x, y, colours[2])
    layer.put(x + 1, y, colours[1])
    layer.put(x, y + 1, colours[1])
    layer.put(x + 1, y + 1, colours[0])


def outlined(layer):
    """A layer with a dark line round what is on it."""
    out = px.Img(W, H)
    for y in range(H):
        for x in range(W):
            if layer.get(x, y)[3]:
                continue
            if any(layer.get(x + a, y + b)[3] for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1))):
                out.put(x, y, LINE)
    out.paste(layer)
    return out


_BARE = []           # while bare() draws: the thing alone, outlined, no velvet


def on_velvet(layer, shadow=(24, 30, 12), sparkles=()):
    if _BARE:
        return layer if _BARE[-1] == 'raw' else outlined(layer)
    img = velvet()
    sx, sy, sr = shadow
    for x in range(sx - sr, sx + sr + 1):
        for y in (sy, sy + 1):
            if (x + y) % 2 == 0 and abs(x - sx) < sr - (y - sy) * 2:
                img.put(x, y, '#3a1c44')
    thing = Sprite()                          # (pasted as a sprite: tools/art/build.py takes its shape for the index's silhouette)
    thing.img = outlined(layer)
    thing.onto(img)
    for x, y, c in sparkles:
        px.sparkle(img, x, y, '#ffffff', c)
    return img


def polished(name, shape, rx, ry, cut='facet'):
    layer = px.Img(W, H)
    gem(layer, 24, 17, rx, ry, GEMS[name], shape, cut)
    c = GEMS[name][2]
    return on_velvet(layer, (24, 29, rx + 1), [(8, 8, c), (40, 6, c), (37, 22, c)])


def ring(name):
    layer = px.Img(W, H)
    band(layer, 24, 23, 12, 7, 3)
    # the setting: four claws holding the stone on top
    for x, y in ((19, 13), (28, 13), (19, 18), (28, 18)):
        layer.put(x, y, GOLD[2])
    layer.rect(21, 18, 26, 19, GOLD[1])
    gem(layer, 24, 14, 5, 4.5, GEMS[name])
    return on_velvet(layer, (24, 31, 13), [(9, 9, GEMS[name][2]), (39, 12, GEMS[name][2])])


def bracelet():
    layer = px.Img(W, H)
    band(layer, 24, 21, 19, 9, 2)
    for i in range(7):                        # stones round its front
        a = math.pi * (0.15 + 0.7 * i / 6)
        gem(layer, 24 + math.cos(a) * 18, 21 + math.sin(a) * 8.2, 2.2, 2.2, GEMS['quartz'])
    return on_velvet(layer, (24, 31, 18), [(10, 6, '#e8e8f6'), (38, 5, '#e8e8f6')])


def amulet():
    layer = px.Img(W, H)
    chain(layer, [(7, 0), (10, 6), (15, 11), (20, 13)])
    chain(layer, [(41, 0), (38, 6), (33, 11), (28, 13)])
    layer.rect(22, 12, 26, 13, GOLD[2])       # the bail
    gem(layer, 24, 23, 8, 9, GOLD)            # the frame
    gem(layer, 24, 23, 5.5, 6.5, GEMS['amber'], cut='smooth')
    for a in range(0, 360, 45):               # beads of gold round it
        ball(layer, round(24 + math.cos(math.radians(a)) * 8.6) - 1, round(23 + math.sin(math.radians(a)) * 9.6) - 1)
    return on_velvet(layer, (24, 33, 9), [(8, 18, '#ffbe4a'), (39, 22, '#ffbe4a')])


def pendant():
    layer = px.Img(W, H)
    chain(layer, [(10, 0), (16, 8), (22, 13)])
    chain(layer, [(38, 0), (32, 8), (26, 13)])
    layer.rect(22, 12, 26, 14, GOLD[1])
    layer.rect(23, 12, 25, 13, GOLD[2])
    gem(layer, 24, 24, 7, 10, GOLD, 'pear')
    gem(layer, 24, 24.5, 5, 7.5, GEMS['sapphire'], 'pear')
    return on_velvet(layer, (24, 33, 8), [(10, 16, '#5a90f4'), (38, 20, '#5a90f4')])


def brooch():
    layer = px.Img(W, H)
    for a in range(0, 360, 30):               # petals of gold
        x, y = 24 + math.cos(math.radians(a)) * 10.5, 18 + math.sin(math.radians(a)) * 8.5
        gem(layer, x, y, 3.2, 3.2, GOLD, cut='smooth')
    gem(layer, 24, 18, 9.5, 7.5, GOLD, cut='smooth')
    gem(layer, 24, 18, 7, 5.5, GEMS['emerald'], 'step', 'step')
    return on_velvet(layer, (24, 30, 13), [(6, 6, '#4ad884'), (42, 9, '#4ad884')])


def studs():
    layer = px.Img(W, H)
    for cx in (14, 34):
        layer.rect(cx - 1, 22, cx, 27, GOLD[1])           # the post
        layer.put(cx - 1, 27, GOLD[2])
        gem(layer, cx, 17, 6.5, 6.5, GEMS['amethyst'])
        for dx, dy in ((-6, -1), (5, -1), (-1, -7), (-1, 5)):
            layer.put(cx + dx, 17 + dy, GOLD[2])          # its claws
    return on_velvet(layer, (24, 30, 18), [(24, 8, '#aa7ef0'), (24, 26, '#aa7ef0')])


def crown():
    layer = px.Img(W, H)
    # the points: five, the middle one the tallest
    for tip, top in ((9, 13), (16, 9), (24, 5), (32, 9), (39, 13)):
        for y in range(top, 23):
            half = (y - top) * 0.45 + 1
            for x in range(round(tip - half), round(tip + half) + 1):
                layer.put(x, y, GOLD[2] if x < tip else GOLD[1])
        ball(layer, tip - 1, top - 2, GOLD)
    layer.rect(7, 21, 41, 29, GOLD[1])
    layer.rect(7, 21, 41, 22, GOLD[2])
    layer.rect(7, 28, 41, 29, GOLD[0])
    for x in range(8, 41, 2):
        layer.put(x, 23, GOLD[3] if x % 4 == 0 else GOLD[2])
    for cx, g in ((12, 'ruby'), (20, 'sapphire'), (28, 'emerald'), (36, 'amethyst')):
        gem(layer, cx, 25.5, 2.8, 2.8, GEMS[g])
    gem(layer, 24, 14, 2.6, 3.2, GEMS['ruby'])
    return on_velvet(layer, (24, 31, 19), [(5, 6, '#fff4c0'), (44, 8, '#fff4c0'), (40, 3, '#fff4c0')])


PICTURES = {
    'cut_quartz': lambda: polished('quartz', 'round', 10, 9),
    'cut_amber': lambda: polished('amber', 'round', 11, 8.5, 'smooth'),
    'cut_ruby': lambda: polished('ruby', 'round', 12, 9),
    'cut_sapphire': lambda: polished('sapphire', 'cushion', 11, 9),
    'cut_emerald': lambda: polished('emerald', 'step', 12, 9, 'step'),
    'cut_amethyst': lambda: polished('amethyst', 'pear', 9, 11),
    'quartz_bracelet': bracelet,
    'amber_amulet': amulet,
    'ruby_ring': lambda: ring('ruby'),
    'sapphire_pendant': pendant,
    'emerald_brooch': brooch,
    'amethyst_studs': studs,
    'jewel_crown': crown,
}
CARDS = PICTURES


def bare(name, raw=False):
    """A picture's thing alone (outlined, on clear; `raw`: not outlined either): for the jeweler's room, where it stands
    in miniature."""
    _BARE.append('raw' if raw else 1)
    try:
        return PICTURES[name]()
    finally:
        _BARE.pop()


def build(sheet_path=None):
    made = {}
    for name, draw in PICTURES.items():
        img = draw()
        assert img.w == W and img.h == H and img.opaque(), name
        img.save(os.path.join(OUT, f'{name}.png'))
        made[name] = img
    if sheet_path:
        px.sheet(list(made.values()), 5, labels=[n.replace('_', ' ')[:12] for n in made]).save(sheet_path, 5)
    print(f'jewels: {len(made)} card pictures')
    return made


if __name__ == '__main__':
    build(sys.argv[1] if len(sys.argv) > 1 else None)
