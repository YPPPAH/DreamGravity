// The player's own level: the sheet the top bar's "LV" opens, and the same facts for the wiki. Every
// number is read from the rules (js/game/player.js, T.player), for the stage this player is at.
import { T } from '../../data/tuning.js';
import { playerLevelInfo, playerLevel, winXp, unlockList } from '../../game/player.js';
import { h, icon, num, button } from '../dom.js';
import { SCENES } from '../scenes.js';

/** What a level opens, in words: a place of the world by its name, or a thing the rules know. */
const PERKS = { forest: () => 'The Forest', lake: () => 'The Lake: fishing', petshop: () => 'Pet shop', smithy: () => 'Blacksmith', jeweler: () => 'Jeweler', advent: () => 'Advent calendar', mountains: () => 'The Mountains' };
export function unlockName(id) {
    if (PERKS[id]) return PERKS[id]();
    if (T.packs[id]) return T.packs[id].name;
    for (const scene of Object.values(SCENES)) if (scene.places[id]) return scene.places[id].name;
    return id;
}

const star = () => icon('pxp', 'XP');

/** The level, the bar to the next one, and how far along it is. */
export function levelLine(save) {
    const lv = playerLevelInfo(save.player.xp);
    return h('div', { class: 'xpline level-line' },
        h('span', { class: 'xpline-lv' }, `LV ${lv.level}`),
        h('div', { class: 'xp-bar xp-bar--you' }, h('div', { class: 'xp-fill', style: { width: `${Math.floor(lv.into * 100 / lv.need)}%` } })),
        h('span', { class: 'xpline-n' }, `${num(lv.into)}/${num(lv.need)}`));
}

/** What each kind of win gives this player now, and what the levels open: two small tables. */
export function levelFacts(save) {
    const cleared = save.progress.cleared;
    const farmAt = save.farm.stage || cleared || 1;
    const row = (what, where, xp, cls = '') => h('tr', { class: cls }, h('td', null, what, where ? h('span', { class: 'soft' }, ` ${where}`) : null), h('td', { class: 'level-xp' }, star(), ` ${num(xp)}`));
    const level = playerLevel(save);
    return [
        h('table', { class: 'wiki-table level-table', data: { table: 'wins' } },
            h('thead', null, h('tr', null, h('th', null, 'A win'), h('th', null, star(), ' for you'))),
            h('tbody', null,
                row('Farm', `stage ${num(farmAt)}`, winXp.farm(farmAt)),
                cleared ? row(`Stage ${num(cleared)}`, 'again, by hand', winXp.hand(cleared)) : null,
                row(`Stage ${num(cleared + 1)}`, 'the first time', winXp.newStage(cleared + 1), 'is-mine'),
                row('Daily Hunt', 'once a day', winXp.daily(cleared + 1), 'is-mine'))),
        h('table', { class: 'wiki-table level-table', data: { table: 'opens' } },
            h('thead', null, h('tr', null, h('th', null, 'Level'), h('th', null, 'Opens'))),
            h('tbody', null, unlockList().map((u) => h('tr', { class: level >= u.level ? 'is-open' : 'is-shut', data: { unlock: u.id } },
                h('td', { class: 'level-at' }, `LV ${u.level}`), h('td', null, unlockName(u.id), level >= u.level ? h('span', { class: 'level-tick', 'aria-label': 'open' }, ' ✓') : null))))),
    ];
}

/** The sheet the top bar's level opens. */
export function showLevel(ui) {
    const save = ui.store.save;
    const close = ui.modal(h('div', { class: 'level-sheet' },
        h('h2', { class: 'head' }, 'Your level'),
        levelLine(save),
        levelFacts(save),
        h('div', { class: 'row' }, button('Close', () => close(), { cls: 'btn--go' }))),
    { cls: 'sheet--small' });
}
