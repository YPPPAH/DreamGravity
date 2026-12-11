"""Lamp posts along the paths people walk: one every so often, now on one side of the way, now on the other,
never on it, never in the way of anything. At night each is a light (js/ui/night.js: 'lantern').

    spots = lamps.along(PATH, every=70, off=14)        # where their feet could be
    lamps.add(props, places, spots, ok, 'lantern')      # those with room, as props (the same both seasons)
"""
import math

from world import lantern

FOOT = (6, 30)          # where the post meets the ground, in its own picture (14 x 32: world.lantern)


def at_foot(foot, flipped=False):
    """The top left of a lamp post whose foot is at `foot` (`flipped`: the picture mirrored)."""
    return (foot[0] - (13 - FOOT[0] - 1 if flipped else FOOT[0]), foot[1] - FOOT[1])


def along(pts, every=70, off=14, phase=.5, start_side=1):
    """Points beside a path (a polyline): every `every` pixels along it, starting `phase` of the way into
    the first stretch, `off` pixels to the side, the sides taking turns. [(x, y)]."""
    out, side, need = [], start_side, every * phase
    for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
        seg = math.hypot(x1 - x0, y1 - y0)
        if not seg:
            continue
        t = need
        while t <= seg:
            k = t / seg
            nx, ny = -(y1 - y0) / seg, (x1 - x0) / seg          # across the way
            out.append((round(x0 + (x1 - x0) * k + nx * off * side), round(y0 + (y1 - y0) * k + ny * off * side)))
            side = -side
            t += every
        need = t - seg
    return out


def box_of(t, pad=0):
    return (t['at'][0] - pad, t['at'][1] - pad, t['at'][0] + t['size'][0] + pad, t['at'][1] + t['size'][1] + pad)


def foot_of(t, pad=0):
    """Where a prop stands: the bottom of its picture (a tree's crown may hang over a lamp, its trunk not)."""
    x0, _, x1, y1 = box_of(t, pad)
    if t['sprite'].startswith(('tree-', 'fir-', 'edgetree')):
        cx = (x0 + x1) // 2
        x0, x1 = cx - 6 - pad, cx + 6 + pad
    return (x0, y1 - 8 - 2 * pad, x1, y1)


def _hits(a, b):
    return a[0] < b[2] and b[0] < a[2] and a[1] < b[3] and b[1] < a[3]


_memo = {}


def add(key, props, places, spots, ok, sprite='lantern', img=None, pad=4, spacing=24):
    """Lamps at those of `spots` (where their feet are) whose post has room: `ok(x, y)` for its foot, and
    no place or prop within `pad` of the post. The choice is made once for `key` (the summer scene), so
    both seasons have the same lamps. Returns how many were set up."""
    img = img or lantern()
    things = list(places.values()) + props
    if key not in _memo:
        chosen = []
        for x, y in spots:
            at = (x - FOOT[0], y - FOOT[1])
            post = (at[0], at[1], at[0] + img.w, at[1] + img.h)
            foot = (at[0] - 2, y - 3, at[0] + img.w + 2, y + 4)
            if not ok(x, y) or any(_hits(post, box_of(p, pad)) for p in places.values()) or any(_hits(foot, foot_of(t, pad)) for t in things):
                continue
            if any(abs(x - cx) < spacing and abs(y - cy) < spacing for cx, cy in chosen):
                continue
            chosen.append((x, y))
        _memo[key] = chosen
    for x, y in _memo[key]:
        at = (x - FOOT[0], y - FOOT[1])
        props.append({'sprite': sprite, 'img': img, 'at': at, 'size': (img.w, img.h), 'base': at[1] + img.h - 1})
    return len(_memo[key])


def clear_of(lines, half):
    """`f(x, y)`: true where the point is more than `half` pixels from every path (polylines)."""
    segs = [(a, b) for line in lines for a, b in zip(line, line[1:])]

    def far(x, y):
        for (x0, y0), (x1, y1) in segs:
            vx, vy = x1 - x0, y1 - y0
            t = max(0, min(1, ((x - x0) * vx + (y - y0) * vy) / ((vx * vx + vy * vy) or 1)))
            if math.hypot(x - x0 - t * vx, y - y0 - t * vy) <= half:
                return False
        return True
    return far
