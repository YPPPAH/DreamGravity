// The stats page's messages: what the players wrote with the button under the bell (js/ui/feedback.js), newest first,
// each with who sent it and from where, and a box to answer. An answer waits in that player's mailbox; changing it sends
// it anew, and an empty one takes it back. (js/game/feedback.js, server/admin.js adminFeedback)
import { FEEDBACK, FEEDBACK_KINDS, cleanReply } from '../js/game/feedback.js';
import { ago, empty, esc, num, pressed } from './view.js';

// (completed: what it asked for was done, a bug fixed or an idea in the game. It is under Completed whether or not it was put away)
const SHOWS = [['open', 'To answer'], ['answered', 'Answered'], ['completed', 'Completed'], ['away', 'Put away'], ['all', 'All']];
const shows = (f, m) => (f === 'all' ? true : f === 'completed' ? !!m.completed : m.completed ? false
    : f === 'away' ? m.done : f === 'answered' ? !m.done && !!m.reply : !m.done && !m.reply);
/** What the part draws from: the messages ({ now, messages }, null: not here yet), the filters, the answers being written. */
export const msgState = { got: null, show: 'open', kind: 'all', drafts: {}, said: '', bad: false, busy: false };

/** A browser's long name made short: "Chrome on Android". */
export function shortUa(ua = '') {
    const os = /Android/.test(ua) ? 'Android' : /iPhone|iPad|iPod/.test(ua) ? 'iOS' : /Windows/.test(ua) ? 'Windows' : /Mac OS X|Macintosh/.test(ua) ? 'Mac' : /Linux/.test(ua) ? 'Linux' : '';
    const br = /Edg\//.test(ua) ? 'Edge' : /OPR\/|Opera/.test(ua) ? 'Opera' : /Firefox\//.test(ua) ? 'Firefox' : /Chrome\//.test(ua) ? 'Chrome' : /Safari\//.test(ua) ? 'Safari' : '';
    return [br, os].filter(Boolean).join(' on ') || ua.slice(0, 40);
}

/** How many wait for an answer (for the heading's count). */
export const msgWaiting = () => (msgState.got?.messages || []).filter((m) => shows('open', m)).length;

/** The messages. */
export function msgList() {
    const s = msgState, got = s.got;
    if (!got) return empty(s.bad ? esc(s.said) : 'Loading the messages.');
    const all = got.messages;
    if (!all.length) return empty('No player wrote yet. The button under the bell, in the game, is where they do.');
    const count = (f) => all.filter((m) => shows(f, m) && (s.kind === 'all' || m.kind === s.kind)).length;
    const list = all.filter((m) => shows(s.show, m) && (s.kind === 'all' || m.kind === s.kind));
    const seg = (key, items) => `<div class="seg" role="group">${items.map(([v, n]) => `<button type="button" class="btn" data-msg="${key}" data-to="${v}" ${pressed(s[key] === v)}>${n}</button>`).join('')}</div>`;
    return `<div class="bar">${seg('show', SHOWS.map(([v, n]) => [v, `${n} (${num(count(v))})`]))}${seg('kind', [['all', 'Any kind'], ...FEEDBACK.kinds.map((k) => [k, FEEDBACK_KINDS[k][0]])])}</div>
    ${s.said ? `<p class="${s.bad ? 'bad' : 'quiet'}" role="status">${esc(s.said)}</p>` : ''}
    ${list.length ? `<div class="msgs">${list.map((m) => {
        const draft = s.drafts[m.id] ?? m.reply ?? '';
        const info = m.info || {};
        const from = [info.v && `v${info.v}`, info.place, info.screen, info.ua && shortUa(info.ua)].filter(Boolean).map(esc).join(' · ');
        return `<article class="amsg${m.done ? ' is-away' : ''}${m.completed ? ' is-completed' : ''}" data-id="${m.id}">
        <p class="meta"><span class="tag k-${esc(m.kind)}">${esc(FEEDBACK_KINDS[m.kind]?.[0] || m.kind)}</span>${m.completed ? ' <span class="tag k-completed">Completed</span>' : ''} <b>${esc(m.name)}</b>${m.level ? ` · level ${num(m.level)}` : ''} · ${esc(ago(m.at, got.now).toLowerCase())}</p>
        <p class="text">${esc(m.text)}</p>
        ${from ? `<p class="from" title="${esc(info.ua || '')}">Sent from ${from}</p>` : ''}
        ${m.reply ? `<p class="answered">Answered ${esc(ago(m.replied, got.now).toLowerCase())}: ${m.hidden ? 'they read it and deleted it from their mailbox.' : 'it is in their mailbox.'}</p>` : ''}
        <label class="reply">Your answer<textarea rows="3" maxlength="${FEEDBACK.reply}" data-reply="${m.id}" placeholder="It goes to their mailbox.">${esc(draft)}</textarea></label>
        <div class="acts"><button type="button" class="btn go" data-msg="reply" data-n="${m.id}" ${s.busy ? 'disabled' : ''}>${m.reply ? 'Change the answer' : 'Send the answer'}</button>
        ${m.reply ? `<button type="button" class="btn" data-msg="unreply" data-n="${m.id}">Take the answer back</button>` : ''}
        <button type="button" class="btn" data-msg="completed" data-n="${m.id}" data-to="${m.completed ? 'false' : 'true'}">${m.completed ? 'Not completed' : 'Completed'}</button>
        <button type="button" class="btn" data-msg="done" data-n="${m.id}" data-to="${m.done ? 'false' : 'true'}">${m.done ? 'Bring back' : 'Put away'}</button>
        <button type="button" class="btn" data-msg="ask-delete" data-n="${m.id}">Delete</button></div></article>`;
    }).join('')}</div>` : empty('None here.')}`;
}

/**
 * Listens to the part above. `ask`: the server, with { feedback }; `draw`: draws it again; `show`, `shut`: the page's box.
 * @returns {{ load(): Promise<void> }}
 */
export function msgButtons({ ask, draw, show, shut }) {
    const s = msgState;
    async function send(feedback, done) {
        if (s.busy) return false;
        s.busy = true;
        draw();
        try {
            s.got = await ask({ feedback });
            Object.assign(s, { said: done, bad: false });
            return true;
        } catch (e) {
            Object.assign(s, { said: e.message, bad: true });
            return false;
        } finally { s.busy = false; draw(); }
    }
    document.addEventListener('input', (e) => {
        const id = e.target.dataset?.reply;
        if (id) s.drafts[id] = e.target.value;
    });
    document.addEventListener('click', async (e) => {
        const b = e.target.closest('button[data-msg]');
        if (!b) return;
        const n = Number(b.dataset.n), what = b.dataset.msg;
        if (what === 'show' || what === 'kind') { s[what] = b.dataset.to; s.said = ''; draw(); return; }
        if (what === 'reply') {
            let reply;
            try { reply = cleanReply(s.drafts[n] ?? s.got.messages.find((m) => m.id === n)?.reply ?? ''); } catch (x) { Object.assign(s, { said: x.message, bad: true }); draw(); return; }
            if (!reply) { Object.assign(s, { said: 'Write the answer first.', bad: true }); draw(); return; }
            if (await send({ do: 'reply', id: n, reply }, 'Sent. It is in their mailbox, and they get a notice.')) delete s.drafts[n];
        } else if (what === 'unreply') { if (await send({ do: 'reply', id: n, reply: '' }, 'Taken back from their mailbox.')) delete s.drafts[n]; }
        else if (what === 'done') send({ do: 'done', id: n, done: b.dataset.to === 'true' }, b.dataset.to === 'true' ? 'Put away.' : 'Brought back.');
        else if (what === 'completed') send({ do: 'completed', id: n, completed: b.dataset.to === 'true' }, b.dataset.to === 'true' ? 'Marked completed.' : 'No longer completed.');
        else if (what === 'ask-delete') show(`<h3>Delete this message?</h3><p>${esc(s.got.messages.find((m) => m.id === n)?.text.slice(0, 200))}</p><p class="quiet">It goes for good, with your answer, from their mailbox too. This cannot be undone.</p><div class="acts"><button type="button" class="btn danger" data-msg="delete" data-n="${n}">Delete</button><button type="button" class="btn" data-shut>Keep it</button></div>`);
        else if (what === 'delete') { shut(); send({ do: 'delete', id: n }, 'Deleted.'); }
    });
    return { async load() {
        try { s.got = await ask({ feedback: { do: 'list' } }); if (s.bad) Object.assign(s, { said: '', bad: false }); } catch (e) { Object.assign(s, { said: e.message, bad: true }); }
        draw();
    } };
}
