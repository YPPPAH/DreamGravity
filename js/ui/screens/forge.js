// The Forge: what can be made there. Each recipe is one short row: the card it makes, small (a press
// shows it full size), its name, the materials it takes with how many are held, and the button that
// makes it. (What the recipes are is in js/data/tuning.js.)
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

/** A card that can be made, full size, to read. */
function showDesign(ui, def) {
    const close = ui.modal(h('div', { class: 'opening' },
        h('div', { class: 'opening-cards' }, designEl(def, { size: 'full' })),
        h('div', { class: 'row row--center' }, button('Close', () => close()))),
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
        }, { cls: state.ok ? 'btn--go recipe-btn' : 'recipe-btn', disabled: !state.ok, title: state.ok ? `Make ${CARDS[state.makes].name}` : 'You do not hold every material yet' });
        const def = CARDS[state.makes];
        return h('div', { class: `recipe ${state.ok ? 'is-ready' : ''}`.trim(), data: { recipe: id, ready: state.ok ? '1' : '0' } },
            h('button', { type: 'button', class: 'recipe-makes', onClick: () => showDesign(ui, def), 'aria-label': `${def.name}: see the card` }, designEl(def)),
            h('div', { class: 'recipe-body' },
                h('h3', { class: 'head head--small recipe-title' }, def.name),
                h('div', { class: 'recipe-needs' }, state.needs.map((n) => h('div', { class: `recipe-need ${n.have >= n.need ? 'is-ok' : ''}`.trim(), data: { card: n.id }, title: CARDS[n.id].name },
                    pix(`assets/art/${n.id}.png`, CARDS[n.id].name),
                    h('span', { class: 'recipe-count', 'aria-label': `${CARDS[n.id].name}: ${num(n.have)} of ${num(n.need)}` }, `${num(n.have)}/${num(n.need)}`)))),
                make));
    });
    return { el: h('section', { class: 'screen forge' }, recipes) };
}
