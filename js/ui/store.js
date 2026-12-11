// Holds the browser's copy of the save. The real save lives on the server (server/play.js): the
// browser sends moves and gets the save back.
//
// So the game feels instant, a move is first played here with the same rules, then sent. The server's
// answer always wins: if it refused a move, the copy here is replaced by the server's save.
//   dispatch(op)   plays a move here at once and queues it for the server
//   request(ops)   for moves only the server can make (new cards, starting and ending a battle):
//                  waits for the server and returns its results
//   sync()         sends what is queued and takes the server's save
//
// The page and the server are brought up to date one after the other. While they are on different
// versions the server's answer cannot be read here (`updating`; `stale` when it is this page that is
// behind). Until it can, no move is played here or sent: the server would play it by its own rules
// without the page seeing the result.
import { applyOp } from '../game/ops.js';
import { withChanges } from '../game/cardrows.js';
import { now, dateKey, storeCache, syncClock } from './platform.js';

export function createStore(initial, backend) {
    let save = initial;
    let queue = [];                           // moves played here that the server has not confirmed yet
    // the save as the server last had it, and its rev (whose it is: another player signed in has another): sent
    // with each request, so the server sends only the cards that changed since (server/play.js, js/game/cardrows.js)
    let base = null;                          // { user, rev, save }
    const baseRev = () => (base && base.user === backend.user()?.id ? base.rev : null);
    let chain = Promise.resolve();            // one request to the server at a time
    let frozen = false;                       // another tab has taken over
    let timer = null;
    const listeners = new Set();
    const tell = (op, result) => { for (const f of listeners) f(op, result); };
    const local = (op) => applyOp(save, op, { now: now(), dateKey: dateKey() });
    const cache = () => { store.storageOk = storeCache(backend.user()?.id, save); };
    /** Notes whether the page and the server are on the same version: `e` is what the backend threw, or null when they are. */
    const versions = (e) => { store.updating = e ? e.message : ''; store.stale = e?.stale === true; };

    /** Sends `extra` after everything queued, and takes the server's save. @returns the results for `extra` */
    function send(extra = []) {
        const run = async () => {
            if (frozen) throw new Error('The game is open in another tab.');
            const sent = queue.length;
            let body;
            let moved = false;                // whether the moves went out in a request
            try {
                // known to be on another version: first only ask, and stop here while it still is
                let asked = null;
                if (store.updating) {
                    asked = await backend.play([], baseRev());
                    versions(null);
                }
                moved = true;
                body = asked && !sent && !extra.length ? asked : await backend.play([...queue.slice(0, sent), ...extra], baseRev());
            } catch (e) {
                store.online = false;
                if (e?.updating === true) {
                    // The server answered, in a form this page cannot read. It has dealt with the moves
                    // it was sent, so they are not sent a second time.
                    if (moved) queue = queue.slice(sent);
                    versions(e);
                }
                tell({ type: 'offline' }, {});
                throw e;
            }
            store.online = true;
            versions(null);
            syncClock(body.now);
            const refused = body.results.slice(0, sent).find((r) => r.error);
            // (a request that only looked at what all players share gets no save back: the one here stands, and so
            // does what is queued)
            if (body.save) {
                // only the cards that changed came: they are made to the save the server had
                if (body.cards && baseRev() === null) { base = null; throw new Error('The server sent changes to a save this page does not have.'); }
                const server = body.cards ? { ...body.save, cards: withChanges(base.save.cards, body.cards) } : body.save;
                base = Number.isInteger(body.rev) ? { user: backend.user()?.id, rev: body.rev, save: server } : null;
                const later = refused ? [] : queue.slice(sent);
                save = server;
                queue = [];
                // moves made here while the request was on its way are played again on top of the server's save
                for (const op of later) {
                    try { save = local(op).save; queue.push(op); } catch { /* no longer possible: dropped */ }
                }
                cache();
            }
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
        /** Why the server's answers cannot be read (it is on another version than this page), or '' */
        updating: '',
        /** With `updating`: it is this page that is behind, so it has to be loaded again */
        stale: false,
        get save() { return save; },
        get frozen() { return frozen; },
        /** @returns the move's result, or { error } with a message for the player when it is not allowed */
        dispatch(op) {
            if (frozen) return { error: 'The game is open in another tab.' };
            if (store.updating) return { error: store.updating };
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
