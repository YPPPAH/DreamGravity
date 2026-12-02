// Home: where things stand, and the three ways to play.
import { T } from '../../data/tuning.js';
import { CARD_IDS } from '../../data/cards.js';
import { coinsPerHour } from '../../game/idle.js';
import { stageInfo, farmXp } from '../../game/stages.js';
import { squadValue, squadUnits } from '../../game/ops.js';
import { h, button, num, icon, duration } from '../dom.js';
import { openPacks } from './packs.js';

export function homeScreen(ui) {
    const s = ui.store.save;
    const packs = Object.values(s.packs).reduce((a, b) => a + b, 0);
    const cards = Object.keys(s.cards).length;
    const hasSquad = squadUnits(s).some(Boolean);
    const next = stageInfo(s.progress.cleared + 1);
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
            mode('The Farm', 'When the game is on screen',
                s.progress.cleared
                    ? `Auto replays a stage you have beaten. Each win gives your squad XP (${farmXp(s.farm.stage || s.progress.cleared)} on stage ${s.farm.stage || s.progress.cleared}).`
                    : 'Auto replays a stage you have beaten and gives your squad XP. Beat stage 1 to open it.',
                button('Farm', () => ui.go('play/farm'), { disabled: !s.progress.cleared })),
            mode('Away', 'When the game is off screen',
                h('span', null, 'You earn ', icon('coin', ''), ` ${num(coinsPerHour(s.progress.cleared))} coins an hour, for up to ${duration(T.afk.capMs)}. Beat more stages to earn faster.`),
                button('Shop', () => ui.go('shop'))),
            h('div', { class: 'row row--end' }, button('Settings', () => ui.go('settings'), { cls: 'btn--quiet' }))),
    };
}
