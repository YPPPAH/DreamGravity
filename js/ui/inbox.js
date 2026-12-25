// The notices still running, in one place: a bell at the top right of the world, with how many there are,
// that opens their list. A notice is kept for as long as what it tells of lasts (a Forest boss: until it
// leaves; a treasure found: ten minutes; a travelling merchant: until it moves on), each with the time it
// has left and, when there is somewhere to go for it, a Go button. The banner at the top of the screen
// still comes and goes as before; this is where it can be found again. Kept on this device, so a reload
// keeps them; a notice can be put away with its ×.
import { h, pix, icon, setText } from './dom.js';
import { now } from './platform.js';

const KEY = 'dreamgravity.inbox';
const KEEP = 20;

const load = () => { try { const a = JSON.parse(localStorage.getItem(KEY) || '[]'); return Array.isArray(a) ? a : []; } catch { return []; } };
const keep = (list) => { try { localStorage.setItem(KEY, JSON.stringify(list)); } catch { /* (private mode: not kept over a reload) */ } };
const left = (ms) => { const m = Math.max(1, Math.ceil(ms / 60000)); return m >= 60 ? `${Math.floor(m / 60)} h ${m % 60} min left` : `${m} min left`; };

/**
 * @param {{ go: (scene: string) => void, onOpen?: () => void }} o   go: travel to a map (a notice's Go); onOpen: the list
 *   was opened (the panel of the button under it closes: the two would lie over each other)
 * @returns {{ el: HTMLElement, add(note: { key: string, pic?: string, frames?: number, icon?: string, title: string, text: string, until: number, lasting?: boolean, go?: string }): void, readonly notes: object[] }}
 *   (frames: the picture is a strip of so many frames, the first shown; lasting: no time left shown, it lasts until put away)
 */
export function createInbox({ go, onOpen = () => {} }) {
    // each: { key, pic (a picture's path) or icon (an icon's name), title, text, until (ms), go (a map's id), seen }
    let notes = load().filter((n) => n && typeof n.key === 'string' && Number.isFinite(n.until) && n.until > now());
    let open = false;
    let shownAs = null;                       // what the open list shows (its notices, as text)
    const badge = h('span', { class: 'inbox-n', hidden: true });
    const btn = h('button', { type: 'button', class: 'inbox-btn', 'aria-label': 'Notices', title: 'Notices', 'aria-expanded': 'false', onClick: () => show(!open) }, icon('bell', ''), badge);
    const list = h('div', { class: 'inbox-list' });
    const panel = h('div', { class: 'inbox-panel', hidden: true, role: 'dialog', 'aria-label': 'Notices' },
        h('div', { class: 'inbox-head' }, h('b', null, 'Notices'), h('button', { type: 'button', class: 'inbox-x', 'aria-label': 'Close', onClick: () => show(false) }, '×')),
        list);
    const el = h('div', { class: 'inbox' }, btn, panel);

    function show(on) {
        open = on;
        panel.hidden = !on;
        btn.setAttribute('aria-expanded', String(on));
        if (on) { for (const n of notes) n.seen = true; onOpen(); }
        draw();
    }
    function drop(key) {
        notes = notes.filter((n) => n.key !== key);
        draw();
    }
    function draw() {
        const t = now();
        const before = notes.length;
        notes = notes.filter((n) => n.until > t);
        keep(notes);
        const fresh = notes.filter((n) => !n.seen).length;
        badge.hidden = !notes.length;
        badge.textContent = String(notes.length);
        badge.classList.toggle('is-new', fresh > 0);
        el.classList.toggle('is-empty', !notes.length);
        if (!notes.length && open && before) show(false);
        if (!open) return;
        // (drawn anew only when what it shows changed: a list swapped every 15 s took a press on Go or × with it;
        // otherwise only the times left are brought up to date, where they are)
        const sorted = notes.slice().sort((a, b) => b.at - a.at);
        const is = JSON.stringify(sorted.map((n) => [n.key, n.pic, n.frames, n.icon, n.title, n.text, !!n.lasting, n.go]));
        if (is === shownAs) {
            for (const row of list.children) {
                const n = sorted.find((x) => x.key === row.dataset.note);
                const time = row.querySelector('.inbox-time');
                if (n && time) setText(time, left(n.until - t));
            }
            return;
        }
        shownAs = is;
        list.replaceChildren(...(sorted.length ? sorted.map((n) => h('div', { class: 'inbox-note', data: { note: n.key } },
            h('span', { class: 'inbox-pic' }, n.pic ? pix(n.pic, '', n.frames ? 'is-strip' : '') : icon(n.icon || 'bell', '')),
            h('span', { class: 'inbox-text' }, h('b', null, n.title), h('span', null, n.text), n.lasting ? null : h('span', { class: 'inbox-time' }, left(n.until - t))),
            n.go ? h('button', { type: 'button', class: 'btn btn--go inbox-go', onClick: () => { show(false); go(n.go); } }, 'Go') : null,
            h('button', { type: 'button', class: 'inbox-drop', 'aria-label': 'Put this notice away', onClick: () => drop(n.key) }, '×')))
            : [h('p', { class: 'inbox-empty' }, 'Nothing going on right now.')]));
    }
    setInterval(draw, 15000);
    draw();

    return {
        el,
        /** A notice, kept until `until` (the same key again: brought up to date, as new). */
        add(note) {
            if (!note?.key || !(note.until > now())) return;
            const was = notes.find((n) => n.key === note.key);
            notes = notes.filter((n) => n.key !== note.key);
            notes.push({ ...note, at: was?.at ?? now(), seen: open || !!was?.seen });
            while (notes.length > KEEP) notes.shift();
            draw();
        },
        /** Closes the list, if open. */
        close() { if (open) show(false); },
        /** Puts a notice away (what it told of is over before its time). */
        drop(key) { if (notes.some((n) => n.key === key)) drop(key); },
        /** The notices still running. */
        get notes() { return notes.filter((n) => n.until > now()).map((n) => ({ ...n })); },
    };
}
