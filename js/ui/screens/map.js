// The world map: the land around the outpost, and the places on it. The open ones can be gone to (a press
// takes the player there; the Forest once the player's level opens it); the others are shown as coming soon.
import { WORLDMAP as M } from '../../data/worldmap.js';
import { h, pix } from '../dom.js';
import { isOpen, unlockLevel } from '../../game/player.js';

const ROOM = 130;                       // screen pixels the menu keeps for its own head and edges
const SHARE = 0.94;                     // how much of the screen under the top bar a menu may take (css/world.css)

export function mapScreen(ui) {
    const HERE = ui.scene;                  // the place the player is in
    const [W, H] = M.size;
    const land = h('div', { class: 'map-land', style: { '--W': W, '--H': H } }, pix('assets/map/ground.png', '', 'map-ground'));
    for (const [id, p] of Object.entries(M.places)) {
        const here = id === HERE;
        const soon = !p.open;
        const shut = !soon && !isOpen(ui.store.save, id);       // the player's level has not opened it yet
        const say = () => { if (here) ui.go(''); else if (soon) ui.toast(`${p.name}: coming soon.`); else if (shut) ui.toast(`${p.name}: opens at level ${unlockLevel(id)}.`); else ui.travel(id); };
        const state = here ? 'You are here' : soon ? 'Coming soon' : shut ? `Level ${unlockLevel(id)}` : 'Go there';
        land.append(
            h('button', {
                type: 'button', class: `map-place ${here ? 'is-here' : ''} ${soon || shut ? 'is-soon' : ''}`.trim(), data: { place: id }, 'aria-label': `${p.name}. ${state}`, onClick: say,
                style: { '--x': p.at[0], '--y': p.at[1], '--w': p.size[0], '--h': p.size[1] },
            }, pix(`assets/map/${id}.png`, '')),
            // the name plate sits over the middle of the place, as in the outpost
            h('button', {
                type: 'button', class: `place-label map-label ${here ? 'is-alert' : ''} ${soon || shut ? 'is-soon' : ''}`.trim(), tabindex: '-1', 'aria-hidden': 'true', onClick: say,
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
