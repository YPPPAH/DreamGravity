// Browser walk-through: takes a brand-new player through the whole game, walking the outpost from
// place to place, and saves a screenshot of every step to build/shots/. Fails on any console error,
// failed request or uncaught exception.
//   DG_NODE_MODULES=<folder with playwright-core and @sparticuz/chromium> node tools/e2e/run.mjs [phone|desktop|server|lobby|link]
import { existsSync, readdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { launchBrowser, openPage, shoot, ROOT, SHOTS } from './browser.mjs';
import { startServer } from './serve.mjs';
import { startRealtime } from './realtime-fake.mjs';
import { CARDS } from '../../js/data/cards.js';
import { BADGES } from '../../js/game/sheet.js';
import { FOREST } from '../../js/data/forest-scene.js';

// how many creatures the index holds, worked out from the cards (not written in: a new feature's creatures
// would make the walk-through fail): every creature, and those that come golden or rainbow (all but the event's)
const ALL = Object.values(CARDS).filter((c) => c.kind === 'creature').length;
const VARY = Object.values(CARDS).filter((c) => c.kind === 'creature' && c.rarity !== 'event').length;

const SIZES = { phone: { width: 390, height: 844, scale: 2 }, desktop: { width: 1280, height: 800, scale: 1 } };
/** What two reload snapshots ([coins, card uids, progress]) differ in, in a few words (the reload check's message). */
function snapDiff(a, b) {
    const [ca, ua, pa] = JSON.parse(a), [cb, ub, pb] = JSON.parse(b);
    const out = [];
    if (ca !== cb) out.push(`coins ${ca} -> ${cb}`);
    const sa = new Set(ua), sb = new Set(ub);
    const lost = ua.filter((u) => !sb.has(u)), got = ub.filter((u) => !sa.has(u));
    if (lost.length) out.push(`cards gone ${lost.slice(0, 6).join(' ')}${lost.length > 6 ? ` (+${lost.length - 6})` : ''}`);
    if (got.length) out.push(`cards new ${got.slice(0, 6).join(' ')}${got.length > 6 ? ` (+${got.length - 6})` : ''}`);
    for (const k of new Set([...Object.keys(pa || {}), ...Object.keys(pb || {})])) {
        const x = JSON.stringify(pa?.[k]), y = JSON.stringify(pb?.[k]);
        if (x !== y) out.push(`progress.${k} ${String(x).slice(0, 80)} -> ${String(y).slice(0, 80)}`);
    }
    return out.join('; ') || 'the same';
}

/** Opens a pack held in the chest (open in `pg`): from its Items tab, the first pack there. */
async function openHeld(pg) {
    await pg.locator('.chest .seg-b', { hasText: /^Items/ }).first().click();
    await pg.locator('.held-pack[data-pack]').first().click();
}
const which = ['server', 'lobby', 'link'].includes(process.argv[2]) ? [] : process.argv[2] ? [process.argv[2]] : ['phone', 'desktop'];
const server = await startServer(ROOT, { test: true, cover: 0 });
const NEW_LOOK = 'short.auburn.tan.white.black.gold.tall';          // what the lobby walk changes into (js/game/profile.js writeLook)
const browser = await launchBrowser();
let failed = false;

/** What both walk-throughs use to get about: press a place, wait for its menu; leave it again. */
function outpost(page) {
    const click = (text) => page.getByRole('button', { name: text, exact: true }).first().click();
    const leave = async () => {
        if (await page.locator('.placewrap').isHidden()) return;
        await page.locator('.place-close').click();
        await page.waitForSelector('.placewrap', { state: 'hidden' });
    };
    /** Walks to a place (from the world, or straight from another place's menu) and waits for its menu. */
    const scene = () => page.evaluate(() => window.__dg.ui.scene);
    /** Walks through a door (a place that leads to another scene) and waits to be there. */
    const through = async (door, to) => {
        // (pressed, not tapped: every scene is drawn as large as the Outpost, and a place may be off a phone's screen)
        await page.locator(`.place[data-place="${door}"]`).dispatchEvent('click');
        await page.waitForFunction((id) => window.__dg.ui.scene === id, to);
        await page.waitForTimeout(300);
    };
    /** Goes into the Cave from the Outpost, through its mouth. */
    const enterCave = async () => { await leave(); if (await scene() !== 'cave') await through('cave', 'cave'); };
    const visit = async (place) => {
        await leave();
        // the camp is in the Cave; every other place is in the Outpost
        if (place === 'tent') await enterCave();
        else if (await scene() === 'cave') await through('door', 'outpost');
        await page.locator(`.place[data-place="${place}"]`).dispatchEvent('click');
        await page.waitForSelector(`.placepanel[data-place="${place}"]`);
    };
    const tab = (text) => page.locator('.placebody .seg-b', { hasText: text }).click();
    return { click, leave, visit, tab, enterCave, through, scene };
}

/**
 * Nothing in the open menu or sheet is wider than it: no sideways scrolling. A screen's cards may reach into its
 * panel's side padding, not past it (grids of cards that can be locked do, for their padlocks: css/screens.css
 * .over-next): that does not scroll. @returns what is, as text
 */
const sideways = (page) => page.evaluate(() => [...document.querySelectorAll('.placebody, .placebody .screen, .sheet')]
    .filter((el) => {
        const room = el.matches('.placebody .screen') ? parseFloat(getComputedStyle(el.closest('.placebody')).paddingRight) || 0 : 0;
        return el.offsetParent && el.scrollWidth > el.clientWidth + 1 + room;
    }).map((el) => `${el.className} ${el.scrollWidth}>${el.clientWidth}`).join(', '));

async function walk(name) {
    // the screenshots of an earlier run go first: a step added since then moves the numbers of all that follow
    if (existsSync(SHOTS)) for (const file of readdirSync(SHOTS)) if (file.startsWith(`${name}-`) && file.endsWith('.png')) rmSync(join(SHOTS, file));
    // (every "-N" money float seen on the way, with where it was: to read whether each was a real spend)
    const spentInit = () => addEventListener('DOMContentLoaded', () => new MutationObserver((ms) => {
        for (const m of ms) for (const n of m.addedNodes) if (n.classList?.contains('purse-float--spent'))
            sessionStorage.setItem('__spent', `${sessionStorage.getItem('__spent') || ''}${location.hash || '#'} ${n.textContent}; `);
    }).observe(document.body, { childList: true, subtree: true }));
    const { page, problems } = await openPage(browser, `${server.url}/index.html`, { ...SIZES[name], init: spentInit });
    let n = 0;
    // every screenshot is also read: a value that was never filled in shows as one of these words
    const shot = async (label) => {
        await page.waitForTimeout(250);
        await shoot(page, `${name}-${String(++n).padStart(2, '0')}-${label}`);
        const junk = await page.evaluate(() => document.body.innerText.match(/\b(null|undefined|NaN)\b/g) || []);
        if (junk.length) { failed = true; console.log(`  [${name}] FAILED: "${junk[0]}" is written on the screen at ${label}`); }
    };
    const { click, leave, visit, tab, enterCave, through, scene } = outpost(page);
    const dg = (code) => page.evaluate(code);
    /** Opens a menu by its address, for one whose place is somewhere else than where the player stands. */
    const menu = async (place) => { await leave(); await page.evaluate((id) => window.__dg.ui.go(id), place); await page.waitForSelector(`.placepanel[data-place="${place}"]`); };
    const note = (text) => console.log(`  [${name}] ${text}`);
    /** Picks a Forge recipe under its window (with one recipe listed there is no row to pick from: it is the one shown). */
    const pickRecipe = async (id) => { const pick = page.locator(`.work-pick:has(.card[data-recipe="${id}"])`); if (await pick.count()) await pick.click(); };
    const toastGone = () => page.waitForSelector('.toast', { state: 'detached', timeout: 8000 });
    // The move a careful player would make now, or null while it is not the player's turn. The walk-through
    // makes it with real clicks; asking the rules for it only keeps a weak first squad from losing stage 1.
    const bestMove = () => page.evaluate(async () => {
        const { replay } = await import('./js/game/battle.js');
        const { carefulAction, autoAction } = await import('./js/game/ai.js');
        const b = window.__dg.store.save.battle;
        if (!b) return null;
        const state = replay({ ...b, enemy: autoAction }).state;
        return state.winner == null && state.units[state.active].side === 0 ? carefulAction(state) : null;
    });
    const check = (ok, text) => { if (!ok) { failed = true; console.log(`  [${name}] FAILED: ${text}`); } };
    const hero = () => page.evaluate(() => window.__dg.world.hero);

    await page.waitForSelector('.worldview');
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(400);
    await shot('world-new');

    // ---- pinned notes in place of a tutorial (each shown from anywhere): a new player's Chest says, in green, to open the first pack there;
    // the other places' notes are plain parchment
    {
        const notes = await dg('__dg.world.notes');
        check(notes.chest === true && await page.locator('.world-note--now:not([hidden])').count() === 1, `a new player should see one green note, over the Chest (${JSON.stringify(notes)})`);
        check(Object.keys(notes).length > 1 && Object.values(notes).every(Boolean), `every open place's note should show from where the player starts, near or not (${JSON.stringify(notes)})`);
        check((await page.locator('.world-note--now').innerText()).replace(/\s+/g, ' ').trim() === 'Open your first pack here', 'and it should say to open the first pack there');
        check(!('forge' in notes), 'a place not open yet (the Forge, level 7) should have no note');
        await shot('notes-new');
    }
    // no right-click menu over the game (but in a text box, yes)
    check(await page.evaluate(() => !document.querySelector('.worldview').dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true }))), 'a right-click over the game should not open the menu');
    // the chat: a button at the bottom left; offline or alone it still opens
    await page.locator('.chat-btn').click();
    check(await page.locator('.chat-panel').isVisible() && await page.locator('.chat-input').evaluate((el) => document.activeElement === el), 'the chat button should open the chat, ready to type');
    check(await page.locator('.chat-input').evaluate((el) => el.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true }))), 'a text box keeps its right-click menu');
    await page.locator('.chat-x').click();

    // ---- the world: eight places, a hint for the new player, and a hero that walks
    check(await page.locator('.place').count() === 8, 'the outpost should have eight places');
    check(await page.locator('.actor:not(.actor--folk)').count() === 1, 'the hero should be standing in the outpost');      // (the townsfolk walk there by the hour: not counted)
    check(/^v\d+\.\d+\.\d+$/.test(await page.locator('.version').innerText()), 'the version should show in the top bar');
    // ---- what is new: the version is a button, marked until the list has been looked at
    check(await page.locator('.version.has-news').count() === 1, 'a version the player has not read about should be marked as new');
    await page.locator('.version').click();
    await page.waitForSelector('.news');
    const newest = await page.locator('.news-entry').first().innerText();
    // (a small update, 0.24.1, has no entry of its own: the list starts with its 0.24.0)
    check(newest.includes((await page.locator('.top .version').innerText()).replace(/\.\d+$/, '.0')), `the list of what is new should start with the version being played (${newest.split('\n')[0]})`);
    // (since 0.48.0 an update's main things are drawn: its pictures count with its lines, and every one of them shows)
    await page.waitForFunction(() => [...document.querySelectorAll('.news-pic')].every((img) => img.complete), null, { timeout: 5000 }).catch(() => {});
    const latest = await page.evaluate(() => { const e = document.querySelector('.news-entry.is-latest'); return { notes: e.querySelectorAll('.news-notes li').length, shows: e.querySelectorAll('.news-show').length, pics: [...e.querySelectorAll('.news-pic')].filter((img) => img.naturalWidth > 0).length }; });
    check(await page.locator('.news-entry').count() >= 2 && latest.notes + latest.shows >= 3 && latest.pics === latest.shows, `and go on with the updates before it, every picture of the newest shown (${JSON.stringify(latest)})`);
    await shot('whats-new');
    await click('Close');
    check(await page.locator('.version.has-news').count() === 0, 'once looked at, the mark should go');
    const places = await page.evaluate(() => [...document.querySelectorAll('.place')].map((el) => { const b = el.getBoundingClientRect(); return { id: el.dataset.place, in: b.left >= -1 && b.top >= 0 && b.right <= innerWidth + 1 && b.bottom <= innerHeight + 1 }; }));
    check(places.every((p) => p.in), `every place should be on screen without scrolling (off screen: ${places.filter((p) => !p.in).map((p) => p.id).join(', ')})`);
    const labels = await page.evaluate(() => [...document.querySelectorAll('.place-label')].map((el) => { const b = el.getBoundingClientRect(); return { id: el.dataset.place, l: b.left, t: b.top, r: b.right, b: b.bottom }; }));
    const clash = labels.flatMap((a, i) => labels.slice(i + 1).filter((b) => a.l < b.r && b.l < a.r && a.t < b.b && b.t < a.b).map((b) => `${a.id}/${b.id}`));
    check(!clash.length, `name plates should not cover each other (${clash.join(', ')})`);
    const cut = labels.filter((l) => l.l < 0 || l.t < 0 || l.r > SIZES[name].width);
    check(!cut.length, `every name plate should be whole on screen (cut: ${cut.map((l) => l.id).join(', ')})`);
    check(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'the page should not be wider than the screen');
    const start = await hero();
    await page.keyboard.down('ArrowLeft');
    await page.waitForTimeout(160);
    await page.keyboard.up('ArrowLeft');
    await page.waitForTimeout(80);
    const afterKeys = await hero();
    check(afterKeys.x < start.x - 2, `the arrow keys should walk the hero (x ${start.x} -> ${afterKeys.x})`);
    // a tap on open ground walks there; a tap on something solid walks to the nearest open ground instead
    const box = await page.locator('.world').boundingBox();
    const k = Number(await page.evaluate(() => getComputedStyle(document.querySelector('.world')).getPropertyValue('--k')));
    const spawn = await page.evaluate(async () => (await import('./js/data/outpost.js')).OUTPOST.spawn);
    await page.mouse.click(box.x + spawn[0] * k, box.y + spawn[1] * k);
    await page.waitForFunction(([x, y]) => Math.hypot(window.__dg.world.hero.x - x, window.__dg.world.hero.y - y) < 3 && !window.__dg.world.hero.moving, spawn, { timeout: 5000 })
        .catch(async () => check(false, `a tap on the ground should walk the hero there (it is at ${JSON.stringify(await hero())}, the tap was on ${spawn})`));

    // a tapped place lights up at once and stays lit until the hero is there
    check(await page.evaluate(() => { document.querySelector('.place[data-place="forge"]').click(); return document.querySelectorAll('.place.is-goal[data-place="forge"]').length; }) === 1, 'a tapped place should light up while the hero walks to it');
    // (the Forge opens at a level of the player's own: until then the walk ends with a word about it, and no menu)
    await page.getByText(/^Forge: opens at level \d+\.$/).waitFor({ timeout: 6000 }).catch(() => check(false, 'a place the player\'s level has not opened should say at which level it opens'));
    check(await page.locator('.place.is-goal').count() === 0 && await page.evaluate(() => document.querySelector('.placewrap').hidden), 'and stop being lit once the hero is there, with no menu opened');
    await leave();

    // ---- places never opened sparkle; the chest's sparkle goes once it is opened
    const sparkle = (id) => page.evaluate((id) => document.querySelector(`.place-label[data-place="${id}"]`)?.dataset.mark === 'new', id);
    check(await sparkle('chest') && await sparkle('cave'), 'places a new player has never opened should sparkle');
    // ---- the chest: the starter pack
    await visit('chest');
    await page.waitForFunction(() => window.__dg.store.save.seen.includes('chest'), null, { timeout: 5000 }).catch(() => {});
    check(!(await sparkle('chest')) && await sparkle('cave'), 'opening the chest should take its sparkle away, and only its');
    check(/Open your first pack here/.test(await page.locator('.world-note--now').innerText().catch(() => '')), 'but its note should stay till the first pack is opened');
    // (the rest of the walk-through looks at what stands over places once opened: every place counts as opened now)
    await page.evaluate(async () => {
        const { SCENES } = await import('./js/ui/scenes.js');
        for (const id of new Set(Object.values(SCENES).flatMap((sc) => Object.keys(sc.places)))) window.__dg.store.dispatch({ type: 'seePlace', place: id });
    });
    await page.waitForTimeout(300);
    check((await hero()).moving === false, 'the menu should open once the hero has arrived');
    await shot('chest-new');
    await openHeld(page);
    await shot('pack-offer');
    await page.locator('.pack-open').click();
    await shot('pack-face-down');
    await click('Turn all over');
    await page.waitForTimeout(900);
    await shot('pack-opened');
    await click('Done');
    await toastGone();
    check(await dg('Object.keys(__dg.store.save.cards).length') === 3, 'the starter pack should give 3 creatures');
    check(await dg('__dg.store.save.squad.filter((s) => s.c).length') === 3, 'the first pack should fill the squad');

    // ---- the chest: cards, a card's details, the squad (back from the Items tab, where the pack was)
    await page.locator('.chest .seg-b', { hasText: /^Cards/ }).first().click();
    await shot('chest-cards');
    { const wide = await sideways(page); check(!wide, `the chest cards should not scroll sideways (${wide})`); }
    await page.locator('.grid .card[data-kind="creature"]').first().click();
    await shot('card-detail');
    check(await page.locator('.detail .wheel').count() === 1, 'a creature\'s details should show the element wheel');
    check(await page.locator('.detail .statchip').count() === 2, 'a creature\'s details should show damage and health as two short chips');
    check(await page.locator('.detail .statchip .quality').count() === 2, 'and each of the two should show its own quality');
    // each stat to a tenth, so a better quality always shows ("20.7 of 20.8"), while the card face keeps whole numbers
    check((await page.locator('.detail .statchip-main').allInnerTexts()).every((t) => /\d+\.\d\s*of\s*\d+\.\d/.test(t)), 'the card info should show each stat and its best to a tenth');
    check(await page.locator('.card .card-q').count() === 0 && !/quality/i.test(await page.locator('.grid').innerText()), 'no card should show a quality on its face');
    const twoStats = await page.evaluate(() => Object.values(window.__dg.store.save.cards).every((c) => Number.isInteger(c.q.damage) && Number.isInteger(c.q.health)));
    check(twoStats, 'every creature should have a quality for its damage and one for its health');
    const chestCard = await page.evaluate(() => document.querySelector('.grid .card').getBoundingClientRect().width);
    // the browser's Back with a card's details open closes the details and keeps the menu under them
    await page.goBack();
    await page.waitForSelector('.detail', { state: 'detached' });
    await page.waitForTimeout(150);
    check(await page.locator('.placepanel[data-place="chest"]').isVisible(), 'the browser\'s Back should close a card\'s details and leave the chest open');
    check(await page.evaluate(() => location.hash) === '#/chest', 'and the address should still be the chest\'s');
    check(await page.locator('.grid .card[data-kind="creature"] .card-socks .sock.is-empty').count() === 6, 'each squad creature should show an empty equipment and blessing place');
    // a creature's damage and health sit in the bar with its name, to the right of it, and nothing is cut off
    const bars = await page.evaluate(() => [...document.querySelectorAll('.grid .card[data-kind="creature"]')].map((card) => {
        const box = (el) => el.getBoundingClientRect();
        const [bar, text, stats] = ['.card-name', '.card-name-text', '.card-name-stats'].map((q) => card.querySelector(q));
        return {
            name: text.textContent, numbers: stats ? stats.innerText.trim().split(/\s+/).join(' ') : '', icons: stats ? stats.querySelectorAll('img').length : 0,
            right: !!stats && box(stats).left >= box(text).left + 4 && box(stats).right <= box(bar).right + 0.5 && box(stats).top >= box(bar).top - 0.5 && box(stats).bottom <= box(bar).bottom + 0.5,
            cut: text.scrollWidth > text.clientWidth, px: parseFloat(getComputedStyle(text).fontSize),
            inBody: card.querySelectorAll('.card-body .card-stat').length,
        };
    }));
    check(bars.length === 3 && bars.every((b) => b.right && b.icons === 2 && /^\d+ \d+$/.test(b.numbers)), `damage and health should be in the name's bar, right of the name (${JSON.stringify(bars)})`);
    check(bars.every((b) => !b.cut && b.px >= 8), `a creature's name should be whole and readable beside its numbers (${JSON.stringify(bars)})`);
    check(bars.every((b) => b.inBody === 0), 'and they should not be written a second time under it');
    // sorting by quality goes by the average of a card's stats
    await page.locator('.chips .chip', { hasText: 'Quality' }).click();
    const byQuality = await page.evaluate(async () => {
        const { CARDS } = await import('./js/data/cards.js');
        const { qualityOf } = await import('./js/game/cards.js');
        const cards = Object.values(window.__dg.store.save.cards);
        return [...document.querySelectorAll('.grid .card')].map((el) => {
            const label = el.getAttribute('aria-label');
            return qualityOf(cards.find((c) => label.startsWith(`${CARDS[c.id].name},`) && label.includes(`number ${c.n}`)));
        });
    });
    check(byQuality.length === 3 && byQuality.every((q, i) => i === 0 || q <= byQuality[i - 1]), `the Quality order should put the best rolls first (${byQuality})`);
    await page.locator('.chips .chip', { hasText: 'Value' }).click();
    await tab('Squad');
    await shot('chest-squad');
    await page.locator('.part--c .part-main').first().click();
    await shot('squad-pick');
    await click('Close');

    // ---- leaving a menu: the Back button, Escape and the browser's back button all return to the world
    await leave();
    await shot('world');
    // over the places: only the cave's next stage, the Farm's mark (stopped: z's), and the levels the Forge and the
    // signpost open at (one part of the game a level: B37, 0.48.27). No other words
    const floating = await page.evaluate(() => [...document.querySelectorAll('.world .place-label:not(.is-bare)')].filter((el) => getComputedStyle(el).display !== 'none').map((el) => `${el.dataset.place}:${el.innerText.replace(/\s+/g, ' ').trim().toLowerCase()}:${el.dataset.mark}`));
    const mouth = await page.evaluate(() => { const r = (el) => el.getBoundingClientRect(); const c = r(document.querySelector('.place[data-place="cave"]')); const el = document.querySelector('.place-label[data-place="cave"]'); const t = r(el); return { in: t.left >= c.left + c.width * 0.18 && t.right <= c.right - c.width * 0.15 && t.top >= c.top + c.height * 0.3 && t.bottom <= c.bottom - c.height * 0.15, bg: getComputedStyle(el).backgroundColor, t: [t.left - c.left, t.top - c.top, t.width, t.height].map(Math.round), c: [c.width, c.height].map(Math.round) }; });
    check(mouth.in && mouth.bg === 'rgba(0, 0, 0, 0)', `the cave's stage should stand in the black of its mouth, with no plate behind it (${JSON.stringify(mouth)})`);
    check(floating.sort().join(' | ') === 'cave:stage 1: | farm::sleep | forge:lv 7: | trips:lv 2:', `only the cave (its stage), the Farm (asleep), the Forge and the signpost (their levels) should have something over them (${floating.join(' | ')})`);
    check(/mark-sleep\.png$/.test(await page.locator('.place-label[data-place="farm"] img').getAttribute('src')), 'a stopped Farm should show z\'s');
    // (the Daily Hunt opens at level 3 since B37: not said open before)
    { const cave = await page.locator('.place[data-place="cave"]').getAttribute('aria-label');
      check(/Stage 1/.test(cave) && !/Daily Hunt/.test(cave) && /cards/.test(await page.locator('.place[data-place="chest"]').getAttribute('aria-label')), `what a place holds should still be said to a screen reader (${cave})`); }
    const steps = await page.evaluate(() => history.length);
    await visit('shop');
    await page.keyboard.press('Escape');
    await page.waitForSelector('.placewrap', { state: 'hidden' });
    check(await page.evaluate(() => document.activeElement?.dataset.place) === 'shop', 'closing a menu should put the keyboard back on its place');
    // however many menus and tabs are gone through, the browser's Back returns to the world in one step
    await visit('chest');
    await tab('Squad');
    await tab('Cards');
    await page.waitForSelector('.placepanel[data-place="chest"] .grid');
    // the top bar: the coins alone; the ">" before them opens every currency, a ticked one shows in the bar too (`.purse`
    // not `.xps`: the level's list of XPs, js/ui/xplist.js, is dressed as the currencies' one)
    check(await page.locator('header.top .wallet--packs').isHidden(), 'the top bar should show only the coins at first');
    await page.locator('header.top .purse-btn').click();
    await page.waitForSelector('.purse:not(.xps):not([hidden])', { timeout: 3000 }).catch(() => check(false, 'the arrow before the coins should open every currency'));
    check((await page.locator('.purse:not(.xps)').innerText()).includes('Packs to open') && (await page.locator('.purse:not(.xps)').innerText()).includes('Stardust'), 'the currencies should be listed there');
    await page.locator('.purse-row', { hasText: 'Packs to open' }).locator('input').check();
    await page.waitForSelector('header.top .wallet--packs:not([hidden])', { timeout: 3000 }).catch(() => check(false, 'a ticked currency should show in the bar'));
    check(await page.locator('header.top .wallet--packs').evaluate((el) => el.tagName) === 'SPAN', 'the packs in the top bar only show how many: they open nothing');
    await page.locator('header.top .purse-btn').click();
    await page.waitForSelector('.purse:not(.xps)', { state: 'hidden', timeout: 3000 }).catch(() => check(false, 'and the arrow should close the list again'));
    await page.goBack();
    await page.waitForSelector('.placewrap', { state: 'hidden' });
    check(await page.evaluate(() => location.hash) === '' || await page.evaluate(() => location.hash) === '#/', 'one step back from a menu should be the world');
    await visit('shop');
    await leave();
    check(await page.evaluate(() => history.length) <= steps + 1, 'visiting places should not pile up steps in the browser\'s history');

    // ---- the mailbox: shut and empty; a letter comes: stuffed with envelopes, a hint, then opened and read
    check(await page.locator('.place[data-place="book"]').count() === 0 && await page.locator('.place[data-place="mail"]').count() === 1, 'the outpost should have a mailbox where the index stood');
    const mailPic = () => page.evaluate(() => document.querySelector('.place[data-place="mail"] img')?.getAttribute('src') || '');
    check(/mailbox(-winter)?\.png$/.test(await mailPic()), `an empty mailbox should stand shut (${await mailPic()})`);
    await page.evaluate(() => {
        const cloud = JSON.parse(localStorage.getItem('dreamgravity.fakecloud'));
        cloud.db.saves[cloud.user.id].data.letters = [{ at: Date.now(), kind: 'boardWon', board: 'most', day: '2026-12-07', packs: { mutated_advanced: 1 }, coins: 1000, read: false, held: true }];
        localStorage.setItem('dreamgravity.fakecloud', JSON.stringify(cloud));
    });
    await dg('__dg.store.sync()');
    await page.waitForFunction(() => /mailbox-full/.test(document.querySelector('.place[data-place="mail"] img')?.getAttribute('src') || ''), null, { timeout: 4000 }).catch(() => {});
    check(/mailbox-full/.test(await mailPic()), `a letter waiting should stuff the mailbox with envelopes (${await mailPic()})`);
    await shot('mail-full');
    await page.locator('.place[data-place="mail"]').click();
    await page.waitForSelector('.placepanel[data-place="mail"] .mail-letter', { timeout: 6000 }).catch(() => {});
    check(await page.locator('.mail-letter.is-new').count() === 1 && /mailbox-open/.test(await mailPic()), 'the mailbox should open on its letter, marked new, and stand open');
    await shot('mail');
    // its prize waits in it until claimed: then the coins and the pack are the player's
    {
        const before = await dg('({ coins: __dg.store.save.coins, pack: __dg.store.save.packs.mutated_advanced || 0 })');
        await page.locator('.mail-claim .btn').click();
        await page.waitForSelector('.mail-done', { timeout: 3000 }).catch(() => {});
        const after = await dg('({ coins: __dg.store.save.coins, pack: __dg.store.save.packs.mutated_advanced || 0, held: __dg.store.save.letters.some((l) => l.held) })');
        check(after.coins === before.coins + 1000 && after.pack === before.pack + 1 && !after.held && await page.locator('.mail-claim').count() === 0,
            `Claim should give the letter's coins and pack, once (${JSON.stringify([before, after])})`);
        await shot('mail-claimed');
        // (the pack it gave is taken back: the walk goes on as before, without a pack waiting in the chest)
        await dg('__dg.store.sync()');
        await page.evaluate(() => {
            const cloud = JSON.parse(localStorage.getItem('dreamgravity.fakecloud'));
            const d = cloud.db.saves[cloud.user.id].data;
            d.packs.mutated_advanced = Math.max(0, (d.packs.mutated_advanced || 0) - 1);
            localStorage.setItem('dreamgravity.fakecloud', JSON.stringify(cloud));
        });
        await dg('__dg.store.sync()');
    }
    await leave();
    await page.waitForFunction(() => !/mailbox-(full|open)/.test(document.querySelector('.place[data-place="mail"] img')?.getAttribute('src') || ''), null, { timeout: 4000 }).catch(() => {});
    check(await dg('__dg.store.save.letters.filter((l) => !l.read).length') === 0 && !/mailbox-(full|open)/.test(await mailPic()), 'once read, the letter is kept and the mailbox shut again');

    // ---- foraging: two trees and two bushes glow in the Outpost; one is walked up to and shaken
    await page.waitForFunction(() => document.querySelectorAll('.shake-spot').length === 4, null, { timeout: 8000 }).catch(() => {});
    check(await page.locator('.shake-spot').count() === 4 && await page.locator('.prop.is-sparkling').count() === 4, `the Outpost should have 2 trees and 2 bushes glowing (${await page.locator('.shake-spot').count()})`);
    await shot('forage');
    {
        // (what is held: the cards, and the fish and materials, which are counts)
        const heldN = 'Object.keys(__dg.store.save.cards).length + Object.values(__dg.store.save.stacks || {}).reduce((a, b) => a + b, 0)';
        const cards = await dg(heldN);
        await page.evaluate(() => document.querySelector('.shake-spot').click());
        // (its own bubble: the card, or "nothing"; at night a moth or a star walked into on the way has one of its own)
        await page.waitForSelector('.loot-bubble--cards, .loot-bubble.is-lost', { timeout: 15000 }).catch(() => {});
        const after = await dg(`({ shakes: __dg.store.save.counters.shake, cards: ${heldN} })`);
        const bubble = await page.locator('.loot-bubble--cards, .loot-bubble.is-lost').first().innerText().catch(() => '');
        check(after.shakes === 1 && await page.locator('.shake-spot').count() === 3 && (after.cards === cards + 1 || /fell|Nothing/.test(bubble)),
            `a shake should be counted, its glow go, and a card or "nothing" float up (${JSON.stringify(after)}, "${bubble}")`);
        await shot('forage-shaken');
    }

    // ---- the two indexes (they stand in the Library: here their menus are opened by their address) and the Forge
    await menu('book');
    await shot('book');
    check(await page.locator('.fish-cards .card').count() === ALL, `the book should hold the ${ALL} creatures (it holds ${await page.locator('.fish-cards .card').count()})`);
    // its tabs: the same creatures as golden and as rainbow cards, none of them found yet
    const kinds = await page.evaluate(() => [...document.querySelectorAll('.index-kinds .chip')].map((el) => el.innerText.replace(/\s+/g, ' ').trim()));
    // (creatures known: a material shaken out is in the index too)
    const known = await page.evaluate(async () => { const { CARDS } = await import('./js/data/cards.js'); return Object.keys(window.__dg.store.save.index).filter((id) => CARDS[id].kind === 'creature').length; });
    check(kinds.length === 4 && kinds[0] === `Normal ${known}/${ALL}` && kinds[1] === `Golden 0/${VARY}` && kinds[2] === `Rainbow 0/${VARY}` && /^Families \d+\/7$/.test(kinds[3]),
        `the index should have a tab for plain, golden and rainbow cards, each with its count, and the families (${kinds.join(' | ')})`);
    // the Materials book, a place of its own: by where they are found, a row for each tier and the treasures
    await menu('matbook');
    const mats = await page.evaluate(() => [...document.querySelectorAll('.matindex .fish-row')].map((r) => `${r.dataset.rarity}:${r.querySelectorAll('.card').length}`).join());
    check(mats === 'junk:5,uncommon:7,rare:5,epic:5,treasure:2', `the Materials book should open on stones: 5, 7, 5 and 5 of each tier and 2 treasures (${mats})`);
    await shot('book-materials');
    await page.locator('.matindex .chip').nth(3).click();
    check(await page.evaluate(() => [...document.querySelectorAll('.matindex .fish-row')].map((r) => `${r.dataset.rarity}:${r.querySelectorAll('.card').length}`).join()) === 'junk:5,uncommon:3,rare:2,epic:1,treasure:3', 'its Lake tab should hold the water\'s 11 and the 3 treasures');
    await menu('book');
    await page.locator('.index-kinds .chip[data-mutation="gold"]').click();
    const golden = await page.evaluate(() => ({ all: document.querySelectorAll('.fish-cards .card').length, hidden: document.querySelectorAll('.fish-cards .card--hidden').length, named: [...document.querySelectorAll('.fish-cards .card-name-text')].filter((el) => el.textContent !== '???').length }));
    check(golden.all === VARY && golden.hidden === VARY && golden.named === known, `with no golden card found, the Golden tab should show ${VARY} outlines, named where the creature is known (${JSON.stringify(golden)})`);
    await shot('book-golden');
    await page.locator('.index-kinds .chip[data-mutation="none"]').click();
    check(await page.evaluate(() => getComputedStyle(document.querySelector('.placepanel')).borderTopColor) === 'rgb(42, 63, 120)', 'the index should have a frame of its own, not the wooden one');
    await page.locator('.fish-cards button.card').first().click();
    await shot('book-detail');
    await click('Close');
    // a card that was looked at and closed leaves the list where it was scrolled to, and so does a filter
    // (a long list scrolls inside its menu: the menu itself is never taller than the screen under the top bar)
    const held = await page.evaluate(() => { const b = document.querySelector('.placebody'); return { panel: document.querySelector('.placepanel').getBoundingClientRect().height, wrap: document.querySelector('.placewrap').clientHeight, scrolls: b.scrollHeight > b.clientHeight + 200 }; });
    check(held.panel <= held.wrap && held.scrolls, `a long menu should fit the screen and scroll inside itself (${JSON.stringify(held)})`);
    const scrolled = await page.evaluate(() => { const b = document.querySelector('.placebody'); b.scrollTop = 420; document.querySelector('.fish-cards button.card').click(); return b.scrollTop; });
    await page.waitForSelector('.detail');
    await click('Close');
    await page.waitForSelector('.detail', { state: 'detached' });
    const after = await page.evaluate(() => document.querySelector('.placebody').scrollTop);
    check(scrolled >= 300 && after === scrolled, `closing a card should leave the menu scrolled where it was (${scrolled}, then ${after})`);
    await page.locator('.index-kinds .chip[data-mutation="gold"]').evaluate((el) => el.click());
    check(await page.evaluate(() => document.querySelector('.placebody').scrollTop) === scrolled, 'and so should a press on a tab of the index');
    await page.locator('.index-kinds .chip[data-mutation="none"]').evaluate((el) => el.click());
    await menu('forgebook');
    check(await page.evaluate(() => document.querySelector('.placebody').scrollTop) === 0, 'another menu should start at its top');
    await menu('forgebook');
    await shot('forgebook');
    check(await page.locator('.grid .card').count() === 166, `the Forge index should hold the 160 equipment and blessings, Charcoal and the Forge Charm (the materials found in the world are in the Index), what the Forge makes and the winter's three (it holds ${await page.locator('.grid .card').count()})`);
    check(/Every element/i.test(await page.locator('.index-row').last().innerText()), 'what the Forge makes should have a row of its own, after the four elements');
    // the cards of the indexes are the size of the cards in the chest, and more than one fits a row
    const small = await page.evaluate(() => { const cards = [...document.querySelectorAll('.index .grid .card')]; return { w: cards[0].getBoundingClientRect().width, perRow: new Set(cards.map((c) => Math.round(c.getBoundingClientRect().left))).size }; });
    check(small.w === chestCard && small.perRow >= 2, `the index's cards should be the size of the chest's (${small.w} against ${chestCard}) and stand side by side (${small.perRow} a row)`);
    // ---- the player's own level: in the top bar, with a sheet that says what gives XP and what the levels open
    await leave();
    check((await page.locator('.top .lvl').innerText()).trim() === 'LV 1', `a new player should be level 1 (${await page.locator('.top .lvl').innerText()})`);
    await page.locator('.top .lvl').click();          // (its ">" lists every XP: the player's own opens the level sheet)
    await page.locator('.xps-row[data-xp="pxp"] .xps-what').click();
    await page.waitForSelector('.level-sheet');
    const sheet0 = await page.evaluate(() => ({
        wins: [...document.querySelectorAll('.level-table[data-table="wins"] tbody tr')].map((tr) => Number(tr.lastElementChild.innerText.replace(/\D/g, ''))),
        opens: [...document.querySelectorAll('.level-table[data-table="opens"] tbody tr')].map((tr) => `${tr.dataset.unlock}:${tr.className}:${tr.innerText.replace(/\s+/g, ' ').trim()}`) }));
    check(sheet0.wins.length >= 3 && sheet0.wins[0] >= 1 && sheet0.wins.at(-1) >= sheet0.wins[0] * 100, `the sheet should say what each kind of win gives, the Farm's the least by far (${sheet0.wins})`);
    // (Giant's Hollow, LV 17, is not listed here: its switch starts off, js/data/features.js, and nobody switched it on)
    check(sheet0.opens.join(' | ') === 'trips:is-shut:LV 2 Expeditions | hunt:is-shut:LV 3 Daily Hunt | town:is-shut:LV 4 Town projects | forest:is-shut:LV 5 The Forest | clothes:is-shut:LV 6 Clothes shop | forge:is-shut:LV 7 Forge | petshop:is-shut:LV 8 Pet shop | magic:is-shut:LV 9 Magic shop | lake:is-shut:LV 10 The Lake: fishing | advent:is-shut:LV 10 Advent calendar | market:is-shut:LV 11 Market | swap:is-shut:LV 11 Trading | smithy:is-shut:LV 12 Blacksmith | museum:is-shut:LV 13 Museum | jeweler:is-shut:LV 14 Jeweler | deep:is-shut:LV 15 The Deep | mountains:is-shut:LV 16 The Mountains | merchants:is-shut:LV 18 Travelling merchants | nightshop:is-shut:LV 19 Night market | casino:is-shut:LV 20 Casino', `and what the levels open, all of it still shut (${sheet0.opens.join(' | ')})`);
    await shot('level');
    await page.locator('.level-sheet').getByRole('button', { name: 'Close' }).click();
    // the Shop: the Starter Pack, five a week, the day's deal for a new player (the only pack they may buy); the better
    // packs shut, each with its level
    await visit('shop');
    const shut = await page.evaluate(() => [...document.querySelectorAll('.offer')].map((el) => `${el.dataset.pack}:${el.querySelector('.offer-buy').innerText.replace(/\s+/g, ' ').trim().toUpperCase()}:${el.querySelector('.offer-buy').disabled}:${el.classList.contains('event-offer--deal')}`));
    check(shut.join(' | ') === 'starter:150 75 5 LEFT:false:true | beginner:LV 10:true:false | advanced:LV 20:true:false | epic:LV 30:true:false', `the Shop should sell a new player the Starter Pack, at half price, five this week, and show the better ones shut (${shut.join(' | ')})`);
    check(/from level 10/.test((await dg('__dg.store.dispatch({ type: "buyPack", pack: "beginner" })')).error || ''), 'and the rules should refuse to sell a better one');
    await shot('shop-shut');
    await leave();
    // the Forge's own address opens nothing either
    await page.evaluate(() => window.__dg.ui.go('forge'));
    check(await page.evaluate(() => document.querySelector('.placewrap').hidden && location.hash === '#/'), 'the address of a place that is not open yet should lead back to the world');
    // level 15 (past the Forge's), given by the server: the new level is said once, with what it opened
    await toastGone().catch(() => {});
    await page.evaluate(async () => {
        const { playerXpFor, unlockLevel } = await import('./js/game/player.js');
        const cloud = JSON.parse(localStorage.getItem('dreamgravity.fakecloud'));
        cloud.db.saves[cloud.user.id].data.player = { xp: playerXpFor(Math.max(15, unlockLevel('forge'))) };
        // (the totem's four materials found once, none held: a Forge recipe is listed once all it takes has been found)
        const index = cloud.db.saves[cloud.user.id].data.index;
        for (const id of ['charcoal', 'driftwood', 'pebble', 'feather']) index[id] = index[id] || { n: 1, first: Date.now(), best: 0 };
        localStorage.setItem('dreamgravity.fakecloud', JSON.stringify(cloud));
    });
    await dg('__dg.store.sync()');
    await page.getByText(/^Level 15! Now open: Expeditions, Daily Hunt, Town projects, The Forest, Clothes shop, Forge, Pet shop, Magic shop, The Lake: fishing, Advent calendar, Market, Trading, Blacksmith, Museum, Jeweler, The Deep\.$/).waitFor({ timeout: 6000 }).catch(() => check(false, 'a new level should be said, with what it opened'));
    check((await page.locator('.top .lvl').innerText()).trim() === 'LV 15' && await page.locator('.place-label[data-place="forge"].is-bare').count() === 1, 'the top bar should show the new level, and the Forge\'s plate be gone');
    await shot('level-up');
    // the level's list: a box on each XP but the player's own (the level itself); a ticked one shows beside the level
    // (never ticked: Luck's clover alone, as before the boxes came)
    await page.locator('.top .lvl').click();
    await page.waitForSelector('.xps:not([hidden])');
    const xpTicks = () => page.evaluate(() => [...document.querySelectorAll('.xps .xps-row')].map((r) => `${r.dataset.xp}:${r.querySelector('.pixbox')?.disabled ? 'grey' : r.querySelector('.pixbox')?.checked}`).join());
    // (no Mining yet: the Mountains open at level 16 since B37)
    check(await xpTicks() === 'pxp:grey,fish:false,luck:true' && await page.locator('.top .xps-plates .luckp').isVisible(), `every XP but the player's own should have a box, Luck ticked at first with its clover in the bar (${await xpTicks()})`);
    await page.locator('.xps-row[data-xp="fish"] .pixbox').check();
    await page.waitForSelector('.top .xps-plates .xpp[data-xp="fish"]', { timeout: 3000 }).catch(() => check(false, 'a ticked XP should show beside the level'));
    await shot('xp-ticks');
    await page.locator('.xps-row[data-xp="fish"] .pixbox').uncheck();
    await page.waitForSelector('.top .xpp[data-xp="fish"]', { state: 'detached', timeout: 3000 }).catch(() => check(false, 'and go again when unticked'));
    await page.locator('.top .lvl').click();
    await page.waitForSelector('.xps', { state: 'hidden' });
    // the Forge makes things: the totem needs a material of each element, found once but none held now (the other recipes
    // stay hidden until all they take has been found, the winter's until Candy Canes are)
    await visit('forge');
    await pickRecipe('totem');
    const recipe0 = await page.evaluate(() => ({ needs: [...document.querySelectorAll('.forge-craft .work-in .work-need')].map((el) => `${el.dataset.card}:${el.querySelector('.card-value--note').textContent}:${el.classList.contains('is-ok')}`), off: document.querySelector('.forge-craft .work-go .btn--go').disabled, makes: document.querySelector('.forge-craft .work-out .card-name-text').textContent, fits: document.querySelector('.forge-craft .work-row').scrollWidth <= document.querySelector('.placebody').clientWidth }));
    check(recipe0.needs.join() === 'charcoal:0/1:false,driftwood:0/1:false,pebble:0/1:false,feather:0/1:false' && recipe0.off && recipe0.makes === 'Elemental Totem' && recipe0.fits, `the Forge should show its recipe, not to be made yet (${JSON.stringify(recipe0)})`);
    const listedNow = await page.evaluate(async () => { const { T } = await import('./js/data/tuning.js'); const { recipeListed } = await import('./js/game/ops.js'); return Object.keys(T.recipes).filter((id) => recipeListed(window.__dg.store.save, id, Date.now())); });
    check(listedNow.includes('totem') && !listedNow.some((id) => ['stag', 'dragon_fang', 'aurora_blessing'].includes(id)) && await page.locator('.forge-craft .work-pick').count() === (listedNow.length > 1 ? listedNow.length : 0) && await page.locator('.forge-craft .forge-pic').count() === 1, `the Forge should list only the recipes whose materials were all found, the totem among them, and its fire in the middle (${listedNow.join()})`);
    const inCards = await page.locator('.forge-craft .work-in .card').evaluateAll((els) => els.map((el) => { const r = el.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.right)]; }));
    check(inCards.length === 4 && inCards.every(([, right], i) => i === inCards.length - 1 || right <= inCards[i + 1][0] + 1), `the four materials should stand side by side, none over another (${JSON.stringify(inCards)})`);
    await shot('forge');
    await leave();

    // ---- the cave: a room walked into; the Trail's monsters wait in its arena, and the battle is played there
    await enterCave();
    await shot('cave-room');
    const den = await page.evaluate(() => ({ words: [...document.querySelectorAll('.world-words')].map((el) => el.textContent).sort().join(), places: [...document.querySelectorAll('.place')].map((el) => el.dataset.place).sort().join(), waiting: document.querySelectorAll('.wild[data-wild^="trail."]').length, hunt: document.querySelectorAll('.wild[data-wild^="hunt."]').length, icons: document.querySelectorAll('.wild[data-wild^="trail."] .wild-plate .ico').length / document.querySelectorAll('.wild[data-wild^="trail."]').length}));
    check(den.places === 'deep,door,tent' && den.words === 'DailyHunt,Stage1' && den.waiting >= 1 && den.hunt === 3 && den.icons === 2, `the Cave should be a room with the camp and the door, the stage written in the arena and the hunt's sign, stage 1's monsters with their numbers, and today's hunt (${JSON.stringify(den)})`);
    let won = false;
    await dg('__dg.ui.act({ type: "setting", key: "speed", value: 2 })');     // (the battle's speed is in the settings only)
    let retried = false;                 // (after a loss, Retry starts the same fight again by itself)
    for (let attempt = 1; attempt <= 4 && !won; attempt++) {
        if (attempt === 1) {
            // a right click on a monster says all about it; a plain click fights
            await page.locator('.wild[data-wild^="trail."]').first().click({ button: 'right' });
            await page.waitForSelector('.foe-card');
            const about = await page.locator('.foe-card').innerText();
            check(await page.locator('.foe-card .foe-row').count() === 1 && !/First win/.test(about) && /Lv 1/.test(about), `a right click on a monster should say all about that one (${about.replace(/\s+/g, ' ')})`);
            await shot('cave-card');
            await page.locator('.foe-card').getByRole('button', { name: 'Close', exact: true }).click();
            await page.waitForSelector('.foe-card', { state: 'detached' });
        }
        if (!retried) await page.locator('.wild[data-wild^="trail."]').first().click();
        await page.waitForSelector('.battle-panel .battle-bar .btn');
        if (attempt === 1) {
            await shot('battle-start');
            const on = await page.evaluate(() => ({ fighters: document.querySelectorAll('.arena-fighter').length, plates: document.querySelectorAll('.arena-plate').length, strip: document.querySelectorAll('.turn-strip .ts-face').length, lines: [...document.querySelectorAll('.battle-bar .mv-line')].map((el) => el.textContent), badges: [...document.querySelectorAll('.arena-badge:not([hidden])')].map((el) => el.textContent), buttons: [...document.querySelectorAll('.battle-panel .btn')].map((el) => el.textContent.trim()), ring: !!window.__dg.world.inRing && !window.__dg.world.inRing(0, 0) }));
            check(on.fighters >= 4 && on.plates === on.fighters && on.strip >= 4 && on.lines.length === 2 && on.lines[0] === '100% to one' && on.badges.every((t) => t === 'Strong' || t === 'Weak') && !on.buttons.some((t) => /^(Speed|Info)/.test(t)) && on.ring, `the battle should be on the map: fighters with plates, the strip, a line under each move, the preview on the targets, and the ring (${JSON.stringify(on)})`);
            // the ring holds the player in: the door is refused, and a tap far away stops at its edge
            await page.locator('.place[data-place="door"]').click({ force: true });
            await page.waitForSelector('.toast', { timeout: 3000 });
            check(/Finish the fight/.test(await page.locator('.toast').last().innerText()) && await scene() === 'cave', 'the door should be refused while the battle is on');
            // the same message again counts up on the first, and a tap on one of your own says nothing
            await page.locator('.place[data-place="door"]').click({ force: true });
            await page.waitForTimeout(200);
            await page.locator('.fighter--mine').first().click({ force: true });
            await page.waitForTimeout(200);
            const said = await page.locator('.toast').allInnerTexts();
            const fin = said.filter((t) => /Finish the fight/.test(t));
            check(fin.length === 1 && /Finish the fight first\.\s*x2$/.test(fin[0]) && !said.some((t) => /yours/i.test(t)), `the same message twice should show once, with x2, and an ally tap nothing (${JSON.stringify(said)})`);
            // nothing outside the ring can be walked to and used meanwhile (a sparkle, a gift, a creature)
            await page.evaluate(() => { window.__reached = false; window.__dg.world.goTo([2, 2], () => { window.__reached = true; }); window.__dg.world.approach([2, 2], () => { window.__reached = true; }); });
            await page.waitForTimeout(600);
            check(await page.evaluate(() => window.__reached) === false && /x4$/.test((await page.locator('.toast').allInnerTexts()).find((t) => /Finish the fight/.test(t)) || ''), 'a thing outside the ring should be refused, not walked to and used');
        }
        let shotMid = attempt > 1;
        for (let i = 0; i < 900; i++) {
            if (await page.locator('.head--win, .head--loss').count()) break;
            // targets are only marked while the arena waits for the player
            const move = await page.locator('.fighter--foe.is-target').count() ? await bestMove() : null;
            if (move) {
                if (move.type === 'ability') await page.locator('.battle-bar .btn').nth(1).click();
                if (move.target != null) await page.locator(`.arena-fighter[data-id="${move.target}"]`).click();
                else if (move.type === 'ability') await page.locator('.battle-info').getByRole('button', { name: /^Use / }).click();
                if (!shotMid) {
                    // the move is said over the one making it, and in the feed: who, the move, then each result
                    // (the battle's very first move is in the feed too)
                    if (!(await page.locator('.battle-feed .feed-row').count())) await page.waitForSelector('.battle-feed .feed-row', { timeout: 5000 }).catch(() => check(false, 'the first move of a battle should be in the feed'));
                    await page.waitForSelector('.arena-call:not([hidden])', { timeout: 5000 });
                    await page.waitForSelector('.battle-feed .feed-row .feed-hit', { timeout: 5000 });
                    await shot('battle-mid');
                    const row = await page.evaluate(() => { const r = document.querySelector('.battle-feed .feed-row:has(.feed-hit)'); return [r.children[0].className.split(' ')[0], ...[...r.querySelector('.feed-part:has(.feed-hit)').children].map((el) => el.className.split(' ')[0])]; });
                    check(row[0] === 'feed-face' && row[1] === 'feed-move' && row.includes('feed-hit'), `a turn in the feed should read: who, the move, then its results (${row})`);
                    // the move's name leaves the head once the move has played
                    await page.waitForSelector('.arena-call:not([hidden])', { state: 'detached', timeout: 8000 }).then(() => {}, () => page.waitForFunction(() => !document.querySelector('.arena-call:not([hidden])'), null, { timeout: 8000 })).catch(() => check(false, 'the bubble over a creature should go after its move'));
                    // a long log keeps the feed one size: a copy of a row, many times longer, in a test feed beside it
                    const fit = await page.evaluate(() => {
                        const feed = document.querySelector('.battle-feed');
                        const h0 = feed.getBoundingClientRect().height;
                        const test = feed.cloneNode(true);
                        test.classList.add('is-test');
                        const r = test.querySelector('.feed-row:has(.feed-hit)');
                        const hit = r.querySelector('.feed-hit');
                        for (let i = 0; i < 14; i++) r.lastElementChild.append(hit.cloneNode(true));
                        for (let i = 0; i < 3; i++) test.append(r.cloneNode(true));
                        feed.after(test);
                        feed.hidden = true;
                        const b = test.getBoundingClientRect();
                        const rows = [...test.querySelectorAll('.feed-row')].map((x) => x.getBoundingClientRect());
                        const panel = document.querySelector('.battle-panel');
                        const out = { h: Math.round(b.height), h0: Math.round(h0), wide: rows.some((x) => x.right > b.right + 1), scrolls: panel.scrollWidth > panel.clientWidth + 1 };
                        test.remove();
                        feed.hidden = false;
                        return out;
                    });
                    check(fit.h === fit.h0 && !fit.wide && !fit.scrolls, `a long log should keep the feed its size and inside the panel (${JSON.stringify(fit)})`);
                    shotMid = true;
                }
            }
            await page.waitForTimeout(120);
        }
        won = await page.locator('.head--win').count() > 0;
        check(!(await page.getByRole('button', { name: 'Give up', exact: true }).isVisible()), 'a battle that is over cannot be given up');
        note(`battle attempt ${attempt}: ${won ? 'won' : 'lost'}`);
        await shot(won ? 'battle-won' : 'battle-lost');
        if (!won) {
            check(await page.locator('.battle-info').getByRole('button', { name: 'Exit', exact: true }).count() === 1, 'a lost battle should offer Retry and Exit');
            await click('Retry');
            retried = true;
        }
    }
    check(won, 'stage 1 should be beatable within four tries');
    if (won) {
        check(await dg('__dg.store.save.progress.cleared') === 1, 'stage 1 should count as beaten');
        const you = (await page.locator('.reward--you').innerText()).replace(/\s+/g, ' ').trim();
        check(/^\+[\d,]+ XP$/.test(you), `the player's XP should read as its number and nothing more (${you})`);
        // the end offers the next stage, or out; the pack won waits in the chest
        const ends = await page.locator('.battle-info .btn').allInnerTexts();
        check(ends.map((t) => t.trim().toLowerCase()).join() === 'next stage,exit', `a won battle should offer Next stage and Exit (${ends})`);
        await click('Next stage');
        await page.waitForFunction(() => /Stage 2/i.test(document.querySelector('.battle-panel .battle-head h2')?.textContent || ''), null, { timeout: 15000 });
        await page.waitForSelector('.battle-panel .battle-bar .btn', { timeout: 15000 });
        await click('Give up');
        await page.locator('.confirm').getByRole('button', { name: 'Give up', exact: true }).click();
        await page.waitForSelector('.battle-panel', { state: 'detached' });
        await visit('chest');
        await openHeld(page);
        await page.locator('.pack-open').click();
        await click('Turn all over');
        await page.waitForTimeout(700);
        await shot('reward-pack');
        await click('Done');
    }

    // ---- the signpost: an expedition goes, comes back after the wait, and its items are put to use
    if (won) {
        await visit('trips');
        await shot('trips');
        // creatures are chosen only through a loadout: fill Loadout 1 with two not in the squad, then press it
        check(await page.locator('.screen.play .pick-card').count() === 0, 'the signpost should have no creature grid (loadouts only)');
        await page.locator('.lo-row[data-loadout="0"] .lo-edit').click();
        // (the Edit list shows every creature; those with no marker are free: not in the squad, out or in another loadout)
        const free2 = await page.evaluate(() => [...document.querySelectorAll('.pick .pick-card[data-uid]')].filter((el) => !el.querySelector('.card-badge')).slice(0, 2).map((el) => el.dataset.uid));
        check(free2.length === 2, `two free creatures should be listed to fill a loadout (${free2.length})`);
        for (const uid of free2) await page.locator(`.pick .pick-card[data-uid="${uid}"]`).click();
        await click('Save');
        await page.locator('.lo-row[data-loadout="0"] .lo-main').click();
        await shot('trips-chosen');
        check(await dg('__dg.store.save.loadouts[0].length') === 2, 'Loadout 1 should hold the two creatures');
        // Send is in sight without scrolling
        const sendSeen = await page.evaluate(() => { const r = [...document.querySelectorAll('.send-bar button')].find((b) => b.textContent.trim() === 'Send').getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight; });
        check(sendSeen, 'the Send button should be in sight without scrolling');
        await click('Send');
        const cardsOut = await dg('Object.keys(__dg.store.save.cards).length');
        check(await dg('__dg.store.save.expeditions.length') === 1, 'an expedition should be out');
        check(await page.getByRole('button', { name: 'Collect', exact: true }).isHidden(), 'it should not be collectable before it is back');
        await leave();
        await shot('world-trip-out');
        check(/min/.test(await page.locator('.place[data-place="trips"]').getAttribute('aria-label')), 'the signpost should know the time left');
        const timer = await page.evaluate(() => { const el = document.querySelector('.place-label[data-place="trips"]'); return { text: el.innerText.trim(), shown: getComputedStyle(el).display !== 'none' && !el.classList.contains('is-bare'), mark: el.dataset.mark }; });
        check(timer.shown && /^\d+ min$/i.test(timer.text) && !timer.mark, `while an expedition is out, the signpost should show the time left (${JSON.stringify(timer)})`);
        await dg('(async () => { await __dg.store.sync(); __dg.shiftClock(31 * 60 * 1000); await __dg.store.sync(); })()');
        await page.waitForFunction(() => /Back/.test(document.querySelector('.place[data-place="trips"]').getAttribute('aria-label')));
        const back = await page.evaluate(() => { const el = document.querySelector('.place-label[data-place="trips"]'); const img = el.querySelector('img'); return { text: el.innerText.trim(), mark: el.dataset.mark, src: img && img.getAttribute('src'), moves: img && getComputedStyle(img).animationName }; });
        check(back.mark === 'alert' && /mark-alert\.png$/.test(back.src) && back.text === '' && back.moves === 'strip-run', `when it is back, the signpost should show a hopping exclamation mark and no words (${JSON.stringify(back)})`);
        await shot('world-trip-back');
        // (the menu, opened by its address: a tap on the signpost now collects)
        await dg('__dg.ui.go("trips")');
        await page.waitForSelector('.placepanel[data-place="trips"]');
        // (a trip of a loadout is collected on its row: Collect in place of Edit)
        check(await page.locator('.lo-row[data-loadout="0"] .lo-edit').innerText() === 'COLLECT' || /^collect$/i.test(await page.locator('.lo-row[data-loadout="0"] .lo-edit').innerText()), 'the loadout that went should have Collect when it is back');
        await shot('trips-back');
        await leave();
        // a tap on the signpost while it shows '!' collects there and then, and offers to send the same creatures again
        await page.locator('.place[data-place="trips"]').dispatchEvent('click');
        await page.waitForSelector('.opening .exp-again');
        await page.waitForTimeout(400);
        await shot('trips-loot');
        check(await dg('Object.keys(__dg.store.save.cards).length') === cardsOut + 2, 'two creatures should bring back two items');
        await click('Done');
        await visit('chest');
        await tab('Squad');
        check(await page.getByRole('button', { name: 'Best squad' }).count() === 0, 'the Best squad button should be gone');
        await page.evaluate(() => window.__dg.ui.act({ type: 'autoSquad' }));          // (the items go on by hand in the game)
        await page.waitForSelector('.part--e:not(.is-empty), .part--b:not(.is-empty)');
        await shot('squad-geared');
        // the tab's rules are pictures, their words in titles: slot 1's '1st' tag, the match tag on each equipment or
        // blessing of its creature's element (x1.5), family pips under each creature of a family (and, since 0.48.37,
        // the family bonus in a short line: the owner's "bring back a short line")
        {
            const rules = await page.evaluate(async () => {
                const { CARDS } = await import('./js/data/cards.js');
                const { fits } = await import('./js/game/cards.js');
                const { FAMILY_OF } = await import('./js/data/families.js');
                const { T } = await import('./js/data/tuning.js');
                const s = window.__dg.store.save;
                const matched = s.squad.flatMap((slot) => ['e', 'b'].filter((r) => slot[r] && slot.c && fits(CARDS[s.cards[slot[r]].id], CARDS[s.cards[slot.c].id])));
                return {
                    words: document.querySelectorAll('.squad > p:not(.family-line)').length, first: document.querySelectorAll('.squad .slot .first-tag').length,
                    tags: [...document.querySelectorAll('.squad .match-tag')].map((t) => t.textContent), matched: matched.length, x: `x${T.attach.matchPct / 100}`,
                    pips: document.querySelectorAll('.squad .fam-pips').length, families: s.squad.filter((slot) => slot.c && FAMILY_OF[s.cards[slot.c].id]).length,
                };
            });
            check(rules.words === 0 && rules.first === 1 && rules.tags.length === rules.matched && rules.tags.every((t) => t === rules.x) && rules.pips === rules.families,
                `the Squad tab should show its rules as pictures (${JSON.stringify(rules)})`);
        }
        await page.locator('.part:not(.is-empty).part--e .part-main, .part:not(.is-empty).part--b .part-main').first().click();
        await shot('squad-pick-item');
        // the items of the slot creature's element wear the match tag and come first
        {
            const order = await page.evaluate(() => [...document.querySelectorAll('.pick .pick-grid .card')].map((c) => !!c.querySelector('.match-tag')));
            check(order.every((m, i) => i === 0 || m <= order[i - 1]), `the item picker should put the items that match its creature first (${order})`);
        }
        // the inventory's filters: an element narrows the list to it, All brings everything back
        {
            const count = () => page.locator('.pick .pick-grid .card').count();
            const all = await count();
            await page.locator('.pick .filters .chips').first().locator('.chip').nth(2).click();         // water
            const one = await count();
            await page.locator('.pick .filters .chips').first().locator('.chip').first().click();
            check(all >= 1 && one <= all && await count() === all && await page.locator('.pick .filters .chip', { hasText: 'Upgrade' }).count() === 1, `the item picker should filter by element and sort by its upgrades (${all} / ${one})`);
        }
        check(await page.locator('.pick-card .card-badge').count() >= 1, 'the picker should mark the item that is in use');
        await click('Close');
        // ---- teams: five squads are kept; the second is built here and the first is as it was left
        {
            const tabs = () => page.evaluate(() => [...document.querySelectorAll('.squad .team-tab')].map((el) => ({ on: el.classList.contains('is-on'), pips: el.querySelectorAll('.team-pips img').length, label: el.getAttribute('aria-label') })));
            const before = await tabs();
            const first = await dg('__dg.store.save.squad');
            check(before.length === 5 && before[0].on && before.filter((t) => t.on).length === 1 && before[0].pips === first.filter((slot) => slot.c).length && before.slice(1).every((t) => t.pips === 0 && /empty$/.test(t.label)), `there should be five teams, the first in use with its creatures' elements (${JSON.stringify(before)})`);
            await page.locator('.squad .team-tab[data-team="1"]').click();
            await page.waitForSelector('.squad .team-tab[data-team="1"].is-on');
            check(await page.locator('.squad .part:not(.is-empty)').count() === 0 && await dg('__dg.store.save.team') === 1, 'the second team should start empty');
            await page.locator('.squad .slot').first().locator('.part--c .part-main').click();
            await page.locator('.pick-card').first().click();
            await page.waitForSelector('.squad .part--c:not(.is-empty)');
            await shot('squad-team-2');
            const second = await dg('__dg.store.save.squad');
            check(JSON.stringify(await dg('__dg.store.save.teams[0]')) === JSON.stringify(first), 'the first team should be kept as it was');
            await dg('__dg.store.sync()');
            check(await dg('__dg.store.save.team') === 1 && JSON.stringify(await dg('__dg.store.save.squad')) === JSON.stringify(second), 'and the server should keep the teams the same way');
            // the Cave's camp has the squad too, to change team in front of the enemy
            await leave();
            await visit('tent');
            check(await page.locator('.placebody .team-tab').count() === 5 && await page.locator('.placebody .team-tab.is-on[data-team="1"]').count() === 1, 'the camp in the Cave should offer the teams too');
            await page.locator('.placebody .team-tab[data-team="0"]').click();
            await page.waitForSelector('.placebody .team-tab[data-team="0"].is-on');
            await shot('cave-teams');
            check(JSON.stringify(await dg('__dg.store.save.squad')) === JSON.stringify(first) && JSON.stringify(await dg('__dg.store.save.teams[1]')) === JSON.stringify(second), 'back on the first team, both should be as they were left');
            await leave();
            await visit('chest');
            await tab('Squad');
        }
        await tab('Cards');
        await page.waitForSelector('.grid');
        check(await page.locator('.grid .card[data-kind="creature"] .card-socks .sock:not(.is-empty)').count() === 2, 'the two items should show on their creatures');
        await shot('cards-geared');
        await page.locator('.grid .card:not([data-kind="creature"])').first().click();
        await shot('item-detail');
        check(await page.locator('.detail .carry-item').count() === 1, 'an item in use should show its creature');
        const itemStats = await page.evaluate(async () => {
            const { CARDS } = await import('./js/data/cards.js');
            const name = document.querySelector('.detail .card-name-text').textContent;
            return Object.keys(Object.values(CARDS).find((def) => def.name === name).base).length;
        });
        check(await page.locator('.detail .statchip .quality').count() === itemStats, `an item's details should show a quality for each of its stats (${itemStats})`);
        await click('Close');
        // found items in the Forge index: an equipment shows one line per stat it has, and nothing for a stat it has not; a
        // blessing, what it does with the range of its power (its one stat), never its short name (js/ui/card.js designEl)
        await menu('forgebook');
        await page.locator('.index .card:not(.card--hidden)').first().scrollIntoViewIfNeeded();
        await shot('forgebook-found');
        const found = await page.evaluate(async () => {
            const { CARDS } = await import('./js/data/cards.js');
            const { blessingRangeFace } = await import('./js/game/describe.js');
            const defs = Object.values(CARDS);
            return {
                // (what the Forge index holds: no creatures, fish or treasures, and no material found in the world: js/ui/places.js ITEMS)
                want: Object.keys(window.__dg.store.save.index).filter((id) => !['creature', 'fish', 'treasure'].includes(CARDS[id].kind) && !CARDS[id].source).length,
                cards: [...document.querySelectorAll('.index .card:not(.card--hidden)')].map((el) => {
                    const def = defs.find((d) => d.name === el.querySelector('.card-name-text').textContent);
                    return { name: def.name, kind: def.kind, stats: Object.keys(def.base).length, lines: el.querySelectorAll('.card-body .card-stat, .card-body .card-line--bless').length, text: el.querySelector('.card-body').innerText.replace(/\n/g, ' / '),
                        face: el.querySelector('.card-line--bless')?.textContent ?? null, says: def.kind === 'blessing' ? blessingRangeFace(def) : null };
                }),
            };
        });
        check(found.cards.length === found.want && found.want >= 1, `the Forge index should show the ${found.want} items found so far (${found.cards.length})`);
        check(found.cards.every((c) => c.lines === c.stats && !/null|undefined/.test(c.text)), `a found item should show each of its stats once and nothing else (${JSON.stringify(found.cards)})`);
        check(found.cards.every((c) => c.face === c.says), `a found blessing should say what it does, with its range, and no other card should (${JSON.stringify(found.cards.filter((c) => c.face !== c.says))})`);
    }

    // ---- a right click on a creature in a battle opens nothing
    if (won) {
        await enterCave();
        await page.locator('.wild[data-wild^="trail."]').first().click();
        await page.waitForSelector('.battle-panel .battle-bar .btn');
        await page.locator('.fighter--foe').first().click({ button: 'right' });
        check(await page.locator('.overlay').count() === 0, 'a right click on a creature in a battle should open nothing');
        await shot('battle-stage-2');
        await click('Give up');
        await page.locator('.confirm').getByRole('button', { name: 'Give up', exact: true }).click();
        await page.waitForSelector('.battle-panel', { state: 'detached' });
    }

    // ---- the Daily Hunt (its monsters in the Cave's circle), and giving up a battle
    await enterCave();
    await shot('cave-hunt');
    await page.locator('.wild[data-wild^="hunt."]').first().click();
    await page.waitForSelector('.battle-panel .battle-bar .btn');
    await click('Give up');
    await page.locator('.confirm').getByRole('button', { name: 'Give up', exact: true }).click();
    await page.waitForTimeout(200);
    check(await dg('__dg.store.save.battle') === null, 'giving up should end the battle');
    check(await dg('__dg.store.save.daily.done') === false, 'giving up should not count as a win');

    // ---- feeding
    await visit('chest');
    const before = await dg('Object.keys(__dg.store.save.cards).length');
    await page.locator('.grid .card').first().click();
    // the card's info: its value and what it is worth in coins
    const worth = await page.evaluate(() => ({ value: document.querySelector('.worth-value:not(.worth-now)').innerText.trim(), now: document.querySelector('.worth-now')?.innerText.trim() ?? null, lv: document.querySelector('.xpline-lv')?.innerText.trim(), coins: document.querySelector('.worth-coins').innerText }));
    check(/^Value \d+$/.test(worth.value) && /\d+/.test(worth.coins) && (worth.lv === 'LV 1' ? worth.now === null : new RegExp(`^at ${worth.lv} \\d+$`).test(worth.now)), `the card info should show its value, its value at its level past level 1, and its coin worth (${JSON.stringify(worth)})`);
    await click('Feed cards to it');
    await shot('feed');
    const rows = page.locator('.feed .pick-card');
    if (await rows.count()) {
        await rows.first().click();
        await shot('feed-chosen');
        await page.getByRole('button', { name: /^Feed 1$/ }).click();
        await click('Feed them');
        await page.waitForTimeout(300);
        check(await dg('Object.keys(__dg.store.save.cards).length') === before - 1, 'feeding one card should remove exactly one');
        await shot('fed');
    } else {
        await click('Cancel');
    }
    await click('Close');

    // ---- the training ring: the Farm, which runs on the server's clock
    if (won) {
        await visit('farm');
        // each creature's level and XP sit in its own tile on the board, also while the Farm is stopped
        const levelsOn = () => page.evaluate(() => ({
            mine: [...document.querySelectorAll('.farm-arena .unit--mine')].map((u) => /^LV \d+$/.test(u.querySelector('.unit-xp .unit-lv')?.textContent || '') && !!u.querySelector('.unit-xp .xp-fill')),
            foes: document.querySelectorAll('.farm-arena .unit--foe .unit-xp').length,
            loose: document.querySelectorAll('.unit-xp').length - document.querySelectorAll('.farm-arena .unit--mine > .unit-xp').length,
        }));
        const still = await levelsOn();
        check(still.mine.length >= 1 && still.mine.every(Boolean) && still.foes === 0 && still.loose === 0, `a stopped Farm should show the squad with each level under its creature (${JSON.stringify(still)})`);
        await shot('farm');
        await click('Start');
        // the fight on the board should be moving straight away, not only from the second fight on
        await page.waitForSelector('.farm-arena .board');
        // every fight the board takes up is noted, with whether the one before it was played to its end
        await page.evaluate(() => {
            const arena = document.querySelector('.farm-arena');
            window.__fights = [{ no: arena.dataset.fight, cut: false }];
            let ended = arena.dataset.ended;
            // (the changes come in batches, in order: each is read with the value it replaced)
            new MutationObserver((records) => {
                for (const r of records) {
                    if (r.attributeName === 'data-ended') ended = r.oldValue === '1' ? '0' : '1';
                    else window.__fights.push({ no: arena.dataset.fight, was: r.oldValue, cut: ended !== '1' });
                }
            }).observe(arena, { attributes: true, attributeFilter: ['data-fight', 'data-ended'], attributeOldValue: true });
        });
        const log0 = await page.locator('.farm-arena .board-log').innerText();
        await page.waitForFunction((was) => document.querySelector('.farm-arena .board-log')?.innerText !== was, log0, { timeout: 8000 }).catch(() => check(false, 'the Farm board should start playing the fight as soon as the Farm starts'));
        const xp0 = await dg('Object.values(__dg.store.save.cards).reduce((a, c) => a + c.xp, 0)');
        await dg('(async () => { await __dg.store.sync(); __dg.shiftClock(90 * 1000); await __dg.store.sync(); })()');
        await page.waitForTimeout(1500);
        await shot('farm-running');
        const running = await levelsOn();
        check(running.mine.length >= 1 && running.mine.every(Boolean) && running.foes === 0 && running.loose === 0, `a running Farm should show each level under its creature (${JSON.stringify(running)})`);
        const f = await dg('__dg.store.save.farm');
        const farmSays = (await page.locator('.farm-won').innerText()).replace(/\s+/g, ' ').trim();
        check(farmSays === `${f.wins} ${f.wins === 1 ? 'game' : 'games'} won in stage 1`, `the Farm should say how many games were won in the stage (it says "${farmSays}")`);
        check(f.wins + f.losses >= 1, 'the Farm should have fought at least once');
        const xp1 = await dg('Object.values(__dg.store.save.cards).reduce((a, c) => a + c.xp, 0)');
        check(f.wins === 0 || xp1 > xp0, 'a Farm win should give XP');
        note(`farm: ${f.wins} won, ${f.losses} lost, XP ${xp0} -> ${xp1}`);
        // The clock went on by a minute and a half in the middle of the first fight, and the server answered:
        // that fight is still played to its end, with one side down, before the board takes up another.
        const firstNo = await page.evaluate(() => window.__fights[0].no);
        check(await page.evaluate((no) => document.querySelector('.farm-arena').dataset.fight === no, firstNo), 'the fight on the board should go on when the server answers in the middle of it');
        await page.waitForFunction(() => document.querySelector('.farm-arena').dataset.ended === '1', null, { timeout: 45000 })
            .catch(async () => check(false, `the fight on the Farm's board should come to its end (${await page.evaluate(() => JSON.stringify({ fights: window.__fights, arena: { ...document.querySelector('.farm-arena')?.dataset }, log: document.querySelector('.farm-arena .board-log')?.innerText, route: window.__dg.ui.route, farm: window.__dg.store.save.farm }))})`));
        const ending = await page.evaluate(() => ['mine', 'foe'].map((side) => { const u = [...document.querySelectorAll(`.farm-arena .unit--${side}`)]; return u.length > 0 && u.every((x) => x.classList.contains('is-down')); }));
        check(ending.filter(Boolean).length === 1, `at its end, one side of the fight should be down (${JSON.stringify(ending)})`);
        await shot('farm-fight-ended');
        await page.waitForFunction(() => window.__fights.length >= 2, null, { timeout: 45000 }).catch(() => check(false, 'the board should take up the next fight after the one it showed'));
        const fights = await page.evaluate(() => window.__fights);
        check(fights.every((x) => !x.cut), `no fight on the Farm's board should be cut short (${JSON.stringify(fights)})`);
        // a fight won on the board counts at once (levels and the count), before the server's answer pays it
        await page.evaluate(async () => { window.__levelInfo = (await import('./js/game/cards.js')).levelInfo; });
        const early = await page.waitForFunction(() => {
            const a = document.querySelector('.farm-arena');
            const save = window.__dg.store.save;
            const won = a?.dataset.ended === '1' && Number(a.dataset.fight) >= save.counters.farm && [...a.querySelectorAll('.unit--foe')].every((u) => u.classList.contains('is-down'));
            if (!won) return false;
            const said = Number((document.querySelector('.farm-won')?.innerText.match(/\d+/) || [])[0]);
            const lv = [...a.querySelectorAll('.unit--mine .unit-xp')].map((el) => el.title);
            const real = save.squad.filter((sl) => save.cards[sl.c]).map((sl) => { const l = window.__levelInfo(save.cards[sl.c].xp); return `Level ${l.level}: ${l.into}`; });
            return { said, wins: save.farm.wins, lv, real, moved: lv.some((t, i) => !t.startsWith(real[i]) && !/highest/.test(t)) };
        }, null, { timeout: 60000, polling: 100 }).then((r) => r.jsonValue(), () => null);
        if (early) check(early.said === early.wins + 1 && early.moved, `a fight just won on the board should count at once, its XP on the level bars too, before the server pays it (${JSON.stringify(early)})`);
        else note('farm: no fight was won on the board ahead of the server in a minute (nothing to check)');
        await leave();
        await shot('world-farming');
        check(await page.locator('.mini--mine').count() >= 1 && await page.locator('.mini--foe').count() >= 1, 'with the Farm on, the squad should be seen sparring in the training ring');
        // (the Farm went on fighting while the board was watched: the count is read again)
        const wonNow = await dg('__dg.store.save.farm.wins');
        const wonText = `${wonNow} ${wonNow === 1 ? 'game' : 'games'} won in stage 1`;
        check((await page.locator('.place[data-place="farm"]').getAttribute('aria-label')).includes(wonText), `the ring should know "${wonText}" (${await page.locator('.place[data-place="farm"]').getAttribute('aria-label')})`);
        const mark = await page.evaluate(() => { const el = document.querySelector('.place-label[data-place="farm"]'); const img = el.querySelector('img'); const b = el.querySelector('.strip').getBoundingClientRect(); return { src: img.getAttribute('src'), text: el.innerText.trim(), w: b.width, h: b.height, moves: getComputedStyle(img).animationName, k: Number(getComputedStyle(document.querySelector('.world')).getPropertyValue('--k')) }; });
        check(/mark-fight\.png$/.test(mark.src) && mark.text === '' && mark.moves === 'strip-run', `a running Farm should show swords meeting, and no words (${JSON.stringify(mark)})`);
        check(mark.w > 20 && mark.h > 20, `and the mark should be large enough to see (${mark.w}x${mark.h})`);
    }

    // ---- five hours away
    const coins0 = await dg('__dg.store.save.coins');
    const xpAway0 = await dg('Object.values(__dg.store.save.cards).reduce((a, c) => a + c.xp, 0)');
    await dg('(async () => { await __dg.store.sync(); __dg.shiftClock(5 * 3600 * 1000); await __dg.store.sync(); })()');
    // (no "While you were away" since 0.48.23: what the Farm won is simply there)
    await page.waitForTimeout(1500);
    check(await page.locator('.away').count() === 0, 'no "While you were away" window should open');
    const coins1 = await dg('__dg.store.save.coins');
    check(coins1 > coins0, 'five hours of Farm while away should pay coins');
    check(await dg('Object.values(__dg.store.save.cards).reduce((a, c) => a + c.xp, 0)') > xpAway0, 'and XP');
    note(`away: coins ${coins0} -> ${coins1}`);

    // ---- the shop: nothing but each pack's picture, its name, and on the button its price and what is left this week;
    // the day's deal first, marked, at half price; the packs the level has not opened last, with their levels
    await visit('shop');
    await shot('shop');
    const offers = await page.evaluate(() => [...document.querySelectorAll('.offer')].map((el) => ({ pack: el.dataset.pack, text: el.innerText.replace(/\s+/g, ' ').trim(), deal: el.classList.contains('event-offer--deal') })));
    const sold = await page.evaluate(async () => {
        const { openPacks, shopDeal } = await import('./js/game/shop.js');
        const { dateKey } = await import('./js/ui/platform.js');
        return { open: openPacks(window.__dg.store.save), deal: shopDeal(window.__dg.store.save, dateKey()) };
    });
    check(sold.open.join() === 'starter,beginner' && sold.open.includes(sold.deal), `level 15 should open the Starter and Beginner Packs at the Shop, one of them the day's deal (${JSON.stringify(sold)})`);
    {
        const name = { starter: 'STARTER PACK', beginner: 'BEGINNER PACK', advanced: 'ADVANCED PACK', epic: 'EPIC PACK' };
        const cell = (p) => (p === 'advanced' ? `${name[p]} LV 20` : p === 'epic' ? `${name[p]} LV 30`
            : p === 'starter' ? (p === sold.deal ? 'DAILY DEAL −50% STARTER PACK 150 75 5 LEFT' : 'STARTER PACK 150 5 LEFT')
                : (p === sold.deal ? 'DAILY DEAL −50% BEGINNER PACK 200 100 3 LEFT' : 'BEGINNER PACK 200 3 LEFT'));
        const order = [sold.deal, ...sold.open.filter((p) => p !== sold.deal), 'advanced', 'epic'];
        // (what is read off the screen is in capitals where the page draws it so)
        check(JSON.stringify(offers.map((o) => [o.pack, o.text.toUpperCase(), o.deal])) === JSON.stringify(order.map((p) => [p, cell(p), p === sold.deal])), `an offer should be a name, a price and what is left this week and nothing else, the deal first (${JSON.stringify(offers)})`);
        const all = (await page.locator('.screen.shop').innerText()).replace(/\s+/g, ' ').trim().toUpperCase();
        check(/^NEW STOCK IN (\d DAYS|\d+ H|\d+ MIN|LESS)/.test(all) && all.endsWith(order.map(cell).join(' ')), `and the shop should say nothing else but when the new stock comes (${all})`);
    }
    // a press on the pack's picture shows what is in it
    await page.locator('.offer[data-pack="starter"] .offer-pack').click();
    await page.waitForSelector('.odds');
    const odds = (await page.locator('.odds-list').innerText()).replace(/\s+/g, ' ').trim();
    check(odds === 'Common 60% Basic 27% Uncommon 13% 1%', `the Starter Pack's sheet should give its odds, and no words (${odds})`);
    await page.waitForSelector('.odds');
    await shot('shop-odds');
    await click('Close');
    const buy = page.locator('.offer[data-pack="starter"] .offer-buy');
    check(await buy.isEnabled(), 'five hours of coins should be enough for a Starter Pack');
    if (await buy.isEnabled()) {
        const packs0 = await dg('__dg.store.save.packs.starter');
        const price = sold.deal === 'starter' ? 75 : 150;
        await buy.click();
        await shot('shop-bought');
        { const c2 = await dg('__dg.store.save.coins'); check(c2 === coins1 - price, `buying a pack should cost its price, the day's deal taken off (${coins1} -> ${c2})`); }
        check(await dg('__dg.store.save.packs.starter') === packs0 + 1, 'and add a Starter Pack');
        // (exact: a pack the Shop sells from a later level has a button titled 'Opens at level 10', not an Open)
        check(await page.locator('.shop .held-pack').count() === 0 && await page.locator('.shop').getByRole('button', { name: 'Open', exact: true }).count() === 0, 'a pack bought should not lie in the shop: it goes to the chest');
        check((await page.locator('.offer[data-pack="starter"] .event-left').innerText()).trim() === '4 left', 'and one fewer should be left this week');
        await leave();
    }
    // ---- the Beginner Pack: won (given here, as the Cave would), it holds nothing Common
    await visit('shop');
    await dg('(async () => { await __dg.store.sync(); __dg.shiftClock(8 * 3600 * 1000); await __dg.store.sync(); })()');
    await dg('__dg.store.sync()');
    await page.evaluate(() => {
        const cloud = JSON.parse(localStorage.getItem('dreamgravity.fakecloud'));
        const row = cloud.db.saves[cloud.user.id];
        row.rev += 1;
        row.data.packs = { ...row.data.packs, beginner: (row.data.packs.beginner || 0) + 1 };
        localStorage.setItem('dreamgravity.fakecloud', JSON.stringify(cloud));
    });
    await dg('__dg.store.sync()');
    check(await dg('__dg.store.save.packs.beginner') === 1, 'a Beginner Pack won should be held');
    {
        await toastGone().catch(() => {});
        // what was bought lies in the chest, under Items, with a count on each kind of pack
        await leave();
        await visit('chest');
        await tab('Items');
        await page.waitForSelector('.items .held-pack');
        const lying = await page.evaluate(() => [...document.querySelectorAll('.items .held-pack[data-pack]')].map((b) => `${b.dataset.pack} ${b.querySelector('.held-n').textContent}`));
        const packsNow = await dg('__dg.store.save.packs');
        check(lying.join() === ['mutated_advanced', 'mutated_beginner', 'mutated', 'advanced', 'beginner', 'starter'].filter((id) => packsNow[id] > 0).map((id) => `${id} x${packsNow[id]}`).join(), `Items should show every pack held with its count (${lying.join(', ')})`);
        check(await page.locator('.chest .panel--call').count() === 0, 'the chest shows no "packs are waiting" panel');
        // a golden and a rainbow card beside a plain one of the same rolls: drawn here to look at, never put in the save
        const looks = await page.evaluate(async () => {
            const { cardEl } = await import('./js/ui/card.js');
            const row = document.createElement('div');
            row.className = 'grid';
            row.id = 'variations';
            const card = (m) => ({ id: 'ember_fox', n: 9000, q: { damage: 50, health: 50 }, xp: 0, at: 0, ...(m ? { m } : {}) });
            row.append(cardEl(card()), cardEl(card('gold')), cardEl(card('rainbow')));
            // (beside the chest, not in it: the page compares the chest with a fresh one when the Farm's progress comes)
            const items = document.querySelector('.items');
            items.kept = true;
            const beside = document.createElement('div');
            beside.className = 'screen';
            beside.append(row);
            items.closest('.placebody').append(beside);
            await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
            return [...row.children].map((el) => ({
                m: el.dataset.mutation || '',
                stats: [...el.querySelectorAll('.card-name-stats .card-stat')].map((x) => Number(x.textContent)),
                layers: el.querySelectorAll('.card-fx').length,
                blend: el.querySelector('.card-fx--frame') ? getComputedStyle(el.querySelector('.card-fx--frame')).mixBlendMode : '',
                moves: el.querySelector('.card-fx') ? getComputedStyle(el.querySelector('.card-fx')).animationName : '',
                shine: el.querySelectorAll('.card-shine').length, sparks: el.querySelectorAll('.card-sparks > i').length,
                label: el.getAttribute('aria-label'),
            }));
        });
        await shot('chest-items');
    { const wide = await sideways(page); check(!wide, `the chest items should not scroll sideways (${wide})`); }
        const [plain, gold, rainbow] = looks;
        check(plain.layers === 0 && gold.layers === 2 && rainbow.layers === 2 && gold.blend === 'color', `a golden and a rainbow card should each have two layers of colour, a plain card none (${JSON.stringify(looks.map((l) => [l.m, l.layers, l.blend]))})`);
        // (the plain card's own number is rounded down already: the true one lies between it and the next)
        const times = (card, f) => card.stats.every((n, i) => n >= Math.floor(plain.stats[i] * f) && n <= Math.floor((plain.stats[i] + 1) * f));
        check(times(gold, 1.25) && times(rainbow, 1.5), `golden stats should be 1.25 times and rainbow 1.5 times the plain card's (${JSON.stringify(looks.map((l) => l.stats))})`);
        check(gold.shine === 1 && gold.sparks === 4 && gold.moves === 'none', 'a golden card should have its band of light and sparkles, and colours that stay as they are');
        check(rainbow.moves === 'card-hue' && rainbow.shine === 0 && rainbow.sparks === 0, `a rainbow card's colours should turn in place, with nothing crossing it (${rainbow.moves})`);
        check(/^Golden Ember Fox/.test(gold.label) && /^Rainbow Ember Fox/.test(rainbow.label) && /^Ember Fox/.test(plain.label), 'a variation should say so in its label');
        const redrawn = await page.evaluate(() => { const kept = document.querySelector('.items')?.kept; document.getElementById('variations')?.parentElement.remove(); if (kept) return null; return { hash: location.hash, toasts: [...document.querySelectorAll('.toast')].map((t) => t.innerText), body: document.body.className, items: !!document.querySelector('.items') }; });
        check(!redrawn, `nothing should draw the chest anew while it is looked at (${JSON.stringify(redrawn)})`);
        await page.locator('.held-pack[data-pack="beginner"]').click();
        await page.waitForSelector('.pack-open');
        const before = await dg('Object.keys(__dg.store.save.cards)');
        const stacksBefore = await dg('({ ...(__dg.store.save.stacks || {}) })');
        await page.locator('.pack-open').click();
        await page.waitForSelector('.opening-cards .card--back');
        await click('Turn all over');
        await page.waitForFunction(() => !document.querySelector('.opening-cards .card--back'), null, { timeout: 5000 });
        await page.waitForTimeout(300);
        const got = await page.evaluate(async ([had, st]) => {
            const { CARDS } = await import('./js/data/cards.js');
            const s = window.__dg.store.save;
            // (a material on top is a count: one more of it)
            const more = Object.entries(s.stacks || {}).flatMap(([id, n]) => Array(Math.max(0, n - (st[id] || 0))).fill(id));
            return [...Object.keys(s.cards).filter((uid) => !had.includes(uid)).map((uid) => s.cards[uid].id), ...more].map((id) => { const d = CARDS[id]; return { name: d.name, kind: d.kind, rarity: d.rarity }; });
        }, [before, stacksBefore]);
        await shot('beginner-opened');
        const fighters = got.filter((c) => c.kind === 'creature');
        check(fighters.length === 3 && fighters.every((c) => ['basic', 'uncommon', 'rare'].includes(c.rarity)), `a Beginner Pack should hold three creatures, none of them Common (${JSON.stringify(got)})`);
        check(got.length === 3 || (got.length === 4 && got.filter((c) => c.kind === 'material').length === 1), `and at most one extra card, a material (${JSON.stringify(got)})`);
        check(await page.locator('.opening-cards .card').count() === got.length, 'every card of the pack should be shown');
        note(`beginner pack: ${got.map((c) => `${c.name} (${c.rarity})`).join(', ')}`);
        await page.locator('.opening').getByRole('button', { name: /^(Done|Open next)/ }).last().click();
    }
    await leave();

    // ---- a Mutated Pack (handed over by the stand-in server, as the Daily Hunt would): golden and rainbow
    //      cards, each numbered in a count of its own and kept under a key that says so
    {
        await page.evaluate(() => {
            const cloud = JSON.parse(localStorage.getItem('dreamgravity.fakecloud'));
            const data = cloud.db.saves[cloud.user.id].data;
            data.packs.mutated = (data.packs.mutated || 0) + 1;
            localStorage.setItem('dreamgravity.fakecloud', JSON.stringify(cloud));
        });
        await dg('__dg.store.sync()');
        await visit('chest');
        await tab('Items');
        const before = await dg('Object.keys(__dg.store.save.cards)');
        const plainCounts = await page.evaluate(() => JSON.parse(localStorage.getItem('dreamgravity.fakecloud')).db.serials);
        await page.locator('.held-pack[data-pack="mutated"]').click();
        await page.waitForSelector('.pack-open');
        await page.locator('.pack-open').click();
        await page.waitForSelector('.opening-cards .card--back');
        await click('Turn all over');
        await page.waitForFunction(() => !document.querySelector('.opening-cards .card--back'), null, { timeout: 5000 });
        await page.waitForTimeout(300);
        await shot('mutated-opened');
        const got = await page.evaluate((had) => Object.entries(window.__dg.store.save.cards).filter(([uid]) => !had.includes(uid)).map(([uid, c]) => ({ uid, id: c.id, n: c.n, m: c.m })), before);
        check(got.length === 3 && got.every((c) => ['gold', 'rainbow'].includes(c.m)), `a Mutated Pack should hold three golden or rainbow cards (${JSON.stringify(got)})`);
        check(got.every((c) => c.uid === `${c.id}__${c.m}#${c.n}` && c.n === 1), `each should be the first of its own count, under a key that names it (${JSON.stringify(got)})`);
        const ledger = await page.evaluate(() => JSON.parse(localStorage.getItem('dreamgravity.fakecloud')).db);
        check(got.every((c) => ledger.serials[`${c.id}__${c.m}`] === 1 && (ledger.serials[c.id] || 0) === (plainCounts[c.id] || 0)), 'the server should count them apart from the plain cards of their design');
        check(await page.locator('.opening-cards .card--gold, .opening-cards .card--rainbow').count() === 3, 'and all three should be shown with their look');
        check((await page.locator('.opening-cards .card').first().getAttribute('aria-label')).includes('number 1'), 'a golden card should show its own number');
        await page.locator('.opening').getByRole('button', { name: /^(Done|Open next)/ }).last().click();
        await leave();
        // one of them goes into the squad like any card, and the server takes its key
        const mine = got[0].uid;
        const was = await dg('__dg.store.save.squad[0].c');
        await page.evaluate((uid) => window.__dg.ui.act({ type: 'setSquad', slot: 0, role: 'c', uid }), mine);
        await dg('__dg.store.sync()');
        check(await dg('__dg.store.save.squad[0].c') === mine, `a golden card should go into the squad under its key (${await dg('__dg.store.save.squad[0].c')})`);
        await page.evaluate((uid) => window.__dg.ui.act({ type: 'setSquad', slot: 0, role: 'c', uid }), was);
        await dg('__dg.store.sync()');
        check(await dg('__dg.store.save.squad[0].c') === was, 'and the squad should be as it was again');
        // the index knows them: each is shown in its colours under its own tab, with how often it was found
        await menu('book');
        for (const m of ['gold', 'rainbow']) {
            const mine = got.filter((c) => c.m === m);
            await page.locator(`.index-kinds .chip[data-mutation="${m}"]`).click();
            const shown = await page.evaluate((cls) => ({ found: [...document.querySelectorAll(`.fish-cards .card.card--${cls}`)].map((el) => `${el.querySelector('.card-name-text').textContent}:${el.querySelector('.card-value--note').textContent}`), hidden: document.querySelectorAll('.fish-cards .card--hidden').length, tab: document.querySelector('.index-kinds .chip.is-on .chip-n').textContent }), m);
            const ids = new Set(mine.map((c) => c.id));
            check(shown.found.length === ids.size && shown.hidden === VARY - ids.size && shown.tab === `${ids.size}/${VARY}` && shown.found.every((t) => /:x[12]$/.test(t)), `the ${m} tab of the index should show the ${ids.size} found, in their colours (${JSON.stringify(shown)})`);
            if (mine.length) {
                await shot(`book-${m}-found`);
                await page.locator(`.fish-cards button.card--${m}`).first().click();
                check(/^(golden|rainbow) /i.test(await page.locator('.detail .head').first().innerText()) && await page.locator(`.detail .card--${m}`).count() === 1, `a ${m} card of the index should open as that card`);
                await click('Close');
            }
        }
        await page.locator('.index-kinds .chip[data-mutation="none"]').click();
        await leave();
    }

    // ---- the Forge: with a material of each element in hand, it makes an Elemental Totem of them
    {
        const junk = ['charcoal', 'driftwood', 'pebble', 'feather'];
        await page.evaluate((ids) => {
            const cloud = JSON.parse(localStorage.getItem('dreamgravity.fakecloud'));
            const data = cloud.db.saves[cloud.user.id].data;
            const rows = (cloud.db.saveCards ||= {})[cloud.user.id] ||= {};          // (a save's cards are rows: js/game/cardrows.js, packed)
            ids.forEach((id, i) => { if (i < 3) rows[`${id}#900`] = { at: data.started || 1 }; });
            cloud.db.saves[cloud.user.id].rev += 1;          // (as any write does: the page then gets the whole save, not changes to its own)
            localStorage.setItem('dreamgravity.fakecloud', JSON.stringify(cloud));
        }, junk);
        await dg('__dg.store.sync()');
        await visit('forge');
        await pickRecipe('totem');
        check(await page.locator('.forge-craft .work-in .work-need.is-ok').count() === 3 && await page.locator('.forge-craft .work-go .btn--go').isDisabled(), 'with three of the four materials the recipe should still be closed');
        await leave();
        await page.evaluate(() => {
            const cloud = JSON.parse(localStorage.getItem('dreamgravity.fakecloud'));
            const data = cloud.db.saves[cloud.user.id].data;
            ((cloud.db.saveCards ||= {})[cloud.user.id] ||= {})['feather#900'] = { at: data.started || 1 };       // (a card's row, packed)
            data.coins = (data.coins || 0) + 1000;          // (the totem costs coins too: T.recipes.totem.coins)
            cloud.db.saves[cloud.user.id].rev += 1;
            localStorage.setItem('dreamgravity.fakecloud', JSON.stringify(cloud));
        });
        await dg('__dg.store.sync()');
        await visit('forge');
        await pickRecipe('totem');
        check(await page.locator('.forge-craft .work-in .work-need.is-ok').count() === 4 && await page.locator('.forge-craft .work-go .btn--go').isEnabled(), 'with all four materials the recipe should be open');
        await shot('forge-ready');
        await page.locator('.forge-craft .work-go .btn--go').click();
        await page.waitForSelector('.opening-cards .card');
        await page.waitForTimeout(300);
        await shot('forge-made');
        const made = await page.evaluate((ids) => { const s = window.__dg.store.save; const cards = Object.values(s.cards); return { totem: cards.filter((c) => c.id === 'elemental_totem').map((c) => c.n), junk: ids.reduce((a, id) => a + (s.stacks?.[id] || 0), 0) + cards.filter((c) => ids.includes(c.id)).length, label: document.querySelector('.opening-cards .card').getAttribute('aria-label') }; }, junk);
        check(made.totem.join() === '1' && made.junk === 0 && /Elemental Totem, Rare equipment/.test(made.label), `crafting should use the four materials up and give the first Elemental Totem (${JSON.stringify(made)})`);
        check((await page.evaluate(() => JSON.parse(localStorage.getItem('dreamgravity.fakecloud')).db.serials.elemental_totem)) === 1, 'and the server should have numbered it');
        await page.locator('.opening').getByRole('button', { name: 'Done' }).click();
        check(await page.locator('.forge-craft .work-in .work-need.is-ok').count() === 0 && await page.locator('.forge-craft .work-go .btn--go').isDisabled(), 'after that the recipe should be closed again');
        // the totem counts as a match on a creature of any element
        const fit = await page.evaluate(async () => {
            const { unitOf, statsOf } = await import('./js/game/cards.js');
            const { T } = await import('./js/data/tuning.js');
            const s = window.__dg.store.save;
            const totem = Object.values(s.cards).find((c) => c.id === 'elemental_totem');
            return s.squad.filter((slot) => slot.c).map((slot) => unitOf(s.cards[slot.c], totem, null).dmg - unitOf(s.cards[slot.c], null, null).dmg === Math.floor(statsOf(totem).damage * T.attach.matchPct / 100));
        });
        check(fit.length >= 1 && fit.every(Boolean), `the totem should count in full on every creature of the squad (${fit})`);
        // ---- upgrading it: the Upgrade tab, the totem's sheet, +1 (always works), the burst, +1 on its card
        await page.evaluate(() => {
            const cloud = JSON.parse(localStorage.getItem('dreamgravity.fakecloud'));
            const data = cloud.db.saves[cloud.user.id].data;
            for (const n of [901, 902]) ((cloud.db.saveCards ||= {})[cloud.user.id] ||= {})[`pebble#${n}`] = { at: data.started || 1 };     // (cards' rows, packed)
            cloud.db.saves[cloud.user.id].rev += 1;
            data.owed = { forge_charm: 1 };          // (owed: a count, given at the next request)
            data.coins = Math.max(data.coins, 5000);
            localStorage.setItem('dreamgravity.fakecloud', JSON.stringify(cloud));
        });
        await dg('__dg.store.sync()');
        await page.locator('.forge-tabs .seg-b', { hasText: 'Upgrade' }).click();
        await page.waitForSelector('.up-grid .card');
        check(await page.locator('.up-grid .filters .chip', { hasText: 'Blessings' }).count() === 0 && await page.locator('.up-grid .filters .chip', { hasText: 'Upgrade' }).count() === 1, 'the Upgrade tab should have the inventory\'s filters and sorts, and equipment only (blessings: the Magic shop)');
        await shot('forge-upgrades');
        await page.locator('.up-grid .card[aria-label^="Elemental Totem"]').first().click();
        await page.waitForSelector('.forge-upwork .work-go .btn--go');
        const sheet = await page.evaluate(() => ({ chance: document.querySelector('.forge-chance').dataset.chance, verb: document.querySelector('.forge-upwork .work-go .btn--go').textContent.replace(/\s+/g, ' ').trim(), next: document.querySelector('.forge-upwork .work-out .card .card-up')?.textContent, charm: !!document.querySelector('.forge-charm'), on: !document.querySelector('.forge-upwork .work-go .btn--go').disabled }));
        check(sheet.chance === '100' && /Upgrade to \+1$/.test(sheet.verb) && sheet.next === '+1' && sheet.charm && sheet.on, `the totem should go into the forge: +1 at 100%, the card at +1 coming out, the Forge Charm to tap (${JSON.stringify(sheet)})`);
        await shot('forge-upgrade');
        await page.locator('.forge-upwork .work-go .btn--go').click();
        await page.waitForSelector('.up-burst--win');
        await page.waitForTimeout(500);
        await shot('forge-upgraded');
        const after = await page.evaluate(() => { const t = Object.values(window.__dg.store.save.cards).find((c) => c.id === 'elemental_totem'); return { u: t.u, face: document.querySelector('.forge-up-card .card .card-up')?.textContent, pebbles: window.__dg.store.save.stacks?.pebble || 0, chance: document.querySelector('.forge-chance').dataset.chance }; });
        check(after.u === 1 && after.face === '+1' && after.pebbles === 1 && Number(after.chance) < 100, `the upgrade should work, show +1 on the card, use one material and offer +2 at less (${JSON.stringify(after)})`);
        await leave();
    }

    // ---- the campfire: the world map, with the Outpost and six places still to come
    await visit('map');
    await page.waitForSelector('.map-land img');
    await page.waitForTimeout(200);
    const heroAtFire = await page.evaluate(() => ({ flipped: !!document.querySelector('.actor--me .actor-clip.is-flipped'), hero: window.__dg.world.hero }));
    check(heroAtFire.flipped, 'at the campfire the hero should stand beside it and look at it');
    // the whole land, larger than its window: the player's place in the middle, the rest dragged into sight
    const mapView = () => page.evaluate(() => {
        const view = document.querySelector('.map-view');
        const box = view.getBoundingClientRect();
        const shown = (b) => b.left >= box.left - 1 && b.right <= box.right + 1 && b.top >= box.top - 1 && b.bottom <= box.bottom + 1;
        const places = [...document.querySelectorAll('.map-place')].map((el) => { const b = el.getBoundingClientRect(); return { id: el.dataset.place, soon: el.classList.contains('is-soon'), here: el.classList.contains('is-here'), shown: shown(b), mid: [(b.left + b.right) / 2 - box.left, (b.top + b.bottom) / 2 - box.top], w: b.width }; });
        const labels = [...document.querySelectorAll('.map-label')].map((el) => { const b = el.getBoundingClientRect(); return { text: el.innerText.replace(/\s+/g, ' ').trim(), l: b.left, t: b.top, r: b.right, b: b.bottom }; });
        return { places, labels, box: { l: box.left, r: box.right, t: box.top, b: box.bottom, w: box.width, h: box.height }, scroll: [view.scrollLeft, view.scrollTop], room: [view.scrollWidth - view.clientWidth, view.scrollHeight - view.clientHeight], zoom: !!document.querySelector('.map-zoom'), k: getComputedStyle(view).getPropertyValue('--k').trim() };
    });
    const mapClash = (labels) => labels.flatMap((a, i) => labels.slice(i + 1).filter((b) => a.l < b.r && b.l < a.r && a.t < b.b && b.t < a.b).map((b) => `${a.text}/${b.text}`));
    const map0 = await mapView();
    check(JSON.stringify(map0.places.map((p) => [p.id, p.here, p.soon])) === JSON.stringify([['outpost', true, false], ['lake', false, false], ['plaza', false, false], ['neighborhood', false, true], ['forest', false, false], ...['lumberyard', 'beach', 'mountains', 'river', 'hollow'].map((id) => [id, false, true])]), `the map should have the Outpost, the Lake, the Plaza and the Forest to go to (level 15 by now; the Mountains open at 16), and six places not open yet (Giant's Hollow: its switch starts off, till the owner switches it on after its SQL) (${JSON.stringify(map0.places)})`);
    check(!map0.zoom && map0.places.every((p) => p.w >= 60), `the map should have no zoom button, and every place should be large enough to press (k ${map0.k}, ${JSON.stringify(map0.places.map((p) => [p.id, p.w]))})`);
    const atHome = map0.places.find((p) => p.here);
    check(atHome.shown && Math.abs(atHome.mid[0] - map0.box.w / 2) < map0.box.w * 0.2, `the map should open with the player's place in the middle (${JSON.stringify({ atHome, box: map0.box })})`);
    // the land's whole height in sight, nothing of it under the border or the title
    const land = await page.evaluate(() => { const v = document.querySelector('.map-view').getBoundingClientRect(); const l = document.querySelector('.map-land').getBoundingClientRect(); const head = document.querySelector('.placepanel[data-place="map"] .placehead').getBoundingClientRect(); return { top: l.top - v.top, cut: l.bottom - v.bottom, under: head.bottom - v.top, h: l.height }; });
    check(land.top >= -1 && land.cut <= 1 && land.under <= 1, `the whole height of the land should be in sight (${JSON.stringify(land)})`);
    check(map0.box.h >= 330 && map0.box.l >= 0 && map0.box.r <= SIZES[name].width && await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `the map should take more of the screen, and not make the page wider than it (${JSON.stringify(map0.box)})`);
    // (a place where something waits says how many in place of Go there: js/ui/places.js alertsByScene)
    check(JSON.stringify(map0.labels.map((l) => l.text.toUpperCase().replace(/ \d+ READY$/, ' GO THERE').replace(/^(GIANT'S HOLLOW) .*$/, '$1'))) === JSON.stringify(['OUTPOST YOU ARE HERE', 'LAKE GO THERE', 'PLAZA GO THERE', 'NEIGHBORHOOD COMING SOON', 'FOREST GO THERE', 'LUMBERYARD COMING SOON', 'BEACH COMING SOON', 'MOUNTAINS LV 16', 'RIVER LV 30', "GIANT'S HOLLOW"]) && !mapClash(map0.labels).length, `each place should have its name plate, none over another (${JSON.stringify(map0.labels.map((l) => l.text))} ${mapClash(map0.labels).join(', ')})`);
    await shot('world-map');
    // dragged with the mouse: the land moves under it (to the right if it can, so the west comes into sight),
    // and a drag that ends on a place goes nowhere
    if (map0.room[0] > 0) {
        const rightward = map0.scroll[0] > 0;
        const y = map0.box.t + map0.box.h * 0.75;
        const [from, to] = rightward ? [map0.box.l + 20, map0.box.r - 20] : [map0.box.r - 20, map0.box.l + 20];
        await page.mouse.move(from, y);
        await page.mouse.down();
        await page.mouse.move((from + to) / 2, y, { steps: 6 });
        await page.mouse.move(to, y, { steps: 6 });
        await page.mouse.up();
        const map1 = await mapView();
        const moved = map0.scroll[0] - map1.scroll[0];
        const forest = (m) => m.places.find((p) => p.id === 'forest');
        check((rightward ? moved > 20 : moved < -20) && await dg('__dg.ui.scene') === 'outpost' && await page.locator('.placepanel[data-place="map"]').isVisible(), `a drag should move the land under the mouse, and go nowhere (${JSON.stringify({ rightward, before: map0.scroll, after: map1.scroll })})`);
        check(!rightward || forest(map1).mid[0] > forest(map0).mid[0] + 20, `dragged to the right, the west and the Forest should come into sight (${JSON.stringify([forest(map0).mid, forest(map1).mid])})`);
        if (rightward) await shot('world-map-dragged');
        // the game redraws an open menu now and then (a move of its own, the Farm's): a map moved stays where it was
        await page.evaluate(() => { document.querySelector('.map-view').dataset.old = '1'; window.__dg.ui.refresh(); });
        await page.waitForTimeout(300);
        const map2 = await mapView();
        check(await page.evaluate(() => !document.querySelector('.map-view').dataset.old) && Math.abs(map2.scroll[0] - map1.scroll[0]) <= 2, `a map moved should stay where it was when drawn anew (${map1.scroll} -> ${map2.scroll})`);
        await page.mouse.move(to, y);
        await page.mouse.down();
        await page.mouse.move(from, y, { steps: 10 });
        await page.mouse.up();
    }
    // a drag that begins on the map and is let go outside its menu (on the backdrop) does not close it
    {
        const panel = await page.locator('.placepanel[data-place="map"]').boundingBox();
        const vp = page.viewportSize();
        const out = [Math.max(2, panel.x - 12), Math.min(vp.height - 2, panel.y + panel.height + 12)];
        if (out[0] < panel.x || out[1] > panel.y + panel.height) {
        await page.mouse.move(map0.box.l + map0.box.w / 2, map0.box.t + map0.box.h / 2);
        await page.mouse.down();
        await page.mouse.move(out[0], out[1], { steps: 8 });
        await page.mouse.up();
        await page.waitForTimeout(200);
        check(await page.locator('.placepanel[data-place="map"]').isVisible(), 'a drag of the map let go outside its menu should leave the map open');
        }
    }
    check(map0.room[0] > 0 || map0.places.every((p) => p.shown), 'when the whole land fits, every place should be in sight');
    await toastGone().catch(() => {});
    await page.locator('.map-place[data-place="neighborhood"]').click();
    await page.getByText('Neighborhood: coming soon.').waitFor({ timeout: 3000 }).catch(() => check(false, 'a place that is not there yet should say so when pressed'));
    check(await page.locator('.placepanel[data-place="map"]').isVisible(), 'and the map should stay open');
    await page.locator('.map-place[data-place="outpost"]').click();
    await page.waitForSelector('.placewrap', { state: 'hidden', timeout: 3000 }).catch(() => check(false, 'a press on the Outpost should go back to it'));
    check(/World map/i.test(await page.locator('.place[data-place="map"]').getAttribute('aria-label')), 'the campfire should say what it opens');
    // one's own profile, on a right click on the hero: a player who has played a while
    {
        const me = await page.locator('.actor--me').boundingBox();
        await page.mouse.click(me.x + me.width / 2, me.y + me.height * 0.6, { button: 'right' });
        await page.locator('.pmenu-item', { hasText: 'Profile' }).click({ timeout: 3000 }).catch(() => check(false, 'a right click on the hero should open its menu'));
        await page.waitForSelector('.prof-squad .card', { timeout: 3000 }).catch(() => check(false, 'one\'s own profile should show the squad'));
        await page.waitForTimeout(250);
        await shot('profile');
    { const wide = await sideways(page); check(!wide, `the profile should not scroll sideways (${wide})`); }
        await click('Close');
    }

    // ---- the Plaza: gone to by the map; four places still to come, seven shops behind building sites, and in winter the tree with the advent calendar
    await visit('map');
    await page.locator('.map-place[data-place="plaza"]').click();
    await page.waitForSelector('.world-ground[src*="assets/plaza/"]', { timeout: 4000 }).catch(() => check(false, 'a press on the Plaza should take the player there'));
    await page.waitForSelector('.placewrap', { state: 'hidden', timeout: 3000 }).catch(() => check(false, 'and the map should close'));
    const season = await page.evaluate(async () => (await import('./js/ui/scenes.js')).SEASON);
    const plazaPlaces = await page.evaluate(() => [...document.querySelectorAll('.place')].map((el) => el.dataset.place).sort());
    const SITES = ['museum', 'casino', 'petshop', 'smithy', 'jeweler', 'clothes'];
    check(plazaPlaces.join() === ['chest', 'library', 'map', 'market', 'ranks', 'magic', 'nightshop', 'town', ...SITES, ...(season === 'winter' ? ['advent', 'event', 'present'] : [])].sort().join(), `the Plaza should have its places (${plazaPlaces.join(', ')})`);
    check(await dg('__dg.ui.scene') === 'plaza' && await page.locator('.world').count() === 1, 'there should be one world on the page, the Plaza');
    const plazaBroken = await page.evaluate(() => [...document.querySelectorAll('.world img')].filter((img) => !img.hidden && img.complete && !img.naturalWidth).map((img) => img.getAttribute('src')));
    check(!plazaBroken.length, `every picture of the Plaza should load (${plazaBroken.join(', ')})`);
    check(await page.locator('.world-ground').getAttribute('src') === `assets/plaza/${season === 'winter' ? 'ground-winter' : 'ground'}.png`, 'the ground should be the season\'s');
    check((await page.locator('.worldview').evaluate((el) => getComputedStyle(el).backgroundImage)).includes(`assets/plaza/tile${season === 'winter' ? '-winter' : ''}.png`), 'and so should the forest round the Plaza');
    const plates = await page.evaluate(() => [...document.querySelectorAll('.world .place-label:not(.is-bare):not(.place-label--mark)')].filter((el) => getComputedStyle(el).display !== 'none').map((el) => { const b = el.getBoundingClientRect(); return { text: el.innerText.replace(/\s+/g, ' ').trim(), l: b.left, t: b.top, r: b.right, b: b.bottom }; }));
    check(plates.map((p) => p.text.toLowerCase()).sort().join(' | ') === ['lv 19', 'lv 20'].join(' | '), `in the Plaza only the shops the player's level has not opened should have a plate with words, the level (the night market 19, the casino 20), and nothing should say "coming soon" (${plates.map((p) => p.text).join(' | ')})`);
    const plateClash = plates.flatMap((a, i) => plates.slice(i + 1).filter((b) => a.l < b.r && b.l < a.r && a.t < b.b && b.t < a.b).map((b) => `${a.text}/${b.text}`));
    check(!plateClash.length, `the Plaza's name plates should not cover each other (${plateClash.join(', ')})`);
    // the Plaza is larger than a phone's screen: the view goes with the character
    const scale = await page.evaluate(() => Number(getComputedStyle(document.querySelector('.world')).getPropertyValue('--k')));
    check(scale === k, `the Plaza should be drawn exactly as large as the outpost, the character the same size (${scale} screen pixels to one, the outpost ${k})`);
    await page.waitForTimeout(300);
    await shot('plaza');
    const seen = async () => page.evaluate(() => { const b = document.querySelector('.actor--me').getBoundingClientRect(); const v = document.querySelector('.worldview').getBoundingClientRect(); return b.left >= v.left && b.right <= v.right && b.top >= v.top && b.bottom <= v.bottom; });
    check(await seen(), 'the character should be on screen where it arrives');
    await toastGone().catch(() => {});
    // the leaderboards: every board of the game, a tab each, each with its own tabs
    await dg('__dg.world.visit("ranks")');
    await page.waitForSelector('.placepanel[data-place="ranks"] .ranks-tabs', { timeout: 8000 }).catch(() => check(false, 'the Plaza\'s board should open every leaderboard'));
    check(await seen(), 'the view should have gone with the character to the leaderboards');
    check((await page.locator('.ranks-tabs .seg-b').allTextContents()).join() === 'Fishing,Casino,Deepest,Mining', 'with a tab for each leaderboard');
    await page.locator('.ranks .fishboard .seg-b', { hasText: 'All time' }).click();
    check((await dg('location.hash')) === '#/ranks/fish/best/ever' && await page.locator('.ranks .fb-when .seg-b.is-on', { hasText: 'All time' }).count() === 1, 'a board\'s own tab should stay inside the leaderboards');
    for (const [tab, what] of [['Casino', '.cb-board'], ['Deepest', '.deep-board']]) {
        await page.locator('.ranks-tabs .seg-b', { hasText: tab }).click();
        await page.waitForSelector(`.ranks ${what}`, { timeout: 5000 }).catch(() => check(false, `the ${tab} tab should show that leaderboard`));
    }
    check(await page.locator('.ranks .deep-next').count() === 0, 'the Deep\'s tab should be its leaderboard only');
    await shot('ranks');
    await leave();
    await toastGone().catch(() => {});
    // the Magic shop (in the Sell shop's old building): stars for creatures, Stardust from spare ones, blessings
    // the Magic shop: a room inside the tower, three things in it (the star altar, the cauldron, the blessing font)
    await dg('__dg.world.visit("magic")');
    await page.waitForFunction(() => window.__dg.ui.scene === 'magicroom', null, { timeout: 8000 }).catch(() => check(false, 'the Magic shop should be walked into, a room'));
    await page.waitForTimeout(400);
    await shot('magic-room');
    { const broken = await page.evaluate(() => [...document.querySelectorAll('.world img')].filter((img) => !img.hidden && img.complete && !img.naturalWidth).map((img) => img.getAttribute('src'))); check(!broken.length, `every picture of the Magic shop's room should load (${broken.join(', ')})`); }
    // (each table opens its panel there and then, in the work layout: what goes in, the table up close, what comes
    //  out, the price and the button on a plate, the cards on a rack: js/ui/magictables.js)
    const table = async (at, words) => {
        await dg(`__dg.world.visit("${at}")`);
        await page.waitForSelector(`.tailor.magic-work[data-at="${at}"]`, { timeout: 8000 }).catch(() => check(false, `the ${words} should open its panel in the room`));
        check(await page.locator('.placewrap').isHidden(), `the ${words} should open no menu`);
        check(await page.locator(`.magic-work .mgw-pic--${at}`).count() === 1, `the ${words} should be seen up close in its panel`);
    };
    const closeTable = async () => {
        await page.locator('.magic-work .panel-x').click();
        await page.waitForSelector('.magic-work', { state: 'detached', timeout: 4000 }).catch(() => check(false, 'a table\'s panel should close'));
    };
    await table('altar', 'star altar');
    check(await page.locator('.magic-work .work-go .btn--go', { hasText: 'Add a star' }).count() === 1 && await page.locator('.magic-work .work-picks .work-pick').count() > 0, 'the altar: its button on the plate, the creatures on its rack');
    { const step = (await page.locator('.magic-work .mgw-step').innerText()).replace(/\s+/g, ' ').trim(); check(/^LV (\d+) LV (\d+)$/.test(step) && Number(step.split(' ')[3]) === Number(step.split(' ')[1]) + 1, `the star should say the level cap it gives (${step})`); }
    await shot('magic-star');
    await closeTable();
    await table('cauldron', 'cauldron');
    await page.waitForSelector('.magic-work .work-picks, .magic-work .mgw-none', { timeout: 4000 });
    if (await page.locator('.magic-work .work-picks .work-pick').count()) {
        // (a creature tapped on the rack goes in, and what it makes shows)
        await page.locator('.magic-work .work-picks .work-pick').first().click();
        await page.waitForSelector('.magic-work .mgw-pile', { timeout: 4000 }).catch(() => check(false, 'a creature tapped should go in'));
        check(!(await page.locator('.magic-work .work-go .btn--go').isDisabled()), 'a creature chosen, the cauldron\'s button should open');
    }
    await shot('magic-dust');
    await closeTable();
    // (each table seen, its note gone once used)
    await page.waitForFunction(() => !('cauldron' in window.__dg.world.notes), null, { timeout: 5000 }).catch(() => {});
    { const notes = await dg('__dg.world.notes'); check(!('cauldron' in notes) && !('altar' in notes), `the tables used, their notes should go (${JSON.stringify(notes)})`); }
    await table('font', 'blessing font');
    await shot('magic-font');
    await closeTable();
    await dg('__dg.world.visit("door")');
    await page.waitForFunction(() => window.__dg.ui.scene === 'plaza', null, { timeout: 8000 }).catch(() => check(false, 'the door should lead back to the Plaza'));
    await toastGone().catch(() => {});
    // the museum: a room inside, finds given at its things (js/ui/museum.js)
    check(/\/museum(-snow)?\.png$/.test(await page.locator('.place[data-place="museum"] img').getAttribute('src')), 'the museum should stand as itself, not behind a building site');
    await dg('__dg.world.visit("museum")');
    await page.waitForFunction(() => window.__dg.ui.scene === 'museum', null, { timeout: 8000 }).catch(() => check(false, 'the museum should be walked into, a room'));
    await page.waitForTimeout(400);
    await shot('museum');
    { const broken = await page.evaluate(() => [...document.querySelectorAll('.world img')].filter((img) => !img.hidden && img.complete && !img.naturalWidth).map((img) => img.getAttribute('src'))); check(!broken.length, `every picture of the museum should load (${broken.join(', ')})`); }
    check((await page.evaluate(() => [...document.querySelectorAll('.place')].map((el) => el.dataset.place).sort().join())) === 'blessings_case,creatures_case,curator,curios_case,door,dragon,equipment_case,gem_case,hall_firsts,lake_tank,nature_case,river_tank,stone_desk,visitor,visitor2,visitor3', 'the museum should have its things');
    check(await page.locator('.world .actor--guest').count() === 3, `its three visitors should stand there, drawn in the day's looks (${await page.locator('.world .actor--guest').count()})`);
    await dg('__dg.world.visit("curator")');
    await page.waitForSelector('.tailor.mu', { timeout: 8000 }).catch(() => check(false, 'the curator should open her panel'));
    await page.waitForFunction(() => !('curator' in window.__dg.world.notes), null, { timeout: 5000 }).catch(() => check(false, 'the curator used, her note should go'));
    await dg('__dg.world.visit("door")');
    await page.waitForFunction(() => window.__dg.ui.scene === 'plaza', null, { timeout: 8000 }).catch(() => check(false, 'the museum\'s door should lead back to the Plaza'));
    await toastGone().catch(() => {});
    await dg('__dg.world.visit("casino")');
    await page.getByText('Casino: opens at level 20.').waitFor({ timeout: 8000 }).catch(() => check(false, 'the casino should say the level it opens at when walked to before it'));
    check(await page.locator('.placewrap').isHidden(), 'and should open no menu');
    await toastGone().catch(() => {});
    // the night market opens at level 20: until then it stands as itself and says so, like the casino
    check(/\/nightshop(-open)?(-snow)?\.png$/.test(await page.locator('.place[data-place="nightshop"] img').getAttribute('src')) && (await page.locator(".place[data-place=\"nightshop\"]").getAttribute("aria-label")).startsWith("Night market"),
        `below level 20 the night market should stand as itself (${await page.locator('.place[data-place="nightshop"] img').getAttribute('src')}, ${await page.locator('.place[data-place="nightshop"]').getAttribute('aria-label')})`);
    await dg('__dg.world.visit("nightshop")');
    await page.getByText('Night market: opens at level 19.').waitFor({ timeout: 8000 }).catch(() => check(false, 'and say the level it opens at when walked to'));
    check(await page.locator('.placewrap').isHidden(), 'and open no menu');
    await toastGone().catch(() => {});
    const go = async (place) => { await leave(); await dg(`__dg.world.visit("${place}")`); await page.waitForSelector(`.placepanel[data-place="${place}"]`); };
    // the Market: its stall opens its window, with what is up for sale (nothing yet) and the player's cards to sell
    await go('market');
    await page.getByText('Nothing up for sale here yet.').waitFor({ timeout: 8000 }).catch(() => check(false, 'the Market should open, with nothing up for sale yet'));
    await page.locator('.market .seg-b', { hasText: 'Sell' }).click();
    check(await page.locator('.market .mk-item').count() > 0, 'and the player\'s cards should be there to sell');
    await shot('market');
    await leave();


    // ---- the winter event (its season is the date's: only in winter): gifts, the Event Shop, a boost, Hot Cocoa, the hat
    if (season === 'winter') {
        await page.waitForSelector('.gift', { timeout: 6000 }).catch(() => {});
        check(await page.locator('.gift').count() === 4, `the Plaza should have its 4 gifts lying about (${await page.locator('.gift').count()})`);
        check(await page.locator('.snowfall').count() === 1, 'snow should fall over the Plaza');
        const flakesBefore = await dg('__dg.store.save.event?.flakes ?? 0');
        // (a gift on the screen: which spots the day's gifts lie on, and so which are in view, changes)
        const inView = await page.evaluate(() => [...document.querySelectorAll('.gift')].findIndex((g) => { const r = g.getBoundingClientRect(); return r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight; }));
        if (inView >= 0) await page.locator('.gift').nth(inView).click();
        else await page.locator('.gift').first().dispatchEvent('click');      // (none in view: the tap the screen would give)
        await page.waitForFunction((n) => (window.__dg.store.save.event?.flakes ?? 0) > n, flakesBefore, { timeout: 15000 }).catch(() => check(false, 'a tap on a gift should walk there and give snowflakes'));
        // (asked for on the way: the snowflakes can be in before the hero is at the gift, which goes once there)
        await page.waitForFunction(() => document.querySelectorAll('.gift').length === 3, null, { timeout: 8000 }).catch(() => {});
        check(await page.locator('.gift').count() === 3, 'and the gift should be gone');
        await page.waitForSelector('header.top .purse-float', { timeout: 3000 }).catch(() => check(false, 'what it gave should float up under the top bar\'s money'));
        await shot('gift');
        // the rest of the snowflakes the walk-through needs: every gift of every place, the clock moved on between
        for (let round = 0; round < 6; round++) {
            await dg(async () => {
                const st = window.__dg.store;
                const [r] = await st.request([{ type: 'giftLook' }]);
                for (const [scene, slots] of Object.entries(r.result.gifts)) for (const [slot, rec] of Object.entries(slots)) if (!(rec.back > r.result.now)) await st.request([{ type: 'pickGift', scene, slot: Number(slot), gen: rec.gen }]);
            });
            await dg('__dg.shiftClock(11 * 60 * 1000)');
        }
        // (the clock moved on an hour: the Farm's "while you were away" may be up)
        await dg('__dg.store.sync()');
        await page.waitForTimeout(500);
        while (await page.locator('.overlay').count()) { await page.locator('.overlay .btn--go').last().click(); await page.waitForTimeout(300); }
        const flakes = await dg('__dg.store.save.event.flakes');
        check(flakes >= 250, `taking gifts should have given snowflakes (${flakes})`);
        await page.locator('header.top .purse-btn').click();
        await page.locator('.purse-row', { hasText: 'Packs to open' }).waitFor({ timeout: 3000 });
        const eventRow = page.locator('.purse:not(.xps) .purse-row').nth(3);           // (coins, Stardust, chips, then the event's)
        check((await eventRow.locator('.purse-n').innerText()).replace(/\D/g, '') === String(flakes), 'the currencies list should show them');
        await eventRow.locator('input').check();
        await page.locator('header.top .purse-btn').click();
        await page.waitForSelector('header.top .wallet--event:not([hidden])', { timeout: 3000 }).catch(() => {});
        check((await page.locator('.wallet--event').innerText()).replace(/\D/g, '') === String(flakes), 'ticked, the top bar should show them');
        check(await page.locator('header.top button.wallet--event').count() === 0, 'and only show them: it opens nothing');
        await go('event');
        const offers = await page.locator('.event-offer').count();
        check(offers === 16 && await page.locator('.event-offer:first-child.event-offer--deal .event-sale').count() === 1, `the Event Shop should have its 16 things, the day's deal first (${offers})`);
        const restock = await page.locator('.event-restock').innerText().catch(() => '');
        check(/^New stock in (\d+ days|\d+ ?h|\d+ ?min|less)/i.test(restock), `the Event Shop should say when its stock is new again (${restock})`);
        check(/^daily deal\s*−\d+%$/i.test((await page.locator('.event-sale').innerText()).trim()), 'the deal\'s tag should say it is the daily deal, and its discount');
        const heights = await page.locator('.event-offer').evaluateAll((els) => [...new Set(els.map((el) => Math.round(el.getBoundingClientRect().height)))]);
        check(heights.length === 1, `every thing in the Event Shop should be as high as the others (${heights})`);
        await shot('event-shop');
        for (const item of ['cocoa', 'fury', 'hat', 'compass']) {
            await page.locator(`.event-offer[data-item="${item}"] .offer-buy`).click();
            await page.waitForFunction((i) => (i === 'hat' ? window.__dg.store.save.hat : window.__dg.store.save.items?.[i]), item, { timeout: 8000 }).catch(() => check(false, `buying ${item} should work`));
        }
        check(await dg('__dg.world.wearing').then((w) => w.endsWith('-santa')), 'the Santa hat should be on at once');
        check(await page.locator('.event-offer[data-item="hat"] .offer-buy').innerText().then((t) => t.toLowerCase()) === 'owned', 'and the shop should say so');
        check(await page.locator('.event-offer[data-item="hat"] .event-tag--gone').count() === 1 && await page.locator('.event-tag--gone').count() === 2, 'the hat and the compass, one each, should wear a sold out tag, and nothing else should');
        check((await page.locator('.event-offer[data-item="compass"] .offer-buy').innerText()).toLowerCase() === 'owned', 'the Gift Compass, a relic, should say it is owned');
        const order = await page.evaluate(() => [...document.querySelectorAll('.offers .event-offer')].map((el) => el.classList.contains('is-gone')));
        check(order.slice(-2).every(Boolean) && !order.slice(0, -2).some(Boolean), `what is sold out should come last in the shop (${order})`);
        await menu('chest');
        await tab('Items');
        // a boost has no button under it: pressed, it opens what it does, with the Use button there
        check(await page.locator('.usable[data-item="fury"] .usable-under').count() === 0, 'nothing under a boost (no button, no empty space)');
        await page.locator('.usable[data-item="fury"] .card').click();
        await page.waitForSelector('.detail .item-use');
        check((await page.locator('.detail .detail-text').innerText()).includes('harder'), 'its details say what it does');
        await page.locator('.detail .item-use').click();
        await page.waitForTimeout(400);
        if (await page.locator('.detail .item-use').count()) await page.locator('.sheet button', { hasText: /^Close$/i }).click();
        await page.waitForSelector('.boost', { timeout: 4000 }).catch(() => check(false, 'a boost in use should show'));
        await shot('items');
        // it shows at the bottom right of the world, in a frame, not in the top bar
        const bx = await page.evaluate(() => { const b = document.querySelector('.boost').getBoundingClientRect(); const v = document.querySelector('.worldview').getBoundingClientRect(); const cs = getComputedStyle(document.querySelector('.boost')); return { inTop: !!document.querySelector('.top .boost'), right: Math.round(v.right - b.right), low: b.top > v.top + v.height / 2, framed: cs.borderTopWidth !== '0px' }; });
        check(!bx.inTop && bx.right >= 0 && bx.right < 30 && bx.low && bx.framed, `a boost should show framed at the bottom right of the world (${JSON.stringify(bx)})`);
        check(await page.locator('.usable[data-item="cocoa"]').count() === 1, 'Hot Cocoa should be in the Items');
        const sw = page.locator('.usable[data-item="compass"] .relic-switch');
        check(/^on$/i.test((await sw.innerText()).trim()), 'the Gift Compass should be in the Items, its arrow on');
        await sw.click();
        check(/^off$/i.test((await sw.innerText()).trim()) && await dg('localStorage.getItem("dreamgravity.compass")') === 'off', 'a tap should turn its arrow off');
        await sw.click();
        check(/^on$/i.test((await sw.innerText()).trim()), 'and on again');
        // the chips: one kind only, then everything again
        await page.locator('.items .chip', { hasText: /^Boosts/ }).click();
        await page.waitForTimeout(300);
        const onlyUse = await page.evaluate(() => [...document.querySelectorAll('.items .held > *')].map((el) => el.matches('.usable[data-item]')));
        check(onlyUse.length >= 1 && onlyUse.every(Boolean), `the Boosts chip should show only the things to use (${onlyUse})`);
        check(await page.locator('.items .held .usable[data-item="compass"]').count() === 0, 'the Gift Compass is a relic, not a boost');
        await page.locator('.items .chip', { hasText: /^Relics/ }).click();
        await page.waitForTimeout(300);
        check(await page.locator('.items .held > *').count() === 1 && await page.locator('.items .held .usable[data-item="compass"] .usable-tag').count() === 1, 'the Relics chip: the Gift Compass alone, its switch a tag on its corner');
        await page.locator('.items .chip', { hasText: /^All/ }).click();
        await page.waitForTimeout(300);
        check(await page.locator('.items .held .held-pack').count() > 0, 'and All everything again');
        // materials: one stack for each kind, a pack's cell each, with how many
        const mats = await page.evaluate(async () => {
            const { CARDS } = await import('./js/data/cards.js');
            const held = {};
            for (const [id, n] of Object.entries(window.__dg.store.save.stacks || {})) if (CARDS[id]?.kind === 'material' || /^(charcoal|driftwood|pebble|feather|candy_cane|forge_charm)$/.test(id)) held[id] = n;
            const shown = [...document.querySelectorAll('.held .held-mat')].map((b) => [b.dataset.card, b.querySelector('.held-n').textContent, Math.round(b.querySelector('.held-card').getBoundingClientRect().height)]);
            const pack = document.querySelector('.held .held-pack:not(.held-mat) .pack-img');
            return { held, shown, packH: pack ? Math.round(pack.getBoundingClientRect().height) : null };
        });
        check(mats.shown.length === Object.keys(mats.held).length && mats.shown.every(([id, n]) => n === `x${mats.held[id]}`), `each kind of material should lie in one stack with its count (${JSON.stringify(mats)})`);
        check(mats.shown.every(([, , hgt]) => mats.packH == null || Math.abs(hgt - mats.packH) <= mats.packH * 0.1), `and take about a pack's room (${JSON.stringify(mats)})`);
        await dg('__dg.ui.go("")');
        await page.waitForSelector('.placewrap', { state: 'hidden', timeout: 3000 }).catch(() => {});
        // the compass: a gold arrow by the hero, to the nearest gift lying here
        await page.waitForSelector('.gift', { timeout: 6000 }).catch(() => {});
        if (await page.locator('.gift').count()) {
            await page.waitForSelector('.gift-needle', { timeout: 3000 }).catch(() => {});
            const aim = await page.evaluate(() => {
                const n = document.querySelector('.gift-needle');
                if (!n || n.style.display === 'none') return null;
                const me = window.__dg.world.hero;
                const px = (el) => { const b = el.getBoundingClientRect(); return [b.x + b.width / 2, b.y + b.height / 2]; };
                const [nx, ny] = px(n);
                const near = [...document.querySelectorAll('.gift')].map(px).sort((a, b) => Math.hypot(a[0] - nx, a[1] - ny) - Math.hypot(b[0] - nx, b[1] - ny))[0];
                const turn = Number(n.dataset.way) * Math.PI / 4;
                return { me, turn, toNear: Math.atan2(near[1] - ny, near[0] - nx) };
            });
            check(aim && Math.abs(Math.atan2(Math.sin(aim.turn - aim.toNear), Math.cos(aim.turn - aim.toNear))) < 0.9, `the Gift Compass should point to the nearest gift (${JSON.stringify(aim)})`);
            await shot('compass');
            // the boost running says what it gives on hover
            await page.locator('.boost').first().hover();
            await page.waitForTimeout(200);
            const tip = await page.evaluate(() => { const t = document.querySelector('.boost-tip'); const r = t.getBoundingClientRect(); return { shown: getComputedStyle(t).display !== 'none', text: t.innerText.replace(/\s+/g, ' '), on: r.left >= 0 && r.right <= innerWidth && r.top >= 0 }; });
            check(tip.shown && /Fury/.test(tip.text) && /harder/.test(tip.text) && /min left/.test(tip.text) && tip.on, `a boost hovered should say what it gives (${JSON.stringify(tip)})`);
            await shot('boost-tip');
            await page.mouse.move(5, 5);
        }
    }

    // ---- the Library: walking to it leads inside, a room of its own
    await dg('__dg.world.visit("library")');
    await page.waitForSelector('.world-ground[src="assets/library/ground.png"]', { timeout: 8000 }).catch(() => check(false, 'walking to the Library should lead inside'));
    await page.waitForTimeout(300);
    const room = await page.evaluate(() => ({ scene: window.__dg.ui.scene, worlds: document.querySelectorAll('.world').length, places: [...document.querySelectorAll('.place')].map((el) => el.dataset.place).sort().join(), hero: [window.__dg.world.hero.x, window.__dg.world.hero.y], menu: !document.querySelector('.placewrap').hidden,
        broken: [...document.querySelectorAll('.world img')].filter((img) => !img.hidden && img.complete && !img.naturalWidth).map((img) => img.getAttribute('src')), plates: document.querySelectorAll('.world .place-label:not(.is-bare)').length }));
    const doorSpot = await page.evaluate(async () => (await import('./js/data/library.js')).LIBRARY.places.door.spot);
    check(room.scene === 'library' && room.worlds === 1 && room.places === 'book,door,forgebook,matbook,orb,wiki' && !room.menu, `the Library's inside should be a place to walk around in, with its six places (${JSON.stringify(room)})`);
    check(Math.hypot(room.hero[0] - doorSpot[0], room.hero[1] - doorSpot[1]) < 6, `who comes in should stand at the door (${room.hero} against ${doorSpot})`);
    check(!room.broken.length && room.plates === 0, `every picture of the room should load, and nothing should float over its places (${JSON.stringify(room)})`);
    const whole = await page.evaluate(() => { const v = document.querySelector('.worldview').getBoundingClientRect(); const r = (el) => el.getBoundingClientRect(); return [...document.querySelectorAll('.place')].every((el) => r(el).left >= v.left && r(el).right <= v.right && r(el).top >= v.top && r(el).bottom <= v.bottom); });
    check(whole, 'the whole room should be on screen at once');
    await shot('library');
    // the index
    await go('book');
    check(await page.locator('.fish-cards .card').count() === ALL && await page.locator('.index-kinds .chip').count() === 4, 'the lectern should open the index of creatures, with its four tabs');
    await go('matbook');
    check(await page.locator('.matindex .fish-row').count() >= 4, 'the reading table should open the Materials book');
    check(await page.evaluate(() => [...document.querySelectorAll('.matindex .fish-row')].every((r) => r.children[1].getBoundingClientRect().top >= r.children[0].getBoundingClientRect().bottom - 1)), 'each row of the Materials book should have its title over its cards');
    await go('forgebook');
    check(await page.locator('.grid .card').count() === 166, 'the iron stand should open the Forge index');
    // the wiki: six tabs, each with numbers taken from the rules
    await go('wiki');
    const tabs = await page.evaluate(() => [...document.querySelectorAll('.wiki-tabs .chip')].map((el) => el.innerText.trim()));
    check(tabs.join() === 'Packs,Elements,Cards,Farm and expeditions,Level,Luck,Fishing,River,Foraging,Mining,Events', `the wiki should have its tabs (${tabs.join()})`);
    const packsText = await page.locator('.wiki').innerText();
    check(await page.locator('.wiki-pack').count() === 17 && /3 materials, found in the world only · from the travelling merchants/.test(packsText) && /Lucky Pack\s*3 cards of any kind ·\s*each Luck level/i.test(packsText) && /Epic Pack[\s\S]*800 · 1 a week · from level 30[\s\S]*Epic 3%[\s\S]*Materials Pack 8%[\s\S]*Advanced Materials Pack 2%/i.test(packsText) && /Holds\s*1\s*pack: any pack of creatures there is, or ever will be · not sold/.test(packsText) && /3 materials, every element as likely/.test(packsText) && /3 materials, ones found in the world too/.test(packsText) && /Common 60%/.test(packsText) && /Starter Pack[\s\S]*150 · 5 a week/i.test(packsText) && /Advanced Pack[\s\S]*400 · 2 a week · from level 20/i.test(packsText) && /Golden 85%/.test(packsText) && /Rainbow 15%/.test(packsText) && /\+\s*Material 4%/.test(packsText) && !/extra card/i.test(packsText), `the Packs tab should give each pack's odds, the golden and rainbow shares and the chance of a material (${packsText.slice(0, 900)})`);
    await shot('wiki-packs');
    for (const [label, want, text] of [['Elements', /beats/i, 'who beats whom'], ['Cards', /1 in 500/, 'the odds of a perfect card'], ['Farm and expeditions', /far journey/i, 'the Farm and the expeditions'], ['Level', /Daily Hunt[\s\S]*LV 7\s+Forge/i, 'what gives the player XP and what the levels open'], ['Luck', /Pack opened[\s\S]*Casino/i, 'what gives Luck XP'], ['Fishing', /Treasure 0\.0001%[\s\S]*\bkg\b[\s\S]*12-60[\s\S]*best of 3/, 'the treasure among the odds of a cast, the fish\'s weights and the bait that weighs bigger'], ['Foraging', /Treasure 0\.0001%[\s\S]*Gem 35%/, 'the odds of a shake, as decimals, and the Geode']]) {
        await page.locator('.wiki-tabs .chip', { hasText: label }).click();
        await page.waitForFunction((l) => document.querySelector('.wiki-tabs .chip.is-on')?.innerText.trim() === l, label);
        const body = await page.locator('.wiki').innerText();
        check(want.test(body) && !/\b(null|undefined|NaN)\b/.test(body), `the ${label} tab should say ${text}`);
        const wide = await page.evaluate(() => document.querySelector('.placebody').scrollWidth <= document.querySelector('.placebody').clientWidth + 1);
        const spill = await page.evaluate(() => [...document.querySelectorAll('.wiki-table')].map((t) => Math.round(t.getBoundingClientRect().right - (t.closest('.panel').getBoundingClientRect().right - parseFloat(getComputedStyle(t.closest('.panel')).paddingRight)))).filter((d) => d > 1));
        const spillWho = await page.evaluate(() => [...document.querySelectorAll('.wiki-table')].map((t) => [t.querySelector('th')?.textContent + '|' + [...t.querySelectorAll('th')].map((x) => x.textContent).join('/'), Math.round(t.getBoundingClientRect().right - (t.closest('.panel').getBoundingClientRect().right - parseFloat(getComputedStyle(t.closest('.panel')).paddingRight)))]).filter(([, d]) => d > 1).map(([n, d]) => `${n}: ${d}`));
        check(spill.length === 0, `on the ${label} tab every table should fit inside its panel (over by ${spill.join(', ')} px: ${spillWho.join('; ')})`);
        check(wide, `the ${label} tab should fit the menu's width`);
        await shot(`wiki-${label.split(' ')[0].toLowerCase()}`);
    }
    check(await page.evaluate(() => location.hash) === '#/wiki/foraging', 'a tab of the wiki should have an address of its own');
    // the crystal ball: how many of each creature exist in the whole game, with nothing given away
    await go('orb');
    await page.waitForSelector('.orb-tile', { timeout: 5000 }).catch(() => check(false, 'the crystal ball should show the world\'s creatures'));
    const ball = await page.evaluate(() => {
        const world = JSON.parse(localStorage.getItem('dreamgravity.fakecloud')).db.serials;
        const known = window.__dg.store.save.index;
        const tiles = [...document.querySelectorAll('.orb-tile')].map((el) => { const id = el.dataset.card; const pips = [...el.querySelectorAll('.orb-pip')].map((p) => Number(p.innerText)); return { id, pips, hidden: el.querySelector('.card').classList.contains('card--hidden'), none: el.classList.contains('is-none') }; });
        return { n: tiles.length, total: document.querySelector('.orb-total strong').innerText,
            right: tiles.every((t) => t.pips.join() === [world[t.id] || 0, world[`${t.id}__gold`] || 0, world[`${t.id}__rainbow`] || 0].join()),
            secret: tiles.every((t) => t.hidden === !known[t.id]), dim: tiles.every((t) => t.none === (t.pips.reduce((a, b) => a + b, 0) === 0)),
            seen: tiles.filter((t) => !t.none).length, names: document.querySelector('.orb').innerText.includes('guest') };
    });
    check(ball.n === ALL && ball.right && ball.dim && ball.total === `${ball.seen}/${ALL}` && ball.seen >= 3, `the ball should count every creature in the world: plain, golden and rainbow (${JSON.stringify(ball)})`);
    check(ball.secret && !ball.names, 'it should show a creature the player has not found as an outline, and name nobody');
    check(await page.evaluate(() => getComputedStyle(document.querySelector('.placepanel')).borderTopColor) === 'rgb(74, 47, 138)', 'the ball should have a frame of its own');
    await shot('orb');
    // a server that cannot be reached: the ball says so instead of staying empty
    await leave();
    await page.evaluate(() => { window.__dgOffline = true; });
    await go('orb');
    await page.getByText(/stays dark/).waitFor({ timeout: 4000 }).catch(() => check(false, 'the ball should say when the server cannot be reached'));
    await page.evaluate(() => { window.__dgOffline = false; });
    await leave();
    // out by the door: back in the Plaza, in front of the Library
    await dg('__dg.world.visit("door")');
    await page.waitForSelector('.world-ground[src*="assets/plaza/"]', { timeout: 8000 }).catch(() => check(false, 'the door should lead back to the Plaza'));
    await page.waitForTimeout(300);
    const outside = await page.evaluate(async () => { const { SCENES } = await import('./js/ui/scenes.js'); const spot = SCENES.plaza.places.library.spot; const hero = window.__dg.world.hero; return { scene: window.__dg.ui.scene, far: Math.hypot(hero.x - spot[0], hero.y - spot[1]), menu: !document.querySelector('.placewrap').hidden }; });
    check(outside.scene === 'plaza' && outside.far < 6 && !outside.menu, `who leaves the Library should stand in front of it in the Plaza (${JSON.stringify(outside)})`);
    check(await seen(), 'and be on screen there');
    await shot('plaza-library');
    if (season === 'winter') {
        // a present waiting: the tree's plate bobs with the alert mark, as the mailbox's does
        const waitingNow = await page.evaluate(async () => (await import('./js/game/advent.js')).adventWaiting(window.__dg.store.save, new Date(window.__dg.now()).toISOString().slice(0, 10)).length);
        check(await page.locator('.place-label[data-place="advent"]').evaluate((el) => el.dataset.mark === 'alert') === waitingNow > 0, `the tree should wear the alert mark when, and only when, a present waits (${waitingNow} waiting)`);
        await go('advent');
        const doorsNow = () => page.evaluate(() => Object.fromEntries(['open', 'ready', 'today', 'shut'].map((s) => [s, document.querySelectorAll(`.door--${s}`).length])));
        const doors = await doorsNow();
        const today = await page.evaluate(async () => (await import('./js/game/advent.js')).adventDay(new Date(window.__dg.now()).toISOString().slice(0, 10)));
        if (!today) {
            check(/closed/i.test(await page.locator('.advent').innerText()), 'outside its days the advent calendar should say it is closed');
        } else {
            check(doors.open + doors.ready + doors.shut === 24 && doors.today === (today.after ? 0 : 1) && doors.ready === today.day, `the calendar should have 24 presents, and every day up to today ready to open (${JSON.stringify(doors)})`);
            check(await page.locator('.advent').getByRole('button', { name: /^Open door/ }).count() === 0 && await page.locator('.advent .calendar').count() === 0, 'there should be no button under the calendar and no board inside the menu');
            const frame = await page.evaluate(() => { const p = document.querySelector('.placepanel'); const g = document.querySelector('.doors').getBoundingClientRect(); const b = document.querySelector('.placebody').getBoundingClientRect(); return { border: getComputedStyle(p).borderTopColor, share: g.width / b.width, gift: document.querySelector('.door-gift').getBoundingClientRect().width }; });
            check(frame.border === 'rgb(138, 44, 44)', `the calendar's menu should have its own frame, not the wooden one (${frame.border})`);
            check(frame.share > 0.85 && frame.gift >= 48, `the presents should use the whole menu (${JSON.stringify(frame)})`);
            await shot('advent');
            check(await page.locator('.advent-odds').count() === 0 && !/%/.test(await page.locator('.advent').innerText()), 'the calendar should show no chances');
            const all = await page.evaluate(() => document.querySelector('.door[data-day="24"]').getBoundingClientRect().bottom <= document.querySelector('.placebody').getBoundingClientRect().bottom + 1);
            if (SIZES[name].width >= 700) check(all, 'on a wide screen all 24 presents should fit without scrolling');
            const held0 = await dg('Object.values(__dg.store.save.packs).reduce((a, b) => a + b, 0)');
            // (after the last door, while the season lasts, every door is ready and none is today's: the last one is opened)
            await page.locator(today.after ? '.door--ready[data-day="24"]' : '.door--today').click();
            await page.waitForSelector('.advent-got');
            await shot('advent-door');
            check(await dg('Object.values(__dg.store.save.packs).reduce((a, b) => a + b, 0)') === held0 + 1, 'today\'s present should give one pack');
            check(JSON.stringify(await dg('__dg.store.save.advent.days')) === JSON.stringify([today.day]), 'and be marked as opened');
            await page.locator('.advent-got').getByRole('button', { name: 'Later' }).click();
            const after = await doorsNow();
            check(after.open === 1 && after.today === 0 && await page.locator('.door--open .pack-img').count() === 1 && /-open\.png$/.test(await page.locator('.door--open .door-gift').getAttribute('src')), `the opened present should stand open with its pack (${JSON.stringify(after)})`);
            if (today.day > 1) {                                  // a day that was missed can still be opened
                await page.locator('.door--ready[data-day="1"]').click();
                await page.waitForSelector('.advent-got');
                await page.locator('.advent-got').getByRole('button', { name: 'Later' }).click();
                check(JSON.stringify(await dg('__dg.store.save.advent.days')) === JSON.stringify([1, today.day]) && await dg('Object.values(__dg.store.save.packs).reduce((a, b) => a + b, 0)') === held0 + 2, 'a missed day\'s present should give its pack too');
            }
            await leave();
            const left = today.day - (today.day > 1 ? 2 : 1);
            const tree = await page.locator('.place[data-place="advent"]').getAttribute('aria-label');
            check(new RegExp(left ? `\\. ${left} present` : 'All opened', 'i').test(tree), `the tree should know how many presents are still to open (${tree})`);
        }
    }
    // back to the outpost by the way out in the Plaza's gate: it opens the world map
    await go('map');
    check(await page.locator('.map-place.is-here').getAttribute('data-place') === 'plaza', 'on the map the Plaza should be where the player is');
    await page.locator('.map-place[data-place="outpost"]').click();
    await page.waitForSelector('.world-ground[src^="assets/world/ground"]', { timeout: 4000 }).catch(() => check(false, 'a press on the Outpost should take the player back'));
    await page.waitForSelector('.placewrap', { state: 'hidden', timeout: 3000 }).catch(() => {});
    check(await dg('__dg.ui.scene') === 'outpost' && await page.locator('.place[data-place="chest"]').count() === 1 && await page.locator('.world').count() === 1, 'and the outpost should be whole again');
    await dg('__dg.store.sync()');

    // ---- the Forest's boss comes out: a player in the outpost is told, with a button that goes there
    {
        const look = await dg('__dg.store.request([{ type: "bossLook" }]).then(([r]) => r.result)');
        if (!look.boss) await page.evaluate((ms) => window.__dg.shiftClock(ms), look.next.start - look.now + 1000);
        await dg('__dg.bossNote.told.clear()');        // (one already out may have been told earlier in the walk, the clock having run on)
        await dg('__dg.bossNote.look()');
        const note = await page.waitForSelector('.notice--boss', { timeout: 6000 }).then(() => page.locator('.notice--boss').innerText(), () => null);
        await page.waitForTimeout(600);             // (it slides down from the top)
        const banner = await page.evaluate(() => { const el = document.querySelector('.stage .banners .notice--boss'); const b = el?.getBoundingClientRect(); const st = document.querySelector('.stage').getBoundingClientRect(); return el && { top: b.top - st.top, w: b.width, vw: st.width, pic: !!el.querySelector('.notice-pic img') }; });
        check(/Forest boss![\s\S]*Lv \d+[\s\S]*\d+ min left/i.test(note || '') && banner && banner.top >= 0 && banner.top < 40 && banner.w >= Math.min(300, banner.vw - 20) && banner.pic, `a boss out should be told to a player in the outpost, in a big banner at the top with its picture (${note} ${JSON.stringify(banner)})`);
        await shot('boss-notice');
        // kept with the notices (the bell at the top right) until the boss leaves, with its own Go
        await page.locator('.notice--boss .notice-x').click();
        await page.locator('.inbox-btn').click();
        const kept = await page.evaluate(() => { const n = document.querySelector('.inbox-note[data-note^="boss:"]'); return n && { text: n.innerText.replace(/\s+/g, ' '), go: !!n.querySelector('.inbox-go'), pic: !!n.querySelector('.inbox-pic img') }; });
        check(kept && /Forest boss!/.test(kept.text) && /\d+ min left/.test(kept.text) && kept.go && kept.pic, `a boss out should be kept with the notices, its time left and a Go (${JSON.stringify(kept)})`);
        await shot('inbox');
        // a treasure another player found three hours ago, while this one was away: no banner, but kept a day
        const away = await page.evaluate(async () => {
            const { TREASURE_IDS } = await import('./js/game/fishing.js');
            const t = window.__dg.now();
            window.__dg.bossNote.finds({ now: t, finds: [{ id: 990001, name: 'Away Test', card: TREASURE_IDS[0], n: 1, at: t - 3 * 3600000 }] });
            await new Promise((r) => setTimeout(r, 300));
            const n = window.__dg.inbox.notes.find((x) => x.key === 'find:990001');
            return { kept: !!n, hours: n && Math.round((n.until - t) / 3600000), banner: document.querySelectorAll('.notice--treasure').length };
        });
        check(away.kept && away.hours === 21 && away.banner === 0, `a treasure found while away should be kept with the notices for the rest of its day, with no banner (${JSON.stringify(away)})`);
        await page.locator('.inbox-btn').click();
        await page.locator('.inbox-btn').click();
        await page.locator('.inbox-note[data-note="find:990001"] .inbox-drop').click();
        check(await page.evaluate(() => !window.__dg.inbox.notes.some((x) => x.key === 'find:990001')), 'its × should put it away');
        await page.locator('.inbox-go').first().click();
        await page.waitForSelector('.world-ground[src^="assets/forest/ground"]', { timeout: 4000 }).catch(() => check(false, 'Go in the notices should take the player to the Forest'));
        await dg('__dg.ui.travel("outpost")');
        await page.waitForSelector('.world-ground[src^="assets/world/ground"]', { timeout: 4000 }).catch(() => {});
        // the banner's own Go: as before (told again, as a reload would)
        await dg('__dg.bossNote.told.clear()');
        await dg('__dg.bossNote.look()');
        await page.waitForSelector('.notice--boss:not(.is-going)', { timeout: 6000 }).catch(() => {});
        check(await page.evaluate(() => window.__dg.inbox.notes.filter((n) => n.key.startsWith('boss:')).length) === 1, 'the same boss told again should stay one notice');
        await page.locator('.notice--boss .notice-go').click();
        await page.waitForSelector('.world-ground[src^="assets/forest/ground"]', { timeout: 4000 }).catch(() => check(false, 'Go should take the player to the Forest'));
        await dg('__dg.bossNote.look()');
        check(await page.locator('.notice--boss:not(.is-going)').count() === 0, 'a boss is told of once');
        // back, and on past this boss, so the Forest below is as it would be
        const out = await dg('__dg.store.request([{ type: "bossLook" }]).then(([r]) => r.result)');
        if (out.boss) await page.evaluate((ms) => window.__dg.shiftClock(ms), out.boss.end - out.now + 1000);
        // (the time gone by reaches the Farm with the next sync, as when a player comes back to the page: looks alone do not
        // touch the save)
        await dg('__dg.store.sync()');
        await dg('__dg.ui.travel("outpost")');
        await page.waitForSelector('.world-ground[src^="assets/world/ground"]', { timeout: 4000 }).catch(() => {});
        await page.waitForFunction(() => !window.__dg.world.hero.walking, null, { timeout: 8000 }).catch(() => {});
        await page.waitForTimeout(1500);           // (the hero walks in from the Forest's side: the land stops moving)
        check(await page.evaluate(() => !window.__dg.inbox.notes.some((n) => n.key.startsWith('boss:'))), 'a notice should go once what it told of is over (the boss gone)');
        // (the clock went on past the boss: what the Farm won meanwhile is simply there, no window since 0.48.23)
        check(await page.locator('.away').count() === 0, 'no "While you were away" window should open');
    }

    // ---- the Forest: gone to by the map; no creature stands about (they are in the tall grass), the squad's first creature behind the player
    // (the Giant aside: it stands in the Forest while its Hollow is switched off, as here: js/ui/giant.js giantScene)
    {
        await visit('map');
        await page.locator('.map-place[data-place="forest"]').click();
        await page.waitForSelector('.world-ground[src^="assets/forest/ground"]', { timeout: 4000 }).catch(() => check(false, 'a press on the Forest should take the player there'));
        await page.waitForSelector('.placewrap', { state: 'hidden', timeout: 3000 }).catch(() => {});
        await page.waitForTimeout(1500);
        const woods = await page.evaluate(async () => {
            const { FOREST } = await import('./js/data/forest-scene.js');
            const broken = [...document.querySelectorAll('.world img')].filter((img) => !img.hidden && img.complete && !img.naturalWidth).map((img) => img.getAttribute('src'));
            return { scene: window.__dg.ui.scene, wild: document.querySelectorAll('.wild:not(.wild--big):not([data-wild="giant"])').length, grass: FOREST.grass.length, buddy: window.__dg.world.buddy, first: window.__dg.store.save.cards[window.__dg.store.save.squad[0].c].id, broken };
        });
        check(woods.scene === 'forest' && woods.wild === 0 && woods.grass >= 12, `no creature should stand about the Forest, and tall grass grow there (${JSON.stringify(woods)})`);
        check(woods.buddy?.cardId === woods.first, `the squad's first creature should walk behind the player (${JSON.stringify(woods.buddy)})`);
        check(!woods.broken.length, `every picture should load (${JSON.stringify(woods)})`);
        await page.waitForTimeout(400);
        check(await page.evaluate(() => { const b = document.querySelector('.buddy').getBoundingClientRect(); const v = document.querySelector('.worldview').getBoundingClientRect(); return b.left >= v.left && b.right <= v.right && b.top >= v.top && b.bottom <= v.bottom; }), 'the creature brought should be on screen with the player');
        await shot('forest');
        // a fight: walking back and forth in the nearest tall grass, a creature jumps out ("!") and is fought there, without a menu
        const woodsBefore = await dg("({ coins: __dg.store.save.coins, fights: __dg.store.save.counters.forest })");
        // (noted by the page itself, watched from before the fight, as a short fight may be decided before the test looks: the
        // top bar's coins the moment the fighters come; how many fighters still stand when the bubble comes; when the coins
        // float up under the top bar, the bubble's moment, not the fight's start)
        await page.evaluate(() => {
            window.__barAtFight = null; window.__standing = null;
            window.__floatAt = null; window.__spentInFight = null; window.__xpFloat = false;
            const bar = () => Number((document.querySelector('header.top .purse-btn').title.match(/Coins: ([\d,]+)/) || [])[1]?.replace(/,/g, ''));
            const o = new MutationObserver(() => {
                if (window.__barAtFight === null) { if (!document.querySelector('.fighter')) return; window.__barAtFight = bar(); }
                const up = document.querySelector('header.top .purse-float:not(.purse-float--spent)');
                if (document.querySelector('header.top .purse-float--spent')) window.__spentInFight = document.querySelector('header.top .purse-float--spent').textContent;
                if (window.__floatAt === null && up) {
                    window.__floatAt = document.querySelector('.loot-bubble:not(.loot-bubble--alert)') ? 'with' : `before (${up.textContent})`;
                    window.__xpFloat = !!document.querySelector('header.top .purse-float[data-under="level"]');
                }
                if (window.__standing === null && document.querySelector('.loot-bubble:not(.loot-bubble--alert)')) window.__standing = document.querySelectorAll('.fighter').length;
                if (window.__standing !== null && window.__floatAt !== null) o.disconnect();
            });
            o.observe(document.body, { childList: true, subtree: true });
        });
        const met = await grassFight(page);
        check(met.fight, `walking in the tall grass, a creature should jump out and be fought on the map (${JSON.stringify(met.row)})`);
        check(met.alert, 'a "!" should show over the player when something jumps out');
        check(await page.evaluate(() => { const g = document.querySelector('.actor--me .actor-grass'); return !!g && !g.hidden; }), 'standing in the grass, its blades should be over the player\'s feet only (a strip)');
        check(await page.locator('.placewrap').isHidden(), 'the fight should play in the world, with no menu');
        check(await page.locator('.fighter').count() === 2 && await page.locator('.fighter-hp').count() === 2, 'two fighters, each with its health bar');
        { const barCoins = await page.evaluate(() => window.__barAtFight);
          check(barCoins === woodsBefore.coins, `while the fight plays, the top bar should still show the coins from before it (${barCoins}, ${woodsBefore.coins})`); }
        await shot('forest-fight');
        await page.waitForSelector('.loot-bubble:not(.loot-bubble--alert)', { timeout: 15000 }).catch(() => check(false, 'what the fight gave should float up'));
        const fought = await page.evaluate(() => ({ coins: window.__dg.store.save.coins, fights: window.__dg.store.save.counters.forest, bubble: document.querySelector('.loot-bubble:not(.loot-bubble--alert)')?.innerText.replace(/\s+/g, ' ').trim(), lost: document.querySelector('.loot-bubble:not(.loot-bubble--alert)')?.classList.contains('is-lost'), fighters: document.querySelectorAll('.fighter').length, wild: document.querySelectorAll('.wild:not(.wild--big):not([data-wild="giant"])').length }));
        // (what it gave shows the moment it is decided, not once the fight is cleared away)
        const standing = await page.evaluate(() => window.__standing);
        check(fought.fights === woodsBefore.fights + 1 && standing === 2, `the fight should be counted, and what it gave show while the fighters still stand there (${standing}, ${JSON.stringify(fought)})`);
        check(await page.waitForFunction(() => !document.querySelector('.fighter'), null, { timeout: 4000 }).then(() => true, () => false), 'then the fight should be cleared away');
        check(fought.lost ? /escaped!$/.test(fought.bubble) && fought.coins === woodsBefore.coins : /beaten!/.test(fought.bubble) && fought.coins > woodsBefore.coins, `a win should pay coins, a loss say the creature escaped (${JSON.stringify(fought)})`);
        check(fought.wild === 0, `and no creature should stand about after (${fought.wild})`);
        if (!fought.lost) {
            await page.waitForFunction(() => window.__floatAt !== null, null, { timeout: 4000 }).catch(() => {});
            const floatAt = await page.evaluate(() => window.__floatAt);
            check(floatAt === 'with' && !(await page.locator('.loot-bubble:not(.loot-bubble--alert) .ico').count()), `the coins should float up under the top bar as the creature falls, not in the bubble nor before (${floatAt})`);
            { const spent = await page.evaluate(() => window.__spentInFight || null); check(!spent, `nothing should show as spent in a fight (${spent})`); }
            check(await page.evaluate(() => window.__xpFloat), 'and the XP under the level');
        }
        const bubbleAt = await page.evaluate(() => { const el = document.querySelector('.loot-bubble:not(.loot-bubble--alert)'); if (!el) return null; const b = el.getBoundingClientRect(); const v = document.querySelector('.worldview').getBoundingClientRect(); const st = getComputedStyle(el); return { on: b.left >= v.left && b.right <= v.right && b.top >= v.top && b.bottom <= v.bottom && b.width > 20, b: [b.left, b.top, b.width, b.height], op: st.opacity, vis: st.visibility, disp: st.display }; });
        check(bubbleAt?.on, `the bubble should be on screen (${JSON.stringify(bubbleAt)})`);
        await shot('forest-loot');
        // the Camp: another creature is brought, and walks behind the player from then on
        await go('camp');
        const rows = await page.evaluate(() => [...document.querySelectorAll('.camp .pick-card')].map((el) => ({ uid: el.dataset.uid, on: el.classList.contains('is-on') })));
        check(rows.length >= 2 && rows.filter((r) => r.on).length === 1, `the Camp should list the creatures, the one brought lit (${JSON.stringify(rows)})`);
        await shot('forest-camp');
        const other = rows.find((r) => !r.on);
        if (other) {
            await page.locator(`.camp .pick-card[data-uid="${other.uid}"]`).click();
            await page.waitForTimeout(200);
            const now2 = await page.evaluate((uid) => ({ buddy: window.__dg.store.save.forest.buddy, on: document.querySelector('.camp .pick-card.is-on')?.dataset.uid, walks: window.__dg.world.buddy?.cardId, id: window.__dg.store.save.cards[uid].id }), other.uid);
            check(now2.buddy === other.uid && now2.on === other.uid && now2.walks === now2.id, `a creature picked at the Camp should be the one brought (${JSON.stringify(now2)})`);
        }
        await leave();
        await toastGone().catch(() => {});
        // in the middle, where the boss stands: no stone, and while none is out a sign says when the next comes
        const middle = await page.evaluate(() => ({ out: !!window.__dg.forest.boss, sign: window.__dg.world.sign, den: !!document.querySelector('.place[data-place="den"]') }));
        check(!middle.den && (middle.out ? middle.sign === null : /^Boss in(\d+ s|.*\d.*)$/.test(middle.sign || '')), `the boss's spot should have no stone, and a sign with the time to the next (${JSON.stringify(middle)})`);
        await go('map');
        const fromWoods = await mapView();
        const woodsHere = fromWoods.places.find((p) => p.here);
        check(woodsHere?.id === 'forest' && woodsHere.shown, `from the Forest the map should open with the Forest in sight, where the player is (${JSON.stringify(woodsHere)})`);
        await page.locator('.map-place[data-place="outpost"]').click();
        await page.waitForSelector('.world-ground[src^="assets/world/ground"]', { timeout: 4000 }).catch(() => check(false, 'the map should lead back from the Forest'));
        await page.waitForSelector('.placewrap', { state: 'hidden', timeout: 3000 }).catch(() => {});
        check(await page.locator('.wild, .buddy').count() === 0, 'and nothing of the Forest should be left in the outpost');
        // the owner switches the Forest off for a while (the stats page's Switches): a player in it is sent out at the
        // server's next answer, told why, and cannot go back in until it is on again
        const setSwitch = (off) => page.evaluate(async (off) => {
            const cloud = JSON.parse(localStorage.getItem('dreamgravity.fakecloud'));
            cloud.db.switches = { forest: { off, at: window.__dg.now() } };
            localStorage.setItem('dreamgravity.fakecloud', JSON.stringify(cloud));
            window.__dg.shiftClock(16000);                    // (the server reads them every 15 s)
            await window.__dg.store.look([{ type: 'boardLook' }]);
        }, off);
        await page.evaluate(() => window.__dg.ui.travel('forest'));
        await page.waitForSelector('.world-ground[src^="assets/forest/ground"]', { timeout: 4000 }).catch(() => {});
        await toastGone().catch(() => {});
        await setSwitch(true);
        const shut = await page.waitForFunction(() => window.__dg.ui.scene !== 'forest' && /The Forest is temporarily unavailable/.test(document.querySelector('.toast')?.innerText || ''), null, { timeout: 5000 }).then(() => true, () => false);
        check(shut, `a player in the Forest should be sent out when it is switched off, and told so (${await page.evaluate(() => window.__dg.ui.scene)})`);
        await toastGone().catch(() => {});
        await visit('map');
        await page.locator('.map-place[data-place="forest"]').click();
        check(await page.waitForFunction(() => /temporarily unavailable/.test(document.querySelector('.toast')?.innerText || ''), null, { timeout: 3000 }).then(() => true, () => false) && await page.evaluate(() => window.__dg.ui.scene !== 'forest'),
            'going there while it is off should say it is temporarily unavailable');
        await page.keyboard.press('Escape').catch(() => {});
        await setSwitch(false);
        await toastGone().catch(() => {});
    }
    await dg('__dg.store.sync()');

    // ---- the Lake: gone to by the map; fishing on the pier with no menu (the float, the needle over the water,
    // the catch popping up), the rod by itself, the fishing shop (bait, rods, fish sold), and the fish log
    {
        await visit('map');
        await page.locator('.map-place[data-place="lake"]').click();
        await page.waitForSelector('.world-ground[src^="assets/lake/ground"]', { timeout: 4000 }).catch(() => check(false, 'a press on the Lake should take the player there'));
        await page.waitForSelector('.placewrap', { state: 'hidden', timeout: 3000 }).catch(() => {});
        const lake = await page.evaluate(() => ({ scene: window.__dg.ui.scene, places: [...document.querySelectorAll('.place')].map((el) => el.dataset.place).sort(), broken: [...document.querySelectorAll('.world img')].filter((img) => !img.hidden && img.complete && !img.naturalWidth).map((img) => img.getAttribute('src')) }));
        check(lake.scene === 'lake' && ['chest', 'fishlog', 'fishshop', 'fishboard', 'map', 'rod', 'tackle'].every((id) => lake.places.includes(id)) && !lake.broken.length, `the Lake should have its rod, fish log, shop, chest and way out, every picture loaded (${JSON.stringify(lake)})`);
        // the lake's life: fish under the water and a frog on the pads (none where motion is to be kept down)
        const life = await page.evaluate(() => ({ fish: document.querySelectorAll('.ll-fish').length, frog: document.querySelectorAll('.ll-frog').length, calm: matchMedia('(prefers-reduced-motion: reduce)').matches }));
        check(life.calm ? life.fish + life.frog === 0 : life.fish === 6 && life.frog === 1, `the Lake should have its fish and its frog (${JSON.stringify(life)})`);
        await shot('lake');
        // at the rod: the hero takes it and the float goes out at once; no menu, no buttons but the bait's, a line saying Esc stops
        const toRod = async () => {
            await leave();
            await dg('__dg.world.visit("rod")');
            await page.waitForSelector('.fish-hud .fish-bait', { timeout: 8000 }).catch(() => check(false, 'walking to the rod should start fishing, the bait under the hero'));
            await page.waitForTimeout(300);
        };
        await toRod();
        check(await page.locator('.placewrap').isHidden() && await page.locator('.lf-cast, .lf-auto, .lf-stop').count() === 0, 'fishing should open no menu and show no buttons');
        const holding = await page.evaluate(() => ({ held: document.querySelector('.rf-rod.is-up')?.getAttribute('src'), stand: document.querySelector('.place[data-place="rod"] img')?.getAttribute('src'), hint: document.querySelector('.fish-hint')?.textContent }));
        check(/rodup-wooden/.test(holding.held || '') && /rodstand/.test(holding.stand || '') && /Esc to stop fishing/.test(holding.hint || ''), `at the rod the hero should hold it up over the water, the holder left with the bucket, a line saying Esc stops (${JSON.stringify(holding)})`);
        const xp0 = await dg('__dg.store.save.fishing.xp');
        /** Taps when the needle is in the green (or, `miss`, when it is not), as a player would. */
        const tapNeedle = (miss = false) => page.evaluate((miss) => new Promise((done) => {
            const tick = () => {
                const bar = document.querySelector('.lf-needle');
                if (!bar) { done(false); return; }
                const x = parseFloat(document.querySelector('.lf-hand').style.left);
                const z = document.querySelector('.lf-zone');
                const a = parseFloat(z.style.left);
                const w = parseFloat(z.style.width);
                const inside = x > a + w * .3 && x < a + w * .7;
                const outside = x < a - 8 || x > a + w + 8;
                if (miss ? outside : inside) { bar.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); done(true); } else requestAnimationFrame(tick);
            };
            tick();
        }), miss);
        /** A bite, waiting for the player ("A bite!"): reeled in by a tap, the needle comes. @returns whether it came */
        const toNeedle = async (msg) => {
            const bit = await page.waitForSelector('.lf-hookbox', { timeout: 12000 }).then(() => true, () => false);
            if (!bit) { if (msg) check(false, msg); return false; }
            await page.evaluate(() => document.querySelector('.lf-hookbox')?.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })));
            return page.waitForSelector('.lf-needle', { timeout: 3000 }).then(() => true, () => false);
        };
        await page.waitForSelector('.lf-hookbox', { timeout: 12000 }).catch(() => check(false, 'a cast should get a bite, waiting for the player'));
        await page.waitForTimeout(800);
        check(await page.locator('.lf-needle').count() === 0 && await page.locator('.lf-float.is-bite').count() === 1, 'at a bite the float should bob in rings, the needle waiting for the player to reel in');
        check(await toNeedle(), 'a tap on the bite should bring the needle over the water');
        await shot('lake-needle');
        for (let i = 0; i < 3; i++) { check(await tapNeedle(), `tap ${i + 1} should find the needle`); await page.waitForTimeout(60); }
        await page.waitForSelector('.lf-pop', { timeout: 6000 }).catch(() => check(false, 'three taps in the green should land the catch, popping up over the water'));
        await page.waitForTimeout(750);                // (it grows in)
        const landed = await page.evaluate(() => { const p = document.querySelector('.lf-pop'); const b = p?.getBoundingClientRect(); const v = document.querySelector('.worldview').getBoundingClientRect(); return { text: p?.innerText.replace(/\s+/g, ' ').trim(), star: /^\+\d+$/.test(p?.querySelector('.lf-star')?.textContent || ''), bare: !p?.querySelector('.lf-pop-xp, .lf-pop-coin') && !/mastery/i.test(p?.innerText || ''), card: !!p?.querySelector('.card .card-frame, .pack-img, img'), xp: window.__dg.store.save.fishing.xp, on: b && b.top >= v.top && b.bottom <= v.bottom && b.left >= v.left && b.right <= v.right, needle: !!document.querySelector('.lf-needle') }; });
        check(landed.star && landed.bare && landed.card && landed.xp > xp0 && landed.on && !landed.needle, `the catch should pop up on screen as its card, its mastery a star on it (${JSON.stringify(landed)})`);
        // a fish says what it weighed, under its card (and its kind's heaviest is kept in the index)
        const weighed = await page.evaluate(() => { const s = window.__dg.store.save; const fish = Object.values(s.index).filter((x) => x.g); return { kg: document.querySelector('.lf-pop .lf-kg')?.textContent || null, fish: fish.length, today: s.fishing.today?.g || 0 }; });
        if (weighed.fish) check(/^\d+\.\d{1,2} kg$/.test(weighed.kg || '') && weighed.today > 0, `a fish caught should show its weight in kg (${JSON.stringify(weighed)})`);
        else note('lake: the first catch was not a fish (no weight to see)');
        await shot('lake-caught');
        // T opens the chat, and fishing goes on: in it a space is a space (no cast), but at a bite Space goes to the needle
        await page.waitForTimeout(4200);
        await page.keyboard.press('t');
        await page.waitForSelector('.chat-panel:not([hidden])', { timeout: 3000 }).catch(() => check(false, 'T should open the chat'));
        // with nothing written yet, Space casts (and types nothing)
        await page.keyboard.press('Space');
        const cast0 = await page.waitForSelector('.lf-float', { timeout: 3000 }).then(() => true, () => false);
        check(cast0 && await page.locator('.chat-input').inputValue() === '' && await page.evaluate(() => document.activeElement?.classList.contains('chat-input')), 'Space in the chat with nothing written should cast, and leave the chat as it was');
        await toNeedle();
        if (await page.locator('.lf-needle').count()) await tapNeedle(true);       // (let that fish go)
        await page.waitForSelector('.lf-needle', { state: 'detached', timeout: 6000 }).catch(() => {});
        await page.waitForSelector('.lf-float', { state: 'detached', timeout: 6000 }).catch(() => {});
        await page.waitForTimeout(4200);
        await page.locator('.chat-input').focus();
        await page.keyboard.type('hi there');
        check(await page.locator('.chat-input').inputValue() === 'hi there' && await page.locator('.lf-float').count() === 0, 'typing in the chat while fishing should type its spaces, not cast');
        await page.locator('.worldview').focus().catch(() => {});
        await page.evaluate(() => document.activeElement?.blur());
        await page.keyboard.press('Space');
        await page.locator('.chat-input').focus();                  // (back to writing while the float waits)
        await page.waitForSelector('.lf-hookbox', { timeout: 12000 }).catch(() => check(false, 'a cast should get a bite'));
        check(await page.evaluate(() => document.activeElement?.classList.contains('chat-input')), 'a bite should leave the chat its focus (the line being written)');
        // (`tapped`: the bite reeled in, the needle swinging, by the key)
        const tookNow = () => page.evaluate(() => ({ typed: document.querySelector('.chat-input').value, tapped: !document.querySelector('.lf-hookbox') }));
        // a message begun: its spaces stay spaces at a bite too (a stray tap would lose the fish)
        await page.keyboard.press('Space');
        await page.waitForTimeout(150);
        const kept = await tookNow();
        check(kept.typed === 'hi there ' && !kept.tapped, `at a bite, Space in a message being written should stay a space (${JSON.stringify(kept)})`);
        // the line sent (or emptied): Space is the needle's again
        await page.locator('.chat-input').fill('');
        await page.keyboard.press('Space');
        await page.waitForTimeout(150);
        const took = await tookNow();
        check(took.typed === '' && took.tapped && await page.locator('.lf-needle').count() === 1, `at a bite, Space in an empty chat should reel in, the needle coming (${JSON.stringify(took)})`);
        if (await page.locator('.lf-needle').count()) await tapNeedle(true);       // (let that fish go)
        await page.waitForSelector('.lf-needle', { state: 'detached', timeout: 6000 }).catch(() => {});
        check(await page.evaluate(() => document.activeElement?.classList.contains('chat-input')), 'and after the fish, the chat should still have it');
        await page.locator('.chat-input').press('Escape');
        await page.waitForSelector('.chat-panel', { state: 'hidden', timeout: 3000 }).catch(() => {});
        // a miss: the fish gets away (casts are four seconds apart); this cast by Space, the needle's key
        await page.waitForTimeout(4200);
        await page.keyboard.press('Space');
        await page.waitForSelector('.lf-hookbox', { timeout: 12000 }).catch(() => check(false, 'a second cast, by Space, should get a bite'));
        await page.keyboard.press('Space');                         // (and Space reels it in)
        await page.waitForSelector('.lf-needle', { timeout: 3000 }).catch(() => check(false, 'Space at a bite should bring the needle'));
        check(await tapNeedle(true), 'the needle should be there to miss');
        await page.waitForSelector('.loot-bubble.is-lost', { timeout: 6000 }).catch(() => check(false, 'a tap outside the green should lose the fish'));
        // the rod by itself: nothing at once, a whole wait first; no casting by hand meanwhile
        // (a bite left a minute turns it on: started here as that does)
        await page.waitForTimeout(4200);
        await dg('__dg.ui.autoFish.start("lake")');
        await page.waitForFunction(() => window.__dg.ui.autoFish.on, null, { timeout: 8000 }).catch(() => check(false, 'the rod should fish by itself once turned on'));
        await page.waitForTimeout(1500);
        const early = await page.evaluate(() => ({ pop: !!document.querySelector('.lf-pop.is-auto'), left: window.__dg.ui.autoFish.left() }));
        check(!early.pop && early.left > 60000, `turned on, the rod should catch nothing at once (${JSON.stringify(early)})`);
        // a cast by hand (Space) stops it
        await page.keyboard.press('Space');
        await page.waitForFunction(() => !window.__dg.ui.autoFish.on && document.querySelector('.lf-float'), null, { timeout: 5000 }).catch(() => check(false, 'a cast by hand should stop the rod fishing by itself'));
        await toNeedle();
        if (await page.locator('.lf-needle').count()) await tapNeedle(true);       // (let that fish go)
        await page.waitForSelector('.lf-needle', { state: 'detached', timeout: 6000 }).catch(() => {});
        await dg('__dg.ui.autoFish.start("lake")');
        await page.waitForFunction(() => window.__dg.ui.autoFish.on && !document.querySelector('.lf-hookbox, .lf-needle'), null, { timeout: 5000 }).catch(() => check(false, 'the rod should fish by itself again'));
        await dg(`__dg.shiftClock(${await page.evaluate(async () => (await import("./js/game/fishing.js")).rodOf(window.__dg.store.save).autoMs) + 1000})`);
        await dg('__dg.ui.autoFish.poke()');
        await page.waitForSelector('.lf-pop.is-auto', { timeout: 8000 }).catch(() => check(false, 'a whole wait later the rod should catch something'));
        await page.waitForTimeout(800);
        const rod = await page.evaluate(() => ({ on: window.__dg.ui.autoFish.on, pop: document.querySelector('.lf-pop.is-auto')?.innerText, bar: document.querySelectorAll('.boost--rod, .boost img[src*="rod"]').length, float: !!document.querySelector('.lf-float.is-waiting') }));
        // (the night's moon tag, Rare x1.25, stands beside it from 20:00 to 06:00 Paris: the rod by itself fishes rarer too)
        const tags = await page.evaluate(() => [...document.querySelectorAll('.fish-hud .fish-tag:not(.fish-tag--night)')].filter((t) => t.offsetParent).map((t) => t.textContent).join('|'));
        const stops = await page.evaluate(() => [document.querySelector('.fish-hint')?.textContent, document.querySelectorAll('.fish-run rect').length]);
        check(/^(Esc|Tap yourself) to stop( fishing)?$/.test(stops[0] || '') && stops[1] === 2, `and the line only how to stop, a light running round the tag (${stops})`);
        check(tags === 'Auto', `while the rod fishes by itself one tag should say Auto, in place of the bait (${tags})`);
        check(rod.on && !!rod.pop && rod.bar === 0 && rod.float, `the rod by itself should show its float out and its catch over the water, nothing in the top bar (${JSON.stringify(rod)})`);
        await shot('lake-auto');
        // with the rod in hand the hero stays: a tap on the ground does not move them
        const at = await page.evaluate(() => [window.__dg.world.hero.x, window.__dg.world.hero.y]);
        const vb = await page.locator('.worldview').boundingBox();
        await page.mouse.click(vb.x + vb.width / 2, vb.y + vb.height - 30);
        await page.waitForTimeout(700);
        const still = await page.evaluate(() => [window.__dg.world.hero.x, window.__dg.world.hero.y]);
        check(still[0] === at[0] && still[1] === at[1] && await page.locator('.fish-hud').count() === 1, `fishing, the hero should stay at the rod (${at} -> ${still})`);
        // nor does a drag: not on the ground, not starting on the rod's picture or the catch over the water
        const camAt = () => page.evaluate(() => { const v = document.querySelector('.worldview'); const w = document.querySelector('.world'); const r = w.getBoundingClientRect(); return [v.scrollLeft, v.scrollTop, Math.round(r.left), Math.round(r.top), document.scrollingElement.scrollTop]; });
        const cam0 = await camAt();
        for (const [fx, fy] of [[0.5, 0.85], [0.5, 0.45], [0.3, 0.6]]) {
            await page.mouse.move(vb.x + vb.width * fx, vb.y + vb.height * fy);
            await page.mouse.down();
            for (let i = 1; i <= 8; i++) { await page.mouse.move(vb.x + vb.width * fx + i * 12, vb.y + vb.height * fy + i * 9); await page.waitForTimeout(40); }
            await page.waitForTimeout(300);
            await page.mouse.up();
        }
        await page.waitForTimeout(500);
        const dragged = await page.evaluate(() => [window.__dg.world.hero.x, window.__dg.world.hero.y]);
        check(dragged[0] === at[0] && dragged[1] === at[1], `fishing, a drag should not move the hero (${at} -> ${dragged})`);
        // nor a tap on another place's name: the hero does not walk off with the rod
        if (await page.evaluate(() => { const l = document.querySelector('.place-label:not([data-place="rod"])'); l?.click(); return !!l; })) await page.waitForTimeout(800);
        const labelled = await page.evaluate(() => [window.__dg.world.hero.x, window.__dg.world.hero.y, document.querySelectorAll('.fish-hud').length]);
        check(labelled[0] === at[0] && labelled[1] === at[1] && labelled[2] === 1, `fishing, a tap on a place's name should not walk the hero off (${at} -> ${labelled})`);
        const cam1 = await camAt();
        check(cam0.join() === cam1.join(), `fishing, a drag should not move the view either (${cam0} -> ${cam1})`);
        // Esc puts the rod back and stops it fishing by itself; standing there, a line says Space starts again
        await page.keyboard.press('Escape');
        await page.waitForTimeout(800);
        const put = await page.evaluate(() => ({ rod: document.querySelectorAll('.rf-rod').length, auto: window.__dg.ui.autoFish.on, hint: document.querySelector('.fish-hint')?.textContent }));
        check(!put.rod && !put.auto && /^Space to start fishing$/.test(put.hint || ''), `Esc should put the rod away, a line saying Space starts again (${JSON.stringify(put)})`);
        // anywhere on the pier's wide end fishes, not only its five spots: between two of them, at its front edge
        await dg('import("./js/ui/scenes.js").then(({ SCENES }) => { const [x, y] = SCENES.lake.places.rod.spot; return new Promise((done) => window.__dg.world.goTo([x - 10, y - 21], done)); })');
        await page.waitForTimeout(600);
        const between = await page.evaluate(() => document.querySelector('.fish-hint')?.textContent || '');
        check(/^Space to start fishing$/.test(between), `between two spots of the pier a line should say how to start fishing (${between})`);
        await go('fishshop');
        const away = await page.evaluate(() => ({ hud: document.querySelectorAll('.fish-hud, .rf-rod').length, auto: window.__dg.ui.autoFish.on, stand: document.querySelector('.place[data-place="rod"] img')?.getAttribute('src') }));
        check(!away.hud && !away.auto && !/rodstand/.test(away.stand || ''), `walking away should put the rod back and stop it fishing by itself (${JSON.stringify(away)})`);
        // the shop: bait (bought, chosen at once), rods (the next one shut by mastery), fish sold
        const shopBait = await page.evaluate(() => [...document.querySelectorAll('.fishshop .shop-cell')].map((r) => `${r.dataset.bait}:${!!r.querySelector('.card .card-frame')}`));
        check(shopBait.join() === 'worms:true,corn:true,shrimp:true,lure:true,minnow:true', `the shop should sell five baits, each a card (${shopBait})`);
        check(await page.locator('.fishshop p').count() === 0, 'and say nothing under them');
        const shut = await page.evaluate(() => ['shrimp', 'lure', 'minnow'].map((b) => document.querySelector(`.shop-cell[data-bait="${b}"].is-shut .shop-tag`)?.textContent).join());
        check(shut === 'LV 10,LV 25,LV 30', `Shrimp should open at mastery 10, the Golden Lure at 25, the Silver Minnow at 30 (${shut})`);
        await shot('lake-shop');
        await page.locator('.shop-cell[data-bait="worms"] .btn').first().click();
        await page.waitForFunction(() => window.__dg.store.save.fishing.bait.worms === 1 && window.__dg.store.save.fishing.use === 'worms', null, { timeout: 4000 }).catch(() => check(false, 'bought bait should be held and chosen'));
        await page.locator('.fishshop .seg-b', { hasText: 'Rods' }).click();
        const rods = await page.evaluate(() => [...document.querySelectorAll('.fishshop .shop-cell')].map((r) => `${r.dataset.rod}:${r.querySelector('.shop-tag')?.textContent || 'buy'}:${!!r.querySelector('.card .card-frame')}`));
        check(rods.join() === 'wooden:In use:true,bamboo:LV 10:true,carbon:LV 25:true,golden:LV 40:true,leaping:Built at the mill:true,stormcaller:Built at the mill:true,leviathan:Built at the mill:true', `the rods, cards: the wooden one in use, the others shut by mastery (${rods})`);
        check(await page.locator('.fishshop .xp-bar').count() === 0, 'the rods should not show the mastery bar');
        await shot('lake-rods');
        await page.locator('.fishshop .seg-b', { hasText: 'Sell fish' }).click();
        const fish = await page.locator('.fishshop .shop-cell[data-fish] .card').count();
        if (fish) {
            const coins = await dg('__dg.store.save.coins');
            await page.locator('.fishshop .shop-cell[data-fish] .btn').first().click();
            await page.waitForFunction((c) => window.__dg.store.save.coins > c, coins, { timeout: 6000 }).catch(() => check(false, 'selling fish should pay coins'));
        } else note('lake: nothing caught was a fish this time');
        // back at the rod: the cast (at once) uses the bait up, the bait button showing none left
        await page.waitForTimeout(4200);
        await toRod();
        await toNeedle();
        check(await page.evaluate(() => !window.__dg.store.save.fishing.bait.worms && window.__dg.store.save.fishing.use === null) && /No bait/.test(await page.locator('.fish-bait').innerText()), 'a cast should use the bait up');
        await tapNeedle(true);
        await page.waitForTimeout(800);
        await page.keyboard.press('Escape');
        // the fish log: every fish, the caught ones by name, no track of rewards to see
        await go('fishlog');
        const log = await page.evaluate(() => ({ n: document.querySelectorAll('.fish-entry.card').length, rows: [...document.querySelectorAll('.fish-row')].map((r) => `${r.dataset.rarity}:${r.querySelectorAll('.card').length}`).join(), steps: document.querySelectorAll('.fish-step').length, head: document.querySelector('.fishlog .head')?.textContent }));
        check(log.n === 38 && log.rows === 'common:5,basic:5,uncommon:5,rare:5,superior:5,epic:5,heroic:5,treasure:3' && log.steps === 0 && /^Fish log \d+\/35$/.test(log.head || ''), `the fish log should show the 35 fish and 3 treasures as cards, a row a rarity, and no reward track (${JSON.stringify(log)})`);
        // (a style of the same name elsewhere once put each row's title beside its cards)
        const under = () => page.evaluate(() => [...document.querySelectorAll('.fish-row')].every((r) => { const [a, b] = [...r.children].map((x) => x.getBoundingClientRect()); return b.top >= a.bottom - 1 && b.left <= a.left + 8 && b.width > r.clientWidth * .9; }));
        check(await under(), 'each rarity of the fish log should have its title over its cards, the cards as wide as the menu');
        await shot('lake-log');
        // the bucket of rods and bait by it: the fishing level, and the next rod it opens
        await go('tackle');
        const mastery = await page.evaluate(() => ({ lv: document.querySelector('.mastery-lv b')?.textContent, perks: document.querySelectorAll('.mastery-perk').length,
            next: document.querySelectorAll('.mastery-next .mr-row .fish-cards > *').length }));
        check(/^\d+$/.test(mastery.lv || '') && mastery.perks === 2 && mastery.next >= 1, `the fishing level should show its level, what it gives and all of the next reward (${JSON.stringify(mastery)})`);
        await shot('lake-mastery');
        await page.locator('.fishmastery .seg-b', { hasText: 'All rewards' }).click();
        await page.waitForSelector('.mr-line .mr-row', { timeout: 3000 }).catch(() => {});
        const rewards = await page.evaluate(() => [...document.querySelectorAll('.mr-line .mr-row')].map((r) => Number(r.dataset.level)));
        check(rewards.length >= 10 && rewards.join() === [...rewards].sort((a, b) => a - b).join() && rewards.includes(5) && rewards.includes(50) && await page.locator('.mr-line .mr-you').count() === 1, `every mastery reward should be on the timeline by level, the player marked on it (${rewards})`);
        await shot('lake-mastery-rewards');
        // the leaderboard right of the shop: three tabs, and a guest is told it is not on it
        await go('fishboard');
        await page.waitForSelector('.fb-you, .fb-wait:not(:has-text("Loading"))', { timeout: 5000 }).catch(() => {});
        const fb = await page.evaluate(() => ({ tabs: [...document.querySelectorAll('.fishboard .seg-b')].map((b) => b.textContent).join(), guest: !!document.querySelector('.fb-guest'), prize: !!document.querySelector('.fb-prize .pack-img, .fb-prize img') }));
        const clock = await page.locator('.fb-daily').innerText();
        check(/^today · new in \d+ (h|min)/i.test(clock), `the leaderboard should say it is today's, and how long until a new one (${clock})`);
        check(fb.tabs === 'Today,All time,Best catch,Most fish,Level' && fb.guest && fb.prize, `the fishing leaderboard should have Today and All time, three tabs, its prize, and tell a guest it is not on it (${JSON.stringify(fb)})`);
        await shot('lake-board');
        // the chest's Items: no selling there any more
        await page.evaluate(() => window.__dg.ui.go('chest/items'));
        await page.waitForSelector('.items, .chest .panel', { timeout: 3000 }).catch(() => {});
        check(await page.locator('.sell-fish').count() === 0, 'fish should not be sold from the chest');
        await go('map');
        await page.locator('.map-place[data-place="outpost"]').click();
        await page.waitForSelector('.world-ground[src^="assets/world/ground"]', { timeout: 4000 }).catch(() => check(false, 'the map should lead back from the Lake'));
        await page.waitForSelector('.placewrap', { state: 'hidden', timeout: 3000 }).catch(() => {});
        // ---- the River (opened here by hand): one tap on its stepping stones walks all the way over, the far
        // bank off the screen on a phone; fishing from a bank, the needle stays on the screen
        await page.evaluate(() => window.__dg.ui.travel('river'));
        await page.waitForSelector('.world-ground[src^="assets/river/ground"]', { timeout: 8000 });
        const tapArt = async ([x, y]) => {
            const [sx, sy] = await page.evaluate(([x, y]) => { const g = document.querySelector('.world-ground'), r = g.getBoundingClientRect(), k = r.width / g.naturalWidth; return [r.left + x * k, r.top + y * k]; }, [x, y]);
            await page.mouse.click(sx, sy);
        };
        const stones = await page.evaluate(async () => (await import('./js/data/river.js')).RIVER.flow.stones);
        const fordY = Math.round(stones.reduce((a, s) => a + s[1], 0) / stones.length);
        await dg(`new Promise((done) => window.__dg.world.goTo([${stones[0][0] - 16}, ${fordY}], done))`);
        await page.waitForTimeout(600);
        await tapArt([stones[1][0], fordY - 6]);           // (a little above the stones: not a cast)
        const crossed = await page.waitForFunction((x) => !window.__dg.world.hero.moving && window.__dg.world.hero.x > x, stones.at(-1)[0], { timeout: 10000 }).then(() => true, () => false);
        check(crossed && await page.locator('.rf-rod').count() === 0, `one tap on the River's stones should walk all the way over (${await dg('[Math.round(__dg.world.hero.x), Math.round(__dg.world.hero.y)]')})`);
        // (the walk's player cannot fish here yet: the needle's box is pinned as fishing pins it, out over the water)
        const fits = await page.evaluate(() => {
            const w = window.__dg.world, el = document.createElement('div');
            el.className = 'lf-needlebox';
            el.innerHTML = '<b class="lf-bite">A bite!</b><div class="lf-needle"></div>';
            const off = w.pin([w.hero.x - 30, w.hero.y - 36], el, { inView: true });
            const r = el.getBoundingClientRect();
            off();
            return [Math.round(r.left), Math.round(r.right), innerWidth];
        });
        check(fits[0] >= 0 && fits[1] <= fits[2], `the fishing needle should stay on the screen, out over the River (${fits})`);
        // the River's menus: nothing in them to scroll sideways (a card's frame reaches past the card)
        const wide = [];
        for (const id of ['mill', 'workshop', 'riverlog', 'otters', 'hut', 'campfire', 'shed', 'fishboard']) {
            await page.evaluate((id) => { window.__dg.world.put(id); window.__dg.world.visit(id); }, id);
            await page.waitForSelector(`.placepanel[data-place="${id}"] .placebody`, { timeout: 5000 }).catch(() => {});
            await page.waitForTimeout(300);
            const w = await page.evaluate(() => { const b = document.querySelector('.placebody'); return b && b.scrollWidth > b.clientWidth + 1 ? `${b.scrollWidth}>${b.clientWidth}` : ''; });
            if (w) wide.push(`${id} ${w}`);
            await leave();
        }
        check(!wide.length, `no menu at the River should scroll sideways (${wide.join(', ')})`);
        await page.keyboard.press('Escape');
        await page.evaluate(() => window.__dg.ui.travel('outpost'));
        await page.waitForSelector('.world-ground[src^="assets/world/ground"]', { timeout: 8000 });
    }
    await dg('__dg.store.sync()');

    // ---- settings (the gear), and the game surviving a reload
    await leave();
    await click('Settings');
    await page.waitForSelector('.placepanel[data-place="settings"]');
    await shot('settings');
    const snapOf = () => dg('JSON.stringify([__dg.store.save.coins, Object.keys(__dg.store.save.cards).sort(), __dg.store.save.progress])');
    const snapshot = await snapOf();
    await dg('__dg.store.sync()');
    await page.reload({ waitUntil: 'load' });
    await page.waitForSelector('.worldview');
    const reloaded = await snapOf();
    check(reloaded === snapshot, `the game should survive a reload (${snapDiff(snapshot, reloaded)})`);
    check(await page.locator('.placepanel[data-place="settings"]').count() === 1, 'a reload should come back to the menu that was open');
    await shot('after-reload');

    // a battle still on when the page is loaded again is played on, in the Cave
    await leave();
    await enterCave();
    await page.locator('.wild[data-wild^="hunt."]').first().click();
    await page.waitForSelector('.battle-panel .battle-bar .btn');
    await page.evaluate(() => window.__dg.ui.travel('outpost'));        // (as if the page were left from elsewhere)
    await dg('__dg.store.sync()');
    await page.reload({ waitUntil: 'load' });
    await page.waitForSelector('.battle-panel .battle-bar .btn', { timeout: 15000 });
    check(await scene() === 'cave' && await page.locator('.arena-fighter').count() === 6 && await page.locator('.fight-ring:not([hidden])').count() === 0 && await dg('__dg.world.inRing(0, 0)') === false, 'a reload in the middle of a battle should bring the player back to it, in the Cave (no ring drawn: the player stands still)');
    await shot('battle-reloaded');
    await click('Give up');
    await page.locator('.confirm').getByRole('button', { name: 'Give up', exact: true }).click();
    await page.waitForSelector('.battle-panel', { state: 'detached' });
    await through('door', 'outpost');

    // ---- a perfect card (made by hand) gets its mark
    await page.evaluate(async () => {
        const state = JSON.parse(localStorage.getItem('dreamgravity.fakecloud'));
        const save = state.db.saves[state.user.id].data;
        const card = state.db.saveCards[state.user.id][save.squad[0].c];          // (its row: a creature's keeps its qualities)
        for (const key of Object.keys(card.q)) card.q[key] = 100;
        state.db.saves[state.user.id].rev += 1;
        localStorage.setItem('dreamgravity.fakecloud', JSON.stringify(state));
        await window.__dg.store.sync();
    });
    await visit('chest');
    await page.waitForTimeout(150);
    // (an item can roll perfect by itself, so there may be more than one)
    check(await page.locator('.grid .card--perfect[data-kind="creature"] .card-star').count() >= 1, 'a perfect card should carry a star');
    const starOnValue = await page.evaluate(() => [...document.querySelectorAll('.grid .card--perfect')].some((card) => {
        const [a, b] = [card.querySelector('.card-star').getBoundingClientRect(), card.querySelector('.card-value').getBoundingClientRect()];
        return a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
    }));
    check(!starOnValue, 'the star of a perfect card should not cover its value');
    await page.locator('.grid .card--perfect[data-kind="creature"]').first().click();
    check(await page.locator('.detail .quality--max').count() === 2 && /perfect/i.test(await page.locator('.detail .perfect-note').innerText()), 'a perfect creature\'s details should show 100 for both stats');
    await click('Close');
    await shot('perfect');

    // a card's details: a card of the squad says its slot and can be taken out; a spare one has no squad part at all
    // (cards are put in the squad on the Squad tab)
    {
        const seen = [];
        const cards = page.locator('.placebody .grid button.card');
        for (let i = 0; i < Math.min(await cards.count(), 10); i++) {
            await cards.nth(i).click();
            await page.waitForSelector('.detail');
            seen.push(await page.evaluate(() => ({ heads: [...document.querySelectorAll('.detail h3')].map((el) => el.innerText.trim()).join('|'), buttons: [...document.querySelectorAll('.detail button')].map((el) => el.innerText.trim()).join('|') })));
            await click('Close');
            await page.waitForSelector('.detail', { state: 'detached' });
        }
        check(seen.every((d) => !/put in your squad/i.test(d.heads) && !/Slot \d/i.test(d.buttons)), `a card's details should not offer the squad's slots (${JSON.stringify(seen.find((d) => /put in your squad/i.test(d.heads) || /Slot \d/i.test(d.buttons)))})`);
        check(seen.some((d) => !/squad|expedition/i.test(d.heads) && /Feed cards to it/i.test(d.buttons) && !/Take out/i.test(d.buttons)), `a spare card should show no squad part, and still be fed (${JSON.stringify(seen.map((d) => d.heads))})`);
    }

    // ---- a newer build on the host: the game loads it by itself, but not while something is open
    {
        await leave();
        // (the host's answer to "which version is the newest" is made up; the page's own files stay as they are)
        const route = (r) => (r.request().resourceType() === 'fetch' ? r.fulfill({ contentType: 'text/javascript', body: 'export const BUILD = 999999;\n' }) : r.continue());
        await page.route('**/js/data/build.js*', route);
        await toastGone().catch(() => {});
        await page.evaluate(() => { window.__sameLoad = true; });
        // (somewhere of the player's own: the new page should put them back there, not where games start)
        const vb0 = await page.locator('.worldview').boundingBox();
        await page.mouse.click(vb0.x + vb0.width * 0.3, vb0.y + vb0.height * 0.55);
        // (stood still: not moving, and on the same spot for a while; a walk with turns in it stops for a moment at each)
        const spot = () => page.evaluate(() => [Math.round(window.__dg.world.hero.x), Math.round(window.__dg.world.hero.y), window.__dg.world.hero.moving].join());
        for (let k = 0, was = ''; k < 40; k++) { const now = await spot(); if (now === was && now.endsWith('false')) break; was = now; await page.waitForTimeout(300); }
        const stood = await page.evaluate(() => ({ x: Math.round(window.__dg.world.hero.x), y: Math.round(window.__dg.world.hero.y), scene: window.__dg.lobby.room }));
        await page.locator('.top .lvl').click();
        await page.locator('.xps-row[data-xp="pxp"] .xps-what').click();
        await page.waitForSelector('.level-sheet');
        check(await page.evaluate(() => window.__dg.build.check()) === 999999, 'the game should see that the host has a newer build');
        await page.getByText('A new version is out. The game loads it when you close this.').waitFor({ timeout: 4000 }).catch(() => check(false, 'with a sheet open, the new version should be announced'));
        await page.waitForTimeout(1500);
        check(await page.evaluate(() => window.__sameLoad === true), 'and the game should not load itself again under an open sheet');
        const fetched = [];
        const seen = (r) => { if (r.resourceType() === 'fetch' && /\.(js|css|png|html)$/.test(r.url().split('?')[0])) fetched.push(r.url()); };
        page.on('request', seen);
        await page.locator('.level-sheet').getByRole('button', { name: 'Close' }).click();
        await page.waitForFunction(() => window.__sameLoad !== true && window.__dg?.build, null, { timeout: 30000 }).catch(() => check(false, 'once the sheet is closed, the game should load itself again'));
        page.off('request', seen);
        const names = fetched.map((u) => u.replace(/^.*?\/\/[^/]+\//, ''));
        check(['index.html', 'js/ui/main.js', 'js/game/ops.js', 'css/base.css', 'assets/icon/coin.png'].every((f) => names.includes(f)) && names.length > 60, `before that it should fetch its files afresh, code and pictures (${names.length} files)`);
        await page.waitForSelector('.world');
        const back = await page.evaluate(() => ({ x: Math.round(window.__dg.world.hero.x), y: Math.round(window.__dg.world.hero.y), scene: window.__dg.lobby.room }));
        check(JSON.stringify(back) === JSON.stringify(stood), `loaded anew for an update, the player should stand where they stood (${JSON.stringify(stood)} -> ${JSON.stringify(back)})`);
        // the page is still the old one here (the made-up host never had a newer one, as a host may hand
        // out old files a while): it waits a minute before it tries again, and after three tries asks the player
        await page.evaluate(() => { window.__sameLoad = true; });
        check(JSON.parse(await page.evaluate(() => sessionStorage.getItem('dreamgravity.updatedTo'))).tries === 1, 'the game should count the loads that came back old');
        await page.evaluate(() => window.__dg.build.check());
        await page.waitForTimeout(1500);
        check(await page.evaluate(() => window.__sameLoad === true), 'right after one that came back old, it should not load itself again');
        await page.evaluate(() => sessionStorage.setItem('dreamgravity.updatedTo', JSON.stringify({ to: 999999, tries: 3, at: Date.now() - 3600e3 })));
        await page.evaluate(() => window.__dg.build.check());
        await page.getByText('A new version is out. Reload the page to get it.').waitFor({ timeout: 4000 }).catch(() => check(false, 'a game still old after three loads should ask the player'));
        await page.waitForTimeout(1500);
        check(await page.evaluate(() => window.__sameLoad === true), 'and not go round in circles');
        // another player's newer build makes the game ask the host at once
        const asked = [];
        const ask = (r) => { if (/js\/data\/build\.js\?t=/.test(r.url())) asked.push(r.url()); };
        page.on('request', ask);
        await page.evaluate(() => window.__dg.build.hint(1e9));
        await page.waitForTimeout(500);
        page.off('request', ask);
        check(asked.length === 1, `a newer build seen in the lobby should make the game ask its host (${asked.length})`);
        await page.unroute('**/js/data/build.js*', route);
        // and a host that serves this very build, or an older one, changes nothing
        check(await page.evaluate(async () => (await import('./js/ui/update.js')).newerBuild()) === null, 'the build the page is on should not count as newer');
        // the player's own reload: back where they stood too
        const vb1 = await page.locator('.worldview').boundingBox();
        await page.mouse.click(vb1.x + vb1.width * 0.7, vb1.y + vb1.height * 0.6);
        await page.waitForFunction(() => !window.__dg.world.hero.moving, null, { timeout: 8000 }).catch(() => {});
        await page.waitForTimeout(400);
        const here = await page.evaluate(() => [Math.round(window.__dg.world.hero.x), Math.round(window.__dg.world.hero.y)]);
        await page.reload();
        await page.waitForFunction(() => window.__dg?.world, null, { timeout: 20000 });
        await page.waitForSelector('.world');
        const again = await page.evaluate(() => [Math.round(window.__dg.world.hero.x), Math.round(window.__dg.world.hero.y)]);
        check(again.join() === here.join(), `after a reload the player should stand where they stood (${here} -> ${again})`);
    }

    // ---- night (20:00 to 06:00 Paris time, the same for everybody): the world goes dark, its lamps glow warm, and the night market opens
    const clockTo = async (night) => {
        const ms = await page.evaluate(async (want) => { const n = await import('./js/game/night.js'); const t = window.__dg.now(); return n.isNight(t) === want ? 0 : n.nightTurn(t) - t + 3600 * 1000; }, night);
        if (!ms) return;
        await dg(`(async () => { await __dg.store.sync(); __dg.shiftClock(${ms}); await __dg.store.sync(); })()`);
    };
    await leave();
    // ---- going to another place: the loading screen for a second (the owner, 2026-12-28; none in the rest of the walk-through)
    {
        await dg('(window.__dgTest.cover = 1000, __dg.ui.travel("plaza"))');
        const seen = await page.evaluate(() => { const el = document.querySelector('.loading--travel'); return el && { scene: el.dataset.scene, scenes: el.dataset.scenes, top: document.elementFromPoint(innerWidth / 2, innerHeight / 2)?.closest('.loading--travel') === el }; });
        check(!!seen && seen.scenes.split(' ').includes(seen.scene) && seen.top, `going to the Plaza should show the loading screen over everything (${JSON.stringify(seen)})`);
        await shot('travel-cover');           // (at once: it fades out over its last 150 ms)
        await page.waitForSelector('.loading--travel', { state: 'detached', timeout: 2000 }).catch(() => check(false, 'and it should be gone after a second'));
        // (a shop's door is no change of place: none going into the Library and out again)
        const door = [];
        for (const to of ['library', 'plaza']) { await dg(`__dg.ui.travel("${to}")`); door.push(await page.evaluate(() => !!document.querySelector('.loading--travel'))); }
        check(!door.some(Boolean), `going in or out by a shop's door should show no loading screen (${door})`);
        await dg('window.__dgTest.cover = 0');
    }
    await page.waitForSelector('.world-ground[src*="assets/plaza/"]', { timeout: 4000 }).catch(() => check(false, 'the night: the walk should get to the Plaza'));
    await clockTo(true);
    const noBanners = async () => { for (const x of await page.locator('.notice .notice-x').all()) await x.click().catch(() => {}); };
    // below level 20 it is lit at night as any other (shown always), and only says the level it opens at
    await page.waitForSelector('.worldview.is-night', { timeout: 5000 }).catch(() => {});
    check(/nightshop-open(-snow)?\.png$/.test(await page.locator('.place[data-place="nightshop"] img').getAttribute('src')), 'at night below level 20 the night market should stand lit, as itself');
    // level 20, given by the server: it opens
    await toastGone().catch(() => {});
    await page.evaluate(async () => {
        const { playerXpFor, unlockLevel } = await import('./js/game/player.js');
        const cloud = JSON.parse(localStorage.getItem('dreamgravity.fakecloud'));
        cloud.db.saves[cloud.user.id].data.player = { xp: Math.max(cloud.db.saves[cloud.user.id].data.player.xp, playerXpFor(unlockLevel('nightshop'))) };
        cloud.db.saves[cloud.user.id].data.coins += 70000;          // (the night market is dear: enough for any one thing of it)
        localStorage.setItem('dreamgravity.fakecloud', JSON.stringify(cloud));
    });
    await dg('__dg.store.sync()');
    await page.getByText(/Now open: .*Night market/).waitFor({ timeout: 6000 }).catch(() => check(false, 'level 20 should say it opened the night market'));
    await page.waitForFunction(() => /nightshop-open/.test(document.querySelector('.place[data-place="nightshop"] img').getAttribute('src')), null, { timeout: 4000 }).catch(() => {});
    await page.waitForSelector('.worldview.is-night .world-night:not([hidden])', { timeout: 5000 }).catch(() => check(false, 'at night the Plaza should go dark'));
    const dark = await page.evaluate(async () => {
        const { PLAZA } = await import('./js/data/plaza.js');
        const g = document.querySelector('.world-night').getContext('2d');
        const lamp = PLAZA.seasons.normal.props.find((p) => p.sprite === 'streetlamp');
        const px = (x, y) => [...g.getImageData(Math.round(x), Math.round(y), 1, 1).data].slice(0, 3).reduce((a, b) => a + b, 0);
        const shop = document.querySelector('.place[data-place="nightshop"] img');
        return { lamp: px(lamp.at[0] + lamp.size[0] / 2, lamp.at[1] + lamp.size[1] * 0.22), corner: px(3, 3), stall: shop.getAttribute('src'), toast: document.querySelector('.toast')?.innerText || '' };
    });
    check(dark.lamp > dark.corner + 250 && dark.corner < 400, `at night the Plaza should be dark blue with a warm light round each lamp (${JSON.stringify(dark)})`);
    check(/nightshop-open/.test(dark.stall), `at night the night market's shutters should be open into a stall (${dark.stall})`);
    await page.waitForTimeout(400);
    await noBanners();
    await shot('plaza-night');
    // the casino's lit door and its bulbs are behind who stands before them, and whole again once they left
    const walkTo = async (at) => {
        await page.evaluate((to) => new Promise((done) => { window.__dg.world.goTo(to, done); setTimeout(done, 12000); }), at);
        await page.waitForTimeout(700);
        return page.evaluate(() => { const o = window.__dg.world.hero; return [Math.round(o.x), Math.round(o.y)]; });
    };
    // (how much is lit over the upper body of somebody whose feet are at x, y)
    const litOver = ([x, y]) => page.evaluate(([bx, by]) => [...document.querySelectorAll('.world-lit')]
        .reduce((n, l) => n + l.getContext('2d').getImageData(bx, by, 8, 8).data.filter((v, i) => i % 4 === 3 && v > 0).length, 0), [x - 3, y - 18]);
    const door = await page.evaluate(async () => (await import('./js/data/plaza.js')).PLAZA.seasons.normal.places.casino.spot);
    const stood = await walkTo([door[0], door[1] - 1]);
    const litFront = await litOver(stood);
    await shot('casino-door-night');
    await walkTo([door[0] + 133, door[1] + 74]);
    const litLeft = await litOver(stood);
    check(litFront === 0 && litLeft > 0, `at night the casino's lights should be behind who stands at its door, and whole again once they left (${JSON.stringify({ stood, litFront, litLeft })})`);
    // the other maps outdoors go dark too (and the Library, indoors, does not)
    for (const sc of ['outpost', 'lake', 'forest', 'library']) {
        await dg(`__dg.ui.travel("${sc}")`);
        await page.waitForTimeout(700);
        const nightNow = await page.evaluate(() => document.querySelector('.worldview').classList.contains('is-night'));
        check(nightNow === (sc !== 'library'), `at night ${sc} should ${sc === 'library' ? 'stay as it is (indoors)' : 'go dark'}`);
        await noBanners();
        await shot(`${sc}-night`);
    }
    await dg('__dg.ui.travel("plaza")');
    await page.waitForSelector('.world-ground[src*="assets/plaza/"]', { timeout: 4000 }).catch(() => {});
    await toastGone().catch(() => {});
    await go('nightshop');
    const stall = await page.evaluate(() => ({ n: document.querySelectorAll('.nightmarket .offer').length, ids: [...document.querySelectorAll('.nightmarket .offer')].map((el) => el.dataset.item), top: document.querySelector('.nightmarket .event-ends')?.innerText || '', coins: !!document.querySelector('.nightmarket .event-have') }));
    const tonight = await page.evaluate(async () => { const n = await import('./js/game/night.js'); return n.marketOffers(n.nightKey(window.__dg.now())).map((o) => o.id); });
    check(stall.n >= 1 && stall.n <= 5 && [...stall.ids].sort().join() === [...tonight].sort().join() && !stall.top && !stall.coins, `the night market should sell tonight's one to five things, with no clock over them (${JSON.stringify(stall)})`);
    await shot('nightmarket');
    const buyable = page.locator('.nightmarket .offer .btn--go').first();
    check(await buyable.count() === 1 || stall.n === 0, 'with 70,000 coins one should be able to buy at the night market');
    if (await buyable.count()) {
        const coins0 = await dg('__dg.store.save.coins');
        await noBanners();
        await buyable.dispatchEvent('click');
        await page.waitForFunction((c) => window.__dg.store.save.coins < c, coins0, { timeout: 6000 }).catch(() => {});
        check(await dg('__dg.store.save.coins') < coins0, 'buying at the night market should take its coins');
    }
    await leave();
    await clockTo(false);
    await page.waitForSelector('.worldview:not(.is-night)', { timeout: 5000 }).catch(() => check(false, 'by day the Plaza should be light again'));
    check(/nightshop(-snow)?\.png$/.test(await page.locator('.place[data-place="nightshop"] img').getAttribute('src')), 'and the night market\'s shutters shut');
    await toastGone().catch(() => {});
    await dg('__dg.world.visit("nightshop")');
    await page.locator('.toast', { hasText: 'Night market: opens at night' }).waitFor({ timeout: 10000 }).catch(async () => check(false, `by day the night market should say when it opens (${JSON.stringify(await page.evaluate(() => ({ toasts: [...document.querySelectorAll('.toast')].map((t) => t.innerText), hero: window.__dg.world.hero, near: window.__dg.world.near, night: document.querySelector('.worldview').className })))})`));
    check(await page.locator('.placewrap').isHidden(), 'and open no menu');
    await toastGone().catch(() => {});

    // ---- the clothes shop: a room, no menu: what is on a stand is tried on by walking up to it, and paid at the counter
    {
    const worn = () => dg('__dg.world.wearing');
    const standOf = (id) => page.locator(`.place[data-place="${id}"] img`).getAttribute('src');
    // (a hat 4,000 and a cape 6,000: js/data/tuning/clothes.js)
    // (walked up to: there, and stood still; a place that leads elsewhere is left at once)
    const walkUp = async (id) => {
        const spot = await page.evaluate(async (i) => (await import('./js/ui/scenes.js')).SCENES[window.__dg.ui.scene].places[i].spot, id);
        await dg(`__dg.world.visit("${id}")`);
        await page.waitForFunction(([x, y]) => { const h = window.__dg.world.hero; return !h.moving && Math.hypot(h.x - x, h.y - y) < 3; }, spot, { timeout: 12000 }).catch(() => {});
        await page.waitForTimeout(250);
    };
    await walkUp('clothes');
    await page.waitForSelector('.world-ground[src*="assets/clothes/"]', { timeout: 12000 }).catch(() => check(false, 'the clothes shop should be walked into'));
    const before = await worn();
    const purse = await dg('__dg.store.save.coins');
    const tags = await page.evaluate(() => [...document.querySelectorAll('.place-label[data-icon="coin"]')].map((el) => { const b = el.getBoundingClientRect(); return { text: el.innerText.trim(), l: b.left, r: b.right, t: b.top, b: b.bottom }; }));
    // (the day's sale: three stands say so over their price)
    check(tags.length === 31 && tags.every((t) => /^([\d.]+K?\s+)?[\d.]+K?( each)?$/i.test(t.text)) && tags.filter((t) => / each$/i.test(t.text)).length === 1 && tags.filter((t) => /\s/.test(t.text.replace(/ each$/i, ''))).length <= 3, `every stand should show its price, the dye shelf one for all (${tags.map((t) => t.text)})`);
    const over = tags.flatMap((a, i) => tags.slice(i + 1).filter((b) => a.l < b.r && b.l < a.r && a.t < b.b && b.t < a.b).map((b) => `${a.text}/${b.text}`));
    check(!over.length, `and the prices should not cover each other (${over})`);
    await shot('clothes');
    await walkUp('tailor');
    check(/try something on/.test(await page.locator('.tailor').innerText()), 'with nothing tried on the tailor says how the shop works');
    await walkUp('hat_tophat');
    await walkUp('cape_striped');
    check((await worn()).endsWith('.striped-tophat') && /hat-none/.test(await standOf('hat_tophat')) && /cape-none/.test(await standOf('cape_striped')), `what was on the stands should be on the player, the stands empty (${await worn()})`);
    check(await page.locator('.tailor').count() === 0 && await dg('__dg.store.save.closet.includes("tophat")') === false, 'and not be theirs yet');
    await walkUp('hat_tophat');
    check(!(await worn()).endsWith('-tophat') && /hat-tophat/.test(await standOf('hat_tophat')), 'the same stand again puts it back');
    // a hairstyle off its wooden head, in the player's own hair colour, and back on it
    const hairc = (await worn()).split('.')[1];
    await walkUp('hair_afro');
    check((await worn()).startsWith(`afro.${hairc}.`) && /hair-none/.test(await standOf('hair_afro')), `a hairstyle should be tried on like a hat (${await worn()})`);
    await shot('clothes-hair');
    await walkUp('hair_afro');
    check(!(await worn()).startsWith('afro.') && /hair-afro/.test(await standOf('hair_afro')), 'and put back the same way');
    await walkUp('hat_straw');
    await walkUp('tailor');
    const billed = await page.locator('.tailor').innerText();
    const due = await page.evaluate(async () => { const { priceAt } = await import('./js/game/stock.js'); const { now } = await import('./js/ui/platform.js'); const s = window.__dg.store.save; return ['straw', 'striped'].reduce((sum, id) => sum + priceAt(s, id, now()), 0); });
    check(/Straw hat/.test(billed) && /Striped cape/.test(billed) && billed.includes(due.toLocaleString('en-US')), `the tailor should add it up (${billed.replace(/\s+/g, ' ')}, ${due})`);
    const talkBox = await page.evaluate(() => { const b = document.querySelector('.tailor').getBoundingClientRect(); return b.left >= 0 && b.right <= innerWidth && b.bottom <= innerHeight && b.top > 0; });
    check(talkBox, 'on the screen whole');
    await shot('clothes-bill');
    await page.locator('.tailor .btn--go').click();
    await page.waitForFunction(() => window.__dg.store.save.closet.includes('straw'), null, { timeout: 6000 }).catch(() => check(false, 'paying should make them the player\'s'));
    await dg('__dg.store.sync()');
    const bought = await dg('({ coins: __dg.store.save.coins, hat: __dg.store.save.hat, closet: __dg.store.save.closet })');
    // (the Farm's coins come in with any move, a coin now and then: a price is in tens, so a coin or two more is the Farm's)
    check(Math.abs(purse - bought.coins - due) <= 2 && bought.hat === 'straw' && bought.closet.includes('striped') && (await worn()).endsWith('.striped-straw'), `for their price, and they stay on (${JSON.stringify(bought)}, ${purse}, ${await worn()})`);
    const strawTag = await page.locator('.place-label[data-place="hat_straw"]').evaluate((el) => [el.dataset.icon, el.innerText.trim()]);
    check(!strawTag[0] && !/\d|yours/i.test(strawTag[1]), `what is the player's has no tag on its stand (${strawTag})`);
    check(await page.locator('.place[data-place="hat_crown"]').count() === 0, 'the crown is not sold: it comes with the Sunken Crown');
    await walkUp('hat_cowboy');
    await walkUp('mirror');
    await page.waitForSelector('.wardrobe');
    check(await page.locator('.wr-hats [data-pick="straw"]').count() === 1 && await page.locator('.wr-hats [data-pick="crown"]').count() === 0 && await page.locator('.wardrobe [data-part="cape"][data-pick="striped"]').count() === 1
        && await page.locator('.wardrobe [data-part="cape"][data-pick="royal"]').count() === 0 && await page.locator('.wardrobe [data-part="hair"][data-pick="afro"]').count() === 0
        && await page.locator('.wardrobe [data-part="hair"]').count() === 1 && await page.locator('.wardrobe [data-part="hair"][data-pick="short"]').count() === 1 && await page.locator('.wr-wholes [data-part="cape"][data-pick="striped"] .heropic').count() === 1
        && await page.locator('.wardrobe [data-part="body"][data-pick="tall"]').count() === 1, 'the mirror\'s wardrobe should have what is owned or free, and only that, a bought cape shown on the player');
    await shot('clothes-mirror');
    await page.locator('.wardrobe').getByRole('button', { name: 'Cancel' }).click();
    // the back room, through the arch: the season's stands and the week's, boots; what is tried on comes along, and back
    await walkUp('backroom');
    await page.waitForSelector('.world-ground[src*="assets/clothesback/"]', { timeout: 12000 }).catch(() => check(false, 'the arch should lead into the back room'));
    const week = await page.evaluate(async () => { const { weeklyAt } = await import('./js/game/stock.js'); const { now } = await import('./js/ui/platform.js'); return weeklyAt(now()).top[0]; });
    await walkUp('weektop_1');
    await walkUp('boots_blueboots');
    check((await worn()).includes(`.${week}.`) && (await worn()).includes('.blueboots.') && /top-none/.test(await standOf('weektop_1')) && (await worn()).endsWith('-cowboy'), `the week's top and a pair of boots should be tried on there, the cowboy hat still on (${await worn()})`);
    const backTags = await page.locator('.place-label[data-icon="coin"]').count();
    check(backTags >= 12, `the back room's stands should show their prices (${backTags})`);
    await shot('clothes-back');
    await walkUp('door');
    await page.waitForSelector('.world-ground[src*="assets/clothes/ground"]', { timeout: 12000 }).catch(() => check(false, 'the back room\'s door should lead into the shop'));
    check((await worn()).includes('.blueboots.'), 'and what is tried on comes along');
    await dg('__dg.world.visit("door")');
    await page.waitForSelector('.world-ground[src*="assets/plaza/"]', { timeout: 12000 }).catch(() => check(false, 'the door should lead back to the Plaza'));
    await page.locator('.toast', { hasText: 'Blue boots' }).waitFor({ timeout: 5000 }).catch(() => check(false, 'what was not paid for should go back on its stand'));
    check((await worn()).endsWith('.striped-straw') && before !== await worn(), `and what was paid for be on still (${await worn()})`);
    await toastGone().catch(() => {});
    }
    // ---- the pet shop: a room, no menu: a pet walked up to follows on trial, a tag and meals go on the bill, the keeper is paid
    {
    const walkUp = async (id) => {
        const spot = await page.evaluate(async (i) => (await import('./js/ui/scenes.js')).SCENES[window.__dg.ui.scene].places[i].spot, id);
        await dg(`__dg.world.visit("${id}")`);
        await page.waitForFunction(([x, y]) => { const h = window.__dg.world.hero; return !h.moving && Math.hypot(h.x - x, h.y - y) < 3; }, spot, { timeout: 12000 }).catch(() => {});
        await page.waitForTimeout(250);
    };
    await page.evaluate(() => {
        const cloud = JSON.parse(localStorage.getItem('dreamgravity.fakecloud'));
        cloud.db.saves[cloud.user.id].rev += 1;
        cloud.db.saves[cloud.user.id].data.coins = Math.max(cloud.db.saves[cloud.user.id].data.coins, 20000);
        localStorage.setItem('dreamgravity.fakecloud', JSON.stringify(cloud));
    });
    await dg('__dg.store.sync()');
    await walkUp('petshop');
    await page.waitForSelector('.world-ground[src*="assets/petshop/"]', { timeout: 12000 }).catch(() => check(false, 'the pet shop should be walked into'));
    const shopBroken = await page.evaluate(() => [...document.querySelectorAll('.world img')].filter((img) => !img.hidden && img.complete && !img.naturalWidth).map((img) => img.getAttribute('src')));
    check(!shopBroken.length && await page.locator('.place[data-place^="pen_"]').count() === 15, `the shop should have its fifteen pens, every picture loaded (${shopBroken.join(', ')})`);
    check(await page.locator('.place[data-place^="pen_"] .place-label[data-icon="coin"], .place-label[data-icon="coin"]').count() >= 14, 'the pens, the tags and the sacks should show their prices');
    await walkUp('pen_bunny');
    check((await dg('__dg.world.animal?.id')) === 'bunny' && (await page.locator('.place[data-place="pen_bunny"] img').getAttribute('src')).includes('pen-none'), 'a pet walked up to should come out of its pen and follow, on trial');
    await walkUp('tag_xp');
    await walkUp('food');
    const carried = (await page.locator('.basket-head').innerText().catch(() => '')).replace(/\s+/g, ' ');
    check(carried.includes('3') && carried.includes('16,000') && await page.locator('.actor-carry').count() >= 1, `what is taken should be in the hero's basket, its list in the corner (${carried})`);
    await walkUp('mixer');
    check(await page.locator('.mixer .mix-tab').count() === 4, 'the mixing table should show its four foods');
    await walkUp('keeper');
    const petBill = (await page.locator('.tailor').innerText().catch(() => '')).replace(/\s+/g, ' ');
    check(petBill.includes('Bunny (a baby)') && petBill.includes('Tag: More XP') && petBill.includes('5 meals'), `the keeper should add up the pet, the tag and the meals (${petBill})`);
    await shot('petshop-bill');
    const petPurse = await dg('__dg.store.save.coins');
    await page.locator('.tailor button.btn--go').click();
    await page.waitForTimeout(400);
    const pets = await dg('JSON.stringify({ ...__dg.store.save.pets, coins: __dg.store.save.coins })').then(JSON.parse);
    check(pets.have.bunny?.tag === 'xp' && pets.with === 'bunny' && pets.food.plain === 5 && Math.abs(petPurse - pets.coins - 16000) <= 2,          // (a coin or two of the Farm's, as at the tailor)
    `and, paid, the bunny is theirs, the tag on it, the meals theirs (${JSON.stringify(pets)}, ${petPurse})`);
    await page.locator('.animal.is-mine').click();
    // it eats from a dish first (the meal it ate is what the pat brings by), then the pat: a hop, the gift rising
    await page.waitForSelector('.animal-dish', { timeout: 2000 }).catch(() => check(false, 'a pet fed should eat from a dish'));
    await page.waitForSelector('.animal.is-hop', { timeout: 4000 }).catch(() => check(false, 'and, patted, hop'));
    const cared = await dg('JSON.stringify(__dg.store.save.pets)').then(JSON.parse);
    check(cared.food.plain === 4 && cared.patDay && cared.have.bunny.fedAt > 0 && cared.have.bunny.meal === 'plain', `a tap on the pet should feed it and pat it (${JSON.stringify(cared)})`);
    await shot('petshop');
    await toastGone().catch(() => {});
    // the pet's own menu (a right click, a long press): fed, it says so; hungry, the meals held, one chosen
    await page.locator('.animal.is-mine').click({ button: 'right' });
    await page.getByText(/is not hungry yet/).waitFor({ timeout: 3000 }).catch(() => check(false, 'a right click on a fed pet should say it is not hungry'));
    await toastGone().catch(() => {});
    const hungry = 24 * 3600 * 1000 + 60000;
    await dg(`__dg.shiftClock(${hungry})`);
    await page.locator('.animal.is-mine').click({ button: 'right' });
    await page.waitForSelector('.pmenu .pmenu-item', { timeout: 3000 }).catch(() => check(false, 'a right click on a hungry pet should open its menu'));
    const meals = await page.locator('.pmenu .pmenu-item').allInnerTexts();
    check(meals.join().toLowerCase() === 'pet food (4)', `the pet's menu should offer the meals held (${meals})`);
    await shot('pet-menu');
    await page.locator('.pmenu .pmenu-item').first().click();
    await page.waitForFunction(() => window.__dg.store.save.pets.food.plain === 3, null, { timeout: 4000 }).catch(() => check(false, 'a meal chosen in the pet\'s menu should feed it'));
    await dg(`__dg.shiftClock(${-hungry})`);
    await toastGone().catch(() => {});
    await dg('__dg.world.visit("door")');
    await page.waitForSelector('.world-ground[src*="assets/plaza/"]', { timeout: 12000 }).catch(() => check(false, 'the pet shop\'s door should lead back to the Plaza'));
    check((await dg('__dg.world.animal?.id')) === 'bunny', 'and the pet should follow out of it');
    // a pet standing on something never keeps the player from it: a tap on it goes to what is under it (the Market's stall)
    await page.waitForFunction(() => !window.__dg.world.hero.moving, null, { timeout: 8000 }).catch(() => {});
    await page.evaluate(async () => {
        const { PET_FRAME } = await import('./js/data/pets.js');
        const m = (await import('./js/ui/scenes.js')).SCENES.plaza.places.market;
        const el = document.querySelector('.animal.is-mine');
        el.style.setProperty('--x', Math.round(m.at[0] + m.size[0] / 2 - PET_FRAME[0] / 2));
        el.style.setProperty('--y', Math.round(m.at[1] + m.size[1] / 2 - PET_FRAME[1] / 2));
        el.style.zIndex = '99999';
    });
    await page.locator('.animal.is-mine').click();
    await page.waitForSelector('.placepanel[data-place="market"]', { timeout: 8000 }).catch(() => check(false, 'a tap on the pet standing on the Market\'s stall should go to the Market'));
    await leave();
    }
    // ---- the blacksmith and the jeweler: rooms, no menu: a case walked up to goes in the basket, paid at the smith / the jeweler;
    // the anvil upgrades, the polishing wheel polishes (the player's level, coins, ores and gems put up first)
    {
    const walkUp = async (id) => {
        const spot = await page.evaluate(async (i) => (await import('./js/ui/scenes.js')).SCENES[window.__dg.ui.scene].places[i].spot, id);
        await dg(`__dg.world.visit("${id}")`);
        await page.waitForFunction(([x, y]) => { const h = window.__dg.world.hero; return !h.moving && Math.hypot(h.x - x, h.y - y) < 3; }, spot, { timeout: 12000 }).catch(() => {});
        await page.waitForTimeout(250);
    };
    await page.evaluate(async () => {
        const { playerXpFor } = await import('./js/game/player.js');
        const cloud = JSON.parse(localStorage.getItem('dreamgravity.fakecloud'));
        const data = cloud.db.saves[cloud.user.id].data;
        cloud.db.saves[cloud.user.id].rev += 1;
        data.coins = Math.max(data.coins, 200000);
        data.player = { ...data.player, xp: Math.max(data.player?.xp || 0, playerXpFor(14)) };
        data.stacks = { ...data.stacks, copper_ore: 6, iron_ore: 6, tin_ore: 4, gold_nugget: 10, gold_ingot: 2, ruby: 2, forge_charm: 4, cobblestone: 6 };
        // two pieces of equipment to work on (the blacksmith sells none: its stands gave way to the crafting tables)
        const { mint } = await import('./js/game/cards.js');
        const { makeRng } = await import('./js/game/rng.js');
        const { packCard } = await import('./js/game/cardrows.js');
        const rows = cloud.db.saveCards[cloud.user.id] ||= {};
        for (const [k, id] of ['torch', 'ash_cloak'].entries()) {
            const card = mint(id, makeRng(7 + k), 900 + k, Date.now());
            rows[`${card.id}#${card.n}`] = packCard(`${card.id}#${card.n}`, card);
        }
        localStorage.setItem('dreamgravity.fakecloud', JSON.stringify(cloud));
    });
    await dg('__dg.store.sync()');
    await walkUp('smithy');
    await page.waitForSelector('.world-ground[src*="assets/smithy/"]', { timeout: 12000 }).catch(() => check(false, 'the blacksmith should be walked into'));
    const smithBroken = await page.evaluate(() => [...document.querySelectorAll('.world img')].filter((img) => !img.hidden && img.complete && !img.naturalWidth).map((img) => img.getAttribute('src')));
    check(!smithBroken.length && await page.locator('.world img[src*="/smithy/table_"]').count() === 2, `the blacksmith should have its two fine tables, every picture loaded (${smithBroken.join(', ')})`);
    await walkUp('anvil');
    await shot('smithy-anvil');
    await page.locator('.smith-grid .work-pick').first().click();
    await page.locator('.smith button', { hasText: 'Strike!' }).waitFor({ timeout: 4000 }).catch(() => check(false, 'an equipment picked at the anvil should show its upgrade'));
    // the Forge Charm, a chip of its own among what it costs: tapped, it is used and the chance goes up
    const chanceOf = async () => Number((await page.locator('.smith .smith-chance').innerText()).match(/\d+/)[0]);
    const plain = await chanceOf();
    await page.locator('.smith .smith-charm').click();
    check(await page.locator('.smith .smith-charm.is-on').count() === 1 && await chanceOf() > plain, 'the charm tapped at the anvil should raise the chance');
    await shot('smithy-charm');
    await walkUp('grind');
    check(await page.locator('.smith-grid .card').count() >= 1, 'the grindstone should offer the equipment to grind');
    // Forge Charms at the grindstone: one a stat, tapped on, and no stat falls
    {
        // (one this walk can pay for: the first in the list may want an ore it has none of)
        const offered = await page.locator('.smith-grid .card').count();
        for (let i = 0; i < offered; i++) {
            await page.locator('.smith-grid .work-pick').nth(i).click();          // (the equipment stays on the rack below: no Back)
            if (await page.locator('.smith button', { hasText: 'Grind' }).isEnabled()) break;
        }
        await page.locator('.smith .smith-charm').click({ timeout: 4000 }).catch(() => check(false, 'the grindstone should offer the Forge Charms'));
        check(await page.locator('.smith-guard').count() === 1, 'tapped, it should say no stat will fall');
        const held = await dg(`__dg.store.save.stacks.${'forge_charm'} || 0`);
        await page.locator('.smith button', { hasText: 'Grind' }).click({ timeout: 5000 }).catch(() => check(false, 'with the charms on, an equipment that can be paid for should still be ground'));
        await page.waitForSelector('.smith-was', { timeout: 6000 }).catch(() => check(false, 'the grind should show the stats it had'));
        const down = await page.locator('.smith-stats li.is-down').count(), left = await dg(`__dg.store.save.stacks.${'forge_charm'} || 0`);
        const stats = await page.locator('.smith-stats li').count();
        check(down === 0 && left === held - stats, `with the charms no stat should fall, one used a stat (${JSON.stringify({ down, held, left, stats })})`);
        await shot('smithy-grind-charm');
    }
    // the furnace: an equipment out of use smelted after a game at the fire (holding the heat here: it ends by itself),
    // materials out of it
    await page.evaluate(() => localStorage.setItem('dreamgravity.smeltgame', 'heat'));
    // (a locked one is not among what it offers, and is again once unlocked)
    const lockable = 'torch#900';                // (put up above: in no team)
    await dg(`__dg.ui.act({ type: 'lockCard', uid: ${JSON.stringify(lockable)}, on: true })`);
    await walkUp('furnace');
    const offered = () => page.locator('.smith-grid .card').count();
    const unlocked = await offered();
    check(await page.locator('.smith-grid .card-lock').count() === 0, 'the furnace should not offer a locked equipment');
    await dg(`__dg.ui.act({ type: 'lockCard', uid: ${JSON.stringify(lockable)}, on: false })`);
    await walkUp('grind');
    await walkUp('furnace');
    check(await offered() === unlocked + 1, 'unlocked, it should be offered at the furnace again');
    const beforeSmelt = await dg('({ cards: Object.keys(__dg.store.save.cards).length, mats: Object.values(__dg.store.save.stacks).reduce((a, b) => a + b, 0) })');
    await page.locator('.smith-grid .work-pick').first().click();
    await page.locator('.smith button', { hasText: 'Fire it up' }).click();
    await page.waitForSelector('.sg-heat', { timeout: 4000 }).catch(() => check(false, 'the furnace should start its game'));
    await page.keyboard.down('Space'); await page.waitForTimeout(600); await page.keyboard.up('Space');
    await page.waitForSelector('.smelt-got', { timeout: 15000 }).catch(() => check(false, 'the game over, it should smelt it and show what came out'));
    const afterSmelt = await dg('({ cards: Object.keys(__dg.store.save.cards).length, mats: Object.values(__dg.store.save.stacks).reduce((a, b) => a + b, 0) })');
    check(afterSmelt.cards === beforeSmelt.cards - 1 && afterSmelt.mats > beforeSmelt.mats, `smelting should take the equipment and give materials (${JSON.stringify([beforeSmelt, afterSmelt])})`);
    await shot('smithy-smelted');
    await dg('__dg.world.visit("door")');
    await page.waitForSelector('.world-ground[src*="assets/plaza/"]', { timeout: 12000 }).catch(() => check(false, 'the blacksmith\'s door should lead back to the Plaza'));
    await toastGone().catch(() => {});
    await walkUp('jeweler');
    await page.waitForSelector('.world-ground[src*="assets/jeweler/"]', { timeout: 12000 }).catch(() => check(false, 'the jeweler should be walked into'));
    check(await page.locator('.place[data-place^="case_"] img[src*="/show-"]').count() === 6, 'the jeweler should show its six pieces');
    check(await page.locator('.world img[src*="/jeweler/crown-case"]').count() === 1, 'the crown should stand on its own case');
    await walkUp('polish_wheel');
    await page.locator('.mixer .mix-tab', { hasText: 'Ruby' }).click();
    await page.locator('.mixer .mix-all').click().catch(() => {});
    await page.locator('.mixer .mix-make').click();
    await page.waitForFunction(() => (window.__dg.store.save.stacks.cut_ruby || 0) >= 2, null, { timeout: 6000 }).catch(() => check(false, 'the wheel should polish both rubies'));
    await walkUp('case_ruby_ring');
    await walkUp('bench');
    await page.locator('.smith button.btn--go').first().click();
    await page.waitForFunction(() => (window.__dg.store.save.stacks.ruby_ring || 0) >= 1, null, { timeout: 6000 }).catch(() => check(false, 'paid, the jeweler should make the ring'));
    await shot('jeweler');
    // the mirror: the ring put on (a look word one longer), worn; taken off again
    await walkUp('jewel_mirror');
    await page.locator('.jewel-wear', { hasText: 'Ruby Ring' }).click();
    await page.waitForFunction(() => window.__dg.store.save.profile?.look?.endsWith('.ruby_ring'), null, { timeout: 6000 }).catch(() => check(false, 'the mirror should put the ring on'));
    check(await page.locator('.jewel-wear.is-on', { hasText: 'Ruby Ring' }).count() === 1, 'the ring should show as worn');
    await shot('jeweler-mirror');
    await page.locator('.jewel-wear', { hasText: 'Ruby Ring' }).click();
    await page.waitForFunction(() => !window.__dg.store.save.profile?.look?.includes('ruby_ring'), null, { timeout: 6000 }).catch(() => check(false, 'the mirror should take the ring off'));
    await walkUp('jewel_chest');
    await page.locator('.jewel-wear', { hasText: 'Ruby Ring' }).click();
    await page.waitForFunction(() => window.__dg.store.save.profile?.look?.endsWith('.ruby_ring'), null, { timeout: 6000 }).catch(() => check(false, 'the chest should put the ring on too'));
    await dg('__dg.world.visit("door")');
    await page.waitForSelector('.world-ground[src*="assets/plaza/"]', { timeout: 12000 }).catch(() => check(false, 'the jeweler\'s door should lead back to the Plaza'));
    }

    if (problems.length) { failed = true; console.log(`  [${name}] PAGE PROBLEMS:\n    ${problems.join('\n    ')}`); }
    note(`money spent floats: ${await page.evaluate(() => sessionStorage.getItem('__spent') || 'none').catch(() => '?')}`);
    note(`${n} screenshots, ${problems.length} page problems`);
    await page.context().close();
}

// The server side, against the stand-in server: shared card numbers for a guest, tampering undone,
// no cards without a connection, an email added to a guest, signing out and back in, and two tabs.
async function cloudWalk() {
    const { page, problems } = await openPage(browser, `${server.url}/index.html`, SIZES.phone);
    const { click, leave, visit } = outpost(page);
    const dg = (code) => page.evaluate(code);
    const fake = () => page.evaluate(() => JSON.parse(localStorage.getItem('dreamgravity.fakecloud')));
    const check = (ok, text) => { if (!ok) { failed = true; console.log(`  [server] FAILED: ${text}`); } };
    const settings = async () => { await leave(); await click('Settings'); await page.waitForSelector('.placepanel[data-place="settings"]'); };
    await page.waitForSelector('.worldview');
    // other players have already taken the first 100 of every creature
    // (every creature: the server throws a pack's dice, so which ones it gives is not known from the save)
    await page.evaluate((ids) => {
        const state = JSON.parse(localStorage.getItem('dreamgravity.fakecloud'));
        for (const id of ids) state.db.serials[id] = 100;
        localStorage.setItem('dreamgravity.fakecloud', JSON.stringify(state));
    }, Object.keys(CARDS).filter((id) => CARDS[id].kind === 'creature'));
    // no connection: a pack cannot be opened, and nothing is lost
    await visit('chest');
    await page.evaluate(() => { window.__dgOffline = true; });
    await openHeld(page); await page.locator('.pack-open').click();
    await page.getByText(/That needs the server/).waitFor();
    check(await dg('Object.keys(__dg.store.save.cards).length') === 0 && await dg('__dg.store.save.packs.starter') === 1, 'without a connection a pack should stay unopened');
    await page.evaluate(() => { window.__dgOffline = false; });
    // A server that was not deployed again after the page changed (or the other way round). It plays what
    // it is sent, by its own rules, and answers in a form the page cannot read. So: what was on its way
    // when that was found out is not sent twice, nothing more is sent, and the page says what is going on.
    await page.getByText(/That needs the server/).waitFor({ state: 'detached', timeout: 8000 });
    await dg('__dg.store.sync()');
    const serverSave = async () => { const state = await fake(); return state.db.saves[state.user.id].data; };
    // (a save's cards: its rows, or still in the save itself before its first move)
    const serverCards = async () => { const state = await fake(); const data = state.db.saves[state.user.id].data; return 'cards' in data ? data.cards : state.db.saveCards?.[state.user.id] || {}; };
    await page.evaluate(() => {
        const state = JSON.parse(localStorage.getItem('dreamgravity.fakecloud'));
        state.db.saves[state.user.id].data.coins = 450;
        localStorage.setItem('dreamgravity.fakecloud', JSON.stringify(state));
    });
    await dg('__dg.store.sync()');
    await page.evaluate(() => { window.__dgOldServer = true; });
    // (what it cost: the shop's deal of the day may be this very pack, js/game/shop.js shopPrice)
    const bought = await dg('__dg.store.dispatch({ type: "buyPack", pack: "starter" })');
    const left = 450 - (bought.price ?? 150);
    check(bought.error === undefined, 'a move made before the page knows about the other version is played at once, as always');
    check(await dg('__dg.store.sync()') === false, 'the answer of a server on another version should not be taken');
    check((await serverSave()).coins === left && (await serverSave()).packs.starter === 2, `the server has played the move that was on its way (${(await serverSave()).coins} coins, ${left} meant)`);
    check(await page.locator('.net').innerText() === 'updating' && await page.locator('.net').isVisible(), 'a server on another version should show as "updating" in the top bar, not as "offline"');
    await dg('__dg.store.sync()');
    await dg('__dg.store.sync()');
    check((await serverSave()).coins === left && (await serverSave()).packs.starter === 2, 'and that move should not be sent to it a second time');
    check(/being updated/.test((await dg('__dg.store.dispatch({ type: "buyPack", pack: "starter" })')).error || ''), 'while the versions differ a move should be refused with the reason');
    // (the loading screen held over the game, saying why: nothing to press under it; the owner, 2026-12-30)
    await page.locator('.loading--hold').getByText(/being updated: this page and the server are on different versions/).waitFor();
    check(await page.locator('.loading--hold .loading-say').innerText().then((t) => /being updated/i.test(t)), 'the loading screen should be held over the game while the versions differ, saying so');
    await shoot(page, 'server-00-versions-held');
    check((await serverSave()).packs.starter === 2 && Object.keys(await serverCards()).length === 0, 'and nothing more should reach the server: the pack stays unopened there');
    await page.evaluate(() => { window.__dgOldServer = false; });
    check(await dg('__dg.store.sync()') === true && await page.locator('.net').isHidden(), 'once the versions agree the mark should go');
    check(await dg('__dg.store.save.coins') === left && await dg('__dg.store.save.packs.starter') === 2, 'and the page should show the game as the server has it');
    await page.locator('.loading--hold').waitFor({ state: 'detached', timeout: 8000 });
    // the other way round: the server was brought up to date while this page stayed open. Only loading
    // the page again helps, so that is what it says
    await page.evaluate(() => { window.__dgNewServer = true; });
    check(await dg('__dg.store.sync()') === false && await page.locator('.net').innerText() === 'reload', 'a page from before an update should say "reload" in the top bar');
    await page.locator('.loading--hold').getByText('The game was updated. Reload this page to play on.').waitFor();
    check(/updated/.test((await dg('__dg.store.dispatch({ type: "openPack", pack: "starter" })')).error || ''), 'a move should be refused while this page is behind');
    check((await serverSave()).packs.starter === 2 && Object.keys(await serverCards()).length === 0, 'and it should not open a pack it could not show');
    await page.evaluate(() => { window.__dgNewServer = false; });
    check(await dg('__dg.store.sync()') === true && await page.locator('.net').isHidden(), 'the mark should go when the versions agree again');
    await page.locator('.loading--hold').waitFor({ state: 'detached', timeout: 8000 });
    // the game's version too, the save's being the same (the owner, 2026-12-30: no playing on another version): a server
    // on a later one makes the page say "reload"; one on an earlier, "updating" (server/play.js otherVersion)
    await page.evaluate(() => { window.__dgOtherVersion = '99.0.0'; });
    check(await dg('__dg.store.sync()') === false && await page.locator('.net').innerText() === 'reload', 'a server on a later version of the game should make the page say "reload"');
    await page.evaluate(() => { window.__dgOtherVersion = '0.0.1'; });
    check(await dg('__dg.store.sync()') === false && await page.locator('.net').innerText() === 'updating', 'and one on an earlier version "updating"');
    check(await page.locator('.loading--hold').isVisible(), 'the loading screen held over the game while the game\'s versions differ too');
    await page.evaluate(() => { window.__dgOtherVersion = null; });
    check(await dg('__dg.store.sync()') === true && await page.locator('.net').isHidden(), 'the mark should go when the versions agree again');
    await page.locator('.loading--hold').waitFor({ state: 'detached', timeout: 8000 });
    await openHeld(page); await page.locator('.pack-open').click(); await click('Turn all over'); await page.waitForTimeout(700); await click('Done');
    check(await dg('Object.values(__dg.store.save.cards).every((c) => c.n === 101)'), 'a guest\'s cards should take their numbers from the shared count');
    const guestId = (await fake()).user.id;
    check((await fake()).db.cards.filter((c) => c.owner === guestId).length === 3, 'the ledger should record the guest as the owner of the three cards');

    // tampering with the copy in the browser changes nothing: the server's save comes back
    await page.evaluate(() => {
        const cache = JSON.parse(localStorage.getItem('dreamgravity.test.save'));
        cache.save.coins = 999999;
        localStorage.setItem('dreamgravity.test.save', JSON.stringify(cache));
    });
    await page.reload({ waitUntil: 'load' });
    await page.waitForSelector('.worldview');
    await page.waitForFunction(() => window.__dg.store.save.coins !== 999999);
    check(await dg('__dg.store.save.coins') === (await fake()).db.saves[guestId].data.coins, 'coins edited in the browser should be put back by the server');
    // and a move the rules do not allow is refused by the server even when asked for directly
    // (150 coins on the server: one Starter Pack, or two when it is the shop's deal of the day)
    await page.evaluate(() => { const st = JSON.parse(localStorage.getItem('dreamgravity.fakecloud')); st.db.saves[st.user.id].data.coins = 150; localStorage.setItem('dreamgravity.fakecloud', JSON.stringify(st)); });
    const direct = await page.evaluate(async () => (await window.__dg.store.request([{ type: 'buyPack', pack: 'starter' }, { type: 'buyPack', pack: 'starter' }, { type: 'buyPack', pack: 'starter' }])).map((r) => r.error || 'ok'));
    check(direct.includes('ok') && /more coins/.test(direct.at(-1)), `the server should sell only what the coins pay for (${direct.join(' | ')})`);

    // a guest adds an email: same player, same game. (Till then the top bar says Guest; signed in, nothing)
    check(await page.locator('.top .gear-guest').innerText().then((t) => /guest/i.test(t), () => false), 'a guest should be marked Guest in the top bar');
    await settings();
    await shoot(page, 'server-01-guest');
    await page.locator('.field[type="email"]').fill('friend@example.com');
    await click('Send me a link');
    await page.waitForSelector('.worldview');
    await page.getByText(/Signed in as friend@example.com/).waitFor();
    await shoot(page, 'server-02-signed-in');
    check(await page.locator('.top .gear-guest').count() === 0, 'a signed-in player should have no Guest mark');
    check((await fake()).user.id === guestId && await dg('Object.keys(__dg.store.save.cards).length') >= 3, 'adding an email should keep the guest\'s game');
    const mine = await dg('JSON.stringify(Object.keys(__dg.store.save.cards).sort())');

    // signing out starts a new guest; signing in again brings the game back
    await click('Sign out');
    await page.locator('.confirm').getByRole('button', { name: 'Sign out', exact: true }).click();
    await page.waitForFunction(() => window.__dg && Object.keys(window.__dg.store.save.cards).length === 0);
    check((await fake()).user.id !== guestId, 'signing out should start a new guest');
    await page.waitForSelector('.worldview');
    await settings();
    await page.locator('.field[type="email"]').fill('friend@example.com');
    await click('Send me a link');
    // (a guest game with nothing in it is not worth a question: the email's game is simply signed in to)
    await page.waitForTimeout(300);
    check(await page.locator('.confirm').count() === 0, 'an empty guest game should be replaced by the email\'s game without a question');
    await page.waitForFunction((want) => window.__dg && JSON.stringify(Object.keys(window.__dg.store.save.cards).sort()) === want, mine);
    await shoot(page, 'server-03-back');

    // the game opened in a second tab (as a sign-in link does): the new tab plays on, the old one stops
    const second = await page.context().newPage();
    await second.goto(`${server.url}/index.html`, { waitUntil: 'load' });
    await second.waitForSelector('.worldview');
    await page.getByText('Continued in another tab').waitFor();
    check(await second.evaluate((want) => JSON.stringify(Object.keys(window.__dg.store.save.cards).sort()) === want, mine), 'the newer tab should carry on with the same game');
    check(await page.evaluate(() => window.__dg.store.frozen) === true, 'the older tab should have stopped');
    if (problems.length) { failed = true; console.log(`  [server] PAGE PROBLEMS:\n    ${problems.join('\n    ')}`); }
    console.log(`  [server] done, ${problems.length} page problems`);
    await page.context().close();
}

// The other players, against the stand-in channel: three players, each in a browser of their own, see
// each other arrive, walk, change their name and cloak, open a pack, and leave.
async function lobbyWalk() {
    const check = (ok, text) => { if (!ok) { failed = true; console.log(`  [lobby] FAILED: ${text}`); } };
    const stats = async () => (await fetch(`${server.url}/__lobby/stats`)).json();
    const said = async (event) => (await stats()).said[event] || 0;
    const players = [];
    const join = async (who, size) => {
        const p = await openPage(browser, `${server.url}/index.html`, size);
        await p.page.waitForSelector('.worldview');
        const on = await p.page.waitForFunction(() => window.__dg.lobby.status.state === 'on', null, { timeout: 10000 }).then(() => true, () => false);
        check(on, `${who} should arrive in the outpost's channel`);
        const me = { who, ...p, ...outpost(p.page), key: await p.page.evaluate(() => window.__dg.lobby.key), others: () => p.page.evaluate(() => window.__dg.world.players) };
        players.push(me);
        return me;
    };
    /** Waits until `who` sees `n` other players. */
    const sees = (who, n) => who.page.waitForFunction((want) => window.__dg.world.players.length === want, n, { timeout: 6000 }).then(() => true, () => false);
    /** Waits until, on `who`'s screen, the player `key` stands still beside `spot` (others are drawn a step aside). */
    const seesAt = (who, key, spot, far = 34) => who.page.waitForFunction(([k, [x, y], d]) => {
        const p = window.__dg.world.players.find((q) => q.key === k);
        return !!p && !p.moving && Math.hypot(p.x - x, p.y - y) <= d;
    }, [key, spot, far], { timeout: 6000 }).then(() => true, () => false);

    const ana = await join('ana', SIZES.phone);
    const spots = await ana.page.evaluate(async () => { const { OUTPOST } = await import('./js/data/outpost.js'); return { spawn: OUTPOST.spawn, ...Object.fromEntries(Object.entries(OUTPOST.places).map(([id, p]) => [id, p.spot])) }; });
    check((await ana.others()).length === 0 && await ana.page.locator('.world-crowd').isHidden() && await ana.page.locator('.nametag--me').isHidden(),
        'alone in the outpost, a player should see nobody else, no count, and no name over their own head');

    // ---- a second player arrives: both see each other, by a key that is not the account
    const ben = await join('ben', SIZES.desktop);
    check(await sees(ana, 1) && await sees(ben, 1), 'two players in the outpost should see each other');
    check(await ana.page.locator('.world-crowd').innerText() === '2 here', 'the count should say two are here');
    check(await ana.page.locator('.nametag--me').isVisible() && await ana.page.locator('.nametag--other').isVisible(), 'with somebody else here, both names should show');
    check(await ana.page.locator('.actor--other').count() === 1 && await ana.page.locator('.actor:not(.actor--folk)').count() === 2, 'the other player should be drawn once');
    check((await ana.others())[0].key === ben.key && /^[0-9a-f]{8}$/.test(ben.key) && ben.key !== ana.key, `players should be known by a short key of their own (${ana.key}, ${ben.key})`);
    check(await seesAt(ana, ben.key, spots.spawn) && await seesAt(ben, ana.key, spots.spawn), 'a player who has just arrived should stand where players arrive');
    await shoot(ana.page, 'lobby-01-two-here');

    // ---- in winter a tap on another player throws a snowball: both screens see it fly and burst
    if (await ana.page.evaluate(async () => (await import('./js/ui/scenes.js')).SEASON) === 'winter') {
        const at = (await ana.others())[0];
        await ana.page.evaluate(([x, y]) => {
            const view = document.querySelector('.worldview');
            const w = document.querySelector('.world').getBoundingClientRect();
            const k = Number(getComputedStyle(document.querySelector('.world')).getPropertyValue('--k'));
            view.dispatchEvent(new MouseEvent('click', { bubbles: true, clientX: w.left + x * k, clientY: w.top + (y - 8) * k }));
        }, [at.x, at.y]);
        const flew = await Promise.all([ana, ben].map((p) => p.page.waitForSelector('.snowball, .splat', { state: 'attached', timeout: 4000 }).then(() => true).catch(() => false)));
        check(flew.every(Boolean), `a tap on another player in winter should throw a snowball, seen by both (${flew})`);
    }

    // ---- the chat: a line goes to the other player, in the panel (a mark on its button) and over the head
    await ana.page.locator('.chat-btn').click();
    await ana.page.locator('.chat-input').fill('hello <b>ben</b>');
    await ana.page.keyboard.press('Enter');
    const heard = await ben.page.waitForSelector('.chat-n:not([hidden])', { timeout: 4000 }).then(() => true, () => false);
    check(heard, 'a chat line should reach the other player, marked on the chat button');
    check(await ana.page.locator('.nametag--me .nametag-said--chat').isVisible(), 'the speaker should see their own line as a blob over their head');
    check(await ben.page.locator('.nametag--other .said-text').isVisible() && await ben.page.locator('.nametag--other .said-text').innerText().catch(() => '') === 'hello <b>ben</b>', 'and show over the speaker\'s head, as text');
    await ben.page.locator('.chat-btn').click();
    check((await ben.page.locator('.chat-line').last().innerText()).endsWith('hello <b>ben</b>'), 'the line should be in the panel, as text');
    check(await ana.page.locator('.chat-input').inputValue() === '' && await ana.page.locator('.chat-line.is-mine').count() === 1, 'the sender\'s box should empty, the line kept as theirs');
    await shoot(ben.page, 'lobby-01b-chat');
    // in two tabs: both as tall; what is new is counted apart, talk in one colour and drops in another
    await ben.page.evaluate(() => { window.__dg.ui.act({ type: 'setting', key: 'chat', value: 'two' }); });
    await ben.page.locator('.chat-x').click();
    await ben.page.locator('.chat-btn').click();
    const tall = async (id) => { await ben.page.locator(`.chat-tab[data-tab="${id}"]`).click(); return Math.round((await ben.page.locator('.chat-panel').boundingBox()).height); };
    const heights = [await tall('drops'), await tall('people')];
    check(heights[0] === heights[1], `the chat's two tabs should be as tall (${heights.join(', ')})`);
    await ben.page.evaluate(() => window.__dg.ui.chatFound([{ id: 'ember_fox' }]));
    check(await ben.page.locator('.chat-tab[data-tab="drops"] .chat-tab-n').innerText() === '1' && await ben.page.locator('.chat-n--drops').innerText() === '1' && await ben.page.locator('.chat-n:not(.chat-n--drops)').isHidden(), 'a drop while People is open should be counted on the Drops tab');
    await shoot(ben.page, 'lobby-01c-chat-tabs');
    await ben.page.locator('.chat-x').click();
    await ana.page.waitForTimeout(1100);                     // (a line a second at most)
    await ana.page.locator('.chat-input').fill('again');
    await ana.page.keyboard.press('Enter');
    check(await ben.page.waitForSelector('.chat-n:not(.chat-n--drops):not([hidden])', { timeout: 4000 }).then(() => true, () => false), 'a line should be counted too');
    const marks = await ben.page.evaluate(() => [...document.querySelectorAll('.chat-btn .chat-n')].map((b) => `${b.textContent} ${getComputedStyle(b).backgroundColor}`));
    check(marks.length === 2 && marks.every((m) => m.startsWith('1 ')) && marks[0] !== marks[1], `talk and drops should each have a number on the chat's button, in colours of their own (${marks.join(' | ')})`);
    await shoot(ben.page, 'lobby-01d-chat-marks');
    await ben.page.locator('.chat-btn').click();
    check(await ben.page.locator('.chat-n:not(.chat-n--drops)').isHidden() && await ben.page.locator('.chat-n--drops').isVisible(), 'opened on People, only the talk is seen');
    await ben.page.locator('.chat-tab[data-tab="drops"]').click();
    check(await ben.page.locator('.chat-n--drops').isHidden(), 'and the drops once their tab is opened');
    await ben.page.evaluate(() => { window.__dg.ui.act({ type: 'setting', key: 'chat', value: 'one' }); });
    await ana.page.locator('.chat-x').click();
    await ben.page.locator('.chat-x').click();

    // ---- walking: one message, and the other player's screen plays the walk
    const goes = await said('go');
    await ben.visit('farm');
    check(await seesAt(ana, ben.key, spots.farm), `a player who walks to the Farm should be seen standing at it (${JSON.stringify((await ana.others())[0])})`);
    // ... exactly where they stand on their own screen (nobody else is there: no step aside)
    const benSelf = await ben.page.evaluate(() => window.__dg.world.hero);
    check(await seesAt(ana, ben.key, [benSelf.x, benSelf.y], 1), `the same player should stand in the same place on every screen (${JSON.stringify({ self: benSelf, seen: (await ana.others())[0] })})`);
    check(await said('go') - goes === 1, `a walk to a place should be one message (it was ${await said('go') - goes})`);
    await ben.leave();
    // with the keys there is no goal to tell of: the others get where the player is, now and then
    const fromX = (await ben.others())[0].x;
    const keyGoes = await said('go');
    await ana.page.keyboard.down('ArrowLeft');
    await ana.page.waitForTimeout(260);
    await ana.page.keyboard.up('ArrowLeft');
    check(await ben.page.waitForFunction((x) => { const p = window.__dg.world.players[0]; return p && !p.moving && p.x < x - 10; }, fromX, { timeout: 6000 }).then(() => true, () => false),
        'a player walking with the keys should be seen walking');
    await ana.page.waitForTimeout(400);
    const hero = await ana.page.evaluate(() => window.__dg.world.hero);
    check(await seesAt(ben, ana.key, [hero.x, hero.y]), 'and seen stopping where they stopped');
    check(await said('go') - keyGoes <= 3, `a short walk with the keys should be a few messages (it was ${await said('go') - keyGoes})`);

    // ---- away from the game: nobody touches it for two minutes, and the others see "AFK zzz" over the head, the z's moving
    const afkOn = (who, want) => who.page.waitForFunction((w) => window.__dg.world.players[0]?.afk === w, want, { timeout: 8000 }).then(() => true, () => false);
    check((await ben.others())[0].afk === false && await ben.page.locator('.nametag--other .nametag-afk').isHidden(), 'a player who is playing should not be marked as away');
    await ana.page.evaluate(() => window.__dg.idle(130000));
    check(await afkOn(ben, true), 'a player nobody has touched the game of for two minutes should be seen as away');
    const mark = ben.page.locator('.nametag--other .nametag-afk');
    check(await mark.isVisible() && /^AFK\s*zzz$/i.test((await mark.innerText()).trim()), `and the mark over the head should say "AFK zzz" (${JSON.stringify(await mark.innerText().catch(() => ''))})`);
    // the z's are not still: each rises and lights up in its turn, one after the other
    const zs = await mark.locator('.zzz > i').evaluateAll((els) => els.map((el) => { const s = getComputedStyle(el); return [s.animationName, s.animationDuration, s.animationIterationCount, s.animationDelay, s.animationPlayState]; }));
    check(zs.length === 3 && zs.every((z) => z[0] === 'zzz' && z[1] === '2.4s' && z[2] === 'infinite' && z[4] === 'running') && new Set(zs.map((z) => z[3])).size === 3,
        `and its three z's should move, one after the other (${JSON.stringify(zs)})`);
    const lift = async () => mark.locator('.zzz > i').evaluateAll((els) => els.map((el) => `${getComputedStyle(el).transform}|${getComputedStyle(el).opacity}`).join(' '));
    const poses = new Set();
    for (let i = 0; i < 8; i++) { poses.add(await lift()); await ben.page.waitForTimeout(150); }
    check(poses.size >= 3, `(seen moving: ${poses.size} different poses in a second)`);
    check(await ben.page.locator('.actor--other.is-afk').count() === 1, 'and the character should be drawn as resting');
    check(await ana.page.locator('.nametag--me .nametag-afk').isVisible(), 'the player\'s own character should show it too');
    await ben.page.waitForTimeout(600);
    await shoot(ben.page, 'lobby-02-afk');
    // a touch of the game brings the player back
    await ana.page.mouse.move(180, 400);
    await ana.page.mouse.move(190, 410);
    check(await ana.page.locator('.nametag--me .nametag-afk').isHidden(), 'touching the game should take the mark off the player\'s own character at once');
    check(await afkOn(ben, false), 'and off it for the others a moment later');
    // out of sight (another tab, a locked phone): told at once; and a player who then walks is awake at once
    await ana.page.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange')); });
    check(await afkOn(ben, true), 'a player whose game goes out of sight should be seen as away');
    await ana.page.evaluate(() => { delete document.hidden; document.dispatchEvent(new Event('visibilitychange')); });
    const walks = await said('go');
    await ana.visit('shop');
    check(await afkOn(ben, false) && await seesAt(ben, ana.key, spots.shop), 'a player who is back and walks should be seen awake and walking');
    check(await said('go') - walks === 1, 'with one message for the walk, as always');
    await ana.leave();

    // ---- a name: asked for once (here at once), checked by the server, then fixed; and a look; both seen by the others
    await ben.page.evaluate(() => window.__dg.askName());
    await ben.page.waitForSelector('.name-ask');
    check(/hard to change later/.test(await ben.page.locator('.name-ask').innerText()), 'the name should be asked for, saying it will be hard to change later');
    const first = await ben.page.getByLabel('Your name').inputValue();
    await ben.page.getByLabel('Your name').fill('<b>Ben</b>');
    await ben.page.locator('.name-ask .btn--go').click();
    await ben.page.getByText(/A name is made of letters/).waitFor();
    check(await ben.page.evaluate(() => window.__dg.store.save.profile) === undefined && await ben.page.locator('.name-ask').count() === 1, 'a name that cannot be shown should be refused, the question still open');
    await ben.page.getByLabel('Your name').fill('  Zoë   B ');
    await ben.page.locator('.name-ask .btn--go').click();
    // said back before it is kept: "Change it" goes back to the field, as it was
    await ben.page.locator('.name-ask-name').waitFor();
    check(await ben.page.locator('.name-ask-name').innerText() === 'Zoë B' && await ben.page.evaluate(() => window.__dg.store.save.profile) === undefined, 'the name should be said back to be sure, not kept yet');
    await ben.page.locator('.name-ask-back').click();
    check(await ben.page.getByLabel('Your name').inputValue() === '  Zoë   B ', '"Change it" should go back to the name typed');
    await ben.page.locator('.name-ask .btn--go').click();
    await ben.page.locator('.name-ask-name').waitFor();
    await ben.page.locator('.name-ask .btn--go').click();
    await ben.page.waitForSelector('.name-ask', { state: 'detached', timeout: 5000 }).catch(() => check(false, 'a good name, said yes to, should close the question'));
    check(await ben.page.evaluate(() => window.__dg.ui.act({ type: 'setProfile', name: 'Other' })) === null, 'a name once chosen should be fixed');
    await ben.page.waitForSelector('.toast', { state: 'detached', timeout: 8000 }).catch(() => {});
    await ben.click('Settings');
    await ben.page.waitForSelector('.placepanel[data-place="settings"]');
    check(await ben.page.locator('.lobby-note').count() === 0 && !(await ben.page.getByText('in the outpost right now').count()), 'Settings should not say how many other players are here (the owner, 2027-01-01)');
    check(await ben.page.getByLabel('Your name').count() === 0 && !(await ben.page.getByText('Your name').count()), 'Settings should have nothing of the name');
    check(!(await ben.page.getByText('Change look').count()), 'Settings should have no way to the wardrobe (the clothes shop\'s mirror has)');
    // the wardrobe (the clothes shop's mirror's, opened here at once): tried on there only, the player's look once saved
    await ben.page.evaluate(async () => (await import('./js/ui/screens/wardrobe.js')).openWardrobe(window.__dg.ui, { mirror: true }));
    for (const [part, id] of Object.entries({ hair: 'short', hairc: 'auburn', skin: 'tan', top: 'white', pants: 'black', cape: 'gold', body: 'tall' })) await ben.page.locator(`.wardrobe [data-part="${part}"][data-pick="${id}"]`).click();
    check(await ben.page.evaluate(() => window.__dg.store.save.profile.look) !== NEW_LOOK && await ben.page.locator('.wr-stage .actor-sheet').first().getAttribute('data-look') === NEW_LOOK, 'what is tried on should show in the wardrobe only');
    await shoot(ben.page, 'lobby-02b-wardrobe');
    await ben.page.locator('.wardrobe .wr-foot .btn--go').click();
    await ben.page.waitForFunction((look) => window.__dg.store.save.profile?.look === look, NEW_LOOK);
    await ben.page.waitForTimeout(250);
    await shoot(ben.page, 'lobby-03-settings');
    check(await ben.page.evaluate(() => window.__dg.store.save.profile.name) === 'Zoë B' && first !== 'Zoë B', 'the name should be the new one, tidied');
    check(await ana.page.waitForFunction((look) => { const p = window.__dg.world.players[0]; return p && p.name === 'Zoë B' && p.look === look; }, NEW_LOOK, { timeout: 8000 }).then(() => true, () => false),
        `the others should see the new name and look (${JSON.stringify((await ana.others())[0])})`);
    // ---- Controls (in Settings): each action's keys, changed by a tap and the new key, kept on the device
    {
        const keyText = (action, slot = 0) => ben.page.locator(`.keys-row[data-action="${action}"] .keys-key[data-slot="${slot}"]`).innerText();
        check(await ben.page.locator('.keys-row[data-action]').count() === 7 && await keyText('up') === 'W' && await keyText('up', 1) === 'Up' && await keyText('chat') === 'T' && await keyText('fish') === 'Space',
            'Settings should list the controls with their keys');
        await ben.page.locator('.keys-row[data-action="chat"] .keys-key[data-slot="0"]').click();
        check(/Press a key/.test(await keyText('chat')), 'a tap on a key should wait for the new one');
        await ben.page.keyboard.press('y');
        check(await keyText('chat') === 'Y', 'the key pressed should become the action\'s');
        // a key another action has moves over: W from Walk up to the chat's second key
        await ben.page.locator('.keys-row[data-action="chat"] .keys-key[data-slot="1"]').click();
        await ben.page.keyboard.press('w');
        check(await keyText('chat', 1) === 'W' && await keyText('up') === '-', 'a key taken from another action should leave it there');
        await shoot(ben.page, 'lobby-03b-controls');
        await ben.page.keyboard.press('Escape');
        await ben.page.waitForSelector('.placewrap', { state: 'hidden', timeout: 3000 }).catch(() => {});
        await ben.page.keyboard.press('t');
        await ben.page.waitForTimeout(300);
        const tOpens = await ben.page.locator('.chat-panel:not([hidden])').count();
        await ben.page.keyboard.press('y');
        const yOpens = await ben.page.waitForSelector('.chat-panel:not([hidden])', { timeout: 3000 }).then(() => true, () => false);
        check(tOpens === 0 && yOpens, `the new key should open the chat, and the old one no more (T: ${tOpens}, Y: ${yOpens})`);
        await ben.page.locator('.chat-input').press('Escape');
        await ben.page.waitForSelector('.chat-panel', { state: 'hidden', timeout: 3000 }).catch(() => {});
        check(await ben.page.evaluate(() => JSON.parse(localStorage.getItem('dreamgravity.keys')).chat[0]) === 'y', 'the controls should be kept on the device');
        await ben.click('Settings');
        await ben.page.waitForSelector('.placepanel[data-place="settings"]');
        await ben.page.locator('.keys-reset').click();
        check(await keyText('chat') === 'T' && await keyText('up') === 'W' && await ben.page.evaluate(() => localStorage.getItem('dreamgravity.keys')) === null, 'Reset should bring every key back');
    }
    check(await ana.page.locator('.nametag--other .nametag-name').innerText() === 'Zoë B' && await ana.page.locator('.actor--other .actor-sheet').getAttribute('data-look') === NEW_LOOK, 'on screen too: the name over the head, and the new look');
    check(await ben.page.locator('.actor--me .actor-sheet').getAttribute('data-look') === NEW_LOOK, 'the player\'s own character should wear the new look');
    await ben.page.waitForFunction(() => window.__dg.store.online && (({ db, user }) => db.saves[user.id].data.profile?.name === 'Zoë B')(JSON.parse(localStorage.getItem('dreamgravity.fakecloud'))), null, { timeout: 5000 })
        .catch(() => check(false, 'the server should keep the name'));
    await ben.leave();

    // ---- a big moment: a pack opened shows over the head on the other screen
    await ben.page.waitForSelector('.toast', { state: 'detached', timeout: 8000 });
    await ana.visit('chest');
    await openHeld(ana.page);
    await ana.page.locator('.pack-open').click();
    await ben.page.waitForSelector('.nametag--other .nametag-said:not([hidden]) img', { timeout: 6000 }).catch(() => check(false, 'a pack opened by one player should show over their head for the others'));
    check(/icon\/(pack|star)\.png$/.test(await ben.page.locator('.nametag--other .nametag-said img').getAttribute('src').catch(() => '')), 'and it should be the picture of a pack (or a star for a perfect card)');
    await ben.page.waitForTimeout(350);
    await shoot(ben.page, 'lobby-04-pack-opened');
    await ana.click('Turn all over');
    await ana.page.waitForTimeout(700);
    await ana.click('Done');
    await ben.page.waitForSelector('.nametag--other .nametag-said', { state: 'hidden', timeout: 8000 }).catch(() => check(false, 'the picture over the head should go away again'));
    // a catch at the Lake shows the same way: a fish (the call the game makes after a catch, said here directly)
    await ana.page.evaluate(() => window.__dg.lobby.say('fish'));
    await ben.page.waitForSelector('.nametag--other .nametag-said:not([hidden]) img[src$="icon/fish.png"]', { timeout: 6000 }).catch(() => check(false, 'a fish caught by one player should show over their head for the others'));
    await ben.page.waitForTimeout(350);
    await shoot(ben.page, 'lobby-04b-fish-caught');
    await ben.page.waitForSelector('.nametag--other .nametag-said', { state: 'hidden', timeout: 8000 }).catch(() => check(false, 'and go away again'));
    // a treasure found: a gold fire round the finder for an hour, seen by the others too, and a gold line in their own chat
    // (the save's aura, as the server sets it, put here directly; the chat line as the game writes it after the catch)
    await ana.page.evaluate(() => {
        const cloud = JSON.parse(localStorage.getItem('dreamgravity.fakecloud'));
        cloud.db.saves[cloud.user.id].data.aura = window.__dg.now() + 3600000;
        localStorage.setItem('dreamgravity.fakecloud', JSON.stringify(cloud));
    });
    await ana.page.evaluate(() => window.__dg.store.sync());
    await ana.page.evaluate(async () => {
        const { TREASURE_IDS } = await import('./js/game/fishing.js');
        window.__dg.ui.foundTreasure({ id: TREASURE_IDS[0], n: 1 });
    });
    // (a presence record is written 4 times in 30 s at most: the others may hear of it up to half a minute later)
    const fire = await ben.page.waitForSelector('.actor--other .actor-aura', { timeout: 35000 }).then(() => true, () => false);
    const mine = await ana.page.waitForSelector('.actor--me .actor-aura', { timeout: 8000 }).then(() => true, () => false);
    const why = fire ? '' : JSON.stringify({ ana: await ana.page.evaluate(() => [window.__dg.now(), window.__dg.store.save.aura]), ben: await ben.page.evaluate(() => [window.__dg.now(), window.__dg.lobby.players.map((p) => [p.name, p.aura, p.room])]) });
    check(fire && mine, `a treasure found should put a gold fire round the finder, for them and the others (others: ${fire}, own: ${mine} ${why})`);
    // (the chat draws its lines while it is open; its button under the treasure's own picture just now)
    const news = await ana.page.evaluate(() => { const b = document.querySelector('.chat-btn'); b.click(); const n = document.querySelectorAll('.chat-line.is-news').length; b.click(); return n; });
    check(news === 1, `a treasure found should be told in the chat (${news})`);
    await shoot(ben.page, 'lobby-04d-treasure-fire');
    // turned off in the settings: gone for everybody
    await ana.page.evaluate(() => window.__dg.ui.act({ type: 'setting', key: 'aura', value: 'off' }));
    await ana.page.waitForTimeout(400);
    await ana.page.evaluate(() => window.__dg.lobby.refresh());
    check(await ben.page.waitForSelector('.actor--other .actor-aura', { state: 'detached', timeout: 35000 }).then(() => true, () => false) && await ana.page.locator('.actor--me .actor-aura').count() === 0, 'the fire turned off should go, for the others too');
    // ---- a right click on another player: a menu, and their profile, asked of their game
    {
        if (await ana.page.locator('.placewrap').isVisible()) { await ana.page.locator('.place-close').click(); await ana.page.waitForSelector('.placewrap', { state: 'hidden', timeout: 3000 }); }
        const other = (await ana.others())[0];
        const box = await ana.page.locator('.actor--other').boundingBox();
        await ana.page.mouse.click(box.x + box.width / 2, box.y + box.height * 0.6, { button: 'right' });
        await ana.page.waitForSelector('.pmenu', { timeout: 3000 }).catch(() => check(false, 'a right click on a player should open their menu'));
        check((await ana.page.locator('.pmenu-head').textContent()) === other.name, 'the menu should say whose it is');
        // (Trade with them: shut, with the level it opens at, till trading opens: js/ui/livetrade.js)
        const tradeItem = await ana.page.evaluate(() => {
            const b = [...document.querySelectorAll('.pmenu-item')].find((x) => x.querySelector('.pmenu-label')?.textContent === 'Trade');
            return b ? { off: b.disabled, note: b.querySelector('.pmenu-note')?.textContent ?? null } : null;
        });
        const tradeAt = await ana.page.evaluate(async () => (await import('./js/game/player.js')).unlockLevel('swap'));
        const anaLevel = await ana.page.evaluate(async () => (await import('./js/game/player.js')).playerLevel(window.__dg.store.save));
        check(tradeItem && (anaLevel >= tradeAt || (tradeItem.off && tradeItem.note === `LV ${tradeAt}`)), `the menu should have Trade, shut till level ${tradeAt} (${JSON.stringify(tradeItem)}, level ${anaLevel})`);
        await ana.page.locator('.pmenu-item', { hasText: 'Profile' }).click();
        await ana.page.waitForSelector('.prof-name', { timeout: 6000 }).catch(() => check(false, 'Profile should open the other player\'s profile'));
        const prof = await ana.page.evaluate(() => ({
            name: document.querySelector('.prof-name')?.textContent, line: document.querySelector('.prof-line')?.textContent,
            parts: [...document.querySelectorAll('.prof-title')].map((t) => t.textContent), badges: document.querySelectorAll('.prof-badge').length,
            rows: document.querySelectorAll('.prof-colrow').length, stats: [...document.querySelectorAll('.prof-stat-k')].map((k) => k.textContent), outfit: !!document.querySelector('.prof-outfit .heropic canvas'),
            menu: !!document.querySelector('.pmenu'),
        }));
        check(prof.name === other.name && /^LV \d+ Stage \d+$/.test(prof.line) && prof.outfit && !prof.menu, `the profile should have their outfit, name, level and stage (${JSON.stringify(prof)})`);
        check(prof.parts.length === 5 && new RegExp(`^Badges \\d+/${BADGES.length}$`).test(prof.parts[0]) && /^Collection \d+\/\d+$/.test(prof.parts[1]) && prof.badges === BADGES.length && prof.rows === 4
            && prof.stats.join() === 'Fights,Packs opened,Fish caught,Fishing level,Mining level,Luck level,Expeditions,Crafted,Hearts',
            `and their badges, collection, numbers, squad and treasures (${JSON.stringify(prof)})`);
        await ana.page.waitForTimeout(300);
        await shoot(ana.page, 'lobby-04c-profile');
        await ana.click('Close');
        // and on oneself: one's own, made at home
        const me = await ana.page.locator('.actor--me').boundingBox();
        await ana.page.mouse.click(me.x + me.width / 2, me.y + me.height * 0.6, { button: 'right' });
        await ana.page.locator('.pmenu-item', { hasText: 'Profile' }).click({ timeout: 3000 }).catch(() => check(false, 'a right click on oneself should open the menu too'));
        const mine = await ana.page.locator('.prof-name').textContent({ timeout: 3000 }).catch(() => '');
        check(mine === await ana.page.locator('.nametag--me .nametag-name').textContent(), `and one's own profile (${mine})`);
        await ana.click('Close');
    }

    // ---- a third player arrives late: one answer tells them where everybody really is
    const answers = await said('all');
    const cho = await join('cho', SIZES.phone);
    check(await sees(cho, 2) && await sees(ana, 2) && await sees(ben, 2), 'a third player should see the two who were here, and be seen by them');
    check(await seesAt(cho, ana.key, spots.chest), `the newcomer should see a player at the chest who walked there before they came (${JSON.stringify(await cho.others())})`);
    check(await seesAt(cho, ben.key, spots.farm), 'and the other one at the Farm');
    const told = await said('all') - answers;
    check(told >= 1 && told <= 2, `the newcomer should be answered once, not by everybody (${told} answers)`);
    check(await cho.page.locator('.world-crowd').innerText() === '3 here', 'the count should say three are here');
    check((await cho.others()).some((p) => p.name === 'Zoë B' && p.look === NEW_LOOK), 'the newcomer should see the chosen name and look');
    await cho.page.waitForTimeout(300);
    await shoot(cho.page, 'lobby-05-three-here');

    // ---- who is online (the button at the bottom right): everybody, where they are; Go to one in another place.
    // Only for a signed-in player: a guest has no button. (Ben is given an email here, as adding one does.)
    {
        check(await ben.page.locator('.online-btn').isHidden() && await ana.page.locator('.online-btn').isHidden(), 'a guest should not see who is online');
        await ben.page.evaluate(() => {
            const cloud = JSON.parse(localStorage.getItem('dreamgravity.fakecloud'));
            cloud.user.email = 'ben@example.com';
            cloud.accounts['ben@example.com'] = cloud.user.id;
            localStorage.setItem('dreamgravity.fakecloud', JSON.stringify(cloud));
            window.__dg.online.draw();
        });
        await ben.page.waitForSelector('.online-btn', { timeout: 3000 }).catch(() => check(false, 'a signed-in player should see the online button'));
        const box = await ben.page.locator('.online-btn').boundingBox();
        const vp = ben.page.viewportSize();
        check(box && box.x + box.width > vp.width - 60 && box.y + box.height > vp.height - 140, `the online button should be at the bottom right (${JSON.stringify(box)})`);
        check(await ben.page.locator('.online-n').innerText() === '3', 'it should count everybody online, this player too');
        await ben.page.locator('.online-btn').click();
        const rows = () => ben.page.evaluate(() => [...document.querySelectorAll('.online-row')].map((r) => ({ who: r.dataset.player, text: r.innerText.replace(/\s+/g, ' '), go: !!r.querySelector('.online-go') })));
        let list = await rows();
        check(list.length === 3 && list[0].who === 'me' && /\(you\)/.test(list[0].text) && list.slice(1).every((r) => /Here, in the Outpost/.test(r.text) && !r.go), `the list should have this player first and the two others, here (${JSON.stringify(list)})`);
        await shoot(ben.page, 'lobby-05b-online');
        await cho.page.evaluate(() => window.__dg.ui.travel('plaza'));
        await ben.page.waitForFunction((k) => document.querySelector(`.online-row[data-player="${k}"]`)?.innerText.includes('In the Plaza'), cho.key, { timeout: 35000 }).catch(() => {});
        list = await rows();
        const away = list.find((r) => r.who === cho.key);
        check(away && /In the Plaza/.test(away.text) && away.go, `one gone to the Plaza should show there, with a Go (${JSON.stringify(list)})`);
        await ben.page.locator(`.online-row[data-player="${cho.key}"] .online-go`).click();
        check(await ben.page.evaluate(() => window.__dg.lobby.room) === 'plaza', 'Go should take this player to the same place');
        for (const who of [cho, ben]) await who.page.evaluate(() => window.__dg.ui.travel('outpost'));
        check(await ana.page.locator('.online-btn').isHidden(), 'and a guest still not');
        // (as they were: Ana at the chest, Ben at the Farm, the newcomer where they came in)
        await ben.page.evaluate((at) => window.__dg.world.goTo(at), spots.farm);
        await ben.page.waitForTimeout(3000);
        await sees(ana, 2);
    }

    // ---- out of sight for long (another tab, a window behind others): the player stays in the outpost,
    // marked as away, for as long as the game is open. Ten minutes pass on that page's clock at once.
    const seen = (who, key) => who.page.evaluate((k) => window.__dg.world.players.find((p) => p.key === k) || null, key);
    const seenAway = (who, key) => who.page.waitForFunction((k) => window.__dg.world.players.find((p) => p.key === k)?.afk === true, key, { timeout: 8000 }).then(() => true, () => false);
    await cho.page.clock.install();
    await cho.page.evaluate(() => {
        Object.defineProperty(document, 'hidden', { configurable: true, get: () => true });
        Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' });
        document.dispatchEvent(new Event('visibilitychange', { bubbles: true }));
    });
    check(await seenAway(ana, cho.key) && await seenAway(ben, cho.key), 'a player whose game goes out of sight should be seen as away by everybody');
    await cho.page.clock.fastForward(10 * 60 * 1000);
    await ana.page.waitForTimeout(2000);                 // (longer than a change of presence takes to arrive)
    check((await seen(ana, cho.key))?.afk === true && (await seen(ben, cho.key))?.afk === true && (await ana.others()).length === 2,
        `ten minutes out of sight, the player should still be in the outpost, marked as away (${JSON.stringify(await seen(ana, cho.key))})`);
    check(await ana.page.locator('.world-crowd').innerText() === '3 here' && await ana.page.locator('.actor--other.is-afk').count() === 1, 'and still be counted and drawn, resting');
    check(await cho.page.evaluate(() => window.__dg.lobby.status.state) === 'on', 'its own game should still be in the channel');
    await ana.leave();
    await ana.page.waitForTimeout(400);
    await shoot(ana.page, 'lobby-06-out-of-sight');

    // ---- a game opened out of sight (a tab opened in the background) arrives all the same, with the mark
    const dee = await openPage(browser, `${server.url}/index.html`, { ...SIZES.phone, init: () => {
        Object.defineProperty(document, 'hidden', { configurable: true, get: () => true });
        Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' });
    } });
    players.push({ who: 'dee', ...dee });
    await dee.page.waitForSelector('.worldview');
    check(await dee.page.waitForFunction(() => window.__dg.lobby.status.state === 'on', null, { timeout: 10000 }).then(() => true, () => false), 'a game opened out of sight should arrive in the outpost too');
    const deeKey = await dee.page.evaluate(() => window.__dg.lobby.key);
    check(await sees(ana, 3) && await seenAway(ana, deeKey), 'and the others should see that player, marked as away');
    check(await ana.page.locator('.actor--other.is-afk').count() === 2, 'two characters should be resting now');

    // ---- the Forest: a player passing by sees the creature walking with another, and that player's fight
    {
        // both at the level that opens it, each with a creature of their own (Ben opens his first pack)
        await ben.visit('chest');
        await openHeld(ben.page);
        await ben.page.locator('.pack-open').click();
        await ben.click('Turn all over');
        await ben.page.waitForTimeout(700);
        await ben.click('Done');
        await ben.leave();
        for (const who of [ana, ben]) {
            await who.page.evaluate(async () => {
                const { playerXpFor, unlockLevel } = await import('./js/game/player.js');
                const { CARDS } = await import('./js/data/cards.js');
                const cloud = JSON.parse(localStorage.getItem('dreamgravity.fakecloud'));
                const save = cloud.db.saves[cloud.user.id].data;
                save.player = { xp: playerXpFor(unlockLevel('forest')) };
                const held = window.__dg.store.save.cards;           // (the server keeps a save's cards in rows: the page holds them whole)
                save.forest.buddy = Object.keys(held).find((uid) => CARDS[held[uid].id].kind === 'creature');
                localStorage.setItem('dreamgravity.fakecloud', JSON.stringify(cloud));
                await window.__dg.store.sync();
            });
            await who.page.waitForSelector('.toast', { state: 'detached', timeout: 8000 }).catch(() => {});
            await who.page.evaluate(() => window.__dg.ui.travel('forest'));
            await who.page.waitForSelector('.world-ground[src^="assets/forest/ground"]', { timeout: 6000 }).catch(() => check(false, `${who.who} should be in the Forest`));
        }
        const anaPet = await ana.page.evaluate(() => window.__dg.world.buddy?.cardId);
        check(await ben.page.waitForFunction(([k, pet]) => window.__dg.world.players.some((p) => p.key === k && p.pet === pet), [ana.key, anaPet], { timeout: 8000 }).then(() => true, () => false),
            `in the Forest, the others should see the creature walking with a player (${JSON.stringify(await ben.others())})`);
        check(await ben.page.locator('.buddy').count() === 2, 'two creatures should walk there: Ben\'s and Ana\'s');
        // Ana walks in the tall grass till something jumps out; Ben, standing by, sees the fight
        const seenFight = ben.page.waitForFunction(() => document.querySelectorAll('.fighter').length === 2, null, { timeout: 90000 }).then(() => true, () => false);
        check((await grassFight(ana.page)).fight, 'Ana should meet a creature in the tall grass');
        check(await seenFight, 'a player passing by should see the fight, played where it is');
        await shoot(ben.page, 'lobby-07-forest-fight');
        check(await ben.page.waitForFunction(() => !document.querySelector('.fighter'), null, { timeout: 15000 }).then(() => true, () => false),
            'and after it, the fight should be cleared away for them too');
        check(await ben.page.locator('.loot-bubble').count() === 0, 'what the fight gave is for the player who fought it only');

        // the boss: Ana's clock goes on to when one is out; it stands on the old stones
        await ana.page.evaluate(() => {
            const f = window.__dg.forest;
            if (!f.boss && f.nextBoss) window.__dg.shiftClock(f.nextBoss.start - window.__dg.now() + 1000);
            f.onBoss();
        });
        const bossKey = await ana.page.waitForSelector('.wild--big', { timeout: 8000 }).then((el) => el.getAttribute('data-wild'), () => null);
        // kept in the bell while it is out (asked of the server here, as every minute)
        await ana.page.evaluate(() => { window.__dg.bossNote.told.clear(); return window.__dg.bossNote.look(); });
        check(await ana.page.evaluate(() => window.__dg.inbox.notes.some((n) => n.key.startsWith('boss:'))), 'a boss out should be kept in the bell');
        check(await ana.page.waitForFunction(() => window.__dg.world.sign === null, null, { timeout: 4000 }).then(() => true, () => false), 'while the boss is out, no sign over its spot');
        check(!!bossKey, 'when a boss is out, it should stand in the middle of the Forest');
        const plate = () => ana.page.evaluate((k) => document.querySelector(`.wild[data-wild="${k}"] .wild-plate`)?.textContent, bossKey);
        // (in winter the boss is the Frost Elder, drawn icy)
        const bossName = (await ana.page.evaluate(async () => (await import('./js/ui/scenes.js')).SEASON)) === 'winter' ? 'Frost Elder' : 'Boss';
        check(await plate() === `${bossName} Lv 40`, `the boss's plate should say what it is (${await plate()})`);
        // a tap joins the fight (from near it: it is in the middle of the wood); alone, it does not start
        await ana.page.evaluate(async () => { const { FOREST } = await import('./js/data/forest-scene.js'); window.__dg.world.approach(FOREST.den, null, 70); });
        await ana.page.waitForFunction((y) => !window.__dg.world.hero.moving && Math.abs(window.__dg.world.hero.y - y) < 80, FOREST.den[1], { timeout: 15000 }).catch(() => check(false, 'Ana should walk up to the stones'));
        await ana.page.locator(`.wild[data-wild="${bossKey}"]`).click();
        check(await ana.page.waitForFunction((k) => document.querySelector(`.wild[data-wild="${k}"] .wild-plate`)?.textContent?.startsWith('1/3'), bossKey, { timeout: 15000 }).then(() => true, () => false), `a tap should join the fight against it (${await plate()})`);
        await shoot(ana.page, 'lobby-08-boss-joined');
        // joined, the player is not held at the stones: no ring (taken out on 2026-12-13)
        check(await ana.page.evaluate(() => window.__dg.world.inRing(0, 0) && document.querySelector('.fight-ring').hidden), 'a player who joined the boss fight should walk where they like, with no ring');
        // a friend joins too (put in the stand-in server's book of who joined, strong enough to win)
        const joined = await ana.page.evaluate(async () => {
            const cloud = JSON.parse(localStorage.getItem('dreamgravity.fakecloud'));
            const joins = cloud.db.joins;
            const mine = joins[joins.length - 1];
            mine.unit = { ...mine.unit, dmg: 5000, maxHp: 90000 };
            joins.push({ ...mine, user: 'friend-1', name: 'Friend', at: window.__dg.now() });
            localStorage.setItem('dreamgravity.fakecloud', JSON.stringify(cloud));
            window.__dg.forest.onBoss();
            return { boss: mine.boss, attempt: mine.attempt };
        });
        check(await ana.page.waitForFunction((k) => /^2\/3 · [01]:\d\d$/.test(document.querySelector(`.wild[data-wild="${k}"] .wild-plate`)?.textContent || ''), bossKey, { timeout: 8000 }).then(() => true, () => false),
            `with two, the fight should count down to its start (${await plate()})`);
        await shoot(ana.page, 'lobby-09-boss-party');
        // counting down, still no ring
        check(await ana.page.evaluate(() => window.__dg.world.inRing(0, 0) && document.querySelector('.fight-ring').hidden), 'no ring should hold a joined player while the boss fight counts down');
        // (Ben, elsewhere, has the boss in the bell)
        await ben.page.evaluate(() => window.__dg.ui.travel('outpost'));
        await ben.page.evaluate((ms) => { window.__dg.shiftClock(Math.max(0, ms - window.__dg.now())); window.__dg.bossNote.told.clear(); return window.__dg.bossNote.look(); }, await ana.page.evaluate(() => window.__dg.now()));
        const benWarned = await ben.page.evaluate(() => [window.__dg.inbox.notes.some((n) => n.key.startsWith('boss:')), window.__dg.forest.boss === null]);
        check(benWarned.every(Boolean), `a player elsewhere should have the boss in the bell (${JSON.stringify(benWarned)})`);
        // a minute later it starts: played on the stones, without a menu, and what it gave floats up
        const packs0 = await ana.page.evaluate(() => Object.values(window.__dg.store.save.packs).reduce((a, b) => a + b, 0));
        await ben.page.evaluate(() => { const n = window.__dg.bossNote; const look = n.look; window.__askedBoss = 0; n.look = () => { window.__askedBoss++; return look(); }; });
        await ana.page.evaluate(() => { window.__dg.shiftClock(61000); window.__dg.forest.onBoss(); });
        check(await ana.page.waitForFunction(() => document.querySelectorAll('.fighter').length === 3 && document.querySelectorAll('.fighter--big').length === 1, null, { timeout: 8000 }).then(() => true, () => false),
            'the fight should be played on the stones: the two creatures against the boss');
        check(await ana.page.locator('.placewrap').isHidden(), 'with no menu');
        // (the chest opens by itself a moment after it drops, and its bubble goes after a while: what they showed is
        // kept the moment they appear, as the checks below can come after they are gone)
        await ana.page.evaluate(() => {
            const seen = window.__chestSeen = { open: false, bubble: null };
            const v = () => document.querySelector('.worldview').getBoundingClientRect();
            // (only a bubble made after the chest opened, and not a lost fight's: a tall-grass fight's 'Storm Owl escaped!'
            // could still be up, off screen, and was taken for the chest's till 0.48.17: round 4's bug hunt)
            const old = new Set();
            const look = () => {
                if (!seen.open && document.querySelector('.boss-chest.is-open')) {
                    seen.open = true;
                    document.querySelectorAll('.loot-bubble').forEach((el) => old.add(el));
                }
                const el = seen.open ? [...document.querySelectorAll('.loot-bubble:not(.is-lost):not(.loot-bubble--alert)')].filter((x) => !old.has(x)).at(-1) : null;
                if (seen.open && el && !seen.bubble) {
                    const b = el.getBoundingClientRect(), w = v();
                    seen.bubble = { text: el.innerText.replace(/\s+/g, ' ').trim(), pack: !!el.querySelector('.loot-pack'),
                        at: { on: b.left >= w.left && b.right <= w.right && b.top >= w.top && b.bottom <= w.bottom, b: [b.left, b.top, b.width] } };
                }
            };
            new MutationObserver(look).observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['class'] });
        });
        await shoot(ana.page, 'lobby-10-boss-fight');
        check(await ana.page.waitForFunction((key) => window.__dg.store.save.forest.claimed.includes(key), `${joined.boss}.${joined.attempt}`, { timeout: 20000 }).then(() => true, () => false), 'a won fight should pay each who was in it');
        // beaten: its notice leaves the bell by itself, though its time is not over
        const noNote = (who) => who.page.waitForFunction(() => !window.__dg.inbox.notes.some((n) => n.key.startsWith('boss:')), null, { timeout: 8000 }).then(() => true, () => false);
        check(await noNote(ana), 'a beaten boss should leave the bell');
        // the reward drops in a chest on the stones; a tap opens it and what it held rises out
        check(await ana.page.waitForSelector('.boss-chest', { timeout: 6000 }).then(() => true, () => false), 'a beaten boss should drop a chest');
        await ana.page.waitForTimeout(400);
        await shoot(ana.page, 'lobby-11a-boss-chest');
        await ana.page.evaluate(() => document.querySelector('.boss-chest:not(.is-open)')?.click());       // (it opens by itself, too)
        check(await ana.page.waitForFunction(() => window.__chestSeen.open && window.__chestSeen.bubble, null, { timeout: 8000 }).then(() => true, () => false), 'opened, the chest should give up the loot');
        await ana.page.waitForTimeout(400);
        await shoot(ana.page, 'lobby-11b-boss-chest-open');
        const won = await ana.page.evaluate(() => { const s = window.__chestSeen.bubble; return { packs: Object.values(window.__dg.store.save.packs).reduce((a, b) => a + b, 0), bubble: s?.text, pack: !!s?.pack, boss: document.querySelectorAll('.wild--big').length, at: s?.at ?? null }; });
        check(won.at?.on, `the bubble should be on screen (${JSON.stringify(won.at)})`);
        // (its coins, XP and, in an event, the event's currency float up under the top bar: the bubble holds the pack)
        check(won.packs === packs0 + 1 && won.bubble === '' && won.pack && won.boss === 0, `with a pack, shown over the stones, and the boss gone (${JSON.stringify(won)})`);
        // (Ben's page has a stand-in server of its own, which knows nothing of this fight: that it asks again at once is what can be seen)
        check(await ben.page.waitForFunction(() => window.__askedBoss > 0, null, { timeout: 8000 }).then(() => true, () => false), 'a player elsewhere should be told the boss was beaten, and ask about it at once');
        await shoot(ana.page, 'lobby-11-boss-won');
        for (const who of [ana, ben]) await who.page.evaluate(() => window.__dg.ui.travel('outpost'));
    }

    // ---- leaving: closing the game takes the player out of the others' outpost, on screen or not
    await ben.context.close();
    check(await sees(ana, 2), 'a player who closes the game should vanish from the others\' outpost');
    await cho.context.close();
    check(await sees(ana, 1) && (await ana.others())[0].key === deeKey, 'and so should one whose game was out of sight when it was closed');
    await dee.context.close();
    check(await sees(ana, 0) && await ana.page.locator('.world-crowd').isHidden() && await ana.page.locator('.actor:not(.actor--folk)').count() === 1, 'and the last one should be alone again');

    // ---- what went over the wire: nothing the real server would punish, and nothing but what is drawn
    const end = await stats();
    check(!end.broken.length, `the channel's limits should be kept (${end.broken.join('; ')})`);
    const tracked = end.log.map((line) => JSON.parse(line)).filter((m) => m.track).map((m) => m.track);
    const records = tracked.map((t) => Object.keys(t).sort().join());
    // (s: the place they are in when it is not the outpost; w: what they have on them, in one word (the creature walking with
    // them in the Forest, a hat, the rod in their hands, a treasure's fire, a drink, a pet); v: the build of the page they are on;
    // o: which opening of an account it is, so an older one left away is no ghost)
    check(records.length >= 4 && records.every((keys) => /^look,n,name,(o,)?(s,)?v,(w,)?x,y(,z)?$/.test(keys)), `a presence record should hold a name, a cloak, a place, whether the player is away, what they have on them and the build, nothing else (${[...new Set(records)].join(' | ')})`);
    check(tracked.some((t) => Object.keys(t).sort().join() === 'look,n,name,o,s,v,w,x,y' && /^b:/.test(t.w)), 'and in the Forest the creature with them');
    check(records.includes('look,n,name,o,v,x,y,z'), 'and a player who was away should have said so in it');
    check(!end.log.some((line) => /guest-|@/.test(line)), 'no account id or email should ever be said on the channel');
    console.log(`  [lobby] said in all: ${JSON.stringify(end.said)}, ${end.tracks} presence records, ${end.joins} joins`);
    const problems = players.flatMap((p) => p.problems.map((text) => `${p.who}: ${text}`));
    if (problems.length) { failed = true; console.log(`  [lobby] PAGE PROBLEMS:\n    ${problems.join('\n    ')}`); }
    console.log(`  [lobby] done, ${problems.length} page problems`);
    await ana.context.close();
}

// The game's live link itself (outpostLink and openClient in js/ui/cloud.js) with the real client
// library, against a stand-in for the live service (realtime-fake.mjs). A player whose game is open but
// out of sight stays in the outpost, so the link has to live on in a hidden page: its connection must
// be kept alive though the page's timers are slowed, and must come back by itself when it is cut.
// Beside the link runs the same library with nothing done for it (`plain`): it shows what a browser
// does to a hidden page, so that these checks cannot pass by doing nothing.
async function linkWalk() {
    const check = (ok, text) => { if (!ok) { failed = true; console.log(`  [link] FAILED: ${text}`); } };
    const rt = await startRealtime();
    const { page, context, problems } = await openPage(browser, `${server.url}/tools/e2e/blank.html`, SIZES.desktop);
    try {
        await page.evaluate(async (url) => {
            const { openClient, outpostLink } = await import('./js/ui/cloud.js');
            const L = window.__link = { status: [], seen: [], plainStatus: [] };
            L.client = await openClient(url, 'test-key', { heartbeatIntervalMs: 1000 });
            // as the outpost does (js/ui/lobby.js): each time the channel is joined, the player's record is written
            const record = () => ({ name: 'Ana', look: 'red', x: 10, y: 20, n: L.status.length, z: 1 });
            L.link = outpostLink(L.client, {
                key: 'abcd1234',
                onStatus: (state) => { L.status.push(state); if (state === 'on') L.link.track(record()); },
                onPresence: (records) => { L.seen.push(records); },
                onMessage: () => {},
            });
            L.plain = window.supabase.createClient(url, 'test-key', { auth: { persistSession: false, autoRefreshToken: false, storageKey: 'plain' }, realtime: { heartbeatIntervalMs: 1000 } });
            L.plain.channel('plain').subscribe((status) => L.plainStatus.push(status));
        }, rt.url);
        const both = await page.waitForFunction(() => window.__link.status.at(-1) === 'on' && window.__link.plainStatus.at(-1) === 'SUBSCRIBED', null, { timeout: 10000 }).then(() => true, () => false);
        check(both, `the link should join the channel of the stand-in service (${JSON.stringify(await page.evaluate(() => [window.__link.status, window.__link.plainStatus]))})`);
        if (!both) return;
        /** The connections (numbered by the stand-in) on which a channel was joined, oldest first. */
        const joins = (topic) => rt.heard.filter((m) => m.event === 'phx_join' && m.topic === topic);
        const tracks = () => rt.heard.filter((m) => m.event === 'presence' && m.payload?.event === 'track').map((m) => m.payload.payload);
        const beats = (conn) => rt.heard.filter((m) => m.event === 'heartbeat' && m.conn === conn).length;
        const join = joins('realtime:outpost')[0];
        check(joins('realtime:outpost').length === 1 && join.payload?.config?.private === true && join.payload.config.presence?.key === 'abcd1234',
            `the outpost's channel should be joined once, as a private one, under the player's key (${JSON.stringify(join?.payload?.config)})`);
        await page.waitForFunction(() => window.__link.seen.at(-1)?.abcd1234?.[0]?.name === 'Ana', null, { timeout: 5000 }).catch(() => check(false, 'the player\'s record should come back from the channel as presence'));
        check(tracks().length === 1 && tracks()[0].z === 1 && tracks()[0].name === 'Ana', `and the record should have been written once (${JSON.stringify(tracks())})`);

        // ---- timers slowed as a hidden page's are (at worst one a minute): the connection is still kept alive
        const mine = join.conn;
        const other = joins('realtime:plain')[0].conn;
        await page.evaluate(() => {
            window.__real = { setTimeout: window.setTimeout, setInterval: window.setInterval };
            const slow = (real) => (fn, ms, ...rest) => real.call(window, fn, ms >= 500 ? Math.max(ms, 60000) : ms, ...rest);
            window.setTimeout = slow(window.__real.setTimeout);
            window.setInterval = slow(window.__real.setInterval);
        });
        const before = [beats(mine), beats(other)];
        await page.waitForTimeout(4500);
        const sent = [beats(mine) - before[0], beats(other) - before[1]];
        check(sent[0] >= 3, `with the page's timers slowed, the link should still say every second that it is there (it did ${sent[0]} times in 4.5 seconds)`);
        check(sent[1] <= 2, `(the check itself: the library on the page's own timers should fall silent then, and it spoke ${sent[1]} times)`);
        await page.evaluate(() => { window.setTimeout = window.__real.setTimeout; window.setInterval = window.__real.setInterval; });

        // ---- out of sight, and the connection is cut: the link comes back by itself, and says again who is here
        await page.evaluate(() => {
            Object.defineProperty(document, 'hidden', { configurable: true, get: () => true });
            Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' });
            document.dispatchEvent(new Event('visibilitychange', { bubbles: true }));
        });
        await page.waitForTimeout(200);
        rt.cut();
        const lost = await page.waitForFunction(() => window.__link.status.includes('off') && window.__link.plainStatus.includes('CHANNEL_ERROR'), null, { timeout: 5000 }).then(() => true, () => false);
        check(lost, 'a cut connection should be noticed');
        const back = await page.waitForFunction(() => window.__link.status.at(-1) === 'on' && window.__link.status.includes('off'), null, { timeout: 15000 }).then(() => true, () => false);
        check(back, `a hidden page whose connection was cut should be back in the channel by itself (${JSON.stringify(await page.evaluate(() => window.__link.status))})`);
        await page.waitForTimeout(500);
        check(joins('realtime:outpost').length === 2 && joins('realtime:outpost')[1].conn !== mine, 'over a new connection, joined once more');
        check(tracks().length === 2 && tracks()[1].z === 1, `and it should say again that the player is here, and away (${JSON.stringify(tracks())})`);
        check(await page.evaluate(() => window.__link.plain.realtime.isConnected()) === false && joins('realtime:plain').length === 1,
            '(the check itself: the library alone should still be waiting for the page to be looked at)');

        // ---- on screen again: here the library mends itself, and the link leaves it to that
        await page.evaluate(() => { delete document.hidden; delete document.visibilityState; document.dispatchEvent(new Event('visibilitychange', { bubbles: true })); });
        check(await page.waitForFunction(() => window.__link.plainStatus.at(-1) === 'SUBSCRIBED', null, { timeout: 8000 }).then(() => true, () => false), 'a page that is looked at again should mend its connection by itself');
        await page.waitForTimeout(1500);
        check(joins('realtime:outpost').length === 2 && await page.evaluate(() => window.__link.status.at(-1)) === 'on', 'and the link, which was back already, should not join again');

        // ---- the game is closed: the connection ends at once, which is when the character goes
        check(rt.open() === 2, `both connections should be open until the page is closed (${rt.open()})`);
        await page.close();
        for (let i = 0; i < 30 && rt.open(); i++) await new Promise((done) => setTimeout(done, 100));
        check(rt.open() === 0, `closing the game should end its connection at once (${rt.open()} still open)`);
        if (problems.length) { failed = true; console.log(`  [link] PAGE PROBLEMS:\n    ${problems.join('\n    ')}`); }
        console.log(`  [link] done: ${rt.heard.filter((m) => m.event === 'heartbeat').length} heartbeats, ${joins('realtime:outpost').length} joins, ${tracks().length} presence records, ${problems.length} page problems`);
    } finally {
        await context.close();
        await rt.close();
    }
}

try {
    for (const name of which) {
        console.log(`walk-through: ${name}`);
        await walk(name);
    }
    if (!process.argv[2] || process.argv[2] === 'server') {
        console.log('walk-through: the server side (stand-in server)');
        await cloudWalk();
    }
    if (!process.argv[2] || process.argv[2] === 'lobby') {
        console.log('walk-through: the other players (stand-in channel)');
        await lobbyWalk();
    }
    if (!process.argv[2] || process.argv[2] === 'link') {
        console.log('walk-through: the live link, out of sight (real client library, stand-in service)');
        await linkWalk();
    }
} catch (e) {
    failed = true;
    console.log('walk-through stopped:', e.message.split('\n').slice(0, 6).join('\n'));
} finally {
    await browser.close();
    await server.close();
}
console.log(failed ? 'RESULT: FAILED' : 'RESULT: ok');
process.exitCode = failed ? 1 : 0;

/** Walks the player of `page` back and forth in the nearest tall grass till a creature jumps out and is fought. @returns whether a fight came, and whether a "!" showed */
async function grassFight(page) {
    const row = await page.evaluate(async () => {
        const { FOREST } = await import('./js/data/forest-scene.js');
        const { grassAt } = await import('./js/ui/forest.js');
        const [hx, hy] = [window.__dg.world.hero.x, window.__dg.world.hero.y];
        let best = null;
        for (const p of FOREST.grass) p.rows.forEach((r, dy) => [...r].forEach((c, dx) => {
            const [x, y] = [(p.at[0] + dx) * FOREST.cell + 2, (p.at[1] + dy) * FOREST.cell + 2];
            if (c === '1' && (!best || Math.hypot(x - hx, y - hy) < best.d)) best = { x, y, d: Math.hypot(x - hx, y - hy) };
        }));
        let [x0, x1] = [best.x, best.x];
        while (grassAt(x0 - 4, best.y) !== null) x0 -= 4;
        while (grassAt(x1 + 4, best.y) !== null) x1 += 4;
        window.__alert = false;
        const o = new MutationObserver(() => { if (document.querySelector('.loot-bubble--alert')) { window.__alert = true; o.disconnect(); } });
        o.observe(document.body, { childList: true, subtree: true });
        return { y: best.y, xs: [x0 + 1, x1 - 1] };
    });
    for (let i = 0; i < 80 && !(await page.locator('.fighter').count()); i++) {
        await page.evaluate(([x, y]) => window.__dg.world.goTo([x, y]), [row.xs[i % 2], row.y]);
        for (let t = 0; t < 6 && !(await page.locator('.fighter').count()); t++) await page.waitForTimeout(150);
    }
    const fight = await page.waitForSelector('.fighter', { timeout: 8000 }).then(() => true, () => false);
    return { fight, alert: await page.evaluate(() => window.__alert), row };
}
