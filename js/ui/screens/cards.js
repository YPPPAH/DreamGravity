// Cards: everything you own, the index of all designs, a card's details, and feeding.
import { T, RARITY } from '../../data/tuning.js';
import { CARDS, CARD_IDS } from '../../data/cards.js';
import { levelInfo, levelOf, statsOf, bestStatsOf, bonusPct, isPerfect, isMaxLevel, valueOf, unitOf, uidOf } from '../../game/cards.js';
import { creatureText, attachmentText } from '../../game/describe.js';
import { feedBonus } from '../../game/stages.js';
import { squadUids, squadLinks } from '../../game/ops.js';
import { awayUids } from '../../game/expeditions.js';
import { h, button, icon, pix, num, fill } from '../dom.js';
import { cardEl, designEl, socket, bonusText } from '../card.js';
import { elementWheel } from '../elements.js';

const view = { element: 'all', kind: 'all', sort: 'value', shown: 60 };
const SORTS = {
    value: ['Value', (a, b) => valueOf(b) - valueOf(a)],
    quality: ['Quality', (a, b) => b.q - a.q || valueOf(b) - valueOf(a)],
    level: ['Level', (a, b) => b.xp - a.xp || valueOf(b) - valueOf(a)],
    newest: ['Newest', (a, b) => b.at - a.at || b.n - a.n],
};
const rollValue = (card) => card.q;

const CREATURES = CARD_IDS.filter((id) => CARDS[id].kind === 'creature');
const ITEMS = CARD_IDS.filter((id) => CARDS[id].kind !== 'creature');

function chips(options, current, pick) {
    return h('div', { class: 'chips' }, options.map(([id, label]) =>
        h('button', { type: 'button', class: `chip ${id === current ? 'is-on' : ''}`, 'aria-pressed': String(id === current), onClick: () => pick(id) }, label)));
}

export function cardsScreen(ui) {
    const s = ui.store.save;
    const tab = ['index', 'forge'].includes(ui.route[1]) ? ui.route[1] : 'mine';
    const count = (ids) => `${ids.filter((id) => s.index[id]).length}/${ids.length}`;
    const seg = (id, label, n) => h('button', { type: 'button', class: `seg-b ${tab === id ? 'is-on' : ''}`, onClick: () => ui.go(id === 'mine' ? 'cards' : `cards/${id}`) }, label, h('span', { class: 'seg-n' }, n));
    const top = h('div', { class: 'seg' },
        seg('mine', 'Mine', `${Object.keys(s.cards).length} cards`), seg('index', 'Index', count(CREATURES)), seg('forge', 'Forge', count(ITEMS)));
    const body = tab === 'mine' ? mine(ui)
        : tab === 'index' ? index(ui, CREATURES, 'Every creature there is. Packs hold them.')
            : index(ui, ITEMS, 'Every equipment and blessing there is. Expeditions bring them back.');
    return { el: h('section', { class: 'screen cards' }, top, body) };
}

/** The cards that share a squad card's slot, as cardEl wants them. */
const slotCards = (save, link) => (link ? { creature: save.cards[link.creature] || null, equipment: save.cards[link.equipment] || null, blessing: save.cards[link.blessing] || null } : null);

function mine(ui) {
    const s = ui.store.save;
    const links = squadLinks(s);
    const away = new Set(awayUids(s));
    const elementChips = [['all', 'All'], ...T.elements.map((el) => [el, icon(`el-${el}-lg`, T.elementNames[el])])];
    const kindChips = [['all', 'All'], ['creature', 'Creatures'], ['equipment', 'Equipment'], ['blessing', 'Blessings']];
    const list = Object.values(s.cards)
        .filter((c) => (view.element === 'all' || CARDS[c.id].element === view.element) && (view.kind === 'all' || CARDS[c.id].kind === view.kind))
        .sort(SORTS[view.sort][1]);
    const set = (key) => (value) => { view[key] = value; view.shown = 60; ui.refresh(); };
    if (!Object.keys(s.cards).length) {
        return h('div', { class: 'panel' }, h('p', { class: 'plain' }, 'You have no cards yet. Open your starter pack to get your first creatures.'), button('Open packs', () => ui.go('shop'), { cls: 'btn--go' }));
    }
    return h('div', null,
        h('div', { class: 'filters' },
            chips(elementChips, view.element, set('element')),
            chips(kindChips, view.kind, set('kind')),
            chips(Object.entries(SORTS).map(([id, [label]]) => [id, label]), view.sort, set('sort'))),
        list.length ? null : h('p', { class: 'plain' }, 'No cards match these filters.'),
        h('div', { class: 'grid' }, list.slice(0, view.shown).map((card) => {
            const link = links[uidOf(card)];
            return cardEl(card, { onClick: () => openCard(ui, uidOf(card)), badge: link ? 'Squad' : away.has(uidOf(card)) ? 'Away' : null, links: slotCards(s, link) });
        })),
        list.length > view.shown ? h('div', { class: 'row row--center' }, button(`Show more (${list.length - view.shown} left)`, () => { view.shown += 60; ui.refresh(); })) : null);
}

function index(ui, all, about) {
    const s = ui.store.save;
    return h('div', null, h('p', { class: 'plain index-about' }, about), T.elements.map((el) => {
        // rarest first; cards of the same rarity keep the set's order
        const ids = all.filter((id) => CARDS[id].element === el).sort((a, b) => RARITY[CARDS[b].rarity].order - RARITY[CARDS[a].rarity].order);
        const have = ids.filter((id) => s.index[id]).length;
        return h('div', { class: 'index-row' },
            h('h2', { class: 'head head--row' }, icon(`el-${el}-lg`, ''), ` ${T.elementNames[el]} `, h('span', { class: 'soft' }, `${have}/${ids.length}`)),
            h('div', { class: 'grid' }, ids.map((id) => {
                const ix = s.index[id];
                return designEl(CARDS[id], { found: !!ix, note: ix ? `x${ix.n}` : '', onClick: ix ? () => openDesign(ui, id) : null });
            })));
    }));
}

const STAT_ICON = { damage: ['dmg', 'Damage'], health: ['hp', 'Health'] };
const statLabel = (def, key) => (STAT_ICON[key] ? icon(...STAT_ICON[key]) : h('span', { class: 'statchip-word' }, def.short));

/** One number of a card, short: "31 of 32" is the card's own value and what the best roll would give. */
function statChip(def, key, value, best, plus = 0) {
    const unit = key === 'power' ? '%' : '';
    const sign = def.kind === 'equipment' ? '+' : '';
    return h('span', { class: `statchip ${value >= best ? 'is-max' : ''}`.trim() }, statLabel(def, key), h('strong', null, `${sign}${value}${unit}`), h('span', { class: 'soft' }, `of ${best}${unit}`),
        plus > 0 ? h('span', { class: 'statchip-plus', title: 'From what it carries' }, `+${plus}`) : null);
}

/** The same for a design in the index, which has a range and no roll. */
function rangeChip(def, key) {
    const [lo, hi] = def.stats[key];
    return h('span', { class: 'statchip' }, statLabel(def, key), h('strong', null, `${def.kind === 'equipment' ? '+' : ''}${lo}-${hi}${key === 'power' ? '%' : ''}`));
}

const rule = (name, tag, text) => h('div', { class: 'rule' },
    h('p', { class: 'rule-head' }, name, h('span', { class: 'rule-tag' }, tag)),
    h('p', { class: 'plain' }, text));

function rulesText(def, card = null) {
    if (def.kind !== 'creature') {
        return [
            def.kind === 'blessing' ? h('p', { class: 'plain' }, attachmentText(def, card)) : null,     // an equipment's numbers say it all
            h('p', { class: 'plain soft' }, `x${T.attach.matchPct / 100} on `, icon(`el-${def.element}-lg`, T.elementNames[def.element]), ' creatures.'),
        ];
    }
    const t = creatureText(def);
    return [
        rule(t.ability.name, `every ${t.ability.cost} turns`, t.ability.text),
        t.passive ? rule(t.passive.name, 'always on', t.passive.text) : null,
        elementWheel(def.element),
    ];
}

const STATS = ['damage', 'health', 'power'];

function openDesign(ui, id) {
    const def = CARDS[id];
    const ix = ui.store.save.index[id];
    const close = ui.modal(h('div', { class: 'detail' },
        h('div', { class: 'detail-card' }, designEl(def, { size: 'full', note: `x${ix.n}` })),
        h('div', { class: 'detail-text' },
            h('h2', { class: 'head' }, def.name),
            h('p', { class: 'plain soft' }, `Found ${num(ix.n)}. Best value ${num(ix.best)}.`),
            h('div', { class: 'statchips' }, STATS.map((key) => (def.stats[key] ? rangeChip(def, key) : null))),
            ...rulesText(def),
            h('div', { class: 'row' }, button('Close', () => close(), { cls: 'btn--go' })))),
    { cls: 'sheet--wide' });
}

export function openCard(ui, uid) {
    const body = h('div', { class: 'detail' });
    const close = ui.modal(body, { cls: 'sheet--wide' });
    const draw = () => {
        const s = ui.store.save;
        const card = s.cards[uid];
        if (!card) { close(); return; }
        const def = CARDS[card.id];
        const lv = levelInfo(card.xp);
        const stats = statsOf(card);
        const best = bestStatsOf(card);
        const role = { creature: 'c', equipment: 'e', blessing: 'b' }[def.kind];
        const link = squadLinks(s)[uid] || null;
        const isAway = awayUids(s).includes(uid);
        const mates = slotCards(s, link);
        // what the creature gains from the equipment it carries
        const unit = def.kind === 'creature' && mates ? unitOf(card, mates.equipment, mates.blessing) : null;
        const plus = unit ? { damage: unit.dmg - stats.damage, health: unit.maxHp - stats.health } : {};
        const put = (slot) => { if (ui.act({ type: 'setSquad', slot, role, uid })) { ui.toast(`${def.name} is in slot ${slot + 1}.`); draw(); } };
        const slotLabel = (slot, i) => {
            const holder = s.cards[def.kind === 'creature' ? slot.c : slot[role]];
            const owner = s.cards[slot.c];
            if (def.kind === 'creature') return `Slot ${i + 1}${holder ? `: replace ${CARDS[holder.id].name}` : ': empty'}`;
            return `Slot ${i + 1}${owner ? `: ${CARDS[owner.id].name}` : ': no creature'}`;
        };
        // another card in the same slot: a picture, its name, and a press to look at it
        const mate = (kind, sub) => {
            const other = mates[kind];
            return h(other ? 'button' : 'div', { class: `carry-item ${other ? '' : 'is-empty'}`.trim(), type: other ? 'button' : null, onClick: other ? () => { close(); openCard(ui, uidOf(other)); } : null },
                socket(other, kind),
                h('span', { class: 'carry-text' },
                    h('span', { class: 'carry-name' }, other ? CARDS[other.id].name : `No ${kind}`),
                    other ? h('span', { class: 'carry-sub' }, sub(other)) : null));
        };
        const carry = !link ? null
            : def.kind === 'creature' ? [mate('equipment', (c) => bonusText(c, card)), mate('blessing', (c) => bonusText(c, card))]
                : [mate('creature', (c) => `LV ${levelOf(c.xp)}, ${bonusText(card, c)}`)];
        fill(body,
            h('div', { class: 'detail-card' }, cardEl(card, { size: 'full', links: mates })),
            h('div', { class: 'detail-text' },
                h('h2', { class: 'head' }, def.name),
                h('div', { class: 'xpline' },
                    h('span', { class: 'xpline-lv' }, `LV ${lv.level}`),
                    h('div', { class: 'xp-bar' }, h('div', { class: 'xp-fill', style: { width: isMaxLevel(card) ? '100%' : `${Math.round(lv.into * 100 / lv.need)}%` } })),
                    h('span', { class: 'xpline-n' }, isMaxLevel(card) ? 'Max level' : `${num(lv.into)}/${num(lv.need)} XP`)),
                h('div', { class: 'statchips' },
                    h('span', { class: `statchip ${card.q >= 100 ? 'is-max' : ''}`.trim(), title: `Quality: this card adds ${bonusPct(card).toFixed(1)}% to its base stats (nothing at 0, 30% at 100)` },
                        h('span', { class: 'statchip-word' }, 'Quality'), h('strong', null, card.q), h('span', { class: 'soft' }, 'of 100')),
                    STATS.map((key) => (def.stats[key] ? statChip(def, key, stats[key], best[key], plus[key] || 0) : null))),
                ...rulesText(def, card),
                isPerfect(card) ? h('p', { class: 'perfect-note' }, 'A perfect card: quality 100.') : null,
                h('h3', { class: 'head head--small' }, isAway ? 'Out on an expedition' : link ? `In your squad, slot ${link.slot + 1}` : 'Put in your squad'),
                carry ? h('div', { class: 'carry' }, carry) : null,
                isAway ? null : h('div', { class: 'row row--wrap' },
                    link
                        ? button('Take out', () => { if (ui.act({ type: 'setSquad', slot: link.slot, role, uid: null })) draw(); })
                        : s.squad.map((slot, i) => button(slotLabel(slot, i), () => put(i)))),
                h('div', { class: 'row row--wrap' },
                    button('Feed cards to it', () => openFeed(ui, uid, draw)),
                    button('Close', () => close(), { cls: 'btn--go' }))));
    };
    draw();
}

function openFeed(ui, targetUid, after) {
    const s = ui.store.save;
    const target = s.cards[targetUid];
    const busy = new Set([...squadUids(s), ...awayUids(s)]);
    const bonus = feedBonus(s.progress.cleared);
    const list = Object.entries(s.cards).filter(([uid]) => uid !== targetUid && !busy.has(uid)).sort((a, b) => valueOf(a[1]) - valueOf(b[1]));
    const chosen = new Set();
    // a spare copy is any copy that is not the best roll of its design
    const best = {};
    for (const [uid, c] of Object.entries(s.cards)) {
        if (!best[c.id] || rollValue(c) > rollValue(s.cards[best[c.id]])) best[c.id] = uid;
    }
    const summary = h('p', { class: 'plain' });
    const go = button('Feed', () => feed(), { cls: 'btn--go', disabled: true });
    const rows = h('div', { class: 'feed-list' });
    const update = () => {
        const gain = [...chosen].reduce((sum, uid) => sum + s.cards[uid].xp + bonus, 0);
        const after2 = levelOf(target.xp + gain);
        summary.textContent = chosen.size
            ? `${chosen.size} chosen: +${num(gain)} XP. ${CARDS[target.id].name} goes from level ${levelOf(target.xp)} to ${after2}.`
            : `Each card gives the XP it has, plus ${num(bonus)}. Fed cards are gone for good.`;
        go.disabled = !chosen.size;
        go.textContent = chosen.size ? `Feed ${chosen.size}` : 'Feed';
        for (const row of rows.children) row.classList.toggle('is-on', chosen.has(row.dataset.uid));
    };
    const toggle = (uid) => { if (chosen.has(uid)) chosen.delete(uid); else chosen.add(uid); update(); };
    for (const [uid, c] of list) {
        const def = CARDS[c.id];
        rows.append(h('button', { type: 'button', class: 'feed-row', data: { uid }, 'aria-pressed': 'false', onClick: (e) => { toggle(uid); e.currentTarget.setAttribute('aria-pressed', String(chosen.has(uid))); } },
            pix(`assets/art/${def.id}.png`, '', 'thumb'),
            h('span', { class: 'feed-name' }, def.name, h('span', { class: 'soft' }, ` #${c.n}`)),
            h('span', { class: 'feed-meta' }, `LV ${levelOf(c.xp)}`),
            h('span', { class: 'feed-meta' }, `Value ${num(valueOf(c))}`),
            h('span', { class: 'feed-xp' }, `+${num(c.xp + bonus)} XP`)));
    }
    const spare = list.filter(([uid, c]) => best[c.id] !== uid).map(([uid]) => uid);
    async function feed() {
        const yes = await ui.confirm(`Feed ${chosen.size} ${chosen.size === 1 ? 'card' : 'cards'} to ${CARDS[target.id].name}? They are gone for good.`, 'Feed them');
        if (!yes) return;
        const r = ui.act({ type: 'feed', target: targetUid, fodder: [...chosen] });
        if (!r) return;
        close();
        ui.toast(r.level > r.before ? `${CARDS[target.id].name} is now level ${r.level}.` : `${CARDS[target.id].name} gained ${num(r.gain)} XP.`);
        after();
    }
    const close = ui.modal(h('div', { class: 'feed' },
        h('h2', { class: 'head' }, `Feed ${CARDS[target.id].name}`),
        summary,
        list.length ? null : h('p', { class: 'plain' }, 'You have no spare cards. Cards in your squad or on an expedition cannot be fed.'),
        h('div', { class: 'row row--wrap' },
            spare.length ? button(`Choose spare copies (${spare.length})`, () => { spare.forEach((uid) => chosen.add(uid)); update(); }) : null,
            chosen.size || list.length ? button('Choose none', () => { chosen.clear(); update(); }, { cls: 'btn--quiet' }) : null),
        rows,
        h('div', { class: 'row' }, button('Cancel', () => close()), go)),
    { cls: 'sheet--wide' });
    update();
}
