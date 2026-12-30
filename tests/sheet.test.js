// A player's profile sheet (js/game/sheet.js): made from a save, and checked when it comes from elsewhere.
import test from 'node:test';
import assert from 'node:assert/strict';
import { T } from '../js/data/tuning.js';
import { CARDS } from '../js/data/cards.js';
import { newSave, migrate } from '../js/game/save.js';
import { applyOp } from '../js/game/ops.js';
import { profileOf } from '../js/game/profile.js';
import { sheetOf, cleanSheet, BADGES, BADGE_GROUPS, CREATURES_BY_ELEMENT, SHEET_VERSION } from '../js/game/sheet.js';

const NOW = Date.UTC(2026, 11, 7, 15, 30);
const op = (s, o) => applyOp(s, o, { now: NOW });
function started() {
    let s = newSave(5, NOW);
    s = op(s, { type: 'openPack', pack: 'starter' }).save;
    return op(s, { type: 'autoSquad' }).save;
}

test('a sheet says who the player is from their save, and comes through the check as it is', () => {
    const s = started();
    const p = sheetOf(s);
    assert.equal(p.v, SHEET_VERSION);
    assert.deepEqual([p.name, p.look, p.lv, p.st], [profileOf(s).name, profileOf(s).look, 1, 0]);
    assert.equal(p.since, Date.UTC(2026, 11, 7), 'the day only');
    assert.deepEqual(p.b, [], 'a new player has no badges');
    const found = Object.values(p.col).reduce((a, n) => a + n, 0);
    assert.ok(found >= 1 && found <= 5, `the starter pack's creatures are in the collection (${found})`);
    assert.equal(p.s.packs, 1);
    assert.equal(p.sq.length, 3);
    assert.ok(p.sq.every((slot) => slot.length === 3) && p.sq.some((slot) => slot[0] && CARDS[slot[0].id].kind === 'creature'), 'the squad is there');
    // sent and read again: the same, less its version (and each card is given a time to be drawn with)
    const { v, ...rest } = p;
    assert.deepEqual(cleanSheet(JSON.parse(JSON.stringify(p))), { ...rest, sq: p.sq.map((slot) => slot.map((c) => c && { ...c, at: 0 })) });
});

test('the sheet has the Mining and Luck levels (0.48.30), and a sheet from an older game has none', async () => {
    const s = started();
    s.mining = { ...s.mining, xp: 0 };
    let p = sheetOf(s);
    assert.deepEqual([p.s.mastery, p.s.mining, p.s.luck], [1, 1, 1], 'every level starts at 1');
    const { miningInfo } = await import('../js/game/mine.js');
    s.mining = { ...s.mining, xp: 5e5 };
    s.luck = { ...s.luck, xp: 5e5 };
    p = sheetOf(s);
    assert.ok(p.s.mining > 1 && p.s.mining === miningInfo(5e5).level, `the Mining level as the top bar has it (${p.s.mining})`);
    assert.ok(p.s.luck > 1, `the Luck level too (${p.s.luck})`);
    const clean = (stats) => cleanSheet({ v: SHEET_VERSION, name: 'Ana', s: stats }).s;
    assert.deepEqual([clean({ mining: 7, luck: 12 }).mining, clean({ mining: 7, luck: 12 }).luck], [7, 12]);
    assert.ok(!('mining' in clean({})) && !('luck' in clean({})), 'from an older game: none, and no cube');
    assert.ok(!('mining' in clean({ mining: 0, luck: -1 })) && !('luck' in clean({ mining: 1.5, luck: '9' })), 'not a level: dropped');
});

test('badges come from what the save keeps', () => {
    const s = started();
    s.progress.cleared = T.stage.areaSize;
    s.fishing.sets = Object.keys(T.fishing.sets);                 // (every Lake set: every Lake fish; one River set is not all of them)
    s.fishing.sets.push('river:common');
    s.fishing.first = true;
    s.advent.days = Array.from({ length: 24 }, (_, i) => i + 1);
    s.event = { id: 'winter-2026', flakes: 0, bought: {} };
    s.cards['tide_pearl#4'] = { id: 'tide_pearl', n: 4, q: {}, xp: 0, at: NOW, by: 'Ana' };
    const first = Object.keys(s.index)[0];
    s.index[first].gold = 1;
    const p = sheetOf(s);
    assert.deepEqual(p.b, ['cave-boss', 'fish-lake', 'treasure', 'golden', 'first-winter', 'champion'], 'every advent door gives no badge since 0.48.34');
    assert.deepEqual(p.tr, [{ id: 'tide_pearl', n: 4, by: 'Ana' }]);
    // a leaderboard's: for a first place only, kept for good; one from before that was kept is told by its letter
    s.fishing.first = false;
    for (const [badge, type, board, part] of [['champion', 'boardPrize', 'best', 'fishing'], ['high-roller', 'casinoPrize', 'win', 'casino']]) {
        const prize = (save, place, day) => applyOp(save, { type, board, day, place }, { now: NOW }).save;
        const has = (save) => sheetOf(save).b.includes(badge);
        const second = prize(s, 2, '2026-12-06');
        assert.equal(has(second), false, `${badge}: second, no badge`);
        const top = prize(second, 1, '2026-12-07');
        assert.equal(has(top), true, badge);
        top.letters = [];
        assert.equal(has(migrate(structuredClone(top))), true, `${badge}: kept when its letter is gone`);
        const old = prize(s, 1, '2026-12-07');
        delete old[part].first;
        assert.equal(has(migrate(structuredClone(old))), true, `${badge}: a first from before, by its letter`);
        delete second[part].first;
        assert.equal(has(migrate(structuredClone(second))), false, badge);
    }
    assert.equal(new Set(BADGES.map((b) => b.id)).size, BADGES.length, 'every badge has its own id');
    assert.ok(BADGES.every((b) => BADGE_GROUPS.includes(b.group)), 'every badge is in a group');
});

test('a sheet from elsewhere is believed no further than drawing it', () => {
    assert.equal(cleanSheet(null), null);
    assert.equal(cleanSheet({ v: 99, name: 'Ana' }), null, 'another version');
    assert.equal(cleanSheet({ v: SHEET_VERSION, name: '   ' }), null, 'no name');
    const p = cleanSheet({
        v: SHEET_VERSION, name: 'x'.repeat(500), look: 'plaid', hat: 'bucket', lv: -4, st: 1.5, since: 'today',
        b: ['cave-boss', 'made-up', 'cave-boss'], col: { fire: 9999, water: -3, mud: 4 },
        s: { fights: 1e20, packs: '7', fish: 3, mastery: 0, best: 'tide_pearl' },
        sq: [[{ id: 'tide_pearl', n: 1, q: {}, xp: 0 }, { id: 'nope' }, null], [{ id: CREATURES_BY_ELEMENT.fire[0], n: 2, q: { atk: 900 }, xp: Infinity }], 'x', [], [], []],
        tr: [{ id: 'tide_pearl', n: 3, by: 'B'.repeat(90) }, { id: 'minnow', n: 1 }, { id: 'sunken_crown', n: 0 }, { id: 'golden_reel', n: 2 }, { id: 'meteorite_fragment', n: 5, by: 'C' }],
    });
    assert.equal([...p.name].length, T.profile.nameMax);
    assert.deepEqual([p.look, p.hat, p.lv, p.st, p.since], ['hood.brown.light.cream.grey.teal', undefined, 1, 0, 0]);
    assert.deepEqual(p.b, ['cave-boss']);
    assert.deepEqual(p.col.fire, CREATURES_BY_ELEMENT.fire.length, 'never more than there are');
    assert.deepEqual([p.col.water, 'mud' in p.col], [0, false]);
    assert.deepEqual(p.s, { fights: 0, packs: 0, fish: 3, mastery: 1, trips: 0, crafts: 0 }, 'a treasure is no fish');
    assert.equal(p.sq.length, 3, 'three slots at most');
    assert.deepEqual(p.sq[0], [null, null, null], 'a card of the wrong kind or no card is not drawn');
    assert.equal(p.sq[1][0], null, 'a card with broken XP is not drawn');
    // (every treasure: the River's and one shaken out too, not the Lake's alone: 0.47.121)
    assert.deepEqual(p.tr, [{ id: 'tide_pearl', n: 3, by: 'B'.repeat(40) }, { id: 'golden_reel', n: 2 }, { id: 'meteorite_fragment', n: 5, by: 'C' }]);
});

test('a creature\'s stars come through the sheet, and earn its star mark a bronze, silver or gold crest at 5, 10 and 25', async () => {
    const { starCrest } = await import('../js/ui/card.js');
    const s = started();
    const creatures = s.squad.map((slot) => slot.c).filter(Boolean);
    const stars = [4, 10, 25];
    creatures.forEach((uid, i) => { s.cards[uid].st = stars[i]; });
    const back = cleanSheet(JSON.parse(JSON.stringify(sheetOf(s))));
    const got = back.sq.map((slot) => slot[0]).filter(Boolean).map((c) => c.st);
    assert.deepEqual(got, stars.slice(0, creatures.length), 'sent and read again, each creature keeps its stars');
    assert.deepEqual(got.map(starCrest), [null, 'silver', 'gold'].slice(0, creatures.length));
    assert.deepEqual([0, 1, 4, 5, 9, 10, 24, 25, 400].map(starCrest), [null, null, null, 'bronze', 'bronze', 'silver', 'silver', 'gold', 'gold']);
});
