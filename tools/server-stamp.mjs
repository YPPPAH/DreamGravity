// One fingerprint over the files the server is built from. tools/build-server.mjs writes it into the
// built file together with the list of those files, and a test works it out again from the same
// list: if they differ, a source changed after the last build and the built file is stale.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

/** @param {string} root the repo's folder @param {string[]} files paths inside it, in the order to read them */
export function stampOf(root, files) {
    const hash = createHash('sha256');
    for (const file of files) {
        hash.update(`${file}\0`);
        hash.update(readFileSync(join(root, file)));
        hash.update('\0');
    }
    return hash.digest('hex');
}

/** Reads the fingerprint line of a built file. @returns {{ sha256: string, files: string[] } | null} */
export function stampIn(built) {
    const line = /^\/\/ sources: (\{.*\})$/m.exec(built);
    try { return line ? JSON.parse(line[1]) : null; } catch { return null; }
}
