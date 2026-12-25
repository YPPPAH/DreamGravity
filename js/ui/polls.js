// The owner's polls, as a player has them (js/game/polls.js): asked of the server a little after the game opens, every
// few minutes while it is open, and when the mailbox opens. They are drawn as letters in it (js/ui/screens/mail.js).
import { POLL, pollOpen, pollShares, pollWaits } from '../game/polls.js';
import { h, duration, num } from './dom.js';
import { now, TEST } from './platform.js';
import { tr, said, LANG } from '../lang/index.js';

const LOOK_MS = 5 * 60000;
const FIRST_MS = TEST ? 500 : 5000;          // (the game's own first requests go before it)
const AGAIN_MS = 60000;                      // the mailbox opened again this soon (or this soon after a vote, a delete) does not ask
                                             // again: the server takes only a few of these a minute (server/play.js mailTooMany)

// the polls this device has told of (a notice under the bell, once) and those seen in the mailbox: their ids
const KEY = 'dreamgravity.polls';
const kept = () => { try { const k = JSON.parse(localStorage.getItem(KEY)); return { told: new Set(k?.told), seen: new Set(k?.seen) }; } catch { return { told: new Set(), seen: new Set() }; } };
const keep = ({ told, seen }) => { try { localStorage.setItem(KEY, JSON.stringify({ told: [...told].slice(-50), seen: [...seen].slice(-50) })); } catch { /* private mode */ } };

/**
 * @param {{ store: object, pic: string, onNote: (note: object) => void, onGone: (key: string) => void, onChange: () => void, onRead: () => void }} o
 *   pic: the mailbox's picture, for the notice; onNote, onGone: the notices under the bell (js/ui/inbox.js); onChange: the polls are not as they were; onRead: they were seen in the mailbox
 */
export function createPolls({ store, pic, onNote, onGone, onChange, onRead }) {
    let list = [];
    let was = '[]';
    let at = -Infinity, timer = 0, stopped = false;

    function take(res) {
        if (!res) return;
        at = performance.now();               // (any answer brings the whole list: no need to ask again just after)
        list = res.polls || [];
        const t = now();
        const waits = new Set(list.filter((p) => pollWaits(p, t)).map((p) => p.id));
        const k = kept();
        for (const p of list) if (waits.has(p.id) && !k.told.has(p.id)) {
            k.told.add(p.id);
            onNote({ key: `poll:${p.id}`, pic, frames: 4, title: 'A question for you', lasting: true, text: `${p.q} Vote in the mailbox, in the Outpost`, until: p.ends ?? t + 30 * 86400000, go: 'outpost' });
        }
        for (const id of k.told) if (!waits.has(id)) onGone(`poll:${id}`);          // (voted, closed or taken back)
        keep(k);
        const is = JSON.stringify([list, [...waits]]);
        if (is !== was) { was = is; onChange(); }
    }
    async function look() {
        clearTimeout(timer);
        if (stopped) return;
        if (!document.hidden) {
            at = performance.now();
            try { take((await store.look([{ type: 'pollLook' }]))[0]?.result); } catch { /* asked again in a while */ }
        }
        if (!stopped) { clearTimeout(timer); timer = setTimeout(look, LOOK_MS); }
    }
    timer = setTimeout(look, FIRST_MS);
    return {
        get list() { return list; },
        /** How many wait for this player's vote and were not seen in the mailbox yet. */
        get fresh() { const { seen } = kept(); return list.filter((p) => pollWaits(p, now()) && !seen.has(p.id)).length; },
        /** The mailbox was opened with them in it. */
        read() {
            const k = kept();
            if (list.every((p) => k.seen.has(p.id))) return;
            for (const p of list) k.seen.add(p.id);
            keep(k);
            onRead();
        },
        /** The mailbox opened: asks again, unless it just did. */
        opened() { if (performance.now() - at > AGAIN_MS) look(); },
        look,
        /** @returns {Promise<string>} '' when the vote was taken, or why it was not */
        async vote(id, pick, note = null) {
            try {
                const [r] = await store.request([{ type: 'pollVote', poll: id, pick, ...(note != null ? { note } : {}) }]);
                take(r?.result);
                return r?.error || '';
            } catch (e) { return e?.updating ? e.message : 'The server could not be reached.'; }
        },
        /** Deletes a poll from the mailbox (on the server: on every device; a vote given still counts), after asking. */
        async drop(ui, p) {
            if (!await ui.confirm('Delete this poll from your mailbox?', 'Delete', 'Keep it')) return;
            try {
                const [r] = await store.request([{ type: 'pollDrop', poll: p.id }]);
                if (r?.error) { ui.toast(r.error); return; }
                onGone(`poll:${p.id}`);
                take(r.result);
                ui.toast('Deleted.');
                if (ui.route[0] === 'mail') ui.refresh();
            } catch (e) { ui.toast(e?.updating ? e.message : 'The server could not be reached.'); }
        },
        stop() { stopped = true; clearTimeout(timer); },
    };
}

const left = (ms) => (ms >= 48 * 3600000 ? `${Math.floor(ms / 86400000)} days` : duration(ms));
const changing = new Set();                  // the polls whose answers are shown again, to vote anew (while the page is open)
const typed = new Map();                     // the words written in a poll's box and not sent yet, by its id (the mailbox drawn anew keeps them)

/** A poll as a letter of the mailbox: its answers to press, or, once voted or closed, how the votes stand. */
export function pollLetter(ui, p) {
    const t = now();
    const open = pollOpen(p, t);
    const ask = open && (p.pick == null || changing.has(p.id));
    const all = (p.counts || []).reduce((a, b) => a + b, 0);
    const share = pollShares(p.counts || []);
    // (a poll that lets players write: a few words of their own go with the vote)
    const box = p.write && ask ? h('textarea', { class: 'poll-note', rows: 2, maxlength: POLL.note, placeholder: 'Write something too (if you like)', 'aria-label': 'Your own words' }) : null;
    if (box) {
        box.value = typed.has(p.id) ? typed.get(p.id) : p.note || '';
        box.addEventListener('input', () => typed.set(p.id, box.value));
    }
    const vote = async (i, e) => {
        for (const b of e.currentTarget.closest('.poll-answers').querySelectorAll('button')) b.disabled = true;
        const note = box ? box.value.trim() : null;
        const why = i === p.pick && (!box || note === (p.note || '')) ? '' : await ui.polls.vote(p.id, i, note);
        if (!why) { changing.delete(p.id); typed.delete(p.id); }      // (not taken: what was written stays in the box)
        if (why) ui.toast(why);
        if (ui.route[0] === 'mail') ui.refresh();
    };
    return h('div', { class: `panel mail-letter poll ${pollWaits(p, t) ? 'is-new' : ''}`.trim(), data: { kind: 'poll', poll: p.id } },
        h('div', { class: 'poll-body' },
            // (the owner's question and answers, and what the player wrote: their own words, never translated)
            h('p', { class: 'poll-q', translate: 'no' }, p.q),
            box,
            !ask && p.note ? h('p', { class: 'poll-mine' }, 'You wrote: ', h('q', { translate: 'no' }, p.note)) : null,
            ask ? h('div', { class: `poll-answers ${p.options.length > 6 ? 'is-many' : ''}`.trim(), role: 'group', 'aria-label': 'Your answer' }, p.options.map((o, i) => h('button', { type: 'button', class: `btn poll-answer ${i === p.pick ? 'is-mine' : ''}`.trim(), translate: 'no', onClick: (e) => vote(i, e) }, o)))
                : h('ul', { class: 'poll-result' }, p.options.map((o, i) => h('li', { class: i === p.pick ? 'is-mine' : '' },
                    h('i', { class: 'poll-bar', style: { width: `${share[i]}%` } }), h('span', { translate: 'no' }, o, i === p.pick ? h('small', null, ' Your vote') : null), h('b', null, `${share[i]}%`)))),
            // (each part in the player's language, then put together)
            h('p', { class: 'poll-foot' }, said([ask && p.pick == null ? 'Nobody sees who picked what' : `${num(all)} ${all === 1 ? 'vote' : 'votes'}`, open ? (p.ends ? `closes in ${left(p.ends - t)}` : null) : 'closed'].filter(Boolean).map((x) => tr(x)).join(' · ')))),
        h('div', { class: 'mail-side' },
            h('div', { class: 'mail-top' }, pollWaits(p, t) ? h('span', { class: 'mail-new' }, 'Vote') : null, h('span', { class: 'mail-when' }, said(new Date(p.at).toLocaleDateString(LANG === 'en' ? undefined : LANG, { day: 'numeric', month: 'short' })))),      // (in the player's language: '24 dic')
            open && !ask ? h('button', { type: 'button', class: 'poll-again', onClick: () => { changing.add(p.id); ui.refresh(); } }, 'Change') : null,
            h('button', { type: 'button', class: 'btn msg-del', 'aria-label': 'Delete this poll', onClick: () => ui.polls.drop(ui, p) }, 'Delete')));
}
