// The Plaza's leaderboards: every leaderboard of the game in one place, a tab each. Each tab is that board itself,
// as at its own place (the Lake's and the River's sign, the casino's wall, the Deep's sign), its own tabs and all.
// The address: #/ranks/<board>/<what that board's own address has after its name>.
import { h } from '../dom.js';
import { fishBoardScreen } from './fishing.js';
import { casinoBoardScreen } from './casinoboard.js';
import { deepScreen } from './deep.js';
import { mineBoardScreen } from './minelog.js';
import { featureOn } from '../../data/features.js';

// (`on`: a board shown only while its feature is: the mine's, while the Mountains are switched on)
const BOARDS = {
    fish: { name: 'Fishing', place: 'fishboard', screen: fishBoardScreen },
    casino: { name: 'Casino', place: 'casinoboard', screen: casinoBoardScreen },
    deep: { name: 'Deepest', place: 'deepboard', screen: (ui) => deepScreen(ui, { boardOnly: true }) },
    mine: { name: 'Mining', place: 'mineboard', screen: mineBoardScreen, on: () => featureOn('mountains') },
};
const shown = () => Object.keys(BOARDS).filter((k) => !BOARDS[k].on || BOARDS[k].on());
const boardOf = (route) => (shown().includes(route[1]) ? route[1] : 'fish');
/** The place of the board a #/ranks address shows (seen there: its own place's pinned note goes, js/ui/main.js). */
export const ranksPlace = (route) => BOARDS[boardOf(route)].place;

export function ranksScreen(ui) {
    const id = boardOf(ui.route), b = BOARDS[id];
    // the board sees the address it has at its own place, and its tabs go to ours
    const inner = Object.create(ui, {
        route: { get: () => { const r = ui.route; return r[0] === 'ranks' && boardOf(r) === id ? [b.place, ...r.slice(2)] : r; } },
        go: { value: (path) => ui.go(path && path.split('/')[0] === b.place ? `ranks/${id}${path.slice(b.place.length)}` : path) },
    });
    const screen = b.screen(inner);
    const tab = (k) => h('button', { type: 'button', class: `seg-b ${k === id ? 'is-on' : ''}`, 'aria-pressed': String(k === id), onClick: () => ui.go(`ranks/${k}`) }, BOARDS[k].name);
    return { ...screen, el: h('section', { class: 'screen ranks' }, h('div', { class: 'seg ranks-tabs' }, shown().map(tab)), screen.el) };
}
