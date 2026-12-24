"""The Moss Giant (js/game/giant.js): the weekly boss in the Forest, drawn by hand in pixels.

    python3 tools/art/giant.py          writes assets/mini/moss_giant.png (the world sprite, 84x96, feet at the bottom),
                                        assets/art/moss_giant.png (its card picture, 48x36: its upper body before the
                                        cliff) and assets/map/giant.png (its little figure, for the world map)

A hulk of stacked stones: a small head sunk between two boulder shoulders, arms hanging to the ground with stone fists,
moss on every top, a sapling growing out of its crown, amber eyes and teal runes glowing in the cracks of its chest.
Lit from the top left, outlined in the set's dark (px.D), stone blocks parted by darker seams.
"""
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
from px import Img, D, hx, T  # noqa: E402

ROOT = os.path.join(os.path.dirname(__file__), '..', '..')
# drawn on a grid of 56 x 64 (the shapes below), and filled at S times that: 84 x 96 pixels, so it stands
# taller than the Forest's trees, at the world's own pixel size
S = 1.5
GW, GH = 56, 64
W, H = round(GW * S), round(GH * S)

# stone: a warm moss-grey, apart from the cool lilac grey of the Forest's cliff behind it
STONE = [hx('#2e2934'), hx('#47414c'), hx('#5d5761'), hx('#767076'), hx('#908a8b'), hx('#aca6a2'), hx('#c9c3bb')]
SEAM = hx('#26212b')
MOSS = [hx('#1f4a2a'), hx('#316a32'), hx('#4a8a38'), hx('#6caa40'), hx('#9cce52')]
EYE = [hx('#a8561a'), hx('#ffb84a'), hx('#fff1a8')]
RUNE = [hx('#1f6f66'), hx('#3fc4a8'), hx('#b6ffe6')]
BARK = [hx('#3a2618'), hx('#5e3c2a'), hx('#8a5e44')]
LEAF = [hx('#2f7f4c'), hx('#5aa847'), hx('#9ad05a')]


def inside(x, y, pts):
    """Whether the pixel (x, y) (its middle) is inside the polygon pts (even-odd)."""
    px_, py_ = x + 0.5, y + 0.5
    hit = False
    n = len(pts)
    for i in range(n):
        x0, y0 = pts[i]
        x1, y1 = pts[(i + 1) % n]
        if (y0 > py_) != (y1 > py_) and px_ < x0 + (py_ - y0) * (x1 - x0) / (y1 - y0):
            hit = not hit
    return hit


def sc(pts):
    return [(x * S, y * S) for x, y in pts]


def mask(pts):
    """The pixels of a shape of the 56 x 64 grid, filled at its scale."""
    pts = sc(pts)
    return {(x, y) for y in range(H) for x in range(W) if inside(x, y, pts)}


def mirror(pts):
    return [(GW - x, y) for x, y in pts][::-1]


def at(x, y):
    """A point of the 56 x 64 grid, as a pixel."""
    return round(x * S), round(y * S)


def line(img, a, b, c, every=None):
    """A line of pixels from grid point a to b (`every`: [n, colour]: each n-th pixel in another colour)."""
    (x0, y0), (x1, y1) = at(*a), at(*b)
    n = max(abs(x1 - x0), abs(y1 - y0), 1)
    pts = []
    for i in range(n + 1):
        p = (round(x0 + (x1 - x0) * i / n), round(y0 + (y1 - y0) * i / n))
        if p not in pts:
            pts.append(p)
    for i, (x, y) in enumerate(pts):
        img.put(x, y, every[1] if every and i % every[0] == every[0] - 1 else c)
    return pts


# ---- the blocks, back to front: (name, polygon, light). light shifts the block's ramp (+1 lighter, -1 darker).
# A hunched hulk: the shoulders high, the head low between them, the arms hanging wide to fists on the ground,
# daylight between arm and body.
L_LEG = [(16, 46), (25, 46), (26, 54), (27, 61), (13, 61), (14, 54)]
WAIST = [(16, 41), (40, 41), (39, 50), (17, 50)]
TORSO = [(13, 17), (43, 17), (42, 30), (39, 40), (17, 40), (14, 30)]
CHEST_L = [(14, 20), (28, 21), (27, 31), (17, 33), (15, 28)]
CHEST_R = [(28, 21), (42, 20), (41, 28), (39, 33), (29, 31)]
BELLY = [(18, 32), (28, 31), (38, 32), (40, 37), (37, 44), (31, 47), (25, 47), (19, 44), (16, 37)]
L_SHOULDER = [(2, 15), (6, 9), (13, 6), (19, 8), (23, 14), (21, 22), (13, 25), (5, 24), (2, 20)]
L_UPPER = [(2, 21), (12, 22), (11, 33), (4, 36), (1, 29)]
L_FORE = [(1, 34), (10, 33), (11, 45), (2, 46), (0, 40)]
L_FIST = [(0, 46), (4, 43), (11, 43), (14, 47), (14, 55), (11, 58), (2, 58), (0, 54)]
HEAD = [(21, 13), (25, 9), (31, 9), (35, 13), (36, 19), (33, 25), (23, 25), (20, 19)]
BROW = [(20, 13), (28, 16), (36, 13), (36, 16), (28, 19), (20, 16)]
JAW = [(23, 20), (33, 20), (32, 25), (24, 25)]
NOSE = [(27.6, 17.6), (28.4, 17.6), (29.8, 21.4), (26.2, 21.4)]
SOCKET = [(21.8, 17.2), (26.4, 18.8), (26, 20.2), (22.2, 19.6)]

BLOCKS = [
    ('lleg', L_LEG, 0), ('rleg', mirror(L_LEG), -1),
    ('waist', WAIST, -1),
    ('torso', TORSO, -1),
    ('belly', BELLY, 0), ('chestl', CHEST_L, 1), ('chestr', CHEST_R, 0),
    ('lupper', L_UPPER, 0), ('rupper', mirror(L_UPPER), -1),
    ('lfore', L_FORE, 0), ('rfore', mirror(L_FORE), -1),
    ('lfist', L_FIST, 1), ('rfist', mirror(L_FIST), 0),
    ('lsh', L_SHOULDER, 1), ('rsh', mirror(L_SHOULDER), 0),
    ('head', HEAD, 0), ('jaw', JAW, -1), ('brow', BROW, 1), ('nose', NOSE, 1),
]


# a line across a block: the side to its right (going from the first point to the second) turns from the light
FACETS = {
    'lsh': ((22, 9), (10, 25)), 'rsh': ((44, 6), (36, 24)),
    'torso': ((30, 17), (30, 43)), 'belly': ((36, 31), (30, 47)), 'chestl': ((26, 21), (20, 33)), 'chestr': ((41, 20), (33, 32)),
    'lupper': ((10, 21), (4, 37)), 'rupper': ((52, 21), (46, 37)),
    'lfist': ((12, 43), (6, 58)), 'rfist': ((54, 46), (48, 58)),
    'head': ((33, 9), (29, 25)), 'lleg': ((24, 46), (20, 61)), 'rleg': ((40, 46), (36, 61)),
}
# cracks: dark lines, lit along their upper left side
CRACKS = [
    [(6, 13), (7, 14), (7, 15), (8, 16), (8, 17)], [(47, 15), (46, 16), (46, 17), (47, 18)],
    [(15, 34), (16, 35), (16, 36)], [(37, 36), (38, 37)], [(20, 51), (21, 52), (21, 53)],
    [(33, 52), (34, 53), (34, 54)], [(3, 28), (4, 29), (4, 30)], [(50, 31), (51, 32)], [(22, 38), (23, 39), (24, 39)], [(33, 41), (34, 42)],
]


def draw_giant():
    img = Img(W, H)
    owner = {}                       # pixel -> block name (the topmost)
    shade = {}
    masks = {}
    for name, pts, light in BLOCKS:
        m = mask(pts)
        masks[name] = m
        for p in m:
            owner[p] = name
    def run(m, x, y, dx, dy, cap=3):
        n = 0
        while n < cap and (x + dx * (n + 1), y + dy * (n + 1)) in m:
            n += 1
        return n
    for name, pts, light in BLOCKS:
        m = masks[name]
        ys = [y for _, y in m]
        y0, y1 = min(ys), max(ys)
        facet = FACETS.get(name)
        for (x, y) in m:
            if owner[(x, y)] != name:
                continue
            up, left, down, right = run(m, x, y, 0, -1), run(m, x, y, -1, 0), run(m, x, y, 0, 1), run(m, x, y, 1, 0)
            k = 3 + light
            if up == 0 and left == 0:
                k += 3
            elif up == 0 or left == 0:
                k += 2
            elif up == 1 or left == 1:
                k += 1
            if down == 0 and right == 0:
                k -= 2
            elif down == 0 or right == 0:
                k -= 1
            if y > y0 + (y1 - y0) * 0.7 and up > 1 and left > 1:
                k -= 1
            if facet:
                (ax, ay), (bx, by) = sc(facet)
                if (bx - ax) * (y + 0.5 - ay) - (by - ay) * (x + 0.5 - ax) < 0 and up > 0 and left > 0:
                    k -= 1
            # a few pocks in the face of the stone (fixed, not random: the same each run)
            if ((x * 7 + y * 13) % 31 == 0) and up > 1 and left > 1 and down > 1 and right > 1:
                k -= 1
            shade[(x, y)] = max(0, min(len(STONE) - 1, k))
    for (x, y), k in shade.items():
        img.put(x, y, STONE[k])
    # seams: where one block meets another below or to its right, a dark line on the upper block's edge
    for (x, y), name in owner.items():
        for nx, ny in ((x + 1, y), (x, y + 1)):
            other = owner.get((nx, ny))
            if other and other != name:
                img.put(x, y, SEAM)
    for crack in CRACKS:
        for a, b in zip(crack, crack[1:]):
            for x, y in line(Img(W, H), a, b, SEAM):
                if (x, y) in owner:
                    img.put(x, y, SEAM)
                    if (x - 1, y - 1) in owner:
                        img.put(x - 1, y - 1, STONE[5])
    return img, owner, masks


def moss(img, masks, name, depth, drips=(), seed=1):
    """Moss over the top of a block: `depth` deep (grid pixels; a list by the block's columns from its left, as many as
    there are, or one number), lit along its top, tufts poking up; strands hanging down (drips: [(grid x, length)])."""
    m = masks[name]
    cols = sorted({x for x, _ in m})
    tops = {x: min(y for xx, y in m if xx == x) for x in cols}
    for i, x in enumerate(cols):
        top = tops[x]
        g = depth[min(len(depth) - 1, i * len(depth) // len(cols))] if isinstance(depth, (list, tuple)) else depth
        d = max(1, round(g * S + ((x * 7 + seed * 3) % 3) - 1))
        for j in range(d):
            y = top + j
            if (x, y) not in m:
                break
            k = 3 if j == 0 else 2 if j < d - 1 else 1
            if j == 0 and (x + seed) % 3 == 0:
                k = 4
            if j == 1 and (x * 3 + seed) % 5 == 0:
                k = 3
            img.put(x, y, MOSS[k])
        # tufts poking above the stone, two high now and then
        if (x * 5 + seed) % 4 == 0:
            img.put(x, top - 1, MOSS[3] if (x + seed) % 2 else MOSS[2])
            if (x * 3 + seed) % 7 == 0:
                img.put(x, top - 2, MOSS[4])
    for gx, n in drips:
        x = round(gx * S)
        if x not in tops:
            continue
        g = depth[0] if isinstance(depth, (list, tuple)) else depth
        y0 = tops[x] + round(g * S)
        for j in range(round(n * S)):
            img.put(x, y0 + j, MOSS[1] if j < round(n * S) - 1 else MOSS[0])
            if j < round(n * S) - 2 and (x + j + seed) % 3 == 0:
                img.put(x + 1, y0 + j, MOSS[2])


def outline(img):
    out = img.copy()
    for y in range(H):
        for x in range(W):
            if img.get(x, y)[3]:
                continue
            if any(img.get(x + dx, y + dy)[3] for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))):
                out.put(x, y, D)
    img.p = out.p


def blob(img, cx, cy, r, ramp):
    """A clump of leaves (a small disc of pixels), lit on its top left."""
    for y in range(round(cy - r), round(cy + r) + 1):
        for x in range(round(cx - r), round(cx + r) + 1):
            dx, dy = x - cx, y - cy
            if dx * dx + dy * dy <= r * r + 0.5:
                img.put(x, y, ramp[2] if dx + dy < -r * 0.6 else ramp[0] if dx + dy > r * 0.7 else ramp[1])


def giant():
    img, owner, masks = draw_giant()
    # moss: thick on the shoulders and the crown, on the fists and the forearms
    moss(img, masks, 'lsh', [3, 4, 5, 4, 5, 6, 5, 4, 4, 5, 4, 3, 3, 3, 2, 2], drips=[(4, 4), (8, 2), (12, 5), (17, 3)], seed=1)
    moss(img, masks, 'rsh', [2, 2, 3, 3, 4, 3, 4, 5, 4, 4, 5, 5, 4, 3, 3, 2], drips=[(39, 3), (43, 5), (48, 3), (51, 2)], seed=2)
    moss(img, masks, 'head', [2, 3, 3, 4, 3, 3, 3, 4, 3, 2, 2, 3], seed=3)
    moss(img, masks, 'lfist', [2, 3, 3, 2, 2, 2, 1, 1, 1], drips=[(3, 2), (8, 1)], seed=4)
    moss(img, masks, 'rfist', [1, 1, 1, 2, 2, 2, 3, 3, 2], drips=[(52, 2), (47, 1)], seed=5)
    moss(img, masks, 'lfore', [1, 2, 1, 1, 2, 1, 1], seed=7)
    # the eyes: deep sockets under the frowning brow, amber light in each
    for sock in (SOCKET, mirror(SOCKET)):
        for p in mask(sock):
            img.put(*p, STONE[0])
    for cx in (24.2, 31.8):
        x, y = at(cx, 18.6)
        for dx, dy, c in ((-1, 0, EYE[1]), (0, 0, EYE[2]), (1, 0, EYE[2]), (2, 0, EYE[1]), (-1, 1, EYE[0]), (0, 1, EYE[1]), (1, 1, EYE[1]), (2, 1, EYE[0])):
            img.put(x + dx, y + dy, c)
    # the mouth: a crack across the jaw, its corners down
    line(img, (24.6, 23), (31.4, 23), STONE[0])
    line(img, (24, 23.6), (24.6, 23), SEAM)
    line(img, (31.4, 23), (32, 23.6), SEAM)
    # a mossy beard hanging from the jaw
    for i, x in enumerate(range(at(23.4, 0)[0], at(32.8, 0)[0] + 1)):
        n = (3, 5, 4, 6, 5, 7, 6, 5, 7, 6, 4, 5, 3, 4, 2)[i % 15]
        y0 = at(0, 24.4)[1]
        for j in range(n):
            img.put(x, y0 + j, MOSS[3] if j == 0 and i % 2 else MOSS[2] if j < 2 else MOSS[1] if j < n - 1 else MOSS[0])
    # a sapling out of the crown, a little to the right: bark and leaf clumps
    line(img, (31, 10.4), (31.2, 2.6), BARK[1], every=(3, BARK[2]))
    line(img, (31.2, 6.2), (29, 4.2), BARK[1])
    line(img, (31.2, 4.8), (33.2, 3.2), BARK[0])
    for (gx, gy, r) in ((28.4, 3.6, 2.2), (31.4, 1.6, 2.4), (33.8, 2.8, 2.0), (30.2, 2.4, 1.6)):
        blob(img, gx * S, gy * S, r, LEAF)
    # runes: teal light in the cracks of the chest, a zig-zag each side, and a spark at the heart
    zig = [(17, 23), (18.4, 25), (18.6, 26.4), (20.2, 27.4), (22.2, 28.2), (22.6, 29.6)]
    for path in (zig, [(GW - x, y) for x, y in zig]):
        for a, b in zip(path, path[1:]):
            line(img, a, b, RUNE[1], every=(3, RUNE[2]))
    hx_, hy_ = at(28, 31.6)
    for dx, dy, c in ((0, -2, RUNE[1]), (-1, -1, RUNE[1]), (0, -1, RUNE[2]), (1, -1, RUNE[1]), (-2, 0, RUNE[0]), (-1, 0, RUNE[2]), (0, 0, RUNE[2]),
                      (1, 0, RUNE[2]), (2, 0, RUNE[0]), (-1, 1, RUNE[1]), (0, 1, RUNE[2]), (1, 1, RUNE[1]), (0, 2, RUNE[1])):
        img.put(hx_ + dx, hy_ + dy, c)
    # knuckles: seams on each fist
    for fx in (4, 7, 10):
        line(img, (fx, 52.6), (fx, 55.2), SEAM)
        line(img, (GW - fx, 52.6), (GW - fx, 55.2), SEAM)
    # toes: the feet parted
    for x in (18, 22):
        line(img, (x, 58.6), (x, 60.4), SEAM)
        line(img, (GW - x, 58.6), (GW - x, 60.4), SEAM)
    # a red mushroom on the left forearm, and flowers in the moss
    mx, my = at(4.6, 37.6)
    for dx, c in ((-2, '#8a2a22'), (-1, '#d04a3a'), (0, '#f07a5e'), (1, '#e85a44'), (2, '#8a2a22')):
        img.put(mx + dx, my, hx(c))
    for dx, c in ((-1, '#b83a2e'), (0, '#ffe8d8'), (1, '#b83a2e')):
        img.put(mx + dx, my - 1, hx(c))
    img.put(mx, my + 1, hx('#e8e0d0'))
    img.put(mx, my + 2, hx('#c8c0b0'))
    for gx, gy, c in ((10, 7.4, '#ffe07a'), (15, 8.2, '#f8f0f0'), (44, 9.2, '#f0a0d8'), (24, 11.4, '#ffe07a'), (49, 13, '#f8f0f0'), (6, 10.6, '#f0a0d8')):
        x, y = at(gx, gy)
        img.put(x, y, hx(c))
        img.put(x, y + 1, MOSS[1])
    outline(img)
    return img


def card(sprite):
    """The card picture, 48x36: the Giant's upper body before the cliff, a dusk-green sky over the Forest
    (`sprite`: the Giant drawn at the grid's own size, 56 x 64, so head, shoulders and chest fit)."""
    c = Img(48, 36)
    sky = [hx('#2a3b4a'), hx('#34505a'), hx('#3f6460')]
    for y in range(36):
        for x in range(48):
            c.put(x, y, sky[min(2, y // 6)] if (y % 6 != 5 or (x + y) % 2) else sky[min(2, y // 6 + 1)])
    # the cliff: lilac-grey ledges, as the Forest's, behind
    cliff = [hx('#3d384c'), hx('#5a546a'), hx('#6e677c'), hx('#868093')]
    for x in range(48):
        top = 14 + (3 if (x // 7) % 2 else 0) + (1 if x % 7 == 3 else 0)
        for y in range(top, 36):
            k = 1 if y == top else 2 if (x + y // 4) % 5 else 0
            if y == top:
                k = 3
            c.put(x, y, cliff[k])
        for y in range(top + 4, 36, 5):
            c.put(x, y, cliff[0])
    # pines on the cliff top, far away
    for tx in (2, 9, 38, 45):
        for j in range(5):
            for dx in range(-(j // 2), j // 2 + 1):
                c.put(tx + dx, 9 + j + (3 if (tx // 7) % 2 else 0), hx('#24502e') if dx else hx('#2f6b3a'))
    c.paste(sprite, -(sprite.w // 2 - 24), -1)
    # the frame's dark at the bottom: the giant stands in the card
    return c


# its little figure on the world map, drawn by hand: mossy shoulders, amber eyes, fists down to the ground
MAP_FIGURE = [
    '.ggg.ggg.ggg.',
    'gGgGgaGagGgGg',
    'abbbcebecbbbc',
    'abbbbcbcbbbbc',
    'abc.abrbc.abc',
    'abc.abbbc.abc',
    'abc.abbbc.abc',
    'ggc.abbbc.ggc',
    'abc.ab.bc.abc',
    'abc.ab.bc.abc',
]
MAP_PAL = {'g': MOSS[3], 'G': MOSS[1], 'a': STONE[5], 'b': STONE[3], 'c': STONE[1], 'e': EYE[2], 'r': RUNE[1]}


def map_figure():
    w, h = len(MAP_FIGURE[0]) + 2, len(MAP_FIGURE) + 2
    m = Img(w, h)
    m.blit(MAP_FIGURE, MAP_PAL, 1, 1)
    out = m.copy()
    for y in range(h):
        for x in range(w):
            if not m.get(x, y)[3] and any(m.get(x + dx, y + dy)[3] for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))):
                out.put(x, y, D)
    return out


def at_scale(s):
    """Sets the size the Giant is filled at (S): 1.5 for the world, 1 for the card."""
    global S, W, H
    S = s
    W, H = round(GW * S), round(GH * S)


if __name__ == '__main__':
    at_scale(1)
    small = giant()
    at_scale(1.5)
    g = giant()
    g.save(os.path.join(ROOT, 'assets', 'mini', 'moss_giant.png'))
    card(small).save(os.path.join(ROOT, 'assets', 'art', 'moss_giant.png'))
    map_figure().save(os.path.join(ROOT, 'assets', 'map', 'giant.png'))
    if len(sys.argv) > 1:
        g.save(sys.argv[1], scale=8)
        card(small).save(sys.argv[1].replace('.png', '-card.png'), scale=8)
