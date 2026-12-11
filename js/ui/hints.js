// The small lines that say which key (or tap) does what, under the hero while fishing ("Space to start
// fishing", "Esc to stop fishing"): on unless turned off in the Settings. A choice of this device, as the keys
// are (js/ui/keys.js), kept in localStorage.
const KEY = 'dreamgravity.hints';

/** Whether the small lines are shown. */
export const hintsOn = () => { try { return localStorage.getItem(KEY) !== 'off'; } catch { return true; } };
/** Turns them on or off. */
export const setHints = (on) => { try { if (on) localStorage.removeItem(KEY); else localStorage.setItem(KEY, 'off'); } catch { /* (private mode: not kept) */ } };
/** Whether this is a device played by touch (a phone, a tablet): the lines speak of taps, not keys. */
export const touchy = () => typeof matchMedia === 'function' && matchMedia('(hover: none) and (pointer: coarse)').matches;
