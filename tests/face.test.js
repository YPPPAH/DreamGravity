// What a skill does, on a card's face (js/game/describe.js abilityFace, passiveFace, blessingFace).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CARDS, CARD_IDS } from '../js/data/cards.js';
import { abilityFace, passiveFace, blessingFace } from '../js/game/describe.js';

const bad = /undefined|NaN|null|^\s*$/;
test('every creature: its ability and trait in a few words, with numbers', () => {
    for (const id of CARD_IDS.filter((i) => CARDS[i].kind === 'creature')) {
        const def = CARDS[id];
        const a = abilityFace(def.ability);
        assert.ok(!bad.test(a) && /\d/.test(a) && a.length <= 40, `${id}: "${a}"`);
        if (def.passive) {
            const p = passiveFace(def.passive);
            assert.ok(!bad.test(p) && p.length <= 48, `${id}: "${p}"`);
        }
    }
});
test('every blessing: what it does with its own power', () => {
    for (const id of CARD_IDS.filter((i) => CARDS[i].kind === 'blessing')) {
        const f = blessingFace(CARDS[id]);
        assert.ok(!bad.test(f) && f.includes(String(CARDS[id].stats.power[0])), `${id}: "${f}"`);
    }
});
test('the words read as the user asked: a heal on itself says self-heal', () => {
    assert.equal(passiveFace({ triggers: [{ on: 'turnStart', effects: [{ op: 'heal', to: 'self', pctMax: 6 }] }] }), 'Each turn: 6% self-heal');
    assert.equal(abilityFace({ effects: [{ op: 'damage', to: 'target', pct: 150 }, { op: 'status', to: 'target', id: 'burn', turns: 2, power: 30 }] }), '150% hit, 30% burn');
});
