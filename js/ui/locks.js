// What opens a locked thing, at a glance: the padlock (assets/icon/lock.png) with a mark of what it waits for
// (tools/art/locks.py) and a few letters after it. css/locks.css.
//   level     the plain padlock, "LV 7": the player's level (the top bar's LV)
//   fishing   a hook on it, "LV 30": the fishing level (the River, the rods and bait at the fish shops)
//   mining    a pickaxe on it, "LV 10": the Mining level (the tool shed's pickaxes, the shaft down to the mine's lower floor)
//   up        an arrow up on it, "UP 2": the place's upgrade (the campfire's dishes, the drying shed's woods)
//   night     a moon on it, the time: open at night only (the night market by day)
import { h } from './dom.js';

export const LOCK_PIC = { level: 'lock', fishing: 'lock-fish', up: 'lock-up', night: 'lock-moon', mining: 'lock-mine' };
/** The few letters after the padlock. */
export const lockWords = (kind, n) => (kind === 'up' ? `UP ${n}` : kind === 'night' ? String(n) : `LV ${n}`);
/** The same said in words (a screen reader, the title on hover). */
export const lockSay = (kind, n) => ({ level: `Opens at level ${n}`, fishing: `Opens at fishing level ${n}`, up: `Opens with upgrade ${n}`, night: `Opens at night, at ${n}`, mining: `Opens at Mining level ${n}` })[kind];

/** The padlock and its letters, as an element (in a button, a tag, a notice, over a card). */
export function lockTag(kind, n, cls = '') {
    return h('span', { class: `lock-tag ${cls}`.trim(), data: { lock: kind }, title: lockSay(kind, n), role: 'img', 'aria-label': lockSay(kind, n) },
        h('span', { class: 'lock-pic', 'aria-hidden': 'true' }), h('b', { 'aria-hidden': 'true' }, lockWords(kind, n)));
}

/** The same over a place in the world (js/ui/world.js update: the plate's `icon` draws the padlock before its words). */
export const lockPlate = (kind, n) => ({ text: lockWords(kind, n), icon: LOCK_PIC[kind] });
