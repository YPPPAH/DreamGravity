// Holds the browser's copy of the save. The real save lives on the server (server/play.js): the
// browser sends moves and gets the save back.
//
// So the game feels instant, a move is first played here with the same rules, then sent. The server's
// answer always wins: if it refused a move, the copy here is replaced by the server's save.
//   dispatch(op)   plays a move here at once and queues it for the server
//   request(ops)   for moves only the server can make (new cards, starting and ending a battle):
//                  waits for the server and returns its results
//   sync()         sends what is queued and takes the server's save
import { applyOp } from '../game/ops.js';
import { now, dateKey, storeCache, syncClock } from './platform.js';

export function createStore(initial, backend) {
    let save = initial;
    let queue = [];                           // moves played here that the server has not confirmed yet
    let chain = Promise.resolve();            // one request to the server at a time
    let frozen = false;                       // another tab has taken over
    let timer = null;
    const listeners = new Set();
    const tell = (op, result) => { for (const f of listeners) f(op, result); };
    const local = (op) => applyOp(save, op, { now: now(), dateKey: dateKey() });
    const cache = () => { store.storageOk = storeCache(backend.user()?.id, save); };

    /** Sends `extra` after everything queued, and takes the server's save. @returns the results for `extra` */
    function send(extra = []) {
        const run = async () => {
            if (frozen) throw new Error('The game is open in another tab.');
            const sent = queue.length;
            let body;
            try {
                body = await backend.play([...queue.slice(0, sent), ...extra]);
            } catch (e) {
                store.online = false;
                tell({ type: 'offline' }, {});
                throw e;
            }
            store.online = true;
            syncClock(body.now);
            const refused = body.results.slice(0, sent).find((r) => r.error);
            const later = refused ? [] : queue.slice(sent);
            save = body.save;
            queue = [];
            // moves made here while the request was on its way are played again on top of the server's save
            for (const op of later) {
                try { save = local(op).save; queue.push(op); } catch { /* no longer possible: dropped */ }
            }
            cache();
            tell({ type: refused ? 'refused' : 'synced' }, { error: refused?.error });
            return body.results.slice(sent);
        };
        const next = chain.then(run, run);
        chain = next.catch(() => {});
        return next;
    }

    const store = {
        storageOk: true,
        online: true,
        get save() { return save; },
        get frozen() { return frozen; },
        /** @returns the move's result, or { error } with a message for the player when it is not allowed */
        dispatch(op) {
            if (frozen) return { error: 'The game is open in another tab.' };
            let out;
            try {
                out = local(op);
            } catch (e) {
                if (e.constructor !== Error) throw e;             // a real bug, not a refused move
                return { error: e.message };
            }
            save = out.save;
            queue.push(op);
            cache();
            clearTimeout(timer);
            timer = setTimeout(() => store.sync(), 400);          // a burst of moves goes in one request
            tell(op, out.result);
            return out.result;
        },
        /** @returns {Promise<object[]>} one { result } or { error } per move; rejects when the server cannot be reached */
        request: (ops) => send(ops),
        sync: () => send().then(() => true, () => false),
        subscribe(f) { listeners.add(f); return () => listeners.delete(f); },
        /** Stops this tab for good: a newer tab has the game now. */
        freeze() { frozen = true; clearTimeout(timer); },
    };
    return store;
}
