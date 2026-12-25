// Trading with another player, live: the page's side of js/game/livetrade.js. A right click on a player (a long press)
// has Trade; they get a prompt at the top of their screen ("Ana wants to trade", Accept, Decline) for half a minute,
// and once they accept, both have the same window (js/ui/screens/swap.js): each lays down cards, fish and materials,
// presses Ready, then Trade. Each change goes to the other over the lobby's channel at once (js/ui/lobby.js 'tr'), as
// it is: no card moves until both pressed Trade.
//
// Then one page (the sender: livetrade.js senderOf) makes the post box's offer with exactly what the window holds,
// after checking that the other's cards are what the server says they hold; the other's page takes it only if the
// offer the server keeps is what its window showed (offerIs), else says no and the sender takes it back. The server
// does the rest, as for any offer: what each side holds is checked there, both sides move at once, and nothing is
// given twice or lost whatever request fails (server/play.js, js/game/trade.js).
//
// Leaving the window, going to another place, closing the game or losing the channel ends the trade for both: the
// other is told, or sees this player gone from the place. An offer made and not taken yet is then taken back.
import { T } from '../data/tuning.js';
import { featureOn, offSwitch } from '../data/features.js';
import { isOpen } from '../game/player.js';
import { friendHandle } from '../game/trade.js';
import { tradeStep, senderOf, offerMove, shelfHas, offerIs, sideEmpty } from '../game/livetrade.js';
import { h, button } from './dom.js';
import { t } from '../lang/index.js';

const ROUTE = 'swap';                        // (the window's place in the address: js/ui/places.js)

/**
 * @param {object} o
 * @param {object} o.ui
 * @param {object} o.store
 * @param {object} o.lobby       js/ui/lobby.js
 * @param {() => number} o.now
 * @returns the trade's controls: ask(key), heard(from, m), onLobby(), moved(), el (the prompt), and for the window
 *   state, offer(cards, stacks), ready(on), press(), closed()
 */
export function createLiveTrade({ ui, store, lobby, now = Date.now }) {
    let st = null;                           // the trade (js/game/livetrade.js), or null
    let ticker = 0;
    let held = null;                         // a 'set' waiting its turn (T.swap.live.setMs), and when the last one went
    let setAt = -Infinity;
    let setTimer = 0;
    let working = false;                     // (the exchange's requests are on their way)
    const L = () => T.swap.live;
    const myHandle = () => { const id = ui.cloud?.user?.()?.id; return id ? friendHandle(id) : null; };
    const nameOf = (key) => lobby.players.find((p) => p.key === key)?.name || 'Player';
    const theirName = () => st?.them?.name || nameOf(st?.them?.key);
    /** Why this player cannot trade now (null: they can). */
    function cant() {
        if (!featureOn(ROUTE) || offSwitch(ROUTE)) return 'off';
        if (!isOpen(store.save, ROUTE)) return 'level';
        if (!ui.swaps?.can) return 'email';
        return null;
    }

    // ---- the prompt at the top: asked by somebody (Accept, Decline), or asking (Cancel); a bar running out its time
    const el = h('div', { class: 'trade-ask', hidden: true, role: 'status', 'aria-live': 'polite' });
    function prompt() {
        if (!st || !['asking', 'asked'].includes(st.phase)) { el.hidden = true; el.replaceChildren(); el.dataset.trade = ''; return; }
        if (el.dataset.trade === `${st.id}.${st.phase}`) return;
        el.dataset.trade = `${st.id}.${st.phase}`;
        const left = Math.max(0, (st.phase === 'asked' ? L().askMs - L().askEdgeMs : L().askMs) - (now() - st.at));
        const bar = h('i', { class: 'trade-ask-bar' });
        bar.style.animationDuration = `${left}ms`;
        el.replaceChildren(st.phase === 'asked'
            ? h('p', { class: 'trade-ask-text' }, h('b', { translate: 'no' }, theirName()), ' wants to trade')
            : h('p', { class: 'trade-ask-text' }, 'Waiting for ', h('b', { translate: 'no' }, theirName())),
        h('div', { class: 'trade-ask-acts' }, ...(st.phase === 'asked'
            ? [button('Accept', () => apply({ do: 'answer', yes: true, h: myHandle(), now: now() }), { cls: 'btn--go' }), button('Decline', () => apply({ do: 'answer', yes: false, now: now() }))]
            : [button('Cancel', () => apply({ do: 'leave', now: now() }))])),
        h('span', { class: 'trade-ask-time' }, bar));
        el.hidden = false;
    }

    // ---- telling the other: one message at a time, a change of the offer no more often than setMs (the last one wins)
    function send(m) {
        if (m.w === 'set') {
            held = m;
            const wait = setAt + L().setMs - now();
            if (wait > 0) { clearTimeout(setTimer); setTimer = setTimeout(flush, wait); return; }
            flush();
            return;
        }
        flush();                             // (a change still waiting goes first: a Ready after it is about the offer with it)
        const { t, ...rest } = m;
        lobby.trade(t, rest);
    }
    function flush() {
        clearTimeout(setTimer);
        if (!held) return;
        const { t, ...rest } = held;
        held = null;
        setAt = now();
        lobby.trade(t, rest);
    }

    const TOLD = {
        no: (n) => t('{player} declined.', { player: n }, 'trade'), busy: (n) => `${n} is trading with someone else.`, level: (n) => `${n} cannot trade yet.`,
        email: (n) => `${n} cannot trade yet.`, off: () => 'Trading is closed for now.', late: (n) => `${n} did not answer.`,
        cancelled: (n) => `${n} left the trade.`, gone: (n) => t('{player} left.', { player: n }, 'trade'), done: (n) => `Traded with ${n}.`,
        diff: () => 'Trade stopped: the cards were not as shown.', fail: () => 'The trade did not go through.',
        timeout: () => 'The trade took too long.',
    };

    /** One thing happened: the trade moves on, its messages go, and the screen follows. */
    function apply(ev) {
        const before = st;
        const r = tradeStep(st, ev);
        st = r.st;
        for (const m of r.send) send(m);
        if (st?.phase === 'over') {
            const done = st;
            st = null;
            finish(done, r.tell);
        } else if (r.tell === 'open') {
            if (ui.route[0] !== ROUTE) ui.go(ROUTE);
        } else if (r.tell === 'swap') {
            exchange(st);
        } else if (r.tell === 'sent' && st && senderOf(st) === 'them') {
            take(st);
        }
        tick();
        prompt();
        // (the window drawn again only when something changed: a second passing changes nothing of it)
        if (ui.route[0] === ROUTE && (st !== before || r.tell)) ui.refresh();
        return r;
    }

    /** The trade is over: what is said, the window shut, and an offer made and not taken taken back. */
    async function finish(done, tell) {
        const name = done.them.name || nameOf(done.them.key);
        if (ui.route[0] === ROUTE) ui.go('');
        const mine = senderOf(done) === 'me' && done.offer;
        if (mine && !done.end.ok) {
            // (taken back: it comes back at once. Taken by the other meanwhile, it went through after all)
            const r = await request({ type: 'swapCancel', id: done.offer });
            if (r?.error && /answered/.test(r.error)) { ui.toast(TOLD.done(name)); await store.sync(); }
            else if (tell && TOLD[tell]) ui.toast(TOLD[tell](name));
            ui.swaps?.look();
            return;
        }
        if (tell === 'day') ui.toast(senderOf(done) === 'me' ? `${T.swap.perDay} trades a day: more tomorrow.` : `${name} has made ${T.swap.perDay} trades today.`);
        else if (tell && TOLD[tell]) ui.toast(TOLD[tell](name));
        // (the sender's side of a trade done comes with its next answer from the server: asked for now)
        if (done.end.ok && mine) await store.sync();
        if (done.end.ok) ui.swaps?.look();
    }

    /** A move only the server makes, its answer whole ({ result } or { error }; null: no answer). */
    async function request(op) {
        try { return (await store.request([op]))[0] || null; } catch { return null; }
    }
    async function look(op) {
        try { return (await store.look([op]))[0] || null; } catch { return null; }
    }
    const still = (s) => st && st.id === s.id && st.phase === 'swap';

    /** Both pressed Trade. The sender checks the other's cards with the server and makes the offer; the other waits for it. */
    async function exchange(s) {
        if (senderOf(s) !== 'me' || working) return;
        working = true;
        try {
            await store.sync();                       // (what this page has queued goes first: the server sees what the window does)
            if (!still(s)) return;
            if (!sideEmpty(s.theirs)) {
                const r = await look({ type: 'swapLook', to: s.them.to });
                const shelf = r?.result?.theirs;
                if (!still(s)) return;
                if (!shelf || shelf.to !== s.them.to) { apply({ do: 'end', ok: false, y: 'fail', now: now() }); return; }
                if (shelfHas(shelf, s.theirs)) { apply({ do: 'end', ok: false, y: 'diff', now: now() }); return; }
            }
            if ((ui.swaps?.today || 0) >= T.swap.perDay) { apply({ do: 'end', ok: false, y: 'day', now: now() }); return; }
            const r = await request(offerMove(s));
            if (!r?.result?.id) {
                if (r?.error) ui.toast(r.error);
                if (still(s)) apply({ do: 'end', ok: false, y: /today/.test(r?.error || '') ? 'day' : 'fail', now: now() });
                return;
            }
            // (gone over meanwhile, the other left: the offer made is taken back)
            if (!still(s)) { await request({ type: 'swapCancel', id: r.result.id }); return; }
            apply({ do: 'sent', offer: r.result.id, now: now() });
        } finally {
            working = false;
        }
    }

    /** The other made the offer: taken if it is the one the window shows, else not (they take it back). */
    async function take(s) {
        if (working) return;
        working = true;
        try {
            ui.swaps?.hush(s.offer);                  // (no notice of it under the bell: it is being taken)
            const r = await look({ type: 'swapLook' });
            const o = (r?.result?.in || []).find((x) => x.id === s.offer);
            if (!still(s)) return;
            if (!offerIs(o, s)) { apply({ do: 'end', ok: false, y: 'diff', now: now() }); return; }
            const a = await request({ type: 'swapAccept', id: s.offer });
            const name = s.them.name || nameOf(s.them.key);
            if (a?.result) {
                // (done, whatever the other's page does now: said here even if it left meanwhile)
                if (still(s)) apply({ do: 'end', ok: true, now: now() });
                else ui.toast(TOLD.done(name));
                if (a.result.heart) ui.toast('+1 heart');
            } else {
                if (a?.error) ui.toast(a.error);
                if (still(s)) apply({ do: 'end', ok: false, y: 'fail', now: now() });
            }
        } finally {
            working = false;
        }
    }

    // ---- time: what waits too long ends (a timer only while a trade is on)
    function tick() {
        if (st && !ticker) ticker = setInterval(() => apply({ do: 'tick', now: now() }), 1000);
        else if (!st && ticker) { clearInterval(ticker); ticker = 0; }
    }

    // a page shut or put away for good: the other is told (as far as there is time to)
    addEventListener('pagehide', () => { if (st) apply({ do: 'leave', now: now() }); });

    return {
        el,
        /** The trade as it is (null: none): for the window. */
        get state() { return st; },
        /** Whether this player can ask somebody now: null, or why not ('off', 'level', 'email', 'busy'). */
        cant: () => cant() || (st ? 'busy' : null),
        /** Asks another player here to trade. */
        ask(key) {
            const why = cant();
            if (why === 'email') { ui.toast('Add an email in Settings to trade.'); return; }
            if (why) return;
            const p = lobby.players.find((x) => x.key === key);
            if (!p || !myHandle()) return;
            if (st) { ui.toast(`Finish the trade with ${theirName()} first.`); return; }
            apply({ do: 'ask', id: `${lobby.key}.${now().toString(36)}`, key, name: p.name, h: myHandle(), now: now() });
        },
        /** A trade message from another player (js/ui/lobby.js onTrade). */
        heard(from, m) {
            // (only from somebody in the same place: one who walked off is not traded with)
            if (!lobby.players.some((p) => p.key === from)) return;
            apply({ heard: m, from, name: nameOf(from), now: now(), can: cant(), me: lobby.key, h: myHandle() });
        },
        /** Who is here changed (js/ui/lobby.js onChange): the other gone from the place, or the channel lost, ends it. */
        onLobby() {
            if (!st) return;
            if (lobby.status.state !== 'on' || !lobby.players.some((p) => p.key === st.them.key)) apply({ do: 'gone', now: now() });
        },
        /** This player went to another place. */
        moved() { if (st) apply({ do: 'leave', now: now() }); },
        // ---- the window's
        offer(cards, stacks) { apply({ do: 'offer', cards, stacks, now: now() }); },
        ready(on) { apply({ do: 'ready', on, now: now() }); },
        press() { apply({ do: 'trade', now: now() }); },
        /** The window was shut (not drawn again): the trade is left. */
        closed() { if (st && ['open', 'swap'].includes(st.phase)) apply({ do: 'leave', now: now() }); },
        get name() { return theirName(); },
    };
}
