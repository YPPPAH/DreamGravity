// The quests on the screen: the old fisher's catch orders taken on at his board (the River's hut: js/ui/screens/river.js
// hutScreen). A small board at the top left of the world: each fish to catch with how many are caught of it, then
// "Bring them to the hut" once one is caught in full; given, it goes. A tap shows the way (at the River: the tutorial's
// arrow over the hut; elsewhere, where it is).
import { CARDS } from '../data/cards.js';
import { fisherOrders, catchNeed } from '../game/river.js';
import { h, pix, num } from './dom.js';
import { tr } from '../lang/index.js';
import { dateKey } from './platform.js';

/**
 * @param {{ ui, store, scene: () => string }} o
 * @returns {{ el: HTMLElement, refresh(): void }}
 */
export function createQuest({ ui, store, scene }) {
    const el = h('button', { type: 'button', class: 'quest', hidden: true });
    el.addEventListener('click', () => {
        if (scene() === 'river') ui.pointAt('hut');
        else ui.toast('The old fisher\'s hut is at the River, in the woods.');
    });

    function refresh() {
        const s = store.save;
        const day = dateKey();
        // only the day's catch orders taken on and not yet given (a board kept in the save: one was taken on)
        const list = s.river?.board?.day === day ? fisherOrders(s, day).filter((o) => o.type === 'catch' && o.taken && !o.done) : [];
        el.hidden = !list.length;
        if (el.hidden) return;
        const ready = list.some((o) => o.got >= catchNeed(o));
        const key = JSON.stringify([day, list.map((o) => [o.key, o.got])]);
        if (el.dataset.shown === key) return;
        el.dataset.shown = key;
        el.classList.toggle('is-ready', ready);
        el.setAttribute('aria-label', tr('The old fisher\'s request: show the way to his hut'));
        el.replaceChildren(
            h('b', { class: 'quest-title' }, 'Old fisher'),
            ...list.map((o) => {
                const [id] = Object.keys(o.needs), n = catchNeed(o), have = Math.min(o.got, n);
                const seen = !!s.index[id];
                return h('span', { class: `quest-line ${have >= n ? 'is-done' : ''}`.trim() },
                    pix(seen ? `assets/art/${id}.png` : `assets/sil/${id}.png`, '', 'quest-pic'),
                    h('span', { class: 'quest-name' }, CARDS[id].name),                       // (named, as his board names them)
                    h('span', { class: 'quest-n' }, `${num(have)}/${num(n)}`));
            }),
            h('span', { class: 'quest-foot' }, ready ? 'Bring them to the hut' : 'Fish them at the River'));
    }

    return { el, refresh };
}
