// Families (js/data/families.js): every creature has one; two or three of one on a side get its bonus in battle.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CARDS, CARD_IDS } from '../js/data/cards.js';
import { FAMILIES, FAMILY_OF } from '../js/data/families.js';
import { wildUnit } from '../js/game/cards.js';
import { createBattle, playOut } from '../js/game/battle.js';
import { familyText } from '../js/game/describe.js';
import { autoAction } from '../js/game/ai.js';

test('every creature belongs to one family, and every family has creatures of three rarities at least', () => {
    for (const id of CARD_IDS.filter((i) => CARDS[i].kind === 'creature')) assert.ok(FAMILIES[FAMILY_OF[id]], `${id} has a family`);
    for (const f of Object.keys(FAMILIES)) {
        const rar = new Set(Object.keys(FAMILY_OF).filter((id) => FAMILY_OF[id] === f).map((id) => CARDS[id].rarity));
        assert.ok(rar.size >= 3, `${f}: ${[...rar]}`);
        assert.ok(familyText(Object.keys(FAMILY_OF).find((id) => FAMILY_OF[id] === f)).three, f);
    }
});

const unitsOf = (ids) => ids.map((id) => wildUnit(id));
const names = (s, side) => s.units.filter((u) => u && u.side === side).map((u) => u.passives.map((p) => p.name));
test('three of a family: each gets its power; two: the small bonus; mixed: nothing', () => {
    const three = createBattle({ seed: 3, sides: [unitsOf(['ember_fox', 'blaze_tiger', 'timber_wolf']), unitsOf(['ember_fox', 'reef_crab', 'dragonfly'])] }).state;
    for (const u of three.units.slice(0, 3)) {
        assert.deepEqual(u.family, { id: 'hunters', n: 3 });
        assert.ok(u.passives.some((p) => p.name === 'Hunters' && p.mods[0].pct === 40));
    }
    assert.ok(names(three, 1).every((ps) => !ps.includes('Hunters')), 'the other side: three families, no bonus');
    const two = createBattle({ seed: 3, sides: [unitsOf(['ember_fox', 'blaze_tiger', 'reef_crab']), unitsOf(['dragonfly'])] }).state;
    assert.ok(two.units[0].passives.some((p) => p.name === 'Hunters' && p.mods[0].pct === 20));
    assert.ok(!two.units[2].family);
});

test('a battle with family bonuses still ends, the same each time', () => {
    const sides = [unitsOf(['reef_crab', 'snapping_turtle', 'hedgehog']), unitsOf(['moon_jelly', 'seahorse', 'tide_starfish'])];
    const a = playOut({ seed: 7, sides, policies: [autoAction, autoAction] });
    const b = playOut({ seed: 7, sides, policies: [autoAction, autoAction] });
    assert.ok(a.state.winner != null);
    assert.deepEqual(a.state.winner, b.state.winner);
});
