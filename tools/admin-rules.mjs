// Writes admin/rules.js from rules.md: the owner's rules for Claude, shown on the stats page under Settings > Rules
// (admin/parts.js). Run it after any change to rules.md, before committing:
//   node tools/admin-rules.mjs
// The stats page cannot read rules.md itself (the host may turn .md files into pages), so it gets this copy. A test
// (tests/admin.test.js) reads rules.md again and fails when admin/rules.js does not match it.
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const DAY = /^\d{4}-\d{2}-\d{2}$/;

/** rules.md's rules, in its order: [{ n, given, changed: [days], removed: day or null, text }]. A rule is
 *  "## Rule N", then "**2026-12-04, changed 2026-12-29**: its text". Throws on one it cannot read. */
export function readRules(md) {
    return md.split(/^## /m).slice(1).map((part) => {
        const [head, ...rest] = part.split('\n');
        const n = Number(/^Rule (\d+)\s*$/.exec(head)?.[1]);
        const m = /^\*\*([^*]+)\*\*:\s*([\s\S]+)$/.exec(rest.join('\n').trim());
        if (!n || !m) throw new Error(`rules.md: cannot read "## ${head}"`);
        const [given, ...more] = m[1].split(',').map((s) => s.trim());
        const rule = { n, given, changed: [], removed: null, text: m[2].replace(/\s+/g, ' ').trim() };
        for (const x of more) {
            const [what, day] = x.split(/\s+/);
            if (what === 'changed' && DAY.test(day)) rule.changed.push(day);
            else if (what === 'removed' && DAY.test(day)) rule.removed = day;
            else throw new Error(`rules.md, rule ${n}: cannot read "${x}"`);
        }
        if (!DAY.test(given)) throw new Error(`rules.md, rule ${n}: "${given}" is no day`);
        return rule;
    });
}

/** admin/rules.js as it should be. */
export const rulesFile = (rules) => `// The owner's rules for Claude, as rules.md has them: the stats page shows them under Settings > Rules (admin/parts.js).
// Written by tools/admin-rules.mjs from rules.md: never by hand. A test fails when rules.md changed and that was not run.
export const RULES = [
${rules.map((r) => `    ${JSON.stringify(r)},`).join('\n')}
];
`;

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
    const rules = readRules(readFileSync(join(ROOT, 'rules.md'), 'utf8'));
    writeFileSync(join(ROOT, 'admin/rules.js'), rulesFile(rules));
    console.log(`admin/rules.js: ${rules.length} rules`);
}
