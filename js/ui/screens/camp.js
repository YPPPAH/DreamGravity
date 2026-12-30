// The Camp at the Forest's way in: which one creature the player brings. It walks behind them and
// fights every wild creature they tap. (The squad's first creature, until another is picked here.)
import { CARDS } from '../../data/cards.js';
import { valueOf, uidOf } from '../../game/cards.js';
import { awayUids } from '../../game/expeditions.js';
import { buddyOf } from '../../game/forest.js';
import { h } from '../dom.js';
import { pickCard, overNext } from '../card.js';

export function campScreen(ui) {
    const s = ui.store.save;
    const away = new Set(awayUids(s));
    const now = buddyOf(s, [...away]);
    const list = Object.values(s.cards).filter((c) => CARDS[c.id].kind === 'creature' && !away.has(uidOf(c))).sort((a, b) => valueOf(b) - valueOf(a));
    const row = (card) => {
        const uid = uidOf(card);
        const here = now?.c === uid;
        return pickCard(card, { on: here, tag: here ? 'With you' : null, uid, onClick: () => { if (!here && ui.act({ type: 'forestBuddy', uid })) ui.refresh(); } });
    };
    return {
        el: h('section', { class: 'screen camp' },
            list.length ? overNext(h('div', { class: 'grid pick-grid' }, list.map(row))) : h('p', { class: 'plain' }, 'You have no creatures at home.')),
    };
}
