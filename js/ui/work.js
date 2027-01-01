// A work window: the layout the Mountains' smelter set (the user's pick, 2026-12-24) for every place where things are
// made. One row: what goes in on the left (cards, held/needed under each), the place's own big picture in the middle
// (its furnace, bench, fire...), what comes out on its right; under it how many and the button, on a plate; under
// that the things it makes as small cards, one picked. Making: the cards go in, the picture plays its moment, out
// comes the card. Each place gives its look in its own css (css/work.css has the layout and a plain look).
import { CARDS } from '../data/cards.js';
import { heldOf } from '../game/cards.js';
import { designEl } from './card.js';
import { h, button, num } from './dom.js';

/** A card for a thing that goes in or comes out: its picture and name, a note under it (held/needed, x held). */
export const workThing = (s, id, note) => designEl(CARDS[id], { found: !!s.index?.[id] || heldOf(s, id) > 0, named: true, note });

/** What goes in, as cards with held/needed under each (`needs`: { id: n }). */
export function workNeeds(s, needs) {
    const list = Object.entries(needs);
    return list.map(([id, n]) => {
        const have = heldOf(s, id);
        return workSlot(have >= n, workThing(s, id, `${num(have)}/${num(n)}`));
    });
}
/** One card in the row (`ok`: there is enough of it: drawn bright). */
export const workSlot = (ok, card) => h('div', { class: `work-need ${ok ? 'is-ok' : ''}`.trim() }, card);

const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const arrow = () => h('i', { class: 'work-arrow', 'aria-hidden': 'true' });

/**
 * A work window. `w`:
 *   st       { pick, n, just }: what is picked and how many, kept while the game is open (the window is drawn anew often)
 *   cls      the screen's class (its look: `.<cls>` and `.placepanel[data-place=...]` in the place's css)
 *   ids(s)   the things it makes, in order ([] : `none` is said under the picture)
 *   ins(s, id, n)    the cards that go in (workSlot / workNeeds), or `price(id, n)` → { needs, coins } for the plain case
 *   can(s, id)       how many can be made now (0: the button is shut); default: what `price` lets be paid, up to `most`
 *   most     the most at one go (1: no - / + / Most); or most(id), each thing its own
 *   card(s, id)      the card that comes out (on the right, and small below to pick it)
 *   work(s, id, hot) the big picture in the middle (hot: its moment, while making)
 *   verb(s, id)      the button's words (a string or an array of nodes)
 *   why(s, id)       why it cannot be made now, in a few words: the shut button's tooltip ('' or none: no tooltip)
 *   go(id, n)        makes it: a promise of the server's answer, or the answer (null: refused, the toast said why)
 *   before(s)        something over the row (the campfire's pans, the shed's racks), or null
 *   after(s, id)     something under the button (a line, a result), or null
 *   pickCard(s, id)  the small card below (default: card)
 *   rows(s)  the things below on racks of their own: [[id, ...], ...] (default: all of `ids` on one)
 *   none     the words when there is nothing to make
 *   ms       how long the moment plays before the answer is shown (650)
 */
export function workScreen(ui, w) {
    const el = h('section', { class: `screen work ${w.cls}`.trim() });
    let busy = false;
    const mostOf = (id) => (typeof w.most === 'function' ? w.most(id) : w.most ?? 1);
    function draw() {
        const s = ui.store.save;
        const ids = w.ids(s);
        const canOf = (id) => (w.can ? w.can(s, id) : affordableN(s, (n) => w.price(id, n), mostOf(id)));
        if (!ids.includes(w.st.pick)) w.st.pick = ids.find((id) => canOf(id) > 0) || ids[0] || null;
        const before = w.before?.(s) || null;
        if (!ids.length) {
            el.replaceChildren(...[before, h('div', { class: 'work-row work-row--none' }, w.work(s, null, false), w.none ? h('p', { class: 'plain work-none' }, w.none) : null)].filter(Boolean));
            return;
        }
        const st = w.st;
        const id = st.pick;
        const can = canOf(id);
        const most = mostOf(id);
        const n = Math.max(1, Math.min(st.n || 1, Math.max(can, 1)));
        const pic = w.work(s, id, false);
        const ins = h('div', { class: 'work-in', style: { '--n': 1 } }, ...(w.ins ? w.ins(s, id, n) : workNeeds(s, w.price(id, n).needs)));
        ins.style.setProperty('--n', ins.childElementCount || 1);
        const just = st.just && st.just.id === id && Date.now() - st.just.at < 2500;
        if (!st.just?.hold) st.just = null;           // (kept while the moment plays: a window drawn anew in it, by the move, still pops it after)
        const out = h('div', { class: `work-out ${just ? 'is-new' : ''}`.trim() }, workSlot(true, w.card(s, id)));
        const step = (d) => { st.n = Math.max(1, Math.min(most, n + d)); draw(); };
        const go = async () => {
            if (busy || !can) return;
            busy = true;
            el.classList.add('is-working');
            pic.classList.add('is-hot');
            const hot = w.work(s, id, true);               // (the moment's picture, swapped in where the picture is)
            if (hot !== pic) pic.replaceWith(hot);
            const moment = new Promise((r) => setTimeout(r, reduced() ? 0 : (w.ms ?? 650)));
            const made = st.just = { id, at: Date.now(), hold: true };
            let res = null;
            try { res = await w.go(id, n); } finally {
                await moment;
                busy = false;
                made.hold = false;
                el.classList.remove('is-working');
            }
            if (!res || res.error) { if (st.just === made) st.just = null; }
            if (el.isConnected) draw(); else ui.refresh?.();        // (the window shown now may be a newer one)
        };
        const verb = w.verb ? w.verb(s, id) : 'Make';
        el.replaceChildren(...[
            before,
            h('div', { class: 'work-row' }, ins, arrow(), pic, arrow(), out),
            h('div', { class: 'work-go' },
                most > 1 ? h('div', { class: 'work-n' },
                    button('-', () => step(-1), { cls: 'work-step', disabled: n <= 1 }),
                    h('b', { class: 'work-count' }, `x${n}`),
                    button('+', () => step(1), { cls: 'work-step', disabled: n >= Math.max(can, 1) }),
                    button(`Most (${num(can)})`, () => { st.n = Math.max(can, 1); draw(); }, { disabled: can <= 1 || n === can })) : null,
                button(verb, go, { cls: 'btn--go btn--big', disabled: !can || busy, title: (!can && w.why?.(s, id)) || null })),
            w.after?.(s, id) || null,
            ...(ids.length > 1 ? (w.rows ? w.rows(s) : [ids]).map((row) => h('div', { class: 'work-picks' }, row.map((pid) => h('button', {
                class: `work-pick ${pid === id ? 'is-on' : ''} ${canOf(pid) > 0 ? 'is-ok' : ''}`.trim(), type: 'button', 'aria-pressed': String(pid === id),
                onclick: () => { if (st.pick !== pid) { st.pick = pid; st.n = 1; draw(); } },
            }, (w.pickCard || w.card)(s, pid))))) : []),
        ].filter(Boolean));
    }
    draw();
    return { el, redraw: draw };
}

/** How many of something can be paid at once (`priceOf(n)` → { needs, coins }), up to `most`. */
export function affordableN(s, priceOf, most) {
    let n = 0;
    while (n < most) {
        const p = priceOf(n + 1);
        if (!p) break;
        if ((p.coins || 0) > (s.coins || 0) || Object.entries(p.needs || {}).some(([id, k]) => heldOf(s, id) < k)) break;
        n++;
    }
    return n;
}
