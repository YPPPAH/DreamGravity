// The Library's creature Index pays (js/game/book.js): a whole rarity row of a tab gives its packs once, a whole
// family page its Stardust once and a crest on the profile; the server works it out from the save.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { T } from '../js/data/tuning.js';
import { CARDS } from '../js/data/cards.js';
import { MEMBERS } from '../js/data/families.js';
import { newSave, validate } from '../js/game/save.js';
import { applyOp } from '../js/game/ops.js';
import { rowIds, tabRarities, familyIds, bookDue, BOOK_TABS, FAMILY_IDS } from '../js/game/book.js';
import { sheetOf, cleanSheet, BADGES, BADGE_GROUPS } from '../js/game/sheet.js';
import { play } from '../server/play.js';
import { memoryDb } from '../server/memory-db.js';

const NOW = Date.UTC(2026, 11, 24, 12);
const op = (s, o) => applyOp(s, o, { now: NOW });
const claim = (s) => op(s, { type: 'tick', wall: NOW, visible: true, exact: true });       // (any move: the server's tick on every request)
/** The save with these creatures in its index (`m`: as golden or rainbow cards, too). */
function found(s, ids, m = null) {
    for (const id of ids) {
        const ix = s.index[id] || (s.index[id] = { n: 0, first: NOW, best: 0 });
        ix.n += 1;
        if (m) ix[m] = (ix[m] || 0) + 1;
    }
    return s;
}

test('every row and family page has its reward, and the rows are the creatures of each rarity', () => {
    for (const tab of BOOK_TABS) {
        for (const r of tabRarities(tab).filter((x) => x !== 'event')) {
            const reward = T.book.rows[tab][r];
            assert.ok(reward && Object.keys(reward.packs).every((p) => T.packs[p]), `${tab || 'normal'} ${r}`);
            assert.ok(rowIds(tab, r).length > 0 && rowIds(tab, r).every((id) => CARDS[id].kind === 'creature' && CARDS[id].rarity === r));
        }
        if (tab) assert.ok(!tabRarities(tab).includes('event'), 'no event creatures come golden or rainbow');
    }
    assert.deepEqual(T.book.rows[''].common.packs, { beginner: 1 });
    assert.deepEqual(T.book.rows[''].epic.packs, { mutated_epic: 1 });
    for (const f of FAMILY_IDS) assert.ok(T.book.families[f] > 0 && familyIds(f).length > 0, f);
    assert.ok(familyIds('beasts').length < MEMBERS.beasts.length && familyIds('beasts').every((id) => CARDS[id].rarity !== 'event'), 'a family page leaves its event creatures out');
});

test('a whole row pays once, on the move that makes it whole or the next one', () => {
    let s = newSave(5, NOW);
    const before = s.packs.beginner || 0;
    found(s, rowIds('', 'common'));
    const one = claim(s);
    assert.deepEqual(one.result.book, [{ key: 'common', tab: '', rarity: 'common', packs: { beginner: 1 } }]);
    assert.equal(one.save.packs.beginner, before + 1);
    assert.deepEqual(one.save.book, ['common']);
    // paid: never again, whatever the move
    const two = claim(one.save);
    assert.equal(two.result.book, undefined);
    assert.equal(two.save.packs.beginner, before + 1);
    s = op(two.save, { type: 'openPack', pack: 'starter' }).save;
    assert.equal(s.packs.beginner, before + 1);
    assert.deepEqual(s.book, ['common']);
});

test('a row with one creature missing pays nothing; a golden row needs every one found golden', () => {
    const ids = rowIds('', 'rare');
    const s = found(newSave(5, NOW), ids.slice(1));
    const r = claim(s);
    assert.equal(r.result.book, undefined);
    assert.deepEqual([r.save.packs, r.save.book], [s.packs, undefined]);
    assert.deepEqual(bookDue(r.save), []);
    // every one found, but only plain: the Normal row pays, not the Golden one
    const plain = claim(found(r.save, ids.slice(0, 1)));
    assert.deepEqual(plain.result.book.map((d) => d.key), ['rare']);
    const gold = claim(found(plain.save, ids, 'gold'));
    assert.deepEqual(gold.result.book.map((d) => d.key), ['gold:rare']);
    assert.equal(gold.save.packs.advanced, (plain.save.packs.advanced || 0) + T.book.rows.gold.rare.packs.advanced);
    assert.deepEqual(gold.save.book, ['rare', 'gold:rare']);
});

test('a whole family page pays its Stardust once, and puts the family crest on the profile sheet', () => {
    const s = found(newSave(5, NOW), familyIds('shells'));
    assert.ok(!sheetOf(s).b.includes('family-shells'), 'not before it is paid');
    const one = claim(s);
    assert.ok(one.result.book.some((d) => d.key === 'family:shells' && d.dust === T.book.families.shells));
    assert.equal(one.save.dust, s.dust + T.book.families.shells);
    const two = claim(one.save);
    assert.equal(two.save.dust, one.save.dust, 'once');
    const sheet = sheetOf(two.save);
    assert.ok(sheet.b.includes('family-shells') && !sheet.b.includes('family-wings'));
    assert.ok(cleanSheet(JSON.parse(JSON.stringify(sheet))).b.includes('family-shells'), 'the crest comes through the check');
    assert.ok(BADGE_GROUPS.includes('Families'));
    for (const b of BADGES.filter((x) => x.group === 'Families')) assert.ok(existsSync(new URL(`../assets/icon/${b.icon}.png`, import.meta.url)), b.icon);
});

test('what was paid is kept as text keys; anything else in its place is dropped', () => {
    const s = newSave(5, NOW);
    assert.equal(validate(structuredClone(s)).book, undefined, 'a save with nothing paid has none');
    assert.deepEqual(validate({ ...structuredClone(s), book: ['common', 3, 'common', { a: 1 }] }).book, ['common']);
    assert.equal(validate({ ...structuredClone(s), book: 'common' }).book, undefined);
});

test('the server pays it, from its own copy of the save, at the next request, once', async () => {
    let value = null;
    const db = memoryDb({ get: () => value, set: (v) => { value = structuredClone(v); } });
    let seeds = 100;
    const send = (ops) => play({ user: 'ana', ops, db, now: NOW, seed: () => seeds++ });
    await send([]);
    const v = structuredClone(value);
    found(v.saves.ana.data, rowIds('', 'common'));              // (as if every Common was found before rows paid)
    value = v;
    const before = v.saves.ana.data.packs.beginner || 0;
    const a = await send([]);                                   // (no move at all: the request's own tick pays it)
    assert.equal(a.body.save.packs.beginner, before + 1);
    const b = await send([{ type: 'openPack', pack: 'starter' }]);
    assert.equal(b.body.save.packs.beginner, before + 1, 'not twice');
    assert.deepEqual(b.body.save.book, ['common']);
});
