// What changed in the last updates: a sheet opened from the version in the top bar, or from Settings.
import { CHANGELOG } from '../../data/changelog.js';
import { STORE } from '../platform.js';
import { h, button, pix } from '../dom.js';
import { lockTag } from '../locks.js';
import { unlockLevel } from '../../game/player.js';
import { LANG, said } from '../../lang/index.js';

const KEY = `${STORE}.news`;            // the newest version this browser has shown the list for

/** Whether there is an update the player has not looked at yet. (A browser that keeps nothing never says so.) */
export function hasNews() {
    try { return localStorage.getItem(KEY) !== CHANGELOG[0].v; } catch { return false; }
}

// (in the player's language: '14 Dec 2026', '14 dic 2026')
const day = (date) => said(new Date(`${date}T12:00:00Z`).toLocaleDateString(LANG === 'en' ? 'en-GB' : LANG, { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }));

/** An update's main things, drawn (js/data/changelog.js `shows`): a picture each, its name, where, from what level, a line or two. */
const shows = (list) => h('div', { class: 'news-shows' }, list.map((s) => h('figure', { class: 'news-show' },
    pix(`assets/news/${s.pic}.png`, '', 'news-pic'),
    h('figcaption', { class: 'news-show-text' },
        h('span', { class: 'news-show-head' }, h('b', null, s.name), (s.open ? unlockLevel(s.open) : s.lv) > 1 ? lockTag('level', s.open ? unlockLevel(s.open) : s.lv) : null, s.at ? h('span', { class: 'news-at' }, s.at) : null),
        ...s.lines.map((line) => h('span', { class: 'news-line' }, line))))));

/** Opens the list. `onSeen` runs once the newest entry counts as read. */
export function openChangelog(ui, onSeen = () => {}) {
    try { localStorage.setItem(KEY, CHANGELOG[0].v); } catch { /* shown again next time, which does no harm */ }
    onSeen();
    const close = ui.modal(h('div', { class: 'news' },
        h('h2', { class: 'head' }, 'What is new'),
        h('div', { class: 'news-list' }, CHANGELOG.map((entry, i) => h('section', { class: `news-entry ${i === 0 ? 'is-latest' : ''}`.trim() },
            h('h3', { class: 'news-head' }, h('span', { class: 'version' }, `v${entry.v}`), h('span', { class: 'news-title' }, entry.title), h('span', { class: 'news-date' }, day(entry.date))),
            entry.shows ? shows(entry.shows) : null,
            h('ul', { class: 'news-notes' }, entry.notes.map((note) => h('li', null, note)))))),
        h('div', { class: 'row' }, button('Close', () => close(), { cls: 'btn--go' }))),
    { cls: 'sheet--wide' });
}
