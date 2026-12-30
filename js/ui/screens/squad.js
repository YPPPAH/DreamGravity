// Squad: three creatures, each carrying one equipment and one blessing. There are several teams
// (T.teams.count): the squad is the one in use, and the row of numbers at the top changes it.
import { T } from '../../data/tuning.js';
import { CARDS } from '../../data/cards.js';
import { levelOf, statsOf, valueOf, unitOf, uidOf } from '../../game/cards.js';
import { squadLinks, teamsOf } from '../../game/ops.js';
import { awayUids } from '../../game/expeditions.js';
import { h, button, icon, pix, num, duration } from '../dom.js';
import { cardEl, pickCard, bonusText, matches, markMatch, overNext } from '../card.js';
import { loadoutRows } from '../loadouts.js';
import { openCard, filteredGrid } from './cards.js';
import { familyText } from '../../game/describe.js';
import { CREST_PLATES } from '../../game/sheet.js';
import { lendPanel, helperTag } from '../lend.js';
import { HELPER_SLOT } from '../../game/lend.js';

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

    // The rules are pictures here, their words in titles (a hover; a long press on a phone): slot 1's '1st' tag, the
    // match tag on an equipment or blessing of its creature's element (js/ui/card.js matchTag) and family pips
    // under each creature. Only the family bonus that is on has a line of words too (familyLine).
    const families = familyCount(s);

    // a slot's three parts are its three cards side by side; an empty one is a card-shaped "+". A press
    // opens the picker (which also has the card's details).
    const part = (slotNo, role) => {
        const slot = s.squad[slotNo];
        const card = s.cards[slot[role]];
        const creature = s.cards[slot.c];
        const open = () => pick(ui, slotNo, role);
        return h('div', { class: `part part--${role} ${card ? '' : 'is-empty'}`.trim() },
            card ? markMatch(cardEl(card, { onClick: open, cls: 'part-main' }), role === 'c' ? null : card, creature)
                : h('button', { type: 'button', class: 'part-main part-empty', onClick: open, 'aria-label': `${ROLE_NAME[role]} in slot ${slotNo + 1}: none. Press to choose.` },
                    h('span', { class: 'part-plus' }, '+'), h('span', { class: 'part-role' }, ROLE_NAME[role])),
            // under a creature its family pips; under an equipment or blessing what it gives this creature (more
            // when their elements match: the tag on the card says x1.5, so the line does not)
            card && role === 'c' ? familyPips(card, families)
                : card ? h('span', { class: `part-sub ${matches(card, creature) ? 'is-match' : ''}`.trim(), title: bonusText(card, creature) }, bonusText(card, creature, { mark: false })) : null);
    };

    const slotEl = (slotNo) => {
        const slot = s.squad[slotNo];
        const unit = unitOf(s.cards[slot.c] || null, s.cards[slot.e] || null, s.cards[slot.b] || null);
        return h('div', { class: 'panel slot' },
            h('h2', { class: 'head head--row' },
                // (slot 1's creature acts first in a fight)
                h('span', { class: 'slot-name' }, `Slot ${slotNo + 1}`, slotNo === 0 ? h('span', { class: 'first-tag', title: 'Slot 1 acts first in a fight' }, '1st') : null,
                    // (a friend's helper taken: it fights here in the Cave's fights, js/ui/lend.js)
                    slotNo === HELPER_SLOT ? helperTag(ui) : null),
                unit ? h('span', { class: 'slot-total' }, icon(`el-${unit.element}-lg`, T.elementNames[unit.element]), icon('dmg', 'Damage'), ` ${num(unit.dmg)} `, icon('hp', 'Health'), ` ${num(unit.maxHp)}`) : null),
            overNext(h('div', { class: 'slot-parts' }, part(slotNo, 'c'), part(slotNo, 'e'), part(slotNo, 'b'))));
    };

    return {
        el: h('section', { class: 'screen squad' },
            teamTabs(ui),
            familyLine(s, families),
            // (and the helpers lent to friends and by them, js/ui/lend.js: none while switched off)
            h('div', { class: 'slots' }, [0, 1, 2].map(slotEl), lendPanel(ui)),
            loadoutsPanel(ui)),
    };
}

/** How many of each family the squad has (two or three of one give each the bonus: js/game/battle.js familyPassives). */
function familyCount(s) {
    const count = {};
    for (const slot of s.squad) { const f = s.cards[slot.c] && familyText(s.cards[slot.c].id); if (f) count[f.id] = (count[f.id] || 0) + 1; }
    return count;
}

/**
 * The family bonus the squad has now, in one short line above the slots: the family's crest, "Hunters ×2:" and what
 * it gives (with two, what three would). The pips say it too, but their words are only a title, which a phone shows
 * on a long press (the owner, 2026-12-30: "bring back a short line"). Nothing while no family has two.
 */
function familyLine(s, count) {
    const on = s.squad.map((slot) => s.cards[slot.c] && familyText(s.cards[slot.c].id)).find((f) => f && count[f.id] >= 2);
    if (!on) return null;
    const n = count[on.id];
    return h('p', { class: 'plain family-line', style: { '--plate': CREST_PLATES[on.id] || '#8a94b0' } },
        h('span', { class: 'fam-crest' }, icon(`crest-${on.id}`, '')),
        h('b', null, `${on.name} ×${n}:`), ' ', n >= 3 ? on.threeFace : `${on.twoFace} (three: ${on.threeFace})`);
}

/**
 * A creature's family pips, under it: the family's crest on its plate (js/ui/screens/cards.js, the Index's Families
 * tab) and three pips, one filled for each of the family in the squad. With two or three the bonus is on, and the
 * plate and its pips light in the family's colour. The words are in the title (familyText). Null: no family.
 */
function familyPips(card, count) {
    const fam = familyText(card.id);
    if (!fam) return null;
    const n = count[fam.id] || 0, on = n >= 2;
    const words = `${fam.name} family: ${n} of 3 in the squad, bonus ${on ? 'on' : 'off'}. Two: ${fam.two} Three: ${fam.three}`;
    return h('span', { class: `fam-pips ${on ? 'is-on' : ''}`.trim(), style: { '--plate': CREST_PLATES[fam.id] || '#8a94b0' }, title: words, role: 'img', 'aria-label': words },
        h('span', { class: 'fam-crest' }, icon(`crest-${fam.id}`, '')),
        h('span', { class: 'fam-pip-row' }, [0, 1, 2].map((i) => h('i', { class: i < n ? 'is-in' : null }))));
}

// expedition loadouts: also here, as a loadout is a kind of team (the signpost is where they are chosen). What they
// are is said by the compass (the Expeditions' picture) and the head's title.
function loadoutsPanel(ui) {
    return h('div', { class: 'panel loadouts' },
        h('h2', { class: 'head head--row', title: 'Creatures kept together for expeditions. Choose one at the Expeditions signpost; Edit changes it.' },
            icon('compass-arrow', ''), 'Expedition loadouts'),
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
    // each card: where it is now, if anywhere (an equipment or blessing in use says on which slot's creature), and an
    // equipment or blessing of the slot creature's element wears the match tag, as on the Squad tab
    const row = (card) => {
        const uid = uidOf(card);
        const link = links[uid];
        const here = !!link && link.slot === slotNo;
        const el = pickCard(card, { on: here, tag: link ? (here ? 'Here' : `Slot ${link.slot + 1}`) : null, uid, onClick: () => choose(uid) });
        return role === 'c' ? el : markMatch(el, card, creature);
    };
    const current = s.cards[slot[role]];
    const close = ui.modal(h('div', { class: 'pick' },
        // (and the creature's element: the one the tagged cards share)
        h('h2', { class: 'head head--row' }, `${ROLE_NAME[role]} for slot ${slotNo + 1}`, role !== 'c' && creature ? icon(`el-${CARDS[creature.id].element}-lg`, T.elementNames[CARDS[creature.id].element]) : null),
        role !== 'c' && !creature ? h('p', { class: 'plain' }, 'This slot has no creature yet, so nothing will carry it into battle.') : null,
        // (those that match come first, each part in the sort chosen)
        list.length ? filteredGrid(list, views[role], row, { levelName: role === 'c' ? 'Level' : 'Upgrade', first: role === 'c' ? null : (c) => matches(c, creature) })
            : h('p', { class: 'plain' }, role === 'c' ? 'You have no creatures at home.' : `You have no ${ROLE[role] === 'equipment' ? 'equipment' : 'blessings'} yet. Expeditions bring them back.`),
        h('div', { class: 'row' },
            current ? button('Details', () => { close(); openCard(ui, uidOf(current)); }, { cls: 'btn--quiet' }) : null,
            slot[role] ? button('Leave empty', () => choose(null)) : null,
            button('Close', () => close(), { cls: 'btn--go' }))),
    { cls: 'sheet--wide' });
}
