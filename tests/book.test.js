// The Library's creature Index pays (js/game/book.js): a whole rarity row of a tab gives its packs once, a whole
// family page its Stardust once and a crest on the profile. Nothing pays by itself: each is claimed in the Library
// (the move bookClaim), and the server works it out from the save.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { T } from '../js/data/tuning.js';
import { CARDS } from '../js/data/cards.js';
import { MEMBERS } from '../js/data/families.js';
import { newSave, validate } from '../js/game/save.js';
import { applyOp } from '../js/game/ops.js';
import { rowIds, tabRarities, familyIds, familyDust, bookDue, BOOK_TABS, FAMILY_IDS } from '../js/game/book.js';
import { sheetOf, cleanSheet, BADGES, BADGE_GROUPS } from '../js/game/sheet.js';
import { worldInfo, alertsByScene } from '../js/ui/places.js';
import { now as clockNow, shiftClock } from '../js/ui/platform.js';
import { play } from '../server/play.js';
import { memoryDb } from '../server/memory-db.js';

const NOW = Date.UTC(2026, 11, 24, 12);
const op = (s, o) => applyOp(s, o, { now: NOW });
const tick = (s) => op(s, { type: 'tick', wall: NOW, visible: true, exact: true });       // (any move: the server's tick on every request)
const claim = (s, kind, id) => op(s, { type: 'bookClaim', kind, id });
/** The words a refused move throws. */
const refused = (f) => { try { f(); } catch (e) { return e.message; } return null; };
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

test('the hardest pay more (the owner, 2026-12-31): a Rainbow row the Golden row\'s packs mutated, a family page 300 more for each Epic', () => {
    const plainOf = Object.fromEntries(Object.entries(T.packs).filter(([, p]) => p.of).map(([id, p]) => [p.of, id]));
    for (const r of tabRarities('rainbow')) {
        const want = Object.fromEntries(Object.entries(T.book.rows.gold[r].packs).map(([p, n]) => [plainOf[p], n]));
        assert.deepEqual(T.book.rows.rainbow[r].packs, want, r);
        assert.ok(Object.keys(want).every((p) => T.packs[p]?.of), `${r}: Mutated Packs`);
    }
    assert.deepEqual(T.book.rows.rainbow.common.packs, { mutated: 1 });
    assert.deepEqual(T.book.rows.rainbow.epic.packs, { mutated_epic: 2 });
    const epics = (f) => familyIds(f).filter((id) => CARDS[id].rarity === 'epic').length;
    for (const f of FAMILY_IDS) assert.equal(familyDust(f), T.book.families[f] + 300 * epics(f), f);
    assert.deepEqual(Object.fromEntries(FAMILY_IDS.map((f) => [f, familyDust(f)])), { hunters: 1520, wings: 1830, sea: 1780, shells: 120, bugs: 80, scales: 1970, beasts: 1300 });
    // a page claimed before is not paid again (nor the difference): what was paid is kept by its key
    const s = found(newSave(5, NOW), familyIds('hunters'));
    s.book = ['family:hunters'];
    assert.ok(!bookDue(s).some((d) => d.family === 'hunters'));
    assert.equal(refused(() => claim(s, 'family', 'hunters')), 'That was claimed already.');
    const one = claim(found(newSave(5, NOW), familyIds('hunters')), 'family', 'hunters');
    assert.equal(one.result.book.dust, 1520);
});

test('a whole row pays nothing by itself, whatever the move: it waits for its Claim, which pays once', () => {
    let s = newSave(5, NOW);
    const before = s.packs.beginner || 0;
    found(s, rowIds('', 'common'));
    const waiting = tick(s);
    assert.equal(waiting.result.book, undefined);
    assert.equal(waiting.save.packs.beginner || 0, before, 'no pay on a tick');
    assert.equal(waiting.save.book, undefined);
    assert.equal(op(waiting.save, { type: 'openPack', pack: 'starter' }).save.book, undefined, 'nor on any other move');
    assert.deepEqual(bookDue(waiting.save).map((d) => d.key), ['common'], 'it waits');
    const one = claim(waiting.save, 'row', 'common');
    assert.deepEqual(one.result.book, { key: 'common', tab: '', rarity: 'common', packs: { beginner: 1 } });
    assert.equal(one.save.packs.beginner, before + 1);
    assert.deepEqual(one.save.book, ['common']);
    assert.deepEqual(bookDue(one.save), []);
    // claimed: never again
    assert.equal(refused(() => claim(one.save, 'row', 'common')), 'That was claimed already.');
    s = op(tick(one.save).save, { type: 'openPack', pack: 'starter' }).save;
    assert.equal(s.packs.beginner, before + 1);
    assert.deepEqual(s.book, ['common']);
});

test('a Claim is refused for a row with one creature missing, and for no such row; a golden row needs every one found golden', () => {
    const ids = rowIds('', 'rare');
    const s = found(newSave(5, NOW), ids.slice(1));
    assert.equal(refused(() => claim(s, 'row', 'rare')), 'Find every creature of the row first.');
    assert.deepEqual(bookDue(s), []);
    for (const [kind, id] of [['row', 'nope'], ['row', 'gold:constructor'], ['row', 'family:shells'], ['row', ':rare'], ['row', 'gold:rare:x'], ['row', 'event'], ['row', 3], ['page', 'rare'], ['family', 'nope'], ['family', 'hasOwnProperty']]) {
        assert.ok(refused(() => claim(s, kind, id)), `${kind} ${id}`);
    }
    // every one found, but only plain: the Normal row waits, not the Golden one
    const plain = found(structuredClone(s), ids.slice(0, 1));
    assert.deepEqual(bookDue(plain).map((d) => d.key), ['rare']);
    assert.equal(refused(() => claim(plain, 'row', 'gold:rare')), 'Find every creature of the row first.');
    const paid = claim(plain, 'row', 'rare').save;
    const gold = found(paid, ids, 'gold');
    assert.deepEqual(bookDue(gold).map((d) => d.key), ['gold:rare']);
    const r = claim(gold, 'row', 'gold:rare');
    assert.equal(r.save.packs.advanced, (gold.packs.advanced || 0) + T.book.rows.gold.rare.packs.advanced);
    assert.deepEqual(r.save.book, ['rare', 'gold:rare']);
});

test('a whole family page waits for its Claim, which pays its Stardust once and puts the family crest on the profile sheet', () => {
    const s = found(newSave(5, NOW), familyIds('shells'));
    assert.equal(refused(() => claim(found(newSave(5, NOW), familyIds('shells').slice(1)), 'family', 'shells')), 'Find every creature of the family first.');
    const waiting = tick(s).save;
    assert.equal(waiting.dust, s.dust, 'not by itself');
    assert.ok(bookDue(waiting).some((d) => d.key === 'family:shells'));
    assert.ok(!sheetOf(waiting).b.includes('family-shells'), 'no crest before it is claimed');
    const one = claim(waiting, 'family', 'shells');
    assert.deepEqual(one.result.book, { key: 'family:shells', family: 'shells', dust: T.book.families.shells });
    assert.equal(one.save.dust, s.dust + T.book.families.shells);
    assert.equal(refused(() => claim(one.save, 'family', 'shells')), 'That was claimed already.');
    assert.ok(!bookDue(one.save).some((d) => d.family === 'shells'));
    const sheet = sheetOf(one.save);
    assert.ok(sheet.b.includes('family-shells') && !sheet.b.includes('family-wings'));
    assert.ok(cleanSheet(JSON.parse(JSON.stringify(sheet))).b.includes('family-shells'), 'the crest comes through the check');
    assert.ok(BADGE_GROUPS.includes('Families'));
    for (const b of BADGES.filter((x) => x.group === 'Families')) assert.ok(existsSync(new URL(`../assets/icon/${b.icon}.png`, import.meta.url)), b.icon);
});

test('a Claim waiting: the alert mark over the Library and over its Index lectern, one waiting on the world map', (t) => {
    // (on a day in June: on Christmas Day the present in front of the tree waits on the Plaza too, js/game/present.js)
    const by = Date.parse('2026-06-15T12:00:00Z') - clockNow();
    shiftClock(by);
    t.after(() => shiftClock(-by));
    const s = newSave(5, NOW);
    let info = worldInfo(s);
    assert.ok(!info.library.plate && !info.book.plate, 'nothing to claim: no mark');
    found(s, rowIds('', 'common'));
    info = worldInfo(s);
    assert.equal(info.library.plate?.mark, 'alert');
    assert.equal(info.book.plate?.mark, 'alert');
    assert.deepEqual(alertsByScene(s, info).plaza, ['book'], 'the Library door and its lectern are one thing waiting');
    const paid = claim(s, 'row', 'common').save;
    info = worldInfo(paid);
    assert.ok(!info.library.plate && !info.book.plate, 'claimed: the marks go');
    assert.equal(alertsByScene(paid, info).plaza, undefined);
});

test('what was paid is kept as text keys; anything else in its place is dropped', () => {
    const s = newSave(5, NOW);
    assert.equal(validate(structuredClone(s)).book, undefined, 'a save with nothing paid has none');
    assert.deepEqual(validate({ ...structuredClone(s), book: ['common', 3, 'common', { a: 1 }] }).book, ['common']);
    assert.equal(validate({ ...structuredClone(s), book: 'common' }).book, undefined);
});

test('the server pays it on the Claim only, from its own copy of the save, once', async () => {
    let value = null;
    const db = memoryDb({ get: () => value, set: (v) => { value = structuredClone(v); } });
    let seeds = 100;
    const send = (ops) => play({ user: 'ana', ops, db, now: NOW, seed: () => seeds++ });
    await send([]);
    const v = structuredClone(value);
    found(v.saves.ana.data, rowIds('', 'common'));              // (as if every Common was found before rows paid)
    value = v;
    const before = v.saves.ana.data.packs.beginner || 0;
    const a = await send([]);                                   // (no move at all: the request's own tick pays nothing)
    assert.equal(a.body.save.packs.beginner || 0, before);
    assert.equal(a.body.save.book, undefined);
    const b = await send([{ type: 'bookClaim', kind: 'row', id: 'common', more: 1 }]);
    assert.deepEqual(b.body.results.map((r) => r.result?.book?.key || r.error), ['common']);
    assert.equal(b.body.save.packs.beginner, before + 1);
    const c = await send([{ type: 'bookClaim', kind: 'row', id: 'common' }]);
    assert.equal(c.body.results[0].error, 'That was claimed already.');
    assert.equal(c.body.save.packs.beginner, before + 1, 'not twice');
    assert.deepEqual(c.body.save.book, ['common']);
});
