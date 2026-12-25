// The big present in front of the Plaza's Christmas tree (js/game/present.js): what it holds, every pack the game has,
// T.present.each of each, shown as the Index's rows show what they give (a pack's picture and its count), and one Claim on
// Christmas Day or the day after (T.present.days). On the other days the button says when (the owner's ask, 2026-12-25).
import { T } from '../../data/tuning.js';
import { presentDay, presentPacks, presentOpened } from '../../game/present.js';
import { h, button } from '../dom.js';
import { dateKey } from '../platform.js';
import { packImg, packName } from './packs.js';

export function presentScreen(ui) {
    const s = ui.store.save;
    const d = presentDay(dateKey());
    const opened = !!d && presentOpened(s, d.year);
    const ready = !!d && d.day && !opened;
    const claim = () => {
        const r = ui.act({ type: 'openPresent' });
        if (!r?.packs) return;
        const all = Object.values(r.packs).reduce((a, n) => a + n, 0);
        ui.toast(`+${all} packs (in the chest)`);
        ui.refresh();
    };
    const when = opened ? 'Opened' : d?.after ? `Next ${T.present.day} December` : `${T.present.day} December`;
    return {
        el: h('section', { class: `screen present ${ready ? '' : 'is-shut'}`.trim() },
            h('div', { class: 'present-packs' }, presentPacks().map(([id, n]) =>
                h('span', { class: 'present-pack', title: packName(id) }, packImg(id), h('b', null, `x${n}`)))),
            ready ? button('Claim', claim, { cls: 'btn--go present-claim' }) : button(when, null, { cls: 'present-claim', disabled: true })),
    };
}
