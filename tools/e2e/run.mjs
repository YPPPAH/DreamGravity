// Browser walk-through: takes a brand-new save through the whole loop and saves a screenshot of every
// step to build/shots/. Fails on any console error, failed request or uncaught exception.
//   DG_NODE_MODULES=<folder with playwright-core and @sparticuz/chromium> node tools/e2e/run.mjs [phone|desktop]
import { launchBrowser, openPage, shoot, ROOT } from './browser.mjs';
import { startServer } from './serve.mjs';

const SIZES = { phone: { width: 390, height: 844, scale: 2 }, desktop: { width: 1280, height: 800, scale: 1 } };
const which = process.argv[2] === 'server' ? [] : process.argv[2] ? [process.argv[2]] : ['phone', 'desktop'];
const server = await startServer(ROOT, { test: true });
const browser = await launchBrowser();
let failed = false;

async function walk(name) {
    const { page, problems } = await openPage(browser, `${server.url}/index.html`, SIZES[name]);
    let n = 0;
    const shot = async (label) => { await page.waitForTimeout(250); await shoot(page, `${name}-${String(++n).padStart(2, '0')}-${label}`); };
    const click = (text) => page.getByRole('button', { name: text, exact: true }).first().click();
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

    await page.evaluate(() => document.fonts.ready);
    await shot('home-new');

    // ---- starter pack
    await click('Open');
    await shot('pack-offer');
    await page.locator('.pack-open').click();
    await shot('pack-face-down');
    await click('Turn all over');
    await page.waitForTimeout(900);
    await shot('pack-opened');
    await click('Done');
    await shot('home');
    await toastGone();
    check(await dg('Object.keys(__dg.store.save.cards).length') === 3, 'the starter pack should give 3 creatures');
    check(/^v\d+\.\d+\.\d+$/.test(await page.locator('.version').innerText()), 'the version should show in the header');
    check(await dg('__dg.store.save.squad.filter((s) => s.c).length') === 3, 'the first pack should fill the squad');

    // ---- cards, detail, index
    await click('Cards');
    await shot('cards');
    await page.locator('.grid .card[data-kind="creature"]').first().click();
    await shot('card-detail');
    check(await page.locator('.detail .wheel').count() === 1, 'a creature\'s details should show the element wheel');
    check(await page.locator('.detail .statchip').count() === 3, 'a creature\'s details should show quality, damage and health as three short chips');
    check(await page.locator('.grid .card .card-q').count() === 3, 'every card should show its quality');
    await click('Close');
    check(await page.locator('.grid .card[data-kind="creature"] .card-socks .sock.is-empty').count() === 6, 'each squad creature should show an empty equipment and blessing place');
    await page.getByRole('button', { name: /^Index/ }).click();
    await shot('index');
    check(await page.locator('.grid .card').count() === 24, 'the index should hold the 24 creatures');
    await page.locator('.grid button.card').first().click();
    await shot('index-detail');
    await click('Close');
    await page.getByRole('button', { name: /^Forge/ }).click();
    await page.waitForTimeout(100);
    await shot('forge');
    check(await page.locator('.grid .card').count() === 28, 'the forge should hold the 28 equipment and blessings');

    // ---- squad
    await click('Squad');
    await shot('squad');
    await page.locator('.part--c .part-main').first().click();
    await shot('squad-pick');
    await click('Close');

    // ---- a hand-played battle on the Trail
    await click('Play');
    await shot('trail');
    let won = false;
    for (let attempt = 1; attempt <= 4 && !won; attempt++) {
        await click('Fight');
        await page.waitForSelector('.battle');
        if (attempt === 1) await shot('battle-start');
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

    // ---- an expedition: a spare creature goes, comes back after the wait, and its item is put to use
    if (won) {
        await click('Play');
        await click('Trips');
        await shot('expeditions');
        await page.locator('.pick-row').first().click();
        await page.locator('.pick-row').nth(1).click();
        await shot('expedition-chosen');
        await click('Send');
        const cardsOut = await dg('Object.keys(__dg.store.save.cards).length');
        check(await dg('__dg.store.save.expeditions.length') === 1, 'an expedition should be out');
        await shot('expedition-out');
        check(await page.getByRole('button', { name: 'Collect', exact: true }).isHidden(), 'it should not be collectable before it is back');
        await dg('(async () => { await __dg.store.sync(); __dg.shiftClock(31 * 60 * 1000); await __dg.store.sync(); })()');
        await click('Collect');
        await page.waitForTimeout(400);
        await shot('expedition-loot');
        check(await dg('Object.keys(__dg.store.save.cards).length') === cardsOut + 2, 'two creatures should bring back two items');
        await click('Done');
        await click('Squad');
        await click('Best squad');
        await shot('squad-geared');
        await page.locator('.part:not(.is-empty).part--e .part-main, .part:not(.is-empty).part--b .part-main').first().click();
        await shot('squad-pick-item');
        check(await page.locator('.pick-row .pick-where').count() >= 1, 'the picker should mark the item that is in use');
        await click('Close');
        await click('Cards');
        await page.waitForSelector('.grid');
        check(await page.locator('.grid .card[data-kind="creature"] .card-socks .sock:not(.is-empty)').count() === 2, 'the two items should show on their creatures');
        await shot('cards-geared');
        await page.locator('.grid .card:not([data-kind="creature"])').first().click();
        await shot('item-detail');
        check(await page.locator('.detail .carry-item').count() === 1, 'an item in use should show its creature');
        await click('Close');
    }

    // ---- the info mode of the battle, on a practice fight with Auto
    if (won) {
        await click('Play');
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
    await click('Play');
    await click('Hunt');
    await shot('daily');
    await click('Fight');
    await page.waitForSelector('.battle');
    await click('Give up');
    await page.locator('.confirm').getByRole('button', { name: 'Give up', exact: true }).click();
    await page.waitForTimeout(200);
    check(await dg('__dg.store.save.battle') === null, 'giving up should end the battle');
    check(await dg('__dg.store.save.daily.done') === false, 'giving up should not count as a win');

    // ---- feeding
    await click('Cards');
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

    // ---- the Farm: 25 seconds of open time, fed to the clock by hand
    if (won) {
        await click('Play');
        await page.getByRole('button', { name: 'Farm', exact: true }).first().click();
        await shot('farm');
        await click('Start');
        // the fight on the board should be moving straight away, not only from the second fight on
        await page.waitForSelector('.farm-arena .board');
        const log0 = await page.locator('.farm-arena .board-log').innerText();
        await page.waitForFunction((before) => document.querySelector('.farm-arena .board-log')?.innerText !== before, log0, { timeout: 8000 }).catch(() => check(false, 'the Farm board should start playing the fight as soon as the Farm starts'));
        check(await page.locator('.play .xp-bar--wide').count() === 0, 'the Farm should have no progress line');
        const xp0 = await dg('Object.values(__dg.store.save.cards).reduce((a, c) => a + c.xp, 0)');
        await dg('(async () => { await __dg.store.sync(); __dg.shiftClock(90 * 1000); await __dg.store.sync(); })()');
        await page.waitForTimeout(1500);
        await shot('farm-running');
        const f = await dg('__dg.store.save.farm');
        check(f.wins + f.losses >= 1, 'the Farm should have fought at least once');
        const xp1 = await dg('Object.values(__dg.store.save.cards).reduce((a, c) => a + c.xp, 0)');
        check(f.wins === 0 || xp1 > xp0, 'a Farm win should give XP');
        note(`farm: ${f.wins} won, ${f.losses} lost, XP ${xp0} -> ${xp1}`);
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

    // ---- shop
    await click('Shop');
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
    }

    // ---- settings, and the save surviving a reload
    await click('Home');
    await click('Settings');
    await shot('settings');
    check(await page.getByText('Move your save').count() === 0, 'there should be no save codes any more');
    const snapshot = await dg('JSON.stringify([__dg.store.save.coins, Object.keys(__dg.store.save.cards).sort(), __dg.store.save.progress])');
    await dg('__dg.store.sync()');
    await page.reload({ waitUntil: 'load' });
    await page.waitForSelector('.tabs');
    check(await dg('JSON.stringify([__dg.store.save.coins, Object.keys(__dg.store.save.cards).sort(), __dg.store.save.progress])') === snapshot, 'the save should survive a reload');
    await shot('after-reload');

    // ---- a perfect roll (made by hand) gets its mark
    await page.evaluate(async () => {
        const state = JSON.parse(localStorage.getItem('dreamgravity.fakecloud'));
        const save = state.db.saves[state.user.id].data;
        save.cards[save.squad[0].c].q = 100;
        localStorage.setItem('dreamgravity.fakecloud', JSON.stringify(state));
        await window.__dg.store.sync();
    });
    await click('Cards');
    await page.waitForTimeout(150);
    // (an item with a single stat can roll perfect by itself, so there may be more than one)
    check(await page.locator('.grid .card--perfect[data-kind="creature"] .card-star').count() >= 1, 'a perfect roll should carry a star');
    await shot('perfect');

    if (problems.length) { failed = true; console.log(`  [${name}] PAGE PROBLEMS:\n    ${problems.join('\n    ')}`); }
    note(`${n} screenshots, ${problems.length} page problems`);
    await page.context().close();
}

// The server side, against the stand-in server: shared card numbers for a guest, tampering undone,
// no cards without a connection, an email added to a guest, signing out and back in, and two tabs.
async function cloudWalk() {
    const { page, problems } = await openPage(browser, `${server.url}/index.html`, SIZES.phone);
    const click = (text) => page.getByRole('button', { name: text, exact: true }).first().click();
    const dg = (code) => page.evaluate(code);
    const fake = () => page.evaluate(() => JSON.parse(localStorage.getItem('dreamgravity.fakecloud')));
    const check = (ok, text) => { if (!ok) { failed = true; console.log(`  [server] FAILED: ${text}`); } };
    const settings = async () => { await click('Home'); await click('Settings'); };
    await page.waitForSelector('.tabs');
    // other players have already taken the first 100 of every creature
    await page.evaluate(() => {
        const state = JSON.parse(localStorage.getItem('dreamgravity.fakecloud'));
        for (const id of ['ember_fox', 'fire_salamander', 'cinder_moth', 'fire_ant', 'lava_toad', 'sun_lion', 'river_otter', 'reef_crab', 'snapping_turtle', 'pond_frog', 'pike', 'tide_orca', 'wild_boar', 'stag_beetle', 'burrow_mole', 'badger', 'hedgehog', 'moss_bear', 'gale_hawk', 'storm_owl', 'dragonfly', 'dusk_bat', 'cloud_swift', 'thunder_eagle']) state.db.serials[id] = 100;
        localStorage.setItem('dreamgravity.fakecloud', JSON.stringify(state));
    });
    // no connection: a pack cannot be opened, and nothing is lost
    await page.evaluate(() => { window.__dgOffline = true; });
    await click('Open'); await page.locator('.pack-open').click();
    await page.getByText(/That needs the server/).waitFor();
    check(await dg('Object.keys(__dg.store.save.cards).length') === 0 && await dg('__dg.store.save.packs.starter') === 1, 'without a connection a pack should stay unopened');
    await page.evaluate(() => { window.__dgOffline = false; });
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
    await page.waitForSelector('.tabs');
    await page.waitForFunction(() => window.__dg.store.save.coins !== 999999);
    check(await dg('__dg.store.save.coins') === (await fake()).db.saves[guestId].data.coins, 'coins edited in the browser should be put back by the server');
    // and a move the rules do not allow is refused by the server even when asked for directly
    const direct = await page.evaluate(async () => (await window.__dg.store.request([{ type: 'buyPack', pack: 'starter' }, { type: 'buyPack', pack: 'starter' }, { type: 'buyPack', pack: 'starter' }])).map((r) => r.error || 'ok'));
    check(direct.includes('ok') && /more coins/.test(direct.at(-1)), `the server should sell only what the coins pay for (${direct.join(' | ')})`);

    // a guest adds an email: same player, same game
    await settings();
    await shoot(page, 'server-01-guest');
    await page.locator('.field').fill('friend@example.com');
    await click('Send me a link');
    await page.waitForSelector('.tabs');
    await page.getByText(/Signed in as friend@example.com/).waitFor();
    await shoot(page, 'server-02-signed-in');
    check((await fake()).user.id === guestId && await dg('Object.keys(__dg.store.save.cards).length') >= 3, 'adding an email should keep the guest\'s game');
    const mine = await dg('JSON.stringify(Object.keys(__dg.store.save.cards).sort())');

    // signing out starts a new guest; signing in again brings the game back
    await click('Sign out');
    await page.locator('.confirm').getByRole('button', { name: 'Sign out', exact: true }).click();
    await page.waitForFunction(() => window.__dg && Object.keys(window.__dg.store.save.cards).length === 0);
    check((await fake()).user.id !== guestId, 'signing out should start a new guest');
    await settings();
    await page.locator('.field').fill('friend@example.com');
    await click('Send me a link');
    await page.locator('.confirm').getByRole('button', { name: 'Sign in', exact: true }).click();
    await page.waitForFunction((want) => window.__dg && JSON.stringify(Object.keys(window.__dg.store.save.cards).sort()) === want, mine);
    await shoot(page, 'server-03-back');

    // the game opened in a second tab (as a sign-in link does): the new tab plays on, the old one stops
    const second = await page.context().newPage();
    await second.goto(`${server.url}/index.html`, { waitUntil: 'load' });
    await second.waitForSelector('.tabs');
    await page.getByText('Continued in another tab').waitFor();
    check(await second.evaluate((want) => JSON.stringify(Object.keys(window.__dg.store.save.cards).sort()) === want, mine), 'the newer tab should carry on with the same game');
    check(await page.evaluate(() => window.__dg.store.frozen) === true, 'the older tab should have stopped');
    if (problems.length) { failed = true; console.log(`  [server] PAGE PROBLEMS:\n    ${problems.join('\n    ')}`); }
    console.log(`  [server] done, ${problems.length} page problems`);
    await page.context().close();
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
} catch (e) {
    failed = true;
    console.log('walk-through stopped:', e.message.split('\n').slice(0, 6).join('\n'));
} finally {
    await browser.close();
    await server.close();
}
console.log(failed ? 'RESULT: FAILED' : 'RESULT: ok');
process.exitCode = failed ? 1 : 0;
