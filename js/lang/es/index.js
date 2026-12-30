// Spanish (es): every area's dictionary put together, and Spanish's own last touch to a filled-in text.
// The page loads it only for a player in Spanish (js/lang/index.js startLang); English players never fetch it.
//
// ==== How to translate an area (part B) =========================================================================
//  1. Your area's file is js/lang/es/<area>.js. Its FILES are the code files it answers for, its OPS the moves of
//     js/game/ops.js whose messages are its own. Read the glossary at the top of core.js first, and keep to it.
//  2. List what has no Spanish yet:   node tools/lang-missing.mjs <area>      (all areas, counted: no argument)
//     Each line is a text as the code writes it, with its file and line ({} where the code puts a value in).
//  3. Add 'English': 'Español' entries. The key is the English exactly as it reaches the screen. A text with values
//     in it is a template: write each value as a {name} ('You need {n} more coins.': 'Te faltan {n} monedas.'),
//     and the Spanish keeps the same {names} in any order. A text made of pieces ('Stage ' + n + ', boss') needs a
//     key for each whole line it can make ('Stage {n}', 'Stage {n}, boss'). Values caught are translated by
//     themselves when the dictionary has them (card and place names): do not repeat them in your keys.
//     Where English says one and many alike and Spanish does not ('1 ready', '3 ready'), add the one as an exact
//     key ('1 ready': '1 listo'): an exact key wins over the template ('{n} ready': '{n} listos').
//     A common word may already be in core.js: one key lives in one file only (the tests say so).
//  4. Code that sets text itself (el.textContent = ...) uses setText(el, text) from js/ui/dom.js; a title set by
//     hand, tr(text) from js/lang/index.js; a text written in code with values in it may use t('... {n}', { n }).
//     An element whose text must stay as it is (a player's name, a chat line, what someone typed, the owner's
//     letters) gets translate: 'no' in h(): its text and its title are left alone.
//  5. What lang-missing lists that must stay as it is (code it took for words, a name kept in English): put it in
//     your file's KEEP list, with a word on why. Keep it short.
//  6. Set STRICT = true and run the tests (node --test tests/lang.test.js): every text of your FILES and OPS must
//     then have its Spanish, now and after any later change.
//  7. Look at your screens in Spanish (Settings > Language, or ?lang=es on the page's address: it chooses Spanish on
//     that device, ?lang=en back), on a phone's width
//     (390 px) too. In the browser's console, (await import('/js/lang/index.js')).langMisses() lists every text
//     shown so far that had no Spanish. Words too long for a button: shorter words first, CSS second.
// ===============================================================================================================
import * as core from './core.js';
import * as map from './map.js';
import * as tutorial from './tutorial.js';
import * as loading from './loading.js';
import * as packs from './packs.js';
import * as cards from './cards.js';
import * as names from './names.js';
import * as chest from './chest.js';
import * as battle from './battle.js';
import * as casino from './casino.js';
import * as deep from './deep.js';
import * as events from './events.js';
import * as fishing from './fishing.js';
import * as forage from './forage.js';
import * as folk from './folk.js';
import * as forest from './forest.js';
import * as forge from './forge.js';
import * as library from './library.js';
import * as luck from './luck.js';
import * as magic from './magic.js';
import * as mail from './mail.js';
import * as market from './market.js';
import * as merchants from './merchants.js';
import * as mountain from './mountain.js';
import * as museum from './museum.js';
import * as news from './news.js';
import * as night from './night.js';
import * as plaza from './plaza.js';
import * as river from './river.js';
import * as social from './social.js';
import * as system from './system.js';
import * as town from './town.js';
import * as trips from './trips.js';

/** Each area's module: { default: dictionary, FILES, OPS, STRICT, KEEP }. */
export const AREAS = {
    core, map, tutorial, loading, packs, cards, names, chest, battle,             // (part A)
    casino, deep, events, fishing, folk, forage, forest, forge, library, luck, magic, mail, market, merchants, mountain, museum,
    news, night, plaza, river, social, system, town, trips,
};

const all = {};
for (const area of Object.values(AREAS)) Object.assign(all, area.default);
export default all;

/** "a el" and "de el" are "al" and "del" in Spanish, also when a value put in a text brings the "el" ('Ve a {place}'). */
export const fix = (s) => s.replace(/\b([Aa]) el\b/g, '$1l').replace(/\b([Dd])e el\b/g, '$1el');
