// The names the game writes into the database must pass the database's own checks (tools/supabase/schema.sql): the
// stand-in server (server/memory-db.js) checks none of them, so a new kind of thing could pass every other test and
// be refused only on the live server (the night's fireflies were, 0.48.0: "violates check constraint
// shake_spots_spot_check").
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ALL_SLOTS, shakeKey } from '../js/game/forage.js';
import { SWITCHES } from '../js/data/features.js';

const SQL = readFileSync(new URL('../tools/supabase/schema.sql', import.meta.url), 'utf8');
/** The last pattern a column of a table is checked by (a check swapped later wins): a RegExp. */
function ruleOf(table, column) {
    const pats = [];
    const made = SQL.match(new RegExp(`create table if not exists public\\.${table} \\(([\\s\\S]*?)\\n\\);`));
    if (made) for (const m of made[1].matchAll(new RegExp(`^\\s*${column}\\s[^\\n]*check \\(${column} ~ '([^']+)'\\)`, 'gm'))) pats.push(m[1]);
    for (const m of SQL.matchAll(new RegExp(`alter table public\\.${table} add constraint \\w+ check \\(${column} ~ '([^']+)'\\)`, 'g'))) pats.push(m[1]);
    assert.ok(pats.length, `${table}.${column} has a check`);
    return new RegExp(pats.at(-1));
}

test('every foraging spot (trees, bushes, rocks and the night\u2019s fireflies) has a name the database takes', () => {
    const rule = ruleOf('shake_spots', 'spot');
    const keys = ALL_SLOTS.map((s) => shakeKey(s.scene, s.kind, s.slot));
    assert.ok(keys.some((k) => k.includes('.firefly.')), 'fireflies are among them');
    assert.deepEqual(keys.filter((k) => !rule.test(k)), [], `refused by ${rule}`);
});

test('every live switch, bench ones too, has an id the database takes', () => {
    const rule = ruleOf('switches', 'id');
    assert.deepEqual(SWITCHES.map((s) => s.id).filter((id) => !rule.test(id)), [], `refused by ${rule}`);
});
