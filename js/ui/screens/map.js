// The world map: the land around the outpost, and the places on it. The open ones can be gone to (a press
// takes the player there; the Forest once the player's level opens it); the others are shown as coming soon.
// It opens on the near land; a small button zooms out to the whole, where the Forest is (and back).
import { WORLDMAP as M } from '../../data/worldmap.js';
import { h, pix } from '../dom.js';
import { isOpen, unlockLevel } from '../../game/player.js';

const ROOM = 130;                       // screen pixels the menu keeps for its own head and edges
const SHARE = 0.94;                     // how much of the screen under the top bar a menu may take (css/world.css)

export function mapScreen(ui) {
    const HERE = ui.scene;                  // the place the player is in
    const [W, H] = M.size;
    const near = M.near || [0, 0, W, H];
    const nearHas = (p) => p.at[0] < near[0] + near[2] && p.at[0] + p.size[0] > near[0] && p.at[1] < near[1] + near[3] && p.at[1] + p.size[1] > near[1];
    // zoomed out from the start when the player is somewhere the near land does not show
    let far = !!M.places[HERE] && !nearHas(M.places[HERE]);
    const land = h('div', { class: 'map-land', style: { '--W': W, '--H': H } }, pix('assets/map/ground.png', '', 'map-ground'));
    const beyond = [];                      // what is out of the near land: not to be pressed or reached while it is hidden
    for (const [id, p] of Object.entries(M.places)) {
        const here = id === HERE;
        const soon = !p.open;
        const shut = !soon && !isOpen(ui.store.save, id);       // the player's level has not opened it yet
        const say = () => { if (here) ui.go(''); else if (soon) ui.toast(`${p.name}: coming soon.`); else if (shut) ui.toast(`${p.name}: opens at level ${unlockLevel(id)}.`); else ui.travel(id); };
        const state = here ? 'You are here' : soon ? 'Coming soon' : shut ? `Level ${unlockLevel(id)}` : 'Go there';
        const parts = [
            h('button', {
                type: 'button', class: `map-place ${here ? 'is-here' : ''} ${soon || shut ? 'is-soon' : ''}`.trim(), data: { place: id }, 'aria-label': `${p.name}. ${state}`, onClick: say,
                style: { '--x': p.at[0], '--y': p.at[1], '--w': p.size[0], '--h': p.size[1] },
            }, pix(`assets/map/${id}.png`, '')),
            // the name plate sits over the middle of the place, as in the outpost
            h('button', {
                type: 'button', class: `place-label map-label ${here ? 'is-alert' : ''} ${soon || shut ? 'is-soon' : ''}`.trim(), tabindex: '-1', 'aria-hidden': 'true', onClick: say,
                style: { '--x': p.at[0] + p.size[0] / 2, '--y': p.at[1] - 1 },
            }, h('b', null, p.name), h('i', null, state))];
        land.append(...parts);
        if (!nearHas(p)) beyond.push(...parts);
    }
    const zoom = h('button', { type: 'button', class: 'map-zoom', onClick: () => { far = !far; show(); } });
    const view = h('div', { class: 'map-view' }, land, zoom);
    const wrap = h('div', { class: 'map-wrap' }, view);
    function show() {
        const [x, y, w, hi] = far ? [0, 0, W, H] : near;
        view.classList.toggle('is-far', far);
        for (const [k, v] of Object.entries({ '--vx': x, '--vy': y, '--vw': w, '--vh': hi })) view.style.setProperty(k, String(v));
        for (const el of beyond) el.inert = !far;
        zoom.textContent = far ? '+' : '\u2212';
        zoom.setAttribute('aria-label', far ? 'Zoom in' : 'Zoom out: the whole land');
        fit();
    }
    // as large as fits the menu, in whole screen pixels per art pixel. (The height is that of the room
    // the menu may take, not of the menu as it is: a menu is as high as what is in it.)
    function fit() {
        const wide = wrap.clientWidth;
        if (!wide) return;
        const room = wrap.closest('.placewrap')?.clientHeight || window.innerHeight;
        const high = room * SHARE - ROOM;
        let k;
        if (far) {
            // zoomed out: as large as fits. A screen with two or more of its own pixels to a css pixel (a phone)
            // shows a part of one unevenly too small to see; on others, whole css pixels keep the art even
            const most = Math.min(wide / W, Math.max(1, high / H));
            k = Math.max(1, Math.min(6, (window.devicePixelRatio || 1) >= 2 ? Math.floor(most * 100) / 100 : Math.floor(most)));
        } else k = Math.max(1, Math.min(6, Math.floor(wide / near[2]), Math.max(2, Math.floor(high / near[3]))));
        view.style.setProperty('--k', String(k));
    }
    const watcher = typeof ResizeObserver === 'function' ? new ResizeObserver(fit) : null;
    watcher?.observe(wrap);
    window.addEventListener('resize', fit);
    show();
    requestAnimationFrame(fit);
    return { el: h('section', { class: 'screen map' }, wrap), unmount() { watcher?.disconnect(); window.removeEventListener('resize', fit); } };
}
