// The drop tables on the owner's page (admin/drops.js): each worked out once per version of the game, in a worker, and
// kept in this browser until the game changes. Then the page is told ('drops' on window) to draw it.
import { FILES } from '../js/data/build.js';
import { SOURCES, optsOf, labelOf } from './drops.js';
import { art, empty, esc, grid, packPic, switcher, tier } from './view.js';
import { packCameFrom } from './flows.js';

const KEY = 'dreamgravity.stats.drops';
let kept = {};
try { const k = JSON.parse(localStorage.getItem(KEY)); if (k?.files === FILES) kept = k.got || {}; } catch { /* none kept */ }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify({ files: FILES, got: kept })); } catch { /* full or private */ } };
let worker = null;
const busy = new Set();

/** A source's table, or null while it is worked out (the page is told when it is ready). */
function tableOf(src, o) {
    if (src.exact) return { rows: src.exact(o), n: 0 };
    const key = `${src.id}|${JSON.stringify(o)}`;
    if (kept[key]) return kept[key];
    if (typeof Worker === 'undefined') return { rows: [], n: 0, none: true };          // (no workers: not in a browser)
    if (!busy.has(key)) {
        busy.add(key);
        worker ||= Object.assign(new Worker(new URL('./drops-worker.js', import.meta.url), { type: 'module' }), {
            onmessage: (e) => { busy.delete(e.data.key); kept[e.data.key] = { rows: e.data.rows, n: e.data.n }; save(); dispatchEvent(new Event('drops')); },
        });
        worker.postMessage({ key, id: src.id, o, base: crypto.getRandomValues(new Uint32Array(1))[0], n: src.tries });
    }
    return null;
}

const share = (p) => (p >= 99.95 ? '100%' : p >= 10 ? `${p.toFixed(1)}%` : p >= 1 ? `${p.toFixed(2)}%` : p >= 0.01 ? `${p.toFixed(3)}%` : '< 0.01%');
const oneIn = (p) => (p >= 50 ? '' : `1 in ${(100 / p) >= 100 ? Math.round(100 / p).toLocaleString('en-US') : +(100 / p).toFixed(1)}`);
const GROUPS = [...new Set(SOURCES.map((s) => s.group))];

/** The part 'Drop chances'. */
export function dropsPart(c) {
    const ui = c.ui;
    const group = GROUPS.includes(ui.dgroup) ? ui.dgroup : GROUPS[0];
    const list = SOURCES.filter((s) => s.group === group);
    const src = list.find((s) => s.id === ui.dsrc) || list[0];
    const o = optsOf(src, Object.fromEntries(Object.keys(src.opts || {}).map((k) => [k, ui[`d_${k}`]])));
    const t = tableOf(src, o);
    const rows = (t?.rows || []).map((r) => ({ ...labelOf(r.key), ...r }));
    // by tier: how many of each come on average a try (a pack's three cards: three in all)
    const byTier = {};
    for (const r of rows) if (r.rarity) byTier[r.rarity] = (byTier[r.rarity] || 0) + (r.pct / 100) * (r.avg || 1);
    const tiers = Object.entries(byTier).sort((a, b) => b[1] - a[1]);
    const sum = tiers.length > 1 ? `<p class="quiet">On average a ${esc(src.per)}: ${tiers.map(([r, n]) => `${tier(r)} <b>${n >= 0.1 ? +n.toFixed(2) : +n.toPrecision(2)}</b>`).join(' · ')}</p>` : '';
    const body = !t ? `<div class="work" role="status"><span>Working it out: ${src.tries.toLocaleString('en-US')} tries with the game's own rules</span><div class="track"><i class="busy"></i></div></div>`
        : rows.length ? grid(`drops-${src.id}`, { by: 'pct', first: 40, cls: 'drops', find: rows.length > 20 ? 'Find' : '', text: (r) => r.label, list: rows, cols: [
            { k: 'label', n: 'What', by: (r) => r.label, show: (r) => `<span class="lab">${r.card ? art(r.card) : r.pack ? packPic(r.pack) : r.item ? `<img class="art" src="assets/art/gear-${esc(r.item)}.png" alt="" loading="lazy">` : '<i class="art"></i>'}<span>${esc(r.label)}${r.rarity ? tier(r.rarity) : ''}</span></span>` },
            { k: 'pct', n: `Chance a ${esc(src.per)}`, show: (r) => `<b>${share(r.pct)}</b>` },
            { k: 'in', n: 'About', hide: true, by: (r) => r.pct, show: (r) => oneIn(r.pct) },
            { k: 'avg', n: 'How many', by: (r) => r.avg || 1, show: (r) => (r.avg && Math.abs(r.avg - 1) > 0.005 ? `${+r.avg.toFixed(r.avg >= 100 ? 0 : 1)} on average` : '1') },
        ] }) : empty(t.none ? 'This browser cannot work it out.' : 'It gives nothing.');
    return `<p class="lead">What each thing gives, and how often. Worked out from the game's own rules, again whenever the game changes.</p>
    ${switcher('Which part of the game', 'dgroup', GROUPS.map((g) => [g, g]), group)}
    ${switcher('Which', 'dsrc', list.map((s) => [s.id, esc(s.name)]), src.id)}
    ${Object.entries(src.opts || {}).map(([k, l]) => switcher(k, `d_${k}`, l.map(([v, n]) => [v, esc(n)]), o[k])).join('')}
    ${src.note ? `<p class="quiet">${esc(src.note)}</p>` : ''}
    ${src.id.startsWith('pack.') ? packCameFrom(src.id.slice(5)) : ''}
    ${sum}${body}
    ${src.rare ? src.rare().map((l) => `<p class="quiet">${esc(l)}</p>`).join('') : ''}
    <p class="quiet">${t?.n ? `Found by doing it ${t.n.toLocaleString('en-US')} times, so a chance under 0.1% is only roughly right. ` : src.exact ? 'Read straight from the game\'s numbers. ' : ''}A row's chance is in how many of 100 tries it comes at least once; a pack's cards are counted together.</p>`;
}
