// The chat: a small panel at the bottom left of the game, over the world. A line said goes to everybody
// online (the lobby's live channel, js/ui/lobby.js 'chat'), wherever they are, and shows for a few seconds
// in a speech bubble over the speaker's head when they are in the same place. Nothing is kept: who comes
// online later does not see what was said before. Every line is shown as text, never as markup.
// Drops (treasures found by anyone; this player's shake finds, when the settings send them here) are lines
// too: with the talk in one list, or (settings: two tabs) apart, under People and Drops (a treasure under both).
// Each line starts with the time it came.
import { h, button, icon, pix, setText } from './dom.js';
import { CARDS } from '../data/cards.js';
import { isRelic } from '../game/cards.js';
import { RARITY } from '../data/tuning.js';
import { CHAT_MAX } from './lobby.js';
import { is as keyIs } from './keys.js';
import { plateEl } from './badges.js';
import { t, said, LANG } from '../lang/index.js';

const KEEP = 50;                 // lines kept in the panel
/** When a line came, on the player's own clock: '21:04'. */
// (the time in the player's language: '02:05 PM' for some, '14:05' in Spanish)
const stamp = () => h('time', { class: 'chat-time', datetime: new Date().toISOString() }, said(new Date().toLocaleTimeString(LANG === 'en' ? [] : LANG, { hour: '2-digit', minute: '2-digit' })));

/**
 * @param {{ lobby, world: () => object, me: () => { name: string, badge?: string }, twoTabs?: () => boolean }} o
 *   twoTabs: whether talk and drops go under two tabs (People, Drops) or together in one list
 * @returns {{ el: HTMLElement, heard(from: { key, name, here, badge? }, text: string): void, news(o: object): void, found(cards: object[]): void, refresh(): void }}
 *   (badge: the badge the speaker wears by their name, its plate before it: js/ui/badges.js)
 */
export function createChat({ lobby, world, me, twoTabs = () => false }) {
    let open = false;
    const unread = { people: 0, drops: 0 };                  // lines not seen yet: talk, and finds (each its own number, in its own colour)
    let tab = 'people';                                      // (two tabs: the one shown)
    const lines = [];                                        // { drop: true (a find), false (talk) or 'all' (a treasure: under both tabs), el, unseen }, oldest first
    const list = h('div', { class: 'chat-list', role: 'log', 'aria-live': 'polite' });
    const tabN = { people: h('i', { class: 'chat-tab-n', hidden: true }), drops: h('i', { class: 'chat-tab-n is-drops', hidden: true }) };
    const tabBtn = (id, label) => h('button', { type: 'button', class: 'chat-tab', data: { tab: id }, onClick: () => { tab = id; draw(); } }, label, tabN[id]);
    // (the lines not seen yet, counted: talk under People, finds and treasures under Drops; a treasure seen under either tab is seen)
    const count = () => { unread.people = lines.filter((l) => l.unseen && !l.drop).length; unread.drops = lines.filter((l) => l.unseen && l.drop).length; };
    const tabs = h('div', { class: 'chat-tabs', role: 'tablist' }, tabBtn('people', 'People'), tabBtn('drops', 'Drops'));
    const input = h('input', {
        class: 'chat-input', type: 'text', maxlength: CHAT_MAX, placeholder: 'Say something', autocomplete: 'off',
        'aria-label': 'A line for the chat', enterkeyhint: 'send',
        onKeydown: (e) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); show(false); } },
    });
    const note = h('p', { class: 'chat-note' });
    const form = h('form', { class: 'chat-form', onSubmit: (e) => { e.preventDefault(); say(); } },
        input, button('Send', () => say(), { cls: 'btn--go chat-send' }));
    const panel = h('div', { class: 'chat-panel', hidden: true, role: 'dialog', 'aria-label': 'Chat' },
        h('div', { class: 'chat-head' }, h('b', null, 'Chat'), tabs,
            h('button', { type: 'button', class: 'chat-x', 'aria-label': 'Close the chat', onClick: () => show(false) }, '×')),
        list, note, form);
    const badge = h('span', { class: 'chat-n', hidden: true, title: 'New lines' });
    const badgeDrops = h('span', { class: 'chat-n chat-n--drops', hidden: true, title: 'New drops' });
    const toggle = h('button', { type: 'button', class: 'chat-btn', 'aria-label': 'Chat', 'aria-expanded': 'false', title: 'Chat (T)', onClick: () => show(!open) },
        h('span', { class: 'chat-ico', 'aria-hidden': 'true' }), badge, badgeDrops);
    const el = h('div', { class: 'chat' }, panel, toggle);

    function show(on) {
        open = on;
        panel.hidden = !on;
        toggle.setAttribute('aria-expanded', String(on));
        el.classList.toggle('is-open', on);
        if (on) { refresh(); draw(); input.focus(); }
        badgeShow();
    }
    function badgeShow() {
        for (const [el_, n] of [[badge, unread.people], [badgeDrops, unread.drops], [tabN.people, unread.people], [tabN.drops, unread.drops]]) {
            el_.hidden = !n;
            el_.textContent = n > 9 ? '9+' : String(n);
        }
    }
    /** Whether the chat can be used now: what it says under the lines. */
    function refresh() {
        const on = lobby.status.state === 'on';
        setText(note, on ? '' : 'Offline: the chat comes back with the connection.');
        note.hidden = on;
        el.classList.toggle('is-off', !on);
    }
    /** The lines of the tab shown (or all, in one tab), the newest at the bottom (`keep`: a line came in; a player who
     *  scrolled up to read stays where they were, only one at the bottom follows the new line). */
    function draw(keep = false) {
        const two = twoTabs();
        tabs.hidden = !two;
        for (const b of tabs.children) b.classList.toggle('is-on', b.dataset.tab === tab);
        const shown = lines.filter((l) => !two || l.drop === 'all' || l.drop === (tab === 'drops'));
        const top = list.scrollTop, end = list.scrollHeight - top - list.clientHeight < 24;
        list.replaceChildren(...shown.map((l) => l.el));                   // (nothing yet: the list stays empty)
        form.hidden = two && tab === 'drops';
        list.scrollTop = keep && !end ? top : list.scrollHeight;
        // (what is shown has been seen: in two tabs only the lines of the tab open)
        if (open) { for (const l of shown) l.unseen = false; count(); badgeShow(); }
    }
    /** A line put in (`drop`: a find, else talk; 'all': both), its time first; `counts`: it counts as unread while the chat is shut. */
    function put(el, drop, counts) {
        el.prepend(stamp(), ' ');
        // (a treasure counts with the drops; it stands under People too, and is seen there)
        const unseen = !!counts && (!open || (twoTabs() && drop !== 'all' && drop !== (tab === 'drops')));
        lines.push({ drop, el, unseen });
        // (each kind keeps its last KEEP lines)
        if (lines.filter((l) => l.drop === drop).length > KEEP) lines.splice(lines.findIndex((l) => l.drop === drop), 1);
        count();
        badgeShow();
        if (open) draw(counts);              // (the player's own line: to the bottom, where it is)
    }
    function add(name, text, mine = false, badge = null) {
        // (the name and the line as they were typed: never translated)
        put(h('p', { class: `chat-line ${mine ? 'is-mine' : ''}`.trim(), translate: 'no' }, plateEl(badge, 'chat-badge'), h('b', { translate: 'no' }, name), ' ', text), false, !mine);
    }
    function say() {
        const line = lobby.chat(input.value);
        if (!line) {
            if (lobby.status.state !== 'on') refresh();
            else if (input.value.trim()) { input.classList.remove('is-wait'); void input.offsetWidth; input.classList.add('is-wait'); }      // (too soon after the last)
            return;
        }
        add(me().name, line, true, me().badge);
        world().say('me', line);
        input.value = '';
    }

    // T (or the player's key for it: js/ui/keys.js) opens the chat (or goes back to its line), from the world: not while typing elsewhere, nor over a menu,
    // a window or a battle. Fishing goes on meanwhile: while the line is empty, Space casts and taps the needle (js/ui/waterfish.js).
    document.addEventListener('keydown', (e) => {
        if (!keyIs(e, 'chat') || e.repeat) return;
        if (e.target?.closest?.('input, textarea, select, [contenteditable="true"]')) return;
        if (document.querySelector('.overlay, .battle-panel') || [...document.querySelectorAll('.placewrap')].some((w) => w.getClientRects().length)) return;      // (a menu open: its own)
        e.preventDefault();
        if (!open) show(true);
        else input.focus();
    });

    refresh();
    draw();
    return {
        el,
        heard(from, text) {
            add(from.name, text, false, from.badge);
            if (from.here) world().say(from.key, text);
        },
        /** A treasure found, by this player (`mine`) or another: a gold line, its picture, who and which. */
        news({ name, id, n, water, mine = false }) {
            const card = CARDS[id];
            if (!card) return;
            // (one dug up in the mine: "dug up", said of somebody: js/lang/es/mountain.js 'news::dug up')
            put(h('p', { class: 'chat-line is-news' }, icon('crown', isRelic(id) ? 'Relic' : 'Treasure'), ' ', h('b', { translate: 'no' }, name), water ? ' fished up ' : card.source === 'mine' ? [' ', t('dug up', null, 'news'), ' '] : card.source === 'merchant' ? [' ', t('traded for', null, 'news'), ' '] : ' found ',
                pix(`assets/art/${id}.png`, '', 'chat-pic'), h('b', { class: 'chat-find' }, `${card.name} #${n}`)), 'all', !mine);      // (to every tab: People and Drops alike)
        },
        /** This player's finds (a shake's, when the settings send them here; the mine's always): "You found" (or `verb`:
         *  "You dug up", "You shook out") and each by name, in its rarity's colour (`count`: x2 after it), then `more`
         *  (coins, a pack: already made parts). */
        found(cards, more = [], verb = 'found') {
            const named = cards.filter((c) => CARDS[c.id]);
            if (!named.length && !more.length) return;
            put(h('p', { class: 'chat-line is-drop' }, `You ${verb} `, ...named.flatMap((c, i) => [i ? ', ' : null,
                pix(`assets/art/${c.id}.png`, '', 'chat-pic'), ' ',
                h('b', { class: 'chat-find', style: { color: RARITY[CARDS[c.id].rarity]?.colors?.tag || 'inherit' }, title: RARITY[CARDS[c.id].rarity]?.name || '' }, CARDS[c.id].name),
                c.count > 1 ? ` x${c.count}` : null]), ...more.flatMap((m, i) => [named.length || i ? ', ' : null, m])), true, true);
        },
        refresh,
    };
}
