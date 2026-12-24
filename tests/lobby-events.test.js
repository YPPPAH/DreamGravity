// The live channel (js/ui/cloud.js) delivers only the events it is told to listen for: every event the lobby sends
// (js/ui/lobby.js link.send) must be among them, or it is lost on Supabase while the e2e relay (which passes all) works.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('every event the lobby sends is one the live channel listens for', () => {
    const cloud = readFileSync(new URL('../js/ui/cloud.js', import.meta.url), 'utf8');
    const lobby = readFileSync(new URL('../js/ui/lobby.js', import.meta.url), 'utf8');
    const listened = JSON.parse(/const LOBBY_EVENTS = (\[[^\]]*\])/.exec(cloud)[1].replace(/'/g, '"'));
    const sent = [...new Set([...lobby.matchAll(/link\.send\('([a-z]+)'/g)].map((m) => m[1]))];
    assert.ok(sent.length >= 10);
    assert.deepEqual(sent.filter((e) => !listened.includes(e)), []);
});
