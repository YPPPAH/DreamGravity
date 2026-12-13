// The pet shop's pets (js/game/pets.js): bought, followed, tagged, fed, grown, patted; what others see; the special ones earned.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { T } from '../js/data/tuning.js';
import { PETS, PET_FRAME, PET_FEET, PET_VIEWS, PET_POSES } from '../js/data/pets.js';
import { applyOp } from '../js/game/ops.js';
import { newSave, migrate } from '../js/game/save.js';
import { playerXpFor, unlockLevel } from '../js/game/player.js';
import { profileOf } from '../js/game/profile.js';
import { treasurePct } from '../js/game/event.js';
import { EARNED_PETS, batchesOf, cleanPets, petPct, readPetWord, foodState } from '../js/game/pets.js';

const DAY = 86400000;
const NOW = Date.parse('2026-12-13T12:00:00Z');
const at = (t) => ({ now: t, dateKey: new Date(t).toISOString().slice(0, 10) });
const op = (save, o, t = NOW) => applyOp(save, o, at(t));
const rich = (coins = 1000000, level = unlockLevel('petshop')) => { const s = newSave(7, NOW); return { ...s, coins, player: { xp: playerXpFor(level) } }; };
const after = (save, ...ops) => ops.reduce((s, o) => (Array.isArray(o) ? op(s, o[0], o[1]) : op(s, o)).save, save);

test('every pet is drawn whole: each size, view and pose, the same frame, only its own colours', () => {
    for (const [id, p] of Object.entries(PETS)) {
        for (const size of ['baby', 'grown']) for (const view of PET_VIEWS) for (const pose of PET_POSES) {
            const rows = p[size][view][pose];
            assert.equal(rows.length, PET_FRAME[1], `${id} ${size} ${view} ${pose}`);
            for (const r of rows) {
                assert.equal(r.length, PET_FRAME[0]);
                for (const c of r) assert.ok(c === '.' || p.colours[c], `${id}: ${c}`);
            }
            assert.ok(rows.slice(0, PET_FEET + 1).some((r) => /[^.]/.test(r)), `${id} ${size} ${view} ${pose} is empty`);
        }
    }
    assert.deepEqual(Object.keys(EARNED_PETS).sort(), Object.keys(PETS).filter((id) => PETS[id].special).sort());
});

test('bought at the shop (from its level), a pet follows at once; tags, food, the shop\'s table', () => {
    assert.throws(() => op(rich(1000000, unlockLevel('petshop') - 1), { type: 'petBuy', pet: 'puppy' }), /opens at level/);
    assert.throws(() => op(rich(), { type: 'petBuy', pet: 'dragon' }), /no such pet/, 'the special ones are earned');
    assert.throws(() => op(rich(T.pets.price - 1), { type: 'petBuy', pet: 'puppy' }), /more coins/);
    let s = after(rich(), { type: 'petBuy', pet: 'puppy' });
    assert.equal(s.pets.with, 'puppy');
    assert.equal(s.coins, 1000000 - T.pets.price);
    assert.throws(() => op(s, { type: 'petBuy', pet: 'puppy' }), /yours already/);
    s = after(s, { type: 'petTagBuy', tag: 'coin' }, { type: 'petTagBuy', tag: 'xp' });
    assert.equal(s.pets.have.puppy.tag, 'coin', 'the first tag goes on the pet that has none');
    s = after(s, { type: 'petBuy', pet: 'kitten' }, { type: 'petTag', pet: 'kitten', tag: 'xp' }, { type: 'petFollow', pet: 'puppy' });
    assert.deepEqual([s.pets.with, s.pets.have.kitten.tag], ['puppy', 'xp']);
    assert.throws(() => op(s, { type: 'petTag', pet: 'kitten', tag: 'rare' }), /not yours/);
    s = after(s, { type: 'petFoodBuy', n: 5 });
    assert.equal(s.pets.food, 5);
    // made at the table of fish and fruit
    assert.throws(() => op(s, { type: 'petFoodMake', recipe: 'kibble' }), /needs 2 common fish/);
    const fishy = { ...s, stacks: { ...s.stacks, minnow: 1, perch: 3, seeds: 2 } };
    assert.equal(foodState(fishy, 'kibble').ok, true);
    const made = after(fishy, { type: 'petFoodMake', recipe: 'kibble' });
    assert.equal(made.pets.food, 5 + T.pets.food.kibble.makes);
    assert.deepEqual([made.stacks.perch, made.stacks.minnow || 0, made.stacks.seeds], [1, 1, 1], 'the most plentiful fish first');
    // several batches at once: as many as the fish and fruit allow
    const lots = { ...s, stacks: { ...s.stacks, minnow: 5, perch: 4, seeds: 3 } };
    assert.equal(batchesOf(lots, 'kibble'), 3);
    const three = after(lots, { type: 'petFoodMake', recipe: 'kibble', n: 3 });
    assert.equal(three.pets.food, 5 + 3 * T.pets.food.kibble.makes);
    assert.equal((three.stacks.minnow || 0) + (three.stacks.perch || 0) + (three.stacks.seeds || 0), 3);
    assert.throws(() => op(lots, { type: 'petFoodMake', recipe: 'kibble', n: 4 }), /needs 2 common fish/, 'not more than there is');
    assert.throws(() => op(lots, { type: 'petFoodMake', recipe: 'kibble', n: 0 }), /number of batches/);
});

test('fed, its tag counts (only the pet following); hungry, it does not; fed seven days, it is grown and gives more', () => {
    let s = after(rich(), { type: 'petBuy', pet: 'fox' }, { type: 'petTagBuy', tag: 'coin' }, { type: 'petFoodBuy', n: 20 });
    assert.equal(petPct(s, 'coinPct', NOW), 0, 'hungry: nothing');
    s = after(s, { type: 'petFeed' });
    assert.equal(petPct(s, 'coinPct', NOW), T.pets.bonus.baby);
    assert.equal(treasurePct(s, 'coinPct', NOW), T.pets.bonus.baby, 'added where the treasures\' bonuses are');
    assert.equal(petPct(s, 'xpPct', NOW), 0, 'only its tag\'s kind');
    assert.throws(() => op(s, { type: 'petFeed' }, NOW + 1000), /not hungry/);
    assert.equal(petPct(s, 'coinPct', NOW + T.pets.fedMs), 0, 'a day later it is hungry again');
    assert.equal(petPct(after(s, { type: 'petFollow', pet: null }), 'coinPct', NOW), 0, 'not following: nothing');
    for (let d = 1; d < T.pets.growDays; d++) s = after(s, [{ type: 'petFeed' }, NOW + d * DAY]);
    assert.equal(s.pets.have.fox.days, T.pets.growDays);
    assert.equal(petPct(s, 'coinPct', NOW + (T.pets.growDays - 1) * DAY), T.pets.bonus.grown);
    // the move's own time counts: a fight's coins with the pet fed
    assert.equal(readPetWord(profileOf(s, NOW + (T.pets.growDays - 1) * DAY).animal).grown, true);
    assert.deepEqual(readPetWord(profileOf(s, NOW + 30 * DAY).animal), { id: 'fox', grown: true, fed: false, tag: 'coin' }, 'the tag on its collar too');
    assert.equal(readPetWord('dragonfly.b.f'), null);
    assert.equal(readPetWord('fox.b.f.gold'), null, 'no tag there is not');
    assert.deepEqual(readPetWord('fox.b.h'), { id: 'fox', grown: false, fed: false, tag: null });
});

test('patted once a day: a gift of coins, a material or a pack, the same on every screen', () => {
    let s = after(rich(), { type: 'petBuy', pet: 'bunny' });
    assert.throws(() => op(newSave(1, NOW), { type: 'petPat' }), /No pet/);
    const kinds = new Set();
    for (let d = 0; d < 60; d++) {
        const t = NOW + d * DAY, r = op(s, { type: 'petPat' }, t);
        assert.deepEqual(op(s, { type: 'petPat' }, t).result, r.result, 'the same of the same save and day');
        kinds.add(r.result.coins ? 'coins' : r.result.pack ? 'pack' : 'material');
        if (r.result.coins) assert.ok(r.result.coins >= T.pets.gift.coins[0] && r.result.coins <= T.pets.gift.coins[1]);
        if (r.result.material) assert.equal(r.save.stacks[r.result.material], (s.stacks[r.result.material] || 0) + 1);
        s = r.save;
        assert.throws(() => op(s, { type: 'petPat' }, t + 1000), /patted today/);
    }
    assert.ok(kinds.has('coins') && kinds.has('material'));
});

test('the special pets are earned by what the save shows; a save keeps only sound pets', () => {
    const s = rich();
    const r = op({ ...s, counters: { ...s.counters, shake: 1000 } }, { type: 'petFoodBuy', n: 1 });
    assert.deepEqual(r.result.pets, ['slime']);
    assert.ok(r.save.pets.have.slime);
    assert.deepEqual(cleanPets({ have: { puppy: { tag: 'nope', fedAt: -1, days: 2.5 }, unicorn: {} }, with: 'unicorn', tags: ['coin', 'coin', 'gold'], food: -3, patDay: 'x' }),
        { have: { puppy: { tag: null, fedAt: 0, days: 0, last: null } }, with: null, tags: ['coin'], food: 0, patDay: null });
    assert.deepEqual(migrate({ ...s, pets: undefined }).pets, cleanPets(null), 'a save from before has none');
});

test('the shop\'s room has a pen for every pet, a hook for every tag, the mixing table', async () => {
    const { PETSHOP } = await import('../js/data/petshop.js');
    const ids = (prefix) => Object.keys(PETSHOP.places).filter((p) => p.startsWith(prefix)).map((p) => p.slice(prefix.length)).sort();
    assert.deepEqual(ids('pen_'), Object.keys(PETS).sort());
    assert.deepEqual(ids('tag_'), Object.keys(T.pets.tags).sort());
    for (const id of ['keeper', 'food', 'mixer', 'door']) assert.ok(PETSHOP.places[id], id);
    assert.equal(PETSHOP.places.door.to, 'plaza');
});
