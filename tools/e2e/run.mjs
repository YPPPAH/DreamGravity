// Browser walk-through: takes a brand-new save through the whole loop and saves a screenshot of every
// step to build/shots/. Fails on any console error, failed request or uncaught exception.
//   DG_NODE_MODULES=<folder with playwright-core and @sparticuz/chromium> node tools/e2e/run.mjs [phone|desktop]
import { launchBrowser, openPage, shoot, ROOT } from './browser.mjs';
import { startServer } from './serve.mjs';

const SIZES = { phone: { width: 390, height: 844, scale: 2 }, desktop: { width: 1280, height: 800, scale: 1 } };
const which = process.argv[2] ? [process.argv[2]] : ['phone', 'desktop'];
const server = await startServer(ROOT);
const browser = await launchBrowser();
let failed = false;

async function walk(name) {
    const { page, problems } = await openPage(browser, `${server.url}/index.html?debug`, SIZES[name]);
    let n = 0;
    const shot = async (label) => { await page.waitForTimeout(250); await shoot(page, `${name}-${String(++n).padStart(2, '0')}-${label}`); };
    const click = (text) => page.getByRole('button', { name: text, exact: true }).first().click();
    const dg = (code) => page.evaluate(code);
    const note = (text) => console.log(`  [${name}] ${text}`);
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
    check(await dg('Object.keys(__dg.store.save.cards).length') === 5, 'the starter pack should give 5 cards');
    check(await dg('__dg.store.save.squad.filter((s) => s.c).length') === 3, 'the first pack should fill the squad');

    // ---- cards, detail, index
    await click('Cards');
    await shot('cards');
    await page.locator('.grid .card').first().click();
    await shot('card-detail');
    await click('Close');
    await page.getByRole('button', { name: /^Index/ }).click();
    await shot('index');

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
        for (let i = 0; i < 600; i++) {
            if (await page.locator('.head--win, .head--loss').count()) break;
            const ability = page.locator('.battle-bar .btn').nth(1);
            if (await ability.count() && await ability.isEnabled() && !(await ability.getAttribute('class')).includes('is-on')) await ability.click();
            const target = page.locator('.unit--foe.is-target').first();
            if (await target.count()) {
                await target.click();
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

    // ---- the info mode of the battle, on a practice fight with Auto
    if (won) {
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
    await click('Daily Hunt');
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
        await click('Stop');
    }

    // ---- three hours away
    const coins0 = await dg('__dg.store.save.coins');
    await dg('__dg.shiftClock(3 * 3600 * 1000); __dg.tick()');
    await page.waitForSelector('.away');
    await shot('away');
    await click('Collect');
    const coins1 = await dg('__dg.store.save.coins');
    check(coins1 > coins0, 'three hours away should pay coins');
    note(`away: coins ${coins0} -> ${coins1}`);

    // ---- shop
    await click('Shop');
    await shot('shop');
    const buy = page.getByRole('button', { name: 'Buy', exact: true }).first();
    if (await buy.count()) {
        await buy.click();
        await shot('shop-bought');
        check(await dg('__dg.store.save.coins') < coins1, 'buying a pack should cost coins');
    }

    // ---- settings, and the save surviving a reload
    await click('Home');
    await click('Settings');
    await click('Copy my save code');
    await shot('settings');
    const code = await page.locator('.code').inputValue();
    check(code.startsWith('DG1.') && code.length > 200, 'the save code should be in the box');
    const cardsBefore = await dg('Object.keys(__dg.store.save.cards).length');
    await click('Load the code in the box');
    await click('Load it');
    await page.waitForTimeout(300);
    check(await dg('Object.keys(__dg.store.save.cards).length') === cardsBefore, 'loading your own save code should bring the same cards back');
    await click('Settings');
    const snapshot = await dg('JSON.stringify([__dg.store.save.coins, Object.keys(__dg.store.save.cards).sort(), __dg.store.save.progress])');
    await dg('__dg.store.flush()');
    await page.reload({ waitUntil: 'load' });
    await page.waitForSelector('.tabs');
    check(await dg('JSON.stringify([__dg.store.save.coins, Object.keys(__dg.store.save.cards).sort(), __dg.store.save.progress])') === snapshot, 'the save should survive a reload');
    await shot('after-reload');

    if (problems.length) { failed = true; console.log(`  [${name}] PAGE PROBLEMS:\n    ${problems.join('\n    ')}`); }
    note(`${n} screenshots, ${problems.length} page problems`);
    await page.context().close();
}

try {
    for (const name of which) {
        console.log(`walk-through: ${name}`);
        await walk(name);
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
