"""The Fortune Stone and its shards (R16-7), drawn as cards by hand, in code, as the deep floors' relics (deeprelics.py)
and the deep finds (deepfinds.py) are: shaded from the upper left and outlined. One green-and-gold stone for both, so
the two read as one family.

    fortune_stone  (Epic relic, made at the tool shed, raised +1 to +5) a polished egg of luminous jade held in an
                   ornate gold cup: a bowl round its lower half set with five small amethysts (its five steps), two claws
                   up its sides curling in over it, a stem with a knop, a round foot; a gold four-leaf clover inlaid in
                   the stone's face, a fine gold vein down its side and gold flecks in it, its lower right lit from
                   inside (light goes through jade); on the mine's floor where the chest stood (as the deep relics), the
                   Epic violet glow round it, a green light of its own, gold and white sparkles
    fortune_shard  (Rare material, 1 rock in 250 on any floor) a jagged shard of the same jade, broken across in a slant
                   at its top, leaning right, a gold vein across it, standing out of a lump of grey rock on the mine's
                   dug floor, two small chips of it by it, a star at its point; on the first floor's warmer stone
                   (deepmine.deep(pal=FIRST): it is found on every floor), its green light on the wall

tools/art/build.py draws them with the other cards (CARDS). On their own:
    python3 tools/art/fortune.py --look sheet.png     a zoomed sheet (beside a few finished cards): nothing written to the game
    python3 tools/art/fortune.py --write              writes assets/art/<id>.png and assets/sil/<id>.png of these two only
"""
import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)

from deeprelics import EPIC, backdrop, glints, shadow                # noqa: E402
from deepmine import FIRST, deep                                      # noqa: E402
from deepmine import shadow as floor_shadow                           # noqa: E402
from gear import OUT, layer                                           # noqa: E402
from minedeepkit import light                                         # noqa: E402
from px import blend, col, hx, sheet, sparkle                         # noqa: E402

# the stone: light to dark (its shine, then five steps of jade down to its deepest green)
JADE = ('#f0fff2', '#a8f4c0', '#5ed692', '#2fae6c', '#1a8050', '#0e5434', '#07301f')
# its gold: the cradle's, the clover's, the vein's (light to dark)
AU = ('#fffbd8', '#ffe680', '#ffc93a', '#e09a1a', '#a86510', '#5e3608')
GEMS = ('#fbeaff', '#d8a0ff', '#9a4ae0', '#56208a')                   # the cradle's five little gems, amethysts (light to dark)
GREEN_GLOW = '#5ee89a'


BAYER = ((0, 8, 2, 10), (12, 4, 14, 6), (3, 11, 1, 9), (15, 7, 13, 5))


def _dith(x, y, amp=.05):
    """A small ordered-dither offset (a 4x4 Bayer matrix): steps between tones blend a pixel or two, no checkerboard."""
    return (BAYER[y % 4][x % 4] / 15 - .5) * 2 * amp


def _lit(dx, dy, hi=(-.5, -.62)):
    """How lit a point of a ball is (-1 .. 1), the light from the upper left and in front."""
    r2 = min(dx * dx + dy * dy, .98)
    z = math.sqrt(1 - r2)
    lx, ly, lz = hi[0], hi[1], .8
    n = math.sqrt(lx * lx + ly * ly + lz * lz)
    return (dx * lx + dy * ly + z * lz) / n


EGG = (24, 14.2, 9.0, 11.0)                                          # the stone's middle and its half width and height


def _egg_at(x, y, egg=EGG):
    """Where a pixel lies across the egg: (dx, dy), -1 .. 1 (it narrows towards its top)."""
    cx, cy, rx, ry = egg
    dy = (y + .5 - cy) / ry
    w = rx * (1 - .14 * max(0.0, -dy))
    return (x + .5 - cx) / w, dy


def _egg(sp, egg=EGG, tones=JADE):
    """The polished stone: an egg lit from the upper left; jade lets light through, so its lower right glows a lighter
    green inside its dark rim, and its heart is a little lit. Returns its pixels."""
    cx, cy, rx, ry = egg
    m = set()
    for y in range(int(cy - ry) - 1, int(cy + ry) + 2):
        for x in range(int(cx - rx) - 2, int(cx + rx) + 3):
            dx, dy = _egg_at(x, y, egg)
            if dx * dx + dy * dy > 1:
                continue
            m.add((x, y))
            r2 = dx * dx + dy * dy
            k = _lit(dx, dy) + _dith(x, y)
            i = 1 if k > .93 else 2 if k > .72 else 3 if k > .42 else 4 if k > .1 else 5
            # the light through it: a crescent of brighter green inside its lower right edge
            inner = math.hypot(dx - .28, dy - .34)
            if .32 < inner < .62 and dx + dy > .35:
                i = min(i, 3 if inner < .5 else 4)
            if r2 > .84:                                              # its rim: dark, but for the lit upper left
                i = max(i, 5) if dx + dy > -.5 else i
            if r2 > .9 and dx + dy > .3:
                i = 6
            sp.img.p[y][x] = col(tones[i])
    return m


# the clover, a pixel a letter: four round leaves round a dark heart (the top and left lit, the right and bottom in
# shade), its stem curling down. W Y y g G: the gold, shine to dark (AU[0..4]); + the dark stone at its heart
CLOVER = (
    "...WY....",
    "..WYYy...",
    "..YYyy...",
    "WY.yy.yg.",
    "YYy.+.ygg",
    "Yyy...ggG",
    ".y..g.gG.",
    "...ygg...",
    "...gGG...",
    "....gg...",
)


def _clover(s, x0, y0, tones=AU, line=JADE[6]):
    """The gold four-leaf clover inlaid in the stone (CLOVER, its top left at x0, y0), a groove of dark stone round it.
    Returns its pixels."""
    tone = {'W': tones[0], 'Y': tones[1], 'y': tones[2], 'g': tones[3], 'G': tones[4]}
    pts = {(x0 + i, y0 + j): tone[c] for j, row in enumerate(CLOVER) for i, c in enumerate(row) if c in tone}
    gaps = [(x0 + i, y0 + j) for j, row in enumerate(CLOVER) for i, c in enumerate(row) if c == '+']
    for x, y in list(pts):                                            # the groove round it, cut in the stone
        for dx, dy in ((1, 0), (0, 1), (-1, 0), (0, -1)):
            if (x + dx, y + dy) not in pts:
                s.put(x + dx, y + dy, blend(s.get(x + dx, y + dy), hx(line), .4))
    for x, y in gaps:
        s.put(x, y, blend(s.get(x, y), hx(line), .5))
    for (x, y), c in pts.items():
        s.put(x, y, c)
    return pts


def fortune_stone():
    s = backdrop(7707, EPIC, gx=24, gy=16, k=.42)
    light(s, 24, 14, 16, GREEN_GLOW, .28)                             # the stone's own green light on the rock
    shadow(s, 24, 31.4, 10.5, 1.7, .55)
    cx, cy, rx, ry = EGG
    # -------- the stone
    st = layer()
    m = _egg(st)
    st.outline(OUT)
    st.onto(s)
    _clover(s, 20, 8)
    for x, y in ((29, 7), (29, 8), (30, 9), (30, 10), (29, 11), (30, 12), (30, 13), (29, 14), (29, 15), (28, 16)):     # a fine gold vein down its side
        if (x, y) in m:
            s.put(x, y, AU[3] if y > 12 else AU[2])
    for x, y in ((18, 17), (27, 6), (22, 19), (29, 18), (17, 12)):       # gold flecks in it
        if (x, y) in m:
            s.put(x, y, AU[1] if x < 24 else AU[2])
    # its shine: a window of light at the upper left
    for x, y, c in ((18, 6, JADE[0]), (19, 6, JADE[0]), (18, 7, JADE[0]), (19, 5, JADE[1]), (20, 5, JADE[1]), (17, 8, JADE[1]), (17, 10, JADE[1])):
        s.put(x, y, c)
    # -------- the cradle in front: its bowl (set with five gems, its five steps), two claws up the stone, the stem, the foot
    cr = layer()
    bx, by, brx, bry = 24, 20.4, 9.6, 5.6                             # the bowl: the lower half of this ellipse
    rim = lambda x: by + 1.5 * math.sqrt(max(0, 1 - ((x + .5 - bx) / brx) ** 2))   # its front rim's lower edge
    for y in range(int(by) - 1, int(by + bry) + 1):
        for x in range(int(bx - brx) - 1, int(bx + brx) + 2):
            dx, dy = (x + .5 - bx) / brx, (y + .5 - by) / bry
            if dy < -.12 or dx * dx + dy * dy > 1:
                continue
            on_rim = y + .5 <= rim(x) + .3
            t = dx + _dith(x, y, .08)
            if on_rim:
                c = AU[0] if t < -.55 else AU[1] if t < .35 else AU[2] if t < .75 else AU[3]
            else:
                c = AU[1] if t < -.6 else AU[2] if t < .05 else AU[3] if t < .6 else AU[4]
                if dx * dx + dy * dy > .8 and dy > .3:
                    c = AU[4] if dx > -.5 else AU[3]
            cr.img.put(x, y, col(c))
    for y in range(int(by + bry), 29):                                 # the stem, a knop in its middle
        half = 2.6 if y == 27 else 1.5
        for x in range(int(24 - half), int(24 + half) + 1):
            dx = (x + .5 - 24) / max(half, 1)
            cr.img.put(x, y, col(AU[1] if dx < -.35 else AU[2] if dx < .35 else AU[4]))
    for y in range(28, 33):                                            # the foot: a round gold disc seen from a little above
        for x in range(14, 35):
            dx, dy = (x + .5 - 24) / 9, (y + .5 - 30.2) / 2.1
            if dx * dx + dy * dy <= 1:
                c = AU[1] if dy < -.25 else AU[3] if dy < .45 else AU[4]
                if dy < -.25 and dx < -.35:
                    c = AU[0]
                if dy >= -.25 and dx > .45:
                    c = AU[4] if dy < .45 else AU[5]
                cr.img.put(x, y, col(c))
    # the two claws: from the rim up the stone's sides, hugging it, thinning to a point curled in over it
    for side in (-1, 1):
        lit = side < 0
        for y in range(13, 21):
            dy_ = (y + .5 - cy) / ry
            half = rx * (1 - .14 * max(0.0, -dy_)) * math.sqrt(max(0, 1 - dy_ * dy_))
            x = int(math.floor(cx + side * (half - .7)))
            if y <= 13:
                x -= side                                             # its tip, curled in
            cr.img.put(x, y, col(AU[1] if lit else AU[3]))
            if y >= 16:
                cr.img.put(x - side, y, col(AU[2] if lit else AU[4]))
            if y >= 19:
                cr.img.put(x + side, y, col(AU[0] if lit else AU[2]))
    cr.outline(OUT)
    cr.onto(s)
    # the five gems in the bowl, each in its collet, along its middle
    for gx in (16.6, 20.2, 24, 27.8, 31.4):
        x = int(gx)
        dx_ = (x + 1 - bx) / brx
        y = int((rim(x) + by + bry * math.sqrt(max(0, 1 - dx_ * dx_))) / 2 - .4)
        for px_, py_, c in ((x, y, GEMS[0]), (x + 1, y, GEMS[1]), (x, y + 1, GEMS[2]), (x + 1, y + 1, GEMS[3])):
            s.put(px_, py_, c)
        s.put(x - 1, y, AU[4])
        s.put(x + 2, y + 1, AU[4])
    # sparkles: its luck, gold and white, round it
    glints(s, [(34, 4), (12, 8), (37, 17), (40, 8), (8, 4), (42, 24), (30, 1), (7, 18)], '#fffbd8', '#ffd24a')
    sparkle(s, 18, 6, hx('#ffffff'), hx(JADE[1]))
    return s


def _lerp(a, b, y):
    """The x of the line a -> b at height y."""
    (x0, y0), (x1, y1) = a, b
    return x0 + (x1 - x0) * (y - y0) / (y1 - y0)


def fortune_shard():
    s = deep(3, tint=(26, 16, 18, '#2f9a62'), pal=FIRST)
    floor_shadow(s, 24, 31.5, 15)
    # the lump of grey rock it broke out of
    rock = layer()
    R = ('#5a5466', '#7a7488', '#3c3848')
    rm = rock.blob(["11,31.6 12.2,27.8 16,25.8 22,25.2 29,25.4 34,26.6 37,29.2 36.6,31.8 28,32.6 17,32.6"], R[0], R[1], R[2], hd=1, ld=2)
    for x, y in ((15, 28), (21, 30), (31, 28), (26, 31), (33, 30)):
        if (x, y) in rm:
            rock.img.put(x, y, col('#8e88a0' if (x + y) % 2 else '#2e2a38'))
    rock.outline(OUT)
    rock.onto(s)
    # the shard: broken off the stone, standing out of the rock and leaning right; its long left edge straight, its right
    # edge jagged (a chip out of it), its top broken across in a slant (a tall point, a tooth, a lower point). Three faces
    # seen between two ridges down its length (lit left, middle, shade right), the break's face pale over them
    lean = lambda pts: [(x + (27.8 - y) * .3, y) for x, y in pts]
    body = lean([(17.4, 27.8), (18.0, 21.6), (17.2, 19.0), (18.6, 13.4), (20.0, 8.4), (21.4, 3.6), (23.0, 5.6), (24.2, 5.0),
                 (26.0, 7.6), (27.0, 11.4), (28.4, 13.4), (27.6, 15.8), (29.6, 19.6), (30.6, 27.8)])
    r1, r2 = lean([(21.4, 3.6), (22.6, 27.8)]), lean([(26.0, 7.6), (27.0, 27.8)])
    brk = lean([(21.4, 3.6), (26.0, 7.6)])                             # the break across its top
    sh = layer()
    m = sh.mask([body])
    for x, y in m:
        fx, fy = x + .5, y + .5
        a, b = _lerp(*r1, fy), _lerp(*r2, fy)
        top = _lerp((brk[0][1], brk[0][0]), (brk[1][1], brk[1][0]), fx) if brk[0][0] <= fx <= brk[1][0] else -9
        if fy < top + 1.8:
            c = JADE[0] if fy < top + .9 else JADE[1]                  # the break's face, pale
        elif fx < a:
            c = JADE[2]
        elif fx < b:
            c = JADE[3]
        else:
            c = JADE[5] if fx > b + 1.6 else JADE[4]
        sh.img.p[y][x] = col(c)
    for x, y in m:                                                     # its lit left edge; its ridges, a light line down each
        fx, fy = x + .5, y + .5
        if (x - 1, y) not in m and fx < _lerp(*r1, fy):
            sh.img.p[y][x] = col(JADE[0] if y < 17 else JADE[1])
        elif abs(fx - _lerp(*r1, fy)) < .5 and sh.img.p[y][x] == col(JADE[3]):
            sh.img.p[y][x] = col(JADE[1])
        elif abs(fx - _lerp(*r2, fy)) < .5 and sh.img.p[y][x] == col(JADE[4]):
            sh.img.p[y][x] = col(JADE[2])
    # fractures inside it, catching the light (short slants across its middle face), and a dark one down its shade side
    for x, y in ((25, 14), (26, 14), (27, 15), (23, 22), (24, 22), (25, 23)):
        if (x, y) in m:
            sh.img.p[y][x] = col(JADE[1])
    # the gold vein across it (the stone's), from its left edge up to its right
    vein = [(18, 22), (19, 22), (20, 21), (21, 21), (22, 20), (23, 20), (24, 19), (25, 19), (26, 18), (27, 18), (28, 17), (29, 17), (30, 16)]
    for x, y in vein:
        if (x, y) in m:
            sh.img.p[y][x] = col(AU[1] if x < 23 else AU[2] if x < 28 else AU[3])
    sh.outline(OUT)
    sh.onto(s)
    # two small chips of it on the floor, one each side
    for cx, pts in ((11.6, [(9.4, 31.6), (10.4, 28.6), (12.2, 27.6), (13.8, 29.4), (13.2, 31.6)]),
                    (38.6, [(36.8, 31.8), (37.6, 29.4), (39.4, 28.4), (40.8, 30.2), (40.2, 31.8)])):
        ch = layer()
        mm = ch.mask([pts])
        for x, y in mm:
            ch.img.p[y][x] = col(JADE[2] if x + .5 < cx else JADE[4])
        tl = min(mm, key=lambda p: p[0] + p[1])
        ch.img.p[tl[1]][tl[0]] = col(JADE[0])
        ch.outline(OUT)
        ch.onto(s)
    # its glints: a star at its tall point, motes of its green light, a gold glint
    tx, ty = int(brk[0][0]), int(brk[0][1])
    sparkle(s, tx, ty - 1, hx('#ffffff'), hx(JADE[1]))
    sparkle(s, 39, 9, hx('#fffbd8'), hx('#ffd24a'))
    s.put(22, 13, '#ffffff')
    for x, y in ((12, 14), (36, 4), (43, 18), (7, 22), (14, 6), (42, 24)):
        s.put(x, y, blend(s.get(x, y), hx(GREEN_GLOW), .8))
    return s


CARDS = {'fortune_shard': fortune_shard, 'fortune_stone': fortune_stone}


def _write():
    """assets/art/<id>.png and assets/sil/<id>.png of these two only, as tools/art/build.py draws every card's."""
    import build
    for cid, fn in CARDS.items():
        img, sil, _ = build.draw(cid, fn)
        img.save(os.path.join(build.ASSETS, 'art', f'{cid}.png'))
        sil.save(os.path.join(build.ASSETS, 'sil', f'{cid}.png'))
        print(f'wrote assets/art/{cid}.png and assets/sil/{cid}.png')


def _look(out):
    """A zoomed sheet: the two pictures, their silhouettes and framed cards, beside a few finished cards."""
    import build
    import frames
    from px import load_png
    pics, labels = [], []
    for cid, fn in CARDS.items():
        img, sil, _ = build.draw(cid, fn)
        pics += [img, sil]
        labels += [cid.replace('fortune_', ''), 'sil']
    for cid in ('prospectors_pan', 'geode_charm', 'moonstone', 'fluorite'):
        pics.append(load_png(os.path.join(build.ASSETS, 'art', f'{cid}.png')))
        labels.append(cid.replace('prospectors_', '').replace('_charm', ''))
    sheet(pics, 4, pad=4, labels=labels).save(out, 6)
    epic, rare = frames.frame('epic'), frames.frame('rare')
    cards = [build.framed(CARDS['fortune_stone'](), epic), build.framed(CARDS['fortune_shard'](), rare),
             build.framed(load_png(os.path.join(build.ASSETS, 'art', 'prospectors_pan.png')), epic)]
    sheet(cards, 3, pad=4).save(out.replace('.png', '-cards.png'), 3)
    print(f'wrote {out}')


if __name__ == '__main__':
    args = sys.argv[1:]
    if '--write' in args:
        _write()
    elif '--look' in args and len(args) > args.index('--look') + 1:
        _look(args[args.index('--look') + 1])
    else:
        sys.exit(__doc__)
