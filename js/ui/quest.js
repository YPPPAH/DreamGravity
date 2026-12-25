// The quest on the screen: the old fisher's request (the River's hut), once taken on there. A small board at
// the top left of the world: each fish he wants with how many you hold of it, then "Bring them to the hut";
// once brought, it goes (the hut says Completed). A tap shows the way (at the River: the tutorial's arrow
// over the hut; elsewhere, where it is).
import { CARDS } from '../data/cards.js';
import { hutWant } from '../game/river.js';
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
        const r = s.river;
        const day = dateKey();
        // only while it is taken on today and not yet brought: done, it goes
        el.hidden = !(r?.hutTaken === day && r.hut !== day);
        if (el.hidden) return;
        const want = hutWant(s.seed, day);
        const held = {};
        for (const [id, n] of Object.entries(s.stacks || {})) held[id] = n;       // (fish: counts)
        const ready = want.every((w) => (held[w.id] || 0) >= w.n);
        const key = JSON.stringify([day, want.map((w) => Math.min(held[w.id] || 0, w.n))]);
        if (el.dataset.shown === key) return;
        el.dataset.shown = key;
        el.classList.toggle('is-ready', ready);
        el.setAttribute('aria-label', tr('The old fisher\'s request: show the way to his hut'));
        el.replaceChildren(
            h('b', { class: 'quest-title' }, 'Old fisher'),
            ...want.map((w) => {
                    const have = Math.min(held[w.id] || 0, w.n);
                    const seen = !!s.index[w.id];
                    return h('span', { class: `quest-line ${have >= w.n ? 'is-done' : ''}`.trim() },
                        pix(seen ? `assets/art/${w.id}.png` : `assets/sil/${w.id}.png`, '', 'quest-pic'),
                        h('span', { class: 'quest-name' }, CARDS[w.id].name),                       // (named, as the hut names them)
                        h('span', { class: 'quest-n' }, `${num(have)}/${num(w.n)}`));
                }),
            h('span', { class: 'quest-foot' }, ready ? 'Bring them to the hut' : 'Fish them at the River'));
    }

    return { el, refresh };
}
