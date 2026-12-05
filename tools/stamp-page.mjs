// Gives the page its build number. Run it after any change to the page, before committing:
//   node tools/stamp-page.mjs
// It works out one fingerprint over every file the page is made of (index.html, css/, js/, assets/).
// When that differs from the one in js/data/build.js, the page has changed: the build number there
// goes up by one and the new fingerprint is written beside it. An open game asks its host for that
// file now and then and loads itself again when the number there is higher than its own
// (js/ui/update.js), so no player stays on an older build. A test works the fingerprint out again:
// it fails when the page changed and this was not run.
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
export const BUILD_FILE = 'js/data/build.js';
const PARTS = ['index.html', 'css', 'js', 'assets'];

/** Every file of the page, as paths inside the repo with forward slashes, sorted. The build file itself is not one of them. */
export function pageFiles(root = ROOT) {
    const out = [];
    const walk = (rel) => {
        for (const e of readdirSync(join(root, rel), { withFileTypes: true })) {
            const path = `${rel}/${e.name}`;
            if (e.isDirectory()) walk(path);
            else if (path !== BUILD_FILE) out.push(path);
        }
    };
    for (const part of PARTS) { if (part.includes('.')) out.push(part); else walk(part); }
    return out.sort();
}

export function fingerprint(root = ROOT) {
    const hash = createHash('sha256');
    for (const file of pageFiles(root)) {
        hash.update(`${file}\0`);
        hash.update(readFileSync(join(root, file)));
        hash.update('\0');
    }
    return hash.digest('hex');
}

/** What js/data/build.js says now: { build, files }. */
export function stamped(root = ROOT) {
    let text = '';
    try { text = readFileSync(join(root, BUILD_FILE), 'utf8'); } catch { /* not there yet */ }
    return { build: Number(/BUILD = (\d+);/.exec(text)?.[1] || 0), files: /FILES = '([0-9a-f]+)';/.exec(text)?.[1] || '' };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
    const was = stamped();
    const files = fingerprint();
    if (files === was.files) {
        console.log(`build ${was.build}: the page has not changed`);
    } else {
        writeFileSync(join(ROOT, BUILD_FILE), `// The page's build number, written by tools/stamp-page.mjs: never by hand. It goes up by one whenever any
// file of the page has changed (FILES is the fingerprint of them all). An open game compares it with
// the one its host serves and loads itself again when that is higher (js/ui/update.js).
export const BUILD = ${was.build + 1};
export const FILES = '${files}';
`);
        console.log(`build ${was.build + 1}: the page has changed`);
    }
}
