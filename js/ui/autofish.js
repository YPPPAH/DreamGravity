// The rod that fishes by itself: only while the player stays at the Lake's fishing spot or on the River's
// bank (js/ui/lakefish.js, js/ui/riverfish.js turn it on there, with the water, and off when the hero walks away). Every rod's autoMs (T.fishing.rods) it asks the server for a catch (fishAuto), which says no when it
// comes too soon; each catch is told in a toast. It stops when the page goes. Turning it on tells the
// server (fishAutoOn): the first catch comes a whole autoMs later, not at once.
import { CARDS } from '../data/cards.js';
import { autoMsOf } from '../game/fishing.js';
import { now } from './platform.js';
import { gotCard } from '../game/cards.js';

/**
 * @param {{ ui, store, tell?: (r) => boolean }} o  `tell` shows a catch in the world (at the Lake), else a toast says it
 * @returns {{ on, start, stop, left: () => number }}
 */
export function autoFishing({ ui, store, tell = () => false }) {
    let on = false;
    let timer = 0;
    const due = () => (store.save.fishing?.lastAuto || 0) + autoMsOf(store.save, now());

    async function pull() {
        clearTimeout(timer);
        if (!on) return;
        let wait = 0;
        if (now() >= due()) {
            const r = await ui.ask({ type: 'fishAuto' });
            if (!r) wait = 15000;                  // (refused or not reached: asked again in a while, not every second)
            if (r?.caught && !tell(r)) {
                ui.toast(`Your rod caught ${caught(r)}.`);
                if (r.levelUp) ui.toast(`Fishing mastery ${r.levelUp}!`);
            }
        }
        if (on) timer = setTimeout(pull, Math.max(1000, wait, due() - now() + 300));
    }
    const caught = (r) => (r.cards?.[0] ? `a ${CARDS[gotCard(store.save, r.cards[0])?.id]?.name || 'catch'}` : r.pack ? 'a pack' : 'something');

    return {
        get on() { return on; },
        /** @returns {Promise<boolean>} whether it is on */
        async start(water = 'lake') {
            if (on) return true;
            on = true;
            const r = await ui.ask({ type: 'fishAutoOn', water });
            if (!r || !on) { on = false; return false; }
            timer = setTimeout(pull, Math.max(1000, due() - now() + 300));
            return true;
        },
        stop() { on = false; clearTimeout(timer); },
        /** On again after the page was loaded anew for an update: its wait goes on where it was (the server's). */
        resume() { if (on) return; on = true; timer = setTimeout(pull, Math.max(1000, due() - now() + 300)); },
        /** Asks at once whether a catch is due (when its timer may have been held back: a device asleep, a clock moved). */
        poke() { if (on) pull(); },
        /** ms until the next catch (0 when off). */
        left: () => (on ? Math.max(0, due() - now()) : 0),
    };
}
