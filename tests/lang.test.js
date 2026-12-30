// The game in Spanish (js/lang): the dictionary's rules, tr() and t(), the hooks in js/ui/dom.js, and what is done.
//
// Done in full (part A, 2026-12-25): the areas marked STRICT in js/lang/es/*.js. Every text tools/lang-strings.mjs
// finds in their files, and in their moves of js/game/ops.js, must have its Spanish (or be in the area's KEEP list):
//   core      js/ui/main.js, dom.js, purse.js, xplist.js, update.js, keys.js, store.js, cloud.js, platform.js, clock.js,
//             looks.js, hero.js, preload.js, js/ui/screens/settings.js, level.js; js/data/features.js, build.js,
//             version.js, cloud.js, tuning/level.js; js/game/player.js, rng.js, idle.js, season.js, rewards.js,
//             stock.js, cardrows.js, ai.js, fightstats.js, preview.js; ops: applyOp checkOp noBattle addCards
//             setProfile seePlace rateArt
//   map       js/ui/screens/map.js, places.js, scenes.js, world.js, locks.js, path.js, walkask.js;
//             js/data/worldmap.js, outpost.js; ops: sceneCheck
//   tutorial  js/ui/notes.js, js/game/profile.js
//   loading   js/ui/loading.js
//   packs     js/ui/screens/shop.js, packs.js; js/game/shop.js, packs.js; js/data/tuning/shop.js; ops: openPack buyPack
//   cards     js/ui/card.js, elements.js, cardmenu.js, js/ui/screens/cards.js; js/game/describe.js, cards.js;
//             js/data/tuning.js; ops: lockCard feed
//   names     js/data/cards.js, families.js (every card's name, ability and passive)
//   chest     js/ui/screens/chest.js, squad.js, js/ui/loadouts.js; ops: setSquad autoSquad setTeam setLoadout useItem
//   battle    js/ui/cave.js, arena.js, board.js, js/ui/screens/battle.js, play.js; js/data/cave.js, statuses.js;
//             js/game/stages.js, battle.js, effects.js; ops: startBattle battleAction finishBattle leaveBattle farm
//             tick dismissAway setting
// The other areas (part B) are counted by node tools/lang-missing.mjs and held to it once their STRICT is true.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, existsSync, readFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { useLang, tr, t, langMisses, chosenLang, LANGS, TRANSLATING } from '../js/lang/index.js';
import * as es from '../js/lang/es/index.js';
import { survey, ROOT } from '../tools/lang-strings.mjs';
import { CARDS, CARD_IDS } from '../js/data/cards.js';
import { SWITCHES } from '../js/data/features.js';
import { creatureText, attachmentText, abilityFace, passiveFace, blessingFace, blessingRangeFace, moveLine, familyText, elementLine }
    from '../js/game/describe.js';

// just enough of a page for js/ui/dom.js: elements with attributes and text children
class Text { constructor(s) { this.nodeType = 3; this.data = String(s); } get textContent() { return this.data; } }
class El {
    constructor(tag) { Object.assign(this, { nodeType: 1, tag, kids: [], attrs: {}, dataset: {}, className: '', style: { setProperty() {} } }); }
    setAttribute(k, v) { this.attrs[k] = String(v); }
    getAttribute(k) { return this.attrs[k] ?? null; }
    addEventListener() {}
    append(...kids) { this.kids.push(...kids); }
    get textContent() { return this.kids.map((k) => k.textContent).join(''); }
    set textContent(s) { this.kids = [new Text(s)]; }
}
globalThis.document ??= { createElement: (tag) => new El(tag), createTextNode: (s) => new Text(s) };
const { h, setText } = await import('../js/ui/dom.js');

const HOLES = /\{[A-Za-z_]\w*\}/g;
const holes = (s) => (s.match(HOLES) || []).sort().join(' ');

// a small dictionary of its own, for the rules of tr() and t()
const SMALL = {
    'Shop': 'Tienda',
    'Fox': 'Zorro',
    'Cancel': 'Cancelar',
    'Fireball': 'Bola de fuego',
    'Feed {name}': 'Alimentar a {name}',
    'a {pack}': 'un {pack}',
    'Starter Pack': 'Sobre Inicial',
    'It held {what}!': '¡Traía {what}!',
    '{n} coins': '{n} monedas',
    'Stage {n}': 'Etapa {n}',
    'Stage {n}, boss': 'Etapa {n}, jefe',
    'From {place}': 'De {place}',
    'the Lake': 'el Lago',
    'Found by {player}': 'Encontrado por {player}',
    'Wave': 'Ola',
    'greet::Wave': 'Saludar',
    '{mutation} {name}': '{name} ({mutation})',
    'Golden': 'Dorado',
    'Most': 'Cantidad',
    '+{n} {pack}': '+{n} {pack}',
    '{name}, {rarity} {kind}': '{name}, {kind} {rarity}',
    ' {name} edition': ' Edición {name}',
};

test('every area of Spanish is in js/lang/es/index.js, and no English is in two of them', () => {
    const files = readdirSync(new URL('../js/lang/es/', import.meta.url)).filter((f) => f.endsWith('.js') && f !== 'index.js').map((f) => f.slice(0, -3));
    assert.deepEqual(Object.keys(es.AREAS).sort(), files.sort(), 'each file of js/lang/es is an area in its index');
    const where = new Map();
    for (const [area, mod] of Object.entries(es.AREAS)) {
        assert.ok(Array.isArray(mod.FILES) && typeof mod.STRICT === 'boolean', `${area}: FILES and STRICT`);
        for (const f of mod.FILES) assert.ok(existsSync(new URL(`../${f}`, import.meta.url)), `${area}: ${f} is there`);
        for (const key of Object.keys(mod.default)) where.set(key, [...(where.get(key) || []), area]);
    }
    const twice = [...where].filter(([, list]) => list.length > 1).map(([key, list]) => `"${key}" (${list.join(', ')})`);
    assert.deepEqual(twice, [], 'one key lives in one area file only');
    assert.equal(Object.keys(es.default).length, where.size, 'the index puts them all together');
});

test('each Spanish text has its English text\'s {holes} and spaces at its ends, and none is empty', () => {
    const bad = [];
    for (const [area, mod] of Object.entries(es.AREAS)) {
        for (const [en, out] of Object.entries(mod.default)) {
            const why = typeof out !== 'string' || !out.trim() ? 'empty'
                : holes(en) !== holes(out) ? `holes ${holes(en) || '-'} / ${holes(out) || '-'}`
                    : /^\s/.test(en) !== /^\s/.test(out) || /\s$/.test(en) !== /\s$/.test(out) ? 'spaces at the ends'
                        : en.includes('::') && !/^[a-z]+::\S/.test(en) ? 'a context is a lowercase word before ::' : null;
            if (why) bad.push(`${area}: "${en}" -> "${out}": ${why}`);
        }
    }
    assert.deepEqual(bad, []);
});

test('English: every text as it is; t() only fills in its holes', () => {
    useLang('en');
    assert.equal(TRANSLATING, false);
    for (const s of ['Shop', 'Feed Fox', ' coins', 'Stage 3, boss', '']) assert.equal(tr(s), s);
    assert.equal(t('Level {n}!', { n: 3 }), 'Level 3!');
    assert.equal(t('Wave', null, 'greet'), 'Wave');
    assert.equal(t('{a} and {b}', { a: 'x' }), 'x and {b}', 'a value not given leaves its hole');
    assert.deepEqual(langMisses(), []);
});

test('tr(): exact, by template, its values translated, lists, labels; a weak template only where all is known', () => {
    useLang('es', SMALL, es.fix);
    assert.equal(tr('Shop'), 'Tienda');
    assert.equal(tr(' Shop  '), ' Tienda  ', 'the spaces round a piece stay');
    assert.equal(tr('Stage 12'), 'Etapa 12');
    assert.equal(tr('Stage 1,234, boss'), 'Etapa 1,234, jefe', 'the template with more of its own text wins');
    assert.equal(tr('Feed Fox'), 'Alimentar a Zorro', 'a caught value with its own translation');
    assert.equal(tr('Feed Bob'), 'Alimentar a Bob', 'a value with none stays');
    assert.equal(tr('It held a Starter Pack!'), '¡Traía un Sobre Inicial!', 'templates inside templates');
    assert.equal(tr('a Starter Pack'), 'un Sobre Inicial');
    assert.equal(tr('a Bob'), 'a Bob', 'a weak template ("a {pack}") never makes half-Spanish');
    assert.equal(tr('From the Lake'), 'Del Lago', 'de el -> del');
    assert.equal(tr('Shop, Fox'), 'Tienda, Zorro', 'a list of known things');
    assert.equal(tr('Shop, Bob'), 'Shop, Bob', 'a list with something unknown stays');
    assert.equal(tr('Fireball:'), 'Bola de fuego:', 'a label');
    assert.equal(tr('Found by Fox'), 'Encontrado por Fox', 'a player\'s name ({player}) is never translated');
    assert.equal(tr('12 / 40'), '12 / 40', 'no letters: nothing to do');
    assert.equal(tr(tr('Feed Fox')), 'Alimentar a Zorro', 'a translation met again stays as it is');
    assert.ok(langMisses().some(([s]) => s === 'a Bob'), 'what had no translation is listed');
    assert.equal(tr('Golden Fox'), 'Zorro (Dorado)', 'a mutated card');
    assert.equal(tr('Most Fox'), 'Most Fox', '{mutation} catches a mutation\'s name only, not any word');
    assert.equal(tr('Golden Bob'), 'Golden Bob', 'and its card must be known');
    assert.equal(tr('Ann'), 'Ann');
    assert.equal(tr('a Ann'), 'a Ann', 'a text met with no translation is no translation of itself to a weak template after');
    assert.equal(t('Nope {n}', { n: 2 }), 'Nope 2');
    assert.equal(tr('a Nope 2'), 'a Nope 2', 'nor is what t() could not translate');
    assert.equal(tr(' Fox edition'), ' Edición Zorro', 'a template written with a space at its start (a piece of a line) is found too');
    assert.equal(tr('+10 Starter Pack, +1 Starter Pack'), '+10 Sobre Inicial, +1 Sobre Inicial', 'a weak template\'s text holes catch words: "+1" is no rarity');
    useLang('en');
});

test('t(): a key in code, its values translated (a player\'s name not), its context', () => {
    useLang('es', SMALL, es.fix);
    assert.equal(t('Feed {name}', { name: 'Fox' }), 'Alimentar a Zorro');
    assert.equal(t('From {place}', { place: 'the Lake' }), 'Del Lago');
    assert.equal(t('Found by {player}', { player: 'Fox' }), 'Encontrado por Fox');
    assert.equal(t('Wave', null, 'greet'), 'Saludar');
    assert.equal(tr('Wave'), 'Ola', 'the same English with its other meaning');
    assert.equal(t('Not in it {n}', { n: 2 }), 'Not in it 2', 'a key with no Spanish: the English, filled in');
    assert.ok(langMisses().some(([s]) => s === 'Not in it {n}'));
    useLang('en');
});

test('h(), append() and setText() put the words in the language in use, except under translate="no"', () => {
    useLang('es', SMALL, es.fix);
    const p = h('p', { title: 'Shop', 'aria-label': 'Feed Fox', class: 'Shop' }, 'Shop', ' ', 'Fox');
    assert.equal(p.textContent, 'Tienda Zorro');
    assert.equal(p.attrs.title, 'Tienda');
    assert.equal(p.attrs['aria-label'], 'Alimentar a Zorro');
    assert.equal(p.className, 'Shop', 'a class is code');
    const name = h('b', { translate: 'no', title: 'Fox' }, 'Fox');
    assert.equal(name.textContent, 'Fox', 'a player named Fox stays Fox');
    assert.equal(name.attrs.title, 'Fox');
    setText(p, 'Cancel');
    assert.equal(p.textContent, 'Cancelar');
    setText(name, 'Shop');
    assert.equal(name.textContent, 'Shop');
    useLang('en');
    assert.equal(h('p', { title: 'Shop' }, 'Shop').textContent, 'Shop');
});

test('a job\'s gift (the townsfolk\'s window, the order board) in Spanish: its count apart, so its name is said (bug hunt 6)', async () => {
    const { giftEl } = await import('../js/ui/bonus.js');
    useLang('es', es.default, es.fix);
    assert.equal(giftEl({ cards: { copper_ingot: 1 } }).textContent, 'x1 Lingote de Cobre');
    assert.equal(giftEl({ cards: { cobalt_ore: 2 } }).textContent, 'x2 Mineral de Cobalto');
    assert.equal(giftEl({ packs: { epic: 2 } }).textContent, 'x2 Sobre Épico');
    useLang('en');
    assert.equal(giftEl({ cards: { copper_ingot: 1 } }).textContent, 'x1 Copper Ingot');
});

test('the language chosen: the Settings\' choice, else Spanish for a browser in Spanish, else English', () => {
    const store = new Map();
    const saved = Object.getOwnPropertyDescriptor(globalThis, 'navigator');
    const savedLs = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
    Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v), removeItem: (k) => store.delete(k) } });
    try {
        Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { language: 'es-AR' } });
        assert.equal(chosenLang(), 'es');
        Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { language: 'en-GB' } });
        assert.equal(chosenLang(), 'en');
        store.set('dreamgravity.lang', 'es');
        assert.equal(chosenLang(), 'es');
        store.set('dreamgravity.lang', 'xx');
        assert.equal(chosenLang(), 'en', 'an unknown choice is no choice');
    } finally {
        if (saved) Object.defineProperty(globalThis, 'navigator', saved); else delete globalThis.navigator;
        if (savedLs) Object.defineProperty(globalThis, 'localStorage', savedLs); else delete globalThis.localStorage;
    }
    assert.deepEqual(Object.keys(LANGS), ['en', 'es']);
    const sw = SWITCHES.find((w) => w.id === 'lang');
    assert.ok(sw && sw.start !== 'off' && sw.covers.length === 0 && !sw.ops({ type: 'buyPack' }), 'the owner\'s switch "lang": on by default, no move of its own');
});

test('every card\'s name and rules in Spanish: nothing left in English', () => {
    useLang('es', es.default, es.fix);
    const said = [];
    for (const id of CARD_IDS) {
        const def = CARDS[id];
        said.push(tr(def.name));
        if (def.kind === 'creature') {
            const x = creatureText(def);
            said.push(x.ability?.text, x.passive?.text, abilityFace(def.ability), moveLine(def.ability), elementLine(def.element));
            for (const p of def.passives || []) said.push(passiveFace(p), tr(p.name));
            said.push(tr(def.ability.name));
            const fam = familyText(id);
            if (fam) said.push(tr(fam.name), fam.two, fam.three);
        } else if (def.kind === 'equipment') said.push(attachmentText(def));
        else if (def.kind === 'blessing') said.push(attachmentText(def), blessingFace(def), blessingRangeFace(def));
    }
    said.push(moveLine(null));
    assert.ok(said.length > 1000);
    assert.ok(!said.some((s) => typeof s === 'string' && /undefined|NaN|\{[a-z]\w*\}/.test(s)), 'no hole left open');
    assert.deepEqual(langMisses().map(([s]) => s), [], 'every text asked for has its Spanish');
    useLang('en');
});

test('every text of the done areas has its Spanish (node tools/lang-missing.mjs <area> lists what is not)', () => {
    const all = survey(es.AREAS, es.default, ROOT);
    const strict = Object.entries(es.AREAS).filter(([, m]) => m.STRICT).map(([a]) => a);
    assert.ok(['core', 'map', 'tutorial', 'loading', 'packs', 'cards', 'names', 'chest', 'battle'].every((a) => strict.includes(a)), 'part A is done');
    const left = [];
    for (const area of strict) {
        for (const [file, list] of Object.entries(all[area]?.files || {})) {
            for (const x of list) if (!x.done) left.push(`${area}: ${file}:${x.line} ${JSON.stringify(x.text)}`);
        }
    }
    assert.deepEqual(left, [], 'give each its Spanish in the area\'s file, or (code, a name kept) put it in the area\'s KEEP');
    // (a file new to the game, or a new move of js/game/ops.js: named in some area's FILES or OPS, js/lang/es/<area>.js)
    const unowned = Object.entries(all).filter(([a]) => !es.AREAS[a]).flatMap(([, x]) => Object.keys(x.files || {}));
    assert.deepEqual(unowned, [], 'every file with texts is some area\'s: put it in an area\'s FILES (a move: its OPS)');
});

test('the server never loads a language: nothing server/edge.js or server/admin-edge.js imports is in js/lang', () => {
    const root = fileURLToPath(new URL('..', import.meta.url));
    const seen = new Set();
    const IMPORT = /(?:^|[\s;])(?:import|export)\s[^'"`;]*?from\s*['"](\.{1,2}\/[^'"]+)['"]|import\(\s*['"](\.{1,2}\/[^'"]+)['"]\s*\)|(?:^|[\s;])import\s*['"](\.{1,2}\/[^'"]+)['"]/g;
    const walk = (file) => {
        if (seen.has(file)) return;
        seen.add(file);
        const src = readFileSync(join(root, file), 'utf8');
        for (const m of src.matchAll(IMPORT)) walk(relative(root, join(root, dirname(file), m[1] || m[2] || m[3])));
    };
    walk('server/edge.js');
    walk('server/admin-edge.js');
    assert.ok(seen.has('js/game/ops.js') && seen.size > 50, `the imports are followed (${seen.size} files)`);
    assert.deepEqual([...seen].filter((f) => f.startsWith('js/lang/') || f.startsWith('js/ui/') || f === 'js/game/describe.js'), []);
});

test('the next update\'s note says how long is left in the player\'s language (js/ui/nextupdate.js)', async () => {
    const { tillText } = await import('../js/ui/nextupdate.js');
    const MIN = 60000, H = 60 * MIN, D = 24 * H;
    useLang('es', es.default, es.fix);
    const left = (ms) => t(' · in {time}', { time: tillText(ms) });
    assert.equal(left(30000), ' · en menos de un minuto');
    assert.equal(left(12 * MIN), ' · en 12 min');
    assert.equal(left(3 * H + 20 * MIN), ' · en 3 h 20 min');
    assert.equal(left(2 * D + 2 * H), ' · en 2 d 2 h');
    assert.deepEqual(langMisses(), [], 'every piece has its Spanish');
    useLang('en');
    assert.equal(t(' · in {time}', { time: tillText(2 * D + 2 * H) }), ' · in 2 d 2 h');
    assert.equal(tillText(30000), 'under a minute');
});
