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
