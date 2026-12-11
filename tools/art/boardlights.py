"""A reading lamp over each leaderboard, so it can be read (and looks kept up): on the Plaza's Leaderboards and
the Lake's and the River's fishing leaderboards a small gooseneck lamp on the frame's top right corner (their
trophy is in the middle), its green shade bent over the board; on the casino's board a brass picture light across
its top. The bulbs are lit; at night they light the board (js/ui/night.js LIGHTS: board, fishboard, leaders).

    img = boardlights.gooseneck(img, top)     # top: the frame's top row (the pole stands on it, at x 26)
    img, lift = boardlights.picture_light(img) # the picture taller by `lift` rows over the frame
"""
from px import Img, blend
from world import outline, paint, rect

SHADE, SHADE_L, SHADE_D = '#2f6a44', '#5aa070', '#1f4a30'
POLE, POLE_L = '#4a4a5a', '#7a7a8c'
BRASS, BRASS_L, BRASS_D = '#c9a24e', '#ffe08a', '#8a6a20'
BULB = '#fff1a8'


def gooseneck(img, top):
    """The lamp on the frame's top right corner: a thin pole up from the frame at x 26, bent over to the left at
    the top into a green shade (x 21..25), its bulb lit under it; where its light falls on the board, a warm patch."""
    out = img.copy()
    # (the light on the board first: the pixels under the lamp a little warmer, fading away from it)
    for y in range(top + 1, min(img.h, top + 16)):
        for x in range(img.w):
            c = out.get(x, y)
            d = ((x - 23) / 9) ** 2 + ((y - top) / 15) ** 2
            if c[3] and d < 1 and sum(c[:3]) > 120:      # (not the outline)
                out.put(x, y, blend(c, BULB, .28 * (1 - d)))
    lamp = Img(img.w, img.h)
    paint(lamp, rect(26, 2, 26, top - 1), POLE)
    paint(lamp, rect(25, 1, 26, 1), POLE_L)
    paint(lamp, rect(22, 1, 24, 1), SHADE_L)
    paint(lamp, rect(21, 2, 25, 2), SHADE)
    paint(lamp, rect(21, 3, 25, 3), SHADE_D)
    paint(lamp, rect(22, 4, 24, 4), BULB)
    out.paste(outline(lamp))
    paint(out, rect(22, 4, 24, 4), BULB)            # (the bulb unoutlined below: it shines)
    return out


def picture_light(img):
    """A brass picture light over the frame's top: a short arm up from its middle and a long hood, its bulbs lit
    along its underside. @returns the picture with 5 rows more above, and that 5."""
    lift = 5
    out = Img(img.w, img.h + lift)
    out.paste(img, 0, lift)
    cx = img.w // 2
    lamp = Img(out.w, out.h)
    paint(lamp, rect(cx - 1, 3, cx, lift), BRASS_D)                   # the arm, on the frame
    paint(lamp, rect(cx - 9, 1, cx + 8, 1), BRASS_L)                  # the hood
    paint(lamp, rect(cx - 10, 2, cx + 9, 2), BRASS)
    paint(lamp, rect(cx - 8, 3, cx + 7, 3), BULB)
    out.paste(outline(lamp))
    paint(out, rect(cx - 8, 3, cx + 7, 3), BULB)
    return out, lift


def eave_light(img, y, x0, x1):
    """A brass light hung under a roof's eave (the fish logs'): its hood on row `y`, x0..x1, its bulbs lit on the
    row under it, and the board below warmed where its light falls."""
    out = img.copy()
    cx = (x0 + x1) / 2
    for yy in range(y + 2, min(img.h, y + 14)):
        for x in range(img.w):
            c = out.get(x, yy)
            d = ((x - cx) / ((x1 - x0) / 2 + 3)) ** 2 + ((yy - y) / 13) ** 2
            if c[3] and d < 1 and sum(c[:3]) > 120:      # (not the outline)
                out.put(x, yy, blend(c, BULB, .3 * (1 - d)))
    paint(out, rect(x0 - 1, y, x1 + 1, y), BRASS_D)
    paint(out, rect(x0, y, x1, y), BRASS)
    paint(out, rect(x0 + 1, y, x1 - 1, y), BRASS_L)
    paint(out, rect(x0 + 1, y + 1, x1 - 1, y + 1), BULB)
    return out
