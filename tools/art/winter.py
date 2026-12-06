"""Winter: the same pictures under snow. Shared by the outpost, the Forest and the world map.

A summer picture is turned into its winter one by its colours (grass becomes snow, water ice, a dirt path
trodden snow, leaves a colder green) and by snow lying on whatever has a top (roofs, crowns, lids, stones):
the first pixels of every column of a shape, under its outline. Nothing is drawn twice by hand.
"""
import colorsys

from px import Img, blend, hx, lcg

SNOW_L, SNOW, SNOW_D, SNOW_DD = '#ffffff', '#eef4fb', '#d3e0ef', '#adbfd8'
ICE_L, ICE, ICE_D = '#e4f6ff', '#b4def2', '#86bfdc'


def _hsv(c):
    r, g, b = c[0] / 255, c[1] / 255, c[2] / 255
    return colorsys.rgb_to_hsv(r, g, b)


def is_green(c):
    h, s, v = _hsv(c)
    return .17 <= h <= .45 and s > .22 and v > .12


def is_water(c):
    h, s, v = _hsv(c)
    return .5 <= h <= .6 and s > .35 and v > .45


def is_dirt(c):
    h, s, v = _hsv(c)
    return .05 <= h <= .14 and .22 < s < .62 and v > .45


def is_flower(c):
    h, s, v = _hsv(c)
    return (h > .85 or h < .03) and s > .3 and v > .75


def snow_of(c):
    """Snow, as light or dark as the colour it covers."""
    v = _hsv(c)[2]
    return hx(SNOW_L if v > .8 else SNOW if v > .62 else SNOW_D if v > .45 else SNOW_DD)


def ice_of(c):
    v = _hsv(c)[2]
    return hx(ICE_L if v > .82 else ICE if v > .65 else ICE_D)


def cold_leaf(c):
    """A leaf in winter: the same light, bluer and greyer."""
    h, s, v = _hsv(c)
    r, g, b = colorsys.hsv_to_rgb(min(.47, h + .06), s * .62, v * .9)
    return (round(r * 255), round(g * 255), round(b * 255), c[3])


def recolour(img, where=None, grass=True, leaves=True, water=True, dirt=True):
    """Grass to snow, leaves colder, water to ice, dirt to trodden snow. `where(x, y)`: only there.
    `grass='all'`: every green is snow, the darkest too (a floor with no leaves on it, the Forest's)."""
    out = img.copy()
    for y in range(img.h):
        for x in range(img.w):
            c = img.p[y][x]
            if not c[3] or (where and not where(x, y)):
                continue
            if water and is_water(c):
                out.p[y][x] = ice_of(c)
            elif grass and is_green(c) and (grass == 'all' or _hsv(c)[2] > .5):
                out.p[y][x] = snow_of(c)
            elif leaves and is_green(c):
                out.p[y][x] = cold_leaf(c)
            elif dirt and is_dirt(c):
                out.p[y][x] = blend(snow_of(c), blend(c, hx(SNOW_DD), .5), .5)      # trodden snow, the path still showing
            elif grass and is_flower(c):
                out.p[y][x] = snow_of(c)
    return out


def leaf_snow(img, where=None):
    """Grass of a lawn under snow, leaves colder: the dark greens are leaves, the light ones grass."""
    return recolour(img, where)


def caps(img, depth=3, where=None, dark=.24, above=None, rim=False):
    """Snow on every top: under the outline at the top of each shape, `depth` pixels (a little ragged, the
    same wherever the same picture is). `above(x)`: what lies over the picture's first row (a tile's last).
    `rim`: only under the picture's own outer edge (an outline with nothing over it), not under every dark
    line in it, such as the letters on a sign."""
    out = img.copy()
    for x in range(img.w):
        y = 0
        while y < img.h:
            c = img.p[y][x]
            over = img.p[y - 1][x] if y else (above(x) if above else (0, 0, 0, 0))
            # the top of a shape: a coloured pixel under nothing, or under the shape's dark outline
            top = c[3] and _hsv(c)[2] > dark and (not over[3] or _hsv(over)[2] <= dark)
            if top and rim and over[3]:
                higher = img.p[y - 2][x] if y > 1 else (0, 0, 0, 0)
                top = not higher[3]
            if top and (not where or where(x, y)):
                n = depth + (1 if (x * 7 + y * 13) % 10 < 3 else 0)
                for k in range(n):
                    if y + k < img.h and img.p[y + k][x][3] and _hsv(img.p[y + k][x])[2] > dark:
                        out.p[y + k][x] = hx(SNOW_L if k == 0 else SNOW if k < n - 1 else SNOW_D)
                y += n
            y += 1
    return out


def snowy(img, depth=2, where=None, dirt=False):
    """A thing standing in the snow: its leaves colder, water frozen, snow on its tops (2 pixels: it is
    small). `dirt`: its sand and earth are trodden snow too (for a floor; a roof's tiles stay as they are)."""
    return caps(recolour(img, where, grass=False, dirt=dirt), depth, where, rim=True)


def flakes(img, n, seed=3, where=None):
    """A few flakes lying on a picture (white dots), for texture."""
    rnd = lcg(seed)
    out = img.copy()
    for _ in range(n):
        x, y = int(next(rnd) * img.w), int(next(rnd) * img.h)
        if out.p[y][x][3] and (not where or where(x, y)):
            out.p[y][x] = hx(SNOW_L)
    return out
