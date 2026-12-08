// The battle screen's preview, turn order and move lines (js/game/preview.js, js/game/describe.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import { CARDS, CARD_IDS } from '../js/data/cards.js';
import { createBattle, applyAction, legalActions } from '../js/game/battle.js';
import { previewAction, upcoming } from '../js/game/preview.js';
import { moveLine } from '../js/game/describe.js';
import { stageEnemies } from '../js/game/stages.js';

const ab = (effects, target = 'enemy') => ({ name: 'Test', cost: 1, target, ai: 'always', effects });
const unit = (o = {}) => ({
    cardId: 'test', name: 'Unit', element: o.element || 'fire', level: 1, dmg: o.dmg ?? 10, maxHp: o.maxHp ?? 100,
    cost: 1, ability: o.ability || ab([{ op: 'damage', to: 'target', pct: 200 }]), passives: o.passives || [], turns: o.turns,
});

/** What really happens to each creature during the move, read from the battle's own events up to the next turn. */
function truth(state, action) {
    const out = {};
    for (const e of applyAction(state, action).events) {
        if (e.t === 'turn' || e.t === 'end') break;
        const u = state.units[e.unit];
        if (e.t === 'damage') out[e.unit] = { ...(out[e.unit] || {}), hp: e.hp, shield: e.shield, ko: e.hp <= 0 };
        if (e.t === 'heal') out[e.unit] = { shield: u.shield, ...(out[e.unit] || {}), hp: e.hp, ko: false };
    }
    return out;
}

test('the preview of a move is what the move then does, and changes nothing', () => {
    const moves = [
        ab([{ op: 'damage', to: 'target', pct: 150 }]),
        ab([{ op: 'damage', to: 'allEnemies', pct: 60 }], 'none'),
        ab([{ op: 'damage', to: 'randomEnemy', pct: 30, hits: 5 }], 'none'),
        ab([{ op: 'damage', to: 'target', pct: 900 }]),
        ab([{ op: 'heal', to: 'allAllies', pctMax: 20 }, { op: 'shield', to: 'self', pctMax: 30 }], 'none'),
        ab([{ op: 'damage', to: 'target', pct: 100 }, { op: 'status', to: 'target', id: 'burn', turns: 2, power: 50 }]),
    ];
    for (const ability of moves) {
        let { state } = createBattle({ seed: 7, sides: [[unit({ dmg: 20, ability }), unit()], [unit({ element: 'air' }), unit(), unit({ maxHp: 40 })]] });
        // wound side 0 a little, so a heal shows
        state = structuredClone(state);
        state.units[1].hp = 50;
        state.units[0].charge = 1;
        const frozen = JSON.stringify(state);
        for (const action of legalActions(state)) {
            const p = previewAction(state, action);
            assert.equal(JSON.stringify(state), frozen, 'the battle is untouched');
            const real = truth(state, action);
            for (const [id, r] of Object.entries(real)) {
                const u = state.units[id];
                const q = p[id];
                assert.ok(q, `the preview names creature ${id}`);
                if (r.hp < u.hp) assert.equal(Math.min(u.hp + u.shield, q.lost), u.hp + u.shield - r.hp - r.shield, 'the damage shown is the damage done');
                if (r.hp > u.hp) assert.equal(q.healed, r.hp - u.hp);
                assert.equal(q.ko, r.ko);
            }
        }
    }
    // an attack on a weak enemy says it would be strong
    const { state } = createBattle({ seed: 1, sides: [[unit()], [unit({ element: 'air' })]] });
    assert.equal(previewAction(state, { type: 'attack', target: 3 })[3].strong, true);
    assert.deepEqual(previewAction(state, { type: 'attack', target: 3 })[3].lost, 15);
});

test('the turn-order strip starts with the creature acting now and skips the fallen', () => {
    let { state } = createBattle({ seed: 1, sides: [[unit(), unit(), unit()], [unit(), unit(), unit()]] });
    assert.deepEqual(upcoming(state, 6), [0, 3, 1, 4, 2, 5]);
    state = structuredClone(state);
    state.units[4].hp = 0;
    assert.deepEqual(upcoming(state, 6), [0, 3, 1, 2, 5, 0]);
    // a boss takes three places in each round
    const boss = createBattle({ seed: 1, sides: [[unit(), unit(), unit()], [null, unit({ turns: 3 }), null]] }).state;
    assert.deepEqual(upcoming(boss, 6), [0, 4, 1, 4, 2, 4]);
    assert.deepEqual(upcoming({ ...boss, winner: 0 }, 6), []);
});

test('every move has one short line for its button', () => {
    assert.equal(moveLine(null), '100% to one');
    const abilities = CARD_IDS.map((id) => CARDS[id].ability).filter(Boolean);
    for (let n = 1; n <= 60; n++) for (const u of stageEnemies(n)) if (u) abilities.push(u.ability);
    for (const a of abilities) {
        const line = moveLine(a);
        assert.ok(line.length >= 6 && line.length <= 46, `${a.name}: "${line}"`);
        assert.doesNotMatch(line, /undefined|NaN|\$/, a.name);
    }
    const byName = Object.fromEntries(abilities.map((a) => [a.name, moveLine(a)]));
    assert.equal(byName['Swarm'], '75% ×3 to random');
    assert.equal(byName['Flare Sting'], '95% ×2 to one, burns 2 turns');
});
