// Expeditions: send spare creatures away for a while; each comes back with an equipment or a blessing
// of its own element.
import { T } from '../../data/tuning.js';
import { CARDS } from '../../data/cards.js';
import { uidOf, gotCard } from '../../game/cards.js';
import { squadUids } from '../../game/ops.js';
import { tierOf, returnsAt, awayUids, oddsOf, luckOf } from '../../game/expeditions.js';
import { h, button, duration } from '../dom.js';
import { now } from '../platform.js';
import { cardEl, socket } from '../card.js';
import { loadoutRows, loadoutOfTrip } from '../loadouts.js';

// what goes: the creatures of the loadout pressed (they are chosen only through a loadout), and the duration
const pick = { tier: T.expedition.tiers[0].id, cards: new Set() };

/** "12 s", "25 min", "1 h 20 min": how long is left. */
export const timeLeft = (ms) => (ms < 60000 ? `${Math.max(1, Math.ceil(ms / 1000))} s` : duration(ms));

function showLoot(ui, cards) {
    const save = ui.store.save;
    const close = ui.modal(h('div', { class: 'opening' },
        h('h2', { class: 'head' }, 'Back from the expedition'),
        h('div', { class: 'opening-cards' }, cards.map((c) => cardEl(gotCard(save, c), { badge: c.isNew ? 'New' : null, cls: 'card--flip' }))),
        h('div', { class: 'row row--center' }, button('Done', () => close(), { cls: 'btn--go' }))),
    { cls: 'sheet--wide' });
}

/** The signpost: expeditions. */
export function tripsScreen(ui) {
    const part = expeditionsPart(ui);
    return { el: h('section', { class: 'screen play' }, part.el), onTick: part.onTick };
}

function expeditionsPart(ui) {
    const s = ui.store.save;
    const busy = new Set([...squadUids(s), ...awayUids(s)]);
    const spare = Object.values(s.cards).filter((c) => CARDS[c.id].kind === 'creature' && !busy.has(uidOf(c)));
    for (const uid of [...pick.cards]) if (!spare.some((c) => uidOf(c) === uid)) pick.cards.delete(uid);
    const free = T.expedition.slots - s.expeditions.length;
    const timers = [];
    const collect = async (e, btn) => {
        btn.disabled = true;
        const r = await ui.ask({ type: 'claimExpedition', no: e.no });
        btn.disabled = false;
        if (r) showLoot(ui, r.cards);
    };

    // a trip is shown on its loadout (Out · time, then Collect there); one whose creatures are in no loadout
    // (sent before loadouts, or its loadout changed since) gets a row of its own
    const others = s.expeditions.filter((e) => loadoutOfTrip(s, e) < 0).map((e) => {
        const time = h('span', { class: 'exp-time' });
        const claim = button('Collect', () => collect(e, claim), { cls: 'btn--go' });
        const update = () => {
            const ms = returnsAt(e) - now();
            claim.hidden = ms > 0;
            time.hidden = ms <= 0;
            time.textContent = `${timeLeft(ms)} left`;
        };
        timers.push(update);
        update();
        return h('div', { class: 'exp' },
            h('span', { class: 'exp-socks' }, e.cards.map((uid) => socket(s.cards[uid], 'creature'))),
            h('span', { class: 'exp-name' }, tierOf(e.tier).name), time, claim);
    });

    const send = button('Send', () => {
        if (ui.act({ type: 'startExpedition', tier: pick.tier, cards: [...pick.cards] })) { pick.cards.clear(); }
    }, { cls: 'btn--go btn--big', disabled: !pick.cards.size });
    // the loadouts: one press picks the creatures of one that can go now
    const loadouts = loadoutRows(ui, {
        chosen: pick.cards, noSlot: free <= 0, left: timeLeft, onCollect: collect,
        onChoose: (can, l, i) => {
            pick.cards = new Set(can);
            if (can.length < l.length) ui.toast(`${l.length - can.length} of Loadout ${i + 1} cannot go now (in your squad or out).`);
            ui.refresh();
        },
    });
    timers.push(loadouts.onTick);
    // (and how often each one chosen brings a Rare back on this trip: rarer, higher-level creatures more)
    const odds = [...pick.cards].map((uid) => `${Math.round(100 * (oddsOf(pick.tier, luckOf(s.cards[uid]), CARDS[s.cards[uid].id].element).find(([r]) => r === 'rare')?.[1] || 0))}%`);

    // one panel, in the order it is done: how long, which loadout, Send
    return {
        el: h('div', { class: 'panel exp-panel' },
            // (the sheet's title says Expeditions: here only how many are out)
            h('p', { class: 'mode-when' }, `${s.expeditions.length} of ${T.expedition.slots} out`),
            free > 0 ? h('div', { class: 'exp-tiers', role: 'group', 'aria-label': 'How long' }, T.expedition.tiers.map((t) =>
                h('button', { type: 'button', class: `chip chip--tall exp-tier ${t.id === pick.tier ? 'is-on' : ''}`, 'aria-pressed': String(t.id === pick.tier), onClick: () => { pick.tier = t.id; ui.refresh(); } },
                    // (on a phone only the first word: "Short", "Long", "Far")
                    h('strong', { title: t.name }, t.name.split(' ')[0], h('span', { class: 'exp-more' }, t.name.slice(t.name.split(' ')[0].length))), h('span', { class: 'exp-info' }, `${duration(t.ms)} · `, h('span', { class: 'exp-rare' }, `x${t.rarePct / 100}`))))) : null,
            h('p', { class: 'plain exp-how' }, free > 0
                ? 'Press a loadout, then Send. Each creature brings back an equipment or blessing of its element; the longer the trip, the more often a rare one (x).'
                : `All ${T.expedition.slots} expeditions are out: a loadout can go when one is back.`),
            loadouts.el,
            others.length ? h('div', { class: 'exps' }, others) : null,
            free > 0 ? h('div', { class: 'row send-bar exp-send' }, send,
                h('span', { class: 'plain exp-count' }, `${pick.cards.size} of ${T.expedition.maxCards} chosen`,
                    odds.length ? h('small', { class: 'exp-luck', title: 'The chance of a Rare item, for each creature chosen' }, `Rare ${odds.join(' · ')}`) : null)) : null),
        onTick() { for (const update of timers) update(); },
    };
}
