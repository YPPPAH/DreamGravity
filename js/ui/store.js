// Holds the browser's copy of the save. The real save lives on the server (server/play.js): the
// browser sends moves and gets the save back.
//
// So the game feels instant, a move is first played here with the same rules, then sent. The server's
// answer always wins: if it refused a move, the copy here is replaced by the server's save.
//   dispatch(op)   plays a move here at once and queues it for the server
//   request(ops)   for moves only the server can make (new cards, starting and ending a battle):
//                  waits for the server and returns its results
//   look(ops)      for moves that only look at what all players share (where the gifts lie, a leaderboard):
//                  asked beside the moves, not in their queue, so a slow look never holds up a tap
//   sync()         sends what is queued and takes the server's save
//
// The page and the server are brought up to date one after the other. While they are on different
// versions the server's answer cannot be read here (`updating`; `stale` when it is this page that is
// behind). Until it can, no move is played here or sent: the server would play it by its own rules
// without the page seeing the result. The moves already played here wait, and go once the versions agree: kept with
// the browser's copy of the save, so they go from the page loaded again too (js/ui/platform.js storeCache).
import { applyOp } from '../game/ops.js';
import { withChanges } from '../game/cardrows.js';
import { now, dateKey, storeCache, syncClock } from './platform.js';
import { setLiveOff } from '../data/features.js';
import { setBuilt, setTownPick, setTownBegun } from '../game/townbuilt.js';
import { setNextUpdate } from './nextupdate.js';
import { socialTake, socialBack, socialPlayed } from './social.js';

const ELSEWHERE = 'The game is open in another tab.';
const LOOK_TRIES = 3;                         // a look that moves keep overtaking goes in the queue after this many
const QUICK_MS = 1000;
// The most moves that wait to be sent (the server takes 400 in one request: server/play.js MAX_MOVES; room is left for
// the moves only the server makes). Past it, a move waits for the connection: the list could never be sent.
const QUEUE_MOST = 390;
const WAITING = 'Reconnecting: your last moves are still waiting to be sent. Try again in a moment.';
// This page's own id, and each queued move's number (`page`, `seq`): a move the server did but whose answer was lost
// is sent again with the rest, and the server then knows it is done (server/play.js) and does not do it twice.
const PAGE = Math.random().toString(36).slice(2, 12).padEnd(10, '0');
let seqNo = 0;

/** `waiting`: the moves played on `initial` that the server has not had yet (kept with the browser's copy of it). */
export function createStore(initial, backend, waiting = []) {
    let save = initial;
    let queue = [...waiting];                 // moves played here that the server has not confirmed yet
    // the save as the server last had it, and its rev (whose it is: another player signed in has another): sent
    // with each request, so the server sends only the cards that changed since (server/play.js, js/game/cardrows.js)
    let base = null;                          // { user, rev, save }
    const baseRev = () => (base && base.user === backend.user()?.id ? base.rev : null);
    let chain = Promise.resolve();            // one request to the server at a time (looks aside)
    let answered = 0;                         // how many requests with moves have ended, well or not
    const looks = new Map();                  // the last look of each kind: the next of that kind waits for it
    let frozen = false;                       // another tab has taken over
    let timer = null;
    const listeners = new Set();
    const tell = (op, result) => { for (const f of listeners) f(op, result); };
    /** The owner's switches, as an answer said them (js/data/features.js): told on when they changed. */
    // (what this page heard last: in local play the server runs in the page and sets the same list itself)
    let heardOff = '[]';
    let heardBuilt = '';                      // (and the town buildings standing: js/game/townbuilt.js)
    const switches = (body) => {
        if (body && 'next' in body) setNextUpdate(body.next);          // (the next update's time the owner set: js/ui/nextupdate.js)
        if (Array.isArray(body?.off)) {
            const said = JSON.stringify([...body.off].sort());
            setLiveOff(body.off);
            if (said !== heardOff) { heardOff = said; tell({ type: 'switches' }, {}); }
        }
        // (whether a building stands depends on its switch too: told after it; and the project the owner put on the town's
        // lot, which with them says which project it works on: js/game/town.js townKey)
        if (Array.isArray(body?.built)) {
            const said = JSON.stringify([...body.built].sort()) + heardOff + (body.townPick || '') + (body.townBegun || []).join();
            setBuilt(body.built);
            setTownPick(body.townPick || null);
            setTownBegun(body.townBegun || []);
            if (said !== heardBuilt) { heardBuilt = said; tell({ type: 'built' }, {}); }
        }
    };
    const local = (op) => applyOp(save, op, { now: now(), dateKey: dateKey() });
    const cache = () => { store.storageOk = storeCache(backend.user()?.id, save, queue); };
    /** Notes whether the page and the server are on the same version: `e` is what the backend threw, or null when they are. */
    const versions = (e) => { store.updating = e ? e.message : ''; store.stale = e?.stale === true; };

    /** Sends `extra` after everything queued, and takes the server's save. @returns the results for `extra` */
    function send(extra = []) {
        const run = async () => {
            if (frozen) throw new Error(ELSEWHERE);
            const sent = queue.length;
            let body;
            let moved = false;                // whether the moves went out in a request
            let social = null;                // what this player did with the others since, counted (js/ui/social.js): with a request that plays
            try {
                // known to be on another version: first only ask, and stop here while it still is
                let asked = null;
                if (store.updating) {
                    asked = await backend.play([], baseRev());
                    socialPlayed(asked?.now);
                    versions(null);
                }
                moved = true;
                if (asked && !sent && !extra.length) body = asked;
                else {
                    // (only a request with moves, or none, plays: one of looks alone is answered without the save, and counts nothing)
                    social = sent || !extra.length ? socialTake(now()) : null;
                    body = await backend.play([...queue.slice(0, sent), ...extra], baseRev(), social);
                }
            } catch (e) {
                if (social) socialBack(social);
                store.online = false;
                if (e?.updating === true) {
                    // The server answered, in a form this page cannot read. One on another version of the game
                    // played none of the moves (`played` false: server/play.js otherVersion): they wait, and go once
                    // the versions agree. One from before that lock has dealt with the moves it was sent, so they are
                    // not sent a second time.
                    if (moved && e.played !== false) { queue = queue.slice(sent); cache(); }
                    versions(e);
                }
                // the game was loaded on another device since: this page stops (main.js), its moves not made
                if (e?.elsewhere === true) { frozen = true; clearTimeout(timer); tell({ type: 'elsewhere' }, {}); throw e; }
                tell({ type: 'offline' }, {});
                throw e;
            } finally {
                if (sent || extra.length) answered++;
            }
            store.online = true;
            versions(null);
            syncClock(body.now);
            if (body.save) socialPlayed(body.now);
            switches(body);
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
            // (the server stops at the first move it refuses: what was sent behind it gets an answer here)
            const mine = body.results.slice(sent);
            return extra.map((_, i) => mine[i] ?? { error: 'That did not go through. Try again.' });
        };
        const next = chain.then(run, run);
        chain = next.catch(() => {});
        return next;
    }

    /**
     * Looks, beside the queue. While the server cannot be reached or read they go in the queue as before: that is
     * what sends the waiting moves again, and finds out that an update is over.
     */
    async function lookNow(ops) {
        for (let tries = 0; tries < LOOK_TRIES && !frozen && store.online && !store.updating; tries++) {
            const before = answered;
            const t0 = Date.now();
            let body;
            try {
                body = await backend.play(ops);
            } catch (e) {
                // (a move that was answered meanwhile knows better whether the server can be reached)
                if (answered === before || e?.updating === true) {
                    store.online = false;
                    if (e?.updating === true) versions(e);
                    tell({ type: 'offline' }, {});
                }
                throw e;
            }
            // a move ended meanwhile: this may be how things stood before it (a gift just taken, still lying there)
            if (answered !== before) continue;
            // (the server's clock as it was when a slow answer set out is no use)
            if (Date.now() - t0 < QUICK_MS) syncClock(body.now);
            switches(body);
            tell({ type: 'synced' }, {});
            return body.results;
        }
        return send(ops);
    }
    function look(ops) {
        const kind = ops.map((op) => op.type).join();
        const run = () => lookNow(ops);
        const next = (looks.get(kind) || Promise.resolve()).then(run, run);
        looks.set(kind, next.catch(() => {}));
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
            if (frozen) return { error: ELSEWHERE };
            if (store.updating) return { error: store.updating };
            if (queue.length >= QUEUE_MOST) return { error: WAITING };
            let out;
            try {
                out = local(op);
            } catch (e) {
                if (e.constructor !== Error) throw e;             // a real bug, not a refused move
                return { error: e.message };
            }
            save = out.save;
            queue.push({ ...op, page: PAGE, seq: seqNo++ });
            cache();
            clearTimeout(timer);
            timer = setTimeout(() => store.sync(), 400);          // a burst of moves goes in one request
            tell(op, out.result);
            return out.result;
        },
        /** @returns {Promise<object[]>} one { result } or { error } per move; rejects when the server cannot be reached */
        request: (ops) => send(ops),
        /** The same, for looks only (LOOKS in server/play.js): the save is not part of it, and no move waits for it. */
        look,
        sync: () => send().then(() => true, () => false),
        subscribe(f) { listeners.add(f); return () => listeners.delete(f); },
        /** Stops this tab for good: a newer tab has the game now. */
        freeze() { frozen = true; clearTimeout(timer); },
    };
    return store;
}
