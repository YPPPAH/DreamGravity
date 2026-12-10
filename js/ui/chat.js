// The chat: a small panel at the bottom left of the game, over the world. A line said goes to everybody
// online (the lobby's live channel, js/ui/lobby.js 'chat'), wherever they are, and shows for a few seconds
// in a speech bubble over the speaker's head when they are in the same place. Nothing is kept: who comes
// online later does not see what was said before. Every line is shown as text, never as markup.
import { h, button, icon, pix } from './dom.js';
import { CARDS } from '../data/cards.js';
import { CHAT_MAX } from './lobby.js';
import { is as keyIs } from './keys.js';

const KEEP = 50;                 // lines kept in the panel

/**
 * @param {{ lobby, world: () => object, me: () => { name: string } }} o
 * @returns {{ el: HTMLElement, heard(from: { key, name, here }, text: string): void, refresh(): void }}
 */
export function createChat({ lobby, world, me }) {
    let open = false;
    let unread = 0;
    const list = h('div', { class: 'chat-list', role: 'log', 'aria-live': 'polite' },
        h('p', { class: 'chat-empty' }, 'Say hi!'));
    const input = h('input', {
        class: 'chat-input', type: 'text', maxlength: CHAT_MAX, placeholder: 'Say something', autocomplete: 'off',
        'aria-label': 'A line for the chat', enterkeyhint: 'send',
        onKeydown: (e) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); show(false); } },
    });
    const note = h('p', { class: 'chat-note' });
    const form = h('form', { class: 'chat-form', onSubmit: (e) => { e.preventDefault(); say(); } },
        input, button('Send', () => say(), { cls: 'btn--go chat-send' }));
    const panel = h('div', { class: 'chat-panel', hidden: true, role: 'dialog', 'aria-label': 'Chat' },
        h('div', { class: 'chat-head' }, h('b', null, 'Chat'),
            h('button', { type: 'button', class: 'chat-x', 'aria-label': 'Close the chat', onClick: () => show(false) }, '×')),
        list, note, form);
    const badge = h('span', { class: 'chat-n', hidden: true });
    const toggle = h('button', { type: 'button', class: 'chat-btn', 'aria-label': 'Chat', 'aria-expanded': 'false', title: 'Chat (T)', onClick: () => show(!open) },
        h('span', { class: 'chat-ico', 'aria-hidden': 'true' }), badge);
    const el = h('div', { class: 'chat' }, panel, toggle);

    function show(on) {
        open = on;
        panel.hidden = !on;
        toggle.setAttribute('aria-expanded', String(on));
        el.classList.toggle('is-open', on);
        if (on) { unread = 0; refresh(); list.scrollTop = list.scrollHeight; input.focus(); }
        badgeShow();
    }
    function badgeShow() {
        badge.hidden = !unread;
        badge.textContent = unread > 9 ? '9+' : String(unread);
    }
    /** Whether the chat can be used now: what it says under the lines. */
    function refresh() {
        const on = lobby.status.state === 'on';
        note.textContent = on ? '' : 'Offline: the chat comes back with the connection.';
        note.hidden = on;
        el.classList.toggle('is-off', !on);
    }
    function add(name, text, mine = false) {
        list.querySelector('.chat-empty')?.remove();
        list.append(h('p', { class: `chat-line ${mine ? 'is-mine' : ''}`.trim() }, h('b', null, name), ' ', text));
        while (list.children.length > KEEP) list.firstChild.remove();
        list.scrollTop = list.scrollHeight;
        if (!open && !mine) { unread++; badgeShow(); }
    }
    function say() {
        const line = lobby.chat(input.value);
        if (!line) {
            if (lobby.status.state !== 'on') refresh();
            else if (input.value.trim()) { input.classList.remove('is-wait'); void input.offsetWidth; input.classList.add('is-wait'); }      // (too soon after the last)
            return;
        }
        add(me().name, line, true);
        world().say('me', line);
        input.value = '';
    }

    // T (or the player's key for it: js/ui/keys.js) opens the chat (or goes back to its line), from the world: not while typing elsewhere, nor over a menu,
    // a window or a battle. Fishing goes on meanwhile: while the line is empty, Space casts and taps the needle (js/ui/lakefish.js).
    document.addEventListener('keydown', (e) => {
        if (!keyIs(e, 'chat') || e.repeat) return;
        if (e.target?.closest?.('input, textarea, select, [contenteditable="true"]')) return;
        if (document.querySelector('.overlay, .battle-panel') || [...document.querySelectorAll('.placewrap')].some((w) => w.getClientRects().length)) return;      // (a menu open: its own)
        e.preventDefault();
        if (!open) show(true);
        else input.focus();
    });

    refresh();
    return {
        el,
        heard(from, text) {
            add(from.name, text);
            if (from.here) world().say(from.key, text);
        },
        /** A treasure found, by this player (`mine`) or another: a gold line, its picture, who and which. */
        news({ name, id, n, water, mine = false }) {
            const card = CARDS[id];
            if (!card) return;
            list.querySelector('.chat-empty')?.remove();
            list.append(h('p', { class: 'chat-line is-news' }, icon('crown', 'Treasure'), ' ', h('b', null, name), water ? ' fished up ' : ' found ',
                pix(`assets/art/${id}.png`, '', 'chat-pic'), h('b', { class: 'chat-find' }, `${card.name} #${n}`)));
            while (list.children.length > KEEP) list.firstChild.remove();
            list.scrollTop = list.scrollHeight;
            if (!open && !mine) { unread++; badgeShow(); }
        },
        refresh,
    };
}
