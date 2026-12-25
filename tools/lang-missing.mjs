// What of the game has no translation yet, area by area (js/lang/<lang>/<area>.js: FILES, OPS, KEEP).
//   node tools/lang-missing.mjs              every area: its texts, how many have their translation, how many are left
//   node tools/lang-missing.mjs <area>       that area's texts with none, by file and line ({} where the code puts a value)
//   node tools/lang-missing.mjs --files      every file, counted
//   --lang=es                                the language (the only one there is yet)
// The texts are found in the code by tools/lang-strings.mjs (string and template literals that read as words). A text
// counts as done when the dictionary has it (tools/lang-strings.mjs coverage), or the area's KEEP lists it.
import { survey, ROOT } from './lang-strings.mjs';
import { pathToFileURL } from 'node:url';
import { join } from 'node:path';

const args = process.argv.slice(2);
const lang = (args.find((a) => a.startsWith('--lang=')) || '--lang=es').slice(7);
const only = args.find((a) => !a.startsWith('--'));
const { AREAS, default: dict } = await import(pathToFileURL(join(ROOT, 'js', 'lang', lang, 'index.js')).href);

const all = survey(AREAS, dict);
const count = (list) => [list.length, list.filter((x) => x.done).length];
if (args.includes('--files')) {
    for (const [area, { files }] of Object.entries(all)) {
        for (const [file, list] of Object.entries(files)) {
            const [n, d] = count(list);
            if (n) console.log(`${String(n - d).padStart(5)} left of ${String(n).padStart(4)}  ${area.padEnd(10)} ${file}`);
        }
    }
} else if (only) {
    const area = all[only];
    if (!area) { console.error(`No area "${only}". Areas: ${Object.keys(all).join(', ')}`); process.exit(1); }
    let left = 0;
    for (const [file, list] of Object.entries(area.files)) {
        const todo = list.filter((x) => !x.done);
        if (!todo.length) continue;
        console.log(`\n${file}  (${todo.length} of ${list.length} left)`);
        const seen = new Set();
        for (const x of todo) {
            if (seen.has(x.text)) continue;
            seen.add(x.text);
            console.log(`  ${String(x.line).padStart(5)}  ${JSON.stringify(x.text)}`);
        }
        left += todo.length;
    }
    console.log(`\n${only}: ${left} left`);
} else {
    let total = 0, doneAll = 0;
    console.log('area         texts   done   left');
    for (const [area, { files }] of Object.entries(all).sort((a, b) => a[0].localeCompare(b[0]))) {
        const [n, d] = count(Object.values(files).flat());
        total += n;
        doneAll += d;
        const strict = AREAS[area]?.STRICT ? ' (strict)' : '';
        console.log(`${area.padEnd(12)} ${String(n).padStart(5)}  ${String(d).padStart(5)}  ${String(n - d).padStart(5)}${strict}`);
    }
    console.log(`${'all'.padEnd(12)} ${String(total).padStart(5)}  ${String(doneAll).padStart(5)}  ${String(total - doneAll).padStart(5)}`);
    console.log(`\n${Object.keys(dict).length} entries in the ${lang} dictionary.`);
}
