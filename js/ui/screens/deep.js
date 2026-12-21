// The Deep: the Cave's weekly season, through the gate at the back of the Cave (js/game/deep.js). This week's
// family, the next stage and its monsters, what a stage gives, the week's leaderboard and its prizes. The fight
// itself is played in the arena of the Deep's room (js/ui/cave.js). Only players signed in with a confirmed email are on the
// board; the first three get a prize by letter when the next week starts (Monday, midnight UTC).
import { T } from '../../data/tuning.js';
import { FAMILY_OF } from '../../data/families.js';
import { weekKey, weekEnds, weekFamily, deepNow, deepEnemies, deepInfo, deepDust } from '../../game/deep.js';
import { familyText } from '../../game/describe.js';
import { h, button, num, pix, duration } from '../dom.js';
import { packImg } from './packs.js';
import { dustIcon } from './magic.js';
import { now } from '../platform.js';
import { prizeFor } from '../../game/prizes.js';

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
        el.textContent = `New week in ${days ? `${days} d ` : ''}${duration(left - days * 86400000 + 59999)}`;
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

    const row = (r) => h('div', { class: `fb-row ${r.k <= 3 ? `fb-${r.k}` : ''} ${r.me ? 'is-me' : ''}`.trim() },
        h('span', { class: 'fb-k' }, `${r.k}`), h('span', { class: 'fb-name' }, r.name), h('span', { class: 'fb-val fb-num' }, `Stage ${num(r.stage)}`));
    const d = board.data;
    const me = !d ? null : !d.verified
        ? h('div', { class: 'fb-you fb-guest' }, h('span', null, 'Guests are not on it'), button('Add an email', () => ui.go('settings'), { cls: 'btn--go' }))
        : d.mine ? (d.rows.some((r) => r.me) ? null : h('div', { class: 'fb-you' }, row({ name: 'You', me: true, stage: cleared, k: d.mine })))
            : h('div', { class: 'fb-you' }, h('span', null, 'Clear stage 1 to be on it'));
    const P = T.deep.prizes.map((b, i) => prizeFor('weekly', 'deep', week, i + 1, null, b));
    const prizes = h('div', { class: 'fb-prize', title: `The first three when the week ends: this, by letter, and a badge for good (rows even share a place). Fewer than ${T.prizes.quiet} on it: a smaller pack, half the Stardust` },
        ...P.map((p, i) => h('span', { class: 'fb-thing' }, h('span', { class: `fb-cup fb-cup--${i + 1}` }, `#${i + 1}`),
            ...Object.entries(p.packs || {}).map(([id]) => packImg(id, 'fb-pack')), dustIcon(), ` ${num(p.dust)}`)));

    const leaders = h('div', { class: 'fishboard deep-board' },
        h('h3', { class: 'deep-h' }, 'Deepest this week'),
        prizes,
        weekClock(),
        !d ? h('p', { class: 'plain fb-wait' }, board.failed ? 'The leaderboard cannot be read now.' : 'Loading...')
            : d.rows.length ? h('div', { class: 'fb-list' }, d.rows.map(row))
                : h('p', { class: 'plain fb-wait' }, 'Nobody yet this week.'),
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
