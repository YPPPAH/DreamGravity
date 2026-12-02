// Start-up, the page shell (header, tabs, overlays), the once-a-second clock tick and screen switching.
import { T } from '../data/tuning.js';
import { VERSION } from '../data/version.js';
import { migrate } from '../game/save.js';
import { createStore } from './store.js';
import { now, loadCache, keepStorage, claimTab, shiftClock, syncClock, TEST } from './platform.js';
import { h, fill, icon, num, duration, button } from './dom.js';
import { homeScreen } from './screens/home.js';
import { cardsScreen } from './screens/cards.js';
import { squadScreen } from './screens/squad.js';
import { playScreen } from './screens/play.js';
import { shopScreen } from './screens/shop.js';
import { settingsScreen } from './screens/settings.js';
import { openBattle } from './screens/battle.js';
import { connectCloud } from './cloud.js';
import { preloadImages } from './preload.js';

const SCREENS = { home: homeScreen, cards: cardsScreen, squad: squadScreen, play: playScreen, shop: shopScreen, settings: settingsScreen };
const TABS = [['home', 'Home'], ['cards', 'Cards'], ['squad', 'Squad'], ['play', 'Play'], ['shop', 'Shop']];

const SYNC_SECONDS = 30;
const app = document.getElementById('app');
let running = null;                           // { stop() } once the game has started

function fatal(title, text, ...extra) {
    fill(app, h('section', { class: 'screen fatal' }, h('h1', { class: 'title' }, title), h('p', { class: 'plain' }, text), ...extra));
}

async function boot() {
    await claimTab(() => {
        // a newer tab took over (opening the game twice, or a sign-in link from an email)
        if (running) running.stop();
        fatal('Continued in another tab', 'DreamGravity is now open in a newer tab, and your game goes on there. This tab has stopped so the two cannot get in each other\'s way.',
            button('Play here instead', () => location.reload(), { cls: 'btn--go' }));
    });
    fill(app, h('p', { class: 'boot' }, 'Connecting...'));
    const retry = button('Try again', () => location.reload(), { cls: 'btn--go' });
    let backend;
    try {
        backend = await connectCloud();
    } catch (e) {
        fatal('No connection', `DreamGravity keeps your game on its server, so it needs a connection to start. (${e.message})`, retry);
        return;
    }
    // the copy this browser kept shows the game at once; without one, the first answer from the server does
    let save = null;
    try { const cached = loadCache(backend.user().id); if (cached) save = migrate(cached); } catch { /* an old copy: ask the server */ }
    if (!save) {
        try {
            const first = await backend.play([]);
            syncClock(first.now);
            save = first.save;
        } catch (e) {
            fatal('No connection', `The game's server could not be reached. (${e.message})`, retry);
            return;
        }
    }
    start(save, backend);
}

function start(save, backend) {
    keepStorage();
    const store = createStore(save, backend);
    const view = h('main', { class: 'view', id: 'view' });
    const coins = h('span', { class: 'wallet-n' });
    const packs = h('span', { class: 'wallet-n' });
    const net = h('span', { class: 'net', hidden: true, title: 'The server cannot be reached. Your moves are kept and sent when it can.' }, 'offline');
    const tabs = h('nav', { class: 'tabs', 'aria-label': 'Sections' });
    const overlays = h('div', { class: 'overlays' });
    const toasts = h('div', { class: 'toasts', role: 'status', 'aria-live': 'polite' });
    let current = null;                       // { el, onTick?, onSync?, unmount? }
    let awayOpen = false;

    const ui = {
        store,
        cloud: backend,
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
         * A move only the server can make (new cards, starting or ending a battle): waits for its
         * answer. @returns the move's result, or null with a message for the player
         */
        async ask(op) {
            try {
                const [r] = await store.request([op]);
                if (r?.error) { ui.toast(r.error); return null; }
                return r?.result ?? null;
            } catch (e) {
                ui.toast(`That needs the server: ${e.message}`);
                return null;
            }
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
        net.hidden = store.online;
        const active = ui.route[0];
        for (const b of tabs.children) b.classList.toggle('is-on', b.dataset.tab === active);
    }

    function render({ keepScroll = false } = {}) {
        const scroll = view.scrollTop;
        if (current?.unmount) current.unmount();
        const name = SCREENS[ui.route[0]] ? ui.route[0] : 'home';
        current = SCREENS[name](ui);
        fill(view, current.el);
        view.scrollTop = keepScroll ? scroll : 0;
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

    // Once a second the screen may update its clocks; every half minute the server is asked what
    // the Farm has earned (time only passes there).
    let seconds = 0;
    function tick() {
        if (current?.onTick) current.onTick();
        showAway();
        if (++seconds % SYNC_SECONDS === 0 && !document.hidden) store.sync();
    }

    for (const [id, label] of TABS) tabs.append(h('button', { type: 'button', class: 'tab', data: { tab: id }, onClick: () => ui.go(id) }, label));
    fill(app,
        h('header', { class: 'top' },
            h('div', { class: 'brandbox' },
                h('button', { type: 'button', class: 'brand', onClick: () => ui.go('home') }, 'DreamGravity'),
                h('span', { class: 'version', title: 'The version of the game you are playing' }, `v${VERSION}`)),
            net,
            h('span', { class: 'wallet', title: 'Coins' }, icon('coin', 'Coins'), coins),
            h('button', { type: 'button', class: 'wallet wallet--btn', title: 'Packs to open', onClick: () => ui.go('shop') }, icon('pack', 'Packs to open'), packs)),
        view, tabs, overlays, toasts);

    // what a screen shows of the save: when the server's answer changes none of it, nothing is redrawn
    const look = () => { const v = store.save; return JSON.stringify([v.coins, v.packs, v.cards, v.squad, v.progress, v.farm.on, v.farm.stage, v.expeditions, v.daily, v.index]); };
    let seen = look();
    store.subscribe((op, result) => {
        header();
        if (op.type === 'refused') ui.toast(`The server did not accept a move (${result.error}) Your game was brought back in step.`);
        if (op.type === 'offline') return;
        const now_ = look();
        const changed = now_ !== seen;
        seen = now_;
        if (op.type === 'synced' || op.type === 'refused') {
            // an answer from the server: screens that can update in place do, the others are redrawn where they are
            if (current?.onSync) current.onSync();
            else if (changed && !ui.busy) render({ keepScroll: true });
            showAway();
            return;
        }
        if (op.type !== 'dismissAway' && op.type !== 'battleAction' && !ui.busy) render();
        if (!store.storageOk && !start.warned) {
            start.warned = true;
            ui.toast('This browser is not keeping a copy of the game, so it will need a connection every time it opens.');
        }
    });
    window.addEventListener('hashchange', () => render());
    document.addEventListener('visibilitychange', () => { if (!document.hidden) store.sync(); });
    backend.onChange(() => location.reload());            // another player, or an email was added: start from the server's word
    const timer = setInterval(tick, 1000);
    running = { stop() { clearInterval(timer); store.freeze(); } };

    if (TEST) window.__dg = { store, ui, shiftClock, now, tick };

    render();
    preloadImages();
    store.sync().then(() => { if (store.save.battle && !ui.busy) openBattle(ui); });
    if (store.save.battle) openBattle(ui);
}

boot();
