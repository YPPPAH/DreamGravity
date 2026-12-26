"""The card pictures (48x36) of what each floor further down gives (js/data/cards.js, deep() with a `floor`): its own ore
and its rare gem. Their ingots are the smelter's (smelted.py).

Drawn by hand, in code, as deepmine.py draws the second floor's (a lump or a cluster seen from the front and a little
above, lit from the upper left, outlined), each on its own floor's rock: the colours of that floor's tiles (minedeep.py
FLOORS), the lantern hung at the upper left, the dug floor from y 28.

  floor 3 (blue rock)
    Cobalt Ore      a lump of pale grey rock, metallic cobalt-blue crystals (octahedra) set in it, pink cobalt bloom in
                    its hollows (erythrite: what cobalt ore weathers to)
    Moonstone       a smooth milky stone, a crescent of blue light floating in it (its sheen), two small ones by it
  floor 4 (rust-red rock)
    Platinum Ore    nuggets of warm grey-white metal bulging out of black chromite
    Adamantite      tall sharp crimson crystals with a dark heart, erupting from black rock, a red glow behind
  floor 5 (violet rock)
    Orichalcum Ore  bulging rose-gold metal in a grey stone, glowing warm, thin veins between
    Sunstone        chunky orange crystals glittering inside (copper flecks), faint rays of light behind
  floor 6 (black rock, embers in it)
    Starmetal Ore   a meteorite: pitted dark blue metal, one cut face shining with its crossed lines, stars round it
    Void Crystal    black crystal shards edged in violet light, the light round them swallowed, a wisp rising

tools/art/build.py draws them with the other cards (CARDS). On its own, for a look:
    python3 tools/art/deepfinds.py --look sheet.png   a zoomed sheet only (nothing written to the game)
    python3 tools/art/deepfinds.py [sheet.png]        writes assets/art/<id>.png (and a contact sheet, if asked)
"""
import math
import os
import sys

import px
from deepmine import _warm, deep, shadow
from px import blend, col, hx
from sprite import E, Sprite

W, H = 48, 36
OUT = os.path.join(os.path.dirname(__file__), '..', '..', 'assets', 'art')
LINE = '#1a1020'

# Each floor's wall and dug floor for deepmine.deep(): its tiles' colours (minedeep.FLOORS) taken down to a card's
# darkness, as the second floor's DEEP is of its tiles. `speck`: the glints in that floor's rock.
PALS = {
    3: {'bands': ('#121628', '#171c30', '#1d2338'), 'tones': ('#161a2c', '#1b2034', '#20263c', '#191d30', '#262d46'),
        'seam': '#0a0c16', 'edge': '#334066', 'floor': '#252a3a', 'lip': ('#414a60', '#333a4e'), 'grit': ('#181b27', '#414a60', '#4e5870'),
        'speck': '#cfe6ff'},
    4: {'bands': ('#1e1110', '#251514', '#2c1a18'), 'tones': ('#211312', '#271716', '#2d1b19', '#241514', '#35211e'),
        'seam': '#110808', 'edge': '#4c2c28', 'floor': '#342621', 'lip': ('#56403a', '#46342f'), 'grit': ('#231815', '#56403a', '#664c44'),
        'speck': '#ffd4a6'},
    5: {'bands': ('#1a1424', '#1f182b', '#251d33'), 'tones': ('#1c1527', '#211a2e', '#271f35', '#1e172a', '#2e2540'),
        'seam': '#0d0a13', 'edge': '#40345a', 'floor': '#2c2436', 'lip': ('#4a3e58', '#3c3248'), 'grit': ('#1e1826', '#4a3e58', '#584a68'),
        'speck': '#f4d8ff'},
    6: {'bands': ('#111010', '#151313', '#1a1717'), 'tones': ('#131111', '#171415', '#1c1819', '#151213', '#221d1e'),
        'seam': '#080707', 'edge': '#302a2b', 'floor': '#1e1a1a', 'lip': ('#373131', '#2a2626'), 'grit': ('#141111', '#373131', '#4a4040'),
        'speck': '#ff8a3a'},
}
# where the glints lie in each wall (away from the lantern and the subject's middle)
GLINTS = ((12, 3), (39, 4), (45, 14), (3, 19), (43, 23), (30, 2))


def back(f, v=0, tint=None):
    """A floor's backdrop: deepmine.deep() in its colours, its glints in the wall (the sixth's embers glowing)."""
    p = PALS[f]
    img = deep(v, tint=tint, pal=p)
    for i, (x, y) in enumerate(GLINTS):
        if f == 6:                                            # embers: a hot dot with a dim halo
            img.put(x, y, '#ffb050' if i % 2 else p['speck'])
            for dx, dy in ((1, 0), (-1, 0), (0, 1)):
                img.put(x + dx, y + dy, blend(img.get(x + dx, y + dy), hx('#a8401a'), .45))
        elif i % 2 == 0:
            img.put(x, y, blend(img.get(x, y), hx(p['speck']), .75))
    return img


def inlay(sp, m, shapes, *tones, **kw):
    """Paints a blob's tones over the part of `sp` inside the mask `m` (a facet on a lump). Returns its pixels."""
    t = Sprite(48, 36, 0, 0, 1)
    mm = t.blob(shapes, *tones, **kw) & m
    for x, y in mm:
        sp.img.p[y][x] = t.img.p[y][x]
    return mm


def lumpy(cx, cy, rx, ry, k=1.0, ph=0.0, n=40):
    """A rough round outline: an ellipse with bumps."""
    pts = []
    for i in range(n):
        a = i * 2 * math.pi / n
        rr = 1 + k * (.06 * math.sin(3 * a + 1 + ph) + .05 * math.sin(5 * a + 2 * ph) + .03 * math.sin(8 * a + ph))
        pts.append((cx + rx * rr * math.cos(a), cy + ry * rr * math.sin(a)))
    return pts


LIGHT = (-.55, -.65, .53)                                     # the light: from the upper left, in front


def nugget(sp, cx, cy, rx, ry, tones, k=1.0, ph=0.0, spec=True, pits=0):
    """A rounded lump shaded as a ball (lit from the upper left): `tones` darkest to shine. Returns its pixels."""
    m = sp.mask([lumpy(cx, cy, rx, ry, k, ph)])
    n = len(tones) - 1
    ln = math.sqrt(sum(c * c for c in LIGHT))
    lx, ly, lz = (c / ln for c in LIGHT)
    for x, y in m:
        u, v = (x + .5 - cx) / (rx * 1.08), (y + .5 - cy) / (ry * 1.08)
        r2 = min(u * u + v * v, .98)
        z = math.sqrt(1 - r2)
        d = u * lx + v * ly + z * lz                           # -1 .. 1
        t = (d + .35) / 1.35 * n + (.35 if (x + y) % 2 else -.15)    # (dithered between the steps)
        i = max(0, min(n - (0 if spec else 1), int(t)))
        sp.img.p[y][x] = col(tones[i])
    r = px.lcg(int(cx * 31 + cy * 17))
    for _ in range(pits):                                     # hackly pits in it
        x, y = int(cx - rx * .6 + next(r) * rx * 1.2), int(cy - ry * .5 + next(r) * ry * 1.1)
        if (x, y) in m and (x + 1, y) in m:
            sp.img.p[y][x] = col(tones[1])
    return m


def metal(sp, cx, cy, rx, ry, tones, k=1.0, ph=0.0, pits=0):
    """A rounded lump of polished metal: shaded as a ball in hard steps (no soft dithering, as metal has none), a bright
    shine where the lantern catches it, its far side dark and the floor's light thrown back along its lower rim. `tones`
    darkest to shine (six). Returns its pixels."""
    m = sp.mask([lumpy(cx, cy, rx, ry, k, ph)])
    ln = math.sqrt(sum(c * c for c in LIGHT))
    lx, ly, lz = (c / ln for c in LIGHT)
    for x, y in m:
        u, v = (x + .5 - cx) / (rx * 1.08), (y + .5 - cy) / (ry * 1.08)
        r2 = min(u * u + v * v, .98)
        z = math.sqrt(1 - r2)
        d = u * lx + v * ly + z * lz
        i = 5 if d > .93 else 4 if d > .74 else 3 if d > .46 else 2 if d > .12 else 1
        if v > .5 and r2 > .6 and u < .55:                    # the floor's light thrown back along its lower rim
            i = max(i, 2)
        if r2 > .78 and u + v > .6:                           # its rim on the far side, in its own shadow
            i = 0
        sp.img.p[y][x] = col(tones[i])
    r = px.lcg(int(cx * 31 + cy * 17))
    for _ in range(pits):
        x, y = int(cx - rx * .6 + next(r) * rx * 1.2), int(cy - ry * .5 + next(r) * ry * 1.1)
        if (x, y) in m and (x + 1, y) in m and sp.img.p[y][x] not in (col(tones[5]), col(tones[0])):
            sp.img.p[y][x] = col(tones[1])
            sp.img.p[y][x + 1] = col(tones[3])
    return m


def prism(sp, base, angle, length, wide, tip, faces, tips=None):
    """A six-sided crystal from `base`, pointing at `angle` (degrees, -90 up), `length` to where its point starts, `wide`
    across (half), its point `tip` long: three faces seen (left lit, middle, right in shade: `faces`), each closing in a
    facet of the point (`tips`, lighter). Returns {face: pixels}."""
    a = math.radians(angle)
    d, n = (math.cos(a), math.sin(a)), (-math.sin(a), math.cos(a))

    def p(u, v):
        return (base[0] + u * d[0] + v * n[0], base[1] + u * d[1] + v * n[1])
    w3 = wide / 3
    apex = p(length + tip, 0)
    strips = (('left', -wide, -w3), ('mid', -w3, w3), ('right', w3, wide))
    tips = tips or faces
    out = {}
    for k, (name, v0, v1) in enumerate(strips):
        body = sp.mask([[p(0, v0), p(length, v0), p(length, v1), p(0, v1)]])
        point = sp.mask([[p(length, v0), apex, p(length, v1)]]) - body
        sp.fill(body, faces[k])
        sp.fill(point, tips[k])
        out[name] = body | point
    return out


# ---------------------------------------------------------------------------------------------------- floor 3
COBALT = ('#0e2466', '#1c46b0', '#3a6ee8', '#8fb4ff', '#e6f0ff')      # darkest, dark, middle, light, shine
BLOOM = ('#8a2a64', '#d24a92', '#ff8ac8')


def _octa(sp, cx, cy, a, b, tones=COBALT):
    """A metallic octahedron seen from the front, a little from the left: four facets, the upper left one lit."""
    dk, d, m, l, sh = tones
    top, right, bottom, left = (cx, cy - b), (cx + a, cy), (cx, cy + b), (cx - a, cy)
    c = (cx - a * .18, cy - b * .12)
    fs = {}
    for name, poly, colour in (('ul', [top, left, c], l), ('ur', [top, right, c], m), ('ll', [left, bottom, c], d), ('lr', [right, bottom, c], dk)):
        fs[name] = sp.mask([poly])
    for name, colour in (('lr', dk), ('ll', d), ('ur', m), ('ul', l)):
        sp.fill(fs[name], colour)
    for x, y in fs['ul']:                                     # its lit edge brightest
        if (x - 1, y) not in fs['ul'] or (x, y - 1) not in fs['ul']:
            sp.img.p[y][x] = col(sh)
    return set().union(*fs.values())


def cobalt_ore():
    s = back(3, 5)
    shadow(s, 24, 31.5, 17, '#0b0e1a')
    sp = Sprite(48, 36, 0, 0, 1)
    R = ('#a7a4b4', '#d2d0dc', '#6c6a7c')                     # the pale grey rock it is in
    body = "9,30.6 9.4,25.4 11.6,21 16,18.6 21,18 26,16.4 31,17 35.4,19.4 38.8,24 37.8,28.8 33,31.6 24,32.2 15,32"
    m = sp.blob([body], *R, hd=1, ld=2)
    inlay(sp, m, ["10.6,22 15.6,18.8 21,18 26,16.4 31,17 34,19.4 28,21.4 19,22.6"], '#c2c0cc', '#e2e0ea', None)    # lit top
    inlay(sp, m, ["28,21.4 34,19.4 37,21.6 38.8,24 37.6,28.8 33.4,31.6 30.4,26"], '#8a8898', None, '#605e70')      # shaded flank
    for x0, y0, x1, y1 in ((11, 23, 19, 23), (20, 23, 28, 22), (29, 22, 30, 26), (30, 27, 32, 30)):
        sp.img.line(x0, y0, x1, y1, col('#ecebf2'))
    for cx, cy in ((14, 27), (21, 29), (33, 26), (26, 24.6)):  # cobalt bloom in the hollows: pink crusts
        for dx, dy, k in ((0, 0, 1), (1, 0, 2), (-1, 1, 0), (0, 1, 1), (1, 1, 1), (2, 1, 0)):
            x, y = int(cx + dx), int(cy + dy)
            if (x, y) in m:
                sp.img.p[y][x] = col(BLOOM[k])
    sp.blob([E(42.4, 30.8, 2.2, 1.5)], *R)                     # a chip of it
    sp.outline(LINE)
    sp.onto(s, 0, 0)
    for cx, cy, a, b in ((30.6, 15.4, 4.4, 5.6), (17.4, 16.6, 5.4, 6.8), (24.6, 12.4, 4.8, 6.2), (12.6, 24.4, 2.6, 3.2), (28.4, 27.4, 2.4, 3.0)):
        o = Sprite(48, 36, 0, 0, 1)                           # the crystals, back to front
        _octa(o, cx, cy, a, b)
        o.outline(LINE)
        o.onto(s, 0, 0)
    for x, y in ((15, 12), (23, 8), (29, 12), (12, 23)):      # metal glints
        s.put(x, y, '#ffffff')
    px.sparkle(s, 16, 12, hx('#ffffff'), hx(COBALT[3]))
    px.sparkle(s, 41, 9, hx('#ffffff'), hx('#5a7ad8'))
    s.put(43, 31, BLOOM[2])
    return s


def moonstone():
    s = back(3, 6, tint=(23, 18, 20, '#3e5c9e'))
    shadow(s, 23, 31.6, 15, '#0b0e1a')
    bed = Sprite(48, 36, 0, 0, 1)                             # the dark rock it lay in, broken open
    bed.blob(["8,31.8 10,28.4 16,27 30,27.2 37,28.6 39.6,31.8 30,32.8 16,32.8"], '#262c40', '#3c4560', '#161a28')
    bed.outline(LINE)
    bed.onto(s, 0, 0)
    BODY = ('#5e6a94', '#7e8cb4', '#a2b0d2', '#c4d0e8', '#e4ecf8', '#ffffff')   # milky, darkest to shine
    SHEEN = ('#5aa0ff', '#8ec8ff', '#d8f0ff')

    def stone(sp, cx, cy, rx, ry, crescent=True):
        m = nugget(sp, cx, cy, rx, ry, BODY, k=.35, spec=False)
        for x, y in m:                                        # its far edge lit from within (it lets light through)
            u, v = (x + .5 - cx) / rx, (y + .5 - cy) / ry
            if .62 < u * u + v * v < .92 and u + v > .5 and (x + y) % 2 == 0:
                sp.img.p[y][x] = col(BODY[3])
        if crescent:                                          # the sheen: a crescent of blue light floating in it
            for x, y in m:
                fx, fy = x + .5, y + .5
                d1 = math.hypot((fx - cx + rx * .12) / (rx * .62), (fy - cy + ry * .08) / (ry * .62))
                d2 = math.hypot((fx - cx - rx * .06) / (rx * .56), (fy - cy + ry * .2) / (ry * .56))
                if d1 < 1 and d2 > 1:
                    edge = d1 > .86 or d2 < 1.1
                    sp.img.p[y][x] = col(SHEEN[0] if edge else SHEEN[1] if d2 < 1.35 else SHEEN[2])
        return m

    big = Sprite(48, 36, 0, 0, 1)
    stone(big, 23.4, 19.4, 10.6, 8.6)
    big.outline(LINE)
    small = Sprite(48, 36, 0, 0, 1)
    stone(small, 36.4, 27.6, 4.4, 3.4, crescent=False)
    stone(small, 10.8, 29.2, 2.8, 2.0, crescent=False)
    for x, y in ((35, 26), (36, 26), (37, 27)):               # a little sheen on the small one too
        small.img.put(x, y, col(SHEEN[1]))
    small.outline(LINE)
    big.onto(s, 0, 0)
    small.onto(s, 0, 0)
    for x, y in ((16, 14), (17, 14), (16, 15)):               # the shine on its dome
        s.put(x, y, '#ffffff')
    for x, y in ((7, 13), (40, 7), (43, 18), (31, 5), (5, 24)):    # motes of its light
        s.put(x, y, SHEEN[2] if (x + y) % 2 else SHEEN[1])
    px.sparkle(s, 26, 15, hx('#ffffff'), hx(SHEEN[1]))
    px.sparkle(s, 40, 12, hx('#ffffff'), hx(SHEEN[0]))
    return s


# ---------------------------------------------------------------------------------------------------- floor 4
PLAT = ('#2e2b28', '#5c5852', '#928d86', '#c2bdb4', '#e8e4dc', '#ffffff')     # darkest to shine: warm white metal


def platinum_ore():
    s = back(4, 7)
    shadow(s, 24, 31.6, 18, '#120a09')
    sp = Sprite(48, 36, 0, 0, 1)
    R = ('#2c2d32', '#4a4c54', '#17181c')                     # black chromite: the rock platinum is found in
    body = "8.6,30.8 9,25.6 11.6,21.4 16,19.6 19,16.6 25,15.6 30,16 34.6,18.6 38.6,22.4 39.4,27 36.4,31.2 27,32.4 17,32.4"
    m = sp.blob([body], *R, hd=1, ld=2)
    inlay(sp, m, ["10.4,22.4 16,19.4 19,16.4 25,15.4 30,15.8 32.6,18 26,20.6 17,22.2"], '#3e4048', '#5e616a', None)
    inlay(sp, m, ["26,20.6 32.6,18 36.6,20.4 39.6,26.6 36.6,31.4 31.6,26"], '#1e1f24', None, '#121316')
    for x0, y0, x1, y1 in ((11, 23, 17, 22), (18, 22, 26, 21), (27, 21, 31, 26), (31, 27, 33, 30)):
        sp.img.line(x0, y0, x1, y1, col('#6a6e78'))
    for x, y in ((13, 28), (20, 30), (35, 28), (16, 25), (30, 29), (24, 27)):    # grains of it in the rock
        sp.img.put(x, y, col(PLAT[4]))
        sp.img.put(x + 1, y, col(PLAT[2]))
    sp.blob([E(42.6, 31, 2.4, 1.6)], *R)
    sp.outline(LINE)
    sp.onto(s, 0, 0)
    for cx, cy, rx, ry, ph in ((30.4, 16.2, 4.2, 4.0, 1.0), (18.6, 16.8, 5.8, 5.2, 0.2), (25.2, 22.0, 3.4, 3.2, 2.0), (12.6, 24.0, 2.6, 2.5, .6)):
        n = Sprite(48, 36, 0, 0, 1)                           # the nuggets, back to front
        metal(n, cx, cy, rx, ry, PLAT, k=2.6, ph=ph, pits=2)
        n.outline(LINE)
        n.onto(s, 0, 0)
    px.sparkle(s, 16, 14, hx('#ffffff'), hx(PLAT[3]))
    px.sparkle(s, 41, 8, hx('#ffffff'), hx('#c8a890'))
    return s


RED = ('#ff5a6e', '#b41430', '#4a0614')                       # lit, middle, shade faces
RED_TIP = ('#ffc0c8', '#ff4058', '#7a0c20')


def adamantite():
    s = back(4, 8, tint=(24, 15, 21, '#8a1626'))
    shadow(s, 24, 31.6, 17, '#120a09')
    rock = Sprite(48, 36, 0, 0, 1)                            # the black rock they break out of
    rm = rock.blob(["8,31.8 9.4,27.6 14,25.4 20,25 27,24.4 34,25.6 39,28 40,31.8 30,32.8 16,32.8"], '#24201f', '#3e3634', '#141010')
    for x, y in ((14, 29), (22, 30), (31, 29), (36, 30)):
        if (x, y) in rm:
            rock.img.put(x, y, col('#4a403c'))
    rock.outline(LINE)
    rock.onto(s, 0, 0)
    # the crystals, back to front: (base, angle, length, half width, point)
    for base, ang, ln, wd, tp in (((18, 27), -116, 10, 3.0, 4.4), ((30, 27), -64, 11, 3.2, 4.6), ((24, 28), -90, 15, 4.2, 5.4),
                                  ((14, 30), -146, 6, 2.2, 3.2), ((34, 30), -34, 6, 2.4, 3.4)):
        c = Sprite(48, 36, 0, 0, 1)
        f = prism(c, base, ang, ln, wd, tp, RED, RED_TIP)
        a = math.radians(ang)
        for k in range(2, int(ln) + 1):                       # its dark heart, down the middle face
            x, y = int(base[0] + k * math.cos(a)), int(base[1] + k * math.sin(a))
            if (x, y) in f['mid'] and k < ln - 1:
                c.img.p[y][x] = col('#2a030c' if k % 3 else '#4a0614')
                if (x + 1, y) in f['mid']:
                    c.img.p[y][x + 1] = col('#6a0a1e')
        for x, y in f['left']:                                # the lit edge, white-hot
            if (x - 1, y) not in f['left'] and (x - 1, y) not in f['mid'] and (x + y) % 2 == 0:
                c.img.p[y][x] = col('#ffe4e8')
        c.outline(LINE)
        c.onto(s, 0, 0)
    for x, y in ((8, 15), (40, 11), (44, 22), (5, 25), (33, 4), (13, 6)):    # sparks of its glow
        s.put(x, y, '#ff6a7a' if (x + y) % 2 else '#ffb0b8')
    px.sparkle(s, 21, 8, hx('#ffffff'), hx('#ff8a96'))
    px.sparkle(s, 39, 15, hx('#ffffff'), hx('#d42240'))
    return s


# ---------------------------------------------------------------------------------------------------- floor 5
ORI = ('#4a1418', '#8e3628', '#cc6444', '#f39468', '#ffc8a2', '#fff4e4')      # rose gold, darkest to shine


def orichalcum_ore():
    """Nuggets of rose-gold metal bulging out of a grey stone, thin veins of it between them, glowing warm."""
    s = back(5, 9, tint=(24, 18, 22, '#8a4038'))
    shadow(s, 24, 31.6, 18, '#0e0a14')
    sp = Sprite(48, 36, 0, 0, 1)
    R = ('#5c5868', '#7e7a8c', '#3a3646')                     # a grey stone
    body = "9,30.8 9.6,25 12.4,20.6 17,18.4 22,17.4 27,16 32,17 36,19.6 38.8,24.6 37.4,29.4 32,32 24,32.4 15,32.2"
    m = sp.blob([body], *R, hd=1, ld=2)
    inlay(sp, m, ["11,21.6 16.6,18.4 22,17.4 27,16 32,17 34.6,19.6 28,21.6 19,22.6"], '#6e6a7c', '#908c9e', None)
    inlay(sp, m, ["28,21.6 34.6,19.6 37.6,22 38.8,24.6 37.2,29.4 32.4,32 30,26"], '#4a4658', None, '#322e3e')
    vein = set()                                              # thin veins of it through the stone, lit on top
    for x0, y0, x1, y1 in ((11, 28, 16, 26), (16, 26, 21, 28), (21, 28, 26, 25), (26, 25, 31, 27), (31, 27, 35, 24), (19, 28, 18, 31), (30, 27, 31, 30)):
        before = {(x, y) for y in range(36) for x in range(48) if sp.img.p[y][x] == col(ORI[3])}
        sp.img.line(x0, y0, x1, y1, col(ORI[3]))
        vein |= {(x, y) for y in range(36) for x in range(48) if sp.img.p[y][x] == col(ORI[3])} - before
    for x, y in vein:
        if (x, y + 1) in m and (x, y + 1) not in vein:
            sp.img.put(x, y + 1, col(ORI[1]))
    sp.blob([E(42.4, 31, 2.2, 1.5)], *R)
    sp.outline(LINE)
    sp.onto(s, 0, 0)
    for cx, cy, rx, ry, ph in ((31.0, 17.4, 4.0, 3.6, .4), (19.4, 17.6, 5.6, 4.8, 1.4), (25.8, 22.8, 3.4, 3.0, 2.2), (13.6, 24.2, 2.6, 2.4, .9)):
        n = Sprite(48, 36, 0, 0, 1)                           # the nuggets, back to front
        metal(n, cx, cy, rx, ry, ORI, k=2.4, ph=ph, pits=2)
        n.outline(LINE)
        n.onto(s, 0, 0)
    for x, y in ((7, 12), (40, 6), (44, 19), (34, 3), (5, 23), (25, 9)):    # motes of its warm light
        s.put(x, y, ORI[4] if (x + y) % 2 else ORI[3])
    px.sparkle(s, 17, 14, hx('#ffffff'), hx(ORI[4]))
    px.sparkle(s, 40, 11, hx('#ffffff'), hx(ORI[3]))
    return s


SUN = ('#ffc27a', '#f07e2a', '#a8441a')
SUN_TIP = ('#ffe6b8', '#ffa45a', '#c85a22')


def sunstone():
    s = back(5, 10, tint=(24, 19, 20, '#a04a22'))
    for k in range(10):                                       # faint rays of light behind it
        a = k * math.pi / 5 + .2
        for r in range(9, 21):
            x, y = int(24 + r * math.cos(a)), int(18 + r * math.sin(a) * .8)
            if 0 <= x < W and 0 <= y < 28 and (r + k) % 2 == 0:
                s.put(x, y, blend(s.get(x, y), hx('#c86a2a'), .35 * (1 - (r - 9) / 12)))
    shadow(s, 24, 31.6, 16, '#0e0a14')
    rock = Sprite(48, 36, 0, 0, 1)
    rock.blob(["9,31.8 11,28.6 17,27.2 30,27.4 37,28.8 39.4,31.8 30,32.8 16,32.8"], '#3a3346', '#544a64', '#221d2c')
    rock.outline(LINE)
    rock.onto(s, 0, 0)
    for base, ang, ln, wd, tp in (((17, 29), -122, 7, 3.6, 2.6), ((31, 29), -58, 8, 3.8, 2.8), ((24, 30), -88, 11, 5.0, 3.2),
                                  ((12, 31), -160, 4, 2.4, 1.8), ((36, 31), -20, 4, 2.4, 1.8)):
        c = Sprite(48, 36, 0, 0, 1)
        f = prism(c, base, ang, ln, wd, tp, SUN, SUN_TIP)
        every = set().union(*f.values())
        for x, y in every:                                    # its glitter: flecks of copper inside, catching the light
            h = (x * 7 + y * 13 + x * y) % 11
            if h == 0:
                c.img.p[y][x] = col('#fff6d0')
            elif h == 5 and (x, y) not in f['right']:
                c.img.p[y][x] = col('#ff5a1a')
        c.outline(LINE)
        c.onto(s, 0, 0)
    for x, y in ((21, 15), (22, 15), (21, 16)):
        s.put(x, y, '#ffffff')
    px.sparkle(s, 22, 14, hx('#ffffff'), hx('#ffd08a'))
    px.sparkle(s, 39, 9, hx('#ffffff'), hx('#ffa45a'))
    px.sparkle(s, 8, 14, hx('#fff0c8'), hx('#c86a2a'))
    return s


# ---------------------------------------------------------------------------------------------------- floor 6
STAR = ('#07080e', '#10142a', '#1b2244', '#2c3864', '#48589a', '#dce6ff')    # dark blue metal, darkest to shine


def starmetal_ore():
    s = back(6, 11, tint=(24, 19, 21, '#24346e'))
    shadow(s, 24, 31.6, 18, '#080707')
    sp = Sprite(48, 36, 0, 0, 1)
    m = nugget(sp, 23.6, 22.4, 14.4, 9.6, STAR[:5], k=2.2, ph=.7, spec=False)     # its crust, burnt dark by its fall
    for cx, cy, r in ((15, 21, 2.2), (21, 17.6, 2.0), (28, 19, 2.4), (17, 26.6, 1.8), (33, 24, 1.8), (24, 24, 1.6)):
        for x, y in m:                                        # thumbprints pressed in it by its fall (dark on their lit side)
            d = math.hypot(x + .5 - cx, (y + .5 - cy) * 1.2)
            if d < r:
                sp.img.p[y][x] = col(STAR[1] if (x + .5 - cx) + (y + .5 - cy) < 0 else STAR[3])
    cut = sp.mask(["26.6,19.4 35.6,16.6 38.8,23 36,29.6 28.4,30.4 26,25"]) & m    # a face cut and polished: its crossed lines
    for x, y in cut:
        u, v = x + .5, y + .5
        a, b = (u + v * .6) % 3.6 < 1, (u - v * .6) % 3.6 < 1
        sp.img.p[y][x] = col('#ffffff' if a and b else '#d8e2ff' if a or b else '#5a6aa8' if (u * 2 + v) % 7 < 3.5 else '#6676b4')
    for x, y in cut:
        if (x, y - 1) not in cut or (x - 1, y) not in cut:
            sp.img.p[y][x] = col('#ffffff')
    sp.outline(LINE)
    for x, y in ((14, 18), (19, 15), (25, 16), (12, 24), (22, 27), (31, 17)):    # stars caught in its crust
        sp.img.put(x, y, col('#ffffff'))
    sp.onto(s, 0, 0)
    for x, y, big in ((8, 10, 1), (40, 7, 1), (43, 17, 0), (5, 21, 0), (34, 4, 0), (17, 6, 0)):    # stars round it
        if big:
            px.sparkle(s, x, y, hx('#ffffff'), hx('#8aa0ff'))
        else:
            s.put(x, y, '#c8d4ff')
    px.sparkle(s, 31, 20, hx('#ffffff'), hx('#c8d4ff'))
    return s


VOID = ('#2a1046', '#140620', '#08020e')                      # its faces: lit, middle, shade (black, touched with violet)
VOID_TIP = ('#4a1a7a', '#2a0e48', '#12061e')
VIOLET = ('#c070ff', '#f0b8ff')


def void_crystal():
    s = back(6, 12)
    for y in range(28):                                       # the light round it swallowed: the wall darker near it
        for x in range(W):
            d = math.hypot(x + .5 - 24, (y + .5 - 19) * 1.2) / 15
            if d < 1:
                k = round((1 - d) * .7 * 4 + (.5 if (x + y) % 2 else 0)) / 4
                if k > 0:
                    s.put(x, y, blend(s.get(x, y), hx('#050208'), min(k, .7)))
    _warm(s, 24, 21, 12, '#5a1a8a', .5)                       # and its own violet glow, close in
    shadow(s, 24, 31.6, 16, '#080707')
    rock = Sprite(48, 36, 0, 0, 1)
    rock.blob(["9,31.8 11,28.4 17,27 30,27.2 37,28.6 39.4,31.8 30,32.8 16,32.8"], '#262022', '#3a3234', '#141010')
    rock.outline(LINE)
    rock.onto(s, 0, 0)
    for base, ang, ln, wd, tp in (((19, 28), -112, 9, 2.8, 5.0), ((29, 28), -70, 10, 3.0, 5.2), ((24, 29), -92, 13, 3.8, 6.0),
                                  ((14, 30), -150, 5, 2.0, 3.0), ((34, 30), -28, 5, 2.2, 3.2)):
        c = Sprite(48, 36, 0, 0, 1)
        f = prism(c, base, ang, ln, wd, tp, VOID, VOID_TIP)
        every = set().union(*f.values())
        rim = {(x, y) for x, y in every if any((x + a, y + b) not in every for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1)))}
        for x, y in rim:                                      # its edge glows violet: brightest toward the light
            lit = (x - 1, y) not in every or (x, y - 1) not in every
            c.img.p[y][x] = col(VIOLET[1] if lit and (x + y) % 3 == 0 else VIOLET[0] if lit else '#7a2ac0')
        for x, y in f['left']:                                # and the ridge between its lit face and the next
            if (x + 1, y) in f['mid'] and (x, y) not in rim:
                c.img.p[y][x] = col('#9a4ae0')
        for x, y in every - rim:                              # specks of light deep in it, as stars
            if (x * 5 + y * 11) % 29 == 0:
                c.img.p[y][x] = col(VIOLET[1])
        c.outline(LINE)
        c.onto(s, 0, 0)
    for k, (x0, y0) in enumerate(((22, 8), (27, 6))):         # a wisp of its dark light rising off it
        for i in range(9):
            x, y = int(x0 + 2.2 * math.sin(i * .8 + k)), y0 - i // 2 - (0 if k else 1)
            if 0 <= y < H and (i + k) % 2 == 0:
                s.put(x, y, blend(s.get(x, y), hx('#a050e0'), .6 - i * .05))
    px.sparkle(s, 24, 9, hx('#ffffff'), hx(VIOLET[0]))
    px.sparkle(s, 39, 13, hx(VIOLET[1]), hx('#7a2ac0'))
    px.sparkle(s, 9, 17, hx(VIOLET[1]), hx('#7a2ac0'))
    return s


PICTURES = {
    'cobalt_ore': cobalt_ore,
    'moonstone': moonstone,
    'platinum_ore': platinum_ore,
    'adamantite': adamantite,
    'orichalcum_ore': orichalcum_ore,
    'sunstone': sunstone,
    'starmetal_ore': starmetal_ore,
    'void_crystal': void_crystal,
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
    print(f'deepfinds: {len(made)} card pictures')


if __name__ == '__main__':
    if len(sys.argv) > 1 and sys.argv[1] == '--look':                 # (a look only: nothing written to the game)
        imgs = [f() for f in PICTURES.values()]
        px.sheet(imgs, 4, labels=[n.replace('_', ' ')[:12] for n in PICTURES]).save(sys.argv[2], 8)
    else:
        build(sys.argv[1] if len(sys.argv) > 1 else None)
