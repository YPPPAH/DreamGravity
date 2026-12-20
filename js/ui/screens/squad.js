// Squad: three creatures, each carrying one equipment and one blessing. There are several teams
// (T.teams.count): the squad is the one in use, and the row of numbers at the top changes it.
import { T } from '../../data/tuning.js';
import { CARDS } from '../../data/cards.js';
import { levelOf, statsOf, valueOf, unitOf, uidOf } from '../../game/cards.js';
import { squadLinks, teamsOf } from '../../game/ops.js';
import { awayUids } from '../../game/expeditions.js';
import { h, button, icon, pix, num, duration } from '../dom.js';
import { cardEl, pickCard, bonusText } from '../card.js';
import { loadoutRows } from '../loadouts.js';
import { openCard, filteredGrid } from './cards.js';
import { familyText } from '../../game/describe.js';

// what each picker shows (element, sort), kept between openings: one for creatures, one for equipment, one for blessings
const views = { c: { element: 'all', sort: 'value' }, e: { element: 'all', sort: 'value' }, b: { element: 'all', sort: 'value' } };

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

    // a slot's three parts are its three cards side by side; an empty one is a card-shaped "+". A press
    // opens the picker (which also has the card's details).
    const part = (slotNo, role) => {
        const slot = s.squad[slotNo];
        const card = s.cards[slot[role]];
        const creature = s.cards[slot.c];
        const open = () => pick(ui, slotNo, role);
        return h('div', { class: `part part--${role} ${card ? '' : 'is-empty'}`.trim() },
            card ? cardEl(card, { onClick: open, cls: 'part-main' })
                : h('button', { type: 'button', class: 'part-main part-empty', onClick: open, 'aria-label': `${ROLE_NAME[role]} in slot ${slotNo + 1}: none. Press to choose.` },
                    h('span', { class: 'part-plus' }, '+'), h('span', { class: 'part-role' }, ROLE_NAME[role])),
            // what an equipment or blessing gives this creature (more when their elements match)
            card && role !== 'c' ? h('span', { class: 'part-sub' }, bonusText(card, creature)) : null);
    };

    const slotEl = (slotNo) => {
        const slot = s.squad[slotNo];
        const unit = unitOf(s.cards[slot.c] || null, s.cards[slot.e] || null, s.cards[slot.b] || null);
        return h('div', { class: 'panel slot' },
            h('h2', { class: 'head head--row' }, `Slot ${slotNo + 1}`,
                unit ? h('span', { class: 'slot-total' }, icon(`el-${unit.element}-lg`, T.elementNames[unit.element]), icon('dmg', 'Damage'), ` ${num(unit.dmg)} `, icon('hp', 'Health'), ` ${num(unit.maxHp)}`) : null),
            h('div', { class: 'slot-parts' }, part(slotNo, 'c'), part(slotNo, 'e'), part(slotNo, 'b')));
    };

    return {
        el: h('section', { class: 'screen squad' },
            teamTabs(ui),
            h('p', { class: 'plain' }, `Slot 1 acts first. Equipment and blessings count x${T.attach.matchPct / 100} on a creature of their own element.`),
            familyLine(s),
            h('div', { class: 'slots' }, [0, 1, 2].map(slotEl)),
            loadoutsPanel(ui)),
    };
}

/** The family bonus the squad has now (two or three of a family: js/data/families.js), or a hint that there is one. */
function familyLine(s) {
    const fams = s.squad.map((slot) => s.cards[slot.c] && familyText(s.cards[slot.c].id)).filter(Boolean);
    const count = {};
    for (const f of fams) count[f.id] = (count[f.id] || 0) + 1;
    const on = fams.find((f) => count[f.id] >= 2);
    if (!on) return h('p', { class: 'plain soft family-line' }, 'Two or three of one family together get a bonus (see a creature\'s details).');
    const n = count[on.id];
    return h('p', { class: 'plain family-line is-on' }, h('b', null, `${on.name} ×${n}: `), n >= 3 ? on.threeFace : `${on.twoFace} (three: ${on.threeFace})`);
}

// expedition loadouts: also here, as a loadout is a kind of team (the signpost is where they are chosen)
function loadoutsPanel(ui) {
    return h('div', { class: 'panel loadouts' },
        h('h2', { class: 'head' }, 'Expedition loadouts'),
        h('p', { class: 'plain' }, 'Creatures kept together for expeditions. Choose one at the Expeditions signpost; Edit changes it.'),
        loadoutRows(ui, { left: duration }).el);
}

function pick(ui, slotNo, role) {
    const s = ui.store.save;
    const slot = s.squad[slotNo];
    const creature = s.cards[slot.c];
    const links = squadLinks(s);
    const away = new Set(awayUids(s));
    const list = Object.values(s.cards).filter((c) => CARDS[c.id].kind === ROLE[role] && !away.has(uidOf(c)));
    const choose = (uid) => { if (ui.act({ type: 'setSquad', slot: slotNo, role, uid })) close(); };
    // each card: where it is now, if anywhere (an equipment or blessing in use says on which slot's creature)
    const row = (card) => {
        const uid = uidOf(card);
        const link = links[uid];
        const here = !!link && link.slot === slotNo;
        return pickCard(card, { on: here, tag: link ? (here ? 'Here' : `Slot ${link.slot + 1}`) : null, uid, onClick: () => choose(uid) });
    };
    const current = s.cards[slot[role]];
    const close = ui.modal(h('div', { class: 'pick' },
        h('h2', { class: 'head' }, `${ROLE_NAME[role]} for slot ${slotNo + 1}`),
        role !== 'c' && !creature ? h('p', { class: 'plain' }, 'This slot has no creature yet, so nothing will carry it into battle.') : null,
        list.length ? filteredGrid(list, views[role], row, { levelName: role === 'c' ? 'Level' : 'Upgrade' }) : h('p', { class: 'plain' }, role === 'c' ? 'You have no creatures at home.' : `You have no ${ROLE[role] === 'equipment' ? 'equipment' : 'blessings'} yet. Expeditions bring them back.`),
        h('div', { class: 'row' },
            current ? button('Details', () => { close(); openCard(ui, uidOf(current)); }, { cls: 'btn--quiet' }) : null,
            slot[role] ? button('Leave empty', () => choose(null)) : null,
            button('Close', () => close(), { cls: 'btn--go' }))),
    { cls: 'sheet--wide' });
}
