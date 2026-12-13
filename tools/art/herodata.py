"""The player's character for the pictures: the layers of js/data/hero.js and the colours of js/data/looks.js, read
out of those files (they are the only place a hairstyle or a hat is drawn), and put together as js/ui/hero.js does.
Used for people who stand in the world's rooms, and for hats and capes on their stands (clothesshop.py)."""
import json
import os
import re

from px import Img

DATA = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'js', 'data')
FRAME = (20, 28)
LINE = '#1a1020'


def constants(name):
    """Every `export const NAME = {...};` or [...] of a data file that is plain data."""
    with open(os.path.join(DATA, name), encoding='utf-8') as f:
        src = f.read()
    src = re.sub(r'(?m)(^|\s)//.*$', '', re.sub(r'/\*.*?\*/', '', src, flags=re.S))
    out = {}
    for m in re.finditer(r'export const (\w+) = ([{\[].*?[}\]]);\n', src, flags=re.S):
        body = m.group(2).replace("'", '"')
        body = re.sub(r'([{,]\s*)([A-Za-z_]\w*)\s*:', r'\1"\2":', body)
        try:
            out[m.group(1)] = json.loads(re.sub(r',(\s*[}\]])', r'\1', body))
        except json.JSONDecodeError:
            pass                                            # (worked out in code, as looks.js BOOTS: not data)
    return out


HERO = constants('hero.js')
LOOKS = constants('looks.js')
_MORE = constants('hero-clothes.js')                        # (the shop's later clothes: hero.js puts them in with its own)
HERO['HATS'].update(_MORE['SHOP_HATS'])
HERO['CAPE_MARKS'].update(_MORE['SHOP_CAPE_MARKS'])
HERO['TOP_CUTS'].update(_MORE['SHOP_TOP_CUTS'])
HERO['ACC_ART'] = _MORE['ACC_ART']


def lay(im, layer, colours, down=0, cut=0):
    """One layer ([first row, ...rows of letters]) onto a picture."""
    first, *rows = layer
    for i, row in enumerate(rows):
        if first + i < cut:
            continue
        for x, ch in enumerate(row):
            if ch in colours:
                im.put(x, first + i + down, colours[ch])


def tones(letters, colours):
    return dict(zip(letters, colours))


def view_of(thing, view):
    return thing.get(view) or thing['every']


def hat_on(im, hat, view='down', down=0):
    h = HERO['HATS'][hat]
    lay(im, view_of(h, view), h['colours'], down)


def cape_on(im, cape, view, down=0):
    cloth = LOOKS['CLOTHS'].get(cape) or LOOKS['CAPES'][cape]['cloth']
    lay(im, HERO['CAPE'][view], {**tones('cCD', cloth), 'g': '#ffd24a'}, down)
    if cape in HERO['CAPE_MARKS']:
        lay(im, HERO['CAPE_MARKS'][cape][view], HERO['CAPE_MARKS'][cape]['colours'], down)


def top_colours(top, colours):
    """The colours a top is drawn in, plain or bought (js/data/looks.js TOPS), over `colours`."""
    cloth = LOOKS['CLOTHS'].get(top) or LOOKS['TOPS'][top]['cloth']
    own = HERO['TOP_CUTS'].get(top, {}).get('colours', {})
    # (as js/ui/hero.js: the trousers, boots and belt keep their own colours whatever the top's letters say; the rest are the top's)
    fixed = {k: v for k, v in colours.items() if k in 'pqfFGbg'}
    return {**colours, **tones('utT', cloth), **own, **fixed}


def hair_on(im, hair, hairc='brown', skin='light', view='down', down=0):
    """A hairstyle, as on a head."""
    style = HERO['HAIR'].get(hair) or HERO['HAIR']['bob']          # (the hood: the round hair's shape, in cloth: js/ui/hero.js)
    colours = LOOKS['CLOTHS']['teal'] if hair == 'hood' else LOOKS['HAIR_COLOURS'][hairc]
    locks = {**tones('hHd', colours), 'r': '#e0455a', 's': LOOKS['SKINS'][skin][0]}
    lay(im, style[view], locks, down)


def boot_colours(boots='leather'):
    """The colours of a pair of boots (js/data/looks.js bootCloth)."""
    cloth = ('#8a5a34', '#5f3b22', '#4a2f1c') if boots == 'leather' else LOOKS['CLOTHS'][boots[:-5]]
    return tones('fFG', cloth)


def acc_layer(acc, view, behind=False):
    """An accessory's layer for a view (or what it has behind everything), or None."""
    art = HERO['ACC_ART'].get(acc) if acc and acc != 'none' else None
    if not art:
        return None, None
    layers = art.get('behind', {}) if behind else art
    return layers.get(view) or layers.get('every'), art['colours']


def figure(hair='short', hairc='brown', skin='light', top='cream', pants='grey', cape=None, hat=None, view='down', legs='stand',
           boots='leather', face=None, neck=None, back=None):
    """Somebody standing, without the dark outline (world.outline puts it on), drawn in js/ui/hero.js's order."""
    im = Img(*FRAME)
    flesh = {**tones('sSo', LOOKS['SKINS'][skin]), 'e': LINE}
    cloth = LOOKS['CLOTHS']
    body = top_colours(top, {**flesh, 'p': cloth[pants][1], 'q': cloth[pants][2], **boot_colours(boots), 'b': '#6b4424', 'g': '#ffd24a'})
    style = HERO['HAIR'][hair]
    locks = {**tones('hHd', LOOKS['HAIR_COLOURS'][hairc]), 'r': '#e0455a', 's': flesh['s']}
    for acc in (back, neck, face):
        layer, colours = acc_layer(acc, view, True)
        if layer:
            lay(im, layer, colours)
    if view == 'down' and 'back' in style:
        lay(im, style['back'], locks)
    lay(im, (HERO['LEGS'].get(view) or HERO['LEGS']['down'])[legs], body)
    lay(im, (HERO['TOP_CUTS'].get(top) or HERO['TORSO'])[view], body)
    if cape:
        cape_on(im, cape, view)

    def front(acc):
        layer, colours = acc_layer(acc, view)
        if layer:
            lay(im, layer, colours)
    front(back)
    lay(im, HERO['HEAD'][view], flesh)
    front(neck)
    lay(im, style[view], locks, 0, HERO['HATS'][hat]['cut'] if hat else 0)
    front(face)
    if hat:
        hat_on(im, hat, view)
    return im
