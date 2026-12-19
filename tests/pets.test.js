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
import { makeRng } from '../js/game/rng.js';
import { CARDS } from '../js/data/cards.js';
import { EARNED_PETS, batchesOf, cleanPets, petPct, readPetWord, foodState, mealsOf, giftOf } from '../js/game/pets.js';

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
    assert.deepEqual(s.pets.food, { plain: 5 }, 'the shop\'s sacks: plain food');
    // made at the table of fish and fruit
    assert.throws(() => op(s, { type: 'petFoodMake', recipe: 'kibble' }), /needs 20 common fish/);
    const fishy = { ...s, stacks: { ...s.stacks, minnow: 10, perch: 12, seeds: 2 } };
    assert.equal(foodState(fishy, 'kibble').ok, true);
    const made = after(fishy, { type: 'petFoodMake', recipe: 'kibble' });
    assert.deepEqual(made.pets.food, { plain: 5, kibble: T.pets.food.kibble.makes }, 'meals kept by kind');
    assert.deepEqual([made.stacks.perch || 0, made.stacks.minnow, made.stacks.seeds], [0, 2, 1], 'the most plentiful fish first');
    // several batches at once: as many as the fish and fruit allow
    const lots = { ...s, stacks: { ...s.stacks, minnow: 50, perch: 10, seeds: 3 } };
    assert.equal(batchesOf(lots, 'kibble'), 3);
    const three = after(lots, { type: 'petFoodMake', recipe: 'kibble', n: 3 });
    assert.equal(mealsOf(three), 5 + 3 * T.pets.food.kibble.makes);
    assert.equal((three.stacks.minnow || 0) + (three.stacks.perch || 0) + (three.stacks.seeds || 0), 0);
    assert.throws(() => op(lots, { type: 'petFoodMake', recipe: 'kibble', n: 4 }), /needs 20 common fish/, 'not more than there is');
    assert.throws(() => op(lots, { type: 'petFoodMake', recipe: 'kibble', n: 0 }), /number of batches/);
    // the fish chosen: only those kinds go in
    const perchy = { ...lots, stacks: { ...lots.stacks, perch: 25 } };
    const chosen = after(perchy, { type: 'petFoodMake', recipe: 'kibble', fish: ['perch'] });
    assert.deepEqual([chosen.stacks.minnow, chosen.stacks.perch], [50, 5], 'the perch, not the more plentiful minnows');
    assert.equal(batchesOf(lots, 'kibble', ['perch']), 0, 'ten perch are not a batch of twenty');
    assert.throws(() => op(perchy, { type: 'petFoodMake', recipe: 'kibble', fish: ['perch'], n: 2 }), /needs 20 common fish/);
    assert.throws(() => op(lots, { type: 'petFoodMake', recipe: 'kibble', fish: ['seeds'] }), /not fish for it/);
    assert.throws(() => op(lots, { type: 'petFoodMake', recipe: 'kibble', fish: [] }), /not fish for it/);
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

test('patted once a day: a gift of a material or a pack, the same on every screen', () => {
    let s = after(rich(), { type: 'petBuy', pet: 'bunny' });
    assert.throws(() => op(newSave(1, NOW), { type: 'petPat' }), /No pet/);
    const kinds = new Set();
    for (let d = 0; d < 60; d++) {
        const t = NOW + d * DAY;
        if (d === 1) assert.throws(() => op({ ...s, pets: { ...s.pets, have: { bunny: { ...s.pets.have.bunny, fedAt: 0 } } } }, { type: 'petPat' }, t), /hungry/, 'a hungry pet is fed first');
        s = { ...s, pets: { ...s.pets, have: { ...s.pets.have, bunny: { ...s.pets.have.bunny, fedAt: t } } } };      // (fed that day)
        const r = op(s, { type: 'petPat' }, t);
        assert.deepEqual(op(s, { type: 'petPat' }, t).result, r.result, 'the same of the same save and day');
        assert.equal(r.result.coins, undefined, 'no coins');
        kinds.add(r.result.pack ? 'pack' : 'material');
        if (r.result.material) assert.equal(r.save.stacks[r.result.material], (s.stacks[r.result.material] || 0) + 1);
        s = r.save;
        assert.throws(() => op(s, { type: 'petPat' }, t + 1000), /patted today/);
    }
    assert.ok(kinds.has('material'));
});

test('a hungry pet eats the meal chosen for it, one the player has', () => {
    let s = after(rich(), { type: 'petBuy', pet: 'bunny' }, { type: 'petFoodBuy', n: 2 });
    s = { ...s, pets: { ...s.pets, food: { ...s.pets.food, honey_treat: 1, kibble: 3 } } };
    const r = op(s, { type: 'petFeed', meal: 'kibble' });
    assert.equal(r.result.meal, 'kibble', 'not the best: the one chosen');
    assert.deepEqual(r.save.pets.food, { plain: 2, honey_treat: 1, kibble: 2 });
    assert.throws(() => op(s, { type: 'petFeed', meal: 'berry_mash' }), /none of that food/);
    assert.throws(() => op(s, { type: 'petFeed', meal: 'cake' }), /none of that food/);
});

test('a hungry pet eats the best meal there is, and the pat after it brings by what it ate', () => {
    let s = after(rich(), { type: 'petBuy', pet: 'bunny' }, { type: 'petFoodBuy', n: 2 });
    s = { ...s, pets: { ...s.pets, food: { ...s.pets.food, honey_treat: 1, kibble: 3 } } };
    const r = op(s, { type: 'petFeed' });
    assert.equal(r.result.meal, 'honey_treat', 'the best first');
    assert.deepEqual(r.save.pets.food, { plain: 2, kibble: 3 }, 'none of it left: gone from the list');
    assert.equal(r.save.pets.have.bunny.meal, 'honey_treat');
    assert.equal(op(r.save, { type: 'petPat' }).result.meal, 'honey_treat');
    assert.equal(after(r.save, [{ type: 'petFeed' }, NOW + DAY]).pets.have.bunny.meal, 'kibble', 'then the next best');
    // the better the food, the better the gift: over many days, more coins and rarer finds
    const RANK = { junk: 0, uncommon: 1, rare: 2, epic: 3 }, PACK = { beginner: 1, mutated_beginner: 1, advanced: 3, mutated_advanced: 3, epic: 5, mutated_epic: 5 };
    const worth = (meal) => {
        let n = 0;
        for (let d = 0; d < 600; d++) {
            const g = giftOf(makeRng(d * 7 + 1).next, meal);
            assert.equal(g.coins, undefined);
            n += g.pack ? PACK[g.pack] * 2 : RANK[CARDS[g.material].rarity];
        }
        return n;
    };
    const order = T.pets.meals.slice().reverse().map(worth);
    for (let k = 1; k < order.length; k++) assert.ok(order[k] > order[k - 1], `${T.pets.meals.slice().reverse()[k]}: ${order}`);
    for (const meal of T.pets.meals) for (const pack of Object.keys(T.pets.gift[meal].packs)) {
        assert.ok(!pack.startsWith('materials'), `${meal}: no Materials packs`);
        const twin = pack.startsWith('mutated_') ? pack.slice(8) : `mutated_${pack}`;
        assert.equal(T.pets.gift[meal].packs[twin], T.pets.gift[meal].packs[pack], `${meal}: ${pack} as likely as ${twin}`);
    }
    // a save of before the kinds: its one count is plain food
    assert.deepEqual(cleanPets({ have: {}, food: 7 }).food, { plain: 7 });
});

test('the special pets are earned by what the save shows; a save keeps only sound pets', () => {
    const s = rich();
    const r = op({ ...s, counters: { ...s.counters, shake: 1000 } }, { type: 'petFoodBuy', n: 1 });
    assert.deepEqual(r.result.pets, ['slime']);
    assert.ok(r.save.pets.have.slime);
    assert.deepEqual(cleanPets({ have: { puppy: { tag: 'nope', fedAt: -1, days: 2.5 }, unicorn: {} }, with: 'unicorn', tags: ['coin', 'coin', 'gold'], food: -3, patDay: 'x' }),
        { have: { puppy: { tag: null, fedAt: 0, days: 0, last: null, meal: null } }, with: null, tags: ['coin'], food: {}, patDay: null });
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
