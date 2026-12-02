// Smallest possible browser check: serve the folder, open the page, take one screenshot.
import { launchBrowser, openPage, shoot, ROOT } from './browser.mjs';
import { startServer } from './serve.mjs';

const server = await startServer(ROOT);
const browser = await launchBrowser();
try {
    const { page, problems } = await openPage(browser, server.url + '/index.html');
    await page.evaluate(() => document.fonts.ready);
    console.log('title:', await page.title());
    console.log('screenshot:', await shoot(page, 'smoke'));
    console.log(problems.length ? 'PROBLEMS:\n' + problems.join('\n') : 'no page errors');
    process.exitCode = problems.length ? 1 : 0;
} finally {
    await browser.close();
    await server.close();
}
