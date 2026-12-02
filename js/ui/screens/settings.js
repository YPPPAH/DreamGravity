// Settings: battle speed, the account, starting over, and credits.
import { VERSION } from '../../data/version.js';
import { h, button } from '../dom.js';

export function settingsScreen(ui) {
    const s = ui.store.save;
    const reset = async () => {
        if (!await ui.confirm('Start over? Every card and all progress in this game will be erased.', 'Erase everything')) return;
        if (!await ui.confirm('Are you sure? This cannot be undone.', 'Yes, erase')) return;
        if (await ui.ask({ type: 'restart' })) { ui.toast('A new game has started.'); ui.go('home'); }
    };

    // ---- account: a guest can add an email, which keeps this game and lets it be played anywhere
    const cloud = ui.cloud;
    const me = cloud.user();
    const email = h('input', { class: 'field', type: 'email', autocomplete: 'email', placeholder: 'you@example.com', 'aria-label': 'Your email address' });
    const note = h('p', { class: 'plain', role: 'status' });
    const send = async () => {
        const value = email.value.trim();
        if (!/^\S+@\S+\.\S+$/.test(value)) { ui.toast('Type your email address first.'); return; }
        try {
            const r = await cloud.addEmail(value);
            if (r.taken) {
                if (!await ui.confirm('That email already has a game. Sign in to it? The guest game on this device is left behind.', 'Sign in')) return;
                await cloud.signIn(value);
            }
            note.textContent = `A link is on its way to ${value}. Open it on this device to finish.`;
        } catch (e) {
            note.textContent = e.message;
        }
    };
    const signOut = async () => {
        if (!await ui.confirm('Sign out? Your game stays on the server, and this device starts a new guest game.', 'Sign out')) return;
        try { await cloud.signOut(); } catch (e) { ui.toast(`Could not sign out: ${e.message}`); }
    };
    const account = h('div', { class: 'panel' },
        h('h2', { class: 'head' }, 'Account'),
        me.guest
            ? [h('p', { class: 'plain' }, 'You are playing as a guest: your game is on the server, but only this browser can reach it. Add your email to keep it and play on any device. No password: you get a link by email.'),
                h('div', { class: 'row row--wrap' }, email, button('Send me a link', send, { cls: 'btn--go' })), note]
            : [h('p', { class: 'plain' }, `Signed in as ${me.email}. Your game is saved on the server after every move.`),
                h('div', { class: 'row' }, button('Sign out', signOut))]);

    const speed = (value, label) => button(label, () => ui.act({ type: 'setting', key: 'speed', value }), { cls: (s.settings.speed === 2 ? 2 : 1) === value ? 'btn--go is-on' : '' });

    return {
        el: h('section', { class: 'screen settings' },
            h('h1', { class: 'title' }, 'Settings'),
            h('div', { class: 'panel' },
                h('h2', { class: 'head' }, 'Battle speed'),
                h('div', { class: 'row' }, speed(1, 'Normal'), speed(2, 'Fast'))),
            account,
            h('div', { class: 'panel' },
                h('h2', { class: 'head' }, 'Start over'),
                h('p', { class: 'plain' }, 'Erases this game and begins a new one.'),
                button('Erase my game', reset, { cls: 'btn--danger' })),
            h('div', { class: 'panel' },
                h('h2', { class: 'head' }, 'About'),
                h('p', { class: 'plain' }, `DreamGravity ${VERSION}. Fonts: Silkscreen by Jason Kottke and Rubik by the Rubik Project Authors, under the SIL Open Font License (see assets/fonts).`)),
            h('div', { class: 'row' }, button('Back', () => ui.go('home')))),
    };
}
