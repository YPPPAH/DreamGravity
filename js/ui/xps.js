// The top bar's level box: the place's XP (Fishing at the water, Mining at the mountain, the player's own elsewhere), its
// star, level and bar; tapping it opens the player's level sheet. XP got floats up under it (another place's XP a row
// lower), as money does under the purse; a level up flashes it. (Till 2026-12-24 a ">" on it opened a list of every
// XP with boxes to tick into the bar: the owner had it taken out; on 2026-12-25 the ">" came back with the list, no ticks: js/ui/xplist.js.)
import { masteryInfo } from '../game/fishing.js';
import { miningInfo } from '../game/mine.js';
import { isOpen, playerLevelInfo } from '../game/player.js';
import { featureOn } from '../data/features.js';
import { h, icon, num, setText } from './dom.js';
import { tr } from '../lang/index.js';
import { xpFloat } from './xpfloat.js';

/** The XPs there are, the player's own first. */
export const XPS = ['pxp', 'fish', 'mine'];
const LOOK = {
    pxp: { pic: 'pxp', name: 'Player', lv: playerLevelInfo, xp: (s) => s.player?.xp || 0, has: () => true },
    fish: { pic: 'fxp', name: 'Fishing', lv: masteryInfo, xp: (s) => s.fishing?.xp || 0, has: (s) => (s.fishing?.xp || 0) > 0 || isOpen(s, 'lake') },
    mine: { pic: 'mxp', name: 'Mining', lv: miningInfo, xp: (s) => s.mining?.xp || 0,
        has: (s) => featureOn('mountains') && ((s.mining?.xp || 0) > 0 || isOpen(s, 'mountains')) },
};
const share = (i) => (i.max ? 100 : Math.floor((i.into * 100) / Math.max(1, i.need)));

/**
 * @param {{ level: HTMLElement, n: HTMLElement, fill: HTMLElement, open: () => void, redraw?: () => void }} opts
 *   (`level`: the top bar's LV button, `n` and `fill` in it; `open`: the player's level sheet)
 */
export function createXps({ level, n: levelN, fill: levelFill, open, redraw = () => last && refresh(last) }) {
    const star = icon('pxp', 'XP');
    level.prepend(star);
    // a ">" before it, as the coins have: it opens every XP (js/ui/xplist.js, made in js/ui/main.js), the player's own
    // opening the level sheet (the owner's ask, 2026-12-25)
    level.prepend(h('span', { class: 'purse-arrow', 'aria-hidden': 'true' }));
    let last = null, had = null;
    // XP the page already knows is coming (a rock broken in the mine: the server counts it with the next hits sent),
    // shown at once and not again when the save has it; given up after a while if the server never counts it
    const ahead = Object.fromEntries(XPS.map((k) => [k, 0]));
    const aheadOff = {};
    const xpOf = (k, s) => LOOK[k].xp(s) + ahead[k];
    const infoOf = (k, v) => (k === 'pxp' && v.player ? v.player : LOOK[k].lv(xpOf(k, v.save)));
    const flash = (el) => { el.classList.remove('is-up'); void el.offsetWidth; el.classList.add('is-up'); };
    /** v = { save, player: playerLevelInfo of the bar's XP, here: the place's XP ('pxp', 'fish', 'mine') } */
    function refresh(v) {
        const here = XPS.includes(v.here) && LOOK[v.here].has(v.save) ? v.here : 'pxp';
        last = { ...v, at: here };
        const main = infoOf(here, v);
        const name = here === 'pxp' ? 'Your level' : `${LOOK[here].name} level`;
        star.src = `assets/icon/${LOOK[here].pic}.png`;
        star.alt = tr(here === 'pxp' ? 'XP' : `${LOOK[here].name} XP`);
        setText(levelN, `LV ${main.level}`);
        levelFill.style.width = `${share(main)}%`;
        level.title = tr(`${name}: ${main.max ? 'the highest' : `${num(main.into)} of ${num(main.need)} XP to level ${main.level + 1}`}`);
        for (const k of XPS) if (k !== 'pxp') level.classList.toggle(`lvl--${k}`, here === k);
        // (what the save got that was shown ahead already: taken off what is still to come, not floated again)
        if (had && had.who === v.save.seed) for (const k of XPS) {
            const got = LOOK[k].xp(v.save) - had.real[k];
            if (got > 0 && ahead[k]) ahead[k] -= Math.min(got, ahead[k]);
        }
        const real = Object.fromEntries(XPS.map((k) => [k, LOOK[k].xp(v.save)]));
        const now = Object.fromEntries(XPS.map((k) => [k, xpOf(k, v.save)]));
        const lvs = Object.fromEntries(XPS.map((k) => [k, infoOf(k, v).level]));
        for (const k of XPS) {
            if (k === 'pxp') continue;                                      // (the player's own: floated and flashed by the bar, at at('pxp'))
            if (had && had.who === v.save.seed && now[k] > had[k]) {
                xpFloat(level, now[k] - had[k], LOOK[k].pic, `${LOOK[k].name} XP`, k === here ? 0 : 1 + XPS.indexOf(k));     // (another place's: a row lower)
                if (lvs[k] > had.lv[k]) flash(level);
            }
        }
        if (had && had.here !== here) flash(level);                    // (a new place: its XP comes in with a flash)
        had = { ...now, real, lv: lvs, who: v.save.seed, here };
    }
    /** Where an XP floats up in the bar: the level box. */
    const at = () => level;
    /** XP the page knows is coming (`k`: 'mine'): shown now, the save's own count later taken as it. */
    function coming(k, n) {
        if (!(n > 0) || !XPS.includes(k) || !last) return;
        ahead[k] += n;
        clearTimeout(aheadOff[k]);
        aheadOff[k] = setTimeout(() => { ahead[k] = 0; redraw(); }, 45000);
        redraw();
    }
    /** XP shown as coming that will not come after all (a rock somebody else broke first): taken off again. */
    function back(k, n) {
        if (!(n > 0) || !XPS.includes(k) || !ahead[k]) return;
        ahead[k] = Math.max(0, ahead[k] - n);
        redraw();
    }
    return { refresh, at, coming, back };
}
