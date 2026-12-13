// Draws the pet shop's pets (js/data/pets.js): a sheet of every pose (across: PET_POSES) and view (down: PET_VIEWS) of one pet
// at one size, the dark outline round each, drawn once and kept; each pet in the world or the shop is a canvas of its own with
// that sheet on it (as the player's, js/ui/hero.js).
import { PETS, PET_FRAME, PET_VIEWS, PET_POSES } from '../data/pets.js';
import { h } from './dom.js';

const [W, H] = PET_FRAME;
const LINE = '#1a1020';
const sheets = new Map();

function sheetOf(id, size) {
    const key = `${id}.${size}`;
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
    }));
    sheets.set(key, canvas);
    return canvas;
}

/** A canvas with a pet's sheet on it ('baby' or 'grown'): shown one frame at a time by its place in a clip (css/pets.css). */
export function petSheet(id, size = 'baby') {
    return dressPet(h('canvas', { class: 'pix pet-sheet' }), id, size);
}
/** Puts another pet, or the same at another size, on a canvas made by petSheet. */
export function dressPet(canvas, id, size = 'baby') {
    const from = sheetOf(id, size);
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
