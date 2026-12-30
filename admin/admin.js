// The owner's stats page (admin.html): asks the server for the numbers (link.js), draws the open heading's parts
// (parts.js) and listens to the buttons. It changes nothing in the game but the polls (polls.js), the switches (switches.js) and the town buildings (town.js).
import { FILES } from '../js/data/build.js';
import { CARDS } from '../js/data/cards.js';
import { rarityName } from '../js/game/uses.js';
import { openLink } from './link.js';
import { people } from './numbers.js';
import { CATS, GROUPS, playerBox, cardBox } from './parts.js';
import { infoBox } from './cards.js';
import { clothBox, fillPics } from './clothes.js';
import { pollButtons } from './polls.js';
import { msgButtons } from './feedback.js';
import { switchButtons } from './switches.js';
import { townButtons } from './town.js';
import { fairJobs, fairAdd } from './fair.js';
import { esc, findGrid, icon, openGrid, pressed, shortDay, sortGrid } from './view.js';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const page = $('#page'), box = $('#box'), tip = $('#tip');
const ui = { days: 30, mode: 'hand', even: true, kind: 'creature', flow: 'cards', ftier: 'off', show: 'creature', only: 'all', q: '' };
const got = {};                              // days -> { body, at }
let ask = null;
let asking = 0;

// ---- the fair test: played once for each version of the game, and kept in this browser
const FAIR_KEY = 'dreamgravity.stats.fair';
const fair = { total: {}, done: 0, all: 1, on: false };
try { const k = JSON.parse(localStorage.getItem(FAIR_KEY)); if (k?.files === FILES) Object.assign(fair, { total: k.total, done: 1, on: true }); } catch { /* none kept */ }
function playFair() {
    if (fair.on) return;
    fair.on = true;
    const jobs = fairJobs();
    const simple = jobs.filter((j) => j.play === 'simple').length;
    fair.all = jobs.length;
    const next = (w) => { const job = jobs.shift(); if (job) w.postMessage(job); else w.terminate(); };
    for (let i = Math.min(4, Math.max(1, (navigator.hardwareConcurrency || 2) - 1)); i > 0; i--) {
        const w = new Worker(new URL('./fair-worker.js', import.meta.url), { type: 'module' });
        w.onmessage = (e) => {
            fairAdd(fair.total, e.data.job.play, e.data.part);
            fair.done++;
            next(w);
            if (fair.done === fair.all) { try { localStorage.setItem(FAIR_KEY, JSON.stringify({ files: FILES, total: fair.total })); } catch { /* full or private */ } }
            if (fair.done === fair.all || fair.done === simple) drawPart('Fair test');
            else {
                const work = $('.work');
                if (work) { $('span', work).textContent = `Playing the fights: ${Math.floor((fair.done / fair.all) * 100)}%`; $('i', work).style.width = `${(fair.done / fair.all) * 100}%`; }
            }
        };
        w.onerror = () => { w.terminate(); const work = $('.work span'); if (work) work.textContent = 'This browser could not play the fights.'; };
        next(w);
    }
}

// ---- drawing
const open = () => {
    const h = location.hash.slice(1), g = !CATS.some((c) => c[0] === h) && GROUPS.find((x) => x[0] === h);
    return CATS.find((c) => c[0] === (g ? g[3][0] : h)) || CATS[0];
};
const groupOf = (id) => GROUPS.find((g) => g[3].includes(id));
const last = Object.fromEntries(GROUPS.map((g) => [g[0], g[3][0]]));   // a category's link: the heading last opened in it
const ctx = () => { const { body } = got[ui.days] || Object.values(got)[0]; return { b: body, p: people(body), ui, fair }; };
const since = (what, b) => (!what ? '' : b.live ? `${what === 1 ? 'Counted' : `${what} counted`} since ${shortDay(b.live)}` : 'Starts when the new game server is live');
function partBody(part, c) {
    try { return part[2](c); } catch (e) { console.error(e); return `<p class="none">This part could not be drawn: ${esc(e.message)}</p>`; }
}
function drawPart(title) {
    const el = $(`[data-part="${title}"] .body`), part = open()[4].find((p) => p[0] === title);
    if (el && part) el.innerHTML = partBody(part, ctx());
}
function draw() {
    const c = ctx(), [id, , , line, parts, spans] = open();
    const seg = (key, list) => `<div class="seg" role="group">${list.map(([v, n]) => `<button type="button" class="btn" data-set="${key}" data-to="${v}" ${pressed(String(ui[key]) === String(v))}>${n}</button>`).join('')}</div>`;
    const group = groupOf(id), mid = (w, a) => { const r = a.getBoundingClientRect(), o = w.getBoundingClientRect(); w.scrollLeft += r.left + r.width / 2 - (o.left + o.width / 2); };
    last[group[0]] = id;
    $$('#tabs a').forEach((a) => {
        a.hash = `#${last[a.dataset.group]}`;
        if (a.dataset.group === group[0]) { a.setAttribute('aria-current', 'true'); mid($('#tabs'), a); } else a.removeAttribute('aria-current');
    });
    const subs = $('#subs');
    subs.innerHTML = group[3].map((s) => CATS.find((x) => x[0] === s)).map(([s, pic, name]) => `<a href="#${s}"${s === id ? ' aria-current="page"' : ''}>${icon(pic)}${name}</a>`).join('');
    mid(subs, $('[aria-current]', subs));
    hint(null);
    $('#main').innerHTML = `<p class="for">${line}</p>
    ${spans ? `<div class="bar">${seg('days', [[1, '24 hours'], [7, '7 days'], [30, '30 days'], [0, 'All time']])}</div>` : ''}
    ${id === 'power' ? `<div class="bar">${seg('mode', [['hand', 'By hand'], ['farm', 'Farm'], ['forest', 'Forest'], ['all', 'All']])}${ui.mode === 'farm' ? '' : `<button type="button" class="btn" id="even" ${pressed(ui.even)}>Even fights only</button><p>${ui.even ? 'Counts fights with a 25% to 75% chance of winning' : 'Counts easy and hopeless fights too'}</p>`}</div>` : ''}
    <div class="grid">${parts.map((p) => `<section class="part w${p[1]}" data-part="${p[0]}"><div class="head"><span class="no">${p[4]}</span><h2>${p[0]}</h2>${p[3] ? `<span class="when">${since(p[3], c.b)}</span>` : ''}</div><div class="body">${partBody(p, c)}</div></section>`).join('')}</div>`;
    if (id === 'power') playFair();
    if (id === 'polls' && !pollsAsked) { pollsAsked = true; polls.load(); }
    if (id === 'messages' && !msgsAsked) { msgsAsked = true; msgs.load(); }
    if (id === 'switches' && !switchesAsked) { switchesAsked = true; switchesOf.load(); townOf.load(); }
}
let msgsAsked = false;                      // (asked when their heading is opened, and with Refresh)
const msgs = msgButtons({
    async ask(q) { ask ||= await openLink(); return ask(q); },
    draw() {
        if (!$('#main') || open()[0] !== 'messages') return;
        // (an answer being written keeps the cursor where it is)
        const at = document.activeElement?.dataset?.reply, from = document.activeElement?.selectionStart;
        drawPart('Messages');
        const el = at && $(`[data-reply="${at}"]`);
        if (el) { el.focus(); el.setSelectionRange(from, from); }
    },
    show: (html) => show(html),
    shut: () => box.close(),
});
let switchesAsked = false;                  // (asked when their heading is opened, and with Refresh)
const switchesOf = switchButtons({
    async ask(q) { ask ||= await openLink(); return ask(q); },
    draw() { if ($('#main') && open()[0] === 'switches') { drawPart('Next update'); drawPart('Switches'); } },
});
const townOf = townButtons({          // (the town buildings, in the switches' heading: admin/town.js)
    async ask(q) { ask ||= await openLink(); return ask(q); },
    draw() { if ($('#main') && open()[0] === 'switches') drawPart('Town buildings'); },
});
let pollsAsked = false;                     // (asked when their heading is opened, and with Refresh)
const polls = pollButtons({
    async ask(q) { ask ||= await openLink(); return ask(q); },
    draw() {
        if (!$('#main') || open()[0] !== 'polls') return;
        // (what is being written keeps the cursor where it is)
        const at = document.activeElement?.dataset?.draft, from = document.activeElement?.selectionStart;
        drawPart('New poll');
        drawPart('Polls sent');
        const el = at && $(`[data-draft="${at}"]`);
        if (el) { el.focus(); el.setSelectionRange(from, from); }
    },
    show: (html) => show(html),
    shut: () => box.close(),
});
function frame() {
    page.innerHTML = `<header class="top"><div class="wrap"><h1>Game stats</h1><span class="fresh" id="fresh" role="status"></span><div class="seek-box"><input type="search" id="find" placeholder="Find a part, a player, a card" aria-label="Find a part, a heading, a player or a card" title="Find a part (its name or number), a heading, a player or a card. Press / to come here." autocomplete="off" aria-controls="found" aria-expanded="false"><div class="seek-list" id="found" role="listbox" hidden></div></div><button type="button" class="btn" id="refresh">Refresh</button></div></header>
    <div class="tabs"><nav class="cats" aria-label="Categories"><div class="wrap" id="tabs">${GROUPS.map(([g, pic, name, ids]) => `<a href="#${ids[0]}" data-group="${g}">${icon(pic)}${name}</a>`).join('')}</div></nav><nav class="subs" aria-label="Headings"><div class="wrap" id="subs"></div></nav></div><main class="wrap" id="main"></main>`;
}
const told = () => { const at = got[ui.days]?.at; if (at) $('#fresh').textContent = `Updated at ${new Date(at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`; };
function sorry(e) {
    const title = { signin: 'Sign in first', owner: 'Only for the owner' }[e.why] || 'The numbers did not come';
    page.innerHTML = `<div class="sorry"><h1>${title}</h1><p>${esc(e.message)}</p><p><button type="button" class="btn go" id="again">Try again</button> <a class="btn" href="./">To the game</a></p></div>`;
}
/** Asks for the picked span (unless it is here already, and `anew` is not set) and draws. */
async function load(anew = false) {
    const days = ui.days, mine = ++asking;
    if (!got[days] || anew) {
        if ($('#main')) { $('#main').setAttribute('aria-busy', 'true'); $('#fresh').textContent = 'Loading'; }
        try {
            ask ||= await openLink();
            const body = await ask(days);
            if (anew) for (const k of Object.keys(got)) delete got[k];
            got[days] = { body, at: Date.now() };
        } catch (e) {
            if (mine !== asking) return;
            if ($('#main') && Object.keys(got).length && !e.why) {             // (what is on the page stays, with a word about it)
                $('#main').removeAttribute('aria-busy');
                $('#fresh').textContent = e.message;
                ui.days = Object.values(got)[0].body.days;
                draw();
            } else sorry(e);
            return;
        }
        if (mine !== asking) return;
    }
    if (!$('#main')) frame();
    $('#main').removeAttribute('aria-busy');
    told();
    draw();
}

// ---- the charts' tips
function hint(el) {
    $$('.col.at').forEach((c) => c.classList.remove('at'));
    if (!el) { tip.hidden = true; return; }
    el.classList.add('at');
    const [title, list] = JSON.parse(el.dataset.tip);
    tip.replaceChildren(title, ...list.map(([color, v, text]) => {
        const r = document.createElement('div'), i = document.createElement('i'), b = document.createElement('b');
        i.style.background = color;
        b.textContent = v;
        r.append(i, b, ` ${text}`);
        return r;
    }));
    tip.hidden = false;
    const r = el.getBoundingClientRect(), w = tip.offsetWidth;
    tip.style.left = `${Math.max(8, Math.min(innerWidth - w - 8, r.left + r.width / 2 - w / 2))}px`;
    tip.style.top = `${Math.max(8, r.top - tip.offsetHeight - 6)}px`;
}
document.addEventListener('pointerover', (e) => hint(e.target.closest?.('[data-tip]')));
document.addEventListener('scroll', () => hint(null), { passive: true });
document.addEventListener('focusin', (e) => { if (e.target.matches?.('.dot')) hint(e.target); });
document.addEventListener('focusout', (e) => { if (e.target.matches?.('.plot, .dot')) hint(null); });
document.addEventListener('keydown', (e) => {
    const chart = e.target.closest?.('.plot');
    if (!chart || !/^Arrow(Left|Right)$/.test(e.key)) return;
    e.preventDefault();
    const cols = $$('.col', chart), i = cols.findIndex((c) => c.classList.contains('at'));
    hint(cols[i < 0 ? cols.length - 1 : Math.max(0, Math.min(cols.length - 1, i + (e.key === 'ArrowRight' ? 1 : -1)))]);
});

// ---- finding: a part (its name or number), a heading, a player or a card, from the box at the top (the owner,
// 2026-12-30: "add a search on admin to look for things faster")
const plain = (t) => String(t).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
let seekPart = null;                  // (a part to bring into view once its heading is drawn)
function finds(q) {
    const words = plain(q).split(/\s+/).filter(Boolean), no = /^#?(\d+)$/.exec(q.trim())?.[1];
    if (!words.length) return [];
    const hit = (...texts) => { const t = plain(texts.join(' ')); return words.every((w) => t.includes(w)); };
    const out = [];
    for (const [id, pic, name, line, parts] of CATS) {
        if (!no && hit(name, line)) out.push({ at: `href="#${id}"`, pic: icon(pic), a: name, b: 'Heading' });
        for (const p of parts) if (no ? String(p[4]) === no : hit(p[0], p[4])) out.push({ at: `href="#${id}" data-goto="${esc(p[0])}"`, pic: `<span class="no">${p[4]}</span>`, a: p[0], b: `Part, in ${name}` });
    }
    if (!no) {
        const c = got[ui.days] || Object.values(got)[0];
        if (c) people(c.body).forEach((p, i) => { if (hit(p.name)) out.push({ btn: `data-who="${i}"`, pic: icon('people'), a: p.name, b: `Player, level ${p.level}` }); });
        for (const [id, card] of Object.entries(CARDS)) if (card.name && hit(card.name)) out.push({ btn: `data-info="${id}"`, pic: `<img class="art" src="assets/art/${id}.png" alt="" loading="lazy">`, a: card.name, b: `Card, ${rarityName(card.rarity)}` });
    }
    return out.slice(0, 14);
}
function drawFinds() {
    const input = $('#find'), list = $('#found');
    if (!input || !list) return;
    const all = finds(input.value);
    list.hidden = !input.value.trim();
    input.setAttribute('aria-expanded', String(!list.hidden));
    list.innerHTML = all.length ? all.map((f) => `<${f.btn ? `button type="button" ${f.btn}` : `a ${f.at}`} class="seek-hit" role="option">${f.pic}<span><b>${esc(f.a)}</b><small>${esc(f.b)}</small></span></${f.btn ? 'button' : 'a'}>`).join('')
        : '<p class="quiet">Nothing found</p>';
}
function closeFinds() { const list = $('#found'); if (list) list.hidden = true; $('#find')?.setAttribute('aria-expanded', 'false'); }
/** Brings a part into view, lit for a moment. */
function toPart(title) {
    const el = $(`[data-part="${CSS.escape(title)}"]`);
    if (!el) return;
    el.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    el.classList.add('is-found');
    setTimeout(() => el.classList.remove('is-found'), 2000);
}
document.addEventListener('keydown', (e) => {
    if (e.key === '/' && !e.target.closest?.('input, textarea, [contenteditable]') && $('#find')) { e.preventDefault(); $('#find').focus(); $('#find').select(); }
    else if (e.target.id === 'find' && e.key === 'Escape') { e.target.value = ''; closeFinds(); }
    else if (e.target.id === 'find' && e.key === 'Enter') { e.preventDefault(); $('#found .seek-hit')?.click(); }
    else if (e.target.id === 'find' && e.key === 'ArrowDown') { e.preventDefault(); $('#found .seek-hit')?.focus(); }
    else if (e.target.closest?.('#found') && e.key === 'Escape') { closeFinds(); $('#find').focus(); }
    else if (e.target.closest?.('#found') && /^Arrow(Up|Down)$/.test(e.key)) {
        e.preventDefault();
        const hits = $$('#found .seek-hit'), i = hits.indexOf(e.target.closest('.seek-hit')), to = i + (e.key === 'ArrowDown' ? 1 : -1);
        if (to < 0) $('#find').focus(); else hits[Math.min(hits.length - 1, to)]?.focus();
    }
});
document.addEventListener('pointerdown', (e) => { if (!e.target.closest?.('.seek-box')) closeFinds(); });
document.addEventListener('click', (e) => {
    const a = e.target.closest?.('#found a.seek-hit');
    if (!a) return;
    const title = a.dataset.goto, to = a.getAttribute('href');
    closeFinds();
    if (location.hash === to) { e.preventDefault(); if (title) toPart(title); else scrollTo(0, $('.tabs').offsetTop); }
    else seekPart = title || null;
});

// ---- the buttons
function show(html) { hint(null); box.innerHTML = html; if (!box.open) box.showModal(); box.scrollTop = 0; }
document.addEventListener('input', (e) => {
    if (e.target.id === 'find') drawFinds();
    if (e.target.dataset?.find) findGrid(e.target.dataset.find, e.target.value);
    if (e.target.id === 'seek') {
        ui.q = e.target.value;
        const at = e.target.selectionStart;
        drawPart('Every card there is');
        $('#seek').focus();
        $('#seek').setSelectionRange(at, at);
    }
});
box.addEventListener('click', (e) => { if (e.target === box) box.close(); });
document.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    const d = b.dataset;
    if (b.closest('#found')) closeFinds();
    if ('shut' in d) box.close();
    else if (d.who) show(playerBox(ctx(), Number(d.who)));
    else if (d.card) show(cardBox(ctx(), d.card));
    else if (d.info) show(infoBox(ctx(), d.info));
    else if (d.cloth) show(clothBox(ctx(), d.cloth));
    else if (d.sort) sortGrid(d.of, d.sort);
    else if (d.all) openGrid(d.all);
    else if (b.id === 'refresh') { pollsAsked = false; msgsAsked = false; switchesAsked = false; load(true); }
    else if (b.id === 'again') { page.innerHTML = '<p class="boot" role="status">Loading the numbers</p>'; load(true); }
    else if (b.id === 'even') { ui.even = !ui.even; draw(); $('#even').focus(); }
    else if (d.set) {
        ui[d.set] = d.set === 'days' ? Number(d.to) : d.to;
        const back = () => $(`[data-set="${d.set}"][data-to="${d.to}"]`)?.focus();
        if (d.set === 'days') load().then(back); else { draw(); back(); }
    }
});
addEventListener('drops', () => drawPart('Drop chances'));          // (a drop table worked out: admin/drops-run.js)
addEventListener('hashchange', () => {
    if (!$('#main')) return;
    draw();
    if (seekPart) { const t = seekPart; seekPart = null; toPart(t); return; }
    const top = $('.tabs').offsetTop;
    if (scrollY > top) scrollTo(0, top);
});
// (the clothes' pictures: drawn in wherever a part or a box puts their places)
new MutationObserver(() => fillPics(document)).observe(document.body, { childList: true, subtree: true });
load();
