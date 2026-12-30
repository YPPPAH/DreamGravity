// The loading screen's scenes (tools/loading-scenes.mjs puts them in index.html): each scene's markup and style sheet
// as the rules ask (pictures as CSS backgrounds, every rule under its own data-scene, its pictures small), and the
// lines that pick one: at random, the snowman only in winter, ?scene= to see one.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, statSync, readdirSync } from 'node:fs';
import vm from 'node:vm';
import { SCENES, SEASONAL, build, preview } from '../tools/loading-scenes.mjs';

const root = new URL('..', import.meta.url);
const read = (f) => readFileSync(new URL(f, root), 'utf8');

test('index.html has every loading scene, as tools/loading-scenes.mjs puts them', () => {
    const html = read('index.html');
    assert.equal(build(html), html, 'run: node tools/loading-scenes.mjs');
    assert.equal(preview(html), read('loading.html'), 'the stats page\'s loading.html: run node tools/loading-scenes.mjs');
    const page = read('loading.html');
    for (const s of SCENES) assert.ok(page.includes(`<div class="loading-scene loading-scene--${s}"`), `loading.html has ${s}`);
    assert.match(page, /<p class="loading-title">DreamGravity<\/p><p class="loading-say">Loading<\/p>\n<\/div>\n<script>/, 'the whole loading screen, its title and line too');
    assert.ok(SCENES.includes('snow') && SCENES.length >= 2);
    for (const s of Object.keys(SEASONAL)) assert.ok(SCENES.includes(s));
});

/** A selector list split at its own commas (not those inside :is(...) and the like). */
function splitTop(list) {
    const out = [];
    let depth = 0, cur = '';
    for (const ch of list) {
        if (ch === '(') depth++;
        else if (ch === ')') depth--;
        if (ch === ',' && depth === 0) { out.push(cur.trim()); cur = ''; } else cur += ch;
    }
    if (cur.trim()) out.push(cur.trim());
    return out;
}
/** The top-level selectors of a style sheet (those in @media too; none of @keyframes'). */
function selectors(css) {
    const out = [];
    const text = css.replace(/\/\*[\s\S]*?\*\//g, '');
    let depth = 0, frames = -1, buf = '';
    for (const ch of text) {
        if (ch === '{') {
            const head = buf.trim();
            if (/^@keyframes/.test(head)) frames = depth;
            else if (!head.startsWith('@') && frames < 0) out.push(...splitTop(head));
            depth++;
            buf = '';
        } else if (ch === '}') {
            depth--;
            if (frames === depth) frames = -1;
            buf = '';
        } else if (ch === ';' && depth > 0) buf = '';
        else buf += ch;
    }
    return out;
}

test('each scene: one element of its own, pictures as backgrounds only, every rule its own, its pictures there and small', () => {
    for (const s of SCENES) {
        const frag = read(`tools/art/loading_${s}.html`).trim();
        assert.ok(frag.startsWith(`<div class="loading-scene loading-scene--${s}" aria-hidden="true">`), `${s}: one .loading-scene--${s}`);
        assert.doesNotMatch(frag, /<img|<script|style=/, `${s}: no picture fetched unless shown, no script`);
        const css = read(`css/loading-${s}.css`);
        for (const sel of selectors(css)) assert.ok(sel.includes(`.loading[data-scene="${s}"]`), `${s}: "${sel}" is not under its own scene`);
        let bytes = 0;
        for (const [, url] of css.matchAll(/url\(\s*['"]?([^'")]+)['"]?\s*\)/g)) {
            if (url.startsWith('data:')) continue;
            const file = new URL(url, new URL('css/', root));
            assert.ok(existsSync(file), `${s}: ${url} is there`);
        }
        const dir = new URL(`assets/loading/${s}/`, root);
        for (const f of readdirSync(dir)) bytes += statSync(new URL(f, dir)).size;
        assert.ok(bytes < 100 * 1024, `${s}: its pictures are ${bytes} bytes`);
    }
});

test('the scene picked as the page opens: at random, the snowman only in winter, ?scene= shows the one asked for', () => {
    const html = read('index.html');
    const code = html.match(/<!-- loading scenes -->\s*<script>([\s\S]*?)<\/script>/)[1];
    const pick = (iso, search = '') => {
        const el = { dataset: {} };
        const RealDate = Date;
        const FakeDate = class extends RealDate { constructor(...a) { super(...(a.length ? a : [iso])); } };
        vm.runInNewContext(code, { document: { currentScript: { parentNode: el } }, location: { search }, URLSearchParams, Date: FakeDate, Math });
        return el.dataset.scene;
    };
    const seen = (iso) => new Set(Array.from({ length: 400 }, () => pick(iso)));
    const summer = seen('2026-07-01T12:00:00Z'), winter = seen('2026-12-25T12:00:00Z');
    assert.ok(!summer.has('snow'), 'no snowman in July');
    for (const s of SCENES.filter((x) => x !== 'snow')) assert.ok(summer.has(s) && winter.has(s), `${s} comes up`);
    assert.ok(winter.has('snow'), 'the snowman in winter');
    assert.ok(seen('2027-01-18T12:00:00Z').has('snow') && !seen('2027-01-19T12:00:00Z').has('snow'), 'to the winter\'s last day');
    assert.equal(pick('2026-07-01T12:00:00Z', '?scene=snow'), 'snow', 'asked for: shown in any season');
    assert.equal(pick('2026-12-25T12:00:00Z', '?loading=slow&scene=lake'), 'lake');
    assert.ok(SCENES.includes(pick('2026-12-25T12:00:00Z', '?scene=nonsense')));
});

test('the loading screen between places: not through a shop\'s door (the Plaza and its buildings), on every other change of place', async () => {
    const { doorStep, SHOPS, SCENES } = await import('../js/ui/scenes.js');
    for (const s of SHOPS) assert.ok(SCENES[s], s);
    for (const [from, to] of [['plaza', 'museum'], ['museum', 'plaza'], ['casino', 'casinoup'], ['clothesback', 'clothes'], ['plaza', 'library']]) assert.equal(doorStep(from, to), true, `${from} > ${to}`);
    for (const [from, to] of [['outpost', 'plaza'], ['plaza', 'forest'], ['museum', 'forest'], ['outpost', 'cave'], ['cave', 'deep'], ['mountains', 'mine'], ['mine', 'mine2'], ['river', 'hollow'], ['plaza', 'plaza']]) assert.equal(doorStep(from, to), false, `${from} > ${to}`);
});

test('a room counts as its place for the loading screen: every building of the Plaza (and its upper floors, back rooms) shows the Plaza\'s', async () => {
    const { SHOPS, SCENES } = await import('../js/ui/scenes.js');
    const { LOADING_ZONES, scenesFor } = await import('../js/data/loading.js');
    for (const room of SHOPS) assert.deepEqual(LOADING_ZONES[room], ['plaza'], room);
    const can = ['road', 'lake', 'camp', 'plaza', 'mine', 'river', 'forest', 'hollow'];
    assert.deepEqual(scenesFor('casinoup', can), ['plaza']);
    assert.deepEqual(scenesFor('magicroom', [...can, 'snow']), ['plaza', 'snow'], 'with the seasonal ones in season');
    // (the stats page says which places have no scene of their own: admin/loading.js)
    assert.deepEqual(Object.keys(SCENES).filter((id) => !LOADING_ZONES[id]), ['cave', 'deep']);
    assert.match(read('admin/loading.js'), /no scene of its own \(the Cave, the Deep\)/);
});
