"""The air items added on 2026-12-13, so every rarity of air has five equipment and five blessings.
Shapes come from itemkit.py; the older air items are in items.py."""
import math

import scenes
from itemkit import (BRONZE, GOLD, OUT, STEEL, WOOD, Axis, aura, axe_head, band_ring, boot, bow, chain, cuirass, edge_of,
                     fuller, gem, heater_shield, helm, line, new, orb, pt, recolour, round_shield, scales, shaft, spearhead,
                     star, sword, wing)
from px import col, hx, sparkle
from sprite import E

FEATHER = ('#f3ead8', '#ffffff', '#c9bca4')
SKY = ('#3f8cff', '#a8dcff', '#1b4f96')
STORM = ('#4a6fc0', '#8fb8f0', '#27365f')
NAVY = ('#27365f', '#4a62a0', '#182240')
SILVER = ('#c8d0e0', '#ffffff', '#7a84a0')
CLOUD = ('#ffffff', '#ffffff', '#9fbce8')
DARK_CLOUD = ('#5a6a9a', '#8a9ac8', '#2c386e')
BOLT = ('#ffe07a', '#ffffff', '#f6a82c')
BOLT_EDGE = '#5a3a9a'
BROWN = ('#8a623e', '#b98a5a', '#5a3d25')
GRIFFIN = ('#b98a3a', '#e8c070', '#6d5230')
BEAK = ('#ffd24a', '#fff2a8', '#c8861e')


def wind(s, pts):
    """Short white strokes of wind on the scene: (x, y, length)."""
    for x0, y0, n in pts:
        s.rect(x0, y0, x0 + n, y0, '#ffffff')


def puff(sp, cx, cy, w, c=CLOUD):
    """A small cloud, `w` wide (like the Cloud Charm's)."""
    k = w / 20
    return sp.blob([E(cx - 8.4 * k, cy + 3.4 * k, 5.6 * k, 4.8 * k), E(cx, cy, 7 * k, 6.4 * k), E(cx + 8.4 * k, cy + 3.4 * k, 5.6 * k, 4.8 * k),
                    E(cx, cy + 6 * k, 10 * k, 4 * k)], *c, ld=2)


def bolt_pts(x, y, k=1.0):
    """A lightning bolt from (x, y) at its top, `k` times 16 pixels tall."""
    return [(x + dx * k, y + dy * k) for dx, dy in ((2, 0), (-3, 8), (.4, 8), (-3.6, 16), (6, 5.6), (2.4, 5.6), (6.6, 0))]


def zig(sp, a, b, n, amp, c):
    """A jagged line (a spark of lightning) from a to b."""
    pts = [a]
    for i in range(1, n):
        k = i / n
        dx, dy = b[0] - a[0], b[1] - a[1]
        L = math.hypot(dx, dy) or 1
        off = amp * (1 if i % 2 else -1)
        pts.append((a[0] + dx * k - dy / L * off, a[1] + dy * k + dx / L * off))
    pts.append(b)
    for p, q in zip(pts, pts[1:]):
        line(sp, p, q, c)


def spiral(sp, cx, cy, r, turns, c, ky=.88, phase=0.0, thick=True):
    prev = None
    n = int(30 * turns)
    for i in range(n + 1):
        t = i / n
        a = phase + t * turns * 2 * math.pi
        rr = 1 + (r - 1) * t
        p = (cx + rr * math.cos(a), cy + rr * ky * math.sin(a))
        if prev:
            line(sp, prev, p, c)
            if thick and t > .3:
                line(sp, (prev[0] + 1, prev[1]), (p[0] + 1, p[1]), c)
        prev = p


def feather_pts(ax, L, w):
    """A feather's vane along an axis: t from 0 (the quill's base) to L (the tip)."""
    top = [(L * k, -w * math.sin(math.pi * min(1, k * 1.15)) ** .7) for k in (.12, .3, .5, .7, .85)]
    bot = [(L * k, w * math.sin(math.pi * min(1, k * 1.15)) ** .7) for k in (.85, .7, .5, .3, .12)]
    return ax.poly(top + [(L, 0)] + bot)


def feather(sp, ax, L, w, c=FEATHER, quill='#8f7a5a', barb=None):
    m = sp.blob([feather_pts(ax, L, w)], *c)
    for t in range(int(L * .3), int(L * .9), 3):                                         # notches in the vane
        for s in (-1, 1):
            x, y = ax.P(t, s * w * .75)
            if (round(x), round(y)) in m:
                pt(sp, x, y, barb or c[2])
    return m


def feather_lines(sp, ax, L, quill='#8f7a5a'):
    line(sp, ax.P(-2), ax.P(L * .9), quill)


# ===================================================================== equipment
def quill_dagger():
    s = scenes.air(2, clouds=False, rock='right')
    scenes.cloud(s, 10, 6, 10)
    sp = new()
    ax = Axis(9, 31, 42)
    bm, gm = sword(sp, ax, L=38, hilt=11, bw=4.4, blade=FEATHER, guard=GOLD, wrap=NAVY, pommel=GOLD, tip=.55)
    sp.outline(OUT)
    fuller(sp, ax, 13, 35, '#8f7a5a')                                                    # the quill down its middle
    for t in range(16, 34, 3):                                                           # barbs of the vane
        for w in (-1, 1):
            x, y = ax.P(t + 1, w * 2.6)
            if (round(x), round(y)) in bm:
                pt(sp, x, y, FEATHER[2])
    x, y = ax.P(11)
    sp.blob([E(x, y, 1.5, 1.5)], *SKY)
    sp.onto(s, 0, 0)
    wind(s, ((4, 20, 6), (6, 24, 5), (36, 28, 6)))
    return s


def wing_boots():
    s = scenes.air(3, clouds=True)
    sp = new()
    for bx, y0 in ((10, 32), (25, 31)):
        wing(sp, (bx + 1, y0 - 12), 8, 5, FEATHER, flip=True, feathers=3)               # small wings at the heel
    boot(sp, 10, 32, 17, NAVY, cuff=FEATHER)
    boot(sp, 25, 31, 18, NAVY, cuff=FEATHER)
    sp.outline(OUT)
    for bx, y0 in ((10, 32), (25, 31)):
        for k in range(3):
            pt(sp, bx + 2, y0 - 13 + k * 3, GOLD[0])
            pt(sp, bx + 3, y0 - 12 + k * 3, GOLD[0])
    sp.onto(s, 0, 0)
    wind(s, ((38, 20, 6), (40, 24, 5)))
    return s


def storm_spear():
    s = scenes.air(4, clouds=False, rock='left')
    scenes.cloud(s, 36, 26, 12)
    scenes.halo(s, 32, 9, 11, '#6f8fd8')
    sp = new()
    ax = Axis(8, 34, 52)
    shaft(sp, ax, 0, 27, 1.4, WOOD)
    sp.blob([ax.poly([(25, -3), (27.4, -3), (27.4, 3), (25, 3)])], *SILVER)              # the socket
    head = sp.blob([ax.poly([(27.4, -1.8), (33, -4.4), (31.4, -.6), (37, -2.6), (42, 0), (35, 1.2), (36.4, 3.6), (30, 1.8), (27.4, 1.8)])],
                   *BOLT, hd=1, ld=1)                                                    # a head shaped like a bolt
    sp.outline(BOLT_EDGE)
    for t in range(3, 24, 4):
        x, y = ax.P(t)
        pt(sp, x, y, WOOD[2])
    sp.onto(s, 0, 0)
    tx, ty = ax.P(42)
    for x, y in ((tx + 3, ty - 2), (tx + 2, ty + 3), (tx - 3, ty - 4), (tx + 5, ty + 1)):
        s.put(round(x), round(y), hx('#ffe07a'))
    return s


def sky_amulet():
    s = scenes.air(5, clouds=False)
    scenes.halo(s, 24, 21, 12, '#3f6fc0')
    sp = new()
    chain(sp, 11, 1, 22, 13, 3, GOLD)
    chain(sp, 37, 1, 26, 13, 3, GOLD)
    sp.blob([E(24, 14, 2.4, 2.4)], *GOLD)
    sp.blob([E(24, 22, 7.4, 7.4)], *GOLD, hd=1, ld=2)                                    # a gold frame ...
    sp.blob([E(24, 22, 5.6, 5.6)], *SKY, hd=2, ld=2)                                     # ... round a piece of sky
    puff(sp, 24, 22, 9)
    sp.outline(OUT)
    pt(sp, 24, 14, '#4a6fc0')
    pt(sp, 21, 18, '#ffffff')
    sp.onto(s, 0, 0)
    sparkle(s, 34, 26, hx('#ffffff'), hx('#a8dcff'))
    wind(s, ((5, 24, 5), (39, 14, 5)))
    return s


def cloud_helm():
    s = scenes.air(6, clouds=False)
    scenes.halo(s, 24, 16, 14, '#6f8fd8')
    sp = new()
    puff(sp, 24, 6.4, 16)                                                                # a cloud for a crest
    helm(sp, 24, 20, 10, ('#6f8fd8', '#a8c8f8', '#3a58a0'), trim=SILVER)
    sp.outline(OUT)
    pt(sp, 19, 14, '#ffffff')
    pt(sp, 18, 15, '#ffffff')
    sp.onto(s, 0, 0)
    wind(s, ((4, 12, 6), (38, 10, 6), (40, 14, 4)))
    return s


def thunder_axe():
    s = scenes.air(7, mode='storm', rock='right')
    scenes.halo(s, 28, 13, 12, '#3a4a90')
    sp = new()
    ax = Axis(11, 34, 56)
    shaft(sp, ax, 0, 29, 1.5, WOOD)
    hm = axe_head(sp, ax, 23, reach=13, c=STEEL, side=1)
    sp.blob([E(*ax.P(-.4), 2.4, 2.4)], *SILVER)
    sp.outline(OUT)
    x, y = ax.P(23.5, 9)
    b = new()
    b.blob([bolt_pts(x - 1.6, y - 4.4, .55)], *BOLT)                                    # the lightning mark on the blade
    for yy in range(36):
        for xx in range(48):
            if b.img.p[yy][xx][3] and (xx, yy) in hm:
                sp.img.p[yy][xx] = b.img.p[yy][xx]
    for t in range(3, 24, 4):
        px_, py_ = ax.P(t)
        pt(sp, px_, py_, WOOD[2])
    sp.onto(s, 0, 0)
    for x, y in ((8, 6), (6, 9), (40, 4), (43, 7)):
        s.put(x, y, hx('#ffe07a'))
    return s


def gale_shield():
    s = scenes.air(8, clouds=False, rock='left')
    scenes.halo(s, 24, 18, 15, '#6f8fd8')
    sp = new()
    rm, fm = round_shield(sp, 24, 18, 13.4, ('#3f7fd8', '#79b2ee', '#27365f'), SILVER)
    sp.outline(OUT)
    w = new()
    spiral(w, 24, 18, 9, 1.6, '#ffffff', ky=1, phase=.4)                                  # the wind's swirl on its face
    for yy in range(36):
        for xx in range(48):
            if w.img.p[yy][xx][3] and (xx, yy) in fm:
                sp.img.p[yy][xx] = w.img.p[yy][xx]
    for a in range(0, 360, 45):                                                          # rivets on the rim
        pt(sp, 24 - .5 + 12.2 * math.cos(math.radians(a)), 18 - .5 + 12.2 * math.sin(math.radians(a)), '#7a84a0')
    sp.onto(s, 0, 0)
    wind(s, ((39, 8, 6), (40, 12, 5), (3, 28, 5)))
    return s


def hawk_helm():
    s = scenes.air(9, clouds=False)
    scenes.halo(s, 24, 16, 14, '#6f8fd8')
    sp = new()
    wing(sp, (16, 17), 10, 6, FEATHER, flip=True, feathers=3)                            # wings swept up from its sides
    wing(sp, (32, 17), 10, 6, FEATHER, feathers=3)
    helm(sp, 24, 19, 10, BROWN, trim=GOLD)
    sp.blob([[(21.6, 20), (26.4, 20), (26.6, 24), (24.6, 29), (23.4, 27.6), (22, 24)]], *BEAK)   # a hooked beak for a nose guard
    sp.outline(OUT)
    for x in (19, 29):
        pt(sp, x, 21, '#ffd24a')
    pt(sp, 19, 13, BROWN[1])
    pt(sp, 18, 14, BROWN[1])
    sp.onto(s, 0, 0)
    wind(s, ((4, 26, 5), (39, 26, 5)))
    return s


def zephyr_staff():
    s = scenes.air(10, clouds=False)
    scenes.halo(s, 32, 9, 11, '#6f8fd8')
    sp = new()
    ax = Axis(9, 34, 60)
    shaft(sp, ax, 0, 26, 1.4, WOOD)
    for t in (6, 14):
        x, y = ax.P(t)
        sp.blob([E(x, y, 2.2, 2.2)], *SILVER)
    tx, ty = ax.P(30)
    for k in (-1, 1):
        line(sp, ax.P(25, k * 1.4), ax.P(31, k * 5.4), SILVER[2])
    orb(sp, tx, ty, 4.6, ('#a8dcff', '#e0f4ff', '#3f8cff'))
    sp.outline(OUT)
    for k in (-1, 1):
        line(sp, ax.P(25, k * 1.2), ax.P(30.6, k * 5), SILVER[0])
    sp.onto(s, 0, 0)
    w = new()
    spiral(w, tx, ty, 9.6, 1.25, '#ffffff', ky=.8, phase=2.2)                             # wind swirling round the orb
    w.outline('#2f66b8')
    w.onto(s, 0, 0)
    o = new()
    orb(o, tx, ty, 4.6, ('#a8dcff', '#e0f4ff', '#3f8cff'))
    o.outline(OUT)
    o.onto(s, 0, 0)
    return s


def tempest_blade():
    s = scenes.air(11, mode='storm', rock='left')
    scenes.halo(s, 28, 13, 13, '#3a4a90')
    sp = new()
    ax = Axis(9, 31, 42)
    bm, gm = sword(sp, ax, L=39, hilt=11, bw=4.0, blade=STORM, guard=SILVER, wrap=NAVY, pommel=SKY, gw=6.4)
    sp.outline(OUT)
    fuller(sp, ax, 14, 33, '#a8dcff')
    zig(sp, ax.P(15, -1.4), ax.P(34, .4), 5, 1.4, '#ffe07a')                            # lightning running down the blade
    sp.onto(s, 0, 0)
    sp2 = new()
    for t in (18, 27, 36):
        x, y = ax.P(t, -5)
        zig(sp2, (x, y), (x + 3, y - 4), 2, 1, '#ffe07a')
        x, y = ax.P(t - 4, 5)
        zig(sp2, (x, y), (x + 3, y + 3), 2, 1, '#fff6c8')
    sp2.onto(s, 0, 0)
    sparkle(s, 42, 4, hx('#ffffff'), hx('#ffe07a'))
    sparkle(s, 10, 12, hx('#ffffff'), hx('#a8dcff'))
    return s


def griffin_mail():
    s = scenes.air(12, clouds=False, rock='right')
    scenes.halo(s, 24, 17, 16, '#6f8fd8')
    sp = new()
    m = cuirass(sp, 24, 18, .92, GRIFFIN, both_c=FEATHER)
    sp.outline(OUT)
    scales(sp, m, 3, '#6d5230', '#ffe0a0')
    for y in range(9, 31, 3):
        pt(sp, 24, y, GOLD[0])
        pt(sp, 23, y + 1, GOLD[2])
    sp.onto(s, 0, 0)
    sparkle(s, 7, 6, hx('#ffffff'), hx('#ffd24a'))
    sparkle(s, 41, 27, hx('#ffffff'), hx('#a8dcff'))
    wind(s, ((3, 20, 5), (40, 8, 5)))
    return s


def storm_bow():
    s = scenes.air(13, mode='storm')
    scenes.halo(s, 24, 18, 15, '#3a4a90')
    sp = new()
    m, e0, e1 = bow(sp, 34, 18, 16, span=60, deg=180, limb=SILVER, thick=1.8)
    ax = Axis(6, 18, 0)                                                                  # an arrow, nocked
    line(sp, ax.P(10), ax.P(36), '#e0f4ff')
    sp.blob([[ax.P(5, 0), ax.P(10, -2.6), ax.P(10, 2.6)]], *SILVER)
    for k in (-1, 1):
        sp.blob([[ax.P(34, 0), ax.P(38, k * 2.4), ax.P(39, k * 2.4), ax.P(36.6, 0)]], *SKY)
    gem(sp, 18, 18, 2.6, SKY)
    sp.outline(OUT)
    zig(sp, e0, e1, 8, 1.2, '#ffe07a')                                                  # a string of lightning
    sp.onto(s, 0, 0)
    sparkle(s, 41, 5, hx('#ffffff'), hx('#ffe07a'))
    sparkle(s, 6, 30, hx('#ffffff'), hx('#a8dcff'))
    return s


def wing_mantle():
    s = scenes.air(14, clouds=False)
    scenes.halo(s, 24, 18, 16, '#6f8fd8')
    sp = new()
    wing(sp, (21, 15), 17, 7, FEATHER, flip=True, feathers=5)                            # wings flaring from the shoulders
    wing(sp, (27, 15), 17, 7, FEATHER, feathers=5)
    cape = sp.blob([[(19, 8), (29, 8), (33, 20), (36, 32), (12, 32), (15, 20)]], *FEATHER, hd=1, ld=2)
    sp.outline(OUT)
    tones = (('#fffaf0', '#cdbfa6'), ('#e8f2ff', '#a8c0e0'), ('#cfe4ff', '#8aa8d8'), ('#a8d0ff', '#6f8fd8'),
             ('#8ab8f0', '#4a6fc0'), ('#6f9ae0', '#3a58a0'))
    for x, y in cape - edge_of(cape):                                                    # rows of feathers, bluer toward the hem
        r = (y - 9) // 4
        fill, edge = tones[max(0, min(r, len(tones) - 1))]
        u, v = (x + (2 if r % 2 else 0)) % 4, (y - 9) % 4
        sp.img.p[y][x] = hx(edge if (v == 3 and u in (1, 2)) or (v == 2 and u in (0, 3)) else fill)
    sp.blob([E(24, 9, 2.4, 2.4)], *GOLD)                                                 # the clasp
    sp.outline(OUT)
    pt(sp, 23, 8, '#ffffff')
    sp.onto(s, 0, 0)
    sparkle(s, 6, 26, hx('#ffffff'), hx('#ffd24a'))
    sparkle(s, 42, 26, hx('#ffffff'), hx('#a8dcff'))
    return s


# ===================================================================== blessings
AIR_AURA = ([(8, '#a9d8ff'), (12, '#6fb0f0'), (15, '#4a8fdc')], '#ffffff', '#e0f4ff')
LILAC_AURA = ([(8, '#e8e0ff'), (12, '#9a8fe8'), (15, '#5a5ac0')], '#ffffff', '#d8d0ff')
STORM_AURA = ([(8, '#8fa8e8'), (12, '#4a62a0'), (15, '#27365f')], '#e0f4ff', '#ffe07a')
RARE_AURA = ([(8, '#fff6d8'), (12, '#a9d8ff'), (15, '#4a8fdc')], '#fff6c8', '#ffffff')
RARE_STORM = ([(8, '#a8b8f0'), (12, '#4a62a0'), (15, '#27365f')], '#fff6c8', '#ffe07a')


def _bless(v, a, mode='day'):
    s = scenes.air(v, mode=mode, clouds=False)
    aura(s, *a)
    return s


def _wavy(sp, x0, x1, y, amp, c, phase=0.0, curl=True):
    prev = None
    for x in range(x0, x1 + 1):
        p = (x, y + amp * math.sin((x - x0) * .45 + phase))
        if prev:
            line(sp, prev, p, c)
        prev = p
    if curl:                                                                             # a little curl at its end
        cx, cy = prev[0], prev[1] - 2
        for a in range(-90, 200, 30):
            pt(sp, cx + 2 * math.cos(math.radians(a)), cy - 2 * math.sin(math.radians(a)), c)


def breeze_blessing():
    s = _bless(15, AIR_AURA)
    sp = new()
    for y, x0, x1, ph in ((11, 12, 32, 0), (17, 9, 36, 1.5), (23, 13, 33, 3)):           # soft wind lines
        _wavy(sp, x0, x1, y, 1.4, '#ffffff', ph)
        _wavy(sp, x0, x1, y + 1, 1.4, '#cfe8ff', ph, curl=False)
    sp.outline('#2f66b8')
    sp.onto(s, 0, 0)
    for x, y in ((36, 27), (38, 26), (11, 8)):                                           # leaves carried on it
        s.put(x, y, hx('#5aa84a'))
        s.put(x + 1, y, hx('#3d7f52'))
    return s


def feather_blessing():
    s = _bless(16, AIR_AURA)
    sp = new()
    ax = Axis(13, 30, 50)
    m = feather(sp, ax, 27, 6.2, FEATHER)
    tip = sp.mask([E(*ax.P(24), 5, 5)]) & m
    recolour(sp, tip, lambda x, y: '#6fb0f0')                                            # its tip dipped in sky blue
    sp.outline(OUT)
    feather_lines(sp, ax, 27)
    sp.onto(s, 0, 0)
    return s


def swift_blessing():
    s = _bless(17, LILAC_AURA)
    sp = new()
    sp.blob([[(22, 15), (13, 15), (5, 22), (14, 19), (22, 19)], [(26, 15), (35, 15), (43, 22), (34, 19), (26, 19)]], *NAVY)   # swept wings
    sp.blob([[(22.6, 21), (19.6, 31), (24, 25.4), (28.4, 31), (25.4, 21)]], *NAVY)       # forked tail
    sp.blob([E(24, 17, 2.8, 5.4)], *NAVY, hd=1, ld=1)                                    # body
    sp.blob([E(24, 11.4, 2.6, 2.6)], *NAVY)                                              # head
    sp.blob([E(24, 18.6, 1.6, 3)], *FEATHER)                                             # white belly
    sp.outline(OUT)
    pt(sp, 24, 13, '#e0483c')
    pt(sp, 23, 13, '#e0483c')
    pt(sp, 24, 8, '#3a2a20')
    sp.onto(s, 0, 0)
    for x, y0 in ((17, 26), (31, 26)):                                                   # speed lines
        s.rect(x, y0, x, y0 + 4, '#ffffff')
    return s


def gust_blessing():
    s = _bless(18, AIR_AURA)
    sp = new()
    puff(sp, 18, 14, 22)                                                                 # a cloud with a face, blowing
    sp.outline(OUT)
    for x, y in ((14, 15), (19, 14)):
        pt(sp, x, y, '#27365f')
    for x, y in ((12, 18), (21, 17)):
        pt(sp, x, y, '#ffb0c0')
    sp.blob([E(25.6, 18.6, 1.8, 1.8)], '#27365f')
    sp.onto(s, 0, 0)
    w = new()
    for y, x1, ph in ((16, 39, 0), (19, 41, 1), (22, 38, 2)):
        _wavy(w, 28, x1, y, .8, '#ffffff', ph, curl=False)
    w.outline('#2f66b8')
    w.onto(s, 0, 0)
    return s


def thunder_blessing():
    s = _bless(19, STORM_AURA)
    c = new()
    puff(c, 24, 7, 19, DARK_CLOUD)                                                       # a dark cloud ...
    c.outline(OUT)
    c.onto(s, 0, 0)
    sp = new()
    sp.blob([bolt_pts(23, 12, 1.15)], *BOLT, hd=1, ld=1)                                 # ... and the bolt it throws
    sp.outline(BOLT_EDGE)
    sp.onto(s, 0, 0)
    return s


def cloud_blessing():
    s = _bless(20, AIR_AURA)
    sp = new()
    puff(sp, 24, 15, 30)
    sp.outline('#4a7fc8')
    sp.onto(s, 0, 0)
    for x, y in ((18, 12), (17, 13), (25, 10)):
        s.put(x, y, hx('#ffffff'))
    return s


def cyclone_blessing():
    s = _bless(21, LILAC_AURA)
    sp = new()
    rows = [(5, 12), (9, 10.4), (13, 8.4), (17, 6.6), (21, 5), (25, 3.6), (28.6, 2.4)]
    for i, (y, w) in enumerate(rows):                                                    # a funnel, swaying
        x = 24 + 2.4 * math.sin(i * .9)
        sp.blob([E(x, y, w, 2.6)], '#d8e4f4', '#ffffff', '#8a9ac8')
    sp.outline(OUT)
    for i, (y, w) in enumerate(rows[:-1]):
        x = 24 + 2.4 * math.sin(i * .9)
        line(sp, (x - w * .6, y + 1), (x + w * .5, y + 1.6), '#8a9ac8')
    sp.onto(s, 0, 0)
    for x, y, c in ((10, 12, '#5aa84a'), (37, 18, '#8a623e'), (35, 9, '#5aa84a'), (13, 22, '#8a623e')):   # caught leaves and twigs
        s.put(x, y, hx(c))
    return s


def zephyr_blessing():
    s = _bless(22, AIR_AURA)
    sp = new()
    sp.blob([[(15, 14), (22, 17), (24, 23), (21, 29), (15, 31), (18, 27), (18, 22)]], '#cfe8ff', '#ffffff', '#8ab8f0')   # its wisp of a body
    sp.blob([E(19, 11.4, 5.6, 5.4)], '#e0f4ff', '#ffffff', '#8ab8f0', hd=2)              # head
    sp.outline('#2f66b8')
    pt(sp, 18, 10, '#27365f')
    pt(sp, 21, 10, '#27365f')
    pt(sp, 16, 13, '#ffb0c0')
    sp.blob([E(24, 13, 1.4, 1.6)], '#27365f')                                            # lips pursed, blowing
    spiral(sp, 16, 6.6, 2.6, 1, '#ffffff', ky=1, thick=False)                           # a curl of hair
    sp.onto(s, 0, 0)
    w = new()
    for y, x1, ph in ((10, 38, 0), (13, 40, 1.4), (16, 37, 2.6)):
        _wavy(w, 27, x1, y, .8, '#ffffff', ph)
    w.outline('#2f66b8')
    w.onto(s, 0, 0)
    return s


def soar_blessing():
    s = _bless(23, AIR_AURA)
    sp = new()
    wing(sp, (22, 16), 16, 5, BROWN, flip=True, feathers=4)                              # an eagle, wings wide
    wing(sp, (26, 16), 16, 5, BROWN, feathers=4)
    sp.blob([[(21, 24), (27, 24), (29, 30), (24, 28.6), (19, 30)]], *FEATHER)           # white tail
    sp.blob([E(24, 18, 3.4, 6.4)], *BROWN, hd=1, ld=1)
    sp.blob([E(24, 10.6, 2.8, 2.8)], *FEATHER)                                           # white head
    sp.blob([[(23, 12), (25.4, 12), (24, 14.6)]], *BEAK)
    sp.outline(OUT)
    pt(sp, 23, 10, '#1a1020')
    pt(sp, 25, 10, '#1a1020')
    sp.onto(s, 0, 0)
    return s


def tempest_blessing():
    s = _bless(24, RARE_STORM, mode='storm')
    for x0 in (13, 17, 31, 35):                                                          # rain, slanting
        for k in range(0, 12, 4):
            s.put(x0 - k // 4, 18 + k, hx('#8fc0ff'))
            s.put(x0 - k // 4, 19 + k, hx('#8fc0ff'))
    c = new()
    puff(c, 24, 7, 21, DARK_CLOUD)
    c.outline(OUT)
    c.onto(s, 0, 0)
    sp = new()
    sp.blob([bolt_pts(24, 12, 1.15)], *BOLT, hd=1, ld=1)
    sp.outline(BOLT_EDGE)
    sp.onto(s, 0, 0)
    sparkle(s, 39, 21, hx('#ffffff'), hx('#ffe07a'))
    sparkle(s, 9, 21, hx('#ffffff'), hx('#ffe07a'))
    return s


def bolt_blessing():
    s = _bless(25, RARE_AURA)
    sp = new()
    sp.blob([bolt_pts(24, 3, 1.85)], *BOLT, hd=2, ld=1)                                  # one great bolt
    sp.outline(BOLT_EDGE)
    line(sp, (26, 6), (22, 13), '#ffffff')
    sp.onto(s, 0, 0)
    for x, y in ((14, 10), (35, 22), (13, 25), (36, 8)):
        sparkle(s, x, y, hx('#ffffff'), hx('#ffe07a'))
    return s


def aurora_blessing():
    s = _bless(26, ([(8, '#c8ffe8'), (12, '#6fd0c0'), (15, '#3a6fa0')], '#fff6c8', '#ffffff'), mode='dusk')
    sp = new()
    for y, c, ph in ((11, ('#7affc0', '#d8fff0', '#2aa87a'), 0), (17, ('#6fd8ff', '#d8f6ff', '#2a7ab8'), 1.3),
                     (23, ('#c890ff', '#f0e0ff', '#7a4ab8'), 2.6)):
        pts_top = [(x, y + 2.6 * math.sin(x * .3 + ph)) for x in range(10, 39, 2)]
        pts_bot = [(x, y + 3 + 2.6 * math.sin(x * .3 + ph + .4)) for x in range(38, 9, -2)]
        sp.blob([pts_top + pts_bot], *c, hd=1, ld=1)                                     # ribbons of light
    sp.outline('#2a1d5a')
    sp.onto(s, 0, 0)
    for x, y in ((14, 6), (33, 5), (24, 30), (12, 28)):
        sparkle(s, x, y, hx('#ffffff'), hx('#c8ffe8'))
    return s


def halo_blessing():
    s = _bless(27, RARE_AURA)
    sp = new()
    wing(sp, (17, 20), 11, 6, FEATHER, flip=True, feathers=3)                            # small wings
    wing(sp, (31, 20), 11, 6, FEATHER, feathers=3)
    band_ring(sp, 24, 17, 9, GOLD, ry=4.4, wid=2.4)                                      # the halo
    sp.outline(OUT)
    sp.onto(s, 0, 0)
    for x, y in ((24, 8), (14, 12), (34, 12)):
        sparkle(s, x, y, hx('#ffffff'), hx('#ffe9a8'))
    return s


def vortex_blessing():
    s = _bless(28, ([(8, '#c8b8ff'), (12, '#7a6ae0'), (15, '#3a3a9a')], '#fff6c8', '#ffffff'))
    sp = new()
    for ph, c in ((0, '#ffffff'), (2 * math.pi / 3, '#cfe8ff'), (4 * math.pi / 3, '#b8a8ff')):   # three arms, spinning in
        spiral(sp, 24, 18, 12, 1.1, c, ky=.85, phase=ph)
    sp.blob([E(24, 18, 2.2, 2)], '#2a1d5a')                                              # its eye
    sp.outline('#3a2a8a')
    sp.onto(s, 0, 0)
    for x, y in ((8, 18), (40, 18)):
        sparkle(s, x, y, hx('#ffffff'), hx('#c8b8ff'))
    return s


CARDS = {f.__name__: f for f in (
    quill_dagger, wing_boots, storm_spear, sky_amulet, cloud_helm, thunder_axe, gale_shield, hawk_helm, zephyr_staff,
    tempest_blade, griffin_mail, storm_bow, wing_mantle,
    breeze_blessing, feather_blessing, swift_blessing, gust_blessing, thunder_blessing, cloud_blessing,
    cyclone_blessing, zephyr_blessing, soar_blessing,
    tempest_blessing, bolt_blessing, aurora_blessing, halo_blessing, vortex_blessing)}
