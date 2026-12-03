// Draws a card: the picture under its rarity frame, with all text laid over in HTML.
// One CSS value (--u, the size of one art pixel) scales the whole thing; see css/card.css.
import { T, RARITY } from '../data/tuning.js';
import { CARDS } from '../data/cards.js';
import { levelOf, statsOf, valueOf, isPerfect } from '../game/cards.js';
import { h, pix, icon, num } from './dom.js';

const KIND_NAME = { creature: 'Creature', equipment: 'Equipment', blessing: 'Blessing' };

function shell(def, { size, onClick, cls = '', art = `assets/art/${def.id}.png` }) {
    const rarity = RARITY[def.rarity];
    const c = rarity.colors;
    const el = h(onClick ? 'button' : 'div', {
        class: `card card--${size} ${cls}`.trim(), type: onClick ? 'button' : null, onClick,
        data: { rarity: def.rarity, kind: def.kind, element: def.element },
        style: {
            '--c-top': c.top, '--c-bar': c.bar, '--c-tag': c.tag, '--c-text': c.text || '#1a1020',
            '--c-shadow': c.topShadow === 'none' ? 'none' : `calc(var(--u) * 0.4) calc(var(--u) * 0.4) 0 ${c.topShadow || '#1a1020'}`,
        },
    });
    el.append(
        pix(art, '', 'card-art'),
        pix(`assets/frame/${def.rarity}.png`, '', 'card-frame'),
        pix(`assets/icon/el-${def.element}.png`, T.elementNames[def.element], 'card-el'),
        h('span', { class: 'card-name' }, def.name),
        h('span', { class: 'card-tag' }, rarity.name),
    );
    return el;
}

const stat = (name, alt, value) => h('span', { class: 'card-stat' }, icon(name, alt), h('span', null, value));

/**
 * A small square with another card's picture in it: what a creature carries, or the creature that
 * carries this card. Without a card it is an empty place of that kind.
 */
export function socket(card, kind) {
    return h('span', { class: `sock sock--${kind} ${card ? '' : 'is-empty'}`.trim(), title: card ? CARDS[card.id].name : `No ${kind}` },
        card ? pix(`assets/art/${card.id}.png`, '') : icon(`kind-${kind}`, ''));
}

/**
 * A card the player owns, with its own rolled stats, value, level and serial number.
 * `links` (for a card in the squad) holds the cards that share its slot, { creature, equipment, blessing }:
 * a creature then shows what it carries, and an equipment or blessing shows who carries it.
 */
export function cardEl(card, { size = 'tile', onClick = null, badge = null, cls = '', links = null } = {}) {
    const def = CARDS[card.id];
    const s = statsOf(card);
    const level = levelOf(card.xp);
    const value = valueOf(card);
    const el = shell(def, { size, onClick, cls });
    el.append(
        h('span', { class: 'card-value' }, num(value)),
        h('span', { class: 'card-meta' }, h('span', null, `LV ${level}`), h('span', null, `#${card.n}`)),
    );
    const body = h('div', { class: 'card-body' });
    if (def.kind === 'creature') {
        body.append(
            h('div', { class: 'card-stats' }, stat('dmg', 'Damage', s.damage), stat('hp', 'Health', s.health)),
            h('div', { class: 'card-line' }, def.ability.name),
            h('div', { class: 'card-line card-line--soft' }, def.passive ? def.passive.name : ''),
        );
    } else if (def.kind === 'equipment') {
        body.append(
            h('div', { class: 'card-stats' }, s.damage ? stat('dmg', 'Damage', `+${s.damage}`) : null, s.health ? stat('hp', 'Health', `+${s.health}`) : null),
            h('div', { class: 'card-line' }, 'Equipment'),
        );
    } else {
        body.append(
            h('div', { class: 'card-stats card-stats--text' }, h('span', { class: 'card-stat' }, `${def.short} ${s.power}%`)),
            h('div', { class: 'card-line' }, 'Blessing'),
        );
    }
    el.append(body);
    let with_ = '';
    if (links && def.kind === 'creature') {
        el.append(h('span', { class: 'card-socks' }, socket(links.equipment, 'equipment'), socket(links.blessing, 'blessing')));
        const carried = [links.equipment, links.blessing].filter(Boolean).map((c) => CARDS[c.id].name);
        with_ = carried.length ? `, carrying ${carried.join(' and ')}` : ', carrying nothing';
    } else if (links && links.creature) {
        el.append(h('span', { class: 'card-socks' }, socket(links.creature, 'creature')));
        with_ = `, carried by ${CARDS[links.creature.id].name}`;
    }
    if (badge) el.append(h('span', { class: 'card-badge' }, badge));
    // the card's quality, 0 to 100, on the corner of its picture
    el.append(h('span', { class: `card-q card-q--${card.q >= 100 ? 'max' : card.q >= 75 ? 'high' : card.q >= 40 ? 'mid' : 'low'}`, title: 'Quality, 0 to 100' }, card.q));
    const perfect = isPerfect(card);
    if (perfect) {
        el.classList.add('card--perfect');
        el.append(h('span', { class: 'card-shine', 'aria-hidden': 'true' }), h('span', { class: 'card-star', title: 'Perfect roll' }));
    }
    el.setAttribute('aria-label', `${def.name}, ${RARITY[def.rarity].name} ${KIND_NAME[def.kind].toLowerCase()}, value ${value}, level ${level}, number ${card.n}, quality ${card.q} of 100${perfect ? ', a perfect card' : ''}${with_}`);
    return el;
}

/** A card design in the index: shows the range instead of a roll, or a silhouette when not found yet. */
export function designEl(def, { found = true, size = 'tile', onClick = null, note = '' } = {}) {
    // a card not found yet shows only its outline (assets/sil is drawn by tools/art/build.py)
    const el = shell(def, { size, onClick, cls: found ? 'card--design' : 'card--design card--hidden', art: found ? undefined : `assets/sil/${def.id}.png` });
    const range = (key) => `${def.stats[key][0]}-${def.stats[key][1]}`;
    const body = h('div', { class: 'card-body' });
    if (!found) {
        el.querySelector('.card-name').textContent = '???';
        body.append(h('div', { class: 'card-line' }, 'Not found yet'));
    } else if (def.kind === 'creature') {
        body.append(
            h('div', { class: 'card-stats' }, stat('dmg', 'Damage', range('damage'))),
            h('div', { class: 'card-stats' }, stat('hp', 'Health', range('health'))),
        );
    } else if (def.kind === 'equipment') {
        body.append(
            def.stats.damage ? h('div', { class: 'card-stats' }, stat('dmg', 'Damage', `+${range('damage')}`)) : null,
            def.stats.health ? h('div', { class: 'card-stats' }, stat('hp', 'Health', `+${range('health')}`)) : null,
            h('div', { class: 'card-line' }, 'Equipment'),
        );
    } else {
        body.append(h('div', { class: 'card-stats card-stats--text' }, h('span', { class: 'card-stat' }, `${def.short} ${range('power')}%`)), h('div', { class: 'card-line' }, 'Blessing'));
    }
    el.append(h('span', { class: 'card-value card-value--note' }, note), body);
    el.setAttribute('aria-label', found ? `${def.name}, ${RARITY[def.rarity].name} ${KIND_NAME[def.kind].toLowerCase()}` : 'A card you have not found yet');
    return el;
}

/** What an equipment or blessing gives the creature that carries it, in a few words. */
export function bonusText(card, creature = null) {
    const def = CARDS[card.id];
    const s = statsOf(card);
    const match = creature && CARDS[creature.id].element === def.element;
    const up = (n) => Math.floor(n * (match ? T.attach.matchPct : 100) / 100);
    const text = def.kind === 'equipment'
        ? [s.damage ? `+${up(s.damage)} damage` : '', s.health ? `+${up(s.health)} health` : ''].filter(Boolean).join(', ')
        : `${def.short} ${up(s.power)}%`;
    return match ? `${text} (x${T.attach.matchPct / 100})` : text;
}

/** The back of a card, for packs being opened. */
export function cardBack({ size = 'tile', onClick = null } = {}) {
    const el = h(onClick ? 'button' : 'div', { class: `card card--${size} card--back`, type: onClick ? 'button' : null, onClick, 'aria-label': 'A face-down card. Press to turn it over.' });
    el.append(pix('assets/card-back.png', '', 'card-frame'));
    return el;
}
