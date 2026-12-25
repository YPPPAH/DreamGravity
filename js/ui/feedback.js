// Messages to the game's owner (js/game/feedback.js): a button under the bell opens a small form (what it is about,
// a box to write in, Send). The owner reads them on the stats page and may answer; the answers lie in the mailbox
// (js/ui/screens/mail.js: a message not answered is not there), and an answer is told under the bell. Only players with an
// email may send. Asked of the server a little after the game opens, every few minutes, and when the mailbox opens.
import { FEEDBACK, FEEDBACK_KINDS } from '../game/feedback.js';
import { VERSION } from '../data/version.js';
import { h, icon } from './dom.js';
import { TEST } from './platform.js';
import { tr, said, LANG } from '../lang/index.js';

const LOOK_MS = 5 * 60000;
const FIRST_MS = TEST ? 700 : 6000;          // (the game's own first requests go before it)
const AGAIN_MS = 60000;                      // the mailbox opened again this soon (or this soon after a vote, a delete) does not ask
                                             // again: the server takes only a few of these a minute (server/play.js mailTooMany)

// the answers this device has told of (a notice under the bell, once) and those seen in the mailbox: '<id>.<replied>'
const KEY = 'dreamgravity.feedback';
const kept = () => { try { const k = JSON.parse(localStorage.getItem(KEY)); return { told: new Set(k?.told), seen: new Set(k?.seen) }; } catch { return { told: new Set(), seen: new Set() }; } };
const keep = ({ told, seen }) => { try { localStorage.setItem(KEY, JSON.stringify({ told: [...told].slice(-50), seen: [...seen].slice(-50) })); } catch { /* private mode */ } };
const answerKey = (m) => `${m.id}.${m.replied}`;

/**
 * @param {{ ui: object, store: object, pic: string, place: () => string, onNote: Function, onGone: Function, onChange: () => void, onRead: () => void, onOpen?: () => void }} o
 *   pic: the mailbox's picture, for the notice; place: where the player is (sent with a message); onNote, onGone: the
 *   notices under the bell (js/ui/inbox.js); onChange: the messages are not as they were; onRead: the answers were seen;
 *   onOpen: the form was opened (the bell's list closes: the two would lie over each other)
 */
export function createFeedback({ ui, store, pic, place, onNote, onGone, onChange, onRead, onOpen = () => {} }) {
    let list = [];
    let was = '[]';
    let at = -Infinity, timer = 0, stopped = false;
    let kind = null, busy = false, open = false;
    const canSend = () => !!ui.cloud.user()?.verified;

    // ---- the button and its form
    const btn = h('button', { type: 'button', class: 'msg-btn', 'aria-label': 'Write to us', title: 'Write to us: a bug, an idea, anything', 'aria-expanded': 'false', onClick: () => show(!open) }, icon('feedback', ''));
    const kinds = h('div', { class: 'msg-kinds', role: 'radiogroup', 'aria-label': 'What it is about' },
        FEEDBACK.kinds.map((k) => h('button', { type: 'button', class: 'msg-kind', role: 'radio', 'aria-checked': 'false', data: { kind: k }, onClick: () => pick(k) }, FEEDBACK_KINDS[k][0])));
    const box = h('textarea', { class: 'msg-text', rows: 5, maxlength: FEEDBACK.text, placeholder: 'First pick what it is about.', 'aria-label': 'Your message', disabled: true,
        onInput: () => count() });
    const counter = h('span', { class: 'msg-count' });
    const send = h('button', { type: 'button', class: 'btn btn--go msg-send', disabled: true, onClick: () => submit() }, 'Send');
    const form = h('div', { class: 'msg-form' }, kinds, box,
        h('div', { class: 'msg-foot' }, counter, send),
        h('p', { class: 'msg-small' }, 'Answers come to your mailbox. Your version, where you are and your screen size go with it, to help find bugs.'));
    const guest = h('div', { class: 'msg-guest' },
        h('p', null, 'Only players with an email can send messages.'),
        h('button', { type: 'button', class: 'btn btn--go', onClick: () => { show(false); ui.go('settings'); } }, 'Add an email in Settings'));
    const panel = h('div', { class: 'msg-panel', hidden: true, role: 'dialog', 'aria-label': 'Write to us' },
        h('div', { class: 'msg-head' }, h('b', null, 'Write to us'), h('button', { type: 'button', class: 'msg-x', 'aria-label': 'Close', onClick: () => show(false) }, '×')),
        form, guest);
    const el = h('div', { class: 'msg' }, btn, panel);
    el.addEventListener('keydown', (e) => { if (e.key === 'Escape' && open) { e.stopPropagation(); show(false); btn.focus(); } });

    function show(on) {
        open = on;
        panel.hidden = !on;
        btn.setAttribute('aria-expanded', String(on));
        if (!on) return;
        onOpen();
        const ok = canSend();
        form.hidden = !ok;
        guest.hidden = ok;
        count();
        (ok ? (kind ? box : kinds.querySelector('.msg-kind')) : guest.querySelector('button'))?.focus();
    }
    function pick(k) {
        kind = k;
        for (const b of kinds.children) b.setAttribute('aria-checked', String(b.dataset.kind === k));
        box.disabled = false;
        box.placeholder = tr(FEEDBACK_KINDS[k][1]);
        count();
        box.focus();
    }
    function count() {
        const n = box.value.trim().length;
        counter.textContent = `${box.value.length} / ${FEEDBACK.text}`;
        send.disabled = busy || !kind || !n;
    }
    async function submit() {
        if (busy || !kind || !box.value.trim()) return;
        busy = true;
        count();
        const info = { v: VERSION, place: place(), screen: `${innerWidth}x${innerHeight}`, ua: navigator.userAgent };
        let why = '';
        try {
            const [r] = await store.request([{ type: 'feedbackSend', kind, text: box.value, info }]);
            why = r?.error || '';
            if (!why) take(r.result);
        } catch (e) { why = e?.updating ? e.message : 'The server could not be reached.'; }
        busy = false;
        if (why) { ui.toast(why); count(); return; }
        box.value = '';
        kind = null;
        for (const b of kinds.children) b.setAttribute('aria-checked', 'false');
        box.disabled = true;
        box.placeholder = tr('First pick what it is about.');
        show(false);
        ui.toast('Sent. Thank you! An answer would come to your mailbox.');
    }

    // ---- the player's messages and the answers
    function take(res) {
        if (!res) return;
        at = performance.now();               // (any answer brings the whole list: no need to ask again just after)
        list = res.messages || [];
        const k = kept();
        const answered = new Set(list.filter((m) => m.reply).map((m) => String(m.id)));
        for (const m of list) if (m.reply && !k.told.has(answerKey(m)) && !k.seen.has(answerKey(m))) {
            k.told.add(answerKey(m));
            onNote({ key: `reply:${m.id}`, pic, frames: 4, title: 'An answer for you', lasting: true, text: 'Your message was answered. Read it in the mailbox, in the Outpost', until: m.replied + 30 * 86400000, go: 'outpost' });
        }
        // (taken back by the owner; an answer changed has a new key, but its message is still answered: its notice stays)
        for (const key of k.told) if (!answered.has(key.split('.')[0])) onGone(`reply:${key.split('.')[0]}`);
        keep(k);
        const is = JSON.stringify(list);
        if (is !== was) { was = is; onChange(); }
    }
    async function look() {
        clearTimeout(timer);
        if (stopped) return;
        if (!document.hidden && canSend()) {
            at = performance.now();
            try { take((await store.look([{ type: 'feedbackLook' }]))[0]?.result); } catch { /* asked again in a while */ }
        }
        if (!stopped) { clearTimeout(timer); timer = setTimeout(look, LOOK_MS); }
    }
    timer = setTimeout(look, FIRST_MS);

    return {
        el,
        get list() { return list; },
        /** How many answers were not seen in the mailbox yet. */
        get fresh() { const { seen } = kept(); return list.filter((m) => m.reply && !seen.has(answerKey(m))).length; },
        /** Whether this answer was not seen in the mailbox yet. */
        isNew(m) { return !!m.reply && !kept().seen.has(answerKey(m)); },
        /** The mailbox was opened with them in it: the answers are seen, and their notices go. */
        read() {
            const k = kept();
            const fresh = list.filter((m) => m.reply && !k.seen.has(answerKey(m)));
            if (!fresh.length) return;
            for (const m of fresh) { k.seen.add(answerKey(m)); onGone(`reply:${m.id}`); }
            keep(k);
            onRead();
        },
        /** The mailbox opened: asks again, unless it just did. */
        opened() { if (performance.now() - at > AGAIN_MS) look(); },
        /** Deletes an answer from the mailbox (on the server: on every device), after asking. */
        async drop(m) {
            if (!await ui.confirm('Delete this answer from your mailbox?', 'Delete', 'Keep it')) return;
            try {
                const [r] = await store.request([{ type: 'feedbackDrop', id: m.id }]);
                if (r?.error) { ui.toast(r.error); return; }
                onGone(`reply:${m.id}`);
                take(r.result);
                ui.toast('Deleted.');
            } catch (e) { ui.toast(e?.updating ? e.message : 'The server could not be reached.'); }
        },
        /** Deletes these answers from the mailbox, without asking (the mailbox's Delete all asked). @returns {Promise<string>} '' or why not */
        async dropAll(ms) {
            if (!ms.length) return '';
            try {
                const rs = await store.request(ms.map((m) => ({ type: 'feedbackDrop', id: m.id })));
                const last = rs.filter((r) => r?.result).at(-1);
                ms.forEach((m, i) => { if (rs[i]?.result) onGone(`reply:${m.id}`); });
                if (last) take(last.result);
                return rs.find((r) => r?.error)?.error || '';
            } catch (e) { return e?.updating ? e.message : 'The server could not be reached.'; }
        },
        look,
        show,
        stop() { stopped = true; clearTimeout(timer); },
    };
}

/** An answered message as a letter of the mailbox: what the player wrote, so they know what it answers, and the answer
 *  (`fresh`: it shows as new; the mailbox keeps those it marked read new while it stays open). */
export function feedbackLetter(ui, m, fresh = ui.feedback.isNew(m)) {
    const day = (ms) => said(new Date(ms).toLocaleDateString(LANG === 'en' ? undefined : LANG, { day: 'numeric', month: 'short' }));      // (in the player's language: '24 dic')
    return h('div', { class: `panel mail-letter msg-letter ${fresh ? 'is-new' : ''}`.trim(), data: { kind: 'feedback', message: m.id } },
        h('div', { class: 'msg-letter-body' },
            h('p', { class: 'msg-letter-head' }, h('b', null, 'An answer to your message'), h('span', { class: 'msg-tag' }, FEEDBACK_KINDS[m.kind]?.[0] || m.kind)),
            // (what the player wrote and what the owner answered: their own words, never translated)
            h('div', { class: 'msg-mine' }, h('small', null, 'You wrote'), h('p', { translate: 'no' }, m.text)),
            h('div', { class: 'msg-reply' }, h('small', null, 'The answer'), h('p', { translate: 'no' }, m.reply))),
        h('div', { class: 'mail-side' },
            h('div', { class: 'mail-top' }, fresh ? h('span', { class: 'mail-new' }, 'New') : null, h('span', { class: 'mail-when' }, day(m.replied || m.at))),
            h('button', { type: 'button', class: 'btn msg-del', 'aria-label': 'Delete this answer', onClick: () => ui.feedback.drop(m) }, 'Delete')));
}
