// A live trade between two players in the same place (MMO style): one right-clicks the other and asks, the other
// accepts, and both lay down cards, fish and materials in one shared window (js/ui/screens/swap.js), each press Ready,
// then Trade. The page's side of it (the messages, the prompt, the window) is js/ui/livetrade.js; its messages go over
// the lobby's channel ('tr': js/ui/lobby.js).
//
// Nothing here moves a card. The exchange is the post box's offer (js/game/trade.js swap*, server/play.js): ONE of
// the two pages, the sender, makes the offer with exactly what the window holds, addressed to the other, and the
// other's page takes it only if the offer the server holds is what its window showed; else it says no and the sender
// takes it back. The server checks what each side holds and moves both sides at once, nothing given twice or lost.
//
// This file is the trade's state and its rules, nothing else, so that both sides can be played through in a test:
// what each message does, when the trade is over, who sends the offer, and whether an offer is the one shown.
//
// One trade: { phase, id, asker, them: { key, name, to }, at, mine, theirs, ready, go, offer }
//   phase    'asking' (this player asked, waits), 'asked' (asked by them: the prompt), 'open' (the window), 'swap'
//            (both pressed Trade: the offer is being made and taken), 'over' (done, or not: `end`)
//   id       the trade's own word, made by whoever asked: every message carries it, so an old trade's late news
//            does nothing to a new one
//   them.to  their post box handle (js/game/trade.js friendHandle), what the offer is addressed to
//   mine, theirs  { v, cards: [card], stacks: { id: n } }: each side's offer and its version (one more each change)
//   ready, go     { me, them }: the versions [asker's, other's] that side pressed Ready (Trade) on, or null. A side is
//            ready only while both offers are still as they were then: any change un-readies both, on both screens,
//            however the messages cross.
//   offer    the post box offer's id, once the sender made it
//
// The messages (the lobby adds k: from, t: to): { i: id, w: what, ... }
//   ask { h }            I ask you to trade; h: my handle          yes { h }   I accept
//   no { y }             I do not (y: 'busy', 'level', 'email', 'off', 'late' (no answer); nothing: declined)
//   off                  gone: I left the window, the place or the game
//   set { v, c, s }      my offer now, version v: c its cards (as js/game/sheet.js draws them), s its stacks
//   rdy { r }            ready on these versions (null: not ready)        go { g }   Trade pressed on these versions
//   sent { o }           (the sender) I made the offer, its id o
//   end { ok, y }        (either) how the exchange ended: 1 (done), or not (y: 'diff' not as shown, 'day', 'fail')
import { T } from '../data/tuning.js';
import { CARDS } from '../data/cards.js';
import { uidOf, statKeys, isStack } from './cards.js';

const L = () => T.swap.live;
const PHASES = ['asking', 'asked', 'open', 'swap'];

/** A side with nothing on it. */
export const emptySide = () => ({ v: 0, cards: [], stacks: {} });
/** Whether an offer holds nothing. */
export const sideEmpty = (side) => !side?.cards?.length && !Object.keys(side?.stacks || {}).length;

// ---- cards as they go over the channel, and as they come
const int = (v, lo, hi) => (Number.isInteger(v) && v >= lo && v <= hi ? v : null);
/** A card as it goes in a message: only what drawing it (and telling it apart) needs. */
export function slimCard(c) {
    const out = { id: c.id, n: c.n, q: { ...(c.q || {}) }, xp: Math.floor(c.xp || 0) };
    if (c.m) out.m = c.m;
    if (c.u) out.u = c.u;
    if (c.st) out.st = c.st;
    if (c.by) out.by = c.by;
    return out;
}
/** A card that came in a message, checked (null: not one that can be traded: a fish or material, or unknown). */
export function cleanCard(raw) {
    if (!raw || typeof raw !== 'object' || typeof raw.id !== 'string' || !Object.hasOwn(CARDS, raw.id) || isStack(raw.id)) return null;
    const kind = CARDS[raw.id].kind;
    const n = int(raw.n, 1, Number.MAX_SAFE_INTEGER);
    const xp = typeof raw.xp === 'number' && Number.isFinite(raw.xp) && raw.xp >= 0 && raw.xp <= 1e12 ? Math.floor(raw.xp) : null;
    if (n === null || xp === null) return null;
    const keys = statKeys(raw.id);
    if (keys.length && (!raw.q || typeof raw.q !== 'object')) return null;
    const q = {};
    for (const key of keys) {
        q[key] = int(raw.q[key], 0, 100);
        if (q[key] === null) return null;
    }
    const out = { id: raw.id, n, q, xp, at: 0 };
    if (raw.m != null) {
        if (typeof raw.m !== 'string' || !Object.hasOwn(T.mutations, raw.m) || !keys.length) return null;
        out.m = raw.m;
    }
    const u = int(raw.u, 1, T.upgrade.max);
    if (u && (kind === 'equipment' || kind === 'blessing')) out.u = u;
    // (the Fortune Stone's level, +1 to +5: js/game/fortune.js; else its mark is not the server's and the trade is refused)
    else if (raw.id === 'fortune_stone' && int(raw.u, 1, T.fortune.steps.length)) out.u = raw.u;
    const st = int(raw.st, 1, 1000);
    if (st && kind === 'creature') out.st = st;
    if (kind === 'treasure' && typeof raw.by === 'string' && raw.by.trim()) out.by = raw.by.trim().slice(0, 40);
    return out;
}
/** What tells one card from another for the trade: its number, rolls, XP, upgrades, stars and finder. Two cards with
 *  the same mark are the same card, as good. */
export const markOf = (c) => JSON.stringify([uidOf(c), statKeys(c.id).map((k) => c.q?.[k] ?? null), Math.floor(c.xp || 0), c.u || 0, c.st || 0, c.by || '']);

/** An offer that came in a 'set' message ({ c, s }), checked: { cards, stacks }, or null when any of it is not right
 *  (the whole message is then dropped: nothing of it shown). */
export function cleanOffer(c, s) {
    if (!Array.isArray(c) || c.length > T.swap.cards) return null;
    const cards = c.map(cleanCard);
    if (cards.some((x) => !x) || new Set(cards.map(uidOf)).size !== cards.length) return null;
    if (!s || typeof s !== 'object' || Array.isArray(s)) return null;
    const entries = Object.entries(s);
    if (entries.length > T.swap.stacks) return null;
    for (const [id, n] of entries) if (!Object.hasOwn(CARDS, id) || !isStack(id) || !int(n, 1, T.swap.stackMost)) return null;
    return { cards, stacks: Object.fromEntries(entries) };
}

// ---- the trade's state
/** The versions of both offers, the asker's first: what Ready and Trade are pressed on. */
export const versions = (st) => (st.asker ? [st.mine.v, st.theirs.v] : [st.theirs.v, st.mine.v]);
const same = (a, b) => Array.isArray(a) && Array.isArray(b) && a.length === 2 && a[0] === b[0] && a[1] === b[1];
const pair = (r) => (Array.isArray(r) && r.length === 2 && r.every((v) => int(v, 0, 1e9) !== null) ? [r[0], r[1]] : null);
/** Whether a side ('me' or 'them') is ready on the offers as they are now. */
export const isReady = (st, who) => !!st && same(st.ready[who], versions(st));
/** Whether a side pressed Trade on the offers as they are now. */
export const pressed = (st, who) => !!st && same(st.go[who], versions(st)) && isReady(st, who);
/** Whether both are ready, and something is on the table. */
export const bothReady = (st) => isReady(st, 'me') && isReady(st, 'them') && !(sideEmpty(st.mine) && sideEmpty(st.theirs));
/** Which page makes the offer: the asker's, unless it gives nothing (an offer must give something: then the other's,
 *  and it is a gift). 'me' or 'them'. */
export function senderOf(st) {
    const asker = st.asker ? 'me' : 'them';
    const side = st.asker ? st.mine : st.theirs;
    return sideEmpty(side) ? (asker === 'me' ? 'them' : 'me') : asker;
}
/** Whether this player's own offer may change now: the window open, and Trade not pressed on it. */
export const canChange = (st) => st?.phase === 'open' && !pressed(st, 'me');

const at = (st, now) => ({ ...st, at: now });
/** A trade begun: asked by this player (`asker`), or by them; the window still shut. */
const fresh = (id, asker, key, name, h, now) => ({ phase: asker ? 'asking' : 'asked', id, asker, them: { key, name, to: h }, at: now,
    mine: emptySide(), theirs: emptySide(), ready: { me: null, them: null }, go: { me: null, them: null }, offer: null });
/** A post box handle as a message says it (null: not one). */
const handleOf = (h) => (typeof h === 'string' && /^[0-9a-z]{2,40}$/.test(h) ? h : null);
const over = (st, end, now) => ({ ...st, phase: 'over', end, at: now });
/** A message to the other player of this trade. */
const to = (st, w, more = {}) => ({ t: st.them.key, i: st.id, w, ...more });
const sideIds = (side) => ({ cards: side.cards.map(uidOf), stacks: { ...side.stacks } });

/**
 * One thing happening to the trade. `st`: the trade (null: none). `ev`, one of:
 *   { do: 'ask', id, key, name, h, now }   this player asks `key` (h: this player's handle)
 *   { do: 'answer', yes, h, now }          this player answers the prompt
 *   { do: 'offer', cards, stacks }         this player's offer changed (as it is now: cards whole)
 *   { do: 'ready', on }  { do: 'trade' }   Ready pressed (or let go), Trade pressed
 *   { do: 'sent', offer }                  (the sender) the offer is made
 *   { do: 'end', ok, y, now }              this page's part of the exchange ended (the taker's, or a sender who could not)
 *   { do: 'leave', now }                   this player left (the window, the place, the game)
 *   { do: 'gone', now }                    the other is not here any more (left the place, the game, or the link broke)
 *   { do: 'tick', now }                    time passes (what was waited for too long ends)
 *   { heard, from, name, now, can, me, h } a message from player `from` (name: theirs, as the lobby has it); can: why
 *                                          this player cannot trade (null: can); me, h: this player's key and handle
 * @returns {{ st: ?object, send: object[], tell: ?string }} the trade now, the messages to send, and what to tell the
 *   player (a word: 'asked', 'no', 'busy', 'level', 'email', 'late', 'cancelled', 'gone', 'open', 'swap', 'sent',
 *   'done', 'fail', 'diff', 'day', 'timeout')
 */
export function tradeStep(st, ev) {
    const out = (next, send = [], tell = null) => ({ st: next, send, tell });
    const now = ev.now ?? st?.at ?? 0;
    const live = st && PHASES.includes(st.phase);
    if (ev.heard) return heard(st, ev, now, out);
    switch (ev.do) {
        case 'ask': {
            if (live) return out(st, [], 'busy');
            const next = fresh(ev.id, true, ev.key, ev.name, null, now);
            return out(next, [to(next, 'ask', { h: ev.h })], 'asked');
        }
        case 'answer': {
            if (st?.phase !== 'asked') return out(st);
            if (!ev.yes) return out(over(st, { ok: false, y: 'no' }, now), [to(st, 'no')]);
            return out(at({ ...st, phase: 'open' }, now), [to(st, 'yes', { h: ev.h })], 'open');
        }
        case 'offer': {
            if (!canChange(st)) return out(st);
            const mine = { v: st.mine.v + 1, cards: ev.cards.map(slimCard), stacks: { ...ev.stacks } };
            const next = { ...st, mine, ready: { me: null, them: null }, go: { me: null, them: null } };
            return out(next, [to(next, 'set', { v: mine.v, c: mine.cards, s: mine.stacks })]);
        }
        case 'ready': {
            if (!canChange(st)) return out(st);
            const r = ev.on && !(sideEmpty(st.mine) && sideEmpty(st.theirs)) ? versions(st) : null;
            return out({ ...st, ready: { ...st.ready, me: r } }, [to(st, 'rdy', { r })]);
        }
        case 'trade': {
            if (st?.phase !== 'open' || !bothReady(st) || pressed(st, 'me')) return out(st);
            const g = versions(st);
            const next = { ...st, go: { ...st.go, me: g } };
            return begin(next, [to(st, 'go', { g })], now, out);
        }
        case 'sent': {
            if (st?.phase !== 'swap' || senderOf(st) !== 'me' || st.offer) return out(st);
            return out(at({ ...st, offer: ev.offer }, now), [to(st, 'sent', { o: ev.offer })], 'sent');
        }
        case 'end': {
            if (st?.phase !== 'swap') return out(st);
            const y = ev.ok ? null : (['diff', 'day'].includes(ev.y) ? ev.y : 'fail');
            return out(over(st, { ok: !!ev.ok, y }, now), [to(st, 'end', { ok: ev.ok ? 1 : 0, ...(y ? { y } : {}) })], ev.ok ? 'done' : y);
        }
        case 'leave':
            if (!live) return out(st);
            // (one asked who says nothing back: the asker hears no, as from a decline)
            return out(over(st, { ok: false, y: 'left' }, now), [st.phase === 'asked' ? to(st, 'no') : to(st, 'off')]);
        case 'gone':
            if (!live) return out(st);
            return out(over(st, { ok: false, y: 'gone' }, now), [], st.phase === 'asked' ? null : 'gone');
        case 'tick': {
            if (!live) return out(st);
            if (st.phase === 'asking' && now - st.at >= L().askMs) return out(over(st, { ok: false, y: 'late' }, now), [to(st, 'off')], 'late');
            // (the prompt goes a little before the asker stops waiting: an answer at the last moment is not lost on the way)
            if (st.phase === 'asked' && now - st.at >= L().askMs - L().askEdgeMs) return out(over(st, { ok: false, y: 'late' }, now), [to(st, 'no', { y: 'late' })]);
            if (st.phase === 'swap' && now - st.at >= L().swapMs) return out(over(st, { ok: false, y: 'timeout' }, now), [to(st, 'off')], 'timeout');
            return out(st);
        }
        default:
            return out(st);
    }
}

/** Both pressed Trade on the same offers: the exchange starts (on both pages: each sees it when the other's press arrives). */
function begin(st, send, now, out) {
    if (pressed(st, 'me') && pressed(st, 'them') && !(sideEmpty(st.mine) && sideEmpty(st.theirs))) return out(at({ ...st, phase: 'swap' }, now), send, 'swap');
    return out(st, send);
}

/** A message from another player. */
function heard(st, { heard: m, from, can = null, me = null, h: mine = null, name = null }, now, out) {
    if (!m || typeof m !== 'object' || typeof m.i !== 'string' || !/^[0-9a-z.-]{4,40}$/i.test(m.i) || typeof m.w !== 'string') return out(st);
    const live = st && PHASES.includes(st.phase);
    const reply = (w, more = {}) => ({ t: from, i: m.i, w, ...more });
    if (m.w === 'ask') {
        const h = handleOf(m.h);
        if (!h) return out(st);
        // both asked each other at once: the ask of the lower key stands, and the other's page takes it as accepted
        if (st?.phase === 'asking' && st.them.key === from && typeof me === 'string') {
            if (me < from) return out(st);
            return out({ ...fresh(m.i, false, from, st.them.name, h, now), phase: 'open' }, [reply('yes', { h: mine })], 'open');
        }
        if (live) return out(st, [reply('no', { y: 'busy' })]);
        if (can) return out(st, [reply('no', { y: can })]);
        return out(fresh(m.i, false, from, name, h, now), [], 'ask');
    }
    // the rest: only of this trade, from its other player
    if (!st || st.id !== m.i || st.them.key !== from) {
        // (a yes to an ask that is over already: told it is off, so that it does not stay open over there)
        return out(st, m.w === 'yes' ? [reply('off')] : []);
    }
    if (!live) return out(st, m.w === 'yes' ? [reply('off')] : []);
    switch (m.w) {
        case 'yes': {
            const h = handleOf(m.h);
            if (st.phase !== 'asking' || !h) return out(st);
            return out(at({ ...st, phase: 'open', them: { ...st.them, to: h } }, now), [], 'open');
        }
        case 'no': {
            if (st.phase !== 'asking') return out(st);
            const y = ['busy', 'level', 'email', 'off', 'late'].includes(m.y) ? m.y : 'no';
            return out(over(st, { ok: false, y }, now), [], y);
        }
        case 'off':
            return out(over(st, { ok: false, y: 'cancelled' }, now), [], st.phase === 'asked' ? null : 'cancelled');
        case 'set': {
            if (st.phase !== 'open') return out(st);
            const v = int(m.v, 1, 1e9);
            const offer = v !== null && v > st.theirs.v ? cleanOffer(m.c, m.s) : null;
            if (!offer) return out(st);
            return out({ ...st, theirs: { v, ...offer }, ready: { me: null, them: null }, go: { me: null, them: null } });
        }
        case 'rdy': {
            if (st.phase !== 'open') return out(st);
            return out({ ...st, ready: { ...st.ready, them: pair(m.r) } });
        }
        case 'go': {
            const g = pair(m.g);
            if (st.phase !== 'open' || !g) return out(st);
            // (Trade is pressed only when ready: it says ready too)
            return begin({ ...st, ready: { ...st.ready, them: g }, go: { ...st.go, them: g } }, [], now, out);
        }
        case 'sent': {
            const o = int(m.o, 1, Number.MAX_SAFE_INTEGER);
            if (st.phase !== 'swap' || senderOf(st) !== 'them' || st.offer || o === null) return out(st);
            return out(at({ ...st, offer: o }, now), [], 'sent');
        }
        case 'end': {
            if (st.phase !== 'swap') return out(st);
            const ok = m.ok === 1;
            const y = ok ? null : (['diff', 'day'].includes(m.y) ? m.y : 'fail');
            return out(over(st, { ok, y }, now), [], ok ? 'done' : y);
        }
        default:
            return out(st);
    }
}

// ---- the exchange: what the sender sends, and the checks on both sides
/** The post box offer the sender makes: to the other, giving its own side, asking for theirs. */
export function offerMove(st) {
    return { type: 'swapOffer', to: st.them.to, give: sideIds(st.mine), ask: sideIds(st.theirs) };
}

/**
 * (The sender, before making the offer) Whether what the other's window showed is what the server says they hold:
 * `shelf`, the other's cards and stacks that could go, as the server has them (server/play.js swapLook `theirs`).
 * @returns null when it is, or 'diff'
 */
export function shelfHas(shelf, side) {
    const cards = new Map((shelf?.cards || []).map((c) => [uidOf(c), c]));
    for (const c of side.cards) {
        const real = cards.get(uidOf(c));
        if (!real || markOf(real) !== markOf(c)) return 'diff';
    }
    for (const [id, n] of Object.entries(side.stacks)) if (!((shelf?.stacks?.[id] || 0) >= n)) return 'diff';
    return null;
}

const sameStacks = (a, b) => {
    const ka = Object.keys(a || {}).filter((k) => a[k] > 0), kb = Object.keys(b || {}).filter((k) => b[k] > 0);
    return ka.length === kb.length && ka.every((k) => a[k] === b[k]);
};
const sameMarks = (a, b) => {
    if ((a || []).length !== (b || []).length) return false;
    const want = (b || []).map(markOf).sort();
    return (a || []).map((c) => (c && CARDS[c.id] ? markOf(c) : '?')).sort().every((m, i) => m === want[i]);
};
const sameUids = (a, b) => {
    if ((a || []).length !== (b || []).length) return false;
    const want = new Set((b || []).map(uidOf));
    return (a || []).every((c) => c && CARDS[c.id] && want.has(uidOf(c)));
};

/**
 * (The taker, before accepting) Whether the offer the server holds (server/play.js swapLook `in`: { id, give, ask }
 * with whole cards) is the one the window showed: it gives exactly what the other laid down, each card as good as
 * shown, and asks exactly what this player laid down.
 */
export function offerIs(offer, st) {
    if (!offer || offer.id !== st.offer) return false;
    return sameMarks(offer.give?.cards, st.theirs.cards) && sameStacks(offer.give?.stacks, st.theirs.stacks)
        && sameUids(offer.ask?.cards, st.mine.cards) && sameStacks(offer.ask?.stacks, st.mine.stacks);
}
