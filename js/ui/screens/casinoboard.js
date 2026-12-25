// The casino's leaderboard, on the wall upstairs (js/game/casino.js CASINO_BOARDS): three tabs, of the day
// and of all time. Only players signed in with a confirmed email are on it. The day's first three on each
// tab get a prize when the day changes (midnight UTC, server/play.js); all time has none.
import { T } from '../../data/tuning.js';
import { casinoStats, GAME_NAMES } from '../../game/casino.js';
import { dateKey, now } from '../platform.js';
import { h, button, icon, num } from '../dom.js';
import { tr } from '../../lang/index.js';
import { packImg } from './packs.js';
import { prizeClock, boardName } from './fishing.js';
import { prizeFor, nextDayKey } from '../../game/prizes.js';

const TABS = { win: 'Biggest win', net: 'Net won', bet: 'Total bet' };
const ASK_MS = 30000;
let board = { at: 0, data: null, asking: false, failed: false };

async function ask(ui) {
    if (board.asking) return;
    board.asking = true;
    try {
        const [r] = await ui.store.look([{ type: 'casinoBoardLook' }]);
        board = { at: Date.now(), data: r?.result || board.data, asking: false, failed: !r?.result };
    } catch {
        board = { ...board, asking: false, failed: true, at: Date.now() };
    }
    if (ui.route[0] === 'casinoboard') ui.refresh();
}

const signed = (n) => `${n > 0 ? '+' : ''}${num(n)}`;
/** What a row shows on its right: the win and its game, the chips won less bet, or the chips bet. */
function value(tab, r) {
    if (tab === 'win') return h('span', { class: 'fb-val fb-num' }, h('small', { class: 'cb-game' }, GAME_NAMES[r.game] || ''), icon('chip', 'Chips'), ` ${signed(r.win)}`);
    if (tab === 'net') return h('span', { class: `fb-val fb-num ${r.net < 0 ? 'cb-down' : ''}` }, icon('chip', 'Chips'), ` ${signed(r.net)}`);
    return h('span', { class: 'fb-val fb-num' }, icon('chip', 'Chips'), ` ${num(r.bet)}`);
}

export function casinoBoardScreen(ui) {
    const tab = TABS[ui.route[1]] ? ui.route[1] : 'win';
    const when = ui.route[2] === 'ever' ? 'ever' : 'day';
    if (!board.asking && Date.now() - board.at > ASK_MS) setTimeout(() => ask(ui), 0);
    const d = board.data?.[when];
    const row = (r, k) => h('div', { class: `fb-row ${k <= 3 ? `fb-${k}` : ''} ${r.me ? 'is-me' : ''}`.trim() },
        h('span', { class: 'fb-k' }, `${k}`), boardName(r), value(tab, r));
    const mineAt = d?.mine?.[tab];
    const mine = casinoStats(ui.store.save, dateKey())[when];
    const me = !board.data ? null : !board.data.verified
        ? h('div', { class: 'fb-you fb-guest' }, h('span', null, 'Guests are not on it'), button('Add an email', () => ui.go('settings'), { cls: 'btn--go' }))
        : mineAt ? (!d[tab].some((r) => r.me) && mine ? h('div', { class: 'fb-you' }, row({ name: tr('You'), me: true, ...mine }, mineAt)) : null)
            : h('div', { class: 'fb-you' }, h('span', null, when === 'day' ? 'Play a game today to be on it' : 'Play a game to be on it'));
    const go = (t, w) => ui.go(`casinoboard/${t}${w === 'ever' ? '/ever' : ''}`);
    const seg = (id) => h('button', { type: 'button', class: `seg-b ${tab === id ? 'is-on' : ''}`, onClick: () => go(id, when) }, TABS[id]);
    const whenB = (id, label) => h('button', { type: 'button', class: `seg-b ${when === id ? 'is-on' : ''}`, onClick: () => go(tab, id) }, label);
    // the day's prizes, as a picture: each place its pack and chips
    const P = T.casino.board.prizes.map((b, i) => prizeFor('daily', `casino.${tab}`, nextDayKey(now()), i + 1, null, b));
    const prizes = when === 'day'
        ? h('div', { class: 'fb-prize cb-prize', title: `The first three when the day changes (midnight UTC): this, by letter (rows even share a place). Fewer than ${T.prizes.quiet} on the tab: a smaller pack, half the chips` },
            ...P.map((p, i) => h('span', { class: 'fb-thing' }, h('span', { class: `fb-cup cb-${i + 1}` }, `#${i + 1}`),
                ...Object.entries(p.packs || {}).map(([id, n]) => [packImg(id, 'fb-pack'), n > 1 ? `x${n}` : '']), icon('chip', 'Chips'), ` ${num(p.chips)}`)),
            prizeClock())
        : h('div', { class: 'fb-prize' }, h('span', { class: 'fb-daily' }, 'All time · no prizes'));
    return {
        // (a casino window: no frame of the menu's, the board as it hangs on the wall: dark, in gold)
        el: h('section', { class: 'screen casino casinoboard' }, h('div', { class: 'fishboard cb-board' },
            h('h2', { class: 'cb-title' }, 'Leaders'),
            h('div', { class: 'seg cb-when' }, whenB('day', 'Today'), whenB('ever', 'All time')),
            h('div', { class: 'seg' }, Object.keys(TABS).map(seg)),
            prizes,
            !board.data ? h('p', { class: 'plain fb-wait' }, board.failed ? 'The leaderboard cannot be read now.' : 'Loading...')
                : d[tab].length ? h('div', { class: 'fb-list' }, d[tab].map((r, i) => row(r, r.k ?? i + 1)))
                    : h('p', { class: 'plain fb-wait' }, when === 'day' ? 'Nobody yet today.' : 'Nobody yet.'),
            me)),
        onSync() {},                       // (what it shows comes from its own question, not the save)
    };
}
