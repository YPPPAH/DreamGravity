"""The fire items added on 2026-12-13, so every rarity of fire has five equipment and five blessings.
Shapes come from itemkit.py; the older fire items are in items.py."""
import math

import scenes
from itemkit import (BONE, BRONZE, GOLD, IRON, LEATHER, OUT, STEEL, WOOD, Axis, aura, axe_head, band_ring, boot, bow, chain,
                     crown, cuirass, edge_of, flame, fuller, gem, hammer_head, heart, heater_shield, helm, line, new, orb, pt,
                     recolour, scales, shaft, star, sun, sword, wing)
from px import FIRE, col, hx, sparkle
from sprite import E

BASALT = ('#2e2a37', '#474254', '#1f1b27')
OBSIDIAN = ('#2a2236', '#6a5a90', '#120c1a')
EMBER = (FIRE['n'], FIRE['y'], FIRE['r'])
RUBY = ('#e0304a', '#ff8aa0', '#8a1c2a')
SUNSTONE = ('#ff9a3a', '#ffe08a', '#c04a1a')
RED_LEATHER = ('#8a2a2a', '#b84a3a', '#561a22')


def sparks(s, pts):
    for x, y, k in pts:
        s.put(x, y, FIRE[k])


def lava_seams(sp, m, seams, hot=FIRE['n'], glow=FIRE['y']):
    """Glowing cracks drawn along point lists, only where the object is."""
    g = new()
    for seg in seams:
        for a, b in zip(seg, seg[1:]):
            line(g, a, b, '#ffffff')
    for y in range(36):
        for x in range(48):
            if g.img.p[y][x][3] and (x, y) in m:
                sp.img.p[y][x] = col(glow if (x * 3 + y) % 5 == 0 else hot)


# ===================================================================== equipment
def ember_ring():
    s = scenes.fire(2, volcano=None)
    scenes.halo(s, 24, 17, 13, '#7a2a3c')
    sp = new()
    band_ring(sp, 24, 22, 11, GOLD, ry=6.6, wid=2.4)
    sp.blob([[(19, 15), (29, 15), (27.6, 18.6), (20.4, 18.6)]], *GOLD)                 # the setting
    sp.blob([E(24, 11.6, 5, 4.6)], *EMBER, hd=2, ld=2)                                  # a glowing ember for a stone
    sp.blob([E(23.2, 10.8, 2.4, 2.2)], FIRE['y'], FIRE['W'], FIRE['n'])
    sp.outline(OUT)
    for x in (19, 29):
        pt(sp, x, 15, GOLD[2])
    pt(sp, 22, 9, '#ffffff')
    sp.onto(s, 0, 0)
    sparks(s, ((17, 6, 'y'), (31, 5, 'n'), (24, 3, 'y'), (34, 10, 'r'), (13, 11, 'r')))
    return s


def cinder_boots():
    s = scenes.fire(3, volcano='right')
    sp = new()
    boot(sp, 10, 32, 17, BASALT, cuff=RED_LEATHER)
    boot(sp, 25, 31, 18, BASALT, cuff=RED_LEATHER)
    sp.outline(OUT)
    for bx, y0 in ((10, 32), (25, 31)):                                                # glowing soles and laces
        for x in range(bx, bx + 10):
            pt(sp, x, y0 - 1, FIRE['n'] if (x + bx) % 3 else FIRE['y'])
        for k in range(3):
            pt(sp, bx + 2, y0 - 13 + k * 3, FIRE['n'])
            pt(sp, bx + 3, y0 - 12 + k * 3, FIRE['n'])
    sp.onto(s, 0, 0)
    sparks(s, ((8, 33, 'y'), (21, 33, 'n'), (37, 32, 'y'), (43, 33, 'n')))
    return s


def firebrand():
    s = scenes.fire(4, volcano=None)
    scenes.halo(s, 28, 13, 13, '#7a2a3c')
    sp = new()
    ax = Axis(9, 31, 42)
    bm, gm = sword(sp, ax, L=38, hilt=11, bw=3.6, blade=(FIRE['r'], FIRE['n'], FIRE['R']), guard=IRON, wrap=LEATHER, pommel=IRON)
    for t in range(15, 36, 5):                                                          # tongues of flame along the edge
        x, y = ax.P(t, -4.4)
        sp.blob([[(x - 1.4, y + 1), (x + .6, y - 3.2), (x + 1.6, y + .6)]], FIRE['n'], FIRE['y'], FIRE['r'])
    sp.outline(OUT)
    fuller(sp, ax, 14, 32, FIRE['y'])
    fuller(sp, ax, 16, 28, FIRE['W'], .8)
    sp.onto(s, 0, 0)
    sparks(s, ((40, 5, 'y'), (43, 10, 'n'), (35, 2, 'W'), (28, 6, 'r'), (45, 3, 'n')))
    return s


def sun_amulet():
    s = scenes.fire(5, volcano=None, sun=None)
    scenes.halo(s, 24, 20, 12, '#8a3440')
    sp = new()
    chain(sp, 11, 1, 22, 15, 3, GOLD)
    chain(sp, 37, 1, 26, 15, 3, GOLD)
    sun(sp, 24, 21, 6.4, rays=10, ray=3.6, c=GOLD)
    sp.blob([E(24, 21, 3.4, 3.4)], *RUBY, hd=1, ld=1)                                   # a ruby at its heart
    sp.outline(OUT)
    pt(sp, 23, 20, '#ffffff')
    sp.onto(s, 0, 0)
    sparkle(s, 33, 25, hx('#ffffff'), hx('#ffd24a'))
    sparks(s, ((14, 20, 'y'), (36, 15, 'n')))
    return s


def lava_greaves():
    s = scenes.fire(6, volcano=None)
    scenes.halo(s, 24, 17, 14, '#6a2440')
    sp = new()
    m = set()
    for cx in (17, 31):
        m |= sp.blob([[(cx - 5, 6), (cx + 5, 6), (cx + 5.6, 20), (cx + 4, 29), (cx - 4, 29), (cx - 5.6, 20)]], *BASALT, hd=1, ld=2)
        sp.blob([E(cx, 12, 4.4, 3.6)], *IRON, hd=1, ld=1)                               # the knee cop
        sp.blob([[(cx - 4.6, 28), (cx + 6.6, 28), (cx + 7, 31.6), (cx - 4.6, 31.6)]], *BASALT)    # the foot plate
    sp.outline(OUT)
    lava_seams(sp, m, [[(15, 17), (17, 21), (16, 25), (18, 28)], [(29, 18), (31, 22), (30, 27)], [(19, 19), (17, 21)], [(33, 20), (31, 22)]])
    for cx in (17, 31):
        pt(sp, cx - 1, 11, '#c8c4d4')
    sp.onto(s, 0, 0)
    sparks(s, ((8, 10, 'y'), (40, 8, 'n'), (24, 24, 'r'), (9, 26, 'n'), (40, 25, 'y')))
    return s


def volcano_hammer():
    s = scenes.fire(7, volcano='left')
    scenes.halo(s, 30, 11, 12, '#7a2a3c')
    sp = new()
    ax = Axis(12, 33, 58)
    shaft(sp, ax, 0, 30, 1.5, WOOD)
    hm = hammer_head(sp, ax, 30, half=8.5, depth=7, c=BASALT)
    sp.blob([E(*ax.P(-.4), 2.4, 2.4)], *IRON)
    sp.outline(OUT)
    a, b = ax.P(27, -8), ax.P(33, 8)
    lava_seams(sp, hm, [[ax.P(28, -7), ax.P(30, -3), ax.P(29, 1), ax.P(31, 5), ax.P(30, 7.6)], [ax.P(30, -3), ax.P(32.6, -5)], [ax.P(29, 1), ax.P(27, 3)]])
    for t in range(3, 25, 4):
        x, y = ax.P(t, 0)
        pt(sp, x, y, WOOD[2])
    sp.onto(s, 0, 0)
    sparks(s, ((42, 4, 'y'), (40, 20, 'n'), (44, 13, 'y'), (20, 8, 'r'), (36, 1, 'n')))
    return s


def obsidian_shield():
    s = scenes.fire(8, volcano=None)
    scenes.halo(s, 24, 17, 15, '#5c1d48')
    sp = new()
    rm, fm = heater_shield(sp, 24, 3, 12, 30, OBSIDIAN, IRON)
    sp.outline(OUT)
    recolour(sp, fm, lambda x, y: '#8a7ab8' if (x - y) in (-2, -1) and y < 22 else '#4a3e6a' if (x - y) in (2, 3) and y < 18 else None)   # glassy sheen
    f = new()
    flame(f, 24, 25, 13, 5.2, FIRE)
    for (x, y) in f.mask([E(24, 18, 8, 9)]):
        if f.img.p[y][x][3] and (x, y) in fm:
            sp.img.p[y][x] = f.img.p[y][x]
    sp.onto(s, 0, 0)
    sparks(s, ((7, 8, 'y'), (40, 6, 'n'), (6, 22, 'r'), (42, 20, 'y')))
    return s


def flame_helm():
    s = scenes.fire(9, volcano=None)
    scenes.halo(s, 24, 15, 14, '#7a2a3c')
    sp = new()
    flame(sp, 24, 12, 11, 4.6, FIRE)                                                     # the crest
    helm(sp, 24, 19, 10, BRONZE, trim=IRON)
    sp.outline(OUT)
    pt(sp, 19, 13, BRONZE[1])
    pt(sp, 18, 14, BRONZE[1])
    sp.onto(s, 0, 0)
    sparks(s, ((14, 4, 'y'), (34, 3, 'n'), (31, 1, 'y'), (17, 1, 'r')))
    return s


def sunfire_staff():
    s = scenes.fire(10, volcano=None)
    scenes.halo(s, 32, 9, 11, '#8a3440')
    sp = new()
    ax = Axis(9, 34, 60)
    shaft(sp, ax, 0, 26, 1.4, WOOD)
    for t in (6, 14):
        x, y = ax.P(t)
        sp.blob([E(x, y, 2.2, 2.2)], *GOLD)                                               # gold rings
    tx, ty = ax.P(30)
    for k in (-1, 1):                                                                   # prongs holding the sun
        line(sp, ax.P(25, k * 1.4), ax.P(31, k * 5.4), GOLD[2])
    orb(sp, tx, ty, 4.6, SUNSTONE)
    sp.outline(OUT)
    for k in (-1, 1):
        line(sp, ax.P(25, k * 1.2), ax.P(30.6, k * 5), GOLD[0])
    sp.onto(s, 0, 0)
    for a in range(0, 360, 45):                                                         # its rays
        r0, r1 = 7, 10
        for r in range(r0, r1):
            s.put(round(tx + r * math.cos(math.radians(a))), round(ty + r * math.sin(math.radians(a))), FIRE['y'] if r < 9 else FIRE['n'])
    return s


def dragon_fang():
    s = scenes.fire(11, volcano='right')
    scenes.halo(s, 26, 14, 14, '#7a2a3c')
    sp = new()
    ax = Axis(8, 31, 38)
    bm, gm = sword(sp, ax, L=40, hilt=11, bw=4.4, blade=BONE, guard=RUBY, wrap=RED_LEATHER, pommel=GOLD, gw=6, curve=-5, tip=.6)
    sp.outline(OUT)
    recolour(sp, bm, lambda x, y: '#c8b890' if int(ax.T(x, y)) % 6 == 0 else None)  # growth lines of the tooth
    x, y = ax.P(11)
    sp.blob([E(x, y, 1.6, 1.6)], *EMBER)
    sp.onto(s, 0, 0)
    sparkle(s, 41, 4, hx('#ffffff'), hx('#ffd24a'))
    sparkle(s, 10, 9, hx('#ffffff'), hx('#ff8a5a'))
    sparks(s, ((36, 10, 'n'), (45, 9, 'y'), (30, 3, 'r')))
    return s


def salamander_mail():
    s = scenes.fire(12, volcano=None)
    scenes.halo(s, 24, 17, 16, '#7a2a40')
    sp = new()
    m = cuirass(sp, 24, 18, .92, ('#d0402a', '#ff7a4a', '#7a1c22'), both_c=('#f68a2c', '#ffd24a', '#a8401e'))
    sp.outline(OUT)
    scales(sp, m, 3, '#8a1c2a', '#ffb04a')
    for y in range(9, 31, 3):                                                           # a gold ridge down the middle
        pt(sp, 24, y, GOLD[0])
        pt(sp, 23, y + 1, GOLD[2])
    sp.onto(s, 0, 0)
    sparkle(s, 7, 6, hx('#ffffff'), hx('#ffd24a'))
    sparkle(s, 41, 27, hx('#ffffff'), hx('#ff8a5a'))
    sparks(s, ((40, 5, 'y'), (6, 21, 'n')))
    return s


def sunstone_bow():
    s = scenes.fire(13, volcano=None)
    scenes.halo(s, 22, 18, 15, '#7a2a3c')
    sp = new()
    m, e0, e1 = bow(sp, 30, 18, 15, span=62, deg=180, limb=GOLD, thick=1.8)
    line(sp, e0, e1, '#fff2c8')
    ax = Axis(6, 18, 0)                                                                 # a flaming arrow, nocked
    line(sp, ax.P(10), ax.P(35), WOOD[1])
    sp.blob([[ax.P(5, 0), ax.P(10, -2.6), ax.P(10, 2.6)]], *STEEL)
    for k in (-1, 1):
        sp.blob([[ax.P(33, 0), ax.P(37, k * 2.4), ax.P(38, k * 2.4), ax.P(35.6, 0)]], *RUBY)
    gem(sp, 15.6, 18, 2.6, SUNSTONE)
    sp.outline(OUT)
    sp.onto(s, 0, 0)
    f = new()
    flame(f, 9, 19, 8, 3, FIRE, lean=-1.2)
    f.outline(OUT)
    f.onto(s, -3, -1)
    sparkle(s, 40, 5, hx('#ffffff'), hx('#ffd24a'))
    sparks(s, ((4, 10, 'y'), (12, 8, 'n'), (40, 30, 'y')))
    return s


def ember_crown():
    s = scenes.fire(14, volcano=None)
    scenes.halo(s, 24, 18, 15, '#7a2a40')
    sp = new()
    for x in (13, 24, 35):                                                               # small flames on its points
        flame(sp, x, 12 if x == 24 else 14, 7 if x == 24 else 5.6, 2.4, FIRE)
    crown(sp, 24, 29, 12, 16, GOLD, points=5, jewel=RUBY)
    sp.outline(OUT)
    for x in range(14, 35, 5):
        sp.blob([E(x, 27.4, 1.2, 1)], *EMBER)
    sp.onto(s, 0, 0)
    sparkle(s, 6, 9, hx('#ffffff'), hx('#ffd24a'))
    sparkle(s, 42, 24, hx('#ffffff'), hx('#ff8a5a'))
    sparks(s, ((40, 7, 'y'), (8, 25, 'n'), (30, 3, 'y')))
    return s


# ===================================================================== blessings
FIRE_AURA = ([(8, '#ffd24a'), (12, '#f68a2c'), (15, '#b8402e')], '#ffe9a8', '#ffd24a')
DEEP_AURA = ([(8, '#f08a4a'), (12, '#b8402e'), (15, '#6a2234')], '#ffe9a8', '#ffb347')
DARK_AURA = ([(8, '#7a2a3c'), (12, '#5c1d48'), (15, '#3a1644')], '#ffc890', '#ffb04a')
RARE_AURA = ([(8, '#ffe08a'), (12, '#ff9a3a'), (15, '#c8402a')], '#fff6c8', '#ffffff')


def _bless(v, a):
    s = scenes.fire(v, volcano=None)
    aura(s, *a)
    return s


def flare_blessing():
    s = _bless(15, DEEP_AURA)
    sp = new()
    sp.blob([star(24, 18, 8, 12, 3.6)], FIRE['n'], FIRE['y'], FIRE['r'])                # a flare bursting
    sp.blob([star(24, 18, 8, 7, 2.6, rot=-math.pi / 2 + math.pi / 8)], FIRE['y'], FIRE['W'], FIRE['n'])
    sp.blob([E(24, 18, 2.8, 2.8)], FIRE['W'], '#ffffff', FIRE['y'])
    sp.outline(OUT)
    sp.onto(s, 0, 0)
    sparks(s, ((12, 8, 'y'), (36, 8, 'n'), (12, 28, 'n'), (36, 28, 'y')))
    return s


def ember_blessing():
    s = _bless(16, FIRE_AURA)
    sp = new()
    sp.blob([E(24, 22, 7.6, 6)], '#3a2c34', '#5c4852', '#1f161c', hd=2, ld=2)          # an ember: dark coal ...
    sp.outline(OUT)
    lava_seams(sp, sp.mask([E(24, 22, 6.6, 5)]), [[(18, 21), (21, 19), (24, 22), (28, 19), (30, 22)], [(24, 22), (23, 26)], [(20, 24), (23, 26), (27, 25)]])
    sp.onto(s, 0, 0)
    up = new()
    for x, y, r in ((19, 11, 1.8), (27, 8, 2.2), (23, 4.6, 1.4)):                      # ... its sparks rising, stronger
        up.blob([E(x, y, r, r)], *EMBER)
    up.outline(OUT)
    up.onto(s, 0, 0)
    sparks(s, ((31, 13, 'y'), (16, 15, 'n')))
    return s


def smoke_blessing():
    s = _bless(17, DARK_AURA)
    sp = new()
    sp.blob([[(11, 25), (33, 21), (35, 25.6), (13, 29.6)]], *WOOD, hd=1, ld=2)          # a log
    sp.blob([E(34, 23.4, 2.4, 2.4)], '#e0b880', '#f6dcaa', WOOD[2])
    sp.outline(OUT)
    recolour(sp, sp.mask([[(13, 24), (31, 21), (32, 22), (14, 25.6)]]), lambda x, y: FIRE['n'] if x % 3 else FIRE['y'])
    sp.onto(s, 0, 0)
    for k, (x0, y0) in enumerate(((17, 21), (25, 19))):                                 # smoke curling up
        for i in range(12):
            x = x0 + 2.4 * math.sin(i * .7 + k)
            s.put(round(x), y0 - i, hx('#b8a8b8' if i < 6 else '#8a7a90'))
            if i % 3 == 0:
                s.put(round(x) + 1, y0 - i, hx('#d8c8d4'))
    return s


def bonfire_blessing():
    s = _bless(18, FIRE_AURA)
    sp = new()
    flame(sp, 24, 25, 17, 7, FIRE)
    for a, b in (((13, 30), (33, 23)), ((35, 30), (15, 23)), ((14, 27), (34, 29))):    # logs, stacked
        ax = Axis(a[0], a[1], math.degrees(math.atan2(a[1] - b[1], b[0] - a[0])))
        L = math.hypot(b[0] - a[0], b[1] - a[1])
        sp.blob([ax.poly([(0, -1.6), (L, -1.6), (L, 1.6), (0, 1.6)])], *WOOD)
    sp.outline(OUT)
    sp.onto(s, 0, 0)
    sparks(s, ((18, 5, 'y'), (30, 4, 'n'), (24, 2, 'W'), (14, 10, 'r'), (35, 10, 'y')))
    return s


def sear_blessing():
    s = _bless(19, DEEP_AURA)
    sp = new()
    ax = Axis(10, 30, 40)                                                               # a branding iron, red hot
    shaft(sp, ax, 0, 9, 1.8, LEATHER)
    shaft(sp, ax, 9, 22, 1.1, IRON)
    x, y = ax.P(25)
    sp.blob([E(x, y, 5.4, 5.4)], FIRE['r'], FIRE['n'], FIRE['R'], hd=1, ld=1)
    sp.blob([star(x, y, 3, 3.6, 1.4)], FIRE['y'], FIRE['W'], FIRE['n'])
    sp.outline(OUT)
    sp.onto(s, 0, 0)
    for i in range(3):                                                                  # heat shimmer
        s.put(round(x) + 6 + i, round(y) - 6 + i * 2, FIRE['y'])
    sparks(s, ((33, 6, 'W'), (38, 12, 'n')))
    return s


def spark_blessing():
    s = _bless(20, FIRE_AURA)
    sp = new()
    ax = Axis(12, 30, 55)                                                               # a match, just struck
    shaft(sp, ax, 0, 17, 1.2, ('#e8c888', '#fff0c0', '#a88850'))
    x, y = ax.P(19)
    sp.blob([E(x, y, 2.6, 3)], '#c8302a', '#ff6a4a', '#6a1418')
    sp.outline(OUT)
    sp.onto(s, 0, 0)
    f = new()
    f.blob([star(x + 2, y - 3, 6, 9, 2.6, rot=-math.pi / 2 + .3)], FIRE['y'], FIRE['W'], FIRE['n'])
    f.blob([E(x + 1, y - 2, 2.4, 2.4)], '#ffffff', '#ffffff', FIRE['W'])
    f.outline(OUT)
    f.onto(s, 0, 0)
    return s


def inferno_blessing():
    s = _bless(21, DEEP_AURA)
    sp = new()
    flame(sp, 15, 29, 13, 5, FIRE, lean=-.6)                                            # three flames as one
    flame(sp, 33, 29, 13, 5, FIRE, lean=.6)
    flame(sp, 24, 30, 21, 7, FIRE)
    sp.outline(OUT)
    sp.onto(s, 0, 0)
    sparks(s, ((11, 11, 'y'), (37, 11, 'n'), (24, 4, 'W')))
    return s


def ashfall_blessing():
    s = _bless(22, DARK_AURA)
    sp = new()
    for cx, cy, r in ((18, 12, 5), (24, 9.6, 6), (30, 12, 5), (24, 13, 6.4)):          # a dark cloud of ash
        sp.blob([E(cx, cy, r, r * .8)], '#5a4a5c', '#7a6a7c', '#3a2c3e')
    sp.outline(OUT)
    sp.onto(s, 0, 0)
    for x, y, c in ((15, 21, '#c8b8c8'), (21, 24, '#e8dce8'), (27, 20, '#c8b8c8'), (32, 25, '#e8dce8'), (18, 28, '#a898a8'),
                    (25, 29, '#e8dce8'), (30, 31, '#c8b8c8'), (23, 19, FIRE['n']), (29, 27, FIRE['y']), (17, 25, FIRE['n'])):
        s.put(x, y, hx(c) if isinstance(c, str) else c)
        s.put(x + 1, y, hx('#8a7a8a') if isinstance(c, str) else FIRE['r'])
    return s


def scald_blessing():
    s = _bless(23, FIRE_AURA)
    sp = new()
    sp.blob([[(12, 17), (36, 17), (35, 24), (31, 29), (17, 29), (13, 24)]], *IRON, hd=1, ld=2)   # a cauldron
    sp.blob([E(24, 17, 12, 2.6)], *IRON)
    sp.blob([E(24, 17, 10, 1.6)], FIRE['n'], FIRE['y'], FIRE['r'])                      # boiling over
    for x in (16, 32):
        sp.blob([[(x - 1.4, 29), (x + 1.4, 29), (x + 1, 32), (x - 1, 32)]], *IRON)
    sp.outline(OUT)
    sp.onto(s, 0, 0)
    for k, x0 in enumerate((18, 24, 30)):                                               # steam
        for i in range(9):
            s.put(round(x0 + 1.6 * math.sin(i * .8 + k * 2)), 14 - i, hx('#f0e8f0' if i < 5 else '#c8b8c8'))
    for x, y in ((20, 16), (27, 15), (31, 16)):
        s.put(x, y, FIRE['W'])
    return s


def phoenix_blessing():
    s = _bless(24, RARE_AURA)
    sp = new()
    pal = (FIRE['r'], FIRE['n'], FIRE['R'])
    wing(sp, (21, 16), 13, 8, pal, flip=True)
    wing(sp, (27, 16), 13, 8, pal)
    sp.blob([[(24, 7.6), (27, 10), (27, 19), (25.6, 25), (24, 27), (22.4, 25), (21, 19), (21, 10)]], FIRE['n'], FIRE['y'], FIRE['r'])   # body
    sp.blob([E(24, 9.4, 2.8, 2.8)], FIRE['y'], FIRE['W'], FIRE['n'])                    # head
    sp.blob([[(23, 25), (25, 25), (28, 31), (24, 29), (20, 31)]], FIRE['r'], FIRE['n'], FIRE['R'])   # tail
    sp.blob([[(24, 4), (25.4, 7.4), (22.6, 7.4)]], FIRE['y'], FIRE['W'], FIRE['n'])     # crest
    sp.outline(OUT)
    pt(sp, 23, 9, OUT)
    pt(sp, 25, 9, OUT)
    sp.onto(s, 0, 0)
    sparkle(s, 24, 33, hx('#ffffff'), hx('#ffd24a'))
    return s


def sunfire_blessing():
    s = _bless(25, RARE_AURA)
    sp = new()
    sun(sp, 24, 18, 7.4, rays=12, ray=5, c=(FIRE['n'], FIRE['y'], FIRE['r']), core=(FIRE['y'], FIRE['W'], FIRE['n']))
    sp.outline(OUT)
    sp.onto(s, 0, 0)
    for x, y in ((22, 16), (21, 17), (22, 15)):
        s.put(x, y, hx('#ffffff'))
    return s


def dragon_blessing():
    s = _bless(26, RARE_AURA)
    sp = new()
    flame(sp, 24, 12, 8, 6, FIRE)
    hm = heart(sp, 24, 19, 10, RUBY)
    sp.outline(OUT)
    scales(sp, hm, 3, '#8a1c2a', '#ff8aa0')
    sp.onto(s, 0, 0)
    sparkle(s, 33, 13, hx('#ffffff'), hx('#ff8aa0'))
    return s


def volcano_blessing():
    s = _bless(27, RARE_AURA)
    sp = new()
    vm = sp.blob([[(9, 30), (19, 14), (29, 14), (39, 30)]], '#4a2a52', '#6a3a70', '#2a1430', hd=1, ld=2)
    sp.blob([E(24, 14, 5, 1.4)], FIRE['n'], FIRE['y'], FIRE['r'])
    sp.outline(OUT)
    lava_seams(sp, vm, [[(23, 15), (22, 19), (24, 23), (22, 28)], [(26, 15), (28, 21), (29, 27)]])
    sp.onto(s, 0, 0)
    up = new()
    for x, y, r in ((24, 9, 3.6), (19, 6, 2.2), (29, 5, 2.4), (24, 3.4, 1.6)):         # the eruption
        up.blob([E(x, y, r, r)], *EMBER)
    up.outline(OUT)
    up.onto(s, 0, 0)
    return s


def molten_blessing():
    s = _bless(28, RARE_AURA)
    sp = new()
    sp.blob([[(24, 4), (28, 12), (31, 18), (31, 23), (28, 28), (24, 29.6), (20, 28), (17, 23), (17, 18), (20, 12)]],
            FIRE['r'], FIRE['n'], FIRE['R'], hd=2, ld=2)                                # a drop of molten rock
    sp.blob([[(24, 10), (27, 16), (28, 21), (26, 25.4), (22, 25.4), (20, 21), (21, 16)]], FIRE['n'], FIRE['y'], FIRE['r'])
    sp.blob([E(23, 19, 2.4, 3.4)], FIRE['y'], FIRE['W'], FIRE['n'])
    sp.outline(OUT)
    pt(sp, 21, 15, '#ffffff')
    sp.onto(s, 0, 0)
    sparks(s, ((14, 30, 'n'), (34, 30, 'y'), (12, 31, 'r'), (36, 31, 'r')))
    return s


CARDS = {f.__name__: f for f in (
    ember_ring, cinder_boots, firebrand, sun_amulet, lava_greaves, volcano_hammer, obsidian_shield, flame_helm, sunfire_staff,
    dragon_fang, salamander_mail, sunstone_bow, ember_crown,
    flare_blessing, ember_blessing, smoke_blessing, bonfire_blessing, sear_blessing, spark_blessing,
    inferno_blessing, ashfall_blessing, scald_blessing,
    phoenix_blessing, sunfire_blessing, dragon_blessing, volcano_blessing, molten_blessing)}
