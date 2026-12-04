// Browser walk-through: takes a brand-new player through the whole game, walking the outpost from
// place to place, and saves a screenshot of every step to build/shots/. Fails on any console error,
// failed request or uncaught exception.
//   DG_NODE_MODULES=<folder with playwright-core and @sparticuz/chromium> node tools/e2e/run.mjs [phone|desktop|server|lobby|link]
import { existsSync, readdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { launchBrowser, openPage, shoot, ROOT, SHOTS } from './browser.mjs';
import { startServer } from './serve.mjs';
import { startRealtime } from './realtime-fake.mjs';

const SIZES = { phone: { width: 390, height: 844, scale: 2 }, desktop: { width: 1280, height: 800, scale: 1 } };
const which = ['server', 'lobby', 'link'].includes(process.argv[2]) ? [] : process.argv[2] ? [process.argv[2]] : ['phone', 'desktop'];
const server = await startServer(ROOT, { test: true });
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
    const visit = async (place) => {
        await leave();
        await page.locator(`.place[data-place="${place}"]`).click();
        await page.waitForSelector(`.placepanel[data-place="${place}"]`);
    };
    const tab = (text) => page.locator('.placebody .seg-b', { hasText: text }).click();
    return { click, leave, visit, tab };
}

async function walk(name) {
    // the screenshots of an earlier run go first: a step added since then moves the numbers of all that follow
    if (existsSync(SHOTS)) for (const file of readdirSync(SHOTS)) if (file.startsWith(`${name}-`) && file.endsWith('.png')) rmSync(join(SHOTS, file));
    const { page, problems } = await openPage(browser, `${server.url}/index.html`, SIZES[name]);
    let n = 0;
    // every screenshot is also read: a value that was never filled in shows as one of these words
    const shot = async (label) => {
        await page.waitForTimeout(250);
        await shoot(page, `${name}-${String(++n).padStart(2, '0')}-${label}`);
        const junk = await page.evaluate(() => document.body.innerText.match(/\b(null|undefined|NaN)\b/g) || []);
        if (junk.length) { failed = true; console.log(`  [${name}] FAILED: "${junk[0]}" is written on the screen at ${label}`); }
    };
    const { click, leave, visit, tab } = outpost(page);
    const dg = (code) => page.evaluate(code);
    const note = (text) => console.log(`  [${name}] ${text}`);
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

    // ---- the world: eight places, a hint for the new player, and a hero that walks
    check(await page.locator('.place').count() === 8, 'the outpost should have eight places');
    check(await page.locator('.actor').count() === 1, 'the hero should be standing in the outpost');
    check(/chest/i.test(await page.locator('.world-hint').innerText()), 'a new player should be pointed to the chest');
    check(/^v\d+\.\d+\.\d+$/.test(await page.locator('.version').innerText()), 'the version should show in the top bar');
    // ---- what is new: the version is a button, marked until the list has been looked at
    check(await page.locator('.version.has-news').count() === 1, 'a version the player has not read about should be marked as new');
    await page.locator('.version').click();
    await page.waitForSelector('.news');
    const newest = await page.locator('.news-entry').first().innerText();
    check(newest.includes(await page.locator('.top .version').innerText()), `the list of what is new should start with the version being played (${newest.split('\n')[0]})`);
    check(await page.locator('.news-entry').count() >= 2 && await page.locator('.news-entry.is-latest .news-notes li').count() >= 3, 'and go on with the updates before it');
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
    await page.waitForSelector('.placepanel[data-place="forge"]');
    check(await page.locator('.place.is-goal').count() === 0, 'and stop being lit once the hero is there');
    await leave();

    // ---- the chest: the starter pack
    await visit('chest');
    check((await hero()).moving === false, 'the menu should open once the hero has arrived');
    await shot('chest-new');
    await click('Open');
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

    // ---- the chest: cards, a card's details, the squad
    await shot('chest-cards');
    await page.locator('.grid .card[data-kind="creature"]').first().click();
    await shot('card-detail');
    check(await page.locator('.detail .wheel').count() === 1, 'a creature\'s details should show the element wheel');
    check(await page.locator('.detail .statchip').count() === 2, 'a creature\'s details should show damage and health as two short chips');
    check(await page.locator('.detail .statchip .quality').count() === 2, 'and each of the two should show its own quality');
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
    check(/cave/i.test(await page.locator('.world-hint').innerText()), 'with a squad, the hint should point to the cave');
    // over the places: only the cave's next stage and the Farm's mark (stopped: z's). No other words
    const floating = await page.evaluate(() => [...document.querySelectorAll('.world .place-label:not(.is-bare)')].filter((el) => getComputedStyle(el).display !== 'none').map((el) => `${el.dataset.place}:${el.innerText.replace(/\s+/g, ' ').trim().toLowerCase()}:${el.dataset.mark}`));
    const mouth = await page.evaluate(() => { const r = (el) => el.getBoundingClientRect(); const c = r(document.querySelector('.place[data-place="cave"]')); const el = document.querySelector('.place-label[data-place="cave"]'); const t = r(el); return { in: t.left >= c.left + c.width * 0.18 && t.right <= c.right - c.width * 0.15 && t.top >= c.top + c.height * 0.3 && t.bottom <= c.bottom - c.height * 0.15, bg: getComputedStyle(el).backgroundColor, t: [t.left - c.left, t.top - c.top, t.width, t.height].map(Math.round), c: [c.width, c.height].map(Math.round) }; });
    check(mouth.in && mouth.bg === 'rgba(0, 0, 0, 0)', `the cave's stage should stand in the black of its mouth, with no plate behind it (${JSON.stringify(mouth)})`);
    check(floating.sort().join(' | ') === 'cave:stage 1: | farm::sleep', `only the cave (its stage) and the Farm (asleep) should have something over them (${floating.join(' | ')})`);
    check(/mark-sleep\.png$/.test(await page.locator('.place-label[data-place="farm"] img').getAttribute('src')), 'a stopped Farm should show z\'s');
    check(/Daily Hunt is open/.test(await page.locator('.place[data-place="cave"]').getAttribute('aria-label')) && /cards/.test(await page.locator('.place[data-place="chest"]').getAttribute('aria-label')), 'what a place holds should still be said to a screen reader');
    const steps = await page.evaluate(() => history.length);
    await visit('book');
    await page.keyboard.press('Escape');
    await page.waitForSelector('.placewrap', { state: 'hidden' });
    check(await page.evaluate(() => document.activeElement?.dataset.place) === 'book', 'closing a menu should put the keyboard back on its place');
    // however many menus and tabs are gone through, the browser's Back returns to the world in one step
    await visit('chest');
    await tab('Squad');
    await page.locator('.wallet--btn').first().click();
    await page.waitForSelector('.placepanel[data-place="chest"] .grid');
    await page.goBack();
    await page.waitForSelector('.placewrap', { state: 'hidden' });
    check(await page.evaluate(() => location.hash) === '' || await page.evaluate(() => location.hash) === '#/', 'one step back from a menu should be the world');
    await visit('book');
    await leave();
    check(await page.evaluate(() => history.length) <= steps + 1, 'visiting places should not pile up steps in the browser\'s history');

    // ---- the book and the forge
    await visit('book');
    await shot('book');
    check(await page.locator('.grid .card').count() === 44, `the book should hold the 44 creatures (it holds ${await page.locator('.grid .card').count()})`);
    await page.locator('.grid button.card').first().click();
    await shot('book-detail');
    await click('Close');
    await visit('forge');
    await shot('forge');
    check(await page.locator('.grid .card').count() === 32, `the forge should hold the 28 equipment and blessings and the 4 materials (it holds ${await page.locator('.grid .card').count()})`);
    // the cards of the book and the forge are the size of the cards in the chest, and more than one fits a row
    const small = await page.evaluate(() => { const cards = [...document.querySelectorAll('.index .grid .card')]; return { w: cards[0].getBoundingClientRect().width, perRow: new Set(cards.map((c) => Math.round(c.getBoundingClientRect().left))).size }; });
    check(small.w === chestCard && small.perRow >= 2, `the forge's cards should be the size of the chest's (${small.w} against ${chestCard}) and stand side by side (${small.perRow} a row)`);

    // ---- the cave: a hand-played battle on the Trail
    await visit('cave');
    await shot('cave-trail');
    let won = false;
    for (let attempt = 1; attempt <= 4 && !won; attempt++) {
        await click('Fight');
        await page.waitForSelector('.battle');
        if (attempt === 1) {
            await shot('battle-start');
            // a battle cannot be left with the browser's Back: it stays, and so does the cave under it
            await page.goBack();
            await page.waitForTimeout(300);
            check(await page.locator('.battle').count() === 1 && await page.evaluate(() => location.hash) === '#/cave', 'the browser\'s Back should not leave a battle');
        }
        await page.getByRole('button', { name: /^Speed/ }).click();
        let shotMid = attempt > 1;
        for (let i = 0; i < 900; i++) {
            if (await page.locator('.head--win, .head--loss').count()) break;
            // targets are only marked while the board waits for the player
            const move = await page.locator('.unit--foe.is-target').count() ? await bestMove() : null;
            if (move) {
                if (move.type === 'ability') await page.locator('.battle-bar .btn').nth(1).click();
                if (move.target != null) await page.locator(`.unit[data-id="${move.target}"]`).click();
                if (!shotMid) { await page.waitForTimeout(500); await shot('battle-mid'); shotMid = true; }
            }
            await page.waitForTimeout(120);
        }
        won = await page.locator('.head--win').count() > 0;
        note(`battle attempt ${attempt}: ${won ? 'won' : 'lost'}`);
        await shot(won ? 'battle-won' : 'battle-lost');
        if (!won) await click('Back');
    }
    check(won, 'stage 1 should be beatable within four tries');
    if (won) {
        check(await dg('__dg.store.save.progress.cleared') === 1, 'stage 1 should count as beaten');
        await click('Open it');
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
        await page.locator('.pick-row').first().click();
        await page.locator('.pick-row').nth(1).click();
        await shot('trips-chosen');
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
        check(/expedition is back/i.test(await page.locator('.world-hint').innerText()), 'the hint should say when an expedition is back');
        const back = await page.evaluate(() => { const el = document.querySelector('.place-label[data-place="trips"]'); const img = el.querySelector('img'); return { text: el.innerText.trim(), mark: el.dataset.mark, src: img && img.getAttribute('src'), moves: img && getComputedStyle(img).animationName }; });
        check(back.mark === 'alert' && /mark-alert\.png$/.test(back.src) && back.text === '' && back.moves === 'strip-run', `when it is back, the signpost should show a hopping exclamation mark and no words (${JSON.stringify(back)})`);
        await shot('world-trip-back');
        await visit('trips');
        await click('Collect');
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
        await page.locator('.part:not(.is-empty).part--e .part-main, .part:not(.is-empty).part--b .part-main').first().click();
        await shot('squad-pick-item');
        check(await page.locator('.pick-row .pick-where').count() >= 1, 'the picker should mark the item that is in use');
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
            await page.locator('.pick-row').first().click();
            await page.waitForSelector('.squad .part--c:not(.is-empty)');
            await shot('squad-team-2');
            const second = await dg('__dg.store.save.squad');
            check(JSON.stringify(await dg('__dg.store.save.teams[0]')) === JSON.stringify(first), 'the first team should be kept as it was');
            await dg('__dg.store.sync()');
            check(await dg('__dg.store.save.team') === 1 && JSON.stringify(await dg('__dg.store.save.squad')) === JSON.stringify(second), 'and the server should keep the teams the same way');
            // the cave has the same row, to change team in front of the enemy
            await leave();
            await visit('cave');
            check(await page.locator('.placebody .team-tab').count() === 5 && await page.locator('.placebody .team-tab.is-on[data-team="1"]').count() === 1, 'the cave should offer the teams too');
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
        // found items in the forge: an equipment shows one line per stat it has, and nothing for a stat it has not
        await visit('forge');
        await page.locator('.index .card:not(.card--hidden)').first().scrollIntoViewIfNeeded();
        await shot('forge-found');
        const found = await page.evaluate(async () => {
            const { CARDS } = await import('./js/data/cards.js');
            const defs = Object.values(CARDS);
            return {
                want: Object.keys(window.__dg.store.save.index).filter((id) => CARDS[id].kind !== 'creature').length,
                cards: [...document.querySelectorAll('.index .card:not(.card--hidden)')].map((el) => {
                    const def = defs.find((d) => d.name === el.querySelector('.card-name-text').textContent);
                    return { name: def.name, kind: def.kind, stats: Object.keys(def.base).length, lines: el.querySelectorAll('.card-body .card-stat').length, text: el.querySelector('.card-body').innerText.replace(/\n/g, ' / ') };
                }),
            };
        });
        check(found.cards.length === found.want && found.want >= 1, `the forge should show the ${found.want} items found so far (${found.cards.length})`);
        check(found.cards.every((c) => c.lines === c.stats && !/null|undefined/.test(c.text)), `a found item should show each of its stats once and nothing else (${JSON.stringify(found.cards)})`);
    }

    // ---- the info mode of the battle, on a practice fight with Auto
    if (won) {
        await visit('cave');
        await click('Practise');
        await page.waitForSelector('.battle');
        await click('Info');
        await page.locator('.unit--foe').first().click();
        await shot('battle-info');
        await click('Auto');
        await page.waitForSelector('.head--win, .head--loss', { timeout: 120000 });
        await shot('battle-auto-end');
        await page.locator('.battle-info .btn').last().click();
    }

    // ---- the Daily Hunt, and giving up a battle
    await visit('cave');
    await tab('Daily Hunt');
    await shot('cave-hunt');
    await click('Fight');
    await page.waitForSelector('.battle');
    await click('Give up');
    await page.locator('.confirm').getByRole('button', { name: 'Give up', exact: true }).click();
    await page.waitForTimeout(200);
    check(await dg('__dg.store.save.battle') === null, 'giving up should end the battle');
    check(await dg('__dg.store.save.daily.done') === false, 'giving up should not count as a win');

    // ---- feeding
    await visit('chest');
    const before = await dg('Object.keys(__dg.store.save.cards).length');
    await page.locator('.grid .card').first().click();
    await click('Feed cards to it');
    await shot('feed');
    const rows = page.locator('.feed-row');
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
        await page.waitForFunction(() => document.querySelector('.farm-arena').dataset.ended === '1', null, { timeout: 45000 }).catch(() => check(false, 'the fight on the Farm\'s board should come to its end'));
        const ending = await page.evaluate(() => ['mine', 'foe'].map((side) => { const u = [...document.querySelectorAll(`.farm-arena .unit--${side}`)]; return u.length > 0 && u.every((x) => x.classList.contains('is-down')); }));
        check(ending.filter(Boolean).length === 1, `at its end, one side of the fight should be down (${JSON.stringify(ending)})`);
        await shot('farm-fight-ended');
        await page.waitForFunction(() => window.__fights.length >= 2, null, { timeout: 45000 }).catch(() => check(false, 'the board should take up the next fight after the one it showed'));
        const fights = await page.evaluate(() => window.__fights);
        check(fights.every((x) => !x.cut), `no fight on the Farm's board should be cut short (${JSON.stringify(fights)})`);
        await leave();
        await shot('world-farming');
        check(await page.locator('.mini--mine').count() >= 1 && await page.locator('.mini--foe').count() >= 1, 'with the Farm on, the squad should be seen sparring in the training ring');
        const wonText = `${f.wins} ${f.wins === 1 ? 'game' : 'games'} won in stage 1`;
        check((await page.locator('.place[data-place="farm"]').getAttribute('aria-label')).includes(wonText), `the ring should know "${wonText}" (${await page.locator('.place[data-place="farm"]').getAttribute('aria-label')})`);
        const mark = await page.evaluate(() => { const el = document.querySelector('.place-label[data-place="farm"]'); const img = el.querySelector('img'); const b = el.querySelector('.strip').getBoundingClientRect(); return { src: img.getAttribute('src'), text: el.innerText.trim(), w: b.width, h: b.height, moves: getComputedStyle(img).animationName, k: Number(getComputedStyle(document.querySelector('.world')).getPropertyValue('--k')) }; });
        check(/mark-fight\.png$/.test(mark.src) && mark.text === '' && mark.moves === 'strip-run', `a running Farm should show swords meeting, and no words (${JSON.stringify(mark)})`);
        check(mark.w > 20 && mark.h > 20, `and the mark should be large enough to see (${mark.w}x${mark.h})`);
    }

    // ---- five hours away
    const coins0 = await dg('__dg.store.save.coins');
    const xpAway0 = await dg('Object.values(__dg.store.save.cards).reduce((a, c) => a + c.xp, 0)');
    await dg('(async () => { await __dg.store.sync(); __dg.shiftClock(5 * 3600 * 1000); await __dg.store.sync(); })()');
    await page.waitForSelector('.away');
    await shot('away');
    await click('Collect');
    const coins1 = await dg('__dg.store.save.coins');
    check(coins1 > coins0, 'five hours of Farm while away should pay coins');
    check(await dg('Object.values(__dg.store.save.cards).reduce((a, c) => a + c.xp, 0)') > xpAway0, 'and XP');
    note(`away: coins ${coins0} -> ${coins1}`);

    // ---- the shop: nothing but each pack's picture, its name, and its price on the button
    await visit('shop');
    await shot('shop');
    check(await page.locator('.offer').count() === 2, 'the shop should sell two kinds of pack');
    const offers = await page.evaluate(() => [...document.querySelectorAll('.offer')].map((el) => ({ pack: el.dataset.pack, text: el.innerText.replace(/\s+/g, ' ').trim(), off: el.querySelector('.offer-buy').disabled })));
    // (what is read off the screen is in capitals where the page draws it so)
    check(JSON.stringify(offers.map((o) => [o.pack, o.text.toUpperCase()])) === JSON.stringify([['starter', 'STARTER PACK 150'], ['beginner', 'BEGINNER PACK 200']]), `an offer should be a name and a price and nothing else (${JSON.stringify(offers)})`);
    check((await page.locator('.screen.shop').innerText()).replace(/\s+/g, ' ').trim().toUpperCase() === 'STARTER PACK 150 BEGINNER PACK 200', `and the shop should say nothing else (${JSON.stringify(await page.locator('.screen.shop').innerText())})`);
    // a press on the pack's picture shows what is in it
    await page.locator('.offer[data-pack="beginner"] .offer-pack').click();
    await page.waitForSelector('.odds');
    const odds = (await page.locator('.odds-list').innerText()).replace(/\s+/g, ' ').trim();
    check(odds === 'Basic 60% Uncommon 30% Rare 10% Junk 4% one extra card', `the Beginner Pack's sheet should give its odds (${odds})`);
    await shot('shop-odds');
    await click('Close');
    const buy = page.locator('.offer[data-pack="starter"] .offer-buy');
    check(await buy.isEnabled(), 'five hours of coins should be enough for a Starter Pack');
    if (await buy.isEnabled()) {
        const packs0 = await dg('__dg.store.save.packs.starter');
        await buy.click();
        await shot('shop-bought');
        check(await dg('__dg.store.save.coins') === coins1 - 150, 'buying a pack should cost its price');
        check(await dg('__dg.store.save.packs.starter') === packs0 + 1, 'and add a Starter Pack');
        check(await page.locator('.shop .held-pack').count() === 0 && await page.locator('.shop').getByRole('button', { name: 'Open' }).count() === 0, 'a pack bought should not lie in the shop: it goes to the chest');
        await leave();
        check(/pack is waiting in the chest/i.test(await page.locator('.world-hint').innerText()), 'the hint should say that a pack is waiting');
    }
    // ---- the Beginner Pack: too dear at first; after more Farm it is bought, and holds nothing Common
    await visit('shop');
    if (await dg('__dg.store.save.coins') < 200) check(await page.locator('.offer[data-pack="beginner"] .offer-buy').isDisabled(), 'a pack the coins do not pay for cannot be bought');
    await dg('(async () => { await __dg.store.sync(); __dg.shiftClock(8 * 3600 * 1000); await __dg.store.sync(); })()');
    await page.waitForSelector('.away');
    await click('Collect');
    const rich = await dg('__dg.store.save.coins');
    const dear = page.locator('.offer[data-pack="beginner"] .offer-buy');
    check(rich >= 200 && await dear.isEnabled(), `eight more hours of Farm should pay for a Beginner Pack (${rich} coins)`);
    if (await dear.isEnabled()) {
        await dear.click();
        check(await dg('__dg.store.save.coins') === rich - 200 && await dg('__dg.store.save.packs.beginner') === 1, 'a Beginner Pack should cost 200 coins');
        await toastGone().catch(() => {});
        // what was bought lies in the chest, under Items, with a count on each kind of pack
        await leave();
        await visit('chest');
        await tab('Items');
        await page.waitForSelector('.items .held-pack');
        const lying = await page.evaluate(() => [...document.querySelectorAll('.items .held-pack')].map((b) => `${b.dataset.pack} ${b.querySelector('.held-n').textContent}`));
        const packsNow = await dg('__dg.store.save.packs');
        check(lying.join() === ['starter', 'beginner', 'mutated', 'mutated_beginner'].filter((id) => packsNow[id] > 0).map((id) => `${id} x${packsNow[id]}`).join(), `Items should show every pack held with its count (${lying.join(', ')})`);
        check(await page.locator('.chest .panel--call').count() === 0, 'the Items tab needs no second "a pack is waiting" above it');
        // a golden and a rainbow card beside a plain one of the same rolls: drawn here to look at, never put in the save
        const looks = await page.evaluate(async () => {
            const { cardEl } = await import('./js/ui/card.js');
            const row = document.createElement('div');
            row.className = 'grid';
            row.id = 'variations';
            const card = (m) => ({ id: 'ember_fox', n: 9000, q: { damage: 50, health: 50 }, xp: 0, at: 0, ...(m ? { m } : {}) });
            row.append(cardEl(card()), cardEl(card('gold')), cardEl(card('rainbow')));
            document.querySelector('.items').append(row);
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
        const [plain, gold, rainbow] = looks;
        check(plain.layers === 0 && gold.layers === 2 && rainbow.layers === 2 && gold.blend === 'color', `a golden and a rainbow card should each have two layers of colour, a plain card none (${JSON.stringify(looks.map((l) => [l.m, l.layers, l.blend]))})`);
        check(gold.stats.every((n, i) => n === Math.floor(plain.stats[i] * 1.25)) && rainbow.stats.every((n, i) => n === Math.floor(plain.stats[i] * 1.5)), `golden stats should be 1.25 times and rainbow 1.5 times the plain card's (${JSON.stringify(looks.map((l) => l.stats))})`);
        check(gold.shine === 1 && gold.sparks === 4 && gold.moves === 'none', 'a golden card should have its band of light and sparkles, and colours that stay as they are');
        check(rainbow.moves === 'card-hue' && rainbow.shine === 0 && rainbow.sparks === 0, `a rainbow card's colours should turn in place, with nothing crossing it (${rainbow.moves})`);
        check(/^Golden Ember Fox/.test(gold.label) && /^Rainbow Ember Fox/.test(rainbow.label) && /^Ember Fox/.test(plain.label), 'a variation should say so in its label');
        await page.evaluate(() => document.getElementById('variations').remove());
        await page.locator('.held-pack[data-pack="beginner"]').click();
        await page.waitForSelector('.pack-open');
        const before = await dg('Object.keys(__dg.store.save.cards)');
        await page.locator('.pack-open').click();
        await page.waitForSelector('.opening-cards .card--back');
        await click('Turn all over');
        await page.waitForFunction(() => !document.querySelector('.opening-cards .card--back'), null, { timeout: 5000 });
        await page.waitForTimeout(300);
        const got = await page.evaluate(async (had) => {
            const { CARDS } = await import('./js/data/cards.js');
            return Object.keys(window.__dg.store.save.cards).filter((uid) => !had.includes(uid)).map((uid) => { const d = CARDS[window.__dg.store.save.cards[uid].id]; return { name: d.name, kind: d.kind, rarity: d.rarity }; });
        }, before);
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
    }

    // ---- the campfire: the world map, with the Outpost and three places still to come
    await visit('map');
    await page.waitForSelector('.map-land img');
    await page.waitForTimeout(200);
    const heroAtFire = await page.evaluate(() => ({ flipped: !!document.querySelector('.actor--me .actor-clip.is-flipped'), hero: window.__dg.world.hero }));
    check(heroAtFire.flipped, 'at the campfire the hero should stand beside it and look at it');
    const mapPlaces = await page.evaluate(() => [...document.querySelectorAll('.map-place')].map((el) => { const b = el.getBoundingClientRect(); return { id: el.dataset.place, soon: el.classList.contains('is-soon'), here: el.classList.contains('is-here'), in: b.left >= 0 && b.right <= innerWidth && b.top >= 0 && b.bottom <= innerHeight, w: b.width }; }));
    check(JSON.stringify(mapPlaces.map((p) => [p.id, p.here, p.soon])) === JSON.stringify([['outpost', true, false], ['pond', false, true], ['plaza', false, false], ['neighborhood', false, true]]), `the map should show the Outpost, the Plaza to go to, and two places as coming soon (${JSON.stringify(mapPlaces)})`);
    check(mapPlaces.every((p) => p.in && p.w >= 30), `every place of the map should be on screen and large enough to press (${JSON.stringify(mapPlaces)})`);
    const mapLabels = await page.evaluate(() => [...document.querySelectorAll('.map-label')].map((el) => { const b = el.getBoundingClientRect(); return { text: el.innerText.replace(/\s+/g, ' ').trim(), l: b.left, t: b.top, r: b.right, b: b.bottom }; }));
    check(JSON.stringify(mapLabels.map((l) => l.text.toUpperCase())) === JSON.stringify(['OUTPOST YOU ARE HERE', 'FISHING POND COMING SOON', 'PLAZA GO THERE', 'NEIGHBORHOOD COMING SOON']), `each place of the map should have its name plate (${JSON.stringify(mapLabels.map((l) => l.text))})`);
    const mapClash = mapLabels.flatMap((a, i) => mapLabels.slice(i + 1).filter((b) => a.l < b.r && b.l < a.r && a.t < b.b && b.t < a.b).map((b) => `${a.text}/${b.text}`));
    check(!mapClash.length, `the map's name plates should not cover each other (${mapClash.join(', ')})`);
    check(mapLabels.every((l) => l.l >= 0 && l.r <= SIZES[name].width), `and should be whole on screen (${JSON.stringify(mapLabels.filter((l) => l.l < 0 || l.r > SIZES[name].width).map((l) => l.text))})`);
    check(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'the map should not make the page wider than the screen');
    await shot('world-map');
    await toastGone().catch(() => {});
    await page.locator('.map-place[data-place="pond"]').click();
    await page.getByText('Fishing Pond: coming soon.').waitFor({ timeout: 3000 }).catch(() => check(false, 'a place that is not there yet should say so when pressed'));
    check(await page.locator('.placepanel[data-place="map"]').isVisible(), 'and the map should stay open');
    await page.locator('.map-place[data-place="outpost"]').click();
    await page.waitForSelector('.placewrap', { state: 'hidden', timeout: 3000 }).catch(() => check(false, 'a press on the Outpost should go back to it'));
    check(/World map/i.test(await page.locator('.place[data-place="map"]').getAttribute('aria-label')), 'the campfire should say what it opens');

    // ---- the Plaza: gone to by the map; four places still to come, and in winter the tree with the advent calendar
    await visit('map');
    await page.locator('.map-place[data-place="plaza"]').click();
    await page.waitForSelector('.world-ground[src*="assets/plaza/"]', { timeout: 4000 }).catch(() => check(false, 'a press on the Plaza should take the player there'));
    await page.waitForSelector('.placewrap', { state: 'hidden', timeout: 3000 }).catch(() => check(false, 'and the map should close'));
    const season = await page.evaluate(async () => (await import('./js/data/tuning.js')).T.season);
    const plazaPlaces = await page.evaluate(() => [...document.querySelectorAll('.place')].map((el) => el.dataset.place).sort());
    check(plazaPlaces.join() === ['library', 'map', 'market', 'ranks', 'sell', ...(season === 'winter' ? ['advent'] : [])].sort().join(), `the Plaza should have its places (${plazaPlaces.join(', ')})`);
    check(await dg('__dg.ui.scene') === 'plaza' && await page.locator('.world').count() === 1, 'there should be one world on the page, the Plaza');
    const plazaBroken = await page.evaluate(() => [...document.querySelectorAll('.world img')].filter((img) => img.complete && !img.naturalWidth).map((img) => img.getAttribute('src')));
    check(!plazaBroken.length, `every picture of the Plaza should load (${plazaBroken.join(', ')})`);
    check(await page.locator('.world-ground').getAttribute('src') === `assets/plaza/${season === 'winter' ? 'ground-winter' : 'ground'}.png`, 'the ground should be the season\'s');
    check((await page.locator('.worldview').evaluate((el) => getComputedStyle(el).backgroundImage)).includes(`assets/plaza/tile${season === 'winter' ? '-winter' : ''}.png`), 'and so should the forest round the Plaza');
    const plates = await page.evaluate(() => [...document.querySelectorAll('.world .place-label:not(.is-bare)')].filter((el) => getComputedStyle(el).display !== 'none').map((el) => { const b = el.getBoundingClientRect(); return { text: el.innerText.replace(/\s+/g, ' ').trim(), l: b.left, t: b.top, r: b.right, b: b.bottom }; }));
    check(plates.map((p) => p.text.toLowerCase()).sort().join(' | ') === ['leaderboards coming soon', 'library coming soon', 'market coming soon', 'sell shop coming soon'].join(' | '), `in the Plaza only the places that are not open yet should have a plate (${plates.map((p) => p.text).join(' | ')})`);
    const plateClash = plates.flatMap((a, i) => plates.slice(i + 1).filter((b) => a.l < b.r && b.l < a.r && a.t < b.b && b.t < a.b).map((b) => `${a.text}/${b.text}`));
    check(!plateClash.length, `the Plaza's name plates should not cover each other (${plateClash.join(', ')})`);
    // the Plaza is larger than a phone's screen: the view goes with the character
    const scale = await page.evaluate(() => Number(getComputedStyle(document.querySelector('.world')).getPropertyValue('--k')));
    check(scale >= 3, `the Plaza should be drawn as large as the outpost (${scale} screen pixels to one)`);
    await page.waitForTimeout(300);
    await shot('plaza');
    const seen = async () => page.evaluate(() => { const b = document.querySelector('.actor--me').getBoundingClientRect(); const v = document.querySelector('.worldview').getBoundingClientRect(); return b.left >= v.left && b.right <= v.right && b.top >= v.top && b.bottom <= v.bottom; });
    check(await seen(), 'the character should be on screen where it arrives');
    await toastGone().catch(() => {});
    await dg('__dg.world.visit("library")');
    await page.getByText('Library: coming soon.').waitFor({ timeout: 6000 }).catch(() => check(false, 'a place of the Plaza that is not built should say so when walked to'));
    check(await page.locator('.placewrap').isHidden(), 'and should open no menu');
    check(await seen(), 'the view should have gone with the character to the Library');
    await shot('plaza-library');
    const go = async (place) => { await leave(); await dg(`__dg.world.visit("${place}")`); await page.waitForSelector(`.placepanel[data-place="${place}"]`); };
    if (season === 'winter') {
        await go('advent');
        const doorsNow = () => page.evaluate(() => Object.fromEntries(['open', 'ready', 'today', 'shut'].map((s) => [s, document.querySelectorAll(`.door--${s}`).length])));
        const doors = await doorsNow();
        const today = await page.evaluate(async () => (await import('./js/game/advent.js')).adventDay(new Date(window.__dg.now()).toISOString().slice(0, 10)));
        if (!today) {
            check(/closed/i.test(await page.locator('.advent').innerText()), 'outside its days the advent calendar should say it is closed');
        } else {
            check(doors.open + doors.ready + doors.shut === 24 && doors.today === 1 && doors.ready === today.day, `the calendar should have 24 presents, and every day up to today ready to open (${JSON.stringify(doors)})`);
            check(await page.locator('.advent').getByRole('button', { name: /^Open door/ }).count() === 0 && await page.locator('.advent .calendar').count() === 0, 'there should be no button under the calendar and no board inside the menu');
            const frame = await page.evaluate(() => { const p = document.querySelector('.placepanel'); const g = document.querySelector('.doors').getBoundingClientRect(); const b = document.querySelector('.placebody').getBoundingClientRect(); return { border: getComputedStyle(p).borderTopColor, share: g.width / b.width, gift: document.querySelector('.door-gift').getBoundingClientRect().width }; });
            check(frame.border === 'rgb(138, 44, 44)', `the calendar's menu should have its own frame, not the wooden one (${frame.border})`);
            check(frame.share > 0.85 && frame.gift >= 48, `the presents should use the whole menu (${JSON.stringify(frame)})`);
            await shot('advent');
            const held0 = await dg('Object.values(__dg.store.save.packs).reduce((a, b) => a + b, 0)');
            await page.locator('.door--today').click();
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
    // back to the outpost by the Plaza's signpost
    await go('map');
    check(await page.locator('.map-place.is-here').getAttribute('data-place') === 'plaza', 'on the map the Plaza should be where the player is');
    await page.locator('.map-place[data-place="outpost"]').click();
    await page.waitForSelector('.world-ground[src="assets/world/ground.png"]', { timeout: 4000 }).catch(() => check(false, 'a press on the Outpost should take the player back'));
    await page.waitForSelector('.placewrap', { state: 'hidden', timeout: 3000 }).catch(() => {});
    check(await dg('__dg.ui.scene') === 'outpost' && await page.locator('.place[data-place="chest"]').count() === 1 && await page.locator('.world').count() === 1, 'and the outpost should be whole again');
    await dg('__dg.store.sync()');

    // ---- settings (the gear), and the game surviving a reload
    await leave();
    await click('Settings');
    await page.waitForSelector('.placepanel[data-place="settings"]');
    await shot('settings');
    const snapshot = await dg('JSON.stringify([__dg.store.save.coins, Object.keys(__dg.store.save.cards).sort(), __dg.store.save.progress])');
    await dg('__dg.store.sync()');
    await page.reload({ waitUntil: 'load' });
    await page.waitForSelector('.worldview');
    check(await dg('JSON.stringify([__dg.store.save.coins, Object.keys(__dg.store.save.cards).sort(), __dg.store.save.progress])') === snapshot, 'the game should survive a reload');
    check(await page.locator('.placepanel[data-place="settings"]').count() === 1, 'a reload should come back to the menu that was open');
    await shot('after-reload');

    // ---- a perfect card (made by hand) gets its mark
    await page.evaluate(async () => {
        const state = JSON.parse(localStorage.getItem('dreamgravity.fakecloud'));
        const save = state.db.saves[state.user.id].data;
        const card = save.cards[save.squad[0].c];
        for (const key of Object.keys(card.q)) card.q[key] = 100;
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

    if (problems.length) { failed = true; console.log(`  [${name}] PAGE PROBLEMS:\n    ${problems.join('\n    ')}`); }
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
    await page.evaluate(() => {
        const state = JSON.parse(localStorage.getItem('dreamgravity.fakecloud'));
        for (const id of ['ember_fox', 'fire_salamander', 'cinder_moth', 'fire_ant', 'lava_toad', 'sun_lion', 'river_otter', 'reef_crab', 'snapping_turtle', 'pond_frog', 'pike', 'tide_orca', 'wild_boar', 'stag_beetle', 'burrow_mole', 'badger', 'hedgehog', 'moss_bear', 'gale_hawk', 'storm_owl', 'dragonfly', 'dusk_bat', 'cloud_swift', 'thunder_eagle']) state.db.serials[id] = 100;
        localStorage.setItem('dreamgravity.fakecloud', JSON.stringify(state));
    });
    // no connection: a pack cannot be opened, and nothing is lost
    await visit('chest');
    await page.evaluate(() => { window.__dgOffline = true; });
    await click('Open'); await page.locator('.pack-open').click();
    await page.getByText(/That needs the server/).waitFor();
    check(await dg('Object.keys(__dg.store.save.cards).length') === 0 && await dg('__dg.store.save.packs.starter') === 1, 'without a connection a pack should stay unopened');
    await page.evaluate(() => { window.__dgOffline = false; });
    // A server that was not deployed again after the page changed (or the other way round). It plays what
    // it is sent, by its own rules, and answers in a form the page cannot read. So: what was on its way
    // when that was found out is not sent twice, nothing more is sent, and the page says what is going on.
    await page.getByText(/That needs the server/).waitFor({ state: 'detached', timeout: 8000 });
    await dg('__dg.store.sync()');
    const serverSave = async () => { const state = await fake(); return state.db.saves[state.user.id].data; };
    await page.evaluate(() => {
        const state = JSON.parse(localStorage.getItem('dreamgravity.fakecloud'));
        state.db.saves[state.user.id].data.coins = 450;
        localStorage.setItem('dreamgravity.fakecloud', JSON.stringify(state));
    });
    await dg('__dg.store.sync()');
    await page.evaluate(() => { window.__dgOldServer = true; });
    check((await dg('__dg.store.dispatch({ type: "buyPack", pack: "starter" })')).error === undefined, 'a move made before the page knows about the other version is played at once, as always');
    check(await dg('__dg.store.sync()') === false, 'the answer of a server on another version should not be taken');
    check((await serverSave()).coins === 300 && (await serverSave()).packs.starter === 2, 'the server has played the move that was on its way');
    check(await page.locator('.net').innerText() === 'updating' && await page.locator('.net').isVisible(), 'a server on another version should show as "updating" in the top bar, not as "offline"');
    await dg('__dg.store.sync()');
    await dg('__dg.store.sync()');
    check((await serverSave()).coins === 300 && (await serverSave()).packs.starter === 2, 'and that move should not be sent to it a second time');
    check(/being updated/.test((await dg('__dg.store.dispatch({ type: "buyPack", pack: "starter" })')).error || ''), 'while the versions differ a move should be refused with the reason');
    await click('Open'); await page.locator('.pack-open').click();
    await page.getByText(/being updated: this page and the server are on different versions/).waitFor();
    check((await serverSave()).packs.starter === 2 && Object.keys((await serverSave()).cards).length === 0, 'and nothing more should reach the server: the pack stays unopened there');
    await page.evaluate(() => { window.__dgOldServer = false; });
    check(await dg('__dg.store.sync()') === true && await page.locator('.net').isHidden(), 'once the versions agree the mark should go');
    check(await dg('__dg.store.save.coins') === 300 && await dg('__dg.store.save.packs.starter') === 2, 'and the page should show the game as the server has it');
    await page.getByText(/being updated/).waitFor({ state: 'detached', timeout: 8000 });
    // the other way round: the server was brought up to date while this page stayed open. Only loading
    // the page again helps, so that is what it says
    await page.evaluate(() => { window.__dgNewServer = true; });
    check(await dg('__dg.store.sync()') === false && await page.locator('.net').innerText() === 'reload', 'a page from before an update should say "reload" in the top bar');
    await click('Open'); await page.locator('.pack-open').click();
    await page.getByText('The game was updated. Reload this page to play on.').waitFor();
    check((await serverSave()).packs.starter === 2 && Object.keys((await serverSave()).cards).length === 0, 'and it should not open a pack it could not show');
    await page.evaluate(() => { window.__dgNewServer = false; });
    check(await dg('__dg.store.sync()') === true && await page.locator('.net').isHidden(), 'the mark should go when the versions agree again');
    await page.getByText(/The game was updated/).waitFor({ state: 'detached', timeout: 8000 });
    await click('Open'); await page.locator('.pack-open').click(); await click('Turn all over'); await page.waitForTimeout(700); await click('Done');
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
    const direct = await page.evaluate(async () => (await window.__dg.store.request([{ type: 'buyPack', pack: 'starter' }, { type: 'buyPack', pack: 'starter' }, { type: 'buyPack', pack: 'starter' }])).map((r) => r.error || 'ok'));
    check(direct.includes('ok') && /more coins/.test(direct.at(-1)), `the server should sell only what the coins pay for (${direct.join(' | ')})`);

    // a guest adds an email: same player, same game
    await settings();
    await shoot(page, 'server-01-guest');
    await page.locator('.field[type="email"]').fill('friend@example.com');
    await click('Send me a link');
    await page.waitForSelector('.worldview');
    await page.getByText(/Signed in as friend@example.com/).waitFor();
    await shoot(page, 'server-02-signed-in');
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
    await page.locator('.confirm').getByRole('button', { name: 'Sign in', exact: true }).click();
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
    check(await ana.page.locator('.actor--other').count() === 1 && await ana.page.locator('.actor').count() === 2, 'the other player should be drawn once');
    check((await ana.others())[0].key === ben.key && /^[0-9a-f]{8}$/.test(ben.key) && ben.key !== ana.key, `players should be known by a short key of their own (${ana.key}, ${ben.key})`);
    check(await seesAt(ana, ben.key, spots.spawn) && await seesAt(ben, ana.key, spots.spawn), 'a player who has just arrived should stand where players arrive');
    await shoot(ana.page, 'lobby-01-two-here');

    // ---- walking: one message, and the other player's screen plays the walk
    const goes = await said('go');
    await ben.visit('forge');
    check(await seesAt(ana, ben.key, spots.forge), `a player who walks to the forge should be seen standing at it (${JSON.stringify((await ana.others())[0])})`);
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
    await ana.visit('book');
    check(await afkOn(ben, false) && await seesAt(ben, ana.key, spots.book), 'a player who is back and walks should be seen awake and walking');
    check(await said('go') - walks === 1, 'with one message for the walk, as always');
    await ana.leave();

    // ---- a name and a cloak: chosen in Settings, checked by the server, seen by the others
    await ben.click('Settings');
    await ben.page.waitForSelector('.placepanel[data-place="settings"]');
    check(/1 other player/.test(await ben.page.locator('.lobby-note').innerText()), 'Settings should say how many other players are here');
    const first = await ben.page.getByLabel('Your name').inputValue();
    await ben.page.getByLabel('Your name').fill('<b>Ben</b>');
    await ben.click('Save');
    await ben.page.getByText(/A name is made of letters/).waitFor();
    check(await ben.page.evaluate(() => window.__dg.store.save.profile) === undefined, 'a name that cannot be shown should be refused');
    await ben.page.getByLabel('Your name').fill('  Zoë   B ');
    await ben.click('Save');
    await ben.page.locator('.cloak[data-look="gold"]').click();
    await ben.page.waitForSelector('.cloak.is-on[data-look="gold"]');
    await ben.page.waitForTimeout(250);
    await shoot(ben.page, 'lobby-03-settings');
    check(await ben.page.getByLabel('Your name').inputValue() === 'Zoë B' && first !== 'Zoë B', 'the name field should show the new name, tidied');
    check(await ana.page.waitForFunction(() => { const p = window.__dg.world.players[0]; return p && p.name === 'Zoë B' && p.look === 'gold'; }, null, { timeout: 8000 }).then(() => true, () => false),
        `the others should see the new name and cloak (${JSON.stringify((await ana.others())[0])})`);
    check(await ana.page.locator('.nametag--other .nametag-name').innerText() === 'Zoë B' && /hero-gold\.png$/.test(await ana.page.locator('.actor--other .actor-sheet').getAttribute('src')), 'on screen too: the name over the head, and the gold cloak');
    check(/hero-gold\.png$/.test(await ben.page.locator('.actor--me .actor-sheet').getAttribute('src')), 'the player\'s own character should wear the new cloak');
    await ben.page.waitForFunction(() => window.__dg.store.online && JSON.parse(localStorage.getItem('dreamgravity.fakecloud')).db.saves['guest-1'].data.profile?.name === 'Zoë B', null, { timeout: 5000 })
        .catch(() => check(false, 'the server should keep the name'));
    await ben.leave();

    // ---- a big moment: a pack opened shows over the head on the other screen
    await ben.page.waitForSelector('.toast', { state: 'detached', timeout: 8000 });
    await ana.visit('chest');
    await ana.click('Open');
    await ana.page.locator('.pack-open').click();
    await ben.page.waitForSelector('.nametag--other .nametag-said:not([hidden]) img', { timeout: 6000 }).catch(() => check(false, 'a pack opened by one player should show over their head for the others'));
    check(/icon\/(pack|star)\.png$/.test(await ben.page.locator('.nametag--other .nametag-said img').getAttribute('src').catch(() => '')), 'and it should be the picture of a pack (or a star for a perfect card)');
    await ben.page.waitForTimeout(350);
    await shoot(ben.page, 'lobby-04-pack-opened');
    await ana.click('Turn all over');
    await ana.page.waitForTimeout(700);
    await ana.click('Done');
    await ben.page.waitForSelector('.nametag--other .nametag-said', { state: 'hidden', timeout: 8000 }).catch(() => check(false, 'the picture over the head should go away again'));

    // ---- a third player arrives late: one answer tells them where everybody really is
    const answers = await said('all');
    const cho = await join('cho', SIZES.phone);
    check(await sees(cho, 2) && await sees(ana, 2) && await sees(ben, 2), 'a third player should see the two who were here, and be seen by them');
    check(await seesAt(cho, ana.key, spots.chest), `the newcomer should see a player at the chest who walked there before they came (${JSON.stringify(await cho.others())})`);
    check(await seesAt(cho, ben.key, spots.forge), 'and the other one at the forge');
    const told = await said('all') - answers;
    check(told >= 1 && told <= 2, `the newcomer should be answered once, not by everybody (${told} answers)`);
    check(await cho.page.locator('.world-crowd').innerText() === '3 here', 'the count should say three are here');
    check((await cho.others()).some((p) => p.name === 'Zoë B' && p.look === 'gold'), 'the newcomer should see the chosen name and cloak');
    await cho.page.waitForTimeout(300);
    await shoot(cho.page, 'lobby-05-three-here');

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

    // ---- leaving: closing the game takes the player out of the others' outpost, on screen or not
    await ben.context.close();
    check(await sees(ana, 2), 'a player who closes the game should vanish from the others\' outpost');
    await cho.context.close();
    check(await sees(ana, 1) && (await ana.others())[0].key === deeKey, 'and so should one whose game was out of sight when it was closed');
    await dee.context.close();
    check(await sees(ana, 0) && await ana.page.locator('.world-crowd').isHidden() && await ana.page.locator('.actor').count() === 1, 'and the last one should be alone again');

    // ---- what went over the wire: nothing the real server would punish, and nothing but what is drawn
    const end = await stats();
    check(!end.broken.length, `the channel's limits should be kept (${end.broken.join('; ')})`);
    const records = end.log.map((line) => JSON.parse(line)).filter((m) => m.track).map((m) => Object.keys(m.track).sort().join());
    check(records.length >= 4 && records.every((keys) => keys === 'look,n,name,x,y' || keys === 'look,n,name,x,y,z'), `a presence record should hold a name, a cloak, a place and whether the player is away, nothing else (${[...new Set(records)].join(' | ')})`);
    check(records.includes('look,n,name,x,y,z'), 'and a player who was away should have said so in it');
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
