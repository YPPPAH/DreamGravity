// The pieces the stats page is drawn with: numbers and times as words, pictures, charts, bars, sortable tables. Each
// gives a string of HTML. Whatever came from the server goes through esc().
import { CARDS } from '../js/data/cards.js';
import { DAY, addDays, dayOf, sum } from './numbers.js';

export const esc = (x) => String(x ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
export const num = (n) => Math.round(n).toLocaleString('en-US');
/** 950, 5k, 12.4k, 1.2M */
export const brief = (n) => (Math.abs(n) >= 1e6 ? `${+(n / 1e6).toFixed(1)}M` : Math.abs(n) >= 1e3 ? `${+(n / 1e3).toFixed(1)}k` : String(Math.round(n)));
/** A small number with one decimal, a bigger one without. */
export const few = (n) => (n < 20 ? String(+n.toFixed(1)) : num(n));
export const signed = (n, f = num) => (n < 0 ? `−${f(-n)}` : n > 0 ? `+${f(n)}` : '0');
export const many = (n, one, more = `${one}s`) => `${num(n)} ${n === 1 ? one : more}`;
export const msecs = (ms) => `${num(Math.round(ms))} ms`;

const date = (day, o) => new Date(`${day}T12:00:00Z`).toLocaleDateString('en-GB', { timeZone: 'UTC', ...o });
export const shortDay = (day) => date(day, { day: 'numeric', month: 'short' });
export const longDay = (day) => date(day, { day: 'numeric', month: 'long', year: 'numeric' });
/** How long ago, in few words. */
export function ago(ms, now) {
    const m = Math.floor((now - ms) / 60000);
    if (!ms) return '–';
    if (m < 5) return 'Now';
    if (m < 60) return `${m} min ago`;
    if (m < 24 * 60) return `${Math.floor(m / 60)} h ago`;
    const d = Math.floor((now - ms) / DAY);
    return d === 1 ? '1 day ago' : `${d} days ago`;
}
/** How long until, in few words. */
export const until = (ms, now) => { const m = Math.max(0, Math.ceil((ms - now) / 60000)); return m < 60 ? `${m} min` : m < 2880 ? `${Math.floor(m / 60)} h` : `${Math.floor(m / 1440)} days`; };

export const icon = (name) => `<img class="ic" src="assets/icon/${name}.png" alt="">`;
export const art = (id) => (CARDS[id] ? `<img class="art" src="assets/art/${id}.png" alt="" loading="lazy">` : '<i class="art"></i>');
export const packPic = (id) => `<img class="pk" src="assets/pack/${id}.png" alt="">`;

export const TIER = { common: '#c9ced8', basic: '#e6cf80', uncommon: '#8ae89a', rare: '#86c0ff', superior: '#ffb066', epic: '#e0a8ff', heroic: '#ff9a8a', elite: '#e6ecf8', event: '#9fe8ff', treasure: '#ffd24a' };
export const tierName = (r) => r[0].toUpperCase() + r.slice(1);
export const tier = (r) => `<small class="tier"><i class="sw" style="background:${TIER[r] || '#b4b9d8'}"></i>${tierName(r)}</small>`;

export const empty = (text) => `<p class="none">${text}</p>`;
export const item = (pic, a, b, t = '') => `<div class="item">${pic}<div><b>${a}</b><p>${b}</p></div><time>${t}</time></div>`;
export const tiles = (list, cls = '') => `<div class="tiles ${cls}">${list.map(([pic, a, b, c, to]) => `<${to ? `a href="#${to}"` : 'div'} class="tile${pic ? '' : ' one'}">${pic ? icon(pic) : ''}<span>${a}</span><b>${b}</b><small>${c}</small></${to ? 'a' : 'div'}>`).join('')}</div>`;
/** Bars side by side: [{ lab (HTML), v, more }]. */
export function rows(list, width, color = 'var(--a)') {
    const top = Math.max(1, ...list.map((r) => r.v));
    return `<div class="rows" style="--l:${width}">${list.map((r) => `<div class="row"><span class="lab">${r.lab}</span><div class="track"><i style="width:${(r.v / top) * 100}%;background:${color}"></i></div><b>${num(r.v)}</b></div>`).join('')}</div>`;
}
/** A bar either side of a middle: v from -top to top. */
export const split = (v, top) => `<span class="div"><i class="${v < 0 ? 'neg' : 'pos'}" style="width:${Math.min(100, (Math.abs(v) / (top || 1)) * 100)}%"></i></span>`;
export const move = (pct) => (pct == null ? '–' : pct === 0 ? '0%' : `<span class="mv ${pct < 0 ? 'dn' : 'up'}"><span class="sr">${pct < 0 ? 'down' : 'up'} </span>${num(Math.abs(pct))}%</span>`);
export const pressed = (on) => `aria-pressed="${!!on}"`;
export const switcher = (label, key, list, now) => `<div class="fit"><div class="seg" role="group" aria-label="${label}">${list.map(([v, n]) => `<button type="button" class="btn" data-set="${key}" data-to="${v}" ${pressed(String(v) === String(now))}>${n}</button>`).join('')}</div></div>`;

const tip = (title, lines) => `data-tip="${esc(JSON.stringify([title, lines]))}"`;
export const tipOf = tip;

const WEEKS_FROM = 46;               // a span this many days or longer is shown by the week
/**
 * A chart of bars by the day (by the week for a long span), with lines over them if wanted.
 * @param {string[]} days
 * @param {{ name: string, color: string, values: object, last?: boolean }[]} bars   values: { day: n }, a day left out was not counted; last: a week shows its last day, not its average
 * @param {{ lines?: { name, short, color, values }[], fmt?: (n: number) => string }} [more]
 */
export function plot(days, bars, { lines = [], fmt = brief, hours = false } = {}) {
    const today = days.at(-1);
    const wk = !hours && days.length >= WEEKS_FROM;
    // (by the hour: `days` are each hour's start, in ms)
    const hh = (ms) => new Date(ms).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const dayName = (d) => (hours ? hh(d) : shortDay(d));
    const cols = [];                                        // each: its days
    if (wk) for (let end = days.length; end > 0; end -= 7) cols.unshift(days.slice(Math.max(0, end - 7), end));
    else for (const d of days) cols.push([d]);
    const n = cols.length;
    const read = (s) => cols.map((c) => {
        const l = c.filter((d) => d in s.values).map((d) => s.values[d]);
        return !l.length ? null : s.last ? l.at(-1) : sum(l) / l.length;
    });
    const vals = bars.map(read), over = lines.map(read);
    const top = Math.max(1, ...vals.flat(), ...over.flat());
    const p = 10 ** Math.floor(Math.log10(top));
    const step = [0.5, 1, 2, 2.5, 5].map((k) => k * p).find((s) => top / s <= 4 && Number.isInteger(s)) || p * 5;
    const max = Math.ceil(top / step) * step;
    const grid = [];
    for (let y = 0; y <= max; y += step) grid.push(`<div class="gl" style="bottom:${(y / max) * 100}%"><span>${fmt(y)}</span></div>`);
    const title = (i) => (hours ? `${hh(cols[i][0])} to ${hh(cols[i][0] + 3600000)}${i === n - 1 ? ', so far' : ''}`
        : wk ? `Week of ${shortDay(cols[i][0])}` : cols[i][0] === today ? 'Today so far' : shortDay(cols[i][0]));
    const short = (i) => (hours ? (i === n - 1 ? 'Now' : hh(cols[i][0]).replace(/:00$/, '')) : i === n - 1 ? (wk ? 'Now' : 'Today') : shortDay(cols[i][0]));
    const say = (v) => (v == null ? '–' : few(v));
    const every = hours ? (n > 12 ? 3 : n > 6 ? 2 : 1) : n > 13 ? 7 : n > 7 ? 2 : 1;
    const at = (v, i) => `${i + 0.5},${100 - (v / max) * 100}`;
    const pts = (l) => l.map((v, i) => (v == null ? null : at(v, i))).filter(Boolean);
    const both = over.length === 2 ? cols.map((_, i) => i).filter((i) => over[0][i] != null && over[1][i] != null) : [];
    const drawn = !over.length ? '' : `<svg class="avg" viewBox="0 0 ${n} 100" preserveAspectRatio="none" aria-hidden="true">${both.length > 1 ? `<polygon points="${both.map((i) => at(over[0][i], i)).join(' ')} ${both.map((i) => at(over[1][i], i)).reverse().join(' ')}"/>` : ''}${over.map((l, j) => `<polyline points="${pts(l).join(' ')}"/><polyline points="${pts(l).join(' ')}" style="stroke:${lines[j].color};stroke-width:3"/>`).join('')}</svg>`;
    const each = wk && !bars[0].last ? ' a day' : '';
    return `<div class="plot${lines.length ? ' soft' : ''}" tabindex="0" role="group" aria-label="${bars.map((s) => s.name).join(' and ')} by the ${hours ? 'hour' : wk ? 'week' : 'day'}. The arrow keys read each one.">${grid.join('')}${cols.map((_, i) => {
        const back = n - 1 - i;
        return `<div class="col" ${tip(title(i), [...bars.map((s, j) => [s.color, say(vals[j][i]), s.name + each]), ...lines.map((s, j) => [s.color, say(over[j][i]), s.name])])}>${bars.map((s, j) => `<i style="height:${((vals[j][i] || 0) / max) * 100}%;background:${s.color}"></i>`).join('')}${back % every === 0 ? `<em class="${back && (n > 7 ? (back / every) % 2 : i % 2) ? 'hide' : ''}">${short(i)}</em>` : ''}</div>`;
    }).join('')}${drawn}</div>
    <details><summary>Show as a table</summary><div class="scroll"><table><tr><th>${hours ? 'Hour' : wk ? 'Week' : 'Day'}</th>${[...bars, ...lines].map((s) => `<th>${s.short || s.name}</th>`).join('')}</tr>${cols.map((c, i) => `<tr><td>${dayName(c[0])}</td>${[...vals, ...over].map((v) => `<td>${say(v[i])}</td>`).join('')}</tr>`).reverse().join('')}</table></div></details>`;
}
export const barsAre = (days) => (days.length >= WEEKS_FROM ? 'Bars: an average day of each week' : 'Bars: each day');

// ---- tables that sort, search and open up
const grids = {};                    // id -> its last { cols, list, ... }
const kept = {};                     // id -> { by, dir, q, all }: how the owner left it, over refreshes
/**
 * @param {string} id
 * @param {{ cols: { k: string, n: string, hide?: boolean (not on a phone), wide?: boolean, show: (row) => string, by?: (row) => any }[], list: object[], by: string, dir?: number,
 *           first?: number, find?: string, text?: (row) => string, cls?: string, row?: (row) => string, none?: string }} g
 *   by: the column it is sorted on at first (null: as `list` is). A column's show: the cell's HTML; by: what it sorts on (row[k] if left out; null goes last); first: how many are shown until asked for all
 */
export function grid(id, g) {
    grids[id] = g;
    kept[id] ||= { by: g.by, dir: g.dir ?? -1, q: '', all: false };
    if (kept[id].by && !g.cols.some((c) => c.k === kept[id].by)) Object.assign(kept[id], { by: g.by, dir: g.dir ?? -1 });
    return `${g.find ? `<input class="find" type="search" autocomplete="off" placeholder="${g.find}" aria-label="${g.find}" data-find="${id}" value="${esc(kept[id].q)}">` : ''}<div data-grid="${id}">${inside(id)}</div>`;
}
// (a column: hide, on a phone too narrow for it; wide; left, words lined up on the left as the first column's)
const cls = (c) => [c.hide && 'hide', c.wide && 'wide', c.left && 'left'].filter(Boolean).join(' ');
function inside(id) {
    const g = grids[id], s = kept[id];
    const col = g.cols.find((c) => c.k === s.by);                  // (none: the list as it was given)
    const on = !col ? () => null : col.by || ((r) => r[col.k]);
    const list = g.list.filter((r) => !s.q || (g.text || ((x) => x.name))(r).toLowerCase().includes(s.q.toLowerCase()))
        .map((r, i) => [on(r), i, r]).sort(([a, i], [b, j]) => (a == null) - (b == null) || (a === b || a == null ? 0 : (a > b ? 1 : -1) * s.dir) || i - j).map((x) => x[2]);
    const first = g.first || 12;
    const show = s.all || list.length <= first + 2 ? list : list.slice(0, first);
    if (!g.list.length) return empty(g.none || 'Nothing yet.');
    return `<div class="fit"><table class="${g.cls || ''}"><thead><tr>${g.cols.map((c) => `<th scope="col" class="${cls(c)}" ${c === col ? `aria-sort="${s.dir > 0 ? 'ascending' : 'descending'}"` : ''}>${c.n ? `<button type="button" data-sort="${c.k}" data-of="${id}">${c.n}</button>` : ''}</th>`).join('')}</tr></thead>
    <tbody>${show.map((r) => `<tr class="${g.row?.(r) || ''}">${g.cols.map((c) => `<td class="${cls(c)}">${c.show(r)}</td>`).join('')}</tr>`).join('') || `<tr><td colspan="${g.cols.length}">Nothing has that name.</td></tr>`}</tbody></table></div>
    ${show.length < list.length ? `<button type="button" class="btn more" data-all="${id}">Show all ${num(list.length)}</button>` : s.all && list.length > first + 2 ? `<button type="button" class="btn more" data-all="${id}">Show fewer</button>` : ''}`;
}
const again = (id) => { for (const el of document.querySelectorAll(`[data-grid="${id}"]`)) el.innerHTML = inside(id); };
export function sortGrid(id, k) {
    const s = kept[id], g = grids[id];
    const texty = typeof (g.cols.find((c) => c.k === k).by || ((r) => r[k]))(g.list[0] || {}) === 'string';
    Object.assign(s, s.by === k ? { dir: -s.dir } : { by: k, dir: texty ? 1 : -1 });
    again(id);
    document.querySelector(`[data-grid="${id}"] [data-sort="${k}"]`)?.focus();
}
export function findGrid(id, q) { kept[id].q = q.trim(); again(id); }
export function openGrid(id) { kept[id].all = !kept[id].all; again(id); document.querySelector(`[data-all="${id}"]`)?.focus(); }

/** The gifts jobs paid (admin/numbers.js gifts), as pictures with how many: a pack's, a material's, Stardust. */
export const giftsText = (list) => list.map((g) => (g.kind === 'pack' ? `${packPic(g.id)} ${num(g.n)}` : g.kind === 'card' ? `<span class="lab">${art(g.id)}${num(g.n)}</span>` : `${num(g.n)} Stardust`)).join(' · ');
