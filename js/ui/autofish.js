// The rod that fishes by itself: only while the game is open (and the player turned it on at the Lake's
// fishing spot). Every T.fishing.auto.ms it asks the server for a catch (fishAuto), which says no when it
// comes too soon; each catch is told in a toast. It stops when the page goes.
import { T } from '../data/tuning.js';
import { CARDS } from '../data/cards.js';
import { now } from './platform.js';

/** @param {{ ui, store }} o @returns {{ on, start, stop, left: () => number }} */
export function autoFishing({ ui, store }) {
    let on = false;
    let timer = 0;
    const due = () => (store.save.fishing?.lastAuto || 0) + T.fishing.auto.ms;

    async function pull() {
        clearTimeout(timer);
        if (!on) return;
        if (now() >= due()) {
            const r = await ui.ask({ type: 'fishAuto' });
            if (r?.caught) ui.toast(`Your rod caught ${caught(r)}.`);
            if (r?.levelUp) ui.toast(`Fishing mastery ${r.levelUp}!`);
        }
        if (on) timer = setTimeout(pull, Math.max(1000, due() - now() + 300));
    }
    const caught = (r) => (r.cards?.[0] ? `a ${CARDS[store.save.cards[r.cards[0].uid]?.id]?.name || 'catch'}` : r.charm ? 'a Forge Charm' : r.pack ? 'a pack' : 'something');

    return {
        get on() { return on; },
        start() { if (on) return; on = true; pull(); },
        stop() { on = false; clearTimeout(timer); },
        /** ms until the next catch (0 when off). */
        left: () => (on ? Math.max(0, due() - now()) : 0),
    };
}
