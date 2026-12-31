// The post box's offers, as a player has them (server/play.js swapLook). A live trade (js/ui/livetrade.js) is made of
// one such offer, made and taken at once; the post box in the Plaza that made them by hand is gone, and those still
// waiting from it (or of a trade whose other page left before taking it) are in the mailbox (js/ui/screens/mail.js):
// one that came is a letter with two rows of cards, what comes and what goes, Accept and Decline; one the player sent
// a row with Take back. (Not answered in T.swap.days, an offer goes back to its sender by itself.) Asked of the server
// a little after the game opens, when the mailbox opens, and after a trade: offers come only from trades now, so
// nothing asks again by itself. Only players with a confirmed email have them (the server tells a guest nothing).
import { T } from '../data/tuning.js';
import { CARDS } from '../data/cards.js';
import { uidOf } from '../game/cards.js';
import { swapEmpty } from '../game/trade.js';
import { isGiantRelic, tradeableAt } from '../game/giantrelics.js';
import { h, button, icon, num } from './dom.js';
import { cardEl } from './card.js';
import { TEST } from './platform.js';
import { LANG, said } from '../lang/index.js';

/** The day an offer was made, short ("Dec 25"), in the language in use. */
export const dayOf = (at) => said(new Date(at).toLocaleDateString(LANG === 'en' ? undefined : LANG, { day: 'numeric', month: 'short' }));

// ---- the Giant's relics that change hands rest a while before they can again (js/game/giantrelics.js tradeableAt)
/** How many Giant's relics are among cards. */
export const giantRelicsIn = (cards) => (cards || []).filter((c) => c && isGiantRelic(c.id)).length;
/** The warning shown before a Giant's relic goes to another player (the owner's words, 2026-12-31), or null when none
 *  of `n` relics: a line of the window. */
export const relicRestText = (n) => (n > 1 ? `These relics can't be traded again for ${T.giantRelics.tradeDays} days.` : `This relic can't be traded again for ${T.giantRelics.tradeDays} days.`);
export const relicRestNote = (n, cls = 'relic-rest') => (n > 0 ? h('p', { class: cls }, relicRestText(n)) : null);
/** When a resting relic can be traded again, in words (its card's tooltip, its detail). */
export const restUntil = (card) => `Can be traded again on ${dayOf(tradeableAt(card))}.`;

const FIRST_MS = TEST ? 900 : 7000;          // (the game's own first requests go before it)
const AGAIN_MS = 20000;                      // the mailbox opened again this soon does not ask again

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
    let data = { in: [], out: [], today: 0 };
    let was = '';
    let at = -Infinity, timer = 0, stopped = false;        // (timer: the first look only)
    const can = () => !!ui.cloud?.user()?.verified;

    function take(res) {
        if (!res) return;
        at = performance.now();
        data = { in: res.in || [], out: res.out || [], today: res.today || 0 };
        const k = kept();
        const waiting = new Set(data.in.map((o) => o.id));
        for (const o of data.in) if (!k.told.has(o.id)) {
            k.told.add(o.id);
            onNote({ key: `swap:${o.id}`, pic, frames: 4, title: o.kind === 'gift' ? `A gift from ${o.from}` : `${o.from} offers a trade`, lasting: true,
                text: 'In the mailbox, in the Outpost', until: o.ends, go: 'outpost' });
        }
        for (const id of k.told) if (!waiting.has(id)) onGone(`swap:${id}`);       // (taken, declined, taken back, its time up)
        keep(k);
        const is = JSON.stringify([data.in, data.out, data.today]);
        if (is !== was) { was = is; onChange(); }
    }
    /** Asks the server. */
    async function look() {
        clearTimeout(timer);
        if (stopped || !can()) return;
        at = performance.now();
        try {
            const [r] = await store.look([{ type: 'swapLook' }]);
            if (r?.result) take(r.result);
        } catch { /* asked again when the mailbox opens */ }
    }
    timer = setTimeout(look, FIRST_MS);
    /** A move of an offer (accepted, declined, taken back), sent; then looked again. @returns its result, or null (told as a toast) */
    async function move(op) {
        const r = await ui.ask(op);
        if (r) await look();
        return r;
    }
    return {
        get list() { return data.in; },
        get out() { return data.out; },
        get today() { return data.today; },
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
        /** The mailbox opened: asks again, unless it just did. */
        opened() { if (performance.now() - at > AGAIN_MS) look(); },
        look,
        /** An offer being taken in a live trade (js/ui/livetrade.js): no notice of it under the bell, nor a New mark. */
        hush(id) {
            const k = kept();
            k.told.add(id);
            k.seen.add(id);
            keep(k);
        },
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
        stop() { stopped = true; clearTimeout(timer); },
    };
}

/** One side of an offer as a row of small cards ({ cards: [card], stacks: { id: n } }: a fish or material once, its
 *  count on it). `tap(what)`: each card pressed ({ uid } or { id } of a stack); `extra(what)`: drawn under a card;
 *  `look`: the cards are another player's, their details shown on a right click or a long press (js/ui/cardmenu.js). */
export function sideRow(side, { tap = null, extra = null, empty = null, look = false } = {}) {
    const cards = (side?.cards || []).filter((c) => c && CARDS[c.id]);
    const stacks = Object.entries(side?.stacks || {}).filter(([id, n]) => CARDS[id] && n > 0);
    if (!cards.length && !stacks.length) return h('div', { class: 'sw-cards is-empty' }, empty);
    const face = (card, what) => {
        const el = cardEl(card, { size: 'tile', onClick: tap ? () => tap(what) : null });
        if (look) { el.look = { card, links: null }; el.classList.add('has-look'); }
        return el;
    };
    const one = (card, what, n = 0) => h('div', { class: 'sw-card' },
        face(card, what),
        n > 1 ? h('span', { class: 'mk-stack sw-n', title: `${num(n)} of them` }, `x${num(n)}`) : null,
        extra ? extra(what) : null);
    return h('div', { class: 'sw-cards' }, ...cards.map((c) => one(c, { uid: uidOf(c) })), ...stacks.map(([id, n]) => one(sampleCard(id), { id }, n)));
}

/** An offer that came, as a letter of the mailbox: who sends it, what comes (and, for a swap, what it asks of the
 *  player), Accept and Decline. */
export function swapLetter(ui, o, { isNew = false } = {}) {
    const gift = o.kind === 'gift' || swapEmpty(o.ask);
    let busy = false;
    const act = async (e, f) => {
        if (busy) return;
        busy = true;
        for (const b of e.currentTarget.closest('.sw-letter').querySelectorAll('button')) b.disabled = true;
        await f(o);
        busy = false;
        if (ui.route[0] === 'mail') ui.refresh();
    };
    return h('div', { class: `panel mail-letter sw-letter ${isNew ? 'is-new' : ''}`.trim(), data: { kind: 'swapOffer', offer: o.id } },
        h('div', { class: 'sw-body' },
            h('p', { class: 'sw-from' }, gift ? icon('heart', '') : null, h('b', { translate: 'no' }, o.from), h('span', { class: 'sw-kind' }, gift ? 'Gift' : 'Swap')),
            h('div', { class: 'sw-side' }, h('span', { class: 'sw-side-k' }, 'You get'), sideRow(o.give)),
            gift ? null : h('div', { class: 'sw-side' }, h('span', { class: 'sw-side-k' }, 'You give'), sideRow(o.ask)),
            relicRestNote(giantRelicsIn([...(o.give?.cards || []), ...(o.ask?.cards || [])]))),
        h('div', { class: 'mail-side' },
            h('div', { class: 'mail-top' }, isNew ? h('span', { class: 'mail-new' }, 'New') : null, h('span', { class: 'mail-when' }, dayOf(o.at))),
            h('div', { class: 'sw-acts' },
                button('Accept', (e) => act(e, (x) => ui.swaps.accept(x)), { cls: 'btn--go' }),
                button('Decline', (e) => act(e, (x) => ui.swaps.decline(x))))));
}

/** An offer this player sent that is still waiting (from the post box, or a trade left before it was taken), as a row
 *  of the mailbox: to whom, what goes (and what it asks), Take back. */
export function swapWaiting(ui, o) {
    const gift = o.kind === 'gift' || swapEmpty(o.ask);
    return h('div', { class: 'panel mail-letter sw-mine', data: { kind: 'swapOut', offer: o.id } },
        h('div', { class: 'sw-body' },
            h('p', { class: 'sw-from' }, gift ? icon('heart', '') : null, h('span', { class: 'sw-kind' }, 'To'), h('b', { translate: 'no' }, o.to)),
            h('div', { class: 'sw-side' }, h('span', { class: 'sw-side-k' }, 'You give'), sideRow(o.give)),
            gift ? null : h('div', { class: 'sw-side' }, h('span', { class: 'sw-side-k' }, `${o.to} gives`), sideRow(o.ask))),
        h('div', { class: 'mail-side' },
            h('div', { class: 'mail-top' }, h('span', { class: 'mail-when' }, dayOf(o.at))),
            o.state === 'accepted' ? h('p', { class: 'sw-hint' }, 'Being taken')
                : button('Take back', async (e) => { e.currentTarget.disabled = true; await ui.swaps.cancel(o); if (ui.route[0] === 'mail') ui.refresh(); })));
}
