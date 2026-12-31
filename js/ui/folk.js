// The townsfolk on the maps (the owner's ask of 2026-12-30; who they are, where and when: js/data/tuning/folk.js; the
// rules: js/game/folk.js). Whoever is on the map the player is on strolls from spot to spot as the clock says, the same
// on every page; one who comes or goes with the hour walks in from the map's way in, or out by it. Over a name: a gold
// mark when they want something of the player, a blue one for a small quest, now and then a mood for the others. A tap
// walks up to them and they wait while spoken to: their window says what they want (as the Mountains' order board:
// the things with held/needed, the pay, Deliver), and where the day's others with a job are. A request pays things and
// packs (js/game/folk.js askOf), each drawn as a gift is (js/ui/bonus.js); a quest coins.
import { T } from '../data/tuning.js';
import { CARDS } from '../data/cards.js';
import { featureOn } from '../data/features.js';
import { FOLK, person, folkLook, folkWhere, folkSpot, folkJobs, jobDone, jobReady, questDone } from '../game/folk.js';
import { heldOf } from '../game/cards.js';
import { hashSeed } from '../game/rng.js';
import { wearing, heroPicture } from './hero.js';
import { designEl } from './card.js';
import { h, button, icon, num, pix } from './dom.js';
import { giftEl } from './bonus.js';
import { now, dateKey } from './platform.js';
import { SCENES } from './scenes.js';

/** The maps' names, as the merchants' notices say them (js/ui/merchants.js). */
const NAMES = { outpost: 'the Outpost', plaza: 'the Plaza', forest: 'the Forest', lake: 'the Lake', river: 'the River', mountains: 'the Mountains' };
/** The moods of those who only live there, now and then over their name. */
const MOODS = { pip: 'note', iris: 'heart', otto: 'zzz' };
const BEAT_MS = 1000;
const AWAY = 44;                     // (the window shuts once the hero is this far from whoever they talk to)
const SIDE = 15;                      // how far beside a townsperson the hero stands to talk (world px)
const WALK_OUT_MS = 9000;            // (one who goes with the hour is seen walking out this long at most)
const MOOD_EVERY = 24000, MOOD_FOR = 5000;
const ROOM_GAP = 6;                  // (screen px between the window's top and the hero's band above it)

const coins = (n) => [icon('coin', 'Coins'), ` ${num(n)}`];

/** @param {{ ui: object, world: () => object }} o */
export function createFolk({ ui, world, gifts = () => [] }) {
    let map = null, timer = 0, came = 0;
    let talking = null, talkAt = null, watch = 0;
    let panel = null, roomWatch = null;  // (the window open, and what watches its size)
    const shown = new Set();             // who is drawn on this map
    const leaving = new Map();           // who walks out: key -> until when
    const arriving = new Set();          // who just came in by the way in (their spot next beat)
    const save = () => ui.store.save;

    /** What shows over a townsperson's name for this player now. */
    function markOf(id, jobs, day, t) {
        const job = jobs[id];
        if (job) return jobDone(save(), day, id) ? 'done' : job.kind;          // (a tick once helped today)
        const mood = MOODS[id];
        return mood && (t + (hashSeed('folk-mood', id) % MOOD_EVERY)) % MOOD_EVERY < MOOD_FOR ? mood : null;
    }
    const entry = (id, [x, y], jobs, day, t) => ({ key: id, name: person(id).name, look: wearing(folkLook(id), person(id).hat), x, y, mark: markOf(id, jobs, day, t), pace: 0.5 });

    function update() {
        if (!map || !featureOn('folk')) { world()?.setFolk?.([]); shown.clear(); return; }
        const t = now(), day = dateKey(t), jobs = folkJobs(save(), day), door = SCENES[map].spawn, list = [];
        const taken = gifts().map((g) => [g.x, g.y]);          // (the gifts lying here, and who already stands: none on one)
        for (const id of FOLK) {
            if (folkWhere(id, t) !== map) {
                if (shown.has(id) && !leaving.has(id)) leaving.set(id, t + WALK_OUT_MS);
                if (leaving.has(id) && leaving.get(id) > t && talking !== id) { list.push(entry(id, door, jobs, day, t)); continue; }
                if (talking === id) { list.push(entry(id, talkAt, jobs, day, t)); continue; }       // (they finish talking first)
                leaving.delete(id);
                shown.delete(id);
                continue;
            }
            leaving.delete(id);
            if (!shown.has(id) && t - came > 2 * BEAT_MS) arriving.add(id);          // (came with the hour: in by the way in)
            const at = talking === id ? talkAt : arriving.has(id) && !shown.has(id) ? door : folkSpot(id, map, t, taken);
            if (at !== door) taken.push(at);
            if (shown.has(id)) arriving.delete(id);
            shown.add(id);
            list.push(entry(id, at, jobs, day, t));
        }
        world()?.setFolk?.(list);
    }

    // ------------------------------------------------------------ talking to one
    // While their window is open the view moves up, so the hero and the one spoken to stand above it, not behind it (in
    // landscape on a phone it covered almost the whole screen): the window's room at the view's bottom (world.setBottom,
    // as the mine's tools bar; the scale stays, rule 6), again as it changes size, and the view as it was once it shuts
    // (the owner's pick, 2026-12-31).
    function fitRoom() {
        const w = world();
        if (!w?.el || !panel?.isConnected) return;
        const v = w.el.getBoundingClientRect(), b = panel.getBoundingClientRect();
        w.setBottom?.(b.height ? Math.min(v.height, v.bottom - b.top + ROOM_GAP) : 0, 0);
    }
    function unfit() {
        roomWatch?.disconnect();
        roomWatch = null;
        removeEventListener('resize', fitRoom);
        if (panel) world()?.setBottom?.(0);
        panel = null;
    }
    function hush() {
        clearInterval(watch);
        watch = 0;
        // (shut: unless another window took its place meanwhile, which stays)
        if (talking && (!panel || panel.isConnected)) world()?.setPanel(null);
        unfit();
        talking = null;
        talkAt = null;
    }
    /** Walks up to a townsperson, who waits; their window opens there. */
    function talkTo(id) {
        const at = world()?.folkPos(id);
        if (!at) return;
        hush();
        talking = id;
        talkAt = at;
        update();
        // (beside them, on the side the hero comes from, facing them: not in front, which would hide them)
        const me = world().hero, side = me && me.x < at[0] ? -1 : 1;
        const went = world().goTo([at[0] + side * SIDE, at[1] - 1], () => open(id), [at[0], at[1] - 2]);
        if (!went) hush();
    }
    /** What a quest's task looks like: its bingo picture, its name, how much of it was done. */
    const taskEl = (s, day, job) => h('div', { class: 'folk-task' }, pix(T.bingo.tasks[job.task].pic, '', 'folk-task-pic'),
        h('span', null, h('b', null, T.bingo.tasks[job.task].name), h('i', null, `${num(Math.min(job.n, questDone(s, day, job.task)))}/${num(job.n)}`)));
    const thingEl = (s, job) => h('div', { class: `cook-needs folk-needs`, style: { '--n': 1 } },
        h('div', { class: `cook-need ${heldOf(s, job.id) >= job.n ? 'is-ok' : ''}`.trim() },
            designEl(CARDS[job.id], { found: !!s.index[job.id] || heldOf(s, job.id) > 0, named: true, note: `${num(heldOf(s, job.id))}/${num(job.n)}` })));
    /** What a job pays: a request the things and packs it gives for what it asks (as kept for the day), a quest its coins;
     *  either player XP and its gift. */
    const payEl = (job) => h('div', { class: 'folk-pay mtn-order-pay' },
        job.pay ? [...Object.entries(job.pay.cards).map(([id, n]) => giftEl({ cards: { [id]: n } })), ...Object.entries(job.pay.packs).map(([id, n]) => giftEl({ packs: { [id]: n } }))]
            : h('span', null, coins(job.coins)),
        h('span', { title: 'Player XP' }, icon('pxp', 'XP'), ` +${num(job.xp)}`),
        giftEl(job.gift));
    /** The Deliver (Claim) button's tooltip: what it gives them, or what it still takes. */
    const goTitle = (s, day, job, p) => (job.kind !== 'ask' ? `${T.bingo.tasks[job.task].name}: ${num(Math.min(job.n, questDone(s, day, job.task)))} of ${num(job.n)}.`
        : heldOf(s, job.id) >= job.n ? `Give ${num(job.n)} ${CARDS[job.id].name} to ${p.name}` : `It takes ${num(job.n - heldOf(s, job.id))} more ${CARDS[job.id].name}.`);
    function open(id, said = null) {
        if (talking !== id) return;
        const p = person(id), s = save(), t = now(), day = dateKey(t), jobs = folkJobs(s, day), job = jobs[id];
        const done = job && jobDone(s, day, id);
        const words = said || (!job ? p.lines[Math.floor(t / 60000) % p.lines.length]
            : done ? 'Thank you! Come back tomorrow, I\'ll want something else.'
                : job.kind === 'ask' ? 'Could you bring me these? I\'ll make it worth your while.' : 'I have a little task for you, if you have the time.');
        const ready = job && !done && jobReady(s, day, job);
        const el = h('div', { class: 'tailor mu folk', role: 'dialog', 'aria-label': p.name, data: { folk: id } },
            h('div', { class: 'smith-top' }, h('span', { class: 'tailor-face' }, heroPicture(wearing(folkLook(id), p.hat))),
                h('div', { class: 'tailor-says' }, h('p', { class: 'folk-name' }, h('b', null, p.name), ` · ${p.job}`), h('p', null, words))),
            job && !done ? h('div', { class: `folk-job ${ready ? 'is-ok' : ''}`.trim() },
                job.kind === 'ask' ? thingEl(s, job) : taskEl(s, day, job), payEl(job),
                button(job.kind === 'ask' ? 'Deliver' : 'Claim', () => {
                    const out = ui.act({ type: job.kind === 'ask' ? 'folkGive' : 'folkClaim', who: id });
                    if (!out || out.error) return;
                    update();
                    open(id, 'Oh, wonderful! Thank you!');
                }, { cls: ready ? 'btn--go' : '', disabled: !ready, title: goTitle(s, day, job, p) })) : null);
        world().setPanel(el, hush);
        unfit();
        panel = el;
        fitRoom();
        if (typeof ResizeObserver === 'function') { roomWatch = new ResizeObserver(fitRoom); roomWatch.observe(el); }
        addEventListener('resize', fitRoom);
        clearInterval(watch);
        watch = setInterval(() => {
            const me = world()?.hero;
            if (!me || !talkAt || !panel?.isConnected || Math.hypot(me.x - talkAt[0], me.y - talkAt[1]) > AWAY) hush();
        }, 200);
    }

    return {
        /** The player came onto a map (or into a room: nobody there). */
        setScene(id) {
            hush();
            shown.clear();
            leaving.clear();
            arriving.clear();
            map = Object.hasOwn(NAMES, id) ? id : null;
            came = now();
            update();
            world()?.tapFirst('folk', map ? (x, y) => { const k = world().folkAt(x, y); if (!k) return false; talkTo(k); return true; } : null);
        },
        /** The save changed: the marks follow. */
        refresh() { update(); },
        start() { clearInterval(timer); timer = setInterval(update, BEAT_MS); },
        stop() { clearInterval(timer); timer = 0; hush(); },
        /** (tests) who is drawn here now, with their marks. */
        get here() { return [...shown]; },
    };
}
