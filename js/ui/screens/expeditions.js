// Expeditions: send spare creatures away for a while; each comes back with an equipment or a blessing
// of its own element.
import { T } from '../../data/tuning.js';
import { CARDS } from '../../data/cards.js';
import { levelOf, valueOf, uidOf, gotCard } from '../../game/cards.js';
import { squadUids, teamsWith } from '../../game/ops.js';
import { tierOf, returnsAt, awayUids, oddsOf, luckOf } from '../../game/expeditions.js';
import { h, button, icon, pix, num, duration } from '../dom.js';
import { now } from '../platform.js';
import { cardEl, socket, pickCard } from '../card.js';
import { filteredGrid } from './cards.js';
import { loadoutRows, keepAsLoadout } from '../loadouts.js';

const pick = { tier: T.expedition.tiers[0].id, cards: new Set() };
const view = { element: 'all', sort: 'low' };          // the creatures to send: the inventory's filters, the weakest first at the start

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

    const running = s.expeditions.map((e) => {
        const time = h('span', { class: 'exp-time' });
        const claim = button('Collect', async () => { claim.disabled = true; const r = await ui.ask({ type: 'claimExpedition', no: e.no }); claim.disabled = false; if (r) showLoot(ui, r.cards); }, { cls: 'btn--go' });
        const update = () => {
            const ms = returnsAt(e) - now();
            claim.hidden = ms > 0;
            time.hidden = ms <= 0;
            time.textContent = `${timeLeft(ms)} left`;
        };
        timers.push(update);
        update();
        // (a trip of a loadout's creatures says which)
        const of = s.loadouts.findIndex((l) => e.cards.length && e.cards.every((uid) => l.includes(uid)));
        return h('div', { class: 'exp' },
            h('span', { class: 'exp-socks' }, e.cards.map((uid) => socket(s.cards[uid], 'creature'))),
            h('span', { class: 'exp-name' }, tierOf(e.tier).name, of >= 0 ? h('small', { class: 'lo-of' }, `Loadout ${of + 1}`) : null),
            time, claim);
    });

    const send = button('Send', () => {
        if (ui.act({ type: 'startExpedition', tier: pick.tier, cards: [...pick.cards] })) { pick.cards.clear(); }
    }, { cls: 'btn--go btn--big', disabled: !pick.cards.size });
    // the loadouts: one press picks the creatures of one that can go now
    const loadouts = loadoutRows(ui, {
        chosen: pick.cards, noSlot: free <= 0, left: timeLeft,
        onChoose: (can, l, i) => {
            pick.cards = new Set(can);
            if (can.length < l.length) ui.toast(`${l.length - can.length} of Loadout ${i + 1} cannot go now (in your squad or out).`);
            ui.refresh();
        },
    });
    timers.push(loadouts.onTick);
    const kept = s.loadouts.some((l) => l.length === pick.cards.size && l.every((uid) => pick.cards.has(uid)));
    const rows = filteredGrid(spare, view, (c) => {
        const uid = uidOf(c);
        const going = pick.cards.has(uid);
        // a creature of a team that is not in use may go: its team waits for it
        const teams = teamsWith(s, uid);
        return pickCard(c, {
            on: going, uid, tag: going ? 'Going' : teams.length ? `Team ${teams.map((i) => i + 1).join(', ')}` : null, soft: !going,
            onClick: () => {
                if (pick.cards.has(uid)) pick.cards.delete(uid);
                else if (pick.cards.size < T.expedition.maxCards) pick.cards.add(uid);
                else ui.toast(`An expedition takes ${T.expedition.maxCards} creatures at most.`);
                ui.refresh();
            },
        });
    }, { sorts: ['low', 'value', 'quality', 'level', 'newest'] });

    return {
        el: h('div', null,
            h('div', { class: 'panel' },
                h('p', { class: 'mode-when' }, `${s.expeditions.length} of ${T.expedition.slots} out`),
                h('h1', { class: 'title' }, 'Expeditions'),
                h('p', { class: 'plain' }, 'Each creature you send brings back one equipment or blessing of its own element: rarer and higher-level creatures bring rarer ones. Creatures in your squad stay home.'),
                running.length ? h('div', { class: 'exps' }, running) : null),
            h('div', { class: 'panel loadouts' },
                h('h2', { class: 'head' }, 'Loadouts'),
                h('p', { class: 'plain' }, free > 0 ? 'Press one to choose its creatures, then Send.' : 'Both expeditions are out: a loadout can go when one is back.'),
                loadouts.el),
            free > 0 ? h('div', { class: 'panel' },
                h('h2', { class: 'head' }, 'Send a new one'),
                h('div', { class: 'chips' }, T.expedition.tiers.map((t) =>
                    h('button', { type: 'button', class: `chip chip--tall ${t.id === pick.tier ? 'is-on' : ''}`, 'aria-pressed': String(t.id === pick.tier), onClick: () => { pick.tier = t.id; ui.refresh(); } },
                        h('strong', null, t.name), h('span', null, `${duration(t.ms)} · rare x${t.rarePct / 100}`)))),
                spare.length ? rows : h('p', { class: 'plain' }, 'You have no spare creatures. Packs give more; anything not in your squad can go.'),
                // (it stays in sight at the bottom while the creatures above are scrolled through)
                h('div', { class: 'row send-bar' }, send,
                    pick.cards.size && !kept ? button('Keep as loadout', () => keepAsLoadout(ui, [...pick.cards]), { cls: 'btn--quiet' }) : null,
                    // (and how often each one chosen brings a Rare back on this trip: rarer, higher-level creatures more)
                    h('span', { class: 'plain exp-count' }, `${pick.cards.size} of ${T.expedition.maxCards} chosen`,
                        pick.cards.size ? h('small', { class: 'exp-luck', title: 'The chance of a Rare item, for each creature chosen' },
                            `Rare ${[...pick.cards].map((uid) => `${Math.round(100 * (oddsOf(pick.tier, luckOf(s.cards[uid]), CARDS[s.cards[uid].id].element).find(([r]) => r === 'rare')?.[1] || 0))}%`).join(' · ')}`) : null))) : null),
        onTick() { for (const update of timers) update(); },
    };
}

