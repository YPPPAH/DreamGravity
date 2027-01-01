// Start-up and the page shell: the top bar, the world and the other players in it, the menu a place
// opens, overlays, and the once-a-second tick.
import { createChat } from './chat.js';
import { notesFor, hasNote } from './notes.js';
import { createQuest } from './quest.js';
import { T } from '../data/tuning.js';
import { VERSION } from '../data/version.js';
import { migrate, SAVE_VERSION } from '../game/save.js';
import { isPerfect, gotCard, isStack } from '../game/cards.js';
import { CARDS } from '../data/cards.js';
import { clothName } from '../data/looks.js';
import { packImg } from './screens/packs.js';
import { stonePickFrom } from './card.js';
import { pickOf } from '../game/pickaxes.js';
import { openCard } from './screens/cards.js';
import { stageInfo } from '../game/stages.js';
import { profileOf, cleanName } from '../game/profile.js';
import { playerLevelInfo, playerLevel, isOpen, unlockLevel, unlocksOn, unlockList, trackPaid } from '../game/player.js';
import { createStore } from './store.js';
import { createLobby, publicKey, seatTag } from './lobby.js';
import { now, dateKey, loadCache, keepStorage, claimTab, shiftClock, syncClock, clockSynced, randomSeed, TEST } from './platform.js';
import { seasonAt } from '../game/season.js';
import { OUTPOST } from '../data/outpost.js';
import { short, h, fill, icon, pix, num, duration, button, onHoldWithin, setText } from './dom.js';
import { startLang, langMoved, tr, t, LANG } from '../lang/index.js';
import { createWorld } from './world.js';
import { createForest } from './forest.js';
import { createGiant } from './giant.js';
import { bossNotice } from './bossnote.js';
import { autoFishing } from './autofish.js';
import { createFishing } from './waterfish.js';
import { createClothes, isStand, CLOTHES_ROOMS } from './clothes.js';
import { createPetCare } from './petcare.js';
import { createPetShop, isPetThing, PETSHOP_ROOMS } from './petshop.js';
import { createSmithy, isSmithThing, SMITHY_ROOMS } from './smithy.js';
import { createMagic, isMagicThing, MAGIC_ROOMS } from './magictables.js';
import { createJeweler, isJewelThing, JEWELER_ROOMS } from './jeweler.js';
import { createMuseum, isMuseumThing, MUSEUM_ROOMS } from './museum.js';
import { createPurse } from './purse.js';
import { createXps } from './xps.js';
import { createXpList } from './xplist.js';
import { PETS } from '../data/pets.js';
import { createRiverThings } from './riverthings.js';
import { isRiverUp, riverUpMenu } from './riverups.js';
import { rodOf, masteryInfo } from '../game/fishing.js';
import { miningInfo } from '../game/mine.js';
import { createLakeLife } from './lakelife.js';
import { createRiverLife } from './riverlife.js';
import { createMine } from './mine.js';
import { createGifts } from './gifts.js';
import { awake, createLooks, onWake, setAway as setLooksAway } from './looks.js';
import { createForage } from './forage.js';
import { createNightLife } from './nightlife.js';
import { createTown } from './town.js';
import { builtNews } from './townnews.js';
import { createBingo } from './bingo.js';
import { dressBuilt, clearOf } from './townbuilt.js';
import { createMerchants } from './merchants.js';
import { createFolk } from './folk.js';
import { createUpdateNotice } from './nextupdate.js';
import { createInbox } from './inbox.js';
import { createPolls } from './polls.js';
import { createSwaps } from './swaps.js';
import { createLiveTrade } from './livetrade.js';
import { createFeedback } from './feedback.js';
import { createOnline } from './online.js';
import { eventAt, BOOSTS, boostOn } from '../game/event.js';
import { isNight, nightTurn } from '../game/night.js';
import { clockAt } from './night.js';
import { itemLines } from './screens/event.js';
import { SCENES, INDOORS, HOME, WORLD_SIZE, SEASON, sceneArt, arrival, sceneOpen, floorOfScene, doorStep } from './scenes.js';
import { PLACES, worldInfo, ringOf, unreadMail, backNow } from './places.js';
import { ranksPlace } from './screens/ranks.js';
import { collectBack } from './screens/expeditions.js';
import { createCave } from './cave.js';
import { openChangelog, hasNews } from './screens/changelog.js';
import { showLevel, unlockName, trackUpText } from './screens/level.js';
import { showLuck, luckUpText } from './screens/luck.js';
import { luckLevelInfo, luckXp, luckPrize, luckOff } from '../game/luck.js';
import { connectCloud, SIGNED_OUT_KEY } from './cloud.js';
import { openMenu, openProfile, closeMenu } from './profile.js';
import { sheetOf, cleanSheet, wornBadge } from '../game/sheet.js';
import { preloadImages } from './preload.js';
import { loadingStep, loadingPause, keepLoading, travelCover, holdLoading, dropHold } from './loading.js';
import { watchBuild, newerBuild, loadAgain, tried, keepForReload, takeKept } from './update.js';
import { featureOn, offSwitch, offWords } from '../data/features.js';
import { cardMenu } from './cardmenu.js';
import { keepCssInStep } from './clock.js';
import { heroPace } from './boots.js';

/** The mailbox with letters in it, for a notice (a strip of 4 frames). */
const MAIL_PIC = `assets/world/mailbox-full${SEASON === 'winter' ? '-winter' : ''}.png`;
const RESEASON_KEY = 'dreamgravity.reseason';           // the season this tab last loaded itself again for

/**
 * Calls `close` on a tap on the backdrop `wrap` itself (outside what it holds). A press that began
 * inside (a drag of the map, a selection of text) and was let go outside closes nothing.
 */
function outsideTap(wrap, close) {
    let from = null;
    wrap.addEventListener('pointerdown', (e) => { from = e.target; });
    wrap.addEventListener('click', (e) => { if (e.target === wrap && from === wrap) close(); from = null; });
}

const SYNC_SECONDS = 30;
const SYNC_AWAY_SECONDS = 120;
// Away from the game (AFK): the others see it over the player's head. That is nobody touching the game
// for a while, or the game out of sight (another tab, a window behind others, a locked phone). The player
// stays in the outpost all the while, with the mark: only closing the game takes the character away.
const AFK_IDLE_MS = 120000;
const LOBBY_RETRY_MS = [20000, 60000, 180000, 300000];     // the live channel gave up: it is asked again after this long, then this, ...
const app = document.getElementById('app');
let running = null;                           // { stop() } once the game has started
let holdUi = null;                            // the running game's ui, for the shops' pictures held (below, in start)

function fatal(title, text, ...extra) {
    dropHold();              // (a loading screen held over the game would hide this one, and its button)
    fill(app, h('section', { class: 'screen fatal' }, h('h1', { class: 'title' }, title), h('p', { class: 'plain' }, text), ...extra));
}

/**
 * The game cannot start because the page and the server are on different versions. It puts itself
 * right without the player: a page that is behind loads the new one as soon as the host has it, and a
 * page that is ahead asks the server again every half minute.
 */
function waitForVersions(stale) {
    const again = async () => {
        try {
            if (!stale) { location.reload(); return; }
            const n = await newerBuild();
            if (n) { await loadAgain(n); return; }
        } catch { /* no connection: asked again */ }
        setTimeout(again, 30000);
    };
    // (a page that has just loaded itself again and is still behind waits before it tries once more)
    setTimeout(again, stale && !tried() ? 0 : 30000);
}


// (set when a newer tab took the game over: this one then never starts it, even if it was still starting)
let tabLost = false;

/** The game was opened again, in a newer tab of this browser or on another device (the server said so: js/ui/store.js
 *  `elsewhere`): this page stops, so the two cannot play on two copies of one game. Loaded again, it takes over. */
function takenOver(where) {
    if (tabLost) return;
    tabLost = true;
    if (running) running.stop();
    const tab = where === 'tab';
    fatal(tab ? 'Continued in another tab' : 'Continued on another device',
        tab ? 'DreamGravity is now open in a newer tab, and your game goes on there. This tab has stopped so the two cannot get in each other\'s way.'
            : 'Your game was opened on another device, and goes on there. This one has stopped so the two cannot get in each other\'s way.',
        button('Play here instead', () => location.reload(), { cls: 'btn--go' }));
}

async function boot() {
    await startLang();       // (the player's language, before any word is shown: js/lang/index.js)
    keepCssInStep();         // every looping animation on the one beat (js/ui/clock.js): fewer frames drawn
    // no right-click menu over the game (a misclick on a phone or a mouse should not pop it up); text boxes keep theirs
    document.addEventListener('contextmenu', (e) => { if (!e.target.closest?.('input, textarea, [contenteditable]')) e.preventDefault(); });
    // a newer tab took over (opening the game twice, or a sign-in link from an email)
    await claimTab(() => takenOver('tab'));
    keepLoading(app);        // (shown again for a moment between places: travel)
    if (!loadingStep(app, 1, 'Connecting')) fill(app, h('p', { class: 'boot' }, 'Connecting...'));
    await loadingPause();
    const retry = button('Try again', () => location.reload(), { cls: 'btn--go' });
    let backend;
    try {
        backend = await connectCloud();
    } catch (e) {
        fatal('No connection', `DreamGravity keeps your game on its server, so it needs a connection to start. (${e.message})`, retry);
        return;
    }
    // the copy this browser kept shows the game at once; without one, the first answer from the server does
    // (and the moves played on it that were still waiting to be sent: they go with the first request, js/ui/store.js)
    let save = null, waiting = [], lost = 0;
    // (a copy of an earlier save version is not shown: the server may give its cards other keys. Nor are the moves played
    // on it sent, which could then mean other cards: the player is told they were not kept)
    try {
        const cached = loadCache(backend.user().id);
        if (cached && cached.save.v === SAVE_VERSION) { save = migrate(cached.save); waiting = cached.queue; } else lost = cached?.queue.length || 0;
    } catch { /* an old copy: ask the server */ }
    loadingStep(app, 2, 'Fetching your game');
    await loadingPause();
    if (!save) {
        try {
            const first = await backend.play([]);
            syncClock(first.now);
            save = first.save;
        } catch (e) {
            if (e?.updating) {
                // (on the loading screen, not a bare one: the owner, 2026-12-30; it puts itself right under it)
                const title = e.stale ? 'The game was updated' : 'The game is being updated';
                if (!holdLoading(app, title, h('p', { class: 'loading-hold-text' }, e.message), retry)) fatal(title, e.message, retry);
                waitForVersions(e.stale);
            }
            else fatal('No connection', `The game's server could not be reached. (${e.message})`, retry);
            return;
        }
    }
    if (tabLost) return;                  // (another tab was opened while this one was starting: it has the game)
    loadingStep(app, 3, 'Ready');
    await loadingPause(3000);
    if (tabLost) return;
    start(save, backend, waiting, lost);
}

function start(save, backend, waiting = [], lost = 0) {
    // (nothing in the game is dragged and dropped: a press drawn across the world walks the hero, never picks up a picture)
    document.addEventListener('dragstart', (e) => e.preventDefault());
    keepStorage();
    const store = createStore(save, backend, waiting);
    stonePickFrom(() => pickOf(store.save).id);       // (the Fortune Stone's numbers on its card, by the pickaxe dug with: R16-9)
    // the money in the top bar: the coins (in the casino the chips held instead; the coins again at its cashier), a ">"
    // before them that opens every currency, and those the player ticked there (js/ui/purse.js)
    const purse = createPurse({ act: (op) => ui.act(op), level: () => xps.at('pxp'), luck: () => luckBtn });
    // the boosts running, each with the time it has left (bottom right, over the world)
    const boostBox = h('div', { class: 'boosts', hidden: true, role: 'status', 'aria-label': 'Boosts running' });
    const net = h('span', { class: 'net', hidden: true }, 'offline');
    // the player's own level: "LV 12" over a thin bar that fills towards the next one; a press shows what gives XP and what opens
    const levelN = h('span', { class: 'wallet-n' });
    const levelBar = h('span', { class: 'lvl-fill' });
    const levelBtn = h('button', { type: 'button', class: 'wallet wallet--btn lvl' }, levelN, h('span', { class: 'lvl-bar' }, levelBar));
    // (the place's XP in it, js/ui/xps.js; tapped: the player's level sheet)
    const xps = createXps({ level: levelBtn, n: levelN, fill: levelBar, open: () => showLevel(ui), redraw: () => header() });
    // the Luck level beside it (js/game/luck.js): a clover and the level over a thin green bar; a press opens its sheet
    const luckN = h('span', { class: 'wallet-n' });
    const luckBar = h('span', { class: 'lvl-fill' });
    const luckBtn = h('button', { type: 'button', class: 'wallet wallet--btn luckp', 'aria-label': 'Luck level', onClick: () => showLuck(ui, dateKey()) },
        icon('luck', ''), luckN, h('span', { class: 'lvl-bar' }, luckBar));
    // (each XP there but the player's own has a box to tick: a ticked one shows beside the level, in xpList.plates; Luck's
    // on the clover above, which is shown only when ticked)
    const xpList = createXpList({ button: levelBtn, act: (op) => ui.act(op), save: () => barSave(), own: { luck: luckBtn }, rows: () => {
        const bar = barSave();
        return [
            { key: 'pxp', pic: 'pxp', name: 'Player', info: playerLevelInfo(bar.player.xp), open: () => showLevel(ui) },
            ...((bar.fishing?.xp || 0) > 0 || isOpen(bar, 'lake') ? [{ key: 'fish', pic: 'fxp', name: 'Fishing', info: masteryInfo(bar.fishing?.xp || 0) }] : []),
            ...(featureOn('mountains') && ((bar.mining?.xp || 0) > 0 || isOpen(bar, 'mountains')) ? [{ key: 'mine', pic: 'mxp', name: 'Mining', info: miningInfo(bar.mining?.xp || 0) }] : []),
            ...(luckOff() ? [] : [{ key: 'luck', pic: 'luck', name: 'Luck', info: luckLevelInfo(luckXp(bar)), open: () => showLuck(ui, dateKey()) }]),
        ];
    } });
    const overlays = h('div', { class: 'overlays' });
    const toasts = h('div', { class: 'toasts', role: 'status', 'aria-live': 'polite' });
    // in the Deep: a button straight out of the Cave (to the Outpost, at the Cave's mouth), no walk back up
    const leaveBtn = h('button', { type: 'button', class: 'leave-btn', hidden: true, 'aria-label': 'Leave the Cave', title: 'Leave the Cave',
        onClick: () => { if (cave.fighting) { ui.toast('Finish the fight first.'); return; } travel(HOME); } }, icon('compass-arrow', ''));
    const banners = h('div', { class: 'banners' });           // big news at the top of the screen (a boss out)
    const updateNote = createUpdateNotice();                   // (and the next update's day and time, when the owner set one)
    const bannerTop = h('div', { class: 'banners banners--note' }, updateNote.el);
    const layers = [];                        // the sheets lying over everything, the top one last: { close, dismissable }
    let current = null;                       // the screen in the open menu: { el, onTick?, onSync?, inPlace?, unmount? } (inPlace: its own moves update it too)
    let shown = null;                         // the place whose menu is open

    // ---- the menu a place opens: a framed sheet over the world
    const placeTitle = h('h1', { class: 'placehead-title', id: 'place-title' });
    const placeIcon = pix('', '', 'placehead-icon');
    const placeBody = h('div', { class: 'placebody' });
    const placeClose = button('Back', () => closePlace(), { cls: 'place-close' });
    const placePanel = h('section', { class: 'placepanel', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'place-title' },
        h('header', { class: 'placehead' }, placeIcon, placeTitle, placeClose), placeBody);
    const placeWrap = h('div', { class: 'placewrap', hidden: true }, placePanel);
    outsideTap(placeWrap, () => closePlace());

    // the chips the top bar shows while a casino game is played: what they were (the server's answer, come
    // before the ball lands, must not give the result away); null: the chips held now
    let walletHeld = null;
    let walletHold = 0;                       // (the hold now: each game's release lets go of its own only, never the next game's)
    let frozen = null, freezes = 0, thaw = 0;         // (the top bar's money and XP kept as they were, while a fight plays: ui.holdFloats)
    const ui = {
        store,
        cloud: backend,
        /** Keeps the top bar's chips at `n` while a game is played, until releaseWallet(). @returns the hold, for releaseWallet */
        holdWallet(n) { walletHeld = n; header(); return ++walletHold; },
        /**
         * The top bar keeps showing the money and XP of now till releaseFloats() (a fight: till the creature falls): then
         * they change, and what was got floats up under them. (At most 30 s: a fight never told of lets them go by itself.)
         */
        holdFloats() {
            if (!freezes++) frozen = { coins: store.save.coins, dust: store.save.dust, xp: store.save.player.xp, chips: store.save.casino?.chips, flakes: store.save.event?.flakes, packs: { ...store.save.packs } };
            clearTimeout(thaw);
            thaw = setTimeout(() => { freezes = 1; ui.releaseFloats(); }, 30000);
        },
        releaseFloats() {
            if (!freezes || --freezes) return;
            clearTimeout(thaw);
            frozen = null;
            header();
            levelled();
        },
        /** Lets the top bar's chips go (`hold`: holdWallet's; an older one, a game left before its end, does nothing). */
        releaseWallet(hold) { if (walletHeld === null || (hold !== undefined && hold !== walletHold)) return; walletHeld = null; header(); },
        /** The address, in parts: [''] is the world, ['chest', 'squad'] a place's menu and what it shows. */
        get route() { return location.hash.replace(/^#\/?/, '').split('/'); },
        /**
         * Opens a place's menu, or another view of the one that is open. A menu is always exactly one
         * step above the world in the browser's history, however many menus and tabs were gone through,
         * so the browser's Back button always returns to the world.
         */
        go(path) {
            if (!path) { closePlace(); return; }
            const url = `#/${path}`;
            if (location.hash !== url) {
                if (shown) history.replaceState(history.state, '', url);
                else history.pushState({ menu: true }, '', url);
            }
            render();
        },
        refresh: () => render(),
        get busy() { return overlays.childElementCount > 0; },
        /** The other players: { state: 'on' | 'joining' | 'off', why, others } */
        get lobby() { return lobby.status; },
        /** The place the player walks around in ('outpost' or 'plaza'), and going to another. */
        get scene() { return sceneId; },
        travel: (id) => travel(id),

        /** A message for a few seconds. The same one again while it shows counts up on it (x2, x3...) instead of piling up.
         *  `text`: words, or pieces for h() (a picture and words: [icon, ' A treasure! ...'], their words translated by h()). */
        toast(text) {
            const words = typeof text === 'string' ? tr(text) : null;     // (the rules' messages are English: js/lang/index.js)
            const key = words ?? [].concat(text).map((k) => (typeof k === 'string' ? k : k?.textContent ?? '')).join('');
            const same = [...toasts.children].find((el) => el.dataset.text === key);
            if (same) {
                same.dataset.n = String(Number(same.dataset.n) + 1);
                same.querySelector('.toast-n').textContent = ` x${same.dataset.n}`;
                clearTimeout(same.timer);
                same.timer = setTimeout(() => same.remove(), 3200);
                return;
            }
            const el = h('div', { class: 'toast', data: { text: key, n: '1' } }, words !== null ? document.createTextNode(words) : text, h('b', { class: 'toast-n' }));
            toasts.append(el);
            el.timer = setTimeout(() => el.remove(), 3200);
        },

        /**
         * A move only the server can make (new cards, starting or ending a battle): waits for its
         * answer. @returns the move's result, or null with a message for the player
         */
        async ask(op) {
            try {
                const [r] = await store.request([op]);
                if (r?.error) { ui.toast(r.error); return null; }
                if (r?.result) shout(op, r.result);
                return r?.result ?? null;
            } catch (e) {
                ui.toast(e?.updating ? e.message : `That needs the server: ${e.message}`);
                return null;
            }
        },

        /** Several such moves in one request (packs opened at once). @returns each one's result, or null; the first refusal as a toast */
        async askMany(ops) {
            try {
                const rs = await store.request(ops);
                const out = ops.map((op, i) => { const r = rs?.[i]; if (r?.result) shout(op, r.result); return r?.result ?? null; });
                const no = rs?.find((r) => r?.error);
                if (no) ui.toast(no.error);
                return out;
            } catch (e) {
                ui.toast(e?.updating ? e.message : `That needs the server: ${e.message}`);
                return null;
            }
        },

        /** Runs an op; shows the reason as a toast when it is refused. @returns the result, or null */
        act(op) {
            const r = store.dispatch(op);
            if (r.error) { ui.toast(r.error); return null; }
            return r;
        },

        /** Shows a sheet over everything. @returns a function that closes it */
        modal(content, { cls = '', dismissable = true, onClose = null } = {}) {
            const sheet = h('div', { class: `sheet ${cls}`.trim(), role: 'dialog', 'aria-modal': 'true' }, content);
            const wrap = h('div', { class: 'overlay' }, sheet);
            const layer = { dismissable, close: () => close() };
            const close = () => {
                if (!wrap.isConnected) return;
                wrap.remove();
                layers.splice(layers.indexOf(layer), 1);
                document.removeEventListener('keydown', onKey);
                if (onClose) onClose();
                if (!ui.busy) render();
            };
            const onKey = (e) => { if (e.key === 'Escape' && dismissable && overlays.lastElementChild === wrap) close(); };
            if (dismissable) outsideTap(wrap, () => close());
            document.addEventListener('keydown', onKey);
            overlays.append(wrap);
            layers.push(layer);
            world.setActive(false);
            // (a sheet's first button may be its last thing, Close under a long sheet: it is not scrolled to, the sheet opens at its top)
            const first = sheet.querySelector('[autofocus]');
            if (first) first.focus(); else sheet.querySelector('button')?.focus({ preventScroll: true });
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

    // ---- the world: walking to a place opens its menu
    let sceneId = HOME;                       // the place the player walks around in: the outpost, the Plaza or the Library's inside
    let trade = null;                         // (a live trade with another player here, js/ui/livetrade.js: made with the lobby, below)
    // the page loaded anew (an update, or a reload): the player goes on where they were (the place, the spot, fishing)
    const kept = takeKept();
    // (only to a place this game has opened: signed out in a shop, a new guest game starts outside)
    const goOn = kept && SCENES[kept.scene] && Array.isArray(kept.xy) && sceneOpen(save, kept.scene) ? kept : null;
    if (goOn) sceneId = goOn.scene;
    // (a room that is open by what the server says, not yet heard as the page opens: the town hall standing, Giant's
    // Hollow switched on. The page opens outside, and goes there at the server's first answer, if it says the room is
    // open and the player has not gone anywhere nor opened anything meanwhile: goOnLater, below)
    let goLater = kept && SCENES[kept.scene] && Array.isArray(kept.xy) && !goOn ? kept : null;
    let visited = null;                       // the place last walked up to (a walk-in room's bench: its panel)
    /** What others see of the player (profileOf), and the badge they wear by their name (js/ui/badges.js). */
    const meNow = () => ({ ...profileOf(store.save, now()), badge: wornBadge(store.save) });
    const makeWorld = (from = null, at = null) => createWorld({
        // (somebody who came through a door stands at that door, not where the others start)
        scene: { ...SCENES[sceneId], spawn: at || arrival(SCENES[sceneId], from) },
        // a place that is not built yet can be walked to, and says it is closed; a door leads to another place to walk around in
        onVisit: (id, at) => {
            visited = id;
            const p = SCENES[sceneId].places[id];
            const shutNow = offSwitch(id) || (p?.to && offSwitch(p.to));                 // (switched off for a while by the owner)
            if (shutNow) ui.toast(offWords(shutNow));
            else if (p?.soon || !featureOn(id) || (p?.to === 'hollow' && !featureOn('giant'))) ui.toast(`${p.name}: closed for now.`);       // (or switched off while it is built: js/data/features.js; Giant's Hollow with its Giant)
            else if (!isOpen(store.save, id)) ui.toast(`${p.name}: opens at level ${unlockLevel(id)}.`);
            else if (id === 'nightshop' && !isNight(now())) ui.toast(`Night market: opens at night, at ${clockAt(nightTurn(now()))} (in ${duration(nightTurn(now()) - now())}).`);
            else if (p?.to) {                                     // (a menu's sparkle goes when it opens: render)
                firstVisit(id);
                // (and the way back, come in by: no sparkle on the stairs one has just come up)
                const back = Object.entries(SCENES[p.to]?.places || {}).find(([, q]) => q.to === sceneId)?.[0];
                if (back) firstVisit(back);
                travel(p.to);
            }
            else if (id === 'rod' && sceneId === 'lake') { firstVisit(id); lakeFish.start(at, true); }      // (fishing is done on the pier, not in a menu; at the spot walked to, the float out at once)
            else if (id === 'trips' && backNow(store.save)) { firstVisit(id); collectBack(ui); }     // (the signpost's '!': what came back collected there and then)
            else if (id === 'dam' && sceneId === 'river') { firstVisit(id); riverThings.dam(); }     // (the beavers helped there and then: no menu)
            else if (id === 'basket' && sceneId === 'river') { firstVisit(id); riverThings.basket(); }   // (the otters' catches taken there and then)
            else if (isRiverUp(id) && sceneId === 'river') { firstVisit(id); riverUpMenu(ui, id); }     // (the campfire's and the shed's upgrades: a small menu)
            else if (CLOTHES_ROOMS.includes(sceneId) && clothes.visit(id)) { if (!isStand(id) || hasNote(id)) firstVisit(id); }     // (the clothes shop: tried on and paid there and then, no menu)
            else if (PETSHOP_ROOMS.includes(sceneId) && petShop.visit(id)) { if (!isPetThing(id) || hasNote(id)) firstVisit(id); }    // (the pet shop: the same)
            else if (SMITHY_ROOMS.includes(sceneId) && smithy.visit(id)) { if (!isSmithThing(id) || hasNote(id)) firstVisit(id); }    // (the blacksmith: the same)
            else if (MAGIC_ROOMS.includes(sceneId) && magic.visit(id)) { if (!isMagicThing(id) || hasNote(id)) firstVisit(id); }      // (the Magic shop's tables: the same)
            else if (JEWELER_ROOMS.includes(sceneId) && jeweler.visit(id)) { if (!isJewelThing(id) || hasNote(id)) firstVisit(id); }  // (the jeweler: the same)
            else if (MUSEUM_ROOMS.includes(sceneId) && museum.visit(id)) { if (!isMuseumThing(id) || hasNote(id)) firstVisit(id); }  // (the museum: the same)
            else ui.go(id);
            if (pointed?.id === id) unpoint();
        },
        onFenced: () => ui.toast('Finish the fight first.'),
        onGo: (x, y, run) => lobby.go(x, y, run, heroPace(store.save)),       // (how fast: the Swift Boots worn, js/ui/boots.js)
        // in an event, a tap on another player throws a snowball at them (once a second at most)
        onPlayer: (key) => {
            if (!eventAt(now())) return false;
            if (lobby.snow(key)) world.throwBall('me', key);
            return true;
        },
        // a right click on a player (a long press): their menu, with their profile
        onMenu: (key, x, y) => {
            const other = key === 'me' ? null : lobby.players.find((p) => p.key === key);
            if (key !== 'me' && !other) return;
            const name = other ? other.name : profileOf(store.save, now()).name;
            // (to another player: a wave or a heart, over this player's head for everybody here; as often as any moment, lobby.js SAY_GAP)
            const greet = (what) => ({ label: what === 'wave' ? t('Wave', null, 'greet') : 'Heart', pic: `assets/icon/${what}.png`, run: () => { if (lobby.say(what)) world.showMoment('me', what); } });
            // (and a trade with them, from the level trading opens at: shut till then, the level said; not while the
            // owner has trading switched off)
            const why = trade ? trade.cant() : 'off';
            const trading = why === 'off' ? [] : [{ label: 'Trade', pic: 'assets/icon/trade.png', run: () => trade.ask(key),
                ...(why === 'level' ? { off: true, note: `LV ${unlockLevel('swap')}` } : {}) }];
            openMenu(x, y, [{ label: 'Profile', run: () => {
                if (other) openProfile(ui, name, () => lobby.profile(key), { room: other.room ?? sceneId, afk: other.afk });
                // (one's own: a badge of theirs tapped is worn by their name, js/ui/badges.js)
                else openProfile(ui, name, () => cleanSheet(sheetOf(store.save)), { room: sceneId, afk: false }, { wear: (id) => !!ui.act({ type: 'wearBadge', badge: id }) });
            } }, ...(other ? [...trading, greet('wave'), greet('heart')] : [])], name, '', { asIs: true });      // (its head: the player's name)
        },
        snow: SEASON === 'winter' && outdoors(),          // (no snow falls indoors)
        night: outdoors() && isNight(now()),
        me: meNow(),
        onAnimal: () => petCare.tap(),
        onAnimalMenu: (x, y) => petCare.menu(x, y),
        pace: () => heroPace(store.save),
    });
    dressBuilt();                             // (the town's buildings standing, as the server said them so far: js/ui/townbuilt.js)
    let world = makeWorld(null, goOn?.xy && clearOf(sceneId, goOn.xy));
    // night falls and day comes on the maps outdoors (js/game/night.js: the same hours for everybody); the
    // world map, the Plaza's night market and its place's words go with it
    function outdoors() { return !INDOORS.includes(sceneId); }
    let nightWas = isNight(now());
    document.body.classList.toggle('is-night', nightWas);
    setInterval(() => {
        const on = isNight(now());
        world.setNight(outdoors() && on);
        if (on === nightWas) return;
        nightWas = on;
        document.body.classList.toggle('is-night', on);
        forage.redraw();                     // (the fireflies over the Plaza: js/ui/forage.js)
        nightThings.refresh();               // (moonleaf, moths, shooting stars: js/ui/nightlife.js)
        forest.night?.();
        ui.toast(on ? 'Night falls. The night market is open in the Plaza.' : 'Day breaks. The night market has closed.');
        outpost();
    }, TEST ? 1000 : 15 * 1000);
    // The season changed while the game was open (or the device's clock had another day when the page loaded, before
    // the server set it right): the world is dressed for it (js/ui/scenes.js SEASON is read once) by loading the page
    // again, going on where the player stood, once no menu, window or line being written is open. (Not in the
    // walk-through: it moves its clock on by hours and days.)
    // (once for a season: a page loaded again that is still dressed for the other one does not go round in circles)
    let reseason = false;
    setInterval(() => {
        const season = seasonAt(now());
        if (TEST || reseason || stopped || tabLost || !clockSynced() || season === SEASON || shown || cave.fighting || reloadBusy()) return;
        reseason = true;
        try { if (sessionStorage.getItem(RESEASON_KEY) === season) return; sessionStorage.setItem(RESEASON_KEY, season); } catch { return; }
        // (the mine's hits waiting go first: their finds were told already)
        mine.flush().catch(() => {}).then(() => store.sync()).catch(() => {}).finally(() => location.reload());       // (where the player stood is kept on the way out: pagehide)
    }, 15 * 1000);
    /**
     * Goes to another place: the world is drawn anew, and the others are told where this player now is.
     * Not while a fight in the Cave or the Deep is played: its panel is drawn on this world, and would go with it.
     * `anew`: the place the player is in, drawn again where they stand (a town building put up: builtAnew, below).
     * `at`: where the player stands there (else at the way in they came by).
     * @returns whether the player went (or was there already)
     */
    function travel(id, anew = false, at = null) {
        if (!SCENES[id]) return false;
        if (id !== sceneId && cave.fighting) { ui.toast('Finish the fight first.'); return false; }
        if (id !== sceneId) goLater = null;           // (gone somewhere: not taken back to where the page was loaded)
        if (id !== sceneId || anew) {
            if (!anew) trade?.moved();                // (a trade ends with the place: js/ui/livetrade.js)
            if (!anew && !doorStep(sceneId, id)) travelCover(id);   // (the loading screen for a second, the new place drawn under it, but not through a shop's door: js/ui/loading.js)
            const old = world;
            const from = sceneId;
            sceneId = id;
            closeMenu();
            old.stop();
            world = anew ? makeWorld(null, clearOf(id, [old.hero.x, old.hero.y])) : makeWorld(from, at);
            old.el.replaceWith(world.el);
            world.setAway(lobby.away);
            lobby.setRoom(id, world.hero.x, world.hero.y);
            online.draw();
            forest.setHere(id === 'forest');
            giant.setHere();
            cave.setHere(id);
            leaveBtn.hidden = id !== 'deep';
            clothes.setHere(CLOTHES_ROOMS.includes(id));
            petShop.setHere(PETSHOP_ROOMS.includes(id));
            smithy.setHere(SMITHY_ROOMS.includes(id));
            magic.setHere(MAGIC_ROOMS.includes(id));
            jeweler.setHere(JEWELER_ROOMS.includes(id));
            museum.setHere(MUSEUM_ROOMS.includes(id));
            lakeFish.setHere(id === 'lake');
            lakeLife.setHere(id === 'lake');
            riverLife.setHere(id === 'river');
            riverFish.setHere(id === 'river');
            riverThings.setHere(id === 'river');
            mine.setHere(floorOfScene(id));        // (the mine's floor the player is on: 0, not in the mine)
            gifts.setScene(id);
            forage.setScene(id);
            nightThings.setScene(id);
            town.setHere(id);                     // (the Plaza's lot, or the board in the town hall)
            merchants.setScene(id);
            folk.setScene(id);
            world.setPlayers(lobby.players);
            lakeFish.setOthers(lobby.players);
            riverFish.setOthers(lobby.players);
            outpost();
            unpoint();
            header();                         // (the top bar's XP is the place's)
        }
        if (!anew) closePlace();
        if (!shown) render();
        return true;
    }
    // The town's buildings standing changed (the server said so: js/ui/store.js): the maps they stand in are dressed
    // anew, and the one the player is in is drawn again where they stand, once no window is open nor a fight on.
    let rebuild = null, rebuildTimer = 0;
    function builtAnew() {
        if (dressBuilt().includes(sceneId)) rebuild = sceneId;
        const out = !sceneOpen(store.save, sceneId) && sceneId === 'townhall';      // (the town hall taken down with the player in it)
        if (out) rebuild = sceneId;
        clearTimeout(rebuildTimer);
        town.refresh();                               // (the projects posted on the board in the town hall move up)
        if (rebuild !== sceneId) { rebuild = null; return; }
        if (shown || cave.fighting || ui.busy) { rebuildTimer = setTimeout(builtAnew, 2000); return; }
        rebuild = null;
        if (out) { travel('plaza'); return; }
        travel(sceneId, true);
        town.refresh();                               // (the lot as it stands, on the world drawn anew)
    }

    // ---- the other players. They are only ever drawn: nothing they send touches this game (js/ui/lobby.js).
    // The player is in the outpost's live channel for as long as the game is open, on screen or not.
    let stopped = false;
    let lobbyTries = 0;
    let lobbyRetry = 0;                       // a timer: the channel gave up and is asked again
    let build = null;
    // the rod that fishes by itself, while the player stays at the Lake's fishing spot (js/ui/waterfish.js);
    // the others see the rod in their hands while they fish (`rod` in what the lobby says of the player)
    ui.autoFish = autoFishing({ ui, store, tell: (r) => lakeFish.tell(r) || riverFish.tell(r) });
    cardMenu(ui);
    // (a shop's change while the game is still starting in it waits: what it would refresh is not made yet, and is drawn below)
    let started = false;
    const shopChanged = () => { if (started) world.update(placesNow()); };
    const clothes = createClothes({ ui, store, world: () => world, onChange: shopChanged });
    const petCare = createPetCare({ ui, store, world: () => world, dressed: () => dressed(), trial: () => petShop.trial });
    // a material or fish pictured in a shop's panel (what a recipe, a polish or an upgrade takes): a right click, or a finger
    // held on it, shows its card (the listeners once, on the page; the game they open in is the one running)
    if (!holdUi) onHoldWithin(document.body, '.tailor img[src*="assets/art/"]', (e, el) => {
        const id = /assets\/art\/([a-z0-9_]+)\.png/.exec(el.getAttribute('src'))?.[1];
        if (id && CARDS[id] && isStack(id)) openCard(holdUi, id);
    });
    holdUi = ui;
    const petShop = createPetShop({ ui, store, world: () => world, onChange: shopChanged });
    const smithy = createSmithy({ ui, store, world: () => world, onChange: shopChanged });
    const magic = createMagic({ ui, store, world: () => world, onChange: shopChanged });
    const jeweler = createJeweler({ ui, store, world: () => world, onChange: shopChanged });
    const museum = createMuseum({ ui, store, world: () => world, onChange: shopChanged });
    const lakeFish = createFishing({ ui, store, world: () => world, water: 'lake', onFish: () => lobby.refresh() });
    const riverFish = createFishing({ ui, store, world: () => world, water: 'river', onFish: () => lobby.refresh() });
    let chat = null;                          // (made just below: it speaks through the lobby)
    let online = null;                        // (made with the chat, below)
    let giant = null;                         // (the Giant, js/ui/giant.js: made with the notices, below)
    const lobby = createLobby({
        key: publicKey(backend.user().id, randomSeed()),
        seat: seatTag(backend.user().id),          // (an older opening of this account, left away somewhere, is no second character)
        seatClock: now,
        me: () => ({ ...meNow(), pet: forest?.pet || null, rod: lakeFish.on || riverFish.on ? rodOf(store.save).id : null }),
        sheet: () => sheetOf(store.save),          // (what this player's profile shows another who asks)
        at: [world.hero.x, world.hero.y],
        size: WORLD_SIZE,
        open: (handlers) => (backend.lobby ? backend.lobby(handlers) : null),
        onMoment: (key, what) => world.showMoment(key, what),
        onFight: (key, f) => forest?.onFight(key, f),
        onBoss: (beaten) => { forest?.onBoss(); if (beaten) bossNote?.look(); },
        onGiant: (fell, k) => giant?.onLobby(fell, lobby.players.find((p) => p.key === k)?.name || null),
        onGift: (k, g) => gifts?.onGift(k, g),
        onShake: (k, g) => forage?.onShake(k, g),
        onDig: (k, c) => mine?.onDig(c),
        onSnow: (from, to) => world.throwBall(from, to),
        onTrade: (from, m) => trade?.heard(from, m),
        onChat: (from, m) => chat?.heard(from, m),
        onBuild: (n) => build?.hint(n),          // (presence may come before the watcher below is made)
        onChange() {
            online?.draw();
            world.setPlayers(lobby.players);
            lakeFish.setOthers(lobby.players);
            riverFish.setOthers(lobby.players);
            const { state } = lobby.status;
            if (state === 'on') lobbyTries = 0;
            else if (state === 'off' && backend.lobby && !stopped && !lobbyRetry) {
                // no connection, or the server said no: ask again, later each time (out of sight too)
                lobbyRetry = setTimeout(() => { lobbyRetry = 0; enter(); }, LOBBY_RETRY_MS[Math.min(lobbyTries++, LOBBY_RETRY_MS.length - 1)]);
            }
            if (current?.onLobby) current.onLobby();
            chat?.refresh();
            trade?.onLobby();
        },
    });
    // ---- trading with another player here, live (js/ui/livetrade.js): a right click on them, then one window for both
    trade = createLiveTrade({ ui, store, lobby, now });
    ui.trade = trade;
    // the chat, at the bottom left (js/ui/chat.js): everybody online hears it
    chat = createChat({ lobby, world: () => world, me: meNow, twoTabs: () => store.save.settings?.chat === 'two' });
    // ---- who is online, and where (js/ui/online.js)
    online = createOnline({ lobby, me: () => profileOf(store.save, now()), here: () => sceneId, save: () => store.save, go: (id) => { if (sceneOpen(store.save, id)) travel(id); },
        profile: (p) => openProfile(ui, p.name, () => lobby.profile(p.key), { room: p.room, afk: p.afk }), allowed: () => !!backend.user() && !backend.user().guest });
    const quest = createQuest({ ui, store, scene: () => sceneId });
    // A place shown to walk to (the mill's Workshop button): the window shut, the tutorial's red arrow over the place
    // in this scene, till the player goes in (or a minute passes, or they leave the scene)
    let pointed = null;
    const unpoint = () => { if (pointed) { pointed.off(); clearTimeout(pointed.timer); pointed = null; } };
    ui.pointAt = (id) => {
        const p = SCENES[sceneId].places[id];
        if (!p?.label || !world) { ui.go(id); return; }
        ui.go('');
        unpoint();
        const off = world.pin([p.label[0], p.label[1] - 26], h('span', { class: 'guide-arrow', 'aria-hidden': 'true' }, h('i')));
        pointed = { id, off, scene: sceneId, timer: setTimeout(unpoint, 60000) };
    };
    function enter() {
        if (!stopped) lobby.join();
    }

    // ---- the Forest: its wild creatures and fights (js/ui/forest.js), and the creature walking behind the player
    const forest = createForest({ ui, world: () => world, lobby, onBeaten: (id) => bossNote.beaten(id), more: () => giant?.creatures() || [], onMore: (key) => giant?.onTap(key) });
    // ---- the Cave's inside: the monsters waiting, and every battle of the Cave played on its arena (js/ui/cave.js)
    const cave = createCave({ store, ui, world: () => world, scene: () => sceneId, travel: (id) => travel(id), lobby });
    ui.fight = (op) => cave.start(op);
    // a boss out in the Forest: told to the player wherever they are
    // the fish and the frog at the Lake, for the eye only
    const lakeLife = createLakeLife({ world: () => world });
    lakeLife.setHere(sceneId === 'lake');
    clothes.setHere(CLOTHES_ROOMS.includes(sceneId));
    petShop.setHere(PETSHOP_ROOMS.includes(sceneId));
    smithy.setHere(SMITHY_ROOMS.includes(sceneId));
    magic.setHere(MAGIC_ROOMS.includes(sceneId));
    jeweler.setHere(JEWELER_ROOMS.includes(sceneId));
    museum.setHere(MUSEUM_ROOMS.includes(sceneId));
    // the River's water running by, for the eye only
    const riverLife = createRiverLife({ world: () => world });
    riverLife.setHere(sceneId === 'river');
    // the River's own: the fish run leaping, a bottle drifting by, the otters, the dig spot
    // ---- the shared checks of a map (sparkles, gifts, otters): one call a minute, while the game is looked at (js/ui/looks.js)
    const looks = createLooks(store);
    const riverThings = createRiverThings({ ui, store, world: () => world, lobby, looks });
    const mine = createMine({ ui, store, world: () => world, lobby });
    // ---- the town's lot on the Plaza: the week's shared project, as far as it got (js/ui/town.js)
    const town = createTown({ ui, store, world: () => world, looks });
    const bingo = createBingo({ ui, store, looks });         // (the town hall's bingo: a square done and a line paid told)
    bingo.check();
    // ---- the notices still running, kept in one place (js/ui/inbox.js)
    const inbox = createInbox({ go: (id) => travel(id), onOpen: () => ui.feedback?.show(false) });
    // ---- the Giant in the Forest, or in its Hollow (js/ui/giant.js): its bar there and on the world map, a notice while swings are left
    giant = createGiant({ ui, world: () => world, lobby, scene: () => sceneId, redraw: () => forest.redraw(), inbox });
    ui.giant = giant;
    const bossNote = bossNotice({ store, open: () => isOpen(store.save, 'forest'), here: () => sceneId === 'forest', go: () => travel('forest'), el: banners, onNote: inbox.add, onGone: inbox.drop,
        onFind: (f) => chat.news({ name: f.name, id: f.card, n: f.n, water: CARDS[f.card].source === 'water' }) });
    // ---- the owner's polls, in the mailbox (js/ui/polls.js)
    ui.polls = createPolls({ store, pic: MAIL_PIC, onNote: inbox.add, onGone: inbox.drop, onRead: () => outpost(), onChange: () => { outpost(); if (shown === 'mail') ui.refresh(); } });
    // ---- the post box's offers (a trade is made of one): those still waiting lie in the mailbox (js/ui/swaps.js)
    ui.swaps = createSwaps({ ui, store, pic: MAIL_PIC, onNote: inbox.add, onGone: inbox.drop, onRead: () => outpost(), onChange: () => { outpost(); if (shown === 'mail') ui.refresh(); } });
    // ---- messages to the owner, from the button under the bell; the answers in the mailbox (js/ui/feedback.js)
    ui.feedback = createFeedback({ ui, store, pic: MAIL_PIC, place: () => [sceneId, ui.route[0]].filter(Boolean).join(' / '), onNote: inbox.add, onGone: inbox.drop,
        onRead: () => outpost(), onChange: () => { outpost(); if (shown === 'mail') ui.refresh(); }, onOpen: () => inbox.close() });
    /** This player found a treasure (fished up, or shaken out: js/ui/forage.js): a line in the chat. */
    /** This player's shake finds, when the settings send them to the chat (js/ui/forage.js). */
    ui.chatFound = (cards, more, verb) => chat.found(cards, more, verb);
    ui.xpComing = (k, n) => xps.coming(k, n);           // (XP the page knows is coming: js/ui/mine.js, a rock broken)
    ui.xpBack = (k, n) => xps.back(k, n);               // (and that will not come after all: somebody broke it first)
    ui.foundTreasure = (card) => chat.news({ name: profileOf(store.save, now()).name, id: card.id, n: card.n, water: CARDS[card.id].source === 'water', mine: true });
    // ---- the event's gifts lying about (js/ui/gifts.js)
    const gifts = createGifts({ ui, world: () => world, lobby, looks });
    // ---- trees, bushes and stones to shake (js/ui/forage.js)
    const forage = createForage({ ui, world: () => world, lobby, looks });
    // ---- night life's own: moonleaf in the Forest, moths round the lamps, shooting stars (js/ui/nightlife.js)
    const nightThings = createNightLife({ ui, world: () => world });
    // ---- the travelling merchant, when one is about (js/ui/merchants.js)
    const merchants = createMerchants({ ui, world: () => world, scene: () => sceneId, travel: (id) => travel(id), el: banners, onNote: inbox.add, onGone: inbox.drop });
    const townNews = builtNews({ el: banners, onNote: inbox.add });          // (a town building built: a gold banner, once)
    ui.merchant = () => merchants.now;
    // ---- the townsfolk walking about the maps, some with a job for the player (js/ui/folk.js)
    const folk = createFolk({ ui, world: () => world, gifts: () => gifts.lying() });
    ui.placesNow = () => placesNow(false);             // (how each place stands, with the mailbox's questions: the world map's marks)
    let petShown = null;
    function forestNow() {
        forest.update();
        if (forest.pet !== petShown) { petShown = forest.pet; lobby.refresh(); }
    }

    // ---- away from the game: nobody has touched it for a while, or it is out of sight
    let touchedAt = performance.now();
    function setAway(on) {
        if (lobby.away === on) return;
        lobby.setAway(on);
        world.setAway(on);
        setLooksAway(on);                 // (the checks that only keep the screen fresh wait meanwhile: js/ui/looks.js)
    }
    const here = () => { touchedAt = performance.now(); if (!document.hidden) setAway(false); };
    for (const type of ['pointerdown', 'pointermove', 'keydown', 'wheel']) window.addEventListener(type, here, { passive: true, capture: true });
    const checkAway = () => { if (!stopped && (document.hidden || performance.now() - touchedAt >= AFK_IDLE_MS)) setAway(true); };

    /** A big moment is shown over the player's head on everybody else's screen. */
    function shout(op, result) {
        if (op.type === 'openPack') lobby.say(result.cards?.some((c) => gotCard(store.save, c) && isPerfect(gotCard(store.save, c))) ? 'perfect' : 'pack');
        else if (op.type === 'finishBattle' && result.won && result.firstClear && stageInfo(result.stage).boss) lobby.say('boss');
        // a catch at the Lake (reeled in, or the rod fishing by itself): a fish, a treasure, or a pack
        else if ((op.type === 'fishReel' || op.type === 'fishAuto') && result.caught) {
            const card = result.cards?.[0] ? gotCard(store.save, result.cards[0]) : null;
            lobby.say(card && CARDS[card.id]?.kind === 'treasure' ? 'treasure' : result.pack && !card ? 'pack' : 'fish');
            if (card && CARDS[card.id]?.kind === 'treasure') ui.foundTreasure(card);
        }
    }

    /** The player's name or cloak changed (by choice, or because the server put the game back in step). */
    let wearing = JSON.stringify(meNow());
    function dressed() {
        const mine = meNow();
        if (JSON.stringify(mine) === wearing) return;
        wearing = JSON.stringify(mine);
        world.setMe(petShop.over(clothes.over(mine)));
        lobby.refresh();
    }

    // a phone's narrow top bar: coins and snowflakes as short counts (5.0K), so the version keeps its room
    const NARROW = typeof matchMedia === 'function' ? matchMedia('(max-width: 440px)') : null;
    NARROW?.addEventListener('change', () => header());
    /** The save as the top bar shows it: its money and XP as they were when a fight began, while it plays (ui.holdFloats). */
    function barSave() {
        const s = store.save;
        if (!frozen) return s;
        return { ...s, coins: frozen.coins, dust: frozen.dust, player: { ...s.player, xp: frozen.xp }, packs: frozen.packs,
            casino: s.casino && { ...s.casino, chips: frozen.chips ?? s.casino.chips }, event: s.event && { ...s.event, flakes: frozen.flakes ?? s.event.flakes } };
    }
    function header() {
        const bar = barSave();
        const lv = playerLevelInfo(bar.player.xp);
        // (the XP of the place: Fishing at the water, Mining at the mountain, the player's own elsewhere)
        const here = sceneId === 'lake' || sceneId === 'river' ? 'fish' : sceneId === 'mountains' || floorOfScene(sceneId) ? 'mine' : 'pxp';
        xps.refresh({ save: bar, player: lv, here });
        const lk = luckLevelInfo(luckXp(bar));
        luckBtn.hidden = luckOff();
        luckN.textContent = num(lk.level);
        luckBar.style.width = `${Math.floor(lk.into * 100 / lk.need)}%`;
        luckBtn.title = tr(`Luck ${num(lk.level)}: ${num(lk.into)} of ${num(lk.need)} XP to ${num(lk.level + 1)}`);
        xpList.refresh(here);                                       // (not the XP the level box shows here: not twice)
        // (on a phone the bar is narrow: a short count, the whole number on a press-and-hold / hover)
        const narrow = NARROW?.matches;
        const chipsShown = (sceneId === 'casino' || sceneId === 'casinoup') && ui.route[0] !== 'cashier';
        const money = chipsShown ? (walletHeld ?? bar.casino.chips) : bar.coins;
        const ev = eventAt(now());
        purse.refresh({ save: bar, narrow, chipsShown, held: walletHeld !== null, money, event: ev ? { name: ev.currency } : null,
            flakes: ev && bar.event?.id === ev.id ? bar.event.flakes : 0 });
        boosts();
        quest.refresh();
        net.hidden = store.online;
        // (the page and the server are brought up to date one after the other: in between, that is not "offline")
        setText(net, store.stale ? 'reload' : store.updating ? 'updating' : 'offline');
        net.title = tr(store.updating || 'The server cannot be reached. Your moves are kept and sent when it can.');
        versionHold();
    }
    // The page and the server on different versions while playing: nothing can be played (the server takes no move), so
    // the loading screen is held over the game, saying so, till they are the same again (this page behind: the new one
    // loads by itself, js/ui/update.js; ahead: the server is asked again with each sync). Nothing under it can be played
    // (js/ui/loading.js), going to another place does not take it away, and it is put back should anything else; said
    // anew when what it says changes. With the boot's button to load the page again: the way out for a game that is
    // still behind after the new one was loaded TRIES times, and one whose page has no reload of its own (installed).
    let versionHeld = null, versionSaid = '';
    function versionHold() {
        const said = store.updating && `${store.stale}${store.updating}`;
        if (said && (!versionHeld?.up || said !== versionSaid)) {
            versionSaid = said;
            versionHeld = holdLoading(null, store.stale ? 'The game was updated' : 'The game is being updated', h('p', { class: 'loading-hold-text' }, store.updating),
                button('Try again', () => location.reload(), { cls: 'btn--go' }));
        } else if (!store.updating && versionHeld) { versionHeld.close(); versionHeld = null; versionSaid = ''; }
    }

    /** The boosts running, at the bottom right of the world: each one's icon and the minutes it has left. */
    // (what one gives, and the words for it with its time left, for a screen reader: on hover, a tap on a phone, the same)
    function boostGives(def) {
        return def.dish ? itemLines(def)[0] : def.dmgPct ? `Your creatures hit ${def.dmgPct}% harder` : def.coinPct ? `x${1 + def.coinPct / 100} coins from fights and the Farm`
            : def.xpPct ? `x${1 + def.xpPct / 100} XP from fights and the Farm` : '';
    }
    function boostSay(def, left) { return `${def.name}${def.dish ? ' (food)' : ''}: ${boostGives(def)}, ${left} min left`; }
    function boosts() {
        const t = now();
        const on = BOOSTS.filter((id) => boostOn(store.save, id, t));
        boostBox.hidden = !on.length;
        const text = on.map((id) => `${id}:${Math.ceil((store.save.boosts[id].until - t) / 60000)}`).join();
        if (boostBox.dataset.shown === text) return;
        boostBox.dataset.shown = text;
        // (the same boosts: only their minutes change, where they are, so a tip opened by a tap or the keyboard stays)
        const ids = on.join();
        if (boostBox.dataset.ids === ids) {
            on.forEach((id, i) => {
                const left = Math.ceil((store.save.boosts[id].until - t) / 60000);
                const el = boostBox.children[i];
                el.childNodes[1].textContent = `${left}m`;
                el.setAttribute('aria-label', tr(boostSay(T.items[id], left)));
                setText(el.querySelector('.boost-left'), `${left} min left`);
            });
            return;
        }
        boostBox.dataset.ids = ids;
        boostBox.replaceChildren(...on.map((id) => {
            const left = Math.ceil((store.save.boosts[id].until - t) / 60000);
            const def = T.items[id];
            // a dish (the campfire's) wears a small drumstick on its corner
            return h('span', { class: `boost ${def.dish ? 'boost--dish' : ''}`.trim(), tabindex: '0', 'aria-label': boostSay(def, left) },
                h('span', { class: 'boost-pic' }, def.dish ? pix(`assets/art/gear-${id}.png`, def.name, 'ico boost-dish') : icon(id, def.name), def.dish ? icon('food', '', 'boost-food') : null), `${left}m`,
                h('span', { class: 'boost-tip', 'aria-hidden': 'true' }, h('b', null, def.name), h('span', null, boostGives(def)), h('span', { class: 'boost-left' }, `${left} min left`)));
        }));
    }

    /** Brings the world in step with the game: name plates, the hint, the training ring, and whether it listens. */
    /** A place opened for the first time: its sparkle goes (only places that stand somewhere have one). */
    function firstVisit(id) {
        // (one table of a game seen is all of them seen: the casino's twin tables share one screen; only in the same
        //  room: the Lake's shop and the River's Mill share one too, and each is new in its own place)
        const screen = PLACES[id]?.screen;
        const rooms = Object.values(SCENES).filter((sc) => sc.places[id]);
        const ids = screen ? Object.keys(PLACES).filter((k) => k === id || (PLACES[k].screen === screen && rooms.some((sc) => sc.places[k]))) : [id];
        for (const k of ids) {
            // (a save whose list is full keeps no more: asking again would only draw the page again, and ask again)
            if (store.save.seen.includes(k) || store.save.seen.length >= T.seenMax || !Object.values(SCENES).some((sc) => sc.places[k])) continue;
            queueMicrotask(() => { if (!store.save.seen.includes(k)) store.dispatch({ type: 'seePlace', place: k }); });
        }
    }

    /** How each place stands (js/ui/places.js), and a place that is open but never opened yet sparkles over whatever it would show
     *  (`sparkle` false: not, for what waits where: the world map's marks, the away sheet). */
    function placesNow(sparkle = true) {
        const info = worldInfo(store.save, { verified: !!ui.cloud?.user()?.verified });
        if (sparkle) for (const [id, p] of Object.entries(SCENES[sceneId].places)) {
            if (!p.soon && sceneId !== 'cave' && sceneId !== 'deep' && isOpen(store.save, id) && !store.save.seen.includes(id) && !isStand(id) && !isPetThing(id) && !isSmithThing(id) && !isMagicThing(id) && !isJewelThing(id)) info[id] = { ...info[id], plate: { mark: 'new' } };      // (nothing sparkles in the Cave: its labels say it all)
        }
        if (info.mail && ui.polls?.fresh) info.mail = { status: 'A question for you', plate: { mark: 'alert' } };
        else if (info.mail && ui.feedback?.fresh) info.mail = { status: 'An answer for you', plate: { mark: 'alert' } };
        else if (info.mail && ui.swaps?.fresh) info.mail = { status: 'An offer for you', plate: { mark: 'alert' } };
        return info;
    }

    started = true;

    function outpost() {
        // the mailbox: stuffed with envelopes while letters wait, shut once they are read (js/ui/screens/mail.js)
        const mail = SCENES[sceneId].places.mail;
        if (mail) world.setSprite('mail', ui.polls?.fresh || ui.feedback?.fresh || ui.swaps?.fresh || (store.save.letters || []).some((l) => !l.read || l.held) ? mail.sprite.replace('mailbox', 'mailbox-full') : mail.sprite);
        world.update(placesNow());
        world.setNotes(notesFor(store.save, SCENES[sceneId].places, sceneId, dateKey()));      // what a place is for, pinned over it (js/ui/notes.js)
        cave.refresh();
        clothes.refresh();
        petShop.refresh();
        jeweler.refresh();
        museum.refresh();
        town.refresh();
        folk.refresh();
        lakeFish.refresh();
        riverFish.refresh();
        riverThings.refresh();
        world.setRing(ringOf(store.save));
        forestNow();
        world.setOpen(shown && SCENES[sceneId].places[shown] ? shown : null);
        world.setActive(!shown && !ui.busy);
    }

    let drawn = null;                         // the address the screen shows
    // A press held down on the menu: the menu is not drawn anew under it (the server answering, a sync, a timer), or
    // the press would start on one button and end on another one put in its place, and its click be lost. It is
    // drawn once the press is let go (after its click), and at the latest after a moment and a half.
    let pressed = false, later = false, pressCap = 0;
    const letGo = () => {
        if (!pressed) return;
        pressed = false;
        clearTimeout(pressCap);
        if (later) setTimeout(() => { if (later && !pressed) render(); }, 0);       // (the click comes first)
    };
    document.addEventListener('pointerdown', (e) => {
        if (!placeWrap.contains(e.target)) return;
        pressed = true;
        clearTimeout(pressCap);
        pressCap = setTimeout(letGo, 1500);
    }, true);
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) document.addEventListener(type, letGo, true);
    window.addEventListener('blur', letGo);
    let closing = false;                      // a step back to the world is on its way
    /**
     * Draws what the address says. A menu that is drawn again at the same address (a card was looked at
     * and closed, a filter was pressed, the server answered) stays scrolled where it was; only another
     * menu, or another tab of it, starts at its top.
     */
    /**
     * A menu brought up to date after the server answered: drawn again only when what it shows changed.
     * (Swapping every card for a new one, each time the Farm's progress came back, made them blink.)
     * When it did change, the new one is put up once its pictures are ready, so none shows blank first.
     */
    let pending = 0;
    async function redraw() {
        const name = ui.route[0];
        if (!current || !PLACES[name] || shown !== name || !isOpen(store.save, name)) { render(); return; }
        const fresh = PLACES[name].screen(ui);
        // (a card's name gets its fit once on screen, js/ui/card.js: that is no change)
        const shape = (el) => el.outerHTML.replace(/--fit: [\d.]+;\s?/g, '').replace(/ style=""/g, '');
        if (shape(fresh.el) === shape(current.el)) { fresh.unmount?.(); return; }
        const mine = ++pending;
        const ready = Promise.all([...fresh.el.querySelectorAll('img')].map((img) => img.decode().catch(() => {})));
        await Promise.race([ready, new Promise((done) => setTimeout(done, 400))]);
        // (something else drew the menu meanwhile, or the player went elsewhere: this one is out of date)
        if (mine !== pending || ui.route[0] !== name || shown !== name || ui.busy) { fresh.unmount?.(); return; }
        render(fresh);
    }

    /**
     * A card's name set smaller to fit its bar is measured once on screen (js/ui/card.js): a card drawn
     * anew starts at the size its last copy had, so its name does not flash big for a moment first.
     */
    function keepFits(from, to) {
        const fits = new Map();
        for (const bar of from.querySelectorAll('.card-name--stats')) {
            const key = bar.textContent;
            if (!fits.has(key)) fits.set(key, []);
            fits.get(key).push(bar.style.getPropertyValue('--fit'));
        }
        for (const bar of to.querySelectorAll('.card-name--stats')) {
            const fit = fits.get(bar.textContent)?.shift();
            if (fit) bar.style.setProperty('--fit', fit);
        }
    }

    /** Whether a place's menu may be open, whatever the address says: as walking to it would (onVisit). */
    function routeOpen(id) {
        if (!isOpen(store.save, id) || !featureOn(id) || offSwitch(id)) return false;
        const rooms = Object.keys(SCENES).filter((sc) => SCENES[sc].places[id]);
        return !rooms.length || rooms.some((sc) => sceneOpen(store.save, sc) && !offSwitch(sc));
    }

    function render(fresh = null) {
        header();                             // (the top bar's coins are chips inside the casino)
        if (pressed && shown) { later = true; fresh?.unmount?.(); return; }      // (a press held on the menu: drawn when it is let go)
        later = false;
        pending++;                                     // (a redraw waiting for its pictures is out of date now)
        // (a place the player's level has not opened has no menu yet, whatever the address says: back to the world)
        // (nor one switched off, or standing only where this game may not be yet: the River before its fishing level)
        if (PLACES[ui.route[0]] && !routeOpen(ui.route[0])) history.replaceState(null, '', '#/');
        const same = drawn === location.hash;
        drawn = location.hash;
        // (a screen that keeps itself up to date, still the one open, updates where it is: what moves on it goes on moving)
        if (!fresh && same && current?.inPlace && shown === ui.route[0] && PLACES[shown]) { current.onSync(); outpost(); return; }
        const scroll = placeBody.scrollTop;
        if (current?.unmount) current.unmount();
        if (walletHeld !== null) { walletHeld = null; header(); }      // (a game left before its end: the chips as they are)
        current = null;
        const name = ui.route[0];
        const place = PLACES[name];
        const was = shown;
        shown = place ? name : null;
        if (!place) {
            placeWrap.hidden = true;
            fill(placeBody);
        } else {
            firstVisit(name);
            if (name === 'ranks') firstVisit(ranksPlace(ui.route));     // (a board seen in the Plaza's window is seen: its own place's note goes)
            current = fresh || place.screen(ui);
            if (was === name) keepFits(placeBody, current.el);
            fill(placeBody, current.el);
            setText(placeTitle, place.title);
            // (in the casino the title bar is only a sign to leave by: js/ui/screens/casino.js, css/screens.css)
            const exit = current.el.classList.contains('casino');
            if (exit !== placeClose.classList.contains('is-exit')) {
                placeClose.classList.toggle('is-exit', exit);
                if (exit) placeClose.replaceChildren(h('img', { src: 'assets/casino/exit.png', alt: 'Exit' }));
                else setText(placeClose, 'Back');      // (in the player's language, as button() first wrote it)
            }
            const spot = SCENES[sceneId].places[name];
            const sprite = spot?.sprite;
            placeIcon.hidden = !sprite;
            if (sprite) placeIcon.src = sceneArt(SCENES[sceneId], sprite);
            // (a picture that moves is a strip of frames: the head shows the first of them)
            placeIcon.classList.toggle('is-strip', spot?.frames > 1);
            placeIcon.style.setProperty('--ratio', spot?.frames > 1 ? `${spot.size[0]} / ${spot.size[1]}` : 'auto');
            placePanel.dataset.place = name;
            placeWrap.hidden = false;
            placeBody.scrollTop = same && was === name ? scroll : 0;
            if (was !== name) {
                world.put(name);                       // opened some other way than by walking there
                placeClose.focus({ preventScroll: true });
            }
        }
        outpost();
        header();
        // back in the world: the keyboard is put where the menu was opened from
        if (was && !shown && !ui.busy) { if (SCENES[sceneId].places[was]) world.focus(was); else gear.focus({ preventScroll: true }); }
    }

    /** Back to the world: one step back in the browser's history when the menu was opened from the world. */
    function closePlace() {
        if (!shown || closing) return;
        if (history.state?.menu) {
            closing = true;
            history.back();                                   // 'popstate' redraws
            // should the browser not take the step, the menu still closes
            setTimeout(() => { if (closing) { closing = false; history.replaceState(null, '', '#/'); render(); } }, 600);
            return;
        }
        history.replaceState(null, '', '#/');
        render();
    }
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && shown && !ui.busy) closePlace(); });

    // The name the others see: asked for once (a player who never chose keeps a made-up one until then), saying it is
    // for good. Not while a battle or another window is open; then at the next answer from the server.
    let naming = false;
    // The name, asked for once (every player, the ones who had one too) and said back before it is kept: it cannot be
    // changed in the game after (Settings has none). Asked once the server's save is in, when nothing else is open
    // (tried again every few seconds until then).
    let serverSeen = false;
    function askName(force = false) {
        if (naming || (!force && (!serverSeen || store.save.profile?.fixed || (TEST && !TEST.askName) || layers.length || store.save.battle))) return;
        naming = true;
        const field = h('input', { class: 'field', type: 'text', value: profileOf(store.save, now()).name, maxlength: String(T.profile.nameMax), autocomplete: 'nickname', spellcheck: 'false', 'aria-label': 'Your name', autofocus: true });
        const form = h('form', { class: 'confirm name-ask' });
        // 1: the name typed (one that cannot be used is said so here); 2: said back, to be sure
        const ask = () => {
            form.onsubmit = (e) => {
                e.preventDefault();
                let name;
                try { name = cleanName(field.value); } catch (err) { ui.toast(err.message); field.focus(); return; }
                sure(name);
            };
            form.replaceChildren(
                h('h2', { class: 'head' }, 'Your name'),
                h('p', { class: 'plain' }, 'This is the name everyone sees: by your character, in the Hall of Firsts, on the leaderboards and at the Market.'),
                field,
                h('p', { class: 'plain name-ask-warn' }, 'Choose it well: it will be hard to change later.'),
                h('div', { class: 'row' }, h('button', { type: 'submit', class: 'btn btn--go' }, 'This is my name')));
            field.focus();
            field.select();
        };
        const sure = (name) => {
            form.onsubmit = (e) => {
                e.preventDefault();
                if (ui.act({ type: 'setProfile', name })) close();
                else ask();
            };
            form.replaceChildren(
                h('h2', { class: 'head' }, 'Are you sure?'),
                h('p', { class: 'plain name-ask-name', translate: 'no' }, name),
                h('p', { class: 'plain name-ask-warn' }, 'You will be called this from now on. It cannot be changed in the game later.'),
                h('div', { class: 'row' },
                    h('button', { type: 'button', class: 'btn name-ask-back', onClick: ask }, 'Change it'),
                    h('button', { type: 'submit', class: 'btn btn--go' }, 'Yes, that is me')));
            form.querySelector('.btn--go').focus();
        };
        const close = ui.modal(form, { cls: 'sheet--small', dismissable: false, onClose: () => { naming = false; } });
        ask();
    }

    // Once a second the screen may update its clocks; every half minute the server is asked what
    // the Farm has earned (time only passes there).
    let seconds = 0;
    function tick() {
        if (current?.onTick) current.onTick();
        world.update(placesNow());          // the signpost counts down, and the time to the Forest's boss
        if (sceneId === 'forest') forest.tick();       // (the boss comes and goes by the clock)
        if (seconds % 5 === 0) askName();             // (not asked yet because something else was open)
        quest.refresh();                              // (the time to come back)
        if (seconds % 15 === 0) header();             // (the boosts' minutes)
        checkAway();
        // the save asked for again: every SYNC_SECONDS while looked at; while the player is away with it in sight,
        // every SYNC_AWAY_SECONDS; hidden, not at all (asked once when looked at again, below)
        if (++seconds % SYNC_SECONDS === 0 && (awake() || (!document.hidden && seconds % SYNC_AWAY_SECONDS === 0))) store.sync();
        build.tick();
    }

    // something open that loading the page again would break into: a window, a battle, or something being written
    // (a message to the owner, a chat line, still unsent)
    function reloadBusy() {
        return ui.busy || [...document.querySelectorAll('textarea, input[type="text"]')].some((t) => t.value.trim() && (t.tagName === 'TEXTAREA' || t === document.activeElement));
    }
    // where the player stands, which way they look, and whether they fish (by hand or by itself): kept for
    // the page loaded again, for an update or by the player's own reload, to go on there
    const keepNow = () => keepForReload({ scene: sceneId, xy: [Math.round(world.hero.x), Math.round(world.hero.y)], dir: world.hero.dir,
        fishing: lakeFish.on || riverFish.on ? { auto: ui.autoFish.on } : null });
    window.addEventListener('pagehide', () => { if (!stopped) keepNow(); });
    // a newer build on the host: the game loads it by itself, once nothing is open that a reload would break into
    build = watchBuild({
        // (under the loading screen held while the versions differ nothing can be used: the new page does not wait for it)
        busy: () => !versionHeld?.up && reloadBusy(),
        behind: () => store.stale,
        sync: async () => { await mine.flush().catch(() => {}); return store.sync(); },     // (the mine's hits waiting go first)
        toast: (text) => ui.toast(text),
        cover: (text) => holdLoading(null, text) || document.body.append(h('div', { class: 'update-cover', role: 'status' }, h('p', { class: 'boot' }, text))),
        keep: () => keepNow(),
    });

    const brand = h('button', { type: 'button', class: 'brand', onClick: () => closePlace() }, 'DreamGravity');
    // the version is a button: it opens the list of what changed, and says NEW until that was looked at
    const version = h('button', { type: 'button', class: `version ${hasNews() ? 'has-news' : ''}`.trim(), title: 'The version you are playing. Press to see what is new.',
        'aria-label': `Version ${VERSION}: what is new`, onClick: () => openChangelog(ui, () => version.classList.remove('has-news')) }, `v${VERSION}`);
    const brandBox = h('div', { class: 'brandbox' }, brand, version);
    // the name gives way when the coins need its room
    // (no room: no name, then no version, rather than half of one)
    if (typeof ResizeObserver === 'function') {
        new ResizeObserver(() => {
            brandBox.classList.toggle('is-tight', brand.offsetWidth > brandBox.clientWidth + 1);
            brandBox.classList.toggle('is-cramped', version.scrollWidth > brandBox.clientWidth + 1);
        }).observe(brandBox);
    }
    // a guest (no email yet) is marked on the gear, which leads to where an email is added; a signed-in player sees nothing
    const guest = !!backend.user()?.guest;
    const gear = h('button', { type: 'button', class: `wallet wallet--btn gear ${guest ? 'is-guest' : ''}`.trim(), title: guest ? 'Settings: you are playing as a guest' : 'Settings', 'aria-label': 'Settings', onClick: () => ui.go('settings') },
        icon('gear', ''), guest ? h('span', { class: 'gear-guest' }, 'Guest') : null);
    const topBar = h('header', { class: 'top' },
        brandBox,
        mine.line,                  // (in the mine: its floor and the time till it collapses; else hidden)
        net,
        levelBtn,
        xpList.plates,
        purse.main,
        ...purse.extras,
        gear, purse.box, xpList.box);
    fill(app,
        topBar,
        h('main', { class: 'stage' }, world.el, placeWrap, banners, bannerTop, trade.el, chat.el, online.el, boostBox, quest.el, inbox.el, ui.feedback.el, leaveBtn),
        overlays, toasts);
    // the mine's line (js/ui/mine.js) in the middle of the top bar, where it fits there between the name and the plates;
    // else in a row of its own under them (a phone). The name and the plates stand where they would without it either way
    // (it is over the bar, or in its own row), so where they are says which. Seen only once that is worked out
    if (typeof ResizeObserver === 'function') {
        const fitLine = () => {
            const ln = mine.line, plate = ln.firstElementChild;
            if (ln.hidden || !plate) { ln.classList.remove('is-fit'); topBar.classList.remove('is-two-rows'); return; }
            const bar = topBar.getBoundingClientRect(), box = brandBox.getBoundingClientRect(), w = plate.getBoundingClientRect().width;
            // (as far as the name shows: its version at least, unless there is no room even for that)
            const used = Math.max(box.left, ...[...brandBox.children].filter((c) => getComputedStyle(c).visibility !== 'hidden').map((c) => c.getBoundingClientRect().right));
            const mid = bar.left + bar.width / 2;
            topBar.classList.toggle('is-two-rows', !(mid - w / 2 >= used + 12 && mid + w / 2 <= box.right - 2));
            ln.classList.add('is-fit');
        };
        // (after the frame: its own row changes the bar's height, and the line's, which is watched)
        const lineWatch = new ResizeObserver(() => requestAnimationFrame(fitLine));
        lineWatch.observe(brandBox);
        lineWatch.observe(mine.line);
    } else mine.line.classList.add('is-fit');

    // what a screen shows of the save: when the server's answer changes none of it, nothing is redrawn
    const look = () => { const v = store.save; return JSON.stringify([v.coins, v.packs, v.cards, v.stacks, v.squad, v.progress, v.farm.on, v.farm.stage, v.expeditions, v.daily, v.index, v.event, v.items, v.boosts, v.hat]); };
    let seen = look();
    // a new level is said once, with what it opened, however it came (a fight, the Farm, the server's count of the time away)
    let level = playerLevel(store.save);
    // a Luck level reached: said once, with its prize (paid into the packs by the move: js/game/luck.js), the clover flashing
    let luckWas = luckLevelInfo(luckXp(store.save)).level;
    function luckLevelled() {
        const now_ = luckLevelInfo(luckXp(store.save)).level;
        if (now_ > luckWas && store.save.seed === luckSeed) {
            const packs = {};
            for (let l = luckWas + 1; l <= now_; l++) for (const [p, n] of Object.entries(luckPrize(l).packs)) packs[p] = (packs[p] || 0) + n;
            ui.toast(luckUpText(now_, packs));
            luckBtn.classList.remove('is-up');
            void luckBtn.offsetWidth;
            luckBtn.classList.add('is-up');
        }
        luckWas = now_;
        luckSeed = store.save.seed;
    }
    let luckSeed = store.save.seed;           // (a game started over is another: its level is not "reached")
    // the rewards of player levels reached (T.player.track), said once when the save shows them paid: a level reached,
    // or a save already past them when they came (paid all at once at its next move)
    let trackWas = trackPaid(store.save), trackSeed = store.save.seed;
    function tracked() {
        const now_ = trackPaid(store.save);
        if (now_ > trackWas && store.save.seed === trackSeed) { const t = trackUpText(trackWas, now_); if (t) ui.toast(t); }
        trackWas = now_;
        trackSeed = store.save.seed;
    }
    function levelled() {
        const now_ = playerLevel(barSave());
        if (now_ > level) {
            const kept = barSave().player?.kept || [];          // (kept from before the levels moved: open already, not told again)
            const opened = unlocksOn().filter((u) => u.level > level && u.level <= now_ && !kept.includes(u.id)).map((u) => unlockName(u.id));
            ui.toast(`Level ${now_}!${opened.length ? ` Now open: ${opened.join(', ')}.` : ''}`);
            const box = xps.at('pxp');                // (the player's own box: the first, or its own when shown apart)
            box.classList.remove('is-up');
            void box.offsetWidth;                     // (so that the flash plays again)
            box.classList.add('is-up');
        }
        level = now_;
    }
    // ---- letters waiting in the mailbox: a notice under the bell, kept until they are read (a new letter: new again)
    const marketLetters = () => (store.save.letters || []).filter((l) => l.kind === 'market' && !l.read);
    let mailWas = -1;                                         // (-1: not looked yet; a reload does not make them new again)
    function mailNote() {
        const n = unreadMail(store.save) - marketLetters().length;          // (the Market's letters: a notice of their own)
        if (mailWas >= 0 && n > mailWas) inbox.drop('mail');                  // (one more letter: told as new)
        if (n && n !== mailWas) {
            inbox.add({ key: 'mail', pic: MAIL_PIC, title: 'Mail came',
                frames: 4, lasting: true, text: `${n === 1 ? 'A letter waits' : `${n} letters wait`} in the mailbox, in the Outpost`, until: Date.now() + 30 * 86400000, go: 'outpost' });
        } else if (!n) inbox.drop('mail');
        mailWas = n;
    }
    mailNote();
    // ---- the Market's news (an auction won, outbid, something sold or back): its own notice under the bell, saying
    // what happened; kept until its letter is read in the mailbox (one more letter: new again)
    const MARKET_NEWS = [['won', 'Auction won'], ['outbid', 'Outbid'], ['sold', 'Sold at the Market'], ['bzSold', 'Sold at the Bazaar'], ['bzBought', 'Your buy order filled'], ['back', 'Not sold']];
    let marketWas = -1;
    // (the notice's line, short: the letter itself says it whole)
    const marketShort = (x) => {
        const name = CARDS[x.item]?.name || 'A card';
        const card = x.n != null ? `${name} #${x.n}` : x.count > 1 ? `${num(x.count)} ${name}` : name;
        const coins = x.coins ? ` (+${num(x.coins)} coins)` : '';
        return { won: `${card} is yours`, outbid: `Outbid on ${card}`, sold: `${card} sold${coins}`, bzSold: `${card} sold${coins}`, bzBought: `${card} bought`, back: `${card} came back` }[x.what] || card;
    };
    function marketNote() {
        const ls = marketLetters();
        const n = ls.length;
        if (marketWas >= 0 && n > marketWas) inbox.drop('market');
        if (n && n !== marketWas) {
            const lines = ls.flatMap((l) => l.lines || []);
            const [what, title] = MARKET_NEWS.find(([w]) => lines.some((x) => x.what === w)) || [null, 'News from the Market'];
            const first = lines.find((x) => x.what === what) || lines[0];
            const others = lines.length - 1 + ls.reduce((a, l) => a + (l.more || 0), 0);
            inbox.add({ key: 'market', pic: `assets/plaza/stall${SEASON === 'winter' ? '-snow' : ''}.png`, title, lasting: true,
                text: `${first ? marketShort(first) : 'A letter came'}${others > 0 ? ` · ${num(others)} more` : ''} · in the mailbox`,
                until: Date.now() + 30 * 86400000, go: 'outpost' });
        } else if (!n) inbox.drop('market');
        marketWas = n;
    }
    marketNote();
    // ---- expeditions back: a notice under the bell (straight there, no banner), kept until they are collected;
    // one more back: new again. Looked at on every change and every few seconds (they come back by the clock)
    let tripsWas = -1;
    function tripsNote() {
        const n = backNow(store.save);
        if (tripsWas >= 0 && n > tripsWas) inbox.drop('trips');
        if (n && n !== tripsWas) {
            inbox.add({ key: 'trips', pic: `assets/world/signpost${SEASON === 'winter' ? '-winter' : ''}.png`, title: n === 1 ? 'An expedition is back' : `${n} expeditions are back`,
                lasting: true, text: 'Collect at the signpost, in the Outpost', until: Date.now() + 30 * 86400000, go: 'outpost' });
        } else if (!n) inbox.drop('trips');
        tripsWas = n;
    }
    tripsNote();
    setInterval(tripsNote, 5000);
    /** The owner switched something off (js/data/features.js): a player in it is sent out, a menu of it closes. */
    function shutOut() {
        // (in a fight in the Deep: sent out once it is over, the fight's panel going with the world otherwise)
        if (cave.fighting) { setTimeout(shutOut, 2000); return; }
        const roomOf = { casinoup: 'casino', clothesback: 'clothes', magicroom: 'magic', mine: 'mountains', townhall: 'buildings' };      // (the town hall stands while the town's buildings are on)
        const w = offSwitch(sceneId) || offSwitch(roomOf[sceneId] || (floorOfScene(sceneId) > 1 ? 'minedeep' : sceneId));
        if (w && sceneId !== HOME) {
            // out by the way in: the first open scene with a door to it (up the floors: the Casino's upper one to the Plaza)
            let to = sceneId;
            for (let i = 0; i < 4 && to !== HOME && (to === sceneId || !sceneOpen(store.save, to)); i++) {
                to = Object.keys(SCENES).find((k) => Object.values(SCENES[k].places).some((p) => p.to === to)) || (floorOfScene(to) > 1 ? 'mine' : HOME);   // (a floor below: up into the mine)
            }
            travel(sceneOpen(store.save, to) ? to : HOME);
            ui.toast(offWords(w));
            return;
        }
        const menu = offSwitch(ui.route[0]);
        if (menu && shown) { closePlace(); ui.toast(offWords(menu)); }
        // (a bench of a walk-in room, its panel open: shut as its X does)
        const bench = visited && offSwitch(visited);
        if (bench && world.closePanel()) ui.toast(offWords(bench));
        if (current?.onSync) current.onSync();
    }

    // The owner switched Languages off, or on again (js/data/features.js 'lang'): the page is loaded again in the language
    // it should be in, going on where the player stood, once nothing is open that a reload would break into.
    function relang() {
        if (stopped || tabLost || !langMoved()) return;
        if (cave.fighting || store.save.battle || reloadBusy()) { setTimeout(relang, 5000); return; }
        store.sync().catch(() => {}).finally(() => location.reload());       // (where the player stood is kept on the way out: pagehide)
    }

    /** The server's first answer (or none: offline): the room the page was loaded in, gone to if it is open after all. */
    function goOnLater(answered) {
        const k = goLater;
        goLater = null;
        if (!answered || sceneId !== HOME || shown || ui.busy || !sceneOpen(store.save, k.scene)) return;
        travel(k.scene, false, clearOf(k.scene, k.xy));
        if (k.dir) world.face(k.dir);
    }

    store.subscribe((op, result) => {
        if (op.type === 'elsewhere') { takenOver('device'); return; }
        if (goLater && ['synced', 'refused', 'offline'].includes(op.type)) goOnLater(op.type !== 'offline');
        if (op.type === 'switches') { shutOut(); dressed(); world.setPlayers(lobby.players); giant.moved(); relang(); return; }       // (and badges switched off or on: js/ui/badges.js)
        if (op.type === 'built') { townNews.heard(); builtAnew(); return; }
        header();
        mailNote();
        marketNote();
        tripsNote();
        dressed();
        levelled();
        luckLevelled();
        tracked();
        bingo.check();
        nightThings.refresh();               // (what this player took tonight is gone: js/ui/nightlife.js)
        forest.night?.();                    // (and the Forest's corner tag counts the moonleaf left)
        if (op.type === 'refused') ui.toast(`The server did not accept a move (${result.error}) Your game was brought back in step.`);
        if (result?.earned?.length) ui.toast(`Earned: ${result.earned.map(clothName).join(', ')}. It is in your wardrobe.`);          // (js/game/rewards.js)
        if (result?.pets?.length) ui.toast(`A pet came to you: ${result.pets.map((id) => PETS[id].name).join(', ')}! It follows you, or call it at the pet shop.`);   // (js/game/pets.js)
        if (op.type === 'offline') return;
        const now_ = look();
        const changed = now_ !== seen;
        seen = now_;
        if (op.type === 'synced' || op.type === 'refused') {
            // an answer from the server: screens that can update in place do, the others are redrawn where they are
            if (current?.onSync) current.onSync();
            else if (changed && !ui.busy) redraw();
            outpost();
            serverSeen = true;
            askName();
            return;
        }
        if (op.type !== 'dismissAway' && op.type !== 'battleAction' && !ui.busy) render();
        else outpost();
        if (!store.storageOk && !start.warned) {
            start.warned = true;
            ui.toast('This browser is not keeping a copy of the game, so it will need a connection every time it opens.');
        }
    });
    // The browser's Back and Forward, or an address typed by hand (both events may come for one change).
    // Back with a sheet lying over a menu (a card's details, say) closes the sheet and leaves the menu: the
    // step back is undone with a step forward, and only then is the sheet closed. A sheet that cannot be
    // dismissed (a battle) stays, and so does the menu under it.
    let undoing = false;
    const moved = () => {
        here();                                           // going back or forward is the player's doing, like a tap
        closing = false;
        if (undoing) {
            if (location.hash !== drawn) return;          // still the step back; the step forward is on its way
            undoing = false;
            const top = layers.at(-1);
            if (top?.dismissable) top.close();
            return;
        }
        if (location.hash === drawn) return;
        if (shown && layers.length) {
            undoing = true;
            history.forward();
            // should the browser not take the step, the screen follows the address after all
            setTimeout(() => { if (undoing) { undoing = false; if (location.hash !== drawn) render(); } }, 600);
            return;
        }
        render();
    };
    window.addEventListener('popstate', moved);
    window.addEventListener('hashchange', moved);
    document.addEventListener('visibilitychange', () => {
        if (document.hidden) { setAway(true); return; }       // out of sight: still in the outpost, marked as away
        enter();                          // (the save is asked for again by the wake: js/ui/looks.js, onWake below)
        here();
    });
    window.addEventListener('pagehide', () => lobby.leave());         // the game is closed: the character goes
    window.addEventListener('pageshow', (e) => { if (e.persisted) enter(); });
    window.addEventListener('online', () => {
        if (lobby.status.state !== 'off') return;
        clearTimeout(lobbyRetry);
        lobbyRetry = 0;
        lobbyTries = 0;
        enter();
    });
    // another player, or an email was added: start from the server's word (not in a tab that has stopped: the newer one,
    // a sign-in link's, has the game, and this one reloading would take it back)
    backend.onChange(() => { if (!stopped && !tabLost) location.reload(); });
    // an account whose sign-in was lost (js/ui/cloud.js): said once, with the way back
    {
        let lost = null;
        try { lost = localStorage.getItem(SIGNED_OUT_KEY); } catch { /* private mode */ }
        if (lost && backend.user()?.guest) {
            const close = ui.modal(h('div', { class: 'confirm signed-out' },
                h('p', { class: 'plain' }, `You were signed out of ${lost}. Your game is safe on the server: sign in again with that email to get it back.`),
                h('div', { class: 'row' }, button('Later', () => close()), button('Sign in', () => { close(); ui.go('settings'); }, { cls: 'btn--go' }))),
            { cls: 'sheet--small', onClose: () => { try { localStorage.removeItem(SIGNED_OUT_KEY); } catch { /* */ } } });
        } else if (lost) { try { localStorage.removeItem(SIGNED_OUT_KEY); } catch { /* */ } }
    }
    const timer = setInterval(tick, 1000);
    onWake(() => { if (!stopped) store.sync(); });       // (looked at again: the save as the server has it now)
    running = {
        stop() {
            stopped = true;
            clearInterval(timer);
            looks.stop();
            bossNote.stop();
            ui.polls.stop();
            ui.swaps.stop();
            ui.feedback.stop();
            merchants.stop();
            folk.stop();
            ui.autoFish.stop();
            riverThings.stop();
            clearTimeout(lobbyRetry);
            lobby.leave();
            world.stop();
            store.freeze();
        },
    };

    // (the walk-through cannot wait two minutes: `idle` makes the game think nobody has touched it for that long)
    if (TEST) window.__dg = { store, ui, build, askName: () => askName(true), get world() { return world; }, lobby, forest, giant, gifts, forage, nightThings, merchants, mine, bossNote, inbox, online, shiftClock, now, tick, idle: (ms) => { touchedAt = performance.now() - ms; checkAway(); } };

    render();
    gifts.setScene(sceneId);
    forage.setScene(sceneId);
    nightThings.setScene(sceneId);
    town.setHere(sceneId);
    merchants.start();
    folk.setScene(sceneId);               // (whoever is on this map now: drawn, and spoken to with a tap)
    folk.start();
    // (the language played in, kept in the save: the owner's stats page counts players by it, rule 15)
    if (store.save && store.save.settings?.lang !== LANG) ui.act({ type: 'setting', key: 'lang', value: LANG });
    if (goOn) {
        // (as travel() does for a place, but the world is already the one they were in)
        lobby.setRoom(sceneId, world.hero.x, world.hero.y);
        forest.setHere(sceneId === 'forest');
        giant.setHere();
        cave.setHere(sceneId);
        leaveBtn.hidden = sceneId !== 'deep';
        lakeFish.setHere(sceneId === 'lake');
        lakeLife.setHere(sceneId === 'lake');
        riverLife.setHere(sceneId === 'river');
        riverFish.setHere(sceneId === 'river');
        riverThings.setHere(sceneId === 'river');
        mine.setHere(floorOfScene(sceneId));
        if (goOn.dir) world.face(goOn.dir);
        if (goOn.fishing && sceneId === 'lake') {
            lakeFish.start(goOn.xy);
            if (goOn.fishing.auto) { ui.autoFish.resume(); lakeFish.refresh(); }
        }
        if (goOn.fishing && sceneId === 'river') {
            riverFish.start();
            if (goOn.fishing.auto && riverFish.on) { ui.autoFish.resume(); riverFish.refresh(); }
        }
    }
    if (lost) ui.toast('The game was updated before your last moves could be sent: they were not kept.');
    checkAway();                              // (a game opened out of sight arrives with the mark)
    enter();
    preloadImages();
    // a battle still going when the page was loaded: it is played on in the Cave
    store.sync().then(() => { if (store.save.battle && !ui.busy) cave.resume(); });
    if (store.save.battle) cave.resume();
}

boot();
