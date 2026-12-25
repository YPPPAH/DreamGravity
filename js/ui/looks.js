// The checks that keep what a map shares with every player up to date: the sparkles to shake, the winter gifts,
// the River's fisher otters. Asked of the server together, in one call, once a minute, and only while the game is
// looked at: the tab in sight and the player at it (not away, js/ui/main.js setAway). When it is looked at again,
// asked at once. Each part says what it asks now (`op`, null when there is nothing on this map) and takes the
// answer (`take`); a part still asks on its own when a map is entered. (The Forest asks on its own, more often,
// for its fights: js/ui/forest.js; the boss and the treasure news too: js/ui/bossnote.js. Both wait while the
// game is not looked at.) Fewer calls: less of the server's traffic and fewer lines in its logs. The owner's switches
// ride along (`switchLook`), and are asked on their own when nothing else is.
const EVERY_MS = 60 * 1000;

let away = false;
const wakers = new Set();
const hidden = () => typeof document !== 'undefined' && document.hidden;

/** Whether the game is looked at: the tab in sight and the player not away. */
export const awake = () => !hidden() && !away;

/** The player went away (no touch for a while, or the tab hidden) or came back. */
export function setAway(on) {
    const was = away;
    away = on;
    if (was && !on) wake();
}

/** `fn` runs when the game is looked at again (the tab shown, or the player back). */
export function onWake(fn) { wakers.add(fn); }

let wokeAt = -Infinity;
function wake() {
    // (the tab shown and the player counted back come together: one wake for both)
    if (performance.now() - wokeAt < 1000) return;
    wokeAt = performance.now();
    for (const fn of wakers) {
        try { fn(); } catch { /* the others still run */ }
    }
}
if (typeof document !== 'undefined') document.addEventListener('visibilitychange', () => { if (!document.hidden) wake(); });

/** The minute's check, shared: `add({ op, take })` for each part. */
export function createLooks(store) {
    const parts = [];
    let timer = 0, busy = false, stopped = false;
    async function tick(now = false) {
        clearTimeout(timer);
        if (stopped) return;
        timer = setTimeout(tick, EVERY_MS);
        // (the tab shown again asks once even while the player is still counted away: what is on screen is fresh)
        if (busy || hidden() || (away && !now)) return;
        const asking = parts.map((p) => [p, p.op()]).filter(([, op]) => op);
        // The owner's switches (js/data/features.js) come with every answer: asked for on their own too as the game is
        // looked at again, and in the minute's check when this map has nothing else to ask, so that a switch turned in
        // the admin page counts without the page being loaded again (the owner's ask, 2026-12-25). Last, so that past
        // the server's most looks in one call it is the one left out (its answer still says the switches).
        const ops = asking.map(([, op]) => op);
        if (now || !ops.length) ops.push({ type: 'switchLook' });
        busy = true;
        try {
            const rs = await store.look(ops);
            asking.forEach(([p], i) => { if (rs?.[i]?.result) p.take(rs[i].result); });
        } catch { /* not reached: asked again in a while */ } finally {
            busy = false;
        }
    }
    onWake(() => tick(true));
    timer = setTimeout(tick, EVERY_MS);
    return {
        add(part) { parts.push(part); },
        stop() { stopped = true; clearTimeout(timer); },
    };
}
