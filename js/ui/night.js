// Night on the maps outdoors (js/game/night.js says when): two layers over the world.
//   dark   multiplies the world by a deep blue, with pools of light cut into it: warm round what burns
//          or shines (campfires, lanterns, torches, the forge's glow, lit windows), and of their own
//          colour round each bulb of a string of Christmas lights
//   lit    drawn as it is over that: the windows' panes lit warm, and the bulbs at their full colour,
//          in two layers that take turns (the strings twinkle); who stands in front of a lit thing is cut
//          out of them (cover), as these layers are over everything
//   glow   over all, lightening: the flames' own light, flickering (campfires, torches, the forge)
// The lights named below are placed by hand; the windows and the bulbs are found in the pictures by
// their colours (tools/art/: the glass and lit panes of the buildings, BULBS and the advent tree's).

/** A time of day on the player's own clock, '21:00'. */
export const clockAt = (t) => new Date(t).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

const DARK = '#4b58a3';             // what the world is multiplied by at night: a deep blue, about half as bright
// the pictures that give light, by their name (without -winter, -snow, -r): where in the picture the
// light is (parts of its width and height) and how far it reaches (art pixels)
const LIGHTS = {
    campfire: { x: 0.5, y: 0.6, r: 52 },
    forgeglow: { x: 0.5, y: 0.5, r: 34 },
    forge: { x: 0.5, y: 0.62, r: 26 },            // the fire in its mouth
    lantern: { x: 0.5, y: 0.22, r: 30 },
    streetlamp: [{ x: 0.5, y: 0.22, r: 110 }, { x: 0.5, y: 0.3, r: 44 }],       // the Plaza's: its glass up top, lighting the square far round it, bright near
    torch: { x: 0.5, y: 0.2, r: 24 },
    // the leaderboards' reading lamps (tools/art/boardlights.py): the bulb, and the board's face lit under it
    board: [{ x: 23.5 / 28, y: 4.5 / 41, r: 9 }, { x: 0.55, y: 0.45, r: 24 }],
    fishboard: [{ x: 23.5 / 28, y: 4.5 / 38, r: 9 }, { x: 0.55, y: 0.5, r: 24 }],
    leaders: [{ x: 0.5, y: 3.5 / 37, r: 12 }, { x: 0.5, y: 0.45, r: 30 }],
    fishlog: [{ x: 0.5, y: 11 / 36, r: 12 }, { x: 0.5, y: 0.5, r: 22 }],          // (the fish logs' light under the eave)
    riverlog: [{ x: 0.5, y: 11 / 36, r: 12 }, { x: 0.5, y: 0.5, r: 22 }],
    'nightshop-open': [{ x: 0.33, y: 0.78, r: 30 }, { x: 0.72, y: 0.76, r: 16 }],
    tent: { x: 0.5, y: 0.78, r: 18 },             // a lamp inside, through the door
    library: [{ x: 0.2, y: 0.68, r: 14 }, { x: 0.8, y: 0.68, r: 14 }],     // its windows of books
    sellshop: { x: 0.3, y: 0.72, r: 18 },         // the shop window
    fishshop: [{ x: 0.5, y: 0.1, r: 16 }, { x: 0.5, y: 0.55, r: 22 }],     // the sign on top, the counter
    workshop: { x: 0.5, y: 0.5, r: 18 },
    mill: { x: 0.45, y: 0.75, r: 22 },            // the counter under the awning
    stall: [{ x: 0.5, y: 0.5, r: 30 }, { x: 0.5, y: 0.8, r: 18 }],     // the Market: its goods under the awning, the counter
    clothes: { x: 0.45, y: 0.72, r: 22 },         // the cloak rack in its window
    petshop: [{ x: 0.3, y: 0.74, r: 20 }, { x: 0.62, y: 0.8, r: 22 }],       // its window of pets, its open door
    smithy: { x: 0.3, y: 0.8, r: 24 },            // its forge, open to the street
    jeweler: [{ x: 0.3, y: 0.76, r: 18 }, { x: 0.76, y: 0.8, r: 14 }],      // its window of jewels, its door
    casino: [{ x: 0.68, y: 0.9, r: 24 }, { x: 0.3, y: 0.88, r: 16 }, { x: 0.9, y: 0.5, r: 18 }],    // its door, the slot machine in its window, its sign (round its middle)
};
const FLAMES = new Set(['campfire', 'forgeglow', 'forge', 'torch', 'smithy']);       // what flickers
const nameOf = (sprite) => sprite.replace(/-(winter|snow)$/, '').replace(/-r$/, '');

// buildings whose windows light up at night: glass -> the colour of the pane lit (a pane drawn lit keeps its own)
// (in winter the blue glass is drawn as ice: e4f6ff, b4def2)
const BUILDING = /^(cottage|house-\d+|eventshop|sellshop|mill|hut|otterhouse|workshop|shed|nightshop-open|casino|clothes|petshop|jeweler|streetlamp)$/;      // (and the Plaza's street lamps' glass)      // (not the fishing shop or the Library: their awning and gem are of the glass colours)
const GLASS = {
    '86c8e4': 'ffd76b', e2f6ff: 'fff1c8', '5fa9cf': 'f0b44a', e4f6ff: 'ffd76b', b4def2: 'f0b44a',
    ffd76b: 'ffd76b', fff1c8: 'fff1c8', ffe9a0: 'ffe9a0',
};
// a picture's own colours lit besides (the casino: its sign's face and the bottom of its windows, its windows and
// the bulbs round its door being of the lit panes' colours already; a street lamp: its glass), and its own bulbs
// that twinkle (`bulbs`: those colours inside `box`, x0, y0, x1, y1 of its picture: the casino's sign's border;
// `extra`: bulbs added at night where the picture has none)
const OWN = {
    casino: { glass: { f6e2ae: 'fff4d0', ffe07a: 'ffe07a' }, bulbs: { box: [45, 32, 56, 75], colours: new Set(['ffd76b', 'fff1c8']), extra: [[55, 73]] } },      // (47 bulbs, and one at night in the bottom right corner of its frame: an even ring, all by turns)
    streetlamp: { glass: { ffd24a: 'ffd24a', ffe88a: 'ffe88a', fff6c8: 'fff6c8' } },
    petshop: { glass: { '4a3650': 'c88a4a' } },          // (the back of its window, lit warm behind the mouse and the bird)
};
// pictures with strings of bulbs, and the bulbs' colours (tools/art/world.py BULBS, the advent tree's, the night market's)
const BULBED = /^(lights-[a-z-]+|tree|eventshop|nightshop-open|casino)$/;      // (lights-<place>: tools/art/xmas.py; the casino's painted in)
const BULB = new Set(['ff4a4a', 'ffd24a', '5ae06a', '4aa8ff', 'ff5a5a', 'ffe84a', '6ad0ff', 'ff9ae0', 'ff6a8a', '7ad8ff', 'ff8a3a']);

/** The things of a scene that are drawn, as they are at night (not those shut behind a building site). */
const thingsOf = (scene, shut) => [...Object.entries(scene.places || {}).filter(([id]) => !shut.has(id)).map(([, p]) => p), ...(scene.props || [])];

/** The lights placed by hand of a scene: [x, y, r]. */
export function lightsOf(scene, shut = new Set()) {
    const out = [];
    for (const t of thingsOf(scene, shut)) {
        const def = LIGHTS[nameOf(t.night || t.sprite)];
        for (const l of def ? [].concat(def) : []) out.push([t.at[0] + t.size[0] * l.x, t.at[1] + t.size[1] * l.y, l.r]);
    }
    return out;
}

const hex = (r, g, b) => ((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1);
const rgb = (h) => [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
const found = new Map();        // a picture's address -> a promise of { panes: [[x, y, lit]], bulbs: [[x, y, colour]] } (in one frame)

/** The lit panes and the bulbs in a picture (a strip of `frames`: every frame's, in the first one's pixels). */
function scan(src, frames, panes, bulbs, own = {}) {
    const glass = own.glass || {};
    const [bx0, by0, bx1, by1] = own.bulbs?.box || [];
    if (!found.has(src)) {
        found.set(src, new Promise((done) => {
            const img = new Image();
            img.onerror = () => done({ panes: [], bulbs: [], signs: [] });
            img.onload = () => {
                const c = document.createElement('canvas');
                c.width = img.naturalWidth;
                c.height = img.naturalHeight;
                const g = c.getContext('2d');
                if (!g) { done({ panes: [], bulbs: [], signs: [] }); return; }
                g.drawImage(img, 0, 0);
                const px = g.getImageData(0, 0, c.width, c.height).data;
                const fw = Math.floor(c.width / frames);
                const out = { panes: new Map(), bulbs: new Map(), signs: new Map() };
                for (let y = 0; y < c.height; y++) {
                    for (let x = 0; x < c.width; x++) {
                        const i = (y * c.width + x) * 4;
                        if (px[i + 3] < 200) continue;
                        const k = hex(px[i], px[i + 1], px[i + 2]);
                        const at = `${x % fw},${y}`;
                        const fx = x % fw;
                        if (own.bulbs?.colours.has(k) && fx >= bx0 && fx <= bx1 && y >= by0 && y <= by1) out.signs.set(at, k);
                        else if (panes && (GLASS[k] || glass[k])) out.panes.set(at, GLASS[k] || glass[k]);
                        else if (bulbs && BULB.has(k)) out.bulbs.set(at, k);
                    }
                }
                const list = (m) => [...m].map(([at, colour]) => [...at.split(',').map(Number), colour]);
                done({ panes: list(out.panes), bulbs: list(out.bulbs), signs: list(out.signs) });
            };
            img.src = src;
        }));
    }
    return found.get(src);
}

/**
 * The world map at night (js/ui/screens/map.js): a canvas of its size (art pixels), its deep blue to multiply the
 * land by, and a warm pool round each place that can be gone to (`spots`: [x, y, r]).
 */
export function mapNight([w, h], spots) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    c.className = 'map-night';
    c.setAttribute('aria-hidden', 'true');
    const g = c.getContext('2d');
    if (!g) return c;
    g.fillStyle = DARK;
    g.fillRect(0, 0, w, h);
    for (const [x, y, r] of spots) pool(g, x, y, r, [255, 226, 180]);
    return c;
}

/**
 * A sign's bulbs ([x, y, colour], round its border) in their order round it, from the top left one, each with
 * its half: 0 and 1 by turns, so that neighbours never light together; an odd one out (an odd number of bulbs:
 * the last, beside the first) 2, lit in both. [[x, y, colour, half]]
 */
function marquee(bulbs) {
    if (!bulbs.length) return [];
    const cx = bulbs.reduce((a, b) => a + b[0], 0) / bulbs.length, cy = bulbs.reduce((a, b) => a + b[1], 0) / bulbs.length;
    const angle = (b) => Math.atan2(b[1] - cy, b[0] - cx);
    const first = bulbs.reduce((a, b) => (b[0] + b[1] < a[0] + a[1] ? b : a));
    const turn = (b) => (angle(b) - angle(first) + 4 * Math.PI) % (2 * Math.PI);
    const round = [...bulbs].sort((a, b) => turn(a) - turn(b));
    return round.map((b, i) => [...b, round.length % 2 && i === round.length - 1 ? 2 : i % 2]);
}

/** A pool of light at x, y, of a colour ([r, g, b]), `r` pixels round, `k` as strong at its middle. */
function pool(g, x, y, r, [cr, cg, cb], k = 1) {
    const glow = g.createRadialGradient(x, y, 0, x, y, r);
    glow.addColorStop(0, `rgba(${cr}, ${cg}, ${cb}, ${k})`);
    glow.addColorStop(0.35, `rgba(${cr}, ${cg}, ${cb}, ${k * 0.7})`);
    glow.addColorStop(1, `rgba(${cr}, ${cg}, ${cb}, 0)`);
    g.fillStyle = glow;
    g.fillRect(x - r, y - r, r * 2, r * 2);
}

/**
 * The night layers of a scene: { layers, cover }. `layers`: canvases of its size (art pixels), drawn stretched over
 * the world. The windows and bulbs come in as their pictures are read. `art`: a picture's address by its name.
 * `cover(figures)`: who may stand in front of what is lit, each { x, y, w, h (their box), z (their feet's y),
 * key (what they look like now), draw(g) (their picture, from 0, 0) }: the lights behind them do not show over them.
 */
export function nightLayer(scene, shut = new Set(), art = (n) => `assets/world/${n}.png`) {
    const [w, h] = scene.size;
    const canvas = (cls) => {
        const c = document.createElement('canvas');
        c.width = w;
        c.height = h;
        c.className = cls;
        c.setAttribute('aria-hidden', 'true');
        return c;
    };
    const dark = canvas('world-night');
    const lit = canvas('world-lit');
    const bulbsA = canvas('world-lit world-lit--a');
    const bulbsB = canvas('world-lit world-lit--b');
    const flames = canvas('world-glow');
    const signA = canvas('world-lit world-sign--a');         // a sign's bulbs (the casino's): one half lit, the other dark,
    const signB = canvas('world-lit world-sign--b');         // and the other way round; shown by turns, as a marquee
    const g = dark.getContext('2d');
    const gf = flames.getContext('2d');
    const layers = [dark, lit, bulbsA, bulbsB, flames, signA, signB];
    // what is lit is painted on canvases of its own, whole (`whole`), and shown from there less who stands before it
    const shown = [lit, bulbsA, bulbsB, signA, signB].map((c) => c.getContext('2d'));
    const whole = shown.map(() => canvas('').getContext('2d'));
    const mask = document.createElement('canvas').getContext('2d');
    if (!g || !gf || !mask || [...shown, ...whole].some((c) => !c)) return { layers, cover() {} };
    const [gl, ga, gb, sa, sb] = whole;
    const groups = [];                  // the lit things: { z (its foot), box: [x0, y0, x1, y1] (what is lit of it), cells: [[x, y, r]] }
    let figures = [];
    let holes = [];                     // the boxes cut into what is shown
    let cut = '';
    const meets = (f, [x0, y0, x1, y1]) => f.x < x1 && f.x + f.w > x0 && f.y < y1 && f.y + f.h > y0;
    function show(x, y, bw, bh) {
        shown.forEach((c, i) => { c.clearRect(x, y, bw, bh); c.drawImage(whole[i].canvas, x, y, bw, bh, x, y, bw, bh); });
    }
    function cover(list) {
        figures = list;
        const before = figures.filter((f) => groups.some((o) => f.z >= o.z && meets(f, o.box)));
        const key = before.map((f) => `${f.x},${f.y},${f.z},${f.key}`).join('|');
        if (key === cut) return;
        cut = key;
        for (const f of holes) show(f.x, f.y, f.w, f.h);
        holes = before;
        for (const f of before) {
            mask.canvas.width = f.w;                // (which clears it)
            mask.canvas.height = f.h;
            mask.imageSmoothingEnabled = false;
            mask.save();
            f.draw(mask);
            mask.restore();
            // (what is lit nearer than they are, a lamp they stand behind, stays whole)
            for (const o of groups) {
                if (f.z >= o.z || !meets(f, o.box)) continue;
                for (const [x, y, r] of o.cells) mask.clearRect(x - r - f.x, y - r - f.y, 1 + 2 * r, 1 + 2 * r);
            }
            for (const c of shown) {
                c.globalCompositeOperation = 'destination-out';
                c.drawImage(mask.canvas, f.x, f.y);
                c.globalCompositeOperation = 'source-over';
            }
        }
    }
    g.fillStyle = DARK;
    g.fillRect(0, 0, w, h);
    for (const [x, y, r] of lightsOf(scene, shut)) pool(g, x, y, r, [255, 226, 180]);
    for (const t of thingsOf(scene, shut)) {
        if (!FLAMES.has(nameOf(t.night || t.sprite))) continue;
        for (const l of [].concat(LIGHTS[nameOf(t.night || t.sprite)])) {
            pool(gf, t.at[0] + t.size[0] * l.x, t.at[1] + t.size[1] * l.y, l.r * 0.8, [255, 150, 60], 0.5);
        }
    }
    for (const t of thingsOf(scene, shut)) {
        const name = nameOf(t.night || t.sprite);
        const panes = BUILDING.test(name);
        const bulbs = BULBED.test(name);
        if (!panes && !bulbs) continue;
        const box = OWN[name]?.bulbs?.box;
        const sign = (x, y) => !!box && x >= box[0] && x <= box[2] && y >= box[1] && y <= box[3];
        scan(art(t.night || t.sprite), t.frames || 1, panes, bulbs, OWN[name]).then((f) => {
            // a window: its panes lit, and a soft warm pool in front of it (one for every few panes, not one a pixel)
            const near = new Set();
            for (const [x, y, colour] of f.panes) {
                gl.fillStyle = `#${colour}`;
                gl.fillRect(t.at[0] + x, t.at[1] + y, 1, 1);
                if (sign(x, y)) continue;                     // (a sign's face: lit, its own light round it, LIGHTS; no pools spilling under it)
                const cell = `${Math.floor(x / 5)},${Math.floor(y / 5)}`;
                if (near.has(cell)) continue;
                near.add(cell);
                pool(g, t.at[0] + x + 2, t.at[1] + y + 3, 13, [255, 214, 150], 0.45);
            }
            // a bulb: at its full colour, and a small pool of that colour round it; every other one in the
            // second layer, so that the two halves of a string light by turns
            for (const [x, y, colour] of f.bulbs) {
                const on = (Math.floor(x / 2) + Math.floor(y / 2)) % 2 ? gb : ga;
                on.fillStyle = `#${colour}`;
                on.fillRect(t.at[0] + x, t.at[1] + y, 1, 1);
                pool(g, t.at[0] + x + 0.5, t.at[1] + y + 0.5, 7, rgb(colour), 0.85);
            }
            // a sign's bulbs (the casino's), every other one by turns: in each of the two layers its half lit, at
            // its full colour with a small glow, and the other half dark; one layer or the other shows at a time
            // (all lit in one warm yellow: the cream ones, by day, are near the sign's face and would not show)
            for (const [x, y, , half] of marquee([...f.signs, ...(OWN[name]?.bulbs?.extra || []).map(([x, y]) => [x, y, 'ffd76b'])])) {
                for (const [layer, lit] of [[sa, half !== 1], [sb, half !== 0]]) {
                    if (lit) pool(layer, t.at[0] + x + 0.5, t.at[1] + y + 0.5, 2.5, rgb('ffd76b'), 0.9);
                    layer.fillStyle = lit ? '#ffd76b' : '#4a2418';
                    layer.fillRect(t.at[0] + x, t.at[1] + y, 1, 1);
                }
            }
            const cells = [...f.panes.map((p) => [...p, 0]), ...f.bulbs.map((p) => [...p, 0]), ...f.signs.map((p) => [...p, 3])]
                .map(([x, y, , r]) => [t.at[0] + x, t.at[1] + y, r]);          // (a sign's bulb: with its glow)
            if (cells.length) {
                const box = cells.reduce((b, [x, y, r]) => [Math.min(b[0], x - r), Math.min(b[1], y - r), Math.max(b[2], x + r + 1), Math.max(b[3], y + r + 1)], [w, h, 0, 0]);
                groups.push({ z: Math.round(t.base), box, cells });
            }
            show(0, 0, w, h);
            holes = [];
            cut = '';
            cover(figures);
        });
    }
    return { layers, cover };
}
