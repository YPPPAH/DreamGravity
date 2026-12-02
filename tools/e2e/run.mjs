// Browser walk-through: takes a brand-new save through the whole loop and saves a screenshot of every
// step to build/shots/. Fails on any console error, failed request or uncaught exception.
//   DG_NODE_MODULES=<folder with playwright-core and @sparticuz/chromium> node tools/e2e/run.mjs [phone|desktop]
import { launchBrowser, openPage, shoot, ROOT } from './browser.mjs';
import { startServer } from './serve.mjs';

const SIZES = { phone: { width: 390, height: 844, scale: 2 }, desktop: { width: 1280, height: 800, scale: 1 } };
const which = process.argv[2] === 'cloud' ? [] : process.argv[2] ? [process.argv[2]] : ['phone', 'desktop'];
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
    check(await page.locator('.detail .statchip').count() === 2, 'a creature\'s details should show damage and health as two short chips');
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
        await dg('__dg.shiftClock(31 * 60 * 1000); __dg.tick()');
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
        const xp0 = await dg('Object.values(__dg.store.save.cards).reduce((a, c) => a + c.xp, 0)');
        for (let i = 0; i < 6; i++) { await dg('__dg.shiftClock(4000); __dg.tick()'); await page.waitForTimeout(150); }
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
    await dg('__dg.shiftClock(5 * 3600 * 1000); __dg.tick()');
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
    await dg('__dg.store.flush()');
    await page.reload({ waitUntil: 'load' });
    await page.waitForSelector('.tabs');
    check(await dg('JSON.stringify([__dg.store.save.coins, Object.keys(__dg.store.save.cards).sort(), __dg.store.save.progress])') === snapshot, 'the save should survive a reload');
    await shot('after-reload');

    // ---- a perfect roll (made by hand) gets its mark
    await dg(`(() => { const s = JSON.parse(JSON.stringify(__dg.store.save)); const c = s.cards[s.squad[0].c]; c.r = { damage: 999, health: 999 }; __dg.store.replace(s); })()`);
    await click('Cards');
    await page.waitForTimeout(150);
    // (an item with a single stat can roll perfect by itself, so there may be more than one)
    check(await page.locator('.grid .card--perfect[data-kind="creature"] .card-star').count() >= 1, 'a perfect roll should carry a star');
    await shot('perfect');

    if (problems.length) { failed = true; console.log(`  [${name}] PAGE PROBLEMS:\n    ${problems.join('\n    ')}`); }
    note(`${n} screenshots, ${problems.length} page problems`);
    await page.context().close();
}

// Cloud saves, against the stand-in cloud in js/ui/cloud-fake.js: sign in, save, meet a save from
// another device, sign out, and pick the game up on a new device.
async function cloudWalk() {
    const { page, problems } = await openPage(browser, `${server.url}/index.html`, SIZES.phone);
    const click = (text) => page.getByRole('button', { name: text, exact: true }).first().click();
    const dg = (code) => page.evaluate(code);
    const db = () => page.evaluate(() => JSON.parse(localStorage.getItem('dreamgravity.fakecloud') || 'null'));
    const check = (ok, text) => { if (!ok) { failed = true; console.log(`  [cloud] FAILED: ${text}`); } };
    const signIn = async () => {
        await click('Home'); await click('Settings');
        await page.locator('.field').fill('friend@example.com');
        await click('Send me a link');
    };
    // other players have already taken the first 100 of every card
    await page.evaluate(() => { const d = { user: null, saves: {}, serials: {} }; for (const id of ['ember_fox', 'fire_salamander', 'cinder_moth', 'fire_ant', 'lava_toad', 'sun_lion', 'river_otter', 'reef_crab', 'snapping_turtle', 'pond_frog', 'pike', 'tide_orca', 'wild_boar', 'stag_beetle', 'burrow_mole', 'badger', 'hedgehog', 'moss_bear', 'gale_hawk', 'storm_owl', 'dragonfly', 'dusk_bat', 'cloud_swift', 'thunder_eagle']) d.serials[id] = 100; localStorage.setItem('dreamgravity.fakecloud', JSON.stringify(d)); });
    await click('Open'); await page.locator('.pack-open').click(); await click('Turn all over'); await page.waitForTimeout(700); await click('Done');
    check(await dg('Object.values(__dg.store.save.cards).every((c) => c.n === 101)'), 'a guest\'s cards should take their numbers from the shared count');
    await click('Settings');
    await shoot(page, 'cloud-01-signed-out');
    await signIn();
    await page.getByText(/Saved to the cloud at/).waitFor();
    await shoot(page, 'cloud-02-signed-in');
    let cloud = (await db()).saves['id-friend@example.com'];
    check(cloud.rev === 1 && Object.keys(cloud.data.cards).length === 3, 'signing in should put this game in the cloud');
    await click('Save now');
    await page.waitForFunction(() => JSON.parse(localStorage.getItem('dreamgravity.fakecloud')).saves['id-friend@example.com'].rev === 2);
    // another device plays on and saves
    await page.evaluate(() => { const d = JSON.parse(localStorage.getItem('dreamgravity.fakecloud')); const s = d.saves['id-friend@example.com']; s.data.coins = 9999; s.rev = 3; localStorage.setItem('dreamgravity.fakecloud', JSON.stringify(d)); });
    await click('Save now');
    await page.getByText('Two saves').waitFor();
    await shoot(page, 'cloud-03-two-saves');
    check(await dg('__dg.store.save.coins') !== 9999 && (await db()).saves['id-friend@example.com'].data.coins === 9999, 'nothing should be overwritten before the player chooses');
    await click('Keep the cloud save');
    await page.getByText(/Saved to the cloud at/).waitFor();
    check(await dg('__dg.store.save.coins') === 9999, 'keeping the cloud save should load it');
    await click('Sign out');
    await page.locator('.confirm').getByRole('button', { name: 'Sign out', exact: true }).click();
    await page.waitForFunction(() => window.__dg.store.save.coins !== 9999);
    check((await db()).user === null, 'signing out should end the session');
    check(await dg('Object.keys(__dg.store.save.cards).length') === 0 && (await db()).saves['id-friend@example.com'].data.coins === 9999, 'signing out should leave a new game here and the old one in the cloud');
    // signing in again brings the game back without a question
    await page.reload({ waitUntil: 'load' });
    await page.waitForSelector('.tabs');
    await signIn();
    await page.getByText(/Saved to the cloud at/).waitFor();
    check(await dg('__dg.store.save.coins') === 9999 && await dg('Object.keys(__dg.store.save.cards).length') === 3, 'signing in again should bring the cloud save back');
    await shoot(page, 'cloud-04-new-device');
    // the game opened in a second tab (as a sign-in link does): the new tab plays on, the old one stops
    const second = await page.context().newPage();
    await second.goto(`${server.url}/index.html`, { waitUntil: 'load' });
    await second.waitForSelector('.tabs');
    await page.getByText('Continued in another tab').waitFor();
    check(await second.evaluate(() => window.__dg.store.save.coins) === 9999, 'the newer tab should carry on with the same game');
    check(await page.evaluate(() => window.__dg.store.frozen) === true, 'the older tab should have stopped');
    await shoot(page, 'cloud-05-older-tab');
    if (problems.length) { failed = true; console.log(`  [cloud] PAGE PROBLEMS:\n    ${problems.join('\n    ')}`); }
    console.log(`  [cloud] done, ${problems.length} page problems`);
    await page.context().close();
}

try {
    for (const name of which) {
        console.log(`walk-through: ${name}`);
        await walk(name);
    }
    if (!process.argv[2] || process.argv[2] === 'cloud') {
        console.log('walk-through: cloud saves (stand-in cloud)');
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
