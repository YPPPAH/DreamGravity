// The world map: the land around the outpost, and the places on it. The open ones can be gone to (a press
// takes the player there; the Forest once the player's level opens it); the others are shown as coming soon.
// The whole land, as large as the menu's height allows: what does not fit is moved into sight by dragging it,
// with a finger (the browser's own scrolling) or with the mouse (below). It opens with the player's place
// in the middle.
import { WORLDMAP as M } from '../../data/worldmap.js';
import { h, pix } from '../dom.js';
import { isOpen, unlockLevel } from '../../game/player.js';
import { SEASON } from '../scenes.js';

const ROOM = 130;                       // screen pixels the menu keeps for its own head and edges
const SHARE = 0.94;                     // how much of the screen under the top bar a menu may take (css/world.css)
const MOST = 5;                         // screen pixels to an art pixel, at the most
const DRAG = 5;                         // how far the mouse moves, in screen pixels, before a press is a drag
const TAG = SEASON === 'winter' ? '-winter' : '';      // the land under snow in winter (tools/art/build.py)

export function mapScreen(ui) {
    const HERE = ui.scene;                  // the place the player is in
    const [W, H] = M.size;
    const land = h('div', { class: 'map-land' }, pix(`assets/map/ground${TAG}.png`, '', 'map-ground'));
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
            }, pix(`assets/map/${id}${TAG}.png`, '')),
            // the name plate sits over the middle of the place, as in the outpost
            h('button', {
                type: 'button', class: `place-label map-label ${here ? 'is-alert' : ''} ${soon || shut ? 'is-soon' : ''}`.trim(), tabindex: '-1', 'aria-hidden': 'true', onClick: say,
                style: { '--x': p.at[0] + p.size[0] / 2, '--y': p.at[1] - 1 },
            }, h('b', null, p.name), h('i', null, state)));
    }
    // the window onto the land: as wide as the menu (or the land, if that is narrower), as high as the land
    const view = h('div', { class: 'map-view', style: { '--W': W, '--H': H } }, land);
    const wrap = h('div', { class: 'map-wrap' }, view);

    let k = 0;
    let touched = false;                    // until the player moves the map, it keeps their place in the middle
    function fit() {
        const wide = wrap.clientWidth;
        if (!wide) return;
        const room = wrap.closest('.placewrap')?.clientHeight || window.innerHeight;
        const high = room * SHARE - ROOM;
        // as large as the height allows, in whole screen pixels per art pixel (or the width, when that allows more)
        const next = Math.max(1, Math.min(MOST, Math.max(Math.floor(high / H), Math.floor(wide / W))));
        if (next === k && touched) return;
        const mid = touched ? [(view.scrollLeft + view.clientWidth / 2) / k, (view.scrollTop + view.clientHeight / 2) / k] : placeMiddle(HERE);
        k = next;
        view.style.setProperty('--k', String(k));
        centre(mid);
    }
    const placeMiddle = (id) => { const p = M.places[id]; return p ? [p.at[0] + p.size[0] / 2, p.at[1] + p.size[1] / 2] : [W / 2, H / 2]; };
    /** Moves the land so that the art point [x, y] is in the middle of the window, as far as it goes. */
    function centre([x, y]) {
        view.scrollLeft = x * k - view.clientWidth / 2;
        view.scrollTop = y * k - view.clientHeight / 2;
    }

    // dragging with the mouse (a finger scrolls the window by itself). A press that became a drag goes to no place.
    let drag = null;
    let swallow = false;
    const down = (e) => {
        touched = true;
        if (e.pointerType !== 'mouse' || e.button !== 0) return;
        drag = { x: e.clientX, y: e.clientY, left: view.scrollLeft, top: view.scrollTop, moved: false };
        swallow = false;
    };
    const move = (e) => {
        if (!drag) return;
        const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
        if (!drag.moved && Math.hypot(dx, dy) < DRAG) return;
        drag.moved = true;
        view.classList.add('is-dragging');
        view.scrollLeft = drag.left - dx;
        view.scrollTop = drag.top - dy;
        e.preventDefault();
    };
    const up = () => {
        if (!drag) return;
        swallow = drag.moved;
        drag = null;
        view.classList.remove('is-dragging');
    };
    view.addEventListener('pointerdown', down);
    view.addEventListener('wheel', () => { touched = true; }, { passive: true });
    view.addEventListener('dragstart', (e) => e.preventDefault());          // (the pictures are not to be dragged out)
    view.addEventListener('click', (e) => { if (swallow) { swallow = false; e.stopPropagation(); e.preventDefault(); } }, true);
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);

    const watcher = typeof ResizeObserver === 'function' ? new ResizeObserver(fit) : null;
    watcher?.observe(wrap);
    window.addEventListener('resize', fit);
    requestAnimationFrame(fit);
    return {
        el: h('section', { class: 'screen map' }, wrap),
        unmount() {
            watcher?.disconnect();
            window.removeEventListener('resize', fit);
            window.removeEventListener('pointermove', move);
            window.removeEventListener('pointerup', up);
            window.removeEventListener('pointercancel', up);
        },
    };
}
