#!/usr/bin/env python3
"""Draws a draft card picture that tools/art/draft.mjs was given by the Claude API.

    python3 tools/art/draft.py <element> <id> <file.py> <out name> [rarity] [kind] [WxH]

WxH: a bigger picture than the cards' 48x36 (a trial of bigger card pictures, e.g. 128x96). It is drawn
whole by the function, with no backdrop from scenes.py, and written 4 times its size (and 2 times as
<out name>-card.png); no frame and no count of the subject's pixels.

`file.py` holds one function, `def <id>():`, written the way the functions in creatures_<element>.py
are (or, for a kind of equipment or blessing, the ones in items.py), and it is run with that file's
names at hand (scenes, Sprite, hx, _pts, ...).
Written beside it: <out name>.png (the 48x36 picture, 8 times its size) and <out name>-card.png (in
a card frame, 6 times). One line on standard output says how much of the picture the creature covers.

The code comes from outside, so it is read before it is run: it may import nothing but math, and may
not touch files, the system or Python's own inner names. What does not pass is not run.
"""
import ast
import importlib
import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)

import build      # noqa: E402
import frames     # noqa: E402

BANNED = {'open', 'exec', 'eval', 'compile', '__import__', 'getattr', 'setattr', 'delattr', 'globals', 'locals', 'vars',
          'input', 'breakpoint', 'exit', 'quit', 'os', 'sys', 'subprocess', 'importlib', 'builtins', 'build', 'frames'}


def refuse(code, name):
    """Why this code may not be run, or '' if it may."""
    try:
        tree = ast.parse(code)
    except SyntaxError as e:
        return f'SyntaxError: {e.msg} (line {e.lineno})'
    for node in ast.walk(tree):
        if isinstance(node, ast.Import):
            if any(a.name != 'math' for a in node.names):
                return 'only "import math" is allowed: everything else is already there'
        elif isinstance(node, ast.ImportFrom):
            return 'no "from ... import": everything is already there'
        elif isinstance(node, ast.Name) and (node.id in BANNED or node.id.startswith('__')):
            return f'the name {node.id} may not be used'
        elif isinstance(node, ast.Attribute) and node.attr.startswith('__'):
            return f'the attribute {node.attr} may not be used'
        elif isinstance(node, (ast.Global, ast.Nonlocal, ast.With, ast.AsyncWith, ast.ClassDef, ast.Try, ast.Raise, ast.While)):
            return f'{type(node).__name__} is not needed for a drawing and is not allowed'
    if not any(isinstance(n, ast.FunctionDef) and n.name == name for n in tree.body):
        return f'there must be a function "def {name}():" at the top level'
    return ''


def main():
    if len(sys.argv) < 5:
        sys.exit(__doc__)
    element, cid, path, out = sys.argv[1:5]
    rarity = sys.argv[5] if len(sys.argv) > 5 else 'common'
    kind = sys.argv[6] if len(sys.argv) > 6 else 'creature'
    size = tuple(int(v) for v in sys.argv[7].split('x')) if len(sys.argv) > 7 else (48, 36)
    if element not in ('fire', 'water', 'earth', 'air'):
        sys.exit(f'no such element: {element}')
    with open(path, encoding='utf-8') as f:
        code = f.read()
    why = refuse(code, cid)
    if why:
        sys.exit(f'not run: {why}')
    names = dict(vars(importlib.import_module(f'creatures_{element}' if kind == 'creature' else 'treasures' if kind == 'treasure' else 'items')))
    names['math'] = math
    exec(compile(code, os.path.basename(path), 'exec'), names)     # noqa: S102 (read by refuse() above)
    if size != (48, 36):
        img = names[cid]()
        if (getattr(img, 'w', 0), getattr(img, 'h', 0)) != size or not img.opaque():
            sys.exit(f'the picture must be exactly {size[0]}x{size[1]} and fully opaque (it is {getattr(img, "w", "?")}x{getattr(img, "h", "?")})')
        img.save(out + '.png', 4)
        img.save(out + '-card.png', 2)
        print(f'a {size[0]}x{size[1]} picture')
        return
    img, _sil, subject = build.draw(cid, names[cid])
    own = sum(1 for row in subject for on in row if on)
    img.save(out + '.png', 8)
    build.framed(img, frames.frame(rarity)).save(out + '-card.png', 6)
    print(f'the {"creature" if kind == "creature" else "subject"} itself covers {own} of 1728 pixels ({round(own * 100 / 1728)}%)')


if __name__ == '__main__':
    main()
