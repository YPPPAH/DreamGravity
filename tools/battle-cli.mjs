// Plays one battle as text, to read how the rules behave.
//   node tools/battle-cli.mjs [stage=1] [seed=1] [policy=auto|careful] [level=1] [cards=a,b,c]
import { CARDS } from '../js/data/cards.js';
import { totalXpFor, unitOf, evenQuality } from '../js/game/cards.js';
import { playOut } from '../js/game/battle.js';
import { autoAction, carefulAction } from '../js/game/ai.js';
import { stageEnemies, stageInfo } from '../js/game/stages.js';

const [stage = '1', seed = '1', policy = 'auto', level = '1', cards = 'ember_fox,river_otter,wild_boar'] = process.argv.slice(2);
const squad = cards.split(',').map((id) => {
    if (!CARDS[id]) throw new Error(`unknown card: ${id}`);
    return unitOf({ id, n: 1, q: evenQuality(id, 50), xp: totalXpFor(Number(level)), at: 0 });       // a middling copy
});
const foes = stageEnemies(Number(stage));
const { state, events } = playOut({ seed: Number(seed), sides: [squad, foes], policies: [policy === 'careful' ? carefulAction : autoAction, autoAction] });

const name = (id) => `${id < 3 ? 'you' : 'foe'}:${state.units[id].name}`;
console.log(`Stage ${stage}`, stageInfo(Number(stage)));
for (const side of [squad, foes]) console.log(side.filter(Boolean).map((u) => `${u.name} ${u.dmg}/${u.maxHp}${u.turns > 1 ? ` (${u.turns} turns a round)` : ''}`).join('  |  '));
for (const e of events) {
    switch (e.t) {
        case 'round': console.log(`--- round ${e.round}`); break;
        case 'action': console.log(`${name(e.unit)} uses ${e.name}${e.target == null ? '' : ' on ' + name(e.target)}`); break;
        case 'damage': console.log(`    ${name(e.unit)} takes ${e.amount}${e.absorbed ? ` (${e.absorbed} on shield)` : ''}${e.strong ? ' STRONG' : ''}${e.weak ? ' weak' : ''}${e.kind !== 'hit' ? ' [' + e.kind + ']' : ''} -> ${e.hp}`); break;
        case 'heal': console.log(`    ${name(e.unit)} heals ${e.amount} -> ${e.hp}`); break;
        case 'shield': console.log(`    ${name(e.unit)} shield ${e.shield}`); break;
        case 'status': console.log(`    ${name(e.unit)} is ${e.id} (${e.turns} turns${e.power ? ', ' + e.power : ''})`); break;
        case 'skip': console.log(`${name(e.unit)} is stunned and skips`); break;
        case 'death': console.log(`    ${name(e.unit)} is down`); break;
        case 'trigger': console.log(`    [${e.name}]`); break;
        case 'end': console.log(`=== ${e.winner === 0 ? 'YOU WIN' : 'you lose'} in round ${state.round}`); break;
    }
}
