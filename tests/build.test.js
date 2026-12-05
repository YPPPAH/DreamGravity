// The page's build number (js/data/build.js) is what tells an open game that a newer build is out.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fingerprint, stamped, pageFiles, BUILD_FILE } from '../tools/stamp-page.mjs';
import { BUILD, FILES } from '../js/data/build.js';

test('the page\'s build number was given after its last change (node tools/stamp-page.mjs)', () => {
    const files = pageFiles();
    for (const file of ['index.html', 'css/base.css', 'js/ui/main.js', 'js/ui/update.js', 'js/game/ops.js', 'js/data/version.js', 'assets/icon/coin.png']) assert.ok(files.includes(file), `${file} is part of the page`);
    assert.ok(!files.includes(BUILD_FILE) && files.every((f) => /^(index\.html|css\/|js\/|assets\/)/.test(f)));
    assert.deepEqual(stamped(), { build: BUILD, files: FILES });
    assert.ok(Number.isInteger(BUILD) && BUILD >= 1);
    assert.equal(fingerprint(), FILES, 'the page has changed since its build number was given: run node tools/stamp-page.mjs before committing');
});
