#!/usr/bin/env python3
"""Draws single card pictures to look at while working on them.

    python3 tools/art/preview.py coal_scorpion lava_snail     # those cards
    python3 tools/art/preview.py --with ember_fox,sun_lion coal_scorpion    # ... next to finished ones

Writes into build/preview/ (ignored by git):
    <id>.png        the 48x36 picture, 8 times its size
    <id>-card.png   the picture in a card frame, 6 times its size, as it sits in the game
    <id>-sil.png    its silhouette (what the index shows of a card not found yet), 4 times its size
    sheet-<first id>.png   every card asked for (and those after --with) side by side, in frames, 4 times
Nothing under assets/ is touched: python3 tools/art/build.py does that, for all cards at once.
A card file that does not load (somebody is in the middle of changing it) is skipped unless a card
asked for lives in it.
"""
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)

import build      # noqa: E402
import frames     # noqa: E402
from px import sheet  # noqa: E402

OUT = os.path.join(build.ROOT, 'build', 'preview')


def main():
    args = sys.argv[1:]
    beside = []
    if '--with' in args:
        i = args.index('--with')
        beside = [c for c in args[i + 1].split(',') if c]
        del args[i:i + 2]
    if not args:
        sys.exit(__doc__)
    broken = {}
    cards = build.all_cards(broken)
    unknown = [c for c in args + beside if c not in cards]
    if unknown:
        for name, e in broken.items():
            print(f'{name}.py does not load: {type(e).__name__}: {e}', file=sys.stderr)
        sys.exit(f'no drawing function for {unknown}: add it to CARDS at the end of its file')
    os.makedirs(OUT, exist_ok=True)
    frame = frames.frame('common')
    shown = []
    for cid in beside + args:
        img, sil, subject = build.draw(cid, cards[cid])
        card = build.framed(img, frame)
        shown.append(card)
        if cid in args:
            img.save(os.path.join(OUT, f'{cid}.png'), 8)
            card.save(os.path.join(OUT, f'{cid}-card.png'), 6)
            sil.save(os.path.join(OUT, f'{cid}-sil.png'), 4)
            own = sum(1 for row in subject for on in row if on)
            print(f'{cid}: ok, the creature itself covers {own} of 1728 pixels')
    name = f'sheet-{args[0]}.png'
    sheet(shown, min(len(shown), 6), labels=beside + args).save(os.path.join(OUT, name), 4)
    print(f'written to {OUT} (all of them side by side: {name})')


if __name__ == '__main__':
    main()
