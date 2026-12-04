// The world map the campfire opens: the land around the outpost, and the places on it. Only the
// Outpost (where the player is) is there yet; the others are shown as coming soon.
import { WORLDMAP as M } from '../../data/worldmap.js';
import { h, pix } from '../dom.js';

const HERE = 'outpost';                 // the place the player is in
const OPEN = new Set([HERE]);           // the places that can be visited: the rest are coming soon
const ROOM = 130;                       // screen pixels the menu keeps for its own head and edges
const SHARE = 0.94;                     // how much of the screen under the top bar a menu may take (css/world.css)

export function mapScreen(ui) {
    const [W, H] = M.size;
    const land = h('div', { class: 'map-land', style: { '--W': W, '--H': H } }, pix('assets/map/ground.png', '', 'map-ground'));
    for (const [id, p] of Object.entries(M.places)) {
        const here = id === HERE;
        const soon = !OPEN.has(id);
        const say = () => { if (here) ui.go(''); else ui.toast(`${p.name}: coming soon.`); };
        const state = here ? 'You are here' : soon ? 'Coming soon' : '';
        land.append(
            h('button', {
                type: 'button', class: `map-place ${here ? 'is-here' : ''} ${soon ? 'is-soon' : ''}`.trim(), data: { place: id }, 'aria-label': `${p.name}. ${state}`, onClick: say,
                style: { '--x': p.at[0], '--y': p.at[1], '--w': p.size[0], '--h': p.size[1] },
            }, pix(`assets/map/${id}.png`, '')),
            // the name plate sits over the middle of the place, as in the outpost
            h('button', {
                type: 'button', class: `place-label map-label ${here ? 'is-alert' : ''} ${soon ? 'is-soon' : ''}`.trim(), tabindex: '-1', 'aria-hidden': 'true', onClick: say,
                style: { '--x': p.at[0] + p.size[0] / 2, '--y': p.at[1] - 1 },
            }, h('b', null, p.name), h('i', null, state)));
    }
    const wrap = h('div', { class: 'map-wrap' }, land);
    // as large as fits the menu, in whole screen pixels per art pixel. (The height is that of the room
    // the menu may take, not of the menu as it is: a menu is as high as what is in it.)
    const fit = () => {
        const wide = wrap.clientWidth;
        if (!wide) return;
        const room = wrap.closest('.placewrap')?.clientHeight || window.innerHeight;
        const high = room * SHARE - ROOM;
        const k = Math.max(1, Math.min(6, Math.floor(wide / W), Math.max(2, Math.floor(high / H))));
        land.style.setProperty('--k', String(k));
    };
    const watcher = typeof ResizeObserver === 'function' ? new ResizeObserver(fit) : null;
    watcher?.observe(wrap);
    window.addEventListener('resize', fit);
    requestAnimationFrame(fit);
    return { el: h('section', { class: 'screen map' }, wrap), unmount() { watcher?.disconnect(); window.removeEventListener('resize', fit); } };
}
