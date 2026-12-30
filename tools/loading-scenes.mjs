// The loading screen's scenes (index.html, drawn before any script runs; js/ui/loading.js moves it on a step at a
// time). Each scene is drawn by tools/art/loading_<scene>.py into assets/loading/<scene>/, with its style sheet
// css/loading-<scene>.css and its markup tools/art/loading_<scene>.html (one .loading-scene--<scene>, pictures as CSS
// backgrounds only: the scenes not shown fetch nothing). This puts them all in index.html between its markers: the
// style sheets, the markup, and the few lines that pick one each time the page opens: one at random, the snowman's
// snowy night at the Outpost only in the game's winter (T.seasons.winter); ?scene=lake shows that one. The scenes that
// may show are kept on it (data-scenes): the screen shown again between places picks among them (js/ui/loading.js).
//
//   node tools/loading-scenes.mjs            writes index.html
//   node tools/loading-scenes.mjs --check    only says whether index.html is up to date (tests/loading.test.js)
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { T } from '../js/data/tuning.js';
import { LOADING_SCENES, LOADING_SEASONAL } from '../js/data/loading.js';

/** The scenes, by name: the snowman's first (js/data/loading.js: what each shows, and where). */
export const SCENES = LOADING_SCENES;
/** The scenes only shown in a season: the snowman in winter. */
export const SEASONAL = LOADING_SEASONAL;

const root = fileURLToPath(new URL('..', import.meta.url));
const read = (f) => readFileSync(root + f, 'utf8');

/** `text` with what is between the markers `<!-- name -->` and `<!-- /name -->` made `inner`. */
function between(text, name, inner) {
    const a = `<!-- ${name} -->`, b = `<!-- /${name} -->`;
    const i = text.indexOf(a), j = text.indexOf(b);
    if (i < 0 || j < i) throw new Error(`index.html: no ${a} ... ${b}`);
    return text.slice(0, i + a.length) + inner + text.slice(j);
}

/** index.html as it should be. */
export function build(html) {
    const links = SCENES.map((s) => `<link rel="stylesheet" href="css/loading-${s}.css">`);
    const scenes = SCENES.map((s) => read(`tools/art/loading_${s}.html`).trim());
    // (in the first lines of the loading screen, so that the scene is chosen before anything of it is drawn)
    const seasons = Object.fromEntries(Object.entries(SEASONAL).map(([s, id]) => [s, [T.seasons[id].from, T.seasons[id].to]]));
    const pick = `<script>(function (el) {
    var all = ${JSON.stringify(SCENES)}, seasons = ${JSON.stringify(seasons)}, now = new Date(), md = [now.getUTCMonth() + 1, now.getUTCDate()];
    var inSpan = function (s) { var f = s[0], t = s[1], after = md[0] > f[0] || (md[0] === f[0] && md[1] >= f[1]), before = md[0] < t[0] || (md[0] === t[0] && md[1] <= t[1]);
        return (t[0] < f[0] || (t[0] === f[0] && t[1] < f[1])) ? after || before : after && before; };
    var can = all.filter(function (s) { return !seasons[s] || inSpan(seasons[s]); });
    var q = new URLSearchParams(location.search).get('scene');
    var from = can.length ? can : all;
    el.dataset.scenes = from.join(' ');
    el.dataset.scene = all.indexOf(q) >= 0 ? q : from[Math.floor(Math.random() * from.length)];
})(document.currentScript.parentNode);</script>`;
    let out = between(html, 'loading styles', `\n${links.join('\n')}${links.length ? '\n' : ''}`);
    out = between(out, 'loading scenes', `\n${pick}\n${scenes.join('\n')}\n`);
    return out;
}

/**
 * loading.html as it should be: the loading screen alone, for the stats page to show each scene ("Loading screens":
 * admin/loading.js puts it in a frame, ?scene=<name>). No game code; it goes round the three steps by itself (?step=2
 * holds one). Written whole from index.html's loading screen, so it is always the same.
 */
export function preview(html) {
    // (from the loading screen's start to its end, after its line: its scenes have </div>s of their own)
    const from = html.indexOf('<div class="loading" data-step="1" role="status">'), say = html.indexOf('<p class="loading-say">', from), to = html.indexOf('</div>', say);
    if (from < 0 || say < 0 || to < 0) throw new Error('index.html: no loading screen');
    const styles = ['css/base.css', 'css/loading.css', ...SCENES.map((s) => `css/loading-${s}.css`)];
    return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>DreamGravity: loading screens</title>
<!-- Written by tools/loading-scenes.mjs from index.html's loading screen: change it there, not here. -->
${styles.map((f) => `<link rel="stylesheet" href="${f}">`).join('\n')}
</head>
<body>
${html.slice(from, to)}</div>
<script>(function (el) {     // the three steps, one after the other, round again (?step=2: that one held)
    var held = Number(new URLSearchParams(location.search).get('step')), n = 1;
    if (held >= 1 && held <= 3) { el.dataset.step = String(held); return; }
    setInterval(function () { n = n % 3 + 1; el.dataset.step = String(n); }, 2500);
})(document.querySelector('.loading'));</script>
</body>
</html>
`;
}

if (import.meta.url === `file://${process.argv[1]}`) {
    const html = read('index.html');
    const want = build(html), page = preview(want);
    let page0 = '';
    try { page0 = read('loading.html'); } catch { /* not there yet */ }
    if (process.argv.includes('--check')) {
        const ok = want === html && page === page0;
        console.log(ok ? 'index.html and loading.html: the loading scenes are up to date' : 'index.html or loading.html: out of date (node tools/loading-scenes.mjs)');
        process.exit(ok ? 0 : 1);
    }
    if (want !== html) writeFileSync(root + 'index.html', want);
    if (page !== page0) writeFileSync(root + 'loading.html', page);
    console.log(`index.html, loading.html: ${SCENES.length} loading scenes (${SCENES.join(', ')})`);
}
