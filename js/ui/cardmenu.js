// A card of the player's, pressed with the right mouse button or held a moment with a finger: a small menu
// there: Details (its sheet, js/ui/screens/cards.js openCard) and Lock / Unlock (js/game/ops.js lockCard), wherever
// the card is shown. Cards drawn by js/ui/card.js carry their uid (data-uid); a fish or material held, its id
// (data-stack: Details only, as counts are not locked). One that is not the player's has Details only when it is
// another player's on their profile (js/ui/profile.js keeps the card on its picture: `.look`), and none elsewhere.
import { h } from './dom.js';
import { openCard, lookCard } from './screens/cards.js';
import { heldOf } from '../game/cards.js';

const HOLD_MS = 500;            // a finger held this long on a card opens the menu
const STILL_PX = 10;            // and it moved no more than this

export function cardMenu(ui) {
    let menu = null;
    let held = null;            // { timer, x, y }
    let swallow = false;        // (the click a long press ends with opens nothing)
    const close = () => { menu?.remove(); menu = null; };
    /** { uid, stack, sheet } of the player's card pressed (sheet: it is the big card of its own open sheet), or null. */
    const mineAt = (target) => {
        const el = target?.closest?.('.card[data-uid], .card[data-stack], .card.has-look');
        if (!el) return null;
        const sheet = !!el.closest('.detail-card');
        const { uid, stack } = el.dataset;
        if (uid && ui.store.save.cards[uid]) return { uid, stack: false, sheet };
        if (el.look) return sheet ? null : { look: el.look };
        if (uid) return null;
        return heldOf(ui.store.save, stack) > 0 ? { uid: stack, stack: true, sheet } : null;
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
    function open({ uid, stack, sheet, look }, x, y) {
        close();
        if (look) {                    // another player's card: Details only
            const details = h('button', { type: 'button', class: 'card-menu-b', role: 'menuitem', onClick: () => { close(); lookCard(ui, look.card, look.links); } },
                h('span', { class: 'card-menu-eye', 'aria-hidden': 'true' }), 'Details');
            return place(h('div', { class: 'card-menu', role: 'menu' }, details), details, x, y);
        }
        const card = stack ? null : ui.store.save.cards[uid];
        // (no Details on the big card of its own sheet: that is open already)
        const details = sheet ? null : h('button', { type: 'button', class: 'card-menu-b', role: 'menuitem', onClick: () => { close(); openCard(ui, uid); } },
            h('span', { class: 'card-menu-eye', 'aria-hidden': 'true' }), 'Details');
        const lock = card ? h('button', { type: 'button', class: 'card-menu-b', role: 'menuitem', onClick: () => { close(); if (ui.act({ type: 'lockCard', uid, on: !card.lock })) marked(uid); } },
            h('span', { class: 'card-menu-lock', 'aria-hidden': 'true' }), card.lock ? 'Unlock' : 'Lock') : null;
        if (!details && !lock) return;
        place(h('div', { class: 'card-menu', role: 'menu' }, details, lock), details || lock, x, y);
    }
    function place(el, first, x, y) {
        menu = el;
        document.body.append(menu);
        // (by the press, kept on the screen)
        const r = menu.getBoundingClientRect();
        menu.style.left = `${Math.max(4, Math.min(x, innerWidth - r.width - 4))}px`;
        menu.style.top = `${Math.max(4, Math.min(y, innerHeight - r.height - 4))}px`;
        first.focus({ preventScroll: true });
    }
    document.addEventListener('contextmenu', (e) => {
        const at = mineAt(e.target);
        if (!at) return;
        e.preventDefault();
        open(at, e.clientX, e.clientY);
    });
    document.addEventListener('pointerdown', (e) => {
        if (menu && !menu.contains(e.target)) close();
        if (e.pointerType === 'mouse') return;
        const at = mineAt(e.target);
        if (!at) return;
        held = { x: e.clientX, y: e.clientY, timer: setTimeout(() => { held = null; swallow = true; open(at, e.clientX, e.clientY); }, HOLD_MS) };
    }, true);
    const cancel = () => { if (held) { clearTimeout(held.timer); held = null; } };
    document.addEventListener('pointermove', (e) => { if (held && Math.hypot(e.clientX - held.x, e.clientY - held.y) > STILL_PX) cancel(); }, true);
    document.addEventListener('pointerup', cancel, true);
    document.addEventListener('pointercancel', cancel, true);
    document.addEventListener('click', (e) => { if (swallow) { swallow = false; if (!menu?.contains(e.target)) { e.preventDefault(); e.stopPropagation(); } } }, true);
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && menu) { e.stopImmediatePropagation(); close(); } }, true);      // (only the menu shuts)
    addEventListener('scroll', close, true);
    addEventListener('resize', close);
}
