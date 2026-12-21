// The Magic shop on the Plaza: three tables in its tower room, each its own menu, each dressed in its own magic
// (the rules: js/game/magic.js; its numbers: js/data/tuning/magic.js; the looks: css/magic.css).
// The star altar: the player's creatures; a press on one opens its star: the level cap it gives, and what it costs
// (Stardust, coins, and every few stars a copy of the same creature, the least good spare one picked).
// The cauldron: spare creatures, tapped to choose, turned into Stardust. The blessing font: blessings' upgrades
// (the Forge's sheet, at the Magic shop).
import { T, RARITY } from '../../data/tuning.js';
import { CARDS } from '../../data/cards.js';
import { busyUids } from '../../game/ops.js';
import { maxLevelOf, levelOf, valueOf, qualityOf, uidOf } from '../../game/cards.js';
import { starPrice, starsOf, dustOf } from '../../game/magic.js';
import { filteredGrid } from './cards.js';
import { upgradeTab } from './forge.js';
import { h, button, num, icon, fill } from '../dom.js';
import { cardEl, pickCard } from '../card.js';

/** Stardust, drawn: a small star of its own colour (no picture file). */
export const dustIcon = () => h('span', { class: 'dust-ico', 'aria-hidden': 'true' });
const dustChip = (have, need = null) => h('span', { class: `mg-pay${need != null && have < need ? ' is-short' : ''}`, title: 'Stardust' },
    dustIcon(), h('b', null, need == null ? num(have) : `${num(have)}/${num(need)}`));

/** A spare creature: not in a team, not out, not locked, with no stars. */
const spareOf = (s) => {
    const busy = busyUids(s);
    return Object.entries(s.cards).filter(([uid, c]) => CARDS[c.id].kind === 'creature' && !busy.has(uid) && !c.lock && !starsOf(c));
};
/** The copy a star would take: the least good spare one of the same creature (not the card itself). */
const copyFor = (s, uid) => spareOf(s).filter(([u, c]) => u !== uid && c.id === s.cards[uid].id)
    .sort((a, b) => valueOf(a[1]) - valueOf(b[1]) || qualityOf(a[1]) - qualityOf(b[1]))[0]?.[0] || null;

/** One creature's next star: its card, cap now and after, what it costs; given as often as wanted. */
function openStar(ui, uid) {
    const body = h('div', { class: 'mg-star' });
    const close = ui.modal(body, { cls: 'sheet--wide mg-sheet mg-sheet--altar' });          // (in the altar's colours: css/magic.css)
    const draw = (burst = false) => {
        const s = ui.store.save, card = s.cards[uid];
        if (!card) { close(); return; }
        const price = starPrice(card), copy = price.copy ? copyFor(s, uid) : null;
        const ok = s.dust >= price.dust && s.coins >= price.coins && (!price.copy || copy);
        fill(body,
            h('div', { class: `mg-stage${burst ? ' is-win' : ''}` }, cardEl(card, { size: 'full' }),
                burst ? h('b', { class: 'mg-burst', 'aria-live': 'polite' }, `Star ${starsOf(card)}!`) : null),
            h('div', { class: 'mg-text' },
                h('h2', { class: 'head' }, CARDS[card.id].name),
                // the cap now and after, as on the anvil: LV 20 > LV 21
                h('div', { class: 'up-step' }, h('span', null, `LV ${maxLevelOf(card)}`), h('span', { class: 'up-arrow', 'aria-label': 'to' }), h('strong', null, `LV ${price.cap}`)),
                h('p', { class: 'mg-now' }, `Level ${levelOf(card.xp)} of ${maxLevelOf(card)}`),
                h('div', { class: 'mg-pays' },
                    dustChip(s.dust, price.dust),
                    h('span', { class: `mg-pay${s.coins < price.coins ? ' is-short' : ''}`, title: 'Coins' }, icon('coin', 'Coins'), h('b', null, num(price.coins))),
                    price.copy ? h('span', { class: `mg-pay mg-copy${copy ? '' : ' is-short'}`, title: copy ? `Takes a spare ${CARDS[card.id].name} (#${s.cards[copy].n})` : `Takes another ${CARDS[card.id].name}, not locked, in no team` },
                        h('img', { src: `assets/mini/${card.id}.png`, alt: '' }), h('b', null, copy ? '1/1' : '0/1')) : null),
                h('div', { class: 'row row--wrap' },
                    button('Add a star', () => {
                        const r = ui.act({ type: 'magicStar', uid, ...(copy ? { copy } : {}) });
                        if (r) draw(true);
                    }, { cls: 'btn--go mg-go', disabled: !ok }),
                    button('Close', () => close()))));
    };
    draw();
}

function starsTab(ui) {
    const s = ui.store.save;
    const creatures = Object.values(s.cards).filter((c) => CARDS[c.id].kind === 'creature');
    if (!creatures.length) return h('div', { class: 'panel panel--call' }, h('p', { class: 'head' }, 'No creatures yet'));
    return h('div', { class: 'up-grid' }, filteredGrid(creatures, starView, (card) => pickCard(card, { uid: uidOf(card), onClick: () => openStar(ui, uidOf(card)) }), { levelName: 'Level' }));
}
const starView = { element: 'all', kind: 'all', sort: 'level' };      // (the Stars tab's filters, kept between visits)

function dustTab(ui, again) {
    const s = ui.store.save;
    const list = spareOf(s).sort((a, b) => valueOf(a[1]) - valueOf(b[1]));
    if (!list.length) return h('div', { class: 'panel panel--call' }, h('p', { class: 'head' }, 'No spare creatures'), h('p', { class: 'plain' }, 'Creatures in a team, out on an expedition, locked or with stars are kept.'));
    const chosen = new Set();
    const rows = h('div', { class: 'grid pick-grid' });
    const go = button('Turn into Stardust', () => turn(), { cls: 'btn--go', disabled: true });
    const sum = h('span', { class: 'mg-sum' });
    const update = () => {
        const dust = [...chosen].reduce((n, uid) => n + dustOf(s.cards[uid]), 0);
        fill(sum, chosen.size ? [num(chosen.size), h('span', { class: 'up-arrow', 'aria-label': 'give' }), '+', dustIcon(), num(dust)] : '');
        go.disabled = !chosen.size;
        for (const row of rows.children) { row.classList.toggle('is-on', chosen.has(row.dataset.uid)); row.setAttribute('aria-pressed', String(chosen.has(row.dataset.uid))); }
    };
    const toggle = (uid) => { if (chosen.has(uid)) chosen.delete(uid); else if (chosen.size < T.magic.dustMost) chosen.add(uid); update(); };
    for (const [uid, c] of list) rows.append(pickCard(c, { tag: `+${num(dustOf(c))}`, uid, onClick: () => toggle(uid) }));
    // quick picks: every spare one of a rarity (the commonest first)
    const rarities = [...new Set(list.map(([, c]) => CARDS[c.id].rarity))].sort((a, b) => RARITY[a].valuePct - RARITY[b].valuePct);
    const pickAll = (r) => { for (const [uid, c] of list) if (CARDS[c.id].rarity === r && chosen.size < T.magic.dustMost) chosen.add(uid); update(); };
    async function turn() {
        const yes = await ui.confirm(`Turn ${chosen.size} ${chosen.size === 1 ? 'creature' : 'creatures'} into Stardust? They are gone for good.`, 'Turn them');
        if (!yes) return;
        const r = ui.act({ type: 'magicDust', uids: [...chosen] });
        if (r) again();
    }
    const el = h('div', { class: 'mg-dust' },
        h('div', { class: 'row row--wrap mg-quick' },
            rarities.map((r) => h('button', { type: 'button', class: 'chip', style: { '--c': RARITY[r].colors.tag }, onClick: () => pickAll(r) }, `All ${RARITY[r].name}`)),
            h('button', { type: 'button', class: 'chip', onClick: () => { chosen.clear(); update(); } }, 'None')),
        rows,
        h('div', { class: 'mg-bar' }, sum, go));
    update();
    return el;
}

// what each table says at its top, over its own sparkles (css/magic.css)
const TABLES = {
    altar: { line: 'Lay a star on a creature: one level more it can reach.' },
    cauldron: { line: 'Spare creatures go in. Stardust comes out.' },
    font: { line: 'Dip a blessing in the font to make it stronger.' },
};
function table(ui, key, body) {
    const s = ui.store.save;
    const hero = h('div', { class: `mg-hero mg-hero--${key}` },
        h('span', { class: 'mg-sparks', 'aria-hidden': 'true' }, h('i'), h('i'), h('i'), h('i'), h('i'), h('i')),
        h('p', { class: 'mg-hero-line' }, TABLES[key].line), dustChip(s.dust));
    return { el: h('section', { class: `screen magic magic--${key}` }, hero, body) };
}
/** The star altar: a star for a creature. */
export const altarScreen = (ui) => table(ui, 'altar', starsTab(ui));
/** The cauldron: spare creatures into Stardust. */
export const cauldronScreen = (ui) => table(ui, 'cauldron', dustTab(ui, () => ui.refresh()));
/** The blessing font: blessings made stronger. */
export const fontScreen = (ui) => table(ui, 'font', upgradeTab(ui, { kind: 'blessing', at: 'magic' }));
