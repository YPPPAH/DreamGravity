// Home: where things stand, and the three ways to play.
import { T } from '../../data/tuning.js';
import { CARD_IDS } from '../../data/cards.js';
import { coinsPerHour } from '../../game/idle.js';
import { stageInfo } from '../../game/stages.js';
import { expeditionsBack } from './expeditions.js';
import { squadValue, squadUnits } from '../../game/ops.js';
import { h, button, num, icon, duration } from '../dom.js';
import { openPacks } from './packs.js';

export function homeScreen(ui) {
    const s = ui.store.save;
    const packs = Object.values(s.packs).reduce((a, b) => a + b, 0);
    const cards = Object.keys(s.cards).length;
    const hasSquad = squadUnits(s).some(Boolean);
    const next = stageInfo(s.progress.cleared + 1);
    const back = expeditionsBack(s);
    const tile = (label, value) => h('div', { class: 'stat' }, h('span', { class: 'stat-n' }, value), h('span', { class: 'stat-l' }, label));

    const todo = [];
    if (packs > 0) {
        todo.push(h('div', { class: 'panel panel--call' },
            h('p', { class: 'head' }, packs === 1 ? 'You have a pack to open' : `You have ${packs} packs to open`),
            button('Open', () => openPacks(ui), { cls: 'btn--go' })));
    } else if (!hasSquad && cards > 0) {
        todo.push(h('div', { class: 'panel panel--call' },
            h('p', { class: 'head' }, 'Your squad is empty'),
            button('Build a squad', () => ui.go('squad'), { cls: 'btn--go' })));
    }

    const mode = (title, when, body, action) => h('div', { class: 'panel mode' },
        h('p', { class: 'mode-when' }, when), h('h2', { class: 'head' }, title), h('p', { class: 'plain' }, body), action);

    return {
        el: h('section', { class: 'screen home' },
            ...todo,
            h('div', { class: 'stats' },
                tile('Stages beaten', num(s.progress.cleared)),
                tile('Squad value', num(squadValue(s))),
                tile('Cards', num(cards)),
                tile('Index', `${Object.keys(s.index).length}/${CARD_IDS.length}`)),
            mode('The Trail', 'When you play',
                `Fight stage ${next.n}${next.boss ? ', a boss,' : ''} yourself. Every new stage you beat gives a pack.`,
                button('Play', () => ui.go('play'), { cls: 'btn--go' })),
            mode('The Farm', s.farm.on ? `Running on stage ${s.farm.stage}` : 'All the time, also while away',
                s.progress.cleared
                    ? h('span', null, 'Auto replays a stage you have beaten, even with the game closed (up to ', duration(T.farm.capMs), '). Wins give XP and ', icon('coin', ''), ` ${num(coinsPerHour(s.farm.stage || s.progress.cleared))} coins an hour.`)
                    : 'Auto replays a stage you have beaten, even with the game closed, for XP and coins. Beat stage 1 to open it.',
                button(s.farm.on ? 'Farm' : 'Start the Farm', () => ui.go('play/farm'), { disabled: !s.progress.cleared, cls: s.progress.cleared && !s.farm.on ? 'btn--go' : '' })),
            mode('Expeditions', back ? `${back} back` : `${s.expeditions.length} of ${T.expedition.slots} out`,
                'Send spare creatures away for a while. Each brings back an equipment or a blessing.',
                button(back ? 'Collect' : 'Expeditions', () => ui.go('play/expeditions'), { cls: back ? 'btn--go' : '' })),
            h('div', { class: 'row row--end' }, button('Settings', () => ui.go('settings'), { cls: 'btn--quiet' }))),
    };
}
