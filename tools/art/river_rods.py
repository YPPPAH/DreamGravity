"""The rods made at the River's rod workshop beyond the Leaping Salmon Rod (2027-01-01, the owner's "R16-8 build"), and
their parts from the fish run, drawn as cards (assets/art/gear-*.png) like river_gear.py: Sprites shaded from the upper
left and outlined on a backdrop, the rarer the grander.
    rod    Stormcaller Rod (heroic): out on the water in a storm, lightning striking down out of the clouds onto its tip,
           sparks crackling along it; a blank of storm-blue steel, silver fittings, a reel with a glowing core
    rod    Leviathan Rod (elite, the grandest): down in the abyss, light falling from far above, the leviathan coiled in
           the dark behind, its eye aglow; a blank of pearl, gold fittings, a shell reel with a glowing pearl
    parts  Storm Blank, Thunder Reel, Lightning Line (the Stormcaller's); Abyss Blank, Deep Reel, Kraken Line (the
           Leviathan's): each alone, at the mill in a storm or down in the deep

    python3 tools/art/gear.py          # draws these with the rest of the gear
"""
import math

import scenes
from gear import OUT, Rod, _line_to, layer
from pickaxes import _aura, _glow, _rays, _tint
from px import Img, blend, col, hx, lcg, sparkle
from sprite import E

STORM = ('#3e5a94', '#9ab8f4', '#1c2a50')          # storm-blue steel: its blank, lit, shaded
VOLT = ('#8ae8ff', '#ffffff', '#3aa8e0')           # lightning: its glow, its white core, its deep
SILV = ('#b8c4d8', '#f0f6ff', '#56607a')           # silver fittings
PEARL = ('#e4e8f0', '#ffffff', '#9aa4bc')          # nacre: pale, lit, shaded
SHEEN = ('#f0c8e8', '#c8f0f0', '#d8e0ff')          # the rainbow sheen on nacre
GOLD = ('#e0b040', '#fff0a0', '#8a6418')
ABYSS = ('#3ae0d0', '#d8fff8', '#1a8a90')          # the deep's glow: teal light of things that live there
LEATHER = ('#3a2a2a', '#5a4444', '#1e1416')


# ------------------------------------------------------------------ helpers
def _bolt(s, pts, core=VOLT[1], glow=VOLT[0], wide=1):
    """A lightning bolt along the points: a white core, a glow a pixel round it (and a fainter one past that)."""
    path = []
    for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
        n = max(abs(x1 - x0), abs(y1 - y0), 1)
        for k in range(int(n) + 1):
            path.append((round(x0 + (x1 - x0) * k / n), round(y0 + (y1 - y0) * k / n)))
    on = set(path)
    if wide:
        for x, y in path:
            for dx in range(-2, 3):
                for dy in range(-2, 3):
                    a, b = x + dx, y + dy
                    if (a, b) in on or not (0 <= a < 48 and 0 <= b < 36):
                        continue
                    d = max(abs(dx), abs(dy))
                    if d == 1:
                        s.p[b][a] = col(blend(s.p[b][a], glow, .7))
                    elif wide > 1 and (a + b) % 2 == 0:
                        s.p[b][a] = col(blend(s.p[b][a], glow, .28))
    for x, y in path:
        s.put(x, y, core)
    return path


def _arc(s, x0, y0, x1, y1, seed, c=VOLT[1], c2=VOLT[0]):
    """A little crackle of electricity from one point to another, jagged."""
    r = lcg(seed)
    n = max(2, int(math.hypot(x1 - x0, y1 - y0) / 2))
    pts = [(x0, y0)]
    for k in range(1, n):
        t = k / n
        pts.append((x0 + (x1 - x0) * t + (next(r) - .5) * 2.4, y0 + (y1 - y0) * t + (next(r) - .5) * 2.4))
    pts.append((x1, y1))
    for (a, b), (c_, d) in zip(pts, pts[1:]):
        m = max(abs(c_ - a), abs(d - b), 1)
        for k in range(int(m) + 1):
            x, y = round(a + (c_ - a) * k / m), round(b + (d - b) * k / m)
            s.put(x, y, c if k % 2 == 0 else c2)


def _storm_sky(s, top='#10122a', mid='#1c1e3c', low='#2a2c50', seed=3, cloud=('#3a3c62', '#2e3054', '#4a4e7a', '#56588a')):
    """Night in a storm: dark bands, heavy clouds rolling across, their undersides lit now and then."""
    s.bands([(0, top), (6, mid), (13, low)])
    c_top, c_low, c_lit, c_rim = cloud
    r = lcg(seed)
    for cx, cy, rx, ry in ((6, 3, 11, 4.4), (22, 1.5, 12, 4), (40, 3.5, 12, 4.6), (14, 8, 10, 3.2), (33, 8.5, 11, 3.4)):
        for y in range(36):
            for x in range(48):
                d = ((x + .5 - cx) / rx) ** 2 + ((y + .5 - cy) / ry) ** 2
                if d <= 1:
                    c = c_top if y < cy else c_low
                    if d > .7 and (x + y) % 2:
                        c = blend(s.p[y][x], c, .5)
                    if y > cy + ry * .45 and d > .45:
                        c = c_lit                                           # the underside, lit by the flash
                    s.put(x, y, c)
    for _ in range(14):                                                     # the tops of the clouds, lighter
        x, y = int(next(r) * 48), int(next(r) * 9)
        if s.p[y][x] != col(top):
            s.put(x, y, c_rim)


def _rain(s, n, seed, y0=0, y1=35, c='#8a94c8', k=.55):
    r = lcg(seed)
    for _ in range(n):
        x, y = int(next(r) * 52) - 4, y0 + int(next(r) * (y1 - y0))
        for i in range(3):
            a, b = x + i // 2, y + i
            if 0 <= a < 48 and 0 <= b < 36:
                s.p[b][a] = col(blend(s.p[b][a], c, k))


def _waves(s, top, seed, deep=('#16223c', '#1c2c4a', '#24385a'), crest='#c8dcf0', foam='#8aa4c8'):
    """A rough sea under the storm: dark rows of swell, white crests breaking along them."""
    for y in range(top, 36):
        for x in range(48):
            band = (y - top) % 5
            s.put(x, y, deep[0] if band < 2 else deep[1] if band < 4 else deep[2])
    r = lcg(seed)
    for y in range(top, 36, 3):
        ph = next(r) * 9
        for x in range(48):
            w = math.sin(x * .45 + ph + y)
            if w > .78:
                s.put(x, y, crest)
                s.put(x + 1, y + 1, foam)
            elif w > .55 and (x + y) % 2 == 0:
                s.put(x, y, foam)


def _deep(s, seed, rays=True):
    """The abyss: dark blue fading to black below, shafts of light falling from far above, motes drifting."""
    s.bands([(0, '#103a5a'), (4, '#0c2e4c'), (9, '#0a243e'), (15, '#081a30'), (22, '#061224'), (29, '#040a18')])
    if rays:
        for x0, w, k in ((8, 3, .16), (19, 4, .2), (31, 3, .14), (40, 2, .12)):
            for y in range(0, 30):
                for dx in range(w):
                    x = x0 + dx + y // 3
                    if 0 <= x < 48 and (x + y) % 2 == 0:
                        s.p[y][x] = col(blend(s.p[y][x], '#6ac8e8', k * (1 - y / 30)))
    r = lcg(seed)
    for _ in range(16):
        x, y = int(next(r) * 48), int(next(r) * 36)
        s.put(x, y, blend(s.p[y][x], '#8ae8e0', .45 + next(r) * .3))


def _glints(s, pts, c):
    for x, y in pts:
        s.put(x, y, c)


def _polish(sp, rod, base, t0, t1, c1, c2, w0=-1.1, w1=-.2, step=6):
    """A long shine down a blank's lit side, broken now and then (its polish)."""
    for x, y in [(x, y) for y in range(36) for x in range(48) if sp.img.p[y][x] == col(base)]:
        t, w = rod.at(x, y)
        if w0 < w < w1 and t0 < t < t1:
            sp.img.p[y][x] = col(c1 if int(t) % step in (0, 1) else c2)


# ------------------------------------------------------------------ Stormcaller Rod
def stormcaller():
    s = Img(48, 36)
    _storm_sky(s, '#07081a', '#0c0e24', '#12142e', seed=11, cloud=('#1c1e3a', '#16182e', '#2e3258', '#2a2c4e'))
    _waves(s, 24, 5, deep=('#0a1224', '#0e182e', '#12203a'), crest='#8aa4d0', foam='#4a6494')
    # the strike: out of the clouds onto the rod's tip, the sky lit round it
    tip = (36.5, 5.5)
    _glow(s, 37, 8, 16, '#4a6ab8', .45)
    _glow(s, 37, 6, 7, '#aee8ff', .4)
    _bolt(s, [(44, 0), (41, 2), (42, 3), (38.5, 5.2)], wide=2)
    _bolt(s, [(44, 0), (46, 3), (45, 5), (47, 8)], wide=1)                                 # a fork of it off to the side
    _bolt(s, [(10, 0), (9, 3), (11, 4), (9, 8)], core='#7a94d0', glow='#262e5a', wide=1)   # another, far off in the clouds
    _rain(s, 34, 7, c='#5a64a0', k=.45)
    # the rod, from the bottom left up to the strike
    rod = Rod((2.5, 33.5), tip)
    sp = layer()
    sp.blob([rod.quad(11, rod.L - 1.5, 1.9, 1.05)], *STORM)
    sp.blob([E(*rod.pt(.6), 2.3, 2.3)], *SILV)                                             # a silver butt cap
    sp.blob([rod.quad(1.6, 9.5, 2, 1.8)], *LEATHER)                                        # a dark leather grip, bound
    sp.blob([rod.quad(9.5, 11, 2.2, 2.2)], *SILV)
    for t in (17, 24, 30):
        sp.blob([rod.quad(t, t + 1.1, 1.8, 1.7)], *SILV)                                  # silver ferrules
    sp.blob([rod.quad(5.4, 6.8, 1, 3.6)], *SILV)
    cx, cy = rod.pt(6.1, 5.9)
    sp.blob([E(cx, cy, 3.9, 3.9)], *SILV, hd=1, ld=1)                                     # the reel: silver
    sp.blob([E(cx, cy, 2.5, 2.5)], '#2a3656', '#1a2440', '#4a5a7a')
    sp.blob([E(cx, cy, 1.5, 1.5)], VOLT[0], VOLT[1], VOLT[2])                              # its core, glowing
    sp.blob([E(cx + 5.2, cy - .6, 1.2, 1.2)], *LEATHER)
    sp.outline(OUT)
    sp.img.line(int(cx + 2), int(cy - .4), int(cx + 4), int(cy - .6), col(SILV[1]))
    _polish(sp, rod, STORM[0], 11, rod.L - 3, '#c8dcff', '#6a8ad0', -1.2, -.5)
    for k in range(int(12 * 2), int((rod.L - 3) * 2)):                                      # a lightning line inlaid along it, zigzag
        t = k / 2
        x, y = rod.ipt(t, .35 if (int(t) // 2) % 2 else -.05)
        if sp.img.p[y][x][3] and sp.img.p[y][x] != col(OUT):
            sp.img.put(x, y, col(VOLT[0] if int(t) % 4 else VOLT[1]))
    for t in (3.4, 5.4, 7.4):
        a, b = rod.ipt(t, -1.8), rod.ipt(t + .8, 1.8)
        sp.img.line(a[0], a[1], b[0], b[1], col('#140c0e'))
    _aura(s, sp, '#6ab8ff', .38, .14)
    sp.onto(s)
    # sparks crackling along it, the line glowing down into the sea
    _line_to(s, rod, rod.L - 1, (44, 24), 1.2, '#c8f4ff')
    for t, w, dt, dw, seed in ((21, 3, 4, 2, 2), (29, -3.2, 4, 1, 3)):
        a, b = rod.pt(t, w)
        c, d = rod.pt(t + dt, w + dw)
        _arc(s, a, b, c, d, seed)
    for x, y in ((44, 24), (43, 25), (45, 25)):
        s.put(x, y, '#ffffff')
    sparkle(s, 37, 5, hx('#ffffff'), hx('#aee8ff'))
    sparkle(s, 20, 9, hx('#ffffff'), hx('#8ae8ff'))
    sparkle(s, 29, 27, hx('#e8f8ff'), hx('#5a9ad8'))
    for x, y in ((25, 4), (5, 20), (46, 14), (31, 19)):
        s.put(x, y, '#aee8ff')
    return s


# ------------------------------------------------------------------ Leviathan Rod
def _leviathan_shape(s):
    """The leviathan in the dark behind: a great serpent's coil, its head turned towards us, spines along its back, lamps
    of light down its side, one eye aglow."""
    body = layer()
    pts = []
    for k in range(0, 121):                                                   # its body: a coil, thick at the head, thinning
        t = k / 120
        a = -2.4 + t * 3.8                                                    # from its head (top left) over the top and down the right
        rr = 15 - t * 3
        pts.append((27 + math.cos(a) * rr * 1.25, 19 + math.sin(a) * rr * .8, 4.8 - t * 3.6))
    m = set()
    for x0, y0, w in pts:
        m |= body.mask([E(x0, y0, w, w * .9)])
    head = body.mask([[(6, 12), (11, 8.5), (17, 9), (20, 12.5), (17, 15.5), (10, 16.6), (5, 15)]])
    jaw = body.mask([[(5, 15), (10, 16.8), (15, 16.4), (11, 18.6), (6, 17.6)]])
    m |= head | jaw
    for x, y in m:
        body.img.p[y][x] = col('#040c18')
    for x, y in m:                                                             # lit along its upper side by the light from above
        if (x, y - 1) not in m:
            body.img.p[y][x] = col('#3a8aa0')
        elif (x, y - 2) not in m:
            body.img.p[y][x] = col('#16465e' if (x + y) % 2 else '#0c2a3e')
        elif (x + 1, y + 1) not in m and (x + y) % 2 == 0:
            body.img.p[y][x] = col('#0a1e30')
    for x0, y0, w in pts[6:110:7]:                                             # spines along its back
        a, b = int(x0), int(y0 - w * .9) - 1
        for i in range(3):
            body.img.put(a, b - i, col('#2a6a84' if i == 0 else '#1a4a64' if i == 1 else '#123a50'))
    for x0, y0, w in pts[4:100:9]:                                             # the lamps along its side
        a, b = int(x0), int(y0 + w * .35)
        body.img.put(a, b, col(ABYSS[0]))
        body.img.put(a + 1, b, col('#1a8a90'))
    for x in range(7, 15, 2):                                                  # teeth along the mouth
        body.img.put(x, 16, col('#c8e0e8'))
    body.onto(s)
    _glow(s, 13, 12, 5, '#ffb040', .5)                                         # its eye, glowing gold in the dark
    s.put(13, 11, '#ffe8a0')
    s.put(14, 11, '#ffb040')
    s.put(13, 12, '#ff8a20')
    s.put(14, 12, '#c84a10')


def leviathan():
    s = Img(48, 36)
    _deep(s, 21)
    _rays(s, 30, -8, 7, 46, '#8ad8f0', .2, 30, .7)                              # light falling from the surface, far above
    _glow(s, 27, 16, 22, '#1e6a8a', .55)                                        # the water lit behind it, so it shows dark
    _leviathan_shape(s)
    _glow(s, 33, 13, 19, '#4ad8d0', .22)
    _glow(s, 34, 9, 9, '#e8fff8', .32)
    for x in range(48):                                                         # the sea floor: dark sand, bones of old wrecks
        top = 31 + round(math.sin(x * .3) * 1.1 + math.sin(x * .9) * .4)
        for y in range(top, 36):
            s.put(x, y, '#0c1624' if y > top else '#1a2c40')
    for x0, h0 in ((3, 5), (42, 4)):                                            # glowing weed on the floor
        for i in range(h0):
            s.put(x0 + round(math.sin(i * .9) * .8), 31 - i, ABYSS[0] if i % 2 else '#1a8a90')
    # the rod: a blank of pearl, gold fittings, a shell reel with a glowing pearl, the line glowing down into the dark
    rod = Rod((2.5, 33.5), (36.5, 3.5))
    sp = layer()
    sp.blob([rod.quad(11, rod.L - 1.5, 1.55, .85)], *PEARL)
    sp.blob([E(*rod.pt(.6), 2.4, 2.4)], *GOLD)                                  # a gold butt cap
    sp.blob([rod.quad(1.6, 9.5, 2.05, 1.85)], '#1e3a4e', '#3a6a80', '#0e1e2c')   # a grip of sharkskin, deep teal
    sp.blob([rod.quad(9.5, 11.2, 2.3, 2.3)], *GOLD)
    for t in (16.5, 22.5, 28.5, 34):
        sp.blob([rod.quad(t, t + 1.1, 1.8, 1.7)], *GOLD)                        # gold ferrules
    sp.blob([rod.quad(5.4, 6.8, 1, 3.6)], *GOLD)
    cx, cy = rod.pt(6.1, 6)
    shell = sp.blob([E(cx, cy, 4.1, 4.1)], *PEARL, hd=1, ld=2)                  # the reel: a shell, ribbed, pearl
    for x, y in shell:
        a = math.atan2(y + .5 - cy, x + .5 - cx)
        if int((a + math.pi) / (math.pi / 6)) % 2 == 0 and math.hypot(x + .5 - cx, y + .5 - cy) > 1.6 and sp.img.p[y][x] == col(PEARL[0]):
            sp.img.p[y][x] = col('#c8d0e4')
    sp.blob([E(cx, cy, 1.7, 1.7)], ABYSS[0], ABYSS[1], ABYSS[2])               # its pearl, glowing
    sp.blob([E(cx + 5.4, cy - .6, 1.2, 1.2)], *GOLD)
    sp.outline(OUT)
    sp.img.line(int(cx + 2.2), int(cy - .4), int(cx + 4.2), int(cy - .6), col(GOLD[1]))
    for x, y in [(x, y) for y in range(36) for x in range(48) if sp.img.p[y][x] == col(PEARL[0])]:   # its nacre's sheen
        t, w = rod.at(x, y)
        if 11 < t < rod.L - 2:
            if -1.2 < w < -.2:
                sp.img.p[y][x] = col(SHEEN[int(t / 3) % 3])
            elif w > .4 and int(t) % 4 == 0:
                sp.img.p[y][x] = col('#b8c0d8')
    for t in (3.4, 5.4, 7.4):
        a, b = rod.ipt(t, -1.8), rod.ipt(t + .8, 1.8)
        sp.img.line(a[0], a[1], b[0], b[1], col('#0a141e'))
    _aura(s, sp, '#c8fff4', .42, .16)
    sp.onto(s)
    _line_to(s, rod, rod.L - 1, (44, 30), 1.6, '#8afff0')
    lu = layer()                                                                # a lure of gold at the end, a lamp on it like an angler's
    lu.blob([E(44.5, 30.5, 1.6, 1.1)], *GOLD)
    lu.outline(OUT)
    lu.onto(s)
    _glow(s, 44.5, 29, 4, '#8afff0', .5)
    sparkle(s, 36, 3, hx('#ffffff'), hx('#c8fff4'))
    sparkle(s, 24, 5, hx('#ffffff'), hx('#8ae8e0'))
    sparkle(s, 42, 18, hx('#e8fff8'), hx('#3ae0d0'))
    sparkle(s, 6, 24, hx('#e8fff8'), hx('#3ae0d0'))
    for x, y in ((30, 2), (45, 9), (18, 27), (28, 30), (40, 24)):                # bubbles rising
        s.put(x, y, '#c8fff8')
    return s


# ------------------------------------------------------------------ the Stormcaller's parts
def _storm_bench(s, top=26):
    """The mill's workbench by night in a storm: the boards dark, a window behind with the storm outside, rain on it, a
    flash of lightning in it lighting the bench blue."""
    s.bands([(0, '#1a1826'), (14, '#201e2e'), (22, '#262232')])
    for x in range(0, 48, 7):
        s.rect(x, 0, x, top - 1, '#141220')
    s.rect(24, 2, 45, 17, '#2a2c50')                                           # the window
    for y in range(3, 17):
        for x in range(25, 45):
            s.put(x, y, '#1e2040' if y > 9 else '#2a2c54')
    _bolt(s, [(38, 3), (36, 7), (37, 8), (34, 12), (35, 13), (33, 16)], wide=1)
    for x in range(24, 46):                                                    # its frame and the cross of its bars
        s.put(x, 2, '#3a2e2a')
        s.put(x, 17, '#4a3a30')
        s.put(x, 9, '#3a2e2a')
    for y in range(2, 18):
        s.put(24, y, '#3a2e2a')
        s.put(45, y, '#3a2e2a')
        s.put(34, y, '#3a2e2a')
    for x, y in ((27, 5), (29, 11), (31, 6), (41, 12), (43, 5), (26, 14), (40, 4)):    # rain on the glass
        s.put(x, y, '#6a74a8')
        s.put(x, y + 1, '#4a5488')
    for y in range(top, 36):
        for x in range(48):
            c = '#4a3a3a' if y == top else '#2e2426' if (y - top) % 4 else '#20181a'
            s.put(x, y, c)
    for x in range(14, 48):                                                    # the flash's light on the bench
        if (x + top) % 2 == 0:
            s.put(x, top, '#6a78b0')


def storm_blank():
    s = Img(48, 36)
    _storm_bench(s, 25)
    rod = Rod((4.5, 32), (43.5, 5))
    sp = layer()
    sp.blob([rod.quad(3, rod.L - 2, 2.1, 1.2)], *STORM)                        # the blank, tapering: storm-blue steel
    sp.blob([E(*rod.pt(3.2), 2.1, 2.1)], *STORM)
    sp.blob([rod.quad(rod.L - 5.6, rod.L - 1.4, 1.75, 1.75)], *SILV)            # a silver ferrule at the tip end
    sp.blob([rod.quad(5, 8, 2.6, 2.6)], *SILV)                                  # and a silver band at the butt
    sp.outline(OUT)
    _polish(sp, rod, STORM[0], 9, rod.L - 7, '#a8c4f0', '#5a7ab0', step=7)
    zig = [rod.ipt(t, (.55 if (int(t) // 2) % 2 else -.15)) for t in range(10, int(rod.L) - 6)]
    for x, y in zig:                                                            # a lightning line inlaid down it, glowing
        if sp.img.p[y][x][3] and sp.img.p[y][x] != col(OUT):
            sp.img.put(x, y, col(VOLT[0]))
    _aura(s, sp, '#6ab8ff', .45, .18)
    sp.onto(s)
    for t, w, dt, dw, seed in ((16, -3.2, 4, -.6, 5), (28, 3, 4, 1, 6), (9, 3.4, 3, 1.4, 7)):
        a, b = rod.pt(t, w)
        c, d = rod.pt(t + dt, w + dw)
        _arc(s, a, b, c, d, seed)
    sparkle(s, 40, 7, hx('#ffffff'), hx('#8ae8ff'))
    sparkle(s, 12, 17, hx('#e8f8ff'), hx('#6ab8ff'))
    _glints(s, ((8, 30), (20, 33), (33, 30)), '#5a6a9a')
    return s


def thunder_reel():
    s = Img(48, 36)
    _storm_sky(s, '#0e1026', '#161a36', '#1e2244', seed=17)
    _glow(s, 22, 19, 17, '#3a5aa8', .4)
    _rain(s, 40, 9, c='#6a78b0', k=.45)
    cx, cy = 22, 19
    sp = layer()
    sp.blob([[(17, 4.5), (27, 4.5), (26, 7), (18, 7)]], *SILV)                 # the foot that clips to the rod
    sp.blob([[(20, 6.5), (24, 6.5), (24, 9.5), (20, 9.5)]], *SILV)
    sp.blob([E(cx, cy, 11.4, 11.4)], '#4a5a7a', '#8a9ab8', '#222a3e', hd=1, ld=2)   # dark iron, its rim
    sp.blob([E(cx, cy, 9.2, 9.2)], '#1a2440', '#10162a', '#3a4a6a')            # hollowed
    for deg in range(0, 360, 45):                                               # the spokes, like a wheel of bolts
        a = math.radians(deg + 22)
        for k in range(3, 9):
            sp.img.put(int(cx + math.cos(a) * k), int(cy + math.sin(a) * k), col('#4a5a7a' if k < 8 else '#8a9ab8'))
    sp.blob([E(cx, cy, 3.4, 3.4)], VOLT[0], VOLT[1], VOLT[2])                   # its core: a ball of lightning
    sp.blob([E(cx - .6, cy - .6, 1.2, 1.2)], '#ffffff')
    sp.blob([[(cx + 1, cy - 1), (cx + 12.6, cy - 6.6), (cx + 13.6, cy - 4.8), (cx + 2, cy + 1)]], *SILV)   # the crank arm
    sp.blob([E(cx + 14.4, cy - 6.8, 2.2, 2.6)], *LEATHER)
    sp.outline(OUT)
    for x, y in ((15, 12), (14, 13), (16, 11)):
        sp.img.put(x, y, col('#c8d4e8'))
    _aura(s, sp, '#5aa8ff', .4, .16)
    sp.onto(s)
    for k, deg in enumerate((20, 110, 200, 290)):                              # lightning crackling from the core out past the rim
        a = math.radians(deg)
        _arc(s, cx + math.cos(a) * 3, cy + math.sin(a) * 3, cx + math.cos(a) * 14, cy + math.sin(a) * 13, 30 + k)
    for x, y in ((7, 6), (38, 30), (41, 9), (6, 30)):
        sparkle(s, x, y, hx('#ffffff'), hx('#8ae8ff'))
    return s


def lightning_line():
    s = Img(48, 36)
    s.bands([(0, '#1c1a30'), (8, '#22203a'), (16, '#282644')])                # the mill's window at night, in the storm
    for y in range(1, 24):
        for x in range(48):
            if (x * 7 + y * 3) % 23 == 0:
                s.put(x, y, '#3a3c66')
    _bolt(s, [(8, 0), (6, 4), (8, 5), (5, 10), (7, 11), (4, 16)], wide=2)
    _rain(s, 46, 13, y1=25, c='#5a64a0', k=.5)
    s.rect(0, 26, 47, 35, '#3a2c30')                                           # the sill
    s.rect(0, 26, 47, 26, '#5a4444')
    for x0, y0, n in ((3, 30, 8), (30, 32, 10), (16, 34, 6)):
        s.rect(x0, y0, x0 + n, y0, '#2a2022')
    scenes.shadow(s, 22, 28, 12, '#2a2022')
    _glow(s, 21, 17, 15, '#3a6ac8', .4)
    sp = layer()
    sp.blob([E(9.5, 17, 4.2, 10.5)], '#4a5a7a', '#8a9ab8', '#222a3e')          # the near flange: dark iron
    sp.blob([[(9, 8.4), (32, 8.4), (32, 25.6), (9, 25.6)]], VOLT[0], VOLT[1], VOLT[2])   # the line wound on it, alight
    sp.blob([E(32, 17, 4.2, 10.5)], '#4a5a7a', '#8a9ab8', '#222a3e')           # the far flange
    sp.blob([E(32, 17, 2.4, 7)], '#2a3650', '#4a5a7a', '#141c2e')
    sp.blob([E(32, 17, 1, 2.6)], '#0e1220')
    sp.outline(OUT)
    for x in range(12, 29):                                                    # the windings: fine lines, a bright band across
        for y in range(9, 26):
            if sp.img.p[y][x] == col(VOLT[0]):
                if (x + y * 2) % 5 == 0:
                    sp.img.p[y][x] = col('#5ac8f0')
                if 11 <= y <= 13:
                    sp.img.p[y][x] = col('#ffffff' if (x + y) % 3 else '#e8fcff')
                elif y >= 22:
                    sp.img.p[y][x] = col(VOLT[2])
    _aura(s, sp, '#8ae8ff', .5, .2)
    sp.onto(s)
    pts = []
    for k in range(0, 40):                                                      # a loose end, crackling as it curls off
        t = k / 39
        pts.append((28 + t * 16 + math.sin(t * 7) * 2.4, 24 + t * 6 - math.sin(t * 3.4) * 7))
    for i, (x, y) in enumerate(pts):
        s.put(round(x), round(y), '#ffffff' if i % 3 else VOLT[0])
    _arc(s, 36, 22, 41, 18, 41)
    _arc(s, 14, 8, 18, 3, 42)
    sparkle(s, 44, 29, hx('#ffffff'), hx('#8ae8ff'))
    sparkle(s, 38, 8, hx('#ffffff'), hx('#8ae8ff'))
    return s


# ------------------------------------------------------------------ the Leviathan's parts
def _seabed(s, seed, top=27):
    """The floor of the deep: dark sand, a few stones, glowing specks."""
    for x in range(48):
        t_ = top + round(math.sin(x * .35) * .9)
        for y in range(t_, 36):
            s.put(x, y, '#142234' if y == t_ else '#0c1828' if (x + y) % 3 else '#0a1422')
    r = lcg(seed)
    for _ in range(7):
        x, y = int(next(r) * 48), top + 2 + int(next(r) * 7)
        s.put(x, y, ABYSS[0])


def abyss_blank():
    s = Img(48, 36)
    _deep(s, 31)
    _seabed(s, 32, 26)
    _glow(s, 24, 18, 18, '#2a8aa8', .3)
    rod = Rod((4.5, 31), (43.5, 6))
    sp = layer()
    sp.blob([rod.quad(3, rod.L - 2, 2.1, 1.2)], *PEARL)                        # the blank of pearl, tapering
    sp.blob([E(*rod.pt(3.2), 2.1, 2.1)], *PEARL)
    sp.blob([rod.quad(rod.L - 5.6, rod.L - 1.4, 1.75, 1.75)], *GOLD)            # a gold ferrule at the tip end
    sp.blob([rod.quad(5, 8, 2.6, 2.6)], *GOLD)                                  # and a gold band at the butt
    sp.outline(OUT)
    for x, y in [(x, y) for y in range(36) for x in range(48) if sp.img.p[y][x] == col(PEARL[0])]:
        t, w = rod.at(x, y)
        if 8 < t < rod.L - 6:
            if -1.3 < w < -.2:
                sp.img.p[y][x] = col(SHEEN[int(t / 3) % 3])
            elif w > .5 and int(t * 1.7) % 5 == 0:
                sp.img.p[y][x] = col('#b0b8d0')
    _aura(s, sp, '#8afff0', .4, .16)
    sp.onto(s)
    for x, y in ((10, 20), (30, 11), (38, 21), (20, 29)):                       # bubbles
        s.put(x, y, '#c8fff8')
        s.put(x + 1, y - 2, '#8ae8e0')
    sparkle(s, 40, 8, hx('#ffffff'), hx('#c8fff4'))
    sparkle(s, 14, 14, hx('#e8fff8'), hx('#3ae0d0'))
    return s


def deep_reel():
    s = Img(48, 36)
    _deep(s, 41, rays=False)
    _glow(s, 22, 19, 18, '#1a6a8a', .5)
    _glow(s, 22, 19, 9, '#3ae0d0', .25)
    cx, cy = 22, 19
    sp = layer()
    sp.blob([[(17, 4.5), (27, 4.5), (26, 7), (18, 7)]], *GOLD)                 # the foot, gold
    sp.blob([[(20, 6.5), (24, 6.5), (24, 9.5), (20, 9.5)]], *GOLD)
    shell = sp.blob([E(cx, cy, 11.4, 11.4)], *PEARL, hd=1, ld=2)               # a shell, ribbed from its middle
    for x, y in shell:
        a = math.atan2(y + .5 - cy, x + .5 - cx)
        d = math.hypot(x + .5 - cx, y + .5 - cy)
        if sp.img.p[y][x] != col(PEARL[0]):
            continue
        if int((a + math.pi) / (math.pi / 8)) % 2 == 0 and d > 3:
            sp.img.p[y][x] = col('#c8d0e4')
        if 8.6 < d < 9.6:
            sp.img.p[y][x] = col(SHEEN[int((a + math.pi) * 3) % 3])
    sp.blob([E(cx, cy, 3.4, 3.4)], ABYSS[0], ABYSS[1], ABYSS[2])                # its pearl, glowing
    sp.blob([E(cx - .7, cy - .7, 1.1, 1.1)], '#ffffff')
    sp.blob([[(cx + 1, cy - 1), (cx + 12.6, cy - 6.6), (cx + 13.6, cy - 4.8), (cx + 2, cy + 1)]], *GOLD)   # the crank arm
    sp.blob([E(cx + 14.4, cy - 6.8, 2.2, 2.6)], '#1e3a4e', '#3a6a80', '#0e1e2c')
    sp.outline(OUT)
    _aura(s, sp, '#8afff0', .45, .2)
    sp.onto(s)
    for k, (x, y) in enumerate(((37, 26), (38, 22), (36, 18), (39, 14), (8, 29), (9, 25), (7, 21))):   # bubbles rising off it
        s.put(x, y, '#c8fff8' if k % 2 else '#8ae8e0')
        if k % 3 == 0:
            s.put(x + 1, y, '#5ac8c8')
    sparkle(s, 12, 8, hx('#ffffff'), hx('#c8fff4'))
    sparkle(s, 39, 31, hx('#e8fff8'), hx('#3ae0d0'))
    return s


def kraken_line():
    s = Img(48, 36)
    _deep(s, 51)
    _seabed(s, 52, 27)
    _glow(s, 21, 17, 16, '#2a6a9a', .4)
    sp = layer()
    sp.blob([E(9.5, 17, 4.2, 10.5)], *PEARL)                                   # the spool: pearl flanges
    sp.blob([[(9, 8.4), (32, 8.4), (32, 25.6), (9, 25.6)]], '#3a2a6a', '#7a5ab8', '#1a1240')   # the line on it: deep violet
    sp.blob([E(32, 17, 4.2, 10.5)], *PEARL)
    sp.blob([E(32, 17, 2.4, 7)], '#c8d0e4', '#ffffff', '#8a94ac')
    sp.blob([E(32, 17, 1, 2.6)], '#0e1220')
    sp.outline(OUT)
    for x in range(12, 29):
        for y in range(9, 26):
            if sp.img.p[y][x] == col('#3a2a6a'):
                if (x + y * 2) % 5 == 0:
                    sp.img.p[y][x] = col('#2a1e50')
                if 11 <= y <= 12:
                    sp.img.p[y][x] = col('#a888e0' if (x + y) % 3 else '#c8f0f0')
    sp.onto(s)
    # a kraken's tentacle rising from the deep behind it, curling over the spool, its suckers showing
    tn = layer()
    ctrl = [(47, 36), (42, 30), (40, 20), (38, 10), (31, 4), (24, 5), (22, 9), (25, 11)]
    pts = []
    for i in range(len(ctrl) - 1):                                           # a smooth path through the points (Catmull-Rom)
        p0, p1, p2, p3 = ctrl[max(i - 1, 0)], ctrl[i], ctrl[i + 1], ctrl[min(i + 2, len(ctrl) - 1)]
        for k in range(12):
            u = k / 12
            pts.append(tuple(.5 * (2 * p1[j] + (-p0[j] + p2[j]) * u + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * u * u
                                   + (-p0[j] + 3 * p1[j] - 3 * p2[j] + p3[j]) * u ** 3) for j in (0, 1)))
    m = set()
    for i, (x0, y0) in enumerate(pts):
        w = 3.1 - 2.5 * i / len(pts)
        m |= tn.mask([E(x0, y0, w, w)])
    for x, y in m:
        tn.img.p[y][x] = col('#8a3a6a')
    for x, y in m:
        if (x - 1, y) not in m or (x, y - 1) not in m:
            tn.img.p[y][x] = col('#d07aa4')
        elif (x + 1, y) not in m or (x, y + 1) not in m:
            tn.img.p[y][x] = col('#4a1a3a')
    for i in range(4, len(pts) - 6, 6):                                       # suckers down its inner side
        (x0, y0), (x1, y1) = pts[i], pts[i + 1]
        nx, ny = -(y1 - y0), x1 - x0
        nn = math.hypot(nx, ny) or 1
        w = 3.1 - 2.5 * i / len(pts)
        x, y = int(x0 - nx / nn * w * .55), int(y0 - ny / nn * w * .55)
        if (x, y) in m:
            tn.img.put(x, y, col('#f8d0e4'))
            tn.img.put(x + 1, y, col('#c86a98'))
    tn.outline(OUT)
    tn.onto(s)
    for x, y in ((6, 6), (40, 8), (43, 18), (18, 30)):
        s.put(x, y, '#c8fff8')
    sparkle(s, 38, 4, hx('#ffffff'), hx('#c8a8ff'))
    sparkle(s, 5, 28, hx('#e8fff8'), hx('#3ae0d0'))
    return s


IDS = ['gear-stormcaller', 'gear-leviathan', 'gear-storm_blank', 'gear-thunder_reel', 'gear-lightning_line',
       'gear-abyss_blank', 'gear-deep_reel', 'gear-kraken_line']
CARDS = {'gear-stormcaller': stormcaller, 'gear-leviathan': leviathan, 'gear-storm_blank': storm_blank,
         'gear-thunder_reel': thunder_reel, 'gear-lightning_line': lightning_line, 'gear-abyss_blank': abyss_blank,
         'gear-deep_reel': deep_reel, 'gear-kraken_line': kraken_line}
assert list(CARDS) == IDS


if __name__ == '__main__':
    import os
    import sys
    from px import sheet
    out = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'build', 'preview', 'river_rods.png')
    sheet([fn() for fn in CARDS.values()], 4, labels=[c[5:] for c in CARDS]).save(out, 6)
    print('wrote', out)
