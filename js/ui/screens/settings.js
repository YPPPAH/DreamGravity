// Settings: the language, battle speed, the keyboard's controls, the account, starting over, and credits.
import { T } from '../../data/tuning.js';
import { VERSION } from '../../data/version.js';
import { h, button, setText } from '../dom.js';
import { LANGS, LANG, chooseLang, langOn } from '../../lang/index.js';
import { openChangelog } from './changelog.js';
import { ACTIONS, SLOTS, bindings, bind, bindable, keyOf, keyName, resetKeys } from '../keys.js';
import { hintsOn, setHints } from '../hints.js';
import { moveMode, setMoveMode } from '../moving.js';

/**
 * The keyboard's controls: each action with its two keys. A tap on a key waits for the next key pressed,
 * which becomes that one (Escape: left as it was; Backspace or Delete: none). A key another action had
 * goes from there. Kept on this device (js/ui/keys.js).
 */
function controlsPanel(ui) {
    const rows = h('div', { class: 'keys-list' });
    let stopListening = null;
    const draw = () => {
        const b = bindings();
        rows.replaceChildren(...ACTIONS.map((a) => h('div', { class: 'keys-row', data: { action: a.id } },
            h('span', { class: 'keys-name' }, a.name),
            ...Array.from({ length: SLOTS }, (_, i) => h('button', {
                type: 'button', class: `keys-key${b[a.id][i] ? '' : ' is-empty'}`, data: { slot: String(i) },
                'aria-label': `${a.name}, key ${i + 1}: ${keyName(b[a.id][i]) || 'none'}. Change it`,
                onClick: (e) => listen(a, i, e.currentTarget),
            }, keyName(b[a.id][i]) || '-')))),
        h('div', { class: 'keys-row is-fixed' }, h('span', { class: 'keys-name' }, 'Close a window'), h('span', { class: 'keys-key is-fixed' }, 'Esc')));
    };
    function listen(action, slot, btn) {
        stopListening?.();
        btn.classList.add('is-listening');
        setText(btn, 'Press a key');
        const onKey = (e) => {
            if (!btn.isConnected) { done(); return; }          // (the screen was left without a key pressed: let it go)
            e.preventDefault();
            e.stopImmediatePropagation();
            if (e.key === 'Escape') { done(); return; }
            const k = e.key === 'Backspace' || e.key === 'Delete' ? null : keyOf(e);
            if (k != null && !bindable(k)) { ui.toast(`${keyName(k)} cannot be used.`); return; }
            const from = bind(action.id, slot, k);
            if (from) ui.toast(`${keyName(k)} was ${ACTIONS.find((a) => a.id === from).name}: now ${action.name}.`);
            done();
        };
        const done = () => { window.removeEventListener('keydown', onKey, true); stopListening = null; draw(); };
        stopListening = done;
        window.addEventListener('keydown', onKey, true);
    }
    draw();
    return h('div', { class: 'panel keys' },
        h('h2', { class: 'head' }, 'Controls'),
        h('p', { class: 'plain' }, 'Tap a key to change it, then press the new one. Backspace leaves it empty.'),
        rows,
        button('Reset', () => { stopListening?.(); resetKeys(); draw(); }, { cls: 'keys-reset' }));
}

/**
 * A row of the settings' panel, as Controls has its keys: the name on the left with a small line under it (what it
 * does, when it needs saying: `says`, a text or an element drawn again in place), the choices on the right. The
 * owner's ask, 2027-01-01: "instead of sections create a full section where its like: Language and at the right the
 * options like the controls part" (the line under the name: their pick).
 */
function settingRow(name, choices, says = null, data = {}) {
    const lines = [].concat(says).filter(Boolean).map((x) => (typeof x === 'string' ? h('span', { class: 'set-says' }, x) : x));
    return h('div', { class: 'set-row', data },
        h('span', { class: 'set-label' }, name),
        h('div', { class: 'set-opts' }, choices),
        ...lines);                                      // (under both, the width of the row: on a phone the buttons take the right)
}

/**
 * The language: each in its own name, the one in use lit. A choice is kept on this device, and the page is loaded
 * again in it (going on where the player stood). None while the owner has Languages switched off (js/data/features.js).
 */
function languageRow(ui) {
    if (!langOn()) return null;
    const pick = (lang) => {
        if (!chooseLang(lang)) return;
        ui.store.sync().catch(() => {}).finally(() => location.reload());
    };
    return settingRow('Language', Object.entries(LANGS).map(([lang, name]) => h('button', {
        type: 'button', class: `btn ${LANG === lang ? 'btn--go is-on' : ''}`.trim(), lang, translate: 'no', 'aria-pressed': String(LANG === lang), onClick: () => pick(lang),
    }, name)), null, { setting: 'language' });
}

/**
 * How a press on the screen walks the hero (js/ui/moving.js): Tap (as it always was), Drag (a stick wherever the press
 * begins) or Joystick (one in the corner). Kept on this device; the keys always work.
 */
function movingRow() {
    const row = h('div', { class: 'set-opts-in' });      // (Tocar, Arrastrar, Joystick are wider than a phone in Spanish: they wrap)
    const says = h('span', { class: 'set-says' });
    const SAYS = {
        tap: 'Tap where to go, or hold and drag toward it.',
        drag: 'Press anywhere and drag the way to go: the further, the faster.',
        stick: 'A joystick in the corner: push it the way to go.',
    };
    const draw = () => {
        const m = moveMode();
        row.replaceChildren(...[['tap', 'Tap'], ['drag', 'Drag'], ['stick', 'Joystick']].map(([id, label]) =>
            button(label, () => { setMoveMode(id); draw(); }, { cls: m === id ? 'btn--go is-on' : '' })));
        setText(says, SAYS[m]);
    };
    draw();
    return settingRow('Moving', row, says, { panel: 'moving', setting: 'moving' });
}

/** The small lines under the hero while fishing ("Space to start fishing"): on or off, on this device (js/ui/hints.js). */
function hintsRow() {
    const row = h('div', { class: 'set-opts-in' });
    const draw = () => row.replaceChildren(...[[true, 'On'], [false, 'Off']].map(([on, label]) =>
        button(label, () => { setHints(on); draw(); }, { cls: hintsOn() === on ? 'btn--go is-on' : '' })));
    draw();
    return settingRow('Key hints', row, 'Small lines while fishing, like "Space to start fishing".', { setting: 'hints' });
}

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
            // one way in: a new email keeps this game; one that already has an account signs in to it (its game,
            // from the server). Only a guest game with something in it is worth a word first.
            const r = await cloud.addEmail(value);
            if (r.taken) {
                const now = ui.store.save;
                const played = now.player.xp > 0 || Object.keys(now.cards).length > 0;
                if (played && !await ui.confirm('That email has a game already. Signing in to it replaces the guest game on this device.', 'Sign in')) return;
                await cloud.signIn(value);
            }
            setText(note, `A link is on its way to ${value}. Open it on this device to finish.`);
        } catch (e) {
            setText(note, e.message);
        }
    };
    const signOut = async () => {
        if (!await ui.confirm('Sign out? Your game stays on the server, and this device starts a new guest game.', 'Sign out')) return;
        try { await cloud.signOut(); } catch (e) { ui.toast(`Could not sign out: ${e.message}`); }
    };
    const account = h('div', { class: 'panel' },
        h('h2', { class: 'head' }, 'Account'),
        me.guest
            ? [h('p', { class: 'plain' }, 'You are playing as a guest: your game is on the server, but only this browser can reach it. Type your email to keep it and play on any device, or to sign in to the game you already have. No password: you get a link by email.'),
                h('div', { class: 'row row--wrap' }, email, button('Send me a link', send, { cls: 'btn--go' })), note]
            : [h('p', { class: 'plain' }, `Signed in as ${me.email}. Your game is saved on the server after every move.`),
                h('div', { class: 'row' }, button('Sign out', signOut))]);

    // ---- how many other players are about (the name is not here: it is chosen once, when the game asks for it,
    // js/ui/main.js askName)
    const crowd = h('span', { class: 'set-says lobby-note', role: 'status' });
    const tellCrowd = () => {
        const { state, why, others } = ui.lobby;
        crowd.dataset.state = state;
        if (state === 'on') setText(crowd, !others ? 'Nobody else is in the outpost right now.' : others === 1 ? '1 other player is in the outpost right now.' : `${others} other players are in the outpost right now.`);
        else if (state === 'joining') setText(crowd, 'Looking for the other players...');
        else setText(crowd, `The other players cannot be seen right now.${why ? ` (${why})` : ''}`);
    };
    tellCrowd();

    const speed = (value, label) => button(label, () => ui.act({ type: 'setting', key: 'speed', value }), { cls: (s.settings.speed === 2 ? 2 : 1) === value ? 'btn--go is-on' : '' });
    // what a shake shows of its find: the card itself (a tap closes it), or a line with its name
    // the fire of gold round the character for an hour after a treasure found, for everybody to see
    const aura = (value, label) => button(label, () => ui.act({ type: 'setting', key: 'aura', value }), { cls: (s.settings.aura === 'off' ? 'off' : 'on') === value ? 'btn--go is-on' : '' });
    const finds = (value, label) => button(label, () => ui.act({ type: 'setting', key: 'finds', value }), { cls: (['line', 'chat'].includes(s.settings.finds) ? s.settings.finds : 'card') === value ? 'btn--go is-on' : '' });
    // the chat: talk and drops in one list, or under two tabs (People, Drops)
    const chatTabs = (value, label) => button(label, () => ui.act({ type: 'setting', key: 'chat', value }), { cls: (s.settings.chat === 'two' ? 'two' : 'one') === value ? 'btn--go is-on' : '' });

    return {
        /** The other players came, went, or the link to them changed. */
        onLobby: tellCrowd,
        el: h('section', { class: 'screen settings' },
            // (every choice in one panel, a row each: its name on the left, its choices on the right)
            h('div', { class: 'panel set-panel' },
                languageRow(ui),
                movingRow(),
                settingRow('Battle speed', [speed(1, 'Normal'), speed(2, 'Fast')], null, { setting: 'speed' }),
                settingRow('Shake finds', [finds('card', 'Card'), finds('line', 'Line'), finds('chat', 'Chat')], null, { setting: 'finds' }),
                settingRow('Chat', [chatTabs('one', 'One tab'), chatTabs('two', 'People + Drops')], ['Talk and drops together, or apart under two tabs.', crowd], { setting: 'chat' }),
                settingRow('Treasure fire', [aura('on', 'On'), aura('off', 'Off')], 'A gold fire round you for an hour after you find a treasure.', { setting: 'aura' }),
                hintsRow()),
            controlsPanel(ui),
            account,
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
