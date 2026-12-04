// The Forge: what can be made there. A recipe is shown as its materials, an arrow, and the card that
// comes of them; the button makes it. (What the recipes are is in js/data/tuning.js.)
import { T } from '../../data/tuning.js';
import { CARDS } from '../../data/cards.js';
import { recipeState } from '../../game/ops.js';
import { h, button, pix, num } from '../dom.js';
import { cardEl, designEl } from '../card.js';

function showMade(ui, cards) {
    const save = ui.store.save;
    const close = ui.modal(h('div', { class: 'opening' },
        h('h2', { class: 'head' }, 'Forged'),
        h('div', { class: 'opening-cards' }, cards.map((c) => cardEl(save.cards[c.uid], { badge: c.isNew ? 'New' : null, cls: 'card--flip' }))),
        h('div', { class: 'row row--center' }, button('Done', () => close(), { cls: 'btn--go' }))),
    { cls: 'sheet--wide' });
}

export function forgeScreen(ui) {
    const s = ui.store.save;
    const recipes = Object.keys(T.recipes).map((id) => {
        const state = recipeState(s, id);
        const make = button('Craft', async () => {
            make.disabled = true;
            const out = await ui.ask({ type: 'craft', recipe: id });
            if (out) showMade(ui, out.cards); else make.disabled = false;
        }, { cls: state.ok ? 'btn--go btn--big' : 'btn--big', disabled: !state.ok, title: state.ok ? `Make ${CARDS[state.makes].name}` : 'You do not hold every material yet' });
        return h('div', { class: 'recipe', data: { recipe: id, ready: state.ok ? '1' : '0' } },
            h('div', { class: 'recipe-needs' }, state.needs.map((n) => h('div', { class: `recipe-need ${n.have >= n.need ? 'is-ok' : ''}`.trim(), data: { card: n.id } },
                pix(`assets/art/${n.id}.png`, ''),
                h('span', { class: 'recipe-name' }, CARDS[n.id].name),
                h('span', { class: 'recipe-count', 'aria-label': `${num(n.have)} of ${num(n.need)}` }, `${num(n.have)}/${num(n.need)}`)))),
            h('div', { class: 'recipe-arrow', 'aria-hidden': 'true' }),
            h('div', { class: 'recipe-makes' }, designEl(CARDS[state.makes]), make));
    });
    return { el: h('section', { class: 'screen forge' }, recipes) };
}
