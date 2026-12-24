// The post box's offers, as a player has them (server/play.js swapLook): asked of the server a little after the game
// opens, every few minutes while it is open, and when the mailbox or the post box opens. An offer that came is a letter
// in the mailbox (js/ui/screens/mail.js): two rows of cards, what comes and what goes, with Accept and Decline. Only
// players with a confirmed email have a post box (the server tells a guest nothing).
import { CARDS } from '../data/cards.js';
import { uidOf } from '../game/cards.js';
import { swapEmpty } from '../game/trade.js';
import { h, button, icon, num } from './dom.js';
import { cardEl } from './card.js';
import { TEST } from './platform.js';

const LOOK_MS = 5 * 60000;
const FIRST_MS = TEST ? 900 : 7000;          // (the game's own first requests go before it)
const AGAIN_MS = 20000;                      // the mailbox or the post box opened again this soon does not ask again

// the offers this device has told of (a notice under the bell, once) and those seen in the mailbox: their ids
const KEY = 'dreamgravity.swaps';
const kept = () => { try { const k = JSON.parse(localStorage.getItem(KEY)); return { told: new Set(k?.told), seen: new Set(k?.seen) }; } catch { return { told: new Set(), seen: new Set() }; } };
const keep = ({ told, seen }) => { try { localStorage.setItem(KEY, JSON.stringify({ told: [...told].slice(-60), seen: [...seen].slice(-60) })); } catch { /* private mode */ } };

/** A fish or material as one card of many alike (its count shown beside it). */
export const sampleCard = (id) => ({ id, n: 0, q: {}, xp: 0, at: 0 });

/**
 * @param {{ ui: object, store: object, pic: string, onNote: Function, onGone: Function, onChange: () => void, onRead: () => void }} o
 *   pic: the mailbox's picture, for the notice; onNote, onGone: the notices under the bell (js/ui/inbox.js); onChange:
 *   the offers are not as they were; onRead: those that came were seen in the mailbox
 */
export function createSwaps({ ui, store, pic, onNote, onGone, onChange, onRead }) {
    let data = { in: [], out: [], today: 0, friends: null, theirs: null };
    let was = '';
    let at = -Infinity, timer = 0, stopped = false;
    const can = () => !!ui.cloud?.user()?.verified;

    function take(res) {
        if (!res) return;
        at = performance.now();
        data = { in: res.in || [], out: res.out || [], today: res.today || 0, friends: res.friends || data.friends, theirs: res.theirs || data.theirs };
        const k = kept();
        const waiting = new Set(data.in.map((o) => o.id));
        for (const o of data.in) if (!k.told.has(o.id)) {
            k.told.add(o.id);
            onNote({ key: `swap:${o.id}`, pic, frames: 4, title: o.kind === 'gift' ? `A gift from ${o.from}` : `${o.from} offers a swap`, lasting: true,
                text: 'In the mailbox, in the Outpost', until: o.ends, go: 'outpost' });
        }
        for (const id of k.told) if (!waiting.has(id)) onGone(`swap:${id}`);       // (taken, declined, taken back, its time up)
        keep(k);
        const is = JSON.stringify([data.in, data.out, data.today]);
        if (is !== was) { was = is; onChange(); }
    }
    /** Asks the server; `more`: { friends: true } for who can be sent to, { to } for what of a friend's could be asked for. */
    async function look(more = {}) {
        clearTimeout(timer);
        if (stopped) return;
        if (!document.hidden && can()) {
            at = performance.now();
            try {
                const [r] = await store.look([{ type: 'swapLook', ...more }]);
                if (r?.result) take(r.result);
            } catch { /* asked again in a while */ }
        }
        if (!stopped) { clearTimeout(timer); timer = setTimeout(look, LOOK_MS); }
    }
    timer = setTimeout(look, FIRST_MS);
    /** A move of the post box, sent; then looked again. @returns its result, or null (told as a toast) */
    async function move(op) {
        const r = await ui.ask(op);
        if (r) await look(op.type === 'swapOffer' ? { friends: true } : {});
        return r;
    }
    return {
        get list() { return data.in; },
        get out() { return data.out; },
        get today() { return data.today; },
        get friends() { return data.friends; },
        get theirs() { return data.theirs; },
        get can() { return can(); },
        /** How many offers came that were not seen in the mailbox yet. */
        get fresh() { const { seen } = kept(); return data.in.filter((o) => !seen.has(o.id)).length; },
        /** Whether an offer that came was seen in the mailbox already. */
        seen: (o) => kept().seen.has(o.id),
        /** The mailbox was opened with them in it. */
        read() {
            const k = kept();
            if (data.in.every((o) => k.seen.has(o.id))) return;
            for (const o of data.in) k.seen.add(o.id);
            keep(k);
            onRead();
        },
        /** The mailbox or the post box opened: asks again, unless it just did. */
        opened(more = {}) { if (performance.now() - at > AGAIN_MS || Object.keys(more).length) look(more); },
        look,
        async accept(o) {
            const r = await move({ type: 'swapAccept', id: o.id });
            if (r) ui.toast(r.heart ? 'Accepted. +1 heart' : 'Accepted.');
            return r;
        },
        async decline(o) {
            if (!await ui.confirm(`Decline ${o.from}'s ${o.kind === 'gift' ? 'gift' : 'offer'}? It goes back to them.`, 'Decline', 'Keep it')) return null;
            return move({ type: 'swapDecline', id: o.id });
        },
        async cancel(o) {
            const r = await move({ type: 'swapCancel', id: o.id });
            if (r) ui.toast('Taken back.');
            return r;
        },
        send: (to, give, ask) => move({ type: 'swapOffer', to, give, ask }),
        stop() { stopped = true; clearTimeout(timer); },
    };
}

/** One side of an offer as a row of small cards ({ cards: [card], stacks: { id: n } }: a fish or material once, its
 *  count on it). `tap(what)`: each card pressed ({ uid } or { id } of a stack); `extra(what)`: drawn under a card. */
export function sideRow(side, { tap = null, extra = null, empty = null } = {}) {
    const cards = (side?.cards || []).filter((c) => c && CARDS[c.id]);
    const stacks = Object.entries(side?.stacks || {}).filter(([id, n]) => CARDS[id] && n > 0);
    if (!cards.length && !stacks.length) return h('div', { class: 'sw-cards is-empty' }, empty);
    const one = (card, what, n = 0) => h('div', { class: 'sw-card' },
        cardEl(card, { size: 'tile', onClick: tap ? () => tap(what) : null }),
        n > 1 ? h('span', { class: 'mk-stack sw-n', title: `${num(n)} of them` }, `x${num(n)}`) : null,
        extra ? extra(what) : null);
    return h('div', { class: 'sw-cards' }, ...cards.map((c) => one(c, { uid: uidOf(c) })), ...stacks.map(([id, n]) => one(sampleCard(id), { id }, n)));
}

/** An offer that came, as a letter of the mailbox (and of the post box): who sends it, what comes (and, for a swap,
 *  what it asks of the player), Accept and Decline. */
export function swapLetter(ui, o, { isNew = false } = {}) {
    const gift = o.kind === 'gift' || swapEmpty(o.ask);
    let busy = false;
    const act = async (e, f) => {
        if (busy) return;
        busy = true;
        for (const b of e.currentTarget.closest('.sw-letter').querySelectorAll('button')) b.disabled = true;
        await f(o);
        busy = false;
        if (['mail', 'swap'].includes(ui.route[0])) ui.refresh();
    };
    return h('div', { class: `panel mail-letter sw-letter ${isNew ? 'is-new' : ''}`.trim(), data: { kind: 'swapOffer', offer: o.id } },
        h('div', { class: 'sw-body' },
            h('p', { class: 'sw-from' }, gift ? icon('heart', '') : null, h('b', null, o.from), h('span', { class: 'sw-kind' }, gift ? 'Gift' : 'Swap')),
            h('div', { class: 'sw-side' }, h('span', { class: 'sw-side-k' }, 'You get'), sideRow(o.give)),
            gift ? null : h('div', { class: 'sw-side' }, h('span', { class: 'sw-side-k' }, 'You give'), sideRow(o.ask))),
        h('div', { class: 'mail-side' },
            h('div', { class: 'mail-top' }, isNew ? h('span', { class: 'mail-new' }, 'New') : null, h('span', { class: 'mail-when' }, new Date(o.at).toLocaleDateString(undefined, { day: 'numeric', month: 'short' }))),
            h('div', { class: 'sw-acts' },
                button('Accept', (e) => act(e, (x) => ui.swaps.accept(x)), { cls: 'btn--go' }),
                button('Decline', (e) => act(e, (x) => ui.swaps.decline(x))))));
}
