// What is taken in a shop and not paid for yet (the clothes shop, js/ui/clothes.js; the pet shop, js/ui/petshop.js): the hero
// carries a basket (js/ui/world.js setCarry), and a basket in the corner of the room says how many things and what they come
// to. A press on it opens the list: each line with its price and an x that puts it back. It is paid where the shop says.
import { h, icon, num } from './dom.js';

/**
 * @param {{ world: () => object, carry?: boolean }} o  (carry: whether the hero holds a basket; not where what is taken is worn)
 * @returns {{ show(lines: { name: string, price: number, was?: number, drop: () => void }[], payAt: string): void, hide(): void }}
 */
export function createBasket({ world, carry = true }) {
    let el = null, open = false, last = { lines: [], payAt: '' };
    function render() {
        const { lines, payAt } = last;
        if (carry) world().setCarry?.(lines.length ? 'basket' : null);
        if (!lines.length) { el?.remove(); el = null; open = false; return; }
        const total = lines.reduce((sum, l) => sum + l.price, 0);
        const head = h('button', { type: 'button', class: 'basket-head', 'aria-expanded': String(open), onclick: () => { open = !open; render(); } },
            icon('basket', 'Basket'), h('b', null, String(lines.length)), h('span', null, icon('coin', 'Coins'), ` ${num(total)}`));
        const list = open ? h('div', { class: 'basket-list' },
            h('ul', null, lines.map((l) => h('li', null,
                h('span', null, l.name),
                h('span', { class: 'basket-price' }, l.was ? h('s', null, num(l.was)) : null, icon('coin', 'Coins'), ` ${num(l.price)}`),
                h('button', { type: 'button', class: 'tailor-x', 'aria-label': `Put back ${l.name}`, title: 'Put back', onclick: () => l.drop() }, icon('remove', ''))))),
            h('p', null, payAt)) : null;
        const next = h('div', { class: `basket${open ? ' is-open' : ''}` }, head, list);
        if (el?.isConnected && el.parentNode === world().el) el.replaceWith(next); else { el?.remove(); world().el.append(next); }
        el = next;
    }
    return {
        show(lines, payAt) { last = { lines, payAt }; render(); },
        hide() { last = { lines: [], payAt: '' }; render(); },
    };
}
