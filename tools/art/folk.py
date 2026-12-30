"""The marks over the townsfolk's names (js/ui/folk.js): what each has for the player, or how they feel.

Drawn small (7 x 9), on nothing: the page puts each in a cream speech bubble over the name, as a player's moment's
(css/folk.css), at twice its size. 'ask' a gold "!" (they want something), 'quest' a blue "?" (a small task), 'done' a
green tick (helped today: in their window's list of the day); the moods of those who only live in the town: 'note' (a
song), 'heart', 'zzz' (the night guard, sleepy).

build() writes them into assets/folk/.
"""
import os

from px import Img
from world import paint, rect

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))

W, H = 7, 9


def glyph(pts, c, d):
    """A glyph in colour `c`, a darker `d` down its right side and under it (light from the top left)."""
    im = Img(W, H)
    paint(im, pts, c)
    paint(im, {(x, y) for x, y in pts if (x + 1, y) not in pts or (x, y + 1) not in pts}, d)
    paint(im, {(x, y) for x, y in pts if (x - 1, y) not in pts and (x, y - 1) not in pts}, c)
    return im


def marks():
    gold, gold_d = '#f0b028', '#a8640e'
    blue, blue_d = '#3f86d8', '#1f4f94'
    out = {
        'ask': glyph(rect(2, 0, 4, 5) - {(2, 5), (4, 5)} | rect(2, 7, 4, 8), gold, gold_d),
        'quest': glyph(rect(1, 0, 5, 1) | rect(4, 2, 5, 3) | rect(3, 4, 4, 4) | rect(2, 4, 3, 5) | {(1, 2)} | rect(2, 7, 3, 8), blue, blue_d),
        'done': glyph({(0, 4), (1, 5), (2, 6), (3, 5), (4, 4), (5, 3), (6, 2), (0, 5), (1, 6), (2, 7), (3, 6), (4, 5), (5, 4), (6, 3)}, '#4aa85a', '#2a6a36'),
        'note': glyph(rect(4, 0, 4, 6) | {(5, 0), (6, 1), (5, 1)} | rect(1, 5, 3, 7) | rect(2, 4, 3, 8) - {(1, 7)}, '#8a5ad0', '#583090'),
        'heart': glyph(rect(0, 2, 6, 4) | rect(1, 1, 2, 1) | rect(4, 1, 5, 1) | rect(1, 5, 5, 5) | rect(2, 6, 4, 6) | {(3, 7)}, '#e8506a', '#a02a40'),
        'zzz': glyph(rect(2, 0, 6, 0) | {(5, 1), (4, 2)} | rect(3, 3, 6, 3) | rect(0, 5, 3, 5) | {(2, 6)} | {(1, 7)} | rect(0, 8, 3, 8), '#7a86c0', '#4a5288'),
    }
    return out


def build(root, sheets):
    out_dir = os.path.join(root, 'assets', 'folk')
    os.makedirs(out_dir, exist_ok=True)
    pics = marks()
    for name, img in pics.items():
        img.save(os.path.join(out_dir, f'mark-{name}.png'))
    for name in os.listdir(out_dir):
        if name.endswith('.png') and name[5:-4] not in pics:
            os.remove(os.path.join(out_dir, name))
    from px import sheet
    sheet(list(pics.values()), 6, pad=3, bg='#fff1c8', labels=list(pics)).save(os.path.join(sheets, 'folk-marks.png'), 8)
    return f'folk: {len(pics)} marks'


if __name__ == '__main__':
    sheets = os.path.join(ROOT, 'build', 'sheets')
    os.makedirs(sheets, exist_ok=True)
    print(build(ROOT, sheets))
