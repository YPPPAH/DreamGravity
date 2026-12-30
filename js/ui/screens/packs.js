// Opening packs: tap the pack, then turn the cards over one by one.
import { T, RARITY } from '../../data/tuning.js';
import { CARDS } from '../../data/cards.js';

const MANY = 10;                     // (packs opened in one go, at most)
import { squadUnits } from '../../game/ops.js';
import { h, pix, button, fill } from '../dom.js';
import { cardEl, cardBack } from '../card.js';
import { gotCard } from '../../game/cards.js';

const ORDER = Object.keys(T.packs);
const KIND_WORDS = { creature: ['creature', 'creatures'], equipment: ['equipment', 'equipment'], blessing: ['blessing', 'blessings'], material: ['material', 'materials'], fish: ['fish', 'fish'], any: ['card of any kind', 'cards of any kind'] };
export const packName = (id) => T.packs[id].name;
export const packImg = (id, cls = '') => pix(`assets/pack/${id}.png`, packName(id), `pack-img ${cls}`.trim());
/** "a Starter Pack" or "2 Starter Packs". */
export const packsText = (id, count = 1) => (count === 1 ? `${/^[AEIOU]/.test(packName(id)) ? 'an' : 'a'} ${packName(id)}` : `${count} ${packName(id)}s`);
/** "3 creatures, 1 equipment, 1 blessing" */
export const packHolds = (id) => Object.entries(T.packs[id].holds).filter(([, n]) => n > 0).map(([kind, n]) => `${n} ${KIND_WORDS[kind][n === 1 ? 0 : 1]}`).join(', ');

/** Opens the player's packs one after another, starting with `first` if given. */
export function openPacks(ui, first = null) {
    const body = h('div', { class: 'opening' });
    const close = ui.modal(body, { cls: 'sheet--wide', dismissable: false });
    const left = () => ORDER.filter((id) => ui.store.save.packs[id] > 0);

    function offer(id) {
        const count = ui.store.save.packs[id];
        fill(body,
            h('h2', { class: 'head' }, packName(id)),
            h('button', { type: 'button', class: 'pack-open', autofocus: true, onClick: () => reveal(id), 'aria-label': `Open the ${packName(id)}` }, packImg(id, 'pack-img--big')),
            h('p', { class: 'plain center' }, count > 1 ? `Tap the pack to open it. ${count} of these left.` : 'Tap the pack to open it.'),
            h('div', { class: 'row row--center' },
                // several at once: up to MANY in one go, all their cards shown face up
                count > 1 ? button(`Open ${Math.min(count, MANY)} at once`, () => revealMany(id, Math.min(count, MANY)), { cls: 'btn--go' }) : null,
                button('Later', close, { cls: 'btn--quiet' })));
        body.querySelector('.pack-open').focus();
    }

    let opening = false;
    /** `n` packs of `id` opened in one go: every card face up, the best first, and what else came. */
    async function revealMany(id, n) {
        if (opening) return;
        opening = true;
        body.querySelector('.pack-open')?.classList.add('is-opening');
        const rs = await ui.askMany(Array.from({ length: n }, () => ({ type: 'openPack', pack: id })));
        opening = false;
        const got = (rs || []).filter(Boolean);
        if (!got.length) { close(); return; }
        const save = ui.store.save;
        const fresh = !squadUnits(save).some(Boolean);
        if (fresh) ui.store.dispatch({ type: 'autoSquad' });
        const cards = got.flatMap((r) => r.cards || []).map((c) => ({ c, card: gotCard(save, c) })).filter((x) => x.card)
            .sort((a, b) => (RARITY[CARDS[b.card.id]?.rarity]?.order ?? 0) - (RARITY[CARDS[a.card.id]?.rarity]?.order ?? 0));
        // packs that came out of them (a Pack of Packs' pack, a bonus pack, one that turned into a better one): one line each
        const extra = {};
        for (const r of got) for (const p of [r.pack, r.bonus].filter(Boolean)) extra[p] = (extra[p] || 0) + 1;
        const ups = got.filter((r) => r.up).length;
        const more = left();
        fill(body,
            h('h2', { class: 'head' }, `${got.length} × ${packName(id)}`),
            ups ? h('p', { class: 'pack-bonus pack-up' }, `${ups} turned into a better pack as ${ups > 1 ? 'they' : 'it'} opened!`) : null,
            h('div', { class: 'opening-cards opening-cards--many' }, cards.map(({ c, card }) => cardEl(card, { size: 'tile', badge: c.isNew ? 'New' : null }))),
            ...Object.entries(extra).map(([p, k]) => h('p', { class: 'pack-bonus' }, packImg(p, 'pack-img--small'), ` + ${packsText(p, k)}! In the chest.`)),
            h('div', { class: 'row row--center' },
                more.length ? button(`Open next (${more.reduce((k, p) => k + ui.store.save.packs[p], 0)} left)`, () => offer(more.includes(id) ? id : more[0]), { cls: 'btn--go' }) : null,
                button('Done', close, { cls: more.length ? '' : 'btn--go' })));
        body.querySelector('.row button')?.focus();
        if (fresh) ui.toast('Your first cards are in your squad.');
    }

    async function reveal(id) {
        if (opening) return;
        opening = true;
        body.querySelector('.pack-open')?.classList.add('is-opening');      // (shakes at once, until the cards are in)
        const r = await ui.ask({ type: 'openPack', pack: id });
        opening = false;
        if (!r) { close(); return; }
        if (r.pack) {                                        // a Pack of Packs: the pack it held, to open now or later
            fill(body,
                h('h2', { class: 'head' }, packName(id)),
                h('p', { class: 'plain center' }, `It held ${packsText(r.pack)}!`),
                h('div', { class: 'pack-got' }, packImg(r.pack, 'pack-img--big')),
                h('div', { class: 'row row--center' }, button('Open it', () => offer(r.pack), { cls: 'btn--go' }), button('Later', close)));
            body.querySelector('.btn--go').focus();
            return;
        }
        const save = ui.store.save;
        const fresh = !squadUnits(save).some(Boolean);          // first pack ever: build the squad for the player
        let hidden = r.cards.length;
        const row = h('div', { class: 'opening-cards' });
        const footer = h('div', { class: 'row row--center' });
        const finish = () => {
            if (fresh) ui.store.dispatch({ type: 'autoSquad' });
            const more = left();
            fill(footer,
                more.length ? button(`Open next (${more.reduce((n, p) => n + ui.store.save.packs[p], 0)} left)`, () => offer(more.includes(id) ? id : more[0]), { cls: 'btn--go' }) : null,
                button('Done', close, { cls: more.length ? '' : 'btn--go' }));
            footer.querySelector('button').focus();
            if (fresh) ui.toast('Your first cards are in your squad.');
        };
        const flip = (slot, c) => {
            const card = cardEl(gotCard(save, c), { size: 'tile', badge: c.isNew ? 'New' : null, cls: 'card--flip' });
            slot.replaceWith(card);
            if (--hidden === 0) finish();
        };
        for (const c of r.cards) {
            const back = cardBack({ size: 'tile', onClick: () => flip(back, c) });
            row.append(back);
        }
        fill(footer, button('Turn all over', () => {
            [...row.querySelectorAll('.card--back')].forEach((back, i) => setTimeout(() => back.click(), i * 120));
        }));
        // a pack that came on top (the Epic Pack's chance of a Materials Pack): told under the cards
        const bonus = r.bonus ? h('p', { class: 'pack-bonus' }, packImg(r.bonus, 'pack-img--small'), ` + ${packName(r.bonus)}! It is in the chest.`) : null;
        // a pack that turned into the one above it as it opened (T.packUpPct): its cards are that one's
        const up = r.up ? h('p', { class: 'pack-bonus pack-up' }, packImg(r.up, 'pack-img--small'), ` Your ${packName(id)} turned into a ${packName(r.up)}!`) : null;
        fill(body, h('h2', { class: 'head' }, packName(r.up || id)), up, row, bonus, footer);
        row.querySelector('button').focus();
    }

    const start = first && ui.store.save.packs[first] > 0 ? first : left()[0];
    if (!start) { close(); ui.toast('You have no packs to open.'); return; }
    offer(start);
}
