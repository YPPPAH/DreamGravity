// Squad: three creatures, each carrying one equipment and one blessing. There are several teams
// (T.teams.count): the squad is the one in use, and the row of numbers at the top changes it.
import { T } from '../../data/tuning.js';
import { CARDS } from '../../data/cards.js';
import { levelOf, statsOf, valueOf, unitOf, uidOf } from '../../game/cards.js';
import { squadLinks, teamsOf } from '../../game/ops.js';
import { awayUids } from '../../game/expeditions.js';
import { h, button, icon, pix, num } from '../dom.js';
import { socket, bonusText } from '../card.js';
import { openCard } from './cards.js';

const ROLE = { c: 'creature', e: 'equipment', b: 'blessing' };
const ROLE_NAME = { c: 'Creature', e: 'Equipment', b: 'Blessing' };

/**
 * The teams as a row of buttons, the one in use lit. Each shows the elements of its three creatures,
 * so the team for an enemy can be found without opening it. Pressing one puts that team into use.
 */
export function teamTabs(ui) {
    const s = ui.store.save;
    return h('div', { class: 'teams', role: 'group', 'aria-label': 'Teams' }, teamsOf(s).map((team, i) => {
        const on = i === s.team;
        const creatures = team.map((slot) => s.cards[slot.c] || null);
        const names = creatures.filter(Boolean).map((c) => CARDS[c.id].name);
        return h('button', {
            type: 'button', class: `team-tab ${on ? 'is-on' : ''}`.trim(), data: { team: i }, 'aria-pressed': String(on),
            'aria-label': `Team ${i + 1}${on ? ', in use' : ''}: ${names.length ? names.join(', ') : 'empty'}`,
            onClick: () => { if (!on) ui.act({ type: 'setTeam', team: i }); },
        },
        h('b', null, String(i + 1)),
        h('span', { class: 'team-pips' }, creatures.map((c) => (c ? icon(`el-${CARDS[c.id].element}`, '') : h('i', { class: 'team-pip' })))));
    }));
}

export function squadScreen(ui) {
    const s = ui.store.save;
    const owned = Object.values(s.cards);
    if (!owned.some((c) => CARDS[c.id].kind === 'creature')) {
        return { el: h('section', { class: 'screen' },
            h('div', { class: 'panel' }, h('p', { class: 'plain' }, 'You need a creature first. Packs hold them.'))) };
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
            teamTabs(ui),
            h('p', { class: 'plain' }, `Slot 1 acts first. Equipment and blessings count x${T.attach.matchPct / 100} on a creature of their own element.`),
            h('div', { class: 'slots' }, [0, 1, 2].map(slotEl))),
    };
}

function pick(ui, slotNo, role) {
    const s = ui.store.save;
    const slot = s.squad[slotNo];
    const creature = s.cards[slot.c];
    const links = squadLinks(s);
    const away = new Set(awayUids(s));
    const list = Object.values(s.cards).filter((c) => CARDS[c.id].kind === ROLE[role] && !away.has(uidOf(c))).sort((a, b) => valueOf(b) - valueOf(a));
    const choose = (uid) => { if (ui.act({ type: 'setSquad', slot: slotNo, role, uid })) close(); };
    const row = (card) => {
        const uid = uidOf(card);
        const def = CARDS[card.id];
        const st = statsOf(card);
        const link = links[uid];
        const here = !!link && link.slot === slotNo;
        // an equipment or blessing that is already in use shows the creature that has it
        const holder = link && role !== 'c' ? socket(s.cards[link.creature] || null, 'creature') : null;
        return h('button', { type: 'button', class: `pick-row ${here ? 'is-on' : ''}`, onClick: () => choose(uid) },
            pix(`assets/art/${def.id}.png`, '', 'thumb'),
            h('span', { class: 'pick-text' },
                h('span', { class: 'pick-name' }, icon(`el-${def.element}-lg`, T.elementNames[def.element]), ` ${def.name}`, h('span', { class: 'soft' }, ` #${card.n}`)),
                h('span', { class: 'pick-sub' }, `LV ${levelOf(card.xp)}  `, role === 'c' ? [icon('dmg', 'Damage'), ` ${st.damage}  `, icon('hp', 'Health'), ` ${st.health}`] : bonusText(card, creature))),
            link ? h('span', { class: 'pick-where' }, holder, h('span', null, here ? 'Here' : `Slot ${link.slot + 1}`)) : null);
    };
    const close = ui.modal(h('div', { class: 'pick' },
        h('h2', { class: 'head' }, `${ROLE_NAME[role]} for slot ${slotNo + 1}`),
        role !== 'c' && !creature ? h('p', { class: 'plain' }, 'This slot has no creature yet, so nothing will carry it into battle.') : null,
        list.length ? h('div', { class: 'pick-list' }, list.map(row)) : h('p', { class: 'plain' }, role === 'c' ? 'You have no creatures at home.' : `You have no ${ROLE[role] === 'equipment' ? 'equipment' : 'blessings'} yet. Expeditions bring them back.`),
        h('div', { class: 'row' },
            slot[role] ? button('Leave empty', () => choose(null)) : null,
            button('Close', () => close(), { cls: 'btn--go' }))),
    { cls: 'sheet--wide' });
}
