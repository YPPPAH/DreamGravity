// Holds the save. Every change goes through dispatch(op), which runs the rules in js/game/ops.js,
// writes the save to the browser and tells whoever is listening.
import { applyOp } from '../game/ops.js';
import { now, dateKey, storeText } from './platform.js';

export function createStore(initial) {
    let save = initial;
    let dirty = false;
    let lastWrite = 0;
    const listeners = new Set();

    function write(force) {
        if (!dirty) return;
        if (!force && Date.now() - lastWrite < 5000) return;      // ticks are frequent; write those at most every 5 s
        store.storageOk = storeText(JSON.stringify(save));
        dirty = false;
        lastWrite = Date.now();
    }

    const store = {
        storageOk: true,
        get save() { return save; },
        /**
         * @returns the op's result, or { error } with a message for the player when the move is not allowed
         */
        dispatch(op) {
            let out;
            try {
                out = applyOp(save, op, { now: now(), dateKey: dateKey() });
            } catch (e) {
                if (e.constructor !== Error) throw e;             // a real bug, not a refused move
                return { error: e.message };
            }
            save = out.save;
            dirty = true;
            write(op.type !== 'tick');
            for (const f of listeners) f(op, out.result);
            return out.result;
        },
        /** Swaps in a whole save (import, reset). */
        replace(next) {
            save = next;
            dirty = true;
            write(true);
            for (const f of listeners) f({ type: 'replace' }, {});
        },
        flush: () => write(true),
        subscribe(f) { listeners.add(f); return () => listeners.delete(f); },
    };
    return store;
}
