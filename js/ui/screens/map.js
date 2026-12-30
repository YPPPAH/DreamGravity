// The world map: the land around the outpost, and the places on it. The open ones can be gone to (a press
// takes the player there; the Forest once the player's level opens it); the others are shown as coming soon.
// It fills its menu (css/world.css), the land drawn as large as its whole height allows, in whole screen pixels
// to an art pixel: what does not fit is moved into sight by dragging it,
// with a finger (the browser's own scrolling) or with the mouse (below). It opens with the player's place
// in the middle.
import { WORLDMAP as M } from '../../data/worldmap.js';
import { h, pix } from '../dom.js';
import { t } from '../../lang/index.js';
import { isOpen, unlockLevel } from '../../game/player.js';
import { riverOpen } from '../../game/fishing.js';
import { T } from '../../data/tuning.js';
import { SEASON } from '../scenes.js';
import { featureOn, offSwitch, offWords } from '../../data/features.js';
import { mapNight } from '../night.js';
import { lockTag, lockSay } from '../locks.js';
import { alertsByScene } from '../places.js';
import { giantScene } from '../giant.js';

const MOST = 5;                         // screen pixels to an art pixel, at the most (a tall phone: the sea goes on under the land)
const DRAG = 5;                         // how far the mouse moves, in screen pixels, before a press is a drag
const TAG = SEASON === 'winter' ? '-winter' : '';      // the land under snow in winter (tools/art/build.py)
// where a map the player moved was looking (an art point) when it went: the map drawn anew at once in its place
// (the game redraws an open menu when the save changes) looks there too, not back at the player's place
let left = null;                        // { mid, at }
const REDRAWN_MS = 1500;

export function mapScreen(ui) {
    const HERE = ui.scene;                  // the place the player is in
    const [W, H] = M.size;
    const land = h('div', { class: 'map-land' }, pix(`assets/map/ground${TAG}.png`, '', 'map-ground'));
    const lit = [];                         // (at night: a light round each place that can be gone to)
    // what waits in each place (a dish ready, an expedition back...): the alert mark over its plate, and how many
    const waits = alertsByScene(ui.store.save, ui.placesNow?.());
    for (const [id, p] of Object.entries(M.places)) {
        const here = id === HERE;
        const soon = !p.open || !featureOn(id) || (id === 'hollow' && !featureOn('giant'));          // (not drawn as open yet, or switched off while it is built: js/data/features.js; the Hollow with its Giant)
        // the player's level has not opened it yet (the River: their fishing level)
        const shut = !soon && (id === 'river' ? !riverOpen(ui.store.save) : !isOpen(ui.store.save, id));
        // (what opens it: the padlock with the level, the hook padlock with the fishing level: js/ui/locks.js)
        const lock = id === 'river' ? ['fishing', T.fishing.river.mastery] : ['level', unlockLevel(id)];
        const off = offSwitch(id);                       // (switched off for a while by the owner)
        const say = () => { if (here) ui.go(''); else if (off) ui.toast(offWords(off)); else if (soon) ui.toast(`${p.name}: coming soon.`); else if (shut) ui.toast(`${p.name}: ${lockSay(...lock).toLowerCase()}.`); else ui.travel(id); };
        const wait = !here && !soon && !shut && !off ? waits[id]?.length || 0 : 0;
        const state = here ? 'You are here' : off ? 'Unavailable for now' : soon ? 'Coming soon' : shut ? lockSay(...lock) : wait ? `${wait} ready` : 'Go there';
        if (!soon && !shut) lit.push([p.at[0] + p.size[0] / 2, p.at[1] + p.size[1] * 0.6, Math.max(p.size[0], p.size[1]) * 0.8]);
        land.append(
            h('button', {
                type: 'button', class: `map-place ${here ? 'is-here' : ''} ${soon || shut ? 'is-soon' : ''}`.trim(), data: { place: id }, 'aria-label': t('{place}. {state}', { place: p.name, state }), onClick: say,
                style: { '--x': p.at[0], '--y': p.at[1], '--w': p.size[0], '--h': p.size[1] },
            }, pix(`assets/map/${id}${TAG}.png`, '')),
            // the name plate sits over the middle of the place, as in the outpost
            h('button', {
                type: 'button', class: `place-label map-label ${here ? 'is-alert' : ''} ${soon || shut ? 'is-soon' : ''} ${wait ? 'is-waiting' : ''}`.trim(), tabindex: '-1', 'aria-hidden': 'true', onClick: say,
                style: { '--x': p.at[0] + p.size[0] / 2, '--y': p.at[1] - 1 },
            }, wait ? h('span', { class: 'map-wait' }, h('span', { class: 'strip' }, pix('assets/icon/mark-alert.png', ''))) : null,
            h('b', null, p.name), h('i', null, shut && !here && !off ? lockTag(...lock) : state)));
    }
    // the Giant's mark by the place it stands in (the Forest, or its Hollow), with its bar (js/ui/giant.js)
    const giantAt = M.places[giantScene()] ? giantScene() : 'forest';
    if (ui.giant && M.places[giantAt]) {
        // (its tooltip says how the Giant stands; a press on it is a press on its place)
        const mark = ui.giant.mapMark(M.places[giantAt]);
        mark.addEventListener('click', () => land.querySelector(`.map-place[data-place="${giantAt}"]`)?.click());
        land.append(mark);
    }
    // at night (js/ui/main.js: the body's is-night) the land dark blue, and lit round the places open to the player
    if (document.body.classList.contains('is-night')) { land.classList.add('has-lights'); land.append(mapNight([W, H], lit)); }
    // the window onto the land: the whole window
    const view = h('div', { class: 'map-view', style: { '--W': W, '--H': H } }, land);
    const wrap = h('div', { class: 'map-wrap' }, view);

    let k = 0;
    let touched = false;                    // until the player moves the map, it keeps their place in the middle
    function fit() {
        const wide = view.clientWidth, high = view.clientHeight;
        if (!wide || !high) return;
        // the land's whole height in the window (nothing of it cut), in whole screen pixels per art pixel (sharp);
        // as wide as the window at least, when that needs more
        const next = Math.max(1, Math.min(MOST, Math.floor(high / H)), Math.ceil(wide / W));
        if (next === k && touched) return;
        if (!touched && left && performance.now() - left.at < REDRAWN_MS) { touched = true; k = next; view.style.setProperty('--k', String(k)); centre(left.mid); left = null; return; }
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
    const up = (e) => {
        if (!drag) return;
        swallow = drag.moved && view.contains(e.target);      // (a drag let go outside the map makes no click in it to swallow)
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
            left = touched && k ? { mid: [(view.scrollLeft + view.clientWidth / 2) / k, (view.scrollTop + view.clientHeight / 2) / k], at: performance.now() } : null;
            watcher?.disconnect();
            window.removeEventListener('resize', fit);
            window.removeEventListener('pointermove', move);
            window.removeEventListener('pointerup', up);
            window.removeEventListener('pointercancel', up);
        },
    };
}
