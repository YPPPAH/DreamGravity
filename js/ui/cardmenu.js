// A card of the player's, pressed with the right mouse button or held a moment with a finger: a small menu
// there to lock it or unlock it (js/game/ops.js lockCard), wherever the card is shown. Cards drawn by
// js/ui/card.js carry their uid (data-uid); one that is not the player's has no menu.
import { h } from './dom.js';

const HOLD_MS = 500;            // a finger held this long on a card opens the menu
const STILL_PX = 10;            // and it moved no more than this

export function cardMenu(ui) {
    let menu = null;
    let held = null;            // { timer, x, y }
    let swallow = false;        // (the click a long press ends with opens nothing)
    const close = () => { menu?.remove(); menu = null; };
    const mineAt = (target) => {
        const el = target?.closest?.('.card[data-uid]');
        const uid = el?.dataset.uid;
        return uid && ui.store.save.cards[uid] ? uid : null;
    };
    /** Every picture of the card on the screen, with its padlock or without (as js/ui/card.js draws it). */
    function marked(uid) {
        const on = !!ui.store.save.cards[uid]?.lock;
        for (const el of document.querySelectorAll(`.card[data-uid="${CSS.escape(uid)}"]`)) {
            const pad = el.querySelector(':scope > .card-lock');
            if (on && !pad) el.append(h('span', { class: 'card-lock', title: 'Locked' }));
            if (!on && pad) pad.remove();
        }
    }
    function open(uid, x, y) {
        close();
        const card = ui.store.save.cards[uid];
        const lock = h('button', { type: 'button', class: 'card-menu-b', onClick: () => { close(); if (ui.act({ type: 'lockCard', uid, on: !card.lock })) marked(uid); } },
            h('span', { class: 'card-menu-lock', 'aria-hidden': 'true' }), card.lock ? 'Unlock' : 'Lock');
        menu = h('div', { class: 'card-menu', role: 'menu' }, lock);
        document.body.append(menu);
        // (by the press, kept on the screen)
        const r = menu.getBoundingClientRect();
        menu.style.left = `${Math.max(4, Math.min(x, innerWidth - r.width - 4))}px`;
        menu.style.top = `${Math.max(4, Math.min(y, innerHeight - r.height - 4))}px`;
        lock.focus({ preventScroll: true });
    }
    document.addEventListener('contextmenu', (e) => {
        const uid = mineAt(e.target);
        if (!uid) return;
        e.preventDefault();
        open(uid, e.clientX, e.clientY);
    });
    document.addEventListener('pointerdown', (e) => {
        if (menu && !menu.contains(e.target)) close();
        if (e.pointerType === 'mouse') return;
        const uid = mineAt(e.target);
        if (!uid) return;
        held = { x: e.clientX, y: e.clientY, timer: setTimeout(() => { held = null; swallow = true; open(uid, e.clientX, e.clientY); }, HOLD_MS) };
    }, true);
    const cancel = () => { if (held) { clearTimeout(held.timer); held = null; } };
    document.addEventListener('pointermove', (e) => { if (held && Math.hypot(e.clientX - held.x, e.clientY - held.y) > STILL_PX) cancel(); }, true);
    document.addEventListener('pointerup', cancel, true);
    document.addEventListener('pointercancel', cancel, true);
    document.addEventListener('click', (e) => { if (swallow) { swallow = false; if (!menu?.contains(e.target)) { e.preventDefault(); e.stopPropagation(); } } }, true);
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && menu) { e.stopPropagation(); close(); } }, true);
    addEventListener('scroll', close, true);
    addEventListener('resize', close);
}
