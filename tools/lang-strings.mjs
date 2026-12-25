// Finds the text a person reads in the game's code: every string and template literal of a file, with the ones that
// look like words on screen (prose) marked. Used by tools/lang-missing.mjs (what has no translation yet) and by
// tests/lang.test.js (the screens done in Spanish must stay done). No dependencies: a small JS tokenizer and rules
// of thumb, tuned on this repo's code. Code-like strings (classes, ids, paths, keys) are left out; a few false
// finds are listed in the test's ignore list.
import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

// words after which a '/' starts a regular expression, not a division
const BEFORE_REGEX = new Set(['return', 'typeof', 'case', 'do', 'else', 'in', 'of', 'new', 'delete', 'void', 'throw', 'yield', 'await', 'instanceof']);
const ESC = { n: '\n', t: '\t', r: '\r', b: '\b', f: '\f', v: '\v', 0: '\0' };

/**
 * Every literal of a source file: { kind: 'str' | 'tpl', text, line, before, after }. A template's expressions are
 * written `{}` in its text (`You need ${n} coins.` is 'You need {} coins.'); the strings inside them are literals too.
 */
export function literals(src) {
    const out = [];
    const N = src.length;
    let i = 0;
    let line = 1;
    let prev = null;                 // the last token: { t: 'id' | 'num' | 'str' | 'punct', v }
    let nest = 0;                    // how deep in templates' ${} the scan is (a literal there is a piece of a text)
    const regexOk = () => !prev || (prev.t === 'punct' ? !')]'.includes(prev.v) : prev.t === 'id' ? BEFORE_REGEX.has(prev.v) : false);
    const ctx = (from, to) => ({ before: src.slice(Math.max(0, from - 80), from), after: src.slice(to, to + 40) });
    function escape() {               // at a backslash: the character it stands for
        const c = src[i + 1];
        if (c === '\n') { line++; i += 2; return ''; }
        if (c === 'u') {
            if (src[i + 2] === '{') { const end = src.indexOf('}', i); const s = String.fromCodePoint(parseInt(src.slice(i + 3, end), 16)); i = end + 1; return s; }
            const s = String.fromCharCode(parseInt(src.slice(i + 2, i + 6), 16)); i += 6; return s;
        }
        if (c === 'x') { const s = String.fromCharCode(parseInt(src.slice(i + 2, i + 4), 16)); i += 4; return s; }
        i += 2;
        return ESC[c] ?? c;
    }
    function quoted(q) {
        const from = i, at = line;
        i++;
        let s = '';
        while (i < N && src[i] !== q) {
            if (src[i] === '\\') { s += escape(); continue; }
            if (src[i] === '\n') break;           // (an unclosed string: stop at the line's end)
            s += src[i++];
        }
        i++;
        out.push({ kind: 'str', text: s, line: at, nested: nest > 0, ...ctx(from, i) });
        prev = { t: 'str' };
    }
    function template() {
        const from = i, at = line;
        i++;
        const parts = [''];
        while (i < N) {
            const c = src[i];
            if (c === '\\') { parts[parts.length - 1] += escape(); continue; }
            if (c === '`') { i++; break; }
            if (c === '$' && src[i + 1] === '{') {
                i += 2;
                nest++;
                code(true);
                nest--;
                i++;                               // (the closing brace)
                parts.push('');
                continue;
            }
            if (c === '\n') line++;
            parts[parts.length - 1] += c;
            i++;
        }
        out.push({ kind: 'tpl', text: parts.join('{}'), line: at, nested: nest > 0, ...ctx(from, i) });
        prev = { t: 'str' };
    }
    function regex() {
        i++;
        let cls = false;
        while (i < N) {
            const c = src[i];
            if (c === '\\') { i += 2; continue; }
            if (c === '\n') break;
            if (cls) { if (c === ']') cls = false; } else if (c === '[') cls = true; else if (c === '/') { i++; break; }
            i++;
        }
        while (i < N && /[a-z]/i.test(src[i])) i++;
        prev = { t: 'num' };
    }
    function code(inside) {          // `inside` a template's ${}: stops at its closing brace
        let depth = 0;
        while (i < N) {
            const c = src[i];
            if (c === '\n') { line++; i++; continue; }
            if (c === ' ' || c === '\t' || c === '\r') { i++; continue; }
            if (c === '/' && src[i + 1] === '/') { while (i < N && src[i] !== '\n') i++; continue; }
            if (c === '/' && src[i + 1] === '*') {
                const end = src.indexOf('*/', i + 2);
                const stop = end < 0 ? N : end + 2;
                for (let k = i; k < stop; k++) if (src[k] === '\n') line++;
                i = stop;
                continue;
            }
            if (c === '\'' || c === '"') { quoted(c); continue; }
            if (c === '`') { template(); continue; }
            if (c === '/' && regexOk()) { regex(); continue; }
            if (/[A-Za-z_$]/.test(c)) {
                let j = i + 1;
                while (j < N && /[\w$]/.test(src[j])) j++;
                prev = { t: 'id', v: src.slice(i, j) };
                i = j;
                continue;
            }
            if (/[0-9]/.test(c)) {
                let j = i + 1;
                while (j < N && /[\w.]/.test(src[j])) j++;
                prev = { t: 'num' };
                i = j;
                continue;
            }
            if (c === '{') depth++;
            if (c === '}') {
                if (inside && depth === 0) return;
                depth--;
            }
            prev = { t: 'punct', v: c };
            i++;
        }
    }
    code(false);
    return out;
}

// ---- which literals are words on screen
// (before the literal) an object key, an argument or a comparison whose value is code: a class, an id, a path...
const CODE_KEY = /(?:^|[\s{,(])['"]?(?:class|cls|className|id|type|src|href|role|style|autocomplete|inputmode|enterkeyhint|pic|sprite|art|anim|icon|cursor|loading|decoding|draggable|method|rel|pattern|accept|spellcheck|translate|lang|tabindex|hidden|data-[\w-]+|aria-(?:hidden|live|modal|current|pressed|expanded|controls|labelledby|describedby|haspopup|orientation|selected|checked|disabled|atomic|relevant|level|valuenow|valuemin|valuemax))['"]?\s*:\s*$/;
const CODE_CALL = /(?:^|[^\w$])(?:querySelector|querySelectorAll|closest|matches|getElementById|createElement|addEventListener|removeEventListener|dispatchEvent|getAttribute|hasAttribute|removeAttribute|toggleAttribute|getItem|setItem|removeItem|getPropertyValue|removeProperty|setProperty|matchMedia|import|require|postMessage|startsWith|endsWith|indexOf|lastIndexOf|split|padStart|padEnd|localeCompare|fetch|URL|Worker|Event|CustomEvent|getContext|toggle|contains|add|remove|has|get|delete|set|replace|replaceAll|test|exec|match|search|includes|pix|icon|sceneArt|art|asset|play|preload|load|open|go|travel|pointAt|firstVisit|isOpen|unlockLevel|featureOn|offSwitch|liveOff|setFeature|boostOn|dispatch|act|ask|statsOf|id|on|off|emit|once|send|track|keyOf|hasNote|scroll\w*|focus|setSprite|setPointerCapture|animate|h|createTextNode|String\.raw|JSON\.parse|atob|btoa|Symbol|cssVar|cssEscape)\s*(?:\?\.)?\(\s*$/;
const CODE_ARG = /(?:setAttribute|toggleAttribute|setProperty|classList\.\w+|dataset)\s*\(\s*['"][^'"]*['"]\s*,\s*$/;
const CODE_ATTR = /setAttribute\(\s*['"](?:class|id|role|src|href|type|data-[\w-]+|style|tabindex|hidden|draggable|for|translate|lang|aria-hidden|aria-live|aria-modal|aria-current|aria-pressed|aria-expanded)['"]\s*,\s*$/;
const COMPARE_BEFORE = /(?:===|!==|==|!=|\bcase|\bin|\binstanceof|\bfrom|\bimport|\bexport\s+\*\s+from|=>\s*\w+\s*===)\s*$/;
const COMPARE_AFTER = /^\s*(?:===|!==|==|!=|in\b)/;
const PROP_SET = /\.(?:className|id|type|src|href|key|dataset\.\w+|tagName|name|cursor|display|position|textAlign|fillStyle|strokeStyle|font|lineJoin|lineCap|globalCompositeOperation|imageSmoothingQuality|textBaseline|direction|filter|transform|transition|background|color|width|height|left|top|right|bottom|margin|padding|opacity|visibility|overflow|pointerEvents|zIndex|hash|search|pathname|scrollBehavior|lang|translate|value)\s*=\s*$/;

/** Whether the text of a literal (`{}` for a template's expressions) reads as words a person sees. */
export function proseText(text) {
    const t = text.replace(/\{\}/g, ' ').replace(/\s+/g, ' ').trim();
    if (!/[A-Za-z]{2}/.test(t)) return false;                                          // (no word in it)
    if (/^(?:https?:|mailto:|data:|blob:|\.{0,2}\/|assets\/|js\/|css\/|tools\/|server\/)/.test(t)) return false;   // a path or an address
    if (!/\s/.test(t) && (/\.(?:png|jpe?g|gif|webp|svg|js|mjs|css|json|html|mp3|ogg|wav|ts)\b/.test(t) || /\//.test(t))) return false;
    if (/^--|^@|^#[\w-]+$|^\.[a-z]/.test(t)) return false;                              // css: a variable, a rule, a selector
    if (/[{};]/.test(text.replace(/\{\}/g, '')) && /[\w-]+\s*:\s*[^ ]/.test(t)) return false;   // css text
    // one word in small letters, or an identifier (but a word after or before a value, "{} cards", is words)
    if (/^[a-z][\w$]*$/.test(t) && !/^\{\} [a-z]+$|^[a-z]+ \{\}$/.test(text.trim())) return false;
    if (/^[a-z][\w$]*(?:\.[\w$]+)+$/.test(t)) return false;                            // a dotted name (a storage key)
    if (/^-*[\w$]+(?:[-_]+[\w$]+)*-*$/.test(t) && /[-_]/.test(t) && !/^[A-Z][a-z]/.test(t)) return false;     // a class, an id ('btn--go', 'gear-guest', '-winter')
    if (!/\s/.test(t) && /\.\.|^[.\w#]*\.[.\w#]*$/.test(t) && !/^[A-Z][a-z]+(?:\.|\.\.\.)$/.test(t)) return false;     // a row of a pixel picture ('..wK..'), a dotted key
    if (/^[a-z0-9_-]+(?: [a-z0-9_-]+)+$/.test(t) && /(?:^| )[a-z0-9]+(?:-|_)[a-z0-9_-]*(?: |$)/.test(t) && !/[-_]$/.test(t)) {
        if (t.split(' ').every((w) => /[-_]/.test(w) || w.length <= 3 || /^is-/.test(w))) return false;            // class lists ('btn btn--go')
    }
    if (/^[a-z]+(?:[A-Z][a-z0-9]*)+$/.test(t)) return false;                             // camelCase ('startBattle')
    if (/^[A-Z][a-z]+(?:[A-Z][a-z0-9]*)+$/.test(t)) return false;                        // PascalCase ('ArrowLeft', 'HTMLElement')
    if (/^(?:Escape|Enter|Tab|Space|Backspace|Delete|Shift|Control|Alt|Meta|Home|End|PageUp|PageDown|Infinity|NaN|GET|POST|PUT|PATCH|DELETE|UTF-8|Content-Type|Authorization|Bearer|Error|TypeError|RangeError|Date|Object|Array|Promise|Math|JSON|Number|String|Boolean|Map|Set|Symbol|Proxy|Reflect|WeakMap|WeakSet|BigInt|Intl|URL|Worker)$/.test(t)) return false;
    if (/^\d[\d.,]*\s*(?:px|em|rem|vh|vw|vmin|vmax|ms|s|fr|deg|%)?(?:\s+\d[\d.,]*\s*(?:px|em|rem|vh|vw|ms|s|fr|deg|%)?)*$/.test(t)) return false;   // sizes
    if (/^(?:\d+(?:px|%)?\s*){1,4}$/.test(t)) return false;
    if (/^[a-z-]+\([^)]*\)(?:\s+[a-z-]+\([^)]*\))*$/.test(t)) return false;                 // css functions ('translate(2px)')
    if (/^(?:steps|cubic-bezier|rgba?|hsla?|linear-gradient|radial-gradient|url|var|calc|drop-shadow)\(/.test(t)) return false;
    if (/^[\w-]+=[\w-]*$/.test(t)) return false;                                         // a query ('a=1')
    if (/^[0-9a-f]{16,}$/i.test(t)) return false;                                       // a fingerprint (js/data/build.js FILES: a hash starting with a digit read as words)
    return true;
}

/** Whether a literal, in its place in the code, is words on screen. */
export function isProse(lit) {
    if (!proseText(lit.text)) return false;
    const b = lit.before.replace(/\s+$/, '');
    const before = `${b} `;
    if (CODE_KEY.test(before.trimEnd()) || CODE_CALL.test(before) || CODE_ATTR.test(before) || COMPARE_BEFORE.test(b) || COMPARE_AFTER.test(lit.after) || PROP_SET.test(b)) return false;
    if (/[{,]\s*$/.test(b) && /^\s*:/.test(lit.after)) return false;                     // an object's key
    if (/\[\s*$/.test(b) && /^\s*\]\s*[=(]/.test(lit.after)) return false;               // obj['key'] = ...
    if (/\bconsole\.\w+\(\s*$/.test(b)) return false;                                   // (a line for the developer)
    return true;
}

/** The prose of a source text: [{ text, line, kind, nested }]. */
export function proseOf(src) {
    return literals(src).filter(isProse).map(({ text, line, kind, nested }) => ({ text, line, kind, nested }));
}

/** A key's shape for comparing with the code's literals: its placeholders as `{}`, its ends trimmed. */
export const shapeOf = (key) => key.replace(/^\w+::/, '').replace(/\{[A-Za-z_]\w*\}/g, '{}').trim();      // (a 'ctx::' key: its English)

/** The page's source files (js/ and index.html's scripts are not counted), with forward slashes, sorted. */
export function pageSources(root = ROOT, dirs = ['js']) {
    const out = [];
    const walk = (rel) => {
        for (const e of readdirSync(join(root, rel), { withFileTypes: true })) {
            const path = `${rel}/${e.name}`;
            if (e.isDirectory()) { if (path !== 'js/lang') walk(path); }
            else if (path.endsWith('.js')) out.push(path);
        }
    };
    for (const d of dirs) walk(d);
    return out.sort();
}

/** The prose of a file of the repo. */
export const proseOfFile = (file, root = ROOT) => proseOf(readFileSync(join(root, file), 'utf8'));

/**
 * The part of a file each line is in, by name: a top-level function or const, or a `case 'name':` of a switch at the
 * top level of one (js/game/ops.js's moves: 'buyPack'). @returns line number -> name ('' before the first)
 */
export function blocksOf(src) {
    const names = [''];
    let at = '';
    for (const text of src.split('\n')) {
        const m = /^(?:export\s+)?(?:async\s+)?function\s*\*?\s*([\w$]+)/.exec(text) || /^(?:export\s+)?(?:const|let)\s+([\w$]+)\s*=/.exec(text)
            || /^ {8}case '([\w$]+)':/.exec(text);
        if (m) at = m[1];
        names.push(at);
    }
    return names;
}

// ---- what a dictionary covers
const esc = (t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * Whether the code's texts have a translation, against a dictionary's keys: `covers(text, nested, fillers)` for a
 * literal's text (`{}` for the code's values). A text is covered when a key has its shape. One with values in it is
 * also covered by a key that is the text with each value put in as a value ({name}), or as nothing, or as one of
 * `fillers` (the other literals of the same file: 'Stage {}{}{}' with ', boss' is 'Stage {n}, boss'). A piece of a
 * text (inside a template's ${}, or starting or ending with a space or a mark) is covered when some key holds it.
 */
export function coverage(keys) {
    const shapes = [...new Set([...keys].map(shapeOf))];
    const exact = new Set(shapes);
    return function covers(text, nested = false, fillers = []) {
        const shape = shapeOf(text);          // (a t() key's own {holes} too)
        if (exact.has(shape)) return true;
        const piece = nested || /^[\s,.;:!?)·+(–—-]|\s$/.test(text);
        if (shape.includes('{}')) {
            const alts = [...new Set(fillers.map((f) => f.trim() === f ? f : f))].filter((f) => f && f.length <= 80 && !f.includes('\n')).sort((a, b) => b.length - a.length).map(esc);
            const hole = `(?:\\{\\}|${[...alts, '(?!)'].join('|')})*?`;
            const whole = new RegExp(`^${shape.split('{}').map(esc).join(hole)}$`);
            const head = shape.slice(0, shape.indexOf('{}'));
            if (shapes.some((k) => k.startsWith(head) && whole.test(k))) return true;
        }
        if (!piece) return false;
        const inside = new RegExp(shape.split('{}').map(esc).join('[\\s\\S]*?'));
        return shapes.some((k) => inside.test(k));
    };
}

/** The texts of every literal of a source (code too): what a template's values may be (coverage's `fillers`). */
export const fillersOf = (src) => [...new Set(literals(src).map((l) => l.text))];

/** The literals of a file, by block (blocksOf), that are prose: [{ text, line, block, nested }]. */
export function proseByBlock(file, root = ROOT) {
    const src = readFileSync(join(root, file), 'utf8');
    const blocks = blocksOf(src);
    const fillers = fillersOf(src);
    return proseOf(src).map((x) => ({ ...x, block: blocks[x.line], fillers }));
}

/**
 * Every area's texts and whether each is done, by a language's areas (js/lang/<lang>/index.js AREAS) and its dictionary:
 * { area: { files: { file: [{ text, line, done }] } } }. A text is done when the dictionary covers it or its area's KEEP
 * has it; js/game/ops.js is shared out by its moves (an area's OPS), and a file no area names is '(no area)'.
 */
export function survey(AREAS, dict, root = ROOT) {
    const covers = coverage(Object.keys(dict));
    const keep = new Set(Object.values(AREAS).flatMap((a) => a.KEEP || []));
    const done = (x) => keep.has(x.text.trim()) || covers(x.text, x.nested, x.fillers);
    const out = {};
    const owned = new Map();
    for (const [name, area] of Object.entries(AREAS)) for (const f of area.FILES || []) owned.set(f, name);
    const opsOf = new Map();
    for (const [name, area] of Object.entries(AREAS)) for (const b of area.OPS || []) opsOf.set(b, name);
    const add = (area, file, list) => { ((out[area] ||= { files: {} }).files[file] ||= []).push(...list); };
    const english = new Set(Object.values(AREAS).flatMap((a) => a.ENGLISH || []));
    for (const file of pageSources(root)) {
        if (english.has(file)) continue;
        const lits = proseByBlock(file, root).map((x) => ({ ...x, done: done(x) }));
        if (file === 'js/game/ops.js') {
            // (the moves' messages: each move's are the area's that names it in OPS; the rest, no area's yet)
            for (const x of lits) add(opsOf.get(x.block) || '(no area)', `${file} ${x.block || '(top)'}`, [x]);
            continue;
        }
        add(owned.get(file) || '(no area)', file, lits);
    }
    return out;
}
