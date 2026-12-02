// Settings: battle speed, moving the save to another device, starting over, and credits.
import { newSave, migrate } from '../../game/save.js';
import { h, button } from '../dom.js';
import { now, randomSeed, saveCode, readCode, backupText } from '../platform.js';

export function settingsScreen(ui) {
    const s = ui.store.save;
    const box = h('textarea', { class: 'code', rows: '4', spellcheck: 'false', 'aria-label': 'Save code', placeholder: 'Paste a save code here to load it' });

    const copy = async () => {
        ui.store.flush();
        box.value = saveCode(ui.store.save);
        box.select();
        try {
            await navigator.clipboard.writeText(box.value);
            ui.toast('Save code copied.');
        } catch {
            ui.toast('The code is in the box. Copy it from there.');
        }
    };
    const load = async () => {
        let next;
        try {
            next = migrate(readCode(box.value));
        } catch (e) {
            ui.toast(e.message);
            return;
        }
        if (!await ui.confirm('Load this save? It replaces the game in this browser.', 'Load it')) return;
        backupText(JSON.stringify(ui.store.save));
        next.clock.lastSeen = now();          // no away coins for the time the code spent in a clipboard
        next.away = null;
        ui.store.replace(next);
        ui.toast('Save loaded.');
        ui.go('home');
    };
    const reset = async () => {
        if (!await ui.confirm('Start over? Every card and all progress in this browser will be erased.', 'Erase everything')) return;
        if (!await ui.confirm('Are you sure? This cannot be undone.', 'Yes, erase')) return;
        backupText(JSON.stringify(ui.store.save));
        ui.store.replace(newSave(randomSeed(), now()));
        ui.go('home');
    };
    const speed = (value, label) => button(label, () => ui.act({ type: 'setting', key: 'speed', value }), { cls: (s.settings.speed === 2 ? 2 : 1) === value ? 'btn--go is-on' : '' });

    return {
        el: h('section', { class: 'screen settings' },
            h('h1', { class: 'title' }, 'Settings'),
            h('div', { class: 'panel' },
                h('h2', { class: 'head' }, 'Battle speed'),
                h('div', { class: 'row' }, speed(1, 'Normal'), speed(2, 'Fast'))),
            h('div', { class: 'panel' },
                h('h2', { class: 'head' }, 'Move your save'),
                h('p', { class: 'plain' }, 'Your game is saved in this browser only. A save code carries it to another browser or device, and is a backup if this one is cleared.'),
                box,
                h('div', { class: 'row row--wrap' }, button('Copy my save code', copy, { cls: 'btn--go' }), button('Load the code in the box', load))),
            h('div', { class: 'panel' },
                h('h2', { class: 'head' }, 'Start over'),
                h('p', { class: 'plain' }, 'Erases the game in this browser and begins a new one.'),
                button('Erase my game', reset, { cls: 'btn--danger' })),
            h('div', { class: 'panel' },
                h('h2', { class: 'head' }, 'About'),
                h('p', { class: 'plain' }, 'DreamGravity, first build. The pixel font is Silkscreen by Jason Kottke, used under the SIL Open Font License (see assets/fonts/OFL.txt).')),
            h('div', { class: 'row' }, button('Back', () => ui.go('home')))),
    };
}
