// How the hero is walked on a touch screen or with the mouse (Settings, Moving; the owner's ask of 2026-12-30: "move
// by dragging or by keypad/joystick to make movement smoother"):
//   'tap'   a tap walks there; a press held and dragged steers toward the finger (as it always was);
//   'drag'  a press dragged anywhere is a stick: the hero goes the way from where the press began, the further the
//           faster, a ring and a knob drawn there while it is held (a tap still walks there);
//   'stick' a joystick in the bottom corner, pushed the way to go, the further the faster (a tap still walks there).
// The keys always work. Kept on this device, as the keys are (js/ui/keys.js): a phone and a computer want different
// ones. The world reads it as it changes (js/ui/world.js).

const STORE = 'dreamgravity.move';
export const MOVE_MODES = ['tap', 'drag', 'stick'];
const told = new Set();

/** The way of walking chosen on this device ('tap' until one is chosen). */
export function moveMode() {
    try {
        const m = globalThis.localStorage?.getItem(STORE);
        return MOVE_MODES.includes(m) ? m : 'tap';
    } catch {
        return 'tap';
    }
}

/** Chooses it (kept on this device), and tells whoever listens (the world). */
export function setMoveMode(m) {
    if (!MOVE_MODES.includes(m)) return;
    try { globalThis.localStorage?.setItem(STORE, m); } catch { /* (a private window: for this visit only) */ }
    for (const fn of told) fn(m);
}

/** `fn(mode)` on every change; returns what stops it. */
export function onMoveMode(fn) {
    told.add(fn);
    return () => told.delete(fn);
}

/**
 * A stick's push as the hero walks it: from the offset of the finger (CSS px, from the stick's centre or where a
 * drag began) to a way and how far, [dx, dy] of length 0..1: none inside the dead middle, full past `reach`.
 */
export function pushOf(ox, oy, reach) {
    const d = Math.hypot(ox, oy);
    if (d < reach * DEAD) return null;
    const m = Math.min(1, d / reach);
    return [ox / d * m, oy / d * m];
}
/** The middle of a stick that does nothing (a share of its reach), and the slowest a push walks (a share of the pace). */
export const DEAD = 0.18;
export const SLOWEST = 0.35;
