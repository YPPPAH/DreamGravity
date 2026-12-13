"""The earth items added on 2026-12-13, so every rarity of earth has five equipment and five blessings.
Shapes come from itemkit.py; the older earth items are in items.py."""
import math

import scenes
from itemkit import (BRONZE, GOLD, IRON, LEATHER, OUT, STEEL, WOOD, Axis, aura, axe_head, boot, bow, crown, cuirass,
                     edge_of, fuller, hammer_head, heater_shield, helm, line, new, orb, pt, recolour, round_shield, shaft,
                     star, sword)
from px import col, hx, sparkle
from sprite import E

STONE = ('#9a96a0', '#c6c2cc', '#5f5a68')
GRANITE = ('#7a7580', '#a8a2b0', '#4a4652')
LEAF = ('#5fbf4a', '#a6ea7a', '#2f7f34')
MOSS = ('#4fae3f', '#9be36c', '#2a742c')
AUTUMN = ('#d8a83a', '#f4d878', '#8f6420')
JADE = ('#3fae7a', '#8ef0b8', '#1f6a4a')
AMETHYST = ('#9a5ad8', '#d8a8ff', '#5a2a8a')
MUD = ('#74543a', '#96724e', '#4a3424')
ANTLER = ('#d8c8a0', '#f4ead0', '#9a8a60')
ROOT = ('#c9a26a', '#ecd0a0', '#8f6e40')
VINE = ('#4a8a3a', '#7ac85a', '#2a5a24')
RUNE = '#7dffc8'


def flecks(s, pts):
    """Leaves and pollen in the air, earth's sparks."""
    for x, y, c in pts:
        s.put(x, y, hx(c))


def thick(sp, pts, w, c):
    """A thick line through points, as one shaded shape per segment."""
    for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
        L = math.hypot(x1 - x0, y1 - y0) or 1
        nx, ny = -(y1 - y0) / L * w, (x1 - x0) / L * w
        sp.blob([[(x0 + nx, y0 + ny), (x1 + nx, y1 + ny), (x1 - nx, y1 - ny), (x0 - nx, y0 - ny)], E(x1, y1, w, w)], *c)


def leaf(sp, x, y, deg, L, w, c=LEAF):
    """A pointed leaf from (x, y), `L` long, pointing `deg` (90 = up)."""
    ax = Axis(x, y, deg)
    return sp.blob([ax.poly([(0, 0), (L * .3, -w), (L * .7, -w * .8), (L, 0), (L * .7, w * .8), (L * .3, w)])], *c)


def acorn(sp, x, y):
    sp.blob([E(x, y + 1, 1.8, 2.2)], *ROOT)
    sp.blob([E(x, y - .8, 2.2, 1.2)], '#6e4e3a', '#8a6a50', '#4a3426')


# ===================================================================== equipment
def antler_knife():
    s = scenes.earth(1, light=(27, 15, 14, '#5f8a48'))
    sp = new()
    ax = Axis(9, 31, 40)
    sword(sp, ax, L=33, hilt=13, bw=3.4, blade=STEEL, guard=BRONZE, wrap=ANTLER, pommel=ANTLER, gw=4.6)
    for t, k in ((4, -1), (8, 1)):                                                     # the antler's tines
        sp.blob([ax.poly([(t - 1, k * 1.6), (t - 3.4, k * 6.4), (t - 1.8, k * 6.6), (t + 1.2, k * 1.6)])], *ANTLER)
    sp.outline(OUT)
    fuller(sp, ax, 16, 28, STEEL[2])
    fuller(sp, ax, 17, 26, '#ffffff', -1.2)
    sp.onto(s, 0, 0)
    flecks(s, ((38, 6, '#a6ea7a'), (42, 14, '#e8dc90'), (33, 3, '#a6ea7a')))
    return s


def moss_boots():
    s = scenes.earth(2)
    sp = new()
    m = boot(sp, 10, 32, 17, LEATHER, cuff=MOSS)
    m |= boot(sp, 25, 31, 18, LEATHER, cuff=MOSS)
    sp.outline(OUT)
    recolour(sp, m - edge_of(m), lambda x, y: MOSS[0] if (x * 7 + y * 3) % 11 < 2 and y > 22 else MOSS[1] if (x * 5 + y) % 13 == 0 else None)
    sp.onto(s, 0, 0)
    sp2 = new()
    for x, y in ((12, 14), (27, 12)):                                                  # sprouts from the cuffs
        leaf(sp2, x, y, 120, 5, 1.4)
        leaf(sp2, x + 1, y, 60, 5, 1.4)
    sp2.outline(OUT)
    sp2.onto(s, 0, 0)
    scenes.mushroom(s, 40, 27)
    return s


def granite_maul():
    s = scenes.earth(3, light=(30, 11, 12, '#5f8a48'))
    sp = new()
    ax = Axis(12, 33, 58)
    shaft(sp, ax, 0, 29, 1.6, WOOD)
    hm = hammer_head(sp, ax, 30, half=9, depth=8, c=GRANITE)
    sp.blob([E(*ax.P(-.4), 2.4, 2.4)], *IRON)
    for w in (-5, 5):                                                                  # iron bands round the stone
        sp.blob([ax.poly([(26, w - .9), (34, w - .9), (34, w + .9), (26, w + .9)])], *IRON)
    sp.outline(OUT)
    recolour(sp, hm - edge_of(hm), lambda x, y: GRANITE[2] if (x * 3 + y * 7) % 17 == 0 else GRANITE[1] if (x * 5 + y * 3) % 19 == 0 else None)
    tx, ty = ax.P(34.4, -2)
    sp2 = new()
    sp2.blob([E(tx, ty, 3, 1.6)], *MOSS)                                               # moss on top
    sp2.outline(OUT)
    sp.onto(s, 0, 0)
    sp2.onto(s, 0, 0)
    flecks(s, ((40, 22, '#a6ea7a'), (44, 6, '#e8dc90'), (20, 8, '#a6ea7a')))
    return s


def root_bracers():
    s = scenes.earth(4, light=(24, 17, 15, '#5f8a48'))
    sp = new()
    for cx in (16, 32):
        m = sp.blob([[(cx - 5.4, 8), (cx + 5.4, 8), (cx + 6.4, 28), (cx - 6.4, 28)]], *ROOT, hd=1, ld=2)
        inner = m - edge_of(m)
        recolour(sp, inner, lambda x, y: ROOT[2] if (x + y) % 4 == 0 else '#a8824e' if (x - y) % 4 == 0 else None)   # woven
        sp.blob([[(cx - 6, 16.4), (cx + 6, 16.4), (cx + 6.2, 19.6), (cx - 6.2, 19.6)]], *LEATHER)                       # a strap
        sp.blob([E(cx, 18, 1.4, 1.4)], *BRONZE)
    sp.outline(OUT)
    sp.onto(s, 0, 0)
    lv = new()
    for cx in (16, 32):
        leaf(lv, cx - 2, 8, 115, 6, 1.6)
        leaf(lv, cx + 2, 8, 65, 5, 1.4, AUTUMN if cx == 32 else LEAF)
    lv.outline(OUT)
    lv.onto(s, 0, 0)
    return s


def pine_shield():
    s = scenes.earth(5, light=(24, 17, 15, '#5f8a48'))
    sp = new()
    rm, fm = heater_shield(sp, 24, 3, 12, 30, WOOD, IRON)
    sp.outline(OUT)
    recolour(sp, fm, lambda x, y: WOOD[2] if x % 5 == 1 else None)                    # planks
    for x, y in ((14, 7), (14, 19), (34, 7), (34, 19)):
        pt(sp, x, y, IRON[1])
    t = new()                                                                           # a pine tree painted on it
    for k, (top, half) in enumerate(((8, 4), (12, 6), (16, 7.6))):
        t.blob([[(24, top), (24 + half, top + 6.4), (24 - half, top + 6.4)]], *MOSS)
    t.blob([[(22.8, 22.4), (25.2, 22.4), (25.2, 26), (22.8, 26)]], '#5a3820')
    t.outline('#2a1c14')
    for (x, y) in fm:
        if t.img.p[y][x][3]:
            sp.img.p[y][x] = t.img.p[y][x]
    sp.onto(s, 0, 0)
    return s


def jade_sword():
    s = scenes.earth(7, light=(28, 13, 13, '#4f9a60'))
    sp = new()
    ax = Axis(9, 31, 42)
    bm, gm = sword(sp, ax, L=39, hilt=11, bw=3.8, blade=JADE, guard=GOLD, wrap=LEATHER, pommel=JADE)
    sp.outline(OUT)
    fuller(sp, ax, 14, 33, JADE[2])
    fuller(sp, ax, 15, 30, '#c8ffe0', -1.4)
    x, y = ax.P(11)
    sp.blob([E(x, y, 1.5, 1.5)], *JADE)
    sp.onto(s, 0, 0)
    sparkle(s, 40, 5, hx('#ffffff'), hx('#8ef0b8'))
    flecks(s, ((44, 12, '#a6ea7a'), (34, 2, '#e8dc90')))
    return s


def boulder_shield():
    s = scenes.earth(8, light=(24, 17, 15, '#5f8a48'))
    sp = new()
    rm, fm = round_shield(sp, 24, 17, 14, STONE, GRANITE, boss=BRONZE)
    sp.outline(OUT)
    for a, b in (((15, 10), (19, 14)), ((19, 14), (18, 18)), ((30, 22), (33, 26)), ((30, 22), (34, 20)), ((26, 9), (28, 12))):
        line(sp, a, b, STONE[2])                                                       # cracks
    sp.onto(s, 0, 0)
    m = new()
    m.blob([E(19, 6, 6, 2.4), E(13, 9, 3, 2)], *MOSS)                                 # moss on its rim
    m.outline(OUT)
    m.onto(s, 0, 0)
    return s


def stag_helm():
    s = scenes.earth(9, light=(24, 15, 15, '#5f8a48'))
    sp = new()
    for k in (-1, 1):                                                                   # the antlers
        thick(sp, [(24 + k * 6, 15), (24 + k * 12, 9), (24 + k * 16, 2)], .9, ANTLER)
        thick(sp, [(24 + k * 12, 9), (24 + k * 18, 8)], .8, ANTLER)
        thick(sp, [(24 + k * 9, 12), (24 + k * 8, 5)], .8, ANTLER)
    helm(sp, 24, 21, 9.4, BRONZE, trim=LEATHER)
    sp.outline(OUT)
    pt(sp, 19, 15, BRONZE[1])
    pt(sp, 18, 16, BRONZE[1])
    sp.onto(s, 0, 0)
    return s


def thorn_bow():
    s = scenes.earth(10, light=(26, 18, 14, '#5f8a48'))
    sp = new()
    m, e0, e1 = bow(sp, 15, 18, 15, span=62, deg=0, limb=VINE, thick=1.8)
    line(sp, e0, e1, '#e8e0c8')
    for i in range(-8, 9, 3):                                                           # thorns along the limbs
        a = math.radians(62 * i / 10)
        x, y = 15 + 17 * math.cos(a), 18 - 17 * math.sin(a)
        sp.blob([[(x - 1, y - .6), (x + 2.2 * math.cos(a), y - 2.2 * math.sin(a)), (x - .4, y + 1)]], '#f4e2b0', '#ffffff', '#b89a60')
    ax = Axis(10, 18, 0)                                                                # an arrow with a thorn for a head
    line(sp, ax.P(2), ax.P(28), WOOD[1])
    sp.blob([[ax.P(33, 0), ax.P(27.6, -2.4), ax.P(28.4, 0), ax.P(27.6, 2.4)]], *ROOT)
    sp.outline(OUT)
    sp.onto(s, 0, 0)
    lv = new()
    leaf(lv, 12, 18, 150, 5, 1.6)
    leaf(lv, 12, 18, 210, 5, 1.6)
    leaf(lv, 30, 18, 100, 5, 1.5)
    lv.outline(OUT)
    lv.onto(s, 0, 0)
    return s


def mountain_axe():
    s = scenes.earth(11, light=(26, 12, 14, '#6a9a58'))
    sp = new()
    ax = Axis(12, 34, 62)
    shaft(sp, ax, 0, 32, 1.6, WOOD)
    bms = axe_head(sp, ax, 26, reach=9, c=STEEL, side=-1) | axe_head(sp, ax, 26, reach=9, c=STEEL, side=1)
    sp.blob([E(*ax.P(26), 2.6, 2.6)], *GOLD)
    sp.blob([E(*ax.P(-.4), 2.4, 2.4)], *IRON)
    sp.outline(OUT)
    recolour(sp, edge_of(bms), lambda x, y: '#ffffff' if abs(ax.T(x, y) - 26) > 3 and (x + y) % 2 == 0 else None)   # bright edges
    for t in range(3, 22, 4):
        pt(sp, *ax.P(t, 0), WOOD[2])
    sp.onto(s, 0, 0)
    sparkle(s, 8, 8, hx('#ffffff'), hx('#d8ff8a'))
    sparkle(s, 42, 26, hx('#ffffff'), hx('#ffd24a'))
    flecks(s, ((40, 5, '#e8dc90'), (6, 20, '#a6ea7a')))
    return s


def golem_plate():
    s = scenes.earth(12, light=(24, 17, 16, '#5f8a48'))
    sp = new()
    m = cuirass(sp, 24, 18, .92, STONE, both_c=GRANITE)
    sp.outline(OUT)
    for a, b in (((18, 10), (20, 14)), ((30, 25), (28, 29)), ((14, 9), (12, 12))):
        line(sp, a, b, STONE[2])
    for a, b in (((24, 13), (28, 18)), ((28, 18), (24, 23)), ((24, 23), (20, 18)), ((20, 18), (24, 13)), ((24, 15), (24, 21))):
        line(sp, a, b, RUNE)                                                           # a glowing rune
    pt(sp, 24, 18, '#ffffff')
    sp.onto(s, 0, 0)
    mo = new()
    mo.blob([E(12, 7.6, 3.6, 1.6), E(36, 7.6, 3.6, 1.6)], *MOSS)
    mo.outline(OUT)
    mo.onto(s, 0, 0)
    sparkle(s, 6, 6, hx('#ffffff'), hx(RUNE))
    sparkle(s, 42, 26, hx('#ffffff'), hx('#d8ff8a'))
    return s


def geode_staff():
    s = scenes.earth(13, light=(24, 9, 12, '#4f6a60'))
    sp = new()
    ax = Axis(9, 34, 60)
    shaft(sp, ax, 0, 26, 1.4, WOOD)
    for t in (6, 14):
        sp.blob([E(*ax.P(t), 2.2, 2.2)], *BRONZE)
    tx, ty = ax.P(30.6)
    for k in (-1, 1):
        line(sp, ax.P(25, k * 1.4), ax.P(31, k * 5.6), ROOT[2])
    sp.blob([E(tx, ty, 5.6, 5.6)], *STONE, hd=1, ld=2)                                 # the geode, cracked open
    sp.blob([E(tx, ty, 4, 4)], '#2a1a3a')
    sp.blob([star(tx, ty, 6, 3.8, 1.2)], *AMETHYST)
    sp.outline(OUT)
    pt(sp, tx, ty, '#ffffff')
    for k in (-1, 1):
        line(sp, ax.P(25, k * 1.2), ax.P(30.6, k * 5.2), ROOT[0])
    sp.onto(s, 0, 0)
    for a in range(0, 360, 45):
        for r in range(8, 10):
            s.put(round(tx + r * math.cos(math.radians(a))), round(ty + r * math.sin(math.radians(a))), hx('#d8a8ff'))
    sparkle(s, 8, 8, hx('#ffffff'), hx('#d8a8ff'))
    return s


def oak_crown():
    s = scenes.earth(14, light=(24, 18, 15, '#5f8a48'))
    sp = new()
    crown(sp, 24, 29, 12, 16, GOLD, points=5, jewel=JADE)
    sp.outline(OUT)
    sp.onto(s, 0, 0)
    lv = new()                                                                          # a wreath of oak leaves round its band
    for x, deg, c in ((11, 150, LEAF), (16, 120, AUTUMN), (32, 60, AUTUMN), (37, 30, LEAF)):
        leaf(lv, x, 27, deg, 8, 2.6, c)
    leaf(lv, 24, 28, 90, 6, 2.4, LEAF)
    for x in (20, 28):
        acorn(lv, x, 27)
    lv.outline(OUT)
    lv.onto(s, 0, 0)
    sparkle(s, 6, 9, hx('#ffffff'), hx('#ffd24a'))
    sparkle(s, 42, 20, hx('#ffffff'), hx('#d8ff8a'))
    flecks(s, ((40, 6, '#e8dc90'), (8, 24, '#a6ea7a')))
    return s


# ===================================================================== blessings
EARTH_AURA = ([(8, '#f4ffc0'), (12, '#b6e06a'), (15, '#5f9a48')], '#f4ffd0', '#d8ff8a')
STONE_AURA = ([(8, '#e0f8f0'), (12, '#9ac8a8'), (15, '#4f7a5a')], '#f0fff8', '#b8ffd8')
SAND_AURA = ([(8, '#f4ecc8'), (12, '#c0b07a'), (15, '#6a7a48')], '#fff6d8', '#e8dc90')
RARE_AURA = ([(8, '#fffbd8'), (12, '#d8f08a'), (15, '#6aa84a')], '#fff6c8', '#ffffff')


def _bless(v, a):
    s = scenes.earth(v)
    aura(s, *a)
    return s


def moss_blessing():
    s = _bless(15, EARTH_AURA)
    sp = new()
    m = sp.blob([[(11, 28), (12, 20), (16, 14), (24, 11), (32, 13), (37, 20), (37, 28)]], *STONE, hd=2, ld=2)   # a stone ...
    mo = sp.mask([E(17, 15.4, 5.4, 3.6), E(24, 12.4, 6.6, 3.6), E(31, 15, 5.4, 3.6), E(14, 20, 2.4, 3), E(34.6, 20, 2.4, 3.6),
                  E(22, 16, 2.6, 2.4), E(28, 17, 2, 2.2)])
    for x, y in m & mo:                                                                 # ... with moss draped over it
        sp.img.p[y][x] = col(MOSS[1] if (x * 3 + y) % 7 == 0 else MOSS[2] if (x + y * 2) % 9 == 0 else MOSS[0])
    for a_, b_ in (((26, 20), (24, 24)), ((24, 24), (26, 27)), ((17, 22), (19, 26))):
        line(sp, a_, b_, STONE[2])
    sp.blob([E(24, 28, 12, 1.4)], *MOSS)
    sp.outline(OUT)
    sp.onto(s, 0, 0)
    lv = new()
    leaf(lv, 24, 11, 100, 6, 1.6)
    leaf(lv, 24, 11, 50, 4, 1.2)
    lv.outline(OUT)
    lv.onto(s, 0, 0)
    return s


def mud_blessing():
    s = _bless(16, SAND_AURA)
    sp = new()
    sp.blob([star(24, 21, 7, 10, 5.4, rot=-math.pi / 2 + .2, ky=.7)], *MUD, hd=1, ld=2)   # a splash of mud
    sp.blob([E(24, 21, 6, 3.6)], *MUD)
    for x, y, r in ((14, 10, 1.8), (33, 8, 2.2), (24, 6, 1.6), (37, 15, 1.4), (11, 16, 1.4)):
        sp.blob([E(x, y, r, r)], *MUD)
    sp.outline(OUT)
    for x, y in ((21, 19), (22, 19), (13, 9), (32, 7)):
        pt(sp, x, y, '#b8946a')
    sp.onto(s, 0, 0)
    return s


def rubble_blessing():
    s = _bless(17, STONE_AURA)
    sp = new()
    for (x, y, rx, ry), c in (((17, 26, 5.4, 3.6), GRANITE), ((31, 26, 5.6, 3.8), STONE), ((24, 27, 4.6, 3.2), STONE),
                              ((20, 20, 4.6, 3.4), STONE), ((28.6, 20, 4.4, 3.2), GRANITE), ((24, 14, 4.4, 3.4), STONE)):
        sp.blob([E(x, y, rx, ry)], *c, hd=1, ld=2)                                     # a pile of rocks
    sp.outline(OUT)
    for a, b in (((23, 12), (25, 15)), ((30, 24), (32, 27)), ((17, 24), (18, 27))):
        line(sp, a, b, STONE[2])
    sp.onto(s, 0, 0)
    for x, y in ((14, 8), (35, 9), (38, 14)):                                           # bits flying
        s.put(x, y, hx('#c6c2cc'))
        s.put(x + 1, y, hx('#5f5a68'))
    return s


def _tree(sp, x, base, h, r, c=LEAF):
    sp.blob([[(x - 1.2, base), (x + 1.2, base), (x + .8, base - h * .6), (x - .8, base - h * .6)]], *WOOD)
    sp.blob([E(x, base - h * .7, r, r * .9), E(x - r * .6, base - h * .55, r * .7, r * .6), E(x + r * .6, base - h * .55, r * .7, r * .6)], *c, hd=1, ld=2)


def grove_blessing():
    s = _bless(18, EARTH_AURA)
    sp = new()
    sp.blob([E(24, 28.4, 13, 2.2)], *MOSS)
    _tree(sp, 15, 28, 13, 4.6, MOSS)
    _tree(sp, 33, 28, 13, 4.6, MOSS)
    _tree(sp, 24, 28, 19, 6, LEAF)
    sp.outline(OUT)
    sp.onto(s, 0, 0)
    flecks(s, ((20, 6, '#f4ffd0'), (29, 5, '#e8dc90'), (12, 12, '#a6ea7a')))
    return s


def oak_blessing():
    s = _bless(19, EARTH_AURA)
    sp = new()
    sp.blob([[(21, 29), (27, 29), (26, 21), (28, 17), (20, 17), (22, 21)]], *WOOD, hd=1, ld=2)   # trunk
    for a, b in (((21, 28), (16, 31)), ((27, 28), (32, 31))):
        thick(sp, [a, b], 1, WOOD)                                                     # roots
    sp.blob([E(24, 11, 9.4, 6), E(16, 14, 5, 4), E(32, 14, 5, 4), E(24, 6, 6, 3.6), E(19, 8, 4, 3), E(29, 8, 4, 3)], *LEAF, hd=2, ld=2)
    sp.outline(OUT)
    for x, y in ((18, 12), (29, 15), (24, 9)):
        pt(sp, x, y, LEAF[2])
    sp.onto(s, 0, 0)
    ac = new()
    for x, y in ((17, 18), (31, 18)):
        acorn(ac, x, y)
    ac.outline(OUT)
    ac.onto(s, 0, 0)
    return s


def tremor_blessing():
    s = _bless(20, SAND_AURA)
    sp = new()
    m = sp.blob([[(9, 21), (39, 21), (37, 28), (11, 28)]], *MUD, hd=1, ld=2)          # a slab of ground
    sp.blob([[(9, 21), (39, 21), (39, 22.6), (9, 22.6)]], *MOSS)
    sp.outline(OUT)
    for seg in (((14, 21), (17, 24), (15, 26), (18, 28)), ((24, 21), (22, 24), (26, 25), (24, 28)), ((33, 21), (31, 24), (34, 27))):
        for a, b in zip(seg, seg[1:]):
            line(sp, a, b, '#1f140e')                                                  # cracks
    sp.onto(s, 0, 0)
    up = new()
    for x, y, r in ((15, 15, 2), (24, 12, 2.4), (33, 15, 1.8)):                        # stones jumping up
        up.blob([E(x, y, r, r * .8)], *STONE)
    up.outline(OUT)
    up.onto(s, 0, 0)
    for x in (12, 13, 35, 36):                                                         # shaking lines
        s.put(x, 17, hx('#fff6d8'))
    return s


def bramble_blessing():
    s = _bless(21, EARTH_AURA)
    sp = new()
    for r in (9.4, 8.4, 7.6):                                                           # a ring of vine
        for a in range(0, 360, 2):
            pt(sp, 23.5 + r * math.cos(math.radians(a)), 17.5 + r * .95 * math.sin(math.radians(a)), VINE[0] if r > 8 else VINE[2])
    for a in range(10, 360, 40):                                                        # thorns
        ca, sa = math.cos(math.radians(a)), math.sin(math.radians(a))
        cb, sb = math.cos(math.radians(a + 14)), math.sin(math.radians(a + 14))
        sp.blob([[(23.5 + 9 * cb, 17.5 + 8.6 * sb), (23.5 + 13.4 * ca, 17.5 + 12.6 * sa), (23.5 + 9 * ca, 17.5 + 8.6 * sa)]], '#c8304a', '#ff7a8a', '#7a1a2a')
    for a in (60, 190, 310):                                                            # berries
        x, y = 23.5 + 8.6 * math.cos(math.radians(a)), 17.5 + 8.2 * math.sin(math.radians(a))
        sp.blob([E(x, y, 1.8, 1.8)], '#5a2a7a', '#9a5ac8', '#2a1040')
    for a in (130, 250, 0):
        leaf(sp, 23.5 + 8.6 * math.cos(math.radians(a)), 17.5 + 8.2 * math.sin(math.radians(a)), -a + 60, 4, 1.4)
    sp.outline(OUT)
    sp.onto(s, 0, 0)
    return s


def geode_blessing():
    s = _bless(22, STONE_AURA)
    sp = new()
    sp.blob([E(24, 18, 11, 9)], *STONE, hd=2, ld=2)                                     # the rock's shell
    sp.blob([E(24, 18, 8.4, 6.6)], '#2a1a3a')
    for a in range(0, 360, 30):                                                          # crystals growing inward
        ca, sa = math.cos(math.radians(a)), math.sin(math.radians(a))
        sp.blob([[(24 + 8.4 * ca - 1.6 * sa, 18 + 6.6 * sa + 1.4 * ca), (24 + 3 * ca, 18 + 2.4 * sa), (24 + 8.4 * ca + 1.6 * sa, 18 + 6.6 * sa - 1.4 * ca)]],
                *AMETHYST)
    sp.blob([E(24, 18, 1.6, 1.4)], '#f0d8ff', '#ffffff', '#b07ae8')
    sp.outline(OUT)
    pt(sp, 17, 12, '#ffffff')
    sp.onto(s, 0, 0)
    return s


def golem_blessing():
    s = _bless(23, STONE_AURA)
    sp = new()
    sp.blob([[(14, 9), (34, 9), (36, 14), (35, 27), (30, 31), (18, 31), (13, 27), (12, 14)]], *GRANITE, hd=2, ld=2)   # a stone head
    sp.blob([[(15, 14), (22, 13), (22, 15.6), (15, 16.6)], [(33, 14), (26, 13), (26, 15.6), (33, 16.6)]], GRANITE[2])  # the brow
    sp.blob([E(18.6, 19, 2.4, 1.8), E(29.4, 19, 2.4, 1.8)], RUNE, '#ffffff', '#3fae7a')                      # glowing eyes
    sp.blob([[(19, 25.6), (29, 25.6), (28, 27.6), (20, 27.6)]], '#2a2733')                                      # mouth
    sp.blob([E(21, 9, 6, 2), E(29, 8.6, 4, 1.8)], *MOSS)
    sp.outline(OUT)
    for a, b in (((31, 21), (33, 25)), ((16, 22), (15, 25))):
        line(sp, a, b, GRANITE[2])
    sp.onto(s, 0, 0)
    return s


def titan_blessing():
    s = _bless(24, RARE_AURA)
    sp = new()
    sp.blob([[(14, 14), (34, 14), (35, 24), (31, 30), (17, 30), (13, 24)]], *GRANITE, hd=2, ld=2)            # the fist
    for x in (16.4, 21.4, 26.4, 31.4):                                                                    # knuckles
        sp.blob([E(x, 13.6, 2.8, 3.2)], *GRANITE, hd=1, ld=1)
    sp.blob([[(13, 19), (25, 18), (26, 21.4), (14, 23)]], *STONE, hd=1, ld=1)                             # thumb across
    sp.outline(OUT)
    for x in (19, 24, 29):
        line(sp, (x, 12), (x, 16), GRANITE[2])
    line(sp, (28, 24), (31, 28), GRANITE[2])
    for a, b in (((30, 20), (32, 23)), ((18, 26), (21, 28))):
        line(sp, a, b, RUNE)
    sp.onto(s, 0, 0)
    for x, y in ((10, 10), (9, 14), (38, 10), (39, 14)):                                                  # impact lines
        s.put(x, y, hx('#ffffff'))
        s.put(x + (1 if x < 24 else -1), y, hx('#fff6c8'))
    sparkle(s, 24, 4, hx('#ffffff'), hx('#d8ff8a'))
    return s


def peak_blessing():
    s = _bless(25, RARE_AURA)
    sp = new()
    sp.blob([[(9, 29), (17, 16), (22, 21), (28, 8), (39, 29)]], *GRANITE, hd=1, ld=2)                     # two peaks
    sp.blob([[(28, 8), (32.4, 16), (30, 15), (28, 17), (25.6, 15), (24, 16)]], '#f4f8ff', '#ffffff', '#b8c4d8')   # snow
    sp.blob([[(17, 16), (19.6, 19), (17.6, 18.6), (15.4, 19.6)]], '#f4f8ff', '#ffffff', '#b8c4d8')
    sp.blob([E(24, 29, 15, 1.6)], *MOSS)
    sp.outline(OUT)
    line(sp, (28, 17), (31, 26), GRANITE[2])
    sp.onto(s, 0, 0)
    sparkle(s, 28, 4, hx('#ffffff'), hx('#ffd24a'))
    return s


def quartz_blessing():
    s = _bless(26, RARE_AURA)
    sp = new()
    sp.blob([E(24, 28, 11, 3)], *STONE)
    for x, y, deg, L, w in ((24, 28, 90, 20, 3.2), (17, 28, 120, 13, 2.6), (31, 28, 60, 14, 2.6), (20, 28, 105, 9, 2), (29, 28, 80, 10, 2)):
        ax = Axis(x, y, deg)                                                                              # pointed prisms
        sp.blob([ax.poly([(0, -w), (L * .8, -w), (L, 0), (L * .8, w), (0, w)])], '#f0e8f8', '#ffffff', '#b8a8d0')
        line(sp, ax.P(1, 0), ax.P(L * .8, 0), '#d8c8ec')
    sp.outline(OUT)
    sp.onto(s, 0, 0)
    sparkle(s, 31, 9, hx('#ffffff'), hx('#ffd8f0'))
    sparkle(s, 17, 13, hx('#ffffff'), hx('#d8ff8a'))
    return s


def rift_blessing():
    s = _bless(27, RARE_AURA)
    sp = new()
    sp.blob([[(7, 18), (41, 18), (39, 30), (9, 30)]], *MUD, hd=1, ld=2)                                    # ground ...
    sp.blob([[(7, 18), (41, 18), (41, 19.8), (7, 19.8)]], *MOSS)
    sp.blob([[(15, 18), (33, 18), (28.6, 22), (31.6, 25), (25.6, 30), (21, 25.4), (23.4, 22.4)]], '#120c10')     # ... split open
    sp.blob([[(20.6, 18), (27.4, 18), (24.8, 21.6), (27, 24.6), (25, 27.6), (24, 25), (25.4, 22.4)]], '#ffd24a', '#fff6c8', '#c8861e')   # glowing
    sp.outline(OUT)
    sp.onto(s, 0, 0)
    for i, (x, h) in enumerate(((22, 9), (24, 13), (26, 10), (20, 6), (28, 7))):                         # light rising from it
        for y in range(18 - h, 18):
            if (y + i) % 2 == 0:
                s.put(x, y, hx('#ffd24a' if y > 18 - h / 2 else '#fff6c8'))
    sparkle(s, 24, 3, hx('#ffffff'), hx('#d8ff8a'))
    return s


def verdant_blessing():
    s = _bless(28, RARE_AURA)
    sp = new()
    thick(sp, [(24, 30), (24, 17)], .8, MOSS)
    leaf(sp, 24, 26, 160, 10, 2.6)
    leaf(sp, 24, 23, 20, 10, 2.6)
    leaf(sp, 24, 29, 200, 8, 2.2, MOSS)
    leaf(sp, 24, 29, -20, 8, 2.2, MOSS)
    for a in range(0, 360, 60):                                                                           # the flower
        ca, sa = math.cos(math.radians(a)), math.sin(math.radians(a))
        sp.blob([E(24 + 4.2 * ca, 13 + 4 * sa, 2.8, 2.8)], '#ff9ac8', '#ffe0f0', '#c8507a')
    sp.blob([E(24, 13, 2.4, 2.4)], *GOLD)
    sp.outline(OUT)
    pt(sp, 23, 12, '#ffffff')
    sp.onto(s, 0, 0)
    flecks(s, ((14, 8, '#fff6c8'), (34, 7, '#ffe0f0'), (12, 20, '#a6ea7a'), (36, 22, '#e8dc90')))
    return s


CARDS = {f.__name__: f for f in (
    antler_knife, moss_boots, granite_maul, root_bracers, pine_shield, jade_sword, boulder_shield, stag_helm, thorn_bow,
    mountain_axe, golem_plate, geode_staff, oak_crown,
    moss_blessing, mud_blessing, rubble_blessing, grove_blessing, oak_blessing, tremor_blessing,
    bramble_blessing, geode_blessing, golem_blessing,
    titan_blessing, peak_blessing, quartz_blessing, rift_blessing, verdant_blessing)}
