// The player's own level: the sheet the top bar's "LV" opens, and the same facts for the wiki. Every
// number is read from the rules (js/game/player.js, T.player), for the stage this player is at.
import { T } from '../../data/tuning.js';
import { playerLevelInfo, playerLevel, winXp, unlockList, unlocksOn, playerTrackBetween, isOpen } from '../../game/player.js';
import { LEVEL_CLOTHES } from '../../game/rewards.js';
import { clothName } from '../../data/looks.js';
import { h, icon, num, button } from '../dom.js';
import { SCENES } from '../scenes.js';
import { packImg, packName } from './packs.js';
import { playerShare, orderPlayerXp } from '../../game/levelups.js';

/** What a level opens, in words: a place of the world by its name, or a thing the rules know. */
const PERKS = { forest: () => 'The Forest', lake: () => 'The Lake: fishing', petshop: () => 'Pet shop', smithy: () => 'Blacksmith', jeweler: () => 'Jeweler', advent: () => 'Advent calendar', mountains: () => 'The Mountains',
    swap: () => 'Trading', trips: () => 'Expeditions', hunt: () => 'Daily Hunt', town: () => 'Town projects', hollow: () => 'Giant\'s Hollow', merchants: () => 'Travelling merchants' };           // (with another player: a right click on them, js/ui/livetrade.js)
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
        // the other levels and the orders (B37: js/game/levelups.js), a share of this level
        h('table', { class: 'wiki-table level-table', data: { table: 'more' } },
            h('thead', null, h('tr', null, h('th', null, 'Also'), h('th', null, star(), ' for you'))),
            h('tbody', null,
                row('Fishing level', 'each one reached', playerShare(save, T.player.levelUps.fishing)),
                row('Mining level', 'each one reached', playerShare(save, T.player.levelUps.mining)),
                row('Luck level', 'each one reached', playerShare(save, T.player.levelUps.luck)),
                row('An order', 'the mine\'s board, the fisher\'s', orderPlayerXp(save)))),
        h('table', { class: 'wiki-table level-table', data: { table: 'opens' } },
            h('thead', null, h('tr', null, h('th', null, 'Level'), h('th', null, 'Opens'))),
            // (open: its level reached, or kept from before the levels moved, isOpen: bug hunt 5)
            h('tbody', null, unlocksOn().map((u) => h('tr', { class: isOpen(save, u.id) ? 'is-open' : 'is-shut', data: { unlock: u.id } },
                h('td', { class: 'level-at' }, `LV ${u.level}`), h('td', null, unlockName(u.id), isOpen(save, u.id) ? h('span', { class: 'level-tick', 'aria-label': 'open' }, ' ✓') : null))))),
        h('table', { class: 'wiki-table level-table', data: { table: 'gives' } },
            h('thead', null, h('tr', null, h('th', null, 'Level'), h('th', null, 'Gives'))),
            h('tbody', null, levelGifts().map((g) => h('tr', { class: level >= g.level ? 'is-open' : 'is-shut', data: { level: g.level } },
                h('td', { class: 'level-at' }, `LV ${g.level}`),
                h('td', { class: 'level-gifts' },
                    ...Object.entries(g.packs).map(([p, n]) => h('span', { class: 'level-gift', title: packName(p) }, packImg(p, 'level-pack'), n > 1 ? `x${n}` : null)),
                    g.daily ? h('span', { class: 'level-gift', title: `Daily Hunt: ${packName(g.daily)}` }, 'Daily Hunt ', packImg(g.daily, 'level-pack')) : null,
                    ...g.clothes.map((id) => h('span', { class: 'level-gift' }, clothName(id))),
                    level >= g.level ? h('span', { class: 'level-tick', 'aria-label': 'reached' }, ' ✓') : null))))),
    ];
}

/** The toast of the track rewards paid for the levels above `from` up to `to` (null: none of them gives anything). */
export function trackUpText(from, to) {
    const due = playerTrackBetween(from, to);
    if (!due.length) return null;
    const packs = {};
    for (const r of due) for (const [p, n] of Object.entries(r.packs || {})) packs[p] = (packs[p] || 0) + n;
    const got = Object.entries(packs).map(([p, n]) => `+${n} ${packName(p)}`).join(', ');
    return `${due.length === 1 ? `Level ${due[0].level} reward` : `Level rewards ${due[0].level}-${due.at(-1).level}`}: ${got}`;
}

/** What the levels give besides what they open, the lowest first: the track's packs (T.player.track), the Daily
 * Hunt's better pack (T.rewards.dailyByLevel) and an outfit earned by a level (js/game/rewards.js). [{ level, packs, daily, clothes }] */
export function levelGifts() {
    const at = {};
    const of = (lv) => (at[lv] ||= { level: lv, packs: {}, daily: null, clothes: [] });
    for (const r of playerTrackBetween(0, Infinity)) Object.assign(of(r.level).packs, r.packs);
    for (const [lv, pack] of T.rewards.dailyByLevel) if (lv > 1) of(lv).daily = pack;
    for (const [id, lv] of Object.entries(LEVEL_CLOTHES)) of(lv).clothes.push(id);
    return Object.values(at).sort((a, b) => a.level - b.level);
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
