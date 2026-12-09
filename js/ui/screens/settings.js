// Settings: the player's name and cloak, battle speed, the account, starting over, and credits.
import { T } from '../../data/tuning.js';
import { VERSION } from '../../data/version.js';
import { profileOf } from '../../game/profile.js';
import { h, button } from '../dom.js';
import { heroPicture } from '../world.js';
import { openChangelog } from './changelog.js';

export function settingsScreen(ui) {
    const s = ui.store.save;
    const reset = async () => {
        if (!await ui.confirm('Start over? Every card and all progress in this game will be erased.', 'Erase everything')) return;
        if (!await ui.confirm('Are you sure? This cannot be undone.', 'Yes, erase')) return;
        if (await ui.ask({ type: 'restart' })) { ui.toast('A new game has started.'); ui.go(''); }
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

    // ---- you: the name and the cloak the other players see in the outpost
    const mine = profileOf(s);
    const name = h('input', { class: 'field', type: 'text', value: mine.name, maxlength: String(T.profile.nameMax), autocomplete: 'nickname', spellcheck: 'false', 'aria-label': 'Your name' });
    const rename = (e) => {
        e.preventDefault();
        if (name.value.trim() !== mine.name && ui.act({ type: 'setProfile', name: name.value })) ui.toast('Saved.');
    };
    const cloak = (look) => h('button', {
        type: 'button', class: `cloak ${look === mine.look ? 'is-on' : ''}`.trim(), title: `${look[0].toUpperCase()}${look.slice(1)} cloak`,
        'aria-label': `${look} cloak`, 'aria-pressed': String(look === mine.look), data: { look },
        onClick: () => { if (look !== mine.look) ui.act({ type: 'setProfile', look }); },
    }, heroPicture(look));
    const crowd = h('p', { class: 'plain lobby-note', role: 'status' });
    const tellCrowd = () => {
        const { state, why, others } = ui.lobby;
        crowd.dataset.state = state;
        if (state === 'on') crowd.textContent = !others ? 'Nobody else is in the outpost right now.' : others === 1 ? '1 other player is in the outpost right now.' : `${others} other players are in the outpost right now.`;
        else if (state === 'joining') crowd.textContent = 'Looking for the other players...';
        else crowd.textContent = `The other players cannot be seen right now.${why ? ` (${why})` : ''}`;
    };
    tellCrowd();
    const you = h('div', { class: 'panel' },
        h('h2', { class: 'head' }, 'You'),
        h('form', { class: 'row row--wrap', onSubmit: rename }, name, h('button', { type: 'submit', class: 'btn btn--go' }, 'Save')),
        h('div', { class: 'cloaks' }, T.profile.looks.map(cloak)),
        crowd);

    const speed = (value, label) => button(label, () => ui.act({ type: 'setting', key: 'speed', value }), { cls: (s.settings.speed === 2 ? 2 : 1) === value ? 'btn--go is-on' : '' });
    // what a shake shows of its find: the card itself (a tap closes it), or a line with its name
    // the fire of gold round the character for an hour after a treasure found, for everybody to see
    const aura = (value, label) => button(label, () => ui.act({ type: 'setting', key: 'aura', value }), { cls: (s.settings.aura === 'off' ? 'off' : 'on') === value ? 'btn--go is-on' : '' });
    const finds = (value, label) => button(label, () => ui.act({ type: 'setting', key: 'finds', value }), { cls: (s.settings.finds === 'line' ? 'line' : 'card') === value ? 'btn--go is-on' : '' });

    return {
        /** The other players came, went, or the link to them changed. */
        onLobby: tellCrowd,
        el: h('section', { class: 'screen settings' },
            you,
            h('div', { class: 'panel' },
                h('h2', { class: 'head' }, 'Battle speed'),
                h('div', { class: 'row' }, speed(1, 'Normal'), speed(2, 'Fast'))),
            h('div', { class: 'panel' },
                h('h2', { class: 'head' }, 'Shake finds'),
                h('div', { class: 'row' }, finds('card', 'Card'), finds('line', 'Line'))),
            h('div', { class: 'panel' },
                h('h2', { class: 'head' }, 'Treasure fire'),
                h('p', { class: 'plain' }, 'A gold fire round you for an hour after you find a treasure.'),
                h('div', { class: 'row' }, aura('on', 'On'), aura('off', 'Off'),
                    button('Try it', () => { ui.go(''); ui.tryAura?.(); }, { cls: 'aura-try' }))),
            account,
            ui.guide ? h('div', { class: 'panel' },
                h('h2', { class: 'head' }, 'Tutorial'),
                button('Show it again', () => { ui.guide.restart(); ui.go(''); }, { cls: 'guide-again' })) : null,
            h('div', { class: 'panel' },
                h('h2', { class: 'head' }, 'Start over'),
                h('p', { class: 'plain' }, 'Erases this game and begins a new one.'),
                button('Erase my game', reset, { cls: 'btn--danger' })),
            h('div', { class: 'panel' },
                h('h2', { class: 'head' }, 'About'),
                h('p', { class: 'plain' }, `DreamGravity ${VERSION}. Fonts: Silkscreen by Jason Kottke and Rubik by the Rubik Project Authors, under the SIL Open Font License (see assets/fonts).`),
                button('What is new', () => openChangelog(ui, () => document.querySelector('button.version')?.classList.remove('has-news'))))),
    };
}
