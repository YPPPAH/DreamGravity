"""The water items added on 2026-12-13, so every rarity of water has five equipment and five blessings.
Shapes come from itemkit.py; the older water items are in items.py."""
import math

import scenes
from itemkit import (BONE, BRONZE, GOLD, IRON, LEATHER, OUT, STEEL, WOOD, Axis, aura, band_ring, bow, chain, crown,
                     cuirass, edge_of, fuller, gem, grip, heater_shield, helm, line, new, orb, pt, recolour, ring,
                     round_shield, scales, shaft, spearhead, star, sword, wing)
from px import col, hx, sparkle
from sprite import E

CORAL = ('#ff7f9a', '#ffb3c4', '#c84a6e')
PEARL = ('#eaf4ff', '#ffffff', '#9fc0e0')
SEA = ('#3f8cff', '#a8dcff', '#1b4f96')
ICE = ('#5fb4ec', '#c8f0ff', '#2a6cb8')
DEEP = ('#1f2a5a', '#3a4f8a', '#0e1430')
SEAL = ('#7a8494', '#a8b2c0', '#4a5262')
TEAL = ('#1f6f7a', '#3fb0b8', '#124a52')
SHELL = ('#ffd9d0', '#fff6f0', '#e09a9a')
INK = ('#8a3ab8', '#c07ae8', '#4a1a6a')
BRASS = ('#d8a040', '#ffe08a', '#8a5a1a')
FOAM = '#e6fbff'


def bubbles(s, pts):
    for x, y in pts:
        s.put(x, y, FOAM)
        s.put(x + 1, y - 1, '#aee6f4')


def tentacle(start, mid, ctrl, centre, r0, w0):
    """A tapering tentacle: a curve from `start` to `mid` (bent towards `ctrl`), then a curl round `centre`.
    Returns its two sides as point lists."""
    line_ = []
    for i in range(30):
        k = i / 30
        line_.append(((1 - k) ** 2 * start[0] + 2 * k * (1 - k) * ctrl[0] + k * k * mid[0],
                      (1 - k) ** 2 * start[1] + 2 * k * (1 - k) * ctrl[1] + k * k * mid[1]))
    a0 = math.atan2(mid[1] - centre[1], mid[0] - centre[0])
    for i in range(16):
        k = i / 15
        r = r0 * (1 - .6 * k)
        a = a0 + k * math.pi * 1.5
        line_.append((centre[0] + r * math.cos(a), centre[1] + r * math.sin(a)))
    sa, sb = [], []
    n = len(line_)
    for i, (x, y) in enumerate(line_):
        x0, y0 = line_[max(0, i - 1)]
        x1, y1 = line_[min(n - 1, i + 1)]
        L = math.hypot(x1 - x0, y1 - y0) or 1
        nx, ny = -(y1 - y0) / L, (x1 - x0) / L
        w = w0 * (1 - i / n) + .6
        sa.append((x + nx * w, y + ny * w))
        sb.append((x - nx * w, y - ny * w))
    return sa, sb


def deep(s, k=.5):
    """Sink a scene into darker water."""
    for y in range(36):
        for x in range(48):
            s.p[y][x] = scenes.blend(s.p[y][x], '#0b1838', k)
    return s


# ===================================================================== equipment
def coral_dagger():
    s = scenes.water(1, 'under')
    scenes.halo(s, 27, 15, 13, '#7fd0f0')
    sp = new()
    ax = Axis(10, 31, 42)
    bm, gm = sword(sp, ax, L=33, hilt=11, bw=3.4, blade=CORAL, guard=GOLD, wrap=TEAL, pommel=PEARL, gw=5.6)
    for t, w in ((18, -4.6), (23, 4.2), (27, -3.8)):                                   # coral knobs on the blade
        x, y = ax.P(t, w)
        sp.blob([E(x, y, 1.4, 1.4)], *CORAL)
    sp.outline(OUT)
    fuller(sp, ax, 14, 28, CORAL[1])
    sp.onto(s, 0, 0)
    bubbles(s, ((38, 6), (41, 11), (9, 10), (12, 4)))
    return s


def seal_cloak():
    s = scenes.water(2, 'shore')
    sp = new()
    sp.blob([[(17, 6), (31, 6), (35, 14), (39, 28), (35, 31), (24, 32), (13, 31), (9, 28), (13, 14)]], *SEAL, hd=2, ld=2)   # the cloak
    sp.blob([E(24, 7, 7.4, 3)], *SEAL)                                                    # the hood's rim
    sp.blob([E(24, 7.6, 4.4, 1.6)], '#2a2e3a')
    sp.outline(OUT)
    m = sp.mask([[(17, 9), (31, 9), (35, 14), (38, 28), (10, 28), (13, 14)]])
    recolour(sp, m, lambda x, y: '#5a6272' if (x * 7 + y * 13) % 19 == 0 else '#c8d0dc' if (x * 5 + y * 11) % 23 == 0 else None)   # seal spots
    for x0 in (20, 28):                                                                 # folds
        line(sp, (x0, 12), (x0 + (x0 - 24) * .4, 30), SEAL[2])
    sp.blob([[(23.4, 12), (24.6, 12), (27, 31), (21, 31)]], '#e8dcc0', '#fff8e4', '#b0a080')   # open down the front, a pale fur lining
    line(sp, (24, 13), (24, 31), '#2a2e3a')
    sp.blob([E(24, 11, 2, 2)], *PEARL)                                                    # a pearl clasp
    sp.onto(s, 0, 0)
    return s


def harpoon():
    s = scenes.water(3, 'under')
    scenes.halo(s, 30, 12, 12, '#7fd0f0')
    sp = new()
    ax = Axis(6, 33, 40)
    shaft(sp, ax, 0, 34, 1.3, WOOD)
    hm = spearhead(sp, ax, 33, 46, w=3, c=STEEL)
    for k in (-1, 1):                                                                   # the barbs
        sp.blob([[ax.P(36, k * 1.2), ax.P(33.4, k * 4.6), ax.P(37.6, k * 1.4)]], *STEEL)
    sp.blob([ax.poly([(10, -2), (14, -2), (14, 2), (10, 2)])], '#d8c49a', '#f4e8cc', '#a08a62')   # rope binding
    sp.outline(OUT)
    for t in (11, 13):
        line(sp, ax.P(t, -1.6), ax.P(t, 1.6), '#a08a62')
    sp.onto(s, 0, 0)
    prev = None                                                                         # the rope trailing off
    for i in range(16):
        x, y = 10 - i * .3 + 2.4 * math.sin(i * .6), 27 - i * 1.4
        if prev:
            s.put(round(x), round(y), '#e8d8b0')
        prev = (x, y)
    bubbles(s, ((40, 22), (36, 28), (14, 8)))
    return s


def shell_helm():
    s = scenes.water(4, 'shore')
    sp = new()
    m = helm(sp, 24, 18, 10, SHELL, trim=CORAL)
    sp.blob([star(24, 8, 5, 4, 2.2, rot=-math.pi / 2)], *SHELL)                          # a spiked conch crown
    sp.outline(OUT)
    for k in range(-3, 4, 2):                                                           # ridges fanning down the dome
        line(sp, (24 + k * .6, 10), (24 + k * 2.6, 17), SHELL[2])
    pt(sp, 19, 12, '#ffffff')
    sp.onto(s, 0, 0)
    return s


def tide_amulet():
    s = scenes.water(5, 'under')
    scenes.halo(s, 24, 21, 11, '#7fd0f0')
    sp = new()
    chain(sp, 11, 1, 22, 14, 3, GOLD)
    chain(sp, 37, 1, 26, 14, 3, GOLD)
    sp.blob([E(24, 15, 3, 1.8)], *GOLD)
    sp.blob([[(24, 14), (28, 21), (29.6, 25), (28, 29), (24, 31), (20, 29), (18.4, 25), (20, 21)]], *SEA, hd=2, ld=2)   # a blue drop
    sp.blob([E(23, 25, 2, 3)], '#7fc0ff', '#ffffff', SEA[0])
    sp.outline(OUT)
    pt(sp, 22, 22, '#ffffff')
    sp.onto(s, 0, 0)
    sparkle(s, 33, 25, hx('#ffffff'), hx('#9fe6ff'))
    bubbles(s, ((14, 20), (36, 14)))
    return s


def anchor_flail():
    s = scenes.water(6, 'under')
    scenes.halo(s, 30, 22, 11, '#7fd0f0')
    sp = new()
    ax = Axis(5, 12, -28)
    grip(sp, ax, 1.5, 10, 2, LEATHER, IRON)
    sp.blob([E(*ax.P(11), 1.8, 1.8)], *IRON)
    cx, cy = 31, 21                                                                     # the anchor
    sp.blob([[(cx - 1.2, cy - 8), (cx + 1.2, cy - 8), (cx + 1.2, cy + 7), (cx - 1.2, cy + 7)]], *IRON)
    sp.blob([[(cx - 5, cy - 4.6), (cx + 5, cy - 4.6), (cx + 5, cy - 2.6), (cx - 5, cy - 2.6)]], *IRON)
    arc = []
    for i in range(13):
        a = math.radians(180 * i / 12)
        arc.append((cx + 8 * math.cos(a), cy + 3 + 5 * math.sin(a)))
    inner = [(cx + 6 * math.cos(math.radians(180 * i / 12)), cy + 3 + 3.2 * math.sin(math.radians(180 * i / 12))) for i in range(12, -1, -1)]
    sp.blob([arc + inner], *IRON, hd=1, ld=2)
    for k in (-1, 1):                                                                   # flukes
        sp.blob([[(cx + k * 8.6, cy + 3), (cx + k * 10.4, cy + .4), (cx + k * 6.6, cy + 2.4)]], *IRON)
    ring(sp, cx, cy - 9.6, 1.8, IRON[0])
    sx, sy = ax.P(11)                                                                   # the chain from the grip to the ring
    for i in range(11):
        k = i / 10
        x = sx + (cx - sx) * k
        y = sy + (cy - 11 - sy) * k + 3 * math.sin(math.pi * k)
        sp.blob([E(x, y, 1.3, 1.1)], *(IRON if i % 2 else STEEL))
    sp.outline(OUT)
    pt(sp, cx - 1, cy - 6, IRON[1])
    sp.onto(s, 0, 0)
    bubbles(s, ((42, 8), (40, 14), (10, 26)))
    return s


def turtle_shield():
    s = scenes.water(7, 'under')
    scenes.halo(s, 24, 17, 15, '#7fd0f0')
    sp = new()
    rm, fm = round_shield(sp, 24, 17, 14, ('#5a8a3a', '#8ac060', '#2f5a24'), ('#8a6a3a', '#c09a5a', '#5a3a1a'))
    hexes = [(24, 17)] + [(24 + 6.4 * math.cos(math.radians(a)), 17 + 6.4 * math.sin(math.radians(a))) for a in range(30, 390, 60)]
    for hx_, hy in hexes:                                                               # the plates of the shell
        sp.blob([[(hx_ + 3 * math.cos(math.radians(a)), hy + 3 * math.sin(math.radians(a))) for a in range(0, 360, 60)]],
                '#6a9a44', '#a8d478', '#3a6a2a')
    sp.outline(OUT)
    sp.onto(s, 0, 0)
    bubbles(s, ((6, 8), (42, 6), (41, 26)))
    return s


def diver_helm():
    s = scenes.water(8, 'under')
    scenes.halo(s, 24, 17, 14, '#7fd0f0')
    sp = new()
    sp.blob([E(24, 16, 11, 11)], *BRASS, hd=2, ld=2)                                      # the brass dome
    sp.blob([[(12, 24), (36, 24), (38, 31), (10, 31)]], *BRASS, hd=1, ld=2)              # the collar
    sp.blob([E(24, 16, 6, 6)], *BRASS)
    sp.blob([E(24, 16, 4.6, 4.6)], '#2f87a8', '#8fd8f0', '#124a6a', hd=2, ld=1)          # the round window
    for x, y in ((14, 16), (34, 16), (24, 6)):                                          # small side windows / bolts
        sp.blob([E(x, y, 1.6, 1.6)], '#b0b8c8', '#ffffff', '#5a6272')
    sp.outline(OUT)
    for x in range(13, 36, 4):
        pt(sp, x, 27, BRASS[2])
    pt(sp, 22, 14, '#ffffff')
    pt(sp, 23, 13, '#ffffff')
    sp.onto(s, 0, 0)
    bubbles(s, ((35, 4), (37, 1), (8, 10)))
    return s


def frost_bow():
    s = scenes.water(9, 'under')
    deep(s, .35)
    scenes.halo(s, 22, 18, 15, '#3a6ab8')
    sp = new()
    m, e0, e1 = bow(sp, 31, 18, 15, span=62, deg=180, limb=ICE, thick=1.9)
    line(sp, e0, e1, '#e8fbff')
    for a in (150, 210):                                                                # ice spikes on the limbs
        x, y = 31 + 15 * math.cos(math.radians(a)), 18 - 15 * math.sin(math.radians(a))
        sp.blob([[(x - 1, y), (x - 4.6, y - 1.2 if a < 180 else y + 1.2), (x, y + (1 if a < 180 else -1))]], '#e8fbff', '#ffffff', '#9fd0ee')
    gem(sp, 16, 18, 2.4, ('#d8f0ff', '#ffffff', '#7fb8e8'))
    sp.outline(OUT)
    sp.onto(s, 0, 0)
    for x, y in ((40, 6), (43, 27), (8, 8), (6, 27), (36, 30)):
        s.put(x, y, '#e6fbff')
    sparkle(s, 40, 12, hx('#ffffff'), hx('#9fe6ff'))
    return s


def abyss_blade():
    s = deep(scenes.water(10, 'under'), .62)
    scenes.halo(s, 27, 14, 14, '#1f3f74')
    sp = new()
    ax = Axis(8, 31, 40)
    bm, gm = sword(sp, ax, L=40, hilt=11, bw=4.2, blade=DEEP, guard=TEAL, wrap=('#2a2e3a', '#4a5262', '#14161e'), pommel=PEARL, gw=6.4, curve=3)
    sp.outline(OUT)
    edge = edge_of(bm)
    recolour(sp, edge, lambda x, y: '#7fe8ff' if (x * 2 + y) % 4 else '#ffffff')         # the glowing edge
    fuller(sp, ax, 15, 33, '#3a6ab8')
    sp.onto(s, 0, 0)
    sparkle(s, 41, 5, hx('#ffffff'), hx('#7fe8ff'))
    sparkle(s, 10, 9, hx('#ffffff'), hx('#7fe8ff'))
    for x, y in ((36, 12), (44, 10), (30, 4), (20, 8)):
        s.put(x, y, '#7fe8ff')
    return s


def pearl_mail():
    s = scenes.water(11, 'under')
    scenes.halo(s, 24, 17, 16, '#9fe0f8')
    sp = new()
    m = cuirass(sp, 24, 18, .92, ('#d8e4f4', '#ffffff', '#8aa0c0'), both_c=SEA)
    sp.outline(OUT)
    scales(sp, m, 3, '#9fb4d0', '#ffffff')
    for y in range(9, 31, 3):                                                           # a gold ridge down the middle
        pt(sp, 24, y, GOLD[0])
        pt(sp, 23, y + 1, GOLD[2])
    sp.onto(s, 0, 0)
    sparkle(s, 7, 6, hx('#ffffff'), hx('#9fe6ff'))
    sparkle(s, 41, 27, hx('#ffffff'), hx('#ffe9a8'))
    bubbles(s, ((40, 6), (7, 22)))
    return s


def kraken_whip():
    s = scenes.water(12, 'under')
    deep(s, .3)
    scenes.halo(s, 26, 16, 15, '#6a5ab8')
    sp = new()
    ax = Axis(6, 32, 50)
    grip(sp, ax, 1.5, 10, 2.1, TEAL, GOLD)
    pts_a, pts_b = tentacle(ax.P(10), (37, 9), (16, 2), (37, 13.5), 4, 2.4)       # thick at the grip, curling at the tip
    sp.blob([pts_a + pts_b[::-1]], *INK, hd=1, ld=2)
    sp.outline(OUT)
    for i in range(4, 30, 4):                                                           # suckers along it
        x, y = pts_b[i]
        pt(sp, x - .5, y - .5, '#f0c8ff')
    sp.onto(s, 0, 0)
    sparkle(s, 8, 8, hx('#ffffff'), hx('#c07ae8'))
    sparkle(s, 42, 26, hx('#ffffff'), hx('#9fe6ff'))
    bubbles(s, ((40, 4), (14, 14)))
    return s


def coral_crown():
    s = scenes.water(13, 'under')
    scenes.halo(s, 24, 18, 15, '#9fe0f8')
    sp = new()
    for x, h in ((14, 9), (20, 12), (28, 12), (34, 9)):                                   # coral branches rising from it
        line(sp, (x, 24), (x + (1 if x > 24 else -1), 24 - h), CORAL[0])
        line(sp, (x + 1, 24), (x + (2 if x > 24 else 0), 24 - h), CORAL[0])
        sp.blob([E(x + (1 if x > 24 else -1), 24 - h, 1.6, 1.6)], *CORAL)
        sp.blob([E(x + (3 if x > 24 else -3), 24 - h * .6, 1.2, 1.2)], *CORAL)
    crown(sp, 24, 30, 12, 12, GOLD, points=5, jewel=PEARL)
    sp.blob([E(24, 13, 2.6, 2.6)], *PEARL)
    sp.outline(OUT)
    for x in range(14, 35, 5):
        sp.blob([E(x, 28.4, 1.2, 1)], *SEA)
    sp.onto(s, 0, 0)
    sparkle(s, 6, 9, hx('#ffffff'), hx('#ffe9a8'))
    sparkle(s, 42, 24, hx('#ffffff'), hx('#9fe6ff'))
    bubbles(s, ((40, 6), (8, 26)))
    return s


# ===================================================================== blessings
SEA_AURA = ([(8, '#c8eeff'), (12, '#7fd0f0'), (15, '#3f9fd8')], '#e9fbff', '#9fe6ff')
ICE_AURA = ([(8, '#8fcdee'), (12, '#62ade2'), (15, '#3a7fc0')], '#e9fbff', '#bfeeff')
GREEN_AURA = ([(8, '#e8fff0'), (12, '#8fe8c8'), (15, '#3fb8a8')], '#f0fff8', '#b8ffe0')
DEEP_AURA = ([(8, '#3a6ab8'), (12, '#25407a'), (15, '#152450')], '#bfeeff', '#7fe8ff')
RARE_AURA = ([(8, '#fff0c8'), (12, '#8fd8e8'), (15, '#3f9fd8')], '#fff6e0', '#ffffff')


def _bless(v, a, dark=0.0):
    s = scenes.water(v, 'under')
    if dark:
        deep(s, dark)
    aura(s, *a)
    return s


def bubble_blessing():
    s = _bless(14, SEA_AURA)
    sp = new()
    sp.blob([E(24, 18, 10, 10)], '#7fc8f0', '#e8fbff', '#3f8ccc', hd=2, ld=2)             # a big bubble
    sp.blob([E(24, 18, 7.6, 7.6)], '#9fdcf8', None, None)
    sp.outline(OUT)
    sp.blob([E(20, 14, 2.6, 1.8)], '#ffffff')
    pt(sp, 27, 24, '#ffffff')
    pt(sp, 28, 23, '#ffffff')
    sp.onto(s, 0, 0)
    sm = new()
    for x, y, r in ((35, 8, 2), (12, 26, 1.6), (37, 27, 1.2)):
        sm.blob([E(x, y, r, r)], '#9fdcf8', '#ffffff', '#3f8ccc')
    sm.outline(OUT)
    sm.onto(s, 0, 0)
    return s


def _wave(sp, cx, base, w, h, c, foam='#ffffff'):
    """A curling wave breaking to the left."""
    pts = [(cx + w, base), (cx + w * .6, base - h * .5), (cx + w * .1, base - h * .95), (cx - w * .4, base - h),
           (cx - w * .8, base - h * .8), (cx - w * .9, base - h * .55), (cx - w * .6, base - h * .45), (cx - w * .55, base - h * .62),
           (cx - w * .25, base - h * .7), (cx, base - h * .5), (cx - w * .1, base - h * .2), (cx - w * .5, base)]
    m = sp.blob([pts], *c, hd=1, ld=2)
    return m, pts


def wave_blessing():
    s = _bless(15, SEA_AURA)
    sp = new()
    m, pts = _wave(sp, 25, 28, 12, 20, SEA)
    sp.outline(OUT)
    recolour(sp, m, lambda x, y: '#ffffff' if (x - 1, y - 1) not in m and y < 20 else None)   # the foam crest
    sp.onto(s, 0, 0)
    for x in range(10, 39):
        if x % 3:
            s.put(x, 28, '#ffffff')
    return s


def brook_blessing():
    s = _bless(16, GREEN_AURA)
    sp = new()
    sp.blob([[(9, 14), (20, 12), (30, 16), (39, 14), (39, 22), (30, 24), (20, 20), (9, 22)]], *SEA, hd=1, ld=2)   # a stream winding across
    for x, y, r in ((14, 26, 3.4), (22, 27, 2.6), (31, 28, 3.6), (19, 9, 2.4), (33, 10, 2.8)):   # stones on its banks
        sp.blob([E(x, y, r, r * .7)], '#8a8090', '#b4aabc', '#57505e')
    sp.outline(OUT)
    for x0, y0 in ((12, 17), (24, 18), (33, 19)):
        for i in range(4):
            pt(sp, x0 + i, y0 + (i // 2), '#ffffff')
    sp.onto(s, 0, 0)
    return s


def riptide_blessing():
    s = _bless(17, SEA_AURA)
    sp = new()
    pts_o, pts_i = [], []                                                              # a current spiralling out, ending in an arrow
    for i in range(40):
        a = math.radians(i * 12)
        r = 2 + i * .26
        w = .8 + i * .03
        pts_o.append((24 + (r + w) * math.cos(a), 18 + (r + w) * math.sin(a)))
        pts_i.append((24 + (r - w) * math.cos(a), 18 + (r - w) * math.sin(a)))
    sp.blob([pts_o + pts_i[::-1]], *SEA)
    a = math.radians(39 * 12)
    r = 2 + 39 * .26
    tx, ty = 24 + r * math.cos(a), 18 + r * math.sin(a)
    da = a + math.pi / 2
    sp.blob([[(tx + 4 * math.cos(a), ty + 4 * math.sin(a)), (tx + 5 * math.cos(da), ty + 5 * math.sin(da)), (tx - 4 * math.cos(a), ty - 4 * math.sin(a))]], *SEA)
    sp.outline(OUT)
    sp.onto(s, 0, 0)
    return s


def shark_blessing():
    s = _bless(18, SEA_AURA)
    sp = new()
    sp.blob([[(14, 25), (22, 8), (25, 7), (24, 12), (28, 20), (34, 25)]], '#6a7a90', '#a8b8cc', '#3a4658', hd=2, ld=2)   # a shark fin cutting the water
    sp.outline(OUT)
    sp.onto(s, 0, 0)
    for x in range(9, 40):                                                              # the water line and its wake
        s.put(x, 25, '#ffffff' if (x % 4) else '#a8dcff')
        if 9 <= x <= 14 or 34 <= x <= 39:
            s.put(x, 24, '#ffffff')
    for x in range(12, 37):
        s.put(x, 26, '#3f8cff')
    return s


def eddy_blessing():
    s = _bless(19, SEA_AURA)
    sp = new()
    sp.blob([E(24, 18, 12, 9)], '#3f8cff', '#a8dcff', '#1b4f96', hd=1, ld=1)              # a whirlpool from above
    sp.outline(OUT)
    for i in range(60):                                                                 # its spiral
        a = math.radians(i * 14)
        r = .5 + i * .18
        pt(sp, 24 + r * math.cos(a), 18 + r * .75 * math.sin(a), '#ffffff' if i % 3 else '#a8dcff')
    sp.blob([E(24, 18, 1.4, 1.1)], '#0e1430')
    sp.onto(s, 0, 0)
    return s


def glacier_blessing():
    s = _bless(20, ICE_AURA)
    sp = new()
    sp.blob([[(13, 22), (17, 12), (21, 14), (25, 6), (30, 13), (33, 11), (36, 22)]], '#d8f0ff', '#ffffff', '#7fb8e8', hd=2, ld=2)   # an iceberg
    sp.blob([[(14, 23), (35, 23), (31, 30), (18, 30)]], '#5fa8dc', '#8fd0f0', '#2a6cb8')   # its body under water
    sp.outline(OUT)
    line(sp, (25, 8), (23, 21), '#a8d4f0')
    line(sp, (30, 14), (31, 21), '#a8d4f0')
    sp.onto(s, 0, 0)
    for x in range(10, 39):
        if x % 3:
            s.put(x, 22, '#ffffff')
    return s


def _cloud(sp, cx, cy, c=('#ffffff', '#ffffff', '#a8c8e8')):
    sp.blob([E(cx - 6.4, cy + 1, 3.8, 3.4), E(cx - .4, cy - 2, 4.8, 4.4), E(cx + 6, cy - .4, 4.2, 3.8), E(cx, cy + 2.4, 9.8, 2.4)], *c, ld=2)


def monsoon_blessing():
    s = _bless(21, SEA_AURA)
    sp = new()
    _cloud(sp, 24, 11, ('#8a9ab0', '#b8c4d4', '#5a6a80'))                                 # a dark rain cloud
    sp.outline(OUT)
    sp.onto(s, 0, 0)
    d = new()
    for x, y in ((16, 19), (21, 23), (26, 20), (31, 24), (19, 28), (29, 29)):           # heavy drops
        d.blob([[(x, y - 2.6), (x + 1.4, y), (x - 1.4, y)], E(x, y + .4, 1.5, 1.5)], *SEA)
    d.outline(OUT)
    d.onto(s, 0, 0)
    for x, y0 in ((13, 18), (24, 17), (35, 18), (34, 25)):
        s.rect(x, y0, x, y0 + 2, '#ffffff')
    return s


def hail_blessing():
    s = _bless(22, ICE_AURA)
    sp = new()
    _cloud(sp, 24, 11, ('#c8d8e8', '#ffffff', '#7a90a8'))
    sp.outline(OUT)
    sp.onto(s, 0, 0)
    d = new()
    for x, y, r in ((16, 20, 2), (23, 23, 2.4), (31, 20, 2), (19, 28, 1.8), (28, 28, 2.2)):   # hailstones
        d.blob([E(x, y, r, r)], '#e8fbff', '#ffffff', '#7fb8e8')
    d.outline(OUT)
    d.onto(s, 0, 0)
    for x, y0 in ((15, 15), (30, 15), (22, 18)):
        s.put(x, y0, '#ffffff')
        s.put(x, y0 + 1, '#c8e8ff')
    return s


def abyss_blessing():
    s = _bless(23, DEEP_AURA, dark=.62)
    sp = new()
    line(sp, (19, 30), (21, 20), '#4a5a7a')                                             # an angler's stalk rising from the dark
    line(sp, (21, 20), (26, 12), '#4a5a7a')
    line(sp, (20, 30), (22, 20), '#3a4a6a')
    sp.blob([E(27.6, 10.4, 3.6, 3.6)], '#7fe8ff', '#ffffff', '#2a9ad8')                  # its glowing lure
    sp.outline(OUT)
    sp.onto(s, 0, 0)
    scenes.halo(s, 28, 10, 7, '#3a7ab8')
    lure = new()
    lure.blob([E(27.6, 10.4, 3.6, 3.6)], '#7fe8ff', '#ffffff', '#2a9ad8')
    lure.blob([E(27, 9.8, 1.6, 1.6)], '#ffffff')
    lure.outline(OUT)
    lure.onto(s, 0, 0)
    for x, y in ((16, 24), (31, 22)):                                                   # eyes in the dark
        s.put(x, y, '#ffe08a')
        s.put(x + 2, y, '#ffe08a')
    return s


def kraken_blessing():
    s = _bless(24, RARE_AURA)
    sp = new()
    for x0, sd, h in ((14, -1, 17), (24, 1, 21), (34, 1, 17)):                          # tentacles rising and curling
        pts_a, pts_b = [], []
        for i in range(25):
            k = i / 24
            x = x0 + sd * 4 * math.sin(k * math.pi * 1.3)
            y = 31 - h * k
            w = 2.4 * (1 - k) + .6
            pts_a.append((x - w, y))
            pts_b.append((x + w, y))
        sp.blob([pts_a + pts_b[::-1]], *INK, hd=1, ld=2)
    sp.outline(OUT)
    for x0, sd, h in ((14, -1, 17), (24, 1, 21), (34, 1, 17)):
        for i in range(3, 18, 4):
            k = i / 24
            pt(sp, x0 + sd * 4 * math.sin(k * math.pi * 1.3) + 1.6, 31 - h * k, '#f0c8ff')
    sp.onto(s, 0, 0)
    sparkle(s, 24, 33, hx('#ffffff'), hx('#c07ae8'))
    return s


def pearl_blessing():
    s = _bless(25, RARE_AURA)
    sp = new()
    sp.blob([[(11, 22), (13, 13), (18, 8), (24, 7), (30, 8), (35, 13), (37, 22)]], *SHELL, hd=2, ld=2)   # the open clam: lid ...
    sp.blob([[(10, 22), (38, 22), (35, 28), (24, 31), (13, 28)]], *SHELL, hd=1, ld=2)     # ... and base
    sp.blob([E(24, 21, 9, 2.4)], '#c84a6e', '#ff7f9a', '#8a1c3a')                           # the soft inside
    sp.blob([E(24, 19, 4.4, 4.4)], *PEARL, hd=2, ld=2)                                     # a big pearl
    sp.outline(OUT)
    for k in range(-2, 3):
        line(sp, (24 + k * 1.4, 9), (24 + k * 4.6, 17), SHELL[2])
    pt(sp, 22, 17, '#ffffff')
    pt(sp, 23, 16, '#ffffff')
    sp.onto(s, 0, 0)
    sparkle(s, 31, 14, hx('#ffffff'), hx('#ffe9a8'))
    return s


def tsunami_blessing():
    s = _bless(26, RARE_AURA)
    sp = new()
    m, pts = _wave(sp, 25, 31, 14, 26, ('#2f6fd8', '#8fc8ff', '#123a86'))
    sp.outline(OUT)
    recolour(sp, m, lambda x, y: '#ffffff' if ((x - 1, y - 1) not in m or (x - 2, y - 1) not in m) and y < 22 else None)
    sp.onto(s, 0, 0)
    for x, y in ((11, 12), (9, 15), (13, 9), (8, 19)):                                  # spray off its crest
        s.put(x, y, '#ffffff')
    return s


def siren_blessing():
    s = _bless(27, RARE_AURA)
    sp = new()
    arms = []                                                                           # a lyre made of a shell: two curved arms ...
    for sd in (-1, 1):
        a, b = [], []
        for i in range(17):
            k = i / 16
            x = 24 + sd * (5 + 6 * math.sin(k * math.pi * .9))
            y = 28 - 20 * k
            a.append((x - 1.2, y))
            b.append((x + 1.2, y))
        arms.append(a + b[::-1])
    sp.blob(arms, *GOLD)
    sp.blob([[(15, 9), (33, 9), (33, 11), (15, 11)]], *GOLD)                              # ... a bar across ...
    sp.blob([[(16, 25), (32, 25), (30, 31), (18, 31)]], *SHELL, hd=1, ld=2)              # ... and a shell for its sound box
    sp.outline(OUT)
    for x in (21, 24, 27):                                                              # strings
        line(sp, (x, 11), (x, 25), '#fff6e0')
    for k in range(-2, 3):
        line(sp, (24 + k, 25), (24 + k * 2.4, 30), SHELL[2])
    sp.onto(s, 0, 0)
    for x, y in ((37, 10), (39, 14), (36, 17)):                                         # notes drifting off
        s.put(x, y, '#ffffff')
    sparkle(s, 11, 14, hx('#ffffff'), hx('#ffe9a8'))
    return s


CARDS = {f.__name__: f for f in (
    coral_dagger, seal_cloak, harpoon, shell_helm, tide_amulet, anchor_flail, turtle_shield, diver_helm, frost_bow,
    abyss_blade, pearl_mail, kraken_whip, coral_crown,
    bubble_blessing, wave_blessing, brook_blessing, riptide_blessing, shark_blessing, eddy_blessing,
    glacier_blessing, monsoon_blessing, hail_blessing,
    abyss_blessing, kraken_blessing, pearl_blessing, tsunami_blessing, siren_blessing)}
