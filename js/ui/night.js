// Night on the maps outdoors (js/game/night.js says when): a layer over the world that darkens it to night
// blue (multiplied), with warm pools of light round what burns or shines: campfires, lanterns, torches, the
// forge's glow, strings of lights, the night market's stall. Drawn once for a scene, at its own size.

/** A time of day on the player's own clock, '21:00'. */
export const clockAt = (t) => new Date(t).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

const DARK = '#4b58a3';             // what the world is multiplied by at night: a deep blue, about half as bright
// the pictures that give light, by their name (without -winter, -snow, -r): where in the picture the
// light is (parts of its width and height) and how far it reaches (art pixels)
const LIGHTS = {
    campfire: { x: 0.5, y: 0.6, r: 52 },
    forgeglow: { x: 0.5, y: 0.5, r: 34 },
    lantern: { x: 0.5, y: 0.22, r: 30 },
    torch: { x: 0.5, y: 0.2, r: 24 },
    'lights-deck': { x: 0.5, y: 0.5, r: 34 },
    'lights-eaves': { x: 0.5, y: 0.5, r: 24 },
    'nightshop-open': [{ x: 0.33, y: 0.78, r: 30 }, { x: 0.72, y: 0.76, r: 16 }],
};
const nameOf = (sprite) => sprite.replace(/-(winter|snow)$/, '').replace(/-r$/, '');

/** The lights of a scene: [x, y, r], from its places (as they are at night; not those shut behind a building site) and props. */
export function lightsOf(scene, shut = new Set()) {
    const out = [];
    for (const t of [...Object.entries(scene.places || {}).filter(([id]) => !shut.has(id)).map(([, p]) => p), ...(scene.props || [])]) {
        const def = LIGHTS[nameOf(t.night || t.sprite)];
        for (const l of def ? [].concat(def) : []) out.push([t.at[0] + t.size[0] * l.x, t.at[1] + t.size[1] * l.y, l.r]);
    }
    return out;
}

/** The night layer of a scene: a canvas of its size (art pixels), drawn stretched over the world. */
export function nightLayer(scene, shut) {
    const [w, h] = scene.size;
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    c.className = 'world-night';
    c.setAttribute('aria-hidden', 'true');
    const g = c.getContext('2d');
    if (!g) return c;
    g.fillStyle = DARK;
    g.fillRect(0, 0, w, h);
    for (const [x, y, r] of lightsOf(scene, shut)) {
        const glow = g.createRadialGradient(x, y, 0, x, y, r);
        glow.addColorStop(0, 'rgba(255, 238, 205, 1)');
        glow.addColorStop(0.35, 'rgba(255, 214, 160, 0.75)');
        glow.addColorStop(1, 'rgba(255, 200, 140, 0)');
        g.fillStyle = glow;
        g.fillRect(x - r, y - r, r * 2, r * 2);
    }
    return c;
}
