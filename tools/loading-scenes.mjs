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

/** The scenes, by name: the snowman's first. */
export const SCENES = ['snow', 'road', 'lake', 'camp', 'plaza', 'mine', 'river', 'forest', 'hollow'];
/** The scenes only shown in a season: the snowman in winter. */
export const SEASONAL = { snow: 'winter' };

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

if (import.meta.url === `file://${process.argv[1]}`) {
    const html = read('index.html');
    const want = build(html);
    if (process.argv.includes('--check')) {
        console.log(want === html ? 'index.html: the loading scenes are up to date' : 'index.html: out of date (node tools/loading-scenes.mjs)');
        process.exit(want === html ? 0 : 1);
    }
    if (want !== html) writeFileSync(root + 'index.html', want);
    console.log(`index.html: ${SCENES.length} loading scenes (${SCENES.join(', ')})`);
}
