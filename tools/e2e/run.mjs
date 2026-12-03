// Browser walk-through: takes a brand-new player through the whole game, walking the outpost from
// place to place, and saves a screenshot of every step to build/shots/. Fails on any console error,
// failed request or uncaught exception.
//   DG_NODE_MODULES=<folder with playwright-core and @sparticuz/chromium> node tools/e2e/run.mjs [phone|desktop|server|lobby]
import { existsSync, readdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { launchBrowser, openPage, shoot, ROOT, SHOTS } from './browser.mjs';
import { startServer } from './serve.mjs';

const SIZES = { phone: { width: 390, height: 844, scale: 2 }, desktop: { width: 1280, height: 800, scale: 1 } };
const which = ['server', 'lobby'].includes(process.argv[2]) ? [] : process.argv[2] ? [process.argv[2]] : ['phone', 'desktop'];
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

    // ---- the world: seven places, a hint for the new player, and a hero that walks
    check(await page.locator('.place').count() === 7, 'the outpost should have seven places');
    check(await page.locator('.actor').count() === 1, 'the hero should be standing in the outpost');
    check(/chest/i.test(await page.locator('.world-hint').innerText()), 'a new player should be pointed to the chest');
    check(/^v\d+\.\d+\.\d+$/.test(await page.locator('.version').innerText()), 'the version should show in the top bar');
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
    check(/Stage 1 · Hunt/.test(await page.locator('.place-label[data-place="cave"]').innerText()), 'the cave\'s name plate should say the Daily Hunt is open');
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
    check(await page.locator('.grid .card').count() === 24, 'the book should hold the 24 creatures');
    await page.locator('.grid button.card').first().click();
    await shot('book-detail');
    await click('Close');
    await visit('forge');
    await shot('forge');
    check(await page.locator('.grid .card').count() === 28, 'the forge should hold the 28 equipment and blessings');
    // the cards of the book and the forge are a size smaller than the cards in the chest, and more than one fits a row
    const small = await page.evaluate(() => { const cards = [...document.querySelectorAll('.index .grid .card')]; return { w: cards[0].getBoundingClientRect().width, perRow: new Set(cards.map((c) => Math.round(c.getBoundingClientRect().left))).size }; });
    check(small.w < chestCard && small.perRow >= 2, `the forge's cards should be smaller than the chest's (${small.w} against ${chestCard}) and stand side by side (${small.perRow} a row)`);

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
        check(/min/.test(await page.locator('.place-label[data-place="trips"]').innerText()), 'the signpost should show the time left');
        await dg('(async () => { await __dg.store.sync(); __dg.shiftClock(31 * 60 * 1000); await __dg.store.sync(); })()');
        await page.waitForFunction(() => /Back/.test(document.querySelector('.place-label[data-place="trips"]').innerText));
        check(await page.locator('.place-label[data-place="trips"].is-alert').count() === 1, 'the signpost should wave when an expedition is back');
        await visit('trips');
        await click('Collect');
        await page.waitForTimeout(400);
        await shot('trips-loot');
        check(await dg('Object.keys(__dg.store.save.cards).length') === cardsOut + 2, 'two creatures should bring back two items');
        await click('Done');
        await visit('chest');
        await tab('Squad');
        await click('Best squad');
        await shot('squad-geared');
        await page.locator('.part:not(.is-empty).part--e .part-main, .part:not(.is-empty).part--b .part-main').first().click();
        await shot('squad-pick-item');
        check(await page.locator('.pick-row .pick-where').count() >= 1, 'the picker should mark the item that is in use');
        await click('Close');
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
        await shot('farm');
        await click('Start');
        // the fight on the board should be moving straight away, not only from the second fight on
        await page.waitForSelector('.farm-arena .board');
        const log0 = await page.locator('.farm-arena .board-log').innerText();
        await page.waitForFunction((was) => document.querySelector('.farm-arena .board-log')?.innerText !== was, log0, { timeout: 8000 }).catch(() => check(false, 'the Farm board should start playing the fight as soon as the Farm starts'));
        const xp0 = await dg('Object.values(__dg.store.save.cards).reduce((a, c) => a + c.xp, 0)');
        await dg('(async () => { await __dg.store.sync(); __dg.shiftClock(90 * 1000); await __dg.store.sync(); })()');
        await page.waitForTimeout(1500);
        await shot('farm-running');
        const f = await dg('__dg.store.save.farm');
        check(f.wins + f.losses >= 1, 'the Farm should have fought at least once');
        const xp1 = await dg('Object.values(__dg.store.save.cards).reduce((a, c) => a + c.xp, 0)');
        check(f.wins === 0 || xp1 > xp0, 'a Farm win should give XP');
        note(`farm: ${f.wins} won, ${f.losses} lost, XP ${xp0} -> ${xp1}`);
        await leave();
        await shot('world-farming');
        check(await page.locator('.mini--mine').count() >= 1 && await page.locator('.mini--foe').count() >= 1, 'with the Farm on, the squad should be seen sparring in the training ring');
        check(/On, stage 1/.test(await page.locator('.place-label[data-place="farm"]').innerText()), 'the ring\'s name plate should say the Farm is on');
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

    // ---- the shop
    await visit('shop');
    await shot('shop');
    check(await page.locator('.offer').count() === 1, 'the shop should sell one kind of pack');
    const buy = page.getByRole('button', { name: 'Buy', exact: true });
    check(await buy.count() === 1, 'five hours of coins should be enough for a pack');
    if (await buy.count()) {
        const packs0 = await dg('__dg.store.save.packs.starter');
        await buy.first().click();
        await shot('shop-bought');
        check(await dg('__dg.store.save.coins') < coins1, 'buying a pack should cost coins');
        check(await dg('__dg.store.save.packs.starter') === packs0 + 1, 'and add a Starter Pack');
        await leave();
        check(await page.locator('.place-label[data-place="chest"].is-alert').count() === 1, 'the chest should wave while a pack is waiting');
    }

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
        await p.page.waitForFunction(() => window.__dg.lobby.status.state === 'on');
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
    await shoot(ben.page, 'lobby-02-settings');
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
    await shoot(ben.page, 'lobby-03-pack-opened');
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
    await shoot(cho.page, 'lobby-04-three-here');

    // ---- leaving: closing the game takes the player out of the others' outpost
    await ben.context.close();
    check(await sees(ana, 1) && await sees(cho, 1), 'a player who closes the game should vanish from the others\' outpost');
    await cho.context.close();
    check(await sees(ana, 0) && await ana.page.locator('.world-crowd').isHidden() && await ana.page.locator('.actor').count() === 1, 'and the last one should be alone again');

    // ---- what went over the wire: nothing the real server would punish, and nothing but what is drawn
    const end = await stats();
    check(!end.broken.length, `the channel's limits should be kept (${end.broken.join('; ')})`);
    const records = end.log.map((line) => JSON.parse(line)).filter((m) => m.track).map((m) => Object.keys(m.track).sort().join());
    check(records.length >= 4 && records.every((keys) => keys === 'look,n,name,x,y'), `a presence record should hold a name, a cloak and a place, nothing else (${[...new Set(records)].join(' | ')})`);
    check(!end.log.some((line) => /guest-|@/.test(line)), 'no account id or email should ever be said on the channel');
    console.log(`  [lobby] said in all: ${JSON.stringify(end.said)}, ${end.tracks} presence records, ${end.joins} joins`);
    const problems = players.flatMap((p) => p.problems.map((text) => `${p.who}: ${text}`));
    if (problems.length) { failed = true; console.log(`  [lobby] PAGE PROBLEMS:\n    ${problems.join('\n    ')}`); }
    console.log(`  [lobby] done, ${problems.length} page problems`);
    await ana.context.close();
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
} catch (e) {
    failed = true;
    console.log('walk-through stopped:', e.message.split('\n').slice(0, 6).join('\n'));
} finally {
    await browser.close();
    await server.close();
}
console.log(failed ? 'RESULT: FAILED' : 'RESULT: ok');
process.exitCode = failed ? 1 : 0;
