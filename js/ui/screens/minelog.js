// The Mountains' two boards by the mine (js/game/minelog.js).
// The Mine log: every card the mine gives, as the fish log shows the Lake's fish: a row for each rarity, how many of each
// were found in the mine, the ones not found yet as outlines. The Swift Boots on a row of their own, Relic, between
// Epic and Treasure (the owner's ask, 2026-12-25).
// The leaderboard: the most blocks broken and the Mining level (the most Mining XP), of the day and of all time, as the
// fishing leaderboard; only players signed in with a confirmed email are on it. The day's first three on each tab get a
// prize by letter (since 0.48.56: js/game/ops.js minePrize), shown as the fishing one's.
import { T, RARITY } from '../../data/tuning.js';
import { CARDS } from '../../data/cards.js';
import { MINE_FINDS, loggedOf, mineStats } from '../../game/minelog.js';
import { isRelic } from '../../game/relics.js';
import { miningInfo } from '../../game/mine.js';
import { dateKey, now } from '../platform.js';
import { designEl } from '../card.js';
import { h, button, icon, num } from '../dom.js';
import { prizeClock, boardName } from './fishing.js';
import { prizeFor, nextDayKey } from '../../game/prizes.js';
import { packImg } from './packs.js';

/** "12/27": the mine's finds a save found. */
export const minelogStatus = (save) => `${MINE_FINDS.filter((id) => loggedOf(save, id) > 0).length}/${MINE_FINDS.length}`;

// The rows: the game's rarities in order, and the Relic row (the Swift Boots') right after Epic.
const ROWS = (() => { const r = Object.keys(RARITY); r.splice(r.indexOf('epic') + 1, 0, 'relic'); return r; })();
const rowOf = (id) => (isRelic(id) ? 'relic' : CARDS[id].rarity);
// (a row's name as its cards' tags say it: a material of the lowest rarity reads Common, js/ui/card.js)
const rowName = (r) => (r === 'junk' ? 'Common' : r === 'relic' ? 'Relic' : RARITY[r].name);
// (the Relic row's tag: old bronze, apart from the Epic's lilac and the Treasure's gold: mine)
const rowTag = (r) => (r === 'relic' ? '#e8a060' : RARITY[r].colors.tag);

/** The Mine log: every find of the mine as a card, a row for each rarity (in the game's order, the Relic row after Epic);
 *  not found yet, its outline. */
export function mineLogScreen(ui) {
    const s = ui.store.save;
    const got = MINE_FINDS.filter((id) => loggedOf(s, id) > 0).length;
    const rows = ROWS.filter((r) => MINE_FINDS.some((id) => rowOf(id) === r));
    return {
        el: h('section', { class: 'screen fishlog minelog' },
            h('h2', { class: 'head' }, `Mine log ${got}/${MINE_FINDS.length}`),
            rows.map((r) => {
                const ids = MINE_FINDS.filter((id) => rowOf(id) === r);
                return h('div', { class: 'fish-row', data: { rarity: r } },
                    h('div', { class: 'fish-row-head' },
                        h('span', { class: 'odds-tag fish-row-tag', style: { '--c': rowTag(r) } }, rowName(r), ` ${ids.filter((id) => loggedOf(s, id) > 0).length}/${ids.length}`)),
                    h('div', { class: 'fish-cards' }, ids.map((id) => {
                        const n = loggedOf(s, id);
                        const el = designEl(CARDS[id], { found: n > 0, note: n ? `x${num(n)}` : '' });
                        el.dataset.find = id;
                        el.classList.add('fish-entry');
                        if (!n) el.classList.add('is-unknown');
                        return el;
                    })));
            })),
    };
}

const TABS = { blocks: 'Most blocks broken', level: 'Mining level' };
const ASK_MS = 30000;
let board = { at: 0, data: null, asking: false, failed: false };

async function ask(ui) {
    if (board.asking) return;
    board.asking = true;
    try {
        const [r] = await ui.store.look([{ type: 'mineBoardLook' }]);
        board = { at: Date.now(), data: r?.result || board.data, asking: false, failed: !r?.result };
    } catch {
        board = { ...board, asking: false, failed: true, at: Date.now() };
    }
    if (ui.route[0] === 'mineboard') ui.refresh();
}

/** What a row shows on its right: the blocks broken; the Mining XP got today, or of all time with the level it makes. */
function value(tab, r, when) {
    if (tab === 'blocks') return h('span', { class: 'fb-val fb-num', title: when === 'ever' ? 'Blocks broken in all' : 'Blocks broken today' }, num(r.cells));
    if (when === 'day') return h('span', { class: 'fb-val fb-num', title: 'Mining XP got today' }, icon('mxp', 'Mining XP'), ` +${num(r.xp)} XP`);
    return h('span', { class: 'fb-val fb-num', title: 'Mining XP in all' }, h('small', { class: 'mb-lv' }, `Level ${miningInfo(r.xp).level}`), icon('mxp', 'Mining XP'), ` ${num(r.xp)} XP`);
}

/** The day's prizes, as a picture (as the fishing leaderboard's): #1, #2, #3 -> their pack, and the time to a new day. */
const prizesOf = (tab) => h('div', { class: 'fb-prize cb-prize', title: `The first three when the day changes (midnight UTC): this, by letter (rows even share a place). Fewer than ${T.prizes.quiet} on the tab: a smaller pack` },
    ...T.mining.board.prizes.map((b, i) => prizeFor('daily', `mine.${tab}`, nextDayKey(now()), i + 1, null, b)).map((p, i) => h('span', { class: 'fb-thing' }, h('span', { class: `fb-cup cb-${i + 1}` }, `#${i + 1}`),
        ...Object.entries(p.packs || {}).map(([id, n]) => [packImg(id, 'fb-pack'), n > 1 ? `x${n}` : '']))),
    prizeClock());

export function mineBoardScreen(ui) {
    const tab = TABS[ui.route[1]] ? ui.route[1] : 'blocks';
    const when = ui.route[2] === 'ever' ? 'ever' : 'day';
    if (!board.asking && Date.now() - board.at > ASK_MS) setTimeout(() => ask(ui), 0);
    const d = board.data?.[when];
    const row = (r, k) => h('div', { class: `fb-row ${k <= 3 ? `fb-${k}` : ''} ${r.me ? 'is-me' : ''}`.trim() },
        h('span', { class: 'fb-k' }, `${k}`), boardName(r), value(tab, r, when));
    // (where the player stands: their row when off the list; else why they are not on it)
    const mineAt = d?.mine?.[tab];
    const mine = mineStats(ui.store.save, dateKey())[when];
    const me = !board.data ? null : !board.data.verified
        ? h('div', { class: 'fb-you fb-guest' }, h('span', null, 'Guests are not on it'), button('Add an email', () => ui.go('settings'), { cls: 'btn--go' }))
        : mineAt ? (!d[tab].some((r) => r.me) && mine ? h('div', { class: 'fb-you' }, row({ name: 'You', me: true, ...mine }, mineAt)) : null)
            : h('div', { class: 'fb-you' }, h('span', null, when === 'day' ? 'Dig in the mine today to be on it' : 'Dig in the mine to be on it'));
    const go = (t, w) => ui.go(`mineboard/${t}${w === 'ever' ? '/ever' : ''}`);
    const seg = (id) => h('button', { type: 'button', class: `seg-b ${tab === id ? 'is-on' : ''}`, onClick: () => go(id, when) }, TABS[id]);
    const whenB = (id, label) => h('button', { type: 'button', class: `seg-b ${when === id ? 'is-on' : ''}`, onClick: () => go(tab, id) }, label);
    return {
        el: h('section', { class: 'screen fishboard mineboard' },
            h('div', { class: 'seg fb-when' }, whenB('day', 'Today'), whenB('ever', 'All time')),
            h('div', { class: 'seg' }, Object.keys(TABS).map(seg)),
            when === 'day' ? prizesOf(tab) : h('div', { class: 'fb-prize' }, h('span', { class: 'fb-daily' }, 'All time · no prizes')),
            !board.data ? h('p', { class: 'plain fb-wait' }, board.failed ? 'The leaderboard cannot be read now.' : 'Loading...')
                : d[tab].length ? h('div', { class: 'fb-list' }, d[tab].map((r, i) => row(r, r.k ?? i + 1)))
                    : h('p', { class: 'plain fb-wait' }, when === 'day' ? 'Nobody yet today.' : 'Nobody yet.'),
            me),
        onSync() {},                       // (what it shows comes from its own question, not the save)
    };
}
