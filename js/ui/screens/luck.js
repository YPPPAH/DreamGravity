// The Luck level (js/game/luck.js): the sheet the top bar's clover opens, and the same facts for the wiki's Level tab.
// Few words: the level, its bar, the luck it gives, the casino XP left today, and the prizes of the next levels (what
// gives XP: the wiki's Level tab, with the same facts and the table).
import { T } from '../../data/tuning.js';
import { luckLevelInfo, luckXp, levelPts, luckPrize, casinoLuckLeft } from '../../game/luck.js';
import { h, icon, num, button } from '../dom.js';
import { t, said } from '../../lang/index.js';
import { packImg, packName } from './packs.js';

const clover = () => icon('luck', 'Luck');
/** "+0.12": a Luck level's points. */
export const ptsText = (pts) => `+${pts.toFixed(2)}`;

/** The level, the bar to the next one, and how far along it is. */
export function luckLine(save) {
    const lv = luckLevelInfo(luckXp(save));
    return h('div', { class: 'xpline luck-line' },
        h('span', { class: 'xpline-lv' }, clover(), ` LV ${num(lv.level)}`),
        h('div', { class: 'xp-bar xp-bar--luck' }, h('div', { class: 'xp-fill', style: { width: `${Math.floor(lv.into * 100 / lv.need)}%` } })),
        h('span', { class: 'xpline-n' }, `${num(lv.into)}/${num(lv.need)}`));
}

/** The luck now (everywhere, and at the casino), what gives Luck XP, and the next levels' prizes. `table`: false in the
 *  clover's sheet (the user, 2026-12-24: the XP table is the wiki's; the sheet keeps the casino's limit as one line). */
export function luckFacts(save, dateKey, table = true) {
    const lv = luckLevelInfo(luckXp(save)).level;
    const pts = levelPts(lv), most = T.luck.casino.most;
    const X = T.luck.xp, K = T.luck.casino;
    const row = (what, xp, cls = '') => h('tr', { class: cls }, h('td', null, what), h('td', { class: 'level-xp' }, clover(), ` ${xp}`));
    const left = dateKey ? casinoLuckLeft(save, dateKey) : K.dayMost;
    const next = Array.from({ length: 5 }, (_, i) => lv + 1 + i);
    return [
        h('div', { class: 'luck-pts', data: { pts: String(pts) } },
            h('span', { class: 'luck-pts-n' }, ptsText(pts)),
            h('span', { class: 'luck-pts-at' }, h('b', null, 'casino '), ptsText(Math.min(pts, most)), h('span', { class: 'soft' }, ` / ${ptsText(most)}`))),
        table ? null : h('p', { class: 'luck-casino' + (left ? '' : ' is-shut') }, clover(), h('b', null, ` ${num(left)}`), ` / ${num(K.dayMost)} casino XP left today`),
        !table ? null : h('table', { class: 'wiki-table level-table luck-table', data: { table: 'xp' } },
            h('thead', null, h('tr', null, h('th', null, 'Gamble'), h('th', null, clover(), ' XP'))),
            h('tbody', null,
                row('Pack opened', X.pack),
                row('Upgrade try', X.upgrade),
                row('Regrind', X.reroll),
                row('Mystery pack', X.mystery),
                row('Geode', X.geode),
                row(h('span', null, `Casino: ${K.chipsPerXp} chips bet`, h('span', { class: 'soft' }, ` · ${num(left)} left today`)), 1, left ? '' : 'is-shut'))),
        h('div', { class: 'luck-track', data: { table: 'prizes' } },
            next.map((l) => h('div', { class: `luck-step${l % T.luck.prize.every === 0 ? ' is-big' : ''}`, data: { level: String(l) } },
                h('span', { class: 'luck-step-lv' }, `LV ${num(l)}`),
                h('span', { class: 'luck-step-packs' }, Object.keys(luckPrize(l).packs).map((p) => packImg(p, 'pack-img--small'))),
                h('span', { class: 'luck-step-pts' }, ptsText(levelPts(l)))))),
    ];
}

/** The sheet the top bar's clover opens. */
export function showLuck(ui, dateKey) {
    const save = ui.store.save;
    const close = ui.modal(h('div', { class: 'level-sheet luck-sheet' },
        h('h2', { class: 'head' }, clover(), ' Luck'),
        luckLine(save),
        luckFacts(save, dateKey, false),
        h('div', { class: 'row' }, button('Close', () => close(), { cls: 'btn--go' }))),
    { cls: 'sheet--small' });
}

/** What a Luck level reached gave, for a toast: "Luck 10! +1 Lucky Pack, +1 Pack of Packs". */
export function luckUpText(level, packs) {
    const got = Object.entries(packs).map(([p, n]) => t('+{n} {pack}', { n, pack: packName(p) }, 'luck')).join(', ');
    return t('Luck {n}! {list}', { n: num(level), list: said(got) });
}
