// The Deep: the Cave's weekly season, through the gate at the back of the Cave (js/game/deep.js). This week's
// family, the next stage and its monsters, what a stage gives, the leaderboard (the week's and its prizes, or of all
// time: the deepest stage of any week, no prizes). The fight
// itself is played in the arena of the Deep's room (js/ui/cave.js). Only players signed in with a confirmed email are on the
// board; the first three get a prize by letter when the next week starts (Monday, midnight UTC).
import { T } from '../../data/tuning.js';
import { FAMILY_OF } from '../../data/families.js';
import { weekKey, weekEnds, weekFamily, deepNow, deepEnemies, deepInfo, deepDust } from '../../game/deep.js';
import { familyText } from '../../game/describe.js';
import { h, button, num, pix, duration, setText } from '../dom.js';
import { packImg } from './packs.js';
import { dustIcon } from './magic.js';
import { now } from '../platform.js';
import { prizeFor } from '../../game/prizes.js';
import { boardName } from './fishing.js';

const ASK_MS = 30000;
let board = { at: 0, week: '', data: null, asking: false, failed: false };

async function ask(ui) {
    if (board.asking) return;
    board.asking = true;
    try {
        const [r] = await ui.store.look([{ type: 'deepLook' }]);
        board = { at: Date.now(), data: r?.result || board.data, asking: false, failed: !r?.result };
    } catch {
        board = { ...board, asking: false, failed: true, at: Date.now() };
    }
    if (ui.route[0] === 'deepboard') ui.refresh();
}

/** How long until the week ends, kept up to date while it is shown. */
function weekClock() {
    const el = h('p', { class: 'deep-clock soft', title: 'On Monday at midnight UTC the first three get their prize, and the Deep starts over at stage 1' });
    const show = () => {
        const left = weekEnds(now()) - now(), days = Math.floor(left / 86400000);
        setText(el, `New week in ${days ? `${days} d ` : ''}${duration(left - days * 86400000 + 59999)}`);
    };
    show();
    const timer = setInterval(() => { if (!el.isConnected) { clearInterval(timer); return; } show(); }, 15000);
    return el;
}

/** `boardOnly`: the leaderboard alone (the Plaza's leaderboards: js/ui/screens/ranks.js). */
export function deepScreen(ui, { boardOnly = false } = {}) {
    const s = ui.store.save;
    const week = weekKey(now());
    if (board.data && board.data.week !== week) board = { ...board, data: null, at: 0 };
    if (!board.asking && Date.now() - board.at > ASK_MS) setTimeout(() => ask(ui), 0);
    const famId = weekFamily(week);
    const fam = familyText(Object.keys(FAMILY_OF).find((id) => FAMILY_OF[id] === famId));
    const { cleared } = deepNow(s, week);
    const n = cleared + 1;
    const info = deepInfo(n);
    const foes = deepEnemies(week, n).filter(Boolean);

    // the leaderboard: this week's (prizes) or of all time (`deepboard/ever`: the deepest of any week, none)
    const when = ui.route[0] === 'deepboard' && ui.route[1] === 'ever' ? 'ever' : 'week';
    const row = (r) => h('div', { class: `fb-row ${r.k <= 3 ? `fb-${r.k}` : ''} ${r.me ? 'is-me' : ''}`.trim() },
        h('span', { class: 'fb-k' }, `${r.k}`), boardName(r), h('span', { class: 'fb-val fb-num' }, `Stage ${num(r.stage)}`));
    const all = board.data;
    const d = when === 'ever' ? all?.ever : all;           // (`ever`: none from a server of before it)
    const mine = when === 'ever' ? Math.max(s.deep?.best || 0, cleared) : cleared;
    const me = !all || !d ? null : !all.verified
        ? h('div', { class: 'fb-you fb-guest' }, h('span', null, 'Guests are not on it'), button('Add an email', () => ui.go('settings'), { cls: 'btn--go' }))
        : d.mine ? (d.rows.some((r) => r.me) ? null : h('div', { class: 'fb-you' }, row({ name: 'You', me: true, stage: mine, k: d.mine })))
            : h('div', { class: 'fb-you' }, h('span', null, when === 'ever' ? 'Clear stage 1 to be on it' : 'Clear stage 1 this week to be on it'));
    const P = T.deep.prizes.map((b, i) => prizeFor('weekly', 'deep', week, i + 1, null, b));
    const prizes = when === 'ever'
        ? h('div', { class: 'fb-prize' }, h('span', { class: 'fb-daily' }, 'All time · no prizes'))
        : h('div', { class: 'fb-prize', title: `The first three when the week ends: this, by letter, and a badge for good (rows even share a place). Fewer than ${T.prizes.quiet} on it: a smaller pack, half the Stardust` },
            ...P.map((p, i) => h('span', { class: 'fb-thing' }, h('span', { class: `fb-cup fb-cup--${i + 1}` }, `#${i + 1}`),
                ...Object.entries(p.packs || {}).map(([id]) => packImg(id, 'fb-pack')), dustIcon(), ` ${num(p.dust)}`)));
    const whenB = (id, label) => h('button', { type: 'button', class: `seg-b ${when === id ? 'is-on' : ''}`, 'aria-pressed': String(when === id), onClick: () => ui.go(id === 'ever' ? 'deepboard/ever' : 'deepboard') }, label);

    const leaders = h('div', { class: 'fishboard deep-board' },
        h('div', { class: 'seg fb-when' }, whenB('week', 'This week'), whenB('ever', 'All time')),
        prizes,
        when === 'week' ? weekClock() : null,
        !all ? h('p', { class: 'plain fb-wait' }, board.failed ? 'The leaderboard cannot be read now.' : 'Loading...')
            : !d ? h('p', { class: 'plain fb-wait' }, 'All time is not there yet.')
                : d.rows.length ? h('div', { class: 'fb-list' }, d.rows.map(row))
                    : h('p', { class: 'plain fb-wait' }, when === 'ever' ? 'Nobody yet.' : 'Nobody yet this week.'),
        me);
    if (boardOnly) return { el: h('section', { class: 'screen deep' }, leaders), onSync() { ui.refresh(); } };
    return {
        el: h('section', { class: 'screen deep' },
            h('div', { class: 'deep-week' },
                h('p', { class: 'deep-fam' }, h('span', { class: 'soft' }, 'This week: '), h('b', null, fam.name), h('span', { class: 'soft' }, ` · their power: ${fam.threeFace}`)),
                h('p', { class: 'deep-best' }, cleared ? `Deepest this week: stage ${num(cleared)}` : 'Not started this week')),
            h('div', { class: 'deep-next' },
                h('div', { class: 'deep-stage' }, h('span', { class: 'soft' }, info.boss ? 'Boss stage' : 'Next stage'), h('b', null, num(n))),
                h('div', { class: 'deep-foes' }, foes.map((u) => h('span', { class: `deep-foe ${u.elder ? 'is-boss' : ''}`.trim(), title: `${u.elder ? 'Boss ' : ''}${u.name} Lv ${u.level}` }, pix(`assets/mini/${u.cardId}.png`, u.name)))),
                h('div', { class: 'deep-give', title: 'Stardust, the first time each stage is cleared this week' }, dustIcon(), ` +${num(deepDust(n))}`),
                h('p', { class: 'deep-how soft' }, 'They wait in the arena: tap them to fight.')),
            leaders),
        onSync() { ui.refresh(); },
    };
}
