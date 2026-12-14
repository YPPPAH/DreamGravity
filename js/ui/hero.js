// Draws the player's character: the layers of js/data/hero.js in the colours of a look (js/data/looks.js),
// with the dark outline round the whole. A sheet is every frame of one outfit, drawn once and kept; each
// picture of somebody is a canvas of its own with that sheet on it (nothing is ever read back from a canvas,
// which some browsers do not allow). An outfit's word is a look, and "-<hat>" after it with that hat on.
import { HERO, HEAD, TORSO, LEGS, CAPE, CAPE_MARKS, HAIR, HATS, TOP_CUTS } from '../data/hero.js';
import { ACC_ART } from '../data/hero-clothes.js';
import { JEWEL_ART } from '../data/hero-jewels.js';
import { HAIR_COLOURS, SKINS, CLOTHS, capeCloth, topCloth, bootCloth } from '../data/looks.js';
import { readLook, PLAIN_LOOK } from '../game/profile.js';
import { h } from './dom.js';

const [W, H] = HERO.frame;
const LINE = '#1a1020';
const KEEP = 120;                               // sheets kept (a look tried on and left makes room in the end)
const sheets = new Map();
const tones = (letters, list) => Object.fromEntries([...letters].map((c, i) => [c, list[i]]));

/** The outfit's word: a look, and the hat on it. */
export const wearing = (look, hat) => (hat && HATS[hat] ? `${look}-${hat}` : look);

/** A layer with some of its rows (frame rows, `again`, one entry for each time) drawn twice: for a tall body. */
function stretch([from, ...rows], again) {
    const out = [from + again.filter((y) => y < from).length];
    rows.forEach((row, i) => { out.push(row); for (const y of again) if (y === from + i) out.push(row); });
    return out;
}

/**
 * One frame's pixels: rows of colours (undefined: nothing there). Drawn in this order: what the accessories have behind
 * everything, the hair's back, legs, top, cape, a back accessory, the head, a neck accessory, the hair, a face accessory, a
 * jewel, the hat.
 */
function figure({ hair, hairc, skin, top, pants, cape, boots, face, neck, back, jewel, body }, hat, view, legs, dip) {
    const px = Array.from({ length: H }, () => []);
    const [padX, padY] = HERO.pad;
    const lay = ([from, ...rows], colours, down, cut = 0) => rows.forEach((row, i) => {
        const y = from + i + down + padY;
        if (from + i < cut || y >= H) return;
        for (let x = 0; x < row.length; x++) if (colours[row[x]]) px[y][x + padX] = colours[row[x]];
    });
    const trousers = CLOTHS[pants];
    const flesh = { ...tones('sSo', SKINS[skin]), e: LINE };
    const clothes = { ...flesh, ...tones('utT', topCloth(top)), ...TOP_CUTS[top]?.colours, p: trousers[1], q: trousers[2], ...tones('fFG', bootCloth(boots || 'leather')), b: '#6b4424', g: '#ffd24a' };
    const style = HAIR[hair] || HAIR.bob;       // (the hood: the round hair's shape, in the cape's colour)
    const locks = { ...tones('hHd', hair === 'hood' ? capeCloth(cape) || topCloth(top) : HAIR_COLOURS[hairc]), r: '#e0455a', s: flesh.s };
    const cut = hat ? hat.cut : 0;
    const tall = body === 'tall';
    const S = HERO.stretch, up = dip + (tall ? 0 : HERO.lift);           // (where the body above the legs is drawn)
    const long = (layer, again) => (tall ? stretch(layer, again) : layer);
    const acc = (id, layers = ACC_ART[id]) => layers && (layers[view] || layers.every);          // (an accessory's layer for this view)
    const worn = { face, neck, back };
    for (const place of ['back', 'neck', 'face']) {
        const art = ACC_ART[worn[place]];
        const behind = art && acc(worn[place], art.behind);
        if (behind) lay(place === 'face' ? behind : long(behind, S.cape), art.colours, up);
    }
    const front = (place, again) => { const art = ACC_ART[worn[place]], layer = art && acc(worn[place]); if (layer) lay(again ? long(layer, again) : layer, art.colours, up); };
    if (view === 'down' && style.back) lay(style.back, locks, up);
    lay(long((LEGS[view] || LEGS.down)[legs], S.legs), clothes, HERO.lift - (tall ? S.legs.length : 0));
    lay(long((TOP_CUTS[top] || TORSO)[view], S.body), clothes, up);
    if (capeCloth(cape)) lay(long(CAPE[view], S.cape), { ...tones('cCD', capeCloth(cape)), g: '#ffd24a' }, up);
    if (CAPE_MARKS[cape]) lay(long(CAPE_MARKS[cape][view], S.cape), CAPE_MARKS[cape].colours, up);
    front('back', S.cape);
    lay(HEAD[view], flesh, up);
    front('neck', S.body);
    lay(style[view], locks, up, cut);
    front('face');
    const gem = JEWEL_ART[jewel], gemLayer = gem && (gem[view] || gem.every);          // (a piece of the jeweler's: js/data/hero-jewels.js)
    if (gemLayer) lay(gem.body ? long(gemLayer, S.body) : gemLayer, gem.colours, up);
    if (hat) lay(hat[view], hat.colours, up);
    return px;
}

/** The sheet of an outfit: HERO.steps across, HERO.rows down. */
function sheetOf(outfit) {
    const kept = sheets.get(outfit);
    if (kept) { sheets.delete(outfit); sheets.set(outfit, kept); return kept; }          // (the last used stay longest)
    const [look, hatId] = outfit.split('-');
    const parts = readLook(look) || readLook(PLAIN_LOOK);
    const canvas = document.createElement('canvas');
    canvas.width = W * HERO.steps.length;
    canvas.height = H * HERO.rows.length;
    const g = canvas.getContext('2d');
    HERO.rows.forEach((view, r) => HERO.steps.forEach(([legs, dip], c) => {
        const px = figure(parts, HATS[hatId], view, legs, dip);
        for (let y = 0; y < H; y++) {
            for (let x = 0; x < W; x++) {
                const colour = px[y][x] || ((px[y][x - 1] || px[y][x + 1] || px[y - 1]?.[x] || px[y + 1]?.[x]) && LINE);
                if (colour) { g.fillStyle = colour; g.fillRect(c * W + x, r * H + y, 1, 1); }
            }
        }
    }));
    sheets.set(outfit, canvas);
    if (sheets.size > KEEP) sheets.delete(sheets.keys().next().value);
    return canvas;
}

/** Puts an outfit on a canvas made by heroSheet. */
export function dressSheet(canvas, outfit) {
    const from = sheetOf(outfit);
    canvas.width = from.width;                  // (which also clears it)
    canvas.height = from.height;
    canvas.getContext('2d').drawImage(from, 0, 0);
    canvas.dataset.look = outfit;
    return canvas;
}

/** A canvas with every frame of an outfit: js/ui/world.js shows one at a time. */
export const heroSheet = (outfit) => dressSheet(h('canvas', { class: 'pix actor-sheet' }), outfit);

/** The sizes the styles of a figure go by (css/world.css). */
export const HERO_VARS = { '--fw': W, '--fh': H, '--cols': HERO.steps.length, '--rows': HERO.rows.length };

/** Whether an outfit's body is the tall one. */
export const isTall = (outfit) => readLook(String(outfit).split('-')[0])?.body === 'tall';

/**
 * The character standing, for menus; `--s` in CSS is its scale. `view`: 'down', 'up' or 'side'; `walk`: walking.
 * (The empty rows over a body of the usual height are left out, so the head is as high in the picture whatever the body.)
 */
export function heroPicture(outfit, { view = 'down', walk = false } = {}) {
    return h('span', { class: `heropic ${walk ? 'is-walking' : ''}`.trim(), 'aria-hidden': 'true', data: { view }, style: { ...HERO_VARS, '--row': HERO.rows.indexOf(view), '--cut': isTall(outfit) ? 0 : HERO.lift } },
        h('span', { class: 'heropic-in' }, heroSheet(outfit)));
}
