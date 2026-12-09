// The Cave on screen: a room the player walks into (js/data/cave.js). The monsters of the player's next
// Trail stage wait at the back of the arena, with the stage written in its middle, and today's Daily Hunt
// in its rune circle by the sign. A tap on them starts the fight; a right click (or a finger held on one)
// says all about that monster. The battle is played on the map (js/ui/screens/battle.js): the player's
// three creatures step out in front of the monsters, and the player stands still behind them until it is
// over. The camp on the left is where the squad is chosen (the squad screen).
//
// Every battle of the Cave is played here: one still going when the page was loaded brings the player
// into the Cave first.
import { T } from '../data/tuning.js';
import { CAVE } from '../data/cave.js';
import { stageInfo, stageEnemies, dailyEnemies } from '../game/stages.js';
import { squadUnits } from '../game/ops.js';
import { creatureText } from '../game/describe.js';
import { CARDS } from '../data/cards.js';
import { h, button, icon, num, pix } from './dom.js';
import { dateKey } from './platform.js';
import { runBattle } from './screens/battle.js';

const A = CAVE.arena;
// the part of the room shown while a battle is on: the arena, the monsters' heads and the player behind
// (with room over the monsters' heads for the numbers rising there and the bubble of the move)
const FOCUS = [A.at[0] - 64, A.foes[1][1] - 52, A.at[0] + 64, A.hero[1] + 8];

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
                if (u) list.push({ unit: u, key: `trail.${slot}`, cardId: u.cardId, x: A.foes[slot][0], y: A.foes[slot][1], level: u.level, big: !!u.elder, stats: [u.maxHp, u.dmg] });
            });
            if (huntOpen()) {
                dailyEnemies(save().seed, dateKey(), save().progress.cleared).forEach((u, i) => {
                    list.push({ unit: u, key: `hunt.${i}`, cardId: u.cardId, x: CAVE.hunt.stand[i][0], y: CAVE.hunt.stand[i][1], level: u.level });
                });
            }
        }
        const mode = (key) => (key.startsWith('hunt') ? 'daily' : 'trail');
        world().setCreatures(list, (key) => fight(mode(key)), (key) => monster(list.find((c) => c.key === key)?.unit));
        // the stage in the middle of the arena, as over the Outpost's cave mouth (not while a fight stands there),
        // and the sign's words
        world().setWords([
            ...(fighting ? [] : [{ key: 'stage', at: CAVE.words.stage, head: 'Stage', text: num(next().n) }]),
            { key: 'hunt', at: CAVE.words.hunt, head: 'Daily', text: 'Hunt', cls: `world-words--sign ${huntOpen() ? '' : 'is-done'}`.trim() },
            // today's hunt won: a stamp across the sign until it comes back at midnight
            ...(huntOpen() ? [] : [{ key: 'huntDone', at: CAVE.words.hunt, text: 'Done', cls: 'world-words--stamp' }]),
        ]);
    }

    /** All about one waiting monster: its numbers, its ability and what else it has. */
    function monster(u) {
        if (!u || fighting) return;
        const t = creatureText(CARDS[u.cardId]);
        const close = ui.modal(h('div', { class: 'foe-card' },
            h('div', { class: 'foe-row' },
                h('span', { class: 'foe-pic foe-pic--big' }, pix(`assets/mini/${u.cardId}.png`, '')),
                h('span', { class: 'foe-text' },
                    h('b', { class: 'foe-name' }, `${u.elder ? 'Boss ' : ''}${u.name}`, h('span', { class: 'soft' }, ` Lv ${u.level}`)),
                    h('span', { class: 'foe-stats' }, icon(`el-${u.element}`, T.elementNames[u.element]), ` ${T.elementNames[u.element]}  `, icon('hp', 'Health'), num(u.maxHp), '  ', icon('dmg', 'Damage'), num(u.dmg)))),
            h('p', { class: 'plain' }, h('strong', null, `${u.ability.name}: `), t.ability.text),
            ...u.passives.map((p) => h('p', { class: 'plain' }, h('strong', null, `${p.name}: `), t.passive && p.name === t.passive.name ? t.passive.text : 'Always on.')),
            h('div', { class: 'row' }, button('Close', () => close(), { cls: 'btn--go' }))),
        { cls: 'sheet--small' });
    }

    /** A tap on the monsters: the fight starts. */
    function fight(mode) {
        if (fighting) return;
        if (!hasSquad()) { ui.toast('Your squad is empty: build one at the chest.'); return; }
        if (mode === 'daily' && !huntOpen()) { ui.toast('You won today\'s hunt. A new one starts at midnight.'); return; }
        start({ type: 'startBattle', mode });
    }

    let starting = false;
    /**
     * Starts a battle (a move only the server makes, so both sides are what it will check), then plays it
     * here; and the next one, when the player chose Next stage or Retry at its end.
     */
    async function start(op) {
        if (starting || fighting) return;
        starting = true;
        try {
            for (let next = op; next;) {
                if (!await ui.ask(next)) break;
                next = await play();
            }
        } finally {
            starting = false;
        }
    }
    /** The fight the player chose at the end of one (`then`: 'next' or 'retry'), or null. */
    const again = (then, b) => (then === 'next' ? { type: 'startBattle', mode: 'trail' }
        : then === 'retry' ? { type: 'startBattle', mode: b.mode, ...(b.mode === 'trail' ? { stage: b.stage } : {}) } : null);

    /**
     * Plays the battle in the save in the arena: the player walks to it and stands still until it is over.
     * @returns the fight to start next (the player's choice at its end), or null
     */
    async function play() {
        if (fighting || !save().battle) return null;
        const b = save().battle;
        let then = null;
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
            w.fence({ at: A.at, r: A.r, hidden: true });     // (no ring drawn: the player stands still; only the door and the rest are held back)
            w.root(true);                           // (the player stands and watches: nothing to walk to until it is over)
            w.frame(FOCUS);
            lobby.say?.('fight');
            then = await runBattle(ui, { world: w, foes: A.foes, mine: A.mine });
        } finally {
            w.fence(null);
            w.root(false);
            w.frame(null);
            w.holdBuddy(false);
            fighting = false;
            draw();
        }
        return again(then, b);
    }

    return {
        /** The player came into the Cave (or left it, with false). */
        setHere(on) {
            here = !!on;
            if (here) draw();
        },
        /** The save changed: the next stage, or the hunt won. */
        refresh() { if (here && !fighting) draw(); },
        /** Starts a battle (from the waiting monsters): it is played in the Cave. */
        start,
        /** Plays on a battle that is still going (the page was loaded in the middle of one). */
        resume() { if (save().battle) play().then((next) => { if (next) start(next); }); },
        get fighting() { return fighting; },
    };
}
