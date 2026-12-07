// The rod that fishes by itself: only while the player stays at the Lake's fishing spot (js/ui/lakefish.js
// turns it on there and off when the hero walks away). Every rod's autoMs (T.fishing.rods) it asks the server for a catch (fishAuto), which says no when it
// comes too soon; each catch is told in a toast. It stops when the page goes.
import { CARDS } from '../data/cards.js';
import { rodOf } from '../game/fishing.js';
import { now } from './platform.js';

/**
 * @param {{ ui, store, tell?: (r) => boolean }} o  `tell` shows a catch in the world (at the Lake), else a toast says it
 * @returns {{ on, start, stop, left: () => number }}
 */
export function autoFishing({ ui, store, tell = () => false }) {
    let on = false;
    let timer = 0;
    const due = () => (store.save.fishing?.lastAuto || 0) + rodOf(store.save).autoMs;

    async function pull() {
        clearTimeout(timer);
        if (!on) return;
        if (now() >= due()) {
            const r = await ui.ask({ type: 'fishAuto' });
            if (r?.caught && !tell(r)) {
                ui.toast(`Your rod caught ${caught(r)}.`);
                if (r.levelUp) ui.toast(`Fishing mastery ${r.levelUp}!`);
            }
        }
        if (on) timer = setTimeout(pull, Math.max(1000, due() - now() + 300));
    }
    const caught = (r) => (r.cards?.[0] ? `a ${CARDS[store.save.cards[r.cards[0].uid]?.id]?.name || 'catch'}` : r.pack ? 'a pack' : 'something');

    return {
        get on() { return on; },
        start() { if (on) return; on = true; pull(); },
        stop() { on = false; clearTimeout(timer); },
        /** ms until the next catch (0 when off). */
        left: () => (on ? Math.max(0, due() - now()) : 0),
    };
}
