// The Cave on screen: a room the player walks into (js/data/cave.js). The monsters of the player's next
// Trail stage wait at the back of the arena, and today's Daily Hunt in its rune circle; a tap on them
// shows who they are and what a win gives, and Fight plays the battle on the map (js/ui/screens/battle.js):
// the player's three creatures step out in front of them, and a ring is drawn round the arena that the
// player keeps inside until the battle is over. The tablet opens the Cave's menu (practice, teams).
//
// Every battle of the Cave is played here: one started from the menu, or one still going when the page
// was loaded, brings the player into the Cave first.
import { T } from '../data/tuning.js';
import { CAVE } from '../data/cave.js';
import { stageInfo, stageEnemies, stageReward, dailyReward, dailyEnemies } from '../game/stages.js';
import { squadUnits } from '../game/ops.js';
import { moveLine } from '../game/describe.js';
import { h, button, icon, num, pix } from './dom.js';
import { dateKey } from './platform.js';
import { runBattle } from './screens/battle.js';
import { packsText } from './screens/packs.js';

const A = CAVE.arena;
// the part of the room shown while a battle is on: the arena, the monsters' heads and the player behind
const FOCUS = [A.at[0] - 64, A.foes[1][1] - 46, A.at[0] + 64, A.hero[1] + 8];

/** `world()`: the world on screen now; `scene()`: its id; `travel(id)`: goes there; `lobby`: the others. */
export function createCave({ store, ui, world, scene, travel, lobby }) {
    let here = false;
    let fighting = false;

    const save = () => store.save;
    const hasSquad = () => squadUnits(save()).some(Boolean);
    const next = () => stageInfo(save().progress.cleared + 1);
    const huntOpen = () => !(save().daily.date === dateKey() && save().daily.done);

    /** The monsters waiting: the next stage's at the back of the arena, today's hunt in its circle. */
    function draw() {
        if (!here) return;
        const list = [];
        if (!fighting) {
            stageEnemies(next().n).forEach((u, slot) => {
                if (u) list.push({ key: `trail.${slot}`, cardId: u.cardId, x: A.foes[slot][0], y: A.foes[slot][1], level: u.level, big: !!u.elder, stats: [u.maxHp, u.dmg] });
            });
            if (huntOpen()) {
                dailyEnemies(save().seed, dateKey(), save().progress.cleared).forEach((u, i) => {
                    list.push({ key: `hunt.${i}`, cardId: u.cardId, x: CAVE.hunt.stand[i][0], y: CAVE.hunt.stand[i][1], level: u.level });
                });
            }
        }
        world().setCreatures(list, (key) => card(key.startsWith('hunt') ? 'daily' : 'trail'));
    }

    /** One enemy's row on the card: its picture, name, numbers and ability in one line. */
    const row = (u) => h('div', { class: 'foe-row' },
        h('span', { class: 'foe-pic' }, pix(`assets/mini/${u.cardId}.png`, '')),
        h('span', { class: 'foe-text' },
            h('b', null, `${u.elder ? 'Boss ' : ''}${u.name}`, h('span', { class: 'soft' }, ` Lv ${u.level}`)),
            h('span', { class: 'foe-stats' }, icon(`el-${u.element}`, T.elementNames[u.element]), icon('hp', 'Health'), num(u.maxHp), ' ', icon('dmg', 'Damage'), num(u.dmg)),
            h('span', { class: 'foe-move' }, h('b', null, `${u.ability.name}: `), moveLine(u.ability))));

    /** Who waits, and what a win gives, with the button that starts the fight. */
    function card(mode) {
        if (fighting) return;
        const daily = mode === 'daily';
        if (daily && !huntOpen()) { ui.toast('You won today\'s hunt. A new one starts at midnight.'); return; }
        const n = next();
        const foes = (daily ? dailyEnemies(save().seed, dateKey(), save().progress.cleared) : stageEnemies(n.n)).filter(Boolean);
        const reward = daily ? dailyReward() : stageReward(n.n);
        const close = ui.modal(h('div', { class: 'foe-card' },
            h('p', { class: 'mode-when' }, daily ? 'Once a day' : `${T.elementNames[n.element]} area${n.lap > 1 ? `, lap ${n.lap}` : ''}`),
            h('h2', { class: 'head' }, daily ? 'Daily Hunt' : `Stage ${num(n.n)}`, !daily && n.boss ? h('span', { class: 'boss-tag' }, icon('elder', ''), ' Boss') : null),
            ...foes.map(row),
            h('p', { class: 'plain' }, `${daily ? 'A win gives' : 'First win:'} ${packsText(reward.pack, reward.count)}.`),
            hasSquad() ? null : h('p', { class: 'plain soft' }, 'Your squad is empty: build one at the chest.'),
            h('div', { class: 'row row--wrap' },
                button('Fight', () => { close(); start({ type: 'startBattle', mode }); }, { cls: 'btn--go btn--big', disabled: !hasSquad() }),
                button('Teams and practice', () => { close(); ui.go(daily ? 'cave/hunt' : 'cave'); }, { cls: 'btn--quiet' }))),
        { cls: 'sheet--small' });
    }

    let starting = false;
    /** Starts a battle (a move only the server makes, so both sides are what it will check), then plays it here. */
    async function start(op) {
        if (starting || fighting) return;
        starting = true;
        try {
            const r = await ui.ask(op);
            if (r) await play();
        } finally {
            starting = false;
        }
    }

    /** Plays the battle in the save in the arena: the player walks to it, the ring goes up, and down when it is over. */
    async function play() {
        if (fighting || !save().battle) return;
        if (scene() !== 'cave') travel('cave');
        ui.go(null);                             // (a menu over the world closes: the fight is on the map)
        fighting = true;
        const w = world();
        draw();
        w.holdBuddy(true);
        try {
            await new Promise((arrived) => {
                w.goTo(A.hero, arrived, A.at);
                setTimeout(arrived, 4000);          // (in case the walk is cut short)
            });
            w.fence({ at: A.at, r: A.r });
            w.frame(FOCUS);
            lobby.say?.('fight');
            await runBattle(ui, { world: w, foes: A.foes, mine: A.mine });
        } finally {
            w.fence(null);
            w.frame(null);
            w.holdBuddy(false);
            fighting = false;
            draw();
        }
    }

    return {
        /** The player came into the Cave (or left it, with false). */
        setHere(on) {
            here = !!on;
            if (here) draw();
        },
        /** The save changed: the next stage, or the hunt won. */
        refresh() { if (here && !fighting) draw(); },
        /** The Daily Hunt's circle was walked to. */
        hunt() { card('daily'); },
        /** Starts a battle from a menu (the Trail, practice, the hunt): it is played in the Cave. */
        start,
        /** Plays on a battle that is still going (the page was loaded in the middle of one). */
        resume() { if (save().battle) play(); },
        get fighting() { return fighting; },
    };
}
