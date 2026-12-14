// The stats page's polls: the owner writes a question with its answers, it goes to every player's mailbox, and here is
// how the votes stand. The only thing this page can change in the game. (js/game/polls.js, server/admin.js adminPolls)
import { POLL, cleanPoll, pollOpen, pollShares } from '../js/game/polls.js';
import { ago, empty, esc, longDay, many, num, pressed, until } from './view.js';
import { dayOf } from './numbers.js';

const DAYS = { 1: '1 day', 3: '3 days', 7: '7 days', 14: '14 days', 0: 'Until I close it' };
const blank = () => ({ q: '', options: ['', ''], days: 7, write: false });
/** What the part draws from: the polls ({ now, polls }, null: not here yet), what is being written, and what went wrong. */
export const pollState = { got: null, draft: blank(), said: '', bad: false, busy: false };

/** Writing a new one. */
export function pollForm() {
    const { draft: d, said, bad, busy } = pollState;
    return `<form id="pollform" class="pollform" autocomplete="off">
    <label>Question<textarea rows="2" maxlength="${POLL.q}" data-draft="q" placeholder="What should come next?">${esc(d.q)}</textarea></label>
    <fieldset><legend>Answers</legend>${d.options.map((o, i) => `<div class="answer"><input type="text" maxlength="${POLL.answer}" data-draft="${i}" aria-label="Answer ${i + 1}" placeholder="Answer ${i + 1}" value="${esc(o)}">${d.options.length > POLL.min ? `<button type="button" class="btn" data-poll="less" data-n="${i}" aria-label="Remove answer ${i + 1}">×</button>` : ''}</div>`).join('')}
    ${d.options.length < POLL.max ? '<button type="button" class="btn" data-poll="more">Add an answer</button>' : ''}</fieldset>
    <label class="check"><input type="checkbox" data-draft="write" ${d.write ? 'checked' : ''}> Players may also write a few words (up to ${POLL.note} letters), which you read here</label>
    <fieldset><legend>Open for</legend><div class="seg" role="group">${POLL.days.map((n) => `<button type="button" class="btn" data-poll="days" data-n="${n}" ${pressed(d.days === n)}>${DAYS[n]}</button>`).join('')}</div></fieldset>
    <div class="sendrow"><button type="submit" class="btn go" ${busy ? 'disabled' : ''}>Send to everybody</button>${said ? `<p class="${bad ? 'bad' : ''}" role="status">${esc(said)}</p>` : ''}</div></form>
    <p class="quiet">It waits in every player’s mailbox, and they get a notice. Only players with an email can vote, once each, and can change it while the poll is open. A poll cannot be edited after it is sent.</p>`;
}

/** What the players wrote on a poll that let them, newest first, each with the answer they picked (never who). */
function notesOf(p) {
    const l = p.notes || [];
    if (!l.length) return '<p class="quiet">Nobody wrote anything yet.</p>';
    return `<details class="notes" open><summary>Written (${num(l.length)})</summary><ul>${l.map(([pick, note]) => `<li><q>${esc(note)}</q> <small>${esc(p.options[pick] ?? '')}</small></li>`).join('')}</ul></details>`;
}

/** The polls so far. c.b: the page's numbers (for how many players there are). */
export function pollList() {
    const { got } = pollState;
    if (!got) return empty(pollState.bad ? esc(pollState.said) : 'Loading the polls.');
    if (!got.polls.length) return empty('No poll was sent yet.');
    return `<div class="polls">${got.polls.map((p) => {
        const all = p.counts.reduce((a, b) => a + b, 0), share = pollShares(p.counts), top = Math.max(...p.counts), open = pollOpen(p, got.now);
        return `<article class="apoll"><h3>${esc(p.q)}</h3><p class="meta">${open ? '<b>Open</b>' : 'Closed'} · ${many(all, 'vote')} · sent ${ago(p.at, got.now).toLowerCase()}${open && p.ends ? ` · closes in ${until(p.ends, got.now)}` : !open ? ` · closed ${longDay(dayOf(p.ends))}` : ''}</p>
        <div class="rows" style="--l:min(230px, 40vw)">${p.options.map((o, i) => `<div class="row${all && p.counts[i] === top ? ' top1' : ''}"><span class="lab">${esc(o)}</span><div class="track">${p.counts[i] ? `<i style="width:${share[i]}%"></i>` : ''}</div><b>${num(p.counts[i])} <small>${share[i]}%</small></b></div>`).join('')}</div>
        ${p.write ? notesOf(p) : ''}
        <div class="acts">${open ? `<button type="button" class="btn" data-poll="end" data-n="${p.id}">Close now</button>` : ''}<button type="button" class="btn" data-poll="ask-delete" data-n="${p.id}">Delete</button></div></article>`;
    }).join('')}</div>`;
}

/**
 * Listens to the parts above. `ask`: the server, with { poll }; `draw`: draws them again; `show`, `shut`: the page's box.
 * @returns {{ load(): Promise<void> }}
 */
export function pollButtons({ ask, draw, show, shut }) {
    const s = pollState;
    async function send(poll, done) {
        if (s.busy) return false;
        s.busy = true;
        draw();
        try {
            s.got = await ask({ poll });
            Object.assign(s, { said: done, bad: false });
            return true;
        } catch (e) {
            Object.assign(s, { said: e.message, bad: true });
            return false;
        } finally { s.busy = false; draw(); }
    }
    document.addEventListener('input', (e) => {
        const k = e.target.dataset?.draft;
        if (k === 'q') s.draft.q = e.target.value; else if (k === 'write') s.draft.write = e.target.checked; else if (k) s.draft.options[Number(k)] = e.target.value;
    });
    document.addEventListener('submit', async (e) => {
        if (e.target.id !== 'pollform') return;
        e.preventDefault();
        let poll;
        try { poll = cleanPoll(s.draft); } catch (x) { Object.assign(s, { said: x.message, bad: true }); draw(); return; }
        if (await send({ do: 'new', ...poll }, 'Sent. It is in every mailbox now.')) { s.draft = blank(); draw(); }
    });
    document.addEventListener('click', (e) => {
        const b = e.target.closest('button[data-poll]');
        if (!b) return;
        const n = Number(b.dataset.n), what = b.dataset.poll;
        if (what === 'more') { s.draft.options.push(''); draw(); document.querySelector(`[data-draft="${s.draft.options.length - 1}"]`)?.focus(); }
        else if (what === 'less') { s.draft.options.splice(n, 1); draw(); }
        else if (what === 'days') { s.draft.days = n; draw(); document.querySelector(`[data-poll="days"][data-n="${n}"]`)?.focus(); }
        else if (what === 'end') send({ do: 'end', id: n }, 'Closed. Its result stays in the mailboxes for a week.');
        else if (what === 'ask-delete') show(`<h3>Delete this poll?</h3><p>${esc(s.got.polls.find((p) => p.id === n)?.q)}</p><p class="quiet">It goes from every mailbox, with its votes. This cannot be undone.</p><div class="acts"><button type="button" class="btn danger" data-poll="delete" data-n="${n}">Delete</button><button type="button" class="btn" data-shut>Keep it</button></div>`);
        else if (what === 'delete') { shut(); send({ do: 'delete', id: n }, 'Deleted.'); }
    });
    return { async load() {
        try { s.got = await ask({ poll: { do: 'list' } }); if (s.bad) Object.assign(s, { said: '', bad: false }); } catch (e) { Object.assign(s, { said: e.message, bad: true }); }
        draw();
    } };
}
