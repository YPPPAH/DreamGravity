// The Camp at the Forest's way in: which one creature the player brings. It walks behind them and
// fights every wild creature they tap. (The squad's first creature, until another is picked here.)
import { T } from '../../data/tuning.js';
import { CARDS } from '../../data/cards.js';
import { levelOf, valueOf, unitOf, uidOf } from '../../game/cards.js';
import { awayUids } from '../../game/expeditions.js';
import { buddyOf } from '../../game/forest.js';
import { h, icon, pix, num } from '../dom.js';

export function campScreen(ui) {
    const s = ui.store.save;
    const away = new Set(awayUids(s));
    const now = buddyOf(s, [...away]);
    const list = Object.values(s.cards).filter((c) => CARDS[c.id].kind === 'creature' && !away.has(uidOf(c))).sort((a, b) => valueOf(b) - valueOf(a));
    const row = (card) => {
        const uid = uidOf(card);
        const def = CARDS[card.id];
        const here = now?.c === uid;
        // as it fights: with what it carries in the squad (or the first team that has it)
        const carried = here ? now : buddyOf({ ...s, forest: { ...s.forest, buddy: uid } }, [...away]);
        const u = unitOf(card, s.cards[carried?.e] || null, s.cards[carried?.b] || null);
        return h('button', { type: 'button', class: `pick-row ${here ? 'is-on' : ''}`, data: { uid }, 'aria-pressed': String(here), onClick: () => { if (!here && ui.act({ type: 'forestBuddy', uid })) ui.refresh(); } },
            pix(`assets/art/${def.id}.png`, '', 'thumb'),
            h('span', { class: 'pick-text' },
                h('span', { class: 'pick-name' }, icon(`el-${def.element}-lg`, T.elementNames[def.element]), ` ${def.name}`, h('span', { class: 'soft' }, ` #${card.n}`)),
                h('span', { class: 'pick-sub' }, `LV ${levelOf(card.xp)}  `, icon('dmg', 'Damage'), ` ${num(u.dmg)}  `, icon('hp', 'Health'), ` ${num(u.maxHp)}`)),
            here ? h('span', { class: 'pick-where' }, h('span', null, 'With you')) : null);
    };
    return {
        el: h('section', { class: 'screen camp' },
            list.length ? h('div', { class: 'pick-list' }, list.map(row)) : h('p', { class: 'plain' }, 'You have no creatures at home.')),
    };
}
