// Draws the pet shop's pets (js/data/pets.js): a sheet of every pose (across: PET_POSES) and view (down: PET_VIEWS) of one pet
// at one size, the dark outline round each, drawn once and kept; each pet in the world or the shop is a canvas of its own with
// that sheet on it (as the player's, js/ui/hero.js).
import { PETS, PET_FRAME, PET_VIEWS, PET_POSES } from '../data/pets.js';
import { h } from './dom.js';

const [W, H] = PET_FRAME;
const LINE = '#1a1020';
const sheets = new Map();

/** Each tag's colour (as the shop draws its tags: tools/art/petshop.py TAG_KINDS): the patch on a pet's chest. */
export const TAG_COLOURS = { coin: '#2f7f86', xp: '#7ad0ff', rare: '#4a86dc', auto: '#9fe07a', sell: '#f0a040', forage: '#6fc05a', dmg: '#e0455a', hp: '#ff8ab4' };
const darker = (hex) => `#${[1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * 0.6).toString(16).padStart(2, '0')).join('')}`;

/**
 * Where a frame's tag hangs (its chest), from the shape drawn: under the middle of the head seen from the front, towards
 * the front seen from the side; none from behind. @returns [x, y] or null
 */
function chestOf(rows, view) {
    if (view === 'up') return null;
    const xs = [], ys = [];
    rows.forEach((r, y) => [...r].forEach((c, x) => { if (c !== '.') { xs.push(x); ys.push(y); } }));
    if (!xs.length) return null;
    const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
    const y = y0 + Math.round((y1 - y0) * 0.72);
    const x = view === 'side' ? x0 + Math.round((x1 - x0) * 0.68) : Math.floor((x0 + x1) / 2);
    return rows[y]?.[x] !== '.' && rows[y + 1]?.[x] !== '.' ? [x, y] : null;
}

function sheetOf(id, size, tag = null) {
    const key = `${id}.${size}.${tag || ''}`;
    if (sheets.has(key)) return sheets.get(key);
    const p = PETS[id], canvas = document.createElement('canvas');
    canvas.width = W * PET_POSES.length;
    canvas.height = H * PET_VIEWS.length;
    const g = canvas.getContext('2d');
    PET_VIEWS.forEach((view, r) => PET_POSES.forEach((pose, c) => {
        const rows = p[size][view][pose];
        const at = (x, y) => (rows[y]?.[x] && rows[y][x] !== '.' ? p.colours[rows[y][x]] : null);
        for (let y = 0; y < H; y++) {
            for (let x = 0; x < W; x++) {
                const colour = at(x, y) || ((at(x - 1, y) || at(x + 1, y) || at(x, y - 1) || at(x, y + 1)) && LINE);
                if (colour) { g.fillStyle = colour; g.fillRect(c * W + x, r * H + y, 1, 1); }
            }
        }
        const chest = tag && TAG_COLOURS[tag] ? chestOf(rows, view) : null;          // (the tag on its collar: a patch of its colour)
        if (chest) {
            g.fillStyle = TAG_COLOURS[tag];
            g.fillRect(c * W + chest[0], r * H + chest[1], 1, 2);
            g.fillStyle = darker(TAG_COLOURS[tag]);
            g.fillRect(c * W + chest[0] + 1, r * H + chest[1], 1, 2);
            g.fillStyle = LINE;
            g.fillRect(c * W + chest[0], r * H + chest[1] + 2, 2, 1);
        }
    }));
    sheets.set(key, canvas);
    return canvas;
}

/** A canvas with a pet's sheet on it ('baby' or 'grown'): shown one frame at a time by its place in a clip (css/pets.css). */
export function petSheet(id, size = 'baby', tag = null) {
    return dressPet(h('canvas', { class: 'pix pet-sheet' }), id, size, tag);
}
/** Puts another pet, or the same at another size, on a canvas made by petSheet. */
export function dressPet(canvas, id, size = 'baby', tag = null) {
    const from = sheetOf(id, size, tag);
    canvas.width = from.width;
    canvas.height = from.height;
    canvas.getContext('2d').drawImage(from, 0, 0);
    canvas.dataset.pet = `${id}.${size}`;
    return canvas;
}

/** Shows one frame of a sheet in its clip: a pose of PET_POSES, a view of PET_VIEWS. */
export function petFrame(canvas, pose, view) {
    canvas.style.left = `${-PET_POSES.indexOf(pose) * 100}%`;
    canvas.style.top = `${-Math.max(0, PET_VIEWS.indexOf(view)) * 100}%`;
}

/** A still picture of a pet, standing, facing down (for a panel or the shop's words). */
export function petPicture(id, { size = 'baby', view = 'down', pose = 'stand' } = {}) {
    const c = petSheet(id, size);
    petFrame(c, pose, view);
    return h('span', { class: 'petpic', 'aria-hidden': 'true' }, c);
}
export const PET_SIZE = PET_FRAME;

// small marks over a pet, drawn as pixels (no font has them alike): a heart when patted, a bubble of dots when hungry
const MARKS = {
    heart: { colours: { o: LINE, r: '#ff5c7a', w: '#ffd0da' }, rows: ['.oo.oo.', 'orwrrro', 'orrrrro', '.orrro.', '..oro..', '...o...'] },
    hungry: { colours: { o: LINE, w: '#ffffff', d: '#1a1020' }, rows: ['.ooooooooo.', 'owwwwwwwwwo', 'owdwwdwwdwo', 'owwwwwwwwwo', '.ooowwoooo.', '...owo.....', '....o......'] },
};
const markUrls = {};
/** A mark's picture (a data URL) and its size in pixels: [url, w, h]. */
export function petMark(kind) {
    const m = MARKS[kind];
    if (!markUrls[kind]) {
        const c = document.createElement('canvas');
        c.width = m.rows[0].length;
        c.height = m.rows.length;
        const g = c.getContext('2d');
        m.rows.forEach((row, y) => [...row].forEach((ch, x) => { if (m.colours[ch]) { g.fillStyle = m.colours[ch]; g.fillRect(x, y, 1, 1); } }));
        markUrls[kind] = c.toDataURL();
    }
    return [markUrls[kind], m.rows[0].length, m.rows.length];
}
