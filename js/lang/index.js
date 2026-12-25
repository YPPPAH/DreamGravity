// The game's words in the player's language. The code is written in English; another language is a dictionary keyed
// by the English text (js/lang/<lang>/, one file an area of the game), loaded before anything is drawn (startLang in
// js/ui/main.js). Page only: nothing the server runs imports it (tools/build-server.mjs bundles what server/edge.js and
// server/admin-edge.js import; tests/lang.test.js checks js/lang and js/game/describe.js are never among it). Without a
// page (Node, a worker, the admin page) it stays English.
//
//   tr(text)        a finished English text in the language in use: an exact match, else a template ("You need
//                   40 more coins." by 'You need {n} more coins.'), else as it was. js/ui/dom.js passes every text
//                   of h()/append() through it, and ui.toast() its message: most code needs nothing more.
//   t(key, vars)    a text written in code: t('Level {n}!', { n }). English: the key with its values filled in.
//   t(key, vars, ctx)  the same English with another meaning: its key in the dictionary is 'ctx::English'
//                   (t('Wave', null, 'greet'): 'greet::Wave', the greeting; 'Wave' alone is a blessing's).
//   said(text)      a text code put together from t() pieces (js/game/describe.js): kept as it is by h().
//
// A template's caught values are translated too when the dictionary has them (a card's name in a message), and a
// list of them ("Forge, Plaza") one by one. A weak template, with under three letters of its own ('a {pack}',
// '{n} × {pack}'), is used only where all it catches has a translation: it cannot make half-Spanish of a text that has
// none. English is the identity: one check, nothing looked up.
import { featureOn, switchesRead } from '../data/features.js';
import { T } from '../data/tuning.js';

/** The languages there are, each by its own name (as the Settings show them). */
export const LANGS = { en: 'English', es: 'Español' };
const KEY = 'dreamgravity.lang';          // the player's choice on this device: 'en' | 'es' (none: by the browser's language)
const OFF_KEY = 'dreamgravity.langoff';   // '1': the owner's switch 'lang' was off at the server's last word (js/data/features.js)

/** The language in use ('en' till startLang finds another). */
export let LANG = 'en';
/** Whether texts are translated (a language other than English is in use): read by js/ui/dom.js. */
export let TRANSLATING = false;

const WORD = /[A-Za-z][^A-Za-z]*[A-Za-z]/;     // (two letters at least: 'x1.5', 'v0.47', 'z' are not words)
/** Holes whose value is never translated: a player's name, an email, what someone typed. */
const PLAIN = new Set(['player', 'email', 'typed']);
/** Holes that catch one of a few English words only, any language: '{mutation} {name}' would else read any two words
 *  as a mutation and a card ("Most fish": "pez (Cantidad)", "Frost Elder · Lv 40": "Gran Nv 40 (·) (Escarcha)"). */
const ONLY = { mutation: () => Object.values(T.mutations).map((m) => m.name) };
const HOLE = /\{([A-Za-z_]\w*)\}/g;
const MEMO_MAX = 5000;                    // texts worked out once (a miss, a template's answer): kept, the oldest go first
let EXACT = new Map();                    // English -> the language's text, every key (templates' too: t() looks them up)
let DONE = new Set();                     // every text of the dictionary's: given again, it is left as it is
let HEADS = new Map();                    // templates by the first letter of their text before the first hole
let TAILS = new Map();                    // those starting with a hole, by the last letter of their text
let ANY = [];                             // those with a hole at both ends
let FIX = (s) => s;                       // the language's own last touches to a filled-in text (Spanish: a el -> al)
const MEMO = new Map();
const MISSES = new Map();                 // texts with no translation met so far (for finding what is left: langMisses)

const storage = () => { try { return typeof localStorage === 'undefined' ? null : localStorage; } catch { return null; } };
const read = (k) => { try { return storage()?.getItem(k) ?? null; } catch { return null; } };
const write = (k, v) => { try { const s = storage(); if (s) { if (v == null) s.removeItem(k); else s.setItem(k, v); } } catch { /* (private mode: not kept) */ } };

/** The language chosen on this device: the Settings' choice (or a link's, below), else Spanish for a browser set to
 *  Spanish, else English. */
export function chosenLang() {
    const v = read(KEY);
    if (v && Object.hasOwn(LANGS, v)) return v;
    const nav = typeof navigator === 'undefined' ? '' : String(navigator.language || '');
    return nav.toLowerCase().startsWith('es') ? 'es' : 'en';
}

/** Whether the owner's switch 'Languages' is on: as the server last said; before its first word, as it said last time. */
export function langOn() {
    if (switchesRead()) return featureOn('lang');
    return read(OFF_KEY) !== '1';
}

/**
 * `?lang=es` in the page's address (a link to the game in Spanish): chooses that language on this device, as the
 * Settings do, and leaves the address before anything else is put in the browser's history (an older step that kept it
 * would bring it back after another choice).
 */
function takeAsked() {
    if (typeof location === 'undefined' || typeof history === 'undefined') return;
    const q = new URLSearchParams(location.search || '');
    if (!q.has('lang')) return;
    const asked = q.get('lang');
    if (Object.hasOwn(LANGS, asked)) write(KEY, asked);
    q.delete('lang');
    history.replaceState(history.state, '', `${location.pathname}${q.size ? `?${q}` : ''}${location.hash}`);
}

/** The language this page should be in now. */
const wanted = () => (langOn() ? chosenLang() : 'en');

/**
 * Chooses the language for this device (the Settings). The page must be loaded again for it to show.
 * @returns whether that changes the language in use
 */
export function chooseLang(lang) {
    if (!Object.hasOwn(LANGS, lang)) return false;
    write(KEY, lang);
    // (a language still in the address, put back there by a tool (tools/play-local.mjs): gone, not to win next time)
    if (typeof location !== 'undefined' && typeof history !== 'undefined' && new URLSearchParams(location.search).has('lang')) {
        const q = new URLSearchParams(location.search);
        q.delete('lang');
        history.replaceState(history.state, '', `${location.pathname}${q.size ? `?${q}` : ''}${location.hash}`);
    }
    return wanted() !== LANG;
}

/**
 * The server told which switches are off (js/ui/main.js): kept for the next start, before the server answers.
 * @returns whether the page is in another language than it should be now (to be loaded again)
 */
export function langMoved() {
    if (!switchesRead()) return false;
    write(OFF_KEY, featureOn('lang') ? null : '1');
    return wanted() !== LANG;
}

/** Puts the chosen language in use: its dictionary loaded and made ready. Call before drawing anything. @returns the language */
export async function startLang() {
    takeAsked();
    const lang = wanted();
    if (lang !== 'en') {
        try {
            const mod = await import(`./${lang}/index.js`);
            useLang(lang, mod.default, mod.fix);
        } catch { useLang('en'); }      // (the dictionary could not be had: English rather than nothing)
    }
    if (typeof document !== 'undefined') document.documentElement.lang = LANG;
    return LANG;
}

const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
/** A template made ready: the English as a pattern, the holes' names in order, its fixed text at both ends. */
function compile(en, out) {
    const names = [];
    let re = '^', last = 0, lit = 0;
    for (const m of en.matchAll(HOLE)) {
        const text = en.slice(last, m.index);
        // (a hole named n, n2, n3...: a number or a span of them, 1,234 or 16-20; one of ONLY: one of its words; any other: any text)
        const only = Object.hasOwn(ONLY, m[1]) ? `(${ONLY[m[1]]().map(esc).join('|')})` : null;
        re += `${esc(text)}${/^n\d*$/.test(m[1]) ? '([-+]?\\d[\\d,.]*(?:[-–]\\d[\\d,.]*)?)' : only || '([\\s\\S]+?)'}`;
        lit += text.length;
        names.push(m[1]);
        last = m.index + m[0].length;
    }
    const tail = en.slice(last);
    lit += tail.length;
    const head = en.slice(0, en.search(/\{[A-Za-z_]\w*\}/));
    const weak = (en.replace(HOLE, '').match(/[A-Za-z]/g) || []).length < 3;
    const nums = names.filter((x) => /^n\d*$/.test(x)).length;
    return { re: new RegExp(`${re}${esc(tail)}$`), names, head, tail, lit, nums, min: lit + names.length, out, weak };
}
const add = (map, key, tp) => { if (!map.has(key)) map.set(key, []); map.get(key).push(tp); };
const bySize = (a, b) => b.lit - a.lit || b.nums - a.nums;       // (the most fixed text first: the most particular; then numbers)

/**
 * Puts a language in use with its dictionary (tests call it; the page, startLang). 'en': English, nothing translated.
 * `fix`: the language's last touches to a text whose holes were filled in.
 */
export function useLang(lang, dict = {}, fix = null) {
    LANG = Object.hasOwn(LANGS, lang) ? lang : 'en';
    TRANSLATING = LANG !== 'en';
    EXACT = new Map();
    DONE = new Set();
    HEADS = new Map();
    TAILS = new Map();
    ANY = [];
    FIX = fix || ((s) => s);
    MEMO.clear();
    MISSES.clear();
    if (!TRANSLATING) return;
    for (const [en, out] of Object.entries(dict)) {
        if (typeof out !== 'string' || !out) continue;
        EXACT.set(en, out);
        DONE.add(out);
        if (!en.includes('{') || !/\{[A-Za-z_]\w*\}/.test(en)) continue;
        const tp = compile(en.trim(), out.trim());      // (tr() matches a text without the spaces round it, then puts them back)
        if (tp.head) add(HEADS, tp.head[0], tp);
        else if (tp.tail) add(TAILS, tp.tail[tp.tail.length - 1], tp);
        else ANY.push(tp);
    }
    for (const list of [...HEADS.values(), ...TAILS.values(), ANY]) list.sort(bySize);
}

/** What MEMO keeps for a text with no translation: tr() gives it back as it is, and it counts as unknown in a template
 *  (else a name met alone once would make a weak template's half-English: 'Bob', then 'a Bob' as 'un Bob'). */
const UNKNOWN = Symbol('unknown');
function remember(s, out) {
    for (const k of out === s || out === UNKNOWN ? [s] : [s, out]) {
        if (MEMO.size >= MEMO_MAX) MEMO.delete(MEMO.keys().next().value);
        MEMO.set(k, out);           // (and a translation met again is left as it is)
    }
}
function miss(s) {
    if (MISSES.size < 2000 || MISSES.has(s)) MISSES.set(s, (MISSES.get(s) || 0) + 1);
}

/** The best template for `s` with its values filled in (each translated, `depth` deep), or null. */
function byTemplate(s, depth) {
    const found = [];
    for (const list of [HEADS.get(s[0]), TAILS.get(s[s.length - 1]), ANY]) {
        if (!list) continue;
        for (const tp of list) {
            if (s.length < tp.min || !s.startsWith(tp.head) || !s.endsWith(tp.tail)) continue;
            const m = tp.re.exec(s);
            if (m) { found.push([tp, m]); if (!tp.weak) break; }     // (sorted: only less particular ones follow)
        }
    }
    if (found.length > 1) found.sort((a, b) => bySize(a[0], b[0]));
    for (const [tp, caught] of found) {
        const values = {};
        let ok = true;
        tp.names.forEach((name, i) => {
            // (a weak template glues words: a value of its with no word is a wrong cut, "+1" as a rarity in "Pack, +1 Pack")
            if (tp.weak && !/^n\d*$/.test(name) && !WORD.test(caught[i + 1])) { ok = false; return; }
            const v = PLAIN.has(name) ? caught[i + 1] : known(caught[i + 1], depth + 1);
            if (v === null) { if (tp.weak) ok = false; else values[name] = caught[i + 1]; } else values[name] = v;
        });
        if (ok) return FIX(tp.out.replace(HOLE, (hole, name) => (Object.hasOwn(values, name) ? values[name] : hole)));
    }
    return null;
}

/** A text's translation when the dictionary has one (a value caught by a template, a part of a list), else null. */
function known(v, depth) {
    if (!WORD.test(v)) return v;
    const x = EXACT.get(v) ?? MEMO.get(v);
    if (x === UNKNOWN) return null;
    if (x !== undefined) return x;
    if (DONE.has(v)) return v;
    if (depth > 3) return null;
    const y = byTemplate(v, depth);
    if (y !== null) return y;
    // (a list: each of it)
    if (v.includes(', ')) {
        const parts = v.split(', ').map((part) => known(part, depth + 1));
        if (parts.every((p) => p !== null)) return parts.join(', ');
    }
    return null;
}
/** A value caught by a template (or given to t()), translated when the dictionary knows it, else as it is. */
const value = (v, depth) => known(v, depth) ?? v;

/** A finished English text in the language in use (English: itself). */
export function tr(text) {
    if (!TRANSLATING) return text;
    const s = typeof text === 'string' ? text : String(text);
    if (!WORD.test(s)) return s;
    let out = EXACT.get(s);
    if (out !== undefined) return out;
    out = MEMO.get(s);
    if (out === UNKNOWN) return s;
    if (out !== undefined) return out;
    if (DONE.has(s)) return s;
    // (the words without the spaces round them: a piece of a line, ' coins')
    const from = s.search(/\S/);
    let to = s.length;
    while (to > from && /\s/.test(s[to - 1])) to--;
    const core = s.slice(from, to);
    let x = core.length === s.length ? undefined : EXACT.get(core);
    if (x === undefined) x = byTemplate(core, 0);
    // (a list of things each known: "Forge, Plaza", "3 creatures, 1 blessing")
    if (x === null && core.includes(', ')) x = known(core, 1);
    // (a label: "Fireball:", its words known)
    if (x === null && core.length > 1 && core.endsWith(':')) { const y = known(core.slice(0, -1), 1); if (y !== null) x = `${y}:`; }
    if (x === null || x === undefined) { miss(core); remember(s, UNKNOWN); return s; }
    out = s.slice(0, from) + x + s.slice(to);
    remember(s, out);
    return out;
}

/** A text written in code, in the language in use, with its {holes} filled in from `vars` (English: the key, filled in).
 *  `ctx`: which meaning of the English, when it has two (the dictionary's key is then 'ctx::English'). */
export function t(key, vars = null, ctx = null) {
    let s = key, x;
    if (TRANSLATING) {
        const k = ctx ? `${ctx}::${key}` : key;
        x = EXACT.get(k);
        if (x === undefined) miss(k); else s = x;
    }
    if (vars) s = s.replace(HOLE, (hole, name) => (vars[name] == null ? hole : TRANSLATING && !PLAIN.has(name) ? value(String(vars[name]), 1) : String(vars[name])));
    if (TRANSLATING) {
        if (vars) s = FIX(s);
        remember(s, x === undefined ? UNKNOWN : s);       // (passed to h() after: left as it is)
    }
    return s;
}

/** A text put together in code from t() pieces ("Golpea a ... . Quema a ..."), already in the language in use: h() leaves
 *  it as it is (and it is not listed as having no translation). @returns the text */
export function said(s) {
    if (TRANSLATING && typeof s === 'string' && s) remember(s, s);
    return s;
}

/** The texts met with no translation so far, with how often: [[text, n]], most first (to find what is left). */
export const langMisses = () => [...MISSES].sort((a, b) => b[1] - a[1]);
