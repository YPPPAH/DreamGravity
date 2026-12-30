"""Sealed card packs, 40x52, transparent outside the pack."""
import math

from px import FIRE, FLAME_ICON, Img, T, blend, hx, pal, sparkle

W, H = 40, 52
O = '#1a1020'
X0, X1, Y0, Y1 = 5, 34, 2, 49


def _emblem_star(img, cx, cy, c1, c2):
    for r in range(0, 6):
        for dx, dy in ((r, 0), (-r, 0), (0, r), (0, -r)):
            img.put(cx + dx, cy + dy, c1 if r < 4 else c2)
    for dx, dy in ((1, 1), (-1, 1), (1, -1), (-1, -1), (2, 2), (-2, 2), (2, -2), (-2, -2)):
        img.put(cx + dx, cy + dy, c1 if abs(dx) == 1 else c2)
    img.put(cx, cy, '#ffffff')


def _emblem_flame(img, cx, cy, *_):
    img.blit(FLAME_ICON, FIRE, cx - 4, cy - 6)


def _emblem_drop(img, cx, cy, *_):
    g = ["....b....", "...bBb...", "...bBb...", "..bBBBb..", ".bBWBBBb.", ".bBWBBBb.", "bBBWBBBBb", "bBBBBBBdb", "bBBBBBddb", ".bBBBddb.", "..bbbbb.."]
    img.blit(g, pal(b='#1b4f96', B='#6fc3ff', W='#ffffff', d='#2f7fd0'), cx - 4, cy - 6)


def _emblem_leaf(img, cx, cy, *_):
    g = ["......ggg", "....ggGGg", "...gGGGGg", "..gGGGgGg", ".gGGGgGGg", ".gGGgGGg.", "gGGgGGGg.", "gGgGGGg..", "ggGGGg...", "bgggg....", "b........"]
    img.blit(g, pal(g='#1f6a2c', G='#7fd85a', b='#8f5d36'), cx - 4, cy - 6)


def _emblem_swirl(img, cx, cy, *_):
    g = ["..wwwww..", ".w.....w.", "w..www..w", "w.w...w.w", "w.w.w.w.w", "w.w.ww..w", "w..w...w.", ".w..www..", "..w......", "...wwwww.", "........."]
    img.blit(g, pal(w='#ffffff'), cx - 4, cy - 5)


def _emblem_sun(img, cx, cy, c1, c2):
    for a in range(0, 360, 45):
        for r in (5, 6):
            img.put(round(cx + r * math.cos(math.radians(a))), round(cy + r * math.sin(math.radians(a))), c2)
    for dy in range(-3, 4):
        for dx in range(-3, 4):
            if dx * dx + dy * dy <= 10:
                img.put(cx + dx, cy + dy, c1)
    img.put(cx - 1, cy - 1, '#ffffff')


def _emblem_mutation(img, cx, cy, *_):
    """A star whose four arms are four colours, gold in the middle: what is inside is not plain."""
    arms = (((1, 0), '#ff5a5a'), ((0, 1), '#5ae87a'), ((-1, 0), '#4ad0ff'), ((0, -1), '#d06aff'))
    for (dx, dy), c in arms:
        for r in range(1, 7):
            img.put(cx + dx * r, cy + dy * r, c if r < 5 else blend(hx(c), hx('#ffffff'), .45))
    for dx, dy in ((1, 1), (-1, 1), (1, -1), (-1, -1)):
        img.put(cx + dx, cy + dy, '#ffd24a')
        img.put(cx + 2 * dx, cy + 2 * dy, '#e89a2c')
    img.put(cx, cy, '#ffffff')


def _emblem_gem(img, cx, cy, *_):
    """A cut gem in the colour of the tier after Rare: what the best pack may hold."""
    g = ["..ooooooo..", ".oWWLLLLDo.", "oWWLLLLLDDo", "oLLLLLLDDDo", ".oLLLLDDDo.", "..oLLLDDo..", "...oLDDo...", "....oDo....", ".....o....."]
    img.blit(g, pal(o='#0e3a3a', W='#ffffff', L='#7ff0e0', D='#2fa8a0'), cx - 5, cy - 4)


def _emblem_epic(img, cx, cy, *_):
    """A cut gem in the Epic tier's violet, a spark on it: the Epic Pack, the only one that holds Epic creatures."""
    g = ["..ooooooo..", ".oWWLLLLDo.", "oWWLLLLLDDo", "oLLLLLLDDDo", ".oLLLLDDDo.", "..oLLLDDo..", "...oLDDo...", "....oDo....", ".....o....."]
    img.blit(g, pal(o='#2a0a3a', W='#ffffff', L='#e0a8ff', D='#9a4ad0'), cx - 5, cy - 4)
    sparkle(img, cx + 5, cy - 6, '#ffffff', '#ffd24a')


def _emblem_elements(img, cx, cy, *_):
    """Four small stones in a diamond, one of each element's colour: a little of every material."""
    for (dx, dy), c, d in (((0, -5), '#f0704a', '#a8321e'), ((5, 0), '#6fb0ff', '#2f5fa8'), ((0, 5), '#7fc85a', '#3f7a2a'), ((-5, 0), '#e6eef8', '#9aaac0')):
        for x in range(-3, 4):
            for y in range(-3, 4):
                r = abs(x) + abs(y)
                if r == 3:
                    img.put(cx + dx + x, cy + dy + y, O)
                elif r < 3:                                   # lit from the upper left, shaded lower right
                    img.put(cx + dx + x, cy + dy + y, '#ffffff' if (x, y) in ((-1, -1), (-1, 0), (0, -1)) else d if x + y >= 1 else c)


def _emblem_packs(img, cx, cy, *_):
    """Three little packs fanned out, the Starter's, the Beginner's and the Advanced's colours: a pack of packs."""
    for ox, oy, body, light in ((-6, -2, '#2f8a8a', '#6fd0c8'), (2, -2, '#a8323e', '#e0686a'), (-2, -5, '#7a5ad0', '#b8a0f0')):
        for y in range(0, 9):
            for x in range(0, 5):
                edge = x in (0, 4) or y in (0, 8)
                c = O if edge else ('#e6ecf8' if y in (1, 7) else light if x == 1 else body)
                img.put(cx + ox + x, cy + oy + y, c)


def _emblem_clover(img, cx, cy, *_):
    """A four-leaf clover, each leaf a heart, on a short stem, lit from the upper left, a spark on it: the Lucky Pack."""
    g = ["..oo.oo..oo.oo..",
         ".oWLoLLo.oLLoLGo",
         ".oWLLLGo.oLLLGDo",
         ".oLLLGGo.oLLGGDo",
         "..oLLGGooLLGGDo.",
         "...oLGGooLGGDo..",
         "....oooGGooo....",
         "....oooGGooo....",
         "...oLLGooLLGDo..",
         "..oLLGGooLGGGDo.",
         ".oLLGGDo.oLGGGDo",
         ".oLGGGDo.oGGGDDo",
         ".oLGDoDo.oGDoDDo",
         "..oo.oo.s.oo.oo.",
         "........s.......",
         ".......ss......."]
    img.blit(g, pal(o='#0a2410', W='#ffffff', L='#d8ffa0', G='#86e05a', D='#3f9a3a', s='#c8f0a0'), cx - 8, cy - 8)
    sparkle(img, cx + 6, cy - 7, '#ffffff', '#ffd24a')


def _emblem_fish(img, cx, cy, *_):
    """A silver-blue fish swimming right, a bubble over it: the fishing packs (fish of both waters)."""
    g = [".......ooo.......",
         "......oFFFoo.....",
         "o....ooLLLLLoo...",
         "oo..oLWWLLLLLLoo.",
         "oToooLWLLLLLLLeLo",
         "oTTTLLLLLLLLLLLDo",
         "oToooLLLLLLLLLDDo",
         "oo..oDLLLLLLLDDo.",
         "o....ooDDDDDDoo..",
         ".......oFFo......",
         "........oo......."]
    img.blit(g, pal(o='#0e2a4a', L='#9fd8ff', W='#ffffff', D='#3f7fc8', e='#0e1a2a', T='#5f9fe0', F='#5f9fe0'), cx - 8, cy - 5)
    for x, y in ((cx + 6, cy - 7), (cx + 8, cy - 9)):                 # bubbles
        img.put(x, y, '#ffffff')


def _emblem_ore(img, cx, cy, *_):
    """A lump of rock veined with gold and copper, a glint on it: the mining packs (the mine's ores)."""
    g = ["....ooooooo....",
         "..ooLLLLLGGoo..",
         ".oLLWWLLLLGGLo.",
         "oLLWLLLLLLLGLDo",
         "oLLLLCCLLLLLLDo",
         "oLLLCCCCLLLLDDo",
         "oLLLLCCLLLGLDDo",
         "oLLLLLLLLGGGDDo",
         ".oDLLLLLLLGDDo.",
         "..oDDDLLLDDDo..",
         "...ooooooooo..."]
    img.blit(g, pal(o='#1a1a24', L='#b8b8c8', W='#ecECF4', D='#70707e', G='#ffd24a', C='#e8823a'), cx - 7, cy - 5)
    sparkle(img, cx + 6, cy - 6, '#ffffff', '#ffd24a')


def pack(body, dark, light, trim, emblem, ec1='#ffd24a', ec2='#e89a2c'):
    img = Img(W, H)
    body_c, dark_c, light_c, trim_c = hx(body), hx(dark), hx(light), hx(trim)
    for y in range(Y0, Y1 + 1):
        for x in range(X0, X1 + 1):
            crimp = y < Y0 + 5 or y > Y1 - 5
            if crimp:                                              # crimped ends with a zig-zag edge
                edge = (y == Y0 and x % 4 in (0, 1)) or (y == Y1 and x % 4 in (2, 3))
                if edge:
                    continue
                c = trim_c if (x % 2 == 0) else blend(trim_c, dark_c, .45)
            else:
                c = body_c
                if x <= X0 + 2:
                    c = light_c
                elif x >= X1 - 3:
                    c = dark_c
                d = (x - X0) + (y - Y0)
                if 16 <= d <= 19 or 23 <= d <= 24:                 # a diagonal shine across the foil
                    c = blend(c, '#ffffff', .38)
            img.p[y][x] = c
    for x in range(X0, X1 + 1):                                    # seams where the crimp meets the body
        img.put(x, Y0 + 5, dark_c)
        img.put(x, Y1 - 5, dark_c)
    cx, cy = 20, 26
    for y in range(cy - 11, cy + 12):                              # medallion
        for x in range(cx - 11, cx + 12):
            d = math.hypot(x - cx + .5, y - cy + .5)
            if d <= 10.5:
                img.p[y][x] = trim_c if d > 9 else dark_c
    emblem(img, cx, cy, ec1, ec2)
    src = [row[:] for row in img.p]                                # outline
    for y in range(H):
        for x in range(W):
            if src[y][x][3]:
                continue
            for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                nx, ny = x + dx, y + dy
                if 0 <= nx < W and 0 <= ny < H and src[ny][nx][3]:
                    img.p[y][x] = hx(O)
                    break
    return img


def pack_of_packs():
    """The rarest pack: epic purple foil sprinkled with stars, crimped ends in every colour of the rainbow,
    a gold ring, and the three packs fanned out under a gold star."""
    import colorsys
    img = pack('#4a1f8a', '#24104a', '#8a5ad0', PLAIN, _emblem_packs)
    trim = hx(PLAIN)
    for y in range(H):
        for x in range(W):
            c = img.p[y][x]
            if not c[3] or c == hx(O):
                continue
            if y < Y0 + 5 or y > Y1 - 5:                          # rainbow ends, a darker shade on every other pixel
                r, g, b = colorsys.hsv_to_rgb((x - X0) / (X1 - X0 + 1), .55 if x % 2 == 0 else .75, 1 if x % 2 == 0 else .85)
                img.p[y][x] = (int(r * 255), int(g * 255), int(b * 255), 255)
    cx, cy = 20, 26
    for y in range(cy - 11, cy + 12):                               # a gold ring, lit at the top
        for x in range(cx - 11, cx + 12):
            d = math.hypot(x - cx + .5, y - cy + .5)
            if 9 < d <= 10.5:
                img.p[y][x] = hx('#ffe07a' if y < cy - 3 else '#ffd24a' if y < cy + 4 else '#e89a2c')
    for dx, dy in ((0, -9), (0, -8), (0, -7), (-1, -8), (1, -8)):  # the star over the packs
        img.put(cx + dx, cy + dy, '#ffffff' if (dx, dy) == (0, -8) else '#ffd24a')
    for x, y, big in ((10, 11, True), (29, 12, False), (9, 40, False), (28, 41, True), (31, 26, False), (12, 30, False), (25, 9, False)):
        img.put(x, y, '#ffffff')                                    # stars on the foil
        if big:
            for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                img.put(x + dx, y + dy, '#ffe07a')
    return img


# The trim (the crimped ends and the ring round the emblem): white on every pack, yellow on every
# mutated one, so a mutated pack is told apart at once (the user's rule of 2026-12-05).
PLAIN = '#e6ecf8'
MUTATED = '#ffd24a'


# The packs the game has (js/data/tuning.js). The other wrappers are kept so that a pack added there
# only needs its name added to IN_GAME.
IN_GAME = ['starter', 'beginner', 'advanced', 'epic', 'mutated', 'mutated_beginner', 'mutated_advanced', 'mutated_epic', 'materials', 'materials_advanced', 'materials_epic', 'pack_of_packs', 'lucky',
           'fishing', 'fishing_advanced', 'mining', 'mining_advanced']


def build():
    designs = {
        'basic': lambda: pack('#6a4fb0', '#3d2a6b', '#9a80e0', PLAIN, _emblem_star),
        'beginner': lambda: pack('#6a4fb0', '#3d2a6b', '#9a80e0', PLAIN, _emblem_star),
        'advanced': lambda: pack('#a8323e', '#5e1622', '#e0686a', PLAIN, _emblem_gem),
        # (violet: the Epic tier's colour, deeper than the Pack of Packs' purple; white trim: gold is a mutated pack's)
        'epic': lambda: pack('#7a2a9a', '#40104f', '#c070e0', PLAIN, _emblem_epic),
        'starter': lambda: pack('#2f8a8a', '#1a5a62', '#6fd0c8', PLAIN, _emblem_sun, '#ffe07a', '#ffb347'),
        'mutated': lambda: pack('#2f8a8a', '#1a5a62', '#6fd0c8', MUTATED, _emblem_mutation),
        'mutated_beginner': lambda: pack('#6a4fb0', '#3d2a6b', '#9a80e0', MUTATED, _emblem_mutation),
        'mutated_advanced': lambda: pack('#a8323e', '#5e1622', '#e0686a', MUTATED, _emblem_mutation),
        'mutated_epic': lambda: pack('#7a2a9a', '#40104f', '#c070e0', MUTATED, _emblem_mutation),
        'materials': lambda: pack('#8a6a44', '#4f3a22', '#c49c68', PLAIN, _emblem_elements),
        # (the Advanced Pack's red: red is the advanced tier's colour)
        'materials_advanced': lambda: pack('#a8323e', '#5e1622', '#e0686a', PLAIN, _emblem_elements),
        # (the Epic Pack's violet: the travelling merchants' Epic Materials Pack)
        'materials_epic': lambda: pack('#7a2a9a', '#40104f', '#c070e0', PLAIN, _emblem_elements),
        # the rarest pack there is: epic purple, rainbow ends, a gold ring (its own drawing)
        'pack_of_packs': pack_of_packs,
        # the Lucky Pack (Luck levels only): clover green foil, white trim, a four-leaf clover in the ring
        'lucky': lambda: pack('#2f9a42', '#0f3a1c', '#6fd86a', PLAIN, _emblem_clover),
        # the fishing and mining packs (2026-12-30): the low one in its own foil (the Lake's blue, the mine's slate), the mid
        # one in the Advanced Pack's red, as the Materials Packs go
        'fishing': lambda: pack('#2f6fc8', '#1b3f86', '#6fb0ff', PLAIN, _emblem_fish),
        'fishing_advanced': lambda: pack('#a8323e', '#5e1622', '#e0686a', PLAIN, _emblem_fish),
        'mining': lambda: pack('#5f6a78', '#333a46', '#9aa6b6', PLAIN, _emblem_ore),
        'mining_advanced': lambda: pack('#a8323e', '#5e1622', '#e0686a', PLAIN, _emblem_ore),
        'fire': lambda: pack('#c8382a', '#7a1c1c', '#f0704a', PLAIN, _emblem_flame),
        'water': lambda: pack('#2f6fc8', '#1b3f86', '#6fb0ff', PLAIN, _emblem_drop),
        'earth': lambda: pack('#3f8a3a', '#1f5a2a', '#7fc85a', PLAIN, _emblem_leaf),
        'air': lambda: pack('#6fa8e0', '#3f6fb0', '#b8dcff', PLAIN, _emblem_swirl),
    }
    return {name: designs[name]() for name in IN_GAME}
