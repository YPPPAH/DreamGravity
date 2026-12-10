"""The Market's window (js/ui/screens/market.js): its paper price tags and the plate a stack's count sits on.

Each is a 12x12 nine-slice (4 pixels a side), drawn with CSS border-image at 3 screen pixels to one:
  tag.png     the paper tag under a card: cut corners at the top, a dark outline, a lit top and a shaded foot
  tag-mine.png  the same in pale green: a card of the player's own
  plate.png   a small dark wooden plate: a stack's count ("x5"), and the chips of the search bar
"""
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
from px import Img, sheet

INK = '#4a2c18'


def tag(paper, lit, shade, edge):
    im = Img(12, 12)
    im.rect(0, 0, 11, 11, paper)
    for (x, y) in ((0, 0), (1, 0), (0, 1), (11, 0), (10, 0), (11, 1)):      # the cut corners
        im.clear(x, y)
    for x in range(2, 10):                                                 # the outline
        im.put(x, 0, INK)
        im.put(x, 11, INK)
    for y in range(2, 11):
        im.put(0, y, INK)
        im.put(11, y, INK)
    for (x, y) in ((1, 1), (10, 1), (0, 2), (11, 2)):
        im.put(x, y, INK)
    for x in range(2, 10):                                                 # lit under the top, shaded at the foot
        im.put(x, 1, lit)
    for x in range(1, 11):
        im.put(x, 10, shade)
        im.put(x, 9, edge)
    im.put(1, 11, INK)
    im.put(10, 11, INK)
    im.clear(0, 11)
    im.clear(11, 11)
    return im


def plate():
    im = Img(12, 12)
    im.rect(1, 1, 10, 10, '#6a4426')
    for x in range(1, 11):
        im.put(x, 1, '#b98a56')
        im.put(x, 10, '#3a2412')
    for y in range(2, 10):
        im.put(1, y, '#8a5a32')
        im.put(10, y, '#4a3020')
    for i in range(1, 11):
        im.put(i, 0, INK)
        im.put(i, 11, INK)
        im.put(0, i, INK)
        im.put(11, i, INK)
    return im


def build(root, sheets):
    out = os.path.join(root, 'assets', 'market')
    os.makedirs(out, exist_ok=True)
    made = {'tag': tag('#f6ecd8', '#ffffff', '#cfb994', '#e6d6b6'), 'tag-mine': tag('#dcefc4', '#f4ffe8', '#a8c890', '#c4e0a8'), 'plate': plate()}
    for name, im in made.items():
        im.save(os.path.join(out, f'{name}.png'))
    sheet(list(made.values()), 3, pad=4, labels=list(made)).save(os.path.join(sheets, 'market.png'), 6)
    return f'market: {len(made)} nine-slices'


if __name__ == '__main__':
    here = os.path.dirname(os.path.abspath(__file__))
    root = os.path.dirname(os.path.dirname(here))
    print(build(root, sys.argv[1] if len(sys.argv) > 1 else os.path.join(root, 'build', 'sheets')))
