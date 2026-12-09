"""Stdlib-only pixel toolkit: an RGBA image, a PNG writer and small drawing helpers.

Everything in tools/art draws on `Img` and saves at native size (one image pixel per art pixel).
The game scales the PNGs up in CSS with sharp pixels.
"""
import colorsys
import math
import os
import struct
import sys
import zlib

T = (0, 0, 0, 0)
D = '#1a1020'          # the outline colour used across the set


def hx(h, a=255):
    h = h.lstrip('#')
    return (int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16), a)


def col(c):
    return hx(c) if isinstance(c, str) else c


def pal(**kw):
    return {k: hx(v) for k, v in kw.items()}


def lum(c):
    return (0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2]) / 255


def hsv(h, s, v):
    r, g, b = colorsys.hsv_to_rgb(h % 1, s, v)
    return (round(r * 255), round(g * 255), round(b * 255), 255)


def blend(a, b, k):
    a, b = col(a), col(b)
    return tuple(round(a[i] * (1 - k) + b[i] * k) for i in range(3)) + (255,)


def lcg(seed):
    s = seed
    while True:
        s = (s * 1103515245 + 12345) & 0x7fffffff
        yield s / 0x7fffffff


def check(name, grid, w):
    for i, row in enumerate(grid):
        if len(row) != w:
            sys.exit(f"{name}: row {i} is {len(row)} wide, expected {w}: {row!r}")
    return grid


def mirror(half):
    return [r + r[::-1] for r in half]


class Img:
    def __init__(self, w, h, fill=T):
        self.w, self.h = w, h
        self.p = [[col(fill)] * w for _ in range(h)]

    def put(self, x, y, c):
        """Set a pixel; transparent colours and out-of-range positions are ignored."""
        c = col(c)
        if 0 <= x < self.w and 0 <= y < self.h and c[3]:
            self.p[y][x] = c

    def clear(self, x, y):
        if 0 <= x < self.w and 0 <= y < self.h:
            self.p[y][x] = T

    def get(self, x, y):
        return self.p[y][x] if 0 <= x < self.w and 0 <= y < self.h else T

    def rect(self, x0, y0, x1, y1, c):
        c = col(c)
        for y in range(y0, y1 + 1):
            for x in range(x0, x1 + 1):
                self.put(x, y, c)

    def blit(self, grid, pal_, ox, oy, scale=1, flip=False):
        for gy, row in enumerate(grid):
            for gx, ch in enumerate(row[::-1] if flip else row):
                if ch == '.':
                    continue
                for dy in range(scale):
                    for dx in range(scale):
                        self.put(ox + gx * scale + dx, oy + gy * scale + dy, pal_[ch])

    def paste(self, other, ox=0, oy=0):
        """Copy another image's opaque pixels on top of this one."""
        for y in range(other.h):
            for x in range(other.w):
                self.put(ox + x, oy + y, other.p[y][x])

    def copy(self):
        c = Img(self.w, self.h)
        c.p = [row[:] for row in self.p]
        return c

    def bands(self, stops):
        """Horizontal colour bands; the last row of each band is dithered into the next."""
        stops = [(y, col(c)) for y, c in stops]
        for i, (y0, c) in enumerate(stops):
            y1 = stops[i + 1][0] - 1 if i + 1 < len(stops) else self.h - 1
            for y in range(y0, y1 + 1):
                for x in range(self.w):
                    cc = c
                    if i + 1 < len(stops) and y == y1 and (x + y) % 2 == 0:
                        cc = stops[i + 1][1]
                    self.p[y][x] = cc

    def glow(self, cx, cy, rings, ry=1.0):
        """Concentric dithered rings: [(radius, colour)] from the centre outwards."""
        rings = [(r, col(c)) for r, c in rings]
        for y in range(self.h):
            for x in range(self.w):
                d = math.hypot(x - cx, (y - cy) / ry)
                for r, c in rings:
                    if d <= r or (d <= r + 2.5 and (x + y) % 2 == 0):
                        self.p[y][x] = c
                        break

    def disc(self, cx, cy, r, c, stripe_from=None, ry=None):
        c = col(c)
        ry = ry or r
        for y in range(self.h):
            if stripe_from is not None and y >= stripe_from and (y - stripe_from) % 3 == 2:
                continue
            for x in range(self.w):
                if ((x - cx) / r) ** 2 + ((y - cy) / ry) ** 2 <= 1:
                    self.p[y][x] = c

    def line(self, x0, y0, x1, y1, c):
        c = col(c)
        x0, y0, x1, y1 = round(x0), round(y0), round(x1), round(y1)
        dx, dy = abs(x1 - x0), -abs(y1 - y0)
        sx, sy = (1 if x0 < x1 else -1), (1 if y0 < y1 else -1)
        err = dx + dy
        while True:
            self.put(x0, y0, c)
            if x0 == x1 and y0 == y1:
                break
            e2 = 2 * err
            if e2 >= dy:
                err += dy
                x0 += sx
            if e2 <= dx:
                err += dx
                y0 += sy

    def dots(self, pts, c):
        for x, y in pts:
            self.put(x, y, c)

    def opaque(self):
        return all(p[3] == 255 for row in self.p for p in row)

    def save(self, path, scale=1):
        w, h = self.w * scale, self.h * scale
        raw = bytearray()
        for y in range(self.h):
            line = bytearray()
            for x in range(self.w):
                line += bytes(self.p[y][x]) * scale
            for _ in range(scale):
                raw += b'\x00' + line

        def chunk(tag, data):
            return (struct.pack('>I', len(data)) + tag + data
                    + struct.pack('>I', zlib.crc32(tag + data) & 0xffffffff))

        png = (b'\x89PNG\r\n\x1a\n'
               + chunk(b'IHDR', struct.pack('>IIBBBBB', w, h, 8, 6, 0, 0, 0))
               + chunk(b'IDAT', zlib.compress(bytes(raw), 9))
               + chunk(b'IEND', b''))
        os.makedirs(os.path.dirname(os.path.abspath(path)), exist_ok=True)
        with open(path, 'wb') as f:
            f.write(png)
        return path


def sparkle(img, x, y, core, arm):
    img.put(x, y, core)
    for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        img.put(x + dx, y + dy, arm)


# ------------------------------------------------------------ shared small bits
FIRE = pal(R='#8a1c2a', r='#e0402a', n='#f68a2c', y='#ffd24a', W='#fff6c8')

FLAME_ICON = check('flame icon', [
    "....r....",
    "...rr....",
    "...rnr...",
    "..rnnr...",
    "..rnnrr..",
    ".rnnynr.r",
    ".rnyynrrr",
    "rnnyyynnr",
    "rnyyWyynr",
    "rnyWWyynr",
    ".rnyyynr.",
    "..rrrrr..",
], 9)

SPARK = check('spark', ["..W..", "..W..", "WWWWW", "..W..", "..W.."], 5)

# A 3x5 label font for contact sheets.
_FONT = {
    'A': "010101111101101", 'B': "110101110101110", 'C': "011100100100011", 'D': "110101101101110",
    'E': "111100110100111", 'F': "111100110100100", 'G': "011100101101011", 'H': "101101111101101",
    'I': "111010010010111", 'J': "001001001101010", 'K': "101101110101101", 'L': "100100100100111",
    'M': "101111111101101", 'N': "110101101101101", 'O': "010101101101010", 'P': "110101110100100",
    'Q': "010101101110011", 'R': "110101110101101", 'S': "011100010001110", 'T': "111010010010010",
    'U': "101101101101111", 'V': "101101101101010", 'W': "101101111111101", 'X': "101101010101101",
    'Y': "101101010010010", 'Z': "111001010100111", '0': "111101101101111", '1': "010110010010111",
    '2': "110001010100111", '3': "110001010001110", '4': "101101111001001", '5': "111100110001110",
    '6': "011100110101010", '7': "111001010010010", '8': "010101010101010", '9': "010101011001110",
    '-': "000000111000000", '_': "000000000000111", ' ': "000000000000000", '.': "000000000000010",
}


def text(img, x, y, s, c='#ffffff'):
    c = col(c)
    for ch in s.upper():
        g = _FONT.get(ch, _FONT[' '])
        for i, bit in enumerate(g):
            if bit == '1':
                img.put(x + i % 3, y + i // 3, c)
        x += 4
    return x


def sheet(items, cols, pad=3, bg='#3a3f58', labels=None, cell=None):
    """Lay images out in a grid. `items` are Img; `labels` are optional short strings."""
    cw = cell[0] if cell else max(i.w for i in items)
    ch = cell[1] if cell else max(i.h for i in items)
    lh = 7 if labels else 0
    rows = (len(items) + cols - 1) // cols
    out = Img(pad + cols * (cw + pad), pad + rows * (ch + lh + pad), bg)
    for n, it in enumerate(items):
        x = pad + (n % cols) * (cw + pad)
        y = pad + (n // cols) * (ch + lh + pad)
        out.paste(it, x + (cw - it.w) // 2, y + (ch - it.h) // 2)
        if labels:
            text(out, x, y + ch + 1, labels[n][:cw // 4])
    return out


def load_png(path):
    """Reads an 8-bit RGB or RGBA PNG (no palette, not interlaced) into an Img: for pictures drawn elsewhere."""
    import struct
    import zlib
    data = open(path, 'rb').read()
    if data[:8] != b'\x89PNG\r\n\x1a\n':
        raise ValueError(f'{path}: not a PNG')
    i, idat, w, h, ct = 8, b'', 0, 0, 6
    while i < len(data):
        n = struct.unpack('>I', data[i:i + 4])[0]
        kind, body = data[i + 4:i + 8], data[i + 8:i + 8 + n]
        i += 12 + n
        if kind == b'IHDR':
            w, h, depth, ct, _, _, lace = struct.unpack('>IIBBBBB', body)
            if depth != 8 or ct not in (2, 6) or lace:
                raise ValueError(f'{path}: only 8-bit RGB or RGBA, not interlaced')
        elif kind == b'IDAT':
            idat += body
    raw, bpp = zlib.decompress(idat), 4 if ct == 6 else 3
    stride, prev, pos = w * bpp, bytearray(w * bpp), 0
    im = Img(w, h)
    for y in range(h):
        f, line = raw[pos], bytearray(raw[pos + 1:pos + 1 + stride])
        pos += 1 + stride
        for x in range(stride):
            a = line[x - bpp] if x >= bpp else 0
            up, c = prev[x], (prev[x - bpp] if x >= bpp else 0)
            if f == 1:
                line[x] = (line[x] + a) & 255
            elif f == 2:
                line[x] = (line[x] + up) & 255
            elif f == 3:
                line[x] = (line[x] + (a + up) // 2) & 255
            elif f == 4:
                p = a + up - c
                pa, pb, pc = abs(p - a), abs(p - up), abs(p - c)
                line[x] = (line[x] + (a if pa <= pb and pa <= pc else up if pb <= pc else c)) & 255
        im.p[y] = [(line[x * bpp], line[x * bpp + 1], line[x * bpp + 2], line[x * bpp + 3] if bpp == 4 else 255) for x in range(w)]
        prev = line
    return im
