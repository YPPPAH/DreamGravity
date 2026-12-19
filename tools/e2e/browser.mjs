// Headless Chromium for screenshots and walk-throughs.
//
// The game has no dependencies of its own, so the browser packages are borrowed: point
// DG_NODE_MODULES at any node_modules folder that holds `playwright-core` and, unless DG_CHROME is
// set, `@sparticuz/chromium` (a Chromium shipped through npm that brings the libraries a bare Linux
// box lacks). To use another browser, set DG_CHROME to its binary and, if it needs them,
// DG_CHROME_LIBS to extra library folders.
import { mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { tmpdir } from 'node:os';

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
export const SHOTS = join(ROOT, 'build', 'shots');

function load(...parts) {
    const mods = process.env.DG_NODE_MODULES;
    if (!mods) throw new Error('Set DG_NODE_MODULES to a node_modules folder that has playwright-core (and @sparticuz/chromium unless DG_CHROME is set).');
    return import(pathToFileURL(join(mods, ...parts)).href);
}

export async function launchBrowser() {
    const { chromium: playwright } = await load('playwright-core', 'index.mjs');
    if (process.env.DG_CHROME) {
        const env = { ...process.env };
        if (process.env.DG_CHROME_LIBS) env.LD_LIBRARY_PATH = [process.env.DG_CHROME_LIBS, env.LD_LIBRARY_PATH].filter(Boolean).join(':');
        return playwright.launch({ executablePath: process.env.DG_CHROME, headless: true, env, args: ['--no-sandbox'] });
    }
    const pkg = join(process.env.DG_NODE_MODULES, '@sparticuz', 'chromium');
    const { default: chromium, setupLambdaEnvironment } = await load('@sparticuz', 'chromium', 'build', 'index.js');
    const { inflate } = await load('@sparticuz', 'chromium', 'build', 'lambdafs.js');
    await inflate(join(pkg, 'bin', 'al2023.tar.br'));
    setupLambdaEnvironment(join(tmpdir(), 'al2023', 'lib'));
    const executablePath = await chromium.executablePath();
    const args = chromium.args.filter((a) => a !== '--disable-web-security' && a !== '--allow-running-insecure-content');
    return playwright.launch({ executablePath, args, headless: true });
}

/**
 * Opens a page and collects everything that went wrong on it. Callers assert `problems` is empty.
 * `init`, if given, is a function that runs in the page before anything of the page itself does.
 */
export async function openPage(browser, url, { width = 390, height = 844, scale = 1, init = null, guide = false } = {}) {
    const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: scale });
    // the new player's tutorial (js/ui/guide.js) only where a walk looks at it: elsewhere it is done already
    if (!guide) await context.addInitScript(() => { try { localStorage.setItem('dreamgravity.guide', 'done'); } catch { /* */ } });
    if (init) await context.addInitScript(init);
    const page = await context.newPage();
    const problems = [];
    page.on('console', (m) => { if (m.type() === 'error') problems.push(`console: ${m.text()}`); });
    page.on('pageerror', (e) => problems.push(`uncaught: ${e.message}`));
    page.on('requestfailed', (r) => {
        // the stand-in lobby's event stream (tools/e2e/serve.mjs) is one long request that ends when the page is left: not a failure
        if (r.url().includes('/__lobby/listen') && r.failure()?.errorText === 'net::ERR_ABORTED') return;
        // ... and a word to the others (a step, a move) still on its way when the walk reloads the page: cut off, not lost to the game
        if (r.url().includes('/__lobby/say') && r.failure()?.errorText === 'net::ERR_ABORTED') return;
        // a picture swapped for another before it had loaded (a building site the level just opened) is let go: not a failure
        if (r.resourceType() === 'image' && r.failure()?.errorText === 'net::ERR_ABORTED') return;
        problems.push(`request failed: ${r.url()} ${r.failure()?.errorText ?? ''}`);
    });
    page.on('response', (r) => { if (r.status() >= 400) problems.push(`http ${r.status()}: ${r.url()}`); });
    await page.goto(url, { waitUntil: 'load' });
    return { page, context, problems };
}

export async function shoot(page, name, opts = {}) {
    mkdirSync(SHOTS, { recursive: true });
    const file = join(SHOTS, `${name}.png`);
    await page.screenshot({ path: file, ...opts });
    return file;
}
