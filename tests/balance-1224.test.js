// The balance changes of 2026-12-24 (docs/balance-ideas-2026-12-24.md, the owner's picks): the numbers as decided.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CARDS } from '../js/data/cards.js';
import { blessingFace, attachmentText } from '../js/game/describe.js';

test('B10 blessings: the shield-on-hit ones and the start/death blasts lower, Phoenix a team shield, kill heals higher', () => {
    const want = { bubble_blessing: 4, cloud_blessing: 4, quartz_blessing: 6, tsunami_blessing: 18, pyre_blessing: 28, phoenix_blessing: 30, feast_blessing: 30, rain_blessing: 16 };
    for (const [id, p] of Object.entries(want)) assert.equal(CARDS[id].base.power, p, id);
    const fx = CARDS.phoenix_blessing.grant.triggers[0];
    assert.equal(fx.on, 'death');
    assert.deepEqual(fx.effects, [{ op: 'shield', to: 'allAllies', pctMax: '$' }]);
    // the card texts are written from the numbers: they say the new ones by themselves
    const lo = CARDS.phoenix_blessing.stats.power[0];
    assert.equal(blessingFace(CARDS.phoenix_blessing), `On death: ${lo}% team shield`);
    assert.match(attachmentText(CARDS.phoenix_blessing), /shields all allies for 30 to/);
    assert.ok(blessingFace(CARDS.bubble_blessing).includes(`${CARDS.bubble_blessing.stats.power[0]}% shield`));
});

test('B11 the player level track: levels 21-50, odd a Materials Pack, even an Advanced Pack, every fifth more', async () => {
    const { T } = await import('../js/data/tuning.js');
    const tr = T.player.track;
    assert.deepEqual(Object.keys(tr).map(Number), Array.from({ length: 30 }, (_, i) => 21 + i));
    assert.deepEqual(tr[21].packs, { materials: 1 });
    assert.deepEqual(tr[22].packs, { advanced: 1 });
    assert.deepEqual(tr[25].packs, { materials: 1, mutated_advanced: 1, pack_of_packs: 1 });
    assert.deepEqual(tr[30].packs, { advanced: 1, mutated_advanced: 1, pack_of_packs: 1 });
    assert.deepEqual(tr[35].packs, { materials: 1, mutated_advanced: 1, pack_of_packs: 1, epic: 1 });
    assert.deepEqual(tr[50].packs, { advanced: 1, mutated_advanced: 1, pack_of_packs: 1, epic: 1 });
    for (const r of Object.values(tr)) for (const p of Object.keys(r.packs)) assert.ok(T.packs[p], p);
});

test('B11 the track is paid once a level: on the move that reaches it, and all at once to a save already past it', async () => {
    const { newSave, validate } = await import('../js/game/save.js');
    const { applyOp } = await import('../js/game/ops.js');
    const { playerXpFor, gainPlayerXp } = await import('../js/game/player.js');
    const NOW = 1_800_000_000_000;
    const op = (s) => applyOp(s, { type: 'readLetters' }, { now: NOW, dateKey: '2027-01-15' });
    const packs = (s) => ({ ...s.packs });
    // a save at level 20: nothing yet
    let s = newSave(5, NOW);
    s.player.xp = playerXpFor(20);
    let r = op(s);
    assert.equal(r.result.track, undefined);
    assert.deepEqual(packs(r.save), packs(s));
    // XP to level 22 within one move (the Farm's): 21 and 22 paid, then never again
    s = r.save;
    const before = packs(s);
    s = structuredClone(s);
    gainPlayerXp(s, playerXpFor(22) - s.player.xp);
    r = op(s);
    assert.deepEqual(r.result.track.map((x) => x.level), [21, 22]);
    assert.equal(r.save.packs.materials, (before.materials || 0) + 1);
    assert.equal(r.save.packs.advanced, (before.advanced || 0) + 1);
    assert.equal(r.save.player.paid, 22);
    const again = op(r.save);
    assert.equal(again.result.track, undefined, 'not paid twice');
    assert.deepEqual(again.save.packs, r.save.packs);
    assert.equal(validate(JSON.parse(JSON.stringify(r.save))).player.paid, 22, 'kept on load');
    // a save from before the track, already at level 40 (no `paid`): levels 21-40 all paid at its next move, once
    const old = newSave(6, NOW);
    old.player = { xp: playerXpFor(40) };
    const o = op(validate(JSON.parse(JSON.stringify(old))));
    assert.deepEqual(o.result.track.map((x) => x.level), Array.from({ length: 20 }, (_, i) => 21 + i));
    assert.equal(o.save.packs.materials || 0, (old.packs.materials || 0) + 10);
    assert.equal(o.save.packs.advanced || 0, (old.packs.advanced || 0) + 10);
    assert.equal(o.save.packs.mutated_advanced || 0, (old.packs.mutated_advanced || 0) + 4);
    assert.equal(o.save.packs.pack_of_packs || 0, (old.packs.pack_of_packs || 0) + 4);
    assert.equal(o.save.packs.epic || 0, (old.packs.epic || 0) + 2);
    assert.equal(op(o.save).result.track, undefined);
});

test('B11 the level sheet lists the track, the Daily Hunt steps and the Galaxy cape at 30', async () => {
    const { levelGifts, trackUpText } = await import('../js/ui/screens/level.js');
    const g = Object.fromEntries(levelGifts().map((x) => [x.level, x]));
    assert.equal(g[10].daily, 'beginner');
    assert.equal(g[20].daily, 'advanced');
    assert.equal(g[30].daily, 'epic');
    assert.deepEqual(g[30].clothes, ['galaxy']);
    assert.ok(g[21] && g[50]);
    assert.equal(trackUpText(21, 22), 'Level 22 reward: +1 Advanced Pack');
    assert.equal(trackUpText(5, 20), null);
});

test('B12 Geode Golem, nerfed a little: health 170 -> 162, Stone Body takes 15% less (was 20%)', async () => {
    const { passiveFace } = await import('../js/game/describe.js');
    const g = CARDS.geode_golem;
    assert.deepEqual(g.base, { damage: 30, health: 162 });
    assert.deepEqual(g.passive.mods, [{ mod: 'takePct', pct: -15 }]);
    assert.equal(g.passive.triggers[0].effects[0].turns, 2, 'the taunt stays');
    assert.match(passiveFace(g.passive), /15/);
});

test('B13 Fury and Hunter\'s Stew, 5 points less each: Fury +20% damage, the Stew +15%', async () => {
    const { T } = await import('../js/data/tuning.js');
    const { withFury, withDishes } = await import('../js/game/event.js');
    assert.equal(T.items.fury.dmgPct, 20);
    assert.equal(T.items.hunters_stew.dmgPct, 15);
    assert.equal(T.items.hunters_stew.healPct, 2, 'its heal stays');
    const u = { dmg: 100, maxHp: 100, passives: [] };
    assert.equal(withFury(u).dmg, 120);
    assert.equal(withDishes(withFury(u), ['hunters_stew']).dmg, 138);
});
