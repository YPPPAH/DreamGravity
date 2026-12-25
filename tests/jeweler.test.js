// The jeweler (js/game/jeweler.js): gems polished at the wheel, jewellery made at the bench; counts kept, no use yet.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { T } from '../js/data/tuning.js';
import { CARDS } from '../js/data/cards.js';
import { applyOp, mintPlan } from '../js/game/ops.js';
import { newSave } from '../js/game/save.js';
import { playerXpFor, unlockLevel } from '../js/game/player.js';
import { polishable, jewelPrice } from '../js/game/jeweler.js';
import { setFeature } from '../js/data/features.js';
import { profileOf, readLook, writeLook, jewelOf } from '../js/game/profile.js';
import { treasurePct } from '../js/game/event.js';

const NOW = Date.parse('2026-12-13T12:00:00Z');
const at = (t) => ({ now: t, dateKey: new Date(t).toISOString().slice(0, 10) });
const op = (save, o) => applyOp(save, o, at(NOW));
const rough = { quartz: 5, amber: 5, ruby: 3, sapphire: 3, emerald: 3, amethyst: 3, gold_ingot: 3, gold_nugget: 15 };
const rich = (level = unlockLevel('jeweler'), coins = 1000000) => { const s = newSave(7, NOW); return { ...s, coins, stacks: { ...s.stacks, ...rough }, player: { xp: playerXpFor(level) } }; };

test('the jeweler\'s things: made there only, never in a pack, a merchant or the world', () => {
    const made = Object.values(CARDS).filter((c) => c.made && c.source === 'jeweler');
    // (the Jewelled Crown: a card, but decoration for now: not made, not worn)
    assert.deepEqual(made.map((c) => c.id).sort(), [...Object.keys(T.jeweler.polish), ...Object.keys(T.jeweler.jewels), 'jewel_crown'].sort());
    assert.deepEqual(Object.keys(T.jeweler.wear).sort(), Object.keys(T.jeweler.jewels).sort(), 'every piece made may be worn');
    for (const c of made) assert.equal(c.kind, 'material', c.id);
    for (const [id, p] of Object.entries(T.jeweler.polish)) assert.ok(CARDS[p.from] && !CARDS[p.from].made, id);
    for (const [id, j] of Object.entries(T.jeweler.jewels)) for (const need of Object.keys(j.needs)) assert.ok(CARDS[need], `${id}: ${need}`);
});

test('polishing: n rough gems and coins make n polished, a count; only from its level', () => {
    const s = rich();
    assert.equal(polishable(s, 'cut_ruby'), 3);
    assert.equal(polishable({ ...s, coins: 2000 }, 'cut_ruby'), 1, 'the coins too');
    const r = op(s, { type: 'jewelPolish', gem: 'cut_ruby', n: 2 });
    assert.equal(mintPlan(s, { type: 'jewelPolish', gem: 'cut_ruby', n: 2 }, NOW).length, 0, 'nothing numbered');
    assert.deepEqual([r.save.stacks.ruby, r.save.stacks.cut_ruby, r.save.coins], [1, 2, s.coins - 2 * T.jeweler.polish.cut_ruby.coins]);
    assert.equal(r.save.index.cut_ruby.n, 2, 'in the index');
    assert.throws(() => op(s, { type: 'jewelPolish', gem: 'cut_ruby', n: 4 }), /It takes 4 Ruby/);
    assert.throws(() => op(s, { type: 'jewelPolish', gem: 'ruby' }), /no such gem/);
    assert.throws(() => op(s, { type: 'jewelPolish', gem: 'cut_ruby', n: 0 }), /number/);
    assert.throws(() => op(rich(unlockLevel('jeweler') - 1), { type: 'jewelPolish', gem: 'cut_ruby' }), /opens at level/);
});

test('a jewel: polished gems, gold and coins make one; Gold Nuggets while the Mountains are shut, a Gold Ingot once they open', () => {
    let s = rich();
    assert.throws(() => op(s, { type: 'jewelMake', item: 'ruby_ring' }), /It takes 1 Cut Ruby/);
    s = op(s, { type: 'jewelPolish', gem: 'cut_ruby', n: 1 }).save;
    // (shut: the ingot is smelted only at the Mountains, so the nuggets it took before)
    assert.deepEqual(jewelPrice('ruby_ring').needs, { cut_ruby: 1, gold_nugget: 5 });
    let r = op(s, { type: 'jewelMake', item: 'ruby_ring' });
    assert.deepEqual([r.save.stacks.ruby_ring, r.save.stacks.cut_ruby || 0, r.save.stacks.gold_nugget, r.save.stacks.gold_ingot, r.save.coins, r.result.isNew], [1, 0, 10, 3, s.coins - T.jeweler.jewels.ruby_ring.coins, true]);
    setFeature('mountains', true);
    try {
        assert.deepEqual(jewelPrice('ruby_ring').needs, { cut_ruby: 1, gold_ingot: 1 });
        r = op(s, { type: 'jewelMake', item: 'ruby_ring' });
        assert.deepEqual([r.save.stacks.ruby_ring, r.save.stacks.gold_nugget, r.save.stacks.gold_ingot], [1, 15, 2]);
        assert.throws(() => op({ ...s, stacks: { ...s.stacks, gold_ingot: 0 } }, { type: 'jewelMake', item: 'ruby_ring' }), /Gold Ingot/);
    } finally { setFeature('mountains', false); }
    assert.throws(() => op(s, { type: 'jewelMake', item: 'ruby' }), /no such thing/);
});

test('a piece worn: one at a time, only while held; it gives its bonus like a treasure, and the look word is as before without one', () => {
    const s = rich();
    const plain = profileOf(s).look;
    const ringed = writeLook({ ...readLook(plain), jewel: 'ruby_ring' });
    assert.throws(() => op(s, { type: 'setProfile', look: ringed }), /not yours yet/, 'not made yet');
    const made = op({ ...s, stacks: { ...s.stacks, cut_ruby: 1 } }, { type: 'jewelMake', item: 'ruby_ring' }).save;
    const worn = op(made, { type: 'setProfile', look: ringed }).save;
    assert.equal(jewelOf(worn), 'ruby_ring');
    assert.equal(treasurePct(worn, 'dmgPct', NOW) - treasurePct(made, 'dmgPct', NOW), T.jeweler.wear.ruby_ring.dmgPct);
    assert.equal(readLook(ringed).jewel, 'ruby_ring');
    assert.equal(writeLook({ ...readLook(ringed), jewel: 'none' }), plain, 'taken off: the same word as before the jewels');
    const gone = { ...worn, stacks: { ...worn.stacks, ruby_ring: 0 } };
    assert.equal(jewelOf(gone), null, 'not held: not worn');
    assert.equal(readLook(profileOf(gone).look).jewel, 'none', 'and not drawn');
    assert.equal(treasurePct(gone, 'dmgPct', NOW), treasurePct(made, 'dmgPct', NOW));
});

test('the shops\' places have names of their own: one the same as another room\'s took that place\'s words and sparkle', async () => {
    const rooms = await Promise.all(['outpost', 'cave', 'library', 'casino', 'clothes', 'clothesback', 'smithy', 'petshop', 'jeweler']
        .map(async (f) => [f, Object.values(await import(`../js/data/${f}.js`))[0].places]));
    const seen = new Map();
    for (const [room, places] of rooms) {
        for (const id of Object.keys(places)) {
            if (id === 'door' || id === 'map') continue;              // (every room has its way out; the Plaza's places are by season)
            assert.ok(!seen.has(id), `"${id}" is a place of both ${seen.get(id)} and ${room}`);
            seen.set(id, room);
        }
    }
});
