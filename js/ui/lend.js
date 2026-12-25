// Helpers lent to friends, on the squad screen (the Cave's camp and the chest's Squad tab). The rules: js/game/lend.js;
// the numbers: js/data/tuning/lend.js; the looks: css/lend.css; the server's side: server/lend.js.
// One panel after the three slots: the player's own helper (a "+" to pick a creature to lend, its card once lent) and the
// Stardust it won for friends this week, of the weekly cap; then a row of the friends' helpers, each its card with its
// friend's name under it. A tap on one takes it into slot 3 for the Cave's fights; a tap on it again sends it back. Slot
// 3's head wears the taken one's name. Only players with a confirmed email lend and take (the server shows a guest none).
import { T } from '../data/tuning.js';
import { CARDS } from '../data/cards.js';
import { featureOn, switchesRead } from '../data/features.js';
import { lendOf, lentHelper, weekWins } from '../game/lend.js';
import { awayUids } from '../game/expeditions.js';
import { weekKey } from '../game/deep.js';
import { now } from './platform.js';
import { uidOf } from '../game/cards.js';
import { h, button, icon, num, pix } from './dom.js';
import { cardEl, pickCard } from './card.js';
import { filteredGrid } from './screens/cards.js';
import { dustIcon } from './screens/magic.js';
import { t } from '../lang/index.js';

const ASK_MS = 60000;                    // (the friends' helpers, looked at again when the squad is opened after this long)
let seen = { at: -Infinity, data: null, asking: false, failed: false };
const view = { element: 'all', sort: 'value' };
const shown = (ui) => ui.route[0] === 'tent' || (ui.route[0] === 'chest' && ui.route[1] === 'squad');
// (on once the server said so: it starts off, js/data/features.js `start`)
const lendOn = () => switchesRead() && featureOn('lend');

async function ask(ui) {
    if (seen.asking) return;
    seen = { ...seen, asking: true };
    try {
        const [r] = await ui.store.look([{ type: 'lendLook' }]);
        seen = { at: Date.now(), data: r?.result || seen.data, asking: false, failed: !r?.result };
    } catch {
        seen = { ...seen, at: Date.now(), asking: false, failed: true };
    }
    if (shown(ui)) ui.refresh();
}

/** The friend's helper this save took, as last seen ({ to, name, c, e, b }), or null. */
const takenOf = (save) => {
    const to = lendOf(save).take;
    return to ? seen.data?.helpers?.find((f) => f.to === to) || { to, name: '', c: null } : null;
};

/** A helper's card: a card of its owner's, so no menu of the player's own on it (js/ui/cardmenu.js reads data-uid). */
function helperCard(f, { onClick, badge = null, on = false }) {
    const el = cardEl(f.c, { onClick, badge, cls: `lend-card${on ? ' is-on' : ''}`, links: { equipment: f.e || null, blessing: f.b || null } });
    delete el.dataset.uid;
    el.setAttribute('aria-pressed', String(on));
    return el;
}

/** The panel after the slots, or null while helpers are switched off. */
export function lendPanel(ui) {
    if (!lendOn()) return null;
    const s = ui.store.save;
    const head = (...more) => h('h2', { class: 'head head--row' }, h('span', { class: 'slot-name' }, icon('lend', ''), 'Helpers'), ...more);
    // (a guest lends none and takes none: their helper would be seen by nobody, and the server finds none for them)
    if (!ui.cloud?.user()?.verified) return h('div', { class: 'panel lend' }, head(), h('p', { class: 'plain soft lend-email' }, 'Add an email in Settings to lend and take helpers.'));
    if (Date.now() - seen.at >= ASK_MS && !seen.asking) ask(ui);
    const l = lendOf(s);
    const mine = l.uid ? s.cards[l.uid] : null;
    const lent = lentHelper(s, awayUids(s));
    const most = weekWins();
    // (this week's wins: as the server last said, on the look or in the save's last pay, whichever is newer)
    const wins = Math.max(seen.data?.week === weekKey(now()) ? seen.data?.mine?.wins || 0 : 0, l.week === weekKey(now()) ? l.wins : 0);
    // the player's own: its card (a tap: another, or none), or the "+" (a tap: pick one)
    const own = mine
        ? h('div', { class: 'lend-own' }, cardEl(mine, { onClick: () => pickHelper(ui), cls: 'lend-card', badge: lent ? null : 'Away', links: { equipment: lent?.e?.card || null, blessing: lent?.b?.card || null } }))
        : h('button', { type: 'button', class: 'part-empty lend-plus', onClick: () => pickHelper(ui), 'aria-label': 'Lend a creature to your friends' },
            h('span', { class: 'part-plus' }, '+'), h('span', { class: 'part-role' }, 'Lend'));
    const week = h('span', { class: `lend-week${wins >= most ? ' is-full' : ''}`, title: `Stardust from your helper's wins for friends this week (${T.lend.dust} a win, ${T.lend.weekMost} at most)` },
        dustIcon(), h('b', null, `${num(Math.min(wins, most) * T.lend.dust)}/${num(T.lend.weekMost)}`));
    return h('div', { class: 'panel lend' }, head(week),
        h('div', { class: 'lend-body' },
            h('div', { class: 'lend-mine' }, own, h('span', { class: 'part-sub' }, t('Yours', null, 'lend'))),
            h('div', { class: 'lend-friends' }, friendsRow(ui))));
}

/** The friends' helpers: each its card, its friend's name under it. */
function friendsRow(ui) {
    if (!seen.data) return h('p', { class: 'plain soft' }, seen.failed ? 'Your friends\' helpers cannot be seen now.' : '…');
    const s = ui.store.save;
    const take = lendOf(s).take;
    const list = seen.data.helpers || [];
    if (!list.length) return h('p', { class: 'plain soft' }, 'No friend lends a helper yet.');
    return h('div', { class: 'lend-row', role: 'group', 'aria-label': 'Friends\' helpers' }, list.map((f) => {
        const on = f.to === take;
        const toggle = () => { if (ui.act({ type: 'lendTake', to: on ? null : f.to })) ui.refresh(); };
        return h('div', { class: 'lend-friend' },
            helperCard(f, { onClick: toggle, badge: on ? 'Slot 3' : null, on }),
            h('span', { class: 'lend-name', title: f.name, translate: f.name ? 'no' : null }, f.name || 'A friend'));      // (a friend's name as they wrote it)
    }));
}

/** Slot 3's tag while a friend's helper is taken: their name (it fights there in the Cave's fights), or null. */
export function helperTag(ui) {
    if (!lendOn()) return null;
    const f = takenOf(ui.store.save);
    if (!f) return null;
    return h('span', { class: 'lend-tag', title: `In the Cave's fights, ${f.name || 'your friend'}'s helper fights in this slot` },
        icon('lend', ''), f.c ? pix(`assets/mini/${f.c.id}.png`, '', 'lend-tag-pic') : null,
        f.name ? h('span', { translate: 'no' }, f.name) : 'Friend');
}

/** The picker of the player's own helper: their creatures at home; the one lent lit. */
function pickHelper(ui) {
    const s = ui.store.save;
    const away = new Set(awayUids(s));
    const l = lendOf(s);
    const list = Object.values(s.cards).filter((c) => CARDS[c.id].kind === 'creature' && !away.has(uidOf(c)));
    const choose = (uid) => { if (ui.act({ type: 'lendSet', uid })) { close(); ui.refresh(); } };
    const row = (card) => {
        const uid = uidOf(card);
        return pickCard(card, { on: uid === l.uid, tag: uid === l.uid ? 'Lent' : null, uid, onClick: () => choose(uid) });
    };
    const close = ui.modal(h('div', { class: 'pick' },
        h('h2', { class: 'head head--row' }, icon('lend', ''), 'Your helper'),
        list.length ? filteredGrid(list, view, row, { levelName: 'Level' }) : h('p', { class: 'plain' }, 'You have no creatures at home.'),
        h('div', { class: 'row' },
            l.uid ? button('Lend none', () => choose(null)) : null,
            button('Close', () => close(), { cls: 'btn--go' }))),
    { cls: 'sheet--wide' });
}

/** What a fight's start said of the friend's helper taken: it went home (its friend lends another, or none). */
export function helperGone(ui, result, name = '') {
    if (result?.gone) ui.toast(`${name || 'Your friend'}'s helper went home. Your own slot 3 fights.`);
}
/** The name of the friend whose helper is taken, as last seen ('' when none). */
export const takenName = (save) => takenOf(save)?.name || '';

/** The Victory line of a fight won with a friend's helper: its friend's name, and the Stardust it won them. */
export function helperWinLine(helper) {
    if (!helper) return null;
    const f = seen.data?.helpers?.find((x) => x.to === helper.to);
    const full = !!f?.full;
    return h('p', { class: 'win-line lend-win', title: full ? `${helper.name}'s helper has won all its Stardust this week` : `${helper.name}'s helper won Stardust for ${helper.name}` },
        icon('lend', ''), helper.name ? [' ', h('span', { translate: 'no' }, helper.name), ' '] : ' Friend ', full ? null : [dustIcon(), ` +${num(T.lend.dust)}`]);
}
