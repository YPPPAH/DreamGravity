// Squad: three creatures, each carrying one equipment and one blessing.
import { T } from '../../data/tuning.js';
import { CARDS } from '../../data/cards.js';
import { levelOf, statsOf, valueOf, unitOf, uidOf } from '../../game/cards.js';
import { squadValue } from '../../game/ops.js';
import { h, button, icon, pix, num } from '../dom.js';
import { openCard } from './cards.js';

const ROLE = { c: 'creature', e: 'equipment', b: 'blessing' };
const ROLE_NAME = { c: 'Creature', e: 'Equipment', b: 'Blessing' };

function bonusText(card, creature) {
    const def = CARDS[card.id];
    const s = statsOf(card);
    const match = creature && CARDS[creature.id].element === def.element;
    const up = (n) => Math.floor(n * (match ? T.attach.matchPct : 100) / 100);
    const text = def.kind === 'equipment'
        ? [s.damage ? `+${up(s.damage)} damage` : '', s.health ? `+${up(s.health)} health` : ''].filter(Boolean).join(', ')
        : `${def.short} ${up(s.power)}%`;
    return match ? `${text} (element match)` : text;
}

export function squadScreen(ui) {
    const s = ui.store.save;
    const owned = Object.values(s.cards);
    if (!owned.some((c) => CARDS[c.id].kind === 'creature')) {
        return { el: h('section', { class: 'screen' }, h('h1', { class: 'title' }, 'Squad'),
            h('div', { class: 'panel' }, h('p', { class: 'plain' }, 'You need a creature first. Open your starter pack.'), button('Open packs', () => ui.go('shop'), { cls: 'btn--go' }))) };
    }

    const part = (slotNo, role) => {
        const slot = s.squad[slotNo];
        const card = s.cards[slot[role]];
        const creature = s.cards[slot.c];
        const label = card ? CARDS[card.id].name : `No ${ROLE[role]}`;
        return h('div', { class: `part part--${role} ${card ? '' : 'is-empty'}` },
            h('button', { type: 'button', class: 'part-main', onClick: () => pick(ui, slotNo, role), 'aria-label': `${ROLE_NAME[role]} in slot ${slotNo + 1}: ${label}. Press to change.` },
                card ? pix(`assets/art/${card.id}.png`, '', 'thumb') : h('span', { class: 'thumb thumb--empty' }, '+'),
                h('span', { class: 'part-text' },
                    h('span', { class: 'part-name' }, label),
                    card ? h('span', { class: 'part-sub' }, role === 'c' ? `LV ${levelOf(card.xp)}  Value ${num(valueOf(card))}` : bonusText(card, creature)) : h('span', { class: 'part-sub' }, `Tap to choose`))),
            card ? button('Details', () => openCard(ui, uidOf(card)), { cls: 'btn--quiet btn--tiny' }) : null);
    };

    const slotEl = (slotNo) => {
        const slot = s.squad[slotNo];
        const unit = unitOf(s.cards[slot.c] || null, s.cards[slot.e] || null, s.cards[slot.b] || null);
        return h('div', { class: 'panel slot' },
            h('h2', { class: 'head head--row' }, `Slot ${slotNo + 1}`,
                unit ? h('span', { class: 'slot-total' }, icon(`el-${unit.element}-lg`, T.elementNames[unit.element]), icon('dmg', 'Damage'), ` ${num(unit.dmg)} `, icon('hp', 'Health'), ` ${num(unit.maxHp)}`) : null),
            part(slotNo, 'c'), part(slotNo, 'e'), part(slotNo, 'b'));
    };

    return {
        el: h('section', { class: 'screen squad' },
            h('div', { class: 'row row--split' },
                h('h1', { class: 'title' }, 'Squad'),
                button('Best squad', () => { if (ui.act({ type: 'autoSquad' })) ui.toast('Your strongest cards are in.'); })),
            h('p', { class: 'plain' }, `Squad value ${num(squadValue(s))}. Slot 1 acts first. An equipment or blessing of the same element as its creature is worth half as much again.`),
            h('div', { class: 'slots' }, [0, 1, 2].map(slotEl))),
    };
}

function pick(ui, slotNo, role) {
    const s = ui.store.save;
    const slot = s.squad[slotNo];
    const creature = s.cards[slot.c];
    const where = (uid) => s.squad.findIndex((x) => x[role] === uid);
    const list = Object.values(s.cards).filter((c) => CARDS[c.id].kind === ROLE[role]).sort((a, b) => valueOf(b) - valueOf(a));
    const choose = (uid) => { if (ui.act({ type: 'setSquad', slot: slotNo, role, uid })) close(); };
    const row = (card) => {
        const uid = uidOf(card);
        const def = CARDS[card.id];
        const st = statsOf(card);
        const at = where(uid);
        return h('button', { type: 'button', class: `pick-row ${at === slotNo ? 'is-on' : ''}`, onClick: () => choose(uid) },
            pix(`assets/art/${def.id}.png`, '', 'thumb'),
            h('span', { class: 'pick-name' }, icon(`el-${def.element}-lg`, T.elementNames[def.element]), ` ${def.name}`, h('span', { class: 'soft' }, ` #${card.n}`)),
            h('span', { class: 'pick-meta' }, `LV ${levelOf(card.xp)}`),
            h('span', { class: 'pick-meta' }, role === 'c' ? [icon('dmg', 'Damage'), ` ${st.damage} `, icon('hp', 'Health'), ` ${st.health}`] : bonusText(card, creature)),
            h('span', { class: 'pick-meta soft' }, at === slotNo ? 'Here now' : at >= 0 ? `In slot ${at + 1}` : ''));
    };
    const close = ui.modal(h('div', { class: 'pick' },
        h('h2', { class: 'head' }, `${ROLE_NAME[role]} for slot ${slotNo + 1}`),
        role !== 'c' && !creature ? h('p', { class: 'plain' }, 'This slot has no creature yet, so nothing will carry it into battle.') : null,
        list.length ? h('div', { class: 'pick-list' }, list.map(row)) : h('p', { class: 'plain' }, `You have no ${ROLE[role] === 'equipment' ? 'equipment' : ROLE[role] + 's'} yet. Packs have them.`),
        h('div', { class: 'row' },
            slot[role] ? button('Leave empty', () => choose(null)) : null,
            button('Close', () => close(), { cls: 'btn--go' }))),
    { cls: 'sheet--wide' });
}
