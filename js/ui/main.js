// Start-up, the page shell (header, tabs, overlays), the once-a-second clock tick and screen switching.
import { T } from '../data/tuning.js';
import { VERSION } from '../data/version.js';
import { newSave, migrate } from '../game/save.js';
import { createStore } from './store.js';
import { now, randomSeed, loadText, backupText, keepStorage, claimTab, shiftClock, TEST } from './platform.js';
import { h, fill, icon, num, duration, button } from './dom.js';
import { homeScreen } from './screens/home.js';
import { cardsScreen } from './screens/cards.js';
import { squadScreen } from './screens/squad.js';
import { playScreen } from './screens/play.js';
import { shopScreen } from './screens/shop.js';
import { settingsScreen } from './screens/settings.js';
import { openBattle } from './screens/battle.js';
import { connectCloud } from './cloud.js';
import { createSync } from './sync.js';
import { mintPlan } from '../game/ops.js';

const SCREENS = { home: homeScreen, cards: cardsScreen, squad: squadScreen, play: playScreen, shop: shopScreen, settings: settingsScreen };
const TABS = [['home', 'Home'], ['cards', 'Cards'], ['squad', 'Squad'], ['play', 'Play'], ['shop', 'Shop']];

const app = document.getElementById('app');
let running = null;                           // { stop() } once the game has started

function fatal(title, text, ...extra) {
    fill(app, h('section', { class: 'screen fatal' }, h('h1', { class: 'title' }, title), h('p', { class: 'plain' }, text), ...extra));
}

async function boot() {
    await claimTab(() => {
        // a newer tab took over (opening the game twice, or a sign-in link from an email)
        if (running) running.stop();
        fatal('Continued in another tab', 'DreamGravity is now open in a newer tab, and your game goes on there. This tab has stopped so the two cannot overwrite each other.',
            button('Play here instead', () => location.reload(), { cls: 'btn--go' }));
    });
    let save = null;
    const text = loadText();
    if (text) {
        try {
            save = migrate(text);
        } catch (e) {
            backupText(text);
            if (e.tooOld) {
                start(newSave(randomSeed(), now()), 'Card numbers are now shared by all players, so everyone starts again from #1. Your old game was set aside.');
                return;
            }
            fatal('Your save could not be read', `${e.message} A copy has been kept in this browser. You can start a new game.`,
                button('Start a new game', () => start(newSave(randomSeed(), now()))));
            return;
        }
    }
    start(save || newSave(randomSeed(), now()));
}

function start(save, notice = null) {
    keepStorage();
    const store = createStore(save);
    const view = h('main', { class: 'view', id: 'view' });
    const coins = h('span', { class: 'wallet-n' });
    const packs = h('span', { class: 'wallet-n' });
    const tabs = h('nav', { class: 'tabs', 'aria-label': 'Sections' });
    const overlays = h('div', { class: 'overlays' });
    const toasts = h('div', { class: 'toasts', role: 'status', 'aria-live': 'polite' });
    let current = null;                       // { el, onTick?, unmount? }
    let awayOpen = false;

    let ui = null;
    const cloudReady = connectCloud().then((backend) => {
        if (!backend) return;
        ui.cloud = createSync(ui, backend);
        ui.cloud.subscribe(() => { if (ui.route[0] === 'settings' && !ui.busy) render(); });
        if (ui.route[0] === 'settings' && !ui.busy) render();
    }).catch((e) => ui.toast(`Cloud saves are not available: ${e.message}`));

    ui = {
        store,
        cloud: null,                          // the cloud sync, once it is connected (stays null when cloud saves are not set up)
        get route() { return (location.hash.replace(/^#\/?/, '') || 'home').split('/'); },
        go(path) { if (location.hash === `#/${path}`) render(); else location.hash = `#/${path}`; },
        refresh: () => render(),
        get busy() { return overlays.childElementCount > 0; },

        toast(text) {
            const el = h('div', { class: 'toast' }, text);
            toasts.append(el);
            setTimeout(() => el.remove(), 3200);
        },

        /**
         * Runs an op that creates cards. With the cloud on, their numbers come from the shared count
         * first, which needs a connection. @returns the result, or null
         */
        async mint(op) {
            await cloudReady;
            const designs = mintPlan(store.save, op);
            // Never fall back to numbering cards here: without the shared count there is no card.
            // A number this game already holds (it should not happen) is skipped by asking again.
            for (let attempt = 0; attempt < 4; attempt++) {
                let serials = [];
                try {
                    if (!ui.cloud) throw new Error('no cloud');
                    if (designs.length) serials = await ui.cloud.takeSerials(designs);
                } catch {
                    ui.toast('That needs a connection: card numbers come from the count all players share.');
                    return null;
                }
                const r = store.dispatch({ ...op, serials });
                if (!r.error) return r;
                if (!/already in your collection/.test(r.error)) { ui.toast(r.error); return null; }
                // should never happen: keep what is needed to find out why
                const held = designs.map((id, i) => `${id}#${serials[i]}`).filter((uid) => store.save.cards[uid]);
                console.warn('card number clash', { op: op.type, got: designs.map((id, i) => `${id}#${serials[i]}`), alreadyHeld: held.map((uid) => ({ uid, createdAt: new Date(store.save.cards[uid].at).toISOString() })) });
                try { localStorage.setItem('dreamgravity.clash', JSON.stringify({ at: new Date().toISOString(), held, version: VERSION })); } catch { /* only a note */ }
            }
            ui.toast('Those card numbers are taken in your collection. Try again.');
            return null;
        },

        /** Runs an op; shows the reason as a toast when it is refused. @returns the result, or null */
        act(op) {
            const r = store.dispatch(op);
            if (r.error) { ui.toast(r.error); return null; }
            return r;
        },

        /** Shows a sheet over the screen. @returns a function that closes it */
        modal(content, { cls = '', dismissable = true, onClose = null } = {}) {
            const sheet = h('div', { class: `sheet ${cls}`.trim(), role: 'dialog', 'aria-modal': 'true' }, content);
            const wrap = h('div', { class: 'overlay' }, sheet);
            const close = () => {
                if (!wrap.isConnected) return;
                wrap.remove();
                document.removeEventListener('keydown', onKey);
                if (onClose) onClose();
                if (!ui.busy) render();
            };
            const onKey = (e) => { if (e.key === 'Escape' && dismissable && overlays.lastElementChild === wrap) close(); };
            if (dismissable) wrap.addEventListener('click', (e) => { if (e.target === wrap) close(); });
            document.addEventListener('keydown', onKey);
            overlays.append(wrap);
            (sheet.querySelector('[autofocus]') || sheet.querySelector('button'))?.focus();
            return close;
        },

        confirm(text, yes = 'Yes', no = 'Cancel') {
            return new Promise((answer) => {
                let done = false;
                const close = ui.modal(h('div', { class: 'confirm' },
                    h('p', { class: 'plain' }, text),
                    h('div', { class: 'row' },
                        button(no, () => { done = true; close(); answer(false); }),
                        button(yes, () => { done = true; close(); answer(true); }, { cls: 'btn--go' }))),
                { cls: 'sheet--small', onClose: () => { if (!done) answer(false); } });
            });
        },
    };

    function header() {
        coins.textContent = num(store.save.coins);
        packs.textContent = num(Object.values(store.save.packs).reduce((a, b) => a + b, 0));
        const active = ui.route[0];
        for (const b of tabs.children) b.classList.toggle('is-on', b.dataset.tab === active);
    }

    function render() {
        if (current?.unmount) current.unmount();
        const name = SCREENS[ui.route[0]] ? ui.route[0] : 'home';
        current = SCREENS[name](ui);
        fill(view, current.el);
        view.scrollTop = 0;
        header();
    }

    function showAway() {
        const away = store.save.away;
        if (!away || awayOpen || store.save.battle) return;
        awayOpen = true;
        const close = ui.modal(h('div', { class: 'away' },
            h('h2', { class: 'head' }, 'While you were away'),
            h('p', { class: 'plain' }, `Gone ${duration(away.ms)}${away.ms > T.farm.capMs ? ` (the Farm counts ${duration(T.farm.capMs)} at most)` : ''}. Your squad won ${num(away.wins)} of ${num(away.fights)} Farm fights.`),
            h('p', { class: 'reward' }, icon('xp', ''), ` +${num(away.xp)} XP each`),
            h('p', { class: 'reward' }, icon('coin', ''), ` +${num(away.coins)} coins`),
            button('Collect', () => close(), { cls: 'btn--go' })),
        { cls: 'sheet--small', onClose: () => { awayOpen = false; store.dispatch({ type: 'dismissAway' }); } });
    }

    function tick() {
        const result = store.dispatch({ type: 'tick', wall: now(), visible: !document.hidden });
        if (current?.onTick) current.onTick(result);
        if (result.coins) header();
        showAway();
    }

    for (const [id, label] of TABS) tabs.append(h('button', { type: 'button', class: 'tab', data: { tab: id }, onClick: () => ui.go(id) }, label));
    fill(app,
        h('header', { class: 'top' },
            h('div', { class: 'brandbox' },
                h('button', { type: 'button', class: 'brand', onClick: () => ui.go('home') }, 'DreamGravity'),
                h('span', { class: 'version', title: 'The version of the game you are playing' }, `v${VERSION}`)),
            h('span', { class: 'wallet', title: 'Coins' }, icon('coin', 'Coins'), coins),
            h('button', { type: 'button', class: 'wallet wallet--btn', title: 'Packs to open', onClick: () => ui.go('shop') }, icon('pack', 'Packs to open'), packs)),
        view, tabs, overlays, toasts);

    store.subscribe((op) => {
        header();
        if (op.type !== 'tick' && op.type !== 'dismissAway' && !ui.busy) render();
        if (!store.storageOk && !start.warned) {
            start.warned = true;
            ui.toast('This browser is not letting the game save. Progress will be lost when the page closes.');
        }
    });
    window.addEventListener('hashchange', render);
    document.addEventListener('visibilitychange', () => {
        if (document.hidden) {
            // count the last stretch of open time before the page goes quiet, then make sure it is written
            store.dispatch({ type: 'tick', wall: now(), visible: true });
            store.flush();
        } else {
            tick();
        }
    });
    window.addEventListener('pagehide', () => store.flush());
    const timer = setInterval(tick, 1000);
    running = { stop() { clearInterval(timer); store.freeze(); } };

    if (TEST) window.__dg = { store, ui, shiftClock, now, tick };

    render();
    tick();
    if (store.save.battle) openBattle(ui);

    if (notice) ui.toast(notice);
}

boot();
